---
uid: ev.eval.stats
kind: topic
title: 统计显著性与不确定性
description: 把评估分数视为带题目抽样、解码与标注噪声的估计量，覆盖 bootstrap 置信区间、配对检验、多重比较与排行榜选择偏差、效应量与功效报告，以及 IRT/自适应评测的题目标定与测量不变性。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“模型 A 比模型 B 高 0.4 个百分点”是估计量陈述，不是能力事实。基准题集是有限样本，解码有随机性，人评有标注噪声，排行榜又是多模型噪声估计中的最大值；抽样、解码、标注与选择四层不确定性若不写清，名次与“提升”就会把波动、题目难度和选择偏差误当成能力差异。本主题回答：一个分数有多准、同题集上两模型的差何时可信、多次比较如何校正、差异多大才值得行动，以及 IRT/锚题/CAT 作为测量仪器的成立条件。

学完本主题，你应能为给定评测写出抽样单元与方差来源并复算区间和样本量，为配对比较选择 McNemar/置换/配对 bootstrap 并报告差值区间，实施多重比较校正并解释排行榜并列与选择偏差，按效应量、方差分解、功效与报告清单输出结论，并说明 IRT/自适应评测的收益、假设与公平性边界。

## 知识树：五个单元的分工与单元地图

| 单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- |
| [把分数当作随机变量：抽样方差与置信区间](unit:ev.eval.stats.ci) | 一个分数有多准？ | 题目/运行/聚类方差、bootstrap 区间、样本量；只讲单分数，配对留给第 2 单元 |
| [显著性检验与成对比较](unit:ev.eval.stats.compare) | 同题集上两模型的差是否真实？ | 配对方差、McNemar、置换、配对 bootstrap、差值区间；多重比较归第 3 单元 |
| [多重比较、排行榜选择偏差与校正](unit:ev.eval.stats.multiple) | 比较很多次后还能信“显著”吗？ | FWER/FDR、Bonferroni/Holm/BH、统计并列、赢家诅咒、预注册；效应量归第 4 单元 |
| [效应量、方差分解、功效与报告规范](unit:ev.eval.stats.report) | 差异多大、值得行动、怎样报告？ | Cohen's d/h、胜率差、两向方差分解、功效/样本量、报告与审计 |
| [项目反应理论、题目标定与自适应测试](unit:ev.eval.stats.adaptive) | 题目当仪器时如何省题又不失真？ | 1PL/2PL/3PL、信息量、锚题映射、CAT、DIF 与测量不变性 |

<figure class="theory-figure">
<svg viewBox="0 0 800 200" role="img" aria-labelledby="st-t st-d" xmlns="http://www.w3.org/2000/svg">
<title id="st-t">统计显著性与不确定性单元地图</title>
<desc id="st-d">上排四单元为抽样区间、配对检验、多重比较、效应量与报告，以箭头相连；下方 IRT 与自适应测试以虚线连到抽样区间和配对检验。</desc>
<defs><marker id="st-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="20" width="185" height="60" rx="8" fill="#eef4f1" stroke="#057465"/>
<text x="102" y="55" text-anchor="middle">1 抽样方差与区间</text>
<rect x="215" y="20" width="185" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b"/>
<text x="307" y="55" text-anchor="middle">2 配对与显著性</text>
<rect x="420" y="20" width="185" height="60" rx="8" fill="#eef4f1" stroke="#057465"/>
<text x="512" y="55" text-anchor="middle">3 多重比较与榜单</text>
<rect x="625" y="20" width="165" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b"/>
<text x="707" y="55" text-anchor="middle">4 效应量与报告</text>
<rect x="250" y="135" width="310" height="50" rx="8" fill="#eef1f6" stroke="#40527a"/>
<text x="405" y="165" text-anchor="middle">5 IRT、题目标定与自适应测试</text>
</g>
<g stroke="#586779" marker-end="url(#st-a)"><line x1="195" y1="50" x2="211" y2="50"/><line x1="400" y1="50" x2="416" y2="50"/><line x1="605" y1="50" x2="621" y2="50"/></g>
<g stroke="#8a6d3b" stroke-dasharray="5 4" marker-end="url(#st-a)"><line x1="275" y1="135" x2="104" y2="84"/><line x1="405" y1="135" x2="309" y2="84"/></g>
</svg>
<figcaption>
图 1：统计显著性与不确定性主题的单元地图。前四个单元沿抽样区间、配对检验、多重比较与报告规范递进，第五单元以题目参数与信息量连接抽样与配对。
</figcaption>
</figure>

阅读顺序为 1→2→3→4→5；第 5 单元可在掌握第 1、2 单元后并行阅读，它解释“锚题省题但区间更宽”“自适应选题破坏配对”等约束。

## 在技术演进主线中的位置

完整演进见 [模型与 Agent 评估演进主线](story:ev.eval)。HELM 类多指标评测让分数成为跨任务语言，但多为点估计；[Adding Error Bars to Evals](source:errorbars-2024)（2024 预印本）把分数视为带误差的估计量并主张报告区间，[BetterBench](source:betterbench-2024)（NeurIPS 2024 Spotlight，会议）给出基准审计与报告最佳实践；随后 [tinyBenchmarks](source:tinybenchmarks-2024)（ICML 2024，会议）用 IRT 与锚题减少题量，Deep CAT（Psychometrika 2026，期刊）探索自适应测试，[Leaderboard Illusion](source:leaderboard-illusion-2025)（2025 预印本）揭示排行榜访问不对称与选择偏差。主线张力是**样本效率 vs 测量效度、可比 vs 自适应、名次 vs 区间决策**；相关区分延伸至 [长上下文评估](topic:ev.eval.context) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

## 先修、关联主题与岗位路径

硬先修是 [模型评估与统计推断](topic:fnd.ml.statistics)（重点 [Bootstrap 与经验分布](unit:fnd.ml.statistics.bootstrap)、[假设检验与多重比较](unit:fnd.ml.statistics.hypothesis-multiple)），指标口径见 [指标族、聚合方式与校准](unit:ev.eval.theory.metrics)。研究设计中的效应量、功效与方差分解归 [统计推断与效应量](topic:ev.res.stats)；本主题只讲基准评测中的题目/运行/种子/裁判抽样。污染与私有留出归 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；评测工程归 [评测工程、版本化与可复现性](unit:ev.eval.theory.repro)。岗位对应 [AI 评估与安全工程师](path:eval-safety) 核心阶段、[大模型算法研究员](path:researcher) 进阶，以及 [RAG 与搜索算法工程师](path:rag-search)、[数学与 AI 基础理论](path:foundations) 的评测统计需求。

## 学习路线与学习成果

**评估工程师路线**：1→2→3→4，再做第 5 单元；**研究者路线**：4→3→5→1→2；**Agent/RAG 路线**：1→2→5，重点处理多轮/动态环境的聚类、种子与不同题集可比性。完成后应具备三条可观察能力：①以题目、运行与标注者为抽样单元推导标准误与 bootstrap 区间，解释样本量、题目方差与解码随机性对精度的影响；②区分独立与配对设计，选择配对 bootstrap、McNemar 或置换检验并报告差值区间；③实施 BH/Bonferroni 校正，分析排行榜选择偏差与方差分解，按效应量、功效、种子与原始输出规范报告。附加能力是用 IRT/锚题/CAT 的信息量与测量不变性语言评估样本效率与公平性争议。

## 研究前沿与开放问题

前沿包括：①**误差棒与报告**（[Error Bars](source:errorbars-2024)，2024 预印本）：哪些随机性应设为随机效应、聚类与多重比较如何统一；②**心理测量与自适应**（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024；[Deep CAT](source:deep-cat-2025)，Psychometrika 2026；[Fairness-IRT](source:fairness-irt-2024)，2024 预印本；[IRT for AI Safety](source:irt-safety-2026)，2026 预印本）：单维性、局部独立与参数不变性是否成立，CAT 选择偏差与曝光泄露如何校准；③**排行榜治理**（[Leaderboard Illusion](source:leaderboard-illusion-2025)，2025 预印本；[BetterBench](source:betterbench-2024)，NeurIPS 2024 Spotlight）：排名差异中多少来自能力、多少来自访问不对称与多版本提交；④**裁判可靠性**（[PAC-Bayes 裁判界](source:lamb-2026-pacbayes-llm-judges)，2026 预印本）：非 iid、先验与分布漂移下的界如何转化为部署证据。开放问题另有固定题集 vs 超总体框架、层级方差传播、选择感知推断、跨群体测量不变性与安全严重度建模的外部效度。

## 单元阅读顺序与检查方式

顺序为 **1→2→3→4→5**；第 5 单元可在第 2 单元后并行。检查：第 1 单元复算 $n=1000,p=0.824$ 的 SE/区间、250×4 题的 DEFF 与 $n=10$ 的 bootstrap 区间；第 2 单元从 $a=360,b=70,c=40,d=30$ 算出 McNemar 与差值区间并解释重采样索引；第 3 单元对 10 个 p 值手算三种校正、算出 $45\times8\times2=720$ 的族与 5 模型并列；第 4 单元完成 2×5×2 方差分解、由 $\Delta=0.03,\sigma_D=0.35$ 求 80% 功效题量；第 5 单元算 2PL/3PL 信息量、由目标 SE 反推题量并解释 DIF 数值例。边界自检：单分数停在 1，同题两模型进 2，多渠道比较/榜单进 3，效应量与报告进 4，锚题/CAT 进 5；通用研究统计转向 [统计推断与效应量](topic:ev.res.stats)，污染与动态换题转向 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)。
