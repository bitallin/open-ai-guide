---
uid: sys.hw.kernels.flash
kind: unit
title: FlashAttention 与 IO-aware 分块
description: 从在线 softmax 的精确分块合并、反向重计算到 FA-2/FA-3/FA-4 的流水与低精度协同，推导注意力为何以及如何从 HBM 流量而不是 FLOPs 上获得数量级收益。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

设序列长度 $n=4096$、头维度 $d=64$、FP16 精度。一个头的注意力分数矩阵有 $n^2=16{,}777{,}216$ 个元素，占 $32$ MiB；32 个头就是 1 GiB，仅仅为了存下 $S=QK^\top$ 与 softmax 中间结果，还没算反向传播保存的 $P$ 与梯度。如果序列扩到 8192，单头分数矩阵就变成 128 MiB，32 头达到 4 GiB。与此同时，注意力的矩阵乘 FLOPs 只有 $4n^2d$，在 300 TFLOP/s 级 GPU 上并不算大。这说明标准注意力的主要瓶颈往往不是算力，而是**把 $n\times n$ 矩阵反复写回 HBM 再读回**。

FlashAttention 的核心回答是：不把 $S$ 与 $P$ 物化到 HBM，而是分块把 $Q$、$K$、$V$ 搬进片上 SRAM，用“在线 softmax”维护行最大值与归一化分母，分块累加输出；反向传播不保存注意力矩阵，而是按块重算。它没有改变注意力的数学定义，也没有减少前向 FLOPs，却把显存从 $O(n^2)$ 降到 $O(n)$，并显著减少了 HBM 访问。学完本单元，你应能：

1. 写出标准注意力与 FlashAttention 的 HBM 流量公式，并推导两者的算术强度差异。
2. 证明在线 softmax 的分块更新等价于精确 softmax，说明运行最大值与缩放因子的作用。
3. 解释反向传播为什么可以只保存 $O$ 与 log-sum-exp 统计量、按块重算 $S$ 与 $P$，并估算额外计算代价。
4. 区分 FA-1、FA-2、FA-3、FA-4 各自针对的硬件与工作划分改进，正确引用其性能数字的配置与口径。
5. 识别“FlashAttention 减少了 FLOPs”“在线 softmax 是近似”“显存 $O(n)$ 就能无限上下文”等常见误解。

## 先修与直觉

先修包括 [注意力机制](topic:core.arch.attention) 中的 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)（softmax、缩放与因果掩码）、[CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)（共享内存分块、合并访存、流水与占用），以及 [GPU 架构与性能模型](topic:sys.hw.gpu) 里的 [Roofline](unit:sys.hw.gpu.roofline)。如果你还不熟悉 softmax 的逐行归一化与 $QK^\top$ 的维度，先回看注意力单元；本单元不重复推导缩放点积的定义。

直觉图像是“工作台与仓库”。标准注意力先把整张 $n\times n$ 的分数表写到仓库，再搬回工作台做 softmax，再搬到另一张表做加权求和；每次往返都要按字节付运费。FlashAttention 把 $Q$ 的一块（例如 128 行）留在工作台上，依次把 $K$、$V$ 的小块搬上来，在片上算出一小块分数、立刻做局部 softmax 并累加到输出；它只需要为每一行记住“目前见过的最大值”和“目前指数和”，以及一个尚未归一化的输出块。因为 softmax 的归一化可以延迟到最后，只要每次更新时把旧的累加器按新的最大值重新缩放即可。

这个直觉有两个边界。第一，分块不改变 $O(n^2)$ 的计算量，只是把“读写 HBM 的次数”降下来；当 $n$ 很大时注意力仍然是二次复杂度，不能靠分块“解决长上下文”。第二，在线 softmax 是**精确**的，不是近似；它的误差只来自浮点运算顺序与低精度格式，后者在 FP8/FP4 下会成为真正需要验证的问题。

## 定义、符号与假设

**定义（标准注意力）**：单头、非因果时，$S=QK^\top/\sqrt{d}$，$P=\operatorname{softmax}_{\text{row}}(S)$，$O=PV$。$Q,K,V\in\mathbb{R}^{n\times d}$；$S,P\in\mathbb{R}^{n\times n}$；因果掩码把 $j>i$ 的 $S_{ij}$ 置为 $-\infty$。

**定义（在线 softmax 统计量）**：对查询行 $i$，处理完若干 K/V 块后维护运行最大值 $m_i$、运行分母 $\ell_i=\sum_{j\in\mathcal{T}}\exp(s_{ij}-m_i)$ 与未归一化输出 $\tilde o_i=\sum_{j\in\mathcal{T}}\exp(s_{ij}-m_i)v_j$，其中 $\mathcal{T}$ 是已处理的键集合。最终 $o_i=\tilde o_i/\ell_i$。

**定义（重计算）**：前向只保存 $O$ 与每行的 log-sum-exp $L_i=m_i+\log\ell_i$（以及可选的 softmax 统计量），反向时用 $Q,K$ 的块重新计算 $S$ 与 $P$，而不是从 HBM 读回保存的 $P$。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $n,d$ | 序列长度、头维度 | 元素个数 |
| $B_r,B_c$ | 查询块行数、键值块列数 | 常见 64、128 |
| $M$ | 片上 SRAM 容量（以字计） | 如 Hopper 228 KiB 共享内存 |
| $m_i,\ell_i$ | 运行最大值、运行指数和 | 每查询行一个标量 |
| $\tilde o_i$ | 未归一化输出 | 长度 $d$ |
| $b$ | 每元素字节数 | FP16 为 2 B |
| $L_i$ | log-sum-exp | $m_i+\log\ell_i$ |

本单元假设两层次存储模型：HBM 容量大、带宽有限；片上 SRAM（共享内存/寄存器）容量小、带宽高。前向以 FP16 输入/输出、FP32 累加为例；反向的 $S$、$P$ 在片上按块重算。默认忽略 dropout（实际实现可保存 RNG 状态并在反向重放掩码）；块稀疏注意力只是在分块框架上跳过部分块，本单元以精确稠密注意力为主。硬件数字沿用 Hopper 调优指南的 3 TB/s HBM3 口径与 228 KiB 共享内存；具体 GPU 型号会改变倍数。

## 机制推导：从流量下界到在线 softmax

### 标准注意力的 HBM 流量与 Roofline 位置

把标准前向拆成三步：① $S=QK^\top$ 读取 $Q,K$、写出 $S$；② 逐行 softmax 读取 $S$、写出 $P$；③ $O=PV$ 读取 $P,V$、写出 $O$。以 FP16 计算（中间分数矩阵也是 2 B/元素），各张量的流量为：

- $Q,K,V,O$ 的读写：$4\cdot nd\cdot b=8nd$ 字节；
- $S$ 写一次、softmax 读一次写一次、$PV$ 再读一次：$4\cdot n^2\cdot b=8n^2$ 字节。

因此标准前向的 HBM 流量约为

$$
V_{\mathrm{std}} \approx 8n^2 + 8nd\ \mathrm{bytes}.
$$

其 FLOPs 为 $4n^2d$（$QK^\top$ 与 $PV$ 各 $2n^2d$），所以朴素物化实现的算术强度为

$$
\mathrm{AI}_{\mathrm{std}}
=\frac{4n^2d}{8n^2+8nd}
\xrightarrow[n\gg d]{}\frac{d}{2}\ \text{FLOP/B}.
$$

对 $d=64$，$\mathrm{AI}_{\mathrm{std}}\approx 32$ FLOP/B，远低于 H100 级 GPU 的 FP16 拐点（约 300 FLOP/B 量级），所以它典型地受带宽限制。若片上能完美复用 $Q,K,V,O$，理论最小流量只有 $8nd$ 字节，算术强度为 $4n^2d/(8nd)=n/2$；对 $n=4096$ 达到 2048 FLOP/B，本应是算力受限。FlashAttention 的目标就是逼近这个下界，同时受 SRAM 容量约束。

### 分块后的 IO 复杂度

设每个查询块有 $B_r$ 行，$Q$ 块大小 $B_r\times d$ 留在片上；为了处理它，必须遍历全部 $K,V$，每块 $B_c\times d$，共有 $n/B_r$ 个查询块。每个查询块都会把整个 $K,V$ 读一遍，因此 $K,V$ 的 HBM 流量为

$$
V_{KV}=\frac{n}{B_r}\cdot 2\cdot n d\cdot b=\frac{2b\,n^2d}{B_r}.
$$

加上 $Q$ 读取与 $O$ 写回 $2b\,nd$，前向总流量为

$$
V_{\mathrm{FA}}=2b\,nd+\frac{2b\,n^2d}{B_r}
=4nd+\frac{4n^2d}{B_r}\quad(\text{FP16},b=2).
$$

若 $B_r$ 受片上 SRAM 约束：$Q$ 块与输出累加器各占 $B_r d$ 个字，$K,V$ 块各占 $B_c d$ 个字，$S$ 块占 $B_r B_c$ 个字，则 $2B_r d+2B_c d+B_rB_c\le M$。当 SRAM 主要留给 $Q$ 块与输出累加器、$S$ 块与 $K,V$ 块较小时，取 $B_r=\Theta(M/d)$，代回上式得

$$
V_{\mathrm{FA}}=\Theta\!\left(nd+\frac{n^2d^2}{M}\right),
$$

这正是 FlashAttention 原始论文给出的 IO 复杂度（以 SRAM 容量 $M$ 为参数）。当 $d^2\ll M$ 时，$n^2d^2/M$ 比标准注意力的 $n^2$ 小一个 $M/d^2$ 的因子，因此论文指出它在一段 SRAM 尺寸范围内达到 IO 下界；当 $M$ 接近 $d^2$ 时，收益收窄。注意这个模型假设每个查询块都把 $K,V$ 从 HBM 重读一遍、不计 L2 缓存；实际 L2 会吸收一部分，因此真实倍数依形状与缓存行为而变。

### 在线 softmax：精确的分块合并

现在把 softmax 拆成块。设已处理到第 $t$ 块，运行统计量为 $m^{(t)}$、$\ell^{(t)}$、$\tilde o^{(t)}$，新来一块分数 $s_j=q_i^\top k_j/\sqrt{d}$（$j\in B_{t+1}$）。定义

$$
\begin{aligned}
m^{(t+1)} &= \max\!\left(m^{(t)},\ \max_{j\in B_{t+1}} s_j\right),\\
\alpha &= \exp\!\left(m^{(t)}-m^{(t+1)}\right)\in(0,1],\\
\ell^{(t+1)} &= \alpha\,\ell^{(t)}+\sum_{j\in B_{t+1}}e^{s_j-m^{(t+1)}},\\
\tilde o^{(t+1)} &= \alpha\,\tilde o^{(t)}+\sum_{j\in B_{t+1}}e^{s_j-m^{(t+1)}}v_j .
\end{aligned}
$$

**命题**：按上述更新，处理完所有块后 $o_i=\tilde o_i^{(T)}/\ell_i^{(T)}$ 与一次性对全部键做 softmax 后再加权求和的结果相同。

**证明（归纳）**。归纳假设在第 $t$ 块之后，$\ell^{(t)}=\sum_{j\in\mathcal{T}_t}e^{s_j-m^{(t)}}$ 且 $\tilde o^{(t)}=\sum_{j\in\mathcal{T}_t}e^{s_j-m^{(t)}}v_j$，其中 $\mathcal{T}_t$ 是前 $t$ 块键的集合。$t=0$ 时 $\ell^{(0)}=0$、$\tilde o^{(0)}=0$、$m^{(0)}=-\infty$，成立。对第 $t+1$ 块：

$$
\alpha\sum_{j\in\mathcal{T}_t}e^{s_j-m^{(t)}}
=\sum_{j\in\mathcal{T}_t}e^{s_j-m^{(t)}}e^{m^{(t)}-m^{(t+1)}}
=\sum_{j\in\mathcal{T}_t}e^{s_j-m^{(t+1)}},
$$

加上新块项即得 $\ell^{(t+1)}$；对 $\tilde o$ 的向量求和同理。最后 $\tilde o^{(T)}/\ell^{(T)}=\sum_j e^{s_j-m^{(T)}}v_j/\sum_j e^{s_j-m^{(T)}}=\sum_j e^{s_j}v_j/\sum_j e^{s_j}$，与 $m^{(T)}$ 无关，即精确 softmax。证毕。

这个推导也解释了为什么用运行最大值而不是先求全局最大值：$m^{(t+1)}\ge m^{(t)}$ 保证 $\alpha\le 1$，旧累加器只会被缩小，不会溢出；每个指数项 $e^{s_j-m^{(t+1)}}\le 1$，也不需要先扫一遍全行。数值上，$\alpha$ 与指数项若在 FP16 下计算容易下溢或损失精度，主流实现把累加、最大值与 $m,\ell$ 保持在 FP32，只有 $Q,K,V$ 使用低精度；FP8 训练还需要额外的缩放与分块量化处理（见后文 FA-3）。

### 反向传播与重计算

标准反向通常保存 $P\in\mathbb{R}^{n\times n}$ 以便计算 $dV$、$dQ$、$dK$；这会带来 $O(n^2)$ 显存，并且写回/读回 $P$ 又是 $O(n^2)$ 流量。FlashAttention 只保存 $Q,K,V,O$ 与每行的 $L_i$（等价于 $m_i,\ell_i$），总显存 $O(n)$（外加 $nd$）。反向时对每个块：

1. 用 $Q$ 块与 $K$ 块重算 $S=QK^\top/\sqrt{d}$；
2. 用保存的 $L_i$ 还原 $P=\exp(S-L_i)$（并对因果掩码置零）；
3. 由 $dP=dO\,V^\top$ 与 softmax 雅可比得到 $dS=P\odot(dP-\operatorname{rowsum}(dP\odot P))$；
4. 计算 $dV=P^\top dO$、$dQ=dS\,K/\sqrt{d}$、$dK=dS^\top Q/\sqrt{d}$，并在寄存器/共享内存中累加。

代价是额外的计算：前向仍是 $4n^2d$；反向原本有四个 $n^2d$ 级矩阵乘（$dP$、$dV$、$dQ$、$dK$），合计 $8n^2d$，重算 $S=QK^\top$ 再加 $2n^2d$，即约 $+25\%$（忽略 softmax 的指数与重标定开销）。这符合“用算力换 HBM 流量”：在 HBM 带宽紧张、片上算力相对充裕的 GPU 上，少一次 $n^2$ 写入/读回通常比多做一次 $QK^\top$ 划算；反之，如果反向已经受算力限制或显存足够，保存 $P$ 可能更快。重计算还要求前向的因果掩码、dropout RNG 状态与分块边界在反向时可复现，实现错误会静默地给出错误梯度。

## 算法、伪代码与复杂度

```text
输入: Q,K,V ∈ R^{n×d} (FP16), 块大小 Br, Bc, causal 标志
输出: O ∈ R^{n×d}, LSE ∈ R^n (保存 m+log l 供反向)
并行 for 每个查询块 i = 0..ceil(n/Br)-1:
    Q_i ← 将 Q[i·Br:(i+1)·Br, :] 载入片上
    m ← -inf[Br]; l ← 0[Br]; O_acc ← 0[Br×d] (FP32)
    for j = 0..ceil(n/Bc)-1:
        if causal 且 j 块全部位于未来: continue
        K_j, V_j ← 载入 K/V 的第 j 块
        S ← Q_i K_j^T / sqrt(d)          # Br×Bc，片上
        if causal: 将块内 j>i 的位置置为 -inf
        m_new ← max(m, rowmax(S))
        α ← exp(m - m_new)
        P ← exp(S - m_new)               # 精确，未归一化
        l ← α·l + rowsum(P)
        O_acc ← α·O_acc + P V_j
        m ← m_new
    O[i·Br:(i+1)·Br] ← O_acc / l
    LSE[i·Br:(i+1)·Br] ← m + log(l)
```

复杂度：前向时间 $O(n^2d)$（两次 $n^2d$ 矩阵乘，加上 $O(n^2)$ 的指数与归约）；因果掩码可跳过约一半块，前向矩阵乘约减半；每头显存 $O(n d+n)$，不再有 $n\times n$ 矩阵；前向 HBM 流量按上一节为 $4nd+4n^2d/B_r$ 字节（FP16）。反向时间 $O(n^2d)$，比标准反向多一次 $QK^\top$ 重算；显存仍为 $O(nd+n)$。实现中 $B_r$、$B_c$ 受 SRAM 与寄存器约束：例如 $d=64$、FP16、$B_r=128$、$B_c=64$ 时，$Q_i$ 16 KiB、$O$ 累加器（FP32）32 KiB、$K_j/V_j$ 各 8 KiB、$S$（FP32）32 KiB，加 $m,\ell$ 约 1 KiB，合计约 97 KiB，未计双缓冲；这已经接近 Hopper 单 block 可用的 227 KiB 的一半，若还要两级 K/V 缓冲或更大的 $B_c$，就需要缩小块或减少驻留 block。

## 手算示例

### 示例一：4096 长度、64 头维的 HBM 流量

按公式 $V_{\mathrm{std}}\approx 8n^2+8nd$ 与 $V_{\mathrm{FA}}=4nd+4n^2d/B_r$，并以 $1\ \mathrm{MiB}=2^{20}$ B、带宽 3 TB/s 计算：

| 方案 | HBM 流量（前向） | 流量（MB，十进制） | 3 TB/s 下时间 | 显存中的 $n\times n$ 项 |
| --- | ---: | ---: | ---: | --- |
| 标准（物化 $S,P$） | 130 MiB | 136.3 | 45.4 µs | $S$ 与 $P$ 均 32 MiB/头 |
| FlashAttention，$B_r=128$ | 33 MiB | 34.6 | 11.5 µs | 无；$L$ 16 KiB/头 |
| FlashAttention，$B_r=256$ | 17 MiB | 17.8 | 5.9 µs | 无；受 SRAM 限制 |
| 算力下界 $4n^2d$ | — | — | 5.8 µs（740 TFLOP/s） | — |

逐步复算：$n^2=16{,}777{,}216$；$8n^2=134{,}217{,}728$ B $=128$ MiB，$8nd=8\times4096\times64=2{,}097{,}152$ B $=2$ MiB，合计 130 MiB。FlashAttention 取 $B_r=128$：$4n^2d/B_r=4\times16{,}777{,}216\times64/128=33{,}554{,}432$ B $=32$ MiB，加 $4nd=1$ MiB，共 33 MiB；$B_r$ 翻倍到 256 后 $K,V$ 重读减半，总流量降到 17 MiB。前向 FLOPs $4n^2d=4.295\times10^9$；按 FA-3 报告的 H100 FP16 最高 740 TFLOP/s（75% 利用率）折算，纯算力时间约 5.8 µs。于是 $B_r=128$ 时仍略受带宽限制（11.5 µs > 5.8 µs），$B_r=256$ 时已经进入算力/softmax 限制区；继续增大 $B_r$ 不再省时间，反而受 SRAM 与寄存器约束。该算例只计前向、忽略 L2 复用、softmax 指数与反向，因此用于比较量级，不作为端到端预测。

### 示例二：在线 softmax 两块手算

取两块的已缩放分数：第一块 $s=[1,2]$，第二块 $s=[3,0]$；值向量 $v_1=(1,0)$、$v_2=(0,2)$、$v_3=(3,0)$、$v_4=(0,1)$。

**精确值**：全行最大值 $m=3$，指数项为 $e^{-2}=0.135335$、$e^{-1}=0.367879$、$e^{0}=1$、$e^{-3}=0.049787$，分母 $\ell=1.553002$。归一化权重约为 $(0.087144,0.236883,0.643914,0.032059)$，输出为

$$
o=\frac{0.135335(1,0)+0.367879(0,2)+1(3,0)+0.049787(0,1)}{1.553002}
\approx (2.018887,\ 0.505824).
$$

**在线计算**：第一块后 $m^{(1)}=2$，$\ell^{(1)}=e^{-1}+1=1.367879$，$\tilde o^{(1)}=e^{-1}v_1+v_2=(0.367879,2)$。第二块后 $m^{(2)}=\max(2,3)=3$，$\alpha=e^{2-3}=0.367879$：

$$
\ell^{(2)}=0.367879\times1.367879+e^{0}+e^{-3}
=0.503215+1+0.049787=1.553002,
$$

$$
\tilde o^{(2)}=0.367879(0.367879,2)+(3,0)+0.049787(0,1)
=(3.135335,\ 0.785546).
$$

除以 $\ell^{(2)}$ 得 $(2.018887,0.505824)$，与精确值一致。若第二块的最大值没有超过旧最大值，则 $\alpha=1$，只是继续累加；若超过，$\alpha<1$ 把旧累加器按比例缩小，这正是“运行最大值 + 重标定”的全部机制。

## 变体、对比与权衡

| 方案 | 主要目标硬件 | 关键机制 | 论文报告的典型结果 | 主要限制 |
| --- | --- | --- | --- | --- |
| FlashAttention（FA-1，2022） | Ampere 等 | 分块 + 在线 softmax + 反向重计算；IO 复杂度分析；块稀疏扩展 | 相比优化基线 2–4× 加速；BERT-large（512）端到端 15%、GPT-2（1K）3×、LRA（1K–4K）2.4×；显存线性 | 前向工作划分只到 batch×head，单头长序列并行度低；非矩阵乘开销高 |
| FlashAttention-2（2023） | Ampere/A100 | 减少非矩阵乘 FLOPs；单头也按查询块跨 block 并行；warp 间重新分配工作以减少共享内存通信 | 相比 FA-1 约 2×；A100 达理论峰值 50–73%；端到端训练 225 TFLOP/s（72% MFU） | 仍以 Ampere 同步指令为主，未利用 Hopper 异步引擎 |
| FlashAttention-3（2024） | Hopper/H100 | warp specialization 重叠 Tensor Core 与 TMA；块级 matmul 与 softmax 交错；FP8 块量化与 incoherent processing | H100 上 1.5–2.0× 加速；FP16 最高 740 TFLOP/s（75%）；FP8 接近 1.2 PFLOP/s；FP8 误差比基线低 2.6× | 依赖 Hopper TMA/WGMMA 与 FP8 缩放；结论不能直接外推到其他 GPU |
| FlashAttention-4（2026） | Blackwell/B200 | 针对 Tensor Core 翻倍而共享内存带宽与指数单元扩展较慢的不对称性：全异步 MMA 与更大 tile；软件模拟指数与条件重标定；TMEM 与 2-CTA MMA 降低共享内存流量与反向原子加 | B200 BF16 最高 1613 TFLOP/s（71%）；相对 cuDNN 9.13 最高 1.3×、相对 Triton 2.7×；CuTe-DSL 实现编译快 20–30× | 依赖 Blackwell TMEM/2-CTA；软件指数与重标定的精度需按任务验证 |
| 硬件感知 FP4 FA-4（2026） | Blackwell/GB200 | 非因果推理用 Direct-P 把分数直接映射为 FP4 概率；因果路径用保存的量化 Q/K 重建概率并用 FP8 梯度操作数 | GB200 非因果前向最高 2.13× BF16；8B 单卡更新加速最高 1.14× | 测试的 MXFP4 概率/值训练轨迹全部发散；训练需保留 FP8 概率/值，不能把 FP4 当作无损加速 |

| 计算项 | 标准注意力 | FlashAttention | 说明 |
| --- | --- | --- | --- |
| 前向 FLOPs | $4n^2d$ | $4n^2d$（另有 $O(n^2)$ 指数运算） | 数学定义不变；分块不减少矩阵乘 |
| 反向矩阵乘 FLOPs | 约 $8n^2d$ | 约 $10n^2d$（含重算 $QK^\top$） | 约 +25% 矩阵乘量，换来不保存 $P$ |
| 前向 HBM 流量 | $8n^2+8nd$ 字节 | $4nd+4n^2d/B_r$ 字节（FP16） | 忽略 L2；$B_r$ 受 SRAM 约束 |
| 显存 | $O(n^2+nd)$ | $O(nd+n)$ | 保存 $O$、$L$、$Q,K,V$，不保存 $S,P$ |
| 并行度 | 可按 $(b,h)$ 与 $n$ 划分 | 前向按 $(b,h)$ 与查询块划分；FA-2 强化单头并行 | 工作划分决定 occupancy 与通信 |

选择策略：训练与长序列 prefill 优先 FlashAttention 系列；极短序列或显存不成问题时，标准内核可能在低开销上更有竞争力；需要块稀疏时可在分块框架上跳过被掩码的块，但那是近似/结构约束，勿与精确稠密 FlashAttention 混为一谈。decode 阶段的 paged KV、split-KV、GQA/MLA 与 FP4 KV 内核是另一类问题，见 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)。

## 常见误区、反例与失效条件

1. **“FlashAttention 减少了注意力的 FLOPs。”** 前向 FLOPs 仍是 $4n^2d$（因果下约一半），反向还因重算增加到约 $10n^2d$。它减少的是 HBM 读写与显存占用；把“IO-aware”说成“算法复杂度更低”会误导对长上下文的预期。

2. **“在线 softmax 是近似 softmax。”** 上面的归纳法给出了严格等价性；差异只来自浮点顺序、低精度与掩码边界。反例是把 $\alpha$ 算错、忘记重标定旧累加器或把 $m$ 更新为局部最大值而不是运行最大值，这会得到错误结果，但这是实现错误而非算法近似。因果掩码下整行无效的块需要特殊处理，否则 $0/0$ 会产生 NaN。

3. **“显存 $O(n)$ 就能支持无限上下文。”** 时间仍是 $O(n^2d)$，KV 缓存本身也随 $n$ 线性增长，且 softmax 的指数、重标定与 SRAM 容量都会限制块大小。百万 token 上下文还需要稀疏/线性注意力、KV 压缩或分层存储，FlashAttention 只是把常数与 IO 压下来。

4. **“分块越大越好。”** 增大 $B_r$ 会减少 $K,V$ 重读次数，但 $Q$、$O$ 累加器、$S$ 块也随之增大；$B_r=256$ 的收益需要更大的 SRAM 或更少的驻留 block，寄存器与共享内存压力会降低 occupancy。$B_c$ 增大则增大 $S$ 块与掩码浪费。示例一显示 $B_r$ 从 128 到 256 已把前向从带宽受限推到算力/softmax 受限，继续增大没有收益。

5. **“FlashAttention 在任何 GPU、任何形状都更快。”** FA-3 的 warp specialization/TMA/FP8 面向 Hopper，FA-4 的 TMEM/2-CTA 面向 Blackwell；在 Ampere 上跑 FA-3 风格指令没有对应硬件，短序列或小头维度的标准内核可能因低开销而竞争，块稀疏/动态掩码也可能抵消收益。引用加速比时必须同时给出 GPU、精度、序列长度、头维度与基线实现。

6. **“FP8/FP4 注意力免费提速且无损。”** FA-3 的 FP8 需要块级量化与 incoherent processing 才达到报告的误差改善；FP4 论文明确指出 Blackwell 的 FP4 Tensor Core 不会自动让注意力变快，因为 softmax 转换与片上依赖会成为主导，且测试的 MXFP4 概率/值训练轨迹全部发散。低精度必须与数值验证、缩放策略、按层敏感性一起评估。

7. **“反向重计算总是划算。”** 重算多出约 $2n^2d$ 的矩阵乘（+25%），若反向已受算力限制、显存充足，保存 $P$ 可能更快；dropout 还要求保存 RNG 状态并在反向复现。是否重算应按显存预算、带宽与算力瓶颈计算，而不是当作无条件规则。

## 2024 年后的前沿与开放问题

- **FlashAttention-3**（[FlashAttention-3](source:flashattention-3)，预印本，2024）：面向 Hopper 把 warp specialization、TMA 与异步 WGMMA、FP8 块量化与 incoherent processing 结合。摘要报告 H100 上 1.5–2.0× 加速、FP16 最高 740 TFLOP/s（75% 利用率）、FP8 接近 1.2 PFLOP/s，且其 FP8 实现相对基线 FP8 注意力误差低 2.6×。这些数字对应 H100 与特定配置，不能外推为所有 GPU 的普适结果。
- **FlashAttention-4**（[FlashAttention-4](source:fa4-2026)，预印本，2026）：指出 Blackwell 的“非对称扩展”——Tensor Core 吞吐翻倍，而共享内存带宽与指数单元没有同步翻倍——因此把重点转向全异步 MMA、更大 tile、软件模拟指数与条件 softmax 重标定、TMEM 与 2-CTA MMA 以减少共享内存流量和反向原子加。摘要报告 B200 BF16 最高 1613 TFLOP/s（71% 利用率）、相对 cuDNN 9.13 最高 1.3×、相对 Triton 2.7×，并用 CuTe-DSL 获得 20–30× 的编译时间改善。这说明注意力内核已进入“算法与内核流水协同设计”的阶段，而非单纯套用分块。
- **硬件感知 FP4 FlashAttention-4**（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）：分析 FP4 Tensor Core 下 softmax 转换与片上依赖如何成为瓶颈；非因果推理的 Direct-P 路径把分数直接映射为 FP4 概率，在 GB200 上报告最高 2.13× BF16 前向吞吐；因果训练路径用 FP8 梯度操作数并在匹配的分布式训练中保留 FP8 概率/值，同时报告所测试的 MXFP4 概率/值训练轨迹全部发散。它为“低精度注意力的数值边界”提供了具体证据。
- **IO 感知教学与形式化**（[FlashAttention on a Napkin](source:flash-attention-napkin-2024)，预印本，2024）：用图示方式梳理 IO 感知与 FlashAttention 的分解，适合作为理解本单元公式的辅助材料。

开放问题包括：在 Blackwell 及后续代际中，Tensor Core 与共享内存、超越函数单元的非对称扩展会如何继续改变最优分块与流水？软件模拟指数、FP8/FP4 概率与条件重标定的数值误差边界在哪里，训练与推理能否共用同一精度契约？稀疏、块稀疏、变长与 paged KV 如何在不牺牲精确性与可移植性的前提下进入同一内核框架？更长上下文下二次复杂度是否必须由稀疏/线性/状态空间方法替代，以及两者如何混合？这些问题与 [Transformer 与模型架构](topic:core.arch.attention)、[低精度数值格式与训练数值](topic:sys.hw.precision)、[计算图与编译器](topic:sys.hw.compilers) 以及推理系统主题持续交汇。

## 自测与面试追问

以下 6 道题由概念、推导、计算递进到设计，仅作自测，不是企业面试原题。

**1. 概念：FlashAttention 省掉的是什么？为什么反向需要重计算？** 省掉的是 $S$ 与 $P$ 在 HBM 中的物化：显存从 $O(n^2)$ 降到 $O(n)$，HBM 流量从约 $8n^2+8nd$ 降到 $4nd+4n^2d/B_r$；前向 FLOPs 不变。反向若保存 $P$ 仍需 $O(n^2)$ 显存与写入/读回流量，所以只保存 $O$ 与每行 log-sum-exp，按块重算 $S$ 与 $P$，代价是约多一次 $QK^\top$（约 $2n^2d$，相对反向四个矩阵乘约 +25%）。

**2. 推导：写出在线 softmax 的更新式，并说明为什么 $\alpha$ 一定不大于 1。** 更新式为 $m'=\max(m,\max s_{\text{new}})$、$\alpha=e^{m-m'}$、$\ell'=\alpha\ell+\sum e^{s-m'}$、$\tilde o'=\alpha\tilde o+\sum e^{s-m'}v$。由于 $m'$ 是旧最大值与新块最大值的较大者，$m-m'\le 0$，所以 $\alpha\in(0,1]$；这保证旧累加器只会被缩小，不会溢出，且每项指数不超过 1。

**3. 计算：$n=4096$、$d=64$、FP16、单头，标准注意力与 $B_r=128$ 的 FlashAttention 前向 HBM 流量各是多少？** 标准：$8n^2+8nd=128\ \mathrm{MiB}+2\ \mathrm{MiB}=130\ \mathrm{MiB}$。FlashAttention：$4nd+4n^2d/B_r=1\ \mathrm{MiB}+32\ \mathrm{MiB}=33\ \mathrm{MiB}$，减少约 3.9×。取 $B_r=256$ 则 $K,V$ 重读减半，总流量 17 MiB，减少约 7.6×（均忽略 L2）。

**4. 计算：用上面的两块例子验证 $\ell^{(2)}$ 与精确分母相等。** 第一块后 $\ell^{(1)}=e^{1-2}+e^{2-2}=e^{-1}+1=1.367879$，$m^{(1)}=2$；第二块后 $m^{(2)}=3$、$\alpha=e^{-1}=0.367879$，$\ell^{(2)}=0.367879\times1.367879+1+e^{-3}=0.503215+1+0.049787=1.553002$，与直接对 $[1,2,3,0]$ 以最大值 3 归一化的分母一致。

**5. 概念与诊断：为什么 FA-2 在 A100 上仍只有理论峰值的 50–73%，FA-3 在 H100 上要引入 warp specialization？** FA-1/2 的瓶颈部分是工作划分：单头只能按较小粒度并行，导致 occupancy 不足；softmax 与重标定等非矩阵乘操作也会占用时间；共享内存通信与同步打断 Tensor Core 流水。FA-3 在 Hopper 上用生产者/消费者 warp 分工，让 TMA 搬运与 WGMMA 计算重叠，并把块级矩阵乘与 softmax 交错，减少 Tensor Core 空等；H100 的报告结果提高到最高 75% 利用率。FA-4 进一步面向 Blackwell 的 Tensor Core 与非矩阵单元扩展速度不一致，重做流水与指数计算。

**6. 设计：什么时候你会选择保存 $P$ 而不是重计算？什么时候用 FP8/FP4 注意力？** 如果显存预算允许、反向受算力限制或序列较短导致 $n^2$ 流量不大，保存 $P$ 可省掉重算的约 25% 矩阵乘；如果显存紧张、HBM 带宽是瓶颈或需要支持长序列，重计算更划算。FP8 注意力适合推理或已做好块级缩放、离群值处理与误差验证的训练场景；FP4 注意力目前更适合非因果推理的特定路径，训练要保留 FP8 概率/值并验证轨迹，不能默认无损。

## 参考资料

- [FlashAttention](source:flash-2022)：同行评议（NeurIPS 2022）；提出 IO 感知的精确注意力、在线 softmax、重计算与 IO 复杂度分析，并给出块稀疏扩展。
- [FlashAttention-2](source:flashattention-2)：预印本（2023）；改进工作划分、减少非矩阵乘 FLOPs、提升单头并行度与 A100 利用率。
- [FlashAttention-3](source:flashattention-3)：预印本（2024）；Hopper 上的 warp specialization、异步 WGMMA、TMA 与 FP8 块量化/incoherent processing。
- [FlashAttention-4](source:fa4-2026)：预印本（2026）；面向 Blackwell 非对称扩展的算法与内核流水协同设计、TMEM 与 2-CTA MMA。
- [硬件感知 FP4 FlashAttention-4](source:fp4-fa4-2026)：预印本（2026）；FP4 注意力的 Direct-P、数值边界与训练轨迹结果。
- [FlashAttention on a Napkin](source:flash-attention-napkin-2024)：预印本（2024）；IO 感知与 FlashAttention 的图示化讲解。

## 覆盖检查与边界

本单元覆盖了知识数据中的全部要点：① 在线 softmax 维护运行最大值与归一化分母、分块累加注意力输出的公式、归纳证明与手算；② 反向传播不保存注意力矩阵而是按块重计算，用算力换 HBM 流量，并给出额外 FLOPs 与显存复杂度；③ FA-2 的工作划分、单头并行、非矩阵乘开销与 occupancy 改进；④ FA-3 面向 Hopper 的 TMA、异步 WGMMA、warp specialization 与 FP8，以及 FA-4（2026）面向 Blackwell 的算法与内核流水协同设计；⑤ 标准与分块注意力的 HBM 流量、算术强度与 Roofline 位置的手算。边界：CUDA 的线程映射、共享内存、TMA 与 cluster 机制见 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)；Triton 如何表达分块注意力与 autotune 见 [Triton 块级编程](unit:sys.hw.kernels.triton)；RMSNorm、SwiGLU、RoPE 等逐元素或归一化操作如何融合见 [算子融合与推理内核](unit:sys.hw.kernels.fusion)；生成阶段的 paged KV、split-KV、GQA/MLA 与低精度 KV 内核见 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)。注意力的 MHA/MQA/GQA/MLA 结构定义归 [注意力机制](topic:core.arch.attention) 的 KV 压缩路线与 [KV 缓存与推理系统](topic:sys.inf.kv)，本单元不重复；低精度格式与训练数值细节归 [低精度数值格式与训练数值](topic:sys.hw.precision)。
