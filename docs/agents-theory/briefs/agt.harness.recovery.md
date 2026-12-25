# 写作简报 · 持久化、幂等与故障恢复

- 主题 ID：`agt.harness.recovery`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/recovery.md`
- 单元目录：`src/content/handbook/agents/harness/recovery/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop
- 相关主题：agt.infra.persistence, agt.infra.scheduling, sys.train.cluster
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

长任务会遇到进程崩溃、工具超时、限流与部分成功；本主题覆盖操作 ID 与幂等、检查点与事件日志、租约与超时、未决动作对账以及可恢复状态设计。

## 本模块知识单元（按顺序写独立文件）

### 1. 检查点与事件日志（`agt.harness.recovery.checkpoint`）
- 文件：`src/content/handbook/agents/harness/recovery/checkpoint.md`
- order：1
- 摘要：把任务状态、对话与工具调用记录以事件或快照持久化，使进程重启后能从最近检查点恢复；事件日志还是审计与重放的基础。
- 必须覆盖的要点：
  - 事件溯源：追加不可变事件，由重放得到当前状态
  - 检查点粒度权衡：每步或阶段边界，平衡存储与重做代价
  - LangGraph checkpointer 与 Temporal 工作流历史是典型实现
  - 恢复时校验外部副作用是否已发生，避免重复执行
- 绑定来源 ID：langgraph-persistence、temporal-docs

### 2. 操作 ID 与幂等（`agt.harness.recovery.idempotency`）
- 文件：`src/content/handbook/agents/harness/recovery/idempotency.md`
- order：2
- 摘要：对可能重试的写操作分配稳定幂等键，让服务端识别重复请求并返回同一结果；幂等设计是安全重试与至少一次投递的前提。
- 必须覆盖的要点：
  - 幂等键由业务唯一标识生成，重试时复用而非重新生成
  - 服务端持久化键到结果的映射，重复请求返回缓存结果
  - 写工具与支付、通知等外部调用必须显式声明幂等性
  - 非幂等操作需先查询状态对账，或使用补偿与回滚
  - 幂等键与对账来自 API 与工作流工程实践；Agent 写工具必须显式声明幂等性
- 绑定来源 ID：stripe-idempotent、temporal-docs

### 3. 重试、租约与对账（`agt.harness.recovery.retry-lease`）
- 文件：`src/content/handbook/agents/harness/recovery/retry-lease.md`
- order：3
- 摘要：瞬时故障按退避重试，长任务用租约与心跳检测失联 worker；对账定期比较内部记录与外部真实状态，修复以为没做其实已做的分歧。
- 必须覆盖的要点：
  - 指数退避加抖动，区分可重试错误与永久错误
  - 租约带过期时间，超时后可被其他 worker 接管
  - 对账循环比较期望状态与实际状态并驱动收敛
  - Kubernetes controller 是对账循环的经典工程范式
- 绑定来源 ID：k8s-controllers、temporal-docs

### 4. 未决动作与崩溃一致性（`agt.harness.recovery.pending-actions`）
- 文件：`src/content/handbook/agents/harness/recovery/pending-actions.md`
- order：4
- 摘要：动作发出后结果未知是最难处理的阶段；harness 需记录 in-flight 动作，启动时恢复或确认其状态，再决定重试、补偿或升级人工。
- 必须覆盖的要点：
  - 动作生命周期：planned、dispatched、confirmed、unknown、failed
  - 启动时扫描未决动作，先探测外部状态再决定是否重放
  - 补偿事务用于跨系统失败后的反向操作
  - 人机中断时保存挂起状态，并带过期与升级策略
- 绑定来源 ID：temporal-docs、anthropic-long-harness

### 5. 故障注入与恢复测试（`agt.harness.recovery.durable-failure`）
- 文件：`src/content/handbook/agents/harness/recovery/durable-failure.md`
- order：5
- 摘要：恢复逻辑必须被测试：注入超时、500、重复响应与进程终止，验证幂等、对账与恢复路径在真实故障下成立。
- 必须覆盖的要点：
  - MCP-Injector 等工具在协议层注入永久、瞬态与间歇故障
  - 测试矩阵覆盖崩溃点、重试次数、部分响应与乱序
  - 观测指标：恢复时延、重复副作用次数、未决动作残留
  - 模型能力提升不自动带来容错，需独立验证 harness
  - MCP 永久、瞬态与间歇故障注入，检验幂等、对账与恢复路径
- 绑定来源 ID：mcp-faults-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/
- `stripe-idempotent` · docs · 2024 · Idempotent requests — Stripe；官方 API 文档；幂等键与重复请求语义 https://docs.stripe.com/api/idempotent_requests
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555

单元绑定来源：
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `k8s-controllers` · docs · 2024 · Kubernetes Documentation: Controllers — The Kubernetes Authors；官方文档；期望状态与实际状态的对账循环 https://kubernetes.io/docs/concepts/architecture/controller/
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555
- `stripe-idempotent` · docs · 2024 · Idempotent requests — Stripe；官方 API 文档；幂等键与重复请求语义 https://docs.stripe.com/api/idempotent_requests
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「核心瓶颈」：当任务延长到数十分钟、跨多文件与多服务时，上下文窗口溢出、工具错误、进程崩溃与不可逆副作用成为瓶颈；单靠更强模型无法解决，需要 harness 层机制。（局限：仅扩大上下文与增加模型规模不能消除循环与错误累积。）
- 阶段「方法分化」：路线分化：一是持久化执行路线（Temporal、检查点、事件日志、幂等与对账）；二是安全边界路线（CaMeL、审批、沙箱与注入防御）；三是专用 Agent 路线（Coding Agent 与 Computer-Use Agent）；四是子代理隔离路线。（局限：不同路线的延迟、成本与实现复杂度不同，缺少统一评估口径。）
- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）
- 阶段「开放问题」：开放问题包括：如何在不可信输入与工具生态中保证权限最小化与可验证边界；如何以可接受成本提供长任务级持久化与幂等；以及如何衡量 harness 对模型能力的增益与稳定性。（局限：缺少跨实现的标准化基准、预算归一化方法与形式化保证。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：核心阶段 · 上下文、权限与验证恢复
- Agent Infra 工程师（`agent-infra`）：核心阶段 · Harness 运行时集成

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
