---
uid: sys.train.efficiency.throughput
kind: unit
title: "吞吐、时间到收敛与成本"
description: "把 tokens/s/GPU、时间到收敛与每 token 成本放进同一套公式，推导批大小与学习率、精度、扩展效率、抢占实例与数据质量如何共同决定训练是否真的更快更省。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

工程汇报里最常见的一句话是“我们把训练吞吐提升了 25%”。听众自然会追问：训练是否也提前 25% 完成？账单是否下降 25%？如果为了这 25% 把全局 batch 翻倍、学习率没有跟着调好，导致达到目标损失所需的 token 增加了 40%，那么训练反而更慢，单位 token 成本也更高。反过来，一个 tokens/s 只提升 10% 的改动，如果它同时改善了样本效率或允许使用更便宜的抢占实例，总成本可能明显下降。

本单元解决的问题是：**怎样用一个端到端的目标函数比较训练配置，而不是被单点吞吐数字牵着走？** 我们会把“吞吐（tokens/s）”“时间到收敛（time to convergence）”“成本（美元/GPU 小时与美元/token）”“规模扩展效率”放进同一套推导，说明批大小、学习率、精度、并行配置、实例类型与数据质量各自改变哪个因子。对“故障、排队、回滚后的有效吞吐”只做接口说明，定量模型留给 [Goodput 单元](unit:sys.train.efficiency.goodput)。

学完本单元，你应能：

1. 写出 tokens/s、tokens/s/GPU、时间到收敛、GPU 小时与每 token 成本的公式，并说明各自的单位与统计口径。
2. 用 Amdahl 式或直接代入的方法判断“吞吐提升但收敛变差”的配置是否值得。
3. 解释为什么在扩展效率小于 1 时，加 GPU 只缩短时间、不降低每 token 成本，甚至可能提高总成本。
4. 定量比较按需实例与抢占实例、BF16 与 FP8、不同 batch 配置的总成本，并识别被隐藏的失败、存储与网络开销。
5. 解释 MLPerf Training 为什么用“达到目标质量的时间”而不是 tokens/s 作为基准指标，以及怎样报告一个可复现的训练成本数字。

## 先修与直觉

先修包括：[MFU 与有效算力](unit:sys.train.efficiency.mfu)（$6ND$、MFU 与 tokens/s/GPU 的换算）、[并行策略](topic:sys.train.parallel)（并行配置如何改变步时间与扩展效率）、[预训练缩放律](topic:core.pretrain.scaling)（模型大小、数据量与损失的关系）以及 [数据预处理与加载系统](topic:sys.train.data)（数据质量与配比）。若对“为什么更多 GPU 不等于更快”还没有直觉，可以先看 [容量规划与扩展效率](unit:sys.train.efficiency.roofline) 中的显存与网络账本。

直觉上，训练像一次长途运输：tokens/s 是车速，目标损失所需的 token 数 $D^*$ 是路程，时间到收敛是到达时间，给 GPU 付的小时费是油价，而每 token 成本是“每公里油费”。这个类比的边界在于：车的数量（GPU 数）能缩短到达时间，但不会降低“每公里油耗”，除非单卡效率随规模上升；而加大 batch 像把高速公路限速提高——瞬时车速上去了，但可能绕远路（$D^*$ 变大）。另外，实际运营中还有封路（故障）、排队（等车位）与返工（回滚），这些会计入 [Goodput 单元](unit:sys.train.efficiency.goodput) 所说的有效吞吐，而不是本单元的“健康窗口吞吐最大”。

## 严格定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $D$ | 训练消耗的有效 token 数 | token；不含 padding 与回滚重算的 token |
| $D^*$ | 达到目标损失所需的 token 数 | token；受数据质量、模型、优化器、batch 与学习率影响 |
| $T$ | 墙钟时间 | s；本单元先假设健康窗口，不含排队与故障 |
| $R$ | 集群吞吐 | tokens/s |
| $R_{\text{gpu}}$ | 每卡吞吐 | tokens/s/GPU |
| $N_{\text{gpu}}$ | GPU 数 | 张 |
| $p$ | 单卡单价 | 美元/GPU 小时 |
| $\eta_{\text{scale}}$ | 规模扩展效率 | 无量纲，$R(N)$ 相对线性扩展的比例 |
| $G_{\text{gpu}}$ | 每卡有效吞吐（goodput） | tokens/s/GPU，包含故障、排队与回滚修正 |

**定义（吞吐）**：

$$
R = \frac{D}{T}, \qquad R_{\text{gpu}} = \frac{R}{N_{\text{gpu}}} = \frac{D}{T\,N_{\text{gpu}}} .
$$

它与 MFU 的关系是 $R_{\text{gpu}} = \mathrm{MFU}\cdot P_{\text{peak}}/(6N_{\text{act}})$。因此“吞吐提升”在硬件与模型不变时等价于 MFU 提升；如果模型或精度改变，吞吐数字不能单独说明效率变化，必须换算到 MFU 或每 FLOP 成本。

**定义（时间到收敛）**：

$$
T_{\text{conv}} = \frac{D^*}{R} = \frac{D^*}{R_{\text{gpu}}\,N_{\text{gpu}}} .
$$

这里 $D^*$ 不是一个只由模型决定的常数。数据质量、数据配比、优化器、学习率与全局 batch 都会改变它；对大语言模型，$D^*$ 通常来自损失-算力曲线或缩放律外推，而不是一次实验的直接读数。

**定义（成本）**：

$$
C_{\text{gpu}} = N_{\text{gpu}}\cdot T \cdot p, \qquad
C_{\text{per token}} = \frac{C_{\text{gpu}}}{D} = \frac{p}{3600\,R_{\text{gpu}}},
$$

其中 $T$ 以秒计、$p$ 以美元/GPU 小时计，故 $3600 R_{\text{gpu}}$ 是“每 GPU 小时处理的 token 数”。注意当 $D=D^*$ 时，$C_{\text{gpu}} = D^* p/(3600 R_{\text{gpu}})$；在理想线性扩展下，这个式子**不含 $N_{\text{gpu}}$**：加卡缩短时间，但不改变每 token 成本。只有在 $R_{\text{gpu}}$ 随规模下降或上升、或单价变化时，成本才随 GPU 数变化。

**扩展效率定义**：

$$
\eta_{\text{scale}}(N) = \frac{R(N)}{N\,R_1}
= \frac{R_{\text{gpu}}(N)}{R_{\text{gpu},1}} .
$$

假设：第一，$D$ 只统计被优化器更新、最终保留的有效 token；如果训练使用 padding 或序列拼接，应把 padding 排除。第二，成本先只计 GPU 小时，存储、网络、失败重跑、排队与能耗在后续小节加入。第三，跨配置比较时模型参数量、精度口径与目标损失必须一致，否则 $D^*$ 不可比。

## 吞吐、时间到收敛与成本的推导机制

### 为什么吞吐提升可能得不偿失

把 batch 的影响写进目标函数：配置 $c$ 的每卡吞吐 $R_{\text{gpu}}(c)$ 与达到目标损失所需 token $D^*(c)$ 都随配置改变，优化目标不是最大化 $R_{\text{gpu}}$，而是最小化

$$
T_{\text{conv}}(c) = \frac{D^*(c)}{R_{\text{gpu}}(c)\,N_{\text{gpu}}}
\quad\text{或}\quad
C(c) = \frac{D^*(c)\,p(c)}{3600\,R_{\text{gpu}}(c)} .
$$

对固定 $N_{\text{gpu}}$ 和单价，两个目标都只依赖比值 $D^*(c)/R_{\text{gpu}}(c)$：**只有“每卡每秒有效进展” $R_{\text{gpu}}/D^*$ 才同时决定时间与成本**。这也解释了为什么增大全局 batch 是一把双刃剑：更大的矩阵乘与更少的优化器步数会提高 $R_{\text{gpu}}$，但超过某个临界 batch 后，每个 token 的梯度噪声变小、泛化与优化收益递减，$D^*$ 开始上升；如果 $D^*$ 的相对涨幅超过 $R_{\text{gpu}}$，训练就更慢更贵。学习率、warmup 与权重衰减必须与 batch 一起调整；实践中常用的经验规则是 batch 放大 $k$ 倍时按 $k$ 或 $\sqrt{k}$ 调整学习率，但这不是普适定理，必须用小规模实验验证。

对学习率与 batch 的联合影响，最安全的做法是把 $D^*(c)$ 当作实验测量量：在短程 pilot 上跑若干 token，拟合损失随 token 的下降曲线，再外推到目标损失。这个外推带来了不确定性，尤其是当目标损失很低、曲线斜率变缓时；因此应报告 $D^*$ 的置信区间或至少报告多个 pilot 长度的敏感性。

### 扩展效率与边际吞吐

把规模效应加入时间与成本：

$$
R_{\text{gpu}}(N) = \eta_{\text{scale}}(N)\,R_{\text{gpu},1},
\qquad
T_{\text{conv}}(N) = \frac{D^*}{N\,\eta_{\text{scale}}(N)\,R_{\text{gpu},1}},
\qquad
C_{\text{per token}}(N) = \frac{p}{3600\,\eta_{\text{scale}}(N)\,R_{\text{gpu},1}} .
$$

当 $\eta_{\text{scale}}$ 随 $N$ 下降时，每 token 成本上升比例为 $1/\eta_{\text{scale}}$，时间缩短倍数小于 $N$。MegaScale 的强扩展实验给出了可复算的例子：固定全局 batch 为 6,144、训练 175B 模型，3,072 卡时吞吐为 531.9k tokens/s，12,288 卡时为 1,984.0k tokens/s（[MegaScale](source:megascale)，NSDI 2025，同行评议）。GPU 数变为 4 倍，吞吐只变为 $1{,}984.0/531.9\approx3.73$ 倍，扩展效率约 $3.73/4=93.3\%$；同一组实验里 Megatron-LM 从 466.8k 增到 1,466.8k，只有约 3.14 倍，扩展效率约 78.6%。对应的 MFU 从 59.1% 降到 55.2%（MegaScale）与从 48.7% 降到 41.2%（Megatron-LM）。这说明：**跨节点扩展时，通信、同步与调度让每卡有效吞吐略微下降**；成本按每 token 计会上升约 $1/0.933-1\approx7.2\%$，但墙钟时间仍缩短约 73%。

如果扩展效率降到 1 以下，还存在“加卡是否值得”的决策问题：若目标是最短时间，加卡仍有意义（只要边际吞吐为正）；若目标是成本最优，则应在给定 $D^*$ 下比较 $p(N)/\eta_{\text{scale}}(N)$。实际中，不同规模的单价、抢占概率和排队时间也可能不同，决策不能只看 GPU 数。

### 成本结构与单价杠杆

完整成本应写成

$$
C_{\text{total}} = \underbrace{N_{\text{gpu}} T_{\text{wall}} p}_{\text{GPU 小时}} + \underbrace{C_{\text{storage}} + C_{\text{network}}}_{\text{存储与传输}} + \underbrace{C_{\text{energy}}}_{\text{电与散热}} + \underbrace{C_{\text{redo}}}_{\text{失败重跑与回滚}} + \underbrace{C_{\text{queue}}}_{\text{排队等待}} .
$$

降低成本的杠杆分为两类：一类降低 GPU 小时数（更高 MFU、更好 $D^*$、更低精度提升吞吐），另一类降低单价 $p$（错峰、预留实例、抢占实例、不同 GPU SKU）。低精度同时影响两者：FP8 的峰值算力约为 BF16 的两倍，若内核、通信与数值稳定性允许，$R_{\text{gpu}}$ 上升，$C_{\text{per token}}$ 下降；但量化/缩放开销、额外的数值监控与潜在回滚可能抵消部分收益，而且 DeepSeek-V3 的 FP8 成功并不意味着所有模型都能直接套用（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）。

抢占实例的决策可以用一个近似条件表示。设在按需实例上健康窗口吞吐为 $R_{\text{gpu}}$、有效时间占比为 $\eta_{\text{on}}$、单价为 $p_{\text{on}}$；抢占实例上相应为 $R_{\text{spot}}$、$\eta_{\text{spot}}$、$p_{\text{spot}}$。抢占实例的每 token 成本不高于按需，当且仅当

$$
\frac{p_{\text{spot}}}{R_{\text{gpu,spot}}\,\eta_{\text{spot}}}
\;\le\;
\frac{p_{\text{on}}}{R_{\text{gpu,on}}\,\eta_{\text{on}}} .
$$

若假设两种实例的硬件与内核吞吐相同（$R_{\text{gpu,spot}}=R_{\text{gpu,on}}$），就退化为 $p_{\text{spot}}/p_{\text{on}}\le\eta_{\text{spot}}/\eta_{\text{on}}$。例如按需实例每卡 2.5 美元/小时、有效时间 98%，抢占实例每卡 1.0 美元/小时、有效时间 85%，则 0.4 ≤ 0.867，抢占更省；但如果抢占导致频繁排队与恢复，使有效时间降到 30%，则该条件不再成立。这里 $\eta$ 的定义与计算方式见 [Goodput 单元](unit:sys.train.efficiency.goodput)，本单元只把它作为单价修正因子。

### 基准指标：为什么 MLPerf 看时间到目标质量

MLPerf Training 把“达到目标质量的时间（time-to-train）”作为核心指标：它规定模型、数据集、目标质量与可调范围，要求报告系统配置与精度，并以达到目标质量的墙钟时间排名（[MLPerf Training](source:mlperf-training)，2025，行业标准）。这样做的好处是避免了两种常见失真：只报 tokens/s 会鼓励把 batch 调大、牺牲样本效率；只报单卡峰值则完全不反映系统与收敛。与之对应，阅读任何吞吐声明时都应问：目标损失是多少？$D^*$ 是否变化？精度、batch 与学习率是否可比？统计窗口是否排除了队列与故障？

### 最小规划流程

下面的伪代码给出从候选配置到成本/时间估计的最小流程。输入是一次健康窗口的 pilot 日志与候选配置；输出是帕累托候选与推荐；复杂度与候选数与 pilot token 数成正比，主要是多次短程训练的实验成本。

```text
COMPARE_CONFIGS(configs, model, target_loss, N_gpu, price):
  INPUT: configs = [(batch B, lr, precision, parallel), ...]
         pilot_steps, measured loss-vs-tokens curve per config
  OUTPUT: Pareto set over (T_conv, cost, risk)
  for c in configs:
    R_gpu(c)  = effective_tokens / (pilot_seconds × N_gpu)   // 健康窗口
    D_star(c) = extrapolate_to_target_loss(c)                // 附置信区间
    eta_g(c)  = estimate_goodput_factor(c)                   // 故障/排队按第 5 单元
    G_gpu(c)  = R_gpu(c) × eta_g(c)
    T_conv(c) = D_star(c) / (G_gpu(c) × N_gpu)
    cost(c)   = D_star(c) × price / (3600 × G_gpu(c))
    risk(c)   = width_of_D_star_CI × failure_tail_penalty
  return non_dominated(configs, by=(T_conv, cost, risk))
```

## 手算示例：同一 70B 训练的三种配置

基础配置 A：70B 稠密模型，1,024 张 H100，BF16 稠密峰值 989 TFLOP/s，MFU 40%，则

$$
R_{\text{gpu}} = \frac{0.40\times989\times10^{12}}{6\times70\times10^9}\approx942\ \text{tokens/s/GPU},
$$

集群吞吐 $R\approx1024\times942\approx9.65\times10^5$ tokens/s。目标 $D^*=2\times10^{12}$ token，则 $T=2\times10^{12}/(9.65\times10^5)\approx2.07\times10^6$ s，约 24.0 天；GPU 小时约 $1024\times24.0\times24=5.90\times10^5$。按每卡 2.5 美元/小时计，成本约 147.5 万美元；每 token 成本

$$
\frac{2.5}{3600\times942}\approx7.37\times10^{-7}\ \text{美元/token}
\approx0.737\ \text{美元/百万 token} .
$$

现在比较三种变化：

| 配置 | 每卡吞吐（tokens/s） | 到目标损失所需 token $D^*$ | 墙钟时间 | GPU 小时 | 成本（百万美元） |
| --- | --- | --- | --- | --- | --- |
| A：基线 BF16，batch 不变 | 942 | 2.0T | 24.0 天 | 5.90e5 | 1.475 |
| B：batch 翻倍，吞吐 +25%，但 $D^*$ 增至 2.8T | 1,177.5 | 2.8T | 26.9 天 | 6.60e5 | 1.651 |
| C：同 A，改用 1.0 美元/GPU 小时的抢占实例，有效时间 85% | 942（健康窗口） | 2.0T | 28.2 天 | 6.93e5 | 0.693 |

配置 B 的每卡吞吐比 A 高 25%，但 $D^*$ 增加 40%，结果时间从 24.0 天变成 $2.8\times10^{12}/(1024\times1{,}177.5)\approx2.32\times10^6$ s（26.9 天），GPU 小时与成本都上升；这正是“吞吐提升若损害收敛则得不偿失”的数值例子。配置 C 的墙钟时间变长（因为有效时间只有 85%），但单价降到 1.0 美元/小时，总成本从 147.5 万降到约 69.3 万美元；若公司更在意交付时间，C 未必是首选，因此必须同时报告时间与成本两个维度。

同样的成本核算可以对照公开报告。DeepSeek-V3 预训练 14.8T token 使用 2,664K H800 GPU 小时；全流程 2.788M H800 GPU 小时，按每卡 2 美元/小时计总训练成本为 557.6 万美元，其中预训练 532.8 万美元、上下文扩展 23.8 万美元、后训练 1 万美元（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）。折合预训练每百万 token 约 $5.328\times10^6/(14.8\times10^6)\approx0.36$ 美元；这一数字远低于上面的 0.737 美元/百万 token，原因包括 MoE 仅激活 37B 参数、FP8 吞吐更高以及 H800 单价假设不同，不能直接拿来证明“系统更先进”。报告也明确说明该成本不含前期研究与消融实验，这正是成本口径必须写清边界的例子。

## 变体、比较与权衡

| 指标或口径 | 公式 | 能回答的问题 | 不能回答或易误导之处 |
| --- | --- | --- | --- |
| tokens/s/GPU | $R/N_{\text{gpu}}$ | 当前配置的瞬时处理速度 | 不反映 $D^*$、padding、精度、模型规模 |
| MFU | $6N_{\text{act}}D/(T N_{\text{gpu}} P_{\text{peak}})$ | 算力兑现率、跨并行配置比较 | 不反映收敛效率、故障与排队 |
| 时间到收敛 | $D^*/R$ | 达到目标损失要多久 | 依赖 $D^*$ 的外推；不含排队与失败 |
| 每 token 成本 | $p/(3600 R_{\text{gpu}})$ | 单位产出花费 | 忽略存储、网络、失败重跑、能耗 |
| goodput | 有效 token / 含故障墙钟 | 生产作业真实交付速度 | 需要明确的“有效 token”与统计窗口 |
| MLPerf time-to-train | 达到目标质量的墙钟时间 | 受控条件下系统对比 | 模型/数据集/规则固定，不能外推到任意任务 |

不同杠杆的作用方向与风险：

| 杠杆 | 对 $R_{\text{gpu}}$ 的影响 | 对 $D^*$ 的影响 | 对单价 $p$ 的影响 | 主要风险 |
| --- | --- | --- | --- | --- |
| 增大全局 batch 并调学习率 | 通常上升（GEMM 更饱满、步数更少） | 超过临界 batch 后可能上升 | 不变 | 样本效率下降、超参失配、OOM |
| FP8 低精度 | 矩阵乘峰值约翻倍，端到端提升小于 2 倍 | 可能不变或变差 | 相同硬件下不变 | 数值不稳定、loss spike、需要缩放与回退 |
| 更优并行配置/微批 | 上升（减少气泡与通信暴露） | 通常不变 | 不变 | 显存不足、通信成为新瓶颈、调参成本 |
| 抢占/错峰实例 | 健康窗口不变 | 不变 | 下降 | 中断、排队、恢复与回滚，见 goodput 单元 |
| 提升数据质量/配比 | 不变 | 下降 | 不变 | 数据管线成本、评测噪声、过拟合验证集 |

## 常见误区、反例与成立边界

1. **把 padding token 计入吞吐**。序列打包（packing）后，一个 batch 里可能有大量 padding；按张量形状统计的 tokens/s 会高于有效 token 吞吐。比较配置时必须说明 token 是“有效 token”还是“张量元素数”；前者才进入 $D$ 与成本分母。
2. **“吞吐 +25% 就等于训练快 25%”**。上面的配置 B 是反例：$R_{\text{gpu}}$ 提高 25%、$D^*$ 增加 40%，结果时间反而从 24.0 天增至 26.9 天。只有 $R_{\text{gpu}}/D^*$ 提高才代表端到端进步；如果报告只给吞吐，必须追问目标损失与 $D^*$。
3. **“GPU 翻倍、时间减半、成本不变”**。这只在 $\eta_{\text{scale}}=1$ 且单价不变时成立。MegaScale 从 3,072 卡到 12,288 卡，扩展效率约 93.3%；Megatron-LM 同组实验约 78.6%。当扩展效率下降时，时间缩短倍数小于 GPU 数，每 token 成本按 $1/\eta_{\text{scale}}$ 上升。
4. **“抢占实例一定更便宜”**。只有 $p_{\text{spot}}/p_{\text{on}}\le\eta_{\text{spot}}/\eta_{\text{on}}$（并假设吞吐相同）时才更便宜。抢占实例若带来漫长排队、频繁重启和回滚，有效时间可能远低于其价格折扣；还要考虑存储与网络开销是否随重跑放大。
5. **“成本就是 GPU 小时单价”**。GPU 小时只是最大的一项；失败重跑、排队、存储、网络、能耗与人力都可能显著改变总成本。Llama 3 报告提到其存储集群提供 240 PB、持续写入 2 TB/s、峰值 7 TB/s，检查点写入是突发负载；只按 GPU 单价估算会漏掉这些约束与费用（[Llama 3](source:llama3-2024)，2024，技术报告）。
6. **“小规模 pilot 的吞吐可以外推到大集群”**。MegaScale 的 175B 模型从 3,072 卡到 12,288 卡 MFU 下降约 3.9 个百分点，Llama 3 从 8,192 卡到 16,384 卡 MFU 从 43% 降到 41%，长上下文阶段再降到 38%。通信、batch/DP、故障与调度都会改变结果，外推应带不确定性区间。
7. **“低精度一定按比例降低成本”**。FP8 的峰值算力约为 BF16 的 2 倍，但端到端吞吐提升受非矩阵乘算子、通信、优化器与数据加载限制；如果收敛变差或出现 loss spike 导致回滚，每 token 成本可能不降反升。DeepSeek-V3 展示了 FP8 MoE 训练的可行性，但其结论依赖具体架构、缩放策略与工程实现。
8. **“MLPerf 排名就是训练系统排名”**。MLPerf Training 固定模型、数据集、目标质量与规则，结果反映的是这些受控条件下的时间到目标质量；它不能自动推出任意模型、任意精度或任意数据分布下的成本排序（[MLPerf Training](source:mlperf-training)，2025，行业标准）。

## 研究前沿与开放问题

2024 年以来的公开证据把“时间到收敛”和“每 token 成本”推到了报告中心。

- **时间到目标质量的行业基准**：MLPerf Training 的指标是达到目标质量的时间，并要求报告系统规模、精度与配置（[MLPerf Training](source:mlperf-training)，2025，行业标准）。它直接回应了“只看 tokens/s 会鼓励牺牲收敛”的问题，但尚未覆盖排队、故障与抢占实例等生产因素。
- **超大规模训练的成本与规模**：Llama 3 405B 使用 405B 参数、15.6T token，总计算量约 $3.8\times10^{25}$ FLOPs，在最高 16K H100 上达到 BF16 MFU 38%–43%（[Llama 3](source:llama3-2024)，2024，技术报告/预印本）。它给出了从 FLOPs 到时间与 GPU 规模的公开口径，但未给出完整美元成本。
- **MoE 与 FP8 下的成本前沿**：DeepSeek-V3 以 671B 总参、37B 激活参数训练 14.8T token，全流程 2.788M H800 GPU 小时；按每 GPU 小时 2 美元计算总成本 557.6 万美元，并报告训练全程没有不可恢复的 loss spike 与回滚（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告/预印本）。注意它明确排除了前期研究与消融实验的成本。
- **强扩展与生产稳定性**：MegaScale 在 12,288 卡上报告 55.2% MFU，并给出 3,072 到 12,288 卡的强扩展表（吞吐、迭代时间、MFU 与 Aggregate PFLOP/s）；它同时说明生产任务在数周内经历了超过 100 次修复与恢复（[MegaScale](source:megascale)，NSDI 2025，同行评议）。这把“时间与成本”与第 5 单元的 goodput 联系起来。
- **数据质量改变单位算力收益**：DataComp-LM 的受控数据池实验表明，数据筛选与配比会显著改变相同算力下可达到的质量（[DCLM](source:dclm-2024)，2024，预印本）。这为“$D^*$ 不是常数”提供了公开证据，也说明只优化吞吐会漏掉数据侧的收益。

开放问题包括：① 能否用极小比例的 pilot 训练准确预测 $D^*(B,\text{data},\text{optimizer})$，并给出可信区间？② 在 $10^{25}$ FLOPs 规模下，临界 batch、学习率与模型规模如何联合缩放，MoE 与 FP8 是否改变这些规律？③ 如何把失败重跑、排队、存储与能耗纳入标准化的“每有效 token 成本”？④ 抢占实例、异构 GPU 与弹性缩容能否在不牺牲 $D^*$ 的前提下降低总成本？⑤ 时间到收敛的基准应如何报告置信区间与分位数，而不是单一均值？这些问题都需要可复现的对照实验与更透明的成本披露。

## 自测与面试追问

1. **计算题**：70B 模型、1,024 张 H100、MFU 40%、每卡 BF16 稠密峰值 989 TFLOP/s，则 tokens/s/GPU、每 GPU 小时处理 token 数、每百万 token 成本（单价 2.5 美元/GPU 小时）各是多少？答：约 942 tokens/s/GPU；约 $942\times3600=3.39\times10^6$ token/GPU 小时；约 0.737 美元/百万 token。
2. **判断题**：把全局 batch 翻倍后 tokens/s/GPU 提高 25%，但每卡达到目标损失所需 token 增加 40%。训练是更快还是更慢？请写出比较量。答：比较 $D^*/R_{\text{gpu}}$：基线 $2.0/942=2.12\times10^{-3}$，新配置 $2.8/1{,}177.5=2.38\times10^{-3}$（单位 s·GPU/token 的倒数），后者更大，因此更慢约 12%；上面的手算给出 26.9 天对 24.0 天。
3. **推导题**：为什么在理想线性扩展下“加 GPU”不降低每 token 成本？如果扩展效率随 $N$ 下降，成本如何变化？答：$C_{\text{per token}}=p/(3600 R_{\text{gpu}})$，不含 $N$；若 $R_{\text{gpu}}(N)=\eta(N)R_{\text{gpu},1}$，则成本乘以 $1/\eta(N)$，例如 93.3% 扩展效率对应成本上升约 7.2%。
4. **应用题**：一个团队报告“用抢占实例把 GPU 单价降到 0.35 倍，所以成本降低 65%”。你需要追问哪些量？答：抢占实例的有效时间占比 $\eta_{\text{spot}}$、排队与恢复时间、健康窗口吞吐是否相同、存储与网络重跑成本、$D^*$ 是否因中断或 batch 调整而变化；代入 $p_{\text{spot}}/p_{\text{on}}\le\eta_{\text{spot}}/\eta_{\text{on}}$ 检查条件。
5. **面试追问**：MLPerf Training 为什么不直接用 tokens/s 排名？提示：tokens/s 可以被更大的 batch 或更低的精度/更差的收敛“买”出来；以达到目标质量的时间为准，才能把吞吐与 $D^*$ 一起比较，但仍需读清规则与系统配置。

## 参考资料与覆盖检查

- [MLPerf Training](source:mlperf-training)（2025，行业标准）：以达到目标质量的时间为核心指标，规定模型、数据集与配置报告。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：175B 模型 3,072→12,288 卡强扩展、吞吐与 MFU，以及生产任务的故障恢复经验。
- [Llama 3 技术报告](source:llama3-2024)（2024，技术报告/预印本）：405B/15.6T token、BF16 MFU 38%–43%、存储与检查点写入背景。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（2024，技术报告/预印本）：14.8T token、2.788M H800 GPU 小时、557.6 万美元成本口径。
- [DCLM](source:dclm-2024)（2024，预印本）：受控数据池与配比实验，说明数据质量会改变相同算力下的可达到质量。
- [Megatron-LM 大规模训练](source:megatron-scale)（SC 2021，同行评议）：1T 模型 502 PFLOP/s、并行配置与流水线气泡背景。

### 覆盖检查与边界

本单元覆盖 `sys.train.efficiency.throughput` 的四个要点：tokens/s/GPU 与步时间共同反映吞吐（并给出吞吐损害收敛的反例）；时间到收敛 $=D^*/R$ 受数据质量、优化器与 batch 影响；成本 $=$ GPU 小时乘单价，以及低精度、错峰与抢占实例对单价/GPU 小时的作用；规模扩展时通信与故障使边际吞吐下降（MegaScale 强扩展数据）。与相邻单元的边界：MFU/HFU 与 FLOPs 口径在 [MFU 与有效算力](unit:sys.train.efficiency.mfu)；显存、网络与 GPU 数反推在 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)；故障、排队、检查点与回滚对有效吞吐的定量修正（MTBF、goodput、P50/P95）在 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)；具体优化手段（FlashAttention、FP8、重计算取舍）在 [常见效率优化手段](unit:sys.train.efficiency.optimizations)。本单元不重复推导 MTBF 模型、Roofline 或内核级优化。
