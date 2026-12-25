# 写作简报 · 追踪、审计与成本

- 主题 ID：`agt.infra.observability`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/observability.md`
- 单元目录：`src/content/handbook/agents/infra/observability/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop
- 相关主题：agt.harness.eval, ev.eval.agent
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题覆盖 Agent 平台的可观测性与成本：以 OpenTelemetry 的 trace、span 和语义约定记录模型、工具与沙箱执行，用 W3C Trace Context 跨服务传播上下文，以脱敏后的不可变审计日志满足合规，并把 token 与工具成本归因到租户。

## 本模块知识单元（按顺序写独立文件）

### 1. 分布式追踪与 Agent span 建模（`agt.infra.observability.tracing`）
- 文件：`src/content/handbook/agents/infra/observability/tracing.md`
- order：1
- 摘要：一次 Agent 运行形成一个 trace，每个模型请求、工具调用、沙箱命令与子代理各占一个 span，父子关系表达嵌套与并发。W3C traceparent 把上下文传播到 HTTP 下游，异步任务需显式携带上下文，否则调用链断裂或错接。
- 必须覆盖的要点：
  - trace 表示端到端任务，span 表示模型调用、工具执行与子代理等操作
  - W3C traceparent/tracestate 在服务间传递 trace ID、父 span ID 与采样标记
  - 并发子代理的 span 通过链接或父子关系表达 fan-out/fan-in 结构
  - 按错误率或长尾延迟做尾部采样，避免高流量下存储爆炸
  - OTel GenAI 约定已迁至独立仓库，含 agent span 与 MCP 约定；接入 Langfuse/LangSmith 时注意语义约定版本
- 绑定来源 ID：w3c-trace-context、otel-docs、otel-genai-repo、langfuse-docs、langsmith-observability

### 2. GenAI 语义约定与指标（`agt.infra.observability.genai-telemetry`）
- 文件：`src/content/handbook/agents/infra/observability/genai-telemetry.md`
- order：2
- 摘要：OpenTelemetry 的 GenAI 语义约定为模型调用定义统一属性，如请求模型、操作名、输入输出 token 数、结束原因等，使不同厂商的模型调用可以统一统计延迟、吞吐、错误率与 token 消耗，并关联到日志与指标。
- 必须覆盖的要点：
  - gen_ai.* 属性标准化模型名、操作类型、token 用量与响应结束原因
  - 指标覆盖请求延迟、首 token 时间、错误率与每请求 token 分布
  - 提示与响应内容默认敏感，应通过采集开关与脱敏处理器控制
  - 统一约定支持跨模型供应商比较成本与性能，而不被单一 SDK 绑定
  - GenAI 语义约定处于开发态（semconv-genai-dev），属性仍可能变动；已迁至独立仓库并含 agent/MCP 遥测
- 绑定来源 ID：otel-genai、otel-docs、otel-genai-repo

### 3. 审计日志、脱敏与合规留存（`agt.infra.observability.audit`）
- 文件：`src/content/handbook/agents/infra/observability/audit.md`
- order：3
- 摘要：除调试用的追踪外，平台还需记录谁在何时让哪个 Agent 访问了何种数据、执行了什么工具、由谁审批；审计日志应追加写入、访问受限并保留完整上下文，同时对提示与工具输出中的个人数据做脱敏或哈希化，区分调试日志与合规证据。
- 必须覆盖的要点：
  - 审计事件记录主体、租户、工具、参数摘要、审批人与结果，不可静默修改
  - 提示与输出中的 PII 按字段规则脱敏或哈希，密钥永不进入日志
  - 调试数据与合规留存的保留期、访问权限和存储位置需分别定义
  - 以 WORM 存储或哈希链提供篡改可发现性，支撑事后取证
  - 审计与事件响应留存依据 NIST SP 800-61r3（2025）与 EU AI Act 记录义务；区分调试数据与合规证据
- 绑定来源 ID：otel-docs、nist-sp-800-61r3、eu-ai-act-2024、nist-genai-600-1-2024

### 4. Token 计费、成本归因与预算控制（`agt.infra.observability.cost`）
- 文件：`src/content/handbook/agents/infra/observability/cost.md`
- order：4
- 摘要：模型调用是 Agent 的主要变动成本：需要按输入、输出、缓存命中分别计量 token 与单价，把成本归因到租户、会话、工具与子代理，并设置预算阈值、告警与熔断。成本数据应来自同一份用量记录，避免账单与监控口径不一致。
- 必须覆盖的要点：
  - 按输入、输出与缓存 token 分别计价，记录模型单价与调用时间戳
  - 成本维度覆盖租户、运行、步骤、工具与子代理，支持逐层下钻
  - 设置软预算告警与硬预算熔断，防止循环调用消耗失控
  - 成本与成功率、延迟联合看板，用于成本感知的路由与模型选择
  - 按 FOCUS 规范化账单/用量数据，区分模型 token（含缓存读/写）、工具调用与沙箱 CPU/内存/存储/出网成本
- 绑定来源 ID：otel-genai、focus-spec、daytona-docs、langfuse-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `otel-docs` · docs · 2026 · OpenTelemetry Documentation — OpenTelemetry Authors；官方文档；traces/metrics/logs 与上下文传播 https://opentelemetry.io/docs/
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `w3c-trace-context` · standard · 2021 · Trace Context Level 1 — W3C；W3C 标准；traceparent/tracestate 传播格式 https://www.w3.org/TR/trace-context/
- `otel-genai-repo` · standard · 2026 · OpenTelemetry Semantic Conventions for Generative AI (GenAI) — OpenTelemetry；官方仓库（2026-12-25 访问）；GenAI 语义约定已从主 semconv 仓库迁至本仓库，覆盖 GenAI client 的 span/metrics/events、MCP 与各 provider 约定；schema URL 为 semconv-genai-dev（开发态，非稳定） https://github.com/open-telemetry/semantic-conventions-genai
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `langsmith-observability` · docs · 2024 · LangSmith Observability — LangChain；官方文档；trace、评估与监控 https://docs.langchain.com/langsmith/observability
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `focus-spec` · standard · 2026 · FOCUS: FinOps Open Cost and Usage Specification — FinOps Foundation；开放规范（2026-12-25 访问）；规范化云、AI、SaaS 等账单与用量数据，支撑跨供应商成本归因与计费口径 https://focus.finops.org/
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs

单元绑定来源：
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `focus-spec` · standard · 2026 · FOCUS: FinOps Open Cost and Usage Specification — FinOps Foundation；开放规范（2026-12-25 访问）；规范化云、AI、SaaS 等账单与用量数据，支撑跨供应商成本归因与计费口径 https://focus.finops.org/
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `langsmith-observability` · docs · 2024 · LangSmith Observability — LangChain；官方文档；trace、评估与监控 https://docs.langchain.com/langsmith/observability
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `otel-docs` · docs · 2026 · OpenTelemetry Documentation — OpenTelemetry Authors；官方文档；traces/metrics/logs 与上下文传播 https://opentelemetry.io/docs/
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `otel-genai-repo` · standard · 2026 · OpenTelemetry Semantic Conventions for Generative AI (GenAI) — OpenTelemetry；官方仓库（2026-12-25 访问）；GenAI 语义约定已从主 semconv 仓库迁至本仓库，覆盖 GenAI client 的 span/metrics/events、MCP 与各 provider 约定；schema URL 为 semconv-genai-dev（开发态，非稳定） https://github.com/open-telemetry/semantic-conventions-genai
- `w3c-trace-context` · standard · 2021 · Trace Context Level 1 — W3C；W3C 标准；traceparent/tracestate 传播格式 https://www.w3.org/TR/trace-context/

## 技术演进上下文

- 阶段「理论基础」：操作系统提供 namespace、cgroup、seccomp 与虚拟化等隔离原语；分布式系统理论给出租约、fencing token、幂等与事件溯源等一致性工具；可观测性领域则以 trace、span 与语义约定描述请求路径。这些理论共同回答了如何划定隔离边界、如何安全重试以及如何度量成本。（局限：通用理论不直接对应 Agent 的开放工具调用与长时任务，需把抽象映射到具体沙箱、队列与状态模型。）
- 阶段「核心瓶颈」：当并发租户增多后，共享内核的容器逃逸风险、并发 worker 重复执行任务、工作区残留与凭证泄露成为主要事故来源；请求链路跨越模型、工具与沙箱，没有统一 trace 就难以定位失败和计费。安全边界与运维可见性同时制约规模化。（局限：逐项修补配置无法消除结构性风险，也缺少可度量的 SLO 与配额，成本失控难以察觉。）
- 阶段「当前主流」：当前主流平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，通过 MCP 网关统一接入工具并以策略引擎控制权限，用 OpenTelemetry 追踪模型与工具调用并按租户归因 token 成本，同时以 SBOM、默认拒绝网络策略与密钥代理构成安全基线。（局限：组件繁多导致攻击面与运维负担增加，跨组件的身份、配额与策略一致性仍依赖严密集成。）
- 阶段「开放问题」：开放问题包括：如何在不牺牲冷启动和密度的前提下给出可验证的隔离保证；如何为跨会话长期记忆设计租户隔离与遗忘机制；如何在多模型多工具链路中精确归因成本与故障；以及如何把 SLO、审计与灾难恢复要求固化为可自动验证的平台契约。（局限：这些问题牵涉安全、性能与经济性的根本权衡，现有基准和形式化保证都还不充分。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
