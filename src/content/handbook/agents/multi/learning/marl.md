---
uid: agt.multi.learning.marl
kind: unit
title: 协作式多智能体强化学习
description: 从多个智能体联合学习时的信用分配、非平稳性与联合动作爆炸出发，推导 Dec-POMDP、CTDE 集中 critic 的方差缩减与 MAPPO 的成立条件，并连接 LLM 协作的 MARL 训练。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

多个智能体一起完成任务时，最直接的想法是“各自用强化学习训练，最后合起来用”。但合作任务中，每个智能体的回报取决于其他人的动作：一个 Agent 的“正确”动作在队友配合时带来成功，在队友失误时毫无价值；如果只根据全局奖励更新，它无法知道自己该负多少责任。这就是**信用分配**（credit assignment）问题。同时，每个 Agent 的策略都在更新，环境从单个 Agent 的视角看是**非平稳**的：同一状态、同一动作，昨天和今天可能得到不同回报。再叠加动作空间（对 LLM 是巨大的词表与工具调用空间），联合动作空间随 Agent 数指数增长，直接中心化决策不可行。

多智能体强化学习（MARL）用集中训练、分布执行（Centralized Training with Decentralized Execution，CTDE）回应这些矛盾：训练时允许使用全局状态、联合动作或集中 critic，执行时每个 Agent 只依赖局部观测。MAPPO（Multi-Agent PPO）把 PPO 扩展到合作多智能体游戏，论文报告在粒子世界、StarCraft 多智能体挑战、Google Research Football 与 Hanabi 四个平台上，少量超参调整、不做领域特定修改即可与离策略方法竞争或更好（[MAPPO](source:mappo-paper)，同行评议，NeurIPS 2022 Datasets & Benchmarks；arXiv 2021）。它说明简单的 on-policy PPO 加集中价值函数与参数共享就能成为强基线。

但 MARL 的经典问题在 LLM 多 Agent 中并未消失，只是换了形态。LLM 通常独立预训练，未针对协调优化；现有微调框架多依赖个体奖励，需要为每个 Agent 设计复杂奖励。MAGRPO（Multi-Agent Group Relative Policy Optimization；[MAGRPO](source:marl-llm-collab-2025)，同行评议，AAAI 2026；arXiv 2025）把 LLM 协作建模为合作 MARL，用多 Agent 多轮组相对策略优化训练写作与编码协作；MALT（Multi-Agent LLM Training；[MALT](source:malt-2024)，同行评议，COLM 2025）把推理拆成生成、验证、修正，用多 Agent 搜索树与价值迭代回传奖励；GiGPO（Group-in-Group Policy Optimization；[GiGPO](source:gigpo-2025)，同行评议，NeurIPS 2025）用“组中组”优势做步骤级信用分配。Agentic RL 综述（[Agentic RL Survey](source:agentic-rl-survey-2025)，同行评议期刊综述，TMLR 2026；arXiv 2025）把单步 MDP 与多轮 POMDP 的差别系统化。

本单元回答：CTDE 为什么能在训练时用全局信息、执行时只用局部观测？集中 critic 为什么能降低方差，它是否解决信用分配？MAPPO 的成功依赖哪些条件？全局奖励如何造成信用稀释，非平稳性如何改变梯度与价值估计？LLM 协作的 MARL 训练有哪些新做法与开放问题？学完本单元，你应能：

1. 写出 Dec-POMDP 的目标与 CTDE 的训练/执行信息结构，区分集中 critic、参数共享与中心化执行。
2. 推导集中基线相对局部基线的方差缩减，解释它成立的条件与不成立的情形。
3. 手算全局奖励下的信用稀释、非平稳性造成的价值偏移与 GAE 优势，说明信用分配为何困难。
4. 说明 MAPPO 依赖参数共享、集中价值函数与 PPO 超参调整，比较 MALT、MAGRPO、GiGPO 的信用分配方式，并列出联合动作爆炸、非平稳性与异构角色带来的失效条件。

## 先修与直觉

先修是 [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp)、[Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic)、[GAE 与偏差-方差权衡](unit:core.rl.policy-gradient.gae)、[PPO：裁剪目标与实现细节](unit:core.rl.algorithms.ppo) 与 [GRPO：组内相对优势与无 critic 目标](unit:core.rl.policy-opt.grpo)。边界：多轮 LLM Agent 的轨迹级训练与系统见 [Agentic RL 与多 Agent 训练单元](unit:agt.multi.learning.agentic-rl)；轨迹筛选与回放见 [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)；运行时通信成本与错误传播见 [通信开销与上下文膨胀单元](unit:agt.multi.failure.token-cost) 及 [级联失败传播](unit:agt.multi.failure.error-propagation)。

直觉上，CTDE 像一支球队：训练时有教练能看到全场（全局状态、所有球员的动作与结果），可以告诉每个球员“你这次跑位在队友传球到位时是对的”；比赛时球员只能看到自己视野内的局部信息（局部观测），必须按训练学到的策略行动。集中 critic 就是教练的“全场视角价值估计”：它知道当前全局局面好不好，从而让球员的优势估计更稳定。参数共享则是让所有球员共享一套策略参数，并把 agent ID/角色编码作为输入条件化（而不是为每个位置单独微调）；它让数据更多、样本效率更高，但如果球员位置差异很大（前锋与守门员），共享一套参数会互相干扰。

这个直觉有三条边界。第一，**集中 critic 不等于信用分配**：它估计的是全局状态的价值 $V(s)$，不告诉你是哪个 Agent 的动作导致成功；要归因到具体动作，需要个体优势、反事实基线或分组/步骤级切分。第二，**执行时不能偷偷用全局信息**：如果执行策略依赖全局状态或队友动作，那就不是分布执行，部署时无法满足；训练时用全局信息是为了学出更好的局部策略，而不是把全局信息带进执行。第三，**非平稳性不会因为 CTDE 消失**：队友策略在更新，集中 critic 的价值目标也在变；CTDE 提供的是训练信号，不是稳定性的保证。需要足够采样、稳定的更新、共享参数或角色条件化、以及合理的探索。

## 定义、假设与符号

**定义（Dec-POMDP）**：合作多智能体任务可写为 $\langle N, S, \{A_i\}, \{O_i\}, P, R, \gamma \rangle$，其中 $N$ 个 Agent，全局状态 $s\in S$，Agent $i$ 的动作 $a_i\in A_i$、局部观测 $o_i\in O_i$；联合动作 $a=(a_1,\dots,a_N)$；转移 $P(s'\mid s,a)$；共享奖励 $R(s,a)$；折扣 $\gamma\in[0,1)$。每个 Agent 的策略 $\pi_i(a_i\mid o_i)$（或带历史），联合策略 $\pi(a\mid o)=\prod_i\pi_i(a_i\mid o_i)$。目标

$$
J(\theta)=\mathbb{E}_{\tau\sim\pi_\theta}\left[\sum_{t=0}^{T-1}\gamma^t R(s_t,a_t)\right],
$$

其中 $\theta$ 是所有 Agent 的策略参数（可共享或分开）。

**定义（CTDE）**：训练阶段允许使用全局状态 $s$、联合动作 $a$ 或其他 Agent 的信息来学习 critic、价值函数或辅助损失；执行阶段每个 Agent 只使用自己的局部观测 $o_i$（以及自己的历史）选择动作。MAPPO 采用集中价值函数 $V_\phi(s)$ 与共享 actor 参数 $\theta$；执行时 actor 只输入 $o_i$。

**定义（参数共享）**：所有 Agent 使用同一套策略参数 $\theta$（可加角色标识/位置编码），梯度为各 Agent 轨迹梯度的和：

$$
\nabla_\theta J=\mathbb{E}\left[\sum_{i=1}^{N}\sum_{t}\nabla_\theta\log\pi_\theta(a_{i,t}\mid o_{i,t})\,A_{i,t}\right].
$$

共享适用于同质 Agent 或可角色条件化的任务；异构动作空间或角色差异大时，需要分开参数或独立输出头。

**定义（信用分配）**：把联合回报或全局奖励归因到具体 Agent 的动作、通信或步骤的过程。常见信号包括全局奖励、个体奖励、反事实/留一基线、分组相对优势（如 GiGPO）与价值迭代回传（如 MALT）。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $\gamma$ | 折扣因子 | 无量纲 |
| $V_\phi(s)$ | 集中价值函数 | 奖励单位 |
| $G_t$ | 从 $t$ 开始的折扣回报 | 奖励单位 |
| $A_{i,t}$ | 第 $i$ 个 Agent 在时刻 $t$ 的优势估计 | 奖励单位 |
| $p_A,p_B$ | 两个 Agent 选择正确动作的概率 | 无量纲 |

**假设与口径**：合作任务使用共享奖励；训练时可获得全局状态与联合动作，执行时只依赖局部观测；同质 Agent 可共享参数，异构 Agent 需角色条件化或分开参数；LLM 的动作是 token/工具调用序列；MAPPO、MALT、MAGRPO、GiGPO 的结果来自各自平台与配置，证据类型不同。

## 推导、原理与机制

### Dec-POMDP 与联合动作爆炸

若所有 Agent 都能看到全局状态并中心化选联合动作，问题退化为单 Agent MDP，动作空间为 $A=A_1\times\cdots\times A_N$。若每个 Agent 有 $|A|$ 个离散动作，联合动作数为 $|A|^N$：$N=5,|A|=10$ 时为 $10^5$；$N=10$ 时为 $10^{10}$。枚举联合动作很快不可行，LLM 的动作还是词表大小的 token 序列与工具调用组合。

CTDE 的分解思路是：**执行时用局部策略 $\pi_i(a_i\mid o_i)$，避免枚举联合动作；训练时用全局信息学习 critic 或辅助信号，降低方差**。MAPPO 的集中价值函数只输入全局状态 $s$（不输入联合动作），通过 $V(s)$ 给每个 Agent 同一个基线，再配合 GAE 计算优势。这牺牲了对联合动作的精确 $Q$ 值，换来可扩展性；代价是 $V(s)$ 不能区分哪个 Agent 的动作好。

### CTDE 与集中 critic 的方差缩减

设回报 $G$，基线 $b$ 只依赖状态（或观测），策略梯度使用 $G-b$。对任意只依赖状态的 $b$，有 $\mathbb{E}[b\nabla\log\pi]=0$，所以基线不改变梯度期望，只改变方差。把方差分解：

$$
\mathrm{Var}(G-b(o))=\mathbb{E}\big[\mathrm{Var}(G\mid s)\big]+\mathrm{Var}\big(\mathbb{E}[G\mid s]-b(o)\big),
$$

其中 $o$ 是局部观测、$s$ 是全局状态。若 $b(o)=\mathbb{E}[G\mid o]$，第二项是 $\mathrm{Var}(\mathbb{E}[G\mid s]-\mathbb{E}[G\mid o])$；若集中 critic 用 $b(s)=\mathbb{E}[G\mid s]$，第二项变为 0，只剩状态内方差 $\mathbb{E}[\mathrm{Var}(G\mid s)]$。因此**全局状态能解释的回报方差越多，集中基线相对局部基线的方差缩减越大**。

举例：设 $G\in\{0,1\}$，成功与否由全局状态 $s$ 决定：$P(G=1\mid s_1)=0.8$、$P(G=1\mid s_2)=0.2$，且局部观测 $o$ 无法区分 $s_1,s_2$（各占 50%）。则 $\mathbb{E}[G]=0.5$，$\mathrm{Var}(G)=0.25$。局部基线 $b(o)=0.5$ 时，残差方差仍为 0.25；集中基线 $b(s)$ 时，残差方差

$$
\mathbb{E}[\mathrm{Var}(G\mid s)]=0.5\times(0.8\times0.2)+0.5\times(0.2\times0.8)=0.16,
$$

方差从 0.25 降到 0.16，减少 36%。这个例子的成立条件是：全局状态确实携带局部观测没有的信息，且 critic 能学好 $V(s)$；如果局部观测已经足够、或者全局状态噪声很大、或者 critic 欠拟合，集中 critic 的收益会缩小甚至为负。

参数共享的梯度是各 Agent 梯度的和。它的收益是样本效率：$N$ 个 Agent 的数据共同训练一套参数，且同质任务中“一个 Agent 学会的动作”可以迁移给其他 Agent；风险是异构性：如果两个 Agent 的最优策略差异很大（例如规划者与执行者、攻方与守方），共享参数会让梯度互相冲突，需要角色编码、条件化或分开参数。MAPPO 论文强调参数共享与集中价值函数是有效性的重要因素，但它的实验主要是同质/可共享的合作游戏；不能把它直接外推到角色高度异构的 LLM 多 Agent 系统。

### MAPPO 的机制与实证条件

MAPPO 把 PPO 的裁剪目标用于每个 Agent，使用共享 actor 参数与集中 critic $V_\phi(s)$，配合 GAE 与优势归一化等实现细节（PPO 目标见 [PPO：裁剪目标与实现细节](unit:core.rl.algorithms.ppo)）。论文的贡献不是新算法，而是系统验证：在粒子世界、StarCraft 多智能体挑战、Google Research Football 与 Hanabi 上，PPO 类方法经过少量超参调整即可与离策略方法竞争或更好；论文还通过消融分析实现与超参数因素（价值归一化、裁剪、mini-batch、优势归一化等）。证据类型是 NeurIPS 2022 Datasets & Benchmarks 同行评议（arXiv 2021），平台与超参数特定，不能把“PPO 在多智能体上总是更强”当成普遍定律；它的意义是**简单 on-policy 方法在合适实现下是强基线**。

成立条件：合作共享奖励、同质或可共享参数的 Agent、训练有全局状态而执行只需局部观测、足够并行采样、仔细调参、集中 critic 稳定。破坏这些条件（异构角色、无全局状态、采样少、超参不当）时优势可能消失。

### 信用分配与非平稳性

**信用稀释**：设两个 Agent 的动作 $a_A,a_B\in\{C,W\}$，联合奖励 $R=1$ 当且仅当两者都选 $C$。设 $P(a_A=C)=0.9$、$P(a_B=C)=0.5$，且两者独立，则 $\mathbb{E}[R]=0.9\times0.5=0.45$。用全局基线 $b=0.45$ 计算条件优势：

$$
\mathbb{E}[R\mid a_A=C]-b=0.5-0.45=0.05,\qquad
\mathbb{E}[R\mid a_A=W]-b=0-0.45=-0.45,
$$

$$
\mathbb{E}[R\mid a_B=C]-b=0.9-0.45=0.45,\qquad
\mathbb{E}[R\mid a_B=W]-b=-0.45.
$$

A 更可靠（0.9）却被 B 的 0.5 稀释，条件优势只有 0.05，B 为 0.45；若 A 总是做对（$p_A=1$），其条件优势恒为 0。**全局奖励给所有 Agent 同一个标量，无法按贡献分配**，因此需要个体奖励、反事实基线、分组相对优势或步骤级切分。

**非平稳性**：从 Agent $i$ 的视角，转移与回报依赖其他 Agent 的策略 $\pi_{-i}$。设 A 的 $p=0.9$、B 的 $q$ 从 0.2 变到 0.8，则 $J=pq$ 从 0.18 变到 0.72，A 的梯度系数 $\partial J/\partial p=q$ 从 0.2 变到 0.8（4 倍）；若 critic 仍用旧价值，误差为 $0.72-0.18=0.54$（奖励单位）。缓解：足够采样、集中 critic、角色条件化、保守学习率与裁剪；CTDE 提供训练信号，但不能把非平稳环境变成平稳。

### LLM 协作的 MARL

**MAGRPO（同行评议，AAAI 2026；arXiv 2025）** 把 LLM 协作建模为合作 MARL，提出多 Agent 多轮的 Multi-Agent Group Relative Policy Optimization，针对 LLM 独立预训练、未针对协调优化、个体奖励难设计的问题；它用联合奖励与组相对策略优化训练多 Agent 多轮协作，在写作与编码协作上报告有效合作（[MAGRPO](source:marl-llm-collab-2025)）。

**MALT（同行评议，COLM 2025）** 把推理分成生成、验证、修正三个角色形成序列管线；训练时对每个角色重复采样构成多 Agent 搜索树，最终输出用真值评分，再用价值迭代把奖励回传给各角色条件模型，自动产生后训练数据。论文报告 MATH、GSM8K、CSQA 相对同一基线 LLM 提升 15.66%、7.42%、9.40%（相对值）（[MALT](source:malt-2024)）。它的信用分配通过搜索树价值迭代，而不是全局奖励直接给每个 Agent。

**GiGPO（同行评议，NeurIPS 2025）** 针对多轮 Agent 的稀疏/延迟奖励，提出组中组策略优化：回合级用完整轨迹组计算宏观相对优势；步骤级通过“锚点状态分组”识别跨轨迹重复出现的环境状态，把同一状态出发的动作分组计算微观相对优势，保持无 critic、低内存、无需额外 rollout。论文在 ALFWorld、WebShop 与搜索增强 QA 上用 Qwen2.5-1.5B/3B/7B-Instruct 评估，报告相对 GRPO 在 ALFWorld 提升超过 12%、WebShop 超过 9%，QA 3B 为 42.1%、7B 为 47.2%（[GiGPO](source:gigpo-2025)）。细节见 [Agentic RL 与多 Agent 训练](unit:agt.multi.learning.agentic-rl)。

### 伪代码：CTDE 训练循环

```text
输入: N 个 Agent, 环境 P, 共享 actor 参数 θ, 集中 critic V_φ(s), 步数 T,
      PPO epochs K, 裁剪 ε, GAE λ, 折扣 γ, 并行环境数 E
输出: 训练后的 θ, φ
1  for iteration:
2      for each env e in 1..E:
3          s_0 ~ ρ_0
4          for t=0..T-1:
5              o_i,t ← observe_i(s_t) for i=1..N        # 执行只用局部观测
6              a_i,t ~ π_θ(·|o_i,t)                      # 可加角色编码
7              s_{t+1} ~ P(·|s_t, a_t); r_t ← R(s_t, a_t)
8          compute returns G_t, centralized values V_φ(s_t)   # V_φ 为共享集中 critic
9          for i=1..N: A_{i,t} ← GAE(G_t, V_φ(s_t), γ, λ)
10     update φ by regressing V_φ(s_t) to G_t
11     for epoch in 1..K:
12         for i=1..N: ratio_{i,t} ← π_θ(a_{i,t}|o_{i,t}) / π_old(a_{i,t}|o_{i,t})
13         L ← -min(ratio_{i,t}·A_{i,t}, clip(ratio_{i,t},1-ε,1+ε)·A_{i,t})  # 对 i,t 求和
14         update θ (shared across agents; role-conditioned if needed)
15     periodically evaluate on held-out tasks; check value error / reward variance
复杂度: 采样 O(E·T·(N·C_act + C_env))；critic 更新 O(E·T·C_V)；内存 O(E·T·N)（on-policy）
```

伪代码要点：第 5-6 行执行只用 $o_i$；第 8-9 行训练用全局 $s_t$ 计算集中价值，并按 Agent 索引 $i$ 计算各自的 $A_{i,t}$（共享同一个 $V_\phi(s_t)$）；第 12 行按 Agent 索引计算各自 ratio，actor 参数 $\theta$ 共享；第 14 行共享参数可加角色编码；第 15 行监控价值误差与奖励方差。采样成本随 $E\cdot T\cdot N$ 增长；若每个 Agent 的前向成本为 $C_{\text{act}}$，多 Agent 训练成本约为单 Agent 的 $N$ 倍，这也是 [Agentic RL 与多 Agent 训练](unit:agt.multi.learning.agentic-rl) 中“等算力基线”的起点。

## 手算示例：方差缩减与信用稀释

以下数字为说明性假设；单位与口径在每步标出。

### 例一：集中基线相对局部基线的方差缩减

设 $G\in\{0,1\}$，全局状态 $s_1,s_2$ 各占 50%，$P(G=1\mid s_1)=0.8$、$P(G=1\mid s_2)=0.2$，局部观测 $o$ 无法区分 $s_1,s_2$。则 $\mathbb{E}[G]=0.5$，$\mathrm{Var}(G)=0.25$。局部基线 $b(o)=0.5$ 的残差方差为 0.25；集中基线 $b(s)=\mathbb{E}[G\mid s]$ 的残差方差为

$$
0.5\times(0.8\times0.2)+0.5\times(0.2\times0.8)=0.16,
$$

减少 $(0.25-0.16)/0.25=36\%$。**条件**：全局状态提供局部观测之外的信息，且 critic 能准确估计 $V(s)$；若 $o$ 已能区分 $s$，或 critic 欠拟合，收益消失。

### 例二：全局奖励的信用稀释

两个 Agent 独立选择 $C/W$，$R=1$ 当且仅当都选 $C$；$p_A=0.9$、$p_B=0.5$，$\mathbb{E}[R]=0.45$。用全局基线 $0.45$：A 在 $C$ 时优势 $0.5-0.45=0.05$，在 $W$ 时 $0-0.45=-0.45$；B 在 $C$ 时优势 $0.9-0.45=0.45$，在 $W$ 时 $-0.45$。A 更可靠，却只得到 0.05 的正优势，而 B 得到 0.45；如果 A 总是选 $C$（$p_A=1$），则 A 的条件优势恒为 0，全局奖励完全无法再训练 A。**含义**：全局奖励给所有 Agent 同一个标量，无法按贡献分配；需要个体奖励、反事实基线、组相对优势或步骤级切分。

## 对比、变体与权衡

表 1 比较几种训练信息结构与信用分配方式。

| 方案 | 训练信息 | 执行信息 | 信用信号 | 主要局限 |
| --- | --- | --- | --- | --- |
| 独立 PPO（无共享） | 各自局部轨迹 | 局部观测 | 各自奖励/全局奖励 | 非平稳、信用稀释、样本效率低 |
| MAPPO（参数共享 + 集中 V） | 全局状态 $s$ + 局部观测 | 局部观测 | 全局 $V(s)$ + GAE | V 不区分个体贡献；异构角色共享冲突 |
| 集中 Q(s,a) | 全局状态 + 联合动作 | 局部观测 | 联合 Q | 联合动作空间爆炸；训练难 |
| 分组相对优势（GiGPO） | 轨迹组 + 锚点状态 | 局部观测 | 回合级 + 步骤级相对优势 | 依赖重复状态；状态匹配与随机性 |
| 多 Agent 价值迭代（MALT） | 多 Agent 搜索树 + 真值 | 各角色模型 | 价值迭代回传 | 角色管线特定；离策略数据分布 |

选择建议：同质、共享奖励、可拿全局状态的任务，先用 MAPPO 类 CTDE 作为强基线；异构角色或长程 LLM 任务，优先考虑角色条件化/分开参数、联合奖励与组相对优势、步骤级信用分配；如果任务有可验证终态且多 Agent 协作收益主要来自并行/验证，也可以不训练 MARL，而用轨迹筛选/蒸馏（见 [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)）或推理时编排。是否训练 MARL 取决于“联合策略能否带来超过单 Agent 与更多采样的收益”，而不取决于“多 Agent 看起来更先进”。

## 误区、反例与失效条件

1. **误区：CTDE 意味着执行时也能用全局状态。** CTDE 的“D”是 decentralized execution：执行时每个 Agent 只能依赖局部观测 $o_i$（或自己的历史）。若执行策略偷偷输入全局状态或队友动作，部署时无法满足，训练—执行不一致。破坏条件是执行环境不提供全局状态或 Agent 无法实时共享；应重新设计观测/通信。

2. **误区：集中 critic 解决了信用分配。** $V(s)$ 只估计全局状态价值，给所有 Agent 同一个基线；它降低方差，但不告诉你是哪个 Agent 的动作导致成功。前文算例中 A 在 $p_A=1$ 时条件优势恒为 0。破坏条件是只有全局奖励、无个体/反事实/步骤级信号；需要额外信用分配机制。

3. **误区：参数共享总是更好。** 共享在**同质** Agent 上提高样本效率、允许动作迁移；但异构角色（规划者 vs 执行者）最优策略差异大，共享会让梯度冲突，甚至让一个角色的数据破坏另一个角色的策略。破坏条件是角色、观测或动作空间差异大；应使用角色编码、条件化或分开参数，并消融验证。

4. **误区：MAPPO 的结论说明 PPO 在多智能体上普遍优于离策略方法。** MAPPO 论文在四个合作平台、特定超参与实现下报告竞争或更好的结果；它强调“少量调参、无领域特定算法修改”就能成为强基线，不是“任何多 Agent 任务上 PPO 都更好”。破坏条件是异构任务、连续控制、通信受限或采样预算不同；复现应报告平台、模型、超参、并行环境数与样本效率。

## 前沿与开放问题

- **MAPPO（同行评议，NeurIPS 2022 Datasets & Benchmarks；arXiv 2021）。** 在四个合作平台系统评估 PPO，报告集中价值函数、参数共享与实现细节的重要性（[MAPPO](source:mappo-paper)）。它是 CTDE 强基线，但证据早于 LLM Agent 时代；用于 LLM 多 Agent 需重新验证动作空间、观测与超参。
- **MALT（同行评议，COLM 2025；arXiv 2024）。** 生成—验证—修正多 Agent 管线、搜索树与价值迭代，把终态奖励回传给各角色；报告 MATH/GSM8K/CSQA 相对提升 15.66%/7.42%/9.40%（[MALT](source:malt-2024)）。它是多 Agent 联合训练与信用分配的代表，但角色管线与任务特定。
- **MAGRPO（同行评议，AAAI 2026；arXiv 2025）。** 把 LLM 协作建模为合作 MARL，用多 Agent 多轮组相对策略优化与联合奖励训练写作/编码协作（[MAGRPO](source:marl-llm-collab-2025)）。它回应“LLM 未为协作优化、个体奖励难设计”，但作为 2025–2026 年新工作，独立复现仍待检验。
- **GiGPO（同行评议，NeurIPS 2025）。** 回合级 + 步骤级锚点分组的组相对优势，无 critic、低内存；在 ALFWorld/WebShop 相对 GRPO 提升超过 12%/9%，QA 3B/7B 为 42.1%/47.2%（[GiGPO](source:gigpo-2025)）。它代表步骤级信用分配，但依赖重复状态与状态匹配。
- **Agentic RL 综述（同行评议期刊综述，TMLR 2026；arXiv 2025）。** 对比单步 MDP 与多轮 POMDP，按规划、工具、记忆、推理、自我改进、感知组织 500+ 工作（[Agentic RL Survey](source:agentic-rl-survey-2025)）；适合定位开放问题，不替代原始实验。

开放问题：如何在不手写个体奖励的情况下把联合奖励可靠地分配到 Agent 与步骤？集中 critic 在异构角色、长程与 LLM 大动作空间下如何稳定训练？参数共享与角色专精的最佳折中是什么？多 Agent 训练的收益中有多少来自协作、多少来自更多采样/参数/算力？非平稳性、奖励黑客与通信成本如何在训练目标中显式约束？这些在 2026 年仍无统一答案，且 2025 年结果证据等级混合（同行评议与预印本并存），独立复现仍有限。

## 自测与面试追问

以下 3 题用于自测，不是企业真题。

**1. 概念：CTDE 是什么？集中 critic 与参数共享各解决什么问题，又不解决什么？**
要点：CTDE 训练时可用全局状态/联合动作，执行时每个 Agent 只用局部观测；集中 critic 用全局 $V(s)$ 降低优势方差，但不做个体信用分配；参数共享提高样本效率、允许同质 Agent 迁移，但异构角色会梯度冲突；执行时不能偷用全局信息。

**2. 计算：$P(G=1\mid s_1)=0.8$、$P(G=1\mid s_2)=0.2$，各占 50%，局部观测无法区分；集中基线把残差方差从 0.25 降到多少？两个 Agent 独立选 $C/W$，$p_A=0.9,p_B=0.5$，$R=1$ 当且仅当都选 $C$，用全局基线 0.45，A 与 B 在选 $C$ 时的优势各是多少？**
要点：残差方差 $0.5\times0.8\times0.2+0.5\times0.2\times0.8=0.16$，减少 36%；A 的优势 $0.5-0.45=0.05$，B 的优势 $0.9-0.45=0.45$；说明全局奖励的信用稀释，A 更可靠却信号更弱。

**3. 设计/诊断：多 Agent 训练后，某个总是做对的 Agent 不再改进，团队奖励上升但该 Agent 的行为退化；同时训练后期价值误差上升、奖励方差剧烈波动。你如何分析？**
要点：总是做对的 Agent 在全局奖励下条件优势接近 0（信用稀释），需要个体奖励/反事实/步骤级信号；价值误差上升与奖励方差波动提示非平稳性（队友策略更新、critic 目标漂移），应增加采样、检查集中 critic 学习率与 GAE、参数共享是否适合异构角色、是否需角色条件化；同时与单 Agent/更多 rollout 的等算力基线比较。

## 参考资料

- [MAPPO](source:mappo-paper)：同行评议（NeurIPS 2022 Datasets & Benchmarks；arXiv 2021）；CTDE、集中价值函数、参数共享与 PPO 超参数消融；本单元核心基线。
- [LLM-based Multi-Agent Survey](source:guo-survey)：综述/预印本（2024）；LLM 多 Agent 的 profile、通信、能力增长与挑战；本单元问题地图。
- [MALT](source:malt-2024)：同行评议（COLM 2025；arXiv 2024）；生成—验证—修正多 Agent 训练与价值迭代；本单元多 Agent 信用分配来源。
- [MAGRPO](source:marl-llm-collab-2025)：同行评议（AAAI 2026；arXiv 2025）；LLM 协作的合作 MARL 与多 Agent 多轮组相对策略优化；本单元 LLM 协作 MARL 来源。
- [GiGPO](source:gigpo-2025)：同行评议（NeurIPS 2025）；回合级 + 步骤级锚点分组优势；本单元步骤级信用分配来源。
- [Agentic RL Survey](source:agentic-rl-survey-2025)：同行评议期刊综述（TMLR 2026；arXiv 2025）；单步 MDP 到多轮 POMDP 的能力与任务地图；本单元综述边界。

## 覆盖检查与边界

本单元覆盖知识数据全部要点：① CTDE 训练用全局 critic、执行只用局部观测（Dec-POMDP 定义、CTDE 信息结构与伪代码）；② MAPPO 依赖参数共享、集中 critic 与 PPO 超参调整（MAPPO 证据、成立条件与误区）；③ 信用分配困难：全局奖励归因到 Agent 动作与通信（信用稀释手算、个体/反事实/分组/价值迭代对比）；④ 其他 Agent 同时更新造成非平稳，需要稳定化与足够采样（$J=pq$ 手算、价值偏移、缓解与误区）；⑤ LLM 协作的 MARL 训练与 agentic RL 综述（MAGRPO、MALT、GiGPO、Agentic RL Survey）。另含 CTDE 伪代码、对比表、两组手算示例、4 条误区与 3 道自测。

边界：多轮 LLM Agent 的轨迹级训练、Echo Trap/StarPO-S、ScalingInter-RL、Agent Lightning 与等算力评估见 [Agentic RL 与多 Agent 训练单元](unit:agt.multi.learning.agentic-rl)；轨迹筛选、蒸馏与回放归 [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)；共享记忆与技能迁移归 [共享记忆与知识沉淀](unit:agt.multi.learning.shared-memory) 与 [技能迁移、专精与持续学习](unit:agt.multi.learning.transfer)。算法基础（MDP、策略梯度、GAE、PPO、GRPO）归 [强化学习基础](topic:core.rl.foundations)、[策略梯度与 Actor-Critic](topic:core.rl.policy-gradient) 与 [策略优化算法家族](topic:core.rl.policy-opt)；运行时通信与错误传播见 [通信开销与上下文膨胀单元](unit:agt.multi.failure.token-cost) 及 [级联失败传播](unit:agt.multi.failure.error-propagation)；成本对齐评估归 [成本对齐、对照与统计显著性](unit:agt.multi.eval.cost-stat)。
