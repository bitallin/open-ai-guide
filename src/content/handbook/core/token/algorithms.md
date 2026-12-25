---
uid: core.token.algorithms
kind: topic
title: 分词算法
description: 从 BPE 的频次合并、WordPiece 的似然增益、Unigram 的概率剪枝，到 SentencePiece 统一实现与字节级/无分词器方案，理解文本如何被切成可学习、可逆的离散单元。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

语言模型只能处理离散符号，但训练文本是连续字符串。分词算法要回答一个被长期低估的问题：**把字符串切成哪些单元，才能在词表规模、序列长度、语义完整性、跨语言公平性与可逆性之间取得可接受的平衡？** 切得太细，序列变长、长程依赖变贵；切得太粗，词表膨胀、低频词退化为 UNK、形态变化无法共享；固定词表还会把资源较多的语言切得更短，把长尾脚本切得更碎。

本模块沿着“频次驱动的合并 → 似然驱动的合并 → 概率模型与剪枝 → 统一工程实现 → 字节级/无分词器边界”组织五个单元。学完你应能：手算一次 BPE 合并与 Unigram Viterbi；解释 BPE、WordPiece、Unigram 的目标差异；说明 SentencePiece 为什么能在原始文本上训练并保证可逆；区分“算法更优”与“训练语料、预分词、词表大小导致的结果差异”；并理解字节回退与无分词器架构各自解决什么、没有解决什么。

本模块的唯一归属是**分词算法及其训练/解码过程**。词表大小、压缩率、多语言分配与特殊 token 设计属于 [词表设计](topic:core.token.vocab)；内在/下游评测与鲁棒性属于 [分词评估](topic:core.token.eval)；嵌入、输出头与表示几何属于 [Token 嵌入与表示](topic:core.token.embedding)；把像素/字节动态打块的无分词器模型同时在 [高效序列建模与长上下文架构](topic:core.arch.efficient) 中讨论，但本模块只讲经典离散分词算法。边界明确后，算法页聚焦伪代码、目标函数和手算，不重复词表统计或下游评测。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要内容与边界 |
| --- | --- | --- | --- |
| 1 | [BPE 与合并式分词](unit:core.token.algorithms.bpe) | 如何从字符/字节自底向上构造子词？ | 频次统计、合并列表、训练与编码伪代码、byte-level BPE 的 256 字节底座、合并顺序与不可逆边界 |
| 2 | [WordPiece 与 BERT 分词](unit:core.token.algorithms.wordpiece) | 如果不用频次而用似然增益，合并行为如何变化？ | WordPiece 评分、`##` 词内续接、贪心最长匹配、特殊 token、BERT 词表与 `[UNK]` 的条件 |
| 3 | [Unigram 语言模型分词与子词正则](unit:core.token.algorithms.unigram) | 能否显式建模多种合法切分的概率？ | EM 估计、从大候选集剪枝、Viterbi 解码、子词正则与采样、BPE 与 Unigram 的对比 |
| 4 | [SentencePiece：语言无关的子词训练](unit:core.token.algorithms.sentencepiece) | 如何在原始文本上训练而不依赖语言预分词？ | 空白转义 `▁`、byte fallback、BPE/Unigram 统一接口、可逆性与实现取舍 |
| 5 | [字节级、字符级与无分词器边界](unit:core.token.algorithms.boundary) | 词表之外还有哪些表示路径？ | 字符/字节模型、byte fallback 与 OOV、UTF-8 字节长度差异、动态分块/无分词器思路、计算与序列长度代价 |

五个单元形成清晰的递进：单元 1 给出最常用的子词构造基线；单元 2 改变合并评分并把控制符号纳入词表；单元 3 用概率模型替代确定合并，因此自然产生多种切分与正则化；单元 4 处理工程实现中的语言预处理与可逆性问题；单元 5 跳出“固定子词词表”假设，检验边界与代价。前四单元共享“从数据学词表”的框架，第五单元则明确该框架不是唯一选择。

<figure class="theory-figure">
<svg viewBox="0 0 760 180" role="img" aria-labelledby="tok-alg-title tok-alg-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tok-alg-title">分词算法的五个单元</title>
<desc id="tok-alg-desc">从左到右依次为 BPE 频次合并、WordPiece 似然增益、Unigram 概率剪枝、SentencePiece 统一实现、字节与无分词器边界，表示从确定性合并到概率模型再到跳出固定词表的范围扩展。</desc>
<defs><marker id="tok-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="45" width="132" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="20" y="72">1 BPE 合并</text><text x="20" y="92" font-size="10" fill="#586779">频次 · 字节底座</text>
<rect x="160" y="45" width="132" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="172" y="72">2 WordPiece</text><text x="172" y="92" font-size="10" fill="#586779">似然增益 · ##</text>
<rect x="312" y="45" width="136" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="324" y="72">3 Unigram</text><text x="324" y="92" font-size="10" fill="#586779">EM · 剪枝 · Viterbi</text>
<rect x="468" y="45" width="136" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="480" y="72">4 SentencePiece</text><text x="480" y="92" font-size="10" fill="#586779">▁ · byte fallback</text>
<rect x="624" y="45" width="128" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="636" y="72">5 边界</text><text x="636" y="92" font-size="10" fill="#586779">字节 · 无分词器</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#tok-arrow)"><path d="M140 77 H158"/><path d="M292 77 H310"/><path d="M448 77 H466"/><path d="M604 77 H622"/></g>
<text x="10" y="145" font-family="sans-serif" font-size="11" fill="#586779">确定性贪心合并 → 概率切分与采样 → 工程统一与可逆性 → 跳出固定词表：每一步都在改变“什么是 token、由谁决定”。</text>
</svg>
<figcaption>

图 1：五个单元不是五种并列软件，而是分词问题从频次启发式到概率模型、再到表示边界的扩展路径；阅读时应始终比较目标函数、可逆性与计算代价。

</figcaption>
</figure>

## 在技术演进主线中的位置

在神经语言模型之前，文本常按空白、标点与词形规则切分，词表外词直接映射到 UNK。2015–2016 年前后，BPE 被引入神经机器翻译，把词表压到几万同时消除大部分 UNK；WordPiece 与 BERT 把子词词表与特殊符号一起固化到预训练流程；Unigram 与子词正则则把分词从“唯一最优序列”变成“切分分布”，为鲁棒性提供训练信号。SentencePiece 把空白处理和训练算法解耦，使中文、日文、泰文等不以空格分词的语言也能用同一套可逆流程训练。

GPT-2 的 byte-level BPE 把初始符号改为 256 个字节，使任意 UTF-8 字符串都能编码；这并不意味着所有文本都被同样经济地表示——不同脚本的字节长度和合并频率差异会转化为 token 数量的差异。更近的路线包括 byte fallback、字符级模型与无分词器/动态分块架构（如 Byte Latent Transformer 一类工作）：它们试图绕过固定词表带来的形态与多语言偏差，但把负担转移到更长序列、动态边界学习或更强的序列模型上。完整脉络见 [Tokenization 与表示演进主线](story:core.token)。

## 先修、关联与岗位路线

先修是 [词与子词基础](topic:fnd.nlp.words) 与 [语言模型基础](topic:fnd.nlp.lm)，需要知道语言模型对离散序列的条件概率分解；若对 EM/Viterbi 不熟，可回看概率图与动态规划相关基础。概率对数似然是 BPE/WordPiece 评分直觉与 Unigram 似然的共同语言。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [词表设计](topic:core.token.vocab) | 直接下游 | 词表大小、压缩率、多语言分配与特殊 token；本模块只给算法机制 |
| [Token 嵌入与表示](topic:core.token.embedding) | 直接下游 | 词表如何变成嵌入矩阵、输出头与几何结构 |
| [分词评估](topic:core.token.eval) | 评测 | 内在指标、下游任务、协议公平性与鲁棒性 |
| [预训练目标](topic:core.pretrain.objective) | 跨方向 | token 序列与文档边界如何进入语言模型目标；FIM 等改变切分依赖 |
| [模型家族](topic:core.arch.families) | 关联 | 词表与分词器随家族演进，跨模型比较要说明分词差异 |

岗位路径上，本主题是预训练工程师、推理优化工程师、多模态与数据工程师、评估研究员的基础知识；具体掌握阶段由站内岗位路径自动关联。研究岗需要能读懂分词论文中的训练语料、词表大小与评测差异并做控制变量；工程岗需能在空串、控制 token、字节回退与不可逆合并处写出正确边界测试。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5 顺序阅读，先手算一个只有 5–6 个符号的小语料 BPE 合并过程，再比较 WordPiece 评分与原目标，接着用 4 个候选词手算 Unigram Viterbi 与一次剪枝，最后阅读 SentencePiece 的空格转义与 byte fallback。每个单元都回答三个问题：优化目标是什么？编码/解码是否可逆？代价落在词表还是序列长度？

**路线 B（已有使用经验）。** 从 SentencePiece 的 `▁` 与 byte fallback 边界切入，回看 BPE/Unigram 的合并与剪枝细节；对照 [词表设计](topic:core.token.vocab) 的压缩率公式解释为什么“更少 token”可能以语义碎片为代价，再进入 [分词评估](topic:core.token.eval) 理解为什么不能只用 token 数判断分词器好坏。

**路线 C（研究入门）。** 在完成 A 后重点比较目标函数（频次 vs 似然增益 vs 生成概率）、切分确定性、采样正则与字节/字符回退；阅读论文时区分“算法差异”与“语料、预处理、词表大小差异”，并追踪无分词器方法的序列长度、计算预算与可逆性代价。

可观察学习成果：① 能写出 BPE 训练与编码伪代码，说明为什么合并顺序影响编码结果；② 能比较 BPE 与 WordPiece 的评分和 `##` 续接行为，指出两者并非本质完全不同的算法；③ 能推导 Unigram 的序列概率、Viterbi 递推与子词正则的采样方式；④ 能解释 SentencePiece 的空格转义、byte fallback 与可逆条件；⑤ 能指出“byte-level 就没有 OOV 所以没有多语言偏差”“Unigram 一定比 BPE 好”“token 越少模型越好”等说法的反例与条件。

## 研究前沿与开放问题

2018–2020 年的主干进展已经标准化为 BPE/WordPiece/Unigram 与 SentencePiece/tiktoken 实现；近年的前沿不再只问“哪种算法压缩率更高”，而是问分词如何与规模、形态、多语言、安全和推理成本耦合。

- **多语言与脚本公平性。** 同样内容在不同语言中的 token 数差异会放大为训练算力、上下文占用和推理费用；词表分配、采样语料比例与合并次数如何共同决定公平性，需要跨语料复现而不只是报告平均压缩率。参见 [词表设计](topic:core.token.vocab) 中关于多语言与压缩率的单元。
- **字节级与无分词器建模。** byte-level BPE 消除 UNK 但仍依赖学到的合并；字符/字节模型和动态分块方法（如 2024 年预印本 Byte Latent Transformer 的路线）试图让边界随数据自适应，减少固定词表偏差，但序列更长、关键/边界学习与训练成本仍未完全解决。相关机制在 [高效序列建模](topic:core.arch.efficient) 与单元 5 中交叉讨论。
- **分词与安全/鲁棒性。** 拼写变体、Unicode 规范化、不可见字符和对抗性切分可以改变模型看到或生成的 token 序列；分词层的规范化顺序与字节回退策略会直接影响提示注入、越狱与过滤器的有效性，评估必须把“字符串层攻击”与“token 层行为”分开。
- **分词器与模型协同设计。** 词表大小、嵌入维度、输出 softmax 成本与上下文长度共同决定总预算；是否应针对领域、代码、数学或特定硬件选择不同词表，以及如何在已有模型上安全替换分词器，仍是经验性开放问题。

开放问题包括：① 是否存在不依赖人工词表、又能保持可接受序列长度的端到端表示？② 如何在多语言压缩公平、语义单元稳定与词汇量开销之间给出可验证的权衡？③ 分词边界的选择如何影响模型的可解释性、可控生成与安全性，而不仅仅是平均 token 数？④ 在大规模部署中，如何一致地处理规范化、特殊 token、字节回退与流式解码的边界条件？这些问题与本模块单元 4、5 和 [分词评估](topic:core.token.eval) 的鲁棒性单元直接相连。

## 单元阅读顺序与检查方式

1. [BPE 与合并式分词](unit:core.token.algorithms.bpe)（order 1）——手算合并表并说明 byte-level 的 256 字节底座为什么能编码任意文本。
2. [WordPiece 与 BERT 分词](unit:core.token.algorithms.wordpiece)（order 2）——写出似然增益评分，解释 `##`、`[UNK]` 与最长匹配。
3. [Unigram 语言模型分词与子词正则](unit:core.token.algorithms.unigram)（order 3）——手算 Viterbi 或剪枝，说明采样正则训练了什么。
4. [SentencePiece：语言无关的子词训练](unit:core.token.algorithms.sentencepiece)（order 4）——追踪空格转义与 byte fallback 的可逆链路。
5. [字节级、字符级与无分词器边界](unit:core.token.algorithms.boundary)（order 5）——比较词表外问题是否真的消失，以及序列长度和模型档位的新成本。

检查方式：完成每个单元的自测题与手算例；任选一句含空格、标点、生僻字与表情的文本，分别说明 BPE/WordPiece/Unigram 的切分差异；对“替换分词器就能提升多语言能力”的说法给出至少一个反例和验证方案；最后对照 [分词评估](topic:core.token.eval) 的协议核对——如果只看平均 token 数，会漏掉哪些脚本、任务和成本。
