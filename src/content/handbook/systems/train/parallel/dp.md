---
uid: sys.train.parallel.dp
kind: unit
title: "数据并行（DP / FSDP）"
description: "从 DDP 的梯度 AllReduce 与通信重叠推导，到 ZeRO/FSDP 三级分片、每步通信量公式、FSDP1/FSDP2/HSDP 差异与梯度累积，给出 1.3B 和 70B 的手算示例与失效诊断。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 70B 参数模型在 BF16 下仅权重就有 $2\times70\times10^9=140$ GB；若用混合精度 Adam，参数、梯度、FP32 主权重与一二阶矩合计约每参数 16 字节，模型状态总量达 1.12 TB，一张 80 GB GPU 连零头都放不下。数据并行（Data Parallelism，DP）让每张卡复制模型、处理不同数据微批并求平均梯度，但“复制”在模型变大后立刻变成显存灾难；ZeRO 与 Fully Sharded Data Parallel（FSDP）因此把优化器状态、梯度乃至参数切到数据并行组内，用额外集合通信换每卡显存下降。本单元回答：**数据并行到底复制什么、切分什么，显存省了多少，通信又多了多少？** 现象包括：8 卡 DDP 换 FSDP 后单卡显存从 70 GB 降到 18 GB 但步时间变长；FSDP 从单机 8 卡扩到 64 卡后步时间不降；打开梯度累积显存没变但吞吐略降。

学完本单元，你应能：

1. 写出 DDP 每步梯度 AllReduce 的字节量、环状步数与可重叠条件，解释通信量为何与参数量成正比。
2. 推导混合精度 Adam 的 16 字节/参数基线，以及 ZeRO 三阶段的每卡显存公式 $4+12/N$、$2+14/N$、$16/N$。
3. 区分 ZeRO-2 与 ZeRO-3/FSDP 每步约 $2M$ 与 $3M$ 的通信量（$M$ 为 BF16 模型字节），说明重算、预取与 FSDP2 每参数分片如何改变通信。
4. 比较 FSDP1、FSDP2、HSDP 与 DDP 的折中，解释梯度累积对有效批大小、同步频率与单步延迟的影响。
5. 对 1.3B 与 70B 手算每卡状态显存、每步通信与带宽时间，判断配置是否可行并定位瓶颈。

## 先修与直觉

需先了解 [集合通信与重叠](topic:sys.train.communication) 中的 AllReduce、AllGather、ReduceScatter 与环状算法，[计算机网络](topic:fnd.eng.networks) 的带宽与延迟，以及 [Transformer 与注意力](topic:core.arch.attention) 的参数量结构；若对 $2(N-1)/N$ 系数不熟，先读 [集合通信原语](unit:sys.train.communication.collectives)。

直觉上，DDP 像一组学生做同一本练习册的不同页，做完后把答案加权平均，人人得到平均答案；FSDP 则把练习册拆页，每张卡只保存自己负责的几页，用到哪页就临时广播回来、用完收回。真正占地方的不是正文（BF16 权重每参数 2 字节），而是错题本与订正记录（FP32 主权重、Adam 一二阶矩共 12 字节）和答题纸（梯度 2 字节）。边界：FSDP 省的只是**模型状态**，激活显存不会同比例下降；分片不是免费的，FSDP 必须在每层前向/反向临时聚合完整参数，通信字节通常高于 DDP，它换来的首先是“能不能放下”，其次才是速度。

## 定义、符号与假设

设模型可训练参数数为 $P$，数据并行组大小为 $N$，微批 token 数为 $B_m$，序列长度为 $S$，隐藏维为 $h$。记：

- $M=2P$ 字节：BF16 模型权重字节数（“模型字节”）；$G=2P=M$ 字节：BF16 梯度字节数；
- 混合精度 Adam 每参数字节：BF16 权重 2、BF16 梯度 2、FP32 主权重 4、FP32 一阶与二阶矩 $4+4=8$，合计 16；
- $\beta$：每卡集合通信有效单向带宽（bytes/s）；$\alpha$：单次集合通信步骤固定延迟（s）。

**假设**：显存按十进制 GB（$10^9$ 字节）计；混合精度 Adam 按 ZeRO 口径只算模型状态，不含激活、通信缓冲、工作区与碎片；通信量按每卡每步发送字节计（接收大致对称）；环状算法假设同构 GPU、均匀带宽，真实集群还要考虑 NVLink 域、跨机带宽、树形/多播算法与拥塞。

**定义（DDP）**：每个数据并行 rank 持有完整模型与优化器状态，处理不同微批，反向得到局部梯度后对全部参数梯度做一次 AllReduce 求平均，再各自执行相同更新。

**定义（ZeRO / FSDP 分片）**：沿参数维把复制状态切成 $N$ 份：ZeRO-1 只切优化器状态（12 字节/参数）；ZeRO-2 再切梯度（14 字节/参数）；ZeRO-3 / FSDP FULL_SHARD 连参数一起切（16 字节/参数）；HSDP 在机内 shard 组切参数与状态、在机间 replicate 组复制，形成二维数据并行。

## 推导：从梯度 AllReduce 到分片通信量

### DDP 的梯度同步与重叠

设 BF16 梯度总字节为 $G$。环状 AllReduce 的 ReduceScatter 与 AllGather 各需 $N-1$ 步，每步每卡发送 $G/N$ 字节，故

$$
C_{\text{DDP}} = 2(N-1)\frac{G}{N} = 2\frac{N-1}{N}G,
\qquad
T_{\text{AR}} \approx \frac{C_{\text{DDP}}}{\beta} + 2(N-1)\alpha.
$$

当 $N$ 较大时 $C_{\text{DDP}}\approx 2G = 2M$ 字节：**每卡每步发送约 $2M$，只由参数量决定**；这与 token 数无关，所以小批量训练中通信占比更高。时间由带宽项与延迟项组成：$N$ 增大时带宽项趋近 $2G/\beta$，延迟项 $2(N-1)\alpha$ 线性增长，跨机长逻辑环会被小梯度延迟支配。

DDP 不会等反向全部结束才通信：按参数逆序把梯度分桶，某桶就绪即发起 AllReduce，与剩余反向计算并行。设反向计算时间 $T_{\text{bwd}}$、通信时间 $T_{\text{comm}}$，暴露的步时间可写为

$$
T_{\text{step}} \approx T_{\text{fwd}} + T_{\text{bwd}} + \max\!\left(0,\ T_{\text{comm}} - W_{\text{overlap}}\right),
\qquad 0 \le W_{\text{overlap}} \le T_{\text{bwd}}.
$$

通信慢于反向时（跨机小带宽、大参数）无法完全隐藏；通信快于反向时，桶太小增加小消息延迟，太大降低重叠度。

### ZeRO 三级显存与分片通信

DDP 每卡模型状态为 16 字节/参数。ZeRO-1 只把 12 字节优化器状态除以 $N$；ZeRO-2 再把 2 字节梯度除以 $N$；ZeRO-3 把 2 字节参数也除以 $N$：

$$
m_{\text{ZeRO-1}} = 4 + \frac{12}{N},\qquad
m_{\text{ZeRO-2}} = 2 + \frac{14}{N},\qquad
m_{\text{ZeRO-3}} = \frac{16}{N}\ \text{（字节/参数）}.
$$

完整峰值显存还需加上激活、通信缓冲与临时工作区：

$$
M_{\text{peak}} \approx P\cdot m_{\text{ZeRO-}k} + M_{\text{act}} + M_{\text{comm}} + M_{\text{temp}}.
$$

把 $m_{\text{ZeRO-3}}$ 当总显存是常见误判：70B 在 64 卡上模型状态只有 17.5 GB，长序列大微批的激活完全可能再吃掉几十 GB（激活机制见 [显存管理与重计算](topic:sys.train.memory)）。

通信方面，ZeRO-1/2 用 ReduceScatter 归约梯度（每卡发送 $\frac{N-1}{N}G$）加更新后参数 AllGather（发送 $\frac{N-1}{N}M$），合计

$$
C_{\text{ZeRO-2}} = 2\frac{N-1}{N}M,
$$

与 DDP 同阶。ZeRO-3/FSDP 前向与反向各需一次参数 AllGather、反向再对梯度做一次 ReduceScatter，因此

$$
C_{\text{ZeRO-3}} = 3\frac{N-1}{N}M \approx 3M.
$$

若启用逐层激活重计算，重算前向再触发一次 AllGather，通信升至约 $4\frac{N-1}{N}M$。FSDP2 的预取只把下一层 AllGather 提前，改变暴露延迟而非字节；`reshard_after_forward` 决定前向后是否立即释放参数，保留会抬高峰值显存但可能省一次反向 AllGather。任何“FSDP 总是 3 倍模型字节”的说法都必须附带这些配置前提。

## 机制、伪代码与复杂度

FSDP2 用 `fully_shard` 把每个参数表示为 DTensor 并按第 0 维分片，优化器状态同样按参数分片，不再像 FSDP1 先压平为 FlatParameter。单步流程如下：

```text
输入: 参数分片 {P_1..P_L}，每 rank 持 1/N；数据并行组 G (大小 N)；
      梯度累积步数 k；微批 {x_1..x_k}
1  for j = 1..k:
2      if j < k: 关闭梯度同步，只累积
3      for layer l in 前向顺序:
4          all_gather(P_l, G) → 完整参数 W_l（可预取下一层）
5          用 W_l 做前向，保存必要激活或只存层输入
6          按策略 reshard 释放 W_l
7      for layer l in 反向顺序:
8          若 W_l 已释放: all_gather(P_l, G) → W_l
9          计算 dL/dW_l；reduce_scatter(dL/dW_l, G) → 梯度分片 g_l
10 if j == k:
11     在本地参数分片与优化器状态上更新，并同步下一轮参数分片
```

**复杂度**：每卡模型状态 $O(16P/N)$ 字节；每步发送 $O(M)$（ZeRO-3 约 $3M$，DDP 约 $2M$）；每卡计算量约总量的 $1/N$（全局批随 $N$ 放大时）。若全局批固定，每卡微批缩小、计算/通信比下降，扩展效率变差。

## 手算示例：1.3B 与 70B 的显存和通信

### 示例 A：1.3B 模型，8 卡

取 $P=1.3\times10^9$，$N=8$，$M=2.6$ GB。

| 方案 | 每参数字节 | 每卡状态显存 | 说明 |
| --- | ---: | ---: | --- |
| DDP | 16 | 20.8 GB | 全量复制 |
| ZeRO-1 | $4+12/8=5.5$ | 7.15 GB | 只切优化器状态 |
| ZeRO-2 | $2+14/8=3.75$ | 4.875 GB | 再切梯度 |
| ZeRO-3 / FSDP | $16/8=2$ | 2.6 GB | 参数、梯度、状态全切 |

按十进制 GB：$1.3\times10^9\times16=20.8$ GB，$5.5$ 字节/参数为 7.15 GB，$3.75$ 为 4.875 GB，$2$ 为 2.6 GB。每步每卡发送量：DDP 与 ZeRO-2 为 $2\times7/8\times2.6=4.55$ GB；ZeRO-3 为 $3\times7/8\times2.6=6.825$ GB（重算时 $9.1$ GB）。若机内有效带宽 200 GB/s，$T_{\text{AR}}$ 分别约 22.8 ms 与 34.1 ms；若跨机只有 25 GB/s，则变为 182 ms 与 273 ms。**FSDP 的显存收益确定，通信代价是否变成损失取决于重叠与网络。**

### 示例 B：70B 模型，64 卡

取 $P=70\times10^9$，$N=64$，每卡 80 GB：总状态 $70\times10^9\times16=1120$ GB；DDP 每卡 1120 GB；ZeRO-1 每卡 $70\times10^9\times4.1875=293.1$ GB；ZeRO-2 每卡 $70\times10^9\times2.21875=155.3$ GB；ZeRO-3 每卡 $70\times10^9\times0.25=17.5$ GB（16.3 GiB）。因此仅从模型状态看，80 GB 卡上只有 ZeRO-3/FSDP 可行，留下约 62.5 GB 给激活、通信缓冲与工作区；ZeRO-2 连状态都放不下。通信方面 $M=140$ GB：ZeRO-3 每卡每步发送 $3\times63/64\times140=413.4$ GB，DDP/ZeRO-2 为 275.6 GB；跨机 50 GB/s 且不重叠时 413.4 GB 约 8.3 s，因此通常要把数据并行组放在机内并做逐层重叠、预取与分桶，或用 HSDP/分层拓扑。

### 示例 C：HSDP 折中

8B 模型（$M=16$ GB，总状态 128 GB），16 卡组成 2 节点 × 8 卡：全 FSDP 16 卡 shard 时每卡状态 $16/16=1$ 字节/参数 → 8 GB，每卡每步发送 $3\times15/16\times16=45$ GB 且全走跨机；HSDP 机内 shard=8、机间 replicate=2 时每卡状态 $16/8=2$ 字节/参数 → 16 GB，机内发送 $3\times7/8\times16=42$ GB（NVLink），跨机只对分片梯度（约 2 GB）做 AllReduce，每卡约 $2\times(1/2)\times2=2$ GB。牺牲一倍状态显存把跨机通信从 45 GB 降到 2 GB 量级；HSDP 的显存只按 shard 组 $N_{\text{shard}}$ 缩小，不按总卡数 $N_{\text{shard}}\times N_{\text{rep}}$ 缩小。

## 对比与权衡：DDP、ZeRO/FSDP1、FSDP2 与 HSDP

| 方案 | 切分对象 | 每卡状态（字节/参数） | 每步每卡发送量 | 主要代价与适用 |
| --- | --- | ---: | ---: | --- |
| DDP | 无 | 16 | $2M$ | 简单；模型能放进单卡时首选 |
| ZeRO-1 | 优化器状态 | $4+12/N$ | $2M$ | 省约 75% 状态，梯度仍全量 |
| ZeRO-2 / FSDP SHARD_GRAD_OP | 优化器状态+梯度 | $2+14/N$ | $2M$ | 比 ZeRO-1 再省 2 字节/参数 |
| ZeRO-3 / FSDP FULL_SHARD | 参数+梯度+状态 | $16/N$ | $3M$（重算约 $4M$） | 显存最省；每层聚合需重叠/预取 |
| FSDP2 | 每参数 DTensor 分片 | $16/N$ | 同 FSDP 量级 | 可与 TP/PP/CP 组合，按参数控制同步 |
| HSDP | 机内 shard+机间复制 | $16/N_{\text{shard}}$ | 机内约 $3M$ + 机间约 $2M/N_{\text{shard}}$ | 跨机通信低；显存只按 shard 组缩小 |

**FSDP1 与 FSDP2**：FSDP1 把包装单元内参数压平成 FlatParameter 再整体分片，与非均匀参数、TP/PP 组合更别扭，存在对齐/padding 开销；FSDP2 以 `fully_shard` 对每个参数做 DTensor 分片，保留参数形状与 placement，可与 TP/PP 布局组合，并提供 `set_requires_gradient_sync`、`reshard_after_forward` 细粒度控制（[FSDP2 教程](source:fsdp2-tutorial)，官方文档，2025）。工程经验见 [PyTorch FSDP 论文](source:fsdp)（同行评议，VLDB 2023）。

**梯度累积**：全局批 $B_{\text{global}}=B_m\cdot k\cdot N$；激活峰值仍由单微批 $B_m$ 决定。DDP 用 `no_sync()` 时前 $k-1$ 个微批不做 AllReduce，通信仍为 $2M$ 而不是 $k\cdot2M$；不关闭同步则通信乘 $k$。FSDP2 可关闭梯度同步让 ReduceScatter 延后，但每微批的参数 AllGather 仍会发生，通信下降幅度小于 DDP。代价是单步延迟变长、优化器更新变稀，学习率与批大小需重新调参。**扩展效率**：每卡计算约 $1/N$，通信字节趋近常数（$2M$ 或 $3M$），通信/计算比随 $N$ 上升；通信不能重叠时扩展效率迅速下降。

## 常见误区、反例与失效条件

1. **误区：模型状态除以卡数就是总显存。** 70B 在 64 卡 ZeRO-3 上状态 17.5 GB，但 $B_m=2$、$S=8192$、80 层未重计算的激活可超过 60 GB，加缓冲与碎片就 OOM；必须分列状态、激活、通信缓冲与工作区。
2. **误区：FSDP 通信一定比 DDP 慢 3 倍。** 字节是约 $3M$ 对 $2M$（1.5 倍），但 FSDP 可逐层重叠、预取并用 ReduceScatter 分块；实际暴露时间可能很小。反过来，跨机、层小、消息碎时 FSDP 的 AllGather 延迟会让步时间显著变差；应看暴露通信时间。
3. **误区：ZeRO-2 与 ZeRO-3 差不多。** $N=64$ 时 2.22 对 0.25 字节/参数相差约 9 倍，通信只差 1.5 倍；模型状态放得下时用 ZeRO-3 只是徒增聚合开销。
4. **误区：梯度累积让通信同比下降。** 只有显式关闭中间同步才合并；忘记关闭时 DDP 通信乘 $k$。即使关闭，FSDP 的参数 AllGather 仍按微批发生。
5. **误区：HSDP 按总卡数省显存。** 显存由 $N_{\text{shard}}$ 决定：2 节点 × 8 卡、机内 shard=8 时是 $16/8=2$ 字节/参数，不是 $16/16$。把 HSDP 当成 16 卡 FSDP 会直接算错容量。

**失效条件**：参数极不均匀（大 embedding、稀疏专家）时均匀分片导致负载与显存不均；动态形状/CUDA Graph 与参数地址变化冲突；跨机集合通信受慢卡与拥塞影响时所有 rank 等最慢者；`reshard_after_forward` 与预取配置不当会同时抬高显存与通信；CPU offload 会受 PCIe 与 CPU 算力限制（见 [显存管理与重计算](topic:sys.train.memory)）。

## 2024 年后的前沿与开放问题

- **FSDP2 与原生 4D 并行**：FSDP2 以 per-parameter `fully_shard` 和 DTensor 取代 FlatParameter，支持与 TP/PP/CP 组合；TorchTitan 给出 PyTorch 原生 4D 预训练配方（[TorchTitan](source:torchtitan-2024)，预印本，2024；[FSDP2 教程](source:fsdp2-tutorial)，官方文档，2025）。开放问题：每参数分片的通信布局、跨阶段重分片与故障恢复。
- **万卡工程与通信优化**：MegaScale 在万卡规模报告了数据/张量/流水线并行的通信与稳定性实践（[MegaScale](source:megascale)，同行评议，NSDI 2025）；2026 年预印本探索 FSDP 在 Copy Engine、RDMA 与 NVSwitch 上的布局感知集合通信（[FSDP communication](source:fsdp-comm-2026)，预印本，2026）。数值高度依赖模型、GPU 代际、网络与精度配置。

开放问题：① FSDP2 的每参数分片如何与 TP/PP/CP/EP 自动组合并避免重分片？② HSDP 如何按拓扑自动选择 shard 组大小？③ 量化 AllGather/ReduceScatter 能否在带宽受限时替代更多 GPU？④ 激活重算、预取、分桶与 offload 如何联合找到显存—暴露通信的帕累托前沿？⑤ 节点故障后如何不重读全量检查点重建分片状态（见 [集群调度、容错与检查点](topic:sys.train.cluster)）？

## 自测与面试追问

以下 5 题按概念、推导、计算、设计与诊断递进（自测用，非企业真题）。

**1. 概念：DDP 与 ZeRO-3/FSDP 每步通信量差异来自哪里？** DDP 只做梯度 AllReduce（约 $2M$）；ZeRO-2 等价于梯度 ReduceScatter+参数 AllGather（仍约 $2M$）；ZeRO-3/FSDP 前向和反向各一次参数 AllGather，再做梯度 ReduceScatter（约 $3M$）；逐层重算再加一次 AllGather，约 $4M$。预取只改时机不减字节。

**2. 计算：8B 模型、16 卡数据并行、混合精度 Adam，ZeRO-3 每卡状态与每步发送量？** $M=16$ GB，状态 $16P/N=16\times8\times10^9/16=8$ GB/卡；每步发送 $3\times15/16\times16=45$ GB/卡。HSDP 机内 shard=8 时状态 16 GB/卡，机内发送 $3\times7/8\times16=42$ GB，跨机对 2 GB 分片梯度 AllReduce 约 2 GB。

**3. 手算：70B、64 卡、80 GB，哪种 ZeRO 仅从模型状态看可行？** DDP 1120 GB、ZeRO-1 293.1 GB、ZeRO-2 155.3 GB、ZeRO-3 17.5 GB；只有 ZeRO-3/FSDP 可行，还要为激活、缓冲与工作区留空间。

**4. 设计：FSDP 从 8 卡扩到 64 卡后扩展效率下降，给出两个可验证假设。** ① 每卡计算缩小 8 倍而通信字节仍约 $3M$，通信/计算比上升约 8 倍，不能重叠时步时间被通信拉长；② 64 卡可能跨节点，AllGather/ReduceScatter 从 NVLink 掉到 IB，有效带宽降一个量级。验证：profiler 分解前向/反向/暴露通信，对比 8 卡与 2 节点 16 卡、查 NCCL 拓扑、测试 HSDP（机内 shard=8）。

**5. 诊断：梯度累积 $k=4$ 后显存不变但步时间从 1.0 s 变成 4.6 s，为什么？** 理论计算约 4 s；多出的 0.6 s 可能来自未关闭中间同步导致每微批 AllReduce（通信约 4 倍）、FSDP 每微批参数 AllGather 且预取未复用、优化器/数据加载尾部、最后一步 ReduceScatter 暴露。检查是否启用 `no_sync`/`set_requires_gradient_sync(False)`，对比 NCCL 日志与时间线。

## 参考资料

- [ZeRO](source:zero)：同行评议（SC 2020）；优化器状态、梯度、参数三级分片与显存/通信公式。
- [PyTorch FSDP](source:fsdp)：同行评议（VLDB 2023）；FSDP 工程实现与大规模经验。
- [FSDP2 教程](source:fsdp2-tutorial)：官方文档（2025）；`fully_shard`、DTensor 与 per-parameter sharding。
- [MegaScale](source:megascale)：同行评议（NSDI 2025）；万卡训练并行组合、通信与稳定性。
- [TorchTitan](source:torchtitan-2024)：预印本（2024）；FSDP2 与原生 4D 并行预训练。
- [FSDP communication](source:fsdp-comm-2026)：预印本（2026）；FSDP 在 Copy Engine、RDMA 与 NVSwitch 上的通信优化。

## 覆盖检查与边界

本单元覆盖 `sys.train.parallel.dp` 的全部要点：① DDP 每步梯度 AllReduce、通信量与参数量成正比及桶式反向重叠；② ZeRO/FSDP 对优化器状态、梯度、参数逐级分片与 $4+12/N$、$2+14/N$、$16/N$ 显存公式；③ ZeRO-3/FSDP 每步约 $3M$、ZeRO-2 约 $2M$ 的通信量，预取/重算的影响，以及 FSDP1/FSDP2/HSDP 的区别；④ 梯度累积对有效批大小、同步频率与单步延迟的影响。边界：DP 只管数据微批与模型状态分片；层内矩阵归 [TP](unit:sys.train.parallel.tp)，层间流水归 [PP](unit:sys.train.parallel.pp)，序列与上下文归 [SP / CP](unit:sys.train.parallel.sp-cp)，专家路由归 [EP](unit:sys.train.parallel.ep)。激活重算归 [显存管理与重计算](topic:sys.train.memory)，集合通信算法归 [集合通信与重叠](topic:sys.train.communication)，框架配置归 [训练框架](topic:sys.train.frameworks)。
