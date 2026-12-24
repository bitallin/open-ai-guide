---
uid: fnd.nlp.lm.hmm-viterbi
kind: unit
title: HMM、维特比与序列标注
description: 以词性标注和生物序列分析为场景，讲解 HMM 的生成假设、前向–后向似然、Viterbi 解码、有监督计数与 Baum–Welch 学习，并手算完整数值例子。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

词性标注（part-of-speech tagging）要为一个词序列 $w_1,\dots,w_T$ 分配词性标签 $t_1,\dots,t_T$，例如把 “fish sleep” 标成“名词 动词”而不是“动词 名词”。困难有三层：**歧义**——同一个词在不同上下文有不同词性（“book” 可作名词或动词）；**标签依赖**——相邻词性并非独立（限定词后更可能是形容词或名词，而不是动词）；**数据有限**——词表很大，很多词在训练语料中出现次数很少，不能为每个词每种词性都估出可靠发射概率。若枚举所有 $K^T$ 条标签路径逐一打分，计算量随句长指数增长。

隐马尔可夫模型（hidden Markov model, HMM）用一条不可见的隐状态链（词性）解释可见的词序列：词性按马尔可夫链转移，每个词性按发射分布生成当前词。它把“联合打分”变成“状态链上的局部乘积”，于是可以在 $\mathcal O(TK^2)$ 时间内精确计算序列似然、边缘后验与最可能的标签路径。从 20 世纪 70—80 年代的语音识别，到 90 年代的词性标注与生物序列分析，HMM 的经典应用覆盖 POS、命名实体与组块、CpG 岛检测、基因结构预测和蛋白质家族 profile HMM；它也是理解 CRF、序列到序列模型与神经标注器的起点（教材应用见 [slp3](source:slp3)、[nltk-book](source:nltk-book)）。

本单元聚焦 **NLP/生物序列中的应用、标注公式与数值实现**。HMM 的一般定义、抽象前向–后向推导、EM 的收敛性和生成式/判别式的一般比较已在 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm) 中系统展开；本单元为便于复算，以标注与生物序列应用为主线保留完整递推与数值例子，并把重点放在标签体系、发射表、解码与训练流程上。学完本单元，你应能：

- 写出 HMM 的生成假设与联合概率，区分转移概率、发射概率、起始/结束概率，并说明词性标注中哪些量可以直接计数、哪些必须平滑；
- 从前向递推完整推导观测序列似然，写出后向递推与 $\gamma_t(j)$、$\xi_t(i,j)$ 的关系，并解释缩放/对数域的必要性；
- 推导 Viterbi 递推、回溯与复杂度，区分 Viterbi 路径解码与逐位置后验解码；
- 推导有监督计数 MLE 与无监督 Baum–Welch/EM 的 M 步更新，说明 HMM 在词性标注和生物序列中的具体用法与失效条件；
- 手算一个两状态、两时刻 HMM 的前向、后向、Viterbi 与一轮 EM 更新，核对每个中间量与归一化。

## 先修、直觉与符号假设

先修包括 [概率论与统计推断](topic:fnd.math.probability) 中的条件概率、链式法则、边缘化与期望，尤其是 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 与 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)；[机器学习与优化](topic:fnd.ml.classical) 中的 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm) 提供一般理论背景；以及动态规划基础（见 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp)）。NLP 任务层面的标签体系和评估指标见 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)，本单元从模型与解码角度使用它们。

**直觉图像：沿着格子走一条看不见的路。** 每个时刻 $t$ 有 $K$ 个可能状态（例如 $K$ 个词性），排成一列；状态之间按转移概率相连，每个状态向当前观测词发射一个词。观测词序列是已知的，但真实路径 $t_{1:T}$ 是隐藏的。前向算法像“把到达每个格子的所有路径概率相加”，Viterbi 像“在每个格子只保留分数最高的那条入边”，后向算法则从终点往前汇总；Baum–Welch 用前向与后向算出的“每个时刻处于某状态、每条转移被经过”的期望次数，反过来更新转移和发射概率。

<figure class="theory-figure">
<svg viewBox="0 0 640 250" role="img" aria-labelledby="hmm-lat-title hmm-lat-desc" xmlns="http://www.w3.org/2000/svg">
<title id="hmm-lat-title">两状态三时刻的 HMM 状态格与观测</title>
<desc id="hmm-lat-desc">图中横轴为三个时刻，纵轴为 N 与 V 两个隐状态，实线箭头表示状态转移，虚线向下箭头表示从状态发射观测词 fish、sleep、run，展示前向求和与 Viterbi 取最大对应的格路径。</desc>
<defs><marker id="hmm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="none" stroke="#8aa0b3" stroke-width="1.5">
<rect x="70" y="38" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="70" y="118" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="280" y="38" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="280" y="118" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="490" y="38" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="490" y="118" width="88" height="36" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="86" y="200" width="56" height="28" rx="5" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="296" y="200" width="56" height="28" rx="5" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="506" y="200" width="56" height="28" rx="5" fill="#f2ece2" stroke="#9a6b2f"/>
</g>
<g stroke="#586779" stroke-width="1.6" marker-end="url(#hmm-arrow)">
<line x1="158" y1="56" x2="274" y2="56"/>
<line x1="158" y1="74" x2="274" y2="130"/>
<line x1="158" y1="132" x2="274" y2="60"/>
<line x1="158" y1="136" x2="274" y2="136"/>
<line x1="368" y1="56" x2="484" y2="56"/>
<line x1="368" y1="74" x2="484" y2="130"/>
<line x1="368" y1="132" x2="484" y2="60"/>
<line x1="368" y1="136" x2="484" y2="136"/>
</g>
<g stroke="#9a6b2f" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#hmm-arrow)">
<line x1="114" y1="74" x2="114" y2="196"/>
<line x1="114" y1="154" x2="114" y2="196"/>
<line x1="324" y1="74" x2="324" y2="196"/>
<line x1="324" y1="154" x2="324" y2="196"/>
<line x1="534" y1="74" x2="534" y2="196"/>
<line x1="534" y1="154" x2="534" y2="196"/>
</g>
<g font-family="sans-serif" font-size="13" fill="#152234" text-anchor="middle">
<text x="114" y="61">N</text><text x="114" y="141">V</text>
<text x="324" y="61">N</text><text x="324" y="141">V</text>
<text x="534" y="61">N</text><text x="534" y="141">V</text>
<text x="114" y="219">fish</text><text x="324" y="219">sleep</text><text x="534" y="219">run</text>
<text x="114" y="24">t=1</text><text x="324" y="24">t=2</text><text x="534" y="24">t=3</text>
</g>
</svg>
<figcaption>

图 1：标注问题中的 HMM 格图。实线为状态转移，虚线为发射观测；前向算法对所有入边求和，Viterbi 在每个状态只保留最大分数入边并回溯，后向算法从右向左汇总。

</figcaption>
</figure>

**符号约定与边界。** 状态集合 $Q=\{1,\dots,K\}$，在 NLP 中 $K$ 是标签集大小（例如 Penn Treebank 的 45 个词性标签）；观测词表 $W=\{1,\dots,V\}$。用 $o_t\in W$ 表示观测词，$s_t\in Q$ 表示隐状态（词性）。模型参数 $\lambda=(\pi,A,B)$：初始分布 $\pi_i=P(s_1=i)$，转移矩阵 $A_{ij}=P(s_t=j\mid s_{t-1}=i)$，发射矩阵 $B_j(v)=P(o_t=v\mid s_t=j)$。约定 $\sum_j A_{ij}=1$、$\sum_v B_j(v)=1$，需要结束状态时可额外加终止符或停止标签。一般 HMM 的图模型表示与 EM 理论见 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)；本单元把 $s_t$ 专门解释为词性/生物功能状态、$o_t$ 解释为词/碱基，并讨论标注特有细节。

## 定义、符号与生成假设

**定义（HMM 的生成过程与联合概率）。** HMM 假设序列按以下方式生成：先从 $\pi$ 采样 $s_1$，对 $t=1,\dots,T$ 由 $B_{s_t}$ 发射 $o_t$；对 $t=2,\dots,T$ 由 $A_{s_{t-1},s_t}$ 采样 $s_t$。因此联合分布为

$$
P(o_{1:T},s_{1:T}\mid\lambda)
=\pi_{s_1}B_{s_1}(o_1)\prod_{t=2}^{T}A_{s_{t-1},s_t}B_{s_t}(o_t).
$$

观测序列的边缘似然（likelihood）需要对所有 $K^T$ 条状态路径求和：

$$
P(o_{1:T}\mid\lambda)
=\sum_{s_{1:T}\in Q^T}\pi_{s_1}B_{s_1}(o_1)
\prod_{t=2}^{T}A_{s_{t-1},s_t}B_{s_t}(o_t).
$$

**三条核心假设。** ① **一阶马尔可夫状态链**：$P(s_t\mid s_{1:t-1})=P(s_t\mid s_{t-1})=A_{s_{t-1},s_t}$；② **观测只依赖当前状态（发射独立）**：$P(o_t\mid s_{1:T},o_{1:t-1})=B_{s_t}(o_t)$；③ **时间齐次/参数共享**：不同位置使用同一组 $A,B$（可扩展为阶数更高或位置相关模型）。这三条都是建模假设，不是关于语言的定理：真实词性序列的转移可能依赖更长的句法结构，词的出现也与相邻词、句法结构相关；把观测只挂在当前词性上是一种强简化。

**条件标注视角。** 给定观测 $o_{1:T}$，由贝叶斯公式：

$$
P(s_{1:T}\mid o_{1:T},\lambda)
=\frac{P(o_{1:T},s_{1:T}\mid\lambda)}
{\sum_{s'_{1:T}}P(o_{1:T},s'_{1:T}\mid\lambda)}
=\frac{P(s_{1:T})\,P(o_{1:T}\mid s_{1:T})}{P(o_{1:T})}.
$$

这里分子是“标签先验 $P(s_{1:T})=\pi_{s_1}\prod A_{s_{t-1},s_t}$ × 发射似然 $P(o_{1:T}\mid s_{1:T})=\prod B_{s_t}(o_t)$”，分母是与标签无关的归一化常数。它揭示了 HMM 标注的**生成式**本质：它评估的是“这个标签序列生成这些词有多像”，而不是“给定词时哪个标签序列条件概率最大”。后一点的直接判别式建模属于 CRF（见 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)）。

**成立条件。** 上述联合概率与后验分解在有限 $K,V$、时间齐次、参数固定且 $B_j(v)>0$（或允许零但要处理）时成立。若存在零发射或零转移，某些路径概率为零是合理的，但会让训练/解码出现不可达状态；若词表开放，测试词 $o_t\notin W$ 没有定义，需要 `<UNK>`/子词或词形特征。若句子边界未显式建模（$\pi$ 与终止分布），模型会把跨句依赖当作句内依赖，导致概率与边缘计算偏误。

## 推导：前向–后向、Viterbi 与参数学习

### 1. 前向算法：对路径求和

定义前向变量 $\alpha_t(j)=P(o_{1:t},s_t=j\mid\lambda)$。边界 $t=1$：

$$
\alpha_1(j)=\pi_j\,B_j(o_1).
$$

对 $t\ge2$，按 $s_{t-1}=i$ 分类并利用一阶马尔可夫与发射独立性：

$$
\alpha_t(j)
=\sum_{i=1}^{K}P(o_{1:t-1},s_{t-1}=i)\,P(s_t=j\mid s_{t-1}=i)\,P(o_t\mid s_t=j)
=\Bigl[\sum_{i=1}^{K}\alpha_{t-1}(i)A_{ij}\Bigr]B_j(o_t).
$$

最后求边缘似然：

$$
P(o_{1:T}\mid\lambda)=\sum_{j=1}^{K}\alpha_T(j).
$$

每一步是 $K\times K$ 的矩阵—向量乘再逐元素乘发射，因此时间复杂度 $\mathcal O(TK^2)$，若 $A$ 稀疏或只保留长度为 $L$ 的候选路径则更低；空间 $\mathcal O(TK)$（保存全部 $\alpha$ 用于后向/学习）或 $\mathcal O(K)$（只需似然时可原地滚动）。**数值警告**：最坏情况下 $\alpha_t$ 随 $t$ 指数衰减到 $10^{-300}$ 以下导致下溢。常用两种修复：① 对数域 $\tilde\alpha_t(j)=\ln\alpha_t(j)$，用 log-sum-exp 实现 $\ln\sum_i e^{u_i}$；② 缩放法：每步归一化 $\hat\alpha_t(j)=\alpha_t(j)/c_t$，其中 $c_t=\sum_j\alpha_t(j)$，全序列 $\ln P=\sum_t\ln c_t$。缩放法的中间量保持在 $O(1)$，且 $\sum_j\hat\alpha_t(j)=1$。

### 2. 后向算法、状态后验与转移后验

定义后向变量 $\beta_t(i)=P(o_{t+1:T}\mid s_t=i,\lambda)$。边界 $\beta_T(i)=1$。递推：

$$
\beta_t(i)
=\sum_{j=1}^{K}A_{ij}B_j(o_{t+1})\beta_{t+1}(j),\qquad t=T-1,\dots,1.
$$

这与前向共享同一个转移—发射结构，只是方向反过来。验证恒等式：

$$
\sum_{i=1}^{K}\alpha_t(i)\beta_t(i)
=P(o_{1:T}\mid\lambda)\quad\forall t.
$$

由此得到时刻 $t$ 处于状态 $j$ 的后验边缘：

$$
\gamma_t(j)=P(s_t=j\mid o_{1:T},\lambda)
=\frac{\alpha_t(j)\beta_t(j)}{P(o_{1:T}\mid\lambda)},\qquad \sum_j\gamma_t(j)=1.
$$

以及相邻时刻处于状态 $i,j$ 的后验转移占用：

$$
\xi_t(i,j)=P(s_t=i,s_{t+1}=j\mid o_{1:T},\lambda)
=\frac{\alpha_t(i)A_{ij}B_j(o_{t+1})\beta_{t+1}(j)}{P(o_{1:T}\mid\lambda)},
$$

满足 $\sum_i\xi_t(i,j)=\gamma_{t+1}(j)$、$\sum_j\xi_t(i,j)=\gamma_t(i)$。**前向–后向算法**就是先算 $\alpha$、再算 $\beta$，然后得到 $\gamma,\xi$，总复杂度仍为 $\mathcal O(TK^2)$。这些量有两个用途：一是计算每个位置的最可能词性（逐位置最大后验解码），二是为 EM/Baum–Welch 提供期望计数。

### 3. Viterbi：最可能路径与回溯

给定观测 $o_{1:T}$，最可能状态路径是

$$
\hat s_{1:T}=\arg\max_{s_{1:T}}P(s_{1:T}\mid o_{1:T})
=\arg\max_{s_{1:T}}P(o_{1:T},s_{1:T}),
$$

分母 $P(o_{1:T})$ 与路径无关，因此只需最大化联合概率（乘积形式）。定义

$$
\delta_t(j)=\max_{s_{1:t-1}}P(o_{1:t},s_{1:t-1},s_t=j),
\qquad
\psi_t(j)=\arg\max_{i}\delta_{t-1}(i)A_{ij}.
$$

边界 $\delta_1(j)=\pi_jB_j(o_1)$、$\psi_1(j)=\varnothing$。递推：

$$
\delta_t(j)=\Bigl[\max_{i=1}^{K}\delta_{t-1}(i)A_{ij}\Bigr]B_j(o_t),
\qquad t=2,\dots,T.
$$

终止：$j^*=\arg\max_j\delta_T(j)$，$\hat s_T=j^*$；回溯 $\hat s_t=\psi_{t+1}(\hat s_{t+1})$ 对 $t=T-1,\dots,1$。取对数后把乘积变成加法，递推变为

$$
\tilde\delta_t(j)=\max_i\bigl[\tilde\delta_{t-1}(i)+\ln A_{ij}\bigr]+\ln B_j(o_t),
$$

同样时间 $\mathcal O(TK^2)$、保存回溯指针空间 $\mathcal O(TK)$（只求路径分数可 $\mathcal O(K)$ 滚动，但回溯必须保存或分治重算）。**Viterbi 与后验解码的差别**：Viterbi 最大化整条路径的联合概率（MAP 路径）；逐位置后验解码取 $\hat s_t=\arg\max_j\gamma_t(j)$，最大化的是每个位置的边缘概率，这两者一般不相等。后验解码在词级准确率上有时更高，但不保证选出联合概率最大的序列；若转移矩阵有零元素，逐位置 argmax 甚至可能拼出一条含零概率转移的路径，而 Viterbi 始终返回合法路径。若需要“期望错误最小”的序列，应使用后验解码或最小贝叶斯风险解码，而不是 Viterbi。

### 4. 有监督计数 MLE 与平滑

给定带标签语料 $\{(o^{(n)}_{1:T_n},s^{(n)}_{1:T_n})\}$，HMM 在生成假设下的参数 MLE 有闭式计数解：

$$
\hat\pi_i=\frac{\#\{n:s^{(n)}_1=i\}}{N_{\text{seq}}},\qquad
\hat A_{ij}=\frac{\sum_n\#\{t=2,\dots,T_n:s^{(n)}_{t-1}=i,s^{(n)}_t=j\}}
{\sum_n\#\{t=2,\dots,T_n:s^{(n)}_{t-1}=i\}},
$$

$$
\hat B_j(v)=\frac{\sum_n\#\{t:s^{(n)}_t=j,o^{(n)}_t=v\}}
{\sum_n\#\{t:s^{(n)}_t=j\}}.
$$

推导思路与 n-gram MLE 相同：对联合对数似然按参数分解为独立多项分布，带归一化约束求导即得计数比（或等价地，由 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation) 的多项分布 MLE）。在 NLP 标注中需要注意：**词表巨大而发射计数极稀疏**，很多（词性，词）对从未出现，MLE 会把它们的概率估成零；实际系统通常对 $A$ 和 $B$ 加平滑（Add-k、绝对折扣/回退，或对 $B$ 使用词类/后缀回退），对未登录词用词形特征（大写、连字符、后缀、数字模式）或 `<UNK>` 分布兜底。例如一个迷你标注语料：

```text
<s> fish/N sleep/V </s>
<s> fish/N run/V   </s>
<s> fish/N sleep/V </s>
```

起始计数 $\pi_N=3$（表中记作 `<s>→N`），转移原始计数 `N→V`:3、`V→</s>`:3；发射计数为 `N: fish 3`、`V: sleep 2, run 1`。MLE 会把上述已见转移估为 1，其余转移与发射为 0；平滑后才有非零概率支撑其他组合。词性标注的另一个关键来源是**标签集与标注规范**：标签集大小 $K$ 越大，转移/发射表越大、标注一致性越难；应参考 [语料库、标注规范与一致性](unit:fnd.nlp.linguistics.corpora-annotation) 与 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)。

### 5. 无监督 Baum–Welch/EM：用 gamma 与 xi 更新参数

无监督时只有观测 $o_{1:T}$，没有标签 $s_{1:T}$，直接最大化 $\ln P(o_{1:T}\mid\lambda)$ 没有闭式解。EM 算法把它变成迭代的期望计数问题。对当前参数 $\lambda^{(m)}$，构造 $Q$ 函数：

$$
Q(\lambda\mid\lambda^{(m)})
=\sum_{s_{1:T}}P(s_{1:T}\mid o_{1:T},\lambda^{(m)})
\ln P(o_{1:T},s_{1:T}\mid\lambda).
$$

因为 $P(s_{1:T}\mid o_{1:T},\lambda^{(m)})$ 由上一轮的 $\gamma,\xi$ 完整刻画，代入联合概率的对数可得

$$
Q(\lambda\mid\lambda^{(m)})
=\sum_j \gamma_1(j)\ln\pi_j
+\sum_{t=1}^{T-1}\sum_{i,j}\xi_t(i,j)\ln A_{ij}
+\sum_{t=1}^{T}\sum_j\gamma_t(j)\ln B_j(o_t).
$$

在约束 $\sum_j\pi_j=1$、$\sum_jA_{ij}=1$、$\sum_vB_j(v)=1$ 下分别对参数求导并使用拉格朗日乘子，得到 M 步：

$$
\pi_j^{\text{new}}=\gamma_1(j),\qquad
A_{ij}^{\text{new}}=\frac{\sum_{t=1}^{T-1}\xi_t(i,j)}
{\sum_{t=1}^{T-1}\gamma_t(i)},
$$

$$
B_j(v)^{\text{new}}=\frac{\sum_{t:o_t=v}\gamma_t(j)}
{\sum_{t=1}^{T}\gamma_t(j)}.
$$

对多条独立观测序列求和即可（分子分母分别跨序列累加；转移分母只在 $t=1,\dots,T_n-1$ 上累计）。这一步与有监督 MLE 完全同形，只是“硬计数”换成了“后验期望计数”。由 EM 的标准性质（Jensen 不等式 + KL 非负），观测似然在每轮迭代中不下降；但 $\ln P(o_{1:T}\mid\lambda)$ 关于参数非凸，Baum–Welch 收敛到局部驻点而非保证全局最优。状态标签还有**置换不可识别性**（交换两个状态编号得到同样似然）与**退化/过拟合**风险；初始化（均匀、随机、基于少量标注或聚类）、平滑/先验（MAP-EM）与多轮重启很重要。EM 的一般收敛性与变分下界证明见 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)；本单元只保留标注应用所需的更新公式与数值检验。

## 算法、机制与复杂度

以下给出对数域 Viterbi 解码（含回溯）与一次 Baum–Welch 迭代的核心流程，便于实现时对照。

```text
输入: 观测 o[1..T], 参数 π, A, B (已在 log 域)
输出: 最可能标签路径 s_hat[1..T]

# Viterbi / max-product
for j = 1..K:
    delta[1][j] = log π[j] + log B[j][o[1]]
    psi[1][j] = 0
for t = 2..T:
    for j = 1..K:
        # 记录每个候选前驱 i 的分数，取最大
        i_star, best = argmax_i (delta[t-1][i] + log A[i][j])
        delta[t][j] = best + log B[j][o[t]]
        psi[t][j] = i_star
j_star = argmax_j delta[T][j]
s_hat[T] = j_star
for t = T down to 2:
    s_hat[t-1] = psi[t][s_hat[t]]
return s_hat

# 前向/后向 + 一次 EM 更新（缩放版）
alpha_hat[1][j] = π[j] B[j][o[1]] / c_1
for t = 2..T:
    for j: alpha_hat[t][j] = (sum_i alpha_hat[t-1][i] A[i][j]) * B[j][o[t]]
    c_t = sum_j alpha_hat[t][j]; alpha_hat[t][:] /= c_t
log P = sum_t log c_t
beta_hat[T][i] = 1
for t = T-1..1:
    for i: beta_hat[t][i] = sum_j A[i][j] B[j][o[t+1]] beta_hat[t+1][j]
    beta_hat[t][:] /= c_{t+1}          # 与 alpha 缩放对齐
gamma[t][j] ∝ alpha_hat[t][j] * beta_hat[t][j]
xi[t][i][j] ∝ alpha_hat[t][i] A[i][j] B[j][o[t+1]] beta_hat[t+1][j]
更新 π, A, B 为 gamma/xi 的归一化期望计数；对 B 的未观测符号可保留旧值或加平滑
```

**复杂度与数值。** 前向、后向、Viterbi、一次 EM 的复杂度均为 $\mathcal O(TK^2)$（密集转移矩阵；若转移矩阵稀疏，乘上非零出边数）；空间为 $\mathcal O(TK)$ 保存 $\alpha,\beta$、回溯指针或 $\gamma,\xi$。计算 NLL 时用缩放因子 $c_t$ 或对数域，避免下溢。实现时要检查：每行转移与每个状态发射是否归一化；$\sum_j\gamma_t(j)=1$、$\sum_{i,j}\xi_t(i,j)=1$；前向似然与后向/暴力枚举一致（小 $T$ 可做单元测试）；Viterbi 的 $\delta_T$ 最大者应满足 $\ln P(o_{1:T})\ge\ln\max_s P(o,s)$，且回溯路径的联合概率等于 $\max_j\delta_T(j)$。EM 每轮后应确认 $\ln P(o_{1:T})$ 不下降；若下降，通常是缩放/更新公式或归一化错误。

**HMM 在序列标注与生物序列中的用法。** ① **词性标注**：状态是词性，观测是词；转移来自标注语料中相邻词性的计数，发射来自“词性→词”的计数。未知词需要发射回退（词形、后缀、是否大写、是否数字等）；解码用 Viterbi，评估用 token 级准确率与混淆矩阵。② **命名实体/组块**：状态是 BIO/BIOES 标签或组块标签，转移学标签序列约束，发射学词/特征发射；约束也可以在后处理或转移矩阵中硬编码（见下一单元）。③ **生物序列**：CpG 岛检测用两个状态（背景、岛）和四种碱基的发射；基因结构预测把外显子、内含子、启动子等作为状态；profile HMM 用匹配/插入/删除状态建模蛋白质家族序列。它们共享同一套前向–后向与 Viterbi，只是状态语义和观测字母表不同。

## 手算示例：两状态 HMM 的前向、后向、Viterbi 与一轮 EM

考虑两个状态 $N,V$（可以理解成名词/动词），观测词表 $\{\text{fish},\text{sleep},\text{run}\}$，参数为

$$
\pi=\begin{pmatrix}0.6\\0.4\end{pmatrix},\qquad
A=\begin{pmatrix}0.7&0.3\\0.4&0.6\end{pmatrix},\qquad
B=\begin{pmatrix}
0.6&0.2&0.2\\
0.2&0.7&0.1
\end{pmatrix},
$$

其中 $B$ 的第 1 行对应 $N$（fish 0.6、sleep 0.2、run 0.2），第 2 行对应 $V$（fish 0.2、sleep 0.7、run 0.1）。观测序列为 $o_{1:2}=(\text{fish},\text{sleep})$，$T=2$。

**（1）前向。** $\alpha_1(N)=0.6\times0.6=0.36$，$\alpha_1(V)=0.4\times0.2=0.08$。对 $t=2$：

$$
\alpha_2(N)=\bigl[0.36\times0.7+0.08\times0.4\bigr]\times0.2
=(0.252+0.032)\times0.2=0.0568,
$$

$$
\alpha_2(V)=\bigl[0.36\times0.3+0.08\times0.6\bigr]\times0.7
=(0.108+0.048)\times0.7=0.1092.
$$

所以 $P(o_{1:2}\mid\lambda)=0.0568+0.1092=0.166$。

**（2）后向。** 边界 $\beta_2(N)=\beta_2(V)=1$。于是

$$
\beta_1(N)=0.7\times0.2+0.3\times0.7=0.14+0.21=0.35,
$$

$$
\beta_1(V)=0.4\times0.2+0.6\times0.7=0.08+0.42=0.50.
$$

验证恒等式：$\alpha_1(N)\beta_1(N)+\alpha_1(V)\beta_1(V)=0.36\times0.35+0.08\times0.5=0.126+0.04=0.166$，与似然一致。

**（3）后验边缘与转移占用。** 除以 $P=0.166$：

$$
\gamma_1(N)=\frac{0.126}{0.166}\approx0.7590,\quad
\gamma_1(V)=\frac{0.04}{0.166}\approx0.2410,
$$

$$
\gamma_2(N)=\frac{0.0568}{0.166}\approx0.3422,\quad
\gamma_2(V)=\frac{0.1092}{0.166}\approx0.6578.
$$

四个转移占用为（均除以 $P$）：

$$
\xi_1(N,N)=\frac{0.36\times0.7\times0.2}{0.166}\approx0.3036,\quad
\xi_1(N,V)=\frac{0.36\times0.3\times0.7}{0.166}\approx0.4554,
$$

$$
\xi_1(V,N)=\frac{0.08\times0.4\times0.2}{0.166}\approx0.0386,\quad
\xi_1(V,V)=\frac{0.08\times0.6\times0.7}{0.166}\approx0.2024.
$$

四者之和为 1；且 $\xi_1(N,N)+\xi_1(N,V)=0.7590=\gamma_1(N)$，$\xi_1(V,N)+\xi_1(V,V)=0.2410=\gamma_1(V)$，与边缘一致。

**（4）Viterbi。** $t=1$：$\delta_1(N)=0.36$、$\delta_1(V)=0.08$。$t=2$：

$$
\delta_2(N)=\max(0.36\times0.7,\ 0.08\times0.4)\times0.2
=0.252\times0.2=0.0504,\quad \psi_2(N)=N;
$$

$$
\delta_2(V)=\max(0.36\times0.3,\ 0.08\times0.6)\times0.7
=0.108\times0.7=0.0756,\quad \psi_2(V)=N.
$$

终点取最大：$0.0756>0.0504$，故 $\hat s_2=V$，回溯得 $\hat s_1=N$，最可能路径为 $N\to V$，联合概率 $0.0756$。这与后验边缘的逐位置最大值（$t=1$ 取 $N$、$t=2$ 取 $V$）在这道两时刻例题中恰好一致；一般序列上两者可以不同，因为 Viterbi 优化整条路径的乘积，后验解码优化每个位置的边缘。

**（5）一轮 Baum–Welch 更新。** 由上式：

$$
\pi^{\text{new}}=\gamma_1=(0.7590,\ 0.2410),
$$

$$
A^{\text{new}}=
\begin{pmatrix}
\xi_1(N,N)/\gamma_1(N) & \xi_1(N,V)/\gamma_1(N)\\
\xi_1(V,N)/\gamma_1(V) & \xi_1(V,V)/\gamma_1(V)
\end{pmatrix}
=
\begin{pmatrix}
0.4&0.6\\
0.16&0.84
\end{pmatrix}.
$$

发射更新需要按每个状态在所有时刻的 $\gamma$ 之和归一化。对 $N$：$\gamma_1(N)+\gamma_2(N)=0.7590+0.3422=1.1012$，fish 出现在 $t=1$，sleep 出现在 $t=2$，故

$$
B^{\text{new}}_N(\text{fish})=\frac{0.7590}{1.1012}\approx0.6893,\qquad
B^{\text{new}}_N(\text{sleep})=\frac{0.3422}{1.1012}\approx0.3107.
$$

对 $V$：$\gamma_1(V)+\gamma_2(V)=0.2410+0.6578=0.8988$，故

$$
B^{\text{new}}_V(\text{fish})=\frac{0.2410}{0.8988}\approx0.2681,\qquad
B^{\text{new}}_V(\text{sleep})=\frac{0.6578}{0.8988}\approx0.7319.
$$

观测序列中没有出现 “run”，因此标准 M 步给 $B_N(\text{run})=B_V(\text{run})=0$——这在一个只有两条观测的玩具序列上会导致某些词发射概率归零，实际应用必须使用更多序列、平滑/先验或词形回退。用新参数重算似然：$\alpha_1=(0.7590\times0.6893,\ 0.2410\times0.2681)\approx(0.5232,0.0646)$，$\alpha_2\approx(0.0682,0.2695)$，和为 $0.3377>0.166$，符合 EM 似然不下降的性质。

## 对比与权衡：三种推断、两种学习与典型应用

| 算法 | 计算目标 | 递推核心 | 时间复杂度 | 输出/用途 |
| --- | --- | --- | --- | --- |
| 前向算法 | $P(o_{1:T}\mid\lambda)$ | 对前驱状态求和（sum-product） | $\mathcal O(TK^2)$ | 序列似然、EM 的归一化常数、困惑度/模型比较 |
| 后向算法 | $\beta_t(i)$ 及 $\gamma,\xi$ | 从未来观测反向求和 | $\mathcal O(TK^2)$ | 状态/转移后验、Baum–Welch、逐位置解码 |
| Viterbi | $\arg\max_s P(o,s\mid\lambda)$ | 对前驱状态取最大（max-product） | $\mathcal O(TK^2)$ | 最可能标签路径（POS/NER 解码） |
| 有监督计数 MLE | 给定标注序列的参数估计 | 计数比 + 必要的平滑 | $\mathcal O(nN)$ 统计 | 标注语料充足时的转移/发射估计 |
| Baum–Welch/EM | 无标注观测的最大似然（局部） | E 步 $\gamma,\xi$ + M 步期望计数比 | 每轮 $\mathcal O(n_{\text{tok}}K^2)$ | 无监督/半监督学习，需初始化与正则 |

| 场景 | 合适模型/算法 | 理由与注意点 |
| --- | --- | --- |
| 有大量标注语料、需要可解释、快速的 POS/NER 基线 | 有监督 HMM + 平滑 + Viterbi | 计数快、后验可解释；未知词发射需词形回退；标签偏置与独立性假设使其上限低于丰富特征模型 |
| 标注缺乏、但想从无标注序列发现结构 | Baum–Welch/EM 或半监督 EM | 需要初始化/先验；状态编号可置换；局部最优、退化；小数据易把未观测词发射压到 0 |
| 需要丰富重叠特征、标签长程依赖 | 判别式 CRF/神经标注器 | 不要求观测独立生成；用全局归一化和转移矩阵；见 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging) |
| 碱基/蛋白质序列的功能片段检测 | 2 状态/多状态 HMM、profile HMM | 状态语义清晰（背景/岛、外显子/内含子）；发射矩阵小；参数可由标注或 EM 学；但局部相关与长程结构需扩展模型 |
| 长文本、需要并行与深层语义 | Transformer/神经序列模型 | HMM 仍是有限状态、局部独立模型；其推断概念（前向–后向、Viterbi）仍用于结构化解码与对齐分析 |

**为什么选择 HMM 而不是直接逐词分类？** 逐词分类（如对每个词独立做逻辑回归）忽略标签之间的依赖，可能在局部证据不足时输出不合法的标签串，也不能通过 Viterbi 利用整句约束。HMM 把标签转移和词的发射合成一个联合概率，能在整句上推断；代价是它必须假设观测由状态生成，且给定状态后观测独立。若这些假设不成立且标注数据足够，判别式 CRF 或神经标注器通常更好；若数据极少、需要概率生成故事或可解释的状态路径，HMM 依然实用。

## 成立条件、反例与常见误区

1. **“HMM 假设词性序列的一阶 Markov 性是真的。”** 反例：长距离的主谓一致、从句边界与句法嵌套使词性依赖超出前一个标签；一阶转移只是近似。把转移阶数提高到二阶可缓解，但参数从 $K^2$ 增到 $K^3$、数据更稀疏。HMM 的表达能力本质上受限于状态数 $K$ 与 Markov 阶数。
2. **“给定词性后，当前词与上下文无关。”** 反例：形容词后的名词、介词后的宾语、固定搭配中的词都依赖相邻词；HMM 的发射假设 $P(o_t\mid s_{1:T},o_{1:t-1})=B_{s_t}(o_t)$ 在真实语言中不成立。判别式模型（MEMM/CRF/神经标注）允许特征依赖整句观测，正是为了避免这一假设。
3. **“Viterbi 得到的序列在每个位置都是最可能的词性。”** 反例：Viterbi 最大化整条路径的联合概率，不是每个位置边缘后验最大；两者在一般序列上不同。若评估指标是逐 token 准确率，逐位置后验解码（取 $\gamma_t$ 最大）可能更高，但它可能拼出零概率转移；若产品要求合法路径且最大联合概率，则用 Viterbi。
4. **“Baum–Welch 一定能找到全局最优、恢复真实状态含义。”** 反例：无监督 HMM 的似然是非凸的，EM 只保证似然不下降并收敛到局部驻点；状态存在置换不可识别性（交换状态编号不改变似然），也可能出现退化（某些状态只解释少数观测或发射坍缩）。小样本上未观测符号的发射会被更新成 0。需要多初始化、先验/平滑、模型选择（状态数 $K$）与外部验证，不能把学到的状态直接当作“真实词性”。
5. **“有监督 MLE 计数就足够，不需要平滑。”** 反例：标注语料中未见过的（词性，词）对造成发射零概率；测试句若含任意未登录词或罕见搭配，Viterbi 路径打分被零截断。必须对转移/发射平滑或回退，并对未登录词建 `<UNK>`/词形发射模型；否则测试集似然可能为 0 且解码退化。
6. **“HMM 只能用于词性标注，已经过时。”** 反例：HMM 的前向–后向、Viterbi、局部状态链仍出现在语音对齐、生物序列分析、profile HMM、结构化解码与序列模型理论中；它作为可解释生成基线与教学工具并不过时。但把 HMM 当作现代 NLP 的通用最强标注器是过时认知——在丰富特征和大数据下，CRF/神经标注器通常更优。
7. **“两条路径的后验/似然比较可以直接用概率乘积而不缩放。”** 反例：长序列上 $T$ 个概率相乘迅速下溢为 0，导致所有路径打平或 Viterbi 选错；必须在对数域计算或每步缩放，并检查 $\sum_j\alpha_t(j)\beta_t(j)$ 的恒等式。数值实现错误常被误认为模型假设问题。

## 前沿与开放问题

HMM 的精确推断算法已经很成熟，但 2024 年后的研究仍从表达力、状态跟踪与隐状态模型的角度重新审视它：

- **状态空间模型与隐状态的表达极限。** ICML 2024 同行评议工作 [Merrill et al., 2024](source:illusion-state-ssm-2024) 证明状态空间模型（SSM）在状态跟踪与形式语言任务上的表达力限制与 Transformer 类似，提醒“带隐状态的序列模型天然更强”并非事实。HMM 作为概率有限状态模型，其隐状态链只能表示正则/有限状态可分的局部依赖；现代 SSM/RNN 虽然状态是连续的，但在无界状态跟踪上同样有理论障碍。开放问题包括：概率隐状态模型与连续状态模型在长程依赖、低资源学习与可解释性上的可证明差异，以及精确状态推断何时仍值得计算成本。
- **神经模型与形式语言类的实证边界。** 2026 年预印本 [DuSell et al., 2026](source:formal-lang-bench-2026) 系统基准评测神经网络在形式语言类上的能力，针对“理论依赖简化假设、实证只测少量手工语言”的缺口。HMM 的可学习性、状态数选择与马尔可夫阶数对应到形式语言层级时，仍需明确哪些结构可由隐状态模型在有限数据上识别；该基准为预印本，长度泛化、训练/解码方式交互仍是开放问题。
- **NLP/生物序列中的结构化模型复兴。** 在 LLM 时代，精确 Viterbi/前向–后向在受限解码、词对齐、生物序列分析与可解释状态模型（如基因结构预测、语音对齐）中继续使用；如何把 HMM 的全局推断与神经特征/大模型输出结合（例如用 HMM/CRF 层约束 LLM 标签序列），以及如何评估这类混合模型的校准与分布外泛化，仍是开放问题。相关结构与解码讨论见 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging) 与 [形式语言与自动机](topic:fnd.nlp.formal)。

## 自测与面试追问

以下为自测题与答案要点，不是企业真题。

1. **概念题**：写出 HMM 的三条核心假设、联合概率公式，并解释 HMM 词性标注为什么是生成式模型。  
   *答案要点*：一阶 Markov 状态链、观测只依赖当前状态、时间齐次参数共享；$P(o_{1:T},s_{1:T})=\pi_{s_1}B_{s_1}(o_1)\prod_{t\ge2}A_{s_{t-1},s_t}B_{s_t}(o_t)$；它建模联合分布 $P(s,o)=P(s)P(o\mid s)$，由贝叶斯公式得到 $P(s\mid o)$，因此是生成式而非直接条件建模。
2. **推导题**：写出前向递推并说明复杂度；为什么长序列需要缩放或对数域？  
   *答案要点*：$\alpha_1(j)=\pi_jB_j(o_1)$，$\alpha_t(j)=[\sum_i\alpha_{t-1}(i)A_{ij}]B_j(o_t)$，$P(o)=\sum_j\alpha_T(j)$；每步 $K\times K$ 求和，$\mathcal O(TK^2)$。概率乘 $T$ 次会下溢；缩放用 $c_t=\sum_j\alpha_t(j)$ 并每步归一化、累加 $\ln c_t$，或对数域 log-sum-exp。
3. **计算题**：对本文两状态 HMM 与观测 $(fish,sleep)$，验证 $\alpha_1\cdot\beta_1$ 恒等式，并给出 $\gamma_1$ 与 Viterbi 最优路径及联合概率。  
   *答案要点*：$\alpha_1=(0.36,0.08)$，$\beta_1=(0.35,0.5)$，点积 $0.126+0.04=0.166=P(o)$；$\gamma_1=(0.7590,0.2410)$；Viterbi：$\delta_2(N)=0.0504$、$\delta_2(V)=0.0756$，路径 $N\to V$，联合概率 $0.0756$。
4. **推导/辨析题**：Viterbi 与逐位置后验解码分别在最大化什么？给出一个解释它们为何不同的直觉，并说明零转移时会发生什么。  
   *答案要点*：Viterbi 最大化整条路径联合概率 $\max_s P(o,s)$（等价于 MAP 路径）；后验解码最大化每个位置边缘 $\gamma_t(j)$，不保证整条路径联合最优。不同原因是一个位置的高边缘可以由不同路径贡献，路径间并不一致；若转移有零元素，逐位置 argmax 可能选出含零概率转移的序列，而 Viterbi 只考虑合法路径。
5. **应用/设计题**：只有少量标注语料、大量无标注文本，如何用 HMM 做词性标注？如果语料中某个词性从未与某个词共现，会出什么问题、怎么处理？  
   *答案要点*：可用标注语料估计初始转移/发射（有监督 MLE + 平滑），用 Baum–Welch 在无标注数据上继续优化（半监督 EM），或直接用少量标注做初始化/固定参数；未知词用 `<UNK>`/词形回退（后缀、大写、数字）。零发射/零转移导致测试路径概率为 0 或解码失败，需要 Add-k/绝对折扣/回退、词类平滑、给未登录词建单独发射分布，并用开发集验证、检查似然与标签约束。

## 参考资料与覆盖检查

- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：HMM、序列标注、前向–后向、Viterbi 与词性标注章节（[slp3](source:slp3)）。
- Steven Bird, Ewan Klein, Edward Loper, *Natural Language Processing with Python*（O'Reilly, 2009）：NLTK 中的词性标注、HMM 与语料实践（[nltk-book](source:nltk-book)）。
- William Merrill, Jackson Petty, Ashish Sabharwal, *The Illusion of State in State-Space Models*（ICML 2024，同行评议）：状态跟踪与形式语言表达力限制（[illusion-state-ssm-2024](source:illusion-state-ssm-2024)）。
- Brian DuSell et al., *Benchmarking Neural Networks on Formal Language Classes*（arXiv 预印本, 2026）：形式语言类上的神经网络基准（[formal-lang-bench-2026](source:formal-lang-bench-2026)）。
- 一般 HMM 理论、EM 收敛性与生成式/判别式比较的交叉参考： [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)。

**覆盖检查。** 本单元覆盖要点：① 隐状态、转移概率与发射概率的生成假设——见“定义、符号与生成假设”和图 1；② 前向–后向算法与似然计算——见推导 1、2 和手算示例（1）（2）（3）；③ Viterbi 动态规划解码及回溯——见推导 3、算法伪代码与手算示例（4）；④ 有监督计数 MLE 与无监督 Baum–Welch/EM 参数学习——见推导 4、5 和手算示例（5）；⑤ HMM 在词性标注/生物序列的应用与一般理论交叉引用——见“HMM 在序列标注与生物序列中的用法”、对比表与开头/结尾对 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm) 的引用。边界上，CRF 与神经标注归 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)，一般概率图模型/EM 理论归 `fnd.ml.classical`，语音/生物序列的系统工程细节不在本单元展开；标签体系与任务指标见 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)。
