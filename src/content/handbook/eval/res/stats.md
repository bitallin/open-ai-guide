---
uid: ev.res.stats
kind: topic
title: 统计推断与效应量
description: 把观测差异与随机噪声分开：报告点估计与置信区间、选择合适检验、计算效应量与功效、控制多重比较与选择偏差，并在层级评测与 AI 裁判设计下判断差异是否超出噪声与选择。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“模型 A 比 B 高 0.8 个百分点，算赢吗？”“$p=0.04$ 是否说明方法有效？”“跑了 20 个种子挑最好结果，显著性还能信吗？”“固定裁判版本、温度设为 0，为什么判词还会翻转？”“$p>0.05$ 能不能说两模型等效？”这五个问题分别对应估计、检验、多重性与选择偏差、层级方差与裁判噪声、等效性判断。它们共同的根源是：**统计推断不是在数字后面补一个 $p$ 值，而是把观测差异还原为带抽样结构、随机来源与选择机制的估计量，再判断差异是否超出噪声、是否重要、能否外推。**

本主题是[科学研究方法与实验理论](branch:ev.res)方向中“数据说了什么”的方法核心：上游有[研究问题、假设与可证伪性](topic:ev.res.method)与[对照实验、消融与混杂](topic:ev.res.experiment)负责设计公平比较，本主题负责从不完整、带噪、层级嵌套且经过多次选择的观测中提取可复核的结论；下游的[可复现性与实验管理](topic:ev.res.repro)保证这些结论能被重做，[元科学、泄漏与科研诚信](topic:ev.res.integrity)处理选择性报告、发表偏倚与科研失信，[小规模实验与规模化外推](topic:ev.res.scaling)把统计不确定性延伸到缩放外推。本主题不重新定义 accuracy、F1、pass@k 或校准等指标（归[评估理论、指标与基准设计](topic:ev.eval.theory)与[指标族、聚合方式与校准](unit:ev.eval.theory.metrics)），也不重复 bootstrap/检验的纯数学推导（归[模型评估与统计推断](topic:fnd.ml.statistics)）；它讲这些工具在 ML/LLM 研究设计中**何时成立、如何选择、如何报告、何时失效**。

学完本主题，你应能：

1. 为一个评测/实验写出抽样框、样本单元、标准误与置信区间，区分抽样不确定性（CI 覆盖）与系统偏差（选择、污染、测量偏差）。
2. 根据数据结构选择配对/独立检验、McNemar、配对 t、Welch、ANOVA、置换或 Wilcoxon，核查独立性、方差齐性、分布与顺序效应，并解释 $p$ 值不是 $H_0$ 为真的概率。
3. 计算 Cohen's $d$、Hedges' $g$、$d_z$、$\eta^2/\omega^2$、$R^2$、风险差、相对提升与胜率差；进行事前功效/精度规划，拒绝事后功效，区分主次终点与 SESOI/ROPE。
4. 控制多模型、多种子、多指标、多子组及裁判聚合选择带来的多重比较与赢家诅咒；用多宇宙/规格曲线报告分析选择的稳健性，用 TOST/贝叶斯区间判断等效。
5. 分解题目、运行/种子、提示/解码、裁判与数据版本等方差分量，设计配对/分层/层级 bootstrap、AI 裁判重复与随机化/平衡设计，并回答“差异是否超出选择与噪声”。

## 知识树：五个单元的分工与单元地图

五个单元按“如何估计 → 如何检验 → 差异多大/需要多少样本 → 多次选择怎么办 → 把方差、选择、裁判与等效性统一进设计”组织。它们不是并列清单：第 1 单元定义估计量与不确定性，第 2 单元给出检验与其假设，第 3 单元把“显著”转换为效应量与设计规划，第 4 单元处理比较族与选择偏差，第 5 单元把前述内容整合为层级评测的方差分解、多宇宙与裁判聚合框架。

| 顺序 | 知识单元 | 回答的核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [估计、标准误与置信区间](unit:ev.res.stats.estimate) | 一个分数有多准？ | 抽样模型、SE/CI、非正态指标 bootstrap、配对/整群/分层重采样、方差来源概览；检验与决策归后四单元 |
| 2 | [假设检验、p 值与常见检验](unit:ev.res.stats.test) | 数据与“无差异”有多不相容？ | $p$ 值定义、检验选择与假设、McNemar/配对 t/Welch/ANOVA/置换/Wilcoxon、序贯/批次设计入口；效应量/样本量归第 3 单元 |
| 3 | [效应量、统计功效与样本量](unit:ev.res.stats.effect) | 差异多大、值得检测吗？需要多少样本？ | $d$/$g$/$d_z$、$\eta^2/\omega^2$、$R^2$、风险差/相对提升/胜率差、功效与精度公式、事后功效批判、主次终点与 ROPE |
| 4 | [多重比较、选择偏差与等效性检验](unit:ev.res.stats.multiple) | 试了很多次/挑了很多规格后还能信吗？ | FWER/FDR、Bonferroni/Holm/BH、赢家诅咒与选择偏差、TOST/贝叶斯区间、多宇宙与裁判聚合选择 |
| 5 | [评估方差分解、多宇宙分析与稳健推断](unit:ev.res.stats.variance) | 差异是否超出所有选择与噪声？ | 方差分量/ICC/DEFF/有效样本、层级与配对 bootstrap、失败运行、分层报告、AI 裁判顺序/批次/聚合、多宇宙与 ROPE 统一设计 |

<figure class="theory-figure">
<svg viewBox="0 0 820 260" role="img" aria-labelledby="rst-title rst-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rst-title">统计推断与效应量五单元结构图</title>
<desc id="rst-desc">上排从左到右是估计与区间、假设检验、效应量与功效、多重比较与等效性，箭头依次连接；下排是评估方差分解、多宇宙分析与稳健推断，通过虚线连向上排四个单元，表示它综合方差、检验、效应量与选择空间。底部横条列出贯穿问题：抽样单元、效应量、选择空间、方差分量与 ROPE。</desc>
<defs><marker id="rst-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="14" width="184" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="18" y="36" font-weight="700">1 估计与置信区间</text><text x="18" y="52" font-size="9" fill="#586779">抽样单元 · SE · bootstrap</text><text x="18" y="66" font-size="9" fill="#586779">配对/整群 · 偏差分离</text>
<rect x="212" y="14" width="184" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="222" y="36" font-weight="700">2 假设检验与 p 值</text><text x="222" y="52" font-size="9" fill="#586779">McNemar · t/ANOVA</text><text x="222" y="66" font-size="9" fill="#586779">置换 · Wilcoxon · 假设</text>
<rect x="416" y="14" width="184" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="426" y="36" font-weight="700">3 效应量与功效</text><text x="426" y="52" font-size="9" fill="#586779">d · η² · ω² · R² · 胜率差</text><text x="426" y="66" font-size="9" fill="#586779">样本量 · MDES · 主次终点</text>
<rect x="620" y="14" width="192" height="62" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="630" y="36" font-weight="700">4 多重比较与等效性</text><text x="630" y="52" font-size="9" fill="#586779">FWER/FDR · 赢家诅咒</text><text x="630" y="66" font-size="9" fill="#586779">多宇宙 · TOST/ROPE</text>
<rect x="160" y="112" width="500" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="172" y="134" font-weight="700">5 评估方差分解、多宇宙分析与稳健推断（综合）</text>
<text x="172" y="152" font-size="9" fill="#586779">方差分量与有效样本 · 层级/配对 bootstrap · 失败运行 · 分层与标准化 · AI 裁判顺序/批次/聚合 · ROPE</text>
<rect x="8" y="190" width="804" height="30" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="209" font-size="10" fill="#586779">贯穿问题：抽样结构 → 不确定性 → 效应量与重要差异 → 多次选择与裁判噪声 → 差异是否超出选择与噪声</text>
<rect x="8" y="226" width="804" height="26" rx="7" fill="#eef6f4" stroke="#057465"/>
<text x="20" y="243" font-size="9" fill="#586779">可观察成果：复算 SE/CI 与 McNemar · 做功效/精度与 MDES 规划 · 校正 FWER/FDR 与做 TOST · 分解方差与报告多宇宙/裁判设计</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#rst-arr)">
<path d="M192 45 H208"/><path d="M396 45 H412"/><path d="M600 45 H616"/>
</g>
<g stroke="#5b4b9a" stroke-width="1.3" stroke-dasharray="5 4" fill="none" marker-end="url(#rst-arr)">
<path d="M100 112 L100 80"/><path d="M304 112 L304 80"/><path d="M508 112 L508 80"/><path d="M712 112 L712 80"/>
</g>
</svg>
<figcaption>图 1：统计推断与效应量主题的五单元结构。上排依次为估计与区间、假设检验、效应量与功效、多重比较与等效性，下排综合单元以虚线汇合四者，底部横条给出贯穿问题与可观察成果。</figcaption>
</figure>

阅读顺序建议为 1→2→3→4→5；第 5 单元也可在读完 1、2 后与 3、4 并行阅读，但完整掌握方差分量、选择空间与等效性需要前三单元的标准误、效应量/功效和多重比较基础。若带着具体问题阅读，可按“区间太宽/不知道标准误→1；想知道该用什么检验→2；差异多大/样本不够→3；看很多指标/模型/裁判→4；要做排行榜或裁判方差分解→5”跳读。

## 在技术演进主线中的位置

在 [科学研究方法与实验理论主线](story:ev.res)中，本主题承接“问题背景—理论基础—早期方法—核心瓶颈—当前主流”的统计推断脉络。早期 NLP/ML 论文常以单次分数比较模型；经典统计提供了 bootstrap（[Efron, 1979](source:efron-1979)，同行评议，The Annals of Statistics）与效应量报告实践（[Lakens, 2013](source:lakens-2013)，同行评议，Frontiers in Psychology），[ASA 关于 p 值的声明](source:asa-pvalue-2016)（2016，权威学会声明）则反对机械使用 $0.05$ 阈值。2018 年 [The Hitchhiker's Guide to Testing Statistical Significance in NLP](source:dror-2018)（ACL 2018，同行评议会议论文）把配对重采样、显著性检验与报告问题带进 NLP 社区；在可复现性危机与预注册、多宇宙分析、复现审计的推动下，统计报告从“有没有 $p<0.05$”转向“效应量、区间、方差分解、选择空间与等效性”。

进入 LLM 评测阶段，统计对象本身发生三方面变化：其一，**评测被显式视为抽样实验**，[Adding Error Bars to Evals](source:errorbars-2024)（2024，预印本）主张把题目视为超总体抽样并给出误差分析与实验规划公式；其二，**指标/设计选择成为多重性来源**，[One Model Many Scores](source:multiverse-analysis-2024)（FAccT 2024 同行评议）用多宇宙分析显示评估决策组合会大幅改变同一模型的公平性/性能分数；其三，**AI 裁判成为带方差的测量仪器**，[Pinned and Still Unstable](source:judge-verdict-variance-2026)（2026，预印本）报告固定温度 0 的裁判仍出现逐题翻转与相邻名次不可区分，[Trustworthy Method Comparison with AI Judges](source:judge-aggregation-2026)（2026，预印本）处理顺序/批次/聚合效应，[心理测量视角的裁判研究](source:psychometric-judge-2026)（AACL-IJCNLP 2026，同行评议）揭示总分一致与题目级残差难度一致并不相同；[Evaluation Power for Large Language Models](source:evaluation-power-2026)（2026，预印本）则把数据源与比较结构本身纳入功效分析。本主题的核心判断是：**LLM 研究的进步不是报告更多小数位或更多榜单名次，而是把抽样结构、效应量、选择空间、裁判噪声与等效性判据写清楚，使结论可复算、可反驳、可累积。**

## 先修、关联主题与岗位路径

**硬先修**是 [模型评估与统计推断](topic:fnd.ml.statistics)（抽样、bootstrap、假设检验、多重比较与校准的数学），重点包括 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)、[假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple) 与 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)。指标定义与分母口径见 [指标族、聚合方式与校准](unit:ev.eval.theory.metrics)，评测工程与版本化见 [评测工程、版本化与可复现性](unit:ev.eval.theory.repro)。

**关联主题**：本主题与 [对照实验、消融与混杂](topic:ev.res.experiment) 互为表里——后者设计对照与预算匹配，前者从数据估计效应并控制假阳性；与 [研究问题、假设与可证伪性](topic:ev.res.method) 共享“预注册—主终点—竞争假设”的确认/探索区分；与 [可复现性与实验管理](topic:ev.res.repro) 共享种子、配置与运行记录，并在 [可复现性审计、确定性推理与能耗核算](unit:ev.res.repro.audit) 中处理非确定性与审计；与 [元科学、泄漏与科研诚信](topic:ev.res.integrity) 在 p-hacking、HARKing、选择性报告与发表偏倚上交叉（[可疑研究实践、选择性报告与发表偏倚](unit:ev.res.integrity.qrp)）；与 [文献阅读、综述与证据分级](topic:ev.res.literature) 在效应量累积与元分析/发表偏倚上衔接（[证据综合、元分析与异质性](unit:ev.res.literature.synthesis)）；与 [小规模实验与规模化外推](topic:ev.res.scaling) 在缩放拟合不确定性与代理指标波动上衔接。**评测方向的对应**：[统计显著性与不确定性](topic:ev.eval.stats) 处理基准评测中的题目/解码抽样与排行榜配对比较，[LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 处理裁判偏差与校准，[评估理论、指标与基准设计](topic:ev.eval.theory) 处理构念、指标与基准生命周期；本主题只讲研究设计与统计推断框架，不重复其指标定义与 IRT/心理测量模型（见 [项目反应理论、题目标定与自适应测试](unit:ev.eval.stats.adaptive)）。安全评估中的攻击成功率区间与红队功效见 [安全与红队评估](topic:ev.eval.safety)。

**岗位路径**：本主题是 [大模型算法研究员](path:researcher) 的核心“研究流程与科学交付”能力，也是 [AI 评估与安全工程师](path:eval-safety) 研究质量与证据、[对齐与可解释性研究员](path:alignment-research) 评估方法，以及 [数学与 AI 基础理论](path:foundations) “评估、因果与科学方法”阶段的必修统计基础；对 [大模型预训练工程师](path:pretraining)、[大模型后训练工程师](path:posttraining)、[强化学习工程师](path:rl) 与 [大模型数据工程师](path:data)，它是设计公平实验、解读评测结果与避免过拟合榜单的门槛能力。

## 学习路线与学习成果

**路线 A（系统顺序）**：先读 [估计、标准误与置信区间](unit:ev.res.stats.estimate) 建立“分数是估计量”的观念，再读 [假设检验、p 值与常见检验](unit:ev.res.stats.test) 学会按数据结构选检验并核查假设；用 [效应量、统计功效与样本量](unit:ev.res.stats.effect) 把显著转换为效应量与事前规划；用 [多重比较、选择偏差与等效性检验](unit:ev.res.stats.multiple) 处理多模型/多指标/多种子/多规格与 TOST；最后用 [评估方差分解、多宇宙分析与稳健推断](unit:ev.res.stats.variance) 把各层方差、裁判聚合、多宇宙与 ROPE 组织成统一设计。

**路线 B（问题驱动）**：报告“提升 0.8 个百分点”不知真假 → 1；不知道该用 t、McNemar 还是置换 → 2；有人说“效应显著但只有 0.2pp”→ 3；从 20 个种子/8 个指标中挑出最好 → 4；排行榜/裁判/重复运行方差与等效性 → 5。

**路线 C（审稿与审计）**：先读 2、4 检查 $p$ 值与检验族，再读 3 检查效应量/功效/主终点，最后读 5 检查方差分解、裁判设计与多宇宙；若涉及污染或选择性报告，转 [元科学、泄漏与科研诚信](topic:ev.res.integrity)。

完成本主题后，应具备四项可观察能力：① 能把一个模糊的“模型更好”改写成带抽样单元、估计量、检验、效应量与不确定性的可复算陈述；② 能为给定噪声结构计算/规划样本量、MDES 与等效性所需精度，并解释为何事后功效无信息；③ 能对多次比较、多种子/指标/子组/裁判聚合设计校正与稳健性报告，识别赢家诅咒；④ 能设计包含方差分解、配对/分层 bootstrap、裁判重复与随机化、多宇宙与 ROPE 的评测/研究方案，并指出其失效边界。

## 研究前沿与开放问题

2024–2026 年的相关前沿集中在三层：

- **评测作为实验的统计框架**：[Adding Error Bars to Evals](source:errorbars-2024)（预印本，2024）系统化误差棒、模型比较与实验规划；[Evaluation Power for Large Language Models](source:evaluation-power-2026)（预印本，2026-12）进一步比较展示数据与成对比较的评估功效，显示数据源与比较结构影响统计优势且随任务/裁判变化。
- **选择空间与多宇宙**：[One Model Many Scores](source:multiverse-analysis-2024)（FAccT 2024 同行评议）把设计/评估决策组合成多宇宙网格，显示同一模型分数对规格高度敏感，并讨论“公平性黑客”；这要求把多宇宙/规格曲线与预注册主规格结合，而不是事后挑显著规格。
- **多重比较实现与报告（2024，官方文档）**：[statsmodels: Multiple comparisons](source:statsmodels-multipletests) 给出 Bonferroni、Holm、BH 等校正的常用实现与参数，可作为复算与工程参考；它是实现文档而非研究证据，检验族定义、依赖假设与研究目的仍需按第 4 单元论证。
- **AI 裁判方差与聚合设计**：[Pinned and Still Unstable](source:judge-verdict-variance-2026)（预印本，2026-09）报告固定温度 0 的云端裁判判词翻转（平均约 5%、接近样本约 40%）与相邻名次不可区分（约 1/5–3/4）；[Trustworthy Method Comparison with AI Judges](source:judge-aggregation-2026)（预印本，2026-10）用马尔可夫 GLMM 分析顺序/批次/聚合效应与 Williams 方设计；[Evaluating LLM-as-a-Judge Beyond Score Alignment](source:psychometric-judge-2026)（AACL-IJCNLP 2026 同行评议）用多面 Rasch 模型揭示总体一致不等于残差难度一致。这些工作共同把“裁判噪声/设计效应”从脚注提升为主分析对象。

**开放问题**：① 多层交叉评测（题目×运行×提示×裁判×批次×版本）的方差分量估计与报告标准仍不统一，小样本下方差分量区间/截断问题待解；② 多宇宙规格集合的合理边界、相关规格的错误率控制以及多宇宙与预注册/独立验证的制度衔接仍有争议；③ AI 裁判噪声下限能否通过确定性服务、重复/异族裁判、平衡顺序或改 rubric 显著降低，跨平台跨任务的因果分解尚缺；④ 准确率差、胜率差、评分 $d$ 与 pass@k 等不同尺度的“最小实际重要差异”（ROPE/SESOI）缺乏任务无关常模，需按部署成本与风险设定；⑤ 序贯查看、动态题集、模型更新与失败/非随机缺失下的有效推断与等效性判定仍在发展；⑥ 预注册/多宇宙/完整报告与 LLM 研究快速迭代之间存在制度张力，如何在不扼杀探索的前提下区分探索性与确认性证据，是方法学与出版规范共同面对的挑战。以上结论均按来源标注证据类型；预印本结果与其特定平台/模型/任务条件不可直接写成普适常数。

## 单元阅读顺序与检查方式

**推荐顺序**：1→2→3→4→5。各单元均包含定义/符号、推导机制、手算示例、对比表、伪代码、误区与前沿；第 5 单元综合前四单元，应在掌握标准误、检验选择、效应量/功效与多重比较/TOST 后阅读。若时间有限，最低路径是“1 + 2 + 4 的 TOST/多重比较部分 + 5 的方差分解与裁判设计部分”，第 3 单元可按需回查。

**自检方式**（每项均应能独立复算或写出反驳）：① 给定 $n=500$ 的配对二值表 $a=380,b=34,c=15,d=71$，写出 McNemar 校正统计量、$p$ 值、差值与配对区间，并解释独立检验为何改变结论；② 给定两组各 25 个观测、均值差 4、合并 SD 8，计算 $d$、Hedges $g$、95% CI 与功效，说明“有效应但不显著”的含义；③ 给定 $n=10$ 个按升序的 $p$ 值，手算 Bonferroni/Holm/BH 的拒绝集合，并在 ROPE $\pm1$pp、差值 0.4pp、SE 0.85pp 下判断 TOST 是否支持等效；④ 给定 $Q=500,R=4,MS_B=0.182,MS_W=0.030$，计算 $\hat\sigma_Q^2$、ICC、DEFF、$n_{\mathrm{eff}}$ 与 SE，并说明若将运行从 4 增至 16 的收益；⑤ 指出一个 AI 裁判排行榜在顺序、批次、重复、聚合、多模型比较上至少五处多重性/设计问题，并给出随机化、重复、层级 bootstrap/GLMM 与预注册主规格的改进方案。
