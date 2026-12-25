---
uid: sys.hw.measure.roofline
kind: unit
title: Roofline 分析与 MFU
description: 从 6ND 估算、注意力二次项与 MoE 激活参数口径出发，推导 MFU 与时间分解，区分 MFU、带宽利用率与 goodput，并用 70B 模型完整手算。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

70B 稠密模型、12 token/参数、2,048 张 H100 上 40% MFU：60% 去了哪里？是内核效率只有六成、流水线气泡、暴露通信、选择性重计算，还是分母用了错误的峰值口径？**MFU（Model FLOPs Utilization）** 用“模型需要的浮点运算”除以“峰值乘墙钟时间”，是跨并行配置与集群规模比较训练效率的通用语言；但它不是 GPU 忙率，也不是训练任务的全部效率。

学完本单元，你应能：

1. 推导 $6ND$，说明长上下文注意力二次项、MoE 激活参数、重计算与精度/稀疏峰值口径。
2. 写出 MFU 定义并把损失分解为内核效率、暴露计算占比与重计算因子。
3. 手算 70B 模型在给定 token 数、GPU 数与 MFU 下的训练时间、注意力修正与时间归因。
4. 区分 MFU、硬件 FLOPs 利用率、带宽利用率与 goodput，说明 decode 为何应看带宽与每 token 延迟。

## 先修与直觉

需要 [Roofline 与算术强度](unit:sys.hw.gpu.roofline) 的算子上界、[Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 的精度/稀疏口径、[性能剖析与 Nsight 工具](unit:sys.hw.measure.nsight) 的步时间测量与 [基准与可复现对比](unit:sys.hw.measure.benchmark) 的统计口径。训练侧 [MFU 与有效算力](unit:sys.train.efficiency.mfu)、[Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput) 与推理侧 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) 负责各自专题；低精度与 KV 分别见 [低精度数值格式与训练数值](topic:sys.hw.precision) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)。

直觉上，MFU 像**工厂有效工时比例**：模型要加工的“标准件”是 $6ND$ 次浮点运算，机器满负荷能力是峰值乘墙钟时间，比值就是模型工作被硬件兑现的比例；停机（通信、气泡、数据等待）、返工（重计算）与慢机器（低内核效率）都会拉低它。边界：MFU 不关心收敛质量与 token 效率；不含故障、排队与重试的时间损失（这些进入 goodput）；分子与分母的口径必须一致。

## 定义、符号与假设：FLOPs、峰值与 MFU

设模型参数量 $N$、训练 token 数 $D$、层数 $L$、隐藏维 $d$、序列长度 $s$、GPU 数 $N_{\text{gpu}}$、单卡峰值 $P_{\text{peak}}$、墙钟时间 $T_{\text{wall}}$；一次乘加计 2 FLOP。

**稠密线性项。** 对稠密线性层，前向每个参数每 token 约 2 FLOPs，反向约 4 FLOPs，合计约 6；故

$$
C_{\text{model}}^{\text{lin}}\approx 6ND.
$$

该式忽略嵌入/输出投影、LayerNorm、softmax、激活与注意力二次项，假设稠密矩阵乘主导。计入完整注意力后，训练 FLOPs 约为

$$
C_{\text{train}}\approx 6ND+12Ls^{2}d\cdot\frac{D}{s}=6ND+12LsdD,
$$

其中每个序列前向的 $QK^\top$ 与 $AV$ 约为 $4Ls^{2}d$，反向再乘约 2 倍；因果掩码使有效区域约减半。若用标准 Transformer 的 $N\approx12Ld^{2}$（不含嵌入），注意力项与 $6ND$ 之比约为 $s/(6d)$；含嵌入时比例略低。$L=80$、$d=8192$、$s=8192$ 时，完整注意力项约为 $6ND$ 的 15.3%（因果约 7.7%）。

**MoE。** 混合专家模型每 token 只激活部分专家，分子用**激活参数量** $N_{\text{act}}$：$C\approx6N_{\text{act}}D$ 加注意力项；总参数 $N_{\text{tot}}$ 决定显存、通信与负载均衡，不进入分子。实际 $N_{\text{act}}$ 随路由变化，负载不均与 all-to-all 通信降低内核效率，不体现在 $6N_{\text{act}}D$ 中；报告要同时给出总参数、激活参数与路由设定。

**峰值口径。** $P_{\text{peak}}$ 必须注明精度与稠密/稀疏。以 H100 SXM 数据手册口径为例：BF16/FP16 稠密约 989 TFLOPS、FP8 稠密约 1,979 TFLOPS，2:4 稀疏对应 2 倍；H200 算力档位相同、HBM 带宽 4.8 TB/s。同一实测 500 TFLOPS 的达到率随分母大幅变化：

| 峰值口径（H100 SXM） | 峰值（TFLOPS） | 实测 500 TFLOPS 的达到率 |
| --- | ---: | ---: |
| BF16/FP16 稠密 | 989 | 50.6% |
| FP8 稠密 | 1,979 | 25.3% |
| BF16/FP16 稀疏 2:4 | 1,978 | 25.3% |
| FP8 稀疏 2:4 | 3,958 | 12.6% |

所以“达到率”必须写成“相对某精度、某稠密/稀疏峰值的达到率”；用稀疏或 FP8 峰值报 BF16 稠密模型会扭曲结论。

**MFU 定义。** 单卡或集群：

$$
\text{MFU}=\frac{C_{\text{model}}}{P_{\text{peak}}\cdot T_{\text{wall}}}
=\frac{6ND}{N_{\text{gpu}}\,P_{\text{peak}}\,T_{\text{wall}}}.
$$

分子若采用含注意力二次项的 $C_{\text{train}}$，需注明“修正后 MFU”。$T_{\text{wall}}$ 是端到端墙钟时间：包含通信、气泡、重计算与启动时，MFU 自动计入这些损失；若只取暴露计算内核时间，则更接近内核效率；若还包含故障重启与排队，更接近 goodput。这些必须写清。

**硬件 FLOPs 利用率。** 令实际执行 FLOPs 为 $C_{\text{exec}}$：

$$
U_{\text{hw}}=\frac{C_{\text{exec}}}{P_{\text{peak}}T_{\text{wall}}}.
$$

使用激活重计算时 $C_{\text{exec}}=rC_{\text{model}}$ 且 $r>1$，于是 $U_{\text{hw}}=r\cdot\text{MFU}$。剖析工具按实际执行 FLOPs 计算的“算力利用率”可高于 MFU，两者不是同一指标。

**Goodput。** 训练 goodput 是“有效完成、可计入进度的 token 数 / 日历时间”，包含故障、恢复、检查点停顿、重算与排队；推理 goodput 是“满足 SLO 的请求/输出 token 速率”。MFU 是计算侧利用率，goodput 是结果侧有效产出；高 MFU 可能因收敛差、故障多或 SLO 违约而对应低 goodput。训练 goodput 的 MTBF/检查点/重算公式归 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)，推理 goodput 归 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)，本单元只做区分。

## 推导与机制：从 6ND 到 MFU 损失分解

### 6 FLOPs 的来源

对 $y=Wx$（$W\in\mathbb{R}^{m\times n}$）：前向 $m\times n$ 次乘加，计 $2mn$；反向对输入 $\partial\mathcal{L}/\partial x$ 为 $2mn$，对权重 $\partial\mathcal{L}/\partial W$ 为 $2mn$，共 $4mn$；总计 $6mn$，权重参数量为 $mn$，即每参数每 token 6 FLOPs。$D$ 个 token 得 $6ND$。优化器更新、归一化、softmax、激活与通信不计；注意力的 $QK^\top$ 与 $AV$ 单独加；$Q,K,V,O$ 投影已含在 $N$ 中。

### 时间分解

把墙钟时间写成

$$
T_{\text{wall}}=T_{\text{compute}}+T_{\text{comm,exp}}+T_{\text{bubble}}+T_{\text{data}}+T_{\text{other}},
$$

令暴露计算占比 $f=T_{\text{compute}}/T_{\text{wall}}$、重计算因子 $r=C_{\text{exec}}/C_{\text{model}}\ge1$、计算内核相对峰值效率 $\eta_k=(C_{\text{exec}}/T_{\text{compute}})/P_{\text{peak}}$。由 $T_{\text{compute}}=rC_{\text{model}}/(\eta_kP_{\text{peak}})$：

$$
\begin{aligned}
\text{MFU}
&=\frac{C_{\text{model}}}{P_{\text{peak}}T_{\text{wall}}}
=\frac{C_{\text{model}}}{P_{\text{peak}}}\cdot\frac{1}{T_{\text{compute}}}\cdot\frac{T_{\text{compute}}}{T_{\text{wall}}}\\
&=\frac{C_{\text{model}}}{P_{\text{peak}}}\cdot\frac{\eta_kP_{\text{peak}}}{rC_{\text{model}}}\cdot f
=\eta_k\cdot f\cdot\frac{1}{r}.
\end{aligned}
$$

损失因此分为内核效率 $\eta_k$、暴露计算占比 $f$（通信、气泡、数据、同步）与重计算 $r$。几点推论：通信重叠后只计暴露部分，但重叠会争抢 SM、带宽与 L2，可能降低 $\eta_k$；全量激活重计算需再前向一次，$C_{\text{exec}}\approx8ND$、$r\approx1.33$，选择性重计算常用于 1.05–1.15，需实测；流水线气泡随流水级数增大、随微批数减小，具体调度与优化归 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)。未计入分子的项（注意力、MoE 路由开销）改变 $C_{\text{model}}$ 估计，报告必须固定口径。

```text
输入: N, D, s, L, d, GPU 数, 精度峰值, 实测 T_wall
1  C_model = 6ND (+12LsdD 若含注意力；MoE 用 N_act)
2  校验峰值口径（BF16/FP8、稠密/稀疏），P = N_gpu × P_peak
3  MFU = C_model / (P × T_wall)
4  由剖析得 r（重计算）、η_k（内核效率）、f（暴露计算占比）
5  校验 η_k × f / r ≈ MFU；不符则查分子/分母/时间窗口
6  decode 另算 KV 字节与算术强度，比较带宽利用率与每 token 延迟
```

### decode 的带宽约束

BF16 权重字节数 $B_W=2N$；batch=1 时每 token 前向 FLOPs 约 $2N$、权重读一次，忽略 KV 的算术强度

$$
I_{\text{decode}}\approx\frac{2N}{2N\ \text{B}}=1\ \text{FLOP/Byte}.
$$

H100 SXM 拐点 $I^\ast=989/3.35\approx295$ FLOP/Byte；由 Roofline 上界，batch=1 可达算力至多 $3.35$ TFLOPS，即 MFU 上界约 $3.35/989\approx0.34\%$。因此 decode 应看**显存带宽利用率** $\text{BW util}=\text{bytes}/(B_{\text{peak}}t)$ 与每 token 延迟。增大 batch 可摊薄权重读取：忽略 KV 时 $I\approx B$；含 KV 时

$$
I\approx\frac{2NB}{2N+\text{KV bytes}},
$$

BF16 KV 字节约为 $2L\,n_{\text{kv}}\,d_h\,b_{\text{kv}}\,s$。对 Llama-3-70B（80 层、8 个 KV 头、$d_h=128$、BF16），每 token 约 327,680 字节；8K 上下文约 2.68 GB，128K 约 43 GB，接近或超过单卡 80 GB HBM（[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 给出 128K 约 42 GB KV）。batch=32、8K 时（KV 字节按 32 条序列合计约 86 GB）$I\approx19.8$，MFU 上界约 6.7%，总读取约 226 GB。故 decode 应优化权重/KV 字节、带宽利用与每 token 延迟（见 [KV Cache 与自回归解码](topic:sys.inf.kv)），而不是追求训练 MFU。

## 手算示例：70B 稠密、12 token/param 与 MFU

**设定。** $N=70\times10^9$、$L=80$、$d=8192$，$D=12N=840\times10^9$ tokens；2,048 张 H100 SXM，BF16 稠密峰值 989 TFLOPS/卡，不用稀疏。

**总 FLOPs 与时间。**

$$
C=6ND=6\times70\times10^9\times840\times10^9=3.528\times10^{23}\ \text{FLOPs}.
$$

$P=2048\times9.89\times10^{14}=2.025\times10^{18}$ FLOP/s。100% MFU 时 $T=3.528\times10^{23}/2.025\times10^{18}\approx1.742\times10^5$ s $\approx48.4$ h（2.02 天）。按 MFU：

| MFU | 有效 FLOP/s | 训练时间 |
| ---: | ---: | ---: |
| 100% | $2.025\times10^{18}$ | 48.4 h（2.02 天） |
| 55.2% | $1.118\times10^{18}$ | 87.7 h（3.65 天） |
| 40% | $8.10\times10^{17}$ | 121.0 h（5.04 天） |
| 35% | $7.09\times10^{17}$ | 138.2 h（5.76 天） |

**注意力修正。** $s=8192$ 时

$$
C_{\text{attn}}=12LsdD
=12\times80\times8192\times8192\times840\times10^9
\approx5.41\times10^{22}\ \text{FLOPs},
$$

为 $6ND$ 的 15.3%（完整；因果约 7.7%）。若分子只写 $6ND$，40% MFU 对应的实际执行模型 FLOPs 约 $4.07\times10^{23}$，修正后 MFU 约 46.1%；上下文更长时注意力项更大，必须说明是否修正或采用稀疏/滑窗口径。

**损失分解。** 测得端到端 MFU 40.2%；由时间线与计数器假设 $r=1.08$（选择性重计算）、$\eta_k=62\%$、$f=70\%$（暴露通信 12%、气泡 10%、数据/其他 8%）。验证：

$$
\text{MFU}=0.62\times0.70\times\frac{1}{1.08}\approx0.402=40.2\%.
$$

敏感性：去掉重计算（$r\to1$）得 $0.62\times0.70=43.4\%$；内核效率 $62\%\to70\%$ 得 $0.70\times0.70/1.08=45.4\%$；气泡减半使 $f=75\%$ 得 $0.62\times0.75/1.08=43.1\%$；三项同时改善（$r=1$）得 $0.70\times0.75=52.5\%$。

**decode 对照。** 70B BF16 权重 140 GB，3.35 TB/s 下 batch=1 每 token 至少 41.8 ms（23.9 tok/s），对应 3.35 TFLOPS、MFU 0.34%。batch=32、8K 时 $I\approx19.8$、MFU 上界约 6.7%（权重 140 GB + 32 条序列 KV 约 86 GB，合计约 226 GB），但 KV 已约 86 GB，单卡放不下；需多卡或 KV 压缩。decode 报告应把带宽利用率、每 token 延迟、并发与 KV 容量放前面。若 4% 日历时间损失在故障恢复与检查点停顿，等效有效 MFU 约 $40.2\%\times0.96\approx38.6\%$（详见 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)）。

## 变体、比较与权衡：口径与指标

除上表峰值达到率外，常被混用的指标：

| 指标 | 定义 | 能回答 | 易误用/不回答 | 归属 |
| --- | --- | --- | --- | --- |
| MFU | 模型 FLOPs /（峰值 × 墙钟） | 训练兑现峰值的比例 | 收敛、成本、故障、SLO；分母需声明 | 本单元；[MFU 与有效算力](unit:sys.train.efficiency.mfu) |
| 带宽利用率 | 搬运字节 /（带宽 × 时间） | decode/访存受限离带宽多远 | 不反映算力、延迟与容量 | [Roofline 与算术强度](unit:sys.hw.gpu.roofline) |
| Goodput | 有效完成量 / 日历时间或 SLO 内速率 | 故障、排队、检查点、SLO 后产出 | 需 MTBF/SLO 定义 | [Goodput](unit:sys.train.efficiency.goodput)；[TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) |

比较训练方案用 MFU + goodput；优化单内核用硬件 FLOPs 利用率、stall 与带宽；decode 容量用每 token 延迟、带宽利用率与 KV 容量。任一“加速倍数”都要回到同一分子、峰值口径与时间窗口。

## 常见误区、反例与失效条件

1. **误区：MFU 等于 GPU 忙率。** 忙率只说明有内核在跑；低 occupancy 的忙内核可让忙率 100% 而 MFU 很低；重计算又使硬件 FLOPs 利用率高于 MFU。MFU 必须用模型 FLOPs 与端到端墙钟计算。

2. **误区：用稀疏或 FP8 峰值当 BF16 稠密模型的分母。** 同一 500 TFLOPS 相对 BF16 稠密是 50.6%，相对 FP8 稀疏只有 12.6%；精度改变还可能改变质量与收敛。报告须同时给出精度、稠密/稀疏与是否改变训练配方。

3. **误区：所有模型都直接用 $6ND$。** 长上下文要加 $12LsdD$，MoE 要用 $N_{\text{act}}$ 而非总参数（把总参数代入会把 MFU 低估约一个数量级），共享参数、嵌入/输出头、因果掩码、滑窗与稀疏注意力都会改变口径。

4. **误区：MFU 高就是训练效率高。** MFU 不含数据质量、学习率、优化器、收敛速度、故障与成本；低质量数据可能让每步更快但单位算力收益更低。应结合时间到收敛、goodput 与每 token 成本（[吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)）。

5. **误区：decode 也应追求训练 MFU；不同报告的 MFU 可直接比。** decode batch=1 算术强度约 1 FLOP/Byte，MFU 上界 0.34%，是带宽墙而非算力浪费；不同报告的注意力项、通信/重计算、精度/稀疏口径、GPU 数与时间窗口可能不同，比较前须统一口径。

**失效条件。** 配方（精度、重计算、注意力算法）、并行策略导致的气泡/通信、降频/故障或 FLOPs 口径变化时，历史 MFU 不能外推；应重测 $\eta_k$、$f$、$r$。

## 2024 年后的前沿与开放问题

**万卡规模的 MFU 工程。** [MegaScale](source:megascale)（2024 预印本；同行评议，NSDI 2025）在 12,288 张 GPU 上训练 175B 模型，报告 55.2% MFU，比 Megatron-LM 提升 1.34 倍，并展示全栈协同（模型块、优化器、计算通信重叠、数据管线、网络调优）与大规模诊断工具。它不是“通用可实现 MFU”，而说明每项损失都对应具体机制与可观测工具。

**内存墙与 decode 指标。** [AI and Memory Wall](source:ai-memory-wall)（同行评议，IEEE Micro，2024）指出峰值 FLOPS 约每两年增 3.0 倍，DRAM 带宽与互联约 1.6 倍与 1.4 倍，内存带宽成为瓶颈，decoder 尤甚；所以 decode 低 MFU 不是调不好，而是指标选错。[The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（预印本/SoK，arXiv:2609.30854，2026-09-25）给出随上下文衰减的闭式算术强度与 H100/B200/MI300X 的权重/KV 交叉点：交叉点前权重主导，之后 KV 主导，量化、驱逐与分层各有质量—带宽权衡。长上下文下必须说明是否修正分子，并报告 KV 流量与容量约束。

**DVFS 与更大规模。** [Chopper](source:chopper-2025)（预印本，arXiv:2512.08242，2025）发现训练中 DVFS 频率开销是理论—实测差距的最大来源，超过 MFMA 利用率损失、通信/计算重叠与内核启动开销；MFU 的“内核效率”因此还包含时钟与功耗状态（见 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)）。[Generalized Tensor Parallelism](source:generalized-tp-2026)（预印本，arXiv:2611.32057，2026）讨论万亿参数模型在 10+ EFLOP/s 下的并行与效率问题，效率瓶颈继续向通信、并行映射与系统协同集中。

**开放问题。** ① 长上下文、稀疏/滑窗与线性注意力如何统一 FLOPs 口径？② MoE 的激活参数随路由波动，如何报告有效 $N_{\text{act}}$、专家负载与 all-to-all？③ FP8/FP4 的峰值与数值约束如何进入 MFU 报告？④ 如何把 DVFS、功耗封顶、温度与 MFU 损失联合归因？

## 自测与面试追问

以下 5 题覆盖概念、计算与设计，供自测，非企业真题。

**1. 推导：为什么训练 FLOPs 常写成 $6ND$？** 线性层前向每参数每 token 约 2 FLOPs，反向对输入与权重各 2，共 4；合计 6，$D$ token 得 $6ND$；忽略注意力 $O(s^2)$、归一化/激活、优化器与重计算。

**2. 计算：8B 模型、$D=2$T tokens、512 张 H100（BF16 稠密 989 TFLOPS/卡）、40% MFU，训练多久？** $C=6\times8\times10^9\times2\times10^{12}=9.6\times10^{22}$；$P=512\times9.89\times10^{14}=5.064\times10^{17}$；$T=9.6\times10^{22}/(0.4\times5.064\times10^{17})\approx4.74\times10^5$ s $\approx5.49$ 天。

**3. 概念：为什么重计算时硬件 FLOPs 利用率可能高于 MFU？** 全量激活重计算使实际执行 FLOPs 从 $6ND$ 增至约 $8ND$（$r\approx1.33$），而 MFU 分子仍是 $6ND$，故 $U_{\text{hw}}=r\cdot\text{MFU}$；剖析工具的“算力利用率”不能直接当 MFU。

**4. 应用：70B BF16 在 H100 上 batch=1 decode，MFU 为什么约 0.3%？该看什么？** 每 token 约读 140 GB 权重、做约 $2N$ FLOPs，算术强度约 1 FLOP/Byte，H100 拐点约 295，MFU 上界 0.34%；这是带宽受限，应看显存带宽利用率、每 token 延迟与并发/KV 容量。batch=32、8K 时 $I\approx19.8$，MFU 上界约 6.7%，但 KV 约 86 GB，需多卡或压缩。

**5. 设计：某 70B 训练报告 40% MFU，如何归因与核对？** 先确认分子（是否含注意力/MoE、是否 $6ND$）、分母（BF16/FP8、稠密/稀疏）、时间窗口（是否含通信/失败）与 GPU 数；再测 $r$、$\eta_k$、$f$，把损失拆成内核效率、暴露通信、气泡、数据与重计算；报告修正 MFU、goodput、每 token 成本与功耗边界。

## 参考资料与延伸阅读

- [Roofline](source:roofline-2009)：经典论文；算术强度、拐点与上界。
- [MegaScale](source:megascale)：同行评议（NSDI 2025；预印本 2024）；12,288 卡上 175B 模型 55.2% MFU。
- [AI and Memory Wall](source:ai-memory-wall)：同行评议（IEEE Micro，2024）；算力/带宽增速差。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026）；长上下文算术强度与 KV 流量。
- [Chopper](source:chopper-2025)：预印本（2025）；多层级剖析与 DVFS。

## 覆盖检查与边界

本单元覆盖全部要点：MFU 定义与 $6ND$、长上下文注意力二次项、MoE 激活参数、精度与稠密/稀疏峰值口径；时间拆为计算内核、通信、重计算与气泡并用 $\eta_k f/r$ 定位；decode 看带宽利用率与每 token 延迟；报告注明峰值口径与是否含通信。

边界：算子级 Roofline、算术强度与拐点推导见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)；训练并行、时间到收敛、成本与 MTBF/检查点/重排队 goodput 公式见 [MFU 与有效算力](unit:sys.train.efficiency.mfu)、[吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput) 与 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)；推理 TTFT/TPOT、SLO 与 goodput 调度见 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)；剖析工具见 [性能剖析与 Nsight 工具](unit:sys.hw.measure.nsight)；基准统计见 [基准与可复现对比](unit:sys.hw.measure.benchmark)；能耗与可靠性见 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)。
