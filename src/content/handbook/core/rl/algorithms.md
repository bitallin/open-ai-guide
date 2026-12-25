---
uid: core.rl.algorithms
kind: topic
title: 经典深度 RL 算法
description: 梳理 DQN、TRPO、PPO 与连续控制算法 DDPG/TD3/SAC 的目标、稳定化技巧与近似边界，为理解 LLM RL 中 PPO、信任域与 actor-critic 设计提供算法谱系。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

深度强化学习把神经网络函数逼近与 Bellman 或策略梯度目标结合，但“直接组合”往往发散：Q 学习会因 max 算子、自举与样本相关而高估，策略梯度会因步长过大而性能崩塌，连续动作空间的 actor 更新又依赖不稳定的 critic。DQN 用经验回放、目标网络和 Double/Dueling 结构稳定值学习；TRPO 用 KL 信任域与单调改进下界控制策略步长；PPO 把二阶约束简化为一阶裁剪，成为通用默认；DDPG/TD3/SAC 则针对连续动作发展确定性或最大熵 actor-critic。

本模块要让读者理解四类经典算法各自**解决什么失效模式、付出什么代价、假设何时被打破**。这不仅是 RL 基础，也是 LLM RL 的直接思想来源：PPO 的裁剪、优势与 KL 惩罚、actor/critic 共享及 trust-region 思想都会在 RLHF、RLVR 与 Agentic RL 中反复出现。学完应能推导 DQN 目标与 Double Q 过估计修正、TRPO 下界与共轭梯度、PPO 裁剪目标，写出 DDPG/TD3/SAC 的更新流程，并在给定实验设置下选择算法、解释失败原因。

本模块只讲**经典深度 RL 的算法机制与稳定性**；策略梯度定理、GAE 与方差缩减在 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)，LLM 特有的 MDP 与 PPO 适配在 [RLHF 的强化学习视角](topic:core.rl.llm-rl)，离线 RL 在 [离线 RL 与模仿学习](topic:core.rl.offline)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [DQN 与值函数近似家族](unit:core.rl.algorithms.dqn) | 如何稳定深度 Q 学习？ | Bellman 目标、经验回放、目标网络、Double/Dueling/优先回放与过估计分析 |
| 2 | [TRPO：信任域与单调改进](unit:core.rl.algorithms.trpo) | 如何保证策略每次改进不崩？ | 性能差下界、KL 约束、共轭梯度、Fisher 向量积与回溯线搜索 |
| 3 | [PPO：裁剪目标与实现细节](unit:core.rl.algorithms.ppo) | 如何用一阶方法近似信任域？ | 概率比裁剪、KL 惩罚变体、多 epoch minibatch、优势归一化与实现陷阱 |
| 4 | [连续控制：DDPG、TD3 与 SAC](unit:core.rl.algorithms.offpolicy-cont) | 连续动作如何做 off-policy actor-critic？ | 确定性策略梯度、双 Q、延迟更新、最大熵目标、温度自适应与样本效率 |

四单元形成两条主线：值函数线（DQN）与策略优化线（TRPO→PPO），再汇入连续控制的 off-policy actor-critic（DDPG→TD3→SAC）。学习时应交叉比较 on-policy/off-policy、随机/确定性策略、值/策略约束与样本效率。

## 在技术演进主线中的位置

2013–2015 年 DQN 在 Atari 上展示深度网络与经验回放的威力，同时暴露 Q 过估计与稳定性问题；TRPO 从 CPI 下界出发，以 KL 约束换取近似单调改进，但共轭梯度与二阶 Fisher 运算昂贵；2017 年 PPO 用裁剪替代信任域求解，虽无同等的理论保证，却因实现简单、支持多 epoch minibatch 成为通用默认。连续控制方面，DDPG 把确定性策略梯度与 replay 结合但易被 critic 误差放大；TD3 用双 Q、延迟策略更新和目标噪声修正；SAC 用最大熵目标与随机策略实现更稳定的探索与复用。2024 年以后，LLM RL 把这些算法重新置于超大动作空间与长轨迹之下：GRPO 等 critic-free 方法、序列级比值与异步 rollout 正在改写经典 PPO 的默认假设，详见 [RLHF 强化学习视角](topic:core.rl.llm-rl) 与 [策略优化变体](topic:core.rl.policy-opt)。

## 先修、关联与岗位路线

先修是 [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp)、[值迭代与策略迭代](unit:core.rl.foundations.dp)、[蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td) 与 [函数逼近与近似动态规划](topic:core.rl.foundations)；需要理解 Bellman 方程、TD 误差、重要性采样与随机梯度下降。若对深度学习基础不熟，可参考 [神经网络基础](topic:fnd.dl.neural)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient) | 相邻 | REINFORCE、actor-critic、GAE 与方差缩减；本模块侧重经典完整算法 |
| [RLHF 的强化学习视角](topic:core.rl.llm-rl) | 应用 | LLM MDP、KL 正则、token 级 PPO 与 rollout 偏差 |
| [离线 RL 与模仿学习](topic:core.rl.offline) | 分支 | 固定数据、分布偏移与保守值方法；本模块默认可交互采样 |
| [策略优化变体](topic:core.rl.policy-opt) | 后续 | GRPO/DAPO/GSPO 等 LLM RL 新算法与归一化设计 |

岗位路径上，本主题是 RL 算法工程师、后训练工程师、机器人/控制岗位的基础；系统与评估岗位也需理解算法对采样量、critic 显存和稳定性的要求。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4 阅读。对每个算法手写目标、伪代码与一个数值小例：DQN 计算一次 TD 目标与 Double Q 目标；TRPO 用两个动作概率算 KL 与替代目标；PPO 比较裁剪前后梯度；DDPG/TD3/SAC 写出 critic 与 actor 损失。最后在相同实验预算（环境步数、回放比、样本效率）下比较适用场景。

**路线 B（已有 RL 基础）。** 直接从关注点切入：值估计偏差→单元 1/4，策略步长与稳定性→单元 2/3，off-policy 复用与熵探索→单元 4；把经典算法与 [LLM RL](topic:core.rl.llm-rl) 对照，标出哪些稳定化技巧仍然适用、哪些因动作空间/轨迹长度失效。

**路线 C（研究入门）。** 精读 TRPO 单调改进下界与 PPO 裁剪目标的差异，比较 DQN 过估计、TD3 双 Q 与 SAC 最大熵的理论与实证；再读 [策略优化变体](topic:core.rl.policy-opt) 与 [离线 RL](topic:core.rl.offline)，理解“trust region/KL 约束/归一化”在不同问题中的变形。

可观察学习成果：① 能推导 DQN 目标、过估计来源与 Double/Dueling 修正；② 能从性能差下界解释 TRPO 的 KL 约束与单调改进条件；③ 能写出 PPO 裁剪目标、多 epoch 与 minibatch 的实现要点并解释其非单调风险；④ 能比较 DDPG、TD3、SAC 的 critic 设计与探索机制；⑤ 能判断同一稳定化技巧迁移到 LLM RL 时仍成立的条件。

## 研究前沿与开放问题

- **PPO 的简化与替代。** 在 LLM 场景中，token 级裁剪、KL 惩罚、优势归一化与长度归一化彼此耦合；critic-free 的组相对方法减少价值网络成本，却改变方差与偏差结构。PPO 的“默认”地位如何在长序列与异步采样下重新论证，是持续争议。
- **样本效率与 replay 边界。** SAC/TD3 依赖 replay 与 off-policy 修正，但高维动作（如整段语言）下行为策略覆盖与重要性权重会爆炸；如何限制 OOD 动作、稳定 critic 并保留复用收益，与离线 RL 问题相互渗透。
- **信任域的可扩展形式。** TRPO 的精确 KL 约束在大模型上不可行；一阶近似、自适应 KL、序列级重要性比与裁剪的偏差/单调性保证仍缺统一理论。
- **分布式训练与硬件约束。** rollout 吞吐、参数同步、精度与 actor/critic 共享决定的实现约束，常比算法目标更影响结果；算法—系统协同设计仍是开放方向。

开放问题：① 在高维动作与稀疏终端奖励下，哪种信任域近似仍有可靠保证？② replay 与 off-policy 修正如何扩展到语言序列？③ 最大熵/探索目标应作用于 token 分布还是回答级语义？④ 算法比较应如何控制算力、环境交互与实现细节？这些问题连接 [策略梯度](topic:core.rl.policy-gradient)、[离线 RL](topic:core.rl.offline)、[策略优化](topic:core.rl.policy-opt) 与 [训练系统](topic:sys.train.rl-infra)。

## 单元阅读顺序与检查方式

1. [DQN 与值函数近似家族](unit:core.rl.algorithms.dqn)（order 1）——手算 TD 目标、Double Q 与过估计方向。
2. [TRPO：信任域与单调改进](unit:core.rl.algorithms.trpo)（order 2）——推导性能差下界与 KL 约束，理解共轭梯度近似。
3. [PPO：裁剪目标与实现细节](unit:core.rl.algorithms.ppo)（order 3）——手算裁剪目标与非对称优势时的梯度。
4. [连续控制：DDPG、TD3 与 SAC](unit:core.rl.algorithms.offpolicy-cont)（order 4）——比较三种 actor-critic 的 critic 损失、探索与稳定性机制。

完成标准：能独立写出四个算法的目标与更新顺序，并在一个两状态/两动作小例中复算 DQN 目标、TRPO KL、PPO 裁剪与 SAC 软更新；能够解释“为什么 DQN 会过估计”“为什么 TRPO 需要 KL 而非参数步长”“为什么 PPO 裁剪不是严格信任域”“为什么 SAC 的熵项有助于探索”四个问题。若混淆 on-policy/off-policy 或把 PPO 裁剪当成单调保证，回到单元 1–3 重学。
