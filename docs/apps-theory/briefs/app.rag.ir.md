# 写作简报 · 信息检索基础

- 主题 ID：`app.rag.ir`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/ir.md`
- 单元目录：`src/content/handbook/apps/rag/ir/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.nlp.words, fnd.ml.statistics
- 相关主题：app.rag.dense, ev.eval.rag
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

信息检索研究如何从大规模文档集合中按查询相关性返回结果；从布尔与向量空间模型、BM25 到语言模型与学习排序，其评估体系（TREC、nDCG、MRR）是整个 RAG 的基础语言。

## 本模块知识单元（按顺序写独立文件）

### 1. 检索任务、倒排索引与查询模型（`app.rag.ir.foundations`）
- 文件：`src/content/handbook/apps/rag/ir/foundations.md`
- order：1
- 摘要：信息检索把文档集组织为可查询结构，倒排索引记录词项到文档列表的映射，并通过查询模型把用户需求转成匹配条件。
- 必须覆盖的要点：
  - 倒排表由词项词典与倒排记录表组成，记录文档 ID、词频与位置
  - 布尔模型与短语/邻近查询依赖位置信息，表达精确但缺乏相关性排序
  - 索引构建需分词、归一化、停用词与词干处理，语言差异影响召回
  - 查询处理器负责分词、扩展与操作符解析，把用户查询转为检索表达式
- 绑定来源 ID：ir-book、trec、cs276、trec-rag

### 2. 向量空间模型、TF-IDF 与相似度（`app.rag.ir.tfidf`）
- 文件：`src/content/handbook/apps/rag/ir/tfidf.md`
- order：2
- 摘要：向量空间模型把文档和查询表示为词项权重向量，TF-IDF 用词频与逆文档频率衡量词项区分度，再以余弦相似度排序。
- 必须覆盖的要点：
  - TF-IDF 权重随词项在文档中出现次数上升、随语料文档频率下降
  - 余弦相似度对向量长度归一化，便于跨长度文档比较
  - 向量空间假设词项独立，难以表达同义、词序与否定关系
  - 稀疏向量可扩展到字段加权与词项邻近度，但维度随词表增长
  - TF-IDF 与向量空间模型是稀疏/稠密检索的共同语言，但不建模长度归一与词频饱和，常作为强基线对照
- 绑定来源 ID：ir-book、sparse-dense-2021、cs276、bm25-scale-2026

### 3. BM25 概率相关性框架（`app.rag.ir.bm25`）
- 文件：`src/content/handbook/apps/rag/ir/bm25.md`
- order：3
- 摘要：BM25 从概率相关性模型出发，对查询词项的词频饱和与文档长度归一化建模，是稀疏检索的强基线。
- 必须覆盖的要点：
  - 打分对词频采用饱和函数，避免高频词无限线性加分
  - 参数 k1 控制词频饱和速度，b 控制文档长度归一化强度
  - 查询词项权重由 IDF 决定，可结合字段权重与词项邻近度扩展
  - BM25 在零样本与领域外场景仍是强基线，常与稠密检索融合
  - BM25 的 $k_1$、$b$ 与 IDF 处理词频饱和与长度归一；2026 年预印本在大规模 RAG 对比中发现强稀疏基线仍具竞争力，条件依赖语料与嵌入模型
- 绑定来源 ID：bm25-2009、beir-2021、bm25-scale-2026、cs276

### 4. 相关性评估、TREC 与指标（`app.rag.ir.eval`）
- 文件：`src/content/handbook/apps/rag/ir/eval.md`
- order：4
- 摘要：IR 评估依赖人工相关性判断与测试集合，TREC 建立可对比的评测传统，常用指标包括 P@k、MAP、MRR 与 nDCG。
- 必须覆盖的要点：
  - TREC 以主题、文档集与相关性判断池构建可复现的评测任务
  - nDCG 按位置折损增益并支持分级相关性，适合排序质量评估
  - MRR 关注首个相关结果，适合问答与导航型检索
  - 判断池不完整会造成指标偏差，需用多层池与统计显著性检验
  - 离线相关性指标（nDCG/MRR）与端到端生成收益不总一致，需用 eRAG 等下游效用评估检索质量
- 绑定来源 ID：trec、ir-book、cs276、erag-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `bm25-2009` · survey · 2009 · The Probabilistic Relevance Framework: BM25 and Beyond — Robertson, Zaragoza；综述/专著章节；BM25 概率相关性框架 https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf
- `trec` · project · 2025 · Text REtrieval Conference (TREC) — NIST；评测会议官方站点；检索评测传统与测试集合 https://trec.nist.gov/
- `beir-2021` · paper · 2021 · BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models — Thakur et al.；同行评议；零样本检索基准 https://arxiv.org/abs/2104.08663
- `cs276` · course · 2025 · CS 276: Information Retrieval and Web Search — Stanford CS276；课程；信息检索、索引、排序与评估 https://web.stanford.edu/class/cs276/
- `bm25-scale-2026` · paper · 2026 · BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms — Pengyu Wang et al.；预印本；28 档语料规模下 BM25/稠密/图/Agent RAG 的准确率—成本对比（arXiv API 核验） https://arxiv.org/abs/2607.26497
- `cmu-anlp-2025` · course · 2025 · CMU Advanced NLP (Spring 2025) — CMU L3 Lab；课程；大语言模型、检索、对齐与应用前沿 https://cmu-l3.github.io/anlp-spring2025/

单元绑定来源：
- `beir-2021` · paper · 2021 · BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models — Thakur et al.；同行评议；零样本检索基准 https://arxiv.org/abs/2104.08663
- `bm25-2009` · survey · 2009 · The Probabilistic Relevance Framework: BM25 and Beyond — Robertson, Zaragoza；综述/专著章节；BM25 概率相关性框架 https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf
- `bm25-scale-2026` · paper · 2026 · BM25 Wins at Scale: A Scaling Study of Retrieval-Augmented Generation Paradigms — Pengyu Wang et al.；预印本；28 档语料规模下 BM25/稠密/图/Agent RAG 的准确率—成本对比（arXiv API 核验） https://arxiv.org/abs/2607.26497
- `cs276` · course · 2025 · CS 276: Information Retrieval and Web Search — Stanford CS276；课程；信息检索、索引、排序与评估 https://web.stanford.edu/class/cs276/
- `erag-2024` · paper · 2024 · Evaluating Retrieval Quality in Retrieval-Augmented Generation — Salemi, Zamani；同行评议；端到端检索质量评估 eRAG https://arxiv.org/abs/2404.13781
- `ir-book` · book · 2008 · Introduction to Information Retrieval — Manning, Raghavan, Schütze；教材；检索模型与评估经典（站点在本地网络不可达，未做 curl 核验） https://nlp.stanford.edu/IR-book/
- `sparse-dense-2021` · paper · 2021 · Sparse, Dense, and Attentional Representations for Text Retrieval — Lin et al.；同行评议；稀疏/稠密/注意力检索对比 https://arxiv.org/abs/2005.00181
- `trec` · project · 2025 · Text REtrieval Conference (TREC) — NIST；评测会议官方站点；检索评测传统与测试集合 https://trec.nist.gov/
- `trec-rag` · project · 2024 · TREC 2024 Retrieval-Augmented Generation (RAG) Track — NIST / TREC RAG organizers；评测项目；RAG 共享任务与评估口径 https://trec-rag.github.io/

## 技术演进上下文

- 阶段「问题背景」：信息检索长期服务搜索与问答，倒排索引与 BM25 提供可扩展的词项匹配与可解释打分；知识密集型 NLP 任务则受限于模型参数记忆，需要外部知识来回答长尾问题并降低幻觉。（局限：纯词项匹配对同义改写和语义查询不敏感，静态参数知识难以更新、无法追溯来源，也容易编造事实。）
- 阶段「理论基础」：概率相关性模型与向量空间模型奠定打分和评估基础；DPR、REALM 用双塔把检索变成可学习的向量表示，对比学习、困难负例与后期交互扩展了语义匹配能力。（局限：双塔缺少词级交互且依赖标注与负例质量，表示对领域漂移和长尾实体敏感。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 检索理论与文本表示
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
