# 写作简报 · 队列、租约、并发与配额

- 主题 ID：`agt.infra.scheduling`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/scheduling.md`
- 单元目录：`src/content/handbook/agents/infra/scheduling/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os, fnd.eng.networks, sys.train.cluster
- 相关主题：sys.inf.serving
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论如何把大量 Agent 任务可靠地分配给有限执行资源：队列与租约保证任务不丢不重，分布式锁与 fencing token 防止脑裂写入，worker pool、取消传播与抢占控制并发，配额和限流则保护多租户共享平台不被单一任务拖垮。

## 本模块知识单元（按顺序写独立文件）

### 1. 任务队列与租约语义（`agt.infra.scheduling.queue-leases`）
- 文件：`src/content/handbook/agents/infra/scheduling/queue-leases.md`
- order：1
- 摘要：队列系统通常提供至少一次投递：worker 取走任务后获得带可见性超时的租约，处理期间需续租心跳，崩溃后租约到期由其他 worker 接管。Agent 任务因副作用多，必须配合幂等键和死信队列才能安全重试。
- 必须覆盖的要点：
  - 可见性超时与心跳续租决定任务何时被重新投递，超时过短会放大重复执行
  - 至少一次语义要求下游副作用幂等，否则每次重试都可能产生重复外部动作
  - 超过最大重试次数的任务进入死信队列并告警，避免无限循环消耗资源
  - 延迟队列与优先级队列用于区分交互式请求与离线批处理任务
  - 持久执行引擎用工作流历史与所有权实现租约；可见性超时与续期语义见 Temporal/Inngest
- 绑定来源 ID：temporal-docs、kleppmann-locking、inngest-docs、restate-docs、dbos-docs

### 2. 分布式锁、fencing token 与脑裂（`agt.infra.scheduling.fencing`）
- 文件：`src/content/handbook/agents/infra/scheduling/fencing.md`
- order：2
- 摘要：持有租约的 worker 可能因 GC 停顿或时钟漂移在锁已失效后继续写入；fencing token 是随每次加锁单调递增的编号，存储层拒绝编号更小的写请求，从而把过期持有者隔离在一致性边界之外。
- 必须覆盖的要点：
  - 基于租约的锁在进程暂停、网络分区时不能保证持有者及时停止写入
  - fencing token 单调递增并由被保护资源校验，可拒绝过期 leader 的写操作
  - 依赖墙上时钟判断锁过期存在风险，安全关键路径应使用带令牌校验的存储
  - Redlock 等基于多节点的锁算法在时钟假设与网络延迟下受到批评
  - Kubernetes Lease 只是带 resourceVersion 乐观并发的协调对象，不向存储传递单调 fencing token；被保护资源需用条件写或 epoch 校验拒绝旧持有者
- 绑定来源 ID：kleppmann-locking、k8s-leases、temporal-docs

### 3. Worker pool、并发上限与抢占取消（`agt.infra.scheduling.worker-pool`）
- 文件：`src/content/handbook/agents/infra/scheduling/worker-pool.md`
- order：3
- 摘要：Worker pool 用有界并发控制同时运行的任务数，配合信号量、背压与优先级队列防止资源过载；取消需要沿调用链传播到沙箱、HTTP 请求与模型调用，并释放已占用的配额与文件句柄，抢占则应保存检查点以便恢复。
- 必须覆盖的要点：
  - 固定上限的 worker 池与信号量限制并发，超出容量的任务排队并施加背压
  - 取消信号需传播到子任务、工具调用与沙箱进程，避免僵尸任务继续计费
  - 高优先级任务抢占低优先级任务时先持久化检查点再终止立即恢复
  - 长时任务分段执行并上报心跳，便于调度器检测卡死并重新分配
  - 流控、并发上限与取消由平台（Inngest flow control、K8s 控制器）与队列水位共同实施
- 绑定来源 ID：k8s-concepts、inngest-docs、k8s-operator、k8s-leases

### 4. 配额、公平共享与限流（`agt.infra.scheduling.quota-rate`）
- 文件：`src/content/handbook/agents/infra/scheduling/quota-rate.md`
- order：4
- 摘要：多租户平台需要为租户、项目与单次运行设置资源配额和速率限制：令牌桶或漏桶约束 API 调用与工具调用频率，层级配额防止单个租户挤占集群，准入控制在高负载时拒绝或降级请求以保护系统整体稳定性。
- 必须覆盖的要点：
  - 按租户与项目两级配额约束并发数、token 预算和沙箱数量
  - 令牌桶允许突发流量，漏桶平滑输出，需与 429 和 Retry-After 语义配合
  - 准入控制根据队列水位拒绝低优先级请求，避免雪崩与长尾延迟
  - 配额使用率与拒绝率指标用于发现 noisy neighbor 并动态调整上限
  - 按租户/项目/步骤的多级配额与公平队列；429 与 Retry-After 语义
- 绑定来源 ID：k8s-concepts、inngest-docs、k8s-leases

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kleppmann-locking` · blog · 2016 · How to do distributed locking — Martin Kleppmann；工程博客（一手）；fencing token 与 Redlock 批评 https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/
- `inngest-docs` · docs · 2026 · Inngest Documentation — Inngest；官方文档（2026-12-25 访问）；事件驱动的 durable workflows/endpoints/agents，步骤化执行、流控、取消与沙箱 https://www.inngest.com/docs
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `dbos-docs` · docs · 2026 · DBOS Documentation — DBOS；官方文档（2026-12-25 访问）；以库/注解方式把工作流状态持久化到数据库的 durable execution 框架，覆盖 Python/TS/Go/Java/Rust https://docs.dbos.dev/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

单元绑定来源：
- `dbos-docs` · docs · 2026 · DBOS Documentation — DBOS；官方文档（2026-12-25 访问）；以库/注解方式把工作流状态持久化到数据库的 durable execution 框架，覆盖 Python/TS/Go/Java/Rust https://docs.dbos.dev/
- `inngest-docs` · docs · 2026 · Inngest Documentation — Inngest；官方文档（2026-12-25 访问）；事件驱动的 durable workflows/endpoints/agents，步骤化执行、流控、取消与沙箱 https://www.inngest.com/docs
- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `kleppmann-locking` · blog · 2016 · How to do distributed locking — Martin Kleppmann；工程博客（一手）；fencing token 与 Redlock 批评 https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「理论基础」：操作系统提供 namespace、cgroup、seccomp 与虚拟化等隔离原语；分布式系统理论给出租约、fencing token、幂等与事件溯源等一致性工具；可观测性领域则以 trace、span 与语义约定描述请求路径。这些理论共同回答了如何划定隔离边界、如何安全重试以及如何度量成本。（局限：通用理论不直接对应 Agent 的开放工具调用与长时任务，需把抽象映射到具体沙箱、队列与状态模型。）
- 阶段「核心瓶颈」：当并发租户增多后，共享内核的容器逃逸风险、并发 worker 重复执行任务、工作区残留与凭证泄露成为主要事故来源；请求链路跨越模型、工具与沙箱，没有统一 trace 就难以定位失败和计费。安全边界与运维可见性同时制约规模化。（局限：逐项修补配置无法消除结构性风险，也缺少可度量的 SLO 与配额，成本失控难以察觉。）
- 阶段「技术突破」：平台开始组合多种隔离技术：Firecracker 等微虚拟机提供独立内核与快速启动，gVisor 在用户态实现系统调用接口，overlayfs 与 git worktree 为每个会话提供可丢弃、可回滚的工作区；队列引入租约、fencing token 与幂等键，状态转为追加事件日志和检查点，trace 与 GenAI 语义约定使每个模型和工具调用可追踪。（局限：强隔离带来启动延迟、内存占用与系统调用兼容性成本，事件日志与检查点增加存储和实现复杂度。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
