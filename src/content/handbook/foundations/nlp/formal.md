---
uid: fnd.nlp.formal
kind: topic
title: 形式语言、句法与语义
description: 用文法、自动机、解析算法与组合语义串起自然语言处理的形式基础，讲清形式语言层级、CKY/PCFG、依存解析与 λ-演算/CCG/模型论语义的边界，并导航五个知识单元的学习路线、手算检查与前沿问题。
order: 7
reviewed: "2026-12-23"
status: published
---

## 概览：为什么需要形式语言、句法与语义

自然语言是一个“以有限规则驾驭无限句子”的系统：词表有限，句子却可以任意长、任意嵌套；同一串词还可能对应多种句法结构与多种意义。在统计与神经方法成为主流之前，NLP 必须先回答几个更基础的问题：**什么算一个合法的句子？句子的结构如何被有限规则刻画？如何用可计算的算法从词序列恢复结构？结构又如何组合成可判断真假的语义？** 形式语言理论用字母表、产生式与自动机回答第一个问题；句法分析用 CFG、PCFG、依存树与转移/图式算法回答第二个和第三个问题；形式语义用 λ-演算、模型论、组合范畴文法（CCG）与事件语义回答第四个问题。Chomsky 1956 年的三条模型论文把文法按产生式分层，并与有限状态机、下推过程等计算模型对应（[Chomsky, 1956](source:chomsky-1956)），这为“解析需要多强的计算资源”“神经网络的表达力上限在哪”提供了可比较的标尺。

本主题不是要证明“自然语言就是上下文无关文法”或“意义就是逻辑公式”，而是要建立一套**能计算、能证明、能诊断边界**的形式骨架。实际 NLP 系统会在统计、神经与规则之间做权衡，但任何时候都需要清楚：词形分析为什么要用有限状态转导，句法歧义为什么在 $O(n^3)$ 内仍有指数多棵树，PCFG 的独立假设如何失效，依存树的投影性约束如何影响解析器，量词辖域与事件进行体为什么不是简单的字符串模式。形式语言层级、解析复杂度与组合语义正是这些问题的共同语言。

<figure class="theory-figure">
<svg viewBox="0 0 720 280" role="img" aria-labelledby="fnd-formal-title fnd-formal-desc" xmlns="http://www.w3.org/2000/svg">
<title id="fnd-formal-title">形式语言、句法与语义模块知识树</title>
<desc id="fnd-formal-desc">顶部形式文法与乔姆斯基层级向下连接有限状态自动机与上下文无关文法；上下文无关文法进一步连接依存句法解析与形式语义；五个单元共同构成从语言集合到结构解析再到组合意义的依赖链。</desc>
<defs><marker id="ff-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="262" y="20" width="196" height="48" rx="8" fill="#eef2f7" stroke="#4f6b8a" stroke-width="1.6"/>
<text x="360" y="40" text-anchor="middle">形式文法与乔姆斯基层级</text>
<text x="360" y="57" text-anchor="middle" font-size="10" fill="#586779">grammar · 语言类与等价/范式</text>
<rect x="52" y="118" width="176" height="48" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="140" y="138" text-anchor="middle">有限状态自动机与转导</text>
<text x="140" y="155" text-anchor="middle" font-size="10" fill="#586779">automata · 形态/纠错/Viterbi</text>
<rect x="272" y="118" width="176" height="48" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="360" y="138" text-anchor="middle">上下文无关文法与 PCFG</text>
<text x="360" y="155" text-anchor="middle" font-size="10" fill="#586779">cfg · CKY/Earley/inside</text>
<rect x="492" y="118" width="176" height="48" rx="8" fill="#f7f2ea" stroke="#9a6b2f" stroke-width="1.6"/>
<text x="580" y="138" text-anchor="middle">依存句法与转移/图式解析</text>
<text x="580" y="155" text-anchor="middle" font-size="10" fill="#586779">dependency · UAS/LAS/投影性</text>
<rect x="272" y="214" width="176" height="48" rx="8" fill="#f3eef7" stroke="#6a4c93" stroke-width="1.6"/>
<text x="360" y="234" text-anchor="middle">λ-演算与组合语义</text>
<text x="360" y="251" text-anchor="middle" font-size="10" fill="#586779">semantics · Montague/CCG/事件</text>
</g>
<g fill="none" stroke="#586779" stroke-width="1.6">
<path d="M310 68 C 240 92, 170 96, 142 116" marker-end="url(#ff-arrow)"/>
<path d="M360 68 V116" marker-end="url(#ff-arrow)"/>
<path d="M410 68 C 470 92, 540 96, 574 116" marker-end="url(#ff-arrow)"/>
<path d="M360 166 V212" marker-end="url(#ff-arrow)"/>
<path d="M448 142 H490" marker-end="url(#ff-arrow)"/>
</g>
</svg>
<figcaption>

图 1：本主题五个单元的知识树与主要依赖。实线表示先修/概念依赖；自动机为形式文法提供有限状态刻画，CFG/PCFG 是句法解析与组合语义的中枢，依存解析与语义单元共享结构表示但各自职责清晰。

</figcaption>
</figure>

## 模块知识树与单元地图

五个知识单元按“**语言是什么 → 有限记忆能做什么 → 递归结构如何解析 → 词间结构如何高效求解 → 结构如何组合成意义**”组织。它们不是彼此独立的百科条目，而是一条逐步增加表达能力、同时暴露计算代价与建模假设的链条：

| 单元 | 核心问题 | 关键对象/算法 | 主要来源 | 与相邻单元的分工 |
| --- | --- | --- | --- | --- |
| [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar) | 有限规则如何定义无限语言？不同产生式限制对应什么计算模型？ | 字母表、产生式、推导树、乔姆斯基层级、泵引理、左递归、CNF/GNF | [Chomsky 1956](source:chomsky-1956)、[Kozen 1997](source:kozen-1997-automata) | 只讲文法、层级、歧义与等价；自动机与转导器留给第 2 单元，CKY/PCFG 留给第 3 单元 |
| [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata) | 只有有限记忆时能识别/改写什么？为什么形态与纠错特别适合 FST？ | DFA/NFA、子集构造、最小化、正则泵引理、加权 FST、Viterbi、编辑距离 | [Kozen 1997](source:kozen-1997-automata)、[Mohri 1997](source:mohri-1997-fst)、[SLP3](source:slp3) | 不重复 CFG 解析；解释有限状态的上界与何时必须升级到下推栈/CFG |
| [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg) | 递归嵌套如何用 $O(n^3)$ 识别与解析？概率如何对树求和、取最优并用 EM 学习？ | CNF、CKY、Earley、PCFG、inside/outside、Viterbi、EM、树库状态拆分 | [Manning & Schütze 1999](source:manning-schutze-1999)、[Klein & Manning 2003](source:klein-manning-2003)、[SLP3](source:slp3) | CKY/PCFG 的唯一主责在此；任务指标与共指在 [任务主题](unit:fnd.nlp.tasks.parsing-coref)，树库标注规范在语言学单元 |
| [依存句法、转移式与图式解析](unit:fnd.nlp.formal.dependency) | 词间主从关系如何表示与全局优化？投影性、转移/图式与 UAS/LAS 如何权衡？ | 依存树、投影性、arc-standard/arc-eager、Eisner、Chu–Liu/Edmonds、UD 边界、UAS/LAS | [Kübler et al. 2009](source:kubler-2009-dependency)、[SLP3](source:slp3)、[UD 2024](source:ud) | 不复述成分解析/CKY；UD 语料与标注一致性归语言学单元，只保留结构接口与评测口径 |
| [组合范畴文法、λ-演算与形式语义](unit:fnd.nlp.formal.semantics) | 句法结构如何组合成可计算的意义？量词、事件与组合泛化如何形式化？ | 简单类型 λ-演算、β-归约、模型论语义、CCG、类型提升、量词辖域、事件/进行体、语义解析 | [Montague 1970](source:montague-1970)、[Heim & Kratzer 1998](source:heim-kratzer-1998)、[Steedman 2000](source:steedman-2000)、[Ma & Miyao 2026](source:imperfective-paradox-2026) | 句法算法在 cfg/dependency；分布语义与词向量在 words；语义解析的 Seq2Seq 架构在 seq2seq |

**知识树的三个横向联系**值得注意。第一，**表达力—可判定性—复杂度**的权衡贯穿始终：正则语言线性识别但无法计数嵌套；CFG 可多项式解析但有歧义与独立假设问题；CSG/无限制文法表达力更强却走向 PSPACE/不可判定；依赖 CCG 等弱上下文敏感形式化处理交叉序列。第二，**概率与加权**把识别变成推断：FST 上的 Viterbi、PCFG 的 inside/outside、图式解析的全局树打分都依赖半环/动态规划/全局优化，区别在于路径、树还是弧的搜索空间。第三，**句法—语义接口**把结构变成意义：CFG/依存树提供组合骨架，λ-演算/CCG/模型论给出组合规则；没有结构，意义组合会退化为不可解释的黑箱；没有语义约束，结构解析只能给树而不能判断蕴含、辖域与事件时体。

**唯一归属与边界**（避免在多个主题重复正文）：

- 形式文法、乔姆斯基层级、自动机与 FST、CKY/Earley/PCFG/inside-outside、依存结构的转移式/图式解析、λ-演算/蒙塔古语义/CCG/事件语义与语义解析的组合语义部分，全部归本主题。
- 语言类型学、音系/形态层级总览、多语言比较、树库/标注规范与一致性（包括 UD 规范细节与 CoNLL-U 语料字段）归 [语言学、多语言与语料](topic:fnd.nlp.linguistics) 与 [语料库、标注规范与一致性](unit:fnd.nlp.linguistics.corpora-annotation)；本主题的依存单元只保留结构定义、解析算法与 UAS/LAS 口径。
- 分类/序列标注/解析/共指等任务定义、指标与数据集归 [经典 NLP 任务与评估](topic:fnd.nlp.tasks)（尤其 [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref)）；HMM/CRF 的一般序列标注理论与 RNA 等交叉见 [统计语言模型与序列标注](topic:fnd.nlp.lm)。
- Transformer/SSM 的架构与表达力主线交叉 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence) 与 [深度学习理论](topic:fnd.dl.theory)；本主题只桥接“形式语言作为表达力标尺”，不展开电路复杂度或所有自由形式语言基准的实验细节（仅在前沿以已收录来源概述）。
- 现代子词分词（BPE/WordPiece/Unigram 等）归 [分词算法](topic:core.token.algorithms)；本主题的自动机单元只讨论有限状态转导/规则切分与形态分析。分布语义与词向量归 [词表示与分布语义](topic:fnd.nlp.words)；序列生成的编码器—解码器与注意力结构归 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)。

## 学习路线与学完应能

**建议阅读顺序**是 `grammar → automata → cfg → dependency → semantics`。如果读者已有离散数学与算法基础，可以先把 grammar 与 automata 连读，再在 cfg 处停下来完成 CKY 手算表与 PCFG inside/outside 算例，随后读 dependency 的转移/图式算法与 UAS/LAS 计算，最后进入 semantics 的 λ-演算/CCG/事件语义。若时间有限或目标明确：做形态/词典/拼写纠错可优先 grammar + automata；做句法解析/树库可优先 grammar + cfg + dependency；做语义解析/形式语义/评测可优先 grammar + cfg + semantics，并在需要时回到 dependency 了解结构表示。每个单元都提供“先修检查—定义—推导—算法—手算—对比—误区—前沿—自测—来源”的完整闭环。

**先修与关联路线。** 硬先修是 [离散数学、图论与组合](topic:fnd.math.discrete)：集合/关系/逻辑是形式语言与模型论语义的语言，图与树是自动机、解析树与依存树的载体，归纳法是泵引理与动态规划正确性证明的工具。推荐同时具备 [概率论与统计推断](topic:fnd.math.probability) 的基础（PCFG、inside-outside、EM 与 Viterbi 需要条件概率、期望与极大似然）以及 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp) 的算法直觉。主题级关联包括 [语言学、多语言与语料](topic:fnd.nlp.linguistics)、[经典 NLP 任务与评估](topic:fnd.nlp.tasks)、[循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)；跨领域关联包括 [深度学习理论](topic:fnd.dl.theory)、[序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)、[深度学习算法与数据结构](unit:fnd.eng.algorithms.sorting-dp)。本主题出现在 [数学与 AI 基础理论](path:foundations) 岗位路径的“自然语言处理与计算系统”阶段，并与主线 [从统计语言模型到神经网络语义](story:fnd.nlp) 的“问题背景/理论基础/前沿探索”阶段相连。

**学完应能（可观察成果）**：

1. **语言层级与可判定性**：能独立判断一个给定语言属于/不属于正则或上下文无关，写出泵引理证明，把正则/CFG/上下文有关/递归可枚举与 DFA/NFA/PDA/LBA/TM 正确对应，并说明自然语言与形式语言层级的边界。
2. **解析算法与推断**：能对给定句子手算 CKY 表、Earley 项目表或 PCFG inside/outside/Viterbi，推导复杂度与正确性，解释 PCFG 的独立假设、树库状态拆分与 EM/结构监督，并对小规模数值例复核概率归一与期望计数。
3. **依存结构与评估**：能执行 arc-standard/arc-eager 转移序列，判断投影性，用 Eisner/MST 解释投影/非投影全局优化，计算 UAS/LAS 并识别标点、标签、根与 MWT 口径差异，理解 UD 结构接口。
4. **组合语义与语义评测**：能做简单类型 λ-演算的类型检查与 β-归约，构造 CCG 类型提升/组合推导，写出量词辖域两种读法并构造区分模型，用事件语义解释进行体悖论，说明组合泛化与神经语义评测的指标、捷径与边界。

**自检方法**：每单元的“手算示例”都应能不看答案复算一致；“自测与面试追问”应能口述推导要点而非只背结论；对照单元末尾“覆盖检查”确认知识要点不遗漏；最后在仓库根目录运行 `node scripts/theory-report.mjs` 检查结构、字数、公式、表格、代码块、站内链接与来源链接是否通过，并抽查 `source:` 链接与数学符号一致性。

## 技术演进定位与跨领域关联

本主题在 [从统计语言模型到神经网络语义](story:fnd.nlp) 主线中承担“**规则与形式基础**”阶段：早期 NLP 依赖词典、规则与形式语言学，形成了文法/自动机/句法分析/语义表示的理论积累；随后数据驱动与概率方法把句法分析变成统计推断（PCFG、树库、依存解析、判别式/神经打分），但形式语言与组合语义的骨架并未消失，而是成为分析算法复杂度、标注体系与神经模型表达力的参照。下表把演进阶段与五个单元对应起来，避免把“形式方法”误读为只是历史陈迹：

| 演进阶段 | 核心问题 | 本主题对应单元 | 遗留到后续主题/前沿的问题 |
| --- | --- | --- | --- |
| 问题背景：规则与符号语言学 | 如何用有限规则描述语言层级与结构？ | grammar、automata | 自然语言与形式语言层级的边界；词法/句法规则可扩展性；形态分析的有限状态方案 |
| 理论基础：概率与统计 NLP | 如何在歧义与数据稀疏下做最优解析？ | cfg（PCFG/inside-outside/EM）、dependency（全局打分解码） | 独立假设、树库标注不一致、结构监督；从概率文法到神经打分 |
| 前沿探索：长上下文与神经表达力 | 神经网络能识别/泛化哪些形式语言？语义组合如何评测？ | automata/grammar（状态跟踪/形式语言基准）、semantics（事件语义/组合泛化） | 有限精度/步数假设、链式思维与外部记忆、组合泛化与形式语义评测 |
| 开放问题：多语言、可验证性与评测 | 形式约束如何与数据驱动系统结合？ | 全主题（UD 规范、树库、语义解析） | 跨语言标注一致性、语义解析/组合语义的可靠评估、形式约束与神经系统的接口 |

**跨领域关联的具体接口**：

- 与 [深度学习理论](topic:fnd.dl.theory) / [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)：形式语言层级（正则/CFL/状态跟踪）用于刻画有限精度、固定层数/状态维度模型的表达上界；本主题不重复架构与训练理论，只在 grammar/automata 前沿指出结论的假设与未决问题。
- 与 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)：语义解析与解析器的编码—解码/注意力实现属于 Seq2Seq 主题；本主题只讨论组合语义、类型约束、逻辑式/执行评估与语义组合的边界。
- 与 [词表示与分布语义](topic:fnd.nlp.words)：分布语义提供相似度与上下文表示，但不能替代形式语义的真值条件/量词/事件分析；两者在语义评测与组合泛化处互补。
- 与 [经典 NLP 任务与评估](topic:fnd.nlp.tasks)：解析任务、共指与语义角色、BLEU/ROUGE 等评估属于 tasks；本主题提供解析算法、结构定义与 UAS/LAS/真值条件的理论基础。
- 与 [语言学、多语言与语料](topic:fnd.nlp.linguistics)：语言层级/歧义总览、类型学、树库/UD 规范与标注一致性归 linguistics；本主题在 dependency 单元只保留结构接口与算法，在 grammar/automata 单元保留形式定义与 NLP 动机，不复制类型学/语料细节。
- 与 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)：动态规划、图算法、复杂度分析是 CKY/Earley/Eisner/MST/Viterbi 的工具；本主题聚焦“如何把这些算法用于语言结构”，不重新讲通用算法教材内容。

## 研究前沿与开放问题

2024 年后的形式语言、句法与语义研究出现一个显著回流：**神经模型越强，越需要形式语言层级与形式语义来精确提问“它到底学到了什么结构、在什么假设下能泛化到哪里”**。下面只使用 `sources.json` 中已收录且可追溯的来源，并标注证据性质；不把预印本或单组实验写成普遍定论。

- **神经网络的乔姆斯基层级基准（预印本）**：DuSell 等人 2026 年的 *Benchmarking Neural Networks on Formal Language Classes* 针对既有理论分析依赖硬注意力/简化假设、实证研究只测少量手工语言的问题，系统评测未简化神经网络在形式语言类上的学习与长度泛化（[DuSell et al., 2026](source:formal-lang-bench-2026)）。作为预印本，其结论应限定在该基准的语言集合、模型架构、训练分布与解码设定内；它提出的开放问题是：如何设计既覆盖层级又可控的基准，区分真实算法化机制与训练长度内的记忆/捷径，并把架构归纳偏置、链式思维和长度外推纳入统一比较。
- **状态空间模型的状态跟踪与表达力限制（同行评议）**：Merrill、Petty 与 Sabharwal 的 *The Illusion of State in State-Space Models*（ICML 2024）从形式语言/状态跟踪视角论证，在有限精度与固定状态维度/层数的标准假设下，SSM 与 Transformer 一样不能仅凭连续状态获得无界符号状态记忆（[Merrill et al., 2024](source:illusion-state-ssm-2024)）。该结论推动把自动机/形式语言的“可识别类”问题重新带回深度架构分析；其边界（无限精度、无限步数、链式思维、外部记忆）与实证意义的争议仍在继续，具体架构细节见 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence) 与 [深度学习理论](topic:fnd.dl.theory)。
- **LLM 事件组合语义与进行体悖论（同行评议）**：Ma 与 Miyao 的 *The Imperfective Paradox in Large Language Models*（ACL 2026）用 ImperfectiveNLI 诊断模型对事件组合语义（进行体悖论）的理解，报告系统性的目的论偏置：模型误把目标导向的进行体事件推断为已完成（[Ma & Miyao, 2026](source:imperfective-paradox-2026)）。这把事件/体语义的经典语义学问题变成可检验的语义推理诊断；跨语言、模型规模/训练数据、提示与解码方式的影响、以及模型是否真正掌握事件组合还是依赖“目标导向→完成”的启发式，仍是开放问题，详见 [组合范畴文法、λ-演算与形式语义](unit:fnd.nlp.formal.semantics)。

**其他开放问题**（问题陈述，不绑定未核验来源）：① 形式语言层级与“可学习性/样本复杂度”的关系：哪些层级在有限数据与梯度训练下可被高效学习，哪些只能长度外推失败？② 概率文法（PCFG/加权 CFG）如何与现代神经打分、结构监督和跨语言树库结合，在保持精确推断的同时表达词法/上下文信息？③ 依赖/成分/CCG/语义图等结构表示之间如何对齐与转换，避免标注规范差异被误读为模型能力差异？④ 组合泛化与语义评测如何区分真值条件理解、事件/量词推理与表面线索，给出可复现的对抗测试与不确定性报告？⑤ 形式语义中的预设、指代、动态语境与语用推理如何进入可计算模型，而不被简化为二分类标签？这些问题的共同点是：**形式方法提供假设与可判定性边界，神经/统计方法提供规模与鲁棒性，二者需要在明确的评测协议下互补**。

## 阅读顺序、检查方式与边界

**推荐顺序与检查清单**：

1. 先读 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar)，完成层级表、泵引理证明与左递归/CNF 手算，确认能区分弱等价与强等价、能解释自然语言与形式语言层级的边界。
2. 读 [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata)，手算子集构造/最小化与小 WFST 的 Viterbi，并用编辑距离表检查拼写纠错例子，明确有限状态的上界。
3. 读 [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg)，手算 CKY 表与 PCFG inside/outside/期望计数，复算归一化，说明 PCFG 独立假设与 Klein & Manning 状态拆分的意义。
4. 读 [依存句法、转移式与图式解析](unit:fnd.nlp.formal.dependency)，手算 arc-standard/arc-eager 轨迹与 UAS/LAS，判断投影性，对比 Eisner/MST 与转移式的复杂度/最优性；明确 UD 语料规范细节归语言学单元。
5. 读 [组合范畴文法、λ-演算与形式语义](unit:fnd.nlp.formal.semantics)，完成类型检查/β-归约、CCG 推导、模型求值与辖域模型区分，说明进行体悖论与 LLM 语义评测边界。
6. 每单元结束后独立完成“自测与面试追问”，再运行 `node scripts/theory-report.mjs` 查看本主题的结构、字数、公式、表格、代码块、站内/来源链接与覆盖检查是否全部通过；最后检查跨主题链接没有越界复制（CKY 不在任务单元重复、UD 规范不在依存单元复制、子词分词不在自动机单元展开）。

**本主题重复归属的明确声明**：形式文法/乔姆斯基层级、有限自动机/转导器、CFG/CKY/Earley/PCFG/inside-outside、依存结构/转移式/图式解析、λ-演算/蒙塔古语义/CCG/事件语义与语义解析的组合语义部分全部在本主题正文中唯一展开；其他主题只做任务、语料、架构或评估层面的交叉引用。若读者需要在理论基础上继续深入，建议依次衔接 [深度学习理论](topic:fnd.dl.theory)（表达力/泛化）、[经典 NLP 任务与评估](topic:fnd.nlp.tasks)（任务与指标）与 [语言学、多语言与语料](topic:fnd.nlp.linguistics)（类型学、规范与标注一致性）。

## 参考资料与覆盖检查

- Noam Chomsky, *Three Models for the Description of Language*（1956）：形式文法与乔姆斯基层级的奠基（[chomsky-1956](source:chomsky-1956)）。
- Dexter C. Kozen, *Automata and Computability*（1997）：自动机、可计算性与形式语言的标准教材（[kozen-1997-automata](source:kozen-1997-automata)）。
- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：形态、句法解析、依存与语义的 NLP 教材背景（[slp3](source:slp3)）。
- Dan Klein & Christopher D. Manning, *Accurate Unlexicalized Parsing*（ACL 2003）：PCFG 状态拆分与统计句法分析经验（[klein-manning-2003](source:klein-manning-2003)）。
- Sandra Kübler, Ryan McDonald & Joakim Nivre, *Dependency Parsing*（2009）：依存结构、转移式/图式解析与评估教材（[kubler-2009-dependency](source:kubler-2009-dependency)）。
- Richard Montague, *Universal Grammar*（1970）、Irene Heim & Angelika Kratzer, *Semantics in Generative Grammar*（1998）、Mark Steedman, *The Syntactic Process*（2000）：形式语义、模型论与 CCG 的经典来源（[montague-1970](source:montague-1970)、[heim-kratzer-1998](source:heim-kratzer-1998)、[steedman-2000](source:steedman-2000)）。
- 前沿与规范来源：Merrill et al.（ICML 2024，[illusion-state-ssm-2024](source:illusion-state-ssm-2024)）、DuSell et al.（2026 预印本，[formal-lang-bench-2026](source:formal-lang-bench-2026)）、Ma & Miyao（ACL 2026，[imperfective-paradox-2026](source:imperfective-paradox-2026)）、Universal Dependencies（2024，[ud](source:ud)）。

**覆盖检查。** 本主题页覆盖：① 模块问题与学习目标——见“概览”和“学习路线与学完应能”；② 模块知识树与各单元分工、为什么需要这些单元、先后依赖——见知识树图、单元地图表与横向联系段；③ 在技术演进主线中的位置——见“技术演进定位与跨领域关联”表与 [story 主线](story:fnd.nlp)；④ 先修与跨领域关联——见学习路线与跨领域接口；⑤ 学习路线与可观察成果——见四条“学完应能”与自检方法；⑥ 研究前沿与开放问题——见 2026 预印本、ICML 2024 同行评议与 ACL 2026 同行评议三项来源及开放问题段；⑦ 单元阅读顺序与检查方式——见“阅读顺序、检查方式与边界”清单；⑧ 唯一归属与边界——见单元地图表、边界声明与各单元覆盖检查。五个知识单元均已完成且通过 `node scripts/theory-report.mjs` 结构检查（截至 2026-12-23 的本地核验；构建与人工审读仍需在发布流程中复核）。
