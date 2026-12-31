# RAG 与搜索算法工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-31
- 规模：10 篇 / 28 章 / 94 页；正文 182,596 个汉字（约 732 分钟）
- 平均每页：1943 个汉字
- 能力覆盖：55/55（按页面 atoms 与能力主题映射）
- 职业主题覆盖：61/61（61 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是 RAG 与搜索算法工程师 | `what-is-rag-search-engineer` | 2334 | 4 | 0 | 0 | 1 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | RAG 与搜索算法工程师的一天 | `a-day-in-rag-search` | 1807 | 4 | 0 | 0 | 2 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从词项到 Agentic 搜索：六次重心迁移 | `rag-search-history` | 2086 | 6 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：查询、证据与成本三本账 | `rag-search-first-principles` | 1882 | 5 | 0 | 2 | 3 | 2 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 如何阅读这本书：课程地图与实践路径 | `how-to-read-this-book` | 1853 | 3 | 0 | 2 | 3 | 0 |
| 6 | 基础 · 检索语言与评估 | 检索任务与相关性 | 检索任务与相关性：把模糊需求写成可判定问题 | `relevance-and-retrieval-tasks` | 2099 | 3 | 0 | 0 | 4 | 1 |
| 7 | 基础 · 检索语言与评估 | 检索任务与相关性 | 倒排索引与词项检索：为什么先有“查得到” | `inverted-index-and-boolean-retrieval` | 2068 | 3 | 1 | 3 | 2 | 0 |
| 8 | 基础 · 检索语言与评估 | 检索任务与相关性 | BM25 与概率排序：词频饱和、长度归一与 IDF | `bm25-and-probabilistic-ranking` | 2077 | 3 | 0 | 0 | 3 | 5 |
| 9 | 基础 · 检索语言与评估 | 表示、指标与测试集 | 文本表示与语义相似度：从词向量到上下文嵌入 | `text-representation-and-similarity` | 2099 | 3 | 0 | 0 | 2 | 2 |
| 10 | 基础 · 检索语言与评估 | 表示、指标与测试集 | 检索指标：Recall@k、MRR 与 nDCG 的口径与陷阱 | `retrieval-metrics` | 1543 | 3 | 0 | 0 | 4 | 4 |
| 11 | 基础 · 检索语言与评估 | 表示、指标与测试集 | 判断池、标注与测试集：指标可信从哪里来 | `judgment-pools-and-test-collections` | 2091 | 3 | 0 | 2 | 3 | 4 |
| 12 | 基础 · 检索语言与评估 | 语言、行为与统计 | 语言现象与多语言检索：分词、归一化与跨语言 | `language-and-multilingual-retrieval` | 2083 | 3 | 0 | 2 | 2 | 1 |
| 13 | 基础 · 检索语言与评估 | 语言、行为与统计 | 查询日志与搜索行为：意图、改搜与点击信号 | `query-logs-and-search-behavior` | 2097 | 4 | 0 | 2 | 4 | 1 |
| 14 | 基础 · 检索语言与评估 | 语言、行为与统计 | 检索实验、显著性与不确定性：别把噪声当收益 | `experiment-design-and-significance` | 1860 | 3 | 0 | 2 | 2 | 5 |
| 15 | 核心工程 · 文档、分块与索引 | 解析与分块 | 文档解析与版面恢复：把 PDF 变成可检索结构 | `document-parsing-and-layout-recovery` | 2099 | 4 | 0 | 2 | 1 | 1 |
| 16 | 核心工程 · 文档、分块与索引 | 解析与分块 | 分块粒度与上下文：块不是越小越好 | `chunking-granularity-and-context` | 2035 | 3 | 0 | 0 | 2 | 1 |
| 17 | 核心工程 · 文档、分块与索引 | 解析与分块 | 上下文增强与晚分块：让块带上它所在的语境 | `contextual-retrieval-and-late-chunking` | 2100 | 3 | 0 | 0 | 1 | 2 |
| 18 | 核心工程 · 文档、分块与索引 | 索引结构与 ANN | 元数据、权限与索引 schema：先把过滤写进结构 | `metadata-permissions-and-index-schema` | 2100 | 3 | 0 | 2 | 1 | 1 |
| 19 | 核心工程 · 文档、分块与索引 | 索引结构与 ANN | 倒排、正排与向量索引：三种结构如何协同 | `inverted-forward-and-vector-index-structures` | 1812 | 3 | 1 | 1 | 1 | 0 |
| 20 | 核心工程 · 文档、分块与索引 | ANN 索引与增量 | ANN 索引家族：HNSW、IVF 与图/树结构怎么选 | `ann-index-families` | 1643 | 4 | 0 | 0 | 2 | 2 |
| 21 | 核心工程 · 文档、分块与索引 | ANN 索引与增量 | ANN 压缩与磁盘索引：内存不够时的分层方案 | `ann-compression-and-disk-indexes` | 1523 | 3 | 0 | 0 | 1 | 0 |
| 22 | 核心工程 · 文档、分块与索引 | ANN 索引与增量 | 过滤 ANN 与混合索引：带上权限和时间再找最近邻 | `filtered-ann-and-hybrid-index` | 1793 | 3 | 0 | 0 | 1 | 1 |
| 23 | 核心工程 · 文档、分块与索引 | ANN 索引与增量 | 增量索引、版本与删除：新鲜度与一致性的账 | `incremental-indexing-versioning-and-deletes` | 2099 | 3 | 0 | 0 | 1 | 2 |
| 24 | 核心工程 · 文档、分块与索引 | ANN 索引与增量 | 工程实现：从零搭一条 Cairn 索引管线 | `indexing-pipeline-blueprint` | 1911 | 4 | 1 | 3 | 2 | 2 |
| 25 | 核心理论 · 表示、召回与查询理解 | 稠密检索与表示学习 | 双塔编码与对比学习：把相关性学进向量 | `bi-encoder-and-contrastive-learning` | 2044 | 3 | 0 | 0 | 2 | 3 |
| 26 | 核心理论 · 表示、召回与查询理解 | 稠密检索与表示学习 | 难负例、蒸馏与嵌入后训练：把通用模型变成领域模型 | `hard-negatives-distillation-and-embedding-posttraining` | 2084 | 3 | 0 | 0 | 3 | 1 |
| 27 | 核心理论 · 表示、召回与查询理解 | 稠密检索与表示学习 | 领域嵌入适配的验收：模型卡、切片与成本 | `embedding-domain-adaptation` | 1865 | 3 | 0 | 0 | 4 | 0 |
| 28 | 核心理论 · 表示、召回与查询理解 | 稀疏、多向量与融合 | 后期交互与多向量：ColBERT 如何兼顾精度与预计算 | `late-interaction-and-multi-vector` | 1773 | 2 | 0 | 0 | 1 | 3 |
| 29 | 核心理论 · 表示、召回与查询理解 | 稀疏、多向量与融合 | 学习型稀疏与词项扩展：SPLADE 的路与边界 | `learned-sparse-and-expansion` | 2098 | 3 | 0 | 0 | 1 | 3 |
| 30 | 核心理论 · 表示、召回与查询理解 | 稀疏、多向量与融合 | 多路召回与融合：RRF、加权与路由的净收益 | `multi-route-recall-and-fusion` | 2100 | 3 | 0 | 0 | 4 | 2 |
| 31 | 核心理论 · 表示、召回与查询理解 | 查询理解、规划与生成式检索 | 查询归一化与意图识别：先修查询，再谈召回 | `query-normalization-and-intent` | 1949 | 3 | 0 | 0 | 1 | 1 |
| 32 | 核心理论 · 表示、召回与查询理解 | 查询理解、规划与生成式检索 | 查询改写与 HyDE：扩展召回的收益与幻觉风险 | `query-rewriting-and-hyde` | 1992 | 3 | 0 | 0 | 1 | 4 |
| 33 | 核心理论 · 表示、召回与查询理解 | 查询理解、规划与生成式检索 | 查询分解、澄清与多轮指代：把复杂问题拆开 | `query-decomposition-and-clarification` | 1882 | 3 | 0 | 0 | 1 | 2 |
| 34 | 核心理论 · 表示、召回与查询理解 | 查询理解、规划与生成式检索 | 搜索 Planner 与约束解码：把查询理解变成可训练控制器 | `search-planner-and-constrained-decoding` | 2006 | 3 | 0 | 2 | 2 | 1 |
| 35 | 核心理论 · 表示、召回与查询理解 | 查询理解、规划与生成式检索 | 生成式检索与端到端模型：语义 ID、约束解码与边界 | `generative-retrieval-and-end-to-end-models` | 2097 | 2 | 0 | 2 | 1 | 2 |
| 36 | 关键技术 · 排序、重排与学习排序 | 级联与重排 | 多阶段排序级联：召回多少、精排多少、延迟怎么分 | `multi-stage-cascade-and-latency-budget` | 1817 | 3 | 0 | 0 | 2 | 3 |
| 37 | 关键技术 · 排序、重排与学习排序 | 级联与重排 | 交叉编码器与 LLM 重排：精度从哪来、成本去哪了 | `cross-encoder-and-llm-rerank` | 2127 | 3 | 0 | 0 | 1 | 3 |
| 38 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 学习排序：点式、配对、列表目标与特征样本 | `learning-to-rank-objectives-features-samples` | 2004 | 2 | 0 | 0 | 2 | 1 |
| 39 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 点击模型与位置偏差：点击不等于相关 | `click-models-and-position-bias` | 1734 | 3 | 0 | 0 | 1 | 1 |
| 40 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 无偏学习排序：用倾向加权把点击变回相关性 | `unbiased-learning-to-rank` | 2022 | 3 | 0 | 0 | 2 | 5 |
| 41 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 多目标排序：相关性、时效、多样性与业务约束 | `multi-objective-ranking-and-experience` | 2095 | 3 | 0 | 0 | 2 | 4 |
| 42 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 生成式排序、校准与排序诊断：LLM 当排序器可靠吗 | `generative-ranking-and-calibration` | 2100 | 3 | 0 | 0 | 2 | 3 |
| 43 | 关键技术 · 排序、重排与学习排序 | 学习排序与反馈 | 重排诊断与蒸馏：把大模型的能力压进延迟预算 | `rerank-diagnostics-and-distillation` | 2099 | 3 | 0 | 0 | 1 | 1 |
| 44 | 核心理论 · RAG 架构、证据与忠实性 | RAG 架构与检索生成协同 | RAG 范式与架构选型：从 Naive 到模块化与自适应 | `rag-paradigms-and-architecture-choice` | 1857 | 4 | 1 | 1 | 1 | 0 |
| 45 | 核心理论 · RAG 架构、证据与忠实性 | RAG 架构与检索生成协同 | 工程实现：从 v0 朴素 RAG 到可评测的 v1 基线 | `engineering-minimal-rag-baseline` | 1513 | 5 | 0 | 4 | 2 | 0 |
| 46 | 核心理论 · RAG 架构、证据与忠实性 | RAG 架构与检索生成协同 | 检索—生成联合训练：REPLUG、RAFT 与何时该微调 | `retrieval-generation-joint-training` | 1764 | 3 | 0 | 0 | 2 | 0 |
| 47 | 核心理论 · RAG 架构、证据与忠实性 | RAG 架构与检索生成协同 | 长上下文与检索的边界：全塞进去为什么不够 | `long-context-vs-retrieval` | 1615 | 3 | 0 | 0 | 1 | 0 |
| 48 | 核心理论 · RAG 架构、证据与忠实性 | 上下文、证据与引用 | 上下文工程与证据预算：把有限的窗口花在刀刃上 | `context-engineering-and-evidence-budget` | 1325 | 3 | 0 | 0 | 2 | 1 |
| 49 | 核心理论 · RAG 架构、证据与忠实性 | 上下文、证据与引用 | 证据组装、压缩与顺序：从候选块到可读证据集 | `evidence-assembly-compression-and-order` | 1477 | 3 | 0 | 2 | 1 | 0 |
| 50 | 核心理论 · RAG 架构、证据与忠实性 | 上下文、证据与引用 | 引用生成与声明级归因：引用格式对不等于支持 | `citation-and-claim-attribution` | 1462 | 3 | 0 | 0 | 1 | 1 |
| 51 | 核心理论 · RAG 架构、证据与忠实性 | 验证、拒答与不确定性 | 事实验证、冲突处理与拒答：知道何时不该回答 | `verification-conflict-and-abstention` | 1575 | 3 | 0 | 0 | 2 | 0 |
| 52 | 核心理论 · RAG 架构、证据与忠实性 | 验证、拒答与不确定性 | 幻觉检测与不确定性校准：让置信度说真话 | `hallucination-detection-and-calibration` | 1397 | 3 | 0 | 0 | 1 | 1 |
| 53 | 核心理论 · RAG 架构、证据与忠实性 | 验证、拒答与不确定性 | RAG、长上下文与微调怎么选：一份可辩护的决策备忘 | `rag-design-review-and-selection` | 1565 | 4 | 0 | 2 | 1 | 0 |
| 54 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 结构化检索与图/树 | 表格、数据库与 Text-to-SQL：结构化查询不是向量检索 | `tables-databases-and-text-to-sql` | 2099 | 3 | 0 | 2 | 2 | 0 |
| 55 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 结构化检索与图/树 | 知识图谱与 GraphRAG：关系、社区与全局摘要 | `knowledge-graph-and-graph-rag` | 2094 | 3 | 0 | 2 | 2 | 0 |
| 56 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 结构化检索与图/树 | 树索引与层级摘要：RAPTOR 与多粒度检索 | `tree-indexes-and-hierarchical-summary` | 2079 | 3 | 0 | 0 | 1 | 0 |
| 57 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 多模态文档与视觉检索 | 多模态文档解析：版面、表格、图表与 OCR | `multimodal-document-parsing` | 2099 | 3 | 0 | 0 | 1 | 0 |
| 58 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 多模态文档与视觉检索 | 视觉检索与页面嵌入：ColPali 与文档原生检索 | `visual-retrieval-and-page-embedding` | 1832 | 3 | 0 | 0 | 1 | 4 |
| 59 | 高级进阶 · 结构化、多模态与 Agentic 检索 | 多模态文档与视觉检索 | 多模态证据融合与长文档聚合：图、表、文本如何一起读 | `multimodal-evidence-fusion-and-long-documents` | 1708 | 3 | 0 | 0 | 3 | 0 |
| 60 | 高级进阶 · 结构化、多模态与 Agentic 检索 | Agentic 检索与搜索策略 | Agentic 检索循环：推理、调用工具与何时停止 | `agentic-retrieval-loop-and-tool-interface` | 1838 | 3 | 1 | 1 | 1 | 2 |
| 61 | 高级进阶 · 结构化、多模态与 Agentic 检索 | Agentic 检索与搜索策略 | 多跳分解与证据追踪：每一步凭什么 | `multi-hop-decomposition-and-evidence-tracing` | 1907 | 3 | 0 | 0 | 4 | 1 |
| 62 | 高级进阶 · 结构化、多模态与 Agentic 检索 | Agentic 检索与搜索策略 | 搜索策略学习：RL 训练检索何时做、做什么、停不停 | `search-policy-learning-and-credit-assignment` | 2092 | 3 | 0 | 0 | 2 | 4 |
| 63 | 高级进阶 · 结构化、多模态与 Agentic 检索 | Agentic 检索与搜索策略 | 多代理搜索、预算与安全边界：编排不是越多越好 | `multi-agent-search-budget-and-safety` | 2097 | 3 | 0 | 0 | 2 | 1 |
| 64 | 关键技术 · 评估、实验与归因闭环 | 分层评测与裁判 | 分层评测与基准设计：从检索分到答案效用 | `layered-evaluation-and-benchmark-design` | 1927 | 3 | 0 | 0 | 3 | 2 |
| 65 | 关键技术 · 评估、实验与归因闭环 | 分层评测与裁判 | LLM 裁判与人评：如何信一个会打分的模型 | `llm-judges-and-human-evaluation` | 1907 | 3 | 0 | 0 | 2 | 2 |
| 66 | 关键技术 · 评估、实验与归因闭环 | 分层评测与裁判 | 忠实性、幻觉与拒答评估：把“有据”与“正确”分开测 | `faithfulness-hallucination-and-abstention-evaluation` | 2107 | 3 | 0 | 0 | 4 | 2 |
| 67 | 关键技术 · 评估、实验与归因闭环 | 归因与鲁棒性 | 声明级诊断：RAGChecker 式拆解与失败定位 | `claim-level-rag-diagnostics` | 2060 | 3 | 0 | 2 | 3 | 3 |
| 68 | 关键技术 · 评估、实验与归因闭环 | 归因与鲁棒性 | 失败归因与消融实验：一次只改一个变量 | `failure-attribution-and-ablation` | 1772 | 3 | 0 | 2 | 3 | 2 |
| 69 | 关键技术 · 评估、实验与归因闭环 | 归因与鲁棒性 | 合成数据、污染与鲁棒性：评估集会被“学会” | `synthetic-data-contamination-and-robustness` | 2020 | 3 | 0 | 0 | 3 | 1 |
| 70 | 关键技术 · 评估、实验与归因闭环 | 在线实验与发布 | 在线 A/B、Interleaving 与 Switchback：离线涨了线上未必 | `online-ab-interleaving-and-switchback` | 1854 | 3 | 0 | 0 | 1 | 2 |
| 71 | 关键技术 · 评估、实验与归因闭环 | 在线实验与发布 | 长期效应与护栏指标：一次实验回答不了所有问题 | `long-term-effects-and-guardrail-metrics` | 1891 | 3 | 0 | 0 | 3 | 1 |
| 72 | 关键技术 · 评估、实验与归因闭环 | 在线实验与发布 | 评测门禁与回归：让每次变更都可逆 | `evaluation-gates-and-regression` | 1655 | 3 | 0 | 4 | 2 | 0 |
| 73 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 分布式索引与容量 | 分布式索引与查询服务：分片、副本、段合并与路由 | `distributed-index-and-query-serving` | 2099 | 3 | 0 | 2 | 4 | 1 |
| 74 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 分布式索引与容量 | 容量、缓存与单位成本：把 QPS、token 与失败都算进去 | `capacity-caching-and-unit-cost` | 1851 | 3 | 0 | 0 | 2 | 6 |
| 75 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 分布式索引与容量 | 可观测性与事故响应：从零结果激增到一键回滚 | `observability-and-incident-response` | 2099 | 3 | 0 | 0 | 2 | 0 |
| 76 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 权限、可靠性与安全 | 多租户权限、隐私与访问隔离：一条证据也不能越权 | `multi-tenant-permissions-and-privacy` | 1991 | 3 | 0 | 4 | 1 | 0 |
| 77 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 权限、可靠性与安全 | 可靠性、新鲜度与一致性：更新、回滚与灾备 | `reliability-freshness-and-consistency` | 2099 | 3 | 0 | 0 | 3 | 1 |
| 78 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 权限、可靠性与安全 | 语料投毒与提示注入：把不可信文档当数据，不当指令 | `corpus-poisoning-and-prompt-injection` | 2100 | 3 | 0 | 2 | 2 | 0 |
| 79 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 治理与技术判断 | 评测发布治理与审计：让结论可追溯、变更可审计 | `evaluation-release-governance-and-audit` | 2062 | 3 | 0 | 0 | 3 | 0 |
| 80 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 治理与技术判断 | 技术路线与自建/采购：怎样做可辩护的判断 | `technical-roadmap-and-build-vs-buy` | 1850 | 3 | 0 | 2 | 2 | 1 |
| 81 | 专家实践 · 搜索/RAG 平台、治理与技术判断 | 治理与技术判断 | 工程实现：Cairn 搜索与 RAG 平台蓝图 | `production-platform-blueprint` | 1862 | 4 | 1 | 1 | 3 | 0 |
| 82 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿地图：十个专题、成熟度与跟踪方法 | `frontier-map-and-tracking-method` | 2100 | 3 | 0 | 0 | 2 | 2 |
| 83 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿专题一：融合税、查询路由与学习型稀疏的回归 | `frontier-fusion-routing-and-learned-sparse` | 2011 | 4 | 0 | 0 | 1 | 3 |
| 84 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿专题二：嵌入后训练与查询 Planner | `frontier-embedding-posttraining-and-query-planner` | 2093 | 4 | 0 | 0 | 2 | 1 |
| 85 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿专题三：声明级评估与在线实验的证据标准 | `frontier-claim-eval-and-online-experiments` | 2086 | 4 | 0 | 0 | 2 | 3 |
| 86 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿专题四：文档原生视觉检索与记忆化企业知识平台 | `frontier-visual-and-memory-platforms` | 2036 | 4 | 0 | 0 | 1 | 0 |
| 87 | 研究前沿、面试与综合挑战 | 研究前沿 | 前沿专题五：搜索 Agent RL、深度研究与生成式检索 | `frontier-search-agents-and-generative-retrieval` | 2099 | 4 | 0 | 0 | 1 | 1 |
| 88 | 研究前沿、面试与综合挑战 | 面试体系 | 面试地图与基础题：BM25、混合检索与指标口径 | `interview-map-and-foundations` | 1769 | 6 | 0 | 0 | 2 | 2 |
| 89 | 研究前沿、面试与综合挑战 | 面试体系 | 原理与推导题：对比学习、融合、重排与 RAG 链路的手算 | `interview-principles-and-derivations` | 2197 | 9 | 0 | 0 | 2 | 1 |
| 90 | 研究前沿、面试与综合挑战 | 面试体系 | 场景与追问：零结果、扩容、答错与安全事件怎么答 | `interview-scenarios-and-followups` | 2168 | 9 | 0 | 2 | 2 | 1 |
| 91 | 研究前沿、面试与综合挑战 | 面试体系 | 系统设计题：多租户 RAG、十亿级混合搜索与 Agentic 平台 | `interview-system-design` | 2199 | 8 | 0 | 0 | 3 | 1 |
| 92 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战一：把检索质量做成可证明的提升 | `capstone-retrieval-quality-challenge` | 1919 | 5 | 0 | 0 | 3 | 1 |
| 93 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战二：守住忠实性、权限与平台可靠性 | `capstone-platform-faithfulness-challenge` | 2200 | 6 | 0 | 0 | 4 | 0 |
| 94 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 职业成长与技术写作：从能修到能判断、能说服 | `career-growth-and-technical-writing` | 2136 | 3 | 0 | 2 | 4 | 0 |

## 55 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RSC-C01 | 检索问题与相关性建模 | 检索理论、语言与评估基础 | 12 | `what-is-rag-search-engineer` `rag-search-history` `relevance-and-retrieval-tasks` |
| RSC-C02 | 稀疏检索与概率排序（BM25） | 检索理论、语言与评估基础 | 12 | `what-is-rag-search-engineer` `rag-search-history` `relevance-and-retrieval-tasks` |
| RSC-C03 | 检索指标与离线评测 | 检索理论、语言与评估基础 | 18 | `what-is-rag-search-engineer` `rag-search-history` `rag-search-first-principles` |
| RSC-C04 | 文本表示与语义相似性 | 检索理论、语言与评估基础 | 1 | `text-representation-and-similarity` |
| RSC-C05 | 查询语言现象与多语言检索 | 检索理论、语言与评估基础 | 2 | `language-and-multilingual-retrieval` `query-normalization-and-intent` |
| RSC-C06 | 实验设计、显著性与不确定性 | 检索理论、语言与评估基础 | 8 | `experiment-design-and-significance` `unbiased-learning-to-rank` `failure-attribution-and-ablation` |
| RSC-C07 | 多格式文档解析与版面恢复 | 文档理解、分块与索引工程 | 15 | `language-and-multilingual-retrieval` `document-parsing-and-layout-recovery` `chunking-granularity-and-context` |
| RSC-C08 | 文档分块、粒度与上下文增强 | 文档理解、分块与索引工程 | 15 | `language-and-multilingual-retrieval` `document-parsing-and-layout-recovery` `chunking-granularity-and-context` |
| RSC-C09 | 元数据、权限与多字段索引设计 | 文档理解、分块与索引工程 | 33 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C10 | 倒排、正排与向量混合索引结构 | 文档理解、分块与索引工程 | 20 | `what-is-rag-search-engineer` `rag-search-history` `relevance-and-retrieval-tasks` |
| RSC-C11 | ANN 索引选型与参数权衡 | 文档理解、分块与索引工程 | 12 | `inverted-index-and-boolean-retrieval` `inverted-forward-and-vector-index-structures` `ann-index-families` |
| RSC-C12 | 增量索引、版本、删除与一致性 | 文档理解、分块与索引工程 | 27 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C13 | 图文页面与视觉检索索引 | 文档理解、分块与索引工程 | 6 | `document-parsing-and-layout-recovery` `multimodal-document-parsing` `visual-retrieval-and-page-embedding` |
| RSC-C14 | 图、树与表格结构化索引 | 文档理解、分块与索引工程 | 13 | `language-and-multilingual-retrieval` `document-parsing-and-layout-recovery` `chunking-granularity-and-context` |
| RSC-C15 | 双塔编码与对比学习 | 表示学习、召回与查询理解 | 13 | `rag-search-history` `text-representation-and-similarity` `bi-encoder-and-contrastive-learning` |
| RSC-C16 | 负例、蒸馏与嵌入领域后训练 | 表示学习、召回与查询理解 | 13 | `rag-search-history` `text-representation-and-similarity` `bi-encoder-and-contrastive-learning` |
| RSC-C17 | 后期交互、多向量与学习型稀疏 | 表示学习、召回与查询理解 | 14 | `rag-search-history` `text-representation-and-similarity` `bi-encoder-and-contrastive-learning` |
| RSC-C18 | 多路召回、融合与路由 | 表示学习、召回与查询理解 | 22 | `a-day-in-rag-search` `rag-search-history` `text-representation-and-similarity` |
| RSC-C19 | 查询理解：纠错、归一化、意图与实体 | 表示学习、召回与查询理解 | 15 | `a-day-in-rag-search` `rag-search-history` `language-and-multilingual-retrieval` |
| RSC-C20 | 查询改写、扩展与假设文档 | 表示学习、召回与查询理解 | 14 | `a-day-in-rag-search` `rag-search-history` `query-logs-and-search-behavior` |
| RSC-C21 | 查询分解、规划与澄清 | 表示学习、召回与查询理解 | 21 | `a-day-in-rag-search` `rag-search-history` `query-logs-and-search-behavior` |
| RSC-C22 | 生成式检索与端到端检索模型 | 表示学习、召回与查询理解 | 21 | `what-is-rag-search-engineer` `rag-search-history` `rag-search-first-principles` |
| RSC-C23 | 多阶段排序级联与延迟预算 | 排序、重排与搜索排序学习 | 37 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C24 | 交叉编码器与 LLM 重排 | 排序、重排与搜索排序学习 | 15 | `query-logs-and-search-behavior` `late-interaction-and-multi-vector` `multi-stage-cascade-and-latency-budget` |
| RSC-C25 | 学习排序目标、特征与样本 | 排序、重排与搜索排序学习 | 14 | `query-logs-and-search-behavior` `multi-stage-cascade-and-latency-budget` `cross-encoder-and-llm-rerank` |
| RSC-C26 | 位置偏差、点击模型与无偏学习 | 排序、重排与搜索排序学习 | 15 | `query-logs-and-search-behavior` `multi-stage-cascade-and-latency-budget` `cross-encoder-and-llm-rerank` |
| RSC-C27 | 多目标排序与搜索体验约束 | 排序、重排与搜索排序学习 | 15 | `query-logs-and-search-behavior` `multi-stage-cascade-and-latency-budget` `cross-encoder-and-llm-rerank` |
| RSC-C28 | 生成式排序、校准与排序诊断 | 排序、重排与搜索排序学习 | 27 | `what-is-rag-search-engineer` `rag-search-history` `rag-search-first-principles` |
| RSC-C29 | RAG 范式与架构选型 | RAG 架构、生成协同与证据核验 | 32 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C30 | 检索-生成联合训练与适配 | RAG 架构、生成协同与证据核验 | 13 | `what-is-rag-search-engineer` `rag-search-history` `rag-search-first-principles` |
| RSC-C31 | 长上下文与检索的边界及上下文工程 | RAG 架构、生成协同与证据核验 | 7 | `chunking-granularity-and-context` `contextual-retrieval-and-late-chunking` `long-context-vs-retrieval` |
| RSC-C32 | 证据组装、压缩与位置设计 | RAG 架构、生成协同与证据核验 | 15 | `a-day-in-rag-search` `rag-search-first-principles` `chunking-granularity-and-context` |
| RSC-C33 | 引用生成与句级/声明级归因 | RAG 架构、生成协同与证据核验 | 12 | `a-day-in-rag-search` `rag-search-first-principles` `evidence-assembly-compression-and-order` |
| RSC-C34 | 事实验证、冲突处理与拒答 | RAG 架构、生成协同与证据核验 | 16 | `a-day-in-rag-search` `rag-search-first-principles` `retrieval-metrics` |
| RSC-C35 | 不确定性、幻觉检测与校准 | RAG 架构、生成协同与证据核验 | 13 | `a-day-in-rag-search` `rag-search-first-principles` `generative-ranking-and-calibration` |
| RSC-C36 | 图、树与数据库结构化检索路由 | 结构化、多模态与 Agentic 检索 | 6 | `incremental-indexing-versioning-and-deletes` `tables-databases-and-text-to-sql` `knowledge-graph-and-graph-rag` |
| RSC-C37 | 多模态文档解析与视觉检索 | 结构化、多模态与 Agentic 检索 | 6 | `document-parsing-and-layout-recovery` `multimodal-document-parsing` `visual-retrieval-and-page-embedding` |
| RSC-C38 | 多模态证据融合与长文档聚合 | 结构化、多模态与 Agentic 检索 | 6 | `document-parsing-and-layout-recovery` `multimodal-document-parsing` `visual-retrieval-and-page-embedding` |
| RSC-C39 | 推理-检索循环、工具接口与停止条件 | 结构化、多模态与 Agentic 检索 | 10 | `rag-search-history` `query-decomposition-and-clarification` `agentic-retrieval-loop-and-tool-interface` |
| RSC-C40 | 多跳分解、迭代检索与证据追踪 | 结构化、多模态与 Agentic 检索 | 10 | `rag-search-history` `query-decomposition-and-clarification` `agentic-retrieval-loop-and-tool-interface` |
| RSC-C41 | 搜索策略学习、RL 与信用分配 | 结构化、多模态与 Agentic 检索 | 10 | `rag-search-history` `query-decomposition-and-clarification` `agentic-retrieval-loop-and-tool-interface` |
| RSC-C42 | 多代理编排、预算与安全边界 | 结构化、多模态与 Agentic 检索 | 11 | `rag-search-history` `query-decomposition-and-clarification` `agentic-retrieval-loop-and-tool-interface` |
| RSC-C43 | 分层评测集与检索/RAG 评测体系 | 评估、实验与持续改进闭环 | 29 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-first-principles` |
| RSC-C44 | LLM 裁判、人评与标注质量 | 评估、实验与持续改进闭环 | 6 | `judgment-pools-and-test-collections` `generative-ranking-and-calibration` `hallucination-detection-and-calibration` |
| RSC-C45 | 忠实性、幻觉、拒答与安全评估 | 评估、实验与持续改进闭环 | 2 | `citation-and-claim-attribution` `faithfulness-hallucination-and-abstention-evaluation` |
| RSC-C46 | 在线 A/B、Interleaving 与长期效应 | 评估、实验与持续改进闭环 | 7 | `experiment-design-and-significance` `unbiased-learning-to-rank` `synthetic-data-contamination-and-robustness` |
| RSC-C47 | 端到端失败归因与消融实验 | 评估、实验与持续改进闭环 | 4 | `experiment-design-and-significance` `failure-attribution-and-ablation` `synthetic-data-contamination-and-robustness` |
| RSC-C48 | 合成数据、污染与鲁棒性压力测试 | 评估、实验与持续改进闭环 | 4 | `failure-attribution-and-ablation` `synthetic-data-contamination-and-robustness` `online-ab-interleaving-and-switchback` |
| RSC-C49 | 分布式索引与查询服务架构 | 搜索/RAG 平台、治理与技术判断 | 26 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C50 | 容量规划、缓存与延迟/成本预算 | 搜索/RAG 平台、治理与技术判断 | 26 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C51 | 多租户权限、隐私与访问隔离 | 搜索/RAG 平台、治理与技术判断 | 26 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C52 | 可靠性、容灾、新鲜度与一致性 | 搜索/RAG 平台、治理与技术判断 | 26 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C53 | 语料投毒、提示注入与供应链安全 | 搜索/RAG 平台、治理与技术判断 | 27 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C54 | 评测发布治理、审计与合规证据 | 搜索/RAG 平台、治理与技术判断 | 26 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| RSC-C55 | 技术路线、自建/采购与职业判断 | 搜索/RAG 平台、治理与技术判断 | 27 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | 混合检索的“融合税”与查询路由 | mainstream | 31 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| F2 | 学习型稀疏与后期交互/多向量表示的回归 | mainstream | 23 | `rag-search-history` `text-representation-and-similarity` `inverted-forward-and-vector-index-structures` |
| F3 | 领域 Embedding 后训练与合成查询 | mainstream | 19 | `rag-search-history` `rag-search-first-principles` `text-representation-and-similarity` |
| F4 | 声明级 RAG 评估、引用归因与拒答校准 | mainstream | 32 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-first-principles` |
| F5 | 在线 A/B、Interleaving 与长期效应 | mainstream | 29 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-first-principles` |
| F6 | 查询理解 Planner 与约束解码 | pilot | 15 | `a-day-in-rag-search` `rag-search-history` `query-logs-and-search-behavior` |
| F7 | 文档原生与多模态视觉检索 | pilot | 10 | `document-parsing-and-layout-recovery` `tables-databases-and-text-to-sql` `knowledge-graph-and-graph-rag` |
| F8 | 记忆与权限感知的企业知识平台 | pilot | 29 | `what-is-rag-search-engineer` `a-day-in-rag-search` `rag-search-history` |
| F9 | 搜索 Agent RL 与 Deep Research | watch | 10 | `rag-search-history` `query-decomposition-and-clarification` `agentic-retrieval-loop-and-tool-interface` |
| F10 | 生成式检索与生成式排序 | watch | 32 | `what-is-rag-search-engineer` `rag-search-history` `rag-search-first-principles` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role rag-search-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-rag.json`。
