---
uid: fnd.math.information
kind: topic
title: 信息论与熵
description: 从熵与编码、KL 与 JS 散度、最大熵与指数族、率失真到信息几何，建立理解交叉熵训练、困惑度评估与参数化不变优化的统一信息论框架。
order: 4
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

语言模型对每个位置输出词表上的分布 $q_\theta(y\mid x)$，训练时最小化负对数似然，评估时报告困惑度；变分自编码器加入 KL 正则；分类器用 softmax 并常在后处理中调节温度；强化学习策略用 Fisher 矩阵预条件更新。这些做法共用同一套信息论度量：不确定性有多大、两个分布差多少、在约束下应选哪个分布、多少比特足以保留信息、参数空间中怎样走才算最陡。

本模块让你能够：

1. **算得清**：手算熵、条件熵、KL、JS、互信息、率失真与困惑度换算，并检查底数与单位。
2. **推得出**：独立推导链式法则、前缀码下界、KL 非负性与链式法则、最大熵指数族解、softmax 的 $p-y$ 梯度、DPI 与 KL 的局部 Fisher 展开。
3. **辨得明**：区分定义、定理、经验规律与启发式，识别“JS 是对称 KL 平均”“互信息越大越好”“最大熵总有唯一指数族解”“自然梯度在任何坐标下都一样”等错误。
4. **用得上**：把熵与交叉熵对应到语言模型训练评估，把 KL/互信息对应到变分推断、对比学习与 PAC-Bayes 界，把 Fisher 几何对应到自然梯度、K-FAC 与 LoRA 初始化。

## 先修与模块知识树

硬先修是 [概率论与统计推断](topic:fnd.math.probability)，重点是 [常见概率分布](unit:fnd.math.probability.distributions) 的期望与条件分布，以及 [条件概率与贝叶斯推断](unit:fnd.math.probability.bayes-conditioning)。Fisher 信息作为估计下界已在 [参数估计](unit:fnd.math.probability.estimation) 出现，本模块把它作为统计流形上的度量使用，不重复渐近有效性推导。微积分需要多元泰勒展开与拉格朗日乘子，见 [约束优化](unit:fnd.math.calculus.constrained)。

| 顺序 | 知识单元 | 核心问题 | 关键工具 |
| --- | --- | --- | --- |
| 1 | [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) | 不确定性如何度量？为何熵是最优平均码长？ | 熵、链式法则、Kraft 不等式、交叉熵、困惑度 |
| 2 | [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) | 两个分布差多少？信息共享如何度量？ | KL、JS、互信息、DPI、$f$-散度/Rényi |
| 3 | [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax) | 期望约束下应选哪个分布？softmax 从何而来？ | 拉格朗日乘子、指数族、配分函数、softmax 梯度、温度 |
| 4 | [率失真、数据处理与模型压缩](unit:fnd.math.information.rate-distortion) | 允许失真时最少多少比特？压缩与泛化有何关系？ | 率失真函数、互信息上界、Markov 链、bits-per-token |
| 5 | [信息几何、Fisher 信息与自然梯度](unit:fnd.math.information.geometry) | 分布空间有什么几何？如何做参数化不变下降？ | 统计流形、Fisher 度量、Bregman 散度、自然梯度、镜像下降 |

单元 1 建立熵与编码语言；单元 2 把编码代价差提炼为 KL 并引入互信息与 DPI；单元 3 用最大熵连接指数族与 softmax；单元 4 将 KL/互信息用于有损压缩与信息瓶颈；单元 5 把 KL 局部展开为 Fisher 度量。建议按 1 到 5 顺序阅读；熟悉 KL 的读者可从单元 3 或 5 进入，遇到互信息或 DPI 时回查单元 2。

## 在技术演进主线中的位置

在 [数学基础的技术演进主线](story:fnd.math) 中，信息论处于“理论基础”阶段：香农信息论、Fisher 信息与测度论概率相继成熟，学习问题被统一表述为风险最小化、统计推断与编码问题。进入“技术突破”阶段，交叉熵把概率预测与编码长度连接，成为深度网络最常用的目标；进入“前沿探索”阶段，信息几何、互信息估计、压缩界与 PAC-Bayes 又被用于解释过参数化、训练动力学与泛化。

“压缩联系泛化”是**有条件的研究纲领**，不是已完成的定理：互信息界、PAC-Bayes 界与率失真视角在深度网络上往往不够紧，甚至出现“压低互信息反而损害任务性能”的现象。单元 4 把这类联系明确标为启发式或有条件结论。

## 跨领域关联

- **自然语言处理**：自回归分解 $p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$ 是熵链式法则的直接应用，训练损失是逐 token 交叉熵之和。见 [自然语言处理基础](topic:fnd.nlp.lm) 与 [自回归语言模型](unit:core.pretrain.objective.ar)。
- **机器学习与优化**：KL 正则用于变分推断、策略约束与信赖域；互信息用于对比表示学习；Fisher 几何连接自然梯度与 K-FAC。见 [变分推断](unit:fnd.ml.bayes.vi)、[对比学习与 InfoNCE](unit:fnd.ml.representation.contrastive-infonce) 与 [自适应优化方法](unit:fnd.ml.optimization.adaptive-methods)。
- **深度学习与后训练**：softmax 实现、温度/标签平滑与熵正则影响训练推理；自然梯度与 Fisher 曲率估计用于策略优化、LoRA 初始化与激活干预。见 [LoRA](unit:core.posttrain.peft.lora) 与 [策略梯度](unit:core.rl.policy-gradient.reinforce)。

## 学习路线与学习成果

**路线 A（系统学习，12–16 小时）**：单元 1 → 2 → 3 → 4 → 5。每读完一个单元，先复述定义与成立条件，再独立完成手算示例与至少两道自测题，最后对照“误区”检查是否踩坑。

**路线 B（面向大模型训练与评估）**：单元 1 → 3 → 2 → 4，重点掌握交叉熵、softmax、KL/JS、困惑度换算与标签平滑；可配合 [预训练目标](unit:core.pretrain.objective.ar) 与 [校准指标](unit:fnd.ml.statistics.metrics-calibration)。

完成后，你应能展示以下可观察能力：

- 给定小型分布表，算出熵、条件熵、KL、JS、互信息与率失真值，并解释单位与含义。
- 从零推导 softmax 交叉熵梯度 $p-y$，写出带温度与标签平滑的版本，并说明数值稳定实现为何不改变结果。
- 针对场景选择 forward KL、reverse KL、JS、Wasserstein 或 bits-per-byte，并说明失效条件。
- 解释 Fisher 度量如何由 KL 局部展开得到，推导自然梯度的参数化不变性，以及大模型为何需要 K-FAC 或阻尼。

## 研究前沿与开放问题

- **语义熵与幻觉检测**：Farquhar 等人先对生成答案做语义聚类，再在语义等价类上计算熵，用不确定性识别大模型幻觉（[Farquhar et al., 2024](source:farquhar-2024-semantic-entropy)，同行评议）。语义聚类误差、跨语言等价判定与采样成本仍是开放问题。
- **分词、压缩与评估**：*Tokenization Is More Than Compression* 比较不同分词器的压缩率与下游表现，指出更高压缩率并不自动带来更好性能（[Schmidt et al., 2024](source:tokenization-compression-2024)，arXiv 预印本）。跨分词器比较 perplexity、bits-per-token 与 bits-per-byte 仍缺乏统一结论。
- **互信息与 Rényi 散度**：*Mixing-Agnostic Estimation of Markov Chains* 在阶 $1/2$ 的 Rényi 散度率下研究马尔可夫链估计，给出不依赖混合时间的估计器（[Bensimon et al., 2026](source:bensimon-mixing-2026)，arXiv 预印本）。连续状态与稀疏结构仍是开放问题。
- **信息几何与自然梯度**：*NG-LoRA* 把 LoRA 初始化写成秩约束自然梯度目标的闭式解，并用 K-FAC 估计 Fisher 曲率（[Wen et al., 2026](source:ng-lora-2026)，KDD 2027 录用）；*FishBack* 把 softmax 层 Fisher 度量经 Jacobian 拉回到隐藏层指导激活干预（[Wang et al., 2026](source:fishback-2026)，arXiv 预印本）。大规模曲率估计、跨层几何与因果验证仍是开放问题。

模块层面的核心开放问题是：**熵、互信息与压缩率能否在真实规模上预测模型下游能力或泛化？** 现有证据表明它们在特定假设与受控实验中有效，但当成普遍定律会忽略分词、架构、优化与数据分布的影响。

## 单元阅读顺序与检查方式

推荐顺序 1 → 2 → 3 → 4 → 5：单元 1 的链式法则与交叉熵是后续记号基础；单元 2 的 KL 与互信息是单元 4、5 的核心；单元 3 的指数族为单元 5 的对偶坐标与 Bregman 几何提供实例。

检查分三层：不看资料写出核心定义与成立条件；独立复算示例并解释每个中间量；回答自测题并在“误区”中给出反例。运行 `node scripts/theory-report.mjs` 可检查结构完整性，但结构通过不等于理解通过。

## 参考资料与覆盖检查

- David J. C. MacKay, *Information Theory, Inference, and Learning Algorithms*（2003）：熵、编码、KL、率失真与学习算法（[mackay-itila](source:mackay-itila)）。
- Solomon Kullback & Richard A. Leibler, *On Information and Sufficiency*（1951）：KL 散度奠基论文（[kullback-leibler-1951](source:kullback-leibler-1951)）。
- Ian Goodfellow et al., *Deep Learning*（2016）：交叉熵、KL 与生成模型中的信息论基础（[goodfellow-dl](source:goodfellow-dl)）。
- Pierre Alquier, *User-friendly introduction to PAC-Bayes bounds*（2024）：KL、先验选择与泛化界（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。
- Sebastian Farquhar et al., *Detecting hallucinations in large language models using semantic entropy*（Nature, 2024）：熵在 LLM 不确定性中的应用（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。

**覆盖检查。** 本主题页覆盖：① 熵与编码、链式法则、前缀码与交叉熵、困惑度底数——单元 1；② KL/JS、互信息、DPI、$f$-散度与 Rényi——单元 2；③ 最大熵、指数族、softmax、温度/标签平滑/熵正则——单元 3；④ 率失真、DPI 的 Markov 条件、互信息上界与 bits-per-token——单元 4；⑤ 统计流形、Fisher 度量、自然梯度、Bregman/镜像下降——单元 5。与 [概率论与统计推断](topic:fnd.math.probability) 的边界：后者负责分布、估计与浓度，本主题负责信息度量、编码、指数族与几何；与 [自然语言处理基础](topic:fnd.nlp.lm) 的边界：本主题提供损失与评估语言，后者负责模型结构、解码与任务流程。
