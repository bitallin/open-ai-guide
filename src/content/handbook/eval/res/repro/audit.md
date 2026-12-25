---
uid: ev.res.repro.audit
kind: unit
title: 可复现性审计、确定性推理与能耗核算
description: 定义独立审计的产物清单与分级判据，剖析 CORE-Bench、REPRO-Bench 等自动复现基准与人类审计的差距，讲解 token 级非确定性、batch-invariant 确定性推理与 harness 披露的方差分解，并推导 FLOPs、GPU 小时、能耗与碳排放的核算口径。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

“代码已经放在 GitHub，为什么审稿人还是说不可复现？”“同一个模型、同一个基准，昨天和今天排名换位，是模型变了吗？”“论文说与基线同等算力，但训练和评测的 GPU 小时、推理调用与能耗都没写，怎么核？”这三个问题代表可复现性实践的最后一段路：**有产物不等于可执行，可执行不等于可核对，可核对也不等于资源口径可比**。在 LLM 与 Agent 场景中，这段路比传统训练实验更曲折：GPU 浮点归约与动态批处理让同一配置的输出不完全确定，token 概率层面的微小波动会沿长输出累积；Agent 的分数很大程度受模型之外的 harness 配置影响；推理能耗随任务类别可相差三个数量级。

独立审计（independent audit）是在原作者之外，依据预先定义的产物清单与判据，检查证据链是否完整、能否在干净环境中执行、输出是否与声明一致，以及资源口径是否披露充分。自动复现基准试图让 Agent 充当审计者：CORE-Bench 用 90 篇论文构造 270 个计算复现任务，REPRO-Bench 用 112 个社会科学复现判断任务评估 Agent。它们的早期成绩（最难任务约 21%、最佳 Agent 21.4%）说明，自动化审计仍处于“能定位部分问题、不能替代专家”的阶段。与此同时，token 级非确定性的实验证据、确定性推理系统（SGLang）的工程方案、harness 披露的立场论文，以及能耗测量的实证研究，共同构成 2024–2026 年审计方法的前沿。

学完本单元，你应当能够：

1. 按代码、数据、配置、日志、结果、环境、资源与 harness 清单执行独立审计，并区分可复现、可重复与可推广的验收层级。
2. 解释 GPU 原子操作、并行归约、cuDNN/CUDA、低精度与动态批处理导致的非逐位确定性，设计 batch-invariant 推理测试与 token 概率审计。
3. 说明 CORE-Bench、REPRO-Bench、LLM 自动复现评估与 LLM 软件工程复现研究的任务、样本与结果的边界，设计“脚本检查 + 自动筛查 + 人工复核”的审计流程。
4. 为 Agent 比较设计 harness 披露与模型×harness 方差分解，解释排名反转与归因错误。
5. 按统一口径核算并报告 FLOPs、GPU 小时、kWh、碳排放与测量/估算假设，解释 PUE、MFU 与电网碳强度的影响。

## 先修与直觉

先修是前四个单元：[随机性、种子与确定性](unit:ev.res.repro.determinism) 给出非确定性机制与重复运行区间；[配置、版本控制与数据快照](unit:ev.res.repro.config) 给出镜像摘要、锁文件、数据哈希与 harness 记录；[实验追踪、运行台账与超参搜索](unit:ev.res.repro.tracking) 给出运行记录、搜索预算与自动审计基准；[可复现性危机、产物打包与制度改进](unit:ev.res.repro.crisis) 给出复现危机证据、复现包与制度工具。相关主题包括 [统计推断与效应量](topic:ev.res.stats)（区间与方差分解）、[集群调度、容错与检查点](topic:sys.train.cluster)（GPU 小时与硬件）、[评估理论、指标与基准设计](topic:ev.eval.theory)（评测集版本与指标口径）。本单元不展开 GPU 内核实现、分布式训练系统与电网核算的工程细节，只讲审计方法与披露口径。

直觉上，独立审计像航空安全审计：不看机长说“飞得稳”，而是查飞行记录仪、维护签收、航路与油量，必要时按同一航路复飞。复现审计同样分“查记录—按流程复飞—核对结论是否被支持”。**飞行记录齐全不代表航线正确，复飞成功也不代表目的地选对**；因此审计输出应是证据等级与缺失项，而不是一个笼统的“通过/不通过”。

这个直觉有三条边界。第一，**审计不等于科学正确性判断**：审计能确认结果在给定数据/代码/环境下的可重现性与披露完整性，不能单独判断指标是否有效、假设是否成立或结论能否外推；这些归 [研究问题、假设与可证伪性](topic:ev.res.method) 与 [统计推断与效应量](topic:ev.res.stats)。第二，**独立审计不等于完整重训**：完整重训成本高，审计可先用产物清单、哈希、评测脚本与已有权重复现；但“只验证评测不验证训练”必须明确标注为部分审计。第三，**披露不等于验证**：记录模型快照、harness 与能耗估算，使比较可解释；但如果这些记录本身未经核对，仍可能失真。审计需要交叉检查（日志、时间戳、产物摘要、独立重跑）而不是相信单一自报字段。

## 定义、符号与假设

**定义（独立审计）**：由未参与原研究的人员或独立系统，依据预先声明的产物清单、判据与容差，对一项研究的证据链进行检查。审计包括：静态审计（清单、哈希、版本匹配、声明与运行映射）、执行审计（在干净/隔离环境中重跑评测或训练）、证据审计（核对声明、统计报告与外部效度）。

**定义（审计证据链）**：从“论文/模型卡中的一项声明”出发，可追溯地指向评测集与指标定义、评测脚本/提示模板、模型快照、运行记录、原始输出与配置/数据/环境版本，最终落到可验证的哈希或独立重跑结果。任一环节缺失或摘要不匹配即为断链。

**定义（产物清单）**：审计对象的最小集合，覆盖代码（仓库、提交、差异、入口命令）、数据（清单、哈希、大小、许可、划分规则、预处理）、配置（超参、种子、搜索记录、选择规则）、日志（命令、退出码、stdout/stderr、失败运行）、结果（原始输出、预测、指标、聚合）、环境（锁文件、镜像摘要、驱动、CUDA、cuDNN、GPU 型号与数量）、资源（GPU 小时、FLOPs、能量、碳排放口径）、模型与 harness（权重摘要、tokenizer、评测集、提示模板、harness 版本与配置）。

**定义（确定性层级）**：逐位确定性指所有输出比特相同；批次不变确定性（batch-invariant determinism）指同一请求的输出不随批大小、并发与调度变化；统计确定性指输出分布或指标的均值/区间在容差内一致。审计应按任务需要选择层级，不可用统计确定性掩盖逐位不一致，也不应为追求逐位一致付出不必要成本。

**定义（harness）**：模型之外的执行层，控制上下文构造、工具交互、编排与验证。Agent 比较中的处理应为“模型 × harness”组合而非仅模型；若不披露 harness，处理定义不完整。

**定义（资源与能耗核算）**：以统一单位记录计算投入与影响。$F$ 为浮点运算次数（FLOPs），$H_{\text{gpu}}$ 为 GPU 小时，$E$ 为电能（kWh），$C$ 为碳排放（g CO₂eq）。实测值与估算值必须分开标注，并给出测量工具、边界（训练/微调/推理/评测）与假设。

| 符号 | 含义 | 单位或约定 |
| --- | --- | --- |
| $n$ | 抽取审计的对象/运行数量 | 个 |
| $p$ | 缺陷率（如缺失关键产物比例） | 比例 |
| $\gamma$ | 置信水平（零缺陷验收） | 概率 |
| $F$ | 浮点运算量 | FLOPs |
| $P$ | 模型参数量 | 个 |
| $T_{\text{out}}$ | 每次请求输出 token 数 | token |
| $N_{\text{req}}$ | 请求数 | 次 |
| $P_{\text{peak}}$ | GPU 峰值算力 | FLOP/s |
| $\eta$ | 模型浮点利用率（MFU） | 无量纲 |
| $H_{\text{gpu}}$ | GPU 小时 | GPU·h |
| $W$ | GPU 功率 | kW |
| $\mathrm{PUE}$ | 数据中心电能使用效率 | 无量纲 |
| $I$ | 电网碳强度 | g CO₂eq/kWh |

**假设与条件**：零缺陷抽样假设被抽对象同质、独立、随机抽取，且缺陷定义明确；若缺陷高度聚类（同一仓库多个 run 同时缺失），需按聚类抽样并调整有效样本量。GPU 小时/能耗估算假设恒定功率与 MFU；实际负载随序列长度、批大小、MFU 与硬件变化。碳排放假设给定区域电网碳强度 $I$ 与 PUE；若电力采购/时段不同，$I$ 需按测量期加权或报告范围。审计基准的分数依赖任务构造、评分器、沙箱与 Agent 脚手架，不能直接外推到所有研究。harness 方差分解假设析因设计与可交换重复；观察性排行榜不满足随机化时，只能作描述性分解。

## 推导、原理与机制

### 独立审计的证据链与抽样判据

审计从声明出发反向检查，而不是从仓库 README 顺着读。对每个声明 $i$，检查以下链条：

$$
\text{claim}_i \longrightarrow \{\text{eval set},\ \text{metric},\ \text{aggregation},\ \text{tolerance}\}
\longrightarrow \{\text{runs},\ \text{raw outputs},\ \text{logs}\}
\longrightarrow \{\text{config},\ \text{seed},\ \text{model snapshot},\ \text{prompt},\ \text{harness}\}
\longrightarrow \{\text{code},\ \text{data},\ \text{environment}\}.
$$

每一节都应有可核验的标识（版本、摘要或列表）；链条断裂时记录断裂位置与影响层级：无法定位输入→不可审计；无法执行→可复现失败；能执行但结果不同→数值/版本/随机性核对；结果一致但声明过强→效度问题（移交统计与研究设计审查）。审计输出应分级，例如：

- **L0 产物在场**：文件可获取，但未验证内容与版本；
- **L1 静态一致**：清单、哈希、配置/种子、评测集与声明映射完整且一致；
- **L2 可执行复现**：在干净环境中按记录重跑，预先声明的指标在容差内匹配；
- **L3 可重复**：在新数据/新样本上按同一协议得到同向且有区间支持的结论；
- **L4 可推广/稳健**：在新场景/群体/任务或不同合理分析选择下结论稳定（需外部效度与敏感性分析）。

L0–L2 大致对应“可复现性”，L3 对应“可重复性”，L4 对应“可推广性/稳健性”。论文常把 L0 写成“已开源，可复现”，这是层级错配。

当无法全量审计时，抽样是最现实的办法。若缺陷率上限为 $p$、允许漏检风险为 $1-\gamma$，在不放回抽样中，抽到 $n$ 个全无缺陷的概率 $(1-p)^n$。要在零缺陷结果下以置信 $1-\gamma$ 断言缺陷率不超过 $p$，需

$$
(1-p)^n\le 1-\gamma
\quad\Longrightarrow\quad
n\ge \frac{\ln(1-\gamma)}{\ln(1-p)} .
$$

取 $\gamma=0.95$：若要排除“≥10% 的对象有缺陷”，需要 $n\ge\ln(0.05)/\ln(0.90)=28.43$，即 29 个；排除 ≥5% 需 $\ln(0.05)/\ln(0.95)=58.4$，即 59 个；排除 ≥20% 需 14 个。若抽到缺陷，不能称“零缺陷”；应报告缺陷数并用二项/Wilson 区间估计缺陷率，或扩大样本。例：从 50 个对象中抽到 3 个缺失关键产物，则 $\hat p=0.06$，Wilson 95% 区间为

$$
\frac{0.06+1.92/50\pm1.96\sqrt{0.06\times0.94/50+1.92/2500}}{1+3.84/50}
\approx [0.021,\ 0.162],
$$

即约 [2.1%, 16.2%]。注意零缺陷抽样只控制“漏检风险”，不等于发现率为零；若缺陷按仓库/论文聚类，同一仓库的 10 个 run 都缺失同一数据，独立抽 run 会高估有效样本量，应按论文或仓库聚类并报告组内相关。

### 自动复现审计：基准证据与能力边界

CORE-Bench（2024 预印本）从 90 篇计算机、社会科学与医学论文构造 270 个任务（平均每篇 3 个，含 3 个难度等级、语言与视觉语言任务），并提供可并行评估系统；最佳 Agent 在最难任务上约 21% 准确率。REPRO-Bench（ACL 2025 Findings，同行评议）从社会科学论文与公开复现报告构造 112 个任务实例，要求 Agent 阅读 PDF 并检查复现包，判断论文可复现性；最佳 Agent 准确率 21.4%，REPRO-Agent 相对提升 71%。2026 年预印本在 180 篇行为与社会科学研究上比较 LLM 重分析与原文（11 篇无可用效应量，169 篇进入比较），得到定性一致 80%、效应量在 $\pm0.05$ Cohen's $d$ 内恢复 24%；在人类再分析子集中 LLM 定性一致 95%、人类 83%，效应量恢复 40% 对 28%。LLM 软件工程复现研究（2025 预印本，640 篇论文、7 类可复现性气味）则指出环境说明、版本控制、文档与产物可得性缺口，并发现 artefact 徽章不保证执行保真。

这些证据的量纲必须分清：CORE-Bench 是“在沙箱执行任务的成功率”，REPRO-Bench 是“对论文可复现性的判断准确率”，2026 研究是“与原研究的定性/效应量一致比例”，LLM-SE 是“披露特征的人工标注比例”。它们既不能相加也不能互换。对审计流程的启示是：

- **规则/确定性检查**适合字段完整性、哈希一致、版本匹配、声明到 run 的映射，零误报且便宜；
- **LLM/Agent 审计**适合阅读长文档、推断缺失项、生成复现步骤，但分数不高、易受格式与脚手架影响，应作为筛查而非终判；
- **人工复核**负责判据解释、领域协议、隐私/许可判断与对自动通过项的抽检；成本高，需用抽样与分级控制。

另外，审计者本身也可能被“产物在场”迷惑：仓库有 README、脚本与数据文件名，不代表能在干净环境重建。自动审计必须保留证据引用（哪一行、哪个哈希、哪次执行日志），否则结论不可复核。

### 确定性推理审计与 token 概率证据

GPU 浮点加法不满足结合律，归约分组与执行顺序随批大小、并发、原子操作与内核选择变化；低精度（TF32）进一步放大舍入差异；cuDNN 自动调优与 CUDA/cuDNN 版本会改变算法。这些机制在 [随机性、种子与确定性](unit:ev.res.repro.determinism) 已推导，本单元关注如何审计：

1. **批次不变性测试**：对同一提示构造不同批大小、混合长短请求、不同前缀长度与随机并发，重复 $T$ 次采样，统计唯一输出数或输出哈希分布。理想确定性模式下全部试验应一致；普通模式可能出现多个唯一输出。
2. **logits/概率层检查**：在开放 logprobs 的服务上记录 top-$k$ 概率，跨重复计算每个位置的概率标准差，标记高波动位置与 top-1/top-2 间隔小于波动幅度的位置；这是 token 概率审计，比只看最终文本更细。
3. **工程核查**：检查推理实现是否使用 batch-invariant 归约（RMSNorm、matmul、attention 固定 split-KV）、固定调度/分块策略、是否启用 CUDA graph/radix cache 而仍保持确定性、是否支持逐请求种子；记录内核库版本、GPU 型号、驱动、CUDA、模型快照与量化配置。

SGLang 团队在 2025-09-22（09-24 更新）的技术博客/系统报告中给出具体案例：通过替换为 batch-invariant 内核、固定 split-KV 大小并兼容 chunked prefill、CUDA graph 与 radix cache，可实现确定性推理；其确定性测试在 50 次采样中，以 FlashInfer 后端为例，普通模式在单请求/混合/前缀三类测试分别出现 4、3/3/2、5/8/18/2 种唯一输出（FlashAttention 3 与 Triton 的对应值不同，如 FA3 在前缀长度 4097 时仅 1 种），确定性模式全部为 1；支持温度大于 0 的逐请求种子；报告平均相对开销约 34.35%（对比其引用的 61.5% 基线），CUDA graph 带来 2.8 倍加速，并在 Qwen3-8B 的 RL 训练中报告两条独立训练曲线一致。该来源是团队博客/系统报告而非同行评议，数字依赖具体模型、内核后端（FlashInfer、FlashAttention 3、Triton）与 GPU 配置；它证明“批次不变确定性”是可工程化的层级，不证明所有任务、所有内核都已有确定性实现。

2026 年 IEEE TC 期刊论文（同行评议）从 token 概率角度报告：即使配置为确定性执行，GPU 上因有限精度与执行顺序仍出现非确定性；在概率处于 0.1–0.9 的 token 上概率变化显著，接近 0 或 1 时很小，所测模型趋势与量级相似；作者据此推断，非零温度下文本生成受非确定性影响不可忽略，且差异可能来自不同 token 概率或响应长度，并讨论用单次推理的 token 概率分析估计影响的可能性。审计含义是双面的：一方面，单次模型的概率噪声不等于任务分数噪声，审计仍应做重复运行与区间；另一方面，在评测日志中保留 logprobs（若可得）可以把“分数漂移”分解为概率波动、采样随机性与长度差异。该研究的模型/硬件覆盖有限，单次估计能否替代多次重复仍待验证。

把两者放在审计流程里：**批次不变内核 + 固定调度**解决可控制的推理确定性；**重复采样 + token 概率记录 + 区间**处理剩余的不确定性；**快照/驱动/内核版本记录**定义“同一实现”的边界。任何一项缺失，都应在审计报告中标为级联失效点。

### Harness 披露与模型—脚手架方差分解

长程 Agent 的输出由模型 $M$ 与 harness $H$ 共同作用：$Y=g(M,H,T)+\varepsilon$。如果比较两组 Agent 时 harness 不同且未记录，则

$$
g(M_2,H_2)-g(M_1,H_1)=\big[g(M_2,H_1)-g(M_1,H_1)\big]+\big[g(M_2,H_2)-g(M_2,H_1)\big],
$$

两项分别是在固定 harness 下的模型效应与固定模型下的 harness 效应；若还存交互项，同一模型在不同 harness 下的排名都可能反转。[Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)（2026-05 预印本）把 harness 定义为负责上下文构造、工具交互、编排与验证的基础设施层，提出“Binding Constraint Thesis”：在长程、模型能力接近时，性能方差更多由 harness 配置决定，因此当前评测会系统性把 harness 收益误归为模型能力；论文给出控制论形式化、受控方差分解案例与披露标准/方差分解协议，并主张未披露 harness 的排行榜比较不完整。该文是预印本立场论文，真实方差比例随任务与系统变化，但审计原则明确：Agent 结果必须报告 harness 配置，并在至少两个 harness 下验证排名稳定性。

用一个**合成**的 2×3 析因示例（模型 A/B × harness H1/H2/H3，每格分数为均值）演示方差分解：

| 模型 | H1 | H2 | H3 | 行均值 |
| --- | --- | --- | --- | --- |
| A | 66 | 69 | 72 | 69.00 |
| B | 64 | 71 | 73 | 69.33 |
| 列均值 | 65.00 | 70.00 | 72.50 | 69.17 |

三格中 A−B 分别为 +2、−2、−1：H1 上 A 胜，H2/H3 上 B 胜，出现排名反转；边际均值 B 仅比 A 高 0.33。对总平方和 62.83 分解：模型主效应平方和约 0.17（0.3%），harness 主效应约 58.33（92.8%），交互约 4.33（6.9%）。在这个合成例中，只看平均分会报告“B 略优”，但实际优势由 harness 与交互驱动；若不报告 harness，读者甚至以为换模型只差 0.33。现实中的比例必须通过预注册的析因实验估计，不能用这里的数字替代；如果观测数据没有随机分配 harness，统计分解只能描述关联。

审计要求：披露 harness 的版本、框架与配置（系统提示、工具 schema/权限、上下文管理与截断、最大步数、重试/超时、验证循环、预算限制、沙箱/镜像摘要）；对关键排名在至少两个 harness 配置下复测；保存轨迹、工具调用日志与每次调用的模型快照/系统指纹。只报告“模型 X 在基准 Y 上 z 分”不足以复现，也不足以归因。

### 资源与能耗核算：从 FLOPs 到碳排放

审计资源口径需要把不同单位连起来。对稠密 Transformer：

- **训练 FLOPs 近似**：$F_{\text{train}}\approx 6\,P\,D$，其中 $P$ 为参数量、$D$ 为训练 token 数；系数 6 来自前向约 $2PD$ 与反向约 $4PD$ 的一阶近似，不包含注意力长序列的额外项与激活重计算开销，长上下文下需修正。
- **推理 FLOPs 近似**：$F_{\text{inf}}\approx 2\,P\,T_{\text{out}}\,N_{\text{req}}$，忽略注意力随上下文的二次项、MoE 稀疏激活与预填充计算；对长上下文与 MoE 模型，应报告额外假设或按实际架构估算。
- **GPU 小时**：若 GPU 峰值算力 $P_{\text{peak}}$（FLOP/s）、模型浮点利用率 $\eta$，则
$$
H_{\text{gpu}}=\frac{F}{\eta\,P_{\text{peak}}\times 3600}.
$$
- **电能与碳排**：$E=H_{\text{gpu}}\cdot W\cdot \mathrm{PUE}$，$C=E\cdot I$（$W$ 为 kW，$E$ 为 kWh，$I$ 为 g CO₂eq/kWh）。

取一个明确假设的例子：8B 稠密模型做 100 万次推理，每次输出 2,000 token，忽略预填充与注意力项。则

$$
F_{\text{inf}}=2\times8\times10^9\times2{,}000\times10^6=3.2\times10^{19}\ \text{FLOPs}.
$$

假设单张 A100 的 BF16 稠密峰值约 $312$ TFLOPS（$3.12\times10^{14}$ FLOP/s），MFU $\eta=30\%$，有效算力 $9.36\times10^{13}$ FLOP/s，则计算时间 $3.2\times10^{19}/9.36\times10^{13}=3.42\times10^5$ s，即 $94.97$ GPU 小时（$\approx95$）。设 GPU 平均功率 $W=0.4$ kW、PUE=1.1，则电能 $E=94.97\times0.4\times1.1=41.79$ kWh（约 41.8 kWh）。按《Power Hungry Processing》使用的区域电网强度 $297.6$ g CO₂eq/kWh 估算，$C=41.79\times297.6\approx12{,}435$ g CO₂eq，即约 12.4 kg CO₂eq。注意：这里的 312 TFLOPS、30% MFU、0.4 kW、PUE 1.1 与碳强度都是**显式假设**，不是普适常数；实际应报告测量或估算来源。

用实证数据交叉检查：Power Hungry Processing 在 A100、AWS us-west-2（碳强度 297.6 g CO₂eq/kWh）测量文本生成平均约 0.047 kWh/1,000 次推理（任务均值，模型各异）。按此，100 万次推理 = $0.047\times1{,}000=47$ kWh，碳排 $47\times297.6\approx13{,}987$ g ≈14.0 kg CO₂eq。两条路径（41.8 kWh/12.4 kg 对 47 kWh/14.0 kg）同一数量级，互为 sanity check；差异来自模型大小、序列长度、硬件、MFU、功率与任务构成。该研究还测量 10 类任务每 1,000 次推理平均 0.002 kWh（文本分类）到 2.9 kWh（图像生成），最大/最小超过 1,450 倍；图像生成比文本生成（0.047 kWh）高约 61.7 倍；总实验能耗 754.66 kWh、排放 178.97 kg CO₂（区域电网）。这些数字体现 FAccT 2024 同行评议的实证口径，但只适用于其被测模型、任务与硬件；审计报告必须写清“实测还是估算”“边界是否含预填充/推理/训练微调”“硬件与区域”。

MLPerf Training 与 MLPerf Inference: Datacenter 的规范提供了另一种“口径固定”的范式：训练以固定工作负载达到目标准确率所需时间为主指标，推理按离线、服务器、多流与单流场景规定延迟/吞吐约束；提交需配套系统描述、软件栈与合规规则（closed/open 模式），使同一数字能被对照。把这种“固定工作负载 + 明确指标 + 系统描述”的思路用于研究论文，至少应报告：模型参数量/是否 MoE、token 数/请求数/输出长度、硬件型号与数量、精度、批大小/并发、GPU 小时、实测或估算的能量与排放、测量工具与假设。OCI 镜像摘要与锁文件提供环境可重建基础，但不提供能耗信息；二者需与资源记录互补。

## 算法流程与手算示例

### 独立审计主流程

```text
PROCEDURE AuditStudy(claims, package, harness_record, budget):
  # 输入：待核声明列表、复现包、harness 记录、资源/能耗报告
  # 输出：逐声明证据链、分级结论、缺失项与置信限
  FOR each claim c IN claims:
      evidence <- trace_chain(c, package)   # eval/metric -> runs -> config/seed -> code/data/env
      IF evidence broken at any link:
          record blocking_link, severity; CONTINUE
      verify hashes: code commit, data manifest root, image digest, model/tokenizer/eval/prompt
      rebuild env from lockfile + image digest; check driver/CUDA/GPU/node count
      execute eval (and train if in scope) in clean sandbox; capture logs & outputs
      IF execution failed: mark L0/L1 "static ok, execution blocked"; record stage & error
      ELSE compare c.metric to repro value using c.tolerance
           IF match: L2 reproducible; ELSE diagnose env/seed/version/nondeterminism
  # 抽样与自动化
  IF cannot audit all runs: draw n via zero-defect rule for target p, or cluster sample
  automated <- rule_check(package) + agent_check(paper, repo, sandbox)
  human <- expert_review(flagged items + random sample of unflagged)
  # Agent 专用
  IF agent claims:
      require harness_config; run second harness; estimate model/harness variance
  # 资源
  verify budget_report: gpu_hours, flops, energy/carbon, measured vs estimated, PUE, CI
  RETURN per-claim level, missing, blocking, automated/human verdicts, resource_check
```

审计复杂度由哈希（$O(\text{包字节})$）与重跑（训练/评测成本）主导；抽样数量 $n$ 由目标缺陷率与置信度决定，与总量无关时会小得多（如 $n=29$ 可排除 ≥10% 缺陷）。审计流程中“自动筛查”与“人工复核”的结果应分别保存，便于计算准确率与复核工作量。

### 手算示例一：零缺陷抽样的样本量

要在零缺陷结果下以 95% 置信断言缺陷率低于 10%，$n\ge\ln(0.05)/\ln(0.90)=28.43$，取 29。若目标阈值是 5%，$n\ge\ln(0.05)/\ln(0.95)=58.4$，取 59；阈值 20% 时 $n\ge13.43$，取 14。可见要证明“缺陷很少”，审计样本量随阈值减小而迅速上升；若审计成本高，先明确可接受缺陷率（例如关键产物缺失 0 容忍 vs 次要文档缺失 ≤20%），再设计抽样，而不是随机看几个仓库。

### 手算示例二：发现缺陷后的 Wilson 区间

抽取 50 个对象，发现 3 个缺失关键产物：$\hat p=3/50=0.06$。Wilson 95% 区间：

$$
\frac{0.06+\frac{1.96^2}{2\times50}\pm1.96\sqrt{\frac{0.06\times0.94}{50}+\frac{1.96^2}{4\times50^2}}}{1+\frac{1.96^2}{50}}
\approx\frac{0.0984\pm0.0762}{1.0768}
\approx [0.0206,\ 0.1622].
$$

即约 [2.1%, 16.2%]。因此“抽了 50 个，缺失率约 6%”应同时给出较宽区间；若缺陷率需要压到 5% 以下，需要更大样本或零缺陷设计。若抽取按仓库聚类（10 个仓库各 5 个 run），有效样本量小于 50，区间应更宽或采用聚类 bootstrap。

### 手算示例三：harness 与模型方差分解

使用 2×3 合成表：grand mean $\bar Y=69.17$。总平方和
$$
SS_{\text{total}}=\sum_{m,h}(Y_{mh}-\bar Y)^2=62.83.
$$
模型边际均值 A=69.00、B=69.33，$\bar Y=69.17$：
$$
SS_{\text{model}}=3\big[(69.00-69.17)^2+(69.33-69.17)^2\big]\approx0.17.
$$
Harness 边际均值 65.00、70.00、72.50：
$$
SS_{\text{harness}}=2\big[(65.00-69.17)^2+(70.00-69.17)^2+(72.50-69.17)^2\big]\approx58.33.
$$
交互项
$$
SS_{\text{int}}=\sum_{m,h}(Y_{mh}-\bar Y_m-\bar Y_h+\bar Y)^2\approx4.33.
$$
三者相加 $0.17+58.33+4.33=62.83$。占比如上：模型 0.3%、harness 92.8%、交互 6.9%。A−B 在 H1、H2、H3 分别为 +2、−2、−1，排名反转。结论是：如果这篇论文只在一个 harness 上测了一个模型均值并声称“B 优于 A 0.33 分”，其归因在数据上无法与 harness 差异分开。此例为合成，仅演示分解方法；真实研究需报告重复、区间与析因设计。

### 手算示例四：推理算力与碳排放

按上文假设：$P=8\times10^9$、$T_{\text{out}}=2{,}000$、$N_{\text{req}}=10^6$，$F=2PTN=3.2\times10^{19}$ FLOPs。A100 BF16 峰值 312 TFLOPS、MFU 30%：有效算力 $=0.30\times312\times10^{12}=9.36\times10^{13}$ FLOP/s；时间 $=3.2\times10^{19}/9.36\times10^{13}=341{,}880$ s $=94.97$ h；GPU 小时约 95。功率 0.4 kW、PUE 1.1：$E=94.97\times0.4\times1.1=41.79$ kWh。碳强度 297.6 g/kWh：$C=41.79\times297.6=12{,}436$ g ≈12.4 kg CO₂eq。对照实证：文本生成 0.047 kWh/1,000 次、100 万次 = 47 kWh、14.0 kg CO₂eq；两者相差约 12%（$47/41.79\approx1.12$），在模型大小、生成长度与硬件未知时属同一量级。若把任务换成图像生成（均值 2.9 kWh/1,000 次），100 万次则为 $2{,}900$ kWh、约 863 kg CO₂eq（$2{,}900\times297.6=863{,}040$ g），是文本生成的约 61.7 倍。由此可审计论文的“同等算力”声明：单位、任务类型与测量/估算口径必须同时给出。

### 手算示例五：基准结果的分母与口径

CORE-Bench：270 任务来自 90 篇论文，平均每篇 3 个任务；最佳 Agent 的“最难任务 21%”作用于 hardest task 子集（具体任务数从其难度定义读取），不能写成“全部 270 个任务的 21%”。REPRO-Bench：112 个任务实例，最佳 21.4%；若按 21.4% 成功率折算约 24 个任务（$112\times0.214=23.97$，仅作说明，实际以分数口径为准）。自动化复现评估：180 篇中 11 篇无法产出可用效应量，分母为 169；80% 定性一致约 135 篇，24% 效应量恢复约 41 篇（$169\times0.24=40.56$）。引用这些结果时必须带任务/样本单位，避免把不同基准与分母混写。

## 对比、变体与权衡

| 审计维度 | 应检查的证据 | 通过判据 | 常见失败信号 |
| --- | --- | --- | --- |
| 代码 | 提交哈希、脏差异、入口命令、依赖 | 可在干净环境重建并执行 | 无入口、依赖未锁、脚本引用本地绝对路径 |
| 数据 | 清单根摘要、文件大小、许可、划分规则与预处理 | 哈希一致、划分可复算、无跨集重复 | 同路径内容变、划分种子缺失、预处理先于切分 |
| 配置与种子 | 规范化配置摘要、超参、随机种子、搜索与选择规则 | 与 run 记录一致并覆盖全部尝试 | 只写默认值、只报最佳 run、种子未记录 |
| 日志 | 命令、退出码、stdout/stderr、失败轨迹 | 可重放、失败可解释 | 只存最终 loss、失败 run 丢失、日志被覆盖 |
| 结果 | 原始输出、预测、指标、聚合与容差 | 能在容差内复算 | 只有汇总表、聚合/分母不明、无容差 |
| 环境 | 镜像摘要、锁文件、驱动、CUDA、GPU 型号/数量 | 与记录匹配且可拉取 | 只用标签、缺硬件/驱动、跨版本未注明 |
| 模型/提示/评测集 | 权重摘要、tokenizer、评测集版本、提示模板 | 各版本独立绑定并记录 | 模型别名、提示改动、评测集子集不明 |
| harness | 框架/版本、工具 schema、上下文、重试、验证循环 | 披露且至少双 harness 复测关键字 | 只写模型名、工具/预算/截断不记录 |
| 资源与能耗 | GPU 小时、FLOPs、kWh、CO₂eq、PUE/CI、实测或估算 | 口径、边界、假设清楚可复核 | 只报“训练了几天”、单位混乱、未含推理 |

| 确定性层级 | 判据 | 测试方法 | 典型代价与适用 |
| --- | --- | --- | --- |
| 逐位确定性 | 全部输出比特完全相同 | 固定硬件/驱动/内核/调度，重复哈希比较 | 最高；调试算子、可复现 RL、同机回归 |
| 批次不变确定性 | 输出不随批大小/并发/前缀缓存变化 | 同一提示跨 batch/混合请求/前缀长度，统计唯一输出数 | 中等；LLM 服务与评测，需 batch-invariant 内核与固定调度 |
| 统计确定性 | 均值/区间/分布距离在预设容差内 | 重复运行 $R$ 次，报告均值、标准差、区间、失败率 | 较低；API 评测、跨硬件比较、开放模型 |
| 不可控但已披露 | 路由/版本漂移存在但已记录 | 记录快照/指纹/时间，重复采样并报告分布 | 只能作观察性报告，不能声称确定性 |

| 核算口径 | 单位 | 估算/测量方式 | 主要误差来源 | 报告要求 |
| --- | --- | --- | --- | --- |
| 训练 FLOPs | FLOPs | $6PD$ 或按架构/实测 profiler | 系数近似、注意力二次项、重计算、MoE 稀疏 | 模型结构、token 数、是否含微调 |
| 推理 FLOPs | FLOPs | $2PT_{\text{out}}N_{\text{req}}$ 或分场景 profiler | 预填充、长上下文、批大小、MoE、缓存 | 请求数、输出长度、上下文长度、批/并发 |
| GPU 小时 | GPU·h | 作业调度记录或估算 | 卡型、利用率、排队/空闲、重试 | 卡型与数量、总时长、是否含失败 run |
| 电能 | kWh | 功率计/CodeCarbon 类测量或 $H\cdot W\cdot \mathrm{PUE}$ | 功率曲线、PUE、冷却、辅助设备 | 实测/估算区分、PUE、测量边界 |
| 碳排放 | g CO₂eq | $E\cdot I$ 或供应商/区域数据 | 电网碳强度随时段/区域变化、采购协议 | 区域、时间窗口、碳强度来源 |
| 基准合规对照 | 任务指标 | MLPerf 类固定工作负载与场景约束 | 场景、SUT 配置、软件栈差异 | 系统描述、软件栈、closed/open 组 |

| 自动复现基准/研究 | 任务与样本 | 报告的最佳或关键结果 | 证据类型 | 主要边界 |
| --- | --- | --- | --- | --- |
| CORE-Bench | 90 篇论文、3 学科、270 任务、3 难度、语言/视觉语言 | 最难任务最佳 Agent 约 21% | 预印本（2024-09，arXiv:2409.11363v2） | 沙箱/评分器/Agent 脚手架；任务单位是子集而非全论文 |
| REPRO-Bench | 112 个社会科学复现判断任务（论文 PDF + 复现包/报告） | 最佳 Agent 21.4%，REPRO-Agent 相对 +71% | 同行评议（ACL 2025 Findings，arXiv:2507.18901v1） | 学科、任务构造、标签来自已有复现报告 |
| 自动化复现评估 | 180 篇行为与社会科学研究，169 篇可比较 | 定性一致 80%、效应量 ±0.05 $d$ 恢复 24%；人类子集 95%/83%、40%/28% | 预印本（2026-06，arXiv:2606.13670v2） | 容差、学科协议、分母与子集 |
| LLM 软件工程复现研究 | 640 篇论文（2017–2025），7 类气味人工标注 | 产物/环境/版本/文档缺口；徽章不保证执行保真 | 预印本（2025-11，arXiv:2512.00651；投稿 EMSE） | 标注/披露画像，非逐篇重跑 |

## 误区、反例与失效边界

**误区一：独立审计就是打开仓库跑一下 demo。** 反例：demo 可能只用小样例、预置缓存或跳过评测脚本；审计需要检查声明→评测集→run→配置/种子→代码/数据/环境的完整链，并在干净环境中重跑正式评测、核对容差与资源。只跑通 demo 最多说明 L0/L1 的局部。

**误区二：固定了容器镜像摘要就能保证复现。** 镜像只固定用户态文件系统；宿主机驱动、CUDA/cuDNN、GPU 型号、线程/并发、动态批处理与随机归约顺序仍可改变结果。OCI 规范提供内容寻址与层验证，但不包含运行时的硬件与调度；审计应同时核对环境向量与确定性层级。

**误区三：`temperature=0` 就等于确定性。** 反例来自动态批处理、前缀缓存与归约切分：同一提示在不同批组成下可能走不同的归约路径。SGLang 博客的 50 次采样测试显示普通模式在前缀测试出现多达 18 种唯一输出，确定性内核与固定调度后才全为 1 种；若服务不支持批次不变实现，温度 0 只是贪心解码，不是执行确定性。

**误区四：模型 API 名称相同，结果就可直接比较。** 同一模型名可能指向滚动快照、不同副本、量化/低精度后端或不同系统提示；路由与版本漂移会改变分布。审计要记录模型快照/系统指纹、时间窗、解码参数、请求预算与（若有）logprobs，并重复采样报告区间；否则“模型差异”与“服务差异”不可分。

**误区五：harness 只是工程实现，不影响科学结论。** 2×3 合成例中 harness 主效应占平方和 92.8%，模型仅 0.3%，且排名在不同 harness 下反转；立场论文（预印本 2026）也主张 harness 方差可超过模型方差。即使真实比例因任务而异，审计仍必须披露 harness 并做多配置复核，否则模型结论可能只是脚手架结论。

**误区六：FLOPs 或 GPU 小时的估算等于实际能耗。** 估算依赖峰值算力、MFU、序列长度、预填充、注意力二次项、MoE 激活比例、硬件功率、PUE 与电网碳强度；实测与估算可能相差显著，且不同任务能耗相差上千倍（Power Hungry：0.002–2.9 kWh/1,000 次推理）。报告必须区分实测/估算，列出假设与边界，不能用一个“等效 GPU 小时”覆盖训练、微调、推理与评测全部阶段。

**误区七：自动审计 Agent 可以替代独立审计。** CORE-Bench 最难任务约 21%、REPRO-Bench 最佳 21.4%、自动化复现评估效应量恢复 24%，说明自动系统在精确复现与跨学科判断上远未可靠；它们适合筛查、生成待核查项与定位缺失，不应作为发布或合规的最终裁决。人类审计者也需盲化、记录分歧并抽检自动通过项，避免被“产物在场”误导。

**误区八：只报训练能耗就够，推理不用报告。** 当模型被大规模调用时，推理总能耗可能远超训练；Power Hungry 记录的任务差异与推理测量说明，推理阶段的硬件/任务/区域口径必须披露。对 LLM 评测论文，应至少报告评测调用次数、输出 token、模型快照与硬件/精度；对 Agent，还要报告工具调用、上下文长度、重试与失败重跑的资源。

**失效边界**：审计不判断科学结论是否为真，也不能修复指标效度、选择偏差或因果识别问题，相关内容见 [研究问题、假设与可证伪性](topic:ev.res.method)、[对照实验、消融与混杂](topic:ev.res.experiment) 与 [统计推断与效应量](topic:ev.res.stats)。审计所需的数据许可、隐私与双重用途判断归 [研究伦理、许可与审稿](topic:ev.res.ethics)，污染/泄漏与科研不端归 [元科学、泄漏与科研诚信](topic:ev.res.integrity)；GPU 内核与推理系统细节归 [集群调度、容错与检查点](topic:sys.train.cluster) 与推理优化主题；自动研究系统的验证与责任归 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation)。

## 前沿、争议与开放问题

2024–2026 年的审计与核算研究可分为五条线，证据类型差异明显：

- **计算可复现基准（预印本 2024；同行评议 2025）** [CORE-Bench](source:corebench-2024)（90 篇论文、270 任务；最难任务最佳 Agent 约 21%）与 [REPRO-Bench](source:reprobench-2025)（112 个社会科学任务；最佳 21.4%、REPRO-Agent 相对 +71%）把“能否自动复现/判断”变成可测任务；争议在任务构造、评分器、沙箱与学科覆盖。
- **自动化复现评估（预印本 2026）** [Automated reproducibility assessments in the social and behavioral sciences using large language models](source:repro-assessment-llm-2026)（180 篇/169 篇、定性 80%、效应量 24%；人类子集 95%/83%、40%/28%）显示 LLM 有筛查潜力但精确恢复有限；争议在容差、人类标签可靠性与子集选择。
- **LLM 软件工程复现研究（预印本 2025）** [Large Language Models for Software Engineering: A Reproducibility Crisis](source:llm-se-repro-crisis-2025)（640 篇、7 类气味、RMM）指出披露缺口与徽章不保证执行保真；争议在标注偏差与“披露≠执行”的转化。
- **token 级非确定性与确定性推理（期刊 2026；团队博客 2025）** [Beyond Reproducibility: Token Probabilities Expose Large Language Model Nondeterminism](source:nondeterminism-token-2026)（同行评议期刊 IEEE TC 2026：概率 0.1–0.9 波动显著、接近 0/1 较小、可用单次 token 概率分析估计影响）与 [Towards Deterministic Inference in SGLang and Reproducible RL Training](source:sglang-deterministic-blog)（系统报告：batch-invariant 内核、固定 split-KV、50 次采样唯一输出对比、开销约 34.35%、RL 100% 可复现）给出工程与测量证据；争议在跨硬件/全套算子覆盖、性能代价与对长序列/Agent 的累积影响。
- **harness 披露与方差分解（预印本 2026）** [Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026) 主张 harness 方差可超过模型方差、排名可反转，提出披露标准；争议在真实方差比例、商业披露可行性以及观测数据的因果解释。
- **能耗核算与基准规范（同行评议 2023/2024；行业标准 2025）** [Power Hungry Processing: Watts Driving the Cost of AI Deployment?](source:power-hungry) 测量 10 类任务每 1,000 次推理 0.002–2.9 kWh、文本生成 0.047 kWh、图像生成 2.9 kWh、碳强度 297.6 g CO₂eq/kWh；[MLPerf Training](source:mlperf-training) 与 [MLPerf Inference: Datacenter](source:mlperf-inference) 用固定工作负载、目标质量与场景约束规范测量与系统描述；[Open Container Initiative Image Format Specification v1.1.1](source:oci-image-spec) 提供镜像内容寻址；[Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program)](source:neurips-repro) 记录清单/复现挑战的制度设计。争议在测量边界（训练 vs 推理、实测 vs 估算）、PUE/碳强度口径、系统描述完整度与旧硬件复现成本。

开放问题包括：其一，**审计自动化的可靠性与校准**——如何给出带证据引用的判断置信度，使 Agent 审计从筛查进入低风险放行；其二，**确定性推理的覆盖与代价**——batch-invariant 内核能否覆盖 MoE、稀疏注意力、多机推理与所有后端，如何量化性能/能耗开销与收益；其三，**harness 披露标准**——最小必报字段、版本语义与方差分解协议如何跨机构执行；其四，**资源与碳核算统一口径**——训练/微调/推理/评测的边界、实测与估算的优先级、PUE/碳强度的时空粒度；其五，**审计基准的防污染与外部效度**——基准任务是否会被训练数据包含、如何覆盖多语言/多模态/私有数据与跨学科研究；其六，**私有模型与受控审计**——闭源 API 与敏感数据如何在不可全公开条件下接受独立核验。更广的自动科研系统治理与责任见 [人类监督、披露与责任](unit:ev.res.automation.governance)。

## 自测与面试追问

1. 你要以 95% 置信、零缺陷结果断言“关键产物缺失率低于 10%”，最少抽多少个对象？若抽到 3 个缺失（共 50 个），给出 Wilson 95% 区间。  
   要点：$n\ge\ln(0.05)/\ln(0.90)=28.4$，取 29；3/50 的 Wilson 区间约 [2.1%, 16.2%]（精确计算），说明发现缺陷后需报告区间或扩大样本；若按仓库聚类，有效样本量更小、区间更宽。
2. 为什么 CORE-Bench 的 21% 与 REPRO-Bench 的 21.4% 不能直接比较，也不能写成“AI 只能复现 21% 的论文”？  
   要点：CORE-Bench 是 90 篇论文的 270 个沙箱执行任务，21% 是 hardest task 子集；REPRO-Bench 是 112 个社科复现判断任务，衡量判断准确率；任务对象（执行 vs 判断）、学科、评分器、Agent 脚手架与分母均不同。
3. 某 LLM 服务 `temperature=0` 同一提示重复结果不同。给出至少三项可能原因，并设计一个可执行的审计实验说明如何判断。  
   要点：动态批处理/归约顺序、前缀缓存/radix cache/chunked prefill 路径、量化/低精度/内核选择、API 路由或快照漂移、cuDNN/GPU 驱动差异；实验：固定提示，改变批大小/并发/前缀长度，各重复 50 次统计唯一输出数；记录模型快照/指纹/时间/解码参数/logprobs；若固定调度+确定性内核下稳定，则指向批处理归约；否则检查路由/版本或硬件。
4. 一个 2×2 的模型×harness 比较显示 A 在 H1 高 2 分、在 H2 低 3 分。论文只报告“B 平均高 0.5 分”。请说明应该报告什么，以及如何分解方差。  
   要点：报告 2×2 全表（4 格）、每格重复与区间；做两因素方差分析/方差分量，报告模型主效应、harness 主效应、交互；若交互显著或排名反转，不能只报边际均值；需披露 harness 配置并在至少两个 harness 下复测。
5. 8B 模型、100 万次推理、每次输出 2,000 token，假设 A100 BF16 峰值 312 TFLOPS、MFU 30%、功率 0.4 kW、PUE 1.1、碳强度 297.6 g CO₂eq/kWh。估算 FLOPs、GPU 小时、kWh 与 kg CO₂eq，并与文本生成 0.047 kWh/1,000 次的实测口径比较。  
   要点：$F=2PTN=3.2\times10^{19}$；有效算力 $9.36\times10^{13}$ FLOP/s；时间约 $3.42\times10^5$ s ≈ 95 GPU 小时；$E\approx41.8$ kWh；$C\approx12.4$ kg CO₂eq；实测口径 47 kWh、14.0 kg，同一量级；差异来自模型/硬件/长度/假设，需标注估算与测量。
6. 设计一份 LLM Agent 论文的审计清单，至少覆盖代码、数据、配置、日志、结果、环境、harness、资源八类；哪些项缺失会让“某模型更好”的声明阻塞？  
   要点：每类列出具体字段（哈希/版本/摘要/口径）；若声明是模型比较，harness 配置、模型快照、评测集/提示、种子与预算缺失为 blocking；若声明含“等算力”，GPU 小时/推理调用/能耗口径缺失为 blocking；数据许可/隐私缺失可能阻止独立复现，需受控审计。
7. 审计一个声称“同等预算下方法更优”的论文，发现它只报告最佳 run 的 6 GPU 小时、没有训练搜索次数与推理调用数。你会如何核算与追问？  
   要点：要求全部尝试 $K$、总预算 $K\times$单次、选择规则、失败 run；核对 FLOPs/GPU 小时/推理 token 与硬件精度；若总预算缺失，无法验证“同等预算”；报告最佳与总预算比值及不确定性，必要时按选择规则重算等效比较。

## 参考资料与来源

- [CORE-Bench: Fostering the Credibility of Published Research Through a Computational Reproducibility Agent Benchmark](source:corebench-2024)：预印本（2024-09，arXiv:2409.11363v2），90 篇论文、270 个计算复现任务、3 学科/3 难度，最佳 Agent 在 hardest task 约 21%；用于审计任务设计与能力边界。
- [REPRO-Bench: Can Agentic AI Systems Assess the Reproducibility of Social Science Research?](source:reprobench-2025)：ACL 2025 Findings（同行评议，arXiv:2507.18901v1），112 个社会科学复现判断任务，最佳 Agent 21.4%、REPRO-Agent 相对 +71%；用于区分“执行复现”与“判断可复现性”。
- [Automated reproducibility assessments in the social and behavioral sciences using large language models](source:repro-assessment-llm-2026)：预印本（2026-06，arXiv:2606.13670v2），180 篇研究、169 篇可比较、定性一致 80%、效应量 ±0.05 $d$ 内 24%、人类子集 95%/83% 与 40%/28%；用于说明自动筛查与人类判断的差距。
- [Large Language Models for Software Engineering: A Reproducibility Crisis](source:llm-se-repro-crisis-2025)：预印本（2025-11，arXiv:2512.00651，comment 标注投稿 EMSE），640 篇论文、7 类可复现性气味与 RMM；用于说明披露缺口与 artefact 徽章边界。
- [Beyond Reproducibility: Token Probabilities Expose Large Language Model Nondeterminism](source:nondeterminism-token-2026)：同行评议期刊（IEEE TC 2026，arXiv:2601.06118v1），token 概率 0.1–0.9 波动显著、接近 0/1 较小，探讨单次推理概率分析；用于设计 token 概率审计。
- [Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)：预印本（2026-05，arXiv:2605.23950v1），提出 harness 披露标准与方差分解协议；用于 Agent 审计与模型/脚手架归因。
- [Towards Deterministic Inference in SGLang and Reproducible RL Training](source:sglang-deterministic-blog)：SGLang 团队技术博客/系统报告（2025-09-22，09-24 更新），50 次采样唯一输出对比、batch-invariant 内核、固定 split-KV、开销约 34.35%、CUDA graph 2.8×、RL 可复现；用于确定性推理测试设计。
- [Power Hungry Processing: Watts Driving the Cost of AI Deployment?](source:power-hungry)：FAccT 2024 同行评议（arXiv:2311.16863），10 类任务每 1,000 次推理 0.002–2.9 kWh、文本生成 0.047 kWh、图像生成 2.9 kWh、碳强度 297.6 g CO₂eq/kWh；用于能耗核算与实证对照。
- [Open Container Initiative Image Format Specification v1.1.1](source:oci-image-spec)：开放容器镜像格式规范 v1.1.1（2025-03-03），manifest/config/layer/index 与内容寻址；用于环境打包与镜像摘要审计。
- [MLPerf Training Benchmark](source:mlperf-training) 与 [MLPerf Inference: Datacenter Benchmark](source:mlperf-inference)：MLCommons 行业基准规范（2025），固定工作负载、目标准确率/延迟约束与系统描述；用于对照资源与测量口径。
- [Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program)](source:neurips-repro)：预印本（2020，arXiv:2003.12206），代码提交政策、复现挑战与 ML 可复现性清单；用于制度与审计流程背景。

## 覆盖检查与边界

本单元覆盖了知识数据中 `ev.res.repro.audit` 的全部要点：①独立审计按代码、数据、配置、日志、结果、环境、资源与 harness 清单复核，区分可复现、可重复与可推广，并推导零缺陷抽样与 Wilson 区间；②计算可复现性基准 CORE-Bench（270 任务/90 论文）与 REPRO-Bench（112 任务）揭示自动复现瓶颈，补充自动化复现评估与 LLM-SE 复现研究；③GPU 原子操作、并行归约、CUDA/cuDNN、低精度与批处理造成非逐位确定性，LLM API 受版本/温度/路由影响，需重复运行与 token 概率审计；④确定性推理以 batch-invariant 内核/固定调度/逐请求种子实现，记录模型快照与 harness 配置，Agent 对比须披露 harness 并做方差分解；⑤产物与资源核算涵盖镜像摘要、锁文件、依赖/硬件/CUDA、数据哈希，报告 FLOPs、GPU 小时、能耗与碳排放口径。正文含五组可复算算例与四张对照表。

**边界**：本单元只讲审计方法、确定性推理证据、harness 披露与资源/能耗核算；不重复种子设置与浮点非确定性的基础推导（见 [随机性、种子与确定性](unit:ev.res.repro.determinism)），不重复快照/规范化/数据划分（见 [配置、版本控制与数据快照](unit:ev.res.repro.config)），不重复运行台账、搜索选择偏差与审计基准的任务描述（见 [实验追踪、运行台账与超参搜索](unit:ev.res.repro.tracking)），不重复复现危机的调查、复现包与制度史（见 [可复现性危机、产物打包与制度改进](unit:ev.res.repro.crisis)）。统计推断、区间与效应量见 [统计推断与效应量](topic:ev.res.stats)；数据许可、隐私与双重用途见 [研究伦理、许可与审稿](topic:ev.res.ethics)；自动研究系统的验证与治理见 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation)。
