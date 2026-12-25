---
uid: ev.eval.benchmarks
kind: topic
title: 静态基准与能力测量
description: 把静态基准理解为对能力构念的带噪测量，梳理知识、推理、代码、事实与整体评估五条脉络的题库设计、饱和与污染机制、区间口径和审计边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

静态基准用一套预先固定的题目测量模型的知识、数学、代码、事实性与综合能力：同一批题、同一提示协议、同一评分规则，让不同模型可以低成本、可复现地比较。但固定题库很快遇到四类矛盾：题目公开后被训练数据吸收，分数混入记忆；前沿模型把容易题做到接近满分，区分度消失；答案抽取、提示格式与测试 oracle 改变分数，甚至翻转排名；题量、题目聚类与小众难题让区间的宽度远大于人眼关注的小数点。这个模块要回答的不是“哪个模型第一”，而是**一个基准分数到底测了什么、在什么条件下有效、错在哪里、如何用误差与审计语言报告**。

学完本主题，你应能：

1. 区分知识广度、数学推理、代码生成与修复、事实性/真实性以及整体多指标评估五种构念，并为具体部署任务选择合适的基准族。
2. 推导准确率与猜测校正、答案抽取率、pass@k、F-score、F1@K、区间与聚类设计效应等关键口径，独立复算各单元的手算示例。
3. 识别饱和、模板敏感、测试覆盖不足、标准答案错误/过时、数据污染与排行榜选择偏差等失效模式，说明每种失效破坏了哪条假设。
4. 依据 HELM 式多场景多指标协议、BetterBench 审计清单与区间报告规则，写出可复现、可审计的静态评测报告，并说明结论不能外推到什么范围。

## 知识树：五个单元的分工与边界

本模块按“题库与构念 → 评分与误差 → 边界与审计”组织五个单元，分别覆盖知识、推理、代码、事实与整体评估：

| 顺序 | 单元 | 核心问题 | 代表基准 | 与相邻单元的分工 |
| --- | --- | --- | --- | --- |
| 1 | [知识广度基准：MMLU、ARC 与 BIG-bench](unit:ev.eval.benchmarks.knowledge) | 选择题库如何定义学科知识与任务多样性？选项数、猜测与饱和如何改变分数？ | MMLU、ARC、BIG-bench、MMLU-Pro、GPQA、HLE | 讲知识题库结构、猜测校正、学科聚类与饱和；不展开数学、代码与事实性题库 |
| 2 | [数学与多步推理：GSM8K、MATH 与 BBH](unit:ev.eval.benchmarks.reasoning) | 应用题、竞赛题与思维链评测如何计分？模板变体与解析规则如何影响结论？ | GSM8K、MATH、BBH、GSM-Symbolic、FrontierMath、HLE | 讲答案抽取、配对检验、模板聚类与数学难度；不重复思维链机制（归 `core.reasoning.cot`） |
| 3 | [代码与软件工程：HumanEval、MBPP 与 SWE-bench](unit:ev.eval.benchmarks.code) | 可执行测试如何取代文本相似度？pass@k、弱测试与仓库级 harness 如何影响解决率？ | HumanEval、MBPP、SWE-bench、SWE-bench Verified、LiveCodeBench、Terminal-Bench、SWE-Bench Pro | 讲测试 oracle、采样估计、仓库级评测与时间切分；不展开 Agent harness 实现（归 `agt.harness.eval`） |
| 4 | [事实性基准：TruthfulQA 与 SimpleQA](unit:ev.eval.benchmarks.fact) | 如何分开测“知道、不知道与错误自信”？长文事实性、标注分歧与弃答如何度量？ | TruthfulQA、SimpleQA、LongFact/SAFE、FaithBench、AbstentionBench | 讲事实性/真实性基准构造、答案核验、校准/弃答口径；不重复 FActScore 指标推导（归 `ev.eval.generation.factuality`） |
| 5 | [整体评估：HELM 的多场景多指标设计](unit:ev.eval.benchmarks.holistic) | 如何在一个协议下比较多模型、多场景、多指标？排行榜名次有多少是噪声与制度？ | HELM、BetterBench、Leaderboard Illusion、Adding Error Bars to Evals | 讲整体协议、覆盖矩阵、指标权衡、排行榜不确定性与审计；不重复前四单元的题库细节与统计公式 |

五个单元不是五份“基准清单”，而是一条测量链：单元 1 与 2 处理选择题与自由回答的**答案正确性**，单元 3 把答案变成可执行补丁与测试，单元 4 把“正确”扩展为真实性、信息量、校准与弃答，单元 5 回到系统层：相同协议下多场景多指标、误差与排行榜治理。越往后，评测单位越复杂、oracle 越可能自带误差，对外推范围的限制也越强。

<figure class="theory-figure">
<svg viewBox="0 0 820 360" role="img" aria-labelledby="bench-map-title bench-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="bench-map-title">静态基准与能力测量五个单元的结构</title>
<desc id="bench-map-desc">五个单元从左到右依次为知识广度、数学推理、代码工程、事实性、整体评估。每格上方是代表基准，下方是测量要点；底部贯穿一条共同测量带，包含题库抽样、猜测与饱和、污染与记忆、评分 oracle 与区间审计。</desc>
<defs><marker id="bench-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="24" width="148" height="122" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="46" font-weight="700">1 知识广度</text>
<text x="20" y="64" font-size="9" fill="#586779">MMLU · ARC · BIG-bench</text>
<text x="20" y="80" font-size="9" fill="#586779">MMLU-Pro · GPQA · HLE</text>
<text x="20" y="104" font-size="9" fill="#586779">选项与猜测 · 饱和</text>
<text x="20" y="120" font-size="9" fill="#586779">学科聚类 · 题目污染</text>
<rect x="168" y="24" width="148" height="122" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="180" y="46" font-weight="700">2 数学与多步推理</text>
<text x="180" y="64" font-size="9" fill="#586779">GSM8K · MATH · BBH</text>
<text x="180" y="80" font-size="9" fill="#586779">GSM-Symbolic</text>
<text x="180" y="96" font-size="9" fill="#586779">FrontierMath · HLE</text>
<text x="180" y="116" font-size="9" fill="#586779">答案抽取 · 配对检验</text>
<text x="180" y="132" font-size="9" fill="#586779">模板聚类 · 小样本区间</text>
<rect x="328" y="24" width="148" height="122" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="340" y="46" font-weight="700">3 代码与软件工程</text>
<text x="340" y="64" font-size="9" fill="#586779">HumanEval · MBPP</text>
<text x="340" y="80" font-size="9" fill="#586779">SWE-bench · Verified</text>
<text x="340" y="96" font-size="9" fill="#586779">LiveCodeBench</text>
<text x="340" y="112" font-size="9" fill="#586779">Terminal-Bench · Pro</text>
<text x="340" y="130" font-size="9" fill="#586779">pass@k · 测试 oracle</text>
<rect x="488" y="24" width="148" height="122" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="500" y="46" font-weight="700">4 事实性基准</text>
<text x="500" y="64" font-size="9" fill="#586779">TruthfulQA · SimpleQA</text>
<text x="500" y="80" font-size="9" fill="#586779">LongFact/SAFE</text>
<text x="500" y="96" font-size="9" fill="#586779">FaithBench</text>
<text x="500" y="112" font-size="9" fill="#586779">AbstentionBench</text>
<text x="500" y="130" font-size="9" fill="#586779">F-score · F1@K · 弃答</text>
<rect x="648" y="24" width="164" height="122" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="660" y="46" font-weight="700">5 整体评估</text>
<text x="660" y="64" font-size="9" fill="#586779">HELM 多场景多指标</text>
<text x="660" y="80" font-size="9" fill="#586779">BetterBench 审计</text>
<text x="660" y="96" font-size="9" fill="#586779">Leaderboard Illusion</text>
<text x="660" y="112" font-size="9" fill="#586779">Error Bars 区间</text>
<text x="660" y="130" font-size="9" fill="#586779">选择偏差 · 披露</text>
<path d="M158 86 L166 86" stroke="#586779" stroke-width="1.5" marker-end="url(#bench-map-arr)"/>
<path d="M318 86 L326 86" stroke="#586779" stroke-width="1.5" marker-end="url(#bench-map-arr)"/>
<path d="M478 86 L486 86" stroke="#586779" stroke-width="1.5" marker-end="url(#bench-map-arr)"/>
<path d="M638 86 L646 86" stroke="#586779" stroke-width="1.5" marker-end="url(#bench-map-arr)"/>
<rect x="8" y="170" width="804" height="46" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="22" y="190" font-weight="700">共同测量问题</text>
<text x="22" y="207" font-size="9" fill="#586779">题库抽样与聚类 · 猜测与饱和 · 污染与记忆 · 评分 oracle 与测试覆盖 · 答案抽取与标准答案核验 · 区间、配对与多重比较 · 排行榜选择与审计</text>
<rect x="8" y="232" width="252" height="80" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.2"/>
<text x="22" y="252" font-weight="700">构念与题库</text>
<text x="22" y="270" font-size="9" fill="#586779">测什么？题型与选项数</text>
<text x="22" y="286" font-size="9" fill="#586779">难度分布与饱和</text>
<text x="22" y="302" font-size="9" fill="#586779">公开/私有与版本</text>
<rect x="284" y="232" width="252" height="80" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.2"/>
<text x="298" y="252" font-weight="700">评分与误差</text>
<text x="298" y="270" font-size="9" fill="#586779">答案抽取 / 测试 oracle / 裁判</text>
<text x="298" y="286" font-size="9" fill="#586779">随机猜测 / 误放行 / 标注分歧</text>
<text x="298" y="302" font-size="9" fill="#586779">标准答案错误与时效</text>
<rect x="560" y="232" width="252" height="80" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.2"/>
<text x="574" y="252" font-weight="700">报告与治理</text>
<text x="574" y="270" font-size="9" fill="#586779">区间 / 配对 / 多重比较</text>
<text x="574" y="286" font-size="9" fill="#586779">多场景多指标与缺失</text>
<text x="574" y="302" font-size="9" fill="#586779">排行榜选择、访问与审计</text>
<path d="M134 314 V330 H284" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M410 314 V330 H560" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
</g>
</svg>
<figcaption>图 1：静态基准与能力测量由知识、数学推理、代码工程、事实性四个题库型单元和整体评估单元组成；它们共享抽样、饱和、污染、评分 oracle、标准答案核验与报告治理等测量问题。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [模型与 Agent 评估演进主线](story:ev.eval) 中，静态基准对应评估从“单任务指标”走向“系统化协议”的主干。

**问题背景（单指标时代）。** 早期 NLP 与 ML 用分类准确率、翻译 BLEU、问答 EM 等单一任务指标衡量模型；随着任务扩张，研究者发现单指标既不能覆盖泛化、鲁棒性与安全，也难以比较不同模型设定，于是需要回答“测什么、用什么任务、如何聚合”的系统性问题。这个阶段的局限是任务与指标碎片化，缺少统一的构念、协议与统计不确定性认识。

**早期方法（静态基准的主干）。** MMLU 测学科知识（[MMLU](source:mmlu-2020)，ICLR 2021，同行评议会议）。其后续扩展 MMLU-Pro（[MMLU-Pro](source:mmlu-pro-2024)，NeurIPS 2024，会议论文）增加题量与十选项；GSM8K 与 MATH 测数学推理，HumanEval 与 MBPP 测代码，BIG-bench 覆盖多样任务，TruthfulQA 测真实性与常见误解。固定题库、统一提示与自动评分让跨模型比较变得便宜、可复现，推动了排行榜与快速迭代。这个阶段的局限也在如今显现：公开题库很快被训练数据吸收，题目饱和、领域偏英语、格式敏感与任务捷径开始削弱测量；GPQA（[GPQA](source:gpqa-2023)，COLM 2024，同行评议会议；2023 arXiv 预印本）、HLE（[Humanity's Last Exam](source:hle-2025)，2025 预印本）与 FrontierMath 等难题基准正是对饱和与污染的直接回应。

**方法分化（静态基准的边界）。** 评估随后分化为多条并行路线：静态基准 vs 动态抗污染评估（见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)）；人工盲评 vs LLM-as-a-Judge（见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)）；单轮生成指标 vs Agent 终态/pass^k 评测（见 [Agent 与多轮任务评估](topic:ev.eval.agent)）；通用能力榜 vs 领域与安全专项评估（见 [安全与红队评估](topic:ev.eval.safety)）。每条路线在标准化程度、成本、真实性与可解释性之间交换，不能互相替代。静态基准的位置因此很清楚：它提供低成本、可复现、可对照的基础测量，但**必须用区间、污染审计与多指标报告说明其有效范围**，不能把单次分数或榜单名次当作真实能力。

## 先修、关联与岗位路线

硬先修是 [评估理论、指标与基准设计](topic:ev.eval.theory)：其中 [构念、效度与可操作性定义](unit:ev.eval.theory.construct) 回答“测什么”，[指标族、聚合方式与校准](unit:ev.eval.theory.metrics) 给出准确率、区间、校准与饱和的基本口径，[基准生命周期、污染与设计原则](unit:ev.eval.theory.lifecycle) 与 [评测工程、版本化与可复现性](unit:ev.eval.theory.repro) 提供版本化与审计视角。统计检验与多重比较见 [统计显著性与不确定性](topic:ev.eval.stats)；思维链机制与忠实性分别见 [思维链与提示式推理](topic:core.reasoning.cot) 与 [推理边界与忠实性](topic:core.reasoning.limits)。

与相邻内容的边界：本主题只讲静态基准的题库、评分与测量有效性；数据污染检测、私有留出与时间切分协议、动态换题与自适应测试归 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；生成质量、事实性指标与幻觉检测的完整推导归 [生成质量评估](topic:ev.eval.generation)；人工评估与裁判偏差归 [人评、标注一致性与盲评](topic:ev.eval.human) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)；多模态能力的具体测量归 [多模态评估、偏差与安全](topic:core.mm.eval)，本主题只在知识基准的前沿延伸中提及多模态设置（如 [MMMU-Pro](source:mmmu-pro-2024)，ACL 2025 Main，会议论文）；Agent 执行、工具协议与可观测性归 [Harness 评估与可观测性](topic:agt.harness.eval)；产品门禁与在线评测归 [应用评估与质量门禁](topic:app.product.eval)。

岗位路径上，本主题是 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）的核心基础，也是 **大模型后训练工程师**（[大模型后训练工程师](path:posttraining)）在数据配方与模型迭代中的评测依据、**多模态算法工程师**（[多模态算法工程师](path:multimodal)）的评估基础、**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）选择任务基准的先修，以及 **对齐与可解释性研究员**（[对齐与可解释性研究员](path:alignment-research)）、**具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的先修知识。

## 学习路线与学习成果

**路线 A（系统学习）：1 → 2 → 3 → 4 → 5。** 先读 [知识广度基准](unit:ev.eval.benchmarks.knowledge)，掌握选择题库、猜测校正、饱和与题目污染；再读 [数学与多步推理](unit:ev.eval.benchmarks.reasoning)，理解自由回答的答案抽取、配对检验与模板聚类；接着读 [代码与软件工程](unit:ev.eval.benchmarks.code)，掌握 pass@k、测试 oracle、仓库级评测与时间切分；然后读 [事实性基准](unit:ev.eval.benchmarks.fact)，把正确性扩展为真实性、信息量、校准、标注分歧与弃答；最后读 [整体评估](unit:ev.eval.benchmarks.holistic)，用多场景多指标、区间与审计收束。

**路线 B（按问题查）。** 学科知识基准饱和或选项数要改 → 单元 1；数学分数对答案抽取/提示敏感、模板一换就掉 → 单元 2；代码 pass@k 与测试通过率不可信、仓库级分数混杂 harness → 单元 3；事实性基准报正确率但不知道模型是否“不知道自己不知道”、标准答案过时 → 单元 4；排行榜单指标掩盖安全/校准/鲁棒性、榜首是否靠选择与数据访问 → 单元 5。

**路线 C（研究与复现）。** 对每个基准分数追问：题库从哪里来、代表什么构念、选项/题型/答案格式是什么？评分 oracle 与标准答案如何验证？提示、few-shot、解码、答案抽取、版本与时间是什么？题目是否聚类、样本量多大、区间多宽、是否做多重比较与选择校正？污染与数据访问政策如何？把这些问题写进报告的版本清单。

学完本主题，应形成四类可观察能力：① **选择基准**——为给定任务选择知识/推理/代码/事实性/整体基准，并说明为何不能只报一个分数；② **复算口径**——独立复算猜测校正、答案抽取率、pass@k、F-score/F1@K、配对差值与聚类区间；③ **诊断失效**——识别饱和、模板敏感、测试覆盖不足、答案过时、污染与选择偏差，指出被破坏的假设；④ **写出可审计报告**——公开场景定义、指标族、统一协议、覆盖与缺失、误差区间、原始结果或可验证摘要与基准审计。

## 研究前沿与开放问题

前沿基准沿五条线推进，证据类型混杂，需分别标注：

- **知识广度：从饱和走向专家难题。** [MMLU-Pro](source:mmlu-pro-2024)（NeurIPS 2024，会议论文）用 12,032 道题、十选项与题目过滤提高区分度并降低提示敏感度；[GPQA](source:gpqa-2023)（COLM 2024，同行评议会议；2023 arXiv 预印本）用 448 道研究生级、Google 不可检索科学题（Diamond 子集 198 道）测专家边界；[Humanity's Last Exam](source:hle-2025)（2025 预印本）提供 2,500 道跨学科专家封闭题与私有留出。争议：专家题样本小、领域集中、成本与审计负担高；私有留出如何外部复核？难度的提升是否改变了原本的“知识广度”构念？
- **数学推理：模板敏感与研究级难度。** GSM-Symbolic（[GSM-Symbolic](source:gsm-symbolic-2024)，ICLR 2025，同行评议会议）指出数字变体与无关子句可使部分模型准确率大幅下降；[FrontierMath](source:frontiermath-2024)（2024 预印本）以数百道研究级原创题测前沿数学（论文报告前沿模型解出率低于 2%），但样本量小、区间宽。开放问题：如何以可复现方式规模化专家题？过程/证明评分与答案评分如何结合？
- **代码与软件工程：真实仓库与污染受限。** [LiveCodeBench](source:livecodebench-2024)（ICLR 2025，同行评议会议；2024 arXiv 预印本）按发布时间收集 400 道竞赛题并覆盖四类场景；[Terminal-Bench](source:terminal-bench-2026)（2026 预印本）用 89 个终端环境任务与执行测试评估长程操作；[SWE-Bench Pro](source:swe-bench-pro-2025)（2025 预印本）提供 1,865 道跨 41 个仓库的长程修复任务并划分公开/留出/商业集。开放问题：测试 oracle 的覆盖与公平性、Agent harness 与模型能力如何分离、私有/商业集如何审计、任务少导致区间宽如何解决？
- **事实性与弃答：知道、不知道与错误自信。** [SimpleQA](source:simpleqa-2024)（2024 预印本）用 4,326 道短答案题联合测正确率、校准与弃答；[Long-form factuality](source:longform-factuality-2024)（NeurIPS 2024，同行评议会议）提出 LongFact/SAFE 的原子事实核验与 F1@K；[FaithBench](source:faithbench-2024)（NAACL 2025，同行评议会议；2024 arXiv 预印本）揭示摘要幻觉的标注分歧与难例检测器局限；[AbstentionBench](source:abstentionbench-2025)（NeurIPS 2025，同行评议会议）发现推理微调平均使弃答下降约 24%。争议：标准答案时效与核验、自动核验器误差、标注分歧如何进入真值、弃答与过度拒答的权衡、短答案与长文事实性是否同一构念？
- **整体评估、审计与排行榜治理。** HELM（[HELM](source:helm-2022)，TMLR 2023，同行评议期刊；2022 arXiv 预印本）的 16 核心场景 ×7 指标 ×30 模型统一协议仍是范式；[BetterBench](source:betterbench-2024)（NeurIPS 2024 Spotlight，会议论文）以 46 项准则审计 24 个基准，发现多数不报告显著性且复现困难；[The Leaderboard Illusion](source:leaderboard-illusion-2025)（NeurIPS 2025 D&B，同行评议会议；2025 arXiv 预印本）分析排行榜的数据访问不对称、私有测试与选择性披露；[Adding Error Bars to Evals](source:errorbars-2024)（2024 预印本）主张报告区间与统计规划。开放问题：多指标是否/如何聚合？统一协议 vs 模型最佳提示？排行榜数据访问与提交次数如何披露？基准审计如何从清单走向外部效度证据？
- **指令遵循与可验证约束的静态扩展。** [IFBench](source:ifbench-2025)（NeurIPS 2025 Datasets and Benchmarks，会议论文）用 58 个新的、域外可验证输出约束评估精确指令遵循的泛化，并报告模型对少量旧约束过拟合、可验证奖励训练可改善；它属于综合能力/有用性方向的静态延伸，具体指标与开放生成质量归 [有用性、指令遵循与自动指标边界](unit:ev.eval.generation.helpfulness)，本主题不展开。

## 单元阅读顺序与检查方式

**阅读顺序。** 默认按 1 → 2 → 3 → 4 → 5 顺序阅读：先建立选择题、自由回答、可执行测试的评分直觉，再扩展到真实性/校准/弃答，最后进入多场景多指标与排行榜治理。若你的工作直接面向部署，可先读单元 4 与单元 5，再回读 1–3 作为题库说明；若从事代码 Agent，可先读单元 3，再读单元 2 的配对与模板聚类。

**检查方式。** 每读完一个单元，先不看笔记回答该单元“自测与面试追问”的 3–5 题，并至少独立复算一组手算示例：单元 1 的猜测校正与 GPQA 小样本区间、单元 2 的解析率翻转与模板设计效应、单元 3 的 pass@k 无偏估计与测试误放行后验、单元 4 的 F-score/高置信错误与弃答两侧、单元 5 的 HELM 覆盖单元与 30 模型选择偏差。再读单元末尾“覆盖检查与边界”，确认能说出本单元与相邻单元的边界：哪些话该在哪个单元说、哪些公式不重复。最后用本主题“学习成果”的四类能力对照：能否为一项具体部署任务选基准、复算口径、诊断失效并写出带场景定义、指标族、区间与审计的报告。若某题答不出，回到对应单元的定义、推导或误区部分，而不是只记结论。

**参考与延伸。** 本主题各单元末尾给出 3–8 条绑定来源。整体阅读上，[Evaluation Theory and Benchmark Design](topic:ev.eval.theory) 提供构念、指标、生命周期与复现框架，可先读；若关心基准在发布后如何被污染、如何做私有留出与动态更新，继续读 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；若关心裁判与人工评分，读 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 与 [人评、标注一致性与盲评](topic:ev.eval.human)。所有来源数字均带证据类型（预印本、同行评议、会议论文或技术报告），引用时应连同版本、题集、提示与评分口径一起保留。
