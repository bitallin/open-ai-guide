# 写作简报 · 强化学习基础

- 主题 ID：`core.rl.foundations`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/foundations.md`
- 单元目录：`src/content/handbook/core/rl/foundations/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability
- 相关主题：core.rl.policy-gradient, core.rl.algorithms, core.rl.offline, core.rl.llm-rl
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

强化学习研究智能体如何在与环境交互中通过奖励反馈学习序列决策。基础主题涵盖马尔可夫决策过程、回报与折扣、Bellman 方程及值迭代/策略迭代，以及蒙特卡洛和时序差分等无模型估计方法；它定义了后续策略梯度、Q 学习与 LLM 对齐算法共享的数学语言与收敛条件。

## 本模块知识单元（按顺序写独立文件）

### 1. MDP、回报与马尔可夫性（`core.rl.foundations.mdp`）
- 文件：`src/content/handbook/core/rl/foundations/mdp.md`
- order：1
- 摘要：马尔可夫决策过程由状态空间 S、动作空间 A、转移概率 P(s'|s,a)、奖励 R 与折扣因子 γ 构成。策略 π(a|s) 给出动作分布，目标是最大化期望折扣回报 G_t = Σ γ^k r_{t+k}。Markov 性要求给定当前状态后未来与历史独立，部分可观测时需扩展为 POMDP 或引入记忆。
- 必须覆盖的要点：
  - MDP 五元组 (S,A,P,R,γ) 与策略 π；回报定义为折扣累积奖励，γ∈[0,1) 控制有效时域
  - Markov 性允许把历史压缩为当前状态；不满足时需用信念状态或循环记忆近似
  - episodic 任务有终止状态，continuing 任务需折扣或平均奖励以保证值有界
  - 奖励是设计的代理信号，而非终极目标；奖励塑形可能改变最优策略
- 绑定来源 ID：sutton-barto-2018

### 2. Bellman 方程与最优性（`core.rl.foundations.bellman`）
- 文件：`src/content/handbook/core/rl/foundations/bellman.md`
- order：2
- 摘要：值函数 v_π(s) 与 q_π(s,a) 满足 Bellman 期望方程，把当前奖励与下一状态值递归关联。最优值函数满足 Bellman 最优方程 v*(s) = max_a Σ P(s',r|s,a)(r + γv*(s'))，对应的 Bellman 最优算子满足压缩映射，保证唯一不动点与迭代收敛。
- 必须覆盖的要点：
  - v_π 的分步展开给出 v_π(s) = Σ_a π(a|s) Σ_{s',r} P(r,s'|s,a)[r + γ v_π(s')]
  - Belman 最优算子是 γ-压缩，banach 不动点定理保证从任意初值迭代收敛到唯一 v*
  - Q*(s,a) 与 v*(s) 的关系为 v*(s)=max_a Q*(s,a)，得到贪心策略 π*(s)=argmax_a Q*(s,a)
  - 优势函数 A(s,a)=Q(s,a)−V(s) 衡量动作相对平均的好坏，是后续策略梯度与 GAE 的核心量
- 绑定来源 ID：sutton-barto-2018、cs234-2024

### 3. 值迭代与策略迭代（`core.rl.foundations.dp`）
- 文件：`src/content/handbook/core/rl/foundations/dp.md`
- order：3
- 摘要：在已知模型下，动态规划交替进行策略评估与策略改进：策略迭代先解线性方程得到 v_π 再贪心改进；值迭代直接反复应用 Bellman 最优算子。二者都是收缩迭代，收敛速度受 γ、状态空间与转移结构影响；LLM 中策略优化可看作隐式地做近似的策略改进。
- 必须覆盖的要点：
  - 策略评估解 (I−γP_π)v = r_π；策略改进依据 q_π(s,a) 取贪心得到单调不降的策略
  - 值迭代每步 O(|S|·|A|·|S'|)，收敛误差按 γ 的幂次衰减，γ 越接近 1 越慢
  - 广义策略迭代把评估与改进交错，几乎所有 RL 算法都是其近似版本
  - 需要模型、计算量随状态维数指数增长；函数逼近与采样替代了表格动态规划
- 绑定来源 ID：sutton-barto-2018

### 4. 蒙特卡洛、TD 与探索基础（`core.rl.foundations.mc-td`）
- 文件：`src/content/handbook/core/rl/foundations/mc-td.md`
- order：4
- 摘要：无模型条件下用经验样本估计值函数：蒙特卡洛用完整回报平均，无偏但高方差；时序差分 TD(0) 用单步自举，降低方差但引入偏差。n-step 与 TD(λ) 在二者间插值。策略需探索以避免陷入局部最优，常用 ε-greedy、乐观初始化与 UCB；on-policy 与 off-policy 的区分在此建立。
- 必须覆盖的要点：
  - TD(0) 更新 V(s) ← V(s) + α[r + γV(s') − V(s)]，TD 误差即优势/奖励预测误差的估计
  - MC 目标 G_t 无偏、TD 目标自举有偏但方差低；n-step 与资格迹在两者间做偏差-方差权衡
  - ε-greedy 以概率 ε 随机探索；UCB、Thompson 采样与乐观初始化为 bandit 提供有原则的探索
  - on-policy 用当前策略数据、off-policy 用行为策略数据；off-policy 需重要性采样修正分布差异
- 绑定来源 ID：sutton-barto-2018、spinningup-2018

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf
- `cs234-2024` · course · 2024 · Stanford CS234: Reinforcement Learning — Stanford University；课程；RL 基础、值函数与策略梯度讲义 https://web.stanford.edu/class/cs234/
- `spinningup-2018` · course · 2018 · OpenAI Spinning Up in Deep RL — OpenAI；教学文档；策略梯度、PPO、SAC 等算法直觉与实现指南 https://spinningup.openai.com/en/latest/

单元绑定来源：
- `cs234-2024` · course · 2024 · Stanford CS234: Reinforcement Learning — Stanford University；课程；RL 基础、值函数与策略梯度讲义 https://web.stanford.edu/class/cs234/
- `spinningup-2018` · course · 2018 · OpenAI Spinning Up in Deep RL — OpenAI；教学文档；策略梯度、PPO、SAC 等算法直觉与实现指南 https://spinningup.openai.com/en/latest/
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

## 技术演进上下文

- 阶段「问题背景」：序列决策要求在环境模型未知时通过交互与奖励学习策略。监督学习假设样本独立同分布，难以处理延迟奖励、探索与长程后果；把语言生成、多轮对话和工具调用视为决策过程，使强化学习成为优化模型行为的自然框架，并引出奖励设计与采样成本问题。（局限：奖励稀疏或不可微、环境交互昂贵，监督目标与决策目标之间存在结构差异。）
- 阶段「理论基础」：MDP、折扣回报与 Bellman 最优方程给出值函数与策略的递归定义；策略梯度定理把期望回报梯度写成 log 策略分数对优势的加权，KL 正则与信任域提供受约束策略改进的理论基础，重要性采样与偏差—方差权衡则支撑离策略与函数逼近下的算法设计。（局限：理论保证依赖精确值函数与表格/小函数类假设，深度逼近与离策略数据会破坏前提。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 推理能力强化与验证器
- 强化学习工程师（`rl`）：核心阶段 · RL 数学与基础算法
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习
- 数学与 AI 基础理论（`foundations`）：进阶 · 强化学习与多模态基础

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
