---
uid: sys.train.parallel.sp-cp
kind: unit
title: "序列并行与上下文并行（SP / CP）"
description: "区分 Megatron 序列并行与上下文并行：推导 SP 的激活切分、Ring Attention、all-gather KV 与 DeepSpeed-Ulysses 的通信量，计算因果掩码负载不均与 CP 度约束，并给出 32K/128K 序列手算。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

序列长度到 128K–百万 token 时，单卡先遇到的不是权重而是**激活与注意力中间量**：$B=1$、$S=131072$、$h=8192$ 的 BF16 激活张量就有 $131072\times8192\times2\approx2.15$ GB，十余个张量即可超过百 GB；注意力计算还随 $S^2$ 增长。TP 虽把隐藏维切成 $1/t$，但 LayerNorm、Dropout、残差在 TP 组内仍是完整序列复制，注意力也要看到完整上下文。因此需要沿**序列维**并行：Megatron SP 在 TP 组内把归一化/Dropout 区域按序列切开；上下文并行（CP）把序列切块分到多张卡，在注意力内交换 KV。

本单元回答：**SP 与 CP 各切什么、通信原语是什么、每卡搬多少 KV、因果掩码为何负载不均、CP 度受哪些约束？** 现象上：开 SP 后 LayerNorm 区域激活下降数倍但通信字节几乎不变；Ring Attention 用 $c-1$ 步环传 KV 块并重叠计算；Ulysses 用 all-to-all 把序列维换成头维，要求头数整除；朴素连续分块时最后一块的因果注意力计算量接近第一块两倍。

学完本单元，你应能：① 区分 SP、CP、TP 的切分对象与 SP 通信字节为何与 TP 同阶；② 推导 Ring、all-gather KV、Ulysses 的每层每卡通信量并比较 GQA/MLA 适配；③ 推导因果掩码连续分块负载比 $2-1/c$ 与 ZigZag 均衡；④ 写出 CP 度整除/拓扑约束与组合原则；⑤ 手算 32K/128K 的 SP 节省、CP 通信与可行性。

## 先修与直觉

先修包括 [注意力机制](topic:core.arch.attention)（多头、GQA/MLA、因果掩码与 $O(S^2)$）、[张量并行（TP）](unit:sys.train.parallel.tp)（列/行并行与隐藏维切分）、[集合通信与重叠](topic:sys.train.communication)（AllGather、ReduceScatter、All-to-All、点到点）以及 [显存管理与重计算](topic:sys.train.memory)（激活构成）。

直觉上，SP 像把逐 token 的“公共账本”（LayerNorm 输入、Dropout 掩码、残差）按 token 分给 TP 组内各卡保管，做矩阵乘时临时拼回；CP 像把一本书按章节分给多人，每人查自己章节但要读完整键值，Ring 依次传章节摘要并边传边算。边界：SP 依附 TP 组，不解决完整上下文问题；CP 必然有 KV 交换或 all-to-all，因果掩码使各段工作量不同，且 CP 只把每卡 FLOPs 除以 $c$，全局仍是 $O(S^2)$。

## 定义、符号与假设

设序列长度 $S$，微批大小 $B$，隐藏维 $h=n_h d_h$，查询头数 $n_h$，KV 头数 $n_{\text{kv}}$，每头维度 $d_h$，TP 度 $t$，CP 度 $c$。记 $V=2BSh$ 字节（完整 BF16 激活 $[B,S,h]$），$KV_{\text{total}}=4BS\,n_{\text{kv}}d_h$ 字节（一层完整 K、V），$\beta$ 为每卡有效通信带宽，$\alpha$ 为单次通信步骤延迟。**假设**：BF16 激活与 KV；忽略 dropout 掩码、位置编码、FP8 与 MLP 多矩阵；讨论单层注意力；Ring/Ulysses 通信量按每卡每层**前向**发送字节计。

**定义（SP）**：在 TP 组内把进入 LayerNorm/RMSNorm、Dropout、残差加法的激活沿序列维切成 $t$ 份，每卡保存 $S/t$ 个 token；列并行线性层前用 AllGather 恢复完整序列，行并行线性层后用 ReduceScatter 切回序列维。权重仍按 TP 切分，SP 不改变每层计算与总通信字节，只降低逐 token 区域复制激活。

**定义（CP）**：把序列切成 $c$ 份，第 $r$ 张卡持有 $S/c$ 个 token 的 QKV（及其梯度）；注意力在块级对完整序列计算，需要跨 rank 获取 KV 块。三类实现：① **All-gather KV**：每层每卡聚合完整 KV 后本地算，简单但 KV 显存不随 $c$ 降；② **Ring Attention**：沿环传递 KV 块，每步对当前 Q 块与收到块做块级注意力并累加输出，传输与计算重叠；③ **DeepSpeed-Ulysses**：两次 all-to-all 在序列并行与头并行（每卡完整 $S$、$n_h/c$ 个头）间转置，再按头并行做注意力。

## 推导：SP 的激活切分与 CP 的 KV 交换量

### SP 的激活节省与通信不变

TP 中 $X$ 在每个 rank 完整复制；行并行 AllReduce 得到完整 $h$ 维输出后，LayerNorm、Dropout、残差在每卡对完整 $[B,S,h]$ 操作，**逐 token 激活在 $t$ 张卡上各存一份**。SP 改为：行并行输出用 ReduceScatter 沿序列维切分，每卡只保留 $[B,S/t,h]$，LayerNorm/Dropout/残差在本地块完成，下一列并行前用 AllGather 拼回序列再按头维切分。逐 token 区域每卡激活从

$$
M_{\text{norm,no-SP}} \approx c_r\cdot 2BSh
\quad\longrightarrow\quad
M_{\text{norm,SP}} \approx c_r\cdot \frac{2BSh}{t},
$$

其中 $c_r$ 是该区域同时存活的激活张量数，降低约 $c_r\cdot 2BSh(1-1/t)$。通信方面：AllReduce 每卡发送 $2\frac{t-1}{t}V$；AllGather 与 ReduceScatter 各发送 $\frac{t-1}{t}V$，合计仍是

$$
C_{\text{SP,boundary}} = 2\frac{t-1}{t}V = C_{\text{AllReduce}}.
$$

因此 SP 是**激活显存优化**而非通信压缩：它把复制的逐 token 激活按 TP 度切分并拆 AllReduce 为 AllGather/ReduceScatter 便于重叠；注意力/MLP 内部激活本来就被 TP 切成 $1/t$，SP 的额外节省主要在 LayerNorm/Dropout/残差区域。具体融合与通信分组随 Megatron-Core 版本变化（[Megatron-LM 仓库](source:megatron-lm-repo)，开源项目，2025）。

### All-gather KV、Ring Attention 与 Ulysses

单层完整 KV 字节数 $KV_{\text{total}}=4BS n_{\text{kv}}d_h$。**All-gather KV**：每 rank 贡献 $KV_{\text{total}}/c$，环状 AllGather 每卡发送 $\frac{c-1}{c}KV_{\text{total}}$；完成后每卡持有完整 KV，KV 显存仍为 $KV_{\text{total}}$，不随 $c$ 下降。

**Ring Attention**：每卡持有本地 Q 块（$S/c$ token）与本地 KV 块，把 KV 块沿环传递 $c-1$ 步；每步把当前 KV 块发给下一个 rank、从上一个 rank 收到一个 KV 块，同时对“本地 Q × 收到 KV 块”做块级注意力并累加输出（在线 softmax 保证数值稳定）。每层每卡前向发送

$$
C_{\text{Ring}} = (c-1)\cdot \frac{KV_{\text{total}}}{c} = \frac{c-1}{c}KV_{\text{total}},
$$

与 all-gather KV 相同；区别是 Ring **不物化完整 KV**：任一时刻只保存本地 KV 块加一个在途块，KV 显存降到 $O(KV_{\text{total}}/c)$ 量级。代价是每层 $c-1$ 个串行步，块计算与传输可重叠，但通信大于计算时步时间受通信限制；$c$ 增大时每卡注意力计算按 $1/c$ 下降，环步与消息延迟增加。

**DeepSpeed-Ulysses**：不交换 KV，而交换布局：初始每卡有本地序列 $S/c$、全部 $n_h$ 个头（$[B,S/c,n_h,d_h]$）；第一次 all-to-all 按头维重分配，使每卡得到完整序列 $S$、$n_h/c$ 个头（$[B,S,n_h/c,d_h]$），本地对完整序列做注意力；输出再经反向 all-to-all 回到序列并行布局。第一次 all-to-all 发送本地数据的 $(c-1)/c$：若 Q、K、V 各为一个 $[B,S/c,h]$ 张量，本地 QKV 共 $3V/c$ 字节；第二次发送 $O$ 的 $(c-1)/c$，即 $V/c$ 字节。因此单层前向每卡发送

$$
C_{\text{Ulysses}} \approx \frac{c-1}{c}\left(\frac{3V}{c}+\frac{V}{c}\right)
= \frac{4(c-1)}{c^2}V.
$$

约束是 $c\mid n_h$（GQA 下还需 $c\mid n_{\text{kv}}$，否则复制 KV 头或非均匀切分）；KV 显存约 $KV_{\text{total}}/c$。取舍取决于 $n_{\text{kv}}$：MHA 时 $KV_{\text{total}}=2V$，Ring 每层发送 $\frac{c-1}{c}\cdot2V$（$c=8$ 约 $1.75V$），Ulysses 为 $0.4375V$，省约 4 倍；GQA 下 $KV_{\text{total}}$ 随 $n_{\text{kv}}/n_h$ 下降，Ring 更便宜，而 Ulysses 仍转置 QKV 与输出；MLA 的 KV 远小于 $2V$，更利于 Ring。

### 因果掩码的负载不均

因果注意力中位置 $q$ 只能看键 $0,\dots,q$。设 $S$ 连续切成 $c$ 块、每块 $s=S/c$，块号 $i=0,\dots,c-1$。块 $i$ 内所有查询的可见键数之和为

$$
W_i = \sum_{q=is}^{(i+1)s-1}(q+1)
= s^2\left(i+\frac{1}{2}\right)+O(s).
$$

$W_i\propto i+\tfrac12$；平均块工作量 $\bar W\propto \frac{c}{2}$。最大块与平均块的比值

$$
\frac{\max_i W_i}{\bar W} \approx \frac{c-1+\tfrac12}{c/2} = \frac{2c-1}{c} = 2-\frac{1}{c}.
$$

$c=8$ 时该比值为 $1.875$：最后一块计算量接近平均的 1.9 倍，第一块只有约 0.125 倍；同步 CP 中所有 rank 等最慢块，吞吐被拖低近一半。**ZigZag/双块配对**让第 $i$ 张卡同时负责第 $i$ 块与镜像的第 $c-1-i$ 块，两块可见键总数 $\propto (i+\tfrac12)+(c-1-i+\tfrac12)=c$，与 $i$ 无关，各 rank 负载均衡；实现上还需保证块级掩码与在线 softmax 累加顺序正确（[Context Parallelism](source:context-parallel-2024)，预印本，2024）。

### CP 度约束与组合

- **整除**：$S$ 需被 $c$ 整除（或 padding）；Ulysses 要求 $c\mid n_h$，GQA 下还需 $c\mid n_{\text{kv}}$ 或复制 KV 头；Ring/all-gather KV 无 KV 头整除要求。
- **块与拓扑**：$S/c$ 不能太小（否则内核小、Ring 步数多、延迟高）；Ring 每层 $c-1$ 次点对点，Ulysses 为两次 all-to-all（需高 bisection 带宽），CP 组应落在高带宽域。
- **组合**：CP 与 TP 正交（TP 切隐藏/头，CP 切序列），可同时用（节点内 TP=8、节点间 CP=8）；CP 与 PP 也正交，DP 负责数据/状态分片，构成 4D/5D 组合；Llama 3 报告给出长上下文阶段 CP 组合经验（[Llama 3](source:llama3-2024)，技术报告，2024）。

## 机制、伪代码与复杂度

```text
输入: 每 rank r 持有 Q_r (S/c × d_h)、本地 K_r, V_r;
      环邻居 next=(r+1) mod c, prev=(r-1) mod c
1  O_r ← 0; m_r ← -∞; l_r ← 0
2  K_blk ← K_r; V_blk ← V_r
3  for step = 0..c-1:
4      异步发送 (K_blk, V_blk) 给 next; 从 prev 接收下一块
5      S_blk ← Q_r K_blk^T / sqrt(d_h)  (按全局位置施加因果/padding 掩码)
6      用在线 softmax 更新 m_r, l_r, O_r
7      if step < c-1: 等待接收完成, K_blk,V_blk ← 收到块
8  return O_r / l_r
```

Ulysses 流程：本地算 QKV → all-to-all 转成 $[B,S,n_h/c,d_h]$ → 本地注意力 → all-to-all 回 $[B,S/c,n_h,d_h]$ → 输出投影。**复杂度**：Ring 每卡每层时间 $O(S^2/c)$、通信 $O(c)$ 步、KV 显存 $O(KV_{\text{total}}/c)$、前向发送 $O(\frac{c-1}{c}KV_{\text{total}})$；Ulysses 每卡注意力 FLOPs 为总量 $1/c$、KV 显存约 $KV_{\text{total}}/c$、前向 all-to-all 发送 $4(c-1)/c^2V$。

## 手算示例：32K 序列、8 卡 CP

取 $S=32768$、$B=1$、$h=8192$、$n_h=64$、$d_h=128$、$n_{\text{kv}}=8$、$c=8$、BF16。

**1. 基础字节**：$V=2\times32768\times8192=536{,}870{,}912$ B $\approx536.9$ MB；$KV_{\text{total}}=4\times32768\times8\times128=134{,}217{,}728$ B $\approx134.2$ MB。若为 MHA（$n_{\text{kv}}=64$），$KV_{\text{total}}=4\times32768\times8192=1.074$ GB，是 GQA 的 8 倍。

**2. 每层每卡前向通信**：Ring/all-gather KV（GQA）为 $\frac{7}{8}\times134.2=117.4$ MB；MHA 为 $\frac{7}{8}\times1.074=939.5$ MB；Ulysses（QKV+O）为 $\frac{4\times7}{64}\times536.9=234.9$ MB。

**3. 注意力计算与通信比例**：每层全模型注意力 FLOPs 近似 $4S^2h=4\times32768^2\times8192=35.18$ TFLOP；分到 8 卡，每卡每层约 4.398 TFLOP。300 TFLOPS 时注意力计算约 14.7 ms/层；50 GB/s 时 Ring 通信 $117.4/50=2.35$ ms/层，约 16%，可重叠；Ulysses 通信 $234.9/50=4.70$ ms，约 32%。

**4. 128K 与 SP**：$S=131072$、$h=8192$、$B=1$、TP=8 时单个 $[B,S,h]$ BF16 激活约 2.15 GB；若逐 token 区域每层 4 个复制张量，无 SP 每层激活约 8.59 GB，开 SP 后降为 1.07 GB，单层省约 7.51 GB，32 层约省 240 GB。CP=8 时本地序列 16384，GQA 下 $KV_{\text{total}}=4\times131072\times1024=536.9$ MB，Ring 每层每卡发送 469.8 MB；每卡每层注意力约 $4\times131072^2\times8192/8=70.36$ TFLOP（300 TFLOPS 时约 234.5 ms/层）。

## 对比与权衡：SP、all-gather KV、Ring 与 Ulysses

| 方案 | 切分对象 | 前向通信/层/卡 | KV 或激活内存 | 约束 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| SP（Megatron） | TP 组内序列维（norm/dropout/残差） | AllGather+ReduceScatter，合计约 $2(t-1)/tV$ | 逐 token 区域激活 $1/t$；KV 不变 | 依附 TP，$S$ 可被 $t$ 整除 | 与 TP 配套，降激活复制 |
| All-gather KV | 序列块 | $\frac{c-1}{c}KV_{\text{total}}$ | 每卡完整 KV | $c\mid S$；简单 | 短/中序列，KV 小或显存足够 |
| Ring Attention | 序列块 + 环传 KV | $\frac{c-1}{c}KV_{\text{total}}$ | 约 $KV_{\text{total}}/c$ + 在途块 | $c\mid S$；每层 $c-1$ 步 p2p | GQA/MLA 小 KV，跨机 p2p 可用 |
| Ulysses | 序列↔头维转置 | $\frac{4(c-1)}{c^2}V$ | 完整序列的 $1/c$ 头 | $c\mid n_h$，GQA 需 $c\mid n_{\text{kv}}$ 或复制 | MHA 头多、高 bisection 带宽 |

**选型看三点**：$KV_{\text{total}}/V$（MHA 时 Ulysses 省约 4 倍；GQA/MQA/MLA 下 Ring 的 KV 更小且无头数整除约束）、拓扑（Ring p2p 环跨机更友好，Ulysses all-to-all 节点内高效但跨机受 bisection 限）、显存（Ulysses 每卡完整序列 KV/分头，Ring 只存本地块+在途块）。SP 与 CP 可叠加（节点内 TP+SP、节点间 CP），再叠 PP/DP 构成完整组合；端到端长上下文训练归 [长上下文训练系统](topic:sys.train.longctx)。

## 常见误区、反例与失效条件

1. **误区：SP 与 CP 是一回事。** SP 依附 TP 组，只在逐 token 区域把序列切到 TP rank；CP 是独立序列并行维，沿序列切块并在注意力内交换 KV。把 SP 当成已做 CP 会导致序列变长时 KV 与注意力显存仍爆。
2. **误区：SP 降低通信量。** SP 用 AllGather+ReduceScatter 替代 AllReduce，每卡发送仍为 $2(t-1)/tV$；它降低逐 token 激活复制并让通信更易重叠，按通信字节评估没有收益。
3. **误区：Ring 不存完整 KV，所以通信量为零或更小。** Ring 每层仍沿环传 KV 块 $c-1$ 步，每卡发送 $\frac{c-1}{c}KV_{\text{total}}$，与 all-gather 同量级；它省的是 KV 显存并通过重叠隐藏延迟。带宽有限或消息太小时，$c-1$ 步延迟会主导。
4. **误区：Ulysses 一定比 Ring 快。** Ulysses 每层两次 all-to-all，通信量 $4(c-1)/c^2V$；MHA 且 $c\mid n_h$、节点内带宽高时占优，但 GQA/MLA 下 Ring 的 KV 更小（例中 117.4 MB 对 234.9 MB），跨机 all-to-all 的 bisection 常成瓶颈。
5. **误区：因果掩码只让注意力稀疏，不影响并行效率。** 连续分块下最后一块计算量约为平均的 $2-1/c$ 倍（$c=8$ 时 1.875 倍），同步 CP 被最慢块拖住，不做均衡有效并行度可降到约 53%；必须用 ZigZag/双块配对或块级调度均衡。
6. **误区：CP 把 $O(S^2)$ 变成 $O(S^2/c)$ 的算法复杂度。** CP 只把每卡 FLOPs 除以 $c$，总注意力计算仍是 $O(S^2h)$；每卡仍需处理完整序列长度上的块交互，需结合 FlashAttention 分块、稀疏/滑窗、线性/状态空间架构与重计算（见 [高效序列建模与长上下文架构](topic:core.arch.efficient)）。

**失效条件**：$S$ 不被 $c$ 整除且未 padding 时块边界错位；Ulysses 的 $c$ 不整除 $n_h$ 或 KV 头时需复制 KV；$S/c<1024$ 时内核效率差、Ring 延迟高；跨机 all-to-all 拥塞或慢卡让所有 rank 等待；CP 与 TP/PP 的组映射冲突产生多余跨组通信；滑动窗口/稀疏注意力下 Ring 的掩码与局部性假设需重新核对。

## 2024 年后的前沿与开放问题

- **Ring Attention 与 Ulysses**：Ring 把序列分块并在环上传 KV，配合块级注意力与在线 softmax 处理因果掩码（[Ring Attention](source:ring-attention)，ICLR 2024 同行评议）；Ulysses 以 all-to-all 在序列与头并行间转置（[DeepSpeed Ulysses](source:deepspeed-ulysses)，预印本，2023）。
- **百万 token CP 与工业实践**：Context Parallelism 报告百万 token 级 CP 实现与负载均衡（[Context Parallelism](source:context-parallel-2024)，预印本，2024）；Llama 3 报告给出长上下文阶段 CP 经验（[Llama 3](source:llama3-2024)，技术报告，2024）。
- **2026 年新方向**：可组合/精确 CP、编译器自动序列并行（AutoSP）与低开销 CP（Lightning CP）等预印本（2026）探索降低因果掩码/通信开销与自动并行，尚需同行评议与独立复现。

开放问题：① GQA、MLA、滑动窗口下如何自动在 Ring、all-gather KV、Ulysses 间选择并确定 CP 度？② 因果负载均衡能否与稀疏掩码、变长 packing 统一处理？③ 百万 token 中 CP 通信与重算成本如何与数据课程、激活压缩联合优化？④ CP 与 TP/PP/EP 的 4D/5D 组合如何自动搜索拓扑映射（见 [训练框架](topic:sys.train.frameworks)）？⑤ 跨机 all-to-all 与环状 p2p 的拥塞控制。

## 自测与面试追问

5 道自测（非企业真题），按概念、推导、计算、负载均衡与设计排列：

**1. 概念：SP 与 CP 的区别？各依赖什么通信？** SP 依附 TP 组，在逐 token 区域切序列，以 AllGather 与 ReduceScatter 代替 AllReduce，字节与 TP 同阶；CP 沿序列切 $c$ 块，在注意力内通过 all-gather KV、Ring 或 Ulysses all-to-all 交换。SP 不减少注意力对完整上下文的需求，CP 才分摊序列维注意力与 KV。

**2. 计算：$S=8192$、$h=8192$、$B=1$、BF16、TP=8，逐 token 区域每层 4 个复制激活张量，SP 每层省多少？通信变化？** 单个 $[B,S,h]$ 张量 $8192\times8192\times2=134.2$ MB；4 个 536.9 MB/层；SP 后 $536.9/8=67.1$ MB，单层省 469.8 MB，32 层约 15.0 GB。AllGather+ReduceScatter 合计仍 $2(t-1)/tV$，总字节不变。

**3. 计算：$S=32768$、$h=8192$、GQA $n_h=64$、$n_{\text{kv}}=8$、$c=8$、BF16，Ring 与 Ulysses 每层每卡前向发送量？** $V=536.9$ MB，$KV_{\text{total}}=134.2$ MB；Ring 为 $\frac{7}{8}\times134.2=117.4$ MB；Ulysses 为 $\frac{4\times7}{64}\times536.9=234.9$ MB。MHA 时 Ring 变 939.5 MB，Ulysses 不变。

**4. 推导：$c=8$ 连续分块因果负载不均多严重？如何均衡？** 块 $i$ 工作量 $\propto i+\frac12$，平均 $\propto4$，最大 $7.5$，比值 1.875；最早块只有平均的 0.125。ZigZag 将块 $i$ 与 $c-1-i$ 配给同一 rank，总工作量 $\propto c$ 恒定。

**5. 设计：128K 序列、64 张 80 GB 卡（8 节点×8 卡），$h=8192$、32 层、GQA 64/8 头如何组合？** 节点内 TP=8、节点间 CP=8，每 rank 隐藏维 1/8、本地序列 16384 token；GQA $KV_{\text{total}}\approx536.9$ MB，Ring 每层每卡发送约 469.8 MB；每卡每层注意力约 70.4 TFLOP（300 TFLOPS 时约 234 ms/层），跨机 25 GB/s 时 Ring 通信约 18.8 ms/层。风险：线性投影与激活仍按完整序列在 CP 组内流动，需结合 SP、检查点与重算；128K 单层激活无 CP/SP 约 25.8 GB（$c_r=12$）；Ring 跨机 p2p 避免与 TP/DP 共享瓶颈。建议先用 CP=8+TP=8+SP 做微基准，比较 Ring/Ulysses 每层时间与激活峰值。

## 参考资料

- [Ring Attention](source:ring-attention)：同行评议（ICLR 2024）；序列分块、环状 KV 传递与块级注意力。
- [DeepSpeed Ulysses](source:deepspeed-ulysses)：预印本（2023）；all-to-all 序列↔头维转置与超长序列训练。
- [Context Parallelism](source:context-parallel-2024)：预印本（2024）；百万 token 级 CP 实现与负载均衡。
- [Llama 3](source:llama3-2024)：技术报告（2024）；长上下文阶段 CP 与整体并行组合。

## 覆盖检查与边界

本单元覆盖 `sys.train.parallel.sp-cp` 的全部要点：① Megatron SP 在 RMSNorm/Dropout 处沿序列维切分、配合 TP 减少激活复制，且通信字节与 TP 同阶；② Ring Attention 沿序列分块、传 KV 块时重叠计算，给出通信与显存模型；③ DeepSpeed-Ulysses 用 all-to-all 互换序列维与头维、支持超长序列及其整除约束；④ CP 的 all-gather KV/Ring/Ulysses 三类实现、因果掩码负载不均与 CP 度/拓扑约束。边界：SP/CP 只管序列维切分与 KV 交换；[层内切分](unit:sys.train.parallel.tp)、[数据与状态](unit:sys.train.parallel.dp)、[层间流水](unit:sys.train.parallel.pp)、[专家路由](unit:sys.train.parallel.ep) 各有归属；长上下文数据与重计算归 [长上下文训练系统](topic:sys.train.longctx) 与 [显存管理与重计算](topic:sys.train.memory)，通信算法归 [集合通信与重叠](topic:sys.train.communication)。
