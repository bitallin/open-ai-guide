---
uid: core.rl.foundations
kind: topic
title: 强化学习基础
description: 从 MDP、回报与马尔可夫性，到 Bellman 方程、值/策略迭代与蒙特卡洛/TD/探索，建立后续策略梯度、离线 RL 与大模型 RLHF/RLVR 共享的数学语言、假设与偏差—方差直觉。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

强化学习研究智能体如何在与环境交互中，根据延迟奖励学习序列决策。监督学习假设样本独立同分布、目标可微且即时有标签；序列决策则面对延迟/稀疏奖励、探索、长期后果与分布偏移。马尔可夫决策过程（MDP）把这些形式化为状态、动作、转移、奖励与折扣；值函数把“从现在起预期能得多少”递归化，Bellman 方程给出最优性条件与压缩映射，值迭代/策略迭代在已知模型下求解，蒙特卡洛与时序差分（TD）在无模型时从样本估计，探索机制保证不会因局部贪心错过更好策略。大模型中的 RLHF/RLVR 把 token 生成、多轮对话与工具调用视为决策过程，同样使用 MDP、值/优势函数、Bellman/自举、探索与偏差—方差这些概念。

学完本模块，你应能：写出 MDP 五元组、策略、回报与折扣，解释 Markov 性/部分可观测的边界；推导 Bellman 期望/最优方程、压缩映射与贪心最优性；比较值迭代/策略迭代的复杂度与收敛速度；推导 MC/TD(0)/n-step/TD(λ) 的偏差—方差与更新，解释 ε-greedy/UCB/Thompson 探索及 on/off-policy 差异。本模块只讲**RL 基础数学与算法**；策略梯度与 Actor-Critic 在 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient)，DQN/PPO/TRPO 等在 [经典深度 RL 算法](topic:core.rl.algorithms)，离线 RL 在 [离线 RL 与模仿学习](topic:core.rl.offline)，LLM 中的 MDP/KL 目标在 [RLHF 的强化学习视角](topic:core.rl.llm-rl)；大模型对齐应用在 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp) | 如何形式化序列决策？回报与折扣是什么？ | 五元组、策略、折扣回报、Markov 性/信念状态、episodic/continuing、奖励设计与塑形 |
| 2 | [Bellman 方程与最优性](unit:core.rl.foundations.bellman) | 值函数如何递归？最优策略为何贪心？ | 期望/最优 Bellman 方程、γ-压缩与 Banach 不动点、$v^*=\max_a q^*$、优势函数 |
| 3 | [值迭代与策略迭代](unit:core.rl.foundations.dp) | 已知模型下如何求最优策略？ | 策略评估线性方程、策略改进定理、值迭代 $O(\lvert S\rvert\lvert A\rvert\lvert S'\rvert)$、广义策略迭代、维数灾难 |
| 4 | [蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td) | 无模型时如何估计？如何探索？ | MC 无偏高方差、TD 自举低方差有偏、n-step/TD(λ)、$\epsilon$-greedy/UCB/Thompson、on/off-policy |

四单元按“问题定义 → 值/最优性理论 → 有模型求解 → 无模型估计与探索”展开。单元 1 给出 MDP/回报/假设，单元 2 建立 Bellman 递归与优势函数（后续策略梯度的核心），单元 3 提供精确动态规划基准与收敛直觉，单元 4 引入采样、自举与探索，并建立偏差—方差与 on/off-policy 语言。阅读时要反复追踪：状态是否 Markov？值估计是有偏还是高方差？策略是 on-policy 还是 off-policy？探索是否足够？

## 在技术演进主线中的位置

1950–1980 年代的动态规划与最优控制、Bellman 方程奠定理论基础；1989 年 Q-learning、1980s–1990s TD(λ) 把自举与资格迹结合；1998 年 Sutton/Barto 教材系统化 MDP、MC/TD、策略梯度与函数逼近。深度 RL 时代，DQN 用神经网络近似 Q 与经验回放解决 Atari；TRPO/PPO 用策略梯度/信赖域/裁剪处理连续控制；AlphaGo/AlphaZero 把搜索与学习结合。大模型时代，RLHF 将自回归生成写成 token 级 MDP（状态=前缀，动作=下一 token，奖励模型给终止奖励 + KL 逐 token 惩罚），PPO/GRPO 等策略优化与 RLVR（可验证奖励）把 RL 基础重新带到语言模型；离线 RL/偏好优化（DPO）则与监督学习/离线数据分布问题相连。

大模型 RL 也暴露基础假设的张力：状态是 token 前缀且极高维，环境是语言/工具/人类反馈，奖励延迟/稀疏或由模型代理，探索是采样温度/多回答，on-policy 数据昂贵而离线数据分布失配；因此方差控制、KL 约束、优势估计、自举偏差与奖励设计成为核心工程与理论问题。完整脉络见 [强化学习与大模型强化学习演进主线](story:core.rl) 与 [预训练/后训练主线](story:core.posttrain)。

## 先修、关联与岗位路线

先修是 [概率论](topic:fnd.math.probability)（条件期望、随机变量、无偏/方差）与微积分/线性代数基础；动态规划思想（最优子结构/记忆化）有帮助。若对神经网络/优化不熟，可并行阅读 [神经网络与反向传播](topic:fnd.dl.neural)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient) | 直接下游 | 策略梯度定理、REINFORCE、Actor-Critic、GAE 与方差；本模块提供 Bellman/优势语言 |
| [经典深度 RL 算法](topic:core.rl.algorithms) | 下游 | DQN/TRPO/PPO/off-policy 连续控制；本模块只讲表格 DP/TD 基础 |
| [离线 RL 与模仿学习](topic:core.rl.offline) | 下游 | 固定数据集、分布偏移、保守更新与序列建模 |
| [RLHF 的强化学习视角](topic:core.rl.llm-rl) | 跨领域 | token MDP、KL 正则、奖励模型与偏好目标 |
| [RL 理论、方差与稳定性](topic:core.rl.theory) | 理论 | 估计器、方差、函数逼近/失配与开放问题 |
| [RLHF 与 RLAIF](topic:core.posttrain.rlhf) | 应用 | PPO、KL 调度、多奖励与工程稳定；本模块只提供基础语言 |

岗位路径上，本主题是强化学习工程师、大模型后训练工程师、RL 研究员与对齐研究员的必备基础，也是推理/Agent 工程师理解采样、探索与多轮决策的先修；具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。对一个 2 状态 2 动作 MDP 手算策略值、Bellman 备份、值迭代与策略迭代；推导压缩映射误差界并手算两步；用轨迹手算 MC 回报、TD(0) 更新与 n-step；画出 ε-greedy/UCB 的探索决策并比较 on/off-policy。每个公式都写出假设（Markov、折扣、已知模型等）。

**路线 B（已有监督学习/工程经验）。** 从 LLM 的 RL/对齐问题切入回看基础：为什么需要优势函数？为什么 PPO 用 GAE？KL 惩罚是奖励还是约束？MC 高方差与 TD 偏差在大模型哪里出现？需要策略梯度推导转 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient)，需要 KL/PPO 实现转 [RLHF](topic:core.posttrain.rlhf)。

**路线 C（研究入门）。** 精读 Sutton/Barto 的 MDP、DP、MC/TD、探索章节与 CS234/Spinning Up 讲义，复现小网格 MDP 的值迭代/策略迭代/TD；再比较函数逼近、off-policy、POMDP 与非平稳环境下的假设破坏，为后续 RL 理论/大模型 RL 研究打基础。

可观察学习成果：① 写出 MDP/策略/折扣回报，解释 Markov 性与部分可观测的处理；② 推导 Bellman 期望/最优方程、压缩映射与贪心最优策略，定义优势函数；③ 比较值迭代/策略迭代的计算量、收敛与已知模型依赖；④ 推导 MC/TD(0)/n-step/TD(λ) 更新，解释偏差—方差、自举与 on/off-policy；⑤ 能选择/分析探索机制（$\epsilon$-greedy/UCB/Thompson）并反驳“奖励就是目标”“Bellman 最优在无模型/函数逼近下同样收敛”“on/off-policy 无差别”“探索只需要随机噪声”等绝对化说法。

## 研究前沿与开放问题

- **函数逼近、自举与收敛。** 表格 DP/TD 的压缩映射/无偏性在函数逼近、异策略与非线性网络中不再成立（deadly triad：自举+off-policy+函数逼近可能发散）；大模型 RL 依赖价值网络/优势估计与有限样本，偏差/方差与稳定条件仍是核心问题。
- **探索与语言动作空间。** 经典 bandit/MDP 探索（UCB/Thompson/乐观初始化）假设动作空间小/结构已知；语言动作空间巨大且语义/组合性强，温度采样、多回答、内在奖励/熵正则只是启发式，如何有原则探索并避免模式坍缩/多样性丧失仍开放。
- **POMDP 与长程信用分配。** 大模型对话/Agent 的状态是可见前缀但真实世界状态部分可观测，奖励延迟到多轮/工具结果之后；如何建模信念/记忆、分配信用、处理长时程与稀疏奖励，是 RL 基础与 LLM Agent 的共同难题，详见 [信用分配与多轮 RL](topic:core.rl.credit)。
- **离线/偏好数据与分布偏移。** 离线 RL 的分布外动作外推、重要性采样方差与保守更新，与大模型 DPO/离线偏好训练直接对应；如何在固定数据下稳定改进策略、避免奖励黑客与似然位移，仍需理论/经验结合。
- **奖励设计、代理与实际目标。** 奖励是代理而非终极目标；奖励塑形可能改变最优策略（policy invariance 条件），大模型 RLHF/RLVR 中的奖励模型偏差/可验证奖励覆盖/奖励黑客是同一问题的现代形式，详见 [奖励建模](topic:core.posttrain.reward) 与 [RLVR](topic:core.rl.rlvr)。

开放问题：① 在函数逼近/异策略/自举下，哪些收敛与误差界可指导大模型 RL？② 巨大语言动作空间的探索与多样性如何兼顾？③ 部分可观测/长程/多轮 Agent 的信用分配如何做？④ 离线偏好数据与在线 RL 的偏差—方差/成本边界在哪里？⑤ 奖励设计/代理失配与安全约束如何在理论上形式化？这些问题连接单元 1–4，并与 [策略梯度](topic:core.rl.policy-gradient)、[RL 理论](topic:core.rl.theory)、[离线 RL](topic:core.rl.offline) 及 [LLM RL](topic:core.rl.llm-rl) 直接相连。

## 单元阅读顺序与检查方式

1. [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp)（order 1）——写出五元组/回报/折扣，解释 Markov 性与奖励设计边界。
2. [Bellman 方程与最优性](unit:core.rl.foundations.bellman)（order 2）——推导期望/最优方程、压缩映射与优势函数。
3. [值迭代与策略迭代](unit:core.rl.foundations.dp)（order 3）——手算一小 MDP 的评估/改进与值迭代，解释收敛/复杂度。
4. [蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td)（order 4）——手算 MC/TD 更新、偏差—方差与探索/on-off-policy 差异。

完成标准：独立完成自测与手算；为一个小 MDP 或简化语言生成任务写状态/动作/奖励/折扣、值/优势估计、on/off-policy 与探索方案，并列出假设/失败条件；若不能解释“为什么 Bellman 算子是压缩映射”或“为什么 TD 有偏但方差低”，回到单元 2 或 4 重学，再进入 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient)。
