# 「LLM 应用与知识增强」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-26 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/apps-theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：3 / 3
- 主题导论：26 / 26
- 知识单元正文：119 / 119
- 正文字符数（非空白）：1,736,229
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| Prompt Engineering 与 Context Engineering（app.prompt） | 7/7 | 30/30 | 30 |
| 信息检索与 RAG（app.rag） | 13/13 | 62/62 | 62 |
| LLM 应用架构与产品工程（app.product） | 6/6 | 27/27 | 27 |

## 逐主题与单元

### 提示设计基础（app.prompt.basics）

- 主题导论：完成（4906 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 指令结构与验收标准（app.prompt.basics.instruction） | complete | 10731 | 5338 |  |
| 角色设定与系统提示（app.prompt.basics.roles） | complete | 10615 | 5382 |  |
| 少样本示例与示例选择（app.prompt.basics.fewshot） | complete | 10731 | 5261 |  |
| 提示失效模式与调试（app.prompt.basics.failures） | complete | 10725 | 5193 |  |
| 多模态输入的提示与约束（app.prompt.basics.multimodal） | complete | 11085 | 4734 |  |

### 推理提示与反思（app.prompt.reasoning）

- 主题导论：完成（4785 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 思维链与零样本触发（app.prompt.reasoning.cot） | complete | 10520 | 5245 |  |
| 问题分解与 self-ask（app.prompt.reasoning.decompose） | complete | 10624 | 4994 |  |
| 多样本、树搜索与程序辅助（app.prompt.reasoning.search） | complete | 10505 | 5185 |  |
| 自我反思与迭代修正（app.prompt.reasoning.reflection） | complete | 10515 | 5491 |  |

### 上下文工程（app.prompt.context）

- 主题导论：完成（6468 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 上下文窗口与预算分配（app.prompt.context.window） | complete | 16500 | 7818 |  |
| 位置效应与 Lost in the Middle（app.prompt.context.position） | complete | 15313 | 8278 |  |
| 压缩、裁剪与记忆卸载（app.prompt.context.compression） | complete | 21642 | 11485 |  |
| RAG 与长上下文的取舍（app.prompt.context.rag-vs-long） | complete | 21783 | 10810 |  |

### 结构化输出与约束（app.prompt.structured）

- 主题导论：完成（8389 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| JSON Schema 与输出契约（app.prompt.structured.schema） | complete | 14267 | 7784 |  |
| 受限解码与语法约束（app.prompt.structured.decoding） | complete | 17311 | 9367 |  |
| 函数调用与工具参数（app.prompt.structured.tools） | complete | 15826 | 8770 |  |
| 解析、重试与容错（app.prompt.structured.validation） | complete | 16909 | 9468 |  |

### 提示优化与自动提示（app.prompt.optimization）

- 主题导论：完成（6046 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 离散搜索与进化（app.prompt.optimization.search） | complete | 12698 | 6445 |  |
| 声明式程序与自动编译（app.prompt.optimization.dspy） | complete | 12026 | 6312 |  |
| 文本梯度与反馈优化（app.prompt.optimization.gradient） | complete | 12804 | 6718 |  |
| 优化与评估闭环（app.prompt.optimization.eval） | complete | 14936 | 7005 |  |
| 反思式提示进化与 GEPA（app.prompt.optimization.gepa） | complete | 14226 | 7622 |  |

### 提示注入与不可信输入（app.prompt.injection）

- 主题导论：完成（4800 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 直接注入与越狱（app.prompt.injection.direct） | complete | 10151 | 5254 |  |
| 间接注入与数据通道（app.prompt.injection.indirect） | complete | 10500 | 5289 |  |
| 不可信内容隔离与最小权限（app.prompt.injection.isolation） | complete | 10499 | 5661 |  |
| 检测、审计与红队（app.prompt.injection.monitoring） | complete | 11459 | 6025 |  |

### 从提示到工作流（app.prompt.workflow）

- 主题导论：完成（4799 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 提示链与步骤编排（app.prompt.workflow.chain） | complete | 10526 | 4903 |  |
| 路由与分类（app.prompt.workflow.routing） | complete | 11016 | 5440 |  |
| 重试、校验与回退（app.prompt.workflow.resilience） | complete | 10808 | 5375 |  |
| Human-in-the-loop 与审批（app.prompt.workflow.hitl） | complete | 10580 | 5462 |  |

### 信息检索基础（app.rag.ir）

- 主题导论：完成（4786 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 检索任务、倒排索引与查询模型（app.rag.ir.foundations） | complete | 10201 | 4937 |  |
| 向量空间模型、TF-IDF 与相似度（app.rag.ir.tfidf） | complete | 10496 | 4160 |  |
| BM25 概率相关性框架（app.rag.ir.bm25） | complete | 10674 | 3783 |  |
| 相关性评估、TREC 与指标（app.rag.ir.eval） | complete | 10527 | 4320 |  |

### 稠密检索与表示（app.rag.dense）

- 主题导论：完成（6427 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 双塔编码器与向量相似度（app.rag.dense.biencoder） | complete | 11029 | 5290 |  |
| DPR 与开放域问答检索（app.rag.dense.dpr） | complete | 11261 | 5731 |  |
| REALM 与端到端检索增强预训练（app.rag.dense.realm） | complete | 10871 | 5243 |  |
| ColBERT 与后期交互（app.rag.dense.colbert） | complete | 10915 | 5109 |  |
| 对比学习、负例与嵌入模型（app.rag.dense.training） | complete | 11510 | 5687 |  |
| 学习型稀疏与多向量表示：SPLADE、ColBERT 与生产取舍（app.rag.dense.sparse） | complete | 7806 | 4250 |  |

### 文档解析、分块与索引（app.rag.index）

- 主题导论：完成（4986 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 文档解析与版面结构（app.rag.index.parsing） | complete | 10930 | 5957 |  |
| 分块策略与粒度（app.rag.index.chunking） | complete | 10964 | 5640 |  |
| 上下文增强、父子块与晚分块（app.rag.index.contextual） | complete | 10961 | 5046 |  |
| 元数据、多字段索引与增量更新（app.rag.index.metadata） | complete | 10870 | 5390 |  |

### 向量索引与近似最近邻（app.rag.ann）

- 主题导论：完成（9211 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 图索引与 HNSW（app.rag.ann.graph） | complete | 14645 | 6147 |  |
| 倒排文件与乘积量化（app.rag.ann.ivf） | complete | 18512 | 6352 |  |
| 召回、延迟、内存与基准（app.rag.ann.tradeoff） | complete | 17705 | 7371 |  |
| 过滤检索、更新与删除（app.rag.ann.filter） | complete | 20406 | 10962 |  |
| 磁盘索引与内存层级（DiskANN 与 SPANN）（app.rag.ann.disk） | complete | 24285 | 10804 |  |

### 混合检索与查询理解（app.rag.hybrid）

- 主题导论：完成（8018 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 稀疏与稠密的互补（app.rag.hybrid.lexical-dense） | complete | 11832 | 5636 |  |
| 查询理解、改写与扩展（app.rag.hybrid.query） | complete | 11277 | 5933 |  |
| HyDE 与假设文档嵌入（app.rag.hybrid.hyde） | complete | 11283 | 6101 |  |
| 多路召回与 RRF（app.rag.hybrid.fusion） | complete | 11626 | 5213 |  |
| 搜索 Planner：查询意图、约束解码与多路改写（app.rag.hybrid.planner） | complete | 7133 | 3996 |  |

### 重排与学习排序（app.rag.rerank）

- 主题导论：完成（4867 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 交叉编码器与精细打分（app.rag.rerank.cross） | complete | 8922 | 3499 |  |
| 学习排序：点式、配对与列表目标（app.rag.rerank.ltr） | complete | 9174 | 3607 |  |
| LLM 重排与列表式提示（app.rag.rerank.llm） | complete | 9039 | 4236 |  |
| 多阶段检索与重排管线（app.rag.rerank.pipeline） | complete | 8948 | 3707 |  |
| 排序反馈中的位置偏差、点击模型与无偏学习（app.rag.rerank.bias） | complete | 6995 | 4016 |  |

### RAG 架构演进（app.rag.arch）

- 主题导论：完成（7399 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Naive RAG：索引、检索与生成（app.rag.arch.naive） | complete | 14785 | 6177 |  |
| Advanced RAG：检索前后增强（app.rag.arch.advanced） | complete | 14238 | 7421 |  |
| Modular RAG 与可编排模块（app.rag.arch.modular） | complete | 12494 | 7093 |  |
| 自适应与按需检索（app.rag.arch.adaptive） | complete | 13822 | 7390 |  |
| 检索增强微调（REPLUG 与 RAFT）（app.rag.arch.finetune） | complete | 16456 | 8352 |  |
| 生成式检索与生成式排序：语义 ID、校准与生产边界（app.rag.arch.generative） | complete | 7476 | 4270 |  |

### 证据核验、引用与幻觉（app.rag.grounded）

- 主题导论：完成（5376 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 引用生成与句级归因（app.rag.grounded.citation） | complete | 11473 | 4801 |  |
| 事实验证与一致性检查（app.rag.grounded.verify） | complete | 11823 | 5485 |  |
| 冲突、时效与拒答（app.rag.grounded.conflict） | complete | 13504 | 6553 |  |
| 幻觉分解与原子事实评估（app.rag.grounded.halluc） | complete | 14492 | 6969 |  |

### 图检索与结构化 RAG（app.rag.structured）

- 主题导论：完成（7806 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 知识图谱与关系检索（app.rag.structured.kg） | complete | 11822 | 5671 |  |
| GraphRAG 与全局摘要（app.rag.structured.graphrag） | complete | 15469 | 7741 |  |
| 层级树与递归摘要（app.rag.structured.tree） | complete | 14300 | 6863 |  |
| 表格、数据库与结构化查询（app.rag.structured.rows） | complete | 15728 | 7586 |  |

### 多模态与长文档 RAG（app.rag.multimodal）

- 主题导论：完成（6601 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 版面、表格与图像解析（app.rag.multimodal.parsing） | complete | 14361 | 8281 |  |
| 视觉检索与页面嵌入（app.rag.multimodal.visual） | complete | 14155 | 6646 |  |
| 长文档检索与分层聚合（app.rag.multimodal.longdoc） | complete | 15557 | 7826 |  |
| 多模态融合与生成（app.rag.multimodal.ragpipe） | complete | 18622 | 9067 |  |

### Agentic RAG（app.rag.agentic）

- 主题导论：完成（6054 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 推理-检索循环与工具调用（app.rag.agentic.loop） | complete | 9454 | 4379 |  |
| 多跳分解与迭代检索（app.rag.agentic.multihop） | complete | 10772 | 5322 |  |
| 搜索策略学习与强化学习（app.rag.agentic.learning） | complete | 11077 | 4752 |  |
| 多代理与检索编排（app.rag.agentic.orchestration） | complete | 11114 | 4705 |  |

### 检索与 RAG 评估（app.rag.eval）

- 主题导论：完成（7692 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 检索指标：hit@k、recall 与 nDCG（app.rag.eval.retrieval） | complete | 14199 | 7098 |  |
| 忠实度、答案相关与上下文利用（app.rag.eval.generation） | complete | 16086 | 8368 |  |
| 端到端评估与基准集（app.rag.eval.e2e） | complete | 16117 | 8597 |  |
| 评测集构建与在线度量（app.rag.eval.rubric） | complete | 17024 | 10047 |  |
| 在线搜索评估：A/B、Interleaving 与长期效应（app.rag.eval.online） | complete | 7630 | 4497 |  |

### 生产化与治理（app.rag.production）

- 主题导论：完成（7386 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 权限、多租户与访问控制（app.rag.production.permission） | complete | 14547 | 7518 |  |
| 增量索引、更新与删除传播（app.rag.production.lifecycle） | complete | 15394 | 7852 |  |
| 缓存、成本与延迟优化（app.rag.production.cost） | complete | 17752 | 8625 |  |
| 投毒、隐私与安全治理（app.rag.production.security） | complete | 18281 | 10236 |  |
| RAG 线上反馈闭环与失败归因（app.rag.production.feedback） | complete | 6233 | 3032 |  |
| 分布式搜索索引与查询服务：分片、段合并、过滤与新鲜度（app.rag.production.cluster） | complete | 8292 | 4962 |  |

### 模型 API、流式与成本（app.product.api）

- 主题导论：完成（6111 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 消息、工具与多模态请求协议（app.product.api.protocol） | complete | 11291 | 4135 |  |
| 流式输出与增量协议（app.product.api.streaming） | complete | 11734 | 5306 |  |
| 限流、重试与错误处理（app.product.api.resilience） | complete | 11513 | 5173 |  |
| Token 计费、批处理与缓存（app.product.api.cost） | complete | 11979 | 5060 |  |
| Agent 任务事件流、取消与异步恢复（app.product.api.agent-events） | complete | 7071 | 3008 |  |

### 应用架构与路由（app.product.architecture）

- 主题导论：完成（6239 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分层架构：网关、编排与数据层（app.product.architecture.layers） | complete | 10351 | 4798 |  |
| 模型与提示路由（app.product.architecture.routing） | complete | 11043 | 4818 |  |
| 缓存、语义缓存与复用（app.product.architecture.cache） | complete | 15368 | 6653 |  |
| 回退、降级与成本护栏（app.product.architecture.fallback） | complete | 16457 | 7580 |  |
| Agent 应用运行时架构：任务状态、工具网关与审批（app.product.architecture.agent-runtime） | complete | 7763 | 3561 |  |

### 记忆与用户状态（app.product.memory）

- 主题导论：完成（4713 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 短期会话与上下文状态（app.product.memory.short） | complete | 9872 | 4669 |  |
| 长期记忆的写入、抽取与检索（app.product.memory.longterm） | complete | 12122 | 4853 |  |
| 情节记忆、反思与经验复用（app.product.memory.episodic） | complete | 12434 | 5598 |  |
| 记忆评估、隐私与遗忘（app.product.memory.eval） | complete | 13399 | 5524 |  |

### 应用评估与质量门禁（app.product.eval）

- 主题导论：完成（9083 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 评测集与任务分布（app.product.eval.dataset） | complete | 14681 | 7914 |  |
| LLM 裁判、规则校验与人工抽检（app.product.eval.judges） | complete | 16882 | 8894 |  |
| CI 门禁与发布流程（app.product.eval.gates） | complete | 17966 | 9600 |  |
| 在线实验与用户反馈闭环（app.product.eval.online） | complete | 18983 | 11027 |  |

### 应用安全、隐私与合规（app.product.safety）

- 主题导论：完成（7263 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 风险分类与使用政策（app.product.safety.policy） | complete | 14426 | 7457 |  |
| 输入输出护栏与内容过滤（app.product.safety.guardrails） | complete | 17457 | 8468 |  |
| 隐私、数据最小化与合规（app.product.safety.privacy） | complete | 16937 | 9245 |  |
| 审计、事件响应与供应链（app.product.safety.governance） | complete | 19384 | 10878 |  |

### 需求、交付与体验（app.product.delivery）

- 主题导论：完成（5840 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 需求定义与任务边界（app.product.delivery.problem） | complete | 9656 | 4332 |  |
| 交互设计与期望管理（app.product.delivery.ux） | complete | 9413 | 4685 |  |
| 原型、实验与上线节奏（app.product.delivery.iteration） | complete | 9659 | 4804 |  |
| 运营、成本与持续改进（app.product.delivery.ops） | complete | 10056 | 4308 |  |
| 可观测性、追踪与事故响应（app.product.delivery.observability） | complete | 11002 | 4515 |  |

