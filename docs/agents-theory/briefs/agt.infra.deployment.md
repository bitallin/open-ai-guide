# 写作简报 · 平台部署与运维

- 主题 ID：`agt.infra.deployment`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/deployment.md`
- 单元目录：`src/content/handbook/agents/infra/deployment/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.infra.scaling, sys.inf.reliability
- 相关主题：agt.infra.observability, agt.harness.eval
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 平台上线后的持续运维：以 SLI/SLO 与错误预算定义可靠性目标，用金丝雀、蓝绿和功能开关做渐进式发布与回滚，设计备份、时间点恢复和容灾演练，并通过值班、事故复盘与升级节奏维持长期稳定。

## 本模块知识单元（按顺序写独立文件）

### 1. SLI、SLO 与错误预算（`agt.infra.deployment.slo`）
- 文件：`src/content/handbook/agents/infra/deployment/slo.md`
- order：1
- 摘要：平台需要先定义可测量的服务等级指标，如任务成功率、端到端延迟分位数与可用性，再设定 SLO 与错误预算；预算消耗速度决定发布冻结与优先级，Agent 场景还需区分系统错误与任务本身失败，避免把模型能力问题计入基础设施 SLO。
- 必须覆盖的要点：
  - SLI 需从用户视角定义，例如成功完成任务的比例与 P95 完成时间
  - SLO 与错误预算使可靠性与发布速度形成可量化的约束
  - 区分平台故障、外部工具故障与任务不可解，避免污染 SLO 口径
  - 多窗口燃烧率告警比静态阈值更早发现预算快速消耗
  - SLO 以用户视角的任务成功率/时延分位数定义，发布门禁消费 Argo Rollouts 分析指标；避免把模型能力失败计入基础设施 SLO
- 绑定来源 ID：otel-docs、argo-rollouts、k8s-operator

### 2. 渐进式发布、灰度与回滚（`agt.infra.deployment.rollout`）
- 文件：`src/content/handbook/agents/infra/deployment/rollout.md`
- order：2
- 摘要：新版本运行时、调度器或提示与模型配置的上线应采用金丝雀、蓝绿或功能开关逐步放量，按指标自动判定晋升或回滚；数据库与事件 schema 变更使用 expand-contract，保证新旧版本并存期间兼容，并固定运行所依赖的版本。
- 必须覆盖的要点：
  - 按百分比或租户分批放量，结合成功率、延迟与成本指标自动决策
  - 蓝绿与金丝雀降低大范围故障影响，回滚路径必须预先演练
  - schema 变更遵循先扩展、再迁移、后收缩，避免新旧版本不兼容
  - 模型、提示模板与工具 schema 均纳入版本化发布与回滚
  - 用 Argo Rollouts 分析模板按指标自动晋升/回滚；schema 遵循 expand-contract
- 绑定来源 ID：argo-rollouts、k8s-operator

### 3. 灾备、备份与恢复演练（`agt.infra.deployment.disaster-recovery`）
- 文件：`src/content/handbook/agents/infra/deployment/disaster-recovery.md`
- order：3
- 摘要：平台需明确 RPO 与 RTO：对状态数据库、事件日志与工件对象存储做定期备份和时间点恢复，跨可用区或区域复制关键元数据；灾备预案应包含降级模式与重放流程，并定期以真实备份演练恢复，而不是只检查备份任务状态。
- 必须覆盖的要点：
  - 按业务定义 RPO/RTO，并映射到备份频率、跨区复制与恢复步骤
  - 数据库时间点恢复与事件日志重放共同恢复任务状态
  - 降级模式可暂停新任务、只保留只读查询与关键队列处理
  - 定期做恢复演练并记录实际恢复时间，暴露依赖缺失
  - 持久执行历史与对象存储工件共同构成可重放恢复面；事件响应按 NIST SP 800-61r3 组织
- 绑定来源 ID：temporal-docs、postgres-isolation、nist-sp-800-61r3、restate-docs

### 4. 变更、值班与事故响应（`agt.infra.deployment.operations`）
- 文件：`src/content/handbook/agents/infra/deployment/operations.md`
- order：4
- 摘要：长期运维依赖清晰的变更审批、值班轮转与事故指挥体系：告警应关联 runbook，事故中先止血再定位，事后做无责复盘并跟踪改进项；同时管理 Kubernetes、运行时与依赖的升级节奏，避免版本漂移积累成一次性高风险变更。
- 必须覆盖的要点：
  - 每个高优先级告警绑定 runbook，包含确认、止损与升级路径
  - 事故响应明确指挥、沟通与记录角色，保持时间线可追溯
  - 无责复盘输出可跟踪的改进项与负责人，并验证关闭效果
  - 运行时与集群版本按计划小步升级，控制版本漂移与兼容风险
  - 值班与事故响应引 NIST SP 800-61r3（2025）；控制器与 Lease 支撑接管与故障切换
- 绑定来源 ID：k8s-concepts、nist-sp-800-61r3、k8s-operator、k8s-leases

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `argo-rollouts` · docs · 2026 · Argo Rollouts Documentation — Argo Project；官方文档；金丝雀、蓝绿与渐进式交付 https://argo-rollouts.readthedocs.io/en/stable/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/

单元绑定来源：
- `argo-rollouts` · docs · 2026 · Argo Rollouts Documentation — Argo Project；官方文档；金丝雀、蓝绿与渐进式交付 https://argo-rollouts.readthedocs.io/en/stable/
- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `k8s-leases` · docs · 2026 · Kubernetes Documentation: Leases — Kubernetes Authors；官方文档（2026-12-25 访问）；Lease 对象用于节点心跳与 leader election，依赖资源版本乐观并发；本身不是存储层 fencing token https://kubernetes.io/docs/concepts/architecture/leases/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `otel-docs` · docs · 2026 · OpenTelemetry Documentation — OpenTelemetry Authors；官方文档；traces/metrics/logs 与上下文传播 https://opentelemetry.io/docs/
- `postgres-isolation` · docs · 2026 · PostgreSQL Documentation: Transaction Isolation — PostgreSQL Global Development Group；官方文档；隔离级别与并发异常 https://www.postgresql.org/docs/current/transaction-iso.html
- `restate-docs` · docs · 2026 · Restate Documentation — Restate；官方文档（2026-12-25 访问）；面向 AI Agent、工作流与后端服务的 durable runtime，以普通代码实现持久执行与恢复 https://docs.restate.dev/
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「方法分化」：落地路线出现分化：轻量容器与用户态内核追求密度和兼容性，microVM 与 Kata 追求强隔离；有的平台以集中式调度器和常驻池管理长时任务，有的采用按请求创建、用完即销毁的无状态沙箱；企业也在自建平台与托管沙箱服务之间选择。（局限：不同路线在冷启动、成本、运维复杂度与安全证明之间各有短板，尚无统一最优解。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）
- 阶段「开放问题」：开放问题包括：如何在不牺牲冷启动和密度的前提下给出可验证的隔离保证；如何为跨会话长期记忆设计租户隔离与遗忘机制；如何在多模型多工具链路中精确归因成本与故障；以及如何把 SLO、审计与灾难恢复要求固化为可自动验证的平台契约。（局限：这些问题牵涉安全、性能与经济性的根本权衡，现有基准和形式化保证都还不充分。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
