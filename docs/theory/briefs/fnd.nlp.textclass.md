# 写作简报 · 文本特征、主题模型与经典分类

- 主题 ID：`fnd.nlp.textclass`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/textclass.md`
- 单元目录：`src/content/handbook/foundations/nlp/textclass/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.nlp.lm, fnd.math.linear
- 相关主题：fnd.ml.classical, fnd.nlp.words, app.rag.ir, app.rag.hybrid
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

在神经表示之前，文本分类与检索依赖词袋、n-gram、TF-IDF 与 BM25 等特征，以及朴素贝叶斯、逻辑回归、SVM 等线性模型；主题模型（LSA、pLSA、LDA）用低维潜在主题概括文档集合。本主题系统整理这些经典方法及其在 LLM/RAG 时代的定位与评估陷阱。

## 本模块知识单元（按顺序写独立文件）

### 1. 文本预处理、词袋、n-gram 与特征选择（`fnd.nlp.textclass.features`）
- 文件：`src/content/handbook/foundations/nlp/textclass/features.md`
- order：1
- 摘要：文本分类先要定义词项与特征：分词、归一化、停用词、词袋与 n-gram 捕获一元/多元搭配；高维稀疏特征需要特征选择（卡方、互信息、频率/文档频率）与稀疏表示，预处理选择会显著影响泛化与公平性。
- 必须覆盖的要点：
  - 分词、归一化、大小写与词形还原
  - 词袋表示、词项-文档矩阵与稀疏存储
  - n-gram、字符 n-gram 与词项位置
  - 特征选择：卡方、互信息、DF 与信息增益
  - 维数灾难、稀疏性与预处理偏差
- 绑定来源 ID：slp3、manning-schutze-1999、mccallum-nigam-1998

### 2. 向量空间模型、TF-IDF 与 BM25（`fnd.nlp.textclass.tfidf-bm25`）
- 文件：`src/content/handbook/foundations/nlp/textclass/tfidf-bm25.md`
- order：2
- 摘要：向量空间模型把文档与查询表示为加权词向量；TF-IDF 用逆文档频率抑制常见词，BM25 进一步用饱和度与长度归一化建模概率相关性，是稀疏检索与 RAG 的强基线，仍与语义相似度互补。
- 必须覆盖的要点：
  - 向量空间模型与余弦相似度
  - TF、IDF 与 TF-IDF 权重推导
  - BM25 的概率相关性框架与参数 k1/b
  - 倒排索引、查询处理与效率
  - BM25 的假设、局限与稠密检索互补性
- 绑定来源 ID：bm25-2009、salton-buckley-1988、slp3、tfidf-bm25-kl-2026、bm25-scale-2026

### 3. 朴素贝叶斯、逻辑回归与线性文本分类（`fnd.nlp.textclass.nb-linear`）
- 文件：`src/content/handbook/foundations/nlp/textclass/nb-linear.md`
- order：3
- 摘要：朴素贝叶斯以生成式条件独立假设实现快速分类，多项式/伯努利事件模型适合不同特征；逻辑回归以判别式最大熵建模，SVM 用间隔最大化处理高维稀疏文本，三者构成经典基线且与损失/假设紧密相关。
- 必须覆盖的要点：
  - 朴素贝叶斯条件独立假设与平滑
  - 多项式 vs 伯努利事件模型
  - 逻辑回归/最大熵与 L2 正则
  - 线性 SVM、软间隔与核
  - 类别不平衡、多标签与概率校准
- 绑定来源 ID：mccallum-nigam-1998、joachims-1998-svm、esl

### 4. LSA、pLSA 与 LDA 主题模型（`fnd.nlp.textclass.topic-models`）
- 文件：`src/content/handbook/foundations/nlp/textclass/topic-models.md`
- order：4
- 摘要：LSA 用截断 SVD 发现词-文档共现的低维语义空间，pLSA 引入潜在主题的概率模型，LDA 进一步给主题分布加 Dirichlet 先验。主题模型提供可解释的文档表示，但词袋假设、主题数指定与推断近似带来局限。
- 必须覆盖的要点：
  - 潜在语义分析（LSA）与截断 SVD
  - pLSA 的概率图模型与 EM
  - LDA 的 Dirichlet 主题先验与 Gibbs/变分推断
  - 主题数选择、困惑度与可解释性
  - 词袋假设、短文本与神经主题模型
- 绑定来源 ID：deerwester-1990-lsa、hofmann-1999-plsa、blei-2003-lda

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `bm25-2009` · survey · 2009 · The Probabilistic Relevance Framework: BM25 and Beyond — Robertson, Zaragoza；综述/专著章节；BM25 概率相关性框架 https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `blei-2003-lda` · paper · 2003 · Latent Dirichlet Allocation — David M. Blei, Andrew Y. Ng, Michael I. Jordan；LDA 主题模型原始论文 https://www.jmlr.org/papers/v3/blei03a.html
- `salton-buckley-1988` · paper · 1988 · Term-weighting approaches in automatic text retrieval — Gerard Salton, Christopher Buckley；TF-IDF 与向量空间模型 https://doi.org/10.1016/0306-4573(88)90021-0
- `nlp-textclass-llm-2026` · paper · 2026 · OOM@GermEval Shared Task 2026: Classical ML, ModernGBERT, and Few-Shot LLMs for German Offensive Language Detection — Henri Fröhlich, Marinus Holitschke, Matej-David Minar et al.；同行评议（KONVENS 2026 接收）；经典 ML、现代编码器与少样本 LLM 的文本分类对比 https://arxiv.org/abs/2612.04010v1

单元绑定来源：
- `blei-2003-lda` · paper · 2003 · Latent Dirichlet Allocation — David M. Blei, Andrew Y. Ng, Michael I. Jordan；LDA 主题模型原始论文 https://www.jmlr.org/papers/v3/blei03a.html
- `bm25-2009` · survey · 2009 · The Probabilistic Relevance Framework: BM25 and Beyond — Robertson, Zaragoza；综述/专著章节；BM25 概率相关性框架 https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf
- `bm25-scale-2026` · paper · 2026 · BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms — Pengyu Wang et al.；预印本；28 档语料规模下 BM25/稠密/图/Agent RAG 的准确率—成本对比（arXiv API 核验） https://arxiv.org/abs/2607.26497
- `deerwester-1990-lsa` · paper · 1990 · Indexing by latent semantic analysis — Scott Deerwester, Susan T. Dumais, George W. Furnas, Thomas K. Landauer, Richard Harshman；潜在语义分析 LSA https://doi.org/10.1002/(SICI)1097-4571(199009)41:6<391::AID-ASI1>3.0.CO;2-9
- `esl` · book · 2009 · The Elements of Statistical Learning (2nd ed.) — Trevor Hastie, Robert Tibshirani, Jerome Friedman；教材；经典监督学习、交叉验证与集成方法 https://www.statlearning.com/
- `hofmann-1999-plsa` · paper · 1999 · Probabilistic Latent Semantic Indexing — Thomas Hofmann；pLSA 概率潜在语义索引 https://doi.org/10.1145/312624.312649
- `joachims-1998-svm` · paper · 1998 · Text categorization with support vector machines: learning with many relevant features — Thorsten Joachims；SVM 文本分类经典工作 https://doi.org/10.1007/BFb0026683
- `manning-schutze-1999` · book · 1999 · Foundations of Statistical Natural Language Processing — Christopher D. Manning, Hinrich Schütze；统计 NLP 教材；NLP 基础来源 https://nlp.stanford.edu/fsnlp/
- `mccallum-nigam-1998` · paper · 1998 · A Comparison of Event Models for Naive Bayes Text Classification — Andrew McCallum, Kamal Nigam；朴素贝叶斯多项式与伯努利事件模型 https://cdn.aaai.org/AAAI/1998/AAAI98-083.pdf
- `salton-buckley-1988` · paper · 1988 · Term-weighting approaches in automatic text retrieval — Gerard Salton, Christopher Buckley；TF-IDF 与向量空间模型 https://doi.org/10.1016/0306-4573(88)90021-0
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `tfidf-bm25-kl-2026` · paper · 2026 · TF-IDF and BM25 Are Exact KL Divergences — Ivan Silajev；预印本；TF-IDF 与 BM25 的精确 KL 散度解释（5 页，arXiv API 核验） https://arxiv.org/abs/2609.14016

## 技术演进上下文

- 阶段「早期方法」：HMM/CRF 成为序列标注主力，统计机器翻译用噪声信道模型与对齐；词袋、TF-IDF/BM25 与主题模型支撑文本分类与检索，词向量与共现矩阵开始流行。大量任务依赖人工特征、标注语料与候选重排。（局限：特征工程繁重、标注数据昂贵，统计模型难以捕捉深层语义。）
- 阶段「前沿探索」：长上下文、多语言与低资源迁移、检索增强、结构化输出与智能体使用成为前沿；形式语言理论重新用于分析 Transformer 的可计算能力与长度泛化，BM25 与稠密检索的互补、人工评估与对抗评测受到重视。（局限：长文本与多语言评测仍缺可靠基准，模型能力与任务指标时常脱节。）
- 阶段「开放问题」：开放问题包括：多语言模型如何避免资源不均衡与英语中心偏差？如何度量模型真正理解结构而非表面模式？生成式评估如何兼顾忠实性、覆盖度与可验证性？（局限：语言能力缺乏统一定义，评估与理论都难以跨语言、跨任务比较。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
