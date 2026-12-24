---
uid: fnd.nlp.words.distributional-pmi
kind: unit
title: 分布语义与共现矩阵
description: 从分布假设出发推导上下文窗口、共现计数、PMI/PPMI 与截断 SVD，并解释计数式与预测式词向量如何统一到 shifted PMI 视角。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

假设词表里有一百万个词。若用 one-hot 表示，每个词是一个百万维向量，任意两个不同词的内积为零；模型既无法把“猫在沙发上”学到的规律迁移到“狗在地板上”，也无法为只出现过几次的罕见词估计可靠参数。语言处理的第一个表示问题因此是：**如何把离散词映射到低维连续空间，使语义相似性、句法行为和上下文可预测性变成可计算的几何量？**

分布语义给出的回答是“从使用中学习”：一个词的意义可以由它经常出现的上下文近似刻画。早期统计 NLP 用窗口统计共现次数，构造词—上下文矩阵，再通过点互信息（PMI）去除高频词的影响，最后用奇异值分解（SVD）降维，得到稠密词向量。这条管线不需要梯度训练、可解释性强，是后续 word2vec、GloVe 与上下文表示的思想起点。

本单元结束时，你应能：

- 说明分布假设能解释什么、不能解释什么，区分“相似”“相关”“反义”和“上下文可替换”；
- 定义窗口共现、距离加权、词—上下文矩阵及其概率边缘，推导 PMI 与互信息的关系；
- 解释 PPMI、上下文分布平滑与频率偏差之间的权衡；
- 写出 PPMI+SVD 的目标，手算小矩阵的 PMI/PPMI 与低秩近似；
- 说明 SGNS 与 shifted PMI 的统一视角，以及该等价成立所需的理想化条件；
- 划清本单元与 term–document LSA、word2vec 目标、负采样细节之间的边界。

先修：[线性代数与矩阵分析](topic:fnd.math.linear)，特别是 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中的奇异值分解与 Eckart–Young 定理；概率与信息论中的条件概率、期望与互信息会帮助理解 PMI。若对“低秩近似为什么最优”还不熟，建议先回到 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 复习。

## 先修与直觉：上下文分布为何能代表词义

把每个词看成一个“上下文画像”：对词 $w$，记录它在文本窗口里前后分别出现了哪些词、出现了多少次。直觉上，“猫”和“狗”的上下文画像会有大量重叠（都常与“喂”“宠物”“叫”共现），“汽车”的画像则完全不同。把每个画像归一化成高维向量后，用余弦相似度比较即可得到分布相似度。

这个直觉有三个必须记住的边界。第一，**分布相似不等于同义**：“热”和“冷”经常出现在相同上下文里（温度、天气、水），但它们是反义词；分布语义更容易捕捉“相关”和“可替换”，而不是精确的逻辑语义。第二，**窗口大小决定相似性的类型**：小窗口偏向句法/搭配相似（如 “the ___ of”），大窗口偏向主题相似（如“经济”“市场”“政策”）；这不是哪一者更正确，而是测量对象不同。第三，**一个词型只有一个向量**：多义词（bank 的河岸义与银行义）被压缩到同一个上下文画像里，这是静态分布表示的固有局限，也是第 4 单元讨论上下文表示的起点。

另一个微妙之处是：共现计数的原始数值高度受词频支配。高频词（“the”“of”）几乎出现在所有窗口里，其上下文相似度主要反映功能词搭配；因此必须做归一化。PMI 正是用“观测共现概率相对于独立假设的倍数”来消除边缘频率影响的标准工具。

## 严格定义、符号与假设

设语料被切分为词序列 $w_1,\dots,w_N$，词表为 $V=\{v_1,\dots,v_M\}$，上下文词表为 $C=\{c_1,\dots,c_K\}$；在最常见的词—词共现矩阵中 $V=C$。固定上下文窗口半径 $m\ge 1$，对偏移 $d\in\{-m,\dots,-1,1,\dots,m\}$ 指定非负距离权重 $\omega(d)$（例如 $\omega(d)=1/|d|$，或截断窗口 $\omega(d)=\mathbf{1}[|d|\le m]$）。定义 **共现计数矩阵** $C\in\mathbb{R}^{M\times K}$：

$$
C(w,c)=\sum_{t=1}^{N}\sum_{\substack{-m\le d\le m\\ d\ne 0}}
\omega(d)\,\mathbf{1}[w_t=w]\,\mathbf{1}[1\le t+d\le N]\,\mathbf{1}[w_{t+d}=c].
$$

这里 $t+d$ 越界时指示项为零；同一对词在中心词左右都会贡献计数，因此 $C$ 通常是有向的。若上下文定义左右对称且把左右计数相加或使用 $\omega(d)=\omega(-d)$ 并合并对称项，则可以得到对称矩阵 $C=C^\top$；实现时必须写清楚是否做了对称化，否则 PMI 数值和相似度会变化。

**定义（共现分布与边缘）。** 令 $N_C=\sum_{w,c}C(w,c)>0$，定义

$$
P(w,c)=\frac{C(w,c)}{N_C},\qquad
P(w)=\sum_c P(w,c)=\frac{\sum_c C(w,c)}{N_C},\qquad
P(c)=\sum_w P(w,c)=\frac{\sum_w C(w,c)}{N_C}.
$$

**定义（点互信息）。** 对 $P(w,c)>0$，定义

$$
\operatorname{PMI}(w,c)=\log\frac{P(w,c)}{P(w)P(c)}.
$$

它是“观测到的共现概率”与“假设 $w$ 与 $c$ 独立时的概率”之比的对数。若 $P(w,c)=P(w)P(c)$ 则 PMI 为零；正 PMI 表示共现超过独立预期，负 PMI 表示共现低于预期。对数底数可以选择自然对数或 2；换底只改变整体缩放，但会影响正则化/阈值等下游操作的尺度，正文默认自然对数。

**定义（正点互信息 PPMI）。**

$$
\operatorname{PPMI}(w,c)=\max\bigl(\operatorname{PMI}(w,c),\,0\bigr).
$$

**定义（截断 SVD 分解）。** 若把矩阵 $M\in\mathbb{R}^{M\times K}$ 的奇异值分解写成 $M=U\Sigma V^\top$，其中 $U^\top U=I_r$、$V^\top V=I_r$、$\Sigma=\operatorname{diag}(\sigma_1,\dots,\sigma_r)$，保留前 $k$ 个奇异值得到 $M_k=U_k\Sigma_kV_k^\top$。取

$$
W=U_k\Sigma_k^{p},\qquad C_{\text{ctx}}=V_k\Sigma_k^{1-p},
$$

其中 $p\in[0,1]$ 是权重指数（常用 $p=1/2$ 或只取词侧 $p=1$）。在词—上下文矩阵上，$W$ 的行就是词向量，$C_{\text{ctx}}$ 的行是上下文向量。

**假设与近似。** 分布语义管线隐含以下假设：语料对目标领域有代表性且近似平稳；局部上下文足以作为语义线索；窗口与距离权重能刻画所关心的相似性；样本计数能近似真实的共现概率。需要区分：PMI/PPMI 是定义在分布上的量，而 $C(w,c)$ 是有限样本估计；有限样本下 PMI 有显著方差与频率偏差，后面会具体分析。

<!-- 符号表 -->
| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $C(w,c)$ | 窗口内 $w$ 与 $c$ 的共现计数 | 可加权、可对称化 |
| $N_C$ | 所有共现事件总数 | $\sum_{w,c}C(w,c)$ |
| $P(w,c),P(w),P(c)$ | 共现联合分布与边缘 | 除特别说明，边缘取共现矩阵行/列和 |
| $\operatorname{PMI}$ | 点互信息 | 自然对数 |
| $M$ | PPMI 矩阵 | $M_{ij}=\max(\operatorname{PMI},0)$ |
| $U_k,\Sigma_k,V_k$ | 截断 SVD 因子 | 维数 $k\le\min(M,K)$ |
| $k_{\text{neg}}$ | 负样本数 | 仅在统一视角中使用，避免与 SVD 维数 $k$ 混淆 |

**关于边缘约定的提醒。** 有些实现用词在语料中的 unigram 频率作为 $P(w)$，而不是共现矩阵行和；有些实现把 $P(w,c)$ 定义为有向窗口事件总数。不同约定会改变哪些 PMI 被截断为零。因此阅读论文或复现实验时，必须核对矩阵是否对称、是否包含中心词自身、边缘如何计算；本单元统一采用“共现事件分布及其行/列边缘”约定。

## 推导：从共现统计到 PMI、PPMI 与 SVD

### 1. PMI 是互信息的逐点分解

互信息定义为

$$
I(W;C)=\sum_{w\in V}\sum_{c\in C}P(w,c)\log\frac{P(w,c)}{P(w)P(c)}.
$$

把指标函数 $\mathbf{1}[W=w,C=c]$ 对 $P(w,c)$ 取期望，可以写成

$$
I(W;C)=\mathbb{E}_{W,C}\bigl[\operatorname{PMI}(W,C)\bigr]
=\sum_{w,c}P(w,c)\operatorname{PMI}(w,c).
$$

因此 PMI 不是凭空构造的相似度，而是互信息的点态贡献：它衡量联合分布偏离独立分布的程度。这个推导也提示其局限：互信息是对 $P(w,c)$ 加权的平均，稀有共现对总和贡献小，但单点 PMI 的估计方差可能很大；PMI 的价值在于把“共现次数多”与“共现超出随机预期”分开讨论。

### 2. 为什么需要 PPMI 与频率偏差分析

独立时 PMI 期望为零，但有限的共现统计会让稀有对出现两类问题。首先，设真实 $P(w,c)>0$，若计数很小，$\widehat P(w,c)$ 相对误差很大，$\log\widehat P$ 的方差随计数下降；罕见词与罕见上下文的组合可能因为偶然共现一次就得到很高的正 PMI，造成“伪相似”。其次，PMI 对边缘分布非常敏感：高频词/高频上下文占据大量计数，其 PMI 会被拉向零；而低频词往往呈现更极端的 PMI 分布。经验上，直接使用负 PMI 会把“共现低于独立预期”解释为负相似，这在很多任务上并不可靠，因此取正部得到 PPMI 成为常见基线。

PPMI 并非消除偏差的万能药：它把负值截断为零，改变了分布形状，也仍然依赖计数阈值和平滑。Levy 与 Goldberg 总结了若干影响计数式相似度的方法，其中包括**上下文分布平滑**（context distribution smoothing）：把上下文边缘替换为

$$
P_\alpha(c)=\frac{P(c)^\alpha}{\sum_{c'}P(c')^\alpha},\qquad \alpha\in[0,1].
$$

用 $P_\alpha(c)$ 替换 $P(c)$ 后的 PMI 为

$$
\begin{aligned}
\operatorname{PMI}_\alpha(w,c)
&=\log\frac{P(w,c)}{P(w)P_\alpha(c)}\\
&=\log\frac{P(w,c)}{P(w)P(c)}
+\log\frac{P(c)}{P_\alpha(c)}\\
&=\operatorname{PMI}(w,c)+(1-\alpha)\log P(c)+\log Z_\alpha,
\end{aligned}
$$

其中 $Z_\alpha=\sum_{c'}P(c')^\alpha$ 与 $w,c$ 无关。$\alpha<1$ 会把上下文分布压平：相对于原始 unigram 边缘，高频上下文不再那么主导，低频上下文的相对权重提高。论文报告 $\alpha=3/4$ 时在多个相似度任务上效果较好（这是经验配置，不是定理）。从式子上也能看到，平滑并没有改变联合项，只是加上了一个与上下文频率有关的修正项；当 $\alpha=1$ 时退化为普通 PMI。

### 3. PPMI+SVD：把稀疏矩阵压成低维词向量

令 $M$ 为 PPMI 矩阵（一个 $V\times C$ 的非负稀疏矩阵，零元素表示 PMI 非正或未观测）。对它做截断 SVD：

$$
M\approx U_k\Sigma_k V_k^\top,\qquad
\min_{U,\Sigma,V}\|M-U\Sigma V^\top\|_F^2
$$

的最优秩 $k$ 解由前 $k$ 个奇异三元组给出（Eckart–Young 定理，见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)）。于是词向量可选择为 $W=U_k\Sigma_k^{1/2}$、上下文向量为 $C_{\text{ctx}}=V_k\Sigma_k^{1/2}$，使 $W C_{\text{ctx}}^\top\approx M$；也可以只取 $U_k$ 或 $U_k\Sigma_k$，这会影响向量长度、相似度与下游表现，需要在验证集上选择。注意：

- SVD 的奇异向量在奇异值重复或接近时不唯一，且每个奇异向量可整体变号；这不会改变重构矩阵，却会改变单个坐标的可视化解释。
- 截断 SVD 是 Frobenius 范数下的最优秩 $k$ 近似，但**不保证非负**：即使 $M$ 是 PPMI，低秩因子和重构矩阵也可能出现负值。全秩重构与截断重构的误差由被丢弃奇异值决定，不能简单说“维数越高一定越好”；$k$ 过大拟合噪声，过小丢掉有用语义，需结合验证任务与谱分布选择。

### 4. SGNS 与 shifted PMI 的统一视角

预测式方法（word2vec 的 Skip-gram 负采样，简称 SGNS）看起来与计数式管线不同：它不显式构造矩阵，而是在线抽样上下文对并做二分类。Levy 与 Goldberg（2015）指出两者可以在理想条件下统一起来。这里先给出矩阵层面的结论，完整的梯度推导留到 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)。

在忽略有限维数、共享参数约束、SGD 噪声与采样偏差的“无约束单元格”优化中，SGNS 对每个词—上下文对 $(w,c)$ 的最优打分为

$$
u_w^\top v_c
=\operatorname{PMI}(w,c)-\log k_{\text{neg}},
$$

其中 $k_{\text{neg}}$ 是每个正例的负样本数（当负样本按 unigram 分布采样时；使用 $P(c)^\alpha$ 噪声或下采样会带来与频率有关的修正项）。换句话说，SGNS 隐式分解的是一个 **shifted PMI 矩阵**：

$$
M^{\sharp}_{k_{\text{neg}}}(w,c)
=\operatorname{PMI}(w,c)-\log k_{\text{neg}},
$$

（不截断；用于与 PPMI+SVD 对照时才取 $\max(\cdot,0)$，即 shifted PPMI。）或按其目标对应的加权形式。这个统一视角有三个重要含义：

1. **计数式与预测式不是两个互不相干的宇宙**：二者都在利用共现统计，只是一个显式构造矩阵后做 SVD，另一个用随机梯度隐式分解矩阵。
2. **差别主要在损失与加权**：PPMI+SVD 对矩阵做平方误差低秩近似，SGNS 对正负样本做 logistic 损失并按频率采样；不同损失会产生不同的权重与偏差。
3. **“等价”是理想化结论**：有限维度、负样本数、噪声分布、词频下采样与 SGD 都会偏离精确分解；说“SGNS 精确学到 PMI”是不严谨的。

## 算法流程与复杂度

下面的伪代码给出标准的计数式分布语义管线。它适用于中小规模语料、需要可解释统计量的分析，也常作为神经词向量的强基线。

```text
输入: 分词语料 D, 词表 V, 上下文词表 C, 窗口半径 m, 距离权重 ω,
      最小计数 min_count, 上下文平滑指数 α, SVD 维数 k, 权重指数 p
1. 初始化稀疏计数矩阵 C = 0
2. 扫描 D:
     对每个位置 t 和偏移 d ∈ [-m, m] \ {0}:
       若 t+d 在句内且 w_t 与 w_{t+d} 均保留:
         C[w_t, w_{t+d}] += ω(d)
3. 统计行和 N_w、列和 N_c 与总计数 N_C; 剪枝低于 min_count 的行/列
4. 对每个非零 C_ij:
       P_ij = C_ij / N_C; P_w = N_wi / N_C; P_c = N_cj / N_C
       pmi = log(P_ij / (P_w * P_c))
       (可选) 用 P_α(c) 替换 P_c 后重算 pmi
       M_ij = max(pmi, 0)
5. 对稀疏矩阵 M 做截断 SVD:
       M ≈ U_k Σ_k V_k^T
6. W ← U_k Σ_k^p,  C_ctx ← V_k Σ_k^(1-p)
   可选: 对词向量做 L2 归一化, 或取更小的 k 做评估
输出: 词向量 W ∈ R^{M×k}, 上下文向量 C_ctx
```

**复杂度。** 设语料长度为 $N$（token 数），窗口半径为 $m$，稀疏矩阵非零元数为 $\operatorname{nnz}(C)$。第 2 步对每个位置最多扫描 $2m$ 个偏移，时间为 $\mathcal O(Nm)$（动态窗口时平均更小）；稀疏存储占用 $\mathcal O(\operatorname{nnz}(C))$，但注意不同窗口和词表下 $\operatorname{nnz}(C)$ 可能远大于 $N$ 的常数倍。第 4 步对非零元计算 PMI 为 $\mathcal O(\operatorname{nnz}(C))$。第 5 步若使用完整稠密 SVD，成本约为 $\mathcal O(MK\min(M,K))$；实际常用随机化/截断 SVD 或 Lanczos，成本约为 $\mathcal O(\operatorname{nnz}(M)k+(M+K)k^2)$（依赖谱衰减与过采样），内存为 $\mathcal O(\operatorname{nnz}(M)+Mk+Kk)$。因此大语料上真正的瓶颈通常是计数矩阵的稀疏规模、剪枝策略以及 SVD 的迭代成本，而不是 PMI 本身。

**数值与实现注意。** 只对 $C_{ij}>0$ 计算 PMI（或规定 $0\log 0=0$、跳过热零避免 $\log 0$）；最小计数剪枝会改变边缘，必须重新归一化；对称化前要明确是否对左右窗口重复计数；若用 float32 稀疏 SVD，注意零元素在截断重构中不再为零，以及负的重构值。随机化 SVD 需要先设定目标秩与过采样量，并在验证集上检查谱衰减。

<figure class="theory-figure">
<svg viewBox="0 0 720 170" role="img" aria-labelledby="pmi-pipe-title pmi-pipe-desc" xmlns="http://www.w3.org/2000/svg">
<title id="pmi-pipe-title">计数式分布语义管线</title>
<desc id="pmi-pipe-desc">从语料和滑动窗口统计词与上下文共现，得到稀疏共现矩阵；对非零项计算 PMI 并取正部得到 PPMI 矩阵；通过截断 SVD 降维得到词向量与上下文向量，最后用于相似度和下游评估。</desc>
<defs><marker id="p-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="15" y="55" width="105" height="50" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="67" y="76" text-anchor="middle">语料 + 窗口</text>
<text x="67" y="94" text-anchor="middle">距离权重</text>
<rect x="160" y="55" width="125" height="50" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="222" y="76" text-anchor="middle">稀疏共现矩阵 C</text>
<text x="222" y="94" text-anchor="middle">行/列边缘</text>
<rect x="325" y="55" width="135" height="50" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="392" y="76" text-anchor="middle">PMI / 平滑 / 截断</text>
<text x="392" y="94" text-anchor="middle">PPMI 矩阵 M</text>
<rect x="500" y="55" width="115" height="50" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="557" y="76" text-anchor="middle">截断 SVD</text>
<text x="557" y="94" text-anchor="middle">U Σ Vᵀ</text>
<rect x="640" y="55" width="65" height="50" rx="8" fill="#fdf3e8" stroke="#b7791f"/>
<text x="672" y="76" text-anchor="middle">向量</text>
<text x="672" y="94" text-anchor="middle">与评估</text>
<line x1="122" y1="80" x2="155" y2="80" stroke="#586779" stroke-width="1.8" marker-end="url(#p-arrow)"/>
<line x1="287" y1="80" x2="320" y2="80" stroke="#586779" stroke-width="1.8" marker-end="url(#p-arrow)"/>
<line x1="462" y1="80" x2="495" y2="80" stroke="#586779" stroke-width="1.8" marker-end="url(#p-arrow)"/>
<line x1="617" y1="80" x2="635" y2="80" stroke="#586779" stroke-width="1.8" marker-end="url(#p-arrow)"/>
</g>
</svg>
<figcaption>

图 1：计数式分布语义的四步管线。图中省略了阈值剪枝、上下文分布平滑、对称化和归一化等可选变体；每一步都会改变最终几何。

</figcaption>
</figure>

## 手算示例：一句语料上的共现、PMI 与低秩片段

取一个长度为 6 的句子作为词序列（为简化，把所有空格分开的词都视为独立词）：

$$
\text{apple}\quad\text{banana}\quad\text{fruit}\quad\text{apple}\quad\text{banana}\quad\text{fruit}.
$$

令窗口半径 $m=1$，使用权 $\omega(\pm1)=1$，不做对称化而是分别统计有向的（中心词，上下文词）对。位置 1 到 6 分别是 apple、banana、fruit、apple、banana、fruit。逐位置枚举：

- apple（位置 1）的上下文：banana → 计数 $(a,b)$ 加 1；
- banana（位置 2）的上下文：apple 与 fruit → $(b,a)$、$(b,f)$ 各加 1；
- fruit（位置 3）的上下文：banana 与 apple → $(f,b)$、$(f,a)$ 各加 1；
- apple（位置 4）的上下文：fruit 与 banana → $(a,f)$、$(a,b)$ 各加 1；
- banana（位置 5）的上下文：apple 与 fruit → $(b,a)$、$(b,f)$ 各加 1；
- fruit（位置 6）的上下文：banana → $(f,b)$ 加 1。

于是有向计数矩阵为

$$
C=\begin{pmatrix}
0 & 2 & 1\\
2 & 0 & 2\\
1 & 2 & 0
\end{pmatrix},
$$

行/列顺序为（apple, banana, fruit）。总计数 $N_C=10$，行和与列和都是 $(3,4,3)$。按“共现事件分布”约定，$P(w,c)=C(w,c)/10$，$P(w)$ 与 $P(c)$ 取对应的行/列边缘，例如 $P(a)=3/10$、$P(b)=4/10$、$P(f)=3/10$。对非零项计算：

$$
\begin{aligned}
\operatorname{PMI}(a,b)&=\ln\frac{2/10}{(3/10)(4/10)}
=\ln\frac{0.2}{0.12}=\ln\frac53\approx 0.5108,\\
\operatorname{PMI}(a,f)&=\ln\frac{1/10}{(3/10)(3/10)}
=\ln\frac{0.1}{0.09}=\ln\frac{10}{9}\approx 0.1054,\\
\operatorname{PMI}(b,f)&=\ln\frac{2/10}{(4/10)(3/10)}
=\ln\frac{0.2}{0.12}=\ln\frac53\approx 0.5108.
\end{aligned}
$$

由对称性，$\operatorname{PMI}(b,a)=\operatorname{PMI}(a,b)$，$\operatorname{PMI}(f,a)=\operatorname{PMI}(a,f)$，$\operatorname{PMI}(f,b)=\operatorname{PMI}(b,f)$。对角项 $C(w,w)=0$，不参与 PMI，PPMI 对角记为零。所有非零 PMI 都为正，因此 PPMI 矩阵与上式相同：

$$
M=\begin{pmatrix}
0 & 0.5108 & 0.1054\\
0.5108 & 0 & 0.5108\\
0.1054 & 0.5108 & 0
\end{pmatrix}.
$$

**约定检查。** 如果改用词在语料中的 unigram 频率 $P(w)=1/3$ 作为边缘（每个词都出现 2 次，共 6 个 token），则

$$
\operatorname{PMI}(a,b)=\ln\frac{0.2}{(1/3)(1/3)}
=\ln 1.8\approx 0.5878,
$$

而

$$
\operatorname{PMI}(a,f)=\ln\frac{0.1}{(1/3)(1/3)}
=\ln 0.9\approx -0.1054,
$$

后者在 PPMI 中会被截断为零。可见同一句语料仅仅改变边缘约定，PPMI 矩阵就会不同；这不是计算错误，而是提醒我们必须固定并报告约定。

**距离加权的小检查。** 若把窗口半径改为 $m=2$ 并取 $\omega(d)=1/|d|$，中心词 apple 在位置 1 还会看到位置 3 的 fruit（距离 2，权重 $1/2$）；位置 4 的 apple 会看到位置 3 的 fruit（距离 1，权重 1）和位置 6 的 fruit（距离 2，权重 $1/2$）。因此有向计数 $C(a,f)$ 从原来的 1 增加到

$$
C(a,f)=\frac12+1+\frac12=2.
$$

其余格也会相应变化；这个检查说明距离权重直接改变“哪些上下文算数”，从而改变 PMI 与相似度。

**一个 2×2 的 SVD 片段。** 为了单独观察降维，取一个示意性的 PPMI 片段

$$
M_2=\begin{pmatrix}1&2\\2&1\end{pmatrix}.
$$

它的特征向量为 $q_1=\frac{1}{\sqrt2}(1,1)^\top$（特征值 3）与 $q_2=\frac{1}{\sqrt2}(1,-1)^\top$（特征值 $-1$）。由于 $M_2$ 对称，奇异值为 $|\lambda_i|=(3,1)$，一组 SVD 为

$$
M_2=3u_1v_1^\top+1u_2v_2^\top,\quad
u_1=v_1=\frac{1}{\sqrt2}\binom{1}{1},\quad
u_2=\frac{1}{\sqrt2}\binom{1}{-1},\quad
v_2=\frac{1}{\sqrt2}\binom{-1}{1}.
$$

验证：$3u_1v_1^\top=\frac32\begin{pmatrix}1&1\\1&1\end{pmatrix}$，$u_2v_2^\top=\frac12\begin{pmatrix}-1&1\\1&-1\end{pmatrix}$，两者相加得到 $\begin{pmatrix}1&2\\2&1\end{pmatrix}$。秩-1 近似为

$$
M_{2,1}=3u_1v_1^\top=\frac32\begin{pmatrix}1&1\\1&1\end{pmatrix},
$$

误差矩阵是 $\begin{pmatrix}-0.5&0.5\\0.5&-0.5\end{pmatrix}$，奇异值为 1，Frobenius 误差平方为 $1=\sigma_2^2$，与 Eckart–Young 结论一致。注意秩-1 近似把原来的对角零变成了 1.5：降维不是“无损压缩”，它会填补稀疏矩阵中的空白，可能制造或抹去相似性。词向量分析中应把这种低秩平滑视为先验/归纳偏置，而不是客观事实。

## 变体、比较与统一：计数式与预测式

| 方法 | 统计对象与变换 | 目标/损失 | 输出与优点 | 主要局限 |
| --- | --- | --- | --- | --- |
| 原始计数 + 余弦 | 窗口计数 $C$ | 无显式目标，直接余弦 | 简单、可审计；保留共现强度 | 高频词/高频上下文主导；稀疏且维数高 |
| PMI | 联合/边缘比值的对数 | 无 | 刻画共现超出独立的程度；可解释 | 无界、稀有对高方差、负值难解释 |
| PPMI | $\max(\operatorname{PMI},0)$ | 无 | 非负稀疏；是强基线 | 截断损失信息；仍受频率与阈值影响 |
| PPMI+SVD | 先 PPMI 再截断 SVD | $\min\Vert M-U\Sigma V^\top\Vert _F^2$ | 稠密低维、可控制秩、与 PCA 同源 | SVD 非负性丢失；$k$、权重 $p$ 需调；显式矩阵内存 |
| Shifted PPMI+SVD | $\max(\operatorname{PMI}-\log k_{\text{neg}},0)$ 后 SVD | 同上 | 与 SGNS 的移位对应，便于公平比较 | 依赖 $k_{\text{neg}}$ 与噪声分布假设 |
| SGNS | 在线正/负对采样 | 二元 logistic 损失 | 可流式/大规模、无需显式矩阵 | 不显式校准概率；超参数与采样影响大 |
| GloVe | 全局共现 $X$ | 加权最小二乘 $\sum f(X_{ij})(\cdot)^2$ | 显式利用全局计数、训练可并行 | 仍是静态词型向量；权重设计经验化 |
| fastText | 字符 n-gram 子词 | 子词 SGNS | 缓解 OOV 与形态稀疏 | 哈希碰撞、顺序信息弱；详见单元 5 |

这个表把计数式与预测式放在同一张谱系里。Baroni 等（2014）在多种语义任务上比较上下文计数与上下文预测，结论是预测式向量整体占优；Levy 与 Goldberg（2015）则系统检查了窗口、子采样、上下文分布平滑、shifted PMI 与 SVD 加权等设计，发现把预测式方法中的“经验技巧”迁移到 PPMI+SVD 后，计数式基线可以与 SGNS 竞争，甚至在某些任务上更好。因此更准确的结论不是“计数已经过时”，而是：**方法类别、损失、加权与超参数共同决定表现**；比较时要在同一词表、同一预处理、同一评估协议下控制变量。

**为什么要区分词侧和上下文侧向量？** 在 PPMI+SVD 中 $M$ 不一定对称（有向窗口、不同上下文词表或 PMI 估计噪声会造成不对称），因此 $U_k$ 与 $V_k$ 是不同的基；取 $p=1/2$ 可以让两侧共享谱权重，是常见折中。SGNS 也分别学习输入向量与输出向量；某些实现最终把两者相加或只使用输入向量。不同选择会改变向量范数、最近邻与下游任务结果，不能混为一谈。

**为什么 PMI 取对数？** 它把“因子”关系变成加法关系：独立时比值为 1、对数为 0；共现概率比值从 $e^a$ 变到 $e^{a+b}$ 时 PMI 线性相加。这一性质使低秩分解与对数双线性模型（如 GloVe）自然衔接；同时在概率上它等于互信息的逐点贡献。代价是零计数无法取对数，且小计数的对数方差很大，需要剪枝/平滑。

## 成立条件、反例、误区与局限

1. **“分布相似就是同义。”** 反例：hot 与 cold 的上下文高度相似（temperature, water, weather），但语义相反；doctor 与 nurse 常共现或共享模板，却属于相关而非同义。分布相似更接近“上下文可替换/相关”，不能直接当作逻辑同义或蕴含；词义、反义、句法搭配和话题聚合会混合在同一个相似度里。
2. **“PMI 越大，两个词越相似。”** 反例：罕见词对偶尔共现一次会得到很大的正 PMI，但统计不可靠；高频词对的 PMI 反而被大量计数拉低。PMI 本身不是有界相似度，也不是估计误差修正后的量。最小计数剪枝、上下文分布平滑、PPMI 与基于计数的显著性检验可以缓解，但不能消除偏差；使用前必须看频率分层结果。
3. **“PPMI+SVD 和 SGNS 完全等价。”** 仅在无约束单元格优化、无限/足够大维度、特定噪声分布与无采样噪声的理想条件下，SGNS 的最优打分为 shifted PMI；实际有有限维度、SGD、负样本数、噪声 $\alpha$ 与高频词下采样。两者的损失（平方误差 vs logistic）和加权也不同；说“等价”时必须说明条件，见 [负采样单元](unit:fnd.nlp.words.negative-sampling)。
4. **“SVD 维数越高越好。”** 截断 SVD 的最优性是在固定秩下对 PPMI 的 Frobenius 近似；任务需要的可能是低秩去噪，也可能需要捕捉稀有但重要的方向。维数过高会拟合采样噪声，过低会抹去细粒度语义；还要注意奇异值谱、权重 $p$ 与是否归一化。低秩重构可能出现负值，不能直接当作概率。
5. **“换一种边缘定义不影响结论。”** 正如手算示例所示，按共现事件边缘与按 token unigram 边缘计算 PMI，会把某些正 PMI 变成负值并被 PPMI 截断；对称化、是否包含中心词自身、窗口是否跨句都会改变结果。复现实验必须报告这些约定。
6. **“词—上下文矩阵就是 LSA 的 term–document 矩阵。”** 两者轴不同：本单元是词与上下文（通常是词）的共现矩阵，LSA 是词项与文档矩阵，后续用截断 SVD 做主题降维。LSA/pLSA/LDA 的推导与评估归 [文本分类与主题模型](unit:fnd.nlp.textclass.topic-models)；把两者混写会掩盖窗口统计和文档级统计的差异。
7. **“共现统计是客观语义。”** 语料选择、领域、时间、说话人分布与社会偏见都会进入共现矩阵；高频功能词还会主导窗口。分布语义反映的是语料中的使用模式，不是与语料无关的语义真值。对性别/种族等刻板共现的偏向，需要在数据与评估层面单独审计。
8. **“计数式方法已经过时，只需神经网络预测。”** Levy 与 Goldberg 的工作说明经过恰当加权的计数式基线可以很强；而且现代检索/聚类中仍常用词频、PMI、共现与稀疏嵌入。预测式方法的优势在于可扩展性与端到端学习上下文/子词，而不是“计数在数学上错误”。

## 前沿与开放问题

分布语义的核心公式已经稳定，但“窗口、统计量与上下文如何结合”仍是活跃问题。以下工作均来自核验来源，并标明证据性质：

- **上下文嵌入中的窗口与池化。** 2024 年预印本 [Günther et al. 2024](source:late-chunking-2024) 提出 Late Chunking：先用长上下文嵌入模型编码整篇文本，再对分块做池化，以保留跨块上下文信息。它并非 PMI 论文，但直接触及本单元的核心主题：窗口/上下文边界与池化方式会改变表示的语义内容。对于检索型表示，“先切分再编码”与“先编码再池化”哪个更好、如何与词频统计结合，仍有待系统比较。
- **可解释特征与多义叠加。** 2024 年 Anthropic 的工程博客 [Templeton et al. 2024](source:monosemanticity-2024) 报告用稀疏字典学习从 Claude 3 Sonnet 的激活中提取可解释特征，讨论了叠加（superposition）与多义方向问题。需要注意：这是工程博客而非同行评议论文，且研究对象是 Transformer 激活而非静态词向量，方法学也存在争议；但它提醒我们，分布语义中的“一个维度/一个向量对应一个概念”假设在神经网络表示中同样不是自明的。相关理论见 [机器学习中的表示](topic:fnd.ml.representation)。
- **语料级分布统计与低资源/多语言。** PMI 类统计在跨领域和小语料中方差大；如何在低资源语言中稳定估计共现、如何处理分词带来的稀疏（见 [子词单元](unit:fnd.nlp.words.subword)）以及如何避免频率偏见，仍是开放问题。

开放问题可归纳为：稀有事件的稳健 PMI 估计；计数式与预测式在不同损失/加权下的精确理论关系；静态与上下文表示的适用边界；以及评估中“相似度分数”与真实语义能力之间的差距。阅读时请把成熟结论（SVD 最优性、PMI 与互信息关系）、经验规律（窗口大小、平滑指数 $\alpha$、维数选择）与预印本/博客中的新主张分开。

## 自测与面试追问

1. **概念题**：分布假设为什么不能保证同义词？请给出一个反例，并说明窗口大小如何改变相似性的类型。  
   *答案要点*：hot/cold 共享大量上下文但为反义；doctor/nurse 相关但非同义。小窗口偏向句法/搭配，大窗口偏向话题；相似性取决于上下文定义，不等于逻辑语义。
2. **计算题**：在正文的手算句子中，若改用 token unigram 边缘 $P(w)=1/3$，$\operatorname{PMI}(a,f)$ 是多少？为什么会与正文结果不同？  
   *答案要点*：$\ln(0.1/(1/9))=\ln 0.9\approx-0.1054$；正文用共现行/列和，$P(a)=P(f)=0.3$，分母为 0.09，而 unigram 边缘分母为 1/9；PMI 对边缘约定敏感，PPMI 会把负值截为零。
3. **推导题**：证明 $I(W;C)=\sum_{w,c}P(w,c)\operatorname{PMI}(w,c)$，并解释为什么 PMI 对稀有对不稳定。  
   *答案要点*：把 $\operatorname{PMI}$ 的问题代入期望；有限样本下小计数使 $\widehat P(w,c)$ 相对误差大，$\log$ 放大误差，且负 PMI 截断与频率偏差仍存在。
4. **对比题**：Level 1：为什么 PPMI+SVD 可以说在理想条件下对应 SGNS？Level 2：实际训练中哪些因素破坏严格对应？  
   *答案要点*：无约束最优打分为 $\operatorname{PMI}-\log k_{\text{neg}}$（unigram 噪声时），都做低秩分解；有限维度、共享参数、SGD、负样本数、$P(w)^\alpha$ 噪声、高频词下采样、损失不同（平方误差 vs logistic）都会造成偏差。
5. **设计题**：给定一个 10 亿 token 的领域语料，只有单机 64 GB 内存，如何构建词—上下文矩阵并选择 PMI/SVD 参数？请说明剪枝、窗口、平滑与降维的取舍。  
   *答案要点*：流式两遍计数或分块稀疏矩阵，设 min_count 剪枝并重新计算边缘；根据任务选择小/大窗口与距离权重；用 $P(c)^\alpha$（如 $\alpha=0.75$）平滑上下文；用随机化/截断 SVD 只保留所需奇异值并在验证集调 $k$；监控稀疏规模、谱衰减与下游指标，避免把内存问题误当算法问题；同时注意 word–context 与 term–document 矩阵的统计单位不同，文档主题任务应使用 LSA/主题模型（[文本分类与主题模型](unit:fnd.nlp.textclass.topic-models)）。

## 参考资料与覆盖检查

- Baroni, Dinu & Kruszewski, *Don't count, predict! A systematic comparison of context-counting vs. context-predicting semantic vectors*（ACL 2014）——计数式与预测式词向量的系统对比（[baroni-2014](source:baroni-2014)）。
- Levy & Goldberg, *Improving Distributional Similarity with Lessons Learned from Word Embeddings*（TACL 2015）——PPMI/SVD 与 SGNS 的统一视角、上下文平滑与 shifted PMI（[levy-goldberg-2015](source:levy-goldberg-2015)）。
- Mikolov et al., *Efficient Estimation of Word Representations in Vector Space*（arXiv 2013）——CBOW/Skip-gram 词向量与原始实验设置（[mikolov-2013-word2vec](source:mikolov-2013-word2vec)）。
- Pennington, Socher & Manning, *GloVe: Global Vectors for Word Representation*（EMNLP 2014）——全局共现比值的加权最小二乘目标（[glove-2014](source:glove-2014)）。
- Manning & Schütze, *Foundations of Statistical Natural Language Processing*（MIT Press 1999）——共现、PMI 与统计 NLP 基础（[manning-schutze-1999](source:manning-schutze-1999)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① 上下文窗口、共现计数与距离加权——见“严格定义”与手算示例中的 $C(a,f)$ 检查；② PMI、PPMI 与高频词偏差——见“推导 2”与“成立条件、反例、误区与局限”第 2、5 条；③ word–context 共现矩阵的 PPMI+SVD 与 SGNS 的 shifted PMI 统一——见“推导 3–4”、2×2 SVD 示例与比较表；④ 计数式与预测式的系统对比与统一——见比较表与 Baroni/Levy–Goldberg 讨论；⑤ term–document LSA 归 [文本分类与主题模型](unit:fnd.nlp.textclass.topic-models)——已在“唯一归属”与误区第 6 条明确划界。与 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 的边界是：本单元只给 SGNS 的矩阵统一结论，不推导 CBOW/Skip-gram 与层次 softmax；与 [负采样单元](unit:fnd.nlp.words.negative-sampling) 的边界是：本单元不展开 NEG 梯度、NCE 对比与高频词下采样公式。复核日期 2026-12-23。
