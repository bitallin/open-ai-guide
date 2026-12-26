# RAG 与搜索算法工程师职业指南 · 岗位调研日志

## 调研范围与方法

- 调研日期：2026-12-26。检索对象为 2026-12 可访问的官方 ATS 接口与招聘页面原文（OpenAI/Cohere/Perplexity/Pinecone/Notion/Pinterest 的 Ashby posting API 或 Greenhouse board API，Elastic/Databricks/Airbnb/Glean/Anthropic 的 Greenhouse board API，腾讯招聘官方 `Query`/`ByPostId` 接口），以企业官方发布原文为一手证据；不使用第三方聚合页、搜索摘要或薪资传闻证明职责与门槛。
- 岗位识别不按 title 字面：同时检索 Search、Retrieval、Ranking/Relevance、RAG、Query Understanding、Knowledge Platform、Vector Search、Search Quality、Memory & Search、搜索算法、RAG 架构、向量存储、搜索 Planner、AI 搜索引擎等，按“实际负责召回—排序—RAG—评估—平台中的哪一段问题”归类。
- 证据分级：A 级 = 官方岗位正文可读且含具体职责/条件（本指南 30 条，来自 11 家组织），用于能力建模与边界；论文、技术报告、官方文档与课程用于机制、趋势和开放问题，不用于证明招聘门槛。岗位样本是 2026-12 的截面，不代表全行业所有岗位。
- 数据文件：`output/research/rag-jobs.json` 保存 30 条岗位元数据；`output/research/rag-jobs-raw.json` 保存抓取正文，供复核（`output/` 不入库）。

## 30 条 A 级岗位样本

| ID | 组织 | 岗位原文 | 地点 / 发布 | 职责信号 | 特定条件（不外推） |
| --- | --- | --- | --- | --- | --- |
| J-RS-01 | OpenAI | [Software Engineer, Foundations Search](https://jobs.ashbyhq.com/openai/40ed6975-ef61-4807-b748-37c2fa2b76c7) | San Francisco / 2026-04-14 | 建设并扩展索引、检索管线与 serving 层，支撑 dense/sparse/hybrid 检索、低延迟实时模型交互、agentic workflow 的模型—系统接口，并负责性能、可靠性与可观测性。 | Foundations Search 面向模型与 agent 的检索底座；强调系统/索引/服务能力，不是纯算法岗。 |
| J-RS-02 | OpenAI | [Software Engineer, Space Foundations — Search & Databases](https://jobs.ashbyhq.com/openai/f3f3ba4c-cc37-44fe-a8b1-5aa4553c3092) | Seattle / 2026-11-24 | 端到端负责产品内搜索从数据系统到用户体验的改进；诊断延迟与准确率、随数据增长扩展系统、度量改动影响，并在延迟/准确率/可靠性间取舍。 | 数据库与分布式数据系统背景、产品团队内嵌；体现“搜索是产品体验问题”而非只做离线模型。 |
| J-RS-03 | Cohere | [Member of Technical Staff, Search](https://jobs.ashbyhq.com/cohere/d5cc437c-2397-4c1a-9d12-3a2bf64d98ea) | United States / 2026-11-17 | 设计、训练并改进 embedding 与 reranker 模型；建设高质量检索数据与训练/评估管线；与 serving、产品团队协作把语义检索模型投产。 | 偏语义检索模型研发（embedding/reranker）且与企业搜索业务结合；不要求所有搜索岗都训练基座模型。 |
| J-RS-04 | Perplexity | [Member of Technical Staff (Machine Learning Engineer, Search)](https://jobs.ashbyhq.com/Perplexity/0190699f-010b-44f2-8399-278899fef018) | Belgrade / 2025-03-25 | 训练与评估检索、排序、分类模型（含 LLM）；构建 RAG grounding 管线；部署从 boosting 到 LLM 的模型，并对搜索质量、延迟与成本负责。 | 要求 5 年以上搜索/推荐经验；是搜索 ML 全栈岗，覆盖模型与 RAG 管线。 |
| J-RS-05 | Perplexity | [Member of Technical Staff (Answer Quality & Evals)](https://jobs.ashbyhq.com/Perplexity/7755eb0a-0f51-4286-b75e-591e44c741bc) | San Francisco / 2026-04-13 | 建设可复现、可行动的评测基础设施；回放并分析 agent trace 复现线上行为、定位失败；把回答质量问题转成评测、分析与产品改进。 | 评测平台/数据系统方向；强调 trace、离线回放与生产一致性，而非只做标注。 |
| J-RS-06 | Perplexity | [Member of Technical Staff (Machine Learning Engineer, Ranking Quality - Search)](https://jobs.ashbyhq.com/Perplexity/19d8bcfd-e493-4b3a-b8fd-11a2a6502da2) | Belgrade / 2026-08-12 | 端到端负责排序质量：定义评估、定位瓶颈、训练神经/LLM 排序模型、建设特征计算与低延迟多阶段级联、监控上线；权衡质量、延迟、可靠性与成本。 | 中后期排序专家方向；要求拥有大规模生产排序系统或一类质量问题的完整所有权。 |
| J-RS-07 | Perplexity | [Member of Technical Staff (Search Core, Indexing & Data Pipeline Stream)](https://jobs.ashbyhq.com/Perplexity/89750227-f7fe-4e9f-bcdd-eada353163fd) | Belgrade / 2026-09-18 | 面向十亿级页面设计索引管线、存储格式、流批数据处理与核心搜索引擎组件，追求多线程/并发与系统级性能；覆盖索引、检索与排序系统。 | 系统编程（Rust/C++）与流批平台方向，是搜索核心基础设施分支而非模型算法岗。 |
| J-RS-08 | Perplexity | [Member of Technical Staff (Machine Learning Engineer, Search Agent RL)](https://jobs.ashbyhq.com/Perplexity/9cec9b33-06f2-4ba1-8c9e-20a598361ca2) | Belgrade / 2026-10-06 | 用后训练/RL 改进推理、搜索、工具使用与多步任务；训练与评估多 agent 协作；改进检索/排序与 agent 搜索接口；建设数据、奖励与评测，端到端验证质量/延迟/成本。 | 搜索与 Agent RL 交叉方向；需模型后训练、检索和 harness 的复合背景，2026 年新出现的前沿岗位形态。 |
| J-RS-09 | Perplexity | [Member of Technical Staff (Software Engineer, Enterprise Knowledge Platform)](https://jobs.ashbyhq.com/Perplexity/daafcaba-cc39-487a-b941-d7a407753788) | San Francisco / 2026-06-15 | 建设连接企业系统的连接器运行时、知识层与 MCP/CLI 工具；让 agent 理解组织数据与术语，并在权限约束下可靠发现和使用工具/知识。 | 企业知识平台与权限感知 agent 工具方向；重心是连接器、语义模型与平台，而非排序模型。 |
| J-RS-10 | Pinecone | [Senior/Staff Software Engineer, Search & Retrieval Infrastructure](https://jobs.ashbyhq.com/pinecone/7ef089cb-a721-4ad8-a6d0-c390e64991d2) | US Remote / 2026-11-19 | 建设面向 agentic 系统的检索平台：query planning、语义/混合/元数据感知检索、结构化与非结构化索引管线、知识图谱构建、检索编排、评估与可观测性，优化延迟/吞吐/成本。 | 向量数据库厂商的平台型岗位；要求 6+ 年后端与分布式系统经验。 |
| J-RS-11 | Elastic | [Senior Software Engineer - Search Engineering - Elasticsearch](https://jobs.elastic.co/jobs?gh_jid=8476465&gh_jid=8476465) | Europe / 2026-12-11 | 参与 Elasticsearch 核心搜索基础设施，负责索引、检索与相关性；用搜索数据结构与检索算法改进大规模分布式检索。 | 开源搜索引擎内核方向（Lucene/Java 生态）；不代表所有 RAG 岗都要改搜索引擎内核。 |
| J-RS-12 | Elastic | [Consulting Architect - Search](https://jobs.elastic.co/jobs?gh_jid=8352728&gh_jid=8352728) | United States / 2026-12-08 | 为企业设计/治理大规模 Elasticsearch 集群：容量规划、mapping、shard 策略、ILM、CCR/CCS；落地 kNN/ANN/ELSER/混合检索/RAG；调优高 QPS 索引与查询、堆/GC、segment merge 与 sub-second SLA。 | 企业咨询架构方向；把分布式集群治理、容量/成本与搜索相关性放在同一岗位，年资较高。 |
| J-RS-13 | Elastic | [Principal Software Developer - Vector Search - Elasticsearch](https://jobs.elastic.co/jobs?gh_jid=8407510&gh_jid=8407510) | Canada / 2026-12-08 | 负责 Elasticsearch 向量相似度搜索的特性设计、实现与性能，覆盖 HNSW/IVF 等向量索引与搜索相关性；可能深入算法、数据结构与系统/硬件层。 | Principal 级向量检索引擎方向；要求 Java 与大用户量平台经验。 |
| J-RS-14 | Databricks | [Staff Software Engineer, Search Quality](https://databricks.com/company/careers/open-positions/job?gh_jid=8295792002) | Mountain View / 2026-12-04 | 主导搜索质量技术方向：排序架构、相关性模型与评估系统；解决 ranking、query understanding、hybrid/multimodal retrieval；训练生产级排序/重排模型并保证质量、延迟与资源效率。 | Staff 级、要求 10+ 年搜索/排序/推荐经验；同时覆盖传统 IR、表示学习与神经排序。 |
| J-RS-15 | Airbnb | [Senior Machine Learning Engineer, Query Intelligence](https://careers.airbnb.com/positions/8065789?gh_jid=8065789) | United States / 2026-12-15 | 负责搜索入口的 query intelligence：自动补全/smart compose、序列标注与 NER、query 扩展、意图分类、用户/查询意图建模，并支撑自然语言与多模态搜索。 | 查询理解专精方向；旅游/房源垂直域与多模态 query 是业务条件。 |
| J-RS-16 | Airbnb | [Senior Machine Learning Engineer, Relevance](https://careers.airbnb.com/positions/8351417?gh_jid=8351417) | United States / 2026-12-18 | 建设端到端搜索排序模型与生态，优化多业务目标；覆盖数据管线、特征/模型创新、serving 与实验效率，并处理漂移、可解释性与线上线下一致性。 | 排序/相关性全链路 ML 方向；需要 5+ 年工业 ML，搜索与推荐共享底座。 |
| J-RS-17 | Anthropic | [Senior + Software Engineer, Search](https://job-boards.greenhouse.io/anthropic/jobs/5422684008) | SF/NYC / 2026-12-15 | 从零建设 Claude 的搜索平台：设计实现核心搜索系统、建立衡量并改进搜索质量的指标与工具、增强搜索算法和索引机制以提升准确率与效率。 | 要求 5+ 年分布式系统经验；搜索平台从 0 到 1，强调搜索基础（索引、检索、排序）与工程。 |
| J-RS-18 | Anthropic | [Staff+ Software Engineer, Memory & Search](https://job-boards.greenhouse.io/anthropic/jobs/5456453008) | SF/NYC/Seattle / 2026-12-10 | 负责跨产品的记忆与搜索：记忆服务、索引、检索与向量搜索，以及模型在 agentic loop 中何时搜索、如何排序/呈现结果与用户编辑/同意边界。 | 偏产品工程与记忆/搜索交叉，涉及隐私、同意与企业控制；是 2026 年“记忆即检索”岗位信号。 |
| J-RS-19 | Glean | [Machine Learning Engineer, Search Quality](https://job-boards.greenhouse.io/gleanwork/jobs/4006735005) | Mountain View / SF / 2026-12-21 | 建设企业搜索与助手：query/document understanding、领域适配语言模型、自然语言问答、评估与实验；发明个性化信号、训练信号交互排序模型、把 LLM 与搜索结合回答复杂问题。 | 企业知识搜索与个性化方向；要求 2+ 年 ML/应用 AI 经验，体现初级/中级入口。 |
| J-RS-20 | Pinterest | [Staff Machine Learning Engineer, Homefeed & Search Quality](https://www.pinterestcareers.com/jobs/?gh_jid=8346516) | SF/Remote / 2026-12-23 | 负责 Homefeed、Search、Related Pins 的检索、排序与混排；用 transformer 用户/内容模型做排序，强调长期价值、相关性、质量与多表面共享模型。 | Staff 级排序与混排方向；推荐/搜索边界模糊，长期价值而非单次点击的优化目标值得区分。 |
| J-RS-21 | Pinterest | [Sr. Staff Software Engineer - Delivery Retrieval Infrastructure](https://www.pinterestcareers.com/jobs/?gh_jid=8244282) | SF/Palo Alto / 2026-12-18 | 制定检索基础设施多年技术战略；建设大规模分布式检索、定向与索引系统，在容量增长约 10× 时同时改善延迟、新鲜度、可靠性与成本。 | 检索基础设施/容量方向；广告与核心分发是业务特定场景，但容量/新鲜度/成本三角具通用性。 |
| J-RS-22 | 腾讯 | [RAG技术负责人/架构师](https://careers.tencent.com/detail.html?postId=1997832256168812544) | 深圳 / 2026-12-10 | 负责超大规模 RAG 端到端架构设计、技术选型与落地；持续优化性能、召回率与准确率；带领技术方向。要求混合（语义+全文）搜索架构、Embedding、Prompt 与多模态数据提取/清洗/结构化经验。 | 要求 5 年以上后台、3 年分布式架构、2 年大规模 RAG/混合搜索；是负责人而不是初级模型岗。 |
| J-RS-23 | 腾讯 | [AI搜索引擎研发专家/工程师（上海/深圳/北京）](https://careers.tencent.com/detail.html?postId=2080545048625332224) | 上海 / 2026-12-23 | 负责多模态数据检索与漏斗系统、分布式搜索引擎端到端研发运维、索引结构/查询性能、离线到在线索引同步与一致性；优化倒排/正排/向量/BitSet，熟悉 Segment、BM25/TF-IDF、Filter、Hybrid Search 与召回—粗排—精排—重排漏斗。 | 搜索核心引擎工程岗；对 Segment/索引/漏斗的深度要求高于一般 RAG 应用岗，体现“搜索”半边。 |
| J-RS-24 | 腾讯 | [微信小程序-搜索算法工程师-Agent方向](https://careers.tencent.com/detail.html?postId=2086789751029022720) | 广州 / 2026-12-11 | 负责 Agent 场景搜索全链路：Query 理解、多路召回、粗排、精排、重排；做 Query 改写 SFT/蒸馏、领域 Embedding 后训练、Cross-Encoder/LLM Rerank；建设评估体系、数据飞轮与 A/B。 | 2 年以上搜索/NLP/IR 经验；反映国内搜索岗把“大模型微调 + 全链路排序 + 实验”合并要求的趋势。 |
| J-RS-25 | 腾讯 | [微信搜索-大模型算法工程师-搜索 Planner 方向](https://careers.tencent.com/detail.html?postId=2091832458562682880) | 广州 / 2026-11-27 | 用 LLM 做搜索 Planner：纠错、归一化、意图补全、语义扩展；建设 SFT/RLHF/DPO 数据与训练管线；处理长度偏差、类别不平衡、训练—推理一致性；设计 constrained decoding、early stopping、多路改写并行召回与评估闭环。 | 微信搜索 Planner 是专门化方向；要求 2 年大模型/NLP/搜索经验与后训练实操，不能当作所有搜索岗的统一门槛。 |
| J-RS-26 | 腾讯 | [微信搜索-高级研究员-大模型应用搜索方向](https://careers.tencent.com/detail.html?postId=2091790925369094144) | 广州 / 2026-12-23 | 主导视频搜索排序的大模型化升级，把生成式排序用于精排/混排；融合视频多模内容、用户长短期兴趣与搜索上下文，建设满意度/相关性联合建模、后训练与数据飞轮，并跟踪生成式检索/Reasoning/Agentic Search。 | 视频搜索、多模态与生成式排序是业务特定前沿；需要千卡训练/大规模在线推理经验，属于高级研究岗。 |
| J-RS-27 | 腾讯 | [企业微信-向量存储研发工程师-（成都/北京）](https://careers.tencent.com/detail.html?postId=1976128427379548160) | 广州 / 2026-12-11 | 设计、开发与优化向量数据库，应用 LSH/IVF/HNSW 等索引提升检索效率与精度，解决大规模向量处理与分布式存储计算问题，负责内核与性能调优。 | 向量数据库内核方向（C++/Rust/Go/Java、Faiss、Milvus/Qdrant）；是检索基础设施分支，不是所有 RAG 岗都需写存储引擎。 |
| J-RS-28 | 腾讯 | [微信搜索-AI Infra 工程师-大模型推理方向](https://careers.tencent.com/detail.html?postId=2062097137205952512) | 北京 / 2026-12-16 | 为 AI Search 与 Agent 优化 LLM/VLM 推理引擎；算子融合、量化、动态批处理、分布式 KV 缓存优化；与搜索算法联合设计大规模推理基础架构。 | 推理 Infra 与搜索算法协作，属于相邻岗位；本指南只覆盖其容量/延迟接口与缓存边界，不替代推理优化指南。 |
| J-RS-29 | 腾讯 | [微信搜索-LLM大模型推理研发高级工程师-研发优化](https://careers.tencent.com/detail.html?postId=2091790982050922496) | 北京 / 2026-12-25 | 面向搜索场景研发 SLM/LLM 推理模型与引擎性能/稳定性/成本；理解检索引擎、KV 服务等搜广推分布式系统，与搜索算法联合优化。 | 偏推理工程与系统优化，不是检索/排序算法本身；用于划清本项目与推理优化工程师的边界。 |
| J-RS-30 | 腾讯 | [微信搜索-AI Infra工程师-大模型后训练与RL方向](https://careers.tencent.com/detail.html?postId=2062097141408641024) | 广州 / 2026-12-16 | 建设大模型后训练与 RL 训练框架，支撑搜索场景大模型；与搜索算法团队共同设计高性能 AI 搜索模型。 | 后训练/RL Infra 方向；说明搜索团队内部已有独立后训练/RL 系统角色，搜索算法工程师应能提需求并验证，而非包办全部训练系统。 |

## 从岗位原文归纳的职责结构

- **检索底座与索引平台**：OpenAI Foundations Search、Perplexity Search Core、Anthropic Search、Elastic Search Engineering、腾讯 AI 搜索引擎都把索引、检索、serving、分布式数据与可靠性作为独立职责，核心不是“调向量库”，而是让十亿级语料可建、可查、可更新、可观测。
- **表示与召回模型**：Cohere Search、腾讯小程序搜索 Agent、Pinecone Search & Retrieval Infra 与腾讯 RAG 架构师强调 embedding/reranker 训练、hybrid retrieval、query planning、多路召回与漏斗；2026 年最明显的增量是领域 Embedding 后训练、SFT/蒸馏 query 改写与学习型稀疏/多向量表示，而不是只用通用 embedding API。
- **查询理解与搜索 Planner**：Airbnb Query Intelligence、腾讯搜索 Planner、Pinecone query planning 与 Glean 的 query/document understanding 共同表明，query 纠错/归一化、意图、实体、扩展、补全与多路改写已成为独立能力域，直接决定后续召回与排序上限。
- **排序、重排与生成式排序**：Perplexity Ranking Quality、Databricks Search Quality、Airbnb Relevance、Pinterest、腾讯视频搜索高级研究员覆盖多阶段排序、神经/LLM 重排、多目标优化、长期价值与生成式排序；要求同时处理质量、延迟、成本与线上反馈偏差。
- **RAG 架构、证据与评测**：Perplexity Answer Quality & Evals、Glean、腾讯 RAG 架构师与 Agent 搜索岗把“检索—生成—引用—归因—评估”作为闭环；评测基础设施、trace 回放、回答质量、评测集与线上实验的重要性与模型本身相当。
- **Agentic Search、记忆与知识平台**：Perplexity Search Agent RL、Anthropic Memory & Search、Perplexity Enterprise Knowledge Platform 与腾讯 Agent 方向岗位表明，检索正从“一次性 top-k”演化为“模型在循环中调用、规划、记忆与访问权限感知知识”；但其底座仍是稳定的检索接口、证据追踪和可复现评测。
- **搜索平台与工程经济性**：Elastic Consulting Architect、Pinterest Retrieval Infra、腾讯向量存储与 AI 搜索引擎岗位把容量、新鲜度、延迟/成本、多租户、索引生命周期与集群治理作为一等职责；这与“只做模型”有明确边界。

## 行业通用能力 vs 公司/岗位特定条件

### 行业通用能力（跨样本重复出现，并与论文/文档互证）

1. **IR 与评估基本功**：相关性定义、BM25/TF-IDF、倒排/正排/向量索引、Recall@k/MRR/nDCG、分阶段归因、统计显著性与在线 A/B；几乎所有搜索质量岗位都明确要求“理解评估与指标”。
2. **文档/语料理解与索引管线**：解析、版面、分块、元数据、权限、增量更新、版本/删除传播、索引压缩与新鲜度；RAG 的召回上限常由这一步决定，招聘原文中“索引管线/结构化与多模态数据”反复出现。
3. **稠密/稀疏/混合检索与 ANN**：双塔对比学习、hard negatives、embedding/reranker 微调、BNS/ColBERT/SPLADE 取舍、HNSW/IVF-PQ/DiskANN 选型、filtered ANN 与 hybrid fusion；从 Cohere 到腾讯、Pinecone、Elastic 均有覆盖。
4. **查询理解与 planning**：纠错、归一化、意图/实体、扩展、改写、分解、澄清与多路并行改写；从 Airbnb 到腾讯 Planner 与 Pinecone，说明它是独立能力而非“写 prompt”。
5. **多阶段排序与搜索排序学习**：召回→粗排→精排→重排、cross-encoder/LLM rerank、LTR 目标、位置偏差/点击反馈、多目标与线上实验；是搜索算法岗区别于一般 RAG 应用开发的核心深度。
6. **RAG 架构、证据链与模型协同**：naive/advanced/modular/adaptive、检索—生成联合训练（REPLUG/RAFT/self-RAG）、上下文组装、引用与声明级核验、冲突/拒答；企业场景最看重可验证性与可追溯性。
7. **结构化、多模态与 Agentic 检索**：GraphRAG/RAPTOR/Text-to-SQL、ColPali/VisRAG、IRCoT/ReAct/Search-R1、多跳证据追踪；岗位样本中多模态文档、视频搜索、Agent 搜索与记忆是 2025–2026 增长点。
8. **评估、实验与反馈闭环**：离线分层评测集、LLM 裁判校准、在线 A/B/interleaving、trace 回放、失败归因与回归门禁；Perplexity Answer Quality、Glean、腾讯 A/B 与 Databricks 都把评估作为交付物。
9. **搜索/RAG 平台治理与技术判断**：分布式索引、容量与成本、多租户权限与隐私、容灾/新鲜度/一致性、语料投毒与提示注入、发布治理；Elastic、Pinecone、Anthropic、Pinterest 与腾讯的岗位说明这些不是“运维附属品”。

### 公司/岗位特定条件（不得写成全行业硬门槛）

- **资历/地点/学位**：Anthropic、Databricks、Elastic、Pinecone、Pinterest 多为 Senior/Staff/Principal（5–10+ 年）；Glean 搜索质量岗仅要求 2+ 年，可作为中级入口；腾讯部分岗位 1–5 年不等。地点与 onsite/remote 要求属于招聘条件，不是能力门槛。
- **技术栈偏好**：Elasticsearch/Lucene/Java（Elastic）、Rust/C++ 系统编程（Perplexity Search Core）、Faiss/Milvus/Qdrant（腾讯向量存储）、PyTorch/LLM 训练栈（Cohere/腾讯）、特定云/数据平台（Databricks/OpenAI Space）；技术栈选择是团队形态，不等价于通用知识门槛。
- **业务形态**：企业搜索/知识管理（Glean、Elastic、Perplexity Enterprise）、开放网页搜索（Perplexity）、消费/旅行/内容搜索（Airbnb、Pinterest、微信搜索）、视频多模态搜索（腾讯高级研究员）、agentic system（Pinecone、Anthropic Memory & Search）；不同业务的查询分布、语料风险与指标权重差异很大。
- **专属基础设施与前沿方向**：OpenAI Space 内部数据库、腾讯微信搜索体系/内部框架、Elasticsearch 内核、Pinterest 广告分发、腾讯视频生成式排序；这些可作方向证据，不应写进所有初学者的必学清单。
- **相邻岗位边界**：腾讯推理 AI Infra（J-RS-28/29）与后训练 RL Infra（J-RS-30）是搜索组织内的系统/训练角色；RAG 与搜索算法工程师应能定义接口、理解延迟/KV/训练约束并验证收益，但不需要替代推理优化或 RL Infra 工程师。

## 趋势证据与判断边界

- **从“检索 + 拼接提示”到“可验证知识系统”**：岗位反复出现 RAG 端到端质量、引用/归因、Answer Quality 与 trace 回放；论文侧有 [RAGChecker](source:ragchecker-2024)、[RAGTruth](source:ragtruth-2024)、[CiteGuard](source:citeguard-2025)、[AbstentionBench](source:abstentionbench-2025) 等，评估从总分转向声明级诊断与拒答边界。
- **稀疏/稠密/混合不是替代而是互补**：[BM25 at Scale](source:bm25-scale-2026) 报告强稀疏基线在大规模 RAG 中仍有竞争力，[The Fusion Tax](source:fusion-tax-2026) 分析混合检索何时反而伤害效果，[BRIGHT](source:bright-2024) 揭示推理密集型检索仍难；岗位侧 Cohere/Pinecone/腾讯同时要求 hybrid 与 rerank，而非“向量替代一切”。
- **学习型稀疏、后期交互与多向量回归**：[SPLADE](source:splade-2021)、[ColBERT](source/colbert-2020)、[ColBERTv2](source/colbertv2-2021) 与 [Qwen3 Embedding](source:qwen3-embedding-2025) 表明表示学习正在向多粒度、稀疏可解释与多语言扩展；岗位侧对 embedding 后训练、领域适配与 ANN 索引效率同时提出要求。
- **查询理解成为 Planner/控制器**：腾讯搜索 Planner 明确覆盖纠错、归一化、意图补全、语义扩展、constrained decoding、early stopping 与多路改写并行召回；Airbnb Query Intelligence 覆盖补全、序列标注、扩展与意图建模。这已超出“查询改写 prompt”，进入数据、训练、解码与在线时延联合优化。
- **生成式检索/排序与 Agentic Search**：腾讯高级研究员岗位指向生成式排序、Reasoning 与 Agentic Search 布局；[Rank-R1](source:rank-r1-2025)、[Search-R1](source:search-r1-2025)、[R1-Searcher](source:r1-searcher-2025)、[DeepResearcher](source:deepresearcher-2025)、[Agentic RAG Survey](source:agentic-rag-survey-2025) 代表不同训练与编排路线，但都缺少统一的生产收益/成本证据，当前应作为进阶/试点而非冒充主流稳定范式。
- **记忆、权限与企业知识平台**：Anthropic Memory & Search、Perplexity Enterprise Knowledge Platform、Glean 企业图谱与连接器显示检索边界向“跨会话记忆、权限感知、组织语义模型”扩展；对应 [HippoRAG 2](source:hipporag2-2025)、[GraphRAG under Fire](source:graphrag-under-fire-2025) 与提示注入/隐私研究，但企业数据隔离和合规证据仍是落地瓶颈。
- **搜索基础设施的“老问题”重新变贵**：Pinterest 10× 容量下同时改善延迟/新鲜度/可靠性与成本、Elastic 大规模集群治理、腾讯 Segment/Index 同步与一致性说明：向量库和 LLM 没有消除分片副本、索引合并、缓存、容量与新鲜度问题；反而因 embedding 更新成本、混合查询与多租户权限而更复杂。
- **评估从离线榜单走向生产回放与统计决策**：Perplexity 的 trace 回放/评测平台、腾讯 A/B 体系、[TREC 2024 RAG Track](source:trec-rag)、[eRAG](source:erag-2024)与 [CRAG](source:crag-benchmark-2024) 都指向同一问题：静态基准不足以代表线上效用，需要分层切片、在线实验、长期指标与失败归因。

## 公开课程与技术资料对照

以下官方页面于 2026-12-26 访问，只用于校准知识结构、数学/系统深度与学习顺序，不作为招聘门槛或效果结论：

- [CS276: Information Retrieval and Web Search](https://web.stanford.edu/class/cs276/)（Stanford，公开课程大纲）：倒排索引、向量空间与概率检索、评估、排序学习、网页搜索与链接分析；支撑 S0 的 IR 与评估基础。
- [TREC 2024 RAG Track](https://trec-rag.github.io/)：共享语料、查询与 RAG 评估流程；支撑 S6 的分层评测与端到端归因。
- [Faiss Wiki: guidelines and index selection](https://github.com/facebookresearch/faiss/wiki)（官方文档）：索引选型、内存/速度/准确率权衡、IVF/PQ/HNSW 与 GPU 支持；支撑 S1–S2 的 ANN 工程判断。
- [Introduction to Information Retrieval](https://nlp.stanford.edu/IR-book/)（教材）：信息检索经典定义与评估理论；支撑 S0–S3 的概念与公式。
- [Ragas Documentation](https://docs.ragas.io/) 与 [RAGChecker](https://arxiv.org/abs/2408.08067)：RAG 组件/声明级评估的工程化口径；支撑 S6 的评测集与裁判校准。
- [Agentic Retrieval-Augmented Generation: A Survey](https://arxiv.org/abs/2501.09136) 与 [Deep Research Agents: A Systematic Examination and Roadmap](https://arxiv.org/abs/2506.18096)：Agentic RAG/深度研究的架构、训练与评估路线；支撑 S5 与前沿专题。

对照结论：高校课程与经典教材覆盖 IR、排序与评估的稳定内核；工业岗位额外要求文档/索引工程、表示模型后训练、查询 Planner、线上实验、容量/权限/安全与 Agentic 评测。本指南按“检索与评估基础 → 索引与表示 → 召回与查询 → 排序 → RAG 证据 → 多模态/Agentic → 评估实验 → 平台治理”递进，避免把框架 API 或单一向量库当作岗位核心。

## 局限与不确定性

1. 样本是 2026-12-26 某时点可访问的 30 条岗位，招聘页面会变动/下线；URL 与职责来自当次抓取，后续需复查有效性。
2. 样本偏美国头部 AI/搜索/数据公司与腾讯一家中国公司；不能代表全部地域、行业、资历、薪酬或学历标准。国内其他公司仅通过公开课程/技术资料间接校准，未作为 A 级招聘证据。
3. A 级证据证明“岗位需求存在/职责描述”，不证明某项算法或架构的普适效果、最优实现或面试标准答案；效果/机制判断必须结合论文、官方文档与自身复现。
4. 同一家公司（如 Perplexity、Elastic、腾讯）有多条岗位，按职责模式归纳而非按公司计数投票；岗位样本中的年限、地点、技术栈和业务形态已单独标注为特定条件。
5. 2025–2026 年预印本/博客仍可能变化；前沿专题会标注证据等级、适用规模与失败条件，不把“论文峰值”当成通用生产结论。
