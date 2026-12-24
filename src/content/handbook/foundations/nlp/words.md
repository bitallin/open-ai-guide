---
uid: fnd.nlp.words
kind: topic
title: 词表示与分布语义
description: 从分布假设、共现矩阵与 PMI 出发，系统梳理 word2vec、负采样、GloVe、上下文表示与子词词向量，并厘清近似、统一视角、边界与评估争议。
order: 2
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

自然语言处理面对的第一个表示难题是**离散符号**。词表动辄十万到百万级，one-hot 表示彼此正交：任意两个词的内积都是零，既无法表达“猫”和“狗”的相似，也无法把上下文中学到的规律迁移到未见词。与此同时，语言数据高度长尾：Zipf 分布意味着绝大多数词只出现少数几次，仅靠有监督标注无法为每个词学习可靠表示。

解决这一矛盾的核心思想是**分布语义假设**：一个词的意义可以由它出现的上下文近似刻画；如果两个词共享相似的上下文分布，它们就倾向于具有相似语义。本模块沿着这条假设回答五个递进的问题：

1. 如何把“上下文像不像”形式化为可计算的共现矩阵、点互信息（PMI）与低秩分解？
2. 如何把词向量学习从计数统计改写成局部上下文预测，并用层次 softmax 降低全词表归一化的代价？
3. 负采样如何以判别式目标替代 softmax，它与高频词下采样、噪声分布和 shifted PMI 之间究竟是什么关系？
4. GloVe 如何利用全局共现比值构造加权最小二乘目标？静态词向量为何难以处理多义词，上下文表示又在哪个边界上出现？
5. 字符 n-gram、fastText 与形态组合表示如何缓解未登录词和形态丰富语言的问题？它们与分词算法如何分工？

学完本模块，你应能：

- 独立计算小语料上的共现统计、PMI/PPMI 与截断 SVD，并解释计数式方法与 SGNS 的统一视角及其条件；
- 推导 CBOW、Skip-gram、层次 softmax、负采样的目标与梯度，准确说明复杂度来源；
- 推导 GloVe 的共现比值动机与加权最小二乘损失，区分静态向量和上下文表示的适用范围；
- 解释 fastText 的字符 n-gram 求和、哈希桶与子词目标，说明 OOV、形态与子词组合性的评估边界；
- 识别“层次 softmax 是全 softmax 的无偏近似”“负采样是严格 NCE”“SGNS 精确分解 PMI”“静态向量可以完全表示词义”等常见误述。

先修重点是 [线性代数与矩阵分析](topic:fnd.math.linear)，尤其是 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中的矩阵分解与截断；概率、信息论与 softmax 的直觉会在线性分类与优化主题中反复使用。阅读本模块不需要先修预训练模型，但理解第 4 单元的上下文表示过渡时，应准备进入 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)。

## 知识树与单元分工

本模块的五个单元围绕“统计对象—训练目标—子词扩展”分工，既相互引用，又避免重复推导。下面的结构图给出从原始语料到词表的四条主要路径：计数统计路径、局部预测路径、全局共现比值路径与字符子词路径；它们最终都要接受相似度、类比与下游任务的评估。

<figure class="theory-figure">
<svg viewBox="0 0 760 300" role="img" aria-labelledby="words-tree-title words-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="words-tree-title">词表示方法的五单元知识结构</title>
<desc id="words-tree-desc">语料分三路：计数窗口构造词上下文矩阵并经 PMI、PPMI 与 SVD 得到向量；局部窗口训练 CBOW 或 Skip-gram，可用层次 softmax 或负采样；全局共现比值训练 GloVe；字符 n-gram 经 fastText 哈希桶得到子词向量。四条路径都连接相似度、类比与下游评估，并进一步过渡到上下文表示。</desc>
<defs>
<marker id="w-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="20" y="118" width="92" height="44" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="66" y="145" text-anchor="middle">原始语料</text>
<rect x="155" y="18" width="140" height="50" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="225" y="39" text-anchor="middle">1 共现窗口与计数</text>
<text x="225" y="57" text-anchor="middle">PMI / PPMI / SVD</text>
<rect x="155" y="92" width="140" height="50" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="225" y="113" text-anchor="middle">2 局部预测</text>
<text x="225" y="131" text-anchor="middle">CBOW / Skip-gram / HS</text>
<rect x="155" y="166" width="140" height="50" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="225" y="187" text-anchor="middle">3 负采样与下采样</text>
<text x="225" y="205" text-anchor="middle">SGNS / P(w)^0.75</text>
<rect x="155" y="240" width="140" height="46" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="225" y="260" text-anchor="middle">4 全局共现比值</text>
<text x="225" y="278" text-anchor="middle">GloVe 加权最小二乘</text>
<rect x="365" y="18" width="138" height="50" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="434" y="39" text-anchor="middle">词向量空间</text>
<text x="434" y="57" text-anchor="middle">静态类型级表示</text>
<rect x="365" y="92" width="138" height="50" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="434" y="113" text-anchor="middle">子词表示</text>
<text x="434" y="131" text-anchor="middle">字符 n-gram / 桶</text>
<rect x="365" y="166" width="138" height="50" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="434" y="187" text-anchor="middle">相似度与类比</text>
<text x="434" y="205" text-anchor="middle">OOV 与形态评估</text>
<rect x="365" y="240" width="138" height="50" rx="8" fill="#fdf3e8" stroke="#b7791f"/>
<text x="434" y="261" text-anchor="middle">上下文表示过渡</text>
<text x="434" y="279" text-anchor="middle">ELMo / BERT</text>
<rect x="585" y="118" width="150" height="58" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="660" y="141" text-anchor="middle">5 子词与形态</text>
<text x="660" y="159" text-anchor="middle">fastText / 形态组合</text>
<line x1="112" y1="132" x2="150" y2="45" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="112" y1="140" x2="150" y2="117" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="112" y1="150" x2="150" y2="190" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="112" y1="158" x2="150" y2="262" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="295" y1="43" x2="360" y2="43" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="295" y1="117" x2="360" y2="117" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="295" y1="191" x2="360" y2="191" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="295" y1="263" x2="360" y2="263" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="434" y1="68" x2="434" y2="87" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="503" y1="117" x2="580" y2="140" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="503" y1="191" x2="580" y2="155" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
<line x1="434" y1="216" x2="434" y2="235" stroke="#586779" stroke-width="1.8" marker-end="url(#w-arrow)"/>
</g>
</svg>
<figcaption>

图 1：本模块的知识结构。计数式统计、局部预测、全局比值与字符子词四条路径都产出（或补充）词表示；单元 5 处理 OOV 与形态，单元 4 右半部分负责从静态向量向上下文表示的边界过渡。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 关键推导或机制 | 主要边界 |
| --- | --- | --- | --- | --- |
| 1 | [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) | 如何用上下文统计度量相似性？ | 窗口共现、距离加权、PMI/PPMI、截断 SVD、与 SGNS 的 shifted PMI 统一 | term–document 的 LSA 归 [主题模型](unit:fnd.nlp.textclass.topic-models) |
| 2 | [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) | 如何通过上下文预测学习向量？ | CBOW/Skip-gram 目标、softmax 梯度、Huffman 树路径分解与 $O(\log V)$ 复杂度 | 负采样细节归单元 3；概率模型与 PCA 归先修主题 |
| 3 | [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling) | 如何避免全词表 softmax 的 $O(V)$ 代价？ | NEG 判别式目标、NCE 对比、噪声分布、高频词下采样、SGNS 与 shifted PMI | OOV 与形态问题归单元 5；采样分布推导不重复单元 1 的 PMI 基础 |
| 4 | [GloVe、全局共现与上下文表示的过渡](unit:fnd.nlp.words.glove-contextual) | 如何结合全局计数与预测训练？静态向量为何不够？ | 共现比值、对数双线性模型、加权最小二乘、ELMo/BERT 过渡 | ELMo/BERT 预训练目标细节归 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective) |
| 5 | [子词、fastText 与形态感知词表示](unit:fnd.nlp.words.subword) | 如何表示未见词与形态结构？ | 字符 n-gram 求和、哈希桶、子词 SGNS、形态组合与子词组合性 | BPE/WordPiece/Unigram/SentencePiece 等分词算法归 [token 算法](topic:core.token.algorithms) |

为什么按这个顺序：单元 1 先建立“统计对象与评估语言”，单元 2 引入局部预测与层次 softmax，单元 3 在同一训练框架内替换归一化方式并澄清负采样与 PMI 的关系，单元 4 把视角拉回全局统计并自然引出静态表示的局限，单元 5 则扩展词表边界。相邻单元会互相链接，但不会重复推导对方的主题公式。

## 在技术演进主线中的位置

本模块位于 [从统计语言模型到神经网络语义](story:fnd.nlp) 的转折点，也与 [从词表到子词与表示](story:core.token) 相连。可以把演进概括为三个阶段。

**第一阶段：计数式分布语义。** 语言学家提出分布假设后，研究者用固定窗口统计词与上下文共现，构造词—上下文矩阵或词—文档矩阵，再用 PMI、PPMI 与 SVD 降维。这条路线可解释、无需梯度训练，但受数据稀疏、窗口和频率偏差影响。Baroni 等（2014）在多个任务上系统比较上下文计数与上下文预测，报告预测式向量在许多语义任务上占优（[Baroni et al. 2014](source:baroni-2014)）；Levy 与 Goldberg（2015）随后指出，超参数与设计选择解释了相当大的差距，经过恰当处理的 PPMI+SVD 可以和 SGNS 竞争（[Levy & Goldberg 2015](source:levy-goldberg-2015)）。

**第二阶段：预测式与全局目标。** Word2vec 用局部窗口的 CBOW/Skip-gram 预测任务大规模学习词向量（[Mikolov et al. 2013](source:mikolov-2013-word2vec)），负采样与高频词下采样使训练在十亿词级语料上可行（[Mikolov et al. 2013](source:mikolov-2013-neg)）；GloVe 则用全局共现比值的加权最小二乘目标，显式利用计数矩阵（[Pennington et al. 2014](source:glove-2014)）。两条路线看似对立，实际上都可视为对（变换后的）共现统计做低秩分解。

**第三阶段：上下文与子词。** 静态向量为每个词型分配一个向量，面对多义与词性歧义时存在结构性局限。ELMo（[Peters et al. 2018](source:peters-2018-elmo)）与 BERT（[Devlin et al. 2019](source:bert-2018)，arXiv 2018）按句子动态生成 token 表示，成为后续主流；fastText（[Bojanowski et al. 2017](source:fasttext-2016)）用字符 n-gram 与哈希桶缓解 OOV；现代分词器与 LLM 又让“子词组合性”成为新的研究问题（[Peng et al. 2025](source:subword-compositionality-2025)）。需要强调：上下文表示并没有让分布语义失效，静态向量仍是嵌入层输入、检索与高效表示的基线，二者是层次与场景的分工，而非简单的完全替代。

## 先修与跨领域关联

硬先修是 [线性代数与矩阵分析](topic:fnd.math.linear)：需要理解矩阵、内积、余弦、秩与 SVD，尤其是 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中的 Eckart–Young 定理和 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 中的低秩近似思想。概率与信息论（[概率论与随机变量](topic:fnd.math.probability)、[信息论与熵](topic:fnd.math.information)）帮助理解条件概率、互信息、交叉熵与困惑度的区别；softmax 与逻辑回归的梯度可在 [线性模型与逻辑回归](unit:fnd.ml.classical.linear-logistic) 中复习。

| 关联主题或单元 | 关系 | 本模块使用或交接的内容 |
| --- | --- | --- |
| [线性代数与矩阵分析](topic:fnd.math.linear) | 硬先修 | 词—上下文矩阵的 SVD、低秩近似、余弦相似度 |
| [序列到序列与注意力](topic:fnd.nlp.seq2seq) | 后续关联 | 词向量进入编码器—解码器；注意力与 Transformer 的表示 |
| [token 嵌入](topic:core.token.embedding) | 跨域关联 | 嵌入查表、嵌入维度、输出头与权重共享；本模块讲词向量如何被学习出来 |
| [token 表示](topic:core.token.repr) | 跨域关联 | 上下文表示、探测、线性表示与叠加；本模块只讲静态到上下文的过渡 |
| [预训练目标](topic:core.pretrain.objective) | 边界交接 | MLM 与自回归目标的细节由预训练主题承担，本模块不重复推导 |
| [文本分类与主题模型](unit:fnd.nlp.textclass.topic-models) | 边界交接 | term–document 的 LSA、pLSA、LDA 属于该主题；本模块只处理 word–context 矩阵 |
| [分词算法](topic:core.token.algorithms) | 边界交接 | BPE、WordPiece、Unigram、SentencePiece 与子词正则的算法推导属于该主题 |
| [机器学习中的表示](topic:fnd.ml.representation) | 软关联 | 分布式表示、流形、对比学习与表示塌缩的一般理论 |
| [语言类型学与多语言](unit:fnd.nlp.linguistics.typology-multilingual) | 软关联 | 形态丰富语言、低资源语言与子词/词表公平性 |
| [数学与 AI 基础理论路径](path:foundations) | 岗位路径 | 本主题是预训练、数据、后训练与检索等岗位的先修或核心阶段 |

**唯一归属说明。** 本模块只负责词表示与分布语义：word–context 共现、PMI/PPMI 与 SVD、CBOW/Skip-gram/层次 softmax、负采样与高频词下采样、GloVe 与静态到上下文的过渡、字符 n-gram/fastText/形态感知表示。以下内容不在本模块展开：term–document LSA 与主题模型（见 [文本分类与主题模型](unit:fnd.nlp.textclass.topic-models)）；BPE/WordPiece/Unigram/SentencePiece 等分词算法（见 [分词算法](topic:core.token.algorithms)）；ELMo/BERT 的完整预训练目标与架构（见 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)）；表示学习的一般理论（见 [机器学习中的表示](topic:fnd.ml.representation)）。

## 学习路线与学习成果

**路线 A：首次系统学习。** 按单元 1→5 顺序阅读。每个单元先读“问题动机”和“严格定义”，独立复算一个手算例子，再完成自测题；遇到 SVD、特征向量或 softmax 梯度不熟时回到 [线性代数](topic:fnd.math.linear) 与 [信息论](topic:fnd.math.information) 查补。重点检查：能不能从共现矩阵推导 PMI，能不能写出层次 softmax 的路径概率并解释为什么不是近似，能不能说明 NEG 与 softmax 的差别。

**路线 B：已有机器学习基础、面向大模型。** 可以先从单元 2 的预测目标和单元 3 的负采样入手，再回到单元 1 的 shifted PMI 统一视角与单元 4 的 GloVe；最后补单元 5 的子词表示，并进入 [token 嵌入](topic:core.token.embedding)、[token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)。重点检查：面对一个“词向量与语言模型输出头是什么关系”的问题，能否区分输入嵌入、输出词向量与上下文表示。

**路线 C：研究与评估导向。** 完整掌握单元 1–5 后，重点研究静态/上下文边界、计数与预测的统一、子词组合性与表示评估。建议把每单元的前沿段落与自测题合起来阅读，练习区分成熟结论、经验规律与预印本结果。

可观察的学习成果：

1. **推导能力**：能从分布假设推导 PMI 与 PPMI，写出 PPMI+SVD 的目标；能推导 CBOW/Skip-gram 的 softmax 梯度、层次 softmax 路径概率与梯度、NEG 目标与梯度、GloVe 加权最小二乘目标。
2. **计算能力**：能对一个小语料计算上下文计数、PMI/PPMI、SVD 片段、层次 softmax 路径概率与负采样损失；能复算 fastText 的字符 n-gram 共享与余弦相似度。
3. **诊断能力**：能识别频率偏差、窗口选择、哈希碰撞、维度/负样本数量、子词切分与评估集泄漏对结果的影响；能判断一个说法是定义、定理、经验规律还是过度宣称。
4. **边界判断**：能说明静态向量与上下文表示的适用场景，能把词表示问题与分词算法、主题模型、预训练目标及通用表示学习理论分清主责。

检查方式：每单元完成后运行 `node scripts/theory-report.mjs` 查看结构检查；手算示例用纸笔或小脚本复算；若遇到公式争议，回到绑定的原始论文与教材核对。

## 研究前沿与开放问题

词表示是较成熟的研究方向，但“什么单位、什么上下文、如何评估”仍持续演化。以下只列核验来源中的代表工作，并标注证据性质：

- **子词组合性进入 LLM 时代。** 2025 年 EMNLP 主会论文 [Peng, Chai & Søgaard 2025](source:subword-compositionality-2025)（同行评议）研究大语言模型如何把子词表示组合为词级与语义表示。它把 fastText 时代的“子词组合”问题推进到 Transformer 与上下文表示语境。开放问题包括：不同分词器与语言上的组合能力是否一致、形态丰富语言是否受益、子词组合与词义消歧/上下文表示如何相互作用。相关建议阅读 [子词单元](unit:fnd.nlp.words.subword)。
- **上下文嵌入中的分块与池化。** 2024 年预印本 [Late Chunking](source:late-chunking-2024) 提出先让长上下文嵌入模型编码全文、再对分块做池化，以保留跨块上下文。它不直接研究 PMI，但提醒我们：窗口边界与池化方式仍然是表示设计的核心变量，分布统计和上下文编码之间并没有一条绝对分界线。相关讨论见 [GloVe 与上下文过渡](unit:fnd.nlp.words.glove-contextual) 与 [分布语义](unit:fnd.nlp.words.distributional-pmi)。
- **分词与词表的规模化。** EMNLP 2024 同行评议工作 [Tokenization Is More Than Compression](source:tokenization-compression-2024) 比较不同分词器与压缩率，讨论分词对下游的影响；[Scaling Laws with Vocabulary](source:vocab-scaling-2024) 研究词表大小与模型/数据规模的联合缩放。两者都说明“词表/子词单位”不只是预处理细节。分词算法本身归 [分词算法](topic:core.token.algorithms)，词表设计见 [词表](topic:core.token.vocab)。

开放问题总体包括：静态与上下文表示在检索、低资源与可解释场景中的最优边界；稀有词/长尾的稳定估计；子词组合性与形态泛化的可证伪评估；分词器公平性与多语言覆盖；以及如何避免把相似度分数或类比命中率误读为“理解了语义”。阅读前沿时请区分同行评议的会议论文、预印本与工程博客，不要把单一实验的最优结果当成普遍规律。

## 单元阅读顺序与检查方式

推荐按 order 顺序完成：

1. [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi)（order 1）——检查：能从窗口定义写出共现矩阵，计算 PMI/PPMI 与 2×2 SVD 片段，解释 SGNS 与 shifted PMI 的统一及条件。
2. [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec)（order 2）——检查：能推导 CBOW/Skip-gram 梯度与层次 softmax 路径概率，解释 $O(\log V)$ 的来源与“不是无偏近似”的原因。
3. [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)（order 3）——检查：能区分 NEG、NCE 与全 softmax，推导 SGNS 与 shifted PMI 的关系，复算负采样梯度与下采样概率。
4. [GloVe、全局共现与上下文表示的过渡](unit:fnd.nlp.words.glove-contextual)（order 4）——检查：能计算共现概率比值、解释加权最小二乘与频次截断，说明静态向量的歧义局限与 ELMo/BERT 的边界。
5. [子词、fastText 与形态感知词表示](unit:fnd.nlp.words.subword)（order 5）——检查：能列举字符 n-gram、解释哈希桶碰撞与 OOV 表示，比较形态组合方法，并划清与分词算法的边界。

每完成一个单元，建议用以下标准自查：不看正文能否独立写出核心目标与梯度；能否在本单元的手算例子上复算数值；能否举出至少一个反例或失效场景；能否清楚说出本单元与相邻主题的边界。全部完成后，回到本页的知识结构图，尝试用自己的话解释四条路径如何汇聚到同一个词向量空间，再进入 [token 嵌入](topic:core.token.embedding) 与 [token 表示](topic:core.token.repr)。
