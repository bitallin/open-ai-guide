# 写作简报 · 策略梯度与 Actor-Critic

- 主题 ID：`core.rl.policy-gradient`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/policy-gradient.md`
- 单元目录：`src/content/handbook/core/rl/policy-gradient/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.foundations, fnd.math.calculus
- 相关主题：core.rl.algorithms, core.rl.llm-rl, core.rl.theory, core.rl.policy-opt
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

策略梯度直接优化策略参数而非先学值函数，核心是策略梯度定理与对数导数技巧：用回报或优势对 log 策略概率加权。Actor-Critic 引入值函数降低方差，GAE 用 λ 在偏差与方差间插值；重要性采样、基线与优势归一化是把该方法扩展到近端更新和 LLM 序列决策的必备工具。

## 本模块知识单元（按顺序写独立文件）

### 1. REINFORCE 与策略梯度定理（`core.rl.policy-gradient.reinforce`）
- 文件：`src/content/handbook/core/rl/policy-gradient/reinforce.md`
- order：1
- 摘要：策略梯度定理给出 ∇_θ J(θ) = E[∇_θ log π_θ(a_t|s_t)·A_t]，其中优势 A_t 可用回报 G_t 或 Q 值估计。REINFORCE 用蒙特卡洛回报作为权重，对任意可微随机策略都适用，但因轨迹级回报高方差、样本效率低，通常需要基线、折扣与多次采样。
- 必须覆盖的要点：
  - 对数导数技巧：∇p = p·∇log p 把分布求导转为样本加权的分数函数估计
  - 减去只依赖状态的基线 b(s) 不改变期望但可大幅降方差；最优基线近似为 V(s)
  - REINFORCE 用 G_t 加权 log 策略梯度，方差随轨迹长度与随机性增长，稀疏奖励下尤甚
  - 策略梯度是 on-policy 的；离策略修正需要重要性采样比 π/μ，连乘方差会迅速爆炸
- 绑定来源 ID：sutton-barto-2018、spinningup-2018

### 2. Actor-Critic 与优势函数（`core.rl.policy-gradient.actor-critic`）
- 文件：`src/content/handbook/core/rl/policy-gradient/actor-critic.md`
- order：2
- 摘要：Actor-Critic 用参数化的值函数（critic）估计优势，降低 actor 梯度方差；critic 用 TD 学习或以回报回归训练，actor 按策略梯度更新。引入自举使估计有偏但方差更低，且允许单步在线更新；critic 的偏差会传导到策略梯度，需要同时监控价值拟合质量。
- 必须覆盖的要点：
  - 优势估计 A(s,a) = Q(s,a) − V(s) 或 TD 误差 r + γV(s') − V(s)，后者单步即得
  - critic 用 Bellman 回归或 TD 学习，可用 Monte-Carlo 回报、Bootstrapped n-step 目标混合训练
  - actor 与 critic 共享特征网络可提效，但梯度尺度不同需分别调学习率或做梯度裁剪
  - 自举偏差在价值估计不准或终止处理错误时会系统性扭曲策略更新
- 绑定来源 ID：spinningup-2018、gae-2015

### 3. GAE 与偏差-方差权衡（`core.rl.policy-gradient.gae`）
- 文件：`src/content/handbook/core/rl/policy-gradient/gae.md`
- order：3
- 摘要：广义优势估计 GAE(γ,λ) 对多步 TD 误差做指数加权：(1−λ)Σ λ^k δ_{t+k}。λ=0 退化为单步 TD 低方差高偏差，λ=1 近似蒙特卡洛回报无偏高方差。GAE 成为 PPO 与多数 LLM RLHF 实现的标准优势估计方法，λ 与 γ 共同决定有效信用分配时域。
- 必须覆盖的要点：
  - GAE 定义 A_t = Σ_{l≥0} (γλ)^l δ_{t+l}，其中 δ_t = r_t + γV(s_{t+1}) − V(s_t)
  - λ 控制偏差-方差权衡：0 更依赖 critic、1 更依赖采样回报；常见取值 0.95–0.97
  - 需正确处理终止状态与截断（time limit）时的 bootstrap，否则偏差会污染长序列
  - 优势常做批内标准化与裁剪以稳定策略更新，但也可能改变不同提示间的相对权重
- 绑定来源 ID：gae-2015

### 4. 方差缩减与重要性采样（`core.rl.policy-gradient.variance`）
- 文件：`src/content/handbook/core/rl/policy-gradient/variance.md`
- order：4
- 摘要：策略梯度的高方差来自回报随机性、动作采样与长轨迹。常用方差缩减包括基线与优势归一化、奖励缩放与折扣、多轨迹平均、熵正则保持探索，以及用重要性采样把 on-policy 更新扩展到近端离策略数据。每种手段都引入偏差或额外超参，需要在稳定性与无偏性之间取舍。
- 必须覆盖的要点：
  - 基线、reward whitening 与优势归一化降低梯度尺度差异；会改变目标但通常改善优化条件
  - 熵正则 β·H(π) 防止策略过早确定，是应对 entropy collapse 的常用手段
  - 重要性采样比用于 off-policy 修正；PPO/TRPO 的裁剪或 KL 约束限制比值分布以控方差
  - 按序列长度或 token 数归一化损失会改变样本权重，是 LLM RL 中长度偏置的重要来源
- 绑定来源 ID：spinningup-2018、gae-2015

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `spinningup-2018` · course · 2018 · OpenAI Spinning Up in Deep RL — OpenAI；教学文档；策略梯度、PPO、SAC 等算法直觉与实现指南 https://spinningup.openai.com/en/latest/
- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

单元绑定来源：
- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `spinningup-2018` · course · 2018 · OpenAI Spinning Up in Deep RL — OpenAI；教学文档；策略梯度、PPO、SAC 等算法直觉与实现指南 https://spinningup.openai.com/en/latest/
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

## 技术演进上下文

- 阶段「理论基础」：MDP、折扣回报与 Bellman 最优方程给出值函数与策略的递归定义；策略梯度定理把期望回报梯度写成 log 策略分数对优势的加权，KL 正则与信任域提供受约束策略改进的理论基础，重要性采样与偏差—方差权衡则支撑离策略与函数逼近下的算法设计。（局限：理论保证依赖精确值函数与表格/小函数类假设，深度逼近与离策略数据会破坏前提。）
- 阶段「早期方法」：早期方法从动态规划、蒙特卡洛与时序差分扩展到 REINFORCE 与 Actor-Critic；深度 RL 以神经网络逼近值函数与策略，DQN 用回放和目标网络稳定 Q 学习，TRPO 引入信任域，PPO 以裁剪目标简化近端优化，SAC 以最大熵和双 Q 处理连续控制。（局限：样本效率低、超参敏感，稀疏奖励与连续控制仍难以稳定扩展到复杂长程任务。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：核心阶段 · RL 数学与基础算法
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
