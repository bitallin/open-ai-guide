# 写作简报 · 经典深度 RL 算法

- 主题 ID：`core.rl.algorithms`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/algorithms.md`
- 单元目录：`src/content/handbook/core/rl/algorithms/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.policy-gradient, fnd.dl.neural
- 相关主题：core.rl.policy-opt, core.rl.offline, sys.train.rl-infra, core.rl.theory
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

经典深度 RL 算法把函数逼近与 RL 目标结合：DQN 用经验回放与目标网络稳定 Q 学习，TRPO 以 KL 信任域保证近似单调改进，PPO 用裁剪替代二阶约束成为通用默认，SAC 以最大熵与双 Q 实现高效连续控制。它们的取舍构成后来 LLM RL 中 PPO、GRPO 等算法设计的直接思想来源。

## 本模块知识单元（按顺序写独立文件）

### 1. DQN 与值函数近似家族（`core.rl.algorithms.dqn`）
- 文件：`src/content/handbook/core/rl/algorithms/dqn.md`
- order：1
- 摘要：DQN 用卷积网络近似 Q(s,a)，以经验回放打破样本相关、用目标网络固定自举目标，使 Atari 上的 off-policy 学习稳定。后续 Double DQN 缓解过估计，Dueling 分解状态价值与优势，优先回放重放高 TD 误差样本，Rainbow 将多种改进集成；它们共同奠定了离散动作值函数方法的基础。
- 必须覆盖的要点：
  - DQN 损失为 (r + γ max_{a'} Q_target(s',a') − Q(s,a))^2，目标网络周期性同步以稳定回归目标
  - 经验回放提高样本复用并降低相关性；优先回放按 |TD 误差| 采样但需重要性修正
  - Double DQN 解耦动作选择与评估以减轻 max 过估计；Dueling 与 n-step 进一步提升
  - 仅适用于离散低维动作；连续控制需 actor-critic 或离散化，且 off-policy 外推误差是主要风险
- 绑定来源 ID：dqn-2013

### 2. TRPO：信任域与单调改进（`core.rl.algorithms.trpo`）
- 文件：`src/content/handbook/core/rl/algorithms/trpo.md`
- order：2
- 摘要：TRPO 从策略性能差的下界出发，在平均 KL 散度约束下最大化优势的替代目标，保证策略更新后性能近似单调不降。求解用共轭梯度与线性搜索近似自然梯度方向，避免显式求 Fisher 矩阵逆；它解决了策略梯度步长难调的问题，但二阶运算与实现复杂，推动 PPO 的出现。
- 必须覆盖的要点：
  - 优化目标 max E[π_θ/π_old · A] s.t. E[KL(π_old‖π_θ)] ≤ δ；下界理论提供步长依据
  - 用 Fisher 矩阵乘法的共轭梯度解 natural gradient，再通过回溯线搜索满足 KL 约束
  - 信任域限制每次策略移动，降低灾难性崩溃；但常数 δ 与二阶代价在大模型上昂贵
  - PPO 可视为 TRPO 的一阶简化：用裁剪代替 KL 约束和二阶梯
- 绑定来源 ID：trpo-2015

### 3. PPO：裁剪目标与实现细节（`core.rl.algorithms.ppo`）
- 文件：`src/content/handbook/core/rl/algorithms/ppo.md`
- order：3
- 摘要：PPO 用比值 r_t(θ)=π_θ/π_old 与裁剪目标 min(r·A, clip(r,1−ε,1+ε)·A)，在保持近端更新的同时只需求一阶梯度。它可选择 KL 惩罚或自适应 KL 变体，并配合多 epoch minibatch 更新。PPO 的简化与鲁棒使其成为深度 RL 与 LLM RLHF 的默认基线。
- 必须覆盖的要点：
  - 裁剪目标在 A>0 时限制 r 超过 1+ε 的收益，在 A<0 时限制 r 低于 1−ε，防止过大策略移动
  - 需冻结采样策略计算旧对数概率；多 epoch 复用数据时比值随更新偏离，裁剪随之生效
  - 实现细节（优势归一化、价值裁剪、学习率衰减、正交初始化、梯度裁剪）对性能影响巨大
  - LLM 中需决定 token 级还是序列级损失/比值、KL 估计方式与 rollout 批量大小等适配
- 绑定来源 ID：ppo-2017、ppo-details-2022

### 4. 连续控制：DDPG、TD3 与 SAC（`core.rl.algorithms.offpolicy-cont`）
- 文件：`src/content/handbook/core/rl/algorithms/offpolicy-cont.md`
- order：4
- 摘要：连续动作空间中 DDPG 用确定性策略梯度与 replay buffer 做 off-policy 学习；TD3 引入双 Q、延迟策略更新与目标噪声缓解过估计；SAC 在回报中加入策略熵项，用随机策略和双 Q 实现稳定且样本高效的最大熵 RL，并可通过温度自适应调节探索强度。
- 必须覆盖的要点：
  - DDPG 用 critic 的 Q 值对动作求导更新确定性 actor，依赖 replay buffer 与目标网络
  - TD3 用双 Q 取较小值抑制过估计，策略延迟更新与平滑目标降低方差
  - SAC 目标含 α·H(π)，温度 α 可自动调节；双 Q、重参数化采样与经验回放兼顾稳定与探索
  - on-policy（PPO/TRPO）与 off-policy（DDPG/TD3/SAC）在样本效率、稳定性与并行 rollout 成本上取舍不同
- 绑定来源 ID：ddpg-2015、td3-2018

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dqn-2013` · paper · 2013 · Playing Atari with Deep Reinforcement Learning — Volodymyr Mnih et al.；预印本；DQN 的首次公开描述 https://arxiv.org/abs/1312.5602
- `ppo-2017` · paper · 2017 · Proximal Policy Optimization Algorithms — John Schulman et al.；预印本；PPO 原始论文 https://arxiv.org/abs/1707.06347
- `sac-2018` · paper · 2018 · Soft Actor-Critic: Off-Policy Maximum Entropy Deep Reinforcement Learning with a Stochastic Actor — Tuomas Haarnoja et al.；同行评议；SAC 原论文 https://arxiv.org/abs/1801.01290

单元绑定来源：
- `ddpg-2015` · paper · 2015 · Continuous control with deep reinforcement learning — Timothy P. Lillicrap et al.；同行评议；DDPG 原论文 https://arxiv.org/abs/1509.02971
- `dqn-2013` · paper · 2013 · Playing Atari with Deep Reinforcement Learning — Volodymyr Mnih et al.；预印本；DQN 的首次公开描述 https://arxiv.org/abs/1312.5602
- `ppo-2017` · paper · 2017 · Proximal Policy Optimization Algorithms — John Schulman et al.；预印本；PPO 原始论文 https://arxiv.org/abs/1707.06347
- `ppo-details-2022` · blog · 2022 · The 37 Implementation Details of Proximal Policy Optimization — Shengyi Huang et al.；工程博客（一手实验）；PPO 实现细节的系统核对 https://iclr-blog-track.github.io/2022/03/25/ppo-implementation-details/
- `td3-2018` · paper · 2018 · Addressing Function Approximation Error in Actor-Critic Methods — Scott Fujimoto et al.；同行评议；TD3 原论文 https://arxiv.org/abs/1802.09477
- `trpo-2015` · paper · 2015 · Trust Region Policy Optimization — John Schulman et al.；同行评议；TRPO 原论文 https://arxiv.org/abs/1502.05477

## 技术演进上下文

- 阶段「早期方法」：早期方法从动态规划、蒙特卡洛与时序差分扩展到 REINFORCE 与 Actor-Critic；深度 RL 以神经网络逼近值函数与策略，DQN 用回放和目标网络稳定 Q 学习，TRPO 引入信任域，PPO 以裁剪目标简化近端优化，SAC 以最大熵和双 Q 处理连续控制。（局限：样本效率低、超参敏感，稀疏奖励与连续控制仍难以稳定扩展到复杂长程任务。）
- 阶段「核心瓶颈」：深度 RL 面临高方差梯度、自举偏差、离策略分布偏移和长程信用分配；离线 RL 无法探索且受数据外动作外推误差困扰，函数逼近与自举、离策略结合还会出现 deadly triad。把经典方法直接用于 LLM 时，巨大动作空间、长轨迹和稀疏终端奖励进一步放大这些问题。（局限：方差与不稳定性导致训练崩溃、策略坍缩和评估失真，薄弱调参难以根治。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · 深度 RL 与策略优化家族
- 具身智能算法工程师（`embodied`）：进阶 · 强化学习算法与 Agentic RL

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
