---
uid: agt.multi.learning.agentic-rl
kind: unit
title: Agentic RL 与多 Agent 训练
description: 从 2025 年 LLM Agent 多轮强化学习的训练稳定性、步骤级信用分配与多 Agent 联合训练出发，推导组相对优势、锚点状态分组与等算力基线，并梳理 RAGEN、AgentGym-RL、GiGPO、MALT、Agent Lightning 的证据与边界。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

2025 年起，多 Agent 学习的主线从经典 MARL 的 CTDE（Centralized Training with Decentralized Execution）/MAPPO 扩展到 LLM Agent 的多轮强化学习。与单轮 RLVR 不同，多轮 Agent 的交互是长程的：模型要观察环境、选择工具调用、读取工具返回、决定继续还是停止，奖励往往只在任务终态出现。把整条交互轨迹作为优化对象时，三个问题立刻出现。第一，**信用分配**：终态成功或失败，如何归因到中间的哪一步、哪个 Agent？第二，**训练稳定性**：多轮交互的奖励方差大、轨迹长、策略更新容易引起熵坍缩与梯度尖峰；RAGEN 把这种现象称为 Echo Trap，并报告奖励方差断崖与梯度尖峰（[RAGEN](source:ragen-2025)，预印本，2025）。第三，**多 Agent 联合训练**：LLM 通常独立预训练，未针对协调优化；如何用联合奖励训练多 Agent 协作，而不为每个 Agent 手写复杂奖励（[MAGRPO](source:marl-llm-collab-2025)，同行评议，AAAI 2026；arXiv 2025）？

2025 年的代表工作给出了不同答案。RAGEN 提出 StarPO 轨迹级多轮 RL 框架，并用 StarPO-S 的轨迹过滤、critic 与梯度稳定化处理 Echo Trap（[RAGEN](source:ragen-2025)，预印本，2025）；AgentGym-RL 用多轮 RL 训练长程决策，提出逐步拉长 horizon 的 ScalingInter-RL（[AgentGym-RL](source:agentgym-rl-2025)，同行评议，ICLR 2026 Oral；arXiv 2025）；GiGPO（Group-in-Group Policy Optimization）用“组中组”优势实现步骤级信用分配（[GiGPO](source:gigpo-2025)，同行评议，NeurIPS 2025）；MALT（Multi-Agent LLM Training）用生成—验证—修正管线与价值迭代做联合训练（[MALT](source:malt-2024)，同行评议，COLM 2025）；Agent Lightning 把 RL 训练与 Agent 框架执行解耦（[Agent Lightning](source:agent-lightning-2025)，预印本，2025）；Agentic RL 综述把单步 MDP 与多轮 POMDP 的差别系统化（[Agentic RL Survey](source:agentic-rl-survey-2025)，同行评议期刊综述，TMLR 2026；arXiv 2025）。

这些结果令人兴奋，但也带来一个必须回答的问题：**多 Agent 训练的收益，是否只是更多 rollout、更多参数或更多算力？** 如果不与单 Agent、更多采样/更多 rollout 的等算力基线比较，就无法区分“协作带来的增益”与“花了更多钱”。这与 [成本与显著性评估](unit:agt.multi.eval.cost-stat) 的要求一致。本单元回答：多轮 agentic RL 如何把轨迹作为优化对象？组相对优势与步骤级信用分配如何工作？RAGEN/AgentGym-RL 的稳定性技巧解决什么问题？MALT/MAGRPO 如何做多 Agent 联合训练？Agent Lightning 如何解耦训练与执行？如何设计与单 Agent、更多 rollout 对齐的等算力评估？

学完本单元，你应能：

1. 写出多轮 agentic RL 的轨迹目标与组相对优势，解释轨迹级与步骤级信用分配的差别；说明 GiGPO 锚点状态分组的适用条件与失效情形。
2. 解释 RAGEN 的 Echo Trap/StarPO-S 与 AgentGym-RL 的 ScalingInter-RL 分别解决什么稳定性问题。
3. 比较 MALT、MAGRPO、GiGPO 的多 Agent 信用分配方式，并说明 CTDE/参数共享在 LLM 多 Agent 中的延续与限制。
4. 说明 Agent Lightning 的解耦架构与 LightningRL 的 transition 分解，并手算等算力基线的样本量、置信区间与统计功效。

## 先修与直觉

先修是 [协作式多智能体强化学习](unit:agt.multi.learning.marl)、[轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)、[GRPO：组内相对优势与无 critic 目标](unit:core.rl.policy-opt.grpo)、[多轮对话与工具调用的信用分配](unit:core.rl.credit.multiturn) 与 [多轮轨迹采样与训练循环](unit:core.rl.agentic.rollout)。边界：运行时成本与错误传播归 [多 Agent token 成本](unit:agt.multi.failure.token-cost) 与 [级联失败传播](unit:agt.multi.failure.error-propagation)；评估统计归 [成本与显著性评估](unit:agt.multi.eval.cost-stat)；训练预算与终止控制归 [预算、步数与终止控制](unit:agt.harness.loop.budget-control)。

直觉上，多轮 agentic RL 像训练一个在迷宫里做一连串选择的玩家：只有走到终点才知道成功与否，中间每一步都可能是关键，也可能无关。轨迹级方法把整条轨迹的成功当作整体信号，给轨迹里所有 token 同一个优势；步骤级方法（GiGPO）在重复出现的“路口”（锚点状态）比较不同选择。多 Agent 训练像训练一支队伍：MALT 用搜索树把结果回传给每个角色，MAGRPO 用组相对优势训练多 Agent 多轮协作，Agent Lightning 把“比赛录像”拆成可训练片段。三条边界：轨迹级信号不等于步骤级信号；多 Agent 收益不等于协作收益（要对齐算力）；解耦不是免费（仍需统一 transition 接口与信用分配）。

## 定义、假设与符号

**定义（多轮 agentic RL）**：任务 $q$，策略 $\pi_\theta$，在 $t=0,\dots,T-1$ 轮中，模型基于历史 $h_t$ 生成动作/消息 $a_t$（可含工具调用），环境返回观测 $o_t$ 与奖励 $r_t$，终态任务验证给出 $R$。轨迹 $\tau=(q,a_0,o_0,\dots,a_{T-1},o_{T-1},R)$。目标为

$$
J(\theta)=\mathbb{E}_{\tau\sim\pi_\theta}\left[\sum_{t=0}^{T-1}\gamma^t r_t\right]\quad\text{或}\quad J(\theta)=\mathbb{E}_{\tau\sim\pi_\theta}[R].
$$

**定义（组相对优势）**：对同一任务采样 $M$ 条轨迹，奖励 $R_1,\dots,R_M$，组内相对优势

$$
A_m=\frac{R_m-\frac{1}{M}\sum_{j=1}^{M}R_j}{\sqrt{\frac{1}{M}\sum_{j=1}^{M}(R_j-\bar R)^2}+\epsilon}.
$$

它用组均值作基线、组标准差归一化，不需要 critic；当组内奖励无方差时（全部成功或全部失败），优势为 0，样本不提供梯度信号。

**定义（锚点状态分组）**：GiGPO 在回合级优势之外，识别跨轨迹重复出现的环境状态（锚点状态），把从同一状态出发的动作/后续回报分组，计算步骤级相对优势。设回合级优势 $A^{\text{ep}}_m$、步骤级优势 $A^{\text{step}}_{m,t}$，组合为 $A_{m,t}=A^{\text{ep}}_m+w A^{\text{step}}_{m,t}$（$w$ 为权重）。

**定义（等算力基线）**：在相同模型、相同任务集、相同总 token/调用预算（或相同训练 FLOPs）下，与单 Agent、更多采样、更多 rollout、更长推理等基线比较。若多 Agent 系统使用 $K$ 倍 token，则单 Agent 基线也应获得 $K$ 倍预算（例如更多 rollout 或 best-of-$N$）。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $M$ | 组大小（同一任务采样的轨迹数） | 条 |
| $R_m$ | 第 $m$ 条轨迹的回报/终态奖励 | 奖励单位 |
| $\bar R$ | 组内平均回报 | 奖励单位 |
| $\sigma_R$ | 组内回报标准差 | 奖励单位 |
| $A_m$ | 第 $m$ 条轨迹的组相对优势 | 无量纲 |
| $A^{\text{ep}}_m,A^{\text{step}}_{m,t}$ | 回合级与步骤级优势 | 无量纲 |
| $w$ | 步骤优势权重 | 无量纲 |
| $T$ | 轨迹最大步数 | 步 |
| $K$ | 多 Agent 相对单 Agent 的 token/rollout 倍数 | 倍 |
| $p_{\text{ma}},p_{\text{sa}}$ | 多 Agent 与等算力单 Agent 成功率 | 无量纲 |
| $n$ | 每组任务数 | 个 |
| $\Delta$ | 两组成功率差 | 无量纲 |

**假设与口径**：任务有可验证终态或环境奖励；轨迹可被切分为 transition；组内样本来自同一策略、同一任务；锚点状态可被可靠匹配（观测/状态哈希）；多 Agent 训练使用共享奖励或角色特定奖励；等算力比较使用同一模型与任务集。RAGEN 与 Agent Lightning 为 2025 年预印本；AgentGym-RL 为 ICLR 2026 Oral、GiGPO 为 NeurIPS 2025、MALT 为 COLM 2025、MAGRPO 为 AAAI 2026（均为同行评议）；各自环境、模型、超参数与评测口径不同，不能直接横向比较。

## 推导、原理与机制

### 多轮 agentic RL：从 MDP 到 POMDP

单轮 RLVR 可看作单步 bandit；多轮 Agent 是时序扩展的 POMDP：动作是 token/工具调用，观测是工具返回与环境状态，奖励稀疏且延迟，策略要决定“查什么、何时停、如何修复”。Agentic RL 综述把这一转变概括为从单步 MDP 到多轮 POMDP，并按规划、工具、记忆、推理、自我改进、感知等能力组织文献（[Agentic RL Survey](source:agentic-rl-survey-2025)）。轨迹级方法把整条轨迹视为一个样本，用终态奖励/回报计算优势；步骤级方法把回报分配到每个动作。两者是**信号粒度与可得性的权衡**：轨迹级便宜稳定但混淆错误与正确步骤；步骤级更细但需要重复状态、过程奖励或额外 critic。

### 组相对优势与步骤级信用分配

对同一任务采样 $M$ 条轨迹，组相对优势为

$$
A_m=\frac{R_m-\bar R}{\sigma_R+\epsilon},\qquad \bar R=\frac{1}{M}\sum_{j=1}^{M}R_j,\quad \sigma_R=\sqrt{\frac{1}{M}\sum_{j=1}^{M}(R_j-\bar R)^2}.
$$

当 $R_m\in\{0,1\}$ 时，若组内有 $k$ 条成功，成功轨迹优势为 $(1-k/M)/\sigma_R$，失败为 $-(k/M)/\sigma_R$。例如 $M=4$、奖励 $[1,0,0,1]$：$\bar R=0.5$，$\sigma_R=0.5$，优势 $[+1,-1,-1,+1]$。组均值方差随 $M$ 增大而减小（标准误约 $\sigma/\sqrt{M}$），但采样成本上升；若组内奖励全部相同，$\sigma_R=0$、优势为 0，不提供学习信号。

**GiGPO 的步骤级分组**：回合级优势给整条轨迹同一个标量，无法区分哪一步好。锚点状态分组把“从同一环境状态出发的不同动作”放在一组比较：若在状态 $s$ 下动作 $a$ 的后续回报高于 $b$，则 $a$ 得正步骤优势、$b$ 得负。它不需要额外 rollout 或 critic，因为锚点状态是从已有轨迹中事后匹配的。**成立条件**：同一状态在多个轨迹重复出现且匹配可靠；LLM 环境中状态是上下文、工具输出与页面状态的组合，完全重复可能很少，状态哈希/相似度误差会直接影响信用分配。若同一状态都采取同一动作，步骤优势为 0；若回报差异来自随机性，步骤分组会把随机性误归因给动作。

### 轨迹级训练与稳定性：RAGEN 与 AgentGym-RL

RAGEN 提出 StarPO（State-Thinking-Actions-Reward Policy Optimization）作为轨迹级多轮 RL 框架，并在四个风格化环境上研究自我演化。论文报告：训练中出现 Echo Trap——奖励方差断崖与梯度尖峰，StarPO-S 用轨迹过滤、critic 与梯度稳定化处理；rollout 塑形受益于多样化初始状态、中等交互粒度与更频繁采样；没有细粒度、推理感知的奖励信号时，推理很难涌现，可能表现为浅层策略或幻觉式思考（[RAGEN](source:ragen-2025)）。多轮 RL 的难点不只是算法，而是**轨迹质量、奖励信号与训练动力学**。

AgentGym-RL 从环境与训练流程入手，提供模块化、解耦的框架；提出 ScalingInter-RL：早期限制交互次数、强调利用，逐步增加 horizon、鼓励探索，以平衡探索—利用并稳定长程训练；报告其 Agent 在 27 个任务上匹配或超过商业模型，且从零开始、不依赖 SFT（[AgentGym-RL](source:agentgym-rl-2025)）。长程训练需要课程（horizon 逐步拉长）与稳定化（过滤、critic、梯度处理）；RAGEN 为 2025 年预印本，AgentGym-RL 为 ICLR 2026 Oral 同行评议（arXiv 2025）；两者结果依赖环境、模型与超参数。

### 多 Agent 联合训练：MALT、MAGRPO 与 CTDE

**MALT（同行评议，COLM 2025；arXiv 2024）** 是“搜索树 + 价值迭代”路线的代表：多角色管线（生成、验证、修正）在训练时重复采样成搜索树，终态真值评分经价值迭代回传给各角色模型，产出离策略后训练数据；论文报告 MATH/GSM8K/CSQA 相对提升 15.66%/7.42%/9.40%（[MALT](source:malt-2024)）。其搜索树与价值迭代机制见 [协作式多智能体强化学习](unit:agt.multi.learning.marl)，本单元关注它作为多 Agent 联合训练基线在 2025 年方法谱系中的位置。

**MAGRPO（同行评议，AAAI 2026；arXiv 2025）** 代表“联合奖励 + 多轮组相对优势”的多 Agent 联合训练路线：它把多 Agent 写作/编码协作视为合作 MARL 问题，不依赖为每个角色手写个体奖励，而是用联合奖励与多轮组相对优势优化协作策略（[MAGRPO](source:marl-llm-collab-2025)）。它把“组”从单 Agent 多轮扩展到多 Agent 多轮；与 MAPPO 的 CTDE/参数共享对照及算法细节见 [协作式多智能体强化学习](unit:agt.multi.learning.marl)，本单元只把它作为多 Agent 联合训练谱系的一支。

**CTDE 与参数共享仍适用**：训练时可用全局状态/联合轨迹，执行时每个 Agent 只用局部观测/上下文；参数共享提高样本效率，但异构角色需角色编码或分开参数。LLM 预训练未针对协调优化，联合奖励、组相对优势与足够采样仍重要；与 [协作式多智能体强化学习](unit:agt.multi.learning.marl) 的 MAPPO（[MAPPO](source:mappo-paper)，同行评议，NeurIPS 2022 Datasets & Benchmarks；arXiv 2021）相比，LLM 多 Agent 动作空间更大、horizon 更长、上下文更复杂，不能直接照搬“少量调参即强基线”。

### 训练与框架解耦：Agent Lightning

Agent Lightning 让 RL 训练与 Agent 框架执行解耦：Agent 可用 LangChain、OpenAI Agents SDK、AutoGen 或从零实现，几乎零代码修改即可接入训练。它把 Agent 执行建模为 MDP，定义统一数据接口，提出分层 RL 算法 LightningRL，其中信用分配模块可把任意 Agent 轨迹分解为训练 transition；系统上采用 Training-Agent Disaggregation 架构，并把可观测性框架带入运行时。论文在 text-to-SQL、检索增强生成与数学工具使用上报告持续改进（[Agent Lightning](source:agent-lightning-2025)）。价值是工程复用；代价是统一 transition 抽象、观测与信用分配，“几乎零代码修改”不等于零集成成本。

### 等算力基线

设多 Agent 系统每条任务使用 $K$ 倍 token（或 rollout 数），成功率为 $p_{\text{ma}}$；单 Agent 在相同预算下的成功率为 $p_{\text{sa}}$。多 Agent 的净增益应定义为

$$
\Delta_{\text{net}}=p_{\text{ma}}-p_{\text{sa}},
$$

其中 $p_{\text{sa}}$ 必须来自**同等算力**的单 Agent 基线（例如更多 rollout、best-of-$N$、更长推理或更大模型），而不是默认的单次调用。若多 Agent 用 4 个 Agent × 8 条 rollout × 2,000 token $=64{,}000$ token，单 Agent 8 条 rollout 只用 16,000 token；等算力单 Agent 应给 32 条 rollout（$32\times2{,}000=64{,}000$）。只有超过等算力基线，才能说增益来自协作而不是算力。统计上，成功率差的置信区间与样本量也需要计算：两组独立比例 $p_1,p_2$，标准误约为 $\sqrt{p_1(1-p_1)/n_1+p_2(1-p_2)/n_2}$；要检测差 $\Delta$，所需样本量约为 $n\approx 2(z_{1-\alpha/2}+z_{1-\beta})^2 p(1-p)/\Delta^2$（双侧、两组等样本）。这部分与 [成本与显著性评估](unit:agt.multi.eval.cost-stat) 对齐。

### 伪代码：多轮/多 Agent RL 训练循环

```text
输入: 初始策略 π_θ, 环境/工具, 多 Agent 编排 E, 组大小 M, 步数上限 T,
      预算 B, 验证器 V, 稳定性选项 (filter/critic/clip)
输出: 更新后的 θ 与等算力评估报告
1  for iteration:
2      for task q in batch:
3          for m in 1..M:
4              τ_m ← rollout(E, π_θ, q, T, B)       # 多轮/多 Agent 轨迹
5              R_m ← V(τ_m)                        # 终态/过程奖励
6          # 回合级组相对优势
7          A_ep,m ← (R_m - mean(R)) / (std(R) + ε)
8          # 步级锚点分组（GiGPO 式）
9          for step t in τ_m:
10             s ← anchor_state(τ_m, t)
11             if s seen before: group returns from s; A_step,t ← (G_t - mean)/std
12             else: A_step,t ← 0
13         A_m,t ← A_ep,m + w · A_step,t
14     update θ by PPO/GRPO objective with KL and clipping
15     if reward variance cliff or gradient spike: apply filter/critic/clip
16  evaluate on held-out tasks vs single-agent equal-compute baseline
复杂度: 采样 O(|Q|·M·T·C_rollout)；优势 O(|Q|·M·T)；训练 O(transitions·C_train)
```

伪代码的要点：第 7 行回合级优势、第 9-12 行步骤级锚点分组、第 13 行组合；第 15 行稳定性处理；第 16 行等算力评估。复杂度上，采样成本随 $M\cdot T$ 增长；若每个 Agent/每轮都调用 LLM，成本还要乘 Agent 数与工具调用成本。

## 手算示例：组优势、步骤优势与等算力

以下数字为说明性假设；单位与口径在每步标出。

### 例一：组相对优势与组大小

$M=4$，奖励 $[1,0,0,1]$：$\bar R=0.5$，$\sigma_R=\sqrt{(0.25+0.25+0.25+0.25)/4}=0.5$，优势 $[+1,-1,-1,+1]$。若 $M=16$，组均值标准误约为 $\sigma/\sqrt{M}$，是 $M=4$ 时的一半；但采样成本变为 4 倍。若组内全成功（$[1,1,1,1]$）或全失败（$[0,0,0,0]$），$\sigma_R=0$，优势为 0，该组不提供梯度信号。

### 例二：GiGPO 的回合级与步骤级组合

两条 rollout 从同一初始状态出发，在第 1 步到达同一锚点状态 $s$；rollout 1 在 $s$ 选动作 $a$ 后成功（回报 1），rollout 2 选动作 $b$ 后失败（回报 0）。回合级：$\bar R=0.5$，$\sigma_R=0.5$，$A^{\text{ep}}=[+1,-1]$。锚点状态 $s$ 的步骤组：动作 $a$ 的回报 1、动作 $b$ 的回报 0，均值 0.5、标准差 0.5，$A^{\text{step}}=[+1,-1]$。取 $w=0.5$，组合优势为 $[+1+0.5,\ -1-0.5]=[+1.5,-1.5]$。**含义**：步骤级分组放大了同一状态下动作好坏的对比；若两条 rollout 在 $s$ 选同一动作但结果不同（随机性），步骤组仍会给一正一负，把随机性误归因给动作；若所有动作相同且回报相同，步骤优势为 0。

### 例三：等算力基线、置信区间与样本量

多 Agent：4 个 Agent × 8 条 rollout × 2,000 token $=64{,}000$ token/任务，成功率 $p_{\text{ma}}=0.62$。单 Agent 8 条 rollout：$8\times2{,}000=16{,}000$ token，成功率 $p_8=0.50$；等算力单 Agent 32 条 rollout：$32\times2{,}000=64{,}000$ token，成功率 $p_{32}=0.57$。相对默认单 Agent 的增益为 $0.62-0.50=0.12$，相对等算力单 Agent 的增益为 $0.62-0.57=0.05$。取 $N=200$ 任务/组，二项标准误：$p=0.62$ 时 $\sqrt{0.62\times0.38/200}\approx0.0343$；$p=0.57$ 时 $\sqrt{0.57\times0.43/200}\approx0.0350$；差值标准误 $\sqrt{0.0343^2+0.0350^2}\approx0.0490$，95% 置信区间约 $0.05\pm1.96\times0.0490=0.05\pm0.096$，区间 $[-0.046,0.146]$ 包含 0，**在 200 个任务上不显著**。若要在 80% 功效、双侧 $\alpha=0.05$ 下检测 5 个百分点的差异，取 $p\approx0.6$，所需每组样本量约

$$
n\approx\frac{2(1.96+0.84)^2\times0.6\times0.4}{0.05^2}
=\frac{2\times7.84\times0.24}{0.0025}\approx1{,}505\ \text{个任务}.
$$

也就是说，要声称“多 Agent 比等算力单 Agent 高 5 个点”，每组约需 1,500 个任务；200 个任务不够。**含义**：等算力基线 + 样本量/置信区间是报告多 Agent 收益的最低要求；否则很容易把“更多算力”或“随机波动”当成协作增益。

## 对比、变体与权衡

表 1 比较 2025 年代表方法的优化对象、信用信号、额外模型与证据类型。它们不是互相替代：可以先用轨迹级 RL，再用步骤级信号或课程稳定化。

| 方法 | 优化对象 | 信用信号 | 额外模型/机制 | 证据类型 |
| --- | --- | --- | --- | --- |
| RAGEN/StarPO(-S) | 多轮轨迹 | 轨迹级优势；过滤/critic/梯度稳定化 | critic、过滤 | 预印本（2025） |
| AgentGym-RL/ScalingInter-RL | 多轮长程 | 环境奖励 + 逐步拉长 horizon | 课程 | 同行评议（ICLR 2026 Oral；arXiv 2025） |
| GiGPO | 多轮轨迹 | 回合级 + 锚点步骤级相对优势 | 无 critic、无额外 rollout | 同行评议（NeurIPS 2025） |
| MALT | 多 Agent 搜索树 | 价值迭代回传到角色模型 | 搜索树/离策略 | 同行评议（COLM 2025） |
| MAGRPO | 多 Agent 多轮 | 联合奖励 + 组相对优势 | 多 Agent 编排 | 同行评议（AAAI 2026；arXiv 2025） |
| Agent Lightning | 任意 Agent 轨迹 | LightningRL 信用分配 + transition 分解 | 统一数据接口/可观测 | 预印本（2025） |

表 2 比较等算力基线的几种形式。报告多 Agent 结果时至少应给出其中一种等算力单 Agent 基线，并说明 token/调用/训练预算口径。

| 基线 | 预算对齐方式 | 回答的问题 | 常见误用 |
| --- | --- | --- | --- |
| 单 Agent 单次 | 默认预算 | 多 Agent 相对普通单 Agent 的增益 | 把“更多算力”误当协作 |
| 单 Agent 多 rollout / best-of-N | 相同总 token/调用 | 多 Agent 相对更多采样的增益 | 未报告 N 与选择规则 |
| 单 Agent 更长推理/更大模型 | 相同 token/FLOPs | 多 Agent 相对更强单体的增益 | 换模型未换任务/预算 |
| 多 Agent 但无通信/无协作 | 相同 Agent 数与 token | 协作本身（而非并行）的增益 | 忽略通信成本 |

选择建议：若多 Agent 的 token 是单 Agent 的 $K$ 倍，先用 $K$ 倍 rollout 的单 Agent 基线；若还换了更大模型或更长推理，再对齐 FLOPs；报告成功率差、置信区间、样本量与成本。只有超过等算力基线且统计显著，才能把增益归因于协作或训练方法。

## 误区、反例与失效条件

1. **误区：多 Agent RL 的增益就是协作的增益。** 多 Agent 往往消耗 $K$ 倍 token/rollout；如果不与等算力单 Agent 比较，增益可能只是更多采样或更多算力。例三中相对默认单 Agent 高 12 个点，但相对等算力单 Agent 只有 5 个点，且在 200 任务上不显著。破坏条件是没有等算力基线、没有置信区间或没有报告 $N$。

2. **误区：组相对优势需要 critic，或者组内样本越多越好。** GRPO 式组相对优势用组均值作基线，不需要 critic；但组内奖励无方差时优势为 0，组大小 $M$ 增大降低基线方差却提高采样成本。破坏条件是全对/全错任务、$M$ 太小或太大、奖励噪声大；应按难度分层、控制 $M$ 与成本，必要时引入过程奖励。

3. **误区：GiGPO 的步骤级分组总是能给出更细的信用信号。** 锚点状态分组依赖同一状态在多个轨迹中重复出现且状态匹配可靠；LLM 环境的上下文/工具输出很少完全重复，状态哈希误差、随机性都会让步骤分组把噪声当信号。若所有轨迹在同一状态采取同一动作，步骤优势为 0。破坏条件是状态重复少、匹配不可靠、随机性大；应结合轨迹级信号、过程奖励或人工审计。

4. **误区：训练稳定性只是超参问题，调学习率就行。** RAGEN 的 Echo Trap 表现为奖励方差断崖与梯度尖峰，需要轨迹过滤、critic、梯度稳定化；AgentGym-RL 需要逐步拉长 horizon 的课程。破坏条件是长程、稀疏奖励、策略快速变化；仅调学习率可能不够，应监控奖励方差、梯度范数、熵与长度，并设置稳定化与回滚。

5. **误区：Agent Lightning 的“几乎零代码修改”意味着零集成成本。** 解耦训练与执行需要统一 transition 接口、观测、信用分配与可观测性；任意 Agent 框架的复杂交互（多 Agent、动态 workflow）要正确拆成 transition 仍需适配。破坏条件是框架状态不透明、工具副作用、异步/多 Agent 交互；应做接口审计、transition 校验与端到端评估。

6. **误区：2025 年的多 Agent RL 结果已经可以当作稳定结论。** RAGEN 与 Agent Lightning 为预印本；AgentGym-RL、GiGPO、MALT、MAGRPO 虽为会议论文（ICLR 2026 Oral、NeurIPS 2025、COLM 2025、AAAI 2026），但环境、模型与配置特定，独立复现仍有限。破坏条件是把单一会议论文/预印本的最佳结果写成普适规律；应报告任务、模型、超参、预算与复现条件。

## 前沿与开放问题

- **RAGEN（预印本，2025）。** StarPO 轨迹级多轮 RL，报告 Echo Trap（奖励方差断崖与梯度尖峰）与 StarPO-S（轨迹过滤、critic、梯度稳定化），并发现 rollout 初始状态多样性、交互粒度、采样频率与推理感知奖励的重要性（[RAGEN](source:ragen-2025)）。
- **AgentGym-RL（同行评议，ICLR 2026 Oral；arXiv 2025）。** 模块化多轮 RL 框架与 ScalingInter-RL（逐步拉长 horizon），报告 27 个任务匹配或超过商业模型（[AgentGym-RL](source:agentgym-rl-2025)）；结果依赖环境/模型/超参数。
- **GiGPO（同行评议，NeurIPS 2025）。** 回合级 + 步骤级锚点分组的组相对优势，无 critic、低内存、无需额外 rollout；ALFWorld/WebShop 相对 GRPO 提升超过 12%/9%，QA 3B/7B 为 42.1%/47.2%（[GiGPO](source:gigpo-2025)）。
- **MALT（同行评议，COLM 2025；arXiv 2024）。** 生成—验证—修正多 Agent 管线、搜索树与价值迭代；MATH/GSM8K/CSQA 相对提升 15.66%/7.42%/9.40%（[MALT](source:malt-2024)）。
- **MAGRPO（同行评议，AAAI 2026；arXiv 2025）。** 把多 Agent 协作视为合作 MARL，用联合奖励与多轮组相对优势训练写作/编码协作（[MAGRPO](source:marl-llm-collab-2025)）。
- **Agent Lightning（预印本，2025）。** 解耦 Agent 执行与 RL 训练，统一数据接口、LightningRL 与 transition 分解，支持 LangChain/OpenAI Agents SDK/AutoGen（[Agent Lightning](source:agent-lightning-2025)）。
- **Agentic RL 综述（同行评议期刊综述，TMLR 2026；arXiv 2025）。** 从单步 MDP 到多轮 POMDP，按能力与任务组织 500+ 工作（[Agentic RL Survey](source:agentic-rl-survey-2025)）。

开放问题：如何在不手写个体奖励的情况下把联合奖励可靠分配到 Agent 与步骤？如何让步骤级锚点分组在 LLM 上下文/工具状态中可靠匹配？如何把 Echo Trap 类稳定性问题纳入训练目标？如何统一报告等算力基线？如何避免奖励黑客、自生成数据污染与评估过拟合？这些在 2026 年仍无统一答案。

## 自测与面试追问

以下 3 题用于自测，不是企业真题。

**1. 概念：组相对优势为什么不需要 critic？它在什么情况下失效？GiGPO 的锚点状态分组如何做步骤级信用分配？**
要点：组均值作基线、组标准差归一化，无需学习价值函数；组内奖励无方差（全对/全错）时优势为 0；组大小 $M$ 影响方差与成本。GiGPO 识别跨轨迹重复状态，把同一状态出发的动作/回报分组计算步骤级相对优势，再与回合级优势组合；依赖状态重复与可靠匹配，随机性可能被误归因。

**2. 计算：$M=4$，奖励 $[1,0,0,1]$，求组相对优势；两条 rollout 在锚点状态 $s$ 的回报为 $[1,0]$，$w=0.5$，求组合优势。多 Agent 4×8×2,000 token、成功率 0.62；单 Agent 8 rollout 0.50、32 rollout 0.57；$N=200$ 时差 0.05 的 95% 置信区间是多少？**
要点：均值 0.5、标准差 0.5，优势 $[+1,-1,-1,+1]$；步骤组 $[+1,-1]$，组合 $[+1.5,-1.5]$。标准误约 0.0343 与 0.0350，差值标准误约 0.0490，95% 区间 $0.05\pm0.096$ 包含 0；每组约需 1,505 个任务才能在 80% 功效下检测 5 个点。

**3. 设计/诊断：你提出一个多 Agent RL 方法，报告相对单 Agent 提升 12 个点；审稿人问“是不是只是更多 rollout”。你如何回应与设计实验？**
要点：报告多 Agent 的 token/调用/rollout 预算；给出等算力单 Agent 基线（更多 rollout/best-of-N、更长推理或更大模型）；报告成功率差、置信区间、样本量与统计功效；报告通信/协调成本；若可能，做“多 Agent 无通信/无协作”消融；检查任务分布、基准污染与独立复现。

## 参考资料

- [RAGEN](source:ragen-2025)：预印本（2025）；StarPO 多轮轨迹级 RL、Echo Trap 与 StarPO-S。
- [AgentGym-RL](source:agentgym-rl-2025)：同行评议（ICLR 2026 Oral；arXiv 2025）；多轮 RL 长程决策与 ScalingInter-RL。
- [GiGPO](source:gigpo-2025)：同行评议（NeurIPS 2025）；回合级 + 步骤级锚点分组优势。
- [MALT](source:malt-2024)：同行评议（COLM 2025；arXiv 2024）；多 Agent 搜索树与价值迭代。
- [MAGRPO](source:marl-llm-collab-2025)：同行评议（AAAI 2026；arXiv 2025）；LLM 协作的合作 MARL 与多 Agent 多轮组相对策略优化。
- [Agent Lightning](source:agent-lightning-2025)：预印本（2025）；训练与 Agent 框架解耦、LightningRL 与 transition 分解。
- [Agentic RL Survey](source:agentic-rl-survey-2025)：同行评议期刊综述（TMLR 2026；arXiv 2025）；单步 MDP 到多轮 POMDP 的能力与任务地图。

## 覆盖检查与边界

本单元覆盖知识数据全部要点：① 多轮 agentic RL 把完整轨迹作为优化对象，需要轨迹级/步骤级优势与稳定化（轨迹目标、组相对优势、RAGEN Echo Trap/StarPO-S、AgentGym-RL ScalingInter-RL）；② 多 Agent 信用分配从全局奖励、分组相对优势或步级切分入手，避免手写个体奖励（GiGPO、MALT、MAGRPO）；③ CTDE 与参数共享仍适用，但 LLM 预训练未针对协调优化，需要联合奖励与足够采样（MAGRPO 与 MAPPO 对照）；④ Agent Lightning 等基础设施解耦训练与框架执行（LightningRL、transition 分解、Training-Agent Disaggregation）；⑤ 训练收益与单 Agent、更多采样/rollout 的等算力基线比较（等算力公式、置信区间、样本量与 95% 区间手算）。另含训练循环伪代码、两张对比表、三组手算示例、6 条误区与 3 道自测。

边界：经典 CTDE/MAPPO、信用分配与非平稳性基础归 [协作式多智能体强化学习](unit:agt.multi.learning.marl)；离线轨迹筛选、蒸馏与回放归 [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)；技能迁移与版本化归 [技能迁移、专精与持续学习](unit:agt.multi.learning.transfer)；共享记忆与污染治理归 [共享记忆与知识沉淀](unit:agt.multi.learning.shared-memory)。GRPO/PPO 的完整推导归 [策略优化算法家族](topic:core.rl.policy-opt) 与 [PPO：裁剪目标与实现细节](unit:core.rl.algorithms.ppo)；多轮信用分配基础归 [多轮对话与工具调用的信用分配](unit:core.rl.credit.multiturn)；轨迹评估与成本统计归 [成本与显著性评估](unit:agt.multi.eval.cost-stat) 与 [轨迹评估与错误定位](unit:agt.harness.eval.trajectory)。
