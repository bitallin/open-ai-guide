# fnd.nlp 自然语言处理基础 · 调研报告

日期：2026-12-23　范围：`foundations` 领域 `fnd.nlp` 分支（审查基线为 5 主题 20 单元；核验时工作副本已并行出现 `fnd.nlp.textclass`、`fnd.nlp.formal` 与 `lm.neural`、`words.subword`，本报告一并复核）。方法：只读检查设计文档、`taxonomy-draft.md`、`foundations.json` 与 `sources.json`；arXiv 条目用 `python3 scripts/arxiv.py ids/search` 核验；书籍、课程、JMLR、ACL Anthology、ISCA 与 DOI 页面用 `curl -L` 检查状态并读取标题/元数据。所有核验日期均为 2026-12-23。

## 0. 结论摘要

- 原 5 主题 20 单元可作为骨架，但存在**公式级误述**（层次 softmax、负采样、困惑度）与**来源缺口**（LSTM 原始论文、BiLSTM-CRF、ELMo 来源），需要修正而非只补正文。
- 最大结构风险是**唯一归属冲突**：LSA、CKY、BLEU、HMM/CRF/NB、TF-IDF/BM25、BPE/子词在多个主题重复出现；`words.subword` 当前已落盘版本还把 BPE/WordPiece/Unigram/子词正则纳入本单元，直接与 `core.token.algorithms` 重叠。
- `fnd.nlp.textclass` 的 4 单元划分合理，建议标题覆盖“文本表示/检索特征/主题模型/经典分类”，并把 IR 系统细节留给 `app.rag.ir`；`fnd.nlp.formal` 的 4 单元覆盖足够，但 `dependency-semantics` 过载，建议拆为 `dependency` 与 `semantics` 两个单元（共 5 单元）。
- `neural` 单元应限定为 NPLM→RNN LM 的前 Transformer 主线，不要把上下文表示当作主体（与 `core.token.repr`、`core.pretrain` 重复）；`subword` 应限定为子词/形态感知**词表示**，分词算法仍归 `core.token`。
- 现有 `sources.json` 已收录大部分经典来源（Blei、Hofmann、Joachims、McCallum–Nigam、Chomsky、Kübler、Steedman、Montague、Heim–Kratzer、fastText 等），但须修正 **`hopcroft-ullman-1979` 的 DOI 指向 2001 年 ACM SIGACT News 书评而非 1979 年教材**、`slp3` 年度停留在 2024、fastText 用 arXiv 地址、`nlp-textclass-llm-2026` 被标成预印本等问题。需新增的经典来源为 Mohri FST、Mikolov 2010、Zaremba 2014、Jozefowicz 2016、Botha–Blunsom 2014、Mielke 2021、ELMo；研究前沿见第 4 节。

## 1. 现有目录审查（5 主题 20 单元）

### 1.1 20 单元逐项诊断

| 单元 | 诊断 | 修正与补充 |
| --- | --- | --- |
| `fnd.nlp.lm.ngram-mle` | **定义不精确**：把困惑度写成“平均分支因子”仅在均匀分布下成立。 | 改为 `PPL = exp(-1/N Σ log p(w_t|w_<t)) = exp(H)`，并区分逐 token 负对数似然、交叉熵与熵率；补充 bits/token 与 `core.pretrain.eval.loss` 的 bits-per-byte 边界。保留马尔可夫假设、Zipf 与参数爆炸。 |
| `fnd.nlp.lm.smoothing` | 基本正确但略窄。 | 补 modified Kneser–Ney / interpolated Kneser–Ney、Witten–Bell 与回退/插值区别；把“长期最强 n-gram 基线”限定为历史实验结论（Chen & Goodman 1999；现代神经 LM 之后不再“长期”）。 |
| `fnd.nlp.lm.hmm-viterbi` | **缺参数估计与边界**：只列前向-后向与 Viterbi，缺有监督 MLE 与无监督 Baum–Welch/EM；与 `fnd.ml.classical.probabilistic-hmm` 重复；BIO 更属序列标注/CRF 单元。 | 补“HMM 参数学习：有监督计数 MLE 与无监督 EM”；本单元保留 NLP 词性标注/生物序列应用，通用 HMM 推导交叉引用 `fnd.ml.classical.probabilistic-hmm`；把 BIO 示例移到 `crf-neural-tagging` 或 `tasks.classification-tagging`。 |
| `fnd.nlp.lm.crf-neural-tagging` | **过时/过窄**：写“神经序列标注”却只列 Collobert 2011（前馈多任务，并非线性链 CRF），缺 BiLSTM–CRF 与结构化约束；与 `ml.classical` 的 CRF 内容重复。 | 补 BiLSTM–CRF（Huang et al. 2015）与编码器 token 分类 + 转移矩阵解码；明确本单元以 NLP 标注任务（BIO/BIOES、特征模板）为主，CRF 的一般理论交叉引用 `ml.classical.probabilistic-hmm`；补“结构化预测/精确 Viterbi 约束”。 |
| `fnd.nlp.words.distributional-pmi` | **重复归属**：keypoint “SVD 与潜在语义分析”与 `fnd.nlp.textclass.topic-models` 冲突。 | 此处限定 **word–context** 共现矩阵的 PPMI+SVD（Levy & Goldberg 2015）；**term–document** LSA 归 `textclass.topic-models`；补 SGNS 等价于 shifted PMI 的统一视角。 |
| `fnd.nlp.words.word2vec` | **公式误述**：层次 softmax 被写成“以二叉树近似全词表归一化”。 | 它是把词表条件概率按 Huffman 二叉树路径分解，使每步归一化从 O(V) 降到 O(log V) 的**不同参数化**，不是对同一个全 softmax 的无偏近似；需注明树结构/路径概率与负采样的目标差异。类比任务补“评估噪声/偏置”限定。 |
| `fnd.nlp.words.negative-sampling` | **公式误述 + 归属错误**：称“转为二分类判别/ sigmoid 二分类近似”过于简单；`OOV 处理` 不属于负采样。 | 负采样（NEG）不是精确 softmax 代理也不是严格的 NCE；它是判别式替代目标，Levy & Goldberg 的统一分析（当前条目 `levy-goldberg-2015` 及 2014 年隐式矩阵分解工作）显示 SGNS 对应 shifted PMI；`P(w)^0.75` 只是平衡高频/低频的经验启发式。把 OOV/形态移入 `words.subword`。 |
| `fnd.nlp.words.glove-contextual` | **标题/内容混杂**：静态 GloVe 与 ELMo/BERT 上下文表示挤在一个单元，且只有 BERT 来源、缺 ELMo 来源；与 `core.token.repr.distributional`、`core.pretrain` 边界不清。 | 2 个 GloVe keypoints 保留；上下文表示只留“静态→上下文”的过渡并明确交叉引用 `core.token.repr` / `core.pretrain.objective`，补 `peters-2018-elmo` 或删去 ELMo 字样；避免重讲预训练目标。 |
| `fnd.nlp.seq2seq.rnn-bptt` | 基本正确。 | 补 vanilla RNN 连乘 Jacobian 的消失/爆炸推导、truncated BPTT 的截断条件与梯度裁剪；与 `fnd.dl.neural.backprop` 交叉引用，避免重复反向传播基础。 |
| `fnd.nlp.seq2seq.lstm-gru` | **来源不足**：LSTM 依赖 colah 博客与 GRU 论文，缺原始 LSTM/遗忘门来源。 | 补 Hochreiter & Schmidhuber 1997 与 Gers et al. 2000（当前来源表未列）；说明门控“缓解”而非保证梯度不消失；LSTM/GRU 机制与 `lm.neural` 的 RNN LM 应用分工。 |
| `fnd.nlp.seq2seq.encoder-decoder` | **边界重复**：BLEU 展开应属 `tasks.mt-summarization`；定长瓶颈与教师强制/暴露偏差保留。 | 删除 BLEU 细节，改为指向 `tasks.mt-summarization`；补双向编码器、输入反转、多层 LSTM、beam search 长度归一化；明确本条只讲结构/训练/解码。 |
| `fnd.nlp.seq2seq.attention-alignment` | **时代表述**：“其 Q/K/V 思路直接演化为 Transformer”略倒置。 | 改为“Transformer 把查询-键匹配一般化为 Q/K/V 缩放点积注意力”；区分 RNN 每步 O(T)、Transformer 总 O(T²) 与并行性；保留 Bahdanau 加性 / Luong 乘性对比与对齐可视化。 |
| `fnd.nlp.tasks.classification-tagging` | **偏薄 + 边界**：分类模型/特征容易与 `textclass` 重复。 | 本单元只保留任务形式、标签体系（BIO/IOB、多标签）、数据集与指标（macro/micro F1、标注一致性）；分类器与特征工程全部指向 `textclass`；补多标签与长尾指标边界。 |
| `fnd.nlp.tasks.parsing-coref` | **重复 + 表述混**：keypoint “CKY”与 `formal.cfg` 重复；“转移式/图式依存分析与项目性”把两类性质混写。 | CKY 归 `formal.cfg`，本单元只留任务/指标；项目性（projective/non-projective）作为树属性单独定义；补 UAS/LAS、SRL、共指链（MUC/B³/CEAF 等）评估口径。 |
| `fnd.nlp.tasks.mt-summarization` | 基本正确但缺现代评估边界。 | 保留 BLEU/ROUGE；把 ROUGE-L 说清为 LCS 的 F 形式；chrF/COMET/BERTScore、显著性检验与 LLM 评估归 `ev.eval.generation` / `ev.eval.stats` 并交叉引用；避免把 BLEU 当充分质量指标。 |
| `fnd.nlp.tasks.qa-understanding` | **过时**：GLUE 饱和后未提 SuperGLUE；“训练集污染”表述应指预训练/评测泄漏；SQuAD 2.0 的不可回答设定只隐含。 | 补 SuperGLUE、SQuAD 2.0 与对抗集；把污染/捷径引向 `ev.eval.dynamic`、`ev.eval.benchmarks`；单元聚焦任务形式、EM/F1 与数据集设计，评估方法学留给 `ev.eval`。 |
| `fnd.nlp.linguistics.levels-ambiguity` | 基本正确。 | 保留层级与歧义总览；把音系/形态的算法细节让给 `formal.automata`（FST/形态分析），句法组合让给 `formal.cfg/dependency`，避免重复。 |
| `fnd.nlp.linguistics.typology-multilingual` | 基本正确。 | 补形态类型与子词/词表公平性指向 `words.subword`、`core.token.vocab`；WALS 数据需注明版本/引用年份；区分类型学共性与模型跨语言迁移。 |
| `fnd.nlp.linguistics.corpora-annotation` | **统计口径不精确**：笼统写“kappa 一致性”。 | 区分二标注者 Cohen's κ 与多标注者 Fleiss' κ / Krippendorff's α / ICC；补 CoNLL-U、UD 版本与许可；可引 Artstein & Poesio 2008（ACL J08-4004，已核验）。 |
| `fnd.nlp.linguistics.bias-low-resource` | 基本正确，边界需明确。 | 数据偏差/领域偏移与 `fnd.ml.shift`、`ev.res.ethics`、`core.pretrain.sources` 分工：本单元讲语言学数据分布、低资源与社区参与；不复制偏移校正算法。 |

### 1.2 重要内容缺失

- **`lm`**：缺神经语言模型单元（工作副本已新增 `lm.neural`，但范围与来源需重整，见 2.4）；缺 HMM 的 EM/Baum–Welch 参数估计、CRF 的 BiLSTM–CRF 现代基线、以及 LSTM 原始论文来源。
- **`words`**：缺子词/fastText 与形态表示（已新增 `words.subword`，但当前把 BPE/WordPiece/Unigram 与子词正则也纳入，归属错误）；缺静态词向量评估（similarity/analogy 偏置）与 ELMo 来源。
- **`seq2seq`**：缺 copy/pointer mechanism、双向编码器与覆盖机制（coverage）等经典扩展；attention 的复杂度与并行性对比不够明确。
- **`tasks`**：缺统计显著性/置信区间、污染与动态评测、SuperGLUE/SQuAD 2.0、共指与语义角色指标口径；现代生成指标只向 `ev.eval.generation` 打一个入口。
- **`linguistics`**：缺多重标注者一致性公式、形态/音系的正式模型（由 `formal.automata` 承接）、低资源数据治理的可操作清单。

### 1.3 必须修正项（不超过 3 个）

1. **唯一归属与去重（结构必修）**：明确 8 组边界——`words.distributional-pmi` 的 LSA→`textclass.topic-models`；`tasks.parsing-coref` 的 CKY→`formal.cfg`；`seq2seq.encoder-decoder` 的 BLEU→`tasks.mt-summarization`；`lm.hmm-viterbi` / `lm.crf-neural-tagging` 的 HMM/CRF 一般理论→`fnd.ml.classical.probabilistic-hmm`；`textclass.nb-linear` 的线性/NB 推导→`fnd.ml.classical.linear-logistic`、`svm-kernel`、`probabilistic-hmm`（NLP 单元只保留文本事件模型与高维稀疏实践）；`textclass.tfidf-bm25` 的倒排索引/查询处理→`app.rag.ir`；`textclass.features` 的现代分词算法→`core.token.algorithms`；`words.subword` 的 BPE/WordPiece/Unigram/子词正则→`core.token.algorithms`。被移出方只保留一句交叉引用与任务级要点，正文不得复制。
2. **词向量/语言模型公式纠偏**：按 1.1 修正 `word2vec` 层次 softmax 表述、`negative-sampling` 的 NEG 目标与 shifted PMI 关系、`ngram-mle` 困惑度定义；`hmm-viterbi` 补 EM/参数估计，`crf-neural-tagging` 补 BiLSTM–CRF；这些是定义/公式级错误，不能靠正文“补充说明”掩盖目录中的错误措辞。
3. **评估表述与来源元数据更新**：`tasks.qa-understanding` 增加 SuperGLUE/SQuAD 2.0、把“训练污染”写成“预训练/评测泄漏”；`tasks.mt-summarization` 把现代指标与显著性检验交回 `ev.eval.generation` / `ev.eval.stats`；`sources.json` 更新 `slp3` 年度为 2026（2026-08-19 草案已含第 4 章文本分类与第 11 章 IR/RAG）、修正 `hopcroft-ullman-1979` 的 DOI/版次错误（该 DOI 经 Crossref CSL 核验为 2001 年 ACM SIGACT News 的 2nd edition 条目，作者为 Hopcroft/Motwani/Ullman，并非 1979 年 Addison-Wesley 教材）、把 `fasttext-2016` 指到 ACL Anthology Q17-1010、把 `nlp-textclass-llm-2026` 标为 KONVENS 2026 同行评议（arXiv comment 明确 accepted）。

## 2. 新主题验证、单元范围与边界

### 2.1 `fnd.nlp.textclass` 文本特征、主题模型与经典分类

4 单元划分**合理**，覆盖“特征→加权/检索特征→线性分类→主题模型”的完整经典管线。建议标题改为“文本表示、主题模型与经典分类”（或保留 id 但让标题包含 TF-IDF/BM25），否则 `textclass` 字样会低估 tfidf-bm25 与 topic-models。当前工作副本的 4 单元内容总体准确，建议细化：

- `features`：保留预处理、BoW、n-gram、稀疏/维数灾难；补特征选择（χ²、互信息、信息增益、DF、odds ratio）与 hashing trick；**现代分词算法（BPE/Unigram）归 `core.token.algorithms`**，此处只留经典规范化/词形还原。
- `tfidf-bm25`：保留 VSM、余弦、TF-IDF 推导、BM25 概率框架与 k1/b；把“倒排索引、查询处理与效率”移到 `app.rag.ir`；补 BM25 字段加权/变体与“稀疏—稠密互补”指向 `app.rag.dense`/`hybrid`。若 `app.rag.ir` 已讲 TF-IDF/BM25 公式，建议以本单元为主推导、`app.rag.ir` 引用本单元并只讲检索系统与 TREC/nDCG（否则正文两处推导易漂移）。
- `nb-linear`：保留多项式/伯努利 NB、逻辑回归/最大熵、线性 SVM、校准与类别不平衡；**通用线性模型、SVM 对偶/核、NB 条件独立推导**主责在 `fnd.ml.classical`，本单元讲“文本事件模型、高维稀疏、特征权重、经验对比（McCallum & Nigam；Joachims）”。
- `topic-models`：LSA（截断 SVD）、pLSA（EM）、LDA（Dirichlet 先验、Gibbs/变分）、主题数与可解释性、神经主题模型前沿；与 `words.distributional-pmi` 划清 term–document 与 word–context 两种矩阵。

**边界结论**：与 `fnd.nlp.tasks`——tasks 讲标签/指标/数据集，textclass 讲特征/模型/推理；与 `fnd.nlp.linguistics`——linguistics 多语言类型学与语料，textclass 词袋假设的偏差只需引用；与 `core.token`——现代子词分词归 core.token，经典预处理在此；与 `app.rag`——app.rag.ir/dense/hybrid 讲检索管线与评估，textclass 讲统计文本表示与推导；与 `fnd.ml.classical`——通用模型在 ML，文本特化在此。`taxonomy-draft` 的关联 `app.rag.retrieval` **是不存在的 ID**，应为 `app.rag.ir`（当前工作副本已修正为 `app.rag.ir` / `app.rag.hybrid`）。建议 `requires` 保留 `fnd.math.linear`、`fnd.math.probability`（NB/LDA 直接需要），`fnd.nlp.lm` 可作 `related` 以免把分类前置得过晚；至少应在 `related` 增加 `fnd.nlp.tasks`、`core.token.algorithms`、`fnd.nlp.words`。

### 2.2 `fnd.nlp.formal` 形式语言、句法与语义

4 单元的总体覆盖成立，但 `dependency-semantics` 同时塞入“依存句法 + CCG + λ-演算/蒙塔古语义”，明显过载。按设计标准每主题 3–5 单元，**建议拆为 5 单元**：

- `grammar`：字母表/产生式、乔姆斯基层级（正则/CFG/CSG/无限制）、文法等价与歧义、泵引理/闭包性质（可放在 automata 交叉）、弱上下文敏感（TAG/CCG/LIG）只作指向；强调形式语言与自然语言不是同一概念。
- `automata`：DFA/NFA、子集构造/最小化、正则表达式、PDA 过渡到 CFG；**加权 FST、组合、Viterbi、形态分析/拼写纠错**；当前缺 FST 权威来源，应补 Mohri 1997（已核验 ACL J97-2003）。把“分词”改成“形态切分/词形分析”，避免与 `core.token` 混淆。
- `cfg`：CNF、CKY/Earley、复杂度 O(n³|G|)、PCFG/inside-outside/Viterbi、EM、词法化与标注不一致；CKY 算法的唯一主责在此，`tasks.parsing-coref` 只保留任务与指标。
- `dependency`（拆分新增）：依存树、项目性、转移式（arc-standard/arc-eager）与图式（Eisner/MST）解析、复杂度、UD 标注规范边界（UD 规范与树库归 `linguistics.corpora-annotation`）。
- `semantics`（拆分新增）：λ-演算、类型论、蒙塔古语法、CCG 的句法—语义接口、量词辖域/事件语义、语义解析与组合泛化；`linguistics.levels-ambiguity` 只留层级/歧义总览，`tasks.parsing-coref` 的 SRL 只是任务级；形式语义的模型论内容不放进 `core.pretrain`。

**边界结论**：`fnd.math.discrete` 只含集合/逻辑/图/计数，不含自动机与形式语言，因此 `formal` 作为 NLP 的形式基础合理；但它需要自证 NLP 动机（形态分析、句法分析、语义组合、解析复杂度），否则易被误读为纯计算理论。建议 `related` 增加 `fnd.eng.algorithms`（DP/CKY）、`core.arch.theory`（Transformer 表达力/自动机理论结果的主责在 core，formal 只桥接）、`fnd.nlp.linguistics`、`fnd.nlp.tasks`。当前工作副本 `hopcroft-ullman-1979` 的 URL 需修正（见 3.2）；现有 `steedman-2000`、`montague-1970`、`heim-kratzer-1998`、`kubler-2009-dependency` 已可支撑 semantics/dependency。

### 2.3 新主题边界速查

| 交叉点 | 主责 / 去重动作 |
| --- | --- |
| `textclass.tfidf-bm25` ↔ `app.rag.ir` / `app.rag.dense` | fnd 主责加权/概率推导与统计特征；app.rag 主责倒排索引、查询、TREC/nDCG、稠密/混合管线并 `requires` 指向 `fnd.nlp.textclass`。 |
| `textclass.nb-linear` ↔ `fnd.ml.classical.*` | ML 主责通用 NB/LR/SVM/HMM/CRF 推导；textclass 主责文本事件模型、稀疏高维、校准与文本实验。 |
| `textclass.topic-models` ↔ `words.distributional-pmi` | LSA/pLSA/LDA 归 topic-models；word–context PPMI/SVD 归 words。 |
| `formal.grammar/automata/cfg` ↔ `fnd.math.discrete`、`fnd.nlp.tasks.parsing-coref` | 离散数学不含自动机；CKY/PCFG 算法归 formal.cfg，任务/指标归 tasks。 |
| `formal.dependency/semantics` ↔ `linguistics`、`core.arch.theory` | UD 规范与语料归 linguistics；成分/依存/CCG 形式化与语义组合归 formal；Transformer 表达力理论与电路归 core.arch.theory。 |
| `lm.neural` ↔ `fnd.dl.neural`、`seq2seq.lstm-gru`、`core.token.repr` | neural 讲 NPLM/RNN LM 目标与训练；RNN/LSTM 单元机制归 seq2seq；上下文表示/探测归 core.token.repr。 |
| `words.subword` ↔ `core.token.algorithms/vocab/eval`、`linguistics.typology` | 子词/形态感知向量与 OOV 归 words；BPE/WordPiece/Unigram/SentencePiece/子词正则归 core.token；多语言压缩与公平性归 linguistics/core.token.vocab。 |

### 2.4 建议新增单元：`fnd.nlp.lm.neural`

当前已落盘标题“神经语言模型与上下文表示”过宽：上下文表示已由 `words.glove-contextual`、`core.token.repr` 与 `core.pretrain` 承担。建议改名为“神经语言模型：NPLM 与 RNN LM”，4 个 keypoints：（1）NPLM：嵌入表、共享隐藏层、直接 softmax、窗口拼接、缓解维数灾难（Bengio 2003）；（2）RNN LM：隐状态递推、输出分布、BPTT/truncated BPTT、逐 token 困惑度（Mikolov 2010）；（3）正则与规模：LSTM dropout（Zaremba 2014）、大词表输出层、长程依赖与训练稳定性（Jozefowicz 2016）；（4）向静态词向量与上下文表示过渡只留一段桥接，明确引用 `words.glove-contextual`、`core.token.repr`、`core.pretrain.objective`。`bengio-2003` 已有；新增 Mikolov 2010、Zaremba 2014、Jozefowicz 2016；`mackay-itila` 仅适合作困惑度/信息论背景，不能替代神经 LM 来源。`requires` 建议含 `fnd.dl.neural`、`fnd.nlp.lm`（或 `lm.ngram-mle`），`related` 保留 `seq2seq`、`words`、`core.pretrain.objective`。

### 2.5 建议新增单元：`fnd.nlp.words.subword`

范围应是**子词/形态感知词表示**，而非“子词分词算法”：当前工作副本的 keypoints 把 BPE/WordPiece/Unigram 与子词正则写进来，与 `core.token.algorithms`（BPE、WordPiece、Unigram、SentencePiece）及 `core.token.vocab` 重叠。建议保留 4 个 keypoints：（1）OOV、罕见词与形态丰富语言的表示问题（连接 `linguistics.typology-multilingual`）；（2）字符 n-gram 累加、fastText 的 hashing/bucket 与 skip-gram 子词目标（Bojanowski 2017）；（3）形态分割/组合表示（Botha & Blunsom 2014；Morfessor 可选）及子词组合性；（4）评估与边界：OOV/相似度/类比、子词表示在 LLM 中的组合（Peng et al. 2025）、BPE 等分词算法指向 `core.token.algorithms`。来源：`fasttext-2016` 已有，新增 `botha-blunsom-2014-morph`、`mielke-2021-tokenization`（综述用于划分 words/chars/subword 边界）。`requires` 可关联 `fnd.nlp.words` 内负采样/共现先修，`related` 加 `core.token.algorithms`、`linguistics.typology-multilingual`。

## 3. 经典来源与核验

以下列出每主题核心 3–5 条来源（附建议 id、title、authors、year、type、venue、url、note 与核验状态）；标注“已有”的条目已在当前 `sources.json` 中，直接复用，不重复列入末尾 JSON；新增条目均在 JSON 中给出完整字段。其余单元级补充：`textclass` 已有 `mccallum-nigam-1998`（AAAI PDF 200）、`joachims-1998-svm`（DOI 200）、`bm25-2009`、`esl`；`formal` 已有 `manning-schutze-1999`、`klein-manning-2003`（ACL 200）、`steedman-2000`（DOI 403，MIT Press 反爬）、`montague-1970`（DOI 403，Theoria/Wiley 反爬）。

| 主题 | 建议 id（状态） | Title / authors / year | type / venue | url | note / 核验 |
| --- | --- | --- | --- | --- | --- |
| `textclass` | `slp3`（已有） | Speech and Language Processing (3rd ed. draft) / Daniel Jurafsky, James H. Martin / 2026（条目现写 2024，应改） | book / 在线草案 | https://web.stanford.edu/~jurafsky/slp3/ | 教材；2026-08-19 草案含第 4 章文本分类、第 11 章 IR/RAG、第 19/20 章句法；curl 200 |
| `textclass` | `salton-buckley-1988`（已有） | Term-weighting approaches in automatic text retrieval / Gerard Salton, Christopher Buckley / 1988 | paper / Information Processing & Management | https://doi.org/10.1016/0306-4573(88)90021-0 | 同行评议；TF-IDF 与向量空间模型；DOI 200 |
| `textclass` | `deerwester-1990-lsa`（已有） | Indexing by latent semantic analysis / Scott Deerwester, Susan T. Dumais, George W. Furnas, Thomas K. Landauer, Richard Harshman / 1990 | paper / Journal of the American Society for Information Science | https://doi.org/10.1002/(SICI)1097-4571(199009)41:6<391::AID-ASI1>3.0.CO;2-9 | LSA 原始论文；Wiley 页面 403（反爬），DOI 记录可核验 |
| `textclass` | `hofmann-1999-plsa`（已有） | Probabilistic Latent Semantic Indexing / Thomas Hofmann / 1999 | paper / SIGIR | https://doi.org/10.1145/312624.312649 | pLSA/PLSI；DOI 403（ACM 反爬）；UAI 1999 版本 arXiv:1301.6705 已核验，可在 note 注明同源 |
| `textclass` | `blei-2003-lda`（已有） | Latent Dirichlet Allocation / David M. Blei, Andrew Y. Ng, Michael I. Jordan / 2003 | paper / JMLR 3:993–1022 | https://www.jmlr.org/papers/v3/blei03a.html | LDA 原始论文；JMLR 页面 200，元数据完整 |
| `formal` | `chomsky-1956`（已有） | Three models for the description of language / Noam Chomsky / 1956 | paper / IRE Transactions on Information Theory 2(3):113–124 | https://doi.org/10.1109/TIT.1956.1056813 | 形式文法与乔姆斯基层级奠基；DOI CSL 元数据核验，IEEE Xplore 直链反爬（DOI 解析 202） |
| `formal` | `kozen-1997-automata`（新增） | Automata and Computability / Dexter C. Kozen / 1997 | book / Springer (Undergraduate Texts in Computer Science) | https://link.springer.com/book/10.1007/978-1-4612-1844-9 | 自动机与可计算性教材；Springer 页面 200，可替换/补充 Hopcroft 旧条目 |
| `formal` | `mohri-1997-fst`（新增） | Finite-State Transducers in Language and Speech Processing / Mehryar Mohri / 1997 | paper / Computational Linguistics 23(2):269–311 | https://aclanthology.org/J97-2003/ | 加权有限状态转导与语言/语音处理；ACL 页面 200，BibTeX 核验 |
| `formal` | `kubler-2009-dependency`（已有） | Dependency Parsing / Sandra Kübler, Ryan McDonald, Joakim Nivre / 2009 | book / Synthesis Lectures on HLT (Springer) | https://link.springer.com/book/10.1007/978-3-031-02131-2 | 依存句法教材；Springer 页面 200，题名核验 |
| `formal` | `heim-kratzer-1998`（已有） | Semantics in Generative Grammar / Irene Heim, Angelika Kratzer / 1998 | book / Blackwell | https://www.wiley.com/en-us/Semantics+in+Generative+Grammar-p-9780631197133 | 形式语义教材；Wiley 页面 200，题名核验 |
| `neural` | `bengio-2003`（已有） | A Neural Probabilistic Language Model / Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin / 2003 | paper / JMLR 3:1137–1155 | https://www.jmlr.org/papers/v3/bengio03a.html | NPLM 与分布式词表示；JMLR 页面 200 |
| `neural` | `mikolov-2010-rnnlm`（新增） | Recurrent neural network based language model / Tomáš Mikolov, Martin Karafiát, Lukáš Burget, Jan Černocký, Sanjeev Khudanpur / 2010 | paper / Interspeech 2010 | https://www.isca-archive.org/interspeech_2010/mikolov10_interspeech.html | RNN LM 原始工作；ISCA 页面 200，元数据/DOI 10.21437/Interspeech.2010-343 核验 |
| `neural` | `zaremba-2014-rnn-reg`（新增） | Recurrent Neural Network Regularization / Wojciech Zaremba, Ilya Sutskever, Oriol Vinyals / 2014 | paper / arXiv 预印本 | https://arxiv.org/abs/1409.2329 | LSTM 的 dropout 正则化与语言模型；arXiv API 核验 |
| `neural` | `jozefowicz-2016-limits`（新增） | Exploring the Limits of Language Modeling / Rafał Jozefowicz, Oriol Vinyals, Mike Schuster, Noam Shazeer, Yonghui Wu / 2016 | paper / arXiv 预印本 | https://arxiv.org/abs/1602.02410 | 大规模 RNN LM 与词表/长程结构极限；arXiv API 核验 |
| `neural` | `peters-2018-elmo`（新增） | Deep contextualized word representations / Matthew E. Peters, Mark Neumann, Mohit Iyyer, Matt Gardner et al. / 2018 | paper / NAACL 2018 | https://arxiv.org/abs/1802.05365 | ELMo 深层上下文词表示；补 words/lm 来源；arXiv API 核验 |
| `subword` | `fasttext-2016`（已有） | Enriching Word Vectors with Subword Information / Piotr Bojanowski, Edouard Grave, Armand Joulin, Tomas Mikolov / 2017 | paper / TACL 5:135–146 | https://aclanthology.org/Q17-1010/ | 同行评议；fastText 子词信息；ACL 页面 200/arXiv API 核验；当前条目 URL 宜从 arXiv 换为 ACL |
| `subword` | `botha-blunsom-2014-morph`（新增） | Compositional Morphology for Word Representations and Language Modelling / Jan A. Botha, Phil Blunsom / 2014 | paper / ICML 2014 | https://proceedings.mlr.press/v32/botha14.html | 组合形态表示与对数双线性 LM；PMLR 页面 200；arXiv:1405.4273 已核验 |
| `subword` | `mielke-2021-tokenization`（新增） | Between words and characters: A Brief History of Open-Vocabulary Modeling and Tokenization in NLP / Sabrina J. Mielke et al. / 2021 | survey / arXiv 预印本 | https://arxiv.org/abs/2112.10508 | 词/字符/子词开放词表建模与分词史；arXiv API 核验；用于 words 与 core.token 边界 |

**元数据修正备注**：`hopcroft-ullman-1979` 的 URL DOI 10.1145/568438.568455 经 Crossref CSL 核验为 2001 年 ACM SIGACT News 的 2nd edition 条目（作者 Hopcroft/Motwani/Ullman），并非 1979 年 Addison-Wesley 教材；应修改期次/作者/URL，或改用已核验的 `kozen-1997-automata` 并在 note 保留 Hopcroft 为补充读物。`manning-schutze-1999` 的 `https://nlp.stanford.edu/fsnlp/` 本地 curl 超时 000，MIT Press 页面 403，应按超时标注。Morfessor 2.0（ACL E14-2006，页面 200）可选作形态分割补充。

## 4. 研究前沿（2024–2026，核验日期 2026-12-23）

| 主题 | 代表工作（年份/状态） | 主要贡献 | 开放问题 |
| --- | --- | --- | --- |
| `textclass` | `nlp-textclass-llm-2026`（Fröhlich et al., 2026；**KONVENS 2026 接收**，当前 sources 条目误标预印本） | GermEval 2026 德语攻击性语言检测：系统比较经典 ML、ModernGBERT-134M 与 Qwen2.5-14B few-shot，并做多数投票集成。 | 共享任务域外泛化、少样本提示成本/稳定性、类别不平衡与标注偏差；经典特征与编码器/decoder 的边界条件。 |
| `textclass` | `tfidf-bm25-kl-2026`（Silajev, 2026；预印本） | 证明常用 TF-IDF 与带 +1 IDF 修正的 BM25 都可写成两个概率模型间的精确 KL 散度，给出统一概率解释。 | 推导能否推广到字段权重/查询扩展/学习型稀疏检索；KL 解释是否带来校准或新估计器；与稠密检索的理论对照。 |
| `textclass` | `bm25-scale-2026`（Wang et al., 2026；预印本） | 固定问题与相关/对抗文档，在 28 档嵌套语料（约 450 倍规模）上控制比较 BM25、稠密、图与 Agentic RAG 的准确率—token—延迟缩放；标题结论强调 BM25 在大规模下仍具竞争力。 | 单一 reader/judge 与领域限制；混合检索/重排的缩放；跨语言与真实噪声语料；成本—质量口径的可复现性。 |
| `formal` | `illusion-state-ssm-2024`（Merrill, Petty, Sabharwal, 2024；**ICML 2024 同行评议**） | 从形式语言/状态跟踪角度证明 SSM 的表达力限制与 Transformer 类似，否定“RNN 类结构天然更强状态跟踪”的直觉。 | 与 CoT/外部记忆结合后的表达力、实际精度/深度假设、效率与状态跟踪的权衡；和 `core.arch.theory` 的表达力主线衔接。 |
| `formal` | `formal-lang-bench-2026`（DuSell et al., 2026；预印本，已有） | 针对理论工作依赖硬注意力/简化假设、实证只测少量手工语言的问题，系统基准评测未简化神经网络在形式语言类上的表现。 | 语言类覆盖、训练/长度泛化、架构与解码方式交互、与 Chomsky 层级理论预测的偏差。 |
| `formal` | `imperfective-paradox-2026`（Ma, Miyao, 2026；**ACL 2026 同行评议**） | 用 ImperfectiveNLI 诊断 LLM 对事件组合语义（进行体悖论）的理解，发现系统性目的论偏置：模型误把目标导向事件推断为已完成。 | 跨语言/更大语义现象覆盖、模型规模与训练数据影响、形式语义评测与表面启发式的区分。 |
| `lm` | `incontext-ngram-2025`（Varre, Yüce, Flammarion, 2025；**ICML 2025 同行评议**） | 研究 Transformer 在 in-context n-gram 预测的损失景观，给出参数构型为驻点的充分条件并构造 near-stationary 解，解释训练平台期/阶段式学习。 | 简化模型外推到真实规模与自然语言；与归纳头/上下文学习电路的关系；优化动力学与经典 n-gram 估计的定量对照。 |
| `lm` | `unigram-surprisal-2026`（Hopton et al., 2026；预印本） | 指出上下文 surprisal 来自神经 LM、unigram surprisal 来自独立语料计数会割裂概率关系；提出同一 LM 下的 Monte Carlo/边缘化估计，并发现预测贡献改变。 | 估计器方差/偏差、跨语言与跨模型稳健性、频率与上下文 surprisal 的相对解释力；对困惑度/评估指标的启示。 |
| `words` | `subword-compositionality-2025`（Peng, Chai, Søgaard, 2025；**EMNLP 2025 Main 同行评议**） | 研究 LLM 如何把子词表示组合为词级/语义表示，检验子词组合性能力与边界。 | 不同分词器/语言的泛化、形态丰富语言的子词组合、与上下文表示/词义消歧的关系。 |
| `tasks` | `soft-metrics-2026`（Zouhar et al., 2026；预印本） | 用期望 n-gram 计数把 ChrF、BLEU、ROUGE 变为连续可微的 soft 指标，便于梯度分析/优化与误差诊断。 | 与人类判断相关性、跨语言/低资源可靠性、用于训练时的偏差与退化、与 LLM-as-judge 的互补。 |
| `tasks` | `benchleaking-2026`（Qin et al., 2026；预印本） | 记录基准测试样本泄漏从后训练蔓延到预训练基座模型的现象，区分 benchleaking 与 benchmaxxing，强调分数可能反映记忆而非能力。 | 可审计的泄漏检测、污染抗性评测、动态/私有测试集、报告规范与模型发布治理。 |

说明：2026 年条目均为核验日可检索到的最新预印本/会议论文（会议录用以 arXiv comment 为准）；未标注同行评议者不得写成定论。另已核验但未列入 JSON 配额的候选：`2612.33457`（Should We Let the LLM Decide? 编码器-解码器桥接诊断 LLM 文本分类先验偏差，预印本）、`2611.16843`（Shortcuts or Memorisation? 重访 GLUE/AAN 扰动实验，预印本）、`2612.24258`（Parallel Decision Probes 序列标注，预印本）。

## 5. 对 `taxonomy-draft.md`（及当前已落盘结构）的修改建议

1. **`fnd.nlp.textclass`**：保留 4 单元；标题改为“文本表示、主题模型与经典分类”；把 `app.rag.retrieval`（无效 ID）改为 `app.rag.ir`，并加 `core.token.algorithms`、`fnd.nlp.tasks` 到 `related`；`requires` 建议为 `fnd.math.linear`、`fnd.math.probability`（或保留 `fnd.nlp.lm` 但将其放 `related`，避免把概率基础延后）；`tfidf-bm25` 的倒排索引/查询处理移给 `app.rag.ir`，使二者成为“理论推导 vs 系统评估”分工。
2. **`fnd.nlp.formal`**：保留主题，拆 `dependency-semantics` 为 `dependency`、`semantics` 两单元（共 5 单元）；`related` 增加 `fnd.eng.algorithms`、`core.arch.theory`；`automata` 补 `mohri-1997-fst`，并修正 `hopcroft-ullman-1979` 来源元数据（或替换为 Kozen 1997）；`grammar/automata` 避免宣称“形式语言等于自然语言”，明确 NLP 动机（形态、句法、语义组合、解析复杂度）。
3. **`fnd.nlp.lm.neural`**：改名为“神经语言模型：NPLM 与 RNN LM”；收窄第 5 个 keypoint 为过渡并引用 `core.token.repr` / `core.pretrain.objective`；补 `mikolov-2010-rnnlm`、`zaremba-2014-rnn-reg`、`jozefowicz-2016-limits`，必要时加 `peters-2018-elmo`；把 `mackay-itila` 仅保留为困惑度/信息论背景。
4. **`fnd.nlp.words.subword`**：标题改为“子词与形态感知词表示（fastText）”；删除/移出 BPE、WordPiece、Unigram、SentencePiece、子词正则的**主责 keypoints**（改为一句“分词算法见 `core.token.algorithms`”），补 `botha-blunsom-2014-morph`、`mielke-2021-tokenization`；保留 fastText 字符 n-gram、形态/OOV、组合性与评估。
5. **原 5 主题的同步修改**：`lm.ngram-mle` 修正 PPL；`lm.hmm-viterbi` 补 EM/参数估计；`lm.crf-neural-tagging` 补 BiLSTM–CRF；`words.word2vec` / `negative-sampling` 按 1.1 修正并移 OOV；`words.distributional-pmi` 去 LSA；`seq2seq.lstm-gru` 补 LSTM 原始来源；`seq2seq.encoder-decoder` 去 BLEU；`tasks.parsing-coref` 去 CKY；`tasks.qa-understanding` 补 SuperGLUE/SQuAD 2.0 与污染措辞；`linguistics.corpora-annotation` 修正 kappa 口径。
6. **先修/复核与来源**：更新 `slp3`（年度 2024→2026，注明新增第 4/11/19/20 章）、`fasttext-2016`（URL 改 ACL Q17-1010，保持 TACL 2017、同行评议）、`nlp-textclass-llm-2026`（改为 KONVENS 2026 同行评议）、`hofmann-1999-plsa`（注明 PLSI/pLSA 同源，或补 arXiv:1301.6705 UAI 版）；`app.rag.ir.requires` 增加 `fnd.nlp.textclass`（或 `fnd.nlp.textclass.tfidf-bm25` 所属主题）；`core.arch.theory` 与 `formal` 的 expressivity 前沿互相引用而不重复单元。同步更新 `storylines.json` 的“经典 NLP/统计学习”阶段节点与 `outcomes/frontier` 字段。

## 6. 建议加入 `sources.json` 的条目与引用归属

当前 `sources.json` 已有经典条目 `slp3`、`salton-buckley-1988`、`deerwester-1990-lsa`、`hofmann-1999-plsa`、`blei-2003-lda`、`mccallum-nigam-1998`、`joachims-1998-svm`、`bm25-2009`、`esl`、`manning-schutze-1999`、`chomsky-1956`、`hopcroft-ullman-1979`、`klein-manning-2003`、`kubler-2009-dependency`、`steedman-2000`、`montague-1970`、`heim-kratzer-1998`、`bengio-2003`、`fasttext-2016`、`nlp-textclass-llm-2026`、`formal-lang-bench-2026`，请直接复用并修正上述元数据。**下列 17 条为当前 `sources.json` 尚无、建议新增的条目**（经典来源 8 条 + 前沿 9 条；未重复已有条目，总数 ≤25）。引用归属：`mikolov-2010-rnnlm`/`zaremba-2014-rnn-reg`/`jozefowicz-2016-limits`→`fnd.nlp.lm.neural`；`peters-2018-elmo`→`fnd.nlp.words.glove-contextual`（并桥接 `lm.neural`）；`botha-blunsom-2014-morph`/`mielke-2021-tokenization`→`fnd.nlp.words.subword`；`kozen-1997-automata`/`mohri-1997-fst`→`fnd.nlp.formal.grammar` 与 `fnd.nlp.formal.automata`；`tfidf-bm25-kl-2026`→`textclass.tfidf-bm25`；`bm25-scale-2026`→`textclass.tfidf-bm25`（交叉 `app.rag.ir`）；`illusion-state-ssm-2024`→`formal.automata`（交叉 `core.arch.theory.expressivity`）；`imperfective-paradox-2026`→`formal.semantics`；`incontext-ngram-2025`→`lm.ngram-mle`/`lm.neural`；`unigram-surprisal-2026`→`lm` 评估（交叉 `linguistics.levels-ambiguity`）；`subword-compositionality-2025`→`words.subword`；`soft-metrics-2026`→`tasks.mt-summarization`（交叉 `ev.eval.generation`）；`benchleaking-2026`→`tasks.qa-understanding`（交叉 `ev.eval.dynamic`）。已有前沿 `nlp-textclass-llm-2026`→`textclass.nb-linear`/`tasks.classification-tagging`，`formal-lang-bench-2026`→`formal.grammar`/`formal.automata`。

```json
[
  {
    "id": "kozen-1997-automata",
    "title": "Automata and Computability",
    "authors": "Dexter C. Kozen",
    "org": "Cornell University",
    "year": 1997,
    "type": "book",
    "venue": "Springer (Undergraduate Texts in Computer Science)",
    "url": "https://link.springer.com/book/10.1007/978-1-4612-1844-9",
    "note": "教材；自动机、可计算性与形式语言经典导论（Springer 页面 200，题名核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "mohri-1997-fst",
    "title": "Finite-State Transducers in Language and Speech Processing",
    "authors": "Mehryar Mohri",
    "org": "AT&T Labs",
    "year": 1997,
    "type": "paper",
    "venue": "Computational Linguistics 23(2)",
    "url": "https://aclanthology.org/J97-2003/",
    "note": "同行评议期刊；加权有限状态转导与语言/语音处理（ACL Anthology 页面 200，BibTeX 元数据核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "mikolov-2010-rnnlm",
    "title": "Recurrent neural network based language model",
    "authors": "Tomáš Mikolov, Martin Karafiát, Lukáš Burget, Jan Černocký, Sanjeev Khudanpur",
    "org": "Brno University of Technology",
    "year": 2010,
    "type": "paper",
    "venue": "Interspeech 2010",
    "url": "https://www.isca-archive.org/interspeech_2010/mikolov10_interspeech.html",
    "note": "同行评议会议；RNN 语言模型原始工作（ISCA 页面 200，元数据与 DOI 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "zaremba-2014-rnn-reg",
    "title": "Recurrent Neural Network Regularization",
    "authors": "Wojciech Zaremba, Ilya Sutskever, Oriol Vinyals",
    "org": "Google Brain / NYU",
    "year": 2014,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/1409.2329",
    "note": "预印本；LSTM 的 dropout 正则化与语言模型（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "jozefowicz-2016-limits",
    "title": "Exploring the Limits of Language Modeling",
    "authors": "Rafał Jozefowicz, Oriol Vinyals, Mike Schuster, Noam Shazeer, Yonghui Wu",
    "org": "Google Brain",
    "year": 2016,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/1602.02410",
    "note": "预印本；大规模 RNN 语言模型与词表/长程结构极限（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "peters-2018-elmo",
    "title": "Deep contextualized word representations",
    "authors": "Matthew E. Peters, Mark Neumann, Mohit Iyyer, Matt Gardner et al.",
    "org": "Allen Institute for AI",
    "year": 2018,
    "type": "paper",
    "venue": "NAACL 2018",
    "url": "https://arxiv.org/abs/1802.05365",
    "note": "同行评议（NAACL 2018）；ELMo 深层上下文词表示，补 words/lm 的上下文表示来源（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "botha-blunsom-2014-morph",
    "title": "Compositional Morphology for Word Representations and Language Modelling",
    "authors": "Jan A. Botha, Phil Blunsom",
    "org": "University of Oxford",
    "year": 2014,
    "type": "paper",
    "venue": "ICML 2014",
    "url": "https://proceedings.mlr.press/v32/botha14.html",
    "note": "同行评议会议；组合形态表示与对数双线性语言模型（PMLR 页面 200；arXiv:1405.4273 已核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "mielke-2021-tokenization",
    "title": "Between words and characters: A Brief History of Open-Vocabulary Modeling and Tokenization in NLP",
    "authors": "Sabrina J. Mielke et al.",
    "org": "Johns Hopkins University",
    "year": 2021,
    "type": "survey",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2112.10508",
    "note": "预印本综述；词/字符/子词开放词表建模与分词史，用于 words 与 core.token 边界（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "tfidf-bm25-kl-2026",
    "title": "TF-IDF and BM25 Are Exact KL Divergences",
    "authors": "Ivan Silajev",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2609.14016",
    "note": "预印本；TF-IDF 与 BM25 的精确 KL 散度解释（5 页，arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "bm25-scale-2026",
    "title": "BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms",
    "authors": "Pengyu Wang et al.",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2607.26497",
    "note": "预印本；28 档语料规模下 BM25/稠密/图/Agent RAG 的准确率—成本对比（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "illusion-state-ssm-2024",
    "title": "The Illusion of State in State-Space Models",
    "authors": "William Merrill, Jackson Petty, Ashish Sabharwal",
    "org": "",
    "year": 2024,
    "type": "paper",
    "venue": "ICML 2024",
    "url": "https://arxiv.org/abs/2404.08819",
    "note": "同行评议（ICML 2024）；状态空间模型的状态跟踪与形式语言表达力限制（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "imperfective-paradox-2026",
    "title": "The Imperfective Paradox in Large Language Models",
    "authors": "Bolei Ma, Yusuke Miyao",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "ACL 2026",
    "url": "https://arxiv.org/abs/2601.09373",
    "note": "同行评议（ACL 2026）；事件组合语义的 ImperfectiveNLI 诊断与目的论偏置（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "incontext-ngram-2025",
    "title": "Learning In-context n-grams with Transformers: Sub-n-grams Are Near-stationary Points",
    "authors": "Aditya Varre, Gizem Yüce, Nicolas Flammarion",
    "org": "",
    "year": 2025,
    "type": "paper",
    "venue": "ICML 2025",
    "url": "https://arxiv.org/abs/2508.12837",
    "note": "同行评议（ICML 2025）；Transformer 上下文 n-gram 损失的近驻点结构（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "unigram-surprisal-2026",
    "title": "Revisiting the Estimation of Unigram Surprisal in Computational Psycholinguistics",
    "authors": "Zachary Hopton et al.",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2610.18414",
    "note": "预印本；unigram/contextual surprisal 统一估计与心理语言学评估重审（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "subword-compositionality-2025",
    "title": "Understanding Subword Compositionality of Large Language Models",
    "authors": "Qiwei Peng, Yekun Chai, Anders Søgaard",
    "org": "",
    "year": 2025,
    "type": "paper",
    "venue": "EMNLP 2025",
    "url": "https://arxiv.org/abs/2508.17953",
    "note": "同行评议（EMNLP 2025 Main）；LLM 子词表示组合能力（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "soft-metrics-2026",
    "title": "Soft Metrics: Continuous Relaxations of ChrF, BLEU, and ROUGE",
    "authors": "Vilém Zouhar et al.",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2612.34587",
    "note": "预印本；ChrF/BLEU/ROUGE 的连续松弛与可微性（arXiv API 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "benchleaking-2026",
    "title": "Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models",
    "authors": "Yiwei Qin et al.",
    "org": "",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2611.21315",
    "note": "预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验）",
    "verified": "2026-12-23"
  }
]
```
