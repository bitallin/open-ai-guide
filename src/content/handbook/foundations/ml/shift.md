---
uid: fnd.ml.shift
kind: topic
title: 分布偏移、鲁棒性与 OOD 泛化
description: 建立协变量、标签、概念与子群偏移的统一分析框架，比较重要性加权、领域适应、不变性、OOD 检测、选择性预测与长尾学习的假设、算法与失败边界。
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

绝大多数监督学习理论默认训练样本与测试样本来自同一个分布，并独立同分布地抽样。真实部署却很少满足这个前提：医院换了一台成像设备，病理切片的颜色分布随之改变；电商训练数据中的热门商品远多于长尾商品，而线上流量构成可能完全不同；对话系统的用户问题从“查天气”漂移到“办理退款”，输入分布和意图条件分布都会变化；模型在训练集上把“草地背景”与“鸟”绑定，到了沙漠场景就暴露出伪相关。**训练与部署之间的分布不一致（distribution shift）不是边缘情况，而是模型可靠性失效最常见的来源之一。**

更麻烦的是，平均指标会掩盖这种失效。一个在 90% 样本上正确的模型，可能在 10% 的子群上接近随机；一个在清洗测试集上达到 95% 准确率的分类器，可能在罕见类别、换域样本或低置信输入上完全不可用。要处理这些问题，不能只记住“做域适应”或“加一个拒识阈值”，而必须回答四个层层递进的问题：

1. 训练分布与目标分布究竟在哪一部分发生了变化，哪些变化可以被数据识别？
2. 在给定假设下，怎样用重加权或特征对齐来校正，代价和失效条件是什么？
3. 当目标域没有标签或只有多个源域时，怎样学习跨域稳定、甚至因果不变的预测器？
4. 部署时怎样识别异常输入、弃权、给出有覆盖保证的预测集，并在类别极不均衡时评估尾部与子群？

本模块结束后，你应能：

- 用联合分布分解 $p(x,y)=p(x)p(y|x)=p(y)p(x|y)$ 区分协变量、标签、概念、子群与领域偏移，并判断从无标注目标域能否识别偏移类型；
- 推导重要性加权风险、领域差异界与 logit adjustment 公式，说明密度比估计、MMD/对抗对齐与不变风险最小化的成立条件；
- 解释 IRM、group DRO、VREx 的动机与优化困难，诊断负迁移、支持重叠不足和基准泄漏；
- 设计 OOD 检测、选择性预测与保形预测方案，说明校准、覆盖-风险权衡与边际覆盖保证的边界；
- 在长尾和子群场景下选择重采样、重加权、解耦训练或最差组目标，并用 per-class、最差组与校准指标报告结果。

先修是 [学习理论与泛化](topic:fnd.ml.learning)（总体风险、经验风险、假设类复杂度）与 [模型评估与统计推断](topic:fnd.ml.statistics)（指标、校准、置信区间与检验）。本模块与 [因果推断与因果机器学习](topic:fnd.ml.causal)、[表示学习与自监督](topic:fnd.ml.representation)、[AI 评估理论](topic:ev.eval.theory) 和 [后训练评估](topic:core.posttrain.eval) 相邻，但负责的是“偏移下的方法、假设与评估协议”，不重复因果识别、指标基础或具体模型训练配方。

## 知识单元与知识树

本模块由 5 个知识单元构成。它们不是一条严格的线性链，而是从同一个分布分解出发，分为“诊断—校正—训练原则—部署决策—类别不均衡”五个侧面：

| 单元 | 回答的核心问题 | 关键工具 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [分布偏移的类型、假设与可识别性](unit:fnd.ml.shift.taxonomy) | 究竟哪里变了，无标签时能判断吗？ | 联合分布分解、重要性权重、Ben-David 领域差异界、两样本检验 | 提供全模块的分类语言；不展开具体对齐算法 |
| [重要性加权、协变量偏移与领域适应](unit:fnd.ml.shift.correction) | 假设协变量偏移后，如何无偏校正或对齐特征？ | 密度比估计、KMM/uLSIF、MMD、CORAL、DANN、最优传输、测试时适应 | 讲“估计密度比/对齐边缘分布”；跨环境不变性交给下一单元 |
| [不变风险最小化、因果不变性与领域泛化](unit:fnd.ml.shift.invariance) | 没有目标数据时，怎样利用多环境学稳定预测器？ | 多环境风险、IRM/IRMv1、VREx、group DRO、因果不变性、领域泛化基准 | 讲“跨环境训练原则”；偏移类型判断回到 taxonomy |
| [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective) | 部署时怎样发现异常、拒答或给出有保证的预测集？ | 置信度与能量分数、Mahalanobis/KNN、校准、风险-覆盖曲线、保形预测 | 讲推理期决策与保证；校准指标基础在 statistics 单元 |
| [类别不平衡、长尾学习与子群公平性](unit:fnd.ml.shift.longtail) | 类别频率极端不均时，怎样训练和评估尾部与子群？ | 重采样/重加权、logit adjustment、解耦训练、per-class 与最差组指标 | 讲先验不均衡与子群风险；标签偏移的一般校正回到 correction |

<figure class="theory-figure">
<svg viewBox="0 0 760 260" role="img" aria-labelledby="shift-tree-title shift-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="shift-tree-title">分布偏移主题的知识树</title>
<desc id="shift-tree-desc">顶部是联合分布偏移的统一分类，向下分为校正、不变性与部署决策三条支线，底部汇聚到长尾与子群评估；右侧标注与因果、统计和评估主题的接口。</desc>
<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="240" y="16" width="280" height="44" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="380" y="43" text-anchor="middle">诊断：偏移类型与可识别性</text>
<rect x="40" y="100" width="200" height="48" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="140" y="120" text-anchor="middle">校正：加权与分布对齐</text>
<text x="140" y="138" text-anchor="middle">密度比 / MMD / DANN</text>
<rect x="280" y="100" width="200" height="48" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="380" y="120" text-anchor="middle">训练：不变性与域泛化</text>
<text x="380" y="138" text-anchor="middle">IRM / group DRO / VREx</text>
<rect x="520" y="100" width="200" height="48" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="620" y="120" text-anchor="middle">部署：OOD 与选择性预测</text>
<text x="620" y="138" text-anchor="middle">检测 / 拒识 / 保形覆盖</text>
<rect x="230" y="190" width="300" height="48" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="380" y="210" text-anchor="middle">长尾学习与子群公平性</text>
<text x="380" y="228" text-anchor="middle">重采样 / 重加权 / 尾部与最差组指标</text>
</g>
<g stroke="#586779" stroke-width="2" fill="none" marker-end="url(#arr)">
<path d="M330 60 L170 98"/>
<path d="M380 60 L380 98"/>
<path d="M430 60 L590 98"/>
<path d="M140 150 L320 188"/>
<path d="M380 150 L380 188"/>
<path d="M620 150 L440 188"/>
</g>
<g font-family="sans-serif" font-size="12" fill="#586779">
<text x="20" y="232">接口：因果识别 → fnd.ml.causal</text>
<text x="560" y="232">接口：指标与基准 → fnd.ml.statistics</text>
<text x="560" y="250">评估协议 → ev.eval.theory</text>
</g>
</svg>
<figcaption>

图 1：本主题的五个单元共享同一个分布分解：先诊断偏移，再选择校正、不变性训练或部署期决策，最后在长尾与子群设置下检验风险是否真正下降。

</figcaption>
</figure>

## 技术演进与跨领域关联

在 [机器学习与优化理论的技术演进](story:fnd.ml) 中，分布偏移从“统计学习的一个技术假设”逐渐变成“可信部署的核心问题”。早期工作把问题写成训练分布与测试分布不同时的风险估计，2009 年的《Dataset Shift in Machine Learning》系统整理了协变量偏移、标签偏移、概念偏移与重要性加权，当时的主要工具是密度比估计与加权经验风险。2010 年 Ben-David 等人把领域适应纳入假设类差异与标记不一致性的理论框架，指出仅对齐边缘分布并不足以保证目标风险。2016 年前后，深度学习的兴起让对抗领域适应、MMD/CORAL 特征对齐和最优传输对齐成为主流；2019 年 IRM 把多环境数据与因果不变性带入深度学习，引发对领域泛化原理的大量研究；2020 年前后 group DRO 与 WILDS 等真实世界基准凸显了子群最差表现和基准设计问题。推理期方面，温度缩放、能量/距离 OOD 检测、选择性预测和保形预测逐渐从“统计工具”变成部署流程的一部分；长尾学习则从重采样技巧发展为 logit adjustment、解耦训练和可解释的风险度量。2026 年的综述尝试把经典偏移、联邦学习、基础模型与世界模型中的偏移术语和适应方法重新统一（[Khan 与 Syed 2026](source:khan-2026-shift-survey)，arXiv 预印本综述）。

跨领域接口需要明确归属：

- **与 [因果推断与因果机器学习](topic:fnd.ml.causal)**：本模块讨论统计上的不变性与伪相关；识别“哪个特征导致标签”“反事实下什么会变”属于因果主题的图模型、识别假设与估计方法。不变性单元只使用因果不变性的直观与假设，不重复 do-演算与潜在结果推导。
- **与 [模型评估与统计推断](topic:fnd.ml.statistics)**：指标定义、校准指标（ECE、Brier）、bootstrap、置信区间与多重比较归 statistics；本模块讨论偏移下的加权风险、覆盖-风险曲线、保形覆盖保证与长尾评测设计，并引用相关单元而不是重讲基础定义。
- **与 [表示学习与自监督](topic:fnd.ml.representation)**：对比学习、掩码建模等目标属于表示学习；本模块只吸收“域不变表示”的结论与风险，说明对齐何时会删除标签信息。
- **与 [AI 评估理论](topic:ev.eval.theory) 和 [后训练评估](topic:core.posttrain.eval)**：基准污染、动态评估、评测统计显著性、LLM 评估协议归评估主题；本模块提供偏移分类、OOD 检测基准与长尾指标的方法层语言。
- **与 [数学与 AI 基础理论](path:foundations)**：本主题是基础路线中的“可信机器学习”环节，需要先用 [概率论与统计推断](topic:fnd.math.probability) 与 [学习理论与泛化](topic:fnd.ml.learning) 建立风险与估计量的语言。

## 学习路线与学习成果

建议先读单元 1，建立统一的分布分解与可识别性直觉，再按目标选择两条支线：做域适应、鲁棒训练或离线评估的读者走单元 2 → 3；做模型部署、安全与不确定性量化的读者走单元 4；无论哪条支线最后都读单元 5，因为类别不平衡与子群风险会与前面所有方法叠加。每个单元都配有可复算的数值例子、方法对比表和失效诊断；建议先自己推导公式，再核对正文。

完成本模块后，可观察的学习成果包括：

1. **偏移诊断能力**：给定源域与目标域数据描述，能写出联合分布分解，区分协变量、标签、概念、子群和领域偏移，并指出哪些量在无标签目标域可识别、哪些必须依赖额外假设。
2. **校正与训练选择能力**：能推导重要性加权风险与方差、MMD/CORAL/DANN 的目标函数或机制，解释负迁移与支持重叠；能用多环境风险说明 ERM、IRM、VREx、group DRO 的差别及失败条件。
3. **部署决策能力**：能设计 OOD 分数、校准流程、选择性预测阈值与保形预测集，解释校准、覆盖-精度权衡、边际覆盖与子群覆盖的差别，并选择合适的评测指标。
4. **长尾与子群评估能力**：能推导 logit adjustment 与重加权目标，区分重采样、重加权、解耦训练与最差组优化的代价，并用 per-class、最差组、校准指标报告结果，避免被平均准确率误导。

## 研究前沿与开放问题

2024 年以后，分布偏移研究的一个明显趋势是从“固定基准上的单一偏移”转向“基础模型、复合偏移与部署闭环”。当前可追溯的代表性方向包括：

- **统一术语与跨范式综述**。Khan 与 Syed 的 2026 年预印本综述把经典数据集偏移、联邦学习、基础模型与世界模型中的偏移分类、检测、校正和无标签性能估计放在同一框架下，强调偏移类型与因果可识别性的联系（[Khan 与 Syed 2026](source:khan-2026-shift-survey)，arXiv 预印本，尚未经过同行评议，具体结论应以原文和后续复现核对）。这反映出社区正在从“方法罗列”转向“假设—可识别性—评估协议”的统一语言。
- **无标签性能估计与可识别性检验**。协变量偏移的加权估计依赖支持重叠与密度比，标签偏移需要目标先验信息，概念偏移在只有无标签目标输入时原则上不可识别。如何设计可检验的假设、给出估计的不确定性区间，并在复合偏移下选择校正方法，仍是开放问题；2026 年综述也把无目标标签的性能估计列为核心挑战（[Khan 与 Syed 2026](source:khan-2026-shift-survey)）。
- **基础模型与评估可信度**。LLM 和多模态模型的训练数据、提示分布与用户流量都高度非平稳；偏移可能表现为长尾实体、语言/领域覆盖、工具接口或对抗输入。与此同时，评测本身存在抽样误差与基准污染，需要误差棒与配对统计（[Miller 2024](source:errorbars-2024)，arXiv 预印本），才能判断“域外提升”是否超过随机波动。如何把 OOD 检测、选择性预测、保形覆盖与长尾/子群评估接到真实部署的决策成本上，仍缺少统一协议。
- **方法争议而非定论**。IRM/领域泛化的很多结论来自特定基准与超参搜索；group DRO 在真实群体标注缺失时如何工作、长尾校正与校准如何兼得、测试时适应在非平稳流上是否安全，都没有普遍答案。阅读前沿结果时应同时查看数据划分、模型选择方式、基线调参预算与失败案例。

这些开放问题会在各单元展开：分类与可识别性见单元 1，校正与对齐失败见单元 2，不变性与基准争议见单元 3，OOD/选择性/覆盖见单元 4，长尾与子群公平见单元 5。

## 单元阅读顺序与检查方式

推荐顺序为 [单元 1](unit:fnd.ml.shift.taxonomy) → [单元 2](unit:fnd.ml.shift.correction) → [单元 3](unit:fnd.ml.shift.invariance) → [单元 4](unit:fnd.ml.shift.ood-selective) → [单元 5](unit:fnd.ml.shift.longtail)。单元 1 的分布分解和重要性权重是其余四个单元的公共语言；单元 2 的密度比与分布差异界会在单元 3 的不变性讨论中反复出现；单元 4 的校准与覆盖保证会与单元 5 的长尾校准、子群评估互相引用。若时间有限，至少应完成单元 1 与单元 4 的自测，因为“无标签不能识别概念偏移”和“保形预测只保证交换性下的边际覆盖”是最容易在部署中误用的两条边界。

自检分三层：第一层能复述定义、写出公式与反例；第二层能独立重算每个单元的手算示例，并解释每个假设在何时被破坏；第三层能针对一个真实系统（例如医院影像分类或 LLM 客服路由）给出偏移诊断、校正方案、OOD/拒识策略与长尾评估报告。写完后运行 `node scripts/theory-report.mjs` 检查结构，再对照各单元末尾的覆盖检查确认知识数据中的要点无遗漏。结构检查通过不等于论证正确，真正的标准是能否不看公式表重建推导并指出方法的失效条件。

## 参考资料

- Quiñonero-Candela、Sugiyama、Schwaighofer 与 Lawrence，*Dataset Shift in Machine Learning*（MIT Press，2009）：数据集偏移分类、重要性加权与领域适应的经典教材（[quinonero-candela-2009-dataset-shift](source:quinonero-candela-2009-dataset-shift)）。
- Ben-David 等，*A theory of learning from different domains*（Machine Learning，2010）：领域偏移的假设类差异界与标记不一致项（[ben-david-2010-domains](source:ben-david-2010-domains)）。
- Sugiyama、Suzuki 与 Kanamori，*Density Ratio Estimation in Machine Learning*（Cambridge University Press，2012）：密度比估计、协变量偏移校正与重要性加权（[sugiyama-2012-density-ratio](source:sugiyama-2012-density-ratio)）。
- Arjovsky 等，*Invariant Risk Minimization*（arXiv 预印本，2019）：多环境不变预测器与 IRM 的奠基性工作（[arjovsky-2019-irm](source:arjovsky-2019-irm)）。
- Menon 等，*Long-tail learning via logit adjustment*（ICLR 2021）：logit adjustment 与长尾学习的先验修正（[menon-2020-logit-adjust](source:menon-2020-logit-adjust)）。
- Khan 与 Syed，*A Unified View of Distribution Shift in Machine Learning*（arXiv 预印本综述，2026）：从经典到基础模型的统一视角（[khan-2026-shift-survey](source:khan-2026-shift-survey)）。
