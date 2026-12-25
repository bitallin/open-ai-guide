---
uid: agt.multi.protocols
kind: topic
title: 多 Agent 通信与协议
description: 从消息信封与相关标识出发，建立 A2A/MCP 分工、总线黑板、可靠投递与协议生态的整体视角，能按交互层次为多 Agent 系统设计消息、选择协议栈并诊断跨进程通信故障。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多 Agent 系统的第一道工程问题不是“让几个模型互相聊天”，而是“消息如何被可靠地识别、关联、路由、去重与审计”。主 Agent 把任务拆给多个子 Agent 时，子任务会并行执行、追问、重试、失败与取消；外部组织提供 Agent 时，双方还要在看不到彼此内部提示与工具的前提下完成发现、委派、认证与产物验收。若没有显式的消息模型与协议约定，系统会在最不起眼的地方失效：两条“已完成”不知道对应哪个子任务；超时重发让同一操作执行两次；共享看板后写者覆盖先写者；前端事件流断线后重复渲染；换一个协议版本字段就对不上。

本主题把“通信”放回系统约束：消息信封解决可追踪与可重放，A2A/MCP 分工解决委派与工具接入，总线与黑板解决解耦与并发，投递语义与能力协商解决可靠互操作，协议生态则把三层交互放回分层视角。学完本主题，你应能：

1. 为一个多 Agent 任务设计包含消息 ID、会话/任务 ID、收发者、时间戳、角色、内容部件与 correlation/causation 的信封，并说明 schema 版本与扩展字段的兼容规则。
2. 区分 MCP 的工具/资源/提示接入与 A2A 的 Agent Card、任务生命周期、消息与产物机制，设计“A2A 委派 + MCP 取工具”的组合架构。
3. 比较发布订阅广播、点对点队列与共享黑板的语义，设计分区键、背压、死信与黑板版本控制，并识别通信冗余。
4. 为跨进程/跨组织通信定义幂等去重、超时查询、推送与轮询、能力与凭证协商、结构化校验与错误返回。
5. 按用户交互层、Agent 协作层、工具/数据层划分协议栈，用加权评分与版本核对选型，指出身份、授权与跨组织信任缺口。

## 知识树：五个单元的分工

五个单元按“消息格式 → 协议分工 → 总线与共享状态 → 可靠互操作 → 生态选型”排列：前两个单元建立“消息长什么样、Agent 与工具如何分工”，第三、四单元讨论“消息如何经过总线/黑板、如何可靠送达与协商”，第五单元回到全局比较生态并做选型。边界处明确不重复：消息字段归单元 1，A2A/MCP 规范细节归单元 2 与 Harness 主题，总线与黑板归单元 3，投递与协商归单元 4，分层与生态归单元 5。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [消息模型与结构化格式](unit:agt.multi.protocols.message-model) | 消息信封、A2A Part、相关标识、schema 版本与事件流如何配合？ | 不展开 A2A 任务生命周期与投递重试 |
| 2 | [A2A 与 MCP：Agent 互操作的分工](unit:agt.multi.protocols.a2a-mcp) | MCP 工具接入与 A2A Agent 委派如何分工与组合？ | 不重复 MCP 传输/授权与 A2A 规范字段 |
| 3 | [消息总线与共享黑板](unit:agt.multi.protocols.bus-blackboard) | 广播、队列、分区、背压、黑板冲突与剪枝如何设计？ | 不展开幂等重试与能力协商 |
| 4 | [投递语义、能力协商与互操作](unit:agt.multi.protocols.interoperability) | 至少一次投递、幂等去重、超时查询、推送/轮询与认证协商如何做？ | 不重复协议生态与 OAuth 细节 |
| 5 | [协议生态：AG-UI、ACP 与 ANP](unit:agt.multi.protocols.ecosystem) | AG-UI、ACP、ANP 与 MCP/A2A 如何分层？如何选型与核对版本？ | 只做分层与选型，不重复规范字段 |

<figure class="theory-figure">
<svg viewBox="0 0 720 240" role="img" aria-labelledby="multi-protocols-map-title multi-protocols-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="multi-protocols-map-title">多 Agent 通信与协议三层结构</title>
<desc id="multi-protocols-map-desc">上层是用户交互层的 AG-UI 事件流；中层是 Agent 协作层的 A2A、ACP 与 ANP；下层是工具与数据层的 MCP。左侧纵向标注消息信封、相关标识、投递语义、能力协商、总线与黑板、版本与治理贯穿各层。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="150" y="18" width="430" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="164" y="40" font-weight="700">用户交互层 · AG-UI</text><text x="164" y="58" font-size="9" fill="#586779">事件流 · 消息增量 · 工具调用进度 · 状态同步</text>
<rect x="150" y="86" width="205" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="164" y="108" font-weight="700">Agent 协作层 · A2A</text><text x="164" y="126" font-size="9" fill="#586779">Agent Card · 任务生命周期 · 产物</text>
<rect x="375" y="86" width="205" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="389" y="108" font-weight="700">并行路线 · ACP / ANP</text><text x="389" y="126" font-size="9" fill="#586779">开放通信 · 去中心化身份与发现</text>
<rect x="150" y="154" width="430" height="52" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/><text x="164" y="176" font-weight="700">工具与数据层 · MCP</text><text x="164" y="194" font-size="9" fill="#586779">tools · resources · prompts · 授权与调用</text>
<rect x="10" y="18" width="122" height="188" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="20" y="42" font-weight="700">贯穿各层</text><text x="20" y="68" font-size="9" fill="#586779">消息信封</text><text x="20" y="86" font-size="9" fill="#586779">相关/因果标识</text><text x="20" y="104" font-size="9" fill="#586779">投递与幂等</text><text x="20" y="122" font-size="9" fill="#586779">能力协商</text><text x="20" y="140" font-size="9" fill="#586779">总线与黑板</text><text x="20" y="158" font-size="9" fill="#586779">版本与治理</text>
</g>
</svg>
<figcaption>图 1：多 Agent 通信协议按用户交互层、Agent 协作层与工具/数据层分工，消息信封、相关标识、投递语义与版本治理贯穿各层。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [多 Agent 演进主线](story:agt.multi) 中，本主题位于“理论基础 → 技术突破 → 当前主流 → 前沿探索”的协议线索上。早期多 Agent 系统借用合同网与黑板模型：任务分配靠招标—投标—中标，协作靠共享部分解；这说明了协调需要显式能力、承诺与共享状态，但没有回答 LLM Agent 间的线协议。2024–2026 年的技术突破把协议标准化：MCP（[MCP 规范](source:mcp-spec)，官方规范，2025-11-25）统一工具与数据接入，A2A（[A2A 规范](source:a2a-spec)，官方规范，2026，v1.0.0 2026-03-12）用 Agent Card、任务生命周期与产物支持 Agent 委托；随后 AG-UI、ACP、ANP 纳入用户交互、跨应用通信与开放网络身份，其中 AG-UI 由官方文档定义，两篇 2025 综述（[Agent 互操作协议综述](source:agent-interop-survey-2025)、[AI Agent 协议综述](source:agent-protocols-survey-2025)，均为预印本综述）比较 MCP、ACP、A2A 与 ANP 并给出分类、治理与安全比较。当前主流不是“协议越多越好”，而是受控编排：用结构化工件与验收标准交接、用预算与超时控制成本、用追踪记录每一步；协议让交接可发现、可审计、可重放。前沿则转向通信冗余与剪枝（[AgentPrune](source:agentprune-2024)，预印本，2024）、跨组织身份与授权，以及协议版本快速演进下的互操作治理。

## 先修、关联与岗位路线

硬先修是 [工具协议与互操作](topic:agt.harness.protocols)（MCP 与 A2A 规范细节）与 [Agent Loop 与状态机](topic:agt.harness.loop)（控制流、状态与终止条件）。关联分工：工具注册、网关与权限归 [工具注册中心与权限网关](topic:agt.infra.tools)；模型能力与推理边界归 [LLM Agent 架构范式](topic:agt.found.llm)；协作拓扑与冲突解决归 [协作拓扑与角色分工](topic:agt.multi.topology) 与 [规划、协商与冲突解决](topic:agt.multi.coordination)；通信成本与错误传播归 [通信开销与错误传播](topic:agt.multi.failure)；评估与成本对齐归 [多 Agent 评估](topic:agt.multi.eval)；子代理委派与上下文隔离归 [子代理与任务委派](topic:agt.harness.subagent)。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）进阶阶段“多 Agent 协作应用”的基础，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）进阶阶段“多 Agent 编排与故障”的协议底座，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）进阶阶段“多 Agent 平台化”的接入与治理依据。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读：可追踪的消息信封与 correlation/causation → MCP 与 A2A 分工及“A2A 委派 + MCP 取工具” → 总线与黑板（分区、背压、版本冲突、剪枝）→ 投递语义、超时查询、推送/轮询与能力协商 → 三层协议栈选型与版本核对。**路线 B（线上诊断）**：消息串线或无法重放 → 查信封与相关标识（单元 1）；外部 Agent 或工具接不上 → 查 Agent Card、任务状态机与 MCP/A2A 边界（单元 2）；积压、乱序或共享状态被覆盖 → 查分区键、背压与黑板版本（单元 3）；重复执行、超时误判、认证失败 → 查幂等、状态查询与协商（单元 4）；选型或版本不兼容 → 查分层、SDK 与版本矩阵（单元 5）。**路线 C（方案评审）**：写明消息 ID、任务关联、幂等键、超时策略、错误码、协议版本与信任边界；对跨层组合做兼容性测试，并把成本归因到会话与 Agent。

可观察成果：① 能为一个多 Agent 任务画出消息流、相关树与失败路径；② 能在 MCP、A2A、AG-UI、ACP、ANP 之间按层次给出有条件的选型，而不是“一个协议包办”；③ 能设计跨进程/跨组织的幂等、重试、状态查询与协商方案；④ 能用队列、分区、版本号与剪枝解释并定位通信瓶颈与冲突。

## 研究前沿与开放问题

当前前沿集中在四组问题。**协议分层与生态扩张**：2025 年综述比较 MCP、A2A、ACP、ANP（按通信模式、发现机制与治理模型分类），AG-UI 由官方文档定义并补齐 Agent–用户事件流，ACP/ANP 探索跨应用与开放网络路线；但协议并存、版本快速演进，身份、授权、跨组织信任与网关/观测配套仍是缺口。**通信冗余与安全**：AgentPrune（预印本，2024）把通信冗余形式化并剪枝冗余/恶意消息以降低 token 成本；多 Agent 消息还可能成为提示注入传播通道（[Prompt Infection](source:prompt-infection-2024)，预印本，2024），剪枝、去重与校验的跨框架有效性和误删风险仍缺系统比较。**可靠投递与状态一致性**：至少一次投递、幂等去重、超时查询、推送与轮询结合、共享黑板版本控制在单组织内已有工程模式，但跨组织审计、委托授权、责任归属与错误码互认尚无统一标准。**选型与治理**：协议版本、SDK 与网关/观测配套变化快，可解释评分、版本矩阵与兼容性测试仍需更多实证。开放问题：跨 A2A/MCP/AG-UI 的关联标识如何统一；事件流断点续传与状态快照如何标准化；共享黑板一致性与外部副作用如何协调；跨组织身份与委托授权如何落地；如何在不牺牲协作能力的前提下约束消息冗余、恶意消息与共谋。

## 单元阅读顺序与检查方式

1. [消息模型与结构化格式](unit:agt.multi.protocols.message-model)：写含消息 ID、会话/任务 ID、发送者、接收者、时间戳与 correlation/causation 的信封；手算 $b=3,d=3$ 相关树、结构化与自由文本的期望 token 成本、流式事件批量开销；说明 schema 版本如何优雅降级。
2. [A2A 与 MCP：Agent 互操作的分工](unit:agt.multi.protocols.a2a-mcp)：画出 Agent Card 发现、任务生命周期与产物流程；手算两阶段发现成本、补充输入时延与 A2A + MCP 组合组件数（672 条直接适配 vs 112 个组件）；说明“A2A 委派 + MCP 取工具”的信任边界。
3. [消息总线与共享黑板](unit:agt.multi.protocols.bus-blackboard)：比较发布订阅与队列；手算 M/M/1 逗留时间、缓冲填满、分区乱序与黑板冲突；设计背压、死信与消息剪枝方案。
4. [投递语义、能力协商与互操作](unit:agt.multi.protocols.interoperability)：手算超时重发与查询、去重窗口、Webhook 重试、握手摊销与严格校验；设计幂等发送、状态查询与认证协商流程。
5. [协议生态：AG-UI、ACP 与 ANP](unit:agt.multi.protocols.ecosystem)：画出三层协议栈；用加权评分与分层兼容概率比较协议栈；列出规范版本、SDK、网关/观测与治理核对项。

检查方式：给定一个多 Agent 场景，能否在十分钟内写出消息信封与相关标识、指出协议分层与选型理由、算出发现/排队/超时/重试中至少两项成本，并给出三条可验证的失效条件？完成标准是能独立复算五个单元的手算示例，并把“协议名称”还原为“消息、任务、状态、信任与版本”的具体约定。
