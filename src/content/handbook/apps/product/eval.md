---
uid: app.product.eval
kind: topic
title: 应用评估与质量门禁
description: 把应用质量目标转成可重复的分层评测集、校准过的规则与 LLM 裁判、带误差条的 CI 门禁和在线实验闭环，避免凭感觉式迭代与把抽样噪声当回归。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

当模型、提示、检索索引、工具 schema、护栏与路由共同决定一次回答时，“这个版本比上一版好吗”不再是一个直觉问题，而是一组需要**可重复测量与可审计决策**的问题：评测集抽得对不对、每条样本的期望行为写清没有、裁判的尺子准不准、几个百分点的差异是抽样噪声还是真回归、离线分数能否推断真实用户价值、发布后如何在小流量中止损并把失败带回下一轮。应用评估模块把模型调用的概率性输出纳入工程纪律：**质量要有数据来源、判定方法、统计不确定性与回滚路径**。

本模块围绕四组张力组织：

- **分布与覆盖**：真实流量包含口语、错别字、混合语言、多轮上下文、长尾与高风险场景；内部编写的“规范问题”容易漏掉这些，历史失败与对抗样例又偏向已有问题。评测集需要分层抽样、版本化与污染审计。
- **测量与校准**：确定性规则便宜可复现，但只测表层；LLM 裁判能看语义、可扩展，却有位置、冗长、自我偏好与领域漂移；人工是金标但贵且有标注者差异。需要三级分工、rubric、交换与抽检。
- **决策与噪声**：评测集只有数百到数千条，抽样误差可达数个百分点；阈值拍得过严会制造假回归，过宽会放过真退化，反复查看与多重检查还会放大假阳性。门禁需要配对回放、误差条、非劣效检验与触发矩阵。
- **价值与博弈**：离线分数不一定对齐任务完成、成本与延迟；在线反馈有偏，单一指标会被优化出“好看但没用”的版本。在线实验与联合约束把真实价值与护栏放在同一张决策表上。

学完本模块，你应能：

1. 构建分层、版本化、防污染且每条带期望行为与评分细则的评测集，并计算样本量、可检测差异与分层加权指标。
2. 组织规则校验、LLM 裁判与人工抽检的三级评估，校准位置、冗长、自我偏好等偏差，手算一致性与成对胜率。
3. 设计带置信区间与非劣效判定的 CI 门禁：阻断/告警阈值、触发矩阵、成本时长预算、一键回滚与失败报告。
4. 设计金丝雀、A/B 与用户反馈回流，联合约束质量、成本与延迟，识别指标博弈、反馈偏差与离线—在线落差。

## 知识树：四个单元的分工

四个单元按“**数据 → 测量 → 决策 → 价值验证**”递进，边界清晰：前一个单元的输出是后一个单元的前提，后一个单元的失败又回流为前一个单元的输入。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [评测集与任务分布](unit:app.product.eval.dataset) | 抽谁、抽多少、每条样本写什么、如何防污染与过时？ | 分层采样、样本量与功效、字段 schema、污染审计、版本化与分布漂移更新；不负责打分与阈值 |
| 2 | [LLM 裁判、规则校验与人工抽检](unit:app.product.eval.judges) | 谁来判、怎么判、如何证明尺子准？ | 规则/裁判/人工职责、rubric、位置与自我偏好、κ/胜率/Elo、多裁判与抽检；不负责发布阈值 |
| 3 | [CI 门禁与发布流程](unit:app.product.eval.gates) | 测出的差异如何变成通过、阻断、告警与回滚？ | 硬底线/阻断/告警、配对回放、非劣效与多重比较、触发矩阵、成本时长、回滚指针；不负责线上实验 |
| 4 | [在线实验与用户反馈闭环](unit:app.product.eval.online) | 真实用户是否受益，失败如何回流？ | 金丝雀、A/B 样本量与顺序查看、在线指标与联合约束、反馈偏差、Arena 式偏好与回流通道；不重复离线门禁 |

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="eval-map-title eval-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="eval-map-title">应用评估与质量门禁的四个单元</title>
<desc id="eval-map-desc">四个单元从左到右依次为评测集与任务分布、规则与 LLM 裁判及人工抽检、CI 门禁与发布流程、在线实验与用户反馈闭环；底部回流箭头把线上失败带回评测集。</desc>
<defs><marker id="eval-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="34" width="166" height="80" rx="9" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="20" y="60" font-weight="700">1 评测集与任务分布</text>
<text x="20" y="80" font-size="10" fill="#586779">分层采样 · 样本量 · 污染</text>
<text x="20" y="98" font-size="10" fill="#586779">版本化与漂移更新</text>
<rect x="200" y="34" width="166" height="80" rx="9" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.6"/>
<text x="212" y="60" font-weight="700">2 规则 · 裁判 · 人工</text>
<text x="212" y="80" font-size="10" fill="#586779">rubric · 位置/冗长/自偏好</text>
<text x="212" y="98" font-size="10" fill="#586779">κ · 胜率 · 多裁判校准</text>
<rect x="392" y="34" width="166" height="80" rx="9" fill="#fff7ea" stroke="#b57b22" stroke-width="1.6"/>
<text x="404" y="60" font-weight="700">3 CI 门禁与发布</text>
<text x="404" y="80" font-size="10" fill="#586779">配对回放 · 误差条 · 非劣效</text>
<text x="404" y="98" font-size="10" fill="#586779">触发矩阵 · 成本 · 回滚</text>
<rect x="584" y="34" width="166" height="80" rx="9" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.6"/>
<text x="596" y="60" font-weight="700">4 在线实验与反馈</text>
<text x="596" y="80" font-size="10" fill="#586779">金丝雀 · A/B · 联合约束</text>
<text x="596" y="98" font-size="10" fill="#586779">失败回流 · Arena 偏好</text>
<rect x="150" y="160" width="460" height="44" rx="9" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="168" y="180" font-size="11" fill="#152234">离线评测给出证据 → 门禁决定能否发布 → 在线验证真实价值</text>
<text x="168" y="196" font-size="11" fill="#586779">线上失败、投诉与审计抽样 → 脱敏聚类标注 → 回流锁定集与回归集</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#eval-map-arrow)">
<path d="M176 76 H198"/><path d="M368 76 H390"/><path d="M560 76 H582"/>
</g>
<path d="M667 116 V 140 H 91 V 152" stroke="#4a63a8" stroke-width="1.6" fill="none" stroke-dasharray="5 4" marker-end="url(#eval-map-arrow)"/>
<text x="340" y="136" font-size="10" fill="#4a63a8">失败回流：线上问题变成下一轮的离线回归样本</text>
</svg>
<figcaption>图 1：四个单元构成评估闭环：数据定义测量对象，裁判产出判定，门禁做发布决策，在线实验验证价值并把失败回流到评测集。</figcaption>
</figure>

模块的边界在图中清楚可见：本主题讲**评估数据、测量方法、发布门禁与在线验证**；它依赖 [应用架构与路由](topic:app.product.architecture) 提供的版本化配置与可切换流量，依赖 [检索与 RAG 评估](topic:app.rag.eval) 的检索/忠实性指标定义，也依赖 [统计显著性与不确定性](topic:ev.eval.stats) 的统计工具与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 的偏差理论。它不重复讲推理引擎的 KV 缓存、检索算法、Agent 轨迹工具协议或安全攻防细节，而是在它们的接口上建立可审计的质量决策。

## 在技术演进主线中的位置

应用评估的演进主线与 [LLM 应用架构与产品工程](branch:app.product) 同步：早期（2022–2023）应用靠人工抽检与固定 prompt 对比，评估多数是“看几个例子”；随后 [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](source:mtbench-2023)（同行评议，NeurIPS 2023）让模型裁判与多轮偏好比较规模化，同时暴露位置、冗长与自我增强偏差，评估开始从“跑分”变为“校准过的测量”。2024 年后出现三条合流：

- **统计化**：[Adding Error Bars to Evals](source:errorbars-2024)（预印本，2024）把评测分数视为随机变量，强调标准误、置信区间、聚类相关与功效分析；[Chatbot Arena](source:arena-2024)（同行评议，ICML 2024）用大规模成对盲评、Bradley-Terry 模型与置信区间展示在线偏好测量的方法。
- **裁判可信度**：[A Survey on LLM-as-a-Judge](source:llm-judge-survey-2024)（同行评议期刊论文，The Innovation 2026；arXiv 2024）梳理裁判范式与偏差，[Prometheus 2](source:prometheus-2-2024)（同行评议，EMNLP 2024）提供支持自定义 rubric 的开源评估模型，[LLM Evaluators Recognize and Favor Their Own Generations](source:self-preference-2024)（同行评议，NeurIPS 2024）揭示自我识别与自我偏好，[Evaluating LLM-as-a-Judge Beyond Score Alignment](source:psychometric-judge-2026)（同行评议，AACL-IJCNLP 2026）从心理测量视角分析残余难度，[Can LLMs Replace Human Evaluators?](source:se-judge-2025)（同行评议，ISSTA 2025）检验软件工程领域的一致性边界。
- **工程化**：[Inspect](source:inspect-docs)（官方文档，2024）把 tasks/solvers/scorers 与回放日志抽象成框架，[Promptfoo 文档](source:promptfoo-docs)（官方文档，2025）把断言、数据集与 CI 集成，[Create strong empirical evaluations](source:anthropic-develop-tests)（官方文档，2025）给出评测设计、清晰标准与自动/人工结合的实践建议。评估不再是单篇论文或一次脚本，而是**数据、裁判、门禁与在线实验的持续系统**。

这条主线的局限也随着规模暴露：模型版本与提示漂移让历史分数不可比，裁判本身会随供应商升级而漂移，离线评测与真实用户价值的相关系数仍需在线实验校准；固定基准会被污染或饱和，小流量在线实验对小幅提升缺乏功效，用户反馈并非随机样本。因此评估需要“离线门禁—在线实验—失败回流”的闭环，而不是一次性的排行榜。

## 先修、关联与岗位路线

**硬先修**：[统计显著性与不确定性](topic:ev.eval.stats)（尤其 [把分数当作随机变量：抽样方差与置信区间](unit:ev.eval.stats.ci) 与 [显著性检验与成对比较](unit:ev.eval.stats.compare)）用于理解本主题所有阈值、区间与功效；[应用架构与路由](topic:app.product.architecture) 与 [检索与 RAG 评估](topic:app.rag.eval) 提供被评估系统的组件与指标口径。按简报，本主题先修主题为 [应用架构与路由](topic:app.product.architecture) 与 [检索与 RAG 评估](topic:app.rag.eval)。

**关联主题**：[LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 拥有裁判范式、偏差分类与效度理论；[评估理论、指标与基准设计](topic:ev.eval.theory) 拥有构念效度与基准生命周期；[Agent 与多轮任务评估](topic:ev.eval.agent) 拥有 pass^k、终态与轨迹评估；[优化与评估闭环](unit:app.prompt.optimization.eval) 把本主题的工具用于提示优化；[可观测性、追踪与事故响应](unit:app.product.delivery.observability) 承接在线阶段的 trace、SLO 与事故响应；[应用安全、隐私与合规](topic:app.product.safety) 提供安全红队、隐私与合规审查。相关主题还包括 [评估理论、指标与基准设计](topic:ev.eval.theory)、[优化与评估闭环](unit:app.prompt.optimization.eval) 与 [统计显著性与不确定性](topic:ev.eval.stats)；跨域统计与裁判理论不在这里重复推导。

**岗位路线**：本主题是 [LLM 应用工程师](path:llm-app) 在“应用架构与交付”阶段的核心能力，也是 [Agent 应用工程师](path:agent-app) 在“评估、交付与产品化”阶段的先修；对 AI 评测工程师、平台工程师与产品运营同样构成共同语言。可观察的能力标准是：能独立设计一份可复现的评测方案、解释每一个数字的抽样前提，并能在发布评审中给出“发/不发/小流量验证/回滚”的可审计判断。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 顺序阅读。先构造一个小型分层评测集并手算样本量与污染区间；再为它选择规则/裁判/人工，计算 κ、位置偏差与成对胜率；然后把结果接入门禁，手算配对 McNemar、非劣效与成本时长；最后设计金丝雀/A-B 与失败回流。每单元末尾的“自测与面试追问”可用于阶段检查。

**路线 B（线上问题诊断）**：从现象出发倒推。遇到“离线涨、线上不涨”先查 [评测集与任务分布](unit:app.product.eval.dataset) 的抽样框与 [在线实验与用户反馈闭环](unit:app.product.eval.online) 的指标口径；遇到“裁判分数突然整体漂移”先查 [LLM 裁判、规则校验与人工抽检](unit:app.product.eval.judges) 的模型/rubric 版本与 κ；遇到“门禁频繁误报或漏放”回到 [CI 门禁与发布流程](unit:app.product.eval.gates) 的样本量、非劣效与多重比较。

**路线 C（研究/平台建设）**：精读统计化与裁判可信度的代表工作（error bars、MT-Bench、LLM-as-a-Judge Survey、Prometheus 2、self-preference、psychometric、SE-Judge、Arena），并对照 Inspect/promptfoo 与 Anthropic 的工程实践，梳理“哪些偏差已被复现、哪些结论依赖配置”。阅读时记录每篇工作的数据集、裁判模型、评价指标、样本量与证据类型（预印本/同行评议/官方文档），不要把预印本单次结果写成普遍规律。

**可观察成果**：① 能说明专家样例为何不等于线上评测集，并给出分层抽样、样本量、加权估计与污染审计；② 能为规则、LLM 裁判与人工抽检写出职责边界，手算 κ、位置偏差、胜率与 Elo、多数投票误差；③ 能写出门禁规则与触发矩阵，用配对回放和非劣效检验判定发布，并给出成本/时长预算与回滚方案；④ 能设计金丝雀/A-B 与失败回流，解释联合约束、指标博弈、反馈偏差与离线—在线相关性。

## 研究前沿与开放问题

前沿集中在**让测量可信、让决策可统计、让闭环接地气**三条线：

- **裁判校准与效度**：从 MT-Bench 的总体一致率，走向 [LLM-as-a-Judge 综述](source:llm-judge-survey-2024) 的偏差分类与元评估、[开源裁判模型](source:prometheus-2-2024)、[自我偏好与自我识别](source:self-preference-2024)、[心理测量的残余难度](source:psychometric-judge-2026) 与 [软件工程领域实证](source:se-judge-2025)。争议在于：总体一致率不足以预测逐样本可靠性；开源裁判能否在自定义 rubric、跨语言与私有数据上替代专有裁判，仍取决于领域与提示；裁判升级本身是“测量工具变更”，必须重跑基线。
- **统计门禁与工程化**：[误差条方法](source:errorbars-2024)（预印本）给出标准误、聚类与功效的分析框架，[Inspect](source:inspect-docs)（框架文档）、[Promptfoo](source:promptfoo-docs) 与 [Anthropic 评测指南](source:anthropic-develop-tests)（官方文档）把它工程化成数据集、断言、回放日志与 CI 集成。开放问题：怎样的非劣效界与样本量策略能在固定预算下同时控制假回归与漏放；多重切片与多次发布如何分配 $\alpha$；离线门禁阈值如何从业务损失推导。
- **在线偏好与真实价值**：[Chatbot Arena](source:arena-2024)（同行评议）证明大规模成对盲评与动态提示分布可持续量化人类偏好并给出置信区间，但投票者自选择、题面不可控、偏好不等于任务价值。开放问题：离线指标与在线任务成功率需要多高的相关系数（以及多大的测量信度、样本量）才足以作为发布门禁；如何防止指标博弈；如何估计沉默失败与反馈偏差；如何用有限流量验证 1–2 个百分点的提升；金丝雀、A/B、影子回放与人工审计的最优组合仍无统一标准。
- **隐私、Agent 与安全边界**：真实日志抽样与失败回流的脱敏、保留期与删除传播，评测集版本化后如何审计；多轮与工具调用任务的终态/pass^k 定义与回归配对（见 [Agent 与多轮任务评估](topic:ev.eval.agent)）；极低概率高后果安全事件的统计与红队边界（见 [应用安全、隐私与合规](topic:app.product.safety)）。这些问题需要跨租户真实流量与长期实验，离线评测无法完全替代。

## 单元阅读顺序与检查方式

建议阅读顺序：

1. [评测集与任务分布](unit:app.product.eval.dataset)：先确定测量对象与抽样前提，手算分层加权、样本量、污染区间与高估上限。
2. [LLM 裁判、规则校验与人工抽检](unit:app.product.eval.judges)：确定判定方法与校准，手算 κ、位置偏差、成对胜率、Elo 与多数投票误差。
3. [CI 门禁与发布流程](unit:app.product.eval.gates)：把判定变成发布决策，手算配对 McNemar、非劣效、MDE、成本时长与多重检查假阳性。
4. [在线实验与用户反馈闭环](unit:app.product.eval.online)：验证真实价值并回流，手算金丝雀检测能力、A/B 样本量、反馈偏差与离线—在线相关衰减。

**检查方式**：给定一个“离线评测涨 2 个百分点，但上线后任务完成率不变、投诉略升、成本上升 25%”的案例，能否在 30–45 分钟内完成全链路复盘：评测集是否存在分布与污染问题；裁判与 rubric 是否被长度/位置/自我偏好影响；门禁的配对样本量、非劣效界与多重校正是否合理；在线主指标与护栏是否联合约束、A/B 是否受到顺序查看或 SRM 影响；失败案例如何抽样回流到下一版锁定集与回归集。完成标准是能说出每一步的数字、前提与失效条件，而不是只给“再测测看”的建议。最终能力应落回 [LLM 应用架构与产品工程](branch:app.product) 的整体版本化、回滚与可观测性闭环。
