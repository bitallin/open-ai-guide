---
uid: ev.eval.dynamic
kind: topic
title: 动态、自适应与抗污染评估
description: 从污染检测、私有留出与时间切分，到动态刷新与自适应测试，建立维持测量有效性同时报告可比性、博弈与生命周期代价的评估框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个固定测试集的分数会随时间贬值：题目被写进训练数据、被整理成题解、被反复针对优化；排行榜上的名次又会被多次提交与访问不对称扭曲。动态与抗污染评估试图回答：如何在不放弃“测到真实泛化”的前提下，让评测题目保持新鲜、让模型无法提前准备、让比较仍可解释？这组问题里有四层张力：污染要被**发现**，题目要被**藏住**，题库要**持续更新或按表现选题**，而分数与榜单必须**可比、可审计**。只做其中一层，往往把问题推到另一层：私有题让外部无法复查，频繁换题打断纵向趋势，自适应测试让答对率不再等于能力，公开榜单则奖励刷分而非真实改进。

本主题沿“污染与检测 → 私有留出与时间切分 → 动态刷新与自适应测试 → 可比性、代价与治理 → 连续基准与完整性维护”组织五个单元。学完本主题，你应能：

1. 识别测试题进入训练/调优数据的路径，设计重叠、canary、时间切分、成员推断与泄露审计的组合，并定量解释分数虚高与检测误差。
2. 说明私有测试集与时间切分的威胁模型、ARC-AGI 的任务设计与私有留出，以及外部不可复查、成本、托管与利益冲突等代价。
3. 区分动态刷新与自适应测试，解释 LiveBench、IRT 与 CAT 的机制、假设与选择偏差，并给出换题质量验证与报告项。
4. 推导并手算换题后的抽样误差、配对检验、锚题桥接与多次提交的选择膨胀，为具体决策设计“稳定核心 + 动态补充 + 私有留出 + 人工抽检”的组合与生命周期审计。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不重复 |
| --- | --- | --- | --- |
| 1 | [数据污染的类型与检测](unit:ev.eval.dynamic.contamination) | 污染从哪来？原样、改写、模式泄露如何区分？重叠、canary、时间切分、成员推断与泄露审计各能证明什么？ | 讲污染定义、检测效度与分数虚高；不展开私有评测协议、CAT 与榜单治理 |
| 2 | [私有测试集与时间切分](unit:ev.eval.dynamic.private) | 私有留出如何切断针对性训练？时间切分成立需要哪两个时间条件？ARC-AGI 的设计与证据边界是什么？ | 讲可见性、威胁模型、审计与代价；污染检测方法归单元 1，换题后的统计比较归单元 4 |
| 3 | [动态刷新与自适应测试](unit:ev.eval.dynamic.live) | 动态基准如何换题？IRT/CAT 如何按表现选题、减少题量？换题如何验证题目与评分脚本？ | 讲刷新机制、IRT 信息量、选题偏差与换题 QC；不重复私有协议与排行榜博弈 |
| 4 | [动态评估的边界、可比性与代价](unit:ev.eval.dynamic.limits) | 换题后如何比较？抽样误差与配对设计怎么算？榜单与私测有哪些博弈？组合与生命周期审计如何做？ | 讲锚题桥接、配对检验、选择膨胀、组合与治理；不重复检测细节与 IRT 推导 |
| 5 | [连续基准、时间切分与基准完整性](unit:ev.eval.dynamic.continuous) | 污染加速时如何持续维护、去污染/版本化/锚定，并保证抽样/可比/治理有效？ | 讲污染膨胀/零检出、时间切分/答案传播、滚动更新/锚题/双重差分、基准如软件与维护治理 | 讲连续维护/完整性；不重复单次污染检测/私有协议/IRT 基础 |

五个单元不是五个并列的“技巧”，而是一条测量有效性的链条：单元 1 先说明为什么旧分数可能虚高、检测能提供什么证据；单元 2 把题目从“公开可学”变为“评测方持有或时间上不可见”；单元 3 处理题目随时间更新和按表现选题时的测量设计；单元 4 回到决策者最关心的问题——这些设计如何比较、有哪些代价与激励；单元 5 把这些原则落成持续维护/去污染/版本/锚题/访问审计/退出条件的基准完整性流程。

<figure class="theory-figure">
<svg viewBox="0 0 760 228" role="img" aria-labelledby="dyn-map-title dyn-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="dyn-map-title">动态、自适应与抗污染评估的四个单元</title>
<desc id="dyn-map-desc">从左到右四个单元：污染类型与检测回答污染是什么和如何发现；私有测试集与时间切分回答如何让题目不可见；动态刷新与自适应测试回答如何保持新鲜并按信息量选题；动态评估的边界、可比性与代价回答如何比较、报告与治理。底部虚线表示生命周期审计把榜单与版本问题回流到污染检测与基准维护。</desc>
<defs><marker id="dyn-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="22" width="168" height="80" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="44" font-weight="700">1 污染类型与检测</text>
<text x="20" y="61" font-size="9" fill="#586779">原样 · 改写 · 模式泄露</text>
<text x="20" y="76" font-size="9" fill="#586779">n-gram · 语义 · canary</text>
<text x="20" y="91" font-size="9" fill="#586779">时间切分 · 成员推断</text>
<rect x="196" y="22" width="168" height="80" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="44" font-weight="700">2 私有集与时间切分</text>
<text x="208" y="61" font-size="9" fill="#586779">可见性 · 威胁模型</text>
<text x="208" y="76" font-size="9" fill="#586779">ARC-AGI · 时间条件</text>
<text x="208" y="91" font-size="9" fill="#586779">托管 · 审计 · 代价</text>
<rect x="384" y="22" width="168" height="80" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="44" font-weight="700">3 动态刷新与自适应</text>
<text x="396" y="61" font-size="9" fill="#586779">LiveBench · 定期换题</text>
<text x="396" y="76" font-size="9" fill="#586779">IRT · 信息量 · CAT</text>
<text x="396" y="91" font-size="9" fill="#586779">换题 QC · 选择偏差</text>
<rect x="572" y="22" width="180" height="80" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="584" y="44" font-weight="700">4 边界、可比性与代价</text>
<text x="584" y="61" font-size="9" fill="#586779">锚题桥接 · 配对检验</text>
<text x="584" y="76" font-size="9" fill="#586779">选择膨胀 · 榜单博弈</text>
<text x="584" y="91" font-size="9" fill="#586779">组合方案 · 生命周期审计</text>
<path d="M178 62 L190 62" stroke="#586779" stroke-width="1.5" marker-end="url(#dyn-map-arr)"/>
<path d="M366 62 L378 62" stroke="#586779" stroke-width="1.5" marker-end="url(#dyn-map-arr)"/>
<path d="M554 62 L566 62" stroke="#586779" stroke-width="1.5" marker-end="url(#dyn-map-arr)"/>
<rect x="104" y="132" width="552" height="42" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="124" y="158" font-size="11" fill="#152234">测量有效性 = 污染控制 × 题目不可见性 × 新鲜度与信息量 × 可比性与治理</text>
<path d="M662 104 C662 122, 80 122, 80 106" fill="none" stroke="#b57b22" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#dyn-map-arr)"/>
<text x="230" y="204" font-size="10" fill="#586779">生命周期审计、版本与访问记录把治理问题回流为下一轮检测与基准维护</text>
</g>
</svg>
<figcaption>图 1：前四个核心单元依次回答污染如何被发现、题目如何被藏住、题库如何更新与选题，以及分数如何比较与治理；第五个单元（连续基准与基准完整性）把污染加速、去污染管线、版本/锚题/访问审计和组织维护纳入长期闭环。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [模型与 Agent 评估演进主线](story:ev.eval) 中，本主题对应“基准可信度与测量有效性”这条线。早期问题相对直接：换更难的题、给模型做去重。ARC 的抽象推理任务与 Chollet 对智能度量的讨论（[On the Measure of Intelligence](source:arcagi-2019)，2019 预印本）把“新任务上的技能获取”提上日程，并在 2019 年就提出 400 题公开评估集与 200 题私有评估集的设计；当前 100 私有 + 100 半私有拆分、提交限额与效率约束则属于后续 ARC-AGI-2 与竞赛实践。随后，污染从零散轶事变成系统问题：2023 年的现代基准污染调查（[Investigating Data Contamination in Modern Benchmarks](source:contamination-2023)，NAACL 2024，同行评议会议；2023 arXiv 预印本）与 2024 年的污染综述（[Benchmark Data Contamination of LLMs: A Survey](source:benchmark-contamination-survey-2024)，预印本综述，2024）、基准泄露检测（[Benchmarking Benchmark Leakage](source:benchmark-leakage-2024)，预印本，2024）把 n-gram/语义重叠、成员推断与测试集保护纳入方法工具箱。

2024–2026 年出现三条并行路线。第一条是**设计性抗污染**：LiveBench 以近期来源定期换题（[LiveBench](source:livebench-2024)，ICLR 2025 Spotlight，同行评议）；ARC-AGI-2 延续私有测试集与效率约束（[ARC-AGI-2](source:arcagi2-2025)）；基准被当作需要持续维护的软件（[Benchmarks as Software](source:benchmarks-as-software-2026)，预印本，2026）。第二条是**测量效率与心理测量**：tinyBenchmarks 用 IRT 与锚题减少题量（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024），Deep CAT 探索贝叶斯/神经网络自适应选题（[Deep CAT](source:deep-cat-2025)，Psychometrika 2026；2025 预印本）。第三条是**治理与统计规范**：Leaderboard Illusion 分析排行榜访问不对称与私有测试博弈（[The Leaderboard Illusion](source:leaderboard-illusion-2025)，NeurIPS 2025 D&B，同行评议会议；2025 arXiv 预印本），BetterBench 审计基准设计与报告实践（[BetterBench](source:betterbench-2024)，NeurIPS 2024 Spotlight），误差棒研究主张评测必须报告不确定性（[Adding Error Bars to Evals](source:errorbars-2024)，预印本，2024）。

这些路线的共同转向是：评估不再只是一次考试，而是一个带版本、来源、访问权限、统计区间与治理规则的生命周期系统。需要克制的是，2025–2026 年的多项关键证据仍是预印本，跨模型、跨基准的长期验证有限；EvalSafetyGap（[EvalSafetyGap](source:evalsafetygap-2026)，预印本综述，2026，覆盖 373 项研究；证据尚待同行评议）提醒基准分数与安全指标提升并不必然对应真实能力改善。本主题因此把“证据类型、样本量、版本与外部效度”作为每个结论的条件。

## 先修、关联与岗位路线

硬先修是 [静态基准与能力测量](topic:ev.eval.benchmarks)：理解固定题集如何定义知识、推理、代码与事实性能力，以及饱和、提示敏感与污染为何使它失真。关联主题包括 [模型评估与统计推断](topic:ev.eval.stats)（区间、配对检验、多重比较与功效）、[评估理论、指标与基准设计](topic:ev.eval.theory)（构念效度、基准生命周期与成本—安全权衡）、[LLM 裁判](topic:ev.eval.judge)（自动评分与裁判偏差）、[人类评估与盲评](topic:ev.eval.human)（人工抽检、盲评与一致性），以及 [数据去重与污染](topic:core.pretrain.dedup)（n-gram/语义去重工程）。

本主题与相邻内容的边界：静态基准的题型、饱和与单项指标归 `ev.eval.benchmarks`；动态与抗污染评估只讲题目如何被污染、藏住、刷新与比较，不重复具体基准的介绍；LLM 裁判的偏差、校准与聚合归 `ev.eval.judge`；应用产品的发布门禁、在线回放与业务 SLO 归 [应用产品评估](topic:app.product.eval)；训练数据的去重流水线归 `core.pretrain.dedup` 与 `core.pretrain.eval`。

岗位路径上，本主题是 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）的核心阶段（评估方法与校准），也是 **大模型算法研究员**（[大模型算法研究员](path:researcher)）的评估计量部分；数据与后训练岗位在构建预训练/微调数据配方（[大模型数据工程师](path:data)、[大模型后训练工程师](path:posttraining)）时需要污染审计与基线治理，LLM 应用工程师（[LLM 应用工程师](path:llm-app)）在选型与验收时会遇到公开榜单与私有评测的解读问题。

## 学习路线与学习成果

**路线 A（系统学习）：1 → 2 → 3 → 4。** 先读 [数据污染的类型与检测](unit:ev.eval.dynamic.contamination)，建立污染来源、检测效度与分数虚高的定量框架；再读 [私有测试集与时间切分](unit:ev.eval.dynamic.private)，理解如何通过不可见性与时间条件切断污染通道及相应代价；随后读 [动态刷新与自适应测试](unit:ev.eval.dynamic.live)，分清换题与按表现选题，掌握 IRT/信息量与换题 QC；最后读 [动态评估的边界、可比性与代价](unit:ev.eval.dynamic.limits)，把锚题、配对、选择偏差、榜单博弈与生命周期审计串成可执行方案。**路线 B（按问题查）：** 分数虚高或疑似泄露 → 单元 1；外部不能复算或私有集被质疑 → 单元 2；题目过时、想减少题量或换题后分数异常 → 单元 3；新旧版本不可比、榜单名次有争议、需要组合方案 → 单元 4。**路线 C（研究与审计）：** 对每个结论追问证据类型（预印本/同行评议/技术报告/期刊/会议）、题目版本与来源日期、样本量、置信区间、是否配对、是否受提交选择影响，再决定是否采信。

学完本主题，应形成四类可观察能力：① **污染体检**——为一份基准设计检测流水线，计算重叠率、检测混淆矩阵与污染虚高，说明检测器在低患病率下的局限；② **私有与时间切分设计**——给出可见性、提交限制、版本冻结、时间条件与审计方案，准确引用 ARC-AGI 与 ARC-AGI-2 的证据；③ **动态与自适应评估**——区分换题与 CAT，计算信息量、样本量与选题偏差，设计换题可解性/唯一答案/评分脚本 QC；④ **可比性与治理**——用锚题/配对设计报告跨版本变化，计算选择膨胀，设计“核心+动态+私有+人评”组合与生命周期审计清单。

## 研究前沿与开放问题

前沿围绕五组问题展开，证据等级不一，引用时需保留条件：

- **污染检测与预训练泄露。** 综述与泄露检测研究（[Benchmark Data Contamination of LLMs: A Survey](source:benchmark-contamination-survey-2024)；[Benchmarking Benchmark Leakage](source:benchmark-leakage-2024)，均为 2024 年预印本）系统化了来源、检测与测试集保护；2026 年的预印本 [Benchleaking Is Accelerating](source:benchleaking-2026) 报告泄漏从后训练向预训练基座扩散并区分 benchleaking 与 benchmaxxing，尚待独立复现。开放问题：缺少带真值的检测基准，语义改写、答案级泄露与模式泄露如何统一评估？
- **私有留出、时间切分与基准维护。** ARC-AGI-2（[ARC-AGI-2](source:arcagi2-2025)，预印本，2025）延续私有测试集与效率约束；LiveBench（[LiveBench](source:livebench-2024)，ICLR 2025 Spotlight）以定期换题限制提前记忆；把基准视为软件的提议（[Benchmarks as Software](source:benchmarks-as-software-2026)，预印本，2026）强调版本、回归测试与生命周期。开放问题：如何在不泄露题目的前提下外部审计私有集？换题频率、单版样本量与维护成本如何平衡？
- **心理测量与自适应评测。** tinyBenchmarks（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024）用 IRT 与锚题减少样本量，Deep CAT（[Deep CAT](source:deep-cat-2025)，Psychometrika 2026）引入贝叶斯/神经网络选题，Fairness-IRT（[Fairness Evaluation with Item Response Theory](source:fairness-irt-2024)，WWW 2025，同行评议会议；2024 arXiv 预印本）用 IRT 检查题目与群体差异。开放问题：大模型能力多维、提示敏感，单维 IRT 与测量不变性假设是否成立？自适应测试的选题规则如何公开与复现？
- **排行榜、选择与统计报告。** Leaderboard Illusion（[The Leaderboard Illusion](source:leaderboard-illusion-2025)，NeurIPS 2025 D&B，同行评议会议；2025 arXiv 预印本）报告访问不对称与私有测试博弈；BetterBench（[BetterBench](source:betterbench-2024)，NeurIPS 2024 Spotlight）审计基准设计与报告；误差棒研究（[Adding Error Bars to Evals](source:errorbars-2024)，预印本，2024）要求分数带不确定性。开放问题：如何设计对选择与多次提交稳健的排行榜统计、预注册与披露规范？配对/聚类设计应如何进入标准报告？
- **外部效度与评估—安全缺口。** EvalSafetyGap（[EvalSafetyGap](source:evalsafetygap-2026)，预印本综述，2026，373 项研究；证据尚待同行评议）把评估与安全失效的共同问题框架化。开放问题：基准分数对真实部署成功率、事故率与安全行为的预测效度有多大？动态与私有机制是否真的提高外部效度，还是只提高了分数的新鲜度？

## 单元阅读顺序与检查方式

按 1 → 2 → 3 → 4 → 5 阅读，并把每单元的“覆盖检查与边界”与下一单元的开头对照，确认没有把检测、私有协议、自适应方法、统计比较或持续维护混在一起。每读完一个单元，做一次可观察检查：

1. [数据污染的类型与检测](unit:ev.eval.dynamic.contamination)：能否区分原样/改写/模式泄露，并手算检测混淆矩阵、查准率随患病率的变化与分数虚高？若不能，回到定义与手算示例。
2. [私有测试集与时间切分](unit:ev.eval.dynamic.private)：能否说出私有集的威胁模型与仍需防范的通道、时间切分的两个时间条件、ARC-AGI 证据边界，并手算公开/私有差距与重复提交膨胀？
3. [动态刷新与自适应测试](unit:ev.eval.dynamic.live)：能否分开解释动态刷新与自适应测试，手算 IRT 信息量、样本量与 CAT 答对率偏差，并列出换题 QC 清单？
4. [动态评估的边界、可比性与代价](unit:ev.eval.dynamic.limits)：能否用锚题桥接新旧版本、用配对/非配对标准误与 McNemar 判断差异、计算选择膨胀，并写出组合方案与生命周期审计？
5. [连续基准、时间切分与基准完整性](unit:ev.eval.dynamic.continuous)：能否推导污染膨胀/零命中、时间切分条件、滚动样本量与锚题双重差分，并写出带 owner/版本/去污染/审计/退役的维护方案？

最终检查方式：给定一个基准分数或榜单结论，十分钟内能否问出版本与题目来源、刷新与锚题、样本量与区间、是否配对、污染与泄露审计、提交次数与访问规则、评分脚本与利益冲突披露？给定一次换题或私有评测方案，能否指出它防住了哪条污染通道、又引入了哪种不可比或治理风险？完成标准是能独立复算五个单元的手算示例，并把这些条件写进一份可审计的评测报告。
