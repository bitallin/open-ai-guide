---
uid: app.rag.structured
kind: topic
title: 图检索与结构化 RAG
description: 从多跳、全局、长文档与表格聚合四类问题出发，比较知识图谱、GraphRAG、层级树与图记忆、表格数据库查询的结构、成本、失效与治理边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

扁平向量 RAG（Retrieval-Augmented Generation，检索增强生成）把语料切成互不相关的块，依靠语义相似度召回 top-$k$。它擅长回答“某段话说了什么”，却在四类问题上暴露结构缺失：需要跨实体关系链的多跳问题、需要覆盖全语料主题的全局综述问题、需要在长文档不同粒度间切换的问题，以及需要连接、过滤与聚合的表格或数据库问题。把关系、层级、社区或模式显式建进索引，检索就能沿路径、沿树层或沿 schema 工作，但也会引入新的构建开销、摘要失真、更新困难与投毒面。

本模块要回答的核心问题是：**什么问题值得为结构付出索引成本，结构应如何表示与查询，结构化检索失效时如何诊断，以及如何用来源、权限与更新机制约束风险？**

学完本模块，你应能：

1. 区分知识图谱关系检索、GraphRAG 社区摘要、RAPTOR 层级树与 HippoRAG 图记忆、表格与数据库结构化查询的表示、查询操作与适用问题。
2. 对图遍历、社区摘要、树构建、schema 链接与连接执行写出公式并手算 token、成本与复杂度，判断瓶颈来自索引还是查询。
3. 诊断抽取噪声、实体链接错误、摘要失真、更新陈旧、图投毒、schema 链接漏列与连接扇出等失效，并给出回退与验证方案。
4. 设计路由、审计与权限边界，说明结构化证据何时应与文档证据融合、何时应拒答或转人工。

## 知识树：四个单元的分工

四个单元共享“用显式结构补足扁平检索”的目标，但结构形态、查询方式与成本来源不同。下表先给出边界，后文再说明它们在同一条技术演进线上的位置。

| 顺序 | 知识单元 | 核心问题 | 显式结构 | 主要成本与风险 |
| --- | --- | --- | --- | --- |
| 1 | [知识图谱与关系检索](unit:app.rag.structured.kg) | 多跳与关系约束问题如何沿三元组路径回答？ | 实体—关系图、三元组、Cypher 模式 | 抽取与实体链接噪声、覆盖缺口、图更新 |
| 2 | [GraphRAG 与全局摘要](unit:app.rag.structured.graphrag) | 如何回答覆盖全语料的概括性问题？ | 实体关系图、Leiden 社区、分层社区报告 | 索引成本高、增量重建难、摘要与投毒放大 |
| 3 | [层级树与递归摘要](unit:app.rag.structured.tree) | 长文档如何在局部事实与高层主题间切换？ | RAPTOR 递归摘要树、HippoRAG 图记忆与 PPR | 摘要压缩失真、构建与更新成本、PPR 链接误差 |
| 4 | [表格、数据库与结构化查询](unit:app.rag.structured.rows) | 表格与数据库的过滤、连接和聚合如何可靠回答？ | schema、SQL 或 Cypher 查询、行列摘要与单元格索引 | schema 链接漏列、连接扇出、权限与审计 |

<figure class="theory-figure">
<svg viewBox="0 0 760 236" role="img" aria-labelledby="structured-map-title structured-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="structured-map-title">结构化 RAG 四个单元的表示与查询操作</title>
<desc id="structured-map-desc">从左到右为知识图谱与关系检索、GraphRAG 与全局摘要、层级树与递归摘要、表格数据库与结构化查询，分别以关系路径、社区报告、树摘要与图记忆、查询与约束组织证据。</desc>
<defs><marker id="structured-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" fill="#152234">
<text x="20" y="28" font-size="12" fill="#586779">结构化 RAG：用显式结构补足扁平检索</text>
<rect x="14" y="52" width="172" height="94" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="26" y="76" font-size="12" font-weight="700">1 知识图谱与关系检索</text>
<text x="26" y="98" font-size="10.5" fill="#586779">三元组 · 实体链接 · ToG</text>
<text x="26" y="116" font-size="10.5" fill="#586779">Cypher 路径与约束</text>
<text x="26" y="132" font-size="10.5" fill="#586779">多跳关系问题</text>
<rect x="200" y="52" width="172" height="94" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="212" y="76" font-size="12" font-weight="700">2 GraphRAG 与全局摘要</text>
<text x="212" y="98" font-size="10.5" fill="#586779">实体关系图 · 社区检测</text>
<text x="212" y="116" font-size="10.5" fill="#586779">分层社区报告</text>
<text x="212" y="132" font-size="10.5" fill="#586779">全语料概括问题</text>
<rect x="386" y="52" width="172" height="94" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="398" y="76" font-size="12" font-weight="700">3 层级树与递归摘要</text>
<text x="398" y="98" font-size="10.5" fill="#586779">RAPTOR 递归聚类摘要</text>
<text x="398" y="116" font-size="10.5" fill="#586779">HippoRAG 图记忆 · PPR</text>
<text x="398" y="132" font-size="10.5" fill="#586779">长文档粒度切换</text>
<rect x="572" y="52" width="172" height="94" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="584" y="76" font-size="12" font-weight="700">4 表格、数据库与查询</text>
<text x="584" y="98" font-size="10.5" fill="#586779">Schema 链接 · SQL/Cypher</text>
<text x="584" y="116" font-size="10.5" fill="#586779">行与单元格检索 · 校验</text>
<text x="584" y="132" font-size="10.5" fill="#586779">连接 · 过滤 · 聚合</text>
<text x="20" y="178" font-size="11" fill="#586779">结构从关系路径、社区主题、层级与联想，到模式约束；构建与更新成本随之上升，查询需路由与验证。</text>
<text x="20" y="204" font-size="11" fill="#586779">证据形态：三元组路径 · 社区摘要 · 树节点摘要 · 查询结果行，均需回溯原文或数据快照。</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#structured-map-arrow)">
<path d="M186 99 H198"/><path d="M372 99 H384"/><path d="M558 99 H570"/>
</g>
</svg>
<figcaption>图 1：四个单元分别以关系路径、社区摘要、层级树与图记忆、模式与查询约束组织结构化 RAG，箭头表示结构抽象方式的变化而非简单替代。</figcaption>
</figure>

四个单元不是四条互斥的产品线。真实系统常把图谱用于关系路由、把社区摘要用于全局综述、把树摘要用于长文、把 SQL 用于聚合，再用同一个**证据校验层**检查来源与口径；差别在于哪类问题占主导、语料更新有多快、可接受的索引成本是多少。

## 在技术演进主线中的位置

这条线是 RAG 从“相似度召回 + 拼接”走向“可路由、可验证的结构化证据”的分化。2024 年的 [GraphRAG](source:graphrag-2024)（预印本，2024）先把实体—关系图、Leiden 层次社区与社区摘要串成索引，再以 map-reduce 的全局查询回答概括性问题；[Microsoft GraphRAG 仓库](source:graphrag-repo)（开源项目，2024）提供了可核查的参考实现与多种查询模式，使索引与查询模式从论文概念变成可运行管线。与此同时，[RAPTOR](source:raptor-2024)（同行评议，ICLR 2024）以递归聚类摘要树处理长文档的不同粒度，[HippoRAG](source:hipporag-2024)（同行评议，NeurIPS 2024）用短语图与个性化 PageRank 做关联检索，[HippoRAG 2](source:hipporag2-2025)（预印本，2025）进一步把识别记忆与关联记忆结合并强调持续加入新知识。

图路线的成本与风险也很快暴露：[LightRAG](source:lightrag-2024)（预印本，2024）用双级关键词检索与增量图维护争取更低的构建和查询开销；[GraphRAG under Fire](source:graphrag-under-fire-2025)（预印本，2025）则表明投毒文本可以经抽取与社区摘要放大到全局回答。图 RAG 的方法综述 [Graph Retrieval-Augmented Generation: A Survey](source:graph-rag-survey-2024)（预印本综述，2024）把图索引、检索与生成放在同一框架下。另一条线来自结构化数据问答：模式链接、查询生成与结果校验长期是 Text-to-SQL 的核心，2023 与 2024 年的 RAG 综述（[Gao 等](source:rag-survey-2023)、[Huang 与 Huang](source:rag-survey-2024)）提供通用检索增强框架（对表格/数据库问答覆盖有限），[Neo4j GenAI 文档](source:neo4j-genai-docs)（官方文档，2025）则展示了把图数据库查询与 GraphRAG 组合的工程用法。完整脉络见 [信息检索与 RAG 演进主线](story:app.rag) 与 [RAG 架构演进](topic:app.rag.arch)。

## 先修、关联与岗位路线

硬先修是 [RAG 架构演进](topic:app.rag.arch)：需要知道 Naive/Advanced/Modular 架构中检索与生成的耦合方式、token 预算与误差传播。读本主题前最好已掌握 [文档解析、分块与索引](topic:app.rag.index) 的分块与元数据、[信息检索基础](topic:app.rag.ir) 的召回指标，以及 [稠密检索与表示](topic:app.rag.dense) 的向量相似度。

软件关联包括 [向量索引与近似最近邻](topic:app.rag.ann)（图谱节点与树节点的向量索引仍是 ANN 问题）、[混合检索与查询理解](topic:app.rag.hybrid)（图/树/表格查询常与关键词、向量检索并存）、[重排与学习排序](topic:app.rag.rerank)、[Agentic RAG](topic:app.rag.agentic)（多轮游走、查询生成与自我修正与图查询天然衔接）、[证据核验、引用与幻觉](topic:app.rag.grounded)（摘要与路径证据都必须回溯与核验）、[检索与 RAG 评估](topic:app.rag.eval) 与 [生产化与治理](topic:app.rag.production)。跨域可回看 [上下文工程](topic:app.prompt.context) 中的窗口预算与长上下文取舍。

边界要划清：向量表示、对比训练与 ANN 参数属于 [稠密检索与表示](topic:app.rag.dense) 与 [向量索引与近似最近邻](topic:app.rag.ann)；页面/表格的版面解析、扫描件与多模态检索属于 [多模态与长文档 RAG](topic:app.rag.multimodal)；权限、缓存、审计与投毒的生产治理属于 [生产化与治理](topic:app.rag.production)。本主题只处理“结构如何进入索引与查询”的理论与机制。

岗位对应 [RAG 与搜索算法工程师](path:rag-search)、[LLM 应用工程师](path:llm-app) 与 [Agent 应用工程师](path:agent-app)，方向导航见 [信息检索与 RAG](branch:app.rag)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读，每个单元至少手算一次：ToG 束搜索 token 与路径存活率、社区摘要的索引/全局查询成本、RAPTOR 树节点与构建 token、schema 链接预算与连接扇出。

**路线 B（选型与诊断）**：先按问题类型分流——多跳关系、全语料综述、长文粒度切换、连接聚合——再检查数据是否稳定、结构能否维护、更新频率是否可接受；准备至少三个反例：图谱不一定比向量准、社区摘要不是事实、表格文本化不能做聚合。

**路线 C（研究/前沿）**：精读 GraphRAG、RAPTOR、HippoRAG 2 与 GraphRAG under Fire，核对语料、抽取模型、社区层级、检索配置、评测集与裁判，区分预印本最佳结果与可复现规律。

可观察成果：① 给定一类问题与语料，能比较 [知识图谱与关系检索](unit:app.rag.structured.kg)、[GraphRAG 与全局摘要](unit:app.rag.structured.graphrag)、[层级树与递归摘要](unit:app.rag.structured.tree) 与 [表格、数据库与结构化查询](unit:app.rag.structured.rows) 的索引形态、查询路径、构建成本与失效点；② 能设计表格/数据库问答的 schema 链接、只读校验与审计元数据，并说明图投毒与增量更新边界；③ 能写出 token/复杂度公式并用小算例复核。

## 研究前沿与开放问题

2024–2026 年的进展集中在三条交织的线。其一是**图与社区摘要**：GraphRAG 让“全局查询”从 top-k 拼接变成对社区摘要的分治汇总，但索引依赖多轮 LLM 抽取与摘要，成本高、增量难；LightRAG 以更轻的图索引与双级关键词检索、增量维护作为回应；GraphRAG under Fire 则把投毒风险带入议程，说明图结构既提升表达力也扩大攻击面。其二是**长文档层级与图记忆**：RAPTOR 用递归聚类摘要树匹配不同查询粒度，HippoRAG 与 HippoRAG 2 用短语图、页面节点与个性化 PageRank 做关联检索，把“局部证据—全局问题”用层次或联想路径连接起来；摘要压缩与抽取链接误差是共同代价。其三是**结构化数据问答**：Text-to-SQL/Text-to-Cypher 的模式链接、查询生成、结果校验与权限控制仍是可靠性的核心，数据库快照、时间口径与文档证据的融合仍未标准化。

证据类型上，上述来源混合了同行评议（RAPTOR 的 ICLR 2024、HippoRAG 的 NeurIPS 2024）、预印本（GraphRAG 2024、LightRAG 2024、HippoRAG 2 2025、GraphRAG under Fire 2025、两篇综述）与官方文档/开源项目（Neo4j GenAI 文档 2025、Microsoft GraphRAG 仓库 2024）；不同工作的语料、模型、社区层级与评测口径差异很大，不能把它们的最佳成绩直接横比。

开放问题包括：如何在增量更新下保持社区与树的层级稳定并只重算受影响部分；如何让摘要、路径与查询结果带上可核验的来源并检测投毒；如何在查询级预测该走图、树、向量、关键词还是 SQL；如何统一结构化数据与文档的实体 ID、时间语义与聚合口径；以及如何在成本、延迟与覆盖率之间做可复现的评测。围绕这些问题的答案仍以特定配置下的证据为主，尚未形成普适选择规则。

## 单元阅读顺序与检查方式

1. [知识图谱与关系检索](unit:app.rag.structured.kg)：复算 ToG 束搜索候选与 token、路径存活率，写出一条带约束的 Cypher 路径查询并估算遍历成本。
2. [GraphRAG 与全局摘要](unit:app.rag.structured.graphrag)：复算社区索引与全局 map-reduce 的 token/成本、模块度小例与增量重算范围，比较局部/全局/基础查询。
3. [层级树与递归摘要](unit:app.rag.structured.tree)：复算 RAPTOR 节点数、构建 token 与向量存储，手算 PPR 迭代，比较 collapsed tree 与 tree traversal 的召回风险。
4. [表格、数据库与结构化查询](unit:app.rag.structured.rows)：复算 schema 链接预算、hash join 与嵌套循环成本、连接扇出重复计数，设计只读校验与审计元数据。

检查方式：任给一个语料规模、问题类型、更新频率与预算，能否在十分钟内画出结构选择、写出 token/复杂度公式、指出最可能的失效点，并给出回溯原文、校验结果与权限控制的方案？能否解释“加了知识图谱仍答错多跳”“GraphRAG 全局答案过时”“RAPTOR 摘要漏掉精确数字”“SQL 能跑但总额翻倍”等现象？完成标准是能独立复算四个单元的全部手算示例并说清前提与边界。
