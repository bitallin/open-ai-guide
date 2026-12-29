# Agent Infra 工程师岗位指南（Guide）· 课程设计与执行计划

- 开始日期：2026-12-29
- 状态：已完成（10 篇 / 23 章 / 80 页；自动与浏览器验收通过）
- 目标：把 `/guides/agent-infra-engineer/` 从参考版落地页重构为从入门到专家的完整在线技术书，与 Agent Harness（73 页）、Agent 应用（69 页）并列。
- 依据：`docs/design/34-guide-system.md`（内容模型与阅读系统）、`docs/design/21-agent-infra-career-guide.md`、`src/data/careers/infra-*.json`（40 能力 / 7 阶段 / 36 题 / 10 前沿 / 6 演进阶段）、`src/data/knowledge/`（42 个相关主题）。
- 参考体验：<https://harness-guide.com/zh/guide/what-is-harness/>（单页一概念、连续阅读、少即是多）；分布式系统（MIT 6.824、DDIA）、操作系统（OSTEP）、SRE（Google SRE Book）、容器/沙箱（Firecracker、gVisor、Kata、NIST SP 800-190）、持久执行（Temporal/Restate/DBOS/Inngest）、Kubernetes/Kueue/KEDA、MCP/SPIFFE/OAuth、SLSA/Sigstore 与 2024–2026 预印本。

## 1. 深度调研摘要

### 1.1 岗位与边界

- 岗位样本：21 条 A 级企业官方招聘原文（OpenAI、Anthropic、E2B、Cognition、GitLab、Decagon、Replit），职责常出现在 Agent Platform、Cloud Agents、Research Sandboxing、Agent Security、Agent Identity、Managed Agents、Agent Runtime Platform、Systems、Infrastructure 等 title 中。
- 岗位一句话：为成千上万个 Agent 会话提供隔离、可调度、可恢复、可审计、算得清成本的运行时平台。
- 与 Agent Harness：Harness 决定单任务“下一步做什么、如何验证与终止”；Infra 负责承载这些语义的多租户运行底座（Environment/Session 生命周期、沙箱与工作区、队列/租约/配额、事件日志与检查点、身份/网络/工具网关、平台 SLO 与成本）。
- 与 AI Infra / 推理：后者负责 GPU 集群、训练/推理引擎、KV Cache 与模型服务内部；Infra 负责 Agent 会话与工具执行的生命周期，与推理平台协商配额、缓存命名空间与容量接口。
- 与 SRE / 云平台：SRE 提供集群、节点、存储、网络与通用可观测原语；Infra 在其上实现 Agent 语义的控制面与数据面。
- 与安全 / 合规：安全定义威胁模型、风险等级与策略基线；Infra 把策略落成运行时强制点、检测、隔离与取证。
- 能力模型：8 个能力领域 → 19 个模块 → 40 项能力（AI-C01…AI-C40）→ 42 个知识主题 / 203 个单元；L1–L4 四级资历。

### 1.2 技术演进主线（E1–E6）

1. **E1 2019–2022 容器隔离、轻量虚拟化与持久工作流底座**：namespace/cgroup/seccomp、Firecracker microVM、Temporal 等工作流把重试、定时器、状态历史变成原语。
2. **E2 2023–2024 代码沙箱服务化与早期 Agent 平台**：E2B/Daytona 把沙箱生命周期、模板、快照、网络与密钥封装成 API；gVisor/Kata/microVM 成为隔离档位。
3. **E3 2024–2025 长时会话、持久执行与多租户公平**：检查点/事件日志/幂等键/未决动作对账；Kueue/KEDA；MCP 网关、策略即代码与凭证代理。
4. **E4 2025–2026 托管 Agent 运行时、自托管数据面与身份原语**：Environment/Session/Events/Vault 作为核心对象；托管云沙箱与客户 K8s 自托管 worker 并存；SPIFFE/OAuth token exchange；K8s Operator/Lease。
5. **E5 2025–2026 隔离引擎安全测量、供应链与运行时硬化**：引擎级安全测量、机密容器、SBOM/SLSA/Sigstore、运行时检测与分层隔离响应。
6. **E6 2026→ 可迁移有状态会话、成本感知调度与多云端可移植平台**：会话跨节点/区域迁移、公平队列与缓存隔离、尾延迟与成本联合优化、控制面/数据面分离。

并行路线：隔离路线（共享内核 → 用户态内核 → microVM/机密容器）；状态路线（数据库事务 → 事件日志 → 持久执行 → 可迁移会话）；调度路线（队列 → 租约/fencing → 配额/公平 → 成本感知）；安全路线（边界加固 → 身份委托 → 供应链/运行时响应）。

### 1.3 方法论

- 逆向教学设计（Backward Design）先定义专家终局能力与可观测证据，再反推 10 篇、23 章、80 页与贯穿案例。
- 每页一核心问题：`问题 → 直觉 → 原理 → 示例 → 局限 → 演进`；先给可复述结论（`Insight`），再展开机制与边界。
- 与原子库分工：Guide 独立完成主线教学；细粒度定义/推导用 `AtomRef` 与 FurtherReading 渐进披露，不复制原子正文。
- 事实分层：经典机制（Linux/分布式/可靠性）、行业主流（K8s/Firecracker/gVisor/Kueue/MCP）、前沿研究（2024–2026 预印本/产品文档）分别标注证据等级与不确定性。

## 2. 逆向设计：终局能力

读完并完成练习后，读者能够独立设计、实现、运营并演进一个多租户 Agent 执行平台：

1. **岗位判断**：说清 Infra 与 Harness/应用/AI Infra/SRE/安全的边界，把交接写成可测试的 API、语义保证与故障归属。
2. **平台契约**：建模 Environment/Session/Run/Step/Artifact/Lease/Quota，定义生命周期、幂等、错误、取消、版本兼容与稳定 API。
3. **隔离与工作区**：按威胁模型选择容器/gVisor/microVM/机密容器，落地 Linux 加固、快照/预热池、启动/密度与工作区/制品生命周期。
4. **状态与恢复**：设计事务边界、事件日志、检查点、幂等键、未决动作对账、持久执行与备份/灾备，并证明不重复副作用。
5. **调度与多租户**：设计队列、租约、fencing、worker 池、取消/抢占、层级配额、公平调度、会话亲和与噪声邻居隔离。
6. **身份与工具边界**：设计 Agent 身份委托、凭证代理、网络隔离/出网、工具注册、MCP 网关与策略执行。
7. **安全与治理**：建立威胁模型、运行时检测/处置/取证、供应链信任、隐私与审计留存。
8. **可靠性与经济**：定义平台 SLI/SLO 与归因，建立可观测、灰度、灾备、事故响应、平台评估与单位成本模型。
9. **演进判断**：对自建/托管/混合、隔离等级、多云端、容量投资与供应商选择给出带退出条件的决策，并在模型/Harness 升级后重审假设。

### 可观测验收

- 每页 2–4 条可检验 `outcomes`；每页 Reflection + Exercise + FurtherReading；每页至少一个例子/代码/公式/图/表与一处 Warning/Compare。
- 六个综合挑战（PB1–PB6）：① 多租户沙箱平台 v1；② 长时会话恢复与重复副作用；③ 租约脑裂与 fencing；④ 噪声邻居与配额公平；⑤ 工具/MCP 越权与凭证泄露；⑥ 隔离引擎 CVE 止损与迁移。
- 面试主线：36 题六类（F/P/D/S/SD/FU）与四页面试正文一一对应。
- 贯穿案例：**Beacon 多租户 Agent 执行平台**（三个租户：CodeForge 编码 Agent、Insight Lab 深度研究 Agent、SupportOne 客服 Agent），每篇推进一个版本。

## 3. 贯穿案例：Beacon 平台

- **业务**：Beacon 为三家内部/外部租户提供托管 Agent 执行环境：CodeForge 编码任务（会话 30–90 分钟，仓库工作区，2–8 GiB 内存）、Insight Lab 深度研究（1–6 小时，出网检索，20–60 路并发工具调用）、SupportOne 客服自动化（1–3 分钟，早高峰突发 10 倍，含 PII）。
- **失败代价**：跨租户数据泄露、重复副作用（重复退款/重复写入）、单个租户挤占共享池、凭证落入快照/日志、区域故障导致长时会话丢失。
- **v0（单机脚本）**：一台机器上的 Docker + 本地 SQLite，演示可用。
- **v1（多租户沙箱池）**：微 VM 隔离、overlay 工作区、预热池、租约与配额。
- **v2（状态与恢复）**：Session/Event/Checkpoint、幂等键、未决动作对账、持久执行。
- **v3（多租户治理）**：层级配额、公平队列、噪声邻居隔离、会话亲和与迁移。
- **v4（身份与工具边界）**：Agent 身份委托、凭证代理、出网白名单、工具注册与 MCP 网关。
- **v5（安全与运营）**：威胁模型、运行时检测、供应链、审计、SLO、灰度、灾备、成本归因。
- **v6（专家演进）**：跨区迁移、自托管/混合、隔离引擎 CVE 响应、成本感知调度与多云端可移植。
- 所有数字标注“教学示意”，不写成真实厂商基准。

## 4. 全书结构（10 篇 / 23 章 / 80 页）

> slug 发布后不改名。正文目标每页 1,300–1,800 汉字（下限 1,100，避免超过 2,600）；每页以 `Insight` 开头，至少一个例子/代码/公式/图/表，Warning 或 Compare，Reflection + Exercise + FurtherReading，2–4 条 outcomes，2–4 个 atoms。

### 第 1 篇 入门 · 岗位认知（5 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 1 | what-is-agent-infra | 什么是 Agent Infra 工程师 | 这个岗位交付什么，和 Harness、应用、AI Infra 如何分工？ | 五个平台问题、平台原语、边界表、交付物、Beacon v0 |
| 2 | a-day-in-agent-infra | 一个 Agent Infra 工程师的一天 | 真实工作日如何从租户契约走到故障复盘与架构评审？ | WF1–WF8、评审、故障、证据与协作 |
| 3 | agent-infra-history | 从容器到托管运行时：技术演进主线 | 每一代平台为何出现、解决什么、把瓶颈推到哪里？ | E1–E6、四条并行路线、2026 现状判断 |
| 4 | agent-infra-principles | 第一性原理：平台不变量与边界 | 哪些约束不随技术换代而改变？ | 不可信代码×持久状态×多租户×外部副作用、六条不变量、五条原则 |
| 5 | how-to-read-this-book | 阅读地图、贯穿案例与学习路线 | 如何读这本书，按背景该从哪里开始？ | 10 篇依赖图、三条路线、Beacon 版本表、术语约定 |

### 第 2 篇 基础 · 必要的平台语言（7 页 / 3 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 6 | os-isolation-basics | 进程、命名空间、cgroup 与系统调用 | 操作系统到底提供了哪些“边界”与“账本”？ | 进程/地址空间、8 类 namespace、cgroup v2、seccomp/capability、为何 namespace 不是安全边界 |
| 7 | container-vm-basics | 容器、用户态内核与 microVM | 容器、gVisor、Kata、Firecracker 各自隔离了什么？ | 共享内核/双层内核/硬件虚拟化、启动与开销、攻击面、机密容器、隔离不是二元 |
| 8 | storage-workspace-basics | 文件系统、overlay 与存储分层 | 工作区、镜像、快照与对象存储在争什么？ | overlayfs、CoW、页缓存、fsync、块/文件/对象、镜像层、存储成本模型 |
| 9 | state-consistency-basics | 状态、事务与一致性边界 | 平台把“真相”放在哪，如何防止并发写坏？ | ACID、隔离级别、MVCC、CAS、条件更新、outbox、exactly-once 的幻觉 |
| 10 | queue-lease-basics | 队列、租约、心跳与 fencing | 一台 worker 崩溃后，任务如何既不丢也不重复？ | 至少一次、可见性超时、租约、心跳、fencing、重试/退避、取消 |
| 11 | network-identity-basics | 网络分段、身份与委托 | 一次调用“代表谁”到达哪里，如何证明与撤销？ | netns/NetworkPolicy、默认拒绝、出网代理、OIDC/OAuth、token exchange、SPIFFE、confused deputy |
| 12 | reliability-measurement-basics | SLI、SLO、分位数与错误预算 | 如何用数字描述“平台是否可靠”，不被平均值骗？ | SLI/SLO、分位数聚合陷阱、burn rate、错误预算、Little 定律、重尾与统计 |

### 第 3 篇 核心理论 · 平台契约与不变量（7 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 13 | platform-architecture | 控制面、数据面与平台原语 | 一个 Agent 平台由哪些稳定对象和两层组成？ | 控制面/数据面、声明式对账、Environment/Session/Run/Step/Event/Lease/Quota/Artifact、API 风格、版本与能力矩阵 |
| 14 | session-lifecycle-api | 会话生命周期与 API 语义 | 会话从创建到删除要经过哪些状态，错误与重试如何定义？ | 状态机、幂等键、错误分类、取消/暂停/恢复/归档、事件流与断线重连、N-1 |
| 15 | harness-runtime-contract | Harness 与 Infra 的运行时接口 | 两个团队交接的六个接口与责任边界是什么？ | 环境准备、命令/工具执行、事件回传、工件读写、检查点/恢复、取消/超时、故障归属 |
| 16 | state-event-log | 状态、事务边界与事件日志 | 平台为什么需要“表 + 日志”而不是只存结果？ | 实体与真相、事务边界、CAS、outbox、追加日志、schema 版本、快照压缩、重放 |
| 17 | recovery-idempotency | 检查点、幂等键与未决动作对账 | 崩溃窗口里发生了什么，怎么避免重复副作用？ | 写前意图、稳定幂等键、pending/unknown 状态、对账、补偿、升级、检查点内容 |
| 18 | durable-execution | 持久执行、确定性重放与工作流版本 | 工作流代码如何“记住”已经做过的事？ | 事件历史、确定性边界、activity、timer/signal、replay、版本化、continue-as-new、谱系 |
| 19 | isolation-tenancy-model | 隔离等级与多租户信任模型 | 谁在攻击谁，隔离到什么程度才算够？ | 威胁模型、隔离档位、租户层级、信任边界、侧信道、隔离溢价、共享池 vs 专属池 |

### 第 4 篇 关键技术 · 执行平台的子系统（26 页 / 6 章）

#### 第 8 章 沙箱与工作区（5 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 20 | sandbox-hardening | Linux 沙箱加固：从默认配置到可验证基线 | 如何把“容器”变成可测试的隔离基线？ | 非 root、user ns、只读根、capability、seccomp 默认拒绝、LSM、设备白名单、超时强杀、初始化进程、审计清单 |
| 21 | isolation-engine-selection | 隔离引擎选型：容器、gVisor、microVM 与机密容器 | 如何在攻击面、兼容性、启动、密度与补丁节奏间选？ | 隔离矩阵、分级准入、混合档位、测量方法、CVE 历史的正确读法 |
| 22 | sandbox-snapshot-fork | 快照、恢复、fork 与预热池 | 快照为什么能压低启动，又为什么可能泄露或冲突？ | full/diff、内存/设备状态、UFFD/CoW、标识重置、加密、跨宿主恢复、池规模 |
| 23 | sandbox-startup-density | 启动链路、主机运行时与执行密度 | 从调度到首个命令之间发生了什么，密度如何算？ | 启动链路拆解、主机 agent、镜像物化、预热、P95、内存超卖与装箱、宿主故障 |
| 24 | workspace-lifecycle | 工作区、制品与领域执行环境 | 文件放在哪、如何回收，不同 Agent 形态对环境有什么要求？ | overlay 分层、TTL/配额/孤儿回收、制品上传、回滚、git worktree、Coding/Computer-Use/实时语音/RL |

#### 第 9 章 状态与恢复（3 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 25 | state-event-store | 会话状态存储与事件日志设计 | 表怎么建、并发认领怎么写、事件日志怎么读？ | schema、条件更新 SQL、隔离级别、分区、outbox、事件 seq/游标、幂等消费、调试 vs 审计 |
| 26 | pending-action-reconciliation | 未决动作、检查点与对账 | 外部调用结果未知时，恢复后如何既不重复也不漏？ | 状态机、幂等键派生、查询/去重/补偿/升级、审批后 TOCTOU、对账任务、指标 |
| 27 | artifact-storage-dr | 制品、备份与灾备 | 长时会话的价值如何在区域故障后仍可恢复？ | 内容寻址、生命周期、快照+WAL、PITR、RPO/RTO、降级、恢复演练、密钥与删除 |

#### 第 10 章 调度与多租户（6 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 28 | queue-lease-protocol | 队列、租约与重试协议 | 至少一次投递下，如何让任务可认领、可续约、可放弃？ | 可见性超时、心跳续租、重试/抖动/DLQ、优先级、背压、取消标记、协议伪代码 |
| 29 | fencing-split-brain | 分布式锁、fencing 与脑裂 | 为什么锁会失效，fencing token 如何让旧持有者无法写入？ | 租约活性 vs 一致性、单调 epoch、存储端校验、GC 停顿/时钟漂移/分区、外部系统边界 |
| 30 | worker-pool-cancel | Worker 池、取消传播与抢占 | 取消一个长任务需要通知哪些层，如何不留下僵尸？ | 有界并发、背压、取消树/预算、传播到沙箱/工具/模型、抢占前检查点、清理与 reaper |
| 31 | noisy-neighbor-isolation | 多租户、噪声邻居与侧信道 | 共享池里一个租户如何影响另一个，如何测量与阻断？ | CPU/LLC/带宽/页缓存/IO/网络/缓存键/CoW、QoS、缓存哈希隔离、共享池 vs 专属池 |
| 32 | quota-fair-scheduling | 配额、公平调度与准入控制 | 配额、权重、上限、预留与借用如何组合成公平？ | 层级配额、fair queue/DRF、令牌桶、并发限制、准入、抢占、饥饿与利用率 |
| 33 | session-affinity | 会话亲和、迁移与状态外置 | 本地性带来收益也带来故障域，如何放置与迁移？ | 一致性哈希、粘性路由、重平衡、驱逐、状态外置、迁移协议、权衡表 |

#### 第 11 章 弹性容量与成本（3 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 34 | autoscaling-cold-start | 自动扩缩容与冷启动控制 | 扩容信号该看什么，为什么 CPU 会骗人？ | 队列深度/并发/等待、预测与反应、预热池、稳定窗口、thrash、scale-to-zero、排空 |
| 35 | capacity-queueing | 容量规划、排队与利用率 | 需要多少沙箱/worker/配额，余量怎么定？ | Little 定律、M/M/c 直觉、重尾、分位数、突发、spot、区域冗余、手算容量 |
| 36 | latency-cost | 延迟分解与单位成本 | 一次任务的时间与成本花在哪，如何归因与优化？ | 端到端分解、尾延迟、固定/变动/闲置成本、每成功任务成本、预算熔断、成本感知调度 |

#### 第 12 章 身份、网络与工具网关（5 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 37 | agent-identity-delegation | Agent 身份、委托与权限边界 | Agent 代表谁行动，如何最小授权并可撤销？ | 工作负载/用户/Agent 身份、委托链、受众与短时凭据、token exchange、SPIFFE、confused deputy |
| 38 | credential-broker | 凭证代理与密钥生命周期 | 如何让沙箱永远拿不到长期密钥？ | broker 模式、按调用签发、代理注入、轮换/撤销、密钥不落镜像/日志/快照、KMS、break-glass |
| 39 | network-egress | 租户网络隔离与受控出网 | 默认拒绝之后，如何让合法调用到达正确的目的地？ | netns/VPC/NetworkPolicy、DNS、出网网关、元数据封禁、SSRF、mTLS、流量审计 |
| 40 | tool-registry | 工具注册中心与 Schema 版本 | 工具如何被发现、固定、审核与弃用？ | 稳定 ID、schema、副作用/风险标签、租户过滤、版本固定、兼容/弃用、工具投毒/换壳 |
| 41 | mcp-gateway | MCP 与工具协议网关 | 协议网关如何成为策略、凭据与审计的统一强制点？ | 连接/能力协商、命名空间、认证、限流、输出截断、故障语义、策略即代码、审批、恶意服务器 |

#### 第 13 章 安全、供应链与治理（4 页）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 42 | threat-model | 威胁建模与不可信输入隔离 | 攻击者能从哪里来，控制应该落在哪一层？ | 资产/信任边界/攻击路径、逃逸/横向/注入外泄/工具投毒/供应链、数据流隔离、强制点 |
| 43 | runtime-threat-response | 运行时检测、隔离处置与取证 | 发现异常后，前五分钟如何止损并保留证据？ | eBPF/seccomp/audit 信号、分级处置（暂停/断网/终止/冻结）、取证快照、误报、演练 |
| 44 | supply-chain | 供应链信任：镜像、依赖、SBOM 与签名 | 如何证明跑起来的字节就是审过的字节？ | digest 固定、SBOM、SLSA/来源证明、Sigstore、扫描、补丁节奏、准入、rug pull |
| 45 | privacy-audit | 隐私、审计留存与合规治理 | 调试日志与合规审计如何分离又可关联？ | PII 最小化/脱敏、留存/删除、数据驻留、不可篡改、访问控制、导出与 lineage、控制映射 |

### 第 5 篇 工程实现 · 从零搭建 Beacon 平台（7 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 46 | build-sandbox-pool | 实现沙箱池与生命周期服务 | 最小可用的沙箱服务需要哪些接口、状态与测试？ | API 骨架、主机 agent、创建/暂停/恢复/销毁、配额前置检查、预热池、回归测试 |
| 47 | build-session-store | 实现会话状态与事件存储 | 如何写出并发安全、可重放、可审计的存储层？ | schema、条件更新、事件追加、幂等表、outbox、崩溃测试 |
| 48 | build-lease-scheduler | 实现租约调度器与 Worker 池 | 如何让任务不丢不重、取消能传播？ | 队列表、租约续约、fencing 校验、worker 池、取消树、重试/DLQ、脑裂测试 |
| 49 | build-tool-gateway | 实现凭证代理与工具/MCP 网关 | 如何把策略、凭据、审计统一到一个执行点？ | broker、策略引擎、工具注册表、MCP 代理、审批、输出截断、越权测试 |
| 50 | build-observability-cost | 实现追踪、审计与成本计量 | 如何把一次失败任务追到具体组件并算清成本？ | OTel GenAI span、事件→指标、审计流水、成本归因、看板、SLO 计算 |
| 51 | build-fault-lab | 实现故障注入与恢复演练 | 如何用可重复实验证明平台能恢复？ | 故障清单、故障注入代理、测试 oracle、重复副作用计数、报告模板 |
| 52 | build-platform-blueprint | 集成蓝图：把组件装成可运营的平台 | 六个组件如何拼成 Beacon v1，验收标准是什么？ | 架构图、接口契约、部署拓扑、里程碑、端到端验收、反模式 |

### 第 6 篇 生产实践 · 可靠性与安全运营（7 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 53 | slo-error-budget | 平台 SLI/SLO 与错误预算 | 哪些指标才是平台负责的，错误预算如何治理发布？ | 用户视角 SLI、排除项与归因、burn rate、多窗口告警、发布冻结、降级 |
| 54 | production-observability | 生产可观测：追踪、指标、日志与告警 | 如何同时满足排障、SLO、合规与成本，而不被高基数拖垮？ | span 模型、指标切片、日志策略、采样、告警可操作性、runbook |
| 55 | release-rollout | 灰度发布、Schema 演进与回滚 | 控制面、worker、运行时与 schema 如何安全升级？ | 金丝雀、蓝绿、expand-contract、N/N-1、排空、功能开关、回滚演练 |
| 56 | disaster-recovery | 灾备、区域切换与恢复演练 | 区域故障时 RTO/RPO 怎么保证，降级时哪些能力先砍？ | 备份/PITR、跨区复制、切换、降级模式、演练脚本、恢复验收 |
| 57 | incident-response | 事故响应与无责复盘 | 跨租户泄露或大面积卡死时，前 30 分钟做什么？ | 严重度、止血、指挥、沟通、取证、根因、无责复盘、行动项闭环 |
| 58 | cost-operations | 成本运营、预算与单位经济 | 如何把账单拆到租户、会话与成功任务，并让预算可控？ | 用量计量、固定/变动/闲置、单位成本、预算/熔断、成本看板、优化顺序 |
| 59 | platform-evaluation | 平台评估：负载、混沌与安全基准 | 如何证明升级没有退化，而非只展示峰值 QPS？ | 负载/长尾/突发、混沌注入、安全基准、对照与显著性、回归门禁 |

### 第 7 篇 高级进阶 · 复杂形态与平台演进（5 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 60 | long-running-sessions | 长时有状态会话与可迁移恢复 | 会话持续数小时到数天后，状态、暂停、迁移如何设计？ | 事件流、检查点、暂停/恢复、跨节点迁移、断线续接、长时容量与成本 |
| 61 | hybrid-self-hosted | 托管、自托管与混合数据面 | 客户要数据驻留又要一致 API，怎么办？ | 控制面/数据面分离、worker 注册、版本偏差、能力矩阵、断连降级、退出导出 |
| 62 | multi-region-control-plane | 多区域调度、声明式控制面与可移植性 | 控制面如何跨区保持一致、可迁移、可回退？ | K8s Operator/Lease、声明式对账、generation/conditions、finalizer、跨区路由、可移植性 |
| 63 | domain-platforms | 领域执行平台：Coding、Computer-Use、实时语音与 RL 环境 | 不同 Agent 形态对执行环境提出什么不同要求？ | 仓库与工具链、桌面/浏览器、音频与低延迟、GPU/RL rollout 环境、隔离与复现 |
| 64 | isolation-economics | 隔离等级、资源共享与单位经济学 | “更强隔离”值多少钱，共享到什么程度才划算？ | 隔离溢价、密度、冷启动、SLO、共享池 vs 专属池、TCO 模型、决策备忘录 |

### 第 8 篇 专家专题 · 深水区（5 页 / 1 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 65 | cve-response | 隔离引擎严重漏洞：止损、隔离与迁移 | 运行时爆出严重逃逸 CVE，多租户 fleet 如何响应？ | 暴露面清点、分级隔离、临时缓解、灰度迁移、沟通、长期补丁节奏 |
| 66 | cache-isolation-audit | 缓存与快照隔离审计：跨租户泄露排查 | 共享缓存/快照/克隆是否泄露了他人数据？ | 缓存键与前缀哈希、侧信道测量、CoW 页、审计方法、修复与复测 |
| 67 | replay-migration | 事件日志与持久执行的 Schema 迁移与重放兼容 | 升级事件格式后，旧会话还能正确重放吗？ | expand-contract、版本化事件、upcaster、确定性边界、continue-as-new、回滚约束 |
| 68 | fairness-deep | 多租户公平与噪声邻居深水区 | 如何定义、测量并守住“每个租户拿到应得份额”？ | 份额/权重/上限/借用、干扰模型、分位数与慢租户、隔离等级、治理与争议 |
| 69 | build-vs-buy-tco | 自建、托管与多云端：TCO、锁定与退出条件 | 什么时候该自建，什么时候该托管，如何保留退路？ | TCO 模型、锁定面、数据驻留/合规、退出条件、混合架构、决策备忘录 |

### 第 9 篇 研究前沿 · 正在变化的问题（5 页 / 1 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 70 | frontier-map | 前沿地图：如何判断新变化 | 2026 年哪些变化真的改变隔离、恢复、成本或可比性？ | RF1–RF10 地图、证据等级、试点方法、观察信号 |
| 71 | frontier-isolation-runtime | 前沿一：隔离引擎测量、机密容器与托管运行时 | 隔离安全与托管平台的原语将如何演进？ | RF1、RF2、RF7；引擎测量、机密计算、自托管数据面 |
| 72 | frontier-durable-identity | 前沿二：长时恢复、身份委托与 MCP 供应链 | 可迁移会话与 Agent 身份/工具信任会走向哪里？ | RF3、RF4；checkpoint/迁移、SPIFFE/OAuth、MCP 安全、工具供应链 |
| 73 | frontier-tenancy-observability | 前沿三：多租户公平、缓存隔离与 Agent 原生可观测 | 公平与可观测为什么成为平台竞争点？ | RF5、RF6、RF7；缓存审计、OTel GenAI、任务级 SLO |
| 74 | frontier-economics-portability | 前沿四：启动密度经济、平台评估与可移植性 | 成本、评估与可移植性将如何重塑平台架构？ | RF8–RF10；预热/快照经济、混沌/安全基准、自托管/多云端 |

### 第 10 篇 面试与综合挑战（6 页 / 2 章）

| # | slug | 标题 | 核心问题 | 关键内容 |
| ---: | --- | --- | --- | --- |
| 75 | interview-map | 面试地图与六类题 | 面试官如何判断 Agent Infra 工程师，如何组织答案？ | F/P/D/S/SD/FU 六类、评分维度、答题结构、高频陷阱 |
| 76 | interview-system-design | 系统设计面试：45 分钟设计多租户沙箱平台 | 如何从澄清到容量、安全、失败与演进完成一次设计？ | 澄清清单、架构、API/状态、隔离、调度、恢复、安全、成本、演进；Beacon 走查 |
| 77 | interview-derivations | 推导与估算题：容量、租约、快照、成本、SLO | 如何手算会话容量、租约窗口、快照放大、单位成本与样本量？ | D01–D06 框架、公式、代入、假设与边界 |
| 78 | interview-incidents | 事故与追问题：从止血到机制修复 | 面对 CVE、扇出暴增、快照泄露等假设变化，如何推理？ | S/FU 题处理框架、分层定位、沟通、短期修复 vs 长期机制 |
| 79 | capstone-challenges | 六个综合挑战 | 如何证明自己能独立交付端到端平台能力？ | PB1–PB6、验收标准、反模式、作品集结构 |
| 80 | career-growth | 成长路线、作品集与技术判断 | 从 L1 到 L4 如何积累可迁移的证据？ | 四级路线、作品集、技术备忘录、持续学习与伦理 |

## 5. 覆盖映射

- **能力**：80 页 `atoms` 覆盖全部 42 个能力主题 → 40/40 能力（由 `scripts/guide-report.mjs --role agent-infra-engineer` 计算）。
- **面试题**：36 题主题均为 42 主题子集，按页面 `atoms` 自动覆盖。
- **前沿**：RF1–RF10 主题均为 42 主题子集；专题页 71–74 对应 RF1–RF10。
- **阶段**：S0 契约（篇 3）→ S1 沙箱（篇 4 第 8 章）→ S2 状态恢复（篇 3 第 7 章 + 篇 4 第 9 章）→ S3 调度多租户（篇 4 第 10 章）→ S4 容量成本（篇 4 第 11 章）→ S5 身份安全（篇 4 第 12–13 章）→ S6 可靠演进（篇 6–8）。

## 6. 写作与一致性约定

- **贯穿案例**：Beacon 平台（CodeForge、Insight Lab、SupportOne 三个租户）；所有数字标注“教学示意”并写明假设。
- **术语统一**：Environment、Session、Run、Step、Artifact、Event、Lease、Quota；控制面/数据面；沙箱/工作区/隔离等级；租约、fencing token、心跳、可见性超时；幂等键、未决动作、对账；持久执行、确定性重放；多租户、公平调度、噪声邻居、噪声邻居隔离；凭证代理、委托链、工具注册中心、MCP 网关；SLI/SLO、错误预算、单位成本。
- **与相邻指南去重**：Harness 书讲单任务循环、上下文、验证与工具 ACI；本书讲平台承载、隔离、状态、调度、身份与运营。必要时链接 `[Agent Harness 指南](/guides/agent-harness-engineer/)` 与原子库，不复制正文。
- **风格**：一页一问题；先 Insight 后机制；拒绝空话与重复；图/表/公式/代码只在降低认知成本时使用；外部事实链接来源库规范 URL；2025–2026 预印本与产品文档标注证据等级。
- **安全**：所有示例中的密钥、租户、数字均为虚构；不提供可用于真实攻击的操作步骤（只给防御性设计与测试方法）。

## 7. 验收门禁

1. `node scripts/guide-report.mjs --role agent-infra-engineer --strict --write`：80 页结构完整；40/40 能力、42/42 职业主题、36/36 面试题、10/10 前沿覆盖；每页长度与必需组件通过。
2. `npm run guide:check`：manifest 与全部页面构建（Harness 73 页、App 69 页同时通过）。
3. `npm run check`、`npm run build`、`npm test`、`npm run test:browser`：链接、渲染、进度、窄屏与可访问性通过。
4. 四视角审校记录在 `guide-final-report.md`，问题修复并复跑。

## 8. 进度持久化

每完成一批页面更新 `docs/careers/agent-infra-engineer/guide-progress.md`；完成后生成 `guide-coverage.md`（自动）与 `guide-final-report.md`，并同步 README / 34 号设计文档 / 21 号文档。
