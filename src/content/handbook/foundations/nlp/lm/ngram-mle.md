---
uid: fnd.nlp.lm.ngram-mle
kind: unit
title: n-gram 语言模型与极大似然
description: 从链式法则与马尔可夫假设推导 n-gram 计数极大似然，解释参数爆炸、零概率与 Zipf 稀疏，并准确区分困惑度、交叉熵、熵率与 bits/token。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

一个语言模型要回答：文本序列 $w_{1:T}=w_1w_2\cdots w_T$ 出现的概率是多少？如果直接为每个可能的句子存一个概率，长度为 $T$、词表大小为 $V$ 的句子空间有 $V^T$ 个元素，哪怕 $V=10^4$、$T=10$ 也远超任何语料和内存。链式法则把联合分布精确地写成条件分布之积，但条件本身仍依赖整个前缀 $w_{1:t-1}$，需要估计的上下文种类仍然爆炸。**n-gram 模型的核心动作是用最近 $n-1$ 个词近似整个历史**，从而把“语言模型”变成“计数与除法”。历史上，n-gram 模型在 20 世纪 80—90 年代的语音识别、拼写纠错与统计机器翻译中成为标准组件，并借信息论中的熵与交叉熵建立了语言模型评估传统（教材脉络见 [slp3](source:slp3)）。

这一动作带来了可计算的统计 baseline，也制造了后续所有单元要处理的核心矛盾：计数表里绝大多数格子是零，语料中没见过的 n-gram 在测试时会让整句概率变成零，模型对词的组合泛化能力几乎为零。平滑单元正是为这些零格子分配概率；神经语言模型则用共享的分布式参数取代离散计数表。本单元结束时，你应能：

- 从条件概率链式法则推导 n-gram 近似与计数极大似然估计，写清边界符号与计数口径；
- 计算参数规模并用量级论证“阶数越高、估计越稀疏”，解释 Zipf 分布与零概率的必然性；
- 准确写出困惑度 $\mathrm{PPL}=\exp(-T^{-1}\sum_t\ln p(w_t\mid w_{<t}))$，说明它等于交叉熵的指数，而不是天然的平均分支因子；
- 区分逐 token 负对数似然、交叉熵、熵率、bits/token 与 bits-per-byte，判断两个困惑度数值能否比较；
- 识别“训练困惑度越低越好”“高阶总比低阶好”“Markov 假设就是语言的一阶 Markov 性”等常见误区。

## 先修、直觉与适用边界

先修来自两方面。概率侧需要 [概率论与统计推断](topic:fnd.math.probability) 中的条件概率、链式法则、期望与极大似然，尤其是 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)；信息侧需要 [信息论与熵](topic:fnd.math.information) 中的熵、交叉熵、KL 散度与编码长度，尤其是 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) 与 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)。

**直觉图像：滑动窗口里的“下一词投票”。** 把语料看成很长的词序列，每遇到一个历史 $h$，就记录它后面跟了哪些词。估计 $p(w\mid h)$ 时，直接数“历史 $h$ 之后出现的词里，$w$ 占多少比例”。二元模型只看前一个词，三元模型看前两个词；上下文越长，窗口越精确，但能凑够统计量的窗口越少。下图左侧画出截断窗口，右侧画出 Zipf 曲线：少数高频词占据大量计数，长尾词只出现一两次，而 n-gram 的尾部比词本身更重。

<figure class="theory-figure">
<svg viewBox="0 0 700 230" role="img" aria-labelledby="ng-title ng-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ng-title">n-gram 截断窗口与 Zipf 长尾</title>
<desc id="ng-desc">左图展示序列中预测下一个词时只使用最近 n-1 个词的窗口；右图展示 Zipf 曲线，排名靠前的少数 n-gram 频次极高，大量 n-gram 只出现一次或零次。</desc>
<g font-family="sans-serif" fill="#152234" font-size="13">
<rect x="20" y="55" width="44" height="34" rx="5" fill="#eef2f7" stroke="#8aa0b3"/>
<rect x="64" y="55" width="44" height="34" rx="5" fill="#eef2f7" stroke="#8aa0b3"/>
<rect x="108" y="55" width="44" height="34" rx="5" fill="#eef2f7" stroke="#8aa0b3"/>
<rect x="152" y="55" width="44" height="34" rx="5" fill="#eaf2f0" stroke="#057465"/>
<rect x="196" y="55" width="44" height="34" rx="5" fill="#eaf2f0" stroke="#057465"/>
<rect x="240" y="55" width="44" height="34" rx="5" fill="#f2ece2" stroke="#9a6b2f"/>
<text x="42" y="78" text-anchor="middle">w₁</text>
<text x="86" y="78" text-anchor="middle">w₂</text>
<text x="130" y="78" text-anchor="middle">w₃</text>
<text x="174" y="78" text-anchor="middle">w₄</text>
<text x="218" y="78" text-anchor="middle">w₅</text>
<text x="262" y="78" text-anchor="middle">w₆</text>
<text x="130" y="34" text-anchor="middle">完整历史 w₁…w₅</text>
<text x="207" y="118" text-anchor="middle" fill="#057465">n−1 个词的窗口</text>
<text x="262" y="118" text-anchor="middle" fill="#9a6b2f">要预测的词</text>
</g>
<g fill="none" stroke="#4f6b8a" stroke-width="2">
<line x1="420" y1="160" x2="660" y2="160"/>
<line x1="420" y1="160" x2="420" y2="35"/>
<path d="M426 52 C 470 70, 500 110, 570 142 C 600 150, 630 155, 655 157" stroke="#9a6b2f" stroke-width="2.4"/>
</g>
<g font-family="sans-serif" fill="#152234" font-size="12">
<text x="419" y="178">排名 r（对数近似线性）</text>
<text x="425" y="28">频次</text>
<text x="470" y="92">少数高频事件</text>
<text x="545" y="135">长尾：大量事件 c=1 或 0</text>
</g>
</svg>
<figcaption>

图 1：左图是 n=3 时用 w4、w5 预测 w6 的截断窗口；右图为 Zipf 型频次分布示意，长尾中的未见事件正是零概率的来源。

</figcaption>
</figure>

直觉的适用边界必须一开始就说明：**Markov 假设是建模近似，不是关于自然语言的经验事实。** 它断言给定最近 $n-1$ 个词后，更早的历史不再提供信息。对于局部搭配（如“New York”），这个近似很有效；对于主谓一致、指代消解、话题延续和远距离句法依存，它显然不成立。n-gram 模型用参数数量换取统计可行性，但代价是表达能力被固定在有限窗口内。

## 定义、符号与马尔可夫假设

设词表为 $V$，语料中的一个句子（词序列）为 $w_{1:T}=(w_1,\dots,w_T)$，其中 $w_t\in V$，并在序列开头补齐 $n-1$ 个起始符 $\texttt{<s>}$，末尾加一个结束符 $\texttt{</s>}$。若 $V$ 含 $|V|$ 个符号（普通词与结束符 $\texttt{</s>}$），则预测位置共有 $T$ 个（$T$ 是计入结束符、不计起始符的 token 数）。

**定义（链式法则与 n-gram 近似）。** 对任意联合分布，链式法则给出

$$
P(w_{1:T})=\prod_{t=1}^{T}P(w_t\mid w_{1:t-1}),
$$

其中 $w_{1:0}$ 为空。$n$-gram 语言模型（$n\ge 1$，$n=1$ 为 unigram，$n=2$ 为 bigram，$n=3$ 为 trigram）假设

$$
P(w_t\mid w_{1:t-1})\approx P(w_t\mid w_{t-n+1:t-1}),
$$

即第 $t$ 个词只依赖前 $n-1$ 个词。等价地，对每个长度至少为 $n$ 的上下文历史 $h=w_{t-n+1:t-1}$，定义条件分布 $p(\cdot\mid h)$，并令

$$
P_{\text{ngram}}(w_{1:T})=\prod_{t=1}^{T}p(w_t\mid w_{t-n+1:t-1}).
$$

**假设与成立条件。** 上式是一个**模型定义**，不是从任何分布推导出的恒等式；它要求：① 同分布假设——测试文本与训练语料来自同一分布；② 有限词表——测试词都在训练词表或映射到 `<UNK>`；③ 条件独立性——给定窗口后，更早历史被丢弃；④ 参数跨上下文共享——同一 $n$-gram 在所有出现位置使用同一条件分布。若语料有句子边界，还需在句首/句尾补齐符号，否则会把跨句依赖误当作句内依赖。

**计数记号。** 对语料 $\mathcal D$，记 $c(h)$ 为历史 $h$ 出现的次数，$c(h,w)$ 为 $n$-gram $hw$ 出现的次数；显然 $c(h)=\sum_{w}c(h,w)$。极大似然估计（maximum likelihood estimation, MLE）为

$$
\widehat p_{\mathrm{MLE}}(w\mid h)=\frac{c(h,w)}{c(h)}.
$$

当 $c(h)=0$ 时估计未定义；当 $c(h)>0$ 但 $c(h,w)=0$ 时估计恰为零。这两个情况是后面所有麻烦的根源。

## 推导：从链式法则到计数极大似然

### 1. 精确分解与截断误差的来源

链式法则由反复使用条件概率定义得到，对任何离散分布精确成立：

$$
P(w_{1:T})=P(w_1)\,P(w_2\mid w_1)\cdots P(w_T\mid w_{1:T-1}).
$$

n-gram 近似在第 $t$ 步用 $P(w_t\mid w_{t-n+1:t-1})$ 替换 $P(w_t\mid w_{1:t-1})$。两者的差可写成 KL 散度：

$$
D_{\mathrm{KL}}\!\left(P(w_t\mid w_{1:t-1})\,\|\,P(w_t\mid w_{t-n+1:t-1})\right)
=\mathbb E_{w_{1:t-1}}\!\left[\sum_{w_t\in V}P(w_t\mid w_{1:t-1})\log\frac{P(w_t\mid w_{1:t-1})}{P(w_t\mid w_{t-n+1:t-1})}\right].
$$

它度量“丢掉更早历史”损失了多少信息。这个量无法用有限语料直接估计，只能通过比较不同 $n$ 的验证集似然间接观察；它也不是零，正是模型偏差（bias）的来源。注意到若语言真是 $n-1$ 阶 Markov 过程，则该 KL 为零；自然语言不是。

### 2. 计数 MLE 的完整推导

固定每个历史 $h$，把所有以 $h$ 结尾的上下文位置收集起来，记下一个词为 $w$ 的次数为 $c(h,w)$。在该历史下，$p(\cdot\mid h)$ 是一组需满足 $\sum_{w}p(w\mid h)=1$ 的分布参数。对数似然分解为各历史之和：

$$
\ell=\sum_{h}\sum_{w\in V}c(h,w)\ln p(w\mid h).
$$

对每个 $h$ 引入拉格朗日乘子 $\lambda_h$，最大化

$$
\mathcal L=\sum_{h}\left[\sum_w c(h,w)\ln p(w\mid h)-\lambda_h\left(\sum_w p(w\mid h)-1\right)\right].
$$

对 $p(w\mid h)$ 求偏导并令其为零：

$$
\frac{c(h,w)}{p(w\mid h)}-\lambda_h=0
\quad\Longrightarrow\quad
p(w\mid h)=\frac{c(h,w)}{\lambda_h}.
$$

两边对 $w$ 求和并利用约束 $\sum_w p(w\mid h)=1$：

$$
1=\frac{\sum_w c(h,w)}{\lambda_h}=\frac{c(h)}{\lambda_h}
\quad\Longrightarrow\quad
\lambda_h=c(h).
$$

代回即得 $\widehat p_{\mathrm{MLE}}(w\mid h)=c(h,w)/c(h)$。这个推导同时说明了三点：① 每个历史的条件分布独立地、闭式地估计；② 若把所有 $V$ 个词都显式存放，则每个历史的参数总数是 $V-1$，但 MLE 只在观测到的 $w$ 上非零；③ 如果某些 $w$ 的计数为零，MLE 必然给它们零概率——这不是实现 bug，而是最大似然在有限样本下的极限行为。

### 3. 参数规模爆炸与数据稀疏

若显式存储所有可能 $n$-gram，阶数为 $n$ 的模型共有 $V^n$ 个可能的 $n$-gram 表项（$n-1$ 个上下文词加 1 个预测词），每个历史有 $V-1$ 个独立参数，故独立参数为 $V^{n-1}(V-1)$；从 1 阶到 $n$ 阶的表项总数为

$$
\sum_{k=1}^{n}V^k=\frac{V^{n+1}-V}{V-1}\quad(V>1),
$$

对应独立参数总数为 $V^n-1$（计入每个历史概率和为 1 的约束）。

取 $V=50{,}000$：unigram 有 $5\times 10^4$ 个表项，bigram 有 $2.5\times 10^9$ 个，trigram 有 $1.25\times 10^{14}$ 个；若 $n=4$ 则达到 $6.25\times 10^{18}$。实际实现只保存训练中出现的非零计数并用哈希表，但存储压缩不等于可估计：一个 $N=10^9$ token 的语料，trigram 的可能类型数是 $1.25\times 10^{14}$，训练中出现过的 trigram 类型数至多 $N$（忽略重复），绝大多数类型在训练中从未出现。即使把所有阶的参数都计入，参数数随 $n$ 指数增长，而可用训练 token 只有线性增长——**每个参数平均对应的数据随阶数升高指数下降**。

用“每个历史平均能观察到多少次”做一个粗略量级估算：若词表 $V=10^4$，trigram 上下文有 $V^2=10^8$ 种；语料只有 $10^8$ 个 token 时，平均每个上下文只有一次观测，绝大多数上下文一次也看不到。即便只看训练集出现过的上下文，平均计数也常是 1—2，MLE 给出的概率估计方差极大。这就是**数据稀疏（data sparsity）**：不是语料绝对太小，而是模型划分的“上下文格子”太多。

### 4. Zipf 分布、零概率与未见事件

Zipf 定律是经验规律（不同语料、语言、分词方式下指数会偏离，不是普遍定理）：把词按频次从高到低排序，第 $r$ 名的频次近似满足

$$
f(r)\propto\frac{1}{r^{s}},\qquad s\approx 1.
$$

它意味着频次分布是重尾的：少数高频词占大量 token，大量词类只出现一次。对 n-gram 而言尾部更重，因为组合空间更大、长尾更平。设 $N_1$ 为在训练语料中恰好出现一次的 n-gram 类型数，$N$ 为 n-gram token 总数。Good-Turing 估计给出一个经典结论：**训练样本中未出现类型的总概率质量约为 $N_1/N$**（推导见 [平滑方法：Add-k、Good-Turing 与 Kneser-Ney](unit:fnd.nlp.lm.smoothing)）。对稀疏 n-gram，$N_1/N$ 可以达到 0.1—0.3 甚至更高，这意味着测试时很大一部分概率落在训练中从未见过的 n-gram 上。

若测试句包含任意一个训练中零计数的 n-gram，MLE 给该句概率 $0$，其负对数似然为 $+\infty$，困惑度也为 $+\infty$。这不是“偶发异常”，而是必然：测试句长度 $T$ 越大、n 越高，碰到零计数的概率快速上升。平滑（单元 2）正是把一部分质量从已见事件转移给未见事件；神经语言模型（单元 5）则通过学习连续表示，让相似上下文共享统计强度，从源头缓解离散格子过细的问题。

## 算法、机制与复杂度

下面给出 n-gram 训练、估计与评估的基本流程（不含平滑）。实际系统会在查询时对未见 n-gram 回退或插值，下一单元展开。

```text
输入: 分词语料 D（若干句子）, 阶数 n, 词表 V（含 <UNK>, </s>）
输出: 计数表 count[h][w] 与历史总计 total[h]

for sentence in D:
    在句首补 n-1 个 <s>, 句尾补 </s>
    T = 预测位置数（不含 <s>, 含 </s>）
    for t = n to T+n-1:
        h = (w[t-n+1], ..., w[t-1])          # n-1 个词
        count[h][w[t]] += 1
        total[h] += 1

估计:
    for each h with total[h] > 0:
        P[w|h] = count[h][w] / total[h]      # 未出现的 w 取 0

评估（在验证/测试集上）:
    NLL = 0; N = 0
    for 每个预测位置 (h, w):
        NLL += -ln P[w|h]
        N += 1
    CE = NLL / N                             # nats/token
    PPL = exp(CE)                            # 若 P[w|h]=0 则 CE=+∞
```

**复杂度与数值注意。** 设训练预测位置数为 $N_{\text{train}}$，查询位置数为 $N$。训练和评估的时间都是 $\mathcal O(N)$（哈希表查询期望 $\mathcal O(1)$），空间为 $\mathcal O(\#\text{观测到的 n-gram 类型})$，最坏情况 $\mathcal O(V^n)$。构建哈希表时键的设计要避免字符串拼接误差，并保留 `<s>` 位置信息。计算 NLL 时使用对数域，逐个概率相乘会在长文本上下溢；不要在概率空间先算整句乘积再取对数。若出现零概率，应显式记录未命中历史并报告无效的困惑度，而不是把 $\log 0$ 当成极小常数掩盖问题。

与后续单元的接口：本单元的计数表 $\texttt{count}$、$\texttt{total}$ 以及“$\widehat p_{\mathrm{MLE}}$ 在未观测处为零”的结论，就是平滑单元的输入；评估口径（同一测试集、同一词表、同一分词、是否计入句末符号）则决定下一单元中所有平滑方法的困惑度比较是否公平。

## 手算示例：小语料上的二元计数、似然与困惑度

考虑只有三条短句的玩具语料，其中 `<s>` 为句首、`</s>` 为句尾：

```text
S1: <s> a b </s>
S2: <s> a c </s>
S3: <s> b c </s>
```

预测词表为 $\{a,b,c,\texttt{</s>}\}$，共 $V=4$ 个可预测符号。每句有 3 个预测位置（$a/b/\texttt{</s>}$ 等），总预测 token 数 $N=9$。统计 bigram 计数，得到下表（行是历史 $h$，列是下一个词）：

| 历史 h | $a$ | $b$ | $c$ | `</s>` | $c(h)$ |
| --- | ---: | ---: | ---: | ---: | ---: |
| `<s>` | 2 | 1 | 0 | 0 | 3 |
| $a$ | 0 | 1 | 1 | 0 | 2 |
| $b$ | 0 | 0 | 1 | 1 | 2 |
| $c$ | 0 | 0 | 0 | 2 | 2 |

由计数 MLE，各条件概率为：

$$
\begin{aligned}
&p(a\mid\texttt{<s>})=\tfrac23,\quad p(b\mid\texttt{<s>})=\tfrac13;\\
&p(b\mid a)=p(c\mid a)=\tfrac12;\\
&p(c\mid b)=p(\texttt{</s>}\mid b)=\tfrac12;\\
&p(\texttt{</s>}\mid c)=1;
\end{aligned}
$$

其余条目均为 0。三句在训练集上的概率分别是：

$$
P(S_1)=\frac23\cdot\frac12\cdot\frac12=\frac16,\quad
P(S_2)=\frac23\cdot\frac12\cdot 1=\frac13,\quad
P(S_3)=\frac13\cdot\frac12\cdot 1=\frac16.
$$

联合概率 $P(S_1)P(S_2)P(S_3)=\frac16\cdot\frac13\cdot\frac16=\frac{1}{108}$。因此

$$
\mathrm{NLL}=-\ln\frac{1}{108}=\ln 108\approx 4.6821\ \text{nats},
$$

$$
\mathrm{CE}=\frac{4.6821}{9}\approx 0.5202\ \text{nats/token},\qquad
\mathrm{PPL}=e^{0.5202}\approx 1.6824.
$$

如果改用十进制底数，$\mathrm{bits/token}=\mathrm{CE}/\ln 2\approx 0.7505$，且 $\mathrm{PPL}=2^{0.7505}\approx 1.6824$。作为对照，若模型在 4 个符号上均匀预测，则每 token 交叉熵 $\ln 4\approx 1.3863$ nats，困惑度恰为 4；若用一元 MLE，词的计数为 $a=2,b=2,c=2,\texttt{</s>}=3$，概率为 $(2/9,2/9,2/9,3/9)$，可算得训练集交叉熵约 1.3689 nats/token、困惑度约 3.9311。二元模型在训练集上的 1.6824 明显更低，但这只是**训练集拟合**，不能证明它泛化更好。

现在用一句新句子测试：$S_{\text{test}}=\texttt{<s> b a </s>}$。它需要的条件概率包括 $p(a\mid b)$，而计数表中 $c(b,a)=0$，因此 $P(S_{\text{test}})=0$，NLL 与困惑度均为 $+\infty$。这正是零概率问题：一个看似合理的测试句因为某个未见 bigram 就被判为不可能。再看一个更接近的组合：$\texttt{<s> a b }\dots$ 中若出现了训练中没见过的 $a$ 跟随 $c$ 的顺序，也会同样归零。平滑单元会用同一张计数表演示 Add-k、Good-Turing、Witten–Bell 与 Kneser–Ney 如何让这些概率变成正数。

一个小型 L 形表格可以概括阶数选择与稀疏度的权衡：

| 模型 | 上下文长度 | 显式参数数量（$V=5\times10^4$） | 主要偏差来源 | 典型稀疏问题 |
| --- | --- | ---: | --- | --- |
| unigram | 0 | $5\times10^4$ | 忽略所有词序 | 词本身未登录（OOV） |
| bigram | 1 | $2.5\times10^9$ | 只看前一个词 | 大量未见的相邻词对 |
| trigram | 2 | $1.25\times10^{14}$ | 只看前两个词 | 三元组计数更稀、零概率更频繁 |
| 4-gram 及以上 | 3+ | $6.25\times10^{18}$ 起 | 长程依赖仍未覆盖 | 训练中几乎看不到完整上下文，估计方差极大 |

## 对比与权衡：困惑度、交叉熵、熵率与 bits/token

这些术语常被混用，但它们回答的问题不同。设测试序列长度为 $N$，模型在给定历史下预测第 $t$ 个 token 的概率为 $p_t=p(w_t\mid w_{<t})$（这里的 $p$ 是模型，不是真实分布）。定义：

$$
\mathrm{NLL}=-\sum_{t=1}^{N}\ln p_t,\qquad
\mathrm{CE}=\frac{\mathrm{NLL}}{N}=-\frac1N\sum_{t=1}^{N}\ln p_t,\qquad
\mathrm{PPL}=e^{\mathrm{CE}}.
$$

若用 $\log_2$，则 $\mathrm{CE}_2=\mathrm{CE}/\ln 2$ 的单位是 **bits/token**，$\mathrm{PPL}=2^{\mathrm{CE}_2}$。**熵率**是另一个层面的量：若真实文本过程 $\{W_t\}$ 是平稳遍历的，其熵率为

$$
h=\lim_{N\to\infty}\frac1N H(W_{1:N})
=\lim_{N\to\infty}\frac1N\mathbb E\left[-\ln P_{\text{true}}(W_{1:N})\right],
$$

其中期望对真实分布取。对于任意模型 $q$，模型与真实分布的交叉熵率满足

$$
H(P_{\text{true}},q)
=\lim_{N\to\infty}-\frac1N\sum_{t=1}^{N}\mathbb E_{P_{\text{true}}}\!\left[\ln q(W_t\mid W_{<t})\right]
=h+D_{\mathrm{KL}}^{\mathrm{rate}}(P_{\text{true}}\|q)\ge h,
$$

前提是相应极限存在且期望可交换（平稳遍历过程下的标准结果；非平稳文本需要按域分段解释）。因此：**熵率是真实过程的内在极限，交叉熵是对某个模型的评估，困惑度是按对数折算的指数，bits/token 是交叉熵的二进制单位版本。** 有限测试集上的经验 CE/PPL 只是这些量的估计，且会受抽样波动、测试集选择与模型过拟合影响。

| 量 | 定义 | 单位/范围 | 依赖什么 | 常见误用 |
| --- | --- | --- | --- | --- |
| 总 NLL | $-\sum_t\ln p_t$ | nats（或 bits） | 测试长度、模型、词表 | 跨不同长度文本直接比大小 |
| 交叉熵 CE | $-\frac1N\sum_t\ln p_t$ | nats/token | 模型、测试集、分词 | 把 nats 当 bits 或用自然对数却按 2 取指数 |
| 困惑度 PPL | $e^{\mathrm{CE}}$（或用 $\log_2$ 时 $2^{\mathrm{CE}_2}$） | 无量纲，$\ge 1$ | 同 CE | 说成“平均可选的下一词个数” |
| bits/token | $\mathrm{CE}/\ln 2$ | bits/token | 同上 | 跨分词器直接比较 |
| bits-per-byte | 每字节负对数似然 | bits/byte | 原始文本字节数 | 与 bits/token 混为一谈 |
| 熵率 $h$ | 真实过程的极限每 token 熵 | nats/token | 数据生成过程 | 把某个模型的 PPL 当作真实熵率 |

**为什么“困惑度 = 平均分支因子”不准确。** 只有在每个位置模型都在 $b$ 个等概率选项上均匀分布时，$\mathrm{CE}=\ln b$ 且 $\mathrm{PPL}=b$，此时“分支因子”才恰好等于困惑度。对于一般分布，$\exp(H)$ 是预测概率倒数的几何平均，并不是“可能下一词的平均个数”，也不等于支持集大小。例如预测分布为 $(0.9,0.1)$ 时，$H=-0.9\ln0.9-0.1\ln0.1\approx0.3251$ nats，$\mathrm{PPL}\approx1.3841$，但支持集有 2 个符号；完全没有“1.384 个分支”的字面意义。均匀分布才让指数熵回到符号数，这是一个特例而不是定义。

**跨分词器比较的边界。** 同样一段中文或英文，用字符、词、BPE 子词或字节切分后，token 数 $N$ 不同，bits/token 自然不同，不能直接比较；bits-per-byte 用原始 UTF-8 字节数归一化，才适合跨分词器比较。该口径的系统讨论见 [损失、困惑度与跨分词器比较](unit:core.pretrain.eval.loss) 与 [分词器内在评估：压缩率、bpb 与熵](unit:core.token.eval.intrinsic)。此外，测试集必须使用相同的 OOV/`<UNK>` 处理、相同的句子边界约定、相同的文本预处理；否则数值差异可能只来自预处理。

若语言模型是自回归的，则现代 Transformer 的下一 token 交叉熵损失与这里的 CE 同形：训练时最小化 $-\frac1N\sum\ln p_\theta(w_t\mid w_{<t})$，评估时可指数化为 PPL。区别在于 $p_\theta$ 不再由离散计数给出，而是由参数化网络给出，上下文长度、分词与数值精度都改变了可比较性；这一点在 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural) 与 [自回归语言建模](unit:core.pretrain.objective.ar) 展开。

## 成立条件、反例与常见误区

1. **“困惑度就是平均分支因子。”** 反例：$(0.9,0.1)$ 的 PPL 约 1.384，小于支持集大小 2；若模型把全部概率放在 1 个词上，PPL 为 1 而支持集大小仍可能是 1，此时数值碰巧一致但解释不同。通常应说“PPL 是交叉熵的指数，也是平均负对数似然的指数化”，而非“平均可选词数”。只有均匀分布特例下才等于分支数。
2. **“训练集 PPL 越低，模型越好。”** 反例：把手算示例中的 bigram MLE 在训练集上 PPL 做到 1.68，比 unigram 的 3.93 低，但测试句 `<s> b a </s>` 的 PPL 为无穷大。增加阶数、记住训练集 n-gram 可以持续压低训练 NLL，却不能保证泛化；评估必须用独立验证/测试集，并保证测试集与训练集的词表、分词和预处理一致。
3. **“未见 n-gram 的概率为零没关系。”** 反例：任何包含未见 n-gram 的句子概率都为零，整篇测试集的乘积为零；在长文本上几乎必然发生。实际系统必须用平滑、回退、`<UNK>` 映射或神经参数化给未见事件分配概率；否则困惑度无定义或为无穷大。
4. **“Markov 假设表示语言是 Markov 的。”** 反例：英语中主谓一致可以跨多个词（“The keys to the cabinet are on the table”），如果 $n$ 只看最近两个词，模型看不到主语“keys”，只能靠局部统计碰运气；代词指代与话题延续更超过任何固定窗口。n-gram 的 Markov 假设是计算可行性近似，不是自然语言的性质。
5. **“阶数越高越好。”** 反例：在固定语料上把 bigram 升到 trigram，训练集 NLL 往往下降，但验证集 PPL 常因上下文格子爆炸、零概率增加而上升；更高阶还会让内存和查询成本上升。最优阶数取决于数据规模、领域、平滑方法与验证集，不存在单调结论。
6. **“困惑度可跨模型、跨分词器直接比较。”** 反例：词级模型的词表包含整个词，字符级模型每 token 只预测一个字符，即使两个模型对相同文本建模，bits/token 的数值也完全不同；必须固定分词器和测试文本才能比较 PPL，跨分词器应使用 bits-per-byte 或统一重分词/重归一化。
7. **“交叉熵等于熵率。”** 反例：用常数 unigram 模型建模强相关序列时，交叉熵率高于真实熵率，差值是相对熵率；反过来，在有限测试集上经验交叉熵可能偶然低于真实熵率的估计，原因是抽样与模型选择偏差，不能据此宣称突破熵率下界。只有模型等于真实过程且极限存在时二者才相等。

## 前沿与开放问题

n-gram 看似古老，但在 2024—2026 年因为与 Transformer 的记忆、上下文学习及惊讶度评估相连而重新成为理论工具：

- **Transformer 的上下文 n-gram 损失几何。** ICML 2025 同行评议论文 [Varre et al., 2025](source:incontext-ngram-2025) 在受控的 in-context n-gram 学习设定下研究 Transformer 的损失景观，给出子 n-gram 构型成为驻点的充分条件并构造 near-stationary 解，用来解释训练平台期与分阶段学习。它与本单元的联系是：n-gram 统计是分析现代自回归模型“记住了哪些局部模式、何时继续学习长上下文”的极简对象。开放问题包括：简化模型上的驻点结构能否外推到真实规模与自然语言；这些驻点与归纳头（induction heads）、上下文学习电路的关系；以及优化动力学与经典 n-gram 计数估计之间的定量对照。
- **unigram 与 contextual surprisal 的估计口径。** 2026 年预印本 [Hopton et al., 2026](source:unigram-surprisal-2026) 指出，在心理语言学与语言模型评估中，研究者常从神经语言模型取上下文 surprisal、却从独立语料计数取 unigram surprisal，这会导致两者不属于同一概率模型、不满足一致的边缘化关系。作者提出在同一语言模型下用蒙特卡洛/边缘化方法估计 unigram surprisal，并报告预测贡献随之改变。该工作尚未经过同行评议，估计器的方差与偏差、跨语言与跨模型稳健性、以及它对困惑度/词频效应的评估结论仍需复现与争议检验。对本单元的启示：把频率计数与模型概率拼接时，要明确它们是否来自同一个分布。
- **表达力边界。** 固定阶数的 n-gram 模型对应有限状态/有限记忆语言模型，无法表达无界嵌套依赖；2026 年预印本 [DuSell et al., 2026](source:formal-lang-bench-2026) 对神经网络在形式语言类上的基准评测，提示“神经模型是否真的学到超出 n-gram 的结构”需要用形式语言与长度泛化实验来检验，而不能只看基准分数。该基准为预印本，长度泛化、架构与解码方式的交互仍是开放问题（与 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi)、[CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging) 的讨论相互呼应）。

## 自测与面试追问

以下为自测题与答案要点，不是企业真题。

1. **概念题**：写出 n-gram 语言模型的马尔可夫假设与计数 MLE，并说明为什么 MLE 在未见 n-gram 上必然给出零概率。  
   *答案要点*：$P(w_t\mid w_{1:t-1})\approx P(w_t\mid w_{t-n+1:t-1})$（或等价 $P(w_{1:T})\approx\prod_t p(w_t\mid w_{t-n+1:t-1})$）；MLE 由带归一化约束的对数似然求导得到 $\widehat p(w\mid h)=c(hw)/c(h)$；若 $c(hw)=0$，分子为零而 $c(h)$ 固定，估计为 0；这是最大似然的边界解，不是平滑失败。
2. **计算题**：语料为 `<s> a b </s>`、`<s> a c </s>`、`<s> b c </s>`。求 bigram MLE 下三句联合概率、每 token 交叉熵与困惑度；若用自然对数，再换算 bits/token。  
   *答案要点*：联合概率 $1/108$，NLL $=\ln 108\approx4.6821$，$N=9$，CE $\approx0.5202$ nats/token，PPL $=e^{0.5202}\approx1.6824$，bits/token $=0.5202/\ln2\approx0.7505$。注意 $N$ 包含 3 个 `</s>`、不包含 `<s>`。
3. **推导/辨析题**：为什么 $\mathrm{PPL}=e^{H}$ 在非均匀分布下不等于“平均分支因子”？给出一个支持集大小为 2 但 PPL 小于 2 的例子。  
   *答案要点*：PPL 是 $\exp(-N^{-1}\sum\ln p_t)$ 的指数，即概率倒数的几何平均；平均分支因子是支持集大小/期望可选数。例：$p=(0.9,0.1)$，$H\approx0.3251$，$\mathrm{PPL}\approx1.3841<2$。只有均匀分布 $p=(1/V,\dots,1/V)$ 时 PPL $=V$。
4. **应用题**：验证集上两个语言模型报告 PPL=45.2 和 PPL=38.7，你能否直接断定第二个更好？需要核对哪些条件？  
   *答案要点*：不能直接断定。需核对：是否同一测试文本与预处理、是否同一分词器与词表、OOV/`<UNK>` 处理是否一致、句子边界与是否计入 `</s>`、平均是 per-token 还是 per-sequence 的指数（应统一为 $\exp(\text{平均 NLL})$，而不是平均每句 PPL）、是否使用相同上下文长度/模型阶数、是否在验证集上选过超参数。跨分词器应改用 bits-per-byte 或统一重分词。
5. **设计题**：在一个只有 $10^6$ 个 token、词表 $V=3\times10^4$ 的领域语料上训练 n-gram，你会如何设置阶数、为什么？若必须支持未登录词，需要哪些机制？  
   *答案要点*：优先 bigram/trigram 并配平滑（如 Kneser–Ney）与回退，而非盲目升高阶；上下文种类 $V^{n-1}$ 远超语料 token 数，高阶会严重稀疏。需要 `<UNK>` 映射/子词或字符回退、未知词类/词形特征、句首句尾标记、开放词表上的合理词表裁剪；同时用独立验证集按相同分词计算 PPL 选阶与平滑参数。

## 参考资料与覆盖检查

- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：第 3 章语言模型、n-gram、平滑、回退与困惑度的教材主线（[slp3](source:slp3)）。
- Yoshua Bengio et al., *A Neural Probabilistic Language Model*（JMLR, 2003）：从 n-gram 的维数灾难与数据稀疏出发提出分布式表示（[bengio-2003](source:bengio-2003)）。
- Aditya Varre, Gizem Yüce, Nicolas Flammarion, *Learning In-context n-grams with Transformers: Sub-n-grams Are Near-stationary Points*（ICML 2025，同行评议）：Transformer 上下文 n-gram 损失景观（[incontext-ngram-2025](source:incontext-ngram-2025)）。
- Zachary Hopton et al., *Revisiting the Estimation of Unigram Surprisal in Computational Psycholinguistics*（arXiv 预印本, 2026）：统一 unigram/contextual surprisal 估计（[unigram-surprisal-2026](source:unigram-surprisal-2026)）。
- Brian DuSell et al., *Benchmarking Neural Networks on Formal Language Classes*（arXiv 预印本, 2026）：形式语言类上的神经网络表达力基准（[formal-lang-bench-2026](source:formal-lang-bench-2026)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① 马尔可夫假设与链式分解——见“定义、符号与马尔可夫假设”和推导 1；② 语料计数极大似然与参数规模爆炸——见推导 2、3 与阶数比较表；③ 零概率、数据稀疏与 Zipf 分布——见推导 3、4、手算示例与误区 3；④ 困惑度 $\mathrm{PPL}=\exp(-N^{-1}\sum\ln p)=\exp(H)$ 及“并非总是平均分支因子”——见“对比与权衡”与误区 1；⑤ bits/token、交叉熵与熵率区别——见“对比与权衡”表格与误区 7。边界上，平滑算法与 Kneser–Ney 归 [平滑方法：Add-k、Good-Turing 与 Kneser-Ney](unit:fnd.nlp.lm.smoothing)，HMM/CRF 序列标注归 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) 与 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)，分布式表示归 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)；现代自回归目标与跨分词器评估分别见 [自回归语言建模](unit:core.pretrain.objective.ar) 与 [损失、困惑度与跨分词器比较](unit:core.pretrain.eval.loss)。
