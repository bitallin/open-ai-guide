---
uid: agt.harness.protocols.a2a
kind: unit
title: A2A：智能体间互操作
description: 解释 Agent2Agent 协议如何用 Agent Card 发现能力、用有状态任务生命周期委派工作，并推导轮询与推送的延迟开销、委派可靠性与幂等重试，划清 A2A 与 MCP 的职责边界。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

当一个 Agent 需要完成超出自身工具集的任务时，常见做法是把子任务交给另一个更擅长的 Agent：旅行规划 Agent 把订票交给航空公司的 Agent，采购助手把合同审查交给法务 Agent，研究助手把数据抓取交给外部数据 Agent。若每对 Agent 都写一套点对点接口，调用方要自己猜对方的能力、参数、认证方式和结果格式；被调用方也要为每个调用方维护不同的适配。更麻烦的是长任务：被委派的任务可能运行数分钟到数小时，中途需要补充信息、可能失败或被取消，调用方不能一直阻塞等待一个 HTTP 响应。

Agent2Agent（A2A）协议面向的正是“独立、常常不透明的智能体之间如何发现、委派与协作”。它把每个 Agent 抽象成一个服务端点：通过 Agent Card 声明身份、能力、技能、接口与认证要求；通过任务（Task）表达有状态的工作单元；通过消息（Message）与产物（Artifact）交换上下文与结果；通过流式事件或推送通知处理长时异步。A2A 与 MCP 是互补关系：MCP 关注 Agent 如何连接工具、数据与资源，A2A 关注 Agent 之间如何作为对等方通信与委派。规范由 A2A Project Contributors 维护，是公开的协议标准，而不是某一模型的私有接口。

本单元回答：Agent Card 里有什么、谁来发现它？任务有哪些状态、如何保证多轮上下文不串线？同步阻塞、SSE 流式、轮询与 Webhook 推送各适合什么场景，开销差多少？委派给多个 Agent 时可靠性和时延如何计算？以及为什么“A2A 不是 MCP 的替代品”？学完本单元，你应能：

1. 描述 Agent Card 的核心字段与发现方式，说明能力、技能、接口、认证与扩展声明的作用。
2. 画出任务状态生命周期，解释 `taskId` 与 `contextId` 的语义、多轮交互与终态行为。
3. 推导轮询检测延迟与请求开销，手算流式/推送的节省，并计算并行委派与法定人数的可靠性。
4. 比较轮询、SSE 与推送的权衡，说明幂等与重试在任务提交中的必要性。
5. 区分 A2A 与 MCP 的边界，识别规范版本、能力声明与认证要求相关的常见误区。

## 先修与直觉

先修是 [MCP 架构与能力原语](unit:agt.harness.protocols.mcp)（协议、发现与能力协商的一般模式）、[状态机与显式状态](unit:agt.harness.loop.state-machine)（状态、转移与终止条件）以及 [子代理与任务委派](topic:agt.harness.subagent)（为什么拆分、上下文隔离与失败传播）。本单元只讲 Agent 之间的线协议，不重复多 Agent 拓扑协商与群体行为（属于 [Multi-Agent 协议](topic:agt.multi.protocols)），也不展开单个任务内部的子代理编排策略。

直觉上，A2A 像给外部承包商发工单：先看对方的名片（Agent Card），确认它做什么、怎么联系、要什么认证；然后发一张工单（Task），工单有编号（`taskId`）和项目号（`contextId`），状态从已提交、处理中，可能到“需要你补充信息”，最后完成、失败或取消；过程中可以打电话追问（流式），也可以让它主动回电（推送），还可以自己隔一会儿查进度（轮询）；最终交付的是产物（Artifact），而不是对方内部的思考过程或工具。

这个直觉有三条边界。第一，A2A 假设对方是**不透明**的：调用方看不到对方的内部记忆、工具与提示，只能通过消息与产物协作；想要共享工具或数据，应走 MCP 或显式文件交换，而不是假定共享上下文。第二，Agent Card 是“声明”而不是“保证”：对方声称支持的技能、流式或推送能力，需要在调用时做能力校验与错误处理。第三，协议不替你解决业务幂等与预算：重复提交、取消竞争、超时重试都要由调用方设计幂等键与超时策略。

## 定义、符号与协议假设

**定义（Agent Card）**：Agent Card 是 Agent 的自描述清单，通常通过 well-known URI 暴露（最新规范示例使用 `/.well-known/agent-card.json`；不同规范版本路径命名可能不同，应以所用版本为准）。核心字段包括：`name` 与 `description`（人类可读身份与用途）、`supportedInterfaces`（有序的接口列表，第一项为首选）、`provider`（可选的服务提供方）、`version`（Agent 版本）、`capabilities`（是否支持流式、推送通知、扩展 Agent Card 等）、`securitySchemes` 与 `securityRequirements`（认证方案与要求）、`defaultInputModes` 与 `defaultOutputModes`（支持的媒体类型）、`skills`（技能数组，含标识、名称、描述、标签、示例、输入输出模式等）。规范还定义了可选的 Agent Card 签名，以及需要认证才能获取的扩展 Agent Card（用于只对授权用户开放的技能）。

**定义（Task 与状态）**：Task 是 A2A 中跟踪异步工作的核心对象，包含任务标识、上下文标识、状态、历史消息与产物等。规范定义的任务状态包括：`TASK_STATE_SUBMITTED`（已提交并确认）、`TASK_STATE_WORKING`（处理中）、`TASK_STATE_COMPLETED`（成功完成，终态）、`TASK_STATE_FAILED`（失败，终态）、`TASK_STATE_CANCELED`（取消，终态）、`TASK_STATE_REJECTED`（拒绝执行，终态）、`TASK_STATE_INPUT_REQUIRED`（需要补充输入，中断态）、`TASK_STATE_AUTH_REQUIRED`（需要认证，中断态）以及未指定状态。终态任务不能再接受新消息，否则应返回不支持操作的错误。

**定义（消息、部件与产物）**：Message 表示一次交互消息，包含角色与若干 Part；Part 可以是文本、文件或结构化数据。Artifact 是任务产出的结果对象，可随任务状态更新逐步追加。`contextId` 用于关联同一对话或项目下的多个任务，`taskId` 标识单个任务；若消息同时携带不匹配的 `contextId` 与 `taskId`，服务端必须拒绝。

**定义（操作与更新机制）**：规范列出的核心操作包括发送消息（Send Message）、发送流式消息（Send Streaming Message）、获取任务（Get Task）、列出任务（List Tasks）、取消任务（Cancel Task）、订阅任务（Subscribe to Task）、推送通知配置的创建/查询/列出/删除，以及获取扩展 Agent Card。更新交付有三种互补机制：轮询（调用 Get Task）、流式（SSE 事件，如状态更新事件与产物更新事件）、推送通知（Webhook，服务端在任务变化时回调客户端配置的地址）。规范还定义了幂等性：Get 与 List 天然幂等；Send Message 可以借助 `messageId` 实现幂等；Cancel Task 是幂等的。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $T$ | 任务执行时间 | s |
| $\Delta$ | 轮询间隔 | s |
| $s$ | 单次查询或通知的载荷大小 | KB |
| $E_{\text{detect}}$ | 任务完成后被调用方感知的平均延迟 | s |
| $p$ | 单个子 Agent 的任务成功概率 | 无量纲 |
| $p_o$ | 编排者自身成功概率 | 无量纲 |
| $n$ | 并行子任务数 | 个 |
| $k$ | 法定人数（至少成功数） | 个 |
| $r$ | 超时重试比例 | 无量纲 |

**假设与口径**：本单元以 A2A v1.0.0 规范（2026-03-12 发布）为参照；规范仍在演进，字段与操作名称应以所用版本文档为准。任务状态转换、`taskId`/`contextId` 语义、三种更新机制与幂等性来自规范文本；手算中的延迟、载荷与成功率均为说明性假设。讨论可靠性时假设子 Agent 失败相互独立；现实中同一云厂商、同一模型或同一依赖故障会造成相关失败，结论需按相关性修正。

## 推导、原理与任务机制

### 任务生命周期与多轮交互

一次典型委派从客户端读取 Agent Card 开始：校验版本、接口、认证要求与所需技能是否匹配，再调用 Send Message 发送初始消息。服务端可以选择返回一个 Task（异步处理）或直接返回一条 Message（简单交互）。若返回 Task，任务通常从 `SUBMITTED` 进入 `WORKING`；处理中可能需要用户补充输入而进入 `INPUT_REQUIRED`，或需要认证进入 `AUTH_REQUIRED`；客户端用相同的 `taskId` 与 `contextId` 发送后续消息继续任务。任务完成时进入 `COMPLETED` 并携带产物；失败或取消分别进入 `FAILED` 与 `CANCELED`；服务端也可以拒绝任务进入 `REJECTED`。终态是吸收态：不再接受新消息，查询仍可返回最新状态与产物。

同步与异步的取舍由 `return_immediately` 等配置控制。阻塞模式下，服务端必须等到任务进入终态或中断态（需要输入或认证）再返回；非阻塞模式下，服务端创建任务后立即返回进行中的状态，由客户端轮询、订阅或接收推送。流式操作则通过 SSE 持续返回 `TaskStatusUpdateEvent` 与 `TaskArtifactUpdateEvent`，允许部分结果先到；客户端需要在断线后重新订阅（Subscribe to Task），并处理事件乱序或重复。

多轮上下文依赖 `contextId`。同一 `contextId` 下的多个任务可以继承上下文；带 `taskId` 的后续消息必须与任务的 `contextId` 一致，否则服务端必须拒绝。这个设计避免了“把补充信息发错任务”的串线，但也要求客户端保存映射：本地会话 → `contextId` → 当前 `taskId`。任务列表操作支持按上下文或状态过滤与分页，适合恢复与审计，但不应被当作低延迟的进度通道。

### 轮询、流式与推送的延迟与开销推导

设任务执行时间为 $T$，轮询间隔为 $\Delta$。若任务完成时刻在轮询周期内近似均匀分布，则平均检测延迟为

$$
E_{\text{detect}}^{\text{poll}} = \frac{\Delta}{2}.
$$

轮询请求数约为 $\lceil T/\Delta \rceil$ 次进度查询，再加一次获取最终结果的查询；若每次响应大小为 $s$，总传输量为

$$
B_{\text{poll}} \approx \left(\left\lceil \frac{T}{\Delta} \right\rceil + 1\right) s .
$$

流式与推送的检测延迟主要取决于事件投递与网络，记为 $E_{\text{detect}}^{\text{push}}$；推送只需在状态变化时发送事件，若共有 $m$ 个事件，则传输量 $B_{\text{push}} = m s$。端到端完成时间为 $T_{\text{total}} = T + E_{\text{detect}}$。因此轮询与推送的差异为

$$
\Delta T_{\text{total}} = \frac{\Delta}{2} - E_{\text{detect}}^{\text{push}},
\qquad
\Delta B = \left(\left\lceil \frac{T}{\Delta} \right\rceil + 1 - m\right) s .
$$

这个推导说明：轮询的延迟下界随 $\Delta$ 线性增长，而请求量随 $\Delta$ 反比下降，存在明显权衡；推送/流式把延迟压到网络量级，但要求客户端暴露可回调地址（推送）或维持长连接（SSE），并处理重复投递与断线重连。若任务很短（$T$ 接近 $\Delta$），轮询可能只查一两次，简单且足够；若任务很长且事件稀少，推送更省资源；若客户端在 NAT 或防火墙后无法接收回调，SSE 或轮询更现实。

### 委派可靠性与法定人数推导

设编排者成功概率为 $p_o$，$n$ 个子 Agent 独立地以概率 $p$ 成功。若所有子任务都是必需的（AND 语义），整体成功概率为

$$
P_{\text{all}} = p_o \cdot p^{n}.
$$

若采用 $k$-of-$n$ 法定人数（至少 $k$ 个成功即可），子任务层面的成功概率为

$$
P_{k\text{-of-}n} = \sum_{j=k}^{n} \binom{n}{j} p^{j}(1-p)^{n-j}.
$$

对 $n=3,k=2$ 展开：

$$
P_{2\text{-of-}3} = \binom{3}{2}p^{2}(1-p) + \binom{3}{3}p^{3} = 3p^{2}(1-p)+p^{3} = 3p^{2}-2p^{3}.
$$

与全成功相比，$P_{2\text{-of-}3} - p^{3} = 3p^{2}(1-p) \ge 0$，且对 $p$ 求导得 $6p(1-p)\ge 0$（$p\in[0,1]$），所以法定人数把“单个子任务失败即整体失败”的脆弱性换成了“允许一个失败”。代价是可能需要为冗余子任务付费，并且需要冲突消解：两个成功结果不一致时谁为准？此外，并行并不改变 AND 语义下的成功概率（仍为 $p^n$），但能把墙钟时间从串行的 $\sum_i T_i$ 降到 $\max_i T_i$ 加协调开销。若子任务成功高度相关（同一供应商宕机），独立乘积会高估可靠性，法定人数也救不了“全挂”的相关故障。

### 幂等与重试

规范允许 Send Message 借助 `messageId` 实现幂等，但并非强制所有服务端都做去重；Cancel 是幂等的，重复取消可能有相同效果（任务已取消并清理时可能返回任务不存在）。若客户端在超时后重试而没有稳定 `messageId`，服务端可能创建两个任务，造成重复执行与重复计费。工程上应让调用方为每次逻辑提交生成确定性的 `messageId`（例如由 `contextId`、任务意图与序号哈希得到），在客户端持久化“已发送—待确认”状态，并在收到任务标识后把后续重试绑定到同一 `taskId`。服务端则应保存近期 `messageId` 到任务映射，对重复提交返回同一任务而不是新建。

### 伪代码：带幂等与超时的委派客户端

```text
输入: 目标 agent_url, 任务消息 msg, context_id, 超时 T_max, 重试上限 R
输出: 任务终态与 artifacts, 或结构化失败
复杂度: 发现 O(1) 次 HTTP; 轮询 O(T/Δ) 次; 推送/SSE O(事件数)
1  card <- GET well_known(agent_url)            # Agent Card, 校验 version/capabilities
2  if not card.skills covers msg.skill: return unsupported
3  auth <- obtain_credentials(card.securitySchemes, card.securityRequirements)
4  msg_id <- deterministic_id(context_id, msg, seq)   # 幂等键
5  task <- send_message(agent_url, msg, context_id, messageId=msg_id, auth)
6  if task is Message: return direct_response(task)   # 简单交互直接返回
7  deadline <- now() + T_max
8  if card.capabilities.streaming:
9      stream <- send_streaming_message(...) 或 subscribe(task.taskId)
10     逐事件更新 status/artifacts; 断线则重新 subscribe
11 else if push_config_available:
12     注册 webhook; 等待回调; 对重复回调按 event_id 去重
13 else:
14     while now() < deadline and task.state not terminal:
15         sleep(Δ); task <- get_task(task.taskId)
16 if task.state == INPUT_REQUIRED or AUTH_REQUIRED:
17     return interrupted(task)               # 交给上层补充输入/认证
18 if now() >= deadline:
19     cancel_task(task.taskId)               # Cancel 幂等
20     return timeout(task)
21 return task.artifacts, task.state
```

复杂度上，发现是常数次 HTTP；轮询与 $T/\Delta$ 成正比；流式与推送的开销随事件数增长；状态查询、取消与推送配置都是常数级 RPC。空间上客户端只需保存 `contextId`、`taskId`、`messageId` 与产物索引，不需要保存对方内部状态。

## 手算示例：轮询开销、委派可靠性与重复任务

以下数字用于演示计算方法，均为说明性假设，不是规范或厂商实测。

### 示例一：120 秒任务的轮询、推送与流式

设任务执行时间 $T=120$ s，轮询间隔 $\Delta=5$ s，每次响应 $s=2$ KB。轮询次数为 $120/5=24$ 次进度查询，再加一次最终查询共 25 次，传输量

$$
B_{\text{poll}} = 25\times2 = 50\ \text{KB}.
$$

平均检测延迟 $E_{\text{detect}}=\Delta/2=2.5$ s，端到端约 $120+2.5=122.5$ s。若改用推送，假设产生 3 个事件、每次 2 KB，则 $B_{\text{push}}=6$ KB，检测延迟约 0.2 s，端到端约 120.2 s。节省 $50-6=44$ KB 与 $2.5-0.2=2.3$ s；按每天 1,000 个任务计，节省约 $44\times1{,}000=44{,}000$ KB $\approx42.97$ MiB/天。流式在传输量上与推送接近（一条连接、3 个事件约 6 KB），检测延迟也接近网络往返，但要求客户端维持连接并处理重连；若任务只有 10 s 且事件很少，按上式保守计数轮询 3 次约 6 KB（若第 10 s 的查询直接拿到最终结果，则 2 次 4 KB），反而更简单。

### 示例二：三个子 Agent 的可靠性与墙钟时间

设编排者 $p_o=0.99$，三个子 Agent 各自 $p=0.95$，每个耗时 30 s，并行协调开销 3 s。若三个子任务都是必需的，整体成功概率

$$
P_{\text{all}} = 0.99\times0.95^{3} = 0.99\times0.857375 \approx 0.8488.
$$

若采用 2-of-3 法定人数，先算子任务层面：

$$
P_{2\text{-of-}3} = 3\times0.95^{2}\times0.05 + 0.95^{3}
= 3\times0.9025\times0.05 + 0.857375
= 0.135375 + 0.857375 = 0.99275,
$$

整体为 $0.99\times0.99275\approx0.9828$。墙钟时间上，串行需 $3\times30=90$ s，并行约 $30+3=33$ s，加速约 $90/33\approx2.73$ 倍。注意这些数字假设子任务失败独立；若三个子 Agent 依赖同一数据源，一次故障可能让三者同时失败，此时 $P_{\text{all}}$ 与法定人数都会被高估。

### 示例三：超时重试导致的重复任务

设某调用方每天提交 1,000 个任务，网络或网关超时比例为 $r=2\%$，超时后不携带 `messageId` 直接重试，且服务端不去重。期望重复任务数为

$$
1000\times0.02 = 20\ \text{个/天}.
$$

若每个重复任务平均消耗 30 s 的子 Agent 时间与相应 token，浪费约 $20\times30=600$ s/天；若涉及写操作，还可能产生重复扣款或重复发信。使用确定性 `messageId` 并要求服务端在近期窗口内去重后，重复任务可降到 0（前提是服务端真正实现去重并在重试窗口内保留映射）。这个算例说明：协议层的“可幂等”只是能力，端到端的幂等要靠调用方生成稳定键、服务端持久化映射、以及对超时语义的统一约定。

## 对比、变体与权衡

表 1 划清 A2A 与 MCP 的分工。两者可以同时出现在一个系统里：Agent 用 MCP 接工具，用 A2A 与其他 Agent 协作。

| 维度 | MCP | A2A |
| --- | --- | --- |
| 连接对象 | 模型/Agent 与工具、资源、提示 | 独立 Agent 与独立 Agent |
| 对等关系 | 宿主—能力提供方（client—server） | 调用方—被调用方（对等协作） |
| 发现方式 | 客户端配置 server，协议内列工具/资源/提示 | Agent Card 声明身份、技能、接口与认证 |
| 状态对象 | 会话、工具调用、资源读取 | Task 生命周期、Message、Artifact |
| 更新方式 | 请求响应、SSE 流、通知 | 轮询、SSE 流式、Webhook 推送 |
| 透明度 | server 暴露具体能力与 schema | 对方不透明，只交换消息与产物 |
| 典型安全 | OAuth 2.1 资源服务器、用户同意 | Agent Card 声明安全方案，企业级认证 |

表 2 比较三种任务更新机制。选择时同时看延迟、网络可达性、实现复杂度与事件数量。

| 机制 | 延迟 | 请求/带宽 | 网络要求 | 可靠性处理 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 轮询 | 平均 $\Delta/2$ | 随 $T/\Delta$ 线性增长 | 客户端可主动出站即可 | 简单，重复查询无害 | 短任务、事件少、无法长连接 |
| SSE 流式 | 网络往返量级 | 一条连接，事件驱动 | 需保持长连接 | 断线重连、重新订阅 | 需要部分结果与实时进度 |
| Webhook 推送 | 网络往返量级 | 事件驱动，最少 | 服务端需能回调客户端 | 重复投递去重、签名校验 | 长任务、客户端不便长连接 |

表 3 列出常见任务状态及其含义，便于设计超时与重试策略。

| 状态 | 含义 | 是否终态 | 调用方动作 |
| --- | --- | --- | --- |
| SUBMITTED | 已提交并确认 | 否 | 等待或订阅 |
| WORKING | 处理中 | 否 | 查询/订阅/等待推送 |
| INPUT_REQUIRED | 需要补充输入 | 否（中断态） | 带同一任务与上下文发新消息 |
| AUTH_REQUIRED | 需要认证 | 否（中断态） | 完成认证后继续 |
| COMPLETED | 成功完成 | 是 | 读取产物 |
| FAILED | 失败 | 是 | 记录错误，按策略重试或上报 |
| CANCELED | 已取消 | 是 | 清理本地状态 |
| REJECTED | 拒绝执行 | 是 | 检查能力或策略不匹配 |

权衡集中在四组。**不透明 vs 共享上下文**：A2A 只交换消息与产物，降低耦合与泄露面，但调用方无法直接读对方内部状态，需要把必要上下文显式放进消息。**同步 vs 异步**：阻塞调用简单，但长任务会占用连接并难以取消；非阻塞任务需要轮询/订阅/推送三选一或组合。**公开 vs 扩展 Agent Card**：公开卡便于发现，但可能暴露能力清单；扩展卡可只对授权用户开放技能，代价是认证与发现流程更复杂。**绑定多样性**：最新规范除 JSON-RPC 外还定义 gRPC 与 HTTP+JSON/REST 绑定，提升互操作空间，但也带来跨绑定行为一致性与版本协商成本。

## 误区、反例与失效条件

1. **误区：A2A 是 MCP 的替代品，二选一即可。** 两者解决不同问题：MCP 连接工具与资源，A2A 连接独立 Agent；一个 Agent 可以同时用 MCP 调工具、用 A2A 把子任务委派给另一个 Agent。反例：用 A2A 去“暴露一个数据库查询工具”会让每次查询都变成一次 Agent 任务，增加不必要的模型调用与状态管理；用 MCP 去“让两个不同厂商的 Agent 互相委派”则缺少任务生命周期与对等协作语义。
2. **误区：A2A 让协作的 Agent 共享上下文、记忆或工具。** 规范把 Agent 视为不透明对等方，交换的是消息、任务状态与产物；调用方看不到对方内部提示、工具调用与记忆。反例：调用方假定对方能看到自己本地会话历史，只发一句“按刚才说的做”，结果对方无法解析指代而失败；正确做法是把必要背景作为消息 Part 或文件产物显式传递。
3. **误区：Send Message 天然幂等，超时重试不会产生重复任务。** 规范只说 Send Message 可以借助 `messageId` 实现幂等，并允许服务端据此检测重复；它不是自动保证。反例：客户端在网关超时后重发同一条消息但换了 `messageId`，服务端创建两个任务，导致重复执行与重复计费；正确做法是稳定生成 `messageId`、客户端持久化待确认状态、服务端保存映射。
4. **误区：流式就是“一次请求拿到全部结果”。** 流式返回的是增量事件，任务可能在流中途进入 `INPUT_REQUIRED`、`AUTH_REQUIRED` 或 `FAILED`，产物也可能分多次追加；连接可能断开。反例：客户端把 SSE 当作普通 HTTP 响应，读完第一条事件就关闭连接，结果只拿到部分产物且不知道任务最终状态；应处理状态更新、产物更新、断线重连与重新订阅。
5. **误区：Agent Card 写了什么能力就一定可用。** Agent Card 是声明，技能是否真正可用还取决于版本、认证、后端状态与配额；规范要求调用方做能力校验与错误处理。反例：调用方看到 `capabilities.streaming` 为真就直接走流式，但服务端因配置或版本原因返回错误；或只读公开卡没有看到需要认证的扩展技能，导致调用被拒。
6. **误区：任务取消是“立即停止且不会有副作用”。** Cancel Task 是幂等操作，但取消与完成存在竞争：任务可能在取消到达前已经完成，或者已经产生了部分副作用；终态任务再发消息会被拒绝。反例：客户端在超时后调用取消并假设一切回滚，实际上对方已经发送了邮件或创建了订单；调用方需要把不可逆动作设计成幂等或可补偿，并在取消后查询终态与产物。

失效条件还包括：Agent Card 版本与协议版本不兼容导致版本协商错误；`contextId` 与 `taskId` 不匹配被服务端拒绝；推送回调地址不可达或被防火墙拦截；重复的 Webhook 投递没有去重；长时间运行的任务没有设置总超时与最大重试次数；多轮对话中本地丢失 `taskId` 映射导致重复创建任务。这些都需要在客户端状态机中显式处理，而不能依赖协议自动兜底。

## 研究前沿与开放问题

A2A v1.0.0 规范（2026-03-12，标准文档）已经把协议从“概念演示”推进到较完整的应用层规范：核心操作覆盖发送、流式发送、查询、列出、取消、订阅、推送配置与扩展 Agent Card；数据模型定义 Task、TaskStatus、Message、Part、Artifact、流式事件与推送对象；交互语义包含幂等、错误分类、异步处理、能力校验、多轮 `contextId`/`taskId` 规则与版本协商；安全对象覆盖 API Key、HTTP Auth、OAuth2、OpenID Connect、mTLS 等方案；此外还定义了扩展机制、Agent Card 签名，以及 JSON-RPC、gRPC、HTTP+JSON/REST 等协议绑定。证据类型上，这些属于**开放标准与官方文档**，不是 arXiv 预印本，也不是同行评议论文；引用时应注明规范版本与日期。与 MCP 的分工在 A2A 官方文档中有明确表述：MCP 关注 Agent 如何连接工具、API、数据源与外部资源，A2A 关注独立 Agent 之间如何发现、协商交互模式、管理共享任务与交换结果，二者互补。

开放问题主要有五类。第一，**跨协议身份与权限映射**：Agent 可能用 MCP 的 OAuth 2.1 访问工具、用 A2A 的安全方案访问其他 Agent，如何把用户身份、scope 与同意在两层之间一致地传递，避免“A2A 认证了但下游工具越权”？第二，**发现与信任治理**：Agent Card 的发布、签名、版本与撤回缺少类似 Registry 的统一生态，如何验证“这个端点确实属于声称的提供方”？第三，**版本与绑定互操作**：多绑定（JSON-RPC/gRPC/HTTP+JSON/REST）与扩展机制如何保持语义一致，版本协商失败时如何优雅降级？第四，**长任务与取消语义**：取消、超时、输入补充、认证中断与补偿动作之间的状态机边界需要更细的规范与测试；第五，**可观测与成本归因**：跨 Agent 的任务如何传播 trace、如何归属 token/费用与失败责任，目前主要靠各实现自定义元数据。上述问题在 2026 年仍无统一答案，部署时应把幂等、超时、认证与审计作为默认设计，而不是等协议补齐。

## 自测与面试追问

以下 4 题用于自测，不是企业真题。

**1. 概念：Agent Card 的核心字段有哪些？为什么 A2A 强调 Agent 是“不透明”的？**
要点：`name`、`description`、`supportedInterfaces`（首个为首选）、`provider`、`version`、`capabilities`（流式、推送、扩展卡等）、`securitySchemes`/`securityRequirements`、`defaultInputModes`/`defaultOutputModes`、`skills`；可选签名与扩展 Agent Card。不透明意味着调用方不能读对方内部记忆、提示与工具，只能通过消息与产物协作，降低耦合与泄露面，也要求显式传递上下文。

**2. 机制：任务有哪些状态？`INPUT_REQUIRED` 时调用方该怎么做？终态后还能发消息吗？**
要点：SUBMITTED、WORKING、INPUT_REQUIRED、AUTH_REQUIRED、COMPLETED、FAILED、CANCELED、REJECTED（另有未指定）。进入 `INPUT_REQUIRED` 时调用方用相同 `taskId` 与 `contextId` 发送新消息补充输入；`AUTH_REQUIRED` 时完成认证再继续。COMPLETED/FAILED/CANCELED/REJECTED 是终态，不能接受新消息，应返回不支持操作错误；调用方可查询终态与产物。

**3. 计算：任务 120 s、轮询间隔 5 s、每次 2 KB，轮询的请求数与传输量是多少？平均检测延迟多少？推送 3 个事件、每次 2 KB 时节省多少？**
要点：24 次进度查询加 1 次最终查询共 25 次，$25\times2=50$ KB；平均检测延迟 $5/2=2.5$ s，端到端 122.5 s；推送 6 KB、检测约 0.2 s、端到端 120.2 s，节省 44 KB 与 2.3 s；1,000 任务/天约省 44 MB（42.97 MiB）。

**4. 计算与设计：三个子 Agent 成功率 0.95、编排者 0.99，全成功与 2-of-3 的成功率各是多少？如何避免超时重试产生重复任务？**
要点：全成功 $0.99\times0.95^3\approx0.8488$；2-of-3 子任务层 $3\times0.95^2\times0.05+0.95^3=0.99275$，整体约 0.9828。避免重复：为每次逻辑提交生成确定性 `messageId`，客户端持久化待确认状态并在重试时复用，服务端保存 `messageId` 到任务的映射并在窗口内去重，取消与重试都绑定同一 `taskId`。

## 参考资料

- [Agent2Agent (A2A) Protocol Specification](source:a2a-spec)：开放规范（v1.0.0，2026-03-12）；Agent Card、任务生命周期、消息与产物、流式与推送、幂等、版本协商、安全方案、扩展与多协议绑定。
- [MCP Architecture Overview](source:mcp-arch)：官方文档（2025）；MCP 的 host/client/server 架构与能力原语，用于对照 A2A 与 MCP 的分工。

## 覆盖检查与边界

本单元覆盖知识数据的全部要点：① Agent Card 描述能力、技能、端点、接口与认证要求，供发现与能力校验；② 任务具有状态生命周期与 artifact 产出，支持长时异步、多轮输入补充与取消；③ 基于 HTTP/JSON-RPC 与 SSE 的流式交互，并说明推送通知与轮询的互补关系，以及最新规范的 gRPC 与 HTTP+JSON/REST 绑定；④ 与 MCP 的分工——MCP 连工具与资源，A2A 连智能体，二者互补。另含轮询/推送/流式推导、三个手算示例、四张对照表、六条误区与四道自测题。

边界：MCP 的架构、原语与传输细节见 [MCP 架构与能力原语](unit:agt.harness.protocols.mcp)；MCP 侧的授权与提示注入风险见 [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust)；单任务内部的子代理拆分、上下文隔离与失败传播见 [子代理与任务委派](topic:agt.harness.subagent) 与 [上下文隔离与子任务接口](unit:agt.harness.subagent.context-isolation)；多 Agent 拓扑、协商与群体错误传播见 [Multi-Agent 协议](topic:agt.multi.protocols)；任务内部循环与状态机见 [状态机与显式状态](unit:agt.harness.loop.state-machine)；成本与可靠性评估口径见 [成本、追踪与可观测性](unit:agt.harness.eval.cost-observability) 与 [可靠性与跨尝试一致性](unit:agt.harness.eval.reliability)。
