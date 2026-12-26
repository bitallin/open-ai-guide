---
uid: agt.infra.scaling
kind: topic
title: 多租户与弹性扩缩容
description: 从 Agent 平台的多租户隔离、突发负载、冷启动与有状态会话出发，建立租户边界、自动扩缩容、会话亲和与容量规划的统一框架，并给出可复算的成本与延迟判据。
reviewed: "2026-12-26"
status: published
---

## 模块问题与学习目标

单租户平台只需回答“任务能不能跑完”；承载多租户、突发流量与长时会话后，平台要回答四个耦合问题：**谁能用多少资源、负载来了怎么扩、会话怎么粘住、容量要备多少、共享与隔离如何取舍**。租户 A 的批量任务占满共享池会让租户 B 的 P95 从 20 s 涨到 180 s；按 CPU 触发的扩缩容因任务在等模型而滞后；粘性路由保住工作区却让热点过载、故障丢状态；按均值配的容量会被 5% 的长任务与工具抖动击穿。多租户边界切分资源与成本，扩缩容随负载调容量，会话亲和决定状态迁移，容量规划决定并发与预算，公平调度与隔离等级决定共享池在竞争与噪声邻居下是否可信。

本主题的目标不是罗列 Kubernetes 或某家沙箱产品的功能，而是建立一套可计算、可审计、可复现的模型。学完本主题，你应能：

1. 划分租户/项目/命名空间，说明共享池与专属池的成本延迟权衡、数据面前缀隔离、管理员审计与 Operator/CRD 配额控制。
2. 用队列深度、待处理并发与 P95 延迟设计扩缩容信号，推导预热池盈亏平衡与缩容排空规则，说明快照恢复如何压低冷启动。
3. 用一致性哈希与租约设计会话粘性路由，把可持久状态外置到持久执行引擎或数据库，并在负载不均时安全重平衡。
4. 用利特尔法则、M/M/c 与重尾修正规划容量，按分位数而非均值处理长尾与外部工具抖动，量化 spot 中断与批处理的成本权衡。
5. 推导加权公平份额、上限/保留/借还、令牌桶突发、slowdown 与缓存哈希碰撞，按敏感度选择隔离等级并计算隔离溢价与单位成功成本。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [多租户模型：租户、项目与命名空间](unit:agt.infra.scaling.tenancy) | 租户/项目/命名空间如何对应配额、权限与计费？共享池与专属池如何取舍？数据面如何强制租户条件？管理员如何审批审计？ | 不展开限流算法、隔离原语、审计存储与 token 计价 |
| 2 | [弹性扩缩容与冷启动控制](unit:agt.infra.scaling.autoscaling) | 为什么不能只看 CPU？队列/并发/P95 如何驱动扩缩？scale-to-zero 与预热池如何权衡？缩容如何排空防抖？ | 不展开快照格式、内存后端与克隆安全；不重复排队论推导 |
| 3 | [会话亲和与有状态调度](unit:agt.infra.scaling.session-affinity) | 如何按会话 ID 做一致性哈希？亲和到期/节点驱逐如何恢复？状态如何外置？如何重平衡不抖动？ | 不展开持久执行引擎重放算法、租约/fencing 完整证明 |
| 4 | [容量规划、排队与成本权衡](unit:agt.infra.scaling.capacity) | 需要多少并发与模型配额？利用率如何放大排队？如何按分位数规划？spot 与批处理何时划算？ | 不展开扩缩容策略、GPU 推理服务与限流实现 |
| 5 | [公平调度、隔离等级与噪声邻居](unit:agt.infra.scaling.fair-isolation) | 加权份额、上限与借还如何分配共享容量？令牌桶与准入如何防突发？噪声邻居、CoW/缓存泄露与隔离溢价怎么量化和选型？ | 不重复队列/租约/fencing 实现、隔离引擎加固与凭证/网络强制点 |

五个单元构成“边界 → 弹性 → 状态 → 容量 → 公平/隔离”的闭环：单元 1 立起配额与成本边界，单元 2 的扩缩容遵守这些配额并处理排空，单元 3 的会话亲和改变负载分布并约束缩容与容量规划，单元 4 用排队论与成本模型校验前三者，单元 5 用公平份额、准入与隔离等级防止共享池被突发/噪声邻居击穿并解释隔离溢价。建议按 1→2→3→4→5 阅读，读完单元 4 后回看单元 1 的共享池与专属池取舍和单元 2 的预热池/排空。

<figure class="theory-figure">
<svg viewBox="0 0 800 180" role="img" aria-labelledby="scaling-map-title scaling-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="scaling-map-title">多租户与弹性扩缩容五单元关系</title>
<desc id="scaling-map-desc">从左到右依次是租户边界与配额、扩缩容与冷启动、会话亲和与有状态调度、容量规划与成本权衡、公平调度与隔离等级；五个单元共享租户配额、负载信号、状态恢复约束与隔离等级。</desc>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="6" y="30" width="146" height="68" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="52" font-size="10" font-weight="700">1 多租户边界</text>
<text x="16" y="68" font-size="8.5" fill="#586779">配额 · 共享/专属池</text>
<text x="16" y="82" font-size="8.5" fill="#586779">前缀隔离 · 审批审计</text>
<rect x="164" y="30" width="146" height="68" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="174" y="52" font-size="10" font-weight="700">2 扩缩容与冷启动</text>
<text x="174" y="68" font-size="8.5" fill="#586779">队列 · 并发 · P95</text>
<text x="174" y="82" font-size="8.5" fill="#586779">预热池 · 快照 · 排空</text>
<rect x="322" y="30" width="146" height="68" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="332" y="52" font-size="10" font-weight="700">3 会话亲和</text>
<text x="332" y="68" font-size="8.5" fill="#586779">一致性哈希 · 租约</text>
<text x="332" y="82" font-size="8.5" fill="#586779">状态外置 · 重平衡</text>
<rect x="480" y="30" width="146" height="68" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="490" y="52" font-size="10" font-weight="700">4 容量与成本</text>
<text x="490" y="68" font-size="8.5" fill="#586779">Little · Erlang-C</text>
<text x="490" y="82" font-size="8.5" fill="#586779">长尾 · spot · 批处理</text>
<rect x="638" y="30" width="156" height="68" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="648" y="52" font-size="10" font-weight="700">5 公平与隔离</text>
<text x="648" y="68" font-size="8.5" fill="#586779">加权份额 · 令牌桶</text>
<text x="648" y="82" font-size="8.5" fill="#586779">噪声邻居 · 隔离溢价</text>
<path d="M152 64 H164 M310 64 H322 M468 64 H480 M626 64 H638" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M716 98 L716 124 L79 124 L79 98" fill="none" stroke="#8aa0b3" stroke-width="1.1" stroke-dasharray="4 3"/>
<text x="10" y="154" font-size="8.5" fill="#586779">共同约束：租户配额与标签贯穿五单元；负载信号驱动扩缩容；会话状态决定恢复与迁移成本；公平/隔离约束容量与成本模型</text>
<text x="10" y="170" font-size="8.5" fill="#586779">隔离等级映射到共享/专属池、缓存/快照与调度策略；所有指标按租户/项目/会话公平域拆分</text>
</g>
</svg>
<figcaption>图 1：五个单元从租户边界出发，依次解决扩缩容与冷启动、会话亲和与状态恢复，用排队论与成本模型校验容量规划，并以公平调度、隔离等级与隔离溢价约束共享池的使用与定价。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，本主题位于“从单机脚本到多租户 Agent 运行平台”的规模化阶段。早期单机或单租户虚拟机资源独享，没有租户与弹性概念；随着任务变长、沙箱变重、客户变多，平台分化出轻量容器/用户态内核（密度与兼容性）与 microVM/Kata（强隔离）等路线，也有常驻池与无状态沙箱、自建与托管之分，在冷启动、成本、运维与安全证明之间各有短板。当前主流以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流、MCP 网关与策略引擎、OpenTelemetry 追踪与租户成本归因，以及 SBOM、默认拒绝网络与密钥代理；本主题正是其中“多租户与弹性”的落点。需要警惕组件繁多带来的攻击面与运维负担，以及跨组件身份、配额与策略一致性对严密集成的依赖；厂商的预热池、快照与配额能力须按版本核对。

## 先修、关联与岗位路线

硬先修是 [队列、租约、并发与配额](topic:agt.infra.scheduling)（队列、租约、worker 池与配额语义）与 [可靠性工程](topic:sys.inf.reliability)（SLO、容量余量与故障恢复）。相关主题：沙箱运行时、隔离原语与快照归 [沙箱、容器与执行环境](topic:agt.infra.runtime)，其中 [执行状态快照、恢复与 fork](unit:agt.infra.runtime.snapshot-restore) 是冷启动与故障恢复的机制基础；状态存储、事件日志与持久执行归 [状态存储与事件日志](topic:agt.infra.persistence)，其中 [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec) 支撑会话状态外置；追踪、审计与成本归 [追踪、审计与成本](topic:agt.infra.observability)；网络与密钥隔离归 [供应链、密钥与网络隔离](topic:agt.infra.security)；发布、SLO 与运维归 [平台部署与运维](topic:agt.infra.deployment)；GPU 推理容量归 [LLM 推理服务与调度](topic:sys.inf.serving)。限流细节见 [配额、公平共享与限流](unit:agt.infra.scheduling.quota-rate)，本主题不重复。

岗位上是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段“状态、调度、可观测与部署”的关键能力，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）理解会话状态、成本与延迟约束的基础。方向入口见 [Agent Infrastructure](branch:agt.infra)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：先建立租户/项目/命名空间与共享池/专属池账本；再学队列/并发/P95 扩缩容信号、预热池盈亏平衡与缩容排空；然后学一致性哈希、状态外置与故障恢复；最后用利特尔法则、M/M/c 与重尾修正做容量与 spot 成本规划。**路线 B（线上诊断）**：租户间延迟互相影响 → 单元 1 的共享池与配额；CPU 低但 P95 高、缩容抖动 → 单元 2 的信号、预热与排空；会话丢失、缓存命中下降 → 单元 3 的亲和、外置与重平衡；排队、spot 中断、成本超支 → 单元 4 的排队模型、分位数与中断盈亏平衡。**路线 C（平台设计评审）**：先确认租户与配额（单元 1）、扩缩容与冷启动（单元 2）、会话状态外置与恢复（单元 3），再用容量模型与真实 trace 验证 P95、成本与余量（单元 4）。

可观察学习成果：① 能画出三级租户边界并手算共享池/专属池、配额超卖与数据面泄露代价；② 能设计队列/并发/P95 扩缩容与缩容排空，手算预热池盈亏平衡与快照恢复时间；③ 能设计会话粘性路由与状态外置恢复，手算一致性哈希迁移比例、热点重平衡与故障恢复时间；④ 能用利特尔法则、Erlang-C 与重尾修正规划容量，手算 spot 中断盈亏平衡并说明与 GPU 服务、限流、扩缩容的边界。

## 研究前沿与开放问题

本主题的前沿证据以**官方文档与开放规范**为主，不是同行评议论文或预印本，需按版本与日期引用。**快照恢复与预热池**：Firecracker Snapshotting 文档（[Firecracker Documentation: Snapshotting](source:firecracker-snapshot-docs)，2026，官方文档）描述 full/diff 快照、UFFD/SharedMemfd、VMGenID 与 vsock 重置；gVisor Checkpoint/Restore 文档（[gVisor Documentation: Checkpoint/Restore](source:gvisor-checkpoint-restore)，2026，官方文档）描述压缩、零页排除、Direct I/O 与兼容性限制；Daytona 文档（[Daytona Documentation](source:daytona-docs)，2026，官方文档）与 E2B 文档（[E2B Documentation](source:e2b-docs)，2026，官方文档）提供预热池、快照、持久化沙箱与配额。争议在于快照克隆的内存令牌/随机数/网络标识隔离、CoW 页内存放大，以及缺少同任务集下的 P95 启动/成本基准。**会话状态外置与持久执行**：Temporal 文档（[Temporal Documentation](source:temporal-docs)，2025，官方文档）与 Restate 文档（[Restate Documentation](source:restate-docs)，2026，官方文档）把工作流历史、活动结果、定时器与信号作为可重放事实源；争议在于确定性重放与 LLM/工具非确定性、代码/schema 版本化成本、持久化沙箱的亲和代价。**成本与租户边界**：FOCUS 规范（[FOCUS](source:focus-spec)，2026，开放规范）统一账单与用量字段，Kubernetes Operator 文档（[Kubernetes Operator pattern](source:k8s-operator)，2026，官方文档）提供 CRD + 控制器对账；共享缓存、多租户预热池、prompt cache token 与沙箱出网的分摊规则仍缺行业标准。

开放问题：如何建立跨 microVM、gVisor 与容器运行时的隔离强度、P95 冷启动延迟与单任务成本的可复现基准；如何统一跨集群、跨区域的租户身份、配额与策略；如何为共享 GPU/模型配额做租户级公平共享与可验证隔离；如何在不泄露内存秘密的前提下安全克隆快照；如何为长尾 Agent 任务与外部工具抖动建立公开 trace 与分位数容量基准；如何把沙箱并发、模型配额、工具限流与扩缩容放进同一控制回路；如何审计跨租户工具调用与数据访问。

## 单元阅读顺序与检查方式

1. [多租户模型：租户、项目与命名空间](unit:agt.infra.scaling.tenancy)：手算共享池/专属池等待倍数与隔离溢价、配额超卖与成本分摊、无租户条件查询的泄露代价。
2. [弹性扩缩容与冷启动控制](unit:agt.infra.scaling.autoscaling)：手算 CPU 利用率失灵、预热池 $W=0/10/20$ 成本与盈亏平衡、快照恢复带宽与缩容排空。
3. [会话亲和与有状态调度](unit:agt.infra.scaling.session-affinity)：手算一致性哈希迁移比例、热点重平衡、50 会话故障恢复与缓存命中下降代价。
4. [容量规划、排队与成本权衡](unit:agt.infra.scaling.capacity)：手算利特尔法则、M/M/1 与 Erlang-C、95/5 长尾修正与 spot 中断盈亏平衡。
5. [公平调度、隔离等级与噪声邻居](unit:agt.infra.scaling.fair-isolation)：手算加权基准份额与借还、令牌桶突发/耗尽、缓存哈希碰撞、slowdown 与隔离溢价/单位成功成本；设计隔离等级矩阵与公平性 SLI。

检查方式：给定租户数、池配置、到达率与时长分布、会话状态大小与冷启动预算，能否在十分钟内写出隔离与配额方案、扩缩容信号与排空策略、会话路由与恢复时间、并发与成本估算，并说明每个数字的单位、假设与失效条件？完成标准是能独立复算五个单元的手算示例，指出每项结论的来源类型（官方文档/开放规范/排队论标准结论）与边界。
