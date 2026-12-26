---
uid: app.product.api.agent-events
kind: unit
title: "Agent 任务事件流、取消与异步恢复"
description: "把长时 Agent 任务表示为可恢复的任务/事件流 API：事件模型、游标与重放、SSE/Webhook/轮询取舍、取消传播、幂等消费、背压与成本手算。"
order: 5
reviewed: "2026-12-26"
status: published
---

## 问题动机与学习目标

[流式输出与增量协议](unit:app.product.api.streaming) 解决的是单次模型调用的 token 增量与半截工具参数；Agent 任务比这更长、更复杂：一个任务可能包含多次模型调用、工具执行、检索、人工审批与等待外部异步结果，网络断开或页面刷新后用户仍要看到进度、继续审查、取消或恢复。仅把模型 token 流同步返回给浏览器会在五处失效：长任务超过 HTTP 超时；断线后无法续接；取消只停在前端而工具继续执行；多端/通知无统一状态；审计与回放缺少事件序列。

本单元定义 **Agent 任务事件流**：任务与运行的显式标识、事件类型与序号、游标/重放、传输方式（SSE/WebSocket/Webhook/轮询）、取消与审批事件、幂等消费与背压、以及异步恢复的工程约束。学完本单元，你应能：

1. 为一个多步 Agent 设计任务 API 与事件类型，区分任务终态与中间进度，区分 token 流与任务事件流。
2. 设计事件 ID/序号、游标续传、至少一次投递与幂等消费，推导断线重放与存储/带宽成本。
3. 设计取消、超时、审批与异步恢复语义，保证取消能传播到工具/模型并为副作用留下对账依据。
4. 手算事件量、存储、轮询 QPS、SSE 连接与取消节省，比较不同传输/交互模式的成本与风险。

## 定义、符号与概念

**Task**：业务目标与终态；**Run**：一次执行尝试（可因重试/恢复产生多个 Run，共享或隔离事件流）；**Event**：状态机不可变事件；**Stream**：按任务/Run 订阅事件的通道。

常见事件（可按产品裁剪，但要版本化）：

| 事件类型 | 触发 | 关键字段 | 是否终态 |
| --- | --- | --- | --- |
| `task.created` | 受理任务 | task_id, tenant, goal, budget, deadline | 否 |
| `run.started` | 开始/恢复运行 | run_id, attempt, resumed_from | 否 |
| `step.started` / `model.delta` | 调用模型 | step_id, model_version, token 增量（可脱敏） | 否 |
| `tool.requested` / `tool.result` | 工具网关前后 | tool, args 摘要, idempotency_key, error_class, result 摘要 | 否 |
| `approval.required` / `approval.decided` | 风险动作 | action, risk, approver, expires_at, decision | 否 |
| `task.progress` | 里程碑 | percent/phase, completed_steps, spent_cost | 否 |
| `task.completed` / `task.failed` / `task.cancelled` / `task.escalated` | 终止/升级 | terminal_reason, assertions, artifacts, cost | 是 |

**事件信封（envelope）**至少包含 `event_id`、`task_id`、`run_id`、`seq`（单调递增或全局排序）、`type`、`created_at`、`schema_version`、`causation_id`/`step_id`、`payload` 与可选 `redaction` 标记。`seq` 支持断线续传与重复检测；`event_id` 支持消费者幂等；`causation_id` 把工具结果关联到模型步骤。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $N$ | 每日任务数 | 个/日 |
| $e$ | 每任务平均事件数 | 条/任务 |
| $s$ | 事件平均序列化大小 | 字节 |
| $R$ | 保留天数 | 天 |
| $f$ | 每秒新增事件率 | 条/s |
| $T_p$ | 轮询周期 | s |
| $C_{\text{conn}}$ | 同时在线 SSE/WS 连接数 | 个 |
| $\eta$ | 取消任务占比；$\rho_c$ 取消时已完成预算比例 | 比例 |
| $q$ | 重复投递/消费概率 | 概率 |

**假设**：事件量按业务事件近似估计（忽略重试尾部），序列化后大小作为容量初算，生产需用压测与真实分布修正；传输方式不影响语义但影响延迟、连接/代理限制与成本。

## 推导、机制与流程

### 事件流生命周期与断线续传

客户端通过 `POST /tasks` 创建任务得到 `task_id`，再以 `GET /tasks/{id}/events?after={seq}`（SSE 或分页）订阅。服务端从事件日志按 `seq > after` 读取；每个事件写入唯一 `(task_id, seq)` 并持久化后再投递，客户端按 `event_id`/`seq` 去重，断线后携带最后收到的 `seq`/`Last-Event-ID` 从后续事件恢复。这样投递是**至少一次**（at-least-once），应用层消费必须幂等：同一事件重复到达不会重复执行副作用；对于 UI 渲染按 `seq` 覆盖即可。

```text
# 伪代码：事件发布与幂等消费
publish(task_id, run_id, type, payload):
  seq = next_seq(task_id)                  # 同一任务内单调递增
  event = {event_id, task_id, run_id, seq, type, payload, schema_version, created_at}
  event_log.append(event)                 # 持久化成功后再投递
  hub.broadcast(task_id, event)           # 失败由客户端按 seq 重放

consume(event):
  if seen.contains(event.event_id): return  # 幂等消费，副作用只执行一次
  state = state_store.apply(event.task_id, event)
  seen.add(event.event_id)
  notify(state)                            # 进度/审批/终态通知
```


事件日志是恢复与回放基础：重放事件可重建任务状态视图、审计与评测样本。若事件流同时供实时订阅与事后查询，可把热事件放日志/队列、归档到对象存储；大 payload（文件、长文本）不放事件体，只放工件引用与摘要，避免事件膨胀和敏感数据扩散。

### 传输与交互模式

| 模式 | 延迟 | 连接/运维 | 适合场景 | 主要风险 |
| --- | --- | --- | --- | --- |
| 同步响应（含 token 流） | 低 | 简单 | 短任务/单轮调用 | 超时、断线不可续、长任务不可用 |
| SSE | 低–中 | 长连接、易穿代理 | 浏览器进度/事件推送、半双工 | 连接上限、代理超时、重连游标 |
| WebSocket | 低 | 双向、适配/鉴权复杂 | 实时语音/双向交互、协作 | 连接状态、背压、负载与扩容 |
| Webhook 回调 | 中 | 需对外可达、重试/签名 | 服务器到服务器异步通知 | 重放/重复、签名验证、可达性 |
| 轮询分页 | 中–高 | 最简单、无长连接 | 低并发/内部任务/兜底 | 请求浪费、延迟/数据量随频率增长 |

生产常组合：任务创建用同步受理 API，进度/结果用 SSE 推送，断线/后台用游标分页或 Webhook 兜底，长任务结果通过通知中心/邮件异步触达。不要把模型 token 增量与任务事件混为一体：token 流可高频、短 TTL、可丢弃；任务事件必须有序、持久、可审计。

### 取消、超时、审批与恢复语义

取消是**协作式状态机转移**：客户端发送 `POST /tasks/{id}/cancel`，服务端写入 `cancel.requested`，编排器在每个安全检查点停止发起新步骤；进行中的模型流式调用可 abort（尽快释放连接/停止计费）；工具调用要按语义处理——可幂等的查询尽量中止，已发出写操作不能撤回则进入“待确认/对账/补偿”，并把结果写回事件流；给取消设宽限期，超期强制标记 `cancelled` 但记录未决动作与对账任务，避免用户以为已全额退款/取消而实际副作用已发生。

审批通过 `approval.required` 事件与可操作通知呈现（show action/args/risk/impact/expiry）；审批结果是一个事件，恢复时编排器据此推进状态，避免把审批埋在模型上下文里。任务超时/预算耗尽同样产生显式终态或升级事件，不能静默卡住。

断线/重启恢复：编排器启动时读取未终态任务事件/检查点，定位未决动作（如 `tool.requested` 无 `tool.result`）并调用工具网关查询/对账后决定重试、补偿或升级；恢复时保留原 `task_id`，新建 `run_id` 并记录 `resumed_from`，发布 `run.started` 让订阅方与审计可见。

### 背压、限流与成本

高并发事件流要控制每个任务的发布速率与批量大小（如 token 增量合并/节流）、按租户限流、对慢消费者断开并让其按 `seq` 重放，避免慢连接拖垮内存；事件存储按 TTL/合规保留，敏感字段脱敏/加密，日志访问审计。轮询场景下请求率约为 $N_{\text{active}}/T_p$，需与 API 配额权衡；SSE 连接数受实例内存/文件描述符/网关限制，横向扩展与连接网关需配合；Webhook 重试需要退避、签名与幂等键。

## 手算示例

设平台日均 $N=20{,}000$ 个任务、平均 $e=60$ 条事件、每事件 $s=600$ B（含信封与摘要）。每日事件量 $N e=1.2\times10^6$ 条，日存储 $N e s=1.2\times10^6\times600=720$ MB；保留 $R=30$ 天约 $21.6$ GB（未计复制/索引与压缩，压缩后通常更小但需保留可回放元数据）。事件速率波动按峰值 5 倍日均可估，需按峰值压测。

若同时有 1,000 个活跃任务、客户端每 $T_p=2$ s 轮询一次，则轮询请求约 $1000/2=500$ QPS，且大部分为空响应；若改用 SSE，1,000 条连接即可把进度延迟降到亚秒级，但需确认网关长连接上限与心跳/重连。取消节省：若 10% 任务被取消（$\eta=0.1$），取消时平均已花费预算比例 $\rho_c=0.4$，每任务完整成本 $c=\$0.12$，则每日节省约 $N\eta\rho_c c=20{,}000\times0.1\times0.4\times0.12=\$96$，同时减少无效下游调用与队列占用；若取消不能及时传播到工具/模型，这部分节省会在数秒/分钟等待中流失。

## 对比与治理：同步、异步与恢复策略

- **短任务同步 + 流式 token**：实现最简，适合 P95 数秒内完成、失败可重试且无外部副作用的任务；超时与断线恢复需单独处理。
- **异步任务 API + 事件流**：任务受理立即返回 `task_id`，执行与等待解耦，适合审批、长工具、多步 Agent；需要事件日志、游标、取消、通知与恢复。
- **完全事件驱动/队列**：任务由消息队列/工作流引擎驱动，天然支持重试/持久化，但需处理事件顺序、重复、事务 outbox 与观测；事件模型可复用到评测与审计。
- **取消策略比较**：立即断开连接（快但副作用未知）、协作检查点取消（可验证终态与对账、延迟略高）、延迟取消/事后补偿（适合不可逆动作）。应将业务语义与用户体验（“已停止”vs“正在撤销”）写清。

## 误区、反例与失效边界

- **把内部思维链/工具参数原样流给终端用户**：可能泄露提示、敏感数据或造成误导；只推送脱敏进度与可解释状态，调试详情放受权限保护的观测视图。
- **取消只停前端**：后端仍在跑模型/工具，浪费费用甚至已执行副作用；必须有服务端取消状态与传播、宽限与对账。
- **事件无序号/无幂等**：断线重连重复渲染/重复触发业务动作；使用单调序号/事件 ID、消费者去重与重放校验。
- **事件体塞大文件/全量日志**：存储与带宽爆炸、隐私面扩大；放工件引用、摘要与受控下载。
- **无背压/慢消费者拖垮服务**：限制 per-task 事件速率、合并 token 增量、断开慢连接并基于游标重放。
- **审批/终态靠模型生成**：必须在服务端状态机与策略层，事件流只是事实记录与通知。

## 研究前沿与开放问题

2024–2026 的官方文档与框架把事件流/中断/恢复逐步产品化：OpenAI Streaming Responses（[Streaming responses guide](source:openai-streaming-docs)，官方文档，2025）与 Anthropic Streaming Messages（[Streaming messages](source:anthropic-streaming-docs)，官方文档，2025）定义了模型 token 与工具参数增量事件；但任务级事件流仍需应用自行设计。LangGraph 的中断/人工介入（[LangGraph Human-in-the-loop / Interrupts](source:langgraph-interrupts)，官方文档，2024）与持久化（[LangGraph Persistence](source:langgraph-persistence)，官方文档，2024）展示检查点/线程状态与恢复；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025）提供 runs/events/tracing 抽象，Anthropic Agent SDK（[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)，工程博客，2025）与长期运行 harness（[Effective harnesses for long-running agents](source:anthropic-long-harness)，工程博客，2025）强调长任务进度、交接与终态验证；OpenTelemetry GenAI 语义约定（[OpenTelemetry Semantic Conventions for Generative AI](source:otel-genai-repo)，开放标准，2026）尝试统一模型/工具 span。

开放问题（多篇预印本与框架文档仍在快速演化）：任务级事件 schema 与取消/恢复语义如何在 SDK/托管平台间互操作；流式长任务的断点续传与“只推送新增”的压缩；副作用取消/补偿与事件回放的 exactly-once 语义；多端同步与通知去重；事件日志中的隐私删除与审计保留冲突。多数厂商文档处于快速迭代期，需核对版本与部署限制。

## 自测与面试追问

1. 为什么模型 token 流不能直接当作任务事件流？两者在 TTL、顺序、持久化、审计与权限上应如何区分？
2. 断线重连时如何从 `seq`/游标恢复且不重复触发业务动作？事件投递与消费分别如何实现幂等？
3. 用户点击取消后，模型、工具、审批与通知分别需要哪些状态转移？写操作已发出但响应未知时如何处理？
4. 手算 20,000 任务/日、60 事件/任务、600 B/事件、保留 30 天的存储量；1,000 活跃任务用 SSE 与 2 秒轮询的连接/QPS 差异。
5. 对比 SSE、WebSocket、Webhook 与轮询在长任务、浏览器、服务器回调与弱网场景下的取舍与失效边界。

## 参考来源与延伸

- 模型流式协议：[Streaming responses guide](source:openai-streaming-docs)、[Streaming messages](source:anthropic-streaming-docs)、[消息、工具与多模态请求协议](unit:app.product.api.protocol)。
- 任务状态与恢复：[LangGraph Human-in-the-loop / Interrupts](source:langgraph-interrupts)、[LangGraph Persistence](source:langgraph-persistence)、[OpenAI Agents SDK](source:openai-agents-sdk)、[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)。
- 长任务与观测：[Effective harnesses for long-running agents](source:anthropic-long-harness)、[OpenTelemetry Semantic Conventions for Generative AI](source:otel-genai-repo)、[Langfuse Documentation](source:langfuse-docs)。

延伸阅读：[Agent 应用运行时架构](unit:app.product.architecture.agent-runtime)、[限流、重试与错误处理](unit:app.product.api.resilience)、[检查点与事件日志](unit:agt.harness.recovery.checkpoint)、[Agent 持久化、幂等与故障恢复](topic:agt.harness.recovery)。
