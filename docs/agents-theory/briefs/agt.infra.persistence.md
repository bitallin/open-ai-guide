# 写作简报 · 状态存储与事件日志

- 主题 ID：`agt.infra.persistence`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/persistence.md`
- 单元目录：`src/content/handbook/agents/infra/persistence/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.networks
- 相关主题：agt.harness.recovery, agt.infra.observability
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题关注 Agent 运行状态的可靠落盘：以关系数据库或 SQLite 保存任务、步骤与工件，以追加式事件日志实现事件溯源和审计重放，以检查点、幂等键与一致性边界处理崩溃后的恢复，使长时任务可暂停、可恢复且不重复执行副作用。

## 本模块知识单元（按顺序写独立文件）

### 1. 状态存储与核心数据模型（`agt.infra.persistence.state-model`）
- 文件：`src/content/handbook/agents/infra/persistence/state-model.md`
- order：1
- 摘要：把 Agent 运行抽象为 run、task、step、artifact 等实体并落入关系表，用状态机字段记录排队、运行、暂停与终止；SQLite 的 WAL 模式适合单机低并发场景，PostgreSQL 提供事务与多写者并发，选择取决于吞吐与一致性要求。
- 必须覆盖的要点：
  - run/task/step/artifact 模型显式记录输入、输出、状态与重试次数
  - 状态迁移用条件更新与版本号实现乐观并发，避免并发写覆盖
  - SQLite WAL 允许多读一写并支持崩溃恢复，但写入仍由单写者串行化
  - 敏感工件不直接入库，保存对象存储引用与校验哈希
  - LangGraph 的 thread/checkpoint 状态模型与 run/task/step 关系表的映射
- 绑定来源 ID：sqlite-wal、postgres-isolation、langgraph-persistence、langgraph-docs

### 2. 事件日志与事件溯源（`agt.infra.persistence.event-log`）
- 文件：`src/content/handbook/agents/infra/persistence/event-log.md`
- order：2
- 摘要：事件溯源把每次状态变化写成不可变、追加式的事件流，当前状态由事件折叠得到；它能完整重放一次 Agent 运行、支持审计与调试，也要求事件 schema 演进、快照压缩与幂等消费者设计，否则日志膨胀且重放昂贵。
- 必须覆盖的要点：
  - 事件以 sequence 严格排序，包含类型、时间、关联 ID 与必要载荷
  - 状态由事件折叠得到，重放可用于复现失败轨迹与排查分歧
  - 定期对事件流做快照或压缩，控制重放时间与存储成本
  - 消费者按事件 ID 幂等处理，防止重放导致重复副作用
  - 持久执行的工作流历史就是事件日志，含活动结果、定时器与信号
- 绑定来源 ID：fowler-eventsourcing、temporal-docs、restate-docs

### 3. 检查点与幂等键（`agt.infra.persistence.checkpoint-idempotency`）
- 文件：`src/content/handbook/agents/infra/persistence/checkpoint-idempotency.md`
- order：3
- 摘要：在调用有副作用的工具前先记录意图与幂等键，调用完成后再写结果；若进程在两步之间崩溃，恢复时用相同幂等键重试即可由服务端或唯一约束去重。检查点让任务从最近已完成步骤继续，而非从头重放全部调用。
- 必须覆盖的要点：
  - 幂等键由运行 ID 与步骤 ID 确定性生成，不随重试变化
  - 数据库唯一约束与响应缓存共同实现请求去重，需定义冲突返回语义
  - 副作用与检查点之间存在窗口，必须假设至少一次执行并做去重设计
  - 检查点粒度权衡恢复成本、写入开销与幂等边界
  - DBOS/LangGraph 以数据库检查点实现恢复；幂等键需跨重放保持稳定
- 绑定来源 ID：stripe-idempotent、temporal-docs、dbos-docs、langgraph-persistence

### 4. 并发控制、一致性边界与恢复（`agt.infra.persistence.consistency-recovery`）
- 文件：`src/content/handbook/agents/infra/persistence/consistency-recovery.md`
- order：4
- 摘要：多个 worker 可能同时认领同一任务、更新同一工件；需要借助数据库隔离级别、CAS 或行锁建立一致性边界，并用事务性发件箱把数据库提交与消息发布绑定。灾难恢复依赖备份、时间点恢复与可重放的事件日志。
- 必须覆盖的要点：
  - 读已提交、可重复读与可序列化在并发认领和计数更新中的异常差异
  - CAS 或行级锁用于任务认领，防止两个 worker 同时执行同一任务
  - 事务性发件箱把状态写入与对外事件发布放进同一原子边界
  - 定期备份、时间点恢复演练与保留策略决定 RPO/RTO
  - 事务发件箱与工作流历史/活动提交的边界；K8s 控制器对账与 Lease 在恢复中的角色
- 绑定来源 ID：postgres-isolation、k8s-operator、k8s-leases、dbos-docs

### 5. 持久执行引擎与确定性重放（`agt.infra.persistence.durable-exec`）
- 文件：`src/content/handbook/agents/infra/persistence/durable-exec.md`
- order：5
- 摘要：持久执行把 Agent 循环写成可重放的工作流：引擎把每次活动调用、定时器、信号与随机结果追加进历史日志，崩溃后按历史确定性重放并只执行未完成步骤。Temporal、Restate、DBOS、Inngest 与 LangGraph checkpointer 分别代表外部编排、durable runtime、内嵌库与图状态检查点，其边界是副作用仍需幂等键与版本化管理。
- 必须覆盖的要点：
  - 工作流代码只做确定性逻辑，时钟、随机数、网络与 LLM 输出通过活动/步骤记录并在重放时从历史返回
  - 历史日志是唯一事实源：活动结果、定时器、信号与子工作流均写入事件，崩溃后从最近历史点恢复，不重复已提交步骤
  - 非确定性变更（改代码、分支或工具 schema）会破坏重放，需要工作流版本化、补丁标记或 continue-as-new 限制历史增长
  - 实现谱系：外部编排服务（Temporal）、依赖数据库的内嵌库（DBOS）、durable runtime（Restate）、事件驱动平台（Inngest）与图状态检查点（LangGraph）在部署与状态归属上取舍不同
  - 恰好一次只在引擎边界内成立：外部工具、支付与 API 副作用仍依赖幂等键、去重表与对账，信号/查询是人工审批与长时等待的入口
- 绑定来源 ID：temporal-docs、restate-docs、dbos-docs、inngest-docs、langgraph-persistence、stripe-idempotent

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `fowler-eventsourcing` · blog · 2005 · Event Sourcing — Martin Fowler；经典工程文章；以事件序列作为事实来源 https://martinfowler.com/eaaDev/EventSourcing.html
- `sqlite-wal` · docs · 2025 · Write-Ahead Logging — SQLite Development Team；官方文档；WAL 模式、检查点与并发读 https://www.sqlite.org/wal.html
- `stripe-idempotent` · docs · 2024 · Idempotent requests — Stripe；官方 API 文档；幂等键与重复请求语义 https://docs.stripe.com/api/idempotent_requests
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `dbos-docs` · docs · 2026 · DBOS Documentation — DBOS；官方文档（2026-12-25 访问）；以库/注解方式把工作流状态持久化到数据库的 durable execution 框架，覆盖 Python/TS/Go/Java/Rust https://docs.dbos.dev/
- `inngest-docs` · docs · 2026 · Inngest Documentation — Inngest；官方文档（2026-12-25 访问）；事件驱动的 durable workflows/endpoints/agents，步骤化执行、流控、取消与沙箱 https://www.inngest.com/docs
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

单元绑定来源：
- `dbos-docs` · docs · 2026 · DBOS Documentation — DBOS；官方文档（2026-12-25 访问）；以库/注解方式把工作流状态持久化到数据库的 durable execution 框架，覆盖 Python/TS/Go/Java/Rust https://docs.dbos.dev/
- `fowler-eventsourcing` · blog · 2005 · Event Sourcing — Martin Fowler；经典工程文章；以事件序列作为事实来源 https://martinfowler.com/eaaDev/EventSourcing.html
- `inngest-docs` · docs · 2026 · Inngest Documentation — Inngest；官方文档（2026-12-25 访问）；事件驱动的 durable workflows/endpoints/agents，步骤化执行、流控、取消与沙箱 https://www.inngest.com/docs
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `postgres-isolation` · docs · 2026 · PostgreSQL Documentation: Transaction Isolation — PostgreSQL Global Development Group；官方文档；隔离级别与并发异常 https://www.postgresql.org/docs/current/transaction-iso.html
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `sqlite-wal` · docs · 2025 · Write-Ahead Logging — SQLite Development Team；官方文档；WAL 模式、检查点与并发读 https://www.sqlite.org/wal.html
- `stripe-idempotent` · docs · 2024 · Idempotent requests — Stripe；官方 API 文档；幂等键与重复请求语义 https://docs.stripe.com/api/idempotent_requests
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「理论基础」：操作系统提供 namespace、cgroup、seccomp 与虚拟化等隔离原语；分布式系统理论给出租约、fencing token、幂等与事件溯源等一致性工具；可观测性领域则以 trace、span 与语义约定描述请求路径。这些理论共同回答了如何划定隔离边界、如何安全重试以及如何度量成本。（局限：通用理论不直接对应 Agent 的开放工具调用与长时任务，需把抽象映射到具体沙箱、队列与状态模型。）
- 阶段「技术突破」：平台开始组合多种隔离技术：Firecracker 等微虚拟机提供独立内核与快速启动，gVisor 在用户态实现系统调用接口，overlayfs 与 git worktree 为每个会话提供可丢弃、可回滚的工作区；队列引入租约、fencing token 与幂等键，状态转为追加事件日志和检查点，trace 与 GenAI 语义约定使每个模型和工具调用可追踪。（局限：强隔离带来启动延迟、内存占用与系统调用兼容性成本，事件日志与检查点增加存储和实现复杂度。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）
- 阶段「开放问题」：开放问题包括：如何在不牺牲冷启动和密度的前提下给出可验证的隔离保证；如何为跨会话长期记忆设计租户隔离与遗忘机制；如何在多模型多工具链路中精确归因成本与故障；以及如何把 SLO、审计与灾难恢复要求固化为可自动验证的平台契约。（局限：这些问题牵涉安全、性能与经济性的根本权衡，现有基准和形式化保证都还不充分。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
