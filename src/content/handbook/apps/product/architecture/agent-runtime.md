---
uid: app.product.architecture.agent-runtime
kind: unit
title: "Agent 应用运行时架构：任务状态、工具网关与审批"
description: "从一次跨多分钟的任务出发，设计任务/会话状态、编排与事件日志、工具网关、审批策略、幂等恢复与多租户审计，并手算并发、重试放大、审批吞吐与每成功成本。"
order: 5
reviewed: "2026-12-26"
status: published
---

## 问题动机与学习目标

单轮 LLM 应用的架构可以围绕“一次请求—一次响应”组织；Agent 应用不行。一次任务可能持续数分钟到数小时，跨越多个模型调用、工具执行、检索、人工审批与中断恢复；它修改外部系统（订单、工单、邮件、数据库），失败会产生真实副作用。若仍用同步 API 处理器包住整个循环，会同时遇到五个问题：请求超时后任务状态丢失、工具重试造成重复扣款、审批只能“提示模型自己停下”、多个租户共享状态/缓存、线上失败无法从 trace 还原。

[分层架构：网关、编排与数据层](unit:app.product.architecture.layers) 给出通用五层；[回退、降级与成本护栏](unit:app.product.architecture.fallback) 讨论降级链；本单元聚焦 **Agent 应用运行时**：任务如何被建模成可持久化的状态机、工具如何经过受治理的网关、审批/权限如何成为确定性控制、事件日志如何支撑恢复与审计、以及应用层与 Harness/Infra 平台的分工。学完本单元，你应能：

1. 画出 Agent 应用从任务受理到完成/升级的组件与状态边界，区分应用运行时、Harness 控制层与基础设施平台的职责。
2. 为有副作用任务设计事件日志、检查点、幂等执行与审批策略，并推导重试放大与未知结果的处理。
3. 用 Little 定律、期望尝试次数与成本模型手算并发、审批吞吐与每成功成本，识别容量与失败瓶颈。
4. 解释为何运行时能力（状态、工具网关、审批、审计）必须由确定性代码而非提示词承担。

## 定义、符号与架构假设

**任务（Task）**：一个具有目标、终态断言与预算的业务工作单元；**运行（Run）** 是任务的一次尝试，可由中断/重试产生多个 Run；**步骤（Step）** 是一次模型调用、工具执行、检索或审批等待。

**Agent 应用运行时**由以下职责构成（与 Harness/Infra 的边界见后文对比表）：

- **任务编排器**：把任务表示为显式状态机/工作流，决定下一步是调用模型、执行工具、等待审批、重试、补偿还是升级人工；保存状态转移与预算。
- **上下文/记忆装配器**：按预算组装系统指令、工具目录、状态摘要、证据、工具结果，调用 [上下文管理、压缩与工件](topic:agt.harness.context) 与检索服务。
- **模型网关**：模型路由、版本/参数映射、流式事件、限流/超时/重试与用量记账。
- **工具网关**：统一工具注册、参数校验、凭证注入（短期/最小权限）、幂等键、错误归一、审计与限流；它连接企业 API 与 MCP 等协议（见 [工具协议与互操作](topic:agt.harness.protocols)）。
- **审批与策略服务**：按动作风险分级与业务规则决定自动/确认/审批/拒绝/转人工，保存审批证据与超时策略。
- **事件日志与检查点存储**：追加写入的状态转移、模型/工具调用、审批与结果，支撑恢复、重放、审计与评测；事件日志语义见 [检查点与事件日志](unit:agt.harness.recovery.checkpoint)。
- **观测与成本账本**：trace/span、指标、告警、每任务/每成功成本归因。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $\lambda$ | 任务到达率 | 任务/s |
| $W$ | 任务平均在运行时长（含等待） | s |
| $C$ | 系统内平均在途任务/并发数 | 个 |
| $p$ | 单次下游调用失败率 | 概率 |
| $r$ | 最大尝试次数 | 次 |
| $\mathbb{E}[N]$ | 单步期望尝试次数 | 次 |
| $q_a$ | 动作需要人工审批的比例 | 比例 |
| $t_a$ | 人工处理平均时长 | s |
| $c_m,c_t,c_h$ | 模型、工具、人工单次成本 | 金额 |
| $P_{\text{succ}}$ | 任务级成功率 | 概率 |

**假设与口径**：到达率按任务创建计，而非每步调用；在途数用 Little 定律估计均值，突发/尾部需按队列模型或压测修正；失败独立假设仅用于基线推导；成本以“每成功任务”为最终口径，包含重试、工具、检索与人工。

## 推导、机制与流程

### 状态机与责任边界

典型任务的生命周期是：`created → planning/context → awaiting_model → awaiting_tool → awaiting_approval → verifying → completed | failed | cancelled | escalated`。每次状态转移必须由编排器代码校验并持久化，而不是让模型在自然语言里“宣布完成”。模型只提出候选动作（调用哪个工具、参数是什么、是否认为完成）；编排器根据策略、预算、终态断言与外部结果决定是否接受、重试、补偿或升级。

```text
on_event(state, event):
  if state.budget_exceeded(event.usage): return escalate("budget")
  if event.type == TOOL_REQUEST:
      if not policy.allows(event.tool, event.args, state.actor): return deny_or_escalate()
      if policy.requires_approval(event): persist(PENDING_APPROVAL); return wait()
      return tool_gateway.execute(idempotency_key(state.id, event.step), event)
  if event.type == TOOL_RESULT:
      return verifier.check(state, event) ? transition_next(event) : replan_or_escalate()
  if event.type == MODEL_DONE:
      return verifier.terminal_assertion(state) ? complete() : continue_or_limit()
```

这里的关键是**控制反转**：安全、预算、权限、终态与恢复属于编排器/工具网关/策略服务；模型负责在允许的动作空间内提出下一步。若把“必须审批退款”只写进系统提示，提示注入、模型漂移或版本升级都可能绕过它；确定性策略与工具网关不依赖模型“听话”。

### 事件日志、检查点与幂等执行

每次状态转移与外部调用写追加事件：`event_id`、任务/Run ID、序号、时间、actor/tenant、模型/提示/工具/索引版本、输入输出摘要（脱敏）、token/成本、审批人、幂等键与结果。事件日志是恢复、审计、评测与回放的唯一事实源；检查点可从事件重放得到，避免“摘要即状态”。

外部副作用必须处理“未知结果”：调用超时/连接中断时服务端可能已经执行。应用为每个业务动作生成稳定幂等键（例如 `task_id:step_id:action_hash` 或业务单据 ID），由工具网关透传并在服务端持久化去重；重复请求返回同一结果。若工具不支持幂等，则编排器必须先查询真实状态/对账，再决定重试、补偿或升级人工，不能把超时直接当失败。

最大尝试 $r$ 的成功率与期望调用次数为 $P_r=1-(1-p)^r$、$\mathbb{E}[N]=(1-(1-p)^r)/p$。重试仅允许用于可重试错误（限流、瞬时网络、部分 5xx）；参数错误、权限拒绝和业务永久错误应进入修正参数、审批或终止路径。所有重试共享总截止时间与重试预算，并配合退避抖动与熔断，防止下游故障引发重试风暴。

### 工具网关、审批与审计

工具网关把所有外部能力收口到统一契约：工具元数据（名称、描述、schema、风险等级、读写/可逆性、权限 scope）、调用前校验、凭证注入、限流/配额、幂等、结果脱敏与审计。Agent 不持有长期管理员密钥；网关按“任务发起人 + 业务上下文”换取短期委托凭证，遵循最小权限（见 [权限、审批与安全边界](topic:agt.harness.permissions) 与 [工具定义与函数调用](topic:agt.harness.tools)）。

审批是确定性状态节点，不是提示语：高风险动作（不可逆、超金额、外部发送、跨租户/权限变更）触发 `awaiting_approval`，展示结构化摘要（请求人、目标资源、动作、关键参数、风险理由、证据链接、回滚/补偿方式）；审批通过后才执行，拒绝/超时进入拒绝、重试或升级路径。若审批人不在线，任务不应卡死：设置超时策略（取消/降级/转其他审批人）并记录原因。

多租户与隐私：所有任务、事件、记忆、缓存、审计按 `tenant_id` 隔离，访问走 RBAC/ABAC；日志脱敏与保留期限由策略配置；跨租户共享只允许去标识化的聚合指标。

### 容量与成本推导

在途并发由 Little 定律 $C=\lambda W$ 估计；若每任务还包含异步等待（工具/审批/异步通知），应把“活跃计算并发”和“等待中任务数”分开，前者决定模型/工具配额，后者决定队列与存储容量。每任务期望成本可写为：

$$
C_{\text{task}}=\sum_{j}\mathbb{E}[N_j]\big(c_m^{(j)}+c_t^{(j)}\big)+q_a P_{\text{succ}}\,c_h+ (1-P_{\text{succ}})L_{\text{fail}},
$$

其中 $L_{\text{fail}}$ 是一次失败任务的返工/人工/业务损失，$q_a$ 可按任务类型或动作粗略估计；审批吞吐需满足 $\lambda q_a t_a\le A$（$A$ 为审批容量/并行处理率），否则审批会成为瓶颈，必须分级、并行化或改为异步通知而非阻塞一切流程。

## 手算示例

设某客服工单 Agent：$\lambda=2$ 任务/s，平均每个活跃任务 $W=15$ s（含 6–8 步模型与工具调用）→ $C=\lambda W=30$ 个在途任务。系统 20% 的任务进入人工审批（$q_a=0.2$），平均人工处理 $t_a=120$ s；所需审批并行处理率 $\lambda q_a t_a$ 的等价并发为 $2\times0.2\times120=48$，若只有 5 名客服可同时处理，审批队列会迅速积压（到达率 $0.4$ 个/s，处理能力约 $5/120\approx0.042$ 个/s），必须降低审批比例、分段审批或扩容。

下游工具单次失败率 $p=0.05$，最多 $r=2$ 次尝试：$P_r=1-0.95^2=0.9975$，$\mathbb{E}[N]=(1-0.0025)/0.95=1.05$。若每任务平均 8 次工具调用、单次模型 0.01 美元 + 工具 0.002 美元，模型/工具期望成本约 $8\times1.05\times0.012\approx 0.101$ 美元；每任务审批人工成本约 $0.2\times0.5\times1=0.10$ 美元（假设单次人工 1 美元）；若 $P_{\text{succ}}=0.92$，每次失败返工/人工损失 $L=2$ 美元，则每成功成本约为 $(0.101+0.10+0.08\times2)/0.92\approx 0.393$ 美元。可以看到人工审批与失败返工常常大于模型费；若为省 0.01 美元跳过幂等导致 0.5% 重复退款（每笔损失 50 美元），期望损失 0.25 美元会立刻超过节省。

## 对比与选型：自研、框架、托管运行时

| 方案 | 提供的原语 | 优势 | 代价/风险 | 适用条件 |
| --- | --- | --- | --- | --- |
| 同步 LLM 应用分层 | 请求/响应、缓存、路由 | 简单、易测 | 无长任务状态/恢复/审批；超时即丢 | 单轮或少轮应用 |
| 自研状态机+事件日志 | 业务自定义状态、检查点、网关、审批 | 控制力强、无锁定、可贴合合规 | 要自建并发、持久化、重试、租户、观测 | 核心差异大/合规特殊/团队工程强 |
| 开源图编排框架 | 状态图、检查点、中断恢复、追踪 | 成熟原语、生态与可调试 | 抽象/版本学习成本、需适配权限与部署 | 多步状态流、需要恢复与 HITL |
| 托管 Agent 运行时/SDK | 会话、沙箱、持久事件、工具/权限、追踪 | 上线快、平台保障、少运维 | 锁定、费用、功能/权限适配与迁移风险 | 通用任务、想快速验证与按量扩展 |

实际常用“工作流外壳 + 局部 Agent + 工具网关 + 可替换模型/运行时适配层”：核心任务契约、评估、策略、权限与审计留在自有代码，通用执行/沙箱/流式/追踪优先复用成熟框架或托管服务，并保留状态导出与退出路径。

## 误区、反例与失效边界

- **把状态放在模型上下文**：上下文压缩/窗口切换/重启后状态丢失，且模型可能改记忆；状态必须在事件日志/存储中，上下文只是投影。
- **审批在提示里**：模型可以生成“我已请求审批”或忽略审批直接调用工具；审批必须是编排器状态与工具网关强制点。
- **工具网关只做转发**：没有幂等、错误归一、凭证作用域、限流与审计，会把模型错误放大为生产事故。
- **所有任务同步阻塞审批/工具**：人工或长工具调用会占满请求与 worker；应异步化、持久化等待状态并支持通知/恢复。
- **多租户共享状态/缓存**：缓存键或事件查询遗漏租户/权限会导致越权泄漏；审计日志也要按租户隔离与访问控制。
- **边界不清**：把多租户沙箱/调度/平台运维都塞进应用运行时，或把任务成功定义/业务审批推给 Harness 平台；双方应按任务/运行语义、工具/权限契约与可观测字段协作（参见 [Agent 应用工程师](path:agent-app) 与 [Agent 基础设施](branch:agt.infra)）。

## 研究前沿与开放问题

2024–2026 的工程进展把 Agent 运行时从“自建循环+日志”推进到“可恢复状态图、事件流、权限与托管平台”。LangGraph 文档（[LangGraph Documentation](source:langgraph-docs)，官方文档，2026）把状态图、检查点与中断恢复作为编排原语，其持久化（[LangGraph Persistence](source:langgraph-persistence)，官方文档，2024）与中断（[LangGraph Human-in-the-loop / Interrupts](source:langgraph-interrupts)，官方文档，2024）说明长任务需要线程级状态与人工介入；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025）把 agent loop、handoffs、guardrails 与 tracing 作为轻量原语；Anthropic 的 Agents SDK 工程博客（[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)，工程博客，2025）与长期运行 harness（[Effective harnesses for long-running agents](source:anthropic-long-harness)，工程博客，2025）讨论工具、权限、上下文交接与终态验证。OpenTelemetry GenAI 语义约定（[OpenTelemetry Semantic Conventions for Generative AI](source:otel-genai-repo)，开放标准，2026）与 Langfuse 等实现（[Langfuse Documentation](source:langfuse-docs)，官方文档，2025）把模型、工具、检索与审批的 trace/成本放进同一视图。

开放问题包括：跨运行时/框架的任务与事件语义标准化（如何导出与恢复状态而不锁定）；审批、预算与副作用补偿的声明式策略如何跨工具/协议统一；长任务活锁与委派失败的运行时检测（参见 [Livelock in the Agent Harness](source:livelock-2026)，预印本，2026）；以及多租户、隐私删除与审计事件在事件日志/缓存/副本中的一致传播。预印本与快速演化的官方文档需按版本复核，不能把单一厂商原语当行业标准。

## 自测与面试追问

1. 为什么不能把任务状态只放在对话上下文里？如果每 10 轮压缩一次历史，需要额外保存哪些结构化字段？
2. 一个有副作用的工具超时后，编排器应该如何判断重试、查询对账、补偿还是升级人工？幂等键应由谁生成、如何保证稳定？
3. 用 Little 定律估算 $\lambda=2$ 任务/s、$W=15$ s 的并发；若 20% 任务需要 2 分钟人工审批，审批侧需要多少并行容量？如何降低阻塞？
4. 对比自研状态机、开源图编排框架与托管 Agent 运行时的权限、恢复、可观测与锁定风险；你会如何保留退出路径？
5. 如果审计要求永久保留原始工具输入输出，而隐私要求删除个人数据，你会如何设计事件日志的保留/脱敏/访问控制？

## 参考来源与延伸

- 架构与编排：[LangGraph Documentation](source:langgraph-docs)、[OpenAI Agents SDK](source:openai-agents-sdk)、[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)、[Building effective agents](source:anthropic-agents-2024)。
- 长任务与恢复：[Effective harnesses for long-running agents](source:anthropic-long-harness)、[LangGraph Persistence](source:langgraph-persistence)、[LangGraph Human-in-the-loop / Interrupts](source:langgraph-interrupts)、[Livelock in the Agent Harness](source:livelock-2026)。
- 观测与安全：[OpenTelemetry Semantic Conventions for Generative AI](source:otel-genai-repo)、[Langfuse Documentation](source:langfuse-docs)、[Tool-Calling LLM Agents Under Realistic MCP Faults](source:mcp-faults-2026)。

延伸阅读：[任务与产品建模](topic:app.product.delivery)、[Agent 编排设计模式](topic:agt.harness.patterns)、[可观测性与事故响应](topic:agt.harness.eval)、[Agent 应用工程师岗位路径](path:agent-app)。
