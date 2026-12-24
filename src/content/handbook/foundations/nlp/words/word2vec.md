---
uid: fnd.nlp.words.word2vec
kind: unit
title: Skip-gram、CBOW 与层次 Softmax
description: 系统推导 CBOW 与 Skip-gram 的目标和梯度、层次 softmax 的树路径分解与复杂度，并分析窗口、维度、语料与类比评估的经验边界。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

单元 1 的计数式方法需要显式构造词—上下文矩阵。当词表达到百万级时，即使稀疏存储，矩阵的非零元数量和截断 SVD 的成本也会迅速膨胀；而且窗口统计把“上下文像不像”当作固定定义，不能通过端到端任务自适应地调整向量。2013 年，Mikolov 等人提出用**局部上下文预测**直接学习词表示：不显式构造矩阵，而是让一个词去预测它窗口里的邻居，或让窗口里的上下文去预测中心词。预测得越准，词的向量就越能承载上下文信息。

这就是 word2vec 的基本思想。它的两个核心模型是：

- **CBOW**（Continuous Bag-of-Words）：用窗口内上下文词的平均向量预测中心词；
- **Skip-gram**：用中心词预测窗口内每一个上下文词，并把各个上下文预测视为条件独立。

直接对全词表做 softmax 需要为每个预测计算 $V$ 个 logit 并归一化，代价为 $\mathcal O(Vd)$；在 $V\approx10^6$、$d$ 数百时无法承受。层次 softmax 用一棵二叉树把词表组织成叶子，把条件概率分解为从根到叶路径上的二分类决策，使每次更新的参数访问数从 $V$ 降到树深度（平衡树为 $\mathcal O(\log V)$）。它不是“对全 softmax 的无偏近似”，而是一种**不同的、树结构诱导的归一化参数化**；这一点是本单元必须澄清的核心。

学完本单元，你应能：

- 写出 CBOW 与 Skip-gram 的条件概率、平均负对数似然目标与各自假设；
- 从 softmax 出发推导隐藏层与输出向量的梯度，比较两个模型的更新模式；
- 证明层次 softmax 沿路径乘积构成对叶子的归一化分布，并推导路径节点梯度；
- 解释 Huffman 树、平衡树与最坏深度对复杂度的影响，说明 $O(\log V)$ 的确切条件；
- 分析维度、窗口、语料与预处理对词向量的经验影响，并识别类比任务的评估噪声与偏置。

边界：本单元聚焦模型目标、层次 softmax 与训练/评估。负采样、高频词下采样与 shifted PMI 的统一推导在 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)；共现矩阵、PMI/PPMI 与 SVD 在 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi)；GloVe 与上下文表示在 [GloVe、全局共现与上下文表示的过渡](unit:fnd.nlp.words.glove-contextual)。先修可参考 [线性代数与矩阵分析](topic:fnd.math.linear)、[概率论与随机变量](topic:fnd.math.probability) 以及 softmax/交叉熵的梯度，见 [线性模型与逻辑回归](unit:fnd.ml.classical.linear-logistic)。

## 先修与直觉：预测上下文如何逼出相似向量

把每个词 $w$ 看作输入空间中的向量 $e_w\in\mathbb R^d$，再为每个可能被预测的词（或内部树节点）准备输出参数。对 Skip-gram，给定中心词 $w_I$，模型要给每个上下文词 $w_O$ 打分 $e_{w_O}'{}^\top e_{w_I}$，并通过 softmax 变成条件概率。训练时，若 "cat" 与 "dog" 都能预测 "meow" 和 "pet"，那么为了让这两个词的概率高，$e_{\text{cat}}$ 与 $e_{\text{dog}}$ 都必须与输出向量 $e'_{\text{meow}}$、$e'_{\text{pet}}$ 有较大内积；梯度会把它们的输入向量拉向相似方向。于是**需要相似上下文行为的词，在输入空间中变得接近**。

CBOW 把这一过程反过来：窗口中的多个上下文词取平均得到 $h$，再由 $h$ 预测中心词。因为用了平均，上下文的顺序被丢弃，窗口内词的位置只通过是否被纳入窗口来体现；这使 CBOW 像一个“上下文词袋”模型，训练更快，却不如 Skip-gram 那样对每个上下文词分别更新。直觉上，Skip-gram 对每个（中心词，上下文词）对都产生一次预测与一次梯度，因此在小语料或低频词上往往能提供更多监督信号；CBOW 则把多个上下文平均后再预测，更新次数少、方差更低。这个对比是经验规律，不是数学定理。

层次 softmax 的直觉是：把“在 $V$ 个词中选一个”改写成“从根出发，每层做一次左/右二分类”。高频词放在树的浅层，路径短、更新少；低频词路径长。由于每一步只有两个分支，条件概率仍然能归一化到 1，但模型不再是全 softmax 的那组 $V$ 个输出向量，而是 $V-1$ 个内部节点向量。理解这一点，才能正确回答“层次 softmax 是否近似了 softmax”“为什么路径概率之和是 1”“为什么复杂度是 $\mathcal O(\log V)$”等问题。

直觉的适用边界：预测目标只是一个代理任务，词向量的几何并不自动等于语义；分布假设告诉我们上下文有用，但不保证反义、多义、句法角色都被正确分离；静态向量对多义词只能给一个词型向量，这一局限在单元 4 讨论。

<figure class="theory-figure">
<svg viewBox="0 0 760 240" role="img" aria-labelledby="w2v-fig-title w2v-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="w2v-fig-title">CBOW 与 Skip-gram 的预测方向对比</title>
<desc id="w2v-fig-desc">左图 CBOW 把窗口内上下文词向量取平均后预测中心词；右图 Skip-gram 用中心词分别预测窗口内每个上下文词。图中没有画出层次 softmax 树，树的路径分解与手算示例见正文推导部分。</desc>
<defs><marker id="w2v-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="15" y="20" width="340" height="195" rx="10" fill="#eef6f4" stroke="#057465"/>
<text x="185" y="43" text-anchor="middle" font-size="14">CBOW：上下文平均预测中心词</text>
<rect x="35" y="70" width="72" height="34" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="71" y="91" text-anchor="middle">w(t-1)</text>
<rect x="35" y="115" width="72" height="34" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="71" y="136" text-anchor="middle">w(t+1)</text>
<rect x="145" y="92" width="82" height="36" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="186" y="114" text-anchor="middle">取平均 h</text>
<rect x="265" y="92" width="75" height="36" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="302" y="114" text-anchor="middle">预测 w(t)</text>
<line x1="110" y1="87" x2="140" y2="103" stroke="#586779" stroke-width="1.8" marker-end="url(#w2v-arrow)"/>
<line x1="110" y1="132" x2="140" y2="116" stroke="#586779" stroke-width="1.8" marker-end="url(#w2v-arrow)"/>
<line x1="230" y1="110" x2="260" y2="110" stroke="#586779" stroke-width="1.8" marker-end="url(#w2v-arrow)"/>
<text x="185" y="190" text-anchor="middle">上下文顺序被平均丢弃</text>
<rect x="385" y="20" width="360" height="195" rx="10" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="565" y="43" text-anchor="middle" font-size="14">Skip-gram：中心词分别预测每个上下文</text>
<rect x="405" y="92" width="78" height="36" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="444" y="114" text-anchor="middle">中心 w(t)</text>
<rect x="560" y="62" width="82" height="34" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="601" y="83" text-anchor="middle">上下文 w(t-1)</text>
<rect x="560" y="122" width="82" height="34" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="601" y="143" text-anchor="middle">上下文 w(t+1)</text>
<line x1="486" y1="104" x2="555" y2="82" stroke="#586779" stroke-width="1.8" marker-end="url(#w2v-arrow)"/>
<line x1="486" y1="116" x2="555" y2="136" stroke="#586779" stroke-width="1.8" marker-end="url(#w2v-arrow)"/>
<text x="565" y="190" text-anchor="middle">每个上下文位置单独 softmax</text>
</g>
</svg>
<figcaption>

图 1：CBOW 与 Skip-gram 的预测方向不同：CBOW 把上下文平均成一个表示再预测中心词，Skip-gram 用中心词分别预测每个上下文位置。层次 softmax 的树路径分解与复杂度见“推导 3–5”。

</figcaption>
</figure>

## 严格定义、符号与假设

设训练语料为词序列 $w_1,\dots,w_T$，词表为 $V$（大小 $|V|$），每个词分配维度 $d$ 的输入向量 $e_w\in\mathbb R^d$ 与输出/上下文向量 $e'_w\in\mathbb R^d$。用矩阵 $E,E'\in\mathbb R^{V\times d}$ 存储它们，行向量分别为 $e_w,e'_w$。窗口半径为 $m$，中心位置 $t$ 的上下文集合为

$$
C_t=\{w_{t-m},\dots,w_{t-1},w_{t+1},\dots,w_{t+m}\},
$$

其中只保留句子内有效的词；若采用动态窗口，则每个位置每次随机采样有效半径 $r_t\le m$。下面默认静态窗口并记 $|C_t|$ 为有效上下文数。

**定义（CBOW 条件概率）。** 令上下文平均向量为

$$
h_t=\frac{1}{|C_t|}\sum_{w\in C_t}e_w,
\qquad
p(w\mid C_t)=\frac{\exp\bigl(e'_w{}^\top h_t\bigr)}
{\sum_{v\in V}\exp\bigl(e'_v{}^\top h_t\bigr)}.
$$

对所有位置最大化平均对数概率，等价于最小化

$$
\mathcal J_{\text{CBOW}}
=-\frac{1}{T}\sum_{t=1}^{T}\log p(w_t\mid C_t).
$$

**定义（Skip-gram 条件概率）。** 给定中心词 $w_I$，对每个上下文位置 $w_O$，

$$
p(w_O\mid w_I)=\frac{\exp\bigl(e'_{w_O}{}^\top e_{w_I}\bigr)}
{\sum_{v\in V}\exp\bigl(e'_v{}^\top e_{w_I}\bigr)},
$$

目标为

$$
\mathcal J_{\text{SG}}
=-\frac{1}{T}\sum_{t=1}^{T}
\sum_{\substack{-m\le j\le m\\ j\ne 0}}
\log p(w_{t+j}\mid w_t),
$$

其中把同一窗口的上下文预测按条件独立相乘（取对数后求和）。也可以在目标中对不同距离的上下文加权；两层共享输入矩阵 $E$，但输出矩阵 $E'$ 与 $E$ 是两组独立参数。

**定义（层次 softmax）。** 取一棵以词表为叶子的满二叉树 $T$（每个内部节点恰有两个子节点，$V$ 个叶子、$V-1$ 个内部节点）。为每个内部节点 $n$ 配置参数 $\theta_n\in\mathbb R^d$。给定输入表示 $h\in\mathbb R^d$（Skip-gram 中 $h=e_{w_I}$，CBOW 中 $h=h_t$）和目标词 $w$，记从根到叶 $w$ 的路径内部节点为 $n_1,\dots,n_L$，路径在第 $j$ 步的方向为 $t_j\in\{0,1\}$，约定 $t_j=1$ 表示走左子节点、$t_j=0$ 表示走右子节点。令

$$
s_j=h^\top\theta_{n_j},\qquad
p(t_j\mid n_j)=
\begin{cases}
\sigma(s_j),& t_j=1,\\
1-\sigma(s_j)=\sigma(-s_j),& t_j=0,
\end{cases}
$$

其中 $\sigma(s)=(1+e^{-s})^{-1}$。定义层次 softmax 条件概率为

$$
p_{\text{HS}}(w\mid h)
=\prod_{j=1}^{L}\sigma(s_j)^{t_j}\sigma(-s_j)^{1-t_j}.
$$

注意这里**没有输出词向量 $e'_w$**：参数是内部节点的 $\theta_n$，目标词只决定走哪条路径。

**假设与记号约定。** 上述模型假设局部上下文对词义有预测力、语料近似平稳、窗口外上下文的影响可忽略；Skip-gram 进一步把同一窗口内各上下文预测视为条件独立；CBOW 把上下文视为无序词袋。训练使用随机梯度下降（SGD）或小批量 SGD，目标函数非凸；提到的“学习到语义方向”是经验观察，不是优化目标的定理。下面用 $e_w$ 表示输入向量、$e'_w$ 表示输出向量、$\theta_n$ 表示树节点参数，避免混淆。

| 符号 | 含义 | 维度/范围 |
| --- | --- | --- |
| $V$ | 词表，大小 $V^{\text{size}}$ | 常用 $10^4$–$10^6$ |
| $d$ | 嵌入维度 | 常见 50–300，需按语料调整 |
| $m$ | 上下文窗口半径 | 常见 2–10 |
| $e_w, e'_w$ | 输入/输出向量 | $\mathbb R^d$ |
| $h_t$ | CBOW 上下文平均或 Skip-gram 中心表示 | $\mathbb R^d$ |
| $\theta_n$ | 层次 softmax 内部节点向量 | $\mathbb R^d$，$n=1,\dots,V^{\text{size}}-1$ |
| $L(w)$ | 叶 $w$ 在树中的路径长度 | 平衡树 $\lceil\log_2 V\rceil$ 量级 |

## 推导：CBOW、Skip-gram 与层次 Softmax

### 1. 全 softmax 的目标与梯度

先看一般形式：给定输入表示 $h$ 和目标词 $w_O$，定义 logit

$$
z_v=e'_{v}{}^\top h,\qquad
p(v\mid h)=\frac{e^{z_v}}{\sum_{u\in V}e^{z_u}},
\qquad
\ell=-\log p(w_O\mid h)=\log\sum_{u\in V}e^{z_u}-z_{w_O}.
$$

对 $z_v$ 求导，使用 softmax 的 Jacobian $\partial p(u)/\partial z_v=p(u)(\delta_{uv}-p(v))$，得到

$$
\frac{\partial \ell}{\partial z_v}=p(v\mid h)-\mathbf 1[v=w_O].
$$

记残差 $r_v=p(v\mid h)-\mathbf 1[v=w_O]$。于是

$$
\frac{\partial \ell}{\partial h}
=\sum_{v\in V}r_v\,e'_v,\qquad
\frac{\partial \ell}{\partial e'_v}=r_v\,h.
$$

这两条式子说明：**全 softmax 的梯度对输出矩阵的全部 $V$ 行稠密地非零**（除非 $p(v)$ 恰好为 0），每步都需要对所有 $V$ 个 logit 求和，代价 $\mathcal O(Vd)$。对 CBOW，

$$
h=\frac{1}{|C|}\sum_{w\in C}e_w
\quad\Longrightarrow\quad
\frac{\partial \ell}{\partial e_w}
=\frac{1}{|C|}\frac{\partial \ell}{\partial h}
=\frac{1}{|C|}\sum_{v}r_v e'_v,\quad w\in C,
$$

即窗口内所有上下文词收到相同的梯度，方向由残差加权的输出向量给出；每个上下文词按 $1/|C|$ 缩放。对 Skip-gram，每个上下文位置 $w_{t+j}$ 有自己的目标词与残差 $r^{(j)}_v$，因此中心词输入向量 $e_{w_I}$ 的梯度是各上下文位置梯度之和，输出向量也对每个目标分别更新。这就是 Skip-gram 一次中心词产生多组预测、学习信号更“细”的数学表现。

### 2. CBOW 与 Skip-gram 的结构差异

CBOW 的 $h$ 是上下文的平均，所以对上下文集合做置换不会改变 $h$；它学到的是“上下文词袋 → 中心词”的映射。代价是：若窗口内有 “not happy” 与 “happy not”，平均完全一样；词序、否定、远近信息（除非用距离权重或动态窗口）都没有被显式建模。Skip-gram 对每个上下文词分别打分，中心词向量同时接受多个不同方向的目标词信号，直觉上更能区分具体搭配；但由于每个上下文预测独立，它也不建模上下文词之间的顺序依赖。

从计算上看，对长度 $T$ 的语料：

- CBOW 每个 token 只用一次 softmax（预测中心词），还需 $\mathcal O(md)$ 求平均；
- Skip-gram 每个 token 对最多 $2m$ 个上下文位置各做一次 softmax，计算量约为 CBOW 的 $2m$ 倍（若 $m$ 相同）；
- 因此 CBOW 通常更快，适合大语料；Skip-gram 的额外更新在稀有词和小语料上可能带来更稳定的表示。这是 Mikolov 等人的实验经验（[Mikolov et al. 2013](source:mikolov-2013-word2vec)），不是对所有任务都成立的定律；实际选择应结合语料规模、内存预算与验证集。

### 3. 层次 softmax：树路径分解与归一化

先证明层次 softmax 是一个合法的归一化分布。对任意内部节点 $n$，设到达 $n$ 的路径概率为 $P(n)$；若 $n$ 的左、右子节点为 $l(n),r(n)$，定义

$$
P(l(n))=P(n)\,\sigma(h^\top\theta_n),\qquad
P(r(n))=P(n)\,\bigl(1-\sigma(h^\top\theta_n)\bigr).
$$

因为 $\sigma(s)+(1-\sigma(s))=1$，所以 $P(l(n))+P(r(n))=P(n)$。从根节点 $P(\text{root})=1$ 出发，对树做归纳：任意层的节点概率之和为 1，叶子节点概率之和也为 1。叶 $w$ 的概率正是它路径上所有分支概率的乘积，即上面的 $p_{\text{HS}}(w\mid h)$。因此：

- 对给定 $h$，所有叶子的概率严格归一化为 1；
- 每一步只涉及一个 sigmoid 和一个内部节点向量，计算路径概率需要 $L(w)$ 次内积，而不是 $V$ 次；
- 但这棵树定义的是**一个不同的概率模型**：它把 $V-1$ 个内部节点向量作为参数，路径选择由树结构共享；全 softmax 有 $V$ 个独立输出向量。同一个词在不同树结构下的概率分配可以不同，路径概率不等于全 softmax 的概率。说“层次 softmax 近似全 softmax”只在很宽松的意义上（两者都是对词表的多分类参数化）成立，它**不是对同一个全 softmax 分布的无偏估计或近似计算**。

### 4. 层次 softmax 的梯度与路径更新

对目标词路径上的节点 $j$，损失贡献为

$$
\ell_j=-\Bigl[t_j\log\sigma(s_j)+(1-t_j)\log\sigma(-s_j)\Bigr],
\qquad s_j=h^\top\theta_{n_j}.
$$

对 $s_j$ 求导：利用 $\frac{d}{ds}\log\sigma(s)=1-\sigma(s)$ 与 $\frac{d}{ds}\log\sigma(-s)=-\sigma(s)$，得到

$$
\frac{\partial \ell_j}{\partial s_j}
=-\,t_j(1-\sigma(s_j))+(1-t_j)\sigma(s_j)
=\sigma(s_j)-t_j.
$$

记 $g_j=\sigma(s_j)-t_j$。于是

$$
\frac{\partial \ell}{\partial \theta_{n_j}}=g_j h,\qquad
\frac{\partial \ell}{\partial h}
=\sum_{j=1}^{L}g_j\theta_{n_j}.
$$

SGD 更新为

$$
\theta_{n_j}\leftarrow\theta_{n_j}-\eta g_j h,\qquad
h\leftarrow h-\eta\sum_{j=1}^{L}g_j\theta_{n_j},
$$

再把 $h$ 的梯度反传到输入向量（CBOW 每个上下文词分到 $1/|C|$，Skip-gram 中心词汇总各上下文位置的梯度）。只有路径上的 $L$ 个内部节点被更新，其他节点保持不变：这就是层次 softmax 节省计算的原因。注意更新式只依赖路径节点的 sigmoid 残差，不需要计算全词表的配分函数。

### 5. 复杂度、树结构与 Huffman 编码

设叶 $w$ 的路径长度为 $L(w)$，树有 $V-1$ 个内部节点，每个节点存储 $d$ 维向量，参数总量为 $\mathcal O(Vd)$（与全 softmax 的输出矩阵同阶）。一次 CBOW 层次 softmax 预测的成本是 $\mathcal O(|C|d + L(w)d)$；一次 Skip-gram 对一个上下文词的预测成本是 $\mathcal O(L(w)d)$。对于固定的输入表示 $h$，更新访问的参数量为 $L(w)$，而不是 $V$。

- 若树是**平衡满二叉树**，所有叶子的深度约为 $\lceil\log_2 V\rceil$，于是每次训练更新的内积次数为 $\mathcal O(\log V)$。
- 若用**Huffman 树**，则按词频（或计数权重）构造，使高频词路径更短、低频词路径更长。Huffman 码的加权平均码长满足 $H_2(p)\le L_{\text{avg}}<H_2(p)+1$（$H_2$ 为以 2 为底、以比特计的词频分布熵；若用自然熵则写成 $H_{\mathrm{nat}}/\ln 2$）；在 Zipf 型词频分布下，典型平均路径长度随词表增大呈 $\mathcal O(\log V)$ 量级，且高频词得到额外加速。
- 但**最坏情况**下，若词频分布极端倾斜，Huffman 树的最长路径可以达到 $V-1$；平衡树能保证 $\mathcal O(\log V)$ 的最坏深度，但会放弃“高频词短路径”的收益。原论文采用的是按词频构造的 Huffman 树（[Mikolov et al. 2013](source:mikolov-2013-word2vec)）；描述复杂度时应写清“平均/典型路径”与“最坏路径”的区别，不能把 $\mathcal O(\log V)$ 当成对所有树结构、所有词频分布的严格上界。

树结构的另一个含义是参数共享与归纳偏置：两个词如果共享较长的前缀路径，它们共享更多内部节点参数，路径概率也受到树拓扑的影响；改变树会改变模型容量在词之间的分配。因此层次 softmax 的“树”不是实现细节，而是模型定义的一部分；训练完的树节点向量通常不直接当作词向量使用，输入矩阵 $E$ 才是最终词表示。

## 算法流程与复杂度

下面的伪代码以 Skip-gram 与层次 softmax 为主，CBOW 只需替换 $h$ 的构造与每个 token 的预测次数。

```text
输入: 分词语料 D = w_1..w_T, 词表 V, 维度 d, 窗口半径 m,
      学习率 η, 训练轮数 epochs, 可选动态窗口/降采样
1. 统计词频; 按词频构造 Huffman 满二叉树 T
   为 T 的每个内部节点 n 初始化 θ_n ∈ R^d (小随机数)
2. 初始化输入词向量 E ∈ R^{V×d} (例如 U(-1/(2d), 1/(2d)))
3. 对 epoch = 1..epochs:
     对每个位置 t:
       若 Skip-gram:
         对每个 j ∈ [-m, m] \ {0} 且在句内:
            w_I ← w_t; w_O ← w_{t+j}
           h ← e[w_I]
           沿 T 中 w_O 的路径计算 s_j = h·θ_{n_j}
           对路径上每个节点 j:
             g_j ← σ(s_j) - t_j      // t_j=1 左, 0 右
             h_grad += g_j θ_{n_j}
             θ_{n_j} ← θ_{n_j} - η g_j h
           e[w_I] ← e[w_I] - η h_grad
       若 CBOW:
         对每个 j ∈ [-m, m] \ {0} 且在句内:
           h += e[w_{t+j}] / |C_t|
         沿 T 中 w_t 的路径计算概率与 g_j
         更新路径 θ 与 h; 再对每个上下文词 e[w] 更新 h_grad / |C_t|
4. 返回输入矩阵 E (可选做行归一化或截断低频词)
```

**复杂度汇总。** 设平均上下文数为 $c\le 2m$，平均路径长度为 $L$。CBOW+层次 softmax 每 token 时间 $\mathcal O((m+L)d)$，Skip-gram+层次 softmax 每 token 时间 $\mathcal O(mLd)$；全 softmax 对应 $L$ 替换为 $V$，即 CBOW 为 $\mathcal O((m+V)d)$、Skip-gram 为 $\mathcal O(mVd)$。空间为 $\mathcal O(Vd)$ 存输入矩阵、$\mathcal O(Vd)$ 存树节点（或全 softmax 输出矩阵）；加上语料与树结构。负采样将每步的 $V$ 或 $L$ 替换为 $k$ 个负样本的 $\mathcal O(k)$，详见 [负采样单元](unit:fnd.nlp.words.negative-sampling)。

**训练超参数与经验影响。** 原论文报告的典型设置包括 50–300 维向量、较小窗口（CBOW 5、Skip-gram 10）以及在十亿词级语料上训练（[Mikolov et al. 2013](source:mikolov-2013-word2vec)）；这些数值是实验配置而非普适定理。总体经验规律是：

- **维度 $d$**：过小容量不足，过大在小语料上过拟合、内存和计算增加；常用 100–300，需结合数据量验证。
- **窗口 $m$**：小窗口偏向句法与局部搭配，大窗口偏向话题与语义相关；原论文和后续实践常通过验证集选择，也可使用动态窗口，让近处词更常被采样。
- **语料规模与质量**：更大、更干净、领域匹配的语料通常改善表示，但长尾与重复数据、分词和大小写规范化同样影响结果；语料偏差会直接进入向量。
- **优化**：学习率衰减、初始化范围、小批量或异步更新、高频词下采样（见单元 3）都会影响收敛和几何；不要只比较模型名称而不报告这些设置。

## 手算示例：CBOW 平均与层次 Softmax 路径

### 1. 一个 CBOW 的 softmax 与梯度

设上下文只有一个窗口内的两个词，其输入向量分别为

$$
e_a=\binom{1}{0},\qquad e_b=\binom{0}{1},
\qquad
h=\frac{e_a+e_b}{2}=\binom{0.5}{0.5}.
$$

词表中有三个候选输出词，输出向量取

$$
e'_{w_1}=\binom{1}{0},\qquad
e'_{w_2}=\binom{0}{1},\qquad
e'_{w_3}=\binom{1}{1}.
$$

计算 logit：

$$
z_1=0.5,\qquad z_2=0.5,\qquad z_3=1.0.
$$

指数与归一化：

$$
e^{0.5}\approx1.6487,\qquad e^{1}\approx2.7183,\qquad
\sum_v e^{z_v}\approx6.0157,
$$

$$
p(w_1\mid C)\approx0.2741,\quad
p(w_2\mid C)\approx0.2741,\quad
p(w_3\mid C)\approx0.4519.
$$

若真实中心词是 $w_3$，则损失

$$
\ell=-\ln p(w_3\mid C)\approx-\ln0.4519\approx0.7943.
$$

按前面的梯度公式，$r=(0.2741,0.2741,0.4519-1)=(0.2741,0.2741,-0.5481)$，于是

$$
\frac{\partial \ell}{\partial h}
=\sum_v r_v e'_v
=0.2741\binom{1}{0}+0.2741\binom{0}{1}+(-0.5481)\binom{1}{1}
=\binom{-0.2740}{-0.2740}.
$$

由于 $h=(e_a+e_b)/2$，每个上下文词分到一半梯度：

$$
\frac{\partial \ell}{\partial e_a}
=\frac{\partial \ell}{\partial e_b}
=\frac12\frac{\partial \ell}{\partial h}
=\binom{-0.1370}{-0.1370}.
$$

取学习率 $\eta=0.1$，梯度下降更新为

$$
e_a^{\text{new}}=\binom{1}{0}-0.1\binom{-0.1370}{-0.1370}
\approx\binom{1.0137}{0.0137},\qquad
e_b^{\text{new}}\approx\binom{0.0137}{1.0137}.
$$

更新后，$h'=(0.5137,0.5137)$，它沿着增加 $w_3$ 得分的方向移动（因为目标 $w_3$ 的输出向量是 $(1,1)$）。这个例子也展示 CBOW 的“平均”如何把同一个梯度同时分配给两个上下文词；若两个上下文词还需分别区分角色，平均会丢失这种信息。

### 2. 一个四词 Huffman 树的层次 softmax

取四个词的树：根节点 $n_0$；$n_0$ 的左子节点是叶子 $w_1$，右子节点是内部节点 $n_1$；$n_1$ 左叶子 $w_2$，右内部节点 $n_2$；$n_2$ 的左、右叶子分别是 $w_3,w_4$。相应编码为

$$
w_1=0,\qquad w_2=10,\qquad w_3=110,\qquad w_4=111.
$$

假设给定输入 $h$ 后，三个内部节点的内积为

$$
s_0=h^\top\theta_{n_0}=0,\qquad
s_1=h^\top\theta_{n_1}=-1,\qquad
s_2=h^\top\theta_{n_2}=1.
$$

需要的 sigmoid 值为

$$
\sigma(0)=0.5,\qquad
\sigma(-1)=\frac{1}{1+e}\approx0.2689,\qquad
\sigma(1)=\frac{e}{1+e}\approx0.7311.
$$

按“左分支概率为 $\sigma(s)$、右分支概率为 $\sigma(-s)$”计算各叶子路径概率：

| 词 | 路径方向 | 路径概率 | 数值 |
| --- | --- | --- | --- |
| $w_1$ | 根左 | $\sigma(s_0)$ | $0.5000$ |
| $w_2$ | 根右，$n_1$ 左 | $\sigma(-s_0)\sigma(s_1)$ | $0.5\times0.2689=0.1345$ |
| $w_3$ | 根右，$n_1$ 右，$n_2$ 左 | $\sigma(-s_0)\sigma(-s_1)\sigma(s_2)$ | $0.5\times0.7311^2=0.2673$ |
| $w_4$ | 根右，$n_1$ 右，$n_2$ 右 | $\sigma(-s_0)\sigma(-s_1)\sigma(-s_2)$ | $0.5\times0.7311\times0.2689=0.0983$ |

四者之和为 $0.5+0.1345+0.2673+0.0983=1.0001$，差异来自四舍五入；按精确值，$w_3+w_4$ 共享 $n_1$ 右侧分支，概率之和为 $0.5\times0.7311=0.3656$，加上 $0.5$ 与 $0.1345$ 恰为 1。这验证了层次 softmax 的路径乘积是严格归一化的分布。

若目标是 $w_3$，路径上的梯度系数 $g_j=\sigma(s_j)-t_j$ 为：

- 根节点走右，$t_0=0$，$g_0=\sigma(0)=0.5$；
- $n_1$ 走右，$t_1=0$，$g_1=\sigma(-1)=0.2689$；
- $n_2$ 走左，$t_2=1$，$g_2=\sigma(1)-1=-0.2689$。

损失 $-\ln p(w_3\mid h)\approx-\ln0.2673\approx1.3198$。按更新式，$\theta_{n_0}$ 沿 $-0.5h$ 方向更新，$\theta_{n_1}$ 沿 $-0.2689h$ 方向更新，$\theta_{n_2}$ 沿 $+0.2689h$ 方向更新（因为 $g_2$ 为负），$h$ 的梯度为 $0.5\theta_{n_0}+0.2689\theta_{n_1}-0.2689\theta_{n_2}$。可以看到只有路径上的三个节点被更新；若某棵树的路径更长，更新就更多。

**与全 softmax 的数值对照。** 对同一个 $h$，如果改用四个词的输出向量并做全 softmax，会得到另一组概率；即使把树的内部节点参数调得“像”全 softmax，路径乘积的因子化方式也不同。因此这里计算出的 $0.2673$ 不是某个全 softmax 的近似值，而是树模型本身的精确概率。理解这一点比记住公式更重要。

## 变体、比较与权衡

### CBOW 与 Skip-gram

| 维度 | CBOW | Skip-gram |
| --- | --- | --- |
| 预测方向 | 上下文平均 $h$ 预测中心词 | 中心词 $e_{w_I}$ 预测每个上下文词 |
| 上下文处理 | 取平均/求和，词袋、顺序不敏感 | 每个上下文位置单独预测，条件独立 |
| 每 token 预测次数 | 1 次（预测中心词） | 最多 $2m$ 次 |
| 训练速度 | 通常更快、方差更低 | 计算量更大，但监督信号更细 |
| 低频词/小语料 | 经验上可能较弱 | 经验上常更稳（需验证） |
| 主要局限 | 丢失词序与远近 | 上下文独立假设；训练慢；仍为静态向量 |

### 全 softmax、层次 softmax 与负采样

| 方法 | 条件概率/损失 | 每步复杂度（单个预测） | 参数 | 归一化与概率解释 | 主要用途 |
| --- | --- | --- | --- | --- | --- |
| 全 softmax | $p(v)=\exp(z_v)/\sum_u\exp(z_u)$ | $\mathcal O(Vd)$ | 输出矩阵 $V\times d$ | 精确归一化条件分布 | 小词表、需要校准概率 |
| 层次 softmax | 路径二分类乘积 | $\mathcal O(L(w)d)$，平衡树/典型 $\mathcal O(\log V\cdot d)$ | $V-1$ 个树节点向量 | 树诱导的精确归一化分布；不是全 softmax 的近似 | 大词表、CPU 训练；高频词短路径 |
| 负采样 SGNS | 正例与 $k$ 个负例的 logistic 和 | $\mathcal O((k+1)d)$ | 输入/输出矩阵 $V\times d$ | 无归一化概率；隐式 shifted PMI 分解 | 大规模训练、现代词向量基线 |

最后一行的推导、噪声分布与高频词下采样详见 [负采样单元](unit:fnd.nlp.words.negative-sampling)。这里只强调：三种方法解决的是同一个“全词表归一化太贵”的工程—建模问题，但概率解释不同，不能把层次 softmax 或负采样的损失直接当作全 softmax 的近似值。

### 类比任务与几何性质

**余弦相似度与最近邻。** 词向量常以余弦相似度比较：

$$
\cos(e_u,e_v)=\frac{e_u^\top e_v}{\|e_u\|_2\|e_v\|_2}.
$$

距离度量、是否归一化、是否去除前若干主成分、词表是否包含停用词都会改变最近邻结果；报告结果时应说明评估协议。

**向量类比。** 对类比 $a:b::c:d$（$a$ 对应 $b$，$c$ 对应 $d$），3CosAdd 方法寻找

$$
\widehat d=\arg\max_{w\in V\setminus\{a,b,c\}}
\cos\bigl(e_w,\ e_b-e_a+e_c\bigr).
$$

例如经典的 $e_{\text{king}}-e_{\text{man}}+e_{\text{woman}}$ 被期待靠近 $e_{\text{queen}}$。这类“平行四边形”或线性偏移现象是**经验观察**，不是模型保证：它依赖语料、维度、窗口、词形预处理、是否归一化、评估时是否排除输入词以及答案是否唯一；不同随机种子与训练设置也可能改变命中率。类比数据集往往规模有限、模板化，存在多种合理答案和频率/文化偏置（例如职业与性别的刻板关联）；把类比准确率当作“语义理解”的充分证据是不严谨的。Levy 与 Goldberg 还表明，经过合适加权的计数式 PPMI/SVD 向量也能在类比任务上取得有竞争力的表现（[Levy & Goldberg 2015](source:levy-goldberg-2015)），这进一步说明类比几何不是某个神经网络特有的性质。

**几何直觉的边界。** 词向量空间的坐标轴通常不可单独解释，整体正交变换/旋转不改变内积关系；词频、上下文窗口和输出向量选择都会影响向量长度；训练目标只奖励局部上下文的预测，不保证把同义、反义、句法角色、指代等所有语义关系分开。因此“向量差方向 = 语义关系”只能作为探索性假设，需要下游任务与偏差审计验证。课程 [CS224N](source:cs224n) 对词向量、窗口与评估有系统的教学梳理，可配合原始论文阅读。

## 成立条件、反例、误区与局限

1. **“层次 softmax 是全 softmax 的无偏近似。”** 错误。层次 softmax 在同一棵树上对所有叶子归一化，但它有 $V-1$ 个内部节点参数，并把概率写成路径上 sigmoid 的乘积；全 softmax 有 $V$ 个独立输出向量，概率由单个 softmax 计算。两者的参数化、概率分配和损失都不同；改变树结构会改变模型。层次 softmax 不是对全 softmax 的采样估计或近似计算，而是另一种树诱导的模型。
2. **“层次 softmax 每步总是 $\mathcal O(\log V)$。”** 只有在平衡树或词频分布使平均路径为对数时才成立。Huffman 树最小化加权平均码长，高频词路径更短，但极端倾斜分布下的最大深度可达 $V-1$；讨论复杂度时要区分平均、典型和最坏情况，以及 CBOW（每 token 1 次预测）与 Skip-gram（每上下文 1 次预测）的差异。
3. **“CBOW 与 Skip-gram 只是速度不同。”** 两者的目标函数和归纳偏置不同：CBOW 平均上下文、丢弃词序；Skip-gram 对每个上下文位置独立预测、每 token 多次更新。它们对少见词、语法 vs 语义相似性、窗口与语料规模的响应可能不同；不能把在一个任务上的结论外推到所有任务。
4. **“word2vec 保证线性类比。”** 类比是经验现象而非定理。反例包括多义词、低频词、答案不唯一、向量范数/归一化敏感、评估集偏置；某些词对可能受频率或模板影响。应报告多种子、多个指标与下游结果，不能只挑成功例子。
5. **“窗口越大、维度越高、训练越久越好。”** 窗口大小改变相似性的类型（局部句法 vs 广域话题）；维度过高在小语料上方差增大且计算变贵；训练过久会过拟合共现噪声或放大语料偏差。原论文的超参数是实验起点，不是普适最优。
6. **“word2vec 是标准语言模型。”** CBOW 是给定上下文预测中心词，Skip-gram 是给定中心词独立预测上下文；它们不建模完整序列的从左到右生成概率，Skip-gram 还显式假设上下文条件独立。它们是表示学习的代理目标，不应直接用来计算句子的困惑度或拿 softmax 输出当作完整语言模型分布。
7. **“输入向量和输出向量是同一个东西。”** $E$ 与 $E'$ 是两组参数；输出层向量与输入向量可在训练后相加或只取其一，但语义与用途不同。层次 softmax 甚至没有输出词向量，只有内部节点向量；把树节点向量当作词向量是常见混淆。
8. **“词向量解决了多义与 OOV。”** 静态 word2vec 为每个词型学一个向量（单元 4 讨论上下文表示），未登录词根本没有行向量；OOV 与形态问题需要字符/子词表示（单元 5）。负采样只改变训练目标，不创造新词表条目；高频词下采样也不是 OOV 方案。

## 前沿与开放问题

word2vec 的目标和复杂度已属经典内容，但“方向是否可解释、表示如何组合、评估是否可信”仍是开放问题。以下工作来自核验来源并标注证据性质：

- **方向与特征的可解释性。** 2024 年 Anthropic 的工程博客 [Templeton et al. 2024](source:monosemanticity-2024) 报告用稀疏字典学习从 Claude 3 Sonnet 的激活中提取可解释特征，讨论了神经元/方向的多义与叠加问题。需要明确：它是工程博客而非同行评议论文，研究对象是 Transformer 激活，不是 word2vec 的静态词向量，方法学也存在争议；但它与“词向量差方向是否有语义”的问题共享一个核心疑问：高维表示中的方向与特征如何对应语义，以及这种对应是否稳定。相关表示学习理论见 [机器学习中的表示](topic:fnd.ml.representation)。
- **类比与内在评估的重审。** Levy 与 Goldberg 的工作已经把“计数式也能做类比”带入讨论（[Levy & Goldberg 2015](source:levy-goldberg-2015)）；后续研究不断指出类比数据集的构词/模板偏置与多种正确答案问题。如何构造不依赖单一关系模板、能控制频率与人口统计偏置的评估，仍是表示评估的开放任务。
- **从静态预测到上下文与子词。** ELMo/BERT 让表示随句子变化（见 [GloVe 与上下文过渡](unit:fnd.nlp.words.glove-contextual)），fastText 把子词引入 SGNS（见 [子词单元](unit:fnd.nlp.words.subword)）；word2vec 的局部窗口预测目标也仍是许多嵌入模型与对比学习目标的祖先。如何从 CBOW/Skip-gram 的理论分析过渡到 Transformer 上下文表示的几何，仍是未完全解决的问题。

总体开放问题包括：窗口与上下文分布的统计理论；类比几何与频率/偏置的因果解释；内在评估与下游任务的相关性；以及在多语言、形态丰富语言和低资源场景中，局部预测目标应如何设计。

## 自测与面试追问

1. **概念题**：CBOW 与 Skip-gram 的目标函数有什么区别？为什么 CBOW 会丢失上下文顺序？  
   *答案要点*：CBOW 把上下文向量平均为 $h$ 后预测中心词；平均对置换不变。Skip-gram 用中心词对每个上下文位置独立做 softmax；条件独立假设下仍不建模上下文之间的顺序依赖，但每个位置有独立监督。
2. **推导题**：写出 CBOW 单个样本的负对数似然对 $h$ 的梯度，并说明为什么梯度对所有输出向量稠密。  
   *答案要点*：$\partial\ell/\partial h=\sum_v(p(v)-y_v)e'_v$；softmax 概率对所有 $v$ 非零，所以求和遍历全词表，代价 $\mathcal O(Vd)$。每个上下文词再分到 $1/|C|$。
3. **计算题**：在正文的四词 Huffman 树中，若 $s_0=0,s_1=-1,s_2=1$，求 $p(w_3\mid h)$ 与目标为 $w_3$ 时三个路径节点的梯度系数 $g_j$；四个叶子概率之和是多少？  
   *答案要点*：$p(w_3)=\sigma(0)\sigma(1)\sigma(1)\approx0.2673$（按“左=σ”计算时，根的右分支为 $\sigma(-0)=0.5$，$n_1$ 右为 $\sigma(1)=0.7311$，$n_2$ 左为 $\sigma(1)=0.7311$）；$g_0=0.5,g_1=0.2689,g_2=-0.2689$；叶子概率和为 1（精确值），近似求和因四舍五入为 1.0001。
4. **比较题**：层次 softmax 是“近似全 softmax”吗？它与全 softmax 在参数、概率和复杂度上分别有什么不同？  
   *答案要点*：不是；树诱导不同参数化，路径乘积对叶子精确归一化；全 softmax 有 $V$ 个输出向量、单次归一化；层次有 $V-1$ 个内部节点；复杂度平均 $\mathcal O(\log V d)$，最坏路径可能更长。
5. **设计题**：你在一个小领域语料（约 1000 万词）上训练词向量，验证集显示稀有词相似度较差。你会调整哪些因素？  
   *答案要点*：检查最小词频与稀有词覆盖；考虑 Skip-gram、较小窗口/动态窗口、更多维度或更多轮次（防过拟合）、高频词下采样（改善稀有词训练信号）、负采样/层次 softmax 选择；用多种子、多验证集与偏差审计；若 OOV 是主要问题，需子词表示（单元 5）。同时注意类比分数受模板、多答案、频率与偏见影响，不能只看单一评估分数下结论。

## 参考资料与覆盖检查

- Mikolov et al., *Efficient Estimation of Word Representations in Vector Space*（arXiv 2013）——CBOW、Skip-gram、窗口、维度与类比实验（[mikolov-2013-word2vec](source:mikolov-2013-word2vec)）。
- Mikolov et al., *Distributed Representations of Words and Phrases and their Compositionality*（NeurIPS 2013）——负采样、高频词下采样与短语向量（本单元仅用于边界与后续衔接）（[mikolov-2013-neg](source:mikolov-2013-neg)）。
- Stanford CS224N 课程材料——词向量、窗口、梯度与评估的教学梳理（[cs224n](source:cs224n)）。
- Levy & Goldberg, *Improving Distributional Similarity with Lessons Learned from Word Embeddings*（TACL 2015）——PPMI/SVD 与 SGNS 的统一、超参数与评估比较（[levy-goldberg-2015](source:levy-goldberg-2015)）。
- Bengio et al., *A Neural Probabilistic Language Model*（JMLR 2003）——分布式词表示与神经语言模型的先声（[bengio-2003](source:bengio-2003)）。

**覆盖检查。** 本单元对应知识数据的四个要点：① CBOW 与 Skip-gram 的目标函数和窗口——见“严格定义”“推导 1–2”与 CBOW 手算示例；② 层次 softmax：Huffman 树路径分解、$O(\log V)$ 的不同参数化，不是全 softmax 的无偏近似——见“推导 3–5”、四词 Huffman 示例与误区第 1–2 条；③ 词向量维度、窗口大小与训练语料影响——见“算法流程与复杂度”的超参数段落与误区第 5 条；④ 类比任务与几何性质的经验观察（存在偏置与评估噪声）——见“类比任务与几何性质”与误区第 4 条。与 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的边界是 PMI/PPMI/SVD 与 shifted PMI 的统一；与 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling) 的边界是 NEG/NCE、噪声分布与下采样公式；与 [GloVe、全局共现与上下文表示](unit:fnd.nlp.words.glove-contextual) 的边界是全局比值目标与上下文表示；与 [子词](unit:fnd.nlp.words.subword) 的边界是 OOV/形态表示。复核日期 2026-12-23。
