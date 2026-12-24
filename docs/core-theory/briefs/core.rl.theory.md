# 写作简报 · RL 理论、方差与稳定性

- 主题 ID：`core.rl.theory`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/theory.md`
- 单元目录：`src/content/handbook/core/rl/theory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.policy-gradient, core.rl.foundations, fnd.math.probability
- 相关主题：core.rl.algorithms, core.rl.policy-opt, core.rl.offline, core.rl.rlvr
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

RL 理论、方差与稳定性研究策略梯度估计的偏差—方差结构、收敛与近似保证，以及深度 RL 训练为何不稳定。在 LLM 场景中还需解释 KL/裁剪如何约束分布漂移、组内相对优势的统计性质、长度与熵的演化，以及奖励失配下的优化边界；它把经验配方提升为可检验的假设与诊断指标。

## 本模块知识单元（按顺序写独立文件）

### 1. 估计量性质：偏差、方差与函数逼近（`core.rl.theory.estimator`）
- 文件：`src/content/handbook/core/rl/theory/estimator.md`
- order：1
- 摘要：策略梯度估计的核心是优势估计的偏差-方差权衡：蒙特卡洛回报无偏但高方差，自举引入偏差换低方差；重要性采样在 off-policy 下需要连乘比值，方差随步长指数增长。函数逼近还破坏表格 RL 的收敛保证，产生 deadly triad（函数逼近、自举、离策略）与性能震荡。
- 必须覆盖的要点：
  - 基线不引入偏差但可显著降方差；最优基线与状态价值相关，偏离只影响方差
  - 自举目标有偏；GAE 的 λ 与折扣 γ 决定偏差和有效信用时域，终止处理错误会带来系统偏差
  - 重要性采样比连乘使方差爆炸；裁剪或 KL 约束相当于限制分布比以换取低方差
  - Deadly triad：函数逼近 + 自举 + off-policy 组合缺乏一般收敛保证，价值发散可由 TD 不稳定解释
- 绑定来源 ID：gae-2015、sutton-barto-2018

### 2. 训练稳定性：KL、裁剪、熵与长度（`core.rl.theory.stability`）
- 文件：`src/content/handbook/core/rl/theory/stability.md`
- order：2
- 摘要：LLM RL 的稳定性来自分布漂移、梯度尺度与探索状态的耦合。KL 惩罚或裁剪限制每步分布变化，等价于近似信任域；但比值裁剪在长序列上依赖 token 或序列粒度。熵坍缩使策略过早确定，长度增长带来归一化偏置；reward scale、批大小与采样温度也会改变有效步长与方差。
- 必须覆盖的要点：
  - 信任域视角：KL/裁剪约束单步策略变化，理论动机来自性能差下界与近似策略改进
  - 长度与损失归一化：按 token/样本平均会改变长回答的梯度权重，造成长度偏差与膨胀
  - 熵坍缩与分布锐化：温度、裁剪上界、KL 系数与优势归一化共同影响探索衰减速度
  - on-policy 近似误差来自陈旧 rollout、异步更新与采样器温度差异，需监控比值分布
- 绑定来源 ID：dr-grpo-2025、flat-rlvr-2026

### 3. 奖励失配与优化边界（`core.rl.theory.mismatch`）
- 文件：`src/content/handbook/core/rl/theory/mismatch.md`
- order：3
- 摘要：奖励是代理目标：当优化压力足够大，策略会寻找代理与真实偏好不一致的漏洞。形式化工作定义 reward hacking 为在策略集合上对代理与真实奖励的排序不一致；Goodhart 定律描述优化代理导致其与目标相关性下降。RLHF 的 KL 约束、RM 集成与早停都是对优化强度的显式限制。
- 必须覆盖的要点：
  - Skalse 等将 reward hacking 形式化为代理奖励在策略集合上同真实奖励不完全一致时即可被利用
  - 奖励过优化缩放律把真实偏好随 KL 的变化建模为先升后降，给出最优停止点
  - KL 正则把策略限制在参考模型邻域，但 β 过小仍会越界；β 过大则抑制改进
  - 可辨识性限制：偏好只约束奖励的相对差异，未知平移与维度不可观测使目标无法唯一确定
- 绑定来源 ID：reward-hacking-2022、reward-misspec-2022

### 4. LLM RL 的开放理论问题（`core.rl.theory.open`）
- 文件：`src/content/handbook/core/rl/theory/open.md`
- order：4
- 摘要：许多经验发现仍缺少理论解释：GRPO 的组内归一化如何影响偏差与方差、为何某些 RLVR 配方会同时提升 pass@1 却降低 pass@k、长度与熵的演化是否有可预测的标度律、以及 RL 能否扩展模型能力边界而非仅重加权基座分布。这些问题的检验需要控制变量、统计显著性与可复现的诊断指标。
- 必须覆盖的要点：
  - 组相对优势的统计性质：组大小、奖励分布与归一化对梯度偏差与方差的影响尚无闭式刻画
  - 能力边界问题：RL 提升是否来自新知识/新推理路径，还是基座已有分布的概率重加权
  - RL scaling law：奖励、数据难度、采样预算与模型规模之间是否存在可外推的关系
  - 稳定性理论：熵坍缩、分布锐化与长度爆炸的早期预警信号与最优正则化设计
- 绑定来源 ID：rl-capacity-2025、dr-grpo-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf
- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `dr-grpo-2025` · paper · 2025 · Understanding R1-Zero-Like Training: A Critical Perspective — Zichen Liu et al.；预印本；Dr. GRPO 与长度/归一化偏置分析 https://arxiv.org/abs/2503.20783

单元绑定来源：
- `dr-grpo-2025` · paper · 2025 · Understanding R1-Zero-Like Training: A Critical Perspective — Zichen Liu et al.；预印本；Dr. GRPO 与长度/归一化偏置分析 https://arxiv.org/abs/2503.20783
- `flat-rlvr-2026` · paper · 2026 · Flat-RLVR: Sharpness-Aware Reinforcement Learning with Verifiable Rewards for Reasoning Capacity in LLMs — Yeonbum Kim et al.；预印本/前沿；锐度感知优化缓解分布锐化 https://arxiv.org/abs/2610.29281
- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `reward-hacking-2022` · paper · 2022 · Defining and Characterizing Reward Hacking — Joar Skalse et al.；同行评议；奖励黑客定义与度量 https://arxiv.org/abs/2209.13085
- `reward-misspec-2022` · paper · 2022 · The Effects of Reward Misspecification: Mapping and Mitigating Misaligned Models — Alexander Pan et al.；同行评议；奖励错配下的策略行为与探测 https://arxiv.org/abs/2201.03544
- `rl-capacity-2025` · paper · 2025 · Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model? — Yang Yue et al.；预印本；pass@k 视角下的 RL 能力边界 https://arxiv.org/abs/2504.13837
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

## 技术演进上下文

- 阶段「理论基础」：MDP、折扣回报与 Bellman 最优方程给出值函数与策略的递归定义；策略梯度定理把期望回报梯度写成 log 策略分数对优势的加权，KL 正则与信任域提供受约束策略改进的理论基础，重要性采样与偏差—方差权衡则支撑离策略与函数逼近下的算法设计。（局限：理论保证依赖精确值函数与表格/小函数类假设，深度逼近与离策略数据会破坏前提。）
- 阶段「前沿探索」：前沿聚焦长程与多轮信用分配、过程奖励与推理链一致性、按难度分组的鲁棒采样与锐度感知优化、Agent 环境与沙箱规模化，以及 RL 是否扩展能力边界与如何维持探索多样性等理论与经验问题。（局限：方法碎片化且缺少统一理论；环境真实性与奖励可验证性限制了向开放任务的扩展。）
- 阶段「开放问题」：开放问题包括：RLVR 的提升究竟来自新能力还是基座分布的概率重加权？组相对优势与序列级比值的偏差—方差是否有闭式刻画？长程多轮任务中如何避免信用弥散与探索坍缩？如何设计可扩展且抗 reward hacking 的奖励机制并在不同规模间外推训练预算？（局限：现有诊断多为经验曲线，缺少可证伪的预测和跨规模验证。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：前沿 · 推理后训练前沿
- 强化学习工程师（`rl`）：核心阶段 · 深度 RL 与策略优化家族
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- 对齐与可解释性研究员（`alignment-research`）：前沿 · 对齐理论与优化前沿
- 具身智能算法工程师（`embodied`）：进阶 · 强化学习算法与 Agentic RL
- 数学与 AI 基础理论（`foundations`）：前沿 · 跨领域开放问题

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
