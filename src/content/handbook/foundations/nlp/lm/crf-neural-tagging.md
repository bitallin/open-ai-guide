---
uid: fnd.nlp.lm.crf-neural-tagging
kind: unit
title: CRF 与神经序列标注
description: 在线性链 CRF 与神经标注器中，从条件似然、配分函数、特征模板和转移矩阵推导到 BIO/BIOES 约束下的精确 Viterbi 解码，并手算完整数值例子。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

上一单元的 HMM 用生成式故事 $P(y,x)=P(y)P(x\mid y)$ 标注词性：先采样标签链，再由标签发射观测词。这个假设带来两个限制。第一，**观测独立性**：给定当前标签，当前词与其他上下文无关；但 NER、词性标注中的决策往往依赖左右多个词、词形、大小写、前后标签。第二，**生成方向偏移**：HMM 最大化的是观测与标签的联合似然，而标注任务关心的是给定观测 $x$ 时标签序列 $y$ 的条件分布 $P(y\mid x)$；当观测 $x$ 的生成模型很复杂或含大量无关细节时，为 $P(x\mid y)$ 建模会浪费容量。

条件随机场（conditional random field, CRF）直接对 $P(y\mid x)$ 建模：用特征函数把任意上下文特征、标签转移特征加成一个全局分数，再在所有标签序列上做全局归一化。线性链 CRF 的目标函数是凸的，配分函数和边缘可用前向–后向在 $\mathcal O(TK^2)$ 内精确计算，解码可用 Viterbi 在同样时间内完成。它不需要对观测 $x$ 做生成假设，却能保留标签序列的全局一致性——例如在 BIO 标注中，$(B\text{-PER}, I\text{-PER}, O)$ 合法，而句首出现 $I\text{-PER}$ 或 $O\to I\text{-PER}$ 不合法。从 2000 年代初的线性链 CRF 到 2010 年代的多任务神经网络与 BiLSTM–CRF，序列标注的主线从手工特征 + 判别式模型转向学习表示 + 结构化解码；神经序列标注用 BiLSTM/Transformer 编码器自动学习上下文表示，替代手工特征模板，但仍然保留“发射分数 + 转移矩阵 + 结构化解码”的骨架。

本单元聚焦 **NLP 标注任务**：线性链 CRF 的条件似然、特征函数与转移矩阵、BiLSTM–CRF 与编码器 token 分类两种神经标注架构、BIO/BIOES 标签体系与精确解码约束。CRF 的一般概率图模型定义、指数族性质、一般梯度推导与 HMM/MEMM 的理论比较已在 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm) 中展开；本单元为便于落到标注实现，从特征模板与解码角度重述关键公式，重点放在标注特征、BIO 约束与神经架构上。学完本单元，你应能：

- 写出线性链 CRF 的条件分布、局部势函数、转移矩阵与配分函数，解释全局归一化与 MEMM 局部归一化的区别；
- 推导 CRF 的负对数似然、梯度（经验特征计数减期望特征计数）以及用前向–后向计算期望的方法；
- 设计 POS/NER 的特征模板，说明转移特征与发射/节点特征如何组成 $\mathcal O(TK^2)$ 的网格；
- 描述 BiLSTM–CRF 和“编码器 token 分类 + 转移矩阵”的架构、训练目标与解码方式，区分 Collobert 2011 的前馈多任务架构与后续 BiLSTM–CRF；
- 写出 BIO/BIOES 的合法转移约束，并用带掩码的 Viterbi 做精确约束解码，手算小例子；
- 比较 HMM、CRF、神经标注器在假设、样本效率、特征能力与解码代价上的权衡，识别“CRF 就是神经 HMM”“BIO 后处理等价于 CRF 训练”等误区。

## 先修、直觉与适用边界

先修包括 [概率论与统计推断](topic:fnd.math.probability) 中的条件概率与极大似然（见 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning)、[极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)），[机器学习与优化](topic:fnd.ml.classical) 中的 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)（HMM/CRF/MEMM 的一般理论）、[线性回归、逻辑回归与正则化](unit:fnd.ml.classical.linear-logistic)（log-linear 模型与凸优化），以及 [深度学习基础](topic:fnd.dl.neural) 中的反向传播（[反向传播与计算图](unit:fnd.dl.neural.backprop)）与 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt)、[LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)（BiLSTM 编码器背景）。动态规划基础见 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp)；标签体系的任务级讨论见 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)。

**直觉图像：把标签序列当成一条“路径”，用全局裁判打分。** 给定观测句 $x$，每个可能的标签序列 $y$ 都有一条从起点到终点的路径。CRF 给路径打分的规则是：每走一步（从标签 $y_{t-1}$ 到 $y_t$）加一个转移分数，每站到某个标签 $y_t$ 加一个“这个位置、这个词、这个上下文适合该标签”的发射分数；整条路径的分数是这些局部分数之和。然后 CRF 不像 MEMM 那样在每个位置单独做局部 softmax，而是把所有路径的 $\exp(\text{分数})$ 加起来得到配分函数 $Z(x)$，用整条路径分数减 $\log Z(x)$ 得到条件概率。训练时抬高正确路径、压低所有路径的加权和；预测时找分数最高的合法路径（Viterbi）。

与 HMM 的画面对照：HMM 的路径分数 $P(y,x)$ 来自“先验转移 × 生成发射”，没有对所有路径的显式全局归一化（因为 $P(x)=\sum_y P(y,x)$ 正好是边缘似然）；CRF 的分数由特征线性组合给出，发射分数可以依赖整句 $x$、词形、前后缀、邻词、位置，甚至外部词典。与 MEMM 的画面对照：MEMM 在每步用 $\exp(\text{局部分数})/Z_t$ 做局部归一化，容易产生标签偏置（label bias），而 CRF 在整条序列上只归一化一次，未来路径的分数也参与竞争。

**适用边界。** 上述精确算法依赖标签之间的图是链（一阶或高阶链、树）。若标签之间存在任意长程/高阶交互、环或非链结构，精确配分函数与边缘计算可能随树宽指数增长，需要近似推断或改变模型结构。线性链 CRF 仍假设标签序列的因子分解只到相邻标签（一阶转移），并且需要完整标注的句子（或至少序列级目标）；它不自动解决标签歧义、标注噪声或长程语义问题，这些要靠特征、编码器表示、标签规范或更强模型。若观测 $x$ 的结构很重要（例如句法树、篇章关系），线性链只是简化。

<figure class="theory-figure">
<svg viewBox="0 0 700 230" role="img" aria-labelledby="crf-pipe-title crf-pipe-desc" xmlns="http://www.w3.org/2000/svg">
<title id="crf-pipe-title">BiLSTM-CRF 与编码器 token 分类的流程对比</title>
<desc id="crf-pipe-desc">上排展示 token 序列经 BiLSTM 编码器得到发射分数，再经带转移矩阵的线性链 CRF 层做全局归一化和 Viterbi 解码；下排展示 Transformer 编码器加 token 分类头，可接转移矩阵与受限 Viterbi 解码。</desc>
<defs><marker id="crf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="none" stroke="#586779" stroke-width="1.6" marker-end="url(#crf-arrow)">
<rect x="20" y="36" width="112" height="42" rx="7" fill="#f4f6f8"/>
<rect x="162" y="36" width="126" height="42" rx="7" fill="#eaf2f0" stroke="#057465"/>
<rect x="318" y="36" width="132" height="42" rx="7" fill="#eaf2f0" stroke="#057465"/>
<rect x="480" y="36" width="196" height="42" rx="7" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="20" y="140" width="112" height="42" rx="7" fill="#f4f6f8"/>
<rect x="162" y="140" width="126" height="42" rx="7" fill="#eef2f7" stroke="#3f5f9e"/>
<rect x="318" y="140" width="132" height="42" rx="7" fill="#eef2f7" stroke="#3f5f9e"/>
<rect x="480" y="140" width="196" height="42" rx="7" fill="#f2ece2" stroke="#9a6b2f"/>
<line x1="132" y1="57" x2="158" y2="57"/>
<line x1="288" y1="57" x2="314" y2="57"/>
<line x1="450" y1="57" x2="476" y2="57"/>
<line x1="132" y1="161" x2="158" y2="161"/>
<line x1="288" y1="161" x2="314" y2="161"/>
<line x1="450" y1="161" x2="476" y2="161"/>
</g>
<g font-family="sans-serif" font-size="12" fill="#152234" text-anchor="middle">
<text x="76" y="61">词/字符嵌入</text>
<text x="225" y="61">BiLSTM 编码器</text>
<text x="384" y="61">发射分数 e[t][j]</text>
<text x="578" y="61">CRF 层：转移矩阵 + Z(x)</text>
<text x="76" y="165">词/子词嵌入</text>
<text x="225" y="165">Transformer 编码器</text>
<text x="384" y="165">token 分类 logits</text>
<text x="578" y="165">转移矩阵/受限 Viterbi</text>
<text x="578" y="96">训练：NLL = -score + log Z(x)</text>
<text x="578" y="203">训练：逐位置 CE 或序列级 CRF</text>
<text x="384" y="28">上：BiLSTM-CRF</text>
<text x="384" y="132">下：编码器 token 分类 + 约束解码</text>
</g>
</svg>
<figcaption>

图 1：两类神经序列标注架构。上排把 BiLSTM 的上下文表示接到线性链 CRF 层；下排用 Transformer 编码器输出 token logits，再决定使用独立分类还是带转移矩阵的受限 Viterbi 解码。

</figcaption>
</figure>

## 定义、符号与假设：线性链 CRF 与标签体系

设观测序列 $x=x_{1:T}$（词或 token 的特征），标签序列 $y=y_{1:T}$，标签集 $\mathcal Y$ 大小为 $K$。可以把 $y$ 看成一阶链：每个位置一个标签，相邻标签之间有转移。**线性链 CRF** 用局部势函数定义条件分布：

$$
P_\theta(y\mid x)=\frac1{Z_\theta(x)}\exp\bigl(s_\theta(x,y)\bigr),
\qquad
s_\theta(x,y)=\sum_{t=1}^{T}\sum_{k=1}^{M}\theta_k f_k(y_{t-1},y_t,x,t),
$$

其中 $f_k$ 是特征函数，$\theta_k$ 是权重；边界用特殊起始标签 $y_0=\langle s\rangle$ 与终止标签 $y_{T+1}=\langle e\rangle$ 固定，或把起始/终止分数单独加到转移项中。配分函数

$$
Z_\theta(x)=\sum_{y'\in\mathcal Y^T}\exp\bigl(s_\theta(x,y')\bigr)
$$

对所有 $K^T$ 条标签序列求和。若把特征按“位置 $t$ 的节点/发射特征”和“相邻标签的转移特征”分组，可写成更标注友好的形式：

$$
s_\theta(x,y)=\sum_{t=1}^{T}\underbrace{e_\theta(x,t,y_t)}_{\text{发射/节点分数}}
+\sum_{t=2}^{T}\underbrace{A_\theta(y_{t-1},y_t)}_{\text{转移分数}}
+\text{start}_\theta(y_1)+\text{end}_\theta(y_T),
$$

其中 $e_\theta(x,t,j)$ 可以依赖整句 $x$、位置 $t$、当前标签 $j$（例如特征模板给出 $e_\theta=\theta_{\text{node}}^\top\phi(x,t,j)$）；$A_\theta(i,j)$ 是 $K\times K$ 转移矩阵，捕捉标签转换的偏好（例如限定词后更可能接形容词/名词）。这种分解把联合打分变成网格上的局部求和，因此可以用前向算法算 $Z$、用后向算法算边缘、用 Viterbi 解码。

**特征函数与特征模板。** 对 NLP 标注，常见的节点/发射特征模板包括：当前词 $x_t$ 的词形（是否小写、前缀/后缀、是否数字、是否含连字符、是否大写）、当前词在词典/地名词表中的成员、邻词 $x_{t-1},x_{t+1},x_{t\pm2}$ 的词形、当前/邻词的词性（若有）、位置特征、句长等；转移特征包括 $(y_{t-1},y_t)$ 的标签对、首标签、末标签，以及“当前词特征 × 前一个标签”这类交叉模板。每个模板用指示函数实现：匹配时返回 1，否则为 0；特征维度可以达到 $10^6$ 以上，使用稀疏向量、哈希或只在活跃特征上求内积。CRF 不需要假设特征独立或观测由标签生成；但模型容量、过拟合与计算成本随特征数增长，常用 L2 正则。

**BIO/BIOES 标签体系。** 命名实体识别等信息抽取任务用前缀标签表示实体的边界与类型。**BIO**（对应 IOB2 编码）使用 `B-X`（实体 $X$ 的开始）、`I-X`（实体 $X$ 的内部/继续）、`O`（非实体）；**BIOES** 增加 `E-X`（实体结束）和 `S-X`（单 token 实体）；**BILOU** 与 BIOES 等价，使用 `L-X`/`U-X` 记法（仅字母不同）。例如 “New York City” 作为一个 PER 实体，在 BIO 下是 `B-PER I-PER I-PER`，在 BIOES 下是 `B-PER I-PER E-PER`；“Beijing” 在 BIOES 下是 `S-PER`，单个 “New” 在 BIO 下是 `B-PER`。标签体系的选择影响解码约束与边界歧义：BIO 允许某些后续边界靠模型学习，而 BIOES 使结束/单例状态显式化；但 BIO/BIOES 都无法自动消除标注规范或模型不确定带来的实体边界歧义。

**假设与成立条件。** 线性链 CRF 的核心假设是条件分布按链上局部势分解，且配分函数有限（参数有限、$\mathcal Y$ 有限）。它不要求 $P(x)$ 的模型，也不要求观测条件独立；因此比 HMM 更灵活。代价是：推理依赖链结构可分解；训练需要完整标签序列；若所有标签序列都必须合法，需把非法转移的势设为 0（对数分数 $-\infty$）或只在合法集合上归一化。对于 BIO 约束，一个常见实现是把非法转移的转移分数设为一个极大负数（如 $-10^9$），并在前向/后向/Viterbi 中保留它；数学上等价于该转移势为 0。**注意**：如果只在解码时加掩码、训练时仍对所有（包括非法）序列归一化，那么模型会浪费概率质量在非法序列上，且合法路径的条件概率不再和为 1；要做严格的受约束 CRF，训练时的配分函数也必须在合法路径集合上求和（或对非法路径设零势）。

## 推导：条件似然、配分函数、梯度与约束解码

### 1. 从局部势到全局条件概率与负对数似然

按一阶链的局部势 $\Psi_t(i,j)=\exp(A(i,j)+e(x,t,j))$（起始/终止另有因子），则

$$
P_\theta(y\mid x)=\frac1{Z_\theta(x)}\prod_{t=1}^{T}\Psi_t(y_{t-1},y_t),
\qquad
Z_\theta(x)=\sum_{y_{1:T}}\prod_{t=1}^{T}\Psi_t(y_{t-1},y_t).
$$

这等价于上面的特征线性和形式，因为 $\exp(\sum_k\theta_kf_k)=\prod_t\exp(\sum_k\theta_k f_k)$（把相同位置的局部特征归入 $\Psi_t$）。给定训练集 $\{(x^{(n)},y^{(n)})\}_{n=1}^{N}$，条件对数似然与负对数似然为

$$
\ell(\theta)=\sum_{n=1}^{N}\left[s_\theta(x^{(n)},y^{(n)})-\ln Z_\theta(x^{(n)})\right],
\qquad
\mathcal L(\theta)=-\ell(\theta)+\frac{\lambda}{2}\|\theta\|_2^2.
$$

$-\ell$ 关于 $\theta$ 是凸函数：$s_\theta$ 线性，$\ln Z_\theta$ 是 log-sum-exp（凸），减去线性项不破坏凸性；加上 L2 正则仍凸，因此全局最优可求（局部最优即全局最优）。这与 HMM 的计数 MLE（无约束时闭式）不同：CRF 需要优化数值方法。

### 2. 前向–后向计算配分函数与边缘

定义前向消息

$$
F_t(j)=\sum_{y_{1:t}:y_t=j}\prod_{u=1}^{t}\Psi_u(y_{u-1},y_u),
\qquad
F_t(j)=\Psi_t(\cdot,j)\text{ 意义下 }\sum_{i=1}^{K}F_{t-1}(i)\Psi_t(i,j),
$$

边界 $F_1(j)=\Psi_1(\langle s\rangle,j)$，则

$$
Z_\theta(x)=\sum_{j=1}^{K}F_T(j).
$$

后向消息 $B_t(i)$ 表示从 $t$ 时刻标签 $i$ 到终点的所有后缀乘积之和：$B_T(i)=\Psi_{T+1}(i,\langle e\rangle)$（或在终止分数为 0 时 $B_T(i)=1$），递推

$$
B_t(i)=\sum_{j=1}^{K}\Psi_{t+1}(i,j)B_{t+1}(j).
$$

由此得到位置边缘与相邻标签对边缘：

$$
\gamma_t(j)=P_\theta(y_t=j\mid x)=\frac{F_t(j)B_t(j)}{Z_\theta(x)},
\qquad
\xi_t(i,j)=P_\theta(y_{t-1}=i,y_t=j\mid x)
=\frac{F_{t-1}(i)\Psi_t(i,j)B_t(j)}{Z_\theta(x)}.
$$

时间 $\mathcal O(TK^2)$，空间 $\mathcal O(TK)$。与 HMM 的 $\alpha,\beta$ 相比，消息项不再是随机概率转移，而是势函数乘积；但求和结构完全同构。若势中有硬约束（$\Psi_t(i,j)=0$），它会自动从 $F,B,Z,\gamma,\xi$ 中排除非法路径，无需额外处理（除非数值上出现全零）。

### 3. 梯度：经验计数减模型期望

对单个样本，条件对数似然对特征权重 $\theta_k$ 求导：

$$
\frac{\partial \ell}{\partial \theta_k}
=\sum_t f_k(y_{t-1},y_t,x,t)
-\frac{1}{Z_\theta(x)}\sum_{y'}\exp\bigl(s_\theta(x,y')\bigr)\sum_t f_k(y'_{t-1},y'_t,x,t)
=f_k(x,y)-\mathbb E_{P_\theta(\cdot\mid x)}\bigl[f_k(x,y')\bigr].
$$

关键推导只剩一句：$\partial_\theta\ln Z=\mathbb E_{P_\theta}[f_k]$，因为对 $\ln\sum_{y'}\exp(s_\theta(x,y'))$ 求导会产生按 $\exp(s_\theta)/Z$ 加权求和。把特征分为两类：

- **转移特征** $f_k(y_{t-1},y_t)=\mathbf 1[y_{t-1}=i,y_t=j]$：梯度是该转移的**经验计数**减去模型期望计数 $\sum_{t=2}^{T}\xi_t(i,j)$（再加上起始/终止边缘）。对每个 $(i,j)$ 都能由前向–后向边际得到。
- **节点/发射特征** $f_k(y_t,x,t)=\mathbf 1[y_t=j]\cdot\phi_k(x,t)$：梯度是 $\sum_t\mathbf 1[y_t=j]\phi_k(x,t)-\sum_t\gamma_t(j)\phi_k(x,t)$。它只在活跃特征上非零，可以用稀疏更新。

多个样本的梯度就是逐样本梯度求和；加入 L2 正则后加 $\lambda\theta_k$。这解释了为什么训练 CRF 比 HMM 计数慢：每轮参数更新都要对每个训练句做前向–后向（$\mathcal O(TK^2)$ 加特征内积），通常用 L-BFGS、SGD/Adam 配套批次与稀疏特征。对于大规模神经 CRF（下方），节点特征被神经网络的发射分数取代，转移矩阵仍用同样的梯度形式（期望转移计数来自前向–后向）。

### 4. Viterbi 解码与 BIO/BIOES 约束

预测最可能标签序列等价于最大化分数（因为 $Z(x)$ 与 $y$ 无关）：

$$
\hat y=\arg\max_{y\in\mathcal Y^T}s_\theta(x,y).
$$

定义 $\delta_t(j)=\max_{y_{1:t-1}}s(x,y_{1:t-1},y_t=j)$，递推 $\delta_t(j)=e(x,t,j)+\max_i[\delta_{t-1}(i)+A(i,j)]$，回溯指针 $\psi_t(j)=\arg\max_i[\delta_{t-1}(i)+A(i,j)]$（含起始分数初始化与终止分数选择），时间 $\mathcal O(TK^2)$、空间 $\mathcal O(TK)$ 保存指针（或分治重算）。若转移矩阵中非法转移的分数为 $-\infty$（或足够大的负数），Viterbi 自动只在合法路径上搜索。

对 BIO 约束（以实体类型 $X,Y$ 为例，`O` 为非实体），合法转移表为：

| 前一状态 / 后一状态 | `O` | `B-X` | `I-X` | `B-Y` | `I-Y` |
| --- | --- | --- | --- | --- | --- |
| 起始 $\langle s\rangle$ | 允许 | 允许 | **禁止** | 允许 | **禁止** |
| `O` | 允许 | 允许 | **禁止** | 允许 | **禁止** |
| `B-X` | 允许 | 允许 | 允许 | 允许 | **禁止** |
| `I-X` | 允许 | 允许 | 允许 | 允许 | **禁止** |
| `B-Y` | 允许 | 允许 | **禁止** | 允许 | 允许 |
| `I-Y` | 允许 | 允许 | **禁止** | 允许 | 允许 |

即：`I-X` 只能接在 `B-X` 或 `I-X` 之后；`O` 与任何 `B-*` 可以出现在任意合法前驱之后；句首不能是 `I-*`。BIOES 的规则类似但更严格：`I-X` 与 `E-X` 只能接在 `B-X` 或 `I-X` 之后；`E-X`/`S-X` 结束一个实体，之后不能直接跟同一实体的 `I-X`/`E-X`；`S-X` 不能与同实体内部标签相邻。把这些非法转移的分数设为零势，训练（配分函数）与解码（Viterbi）就能精确排除非法序列。若模型不是 CRF，而是逐 token 独立分类器，则“约束解码”需要额外小心：先算每 token 的发射 logits，再用带掩码的 Viterbi 求全局最高分合法路径；这只是一个受约束的评分函数上的精确解码，不是对条件概率分布的精确归一化，除非你把训练目标改为序列级 CRF 或显式校准。

## 算法、机制与复杂度

下面给出线性链 CRF 训练与受限 Viterbi 解码的核心流程；神经 CRF 把发射分数 $e(x,t,j)$ 交给编码器计算，其余步骤相同。

```text
输入: 训练集 {(x, y*)}, 标签集大小 K, 转移/发射特征模板, L2 系数 λ
输出: CRF 权重 θ（含转移矩阵 A 与发射特征权重）

# 一步训练（随机梯度/L-BFGS 的一次目标与梯度计算）
for 每个句子 (x, y*):
    # 1. 计算发射分数 e[t][j] = θ_node^T φ(x,t,j)
    #    （传统 CRF 用稀疏特征点积；BiLSTM-CRF 由编码器输出 e[t]）
    # 2. 前向递推（log 域或用 log-sum-exp）
    F[1][j] = start[j] + e[1][j]
    for t = 2..T:
        for j: F[t][j] = e[t][j] + logsumexp_i (F[t-1][i] + A[i][j])
    logZ = logsumexp_j (F[T][j] + end[j])
    # 3. 后向得到 γ, ξ（若需期望特征计数）
    # 4. 目标 L = -(score(x,y*) - logZ) + λ/2 ||θ||^2
    # 5. 梯度（对 L）：对转移 (i,j) 为 Σ_t ξ[t][i][j] - gold_count(i,j) + λθ_ij
    #         对节点特征为期望计数减 gold 计数，并加 λθ
    θ ← θ - η ∇L         # 或用 L-BFGS/Adam

# 受限 Viterbi 解码（含 BIO 转移掩码；log 域）
for j in 1..K:
    δ[1][j] = start[j] + e[1][j]      # 若 j 为非法起始标签（I-*），令为 -∞
    ψ[1][j] = none
for t = 2..T:
    for j in 1..K:
        i_star = argmax_i (δ[t-1][i] + A[i][j])  # A 中非法转移为 -∞
        δ[t][j] = δ[t-1][i_star] + A[i_star][j] + e[t][j]
        ψ[t][j] = i_star
best_end = argmax_j (δ[T][j] + end[j])
回溯 ψ 得到合法路径 y_hat
```

**复杂度。** 传统线性链 CRF 训练每一步的时间为 $\mathcal O(TK^2 + T K F_{\text{active}})$ 级别（$F_{\text{active}}$ 是活跃特征数/每位置稀疏特征数），空间 $\mathcal O(TK + \text{模型参数})$；解码 $\mathcal O(TK^2)$。BiLSTM–CRF 的前向编码器（BiLSTM）在 $\mathcal O(T D^2)$ 级别（$D$ 为隐藏维度，具体取决于是否用 cuDNN/批处理），CRF 层增加 $\mathcal O(TK^2)$；训练还要反传通过 CRF 层与前向算法。若只用编码器 token 分类 + 转移矩阵 + Viterbi，编码器常是现代 Transformer 的自注意力（训练并行，但单句复杂度随序列长度增长），解码增加 $\mathcal O(TK^2)$；如果只用逐 token 独立 softmax，解码是 $\mathcal O(TK)$，但没有全局标签约束，需要后处理或约束搜索。数值上，CRF 的 log 域递推要小心 $-\infty$掩码与 `logsumexp` 的数值稳定；若用加负大常数代替 $-\infty$，要保证它远小于所有合法分数差，否则会“泄漏”概率质量。

**神经序列标注架构。** ① **BiLSTM–CRF**：每个 token 先转为词嵌入（可拼接字符级 CNN/LSTM、预训练词向量），输入双向 LSTM 得到上下文表示 $h_t=[\overrightarrow h_t;\overleftarrow h_t]$，线性层投影为 $K$ 维发射分数 $e_t\in\mathbb R^K$；上面接线性链 CRF，参数是 $K\times K$ 转移矩阵和起始/终止向量。训练目标通常是句级负对数似然 $\mathcal L=-\sum_n[\text{score}(x^{(n)},y^{(n)})-\ln Z(x^{(n)})]$，用 Viterbi 解码（BiLSTM 的细节归 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)）。由于编码器已看到整句，CRF 的发射分数不再有 HMM 的观测独立限制；转移矩阵仍显式建模相邻标签偏好与 BIO 约束。② **编码器 token 分类 + 转移矩阵**：用 Transformer/BERT 类编码器对每个 token 输出表示，接线性分类头得到 logits；最简单的形式是对每个位置独立做 softmax/交叉熵（token classification），再通过 BIO 后处理或带转移矩阵的 Viterbi 解码得到合法标签序列。也可以把它升级为“神经 CRF 层”：用编码器 logits 作发射分数、加转移矩阵并用前向算法训练序列似然。两种做法的差别在于训练时是否对整条标签序列做全局归一化、以及转移矩阵是否参与序列似然，而不是编码器本身；当标注数据充足且标签依赖较弱时，独立 token 分类 + 约束解码通常更简单、训练更快；当标签转移规则强、实体边界一致性和低资源场景重要时，CRF 层/序列级目标通常更稳。

**Collobert 2011 的位置。** [Collobert et al., 2011](source:collobert-2011) 展示了统一的神经网络多任务架构：使用词嵌入和窗口/卷积特征端到端学习 POS、组块、NER、语义角色标注等任务，用共享表示替代大量任务特定手工特征，并用序列级/结构化的标注训练目标处理标签序列（不是 BiLSTM–CRF）。**它是前馈/卷积风格的多任务神经架构，不是 BiLSTM–CRF**（BiLSTM–CRF 是后来把双向循环编码器与线性链 CRF 层结合起来的架构）。这一区分很重要：Collobert 2011 证明了“学到的嵌入 + 局部上下文特征 + 结构化输出”可以挑战传统特征工程；BiLSTM–CRF 则额外提供双向长程循环表示与明确的线性链 CRF 层。后续“编码器 token 分类/神经 CRF”把这一思路推广到 Transformer 编码器与更大的预训练表示，但 BIO/BIOES 约束与精确解码的必要性并没有消失。

## 手算示例：两标签 CRF 配分函数与 BIO 约束 Viterbi

### 示例一：两标签线性链 CRF 的配分函数与梯度

设标签集为 $\{O,B\}$（$K=2$），句子长度 $T=2$。起始/终止分数为 0，转移分数矩阵（按 $O,B$ 顺序）和发射分数为

$$
A=\begin{pmatrix}0.5&0.2\\0.1&0.3\end{pmatrix}
\quad(\text{行}=t-1\text{ 标签，列}=t\text{ 标签}),\qquad
e_1=(0.4,0.0),\quad e_2=(0.0,0.6).
$$

路径分数为 $s(O,O)=0.5+0.4+0=0.9$，$s(O,B)=0.2+0.4+0.6=1.2$，$s(B,O)=0.1+0+0=0.1$，$s(B,B)=0.3+0+0.6=0.9$。于是

$$
Z=\sum_{y_1,y_2}e^{s(y_1,y_2)}
=e^{0.9}+e^{1.2}+e^{0.1}+e^{0.9}
\approx2.4596+3.3201+1.1052+2.4596=9.3445.
$$

四条路径的条件概率分别为 $0.2632,0.3553,0.1183,0.2632$（和为 1）。用前向算法验证：$F_1(O)=e^{0.4}=1.4918$，$F_1(B)=1$；$F_2(O)=[1.4918e^{0.5}+1\cdot e^{0.1}]e^0=2.4596+1.1052=3.5648$，$F_2(B)=[1.4918e^{0.2}+1\cdot e^{0.3}]e^{0.6}=(1.8221+1.3499)\times1.8221\approx5.7797$，$Z=3.5648+5.7797=9.3445$，与枚举一致。

若黄金标签是 $y^*=(O,B)$，其对数条件概率为 $1.2-\ln 9.3445\approx1.2-2.2348=-1.0348$，负对数似然约 $1.0348$。对转移特征 $A_{O,B}$ 的梯度（单样本）为

$$
\frac{\partial \ell}{\partial A_{O,B}}
=\mathbf 1[y^*=(O,B)]-P(O,B)\approx1-0.3553=0.6447,
$$

对 $A_{O,O}$ 的梯度为 $0-P(O,O)\approx-0.2632$。这直观展示了“经验计数减期望计数”：正确路径的转移被奖励，所有路径按条件概率分摊期望转移计数被惩罚。优化一步后 $A_{O,B}$ 会上升，使黄金路径更可能。

### 示例二：BIO 约束下的 Viterbi 精确解码

设一个三 token 句子，标签集为 $\{O,B,I\}$（为简洁只保留一种实体类型，按 $O,B,I$ 编号）。给定（已训练好的）发射分数如下（这里用自然对数分数；转移分数全为 0，非法转移为 $-\infty$）：

| 位置 $t$ | $O$ | $B$ | $I$ |
| --- | ---: | ---: | ---: |
| 1 | 0.0 | 1.0 | 3.0 |
| 2 | 0.0 | 0.5 | 2.0 |
| 3 | 3.0 | 0.0 | 0.0 |

BIO 约束：句首不能为 $I$；`I` 只能接在 `B` 或 `I` 之后（即 $O\to I$ 非法）；其他转移允许。若不做约束、逐位置取最大发射分数，得到 $(I,I,O)$，分数为 $3+2+3=8$——但句首 `I` 非法。

带约束 Viterbi：$t=1$ 时 $\delta_1(O)=0,\delta_1(B)=1,\delta_1(I)=-\infty$。$t=2$：

- $\delta_2(O)=\max(0,1,-\infty)+0=1$（来自 $B$）；
- $\delta_2(B)=\max(0,1,-\infty)+0.5=1.5$（来自 $B$）；
- $\delta_2(I)=\max(\delta_1(B),\delta_1(I))+2.0=1+2=3.0$（只能来自 $B$）。

$t=3$：

- $\delta_3(O)=\max(1,1.5,3.0)+3.0=6.0$（来自 $I$）；
- $\delta_3(B)=\max(1,1.5,3.0)+0=3.0$（来自 $I$）；
- $\delta_3(I)=\max(\delta_2(B),\delta_2(I))+0=3.0$（来自 $I$）。

终点最优为 $O$（6.0），回溯 $O\leftarrow I\leftarrow B$，合法路径为 $(B,I,O)$，分数 $1+2+3=6.0$。若只做逐 token argmax 再做 BIO 后处理，可能得到不同或近似的路径；带掩码 Viterbi 直接在合法路径集合上取全局最优。注意本示例假设转移分数为 0；真实 CRF 中训练会让合法转移得分升高、非法转移被掩码，解码结果取决于发射与转移的联合分数，而不是简单的启发式规则。

## 对比与权衡：HMM、CRF 与神经标注器

| 维度 | HMM | 线性链 CRF | BiLSTM–CRF / 编码器 token 分类 |
| --- | --- | --- | --- |
| 建模对象 | 生成式 $P(y,x)=P(y)P(x\mid y)$ | 判别式 $P(y\mid x)=e^{s(x,y)}/Z(x)$ | 判别式/序列级或 token 级；编码器输出特征，CRF 层或独立分类头 |
| 观测假设 | 给定标签后观测独立、只依赖当前状态 | 无观测生成假设；特征可依赖整句 $x$、邻词、词典 | 双向/自注意力编码器捕获上下文；无 HMM 发射独立性限制 |
| 标签依赖 | 一阶马尔可夫链；参数由转移计数 | 一阶链的转移分数 $A_\theta(i,j)$；全局归一化 | CRF 层保留一阶转移与全局归一化；独立 token 分类只靠后处理/转移矩阵 |
| 训练 | 有监督计数 MLE（闭式）或 Baum–Welch EM | 凸的负对数似然，前向–后向梯度 + L-BFGS/SGD | 端到端反向传播；CRF 层需对每句做前向–后向/配分函数；token 分类为逐位置交叉熵 |
| 特征 | 发射/转移计数，需平滑与词形回退 | 任意稀疏特征模板（词形、邻词、词典、交叉特征） | 学习到的嵌入/上下文向量，可预训练；无需手工特征 |
| 样本效率 | 假设正确时小数据可估；假设错误偏差大 | 判别式通常需更多标注，特征丰富且无生成约束；小数据需强正则 | 预训练可大幅改善小数据；从零训练通常需较多标注 |
| 解码 | Viterbi $\mathcal O(TK^2)$；或后验解码 | Viterbi $\mathcal O(TK^2)$；硬约束通过零势/掩码 | Viterbi/受限解码（若带转移层或掩码）；独立 token 分类 $\mathcal O(TK)$ |
| 典型风险 | 发射独立性、Markov、零概率、标签偏置（在生成方向） | 特征工程/过拟合；全局归一化成本；非法序列若未纳入训练归一化会破坏概率解释 | 计算/显存成本；编码器与标签约束耦合弱时输出非法标签；标注噪声与长尾实体 |

**为什么选 CRF 而不是 HMM？** 若标注数据充足、特征丰富（如词形、邻词、词典、上下文交叉特征）、且不希望观测生成假设束缚，CRF 直接优化条件似然，通常比 HMM 在 NER/POS 上更准；它通过全局归一化避免了 MEMM 的标签偏置。若数据极少、需要生成故事/隐状态概率、想要闭式计数与快速训练，HMM 仍有优势；若拥有大规模预训练编码器与充足标注，神经标注器通常更强，且 CRF 层可作为结构约束与标签一致性模块保留。**“CRF 是否比 HMM 好”没有无条件答案**：取决于假设是否成立、特征与数据规模、训练/推断预算以及是否需要生成概率。

## 成立条件、反例与常见误区

1. **“CRF 只是给 HMM 加更多特征。”** 反例：HMM 的概率是生成式的 $P(y,x)$，发射是 $P(x_t\mid y_t)$ 的条件分布且观测独立；线性链 CRF 直接定义 $P(y\mid x)=e^{\theta^\top f(x,y)}/Z(x)$，归一化是对所有标签序列的全局求和，特征可以依赖整句 $x$、邻词和位置。二者即使转移/发射形式看起来相似，训练目标、编码对象（生成 vs 判别）与概率解释都不同；更准确的说法是“线性链 CRF 与 HMM 共享链式前向–后向结构，但建模方向与归一化不同”。
2. **“CRF 没有隐状态假设，所以不需要结构约束。”** 反例：CRF 仍假设标签链是一阶（或指定阶数）因子图；若实体边界依赖长程嵌套/共指，线性链需要高阶特征或更强编码器。仍需用转移势或硬掩码保证 BIO 合法性，且配分函数/解码复杂度随标签数与阶数增长；链结构破坏了精确推断的成本假设就需要近似方法。
3. **“训练时用独立 softmax，解码时加 BIO 掩码，就等价于 CRF。”** 反例：独立 softmax 训练的是每个位置的 $P(y_t\mid x)$，不建模序列联合分布；在解码时只对打分函数做 Viterbi 约束并不改变训练目标，得到的不是精确归一化的条件序列概率，也没有校准的 $P(y\mid x)$。若需要序列概率、边缘与全局一致性，应在训练目标中使用受约束的序列级 CRF 归一化（$Z$ 也只对合法序列求和）。
4. **“CRF 的转移矩阵和 BIO 约束只是后处理，不影响训练。”** 反例：若训练时配分函数包含非法序列、解码时才屏蔽，则模型把概率质量分配给不可能输出的序列，合法路径概率之和不等于 1（在解码掩码下需重新归一化）；严格做法是把非法转移的势设为零并让前向/后向/配分函数都感知，或明确区分“无约束概率模型 + 约束解码”并单独做校准/验证。
5. **“BIO 标签能自动保证实体类型正确；BIOES 一定更好。”** 反例：BIO 允许 `B-PER B-LOC` 等相邻实体（只要转移合法），类型与边界仍由数据和标注规范决定；`B-X I-X` 与 `B-X I-Y` 的非法混合可被转移约束排除，但“New York”应标成一个 PER 还是两个实体，取决于标注指南，模型无法自动知道。BIOES 把结束/单例显式化，减少一些解码歧义，但增加标签数（每类 4 个 + O）、训练数据稀疏，且在模糊边界上未必优于 BIO；需要按任务和标注一致性验证。
6. **“Collobert 2011 就是 BiLSTM–CRF。”** 反例：Collobert et al. 2011 的核心是共享词嵌入 + 窗口/卷积特征的多任务前馈网络，年代早于 BiLSTM–CRF 的流行；它证明了分布式特征与多任务共享可替代大量手工特征，但并没有双向 LSTM 编码器。把二者混同会误判历史演进与模型结构：“BiLSTM 编码器 + 线性链 CRF 层”是后续架构，而 Collobert 2011 代表的是前馈/卷积特征 + 序列级训练的路线。
7. **“神经序列标注不需要精确解码，因为编码器已经很强。”** 反例：即使 BiLSTM/Transformer 发射分数很好，若用独立 argmax 或朴素 BIO 后处理，仍可能输出非法标签（如句首 `I-X`、`O→I-X`）或局部不一致；精确 Viterbi/约束解码可保证合法性并优化序列级目标。当然，如果标签空间极小、约束简单且解码成本敏感，独立 token 分类加上简单的修正规则也可能足够——这取决于任务、标签体系与上线约束。

## 前沿与开放问题

CRF 的线性链公式与 Viterbi 早已成熟，2024 年后的前沿更多出现在“神经/LLM 表示 + 结构约束 + 精确解码”的组合上，以及如何评估它们在真实任务中的收益：

- **预训练编码器、LLM few-shot 与经典方法在文本任务上的边界。** 2026 年 KONVENS 2026 同行评议工作 [Fröhlich et al., 2026](source:nlp-textclass-llm-2026) 在 GermEval 2026 德语攻击性语言检测中系统比较经典机器学习、ModernGBERT-134M 编码器与 Qwen2.5-14B few-shot，并考察多数投票集成。虽然该任务属于文本分类而非 token 级 BIO 标注，它提供了一个重要提醒：监督编码器/经典方法在数据与标签明确时仍可与 LLM few-shot 竞争，LLM 并非自动在所有任务上占优；域外泛化、类不平衡与标注偏差是共同挑战。把这个结论外推到 NER/序列标注需谨慎：token 级边界约束、标注噪声与实体长尾会改变模型排序，这是开放且需实证的问题（见 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)）。
- **结构约束与受限生成/解码。** 结构化输出与文法约束解码（例如 2023 年同行评议工作 [Geng et al., 2023](source:grammar-decoding-2023) 提出的文法引导解码；作为背景而非 2024 后工作）试图在生成阶段强制输出满足语法/格式约束；2025 年 OpenAI 的结构化输出指南把 JSON Schema 约束产品化（[openai-structured-outputs](source:openai-structured-outputs)）。在序列标注中，与之对应的是“神经/LLM 发射分数 + 转移矩阵/有限状态约束 + 精确 Viterbi/FST 解码”。开放问题包括：如何在 LLM 输出词级标签时保持精确约束与校准概率、约束解码是否损害语义质量、以及如何统一 CRF 训练目标与大规模预训练目标（见 [形式语言与自动机](topic:fnd.nlp.formal) 中的加权有限状态转导）。
- **形式语言类与结构泛化基准。** 2026 年预印本 [DuSell et al., 2026](source:formal-lang-bench-2026) 对神经网络在形式语言类上的系统基准评测，回应理论分析与实证覆盖不足的问题。对序列标注而言，标签约束是一个有限状态/正则结构，模型是否在长度泛化、分布外标签组合与嵌套结构上真正掌握约束，不能只看域内 F1；该工作为预印本，训练/解码方式交互、评测覆盖与架构差异仍是开放问题。

## 自测与面试追问

以下为自测题与答案要点，不是企业真题。

1. **概念题**：写出线性链 CRF 的条件分布与配分函数，并说明它与 HMM 在建模对象上的区别。  
   *答案要点*：$P_\theta(y\mid x)=\exp(\sum_t\sum_k\theta_kf_k(y_{t-1},y_t,x,t))/Z_\theta(x)$，$Z_\theta(x)=\sum_{y'}\exp(\cdots)$；HMM 建模生成式联合 $P(y,x)=P(y)P(x\mid y)$ 并要求观测独立，CRF 直接建模条件 $P(y\mid x)$，特征是任意上下文函数，归一化对所有标签序列全局进行。
2. **推导题**：推导 CRF 条件对数似然对发射/转移特征权重的梯度，并说明如何在前向–后向中计算。  
   *答案要点*：$\partial\ell/\partial\theta_k=f_k(x,y^*)-\mathbb E_{P_\theta(\cdot\mid x)}[f_k(x,y')]$；转移特征的期望计数是 $\sum_t\xi_t(i,j)$，节点特征期望是 $\sum_t\gamma_t(j)\phi_k(x,t)$，$\gamma,\xi$ 由前向/后向消息归一化得到；$Z=\sum_jF_T(j)$，$\ln Z$ 的导数是模型期望特征。
3. **计算题**：在示例一的两标签 CRF 中，写出四条路径的分数、$Z$、黄金路径 $(O,B)$ 的负对数似然与转移 $A_{O,B}$ 的梯度。  
   *答案要点*：路径分数 $0.9,1.2,0.1,0.9$；$Z=e^{0.9}+e^{1.2}+e^{0.1}+e^{0.9}\approx9.3445$；$-\ln P(O,B\mid x)=-(1.2-\ln Z)\approx1.0348$；梯度 $=1-P(O,B)=1-0.3553=0.6447$。
4. **应用/设计题**：给你一个只有少量标注数据的 NER 任务，你会如何在 BiLSTM–CRF、编码器 token 分类 + 转移矩阵、以及带约束的独立 token 分类之间选择？BIO 约束应放在哪里？  
   *答案要点*：少量标注优先考虑预训练编码器（如 Transformer）＋ CRF 层/序列级目标，以减少过拟合、利用上下文并保持标签转移一致；若数据更少/延迟受限，可用预训练编码器 token 分类 + 转移矩阵/受限 Viterbi 解码。BIO 约束应通过转移矩阵零势/掩码或受限解码实现：若用 CRF 训练，配分函数也必须只对合法序列求和；若只用独立 softmax 训练，解码掩码只是约束搜索而非精确序列概率，需单独验证/校准并检查非法输出。
5. **辨析题**：为什么说“训练时独立 softmax、解码时加 BIO 掩码”不等价于 CRF？如果只做解码掩码会有什么后果？  
   *答案要点*：CRF 训练目标是对合法标签序列的全局条件似然（含配分函数），独立 softmax 目标是逐位置条件似然、假设标签独立；解码掩码不改变训练目标与参数估计，得到的分数并未对所有合法序列归一化，序列概率/边缘/校准都不成立，且模型可能在训练中学习到互相矛盾的局部标签偏好。后果包括：输出仍需后处理、置信度不可靠、非法序列概率质量未消失（若 Z 含非法路径则合法路径概率和小于 1），在低资源或强约束下性能差距明显。

## 参考资料与覆盖检查

- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：序列标注、CRF、Viterbi 与标签体系教材内容（[slp3](source:slp3)）。
- Ronan Collobert et al., *Natural Language Processing (Almost) from Scratch*（JMLR, 2011）：统一神经网络多任务架构、分布式词表示与多任务序列标注（[collobert-2011](source:collobert-2011)）。
- Fröhlich et al., *OOM@GermEval Shared Task 2026: Classical ML, ModernGBERT, and Few-Shot LLMs for German Offensive Language Detection*（KONVENS 2026，同行评议）：经典方法/编码器/LLM few-shot 的文本任务对比（[nlp-textclass-llm-2026](source:nlp-textclass-llm-2026)）。
- Geng et al., *Grammar-Constrained Decoding for Structured NLP Tasks without Finetuning*（2023，同行评议）：文法引导的受限解码（[grammar-decoding-2023](source:grammar-decoding-2023)）。
- Brian DuSell et al., *Benchmarking Neural Networks on Formal Language Classes*（arXiv 预印本, 2026）：形式语言类上的神经网络结构/泛化基准（[formal-lang-bench-2026](source:formal-lang-bench-2026)）。
- 一般 CRF 理论、指数族性质与 HMM/MEMM/CRF 比较的交叉参考：[朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① 线性链 CRF 的条件似然与配分函数（一般理论交叉引用 `fnd.ml.classical`）——见“定义”与推导 1、2；② 特征函数、转移矩阵与 Viterbi 解码——见“特征函数与特征模板”、推导 4 与算法伪代码；③ BiLSTM–CRF 与编码器 token 分类 + 转移矩阵——见“神经序列标注架构”及对比表；④ CRF 相对 HMM 的判别式优势与结构化约束——见“对比与权衡”与误区 1、2；⑤ BIO/BIOES 标签体系与精确解码约束——见“BIO/BIOES 标签体系”、合法转移表、手算示例二与误区 5。边界上，HMM 的前向–后向、Baum–Welch 与词性标注应用归 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi)，一般 CRF/EM 理论归 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)，任务级标签体系与指标归 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)，循环网络结构细节归 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)。
