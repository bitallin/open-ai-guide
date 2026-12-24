# 写作简报 · Agentic RL 与环境

- 主题 ID：`core.rl.agentic`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/agentic.md`
- 单元目录：`src/content/handbook/core/rl/agentic/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.rlvr, core.rl.credit
- 相关主题：agt.found.world, agt.harness.tools, sys.train.rl-infra, core.reasoning.tools
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agentic RL 把多轮工具调用、检索、代码执行与计算机操作纳入 RL 循环，模型在真实或模拟环境中观察反馈并决策。它需要可复现的沙箱环境、可扩展的轨迹采样与奖励服务，以及跨轮信用分配；代表工作包括 Search-R1、ReTool 与 ReAct 式训练。开放问题是环境真实性、奖励可验证性、安全与训练成本。

## 本模块知识单元（按顺序写独立文件）

### 1. 环境设计：工具、沙箱与可验证反馈（`core.rl.agentic.env`）
- 文件：`src/content/handbook/core/rl/agentic/env.md`
- order：1
- 摘要：Agentic RL 的环境由任务、工具接口、沙箱执行器与奖励/验证器构成。环境需可复现、可并行、可安全隔离，并提供稳定的观测与错误反馈；工具结果作为环境观测进入上下文。任务分布、工具覆盖与噪声决定了策略能学到的泛化能力，也决定奖励是否可验证或需裁判模型。
- 必须覆盖的要点：
  - 工具接口需有清晰 schema、超时与错误语义；错误信息本身可成为有用观测
  - 沙箱隔离（容器、网络与文件权限）防止代码执行对训练基础设施造成影响
  - 奖励可来自单元测试、检索答案匹配或环境成功信号；开放性任务依赖学习型或 LLM 裁判
  - 环境规模化与可复现性是瓶颈：任务重复、答案泄漏与随机性都会污染训练与评估
- 绑定来源 ID：agentic-rl-survey-2025、re-tool-2025

### 2. 多轮轨迹采样与训练循环（`core.rl.agentic.rollout`）
- 文件：`src/content/handbook/core/rl/agentic/rollout.md`
- order：2
- 摘要：采样时模型交替产生推理、工具调用与环境观测，直到终止或预算耗尽；训练常把轨迹拼成带掩码的序列，用结果奖励或回合奖励更新策略。长轨迹使 rollout 成为算力与内存瓶颈，需要异步采样、工具返回缓存与长度控制；相比单轮 RL，状态分布由模型行动与外部环境共同决定。
- 必须覆盖的要点：
  - 轨迹格式通常包含多个 assistant/tool 片段，需屏蔽工具输出 token 的损失并管理上下文截断
  - 结果奖励可广播到整条轨迹或按轮折扣，复杂任务常用过程奖励或裁判逐步评分
  - 并行环境与异步 rollout 提高吞吐，但会带来策略陈旧、采样器版本不一致等 off-policy 问题
  - 需要限制最大轮数、工具调用数与上下文长度，防止无限循环和成本失控
- 绑定来源 ID：search-r1-2025、re-tool-2025

### 3. 代表工作：搜索、代码与工具使用（`core.rl.agentic.cases`）
- 文件：`src/content/handbook/core/rl/agentic/cases.md`
- order：3
- 摘要：代表性方向包括搜索增强推理（Search-R1 在推理链中调用检索并优化何时/如何查询）、代码与工具使用（ReTool 让模型在推理中调用代码解释器）、以及 ReAct 式的思考—行动交替训练。它们共同表明，把外部工具的反馈纳入 RL 循环能提升参数记忆之外的准确性，但需要可靠的执行与奖励。
- 必须覆盖的要点：
  - Search-R1 将检索调用嵌入推理轨迹，用结果奖励训练模型学习查询时机与查询构造
  - ReTool 让模型在解题过程中调用代码执行器，验证迭代式工具调用对数学与逻辑任务的增益
  - ReAct 提供推理与行动交替的提示范式，后续工作把它变成可训练的轨迹格式
  - 计算机操作、软件工程与多智能体环境是延伸方向，但环境搭建与奖励验证成本更高
- 绑定来源 ID：react-2022、re-tool-2025

### 4. 基础设施、安全与成本（`core.rl.agentic.infra`）
- 文件：`src/content/handbook/core/rl/agentic/infra.md`
- order：4
- 摘要：Agentic RL 的训练系统需要解耦 rollout、环境执行、奖励服务与优化器，支持异步长尾任务、工具沙箱与多轮调度。框架如 verl/HybridFlow 与 OpenRLHF 提供分布式编排；安全上需限制工具权限、隔离外部内容并防提示注入。长轨迹与高并发使成本、显存与故障恢复成为实际瓶颈。
- 必须覆盖的要点：
  - 系统需支持环境 worker、工具沙箱与训练 worker 的异步调度及故障恢复
  - 长尾轨迹导致同步等待；需用预算控制、抢占与补偿策略平衡吞吐与策略新鲜度
  - 工具与网页内容是不可信输入，需防提示注入、越权操作与数据外泄
  - 训练成本由工具调用费、沙箱算力与模型采样共同决定，需在奖励质量与开销间取舍
- 绑定来源 ID：verl-2024、openrlhf

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；预印本；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `verl-2024` · paper · 2024 · HybridFlow: A Flexible and Efficient RLHF Framework — Guangming Sheng et al.；预印本；开源 RLHF 框架 verl/HybridFlow https://arxiv.org/abs/2409.19256

单元绑定来源：
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `openrlhf` · paper · 2024 · OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework — Hu et al.；预印本；基于 Ray 的 RLHF 训练与推理编排 https://arxiv.org/abs/2405.11143
- `re-tool-2025` · paper · 2025 · ReTool: Reinforcement Learning for Strategic Tool Use in LLMs — Jiazhan Feng et al.；预印本；代码执行工具的战略性使用 https://arxiv.org/abs/2504.11536
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；预印本；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `verl-2024` · paper · 2024 · HybridFlow: A Flexible and Efficient RLHF Framework — Guangming Sheng et al.；预印本；开源 RLHF 框架 verl/HybridFlow https://arxiv.org/abs/2409.19256

## 技术演进上下文

- 阶段「当前主流」：2025 年起 RLVR 与 GRPO 家族成为推理模型训练的主流配方，DAPO 等在采样过滤、clip-higher、token 级损失与超长奖励整形上系统化改进；多轮 Agentic RL 与工具环境训练兴起，verl、OpenRLHF 等系统把 rollout、训练与奖励服务解耦，支撑异步大规模训练。（局限：熵坍缩、长度膨胀、探索不足与真实环境成本成为规模化瓶颈，稳定性依赖大量调参经验。）
- 阶段「前沿探索」：前沿聚焦长程与多轮信用分配、过程奖励与推理链一致性、按难度分组的鲁棒采样与锐度感知优化、Agent 环境与沙箱规模化，以及 RL 是否扩展能力边界与如何维持探索多样性等理论与经验问题。（局限：方法碎片化且缺少统一理论；环境真实性与奖励可验证性限制了向开放任务的扩展。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- 大模型算法研究员（`researcher`）：前沿 · 开放研究议程
- AI Infra 工程师（`ai-infra`）：前沿 · 硬件协同与调度前沿
- 具身智能算法工程师（`embodied`）：进阶 · 强化学习算法与 Agentic RL

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
