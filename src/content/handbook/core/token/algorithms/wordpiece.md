---
uid: core.token.algorithms.wordpiece
kind: unit
title: WordPiece 与 BERT 分词
description: 从似然增益推导 WordPiece 合并准则与贪心最长匹配，掌握 BERT 的 ## 续接、特殊符号与 30K 词表边界，并辨析其与 BPE 的差异。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

BPE 只问"哪一对相邻符号出现最多"，但高频不必然适合作为词表单元：两个各自常见的片段即使独立出现也常相邻，把它们绑定对语料概率改进有限；反之，某些少见却高度绑定的片段可能更值得合并。WordPiece 把"合并哪一对"写成概率优化问题：在当前一元语言模型下，选择使训练语料似然提升最大的相邻对。BERT 采用 WordPiece 构造约 30K 词表，用 `##` 表示词内续接，用 `[CLS]`、`[SEP]`、`[MASK]`、`[UNK]` 承载控制信号，深刻影响了后续掩码语言模型与多语言预训练实践。但它继承字符词表的边界：生僻字符、脚本差异、贪心切分误差与 30K 英文词表的容量限制都会在预训练和下游任务中显现。

学完本单元，你应能：

- 写出似然增益与 PMI 形式评分，说明论文口径与常见实现口径的差异；
- 解释合并训练、贪心最长匹配、子词回退与 `[UNK]` 行为，推导复杂度；
- 手算小语料的合并分数并执行最长匹配切分与解码；
- 解释 BERT 特殊符号与 `##` 约定，比较 WordPiece 与 BPE/Unigram/SentencePiece；
- 指出至少四类失效条件，并为多语言、代码或领域文本提出改进方案。

## 先修与直觉

阅读前应掌握 [词与词项基础](topic:fnd.nlp.words) 中的字符、词、空格分词与 OOV 概念，以及 [语言模型基础](topic:fnd.nlp.lm) 中的一元模型与对数似然；读过 [BPE 与合并式分词](unit:core.token.algorithms.bpe) 后可直接对照。直觉上，把当前分词看作一元语言模型：token 概率等于语料计数占比。若 a 与 b 的相邻次数远多于按各自频率独立出现的预期，即 $p(ab)>p(a)p(b)$，合并会让语料更可预测，得到正增益；若相邻只因两边本来就常见，PMI 可能接近或低于零。

直觉有三条边界。第一，"独立"是一元模型假设，真实语言的搭配有句法、词法和跨词上下文，PMI 只是代理。第二，稀有对可能因分母很小得到高 PMI，甚至只出现一次却完全决定片段，工程上需配合最小频次、平滑或按次数加权的总增益口径。第三，评分口径与预分词规则决定结果：换一种标点、大小写或换行处理，候选对与词表都会改变；BERT 论文只说明采用约 30K 的 WordPiece 词表，未给出可逐行复现的训练配方。

## 定义、符号与假设

设经过基础预分词（如 BERT 的空白、标点、控制字符、CJK 字符切分）后语料为词序列 $\mathcal{C}=(w_1,\ldots,w_N)$，词 $w=x_1\cdots x_m$ 由字符组成。初始词表 $V_0$ 包含所有出现字符（词首记普通形式，非词首记 `##` 加字符）与特殊符号 $S=\{\text{[PAD]},\text{[UNK]},\text{[CLS]},\text{[SEP]},\text{[MASK]}\}$。目标大小 $V_{\text{target}}$（BERT 英文约 30K），合并次数为：

$$
M=V_{\text{target}}-|V_0|.
$$

当前分词下，token $u$ 的计数为 $c(u)$，总 token 数 $T=\sum_{u\in V}c(u)$，经验一元概率为：

$$
p(u)=\frac{c(u)}{T},\qquad \sum_{u\in V}p(u)=1.
$$

相邻对 $(a,b)$ 只在同一预分词词内计数，次数记为 $c(ab)$ 或 $n_{ab}$。本文主要讨论的逐对评分为：

$$
s(a,b)=\log\frac{p(ab)}{p(a)p(b)}=\log\frac{c(ab)\,T}{c(a)c(b)}.
$$

这里 $p(ab)$ 表示相邻对的经验频率，或合并后新 token 的频率；近似推导中两种用法常被混用。作为整个语料的局部似然增益时，再乘以出现次数：

$$
\Delta\ell_{\text{local}}(a,b)=n_{ab}\,s(a,b).
$$

须区分三层事实：其一，WordPiece 的目标是最大化分词语料的一元语言模型似然，这是算法设计目标；其二，$s(a,b)$ 的 PMI 形式是文献与教程常见写法，部分实现直接用比值（不加对数），排序不变；其三，精确似然变化还会改变总 token 数 $T$ 及其他 token 的计数，训练器常用计数近似、频次阈值与特定 tie-break，不能把某个开源实现的数值当成"WordPiece 定义"。

推导默认假设：(A1) 只在词内合并，不跨空白或标点边界；(A2) 给定分词后 token 近似独立，使用一元模型；(A3) 每轮按当前分词重新统计非重叠相邻对，合并后重算计数；(A4) 按目标词表大小停止，而非按分数阈值早停；(A5) 推理时给定固定词表，从左到右贪心最长匹配，不做全局回退搜索。假设 (A1)–(A4) 描述训练，(A5) 描述 BERT 编码实现；失效时分别出现跨词碎片、上下文偏差、贪心失败与覆盖问题。

## 推导：似然增益合并与贪心最长匹配

### 从语料似然到 PMI

在给定分词 $S$ 下，语料对数似然为：

$$
\ell(S)=\sum_{u\in V}c(u)\log p(u).
$$

考虑把相邻对 $(a,b)$ 在所有出现处合并为新 token $ab$，共 $n_{ab}$ 次。先做两个简化：忽略总 token 数从 $T$ 变为 $T-n_{ab}$ 的归一化变化，并假定 a、b 的计数足够大、单次合并对边缘计数影响可忽略。合并前每次出现贡献 $\log p(a)+\log p(b)$，合并后贡献 $\log p(ab)$。因此每次出现的对数似然增益为：

$$
\log p(ab)-\log p(a)-\log p(b)=s(a,b),
$$

合计为 $\Delta\ell_{\text{local}}=n_{ab}s(a,b)$。于是"合并哪一对"化为取最大：

$$
(a^*,b^*)=\arg\max_{(a,b)\in\mathcal{P}} n_{ab}\,s(a,b),
$$

其中 $\mathcal{P}$ 是当前语料所有词内相邻对。若只比较每次出现的增益，则退化为 $\arg\max s(a,b)$，这正是许多材料写出的 PMI 评分形式。

简化并非无害。精确地合并 $n_{ab}$ 次后，$T'=T-n_{ab}$；若把 $c(ab)$ 解释为新 token 在当前词表中的计数（尚未加入时为 0），则：

$$
c'(a)=c(a)-n_{ab},\qquad c'(b)=c(b)-n_{ab},\qquad c'(ab)=c(ab)+n_{ab}.
$$

其余 token 的概率也因分母 $T$ 变小而整体上升；当 a、b 有重叠出现（如 `aaa` 中两个 `aa`）时还要规定非重叠替换。计入全部项得到的是 $\ell(S')-\ell(S)$，它不等于 $n_{ab}s(a,b)$。一般地，$T$ 变小的归一化项对所有候选都有正贡献，基于旧计数的 PMI 可能高估稀有对、低估高频对。BERT 论文未披露其 WordPiece 训练器的精确实现，因此写作时应表述为"WordPiece 以似然增益/PMI 类准则选择合并"并注明形式与近似；若声称具体合并顺序，必须说明评分与 tie-break 口径。

### 贪心最长匹配与全局最优的差距

编码阶段给定固定词表 $V$，对词 $w=x_1\cdots x_m$，贪心最长匹配按如下递推推进：

$$
i_0=0,\qquad \ell_t=\max\{\ell\ge 1:\operatorname{piece}(w,i_t,\ell)\in V\},\qquad i_{t+1}=i_t+\ell_t,
$$

其中 $\operatorname{piece}(w,i,\ell)$ 在 $i=0$ 时取 $w[i:i+\ell]$，在 $i>0$ 时取 `##` 加 $w[i:i+\ell]$。若某位置不存在任何合法长度，BERT 的 `WordPieceTokenizer` 会把整词记为 `[UNK]`，而不是保留已匹配前缀或逐字符回退。

WordPiece 编码并不求解全局最优切分。设 $\mathcal{S}(w)$ 是 $w$ 的合法分词集合，若要求最大似然切分，应解：

$$
s^*=\arg\max_{(s_1,\ldots,s_K)\in\mathcal{S}(w)}\sum_{k=1}^{K}\log p(s_k).
$$

该式可用动态规划/Viterbi 在 $O(nL_{\max})$ 或 $O(nL_{\max}^2)$ 内求解（视实现而定）；贪心只看当前最长前缀，既不看后续是否有合法路径，也不比较概率。失败分两类：前缀选择导致后缀无解、整词变成 `[UNK]`；即使有解，贪心路径似然也可能低于另一条路径。后文反例给出具体词表。

## 算法、伪代码与复杂度

训练输入预分词语料 $\mathcal{C}$、目标词表大小 $V_{\text{target}}$ 与最大词长等超参数，输出词表 $V$；编码输入词 $w$、词表 $V$ 与 $L_{\max}$，输出 token 序列。伪代码用逐对 PMI 口径并注明 tie-break；工程实现可用次数加权、最小频次和优先队列替换。

```text
TRAIN-WORDPIECE(C, V_target):
    V <- special tokens ∪ {char : first position} ∪ {"##" + char : non-first position}
    segment each word in C into characters
    while |V| < V_target:
        scan all words; count c(a), c(b), c(ab) for every within-word adjacent pair (a, b)
        for each candidate pair (a, b):
            score(a, b) <- log( c(ab) * T / (c(a) * c(b)) )   # PMI-like convention
        (a*, b*) <- argmax score; tie-break by larger c(ab)
        replace non-overlapping occurrences of a* b* with merged token(a*, b*)
        V <- V ∪ {merged token(a*, b*)}
    return V

ENCODE-WORD(w, V, Lmax):
    if |w| > 200: return ["[UNK]"]
    pieces <- []; i <- 0
    while i < |w|:
        prefix <- "" if i == 0 else "##"
        best <- none
        for L from min(Lmax, |w| - i) down to 1:
            if prefix + w[i : i + L] in V:
                best <- (prefix + w[i : i + L], L); break
        if best is none: return ["[UNK]"]
        append best.token to pieces
        i <- i + best.L
    return pieces
```

`merged token(a, b)` 的命名由位置决定：词首合并不带 `##`，续接位置合并后只保留一个 `##`。每轮扫描当前分词序列（长度以初始字符数 $T$ 为上界），共 $M=V_{\text{target}}-|V_0|$ 轮，故朴素训练时间为：

$$
T_{\text{train}}(T,M)=O(T\cdot M),
$$

空间为 $O(T+V)$，用于保存 token 序列、计数表与词表。按词型聚合、用哈希表维护候选对计数并只更新受合并影响的局部位置，可显著减少扫描；若用堆取最大分数，每轮增加 $O(\log|\mathcal{P}|)$ 的取堆与更新成本，常见增量实现约为 $O(T+M\log|\mathcal{P}|)$ 的有效工作量，但上下文更新与字符串操作仍依赖实现。由于 BERT 级语料的 $T$ 可达数十亿字符、$M$ 约三万，朴素全量重扫不可行，工业训练器通常依赖词频聚合与增量更新。

编码一个长度为 $n$ 的词时，每个位置至多尝试 $L_{\max}$ 种长度，哈希查找平均 $O(1)$，故：

$$
T_{\text{encode}}(n)=O(n\cdot L_{\max}).
$$

若每次用字符串切片构造候选再查哈希表，切片需 $O(L)$，最坏变为 $O(n\cdot L_{\max}^2)$ 的字符比较；把词表组织成 trie（词首用普通 trie，续接位置用去掉 `##` 的续接 trie，或在边上记录位置标记），从当前位置沿边最多走 $L_{\max}$ 步即可找到最长前缀，字符级复杂度稳定为 $O(n\cdot L_{\max})$，trie 空间 $O(V\cdot L_{\max})$。BERT 还用 `max_input_chars_per_word=200` 限制超长词，使单词编码成本有常数上界；预处理、正则切分与特殊符号扫描为线性或近线性开销。

| 阶段 | 做法 | 时间复杂度 | 空间复杂度 | 关键假设 |
| --- | --- | --- | --- | --- |
| 朴素训练 | 每轮全量扫描并重算分数 | $O(T\cdot M)$ | $O(T+V)$ | 每轮重扫全语料 |
| 增量训练 | 词型聚合、局部更新与堆 | 约 $O(T+M\log P)$ | $O(P+V)$ | 候选对可增量维护 |
| 贪心编码 | 逐位置从长到短查表 | $O(n\cdot L_{\max})$ 次查找 | $O(V)$ | 平均 $O(1)$ 哈希查找 |
| Trie 编码 | 沿 trie 找最长前缀 | $O(n\cdot L_{\max})$ | $O(V\cdot L_{\max})$ | 续接标记需单独处理 |

表中 $P$ 为候选相邻对数量。复杂度未计入文本规范化、去除控制字符、Unicode 处理与字节编码等预处理成本；对中文或 emoji 文本，这些步骤常与子词匹配同阶甚至更贵。

## 手算示例

取三个词型：`play` 出现 10 次、`played` 出现 6 次、`player` 出现 4 次，共 20 个词。按空格预分词后切为字符，初始总字符数 $T=10\times4+6\times6+4\times6=100$。实际词表中词首与续接位置分别记普通字符和 `##` 字符；下面用基础字符名表示同一续接单元（如 `e` 代表 `##e`，`d` 代表 `##d`），计数不受影响。

字符计数为 $c(p)=c(l)=c(a)=c(y)=20$，$c(e)=10$，$c(d)=6$，$c(r)=4$。词内相邻对：$(p,l)$、$(l,a)$、$(a,y)$ 各 20，$(y,e)=10$，$(e,d)=6$，$(e,r)=4$。按 $s(a,b)=\log[c(ab)T/(c(a)c(b))]$ 计算：

| 相邻对 | $c(a)$ | $c(b)$ | $c(ab)$ | 比值 $R$ | 分数 $\ln R$ | 频次 BPE 是否优先 |
| --- | --- | --- | --- | --- | --- | --- |
| $(p,l)$ | 20 | 20 | 20 | 5.00 | 1.609 | 是（20） |
| $(l,a)$ | 20 | 20 | 20 | 5.00 | 1.609 | 是（20） |
| $(a,y)$ | 20 | 20 | 20 | 5.00 | 1.609 | 是（20） |
| $(y,e)$ | 20 | 10 | 10 | 5.00 | 1.609 | 否（10） |
| $(e,d)$ | 10 | 6 | 6 | 10.00 | 2.303 | 否（6） |
| $(e,r)$ | 10 | 4 | 4 | 10.00 | 2.303 | 否（4） |

比值 $R=c(ab)T/(c(a)c(b))$。第一轮逐对 PMI 最高的是 $(e,d)$ 与 $(e,r)$，并列 2.303；按"分数相同取计数更大者"的常见 tie-break，合并 $(e,d)$，在非词首位置生成 `##ed`。纯频次 BPE 则选择计数为 20 的 $(p,l)$、$(l,a)$ 或 $(a,y)$。区别在于：$(e,d)$ 只出现 6 次，但 $d$ 几乎只跟在 $e$ 后，独立预期 $p(e)p(d)$ 很小，逐对增益更高；`p` 与 `l` 各出现 20 次，独立预期本来就大，PMI 只有 5 倍。

口径提醒：若按总似然贡献近似 $n_{ab}s(a,b)$ 排序，$(p,l)$ 得 $20\times1.609=32.18$，$(e,d)$ 得 $6\times2.303=13.82$，$(e,r)$ 得 $4\times2.303=9.21$，首选变回 $(p,l)$。"逐对 PMI 选 `##ed`"与"次数加权总增益选 `##pl`"是不同口径；前者常见于教程与简化实现，后者更接近语料总似然变化。引用原始 WordPiece 论文或 BERT 时必须按各自来源核对，不能混用两种结论。

接着演示最长匹配。设小词表为：

$$
\mathcal{V}_{\text{mini}}=\{\text{[CLS]},\text{[SEP]},\text{[MASK]},\text{[UNK]},\text{play},\text{\#\#ed},\text{\#\#er},\text{\#\#ing},\text{\#\#s}\}\cup\{\text{字符}\},
$$

字符集合含 p、l、a、y、e、d、r、s、i、n、g，且词表不含完整词 `played`、`player`、`players`。编码 `players`（$n=7$，最长内容长度为 4）：

- $i=0$，前缀为空，从长度 4 试起：`play` 命中，输出 `play`，$i=4$；
- $i=4$，续接前缀 `##`，候选 `##ers` 不存在、`##er` 存在，输出 `##er`，$i=6$；
- $i=6$，候选 `##s` 命中，输出 `##s`，$i=7$。

结果为 `[play, ##er, ##s]`。解码时去掉续接 token 的 `##` 再拼接，得 `play`+`er`+`s`=`players`。同理 `playing` 切成 `[play, ##ing]`，`played` 切成 `[play, ##ed]`。若输入 `playz`（假设 z 不在词表），前两步匹配 `play`，但在 $i=4$ 找不到任何以 `##` 开头的候选；按 BERT 实现整词回退为 `[UNK]`，而非 `[play, [UNK]]`。这显示两点：子词回退只在整词未命中时向更短子词回退，不能保证任意字符覆盖；贪心一旦后部卡住，会丢弃已匹配前缀。

## 变体与比较

下表把 WordPiece 与 BPE、Unigram 及 SentencePiece 框架放在同一坐标系中；Unigram 的 EM 推导与 SentencePiece 的可逆流水线属于相邻单元，这里只保留差异。

| 维度 | WordPiece（BERT） | BPE | Unigram / SentencePiece |
| --- | --- | --- | --- |
| 起点与方向 | 字符起，自底向上迭代合并 | 字符或字节起，自底向上合并 | 从大候选集自顶向下剪枝；框架可跑 BPE |
| 合并准则 | 似然增益或 PMI 类分数，实现口径不一 | 最高相邻对频次 | 删除使语料似然下降最少的 token |
| 推理切分 | 从左到右贪心最长匹配 | 按学习到的合并顺序应用规则 | Viterbi 最大概率切分，或按概率采样 |
| 词内标记 | `##` 表示非词首续接 | 常见 `</w>` 或 `Ġ` 表示边界或空格 | SentencePiece 用 `▁` 显式表示空格 |
| 未登录处理 | 字符词表加 `[UNK]`，无字节回退 | byte-level BPE 以 256 字节为底，无 OOV | 支持字节回退与规范化，适合无空格语言 |
| 典型规模与模型 | 约 30K（英文 BERT）；多语言变体更大 | GPT-2 约 50K；Llama 3 128K | T5 等使用 SentencePiece；Llama 3 为 BPE 路线 |
| 主要代价 | 词表偏英文，生僻字符与长词易成 `[UNK]` | 对词表大小与合并顺序敏感 | 训练更复杂，规范化影响可逆性 |

与 BPE 的异同可概括为：相同点是都在固定预分词边界内从字符或小单元出发重复合并，权衡词表大小与序列长度；不同在于**打分函数、推理规则与边界约定**。BPE 的频次目标是压缩率的直接代理，学习到有序合并规则，推理时依次应用；WordPiece 的 PMI/似然目标是语言模型概率代理，推理时按词表做贪心最长匹配，token 不携带显式合并先后顺序（尽管训练产生了顺序）。BPE 常用 `</w>` 或在字节层用 `Ġ` 表示词尾或空格，WordPiece 用 `##` 标记非词首；BPE 的 byte-level 变体可编码任意字节序列，WordPiece 依赖字符词表，生僻字符直接落为 `[UNK]`。两者都不保证全局最优切分，也都敏感于预分词与规范化。

WordPiece 与 Unigram 的差异更根本：Unigram 直接学习生成式一元模型，同一词可有多种有效分词及概率，推理用 Viterbi 或采样；WordPiece 只学词表与确定性应用过程，标准实现不提供分词概率。SentencePiece 不是另一种合并公式，而是把原始文本、空格（`▁`）、Unicode 规范化、特殊符号与字节回退统一进可逆框架，内部可训练 BPE 或 Unigram，适用于中日文与多语言。Llama 3 等现代模型常采用大词表 BPE（128K 级）而非 30K WordPiece，但这是词表规模、脚本覆盖与工程生态的选择，不能外推为"BPE 必然优于 WordPiece"；对照研究表明压缩率本身不直接决定下游表现。

## 误区、反例与失效条件

1. **误区：WordPiece 只是"带权重的 BPE"，结论可脱离口径。** 只用频次排序得到的是 BPE；WordPiece 的核心是似然增益或 PMI 类准则。前文手算显示，逐对 PMI 与按次数加权的总增益会给出不同首选，而 BERT 论文未披露可复现的精确训练配方。正确表述是"WordPiece 采用似然增益类评分，具体数值取决于实现与平滑、阈值、tie-break 口径"。
2. **误区：贪心最长匹配总能找到合法或最优切分。** 反例：词表 $\{\text{a},\text{ab},\text{\#\#bc}\}$，词 `abc`。贪心在 $i=0$ 选最长的 `ab`，剩余 `c` 需 `##c`，词表不存在，整词变 `[UNK]`；但 `["a", "##bc"]` 是合法切分。即使不失败，贪心也可能选择概率更低的切分。WordPiece 编码不回溯，只有 Unigram 这类显式概率模型才用 Viterbi 求全局最优。
3. **误区：`##` 只表示词尾，解码时直接拼接即可。** `##` 表示非词首续接片段，可出现在词中部（`players` 的 `##er`）或词尾（`##s`）；解码须先去掉续接前缀 `##`，否则得到 `play##er##s` 这类伪文本。原文本本身以 `##` 开头或含 `#` 的代码需要额外转义，否则逆向映射存在歧义。
4. **误区：30K WordPiece 与 byte-level BPE 一样不会 OOV。** 字符词表不覆盖全部 Unicode；罕见汉字、emoji、新符号或未登录字符可能使整词成为 `[UNK]`。BERT 的 `BasicTokenizer` 在走 WordPiece 前给每个 CJK 字符加空格，中文多字词常被切成单字 token，序列变长、单 token 语义密度下降，非英文脚本分配也不均衡。超过 200 字符的词（长 URL、代码标识、长数字）同样直接成为 `[UNK]`。
5. **误区：词表越大或压缩率越高，模型一定越好。** 词表从 30K 扩到 128K 降低序列长度，却抬高输入嵌入与输出层参数量，使尾部 token 训练样本更稀疏；预训练数据、算力、模型规模与评测协议都影响结论。压缩率是局部指标，不是下游能力的充分统计量。

失效条件可归为五类：(a) **预分词漂移**：训练用空格与标点规则，部署遇到代码、公式、无空格语言、长标识符或混合脚本，边界变化会改变合并与切分；(b) **规范化损失**：uncased 模型的小写化与去重音可能丢失医学、化学、代码中的字符差异；(c) **覆盖不足**：生僻字符、emoji、低资源脚本、超长词触发 `[UNK]` 或过度碎片化；(d) **似然代理失效**：稀有对 PMI 偏高、高频对 PMI 偏低、一元独立性忽略上下文，使训练目标与下游表现脱节；(e) **特殊符号污染**：用户文本中出现字面 `[CLS]`、`[SEP]`、`[MASK]` 时若未转义或切分，会被误当作控制 token。

## 前沿与开放问题

2024 年的一项同行评议工作比较了不同分词器的压缩率与下游表现，指出"分词就是把文本压缩得更短"不足以预测模型能力，分词器、词表与训练数据的交互需在受控条件下评估。该工作（[Tokenization Is More Than Compression](source:tokenization-compression-2024)，EMNLP 2024）直接挑战以频次、PMI 或压缩率为唯一代理的做法：对 WordPiece 而言，似然增益是训练时的局部目标，但不保证在给定算力与数据下得到更好的语言模型。

2024 年的 [Llama 3 技术报告](source:llama3-2024)（Meta，技术报告/arXiv 预印本，未经同行评议）采用 128K 量级 BPE 词表，在英文、多语言与代码上追求更高字符压缩效率；这与 BERT 时代约 30K 的 WordPiece 形成对比，说明规模扩张后词表选择会重新权衡嵌入与输出成本、序列长度和脚本覆盖。但它是技术报告而非同等条件下的受控论文，不能据此断言所有任务都应抛弃 30K 词表或 WordPiece。

开放问题包括：(1) 如何在固定训练算力与数据下做分词器与模型的联合对照，区分词表大小、预分词、合并准则与数据分布的贡献；(2) 低资源语言、混合文字、代码与数学文本的词表分配与公平性，如何在不引入 OOV 时控制嵌入成本；(3) 是否应把分词器与模型端到端联合学习，或通过词表扩展与持续预训练适配新领域；(4) 从确定性贪心走向带概率的分词与不确定性传播；(5) 特殊 token 的转义、审计与安全边界，如何防止用户输入注入控制符号。

## 自测与面试追问

以下为自测题，按概念、计算、编码、设计、追问递进，供自我检查，不是企业真题或标准答案。

1. **概念：WordPiece 的选择准则与 BPE 有何不同？为什么高频对不一定得分高？** 提示：BPE 取 $\arg\max c(ab)$；WordPiece 取似然增益或 PMI 类的 $s(a,b)$ 或 $n_{ab}s(a,b)$。PMI 比较 $c(ab)$ 与独立预期 $c(a)c(b)/T$ 的比值；两个高频符号即使独立也常相邻，比值可能不大；稀有但高度绑定的对可能比值很大。回答须说明逐对口径还是次数加权口径，以及实现细节不可混为一谈。
2. **计算：语料为 `ab` 出现 10 次、`cd` 出现 4 次，初始字符词表。哪一对先合并？** 提示：$T=2(10+4)=28$，$c(a)=c(b)=10$，$c(c)=c(d)=4$，$c(ab)=10$，$c(cd)=4$。$s(a,b)=\ln[10\cdot28/(10\cdot10)]=\ln2.8\approx1.030$，$s(c,d)=\ln[4\cdot28/(4\cdot4)]=\ln7\approx1.946$。逐对 PMI 先合并 $(c,d)$；BPE 按频次先合并 $(a,b)$；按 $n_{ab}s(a,b)$ 加权时 $(a,b)$ 约 10.30、$(c,d)$ 约 7.78，又会先合并 $(a,b)$。能指出三者差异即说明口径意识到位。
3. **编码：词表含 `play`、`##er`、`##s`、`##ing`、`##e`、`##r` 与单字符，不含 `played`、`players`，如何切分 `players`、`playing`、`playz`？** 提示：`players` 切成 `[play, ##er, ##s]`；`playing` 切成 `[play, ##ing]`；`playz` 匹配 `play` 后在 `z` 处找不到续接 token，BERT 实现返回整词 `[UNK]`，而非 `[play, [UNK]]`。解码时去掉 `##`。
4. **设计：BERT 的 WordPiece 为何在中文、代码或 emoji 上受限？你会怎样改进？** 提示：CJK 字符被 `BasicTokenizer` 预先分隔，多字词常变单字 token；字符词表无字节回退，生僻字符整词 `[UNK]`；超 200 字符词直接 `[UNK]`；英文为中心的 30K 词表分配不足。可考虑更大词表的多语言或字节感知分词器、SentencePiece 字节回退与 Unigram、byte-level BPE、领域专用词表或允许更长输入；同时评估嵌入与输出层成本、尾部 token 训练与下游指标，不能只看压缩率。
5. **追问：如何证明贪心最长匹配不是最优？若改用全局最优，复杂度和收益是什么？** 提示：用词表 $\{\text{a},\text{ab},\text{\#\#bc}\}$ 与词 `abc`：贪心选 `ab` 后失败为 `[UNK]`，而 `a`+`##bc` 合法；再举两条切分都合法但贪心概率更低的例子，说明贪心不理解概率。全局最优可按位置做 DP/Viterbi，状态为前缀位置，转移为所有匹配片段，复杂度 $O(nL_{\max})$（trie 加速）或朴素 $O(nL_{\max}^2)$；代价是需要 token 概率与实现复杂度，且不一定提升下游效果。

## 参考资料与覆盖检查

- [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](source:bert-2018)：Devlin 等，2018（NAACL 2019，同行评议）；WordPiece 词表、`##` 与特殊符号来源。
- [Neural Machine Translation of Rare Words with Subword Units](source:bpe-2015)：Sennrich 等，2015（ACL 2016，同行评议）；BPE 子词合并与稀有词处理。
- [SentencePiece: A simple and language independent subword tokenizer and detokenizer](source:sentencepiece-2018)：Kudo 与 Richardson，2018（EMNLP 2018，同行评议）；语言无关、可逆的子词框架与 Unigram/BPE 模式。
- [Tokenization Is More Than Compression](source:tokenization-compression-2024)：Schmidt 等，2024（EMNLP 2024，同行评议）；压缩率与下游表现的受控比较。
- [Llama 3 技术报告](source:llama3-2024)：Meta，2024（技术报告/预印本，未经同行评议）；128K 级 BPE 词表与多语言、代码压缩实践。
- [Stanford CS336: Language Modeling from Scratch](source:cs336)：课程材料；分词器实现与 BPE、WordPiece、Unigram 的算法教学与工程细节。

覆盖检查：本单元覆盖了知识数据中该单元的四个要点——以似然增益或 PMI 类分数而非纯频次选择合并对；`##` 续接、贪心最长匹配与子词回退；`[CLS]`、`[SEP]`、`[MASK]`、`[UNK]` 等特殊符号；英文约 30K 词表与多语言局限——并补充了与 BPE 的异同、复杂度、反例及 2024 年后的讨论。边界方面，BPE 的字节级实现、合并顺序与 tiktoken 见 [BPE 与合并式分词](unit:core.token.algorithms.bpe)；Unigram 的 EM 估计、剪枝与子词正则见 [Unigram 语言模型分词与子词正则](unit:core.token.algorithms.unigram)；SentencePiece 的 `▁`、规范化与可逆流水线见 [SentencePiece 与可逆文本处理](unit:core.token.algorithms.sentencepiece)；字符、字节级与无分词器路线见 [字符、字节与无分词器探索](unit:core.token.algorithms.boundary)。词表规模与扩展策略可继续参考 [分词算法主题](topic:core.token.algorithms) 与 [词表相关主题](topic:core.token.vocab)。
