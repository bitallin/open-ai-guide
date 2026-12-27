---
uid: ev.eval.theory
kind: topic
title: 评估理论、指标与基准设计
description: 把模型能力、对齐与安全转化为带误差的测量：从构念效度、指标与校准，到基准生命周期、成本/鲁棒性/安全权衡与可复现评测工程。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“模型在基准上又涨了 3 分”是否意味着更可靠？“裁判与人类一致率 80%”是否说明评估有效？“安全训练后攻击成功率下降了”为什么仍可能在高预算攻击或新题型下失效？这些问题共同指向评估理论的核心：**评估不是给模型贴一个分数，而是用带误差的仪器对“能力、对齐与可靠性”做测量，并判断结论能外推到什么范围**。同一套题目，换指标、换聚合、换提示模板、换裁判或换版本，排序就可能变化；同一分数，也可能只反映格式学习、数据污染或题目饱和，而不是目标构念。

本主题把评估分为五个相互依赖的层面：先定义要测量的构念与效度（测什么），再选择指标、聚合与校准（怎么量化），接着分析基准从提出到污染/饱和的生命周期（测量仪器的寿命），然后报告成本、鲁棒性与安全权衡（分数之外的条件），最后用评测工程、版本化与复现协议保证结论可核查（如何让测量可重做）。学完本主题，你应能：

1. 为一个评估主张写出“构念—操作化任务—指标—误差—外推边界”，识别内容效度、预测效度与表面效度的区别。
2. 在 accuracy、EM、F1、pass@k、成对胜率与 rubric 评分之间做出有理由的选择，计算 micro/macro、ECE/Brier 与区间并解释饱和。
3. 对一个基准的生命周期做审计：覆盖、难度分层、可自动判定、抗污染、版本与留出、统计功效。
4. 用成本、延迟、鲁棒性与拒答/误拒/弃答的多目标向量报告结果，而不是只看单一准确率。
5. 写出可复现的评测配置清单，区分公开榜、私有留出与凭据化评测的透明度与审计要求。

## 知识树：六个单元的分工与依赖

本主题在“测量对象 → 量化方式 → 时间维度 → 部署条件 → 工程复现”五个核心单元之外，增加第六个单元“心理测量与题目分析”作为测量理论扩展。前五个单元决定测什么、怎么算、这份测量何时失效、代价是什么、能否复核；第六个单元进一步提供题目难度/区分度/信息量、IRT/CAT 与 DIF 的进阶工具。

| 顺序 | 知识单元 | 回答的核心问题 | 主要边界 |
| --- | --- | --- | --- |
| 1 | [构念、效度与可操作性定义](unit:ev.eval.theory.construct) | 基准分数据称测什么？如何证明它测到了目标构念？ | 讲构念与效度；具体指标公式与聚合规单元 2 |
| 2 | [指标族、聚合方式与校准](unit:ev.eval.theory.metrics) | 选什么指标、如何聚合、如何度量“知道自己不知道”？ | 讲指标与校准；成本/鲁棒性/安全权衡归单元 4 |
| 3 | [基准生命周期、污染与设计原则](unit:ev.eval.theory.lifecycle) | 基准如何老化？怎样设计才能抗污染、有功效、可持续？ | 讲设计原则与统计功效；检测算法与动态刷新归动态主题 |
| 4 | [分数之外：成本、鲁棒性与安全权衡](unit:ev.eval.theory.scores) | 准确率之外还要报告什么？多目标如何不压成一个黑箱分？ | 讲成本/鲁棒性/拒答与 Pareto；攻击机制归安全主题 |
| 5 | [评测工程、版本化与可复现性](unit:ev.eval.theory.repro) | 框架、提示、解码、评分器与版本如何固定和披露？ | 讲评测基础设施与复现协议；产品门禁与在线回放归 app.product.eval |
| 6 | [心理测量、项目反应理论与题目分析](unit:ev.eval.theory.psychometrics) | 题目难度/区分度/信息量如何影响能力估计？IRT/CAT/DIF 能回答什么、假设什么？ | 讲 IRT/题目分析/测量不变性扩展；不替代构念效度、样本设计与动态维护 |

<figure class="theory-figure">
<svg viewBox="0 0 760 214" role="img" aria-labelledby="theory-map-title theory-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="theory-map-title">评估理论、指标与基准设计的五单元结构</title>
<desc id="theory-map-desc">从左到右依次是构念与效度、指标与校准、基准生命周期、分数之外的成本鲁棒性与安全权衡、评测工程与可复现性；底部横条表示测量误差、统计功效、版本化、原始输出与审计披露贯穿五个单元。</desc>
<defs><marker id="theory-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="6" y="10" width="136" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="31" font-weight="700">1 构念与效度</text><text x="16" y="47" font-size="9" fill="#586779">构念 · 操作化</text><text x="16" y="61" font-size="9" fill="#586779">内容/预测/表面效度</text>
<rect x="157" y="10" width="136" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="167" y="31" font-weight="700">2 指标与校准</text><text x="167" y="47" font-size="9" fill="#586779">accuracy · F1 · pass@k</text><text x="167" y="61" font-size="9" fill="#586779">micro/macro · ECE</text>
<rect x="308" y="10" width="136" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="318" y="31" font-weight="700">3 生命周期</text><text x="318" y="47" font-size="9" fill="#586779">饱和 · 污染 · 版本</text><text x="318" y="61" font-size="9" fill="#586779">功效 · 留出 · 审计</text>
<rect x="459" y="10" width="136" height="64" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="469" y="31" font-weight="700">4 分数之外</text><text x="469" y="47" font-size="9" fill="#586779">成本 · 鲁棒性</text><text x="469" y="61" font-size="9" fill="#586779">拒答 · Pareto 前沿</text>
<rect x="610" y="10" width="144" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="620" y="31" font-weight="700">5 评测工程</text><text x="620" y="47" font-size="9" fill="#586779">框架 · 版本 · 配置</text><text x="620" y="61" font-size="9" fill="#586779">原始输出 · 复现</text>
<rect x="6" y="90" width="748" height="28" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="108" font-size="10" fill="#586779">贯穿问题：测量误差 · 统计功效与区间 · 版本化与留出 · 原始输出与审计披露 · 构念—任务—指标—外推边界</text>
<rect x="6" y="128" width="366" height="28" rx="7" fill="#eef6f4" stroke="#057465"/>
<text x="18" y="146" font-size="9" fill="#586779">先修：统计与测量 · 构念效度 · 指标定义</text>
<rect x="386" y="128" width="368" height="28" rx="7" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="398" y="146" font-size="9" fill="#586779">关联：静态基准 · 动态/自适应 · 人评与 LLM 裁判 · 安全红队 · 长上下文</text>
<rect x="6" y="168" width="748" height="30" rx="7" fill="#fff7ea" stroke="#b57b22"/>
<text x="20" y="187" font-size="9" fill="#586779">可观察成果：能写出效度审计清单、复算指标与区间、设计版本留出方案、报告多目标 Pareto 表、交付可复现 manifest</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#theory-map-arr)">
<path d="M142 42 H153"/><path d="M293 42 H304"/><path d="M444 42 H455"/><path d="M595 42 H606"/>
</g>
</svg>
<figcaption>图 1：五个核心单元从构念与效度出发，经指标校准、生命周期、成本与安全权衡到评测工程，测量误差、统计功效、版本留出与审计披露贯穿全图；第六个单元（心理测量与题目分析）为这些环节提供题目参数、信息量与 DIF 的扩展工具。</figcaption>
</figure>

阅读依赖上，单元 1 是入口，单元 2 依赖其构念定义；单元 3 同时使用前两者的指标与效度判断；单元 4 把单元 2 的单指标扩展为多目标；单元 5 为前四者提供配置、版本与统计核对的基础设施。若只解决具体问题，可按“分数含义不清→1、指标与排名争议→2、基准老化/污染→3、成本与安全权衡→4、复现不了→5”跳读。

## 在技术演进主线中的位置

在[评估与研究演进主线](story:ev.eval)中，本主题对应“问题背景”“理论基础”并贯穿到“核心瓶颈”与“前沿探索”。早期 NLP 与机器学习以单一任务指标（分类准确率、翻译 BLEU、问答 EM）衡量模型，任务与指标碎片化，缺少对能力构念、评测协议与统计不确定性的统一认识。随后，系统化评估把多场景、多指标与统一协议引入语言模型评估：HELM（[Holistic Evaluation of Language Models](source:helm-2022)，TMLR 2023，同行评议期刊；2022 arXiv 预印本）把准确率之外的校准、鲁棒性、公平性、偏见、毒性与效率放在同一框架中；综合评估综述（[A Survey on Evaluation of Large Language Models](source:eval-survey-2023)，2023，同行评议综述）系统梳理“评估什么、如何评估”的问题域。

进入大规模静态基准阶段，固定题库、统一提示与自动评分让跨模型比较便宜且可复现，但也暴露出饱和、格式敏感、领域偏英语与训练集污染。本主题的后三个单元正是对“核心瓶颈”的理论回应：单元 3 解释题目如何老化、污染与饱和如何侵蚀分数；单元 4 把成本、鲁棒性与安全权衡纳入评估条件；单元 5 讨论框架与版本化如何让结论可复核。2024–2026 年的前沿进一步把问题制度化：基准审计（[BetterBench](source:betterbench-2024)，NeurIPS 2024 Spotlight，会议论文）把覆盖、难度、可判定性与报告变成清单；排行榜治理（[The Leaderboard Illusion](source:leaderboard-illusion-2025)，NeurIPS 2025 D&B，同行评议会议；2025 arXiv 预印本）揭示数据访问与私有测试的不对称；持续维护（[Benchmarks as Software](source:benchmarks-as-software-2026)，2026，预印本）主张把基准当软件维护；统计与心理测量方面，误差棒（[Adding Error Bars to Evals](source:errorbars-2024)，2024，预印本）与题目标定（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024，会议论文）把不确定性、样本效率与项目反应理论带入日常评测。本主题的核心判断是：**评估的进步不只是更大的题库或更高的分数，而是更清楚的构念、可复核的协议与带误差的结论**。

## 先修、关联与岗位路线

本主题属于 [模型与 Agent 评估](branch:ev.eval) 方向，硬先修是[统计与测量基础](topic:fnd.ml.statistics)（信度、估计量、抽样误差与相关衰减）。直接相关的下游主题包括[静态基准与能力测量](topic:ev.eval.benchmarks)（具体基准的知识、推理、代码、事实性与整体设计）、[统计显著性与不确定性](topic:ev.eval.stats)（区间、配对检验、多重比较与功效）与[动态、自适应与抗污染评估](topic:ev.eval.dynamic)（污染检测、私有留出与动态刷新）；跨领域关联包括[预训练评估](topic:core.pretrain.eval)、[研究问题、假设与可证伪性](topic:ev.res.method)（假设—证据—外推）与[产品评估与发布门禁](topic:app.product.eval)（把测量接入发布与线上回放）。测量工具层面，[人评、标注一致性与盲评](topic:ev.eval.human) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 讨论人评与裁判的效度、偏差与校准；[安全与红队评估](topic:ev.eval.safety) 讨论攻击成功率、拒答与安全裁判；[长上下文评估](topic:ev.eval.context) 处理长度、位置与有效上下文口径；[检索与 RAG 评估](topic:ev.eval.rag) 提供检索与忠实性指标。

岗位路线上，本主题是 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）核心阶段的“评估理论与统计”，是大模型**数据工程师**（[大模型数据工程师](path:data)）、**后训练工程师**（[大模型后训练工程师](path:posttraining)）、**多模态算法工程师**（[多模态算法工程师](path:multimodal)）、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）、**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）与**对齐与可解释性研究员**（[对齐与可解释性研究员](path:alignment-research)）等相关岗位的先修知识；对**大模型算法研究员**（[大模型算法研究员](path:researcher)）与 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）属于进阶的“评估计量/搜索评估科学”；**具身智能算法工程师**（[具身智能算法工程师](path:embodied)）与**数学与 AI 基础理论**（[数学与 AI 基础理论](path:foundations)）路径也将其列为先修或评估、因果与科学方法基础。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 顺序阅读，先用构念与效度确定“测什么”，再学指标、聚合与校准，接着看基准生命周期与统计功效，然后扩展到成本、鲁棒性与安全权衡，最后掌握评测工程与复现协议。**路线 B（按工作问题切入）**：被质疑“基准到底在测什么”→单元 1；排名与指标口径打架→单元 2；基准刷满、题目污染或小样本差异→单元 3；成本/延迟/拒答/多语言退化→单元 4；框架与版本导致复现不了→单元 5。**路线 C（研究与审计）**：对每个结论追问“构念—任务—指标—误差—外推”，核对来源是预印本、会议/期刊同行评议、技术报告还是官方文档，并检查样本量、数据划分、提示与评分器。

可观察成果：① 能为一个评估主张画出“构念—操作化任务—指标—误差—外推”对应表，并指出表面效度与实质效度的差别；② 能选择合适指标、复算 micro/macro、ECE/Brier、pass@k 与区间，解释饱和和弃答对排名的扭曲；③ 能对一个基准做生命周期审计，给出覆盖、难度分层、抗污染、版本留出与功效规划意见；④ 能用一次成功任务成本、鲁棒性缺口、误拒率与 Pareto 前沿报告多目标结果；⑤ 能写出包含模型、数据、提示、评分器、采样、tokenizer、环境与原始输出的可复现 manifest，并说明公开/私有/凭据化评测的审计差异。

## 研究前沿与开放问题

当前前沿有四组带条件的争论。**基准审计与治理**：BetterBench（[BetterBench](source:betterbench-2024)，NeurIPS 2024 Spotlight，会议论文）提供基准设计与报告的质量清单；The Leaderboard Illusion（[The Leaderboard Illusion](source:leaderboard-illusion-2025)，NeurIPS 2025 D&B，同行评议会议；2025 arXiv 预印本）分析数据访问不对称、私有测试与排名博弈；Benchmarks as Software（[Benchmarks as Software](source:benchmarks-as-software-2026)，2026，预印本）主张持续维护与版本化。三者证据类型不同（NeurIPS 2024 Spotlight 会议论文、NeurIPS 2025 D&B 会议论文、预印本），共同点是评分排名不能脱离数据访问、维护与披露来解读。**心理测量与样本效率**：tinyBenchmarks（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024，会议论文）用 IRT 与锚题减少评测样本；Adding Error Bars to Evals（[Adding Error Bars to Evals](source:errorbars-2024)，2024，预印本）强调评估报告需要带误差的统计推断。争议在于题目单维性、局部独立、锚题稳定性与自适应选题是否引入新的选择偏差。**评估—安全耦合**：EvalSafetyGap（[EvalSafetyGap](source:evalsafetygap-2026)，2026，预印本综述，梳理 373 项研究）把“评估与安全共同失效”作为框架，提醒基准分数、奖励与安全指标并不自动对应真实能力；该文是预印本，结论需等待同行评议与独立复现，且不能被外推为生命周期或复现协议的一般证据。**评测基础设施**：统一框架（lm-evaluation-harness、HELM、Inspect、lighteval）降低了重复实现，也让框架版本、默认配置与日志成为新的“隐藏变量”；其文档与仓库属于技术资料，需按版本核对，而非当作同行评议结论。

开放问题包括：基准分数对真实部署成功率的预测效度究竟有多大；如何在多语言、多模态、长上下文与工具任务上证明构念不变；动态/滚动基准如何同时抗污染与保持跨时间可比；私有测试与凭据化评测如何做到可审计而不泄露；如何统一多目标（效果、成本、鲁棒性、安全与弃答）的报告规范；以及统计功效、误差棒与多重比较怎样成为排行榜与基准发布的默认要求。这些问题在 2026 年仍无统一答案，任何具体数字都应回到对应来源的模型、数据划分、样本量与评测配置。

## 单元阅读顺序与检查方式

1. [构念、效度与可操作性定义](unit:ev.eval.theory.construct)：把“推理/对齐/可靠性”写成包含任务、提示、评分与容差的操作化定义，推导捷径膨胀并给出效度审计清单。
2. [指标族、聚合方式与校准](unit:ev.eval.theory.metrics)：为分类、抽取、代码与开放生成选指标，手算 micro/macro、ECE/Brier、pass@k 与饱和，联报弃答/覆盖率。
3. [基准生命周期、污染与设计原则](unit:ev.eval.theory.lifecycle)：分阶段诊断基准老化，计算功效、饱和信息量、污染膨胀与留出取舍，形成版本与审计方案。
4. [分数之外：成本、鲁棒性与安全权衡](unit:ev.eval.theory.scores)：计算每次成功任务成本、安全—有用性权衡、鲁棒性缺口与覆盖/选择性准确率，用 Pareto 前沿报告多目标。
5. [评测工程、版本化与可复现性](unit:ev.eval.theory.repro)：列出评测配置清单，使用框架与版本化数据/评分器，做配对检验、运行间区间与访问披露审计。
6. [心理测量、项目反应理论与题目分析](unit:ev.eval.theory.psychometrics)：写出 1PL/2PL/3PL 与信息量公式，手算题目/测试信息与 SE，用 DIF/测量不变性审视公平性与基准缩短。

**检查方式**：给定一个基准与一份评测报告，能否在十分钟内回答五个问题——它声称测的构念是什么、其指标和聚合法能否支撑结论、它处于生命周期的哪个阶段、成本/鲁棒性/安全代价是什么、以及配置是否足够复现？再给定一个手算场景（如 1,000 题、$b=45$、$c=29$ 的配对差异或 100 题 80% 的区间），能否独立复算并说出前提。完成标准是能复算六个单元的手算示例、指出每个结论的适用条件与证据类型，并清楚区分本主题与[静态基准与能力测量](topic:ev.eval.benchmarks)、[统计显著性与不确定性](topic:ev.eval.stats)、[LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)、[安全与红队评估](topic:ev.eval.safety) 以及[产品评估与发布门禁](topic:app.product.eval) 的边界。
