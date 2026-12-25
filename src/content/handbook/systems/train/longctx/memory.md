---
uid: sys.train.longctx.memory
kind: unit
title: 长序列激活、重计算与显存
description: 估算长序列训练中注意力中间量、线性激活与 CP 分片后的每卡显存，比较 FlashAttention 分块、逐层与根号 L 检查点、选择性重计算、offload 的显存与重算权衡，并给出 CP+PP 容量规划手算。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

长上下文训练最先撞上的往往不是参数，而是**激活**。以 $S=131072$、$h=8192$、64 头 GQA、BF16 为例，一个完整的 $[B,S,h]$ 激活张量就是 2.15 GB；一层注意力如果物化每个头 $s\times S$ 的分数与 softmax，单卡要几十到上百 GB。把序列切到 8 卡 CP 后，线性区激活约按 $1/c$ 下降，但每卡仍要放本地查询对应的线性激活、KV 分片、在途 KV 块与通信缓冲；同时重计算会多出一步前向的 FLOPs，offload 受 PCIe 带宽约束，CP 与 PP 组合后微批数与流水线气泡又互相牵制。

本单元回答的问题是：**给定模型、序列长度、GPU 显存、TP/CP/PP 配置，峰值显存由哪些项构成，哪些技术能把哪一项压下去，代价是什么，最多能放多长的序列？** 与基础激活记账不同，这里聚焦长上下文特有的三件事：注意力 $O(sS)$ 中间量在 CP 下反而更危险（本地查询要看到全局 K）、CP 分片与 all-gather/在途缓冲的核算、以及用显存公式反推最大序列长度与微批。

先修中 [激活显存与逐层检查点](unit:sys.train.memory.activation) 已给出单卡标准 Transformer 的 $34sbh+5as^2b$ 记账与逐层检查点定义；本单元在其上推导 CP/FA 变体、$\sqrt{L}$ 分段、CP+PP 耦合与容量规划。本单元不重复参数/优化器状态分片（见 [并行策略](topic:sys.train.parallel)）、不展开 FlashAttention 内核实现（见 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)）、也不讲 EP 与推理 KV 管理。

学完本单元，你应能：

1. 解释注意力 $O(sS)$ 中间量为何不能物化，FlashAttention 的在线 softmax 如何把 HBM 驻留降到线性。
2. 写出逐层检查点、$\sqrt{L}$ 分段检查点与选择性重计算的显存公式与重算代价，判断何时 $\sqrt{L}$ 才真正省显存。
3. 核算 CP 后每卡 KV 分片、在途块、all-gather/Ulysses 缓冲，以及是否保存各层 KV 的差别。
4. 推导 CP+PP 下 GPipe 与 1F1B 的激活峰值与气泡公式，解释微批、阶段数、重计算如何耦合。
5. 用显存公式反推给定显存下的最大序列长度、微批与 CP/TP 度，并完成 128K 手算。

## 先修与直觉

先修包括 [激活显存与逐层检查点](unit:sys.train.memory.activation)（$34sbh+5as^2b$ 与 16 字节/参数状态）、[流水线并行（PP）](unit:sys.train.parallel.pp)（$(P-1)/(m+P-1)$ 气泡与 1F1B 激活）、[序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp)（SP 切分与 CP 度约束）、[上下文并行实现与选择](unit:sys.train.longctx.cp)（Ring/Ulysses 的 KV 布局与通信）。如果你对“反向需要保存哪些前向张量”不熟，回看 [神经网络与反向传播](topic:fnd.dl.training)。

直觉图像是“拍摄现场的存储”：前向每个算子是一个镜头，反向要重放就需当时的现场。线性层（GEMM、MLP、归一化）每个 token 的现场量固定，所以随 $s$ 线性；注意力要记录“每个查询与全书每个键的互动”，若不剪辑，现场量随 $s\times S$ 平方增长。FlashAttention 相当于不保存整本互动记录，只在片内一片一片重放（在线 softmax），需要时重算——把 HBM 的现场量从平方降到线性，代价是反向多做注意力 FLOPs。检查点相当于只保留每场戏开拍的场景照（层输入），重放该场时临时重搭；$\sqrt{L}$ 分段是“先保存段边界，重放某段时再重建段内现场”，用更大的瞬时工作集换更少的持久保存。CP 则是把“书”分给 $c$ 个人：每人只记自己查询的现场，但都要查看全书的键值，所以 KV 只在需要时临时拿到（Ring 的在途块）或复制出来（all-gather）。

边界：直觉里的“现场量固定”对 GQA/MLA、SwiGLU、FP8 激活、自定义融合算子并不成立；FlashAttention 只消除落 HBM 的平方项，不消除线性项；检查点不是“免费省显存”，它把峰值的一部分从持久变成瞬时、把 FLOPs 加约 1/3；CP 分片依赖 SP 对线性区的同步切分，否则线性激活仍在 TP rank 上复制。

## 定义、符号与假设

设层数 $L$，序列总长 $S$，CP 度 $c$，每卡查询长度 $s=S/c$，微批样本数 $b$，TP 度 $t$，隐藏维 $h$，查询头数 $a$（本文 $a=n_h$），KV 头数 $n_{\text{kv}}$，头维 $d_h$，流水线阶段数 $P$，每 stage 层数 $L/P$，每 stage 在途微批数 $m$。BF16 激活按 2 字节/元素；$34sbh$ 与 $5as^2b$ 口径来自 [激活显存与逐层检查点](unit:sys.train.memory.activation)，其常数已含 2 字节。记

$$
A_{\text{layer}}=s b h\left(34+5\frac{as}{h}\right)\ \text{bytes}
$$

为未启用 FlashAttention、物化注意力中间量时一层（含所有头）的激活字节；记 $x=2sbh/t$ 字节为启用 TP+SP 后**一个**层输入张量的字节数（也是逐层检查点每层保存的输入量）。

**FlashAttention 下的线性区公式**：在 TP+SP（沿序列切 $t$ 份）且注意力使用分块内核时，$5as^2b$ 的分数项被片上工作集替代、不再作为持久激活落 HBM，每层每卡（TP rank）的激活近似为

$$
A_{\text{lin}}=\frac{34sbh}{t}\ \text{bytes},
$$

其中 $s$ 是**每卡**查询长度（启用 CP 时为 $S/c$）。后文统一用 $A_{\text{lin}}$ 表示这一线性口径；它不是“激活不再随 $s$ 增长”，而是从 $s^2$ 项变为 $s$ 项。若再启用 CP，则把 $s$ 换成 $S/c$；即每卡层激活为 $34(S/c)bh/t$ 字节。这里假设 CP 组复用 SP 机制，线性层与逐 token 激活沿 CP 组也按序列切分；若没有 SP/CP 的线性区切分，线性区激活不会按 $c$ 下降。

**KV 字节**：一层完整 KV 为 $KV_{\text{total}}=4bS n_{\text{kv}}d_h$ 字节；CP 后每卡本地 KV 分片为 $KV_{\text{shard}}=4b(S/c)n_{\text{kv}}d_h$ 字节。若保存各层 K/V 供反向且不重算，则驻留量乘以 $L$；若用激活检查点重算各层前向，KV 只在单层瞬时出现。

**假设**：标准因果自注意力；GQA 用 $n_{\text{kv}}$ 独立标注；忽略 dropout 掩码、位置编码、MoE 路由缓冲与 EP 通信；TP 与 CP 正交；不考虑 FP8 激活；GPU 以 80 GB HBM 为例；分配器碎片与通信工作区单列一项，不能忽略（见 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)）。

| 符号 | 含义 | 单位/口径 |
| --- | --- | --- |
| $s,S,c$ | 每卡查询长度、全局序列、CP 度 | $s=S/c$；若 padding 以对齐后长度计 |
| $L,t,P$ | 层数、TP 度、流水线阶段数 | $P$ 与 PP 气泡公式一致 |
| $A_{\text{lin}}$ | 一层线性区激活（TP+SP+CP 后，FlashAttention） | 字节，$34sbh/t$ |
| $x$ | 一个层输入张量 | 字节，$2sbh/t$ |
| $KV_{\text{shard}}$ | 每卡每层 KV 分片 | 字节，$4bsn_{\text{kv}}d_h$ |
| $m$ | 每 stage 在途微批数 | GPipe 与 1F1B 口径不同 |

## 推导：从注意力中间量到 CP+PP 的峰值

### 为什么注意力中间量不能物化，FlashAttention 如何降到线性

在 CP+TP 下，每卡有 $a/t$ 个头、本地 $s=S/c$ 个查询，但要看到全局 $S$ 个键。若按标准实现物化每头的 softmax 输出、dropout 掩码与对 $V$ 加权前的张量，共约 5 字节/元素（2.5 个 BF16 张量），则每卡每层需要

$$
A_{\text{naive}}=\frac{5a}{t}\cdot s\cdot S\cdot b\ \text{bytes}
=\frac{5a}{t}\cdot\frac{S}{c}\cdot S\cdot b
=\frac{5aS^2b}{ct}.
$$

取 $S=131072$、$a=64$、$t=8$、$c=8$、$b=1$：$A_{\text{naive}}=5\times8\times16384\times131072=85.9$ GB/**一层**。若不用 CP（$c=1$），则是 687.2 GB/层；不用 TP 则再乘 8。这还未计入 $QK^\top$ 分数、softmax 临时与梯度，结论很直接：**无论通信多快，物化注意力中间量都放不进 80 GB**。即使放得下，HBM 读写 $O(sS)$ 字节也会让注意力变成带宽受限，Tensor Core 大量空转。

FlashAttention 的解决办法是**分块 + 在线 softmax**。把查询分块 $Q_i$（$b_q\times d_h$）、键值分块 $K_j,V_j$（$b_k\times d_h$）搬入 SRAM，对每个 $(i,j)$ 在片上计算 $S_{ij}=Q_iK_j^\top/\sqrt{d_h}$，并用运行统计量 $(m_i,l_i,O_i)$ 增量更新：

$$
m_i^{\text{new}}=\max(m_i,\ \operatorname{rowmax}(S_{ij})),
\qquad
l_i^{\text{new}}=e^{m_i-m_i^{\text{new}}}l_i+\sum_j e^{S_{ij}-m_i^{\text{new}}},
$$

$$
O_i^{\text{new}}=\frac{e^{m_i-m_i^{\text{new}}}O_i+e^{S_{ij}-m_i^{\text{new}}}V_j}{l_i^{\text{new}}}.
$$

softmax 的归一化常数因分块而改变，用 $m,l$ 重新缩放即可保持**精确**（不是近似）。这样 HBM 中不再出现 $s\times S$ 矩阵，只保留 $Q$、$K$、$V$、输出 $O$、log-sum-exp（LSE）等线性张量。每卡每层的持久注意力状态量级为

$$
A_{\text{FA}}=O\!\left(s b\left(\frac{h}{t}+\frac{a}{t}\right)+s b\,n_{\text{kv}}d_h\right)\ \text{bytes}
$$

（输出与 QKV 的 $h/t$ 项，LSE 的 $a/t$ 项，加上本地 KV）。片上工作集是 $O(b_q b_k)$：例如 $b_q=b_k=128$、FP32 分数 tile 为 $128\times128\times4=64$ KiB，$Q$ 的 BF16 tile 为 32 KiB；这与序列长度无关，属于 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) 的内核内容。代价是反向要按同样分块**重算** $S_{ij}=Q_iK_j^\top$ 与 softmax，额外增加注意力 FLOPs，但换来的是显存与 HBM 流量的数量级下降。

### 逐层、根号 L 与选择性重计算的显存—重算权衡

**逐层检查点**保存每一层的输入（$x=2sbh/t$ 字节/层），不保存层内中间激活；反向时逐层重算本层前向再反传。于是持久部分与瞬时部分分别为

$$
M_{\text{persist}}=L\cdot x=\frac{2Lsbh}{t},
\qquad
M_{\text{transient}}=1\cdot A_{\text{lin}}=\frac{34sbh}{t},
$$

峰值约 $M_{\text{persist}}+M_{\text{transient}}$。与不检查点的 $L A_{\text{lin}}$ 相比，持久部分从 $O(L\cdot 34sbh/t)$ 降到 $O(L\cdot 2sbh/t)$，但**仍是 $O(L)$**。重算代价：每步多算一遍层内前向；若反向约为前向 2 倍，则每步从 $3F$ 变为 $4F$，FLOPs 相对增加 $1/3\approx33\%$（$F$ 为一次前向）。

**$\sqrt{L}$ 分段检查点**：把 $L$ 层分成若干段，每段 $k$ 层，只保存段边界输入 $(L/k)\cdot x$；反向重算某段时，在内存中重建该段 $k$ 层的层内激活，瞬时约 $k A_{\text{lin}}$。于是

$$
M(k)=\frac{L}{k}x+kA_{\text{lin}}
=x\left(\frac{L}{k}+17k\right),
\qquad
k^*=\sqrt{\frac{L x}{A_{\text{lin}}}}=\sqrt{\frac{L}{17}},
$$

其中用了 $A_{\text{lin}}=34sbh/t=17x$（$x=2sbh/t$）。最小值为 $2\sqrt{LxA_{\text{lin}}}=2\sqrt{17L}\,x$。这个式子说明 $\sqrt{L}$ 方案相对逐层检查点（$k=1$，$M=(L+17)x$）的收益依赖 $L$：

| 层数 $L$ | 逐层 $M/x=(L+17)$ | 最优 $k^*=\sqrt{L/17}$ | 分段最小 $M/x$ | 相对节省 |
| ---: | ---: | ---: | ---: | ---: |
| 32 | 49.0 | 1.37 | 46.6 | 4.8% |
| 256 | 273 | 3.88 | 131.9 | 51.7% |
| 1000 | 1017 | 7.67 | 260.8 | 74.4% |

（表中 $x=2sbh/t$ 字节；$k$ 需取整数并对齐层边界。）对常见的 32 层模型，$\sqrt{L}$ 只省约 5%，因为模型还不够深；对上千层的超大模型或极端显存预算才值得，且段内重算仍需要一次额外前向（递归 checkpoint 时重算次数还可能增加，取决于递归深度）。

**选择性重计算**：不重算全部层内激活，而是**保存便宜/必须的线性区、重算昂贵的注意力内部**。Korthikanti 等人分析 GPT-3 配置时指出，注意力内部的 $QK^\top$、softmax 与对 $V$ 加权三组中间量可占每层激活约 70%；只重算这部分，就能去掉 $5as^2b$ 而保留 $34sbh$，且重算量远小于整层重算（[选择性重计算](source:selective-activation-recompute)，同行评议，MLSys 2023）。但在**长上下文 + FlashAttention** 下，这个结论要改写：$5as^2b$ 已被分块注意力基本消除，线性区 $34sbh$ 才是主项；此时“选择性”的对象变成线性区内部（MLP 激活、归一化输入、门控张量），或者直接做逐层检查点。生产系统也常按算子选择：例如对 RMSNorm 与 MLA 上投影重算、对 SwiGLU 输入按低精度缓存（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024），这些是算子级取舍，需要逐个核对是否与 FA 的分块重算重叠。

**Offload**：把持久激活（尤其检查点输入）放到 CPU 内存或 NVMe，计算前再取回。显存收益是 $O(Lx)$ 的持久部分，代价是 PCIe/NVMe 传输；能否隐藏取决于每层计算时间是否大于搬运时间。以 128K 示例的一条 $x=33.55$ MB 的层输入、32 层共 1.074 GB 为例，PCIe Gen4 x16 有效约 25–32 GB/s 时单向前向搬运约 34–43 ms（全 32 层），远小于整步计算（数百毫秒到数秒），若能与计算/通信重叠则可行；但 CPU 侧内存与带宽、页锁定、NUMA 与故障恢复都会影响，细节见 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)。offload 不减少反向时的瞬时重算工作集，也不替代 CP 对序列维的分摊。

### CP 后的 KV、激活与缓冲核算

CP 的作用是把每卡查询长度从 $S$ 降到 $s=S/c$，因此：

- 线性区激活 $A_{\text{lin}}=34sbh/t$ 按 $1/c$ 下降（依赖 SP 对线性区也沿 CP 组切分）。
- KV 本地分片 $KV_{\text{shard}}=4bsn_{\text{kv}}d_h$ 按 $1/c$ 下降。Ring 的在途块需要 1–2 份 $KV_{\text{shard}}$ 的缓冲；all-gather KV 要在注意力期间持有完整 $KV_{\text{total}}$；Ulysses 在 all-to-all 后持有完整 $S$、本地 $n_{\text{kv}}/c$ 个头，其 KV 驻留也是 $KV_{\text{shard}}$ 量级，但需要 QKV 转置的临时缓冲（约 $2bs(n_h+2n_{\text{kv}})d_h$ 字节，若一次转置全部）。
- **是否保存各层 KV** 是常被漏算的一项：若反向不重算 K/V，则每层 KV 都要留存。Ring 保存的是分片，$L\cdot KV_{\text{shard}}$；all-gather 若按每层完整 KV 保存，则是 $L\cdot KV_{\text{total}}$。以 128K、32 层、GQA 8 头为例：Ring 约 $32\times67.1=2.15$ GB，all-gather 约 $32\times536.9=17.2$ GB——后者足以把原本能跑的训练直接推过 80 GB 线。是否保存与是否用检查点重算必须一起定。

### CP+PP 的微批、激活峰值与气泡耦合

流水线并行按层切 stage，每 stage 只含 $L/P$ 层；但为填满流水线，需要在途微批。设每微批每卡激活峰值为 $A_{\text{micro}}$：

- GPipe 类调度需保留 $m$ 个在途微批，激活峰值约 $m A_{\text{micro}}$；气泡比例 $(P-1)/(m+P-1)$。
- 1F1B 类调度把在途微批数压到约 $P$，激活峰值约 $P A_{\text{micro}}$（不随 $m$ 增大），但要有 $m\ge P$ 才能填满；气泡仍由 $m$ 决定。

CP 通过降低 $A_{\text{micro}}$（$A_{\text{lin}}$ 与 KV 都按 $1/c$ 下降）使同样的显存能容纳更多在途微批或更多 stage；反过来，PP 增加了必须同时存活的微批倍数 $P$ 或 $m$。因此 CP 度、PP stage 数、微批数与重计算构成一个四向耦合：单看任一维的“最优”都没有意义。

## 算法流程与复杂度

```text
输入: L 层网络, 微批 x0, 检查点粒度 k (每 k 层一个持久检查点), 是否 FA/选择性重算
输出: 参数梯度; 峰值显存与重算量估计
1  # 前向：每 k 层保存一次边界输入 x (2sbh/t 字节)
2  for l = 1..L:
3      若 (l-1) mod k == 0: save(x)
4      y ← 层前向: 注意力用 FA 分块计算, 不保存 s×S 矩阵
5      若不做逐层重算: save(层内激活 A_lin)
6      x ← y
7  # 反向：按段重算
8  for 段 = 最后一段..第一段:
9      从段边界输入重放该段 k 层的层内激活（瞬时 k·A_lin）
10     逐层反传, 累加参数梯度, 释放段内激活
11 return 参数梯度
```

**复杂度**：不重算时每步 FLOPs $\approx 3F$、激活 $L A_{\text{lin}}$；逐层检查点时每步 $\approx 4F$、激活 $Lx+A_{\text{lin}}$；每 $k$ 层一段时每步仍约 $4F$（每层多一遍前向）、激活 $(L/k)x+A_{\text{lin}}\cdot k$（反向当前段 k 层）。注意这里的 FLOPs 只算“第二遍前向”的额外量，真实 wall-clock 还受重算后的 kernel 效率、通信重叠与显存带宽影响；例如重算可能把部分步骤从计算受限变成显存受限。

## 手算示例：128K 序列的显存账本与容量反推

配置：$S=131072$、$c=8$、$s=16384$、$b=1$、$L=32$、$h=8192$、$a=64$、$n_{\text{kv}}=8$、$d_h=128$、TP=8（$t=8$）、SP 开启、BF16、FlashAttention。

**1. 物化注意力的代价（对照）**

$$
A_{\text{naive}}=\frac{5aS^2}{ct}
=\frac{5\times64\times131072^2}{8\times8}
=85.9\ \text{GB/层}.
$$

（若不用 CP，$c=1$，则为 687.2 GB/层。）这验证了必须使用分块注意力。

**2. 线性区激活与逐层检查点**

$$
A_{\text{lin}}=\frac{34sbh}{t}
=\frac{34\times16384\times8192}{8}
=570.4\ \text{MB/层},
$$

32 层不检查点约 $32\times570.4=18.25$ GB。逐层检查点每层输入

$$
x=\frac{2sbh}{t}=\frac{2\times16384\times8192}{8}=33.55\ \text{MB},
$$

32 层持久 $32\times33.55=1.074$ GB，反向重算单层瞬时 570.4 MB，峰值约 $1.074+0.570=1.644$ GB（未计 KV、通信缓冲与碎片）。若用 $\sqrt{L}$ 分段，$L=32$ 时最优 $k^*=\sqrt{32/17}=1.37$，$M/x=46.6$ 对 $49.0$，仅省约 4.8%，不值得增加实现复杂度。

**3. KV 与 CP 缓冲**

每层每卡 KV 分片

$$
KV_{\text{shard}}=\frac{4bSn_{\text{kv}}d_h}{c}
=\frac{4\times131072\times8\times128}{8}=67.1\ \text{MB}.
$$

Ring 在途 1–2 块需 67.1–134.2 MB 缓冲；all-gather KV 驻留完整 $KV_{\text{total}}=536.9$ MB；Ulysses 的 KV 为 67.1 MB 加转置临时缓冲（本地 QKV 约 335.5 MB，分块可降）。若反向保存各层 KV：Ring 为 $32\times67.1=2.15$ GB，all-gather 完整保存为 $32\times536.9=17.2$ GB。

**4. CP+PP 耦合：4 个 stage、每 stage 8 层、可用激活预算 12 GB**

单个微批每卡激活（每 stage 8 层）：

- 不检查点：$8\times570.4=4.563$ GB。1F1B 峰值 $P A_{\text{micro}}=4\times4.563=18.25$ GB，**超过** 12 GB，无法填满 $P=4$；GPipe 最多 $m=2$，气泡 $(4-1)/(2+4-1)=60\%$。
- 逐层检查点：$8\times33.55+570.4=0.839$ GB。1F1B 峰值 $4\times0.839=3.36$ GB，可填满；GPipe 最多 $m=12/0.839\approx14$，气泡 $3/17=17.6\%$。

结论：重计算多付约 33% FLOPs，却把可用的在途微批从 2 提到 14、气泡从 60% 压到 17.6%，同时让 $P=4$ 的流水线放得下——这就是“显存约束迫使重计算/CP 组合”的定量含义。

**5. 用显存公式反推最大序列长度**

设 80 GB GPU 上有 36 GB 可用于激活（例：约 20B 模型、16 字节/参数状态共 320 GB，FSDP 在 DP=8 上分片为 40 GB，另留 4 GB 工作区；总卡数 DP8×TP8×CP8=512）。

不检查点时 $A_{\text{act}}=L\cdot 34\cdot (S/c)bh/t$：

$$
S_{\max}=\frac{M_{\text{act}}\,c\,t}{L\cdot34\cdot b\cdot h}
=\frac{36\times10^9\times8\times8}{32\times34\times8192}
\approx 258{,}500\ \text{tokens}\approx 252\text{K（向下取整对齐 c）}.
$$

加逐层检查点并计入 KV 分片：

$$
A_{\text{act}}\approx\left[(2L+34)\frac{bh}{ct}+4b\frac{n_{\text{kv}}d_h}{c}\right]S
=\left(98\times128+512\right)S
=13{,}056\,S\ \text{bytes},
$$

$$
S_{\max}\approx\frac{36\times10^9}{13{,}056}\approx2.76\times10^6\ \text{tokens}.
$$

也就是说，单从激活与 KV 分片看，逐层检查点把这段显存能承受的序列从约 256K 推到约 2.76M；但实际还会先撞上注意力计算时间（$O(S^2)$）、CP 通信、Ring 步数、位置外推与数据课程，因此 2.76M 只是**容量上界**，不是可训练配置。反过来，若给定目标 $S=128\text{K}$ 与 $M_{\text{act}}$，可求所需 $c t\ge L\cdot34\cdot b h S/M_{\text{act}}$；这就是容量规划的逆问题。

## 方案对比与权衡

下表以 128K 示例的单卡（TP=8、CP=8）为单位，列出各方案主要压低的项与代价；“峰值”只含激活、KV 分片与在途缓冲，不含参数/优化器状态、通信工作区与碎片。

| 方案 | 每卡持久激活 | 瞬时/在途峰值 | 额外代价 | 适用条件 |
| --- | --- | --- | --- | --- |
| 无重计算、无 FA | $O(L\cdot5aS^2/(ct))$，不可行 | 85.9 GB/层 | HBM 带宽爆炸 | 仅作对照 |
| FlashAttention，不检查点 | $L A_{\text{lin}}=18.25$ GB | KV 67.1 MB 加在途块 | 反向重算注意力（内核内） | 显存富余、序列不太长 |
| FA + 逐层检查点 | $Lx=1.074$ GB | 单层 570.4 MB | 每步 +约 33% FLOPs | 长上下文默认起点 |
| FA + $\sqrt{L}$ 分段 | $\sqrt{17L}\,x$（优化后） | $k^*A_{\text{lin}}$ | 同量级重算；实现更复杂 | 层数上千或极端显存约束 |
| FA + 选择性重计算 | 保存 34sbh 区、重算注意力核 | 由所选算子决定 | 按算子重算 | FA 之前/自定义结构；与 FA 部分重叠 |
| FA + 逐层检查点 + offload | 持久可外移到 CPU | 瞬时仍在 GPU | PCIe/NVMe 传输与 CPU 带宽 | 显存极紧、计算可覆盖搬运 |
| CP 度提高（$c$ 增大） | $L\cdot34(S/c)bh/t$ 下降 | $KV_{\text{shard}}$ 下降 | 通信/延迟/小块 kernel | 显存或计算需分摊到更多卡 |
| all-gather KV 替代 Ring | 同 CP 激活 | 完整 KV 536.9 MB（每层） | 保存各层 KV 时 17.2 GB | 中短序列、显存富余 |

**怎么选**：先确认是否使用 FlashAttention（消除平方项）；若显存仍不够，按缺口优先加 CP（同时降激活与 KV，但付通信），再加逐层检查点（付 33% 计算，降常数到 $2/34$）；$\sqrt{L}$ 只在层数很高时考虑；offload 用于持久部分而非瞬时工作集；选择性重算要按实际算子结构重新记账，不能照搬 GPT-3 的 70% 结论。CP 与 PP 同时存在时，用“每微批每 stage 激活 × 在途倍数”核算，而不是把 $L$ 层全部乘在一起。

## 常见误区、反例与失效条件

1. **误区：用了 FlashAttention，激活就不再随序列长度增长。** FA 只消除落 HBM 的 $O(sS)$ 分数矩阵；线性区 $34sbh/t$ 仍随 $s$ 线性增长。本例如不检查点，32 层线性激活 18.25 GB，序列再加倍就是 36.5 GB，仍需检查点、CP 或更小微批。
2. **误区：逐层检查点把激活从 $O(L)$ 降到 $O(\sqrt{L})$。** 逐层检查点保存每层输入 $Lx$，仍是 $O(L)$；$O(\sqrt{L})$ 来自把层分段并只存段边界，需付段内 $kA_{\text{lin}}$ 的瞬时工作集。32 层时最优分段只省约 5%，把“检查点”与“子线性显存”混为一谈会错误估计容量。
3. **反例：在长上下文 + FA 下照搬“注意力占 70% 激活，选择重算注意力即可”。** 该结论基于物化 $5as^2b$ 的 GPT-3 配置；FA 已把这一项从持久激活中去掉，线性区成为主项。若此时仍只“选择性重算注意力”，省下的显存接近零，却增加重算与实现复杂度。
4. **误区：CP 后 KV 显存与激活都自然按 $1/c$ 降，不需要额外核算。** CP 只降每卡查询长度；若 all-gather KV 且反向保存各层 KV，每卡每层仍是完整 $KV_{\text{total}}$（示例 17.2 GB/32 层）；Ulysses 还有 QKV 转置临时缓冲；线性区按 $1/c$ 降的前提是 SP 对线性区也按 CP 组切分。
5. **误区：重计算一定只增加 33% 时间，且总是划算。** 33% 是 FLOPs 口径；实际 wall-clock 取决于 kernel 效率、重算是否与通信重叠、是否从计算受限变成带宽受限，以及装入更大微批/更少气泡后的收益。示例中检查点通过把气泡从 60% 降到 17.6%，净收益远超 33% 的算力代价；但在小模型、短序列或 $P=1$ 时，检查点可能纯亏。
6. **误区：把流水线 stage 的层数乘以 $P$ 才是激活。** 流水线每 stage 只有 $L/P$ 层，但要用 $P$（1F1B）或 $m$（GPipe）个在途微批去填；峰值是“每微批每 stage 激活 × 在途微批数”，不是 $L\times A_{\text{layer}}$ 与 $P$ 的简单叠加。CP 降低每微批激活，从而改变这个乘积的可达范围。
7. **失效条件**：忽略 dropout 掩码、FP32 softmax 临时、RNG 状态、LSE 与通信工作区会低估峰值；GQA/MLA/SwiGLU/FP8 改变常数；TP 不整除头数或 $c$ 不整除 $S$ 时公式的整除假设被破坏；保存各层 KV 而未计入；分配器碎片让“公式刚好放下”实际 OOM；CP+PP 的组映射跨 stage 导致额外激活复制。

## 2024 年后的研究前沿与开放问题

长上下文显存管理在 2024 年以后主要沿“内核内重算 + 并行组合 + 算子级选择”三条线推进。Korthikanti 等人的选择性重计算给出序列并行下 $34sbh$ 与 $5as^2b$ 的拆分与选择性重算方案（[选择性重计算](source:selective-activation-recompute)，同行评议，MLSys 2023），仍是容量记账的基准。Llama 3 技术报告在长上下文阶段使用 CP 分摊超长序列的显存瓶颈，并讨论流水线第一 stage 因嵌入与预热微批导致的内存不均，说明峰值还受阶段分配与调度影响（[Llama 3](source:llama3-2024)，技术报告/预印本，2024）。FlashAttention-3 面向 Hopper 展示了异步 WGMMA/TMA 与低精度（FP8）的分块注意力设计（[FlashAttention-3](source:flashattention-3)，预印本，2024），其片上工作集、LSE 存储与重算策略直接影响长序列下的激活与吞吐。工业报告则把重计算做成算子级选择：例如在 MLA 模型上对 RMSNorm 与上投影重算、按低精度缓存部分激活，而不是整层统一 checkpoint（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024）。

开放问题：① 在 GQA/MLA/SwiGLU/MoE 路由缓冲/FP8 激活下，统一且可复现的激活记账标准仍缺位，社区报告常给出不同常数；② CP、PP、重计算与 offload 联合时，如何解析建模“每卡峰值”与气泡的帕累托边界，目前多靠实测与调参；③ 能否由编译器/运行时在给定显存预算下自动决定保存/重算/外移哪些张量（类似选择性重计算的自动化），并保证与通信重叠；④ 百万 token 序列下，KV 分片、在途缓冲与 CP 通信缓冲的峰值如何随块大小与调度变化；⑤ 低精度激活（FP8/FP4）对显存的真实收益与对收敛/重算误差的影响仍缺少跨模型统计。

## 自测与面试追问

以下 5 题按概念、推导、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：为什么在 CP 下注意力中间量比单卡更“危险”，FlashAttention 解决了什么、没解决什么？** CP 把每卡查询降到 $s=S/c$，但每卡仍要与全局 $S$ 个键交互；若物化每头 $s\times S$ 的 softmax 矩阵，每卡每层约 $5aS^2/(ct)$ 字节（示例 85.9 GB），且 HBM 流量按平方增长。FlashAttention 用分块与在线 softmax 把分数矩阵留在片上、HBM 只存线性张量，消除 $O(sS)$ 持久中间量并保持精确；它不消除线性区 $34sbh/t$，也不把 $O(S^2)$ 的总计算变成线性。

**2. 推导：逐层检查点、$\sqrt{L}$ 分段与选择性重计算的显存公式分别是什么？** 逐层检查点：持久 $Lx$、瞬时 $A_{\text{lin}}$，其中 $x=2sbh/t$、$A_{\text{lin}}=34sbh/t$，峰值为 $(L+17)x$（若用 FA 线性口径）。$\sqrt{L}$ 分段：每 $k$ 层一段，持久 $(L/k)x$、瞬时 $kA_{\text{lin}}$，$M=x(L/k+17k)$，最优点 $k^*=\sqrt{L/17}$，最小 $2\sqrt{17L}\,x$。选择性重计算：保存 $34sbh$ 线性区、只重算 $5as^2b$ 注意力核心；在 FA 下后者已被内核重算，需改为在 $34sbh$ 内按算子选择。

**3. 计算：$S=131072$、$c=8$、$t=8$、$L=32$、$h=8192$、$a=64$、$n_{\text{kv}}=8$、$d_h=128$、BF16、$b=1$，求物化注意力每层字节、线性激活每层与 32 层、逐层检查点峰值。** 物化：$5\times64\times131072^2/(8\times8)=85.9$ GB/层。线性：$34\times16384\times8192/8=570.4$ MB/层，32 层 18.25 GB。检查点：$x=2\times16384\times8192/8=33.55$ MB/层，持久 1.074 GB，反向单层瞬时 570.4 MB，峰值约 1.644 GB（未计 KV/缓冲/碎片）。

**4. 诊断：一条 128K、32 层、CP=8、TP=8 的训练配置用 all-gather KV 且不用检查点，实测 OOM，但公式算激活只有 18.25 GB，80 GB 卡为何不够？** 漏算了：① 保存各层完整 KV：$32\times536.9$ MB=17.2 GB（若反向保存）；② 每层线性激活在 TP rank 上的其他常量项与 QKV/MLP 瞬时；③ 通信工作区、all-gather 缓冲与分配器碎片；④ 模型状态与优化器状态（16N 字节再除以分片度）；⑤ 若未用 SP 对线性区切分，线性激活还可能在 TP 组内复制。排查顺序：先看 `memory_allocated` 峰值与检查点配置，再确认是否保存各层 KV、是否启用 SP、碎片与工作区大小。

**5. 设计：给定 80 GB GPU、20B 模型并在 DP=8 上分片状态、TP=8、CP=8、目标 128K，显存是否够？若要 1M 怎么办？** 状态约 40 GB、工作区 4 GB，剩 36 GB。不检查点时容量约 256K，128K 可放下但余量小；加逐层检查点后激活容量上界约 2.76M。若目标 1M，优先用逐层检查点 + CP=8 并核算 KV/在途缓冲（仍可能撞上 $O(S^2)$ 计算与通信、位置外推与长序列数据），再考虑增大 CP、分段流水或 offload 持久部分；最后用 profiler 与真实分配器峰值验证，而不是只按公式拍板。

## 参考资料

- [Korthikanti et al., 2022](source:selective-activation-recompute)：同行评议（MLSys 2023）；$34sbh+5as^2b$ 激活拆分、序列并行与选择性重计算。
- [Chen et al., 2016](source:sublinear-memory)：预印本；$\sqrt{L}$ 分段/子线性显存检查点，与逐层检查点区分。
- [Dao et al., 2022](source:flash-2022)：同行评议（NeurIPS 2022）；IO 感知精确注意力与分数矩阵不落 HBM。
- [FlashAttention-3](source:flashattention-3)：预印本（2024）；Hopper 异步指令、低精度与分块注意力设计。
- [The Llama 3 Herd of Models](source:llama3-2024)：技术报告（预印本，2024）；长上下文 CP、流水线内存不均与大规模训练。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)：技术报告（预印本，2024）；MLA 降低训练激活、按算子重算与低精度缓存。

## 覆盖检查与边界

本单元覆盖 `sys.train.longctx.memory` 的全部要点：① 注意力 $O(sS)$ 中间量为何不能物化（85.9 GB/层手算）与 FlashAttention 如何用分块/在线 softmax 把 HBM 驻留降到线性（给出公式与 LSE/输出线性项）；② 逐层检查点、$\sqrt{L}$ 分段（$k^*$ 与三档层数对比）与选择性重计算的显存—重算权衡（33% 与 FA 下结论改写）；③ CP 后每卡 KV 分片、在途块、all-gather/Ulysses 缓冲与各层 KV 保存的核算（67.1 MB、536.9 MB、17.2 GB 对 2.15 GB）；④ CP+PP 的微批、激活峰值与气泡耦合（1F1B $P A_{\text{micro}}$ 对 GPipe $m A_{\text{micro}}$，气泡 60% 对 17.6%）；⑤ 用显存公式反推最大序列长度、微批与并行度（不检查点约 256K，检查点容量上界约 2.76M），并给出 offload 的位置。

**边界**：参数、梯度与优化器状态的分片与通信量归 [并行策略](topic:sys.train.parallel) 与 [数据并行与 FSDP](unit:sys.train.parallel.dp)；单卡激活记账、逐层检查点的基本定义与标准 $34sbh+5as^2b$ 推导归 [激活显存与逐层检查点](unit:sys.train.memory.activation)，本单元只重述 $x$ 与 $A_{\text{lin}}$ 记号并做 CP/FA 变体；重计算的一般框架与内存分配器/碎片归 [显存管理与重计算](topic:sys.train.memory) 与 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)；CPU/NVMe 搬运机制归 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)；FlashAttention 内核的 tile、流水与数值细节归 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)；CP 实现选择与通信公式归 [上下文并行实现与选择](unit:sys.train.longctx.cp)；长序列数据课程归 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)；每 token 成本与 MFU 核算归 [长上下文吞吐与成本核算](unit:sys.train.longctx.throughput)；推理 KV 缓存与分页归 [KV 缓存与自回归解码](topic:sys.inf.kv)，本单元只讨论训练激活。
