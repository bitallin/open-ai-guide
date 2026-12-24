---
uid: fnd.ml.statistics
kind: topic
title: 模型评估与统计推断
description: 围绕“模型是否真的更好”建立评估统计的完整框架：从数据划分与重采样，到假设检验与多重比较，再到指标选择、概率校准与代价敏感决策。
order: 5
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

训练损失下降、验证分数提高、基准榜单上升，并不自动等于模型在真实部署中更好。一次评估至少受到五类随机性或偏差影响：训练/测试样本的抽样波动，数据划分与重复样本造成的泄漏，交叉验证或重采样引入的相关性，研究者反复选择模型/阈值/指标带来的选择性偏差，以及测试集被复用、被预训练语料污染或与部署分布不一致。**本模块的核心问题因此不是“怎么算一个指标”，而是：如何构造可信的评估过程，量化观测差异的不确定性，区分统计显著、实际重要与决策有用。**

具体而言，本模块要回答四个递进问题：

1. **评估数据从哪里来、如何划分？** 训练集、验证集与测试集各承担什么职责；$k$ 折交叉验证如何在有限数据上平衡训练与评估；分层、分组、时间序列与嵌套划分如何避免依赖结构导致的乐观偏差。
2. **统计量的不确定性如何估计？** 当指标是 AUC、F1、中位数或最大误差等难以解析求导的量时，如何用经验分布重采样（bootstrap）估计标准误、偏差与置信区间，以及何时会失效。
3. **两个模型/多个模型的差异是否超出随机波动？** 如何选择配对 t、McNemar、Wilcoxon、Friedman/Nemenyi 等检验，如何报告效应量与置信区间，如何在多重比较、等价/非劣性检验与预注册框架下控制假阳性。
4. **不同指标与概率输出意味着什么？** 混淆矩阵、精确率/召回率/F1、ROC-AUC 与 PR-AUC 各自衡量什么；如何定义并评估概率校准（可靠性图、Brier、ECE、proper scoring rule、温度缩放）；如何按代价选择阈值并给出指标置信区间。

学完本模块，你应能设计一条从数据划分到指标报告的完整评估链，能识别并修复常见统计陷阱，能在论文或技术报告中判断一个“提升”是否可信，并为基准比较、A/B 实验与模型发布决策提供统计依据。先修是 [概率论与统计推断](topic:fnd.math.probability) 与 [学习理论与泛化](topic:fnd.ml.learning)；相关应用方向包括 [统计推断与效应量](topic:ev.res.stats)、[统计显著性与不确定性](topic:ev.eval.stats) 与 [训练实践](topic:fnd.dl.training)。分布偏移下的评估与校正、LLM 评测协议、NLP 文本生成指标分别由 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)、[评估理论、指标与基准设计](topic:ev.eval.theory) 与 [NLP 任务与评估](topic:fnd.nlp.tasks) 负责，本模块只提供统计方法与接口。

## 知识单元与知识树

本模块由 4 个知识单元构成，顺序对应评估流程的四个环节：**先有可信的评估数据与划分，再谈重采样不确定性；先能构造区间与检验，再谈指标与校准如何服务决策。** 四个单元不是可以互相替代的清单，而是层层依赖的分析链：

| 单元 | 核心问题 | 关键工具 | 主要边界 |
| --- | --- | --- | --- |
| [训练/验证/测试划分与交叉验证](unit:fnd.ml.statistics.splits-cv) | 评估数据如何独立于训练？有限数据如何轮换训练与评估？ | 留出法、$k$ 折/分层/分组/时间序列/嵌套 CV、Nadeau–Bengio 方差修正、泄漏诊断 | 不展开重采样分布与检验；偏移下的评估协议归 [分布偏移主题](topic:fnd.ml.shift) 与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic) |
| [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap) | 如何估计非线性统计量的标准误、偏差与置信区间？ | 经验分布、bootstrap 标准误、偏差修正、百分位/基本/学生化/BCa 区间、分层/成对/聚类/块重采样 | 不负责数据划分设计和假设检验体系；贝叶斯后验与 MCMC/VI 归 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) |
| [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple) | 观测差异是否超出随机波动？如何控制搜索带来的假阳性？ | p 值、两类错误、功效、配对 t、McNemar、Wilcoxon、Friedman/Nemenyi、效应量、Bonferroni/Holm/BH/BY、等价/非劣性检验、预注册 | 不定义指标与概率校准；实验设计流程见 [对照实验、消融与混杂](topic:ev.res.experiment) |
| [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration) | 指标对应什么错误代价？概率输出可信吗？阈值如何选？ | 混淆矩阵、P/R/F1、ROC/PR、Brier/log loss/proper scoring、可靠性图、ECE、温度缩放、代价阈值、指标区间 | 分布偏移、OOD/选择性预测与长尾归 [分布偏移主题](topic:fnd.ml.shift)；BLEU/ROUGE 等 NLP 指标归 [NLP 任务与评估](topic:fnd.nlp.tasks) |

<figure class="theory-figure">
<svg viewBox="0 0 680 190" role="img" aria-labelledby="stat-map-title stat-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="stat-map-title">模型评估与统计推断的四个环节</title>
<desc id="stat-map-desc">评估链条从左到右依次为：数据划分与交叉验证产生独立无泄漏的评估估计；重采样估计标准误与区间；假设检验与多重比较判断模型差异；指标、校准与代价决策把统计结果转化为选择。箭头表示结果向下游传递，也允许根据下游问题返回修改上游设计。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="14" y="48" width="140" height="68" rx="8" fill="#e8eff4" stroke="#8aa0b3"/>
<text x="30" y="74">① 数据划分</text>
<text x="30" y="94">与交叉验证</text>
<path d="M160 82 H188" stroke="#586779" stroke-width="2" marker-end="url(#sarrow)"/>
<rect x="194" y="48" width="140" height="68" rx="8" fill="#dce8e5" stroke="#8aa0b3"/>
<text x="210" y="74">② 自助法与</text>
<text x="210" y="94">重采样估计</text>
<path d="M340 82 H368" stroke="#586779" stroke-width="2" marker-end="url(#sarrow)"/>
<rect x="374" y="48" width="140" height="68" rx="8" fill="#e8eff4" stroke="#8aa0b3"/>
<text x="390" y="74">③ 假设检验与</text>
<text x="390" y="94">多重比较</text>
<path d="M520 82 H548" stroke="#586779" stroke-width="2" marker-end="url(#sarrow)"/>
<rect x="554" y="48" width="116" height="68" rx="8" fill="#dce8e5" stroke="#8aa0b3"/>
<text x="568" y="74">④ 指标、校准</text>
<text x="568" y="94">与代价决策</text>
<path d="M610 122 V154 H84 V122" stroke="#8a6d1f" stroke-width="1.6" fill="none" stroke-dasharray="5 4" marker-end="url(#sarrow)"/>
<text x="190" y="172" font-size="12" fill="#6b5417">根据新问题/新数据回到上游重新设计评估</text>
</g>
<defs><marker id="sarrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：四个单元构成的评估链。每个下游结论都依赖上游设计；例如指标置信区间依赖划分与重采样是否保留了正确的依赖结构，而假设检验的配对方式取决于数据划分是否真正独立。

</figcaption>
</figure>

知识树还包含两条跨单元主线。第一条是**不确定性主线**：CV 折间相关（单元 1）→ bootstrap/重采样分布（单元 2）→ 标准误、p 值与置信区间（单元 3）→ 指标置信区间与校准曲线（单元 4）；任何一环把相关样本当独立，下游的区间都会过窄、p 值都会过小。第二条是**选择与决策主线**：训练/验证/测试分工与嵌套 CV（单元 1）→ 在独立数据上评估被选模型（单元 2–3）→ 阈值、代价与校准（单元 4）；研究者自由度与多重比较控制贯穿其中。两条主线在“模型是否真的更好、改进是否值得部署”处汇合。

## 技术演进与跨领域关联

在 [机器学习与优化理论的技术演进](story:fnd.ml) 中，评估方法经历了三个阶段。早期统计决策与模式识别主要依赖独立留出集与解析置信区间；随后交叉验证、bootstrap、置换检验与非参数检验成为模型选择的常规工具，Demšar（2006）针对多数据集分类器比较提出 Friedman/Nemenyi 与 Wilcoxon 建议（[Demšar 2006](source:demsar-2006)），Nadeau 与 Bengio（2003）针对 CV 折间相关提出方差修正（[Nadeau & Bengio 2003](source:nadeau-bengio-2003)）。进入深度学习与基础模型时代，评估数据规模急剧增大、模型反复迭代、基准被广泛共享，研究者自由度和测试集复用使统计显著性本身受到质疑：美国统计学会 2016 年关于 p 值的声明强调不能把 $p<0.05$ 当作结论的全部证据（[ASA 2016](source:asa-pvalue-2016)），Miller（2024）则把 LLM 评估重新表述为超总体抽样问题，为评估分数加上误差棒（[Miller 2024](source:errorbars-2024)，预印本）。这条演进线说明：评估统计不是附属步骤，而是决定“哪些改进能被相信”的方法层。

跨领域关联可以按“提供方法—使用场景”定位：

- 与 [概率论与统计推断](topic:fnd.math.probability)：后者提供分布、估计量与集中不等式；本模块把估计理论用于风险估计、重采样区间、检验统计量与指标均值，不重复概率论推导。
- 与 [学习理论与泛化](topic:fnd.ml.learning)：后者从假设类容量、稳定性与 PAC-Bayes 给出期望风险的界；本模块从数据层面估计风险、比较模型与构造校准/代价指标。两者在实际论文中常被混谈，边界在于“理论保证”与“有限样本的评估操作”。
- 与 [优化理论](topic:fnd.ml.optimization) 和 [训练实践](topic:fnd.dl.training)：学习率、批量、种子与训练轮次会影响评估波动；单元 3–4 的配对检验与置信区间需要把这些随机性来源纳入配对单位与分层结构。
- 与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)：本模块定义指标、校准与代价阈值，并指出先验偏移如何改变 PR 与校准；偏移分类、重要性加权、不变性、OOD 检测、选择性预测与长尾学习由相邻主题负责，不在本模块重复推导。
- 与 [评估理论、指标与基准设计](topic:ev.eval.theory)、[统计显著性与不确定性](topic:ev.eval.stats)、[统计推断与效应量](topic:ev.res.stats)：本模块提供一般统计工具（划分、重采样、检验、校准），这些主题负责 LLM 基准、评测协议、实验设计与效应量在研究与工程流程中的落地；应用示例应回链本模块，避免重复定义。
- 与 [NLP 任务与评估](topic:fnd.nlp.tasks)：BLEU、ROUGE 等具体文本生成指标属于 NLP 任务主题；本模块提供指标的一般统计性质、置信区间与校准视角，不替代其定义与语料级讨论。
- 与 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) 及 [因果推断与因果机器学习](topic:fnd.ml.causal)：前者负责后验推断、MCMC/VI/GP/BNN 与贝叶斯可信区间（与本模块频率派覆盖区间含义不同）；后者负责识别因果效应，本模块的检验与校准工具为其估计步骤提供统计基础，但不替代因果识别假设。

## 学习路线与学习成果

推荐按单元 1 → 2 → 3 → 4 的顺序学习。单元 1 建立评估数据的独立性；单元 2 用重采样把不确定性量化；单元 3 把不确定性与差异检验、多重比较结合；单元 4 把这些统计工具落到具体指标、概率校准与代价决策。若读者已有概率统计基础、只想解决当前问题，可按“数据有泄漏 → 单元 1；指标是 AUC/F1 需要区间 → 单元 2；比较多个模型/数据集 → 单元 3；阈值、校准与不平衡指标 → 单元 4”跳转，但应至少浏览各单元的反例与边界部分。学习时建议每个手算示例自己复算一遍，并用一个真实小数据集重做“划分—重采样—检验—指标/校准”的完整流程。

可观察的学习成果：

1. **评估设计与诊断**：给定一个数据场景（含时间、分组、类别不平衡或重复样本），能选择划分方案与评估单位，指出泄漏来源，并写出嵌套交叉验证或分组/时间序列验证流程。
2. **不确定性量化**：能对一个非线性指标给出 bootstrap 置信区间，解释百分位、基本与 BCa 区间差异，识别小样本、重尾、依赖数据与非光滑统计量的失效，并说明何时使用成对/分层/聚类/块重采样。
3. **模型比较与统计推断**：能在配对测试、二元逐题比较、多数据集多模型比较、与基线比较等场景选择正确检验，给出效应量、置信区间与多重比较校正，并说明等价/非劣性检验与预注册的作用。
4. **指标与决策**：能从混淆矩阵推导 P/R/F1、ROC/PR 与 MCC，解释类别不平衡下 PR 与 ROC 的差异，推导 proper scoring rule 与 Brier 分解，使用可靠性图、ECE、温度缩放与代价阈值设计可执行决策，并报告指标置信区间。
5. **批判性阅读**：能审读一篇论文或技术报告中的评估部分，指出测试集复用、重复样本、种子相关、指标口径、多重比较与校准缺失等风险，并提出可复现的改进方案。

## 研究前沿与开放问题

本模块对应的 [方向研究前沿](branch:fnd.ml) 中，统计学相关的工作集中在以下方向：

- **评估误差棒与可信区间。** Miller（2024）把语言模型评估视为从题目超总体抽样，给出误差棒、配对比较与实验规划公式，并强调聚类与方差缩减（[Miller 2024](source:errorbars-2024)，预印本）。它延续了 2020 年代对“benchmark 分数没有置信区间”的批评，但预印本中的具体方差公式、对动态/自适应基准的适用性仍需独立复核与扩展。
- **不确定性量化与校准度量。** 深度模型在分布内外的校准、覆盖率与选择性风险度量仍缺乏统一口径；Gillis 与 Trappenberg（2026）的综述比较了多种 UQ 方法与评测指标，强调数据集、模型规模与偏移条件会改变结论（[Gillis & Trappenberg 2026](source:uncertainty-uq-2026)，预印本）。开放问题包括多分类/生成任务的校准定义、有限样本 ECE 的偏差、子群校准与公平性、以及校准与代价决策的联合评估。
- **从 proper scoring rule 到风险证书。** Lamb 等（2026）用改进的 PAC-Bayes 压缩界为 LLM 裁判的安全分类风险提供非空洞证书，并覆盖 Brier 等损失（[Lamb et al. 2026](source:lamb-2026-pacbayes-llm-judges)，预印本）。这把本模块的 proper scoring rule/校准指标与 [学习理论中的 PAC-Bayes](unit:fnd.ml.learning.pac-bayes) 连接起来；其结论受模型、数据分布、参数化与先验选择影响，外推到其他模型与偏移场景仍需验证。
- **多模型/多基准评估的统计协议。** 经典分类器比较建议（Friedman/Nemenyi、Wilcoxon/Holm，[Demšar 2006](source:demsar-2006)）假设数据集独立且比较设计平衡；在基础模型多任务、多提示、多随机种子、多裁判的评估中，样本呈层级相关，检验与多重比较校正需要更新。如何为层级/聚类数据定义有效自由度、如何控制可选停止与自适应分析、如何报告所有尝试与负面结果，都是开放问题，也与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic) 和 [统计显著性与不确定性](topic:ev.eval.stats) 的实践规范直接相关。
- **基准污染与测试集失效。** 当测试题出现在预训练语料中、或测试集被反复用于选模，任何统计区间与 p 值都无法修复数据偏差；“独立同分布抽样”的前提本身不成立。如何检测污染、构造动态/私有基准、在不可比条件下做稳健比较，是评估统计与评测工程共同面对的挑战（参见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)）。

## 单元阅读顺序与检查方式

建议阅读顺序与检查点如下：

1. **单元 1 — 数据划分与交叉验证**：能否说清训练/验证/测试职责，识别重复样本、分组泄漏、时间泄漏与预处理泄漏；推导选择偏差与 Nadeau–Bengio 修正；为一个时间序列或分组数据设计无泄漏验证。若不能解释“为什么 CV 折间不能当独立样本”，不要进入单元 3。
2. **单元 2 — 自助法与重采样估计**：能否手算均值 bootstrap SE 与中位数离散分布；解释百分位/基本/BCa 区间与 $z_0,a$ 的作用；为聚类/时间序列/成对模型选择重采样单位；说明重尾、非光滑与计算成本下的失败情形。
3. **单元 3 — 假设检验与多重比较**：能否从配对数据选择 t/McNemar/Wilcoxon/Friedman/Nemenyi；手算 McNemar 与 Holm/BH 示例；区分 p 值、置信区间、效应量与等价检验；说明可选停止、测试集复用与多重比较为何会破坏结论。
4. **单元 4 — 指标、校准与分布偏移**：能否从混淆矩阵计算 P/R/F1/MCC，解释 ROC 与 PR 在类别不平衡下的不同行为；推导 Brier properness 与可靠性–区分度–不确定性分解；设计校准检查与温度缩放；按代价选阈值并报告指标区间；明确分布偏移、选择性预测与 NLP 指标的边界。

每个单元应完成自测题中的概念题、推导/计算题与设计题；若能不看公式表重建关键推导、把方法迁移到一个新场景（如 LLM 评估或类别极不平衡的医疗筛查），再进入下一单元。结构完整性可用 `node scripts/theory-report.mjs` 检查，但真正的检验是能否在真实评估报告中识别并修正统计错误。与相邻主题的衔接：数据偏移下的评估协议见 [统计显著性与不确定性](topic:ev.eval.stats) 与 [评估理论、指标与基准设计](topic:ev.eval.theory)，实验设计见 [对照实验、消融与混杂](topic:ev.res.experiment)，NLP 生成指标见 [NLP 任务与评估](topic:fnd.nlp.tasks)，分布偏移与 OOD/选择性预测见 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)。

## 参考资料

- Trevor Hastie, Robert Tibshirani, Jerome Friedman, *The Elements of Statistical Learning*（2nd ed., 2009）：模型评估、交叉验证、ROC 与分类器比较的经典教材（[ESL](source:esl)）。
- Bradley Efron, *Bootstrap Methods: Another Look at the Jackknife*（The Annals of Statistics, 1979）：bootstrap 原始论文（[Efron 1979](source:efron-1979)）。
- Claude Nadeau, Yoshua Bengio, *Inference for the Generalization Error*（Machine Learning, 2003）：交叉验证方差与修正 t 检验（[Nadeau & Bengio 2003](source:nadeau-bengio-2003)）。
- Janez Demšar, *Statistical Comparisons of Classifiers over Multiple Data Sets*（JMLR, 2006）：多数据集分类器比较的检验建议（[Demšar 2006](source:demsar-2006)）。
- scikit-learn developers, *Metrics and scoring: quantifying the quality of predictions*（官方文档）：分类/回归指标与评分实现（[scikit-learn](source:scikit-eval)）。
- Evan Miller, *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations*（2024, arXiv 预印本）：LLM 评估误差棒与统计设计（[Miller 2024](source:errorbars-2024)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026, arXiv 预印本综述）：不确定性度量与校准评测（[Gillis & Trappenberg 2026](source:uncertainty-uq-2026)）。
