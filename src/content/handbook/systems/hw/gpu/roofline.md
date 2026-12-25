---
uid: sys.hw.gpu.roofline
kind: unit
title: "Roofline 与算术强度"
description: "把算子性能上界写成 min(峰值算力, 带宽乘算术强度)，推导拐点并手算 decode、prefill 与 GEMM 的瓶颈归属，同时说明 Roofline 作为上界模型忽略的真实开销。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个模型，prefill 阶段 GPU 算力可以跑到 60% 以上，decode 阶段却常常只有 5%；同一个 4096 阶矩阵乘，tile 调好能跑到 70% 峰值，tile 调差只剩一半。为什么“算力都是同一块芯片”的这类问题，答案不能用“利用率低”糊弄过去？[Roofline 模型](source:roofline-2009) 给出了一张极简的图：横轴是**算术强度**（每字节 HBM 流量对应的浮点运算数），纵轴是可达性能；一条水平线是**算力屋顶**，一条斜线是**带宽屋顶**，两条线的交点叫**拐点（ridge point）**。算子在拐点左侧被带宽卡住，在右侧被算力卡住。

Roofline 的价值不是预测到百分比，而是**在写内核之前判断瓶颈在哪一侧**：一个算子在给定硬件上的数据复用不足，就应先做融合、分块、量化或减少字节搬运；若它已经高于拐点，优化应转向 Tensor Core 利用率、指令流水与占用率。它也是解释 FlashAttention、KV cache 量化、权重量化为什么有效的共同语言。

学完本单元，你应能：

1. 写出算术强度 $I = \text{FLOPs}/\text{Bytes}$、Roofline 上界 $P \le \min(P_{\text{peak}}, B_{\text{peak}} I)$ 与拐点 $I^* = P_{\text{peak}}/B_{\text{peak}}$，并推导其成立条件。
2. 计算 A100、H100、H200 在不同精度下的拐点，理解为什么跨精度比较必须注明口径。
3. 推导 GEMM 在 batch 维上的算术强度近似 $I \approx M/b$，说明 decode 为何受带宽限制。
4. 手算一个 8B 模型在给定 batch 与上下文长度下的 decode 时间下界，以及 prefill attention 在“物化分数矩阵”与“融合”两种写法下的流量差。
5. 指出 Roofline 只是上界，列出它忽略的 occupancy、指令发射、同步、通信与波次量化等开销，避免把模型当预言。

## 先修与直觉

先修是 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 的分块与带宽、[SM 与线程执行模型](unit:sys.hw.gpu.sm) 的 occupancy、[Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 的峰值口径；KV 结构见 [KV Cache 与自回归解码](topic:sys.inf.kv)，注意力算法见 [注意力机制](topic:core.arch.attention)。

直觉上，Roofline 是给算子算“**每搬一箱货做多少功**”的账：HBM 是货运通道，算力是加工机器。若机器每秒算 989 万亿次、通道每秒搬 3.35 万亿字节，要喂饱机器每字节至少要做 $989/3.35 \approx 295$ 次运算。把 $I$ 与 $I^*$ 比较，就知道该先加宽通道还是升级机器。

直觉的边界：Roofline 假设“货能同时到齐、机器能满负荷”，而现实中还要考虑：访存请求是否合并、warp 是否有足够 ILP、softmax 等非矩阵指令是否挤占发射、同步与 epilogue、多卡通信、以及小 batch 时的 kernel 启动开销。它给的是**不可逾越的上界**，不是实测值。

## 定义、符号与模型假设

**定义（算术强度）。** 设算子的浮点运算数为 $\text{FLOPs}$，从 HBM 读写的数据量为 $\text{Bytes}$，则

$$
I = \frac{\text{FLOPs}}{\text{Bytes}}\quad [\text{FLOP/Byte}].
$$

Bytes 必须说明是哪一级存储的流量（通常取 HBM；若分析 L2 或共享内存，拐点不同）。FLOPs 的口径也要说明：一次 FMA 计 2 FLOP，注意力是否含投影、是否因果减半，都会影响 $I$。

**定义（Roofline 上界与拐点）。** 给定硬件峰值算力 $P_{\text{peak}}$（FLOP/s，必须注明精度与稠密/稀疏口径）与峰值带宽 $B_{\text{peak}}$（Byte/s），算子的稳态性能上界为

$$
P(I) \le \min\!\left(P_{\text{peak}},\; B_{\text{peak}} \cdot I\right),
\qquad
I^* = \frac{P_{\text{peak}}}{B_{\text{peak}}}.
$$

$I^*$ 称为拐点或 ridge point，单位是 FLOP/Byte。当 $I < I^*$ 时 $P \le B_{\text{peak}} I$，称**带宽受限（memory-bound）**；当 $I > I^*$ 时 $P \le P_{\text{peak}}$，称**算力受限（compute-bound）**；$I \approx I^*$ 处两者共同约束。

**成立条件与假设。** ① 计算与访存可充分重叠，时间下界取两者较大值而非和；② $P_{\text{peak}}$ 与 $B_{\text{peak}}$ 是可达值而非仅标称值（常用实测或标称的 70%–90%）；③ 按同一稳态阶段统计，不计启动与收尾；④ 只按选定存储级计数，忽略 L2 额外复用；⑤ 硬件不降频。任一假设被破坏，实际性能只会低于上界。

**表 1：不同 GPU 与精度的拐点（按厂商标称稠密算力与显存带宽计算）。** 算力数据为数据手册口径，带宽见表头；$I^* = P/B$，单位 FLOP/Byte。

| GPU | 精度（稠密） | $P_{\text{peak}}$ | $B_{\text{peak}}$ | 拐点 $I^*$ |
| --- | --- | ---: | ---: | ---: |
| A100 80GB SXM | FP16/BF16 | 312 TFLOPS | 2.039 TB/s | 153 |
| H100 SXM | FP16/BF16 | 989 TFLOPS | 3.35 TB/s | 295 |
| H100 SXM | FP8 | 1,979 TFLOPS | 3.35 TB/s | 591 |
| H200 | FP16/BF16 | 989 TFLOPS | 4.8 TB/s | 206 |

表 1 说明两件事：第一，**拐点随精度变化**，FP8 拐点是 FP16 的 2 倍（算力翻倍而带宽不变）；第二，**H200 的 FP16 拐点从 295 降到 206**（带宽 3.35→4.8 TB/s），H200 对带宽受限 decode 更有价值。B200 拐点按其各精度算力与 [Blackwell 架构页](source:blackwell-blog) 口径自行计算。

## 从时间下界到 Roofline 的推导

设一次算子执行需要 $\text{FLOPs}$ 次浮点运算、搬运 $\text{Bytes}$ 字节；硬件在完全重叠的理想情况下，计算耗时 $t_{\text{comp}} = \text{FLOPs}/P_{\text{peak}}$，访存耗时 $t_{\text{mem}} = \text{Bytes}/B_{\text{peak}}$。任何实现的时间都不小于二者较大值：

$$
t \ge \max\!\left(\frac{\text{FLOPs}}{P_{\text{peak}}},\; \frac{\text{Bytes}}{B_{\text{peak}}}\right).
$$

两边取倒数并用 $I = \text{FLOPs}/\text{Bytes}$ 化简，定义可达性能 $P_{\text{ach}} = \text{FLOPs}/t$：

$$
P_{\text{ach}} \le \frac{\text{FLOPs}}{\max(\text{FLOPs}/P_{\text{peak}},\ \text{Bytes}/B_{\text{peak}})}
= \min\!\left(P_{\text{peak}},\; B_{\text{peak}} \frac{\text{FLOPs}}{\text{Bytes}}\right)
= \min(P_{\text{peak}},\; B_{\text{peak}} I).
$$

在 log-log 坐标系中，$B_{\text{peak}} I$ 是一条斜率为 1 的直线，$P_{\text{peak}}$ 是水平线，二者取小即得 Roofline。拐点由两线相交解出：

$$
B_{\text{peak}} I^* = P_{\text{peak}} \;\Rightarrow\; I^* = \frac{P_{\text{peak}}}{B_{\text{peak}}}.
$$

**单位核对：** $P_{\text{peak}}$ 用 FLOP/s、$B_{\text{peak}}$ 用 Byte/s，相除得 FLOP/Byte；用 TFLOPS 与 TB/s 数值相同（$10^{12}$ 相消）。若把带宽误写成 Gb/s 或把 $b=2$ 漏乘，拐点会差 8 倍或 2 倍。

**一个常用推论（可达上界）。** 已知 $I$ 与实测可达算力 $P_{\text{ach}}$，可算离上界的比例（MFU 的简化版本）：

$$
\eta = \frac{P_{\text{ach}}}{\min(P_{\text{peak}},\ B_{\text{peak}} I)}.
$$

$I < I^*$ 时 $\eta$ 是带宽利用率，$I > I^*$ 时才是算力利用率；高带宽利用率与高 MFU 不是同一个指标。

## 算子算术强度的推导

### GEMM、batch 维与 decode 的算术强度

对 $C_{M \times N} = A_{M \times K} B_{K \times N}$，$\text{FLOPs} = 2 M N K$，最小字节（$A$、$B$ 各读一次、$C$ 写一次）为 $\text{Bytes} = b(MK + KN + MN)$，于是

$$
I = \frac{2MNK}{b(MK + KN + MN)}.
$$

当 $M$ 很小、$K$、$N$ 很大（decode 或矩阵—向量乘）时，$MN \ll KN$、$MK \ll KN$，分母近似为 $bKN$，得

$$
I \approx \frac{2MNK}{bKN} = \frac{2M}{b}.
$$

对 BF16（$b = 2$），$I \approx M$：**算术强度约等于一次前向里权重被复用的 token 数**。batch 1 时 $I \approx 1$ FLOP/Byte，距 H100 FP16 拐点 295 差约 295 倍；batch 需约 295 个 token 才可能转为算力受限（尚未计 KV）。这条推导直接给出了 batch 与拐点的关系。

### 注意力与 KV cache 的流量

对单层、$H$ 个查询头、头维 $d$、序列长度 $n$ 的非因果注意力，$QK^\top$ 与 $AV$ 共需

$$
\text{FLOPs}_{\text{attn}} = 4\,n^2 d H
$$

（忽略 $1/\sqrt{d}$、softmax 与掩码等逐元素操作）；有 $L$ 层则乘 $L$。标准实现把 $n \times n$ 分数矩阵写入 HBM 再读回，流量为

$$
\text{Bytes}_{\text{mat}} \approx 2 \times n^2 \times H \times L \times b_{\text{score}} + 4\,n d H L\,b,
$$

第一项是分数矩阵的写与读（系数 2），第二项是 $Q,K,V,O$ 各一次；融合内核（如 FlashAttention 的分块与在线 softmax）不物化 $n \times n$ 矩阵，只保留 $O(nd)$ 级中间状态，流量降为 $O(ndHL)$ 量级，代价是重读 $K/V$ 与重计算 softmax。因此**物化实现**与**融合实现**可能分居拐点两侧：前者 $I$ 随 $n$ 增大而下降，后者 $I$ 随 $n$ 增大而上升。这是 [FlashAttention-3](source:flashattention-3) 等 IO 感知内核的出发点。

### 每 token 的 decode 流量

decode 第 $t$ 步要为 batch 中每条序列读一遍权重，并读该序列历史 $n$ 个 token 的 KV cache。设模型参数量 $P$、权重字节 $b_w$、层数 $L$、KV 头数 $H_{\text{kv}}$、头维 $d$、KV 字节 $b_{\text{kv}}$，则 batch $B$、上下文 $n$ 时每步字节约为

$$
\text{Bytes}_{\text{decode}} \approx B\,n \cdot 2 L H_{\text{kv}} d\,b_{\text{kv}} + P\,b_w.
$$

当 $B n \cdot 2L H_{\text{kv}} d b_{\text{kv}} \gtrsim P b_w$ 时，KV 读取超过权重读取，长上下文与高并发下尤其明显；这也是 KV 量化、GQA、分页与分层 offload 的收益来源（系统实现见 [KV Cache 与自回归解码](topic:sys.inf.kv)）。

## 算法伪代码与复杂度

下面的伪代码把“给一个算子与硬件，判断瓶颈并给出上界”的过程写成可执行流程；它对每个算子只需做常数次算术。

```text
输入: 算子 O 的 (FLOPs, Bytes_HBM, 精度)；硬件 (P_peak, B_peak)
输出: 算术强度 I、拐点 I*、瓶颈类别、时间下界 t_min
1  I    ← FLOPs / Bytes_HBM
2  I*   ← P_peak / B_peak
3  t_c  ← FLOPs / P_peak
4  t_m  ← Bytes_HBM / B_peak
5  t_min ← max(t_c, t_m)
6  if I < I*: bottleneck ← "memory-bound"
7  elif I > I*: bottleneck ← "compute-bound"
8  else: bottleneck ← "balanced"
9  return I, I*, bottleneck, t_min
复杂度: 每个算子 O(1)；对网络逐层求和 O(层数)；
        难点不在计算，而在准确统计 FLOPs 与 HBM 字节（需考虑融合、重读、激活与 KV）。
```

使用该流程时要为每层单独计算：同一网络里 FFN 多半算力受限，decode 的注意力与 GEMV 多半带宽受限，softmax/LayerNorm 受限于 CUDA Core 与访存；把整网 FLOPs 除以总字节会掩盖这种差异。

## 手算示例

### 手算 1：8B 模型 decode 的带宽下界

取一个接近 Llama-3-8B 的配置：$P = 8.03 \times 10^9$ 参数，BF16 权重 $16.06$ GB；$L = 32$ 层、$H_{\text{q}} = 32$ 个查询头、$H_{\text{kv}} = 8$ 个 KV 头（GQA）、$d = 128$、KV 用 BF16、上下文 $n = 4{,}096$，在 H100 SXM（3.35 TB/s、989 TFLOPS FP16 稠密）上运行。

每 token 每层 KV 字节 $= 2 \times 8 \times 128 \times 2 = 4{,}096$ B，32 层合计 $131{,}072$ B $= 128$ KiB/token；单序列 4,096 token 的 KV 为 $0.5$ GiB $= 0.537$ GB。三种情况：

- **batch 1、不带 KV：** $\text{Bytes} = 16.06$ GB，$t_{\text{mem}} = 4.79$ ms；$\text{FLOPs} = 2P = 16.06$ GFLOP，$t_{\text{comp}} = 0.016$ ms；$I = 1$ FLOP/Byte，带宽受限。
- **batch 1、4K 上下文：** $\text{Bytes} = 16.60$ GB，$t_{\text{mem}} = 4.96$ ms；注意力 FLOPs 约 2.15 GFLOP，总 FLOPs 约 18.2 GFLOP，$I = 1.1$ FLOP/Byte。
- **batch 32、4K 上下文：** KV $= 17.18$ GB，总 $\text{Bytes} = 33.24$ GB，$t_{\text{mem}} = 9.92$ ms；总 FLOPs $= 513.9 + 68.7 = 582.6$ GFLOP，$t_{\text{comp}} = 0.589$ ms；$I = 17.5$ FLOP/Byte，远低于 295，MFU 上限仅 $0.589/9.92 \approx 5.9\%$。

三种情形说明：decode 即使 batch 到 32、上下文 4K 仍由 HBM 带宽决定；KV cache 在 batch 32 时已略大于权重。提升吞吐方向是减少字节（KV/权重量化、GQA、offload）或提高 batch，而不是继续堆 Tensor Core。

### 手算 2：prefill attention 的物化与融合

取 $n = 4{,}096$、$H = 32$、$d = 128$、$L = 32$、BF16，非因果。总注意力 FLOPs：

$$
4 \times 4096^2 \times 128 \times 32 \times 32 = 8.80 \times 10^{12}\ \text{FLOP}.
$$

- **物化分数矩阵：** 每层每头写、读各一份 $n^2$ 个 BF16 元素，流量 $2 \times 4096^2 \times 2 \times 32 \times 32 = 68.7$ GB，加上 $Q,K,V,O$ 的 $4 \times 4096 \times 128 \times 32 \times 32 \times 2 = 4.29$ GB，共 73.0 GB；$t_{\text{mem}} = 73.0/3350 = 21.8$ ms，$t_{\text{comp}} = 8.80/989 = 8.90$ ms；$I = 120$ FLOP/Byte，**带宽受限**。
- **融合（理想流量）：** 只读 $Q,K,V$ 一次、写 $O$ 一次，约 4.29 GB；$t_{\text{mem}} = 1.28$ ms，$t_{\text{comp}} = 8.90$ ms；$I = 2{,}050$ FLOP/Byte，**算力受限**。

实际 FlashAttention 在内层循环会重读 $K/V$ 块（倍数取决于查询块数 $n/B_r$ 与分块策略），还可能重算 softmax 与 rescaling；真实流量高于 4.29 GB、低于 73 GB，但量级仍是 $O(nd)$ 而非 $O(n^2)$。这解释了 FlashAttention 节省的是 HBM 流量而非 FLOPs。因果掩码把有效 FLOPs 约减半，但流量阶数不变。

## 对比与权衡

| 瓶颈类型 | Roofline 判据 | 优化优先级 | 常见手段 | 注意 |
| --- | --- | --- | --- | --- |
| 带宽受限 | $I < I^*$ | 减少 HBM 字节 | 算子融合、分块复用、KV/权重量化、GQA/MLA、offload | 量化影响精度；融合增加寄存器压力 |
| 算力受限 | $I > I^*$ | 提高 Tensor Core/CUDA Core 利用率 | 匹配 MMA 形状与 layout、异步流水、Tensor Core、稀疏 | 稀疏需模式匹配；低精度需数值验证 |
| 容量/延迟受限 | 显存不够或小 kernel | 降低显存或启动开销 | 重计算、并行切分、offload、CUDA Graph、persistent kernel | 重计算增加 FLOPs；Roofline 假设稳态 |

Roofline 与 MFU 的分工：本单元讲“模型与瓶颈分类”；如何定义、测量和归因 MFU、如何用 Nsight 获取实测带宽与利用率，属于 [性能剖析、基准与能耗](topic:sys.hw.measure) 与其中的 [Roofline 与 MFU 分析](unit:sys.hw.measure.roofline)。不要把模型的 $P(I)$ 上界当作实测值。

## 常见误区、反例与失效边界

1. **误区：把标称 TFLOPS 当作有效算力，或把 $P(I)$ 当作预测。** Roofline 是上界；真实内核还要乘上 occupancy、指令发射、访存合并、同步与波次量化的折扣。A100 上大 GEMM 能到 80% 以上，注意力常到 50%–70%，decode 的 GEMV 通常只有个位数 MFU——这些差距都能从 Roofline 的假设被破坏来解释，而不是模型“算错了”。
2. **误区：算术强度可以脱离口径随便算。** $I$ 的分子分母必须一致：FLOPs 是否把 FMA 算 2、是否含投影与 softmax；Bytes 是 HBM 还是 L2、是否含 KV、是否含激活与中间结果、是否计入重读。把权重字节当成全部流量会高估 decode 的 $I$；把 $n^2$ 分数矩阵漏掉会低估物化注意力的流量。
3. **误区：拐点处两侧可以随意切换，或不同精度可以横比。** 同一硬件 FP8 的 $I^*$ 是 FP16 的 2 倍，因为算力翻倍而带宽不变；拿 FP8 的拐点去判断 FP16 内核，会误以为“已经算力受限”。同理，稀疏峰值对应的拐点是稠密的 2 倍，但前提是权重真的满足稀疏模式。
**失效条件：** 计算与访存不能重叠（串行依赖、同步屏障）时 $t$ 应取二者之和而非最大值；L2 命中使实际 HBM 字节低于模型（模型偏保守）；多卡通信可能超过本地计算；小 kernel 启动开销可能占总时间一半以上；功耗封顶时 $P_{\text{peak}}$ 需按实际频率修正。

## 2024 年后的前沿与开放问题

Roofline 的原始论文 [Williams, Waterman, Patterson（2009）](source:roofline-2009) 是同行评议经典（Communications of the ACM）；基本公式至今未变，变化在于**硬件代际与工作负载**。Gholami 等的 [AI and Memory Wall](source:ai-memory-wall)（2024，同行评议，IEEE Micro）用多年 GPU 数据说明算力增速持续快于带宽，越来越多算子落在带宽屋顶之下。Shah 等的 [FlashAttention-3](source:flashattention-3)（2024，预印本，arXiv:2407.08608）在 Hopper 上用 TMA、异步 WGMMA 与 FP8 把注意力从物化带宽受限推向算力受限。Luo 等的 [Hopper 微基准](source:hopper-bench-2024)（2024，预印本）实测 H100 可达带宽与 Tensor Core 吞吐，可校核标称峰值。综述 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本 SoK）把 Roofline 与算术强度用于长上下文 KV cache 分析，指出 decode 的 KV 流量已成为新的带宽瓶颈。

开放问题：① MoE、长上下文、多模态与推理式解码的 FLOPs 与字节口径如何统一？② 低精度（FP8/FP4）与块缩放如何定义“等价精度下的 Roofline”？③ 多卡与 scale-up 下通信屋顶如何与存储屋顶画在同一张图上？④ Roofline 能否作为自动调优的代价模型？⑤ 功耗封顶后能否扩展到“每焦耳性能上界”？这些问题在 [训练系统](branch:sys.train)、[推理系统](branch:sys.inf) 与 [性能剖析、基准与能耗](topic:sys.hw.measure) 中展开。

## 自测与面试追问

以下 3 题按概念、计算与诊断递进，并非企业真题。

**1. 概念：Roofline 的拐点是什么？为什么同一 GPU 上 FP8 的拐点比 FP16 高？** 拐点 $I^* = P_{\text{peak}}/B_{\text{peak}}$ 是算力屋顶与带宽屋顶的交点；$I < I^*$ 时受带宽限制。FP8 峰值约为 FP16 的 2 倍而 HBM 带宽不变，所以拐点翻倍（H100 上 591 对 295）；这也意味着 FP8 内核若数据复用不足，会更容易落在带宽受限侧。

**2. 计算：H100 上 BF16 GEMM 的 $M = 64$，$K = N = 4096$，忽略 KV 与投影，算术强度约多少？处于哪一侧？** 由 $I \approx 2M/b$（$b = 2$）得 $I \approx M = 64$ FLOP/Byte；H100 BF16 拐点约 295，故 $64 < 295$，受带宽限制。更精确地按 $2MNK/[b(MK+KN+MN)]$ 计算：分子 $2 \times 64 \times 4096^2$，分母含 $MN = 262{,}144$、$MK = 262{,}144$、$KN = 16{,}777{,}216$，分母中 $KN$ 占 97%，$I \approx 64$ 仍成立。

**3. 计算：权重 16 GB、KV 每序列 0.5 GB、batch 16、带宽 3.35 TB/s，decode 一步的时间下界？** batch 16：$0.5 \times 16 + 16 = 24$ GB，$t = 7.16$ ms；batch 1：$16.5$ GB，$t = 4.93$ ms。batch 增大 16 倍而时间只增 45%，说明权重读取被更多序列分摊；但 KV 线性增长，batch 16 时已占 1/3 流量。

## 参考资料

- [Roofline: An Insightful Visual Performance Model for Multicore Architectures](source:roofline-2009)：同行评议（Communications of the ACM，2009）；Roofline 原始论文。
- [AI and Memory Wall](source:ai-memory-wall)：同行评议（IEEE Micro，2024）；算力—带宽差距与内存墙分析。
- [FlashAttention-3](source:flashattention-3)：预印本（arXiv:2407.08608，2024）；IO 感知注意力与 Hopper 异步内核。
- [Hopper 微基准论文](source:hopper-bench-2024)：预印本（arXiv:2402.13499，2024）；H100 达峰吞吐与存储层次实测。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（SoK，arXiv:2609.30854，2026）；长上下文 KV 的算术强度与 Roofline 分析。

## 覆盖检查与边界

本单元覆盖 `sys.hw.gpu.roofline` 的 4 个要点：① 算术强度 $I = \text{FLOPs}/\text{Bytes}$ 与拐点 $I^* = P_{\text{peak}}/B_{\text{peak}}$（定义、推导、拐点表）；② 低于拐点受带宽限制、高于拐点受算力限制（时间下界推导）；③ decode 每 token 读权重与 KV、算术强度低（$I \approx 2M/b$、KV 流量公式与 8B 手算）；④ Roofline 是上界，还需考虑 occupancy、指令发射、同步与通信。

边界划分：存储层次、bank 冲突与分块流量在 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；Tensor Core 形状与精度在 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)；SM 调度与 occupancy 在 [SM 与线程执行模型](unit:sys.hw.gpu.sm)；TMA/WGMMA/tcgen05 异步机制在 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)。Roofline 的测量、MFU 定义与归因属于 [性能剖析、基准与能耗](topic:sys.hw.measure) 与 [Roofline 与 MFU 分析](unit:sys.hw.measure.roofline)。
