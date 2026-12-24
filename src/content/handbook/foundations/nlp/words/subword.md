---
uid: fnd.nlp.words.subword
kind: unit
title: 子词、fastText 与形态感知词表示
description: 讨论 OOV、形态丰富语言、字符 n-gram 与 fastText 哈希子词表示，比较形态组合方法，并划清与分词算法及上下文表示的边界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

词级嵌入有一个无法回避的假设：词表在训练前就已确定，每个词型对应一行向量。现实文本却不断产生新词：拼写变体、专名、新造词、借词、社交媒体缩写，以及形态丰富语言中的大量屈折与派生形式。按 Zipf 分布，绝大多数词在语料中只出现少数几次；如果每个词形都要独立学习向量，那么稀有词和**未登录词**（Out-of-Vocabulary, OOV）几乎得不到可靠表示，而且彼此形态相关的词（如 “unhappy” 与 “unhappiness”、“walk” 与 “walked”）也无法共享统计强度。

**子词表示**（subword representation）把词拆成比词更小的可共享单元：字符、字符 n-gram、词缀或词素片段。fastText 用字符 n-gram 的向量求和表示一个词，并通过哈希把大量 n-gram 压到固定数量的桶中；这样，即使某个词从未出现，只要它的字符 n-gram 在训练中见过，就能合成一个向量。另一条路线是**形态感知表示**：先做形态分割/词素分析，再学习词素向量与组合函数（如 Botha 与 Blunsom 的组合形态模型）。两者都试图回答：词的内部结构如何帮助表示与泛化？

需要先划清一个关键边界：本单元讨论的是**子词表示、OOV 与形态语义/评估**。BPE、WordPiece、Unigram、SentencePiece 等**分词算法**的推导、训练与实现属于 [分词算法](topic:core.token.algorithms)；现代 LLM 先把文本切成离散子词 token、再学习每个 token 的嵌入表，这与 fastText 的“字符 n-gram 连续向量求和”是不同层面的机制。本单元会说明二者的关系与边界，但不会重复推导分词算法。

学完本单元，你应能：

- 定义字符 n-gram 集合、fastText 的子词求和表示、哈希桶映射与子词 SGNS 目标；
- 推导共享桶向量如何接收梯度、为什么能表示 OOV，以及哈希碰撞与桶数 $B$ 的权衡；
- 区分 fastText 的隐式子词与形态分割/词素组合表示，说明组合性的条件与反例；
- 设计并解释 OOV、相似度、类比与下游任务中的子词评估，识别频率、碰撞、语言类型与偏差问题；
- 准确说出分词算法、子词表示与上下文表示的归属边界，不把 BPE 等算法误当作本单元的核心内容。

先修：[Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 与 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling) 的目标和梯度；[分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的相似度与评估思路。多语言与形态类型可参考 [语言类型学与多语言](unit:fnd.nlp.linguistics.typology-multilingual)；词表设计可参考 [词表](topic:core.token.vocab)。

## 先修与直觉：把词拆成可共享的片段

想象词 “unhappiness”。如果把它写成词素串

$$
\text{un} + \text{happy} + \text{ness},
$$

并且为 $\text{un}$、$\text{happy}$、$\text{ness}$ 分别学习向量，那么 “unhappy”“happiness”“unhappiness” 可以共享 “happy” 向量；“un-” 的否定前缀知识也可以迁移到 “unfair”“unable” 等词。另一种更“无监督”的做法是直接取字符 n-gram：给词的两端加上边界符号，记为 `<unhappiness>`，取出所有长度 3–6 的连续子串，例如 `<un`、`unh`、`hap`、`ppi`、`ness>` 等；每个子串向量相加得到词向量。这样不需要形态词典，也不依赖语言特定的分词规则，只要字符子串在训练中出现过，就能为未见词合成表示。

直觉上，子词表示有四个好处：

1. **共享统计强度**：稀有词、词形变化、派生词共享片段向量，缓解稀疏；
2. **OOV 表示**：未见词可以由其字符 n-gram 的已知桶向量合成；
3. **形态/正字相似性**：拼写相近、词缀相同的词在向量空间中更接近；
4. **哈希压缩**：通过把 n-gram 映射到固定数量桶，避免为语料中所有不同子串各存一行。

但直觉的边界同样重要。字符 n-gram 是**字符串片段**，不是语言学意义上的词素：`un` 在 “unhappiness” 中是否定前缀，在 “under” 中是普通字母序列；“her” 既是 “where/there” 的共享子串，也与 “hero” 相关，但这些相似性不一定对应语义。向量求和是**无序的袋**，不能表达片段顺序、否定或句法；哈希碰撞会把不相关子串混到同一桶；词形相似也不保证语义相似。因此子词表示缓解的是“未见词/稀有词如何有向量”的问题，而不是“语义理解”的全部。

## 严格定义、符号与假设

设词由字符序列组成，长度记为 $\ell$。为标记词边界，在词两端加上边界符号（例如 `<` 与 `>`，或 `<w>` 与 `</w>` 记号），得到长度 $\ell+2$ 的字符串 $\langle w\rangle$。给定子词长度范围 $1\le n_{\min}\le n_{\max}$，定义 $w$ 的**字符 n-gram 多重集（按位置列出，重复子串保留多次）**

$$
\mathcal G_w
=\bigl\{\,\langle w\rangle[i:i+n]\;:\;
n_{\min}\le n\le n_{\max},\ 0\le i\le \ell+2-n\,\bigr\},
$$

其中 $\langle w\rangle[i:i+n]$ 表示从位置 $i$ 开始、长度为 $n$ 的子串；这里的 $\mathcal G_w$ 按位置计数而非按不同字符串去重。原论文的典型设置是 $n_{\min}=3,n_{\max}=6$（[Bojanowski et al. 2017](source:fasttext-2016)）；也可以把整词本身作为一个特殊项纳入子词集合（不同实现/配置可能不同；本单元的核心公式以字符 n-gram 为主）。对长度为 $\ell$ 的词，长度为 $n$ 的 n-gram 个数为 $\max(0,\ell+2-n+1)$，因此总数为

$$
|\mathcal G_w|
=\sum_{n=n_{\min}}^{n_{\max}}\max\bigl(0,\ \ell+2-n+1\bigr).
$$

**定义（fastText 子词表示）。** 给定哈希桶数 $B$、哈希函数 $h:\text{string}\to\{0,\dots,B-1\}$，为每个桶学习向量 $z_b\in\mathbb R^d$。词 $w$ 的输入表示为

$$
u_w=\sum_{g\in\mathcal G_w} z_{h(g)}.
$$

（有些实现使用平均、或把整词向量/额外项加入求和；求和是最核心的共享机制，均值只对单个词缩放其向量范数，但因 $K_w$ 随词变化会改变词间相对尺度与 logit 尺度，并非全局统一缩放。若词表中有全词项，也可写成 $u_w=e_w+\sum_g z_{h(g)}$；本单元称包含字符 n-gram 的表示，不把“是否额外加全词向量”当作定义核心。）

**定义（子词 SGNS 目标）。** 给定正样本 $(w,c)$ 与负样本 $c_1,\dots,c_k\sim P_n$，令 $u_w$ 为上式，$v_c\in\mathbb R^d$ 为输出/上下文词向量（通常按词表学习，而不是按子词求和；具体以论文/实现为准），损失为

$$
\ell_{\text{sub}}(w,c)
=-\log\sigma(u_w^\top v_c)
-\sum_{i=1}^{k}\log\sigma(-u_w^\top v_{c_i}),
$$

对语料中的正样本对取平均并最小化。它与单元 3 的 NEG 目标形式相同，区别只在于输入表示 $u_w$ 由子词桶求和得到；因此梯度会通过 $\partial u_w/\partial z_b$ 回传到所有共享桶，见下一节。fastText 以 skip-gram 目标为核心并通常使用负采样训练；分层 softmax 也可作为实现选项，但本单元不重复其推导（见 [层次 softmax](unit:fnd.nlp.words.word2vec)）。

**定义（形态分割与组合表示）。** 设词 $w$ 被分割为词素序列 $m_1(w),\dots,m_K(w)$（分割可以来自人工形态标注、无监督分割器或模型学到的隐分割），词素向量为 $z_{m}\in\mathbb R^d$。组合表示一般写成

$$
u_w=\phi\bigl(z_{m_1(w)},\dots,z_{m_K(w)}\bigr),
$$

其中 $\phi$ 可以是求和/平均、仿射变换、逐元素乘法、张量积、RNN 或对数双线性组合。Botha 与 Blunsom（2014）的组合形态模型把词素表示与组合函数嵌入语言建模/词表示学习，代表“显式形态分割 + 学习组合”的路线（[Botha & Blunsom 2014](source:botha-blunsom-2014-morph)）；fastText 则不做显式分割，直接把所有字符 n-gram 当作隐式子词。前者更依赖分词/形态资源与语言知识，后者更语言无关、更简单。

**假设。** 子词方法假设：共享子串/词素能捕获有用的形态或正字规律；稀有词的表示可由见过的子词线性组合近似；哈希碰撞的干扰可控；词内顺序信息对目标任务不关键（或由 n-gram 长度局部保留）。它不假设子词相似等于语义相似，也不声称解决上下文多义；静态子词向量仍是一个词型一个向量。需要区分定义（n-gram 集合、求和、哈希）与经验规律（哪些 $n$、$B$、语言上效果好）。

| 符号 | 含义 | 说明 |
| --- | --- | --- |
| $\mathcal G_w$ | 词 $w$ 的字符 n-gram 集合 | 含边界符号、长度 $n_{\min}$–$n_{\max}$ |
| $B$ | 哈希桶数 | 典型百万量级；影响内存与碰撞 |
| $h(g)$ | 哈希桶编号 | $0,\dots,B-1$；不同 n-gram 可能碰撞 |
| $z_b$ | 桶向量 | 共享参数，输入侧；$\mathbb R^d$ |
| $u_w$ | 子词输入表示 | $\sum_{g\in\mathcal G_w}z_{h(g)}$，可含全词项 |
| $v_c$ | 输出/上下文词向量 | 通常按词表独立学习 |
| $K_w$ | $\vert \mathcal G_w\vert $ | 由词长与 n 范围决定 |
| $m_i(w)$ | 形态分割出的词素 | 仅形态组合路线；可监督/无监督 |

## 推导与机制：字符 n-gram、哈希与子词 SGNS

### 1. 为什么共享子词能帮助 OOV 与稀有词

字符 n-gram 来自词串本身，而不是“必须事先在词表里”。设词 $w$ 在训练语料中从未出现，但它的若干子串 $g\in\mathcal G_w$ 在其他词中出现过，那么这些子串对应的桶向量 $z_{h(g)}$ 已经被训练过。推理时计算

$$
u_w=\sum_{g\in\mathcal G_w}z_{h(g)}
$$

即可得到一个依赖已知子词的表示。若某个 $g$ 的所有哈希桶在训练中从未更新，则相关向量仍是初始化值（可能随机）；若字符本身是模型从未见过的文字/符号，则仍可能没有有意义的表示。因此子词表示是“**大幅缓解** OOV”，不是“消灭 OOV”；它对拼写变化、词缀变化和形态变体尤其有效，对全新文字系统或完全未见字符仍需字符/字节级模型、更大的字符覆盖或多语言联合训练。

对稀有词，子词共享还起到正则化作用：即使 “unhappiness” 只出现 2 次，它包含的 “happy” 相关 n-gram 可能在大量词中出现，梯度会通过共享桶累积，使向量不至于只由这 2 次不可靠的上下文决定。反过来，一个高频词的 n-gram 也会被稀有词共享，因此桶向量是多个词统计的折中，而不完全是单词专属。

### 2. 共享桶的梯度如何流动

设固定上下文 $c$ 与负样本后，损失 $\ell$ 对输入表示 $u_w$ 的梯度为（由单元 3 的 NEG 梯度）

$$
\frac{\partial \ell}{\partial u_w}
=\bigl(\sigma(u_w^\top v_c)-1\bigr)v_c
+\sum_{i=1}^{k}\sigma(u_w^\top v_{c_i})v_{c_i}.
$$

由于 $u_w=\sum_{g\in\mathcal G_w}z_{h(g)}$，对每个桶 $b$ 有

$$
\frac{\partial \ell}{\partial z_b}
=\sum_{g\in\mathcal G_w:\ h(g)=b}
\frac{\partial \ell}{\partial u_w}.
$$

如果同一个桶被词 $w$ 的多个 n-gram 命中（碰撞或重复子串），就按出现次数累加；一个桶 $b$ 还会收到来自所有包含它的词在各自上下文中的梯度。SGD 更新是

$$
z_b\leftarrow z_b-\eta\frac{\partial \ell}{\partial z_b}
\quad(\text{for samples containing }b).
$$

这解释了两个现象：

- **泛化**：训练中“unhappiness” 的梯度会同时更新 “happy”“happiness” 共享的桶，使未见词的相关子词向量受益；
- **干扰/碰撞**：若无关的 n-gram 被哈希到同一桶，它们的梯度相加，桶向量被迫折中，可能把一个词的信号泄露给另一个词。桶数 $B$ 越大，碰撞越少，但参数更多、每个桶被更新的次数可能更少（稀疏），内存与计算增加；桶数过小则碰撞严重。$B$ 是偏差—方差/内存权衡，不是“越大越好”的单调关系。

### 3. 哈希桶的碰撞与容量

若把全部不同 n-gram 直接分配独立向量，参数量约为 $G\times d$，其中 $G$ 是不同子串总数；在大型语料中 $G$ 可以远大于词表 $V$，内存不可行。哈希把 n-gram 映射到 $B$ 个桶，参数量降为 $B\times d$。若哈希近似均匀，桶内平均装载量为 $G/B$（期望意义下）；碰撞概率与 $G/B$ 同阶上升。原始 fastText 报告使用百万量级桶（如 $B=2\times10^6$）与 $n=3$–$6$ 的配置（[Bojanowski et al. 2017](source:fasttext-2016)）；实际选择应结合词表、语料规模、语言形态与内存预算。哈希函数不需要可逆，但必须固定并一致；训练与推理必须使用同一哈希与同一 $n_{\min},n_{\max}$ 设置，否则 OOV 表示会错位。

### 4. 与形态组合表示的关系

fastText 的子词是**无监督的字符片段**：它不保证子串对齐词素边界，也不知道 “un-” 是否是否定前缀。它通过大量 n-gram 的共享向量隐式捕捉词形规律，优点是语言无关、只需原始文本；缺点是可解释性弱、不能显式表达“词根 + 词缀”的组合结构，且字符 n-gram 求和会混合词内所有位置。

Botha 与 Blunsom 的路线显式引入**形态分割与组合函数**：把词表示为 $u_w=\phi(z_{m_1(w)},\dots,z_{m_K(w)})$，并在语言建模/词表示任务中学习。它的优势是可以用少量词素泛化到大量词形，尤其适合形态丰富语言与低资源场景；代价是需要形态分割（有监督或推断）、组合函数的假设与训练复杂度，而且形态分割本身可能歧义或与语义组合不一致。两条路线可以互补：fastText 适合无形态资源的语言/正字法变化；形态组合适合有分割或词素资源、需要显式泛化的场景。论文中的具体模型与实验设置应以原文为准（[Botha & Blunsom 2014](source:botha-blunsom-2014-morph)）。

## 算法流程与复杂度

```text
输入: 分词语料 D, 词表 V, 字符 n-gram 范围 [n_min, n_max],
      桶数 B, 哈希函数 h, 维度 d, 窗口 m, 负样本数 k,
      噪声分布 P_n, 学习率 η
1. 为词表每个词 w 预计算子词桶列表:
     <w> = 两端加边界符号的字符串
     G_w = 所有长度 n_min..n_max 的子串 (可选加入整词项)
     ids[w] = [h(g) mod B for g in G_w]
2. 初始化桶矩阵 Z ∈ R^{B×d} 与输出词向量矩阵 V_out ∈ R^{V×d}
3. for epoch:
     对每个中心位置 t 与上下文位置 j (|j|≤m, j≠0):
       w = w_t; c = w_{t+j}
       u = sum(Z[b] for b in ids[w])        // 子词求和
       s+ = u · V_out[c]; g+ = σ(s+) - 1
       对每个 b in ids[w]: Z[b] -= η g+ V_out[c]
       V_out[c] -= η g+ u
       for i = 1..k:
         c_i ~ P_n
         s_i = u · V_out[c_i]; g_i = σ(s_i)
         对每个 b in ids[w]: Z[b] -= η g_i V_out[c_i]
         V_out[c_i] -= η g_i u
4. 推理: 对任意词 w(含未见词):
     ids[w] = [h(g) mod B for g in G_w]
     u_w = sum(Z[b] for b in ids[w])
     可选 L2 归一化; 返回 u_w
```

**复杂度。** 设词 $w$ 的子词个数为 $K_w=|\mathcal G_w|$，平均上下文数为 $c\le2m$。预处理需要为词表中的词提取 n-gram 并计算哈希，约为 $\mathcal O(\sum_w K_w)$；按上面伪代码对每个正/负例直接散射更新桶时，每个训练对的时间为 $\mathcal O((k+1)K_w d)$（$k+1$ 次内积与 $K_w$ 个桶更新）；若先累加 $\partial\ell/\partial u_w$ 再一次性散射到桶，可优化为 $\mathcal O((K_w+k)d)$，每 token 约为 $\mathcal O(c(K_w+k)d)$；推理一个词为 $\mathcal O(K_w d)$。内存为 $\mathcal O((V+B)d)$（输入桶矩阵与输出词矩阵；若包含全词输入项再加 $Vd$）以及词到子词 ID 的存储。与 word2vec 的词级 SGNS（每对 $\mathcal O((1+k)d)$）相比，子词的开销来自 $K_w$：短词 $K_w$ 约十几（例如长度 5、$n=3$–$6$ 时为 14），长词或复合词可能更大；因此对长词/黏着语的效率与 $n_{\max}$ 设置需权衡。桶数 $B$ 通常远大于 $|V|$，内存与稀疏更新是主要工程约束；哈希计算与子词缓存可显著加速训练。

<figure class="theory-figure">
<svg viewBox="0 0 740 245" role="img" aria-labelledby="subword-fig-title subword-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="subword-fig-title">字符 n-gram 与 fastText 哈希桶表示</title>
<desc id="subword-fig-desc">词 where 加上边界符号后，产生长度 3 到 6 的字符 n-gram，例如 wh、her、ere、here 等；每个 n-gram 经哈希函数映射到 B 个桶中的一个，桶向量求和得到词向量。不同 n-gram 可能哈希碰撞到同一桶，共享参数导致梯度叠加。</desc>
<defs><marker id="sw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="15" y="85" width="130" height="55" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="80" y="106" text-anchor="middle">词: &lt;where&gt;</text>
<text x="80" y="126" text-anchor="middle">加边界符号</text>
<rect x="185" y="35" width="185" height="155" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="277" y="55" text-anchor="middle">长度 3–6 的字符 n-gram</text>
<text x="277" y="78" text-anchor="middle">&lt;wh, whe, her, ere, re&gt;</text>
<text x="277" y="99" text-anchor="middle">&lt;whe, wher, here, ere&gt;</text>
<text x="277" y="120" text-anchor="middle">&lt;wher, where, here&gt;</text>
<text x="277" y="141" text-anchor="middle">&lt;where, where&gt;</text>
<text x="277" y="165" text-anchor="middle">共 14 个 n-gram</text>
<rect x="415" y="50" width="145" height="125" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="487" y="72" text-anchor="middle">哈希到桶</text>
<text x="487" y="94" text-anchor="middle">h(g) mod B</text>
<text x="487" y="116" text-anchor="middle">B=2×10⁶ 量级</text>
<text x="487" y="138" text-anchor="middle">碰撞: 不同 g 共享桶</text>
<text x="487" y="160" text-anchor="middle">梯度叠加/干扰</text>
<rect x="600" y="80" width="125" height="65" rx="8" fill="#fdf3e8" stroke="#b7791f"/>
<text x="662" y="102" text-anchor="middle">u_w = Σ z_b</text>
<text x="662" y="122" text-anchor="middle">词向量</text>
<text x="662" y="140" text-anchor="middle">OOV 可合成</text>
<line x1="148" y1="112" x2="180" y2="112" stroke="#586779" stroke-width="1.8" marker-end="url(#sw-arrow)"/>
<line x1="373" y1="112" x2="410" y2="112" stroke="#586779" stroke-width="1.8" marker-end="url(#sw-arrow)"/>
<line x1="563" y1="112" x2="595" y2="112" stroke="#586779" stroke-width="1.8" marker-end="url(#sw-arrow)"/>
</g>
</svg>
<figcaption>

图 1：fastText 类子词表示的流程。字符 n-gram 经哈希映射到固定桶集合，桶向量求和得到输入词向量；碰撞会共享参数，因此桶数与哈希质量影响表示。

</figcaption>
</figure>

## 手算示例：字符 n-gram、共享相似度与形态组合

### 1. 两个词的字符 n-gram 与余弦

取 $n=3,4,5,6$，词 “where” 加边界符号后为 `<where>`（长度 7）。逐个长度列出子串：

| 长度 $n$ | “where” 的 n-gram | “there” 的 n-gram | 共享个数 |
| --- | --- | --- | --- |
| 3 | `<wh`, `whe`, `her`, `ere`, `re>` | `<th`, `the`, `her`, `ere`, `re>` | 3（`her`,`ere`,`re>`） |
| 4 | `<whe`, `wher`, `here`, `ere>` | `<the`, `ther`, `here`, `ere>` | 2（`here`,`ere>`） |
| 5 | `<wher`, `where`, `here>` | `<ther`, `there`, `here>` | 1（`here>`） |
| 6 | `<where`, `where>` | `<there`, `there>` | 0 |

每个词共有 $5+4+3+2=14$ 个 n-gram，共享 $3+2+1=6$ 个。假设没有哈希碰撞、每个 n-gram 对应一个独立的单位基向量（即词向量是子词集合的 0/1 指示向量），则两词余弦相似度为

$$
\cos(\text{where},\text{there})
=\frac{|\mathcal G_{\text{where}}\cap\mathcal G_{\text{there}}|}
{\sqrt{|\mathcal G_{\text{where}}|\,|\mathcal G_{\text{there}}|}}
=\frac{6}{\sqrt{14\cdot14}}
=\frac{6}{14}\approx0.4286.
$$

若还把整词作为一个特殊项加入，各自变为 15 项且整词项不共享，余弦为 $6/15=0.4$。这个例子说明：“where” 与 “there” 因为共享大量后缀 n-gram 而得到中等偏高的相似度；但它们在语义上并不相近。类似地，“where” 与 “apple” 没有长度 3–6 的共享 n-gram（在无哈希碰撞时余弦为 0），说明子词相似主要反映**正字/形态相似**，不等于语义相似。实际 fastText 的桶向量是学习出来的，数值会不同，但共享机制与这一几何直觉一致。

### 2. 哈希碰撞的数值直觉

设 $B$ 个桶、共有 $G$ 个不同 n-gram。若哈希近似均匀，每个桶平均承接 $G/B$ 个 n-gram。假设某语料有 $G=10^7$ 个不同 n-gram，而 $B=2\times10^6$，则平均每桶约 5 个不同 n-gram 共享一个向量；即使桶数很大，碰撞仍会发生，只是每个桶承载的预期数量下降。反过来，若把所有 n-gram 都分配唯一向量，就需要 $G\times d$ 的参数，内存可能不可行。这个粗略计算不是精确分布（真实哈希有聚集、词频与长度分布不均），但足以说明 $B$ 的权衡：**增大 $B$ 降低碰撞与干扰，却增加参数内存并使每个桶更稀疏；减小 $B$ 省内存但碰撞更严重**。实际 $B$ 需要实验选择。

也可以用一个小型碰撞例子理解梯度：若 `her` 与某个无关 n-gram（例如 `xyz`）被哈希到同一桶，那么训练 “where” 时对 `her` 的梯度也会更新 `xyz` 所在桶的同一向量，反之亦然；两个词的表示被人为耦合。手算时只需记住：**同一桶的所有子串共享参数、梯度相加**；这与前文推导的 $\partial\ell/\partial z_b$ 累加式一致。

### 3. 形态组合的玩具例子

考虑一个加性形态模型（仅为演示，不是 fastText 的实际输出）：设词素向量为

$$
z_{\text{un}}=\binom{0.1}{0},\quad
z_{\text{happy}}=\binom{0.5}{0.2},\quad
z_{\text{ness}}=\binom{0.05}{0.1}.
$$

若组合函数是简单求和，则

$$
u_{\text{unhappy}}=z_{\text{un}}+z_{\text{happy}}
=\binom{0.6}{0.2},
$$

$$
u_{\text{unhappiness}}=z_{\text{un}}+z_{\text{happy}}+z_{\text{ness}}
=\binom{0.65}{0.3}.
$$

计算余弦：

$$
\begin{aligned}
u_{\text{unhappy}}^\top u_{\text{unhappiness}}
&=0.6\times0.65+0.2\times0.3=0.39+0.06=0.45,\\
\|u_{\text{unhappy}}\|_2&=\sqrt{0.6^2+0.2^2}=\sqrt{0.40}\approx0.6325,\\
\|u_{\text{unhappiness}}\|_2&=\sqrt{0.65^2+0.3^2}=\sqrt{0.5125}\approx0.7159,\\
\cos&\approx\frac{0.45}{0.6325\times0.7159}\approx0.9939.
\end{aligned}
$$

共享词素使 “unhappy” 与 “unhappiness” 高度相似；同样，“happy”与“unhappy” 也会因共享 $z_{\text{happy}}$ 而相近。这个例子展示了形态组合的**可组合性**：由共享词素生成相关词形，对未见屈折形式尤其有用。但它同时暴露边界：

- 相似不等于意义相同；“unhappy” 与 “happy” 语义相反，简单加法没有编码否定，却被判为高相似；
- 词素向量必须来自正确的分割与学习，分词错误或词素多义会传播；
- 非组合性习语（如 “kick the bucket”）不能靠词素加法获得正确语义；
- Botha 与 Blunsom 的工作正是要学习更合适的组合函数与词素表示，而不是假定简单求和（[Botha & Blunsom 2014](source:botha-blunsom-2014-morph)）。

## 变体、比较与权衡

| 方法 | 最小单位/词表 | OOV 处理 | 形态利用 | 训练/推理成本 | 主要优点 | 主要局限 |
| --- | --- | --- | --- | --- | --- | --- |
| 词级 SGNS/GloVe | 词型 | 无（需要额外机制） | 无显式 | 低：$\mathcal O((1+k)d)$/对 | 简单、强基线；可解释词级 | 稀有词差；OOV 无向量；形态泛化弱 |
| fastText 子词 SGNS | 字符 n-gram 哈希桶 | 由已训练桶合成；未见字符仍有风险 | 隐式正字/形态 | 中：优化散射后 $\mathcal O((K_w+k)d)$/对（直接散射为 $(k+1)K_w d$）；内存 $(B+V)d$ | 无监督、语言无关；OOV 与形态变体友好；实现简单 | 哈希碰撞；无序求和；非真正形态分析；长词成本 |
| 形态分割+组合（Botha & Blunsom 路线） | 词素/形态片段 | 由词素组合泛化 | 显式分割与学习组合 | 依赖分割与模型；成本更高 | 可解释、可共享词素；适合形态丰富/低资源 | 需分割资源/推断；分割歧义；组合假设可能错 |
| BPE/WordPiece/Unigram/SentencePiece 分词 + token 嵌入 | 离散子词 token | 子词回退/字符回退（但依赖分词器） | 取决于分词器 | 分词算法与嵌入表；见 core.token | 固定词表、现代 LLM 标准流程 | 算法与训练在 [分词算法](topic:core.token.algorithms)；与连续子词求和不同；词表公平性问题 |
| 字节/动态分块模型 | 字节或动态 patch | 字符/字节级覆盖 | 取决于架构 | 通常更高或需特殊设计 | 规避固定分词器、开放词表 | 前沿探索，计算/效果权衡未定；见 [BLT](source:blt-2024) |

**评估如何做才可信。** 内在评估要区分词型相似度、类比与 OOV 子集（真正未见词、同形新组合、新字符），按频率与形态类型分层，固定相似度数据集、规范化与哈希配置，并报告置信区间；同时做下游任务对照与桶数/碰撞消融，避免把正字相似或频率共现误读为语义理解。

**fastText 关键设计变量与权衡。**

| 设计变量 | 常见设置 | 增大的影响 | 减小的风险/代价 |
| --- | --- | --- | --- |
| $n_{\min},n_{\max}$ | 原论文常用 3–6 | 覆盖更长片段/形态，但 $K_w$ 与内存增长，可能引入噪声 | 覆盖短词缀/字符；过小丢失结构 |
| 桶数 $B$ | 百万量级（原论文如 $2\times10^6$） | 碰撞减少、表示更精细；内存与稀疏更新成本增加 | 内存省，但碰撞干扰严重 |
| 哈希函数 | 固定、一致的 hash | 分布均匀则碰撞少；不一致导致训练/推理错位 | 实现必须可复现、跨进程一致（注意随机种子/语言） |
| 求和/平均 | 求和为主，均值按 $K_w$ 缩放 | 均值控制范数，但因 $K_w$ 随词变化而改变词间相对尺度与 logit 尺度 | 求和保留更多信号但范数随 $K_w$ 增长 |
| 是否含整词项 | 不同实现可选 | 增强整词信息，参数增加 | 必须与推理一致；不改变 OOV 组合逻辑 |
| 负采样/下采样 | SGNS + 噪声/子采样 | 目标与频率权衡见单元 3 | 子词共享与采样交互，需按语料调参 |

**与分词算法的边界。** BPE、WordPiece、Unigram、SentencePiece 等算法把文本切分成**离散的子词 token 序列**，并据此构建固定词表；它们的合并/分割目标、训练算法、子词正则化与实现推导归 [分词算法](topic:core.token.algorithms)。fastText 则保留原始词（或空白切分后的词），为每个词动态计算字符 n-gram 桶向量求和；它不改变下游 token 序列长度，也没有 BPE 的合并表。现代 LLM 通常是“分词器切分 → token 嵌入表查表 → 上下文编码器”，子词是离散词表单位；fastText 是“字符片段连续向量求和”的词表示。二者都叫“subword”，但层次不同。Mielke 等人的综述从历史角度梳理了词/字符/子词开放词表建模与分词，可用于理解这一分工（[Mielke et al. 2021](source:mielke-2021-tokenization)，预印本综述）。

## 成立条件、反例、误区与局限

1. **“fastText 理解了形态。”** 不成立。字符 n-gram 是正字片段，不保证对齐词素边界；`un` 在 “unhappiness” 与 “under” 中语义不同，`her` 在 “where”“there”“hero” 中也不是同一词素。fastText 受益于共享字符串，但不会输出形态分割或词素义项；它是无监督子词表示，不是形态分析器。形态学解释需要显式分割/组合模型或语言学评估。
2. **“子词彻底解决 OOV。”** 只能缓解。未见词若包含已训练的 n-gram 桶可得到向量；若新词包含从未见过的字符/脚本、或所有相关桶都未训练、或哈希碰撞严重，表示仍可能不可靠。OOV 评估必须区分“同形新组合”“新字符”“新语言/新领域”；对没有空格的语言，还需要分词预处理（见 [分词算法](topic:core.token.algorithms) 与 [类型学](unit:fnd.nlp.linguistics.typology-multilingual)）。
3. **“桶数越大、n 范围越宽越好。”** 不是单调关系。增大 $B$ 减少碰撞但增加参数与稀疏更新；增大 $n_{\max}$ 覆盖更长片段但增加 $K_w$ 与噪声；不同语言/词长/语料规模的最优配置不同。原论文的 3–6 与百万级桶是实验配置，不是普适定理。
4. **“子词向量求和就是语义组合。”** 求和是交换的袋模型，没有词序、否定、句法或组合函数；`unhappy` 与 `happy` 在玩具加性模型中可以高度相似，尽管语义相反。Botha 与 Blunsom 需要学习组合函数与词素表示，而不是假定简单和；LLM 中的子词组合性也仍需实证研究（见前沿 [Peng et al. 2025](source:subword-compositionality-2025)）。
5. **“BPE/WordPiece/Unigram/SentencePiece 的推导属于本单元。”** 归属错误。它们是分词算法/词表构建方法，其合并、概率分割、正则化与实现属于 [分词算法](topic:core.token.algorithms)；现代 LLM 的 token 嵌入属于 [token 嵌入](topic:core.token.embedding)。本单元只讲子词/形态感知的**词表示**、OOV 与评估边界；不要把 fastText 的字符 n-gram 求和与 BPE 的离散切分混为一谈。
6. **“子词在内在相似度/类比上变好，就一定在下游任务变好。”** 内在评估（词相似度、类比）与下游任务的相关性并不稳定；OOV 测试集可能包含训练集泄漏、频率偏差、语言类型偏差；哈希碰撞和 $n$ 选择会改变排名；应报告频率分层、OOV 类型、多语言/多领域结果、显著性，并区分“正字相似”与“语义相似”。
7. **“子词表示能替代上下文表示，或静态子词已经没有歧义。”** 两者不同层：fastText 仍是静态词型向量，不能根据句子区分 bank 的河岸/银行义；ELMo/BERT 等上下文表示按 token 出现生成向量（见 [GloVe 与上下文过渡](unit:fnd.nlp.words.glove-contextual)）。现代上下文模型常用子词分词/嵌入层，但它们的上下文编码与 fastText 的静态子词求和不是同一机制。
8. **“子词表示天然公平/多语言友好。”** 不一定。分词器/词表在不同文字系统与语言间的分配、字节回退、桶碰撞、训练语料中高资源语言的主导都会造成覆盖与性能差异；需要按语言、文字、形态类型与资源水平评估（参见 [词表](topic:core.token.vocab) 与 [低资源与偏差](unit:fnd.nlp.linguistics.bias-low-resource)）。

## 前沿与开放问题

子词表示与分词在 LLM 时代重新成为热点：离散 token 的选择、子词组合能力与词表规模都影响模型。以下为核验来源中的代表工作：

- **LLM 的子词组合性。** 2025 年 EMNLP 主会论文 [Peng, Chai & Søgaard 2025](source:subword-compositionality-2025)（同行评议）研究大语言模型如何把子词表示组合为词级与语义表示。它把 Botha & Blunsom 时代的组合形态问题推进到上下文 LLM：模型能否从子词片段组合出未见词/复合词的语义，是否依赖分词器与语言，仍是开放问题。阅读该文时要注意其任务、模型与指标设定，不能把单一模型结果外推为所有 LLM 的规律。
- **分词不只是压缩。** EMNLP 2024 同行评议工作 [Schmidt et al. 2024](source:tokenization-compression-2024) 比较不同分词器与压缩率，并讨论分词对下游的影响。它提示我们：分词器选择不能只看 token 数或压缩率；词表、预分词与子词粒度会独立影响模型，具体结论需结合其数据与实验条件。
- **无固定分词器的字节/动态分块路线。** 2024 年预印本 [Pagnoni et al. 2024](source:blt-2024) 的 Byte Latent Transformer 探索动态字节分块、无需固定分词器的架构。这类工作试图从架构层面绕开“先定词表再学习”的限制，但仍处于早期，效率、可扩展性与和现有子词表示的比较尚待更多验证。

相关开放问题：什么粒度的子词最适合表示与生成？字符 n-gram 哈希与学习型分词/形态分割如何取舍？如何在低资源与形态丰富语言中避免分词器偏差？LLM 的子词组合能力是否与其分词器、词表规模、预训练目标有关？词表规模如何与模型/数据规模联合扩展（可参考 sources 中的 [词表缩放](source:vocab-scaling-2024) 预印本）？以及如何设计能区分正字相似、形态泛化与真实语义理解的评估。分词算法的细节请进入 [分词算法](topic:core.token.algorithms)；上下文表示与预训练目标请进入 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)。

## 自测与面试追问

1. **计算题**：取 $n=3,4,5$，写出 “where” 和 “there” 在边界符号下的字符 n-gram，列出共享项并计算无碰撞 0/1 表示的余弦相似度。  
   *答案要点*：3-gram 共享 `her`,`ere`,`re>`（3 个）；4-gram 共享 `here`,`ere>`（2 个）；5-gram 共享 `here>`（1 个）；总各 $5+4+3=12$ 个、共享 6 个，余弦 $6/12=0.5$（若包含 6-gram 则各 14 个、共享仍 6 个，余弦 $6/14\approx0.4286$）。要点：这是正字相似，不是语义相似。
2. **概念题**：fastText 如何为 OOV 词产生向量？哈希桶数 $B$ 增大或减小会怎样影响表示与成本？  
   *答案要点*：对词加边界符号，提取字符 n-gram，经哈希映射到桶，求和已训练桶向量；未见词可由共享子词合成。$B$ 大减少碰撞但参数/内存更大、桶更稀疏；$B$ 小省内存但碰撞干扰与梯度耦合更严重；未见字符/未训练桶仍可能失败。
3. **对比题**：fastText 与 Botha–Blunsom 的形态组合表示分别如何利用词内部结构？各自适合什么场景与失效条件？  
   *答案要点*：fastText 无监督字符 n-gram 求和，语言无关、实现简单，适合正字/形态变体与 OOV，但不做形态分割、求和无序、碰撞；Botha–Blunsom 显式分割词素并学习组合函数，可解释、适合形态丰富/低资源，但依赖分割与组合假设、可能有分割歧义。两者都不是语义万能。
4. **概念/评估题**：为什么“子词向量求和是语义组合”不成立？请给出一个反例，并说明子词组合性研究（如 Peng et al. 2025）在问什么。  
   *答案要点*：求和是交换袋，无法表达否定/顺序/句法；“unhappy”与“happy”共享词素而语义相反，简单加性相似度高；Botha–Blunsom 需学习组合函数；Peng et al. 2025（EMNLP 2025，同行评议）研究 LLM 如何从子词组合词级/语义表示，问题包括分词器/语言依赖、组合泛化与评估，结果需按论文条件解读，不能当作定论。
5. **设计/边界题**：为一个形态丰富、低资源、使用非拉丁文字的语言设计词表示；你会选 fastText 字符 n-gram、形态分割组合，还是先训练 BPE 分词器再训练嵌入？请说明边界、成本与评估。  
   *答案要点*：若只有原始文本且字符 n-gram 可覆盖，fastText 语言无关、可给 OOV 向量，先作为强基线；若有形态资源/分割器且目标形态泛化，可尝试词素组合并比较；若下游是 LLM/现代 Transformer，分词器（BPE/WordPiece/Unigram/SentencePiece 等，归 core.token.algorithms）与词表设计是另一层，需评估 token 覆盖、压缩、字符回退与公平性。评估要按词频、形态类型、真正 OOV 与下游任务分层，并报告哈希/词表/预处理；避免只看内在相似度。

## 参考资料与覆盖检查

- Bojanowski, Grave, Joulin & Mikolov, *Enriching Word Vectors with Subword Information*（TACL 2017）——fastText 字符 n-gram、哈希桶与子词 skip-gram（[fasttext-2016](source:fasttext-2016)）。
- Botha & Blunsom, *Compositional Morphology for Word Representations and Language Modelling*（ICML 2014）——形态分割、词素组合与词表示/语言模型（[botha-blunsom-2014-morph](source:botha-blunsom-2014-morph)）。
- Mielke et al., *Between words and characters: A Brief History of Open-Vocabulary Modeling and Tokenization in NLP*（arXiv 2021，综述预印本）——词/字符/子词开放词表建模历史与边界（[mielke-2021-tokenization](source:mielke-2021-tokenization)）。
- Peng, Chai & Søgaard, *Understanding Subword Compositionality of Large Language Models*（EMNLP 2025 Main）——LLM 子词组合性（[subword-compositionality-2025](source:subword-compositionality-2025)）。
- Schmidt et al., *Tokenization Is More Than Compression*（EMNLP 2024，同行评议）——分词器、压缩率与下游影响（[tokenization-compression-2024](source:tokenization-compression-2024)）。

**覆盖检查。** 本单元覆盖知识数据的五个要点：① OOV、罕见词与形态丰富语言的表示问题——见“问题动机与学习目标”“先修与直觉”与误区第 2、8 条；② 字符 n-gram、fastText 的 hashing/bucket 与 skip-gram 子词目标——见“严格定义”“推导 1–3”、伪代码、字符 n-gram 手算与碰撞讨论；③ 形态分割/组合表示与子词组合性——见“推导 4”、形态加性手算、比较表与误区第 4 条；④ 子词表示的 OOV/相似度/类比评估与偏差——见“变体、比较与权衡”中的评估讨论、误区第 6 条与自测题；⑤ 分词算法边界：BPE/WordPiece/Unigram/子词正则归 [分词算法](topic:core.token.algorithms)——见“唯一归属”式段落、比较表与误区第 5 条。与 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的边界是 PMI/PPMI/SVD；与 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec)、[负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling) 的边界是目标函数与训练技巧；与 [GloVe、全局共现与上下文表示的过渡](unit:fnd.nlp.words.glove-contextual) 的边界是静态向量与上下文表示；本单元只讲子词/形态感知词表示、OOV 与评估边界。复核日期 2026-12-23。
