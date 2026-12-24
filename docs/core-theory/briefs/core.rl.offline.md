# 写作简报 · 离线 RL 与模仿学习

- 主题 ID：`core.rl.offline`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/offline.md`
- 单元目录：`src/content/handbook/core/rl/offline/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.foundations, core.rl.policy-gradient
- 相关主题：core.posttrain.dpo, core.rl.credit, core.rl.theory, fnd.ml.learning
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

离线 RL 只能使用预先收集的固定轨迹数据，核心困难是分布偏移导致 Q 函数在数据外动作上外推错误。方法分为值保守（BCQ、CQL）、优势加权（AWAC、IQL）、模仿学习（BC、DAgger、GAIL）与序列建模（Decision Transformer）；离线偏好优化与 DPO 也可视为其在 LLM 对齐上的延伸。

## 本模块知识单元（按顺序写独立文件）

### 1. 离线 RL 问题设定与分布偏移（`core.rl.offline.problem`）
- 文件：`src/content/handbook/core/rl/offline/problem.md`
- order：1
- 摘要：离线 RL 从固定数据集 D 学习策略，训练中不能与环境交互。最大化数据中 Q 值会把策略推向未见过的高估动作，产生分布偏移与外推误差；朴素 off-policy RL 往往因贝尔曼备份中的 OOD 动作而发散。解决思路是约束策略贴近行为分布、对 Q 做保守估计，或重新表述为监督学习。
- 必须覆盖的要点：
  - 数据由行为策略 μ 收集，评估与目标策略 π 不一致；π 可能访问数据支撑之外的状态与动作
  - 分布偏移通过 Bellman 备份放大：argmax 会选中 OOD 高估动作，误差随迭代累积
  - 离线评估本身困难，常用 off-policy evaluation、FQE 与模拟器校准
  - 问题在 LLM 上对应固定的偏好/示范日志；在线 RLHF 通过周期采样缓解但仍受分布约束
- 绑定来源 ID：bcq-2018

### 2. 模仿学习：BC、DAgger 与 GAIL（`core.rl.offline.imitation`）
- 文件：`src/content/handbook/core/rl/offline/imitation.md`
- order：2
- 摘要：模仿学习从专家示范学习策略。行为克隆（BC）把策略学习当作监督学习，简单但存在复合误差（compounding error），状态分布稍有偏离就无专家标签；DAgger 在策略访问到的状态上查询专家标签以纠正分布偏移；GAIL 通过判别专家与策略状态-动作分布来学习奖励，把模仿转成对抗式 RL。
- 必须覆盖的要点：
  - BC 最小化专家动作的负对数似然，误差随轨迹长度二次累积，长程任务尤其脆弱
  - DAgger 迭代执行当前策略并由专家标注新状态的动作，在线交互成本高但缓解协变量偏移
  - GAIL 用 GAN 式判别器估计占用测度差异并作为奖励，无需显式专家动作即可匹配行为分布
  - 逆强化学习从示范恢复奖励函数；其与偏好学习共享“行为反映潜在奖励”的假设
- 绑定来源 ID：dagger-2010、gail-2016

### 3. 保守值方法：BCQ、CQL、IQL、AWAC（`core.rl.offline.value`）
- 文件：`src/content/handbook/core/rl/offline/value.md`
- order：3
- 摘要：值保守类方法直接抑制 OOD 动作的值：BCQ 用生成模型把候选动作限制在数据支撑内；CQL 在训练目标中惩罚数据外动作的 Q 值；IQL 避免查询 OOD 动作，用期望分位数回归拟合 V 再取优势；AWAC 通过优势加权回归更新策略，把离线与在线微调衔接。
- 必须覆盖的要点：
  - CQL 在 Bellman 误差外加入 log-sum-exp Q 下压项，让 OOD 动作值低于数据动作值
  - IQL 用 expectile 回归估计 V(s)，再计算优势并用优势加权的行为克隆，不直接对 OOD 动作取 max
  - AWAC 以 A(s,a) 指数权重加权最大似然，优势大的数据动作获得更高梯度
  - 各方法在数据覆盖、保守程度与超参敏感度上不同，需在离线评测与在线微调上同时验证
- 绑定来源 ID：cql-2020、iql-2021

### 4. 序列建模与偏好优化视角（`core.rl.offline.sequence`）
- 文件：`src/content/handbook/core/rl/offline/sequence.md`
- order：4
- 摘要：Decision Transformer 把离线 RL 重写为条件序列建模：以期望回报、状态与动作的 token 序列做监督学习，按目标回报生成动作，绕开值函数外推；另一支是把偏好数据直接当作优化信号（如 DPO 与其离线变体）。序列视角统一了 Transformer 架构与 RL，但对目标回报可达性与分布外拼接敏感。
- 必须覆盖的要点：
  - Decision Transformer 用 return-to-go 条件化自回归策略，训练等同于监督序列建模，无需 TD 学习
  - 其表现高度依赖数据中高回报轨迹的存在与回报条件范围，难以在未见回报上外推
  - DPO 等离线偏好方法是另一类离线优化：以成对比较而非稠密回报学习策略，无需环境交互
  - 离线数据的覆盖度与质量决定上限；“离线 RL 优于 BC”在实践中并非总是成立
- 绑定来源 ID：decision-transformer-2021、dpo-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `offline-rl-tutorial-2020` · survey · 2020 · Offline Reinforcement Learning: Tutorial, Review, and Perspectives on Open Problems — Sergey Levine et al.；综述/预印本；离线 RL 问题与方法的系统梳理 https://arxiv.org/abs/2005.01643
- `cql-2020` · paper · 2020 · Conservative Q-Learning for Offline Reinforcement Learning — Aviral Kumar et al.；同行评议；CQL 原论文 https://arxiv.org/abs/2006.04779
- `decision-transformer-2021` · paper · 2021 · Decision Transformer: Reinforcement Learning via Sequence Modeling — Lili Chen et al.；同行评议；把离线 RL 表述为序列建模 https://arxiv.org/abs/2106.01345

单元绑定来源：
- `bcq-2018` · paper · 2018 · Off-Policy Deep Reinforcement Learning without Exploration — Scott Fujimoto et al.；同行评议；BCQ 原论文 https://arxiv.org/abs/1812.02900
- `cql-2020` · paper · 2020 · Conservative Q-Learning for Offline Reinforcement Learning — Aviral Kumar et al.；同行评议；CQL 原论文 https://arxiv.org/abs/2006.04779
- `dagger-2010` · paper · 2010 · A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning — Stephane Ross et al.；同行评议；DAgger 原论文 https://arxiv.org/abs/1011.0686
- `decision-transformer-2021` · paper · 2021 · Decision Transformer: Reinforcement Learning via Sequence Modeling — Lili Chen et al.；同行评议；把离线 RL 表述为序列建模 https://arxiv.org/abs/2106.01345
- `dpo-2023` · paper · 2023 · Direct Preference Optimization: Your Language Model is Secretly a Reward Model — Rafael Rafailov et al.；同行评议；DPO 原始论文与隐式奖励推导 https://arxiv.org/abs/2305.18290
- `gail-2016` · paper · 2016 · Generative Adversarial Imitation Learning — Jonathan Ho, Stefano Ermon；同行评议；GAIL 原论文 https://arxiv.org/abs/1606.03476
- `iql-2021` · paper · 2021 · Offline Reinforcement Learning with Implicit Q-Learning — Ilya Kostrikov et al.；同行评议；IQL 原论文 https://arxiv.org/abs/2110.06169

## 技术演进上下文

- 阶段「核心瓶颈」：深度 RL 面临高方差梯度、自举偏差、离策略分布偏移和长程信用分配；离线 RL 无法探索且受数据外动作外推误差困扰，函数逼近与自举、离策略结合还会出现 deadly triad。把经典方法直接用于 LLM 时，巨大动作空间、长轨迹和稀疏终端奖励进一步放大这些问题。（局限：方差与不稳定性导致训练崩溃、策略坍缩和评估失真，薄弱调参难以根治。）
- 阶段「方法分化」：方法分成并行路线：学习型奖励模型与可验证 verifier 奖励；结果奖励 ORM 与过程奖励 PRM；在线 PPO/GRPO 与离线 DPO/模仿学习；有 critic 的 PPO 与无 critic 的 GRPO；token 级重要性比与序列级比值（GSPO）。它们在奖励来源、方差控制与工程成本上作出不同假设。（局限：路线间常因数据、预算和评测不一致而难以定论，缺乏统一的统计比较协议。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · 深度 RL 与策略优化家族
- 多模态算法工程师（`multimodal`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
