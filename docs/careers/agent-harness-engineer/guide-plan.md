# Agent Harness 工程师岗位指南（Guide）· 课程设计与执行计划

- 开始日期：2026-12-28
- 状态：已完成（10 篇 / 27 章 / 73 页；自动与浏览器验收通过）
- 目标：把 `/guides/agent-harness-engineer/` 从 8 篇样板重构为从入门到专家的完整在线技术书。
- 依据：`docs/design/34-guide-system.md`（内容模型与阅读系统）、`docs/careers/agent-harness-engineer/`（40 能力 / 6 阶段 / 36 题 / 10 前沿 / 6 综合剧本）、`src/data/knowledge/`（63 主题 / 289 单元）。
- 参考体验：<https://harness-guide.com/zh/guide/what-is-harness/>（单页一概念、连续阅读、少即是多）。

## 1. 逆向教学设计（Backward Design）

### 1.1 终局能力（Expert outcomes）

读完并完成练习后，读者能够独立交付一个可验证、可恢复、可治理、可演进的 Agent 执行层：

1. **岗位判断**：说清 Harness / 应用 / Infra / 模型训练 / 平台 / 安全的边界，把交接写成接口、语义保证与故障归属；把 Harness 当作对模型能力的假设并在模型升级后复核。
2. **任务控制**：把任务目标写成可验证终态契约，设计显式状态机、预算、终止与升级语义，并在工作流、路由、并行、orchestrator-workers 与自主循环间做有理有据的选择。
3. **工具与协议**：设计工具契约、ACI、错误分类、幂等与并行/取消语义，接入 MCP / A2A / Skills / function calling 并说明其信任边界。
4. **上下文与记忆**：做 token 预算、装配、压缩、工件外置、跨会话交接与缓存布局，并用任务评估证明压缩不丢关键信息。
5. **安全边界**：把最小权限、审批、不可信输入数据流隔离、沙箱、凭证代理与审计做成可测试的运行时强制点。
6. **恢复与验证**：设计事件日志、检查点、幂等键、未决动作对账、取消/活锁控制，并用故障注入与可执行验证证明恢复正确。
7. **评估与归因**：用终态成功、pass^k、每成功成本、轨迹与受控消融做归因，报告样本量与不确定性，披露 harness 配置。
8. **领域与演进**：条件化使用子代理/高扇出，构建 Coding / Computer-Use / 深度研究 / 实时语音 Harness，并做性能、容量、版本、选型与事故响应判断。

### 1.2 学习证据（可观测验收）

- 每篇 2–4 条可检验 outcomes；篇末 Reflection + Exercise。
- 六个综合挑战（PB1–PB6）覆盖恢复、重复副作用、上下文成本、注入外泄、模型升级、多 Agent 上线。
- 面试主线：36 题六类（F/P/D/SD/FU/S）与三篇面试正文对应。
- 章间先修：基础 → 理论 → 关键技术 → 工程实现 → 生产 → 高级 → 专家 → 前沿 → 面试。
- 实践案例贯穿全书：**退款工单 Agent**（副作用、幂等、审批、恢复）与 **代码修复 Agent**（仓库、ACI、长时续跑、上下文）；后文一路复用与扩展。

### 1.3 覆盖映射（10 大板块 → 篇）

| 要求板块 | 篇 | 主要能力 |
| --- | --- | --- |
| 岗位认知 | 01 入门 | AH-C01 |
| 必要基础 | 02 基础 | 先修：模型、状态/事件、幂等、超时、信任边界、统计 |
| 核心理论 | 03 核心理论 | AH-C02–C05, C23–C24 |
| 关键技术 | 04 关键技术 | AH-C06–C30 |
| 工程实现 | 05 工程实现 | AH-C06–C25, C28 |
| 生产实践 | 06 生产实践 | AH-C26–C30, C36–C40 |
| 高级进阶 | 07 高级进阶 | AH-C31–C39 |
| 专家专题 | 08 专家专题 | AH-C17–C21, C27–C29, C38–C39 |
| 研究前沿 | 09 研究前沿 | RF1–RF10；C39–C40 |
| 面试与综合挑战 | 10 面试与综合挑战 | 全 40 能力 |

### 1.4 岗位能力分析摘要（来自 19 条 A 级岗位证据与能力模型）

- **8 个能力域**：架构与任务契约 → 工具执行与协议 → 上下文/记忆与工作区 → 安全/权限与沙箱 → 持久化/恢复与验证 → 评估/归因与可观测 → 编排与领域 Harness → 性能/演进与技术判断。
- **40 项能力（AH-C01–AH-C40）**：每项有职责陈述、学习目标、可观察检验、常见失败与面试题映射；四级资历 L1–L4 以范围、自主性、交付物、证据与边界区分。
- **6 个工作阶段（S0–S5）**：契约、假设与循环架构 → 工具/ACI/协议 → 上下文与安全边界 → 持久化、恢复与验证 → 评估、归因与可观测 → 编排、领域化与工程判断。
- **7 类交付物**：Harness 架构与状态机规范、工具契约与 ACI 规范、上下文与工作区策略、权限/审批/隔离方案、持久化与恢复设计 + 故障注入报告、验证/评估/归因报告、演进与选型备忘录。
- **8 个相邻角色边界**：Agent 应用、Agent Infra、模型后训练/研究、平台/Agent API、安全、Coding/IDE/Computer-Use 产品等；在本书第 1 篇以“一句话区分”给出。
- **课程含义**：能力域直接映射到 10 篇；每个能力在全书至少被 4 个页面的 atoms 覆盖（见 [guide-coverage.md](guide-coverage.md)）；交付物与综合挑战 PB1–PB6 对应；面试题 36 题按六类映射到面试三页。

## 2. 技术演进主线（写进 harness-history，贯穿全书）

1. **E1 提示链与 ReAct（2022–2023）**：把“思考—行动—观察”写进提示；能力来自模型，控制靠字符串。
2. **E2 自主 Agent、ACI 与显式状态（2023–2024）**：SWE-agent/ACI、CodeAct、LangGraph/Temporal 把状态与工具接口产品化。
3. **E3 上下文工程、协议与长时运行（2024–2025）**：MCP/A2A/Skills、上下文压缩/工件/缓存、initializer+worker、长时会话。
4. **E4 Harness 平台化与模型—Harness 协同（2025–2026）**：Managed Agents、Session/Environment/Vault 原语、假设过期与消融。
5. **E5 评估披露、协议故障与沙箱硬化（2026）**：Harness Disclosure、排行榜审计、MCP 故障、沙箱对比安全研究。
6. **E6 可验证长任务、可训练 Harness 与条件化编排（2026→）**：RL 环境、验证器、livelock、高扇出的条件化采用。

主线规律：**每代解决旧瓶颈并把瓶颈推到下一层**（能调工具→错误与并行；能长跑→上下文与崩溃；进生产→权限、成本、评估可比与升级）。新旧路线并行，不替代。

## 3. 全书结构（10 篇 / 27 章 / 73 页）

记号：`slug`｜核心问题｜关键内容｜atoms（frontmatter，至少 1 个，均可解析）｜外部来源（FurtherReading 选用 `source:<id>` 或直接 URL）。

### 第 1 篇 入门 · 岗位认知（5 页）
1. `what-is-agent-harness`（已有，润色）｜Harness 是什么、边界、四子系统与交付物｜`agt.harness.loop agt.harness.tools agt.harness.context agt.harness.permissions agt.harness.recovery`
2. `a-day-in-harness`（已有）｜真实事故的一天与工作流｜评估/恢复/权限/验证/循环
3. `harness-history`｜技术是怎样一层层长出来的｜E1–E6 年表、每代瓶颈、并行路线｜`agt.harness.loop agt.harness.context agt.harness.protocols agt.harness.permissions agt.harness.eval`；来源：`anthropic-agents-2024`, `swe-agent-2024`, `mcp-spec`, `anthropic-long-harness`, `harness-disclosure-2026`
4. `harness-principles`｜第一性原理：不变量与工程原则｜后果性不变量（权限/幂等/审计/终态验证）vs 可过时脚手架；默认拒绝、先持久化意图、先对账再重试、按终态评估、最小充分上下文、可逆优先｜`agt.harness.loop.co-design agt.harness.permissions.least-privilege agt.harness.recovery.idempotency agt.harness.verification.terminal agt.harness.eval`
5. `how-to-read-this-book`｜怎么读、怎么练、先修是什么｜10 篇地图、能力映射、两条贯穿案例、5 条背景路线、自检清单｜`agt.harness.loop agt.harness.eval`

### 第 2 篇 基础 · 必要基础（7 页）
6. `llm-action-basics`｜模型如何从“预测 token”到“提出动作”｜自回归采样、上下文窗口、工具 schema 与 structured outputs、随机性与不可靠性、模型知道/不知道什么｜`agt.found.llm agt.found.llm.* (use `agt.found.llm` + `core.reasoning.tools`)`；来源：`anthropic-tools`, `openai-function-calling`, `anthropic-structured-outputs`
7. `model-harness-assumptions`｜为什么 Harness 是对模型能力的假设｜假设账本字段、四个典型假设（规划/工具选择/验证/长上下文）、假设过期的信号、后果性不变量｜`agt.harness.loop.co-design agt.harness.loop`
8. `state-and-events`｜如何用状态、事件与转移描述执行｜状态/事件/守卫/副作用/不变量；事件溯源与确定性重放；事件 schema 演进｜`agt.harness.loop.state-machine agt.infra.persistence.event-log agt.infra.persistence.state-model`
9. `idempotency-and-delivery`｜至少一次投递下如何不重复｜at-least-once、exactly-once 幻象、幂等键、重试放大、查询/补偿、outbox｜`agt.harness.recovery.idempotency agt.harness.recovery.pending-actions agt.harness.recovery.retry-lease`；`stripe-idempotent`
10. `timeouts-and-retries`｜超时、取消、重试与背压｜deadline 传播、取消语义、指数退避+抖动公式、重试预算、熔断、Little 定律预览｜`agt.harness.loop.budget-control agt.harness.recovery.retry-lease agt.infra.scheduling.quota-rate`
11. `trust-boundaries`｜信任边界与最小权限的基本语言｜资产/威胁/控制、trust label、capability、默认拒绝、凭证不进入上下文｜`agt.harness.permissions.least-privilege agt.harness.permissions.untrusted agt.harness.permissions.sandbox-boundary`
12. `measures-and-uncertainty`｜怎样读懂一个成功率数字｜伯努利方差、Wilson 区间、配对比较、样本量、pass@k vs pass^k 预告、混淆变量｜`agt.harness.eval.reliability agt.harness.eval.terminal-success ev.eval.stats.ci ev.eval.stats.compare`

### 第 3 篇 核心理论 · 控制与验证（6 页）
13. `task-contract`｜如何把目标写成可验证的契约｜终态断言、不变量、五类退出状态、预算、验收条件、契约模板｜`agt.harness.loop.budget-control agt.harness.verification.terminal agt.harness.loop`
14. `agentic-loop`（已有，word-style 微调）｜状态机 + 预算 + 终止语义｜现状内容；补交叉链接到任务契约/验证/恢复
15. `orchestration-patterns`｜什么时候不该让模型自由转圈｜Anthropic workflow vs agent；chaining/routing/parallelization/orchestrator-workers/evaluator-optimizer；状态归属与确定性边界｜`agt.harness.patterns agt.harness.patterns.workflow-vs-agent agt.harness.patterns.evaluator-optimizer`
16. `verification-and-feedback`｜什么是“真正完成”｜验证器层级（测试/终态/不变量/critic/人审）、反馈结构、有界重试、验证器自身失效｜`agt.harness.verification agt.harness.verification.tests agt.harness.verification.critic agt.harness.verification.feedback-loop`
17. `co-design-and-scaffolding`｜模型升级后，旧 Harness 还有用吗｜假设账本、2×2 消融、交互效应、留/删/简化流程、灰度与回退、不能删的后果性不变量｜`agt.harness.loop.co-design agt.harness.eval.attribution`
18. `failure-taxonomy`｜一次失败，责任在谁｜模型/上下文/工具/编排/基础设施/评估器六层；首错定位；级联与放大；归因证据链｜`agt.harness.eval.attribution agt.harness.eval.trajectory agt.found.limits.error-compound`

### 第 4 篇 关键技术 · 执行层的子系统（19 页）
#### 章 8 工具、ACI 与协议
19. `tool-system`（已有）｜工具契约、错误分类、可靠性乘法、输出设计｜补 ACI/协议交叉链接
20. `tool-execution`｜工具超时/取消/并行/部分失败如何收口｜网关、幂等、超时→未知、并行与部分失败、输出截断、retryable 分类、性能预算｜`agt.harness.tools.errors agt.harness.tools.call-parse agt.harness.loop.side-effects agt.harness.recovery.pending-actions`
21. `aci-and-code-action`｜怎样为模型设计好用的动作空间｜ACI 原则（SWE-agent）、shell/文件/搜索、CodeAct、结构化工具 vs 代码、工具检索/按需加载｜`agt.harness.loop.code-action agt.harness.tools.retrieval agt.harness.coding.aci`
22. `tool-protocols`｜MCP、A2A、Skills 与 function calling 的差别与边界｜角色/原语/生命周期/信任/故障/版本；协议故障实证（2026）；何时自建网关｜`agt.harness.protocols agt.harness.protocols.mcp agt.harness.protocols.mcp-trust agt.harness.protocols.a2a agt.harness.protocols.skills`
#### 章 9 上下文、记忆与工作区
23. `context-and-memory`（已有）｜预算/装配/压缩/工件/记忆总览｜分拆参考到 24–26
24. `context-fidelity`｜压缩为什么会失忆、如何验证保真｜context rot、lost in the middle、RULER/NoLiMa、压缩触发与保留规则、结构化状态、压缩前后任务保真评估、ACON｜`agt.harness.context.compaction agt.harness.context.budget agt.found.limits.context-rot`
25. `memory-and-workspace`｜跨窗口/跨会话怎样不丢状态｜记忆类型、写入/遗忘/来源、交接包、工作区/文件系统、版本与冲突、初始器+worker 模式｜`agt.harness.context.memory-handoff agt.harness.context.artifacts agt.found.memory agt.infra.workspace`
26. `context-caching`｜如何让缓存真正省钱｜前缀缓存/KV 缓存、稳定前缀布局、失效原因、租户隔离、成本公式、缓存审计（2025 论文）｜`agt.harness.context.cache agt.infra.observability.cost`
#### 章 10 安全、权限与沙箱
27. `sandbox-and-guardrails`（已有）｜威胁、信任边界、最小权限、审批、沙箱总览｜删减重复细节→链接 28–30
28. `untrusted-input`｜被注入之后为什么还能控制损失｜直接/间接注入、数据流污染、来源标签、指令/数据隔离、最小化、注入回归；CaMeL、AgentDojo、ToolPriv｜`agt.harness.permissions.untrusted agt.harness.permissions.guardrails agt.harness.permissions.least-privilege`
29. `sandbox-engineering`｜隔离等级怎么选、代价是什么｜容器/gVisor/microVM、FS/网络/进程/配额、快照与启动延迟、逃逸面、隔离经济学、验证清单｜`agt.harness.permissions.sandbox-boundary agt.infra.runtime`（+ units `agt.infra.runtime.container-vs-vm`, `agt.infra.runtime.userspace-kernel`, `agt.infra.runtime.hardening`）
30. `credentials-and-audit`｜凭证与审计如何不成为新漏洞｜凭证代理、短期令牌、委托身份、OAuth/PKCE、审计字段、不可篡改日志、工具供应链与变更再审批｜`agt.harness.permissions.least-privilege agt.infra.security.secrets agt.infra.observability.audit agt.infra.tools.credential-broker`
#### 章 11 持久化与恢复
31. `durable-execution`｜恢复为什么不是重跑｜状态模型、事件日志、检查点、确定性重放、持久执行引擎（Temporal/Restate/DBOS）、版本迁移｜`agt.harness.recovery.checkpoint agt.infra.persistence.durable-exec agt.infra.persistence.checkpoint-idempotency`
32. `idempotency-and-reconciliation`｜结果未知时怎么办｜动作意图先落盘、in-flight、查询/补偿/升级、对账状态机、exactly-once 边界、审计｜`agt.harness.recovery.idempotency agt.harness.recovery.pending-actions agt.harness.recovery.retry-lease`
33. `cancellation-and-livelock`｜怎样保证任务真的会结束｜取消传播、截止时间、多维预算、无进展检测、重试风暴、委派活锁（livelock 2026）、降级｜`agt.harness.loop.budget-control agt.harness.recovery.retry-lease agt.harness.subagent.failure-propagation`
34. `fault-injection`｜怎样证明恢复逻辑真的成立｜故障矩阵（崩溃/超时/重复/分区/部分成功/畸形）、注入点、断言外部副作用次数、混沌实验与回归｜`agt.harness.recovery.durable-failure agt.harness.recovery.pending-actions`
#### 章 12 评估、轨迹与归因
35. `evaluation-and-attribution`（已有）｜终态成功、pass^k、成本、轨迹、归因总览｜删减重复统计推导→链接 36/38 与 `advanced-attribution`
36. `traces-and-telemetry`｜一次运行需要留下什么证据｜trace/span 模型、OTel GenAI 语义约定、模型/工具/沙箱/审批/子代理 span、artifact 关联、采样/脱敏/成本归属｜`agt.harness.eval.cost-observability agt.harness.eval.trajectory agt.infra.observability.tracing agt.infra.observability.genai-telemetry`
37. `benchmark-validity`｜榜单分数能说明什么｜构念效度、环境/判定器/预算可比性、harness 披露向量、排行榜审计（2026）、污染与持续基准、私有留出、pass@k 误读｜`agt.harness.eval.terminal-success agt.harness.eval.regression agt.harness.eval.disclosure`

### 第 5 篇 工程实现 · 动手构建（7 页）
38. `build-tool-gateway`｜实现一个校验、鉴权、幂等、截断的工具网关｜TS 或 Python 最小实现、schema 校验、错误映射、幂等存储、输出截断、单测｜`agt.harness.tools.call-parse agt.harness.tools.errors agt.harness.recovery.idempotency agt.harness.permissions.least-privilege`
39. `build-context-assembler`｜实现预算驱动的上下文组装器｜预算账本、优先级、压缩/外置、token 计数、快照测试、保真回归｜`agt.harness.context.budget agt.harness.context.compaction agt.harness.context.artifacts agt.harness.context.cache`
40. `build-durable-executor`｜实现事件日志、检查点、未决动作对账｜Python 实现、fsync、重放、租约/fencing、对账、故障注入测试｜`agt.harness.recovery.checkpoint agt.harness.recovery.idempotency agt.harness.recovery.pending-actions agt.harness.recovery.retry-lease`
41. `build-verifier`｜实现终态验证器与反馈闭环｜断言 DSL/检查器接口、结构化反馈、失败分类、有限重试、防验证器被“讨好”｜`agt.harness.verification.tests agt.harness.verification.terminal agt.harness.verification.feedback-loop`
42. `build-trace-eval`｜实现轨迹记录与回归评估流水线｜事件 schema、span 导出、评测 runner、Wilson/pass^k、报告与门禁｜`agt.harness.eval.trajectory agt.harness.eval.regression agt.harness.eval.reliability`
43. `lab-fault-injection`｜四个故障实验：崩溃窗口、重复响应、租约过期、取消传播｜逐实验步骤、断言、观察表、常见陷阱｜`agt.harness.recovery.durable-failure agt.harness.recovery.pending-actions agt.harness.loop.budget-control`
44. `build-a-resumable-harness`（已有，扩展交叉链接）｜把部件组装成最小可恢复 Harness｜保留现有代码与故障窗口表
### 第 6 篇 生产实践（5 页）
45. `production-observability`｜上线后看什么、何时告警｜SLI/SLO、错误预算、指标/日志/追踪、采样与脱敏、看板、告警分级、在环抽检｜`agt.harness.eval.cost-observability agt.harness.eval.regression agt.infra.observability.tracing`
46. `incident-response`｜一次重复退款事故如何止血、复盘、改进｜时间线、止血/回滚/kill switch、取证、影响评估、无责复盘、行动项与回归｜`agt.harness.eval.regression agt.harness.permissions.approval agt.harness.recovery.durable-failure`
47. `cost-and-capacity`｜每个成功任务为什么贵｜token/工具/沙箱/人工成本分解、Little 定律、缓存/批处理/路由、延迟分解、容量与配额、成本门禁｜`agt.harness.eval.cost-observability agt.harness.context.cache agt.infra.scaling`
48. `versioning-and-rollout`｜模型升级、Schema 变更如何不破坏契约｜模型快照、prompt/tool/state/trace 版本、expand-contract、灰度、回滚、canary 指标、兼容矩阵｜`agt.harness.tools.schema agt.harness.loop.co-design agt.harness.eval.regression`
49. `security-operations`｜安全不是一次审查｜威胁模型维护、红队、审批分析、审计留存、事件响应、合规映射、供应链治理、安全案例｜`agt.harness.permissions.guardrails agt.harness.permissions.approval agt.harness.permissions.untrusted`

### 第 7 篇 高级进阶（7 页）
50. `subagents-and-orchestration`｜什么时候该拆分、怎么拆才不失控｜上下文隔离、任务契约、结果 schema、权限/预算继承、fan-out/fan-in、失败传播、livelock、何时不用（Cognition）｜`agt.harness.subagent agt.harness.subagent.context-isolation agt.harness.subagent.parallel-delegation agt.harness.subagent.failure-propagation agt.harness.subagent.when-not`
51. `long-horizon-agents`｜任务跑几小时/几天，状态放哪｜initializer+worker、feature list JSON、progress log、git、context reset vs compaction、outcome-driven execution、人工检查点、会话恢复｜`agt.harness.context.memory-handoff agt.harness.recovery.checkpoint agt.harness.loop`
52. `coding-harness`｜编码 Agent 的执行层到底难在哪｜SWE-bench/Pro/rebench、仓库地图/检索、ACI、工作树/沙箱、补丁-测试-评审-回滚、Agentless 基线、OpenHands、多文件验证｜`agt.harness.coding agt.harness.coding.swebench agt.harness.coding.aci agt.harness.coding.repomap agt.harness.coding.patch-test`
53. `computer-use-harness`｜点击屏幕的 Agent 如何可靠｜截图/DOM/无障碍树、Set-of-Mark、动作空间、视觉定位、状态同步、重放、OSWorld/WebArena、不可逆动作保护、注入风险｜`agt.harness.computer agt.harness.computer.visual-grounding agt.harness.computer.cua`
54. `deep-research-harness`｜开放式问题如何做出可核验报告｜计划-搜索-阅读-综合循环、查询构造、来源甄别、证据归档、引用绑定、忠实性校验、DeepResearch Bench/BrowseComp、RL 训练｜`agt.harness.research agt.harness.research.loop agt.harness.research.synthesis agt.harness.research.eval`
55. `realtime-voice-harness`｜实时语音为何不能照搬文本循环｜流式管线、VAD/ASR/TTS 或端到端语音模型、全双工与打断、延迟预算、工具调用状态同步、语音评测与安全｜`agt.harness.realtime agt.harness.realtime.arch agt.harness.realtime.duplex agt.harness.realtime.tools agt.harness.realtime.eval`
56. `platform-selection`｜自建、框架还是托管｜自建 loop、编排框架（LangGraph/Temporal）、Agent SDK（OpenAI/Claude）、托管 Harness（Managed Agents）、沙箱平台（E2B/Daytona）；TCO/锁定/退出条件/试点｜`agt.harness.patterns.langgraph-orchestration agt.harness.patterns.workflow-vs-agent agt.infra.deployment`
### 第 8 篇 专家专题（6 页）
57. `advanced-attribution`｜如何用最少实验得到可信的归因｜配对任务、分层、因子设计、交互效应、预算归一化、McNemar、序贯检验、混杂与辛普森悖论、报告中位数/区间｜`agt.harness.eval.attribution agt.harness.eval.reliability ev.eval.stats.compare ev.res.experiment.ablation`
58. `durable-execution-deep`｜exactly-once、重放与版本迁移的边界｜at-least-once+幂等、fencing token、outbox、saga/补偿、事件 schema 演进、确定性重放约束、双层持久化｜`agt.harness.recovery.checkpoint agt.harness.recovery.pending-actions agt.infra.scheduling.fencing agt.infra.persistence.consistency-recovery`
59. `adversarial-security`｜攻击者知道你的防御后怎么办｜自适应注入、视觉注入、MCP 攻击、数据流架构（CaMeL）、taint、能力最小化、沙箱隔离经济学、红队与攻击集、纵深防御失效模式｜`agt.harness.permissions.untrusted agt.harness.permissions.sandbox-boundary ev.safe.attack.injection ev.safe.agent.mcp`
60. `protocol-supply-chain`｜协议与工具供应链的信任边界｜MCP 授权/资源元数据/工具描述投毒/版本漂移/恶意 server、A2A 身份与卡片、Skills 的权限面、签名/SBOM/变更再审批、故障注入｜`agt.harness.protocols.mcp agt.harness.protocols.mcp-trust agt.harness.protocols.a2a agt.harness.protocols.skills agt.infra.security.tool-supply`
61. `stable-api-contracts`｜怎样设计十年不漂移的 Harness 契约｜agent/session/environment/vault/event 原语、幂等 API、流式与恢复、状态机 API、版本策略、多租户语义、SL A/SLO 契约、迁移｜`agt.harness.eval.cost-observability app.product.api.agent-events app.product.api.protocol agt.infra.observability.audit`
62. `verifiability-limits`｜无法执行验证的任务怎么办｜可验证性谱系、critic/LLM judge 偏差、过程奖励、human review、奖励黑客/verifier hacking、形式化边界、用不变量替代终态、可验证性设计｜`agt.harness.verification.critic agt.harness.verification.terminal core.reasoning.verifier.limit ev.eval.judge.bias`
### 第 9 篇 研究前沿（6 页）
63. `frontier-map`｜2026 年前沿在解决什么｜前沿判断标准（失败边界/成本结构/可比性）、10 个专题状态、证据等级、如何读论文、观察信号｜`agt.harness.eval agt.harness.loop.co-design`
64. `frontier-co-design`｜模型—Harness 协同与可训练 Harness｜RF1/RF10、过时脚手架、可训练 harness、RL 环境、验证器奖励、奖励黑客、可迁移性｜`agt.harness.loop.co-design core.rl.agentic core.reasoning.verifier`
65. `frontier-long-horizon`｜长时有状态执行、上下文协同与记忆｜RF3/RF4、事件存储、压缩/工件/缓存协同、memory writers（2026）、outcome-driven execution、开放问题｜`agt.harness.recovery agt.harness.context agt.found.memory`
66. `frontier-security`｜安全-by-design、沙箱经济学与协议供应链｜RF5/RF6/RF7、自适应攻击、沙箱对比研究（2026）、MCP 故障与漏洞、agent 供应链、开放问题｜`agt.harness.permissions agt.harness.protocols agt.infra.runtime`
67. `frontier-evaluation`｜评估披露、轨迹归因与条件化多 Agent｜RF2/RF8/RF9、Harness Disclosure、排行榜审计、TRAIL、基准即软件、livelock、高扇出、开放问题｜`agt.harness.eval agt.harness.subagent agt.multi.failure`
68. `frontier-open-problems`｜真正未解的问题与个人研究路线｜三个开放问题组、可复现小研究设计、信息源与季度复盘、前沿风险与炒作识别｜`agt.harness.eval.disclosure agt.harness.loop.co-design`
### 第 10 篇 面试与综合挑战（5 页）
69. `interview-map`｜面试官在考什么｜六类 36 题地图、评分维度、答题骨架（结论-机制-数量级-边界-验证）、常见失误、如何用本书练习｜`agt.harness.loop agt.harness.eval`
70. `interview-system-design`｜50 分钟设计一个可恢复 Harness｜需求澄清→约束→架构→状态机→工具→安全→恢复→评估→演进；示例：托管长时 Agent 运行时；评分要点｜`agt.harness.loop agt.harness.recovery agt.harness.permissions agt.harness.eval`
71. `interview-deep-dives`｜六道推导题与高频追问｜pass^k/成本、上下文预算、检查点开销、容量、扇出验证、McNemar；各给思路与答案要点（不复制职业指南全部答案，引导练习）｜`agt.harness.eval agt.harness.context agt.harness.recovery agt.harness.subagent`
72. `capstone-challenges`｜六个综合挑战：从事故到上线｜PB1–PB6 的场景、目标、交付物、验收标准、提示；对应书内章节｜`agt.harness.recovery agt.harness.permissions agt.harness.context agt.harness.eval agt.harness.subagent`
73. `career-growth`｜从 L1 到 L4 的成长与专业影响力｜四级资历、5 条背景路线、作品集、开源/写作/演讲、持续学习与社区；如何保持内容更新｜`agt.harness.loop.co-design agt.harness.eval`

## 4. 写作与验证约定

- 每页：`title`、`summary`（≥20 字）、`updated: 2026-12-28`、2–6 个 `atoms`、2–4 条 `outcomes`；正文 1400–2200 中文字（复杂页可至 2500），以 `Insight` 开头；至少一个具体例子/代码/公式/图/表；至少一个 `Warning` 或 `Compare`；文末 `Reflection` + `Exercise` + `FurtherReading`（`topic:`/`unit:` 链接 + 1–3 个外部来源）；避免复制原子正文。
- 站点链接：站内 `/guides/<role>/<slug>/`；知识链接 `topic:`/`unit:`；外部链接用 `[标题](https://...)` 或 `[标题](source:<id>)`。
- 术语：首次出现给中英文与定义；全书中英术语表保持一致（见 §5）。
- 事实：数字/论文/协议版本必须能在 `sources.json` 或官方文档找到；不编造引文、不把 2026 预印本写成定论，标注"预印本/产品文档/经验观察"。
- 图表：Mermaid 围栏；不要用 `<` `>` 未转义；公式内只放数学符号。
- 验证：`npm run guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 的页数/组件断言同步更新。
- 进度：`guide-progress.md` 每批更新；不依赖口头记忆。

## 5. 术语与写法一致性

- 使用 **Harness**（不译）、**Agentic Loop**、**工具契约**、**终态验证**、**未决动作**、**对账**、**幂等键**、**检查点**、**工件**、**前缀缓存**、**审批**、**沙箱**、**轨迹**、**归因**、**披露**、**子代理/高扇出**。
- `pass@k` 是能力上限（至少一次成功），`pass^k` 是可靠性（连续 k 次全成功）；不混用。
- `outcome_unknown` 表示结果未知，不等于失败；`pending` 表示未决动作状态。
- 不写"绝对安全/100% 可靠/彻底解决"；写条件、边界与验证方法。

## 6. 执行阶段

1. ✅ 调研与设计（本地证据 + harness-guide.com + 关键官方资料来源）。
2. ✅ 基础与理论篇（第 1–3 篇）— 主笔写出，确立全书语感与术语。
3. ✅ 关键技术篇（第 4 篇）— 7 个章组分批创作。
4. ✅ 工程实现 / 生产 / 高级 / 专家 / 前沿 / 面试（第 5–10 篇）— 分批创作。
5. ✅ 集成：`books.json`、atoms 校验、测试更新、站内链接、landing、catalog/搜索。
6. ✅ 全书审校（完整性/连贯性/易读性/专业性/前沿性/实用性）与修复。
7. ✅ 构建、测试、浏览器/无障碍验收、发布到 87 端口、文档与报告。

最终结果：10 篇 / 27 章 / 73 页；正文约 141,304 汉字（平均 1,936 字/页，预计 508 分钟）；40/40 能力、63/63 职业主题、36/36 面试题、10/10 前沿经页面 atoms 覆盖；自动验收与浏览器验收通过，见 [guide-final-report.md](guide-final-report.md) 与 [guide-coverage.md](guide-coverage.md)。
