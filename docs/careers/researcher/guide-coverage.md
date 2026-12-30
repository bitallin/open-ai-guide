# 大模型算法研究员指南 · 覆盖与质量报告

- 生成时间：2026-12-30
- 规模：10 篇 / 21 章 / 92 页；正文 147,512 个汉字（约 486 分钟）
- 平均每页：1603 个汉字
- 能力覆盖：57/57（按页面 atoms 与能力主题映射）
- 职业主题覆盖：110/110（110 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是大模型算法研究员 | `what-is-llm-researcher` | 2095 | 3 | 0 | 0 | 2 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 大模型算法研究员的一天 | `a-day-in-research` | 1739 | 3 | 1 | 1 | 1 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从表示学习到自动研究：技术演进主线 | `research-history` | 2161 | 5 | 0 | 0 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：可证伪证据的生产函数 | `research-first-principles` | 1963 | 4 | 0 | 0 | 2 | 0 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 阅读地图、贯穿案例与学习路线 | `how-to-read-this-book` | 2087 | 3 | 0 | 0 | 2 | 0 |
| 6 | 基础 · 必要的数学与测量语言 | 分析与概率工具 | 线性代数、谱分析与高维几何 | `linear-algebra-and-high-dimensional-geometry` | 1926 | 3 | 0 | 0 | 1 | 3 |
| 7 | 基础 · 必要的数学与测量语言 | 分析与概率工具 | 概率、集中不等式与统计推断 | `probability-concentration-and-statistics` | 1746 | 3 | 0 | 0 | 1 | 1 |
| 8 | 基础 · 必要的数学与测量语言 | 分析与概率工具 | 信息论：熵、KL 与互信息 | `information-theory-kl-and-mutual-information` | 1521 | 3 | 0 | 0 | 1 | 6 |
| 9 | 基础 · 必要的数学与测量语言 | 优化与学习理论 | 优化理论、SGD/Adam 与收敛分析 | `optimization-sgd-adam-and-convergence` | 1561 | 3 | 0 | 0 | 0 | 4 |
| 10 | 基础 · 必要的数学与测量语言 | 优化与学习理论 | 学习理论、泛化与过参数化 | `learning-theory-generalization-and-overparameterization` | 1841 | 3 | 0 | 0 | 1 | 2 |
| 11 | 基础 · 必要的数学与测量语言 | 优化与学习理论 | 因果推断、分布偏移与 OOD | `causality-shift-and-ood` | 1884 | 3 | 0 | 0 | 1 | 0 |
| 12 | 基础 · 必要的数学与测量语言 | 模型、算力与测量 | Transformer、分词与语言模型概率 | `transformer-tokenizer-and-language-modeling` | 1536 | 4 | 0 | 0 | 0 | 3 |
| 13 | 基础 · 必要的数学与测量语言 | 模型、算力与测量 | 训练算力、显存与并行基础 | `training-compute-memory-and-parallelism` | 1571 | 3 | 0 | 0 | 2 | 2 |
| 14 | 基础 · 必要的数学与测量语言 | 模型、算力与测量 | 测量、估计与实验设计基础 | `measurement-inference-and-experiment-basics` | 1756 | 4 | 0 | 0 | 1 | 1 |
| 15 | 核心理论 · 架构、预训练与规模 | 架构与表示 | 架构理论：表达力、长度泛化与 Transformer 理论 | `architecture-expressivity-and-length-generalization` | 1671 | 3 | 0 | 0 | 1 | 0 |
| 16 | 核心理论 · 架构、预训练与规模 | 架构与表示 | 注意力、RoPE 与长上下文机制 | `attention-rotary-and-long-context` | 1525 | 4 | 0 | 0 | 1 | 2 |
| 17 | 核心理论 · 架构、预训练与规模 | 架构与表示 | MoE、稀疏化与高效序列建模 | `moe-sparse-and-efficient-architectures` | 1635 | 3 | 0 | 0 | 0 | 1 |
| 18 | 核心理论 · 架构、预训练与规模 | 架构与表示 | 扩散、并行解码与生成式架构 | `diffusion-parallel-decoding-and-generation` | 1618 | 3 | 0 | 0 | 0 | 2 |
| 19 | 核心理论 · 架构、预训练与规模 | 架构与表示 | 分词、词表与表示学习 | `tokenization-vocab-and-representation` | 1614 | 3 | 0 | 0 | 1 | 0 |
| 20 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 预训练目标、批次组织与训练配方 | `pretraining-objective-and-batch` | 1686 | 3 | 0 | 0 | 0 | 1 |
| 21 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | Scaling Laws 与计算最优分配 | `scaling-laws-and-compute-optimal` | 1517 | 3 | 0 | 0 | 0 | 5 |
| 22 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 外推的边界：幂律拟合、失效与排名反转 | `extrapolation-limits-and-ranking-reversal` | 1652 | 3 | 0 | 0 | 1 | 0 |
| 23 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 数据配比、质量与去重的科学 | `data-mixture-quality-and-dedup` | 1567 | 3 | 0 | 0 | 1 | 1 |
| 24 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 合成数据、自训练与数据循环 | `synthetic-data-self-training-and-loops` | 1745 | 3 | 0 | 0 | 0 | 0 |
| 25 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 长上下文、Mid-training 与持续预训练 | `long-context-midtraining-and-continued-pretraining` | 1581 | 3 | 0 | 0 | 0 | 0 |
| 26 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 训练稳定性、优化器与数值精度 | `training-stability-optimizers-and-numerics` | 1570 | 3 | 0 | 0 | 1 | 0 |
| 27 | 核心理论 · 架构、预训练与规模 | 预训练科学与数据 | 数据归因、影响函数与配比反事实 | `data-attribution-and-influence-functions` | 1554 | 3 | 0 | 0 | 1 | 2 |
| 28 | 关键技术 · 后训练、推理与对齐的科学 | 后训练与偏好学习 | 监督微调、指令数据与能力适配 | `sft-instruction-data-and-capability-adaptation` | 1504 | 3 | 0 | 0 | 0 | 1 |
| 29 | 关键技术 · 后训练、推理与对齐的科学 | 后训练与偏好学习 | 奖励建模、偏好优化与 DPO 理论 | `reward-modeling-preference-and-dpo-theory` | 1614 | 3 | 0 | 0 | 0 | 6 |
| 30 | 关键技术 · 后训练、推理与对齐的科学 | 后训练与偏好学习 | RLHF 目标、在线偏好与 KL 控制 | `rlhf-objectives-online-preference-and-kl` | 1533 | 3 | 0 | 0 | 0 | 1 |
| 31 | 关键技术 · 后训练、推理与对齐的科学 | 后训练与偏好学习 | 后训练评估、能力回退与数据混合 | `posttraining-evaluation-and-capability-regression` | 1594 | 4 | 0 | 0 | 1 | 0 |
| 32 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 思维链、过程/结果监督与验证器 | `chain-of-thought-supervision-and-verifiers` | 1527 | 4 | 0 | 0 | 1 | 0 |
| 33 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 策略梯度、GAE 与信任域 | `policy-gradient-gae-and-trust-region` | 1581 | 3 | 0 | 0 | 0 | 4 |
| 34 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | RLVR、可验证奖励与算法族 | `rlvr-verifiable-rewards-and-algorithm-family` | 1616 | 3 | 0 | 0 | 1 | 3 |
| 35 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 信用分配、探索与长程多轮 RL | `credit-assignment-exploration-and-long-horizon` | 1549 | 3 | 0 | 0 | 1 | 0 |
| 36 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 测试时扩展、搜索与计算最优 | `test-time-scaling-search-and-compute-optimal` | 1521 | 4 | 0 | 0 | 0 | 1 |
| 37 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 工具使用、程序执行与推理增强 | `tool-use-program-execution-and-reasoning` | 1583 | 3 | 0 | 0 | 0 | 1 |
| 38 | 关键技术 · 后训练、推理与对齐的科学 | 推理、RL 与测试时计算 | 离线 RL、经典 RL 与多智能体学习 | `offline-rl-and-multiagent-learning` | 1606 | 3 | 0 | 0 | 0 | 0 |
| 39 | 关键技术 · 后训练、推理与对齐的科学 | 对齐与可扩展监督 | 可扩展监督、对齐失效与行为控制 | `scalable-oversight-and-alignment-failures` | 1638 | 4 | 0 | 0 | 0 | 0 |
| 40 | 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学 | 探针、归因与表示分析 | `probing-attribution-and-representation-analysis` | 1601 | 3 | 0 | 0 | 0 | 0 |
| 41 | 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学 | 机制可解释性：电路、特征与 SAE | `mechanistic-interpretability-circuits-and-sae` | 1544 | 3 | 0 | 0 | 0 | 2 |
| 42 | 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学 | 因果干预与机制证据等级 | `causal-interventions-and-mechanism-evidence` | 1562 | 3 | 0 | 0 | 1 | 0 |
| 43 | 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学 | 训练动力学、相变与能力形成 | `training-dynamics-phase-transitions-and-capability-formation` | 1521 | 3 | 0 | 0 | 0 | 0 |
| 44 | 理解与测量 · 可解释性与评估科学 | 可解释性：表示、机制与动力学 | 可解释性在安全审计与模型监控中的应用 | `interpretability-for-safety-audit-and-monitoring` | 1524 | 3 | 0 | 0 | 0 | 0 |
| 45 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 评估构念、效度与基准设计 | `evaluation-construct-validity-and-benchmark-design` | 1603 | 3 | 0 | 0 | 1 | 0 |
| 46 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 能力测量、涌现争议与基准生命周期 | `capability-measurement-emergence-and-lifecycle` | 1574 | 3 | 0 | 0 | 1 | 0 |
| 47 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 评估统计、效应量、功效与多重比较 | `evaluation-statistics-effect-size-and-power` | 1585 | 3 | 0 | 0 | 1 | 3 |
| 48 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | LLM 裁判、人评与测量一致性 | `llm-judges-human-eval-and-agreement` | 1539 | 3 | 0 | 0 | 1 | 0 |
| 49 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 污染、数据泄漏与抗污染评估 | `contamination-leakage-and-dynamic-evaluation` | 1572 | 3 | 0 | 0 | 1 | 0 |
| 50 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | Agent、长上下文与多模态评估 | `agent-long-context-and-multimodal-evaluation` | 1512 | 3 | 0 | 0 | 0 | 0 |
| 51 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 安全隐患、红队与评估感知 | `safety-evaluation-red-teaming-and-evaluation-awareness` | 1535 | 3 | 0 | 0 | 1 | 0 |
| 52 | 理解与测量 · 可解释性与评估科学 | 评估与测量科学 | 评估工程、版本化与可复现评测 | `evaluation-engineering-versioning-and-reproducibility` | 1535 | 3 | 0 | 0 | 1 | 0 |
| 53 | 研究实现 · 实验、统计与复现 | 问题、假设与实验设计 | 从现象到可证伪假设与研究问题 | `from-phenomenon-to-falsifiable-hypothesis` | 1506 | 3 | 0 | 2 | 1 | 0 |
| 54 | 研究实现 · 实验、统计与复现 | 问题、假设与实验设计 | 对照、消融、因子设计与混杂控制 | `controls-ablations-and-factorial-design` | 1523 | 3 | 0 | 2 | 1 | 1 |
| 55 | 研究实现 · 实验、统计与复现 | 问题、假设与实验设计 | 统计推断、功效、多重比较与稳健性 | `statistical-inference-power-and-robustness` | 1594 | 3 | 0 | 2 | 1 | 1 |
| 56 | 研究实现 · 实验、统计与复现 | 问题、假设与实验设计 | 预注册、实验台账与决策记录 | `pre-registration-experiment-ledgers-and-decision-records` | 1539 | 3 | 0 | 4 | 1 | 0 |
| 57 | 研究实现 · 实验、统计与复现 | 复现、平台与算力 | 可复现实验平台与研究工作流 | `reproducible-experiment-platform-and-workflow` | 1507 | 3 | 1 | 5 | 1 | 0 |
| 58 | 研究实现 · 实验、统计与复现 | 复现、平台与算力 | 复现审计与工件打包 | `reproducibility-audit-and-artifact-packaging` | 1525 | 3 | 0 | 2 | 2 | 0 |
| 59 | 研究实现 · 实验、统计与复现 | 复现、平台与算力 | 研究算力预算与成本建模 | `research-compute-budget-and-cost-modeling` | 1510 | 3 | 0 | 2 | 1 | 1 |
| 60 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 文献综述、证据分级与研究议程 | `literature-review-evidence-grading-and-agenda` | 1565 | 3 | 0 | 0 | 2 | 0 |
| 61 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 小规模实验、规模化外推与涌现判据 | `small-scale-extrapolation-and-scaling-experiments` | 1564 | 3 | 0 | 0 | 0 | 0 |
| 62 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 研究品味、议程设定与项目组合 | `research-taste-agenda-setting-and-portfolio` | 1554 | 3 | 0 | 2 | 2 | 0 |
| 63 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 论文、模型卡、数据卡与开源发布 | `paper-model-cards-data-cards-and-open-release` | 1507 | 3 | 0 | 0 | 0 | 0 |
| 64 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 科研伦理、许可、双重用途与科研诚信 | `research-ethics-licensing-dual-use-and-integrity` | 1522 | 3 | 0 | 0 | 1 | 0 |
| 65 | 高级进阶 · 研究科学、自动化与影响力 | 研究科学、写作与治理 | 方法沉淀、配方卡与工程交接 | `research-to-production-handoff` | 1548 | 3 | 0 | 0 | 1 | 0 |
| 66 | 高级进阶 · 研究科学、自动化与影响力 | 研究自动化与科学发现 | 自动研究系统：假设生成与实验闭环 | `automated-research-systems-and-experiment-loops` | 1580 | 3 | 0 | 0 | 0 | 0 |
| 67 | 高级进阶 · 研究科学、自动化与影响力 | 研究自动化与科学发现 | 研究代理的验证、监督与责任 | `research-agent-verification-supervision-and-responsibility` | 1522 | 3 | 0 | 0 | 1 | 0 |
| 68 | 高级进阶 · 研究科学、自动化与影响力 | 研究自动化与科学发现 | AI for Science 与跨领域发现 | `ai-for-science-and-cross-domain-discovery` | 1506 | 3 | 0 | 0 | 1 | 0 |
| 69 | 专家专题 · 前沿扩展与深水区 | 多模态、Agent 与系统协同 | 多模态与统一表示建模研究 | `multimodal-and-unified-representation-research` | 1571 | 4 | 0 | 0 | 1 | 0 |
| 70 | 专家专题 · 前沿扩展与深水区 | 多模态、Agent 与系统协同 | Agent 能力、工具使用与长时程研究 | `agent-capability-tool-use-and-long-horizon-research` | 1607 | 3 | 0 | 0 | 0 | 0 |
| 71 | 专家专题 · 前沿扩展与深水区 | 多模态、Agent 与系统协同 | 具身智能与生成模型扩展 | `embodied-and-generative-model-research` | 1591 | 3 | 0 | 0 | 0 | 0 |
| 72 | 专家专题 · 前沿扩展与深水区 | 多模态、Agent 与系统协同 | 算法—系统协同设计与计算约束 | `algorithm-system-co-design-and-compute-constraints` | 1512 | 4 | 0 | 0 | 1 | 0 |
| 73 | 专家专题 · 前沿扩展与深水区 | 专家判断与负结果 | 研究安全、AI 控制与前沿风险 | `research-safety-ai-control-and-frontier-risk` | 1544 | 3 | 0 | 0 | 1 | 0 |
| 74 | 专家专题 · 前沿扩展与深水区 | 专家判断与负结果 | 专家判断：不确定性、权衡与研究决策 | `expert-judgment-uncertainty-and-research-tradeoffs` | 1539 | 3 | 0 | 0 | 1 | 0 |
| 75 | 专家专题 · 前沿扩展与深水区 | 专家判断与负结果 | 负结果、失败边界与研究议程 | `negative-results-and-failure-boundaries` | 1550 | 3 | 0 | 0 | 1 | 0 |
| 76 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿地图：十个正在变化的问题 | `frontier-map` | 1630 | 6 | 0 | 0 | 1 | 0 |
| 77 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：Scaling 的下一阶段——数据墙、合成数据与训练日程 | `frontier-scaling-data-and-synthetic` | 1617 | 4 | 0 | 0 | 0 | 0 |
| 78 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：RL Scaling、异步/解耦 RL 与长时程训练 | `frontier-rl-scaling-async-and-long-horizon` | 1545 | 5 | 0 | 0 | 0 | 0 |
| 79 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：推理时扩展、长思维链与预算最优 | `frontier-test-time-compute-and-budget-optimal` | 1512 | 4 | 0 | 0 | 0 | 0 |
| 80 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：评测元科学——抗污染、统计不确定性与裁判审计 | `frontier-evaluation-metascience` | 1527 | 4 | 0 | 0 | 0 | 0 |
| 81 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿五：机制可解释性规模化——SAE、电路、因果干预与安全审计 | `frontier-mechanistic-interpretability-at-scale` | 1619 | 3 | 0 | 0 | 0 | 0 |
| 82 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿六：可扩展监督与 AI Control | `frontier-oversight-and-ai-control` | 1597 | 4 | 0 | 0 | 0 | 0 |
| 83 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿七：自动研究（AI Scientist）与研究代理的验证 | `frontier-automated-research-and-verification` | 1511 | 4 | 0 | 0 | 0 | 0 |
| 84 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿八：后训练算法家族与权重空间研究 | `frontier-posttraining-merging-and-continual` | 1586 | 4 | 0 | 0 | 0 | 0 |
| 85 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿九与十：数据归因与新架构生成范式 | `frontier-data-attribution-and-architecture` | 1586 | 6 | 0 | 0 | 0 | 0 |
| 86 | 面试与综合挑战 | 面试体系 | 大模型算法研究员面试地图与评分逻辑 | `interview-map` | 1564 | 3 | 0 | 0 | 2 | 0 |
| 87 | 面试与综合挑战 | 面试体系 | 基础与推导题：Scaling、DPO、Adam 与 pass@k | `interview-foundations-and-derivations` | 1540 | 4 | 0 | 0 | 0 | 1 |
| 88 | 面试与综合挑战 | 面试体系 | 原理与场景题：从 reward 上涨到污染审计 | `interview-principles-and-scenarios` | 1578 | 4 | 1 | 1 | 1 | 0 |
| 89 | 面试与综合挑战 | 面试体系 | 系统设计与追问：实验平台、评估体系与研究品味 | `interview-system-design-and-followups` | 1545 | 4 | 0 | 0 | 1 | 0 |
| 90 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战：从排名翻转到评估审计 | `capstone-challenges` | 1531 | 4 | 0 | 0 | 1 | 0 |
| 91 | 面试与综合挑战 | 综合挑战与成长 | 能力阶梯、作品集与职业成长 | `career-growth` | 1590 | 3 | 0 | 0 | 1 | 0 |
| 92 | 面试与综合挑战 | 综合挑战与成长 | 研究写作、审稿回复与跨团队沟通 | `research-writing-and-communication` | 1553 | 3 | 0 | 0 | 1 | 0 |

## 57 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RSR-C01 | 线性代数、谱分析与高维几何 | 数学与理论工具 | 3 | `linear-algebra-and-high-dimensional-geometry` `probability-concentration-and-statistics` `learning-theory-generalization-and-overparameterization` |
| RSR-C02 | 概率论、集中不等式与统计推断 | 数学与理论工具 | 5 | `linear-algebra-and-high-dimensional-geometry` `probability-concentration-and-statistics` `learning-theory-generalization-and-overparameterization` |
| RSR-C03 | 信息论：熵、KL 与互信息 | 数学与理论工具 | 6 | `information-theory-kl-and-mutual-information` `pretraining-objective-and-batch` `rlhf-objectives-online-preference-and-kl` |
| RSR-C04 | 优化理论、SGD/Adam 与收敛分析 | 数学与理论工具 | 5 | `optimization-sgd-adam-and-convergence` `scaling-laws-and-compute-optimal` `training-stability-optimizers-and-numerics` |
| RSR-C05 | 学习理论、泛化与过参数化 | 数学与理论工具 | 6 | `linear-algebra-and-high-dimensional-geometry` `probability-concentration-and-statistics` `learning-theory-generalization-and-overparameterization` |
| RSR-C06 | 因果推断、分布偏移与 OOD 识别 | 数学与理论工具 | 16 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| RSR-C07 | Transformer 组件、注意力与位置编码 | 模型架构与预训练科学 | 2 | `transformer-tokenizer-and-language-modeling` `attention-rotary-and-long-context` |
| RSR-C08 | 表达能力、长度泛化与 Transformer 理论 | 模型架构与预训练科学 | 8 | `architecture-expressivity-and-length-generalization` `moe-sparse-and-efficient-architectures` `long-context-midtraining-and-continued-pretraining` |
| RSR-C09 | MoE、高效序列建模与架构家族 | 模型架构与预训练科学 | 4 | `architecture-expressivity-and-length-generalization` `moe-sparse-and-efficient-architectures` `long-context-midtraining-and-continued-pretraining` |
| RSR-C10 | 扩散、并行解码与生成式架构 | 模型架构与预训练科学 | 3 | `diffusion-parallel-decoding-and-generation` `embodied-and-generative-model-research` `frontier-data-attribution-and-architecture` |
| RSR-C11 | 预训练目标、批次组织与训练配方 | 模型架构与预训练科学 | 4 | `information-theory-kl-and-mutual-information` `pretraining-objective-and-batch` `paper-model-cards-data-cards-and-open-release` |
| RSR-C12 | Scaling Laws、算力最优与数据受限外推 | 模型架构与预训练科学 | 13 | `research-history` `scaling-laws-and-compute-optimal` `extrapolation-limits-and-ranking-reversal` |
| RSR-C13 | 训练稳定性、优化器与数值精度 | 模型架构与预训练科学 | 6 | `optimization-sgd-adam-and-convergence` `training-compute-memory-and-parallelism` `scaling-laws-and-compute-optimal` |
| RSR-C14 | 长上下文、Mid-training 与持续预训练 | 模型架构与预训练科学 | 5 | `architecture-expressivity-and-length-generalization` `attention-rotary-and-long-context` `moe-sparse-and-efficient-architectures` |
| RSR-C15 | 数据配比、质量、去重与数据选择 | 模型架构与预训练科学 | 5 | `data-mixture-quality-and-dedup` `data-attribution-and-influence-functions` `contamination-leakage-and-dynamic-evaluation` |
| RSR-C16 | 合成数据、自训练与数据循环 | 模型架构与预训练科学 | 9 | `synthetic-data-self-training-and-loops` `contamination-leakage-and-dynamic-evaluation` `pre-registration-experiment-ledgers-and-decision-records` |
| RSR-C17 | 分词、词表与表示学习 | 模型架构与预训练科学 | 3 | `transformer-tokenizer-and-language-modeling` `tokenization-vocab-and-representation` `probing-attribution-and-representation-analysis` |
| RSR-C18 | 监督微调、指令数据与能力适配 | 后训练与对齐算法 | 3 | `sft-instruction-data-and-capability-adaptation` `posttraining-evaluation-and-capability-regression` `frontier-posttraining-merging-and-continual` |
| RSR-C19 | 奖励建模、偏好优化与 DPO 理论 | 后训练与对齐算法 | 3 | `reward-modeling-preference-and-dpo-theory` `frontier-posttraining-merging-and-continual` `interview-foundations-and-derivations` |
| RSR-C20 | RLHF/RLAIF 目标、在线偏好与 KL 控制 | 后训练与对齐算法 | 6 | `information-theory-kl-and-mutual-information` `rlhf-objectives-online-preference-and-kl` `policy-gradient-gae-and-trust-region` |
| RSR-C21 | 可扩展监督、对齐失效与行为控制 | 后训练与对齐算法 | 6 | `scalable-oversight-and-alignment-failures` `interpretability-for-safety-audit-and-monitoring` `safety-evaluation-red-teaming-and-evaluation-awareness` |
| RSR-C22 | 后训练评估、能力回退与数据混合 | 后训练与对齐算法 | 10 | `measurement-inference-and-experiment-basics` `sft-instruction-data-and-capability-adaptation` `posttraining-evaluation-and-capability-regression` |
| RSR-C23 | 思维链、过程/结果监督与验证器 | 推理、RL 与测试时计算 | 3 | `architecture-expressivity-and-length-generalization` `chain-of-thought-supervision-and-verifiers` `frontier-test-time-compute-and-budget-optimal` |
| RSR-C24 | RL 基础、策略梯度与方差/稳定性理论 | 推理、RL 与测试时计算 | 5 | `information-theory-kl-and-mutual-information` `rlhf-objectives-online-preference-and-kl` `policy-gradient-gae-and-trust-region` |
| RSR-C25 | RLVR、可验证奖励与策略优化算法族 | 推理、RL 与测试时计算 | 5 | `research-history` `rlvr-verifiable-rewards-and-algorithm-family` `frontier-map` |
| RSR-C26 | 信用分配、探索与长程/多轮 RL | 推理、RL 与测试时计算 | 5 | `information-theory-kl-and-mutual-information` `rlhf-objectives-online-preference-and-kl` `policy-gradient-gae-and-trust-region` |
| RSR-C27 | 采样、搜索、测试时扩展与成本最优 | 推理、RL 与测试时计算 | 14 | `research-history` `scaling-laws-and-compute-optimal` `extrapolation-limits-and-ranking-reversal` |
| RSR-C28 | 工具使用、程序执行与推理增强 | 推理、RL 与测试时计算 | 3 | `tool-use-program-execution-and-reasoning` `ai-for-science-and-cross-domain-discovery` `agent-capability-tool-use-and-long-horizon-research` |
| RSR-C29 | 经典 RL、离线 RL 与多智能体学习 | 推理、RL 与测试时计算 | 1 | `offline-rl-and-multiagent-learning` |
| RSR-C30 | 探针、归因与表示分析 | 可解释性与模型机制 | 5 | `architecture-expressivity-and-length-generalization` `tokenization-vocab-and-representation` `probing-attribution-and-representation-analysis` |
| RSR-C31 | 机制可解释性：电路、特征与因果干预 | 可解释性与模型机制 | 18 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| RSR-C32 | 训练动力学、相变与能力形成机制 | 可解释性与模型机制 | 5 | `optimization-sgd-adam-and-convergence` `learning-theory-generalization-and-overparameterization` `scaling-laws-and-compute-optimal` |
| RSR-C33 | 可解释性在安全审计与模型监控中的应用 | 可解释性与模型机制 | 8 | `scalable-oversight-and-alignment-failures` `mechanistic-interpretability-circuits-and-sae` `causal-interventions-and-mechanism-evidence` |
| RSR-C34 | 评估构念、效度与基准设计 | 评估与测量科学 | 10 | `posttraining-evaluation-and-capability-regression` `evaluation-construct-validity-and-benchmark-design` `capability-measurement-emergence-and-lifecycle` |
| RSR-C35 | 能力测量、涌现争议与基准生命周期 | 评估与测量科学 | 15 | `research-history` `scaling-laws-and-compute-optimal` `extrapolation-limits-and-ranking-reversal` |
| RSR-C36 | 评估统计、效应量、功效与多重比较 | 评估与测量科学 | 16 | `research-first-principles` `probability-concentration-and-statistics` `learning-theory-generalization-and-overparameterization` |
| RSR-C37 | LLM 裁判、人评与测量一致性 | 评估与测量科学 | 2 | `llm-judges-human-eval-and-agreement` `frontier-evaluation-metascience` |
| RSR-C38 | 污染、数据泄漏与抗污染评估 | 评估与测量科学 | 14 | `data-mixture-quality-and-dedup` `synthetic-data-self-training-and-loops` `data-attribution-and-influence-functions` |
| RSR-C39 | Agent、长上下文与多模态评估 | 评估与测量科学 | 1 | `agent-long-context-and-multimodal-evaluation` |
| RSR-C40 | 安全隐患、红队与评估感知 | 评估与测量科学 | 4 | `scalable-oversight-and-alignment-failures` `safety-evaluation-red-teaming-and-evaluation-awareness` `research-safety-ai-control-and-frontier-risk` |
| RSR-C41 | 评估工程、版本化与可复现评测 | 评估与测量科学 | 20 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| RSR-C42 | 从现象到可证伪假设与研究问题 | 研究设计与实验科学 | 17 | `what-is-llm-researcher` `a-day-in-research` `research-history` |
| RSR-C43 | 对照、消融、因子设计与混杂控制 | 研究设计与实验科学 | 20 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| RSR-C44 | 统计推断、功效、多重比较与稳健性 | 研究设计与实验科学 | 15 | `research-first-principles` `causality-shift-and-ood` `measurement-inference-and-experiment-basics` |
| RSR-C45 | 小规模实验、规模化外推与涌现判据 | 研究设计与实验科学 | 19 | `research-history` `research-first-principles` `measurement-inference-and-experiment-basics` |
| RSR-C46 | 可复现性、实验台账与复现审计 | 研究设计与实验科学 | 16 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| RSR-C47 | 文献综述、证据分级与研究议程 | 研究设计与实验科学 | 20 | `what-is-llm-researcher` `a-day-in-research` `research-history` |
| RSR-C48 | 论文、模型卡、数据卡与开源发布 | 研究设计与实验科学 | 12 | `what-is-llm-researcher` `how-to-read-this-book` `pretraining-objective-and-batch` |
| RSR-C49 | 科研伦理、许可、双重用途与科研诚信 | 研究设计与实验科学 | 9 | `synthetic-data-self-training-and-loops` `contamination-leakage-and-dynamic-evaluation` `pre-registration-experiment-ledgers-and-decision-records` |
| RSR-C50 | 自动研究系统：假设生成与实验闭环 | 研究自动化与科学发现 | 19 | `what-is-llm-researcher` `a-day-in-research` `research-history` |
| RSR-C52 | AI for Science 与跨领域发现 | 研究自动化与科学发现 | 10 | `tool-use-program-execution-and-reasoning` `research-taste-agenda-setting-and-portfolio` `automated-research-systems-and-experiment-loops` |
| RSR-C51 | 研究代理的验证、监督与责任 | 研究自动化与科学发现 | 17 | `synthetic-data-self-training-and-loops` `scalable-oversight-and-alignment-failures` `contamination-leakage-and-dynamic-evaluation` |
| RSR-C53 | 多模态与统一表示建模研究 | 前沿扩展与协同设计 | 2 | `multimodal-and-unified-representation-research` `embodied-and-generative-model-research` |
| RSR-C54 | Agent 能力、工具使用与长时程研究 | 前沿扩展与协同设计 | 3 | `tool-use-program-execution-and-reasoning` `ai-for-science-and-cross-domain-discovery` `agent-capability-tool-use-and-long-horizon-research` |
| RSR-C55 | 具身智能与生成模型扩展 | 前沿扩展与协同设计 | 3 | `diffusion-parallel-decoding-and-generation` `multimodal-and-unified-representation-research` `embodied-and-generative-model-research` |
| RSR-C56 | 算法—系统协同设计与计算约束 | 前沿扩展与协同设计 | 7 | `training-compute-memory-and-parallelism` `training-stability-optimizers-and-numerics` `test-time-scaling-search-and-compute-optimal` |
| RSR-C57 | 研究安全、AI 控制与前沿风险 | 前沿扩展与协同设计 | 6 | `scalable-oversight-and-alignment-failures` `interpretability-for-safety-audit-and-monitoring` `safety-evaluation-red-teaming-and-evaluation-awareness` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | Scaling 的下一阶段：数据墙、合成数据与训练日程 | mainstream | 16 | `research-history` `scaling-laws-and-compute-optimal` `extrapolation-limits-and-ranking-reversal` |
| F2 | RL Scaling、异步/解耦 RL 与长时程训练 | mainstream | 11 | `information-theory-kl-and-mutual-information` `training-compute-memory-and-parallelism` `rlhf-objectives-online-preference-and-kl` |
| F3 | 推理时扩展、长思维链与预算最优 | mainstream | 6 | `architecture-expressivity-and-length-generalization` `chain-of-thought-supervision-and-verifiers` `test-time-scaling-search-and-compute-optimal` |
| F4 | 评测元科学：抗污染、统计不确定性与裁判审计 | mainstream | 15 | `measurement-inference-and-experiment-basics` `posttraining-evaluation-and-capability-regression` `evaluation-construct-validity-and-benchmark-design` |
| F5 | 机制可解释性规模化：SAE、电路、因果干预与安全审计 | pilot | 7 | `architecture-expressivity-and-length-generalization` `probing-attribution-and-representation-analysis` `mechanistic-interpretability-circuits-and-sae` |
| F6 | 可扩展监督与 AI Control：CoT 监控、控制安全案例与反欺骗 | pilot | 6 | `scalable-oversight-and-alignment-failures` `interpretability-for-safety-audit-and-monitoring` `safety-evaluation-red-teaming-and-evaluation-awareness` |
| F7 | 自动研究（AI Scientist）与研究代理的验证 | pilot | 21 | `what-is-llm-researcher` `how-to-read-this-book` `synthetic-data-self-training-and-loops` |
| F8 | 后训练算法家族与权重空间研究：模型合并、蒸馏与持续学习 | pilot | 5 | `sft-instruction-data-and-capability-adaptation` `reward-modeling-preference-and-dpo-theory` `posttraining-evaluation-and-capability-regression` |
| F9 | 数据归因与影响函数：从相关到可干预的数据科学 | watch | 17 | `a-day-in-research` `research-first-principles` `how-to-read-this-book` |
| F10 | 新架构与生成范式：线性/稀疏注意力、扩散语言模型与并行解码 | watch | 8 | `training-compute-memory-and-parallelism` `architecture-expressivity-and-length-generalization` `moe-sparse-and-efficient-architectures` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role researcher --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-researcher.json`。
