---
uid: sys.train.parallel.tp
kind: unit
title: "张量并行（TP）"
description: "从列并行与行并行的矩阵切分推导 Megatron-LM 的 MLP 与注意力头切分，计算每层前后向 AllReduce 字节数、GQA 约束与 TP 度扩展边界，并给出 8192 隐藏维的手算示例。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

数据并行能把数据分给多张卡，却解决不了“单层放不下”：隐藏维 $h=8192$、FFN 中间维 $32768$ 的 Transformer 层，仅 MLP 两个矩阵就有 $2\times8192\times32768\approx5.37\times10^8$ 个参数（BF16 约 1.07 GB），再加注意力投影、梯度和优化器状态，单卡很快被单层压垮。张量并行（Tensor Parallelism，TP）把**同一层的单个矩阵乘**按输出维或输入维切到 $t$ 张卡上，每卡只算一部分再在层内集合通信拼接结果。Megatron-LM 在 2019 年用这一思路切分 MLP 与注意力（[Megatron-LM](source:megatron-lm)，预印本，2019）。

本单元回答：**一次矩阵乘如何切、切完在哪里通信、一个 Transformer 层要几次 AllReduce、为什么 TP 度通常停在节点内 8 卡？** 现象上：把 TP 从 4 提到 8，单卡参数与激活减半，步时间只降到约 0.65 倍；TP 提到 16 跨两个节点，吞吐反而下降；GQA 模型上 TP=16 直接报错或需要复制 KV 头。解释这些要把列/行并行、每层通信字节、头数整除和 GEMM 效率放在同一张账本上算。

学完本单元，你应能：

1. 写出列并行与行并行线性层的输入输出形状与权重切分，证明“列并行接行并行”前向只需一次 AllReduce。
2. 说清 Megatron 如何按注意力头切 QKV 与输出投影、按隐藏维切 MLP，以及每层前向 2 次、反向 2 次 AllReduce 的来源。
3. 推导单层 AllReduce 每卡字节数，估算 TP 从 1 到 8 的通信量、权重显存与 GEMM 形状变化，解释收益饱和。
4. 判断 TP 度与查询头数、GQA 的 KV 头数、序列长度的整除约束，并说明序列并行（SP）如何改变通信原语与激活显存。
5. 诊断小批、跨机 TP、非均匀头数等配置的退化与报错，并给出替代方案。

## 先修与直觉

先修包括 [注意力机制](topic:core.arch.attention)（多头、GQA 与投影矩阵形状）、[集合通信与重叠](topic:sys.train.communication)（AllReduce 与环状算法）以及 [GPU 架构与性能模型](topic:sys.hw.gpu)（GEMM、算术强度与带宽）。若对 GQA 头结构不熟，回看 [KV 压缩路线](unit:core.arch.attention.variants)。

直觉上，矩阵乘 $Y=XW$ 可按两种方式分给 $t$ 个工人：把 $W$ 的**列**（输出维）切开，每人拿一段 $W_i$ 算 $Y_i=XW_i$，拼起来得到 $Y$，每人需要完整 $X$；或把 $W$ 的**行**（输入维）切开、同时把 $X$ 的输入维切开，每人算部分乘积 $Y_iW_i$，最后求和得到 $Y$，需要一次跨卡求和。先列切再行切，中间结果天然按隐藏维分片，两头各只需一次聚合。边界：TP 切的是**层内**计算与权重，不是层间与数据；每张卡仍参与同一批 token，不增大数据吞吐；通信位于每层内部，无法像梯度归约那样拖到最后隐藏，因此 TP 收益通常只在 NVLink/NVSwitch 高带宽域内成立。

## 定义、符号与假设

设隐藏维 $h$，FFN 中间维 $h_{\text{ff}}$（常见 $4h$；SwiGLU 为三矩阵），查询头数 $n_h$，KV 头数 $n_{\text{kv}}$，每头维度 $d_h$，$h=n_h d_h$；TP 度为 $t$；微批 $B$，序列长度 $S$。记单个 BF16 激活张量字节数为

$$
V_{\text{act}} = B\cdot S\cdot h\cdot 2\ \text{字节}.
$$

**假设**：权重与激活均为 BF16；忽略 LayerNorm、bias、embedding 与 LM head；AllReduce 用环状实现；通信量按每卡每步发送字节计；忽略内核启动、padding 与局部重叠。真实集群还要考虑 NVLink 域大小、NCCL 算法、GQA/MLA 的 KV 复制及与流水/数据并行的组合。

**定义（列并行线性层）**：$X\in\mathbb{R}^{m\times h}$（$m=B\cdot S$），$W\in\mathbb{R}^{h\times h'}$ 按列分成 $W_1,\dots,W_t\in\mathbb{R}^{h\times h'/t}$，第 $i$ 张卡算

$$
Y_i = X W_i \in \mathbb{R}^{m\times h'/t},
\qquad
Y = [Y_1,\dots,Y_t].
$$

前向无需通信；反向时 $X$ 在所有卡共享，各卡对 $X$ 的梯度贡献需 AllReduce 求和。

**定义（行并行线性层）**：输入按输入维切成 $X_i\in\mathbb{R}^{m\times h/t}$，权重按行切成 $W_i\in\mathbb{R}^{h/t\times h'}$，第 $i$ 张卡算部分乘积

$$
Z_i = X_i W_i,
\qquad
Z = \sum_{i=1}^{t} Z_i = XW.
$$

前向需一次 AllReduce 求和；每卡只需 $1/t$ 的权重与输入；反向时 $\partial L/\partial Z$ 共享，对 $X_i$ 的梯度本地算，对 $Z$ 的梯度同样涉及跨卡求和。

## 推导：列并行、行并行与一次 AllReduce

### 列并行接行并行只通信一次

考虑 MLP 两层：$H=\sigma(XW_1)$、$Y=HW_2$，其中 $W_1\in\mathbb{R}^{h\times h_{\text{ff}}}$、$W_2\in\mathbb{R}^{h_{\text{ff}}\times h}$。把 $W_1$ 按列切、$W_2$ 按行切：

$$
W_1=[W_{1,1},\dots,W_{1,t}],\quad
W_{1,i}\in\mathbb{R}^{h\times h_{\text{ff}}/t};
\qquad
W_2=\begin{bmatrix}W_{2,1}\\ \vdots\\ W_{2,t}\end{bmatrix},\quad
W_{2,i}\in\mathbb{R}^{h_{\text{ff}}/t\times h}.
$$

第 $i$ 张卡先算 $H_i=\sigma(XW_{1,i})\in\mathbb{R}^{m\times h_{\text{ff}}/t}$，再算 $Y_i=H_iW_{2,i}\in\mathbb{R}^{m\times h}$。由于 $\sigma$ 逐元素作用且 $H=[H_1,\dots,H_t]$，

$$
Y = HW_2 = \sum_{i=1}^{t} H_i W_{2,i} = \sum_{i=1}^{t} Y_i.
$$

因此只需对 $Y_i$ 做一次 AllReduce。关键：中间 $H_i$ 按隐藏维分片，不需要在第一次投影后聚合；只有第二次投影把输出还原成完整 $h$ 维才需要求和。若反过来先行后列，中间会产生需要 AllGather 的完整 $h_{\text{ff}}$ 维张量，通信更贵。

反向的两次 AllReduce 来源相同：行并行输出上的上游梯度 $\partial L/\partial Y$ 被所有卡共享，各卡用本地 $H_i$ 计算 $W_{2,i}$ 的梯度并算对输入的局部贡献

$$
g_{X,i} = \left(\frac{\partial L}{\partial Y}\right) W_{2,i}^\top
\frac{\partial H_i}{\partial (XW_{1,i})} W_{1,i}^\top,
$$

需跨卡求和得到完整 $\partial L/\partial X$；对列并行 $W_{1,i}$ 而言，$Y_i$ 的梯度只来自本地，但输入 $X$ 的梯度仍需求和，形成第二个反向 AllReduce。于是**每个“列并行+行并行”子块前向 1 次、反向 1 次 AllReduce**。

### 一个 Transformer 层的通信次数与字节

Megatron 层含两个子块：① **注意力**：QKV 投影按头列并行，每卡算 $n_h/t$ 个查询头与 $n_{\text{kv}}/t$ 个 KV 头，本地做这些头的注意力；输出投影 $W_O$ 按输入维行并行，前向一次 AllReduce 得到完整 $h$ 维输出；反向一次。② **MLP**：$W_1$ 列并行（$h\to h_{\text{ff}}$）、$W_2$ 行并行（$h_{\text{ff}}\to h$），前向一次 AllReduce；反向一次。因此每层**前向约 2 次 AllReduce**（注意力输出投影、MLP 输出投影），**反向再 2 次**，共 4 次。每次张量形状 $[B,S,h]$，BF16 数据量 $V_{\text{act}}$；环状 AllReduce 每卡发送

$$
C_{\text{one-AR}} = 2\frac{t-1}{t}V_{\text{act}},
$$

单层前向+反向总发送字节为

$$
C_{\text{layer}} = 4 \times 2\frac{t-1}{t}V_{\text{act}}
= 8\frac{t-1}{t}V_{\text{act}}
= 16\frac{t-1}{t}\cdot B\cdot S\cdot h\ \text{字节}.
$$

$\frac{t-1}{t}$ 随 $t$ 增大趋近 1，所以**通信字节不随 TP 度显著增加而饱和**；真正随 $t$ 增长的是每层环步数 $2(t-1)$ 与 GEMM 变小带来的效率损失。

### 权重显存与计算缩放

每层注意力权重参数（含 GQA）为

$$
P_{\text{attn}} = \underbrace{h\cdot h}_{W_Q}
+ \underbrace{2h\cdot n_{\text{kv}}d_h}_{W_K,W_V}
+ \underbrace{h\cdot h}_{W_O}
= 2h^2 + 2h\,n_{\text{kv}}d_h,
$$

MLP 为 $P_{\text{mlp}}=2h\,h_{\text{ff}}$（SwiGLU 按三矩阵折算）。每卡权重约

$$
P_{\text{layer,card}} = \frac{P_{\text{attn}}+P_{\text{mlp}}}{t},
\qquad
M_{\text{layer,card}} = 2\,P_{\text{layer,card}}\ \text{字节}.
$$

激活方面，QKV 输出、注意力输出、MLP 中间激活按隐藏维/头维分片，约为原大小的 $1/t$；但 LayerNorm、Dropout、残差流等逐 token 操作若不做序列并行，仍在每卡保留完整 $h$ 维激活。计算按每卡 $1/t$ 权重缩放，但每个 GEMM 的 $M=B\cdot S$ 不变、$N$ 或 $K$ 变成 $1/t$，算术强度下降；$t$ 增大到单卡 GEMM 很小时，Tensor Core 利用率、kernel 启动与内存延迟开始主导，这是“TP 收益饱和”的硬件原因。

## 机制、伪代码与复杂度

```text
输入: X[m × h], TP 组大小 t, rank r ∈ [0, t-1]
      W_QKV 按头切: W_Q[r], W_K[r], W_V[r] (各 1/t 头)
      W_O 按输入维切: W_O[r] (h/t × h)
      W_1 按列切: W_1[r] (h × h_ff/t); W_2 按行切: W_2[r] (h_ff/t × h)
1  Q_r ← X W_Q[r]; K_r ← X W_K[r]; V_r ← X W_V[r]     # 无通信
2  A_r ← Attention(Q_r, K_r, V_r, causal=True)        # 本地 n_h/t 个头
3  O_r ← A_r W_O[r]; O ← AllReduce(O_r)               # 前向第 1 次
4  H_r ← SiLU(X W_1_gate[r]) * (X W_1_up[r])          # 或 GeLU 单矩阵
5  Z_r ← H_r W_2[r]; Z ← AllReduce(Z_r)               # 前向第 2 次
6  Y ← 残差/归一化(O + Z)
7  反向按相反顺序: 每层对应再做 2 次 AllReduce
```

**复杂度**：每卡单层前向/反向计算量为总量 $1/t$，权重与分片激活空间 $O(1/t)$；层内通信 $O(BSh/\beta)$ 与 $O(t)$ 步延迟不可忽略。若使用序列并行，第 1 行前先对 $X$ 做序列维 AllGather、第 5 行后用 ReduceScatter 输出序列分片，字节同阶但激活显存下降（见 [序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp)）。

**GQA 与 MLA 的切分约束**：MHA 要求 $t\mid n_h$；GQA 同时要求 $t\mid n_h$ 且 $t\mid n_{\text{kv}}$。若 $n_h=64$、$n_{\text{kv}}=8$，则 $t$ 最大为 8；想把 $t$ 提到 16，只能复制 KV 头使每 rank 至少一个 KV 头（KV 显存与通信翻倍）、增大 $n_{\text{kv}}$，或改用 MLA 等潜在表示按维度切分。输出投影行并行还要求 $t\mid h$（通常自动满足）。

## 手算示例：8192 隐藏维、GQA 64/8 头的 TP=8

取 $h=8192$、$h_{\text{ff}}=32768$、$n_h=64$、$d_h=128$、$n_{\text{kv}}=8$、$B=1$、$S=4096$、$t=8$、BF16，假设 32 层。

**1. 每层参数與每卡权重**：$W_Q$ 与 $W_O$ 各 $8192\times8192=67{,}108{,}864$ 参数；$W_K,W_V$ 各 $8192\times1024=8{,}388{,}608$；$P_{\text{attn}}=150{,}994{,}944$。$P_{\text{mlp}}=2\times8192\times32768=536{,}870{,}912$。每层合计 $687{,}865{,}856\approx687.9$ M 参数（BF16 约 1.376 GB）；除以 8 得每卡每层约 86.0 M 参数、172.0 MB；32 层每卡约 5.50 GB 权重（梯度与优化器状态还需 DP/ZeRO 或分布式优化器分片，见 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp)）。

**2. 激活与每层 AllReduce**：$V_{\text{act}}=1\times4096\times8192\times2=67{,}108{,}864$ B $=67.1$ MB（64 MiB）。一次 AllReduce 每卡发送 $2\times7/8\times67.1=117.44$ MB；每层 4 次合计 469.76 MB；32 层前后向合计 $15.03$ GB/卡/步。

**3. 通信时间与计算时间**：每层每卡训练计算量约 $6\times85.98\times10^6\times4096=2.11$ TFLOP（忽略 $S^2$ 注意力项，$S=4096$ 时约占线性层 5%）。有效算力 300 TFLOPS 时约 7.0 ms/层；有效带宽 200 GB/s 时通信约 $469.8/200=2.35$ ms，比例约 1/3。若 MFU 使算力降到 150 TFLOPS，计算 14.1 ms，比例约 1/6；若 TP 跨节点、带宽 25 GB/s，通信 18.8 ms，反超计算。每次 AllReduce 有 $2(t-1)=14$ 个环步，单层 4 次共 56 步；每步延迟 5 µs 则每层额外约 0.28 ms。

**4. TP 度变化**

| TP 度 $t$ | 每卡每层权重（MB） | 每层前向+反向通信（MB） | 说明 |
| ---: | ---: | ---: | --- |
| 1 | 1375.7 | 0 | 无 TP，单卡放不下时不可行 |
| 2 | 687.9 | 268.4 | 通信约为 $t=8$ 的 57% |
| 4 | 343.9 | 402.6 | 权重减半，通信升到 86% |
| 8 | 172.0 | 469.8 | 权重为 1/8，通信饱和（相对 $t=8$） |

通信列按 $8\frac{t-1}{t}\times67.1$ MB 计算。从 $t=4$ 到 8，权重再减半但通信只增 17%，GEMM 的 $N,K$ 再减半；是否继续加 TP 取决于层计算能否维持 Tensor Core 效率。

## 对比与权衡：TP 度、序列并行与拓扑

| 维度 | TP | 序列并行 SP | DP / FSDP |
| --- | --- | --- | --- |
| 切分对象 | 层内权重与隐藏/头维 | LayerNorm/Dropout/残差的序列维 | 数据微批与模型状态 |
| 通信原语 | 层内 AllReduce（前向 2 次+反向 2 次） | AllGather/ReduceScatter 替代 AllReduce | 梯度 AllReduce、参数 AllGather/ReduceScatter |
| 频率 | 每层都通信，位于关键路径 | 与 TP 同位置，字节同阶 | 反向分桶或每层聚合，可尾端合并 |
| 收益 | 单卡权重、激活与单层时间下降 | 消除 TP 组内复制的逐 token 激活 | 数据吞吐、状态分摊 |
| 约束 | 头数整除、NVLink 域、GEMM 变小 | 依赖 TP 组，$S$ 可整除 | 网络带宽、同步频率 |

**为何 TP 通常限在节点内 8 卡？** ① 通信位于每层关键路径，跨机 IB 有效带宽比 NVLink 低数倍到十几倍；② 环步数 $2(t-1)$ 随 $t$ 线性增长，跨机延迟占比更高；③ 每卡 GEMM 缩小、Tensor Core 效率下降，而每 token 通信字节不变。即使 NVSwitch 能把 16 卡放进高速域，也要比较权重显存收益与效率/延迟损失；GQA（$n_{\text{kv}}=8$）还受头数整除约束。

**与 PP/DP 的组合**：大模型常见 3D 并行——节点内 TP=$t$，节点间 PP 按层切，剩余维度用 DP（配合 ZeRO-1/FSDP）分摊优化器状态并增数据吞吐。例：70B 模型在 64 卡上，TP=8、DP=8 且启用 ZeRO-1 级优化器分片，每卡参数+梯度约 $(70/8)\times4=35$ GB，优化器状态约 $12\times70/(8\times8)=16.4$ GB，合计约 51.4 GB，余下给激活；加 PP 还能降低每卡层数。组合取决于层数、序列长度与拓扑，不能只看参数量。

## 常见误区、反例与失效条件

1. **误区：TP 每层只需一次 AllReduce。** “列并行接行并行”子块只需一次前向 AllReduce，但一层有注意力输出投影与 MLP 输出投影两个子块，前向 2 次、反向 2 次，共 4 次；把两个子块合并或融合并不减少总字节。
2. **误区：TP 度越大吞吐越高、显存线性下降。** 权重确实约 $1/t$，但每层通信趋于饱和（$t=4\to8$ 只增 17%），GEMM 的 $N,K$ 减半导致效率下降，环步从 6 增到 14，跨 NVLink 域更会带宽骤降。反例：8 卡节点上 TP=8 改为 TP=4 加 2 路 DP，常比 TP=16 跨节点更快。
3. **误区：GQA 只需 Q 头数能被 TP 整除。** KV 头也要切：$t$ 必须同时整除 $n_h$ 与 $n_{\text{kv}}$。$n_h=64$、$n_{\text{kv}}=8$ 时 TP=16 需复制 KV 头或多副本，KV 显存与注意力通信增加；MQA（$n_{\text{kv}}=1$）只能 TP=1 或复制全部 KV。MLA 按潜在维度切分，约束不同。
4. **误区：TP 只影响通信，不影响效率。** TP 把大 GEMM 切小，$M=B\cdot S$ 不变但 $N$ 或 $K$ 变 $1/t$；$B\cdot S$ 小时每 rank GEMM 过小，内存加载与 kernel 启动占比上升，有效 TFLOPS 下降；每层环步延迟也不随 batch 分摊。
5. **误区：$W_O$ 也可按列切。** 若 $W_O$ 也按输出维列切，得到的是分片最终输出，需要额外 AllGather 才能进入残差相加；正确做法是行并行（切输入维），使中间保持分片、输出一次 AllReduce。
6. **误区：TP 与 SP 是同一个东西。** SP 用 AllGather/ReduceScatter 替代 AllReduce，总字节同阶，切的是 LayerNorm/Dropout/残差这些原在 TP 组内复制的激活的序列维；TP 切的是层内权重与隐藏/头维。

**失效条件**：$h$ 或头数不能被 $t$ 整除时需 padding 或复制权重；GQA/MQA/MLA 约束不满足时报错或性能骤降；跨机 TP 让层内延迟暴露；小 batch 下 GEMM 形状过小；SwiGLU 等 FFN 比例不同使每卡参数量偏离 $4h$ 口径；TP 与 FSDP2 组合时 DTensor placement 不一致会产生隐式重分布通信。

## 2024 年后的前沿与开放问题

- **奠基与 3D 分析**：Megatron-LM 给出列/行并行与每层两次 AllReduce 的原始设计（[Megatron-LM](source:megatron-lm)，预印本，2019）；Megatron-SC 系统分析 TP+PP+DP 的通信量、气泡与 MFU（[Megatron-SC](source:megatron-scale)，同行评议，SC 2021）。
- **工业规模与广义 TP**：Llama 3 技术报告给出大规模训练中 TP 与流水/上下文/数据并行组合的经验（[Llama 3](source:llama3-2024)，技术报告，2024）；2026 年预印本提出 Generalized Tensor Parallelism，讨论万亿参数、10+ EFLOP/s 下的 TP 组织（[Generalized TP](source:generalized-tp-2026)，预印本，2026）；4-bit TP 误差补偿探索带宽受限时的低精度通信（[Echo](source:echo-4bit-tp-2026)，预印本，2026）。这些结论仍待同行评议与独立复现。

开放问题：① GQA、MQA、MLA 与混合局部注意力下，TP 如何自动匹配头/潜在维并避免复制 KV 头？② NVLink 域扩大后 TP 最优度如何随模型、batch 与序列变化？③ 4-bit/FP8 TP 通信能否在保持收敛的同时突破带宽限制？④ TP 与 FSDP2/DTensor、PP、EP 如何自动选择 placement（见 [训练框架](topic:sys.train.frameworks)）？⑤ 小批与长序列下如何融合 TP AllReduce 与计算减少暴露延迟？

## 自测与面试追问

5 道自测题（非企业真题），从概念到设计递进：

**1. 概念：为什么“列并行接行并行”前向只需一次 AllReduce？** 列并行输出 $H_i=\sigma(XW_{1,i})$ 天然按隐藏维分片；行并行 $W_{2,i}$ 只需对应输入片段 $H_i$ 算局部 $Y_i$，中间无需聚合；最后对 $Y_i$ 求和一次即可。反过来先行后列会产生需 AllGather 的完整向量。

**2. 推导：一个 Transformer 层前向、反向各几次 AllReduce？每次多大？** 前向 2 次（注意力输出投影、MLP 输出投影），反向 2 次，共 4 次；每次形状 $[B,S,h]$、BF16 数据量 $2BSh$ 字节；每卡发送 $2(t-1)/t\times2BSh$，单层总计 $16\frac{t-1}{t}BSh$ 字节。

**3. 计算：$h=8192$、$t=8$、$B=1$、$S=4096$、BF16，每层每卡通信？32 层？** $V_{\text{act}}=67.1$ MB；单次 AllReduce 每卡发送 $2\times7/8\times67.1=117.4$ MB；每层 4 次 469.8 MB；32 层 15.03 GB。

**4. 约束：$n_h=64$、$n_{\text{kv}}=8$ 的 GQA 模型能否用 TP=16？如何处理？** 标准切分要求 $t\mid n_{\text{kv}}$，16 不整除 8，不能直接切 KV 头。可把 KV 头复制为每卡 1 个（显存/通信增加）、增大 $n_{\text{kv}}$ 到 16、改用 MLA 潜在维切分，或 TP 限 8、节点间用 PP/DP。

**5. 设计：70B 模型在 64 张 80 GB 卡上如何组合 TP、DP/FSDP 与 PP？** 总状态约 1.12 TB；节点内 TP=8、DP=8 且 ZeRO-1 级优化器分片时，每卡参数+梯度约 $(70/8)\times4=35$ GB，优化器状态约 $12\times70/(8\times8)=16.4$ GB，合计约 51.4 GB，留约 28 GB 给激活；若序列长、激活大则加 PP 或 FSDP/ZeRO-3。验证：测 TP AllReduce 暴露时间、每层 GEMM 有效 TFLOPS 与数据加载时间；跨机 TP=16 若带宽时间超过计算，应退回 TP=8 并用 PP/DP 扩展。

## 参考资料

- [Megatron-LM](source:megatron-lm)：预印本（2019）；张量并行奠基，列/行并行与注意力头、MLP 切分。
- [Megatron-SC](source:megatron-scale)：同行评议（SC 2021）；TP+PP+DP 组合、每层 AllReduce、气泡与 MFU。
- [NVIDIA Megatron-LM repository](source:megatron-lm-repo)：开源项目（2025）；张量并行、序列并行与配置实现。
- [Llama 3](source:llama3-2024)：技术报告（2024）；大规模训练并行组合与拓扑经验。
- [Generalized Tensor Parallelism](source:generalized-tp-2026)：预印本（2026）；万亿参数规模下的 TP 组织。
- [Echo: 4-Bit Tensor-Parallel Communication](source:echo-4bit-tp-2026)：预印本（2026）；低精度 TP 通信与误差补偿。

## 覆盖检查与边界

本单元覆盖 `sys.train.parallel.tp` 的全部要点：① 列并行切输出维、行并行切输入维，组合后中间只需一次 AllReduce；② 注意力按头切 QKV 与输出投影、MLP 按隐藏维切分；③ 每层前向约 2 次、反向约 2 次 AllReduce，配合 SP 改为 AllGather/ReduceScatter（字节同阶、激活下降），以及 MHA/GQA/MLA 的 TP 整除约束；④ TP 度增大降低单卡参数与激活但受归约开销、GEMM 效率与拓扑饱和限制。边界：TP 只管层内矩阵与头切分；相邻维度分别见 [数据/状态分片](unit:sys.train.parallel.dp)、[按层流水](unit:sys.train.parallel.pp)、[序列与上下文](unit:sys.train.parallel.sp-cp) 和 [专家并行](unit:sys.train.parallel.ep)。集合通信算法归 [集合通信与重叠](topic:sys.train.communication)，框架配置归 [训练框架](topic:sys.train.frameworks)，GQA/MLA 结构原理归 [KV 压缩路线](unit:core.arch.attention.variants)。
