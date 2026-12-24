---
uid: fnd.nlp.textclass
kind: topic
title: 文本特征、主题模型与经典分类
description: 系统梳理词袋、n-gram 与特征选择、TF-IDF 与 BM25、朴素贝叶斯/逻辑回归/SVM 以及 LSA/pLSA/LDA 主题模型，厘清推导、复杂度、偏差边界与 LLM/RAG 时代的定位。
order: 6
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

在神经表示成为主流之前，文本分类与检索几乎完全依赖**手工特征 + 统计模型**：把变长文本切成词项或 $n$-gram，构造高维稀疏的词项-文档矩阵，用 TF-IDF 或 BM25 加权，再用朴素贝叶斯、逻辑回归或支持向量机分类，或用 LSA、pLSA、LDA 从共现矩阵中提取低维主题。今天这条管线并没有消失：它是 RAG 混合检索中的稀疏一路、低资源与低算力场景的强基线、可解释文本分析的工具，也是理解现代子词分词、嵌入与评估陷阱的必要背景。

本模块围绕一个核心问题展开：**如何在“高维、稀疏、带噪、长度不一且只有有限标注”的文本上，构造可计算、可解释且可评估的表示与分类器？** 为回答它，四个单元依次处理四个递进问题：

1. 原始文本如何变成固定维度的特征矩阵？分词、归一化、停用词、词袋、$n$-gram 与特征选择分别引入什么偏置？
2. 如何给词项加权，使稀有、有区分度的词项不被常见词淹没，并让长度不同的文档可比？TF-IDF 与 BM25 的加权、概率解释与复杂度边界是什么？
3. 在这些高维稀疏特征上，生成式朴素贝叶斯、判别式逻辑回归/最大熵与最大间隔 SVM 各自依赖什么假设、如何推导、何时失效？
4. 如何不依赖标签，从词项-文档共现中发现低维潜在主题？LSA、pLSA、LDA 的几何/概率/贝叶斯三代模型如何取舍，评估陷阱在哪里？

学完本模块，你应能独立完成一条经典文本分类/检索管线的选型与诊断：从小语料手算特征、权重、分类概率与主题近似；能准确说出每个方法的假设、目标函数、复杂度与适用边界；能识别数据泄漏、类别不平衡、校准失准、词袋假设失效与预印本结论过度外推等常见问题。

先修要求：[统计语言模型与序列标注](topic:fnd.nlp.lm)（词序列、计数、概率与平滑直觉）与 [线性代数与矩阵分析](topic:fnd.math.linear)（内积、范数、SVD 与低秩近似）；概率、信息论与优化知识会在各单元中按需引用并给出链接。本模块不要求先修深度学习或大模型，但最后一节会把经典方法放回 LLM/RAG 的当代语境。

## 知识树与单元分工

本模块四个单元按“**特征 → 加权 → 分类/主题**”分工，共用同一张词项-文档矩阵，但分别回答不同层面的问题。下图给出模块知识结构及其与检索、词表示和评估主题的接口。

<figure class="theory-figure">
<svg viewBox="0 0 780 300" role="img" aria-labelledby="tc-tree-title tc-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tc-tree-title">文本特征、主题模型与经典分类知识结构</title>
<desc id="tc-tree-desc">原始语料经单元 1 构造稀疏词项-文档矩阵与 n-gram 特征；矩阵分别流向单元 2 的 TF-IDF 与 BM25 加权（再连接检索与 RAG 系统）、单元 3 的朴素贝叶斯/逻辑回归/SVM 分类，以及单元 4 的 LSA/pLSA/LDA 主题模型；所有路径都需要独立的评估与边界判断，并与现代编码器和 LLM 基线对照。</desc>
<defs>
<marker id="tc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="118" width="88" height="50" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="58" y="140" text-anchor="middle">原始语料</text>
<text x="58" y="157" text-anchor="middle">文档集合</text>
<rect x="130" y="108" width="172" height="70" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="216" y="130" text-anchor="middle">1 文本特征与选择</text>
<text x="216" y="148" text-anchor="middle">预处理 / 词袋 / n-gram</text>
<text x="216" y="165" text-anchor="middle">稀疏矩阵 / χ² / MI / DF</text>
<rect x="330" y="24" width="194" height="66" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="427" y="45" text-anchor="middle">2 向量空间与加权</text>
<text x="427" y="63" text-anchor="middle">TF-IDF 余弦 / BM25</text>
<text x="427" y="80" text-anchor="middle">倒排表上的稀疏打分</text>
<rect x="330" y="112" width="194" height="66" rx="8" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="427" y="133" text-anchor="middle">3 经典线性分类</text>
<text x="427" y="151" text-anchor="middle">NB / 逻辑回归 / SVM</text>
<text x="427" y="168" text-anchor="middle">不平衡 / 多标签 / 校准</text>
<rect x="330" y="200" width="194" height="66" rx="8" fill="#fdf3e8" stroke="#b7791f"/>
<text x="427" y="221" text-anchor="middle">4 主题模型</text>
<text x="427" y="239" text-anchor="middle">LSA / pLSA / LDA</text>
<text x="427" y="256" text-anchor="middle">SVD / EM / Gibbs / 变分</text>
<rect x="576" y="24" width="190" height="66" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="671" y="45" text-anchor="middle">检索与 RAG 系统</text>
<text x="671" y="63" text-anchor="middle">倒排索引 / TREC / 混合</text>
<text x="671" y="80" text-anchor="middle">见 app.rag 主题</text>
<rect x="576" y="112" width="190" height="66" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="671" y="133" text-anchor="middle">评估与模型对照</text>
<text x="671" y="151" text-anchor="middle">指标 / 校准 / 编码器</text>
<text x="671" y="168" text-anchor="middle">少样本 LLM 基线</text>
<rect x="576" y="200" width="190" height="66" rx="8" fill="#e8f1f5" stroke="#8aa0b3"/>
<text x="671" y="221" text-anchor="middle">词表示与上下文</text>
<text x="671" y="239" text-anchor="middle">word–context PMI/SVD</text>
<text x="671" y="256" text-anchor="middle">sentence embeddings</text>
<line x1="102" y1="143" x2="126" y2="143" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="302" y1="132" x2="326" y2="64" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="302" y1="143" x2="326" y2="143" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="302" y1="156" x2="326" y2="226" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="524" y1="57" x2="572" y2="57" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="524" y1="145" x2="572" y2="145" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
<line x1="524" y1="233" x2="572" y2="233" stroke="#586779" stroke-width="1.8" marker-end="url(#tc-arrow)"/>
</g>
</svg>
<figcaption>

图 1：本模块知识结构。四个单元共用稀疏词项-文档矩阵：单元 1 构造特征，单元 2 加权并连接检索/RAG 系统，单元 3 做判别/生成分类，单元 4 做低维主题建模；右侧是跨主题接口与评估对照，避免重复主责。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 关键推导与机制 | 主要边界与交接 |
| --- | --- | --- | --- | --- |
| 1 | [文本预处理、词袋、n-gram 与特征选择](unit:fnd.nlp.textclass.features) | 原始文本如何变成固定维度的稀疏特征？ | 规范化/分词/词形、BoW/$n$-gram/字符 $n$-gram、CSR 与 hashing、$\chi^2$/MI/IG/DF 推导 | 现代 BPE/WordPiece/Unigram 分词归 [分词算法](topic:core.token.algorithms)；倒排索引系统归 [信息检索基础](topic:app.rag.ir) |
| 2 | [向量空间模型、TF-IDF 与 BM25](unit:fnd.nlp.textclass.tfidf-bm25) | 词项如何加权、查询如何打分？ | 余弦相似度、次线性 TF 与 IDF 信息量、BIR 对数几率推导、$k_1$/$b$ 饱和与长度归一化、postings 复杂度 | 索引工程、TREC/nDCG 评估归 [信息检索基础](topic:app.rag.ir)；稠密/混合/重排归 [稠密检索](topic:app.rag.dense) 与 [混合检索](topic:app.rag.hybrid) |
| 3 | [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear) | 高维稀疏文本上如何分类并处理概率/不平衡/多标签？ | 多项式与伯努利事件模型、平滑、LR 梯度/Hessian 与最大熵、SVM 间隔/hinge/对偶、校准与类权重 | 通用线性模型、SVM/RKHS、HMM/CRF 理论归 [经典机器学习模型](topic:fnd.ml.classical)；标签/指标/数据集归 [经典 NLP 任务与评估](topic:fnd.nlp.tasks) |
| 4 | [LSA、pLSA 与 LDA 主题模型](unit:fnd.nlp.textclass.topic-models) | 如何从共现中发现低维潜在主题并评估？ | 截断 SVD 与 Eckart–Young、pLSA EM、LDA Dirichlet 先验与坍缩吉布斯/变分、PPL/一致性与 $K$ 选择 | word–context PMI/SVD 归 [分布语义](unit:fnd.nlp.words.distributional-pmi)；EM/变分/MCMC 通用理论归 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) |

**为什么按这个顺序。** 单元 1 先定义“矩阵长什么样”与可复现的特征协议；单元 2 在同一矩阵上引入加权、检索与概率相关性，是从词袋走向实际检索/分类的桥梁；单元 3 把加权/计数矩阵送入判别与生成分类器，讨论任务层面的不平衡、多标签与校准；单元 4 从有监督分类转向无监督/生成式主题结构，用 SVD、EM、贝叶斯推断展示另一条表示路线。相邻单元之间有交叉引用，但每个公式只在一个单元主推导，避免重复。

## 在技术演进主线中的位置

本模块位于 [从统计语言模型到神经网络语义](story:fnd.nlp) 的经典统计阶段，也连接 [数学与 AI 基础理论路径](path:foundations) 中的文本与计算系统部分。其演进可概括为四个相互叠加而非简单替代的层次：

**第一阶段：向量空间与词项加权。** 20 世纪 60–80 年代，Salton 等人把文档和查询表示为加权词向量，用余弦相似度排序；Salton 与 Buckley（1988）系统比较词频、逆文档频率与其他加权方案，使 TF-IDF 成为文本检索与分类的标准特征（[Salton & Buckley, 1988](source:salton-buckley-1988)）。这一阶段的核心贡献是把“词项匹配”变成可计算的几何问题，但权重公式带有明显启发式色彩。

**第二阶段：概率相关性与判别/生成分类。** 20 世纪 90 年代，概率相关性框架把排序解释为相关后验几率，BM25 在二元独立模型骨架上引入词频饱和与长度归一化（综述见 [Robertson & Zaragoza, 2009](source:bm25-2009)）；与此同时，朴素贝叶斯的事件模型被系统比较（[McCallum & Nigam, 1998](source:mccallum-nigam-1998)），支持向量机以最大间隔在高维文本特征上展示出强分类能力（[Joachims, 1998](source:joachims-1998-svm)）。文本分类由此从“手工规则/词表”进入有监督统计学习时代，但特征仍是词袋与 $n$-gram。

**第三阶段：潜在语义与主题模型。** 1990 年 LSA 用截断 SVD 在词项-文档矩阵中发现低维语义空间（[Deerwester et al., 1990](source:deerwester-1990-lsa)）；1999 年 pLSA 把潜在主题写成概率混合并用 EM 估计（[Hofmann, 1999](source:hofmann-1999-plsa)）；2003 年 LDA 加上 Dirichlet 先验，形成完整层次贝叶斯生成模型（[Blei et al., 2003](source:blei-2003-lda)）。这一阶段试图回答“不使用标签时，共现矩阵能告诉我们什么语义结构”，并为可解释文档摘要与无监督表示提供工具。

**第四阶段：神经表示、预训练与 LLM/RAG 时代的再定位。** 2003 年后神经语言模型与词向量兴起，2018 年后预训练编码器与大模型成为主流文本分类器；但它们并没有让经典方法失效。词袋、TF-IDF/BM25、线性模型在低资源、低算力、可解释、严格延迟与混合检索中仍是强基线；2026 年的共享任务工作把经典机器学习、现代编码器与少样本 LLM 放在同一评测下比较（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)），2026 年的预印本则重新从 KL 散度角度解释 TF-IDF/BM25（[Silajev, 2026](source:tfidf-bm25-kl-2026)）并研究 BM25 在大规模 RAG 中的缩放（[Wang et al., 2026](source:bm25-scale-2026)）。正确理解是：**表示学习改变了特征从哪里来，但没有消除稀疏/稠密互补、概率校准、评估泄漏与偏差等问题**；经典方法是现代系统的基线与诊断语言，而不是过时名词。

## 先修与跨领域关联

硬先修是 [统计语言模型与序列标注](topic:fnd.nlp.lm) 与 [线性代数与矩阵分析](topic:fnd.math.linear)；前者提供词序列、概率与计数的基础，后者提供内积、范数、SVD 与低秩近似。概率论、信息论与统计学习会贯穿各单元：条件概率/贝叶斯（[概率论与统计推断](topic:fnd.math.probability)）、熵/KL/交叉熵（[信息论与熵](topic:fnd.math.information)）、偏差–方差与交叉验证（[学习理论与泛化](topic:fnd.ml.learning)）、向量空间与 SVD（[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)）。

| 关联主题/单元 | 关系 | 本模块使用或交接的内容 |
| --- | --- | --- |
| [统计语言模型与序列标注](topic:fnd.nlp.lm) | 硬先修 | $n$-gram、计数、概率、平滑与序列标注背景 |
| [线性代数与矩阵分析](topic:fnd.math.linear) | 硬先修 | 内积、余弦、范数、SVD 与低秩逼近 |
| [经典机器学习模型](topic:fnd.ml.classical) | 软关联/理论主责 | 线性回归、逻辑回归、SVM 对偶/核、NB/HMM 的一般理论在彼处；本模块只讲文本事件模型、高维稀疏与应用结论 |
| [词表示与分布语义](topic:fnd.nlp.words) | 横向关联/边界 | word–context 共现、PPMI/SVD、word2vec/负采样在彼处；本模块处理 term–document 的 LSA/主题模型，并共享“词袋丢失语义”的诊断 |
| [信息检索基础](topic:app.rag.ir) | 后续/系统评估 | 倒排索引工程、查询处理、TREC 与 nDCG 在彼处；本模块给出 TF-IDF/BM25 的数学与复杂度骨架 |
| [稠密检索与表示](topic:app.rag.dense) 与 [混合检索与查询理解](topic:app.rag.hybrid) | 后续 | 双塔编码、ANN、RRF、查询改写与稀疏/稠密互补；本模块只说明互补动机与边界 |
| [经典 NLP 任务与评估](topic:fnd.nlp.tasks) | 后续/边界 | 标签体系、多标签/序列标注任务定义、宏/微平均指标、数据集与标注规范；本模块给出模型与校准机制 |
| [分词算法](topic:core.token.algorithms) | 边界 | BPE/WordPiece/Unigram/SentencePiece 的现代子词算法在彼处；本模块只讲经典规范化/分词与字符 $n$-gram 特征 |
| [模型评估与统计推断](topic:fnd.ml.statistics) | 横向 | 交叉验证、假设检验、校准与分布偏移的通用方法学；本模块给出文本中的实例与陷阱 |
| [数学与 AI 基础理论路径](path:foundations) | 岗位路径 | 本模块是文本表示、检索与经典分类的基础阶段 |

**唯一归属说明。** 本模块只负责：经典文本特征工程、TF-IDF/BM25 的加权与概率相关性推导、文本上的 NB/LR/SVM 事件模型与实践、term–document 矩阵的 LSA/pLSA/LDA 主题模型及其评估。现代分词算法归 `core.token`；通用机器学习模型、SVM 对偶/RKHS 与 HMM/CRF 归 `fnd.ml.classical`；词表示与 word–context 共现归 `fnd.nlp.words`；倒排索引系统、TREC/nDCG 与 RAG 管线归 `app.rag.ir`/`app.rag.hybrid`/`app.rag.dense`；分类任务的标签、指标与数据集归 `fnd.nlp.tasks`。跨主题引用时，各单元只保留必要的一句话边界说明，不复制对方推导。

## 学习路线与学习成果

**路线 A：首次系统学习（建议 2–3 周）。** 按单元 1→2→3→4 顺序阅读。每个单元先读“问题动机”和“严格定义”，独立复算一个手算例子，再完成自测题与误区检查；遇到 SVD、贝叶斯、EM 或 hinge 损失不熟时，回到 [线性代数](topic:fnd.math.linear)、[概率论与统计推断](topic:fnd.math.probability)、[经典机器学习模型](topic:fnd.ml.classical) 与 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) 查补。重点检查：能否从零写出 TF-IDF/BM25 与 NB 的事件模型公式并解释每个参数；能否在四文档语料上复算余弦、BM25、NB 与 LDA 条件概率；能否说清每个假设何时失效。

**路线 B：已有机器学习基础、面向检索/RAG。** 可先读单元 1 的稀疏特征与单元 2 的 TF-IDF/BM25，直接进入 [信息检索基础](topic:app.rag.ir) 与 [混合检索](topic:app.rag.hybrid) 做系统实践；再回读单元 3 的校准/不平衡与单元 4 的主题模型，理解稀疏/稠密互补、可解释性与评估陷阱。重点检查：能否解释为什么 BM25 仍是稀疏召回强基线、其分数为什么不能当概率、何时需要稠密检索与重排、如何避免 IDF/特征选择泄漏。

**路线 C：研究与评估导向。** 完整掌握四个单元后，聚焦“经典 vs 神经/LLM 的边界条件”、概率解释（KL/信息论）、主题模型的可解释性与稳定性、以及评估协议与分布偏移。建议把每单元的前沿段落与自测题合起来阅读，练习区分成熟教材结论、同行评议共享任务结果与预印本单次实验，并能够设计受控比较（相同数据、词表、调参预算、指标与置信区间）。

可观察的学习成果：

1. **推导与计算能力**：能推导卡方/互信息与特征选择得分的代数关系；能从 VSM/余弦与概率相关性推导 TF-IDF/BM25 的结构；能写出多项式/伯努利 NB、LR 梯度、SVM 对偶与 LDA 坍缩吉布斯条件公式，并手算小例子。
2. **建模与选型能力**：能根据数据规模、标注量、维度/稀疏性、类别不平衡、多标签与延迟约束，在 NB/LR/SVM、TF-IDF/BM25、LSA/pLSA/LDA 之间做出有依据的选择并说明失效风险。
3. **诊断与评估能力**：能识别特征选择/预处理泄漏、数据划分错误、IDF 负值、默认参数误用、校准失准、困惑度误读与主题 $K$ 选择陷阱；能设计包含强基线、消融、交叉验证、校准曲线与错误分析的评估方案。
4. **边界与前沿判断**：能准确说出本模块与 `fnd.ml.classical`、`fnd.nlp.words`、`app.rag`、`core.token`、`fnd.nlp.tasks` 的分工；能批判性阅读 2026 年预印本与共享任务结果，不把单任务/单语料结论外推为普遍规律。

检查方式：每单元完成后运行 `node scripts/theory-report.mjs` 查看结构检查；手算示例用纸笔或小脚本复算；用 [文本预处理单元](unit:fnd.nlp.textclass.features) 的列联表例子检查统计公式，用 [TF-IDF 与 BM25](unit:fnd.nlp.textclass.tfidf-bm25) 的四文档例子检查加权，用 [经典分类器](unit:fnd.nlp.textclass.nb-linear) 的计数例子检查概率模型，用 [主题模型](unit:fnd.nlp.textclass.topic-models) 的 SVD/pLSA/Gibbs 例子检查推断。

## 研究前沿与开放问题

本模块的经典方法已非常成熟，但它们在 2024 年后的定位仍在被重新讨论。以下只列核验来源中的代表工作，并明确证据性质与局限：

- **经典机器学习、编码器与少样本 LLM 的文本分类再比较。** 2026 年 KONVENS 2026 同行评议接收的 OOM@GermEval 共享任务论文（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)）在德语攻击性语言检测上比较经典特征机器学习、ModernGBERT 编码器与少样本 LLM，并评估多数投票集成。它提醒我们：在低资源、低算力、可解释与严格延迟场景中，经典特征与线性/概率分类器仍是必须比较的基线；但这是单一共享任务/语言的结果，标签定义、类别不平衡、调参预算与少样本 LLM 方差都会影响结论，不能外推为“经典永远优于 LLM”或反之。开放问题：公平的调参/推理成本预算下，经典、编码器与 LLM 的能力边界在哪？少样本提示的方差与校准如何报告？
- **TF-IDF/BM25 的概率与信息论解释。** 2026 年预印本 [Silajev, 2026](source:tfidf-bm25-kl-2026) 主张常用 TF-IDF 与带 $+1$ IDF 修正的 BM25 可以写成两个概率模型间的精确 KL 散度，为经典加权提供统一的信息论解释。该文仅 5 页、尚未广泛复现，能否推广到字段加权（BM25F）、查询扩展、学习型稀疏检索与主题模型仍是开放问题；不能把“可写成 KL”理解为“普遍最优”或“已校准概率”。
- **大规模 RAG 中 BM25 的缩放行为。** 2026 年预印本 [Wang et al., 2026](source:bm25-scale-2026) 在固定问题与相关/对抗文档、覆盖 28 档嵌套语料（约 450 倍规模）的设置下比较 BM25、稠密、图与 Agentic RAG 的准确率—token—延迟表现，标题强调 BM25 在大规模下仍具竞争力。该研究使用单一 reader/judge、特定领域与成本口径，未覆盖跨语言、真实噪声语料与所有混合管线；合理结论是稀疏与稠密互补、应按查询类型与成本做混合/重排，而非某一方“全面胜出”。相关系统与评估见 [信息检索基础](topic:app.rag.ir)、[混合检索](topic:app.rag.hybrid) 与 [检索与 RAG 评估](topic:app.rag.eval)。
- **主题模型与神经/LLM 方向。** 本模块绑定的 2024 后来源没有专门评估 LSA/LDA 的论文；神经主题模型、上下文/嵌入主题表示、LLM 辅助主题命名与短文本主题稳定性仍是活跃方向。阅读该方向时，应另查原始论文并区分预印本/同行评议，核对词表、预处理、随机种子、一致性口径与人工评估，不要用流畅的 LLM 标签替代统计质量验证。2026 年更新的教材草案 [Jurafsky & Martin](source:slp3) 仍将文本分类、检索与经典表示作为理解现代系统的基础，说明这些概念在教学中不会过时。

总体开放问题包括：经典稀疏特征与学习表示在不同数据规模、标签噪声、延迟与成本约束下的最优组合；概率校准、类别不平衡与多标签评估在真实部署与分布偏移下的可靠性；预处理/分词/特征选择对低资源语言、方言与子群的公平性；以及如何让“可解释”从词项权重/主题词真正转化为可审计的决策依据，而不是事后叙事。阅读前沿时请始终核对数据与评估协议、基线是否调参、统计显著性与失败案例。

## 单元阅读顺序与检查方式

推荐按 order 顺序完成：

1. [文本预处理、词袋、n-gram 与特征选择](unit:fnd.nlp.textclass.features)（order 1）——检查：能从原始文本写出规范化/分词流程、词项-文档矩阵与 CSR 存储；能推导 $\chi^2$ 与互信息/信息增益并在四文档例子上复算；能说出预处理偏差、特征选择泄漏与高维稀疏的真实风险。
2. [向量空间模型、TF-IDF 与 BM25](unit:fnd.nlp.textclass.tfidf-bm25)（order 2）——检查：能写出余弦、TF-IDF、BM25 的公式并解释每个参数；能从 BIR 推导对数几率权重并说明 BM25 中哪些是近似/经验；能在四文档语料上复算 TF-IDF 余弦与 BM25，并解释 $k_1=0$、$b=0/1$ 的极限；能分析倒排表复杂度与稀疏/稠密互补。
3. [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear)（order 3）——检查：能推导多项式/伯努利 NB、LR 梯度与 Hessian、SVM hinge 与对偶；能区分事件模型对未出现词项的处理；能复算 NB 后验、LR 一步更新与一维 SVM 间隔；能说明类别不平衡、多标签与校准的处理及陷阱。
4. [LSA、pLSA 与 LDA 主题模型](unit:fnd.nlp.textclass.topic-models)（order 4）——检查：能推导截断 SVD 的低秩最优、pLSA EM、LDA 坍缩吉布斯条件与变分更新；能复算示例中的奇异值/近似误差、EM 一步与 Gibbs 概率；能区分 pLSA 与 LDA、说明 $K$/困惑度/一致性/可解释性与短文本局限。

每完成一个单元，建议用以下标准自查：不看正文能否独立写出核心公式与目标函数；能否在本单元手算例子上复算所有中间量；能否举出至少一个反例或失效场景；能否清楚说出与相邻主题的边界。全部完成后，回到本页图 1，尝试用自己的话解释“同一张稀疏矩阵如何分别被检索、分类与主题模型使用”，并进入 [信息检索基础](topic:app.rag.ir)、[词表示与分布语义](topic:fnd.nlp.words) 与 [经典 NLP 任务与评估](topic:fnd.nlp.tasks) 继续延伸。模块检查可运行 `node scripts/theory-report.mjs` 查看本主题各页面的结构问题并逐一修复；版本复核日期：2026-12-23。
