# 写作简报 · 沙箱、容器与执行环境

- 主题 ID：`agt.infra.runtime`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/runtime.md`
- 单元目录：`src/content/handbook/agents/infra/runtime/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os
- 相关主题：agt.harness.permissions, agt.infra.security
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 执行不可信代码时的隔离底座：Linux namespace、cgroup、seccomp 如何限制视图与资源，Docker/OCI 容器、microVM 与用户态内核（gVisor）如何取舍，以及启动延迟、系统调用兼容性与逃逸风险之间的权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 隔离原语：namespace、cgroup 与 seccomp（`agt.infra.runtime.isolation-primitives`）
- 文件：`src/content/handbook/agents/infra/runtime/isolation-primitives.md`
- order：1
- 摘要：Linux 通过 namespace 隔离进程可见的挂载点、PID、网络与用户身份，用 cgroup 限制 CPU、内存和进程数，再用 seccomp-bpf 裁剪系统调用；三者叠加构成容器隔离的基础，也是评估任何 Agent 沙箱逃逸面的起点。
- 必须覆盖的要点：
  - mount、pid、net、user、uts、ipc、cgroup、time 八类 namespace 各自隔离的资源视图
  - cgroup v2 用统一层级管理 CPU、memory、pids 与 io 限额，是资源配额与 OOM 控制的落点
  - seccomp-bpf 以 BPF 程序过滤 syscall 号与参数，缩小内核攻击面但需维护白名单
  - namespace 不等于安全边界，共享内核下仍需 capability 丢弃、只读根文件系统与 no_new_privs
- 绑定来源 ID：linux-namespaces、linux-cgroups

### 2. 容器与 microVM：安全边界与启动开销（`agt.infra.runtime.container-vs-vm`）
- 文件：`src/content/handbook/agents/infra/runtime/container-vs-vm.md`
- order：2
- 摘要：容器启动快、密度高但共享宿主内核；microVM 为每个任务提供独立 guest 内核，以更高的内存与启动成本换取强隔离。Firecracker 报告约 125 ms 启动、单实例内存开销低于 5 MiB，Kata Containers 则把轻量虚拟机包装成 OCI 运行时。
- 必须覆盖的要点：
  - Docker/OCI 容器复用宿主内核，通过 daemon 与 namespace 组合提供进程级隔离
  - Firecracker 基于 KVM 的极简设备模型，服务函数计算场景的短生命周期多租户
  - microVM 提供独立内核与更小的信任面，但页表、内存与设备虚拟化增加启动和密度成本
  - Kata Containers 在容器接口下运行轻量 VM，兼顾兼容性与隔离强度
  - 2026 年对五款 AI 代码沙箱的引擎级安全测量（攻击面、信息泄露、CVE 历史、补丁节奏、fuzzing）表明单一隔离指标不足以选型；Firecracker 数字为 NSDI'20 论文配置
- 绑定来源 ID：firecracker-nsdi20、kata-containers、ai-code-sandboxes-2026、shielded-containers-2026、e2b-docs、daytona-docs

### 3. 用户态内核：gVisor 的拦截模型（`agt.infra.runtime.userspace-kernel`）
- 文件：`src/content/handbook/agents/infra/runtime/userspace-kernel.md`
- order：3
- 摘要：gVisor 把 Linux 系统调用接口的相当部分实现于用户态 Sentry，借助 ptrace 或 KVM 平台截获应用 syscall，从而减少暴露给宿主内核的攻击面；代价是系统调用兼容性缺口、额外的上下文切换，以及某些内核特性无法直接使用。
- 必须覆盖的要点：
  - Sentry 在用户态实现文件系统、网络栈与进程抽象，runsc 作为 OCI 运行时接入容器生态
  - 平台层可选择 ptrace 或 KVM，拦截粒度与性能各不相同，需按负载压测
  - 兼容性边界集中在 io_uring、特殊 syscall 与设备访问，需建立应用兼容性测试集
  - 与 microVM 比较：共享宿主内核但系统调用不直接进入宿主，属于折中路线
  - gVisor 支持 Checkpoint/Restore 快照；Docker 网络与时钟兼容性限制需评估
- 绑定来源 ID：gvisor-docs、gvisor-checkpoint-restore

### 4. 运行时加固与权限收缩（`agt.infra.runtime.hardening`）
- 文件：`src/content/handbook/agents/infra/runtime/hardening.md`
- order：4
- 摘要：沙箱并非默认安全：需要以非 root 用户运行、只读根文件系统、丢弃不必要 capability、限制挂载宿主机 docker.sock，并为每次任务设置超时与强制终止。NIST SP 800-190 的容器威胁清单可作为 Agent 执行环境的加固检查表。
- 必须覆盖的要点：
  - 禁止特权容器与宿主 socket 挂载，避免一次工具调用等价于宿主机 root 权限
  - capability 白名单、AppArmor/SELinux 配置与只读根文件系统限制写入与提权路径
  - 每个会话设置执行超时、最大进程数与内存上限，超限时强制回收沙箱
  - 镜像来源、运行时版本与特权配置纳入基线扫描，防止配置漂移
  - 镜像/工具来源验证（Sigstore/SLSA）与快照/沙箱租户唯一性
- 绑定来源 ID：nist-container-guide、docker-security、sigstore-docs、ai-code-sandboxes-2026、shielded-containers-2026

### 5. 执行状态快照、恢复与 fork（`agt.infra.runtime.snapshot-restore`）
- 文件：`src/content/handbook/agents/infra/runtime/snapshot-restore.md`
- order：5
- 摘要：沙箱可以在暂停点序列化 CPU、内存与设备状态并在另一进程或节点恢复：Firecracker 把 microVM 状态与内存写成快照文件，gVisor 通过 Checkpoint/Restore 保存 Sentry 与进程状态。快照恢复把冷启动压到毫秒级并支撑预热池/fork，但快照携带内存中的密钥、网络连接与时钟状态，必须处理唯一性、隔离与兼容性边界。
- 必须覆盖的要点：
  - 快照包含 CPU/虚拟设备状态与内存镜像，恢复时可用 UFFD 或 SharedMemfd 按页懒加载，full 与 diff 快照权衡体积与恢复时间
  - 进程级检查点（gVisor Checkpoint/Restore）与文件系统快照（overlay upperdir/卷快照）解决不同层次状态，恢复后需重建网络连接与外部副作用
  - 快照克隆会复制内存中的令牌、随机数与网络标识，需 VMGenID/vsock 重置、快照加密、一次性使用与租户隔离约束
  - 快照兼容性受 CPU 特性、内核/运行时版本与设备模型限制，跨节点恢复需校验环境并预置相同镜像
  - 预热池与 fork 式恢复适合短任务，但共享 CoW 页与快照缓存引入跨租户泄露与内存放大风险，需配额、回收与审计
- 绑定来源 ID：firecracker-snapshot-docs、gvisor-checkpoint-restore、firecracker-docs、daytona-docs、ai-code-sandboxes-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `firecracker-nsdi20` · paper · 2020 · Firecracker: Lightweight Virtualization for Serverless Applications — Agache et al.；同行评议；microVM 隔离与启动开销的一手数据 https://www.usenix.org/conference/nsdi20/presentation/agache
- `gvisor-docs` · docs · 2026 · gVisor Documentation and Architecture Guide — Google gVisor Team；官方文档；用户态内核与应用兼容性边界 https://gvisor.dev/docs/
- `nist-container-guide` · report · 2017 · Application Container Security Guide (NIST SP 800-190) — Mogull et al.；政府技术报告；容器威胁与加固清单 https://csrc.nist.gov/pubs/sp/800/190/final
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `shielded-containers-2026` · paper · 2026 · Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA — Liantao Song et al.；预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018 https://arxiv.org/abs/2605.26018

单元绑定来源：
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `docker-security` · docs · 2026 · Docker Engine Security — Docker Inc.；官方文档；daemon 与容器隔离的威胁模型 https://docs.docker.com/engine/security/
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `firecracker-docs` · docs · 2026 · Firecracker Documentation — Amazon Web Services；官方文档；快照/恢复与设备模型 https://firecracker-microvm.github.io/
- `firecracker-nsdi20` · paper · 2020 · Firecracker: Lightweight Virtualization for Serverless Applications — Agache et al.；同行评议；microVM 隔离与启动开销的一手数据 https://www.usenix.org/conference/nsdi20/presentation/agache
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `gvisor-docs` · docs · 2026 · gVisor Documentation and Architecture Guide — Google gVisor Team；官方文档；用户态内核与应用兼容性边界 https://gvisor.dev/docs/
- `kata-containers` · project · 2026 · Kata Containers Documentation — Kata Containers Contributors；开源项目文档；容器接口 + 轻量虚拟机的组合方案 https://katacontainers.io/
- `linux-cgroups` · docs · 2026 · cgroups(7) - Linux manual page — Michael Kerrisk；权威手册；资源控制与 cgroup v2 层级 https://man7.org/linux/man-pages/man7/cgroups.7.html
- `linux-namespaces` · docs · 2026 · namespaces(7) - Linux manual page — Michael Kerrisk；权威手册；八类 namespace 的隔离范围 https://man7.org/linux/man-pages/man7/namespaces.7.html
- `nist-container-guide` · report · 2017 · Application Container Security Guide (NIST SP 800-190) — Mogull et al.；政府技术报告；容器威胁与加固清单 https://csrc.nist.gov/pubs/sp/800/190/final
- `shielded-containers-2026` · paper · 2026 · Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA — Liantao Song et al.；预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018 https://arxiv.org/abs/2605.26018
- `sigstore-docs` · docs · 2026 · Sigstore Documentation — Sigstore Project (OpenSSF)；官方文档（2026-12-25 访问）；无密钥签名、透明日志、in-toto 证明与制品验证，用于工具/镜像/服务器制品来源信任 https://docs.sigstore.dev/

## 技术演进上下文

- 阶段「问题背景」：LLM Agent 从演示脚本走向真实任务后，需要执行不可信代码、读写文件并长时间运行；早期系统往往在开发者本机直接起 shell、挂载宿主目录并复用长期凭证，多个任务互相干扰，失败后也难以恢复。多租户与合规需求迫使平台化隔离、持久化与审计成为必需。（局限：单机脚本假设单人单任务，无法隔离恶意代码，也没有并发控制与成本可见性。）
- 阶段「理论基础」：操作系统提供 namespace、cgroup、seccomp 与虚拟化等隔离原语；分布式系统理论给出租约、fencing token、幂等与事件溯源等一致性工具；可观测性领域则以 trace、span 与语义约定描述请求路径。这些理论共同回答了如何划定隔离边界、如何安全重试以及如何度量成本。（局限：通用理论不直接对应 Agent 的开放工具调用与长时任务，需把抽象映射到具体沙箱、队列与状态模型。）
- 阶段「早期方法」：最初的 Agent 平台以 Docker 容器运行工具、用挂载卷保存工作区，以数据库或简单队列记录任务，日志直接写入文件系统。这一代方案验证了云端执行 Agent 的可行性，开发者和团队可以在受控环境里调试工具调用，但每个环节都是分离且手工配置的。（局限：容器共享宿主内核，工作区长期复用会污染，任务重复执行与磁盘泄漏依靠人工清理。）
- 阶段「核心瓶颈」：当并发租户增多后，共享内核的容器逃逸风险、并发 worker 重复执行任务、工作区残留与凭证泄露成为主要事故来源；请求链路跨越模型、工具与沙箱，没有统一 trace 就难以定位失败和计费。安全边界与运维可见性同时制约规模化。（局限：逐项修补配置无法消除结构性风险，也缺少可度量的 SLO 与配额，成本失控难以察觉。）
- 阶段「技术突破」：平台开始组合多种隔离技术：Firecracker 等微虚拟机提供独立内核与快速启动，gVisor 在用户态实现系统调用接口，overlayfs 与 git worktree 为每个会话提供可丢弃、可回滚的工作区；队列引入租约、fencing token 与幂等键，状态转为追加事件日志和检查点，trace 与 GenAI 语义约定使每个模型和工具调用可追踪。（局限：强隔离带来启动延迟、内存占用与系统调用兼容性成本，事件日志与检查点增加存储和实现复杂度。）
- 阶段「方法分化」：落地路线出现分化：轻量容器与用户态内核追求密度和兼容性，microVM 与 Kata 追求强隔离；有的平台以集中式调度器和常驻池管理长时任务，有的采用按请求创建、用完即销毁的无状态沙箱；企业也在自建平台与托管沙箱服务之间选择。（局限：不同路线在冷启动、成本、运维复杂度与安全证明之间各有短板，尚无统一最优解。）
- 阶段「当前主流」：当前主流平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，通过 MCP 网关统一接入工具并以策略引擎控制权限，用 OpenTelemetry 追踪模型与工具调用并按租户归因 token 成本，同时以 SBOM、默认拒绝网络策略与密钥代理构成安全基线。（局限：组件繁多导致攻击面与运维负担增加，跨组件的身份、配额与策略一致性仍依赖严密集成。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 运行时、工作区与安全

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
