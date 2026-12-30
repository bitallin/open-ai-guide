# 大模型算法研究员岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-30
- 状态：**已完成（10 篇 / 21 章 / 92 页；自动与浏览器验收通过）**
- 依据：`docs/design/34-guide-system.md`、`docs/design/25-researcher-career-guide.md`、`src/data/careers/researcher-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个概念、连续阅读、少即是多；并用逆向教学设计从专家能力反推课程。

## 1. 逆向教学设计

终局能力：把开放现象变成**可证伪假设、预算匹配的实验与可复用结论**，并用证据而不是单次跑分推进大模型算法。由此反推六层能力与五步研究闭环：

1. **定义问题**：把模糊现象写成对象、变量、竞争假设、可观测预测与排除条件；
2. **设计干预**：预算匹配的强基线、随机化/配对、消融与因子设计、预注册与停止规则；
3. **测量与推断**：估计量、效应量、置信区间、功效、多重比较、外推与排名反转；
4. **审计与解释**：构念效度、污染与裁判校准、机制证据阶梯、安全与伦理；
5. **沉淀与判断**：配方卡、复现工件、证据分级、研究议程、不确定性下的取舍。

六层能力对应：理论工具 → 模型科学 → 算法与训练 → 测量与评估 → 研究科学 → 判断与沟通。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 认识这个岗位；演进、原理与阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的数学与测量语言 | 分析与概率工具；优化与学习理论；模型、算力与测量 | 9 | S0 |
| 3 核心理论 · 架构、预训练与规模 | 架构与表示；预训练科学与数据 | 13 | S1 |
| 4 关键技术 · 后训练、推理与对齐的科学 | 后训练与偏好学习；推理、RL 与测试时计算；对齐与可扩展监督 | 12 | S2–S3 |
| 5 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学；评估与测量科学 | 13 | S4–S5 |
| 6 研究实现 · 实验、统计与复现 | 问题、假设与实验设计；复现、平台与算力 | 7 | S6 |
| 7 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理；研究自动化与科学发现 | 9 | S6–S7 |
| 8 专家专题 · 前沿扩展与深水区 | 多模态、Agent 与系统协同；专家判断与负结果 | 7 | S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿专题 | 10 | F1–F10 |
| 10 面试与综合挑战 | 面试体系；综合挑战与成长 | 7 | 全能力 |

全书 10 篇 / 21 章 / 92 页；每页 1 个核心问题，正文 1,100–2,600 汉字（目标 1,500–2,100），至少 3 个二级标题，含 Insight、Warning/Compare、Reflection、Exercise、FurtherReading。

## 3. 逐页规格

每页的 `atoms` 同时承担“原子知识关联”和“能力/职业主题/面试题/前沿覆盖”的映射；完整机器可读规格见 `guide-spec.json`。

### 入门 · 岗位认知

**认识这个岗位**

- `what-is-llm-researcher` · 什么是大模型算法研究员 — 大模型算法研究员把开放现象变成可证伪假设、预算匹配的对照实验与可复用结论；交付的是可信证据、可迁移方法与可检验的判断，而不是一次跑分。
- `a-day-in-research` · 大模型算法研究员的一天 — 沿着 Vela Lab 的 Forge 实验平台与 Vela-R1 的一次推理能力研究，看研究员如何在假设、实验、统计、评估审计与团队协作之间做决定。
**演进、原理与阅读地图**

- `research-history` · 从表示学习到自动研究：技术演进主线 — 大模型研究经历了表示学习、预训练与 Scaling、后训练对齐、推理与 RLVR、评估元科学与机制可解释性、自动研究六次重心迁移，每次都由上一代方法的瓶颈推动。
- `research-first-principles` · 第一性原理：可证伪证据的生产函数 — 研究员的独特产出是“可被推翻的公共知识”：把现象写成可证伪命题，用预算匹配的干预控制替代解释，用统计与外推估计适用边界，再用可复现工件让它被检验。
- `how-to-read-this-book` · 阅读地图、贯穿案例与学习路线 — 全书用 Vela Lab 的 Forge 研究平台与 Vela-7B/70B 模型线贯穿十篇，从岗位认知走到研究前沿与面试挑战；按目录顺序阅读即可建立独立做研究的能力。
### 基础 · 必要的数学与测量语言

**分析与概率工具**

- `linear-algebra-and-high-dimensional-geometry` · 线性代数、谱分析与高维几何 — 模型研究里的线性代数不是解方程，而是用子空间、谱与范数描述表示、注意力和高维现象；懂得哪些结论依赖维度，才能判断理论何时对真实模型有信息量。
- `probability-concentration-and-statistics` · 概率、集中不等式与统计推断 — 研究结论永远是估计量：偏差、方差、置信区间与集中界决定了你从有限样本里能知道多少；不知道估计量的分布，就无法判断一次涨点是否真实。
- `information-theory-kl-and-mutual-information` · 信息论：熵、KL 与互信息 — 交叉熵、困惑度、KL 与互信息既是预训练损失、RLHF 约束和蒸馏目标的数学语言，也是理解分布差异与数据压缩的基础；关键是分清方向与单位。
**优化与学习理论**

- `optimization-sgd-adam-and-convergence` · 优化理论、SGD/Adam 与收敛分析 — 大模型训练是一个非凸、随机、带自适应预处理的高维优化过程；学习率、批大小、权重衰减与 Adam 的动量决定了训练动力学，也决定了消融实验能否比较公平。
- `learning-theory-generalization-and-overparameterization` · 学习理论、泛化与过参数化 — 经典学习理论解释不了过参数化网络为什么泛化：双下降、隐式正则、稳定性与 PAC-Bayes 给出不同角度的答案，但都只是部分解释。
- `causality-shift-and-ood` · 因果推断、分布偏移与 OOD — “训练分布变了，模型为什么退化”是一个因果问题而不是相关问题；因果图、干预、混杂与分布偏移分类决定了你能否把失败归因到数据、模型还是环境。
**模型、算力与测量**

- `transformer-tokenizer-and-language-modeling` · Transformer、分词与语言模型概率 — Transformer 是残差流上的逐层变换，语言模型是 token 序列的条件分布；分词边界、位置编码与掩码决定了你能提出什么研究问题，也决定了评估口径。
- `training-compute-memory-and-parallelism` · 训练算力、显存与并行基础 — 研究员必须能估算一次实验需要多少 GPU 小时、多少显存以及能否在给定集群上跑完；算力与并行的约束直接决定哪些假设可以被公平检验。
- `measurement-inference-and-experiment-basics` · 测量、估计与实验设计基础 — 所有结论都来自测量：指标定义、总体与抽样单位、对照与配对、效应量与不确定性；这一页建立贯穿全书的测量语言，避免后面的每一场争论各说各话。
### 核心理论 · 架构、预训练与规模

**架构与表示**

- `architecture-expressivity-and-length-generalization` · 架构理论：表达力、长度泛化与 Transformer 理论 — Transformer 能表示什么、为什么能泛化到更长输入、又为什么会在长度外推时失败？表达力结果、电路复杂度、长度外推与状态空间替代给出不同答案。
- `attention-rotary-and-long-context` · 注意力、RoPE 与长上下文机制 — 注意力的成本、位置编码的选择与长上下文扩展方法共同决定模型能看多远；RoPE、ALiBi、YaRN、NTK 缩放和稀疏注意力的取舍必须放回训练与推理成本里看。
- `moe-sparse-and-efficient-architectures` · MoE、稀疏化与高效序列建模 — MoE 用条件计算把参数量与激活计算解耦，线性/稀疏注意力与状态空间模型换掉二次复杂度；它们都改变 Scaling 的形状，也带来负载均衡、路由与训练稳定性的新问题。
- `diffusion-parallel-decoding-and-generation` · 扩散、并行解码与生成式架构 — 自回归不是唯一的生成范式：扩散语言模型、掩码生成与并行解码试图用一次多 token 的预测换取吞吐与全局规划，但概率建模与评测方式都必须重建。
- `tokenization-vocab-and-representation` · 分词、词表与表示学习 — 分词器决定了模型看到的序列、损失的单位与词汇的边界；BPE/Unigram、词表大小、多语言与代码覆盖、以及 token 表示如何进入下游分析，都是可研究变量。
**预训练科学与数据**

- `pretraining-objective-and-batch` · 预训练目标、批次组织与训练配方 — 下一 token 预测看似简单，但目标变体、数据顺序、批次组成、学习率日程与训练轮数共同构成配方；配方不是超参集合，而是可被假设检验的因果变量。
- `scaling-laws-and-compute-optimal` · Scaling Laws 与计算最优分配 — Scaling Laws 把损失写成参数量、数据量与算力的幂律；从 Kaplan 到 Chinchilla 再到数据受限修正，核心不是记住指数，而是理解拟合假设与可外推条件。
- `extrapolation-limits-and-ranking-reversal` · 外推的边界：幂律拟合、失效与排名反转 — 小规模实验的排名不保证大规模一致：幂律的拟合区间、超参迁移、数据重复、长度与评估噪声都可能造成交叉；研究员的职责是提前设计能发现翻转的检验点。
- `data-mixture-quality-and-dedup` · 数据配比、质量与去重的科学 — 数据不是“越多越好”的语料，而是可被配比、过滤、去重与加权的分布；混合律、质量分类器、去重粒度与领域权重都会改变缩放指数和能力结构。
- `synthetic-data-self-training-and-loops` · 合成数据、自训练与数据循环 — 合成数据能突破真实数据墙，也会引入模型偏差、分布收窄与验证器漏洞；自训练与数据循环把“数据生产”变成需要审计的动力学系统。
- `long-context-midtraining-and-continued-pretraining` · 长上下文、Mid-training 与持续预训练 — 长上下文能力不是把窗口调大就有：继续预训练、mid-training、位置编码缩放与数据课程共同决定模型能否在长输入上检索、推理与保持稳定。
- `training-stability-optimizers-and-numerics` · 训练稳定性、优化器与数值精度 — loss spike、梯度范数爆炸、注意力熵坍缩与低精度溢出往往不是单点故障，而是数据、优化器状态、数值格式与并行切分共同作用的结果。
- `data-attribution-and-influence-functions` · 数据归因、影响函数与配比反事实 — “哪条数据导致了这个输出或能力”既可以用影响函数、Shapley/TracIn 近似，也可以用留一重训与配比反事实回答；不同方法的因果强度与成本差别巨大。
### 关键技术 · 后训练、推理与对齐的科学

**后训练与偏好学习**

- `sft-instruction-data-and-capability-adaptation` · 监督微调、指令数据与能力适配 — SFT 把预训练模型适配成会遵循指令的助手，但指令数据的来源、格式、轮数与混合比例会同时改变能力、风格与安全行为；它不是简单“再训练一点”。
- `reward-modeling-preference-and-dpo-theory` · 奖励建模、偏好优化与 DPO 理论 — 偏好学习把人类比较转成可优化目标：Bradley–Terry 奖励模型、DPO 的隐式奖励与 KL 正则最优策略是同一条推导链上的三个环节。
- `rlhf-objectives-online-preference-and-kl` · RLHF 目标、在线偏好与 KL 控制 — RLHF 优化的是“奖励模型打分减去 KL 代价”；KL 系数、参考模型、在线数据刷新与奖励尺度共同决定策略是变好、变窄还是学会钻空子。
- `posttraining-evaluation-and-capability-regression` · 后训练评估、能力回退与数据混合 — 后训练最容易发生的不是“没涨”，而是“这边涨、那边退”；评估必须同时覆盖目标能力、通用能力、安全行为与格式遵循，并控制数据混合的混杂。
**推理、RL 与测试时计算**

- `chain-of-thought-supervision-and-verifiers` · 思维链、过程/结果监督与验证器 — 思维链把推理外化为可监督的中间文本；过程监督、结果奖励与验证器各有偏差：过程可能不忠实，结果可能无法验证，验证器本身也可能被钻空子。
- `policy-gradient-gae-and-trust-region` · 策略梯度、GAE 与信任域 — LLM 的 RL 仍然遵循策略梯度的基本逻辑：基线降方差、GAE 调偏差—方差、PPO 裁剪或 KL 约束限制步长；区别在于动作是 token、状态是前缀、数据由模型自己产生。
- `rlvr-verifiable-rewards-and-algorithm-family` · RLVR、可验证奖励与算法族 — RLVR 用规则或程序自动判定答案，把推理训练从“像人”变成“可检验”；GRPO、DAPO、GSPO、Dr. GRPO 等变体围绕裁剪、采样、归一化与重要性比率做改进。
- `credit-assignment-exploration-and-long-horizon` · 信用分配、探索与长程多轮 RL — 当奖励只在最后出现，模型必须知道哪一步该被加强；长程、多轮、部分可观测与工具调用让信用分配、探索与训练稳定性同时变难。
- `test-time-scaling-search-and-compute-optimal` · 测试时扩展、搜索与计算最优 — 测试时计算是继参数量、数据量之后的第三条 scaling 轴：采样、多数投票、Best-of-N、树搜索与长 CoT 的收益取决于验证器质量与预算分配。
- `tool-use-program-execution-and-reasoning` · 工具使用、程序执行与推理增强 — 工具调用把推理从“文本内演算”扩展到搜索、代码执行与外部环境；工具接口、执行反馈与验证器决定模型学到的是工具使用还是接口捷径。
- `offline-rl-and-multiagent-learning` · 离线 RL、经典 RL 与多智能体学习 — 不是所有问题都能在线交互：离线 RL 要从固定日志学习，多智能体面对非平稳环境；经典值方法与 OPE 帮助我们判断何时该用哪一种。
**对齐与可扩展监督**

- `scalable-oversight-and-alignment-failures` · 可扩展监督、对齐失效与行为控制 — 当模型能力接近或超过监督者，奖励会失效、评估可能被感知、模型可能策略性规避监控；可扩展监督与 AI Control 尝试在不可靠监督下保持可控。
### 理解与测量 · 可解释性与评估科学

**可解释性：表示、机制与动力学**

- `probing-attribution-and-representation-analysis` · 探针、归因与表示分析 — 探针与归因方法能用线性分类器或梯度/注意力读出模型内部信息，但“能解码”不等于“模型用了它”；层选择、数据泄漏与类别不平衡是常见陷阱。
- `mechanistic-interpretability-circuits-and-sae` · 机制可解释性：电路、特征与 SAE — 机制可解释性试图把模型行为分解为可命名的特征与电路；叠加假设、SAE/转码器、logit lens 与激活修补让“机制”可操作，但每步都引入近似与解释选择。
- `causal-interventions-and-mechanism-evidence` · 因果干预与机制证据等级 — 一个机制主张要能预测干预结果：激活修补、消融、反事实替换与负对照构成证据阶梯；没有干预的漂亮可视化只是相关性。
- `training-dynamics-phase-transitions-and-capability-formation` · 训练动力学、相变与能力形成 — 能力不是平滑长出来的：grokking、归纳头形成、相变与延迟泛化提示训练过程存在阶段性结构；但曲线突变更可能是指标伪影或优化器动力学。
- `interpretability-for-safety-audit-and-monitoring` · 可解释性在安全审计与模型监控中的应用 — 可解释性要进入安全流程，必须回答可操作的审计问题：模型是否知道、是否隐藏、是否可被监控；同时要假设模型可能规避探针与 CoT 监控。
**评估与测量科学**

- `evaluation-construct-validity-and-benchmark-design` · 评估构念、效度与基准设计 — 基准分数只是构念的代理：构念效度、内容覆盖、区分度与稳健性决定分数是否真的测量了“推理”“编程”或“安全”；设计基准就是设计测量学。
- `capability-measurement-emergence-and-lifecycle` · 能力测量、涌现争议与基准生命周期 — “涌现”可能来自指标不连续而非能力突变；基准从开发到饱和、污染与退役有生命周期，跨版本、跨分词器、跨采样设置的比较都可能是苹果与橘子。
- `evaluation-statistics-effect-size-and-power` · 评估统计、效应量、功效与多重比较 — 两个模型差 2 个点，是真实差异还是抽样噪声？效应量、配对结构、置信区间、功效与多重比较决定了评估结论的可靠性。
- `llm-judges-human-eval-and-agreement` · LLM 裁判、人评与测量一致性 — LLM 当裁判便宜、可扩展，也带来位置、长度、自我偏好等偏差；人评是金标准也会不一致，Kappa、相关与一致性系数各有适用条件。
- `contamination-leakage-and-dynamic-evaluation` · 污染、数据泄漏与抗污染评估 — 基准出现在训练数据里，分数就失去了意义；静态基准迟早饱和或被污染，抗污染评估需要隐藏测试集、动态生成、扰动与审计。
- `agent-long-context-and-multimodal-evaluation` · Agent、长上下文与多模态评估 — Agent 评估测的是模型、harness 与环境的联合系统；长上下文与多模态又引入检索位置、图像分辨率与跨模态对齐等新变量，必须把系统贡献拆开。
- `safety-evaluation-red-teaming-and-evaluation-awareness` · 安全隐患、红队与评估感知 — 安全评估要覆盖危险能力、欺骗、自我保护与评估感知；模型可能在不同评测语境下表现不同，红队的价值在于发现未知失效，而不是只报一个通过率。
- `evaluation-engineering-versioning-and-reproducibility` · 评估工程、版本化与可复现评测 — 评估是一个需要版本化、可复跑和可审计的软件系统：题库、判分器、模型版本、采样参数与硬件环境任何一项变化都可能改变分数。
### 研究实现 · 实验、统计与复现

**问题、假设与实验设计**

- `from-phenomenon-to-falsifiable-hypothesis` · 从现象到可证伪假设与研究问题 — “模型在长输入上变差”不是研究问题；把它写成带变量、机制竞争假设、可观测预测与排除条件的命题，才可能设计出有信息量的实验。
- `controls-ablations-and-factorial-design` · 对照、消融、因子设计与混杂控制 — 一个“涨点”可能来自数据、算力、超参、实现或评估；预算匹配的强基线、单变量消融与因子设计，是把处理效应从混杂中分离出来的基本工具。
- `statistical-inference-power-and-robustness` · 统计推断、功效、多重比较与稳健性 — 研究的统计不是跑一个 t 检验：你要在跑之前决定样本量、主指标、校正方式与敏感性分析，才能让结论经得起审稿人与复现者的追问。
- `pre-registration-experiment-ledgers-and-decision-records` · 预注册、实验台账与决策记录 — 研究信用来自“事先说清楚要做什么、事后完整记录改了什么”；预注册、实验台账与决策记录让偏离可见、让失败可复用。
**复现、平台与算力**

- `reproducible-experiment-platform-and-workflow` · 可复现实验平台与研究工作流 — 研究平台不是训练框架的附属品：配置版本、数据快照、环境锁定、自动记录与失败重跑决定了实验能否被复现、比较与回溯。
- `reproducibility-audit-and-artifact-packaging` · 复现审计与工件打包 — “我们可复现”需要证据：独立环境复跑、结果对照、缺失项披露与工件打包；复现审计要检查随机性来源、隐藏预处理与版本漂移。
- `research-compute-budget-and-cost-modeling` · 研究算力预算与成本建模 — 研究是在预算约束下买信息：每个实验花多少 GPU 小时、能得到多少比特的信息、失败多贵，决定了应该做多少个小实验、何时上大规模。
### 高级进阶 · 研究科学、自动化与影响力

**研究科学、写作与治理**

- `literature-review-evidence-grading-and-agenda` · 文献综述、证据分级与研究议程 — 读论文不是为了记住结论，而是判断证据强度、假设与适用边界；系统综述、证据分级与引文追踪把文献变成可检验的研究议程。
- `small-scale-extrapolation-and-scaling-experiments` · 小规模实验、规模化外推与涌现判据 — 小规模实验便宜但可能误导；正确的 scaling 研究要固定变量族、覆盖足够区间、留出检验点，并区分平滑可外推与阈值式涌现。
- `research-taste-agenda-setting-and-portfolio` · 研究品味、议程设定与项目组合 — 研究品味是在高不确定性下选择“重要且可被证伪”的问题；好的研究议程不是一堆点子，而是有依赖、有停止条件、有学习价值的项目组合。
- `paper-model-cards-data-cards-and-open-release` · 论文、模型卡、数据卡与开源发布 — 研究成果要被别人使用和检验，就必须写清方法、数据、算力、评估、局限与风险；论文、模型卡、数据卡与开源许可是研究交付的一部分。
- `research-ethics-licensing-dual-use-and-integrity` · 科研伦理、许可、双重用途与科研诚信 — 研究的影响力越大，伦理与诚信风险越高：数据许可、隐私、双重用途、利益冲突、p-hacking 与选择性报告都是研究员必须主动处理的问题。
- `research-to-production-handoff` · 方法沉淀、配方卡与工程交接 — 一个研究结论只有能被工程团队复现、采纳并监控，才算真正落地；配方卡、适用条件、成本与回滚方案是研究到生产的接口。
**研究自动化与科学发现**

- `automated-research-systems-and-experiment-loops` · 自动研究系统：假设生成与实验闭环 — AI Scientist 与研究代理把“读文献—提假设—写实验—分析—写论文”部分自动化；它们的价值取决于想法质量、实验可靠性与验证成本，而非论文数量。
- `research-agent-verification-supervision-and-responsibility` · 研究代理的验证、监督与责任 — 自动研究代理可能编造引用、选择性报告或优化评价指标；验证研究代理需要独立复跑、证据链检查与人类监督，责任不能外包给代理。
- `ai-for-science-and-cross-domain-discovery` · AI for Science 与跨领域发现 — AI 正在进入数学、生物、材料与物理：代码执行、符号工具与实验闭环扩大了可搜索的假设空间，但领域约束、数据噪声与验证成本决定了发现的真实价值。
### 专家专题 · 前沿扩展与深水区

**多模态、Agent 与系统协同**

- `multimodal-and-unified-representation-research` · 多模态与统一表示建模研究 — 多模态研究把视觉、音频与文本放进共享表示：对比学习、融合架构、统一 token 化与跨模态对齐各有假设，评估必须防文本先验与数据集偏差。
- `agent-capability-tool-use-and-long-horizon-research` · Agent 能力、工具使用与长时程研究 — Agent 研究把模型放进有状态、有工具、有反馈的环境中：规划、记忆、长时程信用分配与错误恢复成为新的研究对象，harness 与环境也是变量。
- `embodied-and-generative-model-research` · 具身智能与生成模型扩展 — 具身与生成模型把研究扩展到连续动作、视频与三维世界：仿真—现实差距、长时程规划、物理一致性与奖励设计是共同难题。
- `algorithm-system-co-design-and-compute-constraints` · 算法—系统协同设计与计算约束 — 算法结论常常被系统约束改写：显存、带宽、精度、并行与推理成本决定一个方法在真实规模下是否值得；研究员需要能估算端到端收益。
**专家判断与负结果**

- `research-safety-ai-control-and-frontier-risk` · 研究安全、AI 控制与前沿风险 — 前沿模型研究必须同时评估能力提升与失控风险：危险能力、欺骗、评估感知、自主复制与网络/生物风险需要分级、监控与披露。
- `expert-judgment-uncertainty-and-research-tradeoffs` · 专家判断：不确定性、权衡与研究决策 — 专家的判断力体现在能说出“我知道什么、不知道什么、最可能错在哪”；在预算、时间、数据与风险之间做出可解释的取舍，并预先设定改变主意的条件。
- `negative-results-and-failure-boundaries` · 负结果、失败边界与研究议程 — 负结果不是失败：它界定方法的适用边界、暴露被忽略的混杂，并防止他人重复同样的昂贵错误；前提是实验足够可靠、报告足够完整。
### 研究前沿 · 正在变化的问题

**前沿专题**

- `frontier-map` · 前沿地图：十个正在变化的问题 — 十个前沿专题覆盖数据与 Scaling、RL Scaling、测试时计算、评估元科学、机制可解释性、可扩展监督、自动研究、后训练合并、数据归因与新架构，并标注主流、试点与观察。
- `frontier-scaling-data-and-synthetic` · 前沿一：Scaling 的下一阶段——数据墙、合成数据与训练日程 — 高质量数据接近耗尽、合成数据与 mid-training 成为常态后，Scaling Laws 还能预测什么、在哪些条件下失效，是预训练研究的核心开放问题。
- `frontier-rl-scaling-async-and-long-horizon` · 前沿二：RL Scaling、异步/解耦 RL 与长时程训练 — RL 从对齐微调变成推理与 Agent 能力的核心训练范式后，规模、异步、时程与 rollout 预算如何决定收益与稳定性仍在快速演化。
- `frontier-test-time-compute-and-budget-optimal` · 前沿三：推理时扩展、长思维链与预算最优 — 把更多计算花在推理时（采样、搜索、验证、长 CoT）与扩大模型参数哪个更划算，取决于任务、验证器和预算；最优分配仍是开放问题。
- `frontier-evaluation-metascience` · 前沿四：评测元科学——抗污染、统计不确定性与裁判审计 — 当基准被刷榜、污染难查、裁判有偏差时，评估本身成为研究对象：构念效度、动态评估、统计不确定性与裁判校准构成评测元科学。
- `frontier-mechanistic-interpretability-at-scale` · 前沿五：机制可解释性规模化——SAE、电路、因果干预与安全审计 — 可解释性能否从玩具模型与小电路扩展到前沿模型，并给出可用于安全审计的因果证据，是机制可解释性走向工程化的关键。
- `frontier-oversight-and-ai-control` · 前沿六：可扩展监督与 AI Control — 当模型可能比监督者更强或策略性规避监控时，如何设计可验证的监督与控制协议，是前沿安全研究的核心问题。
- `frontier-automated-research-and-verification` · 前沿七：自动研究（AI Scientist）与研究代理的验证 — AI 能否从想法生成走到可验证的科学贡献？自动研究系统的价值、验证成本与责任如何衡量，正在成为研究科学与 AI 安全交叉的前沿。
- `frontier-posttraining-merging-and-continual` · 前沿八：后训练算法家族与权重空间研究 — 除了 SFT/RLHF，模型合并、权重空间迁移、在线蒸馏与持续学习正在成为可扩展的后训练科学；它们挑战了“单次训练—单次发布”的范式。
- `frontier-data-attribution-and-architecture` · 前沿九与十：数据归因与新架构生成范式 — 数据归因试图定量回答“哪条训练数据导致了这个能力或错误”；新架构则在稀疏、线性注意力、扩散语言模型与并行解码上挑战自回归 Transformer。
### 面试与综合挑战

**面试体系**

- `interview-map` · 大模型算法研究员面试地图与评分逻辑 — 研究员面试考察六层能力：基础、原理、推导、场景分析、系统设计与研究判断；每一层都要求把假设、证据与边界说清楚，而不是背结论。
- `interview-foundations-and-derivations` · 基础与推导题：Scaling、DPO、Adam 与 pass@k — 推导题考察能否从定义走到结论并说明假设：Scaling 最优配比、DPO、Adam 偏差修正、pass@k 与评估样本量是最常见的五个推导。
- `interview-principles-and-scenarios` · 原理与场景题：从 reward 上涨到污染审计 — 原理题问机制，场景题问诊断：训练奖励涨但 held-out 不涨、评估分数疑似污染、小规模涨大规模退，如何从症状走到检查顺序与验证实验。
- `interview-system-design-and-followups` · 系统设计与追问：实验平台、评估体系与研究品味 — 系统设计题考察把研究需求变成平台的能力：可复现实验平台、可信评估体系与算力预算方案；追问则考察边界感、诚实与判断力。
**综合挑战与成长**

- `capstone-challenges` · 六个综合挑战：从排名翻转到评估审计 — 六个贯穿式挑战把全书能力串起来：外推与排名反转、RLVR 能力边界、评估污染审计、训练异常取证、统计与复现审计、研究议程设计。
- `career-growth` · 能力阶梯、作品集与职业成长 — 从 L1 到 L4，成长体现在能定义问题、做出可解释的取舍、建立可复用的方法与培养他人；作品集应展示研究判断，而不只是论文数量。
- `research-writing-and-communication` · 研究写作、审稿回复与跨团队沟通 — 研究的影响力取决于能否把问题、证据与边界写清楚；论文、技术报告、评审回复与跨团队沟通共享同一套结构化表达。

## 4. 贯穿案例与一致性约定

- **Vela Lab（维拉实验室）**：研究平台 **Forge**，评估系统 **Lens**，数据归因工具 **Trace**；模型线 Vela-7B/70B → Vela-R1（推理 RL）→ Vela-M（多模态）→ Vela-A（Agent）。案例数字均为教学示意。
- 符号：效应量 $\Delta$、置信区间 CI、最小可检测效应 MDE、算力 $C\approx6ND$、幂律 $L(N,D)=E+A/N^{\alpha}+B/D^{\beta}$、KL 系数 $\beta$、pass@k 无偏估计。
- 证据分层：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注，不写成定论。
- 每个研究流程页引用八步流程 WF1–WF8；每个面试页引用六类题 F/P/D/S/SD/FU 与六维评分。

## 5. 验收约定

- 结构：10 篇 / 21 章 / 92 页；每页 `atoms` ≥ 2、`outcomes` 2–4、`summary` ≥ 20 字符；每页恰 1 个 Insight、至少 1 个 Warning/Compare、1 个 Reflection、1 个 Exercise、1 个 FurtherReading；每页 ≥ 3 个二级标题。
- 覆盖：57/57 能力、110/110 职业主题、36/36 面试题、10/10 研究前沿，均由页面 atoms 映射。
- 质量：`guide-report --role researcher --strict` 0 issues / 0 warnings；`guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser` 全部通过。
- 审校：初学者、资深工程师、领域专家、技术编辑四个视角逐页审阅并在最终报告记录修复。
