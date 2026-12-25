---
uid: agt.infra.persistence
kind: topic
title: 状态存储与事件日志
description: 从 Agent 长任务崩溃后无法续跑与重复副作用出发，建立 run/task/step 数据模型、事件溯源、检查点与幂等键、一致性边界及持久执行引擎的知识体系。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

把 Agent 从“跑一次”变成“能连续跑几小时、崩溃后可恢复、失败可审计”，核心障碍往往不是模型能力，而是**状态**：进程被驱逐后不知道哪些步骤完成；两个 worker 同时认领同一任务导致重复执行；工具已经扣款但结果没写下来，恢复时再次扣款；数据库已提交、消息却丢了；运行期间代码发布，重放走到不同分支；备份文件能拷贝但从未演练过恢复。这些问题在单轮问答里几乎不存在，在长时 Agent 任务里却会集中爆发。

本主题关注 Agent 运行状态的可靠落盘与恢复，沿“**状态模型 → 事件日志 → 检查点与幂等 → 一致性边界 → 持久执行**”组织五个单元：先用关系表把 run/task/step/artifact 与状态机定义清楚，再把每次变化写成不可变事件流以支持重放与审计，然后用检查点与幂等键处理“副作用与记录之间”的崩溃窗口，接着用隔离级别、任务认领、事务发件箱与备份恢复建立一致性边界，最后用持久执行引擎与确定性重放把长时工作流变成可恢复、可版本化的执行单元。

学完本主题，你应能：

1. 设计 run/task/step/artifact 关系模型与状态机，用条件更新与版本号实现乐观并发，并在 SQLite WAL 与 PostgreSQL 之间按写并发与一致性要求选型。
2. 设计不可变事件流、快照压缩、schema 演进与幂等消费者，估算日志增长、重放时间与去重表成本。
3. 为有副作用的工具调用设计稳定幂等键、数据库去重与冲突语义，推导检查点粒度并说明 DBOS/LangGraph 的恢复边界。
4. 用隔离级别、CAS/行锁、租约 fencing 与事务发件箱建立一致性边界，计算 RPO/RTO 并设计恢复演练。
5. 比较 Temporal、Restate、DBOS、Inngest 与 LangGraph 的状态归属与部署取舍，解释确定性重放、版本化、continue-as-new 与“恰好一次”的边界。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [状态存储与核心数据模型](unit:agt.infra.persistence.state-model) | 运行如何抽象成 run/task/step/artifact？状态机与乐观并发怎么写？SQLite WAL 与 PostgreSQL 如何取舍？工件如何存？ | 事件流、幂等键、跨行事务与持久执行 |
| 2 | [事件日志与事件溯源](unit:agt.infra.persistence.event-log) | 事件如何排序与折叠？快照压缩与 schema 演进怎么做？消费者如何幂等？工作流历史为何是事件日志？ | 检查点粒度、幂等键生成、引擎确定性 |
| 3 | [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency) | 副作用与检查点之间的窗口怎么办？幂等键如何生成与去重？检查点粒度如何权衡？DBOS/LangGraph 做到哪一步？ | 隔离级别、任务认领、事务发件箱 |
| 4 | [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery) | 隔离级别有哪些异常？CAS/行锁/租约如何认领？事务发件箱如何原子发布？RPO/RTO 如何计算与演练？ | 引擎重放、版本化与引擎谱系 |
| 5 | [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec) | 工作流历史如何重放？非确定性变更如何版本化？五种引擎如何取舍？恰好一次边界在哪？ | 存储模型、事件日志基础、幂等键细节 |

五个单元按“状态怎么存 → 变化怎么记 → 副作用怎么安全重试 → 并发与灾难怎么收住 → 长流程怎么编排”递进。单元 1 是入口；单元 2 在 1 的实体之上引入不可变事件；单元 3 依赖 1 的 step/版本与 2 的事件/检查点；单元 4 在 1、3 之上处理并发与恢复边界；单元 5 综合前四者，把工作流历史、检查点、幂等与一致性放进同一个执行引擎视角，建议在读完 1–4 后学习，并回看 2、3 的边界。

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="persistence-map-title persistence-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="persistence-map-title">状态存储与事件日志五单元关系</title>
<desc id="persistence-map-desc">从左到右依次是状态存储与核心数据模型、事件日志与事件溯源、检查点与幂等键、并发控制与一致性恢复、持久执行引擎与确定性重放；第五个单元位于右侧，下方虚线框说明其横向覆盖前四个单元。</desc>
<defs><marker id="persistence-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="18" width="138" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="42">1 状态存储与模型</text><text x="14" y="60" font-size="9" fill="#586779">run/task/step · WAL</text>
<rect x="154" y="18" width="138" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="164" y="42">2 事件日志</text><text x="164" y="60" font-size="9" fill="#586779">折叠 · 快照 · 幂等消费</text>
<rect x="304" y="18" width="138" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="314" y="42">3 检查点与幂等</text><text x="314" y="60" font-size="9" fill="#586779">稳定键 · 去重 · 粒度</text>
<rect x="454" y="18" width="142" height="58" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="464" y="42">4 一致性与恢复</text><text x="464" y="60" font-size="9" fill="#586779">隔离 · outbox · RPO/RTO</text>
<rect x="608" y="18" width="148" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="618" y="42">5 持久执行</text><text x="618" y="60" font-size="9" fill="#586779">历史 · 重放 · 版本化</text>
<path d="M142 47 H152 M292 47 H302 M442 47 H452 M596 47 H606" stroke="#586779" stroke-width="1.4" marker-end="url(#persistence-map-arr)"/>
<rect x="4" y="106" width="752" height="44" rx="8" fill="#f7f7f7" stroke="#b9b9b9" stroke-width="1.2" stroke-dasharray="5 4"/>
<text x="16" y="124" font-size="10" fill="#586779">单元 5 横向覆盖：把前四个单元的状态模型、事件日志、检查点/幂等与一致性边界组合成可重放的工作流引擎，</text>
<text x="16" y="140" font-size="10" fill="#586779">并明确引擎内恰好一次与外部副作用恰好一次的边界。</text>
</g>
</svg>
<figcaption>图 1：五个单元从状态模型与事件日志出发，经检查点幂等与一致性恢复，最终落到持久执行引擎与确定性重放。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Infra 演进主线](story:agt.infra) 中，本主题位于“编排、持久执行与可观测（2015–2023）”与“Agent 负载带来的重构（2024–2026）”的交汇处。早期实践来自三支成熟工程：数据库的事务与隔离（[PostgreSQL 事务隔离文档](source:postgres-isolation)，官方文档，2026）、事件溯源与追加日志（[Fowler 的 Event Sourcing](source:fowler-eventsourcing)，经典工程文章，2005）、SQLite 的 WAL 与检查点（[SQLite WAL 文档](source:sqlite-wal)，官方文档，2025）。随后，工作流引擎把“历史日志 + 确定性重放 + 活动重试”做成平台能力（[Temporal 文档](source:temporal-docs)，官方文档，2025），API 层幂等键成为写操作安全重试的范本（[Stripe 幂等请求](source:stripe-idempotent)，官方文档，2024），图编排框架把线程级检查点与人工中断做进运行时（[LangGraph Persistence](source:langgraph-persistence) 与 [LangGraph 文档](source:langgraph-docs)，官方文档，2024/2026）。在控制面，Kubernetes 的 Operator 对账循环（[Operator pattern](source:k8s-operator)，官方文档，2026）与 Lease（[Leases](source:k8s-leases)，官方文档，2026）提供了“期望状态—实际状态”收敛与选主/心跳的通用模式；它们负责协调与恢复，但不替代存储层 fencing（见单元 4）。

Agent 负载把这条线推到极限：任务从秒级延长到小时/天级，步骤包含昂贵且非确定的 LLM 调用与不可逆的外部副作用，部署频率高于任务持续时间，跨租户与审计要求更严。2025–2026 年，Temporal、Restate、DBOS、Inngest 等引擎都把“历史日志、确定性重放、步骤”作为 Agent 工作流的核心抽象（[Restate 文档](source:restate-docs)、[DBOS 文档](source:dbos-docs)、[Inngest 文档](source:inngest-docs)，官方文档，2026）；与此同时，事件日志、检查点与幂等键的工程边界也更清楚：引擎内恰好一次不等于外部副作用恰好一次，版本化与代码演进成为长时任务的必答题。本主题只讲 Agent 平台侧的状态存储、事件日志、幂等与持久执行原语；单任务的循环、工具、上下文与恢复语义归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)，调度与租约归 [队列、租约、并发与配额](topic:agt.infra.scheduling)，追踪/审计/成本归 [追踪、审计与成本](topic:agt.infra.observability)。

## 先修、关联与岗位路线

**先修**：硬先修是 [网络、数据库与分布式基础](topic:fnd.eng.networks)（事务、隔离级别、复制、对象存储与一致性概念）；建议先读 [持久化、幂等与故障恢复](topic:agt.harness.recovery)，理解长任务为什么需要检查点、至少一次投递与幂等；存储与恢复部分可参考 [文件系统、工作区与版本](topic:agt.infra.workspace) 与 [沙箱、容器与执行环境](topic:agt.infra.runtime) 的快照/恢复单元。

**关联与边界**：

- 控制层恢复：单任务的检查点、操作 ID、重试退避、未决动作、故障注入归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；本主题提供底层数据模型、事件日志、数据库去重、一致性边界与引擎机制。
- 调度：队列、租约、可见性超时、fencing 的调度算法归 [队列、租约、并发与配额](topic:agt.infra.scheduling)；本主题只讨论它们在认领与恢复中的一致性边界（例如租约重叠窗口与存储层 epoch 条件写）。
- 工作区与运行时：文件系统/工作区回滚归 [快照与回滚](unit:agt.infra.workspace.snapshot-rollback)；VM/进程执行状态快照归 [执行状态快照、恢复与 fork](unit:agt.infra.runtime.snapshot-restore)；本主题讲的是业务状态与工作流历史，不是内存快照。
- 灾备与可观测：RPO/RTO 的灾备流程归 [RPO/RTO 与演练](unit:agt.infra.deployment.disaster-recovery)；trace、审计与成本归 [追踪、审计与成本](topic:agt.infra.observability)；本主题只覆盖备份/PITR 的计算与恢复边界，以及事件日志作为审计来源的模型。
- 模型服务：推理服务的 KV 缓存、批处理与部署属于 [大模型推理系统](branch:sys.inf)，不在本主题范围内。

**岗位路线**：本主题是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段“状态、调度、可观测与部署”的组成部分，也是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）在持久化/恢复方向的进阶，以及 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）设计长任务与工具幂等的前置知识。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 顺序阅读。先建立 run/task/step/artifact 与状态机、乐观并发的直觉，再理解事件日志的排序、折叠、快照与幂等消费者，然后用崩溃窗口推导稳定幂等键、数据库去重与检查点粒度，接着学习隔离级别、任务认领、事务发件箱与 RPO/RTO，最后进入持久执行引擎的确定性重放、版本化与引擎谱系。**路线 B（线上诊断）**：任务重启后重复执行 → 查 [状态存储与核心数据模型](unit:agt.infra.persistence.state-model) 的认领条件与 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency) 的幂等键/去重；重复扣款/重复通知 → 查 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency) 的意图记录、去重 TTL 与外部查询，以及 [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery) 的 outbox 至少一次语义；状态丢失或乱序 → 查 [事件日志与事件溯源](unit:agt.infra.persistence.event-log) 的序号、schema 与快照；两个 worker 同时执行同一任务 → 查 [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery) 的隔离级别、CAS/行锁、租约与 fencing；部署后重放报错 → 查 [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec) 的版本化、补丁与 continue-as-new；恢复后数据不对 → 查 RPO/RTO、WAL 归档连续性与恢复演练。**路线 C（设计评审）**：逐项追问“实体与不变量是什么、事件如何排序与折叠、副作用前写了什么意图、幂等键如何生成与过期、认领用什么条件、跨系统怎么原子提交、备份如何演练、工作流如何版本化”。

**可观察成果**：① 能把一个 Agent 任务的 run/task/step/artifact、状态机与版本号落到关系表，并估算 SQLite WAL 写吞吐/检查点与工件存储；② 能设计事件流、快照压缩、schema 演进与幂等消费者，复算日志增长与重放成本；③ 能设计稳定幂等键、数据库去重冲突语义与检查点粒度，解释 DBOS/LangGraph 的恢复边界；④ 能用隔离级别、CAS/行锁、租约 fencing、事务发件箱与备份恢复建立一致性边界，并计算 RPO/RTO；⑤ 能比较五种持久执行引擎的状态归属与部署代价，解释确定性重放、版本化与恰好一次边界。

## 研究前沿与开放问题

本主题的证据以**官方文档**与**经典工程文章**为主，不是同行评议论文或预印本；2024 年后的材料集中在新一代持久执行引擎与幂等/检查点实践：

- **持久执行引擎成为 Agent 运行时原语**：Temporal（官方文档，2025）、Restate（官方文档，2026）、DBOS（官方文档，2026）、Inngest（官方文档，2026）都把历史日志、确定性重放与步骤作为 Agent 工作流的核心抽象；争议在于确定性重放与事件溯源的状态模型取舍、工作流版本化与代码演进成本，以及引擎内恰好一次无法保证支付/API 等外部副作用恰好一次。
- **检查点状态模型与跨引擎迁移**：LangGraph 的 thread/checkpoint（官方文档，2024/2026）与 DBOS 的数据库检查点（官方文档，2026）都把恢复点放进状态存储，要求幂等键跨重放稳定；但历史无限增长、schema 演进与跨引擎迁移仍缺统一标准，检查点粒度与外部副作用对账仍需应用层设计。
- **幂等与去重的服务端契约**：Stripe 的幂等请求文档（官方文档，2024）给出响应缓存、参数比较与过期语义，是“至少一次 + 幂等 = 效果上恰好一次”的工程范本；但跨服务幂等标准、非幂等下游的探测/补偿、去重 TTL 与长时等待的匹配仍无统一答案。
- **事件日志的保留与审计**：Fowler 的事件溯源（经典工程文章，2005）与 Temporal/Restate 的历史/ journal 说明事件流既是恢复来源也是审计来源；但日志压缩、PII 保留、防篡改与跨引擎历史格式仍是开放问题。

开放问题：如何为“Agent 任务 + 外部工具”定义可验证的重复副作用上界与统一基准？如何在工作流历史、事件日志与审计日志之间做分层保留与 schema 演进？如何在多租户、多区域下做状态分区、备份与恢复编排？如何把模型/工具/提示版本与工作流版本化组合成可复现的长时执行？这些在 2026 年仍无统一答案，正文以官方文档语义与可复算模型条件化呈现，不把单一厂商特性写成普适规律。

## 单元阅读顺序与检查方式

1. [状态存储与核心数据模型](unit:agt.infra.persistence.state-model)：写条件更新 SQL 与版本号，手算 8 worker 认领冲突、SQLite WAL 吞吐/检查点与 10 万工件存储；解释 LangGraph thread/checkpoint 到 run/task/step 的映射。
2. [事件日志与事件溯源](unit:agt.infra.persistence.event-log)：写折叠公式与快照等价关系，手算 600 事件日志增长、快照压缩与去重表；解释为什么工作流历史就是事件日志。
3. [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)：写幂等键生成与冲突语义表，手算重复副作用期望、检查点粒度 $k^*$ 与 64/128 位键碰撞；比较 DBOS 与 LangGraph 的恢复边界。
4. [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery)：写隔离级别异常表，手算写偏斜、租约重叠、outbox 积压与 RTO/RPO；解释 Lease 为何不是 fencing token。
5. [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec)：写重放成本与历史上限，手算 80 步重做/重放、2,000 步历史与部署重叠；比较五种引擎的状态归属与恰好一次边界。

检查方式：给定一个包含模型调用、工具副作用、人工审批与长时等待的 Agent 任务，能否在十分钟内画出状态模型、事件/检查点方案、幂等键与去重语义、任务认领与一致性边界、备份恢复与工作流版本化方案？给定一次“恢复后重复扣款”“两个 worker 同时执行”“部署后重放报错”，能否按“状态模型 → 事件日志 → 检查点幂等 → 一致性边界 → 持久执行”的顺序定位并给出可验证的修复？完成标准是能独立复算五个单元的手算示例，并为每个结论写明前提、失效条件与证据来源。
