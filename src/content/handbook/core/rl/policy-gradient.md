---
uid: core.rl.policy-gradient
kind: topic
title: 策略梯度与 Actor-Critic
description: 从策略梯度定理/REINFORCE 的对数导数技巧，到 Actor-Critic/优势函数、GAE 偏差—方差权衡与方差缩减/重要性采样，理解直接优化策略的梯度估计、基线/自举与 LLM RL 的方差来源。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

值函数方法（Q-learning/DP）先估计值再导出策略；策略梯度直接对策略参数 $\theta$ 求期望回报的梯度，用 $\nabla_\theta\log\pi_\theta(a\mid s)$ 乘以回报/优势来更新。其核心技巧是**对数导数（score function）**把对动作分布的梯度转成可采样估计；难点是方差：单条轨迹的回报噪声大、长序列信用难分配。Actor-Critic 引入 critic 值函数作为基线/自举目标降低方差，优势函数 $A=Q-V$ 衡量动作相对平均好坏；GAE 用 $\lambda$ 在单步 TD（低方差有偏）与蒙特卡洛（无偏高方差）之间插值；基线、优势归一化、重要性采样/off-policy 修正、熵/信任域/裁剪等让策略梯度能稳定扩展到深度 RL/LLM 序列决策。

学完本模块，你应能：推导策略梯度定理与 REINFORCE 更新，解释基线不引入偏差但降低方差的条件；写出 Actor-Critic 的 actor/critic 目标、TD 误差与优势估计；推导 GAE 的望远镜求和/几何混合、偏差—方差与 $\lambda,\gamma$ 作用；解释方差缩减/基线/优势归一化/重要性采样比率、on/off-policy 与 clip/信任域动机。学完后你应判断 LLM RL（PPO/GRPO/RLOO 等）中 critic、优势、序列/token 级估计与方差控制的设计取舍。本模块只讲**策略梯度/AC/GAE/方差**；MDP/Bellman/值迭代在 [强化学习基础](topic:core.rl.foundations)，DQN/TRPO/PPO/SAC 在 [经典深度 RL 算法](topic:core.rl.algorithms)，LLM 策略优化家族在 [策略优化算法家族](topic:core.rl.policy-opt) 与 [RLHF](topic:core.posttrain.rlhf)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce) | 如何直接对策略求梯度？ | 轨迹似然、对数导数、$\nabla J=\mathbb{E}[\nabla\log\pi\,R]$、baseline 无偏、on-policy、稀疏/长轨迹方差 |
| 2 | [Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic) | critic 如何降方差/估计优势？ | actor/critic 目标、$A=Q-V$、TD 误差、共享主干/梯度尺度、终止/截断自举 |
| 3 | [GAE 与偏差-方差权衡](unit:core.rl.policy-gradient.gae) | $\lambda$ 如何插值 TD/MC？ | 多步优势望远镜求和、几何混合、$\gamma,\lambda$ 有效时域、偏差—方差、终止掩码 |
| 4 | [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance) | off-policy/高方差如何修正？ | 重要性比 $\pi/\mu$、加权/裁剪、基线/优势归一化、RLOO/leave-one-out、熵/信任域/方差诊断 |

四单元按“梯度定理 → AC/优势 → GAE → 方差/off-policy”递进。单元 1 给 REINFORCE 与无偏梯度，单元 2 引入 critic/优势降低方差并明确自举偏差，单元 3 把多步偏差—方差连续化，单元 4 处理数据来自旧/行为策略时的分布修正与数值/优化稳定。不要把“引入 critic/基线”当成无代价：critic 估计误差、自举偏差、共享主干梯度冲突、off-policy 比率方差与裁剪偏差都会影响最终结果。

## 在技术演进主线中的位置

1992 年 REINFORCE 提出对数导数估计；2000 年代基线/优势函数与 Actor-Critic 成为标准；2015–2016 年 GAE（Schulman 等）用 $\lambda$ 插值 TD/MC，随后与 PPO/TRPO 结合成为深度 RL 默认；2016–2020 年 A3C/A2C、SAC、TD3 等在连续控制/并行采样上发展。2022–2025 年，LLM RLHF/RLAIF 把 PPO + critic + GAE 用于 token 级 MDP；由于 critic 显存/价值失准/长度漂移，GRPO/RLOO/组内相对优势等方法去掉 critic、用同组多回答的相对回报作为优势 baseline；DAPO/Dr.GRPO/GSPO 等进一步调整 token/序列级归一化、裁剪与 KL；GAE/优势归一化/基线仍是理解这些变体的基础。

LLM 场景也放大策略梯度经典问题：序列级奖励延迟、token 级信用、长轨迹方差、on-policy rollout 昂贵、off-policy 复用/异步训练导致分布偏移、长度/熵/奖励尺度影响。完整脉络见 [强化学习与大模型强化学习演进主线](story:core.rl)。

## 先修、关联与岗位路线

先修是 [强化学习基础](topic:core.rl.foundations)（MDP/Bellman/优势/MC-TD）与 [神经网络与反向传播](topic:fnd.dl.neural)、概率/微积分；需要理解条件期望、对数导数、梯度估计与方差。若对 Transformer/LLM 生成不熟，可并行阅读 [预训练目标](topic:core.pretrain.objective) 与 [RLHF](topic:core.posttrain.rlhf)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [强化学习基础](topic:core.rl.foundations) | 先修 | MDP/Bellman/值/优势/MC-TD 偏差—方差；策略梯度利用其语言 |
| [经典深度 RL 算法](topic:core.rl.algorithms) | 下游 | DQN/TRPO/PPO/SAC 的具体目标/实现与策略梯度结合 |
| [LLM RL 视角](topic:core.rl.llm-rl) | 应用 | token MDP/KL 调度/critic/优势；本模块给策略梯度与方差基础 |
| [策略优化家族](topic:core.rl.policy-opt) | 变体 | GRPO/RLOO/DAPO/GSPO 的组相对/裁剪/归一化 |
| [RLHF](topic:core.posttrain.rlhf) | 大模型应用 | PPO/GAE/KL 工程与奖励模型；策略梯度是其优化基础 |
| [RL 理论、方差与稳定性](topic:core.rl.theory) | 理论 | 估计器偏差—方差/收敛/失配；本模块侧重梯度/AC/GAE 机制 |

岗位路径上，本主题是强化学习工程师、后训练工程师、RL 研究员与对齐研究员的必备基础；推理/Agent/评估岗位理解采样/优势/方差也有帮助。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。对一个 2 动作/2 步 MDP 手推 REINFORCE 梯度与基线无偏性；手算 $A=Q-V$、TD 误差与 GAE 递归；比较 $\lambda=0/0.95/1$ 的偏差—方差；计算重要性比率与裁剪对梯度的影响；写出 actor/critic 损失与终止掩码。

**路线 B（已有 RL/LLM RL 经验）。** 从一次训练问题切入：方差大/梯度噪声→1/4，critic 不降反升/价值失准→2，长度/信用分配/$\lambda$ 不合适→3，off-policy 比率爆炸/clip 伤梯度→4；再进入 [策略优化家族](topic:core.rl.policy-opt) 与 [RLHF](topic:core.posttrain.rlhf) 对比 GRPO/PPO 的设计。

**路线 C（研究入门）。** 精读 REINFORCE、GAE、Actor-Critic、RLOO/GRPO 等原文与 LLM RL 报告，记录估计器/基线/critic/GAE/重要性比/clip、模型/任务与方差/偏差证据；设计可复现实验比较基线、$\lambda$、critic、off-policy 与归一化，报告方差/长度/熵与失败模式。

可观察学习成果：① 能推导策略梯度定理/REINFORCE 与基线无偏方差减少的条件；② 能写出 AC 目标、优势/TD 误差与共享主干/终止处理；③ 能推导 GAE 望远镜求和/几何混合及 $\lambda,\gamma$ 的有效时域/偏差—方差；④ 能解释重要性采样/加权/裁剪、优势归一化、RLOO/组相对与 off-policy 方差；⑤ 能反驳“baseline 一定改变最优解/引入偏差”“GAE $\lambda=1$ 最好/0 最好”“critic 总能降方差”“off-policy 重要性采样没有代价”“PPO clip 保证策略不漂移”等绝对化说法。

## 研究前沿与开放问题

- **无 critic/组相对优势的统计性质。** GRPO/RLOO 用同组回答均值作 baseline，省 critic 但组内全同/小样本高方差、长度/难度偏差、组归一化丢失奖励尺度；何时比学习 critic 更优/更差，需要偏差—方差/计算预算/任务比较。
- **LLM 长序列信用与 GAE/token vs 序列级。** token 级 GAE 与序列级优势、KL 放置/折扣、长度归一化如何影响长 CoT/多轮/Agent 任务；GAE $\lambda,\gamma$ 与终止/截断/工具边界处理仍需标准化。
- **off-policy 复用、异步与裁剪偏差。** 大规模 rollout 昂贵，训练常复用旧策略/异步生成/多 epoch 更新；重要性比方差、clip/序列级比率、分布漂移与 KL 约束如何平衡稳定/样本效率是核心；PPO clip 不是严格信任域保证。
- **方差缩减与基线/控制变量。** leave-one-out baseline、优势归一化、reward whitening、critic 集成/价值预训练、token 级 baseline、RLOO/GRPO 等各有偏差/方差/偏差-方差权衡；理论与大规模实证仍缺统一。
- **熵/探索/长轨迹与可复现。** 熵坍缩/长度膨胀/奖励尺度与策略梯度方差/裁剪交互；随机种子、rollout 配置、优势计算与实现细节影响可复现，需要开放日志/代码。

开放问题：① 无 critic 组相对优势 vs 学习 critic 的最优条件？② 长序列/多轮任务的最优信用/GAE/KL/归一化？③ 如何低方差、低偏差地复用 off-policy 数据？④ 方差/基线/裁剪理论与 LLM 实践如何对齐？⑤ 如何标准化 RL 估计器/方差/诊断报告？这些问题连接单元 1–4，并与 [策略优化家族](topic:core.rl.policy-opt)、[LLM RL](topic:core.rl.llm-rl)、[RLHF](topic:core.posttrain.rlhf) 及 [RL 理论](topic:core.rl.theory) 直接相连。

## 单元阅读顺序与检查方式

1. [REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce)（order 1）——手推梯度、基线无偏与 on-policy/方差。
2. [Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic)（order 2）——写 AC 目标、优势/TD、共享主干与终止处理。
3. [GAE 与偏差-方差权衡](unit:core.rl.policy-gradient.gae)（order 3）——推导望远镜/几何混合并手算 $\lambda$ 对优势的影响。
4. [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance)（order 4）——推导/比较重要性比、基线、优势归一化/RLOO/裁剪与方差。

完成标准：独立完成自测与手算；为 LLM 任务设计策略梯度/AC/GAE 方案（估计器、critic/基线、$\lambda,\gamma$、KL/clip、归一化、方差诊断、实现/预算），并预测偏差/方差/失败；若不能解释“为什么 baseline 不改变期望梯度”或“为什么 GAE 不是免费的方差降低”，回到单元 1 或 3 重学，而不是直接套 PPO/GRPO 超参。
