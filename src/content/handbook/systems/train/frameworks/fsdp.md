---
uid: sys.train.frameworks.fsdp
kind: unit
title: "PyTorch FSDP 与原生分布式"
description: "从 FSDP1 的 FlatParameter 包装器到 FSDP2 的 per-parameter DTensor 分片，推导 FULL_SHARD/HSDP 的显存与通信、DCP 分片检查点和 70B 手算，并说明与 TP/AMP/重计算的组合边界。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

PyTorch 原生训练在很长一段时间里只有一个“数据并行”答案：DDP 把模型完整复制到每张卡，再用 AllReduce 同步梯度。DDP 的优点是改动小、语义直观，缺点是每张卡都保存完整的参数、梯度和优化器状态；对 70B 模型，按混合精度 Adam 的 16 字节/参数口径，单卡状态约 1.12 TB，根本不可能放下。FSDP（Fully Sharded Data Parallel）把数据并行的“副本”改成了“分片”：每张卡只保存一部分参数、梯度和优化器状态；计算某层前把该层参数凑齐（AllGather），反向结束后把梯度切开（ReduceScatter）。它直接长在 PyTorch autograd、AMP、激活检查点和优化器之上，让研究者不必切换到另一套训练引擎，就能获得接近 ZeRO-3 的显存节省。

FSDP 正在经历从 FSDP1 到 FSDP2 的代际切换。FSDP1 以模块包装器和 `FlatParameter` 为核心，功能成熟但参数被扁平化、与张量并行/流水线并行的组合需要额外封装；FSDP2 以逐个参数的 `fully_shard` 和 DTensor 为核心，参数保持原始形状和名字，分片、优化器状态、检查点与 TP/PP/CP 的组合更自然。本单元回答：**FSDP1/FSDP2 到底怎样分片、分片策略如何改变显存和通信、DTensor 在 FSDP2 里扮演什么角色、DCP 如何避免 rank0 瓶颈，以及 FSDP 与 TP/AMP/激活重计算组合时的边界。** 学完本单元，你应能：

1. 区分 FULL_SHARD、SHARD_GRAD_OP、HYBRID_SHARD 与 NO_SHARD，写出每卡的参数/梯度/优化器状态字节数与每步通信公式。
2. 解释 FSDP1 的 `FlatParameter` 包装器与 FSDP2 的 per-parameter DTensor 在分片粒度、参数表示、检查点与并行组合上的差异。
3. 计算 FSDP 在梯度累积、HSDP 与跨节点场景下的通信量，判断 FULL_SHARD 何时会成为带宽瓶颈。
4. 说明 FSDP 与 AMP、激活检查点、TP/SP 的组合方式，指出哪些问题 FSDP 本身不解决。
5. 解释 DCP 的按分片并行读写与 reshard 能力，估算 70B 检查点的容量与并行写入时间，并指出恢复时的约束。

## 先修与直觉

阅读本单元前，需先掌握 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 中 DDP 梯度 AllReduce 与 ZeRO 式分片的基本关系，[集合通信原语](unit:sys.train.communication.collectives) 中 AllGather/ReduceScatter 的字节量，[混合精度与优化器状态](unit:sys.train.memory.mixed) 的 16 字节口径，以及 [激活检查点与重计算](unit:sys.train.memory.activation) 的显存/算力权衡。若对“参数分片后为什么还要 AllGather”没有画面，可把 [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed) 的 Stage 3 作为对照；本单元不重复 ZeRO 的推导，而聚焦 PyTorch 原生实现。

直觉上，FSDP 像“共享工具库”：每张卡只管理每个工具的一部分零件；要组装某台机器（某一层）时，先把这台机器的零件从各卡取齐，组装完就拆回原处；反向算完后再把“需要改动的零件清单”（梯度）按卡切开。FSDP2 的改进是：不再把整间工具库熔成一个大铁块（FlatParameter），而是给每件工具都贴上一个“分布标签”（DTensor placement），于是哪件工具放在哪张卡、哪些卡负责它的梯度、它如何与 TP 的切分叠加，都可以逐参数表达。

直觉有三个边界。第一，FSDP 切的是**模型状态**（参数、梯度、优化器状态），不是激活，也不是层内矩阵乘；激活仍随 $B\cdot S\cdot L$ 增长，长序列与大微批必须配合激活检查点、SP/CP 或 PP。第二，FSDP 的显存节省要用通信换：Full Shard 每个微批都要重新 AllGather 参数，梯度累积会让通信按微批数放大；这在大梯度累积与跨节点时尤其明显。第三，FSDP2 的 DTensor 不是“API 改名”：参数类型、优化器状态、`state_dict`、通信组与检查点格式都变了，迁移时需要验证数值、显存与恢复路径。

## 定义、符号与假设

设模型参数量为 $N$，参数按 BF16 存储的字节数为 $P=2N$；数据并行的分片组大小为 $d$（HSDP 下记 shard 组 $d_s$、replica 组 $d_r$，$d=d_s d_r$）；每卡微批为 $B$，梯度累积步数为 $k$，序列长度为 $S$。混合精度 Adam 状态下每参数仍按 16 字节计：BF16 参数 2、BF16 梯度 2、FP32 主权重 4、FP32 一阶矩 4、FP32 二阶矩 4；其中优化器状态占 12 字节。以下“每卡每步发送字节”均按环状集合通信的一阶带宽项计，忽略延迟、拓扑、NCCL 算法切换与通信-计算重叠：

$$
\alpha(d)=\frac{d-1}{d},\qquad
\text{AllReduce 每卡发送}=2\alpha(d)\cdot\text{数据量},\qquad
\text{AllGather/ReduceScatter 每卡发送}=\alpha(d)\cdot\text{数据量}.
$$

**分片策略定义**（FSDP1 与 FSDP2 共用其语义）：

- **FULL_SHARD**（ZeRO-3 语义）：参数、梯度、优化器状态都按 $d$ 分片；每卡常驻 $16N/d$ 字节。前向和反向在每层计算前 AllGather 参数，反向结束后 ReduceScatter 梯度；默认在 forward 后重新分片（`reshard_after_forward`）。
- **SHARD_GRAD_OP**（ZeRO-2 语义）：参数保持完整（每卡 $2N$ 字节），梯度与优化器状态分片；优化器步后需要 AllGather 更新后的参数分片。每卡状态为 $(2+14/d)N$ 字节。
- **HYBRID_SHARD**（HSDP）：在节点内或某个 shard 组内做 FULL_SHARD，在 replica 组之间复制完整模型；每卡常驻状态为 $16N/d_s$ 字节，跨节点只同步分片后的梯度。
- **NO_SHARD**：DDP 行为，每卡完整状态，$16N$ 字节（除激活外）。

**FSDP2 参数表示**：`fully_shard(module)` 把模块参数转为 DTensor，默认在数据并行 shard 网格上以 `Shard(0)` 分片；优化器状态与参数保持相同的分片语义。若与 TP 组合，参数可能同时带有 TP 的列/行切分与 FSDP 的分片维度，通信组由 `DeviceMesh` 的命名维决定。具体 placement 组合、是否允许同一张量维被多个网格维切分、以及 `reshard_after_forward` 的默认值，会随 PyTorch 版本变化，实际配置应打印 DTensor spec 并以当版本文档为准。

**假设**：梯度在每个微批结束后按需归约；FULL_SHARD 的前向与反向各一次参数 AllGather；若某模块设置 `reshard_after_forward=False`，其前向后的参数不释放，反向不再需要第二次 AllGather，但该模块的完整参数会一直占用显存；大模型的 LM head、embedding 与首尾层常特殊处理，不计入简化公式。激活、工作区、通信缓冲与 CUDA 分配器碎片另计。

## 机制推导：从包装器到 per-parameter 分片

### FSDP1：FlatParameter 与包装器

FSDP1 以“FSDP 单元”为单位工作：通过 `auto_wrap_policy` 把 Transformer 块或指定模块包成 FSDP 实例，单元内所有参数被展平成一个一维 `FlatParameter`，再按数据并行度切成 $d$ 份。这样做的好处是实现简单：一次 AllGather 就能凑齐整个单元的参数，一次 ReduceScatter 就能处理整个单元的梯度，通信桶大、启动次数少；代价是：

1. **参数被扁平化**：`state_dict` 与参数名需要映射，原参数变成视图；使用某些优化器或需要访问原始参数形状时，要设置 `use_orig_params=True` 或做额外处理。
2. **对齐与填充**：FlatParameter 需按分片边界对齐，单元内参数大小不整齐时会引入 padding；单元越大，临时完整参数峰值越高。
3. **组合受限**：与 TP、PP、CP 组合时，通常要额外包装模块、构造 2D 进程组或改模型代码；FSDP1 的 2D 分片（HYBRID_SHARD）是“shard 组 × replica 组”的二维，不是 TP+DP 的二维。
4. **检查点**：FSDP1 可以把 state dict 收集成完整模型或按分片保存，但 `FlatParameter` 的键与分片布局需要与 DCP/恢复逻辑协调。

FSDP1 的分片策略（`ShardingStrategy`）中，FULL_SHARD 与 SHARD_GRAD_OP 的差异就是“参数是否常驻完整”。以每卡每步（无梯度累积）计：

$$
C_{\text{SHARD\_GRAD\_OP}}
=\underbrace{\alpha(d)P}_{\text{梯度 ReduceScatter}}
+\underbrace{\alpha(d)P}_{\text{参数 AllGather}}
=2\alpha(d)P,
$$

与 DDP 的 $2\alpha(d)P$ 相同；它省的是梯度和优化器状态的显存，不省参数显存。FULL_SHARD 则是

$$
C_{\text{FULL\_SHARD,1}}
=\underbrace{\alpha(d)P}_{\text{前向 AllGather}}
+\underbrace{\alpha(d)P}_{\text{反向 AllGather}}
+\underbrace{\alpha(d)P}_{\text{梯度 ReduceScatter}}
=3\alpha(d)P,
$$

是 DDP 的 1.5 倍。若一个优化器步包含 $k$ 个微批，参数 AllGather 在每个微批的前向/反向都会发生，而梯度 ReduceScatter 可以在最后一个微批才做（`no_sync`/`set_requires_gradient_sync`），于是

$$
C_{\text{FULL\_SHARD,k}}
\approx (2k+1)\alpha(d)P.
$$

当 $k=8$ 时，Full Shard 的通信变为 $17\alpha(d)P$，是 DDP 单次梯度 AllReduce 的 8.5 倍。这个放大不是“框架实现不好”，而是“每微批都要取回参数”的必然结果；解决方法包括增大微批、减少累积步数、用 HSDP 把通信限制在节点内、用 PP 减少每卡层数，或对部分模块关闭 `reshard_after_forward` 以减少 AllGather 次数。若再叠加逐层激活重计算，反向会多跑一次前向，每个微批再多一次参数 AllGather，通信从约 $(2k+1)\alpha(d)P$ 升到 $(3k+1)\alpha(d)P$；重计算与通信的取舍必须一起算。

### HYBRID_SHARD（HSDP）：用显存买跨节点带宽

HSDP 把数据并行拆成二维：节点内（或 shard 组内）做 FULL_SHARD，组间复制完整模型。设 shard 组大小 $d_s$，replica 组大小 $d_r$，总数据并行度 $d=d_s d_r$。每个节点/组内只有一份完整模型的 $d_s$ 个分片，组间各有一份复制。前向/反向时：

- 组内：按 FULL_SHARD 对本组的分片做 AllGather/ReduceScatter，通信走 NVLink 或高速域。
- 组间：梯度已按 $d_s$ 分片（每卡持有 $P/d_s$ 的梯度），只需对这份分片做一次 AllReduce，跨节点流量被 $d_s$ 缩小。

每卡每步（$k$ 个微批）的通信近似为

$$
C_{\text{HSDP}}
\approx
(2k+1)\alpha(d_s)P
+\frac{2\alpha(d_r)}{d_s}P.
$$

第一项是组内参数 AllGather 与梯度 ReduceScatter，第二项是组间复制组上的梯度 AllReduce。与纯 FULL_SHARD 的 $(2k+1)\alpha(d)P$ 相比，HSDP 的**跨节点**部分从“每微批成倍的参数 AllGather + 梯度 ReduceScatter”降到“每步一次 $P/d_s$ 的分片梯度 AllReduce”；代价是每卡常驻状态从 $16N/d$ 上升到 $16N/d_s$，即用 $d_r$ 倍显存换取跨节点带宽。当 $d_s$ 太大、模型状态放不下时，HSDP 不成立；例如 70B 模型在 8 卡节点上，$16N/8=140\text{ GB}$ 超过 80 GB，就必须把 shard 组跨节点扩大，或改用其他并行维度。

### FSDP2：per-parameter DTensor 与可组合分片

FSDP2 用 `fully_shard(module)` 替代 FSDP1 的包装器。调用后，模块的每个参数被包装为 DTensor，默认在 shard 网格上 `Shard(0)`；参数名、形状和 optimizer 视图保持原始语义。梯度、优化器状态和 `state_dict` 也以 DTensor 形式存在。与 FSDP1 相比，它带来几个机制性差异：

1. **分片粒度从“单元”变为“参数/参数组”**：不再把整个单元熔成 FlatParameter，减少 padding 与大块临时参数；不同大小的参数可以独立调度，通信桶与预取更灵活。代价是默认情况下通信次数可能更多，需要框架做参数分组/通信合并（具体实现随版本演进）。
2. **与 `DeviceMesh`/TP/PP/CP 的组合更自然**：`DeviceMesh` 用命名维描述设备的逻辑网格（例如 `dp_shard`、`dp_replicate`、`tp`、`pp`、`cp`），DTensor 用 placement 描述每个网格维上的 `Shard`/`Replicate`；FSDP 只在 `dp_shard` 子网格上做 AllGather/ReduceScatter，TP 在 `tp` 子网格上做其集合通信，PP/CP 各自在自己的网格维上工作。组合的正确性取决于 mesh 维顺序、子网格提取与 placement 是否匹配。
3. **检查点与优化器**：FSDP2 的 `state_dict` 是 DTensor 的集合，DCP 可以直接按分片保存/加载；优化器（如 AdamW）的动量/方差也按参数分片保存。FSDP1 的 FlatParameter/视图优化器路径不同，迁移时要验证状态键、分片布局与恢复后的数值。
4. **`reshard_after_forward` 与混合精度策略**：FSDP2 允许按模块设置前向后是否重新分片（`True`/`False`），并支持 `MixedPrecisionPolicy`（参数/梯度/归约 dtype）与 `CPUOffloadPolicy`。关闭某模块的 reshard 会减少一次反向 AllGather，但会让该模块完整参数常驻到反向；这通常只对根模块、最后一层或显存余量大的场景有利。

需要强调：**FSDP2 的 DTensor 仍不是自动张量并行**。它默认切参数的第 0 维；要得到 TP 的列/行切分、序列并行或上下文并行，必须显式使用 `parallelize_module`/`ColwiseParallel`/`RowwiseParallel`/`SequenceParallel` 或 CP 接口，并确认各 mesh 维的通信组。FSDP 与 TP 组合时，FSDP 的分片对象是“已经被 TP 切过的参数”，因此其通信量应按剩余参数份额计算；两者的通信可能竞争同一张网卡或 NVLink，必须通过 profiler 验证。

### 混合精度、激活检查点与 DCP

**混合精度**：FSDP 的混合精度通常由“参数 dtype、梯度归约 dtype、buffer dtype”三个策略组成。典型配置是前向/反向用 BF16 参数与 BF16 归约，FP32 主权重与优化器状态保留在优化器中。它与 `torch.autocast` 不是同一层机制：AMP 负责算子级 dtype 选择，FSDP 的 mixed precision 负责参数/梯度/归约 dtype；两者可以叠加，但要注意重复转换、数值稳定性与 `keep_low_precision_grads` 的内存/精度取舍。FSDP 不会自动把优化器状态也变成 BF16；若为了省显存而降低主权重精度，会改变训练动力学，需单独验证。

**激活检查点**：FSDP 只分片模型状态，激活仍需显存。通常在每个 Transformer 块上包一层激活检查点（`checkpoint_wrapper` 或 FSDP2 的 activation checkpoint 包装），反向时重算块内前向，把激活从 $O(L)$ 降到保存层输入的 $O(L)$ 但常数大幅减小（额外约一次前向，约 33% FLOPs，具体取决于重算范围）。FSDP1 可以把它和 `auto_wrap_policy` 一起使用；FSDP2 可以与 `torch.utils.checkpoint` 或选择性重计算组合。长序列场景还需 SP/CP，FSDP 本身不切序列维。

**DCP**：`torch.distributed.checkpoint` 的设计目标是“按分片读写 + 可 reshard”。保存时，每个 rank 只写自己持有的 shard，元数据由框架协调，不需要把完整 state dict 收集到 rank 0；加载时，DCP 按目标并行度与分片布局把已有 shard 重新映射到新 rank。对 FSDP2，state dict 中的 DTensor 可以直接参与 DCP 的 save/load；对 FSDP1，需要先得到分片 state dict 或使用兼容的 writer。DCP 的并行读写避免 rank0 孤岛与单点 OOM，但**不自动解决所有恢复问题**：模型结构、mesh 名称/维数、DTensor placement、优化器类型与超参数、随机状态、学习率调度器、数据加载游标都必须匹配或显式转换；跨并行度恢复时要验证每层的 reshard 映射。异步保存（后台线程/进程）在不同 PyTorch 版本中由 `async_save` 类接口或上层训练框架提供，使用前应核对版本与语义。

## 配置、伪代码与复杂度

FSDP1 的典型用法是设定 `ShardingStrategy`、`auto_wrap_policy`、`MixedPrecision`、`CPUOffload`（可选），用 `FullyShardedDataParallel` 包装模型；FSDP2 的典型用法是先通过 `init_device_mesh` 建网格，再对每个 Transformer 块调用 `fully_shard`，对需要 TP 的层调用 `parallelize_module`，最后把优化器建在 DTensor 参数上。下面给出 FSDP2 风格的过程伪代码；FSDP1 的差别主要在“单元切分 + FlatParameter”而不是通信语义。

```text
输入: 模型 (L 层), 设备网格 mesh(dp_shard, tp, pp, ...), 微批 B,
      梯度累积 k, 精度策略, 检查点配置
输出: 每步 loss, 分片参数与优化器状态

1  for each Transformer block:
2      if 需要 TP: parallelize_module(block, mesh["tp"], 列/行/序列并行)
3      fully_shard(block, mesh=mesh["dp_shard"],
                  reshard_after_forward=True/False)
4  对根模块也调用 fully_shard, 设置根模块的 reshard 策略
5  用 DTensor 参数构造优化器 (AdamW 等) 与学习率调度器
6  若使用激活检查点: 对每个 block 包 checkpoint_wrapper
7  for step:
8      for j in 1..k:
9          前向: 每层计算前 AllGather 该层参数(在 dp_shard 组)
10               若 reshard_after_forward: 前向后释放完整参数
11               若 TP 存在: 在 tp 组做其 AllReduce/AllGather
12          反向: 需要时再次 AllGather 参数; 计算梯度
13               若 j < k: 不做梯度同步 (no_sync)
14               若 j = k: ReduceScatter 梯度到 dp_shard 分片
15     优化器步: 更新本卡 DTensor 参数分片与优化器状态
16     按间隔用 DCP 保存 state_dict (含优化器/调度器/RNG/数据游标)
17     记录 loss, 显存峰值, 通信暴露时间与 tokens/s
```

复杂度与账本：模型状态按分片策略分别为 $16N/d$、$(2+14/d)N$、$16N/d_s$ 等；每卡每步通信按上面的 $C$ 公式；激活按层数、序列长度、微批与是否重算估算；DCP 的写入量约为“参数 + 优化器状态”的字节数（若保存 BF16 参数与 FP32 优化器状态，约 $2N+12N=14N$ 字节/模型），按分片并行写入，墙钟时间约为最大单卡 shard 字节除以单卡有效写入带宽。训练步时间的主要项是计算、参数 AllGather/梯度 ReduceScatter、激活重算与数据加载；FSDP 的优化重点是让 AllGather/ReduceScatter 与 GEMM 重叠，并避免大梯度累积导致的参数反复取回。

## 手算示例：13B 与 70B 的 FSDP 账本

### 示例 A：13B、64 卡、8 节点，比较 FULL_SHARD 与 HSDP

设 $N=13\text{B}$，$d=64$（8 节点 × 8 卡），$P=2N=26\text{ GB}$；全局批 512 条序列、单卡微批 1，则每卡每优化器步的微批数 $k=512/(1\times64)=8$。假设节点内 NVLink 有效带宽 400 GB/s，跨节点 IB 有效带宽 50 GB/s。

- **FULL_SHARD（$d=64$）**：每卡状态 $16N/64=3.25\text{ GB}$。每步通信（每卡发送）约

$$
C_{\text{FULL}}=(2k+1)\alpha(64)P
=17\times\frac{63}{64}\times26\text{ GB}
\approx435.1\text{ GB}.
$$

若这些通信全部跨节点（shard 组跨越 8 个节点），按 50 GB/s 需要约 8.7 s；若全部在 NVLink 域，则约 1.09 s。13B 每步计算量约 $6\times13\text{B}\times512\times2048\approx8.18\times10^{16}$ FLOPs；64 卡 × 400 TFLOPS = $2.56\times10^{16}$ FLOP/s，计算下界约 3.2 s。跨节点 FULL_SHARD 的通信会明显主导步时间。

- **HSDP（$d_s=8$ 节点内，$d_r=8$ 节点间）**：每卡状态 $16N/8=26\text{ GB}$，仍能放入 80 GB 卡（需给激活留余量）。每步组内通信约

$$
(2k+1)\alpha(8)P
=17\times\frac{7}{8}\times26
\approx386.75\text{ GB},
$$

走 NVLink，按 400 GB/s 约 0.97 s。组间梯度 AllReduce 的每卡数据为 $P/d_s=26/8=3.25\text{ GB}$，每卡发送

$$
2\alpha(8)\times\frac{P}{8}
=2\times\frac{7}{8}\times3.25
\approx5.69\text{ GB},
$$

按 50 GB/s 约 0.11 s。HSDP 把跨节点通信从约 435 GB 降到约 5.7 GB，代价是每卡状态从 3.25 GB 升到 26 GB。若模型是 70B，$16\times70\text{B}/8=140\text{ GB}$，8 卡节点内 HSDP 放不下，必须扩大 $d_s$ 或改用 FULL_SHARD/TP/PP。

- **SHARD_GRAD_OP（$d=64$）**：每卡状态 $(2+14/64)\times13\text{B}=2.22\times13\text{B}\approx28.8\text{ GB}$。参数完整，因此不需要每微批 AllGather；若用 `no_sync` 把梯度归约推迟到优化器步，每步只有一次梯度 ReduceScatter 和一次参数 AllGather，约 $2\alpha(64)P=2\times63/64\times26\approx51.2\text{ GB}$，与微批数基本无关。它比 HSDP 的组内通信（约 386.8 GB）少得多，但每卡状态（28.8 GB）略高于 HSDP 的 26 GB；HSDP 是用更大的每卡状态，把跨节点流量从约 435 GB 降到约 5.7 GB。

> 注意上面对比中的“每卡状态”口径：FULL_SHARD/ HSDP 的状态随 $d$ 或 $d_s$ 分片；SHARD_GRAD_OP 只分片梯度和优化器状态，权重仍完整。不要把 HSDP 的 $26\text{ GB}$ 误当成“每节点总状态”；它是每张卡的状态。

### 示例 B：70B、64 卡、FULL_SHARD 的状态与 DCP

设 $N=70\text{B}$，$d=64$，$L=80$，$h=8192$，BF16，序列 $S=4096$。每卡常驻状态 $16\times70\text{B}/64=17.5\text{ GB}$。若逐层激活检查点，每层输入激活为 $B\cdot S\cdot h\cdot2=1\times4096\times8192\times2=67.1\text{ MB}$；每卡要跑全部 80 层，单微批保存的层输入约 $80\times67.1\text{ MB}=5.37\text{ GB}$。再加上工作区、通信缓冲与临时完整层参数，70B 在 64 卡上可以放下，但余量取决于微批、序列与是否使用 FlashAttention。若不加激活检查点，注意力中间量与 MLP 激活会使峰值迅速超过 80 GB。

检查点方面，若保存 BF16 参数（140 GB）与 FP32 优化器状态（主权重+Adam 共 12 字节/参数 = 840 GB），单次检查点约 980 GB；按 64 卡分片，每卡约 15.3 GB。用 DCP 并行写，假设每卡有效写入带宽 1 GB/s，则约 15.3 s 完成；若用 rank0 收集完整 state dict，单是内存就要 980 GB（直接 OOM），即使有足够内存，单点写 980 GB 也需约 980 s。这个对比说明 DCP 的“按分片并行读写”不是优化项，而是大模型检查点能否落地的前提。

### 通信与计算并列

以 FULL_SHARD 70B、64 卡、单微批（$k=1$）为例：每步通信 $3\alpha(64)P=3\times63/64\times140\text{ GB}\approx413.4\text{ GB}$；而每步计算（64 条序列 ×4096 token）约 $6\times70\text{B}\times262{,}144\approx1.10\times10^{17}$ FLOPs，64 卡 × 400 TFLOPS 约 4.3 s；若通信跨节点 50 GB/s，则 413 GB 需要约 8.3 s，通信超过计算。把 $k$ 增大不会改变“每 token 的通信/计算比”，但会把参数 AllGather 按微批重复；真正的缓解是 HSDP、把 shard 组留在 NVLink 域、增大单卡微批/序列使 GEMM 更高效、用 PP 减少每卡层数，或减少 `reshard_after_forward` 的模块以降低 AllGather 次数。这也是 FSDP 与 TP/PP 组合的核心动机：FSDP 解决“状态放得下”，TP/PP 解决“每卡 GEMM 形状与通信域”。

## 变体、对比与权衡

**表 1：FSDP1 分片策略对比**

| 策略 | 参数 | 梯度 | 优化器状态 | 每卡状态（混合精度） | 每步通信（每卡） | 适用场景 |
| --- | --- | --- | --- | --- | --- | --- |
| FULL_SHARD | 分片 | 分片 | 分片 | $16N/d$ | 每微批 $3\alpha(d)P$；$k$ 微批约 $(2k+1)\alpha(d)P$ | 参数本身放不下；可用 HSDP 降低跨节点通信 |
| SHARD_GRAD_OP | 完整 | 分片 | 分片 | $(2+14/d)N$ | $2\alpha(d)P$（与微批数基本无关） | 参数能放下、梯度/优化器放不下；想避免参数 AllGather |
| HYBRID_SHARD | shard 组内分片 | 组内分片 + 组间归约 | 组分片 | $16N/d_s$ | 组内 $(2k+1)\alpha(d_s)P$ + 组间 $2\alpha(d_r)P/d_s$ | 多节点；节点内 NVLink 域足够大且 $d_s$ 能放下状态 |
| NO_SHARD | 完整 | 完整 | 完整 | $16N$ | DDP 的梯度 AllReduce | 调试/小模型；与 DDP 对齐基线 |

**表 2：FSDP1 与 FSDP2 的机制差异**

| 维度 | FSDP1 | FSDP2 |
| --- | --- | --- |
| 分片单元 | 模块包装器内的 `FlatParameter` | 逐个参数（或参数组）的 DTensor |
| 参数表示 | 扁平一维张量，需映射/`use_orig_params` | 保持原始 `nn.Parameter` 形状与名字（DTensor） |
| 分片策略 | FULL_SHARD / SHARD_GRAD_OP / HYBRID_SHARD / NO_SHARD | 通过 `fully_shard` + mesh + `reshard_after_forward` 表达；HSDP 由 mesh 维表达 |
| 与 TP/PP/CP 组合 | 通常需额外包装/进程组/改模型代码 | `DeviceMesh` + `parallelize_module` + DTensor placement，组合更自然但仍需正确配置 |
| 优化器/检查点 | FlatParameter 视图；需协调分片 state dict | DTensor 参数与状态；DCP 直接按分片读写/reshard |
| 迁移与成熟度 | 存量项目多、功能成熟 | 新项目优先；API/默认行为随版本变化，需验证 |

FSDP1 与 FSDP2 不是“谁完全取代谁”的简单关系：FSDP1 的 FlatParameter 大桶通信在极小参数碎片、极度追求通信合并的场景仍可能有优势；FSDP2 的 per-parameter 分片更利于 TP/PP/CP 组合、DCP 与 `torch.compile`，也避免了大单元的 padding/峰值。选择时应以“是否需要原生 4D 组合、是否需要 DTensor 检查点、团队能否接受版本差异”为主，而不是只看基准中的单个 tokens/s。与 Megatron/DeepSpeed 需要替换训练引擎或改模型并行代码不同，FSDP 只需包装模型/调整优化器构造，能复用 PyTorch 原生 autograd、AMP、激活检查点与调试工具，迁移改动相对小；这也是它在实验迭代与原生栈中受欢迎的原因。

## 常见误区、反例与失效条件

1. **误区：FSDP 也分片激活。** 不。FULL_SHARD 只分片参数、梯度、优化器状态；激活仍按 $B\cdot S\cdot L$ 增长。反例：把 FSDP 开到 FULL_SHARD 后仍因长序列 OOM，说明需要激活检查点、SP/CP 或更小 $B/S$；FSDP 不会替你切序列。

2. **误区：FULL_SHARD 的通信只比 DDP 多 50%，所以总是最优。** 在无梯度累积（$k=1$）时确实约为 1.5 倍；但 $k>1$ 时参数 AllGather 每个微批都发生，通信按 $(2k+1)$ 增长（相对 DDP 只在最后一步 AllReduce），在跨节点或大 $k$ 下可能成为主瓶颈。反例：把 $k$ 从 1 调到 64 后，显存没变多少，步时间却大幅上升；应优先减小 $k$、增大单卡微批、用 HSDP 把通信困在节点内，或对部分模块关闭 `reshard_after_forward`。

3. **误区：SHARD_GRAD_OP 能省参数显存。** 它是 ZeRO-2 语义：参数完整，梯度与优化器状态分片；每卡状态为 $(2+14/d)N$，不是 $16N/d$。若模型参数本身就放不下，SHARD_GRAD_OP 帮不了；若参数放得下而梯度/优化器放不下，它可能比 FULL_SHARD 更划算（通信少、无需每微批取参数）。

4. **误区：HSDP 是“二维张量并行”。** HSDP 是“shard 组 × replica 组”的二维数据并行，不是 TP+DP；它切的是数据并行状态，组间是复制模型，不是按层内矩阵切分。反例：把 HSDP 当成 TP 用，会发现单层 GEMM 形状没有变化，显存节省也受限于 $d_s$；要和 TP 组合，仍需对模型做 TP 包装并叠加 mesh 维。

5. **误区：FSDP2 只是 FSDP1 的新名字。** FSDP2 改变了分片单元、参数表示、优化器状态、`state_dict` 与通信调度；旧代码里的 FlatParameter 逻辑、`use_orig_params`、state dict 键、checkpoint 脚本都可能需要迁移。反例：直接把 FSDP1 的 checkpoint 加载到 FSDP2、或期待 FSDP2 自动出现 TP 切分，都会失败；必须验证 placement、分片与恢复。

6. **误区：DCP 可以任意改并行度、无需额外工作。** DCP 支持 sharded state 的 reshard，但前提是模型结构、mesh 维语义、DTensor placement、优化器类型/超参数与状态键兼容；RNG、数据游标、学习率调度器也要显式处理；跨并行度恢复时若层数/TP 度/PP 切分变化，需要先做转换。反例：把 DP 从 8 改成 16 后直接加载，若分片布局不匹配，DCP 会报错或需要 reshard plan；若只加载模型不加载优化器/RNG，恢复后的 loss 可能与断点不连续。

7. **误区：混合精度策略就是把所有状态都变 BF16。** FP32 主权重与优化器状态通常仍保留；混合精度策略控制的是参数/梯度/归约/buffer 的 dtype。`keep_low_precision_grads` 等选项会影响显存与数值稳定性；把主权重降为 BF16 或跳过 FP32 累加，可能改变收敛。应逐项核对 `MixedPrecision`/`MixedPrecisionPolicy` 与优化器状态 dtype，并用 loss/梯度范数验证。

## 2024 年后的前沿与开放问题

FSDP 的工程经验最早由 [PyTorch FSDP](source:fsdp)（同行评议，VLDB 2023）系统总结：它把分片包装器、通信调度、混合精度与大规模经验放在一起，证明了“原生 PyTorch 也能做 ZeRO-3 式训练”。随后 [PyTorch FSDP 文档](source:pytorch-fsdp-docs)（官方文档，2025）给出 FSDP1 的 `ShardingStrategy` 与 API；[FSDP2 教程](source:fsdp2-tutorial)（官方教程，2025）则把 `fully_shard`、DTensor 与按参数分片作为新路径。2024 年的 [TorchTitan](source:torchtitan-2024)（预印本，2024）进一步把 FSDP2、TP、PP、CP 组合成 4D 预训练方案，说明 FSDP2 已经从“单机显存优化器”变成 PyTorch 原生分布式训练的基础组件；具体组合与配置见 [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan)。

2026 年的 [The Endgame of FSDP Communication](source:fsdp-comm-2026)（预印本，2026）把注意力转向 FSDP 的通信实现：利用 Copy Engine、RDMA、NVSwitch 与布局感知的集合通信，减少 FSDP 参数 AllGather/梯度 ReduceScatter 的暴露时间；这类工作尚属预印本，收益依赖硬件/驱动/拓扑，不能直接当作通用结论。[PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)（官方文档，2025）则把按分片并行读写与 reshard 作为 DCP 的核心能力，与 FSDP2 的 DTensor 状态配合。前沿方向还包括：① FSDP2 与 TP/PP/CP/EP 的组合在超大规模下的通信重叠与 mesh 布局；② 面向 NVLink/IB/NVSwitch 的布局感知集合通信与 Copy Engine 异步拷贝；③ HSDP 的 shard 组自动选择（按显存、带宽、拓扑与模型结构）；④ 分片检查点的异步化、跨并行度恢复与版本管理；⑤ FSDP1→FSDP2 的迁移工具与数值一致性；⑥ 与 `torch.compile`、FP8 训练、激活压缩的组合；⑦ 在相同配置下与 Megatron-Core、DeepSpeed 的公平对比（同 GPU、精度、batch、序列与并行度）。

开放问题：能否让 FSDP2 在给定模型/拓扑下自动选择 shard 组、reshard 策略、通信桶与重计算边界，使“通信-显存-计算”达到帕累托最优？DTensor 的 placement 与 `DeviceMesh` 能否在不同框架/检查点格式之间互操作？在千卡/万卡规模下，FSDP 的 AllGather 通信能否被完全隐藏，还是必须与 TP/PP/HSDP 共同设计？这些问题的答案依赖硬件与模型，当前没有通用定律。

## 自测与面试追问

以下 5 题按概念、计算、HSDP、DCP 与设计递进，用于自测，不是企业真题。

**1. 概念：FULL_SHARD 与 SHARD_GRAD_OP 分别分片什么？为什么前者的通信约为 DDP 的 1.5 倍？** 要点：FULL_SHARD 分片参数、梯度、优化器状态；每层前向 AllGather 参数、反向再 AllGather 参数、最后 ReduceScatter 梯度，共 $3\alpha(d)P$；DDP 只有梯度 AllReduce，$2\alpha(d)P$，比值 1.5。SHARD_GRAD_OP 只分片梯度和优化器状态，参数完整；通信是梯度 ReduceScatter + 参数 AllGather，$2\alpha(d)P$，与 DDP 同量。

**2. 计算：$N=13\text{B}$、$d=64$、$k=8$，FULL_SHARD 的每卡状态与每步通信是多少？若每卡有效带宽 50 GB/s，通信时间多少？** 要点：$P=26\text{ GB}$；状态 $16N/64=3.25\text{ GB}$；$C=(2k+1)\alpha(64)P=17\times63/64\times26\approx435.1\text{ GB}$；若 50 GB/s，约 8.7 s。若改为 HSDP $d_s=8,d_r=8$，组内约 386.75 GB（NVLink），组间约 5.69 GB（IB），显存状态升到 26 GB/卡。

**3. 计算：70B 模型、64 卡 FULL_SHARD，保存一次 BF16 参数 + FP32 优化器状态的检查点，DCP 并行写需要多少时间？** 要点：参数 140 GB + 优化器状态 840 GB = 980 GB；每卡约 15.3 GB；若每卡有效写入带宽 1 GB/s，约 15.3 s。若 rank0 收集完整状态，单是 980 GB 内存就会 OOM，写盘约 980 s（1 GB/s 单点）。这说明 DCP 的分片并行读写是大模型检查点的前提，而不是可选的优化。

**4. 诊断：把 13B 模型从 FSDP1 迁到 FSDP2 后，显存下降但出现 OOM/数值不一致，可能原因？** 要点：检查 `reshard_after_forward` 是否对某些模块设为 `False` 导致参数常驻；检查 DTensor placement 与 `DeviceMesh` 维顺序、TP/PP 组合是否正确；检查优化器是否真正按 DTensor 分片、是否把 FP32 主权重/Adam 状态误设为 BF16；检查激活检查点是否仍生效；检查混合精度策略（param/grad/reduce dtype）与 `keep_low_precision_grads`；检查 checkpoint 是否按分片加载、RNG/数据游标是否恢复。用逐层显存快照、DTensor spec 打印、loss/梯度范数对比定位。

**5. 设计：70B 模型、64 张 80 GB 卡、跨 8 节点，序列 4096；如何组合 FSDP2、TP 与 HSDP？** 要点：若只做 FSDP2，状态 $16\times70\text{B}/64=17.5\text{ GB}$，可放下；但跨节点通信约 413 GB/微批（$k=1$），在 50 GB/s 下约 8.3 s，可能超过计算。可考虑：节点内 TP=8（每节点 8 卡）、FSDP2 的 shard 组跨节点或 HSDP（但 70B 在 8 卡内 $16\times70\text{B}/8=140\text{ GB}$ 放不下，需 shard 组≥16 或把 TP 与 shard 组合）；例如 TP=8（节点内）× FSDP shard=8（跨 8 个节点，共 64 卡）时，每卡状态 $16\times70\text{B}/(8\times8)=4.375\text{ GB}$，TP 通信留在节点内，FSDP 通信跨节点但每卡参数份额已除以 TP；还可以加 PP 降低每卡层数与激活。需要根据 profiler 比较 TP 通信与 FSDP 通信的暴露时间，检查 GEMM 形状、GQA 头数整除、激活峰值与 pipeline 气泡；没有通用最优解，必须用具体配置做基准。

## 参考资料与覆盖检查

- [PyTorch FSDP](source:fsdp)：同行评议（VLDB 2023），FSDP1 的设计、分片策略与大规模经验。
- [PyTorch FSDP 文档](source:pytorch-fsdp-docs)：官方文档（2025），FSDP1 的 `ShardingStrategy`、混合精度、CPU offload 等 API。
- [Getting Started with FSDP2](source:fsdp2-tutorial)：官方教程（2025），`fully_shard`、DTensor 与 per-parameter 分片的使用方式。
- [PyTorch Distributed Checkpoint](source:pytorch-dcp-docs)：官方文档（2025），分片 state dict 的保存/加载与 reshard。
- [TorchTitan](source:torchtitan-2024)：预印本（2024），FSDP2 与 TP/PP/CP 的 4D 组合。
- [The Endgame of FSDP Communication](source:fsdp-comm-2026)：预印本（2026），布局感知集合通信与 Copy Engine/RDMA/NVSwitch 优化。

### 覆盖检查与边界

本单元覆盖了简报中的五个要点：FSDP1 的 1D/2D（HSDP）分片包装与 FULL_SHARD/SHARD_GRAD_OP/HYBRID_SHARD；与 PyTorch autograd、AMP、激活检查点的原生集成；DCP 按分片并行读写与避免 rank0 孤岛；与 TP/SP 组合需额外并行封装；以及 FSDP2 基于 per-parameter `fully_shard`/DTensor 的新机制。与 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 的边界是：那里给 DP/FSDP 的通用显存/通信原理与 ZeRO 级公式，本单元讲 PyTorch FSDP1/2 的包装器、DTensor、混合精度、DCP 与 HSDP 实现细节；与 [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed) 的边界是：ZeRO stage/offload/ZeRO++ 由后者负责，本单元只在对比中提到 ZeRO 语义；与 [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan) 的边界是：后者讲 FSDP2 如何与 TP/PP/CP 组合成 4D 与框架选型，本单元只说明组合时的 mesh/placement/通信约束；与 [显存管理与重计算](topic:sys.train.memory) 的边界是：激活检查点与 offload 的通用原理在后者，本单元只说明它们如何与 FSDP 组合；与 [集群调度、容错与检查点](topic:sys.train.cluster) 的边界是：异步检查点、故障恢复与弹性由后者展开，本单元聚焦 DCP 的分片读写与 reshard。
