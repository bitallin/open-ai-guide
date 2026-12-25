# 写作简报 · 稠密检索与表示

- 主题 ID：`app.rag.dense`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/dense.md`
- 单元目录：`src/content/handbook/apps/rag/dense/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.representation, core.arch.attention, app.rag.ir
- 相关主题：app.rag.ann, app.rag.rerank, core.mm.alignment
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

稠密检索用神经编码器把查询与文档映射到低维向量空间，以相似度检索；从 DPR、REALM 到 ColBERT 与对比学习训练，重点是表示能力、负例构造与效率。

## 本模块知识单元（按顺序写独立文件）

### 1. 双塔编码器与向量相似度（`app.rag.dense.biencoder`）
- 文件：`src/content/handbook/apps/rag/dense/biencoder.md`
- order：1
- 摘要：双塔（bi-encoder）分别编码查询与文档，离线预计算文档向量，在线只需编码查询并做最大内积检索。
- 必须覆盖的要点：
  - 查询塔与文档塔独立编码，文档向量可离线索引，在线延迟低
  - 训练目标通常是批内负例的对比损失，正例来自标注或弱监督
  - 表示维度、归一化与温度系数影响相似度分布与训练稳定性
  - 双塔交互只发生在向量层，细粒度匹配能力弱于交叉编码器
  - 现代嵌入模型（如 BGE-M3、Qwen3-Embedding）支持多语言、多粒度与指令/任务前缀，选型需看 MTEB 与领域基准
- 绑定来源 ID：dpr-2020、sentence-bert-2019、m3-embedding-2024、qwen3-embedding-2025

### 2. DPR 与开放域问答检索（`app.rag.dense.dpr`）
- 文件：`src/content/handbook/apps/rag/dense/dpr.md`
- order：2
- 摘要：DPR 用问题-段落对训练双塔编码器，以批内负例对比学习，在开放域问答中大幅超越 BM25 的段落召回。
- 必须覆盖的要点：
  - 训练数据来自问答对的正段落与随机段落负例
  - 批内负例提高训练效率，但缺少困难负例，易过拟合简单负例
  - BM25 负例采样与困难负例挖掘是提升 DPR 的关键
  - 检索器与阅读器解耦，可按召回率与下游 QA 指标分别评估
  - 双塔依赖三元组与困难负例；域外与推理密集型查询（BRIGHT）仍是薄弱场景
- 绑定来源 ID：dpr-2020、ance-2020、rag-survey-2024、bright-2024

### 3. REALM 与端到端检索增强预训练（`app.rag.dense.realm`）
- 文件：`src/content/handbook/apps/rag/dense/realm.md`
- order：3
- 摘要：REALM 将文档检索作为可训练模块嵌入语言模型预训练，通过检索-预测目标学习何时检索以及检索什么。
- 必须覆盖的要点：
  - 把检索建模为潜在变量，用边际似然对检索器与生成器联合优化
  - 检索结果作为上下文输入掩码语言模型，促进知识密集型任务
  - 非可微检索需 REINFORCE 或近似梯度，训练不稳定且成本高
  - 后续 RAG 等转向“预训练检索器 + 条件生成器”的较简单范式
  - 端到端检索增强预训练需刷新索引并承担训练成本；2024 后主流转向推理期 RAG 与轻量适配
- 绑定来源 ID：realm-2020、rag-2020、rag-survey-2024

### 4. ColBERT 与后期交互（`app.rag.dense.colbert`）
- 文件：`src/content/handbook/apps/rag/dense/colbert.md`
- order：4
- 摘要：ColBERT 为查询与文档的每个 token 保留向量，用 MaxSim 计算细粒度后期交互，在效果与延迟间取得折中。
- 必须覆盖的要点：
  - 查询与文档均编码为 token 级向量，相关性由查询词 MaxSim 聚合
  - 后期交互保留词级匹配信号，优于单向量双塔但存储更大
  - ColBERTv2 引入残差压缩与去噪监督，降低索引体积与训练噪声
  - 工程实现需要多向量索引与剪枝策略控制延迟
  - 后期交互保留 token 级多向量，以索引与存储换精度；ColPali 将同思路扩展到页面图像检索
- 绑定来源 ID：colbert-2020、colbertv2-2021、colpali-2024、late-chunking-2024

### 5. 对比学习、负例与嵌入模型（`app.rag.dense.training`）
- 文件：`src/content/handbook/apps/rag/dense/training.md`
- order：5
- 摘要：稠密检索训练的核心是对比学习与负例分布；无监督对比、弱监督预训练与困难负例挖掘共同决定表示质量。
- 必须覆盖的要点：
  - InfoNCE 目标拉近正例、推远负例，批大小与负例构造影响显著
  - 困难负例提升区分度，但假负例与噪声标签会误导模型
  - Contriever、E5、OpenAI CPT 用大规模对比预训练提升零样本检索
  - 通用嵌入基准 MTEB 与 BEIR 用于比较模型迁移性与鲁棒性
  - 合成数据、困难负例、多任务蒸馏与指令微调是 2024–2025 嵌入训练主线，需同时评估检索任务与领域分布
- 绑定来源 ID：contriever-2021、mteb-2022、qwen3-embedding-2025、m3-embedding-2024、e5-2022、openai-cpt-2022

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dpr-2020` · paper · 2020 · Dense Passage Retrieval for Open-Domain Question Answering — Karpukhin et al.；同行评议；DPR 双塔稠密检索 https://arxiv.org/abs/2004.04906
- `realm-2020` · paper · 2020 · REALM: Retrieval-Augmented Language Model Pre-Training — Guu et al.；同行评议；端到端检索增强预训练 https://arxiv.org/abs/2002.08909
- `colbert-2020` · paper · 2020 · ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT — Khattab, Zaharia；同行评议；后期交互多向量检索 https://arxiv.org/abs/2004.12832
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2
- `qwen3-embedding-2025` · paper · 2025 · Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models — Yanzhao Zhang, Mingxin Li, Dingkun Long et al.；预印本/技术报告；嵌入与重排模型 https://arxiv.org/abs/2506.05176v3
- `bright-2024` · paper · 2025 · BRIGHT: A Realistic and Challenging Benchmark for Reasoning-Intensive Retrieval — Hongjin Su, Howard Yen, Mengzhou Xia et al.；同行评议（ICLR 2025 Spotlight；arXiv 2024）；推理密集型检索基准 https://arxiv.org/abs/2407.12883v4

单元绑定来源：
- `ance-2020` · paper · 2020 · Approximate Nearest Neighbor Negative Contrastive Learning for Dense Text Retrieval — Xiong et al.；同行评议；ANCE 困难负例与异步索引刷新 https://arxiv.org/abs/2007.00808
- `bright-2024` · paper · 2025 · BRIGHT: A Realistic and Challenging Benchmark for Reasoning-Intensive Retrieval — Hongjin Su, Howard Yen, Mengzhou Xia et al.；同行评议（ICLR 2025 Spotlight；arXiv 2024）；推理密集型检索基准 https://arxiv.org/abs/2407.12883v4
- `colbert-2020` · paper · 2020 · ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT — Khattab, Zaharia；同行评议；后期交互多向量检索 https://arxiv.org/abs/2004.12832
- `colbertv2-2021` · paper · 2021 · ColBERTv2: Effective and Efficient Retrieval via Lightweight Late Interaction — Santhanam et al.；同行评议；残差压缩与去噪监督 https://arxiv.org/abs/2112.01488
- `colpali-2024` · paper · 2024 · ColPali: Efficient Document Retrieval with Vision Language Models — Faysse et al.；同行评议；页面图像多向量检索 https://arxiv.org/abs/2407.01449
- `contriever-2021` · paper · 2021 · Unsupervised Dense Information Retrieval with Contrastive Learning — Izacard et al.；同行评议；无监督对比稠密检索 https://arxiv.org/abs/2112.09118
- `dpr-2020` · paper · 2020 · Dense Passage Retrieval for Open-Domain Question Answering — Karpukhin et al.；同行评议；DPR 双塔稠密检索 https://arxiv.org/abs/2004.04906
- `e5-2022` · paper · 2022 · Text Embeddings by Weakly-Supervised Contrastive Pre-training — Liang Wang, Nan Yang, Xiaolong Huang et al.；预印本；弱监督对比预训练文本嵌入 E5 https://arxiv.org/abs/2212.03533v2
- `late-chunking-2024` · paper · 2024 · Late Chunking: Contextual Chunk Embeddings Using Long-Context Embedding Models — Günther et al.；预印本；先编码全文再池化的晚分块 https://arxiv.org/abs/2409.04701
- `m3-embedding-2024` · paper · 2024 · M3-Embedding: Multi-Linguality, Multi-Functionality, Multi-Granularity Text Embeddings Through Self-Knowledge Distillation — Jianlv Chen, Shitao Xiao, Peitian Zhang et al.；同行评议（ACL Findings 2024）；多语言多粒度多功能嵌入与自知识蒸馏 https://arxiv.org/abs/2402.03216v5
- `mteb-2022` · paper · 2022 · MTEB: Massive Text Embedding Benchmark — Muennighoff et al.；同行评议；大规模文本嵌入多任务基准 https://arxiv.org/abs/2210.07316
- `openai-cpt-2022` · paper · 2022 · Text and Code Embeddings by Contrastive Pre-Training — Arvind Neelakantan, Tao Xu, Raul Puri et al.；预印本；文本与代码对比预训练嵌入（OpenAI CPT） https://arxiv.org/abs/2201.10005v1
- `qwen3-embedding-2025` · paper · 2025 · Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models — Yanzhao Zhang, Mingxin Li, Dingkun Long et al.；预印本/技术报告；嵌入与重排模型 https://arxiv.org/abs/2506.05176v3
- `rag-2020` · paper · 2020 · Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks — Lewis et al.；同行评议；RAG 原始论文 https://arxiv.org/abs/2005.11401
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2
- `realm-2020` · paper · 2020 · REALM: Retrieval-Augmented Language Model Pre-Training — Guu et al.；同行评议；端到端检索增强预训练 https://arxiv.org/abs/2002.08909
- `sentence-bert-2019` · paper · 2019 · Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks — Reimers, Gurevych；同行评议；孪生编码器与交叉编码器对比 https://arxiv.org/abs/1908.10084

## 技术演进上下文

- 阶段「问题背景」：信息检索长期服务搜索与问答，倒排索引与 BM25 提供可扩展的词项匹配与可解释打分；知识密集型 NLP 任务则受限于模型参数记忆，需要外部知识来回答长尾问题并降低幻觉。（局限：纯词项匹配对同义改写和语义查询不敏感，静态参数知识难以更新、无法追溯来源，也容易编造事实。）
- 阶段「理论基础」：概率相关性模型与向量空间模型奠定打分和评估基础；DPR、REALM 用双塔把检索变成可学习的向量表示，对比学习、困难负例与后期交互扩展了语义匹配能力。（局限：双塔缺少词级交互且依赖标注与负例质量，表示对领域漂移和长尾实体敏感。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：进阶 · 多模态检索与长文档
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 稠密检索、索引与混合检索
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
