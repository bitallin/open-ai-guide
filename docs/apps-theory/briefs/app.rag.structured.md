# 写作简报 · 图检索与结构化 RAG

- 主题 ID：`app.rag.structured`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/structured.md`
- 单元目录：`src/content/handbook/apps/rag/structured/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.arch
- 相关主题：app.rag.index, app.rag.agentic
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

结构化 RAG 把关系、层级与实体链接显式建模，利用知识图谱、图遍历或树状摘要处理多跳、全局与关系型问题，弥补扁平向量检索的结构缺失。

## 本模块知识单元（按顺序写独立文件）

### 1. 知识图谱与关系检索（`app.rag.structured.kg`）
- 文件：`src/content/handbook/apps/rag/structured/kg.md`
- order：1
- 摘要：知识图谱以实体和关系组织事实，图 RAG 通过子图检索、路径查询或三元组注入为模型提供显式结构证据。
- 必须覆盖的要点：
  - 从文本抽取实体-关系三元组并链接到图谱，可支持多跳推理
  - Think-on-Graph 让 LLM 在图上游走并交互式扩展证据路径
  - 图查询可用 Cypher 等语言精确表达结构条件与约束
  - 抽取噪声、别名消解与图谱覆盖率限制下游效果
  - 知识图谱检索可沿关系路径推理，但三元组抽取、实体链接与图更新是工程瓶颈
- 绑定来源 ID：graph-rag-survey-2024、think-on-graph-2023、lightrag-2024、graphrag-under-fire-2025

### 2. GraphRAG 与全局摘要（`app.rag.structured.graphrag`）
- 文件：`src/content/handbook/apps/rag/structured/graphrag.md`
- order：2
- 摘要：Microsoft GraphRAG 从语料抽取实体关系图，先构建社区摘要，再对全局性问题做分治汇总式回答。
- 必须覆盖的要点：
  - 索引阶段抽取实体、关系并做社区检测与分层摘要
  - 局部查询沿实体邻域扩展，全局查询用社区摘要回答概括性问题
  - 图构建与摘要成本高，适合相对静态、需要全局视角的语料
  - 图结构与向量、关键词检索可并存，按问题类型路由
  - GraphRAG 用实体-关系图与社区摘要支持全局问题，索引成本高、增量难，且对图投毒敏感（GraphRAG under Fire 2025）
- 绑定来源 ID：graphrag-2024、graphrag-repo、lightrag-2024、graphrag-under-fire-2025

### 3. 层级树与递归摘要（`app.rag.structured.tree`）
- 文件：`src/content/handbook/apps/rag/structured/tree.md`
- order：3
- 摘要：RAPTOR 等把长文档递归聚类并生成多级摘要树，使检索既能命中原文片段，也能命中高层抽象。
- 必须覆盖的要点：
  - 叶子为原始块，递归聚类后用 LLM 生成父节点摘要，形成树结构
  - 树检索可跨层匹配查询粒度，提升长文档整体理解问题
  - 摘要会压缩细节并可能失真，关键事实仍应回溯原文
  - 构建成本与更新复杂度高于平面索引，适合稳定长文档
  - 层级树（RAPTOR）与图记忆（HippoRAG 2）用多粒度抽象连接局部证据与全局问题，代价是构建与更新成本
- 绑定来源 ID：raptor-2024、hipporag-2024、hipporag2-2025

### 4. 表格、数据库与结构化查询（`app.rag.structured.rows`）
- 文件：`src/content/handbook/apps/rag/structured/rows.md`
- order：4
- 摘要：结构化 RAG 还包括对表格、数据库与 API 的检索：把自然语言问题转为 SQL、过滤条件或结构化查询，再组合结果生成。
- 必须覆盖的要点：
  - 先做 schema 检索与列语义匹配，再生成并校验 SQL，防止语法或越权
  - 表格可用行列摘要、嵌入与单元检索混合定位，保留表头与单位
  - 查询结果应附带来源、时间与聚合口径，便于审计
  - 结构化源与文档证据可融合，但需统一实体与时间语义
  - 表格与数据库问答需要 schema 链接、查询生成与结果校验，不能只把表格文本化
- 绑定来源 ID：rag-survey-2023、neo4j-genai-docs、rag-survey-2024、text2sql-survey-2024、spider2-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `graphrag-2024` · paper · 2024 · From Local to Global: A Graph RAG Approach to Query-Focused Summarization — Edge et al.；预印本；GraphRAG 社区摘要与全局查询 https://arxiv.org/abs/2404.16130
- `graph-rag-survey-2024` · survey · 2024 · Graph Retrieval-Augmented Generation: A Survey — Peng et al.；综述；图 RAG 架构与方法 https://arxiv.org/abs/2408.08921
- `raptor-2024` · paper · 2024 · RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval — Sarthi et al.；同行评议；递归聚类摘要树检索 https://arxiv.org/abs/2401.18059
- `lightrag-2024` · paper · 2024 · LightRAG: Simple and Fast Retrieval-Augmented Generation — Zirui Guo, Lianghao Xia, Yanhua Yu et al.；预印本；轻量图检索增强生成 https://arxiv.org/abs/2410.05779v3
- `hipporag2-2025` · paper · 2025 · From RAG to Memory: Non-Parametric Continual Learning for Large Language Models — Bernal Jiménez Gutiérrez, Yiheng Shu, Weijian Qi et al.；预印本；HippoRAG 2 与结构化记忆 https://arxiv.org/abs/2502.14802v2
- `graphrag-under-fire-2025` · paper · 2026 · GraphRAG under Fire — Jiacheng Liang, Yuhui Wang, Changjiang Li et al.；同行评议（IEEE S&P 2026；arXiv 2025）；GraphRAG 局部推理投毒与共享关系放大 https://arxiv.org/abs/2501.14050v4
- `text2sql-survey-2024` · paper · 2024 · A Survey of Text-to-SQL in the Era of LLMs: Where are we, and where are we going? — Xinyu Liu, Shuyu Shen, Boyan Li et al.；综述（预印本）；LLM 时代 Text-to-SQL 方法地图 https://arxiv.org/abs/2408.05109v7
- `spider2-2025` · paper · 2024 · Spider 2.0: Evaluating Language Models on Real-World Enterprise Text-to-SQL Workflows — Fangyu Lei, Jixuan Chen, Yuxiao Ye et al.；同行评议（ICLR 2025 Oral）；企业级 Text-to-SQL 工作流基准 https://arxiv.org/abs/2411.07763v2

单元绑定来源：
- `graph-rag-survey-2024` · survey · 2024 · Graph Retrieval-Augmented Generation: A Survey — Peng et al.；综述；图 RAG 架构与方法 https://arxiv.org/abs/2408.08921
- `graphrag-2024` · paper · 2024 · From Local to Global: A Graph RAG Approach to Query-Focused Summarization — Edge et al.；预印本；GraphRAG 社区摘要与全局查询 https://arxiv.org/abs/2404.16130
- `graphrag-repo` · project · 2024 · Microsoft GraphRAG repository — Microsoft Research；开源项目；GraphRAG 参考实现 https://github.com/microsoft/graphrag
- `graphrag-under-fire-2025` · paper · 2026 · GraphRAG under Fire — Jiacheng Liang, Yuhui Wang, Changjiang Li et al.；同行评议（IEEE S&P 2026；arXiv 2025）；GraphRAG 局部推理投毒与共享关系放大 https://arxiv.org/abs/2501.14050v4
- `hipporag-2024` · paper · 2024 · HippoRAG: Neurobiologically Inspired Long-Term Memory for Large Language Models — Gutiérrez et al.；同行评议；知识图谱与个性化 PageRank 检索 https://arxiv.org/abs/2405.14831
- `hipporag2-2025` · paper · 2025 · From RAG to Memory: Non-Parametric Continual Learning for Large Language Models — Bernal Jiménez Gutiérrez, Yiheng Shu, Weijian Qi et al.；预印本；HippoRAG 2 与结构化记忆 https://arxiv.org/abs/2502.14802v2
- `lightrag-2024` · paper · 2024 · LightRAG: Simple and Fast Retrieval-Augmented Generation — Zirui Guo, Lianghao Xia, Yanhua Yu et al.；预印本；轻量图检索增强生成 https://arxiv.org/abs/2410.05779v3
- `neo4j-genai-docs` · docs · 2025 · Neo4j GraphRAG / GenAI documentation — Neo4j；官方文档；图检索与知识图谱 RAG https://neo4j.com/docs/genai/
- `rag-survey-2023` · survey · 2023 · Retrieval-Augmented Generation for Large Language Models: A Survey — Gao et al.；综述；Naive/Advanced/Modular RAG 分类 https://arxiv.org/abs/2312.10997
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2
- `raptor-2024` · paper · 2024 · RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval — Sarthi et al.；同行评议；递归聚类摘要树检索 https://arxiv.org/abs/2401.18059
- `spider2-2025` · paper · 2024 · Spider 2.0: Evaluating Language Models on Real-World Enterprise Text-to-SQL Workflows — Fangyu Lei, Jixuan Chen, Yuxiao Ye et al.；同行评议（ICLR 2025 Oral）；企业级 Text-to-SQL 工作流基准 https://arxiv.org/abs/2411.07763v2
- `text2sql-survey-2024` · paper · 2024 · A Survey of Text-to-SQL in the Era of LLMs: Where are we, and where are we going? — Xinyu Liu, Shuyu Shen, Boyan Li et al.；综述（预印本）；LLM 时代 Text-to-SQL 方法地图 https://arxiv.org/abs/2408.05109v7
- `think-on-graph-2023` · paper · 2023 · Think-on-Graph: Deep and Responsible Reasoning of Large Language Model on Knowledge Graph — Sun et al.；同行评议；知识图谱上的迭代游走推理 https://arxiv.org/abs/2307.07697

## 技术演进上下文

- 阶段「技术突破」：混合检索与查询理解（HyDE、查询改写、RRF）提升召回；交叉编码器重排与上下文压缩筛选证据；图、树与视觉检索扩展知识形态；RAGAS、ARES 与端到端基准把评估体系化。（局限：系统复杂度与索引成本剧增，图与视觉索引维护困难，生成仍可能忽略证据或错误引用。）
- 阶段「方法分化」：架构分化为模块化可编排 RAG、Agentic RAG（迭代检索、多跳规划、RL 搜索）与 GraphRAG 等结构化路线；生成侧分化出引用、核验与拒答策略，业界也争论长上下文是否会替代 RAG。（局限：自主检索增加不可控步数与成本，图结构维护复杂，长上下文在成本与位置利用上仍受限。）
- 阶段「前沿探索」：前沿包括 Agentic RAG 与强化学习搜索、图/多模态/长文档统一索引、声明级核验与知识冲突裁决、以及权限感知与抗投毒的生产治理；评估走向细粒度诊断和在线闭环。 2024–2026 年的 GraphRAG/LightRAG/HippoRAG 2、ColPali/VisRAG、Agentic RAG 与 RL 搜索、RAGChecker/RAGTruth 评估把检索增强推进到多模态、多跳与可验证引用；Fusion Tax 与 BM25 at Scale 同时提醒混合与稀疏基线必须条件化讨论。（局限：多步检索的错误累积与成本难控，引用忠实性和自动裁判偏置仍缺可信校准。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 结构化、多模态与生产治理
- LLM 应用工程师（`llm-app`）：进阶 · 记忆与知识组织

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
