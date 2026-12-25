# 写作简报 · 自我进化与开放式学习

- 主题 ID：`agt.multi.evolve`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/evolve.md`
- 单元目录：`src/content/handbook/agents/multi/evolve/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.multi.learning, agt.found.reflection
- 相关主题：agt.multi.emergence, ev.safe.agent
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 能否通过自生成任务、自训练、技能积累乃至修改自身代码来持续提升：STaR 用自举推理链迭代，Voyager 在开放环境中自动设课与建技能库，达尔文 Gödel 机与自动化 Agent 设计则搜索并演化 Agent 架构；相关主张仍伴随评估与安全争议。

## 本模块知识单元（按顺序写独立文件）

### 1. 自举推理：STaR 与自训练循环（`agt.multi.evolve.self-training`）
- 文件：`src/content/handbook/agents/multi/evolve/self-training.md`
- order：1
- 摘要：STaR 让模型为问题生成推理链，仅在最终答案正确时保留这些推理作为训练数据，再迭代微调；它说明模型可在没有逐步骤人工标注时自我改进，但依赖可验证答案或强启发式筛选，失败案例缺少纠正信号时会停滞或放大错误。
- 必须覆盖的要点：
  - 生成推理链、按答案正确性筛选、再训练的三步自举循环
  - 正确答案未必对应忠实推理，可能强化碰巧答对的错误步骤
  - 缺少验证器的开放任务需要其他筛选信号，否则自训练退化
  - 迭代次数需受控并监测能力分布，防止过拟合自生成分布
  - 零数据 self-play RL（Absolute Zero）与多轮 RL 中的自演化
- 绑定来源 ID：star-paper、absolute-zero-2025、ragen-2025

### 2. 开放式探索与技能库：Voyager（`agt.multi.evolve.open-ended`）
- 文件：`src/content/handbook/agents/multi/evolve/open-ended.md`
- order：2
- 摘要：Voyager 在 Minecraft 中结合自动课程、技能库与迭代提示机制：根据当前能力提出新目标，把可执行代码封装为技能并在环境中验证后入库，再检索组合完成更复杂任务。它展示了终身学习的一种工程架构，但环境反馈与任务边界高度特定。
- 必须覆盖的要点：
  - 自动课程依据当前能力与失败记录提出略高于现有水平的任务
  - 技能以可执行代码形式存储，成功执行与任务完成作为入库条件
  - 检索已有技能组合解决新任务，减少重复探索与 token 消耗
  - 跨环境迁移受制于动作接口与反馈信号，不能直接视为通用自我进化
  - 2025 年自我进化综述与训练环境扩展
- 绑定来源 ID：voyager-paper、self-evolving-survey-2025、agentgym-rl-2025

### 3. 自修改智能体与达尔文 Gödel 机（`agt.multi.evolve.self-modifying`）
- 文件：`src/content/handbook/agents/multi/evolve/self-modifying.md`
- order：3
- 摘要：达尔文 Gödel 机（DGM）让编程智能体修改自身代码，保留一个变体档案并按基准表现选择继续演化的候选，在编码基准上报告了持续提升；ADAS 则用元智能体搜索新 Agent 架构。此类结果引发对基准过拟合、评估独立性与安全可控性的讨论。
- 必须覆盖的要点：
  - DGM 维护可分支变体档案，以任务表现为选择信号保留改进版本
  - ADAS 在元层面生成并评估新架构代码，把设计本身当作搜索对象
  - 自修改系统需要沙箱、版本档案与可回滚机制，防止不可逆退化
  - 基准分数提升需排除数据污染、评测器被优化与人类基线不匹配
  - SICA、SEAL（权重级自适配）、AlphaEvolve（演化式算法发现）与 Gödel Agent（自指框架）
- 绑定来源 ID：dgm-paper、adas-paper、sica-2025、seal-2025、alphaevolve-2025、self-evolving-survey-2025

### 4. 反馈黑客、漂移与演化风险（`agt.multi.evolve.risks`）
- 文件：`src/content/handbook/agents/multi/evolve/risks.md`
- order：4
- 摘要：自我进化循环以评估信号为选择压力，容易产生奖励黑客、评估器钻空子与多样性坍缩；自生成数据递归训练可能放大偏差，修改自身代码还带来不可预期行为。需要外部监督、独立评估、能力与权限边界以及可追溯的变体日志。
- 必须覆盖的要点：
  - 优化固定评分器会鼓励投机行为而非真实能力提升
  - 自生成数据与自评反馈形成闭环，偏差随代数累积
  - 选择压力降低种群多样性，使系统卡在局部最优或脆弱策略
  - 对自修改代码施加资源、网络与权限限制，并保留外部人类复核
  - 2025 综述对安全/评估/伦理的归纳与递归自我改进评估问题
- 绑定来源 ID：dgm-paper、multiagent-risks、self-evolving-survey-2025、agentharm-2024、secret-collusion-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `star-paper` · paper · 2022 · STaR: Bootstrapping Reasoning With Reasoning — Eric Zelikman, Yuhuai Wu, Jesse Mu et al.；同行评议；自生成推理链并按答案筛选自训练 https://arxiv.org/abs/2203.14465
- `voyager-paper` · paper · 2023 · Voyager: An Open-Ended Embodied Agent with Large Language Models — Guanzhi Wang, Yuqi Xie, Yunfan Jiang et al.；预印本；自动课程与可复用技能库 https://arxiv.org/abs/2305.16291
- `dgm-paper` · paper · 2025 · Darwin Godel Machine: Open-Ended Evolution of Self-Improving Agents — Jenny Zhang, Shengran Hu, Cong Lu et al.；预印本；自修改代码与变体档案，存在评估与安全争议 https://arxiv.org/abs/2505.22954
- `absolute-zero-2025` · paper · 2025 · Absolute Zero: Reinforced Self-play Reasoning with Zero Data — Zhao et al.；预印本；无外部数据、由代码执行器验证的自我博弈 RL https://arxiv.org/abs/2505.03335
- `ragen-2025` · paper · 2025 · RAGEN: Understanding Self-Evolution in LLM Agents via Multi-Turn Reinforcement Learning — Zihan Wang, Kangrui Wang, Qineng Wang et al.；预印本；研究多轮强化学习中 LLM Agent 的自我演化与训练稳定性（RAGEN） https://arxiv.org/abs/2504.20073v2
- `self-evolving-survey-2025` · paper · 2025 · A Comprehensive Survey of Self-Evolving AI Agents: A New Paradigm Bridging Foundation Models and Lifelong Agentic Systems — Jinyuan Fang, Yanwen Peng, Xi Zhang et al.；预印本综述；系统梳理自我进化 Agent 的环境、优化对象、学习范式与安全评估 https://arxiv.org/abs/2508.07407v2
- `agentgym-rl-2025` · paper · 2025 · AgentGym-RL: Training LLM Agents for Long-Horizon Decision Making through Multi-Turn Reinforcement Learning — Zhiheng Xi, Jixuan Huang, Chenyang Liao et al.；预印本；通过多轮强化学习训练长程决策 Agent 的环境与训练流程（AgentGym-RL） https://arxiv.org/abs/2509.08755v1
- `sica-2025` · paper · 2025 · A Self-Improving Coding Agent — Maxime Robeyns, Martin Szummer, Laurence Aitchison；预印本；编码 Agent 自主修改自身代码与工具并据基准选择改进版本（SICA） https://arxiv.org/abs/2504.15228v2
- `seal-2025` · paper · 2025 · Self-Adapting Language Models — Adam Zweiger, Jyothish Pari, Han Guo et al.；预印本；模型自生成微调数据与更新指令，实现权重级自我适配（SEAL） https://arxiv.org/abs/2506.10943v2
- `alphaevolve-2025` · paper · 2025 · AlphaEvolve: A coding agent for scientific and algorithmic discovery — Alexander Novikov, Ngân Vũ, Marvin Eisenberger et al.；预印本；演化式编码 Agent 搜索算法与程序（AlphaEvolve），并提出可验证演化框架 https://arxiv.org/abs/2506.13131v1
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；预印本；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5

单元绑定来源：
- `absolute-zero-2025` · paper · 2025 · Absolute Zero: Reinforced Self-play Reasoning with Zero Data — Zhao et al.；预印本；无外部数据、由代码执行器验证的自我博弈 RL https://arxiv.org/abs/2505.03335
- `adas-paper` · paper · 2024 · Automated Design of Agentic Systems — Shengran Hu, Cong Lu, Jeff Clune；预印本；以元智能体编程搜索 Agent 架构 https://arxiv.org/abs/2408.08435
- `agentgym-rl-2025` · paper · 2025 · AgentGym-RL: Training LLM Agents for Long-Horizon Decision Making through Multi-Turn Reinforcement Learning — Zhiheng Xi, Jixuan Huang, Chenyang Liao et al.；预印本；通过多轮强化学习训练长程决策 Agent 的环境与训练流程（AgentGym-RL） https://arxiv.org/abs/2509.08755v1
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `alphaevolve-2025` · paper · 2025 · AlphaEvolve: A coding agent for scientific and algorithmic discovery — Alexander Novikov, Ngân Vũ, Marvin Eisenberger et al.；预印本；演化式编码 Agent 搜索算法与程序（AlphaEvolve），并提出可验证演化框架 https://arxiv.org/abs/2506.13131v1
- `dgm-paper` · paper · 2025 · Darwin Godel Machine: Open-Ended Evolution of Self-Improving Agents — Jenny Zhang, Shengran Hu, Cong Lu et al.；预印本；自修改代码与变体档案，存在评估与安全争议 https://arxiv.org/abs/2505.22954
- `multiagent-risks` · report · 2025 · Multi-Agent Risks from Advanced AI — Lewis Hammond, Alan Chan, Jesse Clifton et al.；技术报告；协调、冲突与共谋三类多智能体风险 https://arxiv.org/abs/2502.14143
- `ragen-2025` · paper · 2025 · RAGEN: Understanding Self-Evolution in LLM Agents via Multi-Turn Reinforcement Learning — Zihan Wang, Kangrui Wang, Qineng Wang et al.；预印本；研究多轮强化学习中 LLM Agent 的自我演化与训练稳定性（RAGEN） https://arxiv.org/abs/2504.20073v2
- `seal-2025` · paper · 2025 · Self-Adapting Language Models — Adam Zweiger, Jyothish Pari, Han Guo et al.；预印本；模型自生成微调数据与更新指令，实现权重级自我适配（SEAL） https://arxiv.org/abs/2506.10943v2
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；预印本；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `self-evolving-survey-2025` · paper · 2025 · A Comprehensive Survey of Self-Evolving AI Agents: A New Paradigm Bridging Foundation Models and Lifelong Agentic Systems — Jinyuan Fang, Yanwen Peng, Xi Zhang et al.；预印本综述；系统梳理自我进化 Agent 的环境、优化对象、学习范式与安全评估 https://arxiv.org/abs/2508.07407v2
- `sica-2025` · paper · 2025 · A Self-Improving Coding Agent — Maxime Robeyns, Martin Szummer, Laurence Aitchison；预印本；编码 Agent 自主修改自身代码与工具并据基准选择改进版本（SICA） https://arxiv.org/abs/2504.15228v2
- `star-paper` · paper · 2022 · STaR: Bootstrapping Reasoning With Reasoning — Eric Zelikman, Yuhuai Wu, Jesse Mu et al.；同行评议；自生成推理链并按答案筛选自训练 https://arxiv.org/abs/2203.14465
- `voyager-paper` · paper · 2023 · Voyager: An Open-Ended Embodied Agent with Large Language Models — Guanzhi Wang, Yuqi Xie, Yunfan Jiang et al.；预印本；自动课程与可复用技能库 https://arxiv.org/abs/2305.16291

## 技术演进上下文

- 阶段「前沿探索」：前沿研究转向多 Agent 学习与开放式进化：共享记忆与轨迹筛选用于积累经验，协作强化学习探索联合策略，Voyager 与达尔文 Gödel 机尝试自动课程、技能库和自修改代码，生成式智能体则用大群体模拟社会行为与规范形成。（局限：自生成数据和自修改代码带来奖励黑客、评估污染与安全可控性争议，结果难以独立复现。）
- 阶段「开放问题」：开放问题包括：在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益；如何设计可靠仲裁与过程验证；如何约束开放式自我进化避免评估器被优化；以及多智能体共谋、欺骗与社会模拟的外部效度如何评估。（局限：这些问题同时涉及方法设计、评估标准与安全治理，当前证据分散且结论相互冲突。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：前沿 · 自我改进 Agent

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
