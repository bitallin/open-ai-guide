---
uid: fnd.nlp.textclass.topic-models
kind: unit
title: LSA、pLSA 与 LDA 主题模型
description: 从截断 SVD 的 LSA 到概率图模型 pLSA 与带 Dirichlet 先验的 LDA，完整推导 EM、坍缩吉布斯与变分更新，讨论主题数、困惑度、可解释性、短文本与神经主题模型边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

词项-文档矩阵 $X$ 的行是词项、列是文档，绝大多数元素为零。如果直接把它当作文档表示，两个问题同时出现：维度高且稀疏（词表数万到百万），以及同义/共现词项无法共享统计强度（“汽车”和“轿车”都是词列，但矩阵本身不知道它们常出现在相似文档中）。主题模型的核心想法是：**假设存在少量潜在主题**，每个主题是词表上的一个分布，每篇文档是若干主题的混合；于是文档可以用低维的主题比例表示，词项可以通过主题共现共享信息，主题本身也可以作为可解释的语义概括。

这条研究线有三种代表性模型。**潜在语义分析（LSA）** 直接对加权词项-文档矩阵做截断奇异值分解，用低维几何空间近似共现结构（[Deerwester et al., 1990](source:deerwester-1990-lsa)）；**概率潜在语义索引（pLSA）** 把文档与词项的共现解释为潜在主题混合的概率模型，并用 EM 做极大似然估计（[Hofmann, 1999](source:hofmann-1999-plsa)）；**潜在 Dirichlet 分配（LDA）** 在 pLSA 基础上为文档的主题分布引入 Dirichlet 先验，形成层次贝叶斯生成模型，用变分推断或坍缩吉布斯采样估计（[Blei et al., 2003](source:blei-2003-lda)）。虽然主题模型在预训练语言模型兴起后不再是表征学习的主流，但它在可解释文档摘要、探索性文本分析、短文本分类特征、推荐与社会科学文本研究中仍有位置；同时，它也是理解“词袋、混合模型、生成过程、变分推断与吉布斯采样”的极好教材。

本单元结束时，你应能：

- 写出 LSA 的矩阵分解目标与截断 SVD 的最优性条件，解释词项与文档的低维嵌入及其几何局限；
- 写出 pLSA 的概率图模型、参数化与 EM 更新公式，说明其过拟合与对新文档泛化的困难；
- 写出 LDA 的生成过程、联合分布与两种推断路线（坍缩吉布斯采样与平均场变分），推导吉布斯条件分布；
- 区分困惑度、主题一致性、下游任务与人工可解释性，说明主题数 $K$ 为何不能靠单一指标自动确定；
- 在小型矩阵上复算 LSA 截断、pLSA 一步 EM 与 LDA 单 token 条件概率；
- 识别“主题等于真实语义类别”“困惑度越低越好”“pLSA 与 LDA 只是推断方式不同”等误区，并说明短文本与神经主题模型的边界。

先修建议：[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中的 SVD、Eckart–Young 定理与低秩近似；[概率论与统计推断](topic:fnd.math.probability) 中的条件概率、贝叶斯公式、多项分布与极大似然；[信息论与熵](topic:fnd.math.information) 中的 KL 散度与交叉熵（用于困惑度）；以及 [贝叶斯推断、概率图模型与证据](topic:fnd.ml.bayes) 中关于共轭先验、EM、变分与 MCMC 的一般概念（可先看 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations) 中的变量消去与 EM 部分）。本单元不要求先修词向量或语言模型，但理解“词项-文档矩阵”的稀疏性可先回到 [文本特征单元](unit:fnd.nlp.textclass.features)。

**唯一归属边界。** 本单元主责是 term–document 矩阵上的 LSA、pLSA、LDA 及其评估/推断。以下内容不在本单元展开：word–context 共现矩阵的 PPMI、SVD 与 SGNS 统一视角归 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 与 [词表示与分布语义](topic:fnd.nlp.words)（两者都用到 SVD，但矩阵对象不同：本单元是词项×文档，那边是词×上下文）；TF-IDF 权重与 BM25 检索归 [TF-IDF 与 BM25](unit:fnd.nlp.textclass.tfidf-bm25)；倒排索引、TREC 检索评估与 RAG 系统归 [信息检索基础](topic:app.rag.ir)；分类器与特征选择归 [特征单元](unit:fnd.nlp.textclass.features) 与 [经典分类器](unit:fnd.nlp.textclass.nb-linear)；变分推断、EM、MCMC 与共轭先验的通用理论归 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。本单元只在主题模型需要时重述关键更新公式，不重复先修证明。

## 先修与直觉：从几何语义空间到概率主题

**LSA 的几何直觉。** 把每个词项看作“它在各文档中的出现模式”向量，每篇文档看作“它在各词项上的权重”向量。若两篇文档共享很多词项，它们的向量方向接近；若两个词项常出现在同一批文档中，它们的向量也接近。SVD 把矩阵分解为“词项空间的正交方向 × 奇异值 × 文档空间的正交方向”，截断前 $k$ 个奇异方向相当于把词项和文档投影到一个 $k$ 维“潜在语义空间”：在这个空间里，“汽车”与“轿车”即使从未在同一文档中出现，只要它们与“发动机”“轮胎”等词的共现模式相似，投影后也会靠近。LSA 的美在于用线性代数统一降维与相似度；缺点是没有概率生成解释、潜在维度可正可负、截断后的坐标没有天然的“主题概率”含义，且 $k$ 的选择与词项加权方式高度影响结果。

**pLSA 的概率直觉。** 把“主题”理解为一种**潜在类别**：一个词项与文档的共现可以看成先按某个主题 $z$ 的概率抽取主题，再由该主题分别生成文档和词项。于是看到“文档中出现‘轮胎’”可以解释为它背后有“汽车”主题。与 LSA 不同，pLSA 的主题是概率分布，文档和词项都是可观测变量，主题是隐藏变量；EM 通过“给定当前参数猜测每个共现单元由哪个主题生成”再“用猜测的期望计数更新主题-词项和主题-文档分布”交替优化。pLSA 的问题也来自参数化：每篇训练文档都有自己的一组主题混合参数 $P(d\mid z)$ 或 $P(z\mid d)$，文档越多参数越多；它没有给文档主题分布一个先验，容易过拟合，而且新文档的主题分布不能由生成模型直接采样推断，只能用“折叠”EM 近似。

**LDA 的贝叶斯直觉。** LDA 把文档的主题分布 $\theta_d$ 和每个主题的词项分布 $\beta_k$ 都看作从 Dirichlet 先验中抽出的随机变量：每篇文档先从 $\mathrm{Dirichlet}(\alpha)$ 抽一个主题比例向量，再对文档中的每个词位置先按 $\theta_d$ 抽主题，再按该主题的词项分布抽词。这样做的两个直接效果是：第一，Dirichlet 先验对每个文档的主题分布做平滑与稀疏化，短文档不会因为几个词就得到极端主题比例；第二，主题-词项分布共享先验，跨文档共享统计强度。代价是后验推断变难：文档主题与词项耦合，边际似然不可解析，因此需要变分近似或 MCMC 采样；而且“主题”依然只是统计共现的潜在成分，不是人类定义的语义类别。

下图对比三种模型的结构：LSA 是矩阵分解，pLSA 是“文档-主题-词项”的扁平混合，LDA 在此基础上加入 Dirichlet 先验与文档/主题层面的层级。

<figure class="theory-figure">
<svg viewBox="0 0 780 270" role="img" aria-labelledby="tm-compare-title tm-compare-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tm-compare-title">LSA、pLSA 与 LDA 的结构对比</title>
<desc id="tm-compare-desc">左栏 LSA：词项-文档矩阵 X 被分解为 U、Σ、V 转置的乘积并截断到 k 维。中栏 pLSA：文档 d 与潜在主题 z 以及词项 w 构成条件概率 P(z)P(d|z)P(w|z) 的混合。右栏 LDA：先验 α 生成每篇文档的主题分布 θ，主题分布 θ 生成每个词的主题 z，先验 η 生成主题-词项分布 β，z 与 β 共同生成词 w，形成文档与主题的层级生成过程。</desc>
<defs>
<marker id="tm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="18" width="238" height="232" rx="10" fill="#fbfcfd" stroke="#d5dee6"/>
<text x="133" y="40" text-anchor="middle" font-size="13" fill="#057465">LSA：截断 SVD</text>
<rect x="42" y="62" width="64" height="36" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="74" y="85" text-anchor="middle">X (V×D)</text>
<text x="126" y="85" text-anchor="middle">≈</text>
<rect x="140" y="62" width="44" height="36" rx="6" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="162" y="85" text-anchor="middle">U_k</text>
<rect x="188" y="62" width="36" height="36" rx="6" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="206" y="85" text-anchor="middle">Σ_k</text>
<text x="224" y="85" text-anchor="middle">Vᵀ</text>
<text x="133" y="128" text-anchor="middle">词项嵌入: U_k Σ_k</text>
<text x="133" y="148" text-anchor="middle">文档嵌入: V_k Σ_k</text>
<text x="133" y="172" text-anchor="middle">目标: 最小化 Frobenius 误差</text>
<text x="133" y="196" text-anchor="middle">无概率模型；坐标可正可负</text>
<text x="133" y="220" text-anchor="middle">k 维潜在语义空间</text>
<rect x="270" y="18" width="238" height="232" rx="10" fill="#fbfcfd" stroke="#d5dee6"/>
<text x="389" y="40" text-anchor="middle" font-size="13" fill="#7b5ea7">pLSA：潜在类别混合</text>
<circle cx="330" cy="100" r="26" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="330" y="105" text-anchor="middle">d</text>
<circle cx="389" cy="100" r="26" fill="#fdf3e8" stroke="#b7791f"/>
<text x="389" y="105" text-anchor="middle">z</text>
<circle cx="448" cy="100" r="26" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="448" y="105" text-anchor="middle">w</text>
<line x1="356" y1="100" x2="360" y2="100" stroke="#586779" stroke-width="1.8" marker-end="url(#tm-arrow)"/>
<line x1="415" y1="100" x2="419" y2="100" stroke="#586779" stroke-width="1.8" marker-end="url(#tm-arrow)"/>
<text x="389" y="152" text-anchor="middle">P(d,w) = Σ_z P(z)P(d|z)P(w|z)</text>
<text x="389" y="180" text-anchor="middle">参数共享主题-词项分布</text>
<text x="389" y="202" text-anchor="middle">EM 极大似然；无文档先验</text>
<text x="389" y="224" text-anchor="middle">每篇训练文档有专属参数</text>
<rect x="526" y="18" width="240" height="232" rx="10" fill="#fbfcfd" stroke="#d5dee6"/>
<text x="646" y="40" text-anchor="middle" font-size="13" fill="#b7791f">LDA：层次贝叶斯</text>
<circle cx="574" cy="72" r="20" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="574" y="77" text-anchor="middle">α</text>
<circle cx="646" cy="72" r="26" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="646" y="77" text-anchor="middle">θ_d</text>
<circle cx="574" cy="140" r="20" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="574" y="145" text-anchor="middle">η</text>
<circle cx="646" cy="140" r="26" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="646" y="145" text-anchor="middle">β_k</text>
<circle cx="646" cy="202" r="22" fill="#fdf3e8" stroke="#b7791f"/>
<text x="646" y="207" text-anchor="middle">z</text>
<circle cx="716" cy="202" r="22" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="716" y="207" text-anchor="middle">w</text>
<line x1="594" y1="72" x2="616" y2="72" stroke="#586779" stroke-width="1.6" marker-end="url(#tm-arrow)"/>
<line x1="594" y1="140" x2="616" y2="140" stroke="#586779" stroke-width="1.6" marker-end="url(#tm-arrow)"/>
<line x1="646" y1="98" x2="646" y2="116" stroke="#586779" stroke-width="1.6" marker-end="url(#tm-arrow)"/>
<line x1="646" y1="166" x2="646" y2="176" stroke="#586779" stroke-width="1.6" marker-end="url(#tm-arrow)"/>
<line x1="668" y1="202" x2="692" y2="202" stroke="#586779" stroke-width="1.6" marker-end="url(#tm-arrow)"/>
<text x="646" y="232" text-anchor="middle">θ_d ~ Dir(α), β_k ~ Dir(η)</text>
<text x="574" y="242" text-anchor="middle" font-size="11" fill="#586779">每个词位置独立抽 z，再由 β 生成 w</text>
</g>
</svg>
<figcaption>

图 1：三种主题模型的结构对比。LSA 用线性代数把词项-文档矩阵压缩到低维空间；pLSA 以潜在主题的混合解释共现；LDA 在 pLSA 的“文档—主题—词项”链条上加入 Dirichlet 先验，使文档主题分布与主题词项分布共享统计强度，并能对未见过文档做后验推断。

</figcaption>
</figure>

## 严格定义、符号与假设

设语料包含 $D$ 篇文档、词表大小为 $V$、总 token 数为 $M=\sum_d N_d$。把文档 $d$ 表示为词项计数向量 $n_d=(n(d,1),\dots,n(d,V))$，或把整个语料表示成词项-文档计数矩阵 $X\in\mathbb{R}^{V\times D}$，其中 $X_{w,d}=n(d,w)$；也可用文档-词项矩阵 $X\in\mathbb{R}^{D\times V}$ 的行作为文档。下文同时使用 $n(d,w)$ 与矩阵 $X$，并明确转置约定。词项-文档矩阵的**加权形式** $\tilde X_{w,d}=a(n(d,w))$（如对数词频、TF-IDF、log-entropy 权重）常用于 LSA 预处理；pLSA 与 LDA 的概率推导使用原始计数。

**定义（LSA 与截断 SVD）。** 给定加权矩阵 $\tilde X\in\mathbb{R}^{V\times D}$，其奇异值分解为 $\tilde X=U\Sigma V^\top$，其中 $U\in\mathbb{R}^{V\times r}$、$V\in\mathbb{R}^{D\times r}$ 列正交，$\Sigma=\operatorname{diag}(\sigma_1,\dots,\sigma_r)$，$\sigma_1\ge\dots\ge\sigma_r>0$，$r=\operatorname{rank}(\tilde X)$。截断到 $k<r$ 个奇异方向：
$$
\tilde X_k=U_k\Sigma_k V_k^\top=\sum_{i=1}^k\sigma_i u_i v_i^\top,
$$
其中 $U_k,V_k$ 是前 $k$ 列，$\Sigma_k$ 是前 $k$ 个奇异值。词项 $w$ 的潜在向量可取 $(U_k\Sigma_k)_{w,:}$（或 $U_k$ 的第 $w$ 行），文档 $d$ 的潜在向量取 $(V_k\Sigma_k)_{d,:}$（或 $V_k$ 的第 $d$ 行）；在潜在空间中使用余弦或欧氏距离比较词项/文档相似性。由 Eckart–Young 定理，$\tilde X_k$ 是 Frobenius 范数与谱范数下最优的秩 $k$ 近似（[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)），因此 LSA 的目标可写为 $\min_{\operatorname{rank}(B)\le k}\|\tilde X-B\|_F^2$，最小值为 $\sum_{i>k}\sigma_i^2$。**[符号与旋转不确定性]** 奇异值唯一，但奇异向量在重根或等奇异值时可通过正交旋转混合；单个奇异向量的符号也可翻转，所以潜在维度没有固有顺序外的唯一语义标签。

**定义（pLSA 概率模型）。** 设 $Z\in\{1,\dots,K\}$ 为潜在主题，$D$ 与 $W$ 为文档和词项随机变量（取值分别为 $1,\dots,D$ 与 $1,\dots,V$）。pLSA 的对称参数化把观测到的词项-文档共现概率分解为
$$
P(d,w)=\sum_{z=1}^K P(z)\,P(d\mid z)\,P(w\mid z),
$$
其中 $\sum_zP(z)=1$、$\sum_dP(d\mid z)=1$、$\sum_wP(w\mid z)=1$。另一种常见的不对称参数化写作 $P(d,w)=P(d)\sum_z P(z\mid d)P(w\mid z)$，它把 $P(z\mid d)$ 作为文档的主题混合；两种参数化在给定 $K$ 下对训练数据的拟合能力相近，但参数数量与解释不同。训练语料上的共现计数 $n(d,w)$ 视为多项/独立泊松观测，pLSA 最大化对数似然
$$
\mathcal{L}(\Theta)=\sum_{d=1}^D\sum_{w=1}^V n(d,w)\log P(d,w)
=\sum_{d,w}n(d,w)\log\sum_{z=1}^K P(z)P(d\mid z)P(w\mid z).
$$
模型参数包括 $P(z)$（$K-1$ 个自由参数）、$P(d\mid z)$（$D(K-1)$ 个）与 $P(w\mid z)$（$V(K-1)$ 个）；可见参数数随文档数 $D$ 线性增长。pLSA 不是关于“新文档”的完整生成模型：$P(d\mid z)$ 为训练文档各存一份，预测新文档时通常固定 $P(w\mid z)$ 并优化其主题混合（fold-in），而不是从模型中直接采样新文档。

**定义（LDA 生成过程）。** 给定主题数 $K$、对称 Dirichlet 参数 $\alpha>0$（或向量 $\boldsymbol\alpha\in\mathbb{R}_{>0}^K$）与 $\eta>0$（或 $\boldsymbol\eta\in\mathbb{R}_{>0}^V$），LDA 对每篇文档 $d$ 与每个词位置 $n=1,\dots,N_d$ 生成：
1. 文档主题分布 $\theta_d\sim\mathrm{Dirichlet}(\boldsymbol\alpha)$；
2. 对每个词位置 $n$：主题 $z_{d,n}\sim\mathrm{Categorical}(\theta_d)$，词项 $w_{d,n}\sim\mathrm{Categorical}(\beta_{z_{d,n}})$。
主题-词项分布 $\beta_k\in\Delta^{V-1}$ 有两种常见处理：原始 Blei 等（2003）把 $\beta=(\beta_{k,w})$ 当作待估计的参数（对 $\theta_d$ 加 Dirichlet 先验，用变分 EM 估计 $\beta$）；后续的完全贝叶斯写法再置 $\beta_k\sim\mathrm{Dirichlet}(\boldsymbol\eta)$，并在坍缩吉布斯采样中把 $\theta_d$ 与 $\beta_k$ 都积分掉。两种写法的联合分布不同，实现时需明确。完全贝叶斯版本的联合分布为
$$
p(\theta,z,w,\beta\mid\alpha,\eta)
=\prod_{d=1}^D p(\theta_d\mid\alpha)
\left[\prod_{n=1}^{N_d}\theta_{d,z_{d,n}}\,\beta_{z_{d,n},w_{d,n}}\right]
\prod_{k=1}^K p(\beta_k\mid\eta),
$$
其中 $p(\theta_d\mid\alpha)\propto\prod_k\theta_{d,k}^{\alpha_k-1}$，$p(\beta_k\mid\eta)\propto\prod_v\beta_{k,v}^{\eta_v-1}$。边际似然 $p(w\mid\alpha,\eta)=\int\sum_z p(\theta,z,w,\beta\mid\alpha,\eta)\,d\theta\,d\beta$ 不可解析。注意 $\theta_d$ 与 $\beta$ 的 Dirichlet 参数控制稀疏程度：较小的 $\alpha$ 使文档倾向于只用少数主题，较小的 $\eta$ 使主题只覆盖少数词项；参数是**先验强度**，不是主题数或词表大小的替代。

**共同假设与边界。** 三种模型都在词项-文档共现（或词袋）层面工作：文档被视为无序词项集合/计数，忽略词序、句法、否定与长距离依赖；LSA 额外做低秩线性近似，pLSA/LDA 额外假设给定主题后词项独立（多项生成）、文档之间可交换（在给定参数下独立），以及固定的 $K$ 与词表。主题模型假设“潜在主题是词项共现的混合成分”，**不保证**这些成分与人类语义类别一一对应；也不保证不同随机种子或不同 $K$ 下主题可稳定匹配（标签切换与旋转）。训练用 MLE/EM/MCMC/变分都是近似或局部方法，目标函数非凸（pLSA 与 LDA 的似然/ELBO 均可能有多个局部最优）。

## 推导：LSA、pLSA 的 EM 与 LDA 的推断

### 1. LSA：为什么截断 SVD 是低秩最优

设 $\tilde X=U\Sigma V^\top$，先把右奇异向量补全为 $\mathbb R^D$ 的标准正交基 $v_1,\dots,v_D$（$r<D$ 时补零奇异值对应向量；$k\le r$）。对任意秩不超过 $k$ 的矩阵 $B$，取子空间 $S=\operatorname{span}\{v_1,\dots,v_{k+1}\}$，其维数为 $k+1>\operatorname{rank}(B)$，故存在非零 $x\in S$ 使 $Bx=0$。写 $x=\sum_{i=1}^{k+1}c_iv_i$，则
$$
\|\tilde X-B\|_F\ge\|\tilde X-B\|_2\ge\frac{\|(\tilde X-B)x\|_2}{\|x\|_2}
=\frac{\|\tilde Xx\|_2}{\|x\|_2}\ge\sigma_{k+1}
$$
（最后一步因 $x$ 只含前 $k+1$ 个方向且 $\sigma_i\ge\sigma_{k+1}$）。而 $\tilde X-\tilde X_k=\sum_{i>k}\sigma_i u_i v_i^\top$ 的谱范数正好是 $\sigma_{k+1}$，所以谱范数误差最优为 $\sigma_{k+1}$；对 Frobenius 范数，展开 $\|\tilde X-B\|_F^2=\|\tilde X\|_F^2+\|B\|_F^2-2\langle\tilde X,B\rangle$ 并用 von Neumann 迹不等式 $\langle\tilde X,B\rangle\le\sum_{i=1}^k\sigma_i\tilde\sigma_i$（$\tilde\sigma_i$ 为 $B$ 的奇异值）可得 $\|\tilde X-\tilde X_k\|_F^2=\sum_{i>k}\sigma_i^2$ 且最优。该证明的关键前提是 $\tilde X$ 的完整 SVD 存在、$k\le r$、范数定义一致；在数值上，若 $\sigma_{k+1}$ 与 $\sigma_k$ 接近或谱衰减慢，截断会丢失显著方向，且不同 $k$ 下向量符号/子空间可能不稳定。LSA 的低秩近似是在 Frobenius（平方误差）目标下的最优，不等于在分类、检索或可解释性目标下最优；加权矩阵 $\tilde X$ 的选择（原始计数、对数、TF-IDF、log-entropy）与 $k$ 同样影响结果。Deerwester 等（1990）提出 LSA 时即用截断 SVD 在词项-文档矩阵上构造低维索引空间，用于检索与词项相似性分析（[Deerwester et al., 1990](source:deerwester-1990-lsa)）。

### 2. pLSA 的 EM 推导

把每个观测计数单元 $(d,w)$ 的 $n(d,w)$ 个词项视为潜在主题分配的“未观测数据”。为简化写法，先对一个单位计数（或把 $n(d,w)$ 看成重复观测）定义后验责任
$$
\gamma_{z}^{d,w}=\frac{P(z)P(d\mid z)P(w\mid z)}{\sum_{z'=1}^K P(z')P(d\mid z')P(w\mid z')}.
$$
对完整数据（把每个词项的出现赋一个主题）的对数似然取期望，可得到观测对数似然的下界（Jensen 不等式）：
$$
\mathcal{L}(\Theta)
=\sum_{d,w}n(d,w)\log\sum_z P(z)P(d\mid z)P(w\mid z)
\ge
\sum_{d,w}n(d,w)\sum_z\gamma_z^{d,w}
\log\frac{P(z)P(d\mid z)P(w\mid z)}{\gamma_z^{d,w}}.
$$
E 步用当前参数计算 $\gamma_z^{d,w}$；M 步最大化上述下界（等价于在责任固定的情况下最大化完整数据期望对数似然），对每个归一化约束拉格朗日乘子求导得到闭式更新：
$$
P(z)=\frac{\sum_{d,w}n(d,w)\gamma_z^{d,w}}{\sum_{d,w}n(d,w)},\qquad
P(d\mid z)=\frac{\sum_w n(d,w)\gamma_z^{d,w}}{\sum_{d',w'}n(d',w')\gamma_z^{d',w'}},\qquad
P(w\mid z)=\frac{\sum_d n(d,w)\gamma_z^{d,w}}{\sum_{d',w'}n(d',w')\gamma_z^{d',w'}}.
$$
每一步 E 步/M 步都使观测对数似然单调不减（EM 的基本性质），收敛到局部最优或驻点。由于目标非凸，初始化会影响结果；并且参数化中 $D\times K$ 个 $P(d\mid z)$ 对每篇文档单独记忆，$K$ 越大越容易拟合训练共现，但留出预测与主题稳定性会变差。pLSA 也可以用“先固定 $P(w\mid z)$、对文档 $d$ 重复 EM 估计其主题混合”的折叠方法处理新文档，但这不改变它不是完整文档级生成模型的事实；Hofmann（1999）把 pLSA/PLSI 作为潜在语义索引的概率版本提出（[Hofmann, 1999](source:hofmann-1999-plsa)）。

### 3. LDA 的坍缩吉布斯条件

完全贝叶斯 LDA 中，给定主题分配 $z$ 与观测词项 $w$，利用 Dirichlet 与多项分布的共轭性，可以把 $\theta_d$ 与 $\beta_k$ 积分掉，得到联合边际概率（省略与 $z$ 无关的归一化常数 $p(w\mid\alpha,\eta)$）
$$
p(w,z\mid\alpha,\eta)
=\prod_{d=1}^D\frac{\Gamma(\sum_k\alpha_k)}{\Gamma(N_d+\sum_k\alpha_k)}
\prod_{k=1}^K\frac{\Gamma(n_{d,k}+\alpha_k)}{\Gamma(\alpha_k)}
\cdot
\prod_{k=1}^K\frac{\Gamma(\sum_v\eta_v)}{\Gamma(n_k+\sum_v\eta_v)}
\prod_{v=1}^V\frac{\Gamma(n_{k,v}+\eta_v)}{\Gamma(\eta_v)},
$$
其中 $n_{d,k}$ 是文档 $d$ 中分配给主题 $k$ 的词数，$n_{k,v}$ 是主题 $k$ 中词项 $v$ 的计数，$n_k=\sum_v n_{k,v}$；这里假设 $\alpha,\eta$ 可向量化，$\Gamma$ 为伽马函数。推导依据是 Dirichlet 归一化常数与多项系数在积分后给出的 $\Gamma$ 比值（Dirichlet-multinomial 边缘分布）；$\theta_d$ 与 $\beta_k$ 分别独立积分，因此因子按文档与主题分解。要得到单个 token $i$（位于文档 $d$、取词 $w$）的条件分布，考虑把它从计数中移除（记 $n_{d,k}^{(-i)},n_{k,v}^{(-i)},n_k^{(-i)}$），比较 $z_i=k$ 与 $z_i=k'$ 的边际概率比。利用 $\Gamma(x+1)=x\Gamma(x)$，只有与文档 $d$ 和主题 $k$ 相关的项变化，得到
$$
p(z_i=k\mid z_{-i},w)
\propto
\frac{n_{d,k}^{(-i)}+\alpha_k}{\sum_{k'}\alpha_{k'}+N_d-1}
\cdot
\frac{n_{k,w}^{(-i)}+\eta_w}{n_k^{(-i)}+\sum_v\eta_v}.
$$
第一个因子是“文档 $d$ 对主题 $k$ 的偏好”（由该文档其他 token 的主题分配和 $\alpha$ 决定），第二个因子是“主题 $k$ 产生词 $w$ 的偏好”（由其他 token 中主题 $k$ 的词的计数与 $\eta$ 决定）；第一个因子的分母对所有 $k$ 相同，因此实际采样时可只计算未归一化权重 $(n_{d,k}^{(-i)}+\alpha_k)(n_{k,w}^{(-i)}+\eta_w)/(n_k^{(-i)}+\sum_v\eta_v)$ 并归一化。坍缩吉布斯按 token 扫描，每次移除当前 token 的计数、按上述条件采样新主题、再加回计数；其平稳分布是 $p(z\mid w,\alpha,\eta)$，但样本间相关，需要 burn-in、稀疏化与多次链检查收敛。有限 $K$ 下可另加非参数扩展（如允许主题数增长的模型）或在 $K$ 上做模型比较，本单元不展开。

### 4. LDA 的变分推断（与原始变分 EM 的区别）

平均场变分把后验近似分解为
$$
q(\theta,z,\beta)=\prod_{d=1}^D q(\theta_d\mid\gamma_d)\prod_{d=1}^D\prod_{n=1}^{N_d}q(z_{d,n}\mid\phi_{d,n})\prod_{k=1}^K q(\beta_k\mid\lambda_k),
$$
其中 $q(\theta_d)=\mathrm{Dir}(\gamma_d)$、$q(z_{d,n})$ 是离散分布（参数 $\phi_{d,n}\in\Delta^{K-1}$）、$q(\beta_k)=\mathrm{Dir}(\lambda_k)$。最大化证据下界（ELBO）
$$
\mathcal{L}_{\text{ELBO}}=E_q[\log p(\theta,z,w,\beta\mid\alpha,\eta)]-E_q[\log q(\theta,z,\beta)]
$$
对每个变分参数做坐标上升，得到（利用 $E_q[\log\theta_{d,k}]=\psi(\gamma_{d,k})-\psi(\sum_l\gamma_{d,l})$，$\psi$ 为 digamma 函数）：
$$
\phi_{d,n,k}\propto\exp\left(
\psi(\gamma_{d,k})+\psi(\lambda_{k,w_{d,n}})-\psi\!\left(\sum_v\lambda_{k,v}\right)
\right),
$$
$$
\gamma_{d,k}=\alpha_k+\sum_{n=1}^{N_d}\phi_{d,n,k},
\qquad
\lambda_{k,v}=\eta_v+\sum_{d=1}^D\sum_{n=1}^{N_d}\phi_{d,n,k}\,\mathbf{1}[w_{d,n}=v].
$$
迭代更新 $\phi\to\gamma\to\lambda$（或按坐标顺序）直到 ELBO 收敛，再用参数估计 $\hat\theta_{d,k}=\gamma_{d,k}/\sum_l\gamma_{d,l}$、$\hat\beta_{k,v}=\lambda_{k,v}/\sum_u\lambda_{k,u}$。原始 Blei 等（2003）的变分 EM 把 $\beta$ 视为固定参数，只有 $\theta$ 与 $z$ 的变分分布；E 步更新 $\phi,\gamma$，M 步在期望计数上最大化 $\beta$，具体为 $\hat\beta_{k,v}\propto\sum_{d,n}\phi_{d,n,k}\,\mathbf{1}[w_{d,n}=v]$（乘以指数族的归一化因子，等价于在没有 $\eta$ 先验的情况下取期望词频比例），交替进行（[Blei et al., 2003](source:blei-2003-lda)）。完全贝叶斯的坐标上升版本把 $\beta$ 也积分/变分化，二者在 ELBO 形式与超参数处理上不同，但都是对不可解后验的近似；ELBO 是边际似然的下界，ELBO 增大不保证每个参数更接近“真实主题”，也不保证主题可解释性提升。

### 5. 困惑度、主题一致性与主题数选择

给定留出文档集合 $\mathcal{D}_{\text{held}}$，模型在文档 $d$ 上的平均每 token 负对数似然为
$$
\mathrm{PPL}=\exp\left(
-\frac{\sum_{d\in\mathcal{D}_{\text{held}}}\sum_{w} n_d(w)\log p(w\mid d)}
{\sum_{d\in\mathcal{D}_{\text{held}}}N_d}
\right),
$$
其中 $p(w\mid d)$ 是模型（点估计或后验预测）给词项的预测概率；例如用变分参数近似的点估计 $\hat\theta_d,\hat\beta$ 可得到 $\sum_k\hat\theta_{d,k}\hat\beta_{k,w}$。对 LDA，严格后验预测需要对 $\theta_d$ 积分，常用变分下界或采样近似；因此不同实现报告的“LDA 困惑度”可能口径不同。困惑度越低表示对留出词项的预测越好，但它**不是**主题可解释性的充分统计量：$K$ 增大时模型容量上升，留出困惑度可能下降（或先降后升，取决于正则/先验/数据），而主题会变碎、重复或混入噪声；预处理、词表、停用词、$\alpha,\eta$ 与采样/变分设置也会改变绝对数值。因此不能只看 PPL 选 $K$。

**主题一致性（coherence）。** 一致性指标用词项共现统计衡量一个主题 top-$n$ 词是否在语料中“说得通”。例如归一化点互信息
$$
\mathrm{NPMI}(u,v)=\frac{\mathrm{PMI}(u,v)}{-\log P(u,v)},\qquad
\mathrm{PMI}(u,v)=\log\frac{P(u,v)}{P(u)P(v)}
$$
（分母为 0 或概率平滑时需约定），主题一致性可取 top 词对 $\mathrm{NPMI}$ 的平均。一致性是自动的代理指标，不等同于人类可解释性，也不保证与下游任务收益一致；不同一致性口径（用外部语料还是内部语料、滑窗大小、平滑）差异很大。实践中应同时报告：留出预测（PPL 或留出 log-likelihood）、一致性、主题稳定性（不同随机种子/不同折下主题匹配度，如对齐后比较词分布）、下游任务（如用主题特征或主题分布做检索/分类）、以及小规模人工审阅。$K$ 选择可用验证集/肘部/多个 $K$ 的对照，但最终常是“下游目标 + 可解释性 + 稳定性”的联合判断（Blei 等 2003 用困惑度与检索/可视化讨论模型；后续研究强调 PPL 与人类判断并不总一致，本单元把这一点作为经验规律而非定理）。

## 算法流程与复杂度

下面的伪代码合并展示 LSA、pLSA 与坍缩吉布斯 LDA 的核心循环；实际库会有更多数值稳定、并行与稀疏优化细节。

```text
输入: 词项-文档计数矩阵 X (V×D), 主题数 K, 超参数 α, η, 迭代数 T
输出: LSA: U_k, Σ_k, V_k; pLSA: P(z), P(d|z), P(w|z); LDA: θ, β, z

LSA:
  可选加权: Xw ← log(1+X) 或 TF-IDF/log-entropy
  对 Xw 做截断 SVD: U_k, Σ_k, V_k ← SVD(Xw, k)
  返回词项嵌入 U_k Σ_k 与文档嵌入 V_k Σ_k

pLSA (EM):
  随机初始化 P(z), P(d|z), P(w|z) 并归一化
  repeat T 次:
    for all (d,w) with n(d,w)>0:
      γ[z,d,w] ← P(z)P(d|z)P(w|z) / Σ_z' P(z')P(d|z')P(w|z')
    更新 P(z), P(d|z), P(w|z) 为 γ 加权计数的归一化
  返回参数与各 (d,w) 的责任

LDA (坍缩吉布斯):
  对每个文档的每个 token 随机初始化 z
  统计 n_{d,k}, n_{k,v}, n_k (排除当前 token 时减一)
  repeat T 次:
    for 每个 token i=(d,w):
      n_{d,z_i} -= 1; n_{z_i,w} -= 1; n_{z_i} -= 1
      for k=1..K:
        p[k] ∝ (n_{d,k}+α_k) * (n_{k,w}+η_w) / (n_k+Σ_v η_v)
      归一化 p, 从 p 采样 z_i
      n_{d,z_i} += 1; n_{z_i,w} += 1; n_{z_i} += 1
  估计 θ_{d,k} ← (n_{d,k}+α_k)/(N_d+Σ_k' α_k')
       β_{k,v} ← (n_{k,v}+η_v)/(n_k+Σ_v' η_v')
  返回 θ, β 与（稀疏化后的）z 样本
```

**复杂度与存储。** 设 $M$ 为总 token 数，$\mathrm{nnz}$ 为词项-文档矩阵非零元数（通常 $\mathrm{nnz}\le M$）。LSA 若用完整稠密 SVD 需要 $O(\min(V,D)^2\max(V,D))$ 时间与 $O(VD)$ 显存；实际文本矩阵稀疏，常用稀疏迭代方法（Lanczos/Arnoldi）或随机化 SVD，迭代代价约 $O(\mathrm{nnz}\cdot k)$ 每轮加 $O((V+D)k^2)$ 的小矩阵分解，内存 $O(\mathrm{nnz}+(V+D)k)$，适合大词表只求前 $k$ 个方向（参见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 的随机化 SVD 流程）。pLSA 一轮 E+M 需要遍历每个非零单元并计算 $K$ 个责任，时间 $O(K\cdot\mathrm{nnz})$，空间 $O(K(V+D))$ 存储参数，外加 $O(K\cdot\mathrm{nnz})$ 若缓存全部责任（可流式不缓存）；$T$ 轮后总时间 $O(TK\cdot\mathrm{nnz})$，文档数 $D$ 大时 $P(d\mid z)$ 的内存 $O(KD)$ 显著。坍缩吉布斯每轮对每个 token 计算并归一化 $K$ 个权重，时间 $O(TKM)$，内存 $O(M+K(V+D))$；采样本身是 O(1)（可先做累积和或用别名表/二分查找），但 $K$ 大时每 token 的 $O(K)$ 成本高，可并行化文档或主题但需注意依赖与偏差。平均场变分每轮对每个 token 计算 $K$ 个 $\phi$ 并用 digamma 更新 $\gamma,\lambda$，时间 $O(KM+KV)$，内存 $O(KM)$（$\phi$ 可流式更新）或 $O(K(V+D))$（只存 $\gamma,\lambda$ 并每轮重算 $\phi$）；随机变分可按文档小批量更新以扩展到大数据，但会引入随机噪声与调度超参数（通用变分推导见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)）。所有方法在 $K$ 较大或语料较大时需要监控收敛、数值下溢（log 域计算）、局部最优与随机种子稳定性。

## 手算示例：LSA 截断、pLSA 一步 EM 与 LDA 吉布斯更新

### 1. LSA：一个 4×3 词项-文档矩阵的截断 SVD

考虑三篇文档与四个词项（cat, dog, fish, bird），用原始计数构造词项×文档矩阵（行是词项，列是文档 $d_1,d_2,d_3$）：
$$
X=\begin{pmatrix}
2&1&0\\
1&2&0\\
0&0&2\\
0&0&1
\end{pmatrix}.
$$
直觉上 $d_1,d_2$ 都关于 cat/dog，$d_3$ 关于 fish/bird。计算 $X^\top X$（文档Gram矩阵）：
$$
X^\top X=
\begin{pmatrix}
5&4&0\\
4&5&0\\
0&0&5
\end{pmatrix}.
$$
其特征值为 $9,5,1$（前两个块：左上 $2\times2$ 矩阵特征值 $5\pm4=9,1$；第三维为 5），故奇异值为
$$
\sigma_1=3,\qquad \sigma_2=\sqrt5\approx2.2361,\qquad \sigma_3=1.
$$
对应的一组右奇异向量（列向量）与左奇异向量（由 $u_i=Xv_i/\sigma_i$ 得到）为
$$
v_1=\frac{1}{\sqrt2}(1,1,0)^\top,\quad
v_2=(0,0,1)^\top,\quad
v_3=\frac{1}{\sqrt2}(1,-1,0)^\top,
$$
$$
u_1=\frac{1}{\sqrt2}(1,1,0,0)^\top,\quad
u_2=\frac{1}{\sqrt5}(0,0,2,1)^\top,\quad
u_3=\frac{1}{\sqrt2}(1,-1,0,0)^\top.
$$
（符号整体翻转仍是合法 SVD；这里选使分量主要为正的表示。）检查正交归一与 $U\Sigma V^\top=X$：$u_1$ 对应 cat/dog 的共同主题（奇异值 3 最大），$u_2$ 对应 fish/bird 主题（$\sigma_2=\sqrt5$），$u_3$ 捕捉 d1 与 d2 之间“cat 偏多还是 dog 偏多”的对比（$\sigma_3=1$）。

取 $k=2$ 截断：
$$
X_2=3u_1v_1^\top+\sqrt5\,u_2v_2^\top
=
\begin{pmatrix}
1.5&1.5&0\\
1.5&1.5&0\\
0&0&2\\
0&0&1
\end{pmatrix}.
$$
误差
$$
X-X_2=
\begin{pmatrix}
0.5&-0.5&0\\
-0.5&0.5&0\\
0&0&0\\
0&0&0
\end{pmatrix},
$$
其 Frobenius 范数平方为 $0.25+0.25+0.25+0.25=1=\sigma_3^2$，谱范数也是 $1=\sigma_3$，与 Eckart–Young 一致；保留能量 $(9+5)/(9+5+1)=14/15\approx93.3\%$。在 $k=2$ 的潜在空间中，词项嵌入 $U_2\Sigma_2$ 的第 $w$ 行为
$$
\text{cat}\to(3/\sqrt2,0),\quad
\text{dog}\to(3/\sqrt2,0),\quad
\text{fish}\to(0,2),\quad
\text{bird}\to(0,1),
$$
文档嵌入 $V_2\Sigma_2$ 的行为 $d_1\to(3/\sqrt2,0)$、$d_2\to(3/\sqrt2,0)$、$d_3\to(0,\sqrt5)$。这展示了 LSA 的典型行为与局限：$k=2$ 把 cat 与 dog 投影到同一方向、$d_1,d_2$ 也合并，丢掉的第三方向正是区分它们的对比；如果检索/分类需要保留“cat vs dog”的差异，应增大 $k$ 或改进特征加权。$X$ 的能量 $\|X\|_F^2=15$ 也等于奇异值平方和 $9+5+1$，这是 SVD 的 Parseval 性质。

### 2. pLSA：两文档两词项的一步 EM

取 $D=2,V=2,K=2$ 的计数矩阵
$$
n=\begin{pmatrix}2&1\\1&2\end{pmatrix}
\quad(\text{行 }d_1,d_2;\ \text{列 }w_1,w_2),
$$
总计数 $6$。初始化（对称但非均匀，便于观察更新）：
$$
P(z_1)=P(z_2)=\tfrac12,\qquad
P(d_1\mid z_1)=\tfrac45,\ P(d_2\mid z_1)=\tfrac15,\qquad
P(d_1\mid z_2)=\tfrac15,\ P(d_2\mid z_2)=\tfrac45,
$$
$$
P(w_1\mid z_1)=\tfrac45,\ P(w_2\mid z_1)=\tfrac15,\qquad
P(w_1\mid z_2)=\tfrac15,\ P(w_2\mid z_2)=\tfrac45.
$$
初始联合概率 $P(d,w)$：例如 $(d_1,w_1)$ 为 $P(z_1)\frac45\frac45+P(z_2)\frac15\frac15=\frac12\cdot\frac{16}{25}+\frac12\cdot\frac1{25}=\frac{17}{50}=0.34$；同理 $(d_1,w_2)=(d_2,w_1)=0.16$，$(d_2,w_2)=0.34$。它们加起来为 1，正好是归一化的联合模型。

**E 步。** 责任 $\gamma_z^{d,w}=P(z)P(d\mid z)P(w\mid z)/P(d,w)$：
- $(d_1,w_1)$：$z_1$ 为 $\frac{0.5\cdot0.8\cdot0.8}{0.34}=\frac{16}{17}\approx0.9412$，$z_2$ 为 $\frac1{17}\approx0.0588$；
- $(d_1,w_2)$：$z_1,z_2$ 各为 $1/2$；
- $(d_2,w_1)$：各为 $1/2$；
- $(d_2,w_2)$：$z_1$ 为 $1/17$，$z_2$ 为 $16/17$。

**期望计数与 M 步。** 期望计数 $E[n(d,w,z)]=n(d,w)\gamma_z^{d,w}$（表格中省略公共分数，数值化）：

| $(d,w)$ | $n(d,w)$ | $\gamma_{z_1}$ | $\gamma_{z_2}$ | 期望 $z_1$ 计数 | 期望 $z_2$ 计数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| $(d_1,w_1)$ | 2 | $16/17$ | $1/17$ | $32/17\approx1.8824$ | $2/17\approx0.1176$ |
| $(d_1,w_2)$ | 1 | $1/2$ | $1/2$ | $0.5$ | $0.5$ |
| $(d_2,w_1)$ | 1 | $1/2$ | $1/2$ | $0.5$ | $0.5$ |
| $(d_2,w_2)$ | 2 | $1/17$ | $16/17$ | $2/17\approx0.1176$ | $32/17\approx1.8824$ |

主题 $z_1$ 的期望总计数为 $32/17+1/2+1/2+2/17=34/17+1=3$；$z_2$ 也是 3。因此 $P(z_1)=P(z_2)=3/6=1/2$（不变）。对 $z_1$ 更新文档分布：
$$
P(d_1\mid z_1)=\frac{32/17+1/2}{3}=\frac{81/34}{3}=\frac{27}{34}\approx0.7941,
\qquad
P(d_2\mid z_1)=\frac{1/2+2/17}{3}=\frac{7}{34}\approx0.2059;
$$
词项分布类似：$P(w_1\mid z_1)=27/34$，$P(w_2\mid z_1)=7/34$。对 $z_2$ 由对称性得 $P(d_1\mid z_2)=P(w_1\mid z_2)=7/34$，$P(d_2\mid z_2)=P(w_2\mid z_2)=27/34$。更新后的联合概率例如
$$
P(d_1,w_1)=\tfrac12\left(\tfrac{27}{34}\right)^2+\tfrac12\left(\tfrac{7}{34}\right)^2
=\frac{729+49}{2\cdot1156}=\frac{389}{1156}\approx0.3365,
$$
其余为 $P(d_1,w_2)=P(d_2,w_1)=189/1156\approx0.1635$，$P(d_2,w_2)=389/1156$。对数似然（自然对数）从初始
$$
4\ln0.34+2\ln0.16\approx-7.98040
$$
变为
$$
4\ln\frac{389}{1156}+2\ln\frac{189}{1156}\approx-7.97851,
$$
增加约 $0.0019$，验证了 EM 的单调提升（本例只走了一步，增量为正但很小；继续迭代会收敛到近似对称的两主题解）。这也说明 pLSA 的局部对称性：初始若完全对称，EM 不会打破对称；非对称初始化让两个主题分化，但最终可能收敛到互为镜像的解，主题编号没有内在含义。

### 3. LDA：单个 token 的坍缩吉布斯条件概率

设词表 $V=3$、主题数 $K=2$、对称先验 $\alpha=0.5$、$\eta=0.1$。考虑文档 $d_1$ 中当前 token 的词项为 $w=\text{cat}$，在**排除该 token 自身**后的当前状态为：文档 $d_1$ 中各主题计数 $(n_{d_1,1},n_{d_1,2})=(2,0)$；主题-词项计数中 $n_{1,\text{cat}}=3$、$n_{2,\text{cat}}=1$；主题总词数 $n_1=10$、$n_2=10$；$\sum_v\eta_v=V\eta=3\times0.1=0.3$。由条件分布
$$
p(z_i=k\mid z_{-i},w)\propto
\frac{(n_{d,k}^{(-i)}+\alpha)(n_{k,w}^{(-i)}+\eta_w)}
{n_k^{(-i)}+V\eta},
$$
（文档分母 $\sum_{k'}\alpha_{k'}+N_d-1=2\cdot0.5+N_d-1$ 对所有 $k$ 相同，略去）。计算两个主题的未归一化权重：
- 主题 1：$\dfrac{(2+0.5)(3+0.1)}{10+0.3}=\dfrac{2.5\times3.1}{10.3}=\dfrac{7.75}{10.3}\approx0.75243$；
- 主题 2：$\dfrac{(0+0.5)(1+0.1)}{10+0.3}=\dfrac{0.5\times1.1}{10.3}=\dfrac{0.55}{10.3}\approx0.05340$。

归一化得
$$
p(z_i=1)\approx\frac{0.75243}{0.75243+0.05340}\approx0.9337,\qquad
p(z_i=2)\approx0.0663.
$$
解释：文档 $d_1$ 已经有两个 token 分配给主题 1（$n_{d_1,1}=2$ 且 $\alpha=0.5$），主题 1 在语料中又已较多地生成过 “cat”（3 次），所以该 token 更可能属于主题 1；如果把它从计数中移除后重新采样，两个主题的计数会相应更新，后续 token 的条件概率也会变化。实际吉布斯采样中会对全部 token 重复此过程，丢弃 burn-in 后保存样本；注意若 $n_k$ 较大、$\eta$ 很小时，分母 $n_k+V\eta$ 会强烈影响主题的相对概率，而 $\alpha$ 控制文档对主题的粘性。

## 变体、比较与权衡

下表从建模对象、目标函数、推断、参数与泛化比较 LSA、pLSA 与 LDA，并列出常见变体的位置：

| 维度 | LSA | pLSA | LDA |
| --- | --- | --- | --- |
| 数学对象 | 加权词项-文档矩阵的截断 SVD | 文档-词项-主题的混合概率模型 | 带 Dirichlet 先验的层次混合模型 |
| 目标函数 | $\Vert \tilde X-\tilde X_k\Vert _F^2$（或加权范数）最小 | 训练共现对数似然最大化 | 后验/边际似然（变分下界或 MCMC 采样） |
| 主题是什么 | 低维正交语义方向 | 潜在类别分布 | 潜在主题-词项分布（随机变量或参数） |
| 参数数量 | 截断向量 $k(V+D)$ | $K(1+D+V)$ 级别，随 $D$ 增长 | 固定先验下 $K\times V$ 主题分布与每文档 $\theta_d$（后验收缩） |
| 文档主题表示 | 文档在奇异空间的坐标 | $P(z\mid d)$（训练文档专属） | $\theta_d$ 的后验（可对未见文档推断） |
| 新文档处理 | 投影到 $V_k$ | 需用折叠 EM 固定 $P(w\mid z)$ 近似 | 通过 Gibbs/变分或折叠推断 $\theta_d$ |
| 概率解释 | 无；可产生负坐标 | 有，但无文档先验、过拟合风险 | 有层次贝叶斯生成解释，先验收缩 |
| 推断/优化 | SVD（确定性） | EM（局部最优） | 坍缩 Gibbs / 变分 EM / 随机变分 |
| 主题数 $K$ | 秩 $k$ 由谱/任务选择 | $K$ 提高训练似然，易过拟合 | $K$ 需指定；可用 PPL/一致性/下游/稳定性评估 |
| 优势 | 快速、全局最优低秩近似、几何清晰 | 概率模型直观、比 LSA 更易解释“主题-词项” | 泛化到新文档、先验控制稀疏、统计共享 |
| 主要局限 | 线性、无概率、旋转/符号不定、负值 | 参数随文档增长、无文档先验、对新文档不便 | 推断近似与局部最优、词袋假设、短文本不稳、需定 $K$ |

**评估与变体对照。** 主题模型评估不止困惑度，常用维度如下表：

| 评估维度 | 定义/做法 | 优点 | 陷阱 |
| --- | --- | --- | --- |
| 留出困惑度 / 负对数似然 | 在留出文档上计算平均每 token 负对数似然并取指数 | 客观、可比较同词表同预处理模型 | 不保证与可解释性/下游一致；$K$ 增大与口径差异影响大；LDA 需要近似预测 |
| 主题一致性 | 用 top 词的 PMI/NPMI 等共现统计衡量 | 自动、无需人工大规模评审 | 代理指标依赖语料/窗口/平滑；可能偏好常见词或模板 |
| 主题稳定性 | 不同随机种子/折叠下匹配主题词分布的重叠或相似度 | 检查结果是否稳健 | 依赖匹配算法；稳定不等于有意义 |
| 下游任务 | 用 $\theta$ 或主题-词项特征做分类/检索/聚类 | 直接对应应用 | 下游收益可能来自其他特征；需与词袋/嵌入基线比较 |
| 人工可解释性 | 人工判断主题词是否连贯、是否对应领域概念 | 最贴近实际使用 | 成本高、主观、评审者偏差；需多人一致性 |

**变体。** LSA 的常见变体包括不同加权（TF-IDF、log-entropy）与 $k$ 选择、以及把 SVD 用于词项相似度/检索；pLSA 的不对称参数化与折叠 EM；LDA 的对称/非对称先验、稀疏主题模型、动态主题模型（主题随时间演化）、层次主题模型（主题树）、以及神经主题模型（用变分自编码器/嵌入参数化主题，见前沿）。原始 LDA 的变分 EM 与坍缩吉布斯在实现上数值/速度不同但目标相近；实践中需固定预处理、随机种子与评估协议再比较模型，而不是把不同论文/不同库的 PPL 直接横向比较。

## 成立条件、反例、误区与局限

1. **“LDA 找到的主题就是真实的语义类别。”** 主题只是模型对共现统计的混合分解；同一语料在不同 $K$、不同随机种子、不同预处理下会得到不同的主题切分，且主题可以混合多个语义（例如“体育”和“财经”在转会费/赞助报道中重叠）、把同一主题拆成多个相似主题或把高频模板词单独成题。主题之间可交换标签（label switching），LSA 还存在旋转/符号不定。若需要领域本体或可审计的标签，主题模型只能作为探索性工具，必须配合人工审阅与外部评估。
2. **“困惑度越低，主题模型越好。”** 留出困惑度衡量预测词项的能力；更大的 $K$、更多自由参数、不同平滑/词表/停用词都会改变 PPL，而更低的 PPL 可能来自把语料拆成大量细碎主题或记住高频模板，反而不利于可解释性与下游泛化。Blei 等（2003）用困惑度讨论模型对留出文档的预测，但后续经验研究反复指出 PPL 与人类可解释性并非单调一致；本单元把“PPL 不能单独决定 $K$”作为重要实践结论。正确做法是联合报告 PPL、一致性、稳定性、下游任务与人工审阅，并固定预处理与评估口径。
3. **“pLSA 和 LDA 只是推断方法不同，本质是同一个模型。”** 不同。pLSA 是对训练共现的混合模型，$P(d\mid z)$ 为每篇训练文档单独存储，没有文档主题先验；参数数随 $D$ 增长，容易过拟合，新文档只能近似折叠。LDA 给文档主题分布 $\theta_d$ 加 Dirichlet 先验（原始版对 $\beta$ 作为参数估计，完全贝叶斯版再对 $\beta$ 加 Dirichlet），形成可对新文档做后验推断的层次生成模型；“Dirichlet 先验”不是装饰，它改变稀疏性、平滑、可推断性与泛化。把两者视为等价会误导对短文本、新文档与过拟合的分析。
4. **“LDA 能建模词序、短语和否定。”** LDA 是词袋模型：在文档内词项可交换（exchangeable），给定 $\theta_d$ 后每个词位置独立抽主题与词项；它不知道 “not good” 与 “good not” 的区别，也不建模句法、指代与长距离依赖。若需要短语/词序，可把 $n$-gram 或词性作为“词项”输入（但维度和稀疏性上升），或使用能编码序列的神经主题模型/上下文模型，但这些扩展需要重新定义假设与评估，不能宣称标准 LDA 具备这些能力。
5. **“短文本（推文、标题、评论）直接套 LDA 就行。”** 短文档只有少量 token，文档主题计数 $n_{d,k}$ 很小，后验 $\theta_d$ 会被先验 $\alpha$ 强烈拉向均匀或稀疏先验，主题区分度低；同时词项共现稀疏导致主题-词项分布估计不稳。常见补救包括：把同一作者/对话/时间窗的多条短文本合并为伪文档、引入元数据先验、用词嵌入或神经主题模型共享表示、或使用对短文本设计的模型（如按词共现/对话结构建模）。但这些方法也引入新的假设与评估难度；不能把长文档语料上得到的 $K$、$\alpha$、$\eta$ 直接沿用。
6. **“增加 $K$ 总能得到更细、更有用的主题。”** $K$ 太小时主题混合多个概念、可解释性差；$K$ 太大时主题重复、碎片化、训练/推断成本上升，且不同运行的稳定性下降。$K$ 没有“真实值”可恢复（除非数据确实由该混合模型生成且满足可识别条件），应视作模型选择超参数，通过验证似然、一致性、稳定性、下游与人工评估折中选择；在探索性分析中报告多个 $K$ 的对照比只报一个“最佳”更诚实。
7. **“LSA/SVD 的潜在维度有唯一语义含义，负值说明反义。”** SVD 的奇异值唯一但奇异向量在重根/旋转下不唯一，符号可整体翻转；潜在维度是正交线性组合，可能混合多个概念，分量可正可负，不能把负坐标解释为“反义”。LSA 对加权方式高度敏感，且截断秩 $k$ 需要任务驱动选择；把 LSA 的低维坐标直接当概率或类别解释会出错。
8. **“神经主题模型一定全面优于 LDA。”** 神经主题模型可用变分自编码器/嵌入做摊销推断与上下文编码，在大规模文本与短文本上可能提升预测/表示质量，但可解释性、主题稳定性、后验校准与评估口径仍是开放问题；它们通常用连续嵌入替代显式 Dirichlet-multinomial 结构，主题解释与超参数选择未必更容易。把“深度化”等同于“更好”缺乏依据，仍应与 LDA 在相同数据、词表、预处理与下游协议下比较。本单元绑定的来源中没有专门评估神经主题模型的 2024 后论文，因此这里只说明方向与风险，不引用未经核验的具体结果。

**假设被破坏时的行为。** 若文档不含主题混合（单一标签/模板化）、或词项严重依赖词序/句法，主题模型的词袋假设会导致主题混入句法/模板噪声；若语料跨时间/来源存在主题漂移，静态 $K$ 个主题会把不同时期的主题混并或分裂；若词表含大量停用词/模板词且未清洗，主题可能退化为“功能词主题”；若 $\alpha,\eta$ 设得过大，主题与文档分布过度平滑、区分度低；若设得过小，Gibbs/变分容易陷入局部最优、出现空主题或极端分布。所有这些都需要在预处理、模型选择与诊断中显式处理。

## 前沿与开放问题

主题模型本身是一个成熟但不再处于预训练主线的方向。为避免编造来源，下面只使用本主题绑定的、可核验的 2024 年后来源，并明确它们与主题模型的关系；它们**并非**专门研究 LSA/LDA 的论文，因此只能作为周边证据与开放问题的入口。

- **经典方法与现代编码器/少样本 LLM 的文本分类对比。** 2026 年 KONVENS 2026 同行评议接收的 OOM@GermEval 共享任务论文（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)）在德语攻击性语言检测中比较经典特征机器学习、现代编码器 ModernGBERT 与少样本 LLM，并尝试多数投票集成。它不直接评估主题模型，但说明经典“词项特征 + 线性/概率模型”在现代文本任务中仍作为低成本、可解释基线存在；同时提醒我们，主题模型若作为文档表示进入下游分类，也必须在相同数据划分、指标与调参预算下与词袋/嵌入/编码器比较，而不能只凭“可解释”宣称价值。开放问题包括：在什么数据规模与任务上，主题分布作为特征比稀疏词袋或稠密编码更好？主题模型的可解释性是否真的转化为业务或科学洞见，如何量化？
- **经典加权与概率解释的回潮。** 2026 年预印本 [Silajev, 2026](source:tfidf-bm25-kl-2026) 主张常用 TF-IDF 与带 $+1$ IDF 修正的 BM25 可以写成两个概率模型间的精确 KL 散度。它不是主题模型论文，但主题模型（尤其是 LSA 的加权输入与 pLSA/LDA 的多项似然）同样依赖“词项权重如何对应概率分布”的问题：如果经典词项权重有了信息论/概率解释，是否会启发新的主题-词项先验、加权似然或可解释的主题度量？该文仅 5 页、尚未广泛复现，能否推广到主题模型、字段加权与下游任务仍是开放问题；不能把它当作已确立的普适结论。
- **神经主题模型、上下文与评估。** 2024 年后，主题模型研究更多转向与神经表示结合：用变分自编码器/摊销推断学习连续主题表示、用上下文编码器生成文档表示、用 LLM 辅助主题命名/摘要与探索性分析，以及改进主题一致性/可解释性评估。本单元绑定的来源中没有这些工作的专门论文，因此这里只把它们列为方向而不引用具体结果；需要进一步阅读时，应寻找原始论文并区分预印本/同行评议、核对数据与评估口径。开放问题包括：连续嵌入主题与离散 Dirichlet-multinomial 主题如何取舍？主题模型的标签可识别性、稳定性与不确定性如何量化？LLM 生成的主题标签是否可验证、会不会替代统计主题推断？短文本、多语言、跨领域与动态主题（主题随时间演化）下的评估协议如何统一？2026 年更新的教材草案 [Jurafsky & Martin](source:slp3) 仍把 LSA/主题模型作为文本表示与检索的历史与概念基础，说明“词袋 + 低维主题”的视角在神经时代仍有教学与方法论价值。

## 自测与面试追问

1. **概念/推导题**：写出 LSA 的截断 SVD 目标，说明为什么它在 Frobenius 范数下是最优秩 $k$ 近似，并列出至少两个 LSA 潜在维度不能直接解释为概率或语义类别的原因。  
   *答案要点*：$\min_{\operatorname{rank}(B)\le k}\|\tilde X-B\|_F^2$ 的最优解是 $\tilde X_k=\sum_{i=1}^k\sigma_iu_iv_i^\top$，最小误差 $\sum_{i>k}\sigma_i^2$（由 Eckart–Young 定理，用右奇异子空间零空间论证）。原因：无概率生成模型；奇异向量在重根/旋转下不唯一、符号可翻转；坐标可正可负；加权矩阵与 $k$ 改变结果；低秩线性近似不等于语义/因果。
2. **对比题**：pLSA 与 LDA 的参数化差异是什么？为什么 pLSA 容易过拟合、对新文档处理不便，而 LDA 能缓解？  
   *答案要点*：pLSA 的 $P(d,w)=\sum_zP(z)P(d\mid z)P(w\mid z)$（或不对称版），$P(d\mid z)$ 为每篇训练文档单独参数，参数随 $D$ 增长，无文档主题先验；$K$ 增大易拟合训练共现，新文档需固定 $P(w\mid z)$ 做折叠 EM 近似。LDA 令 $\theta_d\sim\mathrm{Dir}(\alpha)$，再生成 z 与 w（完全贝叶斯还对 $\beta_k$ 加 Dirichlet），通过先验共享统计强度、控制稀疏，并定义了对新文档 $\theta_d$ 的后验推断（Gibbs/变分/折叠），因此泛化更自然。
3. **推导题**：从 Dirichlet-multinomial 共轭性推导坍缩吉布斯中单个 token 的条件分布，并说明两个分子因子各代表什么。  
   *答案要点*：积分掉 $\theta_d$ 与 $\beta_k$ 后，$p(z\mid w)$ 由按文档与主题分解的 Gamma 比值构成；移除 token $i$ 后比较 $z_i=k$ 相对其他主题的比值，利用 $\Gamma(x+1)=x\Gamma(x)$ 得 $p(z_i=k\mid\cdot)\propto(n_{d,k}^{(-i)}+\alpha_k)(n_{k,w}^{(-i)}+\eta_w)/(n_k^{(-i)}+\sum_v\eta_v)$（文档分母对所有 $k$ 相同可略）。第一因子是文档 $d$ 对主题 $k$ 的偏好（文档内其他 token 的主题计数 + $\alpha$），第二因子是主题 $k$ 生成词 $w$ 的偏好（其他 token 中主题 $k$ 的该词计数 + $\eta$，并对主题总词数归一化）；它体现了“文档主题分布”与“主题词项分布”的共同作用。
4. **应用题**：你有一批短文本（每条 5–15 个词）想做主题探索，发现 LDA 的困惑度随 $K$ 增大一直下降但主题看起来很碎、重复很多。你会怎样诊断与改进？  
   *答案要点*：先检查预处理（停用词、模板词、词形、最小 DF）、固定词表与评估口径；PPL 随 $K$ 下降不等于可解释性更好，需看一致性、主题稳定性（多随机种子匹配）、人工审阅与下游任务；可比较多个 $K$ 与 $\alpha,\eta$；短文本信息少，可尝试把同一作者/对话/时间窗合并为伪文档、使用元数据先验、考虑嵌入/神经主题模型或直接使用聚类/嵌入表示；同时报告不确定性、空主题与收敛诊断，避免只凭一个 PPL 数字选 $K$。
5. **诊断/开放题**：为什么“用 SVD 做 LSA 再拿前 $k$ 个主题词”不能当成“自动得到 $k$ 个真实类别”？如果你要用 LLM 辅助解释主题，如何避免自证偏差？  
   *答案要点*：LSA 主题轴是正交线性组合，可能混合/旋转，符号/尺度不唯一，$k$ 是选择的低秩维度；主题词按载荷排序只是启发式，不能保证互斥语义类别。用 LLM 解释时，应把主题词/文档样本作为输入在盲评下命名，与独立人工标注/外部指标对照，报告多个随机种子与不同 $K$ 的稳定性，避免只挑“看起来合理”的主题；还要区分描述性命名与可验证的下游用途，防止 LLM 的生成流畅性掩盖主题质量差。

## 参考资料与覆盖检查

- Scott Deerwester, Susan T. Dumais, George W. Furnas, Thomas K. Landauer & Richard Harshman, *Indexing by latent semantic analysis* (JASIS, 1990)：LSA 与截断 SVD 的原始工作（[deerwester-1990-lsa](source:deerwester-1990-lsa)）。
- Thomas Hofmann, *Probabilistic Latent Semantic Indexing* (SIGIR, 1999)：pLSA/PLSI 的概率模型与 EM（[hofmann-1999-plsa](source:hofmann-1999-plsa)）。
- David M. Blei, Andrew Y. Ng & Michael I. Jordan, *Latent Dirichlet Allocation* (JMLR, 2003)：LDA 生成过程、变分推断与困惑度评估（[blei-2003-lda](source:blei-2003-lda)）。
- Daniel Jurafsky & James H. Martin, *Speech and Language Processing* (3rd ed. draft, 2026)：文本表示、文本分类与检索的教材背景（[slp3](source:slp3)）。
- Ivan Silajev, *TF-IDF and BM25 Are Exact KL Divergences* (arXiv 预印本, 2026) 与 Henri Fröhlich et al., *OOM@GermEval Shared Task 2026*（KONVENS 2026 同行评议接收）：周边的前沿背景，前者给出经典加权的 KL 解释，后者比较经典机器学习与现代模型；两者均不专门评估主题模型，引用时需注意边界（[tfidf-bm25-kl-2026](source:tfidf-bm25-kl-2026)、[nlp-textclass-llm-2026](source:nlp-textclass-llm-2026)）。

**覆盖检查。** 本单元对应知识要点：① 潜在语义分析（LSA）与截断 SVD——见“严格定义”“推导 1”、手算第 1 节与变体比较；② pLSA 的概率图模型与 EM——见“严格定义”“推导 2”、手算第 2 节；③ LDA 的 Dirichlet 主题先验与 Gibbs/变分推断——见“严格定义”“推导 3–4”、手算第 3 节与图示；④ 主题数选择、困惑度与可解释性——见“推导 5”与评估对照表；⑤ 词袋假设、短文本与神经主题模型——见误区 4–8、前沿与开放问题。与相邻单元的边界：word–context 共现矩阵的 PPMI/SVD 归 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi)；TF-IDF/BM25 与检索打分归 [TF-IDF 与 BM25](unit:fnd.nlp.textclass.tfidf-bm25)；特征构造归 [文本特征单元](unit:fnd.nlp.textclass.features)；分类器与校准归 [经典分类器](unit:fnd.nlp.textclass.nb-linear)；EM、变分、MCMC 与共轭先验的一般理论归 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)；检索系统与 RAG 评估归 [信息检索基础](topic:app.rag.ir)。版本复核日期：2026-12-23。
