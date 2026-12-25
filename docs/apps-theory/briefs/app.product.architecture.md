# 写作简报 · 应用架构与路由

- 主题 ID：`app.product.architecture`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/architecture.md`
- 单元目录：`src/content/handbook/apps/product/architecture/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.workflow, app.rag.arch
- 相关主题：app.product.api, app.product.memory, agt.harness.patterns
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

LLM 应用架构把模型调用、检索、工具、缓存、队列与路由组织成可运营系统；需要区分确定性编排与自主代理，并为供应商、模型与提示变化保留替换空间。

## 本模块知识单元（按顺序写独立文件）

### 1. 分层架构：网关、编排与数据层（`app.product.architecture.layers`）
- 文件：`src/content/handbook/apps/product/architecture/layers.md`
- order：1
- 摘要：典型应用分为接入与网关、编排层、模型与检索能力层、数据与记忆层以及可观测层，各层以清晰契约解耦。
- 必须覆盖的要点：
  - API 网关负责鉴权、限流、租户隔离与请求日志
  - 编排层管理工作流、状态、重试与工具调用，避免散落在业务代码
  - 模型抽象层统一供应商协议、模型版本与参数配置
  - 数据层承载会话、向量索引、工件与审计日志，需一致性设计
  - 可观测层通过统一 trace 与指标贯通网关、编排、检索与模型调用，支撑容量与质量治理
- 绑定来源 ID：langgraph-docs、anthropic-agents-2024、otel-genai、langfuse-docs

### 2. 模型与提示路由（`app.product.architecture.routing`）
- 文件：`src/content/handbook/apps/product/architecture/routing.md`
- order：2
- 摘要：路由按任务类型、难度、成本与延迟选择模型、提示或检索策略；好的路由在质量不降的前提下显著节省成本。
- 必须覆盖的要点：
  - RouteLLM 用偏好数据训练路由器，在强模型与弱模型间按预算动态选择
  - 路由器可用规则、分类器或 LLM 打分，需置信度与兜底策略
  - RouterBench 提供多模型路由评估，关注质量-成本帕累托前沿
  - 路由决策需记录并离线回放，防止分布漂移导致降级
  - 2024–2026 从偏好学习路由器扩展到多模型通用路由与级联；误判需兜底并记录决策以便回放
- 绑定来源 ID：route-llm-2024、routerbench-2024、model-routing-survey-2026

### 3. 缓存、语义缓存与复用（`app.product.architecture.cache`）
- 文件：`src/content/handbook/apps/product/architecture/cache.md`
- order：3
- 摘要：缓存从精确提示、检索结果到语义近似答案分层存在，能显著降本降延迟，但会带来一致性与隐私风险。
- 必须覆盖的要点：
  - 精确前缀缓存复用 KV 与提示，语义缓存按嵌入相似度复用历史答案
  - 缓存键需包含模型版本、提示版本、用户权限与上下文指纹
  - 语义缓存存在误命中与陈旧答案风险，需阈值、失效与人工校验
  - 对个性化与敏感内容禁用共享缓存，避免跨用户泄露
  - 语义缓存存在误命中、陈旧与跨用户风险；提示缓存侧信道与网关隔离审计要求缓存键包含权限、租户与版本
- 绑定来源 ID：mean-cache-2024、vcache-2025、auditing-prompt-caching-2025、cacheprobe-2026

### 4. 回退、降级与成本护栏（`app.product.architecture.fallback`）
- 文件：`src/content/handbook/apps/product/architecture/fallback.md`
- order：4
- 摘要：单模型或多组件依赖故障时，架构需通过备用模型、缓存、简化流程与人工兜底保持可用，并约束成本与质量边界。
- 必须覆盖的要点：
  - 主模型超时或限流时切到备用供应商或小模型，并校验输出质量
  - 降级路径包括返回缓存、限制功能、转人工或明确告知不可用
  - 为每次请求设置 token 与费用预算，超限时截断或拒绝
  - 熔断与健康检查需避免级联故障和故障切换风暴
- 绑定来源 ID：frugalgpt-2023、anthropic-rate-limits

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `route-llm-2024` · paper · 2024 · RouteLLM: Learning to Route LLMs with Preference Data — Ong et al.；同行评议；用偏好数据学习强弱模型路由 https://arxiv.org/abs/2406.18665
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `model-routing-survey-2026` · survey · 2026 · Dynamic Model Routing and Cascading for Efficient LLM Inference: A Survey — Yasmin Moslem, John D. Kelleher；同行评议综述（TMLR 2026）；动态模型路由与级联 https://arxiv.org/abs/2603.04445v3
- `cacheprobe-2026` · paper · 2026 · CacheProbe: Auditing Prompt Cache Isolation in Gateway APIs — Ryan Fahey；研讨会论文（SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）；网关提示缓存隔离审计 https://arxiv.org/abs/2605.30613v1
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/

单元绑定来源：
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-rate-limits` · docs · 2025 · Rate limits — Anthropic；官方文档；速率限制与重试建议 https://docs.anthropic.com/en/api/rate-limits
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `cacheprobe-2026` · paper · 2026 · CacheProbe: Auditing Prompt Cache Isolation in Gateway APIs — Ryan Fahey；研讨会论文（SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）；网关提示缓存隔离审计 https://arxiv.org/abs/2605.30613v1
- `frugalgpt-2023` · paper · 2023 · FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance — Chen, Zaharia, Zou；预印本；级联、路由与缓存降本 https://arxiv.org/abs/2305.05176
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `mean-cache-2024` · paper · 2025 · MeanCache: User-Centric Semantic Caching for LLM Web Services — Protsenko et al.；同行评议（IPDPS 2025；arXiv 2024）；语义缓存与用户隐私 https://arxiv.org/abs/2403.02694
- `model-routing-survey-2026` · survey · 2026 · Dynamic Model Routing and Cascading for Efficient LLM Inference: A Survey — Yasmin Moslem, John D. Kelleher；同行评议综述（TMLR 2026）；动态模型路由与级联 https://arxiv.org/abs/2603.04445v3
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `route-llm-2024` · paper · 2024 · RouteLLM: Learning to Route LLMs with Preference Data — Ong et al.；同行评议；用偏好数据学习强弱模型路由 https://arxiv.org/abs/2406.18665
- `routerbench-2024` · paper · 2024 · RouterBench: A Benchmark for Multi-LLM Routing System — Hu et al.；预印本；多模型路由基准与成本-质量评估 https://arxiv.org/abs/2403.12031
- `vcache-2025` · paper · 2026 · vCache: Verified Semantic Prompt Caching — Schroeder et al.；同行评议（ICLR 2026；arXiv 2025）；带错误界与验证的语义缓存 https://arxiv.org/abs/2502.03771

## 技术演进上下文

- 阶段「问题背景」：早期 LLM 应用只是把用户输入直接发给模型 API 并展示文本；缺少会话状态、错误恢复、成本计量与质量评估，体验和可靠性直接受供应商可用性与限流波动左右。（局限：单次调用无法完成多步任务，无状态无缓存使成本高，输出不可控且难以评估。）
- 阶段「早期方法」：应用开始加入对话状态、模板化提示、流式前端与简单 RAG，通过重试和备用模型应对失败，并用日志与人工抽检观察质量；部分团队开始沉淀少量固定评测样例。（局限：逻辑散落在业务代码，缓存与权限不一致，评测依赖个案直觉，成本不可控。）
- 阶段「核心瓶颈」：流量上升后暴露质量-成本-延迟三角：大模型昂贵、长上下文慢、单模型故障影响全局；记忆膨胀带来隐私与一致性问题，缺少发布门禁使回归频发。（局限：路由与缓存可能带来误判和陈旧答案，评测集与线上分布脱节。）
- 阶段「技术突破」：模型路由与级联、提示缓存、语义缓存和降级策略显著降本；RAG 与结构化输出提升可控性；LLM 裁判与在线实验让评估规模化，护栏与审计支撑上线。（局限：多模型多缓存组合复杂度高，裁判偏置与隐私风险需持续校准，安全仍依赖纵深防御。）
- 阶段「方法分化」：架构分化为轻量 API 编排加托管能力与自建模型网关、推理两条路线；交互分化为聊天助手、嵌入式 copilot 与自动化代理；治理上出现集中平台团队与产品团队自治的取舍。（局限：自建带来运维与合规负担，托管受锁定与配额限制；代理化放大权限与不可预测风险。）
- 阶段「当前主流」：主流实践采用分层架构：统一模型网关、路由与回退、分层缓存、带权限的记忆与检索、离线与在线评测门禁、隐私与内容护栏，以及监控和成本归因。（局限：长尾失败与模型升级回归仍存在，跨供应商兼容与成本预测困难，用户信任依赖透明与可控。）
- 阶段「前沿探索」：前沿探索自适应路由与级联、端到端可观测与自动根因分析、用户可控记忆与遗忘、语义缓存一致性与面向代理的权限审批架构；评测走向影子回放与持续学习。 2024–2026 年 LLM-as-Judge 校准、动态模型路由综述、提示缓存侧信道审计、Mem0/A-MEM 记忆与 OpenTelemetry GenAI 可观测性，把应用工程推向评测统计化与运行可审计。（局限：自适应系统难以验证，记忆删除与缓存失效的传播尚无统一标准，监管要求持续演化。）
- 阶段「开放问题」：该领域仍待回答：路由、缓存与级联能在质量约束下把单位任务成本降低多少；LLM 裁判与在线指标的相关系数需达到多少才足以作为发布门禁；用户可控记忆的删除能否在缓存与多端会话中保持一致；以及语义缓存如何兼顾命中率与多租户隐私。 仍需回答：路由/缓存/级联在质量约束下能降低多少单位成本、裁判与在线指标的相关系数达到多少才可作门禁、记忆删除与缓存隔离如何在多端一致，以及开源与商业栈之间的语义与成本可比性。（局限：这些问题需要跨租户的真实流量与长期实验，离线评测无法完全代表线上收益与风险。）

## 岗位路径出现位置

- 推理优化工程师（`inference`）：进阶 · 应用侧性能预算
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 在线系统与记忆
- LLM 应用工程师（`llm-app`）：核心阶段 · 应用架构与交付
- Agent 应用工程师（`agent-app`）：核心阶段 · 评估、交付与产品化

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
