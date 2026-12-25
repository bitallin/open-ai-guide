---
uid: sys.train.efficiency.roofline
kind: unit
title: "容量规划与扩展效率"
description: "给定模型规模、序列长度与目标工期，用算力、显存与网络三本账反推 GPU 数、时间与带宽需求，并量化 Amdahl/Gustafson、扩展效率与 goodput 修正，识别纸面线性扩展为何不可达。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

假设要复现一个 405B 参数、15.6T token 的预训练，要求 60 天完成，手上只有 H100 集群。需要多少张卡？显存放得下吗？每张卡需要多少网络带宽？要不要预留 10% 的卡应对故障？纸面上“算力除以单卡算力”会给出一个漂亮数字，但真正上线时会撞上三类墙：**算力墙**（MFU 随规模下降）、**显存墙**（参数、梯度、优化器、激活、通信缓冲与碎片）、**网络墙**（AllReduce/all-to-all 的跨节点流量与 bisection 带宽）。此外还有**可用性墙**：故障、排队、检查点写入会让有效训练时间低于 100%。

本单元要回答：**怎样把模型 FLOPs 变成一个可执行的容量计划，并在计划中显式计入扩展效率、显存、网络与 goodput？** 我们会把 [MFU 与有效算力](unit:sys.train.efficiency.mfu) 的公式反过来用，建立三本账（算力、显存、网络）与一个折扣率（goodput），再用 405B 与 70B 的算例逐步复算。算子级 Roofline（算术强度、访存受限/计算受限拐点）与 Nsight 测量属于 [性能剖析、基准与能耗](topic:sys.hw.measure)，本单元只把“Roofline 思维”用于集群容量规划。

学完本单元，你应能：

1. 用 $6ND$（及注意力二次项、MoE 激活参数修正）估算训练 FLOPs，并按目标 MFU 反推 GPU 数、训练时间与 GPU 年。
2. 写出混合精度 Adam 的 16 字节/参数状态账本，叠加激活、通信缓冲与碎片，判断给定并行配置是否会 OOM。
3. 推导 AllReduce 每卡流量、跨节点流量与 bisection 带宽下界，并判断训练是算力受限还是网络受限。
4. 用扩展效率、Amdahl 与 Gustafson 公式解释“加卡收益递减”，并用 MegaScale 与 Llama 3 的公开数据核对。
5. 把故障、排队、检查点与重跑折算成 goodput 折扣，给出一个带有效利用率的容量计划。

## 先修与直觉

先修包括：[MFU 与有效算力](unit:sys.train.efficiency.mfu)（$6ND$、MFU 与峰值口径）、[显存管理与重计算](topic:sys.train.memory)（参数/梯度/优化器/激活/碎片）、[集合通信与重叠](topic:sys.train.communication)（Ring AllReduce、AllGather/ReduceScatter 与 All-to-All）以及 [并行策略](topic:sys.train.parallel)（TP/PP/DP/CP/EP 如何切分显存与通信）。[集群调度、容错与检查点](topic:sys.train.cluster) 提供拓扑、故障与排队背景；[性能剖析、基准与能耗](topic:sys.hw.measure) 提供 Roofline 与实测基准。

直觉上，容量规划是给一次长途科考做预算：算力账决定要带多少台发电机、开多久；显存账决定每台机器能装多少燃料与设备；网络账决定车队之间的联络带宽够不够；goodput 折扣是“路上故障、封路、排队”的时间税。这个类比的边界是：三者并不独立——加 TP 会减少显存但增加通信；减重计算会降低步时间但增加显存；batch 增大会摊薄梯度通信但可能改变收敛。因此容量规划不是一次除法，而是一个带约束的固定点问题：改变 GPU 数会改变扩展效率，改变并行配置会改变显存与网络，改变精度会改变峰值与显存，最后还要乘上 goodput。

## 严格定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $N_{\text{act}},\,N_{\text{total}}$ | 激活参数量与总参数量；稠密模型二者相同，MoE 不同 | 个 |
| $D$ | 训练 token 数 | token |
| $L,\,d,\,s$ | 层数、隐藏维度、序列长度 | 无量纲 |
| $C$ | 总训练 FLOPs | FLOP |
| $P_{\text{peak}}$ | 单卡峰值（精度、稠密口径） | FLOP/s |
| $\eta_{\text{mfu}}$ | 目标 MFU（健康窗口） | 无量纲 |
| $\eta_{\text{scale}}$ | 规模扩展效率 | 无量纲 |
| $\eta_g$ | 有效时间占比（goodput 折扣） | 无量纲 |
| $T_{\text{target}}$ | 目标墙钟工期 | s |
| $N_{\text{gpu}}$ | 需要的 GPU 数 | 张 |
| $b_{\text{nic}}$ | 每卡/每节点可用于集合通信的带宽 | 字节/s |
| $M_{\text{grad}}$ | 一次梯度同步的数据量 | 字节 |
| $\tau_{\text{step}}$ | 每步 token 数 | token |

**算力账**：稠密模型的总 FLOPs 与长上下文修正为

$$
C \approx 6\,N_{\text{act}}\,D + 12\,L\,d\,D\,s ,
$$

其中第二项只在长序列显著；MoE 用 $N_{\text{act}}$（每 token 激活参数），但显存账要用 $N_{\text{total}}$。给定目标工期、MFU 与 goodput，所需 GPU 数为

$$
N_{\text{gpu}} = \frac{C}{\eta_{\text{mfu}}\,\eta_g\,P_{\text{peak}}\,T_{\text{target}}},
\qquad
T_{\text{wall}} = \frac{C}{\eta_{\text{mfu}}\,\eta_g\,P_{\text{peak}}\,N_{\text{gpu}}} .
$$

若只知道健康窗口 MFU 而不含 goodput，令 $\eta_g=1$ 即得到“理想下限”；实际计划应把 $\eta_g$ 作为单独因子估出，方法见 [Goodput 单元](unit:sys.train.efficiency.goodput)。GPU 年数为

$$
Y_{\text{gpu}} = \frac{C}{\eta_{\text{mfu}}\,P_{\text{peak}}\cdot 365\cdot24\cdot3600}
= \frac{6N_{\text{act}}D}{\eta_{\text{mfu}}P_{\text{peak}}\cdot 3.156\times10^{7}} .
$$

**显存账**：混合精度 Adam 的每参数状态为 BF16 权重 2 字节、BF16 梯度 2 字节、FP32 主权重 4 字节、一阶矩 4 字节、二阶矩 4 字节，共 $2+2+4+4+4=16$ 字节/参数。每卡峰值为

$$
M_{\text{gpu}} \approx \frac{16\,N_{\text{total}}}{\text{分片倍数}}
+ M_{\text{act}} + M_{\text{comm}} + M_{\text{tmp}} + M_{\text{frag}},
$$

其中分片倍数取决于 DP/FSDP、TP、PP、EP 的组合与复制因子；$M_{\text{act}}$ 为在飞激活；$M_{\text{comm}}$ 为通信缓冲与工作区；$M_{\text{tmp}}$ 为临时张量；$M_{\text{frag}}$ 为碎片与保留余量（工程上常预留 10%–20%）。激活可按 Korthikanti 等人的分层公式估算：在不使用模型并行、采用其选择性重算实现时，单层激活约

$$
M_{\text{act,layer}} \approx s\,b\,h\left(34 + 5\,\frac{a\,s}{h}\right)\ \text{字节},
$$

其中 $a$ 为注意力头数、$b$ 为微批大小；叠加 TP/SP 后除以 $t_{\text{tp}}$，再乘该 stage 的层数 $L/p$ 与在飞微批数（[选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议）。这是其特定 GPT 类实现与架构下的估算，用于量级判断而非精确承诺；不同 MLP（如 SwiGLU）、GQA、重计算策略都会改变常数。

**网络账**：对一个 $N_{\text{dp}}$ 卡的数据并行组，Ring AllReduce 每卡发送的数据量约为

$$
V_{\text{rank}} \approx 2\,\frac{N_{\text{dp}}-1}{N_{\text{dp}}}\,M_{\text{grad}}
\;\approx\; 2\,M_{\text{grad}}\quad (N_{\text{dp}}\gg 1).
$$

其中 BF16 梯度 $M_{\text{grad}}\approx 2N_{\text{total}}$ 字节。若这些流量全部经过网卡，则每卡所需带宽近似为 $V_{\text{rank}}/t_{\text{step}}$；把计算时间 $t_c=6N_{\text{act}}\tau_{\text{step}}/(N_{\text{gpu}}\eta P)$ 与通信时间 $t_{\text{comm}}=2M_{\text{grad}}/b_{\text{nic}}$ 取平衡，可得到“不被梯度通信卡住的最小每步 token 数”：

$$
\tau_{\text{step}} \;\ge\; \frac{2\,M_{\text{grad}}\,N_{\text{gpu}}\,\eta_{\text{mfu}}\,P_{\text{peak}}}{6\,N_{\text{act}}\,b_{\text{nic}}}
\;\xrightarrow{M_{\text{grad}}=2N_{\text{act}}}\;
\frac{2\,N_{\text{gpu}}\,\eta_{\text{mfu}}\,P_{\text{peak}}}{3\,b_{\text{nic}}} .
$$

这个平衡式说明：在 BF16 梯度与 Ring AllReduce 近似下，最小 batch token 数与模型参数量无关，只与 GPU 数、MFU、峰值与网卡带宽有关——大模型只是把同样的相对开销放大到更多卡上。它默认梯度通信不可重叠；有重叠时可把 $t_{\text{comm}}$ 的暴露部分降低，但仍需要同等总带宽。FSDP/ZeRO-3 还会增加前向 AllGather 与反向 ReduceScatter，每步通信量约为模型字节数的 3 倍，具体公式在 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 与集合通信单元，容量规划时应按实际并行实现替换 $V_{\text{rank}}$。

bisection 带宽是另一个约束。对单次 AllReduce，每卡注入约 $2M_{\text{grad}}$，$N_{\text{dp}}$ 卡总注入量约 $2N_{\text{dp}}M_{\text{grad}}$；任一网络割的流量不超过两侧较小总注入量，等分时上界约为 $N_{\text{dp}}M_{\text{grad}}$。因此若要求该集合在 $t_{\text{step}}$ 内完成，bisection 带宽至少要满足

$$
B_{\text{bisect}} \;\gtrsim\; \frac{N_{\text{dp}}\,M_{\text{grad}}}{t_{\text{step}}} .
$$

MoE 的 all-to-all 与 CP 的 KV 交换要单独核算：其总量随路由 token 数、top-$k$、隐藏维度与 EP/CP 度数增长，且对负载不均与 incast 更敏感；机制见 [并行策略](topic:sys.train.parallel) 中的 EP 与 SP/CP 单元。

**扩展效率与强/弱扩展**：

$$
\eta_{\text{scale}}(N) = \frac{R(N)}{N\,R_1},
\qquad
T_{\text{conv}}(N) = \frac{D^*}{N\,\eta_{\text{scale}}(N)\,R_1},
\qquad
C_{\text{per token}}(N) \propto \frac{1}{\eta_{\text{scale}}(N)} .
$$

Amdahl 强扩展（问题规模固定）给出 $S(N)=1/((1-f)+f/N)$，其中 $f$ 为可并行比例；Gustafson 弱扩展（每卡工作量固定、问题规模随 $N$ 增大）给出 $S(N)=N-f(N-1)$。训练通常介于两者之间：token 数固定时接近强扩展；全局 batch 随卡数增长时接近弱扩展，但 batch 改变 $D^*$，所以不能只用 Gustafson 的“效率无损”下结论。

**假设**：同上，$C$ 不含重计算；若使用重计算，应把 $\eta_{\text{mfu}}$ 理解为含重算开销后的有效值，或把 $C_{\text{hw}}$ 放入分子。显存账按 BF16 权重、BF16 梯度、FP32 优化器状态；若使用 FP8 主权重/通信压缩、ZeRO-Offload 或核外状态，要逐项替换字节数。网络账按 BF16 梯度、Ring AllReduce、全部流量过网卡；实际拓扑中节点内 NVLink 流量不应计入网卡带宽，因此应把 $N_{\text{dp}}$ 与跨节点流量按拓扑折算。

## 推导、账本与固定点求解

### 从 FLOPs 到工期：为什么 GPU 数需要迭代

如果 $\eta_{\text{mfu}}$ 是常数，GPU 数就是一次除法。但扩展效率与 MFU 随规模变化，计划应写成固定点：

$$
N = \frac{C}{\eta_{\text{mfu}}(N)\,\eta_g(N)\,P_{\text{peak}}\,T_{\text{target}}} .
$$

可以先假设一个初始 $\eta$，算出 $N$，再查该规模下的 $\eta(N)$（来自历史作业或小规模 pilot），重复 2–3 次。例如用 Llama 3 的公开 MFU：目标 60 天完成 405B/15.6T token，$C=3.79\times10^{25}$、$P_{\text{peak}}=989$ TFLOP/s。若取 43% MFU，需约 17,200 卡；若取 41%，需约 18,000 卡；若长上下文阶段只有 38%，则需约 19,460 卡。把结果取整到拓扑友好的数（如 16,384 或 32,768），再回代算实际工期：16,384 卡、41% MFU 约 66 天；若 MFU 只有 38%，则约 71 天。这个“迭代—取整—回代”的流程比单次除法更能暴露风险：MFU 差 3 个百分点，GPU 数与工期就差约 8%–10%。

下面的伪代码把算力、显存、网络与 goodput 四步合成一个容量规划流程。输入是模型与目标，输出是候选并行配置下的 GPU 数、工期、显存与网络余量；复杂度是每次迭代 $O(1)$ 的公式计算加一次 disco/实测峰值查询，实际成本在获取 $\eta(N)$ 与 $\eta_g(N)$ 的数据。

```text
PLAN_CAPACITY(model, D, target_days, P_peak, precision):
  INPUT: N_act, N_total, L, d, s, D, target_days, P_peak
         eta_mfu(N), eta_goodput(N) 的初值与查询函数
         HBM, TP/PP/DP/CP/EP 候选组合
  OUTPUT: 可行配置列表，含 N_gpu, 工期, 显存峰值, 网络需求
  C = 6 × N_act × D + 12 × L × d × D × s        // 长上下文时加二次项
  eta = eta_mfu(N0)                             // 初始估计
  repeat 2–3 次:
      N = ceil(C / (eta × eta_goodput(N) × P_peak × target_days × 86400))
      eta = eta_mfu(N)                          // 用 pilot/历史曲线更新
  for each (tp, pp, dp, cp, ep) with tp×pp×dp×cp×ep == N:
      M_state = 16 × N_total / (dp × tp × pp)           // EP 时专家参数另按 ep 分片
      M_act = activation_bytes(L, d, s, heads, micro_batch, in_flight, tp, pp, cp)
      if M_state + M_act + M_comm + M_tmp + M_frag > HBM × 0.9: continue
      V_rank = 2 × (dp − 1)/dp × (2 × N_total)          // BF16 梯度、Ring AllReduce
      if V_rank / step_seconds > nic_bandwidth: continue
      if dp × (2 × N_total) / step_seconds > bisection_bandwidth: continue
      keep (N, tp, pp, dp, cp, ep, T_wall = target_days / eta_goodput)
  return feasible_sorted_by_cost_or_time
```

### 显存账的分片与复制

显存账最容易犯的错是把 16 字节/参数直接除以总 GPU 数。实际上并行维度对显存的切分不同：

- **DP/FSDP**：把优化器状态、梯度与参数分片到数据并行组；FSDP/ZeRO-3 在需要时把参数 all-gather 回完整形状，因此峰值显存包含“分片状态 + 当前层完整参数 + 激活”。
- **TP**：把层内权重与激活按隐藏维切开，同时复制到每个 DP 组；TP 度增加会降低每卡权重与激活，但增加层内通信。
- **PP**：把 $L$ 层分成 $p$ 个 stage，每卡只放 $L/p$ 层；但流水线在飞微批会增加激活，1F1B 下激活量随级数/在飞微批增长。
- **EP**：把专家分到不同 rank，总参数显存下降，但每个 rank 还要保存路由表、token 重排缓冲与 all-to-all 工作区；负载不均会让缓冲按最坏情况估计。
- **CP/SP**：把序列维切分到不同 rank，主要减少长序列激活与 KV；通信量与因果掩码处理相关。

因此一个更可操作的每卡估计是

$$
M_{\text{gpu}} \approx \frac{16N_{\text{total}}}{N_{\text{dp-shard}}} \cdot \frac{1}{t_{\text{tp}}}\,\frac{1}{p}
+ \frac{L}{p}\cdot m_{\text{inflight}}\cdot\frac{s b h\left(34+5as/h\right)}{t_{\text{tp}}\,c_{\text{cp}}}
+ M_{\text{comm}} + M_{\text{tmp}} + M_{\text{frag}},
$$

其中 $N_{\text{dp-shard}}$ 是 FSDP 分片组大小、$m_{\text{inflight}}$ 是每 stage 在飞微批数、$c_{\text{cp}}$ 是 CP 度。这个式子仍依赖具体实现（FSDP 的 all-gather 峰值、重计算策略、GQA 的 KV 头数等），所以工程上用“公式估 + 分配器快照/实测峰值”互相校验，而不是只信一个数。

### 网络账：把通信变成容量约束

对 70B BF16 模型，$M_{\text{grad}}=140$ GB。若 DP 组为 64 卡，Ring AllReduce 每卡发送约 $2\times63/64\times140\approx275.6$ GB/步；如果每卡网卡带宽是 400 Gb/s（50 GB/s），仅梯度同步就需约 5.5 s。若全局每步只处理 4M token、2048 卡、MFU 40%，计算时间约 2.07 s，通信暴露会远大于计算；按上式的平衡条件，每步至少要处理约 $10.8$M token，才能让计算时间与通信时间相抵。若 FP8 或 BF16 梯度压缩把 $M_{\text{grad}}$ 减半，平衡 token 数也随之下调。

bisection 下界同样可用于校核拓扑。上例 DP=64、$M_{\text{grad}}=140$ GB，总注入量约 $2\times64\times140=17.9$ TB，等分上界约 8.96 TB；若允许 5.6 s 完成，则 bisection 需约 1.6 TB/s。这一数字应与集群的 leaf/spine 带宽、rail 优化与 ECMP 设计对照；很多“纸面算力足够”的计划就是在这里失败。对 MoE，all-to-all 的流量还要乘以 dispatch/combine 两次与 top-$k$，并计入专家并行度与容量因子带来的 padding；对长上下文 CP，KV 交换量与 $L$、$s$、注意力头数相关。具体通信原语与拓扑机制属于 [拓扑与通信域](topic:sys.train.communication) 与 [专家并行（EP）](unit:sys.train.parallel.ep)。

### 扩展效率：Amdahl、Gustafson 与经验曲线

Amdahl 适合回答“固定问题规模下，无限加卡最多快多少”。若串行/不可并行部分占 $1-f=5\%$，即使 $N\to\infty$ 最多快 20 倍；$N=16$ 时 $S=1/(0.05+0.95/16)\approx9.1$，相对 16 卡只有 57% 效率。训练中“不可并行部分”往往不是单线程串行，而是通信延迟、同步等待、流水线气泡、检查点与故障，这些并不随卡数线性缩减，所以 Amdahl 的 $f$ 可视为经验拟合。Gustafson 适合回答“每卡工作量固定、问题规模随卡数扩大”时的效率：$S=N-f(N-1)$；当 $f=0.05$、$N=16$ 时为 15.25，效率 95%。训练中把全局 batch 随卡数放大接近弱扩展，但 batch 过大会改变 $D^*$，所以弱扩展的“效率无损”并不等于端到端时间到收敛等比例改善。

经验曲线可以用 $\eta_{\text{scale}}(N)$ 直接刻画。MegaScale 的 175B 强扩展数据给出：3,072 卡时吞吐 531.9k tokens/s、MFU 59.1%；12,288 卡时 1,984.0k tokens/s、MFU 55.2%；扩展效率约 93.3%，MFU 下降约 3.9 个百分点（[MegaScale](source:megascale)，NSDI 2025，同行评议）。Llama 3 405B 在 8,192 卡（DP=64）时 MFU 43%，16,384 卡（DP=128）时 41%，128K 序列的 16,384 卡阶段为 38%（[Llama 3](source:llama3-2024)，2024，技术报告）。这些数据说明：**“纸面线性”在真实规模上通常会打 3%–10% 的折扣，长上下文与更细的并行维会再打折**；容量计划应留出相应余量，而不是按 100% 扩展效率写承诺。

## 手算示例：405B 的 60 天计划与 70B 的网络账

### 405B / 15.6T token / 60 天需要多少卡

已知 $C=6\times405\times10^9\times15.6\times10^{12}=3.79\times10^{25}$ FLOPs，$P_{\text{peak}}=989\times10^{12}$ FLOP/s，$T_{\text{target}}=60\times86{,}400=5.184\times10^6$ s。按 $\eta_{\text{mfu}}=40\%$：

$$
N = \frac{3.79\times10^{25}}{0.40\times989\times10^{12}\times5.184\times10^6}
\approx 18{,}485 .
$$

按不同 MFU 的敏感性：43% 约需 17,200 卡，41% 约需 18,000 卡，38% 约需 19,460 卡。取拓扑友好的 16,384 卡时，回代得到 43% 约 63 天、41% 约 66 天、38% 约 71 天；若再乘 goodput 0.90（故障与排队），41% 的时间约为 $66/0.90\approx73$ 天。此时 GPU 小时约 $16{,}384\times73.4\times24\approx2.89\times10^7$，按每卡 2.5 美元/小时计成本约 7,210 万美元；GPU 年约 $2.89\times10^7/8{,}760\approx3{,}290$。若取 32,768 卡，时间会进一步缩短，但 GPU 小时与成本通常更高（扩展效率下降、故障率上升），需要与工期价值一起权衡。

### 显存：状态占多少，激活占多少

405B 参数按 16 字节/参数为 $6.48$ TB 状态；若在 16,384 张卡上完全分片，平均每卡仅约 395 MB——这说明“参数/梯度/优化器”不是主要显存压力，激活与通信缓冲才是。换一个更小的 70B 配置：$16\times70\times10^9=1.12$ TB，若只在 DP=32 内分片，每卡状态约 35 GB；若再加上 TP=8、PP=4，权重/激活的切分更细，但每卡仍需为在飞激活付费。

用 Korthikanti 的分层公式做一个量级估算：设 $L=80$、$h=8{,}192$、$a=64$、$s=4{,}096$、$b=1$、TP=8、PP=4，在飞微批 $m_{\text{inflight}}=4$。单层激活为

$$
4{,}096\times8{,}192\times\left(34+5\times\frac{64\times4{,}096}{8{,}192}\right)
\approx 3.355\times10^7\times194
\approx 6.51\ \text{GB}.
$$

除以 TP=8 得每卡每层约 0.814 GB，乘以 $L/p=20$ 层得约 16.3 GB/在飞微批；$m_{\text{inflight}}=4$ 时约 65.2 GB。再加上 35 GB 的状态（若未进一步 TP/PP 切分）会明显超过 80 GB；需要减少在飞微批、增加 PP/TP 或启用选择性重计算。这个例子也说明：**显存计划要按“状态 + 激活 × 在飞微批 + 通信缓冲 + 余量”逐项相加，不能只算参数**。

### 网络：70B 的通信平衡点与 bisection

70B BF16 梯度 $M_{\text{grad}}=140$ GB，DP=64 时每卡 Ring AllReduce 约 275.6 GB/步。假设每卡可用 50 GB/s 的跨节点带宽，则纯通信时间约 $275.6/50\approx5.51$ s。2048 卡、MFU 40%、每步 4M token 时，计算时间约

$$
\frac{6\times70\times10^9\times4\times10^6}{2048\times0.40\times989\times10^{12}}
\approx 2.07\ \text{s}.
$$

通信暴露大于计算，训练会被网络拖住；按平衡式，每步至少需要约 $10.8$M token 才能让计算时间升到 5.6 s 左右（此时梯度通信可以被重叠隐藏，或至少与计算相当）。bisection 下界为 $64\times140\text{ GB}/5.6\text{ s}\approx1.6$ TB/s；若实际网络 bisection 只有 1 TB/s，则通信时间会进一步拉长，实际吞吐低于模型预测。这个例子说明：**在固定 DP 与模型下，增大每步 token 数（梯度累积/更大 batch）是摊薄梯度通信的主要手段，但它同时改变 $D^*$ 与显存，需要联合权衡**。

## 变体、比较与权衡

| 账本 | 关键公式 | 主要输入 | 典型瓶颈 | 常见误算 |
| --- | --- | --- | --- | --- |
| 算力 | $N=C/(\eta_{\text{mfu}}P T)$，$C\approx6N_{\text{act}}D$ | 模型、token、峰值、目标工期、MFU | MFU 随规模下降；长上下文二次项 | 用总参算 MoE；用稀疏峰值；忽略重计算 |
| 显存 | 16 字节/参数状态 + 激活 + 通信缓冲 + 碎片 | 并行组合、微批、序列长度、重计算 | 激活与在飞微批；碎片；通信工作区 | 只算参数；把 16 字节直接除以总卡数；忽略 TP 复制 |
| 网络 | $V_{\text{rank}}\approx2M_{\text{grad}}$；$B_{\text{bisect}}\gtrsim N_{\text{dp}}M_{\text{grad}}/t_{\text{step}}$ | DP/EP/CP 度、梯度精度、拓扑 | 跨节点梯度、MoE all-to-all、incast | 只算平均带宽；忽略 bisection；把 NVLink 流量算到网卡 |
| goodput | 乘 $\eta_g$，见第 5 单元 | MTBF、检查点间隔、恢复、排队 | 故障、重启、检查点写入 | 按 100% 有效时间排期 |

扩展模型的适用性：

| 模型 | 公式 | 回答的问题 | 适用边界 |
| --- | --- | --- | --- |
| Amdahl 强扩展 | $S=1/((1-f)+f/N)$ | 固定问题规模时加卡的极限收益 | 把通信/同步/故障折算成“不可并行比例”只是经验拟合 |
| Gustafson 弱扩展 | $S=N-f(N-1)$ | 每卡工作量固定、问题规模随卡增长 | 训练中 batch 增大会改变 $D^*$，效率无损不等于时间到收敛同比改善 |
| 经验扩展效率 | $\eta_{\text{scale}}(N)=R(N)/(NR_1)$ | 由 pilot 预测实际吞吐与成本 | 依赖模型、拓扑、精度与软件栈，跨环境外推需谨慎 |
| 固定点容量模型 | $N=C/(\eta(N)\eta_g(N)PT)$ | 给定工期反推卡数并迭代校正 | $\eta(N)$ 未知时需用公开数据或实测 pilot 估计 |

## 常见误区、反例与成立边界

1. **“算力够就 linearly 扩展”**。固定 batch 的强扩展下，MegaScale 从 3,072 到 12,288 卡的扩展效率约 93.3%，Megatron-LM 约 78.6%；Llama 3 的 MFU 从 8,192 卡的 43% 降到 16,384 卡的 41%，长上下文再降到 38%。计划里不写这些折扣，就会把 60 天的承诺做成 70 天。
2. **显存只算参数**。405B 的 16 字节/参数状态在 16,384 卡上平均只有约 395 MB/卡，真正让训练 OOM 的通常是激活、在飞微批、通信缓冲与碎片；70B 例子里 4 个在飞微批就能贡献约 65 GB 激活。只算参数会严重低估所需显存。
3. **把 16 字节/参数当作普适常数**。FP8 权重/通信、ZeRO-Offload、SGD 无动量、序列并行与重计算都会改变字节数；MoE 的总参数与激活参数还分别进入显存与 FLOPs 两个不同的账本。引用 16 字节时必须写清“BF16 权重 + BF16 梯度 + FP32 主权重与 Adam 状态、未计激活与通信缓冲”。
4. **忽略网络 bisection 与 All-to-All**。每卡平均带宽够，不代表网络割够；上例 70B DP=64 需要约 1.6 TB/s 的 bisection，MoE 的 all-to-all 还会随 top-$k$、容量因子与专家不均衡放大。通信重叠可以隐藏暴露时间，但不会创造带宽。
5. **把 NVLink 流量算进网卡带宽**。TP 通信通常限制在节点内 NVLink 域；把所有集合通信都按跨节点核算会高估网络需求，反过来把 TP 度设得超过节点内 GPU 数则会让 TP 通信走慢速网络，代价常被低估。
6. **忽略 goodput**。按 100% 有效时间排 60 天，实际 90% 有效时间就需要约 73 天（以 41% MFU、16,384 卡计），GPU 小时与成本增加约 11%；故障率还随 GPU 数上升，MTBF 缩短，容量计划应为恢复、检查点与排队留出余量（见 [Goodput 单元](unit:sys.train.efficiency.goodput)）。
7. **用 Amdahl 的极限替代真实瓶颈**。Amdahl 假设“不可并行部分”是固定比例；训练中通信、同步、故障和调度会随规模与拓扑变化，比例不是常数。把 5% 串行比例套到万卡，既可能高估也可能低估实际效率。
8. **忽略长上下文注意力项与 MoE 的 FLOPs 口径**。$6ND$ 在 $s$ 接近 $6d$ 时开始显著（$d=16{,}384$ 时 128K 上下文二次项约为 $6ND$ 的 133%）；MoE 若用总参算成本也会高估数倍到十几倍。容量规划必须与 [MFU 与有效算力](unit:sys.train.efficiency.mfu) 的口径一致。

## 研究前沿与开放问题

- **万卡容量与扩展**：MegaScale 在 12,288 张 Ampere GPU 上训练 175B 模型，报告 55.2% MFU，并给出 3,072→12,288 卡的强扩展表（吞吐、迭代时间、MFU、Aggregate PFLOP/s）；其工程经验包括网络拓扑、集合通信初始化优化（2,048 卡初始化从约 1,047 s 降到 361 s）与慢卡诊断（[MegaScale](source:megascale)，NSDI 2025，同行评议）。这说明容量规划除了 FLOPs，还要把启动、检查点与故障恢复纳入工期。
- **超大规模稠密训练口径**：Llama 3 405B 在最高 16K H100 上训练 15.6T token，报告 BF16 MFU 38%–43%、>90% 有效训练时间，并给出存储（240 PB、持续 2 TB/s、峰值 7 TB/s）与检查点（每卡 1 MB–4 GB 状态）的规模信息（[Llama 3](source:llama3-2024)，2024，技术报告/预印本）。这些数字可直接用作显存外存储与检查点 I/O 的容量规划输入。
- **系统基准的时间到目标质量**：MLPerf Training 以模型、数据集、目标质量与配置报告为核心，年度更新负载与规则（[MLPerf Training](source:mlperf-training)，2025，行业标准）。它提供了作者可对比的系统规模与时间到收敛数据，但规则与硬件更新快，跨版本比较需谨慎。
- **内存墙与带宽受限**：AI and Memory Wall 综述指出，模型规模与数据移动的增长快于带宽提升，带宽与容量成为训练和推理的共同约束（[AI and Memory Wall](source:ai-memory-wall)，IEEE Micro 2024，同行评议）。这与本单元的网络账、激活公式互补：容量规划不能只看 FLOPs。
- **激活显存的解析模型**：选择性重计算工作给出每层激活的估算公式与张量并行/序列并行下的缩放，并报告 1T 模型上的 MFU/HFU（[选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议）。这类公式是显存账本的起点，但常数依赖架构与实现。
- **Roofline 作为建模传统**：Roofline 原始论文给出算术强度与带宽/算力上界的视觉模型（[Roofline](source:roofline-2009)，CACM 2009，同行评议）；本单元把它的“瓶颈比较”思想用到集群算力/显存/网络三本账。

开放问题：① 如何用少量 pilot 学习 $\eta_{\text{mfu}}(N)$ 与 $\eta_g(N)$ 的联合曲线，并给出容量计划的置信区间？② 在 MoE、长上下文 CP 与异构/抢占集群中，显存、网络与 goodput 的耦合约束如何自动求解？③ FP8/FP4 与低精度通信会如何改变算力峰值、显存与网络三本账的平衡点？④ 如何把启动、检查点、排队与故障恢复的成本纳入标准化的“时间到训练”预测？⑤ 数据中心功率封顶、冷却与能耗约束如何反作用于容量与扩展效率？这些问题依赖大规模实测与可复现基准，公开数据仍有限。

## 自测与面试追问

1. **计算题**：405B、15.6T token、H100 BF16 稠密 989 TFLOP/s、40% MFU、目标 60 天，需要多少卡？若取 16,384 卡，实际约需多少天？答：$C=3.79\times10^{25}$，$N\approx18{,}485$；取 16,384 卡时约 67.7 天（按 40%），若按 41% 约 66 天，再乘 goodput 0.9 约 73 天。
2. **推导题**：70B BF16、DP=64、每卡 50 GB/s 跨节点带宽，Ring AllReduce 每卡多少字节？每步至少多少 token 才能不被梯度通信拖住（2048 卡、MFU 40%、H100）？答：每卡约 275.6 GB；平衡 token 数约 $2N_{\text{gpu}}\eta P/(3b)=2\times2048\times0.4\times989\times10^{12}/(3\times50\times10^9)\approx1.08\times10^7$ token。
3. **概念题**：为什么 405B 的 16 字节/参数状态在 16,384 卡上平均只有约 395 MB/卡，却仍可能 OOM？提示：激活（按层、序列、微批、在飞微批增长）、通信缓冲与工作区、碎片、TP/PP 的复制与 all-gather 峰值。
4. **比较题**：Amdahl 与 Gustafson 分别适合回答训练扩展的什么问题？各有什么局限？提示：固定 token 的强扩展 vs batch 随卡增长的弱扩展；前者把通信/故障折算成串行比例，后者忽略 batch 对 $D^*$ 的影响。
5. **设计题**：老板要求“60 天内完成、预留 10% 卡做故障冗余”，你如何把 goodput 纳入容量计划？提示：先按健康窗口算 $N$，再除以 $\eta_g$ 或乘以冗余系数；同时估计故障率随 $N$ 的增长（集群 MTBF 与单卡 MTBF 的关系）、检查点间隔与恢复时间，并给出 P50/P95 工期，详见 [Goodput 单元](unit:sys.train.efficiency.goodput)。

## 参考资料与覆盖检查

- [MegaScale](source:megascale)（NSDI 2025，同行评议）：12,288 卡、175B、55.2% MFU、强扩展表与启动/通信/故障工程经验。
- [Llama 3 技术报告](source:llama3-2024)（2024，技术报告/预印本）：405B/15.6T token、3.8e25 FLOPs、38%–43% MFU、存储与检查点规模。
- [选择性重计算](source:selective-activation-recompute)（MLSys 2023，同行评议）：每层激活公式、TP/SP 下的缩放、MFU/HFU 与 1T 模型数据。
- [AI and Memory Wall](source:ai-memory-wall)（IEEE Micro 2024，同行评议）：带宽/容量与模型规模增长的矛盾。
- [Roofline](source:roofline-2009)（CACM 2009，同行评议）：算术强度与瓶颈比较的建模传统。
- [MLPerf Training](source:mlperf-training)（2025，行业标准）：时间到目标质量的系统基准。
- [Megatron-LM 大规模训练](source:megatron-scale)（SC 2021，同行评议）：并行组合、气泡与 A100 峰值校验。

### 覆盖检查与边界

本单元覆盖 `sys.train.efficiency.roofline` 的四个要点：用 $6ND$ 估 FLOPs 并按目标 MFU 反推 GPU 数与训练时间；显存估算覆盖参数、梯度、优化器、激活与通信缓冲；跨节点扩展核算 AllReduce/All-to-All 流量与 bisection；把故障重启、排队与检查点写入后的有效利用率（goodput）纳入计划。与相邻单元的边界：算子级 Roofline、Nsight 与基准方法属于 [性能剖析、基准与能耗](topic:sys.hw.measure)（尤其其 `roofline` 单元）；$6ND$ 与 MFU/HFU 的口径属于 [MFU 与有效算力](unit:sys.train.efficiency.mfu)；显存公式的完整推导与重计算机制属于 [显存管理与重计算](topic:sys.train.memory)；并行维与集合通信下界属于 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；MTBF、检查点间隔与 P50/P95 的定量推导属于 [Goodput 单元](unit:sys.train.efficiency.goodput)（本单元只把 $\eta_g$ 作为输入因子）；优化手段的端到端收益属于 [常见效率优化手段](unit:sys.train.efficiency.optimizations)。本单元不重复讲内核优化、NCCL 调优或故障分类。
