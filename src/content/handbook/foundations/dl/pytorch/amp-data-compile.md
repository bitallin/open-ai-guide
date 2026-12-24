---
uid: fnd.dl.pytorch.amp-data-compile
kind: unit
title: 混合精度、数据加载与 torch.compile
description: 从浮点格点与误差范围出发推导 autocast 与 GradScaler 的数值策略，分析 DataLoader 多进程预取吞吐，解释 torch.compile 的图捕获、图断点、动态形状与 profiler 诊断方法。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

把同一份模型代码从“显存勉强够用、每步 500 ms”优化到“显存有余、每步 150 ms”，往往不是换更大 GPU，而是理解三个执行层：**数值精度**决定每次乘法用什么浮点格式、梯度会不会下溢、溢出后是否跳过更新；**数据供给**决定 GPU 是否在等 CPU 解码、增强和主机到设备拷贝；**编译与内核**决定 Python 解释器和逐个 kernel 启动的开销是否吞掉了算力。三者相互耦合：AMP 让显存和带宽压力下降，但也引入损失缩放与算子回退；多进程数据加载能喂饱 GPU，但会增加内存占用并改变随机性；`torch.compile` 能把逐元素链融合成更少的内核，但遇到图断点或动态形状会重新编译甚至退回 eager。

本单元不讲“如何安装 CUDA/配置环境”，而是回答机制问题：FP16、BF16、TF32 的位宽与数值范围怎样决定一个更新是否会“消失”？`autocast` 到底转换了什么、保留了什么？为什么需要 `GradScaler`，它如何判定跳过一步？`DataLoader` 的 worker、预取与固定内存如何组成流水线，瓶颈在哪？`torch.compile` 如何从 Python 字节码得到可执行图，什么情况下发生图断点、重编译？如何用 profiler 区分 Python 开销、kernel 启动、内存带宽与数据搬运？学完本单元，你应能

- 计算 FP16/BF16/TF32 的有效精度、范围与单位舍入误差，解释为什么主权重和优化器状态常保持 FP32；
- 推导梯度下溢/溢出的 loss scaling 流程，写出正确使用 `autocast`、`GradScaler`、梯度裁剪与 `scaler.update()` 的训练步；
- 建立 DataLoader 吞吐与延迟模型，根据样本大小、CPU 预处理、worker 数、带宽与 GPU 步时判断瓶颈并选择参数；
- 说明 `torch.compile` 的图捕获—自动微分—后端代码生成流程，识别图断点、guard 失效、动态形状重编译与融合收益；
- 使用 profiler 的证据区分 Python/启动受限、带宽受限、数据管道受限与激活显存峰值，并给出可验证的改进顺序。

先修是 [张量、广播与设备管理](unit:fnd.dl.pytorch.tensors)（存储布局、带宽、固定内存与异步拷贝）、[nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim)（优化器状态、检查点与 RNG）、[计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)（保存张量与图释放）。更一般的数值稳定性与训练故障诊断见 [数值稳定性与混合精度](unit:fnd.dl.training.numeric-stability) 与 [批大小与数据管道故障](unit:fnd.dl.training.batch-data-faults)；编译器的 IR 与 pass 视图见 [计算图与编译器](topic:sys.hw.compilers)；这里只讲框架层的语义、代价模型与诊断流程。

## 先修与直觉

直觉上可以把一次训练迭代拆成三层流水线：

1. **数值层**：权重、激活、梯度用哪些浮点格式表示？每一步 $\theta\leftarrow\theta-\eta g$ 的更新量是否小于 $\theta$ 的可表示间距？
2. **供给层**：从磁盘/内存读样本、解码、增强、拼批，再经 PCIe/NVLink 拷到 GPU；数据生产速率必须不低于 GPU 消费速率，且拷贝要与计算重叠。
3. **执行层**：Python 逐个算子调用、kernel 启动、显存分配与释放；编译器能否把一串算子融合为一个内核、减少中间结果读写与启动次数？

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="amp-bits-title amp-bits-desc" xmlns="http://www.w3.org/2000/svg">
<title id="amp-bits-title">几种浮点格式的位宽与范围</title>
<desc id="amp-bits-desc">FP32 为 1 位符号、8 位指数、23 位尾数；TF32 为 1+8+10；FP16 为 1+5+10，最大约 65504，最小正规数约 6.1e-5；BF16 为 1+8+7，指数范围与 FP32 相同但尾数精度较低。每个色块长度按位宽比例绘制。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<text x="20" y="30">符号</text><text x="92" y="30">指数位</text><text x="220" y="30">尾数位</text>
<text x="20" y="62">FP32 · 32 bit</text>
<rect x="150" y="46" width="14" height="22" fill="#b04a3b"/><rect x="164" y="46" width="56" height="22" fill="#8a6a2f"/><rect x="220" y="46" width="161" height="22" fill="#057465"/>
<text x="392" y="62">范围 ~3.4e38，间距（1 附近）2⁻²³</text>
<text x="20" y="100">TF32 · 19 bit</text>
<rect x="150" y="84" width="12" height="22" fill="#b04a3b"/><rect x="162" y="84" width="48" height="22" fill="#8a6a2f"/><rect x="210" y="84" width="60" height="22" fill="#057465"/>
<text x="392" y="100">范围同 FP32，尾数 10 位；矩阵乘内部精度</text>
<text x="20" y="138">FP16 · 16 bit</text>
<rect x="150" y="122" width="11" height="22" fill="#b04a3b"/><rect x="161" y="122" width="36" height="22" fill="#8a6a2f"/><rect x="197" y="122" width="72" height="22" fill="#057465"/>
<text x="392" y="138">最大 65504，最小正规 2⁻¹⁴≈6.1e-5，间距 2⁻¹⁰</text>
<text x="20" y="176">BF16 · 16 bit</text>
<rect x="150" y="160" width="11" height="22" fill="#b04a3b"/><rect x="161" y="160" width="56" height="22" fill="#8a6a2f"/><rect x="217" y="160" width="49" height="22" fill="#057465"/>
<text x="392" y="176">范围同 FP32，尾数 7 位，间距 2⁻⁷；通常无需 loss scale</text>
<text x="20" y="218" fill="#586779">圆形/块状示意按位宽比例；实际格式还包含指数偏置、非正规数与舍入模式。</text>
</g>
</svg>
<figcaption>

图 1：一条竖线代表 2 字节到 4 字节的位域。FP16 牺牲指数范围换 10 位尾数；BF16 保留 8 位指数、只留 7 位尾数，因而像 FP32 一样不易溢出，但每步增量更容易被舍入掉。

</figcaption>
</figure>

这个直觉的边界是：实际数值不仅由格式决定，还由**算子内部的累加精度**（例如 FP16 矩阵乘通常用 FP32 累加）、归约顺序、快速数学近似、融合与 FMA 决定；不同 GPU/库/编译器版本的默认策略可能不同。同样，DataLoader 吞吐不只是 worker 数，还受磁盘/网络、页缓存、共享内存拷贝、Python GIL（主进程 collate 可能成为瓶颈）、GPU 同步点影响；编译也不是“自动加速按钮”，收益取决于图规模、算子组成、动态形状与是否支持捕获。

## 严格定义、符号与假设

**定义（IEEE 风格浮点与关键量）。** 一个正规浮点数可写为

$$
x=(-1)^s\,2^{e-b}\,\left(1+\frac{f}{2^p}\right),
$$

其中 $s\in\{0,1\}$ 为符号位，$e$ 为 $p_e$ 位无符号指数，$b=2^{p_e-1}-1$ 为偏置，$f\in[0,2^p-1]$ 为 $p$ 位尾数（分数位）。格式由 $(p_e,p)$ 决定，另加符号位；如 FP32 为 $(8,23)$、FP16 为 $(5,10)$、BF16 为 $(8,7)$、TF32 为 $(8,10)$。在 $[1,2)$ 区间内相邻可表示数间距（ulp）为 $2^{-p}$，向最近偶数舍入的相对误差界为单位舍入误差

$$
u=2^{-(p+1)}.
$$

当指数达到最大且尾数饱和时溢出为 $\pm\infty$（或饱和）；当指数低于最小正规指数时进入非正规（subnormal）区间，间距固定为最小正规数的 $2^{-p}$，相对精度随数值变小而下降；小于最小非正规数的一半时下溢为 0。记 $x_{\max}$ 为最大有限值、$x_{\min}^{\text{norm}}$ 为最小正规值、$x_{\min}^{\text{sub}}$ 为最小正非正规值。

**定义（混合精度训练与 autocast）。** 混合精度训练指在前向/反向的算子级使用低精度（FP16/BF16，或更低）执行计算密集部分，同时以 FP32 保存主权重、优化器状态与对范围/精度敏感的累积。`torch.autocast` 是一个作用域管理器：在作用域内，框架按算子策略决定是否把该算子的输入转换为低精度、用低精度内核执行，并把输出转换回合适的 dtype；未被策略覆盖或数值敏感的算子保持 FP32（或回退）。它不永久改变模型参数的 dtype，`autocast(enabled=False)` 可局部关闭。不同设备/算子有各自策略，具体白名单与回退行为以官方文档为准（[PyTorch AMP 文档](source:pytorch-amp)）。

**定义（动态损失缩放与 GradScaler）。** 为防止 FP16 反向梯度下溢，训练目标放大为 $L^{(S)}=S L$；由线性性，反向所得梯度 $g^{(S)}=S g$。优化器更新前需“反缩放” $\hat g=g^{(S)}/S$。`GradScaler` 维护一个标量缩放因子 $S$（通常为 2 的幂），在前向之后缩放损失、反向之后检查缩放梯度（以及可选反缩放后的梯度）是否出现 `inf`/`NaN`：若出现则跳过本次参数更新并把 $S$ 乘以回退因子（默认 0.5）；若连续 $I$ 步（默认 `growth_interval`）没有溢出，则把 $S$ 乘以增长因子（默认 2）。它还把 $S$ 存入自身 `state_dict` 供检查点恢复。

**定义（DataLoader 流水线）。** Map-style `Dataset` 提供 `__len__` 与 `__getitem__(i)`；`Sampler` 产生索引序列（可由 `BatchSampler` 成批）；`DataLoader` 把它们组合成批次：对每个索引调用 `__getitem__`，默认 `collate_fn` 把样本张量堆叠为带批维的张量。配置 `num_workers=W` 时，主进程通过工作队列分发索引，$W$ 个子进程并行取样本/预处理并返回批次；`prefetch_factor` 指定每个 worker 预取的批次数（仅在 $W>0$ 时生效）；`persistent_workers=True` 使 worker 跨 epoch 存活；`pin_memory=True` 让返回批次位于固定主机内存，以便异步 H2D 拷贝。`IterableDataset` 不按索引取，多 worker 时每个 worker 可能独立遍历整份数据流，需按 `get_worker_info()` 分片。

**定义（编译器图捕获、guard 与图断点）。** `torch.compile` 前端（TorchDynamo）在 Python 执行时拦截字节码，追踪 PyTorch 算子与支持的 Python 控制流，构造算子级图（FX graph）。图捕获对 Python 变量、张量形状/步长/数据类型/设备、闭包常量等设置 **guard**（运行时检查）；guard 不匹配时触发重新追踪/编译。遇到无法捕获的构造（依赖张量值分支、不支持的 Python 对象/第三方库、副作用、某些原地修改或自定义算子）时发生**图断点（graph break）**：已捕获的子图交给后端编译，断点之间回退到 eager 执行，图被切成多段。中端（AOTAutograd）对前向与反向一起追踪、函数化原地修改并生成反向图；后端（默认 Inductor）做循环级优化、算子融合、内存规划并生成 Triton（GPU）/C++（CPU）内核；也可选择其他后端或 `fullgraph=True` 强制不允许断点。

**假设与约定。** ① 下面的时间/带宽数值均为量级示例，不代表特定型号硬件；② 混合精度收益依赖设备支持 FP16/BF16 张量核心与算子覆盖，无低精度内核时可能转换开销大于收益；③ `autocast` 的算子策略随 PyTorch 版本与后端变化，写代码应查询当前官方文档；④ 讨论的 DataLoader 是 map-style 数据集；⑤ `torch.compile` 的行为随版本变化，图断点、动态形状与后端选项以官方文档与实测为准；⑥ 性能结论必须用 profiler 与基准实测验证，不能只靠 API 名称推断。

## 推导与机制

### 1. 浮点格点、主权重与“更新消失”

考虑权重 $\theta$ 的量级在 1 附近。FP16 在 $[1,2)$ 内的 ulp 为 $2^{-10}=9.765625\times10^{-4}$；在区间内部，小于半个 ulp（$u=2^{-11}=4.8828125\times10^{-4}$）的更新会被舍入回原值（在 $\theta=1$ 这类 2 的幂处向下间距减半，向下阈值更小）。设 SGD 更新 $\Delta\theta=-\eta g$，$\eta=10^{-3}$、$g=0.05$，则 $\Delta\theta=-5\times10^{-5}$，即使从 1.0 向下（阈值 $2^{-12}$）也小于半间距，FP16 下若直接写回 1.0 结果为 $1.0$（未变）；BF16 的 ulp 为 $2^{-7}=7.8125\times10^{-3}$，更粗。若改用 FP32，ulp 为 $2^{-23}\approx1.192\times10^{-7}$，更新得以保留。这就是**权重本身保持 FP32**（或维护 FP32 master copy）、仅在前向/反向的矩阵乘等算子内部临时转换为低精度的核心原因：参数更新需要相对精度，而大规模乘加需要吞吐与带宽。

进一步看误差传播：一个长度为 $K$ 的归约若每一步都有相对误差至多 $u$，最坏累积误差随 $K$ 线性增长，但采用配对/树形归约可降到 $O(\log K)$；GPU 矩阵乘通常在 FP32 累加器中累加低精度乘积，因此乘积输入舍入误差仍存在，但求和不易在低精度中饱和。BF16 尾数只有 7 位，单次乘法相对误差上限 $2^{-8}\approx3.9\times10^{-3}$，乘法链或大归约可能累积出可见偏差；但它指数范围与 FP32 相同（最大 $\approx3.3895\times10^{38}$、最小正规 $\approx1.1755\times10^{-38}$），因此很少需要 loss scaling。FP16 尾数多 3 位但最大有限值仅 65504、最小正规 $6.1035\times10^{-5}$，范围窄使得反向中的小梯度或大激活容易非正规/溢出——这正是 loss scaling 的动机。

### 2. 损失缩放：为什么能防止梯度下溢

设某梯度真实值为 $g=2\times10^{-6}$。FP16 最小正规数 $x_{\min}^{\text{norm}}=2^{-14}\approx6.1035\times10^{-5}$，所以 $g$ 落在非正规区（最小非正规 $2^{-24}\approx5.9605\times10^{-8}$），可表示格点间距为 $5.9605\times10^{-8}$，只有约 $2\times10^{-6}/5.96\times10^{-8}\approx34$ 个非零层，有效有效位数远低于 11 位；更小的梯度直接下溢为 0，优化器看不到信号。

若把损失乘以 $S=2^{15}=32768$，则缩放梯度 $g^{(S)}=S g=0.065536$，位于正规区，相对间距约 $2^{-10}$，信息保留完整。反缩放时除以 $S$：由于 $S$ 是 2 的幂，若在 FP32 中做除法，只是指数平移，不引入新的尾数舍入（除非超出范围）。因此理想流程是：

$$
L^{(S)}=S\cdot L,\qquad
g^{(S)}=\nabla_\theta L^{(S)}=S g,\qquad
\hat g = S^{-1} g^{(S)} = g.
$$

上界方面，FP16 最大有限值 65504；若反向后某缩放梯度超过 65504 则变为 `inf`，之后任何涉及它的参数更新都会污染参数。`GradScaler` 不静默忽略，而是检测到 `inf`/`NaN` 就**跳过整个优化器步骤**（不更新任何参数），把 $S$ 减半重新尝试；若连续多步无溢出则逐步增大 $S$，在“避免下溢”和“避免溢出/频繁跳过”之间自适应。其伪代码见下节。需要注意：必须对**所有**参数的缩放梯度检查后统一决定是否更新；若只对部分参数处理，会出现参数组间不一致。反缩放应在梯度裁剪之前进行，否则裁剪阈值会被 $S$ 放大，实际等效阈值缩小 $S$ 倍；`scaler.unscale_(optimizer)` 后再 `clip_grad_norm_`，再 `scaler.step(optimizer)`，最后 `scaler.update()`。若使用 `scaler.step`，它会在尚未反缩放时自动反缩放；但手动 unscale 后不应重复反缩放。

### 3. autocast 的策略：不是“把模型都变成 FP16”

`autocast` 的设计原则是“在安全的算子上用低精度，在容易出问题的算子上保持 FP32”：

- **算力密集、对输入误差较宽容的算子**：矩阵乘、线性层、卷积等通常以 FP16/BF16 执行，利用张量核心并减少显存带宽；反向对应算子同理。
- **范围/精度敏感或需要精确统计的算子**：softmax、log-softmax、layernorm、batchnorm、groupnorm、损失计算、大归约等通常保持 FP32，避免指数溢出、方差抵消与损失量级失真。
- **未列入策略的算子**：按框架默认处理（可能保持 FP32 或直接回退 eager），不同版本/设备不同；自定义 CUDA/Triton 算子需要显式声明或通过 `custom_fwd`/`custom_bwd` 配合 autocast，不能假设框架会自动正确转换。
- **权重与梯度存储**：`autocast` 只在运算时转换输入，参数本身仍是 FP32（若模型以 FP32 创建），优化器状态仍是 FP32；因此显存节省主要来自激活与部分算子临时张量，而非参数/优化器状态变成一半（除非你显式以低精度保存权重并自行管理 master copy）。这也解释了为什么 AMP 对“激活主导显存”的大批量/长序列训练帮助明显，而对“优化器状态主导”的情况帮助有限（后者需要分片/低秩状态，见单元 3）。
- **BF16 与 FP16 的选择**：BF16 保留 FP32 的指数范围，通常不需要 GradScaler，训练稳定性更好，但精度较低；FP16 精度更高但范围窄，通常配合 GradScaler。硬件支持（是否原生 BF16 张量核心）与数值任务共同决定选择；不能简单断言 BF16 在所有模型上都不掉点。

### 4. DataLoader 的流水线与吞吐模型

忽略主进程 collate 与磁盘竞争，设：$N$ 为每 epoch 样本数，$s_b$ 为单样本字节数，$t_c$ 为单样本在 CPU 上取数+解码+增强的平均时间，$W$ 为 worker 数，$R$ 为存储/网络读带宽，$B$ 为批大小，$t_g$ 为 GPU 完成一个批次前向+反向+优化器步骤的时间（已包含同步内的计算）。那么：

- 数据生产速率上界约 $\displaystyle \frac{W}{t_c}$ 样本/秒（当 $W>0$；每个 worker 串行处理自己队列中的样本）；若 I/O 受限，则还受 $\displaystyle \frac{R}{s_b}$ 限制；主进程 collate/固定内存拷贝也可能限制。
- GPU 消费速率约 $\displaystyle \frac{B}{t_g}$ 样本/秒。
- 若 $\frac{W}{t_c} < \frac{B}{t_g}$，GPU 周期性等待数据，出现“数据饥饿”空闲间隙；增加 worker、减少 $t_c$（如缓存解码结果、亲和性设置、简化增强）或增大 $B$（提高每批计算量但改变优化动态）可缓解。
- 重叠生效时每 epoch 时间约 $\displaystyle \max\left(\frac{N t_c}{W},\ \frac{N s_b}{R},\ \frac{N t_g}{B}\right)$；若未重叠（`num_workers=0` 或没有预取/异步拷贝），再加上各阶段时间。`prefetch_factor` 决定每个 worker 提前排队的批次数，足够大的队列可吸收抖动，但增加主内存占用。`persistent_workers=True` 消除每个 epoch 启动 worker 的开销，代价是数据集副本常驻内存与状态寿命延长。
- 主机—设备拷贝时间 $t_{\text{h2d}}$ 若不能与 GPU 计算重叠，就加到关键路径；`pin_memory=True` 与 `to(device, non_blocking=True)`（或框架自动路径）使拷贝与计算在不同流上并发，但必须保证缓冲区不被复用前拷贝已完成。

本模型的边界：`W` 个 worker 不能无限扩展——每增加一个 worker 会复制一份数据集对象/进程上下文（Linux fork 共享只读页，但 Python 对象与引用计数写时复制），并可能争抢 CPU 核心、内存带宽与磁盘；主进程的 `collate_fn` 若做重型 Python 运算仍会瓶颈且受 GIL 限制。此外，多进程下的随机数由每个 worker 独立种子产生，固定 `torch.manual_seed` 并不自动保证每 epoch 的样本顺序与 worker 分配在不同 `num_workers` 下完全一致。

### 5. torch.compile 的图捕获、融合与图断点

`torch.compile` 的优化逻辑可概括为三个阶段：

1. **图捕获（Dynamo）**：Python 解释器执行模型方法时，Dynamo 拦截字节码并记录 aten 算子到 FX 图。支持的 if/for 可在不依赖张量数值时展开/保留；对张量值的分支（如 `if x.sum() > 0:`）、`.item()`、NumPy/列表的复杂操作、`print`/日志、某些第三方库调用、原地修改与自定义 `autograd.Function` 可能触发图断点。Dynamo 为每个捕获图安装 guard：张量形状、步长、dtype、device、Python 变量的类型/值、闭包常量和函数身份等。guard 全部满足才复用编译结果，否则重新捕获/编译。
2. **自动微分与函数化（AOTAutograd）**：编译器在前向图基础上生成对应的反向图，把原地更新与视图别名转换为函数式操作，使图更易优化；这要求算子支持相应变换，也解释了某些涉及 Python 副作用或自定义反向的代码会在编译边界回退。反向图同样可被融合与调度。
3. **后端代码生成（Inductor）**：把算子图降为循环级中间表示，进行逐元素/归约/矩阵乘的融合、布局与内存规划，生成 Triton GPU 内核或 C++ CPU 内核；可选 CUDA Graphs 捕获整段 kernel 序列以减少启动开销（要求固定地址/形状，通常需要静态输入缓冲）。`mode="reduce-overhead"`、`mode="max-autotune"` 等预设在这些维度上做不同权衡，编译时间与收益依模型而定。

**融合为什么省时间。** 以连续三个逐元素算子 $y=\operatorname{relu}(\exp(\sin(x)))$ 为例，张量元素数 $N$、FP32 每个 4 字节。未融合时每个算子读入前一个结果、写出新结果：3 个算子总流量约 $2\times3\times4N=24N$ 字节；融合为一个内核后只读 $x$、写 $y$，流量 $8N$ 字节，带宽受限部分可降到约 1/3。若 $N=16{,}777{,}216$（64 MiB 输入），在 1 TB/s 带宽下未融合约 $384\text{ MiB}/1\text{ TB/s}\approx0.38$ ms，融合约 $0.13$ ms；对小张量，还额外省去 2 次 kernel 启动（每次数微秒量级）。对计算密集的矩阵乘，融合主要省掉输出后的 epilogue 读写（如 bias+激活）与独立 kernel 启动，而不能减少矩阵乘本身的 FLOP；此时瓶颈由 FLOP 峰值决定。这就是算术强度与 roofline 分析在编译/内核优化中的位置（IO 视角见 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 与 [AI and Memory Wall](source:ai-memory-wall)）。

**图断点、动态形状与重编译。** 图断点会把图切成若干小段：每个小段可能太短而无法摊薄编译/启动开销，且断点处强制同步或复制数据；极端情况下“编译后更慢”。动态形状是另一类问题：若 batch 大小、序列长度或图像尺寸每步变化，而编译器未把相应维度标记为动态，则每个新 shape 都使 guard 失效并触发重编译；触发次数超过限制后可能退回 eager。`dynamic=True` 或 `torch._dynamo.mark_dynamic` 把尺寸符号化，一次编译覆盖多形状，但可能生成带掩码/边界检查的较慢内核；实践中常通过 pad/分桶把形状收敛到少量静态值，或对固定形状使用特化以换性能。重编译的原因可用 `torch._dynamo.explain` 或日志查看；性能收益必须用包含预热后的稳定态计时评估，不能把首次编译时间算进稳态或忽略它。

**数值语义与边界。** 编译融合会改变中间结果的存储与舍入方式（例如不把中间值写回内存、使用 FMA 或重排归约），因此可能与 eager 在最后几位不同；应在 `allclose` 容差内验证，而非逐位相等。随机算子（Dropout）需要保持随机流语义，副作用（写文件、修改全局列表、依赖外部状态）可能导致图断点或重复执行风险。编译不改变“数学定义”，但改变“浮点执行顺序”，因此对数值敏感的诊断（如梯度检查）应在 eager 或明确容差下做。

### 6. 用 profiler 建立证据链

`torch.profiler` 记录 CPU 算子、CUDA kernel、显存分配与（可选）Python 栈，输出 key averages 表与 Chrome trace。关键区分：

- **总时间 = self time + children time**；“self CUDA time”高表示真正占用 GPU 的 kernel，CPU self time 高可能是 Python/调度。
- **CPU 与 GPU 之间的空隙**：若 GPU 时间线有大量空白而 CPU 在跑，说明 launch/Python 开销或同步点；若 CPU 很快而 GPU 持续满载，说明瓶颈在算子本身（算力或显存带宽）。
- **kernel 数量与大小**：大量几十微秒的小 kernel 且相邻有间隙，提示可融合或可用较大批量合并；但 batch 增大也会增加激活显存、改变优化动态。
- **memcpy/分配**：大量 H2D/D2H 或 `cudaMemcpy` 出现在关键路径，指向数据管道、日志/指标同步、CPU 传输或错误地在计算中 `.item()`/`.cpu()`。
- **显存峰值**：`profile_memory=True` 与 `torch.cuda.max_memory_allocated()` 可定位峰值时刻；若峰值在反向，考虑激活检查点、减小 microbatch、梯度累积（保持有效 batch 同时降低单步激活），或检查是否有意外保留计算图（例如把带梯度的张量存进 Python 列表或缓存）。
- **同步与计时伪影**：CUDA kernel 异步启动，直接 `time.perf_counter()` 包住无同步的调用会低估 GPU 时间；应先 `torch.cuda.synchronize()`（或使用 profiler/CUDA event）并做 warmup；profiler 自身有开销，适合定位，不适合直接作为最终性能数字。

诊断顺序建议是：先确认正确性（梯度检查、关闭编译/eager 对照、固定种子），再用 profiler 找到主要时间块（Python/launch、数据供给、kernel 计算、内存拷贝），然后针对瓶颈实验：数据瓶颈调 DataLoader、launch 瓶颈用融合/compile、显存瓶颈用 checkpoint/微批、带宽瓶颈调布局/精度/内核。不要同时改三项而无法归因。

## 算法流程与复杂度

以下给出 AMP、DataLoader 与编译的组合训练流程，以及 GradScaler 的判定逻辑：

```text
输入: model(FP32 参数), optimizer, loader(num_workers=W, pin_memory=True)
       scaler = GradScaler(enabled=FP16)
1. 预热/编译（若启用）:
     for 前几个 batch: with autocast: out = model(x); loss = loss_fn(out, y)
     compiled_model ← torch.compile(model, dynamic=False/True)
2. 每个训练步:
     optimizer.zero_grad(set_to_none=True)
     x, y = next(loader) -> x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
     with autocast(dtype=FP16或BF16):
         logits = compiled_model(x)         # 低精度算子 + FP32 敏感算子
         loss = loss_fn(logits, y)          # 常保持 FP32
     scaler.scale(loss).backward()          # 仅 FP16 需要；缩放梯度累加到 FP32 .grad
     scaler.unscale_(optimizer)             # 得到真实梯度；BF16 可省略
     clip_grad_norm_(model.parameters(), max_norm)
     scaler.step(optimizer)                 # 若发现 inf/nan：跳过本步并降低 scale
     scaler.update()                        # 连续无溢出则按 growth_interval 增长 scale
3. GradScaler 判定（概念）:
     若任何缩放梯度含 inf/nan:
         scale ← scale × backoff_factor；跳过本次参数更新；重置连续成功计数
     否则:
         反缩放、裁剪、更新参数；成功计数 +1
         若成功计数达到 growth_interval: scale ← scale × growth_factor；计数清零
```

**复杂度与代价。** 设张量元素数 $N$、单样本字节 $s_b$、每步计算时间 $t_g$。AMP 的算子级转换增加少量类型转换与可能的回退内核开销，但把带宽/算力受限的矩阵乘与激活流量按格式位宽降低（FP16/BF16 相对 FP32 数据量减半）；代价是溢出跳过步、额外的主权重/FP32 状态以及调试复杂度。DataLoader 的稳态吞吐受 $\min(W/t_c, R/s_b)$ 约束，内存开销随 worker 数与 `prefetch_factor` 增加（大概 $O(W\cdot\text{prefetch}\cdot B\cdot s_b)$ 的队列缓冲，加上数据集副本）；编译的图捕获与优化时间 $T_{\text{compile}}$ 是一次性或每次重编译成本，稳态收益来自减少启动次数、融合后减少的字节流量与更好的内核调度；若发生 $R_{\text{recomp}}$ 次重编译，总成本为 $T_{\text{compile}}\cdot R_{\text{recomp}}$ 加上可能的 eager 回退时间。所有优化都应以“稳态每步时间/吞吐 + 峰值显存 + 数值正确性”三维评估。

| 格式 | 位宽（符号+指数+尾数） | 范围（约） | $[1,2)$ 间距 | 单位舍入误差 $u$ | 典型用途与注意 |
| --- | --- | --- | --- | --- | --- |
| FP32 | 1+8+23 | $10^{\pm38}$ | $2^{-23}\approx1.19\times10^{-7}$ | $2^{-24}\approx5.96\times10^{-8}$ | 主权重、优化器状态、敏感归约/损失 |
| TF32 | 1+8+10 | 同 FP32 | $2^{-10}\approx9.77\times10^{-4}$ | $2^{-11}\approx4.88\times10^{-4}$ | NVIDIA 张量核心矩阵乘内部精度；非通用存储格式 |
| FP16 | 1+5+10 | 最大 65504，最小正规 $6.10\times10^{-5}$ | $2^{-10}\approx9.77\times10^{-4}$ | $2^{-11}\approx4.88\times10^{-4}$ | 高吞吐/省显存；需 GradScaler，防下溢/溢出 |
| BF16 | 1+8+7 | 同 FP32（最大 $\approx3.39\times10^{38}$） | $2^{-7}\approx7.81\times10^{-3}$ | $2^{-8}\approx3.91\times10^{-3}$ | 稳定、通常无需 loss scale；尾数粗，需检查精度 |
| FP8（概念对照） | 常见 E4M3 / E5M2 | 依格式很窄 | 依尾数 | 依尾数 | 需缩放/分块策略；见 [Scaling Laws for Precision](source:precision-scaling-2024)；不在本节默认推荐范围 |

| 优化手段 | 解决的问题 | 代价/风险 | 何时不该用 |
| --- | --- | --- | --- |
| `autocast` + FP16/BF16 | 减少矩阵乘/激活的算力与带宽 | 数值溢出、算子回退、类型转换 | 模型数值敏感且无验证；硬件无低精度加速 |
| `GradScaler` | 防 FP16 梯度下溢 | 溢出时跳过步、需正确 unscale/裁剪/检查点保存 | 只用 BF16/FP32 时通常不需要；缩放设置不当会频繁跳过 |
| 主权重/优化器 FP32 | 防更新被低精度舍入掉 | 显存/带宽开销 | 显式研究低精度训练并验证收敛时（仍常保留 FP32 状态） |
| DataLoader 多 worker + prefetch | 隐藏 CPU 解码/增强与 I/O | 内存/CPU 争用、启动开销、随机性变化 | 数据集小、CPU 核少、样本可全部缓存；或瓶颈在 GPU 计算 |
| `pin_memory` + `non_blocking` | 重叠 H2D 与计算 | 固定内存占用、流同步错误风险 | 无 GPU / 不需要传输；内存紧张 |
| `torch.compile` | 减少 Python/launch 开销、融合逐元素链 | 编译/重编译时间、图断点、调试难、数值最后几位变化 | 动态控制流/形状频繁变化且无法符号化；图太小收益不抵开销 |
| 梯度检查点 | 降低反向激活显存 | 重算时间、随机/BN 一致性 | 显存不紧或计算瓶颈；随机层重算未处理 |
| 梯度累积 | 保持大有效 batch 同时减小 microbatch 激活 | 不降低每步激活峰值（相对 microbatch 未变）、更新频率降低 | 需要 BatchNorm 批统计与全批一致；可用同步 BN 或换归一化 |

## 手算示例

**例 1（精度格点与更新是否消失）。** 在 $[1,2)$ 内，FP16 的相邻可表示数为 $1+k\cdot2^{-10}$，半 ulp 为 $2^{-11}=4.8828125\times10^{-4}$。但 $\theta=1.0$ 恰在 2 的幂边界：向下相邻可表示数为 $1-2^{-11}=0.99951171875$，向上为 $1+2^{-10}$，向下舍入的阈值是 $1-2^{-12}=0.999755859375$（距离 $2^{-12}=2.4414\times10^{-4}$）。因此 $\theta=1.0$ 时更新 $-2\times10^{-4}$ 会被舍入回 $1.0$，更新 $-4\times10^{-4}$ 会舍入到 $1-2^{-11}=0.99951171875$；更新 $-1\times10^{-4}$ 在 FP16 下也舍入为 $1.0$，而 FP32 网格间距 $2^{-23}$ 约 $1.19\times10^{-7}$，能表示约 $1.0-839\cdot2^{-23}\approx0.9999$。BF16 在 $[1,2)$ 内半 ulp 为 $2^{-8}=3.90625\times10^{-3}$；在 $\theta=1.0$ 向下的阈值为 $2^{-9}=1.9531\times10^{-3}$，故 $-1\times10^{-3}$ 的更新被舍入回 $1.0$，而 $-4\times10^{-3}$ 会舍入到 $1-2^{-8}=0.99609375$。因此“FP16/BF16 训练”不能把参数、动量与更新都直接低精度化。

**例 2（loss scaling 的数值过程）。** 设当前 $S=2^{15}=32768$。某个真实梯度 $g=2\times10^{-6}$：未缩放时在 FP16 中是非正规数（约 34 个步长），缩放后 $g^{(S)}=0.065536$ 位于正规区，尾数 10 位可表示到约 $2^{-10}$ 相对精度；反向得到缩放梯度后除以 $2^{15}$，恢复 $g$。再看溢出：若某参数缩放梯度为 $4.0\times32768=131072>65504$，FP16 变为 `inf`，GradScaler 检测到后跳过本次更新并把 $S$ 减半为 16384；若该步真实梯度仍为 $4.0$，新乘积 $4.0\times16384=65536>65504$ 仍溢出，再减半到 8192，乘积 $32768$ 安全；策略继续到无溢出。相反，若连续 2000 步（默认 `growth_interval`）没有溢出，$S$ 乘 2，逐步回到更大的缩放以覆盖更小梯度。注意 `unscale_` 必须在裁剪前执行：若直接在缩放梯度上以 `max_norm=1.0` 裁剪，相当于把真实梯度阈值缩成 $1/S$，会过度裁剪甚至把梯度裁没。

**例 3（DataLoader 吞吐核算）。** 设数据集 $N=10^6$ 张 $100\times100\times3$ 的 uint8 图像，单样本 $s_b=30{,}000$ 字节；每 epoch 原始数据 $N s_b=3\times10^{10}$ 字节 $=30$ GB（$27.94$ GiB）。设存储读带宽 $R=200$ MB/s，则 I/O 下界 $30\text{ GB}/200\text{ MB/s}=150$ s。设 CPU 解码+增强 $t_c=3$ ms/样本：8 个 worker 的数据生产速率上界 $8/0.003=2667$ 样本/s，处理 $10^6$ 样本需 $375$ s；GPU 若每步处理 $B=64$、步时 $t_g=20$ ms，消费速率 $64/0.02=3200$ 样本/s，需 $312.5$ s。此时 $2667<3200$，GPU 会被数据饥饿拖慢；在流水线完全重叠时总时间取 CPU 侧约 $375$ s 为主导，若 I/O、CPU 处理与 GPU 计算不能充分重叠，则还可能接近各阶段时间之和。要匹配 GPU 需 $W\gtrsim 3\text{ ms}\times3200=9.6$，即至少 10 个有效 worker，或把 $t_c$ 降到 $2$ ms（$8/0.002=4000$ 样本/s），或增大每步计算量；把 `prefetch_factor` 设为 2 时每 worker 可提前排队 2 个批次，队列总缓冲约 $8\times2\times64\times30\text{ KB}\approx30.7$ MB，需把这部分内存计入预算。

**例 4（融合的带宽账）。** 对 $N=16{,}777{,}216$ 个 FP32 元素（64 MiB）执行 $y=\operatorname{relu}(\exp(\sin(x)))$。未融合：$\sin$ 读 64 MiB 写 64 MiB，$\exp$ 读 64 写 64，$\operatorname{relu}$ 读 64 写 64，总 384 MiB；以有效带宽 1 TB/s 计约 $0.384$ ms。融合为单内核：读输入 64 MiB 写输出 64 MiB，共 128 MiB，约 $0.128$ ms，理论带宽项 3 倍收益；此外少 2 次 kernel 启动（每次数微秒量级，对小规模更显著）。若同一批数据做的是 $4096\times4096$ 矩阵乘，则运算量约 $1.37\times10^{11}$ FLOP，按 20 TFLOP/s 约 6.9 ms，融合只能减少输出 epilogue 的少量读写，无法改变 6.9 ms 的算力下界。因此“编译/融合能加速多少”取决于原算子的算术强度与瓶颈类型。

**例 5（guard 与重编译）。** 设 `compiled = torch.compile(lambda x, w: x @ w)`。训练中 batch 形状依次为 $(32,768)$、$(64,768)$、$(32,768)$、$(64,768)$：若未标记动态维度，Dynamo 的 guard 记录第 0 维为 32，遇到 64 时 guard 失败、重新编译出另一静态图；之后在 32/64 间交替会反复检查或产生两套缓存（取决于缓存策略与版本），再加上序列长度变化可能触发第三、第四套编译。若每个 step 还因为最大长度不同产生不同 $(B,T)$，重编译次数迅速超过默认上限并回退到 eager。解决方式是：把可变维度用 `dynamic=True`/`mark_dynamic` 符号化，或把序列 pad 到少数分桶长度并固定 batch；同时用 profiler 确认编译后的稳定步时确实下降，而非被重编译与图断点抵消。

## 变体与对比

**混合精度策略变体。** ① 纯 FP32 基线：最稳、显存/带宽最大；② autocast + FP16 + GradScaler：精度较好、需处理溢出；③ autocast + BF16：范围宽、通常无需 scaler，尾数较粗；④ 手动把权重/激活转 FP16 而不维持 FP32 主权重：可能省显存但更新易消失、需自行处理 master weights/缩放，风险高；⑤ FP8 训练：收益更高但需要精细缩放/分块与稳定化，属于前沿与硬件特定方案，必须逐任务验证（见前沿部分）。`autocast` 是“算子级自动选择”而非“全局 dtype 转换”，这使同一模型可以同时拥有 FP32 参数/损失与低精度矩阵乘；它与 `GradScaler` 是正交工具——前者管算子计算格式，后者管梯度动态范围。

**数据加载变体。** ① `num_workers=0`：单进程、调试友好、无 worker 启动/复制开销，但 CPU 与 GPU 串行；② 多 worker + 预取：吞吐高，需注意内存与随机性；③ `persistent_workers=True`：省启动开销、适合多 epoch 小数据集；④ `IterableDataset`：适合流式/分片数据，需按 worker 手工分片；⑤ 预取到 GPU 的自定义流水线（多流、双缓冲）：进一步隐藏传输，但同步错误风险高；⑥ 离线缓存解码/打包的样本（如 memmap、分片二进制品）把 CPU 开销前移。选择取决于瓶颈位置：I/O 受限先做格式/存储，CPU 受限做并行与预处理优化，传输受限做固定内存与重叠，GPU 受限才考虑增大模型/批。

**编译与执行模式变体。** ① eager：调试、动态控制流、首次无编译开销；② `torch.compile` 默认模式：平衡编译时间与运行速度；③ `max-autotune` 等：更多内核候选与 CUDA Graph，编译时间长、对静态形状敏感；④ `fullgraph=True`：强制整图，遇到断点直接失败，用于发现隐藏回退；⑤ 导出/静态图部署（`torch.export` 等）：适合推理/跨框架，但要求更严格的图兼容性；⑥ 手写 Triton/CUDA 内核或使用库融合注意力（[Triton 文档](source:triton-docs)、[FlashAttention-3](source:flashattention-3)）：在特定瓶颈上往往优于自动编译，但维护成本与可移植性较差。没有一种模式在所有模型/形状下都最优，比较时应固定数值精度、批大小与硬件，并用稳态时间与显存峰值双指标。

| 瓶颈信号（profiler） | 可能原因 | 优先验证/改进 | 不应误判为 |
| --- | --- | --- | --- |
| GPU 有大段空闲，CPU 在跑 Python/算子 | Python 循环、逐算子 launch、同步 `.item()`/`.cpu()`、数据等待 | 合并算子/`torch.compile`、去掉同步点、检查 DataLoader 队列 | GPU 算力不足 |
| 大量小 kernel 且相邻有间隙 | 未融合逐元素链、kernel 启动开销 | 融合/编译、增大批量（注意显存/动态） | 内存带宽瓶颈（需看 kernel 类型与 roofline） |
| kernel 时间长但利用率低、内存吞吐高 | 带宽受限（elementwise、归一化、注意力中间矩阵） | 融合、减少中间落盘、布局/IO 感知内核、低精度 | 峰值 FLOP 不够 |
| 大量 memcpy / H2D、D2H | 数据迁移、CPU 同步、日志/指标、固定内存未启用 | `pin_memory`+异步流、减少传输、设备上累积 | 计算内核慢 |
| 显存峰值在反向突增或 OOM | 激活保存、计算图未释放、缓存/保留张量 | 检查点、降低 microbatch、检查 `no_grad`/detach、释放引用 | 参数本身太大（先算 $16N$ 状态） |
| 首次步骤很慢、后续快 | 编译/预热/内存池分配 | 单独报告预热后稳态；缓存编译结果；避免每步变形状 | 稳定态性能差 |
| 多个 CPU worker 占满但 GPU 仍空闲 | 主进程 collate 瓶颈、GIL、worker 数不足 | 简化 collate、增加 worker、检查 `prefetch_factor` 与存储 | 模型计算慢 |

## 误区、反例与边界

1. **“`autocast` 会把模型参数永久变成 FP16。”** 错。它只在作用域内按算子策略转换运算输入/输出；模型参数若以 FP32 创建则仍是 FP32，优化器状态也保持 FP32。要真正以 FP16 存储权重需显式 `.half()` 并自行处理主权重、更新与数值风险；那不再是通常意义的 autocast，且通常不推荐直接用于训练。
2. **“`autocast` 会自动处理所有自定义算子，不需要声明。”** 自定义 CUDA/Triton 或 `autograd.Function` 可能不在策略内，输入 dtype 可能不在预期范围（例如内部默认 FP32 而收到 FP16），需要 `custom_fwd`/`custom_bwd` 或显式转换；未处理时可能报错、回退或产生错误精度。不要假设框架能理解任意扩展的数值需求。
3. **“所有训练都需要 `GradScaler`。”** 只有 FP16 因指数范围窄易下溢/溢出通常需要；BF16 与 FP32 拥有相同指数范围，通常不需要。反过来，即使用了 BF16，梯度累积/裁剪的数值错误、溢出仍可能来自其他原因，不能把“没开 scaler”当作“不会有数值问题”。
4. **“在缩放梯度上直接裁剪与反缩放后裁剪等价。”** 不等价。裁剪的全局范数阈值为 `max_norm`；缩放梯度是真实梯度的 $S$ 倍，若直接裁剪，等效阈值变成 `max_norm`/$S$（或在 $S>1$ 时更容易触发），可能把有效梯度压得很小。正确顺序是 `scaler.unscale_(optimizer)` → `clip_grad_norm_` → `scaler.step` → `scaler.update`。`scaler.step` 内部会自动反缩放，但如果你已手动 unscale，它不会重复缩放；不要把梯度重复除两次。
5. **“`GradScaler` 遇到一次 `inf` 只丢弃那一个参数或那一个 batch 的梯度，其余继续更新。”** 默认会跳过整个优化器步骤（所有参数组），并把所有参数保持原值，以避免一部分参数用有效步、另一部分用污染梯度导致不一致；随后降低缩放。若自定义实现只清零局部梯度，可能破坏更新一致性。
6. **“`pin_memory=True` 会自动让数据加载变快。”** 固定内存只消除可分页内存在异步拷贝时的额外暂存，并与非阻塞拷贝/流配合才能重叠传输；若 `num_workers=0`、没有异步拷贝或瓶颈在 CPU 解码，`pin_memory` 没有收益甚至因固定内存拥堵而变慢。`non_blocking=True` 对可分页源张量也不保证异步。
7. **“worker 越多越快。”** 增加 worker 会增加进程与数据集副本内存、CPU 核与内存带宽争用，并可能使主进程 collate 或共享内存拷贝成为新瓶颈；每个 epoch 还有 worker 启动成本（除非 `persistent_workers=True`）。超过物理核数后，上下文切换和缓存抖动会让吞吐下降。应以实测每步时间与 CPU 利用率判断。
8. **“`torch.compile` 总是更快，且结果与 eager 逐位相同。”** 编译有首次编译与重编译开销；图断点、动态形状、小图、自定义算子和不支持的 Python 构造会让收益消失甚至变慢；融合会改变中间舍入、FMA 与归约顺序，结果允许在数值容差内不同，但若差异超出容差可能是语义/算子实现问题。此外，编译可能影响随机数生成器语义、异常堆栈与调试，生产环境需做正确性回归。
9. **“`torch.compile` 会自动处理动态 batch/序列长度。”** 只有把相应维度标记为动态或使用 `dynamic=True` 才避免按每个 shape 特化 guard；否则每个新形状都可能重编译，超过重编译上限退回 eager。动态形状也并非免费：可能生成带边界检查/掩码的内核、性能低于静态特化；需要在“形状多样性”和“内核效率”间做分桶或 pad 权衡。
10. **“profiler 看到的 CUDA 时间可以直接当性能基准，无需同步或预热。”** CUDA 异步执行、首次内核/内存池初始化与编译都会污染计时；缺少 `synchronize` 或用 profiler 自身计时会导致低估/高估。应在关闭/开启 profiling 两种条件下分别测量稳态时间、记录峰值显存，并固定随机种子与输入形状；否则你会优化一个不存在的瓶颈。
11. **“`DataLoader` 的随机性在固定 `torch.manual_seed` 后必然可复现。”** 多 worker 的随机种子由框架按基础种子分配给各 worker，样本顺序、worker 调度与主进程/worker 内 RNG 调用顺序会影响结果；改变 `num_workers`、`persistent_workers` 或预处理中的随机调用，可能改变增强结果与训练轨迹。可复现性需同时控制 worker 种子、采样器状态与数据顺序（见 [PyTorch 复现性文档](source:pytorch-randomness)）。
12. **“把 loss 乘一个大数做 loss scaling 就能用 FP16，不需要 GradScaler。”** 固定大缩放会在梯度大时溢出，小梯度时又不够；没有溢出检测与回退会静默把 `inf` 写进参数。动态缩放需要与优化器步骤、裁剪、检查点和验证同步；手工实现容易漏掉 `unscale` 或检查时机，除非有明确理由，优先用官方实现的语义。

## 前沿与开放问题

本单元处于数值格式、数据系统与编译器三者的交汇，2024 年后工作集中在“更低精度、更少数据搬运、更少人工内核”：

- **低精度与 IO 感知内核。** [FlashAttention-3](source:flashattention-3)（Shah 等，2024，预印本）利用 Hopper 的异步指令与 FP8 低精度路径，把注意力计算与 HBM 数据搬移流水化；[FlashAttention on a Napkin](source:flash-attention-napkin-2024)（2024）以 IO 复杂度与 tiling 解释为什么减少全局内存读写能带来数量级收益；[AI and Memory Wall](source:ai-memory-wall)（Gholami 等，2024，IEEE Micro 综述）指出带宽增长落后于算力，使布局、精度与数据搬运成为系统设计的核心约束。开放问题：FP8 的缩放粒度/块级量化、异步流水在可移植性与可调试性上的代价、自动编译器与手写 IO 感知内核的边界。
- **低精度训练的缩放规律与稳定性。** [Scaling Laws for Precision](source:precision-scaling-2024)（Kumar 等，2024，预印本）给出精度误差随模型规模与训练 token 数变化的经验规律，提示过度训练会放大低精度损失；该结论依赖模型、格式与配方，尚需跨硬件/跨架构验证。开放问题：如何在训练中动态选择每层/每算子的精度与缩放；主权重/优化器状态的精度与恢复语义；数值稳定与吞吐的统一评估协议。
- **图编译、动态形状与编译器后端。** PyTorch 官方文档描述了 `torch.compile` 的捕获/编译/guard 语义及编译器后端的分工（[torch.compile 文档](source:pytorch-compile)、[torch.compile 文档（编译器）](source:pytorch-compiler-docs)，2025）；[Triton 文档](source:triton-docs)（2025）展示了用 Python 编写 GPU 内核的编译器路线；[JAX 文档](source:jax-docs)（2025）提供 XLA 函数式编译的对照。开放问题：如何减少图断点与动态形状重编译而不牺牲动态控制流表达力；如何让编译后的反向图在重计算、随机数与自定义算子下语义一致；编译时间、可调试性与稳态性能的自动权衡。
- **数据管道的系统化。** 多进程预取与固定内存已是框架默认，但数据解码/增强与存储格式（分片、内存映射、二进制打包）在大规模训练中仍常成为瓶颈；GPU 侧数据加载、异步拷贝与分布式分片如何与训练计算协同、如何保持可复现性，是工程与系统研究的持续问题（[PyTorch 复现性文档](source:pytorch-randomness) 给出随机性视角；更系统的数据供给见 `sys.train.data` 与 `sys.hw.storage`）。

## 自测与面试追问

以下为自测，不是企业真题。

1. **概念/计算题**：FP16、BF16、TF32 的指数位与尾数位各是多少？在 $[1,2)$ 内相邻数的间距与单位舍入误差各是多少？为什么 BF16 通常不需要 `GradScaler` 而 FP16 需要？  
   *要点*：FP16 1+5+10，间距 $2^{-10}$，$u=2^{-11}$，最大 65504，最小正规 $2^{-14}$；BF16 1+8+7，间距 $2^{-7}$，$u=2^{-8}$，指数范围同 FP32；TF32 1+8+10（矩阵乘内部）。BF16 指数范围足够，不易溢出/下溢；FP16 范围窄，小梯度会落入非正规或下溢、大梯度溢出，因此用缩放把梯度移到正规范围并在溢出时跳过。
2. **推导/流程题**：写出 FP16 训练中使用 `autocast` 与 `GradScaler` 的完整顺序，说明为什么 `unscale_` 必须在 `clip_grad_norm_` 之前、`scaler.update()` 在 `step` 之后。  
   *要点*：前向/损失在 autocast 内；`scaler.scale(loss).backward()` 得缩放梯度；`scaler.unscale_(optimizer)` 恢复真实尺度；`clip_grad_norm_` 用真实尺度；`scaler.step(optimizer)` 检查溢出并决定是否更新；`scaler.update()` 根据本步是否溢出与连续成功计数调整 scale 供下一步用。若先裁剪会按缩放尺度错误裁剪；`update` 依赖 `step` 的溢出检测结果。
3. **估算题**：数据集有 $2\times10^6$ 个样本，每样本 64 KB；每个 worker 处理一个样本的 CPU 时间为 2 ms，共 16 个 worker；存储读带宽 500 MB/s；GPU 每步处理 128 个样本、步时 25 ms。判断瓶颈，估算每 epoch 各阶段时间下界并提出一个改进。  
   *要点*：数据量 $2\times10^6\times64\text{ KB}=128$ GB；I/O 下界 $128\text{ GB}/500\text{ MB/s}=256$ s；CPU 吞吐 $16/0.002=8000$ 样本/s，需 250 s；GPU 吞吐 $128/0.025=5120$ 样本/s，需 $390.6$ s。瓶颈在 GPU 计算（390.6 s 最大）；若提高 CPU 压力或带宽下降则会转移。改进取决于实际 profiler：GPU 计算可优化内核/编译/精度；若 CPU/IO 接近瓶颈则增加 worker/缓存。
4. **诊断题**：训练启用 `torch.compile` 后第一周正常，后来有人把输入序列按每个 batch 的长度动态截断且长度变化很大，日志显示每步有编译耗时、GPU 利用率下降。如何定位与修复？  
   *要点*：典型动态形状触发 guard 失效与重编译（超过上限可能回退 eager）。用 Dynamo 日志/`explain` 确认重编译原因是 shape；修复可把长度 pad/分桶到静态形状、`dynamic=True`/`mark_dynamic` 符号化可变维度、减少每步变形状的来源；验证稳态时间与数值容差，检查图断点是否因数据依赖控制流引入。
5. **设计题**：你有一个显存瓶颈的 Transformer 训练任务（显存峰值在反向激活），同时每个 step 时间中约 30% 是 CPU 上的 Python/小内核启动。给出一个分阶段优化方案，并说明如何验证每一步有效且不破坏正确性。  
   *要点*：先核算参数/梯度/优化器 $16N$ 与实测激活峰值、profiler 定位 CPU/launch 与带宽/kernel；阶段一：AMP（BF16 或带 scaler 的 FP16）+ 固定微批/梯度累积，验证数值与收敛；阶段二：激活检查点或选择性重计算降显存，注意随机/BN 一致性；阶段三：`torch.compile` 融合小算子、动态形状处理、必要时更大 batch/融合注意力内核；阶段四：DataLoader pining/预取与异步拷贝若数据成为瓶颈。每步用固定种子 A/B、eager 对照、梯度检查与 `allclose`、稳态步时与峰值显存指标验证，避免同时改多项导致无法归因。

## 参考资料与覆盖检查

- PyTorch 团队，*Automatic Mixed Precision (AMP) Documentation*：autocast 策略、算子回退、GradScaler 与自定义算子（[pytorch-amp](source:pytorch-amp)）。
- PyTorch 团队，*torch.compile Documentation*：图捕获、guard、图断点、后端与动态形状（[pytorch-compile](source:pytorch-compile)）。
- PyTorch 团队，*torch.compile documentation（编译器）*：编译器架构与后端细节（[pytorch-compiler-docs](source:pytorch-compiler-docs)）。
- PyTorch 团队，*DataLoader Documentation*：worker、预取、固定内存与数据集语义（[pytorch-data-docs](source:pytorch-data-docs)）。
- Gholami et al., *AI and Memory Wall*（IEEE Micro 2024）：带宽瓶颈与算术强度（[ai-memory-wall](source:ai-memory-wall)）。
- Shah et al., *FlashAttention-3*（2024，预印本）：异步与低精度 IO 感知内核（[flashattention-3](source:flashattention-3)）。
- *FlashAttention on a Napkin*（2024）：IO 复杂度的图示分析（[flash-attention-napkin-2024](source:flash-attention-napkin-2024)）。
- Kumar et al., *Scaling Laws for Precision*（2024，预印本）：低精度与规模/数据量的经验关系（[precision-scaling-2024](source:precision-scaling-2024)）。
- PyTorch 团队，*Reproducibility* 文档：随机性与多 worker 复现问题（[pytorch-randomness](source:pytorch-randomness)）。

**覆盖检查。** 本单元对应知识要点：① `autocast`/`GradScaler` 与算子回退——见“严格定义”“推导 1–3”“手算例 1–2”与对比表；② DataLoader 的 worker、`pin_memory` 与预取——见“推导 4”“算法流程”“手算例 3”与误区 6–7、11；③ `torch.compile` 的图断点与动态形状——见“推导 5”“手算例 5”与误区 8–9；④ profiler 定位 kernel/内存/Python 开销——见“推导 6”与瓶颈信号表、误区 10。与 [nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim) 的边界：本单元讲执行时的精度/供给/编译机制，优化器数学与检查点语义在单元 3；与 [数值稳定性与混合精度](unit:fnd.dl.training.numeric-stability) 的边界：本单元给格式与框架机制，训练故障的系统诊断（loss spike、裁剪、学习率交互）归训练实践主题；算子与内核实现细节见 [GPU 编程与算子](topic:sys.hw.kernels)、[计算图与编译器](topic:sys.hw.compilers)。
