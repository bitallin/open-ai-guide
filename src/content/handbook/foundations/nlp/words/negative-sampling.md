---
uid: fnd.nlp.words.negative-sampling
kind: unit
title: 负采样与高频词下采样
description: 推导全 softmax 代价与负采样判别式目标，澄清 NEG 与 NCE、噪声分布 P(w)^0.75 及 shifted PMI 的关系，并复算梯度与下采样概率。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

在单元 2 中，Skip-gram 与 CBOW 的每个预测都要对全词表做 softmax。设词表大小 $V=10^6$、维度 $d=300$，一次预测就需要计算约 $3\times10^8$ 次乘法并对 $V$ 个指数归一化；一个十亿 token 的语料在 Skip-gram 下每个 token 还要预测多个上下文词。即使层次 softmax 把路径更新降到平均 $\mathcal O(\log V)$，它仍需维护一棵树及其内部节点参数，且损失与树结构绑定。对于追求吞吐量的词向量训练，研究者需要一种**不需要全词表归一化、每次更新只触碰少量参数**的目标。

Mikolov 等人在 2013 年的续作中提出**负采样**（Negative Sampling, NEG）：把“从 $V$ 个词中选对上下文词”的多分类问题，改写为“判断一个（词，上下文词）对是真实共现还是随机噪声”的二分类问题。每个正例配 $k$ 个从噪声分布抽出的负例，只计算这些正负样本的 sigmoid 与梯度。与此同时，高频词（如 the、of）在语料中占据大量位置，如果全部保留，它们既拖慢训练又主导共现统计；**高频词下采样**按词频以一定概率丢弃高频 token，以平衡训练信号。

本单元的难点不是记公式，而是避免三类常见误述：

1. 负采样**不是**全 softmax 的无偏近似，也**不是**精确 softmax 的代理；它优化的是另一个判别式目标，输出分数没有归一化概率含义。
2. 负采样**不是**严格意义上的 NCE（Noise Contrastive Estimation）；NCE 有依赖于噪声分布的对数校正项，并在一定条件下具有一致性，而 word2vec 的 NEG 省略了这些项。
3. 噪声分布取 $P(w)^{0.75}$ 是平衡高频/低频词的经验启发式，不是从理论推导出的最优分布；改变 $\alpha$、$k$ 或做高频词下采样都会改变最优解与几何。

学完本单元，你应能：

- 写出全 softmax 的梯度并解释 $\mathcal O(Vd)$ 的来源；
- 推导 NEG 的目标、正负样本梯度与复杂度；
- 对比 NEG 与 NCE 的后验形式，指出 NEG 缺少哪些项、因此失去哪些保证；
- 在无约束理想化条件下推导 SGNS 与 shifted PMI 的关系，说明有限维度、$\alpha<1$ 与下采样如何破坏精确对应；
- 计算高频词下采样概率，理解它和噪声分布是两种不同操作；
- 明确 OOV/形态问题不在本单元解决，而属于 [子词单元](unit:fnd.nlp.words.subword)。

先修：[Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 的 softmax 与目标函数、[分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的 PMI/PPMI 与 SVD、[线性模型与逻辑回归](unit:fnd.ml.classical.linear-logistic) 的 sigmoid 与二元交叉熵。概率与对数运算见 [概率论与随机变量](topic:fnd.math.probability)。

## 先修与直觉：把归一化换成判别

全 softmax 的负担来自分母

$$
Z(w)=\sum_{c\in V}\exp\bigl(u_w^\top v_c\bigr).
$$

即使我们只关心一个真实上下文词 $c$，也必须为所有 $V$ 个候选上下文计算得分并求和。反过来想：如果目标只是让真实上下文对的得分 $u_w^\top v_c$ 高于随机上下文对，那么可以不再计算 $Z$，而是**直接用一个 sigmoid 判断“这是真配对还是噪声配对”**：

- 对真实共现对 $(w,c)$，希望 $\sigma(u_w^\top v_c)$ 接近 1，损失 $-\log\sigma(u_w^\top v_c)$；
- 对从噪声分布抽出的 k 个假配对 $(w,c_i)$，希望 $\sigma(u_w^\top v_{c_i})$ 接近 0，损失 $-\log\sigma(-u_w^\top v_{c_i})$。

这样每个样本只更新输入词向量 $u_w$、正例输出向量 $v_c$ 和 k 个负例输出向量 $v_{c_i}$，不需要遍历全词表。负样本从哪抽、抽多少个、如何判断哪些词是高频词，就构成了这个单元的三组设计变量。

直觉的边界很重要：sigmoid 输出是二元判别器对“正/负采样先验”的后验，不是 $p(c\mid w)$ 的条件概率；因为正例和负例的采样比例、噪声分布、省去的校正项都会改变分数尺度。NEG 训练出的点积可以排序、可以做相似度，但不能直接当作全 softmax 的概率，也不能直接拿 NEG loss 与 softmax 交叉熵比较大小。理解这一点后，再去看“NEG 与 shifted PMI”的关系，才不会把隐式矩阵分解误读为“NEG 在精确拟合 softmax”。

## 严格定义、符号与假设

设语料产生正样本对 $(w,c)$，其中 $w$ 是中心词、$c$ 是上下文词；输入向量 $u_w\in\mathbb R^d$，输出向量 $v_c\in\mathbb R^d$。记词表（或上下文词表）上的 unigram 频率为

$$
U(w)=\frac{\#(w)}{\sum_{w'}\#(w')},
$$

噪声分布参数化为

$$
P_n(w)=\frac{U(w)^\alpha}{\sum_{w'}U(w')^\alpha},\qquad \alpha\ge 0.
$$

word2vec 原始工作中取 $\alpha=0.75$（经验选择），常见特例是 $\alpha=1$（unigram 分布）与 $\alpha=0$（均匀分布）。给定正样本 $(w,c)$，独立抽取 $k$ 个负样本 $c_1,\dots,c_k\sim P_n$，定义

$$
\ell_{\text{NEG}}(w,c)
=-\log\sigma(u_w^\top v_c)
-\sum_{i=1}^{k}\log\sigma(-u_w^\top v_{c_i}),
$$

其中 $\sigma(s)=1/(1+e^{-s})$。训练目标是最小化正样本上的平均损失（等价于最大化 Mikolov 等人写的平均对数概率形式）。把 $s^+=u_w^\top v_c$、$s_i^-=u_w^\top v_{c_i}$ 简记为正负得分，则

$$
\ell_{\text{NEG}}=-\log\sigma(s^+)-\sum_{i=1}^k\log\sigma(-s_i^-).
$$

**高频词下采样（subsampling）。** 设词 $w$ 在语料中的频率为 $f(w)$（出现次数/总 token 数），阈值 $t>0$。Mikolov 等人给出的丢弃概率为

$$
p_{\text{discard}}(w)=1-\sqrt{\frac{t}{f(w)}}\quad (f(w)>t),
$$

即理想化的保留概率为

$$
p_{\text{keep}}(w)=\min\left(1,\sqrt{\frac{t}{f(w)}}\right).
$$

当 $f(w)\le t$ 时保留概率为 1。常见实现（如原始 word2vec 代码）使用带修正的保留率

$$
p_{\text{keep}}^{\text{impl}}(w)
=\min\left(1,\ \left(\sqrt{\frac{f(w)}{t}}+1\right)\frac{t}{f(w)}\right)
=\min\left(1,\ \sqrt{\frac{t}{f(w)}}+\frac{t}{f(w)}\right)\quad(f(w)>t),
$$

与论文的 $\sqrt{t/f}$ 在 $f(w)\gg t$ 时只差一个较小的 $t/f$ 项（在 $t<f(w)<2.618t$ 附近差异可达 20% 以上，外侧截断保证保留率不超过 1）；不同实现的阈值默认值也不同（论文示例 $t\approx10^{-5}$，部分实现用 $10^{-3}$ 量级）。下采样是**在训练时随机丢弃 token**，不是从词表中删除高频词；评估时词表仍然完整，否则会造成人为 OOV。

**假设与近似。** NEG 把正例视为来自经验共现分布 $P_D(w,c)$，负例独立同分布地来自 $P_n$，正负样本数量比为 $1:k$，并在每个正例上独立采样负例。由于负样本共享输出向量、词向量维度有限、SGD 有噪声，NEG 的实际解不是某个精确概率模型的 MLE；下面的 shifted PMI 推导还会额外采用“每个单元格独立优化”的理想化假设。高频词下采样会改变训练语料的 token 分布与共现统计，因此它不仅是“加速技巧”，也会改变目标函数所见的分布。

| 符号 | 含义 | 说明 |
| --- | --- | --- |
| $u_w$ | 输入（中心词）向量 | 词表 $V$，维度 $d$ |
| $v_c$ | 输出（上下文）向量 | 与输入矩阵分离；全 softmax 时为 $V\times d$ |
| $s^+,s_i^-$ | 正例/负例得分 | 内积 $u^\top v$ |
| $k$ | 每个正例的负样本数 | 典型 2–20（经验），影响成本与最优移位 |
| $P_n$ | 负样本噪声分布 | $P_n(w)\propto U(w)^\alpha$，$\alpha=0.75$ 为经验设置 |
| $t$ | 高频词下采样阈值 | 典型 $10^{-5}$–$10^{-3}$，需按语料调整 |
| $f(w)$ | 词频（token 占比） | 与 $U(w)$ 同义 |

## 推导：softmax 代价、NEG、NCE 与 shifted PMI

### 1. 全 softmax 为什么是瓶颈

给定输入向量 $u$（CBOW 中用上下文平均 $h$，Skip-gram 中用中心词向量），全 softmax 为

$$
p(c\mid w)=\frac{\exp(u_w^\top v_c)}{\sum_{c'\in V}\exp(u_w^\top v_{c'})},
\qquad
\ell_{\text{SM}}(w,c)=-\log p(c\mid w).
$$

令 $z_v=u_w^\top v_v$，对 $z_v$ 的导数为 $p(v\mid w)-\mathbf 1[v=c]$，于是

$$
\frac{\partial \ell_{\text{SM}}}{\partial u_w}
=\sum_{v\in V}\bigl(p(v\mid w)-\mathbf 1[v=c]\bigr)v_v,
\qquad
\frac{\partial \ell_{\text{SM}}}{\partial v_v}
=\bigl(p(v\mid w)-\mathbf 1[v=c]\bigr)u_w.
$$

分母需要对所有 $V$ 个 $z_v$ 求和，反向传播也需要对 $v_v$ 求和；因此每次预测的时间为 $\mathcal O(Vd)$、梯度对输出矩阵稠密。$V$ 是 $10^5$–$10^6$ 时，单机 SGD 无法承受；这也是层次 softmax 与负采样出现的直接动机。层次 softmax 通过树路径共享把每步降到路径长度，但它仍然对某个树分布做精确归一化；NEG 则彻底放弃归一化。

### 2. NEG 的梯度

记 $s^+=u_w^\top v_c$、$s_i^-=u_w^\top v_{c_i}$。使用

$$
\frac{d}{ds}\bigl[-\log\sigma(s)\bigr]=-(1-\sigma(s))=\sigma(s)-1,
\qquad
\frac{d}{ds}\bigl[-\log\sigma(-s)\bigr]=\sigma(s),
$$

得到

$$
\frac{\partial \ell_{\text{NEG}}}{\partial s^+}
=\sigma(s^+)-1,
\qquad
\frac{\partial \ell_{\text{NEG}}}{\partial s_i^-}
=\sigma(s_i^-).
$$

于是参数梯度为

$$
\begin{aligned}
\frac{\partial \ell_{\text{NEG}}}{\partial u_w}
&=\bigl(\sigma(s^+)-1\bigr)v_c
+\sum_{i=1}^{k}\sigma(s_i^-)v_{c_i},\\
\frac{\partial \ell_{\text{NEG}}}{\partial v_c}
&=\bigl(\sigma(s^+)-1\bigr)u_w,\\
\frac{\partial \ell_{\text{NEG}}}{\partial v_{c_i}}
&=\sigma(s_i^-)u_w.
\end{aligned}
$$

解释：对正例，梯度把 $u_w$ 与 $v_c$ 往彼此方向拉（系数 $\sigma(s^+)-1<0$，负梯度方向为正向）；对负例，梯度把 $u_w$ 与 $v_{c_i}$ 推开（系数 $\sigma(s_i^-)>0$，负梯度方向减少内积）。每个样本只涉及 $k+2$ 个向量，时间复杂度 $\mathcal O((k+1)d)$；梯度对输出矩阵是稀疏的。注意 $u_w$ 与 $v_c$ 是两组独立参数；若使用共享嵌入，梯度形式需要合并两路贡献。

### 3. NCE 与 NEG：省略了什么

Noise Contrastive Estimation（NCE）把归一化模型的参数学习转化为二分类：设数据分布 $p_d(x)$、噪声分布 $p_n(x)$，每个真实样本配 $k$ 个噪声样本，则样本来自数据的后验概率为

$$
P(D=1\mid x)
=\frac{p_d(x)}{p_d(x)+k\,p_n(x)}
=\sigma\left(\log p_d(x)-\log p_n(x)-\log k\right).
$$

NCE 用这个后验的对数似然训练模型：若 $p_\theta$ 能表示真实数据分布且优化充分、$k$ 足够大，NCE 在适当条件下可估计模型（包括归一化常数或密度比）；它需要**显式计算/处理噪声项** $\log p_n(x)$ 与 $\log k$，且模型类与优化条件决定一致性。有限 $k$ 时仍有方差，NCE 也不是“精确 softmax”。

word2vec 的 NEG 直接使用得分 $s=u_w^\top v_c$ 作为 logit，损失为

$$
-\log\sigma(s)-\sum_{i=1}^k\log\sigma(-s_i),
$$

没有减去 $\log p_n(c)$ 或 $\log k$，也没有把得分约束为“某个归一化条件分布的对数概率”。因此：

- **NEG 不是严格 NCE 的特例**：它省去了噪声依赖的校正项（以及常数项），其最优解不是对 $p(c\mid w)$ 的校准估计；
- **NEG 不是全 softmax 的精确代理/无偏近似**：它优化的是二元判别目标，不计算配分函数，也不产生归一化概率；
- 在分析 SGNS 时，Levy 与 Goldberg 把它看作对 shifted PMI 的隐式矩阵分解（见下节），这是在理想化条件下对最优解的刻画，不是说 NEG 等于 softmax。

### 4. SGNS 与 shifted PMI

考虑给定中心词 $w$，正样本按经验条件分布 $P_D(c\mid w)$ 抽取，负样本按噪声分布 $P_n(c)$ 抽取。把每个词—上下文对的得分 $x_c=u_w^\top v_c$ 暂时视为独立变量（忽略 $v_c$ 在不同 $w$ 间共享与低秩约束），在期望意义下每个正例的损失为

$$
\mathcal L_w
=-\sum_{c}P_D(c\mid w)\log\sigma(x_c)
-k\sum_{c}P_n(c)\log\sigma(-x_c).
$$

对 $x_c$ 求导并令其为零：

$$
\begin{aligned}
\frac{\partial \mathcal L_w}{\partial x_c}
&=-P_D(c\mid w)\bigl(1-\sigma(x_c)\bigr)
+kP_n(c)\sigma(x_c)=0,\\
P_D(c\mid w)\bigl(\sigma(x_c)-1\bigr)+kP_n(c)\sigma(x_c)&=0.
\end{aligned}
$$

整理得到

$$
\sigma(x_c)=\frac{P_D(c\mid w)}{P_D(c\mid w)+kP_n(c)},
$$

取对数几率：

$$
x_c=\log\frac{\sigma(x_c)}{1-\sigma(x_c)}
=\log\frac{P_D(c\mid w)}{kP_n(c)}
=\log\frac{P_D(c\mid w)}{P_n(c)}-\log k.
$$

若 $P_D(c\mid w)=P(w,c)/P(w)$，且负样本按 unigram $P_n(c)=P(c)$ 抽取，则

$$
x_c
=\log\frac{P(w,c)}{P(w)P(c)}-\log k
=\operatorname{PMI}(w,c)-\log k.
$$

这就是 SGNS 与 shifted PMI 的统一：在**无约束单元格优化、噪声分布为 unigram、无限/足够大维度、无下采样与无 SGD 方差**的理想条件下，SGNS 的最优打分为 $\operatorname{PMI}(w,c)-\log k$；因此它对一个移位后的 PMI 矩阵做低秩近似。

更一般地，若 $P_n(c)=P_\alpha(c)=P(c)^\alpha/Z_\alpha$（例如 $\alpha=0.75$），则

$$
x_c
=\log\frac{P(w,c)}{P(w)P_\alpha(c)}-\log k
=\operatorname{PMI}(w,c)+(1-\alpha)\log P(c)+\log Z_\alpha-\log k.
$$

也就是说，**非 unigram 噪声给 PMI 加上了与上下文频率有关的修正项**，不再是纯粹的 $\operatorname{PMI}-\log k$；$k$ 的移位 $\log k$ 也说明“增加负样本数”会改变被分解矩阵的基准。实际 SGNS 还受到有限维度、共享输出向量、SGD 采样噪声、正负样本比例以及高频词下采样的影响，所以严格应说“SGNS 隐式分解了一个近似 shifted PMI 的矩阵”，而不是“精确学到 PMI”。这一视角与单元 1 的 PPMI+SVD 互补：两者是不同损失与加权下的矩阵分解近亲。

### 5. 高频词下采样：公式、直觉与副作用

按论文公式，当 $t=10^{-5}$ 时：

| 词频 $f(w)$ | $t/f$ | 保留概率 $\sqrt{t/f}$（截断到 1） | 丢弃概率 |
| --- | --- | --- | --- |
| $0.01$（1%） | $10^{-3}$ | $\sqrt{10^{-3}}\approx0.0316$ | 约 96.8% |
| $0.001$（0.1%） | $10^{-2}$ | $0.1000$ | 90.0% |
| $10^{-4}$ | $10^{-1}$ | $\sqrt{0.1}\approx0.3162$ | 约 68.4% |
| $10^{-5}$ | $1$ | $1.0000$ | 0 |
| $10^{-6}$ | $10$ | 截断为 1 | 0 |

高频词被大量丢弃，罕见词完整保留。直觉上，这减少了停用词在每个窗口中的重复出现，使训练速度提高、窗口中的有效 token 更多样，从而让罕见词获得更多相对更新；Mikolov 等人报告它能提升速度与效果（[Mikolov et al. 2013](source:mikolov-2013-neg)）。但“下采样”不是没有代价的：它改变了训练语料的 token 分布，因此也改变了共现统计与 PMI 的估计；同一个词在训练时被抽到的频率不再等于原始频率。若 $t$ 过大或语料很小，还会把有用的上下文信号一起丢掉。它与**噪声分布**是两个不同操作：前者修改正样本（真实语料 token），后者修改负样本（假配对）；两者都会影响目标所见的分布，不能混为一谈。

## 算法流程与复杂度

```text
输入: 语料 D = w_1..w_T, 词表 V, 维度 d, 窗口 m, 负样本数 k,
      噪声指数 α, 下采样阈值 t, 学习率 η
1. 统计词频 U(w); 构造噪声表 P_n(w) ∝ U(w)^α
   (可预计算前缀和或别名表, 使每次采样 O(1))
2. 初始化输入矩阵 U_emb ∈ R^{V×d} 与输出矩阵 V_emb ∈ R^{V×d}
3. for epoch = 1..epochs:
     for 每个位置 τ:
       若 rand() > min(1, sqrt(t / f(w_τ))): continue   // 高频词下采样
       随机选择有效窗口半径 r ≤ m (可选动态窗口)
       for j ∈ [-r, r] \ {0}, 且 τ+j 在句内:
         w ← w_τ; c ← w_{τ+j}
         保存 u_old ← U_emb[w], v_old ← V_emb[c]
         s+ ← u_old · v_old
         g+ ← σ(s+) - 1
         g_u ← g+ * v_old; g_v[c] ← g+ * u_old
         for i = 1..k:
           c_i ~ P_n
           s_i ← u_old · V_emb[c_i]
           g_i ← σ(s_i)
           g_u += g_i * V_emb[c_i]
           g_v[c_i] += g_i * u_old
         U_emb[w] -= η * g_u
         对每个 v: V_emb[v] -= η * g_v[v]
4. 返回 U_emb (输入词向量), 可选 U_emb + V_emb 或归一化
```

**复杂度。** 每个正样本对需要一次正例打分与 $k$ 次负例打分，每次打分是 $d$ 维内积并更新两行向量，因此时间为 $\mathcal O((k+1)d)$；若每个 token 有至多 $2m$ 个上下文位置（Skip-gram），每 token 为 $\mathcal O(2m(k+1)d)$。空间复杂度为两组 $V\times d$ 矩阵，即 $\mathcal O(Vd)$，以及语料、词频与噪声表。与全 softmax 的 $\mathcal O(Vd)$ 每预测相比，NEG 把 $V$ 替换为 $k$；与层次 softmax 的 $\mathcal O(L(w)d)$ 相比，NEG 不依赖树路径、实现更简单且梯度只落在采样到的输出词上。负样本采样若是均匀/按表前缀和或别名表可做到 $\mathcal O(1)$，否则按 CDF 二分是 $\mathcal O(\log V)$，通常可忽略。

**经验设置。** Mikolov 等人报告较小的 $k$（例如 5–20 对小数据集）常足够，较大数据集可以用更小的 $k$（如 2–5）；这是经验结论，不是对所有语料和模型的最优值（[Mikolov et al. 2013](source:mikolov-2013-neg)）。$k$ 增大使每步成本线性增长，同时把 shifted PMI 的基准往下移 $\log k$，因此不能只按“负样本多就更准确”来调参。下采样阈值 $t$ 也随语料规模和词频分布调整；现代实现常把它作为可调超参数。

<figure class="theory-figure">
<svg viewBox="0 0 730 220" role="img" aria-labelledby="neg-fig-title neg-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="neg-fig-title">全 softmax 与负采样的计算路径对比</title>
<desc id="neg-fig-desc">全 softmax 对词表中所有 V 个候选上下文计算得分并归一化，代价为 O(Vd)；负采样只对正例和 k 个噪声负例计算 sigmoid 判别，代价为 O(k+1)d，但输出分数不表示归一化概率。下方还有高频词下采样在训练前过滤 token 的示意。</desc>
<defs><marker id="n-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="15" y="25" width="120" height="48" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="75" y="45" text-anchor="middle">输入 w + 上下文 c</text>
<text x="75" y="63" text-anchor="middle">正样本对</text>
<rect x="200" y="12" width="220" height="72" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="310" y="32" text-anchor="middle">路径 A: 全 softmax</text>
<text x="310" y="51" text-anchor="middle">遍历 V 个输出向量 → 归一化</text>
<text x="310" y="69" text-anchor="middle">概率归一化; 代价 O(Vd)</text>
<rect x="200" y="128" width="220" height="72" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="310" y="148" text-anchor="middle">路径 B: 负采样 NEG</text>
<text x="310" y="167" text-anchor="middle">正例 + k 个噪声负例 → sigmoid</text>
<text x="310" y="185" text-anchor="middle">无归一化; 代价 O((k+1)d)</text>
<rect x="460" y="70" width="245" height="72" rx="8" fill="#fdf3e8" stroke="#b7791f"/>
<text x="582" y="91" text-anchor="middle">高频词下采样(训练前)</text>
<text x="582" y="110" text-anchor="middle">按 f(w) 与阈值 t 丢弃高频 token</text>
<text x="582" y="129" text-anchor="middle">改变有效语料分布, 非 OOV 方案</text>
<line x1="137" y1="49" x2="195" y2="45" stroke="#586779" stroke-width="1.8" marker-end="url(#n-arrow)"/>
<line x1="137" y1="60" x2="195" y2="160" stroke="#586779" stroke-width="1.8" marker-end="url(#n-arrow)"/>
<line x1="420" y1="50" x2="455" y2="95" stroke="#586779" stroke-width="1.8" marker-end="url(#n-arrow)"/>
<line x1="420" y1="160" x2="455" y2="120" stroke="#586779" stroke-width="1.8" marker-end="url(#n-arrow)"/>
</g>
</svg>
<figcaption>

图 1：全 softmax 与负采样的计算路径对比。两条路径的损失与概率解释不同；高频词下采样是训练前的 token 过滤，与负采样分布正交但会共同改变有效共现统计。

</figcaption>
</figure>

## 手算示例：一个正例、一个负例与全 softmax 对照

取二维嵌入（$d=2$），词表中有三个词（cat、meow、dog）。设中心词 cat 的输入向量与输出向量为

$$
u_{\text{cat}}=\binom{1}{0},\qquad
v_{\text{meow}}=\binom{1}{0},\qquad
v_{\text{dog}}=\binom{0}{1}.
$$

以 $(cat, meow)$ 为正例，取 $k=1$，抽到的负例为 dog。正例得分与负例得分为

$$
s^+=u_{\text{cat}}^\top v_{\text{meow}}=1,\qquad
s^-=u_{\text{cat}}^\top v_{\text{dog}}=0.
$$

**NEG 损失与梯度。** 因为 $\sigma(1)=\frac{e}{1+e}\approx0.7311$、$\sigma(0)=0.5$、$\sigma(-1)\approx0.2689$，

$$
\begin{aligned}
\ell_{\text{NEG}}
&=-\log\sigma(1)-\log\sigma(-0)\\
&=-\log0.7311-\log0.5\\
&\approx0.3133+0.6931=1.0064.
\end{aligned}
$$

梯度系数为

$$
g^+=\sigma(s^+)-1=0.7311-1=-0.2689,\qquad
g^-=\sigma(s^-)=0.5.
$$

于是

$$
\begin{aligned}
\frac{\partial \ell}{\partial u_{\text{cat}}}
&=g^+v_{\text{meow}}+g^-v_{\text{dog}}
=-0.2689\binom{1}{0}+0.5\binom{0}{1}
=\binom{-0.2689}{0.5},\\
\frac{\partial \ell}{\partial v_{\text{meow}}}
&=g^+u_{\text{cat}}=\binom{-0.2689}{0},\\
\frac{\partial \ell}{\partial v_{\text{dog}}}
&=g^-u_{\text{cat}}=\binom{0.5}{0}.
\end{aligned}
$$

取学习率 $\eta=0.1$，作一步梯度下降：

$$
\begin{aligned}
u_{\text{cat}}^{\text{new}}
&=\binom{1}{0}-0.1\binom{-0.2689}{0.5}
=\binom{1.0269}{-0.0500},\\
v_{\text{meow}}^{\text{new}}
&=\binom{1}{0}-0.1\binom{-0.2689}{0}
=\binom{1.0269}{0},\\
v_{\text{dog}}^{\text{new}}
&=\binom{0}{1}-0.1\binom{0.5}{0}
=\binom{-0.0500}{1}.
\end{aligned}
$$

检查更新后的得分：

$$
s^{+,\text{new}}=1.0269\times1.0269\approx1.0545>1,
$$

$$
s^{-,\text{new}}=1.0269\times(-0.05)+(-0.05)\times1\approx-0.1013<0,
$$

正例得分上升、负例得分下降，损失减小，符合预期。

**与全 softmax 的对照。** 若词表只有三个词，并令输出向量为 $v_{\text{cat}}=(0,1)$、$v_{\text{meow}}=(1,0)$、$v_{\text{dog}}=(0,1)$，则全 softmax 的 logit 为 $z_{\text{cat}}=0,z_{\text{meow}}=1,z_{\text{dog}}=0$。归一化概率为

$$
p_{\text{cat}}\approx\frac{1}{4.7183}\approx0.2119,\quad
p_{\text{meow}}\approx\frac{2.7183}{4.7183}\approx0.5761,\quad
p_{\text{dog}}\approx0.2119.
$$

目标 meow 的交叉熵损失为 $-\ln0.5761\approx0.5514$，对 $u_{\text{cat}}$ 的梯度为

$$
\sum_v(p_v-\mathbf 1[v=\text{meow}])v_v
\approx\binom{-0.4239}{0.4238}.
$$

它与 NEG 的梯度 $\binom{-0.2689}{0.5}$ 不同，损失值 0.5514 与 1.0064 也不能直接比较：NEG 没有计算归一化，正负采样比例与噪声分布改变了目标尺度。这个对照直观说明“NEG 不是把 softmax 的同一个损失算得更快”，而是换了一个优化目标。若把 $k$ 从 1 增到 5，负例项会乘以 5（在负例相同或同分布的期望意义下），损失与梯度都会改变，最优解对应 $\operatorname{PMI}-\log 5$ 而不是 $\operatorname{PMI}-\log 1$。

**下采样数值检查。** 取 $t=10^{-5}$，若词 the 的频率为 $f=0.01$，则保留概率为 $\sqrt{10^{-5}/0.01}=\sqrt{10^{-3}}\approx0.0316$，约 96.8% 的出现会被丢弃；若某个词频率为 $10^{-4}$，保留概率为 $\sqrt{0.1}\approx0.316$，约 68.4% 会被丢弃；频率为 $10^{-5}$ 或更低的词全部保留。这个例子说明下采样对高频词的力度非常大，阈值必须与语料规模、词频分布和训练轮数一起考虑。

## 变体、比较与权衡

### 归一化目标与损失

| 方法 | 条件概率/损失形式 | 每步复杂度（单预测） | 概率解释 | 理论性质与主要风险 |
| --- | --- | --- | --- | --- |
| 全 softmax | $-\log\frac{e^{u^\top v_c}}{\sum_{v'}e^{u^\top v_{v'}}}$ | $\mathcal O(Vd)$ | 精确归一化条件分布 | 目标明确但 $V$ 大时不可行；梯度稠密 |
| 层次 softmax | 路径二分类乘积 | $\mathcal O(L(w)d)$，典型 $\mathcal O(\log V\cdot d)$ | 树诱导的精确归一化分布 | 不同参数化，非全 softmax 近似；依赖树结构 |
| NCE | $-\log\sigma(\log p_\theta(c\mid w)-\log p_n(c)-\log k)$ 形式 | $\mathcal O((k+1)d)$（若 $p_\theta$ 未归一化需额外处理） | 渐近可估密度比/条件分布 | 依赖模型类、噪声、$k$ 与一致性条件；不是有限 $k$ 精确 |
| NEG / SGNS | $-\log\sigma(u^\top v_c)-\sum_i\log\sigma(-u^\top v_{c_i})$ | $\mathcal O((k+1)d)$ | 无归一化概率；sigmoid 是判别分数 | 判别式代理；隐式 shifted PMI；噪声与 $k$ 改变目标 |

### 噪声分布指数与频率修正

| 噪声分布 | 公式 | 对负采样概率的影响 | 使用说明 |
| --- | --- | --- | --- |
| 均匀 | $\alpha=0$ | 每个词被抽为负例的概率相同 | 罕见词被过度当作负例；高频词负例不足 |
| 平滑 unigram | $\alpha=0.75$ | 高频词仍更常被抽中，但相对 unigram 被压低 | word2vec 经验选择；不是理论最优 |
| unigram | $\alpha=1$ | 负例分布与词频一致 | 使 shifted PMI 推导退化为 $\operatorname{PMI}-\log k$；高频词主导负样本 |
| 其他 $\alpha$ | $U(w)^\alpha$ 归一化 | $\alpha$ 越小越平坦 | 需按任务和语料调节；改变最优解中的频率修正项 |

### 高频词下采样与负采样的分工

| 操作 | 作用对象 | 目的 | 对分布的影响 | 常见误区 |
| --- | --- | --- | --- | --- |
| 高频词下采样 | 正样本 token | 减少高频词重复、加速、平衡学习信号 | 改变训练语料有效词频与共现统计 | 以为只是“删除停用词”；以为不影响目标 |
| 负样本噪声分布 | 负样本词 | 控制负例难度与频率覆盖 | 改变负例分布与最优打分的移位/修正项 | 以为 $U^{0.75}$ 有理论最优保证 |
| 负样本数 $k$ | 每正例的负例数量 | 降低方差/调整判别难度 | 改变损失权重与 shifted PMI 的 $\log k$ 基准 | 以为 $k$ 越大越好且无代价 |
| 动态窗口 | 上下文采样范围 | 让近邻更常进入窗口 | 改变条件共现分布 | 与下采样混淆；两者都改变训练分布但对象不同 |

## 成立条件、反例、误区与局限

1. **“负采样是全 softmax 的快速近似。”** 错误。NEG 不计算配分函数，也不优化同一目标；它最小化的是二元判别损失。NEG 输出的 $u^\top v$ 不是 $\log p(c\mid w)$，不能直接归一化或计算困惑度；NEG 损失与 softmax 交叉熵数值不可比。它能提供有用的嵌入，是因为判别目标隐式对齐了共现结构，而不是因为复现了 softmax。
2. **“NEG 就是 NCE。”** 错误。NCE 的后验 logit 含 $-\log p_n(c)-\log k$ 的噪声校正项，并在模型类、噪声与优化条件下具有一致性分析；NEG 省略了依赖噪声的项，既不是归一化模型，也不保证估计真实条件分布。把二者都叫“负采样”容易掩盖理论差异；阅读论文时应注意作者是否使用“NCE”一词。
3. **“$P(w)^{0.75}$ 是最优噪声分布。”** 没有这样的定理。$\alpha=0.75$ 是 Mikolov 等人根据实验选出的经验值；不同 $\alpha$ 会改变高频/低频负例比例、训练方差与最优打分的频率修正项。$\alpha=1$ 会使噪声分布退化为 unigram，便于推导 $\operatorname{PMI}-\log k$；$\alpha=0$ 则对罕见词过度采样。实际应根据语料频率分布与目标调参。
4. **“负样本数 $k$ 越大越好。”** 增大 $k$ 每步成本线性增加，同时把 SGNS 的理想最优解移向 $\operatorname{PMI}-\log k$，改变被分解矩阵的基准并增加方差；经验上小数据集可用 5–20，大数据集常用 2–5（原论文报告，需验证）。$k$ 的选择与噪声分布、学习率、训练轮数耦合，不能孤立优化。
5. **“高频词下采样只是加速，不改变模型。”** 错误。下采样改变了训练语料的有效词频与共现统计，因此改变了正样本分布与 PMI 估计；它可能帮助罕见词获得更多相对信号，也可能丢掉有用上下文。论文公式基于 $f(w)$ 与阈值 $t$，实现还使用带修正的保留率；阈值过大、语料过小或评估时也丢弃词表都会出问题。不要在推理/评估阶段对词表做下采样，否则会制造 OOV。
6. **“SGNS 精确分解了 PMI 矩阵。”** 仅在无约束单元格优化、unigram 噪声、无限维、无采样/下采样等理想条件下，最优打分为 $\operatorname{PMI}-\log k$。实际使用 $\alpha=0.75$ 时多出 $(1-\alpha)\log P(c)+\log Z_\alpha$ 项；有限维度、共享输出向量、SGD、$k$ 个独立负例与高频词下采样都会造成偏差。更准确的说法是“SGNS 隐式分解近似的 shifted PMI”，Levy 与 Goldberg 的统一分析给出了这个视角及其实证比较（[Levy & Goldberg 2015](source:levy-goldberg-2015)）。
7. **“负采样解决 OOV/形态问题。”** 错误。负采样只改变训练目标与更新稀疏性；未登录词没有输入行向量，形态丰富的词形变化仍然无法共享参数。OOV、字符 n-gram、fastText 与形态组合是 [子词单元](unit:fnd.nlp.words.subword) 的范围；本单元与它只有“子词 SGNS 可以复用负采样目标”的接口，不负责构建 OOV 表示。
8. **“sigmoid 输出可以直接当概率。”** 错误。正负样本的采样比例、噪声分布、未归一化得分与省略的 NCE 校正项都会改变 sigmoid 的尺度；它不是 $p(c\mid w)$。若需要概率校准，需要单独归一化（代价回到 $V$）或进行校准实验，不能默认。

## 前沿与开放问题

负采样是“用二元判别替代全类别归一化”的代表，这一思想在今天的大规模表示学习中仍有回声。以下为核验来源中的 2024 年以后工作与开放问题：

- **成对 sigmoid 目标在当代多模态表示中的延续。** 2025 年预印本 [Tschannen et al. 2025](source:siglip2-2025) 的 SigLIP 2 报告了多语言、定位与稠密特征的视觉—语言编码器改进。SigLIP 系列采用成对 sigmoid 对比目标，而不是对每个样本做全类别 softmax；它与 NEG 共享“以二元判别处理大量类别”的思想，但正负样本构造、损失归一化与理论性质不同。需要强调这是预印本，具体目标与实验条件应回到原文核对。对比学习的 InfoNCE 与 NEG 的亲缘关系可参见 [对比表示学习与 InfoNCE](unit:fnd.ml.representation.contrastive-infonce)。
- **负采样、硬负例与检索嵌入。** 在稠密检索与文本嵌入训练中，负样本分布、批内负样本、硬负例挖掘与去偏是影响表示质量的核心因素。2024 年预印本 [Günther et al. 2024](source:late-chunking-2024) 讨论长上下文嵌入模型的晚分块（先编码全文再池化）；虽然它研究的是上下文/池化而非 NEG 本身，但提醒我们嵌入训练与评估不仅取决于损失，还取决于上下文边界和正负样本的构造。
- **理论开放问题。** 非归一化判别目标的校准与一致性条件；负样本数、噪声分布与有限维度下的误差界；下采样/子采样如何改变隐式矩阵分解；在长尾、多语言与形态丰富语言中如何选择噪声分布与负例策略；以及在检索/多模态场景中，如何评估“分数好”是否真的转化为下游能力。相关工作与 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi)、[Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 及 [子词单元](unit:fnd.nlp.words.subword) 互相衔接。

## 自测与面试追问

1. **概念题**：负采样为什么能降低每步计算？它牺牲了什么？  
   *答案要点*：将全词表 softmax 的 $V$ 个输出打分替换为正例加 $k$ 个负例的 sigmoid，每步从 $\mathcal O(Vd)$ 降到 $\mathcal O((k+1)d)$；牺牲了归一化概率与精确的条件分布，目标变成判别式代理，梯度对输出矩阵稀疏，不能直接用 loss 比较或计算困惑度。
2. **推导题**：写出 NEG 对正例得分 $s^+$ 和负例得分 $s_i^-$ 的梯度，并说明参数更新方向。  
   *答案要点*：$\partial\ell/\partial s^+=\sigma(s^+)-1$，$\partial\ell/\partial s_i^-=\sigma(s_i^-)$；于是 $\partial\ell/\partial u=(\sigma(s^+)-1)v_c+\sum_i\sigma(s_i^-)v_{c_i}$；梯度下降把 $u$ 与正例 $v_c$ 拉近、与负例 $v_{c_i}$ 推远。
3. **概念/推导题**：NEG 与 NCE 的差别是什么？为什么不能说 NEG 是严格的 NCE 或精确 softmax 的代理？  
   *答案要点*：NCE 用后验 $\sigma(\log p_d-\log p_n-\log k)$，需要噪声校正和模型假设；NEG 直接以 $u^\top v$ 为 logit，省略 $-\log p_n(c)-\log k$，没有归一化，也不保证条件分布一致性，因此只是判别式替代目标。
4. **计算题**：在正文的手算例子中，$d=2$、$k=1$、$u_{\text{cat}}=(1,0)$、$v_{\text{meow}}=(1,0)$、$v_{\text{dog}}=(0,1)$，求 NEG 损失与对 $u_{\text{cat}}$ 的梯度；若 $k=5$ 且负例分布使每次抽到同一类向量，损失如何变化？  
   *答案要点*：$s^+=1,s^-=0$，损失 $\approx1.0064$，梯度 $(-0.2689,0.5)$；$k=5$ 时负例项为 5 倍，期望损失变为 $-\ln\sigma(1)-5\ln\sigma(-0)\approx0.3133+5\times0.6931\approx3.779$，梯度负例部分放大 5 倍，且最优移位变为 $\operatorname{PMI}-\log5$。
5. **应用/设计题**：词表 $10^6$、语料 100 亿 token，你如何选择 $k$、噪声 $\alpha$ 与下采样阈值 $t$？如果发现罕见词相似度差，如何诊断与改进？  
   *答案要点*：从 $k=5$ 左右与 $\alpha=0.75$、$t\sim10^{-5}$–$10^{-3}$ 做小规模验证；监控采样成本与频率分层评估；罕见词差时检查 min_count、下采样是否过强、噪声 $\alpha$ 是否让罕见词被过度当负例、窗口/维度/训练轮次；必要时改用 Skip-gram、调整负例数/噪声或引入子词表示（单元 5）；同时核查评估集的 OOV 泄漏与偏差。

## 参考资料与覆盖检查

- Mikolov et al., *Distributed Representations of Words and Phrases and their Compositionality*（NeurIPS 2013）——负采样、高频词下采样与 $P(w)^{3/4}$ 经验噪声分布（[mikolov-2013-neg](source:mikolov-2013-neg)）。
- Levy & Goldberg, *Improving Distributional Similarity with Lessons Learned from Word Embeddings*（TACL 2015）——SGNS 与 shifted PMI 的统一视角、超参数与 PPMI/SVD 比较（[levy-goldberg-2015](source:levy-goldberg-2015)）。
- Mikolov et al., *Efficient Estimation of Word Representations in Vector Space*（arXiv 2013）——CBOW/Skip-gram 目标与训练设置，本单元以此为前提（[mikolov-2013-word2vec](source:mikolov-2013-word2vec)）。
- Stanford CS224N 课程材料——负采样、窗口与词向量训练的讲解（[cs224n](source:cs224n)）。
- Tschannen et al., *SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features*（arXiv 2025，预印本）——成对判别目标在当代多模态表示中的延续（[siglip2-2025](source:siglip2-2025)）。

**覆盖检查。** 本单元覆盖知识数据的五个要点：① softmax 全词表归一化的 $\mathcal O(V)$ 代价——见“推导 1”、比较表与手算对照；② 负采样 NEG 判别式替代目标，不是精确 softmax 代理或严格 NCE——见“推导 2–3”、NEG/NCE 对比与误区第 1–2 条；③ 噪声分布 $P(w)^{0.75}$ 只是平衡高低频的经验启发式——见“严格定义”、噪声表与误区第 3 条；④ SGNS 与 shifted PMI 的统一视角（Levy & Goldberg）——见“推导 4”与误区第 6 条；⑤ 高频词下采样；OOV/形态问题移入 [子词单元](unit:fnd.nlp.words.subword)——见“推导 5”、手算下采样检查与误区第 7 条。与 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 的边界是 CBOW/Skip-gram 与层次 softmax；与 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的边界是 PMI/PPMI/SVD 管线；本单元只讲负采样、下采样与 shifted PMI 的推导。复核日期 2026-12-23。
