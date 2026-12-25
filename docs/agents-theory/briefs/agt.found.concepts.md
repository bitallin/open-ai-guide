# 写作简报 · Agent 定义、类型与历史

- 主题 ID：`agt.found.concepts`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/concepts.md`
- 单元目录：`src/content/handbook/agents/found/concepts/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：无
- 相关主题：agt.found.llm, core.rl.foundations, agt.found.decision
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从 Russell & Norvig 的理性智能体定义出发，梳理反应式、审议式、混合、BDI 与强化学习智能体的谱系，并说明 LLM 时代 Agent 在感知、自主性与环境耦合上的延续与变化。

## 本模块知识单元（按顺序写独立文件）

### 1. 理性 Agent 与环境耦合（`agt.found.concepts.rational-agent`）
- 文件：`src/content/handbook/agents/found/concepts/rational-agent.md`
- order：1
- 摘要：Agent 是能通过传感器感知环境并通过执行器作用于环境的实体；理性 Agent 在给定感知序列与先验知识下选择使期望性能最大化的动作，性能度量、环境与设计者共同定义任务。
- 必须覆盖的要点：
  - 感知-决策-动作循环：架构负责运行与状态，程序把感知映射为动作
  - 性能度量外生给出，避免 Agent 用自身指标替代真实目标
  - 任务环境用 PEAS 描述：性能度量、环境、执行器与传感器
  - 理性是受限最优而非全知，受可观测性、计算与不确定性约束
  - 理性是受限最优；LLM Agent 的性能度量需同时计入成本、延迟与可靠性，而非只看任务分数
- 绑定来源 ID：aima-book、agents-matter-2024

### 2. 反应式、审议式与混合架构（`agt.found.concepts.taxonomy`）
- 文件：`src/content/handbook/agents/found/concepts/taxonomy.md`
- order：2
- 摘要：按内部状态与推理深度，经典 Agent 分为无状态的反应式、基于模型/目标/效用的审议式，以及把二者分层的混合架构；它们在响应延迟、处理部分可观测性与规划成本之间权衡。
- 必须覆盖的要点：
  - 简单反应式用条件-动作规则直接映射感知，快但缺少长期目标
  - 基于模型的反应式维护世界状态估计，在部分可观测环境中更新信念
  - 审议式通过搜索目标或优化期望效用决策，计算代价更高
  - 混合架构让反应层与规划层分工，如三层控制架构
  - LLM 时代出现 prompt chain、工作流、自治循环与事件驱动的连续谱，传统反应式—审议式分层仍适用
- 绑定来源 ID：aima-book、agentic-rl-survey-2025

### 3. BDI 与意图导向 Agent（`agt.found.concepts.bdi`）
- 文件：`src/content/handbook/agents/found/concepts/bdi.md`
- order：3
- 摘要：BDI（Belief-Desire-Intention）把 Agent 的心智状态显式建模为信念、愿望与意图，并以意图约束后续推理与承诺，是经典多 Agent 与任务型系统的重要范式。
- 必须覆盖的要点：
  - 信念表示对世界状态的认知，愿望表示候选目标，意图表示已承诺目标
  - 意图带来承诺与重新考虑策略，避免无休止的愿望权衡
  - BDI 以实践推理组织行为，区别于单步效用最大化
  - 意图可指导计划选择与资源投入，减少反复规划开销
  - BDI 的承诺与重新考虑对应 LLM Agent 的修复/重规划/放弃阈值，计划承诺不是一次性决定
- 绑定来源 ID：aima-book、plan-commitment-2026

### 4. 强化学习与学习型 Agent（`agt.found.concepts.learning-agent`）
- 文件：`src/content/handbook/agents/found/concepts/learning-agent.md`
- order：4
- 摘要：另一条谱系把 Agent 视为在马尔可夫决策过程中通过试错最大化累积回报的策略学习者；从 Q-learning、策略梯度到深度强化学习，强调交互数据而非手工知识。
- 必须覆盖的要点：
  - MDP 五元组（状态、动作、转移、奖励、折扣）与策略 π(a|s)
  - 值函数方法与策略梯度方法分别估计回报或直接优化策略
  - 探索-利用权衡决定能否发现更优行为，样本效率是主要瓶颈
  - 知识从交互与奖励中习得，泛化强但可解释性与安全约束更弱
  - Agentic RL 把多轮工具与环境反馈纳入 MDP/POMDP 轨迹训练，奖励可来自可验证结果或裁判
- 绑定来源 ID：sutton-barto-2018、alphazero-2017、agentic-rl-survey-2025、deepseek-r1-2025

### 5. 从符号 Agent 到 LLM Agent 的历史线索（`agt.found.concepts.history`）
- 文件：`src/content/handbook/agents/found/concepts/history.md`
- order：5
- 摘要：Agent 研究经历符号规划与 BDI、反应式行为、强化学习，再到 2022 年后以 LLM 为推理内核的 Agent；每条路线解决不同瓶颈，也留下各自的局限。
- 必须覆盖的要点：
  - 早期符号路线以 STRIPS 规划、专家系统与知识表示为核心
  - 行为主义与 BDI 分别回应符号系统的实时性与承诺管理问题
  - POMDP、强化学习与多 Agent 系统强调不确定决策与学习
  - 2022 年后 ReAct 等把 LLM 当作通用推理引擎并接入工具环境
  - 2024–2025 的复盘：LLM Agent 从提示范式走向 agentic RL、记忆评测与可靠性工程
- 绑定来源 ID：agent-survey-2023、rise-potential-2023、planning-survey-2024、agentic-reasoning-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `aima-book` · book · 2020 · Artificial Intelligence: A Modern Approach (4th Edition) — Stuart Russell, Peter Norvig；经典教材；理性 Agent、搜索、MDP/POMDP 与效用理论的主要参考 https://aima.cs.berkeley.edu/
- `agent-survey-2023` · survey · 2023 · A Survey on Large Language Model based Autonomous Agents — Lei Wang et al.；综述；profile/memory/planning/action 四模块框架 https://arxiv.org/abs/2308.11432
- `rise-potential-2023` · survey · 2023 · The Rise and Potential of Large Language Model Based Agents: A Survey — Zhiheng Xi et al.；综述；Agent 历史、架构与应用 https://arxiv.org/abs/2309.07864
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1

单元绑定来源：
- `agent-survey-2023` · survey · 2023 · A Survey on Large Language Model based Autonomous Agents — Lei Wang et al.；综述；profile/memory/planning/action 四模块框架 https://arxiv.org/abs/2308.11432
- `agentic-reasoning-2025` · paper · 2025 · Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools — Junde Wu, Jiayuan Zhu, Yuyuan Liu et al.；同行评议（ACL 2025）；用搜索、代码、记忆等 agentic tools 增强 LLM 推理 https://arxiv.org/abs/2502.04644v2
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `aima-book` · book · 2020 · Artificial Intelligence: A Modern Approach (4th Edition) — Stuart Russell, Peter Norvig；经典教材；理性 Agent、搜索、MDP/POMDP 与效用理论的主要参考 https://aima.cs.berkeley.edu/
- `alphazero-2017` · paper · 2017 · Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm — David Silver et al.；预印本（期刊版 Science 2018）；MCTS 与策略/价值网络结合 https://arxiv.org/abs/1712.01815
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1
- `planning-survey-2024` · survey · 2024 · Understanding the planning of LLM agents: A survey — Xu Huang, Weiwen Liu, Xiaolong Chen et al.；预印本综述；LLM Agent 规划方法分类（分解、计划选择、外部模块、反思、记忆） https://arxiv.org/abs/2402.02716v1
- `rise-potential-2023` · survey · 2023 · The Rise and Potential of Large Language Model Based Agents: A Survey — Zhiheng Xi et al.；综述；Agent 历史、架构与应用 https://arxiv.org/abs/2309.07864
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

## 技术演进上下文

- 阶段「问题背景」：AI 早期就试图把智能体写成在环境中感知、决策并行动的理性实体；核心目标是让系统在不确定与部分可观测条件下选择实现目标的行动，而不是只做静态分类。（局限：纯符号建模面临知识获取瓶颈与真实环境建模困难。）
- 阶段「理论基础」：AIMA 的理性 Agent 框架、MDP/POMDP 决策理论与 BDI 实践推理奠定基础：用状态、动作、观测、效用与意图刻画目标导向行为，并分析部分可观测与不确定性下的最优策略。（局限：多数理论假设模型已知或可手写，计算复杂度随状态空间爆炸。）
- 阶段「早期方法」：早期方法走符号规划与反应式两条路：STRIPS、PDDL 与 HTN 用搜索和分层分解生成计划，Brooks 包容架构与规则系统用快速条件-动作响应环境；BDI 系统尝试把承诺与重规划结合。（局限：符号方法在开放环境中脆弱且难扩展，反应式方法缺乏长期目标与反思。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：核心阶段 · Agent 概念与基础范式
- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
