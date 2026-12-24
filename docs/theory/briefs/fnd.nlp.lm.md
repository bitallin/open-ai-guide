# 写作简报 · 统计语言模型与序列标注

- 主题 ID：`fnd.nlp.lm`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/lm.md`
- 单元目录：`src/content/handbook/foundations/nlp/lm/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability, fnd.math.information
- 相关主题：core.pretrain.objective, fnd.nlp.seq2seq, core.token.algorithms
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

统计语言模型用概率分布描述词序列，是困惑度、平滑、解码与序列标注的经典基础，也孕育了现代自回归模型。本主题覆盖 n-gram 估计与平滑、困惑度、HMM/Viterbi、CRF 与神经语言模型，以及数据稀疏和回退插值的处理。

## 本模块知识单元（按顺序写独立文件）

### 1. n-gram 语言模型与极大似然（`fnd.nlp.lm.ngram-mle`）
- 文件：`src/content/handbook/foundations/nlp/lm/ngram-mle.md`
- order：1
- 摘要：n-gram 模型用马尔可夫假设把序列概率截断为最近 n-1 词的条件概率，以计数做极大似然。参数随 n 指数增长，未见 n-gram 的零概率催生平滑与神经语言模型。
- 必须覆盖的要点：
  - 马尔可夫假设与链式分解 p(w_t|w_<t)≈p(w_t|w_{t-n+1:t-1})
  - 语料计数极大似然与参数规模爆炸
  - 零概率、数据稀疏与 Zipf 分布
  - 困惑度 PPL=exp(−1/N Σ log p)=exp(H)，并非总是“平均分支因子”
  - bits/token、交叉熵与熵率的区别
- 绑定来源 ID：slp3、bengio-2003、incontext-ngram-2025、unigram-surprisal-2026

### 2. 平滑方法：Add-k、Good-Turing 与 Kneser-Ney（`fnd.nlp.lm.smoothing`）
- 文件：`src/content/handbook/foundations/nlp/lm/smoothing.md`
- order：2
- 摘要：平滑把部分概率质量分给未见事件。Add-k 简单，Good-Turing 用频次频率调整，Kneser-Ney 结合绝对折扣与延续概率，长期是最强 n-gram 基线。
- 必须覆盖的要点：
  - Add-k/Laplace 平滑对稀疏计数的修正
  - Good-Turing 频率-of-频率与缺失质量
  - 绝对折扣、插值/回退与（modified）Kneser-Ney 延续概率
  - Witten–Bell 平滑与回退/插值区别
  - 困惑度验证；Kneser-Ney 是历史最强 n-gram 基线（神经 LM 后不再“长期”）
- 绑定来源 ID：chen-goodman-1999、slp3

### 3. HMM、维特比与序列标注（`fnd.nlp.lm.hmm-viterbi`）
- 文件：`src/content/handbook/foundations/nlp/lm/hmm-viterbi.md`
- order：3
- 摘要：隐马尔可夫模型用隐状态链解释观测序列，联合建模转移与发射概率。维特比算法在状态格上动态规划求最可能路径，前向-后向算法计算边缘概率，用于词性标注与生物序列分析。
- 必须覆盖的要点：
  - 隐状态、转移概率与发射概率的生成假设
  - 前向-后向算法与似然计算
  - Viterbi 动态规划解码及回溯
  - 有监督计数 MLE 与无监督 Baum–Welch/EM 参数学习
  - HMM 在词性标注/生物序列的应用；通用 HMM 推导交叉引用 fnd.ml.classical
- 绑定来源 ID：slp3、nltk-book

### 4. CRF 与神经序列标注（`fnd.nlp.lm.crf-neural-tagging`）
- 文件：`src/content/handbook/foundations/nlp/lm/crf-neural-tagging.md`
- order：4
- 摘要：条件随机场直接建模 P(y|x)，用全局特征与转移势函数避免 HMM 的生成式假设和历史独立性。神经序列标注进一步用上下文表示替代手工特征，但结构化解码与 BIO 约束仍然重要。
- 必须覆盖的要点：
  - 线性链 CRF 的条件似然与配分函数（一般理论见 fnd.ml.classical）
  - 特征函数、转移矩阵与 Viterbi 解码
  - BiLSTM–CRF 与编码器 token 分类 + 转移矩阵
  - CRF 相对 HMM 的判别式优势与结构化约束
  - BIO/BIOES 标签体系与精确解码约束
- 绑定来源 ID：slp3、collobert-2011

### 5. 神经语言模型：NPLM 与 RNN LM（`fnd.nlp.lm.neural`）
- 文件：`src/content/handbook/foundations/nlp/lm/neural.md`
- order：5
- 摘要：神经语言模型用分布式表示与神经网络估计条件概率。Bengio 的 NPLM 用词嵌入与共享隐藏层替代 n-gram 计数，RNN LM 进一步压缩历史状态并支持变长上下文；它们缓解数据稀疏并催生词向量，但仍面临顺序计算、长程依赖、大词表输出与训练稳定性问题。上下文表示只作为向预训练模型过渡的桥接。
- 必须覆盖的要点：
  - NPLM：嵌入表、共享隐藏层、窗口拼接与直接 softmax
  - RNN LM：隐状态递推、输出分布与 BPTT/截断 BPTT
  - 正则与规模：LSTM dropout、大词表输出层与训练稳定性
  - 困惑度与数据稀疏的缓解；与 n-gram 的偏差-方差对比
  - 向静态词向量与上下文表示过渡（细节见 words 与 core.token.repr）
- 绑定来源 ID：bengio-2003、mikolov-2010-rnnlm、zaremba-2014-rnn-reg、jozefowicz-2016-limits

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `chen-goodman-1999` · paper · 1999 · An Empirical Study of Smoothing Techniques for Language Modeling — Stanley F. Chen, Joshua Goodman；同行评议；多种平滑方法的系统比较 https://aclanthology.org/J99-4004/
- `bengio-2003` · paper · 2003 · A Neural Probabilistic Language Model — Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin；同行评议；分布式词表示与神经语言模型 https://www.jmlr.org/papers/v3/bengio03a.html

单元绑定来源：
- `bengio-2003` · paper · 2003 · A Neural Probabilistic Language Model — Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin；同行评议；分布式词表示与神经语言模型 https://www.jmlr.org/papers/v3/bengio03a.html
- `chen-goodman-1999` · paper · 1999 · An Empirical Study of Smoothing Techniques for Language Modeling — Stanley F. Chen, Joshua Goodman；同行评议；多种平滑方法的系统比较 https://aclanthology.org/J99-4004/
- `collobert-2011` · paper · 2011 · Natural Language Processing (Almost) from Scratch — Ronan Collobert et al.；同行评议；统一神经网络多任务 NLP 架构 https://arxiv.org/abs/1103.0398
- `incontext-ngram-2025` · paper · 2025 · Learning In-context n-grams with Transformers: Sub-n-grams Are Near-stationary Points — Aditya Varre, Gizem Yüce, Nicolas Flammarion；同行评议（ICML 2025）；Transformer 上下文 n-gram 损失的近驻点结构（arXiv API 核验） https://arxiv.org/abs/2508.12837
- `jozefowicz-2016-limits` · paper · 2016 · Exploring the Limits of Language Modeling — Rafał Jozefowicz, Oriol Vinyals, Mike Schuster, Noam Shazeer, Yonghui Wu；预印本；大规模 RNN 语言模型与词表/长程结构极限（arXiv API 核验） https://arxiv.org/abs/1602.02410
- `mikolov-2010-rnnlm` · paper · 2010 · Recurrent neural network based language model — Tomáš Mikolov, Martin Karafiát, Lukáš Burget, Jan Černocký, Sanjeev Khudanpur；同行评议会议；RNN 语言模型原始工作（ISCA 页面 200，元数据与 DOI 核验） https://www.isca-archive.org/interspeech_2010/mikolov10_interspeech.html
- `nltk-book` · book · 2009 · Natural Language Processing with Python — Steven Bird, Ewan Klein, Edward Loper；教材；语料处理、词性标注与句法分析实践 https://www.nltk.org/book/
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `unigram-surprisal-2026` · paper · 2026 · Revisiting the Estimation of Unigram Surprisal in Computational Psycholinguistics — Zachary Hopton et al.；预印本；unigram/contextual surprisal 统一估计与心理语言学评估重审（arXiv API 核验） https://arxiv.org/abs/2610.18414
- `zaremba-2014-rnn-reg` · paper · 2014 · Recurrent Neural Network Regularization — Wojciech Zaremba, Ilya Sutskever, Oriol Vinyals；预印本；LSTM 的 dropout 正则化与语言模型（arXiv API 核验） https://arxiv.org/abs/1409.2329

## 技术演进上下文

- 阶段「理论基础」：信息论与概率语言模型提供序列概率框架，n-gram 与马尔可夫假设把估计变为计数问题；分布语义假设说明上下文可用于词义表示。语料统计与香农熵成为评估依据。（局限：n-gram 条件独立性过强，参数随阶数指数增长，零概率和长程依赖突出。）
- 阶段「早期方法」：HMM/CRF 成为序列标注主力，统计机器翻译用噪声信道模型与对齐；词袋、TF-IDF/BM25 与主题模型支撑文本分类与检索，词向量与共现矩阵开始流行。大量任务依赖人工特征、标注语料与候选重排。（局限：特征工程繁重、标注数据昂贵，统计模型难以捕捉深层语义。）
- 阶段「核心瓶颈」：数据稀疏、未登录词、多义性与长距离依赖同时困扰统计方法；SMT 与分类器依赖大量语言特定特征。循环网络虽引入分布式表示，但定长上下文和梯度问题仍限制长句。（局限：可扩展性与表示能力受限，手工特征难以随数据规模自动改进。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：进阶 · 分词器与多语言数据
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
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
