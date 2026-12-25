# app.rag 调研笔记（信息检索与 RAG）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`apps.json` 的 `app.rag` 分支（13 个主题、53 个知识单元，含 summary/aliases/requires/related/单元 keypoints/sources）；`sources.json` 中绑定到 `app.rag` 的来源与全量来源中的 2024–2026 候选；`storylines.json` 的 `story.app.rag`；`paths.json` 的 `rag-search`、`llm-app`、`agent-app`、`inference` 等路径；`docs/design/11-theory-content-standard.md`。
- 检索工具：`python3 scripts/arxiv.py search`（`ti:`/`all:` 检索、按日期或相关性）与 `ids` 逐条核对；`curl` 直接核验官方文档/仓库页面可达性。因本机网络限制，Google/Bing 网页搜索不稳定，论文证据以 arXiv API 返回为主，官方文档以直接访问结果为准。
- 证据标记：**已核对** = arXiv API/官方页面返回一致；**检索命中** = 仅在搜索结果出现；**待核验** = 二手线索。

---

## 现有覆盖评估

### 总体判断

`app.rag` 以「IR 基础 → 稠密检索 → 文档解析/分块 → ANN 索引 → 混合检索 → 重排 → 架构演进 → 证据核验 → 图/结构化检索 → 多模态 → Agentic RAG → 评估 → 生产治理」组织，骨架完整、边界清晰，覆盖了 BM25、DPR、REALM、ColBERT、HNSW、IVF-PQ、HyDE、RRF、RAGAS/ARES、GraphRAG、RAPTOR、ColPali、Self-RAG/CRAG、Search-R1 等经典与 2024 前沿。主要缺口与问题：

1. **大量经典单元缺少 2024+ 来源**：`ir.tfidf/bm25`、`dense.*`（biencoder/DPR/REALM/ColBERT/training）、`ann.graph/tradeoff/filter`、`hybrid.*`、`rerank.*`、`arch.naive`、`grounded.citation`、`eval.generation` 共 20 余个单元仅有 2016–2023 来源；与项目「每单元至少 1 条 2024+ 来源」的门禁不符，也无法反映 2024–2026 的嵌入模型、推理式重排、过滤 ANN、成熟化评测与 Agentic 检索进展。
2. **ANN 只覆盖内存索引**：HNSW/IVF-PQ/过滤有，但十亿级向量超出内存的磁盘索引（DiskANN/Vamana、SPANN）没有单元；`ann` 现有 4 单元可容纳第 5 个。
3. **检索增强微调路线空白**：架构主题从 Naive→Advanced→Modular→Adaptive，但没有「把检索写进训练」（REPLUG、RAFT、RAG vs Fine-tuning 取舍）这一分支；这是应用选型的高频问题（「该 RAG 还是微调？」）。
4. **2024–2026 证据缺口**：
   - 嵌入与重排：BGE-M3、Qwen3-Embedding、Rank-R1、Reranking Survey 2025、BRIGHT 推理密集型检索；
   - 混合与查询理解：RaFe、DMQR-RAG、Fusion Tax（2026，混合检索何时有害）；
   - 图检索：LightRAG、HippoRAG 2、GraphRAG under Fire（投毒）；
   - 多模态 RAG：MM-RAG Survey 2025；
   - Agentic 检索：R1-Searcher、DeepResearcher、Agentic RAG Survey；
   - 评测：RAGChecker、RAGTruth、CRAG Benchmark、MultiHop-RAG、eRAG、企业 RAG 失败分析；
   - 生产与安全：RAGCache、CacheBlend、vCache、提示缓存审计（2025/2026）、MIA-RAG。
5. **表述需要纠偏/条件化**：「BM25 不如稠密检索」「向量检索是 RAG 主流」「混合检索总更好」「图 RAG 总提升全局问答」「长上下文会取代 RAG」等结论需加条件，并与 `app.prompt.context.rag-vs-long` 及 `app.rag.eval` 的边界对齐。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `app.rag.ir` | 中高 | 倒排、TF-IDF、BM25、TREC 评估 | `tfidf`/`bm25` 缺 2024+ 来源；未记录 BM25 在大规模 RAG 中的强基线证据；无 CS276 课程来源 |
| `app.rag.dense` | 中 | DPR/REALM/ColBERT、对比学习、负例 | 全部 5 单元无 2024+ 来源；缺 BGE-M3/Qwen3-Embedding、BRIGHT 推理检索瓶颈；REALM 后检索增强预训练路线演进不清 |
| `app.rag.index` | 高 | 版面解析、分块、上下文增强、元数据/增量 | 来源较新；可补 MM-RAG Survey 与官方解析文档 |
| `app.rag.ann` | 中高 | HNSW、IVF、PQ、过滤检索、基准 | 无磁盘索引（DiskANN/SPANN）；`graph`/`tradeoff` 无 2024+ 来源；过滤 ANN 2025 综述未绑定 |
| `app.rag.hybrid` | 中 | 稀疏/稠密互补、查询改写、HyDE、RRF | `lexical-dense`/`query`/`hyde` 无 2024+ 来源；无 RaFe/DMQR-RAG/HyDE 再评估/Fusion Tax 反例 |
| `app.rag.rerank` | 中 | 交叉编码器、LTR、LLM 重排、管线 | `cross`/`ltr`/`llm` 无 2024+ 来源；缺 Qwen3-Reranker、Rank-R1、Reranking Survey 2025 |
| `app.rag.arch` | 中高 | Naive/Advanced/Modular/Adaptive | `naive` 缺 2024+ 来源；缺检索增强微调（REPLUG/RAFT）路线与 RAG vs 微调取舍 |
| `app.rag.grounded` | 中高 | 引用、CRAG/CoVe、冲突、幻觉 | `citation` 缺 2024+ 来源；缺 CiteGuard、ALCE 细节与「引用存在≠支持」三层评估 |
| `app.rag.structured` | 中高 | KG、GraphRAG、RAPTOR/HippoRAG、表格/DB | 缺 LightRAG/HippoRAG 2 与 GraphRAG under Fire；结构化数据问答仍需 schema 链接/校验要点 |
| `app.rag.multimodal` | 中高 | Docling/Nougat、ColPali、VisRAG、长文档 | 缺 MM-RAG Survey 2025 总览；索引与生成融合的工程取舍可加强 |
| `app.rag.agentic` | 高 | ReAct/IRCoT、多跳、Search-R1/Search-o1、编排 | 可补 R1-Searcher、DeepResearcher 与 RL 搜索训练细节 |
| `app.rag.eval` | 中高 | 检索指标、生成指标、端到端、rubric | `generation` 缺 2024+ 来源；缺 RAGChecker/RAGTruth/BRIGHT/CRAG Benchmark 绑定 |
| `app.rag.production` | 高 | 权限、生命周期、成本、安全 | 可补 CacheBlend、提示缓存侧信道、GraphRAG under Fire、企业 RAG 失败 |

---

## 缺口与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `app.rag.ann.disk`（磁盘索引与内存层级） | P0 | 新单元 | 十亿级向量受 RAM 限制；DiskANN/SPANN 是生产向量库的基础路线，现有 ANN 4 单元未覆盖 |
| 新增单元 `app.rag.arch.finetune`（检索增强微调） | P0 | 新单元 | REPLUG/RAFT 与「RAG vs 微调」是应用选型核心问题；现有架构主题无此路线 |
| 为 20+ 经典单元补 2024+ 来源与前沿要点 | P0 | 现有主题增补 | 单元门禁与知识时效；覆盖嵌入/重排/混合/图/评测/生产最新证据 |
| `app.rag.eval` 补细粒度诊断与端到端基准 | P1 | 现有主题增补 | RAGChecker/RAGTruth/CRAG/MultiHop-RAG/BRIGHT 已形成体系 |
| `app.rag.grounded` 补引用验证与冲突 | P1 | 现有主题增补 | CiteGuard/ALCE/知识冲突综述 |
| `app.rag.structured` 补图检索新路线与攻击面 | P1 | 现有主题增补 | LightRAG/HippoRAG 2/GraphRAG under Fire |
| 更新 `app.rag` 主线与 frontier | P1 | 六维 | 3 条并行路线与 2024–2026 节点 |

### 新增单元 1：`app.rag.ann.disk`（磁盘索引与内存层级 DiskANN/SPANN）

- 建议标题：磁盘索引与内存层级（DiskANN 与 SPANN）
- 建议 summary：十亿级向量超出内存时，索引须利用 SSD 与压缩编码做磁盘感知搜索；DiskANN 的 Vamana 图与 SPANN 的质心-倒排混合结构代表两条路线，核心是减少随机读并控制延迟。
- 建议 keypoints：
  1. 内存索引容量受 RAM 约束；磁盘索引把完整向量/邻接放在 SSD，内存只保留压缩导航信息；
  2. DiskANN/Vamana 用内存中的压缩编码导航、按需从 SSD 读邻居，以少量随机读换取高召回；
  3. SPANN 在内存保留质心与剪枝信息、磁盘保存倒排列表，按质心邻近与边界剪枝减少访问；
  4. 页面缓存、分区/副本、更新合并与查询过滤都会改变延迟与召回，需要基准化而不是只看复杂度。
- 建议 sources：`diskann-2019`、`spann-2021`、`filtered-ann-survey-2025`、`faiss-wiki`。
- 归属边界：内存图/倒排/PQ 参数归 `ann.graph`/`ann.ivf`；过滤语义归 `ann.filter`；本单元讲存储层级与磁盘访问模型。

### 新增单元 2：`app.rag.arch.finetune`（检索增强微调：REPLUG 与 RAFT）

- 建议标题：检索增强微调（REPLUG 与 RAFT）
- 建议 summary：检索增强不必只在推理时拼接上下文：REPLUG 把检索器视为黑盒并微调语言模型，RAFT 训练模型在含干扰文档的域内问答中忽略噪声并引用证据；需与纯 RAG、纯微调的收益与知识更新成本一起权衡。
- 建议 keypoints：
  1. REPLUG 由冻结检索器返回文档并用语言模型似然监督（微调模型或训练检索器），黑盒场景可集成多检索器；
  2. RAFT 构造「问题 + 检索文档 + 思维链证据 + 答案」训练数据，让模型学会区分有用文档与干扰项；
  3. 检索增强微调改善领域格式、抗噪与引用行为，但知识固化进参数，更新与删除需重训或混合 RAG；
  4. 与纯 RAG、纯微调对比时需控制训练数据、检索召回与推理成本，避免把检索收益误归因于微调。
- 建议 sources：`replug-2023`、`raft-2024`、`rag-vs-finetune-2024`、`rag-survey-2024`。
- 归属边界：推理期架构演进归 `arch.naive/advanced/modular/adaptive`；LLM 微调机制归 `core.posttrain.sft` / `core.posttrain.peft`；本单元只讲 RAG 特定训练配方与选型。

### 既有单元增补要点（摘要/要点/来源）

- `app.rag.ir.foundations`：来源补 `cs276`、`trec-rag`、`cs276`（CS276 2025 课程）；要点补「检索指标需区分分批/在线、相关性等级与下游生成收益」。
- `app.rag.ir.tfidf`：来源补 `cs276`、`bm25-scale-2026`；要点补「TF-IDF/向量空间是稀疏与稠密检索的共同基线；权重不建模长度归一与词频饱和」。
- `app.rag.ir.bm25`：来源补 `bm25-scale-2026`、`cs276`；要点补「BM25 的 $k_1$、$b$ 与 IDF 处理词频饱和与长度归一；2026 年预印本在大规模 RAG 对比中发现强稀疏基线仍具竞争力（条件依赖语料、嵌入模型与成本口径）」。
- `app.rag.ir.eval`：来源补 `cs276`、`erag-2024`；要点补「离线相关性指标与端到端生成收益不总一致，需用 eRAG 等下游效用评估检索质量」。
- `app.rag.dense.biencoder`：来源补 `m3-embedding-2024`、`qwen3-embedding-2025`；要点补「现代嵌入模型支持多语言、多粒度与指令/任务前缀，选型需看 MTEB 与领域基准」。
- `app.rag.dense.dpr`：来源补 `rag-survey-2024`、`bright-2024`；要点补「双塔依赖三元组与困难负例，域外与推理密集型查询（BRIGHT）仍是薄弱场景」。
- `app.rag.dense.realm`：来源补 `rag-survey-2024`、`rag-2020`；要点补「端到端检索增强预训练需刷新索引与训练成本；2024 后主流转向推理期 RAG 与轻量适配」。
- `app.rag.dense.colbert`：来源补 `colpali-2024`、`late-chunking-2024`；要点补「后期交互保留 token 级多向量，以索引/存储换精度；ColPali 将同思路用于页面图像检索」。
- `app.rag.dense.training`：来源补 `qwen3-embedding-2025`、`m3-embedding-2024`；要点补「合成数据、困难负例、多任务蒸馏与指令微调是 2024–2025 嵌入训练主线；需同时评估检索任务与领域分布」。
- `app.rag.ann.graph`：来源补 `filtered-ann-survey-2025`、`faiss-wiki`；要点补「HNSW 参数 $M$、$efConstruction$、$efSearch$ 权衡图构建与查询；过滤条件会改变图导航有效性」。
- `app.rag.ann.ivf`：来源补 `filtered-ann-survey-2025`、`faiss-wiki`；要点补「IVF 的 $nlist$/$nprobe$ 与 PQ 子空间数共同决定召回、内存与延迟，需按数据分布调参」。
- `app.rag.ann.tradeoff`：来源补 `faiss-wiki`、`filtered-ann-survey-2025`；要点补「没有普适最优索引；召回-延迟-内存-更新成本需在真实查询和硬件上画帕累托曲线」。
- `app.rag.ann.filter`：来源补 `filtered-ann-survey-2025`、`faiss-wiki`；要点补「过滤选择性从低到高会改变预过滤/后过滤/过滤图策略的最优选择，权限过滤必须早于生成」。
- `app.rag.hybrid.lexical-dense`：来源补 `bm25-scale-2026`、`fusion-tax-2026`；要点补「稀疏擅长精确术语/编号，稠密擅长同义改写；混合不是单调增益，融合权重与查询分布决定收益」。
- `app.rag.hybrid.query`：来源补 `rafe-2024`、`dmqr-rag-2024`；要点补「多查询改写用排序反馈或多样性目标提升召回，但会引入查询漂移、延迟与额外 token 成本」。
- `app.rag.hybrid.hyde`：来源补 `revisiting-hyde-2025`、`rag-survey-2024`；要点补「HyDE 用模型生成的假设文档桥接查询-文档语义，假设文档可能幻觉并放大偏差，需与真实改写/重排对比」。
- `app.rag.hybrid.fusion`：来源补 `fusion-tax-2026`、`bm25-scale-2026`；要点补「RRF 对分数尺度不敏感、实现简单；但融合前召回质量与权重比公式更关键，多路噪声可能让混合检索变差（Fusion Tax）」。
- `app.rag.rerank.cross`：来源补 `qwen3-embedding-2025`、`rerank-survey-2025`；要点补「交叉编码器逐候选打分精度高但成本随候选数线性增长；现代重排模型（Qwen3-Reranker 等）支持多语言与指令」。
- `app.rag.rerank.ltr`：来源补 `rerank-survey-2025`、`lambdamart-2010`；要点补「学习排序从特征工程/LambdaMART 演进到预训练模型与生成式重排；训练目标从点式到列表式」。
- `app.rag.rerank.llm`：来源补 `rank-r1-2025`、`rerank-survey-2025`；要点补「LLM 重排与推理式重排（Rank-R1）提升复杂相关性判断，但延迟、成本与输出解析是瓶颈」。
- `app.rag.rerank.pipeline`：来源补 `rerank-survey-2025`、`rag-best-practices-2024`；要点补「多阶段管线需按预算分配候选数与模型，端到端召回上限由首阶段决定」。
- `app.rag.arch.naive`：来源补 `rag-survey-2024`、`rag-2020`；要点补「Naive RAG 的分块、检索、生成三段误差会传播；单次检索无法处理多跳与需澄清查询」。
- `app.rag.arch.advanced`：来源补 `rag-best-practices-2024`、`rag-survey-2024`；要点补「检索前（改写/扩展）与检索后（重排/压缩）增强提升精度但增加延迟与组件耦合，需要端到端评估」。
- `app.rag.arch.modular`：来源补 `modular-rag-2024`、`rag-survey-2024`；要点补「模块化 RAG 将检索、路由、融合、记忆与生成解耦，编排灵活但引入接口与一致性成本」。
- `app.rag.arch.adaptive`：来源补 `adaptive-rag-2024`、`agentic-rag-survey-2025`；要点补「自适应检索先判断是否需要检索、检索轮数与来源；路由错误会导致遗漏或多余调用」。
- `app.rag.grounded.citation`：来源补 `citeguard-2025`、`alce-2023`；要点补「引用评估区分引用存在、引用正确与引用支持结论；CiteGuard 等后验校验提升句级归因可信度」。
- `app.rag.grounded.verify`：来源补 `citeguard-2025`、`crag-2024`；要点补「验证/纠错在检索错误或答案冲突时提升可靠性，但增加调用成本与误拒风险，需设定停止条件」。
- `app.rag.grounded.conflict`：来源补 `knowledge-conflicts-2024`、`rag-survey-2024`；要点补「知识冲突需按时间、来源权威、证据一致性与用户上下文裁决；系统应记录元数据并支持拒答/并列」。
- `app.rag.grounded.halluc`：来源补 `ragtruth-2024`、`factscore-2023`；要点补「RAG 幻觉可发生在检索缺失、证据误读与生成无依据三段；RAGTruth 提供细粒度标注用于诊断」。
- `app.rag.structured.kg`：来源补 `lightrag-2024`、`graphrag-under-fire-2025`；要点补「知识图谱检索可沿关系路径推理（ToG），但三元组抽取、实体链接与图更新是工程瓶颈」。
- `app.rag.structured.graphrag`：来源补 `lightrag-2024`、`graphrag-under-fire-2025`；要点补「GraphRAG 用实体-关系图与社区摘要支持全局问题，索引成本高、增量难，且对图投毒敏感（GraphRAG under Fire 2025）」。
- `app.rag.structured.tree`：来源补 `hipporag2-2025`、`raptor-2024`；要点补「层级树（RAPTOR）与图记忆（HippoRAG 2）用多粒度抽象连接局部证据与全局问题，代价是构建与更新成本」。
- `app.rag.structured.rows`：来源补 `rag-survey-2024`、`neo4j-genai-docs`；要点补「表格/数据库问答需要 schema 链接、查询生成与结果校验，不能只把表格文本化」。
- `app.rag.multimodal.parsing`：来源补 `mmrag-survey-2025`、`docling-2024`；要点补「版面/表格/公式的解析质量决定多模态 RAG 上限；OCR 错误会贯穿检索与生成」。
- `app.rag.multimodal.visual`：来源补 `mmrag-survey-2025`、`colpali-2024`；要点补「页面图像直接嵌入（ColPali）保留版面与图表信息，避免解析损失；索引存储与检索延迟更高」。
- `app.rag.multimodal.longdoc`：来源补 `mmrag-survey-2025`、`longrag-2024`；要点补「长文档需分层摘要、检索或两者结合；全局摘要容易丢细节，局部检索难回答跨章问题」。
- `app.rag.multimodal.ragpipe`：来源补 `mmrag-survey-2025`、`visrag-2024`；要点补「多模态 RAG 管线需决定何时用文本化、视觉检索或混合融合，按任务类型与成本预算选择」。
- `app.rag.agentic.loop`：来源补 `agentic-rag-survey-2025`、`react-2022`；要点补「推理-检索循环要有停止条件、预算与证据状态；无约束循环带来成本与错误累积」。
- `app.rag.agentic.multihop`：来源补 `deepresearcher-2025`、`multihop-rag-2024`；要点补「多跳问题需分解子问题、跨轮维护证据与实体；错误子问题会级联污染后续检索」。
- `app.rag.agentic.learning`：来源补 `r1-searcher-2025`、`deepresearcher-2025`；要点补「RL 训练搜索策略（Search-R1、R1-Searcher、DeepResearcher）将检索决策内化到策略，依赖可验证奖励与稳定环境」。
- `app.rag.agentic.orchestration`：来源补 `agentic-rag-survey-2025`、`anthropic-agents-2024`；要点补「多代理/编排把检索、验证、生成分角色，但通信、上下文与失败传播成本需控制」。
- `app.rag.eval.retrieval`：来源补 `bright-2024`、`erag-2024`；要点补「检索评估覆盖 recall/hit/nDCG/MRR，但高召回不等于高生成收益；BRIGHT 展示推理密集型检索的失败」。
- `app.rag.eval.generation`：来源补 `ragchecker-2024`、`ragtruth-2024`；要点补「生成评估分开测忠实性、答案相关性与上下文利用；RAGChecker/RAGTruth 支持细粒度诊断」。
- `app.rag.eval.e2e`：来源补 `crag-benchmark-2024`、`multihop-rag-2024`；要点补「端到端基准覆盖噪声、多跳、拒答与时效，需报告数据分布与评测器」。
- `app.rag.eval.rubric`：来源补 `rag-enterprises-2024`、`ragas-docs`；要点补「企业 RAG 失败常来自数据质量、权限与流程而非模型；离线 rubric 与在线指标需相互校准」。
- `app.rag.production.permission`：来源补 `rag-best-practices-2024`、`pinecone-index-docs`；要点补「权限过滤需贯穿检索、重排、缓存与生成上下文，避免检索后截断与跨租户缓存泄露」。
- `app.rag.production.lifecycle`：来源补 `llamaindex-production`、`pinecone-delete-docs`；要点补「增量索引、删除与回滚需传播到向量、摘要、图与缓存，并支持重建与版本化」。
- `app.rag.production.cost`：来源补 `cacheblend-2024`、`vcache-2025`；要点补「缓存检索结果、KV 前缀与答案可降本，但需处理陈旧、权限、失效与提示缓存侧信道」。
- `app.rag.production.security`：来源补 `graphrag-under-fire-2025`、`cacheprobe-2026`；要点补「知识库投毒、成员推断、图投毒与缓存审计构成 RAG 特有攻击面；需来源认证、去重审查与最小权限」。

---

## 2024–2026 前沿与争议

1. **稀疏回归与大模型时代的检索范式**：BM25 Wins at Scale（2026，预印本）在特定大规模 RAG 对比中发现强稀疏基线具竞争力；与「全量稠密化」叙事形成争议。条件涉及语料、嵌入模型、查询分布与成本口径，不能写成「BM25 全面胜出」。
2. **推理密集型检索与重排**：BRIGHT（2024）显示查询常需推理才能判断相关性；Rank-R1（2025）用 RL 训练推理式重排器；Qwen3-Embedding（2025）把 LLM 能力迁移到嵌入/重排。争议：推理增强的延迟/成本与收益边界、重排器对训练分布的泛化。
3. **混合检索的代价**：Fusion Tax（2026）给出混合检索可能变差的诊断；RRF 不是默认最优。开放问题：如何在查询级预测混合增益并动态选择融合策略。
4. **查询理解**：RaFe/DMQR-RAG（2024）用排序反馈与多查询改写提升召回；HyDE 再评估（2025）反思假设文档方法的收益来源与偏差。
5. **图与层级检索**：GraphRAG（2024）→ LightRAG（2024）→ HippoRAG 2（2025）；GraphRAG under Fire（2025）揭示投毒风险。争议：索引成本、动态更新、全局问答收益的可复现性。
6. **多模态 RAG**：ColPali（2024）、VisRAG（2024）、MM-RAG Survey（2025）推动「解析成文本 vs 直接视觉检索」的路线竞争；开放问题：表格/图表/扫描件的检索粒度、存储成本与跨页推理。
7. **Agentic RAG 与 RL 搜索**：Agentic RAG Survey（2025）、Search-R1（2025）、R1-Searcher（2025）、DeepResearcher（2025）。争议：模块化 RAG 与 Agentic RAG 在多跳任务上的成本-成功率；自主检索的可控性、错误累积与可观测性。
8. **RAG 评测细粒度化**：RAGChecker（2024）、RAGTruth（2024）、eRAG（2024）、CRAG Benchmark（2024）、MultiHop-RAG（2024）与企业 RAG 失败分析（2024）。开放问题：自动裁判与人工一致性、引用级忠实度、线上分布漂移。
9. **生产与安全**：RAGCache/CacheBlend（2024）、vCache（2025）、提示缓存审计（2025–2026）、MIA-RAG（2025）、PoisonedRAG（2024）、GraphRAG under Fire（2025）。开放问题：删除传播、权限过滤与缓存隔离、投毒检测的召回/误报。
10. **RAG 与长上下文**：RAG or Long-Context（2024）、In Defense of RAG（2024）与 Long-Context Survey（2025）共同指向混合方案：检索缩小证据集，长上下文承载关键章节，按成本/延迟/时效选择。

## 来源核验记录

- 已核对（arXiv API）：`rag-survey-2024`（2404.10981）、`bright-2024`（2407.12883）、`qwen3-embedding-2025`（2506.05176）、`m3-embedding-2024`（2402.03216）、`rank-r1-2025`（2503.06034）、`rerank-survey-2025`（2512.16236）、`lightrag-2024`（2410.05779）、`hipporag2-2025`（2502.14802）、`mmrag-survey-2025`（2504.08748）、`r1-searcher-2025`（2503.05592）、`deepresearcher-2025`（2504.03160）、`graphrag-under-fire-2025`（2501.14050）、`rag-enterprises-2024`（2406.04369）、`raft-2024`（2403.10131）、`replug-2023`（2301.12652）、`rag-vs-finetune-2024`（2401.08406）、`spann-2021`（2111.08566）、`filtered-ann-survey-2025`（2505.06501）、`rafe-2024`（2405.14431）、`dmqr-rag-2024`（2411.13154）、`fusion-tax-2026`（2610.30612）、`auditing-prompt-caching-2025`（2502.07776）、`cacheprobe-2026`（2605.30613）、`citeguard-2025`（2510.17853）、`revisiting-hyde-2025`（2511.19349）；既有来源 `bm25-scale-2026`、`self-rag-2023`、`crag-2024`、`agentic-rag-survey-2025`、`search-r1-2025`、`search-o1-2025`、`rag-best-practices-2024`、`ragchecker-2024`、`ragtruth-2024`、`erag-2024`、`crag-benchmark-2024`、`crud-rag-2024`、`multihop-rag-2024`、`ragas-2023`、`ares-2023`、`graphrag-2024`、`graph-rag-survey-2024`、`raptor-2024`、`hipporag-2024`、`colpali-2024`、`visrag-2024`、`docling-2024`、`nougat-2023`、`longrag-2024`、`poisonedrag-2024`、`mia-rag-2025`、`ragcache-2024`、`cacheblend-2024`、`vcache-2025` 均已在库中并核对标题/年份。
- 已访问页面：Microsoft Research DiskANN 页面（200）、FAISS wiki（既有）、Pinecone/LlamaIndex/Neo4j 文档（既有/可达）、Anthropic Contextual Retrieval（既有）。
- 未核验/需条件化：`fusion-tax-2026`、`bm25-scale-2026` 等 2026 预印本仅作为方向性证据，正文须标注预印本、模型/数据条件，不得写成普适规律。

## 边界与取舍

- **不新建「检索增强微调」主题**：在 `app.rag.arch` 下新增 1 单元，与 Naive/Advanced/Modular/Adaptive 并列；训练监督细节留在 `core.posttrain.sft`。
- **不新建「磁盘向量库」主题**：`app.rag.ann` 添加第 5 单元 `disk`，与图/倒排/权衡/过滤同主题；向量数据库系统概念仍引 `vectordb-2023`。
- **不把评估搬到 `ev.eval.rag`**：跨域职责分工——`ev.eval.rag` 讲评测理论与指标定义，`app.rag.eval` 讲 RAG 管线中如何构建与使用评估；本领域内容通过 related 链接交叉引用。
- **安全问题归属**：提示注入攻击/防御原理在 `app.prompt.injection` 与 `ev.safe.attack`；`app.rag.production.security` 只讲检索知识库与缓存层的特有风险。
- **新增 2 个单元后**：`app.rag` 为 13 主题 / 55 单元（53 + 2），`ann` 与 `arch` 各 5 单元。
