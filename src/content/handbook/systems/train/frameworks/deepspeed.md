---
uid: sys.train.frameworks.deepspeed
kind: unit
title: "DeepSpeed 与 ZeRO 体系"
description: "按 ZeRO Stage 1/2/3 推导每卡状态与每步通信，解释 Offload/Infinity 的层级代价、stage 3 的 AllGather 瓶颈与分桶调优，并对照 ZeRO++、MoE 与 FSDP 路线。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

数据并行最朴素的实现是每张卡放一份完整模型，再用 AllReduce 同步梯度。按混合精度 Adam 的 16 字节/参数计算，一个 13B 模型的状态约 208 GB，8 张 80 GB 卡合计 640 GB，看似放得下；但当模型继续增长，单卡很快从“放得下但慢”变成“根本放不下”。DeepSpeed 的核心贡献是 ZeRO（Zero Redundancy Optimizer）：把原本每张数据并行卡都重复保存的优化器状态、梯度和参数**按数据并行度切开**，让显存随卡数近似线性下降，同时尽量不增加通信总字节。它后来扩展出 CPU/NVMe 卸载、MoE 专家并行、长序列 Ulysses、强化学习训练等组件，并通过 JSON 配置让这些能力较易启用。

本单元回答的是框架与工程问题：**Stage 1/2/3 各把哪些字节搬到别处、每步通信为什么会增加、Offload/Infinity 的 PCIe 与 CPU 代价如何估算、stage 3 的 AllGather 在什么情况下会成为主瓶颈，以及 DeepSpeed 的配置项如何映射到这些机制？** 学完本单元，你应能：

1. 写出 ZeRO 三阶段与基线 DDP 的每卡状态公式，区分参数、梯度、FP32 主权重与 Adam 两项动量。
2. 推导 Stage 1/2/3 的每步通信量，解释“Stage 1/2 与 DDP 同量、Stage 3 约为 1.5 倍”的前提。
3. 估算 ZeRO-Offload/Infinity 的 PCIe 流量与 CPU 计算开销，判断何时卸载能换来净收益。
4. 解释 stage 3 的 AllGather 频率、分桶参数（`stage3_max_live_parameters`、`stage3_prefetch_bucket_size`、`stage3_param_persistence_threshold` 等）与 `overlap_comm` 的作用。
5. 说明 DeepSpeed-MoE、Ulysses、DeepSpeed-Chat 各自的组件定位，并把 DeepSpeed 与 FSDP2/TorchTitan 的路线差异讲清楚。

## 先修与直觉

阅读本单元前，需先掌握 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 中参数复制、梯度 AllReduce 与状态分片的通用关系，理解 [混合精度与优化器状态](unit:sys.train.memory.mixed) 的 16 字节口径，知道 [集合通信原语](unit:sys.train.communication.collectives) 中 AllReduce、ReduceScatter、AllGather 的数据量差异，并了解 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload) 的 PCIe 与 CPU 约束。对 [显存管理](topic:sys.train.memory) 不熟的读者，应先确认“为什么 FP32 主权重和 Adam 动量是大头”。

直觉上，可以把每个参数想成一套“背包”：BF16 权重和梯度是随身衣物（各 2 字节），FP32 主权重与 Adam 一阶/二阶矩是备用箱（共 12 字节）。普通数据并行让每张卡背全套背包；ZeRO Stage 1 把备用箱按卡分存，谁用谁知道；Stage 2 连梯度也分存，每张卡只维护自己那一段梯度；Stage 3 连随身衣物也分存，计算某一层前才把这一层的衣物从各卡取回来（AllGather），用完再放回（ReduceScatter）。DeepSpeed 的配置项，本质上是在决定“哪些东西放 GPU、哪些放 CPU/NVMe、每次取多少、何时取”。

直觉的边界很重要：ZeRO 切的是**数据并行复制状态**，不是层内矩阵计算。Stage 3 虽然把参数也切了，但每层计算仍需要该层的完整参数，所以单层参数必须能放进一张卡（或通过更细的切分/offload 放下）；ZeRO 不会自动把一层线性计算拆到多卡（那是 TP/FSDP2+TP 的职责）。同时，分片越彻底，取回参数和归约梯度的频率越高，通信与调度成本越大；“stage 数字越大越好”是最常见的误读。

## 定义、符号与假设

设模型参数量为 $N$，数据并行度为 $d$（DeepSpeed 配置中的 `world_size` 若只做数据并行则 $d=\text{world\_size}$；若叠加 TP/PP，则 $d$ 是纯数据并行组大小），每卡微批为 $B$，梯度累积步数为 $k$，序列长度为 $S$。记 BF16 参数/梯度的字节数为

$$
P_{\text{bytes}}=2N,\qquad
G_{\text{bytes}}=2N.
$$

混合精度 Adam 的每参数状态为：BF16 权重 2、BF16 梯度 2、FP32 主权重 4、FP32 一阶矩 4、FP32 二阶矩 4，共 16 字节；其中优化器状态（主权重 + 一阶矩 + 二阶矩）占 12 字节。DeepSpeed 文档中的 ZeRO 显存口径常写作

$$
\text{Stage 0}: 16N,\qquad
\text{Stage 1}: 4N+\frac{12N}{d},\qquad
\text{Stage 2}: 2N+\frac{14N}{d},\qquad
\text{Stage 3}: \frac{16N}{d}.
$$

注意这组式子已经是**每卡**口径，而不是“总显存再除以卡数”：Stage 0 的 16 字节/参数在每张数据并行卡上各复制一份；Stage 1 只把优化器状态按卡切开，权重和梯度仍是每卡完整；Stage 2 再把梯度切开；Stage 3 才把参数、梯度、优化器状态都切开。用每卡字节表示：

$$
M_0=16N,\quad
M_1=\left(4+\frac{12}{d}\right)N,\quad
M_2=\left(2+\frac{14}{d}\right)N,\quad
M_3=\frac{16N}{d}.
$$

Stage 3 的常驻状态是 $16/d$ 字节/参数，这些都不含激活、通信缓冲、内核工作区与临时完整层参数。Stage 3 的峰值还要加上“正在使用的一层或若干层完整参数”：

$$
M_{3,\text{peak}}\approx \frac{16N}{d}+\lambda\,P_{\text{layer}},
$$

其中 $P_{\text{layer}}$ 是单层 BF16 参数字节数，$\lambda$ 取决于同时驻留/预取的层数（由 `stage3_max_live_parameters`、预取窗口与参数持久化策略决定）。若只用 Stage 1/2，激活通常仍是显存主项；ZeRO 不减少激活，需配合激活检查点、offload 或序列并行。

**通信假设**：只计带宽项，按每卡每步发送字节计；环状 AllReduce 的系数为 $2(d-1)/d$，ReduceScatter 与 AllGather 各为 $(d-1)/d$；忽略 NCCL 树状/多播算法、延迟、梯度桶合并与跨节点层级差异。Stage 1/2 的“每步”指一个优化器步；Stage 3 需区分是否使用梯度累积：参数 AllGather 在每个微批的前向/反向都会发生，而梯度 ReduceScatter 可延迟到优化器步（`no_sync` 类机制）或每个微批都做。DeepSpeed 具体版本对 `overlap_comm` 与梯度累积的处理不同，下面给出两种口径。

## 三阶段显存与通信的推导

### 从基线到 Stage 3

**基线 DDP。** 每卡保存完整 16 字节/参数，梯度用 AllReduce 归约。每卡每步发送

$$
C_{\text{DDP}}
=\frac{2(d-1)}{d}\cdot G_{\text{bytes}}
=4\frac{d-1}{d}N\ \text{字节}.
$$

**Stage 1（优化器状态分片）。** 每卡只保存 $12/d$ 字节的优化器状态，权重和梯度仍完整。梯度可以先做 ReduceScatter，得到本卡负责的梯度分片，更新本卡优化器状态与参数分片，再用 AllGather 把更新后的参数分片同步给所有卡。因此每卡每步通信为

$$
C_{\text{Z1}}
=\frac{d-1}{d}P_{\text{bytes}}+\frac{d-1}{d}G_{\text{bytes}}
=4\frac{d-1}{d}N,
$$

与 DDP 相同。这里的关键是：**不要用 AllReduce 得到完整梯度再做优化器更新**；若实现成 AllReduce + AllGather，就会得到 $6\frac{d-1}{d}N$ 的额外通信。DeepSpeed 的实现会对梯度做 reduce-scatter 或等价的分片归约，具体取决于配置。Stage 1 的 $4N$ 口径按完整梯度计入峰值；若实现让梯度分片常驻，就同时得到 Stage 2 的显存收益。

**Stage 2（梯度也分片）。** 每卡只保存 $14/d$ 字节（梯度 + 优化器状态），权重仍完整。通信与 Stage 1 同阶：ReduceScatter 梯度 + AllGather 参数，共 $4\frac{d-1}{d}N$ 字节。与 Stage 1 的区别是梯度分片常驻，显存从 $4+12/d$ 降到 $2+14/d$；收益在 $d$ 较小时更明显（例如 $d=8$ 时为 5.5 vs 3.75 字节/参数）。Stage 2 的 AllGather 参数发生在优化器步之后；反向传播期间的梯度通信可以与计算重叠，但最终仍要完成。

**Stage 3（参数也分片）。** 每卡常驻 $16/d$ 字节。前向与反向在每层计算前都必须先 AllGather 该层完整参数，再用完释放；反向结束后对梯度做 ReduceScatter。若只看一个微批（无梯度累积），每卡通信为

$$
C_{\text{Z3,1}}
=\underbrace{\frac{d-1}{d}P_{\text{bytes}}}_{\text{前向 AllGather}}
+\underbrace{\frac{d-1}{d}P_{\text{bytes}}}_{\text{反向 AllGather}}
+\underbrace{\frac{d-1}{d}G_{\text{bytes}}}_{\text{梯度 ReduceScatter}}
=6\frac{d-1}{d}N\ \text{字节},
$$

是 DDP 的 1.5 倍。若梯度累积 $k$ 步且参数在每个微批都需取回，则每优化器步的参数 AllGather 变为 $2k$ 次；即使梯度只在最后一步 ReduceScatter，仍有

$$
C_{\text{Z3,k}}
\approx
\left(2k+1\right)\frac{d-1}{d}P_{\text{bytes}}
=2(2k+1)\frac{d-1}{d}N\ \text{字节}.
$$

这就是“Stage 3 的 AllGather 频繁”的定量含义：当 $k$ 很大、且跨节点或显存带宽不足时，参数取回的成本会压过省下的显存。它也是 Stage 3 必须配 `overlap_comm`、分桶预取与参数持久化的原因。若开启逐层激活重计算，每个微批的反向还要再跑一次前向，因此再多一次参数 AllGather，通信升到约 $(3k+1)\frac{d-1}{d}P_{\text{bytes}}$；重计算省的是激活显存，代价之一是 Stage 3 通信继续增加。

### 分桶、预取与持久化

Stage 3 不是“整模型 AllGather 一次”，而是把参数按层或桶（bucket）组织，前向/反向到某层前触发展开，计算完释放。关键参数：

- `stage3_max_live_parameters`：限制同时驻留在 GPU 的完整参数数量；太大→显存峰值高，太小→过早释放/重取，通信次数上升。
- `stage3_prefetch_bucket_size`：预取桶大小；在计算当前层时提前 AllGather 下一批参数以隐藏延迟；太小→延迟暴露，太大→显存与无效预取。
- `stage3_param_persistence_threshold`：小参数（如 LayerNorm、bias、小 embedding）若小于阈值则常驻、不做分片/取回，减少大量小 collective 的启动开销。
- `stage3_max_reuse_distance`：根据参数下次使用距离决定保留或释放，距离近的参数可保留以复用。
- `reduce_bucket_size`、`allgather_bucket_size`、`overlap_comm`：控制梯度/参数桶与通信重叠；桶太大可能超出显存，太小则 NCCL 启动次数增加。

这些参数没有“通用最优值”：它们取决于层大小、参数分布、NVLink/IB 带宽、梯度累积步数与显存余量。正确的调优流程是先用显存快照确认峰值，再用 profiler 看 AllGather 的暴露时间与桶大小分布，最后小步调整；不要一次改多个参数。

### Offload、Infinity 与层级显存

**ZeRO-Offload** 把 FP32 主权重与 Adam 状态放到 CPU，优化器计算也在 CPU 上做；GPU 仍保留 BF16 参数与梯度、以及前向/反向计算。每个优化器步需要把梯度/状态在 PCIe 上搬运（读入 CPU、更新后写回或下步取回），每卡每步的状态搬运量约为 $2\times 12N/d$ 字节（读 + 写，具体实现可能更少或更多）。其时间下界为

$$
T_{\text{offload}}\gtrsim \frac{2\cdot 12N/d}{B_{\text{PCIe}}}
+\frac{c_{\text{opt}}\cdot N/d}{F_{\text{CPU}}},
$$

其中 $B_{\text{PCIe}}$ 是每卡有效 PCIe 带宽，$c_{\text{opt}}$ 是优化器每参数 FLOPs（Adam 更新通常十几到几十 FLOPs），$F_{\text{CPU}}$ 是分配给该卡的 CPU 有效算力。**Offload 不是省显存的免费午餐**：它把 GPU 显存压力转成 PCIe 带宽与 CPU 算力压力；当每步计算量很大（大 batch、大序列）时，这部分搬运占比可能只有几个百分点；当模型小、步短或 PCIe 带宽不足时，offload 会让系统变成 PCIe 受限。

**ZeRO-Infinity** 进一步把参数、梯度和优化器状态扩展到 NVMe，并用分层带宽管理、预取与大规模分片来支撑更大模型；它适用于 GPU 显存与 CPU 内存都不够、但可以接受 NVMe 延迟/带宽的场景。代价是 NVMe 的 IOPS/带宽、写入寿命与恢复复杂度；实际收益取决于工作集是否能被预取覆盖、每步计算量是否足够大，以及 CPU/PCIe/NVMe 路径是否均衡。ZeRO-Infinity 与 ZeRO-Offload 都以“把状态移出 GPU”为核心，但前者把层级扩展到 NVMe，配置与故障域也更复杂。

## 配置、伪代码与复杂度

DeepSpeed 的典型配置是 JSON：

```json
{
  "train_batch_size": 512,
  "train_micro_batch_size_per_gpu": 1,
  "gradient_accumulation_steps": 64,
  "bf16": {"enabled": true},
  "zero_optimization": {
    "stage": 2,
    "offload_optimizer": {"device": "cpu", "pin_memory": true},
    "overlap_comm": true,
    "contiguous_gradients": true,
    "reduce_bucket_size": 500000000
  },
  "optimizer": {"type": "AdamW", "params": {"lr": 1e-4}}
}
```

Stage 3 还需要参数级配置，例如 `stage3_max_live_parameters`、`stage3_prefetch_bucket_size`、`stage3_param_persistence_threshold`、`offload_param`；不同版本的默认值不同，配置前应查看当版本文档。模型侧通常通过 `deepspeed.initialize(...)` 创建 `DeepSpeedEngine`；Stage 3 可直接包模型，也可用 `deepspeed.zero.Init` 在初始化阶段就把参数切到各卡，避免构造完整模型时 OOM。

```text
输入: 模型 N, 数据并行 d, 梯度累积 k, 配置 (stage, offload, bucket)
输出: 每步 loss 与更新后的参数分片

1  初始化: 根据 stage 决定每卡保存 16/d 或 (2+14/d) 等状态
2  若 stage=3:
3      用 zero.Init 构造参数分片; 设置参数持久化阈值与预取桶
4  对每个优化器步:
5      for j in 1..k:
6          前向: 若 stage=3, 逐层 AllGather 参数, 计算后释放
7                若 offload_param, 从 CPU/NVMe 取入当前层参数
8          反向: 若 stage=3, 再次 AllGather 参数; 计算梯度
9          若未 no_sync: 对梯度做 ReduceScatter; 否则本地累积
10        若 stage<=2: 反向结束后对梯度做 ReduceScatter/归约
11     优化器步:
12        若 offload_optimizer: 将梯度/状态搬到 CPU (或 NVMe)
13        更新本卡负责的优化器状态与参数分片
14        若 stage<=2: AllGather 更新后的参数分片
15        若 stage=3: 参数分片留在本地, 下次前向按层取回
16     记录 loss、显存、tokens/s 与通信时间
```

复杂度与账本：每卡状态按 $M_0$ 到 $M_3$ 计算；每层 Stage 3 的参数取回量随 $P_{\text{bytes}}$ 与桶数变化；每步通信量按 $C_{\text{Z1}}$、$C_{\text{Z2}}$、$C_{\text{Z3,k}}$ 计算；Offload 的时间按 PCIe 字节与 CPU 优化器 FLOPs 估算。对给定硬件，应把每步计算时间与这些时间并列比较，而不是只报告“显存省了多少”。

## 手算示例：13B 模型在 8 卡上的三级账本

取 $N=13\text{B}$，$L=40$，$d=8$，BF16 混合精度 Adam，整步序列数为 512、序列长 2048（即 1,048,576 token），单卡微批 1，因此 $k=512/(1\times8)=64$。假设每卡有效 BF16 算力 400 TFLOPS、NVLink 有效带宽 400 GB/s、PCIe 有效带宽 20 GB/s。

**1. 状态显存。** 基线每卡 $16\times13\text{B}=208\text{ GB}$（8 卡各自复制一份完整状态）。Stage 1 每卡仍需完整的权重与梯度，只把优化器状态切到 $12/8$，所以

$$
M_1=\left(2+2+\frac{12}{8}\right)\times13\text{B}
=5.5\times13\text{B}=71.5\text{ GB}.
$$

Stage 2 的梯度也按卡分片，每卡为 $(2+2/8+12/8)\times13\text{B}=3.75\times13\text{B}=48.75\text{ GB}$；Stage 3 把参数也均分到 8 卡，常驻 $16/8\times13\text{B}=2\times13\text{B}=26\text{ GB}$。若把优化器状态卸载到 CPU，Stage 2 每卡可少约 $12/8\times13\text{B}=19.5\text{ GB}$，GPU 上留下权重 26 GB 与梯度分片 3.25 GB，合计约 29.25 GB（尚未计激活）。Stage 3 的峰值还要加上当前层完整参数：每层约 $13\text{B}/40=325\text{M}$ 参数，BF16 约 650 MB；若同时驻留多层，则按 650 MB 乘层数增加。

**2. 计算时间。** 每步 FLOPs 约为

$$
6\times13\text{B}\times1{,}048{,}576
\approx 8.18\times10^{16}\ \text{FLOPs}.
$$

8 卡 × 400 TFLOPS = $3.2\times10^{15}$ FLOP/s，故计算下界约

$$
T_{\text{compute}}\approx \frac{8.18\times10^{16}}{3.2\times10^{15}}\approx25.6\text{ s}.
$$

**3. Offload 代价。** 每卡优化器状态约 19.5 GB；每步读+写约 39 GB；按 20 GB/s 需要约 1.95 s。若 CPU 优化器以每参数 20 FLOPs 估算，每卡负责的优化器参数约 $13\text{B}/8=1.625\text{B}$，FLOPs 约 $3.25\times10^{10}$；若该卡可用 CPU 有效算力 200 GFLOPS，需要约 0.16 s。合计约 2.1 s，占 25.6 s 计算时间的 8% 左右；若全局批缩小 4 倍，计算时间降到 6.4 s，offload 开销就升到约 25%，此时更可能得不偿失。

**4. Stage 3 通信。** 每层参数 BF16 字节数 $650\text{ MB}$；每卡每次 AllGather 发送 $(d-1)/d\times650=568.75\text{ MB}$。每微批前向+反向两次 AllGather，加一次梯度 ReduceScatter，合计 $3\times568.75=1.706\text{ GB/层}$；40 层为 $68.25\text{ GB/微批}$。每步 64 个微批，若梯度每微批都归约，总通信约

$$
68.25\text{ GB}\times64=4{,}368\text{ GB}\approx4.37\text{ TB}.
$$

即使梯度只在最后一步 ReduceScatter（`no_sync`），参数 AllGather 仍为 $2\times568.75\times40\times64\approx2{,}912\text{ GB}\approx2.91\text{ TB}$，再加上一次 22.75 GB 的梯度归约。按 400 GB/s 有效带宽，4.37 TB 需要约 10.9 s，约占 25.6 s 计算时间的 43%；若再开启逐层激活重计算，还要为每个微批的重算前向多取一次参数，额外 $64\times22.75\approx1.46\text{ TB}$，总通信约 5.82 TB。若 Stage 3 跨节点、有效带宽只有 50 GB/s，则通信时间约 87 s，会直接主导步时间。相反，基线 DDP 的梯度 AllReduce 只需 $4\times7/8\times13\text{B}=45.5\text{ GB}$ 每步（若使用梯度累积只在最后一步同步），在 400 GB/s 下约 0.11 s。这个对比说明：**Stage 3 的瓶颈不是“模型大小”本身，而是“每微批取回参数的频率 × 累积步数 × 链路带宽”**。

**5. 结论。** 在 8 卡 NVLink 域内、计算步较长时，Stage 3 的通信虽然显著，但可能被 overlap 与高带宽吸收；在跨节点、PCIe/NVMe offload 或小 batch 场景，Stage 2 + offload 或 Stage 1 往往更划算。若显存足够，Stage 1/2 的通信与 DDP 同量，性能损失通常更小；Stage 3 应用在“必须把参数也分片才能放下”的场合，并配合预取与分桶。

## 变体、对比与权衡

**表 1：ZeRO 各阶段的显存与通信（每卡，按元素字节；通信为每步每卡发送量）**

| 阶段 | 参数 | 梯度 | 优化器状态 | 每卡常驻状态 | 每步通信（无梯度累积） | 适用场景 |
| --- | --- | --- | --- | --- | --- | --- |
| DDP / Stage 0 | 全量 2 | 全量 2 | 全量 12 | 16 字节/参数 | $4(d-1)N/d$ | 模型能放下，追求简单与最低通信 |
| Stage 1 | 全量 2 | 全量 2 | $12/d$ | $4+12/d$ | $4(d-1)N/d$ | 只差优化器状态显存；通信不增 |
| Stage 2 | 全量 2 | $2/d$ | $12/d$ | $2+14/d$ | $4(d-1)N/d$ | 参数能放下、梯度/状态放不下 |
| Stage 3 | $2/d$ | $2/d$ | $12/d$ | $16/d$（峰值另加当前层） | $6(d-1)N/d$，梯度累积 $k$ 时约 $2(2k+1)(d-1)N/d$ | 参数本身放不下；可接受频繁 AllGather |

**表 2：DeepSpeed 组件与工程定位**

| 组件 | 解决的问题 | 主要机制 | 代价与边界 |
| --- | --- | --- | --- |
| ZeRO Stage 1/2/3 | 优化器状态、梯度、参数显存 | 分片 + ReduceScatter/AllGather | Stage 3 通信与预取调优复杂；不减少激活 |
| ZeRO-Offload / Infinity | GPU 显存放不下 | 状态放 CPU/NVMe，优化器在 CPU | PCIe/NVMe 带宽、CPU 算力、恢复复杂度 |
| ZeRO++ | Stage 3 跨节点通信过大 | qwZ 量化权重 AllGather、hpZ 层级分区、qgZ 量化梯度 ReduceScatter | 量化误差与额外预处理；收益依赖网络瓶颈（[ZeRO++](source:zero-pp)，预印本，2023） |
| DeepSpeed-MoE | 稀疏专家训练/推理 | 专家并行、容量因子、路由与内核 | 负载不均与 all-to-all；MoE 算法见 MoE 主题（[DeepSpeed-MoE](source:deepspeed-moe)，同行评议，ICML 2022） |
| DeepSpeed-Ulysses | 超长序列 | 序列并行 + all-to-all 重排注意力头 | 通信与序列长度/头数相关；与 Ring/CP 对比见长上下文主题（[Ulysses](source:deepspeed-ulysses)，预印本，2023） |
| DeepSpeed-Chat | RLHF 训练流程 | SFT、奖励模型、PPO 等阶段性管线 | 与推理/rollout 耦合；RL 系统设计见 RL 训练系统主题（官方文档，2025） |

DeepSpeed 与 FSDP 的关系是“思想同源、实现不同”：ZeRO 的状态分片被 FSDP 的 FULL_SHARD/SHARD_GRAD_OP 与 FSDP2 吸收；DeepSpeed 更强调配置化、CPU/NVMe offload 与多组件生态，FSDP/FSDP2 更强调与 PyTorch autograd、`torch.compile`、DTensor 和原生检查点的组合。两者在 stage 3/全分片下都面对“每微批 AllGather 参数”的通信成本，但 DeepSpeed 通过 `overlap_comm`、分桶与参数持久化调优，FSDP2 通过 per-parameter DTensor、通信-计算重叠与 `reshard_after_forward` 控制。选型时不应只比较“是否支持 ZeRO-3”，而应比较 offload 能力、分桶调优空间、与 TP/PP/CP 的组合成熟度、检查点格式与团队栈。

## 常见误区、反例与失效条件

1. **误区：Stage 3 永远比 Stage 2 快，因为显存更省。** 反例：在 8 卡 NVLink、$k=64$ 的 13B 配置中，Stage 3 每步参数 AllGather 约 2.9 TB，而 Stage 2 每步梯度通信仅约 45.5 GB；如果 Stage 2 的 48.75 GB 状态已能放下（80 GB 卡），Stage 3 多出的通信会把步时间拉长。只有在“Stage 2 放不下”或“Stage 2 必须 offload 而 Stage 3 能留在 GPU”时，Stage 3 才明显占优。

2. **误区：ZeRO 能减少激活显存。** ZeRO 只切分参数、梯度和优化器状态；激活仍随 $B\cdot S\cdot L$ 增长。反例：把 stage 调到 3 后仍在长序列上 OOM，是因为激活和注意力中间量没有处理；需要激活检查点、FlashAttention、序列并行或 offload 激活。

3. **误区：Three stages 的通信单调递增。** 如上面的推导，Stage 1/2 的通信与 DDP 同量（ReduceScatter + AllGather 替代 AllReduce），只有 Stage 3 在没有梯度累积时约为 1.5 倍；但一旦有梯度累积，Stage 3 的参数 AllGather 会按 $k$ 放大，而 DDP/Stage 1/2 的梯度归约可只在最后一步发生，此时 Stage 3 的通信优势/劣势会被显著放大。这个区别直接影响“该用 Stage 2 还是 Stage 3”的判断。

4. **误区：Offload 只是“显存不够时的备选”，不会影响正确性/性能。** Offload 把优化器状态放 CPU/NVMe，会引入 PCIe/NVMe 带宽、CPU 算力、锁与同步开销；`pin_memory`、多层预取、CPU 线程数、NUMA 绑定都会影响吞吐。反例：在小 batch、短步长的任务上 Offload 后每步多出几十个百分点的时间，反而不如换更大显存的卡或降低并行度；在 NVMe 上还要考虑寿命与恢复时的一致性。

5. **误区：Stage 3 的 AllGather 可以靠“调大桶”无限优化。** 桶越大，单次 collective 越大、启动次数越少，但显存峰值越高，也可能预取到不需要的参数，导致无效通信；桶太小，NCCL 启动与延迟主导。`stage3_max_live_parameters`、`stage3_prefetch_bucket_size`、`stage3_param_persistence_threshold` 要一起调，且必须在真实模型与真实拓扑上测暴露时间，不能只看平均带宽。

6. **误区：DeepSpeed-MoE 就是 MoE 路由算法，或者 DeepSpeed-Chat 就是 RL 算法。** DeepSpeed-MoE 主要提供专家并行、容量因子与高效内核等系统能力；路由、负载均衡与训练配方属于 MoE 主题。DeepSpeed-Chat 是 RLHF 的工程管线，涉及 SFT、奖励模型与 PPO 等阶段；策略梯度/偏好优化算法本身在 RL 与后训练主题。把系统组件当算法结论，容易在数据/奖励/策略设计上做出错误判断。

7. **误区：Stage 3 的 checkpoint 就是普通 state_dict。** Stage 3 下参数、梯度和优化器状态都是分片的；保存时若直接 gather 到 rank 0，会造成显存尖峰、单点 IO 与时间开销。DeepSpeed 提供分片保存/16-bit 权重收集等选项，恢复时还要处理并行度变化、优化器状态分片与数据游标；工程上应与分布式检查点工具（如 PyTorch DCP）或框架的 checkpoint API 配合，并验证恢复后的 loss/步数一致性。

## 2024 年后的前沿与开放问题

ZeRO 的原始工作 [ZeRO](source:zero)（同行评议，SC 2020）与后续 [ZeRO-Offload](source:zero-offload)（同行评议，USENIX ATC 2021）、[ZeRO-Infinity](source:zero-infinity)（同行评议，SC 2021）定义了“状态分片 + 层级显存”的路线；[DeepSpeed-MoE](source:deepspeed-moe)（同行评议，ICML 2022）、[DeepSpeed-Ulysses](source:deepspeed-ulysses)（预印本，2023）与 [ZeRO++](source:zero-pp)（预印本，2023）把组件扩展到 MoE、长序列与通信压缩。2024 年后，[DeepSpeed 官方文档](source:deepspeed-docs)（官方文档，2025）持续更新 stage、offload、ZeRO++、MoE、Ulysses 与 Chat 的配置；与此同时，PyTorch 原生路线通过 [TorchTitan](source:torchtitan-2024)（预印本，2024）与 FSDP2 把“ZeRO 式全分片 + TP/PP/CP/EP”做成 PyTorch 原生 4D 并行，使 DeepSpeed 面临更强的原生生态竞争。

前沿/开放问题包括：① Stage 3 在跨节点与梯度累积场景下的参数 AllGather 放大，如何用层级分区、量化通信、预取与拓扑感知分桶系统性降低；② Offload 到 CPU/NVMe 之后，如何进一步利用 CXL、Grace Hopper 类统一内存、远端内存池与异步拷贝，同时控制 CPU 优化器算力与数据一致性；③ 分桶/预取/持久化阈值能否由自动调优器在训练中在线搜索，而不依赖人工网格；④ Stage 3 与 MoE 专家并行、CP 长序列、FP8 低精度的组合通信与数值稳定性；⑤ 分片检查点的跨并行度恢复、版本管理与可复现性；⑥ 与 FSDP2/DCP、TorchTitan 的接口互通与 checkpoint 转换。

需要强调证据边界：ZeRO、ZeRO-Offload、ZeRO-Infinity 的加速比与显存数字来自特定模型、GPU 与 PCIe 配置，不能当作“任意硬件上 stage 3 都比 stage 2 快 2 倍”的定律；ZeRO++ 的量化通信有误差与预处理成本；DeepSpeed 版本迭代较快，配置文件字段、默认值与功能行为应以当版本文档为准。

## 自测与面试追问

以下 5 题按概念、计算、Offload、诊断与设计递进，用于自测，不是企业真题。

**1. 概念：为什么说 Stage 1/2 的通信与 DDP 同量，而 Stage 3 约为 1.5 倍？** 要点：DDP 的梯度 AllReduce 可等价视为 ReduceScatter + AllGather，数据量 $2(d-1)/d\cdot 2N$；Stage 1/2 用 ReduceScatter 梯度（$(d-1)/d\cdot 2N$）加 AllGather 更新后的参数（$(d-1)/d\cdot 2N$），总量相同。Stage 3 每个微批前向和反向各要一次参数 AllGather，再加梯度 ReduceScatter，共 $3(d-1)/d\cdot 2N$，即 1.5 倍；有梯度累积时参数 AllGather 还会按微批数放大。

**2. 计算：$N=13\text{B}$、$d=8$，写出 Stage 1/2/3 的每卡状态，并比较 80 GB 卡谁能放下。** 要点：Stage 1 为 $(4+12/8)\times13\text{B}=71.5\text{ GB}$；Stage 2 为 $(2+14/8)\times13\text{B}=48.75\text{ GB}$；Stage 3 常驻为 $16/8\times13\text{B}=26\text{ GB}$，峰值再加当前层完整参数（约 650 MB/层，按同时驻留层数增加）。80 GB 卡上，Stage 1 还要给激活/工作区留余量，偏紧；Stage 2 与 Stage 3 都可行，但 Stage 3 有额外 AllGather 通信。

**3. 计算：上例中若把 Stage 2 的优化器状态 offload 到 CPU，每步多出多少时间？** 要点：每卡优化器状态约 19.5 GB，读+写约 39 GB；按 PCIe 有效 20 GB/s 约 1.95 s。CPU 优化器每参数 20 FLOPs、每卡 1.625B 参数，共 32.5 GFLOP；若 CPU 有效算力 200 GFLOPS，约 0.16 s。总开销约 2.1 s，占 25.6 s 计算时间约 8%；若计算步缩短 4 倍，开销占比会升到约 25%。

**4. 诊断：一个 70B 模型用 DeepSpeed Stage 3 在 64 卡上训练，每步很慢且 GPU 利用率低，可能原因与排查方法？** 要点：先看是否跨节点、参数 AllGather 是否暴露在关键路径；检查梯度累积步数 $k$ 与 `overlap_comm`、`stage3_prefetch_bucket_size`、`stage3_max_live_parameters`；看 NCCL 日志与 profiler 中 AllGather/ReduceScatter 的字节与时间；检查带宽是 NVLink 还是 IB；看是否单层参数过大/桶太小导致大量小 collective；看是否 offload 到 CPU/NVMe 导致 PCIe/CPU 饱和；最后比较 Stage 2/FSDP2/TP+PP 组合，确认“放得下”的前提下是否值得用 Stage 3。

**5. 设计：13B 模型、64 张 80 GB 卡、序列 8192，如何在 Stage 2/3、Offload 与 TP 之间选择？** 要点：先算每卡状态。若纯数据并行 $d=64$，Stage 2 每卡约 $(2+14/64)\times13\text{B}=2.22\times13\text{B}\approx28.8\text{ GB}$（权重 26 GB + 梯度分片 0.41 GB + 优化器分片 2.44 GB），再加激活；若把 $d$ 降到 8，Stage 2 每卡会回到约 48.75 GB，这是“数据并行度影响每卡状态”的直接后果。若显存紧，可降 $B/S$、开激活检查点、用 Stage 3（常驻 $16\times13\text{B}/64=3.25\text{ GB}$，但 AllGather 频繁），或引入 TP/PP 降低每卡权重/层数；若以吞吐优先，比较 Stage 2（通信少）与 Stage 3（显存省）的实测步时间，检查跨节点带宽、桶大小与 overlap；只有在 GPU 内存不足且 PCIe/CPU 有余量时才加 Offload，并用 profiler 验证搬运占比。

## 参考资料与覆盖检查

- [ZeRO](source:zero)：同行评议（SC 2020），优化器状态、梯度与参数分片；Stage 1/2/3 的原始定义。
- [ZeRO-Offload](source:zero-offload)：同行评议（USENIX ATC 2021），CPU 优化器卸载的机制与代价。
- [ZeRO-Infinity](source:zero-infinity)：同行评议（SC 2021），CPU/NVMe 层级显存的扩展。
- [DeepSpeed-MoE](source:deepspeed-moe)：同行评议（ICML 2022），专家并行、容量因子与内核。
- [DeepSpeed Ulysses](source:deepspeed-ulysses)：预印本（2023），序列并行的 all-to-all 重排。
- [ZeRO++](source:zero-pp)：预印本（2023），qwZ/hpZ/qgZ 通信优化。
- [DeepSpeed documentation](source:deepspeed-docs)：官方文档（2025），配置项与当前组件；使用前核对版本。
- [TorchTitan](source:torchtitan-2024)：预印本（2024），PyTorch 原生 4D 并行与 FSDP2 的对照路线。

### 覆盖检查与边界

本单元覆盖了简报中的四个要点：ZeRO Stage 1/2/3 逐步分片优化器状态、梯度与参数及其显存/通信权衡；ZeRO-Offload/Infinity 的 CPU/NVMe 层级与代价；DeepSpeed-MoE 的专家并行/容量因子与 DeepSpeed-Chat 的 RLHF 组件定位；Stage 3 的 AllGather 频繁问题、通信重叠与分桶调优。与 [显存管理与重计算](topic:sys.train.memory) 的边界是：那里讲 16 字节口径、激活检查点与 offload 的通用显存模型，本单元讲 DeepSpeed 如何把状态分片、offload 配置与通信账本落到训练引擎；与 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 的边界是：那里给通用 DP/FSDP 的内存与通信公式，本单元聚焦 ZeRO 三级实现、配置与 stage 3 的分桶/overlap；与 [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp) 的边界是：FSDP1/2 的包装器、DTensor、DCP 与 HSDP 由后者展开，本单元只在选型对比中提及；与 [混合专家（MoE）训练系统](topic:sys.train.moe) 和 [长上下文训练系统](topic:sys.train.longctx) 的边界是：专家并行路由/负载均衡与 CP 端到端实现由相应主题展开，本单元只说明 DeepSpeed-MoE/Ulysses 的组件定位；与 [RL 训练系统与 Rollout](topic:sys.train.rl-infra) 的边界是：RLHF 算法与 rollout/权重同步由后者展开，本单元只把 DeepSpeed-Chat 当作组件提及。
