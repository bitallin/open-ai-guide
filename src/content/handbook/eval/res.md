---
uid: ev.res
kind: branch
title: 科学研究方法与实验理论
description: 从可证伪问题、对照实验与消融，到统计推断、可复现性、论文/模型卡/数据卡、文献证据分级、规模外推与研究伦理，建立让结论可复现、可累积、可安全使用的方法论。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

大模型研究有一个特殊困难：**实验便宜到可以做很多次，但结论贵到需要很多年才能验证**。一次 A/B 分数提升可以是真实机制，也可以是提示模板差异、随机种子、数据污染、裁判偏好、调参次数不对等或挑选最好运行的结果。如果没有方法约束，研究就会退化为「不断产生看起来新但不可累积的结果」。本方向回答：如何把探索变成**可证伪、可对照、可复现、可外推、可审计**的科学知识？

具体来说，本方向处理五组方法论问题：

1. **问什么、怎么反驳自己**：如何从现象收敛为有边界、可观测、可检验的问题？如何区分探索性发现与验证性假设？如何写出竞争解释与可证伪预测，并在看到结果之前固定主指标与分析计划？
2. **怎么比、比得公平吗**：自变量、因变量与协变量是什么？如何选择强基线与同预算对照？如何设计消融与因子实验？模型规模、数据量、训练步数、算力、提示模板、解码参数、评测脚本与调参预算都是混杂——如何匹配预算或报告预算曲线？
3. **数据说了什么、会不会是噪声**：如何报告点估计、标准误与置信区间？何时使用 bootstrap、置换检验、McNemar、t 检验或 Wilcoxon？如何区分统计显著、实际重要与外部效度？多重比较、选择偏差、发表偏倚与等效性检验如何处理？
4. **结果能被别人重现吗**：随机种子、硬件/驱动/精度、配置版本、数据快照、环境依赖与实验追踪如何记录？可复现性危机有哪些证据，ML 研究中的「数据泄漏」为何会系统性夸大结果？如何做产物打包、报告清单与 artifact 评审？
5. **结论能走多远、该不该做、如何传播**：小规模缩放律与代理指标能否外推？不连续指标如何制造「涌现」假象？论文/模型卡/数据卡如何披露用途、分群性能、偏差、许可、成本与局限？系统综述与证据分级如何综合文献？人类受试者、数据许可、双重用途、署名与审稿的伦理边界在哪里？

本方向只讲**科研方法与证据理论**：统计工具本身的数学（bootstrap 推导、检验的分布理论）在 [模型评估与统计推断](topic:fnd.ml.statistics)，因果识别在 [因果推断与因果机器学习](topic:fnd.ml.causal)，缩放律的技术内容在 [Scaling Laws](topic:core.pretrain.scaling)，测量指标与基准设计在 [模型与 Agent 评估](branch:ev.eval)，安全风险与对齐理论在 [AI 安全、对齐与可解释性](branch:ev.safe)。本方向关心的是「这些工具在真实研究中何时成立、如何设计、如何报告、如何被误用」。

## 知识树：十个主题的分工与依赖

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [研究问题、假设与可证伪性](topic:ev.res.method) | 如何从现象得到可检验的问题与假设？ | 从现象到可回答的问题、假设/竞争解释与可证伪预测、可证伪性与预注册、常见方法谬误与迭代研究管理。只讲问题构造，不展开统计工具 |
| [对照实验、消融与混杂](topic:ev.res.experiment) | 怎样设计公平比较并排除混杂？ | 自变量/因变量与对照设计、混杂变量与计算预算匹配、消融/因子设计与归因、基线公平性/提示敏感性与内外效度 |
| [统计推断与效应量](topic:ev.res.stats) | 如何从数据估计效应并控制误判？ | 估计/标准误/置信区间、假设检验/p 值与常见检验、效应量/功效与样本量、多重比较/选择偏差与等效性检验 |
| [可复现性与实验管理](topic:ev.res.repro) | 如何让他人依据公开信息重做实验？ | 随机性/种子与确定性、配置/版本控制与数据快照、实验追踪/运行台账与超参搜索、可复现性危机/产物打包与制度改进 |
| [论文、模型卡、数据卡与开源](topic:ev.res.artifact) | 研究产出应披露什么、如何开放？ | 论文结构与可审计报告、模型卡（用途/性能/偏差/局限）、数据卡与数据集文档、开源许可/发布策略与供应链 |
| [文献阅读、综述与证据分级](topic:ev.res.literature) | 如何检索、评估并综合已有证据？ | 系统综述检索与纳排/PRISMA、批判性阅读与 GRADE 证据分级、元分析与异质性、三遍阅读法/笔记与 LLM 辅助综述 |
| [小规模实验与规模化外推](topic:ev.res.scaling) | 小模型实验的结论能推到大规模吗？ | 缩放律/幂律拟合与外推、计算最优与数据受限训练、涌现能力争议与指标伪影、代理指标/排名稳定性与外推误差 |
| [研究伦理、许可与审稿](topic:ev.res.ethics) | 研究对人与社会负有什么责任？ | 人类受试者/IRB 与知情同意、数据许可/版权与数据集来源、双重用途/安全审查与发布风险、署名/利益冲突与同行评审伦理 |
| [AI 驱动的科研自动化与自动发现](topic:ev.res.automation) | AI Agent 能否端到端做科研？如何验证其产出？ | 研究代理基准（MLE-bench/RE-Bench/ScienceAgentBench/AstaBench）、端到端发现系统（AI Scientist/Co-Scientist/Virtual Lab）、假设与新颖性评估、验证与复现、人类监督与披露 |
| [元科学、泄漏与科研诚信](topic:ev.res.integrity) | 科学产出为何失真？如何维护证据完整性？ | 数据泄漏与基准污染、可疑研究实践/发表偏倚、论文工厂/引用幻觉与撤稿、同行评审危机与 LLM 辅助审稿 |

**先修与依赖**：`method` 依赖 [模型评估与统计推断](topic:fnd.ml.statistics)；`experiment` 依赖 `method` 与 `fnd.ml.statistics`；`stats` 依赖 `fnd.ml.statistics`；`repro` 依赖 `experiment`（以及工程基础 [Python、软件工程与实验工具](topic:fnd.eng.python)）；`artifact` 依赖 `method` 与 `repro`；`literature` 依赖 `method`；`scaling` 依赖 `experiment` 与 [Scaling Laws](topic:core.pretrain.scaling)；`ethics` 依赖 `method` 与 `literature`。`automation` 依赖 `method`、`experiment` 与 `repro`；`integrity` 依赖 `method` 与 `literature`。现有 10 个主题全部有明确依赖，研究伦理、自动化与诚信构成「设计—执行—报告—综合—外推—责任」的闭环。

**边界**：`fnd.ml.statistics` 讲交叉验证、bootstrap、假设检验与校准的数学；本方向讲在 LLM/ML 研究中如何选择、报告并避免误用。`fnd.ml.causal` 讲潜在结果、do-演算与因果发现；本方向只讨论「对照与混杂」的实验设计判据。`core.pretrain.eval` 讲预训练评估的具体指标与缩放实验；`core.pretrain.scaling` 讲缩放律与计算最优的技术内容；本方向讲缩放外推的可信度、指标伪影与排名稳定性。`ev.eval.stats` 讲评测统计（配对题集、解码随机性、排行榜）；本方向讲研究统计（效应量、功效、等效性、多重比较与多宇宙分析）。`ev.safe.privacy` 讲技术隐私保护；`ev.safe.governance` 讲法规体系；本方向 `ethics` 讲研究活动的伦理审查与许可。

## 在技术演进主线中的位置

完整演进见 [科研方法演进主线](story:ev.res)。可以把这条主线概括为四波：

**第一波：实验设计与统计推断的经典基础（20 世纪–2010s）。** 随机化对照、混杂控制与可证伪性奠定了实验科学的方法论；Neyman–Pearson 假设检验、bootstrap（[Efron](source:efron-1979)，Annals of Statistics 1979）、效应量与功效（[Lakens](source:lakens-2013)，Frontiers in Psychology 2013）提供了不确定性的语言；ASA 关于 p 值的声明（[ASA Statement](source:asa-pvalue-2016)，2016）警告机械使用 0.05 阈值。机器学习研究的统计基础则在 Dror 等（[Dror et al.](source:dror-2018)，ACL 2018）与 Koehn（[Koehn](source:koehn-2004)，EMNLP 2004）的显著性检验工作中进入 NLP 社区。

**第二波：可复现性危机与报告规范（2016–2020）。** Nature 对 1,500 名科学家的调查（[Nature Reproducibility Survey](source:nature-repro-2016)，2016）显示复现失败普遍存在；机器学习可复现性清单（[ML Reproducibility Checklist](source:ml-repro-checklist)，NeurIPS 2020）要求记录数据、代码、超参与实验设置；PRISMA 2020（[PRISMA](source:prisma-2020)，BMJ 2021）与 Cochrane 手册（[Cochrane Handbook](source:cochrane-handbook)）规范系统综述；GRADE（[GRADE](source:grade-2008)，2008）给出证据质量分级；Model Cards（[Model Cards](source:modelcards-2018)，FAT* 2019）与 Datasheets for Datasets（[Datasheets](source:datasheets-2018)，CACM 2021）把用途、数据构成、偏差与许可写入文档。研究伦理方面，共同规则（[Common Rule](source:commonrule-2018)）、APA 伦理原则（[APA Ethics](source:apa-ethics)）与 NeurIPS 伦理指南（[NeurIPS Ethics](source:neurips-ethics)）确立了人类受试者、数据许可与双重用途审查的基线。

**第三波：深度学习实验管理与复现工具（2021–2024）。** PyTorch 随机性文档（[PyTorch Randomness](source:pytorch-randomness)）说明 GPU 原子操作、cuDNN、TF32 与多卡调度造成的非确定性；W&B 文档（[W&B Documentation](source:wandb-docs)）把配置、指标、资源与产物追踪组织为 run；The Turing Way（[The Turing Way](source:turing-way)）与 Open Science 预注册（[COS Preregistration](source:cos-prereg)）推广可复现与预注册实践；NeurIPS 论文清单（[NeurIPS Paper Checklist](source:neurips-paper-checklist)）与 artifact 评审把报告与产物纳入同行评审；开放许可（[Creative Commons](source:cc-licenses)、[Choose a License](source:choosealicense)）帮助研究者声明代码、数据与权重的使用边界。

**第四波：LLM 研究的方法论反思（2023–2026）。** Scaling Laws（[Kaplan](source:kaplan-2020)、[Chinchilla](source:chinchilla-2022)、[Data-Constrained](source:data-constrained-2023)）让「小规模实验外推」成为核心方法，也带来拟合区间、数据受限与下游能力外推的问题；「涌现是海市蜃楼」（[Mirage](source:mirage-2023)，NeurIPS 2023）指出不连续指标会制造伪影，而 [Emergent Abilities](source:emergent-2022) 的原始主张也在指标与任务选择上被重新审视。LLM 评测的统计不确定性开始被系统讨论（[Adding Error Bars](source:errorbars-2024)，预印本）；数据泄漏被证明是 ML 跨学科研究中大量「高准确率」的来源（Kapoor & Narayanan, Patterns 2023）；REFORMS 清单（2024）与 CORE-Bench 等计算复现基准把「可复现」从口号变成可测量对象；AI Scientist、MLE-bench、RE-Bench、PaperBench 等把研究流程本身自动化并基准化，引发引用幻觉、新颖性、验证与科研诚信的新问题。与此同时，EU AI Act（[EU AI Act](source:eu-ai-act-2024)，2024）与 NIST 生成式 AI Profile（[NIST AI 600-1](source:nist-genai-600-1-2024)，2024）把训练数据版权、记录与风险评估引入研究发布的合规边界。

这条主线的核心张力是**迭代速度 vs 证据强度、开放共享 vs 滥用风险、统计显著 vs 实际重要**。方法论的进步不是增加更多检查表，而是让每一项声明都能对应到可证伪的假设、可复算的估计、可追溯的来源与可审计的决策。

## 先修、关联与岗位路线

**硬先修**：本方向全部主题以 [模型评估与统计推断](topic:fnd.ml.statistics) 为统计基础（抽样、bootstrap、检验、多重比较与校准）；`experiment` 还需 `method`；`repro` 需要 `experiment` 与 [Python、软件工程与实验工具](topic:fnd.eng.python)；`scaling` 需要 `experiment` 与 [Scaling Laws](topic:core.pretrain.scaling)；`ethics` 需要 `method` 与 `literature`；`automation` 需要 `method`、`experiment` 与 `repro`；`integrity` 需要 `method` 与 `literature`。阅读 `literature` 前应了解 [经典 NLP 任务与评估](topic:fnd.nlp.tasks) 的指标概念。

**跨域关联**：`ev.res.method` 与 [评估理论、指标与基准设计](topic:ev.eval.theory) 共享可证伪与操作化思想；`ev.res.experiment` 与 [对照实验、消融与混杂](topic:ev.res.experiment) 直接服务 `ev.eval.*` 的基准比较；`ev.res.stats` 与 [统计显著性与不确定性](topic:ev.eval.stats) 的区别是前者面向研究设计（效应量、功效、等效性），后者面向评测抽样（题目、解码与排行榜）；`ev.res.repro` 与 [评测可复现性](topic:ev.eval.dynamic) 在污染检测与版本管理上互补；`ev.res.artifact` 与 [模型卡、系统卡与透明披露](unit:ev.safe.defense.cards) 在披露对象上不同（研究文档 vs 部署安全文档）；`ev.res.ethics` 与 [数据保护合规与隐私工程](unit:ev.safe.privacy.regulation)、[治理、法规与标准](topic:ev.safe.governance) 在法规与伦理审查上互补；`ev.res.scaling` 的技术推导来自 [Scaling Laws](topic:core.pretrain.scaling)，推理边界来自 [推理边界与忠实性](topic:core.reasoning.limits)；`ev.res.automation` 与 [Agent 评估与多轮任务评估](topic:ev.eval.agent)、[Harness 评估与可观测性](topic:agt.harness.eval) 在工具/环境评测上互补；`ev.res.integrity` 与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)、[安全与红队评估](topic:ev.eval.safety) 共享污染、泄漏与评审可靠性问题。

**岗位路线**：本方向是 [大模型算法研究员](path:researcher) 的主线（研究流程与科学交付；科学产出与伦理；评估计量）；是 [AI 评估与安全工程师](path:eval-safety) 的研究质量与证据进阶（方法、实验、复现、产出、伦理）；也是 [大模型预训练工程师](path:pretraining)、[大模型后训练工程师](path:posttraining) 与 [强化学习工程师](path:rl) 理解实验公平性、复现与缩放外推的方法基础。

## 学习路线与学习成果

**路线 A（研究者系统路线）**：先读 [研究问题、假设与可证伪性](topic:ev.res.method)，学会从现象写出可证伪问题；再读 [对照实验、消融与混杂](topic:ev.res.experiment) 与 [统计推断与效应量](topic:ev.res.stats)，掌握公平比较与不确定性报告；然后读 [可复现性与实验管理](topic:ev.res.repro) 与 [论文、模型卡、数据卡与开源](topic:ev.res.artifact)，把实验做成可审计的产物；接着读 [文献阅读、综述与证据分级](topic:ev.res.literature) 与 [小规模实验与规模化外推](topic:ev.res.scaling)，学会综合证据与判断外推；再读 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation) 与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)，把工具化产出与证据完整性纳入研究流程；最后读 [研究伦理、许可与审稿](topic:ev.res.ethics)，把责任纳入研究设计。

**路线 B（工程与评估视角）**：先读 [研究问题、假设与可证伪性](topic:ev.res.method) 与 [对照实验、消融与混杂](topic:ev.res.experiment)，避免把工程 A/B 当机制证据；再读 [统计推断与效应量](topic:ev.res.stats) 与 [可复现性与实验管理](topic:ev.res.repro)，把发布门禁与实验记录做对；需要对外发布时读 [论文、模型卡、数据卡与开源](topic:ev.res.artifact) 与 [研究伦理、许可与审稿](topic:ev.res.ethics)；需要判断厂商/论文宣称时读 [小规模实验与规模化外推](topic:ev.res.scaling)、[文献阅读、综述与证据分级](topic:ev.res.literature) 与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)；使用研究 Agent 或 LLM 辅助科研时读 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation)。

**路线 C（按问题切入）**：实验涨点但不知是否真实 → [对照实验、消融与混杂](topic:ev.res.experiment) 与 [统计推断与效应量](topic:ev.res.stats)；复现失败 → [可复现性与实验管理](topic:ev.res.repro)；论文里数字对不上 → [论文、模型卡、数据卡与开源](topic:ev.res.artifact) 与 [文献阅读、综述与证据分级](topic:ev.res.literature)；有人说小模型有效 → [小规模实验与规模化外推](topic:ev.res.scaling)；要发布模型/数据 → [研究伦理、许可与审稿](topic:ev.res.ethics) 与 [论文、模型卡、数据卡与开源](topic:ev.res.artifact)；想用 Agent 自动做实验/写论文 → [AI 驱动的科研自动化与自动发现](topic:ev.res.automation) 与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)。

完成本方向后，应具备五类可观察能力：① 能把一个模糊现象写成带边界与竞争假设的检验计划；② 能设计等预算强基线对照、消融/因子实验并列出混杂控制；③ 能计算或报告点估计、区间、效应量、功效与多重比较校正，并解释统计显著 vs 实际重要；④ 能设计可复现包（种子、配置、数据快照、环境、追踪）与论文/模型卡/数据卡；⑤ 能评估缩放外推与证据等级，识别泄漏、外推越界、双重用途与伦理风险。

## 研究前沿与开放问题

当前（2024–2026）的方法论前沿集中在以下争议与开放问题：

1. **可复现性与数据泄漏**：大规模调查显示计算复现失败普遍；ML 跨学科研究中的数据泄漏（如特征选择前分割、同一实体跨划分、时间泄漏）能系统性夸大准确率。CORE-Bench 等计算复现基准与 REFORMS 清单刚起步，如何自动检测泄漏、如何与快速迭代的 LLM 研究兼容，仍无定论。
2. **缩放外推的可信度**：幂律拟合对拟合区间、架构、优化器与数据分布敏感；数据受限下的重复训练、推理时缩放与 RL 缩放使「最优配比」不断变化；涌现能力争议（不连续指标造成伪影）说明外推不仅要拟合损失，还要选择正确指标与任务。
3. **预注册与多宇宙分析**：LLM 研究迭代快、假设变化多，传统预注册难以适配；多宇宙分析、规格曲线与实验登记（experiment registry）提供了折中，但如何在不扼杀探索的情况下控制选择性报告，仍是制度设计问题。
4. **AI 驱动的科研自动化**：MLAgentBench、RE-Bench、MLE-bench、AI Scientist、PaperBench 等把假设生成、实验执行、写作与评审纳入代理任务；自动生成论文的引用幻觉、数据编造、新颖性评估与同行评审负担引发科研诚信新问题。如何验证自动化产物、如何调整激励与署名规则，尚无成熟方案。
5. **统计推断的适配**：LLM 评估的样本单元（题目、运行、token）、非正态指标、配对结构、选择偏差与解码随机性使经典检验假设常被违反；分层模型、配对 bootstrap 与贝叶斯区间是方向，但社区报告规范尚未统一。
6. **研究产出的透明度与合规**：Model Cards、Datasheets、NeurIPS 清单与 EU AI Act 的版权/数据治理要求推动数据溯源与来源记录；但「文档是否改变下游决策」缺乏证据，披露敏感细节与安全之间需要分级。
7. **证据分级与综合**：LLM 研究大量依赖预印本、不同模型/数据/裁判不可比，系统综述与元分析在「苹果橘子」问题上更困难；如何为 AI 证据建立可操作的分级与综合标准（技术报告 vs 预印本 vs 同行评议）仍在探索。
8. **科研伦理与双重用途**：能力提升（生物、网络、化学）的双重用途评估、社区同意、数据许可、作者署名与 AI 辅助写作披露、审稿利益冲突，在生成式 AI 时代需要可操作判据而非原则宣言。

上述问题没有统一答案；正文按证据类型条件化呈现，不把单篇预印本、厂商报告或单次调查写成普遍规律。

## 检查方式与阅读顺序

**推荐顺序**：先读 [研究问题、假设与可证伪性](topic:ev.res.method)，再读 [对照实验、消融与混杂](topic:ev.res.experiment) 与 [统计推断与效应量](topic:ev.res.stats)；随后读 [可复现性与实验管理](topic:ev.res.repro) 与 [论文、模型卡、数据卡与开源](topic:ev.res.artifact)；再读 [文献阅读、综述与证据分级](topic:ev.res.literature) 与 [小规模实验与规模化外推](topic:ev.res.scaling)；再读 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation) 与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)；最后读 [研究伦理、许可与审稿](topic:ev.res.ethics)。

**自检方式**：① 给一个论文结论（如「新方法在 7B 模型上提升 3.2 分」），写出至少五个混杂与五项必须报告信息；② 独立复算一个手算示例（如功效/样本量、配对检验、效应量与区间、bootstrap 标准误、缩放拟合与外推误差）；③ 指出该结论至少三个失效条件与外推边界；④ 给出一份可复现包的文件清单与一份模型卡/数据卡的关键字段；⑤ 区分成熟共识、经验规律、预印本主张与标准要求，并说明各自能支撑的决策。完成本方向后，尝试把一个已有研究改写为可证伪、带竞争假设、预注册、等预算与可复现包的完整研究计划。
