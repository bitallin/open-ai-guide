---
uid: fnd.ml.causal
kind: topic
title: 因果推断与因果机器学习
description: 从因果图与潜在结果两条主线贯通识别、估计、元学习器、双重机器学习与因果发现，明确各方法的假设条件、失效边界与 LLM 时代的应用。
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

机器学习模型擅长回答“看到 $X$ 时 $Y$ 的分布是什么”，但产品、医学、政策与基础模型研究更常问“如果我们改变 $X$，$Y$ 会怎样”。这两个问题在数据上看起来相近，在逻辑上却不同：前者是条件分布 $P(Y\mid X)$，后者是干预分布 $P(Y\mid do(X))$ 或潜在结果之差。只要存在未观测混杂、反向因果、选择偏差或对撞条件化，观测关联就会偏离因果效应；而在高维数据与灵活机器学习中，模型拟合得越好，越容易把混杂与虚假相关当成“信号”。

因果推断提供了一套把“如果干预会怎样”写成可检验、可复现问题的语言：因果图与结构因果模型刻画机制与干预，潜在结果框架定义效应人群与识别假设，估计理论把识别公式变成有限样本统计量，因果发现与因果表示学习则尝试从数据学习结构本身。本模块的目标是让你建立这套语言的完整心智模型，而不只是记住若干估计器名字：

1. **辨得清**：区分关联、干预与反事实三个层次的查询，知道每个层次需要什么图结构、结构方程或识别假设。
2. **推得出**：独立推导 d-分离、截断分解、后门/前门调整、工具变量 Wald 比、AIPW 双重稳健性与 Neyman 正交得分。
3. **算得准**：用手算的小数据检查混杂偏倚、分层/IPW/AIPW、元学习器插补与正性/重叠诊断，理解偏差与方差来源。
4. **用得对**：针对给定图或研究设计选择识别与估计策略，明确哪些假设不可检验、如何做敏感性分析与证伪检验，以及何时必须回到实验设计。

因果推断不是一个更大的预测模型，而是一套**识别假设 + 估计 + 可证伪性**的推理纪律。本模块反复强调：估计器再先进，也不能替代识别；数据再多，也不能凭空定向马尔可夫等价类中的边；前沿预印本中的新方法也有明确的适用假设，不能当成普适定律。

## 知识单元与模块知识树

本模块由四个递进单元构成，分别回答“结构是什么”“能否识别”“如何估计”“如何发现结构”四个问题。建议按顺序阅读，因为每个单元都以前一个单元的语义或公式为前提。

| 顺序 | 知识单元 | 回答的核心问题 | 关键工具 | 主要产出 | 依赖关系 |
| --- | --- | --- | --- | --- | --- |
| 1 | [因果图、d-分离与结构因果模型](unit:fnd.ml.causal.graphs) | 如何用图编码条件独立与生成机制？干预与反事实如何在图上定义？ | DAG、贝叶斯网络分解、d-分离、SCM、图手术、截断分解、反事实三步法 | 能写出图分解、判断 d-分离、区分条件与干预分布 | 需要概率条件化与图论基础；为单元 2–4 提供语义 |
| 2 | [潜在结果、识别假设与 do-演算](unit:fnd.ml.causal.identification) | 给定观测/实验数据与图，目标因果量能否唯一确定？ | ATE/ATT/CATE/LATE、SUTVA、可交换性、正性、后门/前门准则、do-演算、IV/RD/DiD、敏感性分析 | 能推导识别公式、判断可识别性、说明不可检验假设 | 依赖单元 1 的图与 do 算子；为单元 3 提供 estimand |
| 3 | [因果效应估计、元学习器与双重稳健](unit:fnd.ml.causal.estimation) | 有限样本下如何估计 ATE/CATE 并做推断？ | 倾向得分、匹配、分层、IPW、AIPW/DR、Neyman 正交、DML 交叉拟合、S/T/X 元学习器、因果森林、重叠诊断 | 能选择与实现估计器、计算偏差-方差权衡、报告置信区间与敏感性 | 依赖单元 2 的识别假设与统计推断工具；为应用与实验分析提供方法 |
| 4 | [因果发现、因果表示学习与稳健性](unit:fnd.ml.causal.discovery) | 图或潜在因果因子本身能否从数据（与少量干预）中学习？ | PC/FCI、条件独立检验、BIC/GES、LiNGAM、ANM、因果表示学习、可识别性条件、干预实验、LLM 因果评估 | 能解释发现算法的假设与输出、识别可识别性边界、设计干预验证 | 依赖单元 1 的图语义与单元 2 的观察/干预区分；与表示学习、偏移主题交叉 |

知识树的主干是：**图与 SCM 给出“因果模型”的表示（单元 1）→ 潜在结果与 do-演算回答“分布层是否可识别、用什么公式”（单元 2）→ 统计/机器学习回答“有限样本怎么估、方差多大”（单元 3）→ 发现与表示学习回答“图与潜变量能否从数据得到”（单元 4）**。单元 4 也会反过来使用单元 1 的等价类与单元 2 的干预概念，因此阅读时若遇到“为什么观测数据不能定向”“为什么需要假设”的疑问，应回到前两单元查找定义。

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="causal-tree-title causal-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="causal-tree-title">因果推断模块的四个知识单元及其依赖关系</title>
<desc id="causal-tree-desc">从左到右依次是因果图与结构因果模型、潜在结果与识别、效应估计与双重稳健、因果发现与表示学习四个节点。第一到第二、第二到第三为实线箭头；第四与第一、第二之间有双向联系，表示发现既依赖图语义也反过来使用干预概念。</desc>
<defs>
<marker id="ct-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="15" y="80" width="150" height="80" rx="10" fill="#f4f7f6" stroke="#057465" stroke-width="1.6"/>
<text x="90" y="110" text-anchor="middle">1 因果图与 SCM</text>
<text x="90" y="132" text-anchor="middle" font-size="11" fill="#586779">d-分离 · 图手术</text>
<text x="90" y="148" text-anchor="middle" font-size="11" fill="#586779">反事实三步法</text>
<rect x="205" y="80" width="160" height="80" rx="10" fill="#f4f7f6" stroke="#057465" stroke-width="1.6"/>
<text x="285" y="110" text-anchor="middle">2 识别与 do-演算</text>
<text x="285" y="132" text-anchor="middle" font-size="11" fill="#586779">后门/前门 · IV</text>
<text x="285" y="148" text-anchor="middle" font-size="11" fill="#586779">RD · DiD · 敏感性</text>
<rect x="405" y="80" width="160" height="80" rx="10" fill="#f4f7f6" stroke="#057465" stroke-width="1.6"/>
<text x="485" y="110" text-anchor="middle">3 估计与双重稳健</text>
<text x="485" y="132" text-anchor="middle" font-size="11" fill="#586779">IPW/AIPW · DML</text>
<text x="485" y="148" text-anchor="middle" font-size="11" fill="#586779">元学习器 · 因果森林</text>
<rect x="600" y="80" width="145" height="80" rx="10" fill="#f4f7f6" stroke="#d18a28" stroke-width="1.6"/>
<text x="672" y="110" text-anchor="middle">4 发现与表示</text>
<text x="672" y="132" text-anchor="middle" font-size="11" fill="#586779">PC/FCI · GES</text>
<text x="672" y="148" text-anchor="middle" font-size="11" fill="#586779">LiNGAM · CRL</text>
<line x1="165" y1="120" x2="203" y2="120" stroke="#586779" stroke-width="1.8" marker-end="url(#ct-arrow)"/>
<line x1="365" y1="120" x2="403" y2="120" stroke="#586779" stroke-width="1.8" marker-end="url(#ct-arrow)"/>
<line x1="565" y1="120" x2="598" y2="120" stroke="#586779" stroke-width="1.8" marker-end="url(#ct-arrow)"/>
<path d="M672 78 C 620 25, 180 25, 90 78" fill="none" stroke="#d18a28" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#ct-arrow)"/>
<text x="380" y="22" text-anchor="middle" font-size="11" fill="#d18a28">发现需要假设并检验结构</text>
<text x="380" y="230" text-anchor="middle" font-size="12" fill="#586779">识别先于估计：先问分布层能否唯一确定，再问有限样本如何估计</text>
</g>
</svg>
<figcaption>

图 1：模块的知识树。单元 1 建立因果模型语义，单元 2 给出识别条件与公式，单元 3 处理有限样本估计与推断，单元 4 讨论结构发现与表示学习及其假设边界。

</figcaption>
</figure>

## 先修、边界与演进主线

**先修。** 本主题的硬先修是 [概率论与统计推断](topic:fnd.math.probability)（尤其条件分布、条件期望与估计量性质）与 [模型评估与统计推断](topic:fnd.ml.statistics)（抽样、置信区间、假设检验、重采样）。阅读单元 1 前，建议先复习 [条件概率与贝叶斯推断](unit:fnd.math.probability.bayes-conditioning) 与 [图表示、遍历与连通性](unit:fnd.math.discrete.graphs)；阅读单元 3 前，建议熟悉 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)、[自助法与重采样估计](unit:fnd.ml.statistics.bootstrap) 与 [经典机器学习模型](topic:fnd.ml.classical) 中的回归、树与集成方法。若只关心识别与评估概念，也可先读模块导论与单元 2 的定义部分，遇到统计先修时再回查。

**相关与边界。** 因果推断与其他主题的分工必须说清，避免把方法误用成“万能修正”：

- 与 [对照实验、消融与混杂](topic:ev.res.experiment) 和 [研究问题、假设与可证伪性](topic:ev.res.method) 的边界：实验设计主题负责随机化、对照、消融与预注册的实施；本主题负责观测数据下的识别假设、估计量与敏感性分析，以及如何用因果语言描述实验设计。设计良好的随机实验是最强的识别装置；观测研究则需要单元 2 的假设来“模拟”随机化。
- 与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift) 的边界：偏移主题负责协变量/标签/概念偏移的分类、重要性加权、领域适应、不变风险最小化（IRM）与 OOD 检测；本主题只在单元 4 把因果不变性作为假设来源交叉引用，不复制偏移校正方法。
- 与 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) 的边界：通用概率图模型的变量消去、因子图、置信传播与后验计算归贝叶斯主题（尤其 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)）；本主题的图只负责因果结构、d-分离、干预与反事实，不做通用推断算法；[经典机器学习](topic:fnd.ml.classical) 中的 HMM/CRF 序列模型也不属于因果图。
- 与 [表示学习与自监督](topic:fnd.ml.representation) 的边界：表示学习主题讨论分布式/流形假设、对比学习、坍塌与自监督目标；单元 4 讨论因果表示学习的可识别性条件，二者在“解耦”与因子可识别性上交叉，但假设与评价标准不同。
- 与 [离线 RL 与模仿学习](topic:core.rl.offline) 的边界：离线 RL 的 OOD 动作与策略学习属于强化学习主题；本主题单元 2 的序贯扩展与单元 4 的因果强化学习只做接口，[因果强化学习综述](source:causal-rl-survey-2025) 用于连接两者，不重复策略优化与值函数方法。

**在技术演进主线中的位置。** 在 [机器学习与优化理论的技术演进主线](story:fnd.ml) 中，因果推断处于“方法分化”阶段：频率派优化路线、贝叶斯后验路线、因果推断与实验设计路线以及面向分布偏移的鲁棒学习路线并行发展。经典因果推断（图模型、潜在结果、do-演算、倾向得分、工具变量）在小数据、表格数据、医学与社会科学中形成了成熟工具箱；进入“前沿探索”阶段，双重机器学习把灵活 ML 与正交矩/交叉拟合结合，因果森林与元学习器把异质效应推断带入预测建模，因果表示学习与基础模型评估则成为可信机器学习的新交叉点。需要强调，演进主线的阶段划分是研究纲领式的概括，不是严格年代学：很多经典问题（如未观测混杂、部分识别）至今仍在发展；新预印本的方法也多在特定假设、合成/半合成数据或小规模模型上验证，向大模型与真实业务外推需要谨慎。

## 学习路线与学习成果

**路线 A：系统学习（建议 12–16 小时）。** 按单元 1 → 2 → 3 → 4 顺序阅读。每完成一个单元，先合上页面复述该单元的定义、核心推导与假设边界，再独立复算手算示例并完成至少三道自测题；若发现某一步推导卡住，回到对应定义小节与先修链接，而不是直接看结论。单元之间可用“能否不看资料写出”自检：例如能否从结构方程推出截断分解、能否不看公式写出 AIPW 并解释双重稳健性。

**路线 B：应用与评估导向（适合做实验、A/B 测试与 LLM 评估）。** 先读单元 1 的定义与图手术、单元 2 的潜在结果/随机化/后门与 IV/DiD、单元 3 的倾向得分、AIPW 与元学习器，再按需回查单元 4 中关于等价类与假设边界的部分。重点掌握：怎样从一个业务问题写出 estimand、处理、结局与混杂；哪些量只能观测、哪些需要干预；如何报告重叠、平衡、置信区间与敏感性分析。可配合 [对照实验、消融与混杂](topic:ev.res.experiment) 与 [模型评估与统计推断](topic:fnd.ml.statistics) 一起学习。

**路线 C：研究与发现导向（适合做因果发现、表示学习与理论）。** 可先从单元 1 的 d-分离/马尔可夫等价类与单元 2 的观察/干预区分进入，再重点读单元 4，并回查单元 3 的 DML/元学习器作为下游估计工具。重点思考可识别性假设、辅助变量/多环境/干预如何打破等价类、以及因果表示学习与分布偏移中不变性方法的边界。可配合 [表示学习与自监督](topic:fnd.ml.representation) 与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)。

学完本模块后，你应能展示以下可观察能力（对应知识数据中的学习成果）：

| 能力 | 可观察标准 | 对应单元与检验方式 |
| --- | --- | --- |
| 因果识别 | 能针对给定因果图或研究设计写出 ATE/ATT/CATE 的 estimand、识别假设与识别公式，并用后门/前门/工具变量/断点/DID 判断可识别性 | 单元 1–2；手算混杂与 IV 例子、自测题 2–4 |
| 效应估计与发现 | 能选择并解释倾向得分/IPW/AIPW/DML/元学习器/因果森林的偏差-方差权衡与适用条件，能识别因果发现与因果表示学习的假设边界 | 单元 3–4；AIPW 数值例子、PC/LiNGAM 手算与设计题 |
| 证伪与不确定性 | 能列出不可检验假设，设计负对照、安慰剂、重叠诊断、敏感性分析与干预验证，并区分预印本证据与成熟结论 | 单元 2–4 的误区/前沿部分；综合设计题 |

## 研究前沿与开放问题

因果机器学习在 2024–2026 年重新成为活跃方向，以下工作均来自已核验来源，并已区分预印本与同行评议状态：

- **LLM 开发与评估的因果化**：Frauen 等人把 LLM 的数据配比、奖励建模、模型路由与基准评估重述为因果问题，强调处理定义、混杂与可识别性，并讨论如何把因果推断工具用于模型开发决策（[Frauen et al., 2026](source:frauen-2026-causal-llm)，KDD 2026，同行评议）。开放问题包括：共享预训练数据使模型单元之间不满足 SUTVA；评估污染与选择性报告相当于结果测量误差；训练 checkpoint 的连续选择导致处理版本不一致；以及如何在有限计算预算下做有效的因果实验设计。
- **无重建、无标签的潜在世界变量识别**：Zheng 等人在 arXiv 预印本中提出 DSReg，试图在无重建、无解码器、无标签条件下利用结构多样性约束恢复个体潜变量，连接非线性 ICA、因果表示学习与 JEPA 式世界模型（[Zheng et al., 2026](source:zheng-2026-dsreg)，arXiv 预印本，2026-10）。其可识别性依赖结构多样性等假设，高维真实数据上的成立性与有限样本行为仍需检验。
- **因果强化学习与序贯决策**：2025 年的因果强化学习综述把 MDP 中的状态、动作、转移与奖励纳入因果结构，讨论观测混杂、动作干预、反事实策略评估与从交互数据学习结构（[Cunha et al., 2025](source:causal-rl-survey-2025)，arXiv 预印本）。这为 LLM 智能体、多轮对话与工具调用中的序贯因果问题提供了统一语言，但轨迹空间重叠、连续动作与安全探索仍缺少成熟方案。
- **LLM 因果推理的真实性**：反事实任务变体上的实验表明，语言模型在任务结构被反事实改动后性能明显下降，提示其可能依赖训练语料中的模式而非可迁移算法（[Wu et al., NAACL 2024](source:counterfactual-2023)，同行评议）。这类证据推动了对 LLM 因果能力的审慎评估，但基准设计、数据污染、提示与工具使用对结论影响很大，尚无统一评估标准。

本模块层面的核心开放问题可以概括为：**在数据共享、网络干扰与大模型评估污染普遍存在的场景中，如何定义并识别因果量？** 以及：**可识别性理论（尤其因果表示学习）能否给出在真实高维数据上可检验、可证伪的条件？** 现有证据表明，经典假设在受控实验、表格数据与特定半合成基准上有效；把它们直接外推到基础模型与在线系统会忽略 SUTVA、重叠、测量误差与模型错设的影响。进一步阅读可参考 [Causality](source:pearl-2009-causality)、[Causal Inference: What If](source:hernan-robin-2020-whatif)、[Elements of Causal Inference](source:peters-2017-causal-inference) 与 [Towards Causal Representation Learning](source:scholkopf-2021-causal-rep)。

## 单元阅读顺序与检查方式

推荐顺序为 **1 → 2 → 3 → 4**。理由：单元 1 的 DAG、SCM 与 d-分离是单元 2 识别公式的语义基础；单元 2 的潜在结果与可识别性定义是单元 3 估计器的目标；单元 3 的 nuisance、双重稳健与交叉拟合为单元 4 中“发现之后如何验证/估计”提供接口；单元 4 则把观察、干预与表示学习统一到结构发现问题。若时间有限：

- 只想理解“相关不等于因果”与评估：至少读单元 1 的 d-分离/图手术与单元 2 的潜在结果/随机化/后门/IV 部分；
- 只想做观测数据分析：读单元 2 的假设与识别策略 + 单元 3 的倾向得分、AIPW、元学习器、重叠诊断与敏感性分析；
- 只想做因果发现或表示学习：先读单元 1 的马尔可夫等价类与忠实性、单元 2 的干预语义，再读单元 4。

检查方式建议分三层。**第一层概念**：能不看资料写出 ATE/ATT/CATE、SUTVA、后门/前门准则、LiNGAM/ANM 假设、Markov 等价类；**第二层计算/推导**：能复算本模块手算示例（对撞示例、混杂调整、IV-LATE、AIPW/IPW、PC 偏相关、LiNGAM 双向高斯不可识别），并解释每一步为何成立；**第三层设计与批判**：能针对一个具体研究问题（例如 LLM 数据配比、推荐策略、医疗观测研究）画出包含混杂/对撞的图，提出识别与估计方案、诊断与敏感性分析，并指出哪些结论在假设破坏时会失效。运行 `node scripts/theory-report.mjs` 可检查结构完整性（章节主题、公式数、表格、伪代码、链接与来源解析），但结构通过不等于理解通过；最终应以能否独立推导、复算与提出反例为准。

## 参考资料与覆盖检查

- Judea Pearl, *Causality: Models, Reasoning, and Inference*（2nd ed., Cambridge University Press, 2009）：因果图、do-演算、SCM 与反事实的经典教材（[pearl-2009-causality](source:pearl-2009-causality)）。
- Miguel A. Hernán & James M. Robins, *Causal Inference: What If*（2020）：潜在结果、识别假设、IPW/g-方法与敏感性分析（[hernan-robin-2020-whatif](source:hernan-robin-2020-whatif)）。
- Jonas Peters, Dominik Janzing & Bernhard Schölkopf, *Elements of Causal Inference: Foundations and Learning Algorithms*（MIT Press, 2017）：SCM、干预、因果发现与函数因果模型（[peters-2017-causal-inference](source:peters-2017-causal-inference)）。
- Sören R. Künzel, Jasjeet S. Sekhon, Peter J. Bickel & Bin Yu, *Meta-learners for Estimating Heterogeneous Treatment Effects using Machine Learning*（PNAS, 2019）：异质效应估计与 S/X/T 元学习器（[kunzel-2019-metalearners](source:kunzel-2019-metalearners)）。
- Victor Chernozhukov 等, *Double/Debiased Machine Learning for Treatment and Causal Parameters*（Econometrics Journal, 2018）：Neyman 正交与交叉拟合（[chernozhukov-2018-dml](source:chernozhukov-2018-dml)）。
- Bernhard Schölkopf 等, *Towards Causal Representation Learning*（arXiv 预印本, 2021）：独立机制与因果表示学习（[scholkopf-2021-causal-rep](source:scholkopf-2021-causal-rep)）。

**覆盖检查。** 本主题页承担模块总体认知、知识树与学习导航，不重复单元正文。知识数据中的四个知识单元分别由四个单元文件覆盖：[因果图、d-分离与结构因果模型](unit:fnd.ml.causal.graphs) 覆盖 DAG、贝叶斯网络、d-分离、v-结构、马尔可夫等价类、忠实性、SCM、do-算子、图手术、反事实与可检验性；[潜在结果、识别假设与 do-演算](unit:fnd.ml.causal.identification) 覆盖潜在结果、ATE/ATT/CATE、SUTVA、随机化/区组/整群、后门/前门/do-演算、IV/RD/DiD 与一致性/正性/可忽略性/敏感性；[因果效应估计、元学习器与双重稳健](unit:fnd.ml.causal.estimation) 覆盖倾向得分、匹配、分层、IPW、DR、Neyman 正交、S/T/X 元学习器、DML/交叉拟合、因果森林与重叠诊断；[因果发现、因果表示学习与稳健性](unit:fnd.ml.causal.discovery) 覆盖 PC/FCI、GES、函数因果模型、非高斯/非线性可识别性、CRL、干预数据、稳健性与 LLM 因果评估。与相邻主题的边界是：分布偏移的统计修正与 OOD 归 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)；随机实验设计与消融实施归 [对照实验、消融与混杂](topic:ev.res.experiment)；通用概率图模型推断归 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)；序列生成模型归 [经典机器学习模型](topic:fnd.ml.classical)；离线 RL 策略学习归 [离线 RL 与模仿学习](topic:core.rl.offline)。本主题只在这些交叉点做链接，不重复其正文。
