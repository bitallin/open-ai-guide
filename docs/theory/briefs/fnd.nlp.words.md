# 写作简报 · 词表示与分布语义

- 主题 ID：`fnd.nlp.words`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/words.md`
- 单元目录：`src/content/handbook/foundations/nlp/words/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.linear
- 相关主题：fnd.nlp.seq2seq, core.token.embedding, core.token.repr
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

词表示把离散词映射到连续向量空间，使语义相似性可计算。本主题覆盖分布语义假设、PMI 与共现矩阵分解、Word2vec 的 CBOW/Skip-gram 与负采样、GloVe 的全局共现目标、子词与 fastText，以及上下文相关表示与评估争议。

## 本模块知识单元（按顺序写独立文件）

### 1. 分布语义与共现矩阵（`fnd.nlp.words.distributional-pmi`）
- 文件：`src/content/handbook/foundations/nlp/words/distributional-pmi.md`
- order：1
- 摘要：分布假设认为出现在相似上下文中的词具有相似语义。共现计数、PMI/PPMI 加权与 SVD 降维构成计数式分布语义管线，后续研究把它与预测式词向量统一起来。
- 必须覆盖的要点：
  - 上下文窗口、共现计数与距离加权
  - 点互信息 PMI、PPMI 与高频词偏差
  - word–context 共现矩阵的 PPMI+SVD（与 SGNS 的 shifted PMI 统一）
  - 计数式与预测式方法的系统对比与统一
  - term–document 的 LSA 归 fnd.nlp.textclass.topic-models，避免重复
- 绑定来源 ID：baroni-2014、levy-goldberg-2015

### 2. Skip-gram、CBOW 与层次 Softmax（`fnd.nlp.words.word2vec`）
- 文件：`src/content/handbook/foundations/nlp/words/word2vec.md`
- order：2
- 摘要：Word2vec 把词向量学习变为上下文预测：CBOW 用上下文预测中心词，Skip-gram 用中心词预测上下文。层次 softmax 以二叉树近似全词表归一化，降低训练复杂度。
- 必须覆盖的要点：
  - CBOW 与 Skip-gram 的目标函数和窗口
  - 层次 softmax：Huffman 树路径分解，O(log V) 的不同参数化，不是全 softmax 的无偏近似
  - 词向量维度、窗口大小与训练语料影响
  - 类比任务与几何性质的经验观察（存在偏置与评估噪声）
- 绑定来源 ID：mikolov-2013-word2vec、cs224n

### 3. 负采样与高频词下采样（`fnd.nlp.words.negative-sampling`）
- 文件：`src/content/handbook/foundations/nlp/words/negative-sampling.md`
- order：3
- 摘要：负采样把多分类 softmax 转为二分类判别，使用噪声分布采样负例，显著降低每步计算。高频词下采样抑制停用词主导，负样本分布与采样数量影响向量质量。
- 必须覆盖的要点：
  - softmax 全词表归一化的 O(V) 代价
  - 负采样（NEG）判别式替代目标，不是精确 softmax 代理或严格 NCE
  - 噪声分布取 P(w)^0.75 只是平衡高低频的经验启发式
  - SGNS 与 shifted PMI 的统一视角（Levy & Goldberg）
  - 高频词下采样；OOV/形态问题移入 words.subword
- 绑定来源 ID：mikolov-2013-neg

### 4. GloVe、全局共现与上下文表示的过渡（`fnd.nlp.words.glove-contextual`）
- 文件：`src/content/handbook/foundations/nlp/words/glove-contextual.md`
- order：4
- 摘要：GloVe 用全局共现比值的加权最小二乘目标学习词向量，结合计数统计与预测训练。静态词向量难以区分多义词，ELMo/BERT 等上下文相关表示按句子动态生成向量，成为后续主流。
- 必须覆盖的要点：
  - 共现概率比值及其对数线性建模
  - 加权最小二乘目标与高频词权重截断
  - 静态向量的多义、词性歧义局限
  - ELMo 等上下文表示的出现与静态/动态边界
  - 上下文预训练目标细节见 core.token.repr 与 core.pretrain
- 绑定来源 ID：glove-2014、bert-2018、peters-2018-elmo

### 5. 子词、fastText 与形态感知词表示（`fnd.nlp.words.subword`）
- 文件：`src/content/handbook/foundations/nlp/words/subword.md`
- order：5
- 摘要：子词表示把词拆成字符 n-gram 或形态片段，缓解未登录词与形态丰富语言的问题；fastText 用字符 n-gram 向量求和表示词，形态分割与组合表示研究词的内部结构。分词算法（BPE/WordPiece/Unigram/SentencePiece）的推导与实现归 core.token.algorithms，本单元只讨论词表示、OOV 与评估边界。
- 必须覆盖的要点：
  - OOV、罕见词与形态丰富语言的表示问题
  - 字符 n-gram、fastText 的 hashing/bucket 与 skip-gram 子词目标
  - 形态分割/组合表示与子词组合性
  - 子词表示的 OOV/相似度/类比评估与偏差
  - 分词算法边界：BPE/WordPiece/Unigram/子词正则归 core.token.algorithms
- 绑定来源 ID：fasttext-2016、botha-blunsom-2014-morph、mielke-2021-tokenization、subword-compositionality-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mikolov-2013-word2vec` · paper · 2013 · Efficient Estimation of Word Representations in Vector Space — Tomas Mikolov et al.；预印本；CBOW 与 Skip-gram 词向量 https://arxiv.org/abs/1301.3781
- `mikolov-2013-neg` · paper · 2013 · Distributed Representations of Words and Phrases and their Compositionality — Tomas Mikolov et al.；同行评议；负采样与高频词下采样 https://arxiv.org/abs/1310.4546
- `glove-2014` · paper · 2014 · GloVe: Global Vectors for Word Representation — Jeffrey Pennington, Richard Socher, Christopher D. Manning；同行评议；全局共现比值的加权最小二乘目标 https://aclanthology.org/D14-1162/

单元绑定来源：
- `baroni-2014` · paper · 2014 · Don't count, predict! A systematic comparison of context-counting vs. context-predicting semantic vectors — Marco Baroni, Georgiana Dinu, Germán Kruszewski；同行评议；计数式与预测式词向量对比 https://aclanthology.org/P14-1023/
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `botha-blunsom-2014-morph` · paper · 2014 · Compositional Morphology for Word Representations and Language Modelling — Jan A. Botha, Phil Blunsom；同行评议会议；组合形态表示与对数双线性语言模型（PMLR 页面 200；arXiv:1405.4273 已核验） https://proceedings.mlr.press/v32/botha14.html
- `cs224n` · course · 2025 · CS224N: Natural Language Processing with Deep Learning — Christopher Manning et al.；课程；词向量、RNN、注意力与 NLP 任务 https://web.stanford.edu/class/cs224n/
- `fasttext-2016` · paper · 2017 · Enriching Word Vectors with Subword Information — Piotr Bojanowski, Edouard Grave, Armand Joulin et al.；fastText 子词表示与形态感知词向量 https://aclanthology.org/Q17-1010/
- `glove-2014` · paper · 2014 · GloVe: Global Vectors for Word Representation — Jeffrey Pennington, Richard Socher, Christopher D. Manning；同行评议；全局共现比值的加权最小二乘目标 https://aclanthology.org/D14-1162/
- `levy-goldberg-2015` · paper · 2015 · Improving Distributional Similarity with Lessons Learned from Word Embeddings — Omer Levy, Yoav Goldberg；同行评议；词向量与 PMI 矩阵分解的统一视角 https://aclanthology.org/Q15-1014/
- `mielke-2021-tokenization` · survey · 2021 · Between words and characters: A Brief History of Open-Vocabulary Modeling and Tokenization in NLP — Sabrina J. Mielke et al.；预印本综述；词/字符/子词开放词表建模与分词史，用于 words 与 core.token 边界（arXiv API 核验） https://arxiv.org/abs/2112.10508
- `mikolov-2013-neg` · paper · 2013 · Distributed Representations of Words and Phrases and their Compositionality — Tomas Mikolov et al.；同行评议；负采样与高频词下采样 https://arxiv.org/abs/1310.4546
- `mikolov-2013-word2vec` · paper · 2013 · Efficient Estimation of Word Representations in Vector Space — Tomas Mikolov et al.；预印本；CBOW 与 Skip-gram 词向量 https://arxiv.org/abs/1301.3781
- `peters-2018-elmo` · paper · 2018 · Deep contextualized word representations — Matthew E. Peters, Mark Neumann, Mohit Iyyer, Matt Gardner et al.；同行评议（NAACL 2018）；ELMo 深层上下文词表示，补 words/lm 的上下文表示来源（arXiv API 核验） https://arxiv.org/abs/1802.05365
- `subword-compositionality-2025` · paper · 2025 · Understanding Subword Compositionality of Large Language Models — Qiwei Peng, Yekun Chai, Anders Søgaard；同行评议（EMNLP 2025 Main）；LLM 子词表示组合能力（arXiv API 核验） https://arxiv.org/abs/2508.17953

## 技术演进上下文

- 阶段「早期方法」：HMM/CRF 成为序列标注主力，统计机器翻译用噪声信道模型与对齐；词袋、TF-IDF/BM25 与主题模型支撑文本分类与检索，词向量与共现矩阵开始流行。大量任务依赖人工特征、标注语料与候选重排。（局限：特征工程繁重、标注数据昂贵，统计模型难以捕捉深层语义。）
- 阶段「核心瓶颈」：数据稀疏、未登录词、多义性与长距离依赖同时困扰统计方法；SMT 与分类器依赖大量语言特定特征。循环网络虽引入分布式表示，但定长上下文和梯度问题仍限制长句。（局限：可扩展性与表示能力受限，手工特征难以随数据规模自动改进。）
- 阶段「技术突破」：神经语言模型、Word2vec 与 LSTM 让表示学习普及；Seq2Seq 端到端翻译结合注意力对齐，显著缓解定长瓶颈。分布式表示与 GPU 训练改变了 NLP 的建模范式。（局限：序列模型仍需逐步计算，注意力仅作为 RNN 的补丁，并行性受限。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：进阶 · 分词器与多语言数据
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 检索理论与文本表示
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
