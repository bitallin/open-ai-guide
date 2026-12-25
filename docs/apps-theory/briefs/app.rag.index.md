# 写作简报 · 文档解析、分块与索引

- 主题 ID：`app.rag.index`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/index.md`
- 单元目录：`src/content/handbook/apps/rag/index/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.ir
- 相关主题：app.rag.ann, app.rag.multimodal, app.rag.production
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

索引管线把异构原始文档解析为文本、表格与图像，按语义边界切分为可检索单元，并附元数据与向量；分块粒度、上下文保留与增量更新直接决定召回质量。

## 本模块知识单元（按顺序写独立文件）

### 1. 文档解析与版面结构（`app.rag.index.parsing`）
- 文件：`src/content/handbook/apps/rag/index/parsing.md`
- order：1
- 摘要：解析阶段把 PDF、网页、扫描件与表格转成结构化文本，版面分析、OCR 与阅读顺序恢复决定后续检索单元是否可用。
- 必须覆盖的要点：
  - PDF 文本层、表格、脚注与图表需分别提取并保留结构关系
  - 扫描件依赖 OCR，版面模型可恢复标题层级、分栏与阅读顺序
  - Docling 与 Nougat 等工具输出结构化 Markdown/JSON，便于切分与引用
  - 解析错误会向下游传播，需抽检字符准确率与结构完整性
- 绑定来源 ID：docling-2024、nougat-2023、mmrag-survey-2025

### 2. 分块策略与粒度（`app.rag.index.chunking`）
- 文件：`src/content/handbook/apps/rag/index/chunking.md`
- order：2
- 摘要：分块把长文档切成可索引单元，需在语义完整、长度限制与检索精度间平衡；固定长度、递归切分与语义切分各有代价。
- 必须覆盖的要点：
  - 固定 token 长度简单高效，但易切断句子与论证，需重叠窗口缓解
  - 按标题、段落与句子边界递归切分，保留结构层级与最小语义单元
  - 小块利于精确匹配但上下文不足，大块上下文完整但噪声更多
  - 命题级切分以原子事实为单位，可提升细粒度事实检索
- 绑定来源 ID：dense-x-2023、anthropic-contextual-retrieval

### 3. 上下文增强、父子块与晚分块（`app.rag.index.contextual`）
- 文件：`src/content/handbook/apps/rag/index/contextual.md`
- order：3
- 摘要：单纯嵌入孤立片段会丢失文档语境；上下文前缀、小到大检索与晚分块在索引或检索时补回上下文。
- 必须覆盖的要点：
  - 为每个块生成简短文档上下文前缀再嵌入，可减少指代与背景缺失
  - 父子块索引小块用于匹配、返回大块用于生成，兼顾精度与完整性
  - Late Chunking 先用长上下文编码器处理全文再池化，保留跨块语义
  - 上下文增强会增加索引成本与存储，需评估收益是否覆盖开销
- 绑定来源 ID：anthropic-contextual-retrieval、late-chunking-2024

### 4. 元数据、多字段索引与增量更新（`app.rag.index.metadata`）
- 文件：`src/content/handbook/apps/rag/index/metadata.md`
- order：4
- 摘要：索引不止向量：标题、来源、时间、权限、实体与版本等元数据支撑过滤、排序与治理，并决定增量更新与删除传播。
- 必须覆盖的要点：
  - 为块存储 doc_id、章节路径、时间戳、语言、权限标签与内容哈希
  - 元数据过滤可在检索前缩小候选集，降低跨租户与过期内容风险
  - 增量索引依据哈希与版本只重算变更块，减少重嵌入成本
  - 文档删除与权限变更必须级联到块、向量与缓存，否则造成泄露
- 绑定来源 ID：pinecone-index-docs、pinecone-delete-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `docling-2024` · paper · 2024 · Docling Technical Report — Auer et al.；技术报告；文档版面解析工具 https://arxiv.org/abs/2408.09869
- `dense-x-2023` · paper · 2023 · Dense X Retrieval: What Retrieval Granularity Should We Use? — Chen et al.；同行评议；命题级检索单元 https://arxiv.org/abs/2312.06648
- `anthropic-contextual-retrieval` · blog · 2024 · Introducing Contextual Retrieval — Anthropic；工程博客（一手）；上下文前缀与 BM25/向量混合检索 https://www.anthropic.com/news/contextual-retrieval

单元绑定来源：
- `anthropic-contextual-retrieval` · blog · 2024 · Introducing Contextual Retrieval — Anthropic；工程博客（一手）；上下文前缀与 BM25/向量混合检索 https://www.anthropic.com/news/contextual-retrieval
- `dense-x-2023` · paper · 2023 · Dense X Retrieval: What Retrieval Granularity Should We Use? — Chen et al.；同行评议；命题级检索单元 https://arxiv.org/abs/2312.06648
- `docling-2024` · paper · 2024 · Docling Technical Report — Auer et al.；技术报告；文档版面解析工具 https://arxiv.org/abs/2408.09869
- `late-chunking-2024` · paper · 2024 · Late Chunking: Contextual Chunk Embeddings Using Long-Context Embedding Models — Günther et al.；预印本；先编码全文再池化的晚分块 https://arxiv.org/abs/2409.04701
- `mmrag-survey-2025` · survey · 2025 · A Survey of Multimodal Retrieval-Augmented Generation — Lang Mei, Siyu Mo, Zhihan Yang et al.；综述；多模态检索增强生成 https://arxiv.org/abs/2504.08748v1
- `nougat-2023` · paper · 2023 · Nougat: Neural Optical Understanding for Academic Documents — Blecher et al.；同行评议；学术 PDF 转 Markdown https://arxiv.org/abs/2308.13418
- `pinecone-delete-docs` · docs · 2025 · Delete data from an index — Pinecone；官方文档；向量删除与按元数据过滤删除 https://docs.pinecone.io/guides/data/delete-data
- `pinecone-index-docs` · docs · 2025 · Vector indexes and indexing overview — Pinecone；官方文档；向量索引、过滤与 namespace https://docs.pinecone.io/guides/index-data/indexing-overview

## 技术演进上下文

- 阶段「早期方法」：早期 RAG 采用切分-嵌入-向量召回-拼接生成的朴素管线，辅以 BM25 与简单重排；FiD 让生成器逐文档编码，REPLUG 适配黑盒模型，证明检索能改善知识密集任务。（局限：单次检索的噪声直接进入上下文，固定分块破坏语境，无法处理多跳与需要澄清的问题。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：进阶 · 多模态检索与长文档
- 推理优化工程师（`inference`）：进阶 · 应用侧性能预算
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 稠密检索、索引与混合检索
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
