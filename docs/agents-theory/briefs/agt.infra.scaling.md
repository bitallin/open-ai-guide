# 写作简报 · 多租户与弹性扩缩容

- 主题 ID：`agt.infra.scaling`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/scaling.md`
- 单元目录：`src/content/handbook/agents/infra/scaling/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.infra.scheduling, sys.inf.reliability
- 相关主题：sys.inf.serving, agt.infra.deployment
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 平台如何在多租户下隔离资源并随负载伸缩：租户、项目与命名空间的逻辑边界，基于队列深度或并发度的自动扩缩容，冷启动与预热池，会话亲和带来的有状态调度问题，以及容量规划中利用率、排队延迟与成本的权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 多租户模型：租户、项目与命名空间（`agt.infra.scaling.tenancy`）
- 文件：`src/content/handbook/agents/infra/scaling/tenancy.md`
- order：1
- 摘要：平台通常在控制面为租户建立命名空间与配额，在数据面为任务打租户标签并隔离网络与存储；需要区分共享池与专属池，明确噪声邻居、跨租户数据泄露和配额继承规则，并为跨租户管理员设计审计。
- 必须覆盖的要点：
  - 租户/项目/命名空间三级逻辑边界对应配额、权限与计费归属
  - 共享池提高利用率但放大噪声邻居风险，专属池用成本换稳定延迟
  - 数据面以租户前缀隔离对象存储与日志索引，查询时强制带租户条件
  - 管理员跨租户操作走独立审批与审计通道，避免隐式越权
  - 控制面以 Operator/CRD 表达租户配额与命名空间；成本维度与租户边界对齐
- 绑定来源 ID：k8s-concepts、k8s-operator、focus-spec

### 2. 弹性扩缩容与冷启动控制（`agt.infra.scaling.autoscaling`）
- 文件：`src/content/handbook/agents/infra/scaling/autoscaling.md`
- order：2
- 摘要：扩缩容可由队列长度、并发请求数或资源利用率驱动，缩到零节省成本但带来冷启动；平台常用预热池、容器镜像预拉取、microVM 快照恢复和轻量运行时降低首任务延迟，同时为突发流量预留冗余。
- 必须覆盖的要点：
  - 以队列深度、待处理并发和 P95 延迟作为扩容信号，而非仅看 CPU
  - scale-to-zero 与预热池权衡成本与首任务延迟，需设置最小常驻副本
  - Firecracker 快照/恢复等机制可把沙箱启动耗时从秒级压低
  - 缩容需排空在途任务并设置稳定窗口，避免抖动和任务被中途终止
  - 冷启动由快照/恢复与预热池解决，机制见执行状态快照单元；缩容需排空与稳定窗口
- 绑定来源 ID：firecracker-docs、k8s-concepts、firecracker-snapshot-docs、daytona-docs、gvisor-checkpoint-restore

### 3. 会话亲和与有状态调度（`agt.infra.scaling.session-affinity`）
- 文件：`src/content/handbook/agents/infra/scaling/session-affinity.md`
- order：3
- 摘要：Agent 的沙箱文件系统、缓存和长连接通常与特定 worker 绑定，需要按会话 ID 做粘性路由；亲和提高命中率却降低负载均衡弹性，节点故障时还必须迁移或重建状态，因此应尽量把可持久状态外置以支持重新调度。
- 必须覆盖的要点：
  - 按会话或运行 ID 做一致性哈希路由，保持工作区与缓存局部性
  - 亲和到期或节点驱逐时，需从持久存储恢复状态并重建沙箱
  - 把会话状态外置到数据库或对象存储，降低对特定 worker 的依赖
  - 负载不均时通过重新平衡迁移空闲会话，同时避免频繁抖动
  - 会话状态外置到持久执行引擎或数据库以支持重调度；持久化沙箱/快照的亲和代价
- 绑定来源 ID：k8s-concepts、restate-docs、temporal-docs、e2b-docs、daytona-docs

### 4. 容量规划、排队与成本权衡（`agt.infra.scaling.capacity`）
- 文件：`src/content/handbook/agents/infra/scaling/capacity.md`
- order：4
- 摘要：容量规划要回答给定到达率与任务时长下需要多少并发沙箱和模型配额才能满足延迟目标；排队论与利特尔法则帮助估算排队长度和等待时间，但 Agent 任务长度重尾、工具调用有外部抖动，必须用实测分位数而非均值。
- 必须覆盖的要点：
  - 利特尔法则 L=λW 把到达率、系统内任务数与平均停留时间联系起来
  - 高利用率会非线性放大排队延迟，需为目标延迟保留容量余量
  - 按分位数而非均值规划容量，应对长尾任务和外部工具抖动
  - spot 实例与延迟不敏感批处理可降低成本，但要有中断处理与重试
  - 容量规划以排队论基本结论为准（不依赖 K8s 文档）；Agent 任务长尾与外部工具抖动需用分位数，GPU 服务与沙箱容量边界见 sys.inf.serving
- 绑定来源 ID：k8s-concepts、temporal-docs、k8s-operator

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `firecracker-docs` · docs · 2026 · Firecracker Documentation — Amazon Web Services；官方文档；快照/恢复与设备模型 https://firecracker-microvm.github.io/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `focus-spec` · standard · 2026 · FOCUS: FinOps Open Cost and Usage Specification — FinOps Foundation；开放规范（2026-12-25 访问）；规范化云、AI、SaaS 等账单与用量数据，支撑跨供应商成本归因与计费口径 https://focus.finops.org/
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs

单元绑定来源：
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `firecracker-docs` · docs · 2026 · Firecracker Documentation — Amazon Web Services；官方文档；快照/恢复与设备模型 https://firecracker-microvm.github.io/
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `focus-spec` · standard · 2026 · FOCUS: FinOps Open Cost and Usage Specification — FinOps Foundation；开放规范（2026-12-25 访问）；规范化云、AI、SaaS 等账单与用量数据，支撑跨供应商成本归因与计费口径 https://focus.finops.org/
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「方法分化」：落地路线出现分化：轻量容器与用户态内核追求密度和兼容性，microVM 与 Kata 追求强隔离；有的平台以集中式调度器和常驻池管理长时任务，有的采用按请求创建、用完即销毁的无状态沙箱；企业也在自建平台与托管沙箱服务之间选择。（局限：不同路线在冷启动、成本、运维复杂度与安全证明之间各有短板，尚无统一最优解。）
- 阶段「当前主流」：当前主流平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，通过 MCP 网关统一接入工具并以策略引擎控制权限，用 OpenTelemetry 追踪模型与工具调用并按租户归因 token 成本，同时以 SBOM、默认拒绝网络策略与密钥代理构成安全基线。（局限：组件繁多导致攻击面与运维负担增加，跨组件的身份、配额与策略一致性仍依赖严密集成。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
