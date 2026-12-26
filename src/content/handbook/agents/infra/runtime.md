---
uid: agt.infra.runtime
kind: topic
title: 沙箱、容器与执行环境
description: 从隔离原语、容器与 microVM、用户态内核，到运行时加固与执行状态快照，建立为不可信 Agent 代码选择与运营执行环境的系统视角。
reviewed: "2026-12-26"
status: published
---

## 模块问题与学习目标

当 Agent 从"在开发者本机跑一个脚本"走向"为多租户执行不可信代码"时，最先暴露的不是模型能力，而是执行环境：模型生成的代码可能读宿主文件、耗尽内存、发起内网请求、挂载宿主 socket，或者只是写坏一个共享工作区；任务可能只持续几百毫秒，也可能跨小时运行；同一台宿主上可能同时有几十个租户的沙箱。平台必须在**隔离强度、启动延迟、内存密度、系统调用兼容性与运维复杂度**之间做选择，并回答：用什么边界运行不可信代码？边界失效时损害能被限制到什么范围？如何让短任务也负担得起强隔离？如何把配置、镜像、快照与租户身份管住？

本主题是 [Agent Infra](branch:agt.infra) 方向的第一站，聚焦"执行环境"这一层：Linux namespace、cgroup 与 seccomp 如何构成隔离底座；Docker/OCI 容器、Firecracker 等 microVM 与 Kata 如何在共享内核与独立内核之间取舍；gVisor 如何用用户态 Sentry 拦截系统调用；运行时如何通过非 root、只读根、capability 裁剪、超时强杀与基线扫描加固；执行状态快照、恢复与 fork 如何把冷启动压到毫秒级并支撑预热池；以及托管执行环境如何把会话、环境与自托管数据面契约组织起来。学完本主题，你应能：

1. 解释 namespace、cgroup 与 seccomp 各自限制什么、如何叠加，并能手算 CPU 配额、内存 OOM 条件、宿主容量与过滤覆盖率。
2. 比较容器、microVM、Kata 与用户态内核的隔离边界、启动开销、内存密度与兼容性，按任务风险给出有条件的选型。
3. 解释 gVisor 的 Sentry/Gofer/runsc 架构与平台层（systrap 默认、KVM，历史 ptrace）的拦截开销，设计应用兼容性测试并评估 Checkpoint/Restore 限制。
4. 给出可执行的运行时加固基线（非 root、只读根、capability 白名单、禁止宿主 socket、超时强杀、来源验证），并计算孤儿沙箱与配置漂移账本。
5. 解释 Firecracker/gVisor 快照的组成、full/diff、UFFD/SharedMemfd、克隆唯一性与跨节点兼容性，评估预热池与 CoW 内存放大的成本与泄露风险。
6. 解释托管执行环境中 Agent、Environment、Session、Events 的契约与自托管 worker 边界，区分托管便利与迁出/自持控制面所需承担的责任。

## 知识树：六个单元的分工

<figure class="theory-figure">
<svg viewBox="0 0 900 250" role="img" aria-labelledby="runtime-map-title runtime-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="runtime-map-title">沙箱、容器与执行环境六个单元</title>
<desc id="runtime-map-desc">从左到右依次是隔离原语、容器与 microVM、用户态内核、运行时加固、执行状态快照、托管执行环境；隔离原语是底座，加固贯穿各层，快照与托管环境依赖容器/用户态内核的执行状态与租户唯一性。</desc>
<defs><marker id="runtime-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="18" width="138" height="72" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="16" y="42" font-weight="700">1 隔离原语</text>
<text x="16" y="60" font-size="9" fill="#586779">namespace · cgroup</text>
<text x="16" y="74" font-size="9" fill="#586779">seccomp · capability</text>
<rect x="156" y="18" width="138" height="72" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="166" y="42" font-weight="700">2 容器与 microVM</text>
<text x="166" y="60" font-size="9" fill="#586779">共享内核 vs 独立内核</text>
<text x="166" y="74" font-size="9" fill="#586779">Firecracker · Kata</text>
<rect x="306" y="18" width="138" height="72" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="316" y="42" font-weight="700">3 用户态内核</text>
<text x="316" y="60" font-size="9" fill="#586779">Sentry · Gofer · runsc</text>
<text x="316" y="74" font-size="9" fill="#586779">systrap / KVM · 兼容性</text>
<rect x="456" y="18" width="138" height="72" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="466" y="42" font-weight="700">4 运行时加固</text>
<text x="466" y="60" font-size="9" fill="#586779">非 root · 只读根 · 基线</text>
<text x="466" y="74" font-size="9" fill="#586779">超时强杀 · 来源验证</text>
<rect x="606" y="18" width="138" height="72" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="616" y="42" font-weight="700">5 快照与恢复</text>
<text x="616" y="60" font-size="9" fill="#586779">full/diff · UFFD</text>
<text x="616" y="74" font-size="9" fill="#586779">克隆 · 预热池 · CoW</text>
<rect x="756" y="18" width="138" height="72" rx="8" fill="#eef6f4" stroke="#2f6f4e" stroke-width="1.5"/>
<text x="766" y="42" font-weight="700">6 托管执行环境</text>
<text x="766" y="60" font-size="9" fill="#586779">Agent/Environment/Session</text>
<text x="766" y="74" font-size="9" fill="#586779">Events · 自托管 worker</text>
<rect x="6" y="120" width="888" height="30" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="139" font-size="10" fill="#586779">共享内核：容器 / 用户态内核　←── 隔离强度与兼容性权衡 ──→　独立内核：microVM / Kata</text>
<rect x="6" y="164" width="888" height="30" rx="7" fill="#fff7ea" stroke="#b57b22"/>
<text x="20" y="183" font-size="10" fill="#586779">贯穿约束：最小权限与只读根 · 资源上限与超时 · 配置/镜像/快照来源可信 · 租户唯一与可审计</text>
<rect x="6" y="208" width="888" height="30" rx="7" fill="#eef6f4" stroke="#057465"/>
<text x="20" y="227" font-size="10" fill="#586779">依赖关系：1 是底座；2 与 3 是两条隔离路线；4 贯穿 1–6；5 依赖 2/3 的执行状态；6 定义会话/环境契约并可接到 2–5 的数据面</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#runtime-map-arr)">
<path d="M144 54 H154"/><path d="M294 54 H304"/><path d="M444 54 H454"/><path d="M594 54 H604"/><path d="M744 54 H754"/>
</g>
</svg>
<figcaption>图 1：六个单元从隔离原语出发，比较容器、microVM 与用户态内核两条路线，再由运行时加固贯穿各层，用执行状态快照与预热池解决冷启动，并由托管执行环境统一会话、环境与自托管数据面的契约。</figcaption>
</figure>

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [隔离原语：namespace、cgroup 与 seccomp](unit:agt.infra.runtime.isolation-primitives) | 视图、资源与系统调用分别如何限制？namespace 为何不是安全边界？ | 不展开容器引擎、microVM 与加固配置 |
| 2 | [容器与 microVM：安全边界与启动开销](unit:agt.infra.runtime.container-vs-vm) | 共享内核容器与独立内核 microVM/Kata 如何取舍？启动与密度账本怎么算？ | 不展开 gVisor 内部机制与快照实现 |
| 3 | [用户态内核：gVisor 的拦截模型](unit:agt.infra.runtime.userspace-kernel) | Sentry/Gofer/runsc 如何拦截 syscall？systrap/KVM 开销与兼容性边界在哪？ | 不重复 microVM 启动账本与快照安全 |
| 4 | [运行时加固与权限收缩](unit:agt.infra.runtime.hardening) | 哪些配置会把一次调用变成宿主 root？如何加固、回收与防漂移？ | 不展开工作区 overlay 与密钥/网络细节 |
| 5 | [执行状态快照、恢复与 fork](unit:agt.infra.runtime.snapshot-restore) | 快照保存什么？full/diff、UFFD、克隆唯一性与预热池如何权衡？ | 不重复文件系统回滚与扩缩容策略 |
| 6 | [托管执行环境：会话、环境与自托管数据面](unit:agt.infra.runtime.managed-environments) | Agent/Environment/Session/Events 如何映射到沙箱与数据面？托管与自托管边界、幂等与迁移成本怎么算？ | 不重复隔离引擎实现、调度公平、持久执行重放与网络/凭证细节 |

单元 1 是入口，为 2、3、4 提供原语；单元 2 与 3 是两条隔离路线，需要对比阅读；单元 4 的控制项贯穿所有单元，建议在读完 2、3 后读，以便理解"配置在哪个边界上生效"；单元 5 依赖 2 的 microVM 启动账本、3 的 gVisor Checkpoint/Restore 与 4 的租户唯一性，放在最后。

## 在技术演进主线中的位置

在 [Agent Infra 演进主线](story:agt.infra) 中，本主题对应"问题背景—理论基础—核心瓶颈—技术突破"的前半段。**问题背景**：早期 Agent 系统直接在开发者本机起 shell、挂载宿主目录、复用长期凭证；任务之间互相干扰，失败后难以恢复，也无法隔离恶意代码。**理论基础**：操作系统提供 namespace、cgroup、seccomp 与虚拟化原语，回答了"如何划定隔离边界、如何限制资源与系统调用"。**早期方法**：Docker/OCI 容器把镜像、namespace 与 cgroup 组合起来，让云端执行 Agent 变得可行，但容器共享宿主内核，工作区长期复用会污染，任务重复执行与磁盘泄漏靠人工清理。**核心瓶颈**：多租户并发后，共享内核逃逸、资源耗尽、凭证泄露与配置漂移成为主要事故来源；单纯"开个容器"无法给出可度量的安全边界。

**技术突破**来自多条路线的组合：Firecracker 用 KVM + 极简设备模型实现"VM 级隔离 + 快速启动"，NSDI 2020 论文报告约 125 ms 启动与低于 5 MiB 的 VMM 内存开销（[Firecracker](source:firecracker-nsdi20)，2020，同行评议）；Kata Containers 把轻量 VM 包装成 OCI 运行时（[Kata Containers](source:kata-containers)，2026，项目文档）；gVisor 把系统调用接口的相当部分移到用户态 Sentry（[gVisor 文档](source:gvisor-docs)，2026，官方文档）；运行时加固与基线扫描把配置、超时、回收与来源验证变成平台能力（[NIST 容器安全指南](source:nist-container-guide)，2017，技术报告；[Docker Engine Security](source:docker-security)，2026，官方文档）；快照/恢复与预热池则把冷启动压到毫秒级（[Firecracker Snapshotting](source:firecracker-snapshot-docs)，2026-12-25 访问，官方文档）。**方法分化**：轻量容器与用户态内核追求密度和兼容性，microVM 与 Kata 追求强隔离，托管沙箱平台（[E2B](source:e2b-docs)、[Daytona](source:daytona-docs)，2026，官方文档）把隔离、模板、快照与配额封装成服务；没有一种方案在所有维度上占优。**当前主流**：平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，并以默认拒绝网络、最小权限与审计构成安全基线。**前沿探索**则包括 2026 年对 AI 代码沙箱的引擎级安全测量（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，2026，预印本）与基于 ARM CCA 的机密容器（[Shielded but Lightweight](source:shielded-containers-2026)，2026，预印本）。

这条演进线的主轴不是"容器替代虚拟机"，而是**隔离强度、启动性能、兼容性与维护成本四者的持续再平衡**：microVM 降低了 VM 启动成本，快照降低了恢复成本，gVisor 提供了介于容器与 VM 之间的软件隔离，加固与来源验证则把"边界是否有效"变成可审计的工程问题。

## 先修、关联与岗位路线

硬先修是 [操作系统、内存与并发](topic:fnd.eng.os)：进程与地址空间、虚拟内存与页表、系统调用、权限与上下文切换；本主题的 namespace、cgroup、seccomp、页表与调度都建立在这些概念上。建议同时了解 [网络、数据库与分布式基础](topic:fnd.eng.networks) 中 TCP/连接与超时的概念，因为网络命名空间、快照后的连接重建与出站策略都会用到。

关联与分工：

- **权限与安全边界（Harness 层）**：[权限、审批与安全边界](topic:agt.harness.permissions) 与 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) 讨论 harness 策略"允许做什么"、审批与提示注入；本主题讨论 infra 沙箱"即使越权能碰到什么"。两者是纵深防御，不能互相替代。
- **工作区与文件系统**：[文件系统、工作区与版本](topic:agt.infra.workspace) 的 overlay 分层、工作区快照与回滚；本主题的 [执行状态快照](unit:agt.infra.runtime.snapshot-restore) 只讲执行状态，文件系统快照与卷回滚见 [检查点、快照与回滚](unit:agt.infra.workspace.snapshot-rollback)。
- **供应链、密钥与网络**：[供应链、密钥与网络隔离](topic:agt.infra.security) 展开镜像/SBOM/SLSA、密钥注入与网络策略；本主题的 [运行时加固](unit:agt.infra.runtime.hardening) 只给出运行时基线，不重复供应链与密钥管理的完整流程。
- **弹性与冷启动**：[多租户与弹性扩缩容](topic:agt.infra.scaling) 与 [弹性扩缩容与冷启动控制](unit:agt.infra.scaling.autoscaling) 讨论预热池策略、缩容与容量规划；本主题只讲快照/恢复机制与 CoW 内存放大，策略层面归 scaling。
- **模型服务**：模型推理的 GPU 调度、KV 缓存与批处理属于 [大模型推理系统](branch:sys.inf)，不在本主题范围。

岗位路线上，本主题是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段"运行时、工作区与安全"的第一站，也是 **AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）在 Agent 负载方向上的延伸，以及 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）理解沙箱边界的先修。岗位要求不是"会背容器命令"，而是能选择隔离形态、设计加固与回收、评估快照/预热池的成本与风险，并用指标与审计证明边界有效。

## 学习路线与学习成果

**路线 A（首次系统学习）：1 → 2 → 3 → 4 → 5 → 6。** 先读 [隔离原语](unit:agt.infra.runtime.isolation-primitives)，手算 CPU/内存/UID/过滤账本；再读 [容器与 microVM](unit:agt.infra.runtime.container-vs-vm)，建立"共享内核 vs 独立内核"的选型框架；接着读 [用户态内核](unit:agt.infra.runtime.userspace-kernel)，理解 gVisor 的折中与兼容性；然后读 [运行时加固](unit:agt.infra.runtime.hardening)，把配置、回收与漂移账本补齐；接着读 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)，把冷启动、克隆与预热池接上；最后读 [托管执行环境](unit:agt.infra.runtime.managed-environments)，把会话/环境/事件契约与托管或自托管数据面边界接上。

**路线 B（按故障诊断）：** 容器内能读宿主文件或看到宿主进程 → 查 [隔离原语](unit:agt.infra.runtime.isolation-primitives) 的 mount/PID namespace、`/proc` 重挂载与宿主挂载，再查 [运行时加固](unit:agt.infra.runtime.hardening) 的非 root、capability 与宿主 socket；任务越权或数据外泄 → 查 [运行时加固](unit:agt.infra.runtime.hardening) 的网络/凭据/基线，以及 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) 的策略与数据流；短任务启动慢或吞吐低 → 查 [容器与 microVM](unit:agt.infra.runtime.container-vs-vm) 的启动开销与 [执行状态快照](unit:agt.infra.runtime.snapshot-restore) 的预热池/CoW；应用在 gVisor 下报 `ENOSYS` 或性能退化 → 查 [用户态内核](unit:agt.infra.runtime.userspace-kernel) 的兼容性矩阵与平台层；内存 OOM 或成本失控 → 查 cgroup 限额、超时与孤儿回收账本。

**路线 C（设计与评审）：** 给定一个 Agent 产品，依次追问：沙箱属于哪一层隔离？应用 syscall 是否直达宿主内核？默认用户、capability、根文件系统、挂载与网络是什么？超时、pids/内存/CPU 限额与强制回收如何做？镜像/工具来源如何验证？快照/预热池如何加密、重置标识与隔离租户？每个问题都要落到可观察指标、失败模式与手算数字，而不是"我们用了容器/Kubernetes"。

完成本主题后，应形成四类可观察能力：① **隔离原语与账本**——解释 namespace/cgroup/seccomp 的边界，手算 CPU 配额、OOM 判据、宿主容量与过滤覆盖；② **隔离选型**——在容器、microVM、Kata 与用户态内核之间按风险、启动、密度与兼容性做有条件的比较，引用 Firecracker 数字时注明 NSDI'20 与配置；③ **加固与运维**——给出非 root、只读根、capability 白名单、禁止宿主 socket、超时强杀、基线扫描与来源验证的可执行基线，并计算孤儿与漂移暴露；④ **快照与预热池**——解释 full/diff、UFFD/SharedMemfd、克隆唯一性、跨节点兼容性与 CoW 内存放大，能设计快照加密、标识重置、配额与回收流程。

## 研究前沿与开放问题

本主题的前沿集中在三组带条件的证据：

1. **引擎级安全测量（预印本）**：[AI Code Sandboxes](source:ai-code-sandboxes-2026)（arXiv 2026-06-07，预印本）从宿主攻击面、信息泄露、可叠加性、CVE 历史、补丁节奏与 fuzzing 六个维度比较五款 AI 代码沙箱。它说明单一隔离标签不足以选型，CVE 历史与补丁节奏可与隔离架构同等重要；但该工作是预印本，产品与版本有限、测量时间敏感，不能把排序当作长期结论。开放问题：如何建立可复现的逃逸/横向移动基准与补丁节奏指标？如何度量可叠加性的真实增益？
2. **机密容器与硬件信任根（预印本）**：[Shielded but Lightweight](source:shielded-containers-2026)（arXiv 2026-05-25，预印本）在 ARM CCA 上构建轻量机密容器运行时 Fasco，把信任根移到硬件。它回应"宿主操作系统不可信"的场景，但性能、远程证明、密钥释放与镜像/工具链改造成本仍是开放问题；机密快照与跨节点恢复的语义也缺少标准。
3. **快照恢复与预热池的生产化（官方文档）**：[Firecracker Snapshotting](source:firecracker-snapshot-docs)（2026-12-25 访问）与 [gVisor Checkpoint/Restore](source:gvisor-checkpoint-restore)（2026-12-25 访问）描述了 full/diff、UFFD/SharedMemfd、VMGenID/vsock、压缩/零页排除、后台恢复及 Docker 网络/时钟限制；[Daytona](source:daytona-docs) 等托管平台把快照与预热池产品化。开放问题：快照克隆的跨租户泄露边界、共享 CoW 页的内存放大与失效清理缺少标准测试；如何度量 P95 恢复延迟与隔离保证？
4. **官方文档与历史基线**：[gVisor 文档](source:gvisor-docs)（2026）提供 Sentry/runsc 的架构、平台默认（systrap）与兼容性边界；[Firecracker](source:firecracker-nsdi20)（NSDI 2020，同行评议）提供 125 ms/<5 MiB 的特定配置数据；[NIST 容器安全指南](source:nist-container-guide)（2017，技术报告）提供威胁清单；[Docker Engine Security](source:docker-security)（2026）描述 daemon 与隔离威胁模型。这些来源的证据类型不同（官方文档、同行评议、技术报告），使用时必须区分规范、历史基准与厂商/预印本宣称。

总体开放问题：在同一任务集与预算下，容器、microVM、Kata 与用户态内核的隔离强度、P95 启动延迟与单任务成本如何可复现比较？快照克隆如何证明没有跨租户数据/密钥泄露？如何把 CVE 历史、补丁节奏与 fuzzing 纳入持续准入与调度？如何在异构 CPU/内核/运行时集群中管理快照兼容性？以及如何让运行时加固、来源验证与 harness 策略/数据流控制形成可验证的纵深防御，而不是各自为政的配置清单？这些在 2026 年仍无统一答案，本主题按证据类型条件化呈现，不把单一预印本或厂商宣称写成定论。

## 单元阅读顺序与检查方式

1. [隔离原语：namespace、cgroup 与 seccomp](unit:agt.infra.runtime.isolation-primitives)：写出八类 namespace 的隔离对象，手算 `cpu.max` 份额、`memory.max` 的 OOM 条件、宿主容量、UID 映射与过滤覆盖率；解释为什么 namespace 不是安全边界。
2. [容器与 microVM：安全边界与启动开销](unit:agt.infra.runtime.container-vs-vm)：解释 OCI 容器与 Firecracker/Kata 的隔离组合，手算启动占比、盈亏平衡任务时长、启动 CPU 成本、内存密度与 CVE 暴露窗口；说明 125 ms/<5 MiB 的来源与条件。
3. [用户态内核：gVisor 的拦截模型](unit:agt.infra.runtime.userspace-kernel)：画出 Sentry/Gofer/平台/runsc 的数据流，手算 systrap、KVM 与历史 ptrace 的 syscall 开销与阈值、兼容性测试通过率与工具链失败概率；解释与 microVM 的折中。
4. [运行时加固与权限收缩](unit:agt.infra.runtime.hardening)：给出非 root、只读根、capability 白名单、禁止宿主 socket、超时强杀的基线；手算最坏成本、并发、孤儿稳态、漂移概率与扫描频率；说明来源验证与租户唯一性。
5. [执行状态快照、恢复与 fork](unit:agt.infra.runtime.snapshot-restore)：解释快照组成、full/diff、UFFD/SharedMemfd、克隆唯一性与跨节点兼容性；手算压缩检查点、缺页开销、diff 链、CoW 内存放大与预热池命中率。
6. [托管执行环境：会话、环境与自托管数据面](unit:agt.infra.runtime.managed-environments)：解释 Agent/Environment/Session/Events 对象模型、托管与自托管边界、幂等/迁移成本与租户隔离；比较选用托管与自持控制面的责任和退出条件。

检查方式：给定宿主内存、每沙箱内存、启动时间与任务时长，能否在十分钟内算出可容纳沙箱数、启动开销与单槽吞吐？给定一份容器/沙箱配置，能否指出所有能把一次工具调用变成宿主 root 的路径，并写出修复项？给定一个 gVisor 应用，能否设计兼容性测试矩阵并按工具链评估风险？给定一个短任务平台，能否设计快照/预热池方案并说明加密、标识重置、CoW 配额与回收？完成标准是能独立复算六个单元的手算示例，并把每个结论落到配置、指标与失效条件上。

边界提示：本主题只讲**执行环境与隔离底座**。任务层的权限语义、审批与提示注入归 [权限、审批与安全边界](topic:agt.harness.permissions)；工作区 overlay、文件系统快照与回滚归 [文件系统、工作区与版本](topic:agt.infra.workspace)；队列、租约与配额调度归 [队列、租约、并发与配额](topic:agt.infra.scheduling)；状态存储与事件日志归 [状态存储与事件日志](topic:agt.infra.persistence)；密钥、网络策略与供应链归 [供应链、密钥与网络隔离](topic:agt.infra.security)；预热池与弹性策略归 [多租户与弹性扩缩容](topic:agt.infra.scaling)。跨主题阅读时，请以"隔离底座—任务语义—平台调度"的层次区分各自负责的边界。
