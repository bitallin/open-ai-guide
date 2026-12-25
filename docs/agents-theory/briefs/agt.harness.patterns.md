# 写作简报 · 设计模式与编排

- 主题 ID：`agt.harness.patterns`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/patterns.md`
- 单元目录：`src/content/handbook/agents/harness/patterns/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop, agt.found.planning
- 相关主题：app.prompt.workflow, agt.multi.topology, agt.harness.subagent
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent 系统设计在确定性工作流与自主 Agent 之间权衡；本主题覆盖 Anthropic 的 workflow/agent 区分、prompt chaining、routing、并行化、orchestrator-workers、evaluator-optimizer 等模式及编排取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. Workflow 与 Autonomous Agent 的区分（`agt.harness.patterns.workflow-vs-agent`）
- 文件：`src/content/handbook/agents/harness/patterns/workflow-vs-agent.md`
- order：1
- 摘要：Anthropic 区分预定义代码路径的 workflow 与由模型动态决定流程的 agent；多数生产任务更适合简单可预测的 workflow，只有在开放、难预判步骤时才需要自治循环。
- 必须覆盖的要点：
  - Workflow 编排固定，模型只负责节点内的生成与判断
  - Agent 由模型动态决定工具与下一步，需要更强控制与预算
  - 先尝试最简单方案，避免不必要的延迟、成本与不可预测性
  - 可组合：外层 workflow 约束，内层局部自主
  - 固定 workflow 与自主 Agent 的成本/可靠性权衡需要逐任务测量
- 绑定来源 ID：anthropic-agents-2024、agents-matter-2024

### 2. Prompt Chaining 与 Routing（`agt.harness.patterns.chaining-routing`）
- 文件：`src/content/handbook/agents/harness/patterns/chaining-routing.md`
- order：2
- 摘要：Prompt chaining 把任务拆为顺序步骤并在中间加程序化检查；routing 先对输入分类再分发到专门提示、模型或流程，两者以确定性换取可控性。
- 必须覆盖的要点：
  - Chaining：步骤间可加 gate 校验质量，失败可回退
  - Routing：按意图、难度或领域选择模型、提示与工具集
  - 路由可用分类器、LLM 或规则，需处理不确定与兜底
  - 适合客服分流、文档流水线与多模型成本优化
- 绑定来源 ID：anthropic-agents-2024

### 3. Parallelization 与 Orchestrator-Workers（`agt.harness.patterns.parallel-orch`）
- 文件：`src/content/handbook/agents/harness/patterns/parallel-orch.md`
- order：3
- 摘要：Parallelization 让多个子任务或多次投票并行生成再聚合；Orchestrator-Workers 由中心模型动态拆解任务并派发 worker，最后综合结果。
- 必须覆盖的要点：
  - Sectioning 并行独立子任务，Voting 以多次采样投票提高可靠性
  - Orchestrator 决定拆什么、派给谁、如何合并
  - 与固定 workflow 的区别：子任务数量与边界由模型动态决定
  - 需注意合并冲突、重复工作与 token 放大
- 绑定来源 ID：anthropic-agents-2024、anthropic-agent-sdk

### 4. Evaluator-Optimizer 与反思循环（`agt.harness.patterns.evaluator-optimizer`）
- 文件：`src/content/handbook/agents/harness/patterns/evaluator-optimizer.md`
- order：4
- 摘要：一个模型生成、另一个模型评估并反馈，循环直到达标；它适合有明确评价标准、可通过迭代改进的任务，如代码审阅与内容润色。
- 必须覆盖的要点：
  - 生成者与评估者分离，评估给出可操作修改意见
  - 中止条件：通过标准、最大轮数或收益递减
  - 需要外部测试或规则时，评估者应读取真实结果
  - 与 Self-Refine 相似，但可异构模型以降低共享盲区
- 绑定来源 ID：anthropic-agents-2024、self-refine-2023

### 5. 图编排与确定性边界（`agt.harness.patterns.langgraph-orchestration`）
- 文件：`src/content/handbook/agents/harness/patterns/langgraph-orchestration.md`
- order：5
- 摘要：LangGraph、OpenAI Agents SDK、Microsoft 模式库等把状态、分支、并行与人工介入显式化为图或状态机，帮助划清确定性代码与模型决策的边界。
- 必须覆盖的要点：
  - 图节点是有状态的函数或模型调用，边是条件转移
  - 显式循环、检查点与人机中断让 Agent 可恢复与审计
  - 把路由、校验、格式化等确定性逻辑放代码而非提示
  - 避免过度框架化：模式是工具，不替代任务与成本分析
- 绑定来源 ID：langgraph-docs、ms-patterns

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-agent-sdk` · blog · 2025 · Building agents with the Claude Agent SDK — Anthropic；工程博客（一手）；agent loop、工具与权限 https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
- `ms-patterns` · docs · 2025 · AI Agent Design Patterns — Microsoft；架构文档；Agent 编排与设计模式分类 https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502

单元绑定来源：
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `anthropic-agent-sdk` · blog · 2025 · Building agents with the Claude Agent SDK — Anthropic；工程博客（一手）；agent loop、工具与权限 https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `ms-patterns` · docs · 2025 · AI Agent Design Patterns — Microsoft；架构文档；Agent 编排与设计模式分类 https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651

## 技术演进上下文

- 阶段「早期方法」：早期 Agent 用自主循环与 prompt 串联，工具以手写函数注册；工作流框架把状态与分支显式化，开放平台把执行环境与事件流结合，开始形成控制层雏形。（局限：循环缺少预算、权限与恢复机制，长任务容易失控。）
- 阶段「技术突破」：Anthropic 归纳 workflow 与自主 Agent 的边界及多种编排模式，提出长任务 harness 的上下文重置、工具接口与终态验证；Claude Agent SDK 与 OpenAI Agents SDK 把这些机制产品化。（局限：模式仍依赖人工设计，跨任务泛化与成本控制未解。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：核心阶段 · 多步任务、RAG 与决策
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 上下文、权限与验证恢复

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
