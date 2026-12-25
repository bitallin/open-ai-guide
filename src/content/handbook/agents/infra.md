---
uid: agt.infra
kind: branch
title: Agent Infrastructure
description: 从沙箱隔离、工作区与版本、队列租约与配额、状态与事件日志、追踪审计与成本，到工具网关、多租户弹性、供应链安全与平台运维，建立把 Agent 任务变成可隔离、可调度、可观测平台的系统知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

把单个 Agent 放到一台开发机上跑通，与把它变成**可运营的平台**，是两件事。一个 Agent 任务会执行不可信代码、读写文件、调用外部工具、消耗模型 token、跨越数分钟到数小时、并在任意时刻因超时或崩溃中断。当几十个租户、成百上千个任务共享同一套算力与模型配额时，平台必须回答：**如何在共享基础设施上隔离不可信执行、让每次任务拥有可回滚的工作区、用队列与租约调度并发执行、把状态与事件持久化以便恢复与审计、用追踪与成本归因解释系统行为、在工具与凭据层执行最小权限、并在故障与变更中守住服务等级？** 本方向负责回答这些问题。

可以用一个统一的视角理解本方向：Agent 平台是一个**面向不可信、有状态、长时任务的执行系统**。它同时受四条约束挤压：

- **隔离强度 vs 启动性能与密度**：共享内核容器启动快、密度高，但内核漏洞即逃逸面；microVM 与用户态内核提供更强隔离，却付出内存、启动延迟与兼容性成本。
- **执行持久性 vs 副作用一致性**：长任务需要检查点与恢复，但外部工具的写操作可能"发出后结果未知"；没有幂等键、事件日志与对账，恢复会制造重复副作用。
- **可观测性 vs 隐私与成本**：追踪、审计与成本归因要求记录模型输入输出、工具参数与产物，其中可能包含个人数据与密钥；记录越细，合规与存储负担越重。
- **多租户弹性 vs 公平与安全**：共享池提高利用率，却引入噪声邻居、配额争用、跨租户数据泄露与侧信道；专属池安全但成本高、弹性差。

本方向只讲 Agent 平台侧的隔离、调度、状态、可观测、安全与部署理论，不展开模型服务本身的推理引擎与 KV 缓存（属于 [大模型推理系统](branch:sys.inf)）。单任务的循环、工具与恢复语义属于 [Agent Harness](branch:agt.harness)；多智能体平台化与协议属于 [Multi-Agent 与自主学习](branch:agt.multi)；安全攻防与治理理论属于 [评估、安全与研究](branch:ev.safe)。

## 知识树：九个模块的分工与依赖

本方向由九个主题、三十九个知识单元构成，覆盖"隔离执行 → 工作区与调度 → 状态与可观测 → 工具与安全 → 多租户与运维"五层；其中执行状态快照、持久执行引擎与工具供应链三个单元承接 2024–2026 的机制进展：

<figure class="theory-figure">
<svg viewBox="0 0 760 300" role="img" aria-labelledby="infra-map-title infra-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="infra-map-title">Agent Infrastructure 九个模块的结构</title>
<desc id="infra-map-desc">底层是运行时沙箱、工作区与安全供应链；中层是队列租约调度、持久化状态、可观测与工具网关；上层是多租户弹性与平台部署运维。</desc>
<defs><marker id="infra-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="12" width="176" height="54" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="36" font-weight="700">1 沙箱与执行环境</text>
<text x="20" y="53" font-size="10" fill="#586779">namespace · cgroup · microVM</text>
<rect x="196" y="12" width="176" height="54" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="208" y="36" font-weight="700">2 文件系统与工作区</text>
<text x="208" y="53" font-size="10" fill="#586779">overlay · 快照 · worktree</text>
<rect x="384" y="12" width="176" height="54" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="396" y="36" font-weight="700">3 供应链与网络隔离</text>
<text x="396" y="53" font-size="10" fill="#586779">SBOM · 密钥 · NetworkPolicy</text>
<rect x="572" y="12" width="180" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="584" y="36" font-weight="700">4 队列、租约与配额</text>
<text x="584" y="53" font-size="10" fill="#586779">lease · fencing · 限流</text>
<rect x="8" y="90" width="176" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="20" y="114" font-weight="700">5 状态与事件日志</text>
<text x="20" y="131" font-size="10" fill="#586779">run/task/step · 事件溯源</text>
<rect x="196" y="90" width="176" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="114" font-weight="700">6 追踪、审计与成本</text>
<text x="208" y="131" font-size="10" fill="#586779">trace · OTel GenAI · 归因</text>
<rect x="384" y="90" width="176" height="54" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="114" font-weight="700">7 工具注册与网关</text>
<text x="396" y="131" font-size="10" fill="#586779">registry · MCP gateway · 凭证</text>
<rect x="572" y="90" width="180" height="54" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="584" y="114" font-weight="700">8 多租户与弹性</text>
<text x="584" y="131" font-size="10" fill="#586779">tenancy · autoscaling · 容量</text>
<rect x="190" y="166" width="380" height="54" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="204" y="190" font-weight="700">9 平台部署与运维</text>
<text x="204" y="207" font-size="10" fill="#586779">SLI/SLO · 灰度回滚 · 灾备 · 值班与事故响应</text>
<rect x="60" y="240" width="640" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="78" y="257" font-size="10" fill="#586779">贯穿约束：隔离边界 · 幂等与对账 · 租户与配额 · 审计可追溯 · 成本可归因 · 变更可回滚</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#infra-map-arr)">
<path d="M96 66 V88"/><path d="M284 66 V88"/><path d="M662 66 V88"/><path d="M472 144 V164"/><path d="M284 144 V156 H380 V164"/><path d="M662 144 V156 H570 V164"/>
</g>
</svg>
<figcaption>图 1：沙箱、工作区与安全构成隔离底座；调度、状态、可观测与工具网关支撑单任务执行；多租户与平台运维把执行扩展到共享集群。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [沙箱、容器与执行环境](topic:agt.infra.runtime) | 如何在共享宿主上安全执行不可信 Agent 代码？ | namespace/cgroup/seccomp、容器与 microVM、用户态内核 gVisor、运行时加固、执行状态快照/恢复与 fork；任务层权限语义归 [权限、审批与安全边界](topic:agt.harness.permissions) |
| [文件系统、工作区与版本](topic:agt.infra.workspace) | 每个任务如何拥有可回滚、可审计的工作区？ | overlayfs 分层、快照与回滚、git worktree 隔离、临时目录与配额回收 |
| [队列、租约、并发与配额](topic:agt.infra.scheduling) | 任务如何被可靠地分派、抢占与限流？ | 队列与租约语义、fencing token 与脑裂、worker pool/取消、配额与公平共享 |
| [状态存储与事件日志](topic:agt.infra.persistence) | 运行状态如何持久化、恢复与重放？ | run/task/step 数据模型、事件溯源、检查点与幂等键、一致性边界与恢复、持久执行引擎与确定性重放；单任务检查点语义在 [持久化、幂等与故障恢复](topic:agt.harness.recovery) |
| [追踪、审计与成本](topic:agt.infra.observability) | 如何解释一次运行发生了什么、花了多少？ | 分布式追踪与 span 建模、OTel GenAI 语义约定、审计与脱敏、token 成本归因与预算 |
| [工具注册中心与权限网关](topic:agt.infra.tools) | 如何集中管理工具目录、凭据与调用策略？ | 注册表与 schema 版本、MCP 网关、OAuth token exchange 凭证代理、策略即代码 |
| [多租户与弹性扩缩容](topic:agt.infra.scaling) | 共享集群如何隔离租户并跟随负载伸缩？ | 租户/项目/命名空间、弹性与冷启动、会话亲和、容量与排队规划 |
| [供应链、密钥与网络隔离](topic:agt.infra.security) | 平台依赖、凭据与网络如何防护？ | 镜像摘要与 SBOM、密钥管理与注入、网络策略与出网、运行时威胁模型、工具与 MCP 服务器供应链信任 |
| [平台部署与运维](topic:agt.infra.deployment) | 平台如何稳定发布、容灾与运营？ | SLI/SLO 与错误预算、灰度/蓝绿与回滚、RPO/RTO 与演练、变更/值班/事故响应 |

## 在技术演进主线中的位置

本方向的演进不是"从容器到 Kubernetes"的简单线性史，而是隔离、调度、持久化与可观测四条技术线在 Agent 负载下重新组合的历史。完整演进见 [Agent Infra 演进主线](story:agt.infra)。

**第一阶段：进程隔离到容器（1970s–2013）。** Unix 的 chroot、namespace 与 cgroup 逐步把"隔离"从机器级下沉到进程级；LXC/Docker 把镜像、只读层与可写层封装成可复现的执行单元。隔离原语提供了文件系统、PID、网络与资源限制的基础，但共享内核意味着内核漏洞即逃逸面。

**第二阶段：microVM 与用户态内核（2018–2022）。** 无服务器场景要求"VM 级隔离 + 容器级启动速度"：Firecracker（[Firecracker](source:firecracker-nsdi20)，同行评议 NSDI 2020）用精简设备模型与 Rust 实现 microVM，论文报告约 125 ms 启动；Kata Containers 把轻量虚拟机包装成 OCI 运行时；gVisor（[gVisor 文档](source:gvisor-docs)，官方文档）把系统调用接口的相当部分实现在用户态 Sentry，减少暴露给宿主内核的攻击面，代价是兼容性与上下文切换开销。NIST SP 800-190（[容器安全指南](source:nist-container-guide)，标准）把镜像、编排与运行时威胁整理为加固清单。

**第三阶段：编排、持久执行与可观测（2015–2023）。** Kubernetes 把声明式 API、控制器对账循环（[Kubernetes Controllers](source:k8s-controllers)）与 NetworkPolicy 变成事实标准；Temporal 等持久执行引擎（[Temporal 文档](source:temporal-docs)）把工作流历史与重试语义做成平台能力；Stripe 的幂等键实践（[Stripe Idempotent Requests](source:stripe-idempotent)）成为写操作安全重试的范本；事件溯源（[Fowler](source:fowler-eventsourcing)）、WAL（[SQLite WAL](source:sqlite-wal)）与分布式锁的 fencing token（[Kleppmann](source:kleppmann-locking)）提供了状态持久化与一致性边界的基础。OpenTelemetry 与 W3C Trace Context（[W3C Trace Context](source:w3c-trace-context)）统一了跨服务追踪的传播格式。

**第四阶段：Agent 负载带来的重构（2024–2026）。** Agent 任务把每一层都推到极限：不可信网页与文档驱动提示注入，使"每次任务一个可丢弃沙箱"成为默认；长任务跨小时运行，催生 overlayfs 每会话工作区、快照回滚与 git worktree 隔离（[overlayfs 文档](source:overlayfs-docs)、[git-worktree 文档](source:git-worktree)）；工具协议标准化后，平台需要 MCP 网关、工具注册中心与凭证代理（[MCP 规范](source:mcp-spec)、[OAuth Token Exchange](source:rfc8693)、[OPA 文档](source:opa-docs)）；OpenTelemetry 的 GenAI 语义约定（[OTel GenAI](source:otel-genai)）为模型请求、token 用量与工具调用提供统一属性；Anthropic 的长时 harness 工程报告（[Effective harnesses](source:anthropic-long-harness)，工程博客）总结了跨上下文窗口的状态与交接经验。与此同时，MCP 故障注入研究（[MCP Faults](source:mcp-faults-2026)，预印本）显示模型规模不能替代故障容忍设计，活锁研究（[Livelock](source:livelock-2026)，预印本）提醒委托链会制造新的活性失败。

**第五阶段：多租户平台与治理（2025–2026）。** 平台从"跑起来"走向"可运营"：多租户配额与公平共享、冷启动下的弹性伸缩、会话亲和与有状态调度、SLI/SLO 与错误预算、金丝雀/蓝绿发布（[Argo Rollouts](source:argo-rollouts)）、供应链来源证明（[SLSA](source:slsa)）与灾备演练成为必答题。Agent 场景还要求把"系统错误"与"任务本身失败"分开计量，避免把模型能力问题计入基础设施 SLO。

贯穿演进的两个张力：**更强隔离必然付出启动、内存与兼容性成本**，因此没有一种沙箱适合所有任务，平台要按风险与时长分层；**持久化与副作用一致性是一枚硬币的两面**，检查点与事件日志让任务可恢复，但没有幂等、对账与租约 fencing，恢复本身就会制造新的不一致。

## 先修、关联与岗位路线

硬先修是 [操作系统、内存与并发](topic:fnd.eng.os)（进程、虚拟内存、系统调用与隔离原语）、[网络、数据库与分布式基础](topic:fnd.eng.networks)（TCP/HTTP、事务、复制与一致性）与 [集合通信与重叠](topic:sys.train.communication) 的分布式系统视角（由 [集群调度、容错与检查点](topic:sys.train.cluster) 与 [大模型推理系统](branch:sys.inf) 提供具体系统实例）；[沙箱、容器与执行环境](topic:agt.infra.runtime) 与 [队列、租约、并发与配额](topic:agt.infra.scheduling) 分别需要操作系统与分布式协议基础。本方向不要求会写内核或调度器，但要能读懂隔离边界、恢复语义与一致性窗口。

与相邻领域的边界与关联：

- **系统领域**：模型推理服务的 KV 缓存、批处理与分布式部署属于 [大模型推理系统](branch:sys.inf)；训练集群的并行、检查点与容错属于 [大模型训练系统](branch:sys.train)。本方向只处理 Agent **任务执行**的基础设施，不重复模型服务细节。
- **Harness 领域**：单任务的循环、工具、上下文、权限语义、幂等键设计与恢复逻辑归 [Agent Harness](branch:agt.harness)；infra 提供容器、文件系统、队列、状态存储与网关等原语，并由 harness 调用。
- **安全与评测**：安全攻防、对齐与治理理论属于 [安全、对齐与可解释性](branch:ev.safe) 与 [评估、安全与研究](branch:ev.eval)；本方向讨论平台侧威胁模型与防护手段，不重复攻击理论。
- **平台与框架**：多 Agent 框架（LangGraph、AutoGen、CrewAI、AgentScope）属于 [多 Agent 框架](topic:agt.multi.frameworks)；本方向讨论这些框架所依赖的运行时与部署形态。

岗位路径上，本方向是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的核心栈（运行时、工作区、安全、harness 集成、服务基础、状态/调度/可观测/部署），也是 **AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）在 Agent 负载方向上的延伸，以及 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的进阶（持久化、可观测、多租户）。本方向不覆盖模型推理引擎内部，但要求 Infra 工程师能读懂推理服务的容量与可靠性指标，以做任务级容量规划。

## 学习路线与学习成果

**路线 A：首次系统学习（隔离 → 工作区 → 调度 → 状态 → 可观测 → 工具 → 租户 → 安全 → 运维）。** 先读 [沙箱、容器与执行环境](topic:agt.infra.runtime) 与 [文件系统、工作区与版本](topic:agt.infra.workspace)，建立隔离与工作区的物理图像；再读 [队列、租约、并发与配额](topic:agt.infra.scheduling) 与 [状态存储与事件日志](topic:agt.infra.persistence)，理解任务如何被可靠交付与持久化；接着读 [追踪、审计与成本](topic:agt.infra.observability) 与 [工具注册中心与权限网关](topic:agt.infra.tools)，把运行变得可解释、可控制；随后读 [多租户与弹性扩缩容](topic:agt.infra.scaling) 与 [供应链、密钥与网络隔离](topic:agt.infra.security)，扩展到平台安全；最后读 [平台部署与运维](topic:agt.infra.deployment)，用 SLO 与发布/灾备收束。

**路线 B：按故障与性能问题切入。** 任务相互影响或数据越界 → 先查 [沙箱、容器与执行环境](topic:agt.infra.runtime) 的隔离原语与 [供应链、密钥与网络隔离](topic:agt.infra.security) 的网络策略；重复副作用或恢复后状态不一致 → 查 [持久化、幂等与故障恢复](topic:agt.harness.recovery) 与 [状态存储与事件日志](topic:agt.infra.persistence) 的幂等键、事件日志与对账；任务积压或脑裂 → 查 [队列、租约、并发与配额](topic:agt.infra.scheduling) 的租约、fencing 与配额；成本失控 → 查 [追踪、审计与成本](topic:agt.infra.observability) 的归因与预算；冷启动慢 → 查 [多租户与弹性扩缩容](topic:agt.infra.scaling) 的预热池与快照恢复。

**路线 C：平台设计与评审路线。** 任意给出一个 Agent 产品，追问：沙箱属于哪一层隔离？工作区如何快照与回滚？任务如何被租约与幂等保护？状态存储的一致性边界是什么？trace 与审计如何脱敏、如何归因到租户？工具与凭据如何最小化？发布与灾备如何验证？每个问题都要落到可观察指标、失败模式与成本数字，而不是"我们用了 Kubernetes"。

完成本方向学习后，应形成五类可观察能力：① **隔离与沙箱**——解释容器、microVM 与用户态内核的隔离边界、启动开销与适用风险等级，设计最小权限运行时；② **调度与恢复**——用租约、fencing、幂等键与事件日志设计可恢复的任务执行，推导队列等待与容量；③ **可观测与成本**——设计 trace/span 模型、审计与脱敏、token 与工具成本归因并能复算单位任务成本；④ **工具与身份**——设计工具注册表、MCP 网关、短期凭证与策略判定，说明最小权限与审计证据；⑤ **平台运维**——定义 SLI/SLO 与错误预算，设计灰度、回滚、灾备演练与事故响应流程。

## 研究前沿与开放问题

当前前沿集中在五组问题，相关证据与争议见各主题的"前沿与开放问题"与 [演进主线](story:agt.infra)：

1. **隔离强度、启动性能与成本的三角**：Firecracker 的 microVM 方案与 gVisor 的用户态内核代表两条路线（[Firecracker](source:firecracker-nsdi20)、[gVisor](source:gvisor-docs)）；快照恢复、预热池与内存去重持续降低冷启动。开放问题：在同一任务集与成本预算下，不同隔离方案的强度、P95 启动延迟与单任务成本如何可复现比较？跨租户侧信道与租户间资源计量作弊如何防御？
2. **长时任务的状态迁移与可验证恢复**：事件日志、检查点与幂等键是当前主流（[Temporal](source:temporal-docs)、[Stripe Idempotency](source:stripe-idempotent)）；MCP 故障注入研究表明模型能力不能替代故障容忍设计（[MCP Faults](source:mcp-faults-2026)，预印本），活锁研究揭示委托链的活性失败（[Livelock](source:livelock-2026)，预印本）。开放问题：如何为生产规模 Agent 任务给出重复副作用的可验证上界？小时级任务的沙箱状态如何迁移、快照与审计而不漂移？
3. **工具与模型供应链安全**：MCP 把外部服务接入模型上下文，也扩展了提示注入、工具投毒与越权调用的攻击面（[MCP 规范](source:mcp-spec)、[MCP Security Survey](source:mcp-security-survey-2025)）；SLSA 与 SBOM 提供构建来源与依赖可追溯性（[SLSA](source:slsa)），但在动态工具注册与模型适配器场景仍不完整。开放问题：如何把工具描述与模型上下文当作供应链工件做签名、版本与撤回？如何在网关层实现可组合的能力控制而不显著损害任务完成率？
4. **成本归因与可观测性标准化**：OpenTelemetry GenAI 语义约定（[OTel GenAI](source:otel-genai)）与 W3C trace context（[W3C Trace Context](source:w3c-trace-context)）为跨厂商追踪提供基础；但多工具、多模型、子代理与缓存命中使成本归因复杂。开放问题：如何把 token、工具、沙箱与子代理成本精确归因到租户/任务并与账单一致？trace 中包含敏感内容时如何做脱敏与采样而不丢失可调试性？
5. **多租户弹性、会话亲和与容量**：排队论与利特尔法则给出容量估算，但 Agent 任务时长重尾、外部工具抖动大，均值模型常失效；会话亲和提高命中率却降低弹性。开放问题：如何在重尾任务下用实测分位数做容量规划与准入控制？如何在保持公平共享的同时防止噪声租户影响长任务 SLA？

其他开放问题包括：可验证计算与机密计算在 Agent 沙箱中的应用；边缘/混合部署下的策略一致性与数据主权；平台级评测（trace 重放、回归与事故复盘）的标准化；以及"平台变更（运行时、调度器、模型配置）"如何像软件依赖一样做可复现的回归验证。上述问题在 2026 年仍无统一答案，正文会条件化呈现证据来源，不把单一预印本或厂商宣称写成定论。
