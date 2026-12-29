# Agent 应用工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-29
- 规模：10 篇 / 30 章 / 69 页；正文 110,404 个汉字（约 371 分钟）
- 平均每页：1600 个汉字
- 能力覆盖：36/36（按页面 atoms 与能力主题映射）
- 职业主题覆盖：87/87（87 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位与全景 | 认识这个岗位 | 什么是 Agent 应用工程师 | `what-is-agent-app` | 2479 | 5 | 1 | 1 | 2 | 0 |
| 2 | 入门 · 岗位与全景 | 认识这个岗位 | 一个 Agent 应用工程师的一天 | `a-day-in-agent-app` | 2244 | 5 | 1 | 5 | 2 | 0 |
| 3 | 入门 · 岗位与全景 | 认识这个岗位 | 从提示链到 Agent 产品：技术演进主线 | `agent-app-history` | 2363 | 7 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位与全景 | 第一性原理与阅读地图 | 第一性原理、岗位边界与阅读地图 | `agent-app-principles` | 2443 | 6 | 1 | 1 | 1 | 0 |
| 5 | 基础 · 必要的模型与工程语言 | 模型与接口 | 模型如何生成，又为何不可靠 | `llm-behavior-for-apps` | 2041 | 6 | 0 | 2 | 2 | 0 |
| 6 | 基础 · 必要的模型与工程语言 | 模型与接口 | 提示是一种程序接口 | `prompt-as-interface` | 1919 | 6 | 0 | 8 | 1 | 0 |
| 7 | 基础 · 必要的模型与工程语言 | 模型与接口 | Token、上下文窗口与成本直觉 | `tokens-and-context` | 1507 | 7 | 0 | 2 | 2 | 3 |
| 8 | 基础 · 必要的模型与工程语言 | 工具与知识 | 从函数调用到可执行动作 | `tool-calling-basics` | 1742 | 6 | 1 | 7 | 1 | 0 |
| 9 | 基础 · 必要的模型与工程语言 | 工具与知识 | 检索、向量与相关性 | `retrieval-basics` | 1702 | 6 | 1 | 1 | 1 | 3 |
| 10 | 基础 · 必要的模型与工程语言 | 系统与度量 | 应用系统可靠性基础 | `app-reliability-basics` | 1519 | 7 | 1 | 5 | 2 | 1 |
| 11 | 基础 · 必要的模型与工程语言 | 系统与度量 | 度量、实验与不确定性 | `app-measurement-basics` | 1821 | 7 | 0 | 0 | 1 | 2 |
| 12 | 核心理论 · 从任务到可控系统 | 任务与模式 | 任务建模与模式选择：先问要不要 Agent | `task-model-and-mode` | 1942 | 6 | 1 | 3 | 3 | 0 |
| 13 | 核心理论 · 从任务到可控系统 | 任务与模式 | 任务契约：把“好用”写成可验证条件 | `task-contract-app` | 1874 | 5 | 0 | 2 | 3 | 0 |
| 14 | 核心理论 · 从任务到可控系统 | 循环与上下文 | Agent 循环、规划与终止 | `agent-loop-and-planning` | 1840 | 8 | 0 | 4 | 1 | 1 |
| 15 | 核心理论 · 从任务到可控系统 | 循环与上下文 | 上下文是工作记忆 | `context-as-working-memory` | 1898 | 7 | 0 | 4 | 2 | 0 |
| 16 | 核心理论 · 从任务到可控系统 | 知识与协作 | RAG 的第一性原理 | `rag-principles` | 1811 | 7 | 1 | 3 | 2 | 1 |
| 17 | 核心理论 · 从任务到可控系统 | 知识与协作 | 人机协作与信任边界 | `human-in-the-loop` | 1720 | 7 | 0 | 4 | 1 | 0 |
| 18 | 关键技术 · 构建 Agent 应用 | 提示与输出 | 提示系统设计 | `prompt-system-design` | 1693 | 7 | 0 | 4 | 1 | 0 |
| 19 | 关键技术 · 构建 Agent 应用 | 提示与输出 | 结构化输出与可靠接口 | `structured-output` | 1366 | 6 | 0 | 6 | 1 | 0 |
| 20 | 关键技术 · 构建 Agent 应用 | 上下文与记忆 | 上下文组装、压缩与缓存 | `context-assembly` | 1481 | 8 | 1 | 5 | 1 | 0 |
| 21 | 关键技术 · 构建 Agent 应用 | 上下文与记忆 | 记忆系统设计 | `memory-design` | 1732 | 7 | 0 | 4 | 2 | 0 |
| 22 | 关键技术 · 构建 Agent 应用 | 检索与证据 | RAG 架构：从朴素管线到模块化系统 | `rag-architecture` | 1671 | 9 | 1 | 1 | 1 | 0 |
| 23 | 关键技术 · 构建 Agent 应用 | 检索与证据 | 文档解析、分块与索引治理 | `chunk-and-index` | 1540 | 8 | 0 | 2 | 1 | 0 |
| 24 | 关键技术 · 构建 Agent 应用 | 检索与证据 | 查询理解、混合检索与重排 | `hybrid-retrieval` | 1465 | 8 | 0 | 2 | 2 | 0 |
| 25 | 关键技术 · 构建 Agent 应用 | 检索与证据 | 有据可查：引用、冲突与拒答 | `grounded-answers` | 1582 | 8 | 0 | 4 | 1 | 0 |
| 26 | 关键技术 · 构建 Agent 应用 | 检索与证据 | Agentic RAG 与证据账本 | `agentic-rag` | 1534 | 8 | 1 | 5 | 1 | 0 |
| 27 | 关键技术 · 构建 Agent 应用 | 工具与集成 | 工具设计：为模型设计的好接口 | `tool-design` | 1609 | 7 | 0 | 6 | 2 | 0 |
| 28 | 关键技术 · 构建 Agent 应用 | 工具与集成 | 工具执行、协议与安全边界 | `tool-execution-and-protocols` | 1833 | 9 | 1 | 3 | 1 | 0 |
| 29 | 关键技术 · 构建 Agent 应用 | 编排 | 编排模式：把控制流放回代码 | `orchestration-patterns` | 1515 | 8 | 0 | 6 | 1 | 0 |
| 30 | 工程实现 · 从原型到可运行系统 | 质量先行 | 评估优先的开发 | `eval-first-development` | 1307 | 7 | 0 | 6 | 1 | 0 |
| 31 | 工程实现 · 从原型到可运行系统 | 逐步搭建 | 从零搭一条可评估的 RAG 管线 | `build-rag-pipeline` | 1230 | 7 | 0 | 8 | 1 | 0 |
| 32 | 工程实现 · 从原型到可运行系统 | 逐步搭建 | 构建工具层与权限网关 | `build-tool-layer` | 1229 | 6 | 0 | 10 | 0 | 0 |
| 33 | 工程实现 · 从原型到可运行系统 | 逐步搭建 | 构建应用运行时 | `build-agent-runtime` | 1276 | 7 | 0 | 10 | 0 | 0 |
| 34 | 工程实现 · 从原型到可运行系统 | 逐步搭建 | 构建可治理的记忆 | `build-memory` | 1164 | 8 | 0 | 8 | 0 | 0 |
| 35 | 工程实现 · 从原型到可运行系统 | 观测与交付 | 构建追踪、回放与诊断 | `build-observability` | 1356 | 8 | 0 | 6 | 1 | 0 |
| 36 | 工程实现 · 从原型到可运行系统 | 观测与交付 | 构建发布门禁与灰度 | `build-release-pipeline` | 1385 | 7 | 1 | 5 | 1 | 0 |
| 37 | 生产实践 · 评估、运行与治理 | 评估体系 | 评测集设计：覆盖真实任务分布 | `eval-dataset` | 1534 | 7 | 0 | 2 | 1 | 0 |
| 38 | 生产实践 · 评估、运行与治理 | 评估体系 | LLM 裁判与人评校准 | `eval-judge` | 1492 | 7 | 0 | 4 | 2 | 0 |
| 39 | 生产实践 · 评估、运行与治理 | 评估体系 | 读懂结果：pass^k、置信区间与每成功成本 | `eval-statistics` | 1168 | 8 | 0 | 2 | 2 | 5 |
| 40 | 生产实践 · 评估、运行与治理 | 上线迭代 | 在线实验、影子流量与反馈闭环 | `online-experiments` | 1553 | 6 | 0 | 2 | 1 | 0 |
| 41 | 生产实践 · 评估、运行与治理 | 上线迭代 | 生产可观测性与告警 | `production-monitoring` | 1414 | 7 | 0 | 2 | 2 | 0 |
| 42 | 生产实践 · 评估、运行与治理 | 可靠与成本 | 事故响应与无责复盘 | `incident-response` | 1593 | 6 | 0 | 4 | 1 | 0 |
| 43 | 生产实践 · 评估、运行与治理 | 可靠与成本 | 成本、延迟与用户体验 | `cost-and-latency` | 1580 | 8 | 0 | 0 | 3 | 2 |
| 44 | 生产实践 · 评估、运行与治理 | 安全与治理 | 生产安全、隐私、权限与治理 | `production-safety-governance` | 1779 | 10 | 0 | 2 | 1 | 0 |
| 45 | 高级进阶 · 复杂形态与产品选择 | 长任务与深度研究 | 长任务应用：小时级到天级 | `long-horizon-app` | 1475 | 8 | 0 | 4 | 1 | 0 |
| 46 | 高级进阶 · 复杂形态与产品选择 | 长任务与深度研究 | 深度研究应用 | `research-agent-app` | 1738 | 7 | 1 | 1 | 2 | 0 |
| 47 | 高级进阶 · 复杂形态与产品选择 | 多模态与行动 | Coding Agent 应用 | `coding-agent-app` | 1778 | 6 | 1 | 1 | 2 | 0 |
| 48 | 高级进阶 · 复杂形态与产品选择 | 多模态与行动 | Computer-Use 应用 | `computer-use-app` | 1620 | 7 | 1 | 1 | 2 | 0 |
| 49 | 高级进阶 · 复杂形态与产品选择 | 多模态与行动 | 实时语音 Agent 应用 | `realtime-voice-app` | 1504 | 8 | 0 | 4 | 2 | 0 |
| 50 | 高级进阶 · 复杂形态与产品选择 | 组织与平台 | 多 Agent 应用的收益边界 | `multi-agent-app` | 1638 | 8 | 0 | 0 | 1 | 0 |
| 51 | 高级进阶 · 复杂形态与产品选择 | 组织与平台 | 自建、框架与托管平台选型 | `platform-selection` | 1399 | 8 | 0 | 6 | 1 | 0 |
| 52 | 专家专题 · 深水区 | 诊断与保真 | 检索与生成失败的诊断 | `retrieval-diagnosis` | 1282 | 8 | 0 | 4 | 2 | 0 |
| 53 | 专家专题 · 深水区 | 诊断与保真 | 上下文保真：压缩、位置与失效 | `context-fidelity` | 1224 | 7 | 0 | 4 | 1 | 0 |
| 54 | 专家专题 · 深水区 | 优化与模型 | 提示优化与程序化提示 | `prompt-optimization` | 1436 | 7 | 0 | 6 | 0 | 0 |
| 55 | 专家专题 · 深水区 | 优化与模型 | 模型策略：提示、RAG、微调与路由 | `model-strategy-and-routing` | 1322 | 8 | 0 | 2 | 2 | 0 |
| 56 | 专家专题 · 深水区 | 安全、成本与体验 | 对抗性安全与系统化防御 | `adversarial-safety` | 1629 | 8 | 1 | 3 | 1 | 0 |
| 57 | 专家专题 · 深水区 | 安全、成本与体验 | 容量、排队与单位经济学 | `cost-capacity-deep` | 1582 | 8 | 0 | 0 | 1 | 3 |
| 58 | 专家专题 · 深水区 | 安全、成本与体验 | 可信的人机产品体验 | `trust-and-ux` | 1580 | 7 | 0 | 2 | 1 | 0 |
| 59 | 研究前沿 · 正在变化的问题 | 前沿主题 | 前沿地图：如何判断新变化 | `frontier-map` | 1452 | 8 | 0 | 0 | 1 | 0 |
| 60 | 研究前沿 · 正在变化的问题 | 前沿主题 | 前沿一：上下文、记忆与长时任务 | `frontier-context-memory` | 1312 | 8 | 0 | 0 | 0 | 0 |
| 61 | 研究前沿 · 正在变化的问题 | 前沿主题 | 前沿二：评估科学、工具协议与互操作 | `frontier-eval-interop` | 1282 | 7 | 0 | 0 | 0 | 0 |
| 62 | 研究前沿 · 正在变化的问题 | 形态、安全与平台 | 前沿三：研究、编码与计算机使用 | `frontier-agent-forms` | 1196 | 10 | 0 | 0 | 1 | 0 |
| 63 | 研究前沿 · 正在变化的问题 | 形态、安全与平台 | 前沿四：安全、多 Agent 与托管运行时 | `frontier-safety-and-platform` | 1452 | 11 | 0 | 0 | 0 | 0 |
| 64 | 面试与综合挑战 | 面试 | 面试地图与基本面 | `interview-map` | 1428 | 6 | 0 | 0 | 2 | 0 |
| 65 | 面试与综合挑战 | 面试 | 系统设计面试 | `interview-system-design` | 1641 | 7 | 1 | 1 | 2 | 0 |
| 66 | 面试与综合挑战 | 面试 | 推导与估算题 | `interview-derivations` | 1657 | 12 | 0 | 0 | 0 | 0 |
| 67 | 面试与综合挑战 | 面试 | 事故与追问题 | `interview-debugging` | 1598 | 12 | 0 | 0 | 1 | 0 |
| 68 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战 | `capstone-challenges` | 1607 | 10 | 0 | 0 | 1 | 0 |
| 69 | 面试与综合挑战 | 综合挑战与成长 | 成长路线与作品集 | `career-growth` | 1626 | 8 | 0 | 2 | 2 | 0 |

## 36 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| AA-C01 | Agent 适用性判断与任务建模 | 任务与产品建模 | 27 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-history` |
| AA-C02 | 需求澄清与验收标准 | 任务与产品建模 | 35 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-principles` |
| AA-C03 | 任务分解与模式选择 | 任务与产品建模 | 15 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-history` |
| AA-C04 | 人机协作与审批设计 | 任务与产品建模 | 33 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-principles` |
| AA-C05 | 需求交付、体验与反馈迭代 | 任务与产品建模 | 26 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-principles` |
| AA-C06 | LLM Agent 范式与推理机制 | 推理、规划、记忆与上下文 | 5 | `what-is-agent-app` `llm-behavior-for-apps` `task-model-and-mode` |
| AA-C07 | 规划、重规划与终止条件 | 推理、规划、记忆与上下文 | 15 | `a-day-in-agent-app` `agent-app-principles` `llm-behavior-for-apps` |
| AA-C08 | 记忆分层与长期记忆管理 | 推理、规划、记忆与上下文 | 16 | `agent-app-history` `tokens-and-context` `context-as-working-memory` |
| AA-C09 | 上下文工程与预算管理 | 推理、规划、记忆与上下文 | 15 | `agent-app-history` `prompt-as-interface` `tokens-and-context` |
| AA-C10 | Agent 失败模式、不确定性与可靠性建模 | 推理、规划、记忆与上下文 | 11 | `agent-app-principles` `llm-behavior-for-apps` `app-measurement-basics` |
| AA-C11 | 工具定义与函数调用契约 | 工具、协议与系统集成 | 9 | `prompt-as-interface` `tool-calling-basics` `prompt-system-design` |
| AA-C12 | 工具执行、重试与错误处理 | 工具、协议与系统集成 | 27 | `what-is-agent-app` `a-day-in-agent-app` `tokens-and-context` |
| AA-C13 | MCP/工具协议与互操作 | 工具、协议与系统集成 | 7 | `agent-app-history` `tool-execution-and-protocols` `build-tool-layer` |
| AA-C14 | Agent 编排框架与实现选型 | 工具、协议与系统集成 | 23 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-history` |
| AA-C15 | 企业系统集成与数据契约 | 工具、协议与系统集成 | 23 | `what-is-agent-app` `a-day-in-agent-app` `tool-calling-basics` |
| AA-C16 | 实时语音、Computer-Use 与多模态交互 | 工具、协议与系统集成 | 6 | `prompt-as-interface` `prompt-system-design` `rag-architecture` |
| AA-C17 | RAG 架构设计与检索链路 | 知识、检索与证据 | 17 | `agent-app-history` `tokens-and-context` `retrieval-basics` |
| AA-C18 | 文档处理、索引与更新治理 | 知识、检索与证据 | 7 | `retrieval-basics` `rag-principles` `rag-architecture` |
| AA-C19 | 查询理解与检索质量 | 知识、检索与证据 | 6 | `retrieval-basics` `rag-principles` `hybrid-retrieval` |
| AA-C20 | 证据核验、引用与幻觉控制 | 知识、检索与证据 | 7 | `llm-behavior-for-apps` `rag-principles` `grounded-answers` |
| AA-C21 | Agentic 检索与结构化知识协同 | 知识、检索与证据 | 12 | `agent-loop-and-planning` `rag-principles` `memory-design` |
| AA-C22 | 任务成功定义与评测集设计 | 评估与质量工程 | 31 | `a-day-in-agent-app` `agent-app-history` `agent-app-principles` |
| AA-C23 | 评估指标、裁判与统计不确定性 | 评估与质量工程 | 11 | `app-measurement-basics` `grounded-answers` `eval-first-development` |
| AA-C24 | 轨迹评估与可观测性 | 评估与质量工程 | 30 | `a-day-in-agent-app` `agent-app-history` `agent-app-principles` |
| AA-C25 | 离线回归、在线实验与发布门禁 | 评估与质量工程 | 29 | `a-day-in-agent-app` `agent-app-history` `agent-app-principles` |
| AA-C26 | RAG 与安全质量评估 | 评估与质量工程 | 10 | `retrieval-basics` `rag-principles` `rag-architecture` |
| AA-C27 | 提示注入与不可信输入防御 | 安全、权限与可靠运行 | 9 | `human-in-the-loop` `tool-execution-and-protocols` `production-safety-governance` |
| AA-C28 | 隐私、合规与数据治理 | 安全、权限与可靠运行 | 10 | `rag-principles` `rag-architecture` `chunk-and-index` |
| AA-C29 | 最小权限、审批与审计 | 安全、权限与可靠运行 | 14 | `tool-calling-basics` `human-in-the-loop` `tool-execution-and-protocols` |
| AA-C30 | 持久化、幂等与故障恢复 | 安全、权限与可靠运行 | 25 | `what-is-agent-app` `a-day-in-agent-app` `app-reliability-basics` |
| AA-C31 | 事故响应、可观测性与运维 | 安全、权限与可靠运行 | 37 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-history` |
| AA-C32 | 模型选型与提示/微调/Agent 方案权衡 | 权衡、交付与技术判断 | 23 | `what-is-agent-app` `a-day-in-agent-app` `tokens-and-context` |
| AA-C33 | 延迟、成本与用户体验设计 | 权衡、交付与技术判断 | 32 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-principles` |
| AA-C34 | 工程实现、测试与上线交付 | 权衡、交付与技术判断 | 32 | `what-is-agent-app` `a-day-in-agent-app` `agent-app-principles` |
| AA-C35 | 多 Agent、Coding 与 Deep Research 模式判断 | 权衡、交付与技术判断 | 6 | `research-agent-app` `coding-agent-app` `multi-agent-app` |
| AA-C36 | 技术证据评估与持续学习 | 权衡、交付与技术判断 | 8 | `agent-app-principles` `app-measurement-basics` `online-experiments` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | 上下文工程与长任务上下文管理 | mainstream | 25 | `agent-app-history` `agent-app-principles` `llm-behavior-for-apps` |
| RF2 | 轨迹评估、可靠性统计与评估审计 | mainstream | 29 | `a-day-in-agent-app` `agent-app-history` `app-measurement-basics` |
| RF3 | 工具协议与代理互操作：MCP、A2A 与 Agent Skills | pilot | 17 | `agent-app-history` `tool-calling-basics` `human-in-the-loop` |
| RF4 | Computer-Use 与浏览器/桌面 Agent | pilot | 10 | `prompt-as-interface` `human-in-the-loop` `prompt-system-design` |
| RF5 | Coding Agent 与长程软件任务 | mainstream | 19 | `task-contract-app` `agentic-rag` `eval-first-development` |
| RF6 | Deep Research 与 Agentic RAG / 证据链 | pilot | 10 | `rag-principles` `rag-architecture` `grounded-answers` |
| RF7 | 长期记忆与记忆评测 | pilot | 19 | `task-contract-app` `context-as-working-memory` `memory-design` |
| RF8 | Agent 安全：间接提示注入、权限与设计级防御 | mainstream | 14 | `tool-calling-basics` `human-in-the-loop` `tool-execution-and-protocols` |
| RF9 | 多 Agent 协作的收益边界与失败分析 | watch | 2 | `multi-agent-app` `frontier-safety-and-platform` |
| RF10 | 托管 Agent 运行时、成本结构与模型-Harness 协同 | pilot | 28 | `what-is-agent-app` `a-day-in-agent-app` `tokens-and-context` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role agent-app-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-agent-app.json`。
