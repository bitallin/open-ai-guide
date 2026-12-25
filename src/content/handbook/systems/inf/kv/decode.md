---
uid: sys.inf.kv.decode
kind: unit
title: "Prefill、Decode 与 KV cache 生成"
description: "从 prefill/decode 两阶段的计算与访存特征出发，推导 KV cache 字节数、算术强度与 TTFT/TPOT 组成，用手算定位延迟瓶颈。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个大语言模型请求可以拆成两件极不相同的工作：先把整段提示读进去，再一个 token 一个 token 地写答案。若每一步解码都从头计算历史 token 的键和值，第 $t$ 步的注意力代价会随已生成长度增长，整段生成的累计代价会多出一个随上下文增长的因子（量级约 $O(m(n+m)^2)$）；把历史 $K,V$ 存下来（KV cache）后，每步注意力变成对缓存的读取，生成降为 $O(mn)$ 量级。缓存把“重复计算”换成了“存储与搬运”，于是推理系统多了一个随上下文和并发线性增长的状态，也多了显存容量和带宽两条硬约束。

在真实服务中，这个差异非常直接。同样的 GPU 上，长提示 prefill 往往能把矩阵单元跑起来，而 batch 为 1 的 decode 每生成一个 token 都要读一遍全部权重与历史 KV，算力单元大量时间在等 HBM。只看总 FLOPs 会把 decode 误判为“计算很重”，只看显存又会忽略短提示场景下启动与权重读取的开销。本单元把两阶段放进同一套算术强度与时间下界框架，回答四个问题：输入输出与并行度如何变化；各自的时间下界是什么；KV cache 每个 token 占多少字节、什么时候写入；TTFT 与 TPOT 分别由哪些环节拼成。

学完本单元，你应能：

1. 说清 prefill 与 decode 的输入、并行维度、输出与缓存写入时机，并画出带 KV cache 的生成流程。
2. 推导 prefill 注意力 $O(n^2 d)$ 与 decode 注意力 $O(nd)$ 的 FLOPs，计算两阶段的访存量与算术强度，解释长提示/大 batch 何时 compute-bound、短提示/小 batch 何时受内存或启动限制，以及 decode 为何通常 memory-bound。
3. 写出每 token 每层 KV 字节公式 $2\times n_{\mathrm{kv\_heads}}\times d_{\mathrm{head}}\times b$ 与全模型总量，并说明每项符号的单位与假设。
4. 给出 TTFT、TPOT 与端到端延迟的组成式，区分排队、prefill、网络、调度与 decode 内核开销各自影响哪个指标。
5. 在手算模型中判断瓶颈、估算 token 速率下界，并识别“prefill 永远算力受限”“decode 慢等于 FLOPs 多”等误区。

## 先修与直觉

本单元需要的先修是 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv) 中的因果掩码与 $O(n^2d)$ 复杂度、[MHA→MQA→GQA→MLA 的 KV 压缩路线](unit:core.arch.attention.variants) 中 KV 头数 $n_{\mathrm{kv}}$ 的含义，以及 [Roofline 与算术强度](unit:sys.hw.gpu.roofline) 的 $\min(P_{\mathrm{peak}},\ B_{\mathrm{peak}}\times I)$ 上界。若想进一步看 decode 内核如何读取分页 KV、怎样做 split-KV，可接着读 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)；本单元停在系统级的阶段划分与容量/带宽模型，不展开线程与分块。

直觉上，prefill 像**一次性批改整班试卷**：所有题目（提示 token）同时摊开，矩阵很大，算术操作多，擅长使用 GPU 的大矩阵乘单元；decode 像**每写一个字都要重新翻一遍越来越厚的档案**：新写的字只带来一行查询，但要从档案里读出所有旧键值，写下的新键值只有很少一点，绝大部分时间花在“翻档案”（读字节）而不是“推理”（算术）上。缓存档案本身就是 KV cache：prefill 把提示对应的全部档案页写好，decode 每步读旧页、在末尾添一页。

直觉有两个边界。第一，“prefill 是算力受限”只在提示较长或 batch 较大时成立；短提示时权重读取、kernel 启动、采样与调度占比上升，时间下界可能由内存甚至固定开销决定。第二，“decode 是带宽受限”是对常规模型与批量而言；如果 KV/权重量化改变字节数、或者 batch 与上下文增大到注意力计算占比提高，算术强度会变化，需要回到公式重算，不能把直觉当定理。类似地，TTFT 与 TPOT 也不只由 GPU 内部决定，排队与网络可以主导端到端体验。

## 定义、符号与假设

**定义（prefill）**：给定提示 token 序列 $x_1,\dots,x_n$，模型一次并行计算全部 $n$ 个位置的隐状态与 logits，并在每层生成对应的键、值写入缓存。因果掩码保证位置 $i$ 只看到 $j\le i$；prefill 结束时得到第一个输出 token 的分布，并完成 $n$ 个 token 的 KV 写入。

**定义（decode）**：在自回归循环中，第 $t$ 步只输入上一步生成的 1 个 token，计算它的查询、键、值，把新键值追加到缓存末尾，再让查询读取包含当前 token 在内的全部缓存键值并生成下一个 token。若输出长度为 $m$，decode 执行约 $m-1$ 步（第一步的 logits 也可由 prefill 提供）。

**定义（KV cache）**：每层保存编码后的 $K$ 与 $V$ 张量，供后续 decode 步复用；不保存注意力权重或中间激活。GQA/MQA 下每个 KV 头被若干查询头复用，但缓存中的头数按 $n_{\mathrm{kv}}$ 计。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $L$ | Transformer 层数 | 层 |
| $n_q$ | 查询头数 | 个 |
| $n_{\mathrm{kv}}$ | KV 头数 | 个；MHA 为 $n_q$，MQA 为 1 |
| $d_h$ | 头维度，假设 $d_k=d_v=d_h$ | 元素/头 |
| $b$ | 每个缓存元素的字节数 | B；FP16/BF16 为 2，FP8/INT8 为 1 |
| $n$ | 提示 token 数 | token |
| $s$ | 某一 decode 步的上下文长度（含历史） | token |
| $m$ | 生成 token 数 | token |
| $B$ | 批大小或并发序列数 | 条 |
| $P$ | 模型参数量 | 个 |
| $b_w$ | 权重每参数字节数 | B；BF16 为 2 |
| $t_{\mathrm{comp}},t_{\mathrm{mem}}$ | 计算下界与访存下界 | s 或 ms |

**假设与硬件口径**：除特别说明，假设各层同构、$d_k=d_v=d_h$、缓存不共享、不计分页元数据与量化 scale；FLOPs 按一次乘加计 2 FLOP，注意力只计 $QK^\top$ 与 $AV$ 两个矩阵乘，忽略 softmax、掩码、逐元素与采样开销；因果掩码下有效查询—键对约为 $n(n+1)/2$。第 5 节的算例采用 [Roofline 与算术强度](unit:sys.hw.gpu.roofline) 表 1 的 A100 SXM 80GB 口径：FP16/BF16 稠密 312 TFLOP/s、HBM2e 2.039 TB/s（拐点约 153 FLOP/B），模型取 8B 级配置；这些数字是算例假设与理想上界，不是对所有 GPU/引擎的实测承诺。

## 机制推导与流程

### Prefill 的计算量与算术强度

对 $n$ 个 token 的一次前向，线性层与 MLP 的乘加量近似与 token 数成正比。每个 token 经过全部参数约需 $2P$ FLOPs，因此 $n$ 个 token 的线性部分为 $2Pn$。注意力部分则随 $n^2$ 增长：单层、单头做 $QK^\top$ 需要约 $2n^2d_h$ FLOPs（非因果），$AV$ 同理；有 $n_q$ 个头与 $L$ 层，非因果注意力约 $4L n_q n^2 d_h$。因果掩码只保留约一半的查询—键对，故常用估计为

$$
F_{\mathrm{prefill}} \approx 2Pn + 2L\,n_q\,n^2 d_h .
$$

这里第二项来自 $QK^\top$ 与 $AV$ 各约 $L n_q n^2 d_h$；当 $n\gg d_h$ 时它随 $n^2 d_h$ 增长，最终超过线性部分。短提示时 $2Pn$ 仍可能占主导，但注意 $2Pn$ 正比于 $n$，而每 token 的权重读取 $Pb_w$ 不随 $n$ 增长，所以当 $n$ 增大时权重流量被摊薄，算术强度会上升。

最小 HBM 流量可粗略写成“权重读一次、缓存写一遍”（忽略激活与非融合中间量）：

$$
V_{\mathrm{prefill}} \approx P b_w + B\,n\,m_{\mathrm{KV}},
$$

其中 $m_{\mathrm{KV}}$ 是全模型每 token 的 KV 字节数（下一小节推导）。于是 batch 为 1 时的算术强度为

$$
I_{\mathrm{prefill}} \approx
\frac{2Pn + 2L n_q n^2 d_h}{P b_w + n\,m_{\mathrm{KV}}}.
$$

当 $n$ 较小时，分子线性项主导、分母接近 $Pb_w$，BF16 下 $I\approx 2n/b_w=n$ FLOP/B；需要 $n$ 接近或超过硬件拐点，线性部分才可能转为 compute-bound。当 $n$ 很大时，$n^2d_h$ 项使算术强度迅速抬高，长提示/大 batch 的 prefill 更容易进入 compute-bound 区域。时间下界为

$$
t_{\mathrm{prefill}} \ge \max\!\left(\frac{F_{\mathrm{prefill}}}{P_{\mathrm{peak}}},\ \frac{V_{\mathrm{prefill}}}{B_{\mathrm{peak}}}\right).
$$

这个下界是理想化的：短提示时逐层 kernel 启动、Softmax、掩码、采样与调度都可能让实际时间高于它；若用分块/融合内核，激活读写与 KV 写入还会改变流量。第 5 节的手算表明，同一个 8B 模型在 A100 口径下，$n=128$ 的 prefill 算术强度略低于拐点，而 $n=2048$ 已高出拐点一个数量级。

### Decode 的访存量与算术强度

Decode 每一步每个序列只产生 1 个查询 token，但必须让这个查询读取上下文中全部 $s$ 个历史键值。单层、单序列的注意力 FLOPs 为

$$
F_{\mathrm{attn,dec}} = 4\,L\,n_q\,s\,d_h ,
$$

其中 $QK^\top$ 与 $AV$ 各贡献 $2L n_q s d_h$；线性与 MLP 部分对每个序列仍约 $2P$。因此 batch 为 $B$、每条序列上下文为 $s$ 时，单步总 FLOPs 与 KV 读取字节分别为

$$
F_{\mathrm{step}} \approx 2PB + 4B L n_q s d_h,\qquad
V_{\mathrm{step}} \approx P b_w + B s\,m_{\mathrm{KV}}.
$$

权重在一次 GEMM 中可被 $B$ 个 token 复用，理想情况下只从 HBM 读一次；KV 则随 $B\cdot s$ 线性增长。把两者相除可得 batch 为 1 时的算术强度约为

$$
I_{\mathrm{decode}}(B=1) \approx
\frac{2P+4L n_q s d_h}{Pb_w+s\,m_{\mathrm{KV}}}
\sim \frac{2}{b_w}=1\ \text{FLOP/B}\quad(\text{BF16}),
$$

因为 KV 字节通常只占权重字节的一小部分。即使只考虑注意力本身，$I_{\mathrm{attn}}=2n_q/(n_{\mathrm{kv}}b)$，GQA-8、BF16 时仅约 4 FLOP/B，仍远低于现代 GPU 的拐点。随着 $B$ 增大，权重被摊薄，算术强度上升，但当 $B\to\infty$ 时它趋于一个有限值：

$$
I_{\mathrm{decode}}(B\to\infty) \approx
\frac{2P+4L n_q s d_h}{s\,m_{\mathrm{KV}}},
$$

$B\to\infty$ 时权重项 $Pb_w$ 只读一次并被 $B$ 摊薄，取极限后分母只剩每步新增的 KV 字节 $Bs\,m_{\mathrm{KV}}$（除以 $B$）。对 8B 模型、$s=4096$ 约为 34 FLOP/B，仍低于 A100 的 153 FLOP/B。这说明在该配置下，decode 从 batch 1 到较大批量都主要受 HBM 带宽限制：**每步时间下界近似由“权重字节 + 全部 KV 字节”除以带宽决定**，而不是由 Tensor Core 算力决定。相应 token 速率上界为 $B/t_{\mathrm{step}}$，其中

$$
t_{\mathrm{step}} \ge \max\!\left(\frac{F_{\mathrm{step}}}{P_{\mathrm{peak}}},\ \frac{V_{\mathrm{step}}}{B_{\mathrm{peak}}}\right).
$$

当然，这个结论依赖模型结构、精度与形状。若权重与 KV 被量化、$n_{\mathrm{kv}}$ 更少或 batch/上下文极大，算术强度会改变；内核启动、采样与调度也可能在小 batch 时成为不可忽略的固定成本。无论怎样，先算 $F$ 与 $V$ 再比较两个下界，比直接下“decode 一定慢在算力”的结论可靠。

### KV cache 的生成、字节口径与伪代码

对 MHA/GQA/MQA，每层每 token 要存 $K$ 与 $V$ 两个张量，每个张量有 $n_{\mathrm{kv}}$ 个头、每头 $d_h$ 个元素；设每个元素 $b$ 字节，则**每 token 每层**的 KV 字节为

$$
m_{\mathrm{layer}} = 2\times n_{\mathrm{kv\_heads}}\times d_{\mathrm{head}}\times b\ \mathrm{B}.
$$

乘以层数得到全模型每 token 的 KV 大小：

$$
m_{\mathrm{KV}} = 2L\,n_{\mathrm{kv}}\,d_h\,b\ \mathrm{B/token},
\qquad
M_{\mathrm{KV}}(s,B) = m_{\mathrm{KV}}\,s\,B\ \mathrm{B}.
$$

因子 2 来自 $K$、$V$ 两份张量，漏掉会把容量算小一半；$s$ 是当前序列长度，$B$ 是并发序列数。分页页表、对齐、量化 scale 与激活不在这个公式内。以 8B 级 GQA-8、BF16 配置为例：$L=32$、$n_{\mathrm{kv}}=8$、$d_h=128$、$b=2$，每层每 token 为 $2\times8\times128\times2=4{,}096$ B＝4 KiB，全模型每 token 为 $32\times4096=131{,}072$ B＝128 KiB；4K 上下文即 512 MiB。公式与第 5 节的手算一致。

下面的伪代码强调两阶段与缓存的交互；真实引擎会把批处理、分页与内核调度放到循环里，本单元只保留阶段骨架。

```text
输入: 提示 token p[1..n]，模型 M（L 层），最大输出 m_max
输出: 生成 token y[1..m]，以及每层 KV 缓存
1  KV ← 空缓存，逻辑形状 [L, 2, n_kv, 0, d_h]
2  # Prefill：并行处理全部提示
3  h ← Embed(p)
4  for l = 1..L:
5      计算全部 n 个位置的 q,k,v
6      把 k,v 写入 KV[l]（此时长度变为 n）
7      做因果注意力与 FFN，得到新的 h
8  y[1] ← Sample(LMHead(h[n]))
9  # Decode：每步只输入 1 个 token
10 for t = 2..m_max:
11      x ← Embed(y[t-1])
12     for l = 1..L:
13         计算当前 token 的 q,k,v
14         把 k,v 追加到 KV[l]（长度 n+t-1）
15         a ← softmax(q · K_l[1..n+t-1]^T / sqrt(d_h))
16         o ← a · V_l[1..n+t-1]
17         经过 FFN 更新隐状态
18     y[t] ← Sample(LMHead(h))
19     if y[t] 为结束符: break
20 return y[1..m]

时间复杂度: prefill O(nP + L·n_q·n^2·d_h)
            每步 decode O(P + L·n_q·(n+t)·d_h)
空间复杂度: KV 缓存 O(L·n_kv·(n+m)·d_h·b)
```

图中没有写 prefill 的 KV 是否复用：若系统开启 [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix)，第 2–8 行可跳过已命中的前缀块，只对后缀做 prefill，这一优化改变 prefill 的实际长度，而不改变 decode 每步读取全部历史 KV 的本质。

### TTFT 与 TPOT 的构成

服务指标把两阶段的代价映射到用户体验。[vLLM 指标文档](source:vllm-metrics-doc) 把首 token 延迟（TTFT，time to first token）、每输出 token 时间（TPOT，time per output token）与端到端延迟分别记录，并暴露排队、prefill、decode 三个阶段的耗时。对一次从到达到流式返回的请求，可写成

$$
\mathrm{TTFT} \approx W_{\mathrm{queue}} + W_{\mathrm{sched}} + T_{\mathrm{prefill}}(n,B) + T_{\mathrm{sample}} + T_{\mathrm{net}},
$$

其中 $W_{\mathrm{queue}}$ 是等待调度与准入的时间，$W_{\mathrm{sched}}$ 是批处理/分块/抢占带来的调度与启动时间，$T_{\mathrm{prefill}}$ 是上述计算/访存下界对应的时间，$T_{\mathrm{net}}$ 包含首 token 序列化、传输与前端处理。并发高时 $W_{\mathrm{queue}}$ 可能远大于 prefill；分块 prefill（chunked prefill）会把长提示切成多个分片并与 decode 混批，使单请求的 TTFT 变大但让其他请求的 TBT 更平滑，其调度策略属于 [连续批处理与内存管理](topic:sys.inf.batching)。

Decode 阶段的平均每 token 时间与端到端延迟为

$$
\mathrm{TPOT} \approx \frac{T_{\mathrm{e2e}}-\mathrm{TTFT}}{m-1}
=\frac{1}{m-1}\sum_{t=2}^{m} t_{\mathrm{decode}}^{(t)},
$$

$$
T_{\mathrm{e2e}} \approx \mathrm{TTFT} + (m-1)\,\mathrm{TPOT}.
$$

单个 $t_{\mathrm{decode}}^{(t)}$ 主要包含：读取权重与历史 KV 的带宽时间、注意力与线性层的计算时间、采样与 kernel 启动/调度开销。批量大时权重被摊薄但 KV 字节随 $B$ 增长，TPOT 不一定下降；上下文变长时 KV 读取增加，TPOT 上升；注意力内核是否用 split-KV、是否启用 CUDA Graph、是否被 prefill 抢占，也都会体现在这个求和里。实际服务报告常同时看 TPOT 的均值与尾部分位，并用迭代间隔（TBT/ITL）观察单步抖动，不能用一个平均值替代 SLO。

## 手算示例：8B 模型在 A100 口径下的两阶段

设模型取 8B 级 GQA 配置：$L=32$、$n_q=32$、$n_{\mathrm{kv}}=8$、$d_h=128$、$P=8.0\times10^9$，BF16 权重 $b_w=2$，故权重约 16.0 GB（十进制）；每 token KV 为 $m_{\mathrm{KV}}=128$ KiB＝$131{,}072$ B。硬件取 A100 SXM 80GB 的算例口径：FP16/BF16 稠密算力 312 TFLOP/s，HBM2e 带宽 2.039 TB/s，拐点 $312/2.039\approx153$ FLOP/B。以下均忽略激活、Softmax、采样、内核效率与启动开销，单位 GB 指 $10^9$ 字节，GiB 指 $2^{30}$ 字节。

### 示例一：prefill 随提示长度变化

按 $F_{\mathrm{prefill}}=2Pn+2L n_q n^2 d_h$（因果）与 $V_{\mathrm{prefill}}=Pb_w+n\,m_{\mathrm{KV}}$ 计算 batch 1 的情况；其中 $2L n_q d_h=2\times32\times32\times128=262{,}144$，注意力项为 $262{,}144\,n^2$ FLOPs。

| 提示 $n$ | 线性 FLOPs (TFLOP) | 注意力 FLOPs (TFLOP) | 合计 (TFLOP) | 最小字节 (GB) | 算术强度 (FLOP/B) | 计算下界 (ms) | 带宽下界 (ms) | 判定 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 128 | 2.048 | 0.0043 | 2.052 | 16.017 | 128.1 | 6.58 | 7.86 | 低于拐点，带宽/启动开销显著 |
| 512 | 8.192 | 0.0687 | 8.261 | 16.067 | 514.1 | 26.48 | 7.88 | compute-bound |
| 2048 | 32.768 | 1.0995 | 33.868 | 16.268 | 2081.8 | 108.55 | 7.98 | compute-bound |
| 8192 | 131.072 | 17.592 | 148.664 | 17.074 | 8707.2 | 476.49 | 8.37 | compute-bound，二次项明显 |

例如 $n=128$ 时，$F=2\times8\times10^9\times128+262{,}144\times128^2=2.048\times10^{12}+4.295\times10^{9}\approx2.052$ TFLOP，$V=16.0+128\times131{,}072=16.017$ GB，故 $I\approx2.052\times10^{12}/16.017\times10^9\approx128$ FLOP/B，略低于 153，时间先受权重读取限制；$n=2048$ 时 $F=32.768\times10^{12}+1.0995\times10^{12}=33.868$ TFLOP，$V=16.268$ GB，$I\approx2082$ FLOP/B，已深在 compute-bound 区，计算下界约 109 ms。可见“prefill 通常 compute-bound”必须加上“提示足够长或 batch 足够大”的前提。

### 示例二：decode 的批量与上下文

取上下文 $s=4096$、batch $B$ 变化。每步 KV 读取为 $B\times4096\times131{,}072\approx B\times0.5369$ GB，权重读取 16.0 GB，总字节 $V=16.0+0.5369B$ GB；每序列每步 FLOPs 为线性 $2P=16$ GFLOP 加注意力 $4L n_q s d_h=4\times32\times32\times4096\times128=2.147$ GFLOP，合计约 18.147 GFLOP，因此总 FLOPs 为 $18.147B$ GFLOP。

| batch $B$ | 单步 FLOPs (GFLOP) | 单步字节 (GB) | 算术强度 (FLOP/B) | 计算下界 (ms) | 带宽下界 (ms) | 理想 token 速率 (token/s) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 18.15 | 16.537 | 1.10 | 0.058 | 8.11 | 123 |
| 32 | 580.72 | 33.180 | 17.50 | 1.86 | 16.27 | 1967 |
| 64 | 1161.44 | 50.360 | 23.06 | 3.72 | 24.70 | 2591 |

以 $B=1$ 为例：总 FLOPs 与字节分别为 $18.147\times10^9$ 与 $16.537\times10^9$ B，计算下界 $18.147/312\approx0.058$ ms，带宽下界 $16.537/2039$ s$\approx8.11$ ms，带宽时间是计算时间的约 139 倍。即使 batch 增至 64，算术强度也只有约 23 FLOP/B，仍远低于 153；提升吞吐的主要方式是让权重读取在更多序列间摊薄，但每步 KV 读取与容量也随之增长（64 条 4K 序列的 KV 已约 34.36 GB，加权重 16 GB 共约 50.36 GB，占单卡 80 GB 的六成以上，实际还受激活、碎片与预留限制）。实际服务的 token 速率会低于表中理想值，因为内核利用率、采样、调度与启动开销都要计入。

### 示例三：一个 token 的 KV 写入成本

在 prefill $n=2048$ 时，KV 写入量为 $2048\times131{,}072=268{,}435{,}456$ B≈0.268 GB，只占权重 16 GB 的约 1.7%；但这 0.268 GB 会一直占用显存并参与每次 decode 读取。到 8192 上下文时，KV 为 1.074 GB，单序列读取占比上升；当 batch 增大后，KV 总量与读取量按 $B\cdot s$ 放大，成为容量与带宽的主要约束之一。这与下一单元 [KV Cache 容量与压缩](unit:sys.inf.kv.capacity) 的容量推导直接衔接。

## 对比与权衡：prefill 与 decode 的差异

| 维度 | Prefill | Decode |
| --- | --- | --- |
| 输入 | 整段提示 $n$ 个 token 并行 | 每步每序列 1 个新 token |
| 矩阵形状 | 大词表/长序列 GEMM，$n$ 个查询 | 每序列 1 行查询；小 GEMM/矩阵—向量乘 |
| 注意力 FLOPs | 约 $2L n_q n^2 d_h$（因果） | 每步约 $4B L n_q s d_h$，随 $s$ 线性 |
| 主要字节 | 权重读一次 + KV 写入 + 激活 | 权重读一次 + 全部历史 KV 读出 |
| 典型瓶颈 | 长提示/大 batch compute-bound；短提示或小 batch 受内存/启动限制 | 通常 memory-bound；batch 摊薄权重但 KV 随 $B\cdot s$ 增长 |
| 对应指标 | 主要影响 TTFT | 主要影响 TPOT、TBT 与吞吐 |
| 典型优化 | 融合注意力、分块/分片 prefill、前缀缓存、批量提示、量化 | GQA/MQA/MLA、KV 量化、分页、split-KV、CUDA Graph、连续批处理 |
| 失效情形 | 短提示下启动与权重读取主导；长提示受显存/调度切片影响 | batch 过大导致容量不足、抢占或 TPOT 上升；量化后可能转为指令受限 |

两个阶段的边界还体现在系统调度上：连续批处理把 decode 步与 prefill 分片混在同一迭代中，以 token 预算控制 TBT；prefix cache 让 prefill 只处理未命中的后缀；PD 分离把两阶段放到不同资源池。这些机制如何调度、配额与抢占属于 [连续批处理与内存管理](topic:sys.inf.batching) 与分布式主题；本单元只负责给出阶段的时间下界和指标映射。

## 误区、反例与失效条件

1. **误区：prefill 总是 compute-bound。** 上面的 8B 算例中 $n=128$ 时算术强度约 128 FLOP/B，低于 153 的拐点，权重读取时间反而大于计算下界；再加上逐层 kernel 启动、采样与调度，实际可能更像“内存/启动受限”。当系统开启前缀缓存、只剩很短的未命中后缀时，prefill 的时间更可能由权重读取与固定开销决定。
2. **误区：decode FLOPs 很多，所以 decode 是 compute-bound。** 8B 模型、4K 上下文、$B=1$ 时每步约 18 GFLOP，按 312 TFLOP/s 仅需约 0.058 ms，但需要读取 16.5 GB 权重与 KV；带宽下界 8.11 ms 比计算下界大约 139 倍。Tensor Core 大部分时间空闲，真正的限制是 HBM 与 kernel 启动。
3. **误区：TTFT 就是 prefill 时间，TPOT 就是读一遍 KV 的时间。** TTFT 还包含排队、调度、采样与网络；高负载下排队可能主导。TPOT 还包含权重读取（小 batch 时权重占主要字节）、采样、kernel 启动与抢占重算；KV 读取只是其中一项，虽然长上下文、大 batch 时它变得显著。
4. **误区：KV cache 每 token 只算一个 K 或只算一层。** 每层每 token 是 $2\times n_{\mathrm{kv\_heads}}\times d_{\mathrm{head}}\times b$，其中 2 是 $K,V$ 两份；全模型还要乘 $L$。漏掉因子 2 会把 8B GQA 的 128 KiB/token 错算成 64 KiB，漏掉层数则会把 512 MiB 的 4K 缓存错算成 16 MiB。
5. **误区：batch 越大，TPOT 一定越低。** 增大 $B$ 会让权重读取被更多 token 摊薄，提升总吞吐；但每步 KV 字节与注意力计算随 $B$ 增长，单步时间上升，TPOT 往往变差。表 2 中 $B$ 从 1 到 64，理想 token 速率从 123 升到 2591，但每步时间从 8.11 ms 升到 24.70 ms。容量也是硬上限：64 条 4K 序列已占约 34.36 GB KV，继续增大就会 OOM 或触发抢占。
6. **误区：prefill 与 decode 可以各自优化而互不影响。** 长 prefill 若与 decode 混批会拉高其他请求的 TBT；分块 prefill 会改变 TTFT 与 TPOT 的权衡；前缀缓存减少了 prefill 长度，却占用可给活跃序列的 KV 空间；投机解码一次验证多个 token 会改变 decode 的查询形状。因此任何单阶段“提速”都要放回端到端 SLO 与容量预算中检验。
7. **误区：重算历史比缓存更省。** 对长提示，不缓存意味着每步都重算历史 $K,V$ 与注意力，单步代价随上下文线性（投影）或平方（注意力）增长；缓存用一个几乎固定的读写量换取可预测的 decode，这也是生产系统默认保留 KV 的原因。只有极短序列或严格受显存限制的特殊场景才需单独评估。

## 前沿与开放问题

- **把 KV 当作新的内存墙。** 2026 年的 SoK 预印本 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（预印本，2026-09-25，arXiv:2609.30854）从算术强度、Roofline 与五类压缩/分页/分层方法出发，系统整理了长上下文 KV 的容量与带宽问题。它强调 decode 的瓶颈会随上下文与并发持续向 KV 迁移，但作为预印本尚未经过同行评议，具体分类和数字应视为研究综述而非定论。
- **PagedAttention 与连续批处理把系统关注点从单步 FLOPs 转向内存。** [vLLM](source:vllm)（同行评议，SOSP 2023）提出分页 KV、前缀共享与迭代级批处理，说明仅优化单次前向无法解决碎片与长尾；其后的 [vLLM 文档](source:vllm-docs)（官方文档，2025）持续公开架构、指标与调度实现，但行为随版本演化，需以实际版本为准。
- **可观测性与阶段分解。** [vLLM 指标文档](source:vllm-metrics-doc)（官方文档，2025）把 TTFT、TPOT、排队时间、prefill 时间与 decode 时间分开暴露，使“TTFT 高还是 TPOT 高”能够落到具体环节。开放问题包括：在输入/输出长度高度偏斜的真实负载下，如何用少量探针拆分排队、prefill、decode 与网络；分块 prefill/PD 分离下 TTFT 与 TPOT 的联合 SLO 如何定义；量化、GQA/MLA、投机解码与长上下文如何共同改变算术强度；以及如何在不同 GPU 代际上给出可复现、带配置的容量下界。实际部署还需结合 [模型架构](topic:core.arch.attention) 与 [GPU 性能模型](topic:sys.hw.gpu) 的口径，不能把某一篇论文的加速比或某个引擎的单次 benchmark 当成普遍规律。

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，用于自测，不是企业真题。

**1. 概念：为什么推理要分成 prefill 与 decode？KV cache 在哪个阶段写入、哪个阶段读取？**
要点：prefill 一次并行处理 $n$ 个提示 token，计算量大、矩阵大，并把每层的 $K,V$ 写入缓存，产出首个输出 token 的分布；decode 每步只处理 1 个新 token，读取全部历史 KV 并追加新 KV，生成后续 token。分开看是因为两者的并行度、算术强度与时间下界完全不同：前者可能 compute-bound，后者通常 memory-bound；相应优化也分别落在 TTFT 与 TPOT。

**2. 计算：模型 24 层、16 个查询头、4 个 KV 头、$d_h=64$、BF16，上下文 2048、batch 2，KV cache 多大？**
要点：每层每 token $=2\times4\times64\times2=1{,}024$ B；每 token 全模型 $=24\times1{,}024=24{,}576$ B＝24 KiB。单序列 2048 token 为 $24{,}576\times2048=50{,}331{,}648$ B＝48 MiB；batch 2 为 96 MiB。若为 MHA（KV 头 16），则是 4 倍即 384 MiB。

**3. 计算：7B 模型（$L=32,n_q=32,n_{\mathrm{kv}}=8,d_h=128$）、BF16 权重 14 GB、上下文 8192、batch 1，在 A100 口径下 decode 每步 FLOPs、字节、算术强度与带宽下界是多少？**
要点：每 token KV $=2\times32\times8\times128\times2=131{,}072$ B＝128 KiB；8192 上下文为 $8192\times128$ KiB＝1.074 GB。线性 FLOPs $=2\times7\times10^9=14$ GFLOP；注意力 $=4\times32\times32\times8192\times128=4.295$ GFLOP；合计约 18.295 GFLOP。总字节约 $14+1.074=15.074$ GB，算术强度约 1.21 FLOP/B，带宽下界 $15.074/2.039\approx7.39$ ms，计算下界约 0.059 ms，因此是 memory-bound，理想 token 速率约 135 token/s（忽略开销）。

**4. 诊断：线上监控显示某模型 TTFT 升高但 TPOT 基本不变，另一个模型 TPOT 升高但 TTFT 正常。分别可能是什么原因？**
要点：TTFT 高而 TPOT 正常，优先查排队/准入（请求到达率超过处理能力）、prefill 变长或分块被 decode 挤压、前缀缓存命中率下降、网络/首 token 传输与调度；TPOT 正常说明 decode 每步本身没有明显变慢。TPOT 高而 TTFT 正常，优先查 decode 带宽（上下文增长、KV/权重读取增加、KV 精度/布局、batch 增大导致 KV 字节上升）、kernel 启动与 CUDA Graph、抢占/重算、prefill 混批对 decode 的干扰；TTFT 正常说明排队与 prefill 尚可。诊断时应结合 [vLLM 指标文档](source:vllm-metrics-doc) 中的 queue/prefill/decode 分项与真实输入输出长度分布。

**5. 设计：一个交互式服务平均输入 200 token、输出 800 token，batch 能否一路增大到显存上限以最大化吞吐？需要考虑什么？**
要点：不能只看显存。decode 阶段输出 800 步，TPOT 与 TBT 随 batch 增大而变差；KV 随 $B\cdot s$ 增长，达到显存上限会 OOM 或触发抢占，导致重算与尾延迟；吞吐与延迟需按 SLO 取 goodput，而非最大 batch。应估算每步“权重 + $B\cdot s$ 的 KV 字节”、计算与带宽下界、容量预算，并用连续批处理/抢占策略、prefix cache、量化与投机解码做组合；同时区分 TTFT（输入 200 的 prefill 与排队）和 TPOT（输出 800 的 decode）目标。

## 参考资料

- [vLLM](source:vllm)：同行评议（SOSP 2023）；PagedAttention、分页 KV 与连续批处理，说明纯计算优化无法解决显存碎片与长尾。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026，SoK，arXiv:2609.30854）；长上下文 KV 的算术强度、Roofline 与压缩/分页/分层方法综述。
- [vLLM documentation](source:vllm-docs)：官方文档（2025）；架构、调度、前缀缓存与图执行等实现说明，行为随版本演化。
- [vLLM Metrics](source:vllm-metrics-doc)：官方文档（2025）；TTFT、TPOT、端到端延迟及 queue/prefill/decode 计时口径。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① prefill 并行处理整段提示，注意力 FLOPs 随 $n^2\cdot d$ 增长，长提示/大 batch 通常 compute-bound，短提示或小 batch 可能受启动/内存限制；② decode 每步生成一个 token，读取权重与全部历史 KV，通常 memory-bound；③ KV cache 每 token 每层大小为 $2\times n_{\mathrm{kv\_heads}}\times d_{\mathrm{head}}\times b$ 字节，并给出全模型乘层数、序列长度与批次的公式；④ TTFT 由排队、prefill、网络与调度共同决定，TPOT 由 decode 的 KV 读取、批大小与内核开销决定。同时给出 prefill/decode 的算术强度推导、伪代码、8B 模型手算与误区。

边界：容量计算、GQA/MQA/MLA 与量化入口归 [KV Cache 容量与压缩](unit:sys.inf.kv.capacity)；块表、引用计数与 copy-on-write 归 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)；前缀命中与 RadixAttention 归 [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix)。更激进的容量压缩与驱逐/稀疏保留、分层 offload、会话生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；连续批处理、chunked prefill 与抢占调度归 [连续批处理与内存管理](topic:sys.inf.batching)；量化算法与低比特内核归 [量化与压缩](topic:sys.inf.quant)；decode 内核的 split-KV、页表寻址与指令预算归 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)。本单元不重复这些机制的实现细节，只提供两阶段的时间与指标框架。
