# 强化学习工程师岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-30
- 状态：**已完成（10 篇 / 24 章 / 92 页；自动与浏览器验收通过）**
- 依据：`docs/design/34-guide-system.md`、`docs/design/24-rl-career-guide.md`、`src/data/careers/rl-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个概念、连续阅读、少即是多；并用逆向教学设计从专家能力反推课程。

## 1. 逆向教学设计

终局能力：把 RL 原理落成**可扩展、可复现、可验证**的算法与系统。由此反推五层能力：

1. 定义问题：把任务写成 MDP/POMDP 或序列 bandit，明确回报、约束、KL 目标与验收标准；
2. 设计反馈：构造奖励、验证器、偏好模型、过程奖励与多奖励组合，并审计 reward hacking；
3. 做优化：实现并调优 PPO/TRPO、GRPO/GSPO/DAPO/Dr.GRPO、DPO、离线 RL 与 OPE，控制方差、KL、熵与长度；
4. 建系统：环境、轨迹、rollout、解耦与异步训练、权重同步、数值一致性、容错与可观测；
5. 做判断：用统计与泛化评估证明收益，区分 elicitation 与能力增长，诊断失败并把结论写成可复现配方。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 入门 · 岗位认知 | 认识这个岗位；演进、原理与阅读地图 | 5 | 定位与边界 |
| 基础 · 必要的 RL 语言 | 概率、优化与统计；模型、系统与数据 | 8 | 先修 |
| 核心理论 · 决策、优化与奖励 | 决策过程与值函数；策略梯度与信任域；奖励、信用与离线 | 10 | S0–S2 |
| 关键技术 · LLM RL 的算法与配方 | 把语言模型变成 RL 问题；组相对优化与 RLVR；奖励与验证器工程；轨迹、环境与在线训练；Agentic、长时程与多智能体 | 21 | S1–S6 |
| 工程实现 · 从零搭建 RL 训练栈 | 从零实现核心部件；组装与验收 | 9 | S2–S4 |
| 生产实践 · 规模、可靠性与成本 | 系统与性能；实验、评估与生产 | 9 | S4–S5 |
| 高级进阶 · 规模化、泛化与持续学习 | 规模化与泛化；诊断、归因与可复现 | 8 | S5–S6 |
| 专家专题 · 深水区 | 安全、监督与控制；领域扩展；专家判断 | 7 | S6–S7 |
| 研究前沿 · 正在变化的问题 | 前沿专题 | 8 | RF1–RF10 |
| 面试与综合挑战 | 面试体系；综合挑战与成长 | 7 | 全能力 |

## 3. 逐页规格

每页的 `atoms` 同时承担“原子知识关联”和“能力/职业主题/面试题/前沿覆盖”的映射；完整机器可读规格见 `guide-spec.json`。

#### 入门 · 岗位认知

**认识这个岗位**

- `what-is-rl-engineer` · 什么是强化学习工程师 — 强化学习工程师把决策问题写成可优化的目标，用奖励、环境、算法与系统把策略训练成可验证的能力，并用证据证明收益真实存在。
- `a-day-in-rl-engineering` · 强化学习工程师的一天 — 沿着 Meridian Lab 的 Orbit 训练栈与 Mara-R1 的一次 RLVR 任务，看 RL 工程师如何在奖励、环境、训练、评估与系统故障之间做决策。

**演进、原理与阅读地图**

- `rl-engineering-history` · 从 TD-Gammon 到 Agentic RL：技术演进 — 强化学习工程经历了值函数、策略梯度、信任域、离线 RL、RLHF/DPO、RLVR 与 Agentic RL 七次重心迁移，每次都源于上一代方法的瓶颈。
- `rl-first-principles` · 第一性原理：带反馈的分布优化 — RL 的独特之处在于数据由策略自己生成：优化会改变数据分布，奖励只是代理，泛化必须单独度量，这三件事决定了 RL 工程的全部难点。
- `how-to-read-this-book` · 阅读地图、贯穿案例与学习路线 — 全书用 Meridian Lab 的 Orbit RL 栈贯穿十篇内容，从问题形式化走到系统、Agentic RL 与前沿，按顺序阅读即可建立完整的 RL 工程能力。

#### 基础 · 必要的 RL 语言

**概率、优化与统计**

- `probability-and-decision-models` · 概率、条件分布与决策问题 — 策略是条件分布，回报是随机变量，环境是转移分布；把这三件事写成期望，才能读懂后面所有目标函数。
- `optimization-and-function-approximation` · 梯度、函数逼近与优化动力学 — RL 优化的是一个随数据变化的非平稳目标：函数逼近带来偏差，自采数据带来反馈，学习率与批大小决定的是整个分布如何移动。
- `statistics-and-experiment-design` · 估计、置信区间与实验设计 — RL 的收益往往只有几个百分点且方差很大；先定义总体与对照，再谈显著性和样本量，否则一次涨点只是噪声。
- `rl-evaluation-metrics` · 评估指标：成功率、pass@k、胜率与 OPE — 不同指标回答不同问题：成功率看单次能力，pass@k 看搜索上限，胜率看相对偏好，OPE 看离线策略价值；选错指标会把失败藏起来。

**模型、系统与数据**

- `transformer-tokenizer-and-logprobs` · Transformer、分词与对数概率 — LLM 的 RL 在 token 序列上计算对数概率：模板、分词边界、mask 与导出 logprob 的任何不一致，都会把梯度打到错误的位置。
- `training-memory-and-parallelism` · 显存、并行与 RL 的资源账本 — 一次 RL 训练同时持有策略、参考模型、奖励/价值模型与优化器状态；显存、并行与通信预算决定了算法能做到什么规模。
- `inference-and-rollout-basics` · 推理引擎、采样与 rollout — rollout 是 RL 的数据生产线：采样温度、批处理、KV 缓存、前缀缓存与延迟，直接决定轨迹分布和每次更新的成本。
- `rl-data-trajectories-and-environments` · 轨迹数据、环境与可复现基础 — RL 的数据不是静态语料，而是带动作、观测、奖励与版本信息的交互轨迹；环境接口与数据结构决定了这些轨迹能否被复用与审计。

#### 核心理论 · 决策、优化与奖励

**决策过程与值函数**

- `mdps-pomdps-and-objectives` · MDP、POMDP 与目标定义 — MDP 把决策写成状态、动作、转移与奖励；现实问题常是 POMDP 或带约束的 MDP，目标写不清，后面的优化全都会走偏。
- `value-functions-bellman-and-dp` · 值函数、Bellman 方程与动态规划 — 值函数把“未来能拿多少”压缩成当前状态的标量；Bellman 方程把长期回报拆成一步奖励加下一状态价值，是一切值方法与策略迭代的根基。
- `monte-carlo-td-and-dqn` · 蒙特卡洛、TD 与 DQN — 蒙特卡洛用完整回报估计价值，TD 用一步自举换低方差；DQN 把值函数放进神经网络，并用回放与目标网络稳定训练。

**策略梯度与信任域**

- `policy-gradient-and-variance` · 策略梯度、基线与方差 — 策略梯度直接优化动作概率，不需要可微的环境；减去一个不依赖动作的基线能显著降方差而不引入偏差。
- `actor-critic-and-gae` · Actor-Critic、GAE 与偏差—方差 — Critic 用自举估计未来回报，GAE 用 λ 在 TD 与蒙特卡洛之间插值；偏差与方差的取舍决定了策略梯度能否在长时程任务上工作。
- `trust-region-ppo-and-kl` · 信任域、PPO、KL 与重要性比率 — 一步更新太大就会让策略跌出有效区域；TRPO 用约束、PPO 用裁剪、RLHF 用 KL 惩罚，它们约束的是不同的东西。
- `off-policy-correction-and-staleness` · 离策略修正、重要性采样与滞后 — 当数据来自旧策略，梯度必须用重要性比率修正；比率方差随轨迹长度指数增长，截断、token 级比率与滞后控制都是为它服务。

**奖励、信用与离线**

- `reward-design-and-misspecification` · 奖励设计、代理目标与失配 — 奖励是目标的可计算代理，不是目标本身；模型会找到代理与真实目标之间的缝隙，这种失配是 RL 的结构性风险。
- `credit-assignment-and-exploration` · 信用分配、探索与稀疏奖励 — 当奖励只在很久之后出现，算法必须回答“哪一步该被奖励”与“没见过的动作怎么发现”；两者共同决定长时程任务能否学会。
- `offline-rl-and-ope` · 离线 RL、分布偏移与 OPE — 离线 RL 只能从固定日志学习，动作一偏离数据分布，价值估计就会外推失真；OPE 用重要性采样与双重稳健方法给离线策略定价。

#### 关键技术 · LLM RL 的算法与配方

**把语言模型变成 RL 问题**

- `llm-as-bandit-and-token-mdp` · 语言模型：bandit 还是 MDP — 把整段回答看作一个动作就是序列 bandit，把每个 token 看作一步就是 token 级 MDP；两种建模对应不同的信用分配、KL 与实现方式。
- `rlhf-ppo-reward-model-and-kl` · RLHF 管线：偏好、奖励模型与 PPO — 经典 RLHF 先用人评偏好训练奖励模型，再用 PPO 在 KL 约束下优化策略；每一环的偏差都会在优化中被放大。
- `dpo-and-online-preference` · DPO 的推导、家族与在线偏好优化 — DPO 利用 KL 正则最优解的闭式表达，把奖励模型消去，直接在偏好对上优化策略；代价是偏好数据只能来自旧策略。

**组相对优化与 RLVR**

- `grpo-group-relative-advantage` · GRPO：组相对优势与无 Critic 目标 — GRPO 用同一 prompt 的一组回答构造基线，省掉 Critic；方差、零梯度组与奖励尺度问题集中体现在组统计量上。
- `grpo-variants-dapo-gspo` · DAPO、GSPO、Dr. GRPO 与序列级设计 — 组相对方法的主要变体沿着四条轴改进：裁剪范围、采样策略、归一化方式与重要性比率粒度；没有免费午餐，每一项都改变偏差与稳定性。
- `rlvr-verifier-and-reasoning` · RLVR、验证器与推理能力 — RLVR 用规则或程序验证结果，把奖励从“像人”变成“可检验”；它擅长放大已存在的推理路径，却不自动创造新知识。
- `cold-start-long-cot-and-curriculum` · 冷启动、长 CoT 与难度课程 — 从基座直接 RL 往往学不到推理格式；冷启动数据、拒绝采样与动态难度课程，决定 RL 是激发已有能力还是在噪声里空转。
- `length-entropy-and-stability` · 长度、熵、裁剪与稳定性 — RLVR 最常见的异常不是 loss 爆炸，而是长度上涨、熵坍缩与全对/全错批次；稳定训练首先要监控这些动力学。

**奖励与验证器工程**

- `reward-model-calibration-and-overoptimization` · 奖励模型训练、校准与过优化 — 奖励模型输出的是偏好概率的 logit，不是绝对分数；优化越强，代理奖励与真实目标偏离越大，这就是奖励过优化。
- `process-reward-and-generative-judge` · 过程奖励、生成式裁判与 Rubric — 结果奖励稀疏时，过程奖励与生成式裁判提供更细的信用；它们更容易被语言解释绕过，也更需要在独立集上校准。
- `reward-hacking-and-audit` · 奖励作弊的形态、检测与审计 — 任何代理奖励都会被优化到盲区；可靠的 RL 工程把验证器当作会被攻击的软件，用对抗测试、held-out 与审计记录持续找漏洞。
- `multi-reward-and-constrained-objectives` · 多奖励组合、约束与拉格朗日 — 真实任务同时有正确性、格式、安全与成本多个目标；把它们加权成一个标量最省事，也最容易在权重与冲突之间失控。

**轨迹、环境与在线训练**

- `rollout-trajectories-and-data` · Rollout、轨迹 Schema 与数据流 — 一条可训练的 rollout 必须记录 prompt、回答、逐 token logprob、奖励分解、模型版本与采样参数；缺一项，后面的归因与复现就会断链。
- `rl-environments-and-sandboxes` · 环境接口、沙箱与可复现性 — 环境是 RL 的教科书与考官；状态、重置、终止、并发隔离与沙箱权限共同决定训练分布是否可信、实验能否复现。
- `task-generation-curriculum-and-randomization` · 任务生成、课程与领域随机化 — 训练分布不是固定数据集，而是由任务生成器不断产生；难度、覆盖与多样性决定策略学到的是一般能力还是任务捷径。
- `async-rl-weightsync-and-staleness` · 异步 RL、权重同步与滞后控制 — 当 rollout 比训练慢一个数量级，训练器与推理引擎必须解耦；权重同步、部分 rollout、滞后与 off-policy 修正构成新的系统设计空间。
- `trajectory-filtering-replay-and-contamination` · 轨迹筛选、回放与污染防护 — 不是所有 rollout 都值得训练：全对/全错、过长、失败、陈旧与重复的轨迹会稀释信号；训练集与评测集的重叠则会制造虚假进步。

**Agentic、长时程与多智能体**

- `multi-turn-agentic-rl` · 多轮 Agentic RL 与回合级信用 — Agentic RL 的轨迹包含思考、工具调用、观测与多个回合，最终成败只在末尾出现；回合级奖励、mask 与优势归属决定了模型学到什么。
- `search-code-and-computer-use-rl` · 搜索、代码与计算机操作任务的 RL — 搜索、代码与 GUI 任务有各自的验证器、环境成本与奖励设计；它们共享多轮结构，却在可验证性、时程与反馈密度上差异很大。
- `long-horizon-memory-and-pomdp` · 长时程、记忆与部分可观测 — 长时程任务的难点不只是步数多：观测不完整、状态不可重置、记忆需要学习，都会让信用分配与环境保真度成为瓶颈。
- `multi-agent-self-play-and-population` · 多智能体、自博弈与种群训练 — 多智能体训练面对非平稳环境：对手也在学习；自博弈、种群与联盟训练用多样性对抗策略退化，也带来评估与共谋风险。

#### 工程实现 · 从零搭建 RL 训练栈

**从零实现核心部件**

- `build-reinforce-and-gae` · 从零实现 REINFORCE、基线与 GAE — 用 150 行代码在 CartPole 上实现 REINFORCE、带基线与 GAE，亲手验证基线无偏、方差下降与 λ 的偏差—方差权衡。
- `build-dqn-and-replay` · 从零实现 DQN、回放与目标网络 — 在一个小型网格世界中实现 DQN，逐项加入经验回放、目标网络与 Double DQN，观察每个组件对收敛的影响。
- `build-ppo-and-trust-region` · 从零实现 PPO — 在连续控制与离散控制任务上实现 PPO：重要性比率、裁剪、优势归一化、多个 epoch 与 KL 监控，一项都省不得。
- `build-grpo-rlvr-loop` · 从零搭建 GRPO + RLVR 训练循环 — 用一个小型可验证任务从零拼出 GRPO：prompt 采样、组内 rollout、验证器打分、组相对优势、token 级损失与监控。
- `build-reward-model-and-verifier` · 从零训练奖励模型与验证器 — 用偏好数据训练 Bradley–Terry 奖励模型，并为一个可验证任务写验证器；两者都要有独立的校准集与对抗样本。
- `build-offline-rl-and-ope` · 从零实现离线 RL 与 OPE — 在固定日志上实现行为克隆、保守 Q 学习与 IPS/双重稳健评估，观察外推误差与支持度限制如何决定离线结果。
- `build-agentic-rl-env-and-rollout` · 从零搭建 Agentic 环境与轨迹收集 — 用最小工具集搭建一个可重置的环境，收集带工具调用与观测的多轮轨迹，并记录足以复现的元数据。

**组装与验收**

- `build-distributed-rl-architecture` · 组装分布式 RL 训练系统 — 把 rollout worker、训练 worker、奖励服务与权重同步拼成一个系统，先在单机多卡上验证同步、队列与失败恢复。
- `build-eval-and-run-health-harness` · 搭建评估、台账与 run 健康面板 — 训练跑起来只是开始：固定评估协议、实验台账、关键指标与告警阈值，才能让结论可复现、问题可追溯。

#### 生产实践 · 规模、可靠性与成本

**系统与性能**

- `distributed-rl-architecture-and-scheduling` · 解耦式 RL 架构、调度与放置 — 大规模 RL 的瓶颈常在资源编排：训练、rollout、奖励、环境各自需要不同硬件与弹性，放置与调度决定了利用率。
- `memory-parallelism-and-numerics` · 并行、显存、低精度与数值一致性 — RL 同时跑训练与推理，两个栈的精度、内核与并行方式不同；logprob 不一致会把正确轨迹标成离策略，进而破坏更新。
- `rollout-throughput-and-cost-modeling` · Rollout 吞吐、长尾与成本建模 — rollout 成本由长度分布、批处理、KV 缓存与长尾决定；把吞吐、端到端延迟与单位样本成本写进模型，才能做容量规划。
- `reliability-checkpointing-and-observability` · 容错、检查点、静默失败与可观测性 — 大规模 RL 的失败很少是崩溃，更多是静默变慢、logprob 漂移、奖励服务超时或轨迹缺失；可观测性与恢复设计是训练的一部分。

**实验、评估与生产**

- `experiment-design-and-attribution` · 消融、对照、预算匹配与归因 — 一次改动带来涨点，不代表是这次改动带来的：预算匹配、控制变量与因子设计，才能把收益归因到算法、数据或系统。
- `generalization-and-ood-evaluation` · 泛化、OOD 评估与 elicitation — 训练集通过率提高不等于能力变强；held-out、近域与远域任务、pass@k 与多样性，共同回答 RL 学到的是可迁移能力还是任务拟合。
- `contamination-and-dynamic-evaluation` · 污染、泄漏与动态评测 — RL 环境与训练任务可能出现在评测集里；静态基准会随优化饱和，动态、私有与持续更新的评测是保持信号可信的前提。
- `statistics-for-rl-experiments` · pass@k、置信区间与样本量 — 做 RL 决策需要的不只是均值：pass@k 的无偏估计、配对检验、功效分析与序贯监控，决定你能否在有限预算下说“有效”。
- `production-feedback-and-continual-improvement` · 上线差距、A/B 与数据飞轮 — 训练成功率与线上成功率之间的差距，通常来自分布、工具、延迟与用户行为；上线评估、根因分层与数据回流才构成闭环。

#### 高级进阶 · 规模化、泛化与持续学习

**规模化与泛化**

- `rl-scaling-laws-and-compute-allocation` · RL 扩展律、时程与算力分配 — RL 的收益随模型规模、任务时程与采样预算如何变化，决定了算力应投给更大的模型、更长的轨迹还是更多的 rollout。
- `rl-scaling-experiments` · RL scaling 实验设计与外推 — 从小规模实验外推到前沿规模，前提是实验覆盖了正确的变量与区间；学习率、批量、时程与数据分布的交互常让外推失效。
- `generalization-elicitation-and-diversity` · 能力激发还是能力增长 — RL 可能只是把基座已有的能力采样出来，也可能真正扩展能力边界；区分两者需要 held-out、OOD 与多样性证据。
- `continual-learning-plasticity-and-self-training` · 持续学习、可塑性与自训练 — 模型在多轮 RL 与自训练后会遗忘、失去可塑性或放大自身偏差；经验回放、蒸馏、正则与能力评估共同维持长期健康。

**诊断、归因与可复现**

- `reward-overoptimization-diagnosis` · 奖励过优化：代理与真实奖励的差距 — 优化越强，策略越会找到奖励模型的盲区；代理奖励上涨而真实质量下降，是 RL 训练中最常见也最隐蔽的失败。
- `training-failure-forensics` · 训练失败取证：从症状到根因 — 熵坍缩、长度膨胀、全对全错、比率漂移与数值异常各有特征信号；按症状到机制的顺序排查，比盲目调参更快。
- `reproducibility-and-recipe-transfer` · 可复现性、配方迁移与台账 — 一份 RL 配方包含数据、环境、奖励、算法、系统与评估六个版本；配方迁移到新模型或新任务时，变量必须逐项对齐。
- `capacity-cost-and-cluster-economics` · 容量、成本与集群经济学 — RL 训练贵在采样、长尾与环境并发；容量规划要把 GPU 小时、沙箱并发、存储与人力一并算进去，才能决定能跑多少实验。

#### 专家专题 · 深水区

**安全、监督与控制**

- `safety-constrained-rl` · 约束 MDP、安全探索与风险敏感目标 — 安全不是事后过滤：约束 MDP、拉格朗日乘子、安全探索与 CVaR 等风险度量，把“不能怎样”直接写进目标。
- `scalable-oversight-and-ai-control` · 可扩展监督、弱到强与 AI Control — 当模型能力超过监督者，如何可靠地获得信号与防止颠覆？debate、弱到强、监控与重采样提供了一组可组合的协议。
- `training-audit-env-security-and-governance` · 训练审计、环境权限与治理 — RL 环境往往拥有真实工具与数据权限；审计日志、最小权限、数据许可与发布门禁，决定了 RL 训练是否可控可追责。

**领域扩展**

- `rl-for-generative-and-multimodal-models` · 扩散、视频与多模态生成的 RL 微调 — 生成模型的 RL 不是选 token，而是优化去噪轨迹或连续表示；奖励加权、DPO 式目标与策略梯度需要重新推导。
- `rl-for-control-robotics-and-games` · 连续控制、机器人 sim-to-real 与博弈 — 连续控制需要处理动作相关性、样本效率与仿真—现实差距；搜索与世界模型则把规划与学习结合起来。
- `rl-for-industry-decisions` · 推荐、定价与工业决策中的 bandit/RL — 工业决策常是带延迟反馈、约束与反事实的序列决策；bandit、离线 RL 与 OPE 是主力工具，保守与线上验证是关键。

**专家判断**

- `expert-tradeoffs-and-architecture-judgment` · 专家判断：算法、系统与风险的取舍 — 专家不是知道更多算法，而是能在预算、时程、数据与风险之间做出可解释的取舍，并知道哪个假设最可能先坏。

#### 研究前沿 · 正在变化的问题

**前沿专题**

- `frontier-map` · 前沿地图：十个正在变化的问题 — 十个前沿专题覆盖 Agentic RL、组相对优化、异步系统、奖励审计、scaling、泛化、多智能体、安全、持续学习与领域扩展，并标注成熟度。
- `frontier-agentic-rl-and-environments` · 前沿一：Agentic RL 与环境规模化 — 把 RL 从单轮答案扩展到多轮工具与真实任务，瓶颈从算法转向环境数量、保真度、验证器与训练稳定性。
- `frontier-group-relative-and-sequence-level` · 前沿二：组相对变体与序列级设计 — GRPO 之后的改进集中在比率粒度、裁剪、归一化与采样策略；它们之间的交互仍在被系统研究。
- `frontier-async-rl-and-rollout-economics` · 前沿三：异步 RL 与 rollout 经济学 — 解耦、异步与部分 rollout 提升了吞吐，也引入滞后、数值不一致与训练—推理差异；经济学模型决定系统设计。
- `frontier-reward-verifier-and-hacking` · 前沿四：奖励、验证器与 reward hacking — 可验证奖励正在从数学/代码扩展到工具、搜索与开放式任务；验证器本身需要监控、对抗测试与版本管理。
- `frontier-rl-scaling-and-generalization` · 前沿五：RL scaling、泛化与多样性 — RL 是否能扩展能力、如何从小规模外推、为什么 pass@1 上升而多样性下降，是当前最具争议也最影响路线选择的问题。
- `frontier-multi-agent-open-ended-and-continual` · 前沿六：多智能体、开放学习与持续学习 — 多智能体协作、自博弈与自训练闭环展示了开放式学习的可能，也带来非平稳、共谋、遗忘与安全漂移。
- `frontier-safety-oversight-and-domain-extensions` · 前沿七：安全 RL、监督与领域扩展 — 约束 RL、可扩展监督与 AI Control 正在进入训练回路；同时 RL 正扩展到扩散、视频、机器人与工业决策。

#### 面试与综合挑战

**面试体系**

- `interview-map` · 强化学习工程师面试地图与评分逻辑 — RL 工程师面试考察五层能力：概念、推导、故障分析、系统设计与研究判断；每层对应不同的准备方式。
- `interview-foundations-and-derivations` · 基础与推导题：策略梯度到 GRPO — 推导题考察的是能否从定义走到结论并说明假设；策略梯度、GAE、PPO、GRPO、DPO 与 pass@k 是最常见的六个推导。
- `interview-principles-and-scenarios` · 原理与故障题：从 KL 到 reward hacking — 原理题问机制，故障题问诊断；能够从症状出发给出检查顺序、修复方案与回归验证，比背结论更有说服力。
- `interview-system-design` · 系统设计题：RLVR、环境与异步架构 — 系统设计题从需求到容量、从组件到故障逐一展开；RLVR 训练系统、环境平台与异步 RL 架构是三类高频题。
- `interview-followups-and-communication` · 追问、跨领域迁移与沟通 — 追问考察边界感与诚实：知道什么不知道、能说出假设与验证方式，比给出绝对答案更能赢得信任。

**综合挑战与成长**

- `capstone-challenges` · 六个综合挑战：从奖励审计到异步 RL — 六个贯穿式挑战把全书能力串起来：奖励与验证器审计、RLVR 复现、Agentic RL 环境、异步系统、评估实验与领域迁移。
- `career-growth` · 能力阶梯、作品集与职业成长 — 从 L1 起步到 L4 专家，成长体现在能定义问题、做出可解释的取舍、建立可复用的系统与培养他人，而不只是会更多算法。
