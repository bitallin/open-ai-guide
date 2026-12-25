# 写作简报 · 多 Agent 学习与经验迁移

- 主题 ID：`agt.multi.learning`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/learning.md`
- 单元目录：`src/content/handbook/agents/multi/learning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.memory, core.rl.foundations
- 相关主题：agt.multi.failure, core.rl.agentic
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论多 Agent 如何从交互经验中改进：用共享记忆沉淀成功轨迹与反思，对多智能体轨迹做筛选蒸馏与经验回放，通过集中训练分布执行与参数共享学习协作策略，并把一个环境或角色学到的技能迁移到新任务。核心难点是信用分配与经验污染。

## 本模块知识单元（按顺序写独立文件）

### 1. 共享记忆与知识沉淀（`agt.multi.learning.shared-memory`）
- 文件：`src/content/handbook/agents/multi/learning/shared-memory.md`
- order：1
- 摘要：多个 Agent 可共享情节记忆、技能库或知识库；Reflexion 将失败后的语言反思写入记忆供下次尝试使用。共享带来复用，但也可能传播错误经验、污染检索，因此需要写入审核、来源标注、过期策略与按角色隔离的读权限。
- 必须覆盖的要点：
  - 共享记忆条目应包含来源、时间、任务上下文与成功/失败标签
  - 反思写入前做质量过滤，避免把偶发失败归因固化为规则
  - 按角色区分只读与可写记忆，防止错误经验扩散到所有 Agent
  - 检索召回需考虑时效与任务相似度，避免陈旧经验误导新任务
  - 轨迹到可复用工作流/技能的记忆提炼（AWM）
- 绑定来源 ID：reflexion-2023、guo-survey、awm-2024

### 2. 轨迹筛选、经验回放与蒸馏（`agt.multi.learning.experience-replay`）
- 文件：`src/content/handbook/agents/multi/learning/experience-replay.md`
- order：2
- 摘要：多 Agent 执行产生大量轨迹，可按结果验证、步骤正确性或过程奖励筛选高质量样本，用于监督微调、知识蒸馏或经验回放；STaR 展示了自生成推理链经答案过滤后迭代自训练。若筛选信号有偏，错误轨迹会被强化并代代放大。
- 必须覆盖的要点：
  - 用最终答案验证或外部检查器筛选轨迹，避免仅凭模型自评
  - 把多 Agent 协作轨迹蒸馏为单 Agent 策略，减少部署时的通信成本
  - 按任务分布混合成功与失败样本，防止过拟合特定轨迹
  - 迭代自训练需监控多样性，避免模式坍缩与错误自举
  - 2024–2026 轨迹筛选与多轮 RL 训练
- 绑定来源 ID：reflexion-2023、star-paper、awm-2024、ragen-2025、agentgym-rl-2025

### 3. 协作式多智能体强化学习（`agt.multi.learning.marl`）
- 文件：`src/content/handbook/agents/multi/learning/marl.md`
- order：3
- 摘要：多智能体强化学习研究联合策略优化：集中训练分布执行（CTDE）用全局信息训练能利用局部观测的个体，MAPPO 把 PPO 扩展到合作多智能体游戏并验证了参数共享与集中价值函数的有效性。挑战包括非平稳性、信用分配与联合动作空间爆炸。
- 必须覆盖的要点：
  - CTDE 在训练时使用全局 critic，执行时每个 Agent 仅依赖局部观测
  - MAPPO 的成功依赖参数共享、集中 critic 与对 PPO 超参的仔细调整
  - 信用分配困难：全局奖励需归因到具体 Agent 的动作与通信
  - 其他 Agent 的策略同时更新造成非平稳，需要稳定化与足够采样
  - LLM 协作的 MARL 训练（联合奖励、信用分配）与 agentic RL 综述
- 绑定来源 ID：mappo-paper、guo-survey、marl-llm-collab-2025、malt-2024、gigpo-2025、agentic-rl-survey-2025

### 4. 技能迁移、专精与持续学习（`agt.multi.learning.transfer`）
- 文件：`src/content/handbook/agents/multi/learning/transfer.md`
- order：4
- 摘要：Agent 在任务中积累的技能可封装为可复用模块或记忆，Voyager 用自动课程与技能库在开放环境中持续增长能力；多 Agent 场景可让成员专精后再迁移到新任务。持续学习会面临灾难性遗忘、接口变化与旧技能失效，需要评测迁移后的真实增益。
- 必须覆盖的要点：
  - 把可验证成功的操作封装为带前置条件的技能库供后续调用
  - 角色专精提高局部效率，但过度特化会降低对任务变化的适应
  - 迁移评估必须在新分布任务上测量，区分复用与记忆过拟合
  - 持续更新共享技能需版本化与回归测试，防止旧任务退化
  - 跨环境训练与技能迁移的现代证据
- 绑定来源 ID：voyager-paper、reflexion-2023、agentgym-rl-2025、awm-2024、absolute-zero-2025

### 5. Agentic RL 与多 Agent 训练（`agt.multi.learning.agentic-rl`）
- 文件：`src/content/handbook/agents/multi/learning/agentic-rl.md`
- order：5
- 摘要：2025 年起，多 Agent 学习从经典 MARL（CTDE/MAPPO）扩展到 LLM Agent 的多轮强化学习：RAGEN 研究多轮训练中的自我演化与稳定性，AgentGym-RL 以多轮 RL 训练长程决策，GiGPO 用分组优势估计做步骤级信用分配，MALT 以多 Agent 轨迹联合训练，Agent Lightning 提供与框架解耦的训练基础设施。核心难题是信用分配、训练稳定性，以及多 Agent 增益能否对齐算力成本。
- 必须覆盖的要点：
  - 多轮 agentic RL 把完整交互轨迹作为优化对象，需要轨迹级/步骤级优势估计与稳定化技巧
  - 多 Agent 训练的信用分配可从全局奖励、分组相对优势或步级切分入手，避免为每个 Agent 手写奖励
  - CTDE 与参数共享仍适用，但 LLM 预训练并未针对协调优化，需要联合奖励与足够采样
  - Agent Lightning 等基础设施把训练与 Agent 框架执行解耦，支持任意 Agent 的 RL 训练
  - 训练收益必须与单 Agent、更多采样/更多 rollout 的等算力基线比较（与 eval.cost-stat 对齐）
- 绑定来源 ID：ragen-2025、agentgym-rl-2025、gigpo-2025、malt-2024、marl-llm-collab-2025、agentic-rl-survey-2025、agent-lightning-2025、mappo-paper

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `mappo-paper` · paper · 2021 · The Surprising Effectiveness of PPO in Cooperative, Multi-Agent Games — Chao Yu, Akash Velu, Eugene Vinitsky et al.；预印本；集中训练分布执行的 MAPPO 实证 https://arxiv.org/abs/2103.01955
- `voyager-paper` · paper · 2023 · Voyager: An Open-Ended Embodied Agent with Large Language Models — Guanzhi Wang, Yuqi Xie, Yunfan Jiang et al.；预印本；自动课程与可复用技能库 https://arxiv.org/abs/2305.16291
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `ragen-2025` · paper · 2025 · RAGEN: Understanding Self-Evolution in LLM Agents via Multi-Turn Reinforcement Learning — Zihan Wang, Kangrui Wang, Qineng Wang et al.；预印本；研究多轮强化学习中 LLM Agent 的自我演化与训练稳定性（RAGEN） https://arxiv.org/abs/2504.20073v2
- `agentgym-rl-2025` · paper · 2025 · AgentGym-RL: Training LLM Agents for Long-Horizon Decision Making through Multi-Turn Reinforcement Learning — Zhiheng Xi, Jixuan Huang, Chenyang Liao et al.；预印本；通过多轮强化学习训练长程决策 Agent 的环境与训练流程（AgentGym-RL） https://arxiv.org/abs/2509.08755v1
- `gigpo-2025` · paper · 2025 · Group-in-Group Policy Optimization for LLM Agent Training — Lang Feng, Zhenghai Xue, Tingcong Liu et al.；同行评议（NeurIPS 2025，arXiv comment）；分组优势估计实现细粒度步骤级信用分配（GiGPO） https://arxiv.org/abs/2505.10978v3
- `malt-2024` · paper · 2024 · MALT: Improving Reasoning with Multi-Agent LLM Training — Sumeet Ramesh Motwani, Chandler Smith, Rocktim Jyoti Das et al.；同行评议（COLM 2025，arXiv comment）；以多 Agent 交互轨迹联合训练 LLM 的多 Agent 训练方法（MALT） https://arxiv.org/abs/2412.01928v3
- `marl-llm-collab-2025` · paper · 2025 · LLM Collaboration With Multi-Agent Reinforcement Learning — Shuo Liu, Tianle Chen, Zeyu Liang et al.；预印本；针对 LLM 未为协作优化的问题，用多 Agent 强化学习训练协作策略 https://arxiv.org/abs/2508.04652v7
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `agent-lightning-2025` · paper · 2025 · Agent Lightning: Train ANY AI Agents with Reinforcement Learning — Xufang Luo, Yuge Zhang, Zhiyuan He et al.；Agent Lightning：面向任意 AI Agent 的强化学习训练 https://arxiv.org/abs/2508.03680
- `absolute-zero-2025` · paper · 2025 · Absolute Zero: Reinforced Self-play Reasoning with Zero Data — Zhao et al.；预印本；无外部数据、由代码执行器验证的自我博弈 RL https://arxiv.org/abs/2505.03335

单元绑定来源：
- `absolute-zero-2025` · paper · 2025 · Absolute Zero: Reinforced Self-play Reasoning with Zero Data — Zhao et al.；预印本；无外部数据、由代码执行器验证的自我博弈 RL https://arxiv.org/abs/2505.03335
- `agent-lightning-2025` · paper · 2025 · Agent Lightning: Train ANY AI Agents with Reinforcement Learning — Xufang Luo, Yuge Zhang, Zhiyuan He et al.；Agent Lightning：面向任意 AI Agent 的强化学习训练 https://arxiv.org/abs/2508.03680
- `agentgym-rl-2025` · paper · 2025 · AgentGym-RL: Training LLM Agents for Long-Horizon Decision Making through Multi-Turn Reinforcement Learning — Zhiheng Xi, Jixuan Huang, Chenyang Liao et al.；预印本；通过多轮强化学习训练长程决策 Agent 的环境与训练流程（AgentGym-RL） https://arxiv.org/abs/2509.08755v1
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `gigpo-2025` · paper · 2025 · Group-in-Group Policy Optimization for LLM Agent Training — Lang Feng, Zhenghai Xue, Tingcong Liu et al.；同行评议（NeurIPS 2025，arXiv comment）；分组优势估计实现细粒度步骤级信用分配（GiGPO） https://arxiv.org/abs/2505.10978v3
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `malt-2024` · paper · 2024 · MALT: Improving Reasoning with Multi-Agent LLM Training — Sumeet Ramesh Motwani, Chandler Smith, Rocktim Jyoti Das et al.；同行评议（COLM 2025，arXiv comment）；以多 Agent 交互轨迹联合训练 LLM 的多 Agent 训练方法（MALT） https://arxiv.org/abs/2412.01928v3
- `mappo-paper` · paper · 2021 · The Surprising Effectiveness of PPO in Cooperative, Multi-Agent Games — Chao Yu, Akash Velu, Eugene Vinitsky et al.；预印本；集中训练分布执行的 MAPPO 实证 https://arxiv.org/abs/2103.01955
- `marl-llm-collab-2025` · paper · 2025 · LLM Collaboration With Multi-Agent Reinforcement Learning — Shuo Liu, Tianle Chen, Zeyu Liang et al.；预印本；针对 LLM 未为协作优化的问题，用多 Agent 强化学习训练协作策略 https://arxiv.org/abs/2508.04652v7
- `ragen-2025` · paper · 2025 · RAGEN: Understanding Self-Evolution in LLM Agents via Multi-Turn Reinforcement Learning — Zihan Wang, Kangrui Wang, Qineng Wang et al.；预印本；研究多轮强化学习中 LLM Agent 的自我演化与训练稳定性（RAGEN） https://arxiv.org/abs/2504.20073v2
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `star-paper` · paper · 2022 · STaR: Bootstrapping Reasoning With Reasoning — Eric Zelikman, Yuhuai Wu, Jesse Mu et al.；同行评议；自生成推理链并按答案筛选自训练 https://arxiv.org/abs/2203.14465
- `voyager-paper` · paper · 2023 · Voyager: An Open-Ended Embodied Agent with Large Language Models — Guanzhi Wang, Yuqi Xie, Yunfan Jiang et al.；预印本；自动课程与可复用技能库 https://arxiv.org/abs/2305.16291

## 技术演进上下文

- 阶段「理论基础」：理论基础来自分布式问题求解与多智能体系统：合同网协议描述招标-投标-中标式任务分配，黑板模型共享部分解，通信复杂度刻画协调开销，CTDE 与参数共享为协作学习提供方法，投票与辩论则被用于在无唯一真值时汇总判断。（局限：经典假设（理性代理、明确效用、近独立错误）在 LLM 身上往往不成立，理论需重新校准。）
- 阶段「当前主流」：当前工程实践倾向把多 Agent 收敛为受控编排：由主代理拆分可并行子任务并委派给子代理，通过 MCP/A2A 接入工具与外部代理，以结构化工件和验收标准交接，设置预算、超时与终止条件，并用分布式追踪记录每一步；评估关注成本对齐与协作失败分类。（局限：多数生产收益仍来自并行和上下文隔离，而非真正的协商，长期状态与跨代理记忆仍难管理。）
- 阶段「前沿探索」：前沿研究转向多 Agent 学习与开放式进化：共享记忆与轨迹筛选用于积累经验，协作强化学习探索联合策略，Voyager 与达尔文 Gödel 机尝试自动课程、技能库和自修改代码，生成式智能体则用大群体模拟社会行为与规范形成。（局限：自生成数据和自修改代码带来奖励黑客、评估污染与安全可控性争议，结果难以独立复现。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：进阶 · 多智能体与自主学习
- Agent 应用工程师（`agent-app`）：前沿 · 自我改进 Agent
- Agent Harness 工程师（`agent-harness`）：前沿 · 长时 Agent 的可验证与学习

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
