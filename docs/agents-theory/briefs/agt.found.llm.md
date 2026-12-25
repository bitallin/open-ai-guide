# 写作简报 · LLM Agent 架构范式

- 主题 ID：`agt.found.llm`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/llm.md`
- 单元目录：`src/content/handbook/agents/found/llm/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.concepts, core.posttrain.sft
- 相关主题：agt.harness.loop, app.prompt.context
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

以 LLM 为控制核心的 Agent 通常由 profile、memory、planning 与 action 四个模块组成，并通过感知-规划-行动-反思循环与环境交互；本主题梳理从单次提示到自治循环的架构谱系与关键设计选择。

## 本模块知识单元（按顺序写独立文件）

### 1. Profile、Memory、Planning、Action 四模块（`agt.found.llm.four-modules`）
- 文件：`src/content/handbook/agents/found/llm/four-modules.md`
- order：1
- 摘要：Wang 等的综述把 LLM 自主 Agent 拆为 profile（角色与能力设定）、memory（记忆）、planning（规划）与 action（动作执行）四部分，并总结各模块的常见实现方式。
- 必须覆盖的要点：
  - Profile 定义身份、目标、工具集与行为约束，可由提示或参数配置
  - Memory 区分短期上下文与长期存储，支撑跨步状态与经验复用
  - Planning 包含任务分解、计划生成与反思修正，可显式或隐式进行
  - Action 输出文本、工具调用或环境动作，需与环境接口对齐
  - 四模块是 Wang 等 2023 综述的组织法而非唯一架构定义；CoALA 补充程序性记忆，agentic RL 补充训练闭环
- 绑定来源 ID：agent-survey-2023、planning-survey-2024、agentic-rl-survey-2025

### 2. 感知-规划-行动-反思循环（`agt.found.llm.perceive-think-act`）
- 文件：`src/content/handbook/agents/found/llm/perceive-think-act.md`
- order：2
- 摘要：与静态问答不同，LLM Agent 在循环中读取环境观测、决定下一步行动并观察结果；反思把结果转化为记忆或修正，从而形成持续改进的闭环。
- 必须覆盖的要点：
  - 观测、推理、动作、新观测循环直到终止条件或预算耗尽
  - ReAct 把推理轨迹与动作交错，使模型基于观测调整计划
  - 环境反馈包括工具返回、测试结果、用户确认与错误信息
  - 终止条件需显式设计：达成目标、最大步数或人工接管
  - 循环的终止、预算、验证器与状态机由 harness 承担；agentic reasoning/RL 把循环变成可训练轨迹
- 绑定来源 ID：react-2022、agentic-reasoning-2025、agentic-rl-survey-2025

### 3. 从 prompt chain 到自治循环的架构谱系（`agt.found.llm.architecture-spectrum`）
- 文件：`src/content/handbook/agents/found/llm/architecture-spectrum.md`
- order：3
- 摘要：LLM Agent 并非单一形态：从固定 prompt chain、工作流到带动态工具选择的自主循环，再到事件驱动的长时运行 Agent，自主性与可控性构成连续谱。
- 必须覆盖的要点：
  - 固定流水线步骤预定义，模型只在节点内生成，可预测但适应性弱
  - 路由/编排型让模型在预定义分支间选择或调度子任务
  - 自主循环型由模型决定下一步工具与停止时机，需要 harness 约束
  - 事件驱动型由消息、定时器或审批事件唤醒，在状态机中推进
- 绑定来源 ID：anthropic-agents-2024、anthropic-long-harness

### 4. 推理-行动交错范式（`agt.found.llm.react-paradigm`）
- 文件：`src/content/handbook/agents/found/llm/react-paradigm.md`
- order：4
- 摘要：ReAct 以 Thought/Action/Observation 轨迹让 LLM 交替生成推理与调用工具，在问答与交互式决策任务中显著优于纯推理或纯行动基线。
- 必须覆盖的要点：
  - Thought 提供可读的中间推理，Action 触发工具，Observation 回填结果
  - 推理可修正错误行动，行动可为下一步推理提供事实证据
  - 在 ALFWorld、WebShop 等交互任务上验证了交错轨迹的有效性
  - 局限：依赖提示格式，错误沿轨迹传播且可能陷入重复循环
  - ReAct 轨迹已成为 Search-R1、ReTool 等 agentic RL 的可训练轨迹格式，错误沿轨迹传播的问题仍在
- 绑定来源 ID：react-2022、search-r1-2025、re-tool-2025、agentic-reasoning-2025

### 5. CoALA：语言 Agent 的认知架构视角（`agt.found.llm.cognitive-arch`）
- 文件：`src/content/handbook/agents/found/llm/cognitive-arch.md`
- order：5
- 摘要：CoALA 用认知科学框架把语言 Agent 分解为记忆、行动空间与决策过程，并区分内部与外部行动，为比较不同 Agent 实现提供统一坐标系。
- 必须覆盖的要点：
  - 记忆分为工作记忆、情景记忆与语义记忆，可扩展程序性记忆
  - 行动空间分为内部行动（推理、检索）与外部行动（工具、环境）
  - 决策过程包含规划、执行与反思，可组合成不同控制流
  - 该框架为记忆增强、工具学习与元认知研究提供概念基础
  - CoALA 明确包含程序性记忆（技能/代码），对应技能库与工作流记忆，可作为比较 LLM Agent 的坐标系
- 绑定来源 ID：coala-2023、memory-survey-2024、memos-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `agent-survey-2023` · survey · 2023 · A Survey on Large Language Model based Autonomous Agents — Lei Wang et al.；综述；profile/memory/planning/action 四模块框架 https://arxiv.org/abs/2308.11432
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `coala-2023` · paper · 2023 · Cognitive Architectures for Language Agents — Theodore R. Sumers et al.；同行评议（TMLR）；语言 Agent 的认知架构框架 https://arxiv.org/abs/2309.02427
- `planning-survey-2024` · survey · 2024 · Understanding the planning of LLM agents: A survey — Xu Huang, Weiwen Liu, Xiaolong Chen et al.；预印本综述；LLM Agent 规划方法分类（分解、计划选择、外部模块、反思、记忆） https://arxiv.org/abs/2402.02716v1
- `agentic-reasoning-2025` · paper · 2025 · Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools — Junde Wu, Jiayuan Zhu, Yuyuan Liu et al.；同行评议（ACL 2025）；用搜索、代码、记忆等 agentic tools 增强 LLM 推理 https://arxiv.org/abs/2502.04644v2
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547

单元绑定来源：
- `agent-survey-2023` · survey · 2023 · A Survey on Large Language Model based Autonomous Agents — Lei Wang et al.；综述；profile/memory/planning/action 四模块框架 https://arxiv.org/abs/2308.11432
- `agentic-reasoning-2025` · paper · 2025 · Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools — Junde Wu, Jiayuan Zhu, Yuyuan Liu et al.；同行评议（ACL 2025）；用搜索、代码、记忆等 agentic tools 增强 LLM 推理 https://arxiv.org/abs/2502.04644v2
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `coala-2023` · paper · 2023 · Cognitive Architectures for Language Agents — Theodore R. Sumers et al.；同行评议（TMLR）；语言 Agent 的认知架构框架 https://arxiv.org/abs/2309.02427
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `memos-2025` · paper · 2025 · MemOS: A Memory OS for AI System — Zhiyu Li, Chenyang Xi, Chunyu Li et al.；预印本；MemOS 记忆操作系统，将记忆作为可调度系统资源 https://arxiv.org/abs/2507.03724v4
- `planning-survey-2024` · survey · 2024 · Understanding the planning of LLM agents: A survey — Xu Huang, Weiwen Liu, Xiaolong Chen et al.；预印本综述；LLM Agent 规划方法分类（分解、计划选择、外部模块、反思、记忆） https://arxiv.org/abs/2402.02716v1
- `re-tool-2025` · paper · 2025 · ReTool: Reinforcement Learning for Strategic Tool Use in LLMs — Jiazhan Feng et al.；预印本；代码执行工具的战略性使用 https://arxiv.org/abs/2504.11536
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516

## 技术演进上下文

- 阶段「技术突破」：预训练 LLM 提供了通用语言理解与推理接口，ReAct 把推理与工具行动交错，Self-Ask 与思维链显著改善多步问题；模型开始充当无需专门训练的推理内核，Agent 进入自然语言驱动阶段。（局限：LLM 推理存在组合性、忠实性与幻觉缺陷，错误会沿轨迹传播。）
- 阶段「当前主流」：当前主流把 LLM Agent 描述为 profile、memory、planning、action 四模块与感知-规划-行动-反思循环：ReAct 式轨迹、结构化工具调用、外部记忆与验证器成为系统标配，CoALA 提供统一认知架构语言。（局限：主流实现仍依赖提示与工程拼接，缺少端到端可靠性与理论保证。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：核心阶段 · Agent 概念与基础范式
- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
