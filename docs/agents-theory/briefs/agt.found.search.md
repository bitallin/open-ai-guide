# 写作简报 · 搜索与树搜索

- 主题 ID：`agt.found.search`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/search.md`
- 单元目录：`src/content/handbook/agents/found/search/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.search, fnd.eng.algorithms
- 相关主题：agt.found.planning, core.reasoning.tts
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

搜索把推理与行动组织为对候选状态的探索；从 MCTS、AlphaZero 到 Tree of Thoughts 与 LATS，本主题关注 LLM Agent 如何生成、评估、回溯与选择候选路径。

## 本模块知识单元（按顺序写独立文件）

### 1. 蒙特卡洛树搜索基础（`agt.found.search.mcts`）
- 文件：`src/content/handbook/agents/found/search/mcts.md`
- order：1
- 摘要：MCTS 用选择、扩展、模拟、回传四步在决策树中分配计算，以 UCT 平衡利用与探索；它不依赖完整环境模型，在围棋与规划问题中取得突破。
- 必须覆盖的要点：
  - 四阶段循环：选择、扩展、模拟与回传
  - UCT 在平均回报上加入探索奖励，控制探索-利用权衡
  - AlphaZero 用策略/价值网络替代随机模拟，把 MCTS 与深度 RL 结合
  - 需要可重复模拟或可靠价值估计，LLM 环境难以低成本 rollout
  - MCTS 不仅用于游戏，也被用作 LLM 推理的搜索与训练数据发生器（rStar 互推理、rStar-Math 代码增强 MCTS + 过程偏好模型）
- 绑定来源 ID：alphazero-2017、rstar-2024、rstar-math-2025

### 2. Tree of Thoughts：思维作为搜索节点（`agt.found.search.tot`）
- 文件：`src/content/handbook/agents/found/search/tot.md`
- order：2
- 摘要：ToT 把 LLM 的中间思考视为搜索树节点，显式生成、评估并回溯多个思考分支，用 BFS/DFS 在解空间搜索，适合需要全局规划的谜题与写作任务。
- 必须覆盖的要点：
  - 把问题分解为思考步骤，每步生成多个候选并自评
  - 搜索策略可为广度优先或深度优先，配合剪枝与回溯
  - 评估函数可由 LLM 自身给出，也可由外部规则提供
  - 相比单链 CoT 计算开销成倍增加，依赖可靠中间评估
  - 树搜索可与自对弈/互推理结合；自评不可靠时需外部反馈或学习型价值模型
- 绑定来源 ID：tot-2023、rstar-2024

### 3. LATS：语言 Agent 树搜索（`agt.found.search.lats`）
- 文件：`src/content/handbook/agents/found/search/lats.md`
- order：3
- 摘要：LATS 把 MCTS 引入语言 Agent，在 Thought/Action 交替轨迹上扩展、模拟并回溯，结合环境观测与自我评估选择行动，统一推理、行动与规划。
- 必须覆盖的要点：
  - 搜索节点包含状态、动作与反思，使用 MCTS 四阶段
  - 语言模型既作为策略生成候选，也作为价值函数评估状态
  - 工具结果与代码执行反馈参与价值回传，优于纯文本自评
  - 支持从失败反思中更新搜索，计算成本高于 ReAct
  - MCTS + LLM 自评可进一步结合 DPO/过程奖励训练策略（Agent Q、rStar 系列）；搜索成本需与任务难度匹配
- 绑定来源 ID：lats-2023、agent-q-2024、rstar-2024

### 4. LLM 作为策略与价值函数（`agt.found.search.llm-as-value`）
- 文件：`src/content/handbook/agents/found/search/llm-as-value.md`
- order：4
- 摘要：在搜索框架中，LLM 可扮演生成候选动作的策略模型，也可扮演评估状态的启发式价值函数；两者质量决定搜索是否有效，也带来校准与奖励黑客风险。
- 必须覆盖的要点：
  - 策略模型按提示采样多个候选思考或动作，维持多样性
  - 价值模型给中间状态打分或排序，替代昂贵的环境 rollout
  - 自评可能偏乐观或受位置、格式偏差影响，需要校准
  - 搜索预算需匹配任务难度：扩展数、温度与深度
  - LLM 自评作为价值函数存在偏差，需校准或外部验证；价值模型可由过程偏好模型或搜索自对弈训练
- 绑定来源 ID：tot-2023、lats-2023、semantic-entropy-probes-2024、rstar-math-2025、agents-matter-2024

### 5. 学习型价值模型与自演化搜索（`agt.found.search.learned-search`）
- 文件：`src/content/handbook/agents/found/search/learned-search.md`
- order：5
- 摘要：搜索不只用于推理时的候选选择，也可作为策略学习的数据发生器；rStar、rStar-Math 与 Agent Q 用 MCTS/自对弈/过程奖励产生轨迹，再以偏好优化或过程偏好模型训练更小的策略与价值模型。
- 必须覆盖的要点：
  - rStar 用互推理（mutual reasoning）与 MCTS 自对弈生成可验证推理轨迹，小模型可借搜索数据提升推理
  - rStar-Math 以代码增强 MCTS 与过程偏好模型（PPM）做自演化数学推理，搜索承担深思考与数据生成双重角色
  - Agent Q 在 Web 环境中结合 MCTS、自评与步级 DPO，把搜索轨迹转为策略更新，缓解复合误差
  - 学习型价值模型比纯 LLM 自评更稳定，但仍受分布偏移、奖励黑客与搜索成本约束
  - 与提示式 ToT/LATS 的区别：前者更新参数/价值模型，后者只在推理时扩展候选
- 绑定来源 ID：rstar-2024、rstar-math-2025、agent-q-2024、tot-2023、lats-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `tot-2023` · paper · 2023 · Tree of Thoughts: Deliberate Problem Solving with Large Language Models — Yao et al.；同行评议；思维树搜索式推理 https://arxiv.org/abs/2305.10601
- `lats-2023` · paper · 2023 · Language Agent Tree Search Unifies Reasoning Acting and Planning in Language Models — Andy Zhou et al.；同行评议（ICML 2024）；MCTS 与语言 Agent 结合 https://arxiv.org/abs/2310.04406
- `alphazero-2017` · paper · 2017 · Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm — David Silver et al.；预印本（期刊版 Science 2018）；MCTS 与策略/价值网络结合 https://arxiv.org/abs/1712.01815
- `rstar-2024` · paper · 2024 · Mutual Reasoning Makes Smaller LLMs Stronger Problem-Solvers — Zhenting Qi, Mingyuan Ma, Jiahang Xu et al.；预印本；rStar 互推理 MCTS 自对弈，小模型生成可验证推理轨迹 https://arxiv.org/abs/2408.06195v1
- `rstar-math-2025` · paper · 2025 · rStar-Math: Small LLMs Can Master Math Reasoning with Self-Evolved Deep Thinking — Xinyu Guan, Li Lyna Zhang, Yifei Liu et al.；预印本；代码增强 MCTS 与过程偏好模型的自演化数学推理 https://arxiv.org/abs/2501.04519v1
- `agent-q-2024` · paper · 2024 · Agent Q: Advanced Reasoning and Learning for Autonomous AI Agents — Pranav Putta, Edmund Mills, Naman Garg et al.；预印本；MCTS 搜索 + 步级 DPO 训练 Web Agent https://arxiv.org/abs/2408.07199v1

单元绑定来源：
- `agent-q-2024` · paper · 2024 · Agent Q: Advanced Reasoning and Learning for Autonomous AI Agents — Pranav Putta, Edmund Mills, Naman Garg et al.；预印本；MCTS 搜索 + 步级 DPO 训练 Web Agent https://arxiv.org/abs/2408.07199v1
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `alphazero-2017` · paper · 2017 · Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm — David Silver et al.；预印本（期刊版 Science 2018）；MCTS 与策略/价值网络结合 https://arxiv.org/abs/1712.01815
- `lats-2023` · paper · 2023 · Language Agent Tree Search Unifies Reasoning Acting and Planning in Language Models — Andy Zhou et al.；同行评议（ICML 2024）；MCTS 与语言 Agent 结合 https://arxiv.org/abs/2310.04406
- `rstar-2024` · paper · 2024 · Mutual Reasoning Makes Smaller LLMs Stronger Problem-Solvers — Zhenting Qi, Mingyuan Ma, Jiahang Xu et al.；预印本；rStar 互推理 MCTS 自对弈，小模型生成可验证推理轨迹 https://arxiv.org/abs/2408.06195v1
- `rstar-math-2025` · paper · 2025 · rStar-Math: Small LLMs Can Master Math Reasoning with Self-Evolved Deep Thinking — Xinyu Guan, Li Lyna Zhang, Yifei Liu et al.；预印本；代码增强 MCTS 与过程偏好模型的自演化数学推理 https://arxiv.org/abs/2501.04519v1
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `tot-2023` · paper · 2023 · Tree of Thoughts: Deliberate Problem Solving with Large Language Models — Yao et al.；同行评议；思维树搜索式推理 https://arxiv.org/abs/2305.10601

## 技术演进上下文

- 阶段「方法分化」：之后出现多条并行路线：提示式推理（CoT、Self-Ask、ToT）、推理-行动交错（ReAct、Reflexion）、记忆与检索增强（Generative Agents、MemGPT），以及符号规划与 LLM 结合（LLM+P、HTN），它们对“谁负责规划”给出不同答案。（局限：各路线工具与接口不统一，难以比较，且都受上下文与评估限制。）
- 阶段「前沿探索」：前沿研究转向搜索增强推理（ToT、LATS 与 MCTS 结合环境反馈）、经验与技能记忆（ExpeL、AWM、Voyager）、学习型世界模型（Dreamer、Genie、V-JEPA 2）以及元认知与自我修正的机制化。（局限：计算成本高、评估困难，自评与反思在缺少外部信号时可靠性存疑。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：核心阶段 · 多步任务、RAG 与决策
- Agent Harness 工程师（`agent-harness`）：进阶 · 反思、搜索与决策理论
- 具身智能算法工程师（`embodied`）：进阶 · 世界模型与搜索

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
