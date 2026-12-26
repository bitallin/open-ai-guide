---
uid: app.product.architecture
kind: topic
title: "应用架构与路由"
description: "把模型调用、检索、工具、缓存与路由组织成可运营的分层系统：从网关与编排契约，到模型路由、语义缓存隔离与回退预算，给出可手算的成本、延迟与可靠性判据。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单次调用能跑通不等于系统能运营。流量上来后，应用要同时面对多租户鉴权、模型限流、供应商故障、检索延迟、缓存一致性、成本超支与审计；若职责散落在业务代码里，一次模型升级或价格变化就会牵动整条链路。本主题回答：**如何把概率性的模型调用、确定性编排、检索/工具、缓存与数据状态分开，用清晰契约连接，并在质量、成本、延迟与风险间保留可调旋钮？**

五个单元沿请求生命周期与多步任务运行时展开：分层（layers）→ 路由（routing）→ 缓存（cache）→ 回退（fallback）→ Agent 应用运行时（agent-runtime），共享任务质量、单位成本、尾延迟、可用性与隔离风险这套度量；每个降本旋钮都伴随误判、陈旧、泄漏或级联失效。学完本模块，你应能：

1. 画出网关、编排、模型抽象、数据与可观测五层，写出各层契约、指标与失效模式。
2. 用混淆矩阵与边际成本推导路由的期望质量、成本与最优分配。
3. 设计前缀/语义缓存的键、阈值、TTL、版本与隔离，手算收益与误命中损失。
4. 设计回退链、熔断、降级阶梯与请求预算，手算可用性、重试放大与预算截断。
5. 为多步长时 Agent 任务设计任务状态机、工具网关、审批与事件日志，手算并发、审批吞吐与每成功成本。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 边界 |
| --- | --- | --- | --- | --- |
| 1 | [分层架构：网关、编排与数据层](unit:app.product.architecture.layers) | 请求经过哪些层？契约与一致性如何定义？ | 五层职责、延迟/并发/追踪预算、适配矩阵 | 不展开路由策略、缓存与熔断实现 |
| 2 | [模型与提示路由](unit:app.product.architecture.routing) | 正常流量下如何选模型、提示或检索策略？ | 混淆矩阵、期望成本与质量、级联与回放 | 不讨论故障切换与预算拒绝 |
| 3 | [缓存、语义缓存与复用](unit:app.product.architecture.cache) | 什么能复用？键、阈值、TTL 与隔离如何设计？ | 前缀/语义缓存收益模型、失效、侧信道 | 不实现 KV 分页与前缀树 |
| 4 | [回退、降级与成本护栏](unit:app.product.architecture.fallback) | 超时、限流、故障、超预算时如何保持可用？ | 回退链、熔断、降级阶梯、重试与预算 | 不重复正常态路由与缓存设计 |
| 5 | [Agent 应用运行时架构：任务状态、工具网关与审批](unit:app.product.architecture.agent-runtime) | 多步长时任务的状态、工具副作用、审批与恢复如何由确定性运行时承担？ | 任务状态机、事件日志/检查点、工具网关、最小权限/审批、幂等恢复与审计；Little 定律与每成功成本 | 不实现 Harness 平台沙箱/调度，不重复多租户基础设施与图示细节 |

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="arch-map-title arch-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="arch-map-title">应用架构与路由五单元</title>
<desc id="arch-map-desc">前四个单元分层架构、模型与提示路由、缓存与语义缓存、回退降级与成本护栏沿请求生命周期从左到右排列，第五单元扩展为多步 Agent 任务运行时。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="28" width="165" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="24" y="54" font-weight="700">1 分层架构</text><text x="24" y="74" font-size="10" fill="#586779">网关 · 编排 · 数据 · 追踪</text>
<rect x="201" y="28" width="165" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="215" y="54" font-weight="700">2 模型与提示路由</text><text x="215" y="74" font-size="10" fill="#586779">难度 · 成本质量 · 级联</text>
<rect x="392" y="28" width="165" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="406" y="54" font-weight="700">3 缓存与语义缓存</text><text x="406" y="74" font-size="10" fill="#586779">键 · 阈值 · TTL · 隔离</text>
<rect x="583" y="28" width="165" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="597" y="54" font-weight="700">4 回退与降级</text><text x="597" y="74" font-size="10" fill="#586779">熔断 · 重试 · 预算 · 兜底</text>
<text x="12" y="128" font-size="10.5" fill="#586779">贯穿口径：任务质量 · 单位成本 · p95 延迟 · 可用性 · 误判/泄漏风险</text>
</g>
<g stroke="#586779" stroke-width="1.6"><path d="M175 61 H199"/><path d="M366 61 H390"/><path d="M557 61 H581"/></g>
</svg>
<figcaption>图 1：前四个单元沿请求生命周期排列，分层是骨架，路由、缓存与回退是三类旋钮；第五单元把运行时扩展到多步长时 Agent 任务。</figcaption>
</figure>

## 在技术演进主线中的位置

应用架构从“提示模板加一次 API 调用”走向“分层运行时加多个可调旋钮”。任务多步化后，确定性 workflow 与自主 agent 被区分（[Building effective agents](source:anthropic-agents-2024)，工程博客，2024），编排层用状态图、检查点与中断恢复管理流程（[LangGraph Documentation](source:langgraph-docs)，官方文档，2026）；OpenTelemetry GenAI 语义约定（[Semantic Conventions for Generative AI Systems](source:otel-genai)，开放标准，2025）与追踪工具（[Langfuse](source:langfuse-docs)，官方文档，2025）把模型、工具与检索的 trace、token 用量和成本放到同一视图。

降本与可靠性催生三组机制。**路由**从规则走向偏好数据学习：RouteLLM（[RouteLLM](source:route-llm-2024)，同行评议，ICLR 2025）、RouterBench（[RouterBench](source:routerbench-2024)，预印本，2024）与 2026 年动态路由与级联综述（[Dynamic Model Routing and Cascading](source:model-routing-survey-2026)，同行评议综述，TMLR 2026）。**缓存**从 KV/前缀复用扩展到语义答案复用，并因提示缓存侧信道与网关隔离审计而必须把租户、权限与版本写进键（见下节）。**回退**从简单重试走向熔断、降级与预算：FrugalGPT 讨论提示适配、LLM 近似（含 completion cache）与级联，并实例化级联（[FrugalGPT](source:frugalgpt-2023)，预印本，2023），速率限制与重试以供应商文档为准（[Rate limits](source:anthropic-rate-limits)，官方文档，2025）。

共同规律是：**每增加一个节省成本或提升可用性的旋钮，就同时增加一类误判、陈旧、泄漏或级联风险**。完整背景见 [LLM 应用工程演进主线](story:app.product)。

## 先修、关联与岗位路线

硬先修是 [从提示到工作流](topic:app.prompt.workflow) 与 [RAG 架构演进](topic:app.rag.arch)；相关主题包括 [LLM API、流式与成本](topic:app.product.api)、[记忆与用户状态](topic:app.product.memory)、[Agent 模式](topic:agt.harness.patterns) 与 [LLM 应用评测](topic:app.product.eval)。

边界：Agent 规划循环、工具协议与权限归 [Agent 模式](topic:agt.harness.patterns) 与 [Agent Harness](branch:agt.harness)；连续批处理、KV/前缀缓存内部实现与容量调度归 [大模型推理系统](branch:sys.inf)（见 [推理服务系统](topic:sys.inf.serving)）；评测集、裁判与统计门禁归 [LLM 应用评测](topic:app.product.eval)；提示与上下文归 [Prompt Engineering 与 Context Engineering](branch:app.prompt)，检索与索引归 [信息检索与 RAG](branch:app.rag)。本主题只处理应用层的分层、路由、缓存与回退。

岗位路径：本主题是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的核心能力，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）、**RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）与 **推理优化工程师**（[推理优化工程师](path:inference)）理解在线服务约束的共同基础。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读；单元 1 画五层请求路径并手算延迟预算，单元 2 用混淆矩阵算路由成本/质量与边际分配，单元 3 算阈值收益、误命中损失与 TTL 命中率，单元 4 算回退可用性、熔断并发节省与预算截断，单元 5 设计任务状态机、工具网关、审批与事件日志并手算并发/审批容量。

**路线 B（线上诊断）**：p95 升高先拆分层预算与尾部分布；成本异常先查路由误判、缓存误命中与重试放大；质量下降先看路由决策日志与离线回放，再看缓存陈旧与回退输出校验；区域故障先核对熔断、降级阶梯与备用容量。

**路线 C（研究与架构）**：精读上述论文与官方文档，核对模型版本、数据集、成本假设、阈值与评测口径，区分同行评议、预印本、官方文档与厂商宣称。

可观察成果：① 画出分层架构并写出每层契约与指标；② 用混淆矩阵、边际成本与预算约束解释路由与级联；③ 设计带版本、租户与权限隔离的缓存键、阈值、TTL 与失效；④ 设计回退链、熔断与预算护栏并指出失效条件。

## 研究前沿与开放问题

- **路由与级联**：RouteLLM（同行评议，ICLR 2025）、RouterBench（预印本，2024）与 2026 年综述（同行评议综述，TMLR 2026）关注质量—成本帕累托、漂移与级联。开放问题：分布漂移下何时失效、如何用回放/影子流量检测、路由与缓存/批处理如何交互。
- **缓存隔离与隐私**：语义缓存存在误命中、陈旧与跨用户风险（[MeanCache](source:mean-cache-2024)，同行评议，IPDPS 2025；[vCache](source:vcache-2025)，同行评议，ICLR 2026）；提示缓存审计揭示计时侧信道（[Auditing Prompt Caching](source:auditing-prompt-caching-2025)，同行评议，ICML 2025），网关隔离审计要求键包含租户、权限与版本（[CacheProbe](source:cacheprobe-2026)，研讨会论文，SAGAI '26）。开放问题：统一键与失效协议、隔离可证明性、验证成本与删除传播。
- **回退与预算**：FrugalGPT（预印本，2023；讨论提示适配、LLM 近似与级联）与供应商速率限制文档（官方文档，2025）给出级联与重试基线。开放问题：备用容量与故障切换风暴、降级质量自动验证、重试预算与幂等标准化。
- **可观测与编排**：OpenTelemetry GenAI 语义约定（开放标准，2025）、LangGraph 与 Langfuse 文档（官方文档，2025–2026）连接 trace、状态与评估。开放问题：跨层语义一致性、敏感提示脱敏、质量漂移检测与降级决策审计。

上述结论依赖各自模型、数据、成本与评测配置；预印本与研讨会论文尚未经过长期同行检验，实际选型需结合自身流量与合规约束。

## 单元阅读顺序与检查方式

1. [分层架构：网关、编排与数据层](unit:app.product.architecture.layers)：复算延迟预算、并发与追踪完整率。
2. [模型与提示路由](unit:app.product.architecture.routing)：复算路由/级联成本质量、边际分配与回放。
3. [缓存、语义缓存与复用](unit:app.product.architecture.cache)：复算阈值命中、误命中损失、TTL 与隔离。
4. [回退、降级与成本护栏](unit:app.product.architecture.fallback)：复算可用性、熔断并发节省、重试放大与预算截断。
5. [Agent 应用运行时架构：任务状态、工具网关与审批](unit:app.product.architecture.agent-runtime)：用 Little 定律、期望尝试与每成功成本设计状态机、工具网关、审批与恢复。

检查方式：给定流量、成本、延迟、错误率与合规约束，能否在十分钟内写出延迟/成本/可用性预算并指出最可能失效的一层？能否解释“加了路由器成本反升”“语义缓存命中率很高但体验变差”“配了备用模型仍整体不可用”“max_tokens 限制住了但总费用仍超支”？完成标准是独立复算五个单元的手算示例并说清前提与边界。
