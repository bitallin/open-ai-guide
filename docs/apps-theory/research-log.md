# apps 领域研究调研日志

> 调研日期：2026-12-25。工具状态：本会话 WebSearch 工具不可用（返回空/伪回复）；Google 搜索页对 WebFetch/curl 反爬拦截；Bing 检索受本机网络与地区重定向影响不稳定。论文检索改用 arXiv API（`scripts/arxiv.py search/ids`，逐条核对标题/日期/编号），文档与标准用 `curl`/WebFetch 直连官方页面核对可达性与标题。该限制已写入各方向调研笔记与最终报告的剩余缺口。

## 1. 调研目标

对 `apps` 领域三个方向——`app.prompt`（Prompt Engineering 与 Context Engineering）、`app.rag`（信息检索与 RAG）、`app.product`（LLM 应用架构与产品工程）——覆盖：

- 理论起源与经典研究（IR/BM25、in-context learning、RAG、LLM-as-a-Judge、人类-AI 交互、SRE）；
- 2019–2023 方法主线与教材/课程；
- 2024–2026 当前主流与前沿成果（推理模型、上下文工程、结构化输出与约束解码、注入防御、嵌入/重排、Agentic RAG、图/多模态 RAG、混合检索争议、评测校准、路由/缓存安全、记忆、合规与可观测性）；
- 现有知识树的遗漏、过时、边界重叠与来源缺口。

## 2. 参考来源结构（按类型）

| 类型 | 代表 | 用途 |
| --- | --- | --- |
| 教材/书 | Manning《Introduction to Information Retrieval》；Google SRE Book；People + AI Guidebook | IR/排序基础、生产运维、人机交互 |
| 课程 | Stanford CS276（IR & Web Search）；CMU Advanced NLP 2025；LLM Agents MOOC 2024 | 体系化教学脉络 |
| 综述 | The Prompt Report 2024；RAG Survey 2023/2024；Graph RAG Survey 2024；Multimodal RAG Survey 2025；Agentic RAG Survey 2025；Long-Context Survey 2025；Reranking Survey 2025；LLM-as-a-Judge Survey 2024；Model Routing Survey 2026；MCP Security Survey 2025 | 分类与技术地图 |
| 原始论文 | GQA 与 RAG 时代之前：BM25(2009)、DPR、REALM、ColBERT、HNSW、FAISS、HyDE、RRF；2024–2025：GraphRAG、RAPTOR、ColPali、VisRAG、RAGChecker、RAGTruth、CRAG、Self-RAG、Adaptive-RAG、Search-R1、Search-o1、Self-Consistency、ToT、DSPy、TextGrad、GEPA、ACON、XGrammar、CaMeL、Rank-R1、Qwen3-Embedding、DiskANN/SPANN 等 | 机制、推导、实验与争议 |
| 官方文档/规范 | OpenAI/Anthropic API、Prompt Caching、Structured Outputs、Vision；OpenTelemetry GenAI 语义约定；LangGraph Interrupts/Persistence；Langfuse；Pinecone/LlamaIndex/Neo4j；OWASP LLM Top 10 2025；NIST AI RMF/AI 600-1/SP 800-61r3；EU AI Act；GDPR；JSON Schema | 工程语义、合规与可追溯定义 |
| 厂商/机构技术博客 | Anthropic Context Engineering、Writing Effective Tools for Agents、Contextual Retrieval；Manus Context Engineering；Chroma Context Rot | 一手工程经验（标注为博客，不当同行评议） |

## 3. 关键调研发现

1. **知识树框架成立，不必新增主题**：现有 26 主题覆盖主干；2024–2026 的空白集中在 5 个单元层面（多模态输入提示、GEPA、磁盘 ANN、检索增强微调、应用可观测性）与既有单元的时效/来源更新。新增 5 单元后 26 主题 / 110 单元，不触碰每主题 3–5 单元约束。
2. **大量经典单元缺 2024+ 来源**：`app.prompt` 中 `reasoning.*` 4 个、`context.compression`、`structured.decoding`、`optimization.search`、`injection.direct`；`app.rag` 中 `ir.tfidf/bm25`、`dense.*` 5 个、`ann.graph/tradeoff/filter`、`hybrid.*` 4 个、`rerank.*` 3 个、`arch.naive`、`grounded.citation`、`eval.generation`；`app.product` 中 `memory.episodic`、`safety.guardrails`、`safety.privacy`。已通过新增/复用来源并更新 keypoints 补齐。
3. **关键争议必须在正文中条件化**：
   - BM25 在大规模 RAG 的强基线结果（`bm25-scale-2026`） vs「稠密检索必然更强」；
   - 混合检索可能变差（`fusion-tax-2026`） vs「混合总优于单路」；
   - 图/层级 RAG 的全局问答收益与成本/投毒风险（`graphrag-2024`、`hipporag2-2025`、`graphrag-under-fire-2025`）；
   - 长上下文 vs RAG（`rag-longcontext-2024`、`in-defense-rag-2024`、`longcontext-survey-2025`）；
   - 推理模型内化推理 vs 提示 CoT（`deepseek-r1-2025`、`s1-2025`、`cot-faithfulness-2025`）；
   - 自我纠错在无外评时可能无效（`self-correct-limits-2023`，ICLR 2024）；
   - 提示缓存/语义缓存带来侧信道与隔离风险（`auditing-prompt-caching-2025`、`cacheprobe-2026`、`vcache-2025`）；
   - LLM 裁判的自我偏好、位置/冗长偏差与抽样方差（`self-preference-2024`、`llm-judge-survey-2024`、`errorbars-2024`、`psychometric-judge-2026`）。
4. **归属与边界**：
   - MCP/A2A 与工具协议：`agt.harness.protocols`；Agent 上下文压缩/工件：`agt.harness.context`；Agent 运行时可观测性：`agt.infra.observability`；评测统计：`ev.eval.stats`；安全攻防：`ev.safe.*`；注意力/推理模型：`core.*`；KV/引擎：`sys.inf.*`；
   - 本领域只讲应用层视角，通过 `related` 与正文交叉引用连接。
5. **来源核验**：所有新增 arXiv 来源由 `scripts/add-sources.py` 调 arXiv API 获取标题/作者/日期并写入 verified=2026-12-25；非 arXiv 来源由 HTTP 检查可达并人工核对标题；`docs/apps-theory/research/*.md` 记录核对结果与未独立复现的预印本。
6. **调研缺口（诚实记录）**：无付费数据库/ACM/Springer 访问；无人类专家访谈；未逐篇阅读所有 2026 预印本全文（部分仅核对摘要与元数据）；厂商价格/API 行为按 2025–2026 文档快照，正文须标注日期。

## 4. 数据落地记录

- 新增单元：见 `docs/apps-theory/research/` 各方向的「缺口分析与新增/更新建议」章节；与 `apps.json` 最终状态一致。
- 新增来源：`output/authoring/apps-sources-spec.json`（53 条候选，其中部分 arXiv 条目已在库中会自动跳过）；`output/authoring/apps-sources-add.log` 记录新增/跳过结果。
- 数据更新脚本：`scripts/apply-apps-expansion.py`（单元/要点/来源/主线）、`scripts/apply-apps-sixdim.py`（outcomes/frontier）；来源与任务同步脚本共用全站工具。

## 5. 后续复核清单

- 每个单元：至少 1 条 2024+ 来源且标注证据类型；所有引用的数字/论文/年份与 sources.json 对齐；不出现未核实的价格/吞吐/基准排名。
- 每个方向：主线九阶段节点与主题/新增来源一致；路径覆盖全部主题；六维字段齐全。
- 全领域：构建、单测、浏览器无障碍、渲染扫描通过；`qa-log.md` 记录方向复核发现与修复；`final-report.md` 列出真实剩余缺口。

## 6. 独立复核后的来源核验与修正（2026-12-25）

- 方向级独立复核（`docs/apps-theory/reviews/`）使用 arXiv API/HTML、OpenReview、Crossref 与官方文档 URL 对 2024–2026 来源逐条核验；本会话 WebSearch 仍不可用，Google/DuckDuckGo 检索页被反爬拦截，无法做开放式网页搜索，但可直连 arXiv API、OpenReview API、Crossref API 与部分官方文档页。
- 复核发现并修正了多批来源等级/会议标注错误，已同步 `sources.json`、`apps.json` 与正文：
  - AAAI 2024：RGB；COLM 2024：MultiHop-RAG；COLM 2025：Search-R1；EMNLP 2025：Search-o1、DeepResearcher；ICLR 2025 Spotlight：BRIGHT；ACL 2024：Fair Evaluators、LoCoMo；ICML 2025：Auditing Prompt Caching、AWM（PMLR v267）；IEEE S&P 2026：GraphRAG under Fire；CCS 2025：Riddle Me This!（Interrogation Attack，非“MIA-RAG”）；USENIX Security 2025：PoisonedRAG。
  - ACM TOCS 2025：RAGCache；EuroSys 2025：CacheBlend；ICLR 2026：vCache；IPDPS 2025：MeanCache；ACM TOIS 2025：Memory Survey；ECAI 2025：Mem0；NeurIPS 2025：A-MEM；MLSys 2024：Prompt Cache；EMNLP 2024：Prometheus 2；The Innovation 2026：LLM-as-a-Judge 综述（同时保留 arXiv 2024 来源）。
  - 研讨会论文：CacheProbe（SAGAI '26，与 IEEE S&P 2026 同址）；仍为预印本的来源（如 R1-Searcher、Agentic RAG Survey、FrugalGPT、Error Bars、GraphRAG 原论文）继续明确标注为预印本。
- 新增两项此前缺失来源：`ragbench-2024`（RAGBench，arXiv 2024 预印本，TRACe 四维标签）与 `locomo-2024`（LoCoMo，ACL 2024），并绑定到对应单元/主题。
- 对无法在无付费数据库条件下核到页码/最终版式的条目，正文保留年份与会议/预印本身份并注明“以原文/当前版本为准”；未把二手摘要当作全文复现。
