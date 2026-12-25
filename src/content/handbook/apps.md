---
uid: apps
kind: domain
title: LLM 应用与知识增强
description: 沿着提示与上下文工程、信息检索与 RAG、应用架构与产品工程三条主线，建立以证据质量、任务成功率、成本、延迟与风险解释和设计 LLM 应用的可测量知识体系。
reviewed: "2026-12-25"
status: published
---

## 领域范围与要回答的问题

「LLM 应用与知识增强」回答一个把模型能力转化为真实产品的总问题：**如何让概率性的语言模型在有限上下文、外部知识、工具、成本与合规约束下，稳定完成用户任务，并且让系统可评估、可运维、可治理？** 模型在基准上会答题，不等于应用能交付：同一问题，提示与上下文组织不同、检索证据不同、输出契约不同、评估与安全门禁不同，线上任务成功率、延迟与成本可能相差数倍。这些差异不能靠“多写几行提示”或“换更大模型”解释，而要还原为**输入构造、证据获取、结果约束、状态管理、质量度量与风险控制**的工程约束。

本领域覆盖三条主线：**Prompt Engineering 与 Context Engineering**、**信息检索与 RAG**、**LLM 应用架构与产品工程**。三条主线共享同一套分析工具：用 token 预算与有效上下文利用率判断输入是否塞得下、用不用得好；用 recall@k、nDCG、忠实度与任务成功率区分检索、生成与端到端质量；用单位任务成本、p95 延迟、缓存命中与容量模型做工程取舍；用信任边界、最小权限、评测门禁与事故响应管理风险。学习过程中应始终区分**成熟理论/教材结论、同行评议论文、预印本最佳结果、厂商文档与工程博客**，并写清模型版本、评测数据、检索配置与成本口径。

本领域讲理论原理、机制推导、手算示例、评估方法与伪代码，不提供环境搭建或可运行工程代码。模型架构、训练与推理机制属于 [大语言模型核心](branch:core.arch)、[大模型训练系统](branch:sys.train) 与 [大模型推理系统](branch:sys.inf)；Agent 的自主循环、工具协议、权限沙箱与运行时属于 [Agent 智能体](branch:agt.found)；评测统计理论、对齐与安全攻防属于 [评估、安全与研究](branch:ev.eval)；数学与工程先修属于 [数学与人工智能基础](branch:fnd.math)。

## 三大方向与知识结构

三个方向按“如何构造输入 → 如何获取证据 → 如何把能力交付为产品”递进，同时相互反馈：

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="apps-map-title apps-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="apps-map-title">LLM 应用与知识增强三大方向关系图</title>
<desc id="apps-map-desc">Prompt 与 Context Engineering 决定输入与上下文；信息检索与 RAG 提供可核验的外部证据；应用架构与产品工程把两者组织成可评估、可运维、可治理的产品。三者共享质量、成本、延迟与风险口径。</desc>
<defs><marker id="apps-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="28" width="210" height="96" rx="10" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="24" y="54" font-weight="700">Prompt 与 Context</text>
<text x="24" y="76" font-size="11" fill="#586779">指令分层 · 推理提示 · 上下文预算</text>
<text x="24" y="94" font-size="11" fill="#586779">结构化输出 · 优化 · 注入防御 · 工作流</text>
<rect x="255" y="28" width="210" height="96" rx="10" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.6"/>
<text x="269" y="54" font-weight="700">信息检索与 RAG</text>
<text x="269" y="76" font-size="11" fill="#586779">BM25 · 稠密 · 索引 · 重排</text>
<text x="269" y="94" font-size="11" fill="#586779">图/多模态 · Agentic · 评估 · 治理</text>
<rect x="500" y="28" width="210" height="96" rx="10" fill="#fff7ea" stroke="#b57b22" stroke-width="1.6"/>
<text x="514" y="54" font-weight="700">应用架构与产品工程</text>
<text x="514" y="76" font-size="11" fill="#586779">API · 路由 · 缓存 · 记忆</text>
<text x="514" y="94" font-size="11" fill="#586779">评估门禁 · 安全合规 · 交付/可观测</text>
<rect x="110" y="170" width="500" height="50" rx="10" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.6"/>
<text x="128" y="192">贯穿三方向的口径：任务成功率 · 证据忠实度 · 单位任务成本 · p95 延迟</text>
<text x="128" y="210">信任边界 · 隐私合规 · 可观测性 · 可回滚版本</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#apps-map-arr)">
<path d="M222 66 H253"/><path d="M467 66 H498"/>
<path d="M115 126 V168"/><path d="M360 126 V168"/><path d="M605 126 V168"/>
</g>
</svg>
<figcaption>图 1：提示与上下文构造输入，检索与 RAG 提供证据，应用架构与产品工程把二者交付为可评估、可运维的产品；三者共享质量、成本、延迟与风险口径。</figcaption>
</figure>

| 方向 | 核心问题 | 主要内容与在全局中的位置 |
| --- | --- | --- |
| [Prompt Engineering 与 Context Engineering](branch:app.prompt) | 如何把任务意图、证据、约束与示例组织成模型可执行的输入？ | 提示设计基础（指令、角色、few-shot、失效模式、多模态输入）；推理提示与反思；上下文工程（预算、位置、压缩、RAG/长上下文取舍）；结构化输出与受限解码、函数调用；提示优化（搜索、DSPy、TextGrad、GEPA）；提示注入与隔离/设计级防御；工作流编排与人工审批。是应用的输入层 |
| [信息检索与 RAG](branch:app.rag) | 如何从大规模异构语料中获取、排序、核验与治理证据？ | IR 基础（倒排、TF-IDF、BM25、评估）；稠密检索（DPR/REALM/ColBERT、对比学习）；解析/分块/索引；ANN（HNSW/IVF-PQ/DiskANN、过滤）；混合检索与查询理解；重排；RAG 架构与检索增强微调；引用/核验/冲突/幻觉；图/树/表格 RAG；多模态与长文档；Agentic RAG；评估；生产治理。是应用的知识层 |
| [LLM 应用架构与产品工程](branch:app.product) | 如何把概率性模型能力组织成可评估、可运维、可交付的产品？ | 模型 API/流式/重试/缓存计费；分层架构、路由、缓存与降级；记忆与用户状态；应用评估、LLM 裁判、统计门禁与在线实验；安全政策、护栏、隐私、合规与治理；需求定义、UX、迭代、运营与可观测性/事故响应。是应用的产品与运行层 |

三条主线不是孤立目录：提示与上下文决定“模型看到什么”，RAG 决定“证据从哪里来、是否可信”，应用架构决定“在成本与风险约束下如何编排、评估与交付”。同一个线上问题往往横跨三层：答案过时可能来自索引更新（RAG）或缓存 TTL（架构）；格式错误可能来自提示（Prompt）或结构化输出校验（架构）；越权可能来自间接注入（Prompt/RAG）或权限系统缺失（架构）。因此每个方向都包含知识树、技术演进、先修关系、学习路线、可观察学习成果与研究前沿；主题页与单元页进一步给出推导、手算示例、伪代码、失效边界与自测题。

## 学习路线与阅读顺序

**路线 A：首次系统学习（输入 → 证据 → 产品）。** 先读 [Prompt Engineering 与 Context Engineering](branch:app.prompt)：从 [提示设计基础](topic:app.prompt.basics) 出发，经 [推理提示与反思](topic:app.prompt.reasoning)、[上下文工程](topic:app.prompt.context)、[结构化输出与约束](topic:app.prompt.structured)，再进入 [提示优化与自动提示](topic:app.prompt.optimization)、[提示注入与不可信输入](topic:app.prompt.injection) 与 [从提示到工作流](topic:app.prompt.workflow)。随后读 [信息检索与 RAG](branch:app.rag)：先 [信息检索基础](topic:app.rag.ir) 与 [稠密检索与表示](topic:app.rag.dense)，再 [文档解析、分块与索引](topic:app.rag.index)、[向量索引与近似最近邻](topic:app.rag.ann)、[混合检索与查询理解](topic:app.rag.hybrid)、[重排与学习排序](topic:app.rag.rerank)；然后 [RAG 架构演进](topic:app.rag.arch) 与 [证据核验、引用与幻觉](topic:app.rag.grounded)；按需读 [图检索与结构化 RAG](topic:app.rag.structured)、[多模态与长文档 RAG](topic:app.rag.multimodal)、[Agentic RAG](topic:app.rag.agentic)；最后读 [检索与 RAG 评估](topic:app.rag.eval) 与 [生产化与治理](topic:app.rag.production)。第三阶段读 [LLM 应用架构与产品工程](branch:app.product)：[模型 API、流式与成本](topic:app.product.api)、[应用架构与路由](topic:app.product.architecture)、[记忆与用户状态](topic:app.product.memory)、[应用评估与质量门禁](topic:app.product.eval)、[应用安全、隐私与合规](topic:app.product.safety)、[需求、交付与体验](topic:app.product.delivery)。

**路线 B：按岗位与故障切入。** 应用开发从提示、结构化输出、上下文与工作流进入，再补架构、评估与安全；RAG/搜索岗从 IR、稠密、索引、ANN、混合与重排进入，再补评估与生产治理；Agent 应用岗先学结构化输出、工作流、注入防御与 RAG，再转入 Agent 领域；评估/安全岗从应用评估、LLM 裁判、护栏与合规进入，配合 [评估、安全与研究](branch:ev.eval)；平台/Infra 岗从 API 成本、路由、缓存、可观测性与容量进入，配合 [大模型推理系统](branch:sys.inf)。线上故障诊断可以按“召回不到 / 召回但答错 / 格式不合 / 越权泄露 / 成本超支 / 体验不信任”六类快速定位到对应主题。

**路线 C：研究/审计路线。** 对每个性能或质量结论追问四件事：评测数据与线上分布是否一致？模型、嵌入、重排、裁判版本与参数是什么？是否把成本转嫁给重试、降级、人工或更长延迟？证据是同行评议、预印本、技术报告还是厂商文档？以 2024–2026 的综述与原始论文为尺子，区分可复现结论与开放争议。

跨方向先修建议：IR/概率与统计（[数学与人工智能基础](branch:fnd.math)）→ 提示与上下文 → 检索与证据 → 应用架构与评估 → 安全与交付；岗位路径上，**LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）、**RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）分别以本领域三条主线为核心，**多模态算法工程师**（[多模态算法工程师](path:multimodal)）、**推理优化工程师**（[推理优化工程师](path:inference)）、**AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）与 **AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）按岗位方向交叉引用。

## 学习成果与验收方式

完成本领域学习后，应形成五类可观察能力：① **输入设计**：能为任务编写分层指令与验收标准，按 token 预算组织证据与示例，处理多模态输入、位置偏置与压缩取舍；② **证据管线**：能设计解析/分块、稀疏/稠密/混合召回、ANN 索引、重排与核验流程，手算 Recall@k/MRR/nDCG 与索引成本，解释引用与幻觉来源；③ **架构与成本**：能画出应用分层与请求流，选择路由、缓存、记忆与降级策略，估算单位任务成本、缓存收益与失效风险；④ **评估与安全**：能构建分层评测集、校准 LLM 裁判、设置统计门禁与在线实验，把安全政策、护栏、隐私与合规落到系统拦截点；⑤ **交付与治理**：能把需求转为可纠正的交互与可观测指标（trace/SLO/审计），设计发布、回滚与事故响应，并如实标注证据与未知。

验收不靠页数或字符数：每个知识单元应有独立推导、手算数值、误区反例、2024+ 来源与自测；每个主题应能画出单元分工并说明与相邻主题/跨域主题的边界；每个方向应能说明技术演进、路线选择与开放问题；整个领域应能把提示、检索、评估、安全与交付串成同一张“质量—成本—延迟—风险”权衡图。实操中可用岗位路径的阶段标准、每个单元的自测题与“覆盖检查与边界”逐项检查；对线上设计，可用“给定预算与数据，十分钟内写出方案、估算、失效条件与评测方法”作为口头验收。

## 研究前沿与开放问题

当前应用领域的前沿集中在六组张力。第一，**上下文利用率与推理模型**：长窗口的标称容量不等于有效利用率（Context Rot、RULER、NoLiMa），推理模型把长思考内化进权重（DeepSeek-R1、s1），显式 CoT、上下文压缩（ACON）与推理忠实性需要重新定位；开放问题是在固定 token 预算与延迟下如何分配指令、示例、证据与思考。第二，**证据获取与评测可信度**：混合检索并非总更好（Fusion Tax），强稀疏基线仍具竞争力（BM25 at Scale），图/层级/多模态检索扩展了知识形态但成本与投毒风险高；RAGChecker、RAGTruth、eRAG、BRIGHT 等推动细粒度诊断，但引用级忠实度与自动裁判一致性仍缺稳定校准。第三，**自动化提示/程序优化**：从 APE、DSPy、TextGrad 到 GEPA，优化器能力上升但依赖评测器与预算；开放问题是过拟合评测集、反馈噪声、与 RL 微调的统一成本比较。第四，**注入防御与协议安全**：StruQ、CaMeL 从提示层防御走向结构化查询与能力隔离；MCP 等工具协议扩展了间接注入通道；开放问题是设计级隔离的可用性代价与可组合安全下限。第五，**应用架构的降本与隔离**：模型路由/级联、语义缓存、提示缓存与批处理是降本主线，但缓存侧信道（Auditing Prompt Caching、CacheProbe）、陈旧答案、权限过滤与多租户隔离构成新的安全面；记忆系统（Mem0、A-MEM、LongMemEval）需要解决抽取、更新、删除与评估。第六，**评估、合规与可观测性**：LLM 裁判偏差、误差条与统计门禁、OWASP/NIST/EU AI Act 合规、OpenTelemetry GenAI 语义约定与事故响应，正把应用工程推向可审计、可回滚、可证明的运营体系。

这些开放问题贯穿各方向的“前沿”栏目与单元来源，后续阅读应把 2024–2026 的论文与文档当作待核验证据而非结论终点：预印本结果需独立复现，厂商文档与博客需标注日期与适用条件，基准分数不能替代真实流量上的任务成功率和单位成本。
