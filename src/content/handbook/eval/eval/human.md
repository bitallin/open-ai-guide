---
uid: ev.eval.human
kind: topic
title: 人评、标注一致性与盲评
description: 把开放生成的人类判断当作可设计、可校准、带误差的测量：覆盖量表与 rubric、Cohen/Fleiss κ/ICC/BT 一致性、盲评与位置/长度控制、众包/专家成本与实践偏差。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

开放生成没有唯一答案，人类判断常被当作质量参照；但“找人打分”不是免费真值。同一回答会因标注者刻度、顺序、长度与格式得不同分数；换成众包后样本量增加，结论却可能因人群与筛选翻转；例如某示意配置下自动裁判与人总体一致率 78%，困难切片仅 60%。本模块把**人评当作一项带误差、受设计与人群影响的测量**。学完应能：

1. 选择点wise/成对/排序量表，写出含维度、锚点与边界案例的 rubric，并设计培训、试标与黄金题校准。
2. 计算并解释 Cohen/Fleiss κ、加权 κ、ICC 与 BT/Elo，诊断低一致的来源。
3. 设计隐藏身份、AB/BA 双向交换、控制长度/格式/拒答并分层报告的盲评协议，识别 Arena 类平台的抽样与治理偏差。
4. 用 MSE、设计效应与信度衰减比较众包/专家方案，设计质控与抽检，说明样本高效人评的边界。

## 知识树：四个单元的分工

表 1 给出四个单元的边界：测量对象 → 可复现性 → 采集过程控制 → 现实约束与人群。

| 顺序 | 知识单元 | 回答的问题 | 不覆盖 |
| --- | --- | --- | --- |
| 1 | [评测量表与任务设计](unit:ev.eval.human.protocol) | 点wise/成对/排序各测什么？rubric、锚点、培训与黄金题如何设计？样本高效人评如何选任务？ | κ/ICC 公式、盲化与人群成本 |
| 2 | [一致性度量：Cohen/Fleiss kappa 与分歧诊断](unit:ev.eval.human.agreement) | 如何算 κ/ICC/BT？低一致如何区分题目歧义、标准缺失与标注者？ | 量表设计、顺序随机化与治理 |
| 3 | [盲评、位置与随机化控制](unit:ev.eval.human.blind) | 隐藏什么、如何交换 A/B、如何控制长度/格式/拒答？Arena 如何聚合与治理？ | κ/ICC 推导、众包质检与成本 |
| 4 | [众包、专家评估与实践偏差](unit:ev.eval.human.practice) | 众包/专家如何按成本—偏差—方差取舍？如何质控与分层？自动相关性如何衰减？ | 量表、一致性与盲法细节 |

<figure class="theory-figure">
<svg viewBox="0 0 720 140" role="img" aria-labelledby="human-map-title human-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="human-map-title">人评、标注一致性与盲评四单元结构</title>
<desc id="human-map-desc">量表与任务设计通向一致性度量，再到盲评与随机化，最后到众包与专家实践偏差；共享区间、人群、混杂、成本与治理约束。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="14" width="160" height="54" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="18" y="40">1 量表与任务设计</text>
<text x="18" y="58" font-size="9" fill="#586779">点wise / 成对 / rubric / 校准</text>
<rect x="190" y="14" width="160" height="54" rx="8" fill="#f4f1ea" stroke="#8a6a2f"/>
<text x="200" y="40">2 一致性度量</text>
<text x="200" y="58" font-size="9" fill="#586779">κ / ICC / α / BT-Elo</text>
<rect x="372" y="14" width="160" height="54" rx="8" fill="#eef3f8" stroke="#3b5b7a"/>
<text x="382" y="40">3 盲评与随机化</text>
<text x="382" y="58" font-size="9" fill="#586779">身份盲 / AB-BA / 混杂</text>
<rect x="554" y="14" width="158" height="54" rx="8" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="564" y="40">4 众包与专家</text>
<text x="564" y="58" font-size="9" fill="#586779">成本 / 质控 / 人群分层</text>
<line x1="168" y1="41" x2="188" y2="41" stroke="#586779" stroke-width="1.5"/>
<line x1="350" y1="41" x2="370" y2="41" stroke="#586779" stroke-width="1.5"/>
<line x1="532" y1="41" x2="552" y2="41" stroke="#586779" stroke-width="1.5"/>
<text x="20" y="102" font-size="10" fill="#586779">共享约束：区间 · 人群权重 · 混杂控制 · 成本 · 平台治理</text>
<text x="20" y="122" font-size="10" fill="#586779">输出：带区间的人评证据 · 可复现协议 · 人群与成本披露</text>
</g>
</svg>
<figcaption>图 1：四个单元从量表与任务设计出发，经一致性度量与盲评控制，落到众包/专家实践与偏差治理。</figcaption>
</figure>

单元 1 定义量、题、rubric 与标注者；单元 2 把评分转成一致性与偏好强度；单元 3 控制呈现偏差；单元 4 把设计放回成本、人群与质控约束。建议按 1→2→3→4 阅读；线上诊断可从“排名翻转”跳至单元 4，再回查 1、3。

## 在技术演进主线中的位置

在 [模型与 Agent 评估演进主线](story:ev.eval) 中，本主题位于“开放生成的质量测量”阶段。MT-Bench 与 Chatbot Arena（[MT-Bench](source:mtbench-2023)，同行评议，NeurIPS 2023 Datasets and Benchmarks；[Chatbot Arena](source:arena-2024)，同行评议，ICML 2024）用多轮问题、专家投票与匿名成对投票把人类偏好变成可聚合数据。随后 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 以低成本扩展评测，但仍以人评协议为参照。2024–2025 年的样本高效人评（[MAD Competition](source:sample-efficient-human-eval-2024)，ACL 2025；arXiv 2024 预印本）用主动选择与 Elo 在较少标注下恢复排名；[The Leaderboard Illusion](source:leaderboard-illusion-2025)（预印本，2025）显示数据访问、私有测试与采样不对称会扭曲榜单。

## 先修、关联与岗位路线

**先修**：[评估理论、指标与基准设计](topic:ev.eval.theory) 与 [模型评估与统计推断](topic:fnd.ml.statistics)。**相关**：[LLM 裁判](topic:ev.eval.judge) 讲自动裁判偏差与校准，本主题提供人类校准参照；[生成质量评估](topic:ev.eval.generation) 讲忠实性/事实性任务；[统计显著性与不确定性](topic:ev.eval.stats) 与 [对照实验、消融与混杂](topic:ev.res.experiment) 提供区间、抽样与外推。**岗位**：后训练工程师（[posttraining](path:posttraining)）设计/审计偏好数据与人评；评估与安全工程师（[eval-safety](path:eval-safety)）核心是评估方法与人类校准；对齐研究员（[alignment-research](path:alignment-research)）用可复现人评验证监督；应用工程师（[llm-app](path:llm-app)）在质量门禁中分层人评。

## 学习路线与学习成果

**路线 A（系统学习）**：1 量表与任务设计 → 2 一致性度量 → 3 盲评与随机化 → 4 众包、专家与实践偏差。**路线 B（线上诊断）**：若“换标注面板后结论翻转”，先查单元 4 的人群构成与筛选，再查单元 3 的位置/长度混杂，最后回查单元 1 的 rubric 与校准；若“标注者互相打架”，从单元 2 的混淆矩阵/ICC 与题目分层入手。**路线 C（研究复现）**：结合 [统计推断](topic:fnd.ml.statistics) 与 [对照实验](topic:ev.res.experiment) 设计抽样与预注册。

可观察成果：① 能写可复现量表/rubric 与校准方案；② 能独立计算并解释 κ/Fleiss κ/ICC/BT/Elo 并诊断低一致；③ 能设计含盲化、AB/BA、混杂控制与人群分层的协议并指出治理风险；④ 能在预算下比较众包/专家方案并说明样本高效设计的代表性边界。

## 研究前沿与开放问题

前沿有三组张力。**规模与偏差**：Arena 式匿名投票扩展偏好规模，但位置、长度、格式偏差与自选择用户、模型池变动仍在（[Chatbot Arena](source:arena-2024)，ICML 2024；[Fair Evaluators](source:fair-evaluators-2023)，ACL 2024；[Judging the Judges](source:judging-the-judges-2025)，AACL-IJCNLP 2025）。**效率与代表性**：MAD 类设计用主动选择在少量判断上恢复排名（[MAD Competition](source:sample-efficient-human-eval-2024)，ACL 2025；arXiv 2024），但主动样本偏向高差异题，需随机审计。**治理与证据等级**：[Leaderboard Illusion](source:leaderboard-illusion-2025)（2025 预印本）指出私有测试、选择性披露与数据访问不对称扭曲榜单；[EvalSafetyGap](source:evalsafetygap-2026)（2026 预印本综述，373 项研究，待同行评议）把评估与安全失效放进“代理—目标偏离”框架；[LLM 裁判综述](source:llm-judge-survey-2024)（arXiv 2024 预印本；另有 2026 期刊版）强调可靠性仍是开放问题。

开放问题：可追责标注者面板与披露；跨语言测量不变性；主动选择与自适应评测的无偏估计；rubric、偏好与裁判的误差模型。

## 单元阅读顺序与检查方式

1. [评测量表与任务设计](unit:ev.eval.human.protocol)：能否区分点wise/成对/排序的信息与偏差，写出锚点、边界案例与样本量方案？
2. [一致性度量](unit:ev.eval.human.agreement)：能否从混淆矩阵算 κ、从多人表算 Fleiss κ、从 ANOVA 算 ICC(2,1)、从胜率算 BT/Elo？
3. [盲评、位置与随机化控制](unit:ev.eval.human.blind)：能否算 AB/BA 双向胜率与位置/长度/拒答混杂，设计猜模型检查？
4. [众包、专家评估与实践偏差](unit:ev.eval.human.practice)：能否算成本—偏差—方差、设计质控与抽检、解释信度衰减并按任务/人群分层？

完成标准：能独立复算四个单元手算示例；给定“人评结论翻转”案例，10 分钟内提出排查顺序（人群与筛选 → 位置/长度/拒答 → 题目歧义/标准 → 样本量与区间）；能在给定预算与目标总体下选择众包/专家/混合 + 样本高效方案并说明边界。

