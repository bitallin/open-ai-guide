---
uid: sys.train.memory.fragment
kind: unit
title: "内存分配、碎片与峰值控制"
description: "解释 PyTorch caching allocator 的 allocated/reserved、碎片与 CUDA Graph 固定地址，给出训练峰值显存的分解、静态估算与诊断方法。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

最让人困惑的 OOM 往往不是“模型太大”：`nvidia-smi` 显示显存接近 80 GB，`torch.cuda.memory_allocated()` 却只有 66 GB；把 batch 调小一点又能跑；或者前一步还正常，换一个序列长度或动态 shape 就报 “CUDA out of memory”。这背后是训练显存的第二类问题：**分配器保留、碎片与峰值的时间叠加**。PyTorch 的 caching allocator 会缓存已释放的显存块，避免频繁调用 `cudaMalloc`/`cudaFree` 的同步与开销；但缓存块可能大小不一，下一请求找不到足够大的连续块，就会申请新段、推高 `reserved`，在容量边缘造成看似“还有空闲却分不出来”的局面。CUDA Graph 又把地址固定下来，提升小内核启动效率，却限制了动态形状；长序列、MoE 路由与动态 batch 让 shape 不断变化，碎片与峰值抖动更明显。

学完本单元，你应能：

1. 区分 `allocated` 与 `reserved`，解释 `reserved = allocated + cached` 以及碎片如何让 OOM 看起来“不合理”。
2. 写出训练峰值显存的分阶段公式：静态状态、激活、反向缓冲、通信缓冲、临时工作区、分配器碎片与 CUDA Graph 池各占什么位置。
3. 完成一次 7B 模型、FSDP2 分片与选择性重计算的峰值估算，并判断 OOM 是容量、碎片还是其他占用。
4. 说明梯度累积、及时释放中间张量、`expandable_segments:True`、`empty_cache()` 与 CUDA Graph 各自能解决什么、不能解决什么。
5. 设计一套诊断顺序：先看 `allocated`/`reserved` 与最大块，再看阶段时间线、其他库/进程占用与并行缓冲，最后才决定是否改模型或并行配置。

本单元不重复激活公式（见 [激活检查点与重计算](unit:sys.train.memory.activation)）、重计算策略（见 [激活检查点与重计算](unit:sys.train.memory.activation)）与卸载带宽模型（见 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)）；它把前三者的结果放进同一张峰值账本。参数分片语义见 [数据并行与 FSDP](unit:sys.train.parallel.dp)，模型权重检查点见 [集群检查点](unit:sys.train.cluster.checkpoint)。

## 先修与直觉

先修是 [激活检查点与重计算](unit:sys.train.memory.activation) 的 $M_0=sbh(34+5as/h)$ 与逐层检查点、[重计算](unit:sys.train.memory.activation) 的“显存换算力”、[卸载](unit:sys.train.memory.offload) 的层级搬运，以及 [GPU 显存层次](unit:sys.hw.gpu.memory) 中 HBM 容量与带宽的区别；若想理解分配器在 CUDA 运行时中的位置，可参考 [CUDA 编程](unit:sys.hw.kernels.cuda)。

直觉图像是“仓库货架”。`cudaMalloc` 是向物业（驱动）申请一片仓库；`cudaFree` 是把整片仓库退租，昂贵且会打断搬运。caching allocator 像仓库管理员：退租太贵，所以把腾出来的货架留在自己手里（`reserved`），下次有货（张量）来时优先从这些货架里切一块（`allocated`）用。`allocated` 是当前真正摆放的货，`reserved` 是管理员已经租下、包括空着的货架。**碎片**是空货架被切成许多小块：总空地够，但放不下一个 1.2 GB 的大箱子；管理员只好再向物业租一段，若物业也没连续空间，就报 OOM。**CUDA Graph** 则像给一段固定剧本预先摆好所有道具位置：每次演出不用重新搬，但剧本改了（动态 shape）就得重新布景（重新捕获），而且预留的舞台（graph pool）仍占仓库。

直觉边界：PyTorch 分配器只管通过它分配的 PyTorch 张量；CUDA context、cuBLAS/cuDNN 工作区、NCCL 缓冲、CUDA Graph 私有池、其他进程与库可能直接向驱动申请显存，`torch.cuda.memory_reserved()` 不会覆盖全部。`nvidia-smi` 看到的是设备级占用；`memory_allocated()` 是当前活张量；`max_memory_reserved()` 是历史高水位。不要把三者混为一谈，也不要把“缓存保留”当成泄漏。

## 定义、符号与假设

记某时刻 PyTorch 报告的已分配张量字节为 $A$（`memory_allocated`），缓存分配器已向 CUDA 申请的字节为 $R$（`memory_reserved`），缓存中尚未使用的空闲块总量为 $C$。有

$$
R = A + C,\qquad C\ge 0.
$$

`max_memory_allocated` 与 `max_memory_reserved` 分别是 $A$ 与 $R$ 在一段时间内的最大值；它们通常不同时刻达到峰值。缓存空闲区由若干块组成，记最大可分配空闲块为 $b_{\max}$。一个大小为 $x$ 的新请求若 $b_{\max}<x$，即使 $C\ge x$，也无法从缓存中直接满足；分配器只能申请新段，或在释放缓存后重试。可用“最大块比”粗略观察碎片：

$$
\rho_{\text{frag}} = 1 - \frac{b_{\max}}{C}\quad (C>0),
$$

$\rho_{\text{frag}}$ 越接近 1，空闲越分散；这只是诊断指标，不是严格的外碎片度量，因为分配器还受对齐、段粒度与流/事件约束影响。内部碎片来自对齐与块大小取整（例如块按固定粒度向上取整），外部碎片来自空闲块之间无法合并或大小不匹配。

**训练峰值显存**要按阶段看，因为各组件并不同时存在。记静态状态为 $M_{\text{static}}$、激活为 $M_{\text{act}}$、反向缓冲为 $M_{\text{bwd}}$、通信缓冲为 $M_{\text{comm}}$、临时工作区为 $M_{\text{ws}}$、分配器/对齐/保留带来的额外占用为 $M_{\text{frag}}$。前向、反向与优化器步的峰值分别近似：

$$
M_{\text{fwd}} \approx M_{\text{static}} + M_{\text{act,fwd}} + M_{\text{comm,fwd}} + M_{\text{ws,fwd}},
$$

$$
M_{\text{bwd}} \approx M_{\text{static}} + M_{\text{act}} + M_{\text{bwd}} + M_{\text{comm,bwd}} + M_{\text{ws,bwd}},
$$

$$
M_{\text{opt}} \approx M_{\text{param}} + M_{\text{grad}} + M_{\text{opt-state}} + M_{\text{ws,opt}}.
$$

实际峰值取这些阶段与异步重叠时刻的最大值：

$$
M_{\text{peak}} \approx \max\{M_{\text{fwd}}, M_{\text{bwd}}, M_{\text{opt}}, M_{\text{overlap}}\} + M_{\text{frag}}.
$$

很多团队会直接加一个保守上界

$$
M_{\text{upper}} = M_{\text{static}} + M_{\text{act}} + M_{\text{bwd}} + M_{\text{comm}} + M_{\text{ws}} + M_{\text{frag}},
$$

它适合做“最坏情况”预算，但会把互斥阶段相加而偏大；定位瓶颈时应看分阶段峰值。若需要显式估计静态状态，按分片方式（$S$ 为数据并行分片组大小）可写：

$$
M_{\text{static}} =
\begin{cases}
16N/S, & \text{ZeRO-3 / FSDP 全分片},\\
2N + 14N/S, & \text{ZeRO-2（梯度与优化器分片，参数复制）},\\
4N + 12N/S, & \text{ZeRO-1（仅优化器状态分片）}.
\end{cases}
$$

这里 $2+2+4+8=16$ 字节/参数的拆分与 ZeRO 论文一致（BF16 参数/梯度、FP32 主权重、Adam $m,v$）；不同 FSDP2/HSDP 配置下参数与梯度是否分片、是否用混合分片会改变系数，详见 [数据并行与 FSDP](unit:sys.train.parallel.dp)。**通信与工作区**可先按“每层全参缓冲 + 预取深度 + 梯度/归约桶 + 库工作区”估算：

$$
M_{\text{comm}} \approx (1+d_{\text{pref}})\cdot 2P_{\text{layer}} + M_{\text{grad-bucket}} + M_{\text{nccl}},
$$

其中 $P_{\text{layer}}$ 是单层参数量，$d_{\text{pref}}$ 是预取缓冲层数（双缓冲通常为 2），$2P_{\text{layer}}$ 是 BF16 整层参数 all-gather 的大小；梯度归约桶、流水线发收缓冲、NCCL 通道缓冲与 cuBLAS/cuDNN/FlashAttention 工作区另行相加。$M_{\text{bwd}}$ 包含反向产生但尚未累入参数的梯度、重算临时激活、归一化统计等；使用逐层全量检查点时，$M_{\text{act}}$ 持久部分很小，但当前层重算的 $M_0$ 会进入 $M_{\text{bwd}}$。

**假设与配置前提**：本单元默认 PyTorch + CUDA 的训练栈（具体版本影响分配器行为与 `PYTORCH_CUDA_ALLOC_CONF` 支持）；示例假设 A100 级 80 GB HBM 显存、BF16 激活/参数、AdamW 混合精度、单机 8 卡（$S=8$）、无 TP/PP/CP。分配器细节、`expandable_segments` 与 CUDA Graph 行为随 PyTorch/CUDA 版本与后端变化，生产环境应以实际版本文档与 `memory_stats()` 为准；[CUDA 编程指南](source:cuda-guide) 与 [torch.compile 文档](source:pytorch-compile) 可作为 CUDA 内存管理与图捕获的入口。

## 推导：碎片如何产生、峰值如何叠加

**1. 分配器为什么保留缓存。** `cudaMalloc`/`cudaFree` 是驱动级操作，会同步并可能触发页表/TLB 更新；一次训练步内成百上千个张量申请/释放，若每次都走驱动，开销不可接受。PyTorch 的 caching allocator 以“段（segment）”为单位向 CUDA 申请较大块，再把段切成小块交给张量；释放时块回到池中，并按大小/流维护空闲表，只有池中找不到合适块时才向驱动申请新段。段大小通常按 MB 级分级，具体尺寸随版本、配置与 `expandable_segments` 而变。这样做的代价是：**峰值高水位会被保留**，表现为 `reserved` 长期高于 `allocated`；这是设计选择，不一定是问题。

**2. 碎片的时间线与 OOM 的两类原因。** 设某步前向产生大量尺寸接近的激活块，反向按逆序释放；随后优化器步申请另一组尺寸。若空闲块被切成许多小块，或某些块被 CUDA Graph 私有池/其他流占用，下一请求 $x$ 可能大于 $b_{\max}$。分配器于是尝试新段；此时有两类结果：

- **缓存/碎片型（可缓解）**：新段申请失败后，分配器会回收缓存块并重试（具体重试逻辑随版本）。若释放缓存后 $A + x + M_{\text{other}} \le \text{容量}$，重试可成功，但会付出同步与重新分配开销；成功前用户可能已看到 OOM 日志或步时抖动。`empty_cache()`、`expandable_segments:True`、避免动态 shape 抖动、减少同时存活的中间张量都能降低发生概率。
- **真实容量型（不可免费缓解）**：当前活张量（例如反向仍需要的激活）加上其他占用与请求已超过设备可用容量。此时 `empty_cache()` 无效（活张量不能释放），只能结构性降低峰值：重计算、分片、更小 microbatch/序列、offload、减少通信/工作区或换更大设备。

用数字说明一个可能的时间线：80 GB GPU 上，某阶段 `max_memory_allocated()=66 GB`、`max_memory_reserved()=74 GB`，故缓存 $C=8$ GB，但被切成 20 块、最大块 $b_{\max}=0.6$ GB；下一步请求 $x=1.2$ GB。因为 $b_{\max}<x$，缓存直接分配失败；若新申请 1.2 GB 段，线上 reserved 将达 75.2 GB。若 CUDA context 与其他库/进程再占 5 GB，则 $74+1.2+5=80.2$ GB，新段申请可能失败；分配器回收 8 GB 缓存后重试，若此时活张量是 66 GB，则 $66+1.2+5=72.2$ GB，理论上可成功（但会有停顿）；若在高水位瞬间活张量是 70 GB（仍小于 74），回收后 $70+1.2+5=76.2$ GB 仍可成功，但若其他占用增至 9 GB 或请求更大，则重试也失败。**结论：`reserved` 高、`allocated` 低并不自动证明是假 OOM；必须看当时活张量、最大块、其他占用与请求大小。** 诊断时要在 OOM 当场记录这些量，而不是事后猜。

**3. 峰值为什么常出现在反向。** 前向时激活逐步累积，但梯度尚未生成；反向开始时激活达到最大，同时要生成各层梯度、可能重算当前层、做 FSDP 的 all-gather/ReduceScatter、执行流水线发收；优化器步虽然要读写 12N 的 $m,v$ 与主权重，但此时激活通常已释放。因此对“大激活 + 小状态”的训练，峰值常在反向；对“状态很大 + 激活较小”的微调或大模型分片训练，峰值可能在优化器步或参数 all-gather 时。用 [选择性重计算](unit:sys.train.memory.activation) 时，持久激活下降，但当前层/段重算的瞬时工作集进入反向峰值；用 [卸载](unit:sys.train.memory.offload) 时，优化器步的 GPU 状态下降，但 pinned 缓冲、预取缓冲与 PCIe 拷贝可能与反向重叠，改变重叠时刻的峰值。因此峰值不是“各项静态相加”，而是时间线上的最大值。

**4. 及时释放中间张量为何只是缓解。** 反向需要前向保存的张量，autograd 会在计算图中持有它们；在反向之前 `del` 一个仍被 autograd 引用的张量，要么引用计数不归零、要么触发 “Trying to backward through the graph a second time / saved tensor freed” 类错误。能删的通常是不参与反向的临时结果（例如已 `detach`、在 `torch.no_grad()` 中、或已写入下一层后不再被保存的中间量）；对真正的激活大项，结构性手段才是 [重计算](unit:sys.train.memory.activation)、[分片](unit:sys.train.parallel.dp)、更小 microbatch/序列、[卸载](unit:sys.train.memory.offload) 或 FlashAttention 分块。Python 垃圾回收/循环引用还会延迟释放；`torch.cuda.empty_cache()` 不会释放活张量，只归还缓存空闲块；逐 step 调用它会增加 `cudaMalloc` 次数、拖慢训练。

**5. 梯度累积的误区与正确用法。** 梯度累积用多个 microbatch 计算梯度再统一更新，能增大有效 batch、减少同步频率，但**不会降低每个 microbatch 的激活峰值**；每个 microbatch 仍需前向并保存激活直到其反向完成。要降峰值必须减小 microbatch 大小或序列长度（或做重计算/分片/卸载）。梯度累积可让“小 microbatch、大 global batch”的训练可行，代价是步内多次前向/反向与更长的单步时间；若显存仍不够，继续增大累积步数无济于事。相反，有时增大 microbatch 会提高 GPU 利用率但增加激活；需要与同步频率一起权衡。

**6. CUDA Graph 与动态 shape。** CUDA Graph 把一个静态计算序列捕获为图，回放时按图中记录的内核与地址执行，避免逐内核启动的 CPU 开销；对小 kernel 多、启动开销占比高的场景（如推理 decode、小 batch 训练步、优化器步）收益明显。[torch.compile 文档](source:pytorch-compile) 的 `mode="reduce-overhead"` 会用 CUDA Graph。代价是：捕获需要预热与固定输入/输出地址，图中分配来自私有内存池；输入 shape、控制流或内存地址变化时需要重新捕获（或把输入 padding 到固定形状并拷入静态 buffer）。训练中的动态序列长度、MoE 容量变化、变长 batch 会频繁触发重捕获或 padding 浪费；图池还会让这部分显存不能随意复用。CUDA Graph 通常**不会减少**活跃容量，反而可能因静态 buffer 与池保留而增加 `reserved`；它优化的是启动延迟，不是显存。

**7. `expandable_segments` 的作用与边界。** PyTorch 支持的 `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` 通过可扩展的虚拟内存段管理，让段可以按需增长/合并，减少“必须申请新段且大小不匹配”造成的碎片与保留膨胀；对动态 shape、尺寸频繁变化的训练/推理有帮助。边界是：它需要相应 PyTorch/CUDA 版本支持，且与 CUDA Graph 捕获、IPC、第三方库直接分配等场景的兼容性需按版本文档核对；它不增加 GPU 物理容量，也不能把活张量变没；若实际 `allocated` 已接近容量，开启它仍会 OOM。`empty_cache()`、`max_split_size_mb` 等其他设置各有取舍，不能当作通用加速开关。

## 算法流程与复杂度

下面用伪代码概括 caching allocator 的“分配—回收—OOM 重试”主路径；它是一个简化的模型，用于说明复杂度与碎片来源，不代表某个 PyTorch 版本的全部实现细节。

```text
输入: 请求大小 size, 空闲块表 free_blocks(按大小与流组织),
      设备容量 CAP, 已保留总量 R
输出: 指向 size 字节块的句柄, 或 OOM
1  if 存在 b in free_blocks 且 b.size >= size:
2      best ← 最小的满足 b.size >= size 的空闲块   # best-fit
3      if best.size - size >= MIN_SPLIT: split
4      mark_allocated(best); return handle(best)
5  # 缓存中没有足够大的块
6  seg_size ← round_up(size, segment_granularity)
7  ptr ← cudaMalloc(seg_size)
8  if ptr = null:
9      release_cached_blocks()          # 回收未被活张量引用的缓存块
10     ptr ← cudaMalloc(seg_size)       # 重试一次（行为随版本）
11     if ptr = null: raise OOM
12  R ← R + seg_size; split ptr into requested block + free remainder
13  insert remainder into free_blocks; return handle
14 on free(handle):
15     mark_free(handle); merge with adjacent free blocks
16     keep block in free_blocks (不调用 cudaFree)
17     if empty_cache() or OOM 回收: 释放空闲段并更新 R
```

**复杂度**：若空闲块表用线性扫描，一次分配的最坏时间是 $O(B)$（$B$ 为块数），常见实现用大小分桶/平衡树把查找降到接近 $O(\log B)$；相邻块合并在边界信息可查时是 $O(1)$；`cudaMalloc` 的代价远高于表操作，由分段与缓存摊销。空间上，分配器自身维护空闲表/块头（相对 KB–MB 级），但保留的段可能占用大量显存；最大块查询、碎片诊断若每次做全表统计是 $O(B)$，生产应采样或按需调用。**峰值估算流程**的复杂度是 $O(L)$：遍历层计算静态状态、激活、通信与工作区，再取分阶段最大值；如果模型有 MoE/变长序列，需按最大 token 数、容量因子与最大序列长度做最坏情况估计，复杂度随分支数增长但仍远低于端到端 profiling。

## 手算示例：7B 模型在 8×80 GB 上的峰值与碎片

**配置与假设**：$N=7\times10^9$、$L=32$、$h=4096$、$a=32$、$s=4096$、$b=1$、BF16 激活、AdamW 混合精度；FSDP2 全分片 $S=8$（每卡一个数据分片，无 TP/PP/CP）；每卡使用选择性重计算（保留 $34sbh$ 线性部分，重算注意力内部）；[CUDA 编程指南](source:cuda-guide) 与 [PyTorch 文档](source:pytorch-autograd) 所描述的分配器按默认缓存行为工作。

**静态状态（每卡）**：由 $16N/S$，$16\times7\ \text{GB}/8=14.0$ GB；拆分为 BF16 参数分片 1.75 GB、BF16 梯度分片 1.75 GB、FP32 主权重与 Adam $m,v$ 共 10.5 GB。若用 ZeRO-2（参数复制）则 $2N+14N/S=14+12.25=26.25$ GB，可见“全分片”与“只分片状态”差别很大；若用 ZeRO-1 则 $4N+12N/S=28+10.5=38.5$ GB（每卡），这些差异来自参数/梯度是否复制。

**激活（每卡）**：由上一单元，$5as/h=5\times32\times4096/4096=160$，无重算每层 $194sbh$；选择性重算保留 $34sbh=34\times4096\times4096=570{,}425{,}344$ B（约 0.570 GB/层），32 层约 18.25 GB。反向重算单层注意力若按标准物化分数矩阵，瞬时工作集 $5as^2b=5\times32\times4096^2=2{,}684{,}354{,}560$ B（约 2.68 GB）；若用 FlashAttention 分块，这部分可大幅下降，暂按保守标准实现估算。

**通信与工作区**：单层参数量 $P_{\text{layer}}=7\times10^9/32=2.1875\times10^8$，BF16 整层参数 $2P_{\text{layer}}=0.4375$ GB；FSDP2 预取双缓冲取 $2\times0.4375=0.875$ GB；梯度归约桶、NCCL 与流水线/数据通信缓冲暂计 0.5 GB；cuBLAS/cuDNN/FlashAttention 与优化器工作区暂计 1.0 GB。合计通信+工作区约 $2.375$ GB。

**分阶段峰值**：前向时静态 14.0 GB 常驻（优化器状态在未 offload 时始终占位），加上激活累积到 18.25 GB、通信缓冲 0.875 GB、工作区约 1.0 GB，约 34.1 GB；反向在激活 18.25 GB 基础上加瞬时重算 2.68 GB、梯度/归约缓冲约 0.5 GB、通信 0.875 GB、工作区 1.0 GB，仍约 37.3 GB；优化器步激活释放，只余静态 14.0 GB、工作区与少量缓冲，约 15 GB。因此峰值为反向约 **37.3 GB**；若按 10% 的分配器/对齐/预留余量，预算约 41 GB，在 80 GB 卡上仍有约 39 GB 空间给更大的 microbatch/序列，或留给通信/碎片波动。注意到这个峰值与“静态 14 GB + 激活 18.25 GB + 其余”基本一致，说明在有选择性重算的配置里，激活与静态项都是主导；若把激活改为逐层全量检查点，持久激活降到 $32\times2sbh=1.074$ GB、瞬时单层 $M_0=3.255$ GB，总峰值约 $14+1.07+3.25+0.875+0.5+1.0\approx20.7$ GB，可再腾出约 16.6 GB，但步时会增加约 33% 的 FLOPs——这正是 [激活检查点与重计算](unit:sys.train.memory.activation) 的权衡。

**碎片诊断**：假设同一配置在某次长序列实验中出现 `max_memory_allocated()=66 GB`、`max_memory_reserved()=74 GB`，缓存 $C=8$ GB，但最大空闲块只有 0.6 GB；下一请求 1.2 GB 时缓存无法满足，需要新段；若 CUDA context、NCCL 与 cuBLAS 等非 PyTorch 分配再占 5–9 GB，新段申请可能在 80 GB 卡上失败。此时应先看“活张量 + 请求 + 其他占用”是否真的超过 80 GB：若活张量 66 GB、其他 5 GB、请求 1.2 GB，总量 72.2 GB，理论上回收缓存后可以满足；若活张量 74 GB，则 `empty_cache()` 无效，是真实容量不足，应回到重计算/分片/更小 microbatch。这个例子也说明：`nvidia-smi` 的 “used” 包含 reserved 与外部占用，不能单独用来判定“显存够了”。

**动态 shape 的影响**：序列长度或 MoE 路由 token 数变化会使激活/路由缓冲的请求尺寸改变，原有空闲块可能不再匹配，碎片与重捕获概率上升；缓解方式是 padding 到固定桶、按长度分桶、对 CUDA Graph 的步使用静态 buffer，并单独评估长序列峰值。

## 方案对比与权衡

| 显存组成 | 来源与估算 | 主要观测/诊断 | 降峰手段 | 注意 |
| --- | --- | --- | --- | --- |
| 静态模型状态 | $16N/S$（全分片）或 $2N+14N/S$（ZeRO-2）等 | `memory_allocated` 基线、参数/优化器统计 | 增大 $S$、ZeRO-3/FSDP2、offload、低精度状态 | 激活与通信另计；分片会增加 all-gather |
| 激活 | $L\cdot sbh(34+5as/h)$；选择性/全量重算按 [激活](unit:sys.train.memory.activation) 与 [重计算](unit:sys.train.memory.activation) 修正 | 前向/反向的 `max_memory_allocated` 增量、时间线 | 选择性/全量重计算、FlashAttention、更小 microbatch/序列、TP/SP/CP | 反向重算瞬时工作集会进入峰值 |
| 反向缓冲 | 梯度桶、重算临时张量、归一化统计等 | 反向阶段 `memory_allocated` 平台 | 分片梯度、重算、融合算子、较小 batch | 不要只按持久激活估算 |
| 通信缓冲 | FSDP/ZeRO all-gather 双缓冲、流水线 P2P、NCCL 桶 | 多卡时比单卡多出的 `reserved`；Nsight/NCCL 日志 | 降低预取深度、调整分片/并行度、通信重叠预算 | 深度预取省等待但增显存 |
| 临时工作区 | cuBLAS/cuDNN/FlashAttention/编译器/优化器工作区 | `memory_stats()` 的 non-PyTorch 占用、Nsight | 选 workspace 上限、融合/编译、避免超大临时张量 | 有些库直接 `cudaMalloc`，不在 torch reserved 中 |
| 分配器缓存与碎片 | $R-A=C$；最大空闲块 $b_{\max}$ | `memory_reserved` - `memory_allocated`、`memory_stats()` | `expandable_segments:True`、按需 `empty_cache`、固定 shape/分桶、及时释放无用张量 | 不增加容量；与 CUDA Graph/版本兼容性需核对 |
| CUDA Graph 私有池/静态 buffer | 捕获的图与固定输入/输出 | 捕获前后 `reserved`、graph replay 内存 | 只在收益大的固定 shape 步使用；分桶/静态缓冲 | 通常增显存、省启动；动态 shape 需重捕获 |

选择顺序：先用 `memory_allocated` 找主导项——若静态状态大，分片/offload；若激活大，重计算/FlashAttention/小 microbatch；若峰值在反向且比前向高很多，检查梯度桶、重算瞬时工作区与通信；若 `reserved` 远高于 `allocated` 且最大块碎片严重，再考虑分配器配置与 shape 治理。不要用 `empty_cache()` 或 `expandable_segments` 来掩盖真实容量不足。

## 常见误区、反例与失效条件

1. **误区：`nvidia-smi` 显示显存快满，就是模型/激活真的超了。** 反例：`allocated=66 GB`、`reserved=74 GB`、其他库/进程 5 GB，`nvidia-smi` 接近 80 GB，但真正活张量只有 66 GB；缓存 8 GB 中若最大块够大，后续请求仍可复用；若不够大则可能需要回收/重试。反过来，`nvidia-smi` 低而 PyTorch 报 OOM 也并非不可能：其他库/进程占满、CUDA context/驱动预留、或进程视角与设备视角不同。必须同时看 `memory_allocated`/`memory_reserved`、其他占用与请求大小。
2. **误区：`reserved` 高就是显存泄漏。** 缓存分配器会故意保留已释放块以减少 `cudaMalloc`；泄漏的特征是 `allocated` 随步数单调上升且不回落，或保存了不该保存的引用/计算图。`empty_cache()` 能把 `reserved` 降回接近 `allocated`，但逐 step 调用会带来分配抖动；若 `allocated` 本身不回，应先查引用、保存的损失/中间张量、`requires_grad` 张量被外部列表持有等。
3. **误区：在反向之前 `del` 中间张量就能降低峰值。** 反向需要的激活由 autograd 保存；删除引用要么不生效（仍被图持有），要么导致 backward 失败。可以删的是不参与梯度的临时结果/已 detach 的张量/无 grad 路径；真正降低激活峰值要靠重计算、分片、更小 batch/序列或 offload。`torch.cuda.empty_cache()` 释放的是缓存空闲块，不会释放活张量。
4. **误区：`expandable_segments:True` 能消除所有 OOM。** 它通过可扩展虚拟段减少碎片和保留膨胀，适合 shape 变化多的场景；但需要版本支持、可能与 CUDA Graph/IPC/第三方库直接分配冲突，且不增加物理容量。若 `allocated` 已接近容量，开启它仍 OOM；若瓶颈是通信缓冲或工作区，也需先处理那些项。
5. **误区：CUDA Graph 会省显存。** CUDA Graph 固定地址、预分配 graph 私有池、减少内核启动开销；它通常保持或增加 `reserved`，且限制动态形状。它适合小 kernel 多、shape 固定的场景（如推理 decode、训练优化器步或固定桶的训练步）；在变长序列/MoE 路由频繁变化的训练中，可能因重捕获、padding 或静态 buffer 增加显存。评估时既要看步时也要看 `max_memory_reserved`。
6. **误区：梯度累积可以降低激活显存。** 梯度累积只是把多个 microbatch 的梯度累加后再更新参数，每个 microbatch 的前向/反向激活峰值不因累积步数增加而下降；若显存不足，应减小 microbatch/序列或重计算/分片，而不是只加累积步数。
7. **误区：静态公式估出来能放下就一定能跑。** 公式未计入分配器碎片与 reserved 高水位、cuBLAS/cuDNN/NCCL 工作区、CUDA Graph 池、FSDP 预取缓冲、MoE 路由缓冲、重算瞬时工作集与其他进程；应留 10%–20% 余量并用 `max_memory_allocated`/`max_memory_reserved` 校准。
8. **失效条件**：多进程共享节点时 `nvidia-smi` 包含其他进程；第三方库绕过 PyTorch 分配器直接申请显存，使 `reserved` 低估；CUDA Graph 捕获期间不能有主机同步/某些分配；不同 PyTorch/CUDA 版本的重试、`expandable_segments` 支持与 `empty_cache` 行为不同，升级后应重测。

## 2024 年后的研究前沿与开放问题

2024 年后的系统报告显示，峰值控制越来越依赖“训练栈协同”而不是单点开关。[Llama 3 技术报告](source:llama3-2024)（技术报告/预印本，2024）在 405B 训练中组合 FSDP、上下文并行与流水线，并针对首 stage 的嵌入/预热微批内存不均调整层分配；这说明峰值不仅是分配器问题，还是并行调度与阶段均衡问题。[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告/预印本，2024）把 RMSNorm/MLA 上投影重算、SwiGLU 输入 FP8 缓存、DualPipe 峰值控制与 CPU EMA 叠加，进一步说明“峰值”是激活、通信、工作区、辅助状态共同作用的结果。工具侧，[CUDA 编程指南](source:cuda-guide)（2025 官方文档）与 [torch.compile 文档](source:pytorch-compile)（2025 官方文档）持续更新 CUDA 内存管理、图捕获与 `reduce-overhead` 的行为；推理侧 [vLLM 的 CUDA Graph 文档](source:vllm-cuda-graph-doc)（2025 官方文档）展示了固定 shape 批处理下图捕获如何降低启动开销，也提供了训练侧对比的参照。更宏观地，[AI and Memory Wall](source:ai-memory-wall)（IEEE Micro 2024 同行评议）指出容量与带宽而非峰值算力正成为主要约束；[ZeRO-Infinity](source:zero-infinity)（SC 2021 同行评议）的内存中心分块则提醒我们：单层/单算子放不下时，工作区与 tile 调度会直接改变峰值。

开放问题：第一，分配器如何与 CUDA Graph、多流通信、编译器内存规划协同，避免“图捕获成功但 reserved 膨胀/动态 shape 失效”？第二，变长序列、MoE 路由与多模态输入的动态 shape 下，如何在不 padding 过多、不频繁重捕获的前提下保持碎片可控？第三，能否提供统一、可观测、低开销的“最大块/碎片/外部库占用”指标，并在训练框架中自动触发 `expandable_segments`、分桶或预算回退？第四，CXL/统一内存、Grace Hopper 等新层级会把部分“显存容量”变成可扩展内存，但延迟、带宽与 NUMA 调度如何影响分配器设计与峰值仍有待实测；第五，跨硬件/框架的峰值可复现性与内存报告规范仍缺失，论文与工程报告常不披露 `max_memory_reserved`、预取深度、工作区与碎片余量。

## 自测与面试追问

以下 4 题按概念、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：`memory_allocated` 与 `memory_reserved` 有什么区别？`reserved` 高一定是坏事吗？** `allocated` 是当前活张量占用的显存；`reserved` 是 caching allocator 向 CUDA 申请并管理的内存，包括缓存未用块，$R=A+C$。`reserved` 高说明分配器保留了一段高水位，但不一定是泄漏或坏事；它避免反复 `cudaMalloc`。只有在容量边缘、缓存块碎片导致新请求无法满足，或高水位挤压了其他需求时才需要处理。

**2. 计算：7B 模型、8 卡 FSDP 全分片，每卡静态状态多少？若改为 ZeRO-2 且参数复制呢？** 全分片 $16N/S=16\times7/8=14$ GB；ZeRO-2 参数复制、梯度与优化器分片：$2N+14N/S=14+12.25=26.25$ GB；ZeRO-1（仅优化器分片）为 $4N+12N/S=28+10.5=38.5$ GB。注意激活、通信缓冲与工作区另计。

**3. 诊断：某步 `max_memory_allocated=66 GB`、`max_memory_reserved=74 GB`，下一请求 1.2 GB 报 OOM。你会如何区分“碎片/缓存”与“真实容量”？** 先记录 OOM 当场：当前 `allocated`、最大空闲块 $b_{\max}$、请求大小、其他库/进程占用（`mem_get_info`/DCGM）、是否启用 CUDA Graph/多流/`expandable_segments`。若 $A+x+M_{\text{other}}\le80$ 且 $b_{\max}<x$，先尝试回收缓存后重试/开启 `expandable_segments`/减少碎片；若 $A+x+M_{\text{other}}>80$，或 $A$ 已接近容量且不能释放（反向激活），则是真实容量问题，需要重计算、分片、offload 或减小 microbatch/序列。不要只看 `nvidia-smi`。

**4. 设计：序列从 2048 增到 4096 后训练 OOM，但参数/优化器没变。你会怎么定位与解决？** 先估激活：$5as/h$ 从 80 变 160，注意力项约变四倍、线性项约两倍，反向重算瞬时工作集也翻四倍；检查 `max_memory_allocated` 增量是否集中在前向/反向、是否 `reserved` 膨胀且最大块小。解决顺序：FlashAttention/选择性重计算掉 $5as^2b$ → 更小 microbatch/序列分桶 → 逐层全量检查点（约 +33% FLOPs）→ TP/SP/CP 分摊 → offload 状态/检查点；同时检查通信缓冲与工作区、动态 shape 碎片，必要时用固定桶和 `expandable_segments`。

## 参考资料

- [NVIDIA, 2025](source:cuda-guide)：官方文档；CUDA 内存管理、分配与同步语义，理解 `cudaMalloc`/`cudaFree` 代价的基础。
- [PyTorch Team, 2026](source:pytorch-compile)：官方文档；`torch.compile`、图捕获与 `reduce-overhead`/CUDA Graph 行为。
- [PyTorch Team, 2025](source:pytorch-autograd)：官方文档；动态图、`requires_grad` 与反向保存张量的机制。
- [Rajbhandari et al., 2020](source:zero)：同行评议（SC 2020）；每参数 16 字节状态拆分与 ZeRO-1/2/3 分片。
- [Rajbhandari et al., 2021](source:zero-infinity)：同行评议（SC 2021）；内存中心分块、工作区与层级卸载。
- [Grattafiori et al., 2024](source:llama3-2024)：技术报告（预印本）；大规模训练的内存均衡、FSDP/CP/流水线协同。
- [DeepSeek-AI, 2024](source:deepseek-v3-2024)：技术报告（预印本）；重算、FP8 激活缓存、DualPipe 峰值与 CPU EMA。
- [Gholami et al., 2024](source:ai-memory-wall)：同行评议（IEEE Micro）；内存墙、容量与带宽约束的宏观背景。
- [vLLM, 2025](source:vllm-cuda-graph-doc)：官方文档；推理侧 CUDA Graph 的固定 shape 使用方式，作为训练侧对照。
- [PyTorch Team, 2025](source:fsdp2-tutorial)：官方文档；FSDP2 的 `fully_shard` 与峰值/分片配置。

## 覆盖检查与边界

本单元覆盖内存分配、碎片与峰值控制的全部要点：PyTorch caching allocator 复用显存块、`allocated` 与 `reserved` 的区别、碎片造成 OOM 假象的机制；峰值由前向激活、反向缓冲、通信缓冲与临时工作区叠加（并按阶段取最大）决定；及时删除中间张量只能缓解，结构性方案是分片与重计算；CUDA Graph 预分配固定地址、提升小内核启动效率但限制动态形状；`expandable_segments:True` 可降低碎片、OOM 不一定是真显存不足。手算部分给出 7B 模型在 8×80 GB、FSDP2 全分片与选择性重算下的静态状态、激活、通信/工作区、反向峰值与碎片诊断，并对照逐层全量检查点的峰值变化。与相邻单元的边界：激活公式与逐层检查点见 [激活检查点与重计算](unit:sys.train.memory.activation)；选择性/分段重计算与并行耦合见 [激活检查点与重计算](unit:sys.train.memory.activation)；CPU/NVMe 卸载的带宽、AIT 与重叠见 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)；状态分片语义与通信量见 [数据并行与 FSDP](unit:sys.train.parallel.dp)；流水线/序列并行的切分与气泡见 [并行策略](topic:sys.train.parallel)；模型权重与数据游标的持久化检查点、故障恢复见 [集群检查点](unit:sys.train.cluster.checkpoint)。本单元不重复推导激活/重计算/卸载的公式，也不展开 CUDA 驱动、NVMe 文件系统或 CUDA Graph 的编译器实现细节。
