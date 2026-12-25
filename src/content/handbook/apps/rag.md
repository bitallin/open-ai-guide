---
uid: app.rag
kind: branch
title: 信息检索与 RAG
description: 从 IR 基础、稠密检索、文档解析与 ANN 索引，到混合召回、重排、RAG 架构、证据核验、结构化与多模态检索、Agentic RAG、评估与生产治理，建立以证据质量、成本与可治理性为尺子的检索增强知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

模型参数里的知识有截止日期、无法追溯来源，也不能按租户权限裁剪；而企业知识大量散落在 PDF、表格、网页、工单、代码库与图像中。**检索增强生成（RAG）回答：如何从大规模异构语料中找出与问题相关的证据，按合适粒度与顺序组织进模型上下文，使生成内容可核验、可更新、可授权，并在成本与延迟预算内交付？** RAG 不是“向量库 + 大模型”的简单拼装，而是一条由**表示—索引—召回—排序—证据组织—生成—核验—评测—治理**组成的误差传播链。

可以把 RAG 看成一个带反馈的证据管线：查询先被理解与改写，检索器从稀疏/稠密/图/多模态索引中召回候选，重排器精排，证据经过压缩、核验与引用约束进入生成，评估与反馈再回头调整检索与生成。每一环都可能成为瓶颈：分块破坏语义、嵌入模型不匹配领域、ANN 参数牺牲召回、混合检索引入噪声、重排成本过高、生成忽略证据或错误引用、权限过滤不彻底、索引删除未传播。**RAG 系统的质量上限由召回决定，质量下限由生成与治理决定**，这是本方向贯穿始终的核心判断。

本方向同时面对一组结构性张力：

- **召回覆盖 vs 精度与延迟**：召回越多越可能包含答案，但长上下文噪声与重排成本上升；混合检索、多查询与 Agentic 检索可以补召回，也可能引入查询漂移与错误累积。
- **解析成文本 vs 保留版面/视觉表示**：文本化便于检索与压缩，却可能丢失表格、图表与版面关系；视觉检索（ColPali）保留信息但存储与检索成本更高。
- **扁平语义检索 vs 结构化/图检索**：向量检索擅长局部语义相似，图、树与数据库擅长关系、全局摘要与精确条件；二者各有成本与维护难点。
- **静态索引 vs 动态知识**：增量更新、删除传播、权限与时效要求索引版本化、缓存失效与审计；知识投毒与缓存侧信道则要求来源认证与隔离。
- **RAG vs 长上下文 vs 微调**：三者不是替代关系，而是在知识时效、更新成本、领域格式与推理成本之间取舍，常以混合方案使用。

本方向只建设理论、公式推导、手算估算与伪代码，不包含环境搭建、可运行向量库 Demo 或工程代码；向量索引的底层存储/操作系统机制属于 [存储层次与数据供给](topic:sys.hw.storage)，Agent 的规划循环与工具权限属于 [Agent 智能体](branch:agt.found)，评测统计理论属于 [模型与 Agent 评估](branch:ev.eval)。

## 知识树：十三个模块的分工与依赖

本方向由 13 个主题、55 个知识单元构成，按“基础检索 → 索引与高效召回 → 排序与架构 → 证据质量与知识形态 → 自主检索与评估 → 生产治理”组织：

<figure class="theory-figure">
<svg viewBox="0 0 740 310" role="img" aria-labelledby="rag-map-title rag-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rag-map-title">信息检索与 RAG 十三个模块的结构</title>
<desc id="rag-map-desc">底层是 IR 基础、稠密检索、文档解析/分块与 ANN 索引；中层是混合检索、重排与 RAG 架构；上层是证据核验、结构化/图检索、多模态与 Agentic RAG；横向贯穿评估与生产治理。</desc>
<defs><marker id="rag-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="18" width="168" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="22" y="42" font-weight="700">1 IR 基础</text><text x="22" y="60" font-size="10" fill="#586779">倒排 · TF-IDF · BM25</text>
<rect x="190" y="18" width="168" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="202" y="42" font-weight="700">2 稠密检索</text><text x="202" y="60" font-size="10" fill="#586779">DPR · REALM · ColBERT</text>
<rect x="370" y="18" width="168" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="382" y="42" font-weight="700">3 解析与索引</text><text x="382" y="60" font-size="10" fill="#586779">解析 · 分块 · 上下文 · 元数据</text>
<rect x="550" y="18" width="180" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="562" y="42" font-weight="700">4 ANN 索引</text><text x="562" y="60" font-size="10" fill="#586779">HNSW · IVF/PQ · DiskANN</text>
<rect x="10" y="102" width="168" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="22" y="126" font-weight="700">5 混合检索与查询理解</text><text x="22" y="144" font-size="10" fill="#586779">稀疏+稠密 · 改写 · HyDE · RRF</text>
<rect x="190" y="102" width="168" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="202" y="126" font-weight="700">6 重排</text><text x="202" y="144" font-size="10" fill="#586779">交叉编码 · LTR · LLM/推理重排</text>
<rect x="370" y="102" width="168" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="382" y="126" font-weight="700">7 RAG 架构</text><text x="382" y="144" font-size="10" fill="#586779">Naive · Advanced · Modular · 微调</text>
<rect x="550" y="102" width="180" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="562" y="126" font-weight="700">8 证据核验与引用</text><text x="562" y="144" font-size="10" fill="#586779">引用 · 验证 · 冲突 · 幻觉</text>
<rect x="10" y="186" width="168" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="22" y="210" font-weight="700">9 图与结构化 RAG</text><text x="22" y="228" font-size="10" fill="#586779">KG · GraphRAG · 树 · 表格</text>
<rect x="190" y="186" width="168" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="202" y="210" font-weight="700">10 多模态 RAG</text><text x="202" y="228" font-size="10" fill="#586779">版面 · ColPali · 长文档</text>
<rect x="370" y="186" width="168" height="56" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="382" y="210" font-weight="700">11 Agentic RAG</text><text x="382" y="228" font-size="10" fill="#586779">ReAct · 多跳 · RL 搜索</text>
<rect x="550" y="186" width="180" height="56" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="562" y="210" font-weight="700">12 RAG 评估</text><text x="562" y="228" font-size="10" fill="#586779">召回 · 忠实度 · 端到端</text>
<rect x="120" y="262" width="500" height="34" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/><text x="140" y="284" font-weight="700">13 生产化与治理：权限 · 增量/删除 · 缓存成本 · 投毒/隐私/模型安全</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#rag-map-arr)">
<path d="M178 46 H188"/><path d="M358 46 H368"/><path d="M538 46 H548"/>
<path d="M94 74 V100"/><path d="M274 74 V100"/><path d="M454 74 V100"/>
<path d="M178 130 H188"/><path d="M358 130 H368"/><path d="M538 130 H548"/>
<path d="M94 158 V184"/><path d="M274 158 V184"/><path d="M454 158 V184"/>
</g>
</svg>
<figcaption>图 1：底层检索与索引决定候选质量，中层查询理解、重排与架构决定证据顺序，上层处理证据核验、结构化/多模态与自主检索；评估与生产治理横向约束全链路。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [信息检索基础](topic:app.rag.ir) | 如何用词项模型计算相关性并进行可复现评估？ | 倒排索引、TF-IDF、BM25、TREC 与 nDCG/MRR；不展开神经表示（见稠密检索） |
| [稠密检索与表示](topic:app.rag.dense) | 如何用双塔/多向量表示语义相似，并训练嵌入？ | 双塔、DPR、REALM、ColBERT、对比学习与负例；嵌入模型选型引 BGE-M3/Qwen3-Embedding |
| [文档解析、分块与索引](topic:app.rag.index) | 原始异构文档如何变成可检索单元？ | 版面解析、分块策略、上下文增强、父子块、元数据与增量；多模态解析与 [多模态 RAG](topic:app.rag.multimodal) 分工 |
| [向量索引与近似最近邻](topic:app.rag.ann) | 如何以亚线性代价找到近似最近邻？ | HNSW、IVF-PQ、召回/延迟/内存权衡、过滤检索、DiskANN/SPANN 磁盘索引 |
| [混合检索与查询理解](topic:app.rag.hybrid) | 单一检索盲区如何用稀疏/稠密/多查询弥补？ | 稀疏-稠密互补、查询改写、HyDE、RRF 融合；与 Fusion Tax 反例 |
| [重排与学习排序](topic:app.rag.rerank) | 如何在首轮候选上做精细相关性判断？ | 交叉编码器、LTR、LLM/推理式重排、多阶段管线 |
| [RAG 架构演进](topic:app.rag.arch) | 检索与生成如何组织成可演进的管线？ | Naive/Advanced/Modular/Adaptive、检索增强微调（REPLUG/RAFT） |
| [证据核验、引用与幻觉](topic:app.rag.grounded) | 生成内容是否被证据支持、能否追溯与拒答？ | 句级引用、验证与纠错、冲突裁决、RAG 幻觉分解 |
| [图检索与结构化 RAG](topic:app.rag.structured) | 关系、层级与表格数据如何检索与推理？ | 知识图谱、GraphRAG/LightRAG、RAPTOR/HippoRAG 2、表格与数据库问答 |
| [多模态与长文档 RAG](topic:app.rag.multimodal) | 版面、图像、表格与长文档如何检索？ | 版面解析、ColPali/VisRAG 视觉检索、长文档聚合、多模态融合 |
| [Agentic RAG](topic:app.rag.agentic) | 模型如何自主决定检索、分解与迭代？ | 推理-检索循环、多跳分解、RL 搜索（Search-R1/R1-Searcher/DeepResearcher）、多代理编排 |
| [检索与 RAG 评估](topic:app.rag.eval) | 如何同时评估检索、生成与端到端价值？ | 检索指标、忠实度/相关性、端到端基准、评测集与在线度量 |
| [生产化与治理](topic:app.rag.production) | 权限、更新、成本与安全如何落地？ | 权限过滤、增量索引/删除传播、缓存与成本、投毒/隐私/模型治理 |

十三个主题保持唯一归属：BM25 与经典 IR 归主题 1，看双塔/对比学习归主题 2，解析与分块归主题 3，HNSW/IVF/DiskANN 归主题 4，融合与查询改写归主题 5，重排归主题 6，RAG 管线与微调归主题 7，引用/验证/冲突/幻觉归主题 8，图/树/表格归主题 9，视觉与多模态归主题 10，自主检索与 RL 搜索归主题 11，指标与评测集归主题 12，权限/增量/缓存/安全归主题 13。评测理论（指标定义、统计显著性、LLM 裁判偏差）在 [模型与 Agent 评估](branch:ev.eval) 展开，本方向只讲 RAG 语境下的应用与诊断。

## 在技术演进主线中的位置

检索增强生成是信息检索、神经网络表示与大语言模型三条脉络在 2020 年后的汇合。其演进主线见 [信息检索与 RAG 演进主线](story:app.rag)。

**前史：词项检索与学习排序（1990s–2019）。** 布尔检索、向量空间模型、TF-IDF 与 BM25 奠定了倒排索引、相关性打分与 TREC 评估体系；[Manning 等《Introduction to Information Retrieval》](source:ir-book) 与 Stanford [CS276](source:cs276) 课程是经典教材。BM25 的概率相关性框架（[BM25 综述](source:bm25-2009)）以其词频饱和、长度归一的简单公式长期作为强基线。随后神经排序从 monoBERT（[Passage Re-ranking with BERT](source:passage-bert-2019)）、monoT5（[monoT5](source:monot5-2020)）到 LambdaMART（[LambdaMART](source:lambdamart-2010)）与学习排序特征，为后来的重排与交叉编码器提供思想来源。局限是词项匹配对同义改写和语义查询不敏感，静态参数知识也无法更新与追溯。

**第一波：稠密检索与 RAG 诞生（2020–2022）。** DPR（[DPR](source:dpr-2020)）用双塔把问题与段落映射到同一向量空间，以对比学习与困难负例训练检索器；REALM（[REALM](source:realm-2020)）把检索融入预训练；ColBERT（[ColBERT](source:colbert-2020)）与 ColBERTv2（[ColBERTv2](source:colbertv2-2021)）以 token 级后期交互在效率和精度之间折中；Contriever（[Contriever](source:contriever-2021)）展示无监督对比学习检索。与此同时，RAG 原始论文（[RAG](source:rag-2020)，NeurIPS 2020）把检索器与生成器联合训练，FiD（[FiD](source:fid-2020)）逐文档编码提升开放域问答。2023 年的 RAG 综述（[RAG Survey 2023](source:rag-survey-2023)）把架构分为 Naive/Advanced/Modular，成为应用教育的通用框架。这一阶段的瓶颈是：单次检索噪声直接进入上下文，固定分块破坏语境，检索器与生成器训练成本高，多跳与需澄清的问题无从处理。

**第二波：索引与排序工程化（2022–2024）。** 向量检索规模化依赖 ANN 索引：HNSW（[HNSW](source:hnsw-2016)）的多层小世界图、FAISS（[FAISS](source:faiss-2017)）的 IVF/PQ 与 GPU 加速、ANN-Benchmarks（[ANN-Benchmarks](source:annbench-2018)）的召回-延迟评估；随后 DiskANN（[DiskANN](source:diskann-2019)）与 SPANN（[SPANN](source:spann-2021)）把十亿级索引扩展到 SSD，过滤 ANN 综述（[Filtered ANN Survey](source:filtered-ann-survey-2025)）系统整理向量-标量混合查询。查询侧出现 HyDE（[HyDE](source:hyde-2022)）、查询改写（[Query Rewriting](source:rewrite-read-2023)）、多路召回与 RRF（[RRF](source:rrf-2009)）；重排侧从交叉编码器发展到 LLM 重排（[RankGPT](source:rankgpt-2023)）与 2025 年的推理式重排（[Rank-R1](source:rank-r1-2025)）。RAG 管线侧的工程最佳实践（[Searching for Best Practices in RAG](source:rag-best-practices-2024)）通过消融给出“混合检索 + 重排 + 查询改写”等的收益条件，但也提醒：没有普适配方，组件叠加增加延迟与调试成本。

**第三波：架构分化与证据化（2024–2025）。** 一方面，架构从单次管线分化出模块化可编排 RAG（[Modular RAG](source:modular-rag-2024)）、自适应检索（[Adaptive-RAG](source:adaptive-rag-2024)）、Self-RAG（[Self-RAG](source:self-rag-2023)）与纠错式 CRAG（[CRAG](source:crag-2024)）；另一方面，检索增强微调把检索写进训练（[REPLUG](source:replug-2023)、[RAFT](source:raft-2024)），并与“RAG vs 微调”的取舍一起进入选型（[RAG vs Fine-tuning](source:rag-vs-finetune-2024)、[RAG Survey 2024](source:rag-survey-2024)）。证据形态从扁平块扩展到图、层级、表格与图像：GraphRAG（[GraphRAG](source:graphrag-2024)）用实体-关系图与社区摘要回答全局问题，LightRAG（[LightRAG](source:lightrag-2024)）降低图构建成本，RAPTOR（[RAPTOR](source:raptor-2024)）递归摘要构建树，HippoRAG 2（[HippoRAG 2](source:hipporag2-2025)）把结构化记忆与检索结合；视觉检索方面，ColPali（[ColPali](source:colpali-2024)）绕过文本解析直接嵌入页面图像，VisRAG（[VisRAG](source:visrag-2024)）系统比较多模态检索增强，Docling（[Docling](source:docling-2024)）与 Nougat（[Nougat](source:nougat-2023)）改进版面与公式解析，多模态 RAG 综述（[MM-RAG Survey](source:mmrag-survey-2025)）给出分类地图。证据质量的关注从“有没有引用”升级为“引用是否支持结论”：ALCE（[ALCE](source:alce-2023)）定义引用评估，FActScore（[FActScore](source:factscore-2023)）做原子事实检查，RAGTruth（[RAGTruth](source:ragtruth-2024)）提供细粒度幻觉语料，RAGChecker（[RAGChecker](source:ragchecker-2024)）做组件级诊断，CiteGuard（[CiteGuard](source:citeguard-2025)）用检索增强后验验证提升引用忠实度。

**第四波：Agentic 检索、规模化与治理（2025–2026）。** Agentic RAG 综述（[Agentic RAG Survey](source:agentic-rag-survey-2025)）整理自主检索的规划、工具与反思范式；Search-R1（[Search-R1](source:search-r1-2025)）、Search-o1（[Search-o1](source:search-o1-2025)）、R1-Searcher（[R1-Searcher](source:r1-searcher-2025)）与 DeepResearcher（[DeepResearcher](source:deepresearcher-2025)）用强化学习训练检索决策与深度研究能力，把“何时检索、检索几轮”内化到策略中。与此同时，两股反作用力提醒行业保持条件化：BM25 at Scale（[BM25 at Scale](source:bm25-scale-2026)，2026，预印本）在大规模 RAG 对比中发现强稀疏基线仍有竞争力；Fusion Tax（[Fusion Tax](source:fusion-tax-2026)，2026，预印本）指出混合检索在某些分布下反而变差；RAG 并不总能在企业落地（[RAG Does Not Work for Enterprises](source:rag-enterprises-2024)），症结常在数据、权限与流程。生产治理方面，RAGCache（[RAGCache](source:ragcache-2024)）、CacheBlend（[CacheBlend](source:cacheblend-2024)）与 vCache（[vCache](source:vcache-2025)）降低检索与 KV 成本；PoisonedRAG（[PoisonedRAG](source:poisonedrag-2024)）与 GraphRAG under Fire（[GraphRAG under Fire](source:graphrag-under-fire-2025)）展示知识库与图投毒；Riddle Me This! 的 Interrogation Attack（[Riddle Me This!](source:mia-rag-2025)）揭示成员推断风险；提示缓存审计（[Auditing Prompt Caching](source:auditing-prompt-caching-2025)）与 CacheProbe（[CacheProbe](source:cacheprobe-2026)）展示缓存隔离侧信道。

完整脉络可概括为：**从“词项匹配”到“语义表示”，从“单次检索”到“迭代/自主检索”，从“文本块”到“图/树/图像/结构化数据”，从“有无引用”到“证据核验与治理”**。每一次扩展都伴随新的成本、更新与安全约束，因此没有一种检索范式可以无条件替代另一种。

## 先修、关联与岗位路线

硬先修是 [词表示与分布语义](topic:fnd.nlp.words) 与 [模型评估与统计推断](topic:fnd.ml.statistics)；进入稠密检索需要 [表示学习与自监督](topic:fnd.ml.representation) 与 [注意力机制](topic:core.arch.attention)；ANN 依赖 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)。跨域关联如下：

- **核心模型**：嵌入/重排模型来自对齐与注意力机制（[注意力机制](topic:core.arch.attention)、[对比学习与跨模态对齐](topic:core.mm.alignment)）；生成器与长上下文能力见 [注意力机制](topic:core.arch.attention) 与 [上下文工程](topic:app.prompt.context)；微调方法见 [参数高效微调与蒸馏](topic:core.posttrain.peft)。
- **系统与存储**：向量索引的磁盘/内存层级、SSD 随机读写与数据供给见 [存储层次与数据供给](topic:sys.hw.storage)；推理侧 KV 与前缀缓存见 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [服务指标、调度与容量](topic:sys.inf.serving)；缓存审计与多租户隔离需要系统与安全协同。
- **应用提示**：查询改写、重排提示与证据布局和 [Prompt Engineering 与 Context Engineering](branch:app.prompt) 共享语言；上下文预算与 RAG/长上下文取舍见 [上下文工程](topic:app.prompt.context)。
- **Agent 领域**：ReAct、规划与工具调用在 [Agent 智能体](branch:agt.found) 与 [Agent Harness](branch:agt.harness) 展开；Agentic RAG 只讲检索决策与证据闭环，不重复通用 Agent 运行时。
- **评估与安全**：评测统计、裁判校准与安全攻防理论分别是 [模型与 Agent 评估](branch:ev.eval) 与 [安全、对齐与可解释性](branch:ev.safe) 的职责；本方向的评估与安全主题聚焦 RAG 管线特有指标与攻击面。

岗位路径上，本方向是 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的完整核心栈，也是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的 RAG 与工具增强阶段、**多模态算法工程师**（[多模态算法工程师](path:multimodal)）的多模态检索进阶、**推理优化工程师**（[推理优化工程师](path:inference)）的缓存与部署关联，以及 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）在多步检索上的先修。不同岗位的侧重不同：搜索算法岗强调召回/排序/索引与离线评估，应用工程师强调架构、证据与评测闭环，多模态岗强调版面/视觉检索，平台岗强调权限/增量/缓存与安全治理。

## 学习路线与学习成果

**路线 A：首次系统学习（基础 → 表示 → 索引 → 排序 → 架构 → 证据 → 专项 → 评估治理）。** 先读 [信息检索基础](topic:app.rag.ir)，推导 BM25 与评估指标；再读 [稠密检索与表示](topic:app.rag.dense)，理解双塔、对比学习与 ColBERT；然后读 [文档解析、分块与索引](topic:app.rag.index) 与 [向量索引与近似最近邻](topic:app.rag.ann)，掌握分块、HNSW/IVF/DiskANN 与过滤；接着读 [混合检索与查询理解](topic:app.rag.hybrid) 和 [重排与学习排序](topic:app.rag.rerank)；进入 [RAG 架构演进](topic:app.rag.arch) 与 [证据核验、引用与幻觉](topic:app.rag.grounded)；再按需读 [图检索与结构化 RAG](topic:app.rag.structured)、[多模态与长文档 RAG](topic:app.rag.multimodal)、[Agentic RAG](topic:app.rag.agentic)；最后读 [检索与 RAG 评估](topic:app.rag.eval) 与 [生产化与治理](topic:app.rag.production)。

**路线 B：按线上故障诊断。** 召回不到答案 → 先查分块与索引（[文档解析、分块与索引](topic:app.rag.index)）、嵌入模型与 ANN 召回（[向量索引与近似最近邻](topic:app.rag.ann)）、混合与改写（[混合检索与查询理解](topic:app.rag.hybrid)）；召回有答案但答错 → 查重排与证据布局（[重排与学习排序](topic:app.rag.rerank)、[上下文工程](topic:app.prompt.context)）、生成忠实度（[证据核验、引用与幻觉](topic:app.rag.grounded)）；多跳问题失败 → 查架构与 Agentic（[RAG 架构演进](topic:app.rag.arch)、[Agentic RAG](topic:app.rag.agentic)）；页面/表格不清 → 查多模态（[多模态与长文档 RAG](topic:app.rag.multimodal)）；越权或过期答案 → 查生产治理（[生产化与治理](topic:app.rag.production)）。

**路线 C：研究/审计路线。** 对每个“RAG 提升 X%”的结论追问：语料与查询分布、嵌入模型与维度、top-$k$/chunk 长度/重排器、生成模型、评测集与裁判、是否与强 BM25 基线公平对比、成本与延迟是否计入。阅读 2024–2026 论文与综述时，区分同行评议（如 COLING/NAACL/NeurIPS 等）与预印本；对 2026 年的 BM25 at Scale、Fusion Tax 等争议性结果，正文要求同时给出适用条件与反例，而不是写成普适定律。

完成本方向学习后，应形成五类可观察能力：① **检索建模**——能推导 BM25、双塔与交叉编码器的打分与复杂度，手算 Recall@k/MRR/nDCG；② **索引设计**——能为给定规模/延迟预算选择 HNSW/IVF-PQ/DiskANN/过滤策略并估算内存与查询代价；③ **证据管线**——能设计分块、查询改写、混合召回、重排、引用与核验流程并诊断失败环节；④ **架构与评测**——能比较 Naive/Advanced/Modular/Agentic/微调架构，构建含噪声/多跳/拒答的评测集并报告条件；⑤ **生产治理**——能设计权限过滤、增量/删除传播、缓存与投毒/隐私防护，说明成本与安全边界。

## 研究前沿与开放问题

当前前沿与争议集中在六组问题，详细证据与边界见各主题“前沿与开放问题”与 [研究调研记录](story:app.rag)：

1. **稀疏 vs 稠密 vs 混合的再评估**：BM25 at Scale（2026，预印本，[BM25 at Scale](source:bm25-scale-2026)）在大规模 RAG 对比中发现强稀疏基线仍有竞争力；Fusion Tax（2026，预印本，[Fusion Tax](source:fusion-tax-2026)）诊断混合检索在某些情形下反而变差；BRIGHT（同行评议，ICLR 2025 Spotlight；[BRIGHT](source:bright-2024)）显示推理密集型查询是稠密检索的薄弱环节。开放问题：如何按查询级预测混合收益并动态选择融合策略？离线 BM25/嵌入/重排的公平比较应统一哪些成本口径？
2. **推理增强与智能体检索**：Rank-R1（2025，[Rank-R1](source:rank-r1-2025)）用 RL 训练推理式重排；Search-R1、R1-Searcher、DeepResearcher（2025，[Search-R1](source:search-r1-2025)、[R1-Searcher](source:r1-searcher-2025)、[DeepResearcher](source:deepresearcher-2025)）把检索决策内化到策略；Agentic RAG 综述（[Agentic RAG Survey](source:agentic-rag-survey-2025)）整理范式。争议：多步自主检索的错误累积、成本与可观测性；RL 搜索对奖励设计和环境真实性的依赖；模块化 RAG 与 Agentic RAG 的边界。
3. **图、层级与记忆式检索**：GraphRAG（2024，[GraphRAG](source:graphrag-2024)）与 Graph RAG 综述（[Graph RAG Survey](source:graph-rag-survey-2024)）、LightRAG（2024，[LightRAG](source:lightrag-2024)）、HippoRAG 2（2025，[HippoRAG 2](source:hipporag2-2025)）展示结构化检索对全局/多跳问题的价值；GraphRAG under Fire（2025，[GraphRAG under Fire](source:graphrag-under-fire-2025)）揭示图投毒。开放问题：图索引构建与增量更新成本能否降到生产可接受？全局摘要与局部检索如何统一评估？图结构的安全性如何保证？
4. **多模态与长文档检索**：ColPali（2024，[ColPali](source:colpali-2024)）、VisRAG（2024，[VisRAG](source:visrag-2024)）与 MM-RAG Survey（2025，[MM-RAG Survey](source:mmrag-survey-2025)）推动从“解析成文本再检索”到“直接视觉检索”的路线竞争；LongRAG（2024，[LongRAG](source:longrag-2024)）与 RAPTOR（2024，[RAPTOR](source:raptor-2024)）探索长文档聚合。开放问题：表格/图表/扫描件的检索粒度、视觉 token 成本、跨页推理的评测缺失。
5. **评估可信度与引用级忠实度**：RAGAS（2023，[RAGAS](source:ragas-2023)）、ARES（2023，[ARES](source:ares-2023)）、RAGChecker（2024，[RAGChecker](source:ragchecker-2024)）、RAGTruth（2024，[RAGTruth](source:ragtruth-2024)）、eRAG（2024，[eRAG](source:erag-2024)）、CRAG Benchmark（2024，[CRAG Benchmark](source:crag-benchmark-2024)）与 MultiHop-RAG（2024，[MultiHop-RAG](source:multihop-rag-2024)）把评估从单一分数推进到细粒度诊断。开放问题：无人工标注时引用级忠实度评估的裁判一致性；端到端指标与线上用户价值的映射；评测集污染与分布漂移。
6. **生产安全与治理**：PoisonedRAG（2024，[PoisonedRAG](source:poisonedrag-2024)）、Riddle Me This!（2025，[Riddle Me This!](source:mia-rag-2025)）、提示缓存审计（2025，[Auditing Prompt Caching](source:auditing-prompt-caching-2025)）、CacheProbe（2026，[CacheProbe](source:cacheprobe-2026)）与 GraphRAG under Fire 展示知识库与缓存的攻击面；RAG 在企业落地失败常源于数据/流程而非模型（[RAG Does Not Work for Enterprises](source:rag-enterprises-2024)）。开放问题：权限与删除如何在多索引、缓存和摘要中一致传播？缓存隔离与命中率如何权衡？投毒检测如何控制误报？
7. **RAG 与长上下文/微调的分工**：RAG or Long-Context（2024，[RAG or Long-Context](source:rag-longcontext-2024)）、In Defense of RAG（2024，[In Defense of RAG](source:in-defense-rag-2024)）与 Long-Context Survey（2025，[Long-Context Survey](source:longcontext-survey-2025)）指向混合方案。开放问题：在给定延迟/成本/时效约束下，检索、长上下文、微调三者的最优配比如何选择？

这些问题在 2026 年仍处于快速演化中；正文对预印本结果保留条件、报告模型/语料/配置，并把安全与治理当作系统属性而不是事后补丁。
