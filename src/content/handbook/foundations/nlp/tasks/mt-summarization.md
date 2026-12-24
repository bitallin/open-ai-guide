---
uid: fnd.nlp.tasks.mt-summarization
kind: unit
title: 机器翻译、摘要与生成指标
description: 推导 BLEU 的修正 n-gram 精确率与长度惩罚、ROUGE-N/L 的召回与 LCS 形式，解释生成任务为什么需要学习型指标与人工评估，并用可复算例子展示表面指标的盲点与显著性边界。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

机器翻译系统把 “The cat is on the mat” 译成 “猫在垫子上”，另一个系统译成 “垫子上的猫”，第三个系统甚至输出 “猫 猫 猫 垫子”。如果语言学家逐句评判，三者质量显然不同；但自动评估必须在没有人工逐句打分的情况下给出可比较的分数。BLEU 用候选与参考之间的 n-gram 精确率加长度惩罚来近似这一目标，ROUGE 用候选覆盖参考 n-gram/最长公共子序列的召回程度来评估摘要。它们便宜、可复现、与人工判断在宏观上有相关性，却并不理解同义、语序、事实性与连贯性。

从统计机器翻译时代提出 BLEU，到摘要评估提出召回导向的 ROUGE，再到神经生成模型的同义改写、幻觉与长文输出，自动指标始终在“低成本可复现”和“语义/事实正确”之间取舍；这一历史也是本单元讨论指标失效与互补的线索。本单元要回答四个问题：**（1）机器翻译与摘要的生成任务如何形式化，为什么参考文本与候选文本的匹配本身就是不唯一的？（2）BLEU 的精确率为什么要“修正”、长度惩罚为什么必要，公式中每一项从哪里来？（3）ROUGE-N 与 ROUGE-L 如何计算，抽取式与生成式摘要为何对同一指标有不同敏感度？（4）稀疏的表面指标在什么条件下失效，chrF、BERTScore、COMET、显著性检验与人工评估应在什么位置介入？** 学完本单元，你应能

- 写出机器翻译与摘要任务的输入输出、参考集合与评估目标，区分单参考/多参考、句子级/语料级；
- 严格推导 BLEU 的修正 n-gram 精确率、brevity penalty 与几何平均，并手算 BLEU-4；
- 推导 ROUGE-N、ROUGE-L 的 LCS 递推与 F 形式，手算摘要匹配；
- 解释抽取式与生成式摘要在覆盖度、忠实性、简洁性和指标偏差上的差异；
- 说明 chrF、学习型指标、显著性检验、人工评估与 LLM 评审各自解决的问题和无法替代的部分，并把这些方法连接到评估理论和生成式评估主题。

先修是 [机器翻译与序列到序列基础](unit:fnd.nlp.seq2seq.encoder-decoder) 与 [注意力机制下的对齐](unit:fnd.nlp.seq2seq.attention-alignment)（编码器—解码器、条件生成与 beam search），以及 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging) 中的精确率、召回率与 F1。源论文为 Papineni 等的 BLEU（[bleu-2002](source:bleu-2002)）与 Lin 的 ROUGE（[rouge-2004](source:rouge-2004)）；系统教材章节见 [slp3](source:slp3)。

## 先修、直觉与严格定义

### 直觉图像与适用边界

把生成评估想成两份文本之间的“重叠检查”。候选文本 $C$ 是一串符号，参考集合 $\mathcal R=\{R_1,\dots,R_J\}$ 是人工认可的译文或摘要。BLEU 问：**候选中的 n-gram 有多少能在参考中找到，而且不超过参考中出现的次数？** 它偏向短的、与参考用词高度重合的候选，因此用长度惩罚限制“通过省略内容提高精确率”。ROUGE 问：**参考中的 n-gram 或最长公共子序列有多少被候选覆盖？** 它偏向召回，适合衡量摘要是否保留了参考内容，但也奖励把参考长句原样抄进候选。

这个直觉只在“参考本身可信、任务允许表面相似度作为质量代理”时有效。若候选是合法同义改写、词序变化、词形变化或跨语言字符系统，n-gram 精确匹配会低估质量；若候选抄袭参考但有事实错误、逻辑不连贯或漏掉关键限定，BLEU/ROUGE 又可能高估质量。因此本章在推导指标之后，必须明确其失效条件，并引入语义/学习型指标与人工评估的位置。

<figure class="theory-figure">
<svg viewBox="0 0 760 255" role="img" aria-labelledby="gen-eval-title gen-eval-desc" xmlns="http://www.w3.org/2000/svg">
<title id="gen-eval-title">生成任务的评估分层</title>
<desc id="gen-eval-desc">流程从源文本或文档与生成模型得到候选译文或摘要，再与参考集合比较：上层是 BLEU 的修正 n-gram 精确率与长度惩罚、ROUGE 的 n-gram 与 LCS 召回；下层是 chrF、BERTScore、COMET 等学习型指标以及人工或 LLM 评审，最底层是显著性检验、误差棒与污染审计。</desc>
<g font-family="sans-serif" fill="#152234" font-size="13">
<rect x="18" y="24" width="126" height="52" rx="7" fill="#f7f8fa" stroke="#8aa0b3"/>
<text x="34" y="46">源句 x / 文档 D</text><text x="42" y="64" fill="#586779">任务输入</text>
<path d="M144 50 H190" stroke="#586779" stroke-width="1.8" marker-end="url(#arr-gen)"/>
<rect x="198" y="24" width="132" height="52" rx="7" fill="#eef5f2" stroke="#057465"/>
<text x="216" y="46">生成模型</text><text x="216" y="64" fill="#586779">解码/选择/改写</text>
<path d="M330 50 H378" stroke="#586779" stroke-width="1.8" marker-end="url(#arr-gen)"/>
<rect x="386" y="24" width="152" height="52" rx="7" fill="#f6f1e8" stroke="#9a6a1b"/>
<text x="402" y="46">候选 C：译文/摘要</text><text x="402" y="64" fill="#586779">与参考集合 R 比较</text>
<rect x="558" y="18" width="184" height="64" rx="7" fill="#f5eef3" stroke="#7a3e72"/>
<text x="572" y="40">BLEU / ROUGE</text><text x="572" y="58" fill="#586779">n-gram、LCS、BP</text><text x="572" y="74" fill="#586779">表面匹配基线</text>
<path d="M538 38 H552" stroke="#586779" stroke-width="1.5"/><path d="M538 58 H552" stroke="#586779" stroke-width="1.5"/>
<rect x="18" y="110" width="352" height="52" rx="7" fill="#eef2f8" stroke="#335c99"/>
<text x="34" y="132">chrF：字符 n-gram 的 F 分数</text><text x="34" y="150" fill="#586779">减少分词依赖，适合形态变化/无空格语言</text>
<rect x="388" y="110" width="354" height="52" rx="7" fill="#eef5f2" stroke="#057465"/>
<text x="404" y="132">BERTScore / COMET：学习型匹配</text><text x="404" y="150" fill="#586779">上下文嵌入相似度或人工质量回归，依赖模型与领域</text>
<rect x="18" y="184" width="724" height="52" rx="7" fill="#f7f8fa" stroke="#8aa0b3"/>
<text x="34" y="205" fill="#586779">人工评估（充分性、忠实性、流畅性、简洁性）与 LLM 评审（需盲评、多裁判、校准）</text>
<text x="34" y="225" fill="#586779">统计显著性（成对 bootstrap / 误差棒）与污染、版本、配置审计贯穿所有层次</text>
<defs><marker id="arr-gen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</g>
</svg>
<figcaption>

图 1：生成评估是分层的：BLEU/ROUGE 提供便宜但脆弱的表面信号；chrF 与学习型指标缓解词面/分词问题；人工评估提供语义与事实层面的判断；统计检验与污染审计决定这些分数能否支撑结论。各层不能互相替代。

</figcaption>
</figure>

### 机器翻译任务形式化

设有源语言句子 $x=x_1\cdots x_n$ 与目标语言句子 $y=y_1\cdots y_m$。机器翻译模型学习条件分布 $p_\theta(y\mid x)$，输出

$$
\hat y=\arg\max_{y} p_\theta(y\mid x)
$$

或在词表上的启发式搜索（beam search、长度归一化、覆盖惩罚等）。测试时给定源句 $x$ 与一个或多个人工参考译文的集合 $\mathcal R(x)$，自动指标计算 $M(\hat y,\mathcal R(x))$。这里有两个任务假设：**第一，参考译文是质量的高质量样本，但不是唯一正确答案；第二，评估目标是候选相对于参考的接近程度，而不是从源句独立判断语义正确性。** 因此一个系统可能输出语义正确但用词与参考不同的译文，分数却低于逐词抄袭参考的译文；也可能输出与参考共享大量词但语法/语义错误的译文，分数却较高。

BLEU 在提出时给出的设计目标是：与人工评估有较好相关性、对语言和任务相对独立、计算快速并支持多参考（[Papineni 等, 2002](source:bleu-2002)）。这些目标是经验性的工程约束，不是“BLEU 等于翻译质量”的定理。现代系统通常还会报告 chrF、学习型指标（如 COMET、BERTScore）与人工/LLM 评审，详见后文与 [生成质量评估](topic:ev.eval.generation)。

### 摘要任务形式化

摘要的输入是文档（或文档集合）$D$，输出摘要 $S$。**抽取式摘要**从源文档中选择若干句子或跨度的子集并拼接：

$$
S=\operatorname{concat}(u_{i_1},\dots,u_{i_k}),\qquad u_i\in \operatorname{units}(D),
$$

其中 $\operatorname{units}(D)$ 可以是句子、句子片段或词级跨度，选择受长度预算 $|S|\le L$、冗余与连贯性约束。**生成式（abstractive）摘要**则从模型分布 $p_\theta(S\mid D)$ 生成自由文本，允许改写、压缩、合并句子与引入源文没有的措辞。两者都可以有多个参考摘要 $\mathcal R=\{R_1,\dots,R_J\}$，因为同一文档可以有多种合法摘要，单一参考会惩罚未覆盖的合理内容。

摘要评估通常至少关心四个维度：**内容覆盖**（重要信息是否包含）、**忠实性/事实一致性**（摘要是否被源文档支持、有无幻觉）、**简洁性/压缩率**（是否冗余、是否超过长度预算）、**连贯性/可读性**（句子间是否顺畅）。ROUGE 主要度量与参考的表面内容重叠，尤其常用于内容覆盖；它不能直接测量忠实性与连贯性。抽取式系统输出受到源文限制，表面重叠与源文忠实性通常较高，但也可能选出冗余、不连贯或不重要的句子；生成式系统可以做压缩改写，但可能产生与源文不一致的幻觉，且同义改写会让 ROUGE 偏低。这一差异贯穿本单元的指标边界。

### 记号与基本假设

- 候选 $C$ 的长度记为 $|C|=m$，参考（多参考时为选定的参考长度）记为 $|R|=r$；
- $G_n(C)$ 表示候选的所有 $n$-gram 多重集合，$c_C(g)$ 为 n-gram $g$ 在候选中的出现次数；$c_R(g)=\max_{j} c_{R_j}(g)$ 为 $g$ 在参考集合中任一参考里的最大出现次数；
- 多参考时，BLEU 的匹配计数取“对每个 n-gram 在所有参考中的最大出现次数”作上限，而参考长度 $r$ 的选取（通常取与候选长度最接近的参考长度，或某些实现取最短参考）必须固定并报告；
- 评估假设测试集句子可独立统计，且参考译文/摘要质量可靠；语料级指标对句子长度分布、分词与大小写规范化敏感。

## 完整推导：从表面匹配到指标

### BLEU：修正 n-gram 精确率

对每个 $n\in\{1,\dots,N\}$，定义 **修正 n-gram 精确率**：

$$
p_n=\frac{\displaystyle\sum_{g\in G_n(C)}\min\!\big(c_C(g),\,c_R(g)\big)}
{\displaystyle\sum_{g\in G_n(C)}c_C(g)},
\qquad c_R(g)=\max_{j\in\{1,\dots,J\}}c_{R_j}(g).
$$

分子是候选与参考的“裁剪匹配数”，分母是候选全部 $n$-gram 数（等于 $\max(m-n+1,0)$）。**为什么要裁剪？** 若不裁剪，分子使用 $c_C(g)$ 与参考计数比较（或直接 `1{g∈R}`），一个把 “the” 重复多次的候选可以在 1-gram 精确率上被重复计分；裁剪把每个 n-gram 的贡献限制在参考中实际出现过的次数，使匹配数不超过参考中出现次数，同时保留候选侧的重复惩罚。极端例子：参考 “the cat sat on the mat” 中 “the” 出现 2 次；候选 “the the the the the the” 的 1-gram 匹配裁剪后只有 2，$p_1=2/6=1/3$，而所有 2-gram 均不在参考中，$p_2=0$，最终几何平均为 0。可见修正不仅防刷分，也自然惩罚重复词。

对 n-gram 阶数 $n$，若候选长度 $m<n$，分母为 0，$p_n$ 在原公式中无定义；常见实现会把该阶设为 0（于是 BLEU 为 0，除非使用平滑）。一些脚本使用加一平滑或截断平滑以避免短句/无匹配导致的 0 分，但这已经改变了原始定义，必须报告平滑方法、平滑常数与每句最小长度。**语料级 BLEU** 不是把句子 BLEU 简单平均，而是把整个测试集的裁剪匹配数与候选 n-gram 总数先累加：

$$
p_n^{\text{corpus}}=\frac{\sum_{s=1}^{S} c_{n,s}^{\text{clip}}}{\sum_{s=1}^{S} M_{n,s}},
$$

其中 $c_{n,s}^{\text{clip}}$ 是第 $s$ 句的裁剪匹配数，$M_{n,s}$ 是候选 n-gram 数。这样长句与短句按实际 n-gram 数量加权，且避免了逐句几何平均的零分问题。两种口径不可混用；论文中的 “BLEU” 通常是语料级，且必须报告分词、大小写、参考数、长度惩罚实现与平滑设置。

**长度惩罚（brevity penalty）。** 仅用 $p_n$ 会产生“短候选精确率高”的偏差：候选越短，分母越小，匹配上的 n-gram 比例容易变大，模型可以通过少翻译来获得高精确率。设候选长度 $m$、参考长度 $r$，定义

$$
BP(C,R)=
\begin{cases}
1, & m>r,\\[4pt]
\exp\!\left(1-\dfrac{r}{m}\right), & m\le r,
\end{cases}
$$

并约定 $m=0$ 时 $BP=0$（或按实现直接给 0 分）。当 $m=r$ 时 $\exp(1-r/r)=1$，与第一分支在边界连续；当 $m<r$ 时，令 $g(m)=1-r/m$，则 $g'(m)=r/m^2>0$，所以 $BP$ 随候选长度增加而严格增大（直到 $m=r$），长度不足越严重惩罚越重。若候选长于参考，$BP=1$，此时额外的错误 n-gram 会通过 $p_n$ 的分母自然拉低精确率，不再额外惩罚长度。**BLEU** 定义为

$$
\mathrm{BLEU}=\mathrm{BP}\cdot\exp\!\left(\sum_{n=1}^{N}w_n\log p_n\right)
=\mathrm{BP}\cdot\prod_{n=1}^{N}p_n^{w_n},
$$

默认 $N=4$、$w_n=1/4$。几何平均的关键性质是：只要某个 $n$ 阶精确率为 0，整个 BLEU 为 0（除非平滑），因此它强制候选在从 1-gram 到 4-gram 的局部词序上都与参考有匹配。几何平均对低阶精确率的变化很敏感；若各阶 $p_n$ 都接近 1，算术平均与几何平均差别不大，但在存在某一阶很低的词序错误时，几何平均惩罚更重。这也解释了为什么把 BLEU-4 分解为各阶 $p_n$ 与 BP 是必要的错误分析：只看一个总分无法判断系统是在词选择、二元搭配还是四元词序上出错。

**多参考与长度。** 当有多个参考时，裁剪上限 $c_R(g)$ 取所有参考中的最大出现次数，避免多个参考中的同一 n-gram 重复相加导致上限虚高；参考长度 $r$ 的选择会影响 BP：常见实现选与候选长度最接近的参考长度（并列时的取法随实现版本而变），其他实现可能用最短参考或平均长度。不同选择在边界样例上可产生不同的 BP，因此跨系统比较必须固定实现。这也是为什么在论文中只写 “BLEU-4” 不足以复现，应写明工具版本、tokenization、case、smoothing 与参考处理。

### ROUGE：召回导向的 n-gram 与 LCS

**ROUGE-N。** 对参考集合 $\mathcal R$（常见做法是每篇参考分别计算后取最大，或把所有参考 n-gram 合并，需明确）与 n-gram 集合，定义召回率与精确率：

$$
R_{\text{ROUGE-}n}
=\frac{\sum_{g\in G_n(C)}\min\!\big(c_C(g),\,c_R(g)\big)}
{\sum_{g}c_R(g)},\qquad
P_{\text{ROUGE-}n}
=\frac{\sum_{g}\min\!\big(c_C(g),\,c_R(g)\big)}
{\sum_{g}c_C(g)},
$$

$$
F_{\text{ROUGE-}n}=\frac{2P_{\text{ROUGE-}n}R_{\text{ROUGE-}n}}{P_{\text{ROUGE-}n}+R_{\text{ROUGE-}n}}.
$$

注意与 BLEU 的差异：ROUGE-N 的召回分母是**参考** n-gram 总数；BLEU 的修正精确率分母是**候选** n-gram 总数；ROUGE 的召回口径适合问“参考中的内容有多少被摘要保留”，但若候选非常冗长、把参考句子全文抄入，召回可以接近 1，因此 ROUGE 报告应同时给出精确率或 F 形式，并约束摘要长度。多参考时若把每个参考分别算 ROUGE 再取最大，会偏向与某一个参考最像的候选；若把所有参考 n-gram 合并，则与 BLEU 的最大裁剪计数口径不同；ROUGE-1.5.2 等工具的具体默认需要核对并写入实验设置。ROUGE 的 n-gram 有两类常见设置：ROUGE-1 看词覆盖，ROUGE-2 看局部搭配；对中文等无空格语言，token 划分方式同样影响结果。

**ROUGE-L 与 LCS。** 最长公共子序列（Longest Common Subsequence, LCS）允许跳过候选/参考中的词但不能改变相对顺序，衡量比连续 n-gram 更宽松的结构保持。设候选 token 序列 $C[1..m]$ 与参考 $S[1..n]$，LCS 长度 $L=\operatorname{LCS}(C,S)$ 由标准递推给出：

$$
D[i,j]=
\begin{cases}
0, & i=0\text{ 或 }j=0,\\
D[i-1,j-1]+1, & C_i=S_j,\\
\max\{D[i-1,j],D[i,j-1]\}, & C_i\ne S_j.
\end{cases}
$$

$L=D[m,n]$。ROUGE-L 的召回与精确率为

$$
R_{lcs}=\frac{L}{n},\qquad P_{lcs}=\frac{L}{m},
\qquad
F_{lcs}=\frac{(1+\beta^2)P_{lcs}R_{lcs}}{R_{lcs}+\beta^2 P_{lcs}}.
$$

当 $\beta=1$ 时 $F_{lcs}$ 是精确率与召回率的调和平均；当 $\beta>1$ 时更偏重召回。Lin 的 ROUGE 论文与常见工具讨论了不同权重设置；由于不同实现默认 $\beta$ 与多参考聚合方式可能不同，报告时必须明确。**为什么用 LCS 而不是最长公共子串？** 摘要可以压缩或插入功能词，LCS 允许跨越被删除/插入的词，只要核心内容顺序一致即可计分；但 LCS 仍不能识别同义改写、否定或事实冲突，而且它偏好长序列，若候选把多个参考句子拼接，LCS 也可能较高。对多句摘要，常用 ROUGE-Lsum（对每个候选-参考句对求 LCS 并汇总），它与整体 ROUGE-L 不同；这是实现层面的重要变体，读者应区分“全局 LCS”与“按句子汇总的 LCS”。

**ROUGE-L 的递推复杂度。** 朴素二维动态规划时间 $O(mn)$、空间 $O(mn)$；用滚动数组可降到 $O(\min(m,n))$ 空间。对长为几百 token 的摘要，单次计算很小，但对大规模评测与多参考/多句组合，仍应按样本数乘以 $O(mn)$ 估算；与 BLEU 的线性时间不同，ROUGE-L 的复杂度主要由长文本决定。

### 抽取式与生成式摘要的评估差异

抽取式摘要的候选 $S$ 是源文单元的子集（或重排/保留原文），因此：(1) 与源文的事实一致性通常有结构保证（但选句可能脱离上下文、造成误导）；(2) 与参考摘要的词面重叠通常较高，ROUGE-1/N 容易取得高分；(3) 系统不能通过改写增加信息，评估应额外关注**内容选择**（是否覆盖关键信息）和**冗余/连贯性**；(4) 若参考摘要是生成式改写，抽取式系统可能因参考用词不同而吃亏，反之参考是抽取式时生成式系统的同义改写会被词面指标低估。生成式摘要则：(1) 允许压缩、合并与改写，可能更流畅简洁，但可能引入源文没有的内容（幻觉）或漏掉关键限定；(2) ROUGE 对同义/语序不敏感，可能低估高质量改写；(3) 必须引入忠实性/事实一致性检查与人工评估，而不能只依赖 ROUGE。两者共享的评估原则是：**固定摘要长度/压缩率约束、明确参考数量与来源、同时报告内容重叠与事实/人工质量**；在下表中进一步对照。

## 学习型指标、显著性与人工评估的位置

### chrF 与学习型指标

**chrF** 在字符 n-gram 上计算精确率与召回率，再做 F 形式：

$$
\mathrm{chrF}_\beta=(1+\beta^2)\frac{\mathrm{chrP}\cdot\mathrm{chrR}}{\beta^2\mathrm{chrP}+\mathrm{chrR}},
$$

常用 $\beta=2$（偏重召回，记 chrF2）。它不依赖词切分，对形态丰富语言、拼写变化、中文等字符语言更稳健；但字符 n-gram 仍然无法理解语义，且字符 n-gram 阶数、空白/标点处理与大小写规范化会改变分数。chrF 与 BLEU 常一起报告，尤其当语言的分词器不稳定时；[Soft Metrics](source:soft-metrics-2026) 所研究的 ChrF/BLEU/ROUGE 连续松弛也说明这些表面指标本身是当前指标研究的对象，而不是已经完成的终局。

**BERTScore** 使用预训练上下文嵌入计算 token 级软匹配。对候选 token 表示 $e(x_i)$（集合 $x$）与参考 token 表示 $e(y_j)$（集合 $y$），定义召回（对参考求平均）与精确率（对候选求平均）的贪心对齐：

$$
R_{\mathrm{BERT}}=\frac{1}{|y|}\sum_{y_j\in y}\max_{x_i\in x}\cos\!\big(e(x_i),e(y_j)\big),\qquad
P_{\mathrm{BERT}}=\frac{1}{|x|}\sum_{x_i\in x}\max_{y_j\in y}\cos\!\big(e(x_i),e(y_j)\big),
$$

再取调和平均得到 $F_{\mathrm{BERT}}$（可选 IDF 加权）。与 n-gram 指标相比，它能识别同义/词形相近的匹配；但它依赖所选编码器、层数、语言覆盖与权重，余弦相似度不是语义蕴含的保证，也可能受到参考/模型同分布的影响。**COMET** 则是监督学习型指标：用人工标注的源句、参考译文与候选译文质量训练回归/排序模型，输入三元组(或仅源句+候选)预测分数；参考无关（QE）变体在没有参考时也可用，但需要训练数据与模型权重，跨语言/跨领域表现依赖训练分布。两者都属于“学习型/软”评估，适合补充而非替代人工评估；它们对对抗扰动、参考风格、数据污染和校准的性质需要专门验证。系统方法见 [生成质量评估](topic:ev.eval.generation) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

### 显著性检验：两个 BLEU/ROUGE 差的含义

自动指标在有限测试集上计算，两个系统的总分差异可能只是测试样本抽样波动。设测试集有 $n$ 个句子，比较系统 A 与 B 在同一测试集上的句子级分数差 $d_s=M_A(s)-M_B(s)$，其均值 $\bar d$ 与样本标准差 $s_d$。若句子被视为近似独立，均值的标准误约为

$$
\mathrm{SE}(\bar d)=\frac{s_d}{\sqrt{n}},
$$

95% 近似置信区间为 $\bar d\pm 1.96\,\mathrm{SE}$。例如合成例子（非某篇论文的具体数据）：$n=1000$，观测平均差 $\bar d=0.010$，配对差异标准差 $s_d=0.20$，则 $\mathrm{SE}=0.20/\sqrt{1000}\approx0.00632$，95% 区间约为 $[0.010-0.0124,\,0.010+0.0124]=[-0.0024,0.0224]$，包含 0，说明在这组假设下不能把 0.010 的 BLEU 差解释为稳定优势。真实评估中句子并非独立、长度差异大、指标非线性，通常用 **成对 bootstrap 重采样句子**或 **近似随机化（approximate randomization）** 估计差异分布（[Koehn, 2004](source:koehn-2004)）；显著性还受多重比较影响（同时比较多个系统/多个指标时假阳性升高），应做校正并报告效应量与区间，详见 [显著性检验与成对比较](unit:ev.eval.stats.compare)、[置信区间](unit:ev.eval.stats.ci) 与 [Adding Error Bars to Evals](source:errorbars-2024)。

### 人工评估与 LLM 评审

自动指标只是代理，人工评估至少能区分：充分性/忠实性（信息是否正确完整）、流畅性（目标语言是否自然）、简洁性、事实一致性、风格与任务特定要求。常见协议包括直接评估（DIRECT ASSESSMENT）、多维 Likert 评分、成对偏好、错误分类标注（如漏译/添译/幻觉）与盲评随机化；标注者一致性、指南与样例校准决定了评估可靠性，详见 [人类评估：协议与一致性](topic:ev.eval.human) 与 [一致性度量](unit:ev.eval.human.agreement)。LLM-as-a-Judge 可降低大规模评估成本，但存在位置偏差、冗长偏差、自我偏好、评分尺度不校准与对参考/模型的依赖；应使用盲评、成对比较、多个裁判与人类抽样校准，不能把 LLM 分数当作无偏真值，详见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。本单元只说明这些方法在生成评估流程中的位置，不重复其协议与统计推导。

## 算法流程与复杂度

下面的伪代码给出句子/语料级 BLEU 与 ROUGE-L 的基本计算。实际实现还必须指定 tokenization、大小写、多参考处理、平滑和权重。

```text
输入: 候选集合 {C_s}, 参考集合 {R_s}, BLEU 阶数 N=4, 平滑/长度规则
输出: BLEU, ROUGE-N/L (按配置)

# BLEU (语料级)
for n = 1..N:
    clip_total[n] ← 0; cand_total[n] ← 0
    for each sentence s:
        for each n-gram g in C_s:
            cand_total[n] += 1
            clip_total[n] += min(count(C_s, g), max_{r in R_s} count(r, g))
    if cand_total[n] > 0:
        p[n] ← clip_total[n] / cand_total[n]
    else:
        p[n] ← 0                    # 或按声明的平滑规则
C_len ← Σ_s |C_s|; R_len ← Σ_s closest_ref_len(C_s, R_s)
if C_len == 0: BP ← 0 else: BP ← 1 if C_len > R_len else exp(1 - R_len / C_len)
BLEU ← BP * exp(mean_n(log(p[n])))  # p[n]=0 时 BLEU=0

# ROUGE-L (每对候选-参考)
for each (C, R):
    D[0..|C|][0..|R|] ← 0
    for i = 1..|C|:
        for j = 1..|R|:
            if C[i] == R[j]: D[i][j] ← D[i-1][j-1] + 1
            else:            D[i][j] ← max(D[i-1][j], D[i][j-1])
    L ← D[|C|][|R|]
    P_lcs ← L / |C|; R_lcs ← L / |R|
    F_lcs ← (1+β²) P_lcs R_lcs / (R_lcs + β² P_lcs)
```

**复杂度。** BLEU 的时间与内存为 $O(N\cdot \text{总 token 数})$（用哈希表统计 n-gram；全部句子可流式累计）；ROUGE-L 对每对候选—参考为 $O(|C|\cdot|R|)$ 时间，滚动数组空间 $O(\min(|C|,|R|))$，若有 $J$ 个参考和多句摘要则乘以配对数；BERTScore 的朴素对齐为 $O(|x||y|d)$（$d$ 为嵌入维度，实际可用矩阵乘与近似/批处理优化）；COMET 是神经网络前向推理，成本取决于模型规模；成对 bootstrap 若重复 $B$ 次、每次重算指标，则为 $O(B \cdot \text{单次评估成本})$，实践中可缓存句子级统计以降低均值的重采样成本。

| 指标 | 方向与匹配粒度 | 是否需要参考 | 可微/可训练 | 主要擅长 | 主要失效 |
| --- | --- | --- | --- | --- | --- |
| BLEU | 候选侧修正 n-gram 精确率 + 长度惩罚，词/token n-gram | 需要（一个或多个参考） | 离散计数，原式不可微；有软松弛研究 | 快速比较译文局部匹配与词序 | 同义改写、词形、语义/事实、跨分词；短句/无匹配归零 |
| ROUGE-N | 参考侧 n-gram 召回（可配 P/F） | 需要 | 离散计数；可软松弛 | 摘要内容覆盖 | 抄袭/冗长、精确率缺失、多参考聚合 |
| ROUGE-L | 参考与候选的 LCS，F 形式 | 需要 | 动态规划不可微；可软松弛 | 摘要结构/长序列覆盖 | 同义、语序变化、事实性；LCS 偏好长文本 |
| chrF | 字符 n-gram 精确/召回 F | 需要 | 离散计数；可软松弛 | 形态丰富、无空格/字符语言 | 语义不敏感、字符归一化敏感 |
| BERTScore | 上下文嵌入的软 token 匹配 | 需要 | 依赖嵌入模型；可反向传播 | 同义/词形近似 | 模型/语言/层数依赖、非蕴含保证、计算成本 |
| COMET 等学习型 | 训练回归/排序的人类质量预测 | 常需参考，也有无参考变体 | 可微模型 | 与人工相关性更高、覆盖语义 | 训练分布/领域/语言偏移、数据污染、校准与可解释性 |
| 人工评测 | 多维充分/忠实/流畅/简洁 | 需要协议与标注者 | 不适用 | 语义、事实、风格与任务目标 | 成本高、主观性、一致性与规模化困难 |

| 维度 | 抽取式摘要 | 生成式摘要 |
| --- | --- | --- |
| 输出来源 | 源文句子/跨度的子集 | 模型生成的自由文本 |
| 与源文一致性 | 原文片段有结构保证，但可能断章取义 | 可能改写正确，也可能出现幻觉 |
| ROUGE 倾向 | 词面重叠通常较高，易刷高召回 | 同义/压缩可能降低表面分数，抄袭参考时虚高 |
| 主要能力要求 | 句子重要性、冗余控制、连贯排序 | 内容选择、压缩改写、事实一致性 |
| 评估重点 | ROUGE/内容覆盖 + 冗余/连贯性 + 长度 | ROUGE + 忠实性/事实性 + 人工 + 长度 |
| 典型失败 | 选到不相关但有重叠的句子、拼接不连贯 | 遗漏关键信息、添加源文没有的内容、风格漂移 |

## 手算示例

### 示例 A：BLEU-4 的完整计算

取候选

$$
C=\texttt{the cat is on the mat today}
$$

（7 个 token），参考

$$
R=\texttt{the cat is on the mat}
$$

（6 个 token）。先算各阶修正精确率：

- **1-gram：** 候选计数为 the:2、cat:1、is:1、on:1、mat:1、today:1，共 7 个；参考中 the:2、cat:1、is:1、on:1、mat:1，共 6 个。逐词裁剪匹配为 $2+1+1+1+1+0=6$，故 $p_1=6/7$。
- **2-gram：** 候选有 6 个：the cat、cat is、is on、on the、the mat、mat today；参考有 5 个：the cat、cat is、is on、on the、the mat。匹配 5 个，$p_2=5/6$。
- **3-gram：** 候选 5 个：the cat is、cat is on、is on the、on the mat、the mat today；参考 4 个：前四个。匹配 4 个，$p_3=4/5$。
- **4-gram：** 候选 4 个：the cat is on、cat is on the、is on the mat、on the mat today；参考 3 个：前三个。匹配 3 个，$p_4=3/4$。

候选长度 $m=7>r=6$，所以 $BP=1$。因此

$$
\mathrm{BLEU}
=\left(\frac67\cdot\frac56\cdot\frac45\cdot\frac34\right)^{1/4}
=\left(\frac37\right)^{1/4}.
$$

计算 $\ln(3/7)=\ln 3-\ln 7\approx1.098612-1.945910=-0.847298$，除以 4 得 $-0.211825$，取指数得 $\mathrm{BLEU}\approx0.8091$。这里乘积发生伸缩：分子与分母依次约掉，只剩 3/7；这也说明高 1-gram 匹配不自动带来同等高 BLEU，必须四阶都保持较好匹配。

**长度惩罚示例。** 若候选改为较短的 “the cat is on”（4 个 token），其 1-gram 到 4-gram 均能在参考中找到，故 $p_1=p_2=p_3=p_4=1$；但 $m=4<r=6$，

$$
BP=\exp\!\left(1-\frac64\right)=\exp(-0.5)\approx0.6065,\qquad
\mathrm{BLEU}\approx0.6065.
$$

虽然所有局部 n-gram 都正确，BLEU 仍因候选过短而大幅降低。**重复惩罚示例。** 参考仍是 “the cat is on the mat”，候选为 “the the the the the the”（6 个 the）。原 1-gram “the” 在参考中出现 2 次，裁剪后匹配数为 2，$p_1=2/6=1/3$；候选 2-gram “the the” 不在参考中，$p_2=0$，故 $\mathrm{BLEU}=0$。这三个例子合起来说明了：BLEU 不只是“看词有没有出现”，还同时约束重复、阶数与长度。

### 示例 B：ROUGE-1、ROUGE-2 与 ROUGE-L

取候选

$$
C=\texttt{the cat sat on the mat}
$$

（6 个 token），参考

$$
R=\texttt{the cat is on the mat}
$$

（6 个 token）。

**ROUGE-1。** 参考 unigram 计数为 the:2、cat:1、is:1、on:1、mat:1（共 6）；候选 the:2、cat:1、sat:1、on:1、mat:1（共 6）。匹配数（裁剪）为 the 2 + cat 1 + on 1 + mat 1 = 5，故 $R_{\mathrm{ROUGE-1}}=5/6$，$P_{\mathrm{ROUGE-1}}=5/6$，$F=5/6\approx0.8333$。

**ROUGE-2。** 参考 bigram 为 the cat、cat is、is on、on the、the mat（5）；候选 bigram 为 the cat、cat sat、sat on、on the、the mat（5）。匹配 the cat、on the、the mat 共 3 个，故 $R_{\mathrm{ROUGE-2}}=3/5=0.6$，$F=0.6$。

**ROUGE-L。** 两个序列分别为

```text
C: the   cat   sat   on   the   mat
R: the   cat   is    on   the   mat
```

LCS 可取 `the cat on the mat`，长度 $L=5$（跳过候选的 `sat` 与参考的 `is`）。因此

$$
P_{lcs}=\frac56,\qquad R_{lcs}=\frac56,\qquad
F_{lcs}=\frac{2\cdot(5/6)\cdot(5/6)}{5/6+5/6}=\frac56\approx0.8333
$$

（取 $\beta=1$）。注意 LCS 能跨过 `sat` 与 `is` 的差异，因此比 ROUGE-2 的 0.6 高；但若把候选中的 “sat” 改成 “was”，LCS 仍可跳过该词，表面上看不出语序/功能词错误。这正是 ROUGE-L 对“非连续匹配”宽容、却对事实性不敏感的双面性。

### 示例 C：显著性直觉（合成数据）

设某测试集有 1000 个句子，系统 A 相对系统 B 的句子级 BLEU 差（或重采样后的统计量）均值为 0.010，配对差的标准差为 0.20。若用简单标准误近似：

$$
\mathrm{SE}=\frac{0.20}{\sqrt{1000}}\approx0.00632,
$$

95% 区间约为 $0.010\pm1.96\times0.00632=[-0.0024,0.0224]$，包含 0。这个例子不是任何论文的实测结果，而是说明：**0.010 的 BLEU 差在 1000 句上未必是显著优势**，尤其当差异分布方差大、句子长度差异大时。实际应使用成对 bootstrap/近似随机化，报告置信区间、测试集大小、抽样单位和多重比较校正；参见 [显著性检验与成对比较](unit:ev.eval.stats.compare) 与 [Adding Error Bars to Evals](source:errorbars-2024)。

## 变体、对比与权衡

**生成指标的选择不能脱离任务。** 对翻译，如果目标是快速筛选大量候选并比较局部词序，BLEU 与 chrF 是低成本基线；如果要衡量语义忠实、词形变化或低资源语言，学习型指标和人工评估更合适；对摘要，ROUGE-1/2/L 衡量与参考的表面覆盖，但抽取式系统更容易在 ROUGE 上占优，生成式系统必须额外评估忠实性和可读性；对单个参考的摘要任务，ROUGE 的召回上限受参考本身覆盖度限制，多参考或人工评估更可靠。对任何自动指标，都应当：

- 报告**指标实现与配置**：tokenization、大小写、BLEU 阶数/权重/平滑/长度参考规则、ROUGE 类型/β/多参考聚合、chrF 阶数/β、学习型指标模型版本；
- 报告**语料级与句子级口径**：语料级 BLEU 不等于句子级平均，短句/空候选约定要写清楚；
- 报告**统计不确定性**：测试集大小、置信区间、成对检验、多重比较；不把小数点后第三位的差异当作结论；
- 对生成式输出，同时报告**参考重叠、事实/忠实性、人工质量与长度**，并做错误分类分析；
- 检查**数据来源与污染**：参考译文/摘要和测试集是否可能出现在预训练语料中，详见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic) 与 [基准污染与报告](unit:ev.eval.dynamic.contamination)。

## 成立条件、反例与常见误区

1. **“BLEU 高就等于翻译质量高。”** 反例：候选把参考中的高频词按参考局部搭配重复组合，可能获得不错的 1/2-gram 分数但语义不通；相反，语义正确但使用同义词、改变语序或词形的译文 BLEU 很低。BLEU 对语义、否定、数字、专名拼写与长距离连贯没有显式建模；它是与参考的表面相关性代理，不是质量定义。
2. **“语料级 BLEU 等于各句 BLEU 的平均。”** 不相等。语料级先累加分子/分母再算 $p_n$ 与 BP；句子级先算再平均。短句可能因为 $p_4$ 无定义/为 0 被丢弃或得 0，句子平均会被其扭曲；长句在语料级按 n-gram 数加权。论文应明确报告哪一种；不能把不同实现、不同分词、不同参考数量下的 BLEU 直接相减。
3. **“只要用了 BLEU-4，分数就可跨模型/跨语言/跨数据集比较。”** 不成立。分词器（尤其中文/日文/子词）、大小写、标点、参考数、参考长度选择、平滑、N 与权重都会改变数值；跨语言测试集上的 BLEU 缺乏统一可比性。跨系统比较必须固定配置并报告工具/版本；对低资源、形态丰富语言应辅以 chrF、METEOR/学习型指标等，而不是只看 BLEU。
4. **“ROUGE-L 是最长公共子串，或者它衡量摘要语义。”** ROUGE-L 用 LCS（允许跳过词、保持顺序），不是必须连续的子串；它也不检查语义、事实、否定或同义。LCS 对删除/插入较宽容，但对换序、同义改写与事实错误不敏感；不同工具中全局 ROUGE-L 与按句汇总的 ROUGE-Lsum、β 取值也不同。
5. **“抽取式与生成式摘要可以用同一 ROUGE 门槛直接比较。”** 抽取式系统通常更容易在 ROUGE 上取得高词面重叠，生成式系统即使语义正确也可能因改写同义词而分数较低；反过来，抽取式高 ROUGE 可能来自选出冗长、不连贯的原文片段。比较必须在相同摘要长度约束、参考集合与系统类型下进行，并加入忠实性/人工评估或任务特定指标。
6. **“ROUGE 召回高就一定内容完整。”** 召回只相对于参考而言；如果参考本身只覆盖文档一部分，或候选通过复制大段文本把参考词全部覆盖，召回可以很高但摘要冗长、重复且可能遗漏参考之外的要点。相反，生成式摘要可能用不同说法准确概括全部要点但 ROUGE 低。因此 ROUGE 需要与长度、精确率、人工/事实评估联用；多参考时也要避免只选最有利的一个参考报告。
7. **“chrF/COMET/BERTScore 等新指标解决了问题，可以替代人工。”** 学习型指标与字符指标缓解了词面/分词问题，但仍依赖训练数据、模型与语言覆盖；BERTScore 的余弦相似不是蕴含判定，COMET 的分数需要按任务与领域校准，且可能被参考风格或模型偏差影响。它们应与人工抽样、忠实性检查与统计不确定性一起使用，不能把单一模型分数当作无偏真值。
8. **“两个系统的 BLEU 相差 0.5 就是前者更好。”** 未报告方差与显著性时，这个差异可能来自测试集抽样、句子长度或分词波动；在小测试集、大量系统比较或多次调参后更不可靠。应报告置信区间与成对显著性检验，并区分统计显著、实际重要与业务有用；多重比较需要校正，详见 [统计显著性与不确定性](topic:ev.eval.stats)。
9. **“测试集里的参考文献和候选都是干净的，所以分数可信。”** 参考文献可能出现在训练语料、模型输出可能记住测试样本；大规模网络爬取的测试集/参考尤其容易污染。即使没有显式泄漏，开发者反复在测试集上选模型/调指标也会造成基准过拟合。应使用时间切分、去重、私有/动态测试集与污染检测，不能只检查训练集与测试集字面交集。

## 前沿与开放问题

- **连续可微的软生成指标。** [Soft Metrics: Continuous Relaxations of ChrF, BLEU, and ROUGE](source:soft-metrics-2026)（Zouhar 等，2026，预印本）提出用期望 n-gram 计数替代离散匹配计数，使 ChrF、BLEU 与 ROUGE 在序列分布上连续可微，便于梯度分析、直接优化与误差诊断。其开放问题包括：软指标与人类判断的相关性、跨语言/低资源可靠性、直接把软指标用于训练时是否引入可利用的偏差或退化，以及它与 LLM 评审的分工。该文是预印本，尚不应视为已替代经典指标的定论；本主题的来源表将其列为本单元的前沿来源。
- **评估误差棒与显著性报告。** [Adding Error Bars to Evals](source:errorbars-2024)（Miller，2024，预印本）从统计角度讨论如何给语言模型评估添加误差棒、置信区间与成对比较。对 BLEU/ROUGE 这类非线性、基于句子重采样并涉及多参考/多系统的指标，如何选择独立的抽样单位（句子/文档）、处理长度分层、校正多重比较并在报告中呈现不确定性仍是开放问题；参见 [统计显著性与不确定性](topic:ev.eval.stats)。
- **LLM 评审与基准污染的边界。** 生成评估越来越多地使用 LLM-as-a-Judge，但裁判偏差、校准与自偏好仍未解决，见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 与 [生成质量评估](topic:ev.eval.generation)。同时，[Benchleaking Is Accelerating](source:benchleaking-2026)（Qin 等，2026，预印本）报告基准污染从后训练蔓延到预训练基座，提示即使生成指标中的参考文献没有直接出现在训练集，模型也可能通过预训练记忆影响分数；该文为预印本，检测与治理方法仍在发展，详见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)。
- **开放问题。** 对长文摘要、对话摘要、多语言低资源翻译，n-gram 指标的相关性下降更明显；如何在控制成本的同时结合参考指标、无参考事实检查、人工评估与可审计的模型评审，仍是当前没有统一答案的问题。软指标、学习型指标与人类评估的“校准”和“可复现性”标准，以及评估协议如何抵抗基准污染和选择性报告，值得作为后续研究方向。

## 自测与面试追问

以下问题用于自测，不是企业真题；建议先手算再核对。

1. **概念题：** BLEU 为什么要对 n-gram 计数做“裁剪”？如果没有裁剪，重复词的候选会发生什么？brevity penalty 为什么是必要的？  
   *参考要点：* 裁剪把候选 n-gram 的匹配贡献限制在参考中实际出现的最大次数，防止重复同一词/短语在精确率上被重复计分；若不做裁剪而只要某 n-gram 在参考中出现过就把候选的每次出现都计为匹配，重复 “the” 的候选 1-gram 精确率会被高估为 1；裁剪后上限由参考中的 2 次决定，$p_1=2/6=1/3$ 且 2-gram 为 0。brevity penalty 惩罚短于参考的候选，因为短输出分母小、容易获得高精确率，模型可以靠少说话规避错误；BLEU 用 BP 与长度惩罚平衡这一偏差。
2. **计算题：** 候选 “the cat is on the mat”（6 词），参考 “the cat is on the mat today”（7 词），计算 BLEU-4（无平滑）。提示：四阶候选 n-gram 都在参考中出现。  
   *参考要点：* $p_1=p_2=p_3=p_4=1$；候选 $m=6<r=7$，$BP=\exp(1-7/6)=\exp(-1/6)\approx0.8465$；BLEU $=0.8465$（若用 N=4、均匀权重）。这体现了长度惩罚：即使所有候选 n-gram 都匹配，短于参考仍被惩罚。
3. **计算题：** 候选 “the red car”（3 词），参考 “the blue car is fast”（5 词）。求 ROUGE-1 的 R/P/F（单参考）、ROUGE-L 的 LCS 长度与 $F_{lcs}$（β=1）。  
   *参考要点：* 参考 unigram the、blue、car、is、fast；候选 the、red、car；匹配 the 与 car 共 2 个，$R=2/5$，$P=2/3$，$F=2(2/5)(2/3)/(2/5+2/3)=8/15/(16/15)=1/2$。LCS 为 `the car`，长度 2；$P_{lcs}=2/3$，$R_{lcs}=2/5$，$F_{lcs}=1/2$。注意 “red” 与 “blue” 不匹配但 LCS 可跳过它们；F 值为 0.5 而不是 1。
4. **设计题：** 你要评估一个中文生成式新闻摘要系统，只有 50 篇人工参考摘要，且担心事实错误与表面抄袭。请设计包含自动指标、统计检验与人工/事实评估的评估方案，并说明如何解释 ROUGE 高分。  
   *参考要点：* 固定摘要长度/压缩率与 tokenization，报告 ROUGE-1/2/L（说明实现与 β/多参考规则）、chrF（字符级适合中文）、可能的 BERTScore/COMET（注明模型与语言）；由于参考只有 50 篇，报告 bootstrap 置信区间与成对比较，不做过度细致的排名；加入忠实性/事实一致性检查（如抽取实体/数字核对、人工抽样或可控的 LLM 裁判并人工校准），人工评估覆盖覆盖度、忠实性、简洁性、连贯性；给出错误分类（漏信息、幻觉、抄袭冗余、改写不当）；ROUGE 高只说明与参考词面/顺序重叠高，必须结合事实评估、长度与人工评分解释，不能单凭 ROUGE 判定系统更好。
5. **面试追问：** 什么情况下你会用 chrF、BERTScore/COMET 或人工评估替代 BLEU/ROUGE？如何验证一个新指标是否适合你的任务？  
   *参考要点：* 当语言分词不稳定、形态变化多、同义改写多、低资源或目标是语义/事实质量时，BLEU/ROUGE 不足；chrF 对字符级/形态变化更稳，BERTScore/COMET 可捕捉语义相似/学习型质量，但需检查语言支持、领域偏移、模型版本与成本；人工评估适合无法自动判断的忠实性、流畅性、任务价值。验证新指标应看其与独立人工评分的相关性/一致性、对已知质量层次（好/中/差、扰动/对抗样本）的区分度、跨领域/语言稳定性、对长度/风格偏差的敏感性、方差/置信区间以及是否受到测试数据/模型污染；不能只看与某个基准排行榜的一致性。

## 参考资料与覆盖检查

- Kishore Papineni, Salim Roukos, Todd Ward & Wei-Jing Zhu, *BLEU: a Method for Automatic Evaluation of Machine Translation*（ACL 2002）：修正 n-gram 精确率、brevity penalty 与多参考设定（[bleu-2002](source:bleu-2002)）。
- Chin-Yew Lin, *ROUGE: A Package for Automatic Evaluation of Summaries*（2004）：ROUGE-N、ROUGE-L 与摘要评估（[rouge-2004](source:rouge-2004)）。
- Vilém Zouhar 等, *Soft Metrics: Continuous Relaxations of ChrF, BLEU, and ROUGE*（2026，预印本）：生成指标的连续松弛与可微性（[soft-metrics-2026](source:soft-metrics-2026)）。
- Philipp Koehn, *Statistical Significance Tests for Machine Translation Evaluation*（EMNLP 2004）：翻译评估的成对显著性检验（[koehn-2004](source:koehn-2004)）。
- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：机器翻译、摘要与评估的教材讲解（[slp3](source:slp3)）。
- Evan Miller, *Adding Error Bars to Evals*（2024，预印本）：评估分数的误差棒与统计报告（[errorbars-2024](source:errorbars-2024)）。

**覆盖检查。** 本单元覆盖知识数据的五个要点：① BLEU 的修正 n-gram 精确率与 brevity penalty——见“BLEU：修正 n-gram 精确率”推导与示例 A；② ROUGE-N/L（LCS 的 F 形式）与摘要评估——见 ROUGE 推导、LCS 递推与示例 B；③ chrF/COMET/BERTScore、显著性检验与人工评估指向 ev.eval——见“学习型指标、显著性与人工评估的位置”，系统方法见 [生成质量评估](topic:ev.eval.generation)、[统计显著性与不确定性](topic:ev.eval.stats) 与 [人类评估：协议与一致性](topic:ev.eval.human)；④ 摘要的抽取式 vs 生成式评估差异——见定义、对比表与成立条件；⑤ 现代 soft 指标、LLM 评估与基准污染见 ev.eval.generation——见前沿与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)。本单元不重复生成模型的编码器—解码器/注意力结构（见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder) 与 [加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment)），也不替代下一个单元对 SQuAD/GLUE 等理解基准与污染协议的具体分析。
