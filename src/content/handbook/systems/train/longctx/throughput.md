---
uid: sys.train.longctx.throughput
kind: unit
title: 长上下文吞吐与成本核算
description: 核算长上下文训练的线性层与注意力 L² 项 FLOPs、CP 通信与重算对步时间和 MFU/HFU 的影响、长度—成本曲线与容量规划，并给出 2024–2026 系统报告的对比口径。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

“长上下文训练贵”是一句正确但没用的话。要把它变成可决策的数字，必须回答：**每 token 到底要多少 FLOPs？注意力项随长度何时超过线性层？CP 通信与重算让步时间增加多少？每 token 成本随长度上升由哪些因子构成？报告里的 MFU、tokens/s、扩展效率能不能拿来横向比较？** 只看 tokens/s 会得出错误结论：128K 序列的吞吐通常低于 4K，但一个 128K token 承载的上下文与训练信号也不同；把不同长度、是否含注意力项、是否含重算、是否含 padding 的 tokens/s 相比，等于把不同口径的数字硬凑在一起。

另外，长上下文的成本并不只是“线性层 6ND 那一项”。在 128K、80 层、70B 级模型上，因果注意力本身已占模型 FLOPs 的约 30%；到 1M 时超过 77%。同时显存约束迫使训练使用逐层激活检查点（每步多约 1/3 FLOPs）或更高的 CP 度；CP 不减少总 FLOPs，但增加通信、块 kernel 与负载不均的开销，进一步压低 MFU。把这些项分开、可复算地写出来，才能做容量规划（要多少卡、多少钱、多长时间）并与论文/技术报告的口径对齐。

本单元只做**吞吐与成本的核算与口径**。CP 的实现选择与通信公式见 [上下文并行实现与选择](unit:sys.train.longctx.cp)；激活、重计算与 CP+PP 显存见 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)；数据 packing 与长度课程见 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)。一般的 MFU/成本定义见 [吞吐、MFU 与成本](topic:sys.train.efficiency)，故障与排队修正见 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。

学完本单元，你应能：

1. 推导线性层 $6N$ 与因果注意力 $2LhS$ 的每 token FLOPs，算清两者的占比与交叉长度，并解释为何 6ND 在长上下文失效。
2. 写出 CP 通信、重算、因果负载不均对步时间、MFU 与扩展效率的影响公式，区分 MFU、HFU 与 goodput。
3. 解释显存约束如何迫使重计算/CP 组合，并用“多付 33% FLOPs”与“多买一半/一倍 GPU”做成本比较。
4. 推导长度—成本曲线，计算每 token GPU-hours、总成本与 GPU 需求，并识别每 token 成本上升的来源。
5. 列出 2024–2026 系统报告（Llama 3、MegaScale、Context Parallelism、AutoSP、BASP 等）的对比口径差异，判断哪些数字可比、哪些不可比。

## 先修与直觉

先修包括 [并行策略](topic:sys.train.parallel)（DP/TP/PP/SP/CP 的切分对象与通信）、[上下文并行实现与选择](unit:sys.train.longctx.cp)（Ring/Ulysses 字节量、因果负载不均与 CP 度约束）、[长序列激活、重计算与显存](unit:sys.train.longctx.memory)（逐层检查点、$\sqrt{L}$、CP+PP 峰值）、[集合通信与重叠](topic:sys.train.communication)（通信是否暴露）、[吞吐、MFU 与成本](topic:sys.train.efficiency)（$6ND$、MFU 与扩展效率的通用定义）。若对 fault 对 goodput 的影响不熟，可先看 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。

直觉图像是“给每个 token 打一张工票”。线性层（QKVO 投影、MLP、归一化）每个 token 的工作量固定，记作 $6N$ 的“基础工票”；注意力要让每个 token 看前文，因果下平均回看约 $S/2$ 个 token，于是每 token 再付一张与 $S$ 成正比的“注意力附加票”$2LhS$。**长度越长，附加票越贵**；到某个长度，注意力票会超过基础票。**CP** 不减少总票数，只是把票分给更多窗口（GPU），每个窗口排队时间变短，但窗口本身也要收费（GPU-hours），且窗口之间传话（通信）可能让队列停等；**重计算**是每个 token 再印一张前向票（约 +1/3）；**MFU** 是“实际卖出的模型票数 ÷ 窗口理论最大售票速度”；**HFU** 还把重算票算进去；**goodput** 只算那些没有因故障、回滚、等数据而作废的票。

直觉的边界：这个“工票”模型假设稠密、全注意力、BF16、反向恰为前向 2 倍；MoE（激活参数少但路由通信多）、稀疏/滑窗注意力（注意力票不再按 $S$ 增长）、FP8（峰值算力口径变化）、FlashAttention 的分块与在线 softmax 重算都会改变常数；而且“每张票”的质量不同——padding token、被 mask 的跨文档 token 也耗算力，却不提供相应信号。

## 定义、符号与假设

设模型非嵌入参数量 $N$（逐层参数量 $N_{\text{layer}}$，层数 $L$），隐藏维 $h$，查询头 $a=n_h$，KV 头 $n_{\text{kv}}$，头维 $d_h$，MLP 中间维（SwiGLU 为 3 个矩阵）；全局每步 token 数 $T_{\text{step}}$（$=$ 全局批样本数 $\times S$），序列长度 $S$，CP 度 $c$，GPU 数 $G$，单卡标称 BF16 稠密峰值 $P$（FLOP/s），硬件算力利用率 $u_{\text{hw}}$，重算额外 FLOPs 比例 $r$（相对模型 FLOPs），每卡有效带宽 $\beta$。

**定义（每 token 模型 FLOPs）**：对稠密因果解码器，忽略嵌入、归约与逐元素，训练（前向+反向）每 token 线性层 FLOPs 为 $6N$；L 层因果注意力的 $QK^\top$ 与 $AV$ 每层每 token 在跳过上三角时为 $2hS$，合计 $2LhS$（非因果或不做因果跳过的 dense 实现为 $4LhS$）。于是

$$
F_{\text{token}}(S)=6N+2LhS+\varepsilon,
$$

其中 $\varepsilon$ 是嵌入、归一化、RoPE、dropout 与块边界浪费等小项；块级对角 tile 的因果浪费约为 $b/S$ 比例（$b$ 为 tile 边长），这里忽略。

**定义（步时间、MFU、HFU）**：$F_{\text{step}}=T_{\text{step}}F_{\text{token}}(S)$ 为模型 FLOPs（不计重算与额外项）。设硬件实际执行 FLOPs 为 $F_{\text{hw}}=F_{\text{step}}(1+r+\varepsilon')$，则

$$
T_{\text{step}}\approx\frac{F_{\text{step}}(1+r)}{G\,P\,u_{\text{hw}}},
\qquad
\text{MFU}=\frac{F_{\text{step}}}{T_{\text{step}}G P}=\frac{u_{\text{hw}}}{1+r},
\qquad
\text{HFU}=\frac{F_{\text{step}}(1+r)}{T_{\text{step}}GP}=u_{\text{hw}}.
$$

其中 $\text{HFU}$ 是硬件 FLOPs 利用率（含重算）；$\text{MFU}$ 是模型 FLOPs 利用率。若用 $6ND$ 估计 $F_{\text{step}}$ 而漏掉 $2LhS$，得到的“MFU”还会再低一个因子 $6N/(6N+2LhS)$。

**定义（每 token 成本与 goodput）**：记 GPU 单价 $p_{\text{gpu}}$（每小时），每 token 成本

$$
\text{Cost/token}=\frac{G\cdot T_{\text{step}}}{T_{\text{step,tokens}}}\cdot\frac{p_{\text{gpu}}}{3600}
=\frac{G\cdot p_{\text{gpu}}}{3600\cdot\text{tokens/s}},
\qquad
\text{tokens/s}=\frac{T_{\text{step,tokens}}}{T_{\text{step}}}.
$$

Goodput 用“有效 token/有效 FLOPs ÷ 墙钟时间 × 峰值”度量，扣除失败步、回滚、重启、排队与数据等待；若故障间隔内浪费的时间比例为 $\delta_{\text{fail}}+\delta_{\text{queue}}+\delta_{\text{ckpt}}$，则 $\text{goodput}\approx\text{MFU}\cdot(1-\delta)$（粗估）。

**假设**：稠密解码器、全因果注意力、BF16 训练、反向约为前向 2 倍（$3F$ 训练口径）；GQA 的 KV 投影参数按实际 $n_{\text{kv}}$ 计；忽略 dropout/逐元素/通信对 FLOPs 的影响（通信只影响时间）；硬件示例为 H100 SXM 标称 BF16 稠密 989 TFLOPS、HBM3 约 3.35 TB/s、NVLink 双向约 900 GB/s（[Hopper 架构](source:hopper-blog)，厂商博客，2022；[NVLink](source:nvlink-page)，官方文档，2025）、节点间 IB 400 Gb/s 端口有效 $\beta=25$ GB/s 的规划假设（[InfiniBand](source:infiniband-page)，官方文档，2025)；GPU 单价取 2 美元/GPU-h 为示例，不是任何云厂商报价。算例中 $u_{\text{hw}}$ 是规划/推导假设，不是实测普适值。

| 符号 | 含义 | 口径 |
| --- | --- | --- |
| $N,N_{\text{layer}},L$ | 非嵌入参数、每层参数、层数 | 稠密参数；不含 embedding |
| $S,h,a,n_{\text{kv}},d_h$ | 序列、隐藏维、Q 头、KV 头、头维 | GQA 时 $a>n_{\text{kv}}$ |
| $T_{\text{step}},G,P$ | 每步 token、GPU 数、标称 BF16 稠密峰值 | $T_{\text{step}}=$ 批样本 $\times S$ |
| $u_{\text{hw}},r$ | 硬件 FLOPs 利用率、重算比例 | $r=1/3$ 对应逐层 +1 次前向 |
| $c,\beta,\eta_c$ | CP 度、有效带宽、扩展效率 | $\eta_c=T_1/(cT_c)$（强扩展口径） |
| MFU/HFU/goodput | 模型/硬件利用率/有效吞吐 | 三者的分母与是否含重算/故障不同 |

## 推导：从每 token FLOPs 到长度—成本曲线

### 线性层与注意力项的占比

先算每层参数（GQA、SwiGLU、MLP 中间维 $m$）：$Q$ 与 $O$ 各 $h^2$，$K,V$ 各 $h n_{\text{kv}}d_h$，MLP 三个矩阵各 $h m$，因此

$$
N_{\text{layer}}=2h^2+2h n_{\text{kv}}d_h+3hm.
$$

以 70B 级配置为例：$L=80$、$h=8192$、$a=64$、$n_{\text{kv}}=8$、$d_h=128$、$m=28672$，则

$$
N_{\text{layer}}=2\times8192^2+2\times8192\times1024+3\times8192\times28672
\approx855.6\ \text{M},
\qquad
N=80N_{\text{layer}}\approx68.45\ \text{B}.
$$

（嵌入与输出头另约 $2\times131072\times8192\approx2.1$B，未计入 $N$；若计入，$6N$ 略增约 3%。）训练每 token 线性层 FLOPs：

$$
F_{\text{lin}}=6N=6\times68.45\times10^9=410.7\ \text{GFLOP/token}.
$$

因果注意力（跳过上三角）每 token 每层为 $2hS$（$QK^\top$ 的 $2hS$ 与 $AV$ 的 $2hS$ 各半？准确地说，每层每 token 的 $QK^\top$ 为 $2hS$、$AV$ 为 $2hS$，非因果合计 $4hS$；因果平均看到 $S/2$ 个键，合计 $2hS$），$L$ 层合计 $2LhS$。在 $S=131072$ 时：

$$
F_{\text{attn}}=2LhS=2\times80\times8192\times131072=171.8\ \text{GFLOP/token}.
$$

因此 $S=128$K 时 $F_{\text{token}}=410.7+171.8=582.5$ GFLOP/token，注意力占 $171.8/582.5=29.5\%$；相对纯线性项增加 42%。令 $F_{\text{attn}}=F_{\text{lin}}$ 得交叉长度

$$
S^*=\frac{6N}{2Lh}=\frac{3N_{\text{layer}}}{h}=\frac{3\times855.6\times10^6}{8192}\approx313{,}300\ \text{tokens}.
$$

即约 313K 起注意力项超过线性项（若实现不跳过上三角，交叉点减半到约 157K；若使用密集但带 mask 的全块计算，实际 FLOPs 介于两者之间）。各长度的 FLOPs 与注意力占比如下：

| $S$ | 注意力 GFLOP/token | 线性 GFLOP/token | 合计 GFLOP/token | 注意力占比 | 相对 4K 的 FLOPs |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4K | 5.37 | 410.71 | 416.07 | 1.3% | 1.00× |
| 32K | 42.95 | 410.71 | 453.66 | 9.5% | 1.09× |
| 128K | 171.80 | 410.71 | 582.50 | 29.5% | 1.40× |
| 1M | 1,374.39 | 410.71 | 1,785.10 | 77.0% | 4.29× |

这张表是一个关键结论：**128K 时注意力项只是把每 token FLOPs 推高 40%，MFU 的下降与 recalc/通信才是成本上升的大头；到 1M 时注意力项本身成为主导（4.29×），任何只按 $6ND$ 的成本模型都会严重低估。** 注意这里的 token 是“行内 token”：如果 padded 或跨文档 mask 后不跳过，实际有效 token 更少，成本还要分摊到更少的有效 token 上。

### CP 通信、重算与因果不均对步时间与 MFU 的影响

**重算**：逐层检查点每步多一次层内前向，$r=1/3$；若硬件算力利用率 $u_{\text{hw}}$ 不变，则 $T_{\text{step}}$ 增加 33%，模型 MFU 从 $u_{\text{hw}}$ 降到 $u_{\text{hw}}/1.333$，HFU 仍为 $u_{\text{hw}}$。**CP 通信**：Ring/Ulysses 的通信量见 [上下文并行实现与选择](unit:sys.train.longctx.cp)；若暴露的通信时间为 $T_{\text{comm}}$，步时间为 $T_{\text{step}}=T_{\text{comp}}(1+\phi_{\text{comm}})$，其中 $\phi_{\text{comm}}=T_{\text{comm}}/T_{\text{comp}}$，则 MFU 再除以 $1+\phi_{\text{comm}}$。**因果负载不均**：连续分块且不做 ZigZag 时，注意力部分的时间乘以 $2-1/c$，步时间放大因子为

$$
\phi_{\text{lb}}=\frac{T_{\text{unbal}}}{T_{\text{bal}}}

=1+\frac{F_{\text{attn}}}{F_{\text{token}}}\left(1-\frac1c\right).

$$

$S=128$K、$c=8$ 时 $F_{\text{attn}}/F_{\text{token}}=0.295$，$\phi_{\text{lb}}=1+0.295\times0.875=1.258$，即步时间增加 25.8%；$S=1$M 时占比 0.77，$\phi_{\text{lb}}=1.674$，增加 67.4%。**注意力占比越高，因果不均的代价越大**——这也是长上下文必须实现 ZigZag/块调度的经济原因，而不只是为了“好看”。

综合起来，长上下文步时间可写成乘法形式：

$$
T_{\text{step}}\approx\frac{T_{\text{step,tokens}}F_{\text{token}}(S)}{G P\,u_{\text{hw}}}\,(1+r)\,(1+\phi_{\text{comm}})\,(1+\phi_{\text{lb}}),
$$

其中 $u_{\text{hw}}$ 是不含上述三项时的硬件利用率（含算子效率、气泡、显存带宽等）。模型 MFU $=F_{\text{step}}/(T_{\text{step}}GP)$ 随 $S$ 下降的机制清楚可见：$F_{\text{token}}$ 上升、$r$ 被显存约束触发、$\phi_{\text{comm}}$（节点间带宽）与 $\phi_{\text{lb}}$ 都在上升。**注意 CP 度增加不会自动降低 $T_{\text{step}}GP$ 中的总功**：CP 增加 $G$ 的同时把每卡工作按 $1/c$ 切，理想情况下 GPU-seconds 不变，只是换了更多卡；它降低墙钟时间，但每 token 成本由 $T_{\text{step}}\times G$ 决定，不会因为 CP 而减少（除非效率改善）。

### 显存约束如何迫使重计算/CP 组合

从 [长序列激活、重计算与显存](unit:sys.train.longctx.memory) 的容量公式，不检查点时每卡激活 $\propto L\cdot34\cdot(S/c)bh/t$，随 $S$ 线性增长、随 $c t$ 下降。于是给定显存预算 $M_{\text{act}}$ 和目标 $S$，可选择：

- 增大 $c$：每卡激活与 KV 分片按 $1/c$ 降；代价是 $G$ 增大（总成本约不变）、通信与块 kernel 开销、CP 度约束（$c\mid S$、$c-1$ 步、Ulysses 头整除）；
- 加逐层检查点：激活常数从 34 降到约 2（持久）+ 瞬时 34 单层，FLOPs $+33\%$（$r=1/3$）；
- 减小微批 $b$：降低激活，但可能拉低 GEMM 效率与通信/计算比，且影响 PP 气泡；
- 降到更短的 $S$ 或分段训练（课程）：用更多步但更低 $S$ 完成同样 token 预算时，总 FLOPs 更低，但可能与长上下文能力目标冲突。

因此“显存约束迫使重计算/CP 组合”可以量化成一个成本比较：在同一 GPU 数和目标 $S$ 下，若不加检查点放不下，则方案 A“加检查点”使每步 FLOPs 增加约 33%（总 GPU-hours 约 +33%，忽略效率变化）；方案 B“把 CP 度翻倍/增加 GPU 数”理想情况下每 token GPU-hours 不变，但需要多买一倍卡，并付出额外通信/kernel 开销。**若目标只是“在给定集群上能跑”，检查点通常比翻倍集群便宜；若目标是“极限墙钟时间”且集群与网络带宽充裕，加 CP 更好。** 这正是长上下文训练报告的并行配置各不相同的原因。

## 算法流程：成本模型与容量规划

```text
输入: N, L, h, S, 全局批 token 数 T_step, G, c, r, u_hw, P_peak,
      beta(有效带宽), 每层 KV 字节(来自显存单元), 每步/每层计算布局
输出: F_token, T_step, MFU, HFU, GPU-hours/token, 成本/1B token, goodput 估计
1  F_lin  ← 6·N
2  F_attn ← 2·L·h·S          # 因果且有块跳过; 非因果或未跳过用 4·L·h·S
3  F_token ← F_lin + F_attn
4  F_model_step ← F_token · T_step
5  T_comp ← F_model_step·(1+r) / (G·P_peak·u_hw)
6  T_comm ← 估计每层 Ring/Ulysses 暴露时间（与块计算 max 求和，见 CP 单元）
7  T_step ← max(T_comp, T_comm) 或 T_comp + T_comm_exposed
8  MFU ← F_model_step/(T_step·G·P_peak)
9  HFU ← MFU·(1+r)
10 GPU_h_per_token ← G·T_step/(T_step_tokens·3600)
11 成本/1B ← GPU_h_per_token·1e9·p_gpu;  goodput ← MFU·(1-δ_fail-δ_queue)
12 返回各量并打印敏感性（S、c、r、beta）
```

**复杂度**：$O(1)$ 每次评估；若要对 $c,r,S$ 搜索，可在小网格上枚举。模型的输入均来自前三个单元的显存/通信结果；关键不是公式多复杂，而是**口径一致**：$F_{\text{token}}$ 是否含注意力、是否 causal、是否含重算、$T_{\text{step}}$ 是否包含数据等待和失败恢复、$G$ 是否包含所有并行维。

## 手算示例：70B 级模型、128K、512 张 H100 的步时间与成本

配置：$L=80$、$h=8192$、$a=64$、$n_{\text{kv}}=8$、$d_h=128$、$m=28672$，$N=68.45$B，$S=131072$，$c=8$、$t=8$、$d=8$、$p=1$ 得 $G=512$（8 个 DP 副本，每个副本 8 个 CP rank、每 rank 8 个 TP）。全局批为 8 条 128K 序列，即 $T_{\text{step}}=1{,}048{,}576$ token。H100 标称 BF16 稠密 $P=989$ TFLOPS（$9.89\times10^{14}$ FLOP/s）。取 $u_{\text{hw}}=0.42$、$r=1/3$（逐层检查点）。

**1. 每 token 与每步 FLOPs**：$F_{\text{token}}=582.5$ GFLOP/token，故

$$
F_{\text{step}}=1{,}048{,}576\times582.5\times10^9
=6.108\times10^{17}\ \text{FLOPs/step}.
$$

**2. 步时间与 MFU/HFU**：硬件实际执行 $F_{\text{hw}}=F_{\text{step}}(1+r)=8.144\times10^{17}$ FLOPs；集群峰值 $G P=512\times9.89\times10^{14}=5.064\times10^{17}$ FLOP/s。于是

$$
T_{\text{step}}=\frac{8.144\times10^{17}}{0.42\times5.064\times10^{17}}
=3.83\ \text{s},
$$

$$
\text{MFU}=\frac{6.108\times10^{17}}{3.83\times5.064\times10^{17}}=31.5\%,
\qquad
\text{HFU}=42.0\%.
$$

若按 $6ND$ 只算线性项，$6N\cdot T_{\text{step}}=4.306\times10^{17}$ FLOPs，得到的“MFU”只有 $22.2\%$——漏掉注意力项会把 MFU 低估约 29.5%（$1-0.222/0.315$）。若不做检查点（$r=0$），在同样 $u_{\text{hw}}$ 下步时间 2.87 s、MFU 42%；但会超过显存（见显存单元），因此不能把它当作“更快的方案”。

**3. 每 token 成本与 100B token 总成本**：吞吐 $=1{,}048{,}576/3.83=273{,}828$ tokens/s。每 1B token 需

$$
\frac{1\times10^9}{273{,}828}\ \text{s}=3{,}652\ \text{s}=1.014\ \text{h},
$$

乘以 512 张卡得 $519.4$ GPU-h，按每 GPU-h 2 美元计约 **1,039 美元/1B token**；100B token 约 51,940 GPU-h、约 **10.4 万美元**、约 2,164 GPU-days。若要在 7 天（604,800 s）内完成 100B token，需要 $G=100\times10^9\times582.5\times10^9/(989\times10^{12}\times0.315\times604{,}800)\approx309$ 张 H100；用 512 张则约 4.2 天。

**4. CP 通信与因果不均的敏感性**：每 GPU 每层（含重算）计算约

$$
\frac{F_{\text{step}}(1+r)}{G L}=\frac{8.144\times10^{17}}{512\times80}
=1.99\times10^{13}\ \text{FLOPs}=19.9\ \text{TFLOP},
$$

按 $0.42\times989=415$ TFLOPS 约 47.9 ms/层。Ring 每层每卡前向发送 469.8 MB（GQA 8 KV 头、$S=128$K、$c=8$，推导见 CP 单元）；$\beta=25$ GB/s 时为 18.8 ms，占 47.9 ms 的 39%，若做双缓冲异步发送可以重叠；若完全暴露且前向+反向约 3 倍流量（~56 ms），则接近或超过层计算时间，步时间显著上升。若 $\beta$ 降到 10 GB/s，仅前向就 47.0 ms，几乎与层计算相当，没有重叠余量。因果不均若未用 ZigZag，使步时间增加约 25.8%（$\phi_{\text{lb}}=1.258$），相当于把 MFU 从 31.5% 拉低到约 25.0%。这些数字说明：长上下文 MFU 的损失不是“注意力 FLOPs 本身”一项，而是注意力 FLOPs、重算、通信暴露与负载不均共同作用。

**5. 长度—成本曲线（含假定的 MFU 趋势）**：下表固定模型与硬件，用上表的每 token FLOPs，并假设 MFU 随长度下降（4K 40%、32K 38%、128K 31.5%、1M 20%；这是为展示分解而设的示意值，不是实测规律）。相对成本 =（FLOPs 相对 4K）×（MFU$_{4K}$/MFU$_S$）。

| $S$ | FLOPs 相对 4K | 假定 MFU | 相对每 token 成本 | 上升来源 |
| ---: | ---: | ---: | ---: | --- |
| 4K | 1.00× | 40% | 1.00× | 基线：几乎全是线性层 |
| 32K | 1.09× | 38% | 1.15× | 注意力项 +9%，MFU 小降 |
| 128K | 1.40× | 31.5% | 1.78× | 注意力 +40%，重算/通信/不均衡使 MFU 降 |
| 1M | 4.29× | 20% | 8.58× | 注意力项主导、CP 通信与块调度开销更大 |

**读法**：128K 的每 token 成本是 4K 的约 1.8 倍，其中约 1.4 倍来自 FLOPs、1.27 倍来自效率下降；1M 时 FLOPs 本身 4.29 倍，效率再打对折，合计约 8.6 倍。任何“长上下文每 token 只贵 40%”的说法，都只算了 FLOPs 的最低一项而忽略了 MFU 与重算。

## 对比与权衡：MFU、HFU、goodput 与报告口径

| 指标/口径 | 分子 | 分母 | 是否含重算 | 是否含失败/回滚 | 常见误用 |
| --- | --- | --- | --- | --- | --- |
| $6ND$ MFU | $6ND$（无注意力项） | 时间 × $G\times P$ | 否 | 否 | 长 $S$ 下系统性低估约 30%–80% |
| 模型 MFU（含注意力） | $6N\cdot T+2LhS\cdot T$ | 时间 × $G\times P$ | 否 | 否 | 与非因果/不同 CPU 口径混比 |
| HFU | 模型 FLOPs + 重算等 | 时间 × $G\times P$ | 是 | 否 | 把 HFU 当 MFU 报，虚高 |
| goodput | 有效 token/FLOPs | 墙钟 × $G\times P$ | 是（若重算） | 是 | 忽略故障与排队，高估生产收益 |
| tokens/s | token 数 | 秒 | 否（时间含） | 否 | 不同长度/批/精度横比 |
| 每 token 成本 | $G T_{\text{step}} p/3600$ | 有效 token | 是（时间含） | 是（若含停机） | 只看 GPU 单价不看 MFU |

**2024–2026 系统报告对比**（只列可核对的设定与口径；具体数值以原文为准，不在此编造）：

| 工作 | 年份与类型 | 对象与规模 | 序列/并行相关设定 | 精度 | 对比时要核对的口径 |
| --- | --- | --- | --- | --- | --- |
| Llama 3 | 2024，技术报告/预印本 | 多阶段稠密 LLM，15T token、128K 词表，含长上下文阶段 | CP 与其他并行维度组合；阶段间长度/配比变化 | BF16 | 报告按阶段给配置；不能抽单一“MFU”横比（[Llama 3](source:llama3-2024)） |
| MegaScale | 2024，同行评议（NSDI 2025） | 万卡级集群训练（非长上下文专项） | 大规模训练的故障、慢卡与 MFU 工程 | BF16 | 其 MFU/稳定性经验用于全长度基线；序列长度/模型规模需看原文（[MegaScale](source:megascale)） |
| Context Parallelism | 2024，预印本 | 百万 token 级序列的 CP 实现 | CP 负载均衡与通信优化；标题聚焦百万 token 推理 | 以原文为准 | 训练证据 vs 推理证据；并行度与批大小（[Context Parallelism](source:context-parallel-2024)） |
| FlashAttention-3 | 2024，预印本 | Hopper 注意力内核 | 异步 WGMMA/TMA、FP8 低精度分块注意力 | FP16/FP8 | 内核吞吐（TFLOPS）≠端到端训练 MFU；需看 shape/头数/精度（[FlashAttention-3](source:flashattention-3)） |
| AutoSP | 2026，预印本 | 长上下文 LLM 训练 | 编译器自动序列并行 | 以原文为准 | 预印本，缺同行评议/独立复现；需核对基线并行与模型（[AutoSP](source:autosp-2026)） |
| BASP | 2026，会议论文（IEEE HPEC 2026） | 变长/批次感知的序列并行 | 通信高效、批次感知的 SP | 以原文为准 | 批次/变长设定与方案；需核对最终会议版（[BASP](source:basp-2026)） |
| NSP | 2026，预印本 | 变长 LLM 训练 | 嵌套序列并行 | 以原文为准 | 与 padding/packing 的交互；预印本（[NSP](source:nsp-2026)） |

**跨报告比较的核对清单**：① 模型参数量（是否含嵌入、是否 MoE 激活参数）；② 序列长度 $S$、是否 causal、是否跳过上三角、是否滑窗/稀疏；③ FLOPs 口径：$6ND$ 还是含 $2LhS$，是否含重算（MFU vs HFU）；④ 并行度：TP/CP/PP/DP 各自的度、GPU 型号与数量、节点间带宽；⑤ 精度：BF16/FP8/FP16，标称峰值是稠密还是稀疏；⑥ 批：全局 token/步、微批、是否 packing/padding/变长；⑦ 指标：tokens/s、step time、step 的分布（尾延迟）、goodput 是否含失败与回滚；⑧ 基线：与 1 卡、固定全局批、固定 GPU 数还是固定墙钟比较。缺任一项，数字都可能不可比。

## 常见误区、反例与失效条件

1. **误区：$6ND$ 足够估计长上下文训练 FLOPs。** $6ND$ 只含线性层；128K 时漏掉 29.5% 的模型 FLOPs，1M 时漏掉 77%。用它报 MFU 会把 31.5% 写成 22.2%，导致容量规划少算约 30% 的算力，也让人误以为“长上下文只比短上下文贵 40%”。
2. **误区：tokens/s 高就代表训练便宜。** 一个 128K token 的 FLOPs 是 4K token 的 1.40 倍，加上 MFU 下降后每 token 成本约 1.78 倍；1M 时约 8.6 倍。不同长度、不同批、不同精度的 tokens/s 不能直接比；必须除以每 token 的有效工作量或直接比“每有效 token 成本”。
3. **误区：CP 度加倍，总成本不变还更快。** CP 增加 $G$ 同时把每卡工作除以 $c$，理想情况 GPU-seconds 不变、墙钟变短；但通信暴露 $\phi_{\text{comm}}$、块 kernel 效率、因果不均与 $c$ 的整除/头数约束都会让效率下降。对预算固定集群是弱扩展（每卡序列更长），对固定全局批是强扩展（每卡工作更少）；两种比较的扩展效率 $\eta_c=T_1/(cT_c)$ 含义不同。
4. **误区：重计算是纯损失，能不用就不用。** 检查点让每步 FLOPs +33%，但若不加它必须把 CP 度翻倍（多一倍 GPU）或减小到无法收敛的批；33% 额外 GPU-hours 通常比 100% 更多 GPU-hours 便宜，且检查点可能换来更大微批、更少 PP 气泡。反过来在短序列、$P=1$、显存富余时，检查点确实是净损失——是否用要看显存/成本联合模型。
5. **误区：MFU 高就是好训练。** MFU 不含失败、回滚、排队与数据等待；长上下文步时间长，单次故障作废的工作更多，goodput 可能明显低于 MFU。例如每 4 小时故障、回滚+重启 7 分钟，约损失 2.9% 墙钟；若步时间 30 s 且故障常发生在步中，损失还会更高。生产报告应同时给 MFU 与 goodput（或给出故障模型）。
6. **误区：所有报告的扩展效率都可直接横比。** 基线不同（1 卡、固定全局批、固定 GPU 数、固定墙钟）、模型不同（稠密 vs MoE）、序列不同（4K vs 128K）、注意力实现不同（causal skip 与否）、精度不同（BF16 vs FP8 峰值差约 2 倍）、是否含重算不同，都会让“扩展效率”或“加速比”不可比。至少按上节核对清单对齐后再比。
7. **误区：每 token 成本只由 GPU 单价和 tokens/s 决定。** 还要乘上并行利用率与“有效 token”比例：padding token、被 mask 的跨文档 token、数据加载等待、失败重算都不产出有效训练信号，却消耗 GPU-hours；有效 token 成本应以“真正进入 loss 且处于目标上下文的 token”为分母单列。

**失效条件**：模型含 MoE/稀疏/线性注意力时 $F_{\text{token}}$ 公式不成立；FP8/FP4 改变峰值与是否算 scaling 开销；序列被 padding 或 dense mask 不跳过时 $2LhS$ 的“有效 token”口径需修正；步时间长到故障概率不可忽略时 goodput 修正不可省；不同 GPU 代际/互联（NVLink 代际、IB 端口数与拥塞）让 $u_{\text{hw}}$、$\phi_{\text{comm}}$ 不可移植；测得的 $u_{\text{hw}}$ 若未含内存带宽限制（长序列 KV 读写），MFU 会被高估。

## 2024–2026 前沿与开放问题

2024 年后的系统工作把长上下文成本从“堆 GPU”推向“自动选择并行 + 变长/批次感知通信 + 内核效率”：

- **大规模训练基线与长上下文阶段**：MegaScale 总结万卡训练的稳定性、慢卡定位与 MFU 工程经验（[MegaScale](source:megascale)，同行评议，NSDI 2025），其基线适用于全长度训练；Llama 3 技术报告给出多阶段、15T token 与长上下文阶段的工程实践（[Llama 3](source:llama3-2024)，技术报告/预印本，2024），但报告的阶段配置不能直接外推到任意模型。
- **百万 token CP**：Context Parallelism 报告百万 token 级 CP 实现（[Context Parallelism](source:context-parallel-2024)，预印本，2024）；2026 年预印本 Composable CP（[Composable CP](source:composable-cp-2026)）、Lightning CP（[Lightning CP](source:lightning-cp-2026)）与 AutoSP（[AutoSP](source:autosp-2026)）进一步探索可组合、低开销与编译器自动序列并行。它们的关键问题都是降低 $\phi_{\text{comm}}$ 与 $\phi_{\text{lb}}$，从而把 MFU 从 30% 级往上推；但均为 2026 年预印本，尚无同行评议与独立复现。
- **变长与批次感知 SP**：NSP 用嵌套序列并行加速变长训练（[NSP](source:nsp-2026)，预印本，2026），BASP 用批次感知的通信高效 SP（[BASP](source:basp-2026)，预印本，2026）；两者试图避免 padding 与统一 $S$ 带来的无效 FLOPs，对“有效 token 成本”有直接影响，但需核对实际变长分布与基线。
- **内核与低精度**：FlashAttention-3 面向 Hopper 的异步执行与 FP8（[FlashAttention-3](source:flashattention-3)，预印本，2024）改变了注意力内核的时间与峰值口径；用 FP8 时标称峰值翻倍，但缩放、数值与收敛代价必须计入每 token 成本，不能只看峰值。

**开放问题**：① 能否用统一的解析成本模型（含注意力 $2LhS$、重算、CP 通信、负载不均与 goodput）自动搜索并行组合与批次/序列课程，减少数百万美元级试错；② 变长/打包序列的“有效 token 成本”如何标准化报告（padding、mask、截断如何计入分母）；③ FP8/FP4 训练的真实每 token 成本（峰值提升 vs 稳定性/收敛与额外缩放）缺少跨规模统计；④ 长上下文步时间变长后，故障/慢卡对 goodput 的影响如何与 MFU 分解归因；⑤ 在 MoE、混合注意力（滑窗+全注意力）与多模态下，注意力 $L^2$ 项与激活参数的记账口径如何统一；⑥ 长上下文训练的最优 $S(t)$ 课程在给定总 token 预算下能否用成本模型离线优化，而不只靠经验。

## 自测与面试追问

以下 5 题按概念、推导、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：为什么 $6ND$ 在长上下文下不够？MFU、HFU、goodput 有什么区别？** $6ND$ 只算线性层每 token 的 $6N$，漏掉注意力 $2LhS$（128K 时占 29.5%，1M 时 77%）。MFU 分子是模型 FLOPs（可含注意力、不含重算），HFU 分子是硬件实际执行 FLOPs（含重算，如 +33%），goodput 再扣除失败、回滚、排队与数据等待。同一训练可有 MFU 31.5%、HFU 42%、goodput 更低。

**2. 推导：给出 $F_{\text{token}}(S)$、注意力与线性层的交叉长度，以及为什么因果注意力是 $2LhS$ 而非 $4LhS$。** 线性层训练每 token $6N$；每层每 token 的 $QK^\top$ 与 $AV$ 非因果合计 $4hS$，因果下平均只看 $S/2$ 个前文键，合计 $2hS$，$L$ 层为 $2LhS$。令 $2LhS=6N$ 得 $S^*=3N_{\text{layer}}/h$；70B 级示例 $S^*\approx313$K（不跳过上三角则减半）。

**3. 计算：70B 级（$N=68.45$B、$L=80$、$h=8192$）、$S=131072$、512 张 H100（989 TFLOPS）、$u_{\text{hw}}=0.42$、$r=1/3$、每步 8 条 128K 序列，求 $F_{\text{token}}$、步时间、MFU、每 1B token 的 GPU-hours。** $F_{\text{token}}=410.7+171.8=582.5$ GFLOP；$F_{\text{step}}=6.108\times10^{17}$；$T_{\text{step}}=6.108\times10^{17}\times1.333/(0.42\times512\times989\times10^{12})\approx3.83$ s；MFU $=6.108\times10^{17}/(3.83\times5.064\times10^{17})=31.5\%$；吞吐 273,828 tokens/s，每 1B token 需 $10^9/273{,}828$ s≈1.014 h，乘 512 卡≈519 GPU-h。

**4. 诊断：报告称“128K CP 训练 MFU 55%”，你如何判断它是否与 4K 的 45% 可比？** 先看 MFU 分子是否含注意力 $2LhS$（若用 $6ND$ 则 55% 可能对应模型 MFU 更高，不能直接与含注意力的 45% 比）；看重算是否计入（MFU 含则 HFU 更高）；看 GPU 型号、峰值口径（稠密/稀疏、BF16/FP8）、并行度与全局批；看 causal 是否跳过上三角、是否 packing/padding、是否变长；看是否含失败/排队（goodput）。对齐后才能比较；若仍不同，用统一的 $F_{\text{token}}$ 与每 token 成本重算。

**5. 设计：要在 7 天内用 128K 训练 100B token 的 70B 模型，估算 GPU 数并给出三个降本杠杆。** 按上面 $F_{\text{token}}=582.5$ GFLOP、MFU 31.5%、峰值 989 TFLOPS：总 FLOPs $100\times10^9\times582.5\times10^9=5.825\times10^{22}$，7 天 $=6.048\times10^5$ s，单卡有效 $989\times10^{12}\times0.315=3.115\times10^{14}$ FLOP/s，需 $G=5.825\times10^{22}/(3.115\times10^{14}\times6.048\times10^5)\approx309$ 张。杠杆：① 用块对角 packing/变长避免无效 token，并把跨文档 mask 块跳过以减少 $\phi_{\text{lb}}$ 与无效 FLOPs；② 优化 CP 通信重叠与 ZigZag（降低 $\phi_{\text{comm}}$、$\phi_{\text{lb}}$），把 MFU 从 31.5% 往上推；③ 用更大 batch/更优序列课程（先短后长，减少全程 128K 的平方项），或按精度/内核（如 FP8+FA-3）在验证收敛后提高有效峰值；④ 若 309 张不可得，评估检查点 vs 加 CP 的成本（加 CP 不降总 GPU-hours，但缩短墙钟；检查点加 33% FLOPs 但省卡）。最后用 goodput 与每有效 token 成本核对收益。

## 参考资料

- [The Llama 3 Herd of Models](source:llama3-2024)：技术报告/预印本（2024）；多阶段训练、长上下文阶段与大规模工程配置。
- [MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs](source:megascale)：同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程。
- [Context Parallelism for Scalable Million-Token Inference](source:context-parallel-2024)：预印本（2024）；百万 token 级 CP 实现与负载均衡/通信优化。
- [AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism](source:autosp-2026)：预印本（2026）；编译器自动序列并行。
- [BASP: Communication-Efficient Batch-Aware Sequence Parallelism for LLM Training](source:basp-2026)：会议论文（IEEE HPEC 2026）；批次感知的通信高效序列并行。
- [NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism](source:nsp-2026)：预印本（2026）；变长训练与嵌套序列并行。
- [FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision](source:flashattention-3)：预印本（2024）；Hopper 异步与低精度注意力内核。
- [Composable and Exact Context Parallelism for Million-Token LLM Training](source:composable-cp-2026)：预印本（2026）；可组合、精确的百万 token CP。

## 覆盖检查与边界

本单元覆盖 `sys.train.longctx.throughput` 的全部要点：① 线性层 $6N$ 与注意力 $L^2$ 项 $2LhS$ 的占比随序列长度的变化（4K→1M 表、交叉长度约 313K、causal 与非 causal/不跳过的差别）；② CP 通信与重算对步时间、MFU 与扩展效率的影响（$T_{\text{step}}$ 分解、$\phi_{\text{comm}}$、$\phi_{\text{lb}}$、MFU= $u_{\text{hw}}/(1+r)$、HFU 与 goodput 区分）；③ 显存约束如何迫使重计算/CP 组合（检查点 +33% FLOPs 与翻倍 GPU 的成本比较、容量规划反推）；④ 长度—成本曲线与容量规划（相对成本 1.0/1.15/1.78/8.58，100B token 成本与 7 天 GPU 数，上升来源分解）；⑤ 2024–2026 系统报告的对比口径（模型、序列长度、并行度、精度、MFU/HFU/goodput、causal/packing/padding、基线；表列 Llama 3、MegaScale、Context Parallelism、FlashAttention-3、AutoSP、BASP、NSP 并标注预印本/同行评议/技术报告）。手算给出 70B 级 128K、512 H100 的每 token/每步 FLOPs、步时间、MFU/HFU、每 1B token 成本与 100B 总成本、GPU 需求（309 张/7 天）。

**边界**：CP 的 Ring/Ulysses/混合实现、通信量推导与负载均衡归 [上下文并行实现与选择](unit:sys.train.longctx.cp)；激活、重计算与 $\sqrt{L}$/CP+PP 显存的公式归 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)；packing、文档 mask、长度课程与评测归 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)；$6ND$、MFU 与扩展效率的通用定义、$4N$/$16N$ 状态和 Roofline 归 [并行策略](topic:sys.train.parallel)、[吞吐、MFU 与成本](topic:sys.train.efficiency) 与 [AI 计算与硬件基础](topic:sys.hw.accelerators)；通信重叠与集合通信原语归 [集合通信与重叠](topic:sys.train.communication)；故障、排队、检查点成本与时间到训练归 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput) 与 [集群可靠性](topic:sys.train.cluster)；MoE 的激活参数/路由 FLOPs 归 [混合专家（MoE）训练系统](topic:sys.train.moe)；推理侧的长上下文吞吐（TTFT/TPOT、KV 缓存、连续批处理）归 [大模型推理系统](branch:sys.inf) 与 [KV 缓存与自回归解码](topic:sys.inf.kv)，本单元只核算训练。
