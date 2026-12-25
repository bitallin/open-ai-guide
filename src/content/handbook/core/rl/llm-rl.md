---
uid: core.rl.llm-rl
kind: topic
title: RLHF 的强化学习视角
description: 把自回归生成写成 token 级 MDP，说明 KL 正则目标、PPO 与 critic/GAE 实现，以及 LLM 强化学习在长序列、稀疏终端奖励、rollout 成本与非平稳采样上的特有困难。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

RLHF 常被概括为“用人类偏好奖励做强化学习”，但真正训练时它是一套非常特殊的强化学习问题：动作空间是整个词表，轨迹是整段回答，奖励通常只在 EOS 给出，状态转移就是把生成的 token 接到前缀后，而采样自回归模型与训练引擎的速度差会不断造成策略滞后。若直接套用经典 RL 教材，容易忽略三个核心事实：**信用分配发生在 token 级但偏好只在序列级；KL 惩罚既是防漂移约束也是逐 token 奖励；rollout 来自旧策略或推理引擎，训练批次并不完全 on-policy。**

本模块建立 LLM 强化学习的共同语言：把生成过程写成 MDP 或上下文 bandit，推导 KL 正则目标与逐 token 形式，解释 PPO、critic、GAE 和 KL 惩罚如何落地，最后分析长序列、稀疏奖励、动作空间巨大、奖励模型不完美和工程异步带来的偏差与成本。学完应能写出 LLM RL 的目标函数、说明 critic 与优势如何传播终端奖励、诊断长度偏置与 rollout 滞后，并为后续 [策略优化](topic:core.rl.policy-opt)、[可验证奖励强化学习](topic:core.rl.rlvr) 与 [信用分配](topic:core.rl.credit) 做好准备。

本模块只讲**把生成写成 RL 并训练 PPO 类策略的共同框架**；基础策略梯度与 GAE 推导在 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)，DPO/离线偏好目标在 [直接偏好优化](topic:core.posttrain.dpo)，PPO 的经典连续控制版本在 [经典深度 RL 算法](topic:core.rl.algorithms)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [把生成过程写成 MDP/bandit](unit:core.rl.llm-rl.mdp) | 状态、动作、转移与奖励如何定义？ | 前缀状态、token 动作、终止奖励、序列与 token 两种视角及其等价条件 |
| 2 | [KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective) | KL 如何进入目标与逐 token 回报？ | 贪心 KL、k1/k2/k3 估计、闭式最优策略、奖励塑形与长度归一化 |
| 3 | [策略梯度实现：PPO、critic 与优势](unit:core.rl.llm-rl.pg) | 如何用 PPO 真正优化这个 MDP？ | token 级裁剪、critic 初始化、GAE 与终端奖励传播、采样/训练引擎不一致 |
| 4 | [LLM RL 的特有困难](unit:core.rl.llm-rl.challenges) | 为什么它比经典控制更难？ | 巨大动作空间、长轨迹、奖励误差、方差、长度/格式捷径与 rollout 系统成本 |

四单元按“形式化 → 目标 → 算法实现 → 困难与失效”展开。前两个单元定义问题和损失，第三单元解释 PPO 如何用 critic/优势把稀疏终端奖励变成 token 梯度，第四单元回到系统与统计，说明为什么同一算法在不同数据、长度和引擎配置下表现差异巨大。

## 在技术演进主线中的位置

2017 年前后的策略梯度与 PPO 来自连续控制；2022 年 [InstructGPT](source:instructgpt-2022) 把 PPO 应用于人类偏好奖励模型，首次系统展示 token 级 PPO 与 KL 惩罚在 LLM 上的训练闭环。随后开源实现将 actor/critic 权重共享、参考模型、reward whiten、advantage 归一化与长度惩罚固化为“RLHF 模板”。2023–2024 年，[RLHF 综述](source:rlhf-survey-2023) 与 [RLHF 实践书](source:rlhf-book-2024) 对这些选择做了系统整理；同时 GRPO 等 critic-free 方法、可验证奖励与异步 rollout 框架开始挑战标准 PPO 实现。完整脉络见 [强化学习与大模型对齐主线](story:core.rl)。

## 先修、关联与岗位路线

先修是 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)、[MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp) 与 [蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td)；需要理解期望回报、优势函数、重要性采样与 KL 散度。若对 Transformer 生成与词表分布不熟，先读 [自回归语言建模](unit:core.pretrain.objective.ar) 与 [分词算法](topic:core.token.algorithms)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient) | 先修 | REINFORCE、actor-critic、GAE 与方差缩减的一般推导 |
| [经典深度 RL 算法](topic:core.rl.algorithms) | 算法背景 | DQN/TRPO/PPO/SAC 的经典形式；本模块只讲 LLM 适配 |
| [奖励建模与偏好数据](topic:core.posttrain.reward) | 奖励来源 | RM 如何训练、过优化与偏好噪声；本模块把它视为奖励函数输入 |
| [RM 与过程奖励模型](unit:core.rl.rlvr.orm-prm) | 奖励形式 | ORM/PRM 的监督与聚合；本模块关心终端/过程奖励在优势中的传播 |
| [策略优化与算法变体](topic:core.rl.policy-opt) | 后续 | GRPO、DAPO、GSPO、KL 与归一化设计；本模块提供目标与实现基础 |

岗位路径上，本主题是后训练工程师、RL 算法工程师、推理与训练系统工程师的交叉必修；模型评估岗位也需理解目标函数与 rollout 偏差，才能解释“奖励涨、真实体验降”。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4 阅读并手推三件事：把序列奖励写成只放在 EOS 的 token 奖励；把 KL 项展开为逐 token 对数比；写出带裁剪的 token 级 PPO 损失和 GAE 递推。然后用一个 4 token 小例子计算 $\delta_t$、$\hat A_t$ 与裁剪后梯度。

**路线 B（已有 RLHF 经验）。** 直接从单元 3 与 4 切入：检查你的 PPO 实现是否在每个 token 加 KL、是否对 prompt 长度与回答长度分别处理、是否对优势按组或按批归一化、rollout 与训练权重版本差多少、SFT 与 RM 是否更新。逐项解释常见现象：回答变长、KL 爆炸、熵坍缩、奖励训练上升但人类评价下降。

**路线 C（研究入门）。** 对照单元 2 的闭式最优策略 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r/\beta)$ 理解 DPO 与在线 RL 的关系，再读单元 4 中 critic-free、异步 rollout、组相对优势与可验证奖励的研究方向；与 [直接偏好优化](topic:core.posttrain.dpo)、[可验证奖励强化学习](topic:core.rl.rlvr) 和 [信用分配与探索](topic:core.rl.credit) 交叉阅读。

可观察学习成果：① 能写出 LLM MDP 的状态、动作、转移、终止与奖励，并说明序列/bandit 视角何时等价；② 能推导 KL 正则目标的逐 token 形式并比较 k1/k2/k3 估计；③ 能描述 token 级 PPO 的采样、打分、KL、GAE、裁剪与更新流程，并指出 critic 初始化与共享主干的代价；④ 能诊断长度偏置、稀疏终端奖励、reward hacking、采样—训练不一致与真正 off-policy 的差异；⑤ 能估算 rollout 的 token 吞吐、critic 前向与参考模型前向的主要成本。

## 研究前沿与开放问题

- **Critic-free 与组相对优势。** 组内基线、标准化与长度归一化减少了 critic 训练成本，但也改变方差与长度偏置；如何在组很小、奖励尺度变化或长序列下稳定估计优势，仍是核心争议。
- **长序列信用分配。** 终端可验证奖励要跨越数千 token 传播，固定 $\lambda$ 与折扣难以兼顾偏差和方差；过程奖励、步骤级价值头、段级优势与终止/截断语义需要统一协议。
- **采样与训练的版本偏差。** 大规模推理引擎与训练引擎在精度、kernel、温度与实现上不同，异步 rollout 还会使权重滞后；重要性采样修正、裁剪、序列级比值（如 GSPO）与长度归一化如何组合，尚缺乏理论保证。
- **奖励模型与可验证奖励的接口。** 规则验证器客观但覆盖有限，学习型 RM 覆盖广但可被利用；如何混合终端与过程信号、校准不确定性、防止格式/长度/重复捷径，是 2024 年以后的重要方向。

开放问题：① 怎样在固定推理预算下选择组大小、rollout 陈旧度与 $\lambda$？② critic 与共享主干在长回答上到底提供价值还是引入偏差？③ 如何把过程奖励接入 token 级优势而不放大标注噪声？④ 异步训练中的 off-policy 程度如何度量与控制？这些问题连接 [策略优化变体](topic:core.rl.policy-opt)、[可验证奖励强化学习](topic:core.rl.rlvr)、[信用分配与探索](topic:core.rl.credit)、[Agentic 强化学习](topic:core.rl.agentic) 与 [训练系统与 RL Infra](topic:sys.train.rl-infra)。

## 单元阅读顺序与检查方式

1. [把生成过程写成 MDP/bandit](unit:core.rl.llm-rl.mdp)（order 1）——区分序列级回报与 token 级奖励，核对终止状态。
2. [KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)（order 2）——推导逐 token KL 与实际实现中的估计器差异。
3. [策略梯度实现：PPO、critic 与优势](unit:core.rl.llm-rl.pg)（order 3）——手算 GAE 与裁剪损失，检查优势归一化和长度处理。
4. [LLM RL 的特有困难](unit:core.rl.llm-rl.challenges)（order 4）——诊断长度偏置、奖励 hacking、方差与系统瓶颈。

完成标准：独立写出一个最小 LLM PPO 训练循环的数学目标与数据流（采样策略 → 奖励/KL → critic/GAE → 裁剪 → 更新），能在给定小例子中算出手算优势，并指出至少三个会让“奖励上升但真实质量下降”的机制及其诊断指标。若不能解释“为什么 KL 是逐 token 奖励”“为什么 critic 需要预热”“为什么 off-policy 偏差不等于旧策略采样”，回到单元 2–3 重学。
