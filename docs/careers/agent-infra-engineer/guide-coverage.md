# Agent Infra 工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-29
- 规模：10 篇 / 23 章 / 80 页；正文 108,286 个汉字（约 417 分钟）
- 平均每页：1354 个汉字
- 能力覆盖：40/40（按页面 atoms 与能力主题映射）
- 职业主题覆盖：42/42（42 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是 Agent Infra 工程师 | `what-is-agent-infra` | 2447 | 6 | 1 | 1 | 1 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 一个 Agent Infra 工程师的一天 | `a-day-in-agent-infra` | 1990 | 5 | 0 | 0 | 1 | 0 |
| 3 | 入门 · 岗位认知 | 认识这个岗位 | 从容器到托管运行时：技术演进主线 | `agent-infra-history` | 1731 | 6 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 认识这个岗位 | 第一性原理：平台不变量与边界 | `agent-infra-principles` | 1823 | 6 | 0 | 0 | 1 | 0 |
| 5 | 入门 · 岗位认知 | 阅读地图 | 阅读地图、贯穿案例与学习路线 | `how-to-read-this-book` | 1513 | 3 | 1 | 1 | 2 | 0 |
| 6 | 基础 · 必要的平台语言 | 操作系统与隔离 | 进程、命名空间、cgroup 与系统调用 | `os-isolation-basics` | 1385 | 2 | 0 | 0 | 2 | 1 |
| 7 | 基础 · 必要的平台语言 | 操作系统与隔离 | 容器、用户态内核与 microVM：隔离到底隔离了什么 | `container-vm-basics` | 1489 | 3 | 1 | 1 | 2 | 0 |
| 8 | 基础 · 必要的平台语言 | 操作系统与隔离 | 文件系统、overlay 与存储分层 | `storage-workspace-basics` | 1359 | 2 | 0 | 2 | 1 | 0 |
| 9 | 基础 · 必要的平台语言 | 分布式系统语言 | 状态、事务与一致性边界 | `state-consistency-basics` | 1221 | 2 | 0 | 4 | 1 | 0 |
| 10 | 基础 · 必要的平台语言 | 分布式系统语言 | 队列、租约、心跳与 fencing | `queue-lease-basics` | 1389 | 3 | 0 | 2 | 0 | 1 |
| 11 | 基础 · 必要的平台语言 | 分布式系统语言 | 网络分段、身份与委托 | `network-identity-basics` | 1215 | 3 | 1 | 3 | 0 | 0 |
| 12 | 基础 · 必要的平台语言 | 可靠性与度量 | SLI、SLO、分位数与错误预算 | `reliability-measurement-basics` | 1254 | 3 | 0 | 0 | 0 | 1 |
| 13 | 核心理论 · 平台契约与不变量 | 平台契约 | 控制面、数据面与平台原语 | `platform-architecture` | 1543 | 5 | 1 | 3 | 2 | 0 |
| 14 | 核心理论 · 平台契约与不变量 | 平台契约 | 会话生命周期与 API 语义 | `session-lifecycle-api` | 1369 | 4 | 1 | 3 | 1 | 0 |
| 15 | 核心理论 · 平台契约与不变量 | 平台契约 | Harness 与 Infra 的运行时接口 | `harness-runtime-contract` | 1459 | 5 | 0 | 2 | 2 | 0 |
| 16 | 核心理论 · 平台契约与不变量 | 状态、恢复与隔离 | 状态、事务边界与事件日志 | `state-event-log` | 1178 | 3 | 0 | 2 | 3 | 0 |
| 17 | 核心理论 · 平台契约与不变量 | 状态、恢复与隔离 | 检查点、幂等键与未决动作对账 | `recovery-idempotency` | 1318 | 3 | 1 | 3 | 1 | 0 |
| 18 | 核心理论 · 平台契约与不变量 | 状态、恢复与隔离 | 持久执行、确定性重放与工作流版本 | `durable-execution` | 1574 | 3 | 0 | 2 | 2 | 0 |
| 19 | 核心理论 · 平台契约与不变量 | 状态、恢复与隔离 | 隔离等级与多租户信任模型 | `isolation-tenancy-model` | 1596 | 4 | 0 | 0 | 1 | 0 |
| 20 | 关键技术 · 执行平台的子系统 | 沙箱与工作区 | Linux 沙箱加固：从默认配置到可验证基线 | `sandbox-hardening` | 1428 | 3 | 0 | 2 | 1 | 0 |
| 21 | 关键技术 · 执行平台的子系统 | 沙箱与工作区 | 隔离引擎选型：容器、gVisor、microVM 与机密容器 | `isolation-engine-selection` | 1712 | 3 | 1 | 1 | 1 | 0 |
| 22 | 关键技术 · 执行平台的子系统 | 沙箱与工作区 | 快照、恢复、fork 与预热池 | `sandbox-snapshot-fork` | 1546 | 3 | 0 | 0 | 1 | 0 |
| 23 | 关键技术 · 执行平台的子系统 | 沙箱与工作区 | 启动链路、主机运行时与执行密度 | `sandbox-startup-density` | 1467 | 3 | 0 | 0 | 1 | 1 |
| 24 | 关键技术 · 执行平台的子系统 | 沙箱与工作区 | 工作区、制品与领域执行环境 | `workspace-lifecycle` | 1321 | 5 | 0 | 2 | 2 | 0 |
| 25 | 关键技术 · 执行平台的子系统 | 状态与恢复 | 会话状态存储与事件日志设计 | `state-event-store` | 1173 | 3 | 0 | 4 | 0 | 0 |
| 26 | 关键技术 · 执行平台的子系统 | 状态与恢复 | 未决动作、检查点与对账 | `pending-action-reconciliation` | 1172 | 3 | 0 | 4 | 1 | 0 |
| 27 | 关键技术 · 执行平台的子系统 | 状态与恢复 | 制品、备份与灾备 | `artifact-storage-dr` | 1297 | 3 | 0 | 0 | 2 | 0 |
| 28 | 关键技术 · 执行平台的子系统 | 调度与多租户 | 队列、租约与重试协议 | `queue-lease-protocol` | 1322 | 3 | 0 | 2 | 2 | 0 |
| 29 | 关键技术 · 执行平台的子系统 | 调度与多租户 | 分布式锁、fencing 与脑裂 | `fencing-split-brain` | 1315 | 2 | 0 | 2 | 0 | 0 |
| 30 | 关键技术 · 执行平台的子系统 | 调度与多租户 | Worker 池、取消传播与抢占 | `worker-pool-cancel` | 1240 | 3 | 1 | 3 | 0 | 0 |
| 31 | 关键技术 · 执行平台的子系统 | 调度与多租户 | 多租户、噪声邻居与侧信道 | `noisy-neighbor-isolation` | 1476 | 4 | 0 | 0 | 1 | 1 |
| 32 | 关键技术 · 执行平台的子系统 | 调度与多租户 | 配额、公平调度与准入控制 | `quota-fair-scheduling` | 1357 | 5 | 0 | 0 | 1 | 0 |
| 33 | 关键技术 · 执行平台的子系统 | 调度与多租户 | 会话亲和、迁移与状态外置 | `session-affinity` | 1569 | 2 | 0 | 0 | 1 | 0 |
| 34 | 关键技术 · 执行平台的子系统 | 弹性容量与成本 | 自动扩缩容与冷启动控制 | `autoscaling-cold-start` | 1323 | 3 | 0 | 2 | 1 | 1 |
| 35 | 关键技术 · 执行平台的子系统 | 弹性容量与成本 | 容量规划、排队与利用率 | `capacity-queueing` | 1368 | 3 | 0 | 0 | 0 | 1 |
| 36 | 关键技术 · 执行平台的子系统 | 弹性容量与成本 | 延迟分解与单位成本 | `latency-cost` | 1422 | 3 | 0 | 0 | 2 | 0 |
| 37 | 关键技术 · 执行平台的子系统 | 身份、网络与工具网关 | Agent 身份、委托与权限边界 | `agent-identity-delegation` | 1163 | 3 | 1 | 1 | 1 | 0 |
| 38 | 关键技术 · 执行平台的子系统 | 身份、网络与工具网关 | 凭证代理与密钥生命周期 | `credential-broker` | 1417 | 3 | 1 | 1 | 2 | 0 |
| 39 | 关键技术 · 执行平台的子系统 | 身份、网络与工具网关 | 租户网络隔离与受控出网 | `network-egress` | 1152 | 3 | 0 | 2 | 1 | 0 |
| 40 | 关键技术 · 执行平台的子系统 | 身份、网络与工具网关 | 工具注册中心与 Schema 版本 | `tool-registry` | 1211 | 3 | 0 | 2 | 2 | 0 |
| 41 | 关键技术 · 执行平台的子系统 | 身份、网络与工具网关 | MCP 与工具协议网关 | `mcp-gateway` | 1318 | 3 | 1 | 3 | 1 | 0 |
| 42 | 关键技术 · 执行平台的子系统 | 安全、供应链与治理 | 威胁建模与不可信输入隔离 | `threat-model` | 1498 | 3 | 0 | 0 | 2 | 0 |
| 43 | 关键技术 · 执行平台的子系统 | 安全、供应链与治理 | 运行时检测、隔离处置与取证 | `runtime-threat-response` | 1370 | 3 | 0 | 0 | 2 | 0 |
| 44 | 关键技术 · 执行平台的子系统 | 安全、供应链与治理 | 供应链信任：镜像、依赖、SBOM 与签名 | `supply-chain` | 1198 | 3 | 0 | 2 | 1 | 0 |
| 45 | 关键技术 · 执行平台的子系统 | 安全、供应链与治理 | 隐私、审计留存与合规治理 | `privacy-audit` | 1184 | 4 | 0 | 0 | 1 | 0 |
| 46 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现沙箱池与生命周期服务 | `build-sandbox-pool` | 1207 | 3 | 1 | 5 | 2 | 0 |
| 47 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现会话状态与事件存储 | `build-session-store` | 1156 | 3 | 0 | 6 | 1 | 0 |
| 48 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现租约调度器与 Worker 池 | `build-lease-scheduler` | 1157 | 3 | 0 | 8 | 1 | 0 |
| 49 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现凭证代理与工具/MCP 网关 | `build-tool-gateway` | 1238 | 3 | 1 | 5 | 1 | 0 |
| 50 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现追踪、审计与成本计量 | `build-observability-cost` | 1186 | 3 | 0 | 6 | 0 | 1 |
| 51 | 工程实现 · 从零搭建 Beacon 平台 | 平台组件实现 | 实现故障注入与恢复演练 | `build-fault-lab` | 1137 | 4 | 0 | 2 | 1 | 0 |
| 52 | 工程实现 · 从零搭建 Beacon 平台 | 集成与验收 | 集成蓝图：把组件装成可运营的平台 | `build-platform-blueprint` | 1177 | 4 | 1 | 1 | 2 | 0 |
| 53 | 生产实践 · 可靠性与安全运营 | 可靠性运营 | 平台 SLI/SLO 与错误预算 | `slo-error-budget` | 1242 | 3 | 0 | 0 | 1 | 0 |
| 54 | 生产实践 · 可靠性与安全运营 | 可靠性运营 | 生产可观测：追踪、指标、日志与告警 | `production-observability` | 1128 | 3 | 0 | 0 | 1 | 0 |
| 55 | 生产实践 · 可靠性与安全运营 | 可靠性运营 | 灰度发布、Schema 演进与回滚 | `release-rollout` | 1344 | 3 | 0 | 0 | 1 | 0 |
| 56 | 生产实践 · 可靠性与安全运营 | 可靠性运营 | 灾备、区域切换与恢复演练 | `disaster-recovery` | 1432 | 3 | 0 | 0 | 2 | 0 |
| 57 | 生产实践 · 可靠性与安全运营 | 运营与治理 | 事故响应与无责复盘 | `incident-response` | 1263 | 3 | 0 | 0 | 2 | 0 |
| 58 | 生产实践 · 可靠性与安全运营 | 运营与治理 | 成本运营、预算与单位经济 | `cost-operations` | 1259 | 3 | 0 | 0 | 1 | 0 |
| 59 | 生产实践 · 可靠性与安全运营 | 运营与治理 | 平台评估：负载、混沌与安全基准 | `platform-evaluation` | 1316 | 6 | 0 | 0 | 1 | 0 |
| 60 | 高级进阶 · 复杂形态与平台演进 | 会话与部署形态 | 长时有状态会话与可迁移恢复 | `long-running-sessions` | 1193 | 4 | 0 | 0 | 1 | 0 |
| 61 | 高级进阶 · 复杂形态与平台演进 | 会话与部署形态 | 托管、自托管与混合数据面 | `hybrid-self-hosted` | 1310 | 3 | 0 | 0 | 1 | 0 |
| 62 | 高级进阶 · 复杂形态与平台演进 | 会话与部署形态 | 多区域调度、声明式控制面与可移植性 | `multi-region-control-plane` | 1185 | 3 | 0 | 2 | 1 | 0 |
| 63 | 高级进阶 · 复杂形态与平台演进 | 领域平台与经济性 | 领域执行平台：Coding、Computer-Use、实时语音与 RL 环境 | `domain-platforms` | 1248 | 4 | 0 | 2 | 1 | 0 |
| 64 | 高级进阶 · 复杂形态与平台演进 | 领域平台与经济性 | 隔离等级、资源共享与单位经济学 | `isolation-economics` | 1270 | 3 | 0 | 0 | 1 | 1 |
| 65 | 专家专题 · 深水区 | 深水区专题 | 隔离引擎严重漏洞：止损、隔离与迁移 | `cve-response` | 1440 | 4 | 0 | 0 | 1 | 0 |
| 66 | 专家专题 · 深水区 | 深水区专题 | 缓存与快照隔离审计：跨租户泄露排查 | `cache-isolation-audit` | 1317 | 4 | 0 | 2 | 1 | 0 |
| 67 | 专家专题 · 深水区 | 深水区专题 | 事件日志与持久执行的 Schema 迁移与重放兼容 | `replay-migration` | 1164 | 3 | 0 | 2 | 1 | 0 |
| 68 | 专家专题 · 深水区 | 深水区专题 | 多租户公平与噪声邻居深水区 | `fairness-deep` | 1346 | 4 | 0 | 0 | 1 | 0 |
| 69 | 专家专题 · 深水区 | 深水区专题 | 自建、托管与多云端：TCO、锁定与退出条件 | `build-vs-buy-tco` | 1163 | 4 | 0 | 0 | 2 | 1 |
| 70 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿地图：如何判断新变化 | `frontier-map` | 1309 | 4 | 0 | 0 | 2 | 0 |
| 71 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：隔离引擎测量、机密容器与托管运行时 | `frontier-isolation-runtime` | 1254 | 4 | 0 | 0 | 0 | 0 |
| 72 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：长时恢复、身份委托与 MCP 供应链 | `frontier-durable-identity` | 1257 | 4 | 0 | 0 | 0 | 0 |
| 73 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：多租户公平、缓存隔离与 Agent 原生可观测 | `frontier-tenancy-observability` | 1215 | 4 | 0 | 0 | 0 | 0 |
| 74 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：启动密度经济、平台评估与可移植性 | `frontier-economics-portability` | 1304 | 4 | 0 | 0 | 0 | 0 |
| 75 | 面试与综合挑战 | 面试 | 面试地图与六类题 | `interview-map` | 1144 | 6 | 0 | 0 | 2 | 0 |
| 76 | 面试与综合挑战 | 面试 | 系统设计面试：45 分钟设计多租户沙箱平台 | `interview-system-design` | 1396 | 6 | 0 | 0 | 1 | 0 |
| 77 | 面试与综合挑战 | 面试 | 推导与估算题：容量、租约、快照、配额、SLO 与样本量 | `interview-derivations` | 1282 | 6 | 0 | 0 | 0 | 1 |
| 78 | 面试与综合挑战 | 面试 | 事故与追问题：从止血到机制修复 | `interview-incidents` | 1431 | 5 | 0 | 0 | 1 | 0 |
| 79 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战 | `capstone-challenges` | 1685 | 6 | 0 | 0 | 2 | 0 |
| 80 | 面试与综合挑战 | 综合挑战与成长 | 成长路线、作品集与技术判断 | `career-growth` | 1259 | 4 | 0 | 0 | 1 | 0 |

## 40 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| AI-C01 | 平台定位、分层与责任边界 | 平台架构与生命周期契约 | 51 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C02 | Agent 会话生命周期与 API 契约 | 平台架构与生命周期契约 | 28 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C03 | Harness 集成与运行时接口 | 平台架构与生命周期契约 | 36 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C04 | Linux 隔离原语与运行时加固 | 沙箱隔离与工作区 | 43 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C05 | 隔离引擎选型与多租户安全边界 | 沙箱隔离与工作区 | 43 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C06 | 快照、恢复、预热池与 fork | 沙箱隔离与工作区 | 46 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C07 | 启动性能、主机运行时与执行密度 | 沙箱隔离与工作区 | 42 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C08 | 工作区、工件生命周期与回滚 | 沙箱隔离与工作区 | 38 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C09 | 领域执行环境与工作负载适配 | 沙箱隔离与工作区 | 2 | `workspace-lifecycle` `domain-platforms` |
| AI-C10 | 运行状态模型与事务边界 | 状态、持久化与恢复 | 38 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C11 | 事件日志、事件溯源与审计轨迹 | 状态、持久化与恢复 | 36 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C12 | 检查点、幂等键与未决动作对账 | 状态、持久化与恢复 | 28 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C13 | 持久执行、确定性重放与工作流版本 | 状态、持久化与恢复 | 26 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C14 | 制品存储、备份与灾备 | 状态、持久化与恢复 | 36 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C15 | 任务队列、租约与重试语义 | 调度、租约与多租户 | 35 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C16 | 分布式锁、fencing 与脑裂防护 | 调度、租约与多租户 | 31 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C17 | Worker 池、取消传播与抢占 | 调度、租约与多租户 | 35 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C18 | 多租户隔离、噪声邻居与侧信道 | 调度、租约与多租户 | 39 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C19 | 配额、公平调度与准入控制 | 调度、租约与多租户 | 41 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C20 | 会话亲和、重调度与状态外置 | 调度、租约与多租户 | 38 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C21 | 自动扩缩容与冷启动控制 | 弹性容量与成本 | 22 | `what-is-agent-infra` `agent-infra-principles` `isolation-tenancy-model` |
| AI-C22 | 容量规划、排队与利用率 | 弹性容量与成本 | 25 | `what-is-agent-infra` `agent-infra-principles` `reliability-measurement-basics` |
| AI-C23 | 延迟分解与尾延迟治理 | 弹性容量与成本 | 26 | `a-day-in-agent-infra` `agent-infra-principles` `how-to-read-this-book` |
| AI-C24 | 用量计量、成本归因与单位经济 | 弹性容量与成本 | 38 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-principles` |
| AI-C25 | 工作负载/Agent 身份与委托授权 | 身份、网络与工具网关 | 24 | `agent-infra-history` `agent-infra-principles` `container-vm-basics` |
| AI-C26 | 凭证代理、密钥生命周期与隔离 | 身份、网络与工具网关 | 26 | `agent-infra-history` `agent-infra-principles` `container-vm-basics` |
| AI-C27 | 租户网络隔离与受控出网 | 身份、网络与工具网关 | 30 | `agent-infra-history` `agent-infra-principles` `container-vm-basics` |
| AI-C28 | 工具注册中心、Schema 版本与发现 | 身份、网络与工具网关 | 6 | `harness-runtime-contract` `credential-broker` `tool-registry` |
| AI-C29 | MCP/协议网关与调用策略 | 身份、网络与工具网关 | 6 | `harness-runtime-contract` `credential-broker` `tool-registry` |
| AI-C30 | 威胁建模与不可信输入隔离 | 安全、供应链与治理 | 24 | `agent-infra-history` `agent-infra-principles` `container-vm-basics` |
| AI-C31 | 运行时威胁检测、隔离处置与取证 | 安全、供应链与治理 | 47 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C32 | 供应链信任、SBOM 与制品签名 | 安全、供应链与治理 | 43 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C33 | 隐私、审计留存与合规治理 | 安全、供应链与治理 | 43 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C34 | 分布式追踪与 Agent Span 建模 | 可靠性、可观测与演进 | 23 | `a-day-in-agent-infra` `agent-infra-principles` `how-to-read-this-book` |
| AI-C35 | 指标、日志、告警与可观测成本 | 可靠性、可观测与演进 | 41 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C36 | SLI/SLO、错误预算与平台可靠性 | 可靠性、可观测与演进 | 35 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C37 | 灰度发布、Schema 演进与回滚 | 可靠性、可观测与演进 | 55 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C38 | 灾备、事故响应与运维演练 | 可靠性、可观测与演进 | 35 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| AI-C39 | 平台评估、负载/故障注入与消融 | 可靠性、可观测与演进 | 25 | `a-day-in-agent-infra` `agent-infra-principles` `how-to-read-this-book` |
| AI-C40 | 技术演进、范围选择与自建/托管判断 | 可靠性、可观测与演进 | 32 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | 隔离引擎安全测量与机密容器 | pilot | 51 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF2 | 托管 Agent 运行时与自托管数据面 | pilot | 58 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF3 | 长时有状态会话、持久执行与可迁移恢复 | pilot | 61 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF4 | Agent 身份委托、凭证代理与工具/MCP 供应链 | pilot | 27 | `agent-infra-history` `agent-infra-principles` `container-vm-basics` |
| RF5 | 多租户公平、缓存隔离与噪声邻居治理 | pilot | 64 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF6 | Agent 原生可观测、审计与成本计量 | mainstream | 41 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF7 | Agent 任务级 SLO、错误预算与渐进发布 | mainstream | 44 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF8 | 沙箱启动、快照预热与密度经济 | mainstream | 46 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |
| RF9 | 平台评估、混沌/安全基准与可复现证据 | pilot | 25 | `a-day-in-agent-infra` `agent-infra-principles` `how-to-read-this-book` |
| RF10 | 自托管/多云端可移植性与自建-托管决策 | watch | 56 | `what-is-agent-infra` `a-day-in-agent-infra` `agent-infra-history` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role agent-infra-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-agent-infra.json`。
