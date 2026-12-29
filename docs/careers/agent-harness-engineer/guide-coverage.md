# Agent Harness 工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-28
- 规模：10 篇 / 27 章 / 73 页；正文 141,435 个汉字（约 509 分钟）
- 平均每页：1937 个汉字
- 能力覆盖：40/40（按页面 atoms 与能力主题映射）
- 职业主题覆盖：63/63（63 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是 Agent Harness 工程师 | `what-is-agent-harness` | 1868 | 6 | 1 | 3 | 1 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 一个真实交付物与一天的工作流 | `a-day-in-harness` | 1723 | 5 | 0 | 2 | 1 | 0 |
| 3 | 入门 · 岗位认知 | 认识这个岗位 | Harness 的演进：从提示链到可恢复执行层 | `harness-history` | 2572 | 6 | 0 | 0 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 认识这个岗位 | 第一性原理：不变量、原则与反模式 | `harness-principles` | 2386 | 5 | 0 | 0 | 2 | 0 |
| 5 | 入门 · 岗位认知 | 阅读地图 | 如何使用这本书：地图、先修与贯穿案例 | `how-to-read-this-book` | 2275 | 3 | 0 | 0 | 1 | 0 |
| 6 | 基础 · 必要基础 | 模型如何行动 | 模型如何“行动”：上下文、采样与工具调用 | `llm-action-basics` | 1680 | 5 | 0 | 2 | 2 | 1 |
| 7 | 基础 · 必要基础 | 模型如何行动 | Harness 是对模型能力的假设 | `model-harness-assumptions` | 1728 | 3 | 0 | 2 | 1 | 0 |
| 8 | 基础 · 必要基础 | 系统可靠性的基本语言 | 状态、事件与转移：状态机的最小语言 | `state-and-events` | 1750 | 3 | 1 | 3 | 2 | 1 |
| 9 | 基础 · 必要基础 | 系统可靠性的基本语言 | 至少一次、幂等与未知结果 | `idempotency-and-delivery` | 1863 | 3 | 0 | 0 | 2 | 2 |
| 10 | 基础 · 必要基础 | 系统可靠性的基本语言 | 超时、取消、重试与背压 | `timeouts-and-retries` | 1663 | 3 | 0 | 2 | 2 | 2 |
| 11 | 基础 · 必要基础 | 安全与证据的基本语言 | 信任边界与最小权限 | `trust-boundaries` | 1680 | 3 | 1 | 1 | 2 | 0 |
| 12 | 基础 · 必要基础 | 安全与证据的基本语言 | 读懂指标：成功率、置信区间与配对比较 | `measures-and-uncertainty` | 1563 | 5 | 0 | 0 | 1 | 5 |
| 13 | 核心理论 · 控制与验证 | 任务、契约与循环 | 任务契约：把目标写成可验证的终态 | `task-contract` | 1599 | 4 | 0 | 2 | 1 | 0 |
| 14 | 核心理论 · 控制与验证 | 任务、契约与循环 | Agentic Loop 与控制语义 | `agentic-loop` | 1638 | 5 | 1 | 3 | 1 | 2 |
| 15 | 核心理论 · 控制与验证 | 任务、契约与循环 | 编排模式：从固定工作流到自主循环 | `orchestration-patterns` | 1709 | 7 | 1 | 1 | 1 | 0 |
| 16 | 核心理论 · 控制与验证 | 验证、协同与失效 | 验证与反馈闭环：怎样才算真正完成 | `verification-and-feedback` | 1623 | 6 | 0 | 4 | 1 | 0 |
| 17 | 核心理论 · 控制与验证 | 验证、协同与失效 | 模型—Harness 协同与过时脚手架 | `co-design-and-scaffolding` | 1792 | 3 | 0 | 0 | 2 | 1 |
| 18 | 核心理论 · 控制与验证 | 验证、协同与失效 | Agent 失效全景：从首错到责任组件 | `failure-taxonomy` | 1752 | 3 | 1 | 1 | 1 | 0 |
| 19 | 关键技术 · 执行层的子系统 | 工具、ACI 与协议 | Tool 系统与工具契约 | `tool-system` | 1925 | 5 | 1 | 5 | 1 | 2 |
| 20 | 关键技术 · 执行层的子系统 | 工具、ACI 与协议 | 执行语义：超时、取消、并行与部分失败 | `tool-execution` | 1751 | 4 | 1 | 5 | 1 | 0 |
| 21 | 关键技术 · 执行层的子系统 | 工具、ACI 与协议 | ACI 与动作空间：从工具调用到代码行动 | `aci-and-code-action` | 1597 | 4 | 0 | 4 | 2 | 0 |
| 22 | 关键技术 · 执行层的子系统 | 工具、ACI 与协议 | 协议与互操作：MCP、A2A、Skills 与 function calling | `tool-protocols` | 1696 | 6 | 0 | 0 | 1 | 0 |
| 23 | 关键技术 · 执行层的子系统 | 上下文、记忆与工作区 | 上下文组装与记忆 | `context-and-memory` | 2004 | 7 | 1 | 3 | 2 | 1 |
| 24 | 关键技术 · 执行层的子系统 | 上下文、记忆与工作区 | 上下文保真：压缩、位置效应与失效评估 | `context-fidelity` | 1859 | 5 | 0 | 2 | 1 | 0 |
| 25 | 关键技术 · 执行层的子系统 | 上下文、记忆与工作区 | 记忆、工作区与跨会话交接 | `memory-and-workspace` | 1664 | 5 | 0 | 4 | 1 | 0 |
| 26 | 关键技术 · 执行层的子系统 | 上下文、记忆与工作区 | 缓存布局、前缀稳定与成本 | `context-caching` | 1700 | 4 | 0 | 2 | 2 | 2 |
| 27 | 关键技术 · 执行层的子系统 | 安全、权限与沙箱 | Sandbox 与权限护栏 | `sandbox-and-guardrails` | 2091 | 6 | 1 | 3 | 1 | 1 |
| 28 | 关键技术 · 执行层的子系统 | 安全、权限与沙箱 | 不可信输入、提示注入与数据流隔离 | `untrusted-input` | 1869 | 5 | 0 | 0 | 0 | 1 |
| 29 | 关键技术 · 执行层的子系统 | 安全、权限与沙箱 | 沙箱工程：隔离等级、启动延迟与经济学 | `sandbox-engineering` | 1708 | 5 | 1 | 1 | 2 | 1 |
| 30 | 关键技术 · 执行层的子系统 | 安全、权限与沙箱 | 凭证、审计与工具供应链 | `credentials-and-audit` | 1509 | 5 | 1 | 3 | 1 | 0 |
| 31 | 关键技术 · 执行层的子系统 | 持久化与恢复 | 持久执行：事件日志、检查点与确定性重放 | `durable-execution` | 1641 | 4 | 0 | 2 | 1 | 1 |
| 32 | 关键技术 · 执行层的子系统 | 持久化与恢复 | 幂等键、未决动作与对账 | `idempotency-and-reconciliation` | 1440 | 3 | 1 | 5 | 1 | 0 |
| 33 | 关键技术 · 执行层的子系统 | 持久化与恢复 | 取消、预算与活锁：让任务真正收敛 | `cancellation-and-livelock` | 1677 | 3 | 1 | 3 | 1 | 0 |
| 34 | 关键技术 · 执行层的子系统 | 持久化与恢复 | 故障注入与恢复验证 | `fault-injection` | 1487 | 3 | 0 | 2 | 2 | 0 |
| 35 | 关键技术 · 执行层的子系统 | 评估、轨迹与归因 | 评测、可观测性与归因 | `evaluation-and-attribution` | 1817 | 9 | 1 | 3 | 1 | 3 |
| 36 | 关键技术 · 执行层的子系统 | 评估、轨迹与归因 | 轨迹、Trace 与遥测语义 | `traces-and-telemetry` | 1320 | 4 | 0 | 4 | 1 | 0 |
| 37 | 关键技术 · 执行层的子系统 | 评估、轨迹与归因 | 基准有效性、Harness 披露与持续评估 | `benchmark-validity` | 1566 | 6 | 0 | 2 | 1 | 1 |
| 38 | 工程实现 · 动手构建 | 从零实现核心部件 | 实现工具网关：校验、权限、幂等与截断 | `build-tool-gateway` | 2028 | 4 | 1 | 5 | 1 | 0 |
| 39 | 工程实现 · 动手构建 | 从零实现核心部件 | 实现上下文组装器：预算、压缩与工件 | `build-context-assembler` | 2143 | 4 | 0 | 2 | 1 | 2 |
| 40 | 工程实现 · 动手构建 | 从零实现核心部件 | 实现持久执行器：事件日志、检查点与对账 | `build-durable-executor` | 2169 | 4 | 1 | 9 | 2 | 1 |
| 41 | 工程实现 · 动手构建 | 从零实现核心部件 | 实现验证器与反馈闭环 | `build-verifier` | 1982 | 3 | 1 | 9 | 1 | 0 |
| 42 | 工程实现 · 动手构建 | 从零实现核心部件 | 实现轨迹与评估流水线 | `build-trace-eval` | 1696 | 3 | 0 | 6 | 1 | 2 |
| 43 | 工程实现 · 动手构建 | 组装与故障验证 | 故障注入实验：崩溃窗口、重复响应、租约过期与取消 | `lab-fault-injection` | 2495 | 3 | 1 | 3 | 2 | 0 |
| 44 | 工程实现 · 动手构建 | 组装与故障验证 | 从零搭一个最小可恢复 Harness | `build-a-resumable-harness` | 1781 | 7 | 1 | 3 | 2 | 1 |
| 45 | 生产实践 · 运行与演进 | 运行可靠性 | 生产可观测性：SLI、SLO 与告警 | `production-observability` | 1985 | 4 | 0 | 2 | 3 | 0 |
| 46 | 生产实践 · 运行与演进 | 运行可靠性 | 事故响应与无责复盘：一次重复退款事故 | `incident-response` | 2185 | 3 | 0 | 2 | 3 | 0 |
| 47 | 生产实践 · 运行与演进 | 运行可靠性 | 成本、延迟与容量：算清每个成功任务 | `cost-and-capacity` | 2050 | 4 | 0 | 0 | 3 | 3 |
| 48 | 生产实践 · 运行与演进 | 演进与治理 | 版本、兼容与灰度：升级不破坏契约 | `versioning-and-rollout` | 2018 | 4 | 0 | 4 | 2 | 0 |
| 49 | 生产实践 · 运行与演进 | 演进与治理 | 安全运营：审计、红队、治理与合规 | `security-operations` | 2197 | 7 | 0 | 0 | 3 | 1 |
| 50 | 高级进阶 · 领域与复杂编排 | 复杂编排 | 子代理与编排：隔离、委派与失败传播 | `subagents-and-orchestration` | 2236 | 7 | 1 | 3 | 3 | 1 |
| 51 | 高级进阶 · 领域与复杂编排 | 复杂编排 | 长时运行：Initializer、Worker 与跨窗口接续 | `long-horizon-agents` | 2193 | 3 | 1 | 3 | 3 | 1 |
| 52 | 高级进阶 · 领域与复杂编排 | 领域 Harness | Coding Agent Harness：仓库、ACI、补丁与测试 | `coding-harness` | 2225 | 5 | 1 | 3 | 3 | 0 |
| 53 | 高级进阶 · 领域与复杂编排 | 领域 Harness | Computer-Use 与浏览器 Harness：感知、动作与状态同步 | `computer-use-harness` | 2118 | 5 | 1 | 3 | 4 | 1 |
| 54 | 高级进阶 · 领域与复杂编排 | 领域 Harness | 深度研究 Harness：计划、检索、证据与引用 | `deep-research-harness` | 2173 | 6 | 1 | 3 | 4 | 1 |
| 55 | 高级进阶 · 领域与复杂编排 | 领域 Harness | 实时语音 Harness：流式、打断与延迟预算 | `realtime-voice-harness` | 2237 | 5 | 1 | 1 | 4 | 1 |
| 56 | 高级进阶 · 领域与复杂编排 | 平台与选型 | 自建、框架还是托管：选型、TCO 与退出条件 | `platform-selection` | 2187 | 4 | 0 | 2 | 4 | 1 |
| 57 | 专家专题 · 深水区 | 统计与持久化 | 归因的统计与实验设计：配对、因子与交互 | `advanced-attribution` | 1827 | 4 | 0 | 2 | 4 | 4 |
| 58 | 专家专题 · 深水区 | 统计与持久化 | 持久执行深水区：exactly-once 边界与分布式语义 | `durable-execution-deep` | 1956 | 4 | 0 | 2 | 2 | 2 |
| 59 | 专家专题 · 深水区 | 安全、协议与契约 | 对抗性安全：自适应攻击、数据流架构与红队 | `adversarial-security` | 2104 | 4 | 0 | 2 | 1 | 1 |
| 60 | 专家专题 · 深水区 | 安全、协议与契约 | 协议与供应链信任：MCP、A2A、Skills 与工具市场 | `protocol-supply-chain` | 2107 | 5 | 0 | 2 | 2 | 0 |
| 61 | 专家专题 · 深水区 | 安全、协议与契约 | 稳定的 Harness 平台契约：会话、事件、环境与凭证 | `stable-api-contracts` | 1835 | 4 | 1 | 5 | 1 | 0 |
| 62 | 专家专题 · 深水区 | 可验证性边界 | 可验证性的边界：测试、Critic、形式化与奖励黑客 | `verifiability-limits` | 2264 | 4 | 0 | 0 | 3 | 1 |
| 63 | 研究前沿 · 正在变化的问题 | 前沿地图 | 前沿地图：2026 年的变化、证据与判断方法 | `frontier-map` | 2270 | 2 | 0 | 2 | 2 | 0 |
| 64 | 研究前沿 · 正在变化的问题 | 前沿专题 | 模型—Harness 协同与可训练 Harness | `frontier-co-design` | 2279 | 3 | 1 | 1 | 1 | 2 |
| 65 | 研究前沿 · 正在变化的问题 | 前沿专题 | 长时有状态执行、上下文协同与记忆 | `frontier-long-horizon` | 2237 | 3 | 0 | 2 | 2 | 1 |
| 66 | 研究前沿 · 正在变化的问题 | 前沿专题 | 安全-by-design、沙箱经济学与协议供应链 | `frontier-security` | 2139 | 3 | 1 | 1 | 1 | 1 |
| 67 | 研究前沿 · 正在变化的问题 | 前沿专题 | 评估披露、轨迹归因与条件化多 Agent | `frontier-evaluation` | 2162 | 4 | 0 | 2 | 1 | 2 |
| 68 | 研究前沿 · 正在变化的问题 | 开放问题 | 开放问题与个人研究路线 | `frontier-open-problems` | 2202 | 2 | 0 | 2 | 1 | 0 |
| 69 | 面试与综合挑战 | 面试 | 面试地图：六类问题、评分维度与答题方法 | `interview-map` | 2166 | 4 | 0 | 0 | 3 | 0 |
| 70 | 面试与综合挑战 | 面试 | 系统设计面试：50 分钟设计一个可恢复 Harness | `interview-system-design` | 2156 | 4 | 1 | 3 | 2 | 0 |
| 71 | 面试与综合挑战 | 面试 | 高频追问与六道推导题 | `interview-deep-dives` | 2159 | 4 | 0 | 0 | 2 | 0 |
| 72 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战：从事故到上线 | `capstone-challenges` | 2148 | 5 | 0 | 0 | 3 | 0 |
| 73 | 面试与综合挑战 | 综合挑战与成长 | 从 L1 到 L4：成长路线、作品集与专业影响力 | `career-growth` | 2141 | 2 | 0 | 0 | 4 | 0 |

## 40 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| AH-C01 | Harness 定位与系统边界 | 架构与任务契约 | 30 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C02 | Harness 假设与模型—Harness 协同 | 架构与任务契约 | 45 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C03 | Agent Loop 与显式状态机 | 架构与任务契约 | 38 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C04 | 编排模式与确定性边界 | 架构与任务契约 | 29 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C05 | 终态成功、预算与退出策略 | 架构与任务契约 | 31 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C06 | 工具契约与参数校验 | 工具执行与协议 | 12 | `what-is-agent-harness` `harness-history` `llm-action-basics` |
| AH-C07 | ACI 与动作空间设计 | 工具执行与协议 | 30 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C08 | 执行语义、错误分类与并行调用 | 工具执行与协议 | 51 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C09 | 工具发现、版本与故障容错 | 工具执行与协议 | 13 | `what-is-agent-harness` `harness-history` `llm-action-basics` |
| AH-C10 | 工具协议与互操作 | 工具执行与协议 | 20 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C11 | 上下文预算与装配 | 上下文、记忆与工作区 | 14 | `what-is-agent-harness` `harness-history` `how-to-read-this-book` |
| AH-C12 | 缓存布局、前缀稳定与成本 | 上下文、记忆与工作区 | 14 | `what-is-agent-harness` `harness-history` `how-to-read-this-book` |
| AH-C13 | 压缩、摘要与信息保真 | 上下文、记忆与工作区 | 34 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C14 | 工件、工作区与记忆交接 | 上下文、记忆与工作区 | 13 | `what-is-agent-harness` `harness-history` `how-to-read-this-book` |
| AH-C15 | 最小权限与能力授权 | 安全、权限与沙箱 | 16 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C16 | 审批、HITL 与不可逆操作 | 安全、权限与沙箱 | 30 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C17 | 不可信输入、注入与数据流隔离 | 安全、权限与沙箱 | 16 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C18 | 沙箱边界与不可信代码执行 | 安全、权限与沙箱 | 17 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C19 | 凭证、审计与工具供应链 | 安全、权限与沙箱 | 7 | `credentials-and-audit` `traces-and-telemetry` `production-observability` |
| AH-C20 | 检查点、事件日志与状态模型 | 持久化、恢复与验证 | 22 | `what-is-agent-harness` `a-day-in-harness` `harness-principles` |
| AH-C21 | 幂等、未决动作与对账 | 持久化、恢复与验证 | 38 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C22 | 取消、超时、预算与活锁控制 | 持久化、恢复与验证 | 40 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C23 | 验证器、终态断言与不变量 | 持久化、恢复与验证 | 12 | `a-day-in-harness` `harness-principles` `task-contract` |
| AH-C24 | 反馈闭环、重试与停止策略 | 持久化、恢复与验证 | 32 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C25 | 故障注入与恢复验证 | 持久化、恢复与验证 | 42 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C26 | 终态成功、可靠性与成本评估 | 评估、归因与可观测 | 27 | `a-day-in-harness` `harness-history` `harness-principles` |
| AH-C27 | 基准有效性、Harness 披露与污染 | 评估、归因与可观测 | 29 | `a-day-in-harness` `harness-history` `harness-principles` |
| AH-C28 | 轨迹、遥测与失败归因 | 评估、归因与可观测 | 28 | `a-day-in-harness` `harness-history` `harness-principles` |
| AH-C29 | 消融、模型—Harness 归因与实验设计 | 评估、归因与可观测 | 29 | `a-day-in-harness` `harness-history` `harness-principles` |
| AH-C30 | 回归、灰度与生产 SLO | 评估、归因与可观测 | 27 | `a-day-in-harness` `harness-history` `harness-principles` |
| AH-C31 | 编排器与工作流控制 | 编排与领域 Harness | 5 | `model-harness-assumptions` `orchestration-patterns` `co-design-and-scaffolding` |
| AH-C32 | 子代理与多 Agent 条件化 | 编排与领域 Harness | 5 | `cancellation-and-livelock` `subagents-and-orchestration` `frontier-evaluation` |
| AH-C33 | Coding Agent Harness | 编排与领域 Harness | 28 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C34 | Computer-Use、浏览器与终端 Harness | 编排与领域 Harness | 43 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C35 | 深度研究、实时交互与跨领域迁移 | 编排与领域 Harness | 36 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C36 | 性能、成本与容量建模 | 性能、演进与技术判断 | 35 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C37 | 模型升级与 Harness 迁移 | 性能、演进与技术判断 | 44 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C38 | 版本、配置与兼容性管理 | 性能、演进与技术判断 | 31 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C39 | 自建、框架与托管运行时选型 | 性能、演进与技术判断 | 30 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| AH-C40 | 运营、事故响应与技术方向 | 性能、演进与技术判断 | 30 | `a-day-in-harness` `harness-history` `harness-principles` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | 模型—Harness 协同设计与“过时脚手架” | pilot | 47 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| RF2 | Harness 披露、榜单有效性与持续基准 | pilot | 27 | `a-day-in-harness` `harness-history` `harness-principles` |
| RF3 | 长时有状态会话、持久恢复与 outcome-driven execution | pilot | 37 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| RF4 | 上下文压缩、工件、记忆与前缀缓存的协同 | mainstream | 13 | `what-is-agent-harness` `harness-history` `how-to-read-this-book` |
| RF5 | 安全-by-design 的权限架构与不可信数据流 | pilot | 16 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| RF6 | 沙箱引擎安全、隔离经济学与可复现执行 | pilot | 17 | `what-is-agent-harness` `a-day-in-harness` `harness-history` |
| RF7 | 工具协议生态、协议故障与工具供应链信任 | pilot | 7 | `harness-history` `llm-action-basics` `tool-system` |
| RF8 | 轨迹级归因、受控消融与 Harness 评估基础设施 | mainstream | 28 | `a-day-in-harness` `harness-history` `harness-principles` |
| RF9 | 条件化多 Agent、高扇出与活性治理 | pilot | 5 | `cancellation-and-livelock` `subagents-and-orchestration` `frontier-evaluation` |
| RF10 | 可训练 Harness、验证器引导与 RL 环境 | watch | 11 | `a-day-in-harness` `harness-principles` `task-contract` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role agent-harness-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report.json`。
