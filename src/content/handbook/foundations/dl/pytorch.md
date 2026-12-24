---
uid: fnd.dl.pytorch
kind: topic
title: PyTorch 与自动微分
description: 从动态计算图、张量存储布局、模块与优化器状态到混合精度、数据管道与 torch.compile，理解深度学习框架的可执行语义及其性能与正确性边界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

数学上写下一个损失函数只完成了一半工作：真正训练模型时，必须把参数、数据、随机性与梯度变成在 CPU/GPU 上执行的程序，并在数千步迭代中保持数值正确、显存可控、可复现与可恢复。框架代码里大量“看起来等价”的写法——`view` 与 `reshape`、`backward` 前是否清零梯度、`model.eval()` 与 `torch.no_grad()`、FP16 与 BF16、`DataLoader` 的多个 worker——在语义、内存或性能上并不等价。本模块回答：**PyTorch 如何在动态计算图上记录并反向传播梯度？张量、模块、优化器与检查点各持有怎样的状态？混合精度、数据并行加载与图编译如何改变执行路径？这些机制在什么条件下会失效或给出与数学定义不同的结果？**

本模块不从“如何安装 CUDA”讲起，而是沿着一条可验证的机制链展开：数组如何存放在内存（[张量、广播与设备管理](unit:fnd.dl.pytorch.tensors)）→ 运算如何构成计算图并计算 VJP（[计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)）→ 参数与训练状态如何注册、更新与持久化（[nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim)）→ 低精度、数据管道与编译如何改变执行效率（[混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile)）→ 这些机制如何在一个最小 GPT 中汇合（[从最小实现理解训练到生成](unit:fnd.dl.pytorch.minimal-gpt)）。学完本模块，你应能

- 由形状、步长与偏移判断一次张量操作是视图还是拷贝，并解释广播如何在不复制数据的前提下改变有效形状；
- 说明动态图何时记录梯度、叶子张量的定义、梯度累积、`detach`/`no_grad`/`inference_mode` 的差别，以及前向模式与反向模式的代价差异；
- 追踪 `nn.Module` 的参数/缓冲区注册、`state_dict` 键、优化器状态内存与断点续训所需随机状态；
- 分析 AMP 的算子级转换与损失缩放、`DataLoader` 的吞吐瓶颈与 `torch.compile` 的图捕获、图断点与重编译；
- 在不依赖封装的前提下解释最小 GPT 的嵌入、因果注意力、交叉熵、梯度累积与 KV 缓存采样。

需要明确本模块与其他主题的边界：反向传播的链式法则推导见 [神经网络与反向传播](topic:fnd.dl.neural)，特别是 [计算图与反向传播](unit:fnd.dl.neural.backprop) 与 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)；数值稳定性的通用诊断见 [数值稳定性与混合精度](unit:fnd.dl.training.numeric-stability)；注意力数学与 Transformer 块的归一化放置见 [注意力机制](topic:core.arch.attention) 与 [Transformer 块](topic:core.arch.block)；分布式训练与显存分片见 [并行策略](topic:sys.train.parallel) 与 [显存管理与重计算](topic:sys.train.memory)；编译器 IR 与内核生成见 [计算图与编译器](topic:sys.hw.compilers)。本模块只讲框架语义、张量生命周期、状态管理与执行机制，不重复上述推导。

## 执行主线速览

把整个模块压缩成一页，核心是一次训练步所连接的四类对象：参数 $\theta$、标量损失 $L(\theta)$、梯度 $\nabla_\theta L$ 与优化器状态。对平均损失与 AdamW 类更新，有

$$
L(\theta)=\frac{1}{N}\sum_{i=1}^{N}\ell\big(f_\theta(x_i),y_i\big),\qquad
g=\nabla_\theta L,\qquad
\theta\leftarrow\theta-\eta\frac{\hat m}{\sqrt{\hat v}+\epsilon}-\eta\lambda\theta,
$$

其中 $\hat m,\hat v$ 来自梯度的偏差修正一阶/二阶矩；状态显存粗略按参数量 $N_{\text{p}}$ 估为 $M_{\text{state}}\approx(4+4+4+4)N_{\text{p}}=16N_{\text{p}}$ 字节（参数、梯度、两个 Adam 状态各 FP32），不含激活。执行时还要叠加张量布局、数据供给与图编译三层：

```text
输入: 模型、优化器、数据迭代器（可能多进程）、autocast 上下文
for batch in loader:                       # 供给层：worker 预取、固定内存、异步 H2D
    optimizer.zero_grad(set_to_none=True)
    with autocast(...):                    # 数值层：算子级低精度，敏感算子回退 FP32
        loss = loss_fn(compiled_model(x), y)
    loss.backward()                        # 微分层：动态图反向、VJP、梯度累积
    scaler.unscale_(optimizer)             # AMP FP16 时恢复真实梯度尺度
    clip_grad_norm_(params, max_norm)      # 按真实梯度范数裁剪
    scaler.step(optimizer); scaler.update() # 未用 AMP 时直接 optimizer.step()
    scheduler.step()                       # 按优化器步推进学习率
```

这张速览不替代各单元的推导与条件：VJP 的方向与内存语义见单元 2，优化器状态与检查点见单元 3，精度/数据/编译的边界见单元 4，完整模型中的掩码、损失对齐与 KV 缓存见单元 5。

## 知识树与单元分工

五个单元按“数据与内存 → 微分执行 → 状态与更新 → 性能与编译 → 集成实现”形成依赖链，前一单元的概念在后一单元被反复调用，但各自只承担不同问题。

| 顺序 | 知识单元 | 核心问题 | 关键输出 | 主要依赖 |
| --- | --- | --- | --- | --- |
| 1 | [张量、广播与设备管理](unit:fnd.dl.pytorch.tensors) | 多维数组如何存放、如何共享存储？ | 形状/步长/偏移地址公式、视图与拷贝、广播步长 0、固定内存与异步拷贝、版本计数 | [张量与线性映射](unit:fnd.math.linear.tensor-ops) |
| 2 | [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd) | 程序如何自动产生梯度？ | 动态 DAG、叶子与 `grad_fn`、VJP/JVP 复杂度、拓扑逆序、`detach`/`no_grad`、检查点 | 单元 1、[反向传播](unit:fnd.dl.neural.backprop) |
| 3 | [nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim) | 参数、状态与检查点如何管理？ | 参数/缓冲区注册、`state_dict`、参数组、AdamW 更新、train/eval、RNG 与续训 | 单元 2、[优化算法](topic:fnd.ml.optimization) |
| 4 | [混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile) | 如何让同一个数学程序更快且不溢出？ | FP16/BF16 数值格点、autocast/GradScaler、worker 流水线、图捕获/图断点/融合、profiler | 单元 1、单元 3、[训练实践](topic:fnd.dl.training) |
| 5 | [从最小实现理解训练到生成](unit:fnd.dl.pytorch.minimal-gpt) | 各组件如何在完整模型中配合？ | 嵌入与位置、因果掩码、交叉熵梯度、梯度累积、AdamW、温度采样与 KV 缓存 | 单元 1–4、[自回归模型](unit:fnd.dl.generative.autoregressive) |

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="pt-tree-title pt-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="pt-tree-title">PyTorch 主题的五单元依赖与数据流</title>
<desc id="pt-tree-desc">从张量与设备出发，经过 autograd 计算图与 Module/优化器状态，进入 AMP、数据加载和 torch.compile 性能机制，最后在最小 GPT 中汇合；右侧标注对应的底层系统主题。</desc>
<defs><marker id="pt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="#eef4f2" stroke="#057465" stroke-width="1.5">
<rect x="20" y="30" width="150" height="52" rx="8"/>
<rect x="200" y="30" width="150" height="52" rx="8"/>
<rect x="380" y="30" width="150" height="52" rx="8"/>
<rect x="560" y="30" width="170" height="52" rx="8"/>
<rect x="280" y="150" width="220" height="58" rx="8" fill="#f6f1e7" stroke="#8a6a2f"/>
</g>
<g fill="#152234" font-size="13" font-family="sans-serif" text-anchor="middle">
<text x="95" y="52">1 张量·广播·设备</text>
<text x="95" y="69">存储 / 布局 / 拷贝</text>
<text x="275" y="52">2 自动微分</text>
<text x="275" y="69">动态图 / VJP / 释放</text>
<text x="455" y="52">3 Module·优化器</text>
<text x="455" y="69">状态 / 检查点</text>
<text x="645" y="52">4 AMP·DataLoader</text>
<text x="645" y="69">torch.compile</text>
<text x="390" y="175">5 最小 GPT 集成</text>
<text x="390" y="193">训练步骤 · 因果注意力 · KV 缓存</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#pt-arrow)">
<path d="M170 56 H196"/>
<path d="M350 56 H376"/>
<path d="M530 56 H556"/>
<path d="M455 86 V120 H390 V146"/>
<path d="M645 86 V170 H504"/>
</g>
<g fill="#586779" font-size="11" font-family="sans-serif">
<text x="495" y="225">对应：sys.hw.compilers · sys.train.memory · core.arch.attention</text>
</g>
</svg>
<figcaption>

图 1：五个单元共享“张量—计算图—执行”主干；单元 4 的性能机制作用在单元 1–3 的执行路径上，单元 5 把它们组合成可训练、可生成的模型。

</figcaption>
</figure>

## 在技术演进主线中的位置

深度学习框架的历史可以理解为“可微程序的执行模型”之争。早期静态图框架先声明符号计算图、再编译执行，适合全局优化，但调试和控制流代价高；PyTorch 以“定义即运行”的命令式风格出现，前向时用 Python 动态记录运算，反向时沿记录图求导（[Paszke et al., 2019](source:paszke-2019-pytorch)）。这一设计把模型定义、张量计算与 Python 控制流统一起来：`for` 循环、条件分支和递归网络可以直接按执行路径建图，代价是每一步都有 Python 与调度开销，且计算图随数据变化。

2022 年之后，框架进入“动态图易用性 + 编译器性能”的阶段：`torch.compile` 在图捕获阶段把 Python 字节码追踪为算子图，在保持命令式前端的同时交给编译器融合算子、生成 Triton/C++ 内核（[PyTorch Compiler 文档](source:pytorch-compile)）。与此同时，混合精度从“手动 cast”演化为算子级 `autocast` 与动态 `GradScaler`，低精度进一步走向 FP8；数据加载从单线程迭代扩展为多进程预取与异步主机—设备拷贝；大模型又把优化器状态、检查点与激活重计算推到系统层，交由 [并行策略](topic:sys.train.parallel)、[显存管理与重计算](topic:sys.train.memory) 与 [检查点与容错](topic:sys.train.cluster) 处理。PyTorch 主题因此处在“数学表达”与“系统实现”的接口：它把张量语义、微分语义与状态语义暴露为可组合 API，也把这些语义的性能边界暴露给编译器与硬件。

| 阶段 | 代表形态 | 核心改进 | 遗留问题 | 对应单元 |
| --- | --- | --- | --- | --- |
| 符号静态图 | 先构图后执行 | 全局图优化、跨设备部署 | 控制流与调试困难、图与 Python 割裂 | [自动微分](unit:fnd.dl.pytorch.autograd) 中的前/反向模式对比 |
| 命令式动态图 | 前向即时执行并记录 | 可调试、可变控制流、Python 原生 | Python/launch 开销、内存峰值 | 单元 1–3 |
| 图捕获与编译 | Dynamo → Inductor | 融合、内核生成、减少中间读写 | 图断点、动态形状重编译、可调试性下降 | [AMP、数据与编译](unit:fnd.dl.pytorch.amp-data-compile) |
| 大规模训练系统 | 分片、检查点、低精度 | 突破单卡显存与带宽限制 | 状态一致性与可复现性 | 单元 3–5，延伸至 `sys.train` |

## 先修与跨领域关联

本主题的硬先修是 [神经网络与反向传播](topic:fnd.dl.neural) 与 [线性代数与矩阵分析](topic:fnd.math.linear)。具体而言：读单元 1 前应掌握 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops) 中的形状、广播与收缩；读单元 2 前应能写出向量—Jacobian 积与 Jacobian—向量积（[矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)），并知道反向传播链式法则（[计算图与反向传播](unit:fnd.dl.neural.backprop)）；读单元 3 前应理解损失函数与优化器目标（[输出层与损失函数](unit:fnd.dl.neural.loss-output)、[机器学习与优化](topic:fnd.ml.optimization)）。

跨领域关联如下：

| 关联方向 | 与本模块的接口 | 不适合放在本模块的内容 |
| --- | --- | --- |
| [GPU 架构与性能模型](topic:sys.hw.gpu)、[GPU 编程与算子](topic:sys.hw.kernels) | 内存层次、带宽、kernel 融合与异步拷贝的硬件原因 | CUDA 编程模型、Triton 内核实现细节 |
| [计算图与编译器](topic:sys.hw.compilers) | IR、pass、图捕获与后端选择的编译器视角 | 具体编译 pass 实现 |
| [训练实践](topic:fnd.dl.training) | 学习率、梯度裁剪、数值故障诊断 | 调参流程与实验管理 |
| [并行策略](topic:sys.train.parallel)、[检查点与容错](topic:sys.train.cluster) | `state_dict` 如何被分片、重分片与持久化 | 通信拓扑、集合通信与调度 |
| [注意力机制](topic:core.arch.attention)、[Transformer 块](topic:core.arch.block) | GPT 中张量形状与块结构的外部定义 | Q/K/V 推导、归一化类型与放置的理论 |
| [自回归模型](unit:fnd.dl.generative.autoregressive) | 最小 GPT 的训练目标与采样语义 | 一般自回归分布与教师强制的生成模型分类 |

## 学习路线与学习成果

**路线 A（工程实现优先）。** 从单元 1、2 建立张量与计算图直觉，跳过重复的数学推导，直接阅读单元 3 的训练状态与检查点，再用单元 4 的 AMP/DataLoader/compile 做性能实验，最后以单元 5 的最小 GPT 串起来。适合已有 PyTorch 经验、准备做 AI Infra 或后训练工程的读者。

**路线 B（数学与机制优先）。** 先修反向传播与矩阵求导，按 1→5 顺序阅读，重点复算广播 VJP、拓扑逆序累积、AdamW 步、FP16 格点与交叉熵梯度。适合要从第一性原理理解框架语义的读者，也为 [扩散模型与流匹配](topic:fnd.dl.diffusion) 与 [深度学习理论](topic:fnd.dl.theory) 中涉及自动微分和内存的计算打底。

**路线 C（系统与编译方向）。** 完成单元 1–4 后，重点研究单元 4 的图捕获/图断点、单元 2 的 saved tensors 生命周期与单元 1 的内存布局，再进入 [计算图与编译器](topic:sys.hw.compilers)、[显存管理与重计算](topic:sys.train.memory) 与 [GPU 编程与算子](topic:sys.hw.kernels)。适合做内核、编译或推理优化的读者。

可观察的学习成果：① 能手算任意形状张量的地址与广播后有效步长，并解释一次操作是否拷贝；② 能用计算图拓扑排序证明梯度累积，区分 VJP/JVP 的代价并写出正确使用 `no_grad`/`detach` 的模式；③ 能列出训练检查点的完整状态清单，并说明漏掉 RNG 或优化器状态会发生什么；④ 能对一次训练给出 AMP、数据管道与编译瓶颈的定量诊断；⑤ 能写出最小因果注意力的形状演算、交叉熵梯度与 KV 缓存增量采样公式。检查方式：每单元完成后运行 `node scripts/theory-report.mjs` 确认结构无问题；用有限差分核对自写梯度；用 shell 代码、形状打印与 profiler 验证每个性能判断。

## 研究前沿与开放问题

本主题的前沿集中在“如何在保留动态图语义的同时获得静态图性能”，以及“低精度与大规模状态管理下的数值边界”。以下只引用已核验来源：

- **图捕获、算子融合与编译边界。** PyTorch 官方编译器文档描述了 `torch.compile` 从 Python 图捕获到后端代码生成的分层流程，以及图断点、动态形状与重编译的机制（[torch.compile 文档](source:pytorch-compile)）；[JAX 文档](source:jax-docs) 则提供“函数式变换 + XLA”对照路线。开放问题包括：数据依赖控制流、随机性与自定义算子如何在不破坏语义的前提下被完整捕获；动态形状 specialization 与编译时间/性能的权衡；编译产物在不同硬件上的可移植性。
- **IO 感知与低精度内核。** FlashAttention-3 在 Hopper 上结合异步指令与 FP8 低精度设计注意力内核（[Shah et al., 2024](source:flashattention-3)，预印本），IO 感知的图示分析把 HBM 读写和算术强度作为核心量（[FlashAttention on a Napkin, 2024](source:flash-attention-napkin-2024)）；“内存墙”综述指出带宽而非峰值算力已成为许多 AI 负载的瓶颈（[Gholami et al., 2024](source:ai-memory-wall)）。开放问题：FP8 的数值稳定范围与缩放粒度、低精度训练与模型/数据规模的耦合（[Scaling Laws for Precision, 2024](source:precision-scaling-2024)，预印本）、以及编译器自动融合能在多大程度上替代手写内核。
- **框架语义与大模型状态管理。** 动态图自动微分与编译结合后，如何保持高阶导、hook、异常处理与可调试性仍不完善；优化器状态与 KV 缓存的内存压力推动了分片检查点（[Distributed Checkpoint 文档](source:pytorch-dcp-docs)）、低秩优化器状态（[GaLore, 2024](source:zhao-2024-galore)）与 KV 缓存压缩研究（[The KV Cache Is the New Memory Wall, 2026](source:kv-cache-memory-wall-2026)，预印本）。这些方法的正确性验证、确定性复现（[PyTorch 复现性文档](source:pytorch-randomness)）与跨硬件一致性仍是活跃问题。

## 单元阅读顺序与检查方式

推荐按 order 顺序阅读，每单元内部依次完成“动机—定义—推导—手算—误区—自测”：

1. [张量、广播与设备管理](unit:fnd.dl.pytorch.tensors)（order 1）——检查：由给定 shape/stride/offset 计算元素地址；判断 `view`/`reshape` 是否拷贝；手算广播 VJP；解释版本计数报错。
2. [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)（order 2）——检查：手算 fan-out 表达式的梯度；比较 VJP/JVP 代价；说明 `detach`、`no_grad`、`inference_mode` 的差异。
3. [nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim)（order 3）——检查：写出模块 `state_dict` 键；手算一步 Adam/AdamW；列出完整检查点清单并指出 `eval()` 的边界。
4. [混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile)（order 4）——检查：计算 FP16/BF16 的间距与范围；推导 loss scaling 流程；估算 DataLoader 吞吐；解释图断点与重编译触发条件。
5. [从最小实现理解训练到生成](unit:fnd.dl.pytorch.minimal-gpt)（order 5）——检查：手算因果 softmax 与交叉熵梯度；推导梯度累积等价条件；计算 KV 缓存显存并解释温度/top-k 采样。

**回看规则。** 单元 3 的优化器状态卡住回单元 2 的梯度累积；单元 4 的编译/内存问题回单元 1 的存储布局与单元 2 的 saved tensors；单元 5 的注意力形状回单元 1 的批量矩阵乘与 [注意力机制](topic:core.arch.attention)。完成本模块后，建议继续 [深度学习训练实践](topic:fnd.dl.training) 做故障实验，并进入 [计算图与编译器](topic:sys.hw.compilers) 与 [显存管理与重计算](topic:sys.train.memory) 延伸系统视角。
