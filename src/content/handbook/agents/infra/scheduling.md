---
uid: agt.infra.scheduling
kind: topic
title: 队列、租约、并发与配额
description: 从任务丢失、重复执行、脑裂写入与多租户过载出发，建立队列租约、fencing、worker pool 与层级配额的调度语义和容量账本，能诊断并设计 Agent 执行平台。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个多租户 Agent 平台同时接收数千条任务：有的交互式请求只跑几秒，有的深度研究任务持续四十分钟并调用几十次模型与工具，还有的批处理任务可以等一整夜。平台只有有限的 worker、模型并发额度和沙箱槽位，却必须回答四个彼此牵连的问题：任务被 worker 领走后崩溃，谁来接管、会不会丢？两个 worker 都以为自己在执行同一任务，谁有权写外部系统？并发太高时，新任务应该排队、拒绝还是抢占旧任务？某个租户突然放大十倍流量，如何保护其他租户不被拖垮？

这些问题不是“把任务放进队列”就能解决。队列提供的是**至少一次投递**，worker 拿到的是带期限的**租约**而非永久所有权；租约过期并不阻止旧 worker 继续写；并发上限若只按 worker 数计算，会漏掉子进程、工具调用与模型流；配额若只按租户设置，一个失控的 Agent 循环就能耗尽整个租户的预算。本主题用四个单元建立一套可推导、可手算、可诊断的调度语义：先理解队列与租约的交付语义，再理解为什么租约还需要 fencing token 把过期持有者挡在一致性边界之外，然后看 worker pool 如何限制并发、传播取消并在抢占前保存检查点，最后看配额、公平共享与限流如何保护多租户平台。

学完本主题，你应能：

1. 解释至少一次投递、可见性超时、心跳续租、死信队列与幂等键之间的关系，并为有副作用的 Agent 任务设计重试与去重策略。
2. 推导进程暂停或时钟漂移导致脑裂写入的时间线，说明 fencing token 为何必须由一致服务单调发放并由被保护资源校验；辨析 Kubernetes Lease 与存储层 fencing token 的区别。
3. 用有界 worker pool、信号量、背压与优先级队列控制并发，让取消传播到沙箱、HTTP 请求与模型调用，并在抢占前保存可恢复的检查点。
4. 按租户、项目、运行与步骤配置层级配额，比较令牌桶与漏桶，设计 429/Retry-After、准入控制与公平队列，并用配额使用率与拒绝率发现 noisy neighbor。
5. 对给定任务时长、失败率、worker 数与租户负载，手算重复执行次数、重试期望、队列等待、检查点开销与配额拒绝率，判断系统瓶颈与失效条件。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的核心问题 | 主要机制 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [任务队列与租约语义](unit:agt.infra.scheduling.queue-leases) | 任务如何不丢、何时会重复？重试与死信如何收敛？ | 可见性超时、心跳续租、至少一次、幂等键、DLQ、延迟/优先级队列 | 不展开锁失效与存储层令牌校验；不重复持久执行引擎的确定性重放细节 |
| 2 | [分布式锁、fencing token 与脑裂](unit:agt.infra.scheduling.fencing) | 租约过期后旧持有者仍写入怎么办？ | 租约时间线、单调令牌、资源端条件写、Redlock 批评、Kubernetes Lease 辨析 | 不重复队列交付语义；不展开 worker 并发与抢占策略 |
| 3 | [Worker pool、并发上限与抢占取消](unit:agt.infra.scheduling.worker-pool) | 如何限制并发、传播取消、抢占并恢复？ | 有界池、信号量、背压、取消上下文、检查点、心跳分段、平台流控 | 不重复 fencing 证明；不展开租户配额与限流算法 |
| 4 | [配额、公平共享与限流](unit:agt.infra.scheduling.quota-rate) | 多租户共享时如何防过载与 noisy neighbor？ | 层级配额、令牌桶/漏桶、429/Retry-After、准入控制、公平队列、指标 | 不重复队列租约与取消传播；不展开计费账单口径 |

单元 1 是入口，定义任务、租约、可见性超时与幂等边界；单元 2 在单元 1 的“租约会过期”上继续追问“过期持有者为何还能写、如何挡住”；单元 3 把视角从单个任务转到一组 worker 的并发、取消与抢占，依赖单元 1 的队列语义和单元 2 的令牌校验；单元 4 再把视角扩展到多租户共享资源，依赖单元 3 的并发上限与单元 1 的优先级队列。四个单元共享同一套时间与预算语言，但各自只负责一段机制。

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="sched-map-title sched-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="sched-map-title">队列、租约、并发与配额四单元</title>
<desc id="sched-map-desc">从左到右是任务队列与租约、分布式锁与 fencing、worker pool 与抢占取消、配额与限流；箭头表示任务从入队、领取、执行到多租户保护的路径，下方底栏是横跨锁与并发控制（单元 2–3）的共享约束：时间预算、幂等键、租约令牌、拒绝与重试语义。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="22" width="164" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="46">1 队列与租约</text><text x="14" y="64" font-size="9" fill="#586779">可见性超时 · 心跳 · DLQ</text>
<rect x="196" y="22" width="164" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="206" y="46">2 锁与 fencing</text><text x="206" y="64" font-size="9" fill="#586779">单调令牌 · 条件写 · 脑裂</text>
<rect x="388" y="22" width="164" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="398" y="46">3 Worker pool</text><text x="398" y="64" font-size="9" fill="#586779">并发 · 取消 · 抢占检查点</text>
<rect x="580" y="22" width="176" height="62" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="590" y="46">4 配额与限流</text><text x="590" y="64" font-size="9" fill="#586779">层级配额 · 令牌桶 · 准入</text>
<rect x="196" y="108" width="356" height="30" rx="6" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.2"/>
<text x="210" y="128" font-size="10" fill="#3b2f6b">共享约束：时间预算 · 幂等键 · 租约令牌 · 拒绝与重试语义</text>
<path d="M168 53 H194" stroke="#586779" stroke-width="1.4" marker-end="url(#a1)"/>
<path d="M360 53 H386" stroke="#586779" stroke-width="1.4" marker-end="url(#a1)"/>
<path d="M552 53 H578" stroke="#586779" stroke-width="1.4" marker-end="url(#a1)"/>
<defs><marker id="a1" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 Z" fill="#586779"/></marker></defs>
</g>
</svg>
<figcaption>图 1：四个单元沿入队、租约与所有权、并发执行、多租户配额展开，共享时间预算、幂等键与拒绝重试语义。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，调度属于“理论基础”与“核心瓶颈”交汇的位置：操作系统提供隔离原语，分布式系统理论给出租约、fencing token、幂等与事件溯源等一致性工具，可观测性提供度量手段；这些理论本身不直接对应 Agent 的开放工具调用与长时任务，需要映射到具体队列、worker 与租户模型。

第一阶段（单机脚本与早期平台）通常用数据库表或简单队列记录任务，worker 轮询取任务、执行完改状态；任务重复执行与磁盘泄漏依靠人工清理。第二阶段（并发租户增多）问题集中爆发：worker 崩溃后任务停在“运行中”，或租约过期后两个 worker 同时执行同一任务；旧 leader 在 GC 停顿后恢复，继续向对象存储写结果；单个租户的 Agent 循环占满模型并发，其他租户长尾延迟飙升。第三阶段（平台化）开始把调度做成独立层：队列提供可见性超时与续租，任务携带跨重放稳定的幂等键；持久执行引擎（Temporal、Inngest、Restate、DBOS）以工作流历史与步骤记忆化实现恢复与所有权（[Temporal 文档](source:temporal-docs)，2025，官方文档；[Inngest 文档](source:inngest-docs)，2026，官方文档；[Restate 文档](source:restate-docs)，2026，官方文档；[DBOS 文档](source:dbos-docs)，2026，官方文档）；分布式锁的讨论则从“加锁保证互斥”转向“用单调 fencing token 让存储拒绝过期持有者”（[Kleppmann 2016](source:kleppmann-locking)，工程博客）。Kubernetes 的 Lease 对象承担节点心跳与 leader election，但官方文档明确它依赖资源版本乐观并发，本身不是存储层 fencing token（[Kubernetes Leases](source:k8s-leases)，2026，官方文档），这一辨析是当前工程实践的高频误区。

第四阶段（前沿探索）把流控、取消、抢占与配额下沉到平台：Inngest 的 flow control、Kubernetes Operator/控制器对租户资源与并发池的对账、持久执行引擎的工作流所有权，共同把调度从单一队列扩展为平台能力；但长时 Agent 任务的抢占检查点、租约续期与取消语义尚未统一，跨引擎迁移缺少标准。

## 先修、关联与岗位路线

硬先修是 [操作系统基础](topic:fnd.eng.os)（进程、调度、文件描述符与信号）、[计算机网络](topic:fnd.eng.networks)（超时、重试、连接与 HTTP 语义）与 [分布式训练集群](topic:sys.train.cluster)（多机资源分配与作业调度）。这些先修提供时间、进程、网络与资源配额的基本概念；本主题把它们落到 Agent 任务的长时执行、外部副作用与多租户共享上。

关联分工：执行环境与沙箱隔离归 [沙箱、容器与执行环境](topic:agt.infra.runtime)，文件系统与工作区快照归 [文件系统、工作区与版本](topic:agt.infra.workspace)，状态模型、事件日志与持久执行归 [状态存储与事件日志](topic:agt.infra.persistence)，扩缩容、租户与容量规划归 [多租户与弹性扩缩容](topic:agt.infra.scaling)，追踪与成本归 [追踪、审计与成本](topic:agt.infra.observability)，平台 SLI/SLO 与发布归 [平台部署与运维](topic:agt.infra.deployment)；模型服务与 GPU 排队归 [模型服务与推理系统](topic:sys.inf.serving)。Harness 侧的重试、检查点、未决动作与幂等语义归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)，本主题只提供调度原语与资源约束，不重复其状态机细节。

岗位上是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段的“状态、调度、可观测与部署”；也与 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的恢复与预算控制、**推理系统工程师**（[推理系统工程师](path:inference)）的容量与排队问题相邻。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先写清队列的租约状态机与至少一次语义，手算可见性超时导致的重复执行与重试期望；再推导租约过期后旧持有者写入的时间线，理解 fencing token 的单调性与存储层条件写；然后用 Little 定律与 Erlang C 估算 worker 数与队列等待，设计取消传播与抢占检查点；最后配置租户/项目/运行/步骤四级配额，比较令牌桶与漏桶，设计准入控制与公平队列。

**路线 B（线上诊断）**：任务重复执行 → 查可见性超时、心跳续租、幂等键与去重 TTL（单元 1）；数据被旧 leader 覆盖或出现脑裂 → 查租约时钟假设、存储是否校验单调令牌、Kubernetes Lease 是否被误当 fencing（单元 2）；取消后仍在计费或进程残留 → 查取消传播、沙箱进程组、信号量与心跳线程（单元 3）；单个租户拖垮集群或 429 风暴 → 查层级配额、令牌桶参数、Retry-After、准入水位与公平队列（单元 4）。

**路线 C（容量规划与复盘）**：给定任务时长分布、失败率、并发上限、租户权重与预算，手算所需 worker 数、队列等待分位、检查点开销、配额拒绝率与成本；把观测到的 p95/p99、拒绝率、重复执行率与手算结果对照，判断是容量不足、参数不当还是机制缺失。

可观察成果：① 能画出并解释一次任务从入队、租约、心跳、执行、重试到死信的完整状态机；② 能证明 fencing token 为何能拒绝过期持有者，并指出其失效条件；③ 能设计有界并发、取消传播与抢占检查点方案；④ 能配置层级配额、限流与准入控制，并用指标定位 noisy neighbor。

## 研究前沿与开放问题

前沿集中在三条带条件的线索。第一条是**持久执行与工作流所有权**：Temporal、Inngest、Restate、DBOS 把“步骤结果写入历史、崩溃后从历史恢复”作为 Agent 运行时原语，队列的可见性超时与活动心跳成为工作流所有权的一部分；争议在于确定性重放与事件溯源的边界、工作流版本化成本，以及引擎内“步骤只执行一次”是否会让团队误以为外部副作用也恰好一次（证据类型：官方文档，非同行评议；见 [Temporal 文档](source:temporal-docs)、[Inngest 文档](source:inngest-docs)、[Restate 文档](source:restate-docs)、[DBOS 文档](source:dbos-docs)）。第二条是**fencing 与协调对象的辨析**：Kubernetes Lease 以资源版本乐观并发支持节点心跳与 leader election，但不向被保护存储传递单调 fencing token；Temporal 等工作流引擎以任务所有权与重试历史管理长时任务，旧 attempt 的迟到完成与外部写入仍需幂等或令牌校验（证据类型：官方文档，非同行评议；见 [Kubernetes Leases](source:k8s-leases)、[Temporal 文档](source:temporal-docs)）。第三条是**流控、取消与配额进入调度层**：Inngest 的 flow control 与取消、Kubernetes Operator 对租户资源与并发池的对账，把并发上限、抢占、取消与配额从单一队列扩展为平台能力（证据类型：官方文档，非同行评议；见 [Inngest 文档](source:inngest-docs)、[Kubernetes Operator 模式](source:k8s-operator)、[Kubernetes 概念](source:k8s-concepts)）。

开放问题包括：长时 Agent 任务的租约续期、抢占检查点与取消语义如何在队列、沙箱与工具调用之间统一；外部工具与 MCP 服务器普遍不支持条件写时，如何实现可验证的 fencing；多租户配额如何按输入/输出/缓存 token 与沙箱 CPU、内存、存储分别计量并保持公平；429 与 Retry-After 在跨供应商、跨队列重试链上的标准化；以及“租约过期后旧持有者仍写入”的重复副作用上界，目前仍缺少可复现的基准与形式化保证。

## 单元阅读顺序与检查方式

1. [任务队列与租约语义](unit:agt.infra.scheduling.queue-leases)：写出租约状态机与至少一次语义，手算可见性超时下的重复执行次数、重试期望与死信比例，解释幂等键与去重 TTL。
2. [分布式锁、fencing token 与脑裂](unit:agt.infra.scheduling.fencing)：画出 GC 停顿导致旧持有者写入的时间线，证明单调令牌如何被存储拒绝，辨析 Kubernetes Lease、Redlock 与存储层 fencing。
3. [Worker pool、并发上限与抢占取消](unit:agt.infra.scheduling.worker-pool)：用 Little 定律与 Erlang C 手算队列等待，设计信号量、取消传播、检查点间隔与心跳超时。
4. [配额、公平共享与限流](unit:agt.infra.scheduling.quota-rate)：手算令牌桶突发、层级配额、准入水位与重试放大，设计公平队列与 noisy neighbor 指标。

检查方式：给定任务时长、失败率、worker 数、租户权重与配额，能否在十分钟内写出重复执行次数、重试期望、队列等待、检查点开销与拒绝率？给定“任务重复执行”“数据被旧 leader 覆盖”“取消后仍计费”“单租户拖垮集群”，能否按租约→令牌→并发/取消→配额的顺序定位到具体机制？完成标准是能独立复算四个单元的手算示例，并说明每个结论在何种假设被破坏时失效。
