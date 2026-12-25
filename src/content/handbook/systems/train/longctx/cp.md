---
uid: sys.train.longctx.cp
kind: unit
title: 上下文并行实现与选择
description: 比较 Ring Attention、all-gather KV、Ulysses 与混合 CP 的通信和显存代价，推导块级因果负载均衡与 CP 度约束，并用 128K 序列手算实现选择与报告口径。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

序列长度从 32K 推到 128K、再推到百万 token 时，即使用 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) 去掉了 HBM 中的 $S\times S$ 分数矩阵，单个 rank 仍要处理完整序列上的块交互；把序列切到 $c$ 张卡、在注意力内部交换 KV 或重排布局，就是上下文并行（Context Parallelism，CP）。工程里真正导致吞吐减半或集群卡死的，常常不是“切不切”，而是同一个 CP 名下三种实现的选择：Ring Attention 沿环传 KV 块，all-gather KV 先拼出完整 KV，Ulysses 用 all-to-all 把序列维换成头维。它们的每层通信量、KV 驻留、头数整除约束和适用拓扑都不同；再叠加因果掩码，连续分块时最后一块的工作量约为平均值的 $2-1/c$ 倍，$c=8$ 时不做均衡的注意力并行效率只有约 $53\%$。

本单元只讲 **CP 的实现、调度与选型**。SP 与 CP 的概念区分、Ring/all-gather KV/Ulysses 的一阶公式放在 [序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp)；激活与重计算放在 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)；数据与成本分别见本主题另两个单元。

学完本单元，你应能：

1. 写出 Ring、all-gather KV、Ulysses（含 GQA 精确 QKV 布局）每层每卡的发送字节与 KV 驻留，并判断通信能否被计算隐藏。
2. 推导因果连续分块的 $2-1/c$ 负载不均与 ZigZag 配对后的均衡条件，解释块级在线 softmax 与上三角 tile 跳过的实现要点。
3. 根据 $S$、$n_h$、$n_{\text{kv}}$、NVLink/IB 拓扑与显存预算选择 CP 方案与 CP 度，说明与 TP、PP、DP 的组合约束。
4. 对 128K 序列手算每卡序列长度、Ring/Ulysses 通信量、负载不均造成的层时间损失。
5. 识别百万 token CP 报告中的模型、序列长度、并行度、精度与 MFU/HFU 口径，区分训练与推理。

## 先修与直觉

先修包括 [序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp)（SP/CP 定义、三类方案的一阶通信公式与 CP 度整除）、[集合通信与重叠](topic:sys.train.communication)（AllGather、All-to-All、p2p 与 NCCL 重叠）、[GPU 架构与性能模型](topic:sys.hw.gpu)（NVLink 域与节点间带宽层级）、[注意力机制](topic:core.arch.attention)（因果掩码与 GQA；不熟 GQA 时回看 [KV 压缩路线](unit:core.arch.attention.variants)）。

直觉上，把 CP 想成 $c$ 个读者合读一本很长的书：每人只负责自己一段的“查询”，但要查全书的所有“键值”。**all-gather KV** 是每人先复印整本书，查起来最直接，但书桌（HBM）要摆下整本书；**Ring** 是每人只拿本地摘录，按环依次传给下一位、边传边读，桌上只有本地摘录加在途摘录，代价是书要绕桌传 $c-1$ 圈；**Ulysses** 是角色重排——先把“每人负责一段、知道所有主题”变成“每人拿到全书、只负责 $1/c$ 的主题（头）”，读完再换回来，对应两次 all-to-all，要求主题数能被人数整除；**ZigZag** 则让第 $i$ 人同时负责第 $i$ 块与镜像的第 $2c-1-i$ 块，使因果阅读下每人读的总页数相同。

边界：CP 不改变全局 $O(S^2)$ 注意力计算，只把每卡 FLOPs 除以 $c$；all-to-all 需要高 bisection 带宽、p2p 有延迟、块太小 kernel 效率下降；真实数据还带打包 mask 与变长，直觉里的均匀连续块未必成立。

## 定义、符号与假设

设序列总长 $S$，CP 度 $c$，本地查询长度 $s=S/c$（不能整除时需 padding 或不等长切分）。查询头数 $n_h$，KV 头数 $n_{\text{kv}}$，头维 $d_h$，隐藏维 $h=n_hd_h$，微批样本数 $B$，TP 度 $t$，层数 $L$，查询/KV 头比 $r=n_h/n_{\text{kv}}$（MHA 时 $r=1$）。BF16 按 2 字节计。定义两个字节量：

$$
V=2BSh,\qquad KV_{\text{total}}=4BSn_{\text{kv}}d_h.
$$

$V$ 是一个完整 BF16 激活张量 $[B,S,h]$ 的字节数，$KV_{\text{total}}$ 是一层完整 K、V 的字节数。

**块级注意力（block-wise attention）**：把本地查询和收到的 KV 切成 $b_q\times d_h$、$b_k\times d_h$ 的 tile，片上计算 $Q_{\text{tile}}K_{\text{tile}}^\top/\sqrt{d_h}$，用在线 softmax 维护运行最大值 $m$、指数和 $l$、输出累加器 $O$，不把 $s\times S$ 的分数矩阵写回 HBM。HBM 中只保留与 $s$ 线性的张量（推导见 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)）。

**ZigZag/双块配对**：把序列切成 $2c$ 个长 $s/2$ 的块，rank $r$ 负责块 $r$ 与块 $2c-1-r$（输出按全局位置还原），两块合计 $S/c$ 个 token；块 $i$ 的因果工作量 $W_i\propto i+\tfrac12$，配对后 $W_r+W_{2c-1-r}$ 与 $r$ 无关。

| 符号 | 含义 | 口径 |
| --- | --- | --- |
| $S,c,s$ | 全局序列、CP 度、每卡查询长度 | $s=S/c$，需对齐 FlashAttention tile |
| $n_h,n_{\text{kv}},d_h$ | Q 头、KV 头、头维 | GQA 时 $n_{\text{kv}}\mid n_h$ |
| $B,L,t$ | 微批、层数、TP 度 | 与 CP 正交组合 |
| $V,KV_{\text{total}}$ | 单个激活张量、单层完整 KV 字节数 | BF16，2 字节/元素 |
| $\beta,\alpha$ | 每卡有效带宽、单次 p2p 延迟 | 标称与有效带宽要区分 |
| $r$ | $n_h/n_{\text{kv}}$ | MHA 为 1，GQA 常见 4 或 8 |

**硬件与数值假设**：以 H100 SXM 作示例——标称 BF16 稠密 989 TFLOPS、HBM3 约 3.35 TB/s、每 GPU 双向 NVLink 约 900 GB/s（[Hopper 架构](source:hopper-blog)，厂商博客，2022；[NVLink 文档](source:nvlink-page)，官方文档，2025）；节点间 IB 400 Gb/s 端口标称 50 GB/s 单向，计划取有效 $\beta=25$ GB/s（[InfiniBand 文档](source:infiniband-page)，官方文档，2025）。这些是标称/规划口径，不是实测保证；算例中“有效算力 300 TFLOPS”是含算子效率、空泡的粗估。忽略 dropout、位置编码与 MLP 逐 token 项；每层每卡字节按前向计，反向同阶或数倍（取决于实现与是否保存 KV）。

## 推导：通信量、块级在线 softmax 与因果负载均衡

### Ring 与 all-gather KV：字节相同，显存与暴露方式不同

all-gather KV 每卡先有 $KV_{\text{total}}/c$，环状 AllGather 后持有完整 $KV_{\text{total}}$；每卡发送

$$
C_{\text{AG}}=\frac{c-1}{c}KV_{\text{total}}.
$$

Ring 把本卡 $KV$ 块与本地 $Q$ 做块级注意力后发给 next，同时接收 prev 的块并并入在线 softmax 累加器；共 $c-1$ 步，每步 $KV_{\text{total}}/c$，故

$$
C_{\text{Ring}}=\frac{c-1}{c}KV_{\text{total}}=C_{\text{AG}}.
$$

差别在三处。**显存**：all-gather 在注意力期间驻留完整 $KV_{\text{total}}$；Ring 只需本地块加 1–2 个在途块（约 $2\text{–}3$ 倍 $KV_{\text{total}}/c$）。若反向要保存各层 KV，这个差距乘以 $L$；启用激活检查点不保存 KV 时差距只在单层瞬时峰值。**暴露**：all-gather 在层前形成同步屏障；Ring 的 $c-1$ 步 p2p 可与块计算重叠，充分条件是

$$
T_{\text{attn,blk}}\ge \frac{KV_{\text{total}}/c}{\beta}+\alpha,
\qquad
T_{\text{Ring,layer}}\approx T_{\text{attn,local}}+\sum_{j=1}^{c-1}\max\!\left(T_{\text{attn,blk}},\ \frac{KV_{\text{total}}}{c\beta}+\alpha\right).
$$

当 $S/c$ 很小、块 kernel 效率低时，$T_{\text{attn,blk}}$ 下降而 $\alpha$ 不变，max 可能被通信/延迟占满——这是 Ring 不适合“CP 极大、每卡只有几百 token”的原因。**实现**：all-gather 排布对 FlashAttention 最友好；Ring 需要双缓冲与异步 `isend/irecv`，ZigZag 下还要维护两组在线 softmax 状态。

### Ulysses：序列维与头维的转置，以及 GQA 修正常数

Ulysses 不传 KV，而是转置布局：进入注意力前每卡有 $Q\ [B,S/c,n_h,d_h]$、$K,V\ [B,S/c,n_{\text{kv}},d_h]$；第一次 all-to-all 得到 $Q\ [B,S,n_h/c,d_h]$、$K,V\ [B,S,n_{\text{kv}}/c,d_h]$，每卡在完整序列、本地头子集上做注意力；输出 $O$ 再经反向 all-to-all 回到序列并行布局。每次 all-to-all 每卡发送本地参与字节的 $(c-1)/c$，于是

$$
C_{\text{Ulysses,QKV}}=\frac{c-1}{c}V\left(1+\frac{2}{r}\right),
\qquad
C_{\text{Ulysses,O}}=\frac{c-1}{c^2}V,
\qquad
C_{\text{Ulysses}}=\frac{2(c-1)}{c^2}V\left(1+\frac{1}{r}\right).
$$

MHA（$r=1$）时退化为常见的 $4(c-1)V/c^2$；$r=8$ 时 $K,V$ 只占 $Q$ 的 $1/8$，精确布局的 QKV 项远小于“把 QKV 都当 $V$”的粗算。**GQA 让 Ulysses 的相对代价上升，同时让 Ring 的 KV 交换变小。** 整除约束：$c\mid n_h$；若 $c>n_{\text{kv}}$ 或 $c\nmid n_{\text{kv}}$，KV 头要复制（多个 rank 持有同一 KV 头）或非均匀切分，显存与通信按实际复制的 $n_{\text{kv}}^{\text{rep}}$ 重算。实现上若一次转置整个本地 QKV，瞬时缓冲为 $2B(S/c)(n_h+2n_{\text{kv}})d_h$；分块 all-to-all 可降峰值但增加同步点。

相除得选型判据：

$$
\frac{C_{\text{Ring}}}{C_{\text{Ulysses}}}
=\frac{\frac{c-1}{c}\cdot 4BSn_{\text{kv}}d_h}{\frac{2(c-1)}{c^2}V(1+1/r)}
=\frac{c}{r+1}.
$$

即 **$r+1>c$（KV 头少、GQA 强）时 Ring 更省；$r$ 小（MHA）时 Ulysses 更省**。$c=8$ 时 MHA 下 Ring 是 Ulysses 的 $8/2=4$ 倍，8:1 GQA 下 Ring 只有 Ulysses 的 $8/9$。该判据只比通信字节，不含拓扑、kernel 与显存。

### 因果负载不均与 ZigZag 均衡

连续切成 $c$ 块、块长 $s$。块 $i$ 中查询位置 $q\in[is,(i+1)s)$ 的可见键数为 $q+1$，故

$$
W_i=\sum_{q=is}^{(i+1)s-1}(q+1)=s^2\left(i+\frac12\right)+O(s),\qquad
\bar W\propto\frac{c}{2},\qquad
\frac{\max_i W_i}{\bar W}=\frac{2c-1}{c}=2-\frac1c.
$$

$c=8$ 时最慢块是平均的 $1.875$ 倍，注意力并行效率 $\bar W/\max W=8/15\approx53.3\%$。ZigZag 把块 $i$ 与块 $2c-1-i$ 配给同一 rank，两块合计 $W_i+W_{2c-1-i}\propto 2c$，与 $i$ 无关，均衡效率回到 1；代价是两套 $(m,l,O)$ 状态、全局位置映射与两个块的 kernel 调用。**块级跳过**是另一要点：完全位于因果上三角的 tile 应直接跳过，若只乘零掩码而不跳过，计算量接近有效量的 2 倍；对角 tile 浪费比例约 $b/S$（$b=128,S=131072$ 时约 $0.1\%$）。交错条带（striped，rank $r$ 取 token $r,r+c,\dots$）也均衡，但破坏连续块局部性，K/V 环块与掩码更难写，工程中较少直接采用。

### CP 度、拓扑与 TP/PP/DP/GQA 的组合约束

- **整除与块大小**：通常要求 $c\mid S$ 或 padding。$s=S/c$ 建议不小于 $2048\text{–}4096$ token；否则 $c-1$ 步增加、消息变小、$\alpha$ 占比上升、小 shape kernel 效率下降。$S=131072$ 时 $c=8\to16384$，$c=32\to4096$，$c=64\to2048$ 已到下限。
- **Ulysses 头约束**：$c\mid n_h$ 是硬条件；$c\le n_{\text{kv}}$ 才可均分 KV 头。$n_h=64,n_{\text{kv}}=8$：$c=8$ 每 rank 1 个 KV 头；$c=16$ 必须 2 个 rank 共享每个 KV 头（KV 复制 2 倍）；$c=32$ 复制 4 倍。Ring 只按序列切，对 $n_h,n_{\text{kv}}$ 无整除要求。
- **拓扑**：Ulysses 的两次 all-to-all 对 bisection 带宽敏感，最适合节点内 NVLink/NVSwitch 域；Ring 的 p2p 环更适合跨节点 IB。常见混合是节点内 Ulysses、节点间 Ring（[USP](source:usp-2024)，预印本，2024），总 CP 度 $c=c_{\text{in}}c_{\text{out}}$。
- **CP 与 TP**：TP 切隐藏维/头，CP 切序列维，正交；但若 CP 内又用 Ulysses 切头，头数要在 $t$ 与 $c$ 之间分配：要求 $c\mid n_h/t$，KV 头 $n_{\text{kv}}/t$ 的整除/复制同时生效。典型布局是节点内 TP=8（NVLink）、节点间 CP=8（IB），避免两种集合通信互挤。
- **CP 与 PP**：每个 stage 内部各自做 CP，CP 组必须落在该 stage 的设备集合内；CP 降低每微批激活，使 stage 能容纳更多在途微批（气泡耦合见 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)）。组映射不能跨 stage 交叉。
- **CP 与 DP/数据**：同一 CP 组内所有 rank 必须读到同一条样本并按序列切开，故数据加载并行度是 DP 而非 CP；全局每步 token 数 $=B\times\text{DP}\times\text{grad\_accum}\times S$。
- **GQA/MLA**：GQA 与 MLA 的 KV 总量小于 $h$，对 Ring 更有利；Ulysses 仍要搬 Q 与输出。MLA 需核对实现是否对低秩 latent 做环传，而不是展开成多头 KV。

```text
输入: S, c, n_h, n_kv, t, p, d, 可用 GPU 数, 拓扑, 显存预算 M, 最小块 s_min
输出: (mode, c, 映射) 与因果均衡策略
1  c_max ← min(S / s_min, GPU 数 / (t·p·d))
2  候选 ← []
3  for c in {1,2,4,...,c_max}:
4      for mode in {allgather_kv, ring, ulysses, hybrid}:
5          if mode=ulysses 且 (c ∤ n_h 或 (c ∤ n_kv 且不接受复制)): continue
6          估计每层每卡发送字节 C、KV 驻留 M_kv（含在途/复制缓冲）
7          if M_kv + A_act(c) + M_state > M: continue
8          T_layer ← T_attn(c) + 暴露通信 + 负载不均惩罚
9          候选.append((T_layer, mode, c))
10 return argmin(T_layer); 标记 ZigZag/striped 与 mask 策略
```

```text
输入: 全局序列 S, CP 度 c, rank r, 块长 b=S/(2c)  (ZigZag 版)
输出: 本卡负责的查询输出 O_r
1  本卡持有块 r 与块 2c-1-r 的 Q,K,V（合计 S/c 个 token）
2  初始化两组在线 softmax 状态 (m1,l1,O1), (m2,l2,O2)
3  K_blk,V_blk ← 本地 KV 块
4  for step = 0..c-1:
5      isend(K_blk,V_blk) 给 next; irecv(prev) 到双缓冲
6      对每个本地 Q 块与 K_blk/V_blk 的 tile:
7          全在全局因果上三角 → 跳过; 对角 tile 施加因果掩码
8          用在线 softmax 更新 (m,l,O)
9      等待 irecv; 交换缓冲
10 返回 O1, O2 并按全局位置还原
```

**复杂度**：每卡每层注意力 FLOPs $O(S^2/c)$（因果约一半），Ring 通信 $c-1$ 步 p2p、每步 $O(KV_{\text{total}}/c)$，KV 驻留 $O(KV_{\text{total}}/c)$；Ulysses 每卡持有完整序列的 $n_h/c$ 个头，通信是两次 all-to-all。两者都不改变全局 $O(S^2)$。

## 手算示例：128K 序列、8 卡 CP

取 $S=131072$、$c=8$、$B=1$、$h=8192$、$n_h=64$、$d_h=128$、$n_{\text{kv}}=8$（$r=8$）、TP=8、BF16；模型 32 层、每层约 688M 参数（GQA+4 倍 MLP），用于线性层 FLOPs 对照。

**1. 每卡序列与基础字节**

$$
s=\frac{131072}{8}=16384,\qquad
V=2\times131072\times8192=2.147\ \text{GB},\qquad
KV_{\text{total}}=4\times131072\times8\times128=536.9\ \text{MB}.
$$

每卡 KV 分片 $536.9/8=67.1$ MB。

**2. Ring 与 all-gather KV**

Ring 每层每卡发送 $\frac78\times536.9=469.8$ MB，共 7 步、每步 67.1 MB；all-gather 发送量相同，但注意力期间驻留完整 $536.9$ MB，而 Ring 只需本地 $67.1$ MB 加在途块（单/双缓冲约 $134.2\text{–}201.3$ MB），单层瞬时少 $335.6\text{–}402.7$ MB。若反向保存各层 KV，32 层上 all-gather 完整 KV 为 $32\times536.9=17.2$ GB/卡，Ring 本地分片约 $2.15$ GB/卡，取舍见显存单元。

**3. Ulysses 通信量**

MHA 简化式 $4(c-1)V/c^2=939.5$ MB 在本例不适用。按 GQA 布局：

$$
C_{\text{QKV}}=\frac78\times 2\times16384\times(64+16)\times128
=\frac78\times335.5=293.6\ \text{MB},
$$

$$
C_{\text{O}}=\frac78\times\frac{2.147\ \text{GB}}{8}=\frac78\times268.4=234.9\ \text{MB},
\qquad C_{\text{Ulysses}}=528.5\ \text{MB}.
$$

与判据 $c/(r+1)=8/9=0.889$ 核对：$469.8/528.5=0.889$，Ring 每层少传约 58.7 MB（11%）。若为 MHA（$r=1$），$KV_{\text{total}}=4.295$ GB，Ring 发送 3.758 GB，而 Ulysses 仍为 939.5 MB，Ulysses 省 4 倍。

**4. 通信能否隐藏**

每卡每层因果注意力 FLOPs

$$
F_{\text{attn}}=\frac{2S^2h}{c}=\frac{2\times131072^2\times8192}{8}=35.18\ \text{TFLOP},
$$

按 300 TFLOPS 约 $117.3$ ms/层；平摊 8 个 KV 块，每步约 4.40 TFLOP、14.7 ms。Ring 每步 67.1 MB，$\beta=25$ GB/s 时 2.68 ms，占每步注意力 18%，可重叠；7 步全暴露也只有 18.8 ms（16%）。加线性层：每卡每层线性 FLOPs $=6\times688\text{M}\times16384\approx67.6$ TFLOP（约 225 ms），整层约 342.7 ms，通信占比约 5.5%。若跨机 $\beta=10$ GB/s，每层 Ring 通信 47.0 ms，不重叠时占整层 13.7%；块更小或 kernel 更慢时会从隐藏项变成主导项。

**5. 因果负载不均**

连续分块 $c=8$ 时最慢块为平均的 1.875 倍，效率 53.3%。最慢 rank 注意力 FLOPs $=35.18\times1.875=65.97$ TFLOP；含线性层整层 $=67.6+65.97=133.6$ TFLOP，对比均衡时 $67.6+35.18=102.8$ TFLOP，层时间增加约 30%。只算注意力损失是 46.7%，因为线性层不受因果不均影响；这解释了“因果不均拖慢一半”只在注意力绝对主导时才接近成立。ZigZag 配对后每 rank 两块工作量恒定，效率回到 1。

**6. CP 度与约束检查**

$c=16$：$s=8192$，Ring 每层发送 $(15/16)\times536.9=503.3$ MB（15 步、每步 33.55 MB），注意力每卡每层 17.59 TFLOP；但 $n_{\text{kv}}=8<16$，Ulysses 的 KV 头要 2 个 rank 共享、K/V 部分复制翻倍，故可行但更贵。$c=32$：$s=4096$，Ring 31 步、每步 16.8 MB，延迟与粒度开始不利，Ulysses 需 KV 复制 4 倍。$c=64$：$s=2048$ 到下限，通常不再加 CP，而是用 CP+PP 或激活检查点。对本例，128K 用 $c=8$ 的 Ring 最自然；若换 MHA 且 $c=8$ 在节点内 NVLink 域，Ulysses 仍有优势。

## 对比与权衡：实现谱系、拓扑与选型

| 方案 | 每卡每层发送字节 | KV 驻留与布局 | 关键约束 | 适用场景 |
| --- | --- | --- | --- | --- |
| all-gather KV | $\frac{c-1}{c}KV_{\text{total}}$ | 完整 $KV_{\text{total}}$ | $c\mid S$；实现简单 | 中短序列、KV 小、显存富余、快速原型 |
| Ring Attention | $\frac{c-1}{c}KV_{\text{total}}$ | 本地分片加 1–2 个在途块 | $c\mid S$；$c-1$ 步 p2p | GQA/MLA、跨节点、显存紧、大 $S$ |
| Ulysses | $\frac{2(c-1)}{c^2}V\left(1+\frac1r\right)$ | 完整 $S$ 乘本地 $n_{\text{kv}}/c$ 头 | $c\mid n_h$；$c\le n_{\text{kv}}$ 或复制 | MHA/小 $r$、节点内高 bisection 带宽 |
| 混合（Ulysses×Ring） | 节点内 all-to-all 加节点间环传 | 按两段分别估算 | 两级度数与头整除同时成立 | 多节点大集群、NVLink 域清晰 |

| 场景 | 默认选择 | 理由与核对点 |
| --- | --- | --- |
| 8:1 GQA，128K，跨节点，显存紧 | Ring，$c$ 取 8–16，ZigZag | $c/(r+1)<1$；KV 分片省显存；核对 p2p 带宽与块大小 |
| MHA，64 头，节点内 NVLink | Ulysses，$c\le n_{\text{kv}}=64$ | $c/(r+1)>1$；all-to-all 在 NVLink 域；核对临时缓冲 |
| MHA 跨节点、头数少 | Ring 或混合 | 跨节点 all-to-all 易拥塞；节点内 Ulysses、节点间 Ring |
| 变长/打包序列、掩码复杂 | Ring + 块级/文档掩码 | 序列切分天然处理不等长；Ulysses 需对齐统一 $S$ |
| 显存足够、快速验证 | all-gather KV | 代码最短、mask 最直接；$S$ 增大后显存先爆 |

**三步决策**：先算 $c/(r+1)$，小于 1 倾向 Ring、大于 1 倾向 Ulysses（只比字节）；再看拓扑，跨节点 all-to-all 多跳时 Ulysses 可能变慢；最后看显存与实现成本，需要 KV 降到 $1/c$ 选 Ring，对正确性最敏感且序列不长选 all-gather KV。最终用目标 $S$、真实网络与真实 mask 做微基准，测每层时间与显存峰值，而不是只按公式拍板。

## 常见误区、反例与失效条件

1. **误区：Ring 不保存完整 KV，所以通信量更小。** 两者每层每卡发送量都是 $(c-1)KV_{\text{total}}/c$；Ring 省的是 HBM 驻留与暴露时间，若带宽低或每步消息小，延迟暴露反而明显。
2. **误区：Ulysses 一定比 Ring 快。** 判据 $C_{\text{Ring}}/C_{\text{Ulysses}}=c/(r+1)$；$c=8,r=8$ 时 Ring 每层字节少 11%。Ulysses 的优势需要 MHA、头数充足与高 bisection 带宽同时成立。
3. **反例：Ulysses 只检查 $c\mid n_h$。** $n_h=64,n_{\text{kv}}=8,c=16$ 时 Q 头可均分，但 KV 头平均每 rank 只有 0.5 个，必须复制共享；若按 $n_{\text{kv}}/c$ 直接切片会得到错误的头数。复制后的显存/通信要重算。
4. **误区：因果注意力下序列切完就自动均衡。** 连续分块最慢块是平均的 $2-1/c$ 倍（$c=8$ 时 1.875），注意力效率仅 53.3%；只加 mask 不跳过全 mask tile 还会接近 2 倍计算。ZigZag/块调度与全局位置掩码是必需的。
5. **误区：CP 度越大越接近线性加速。** 每卡 FLOPs 按 $1/c$ 降，但通信步数、$\alpha$、更小的块 kernel 与 SP 通信都会递减扩展效率 $\eta_c=T_1/(cT_c)$；$s<2048$ 或跨机 all-to-all 时可能反升时间。
6. **误区：CP 把全局复杂度变成 $O(S^2/c)$。** 全局仍是 $O(S^2h)$，CP 只把每卡份额除以 $c$，总 GPU-seconds 不会因 CP 减少（忽略效率差异）；成本曲线仍含 $L^2$ 项，见 [长上下文吞吐与成本核算](unit:sys.train.longctx.throughput)。

**失效条件**：$S$ 不被 $c$ 整除且未 padding；Ulysses 不整除 $n_h$ 或 $c>n_{\text{kv}}$ 未复制；$s<2048$；跨节点 all-to-all 拥塞；慢卡使环上所有 rank 等待；因果均衡未实现或 mask 用了局部位置；滑动窗口/稀疏/文档打包 mask 破坏 Ring 的全局块假设；保存各层 KV 时仍按 Ring 分片估算 all-gather 峰值；CP/TP/PP 的设备映射或进程组顺序错位。

## 2024–2026 前沿、报告口径与开放问题

- **Context Parallelism（预印本，2024）**：报告百万 token 级序列的 CP 实现与负载均衡/通信优化；其 2024 预印本标题聚焦“可扩展百万 token 推理”，作为训练证据引用前需核对实验是训练还是推理、序列与并行配置（[Context Parallelism](source:context-parallel-2024)）。
- **USP（预印本，2024）**：统一 Ulysses 与 Ring 的混合序列并行，用节点内 all-to-all 加节点间环传同时利用两种互联；收益依赖 NVLink 域大小与网络拓扑（[USP](source:usp-2024)）。
- **Llama 3（技术报告/预印本，2024）**：多阶段训练（含长上下文阶段）把 CP 作为并行维度之一；具体 CP 度、序列长度与组合随阶段变化，不能抽出单一数字当作普适最优（[Llama 3](source:llama3-2024)）。
- **2026 年预印本**：Composable and Exact CP 主张百万 token 训练的可组合、精确 CP（[Composable CP](source:composable-cp-2026)）；Lightning CP 主张低开销 CP（[Lightning CP](source:lightning-cp-2026)）；AutoSP 走编译器自动序列并行（[AutoSP](source:autosp-2026)）。三篇均为 2026 年 arXiv 预印本，尚无同行评议与独立复现，标题/摘要中的“可组合、精确、低开销、自动”应按原文条件理解。

**读报告的核对清单**：模型与层数、GPU 型号与数量、序列长度及是否 packing/变长、CP 度及与 TP/PP/DP 的组合、每步全局 token 数或微批、精度、训练还是推理、MFU/HFU/吞吐定义与基线。扩展效率也不统一：强扩展常用 $\eta_c=T_1/(cT_c)$（同一全局批）；固定 GPU 数比较要换算；只报 tokens/s 提升而不报基线并行配置，无法判断提升来自 CP 还是 TP/PP/批大小。

**开放问题**：① MLA、滑动窗口、稀疏与文档打包 mask 下如何自动选 Ring/all-gather/Ulysses/混合与 CP 度；② 变长序列与变长打包行（NSP/BASP 等 2026 预印本针对的问题）如何与块级因果均衡统一调度；③ 跨节点 all-to-all 与环状 p2p 的拥塞控制与可预测性；④ CP 与 PP/TP/EP 的组映射、进程组顺序与网络 rail 的联合搜索；⑤ 报告如何统一 MFU/HFU、因果跳过与重算口径，使扩展效率可比较。

## 自测与面试追问

以下 5 题按概念、推导、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：Ring、all-gather KV 与 Ulysses 分别切什么、换什么、省什么？** Ring 沿序列切块并环传 KV，省 KV 驻留且可重叠；all-gather KV 也按序列切但先聚完整 KV，不省 KV 显存；Ulysses 互换序列维与头维（两次 all-to-all），每卡持有完整序列、本地部分头，省头数与序列分片，但要求头数整除并依赖高 bisection 带宽。

**2. 推导：为何 $C_{\text{Ring}}/C_{\text{Ulysses}}=c/(r+1)$？$c=8$、$n_h=64$、$n_{\text{kv}}=8$ 时谁省？** 两式相除化简得 $c/(r+1)$。$r=8$ 时 $8/9<1$，Ring 每层少约 11%；MHA $r=1$ 时比值 4，Ulysses 省 4 倍。若 $c=16>n_{\text{kv}}=8$，Ulysses 需 KV 复制，须按复制后头数重算。

**3. 计算：$S=131072$、$n_{\text{kv}}=8$、$d_h=128$、$B=1$、BF16、$c=8$，求 $KV_{\text{total}}$、每卡分片、Ring 每层发送与每步消息。** $KV_{\text{total}}=536.9$ MB，每卡 67.1 MB，Ring 每层 469.8 MB，7 步、每步 67.1 MB；$\beta=25$ GB/s 时每步 2.68 ms，每步注意力约 4.40 TFLOP（300 TFLOPS 下 14.7 ms），可重叠。

**4. 诊断：CP=8 时每层注意力时间为理论值的 1.8 倍，可能是什么原因？** 最可能是连续分块因果不均（1.875 倍，注意力效率 53.3%）；也可能没跳过全 mask 的上三角 tile（接近 2 倍）或 ZigZag 全局位置掩码写错。先看每 rank 块工作量与 mask 统计，再确认因果跳过与 ZigZag，最后看实际 tile 数与有效算力。线性层不受因果不均影响，所以整层倍率小于 1.8（本例含线性层约 1.3）。

**5. 设计：128K、64 头 GQA（$n_{\text{kv}}=8$）、跨 8 节点的 64 张 H100 怎么选？** 节点内 TP=8、节点间 CP=8（Ring，ZigZag），$s=16384$。Ring 每层每卡 469.8 MB，$c/(r+1)=8/9$ 使 Ring 比 Ulysses 便宜；跨节点 Ulysses 的 all-to-all 需经 IB 且通信 528.5 MB。核对 7 步 p2p 的 $\beta$（25 与 10 GB/s 使通信占比从 5.5% 变 13.7%）、ZigZag、每卡激活显存与各层 KV 是否保存。若换 MHA 且有节点内空闲 NVLink 域可改 Ulysses。

## 参考资料

- [Ring Attention with Blockwise Transformers for Near-Infinite Context](source:ring-attention)：同行评议（ICLR 2024）；序列分块、环状 KV 传递与块级注意力。
- [DeepSpeed Ulysses](source:deepspeed-ulysses)：预印本（2023）；all-to-all 序列维与头维转置。
- [Context Parallelism for Scalable Million-Token Inference](source:context-parallel-2024)：预印本（2024）；百万 token CP 实现与负载均衡；标题口径为推理。
- [USP: A Unified Sequence Parallelism Approach for Long Context Generative AI](source:usp-2024)：预印本（2024）；Ulysses 与 Ring 的混合统一。
- [The Llama 3 Herd of Models](source:llama3-2024)：技术报告（预印本，2024）；长上下文阶段与 CP 经验。
- [Composable and Exact Context Parallelism for Million-Token LLM Training](source:composable-cp-2026)：预印本（2026）；可组合、精确的百万 token CP。
- [Lightning Context Parallel](source:lightning-cp-2026)：预印本（2026）；低开销 CP。
- [AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism](source:autosp-2026)：预印本（2026）；编译器自动序列并行。

## 覆盖检查与边界

本单元覆盖 `sys.train.longctx.cp` 的全部要点：① Ring 分块传 KV 与 all-gather KV 的通信量、显存与重叠（$C$ 相同，区分驻留与暴露，给出重叠条件）；② Ulysses all-to-all 的代价与适用条件（GQA 精确 QKV、$c/(r+1)$ 判据、头整除与 KV 复制）；③ 因果负载均衡与 block-wise 计算（$2-1/c$ 推导、ZigZag、tile 跳过与对角浪费）；④ CP 度与 NVLink/IB、GQA/TP/PP 组合约束（含 CP 与 DP 的数据对齐）；⑤ 百万 token 报告的 CP 口径与扩展效率（训练/推理区分、$\eta_c$ 定义、核对清单、2024–2026 预印本条件化表述）。手算覆盖 128K 的每卡序列长度、Ring/Ulysses 通信、隐藏条件、负载不均层时间损失与 CP 度检查。

**边界**：SP 与 CP 的概念区分、SP 的逐 token 切分、Ring/Ulysses 一阶公式归 [序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp)，本单元不重讲 SP；激活与 FlashAttention 分块、逐层/$\sqrt{L}$/选择性重计算、CP 后 KV 与 all-gather 缓冲核算、CP+PP 微批与气泡归 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)；packing、文档边界、长度课程与短序列回退归 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)；含 $L^2$ 项的 FLOPs、重算与通信对 MFU/goodput 与每 token 成本的影响归 [长上下文吞吐与成本核算](unit:sys.train.longctx.throughput)；集合通信原语归 [集合通信与重叠](topic:sys.train.communication)；RoPE 与位置外推归 [位置编码与外推](topic:core.arch.position)；推理侧的 CP、KV 管理与调度归 [大模型推理系统](branch:sys.inf) 与 [KV 缓存与自回归解码](topic:sys.inf.kv)，本单元只讨论训练与 CP 机制。
