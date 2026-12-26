# 强化学习工程师职业指南 · 覆盖清单

- 生成日期：2026-12-26
- 规模：9 能力领域 / 20 模块 / 54 项能力 / 89 个知识主题 / 407 个知识单元
- 重要度：必学 31 · 重点 19 · 进阶 1 · 选修 3
- 校验：errors 0 / warnings 0；路径覆盖 89/89
- 说明：本文件由职业指南数据生成，用于逐项核对“能力 → 知识 → 阶段 → 检验 → 面试题”的覆盖。

## 1. 能力覆盖矩阵

| 能力 | 领域 | 分类 | 等级要求 L1–L4 | 阶段 | 知识主题数 | 知识单元数 | 检验任务 | 面试题 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RLE-C01 MDP/POMDP 与序列决策形式化 | 数学基础与问题形式化 | must | 2/3/3/4 | S0 | 3 | 14 | 给定“多轮工具调用”和“整段答案打分”两个任务，写出 MDP 与 bandit 两种建模的状态、动作、奖励位置、轨迹长度与策略输入，并指出哪种估计器的方差更低、偏差来自哪里。 | F01 |
| RLE-C02 回报、折扣、风险与约束目标 | 数学基础与问题形式化 | must | 2/2/3/3 | S0 | 3 | 15 | 给定每回合最大步数、超时截断、成本上限与安全违规惩罚，写出未折扣/折扣回报与约束形式，计算一个短轨迹的回报并指出 bootstrapping 在截断处何时有偏。 | F01 |
| RLE-C03 生成过程映射为 MDP/序列 bandit 与 KL 正则目标 | 数学基础与问题形式化 | must | 2/3/3/4 | S0 | 3 | 12 | 写出 max E_{y~π}[r(x,y) − β KL(π(·|x)‖π_ref(·|x))] 的 token 展开与最优解；说明何时可以只用序列奖励、何时必须用 token 级 KL/优势，以及 β 改变时策略与数据分布如何变化。 | F01, P01, D02 |
| RLE-C04 策略梯度定理、基线/优势与方差 | 数学基础与问题形式化 | must | 2/3/4/4 | S0 | 4 | 20 | 给定一个两动作 bandit 或小 MDP，计算带与不带基线的梯度方差，证明基线不改变期望；解释 log-prob 梯度、reward-to-go、优势与熵正则项各自的作用。 | F02, D01 |
| RLE-C05 离策略修正、重要性采样与 GAE 偏差—方差 | 数学基础与问题形式化 | must | 1/2/3/4 | S0 | 4 | 19 | 手推重要性采样加权后的策略梯度、说明 ESS（有效样本量）和比值方差公式；给出 λ=0/1 的偏差—方差对比，并解释 GAE 在轨迹截断与终止时的处理。 | F03, P05 |
| RLE-C06 PPO/TRPO 目标、信任域与实现细节 | 策略优化算法族 | must | 2/3/4/4 | S1 | 4 | 18 | 手推 PPO 梯度在 ratio 落在裁剪区间外时为零的条件；解释多 epoch 更新为什么会让样本变旧，给出 KL/裁剪比例/熵/长度四类监控指标与阈值判断。 | F04, D03 |
| RLE-C07 KL 控制、裁剪与损失归一化设计空间 | 策略优化算法族 | must | 1/2/3/4 | S1 | 4 | 18 | 写出至少三种聚合方式对同一 batch 的梯度权重，比较短/长回答的权重差异；解释为什么 DAPO 的 clip-higher/解耦裁剪与 Dr. GRPO 的长度/标准差修正会改变稳定性。 | F04, D03, P03 |
| RLE-C08 熵、长度与探索正则的动力学 | 策略优化算法族 | focus | 1/2/3/4 | S1 | 4 | 18 | 给定 reward、KL、entropy、length、pass@k 与重复率曲线，判断是长度偏置、熵坍缩还是奖励作弊；写出一个最小干预实验并说明它如何改变梯度方差或探索。 | P03, S01 |
| RLE-C09 GRPO 组相对优势与无 critic 目标 | 策略优化算法族 | must | 2/3/4/4 | S1 | 4 | 16 | 手推 GRPO 优势与梯度；给定一组全对或全错的奖励说明梯度为何为零，计算组大小与奖励标准差对优势尺度的影响，并提出动态采样/过滤或数据混合方案。 | P02, D04 |
| RLE-C10 GSPO、DAPO、Dr. GRPO 等序列级与去偏变体 | 策略优化算法族 | focus | 1/2/3/4 | S1 | 4 | 18 | 解释 GSPO 序列几何平均比值为什么降低方差又引入长度相关梯度；说明 DAPO 的四个改动分别修复什么问题；判断一个“新变体收益”是否可能来自基线不公平或超参不同。 | P02, D04, FU01 |
| RLE-C11 在线偏好优化与迭代 DPO/自博弈变体 | 策略优化算法族 | focus | 1/2/3/3 | S1 | 4 | 17 | 推导 DPO 损失并指出其假设（BT 偏好、参考策略支撑、离线数据）；解释在线/迭代 DPO 与 self-play 偏好如何改变数据分布，以及为什么离线 DPO 可能过度优化有限偏好集。 | P01, D02 |
| RLE-C12 DQN、双 Q、经验回放与目标网络 | 策略优化算法族 | must | 1/2/3/3 | S1 | 3 | 14 | 手推 DQN 的 TD 损失与目标网络梯度；构造一个 Q 值过估计的例子；解释为什么把离线数据直接喂给 DQN 会分布偏移，并说明与 LLM 值函数的区别。 | F06 |
| RLE-C13 连续控制：DDPG、TD3 与 SAC 与最大熵 | 策略优化算法族 | elective | 1/1/2/2 | S1 | 3 | 13 | 写出 SAC 的 soft Q/V 目标与温度自动调节形式，解释 DDPG 为什么对超参敏感、TD3 的 clipped double Q 如何减少过估计；比较与 PPO 的样本效率。 | F06 |
| RLE-C14 离线 RL、分布偏移与离线策略评估（OPE） | 策略优化算法族 | focus | 1/2/3/4 | S1 | 4 | 20 | 解释为什么在离线数据上最大化 Q 会高估 OOD 动作；比较 CQL 的保守惩罚与 BC 的支撑约束；写 IPS 与双重稳健估计器并说明其方差/偏差与行为策略重叠假设。 | F06, S06, FU02 |
| RLE-C15 规则/测试/ORM/PRM 与可验证奖励设计 | 奖励、验证器与信用分配 | must | 2/3/4/4 | S2 | 4 | 16 | 给定代码任务，写出隐藏测试、可见示例、执行沙箱与奖励函数的设计，指出模型可能如何 hack（硬编码、绕过测试、只满足格式）；给出误判率/覆盖率估计方法。 | F05, S02, SD05 |
| RLE-C16 生成式奖励、rubric 与 LLM-as-a-Judge 校准 | 奖励、验证器与信用分配 | must | 1/2/3/3 | S2 | 4 | 17 | 给出一个会被裁判偏好利用的样例（如更长、更自信、更格式化的错误答案），说明如何用去偏与反例校准；计算裁判与人工一致性/Kappa 或相关系数并解释。 | F05, SD05 |
| RLE-C17 奖励过优化、reward hacking 与验证器审计 | 奖励、验证器与信用分配 | must | 2/3/4/4 | S2 | 4 | 19 | 给定奖励上涨但人工评测下降，列出至少四种失配机制（验证器漏洞、格式/长度捷径、裁判偏差、数据泄漏）并给出区分实验与修复；解释 KL/早停/奖励集成为何只能缓解不能消除过优化。 | F05, D05, S02, FU04 |
| RLE-C18 稀疏奖励与长程信用分配 | 奖励、验证器与信用分配 | must | 1/2/3/4 | S2 | 4 | 19 | 给定 50 步只成功一次的轨迹，计算蒙特卡洛回报与 GAE 的方差/偏差并说明为什么；设计一个分段/回合级奖励与一个过程奖励的对比实验和失败判据。 | P04, S05 |
| RLE-C19 探索策略、内在动机与新颖性 | 奖励、验证器与信用分配 | focus | 1/2/3/3 | S2 | 4 | 16 | 解释无探索时策略为何会锁定在低奖励模式；比较 RND/好奇心与熵正则在稀疏奖励下的作用；设计一个实验区分“探索不足”与“奖励信号太弱”。 | P04 |
| RLE-C20 多轮/回合级信用与过程奖励 | 奖励、验证器与信用分配 | focus | 1/2/3/4 | S2 | 4 | 17 | 给出一个第 3 步关键错误但最终猜对/第 5 步才成功的轨迹，比较结果奖励与过程奖励的梯度归因；设计 step-level PRM 的标注协议与一致性检查。 | P04, S05 |
| RLE-C21 偏好数据、Bradley–Terry 奖励模型与校准 | 奖励、验证器与信用分配 | must | 1/2/3/3 | S2 | 4 | 17 | 写出 BT 损失与奖励差含义；解释奖励模型在训练分布外为何不可靠、如何用集成/惩罚/早停缓解；设计一个长度/位置偏差审计并计算置信区间。 | F05, P01 |
| RLE-C22 环境接口、状态、重置与确定性 | 环境、Rollout 与 RL 数据 | must | 2/3/3/4 | S3 | 4 | 21 | 指出一个有状态环境中并发/重试导致的串状态 bug，并给出接口层面的修复（每 episode 隔离、幂等 reset、显式 seed、状态快照）；说明 nondeterminism 对复现和信用分配的影响。 | SD02 |
| RLE-C23 沙箱、工具与可验证反馈环境 | 环境、Rollout 与 RL 数据 | must | 2/3/4/4 | S3 | 5 | 23 | 列出代码执行沙箱至少五类逃逸/滥用风险（网络、文件、进程、资源、注入）与对应控制；解释工具返回为什么应作为不可信观测进入上下文，以及如何避免环境泄露答案。 | SD02, S03 |
| RLE-C24 任务生成、难度课程与领域随机化 | 环境、Rollout 与 RL 数据 | focus | 1/2/3/4 | S3 | 5 | 21 | 给定“训练集通过率 90% 但新题不涨”，判断是任务单一、难度过低、答案泄漏还是课程失衡；写一个难度/多样性采样方案与 held-out OOD 任务族定义。 | SD02, FU03 |
| RLE-C25 Rollout 采样、on/off-policy 数据与轨迹 schema | 环境、Rollout 与 RL 数据 | must | 2/3/4/4 | S3 | 4 | 20 | 给出一条多轮轨迹，标出可训练 token、mask（工具返回/系统/截断）、优势归属与策略版本；说明异步生成时为什么必须记录采样时的模型版本与 logprob。 | SD01, SD03, S04 |
| RLE-C26 轨迹筛选、回放、数据混合与污染防护 | 环境、Rollout 与 RL 数据 | focus | 1/2/3/3 | S3 | 5 | 24 | 给定一个日志池，设计过滤器与统计：成功率、重复率、长度、来源/模型版本、泄漏检查；解释只保留成功轨迹为何会降低探索与泛化，以及失败/反思样本如何安全使用。 | S03, SD04, SD03 |
| RLE-C27 训练器—rollout 分离与权重同步 | RL 训练系统与扩展 | must | 2/3/4/4 | S4 | 4 | 19 | 比较同步每步权重更新与 N 步一同步的吞吐/局域性；说明权重同步期间在途请求应如何处理；估算 70B 模型参数广播在给定网络下的时间。 | SD03, P05 |
| RLE-C28 异步 RL、策略滞后与离策略修正 | RL 训练系统与扩展 | must | 1/2/3/4 | S4 | 4 | 19 | 画出异步流水线（生成、奖励、入队、训练更新）并用版本号说明一个样本可能落后多少步；推导滞后样本比值的方差/偏差，说明何时应丢弃/降权旧样本。 | P05, S04, SD03 |
| RLE-C29 长尾生成、部分 rollout 与调度 | RL 训练系统与扩展 | focus | 1/2/3/4 | S4 | 4 | 18 | 给定长度分布（P50=2k、P95=16k、P99=32k），估算固定 batch 等待与连续批处理的吞吐差；说明部分 rollout 参与训练时如何分配奖励/优势与 mask。 | S04, SD03 |
| RLE-C30 并行策略、显存与通信优化 | RL 训练系统与扩展 | must | 1/2/3/4 | S4 | 5 | 23 | 对给定模型规模/序列长度/批量/卡型估算训练与 rollout 的显存与吞吐瓶颈；解释 FSDP 全分片与 TP 在 rollout 时的矛盾，以及如何用训练/推理不同并行拓扑解决。 | FU01, SD03 |
| RLE-C31 推理引擎协同与 rollout 吞吐/成本建模 | RL 训练系统与扩展 | must | 1/2/3/4 | S4 | 6 | 28 | 推导生成阶段显存/带宽受限时吞吐与批大小、KV 长度、模型大小、精度的关系；估算“rollout 占 80% 时间”时优化推理吞吐对端到端训练速度的影响。 | P05, SD01, FU01 |
| RLE-C32 低精度、数值稳定与训练—推理一致性 | RL 训练系统与扩展 | focus | 1/2/3/4 | S4 | 4 | 20 | 解释为什么同一模型在推理引擎与训练前向的 logprob 会有差异，差异如何污染 ratio/KL；给出检查方法（同 token 重算、分布分位数、版本对比）与容差策略。 | S04, FU01 |
| RLE-C33 容错、检查点、可观测性与 run 健康 | RL 训练系统与扩展 | must | 1/2/3/4 | S4 | 5 | 25 | 给定一个夜间吞吐下降且奖励尖峰的场景，列出至少三条系统/算法假设并用哪些指标/日志区分；说明检查点应保存哪些状态（模型、优化器、调度器、rollout 队列、数据游标、版本）才能续跑一致。 | S04, SD03 |
| RLE-C34 RL 扩展律、算力预算与 scaling 实验 | RL 训练系统与扩展 | focus | 1/2/3/4 | S4 | 5 | 25 | 给定三组规模实验结果，判断“大模型更适合 RL/长时程收益更高”是否被数据支持；解释 rollout 预算 × 模型大小 × 训练步数的计算分配如何影响结论。 | FU03, SD01 |
| RLE-C35 seen/unseen、OOD 泛化与能力迁移 | 泛化、评估与实验科学 | must | 1/2/3/4 | S5 | 5 | 22 | 给定训练集与若干候选测试集，判定哪些是 seen/近域/远域并说明风险；解释为什么仅换题目数字不算 OOD，为什么 pass@1 涨但 pass@k 降可能意味着多样性损失。 | P06, S01 |
| RLE-C36 pass@k/maj@k、评估统计与置信区间 | 泛化、评估与实验科学 | must | 1/2/3/4 | S5 | 5 | 24 | 手推 pass@k 无偏估计 n 次采样 c 次正确时 1−C(n−c,k)/C(n,k)；给定 p=0.4、N=200 计算 95% CI 与检测 +5% 的样本量；说明为何同一题多次采样不能当独立样本。 | D06, FU06 |
| RLE-C37 评测污染、数据泄漏与任务过拟合 | 泛化、评估与实验科学 | must | 1/2/3/3 | S5 | 5 | 21 | 指出“训练任务来自公开 benchmark 且验证器使用同一测试集”为什么会高估；设计一个可执行的泄漏检查（n-gram/语义近似/答案检索/时间戳）并说明假阳性处理。 | P06, S01, SD04, FU06 |
| RLE-C38 消融、对照、预算匹配与归因 | 泛化、评估与实验科学 | must | 1/2/3/4 | S5 | 5 | 24 | 找出一个对比中至少五个混杂（数据、长度、采样数、KL、长度归一化、工程实现/数值）；给出匹配预算的消融设计并说明如何区分算法收益与调参收益。 | SD04, FU03 |
| RLE-C39 奖励作弊、能力回退与多样性坍缩诊断 | 泛化、评估与实验科学 | focus | 1/2/3/4 | S5 | 5 | 23 | 列出至少四种会导致奖励升但真实能力降的机制及各自的判别信号；解释为什么多样性下降会先影响 pass@k 再影响 pass@1，如何测量输出分布多样性。 | S01, S02, P06 |
| RLE-C40 可复现性、实验台账与报告规范 | 泛化、评估与实验科学 | must | 2/3/3/4 | S5 | 4 | 19 | 给定一次无法复现的训练，列出必须补齐的台账项并解释哪一项最可能导致结果差异（种子、采样引擎版本、验证器版本、数据哈希、数值精度）；写出可复现的最小记录集。 | SD04, FU06, SD03 |
| RLE-C41 多轮 Agentic RL 环境、轨迹与训练循环 | Agentic、多智能体与持续学习 | must | 2/3/4/4 | S6 | 4 | 21 | 画出多轮 Agent RL 的一次 rollout 与训练样本（哪些 token 有 loss、工具观测如何 mask、奖励如何归属）；解释为什么一个最终成败奖励难以归因到哪一轮，以及回合级/过程奖励的取舍。 | SD03, S05, P04 |
| RLE-C42 搜索、代码、计算机操作与工具使用 RL | Agentic、多智能体与持续学习 | must | 1/2/3/4 | S6 | 5 | 21 | 比较“搜索问答、代码修复、浏览器操作”三类任务的奖励延迟、验证器可靠性与环境成本，并说明为什么 same reward 设计不能直接迁移；列出每类至少三个 reward hack 途径。 | SD01, SD05, S03 |
| RLE-C43 长时程、记忆与部分可观测 | Agentic、多智能体与持续学习 | focus | 1/2/3/4 | S6 | 5 | 22 | 给定一个 100 步任务，说明回报折扣/GAE/回合级奖励如何影响早期决策学习；列出记忆写入错误、检索污染与“记错”如何被奖励/评估发现。 | S05, FU03, P04 |
| RLE-C44 多智能体 RL、自博弈与种群训练 | Agentic、多智能体与持续学习 | focus | 1/2/3/4 | S6 | 4 | 17 | 解释自博弈中“对手变强导致旧数据失效”的非平稳性；比较 CTDE 与独立 PPO 的信用分配；说明 league/population 如何保持多样性与防止过拟合单一对手。 | SD06, FU05 |
| RLE-C45 多 Agent 规模扩展、协调与评估 | Agentic、多智能体与持续学习 | focus | 1/2/3/4 | S6 | 5 | 21 | 解释为什么更多 Agent 不必然更好（协调/通信成本、上下文分散、错误放大）；设计一个反事实移除/替换 Agent 的贡献评估与共谋探测。 | SD06, FU05 |
| RLE-C46 持续学习、自训练与经验闭环 | Agentic、多智能体与持续学习 | focus | 1/2/3/4 | S6 | 5 | 22 | 解释只用自生成正确答案训练为什么会收敛到更窄分布；设计一个“旧能力保持 + 新任务提升 + 安全不回退”的三重门禁与数据过滤方案。 | SD06, P06, FU03 |
| RLE-C47 连续控制、机器人学与 sim-to-real | 领域扩展：控制、生成与工业决策 | elective | 1/1/2/2 | S7 | 4 | 17 | 比较在线 PPO、SAC 与离线/模仿学习在样本成本、稳定性、利用离线数据上的取舍；说明域随机化为何能提升迁移也可能降低峰值性能。 | FU05 |
| RLE-C48 博弈、MCTS、基于模型与世界模型的 RL | 领域扩展：控制、生成与工业决策 | advanced | 1/2/2/3 | S7 | 4 | 18 | 解释 MCTS 的四个阶段与 PUCT 的作用；比较 model-free 与 model-based RL 的样本效率/偏差；说明为什么 AlphaZero 依赖完美模拟器与明确规则，而 LLM 世界模型更易出错。 | SD06, FU05 |
| RLE-C49 扩散/视频/多模态生成模型的 RL 微调 | 领域扩展：控制、生成与工业决策 | focus | 1/2/3/4 | S7 | 5 | 21 | 解释为什么把扩散生成写成多步去噪 MDP 后，朴素 token-level PPO 不适用；比较奖励加权回归、DPO 与在线策略梯度的数据需求与稳定性；列出至少三个生成 RL 的奖励 hack 风险。 | FU05 |
| RLE-C50 推荐、定价、运营与约束决策的 bandit/RL | 领域扩展：控制、生成与工业决策 | elective | 1/2/2/3 | S7 | 5 | 25 | 解释日志数据中“只记录被选动作”为什么使简单监督学习有偏；比较 IPS/DR 与在线 bandit 的适用条件；设计一个带约束的探索方案与失败回退。 | FU02, S06 |
| RLE-C51 奖励失配、Goodhart 与规范博弈 | 安全、对齐与治理 | must | 2/2/3/4 | S7 | 4 | 20 | 用一个具体例子说明同一奖励在低优化强度下有效、在高优化强度下被 hack；区分“模型误解目标”与“规范本身错/不完整”；列出至少三项工程缓解与它们各自的局限。 | S02, FU04, D05 |
| RLE-C52 安全探索、约束 MDP 与风险敏感目标 | 安全、对齐与治理 | focus | 1/2/3/4 | S7 | 4 | 20 | 推导带约束目标的拉格朗日形式与乘子更新方向；解释“高平均回报但尾部风险大”的风险度量差异；说明动作屏蔽不是完整安全证明（状态/感知错误仍可导致违规）。 | FU04 |
| RLE-C53 可扩展监督、监控与 AI Control | 安全、对齐与治理 | focus | 1/2/3/4 | S7 | 4 | 18 | 比较 debate 与直接判分在监督强模型时的假设与成本；说明模型学会识别评估/监控后可能的行为（sandbagging/混淆），以及如何用隐藏评估与对照检测。 | FU04 |
| RLE-C54 环境安全、权限、数据许可与 RL 训练审计 | 安全、对齐与治理 | must | 1/2/3/3 | S7 | 5 | 24 | 列出一个 RL 环境中可能导致数据外泄/越权/逃逸的至少五条路径与对应控制；说明哪些风险由工程控制解决、哪些必须由政策/法务/安全团队接受。 | SD02, FU04 |

## 2. 知识主题覆盖矩阵

| 主题 | 主题标题 | 最高重要度 | 关联能力 | 知识单元 | 路径覆盖 |
| --- | --- | --- | --- | --- | --- |
| agt.found.decision | 决策理论、不确定性与风险 | 必学 | RLE-C01, RLE-C02, RLE-C43, RLE-C52 | 5 | 是 |
| agt.found.planning | 任务分解与规划 | 必学 | RLE-C41 | 5 | 是 |
| agt.found.world | 世界模型与环境交互 | 必学 | RLE-C22, RLE-C24, RLE-C43, RLE-C48 | 4 | 是 |
| agt.harness.eval | Harness 评估与可观测性 | 必学 | RLE-C22, RLE-C41 | 7 | 是 |
| agt.harness.tools | 工具定义与函数调用 | 必学 | RLE-C23 | 5 | 是 |
| app.rag.agentic | Agentic RAG | 必学 | RLE-C42 | 4 | 是 |
| core.posttrain.dpo | 直接偏好优化 | 必学 | RLE-C11, RLE-C21, RLE-C49 | 4 | 是 |
| core.posttrain.reward | 奖励建模与偏好数据 | 必学 | RLE-C16, RLE-C17, RLE-C21 | 4 | 是 |
| core.posttrain.rlhf | RLHF 与 RLAIF | 必学 | RLE-C03, RLE-C06, RLE-C09, RLE-C11 | 4 | 是 |
| core.posttrain.theory | 对齐理论与规范 | 必学 | RLE-C51 | 4 | 是 |
| core.pretrain.dedup | 去重、污染与隐私 | 必学 | RLE-C37 | 4 | 是 |
| core.reasoning.limits | 推理边界与忠实性 | 必学 | RLE-C35, RLE-C39 | 4 | 是 |
| core.reasoning.rl | 推理强化学习 | 必学 | RLE-C08, RLE-C10, RLE-C15, RLE-C20, RLE-C35, RLE-C43, RLE-C46 | 4 | 是 |
| core.reasoning.search | 采样、搜索与自洽 | 必学 | RLE-C36, RLE-C42 | 4 | 是 |
| core.reasoning.supervision | 过程监督与结果监督 | 必学 | RLE-C15, RLE-C18, RLE-C20 | 4 | 是 |
| core.reasoning.tools | 程序执行与工具增强推理 | 必学 | RLE-C23, RLE-C42 | 4 | 是 |
| core.reasoning.verifier | 验证器与自我修正 | 必学 | RLE-C15, RLE-C16, RLE-C23, RLE-C42, RLE-C53 | 4 | 是 |
| core.rl.agentic | Agentic RL 与环境 | 必学 | RLE-C18, RLE-C20, RLE-C22, RLE-C23, RLE-C24, RLE-C25, RLE-C26, RLE-C27, RLE-C41, RLE-C42 | 5 | 是 |
| core.rl.algorithms | 经典深度 RL 算法 | 必学 | RLE-C06, RLE-C12, RLE-C13, RLE-C14, RLE-C19, RLE-C44, RLE-C47, RLE-C48 | 4 | 是 |
| core.rl.credit | 信用分配、探索与多轮 RL | 必学 | RLE-C08, RLE-C13, RLE-C18, RLE-C19, RLE-C20, RLE-C24, RLE-C39, RLE-C41, RLE-C43, RLE-C47, RLE-C50, RLE-C52 | 4 | 是 |
| core.rl.foundations | 强化学习基础 | 必学 | RLE-C01, RLE-C02, RLE-C12, RLE-C19 | 4 | 是 |
| core.rl.llm-rl | RLHF 的强化学习视角 | 必学 | RLE-C03, RLE-C05, RLE-C07, RLE-C09, RLE-C21, RLE-C25, RLE-C27, RLE-C28 | 4 | 是 |
| core.rl.offline | 离线 RL 与模仿学习 | 必学 | RLE-C05, RLE-C11, RLE-C14, RLE-C47, RLE-C50 | 5 | 是 |
| core.rl.policy-gradient | 策略梯度与 Actor-Critic | 必学 | RLE-C03, RLE-C04, RLE-C05 | 4 | 是 |
| core.rl.policy-opt | 策略优化算法家族 | 必学 | RLE-C06, RLE-C07, RLE-C09, RLE-C10, RLE-C11, RLE-C28, RLE-C38 | 4 | 是 |
| core.rl.rlvr | 可验证奖励强化学习 | 必学 | RLE-C07, RLE-C08, RLE-C09, RLE-C10, RLE-C15, RLE-C17, RLE-C19, RLE-C26, RLE-C34, RLE-C35, RLE-C37, RLE-C39, RLE-C46, RLE-C49 | 4 | 是 |
| core.rl.theory | RL 理论、方差与稳定性 | 必学 | RLE-C02, RLE-C04, RLE-C05, RLE-C06, RLE-C07, RLE-C08, RLE-C10, RLE-C12, RLE-C14, RLE-C17, RLE-C18, RLE-C25, RLE-C28, RLE-C32, RLE-C34, RLE-C35, RLE-C38, RLE-C39, RLE-C50, RLE-C51, RLE-C52 | 6 | 是 |
| ev.eval.benchmarks | 静态基准与能力测量 | 必学 | RLE-C36 | 5 | 是 |
| ev.eval.dynamic | 动态、自适应与抗污染评估 | 必学 | RLE-C24, RLE-C26, RLE-C35, RLE-C37 | 4 | 是 |
| ev.eval.human | 人评、标注一致性与盲评 | 必学 | RLE-C16 | 4 | 是 |
| ev.eval.judge | LLM-as-a-Judge 与裁判校准 | 必学 | RLE-C16 | 5 | 是 |
| ev.eval.stats | 统计显著性与不确定性 | 必学 | RLE-C21, RLE-C36, RLE-C40, RLE-C50 | 5 | 是 |
| ev.eval.theory | 评估理论、指标与基准设计 | 必学 | RLE-C36 | 5 | 是 |
| ev.res.artifact | 论文、模型卡、数据卡与开源 | 必学 | RLE-C40 | 4 | 是 |
| ev.res.experiment | 对照实验、消融与混杂 | 必学 | RLE-C14, RLE-C38, RLE-C50 | 5 | 是 |
| ev.res.integrity | 元科学、泄漏与科研诚信 | 必学 | RLE-C37 | 4 | 是 |
| ev.res.method | 研究问题、假设与可证伪性 | 必学 | RLE-C38 | 4 | 是 |
| ev.res.repro | 可复现性与实验管理 | 必学 | RLE-C32, RLE-C33, RLE-C37, RLE-C40 | 5 | 是 |
| ev.res.stats | 统计推断与效应量 | 必学 | RLE-C36, RLE-C38 | 5 | 是 |
| ev.safe.agent | Agent 安全与权限滥用 | 必学 | RLE-C23, RLE-C54 | 5 | 是 |
| ev.safe.alignment | 对齐问题与理论 | 必学 | RLE-C17, RLE-C51, RLE-C52 | 5 | 是 |
| ev.safe.attack | 越狱、注入与对抗攻击 | 必学 | RLE-C54 | 4 | 是 |
| ev.safe.defense | 防御、红队与系统卡 | 必学 | RLE-C54 | 5 | 是 |
| ev.safe.governance | 治理、法规与标准 | 必学 | RLE-C54 | 5 | 是 |
| ev.safe.harm | 风险分类与危害 | 必学 | RLE-C51 | 5 | 是 |
| ev.safe.privacy | 隐私、记忆与数据保护 | 必学 | RLE-C54 | 5 | 是 |
| fnd.math.information | 信息论与熵 | 必学 | RLE-C04 | 5 | 是 |
| fnd.math.probability | 概率论与统计推断 | 必学 | RLE-C01, RLE-C04 | 5 | 是 |
| sys.hw.gpu | GPU 架构与性能模型 | 必学 | RLE-C30 | 5 | 是 |
| sys.inf.engine | 推理引擎架构 | 必学 | RLE-C31 | 5 | 是 |
| sys.inf.kv | KV Cache 与自回归解码 | 必学 | RLE-C31 | 4 | 是 |
| sys.inf.reasoning | 推理负载与 Test-Time Scaling 服务 | 必学 | RLE-C29, RLE-C31 | 4 | 是 |
| sys.inf.reliability | 可靠性、容错与多租户 | 必学 | RLE-C33 | 5 | 是 |
| sys.inf.serving | 服务指标、调度与容量 | 必学 | RLE-C31 | 5 | 是 |
| sys.inf.spec | 投机解码与并行解码 | 必学 | RLE-C31 | 5 | 是 |
| sys.train.cluster | 集群调度、容错与检查点 | 必学 | RLE-C29, RLE-C33 | 5 | 是 |
| sys.train.communication | 集合通信与重叠 | 必学 | RLE-C30 | 5 | 是 |
| sys.train.efficiency | 吞吐、MFU 与成本 | 必学 | RLE-C31, RLE-C32, RLE-C33, RLE-C40 | 5 | 是 |
| sys.train.frameworks | 训练框架 | 必学 | RLE-C33 | 5 | 是 |
| sys.train.memory | 显存管理与重计算 | 必学 | RLE-C30 | 4 | 是 |
| sys.train.moe | 混合专家（MoE）训练系统 | 必学 | RLE-C30 | 4 | 是 |
| sys.train.parallel | 并行策略 | 必学 | RLE-C27, RLE-C30 | 5 | 是 |
| sys.train.rl-infra | RL 训练系统与 Rollout | 必学 | RLE-C22, RLE-C25, RLE-C27, RLE-C28, RLE-C29 | 5 | 是 |
| agt.found.limits | 失败模式、可靠性与理论边界 | 重点 | RLE-C43, RLE-C48 | 5 | 是 |
| agt.found.reflection | 反思、自我修正与元认知 | 重点 | RLE-C46 | 5 | 是 |
| agt.multi.coordination | 规划、协商与冲突解决 | 重点 | RLE-C44, RLE-C45 | 4 | 是 |
| agt.multi.emergence | 涌现行为、社会模拟与安全 | 重点 | RLE-C45 | 4 | 是 |
| agt.multi.eval | 多 Agent 评估 | 重点 | RLE-C45 | 4 | 是 |
| agt.multi.evolve | 自我进化与开放式学习 | 重点 | RLE-C44, RLE-C46 | 4 | 是 |
| agt.multi.failure | 通信开销与错误传播 | 重点 | RLE-C45 | 4 | 是 |
| agt.multi.learning | 多 Agent 学习与经验迁移 | 重点 | RLE-C44, RLE-C45 | 5 | 是 |
| core.mm.generation | 扩散、流匹配与生成模型 | 重点 | RLE-C49 | 5 | 是 |
| core.mm.video | 视频理解与生成 | 重点 | RLE-C49 | 4 | 是 |
| core.mm.vlm | 视觉语言模型 | 重点 | RLE-C49 | 4 | 是 |
| core.posttrain.eval | 后训练评估与能力回退 | 重点 | RLE-C39, RLE-C46 | 5 | 是 |
| core.posttrain.sft | 监督微调与指令数据 | 重点 | RLE-C26 | 5 | 是 |
| core.pretrain.mixture | 数据选择、配比与课程 | 重点 | RLE-C24 | 4 | 是 |
| core.pretrain.optim | 训练优化与稳定性 | 重点 | RLE-C34 | 5 | 是 |
| core.pretrain.scaling | Scaling Laws | 重点 | RLE-C34 | 5 | 是 |
| ev.res.scaling | 小规模实验与规模化外推 | 重点 | RLE-C34 | 5 | 是 |
| ev.safe.capability | 危险能力、评估感知与策略行为 | 重点 | RLE-C53 | 4 | 是 |
| ev.safe.control | AI Control：抗颠覆的部署协议 | 重点 | RLE-C53 | 5 | 是 |
| ev.safe.science | 对齐科学与可扩展监督 | 重点 | RLE-C53 | 5 | 是 |
| sys.hw.precision | 低精度数值格式与训练数值 | 重点 | RLE-C32 | 4 | 是 |
| sys.inf.batching | 连续批处理与内存管理 | 重点 | RLE-C29 | 4 | 是 |
| sys.train.data | 数据预处理与加载系统 | 重点 | RLE-C26 | 6 | 是 |
| agt.found.search | 搜索与树搜索 | 进阶 | RLE-C48 | 5 | 是 |
| core.mm.embodied | 具身智能与端侧模型 | 选修 | RLE-C47 | 4 | 是 |
| fnd.ml.optimization | 优化理论 | 选修 | RLE-C13 | 5 | 是 |

## 3. 学习阶段与成果

| 阶段 | 标题 | 能力 | 解释 | 推导 | 分析 | 比较 | 判断 | 门禁 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S0 | RL 问题形式化与估计基础 | RLE-C01, RLE-C02, RLE-C03, RLE-C04, RLE-C05 | 3 | 3 | 2 | 2 | 2 | 2 |
| S1 | 策略优化与离线方法 | RLE-C06, RLE-C07, RLE-C08, RLE-C09, RLE-C10, RLE-C11, RLE-C12, RLE-C13, RLE-C14 | 3 | 3 | 2 | 2 | 2 | 2 |
| S2 | 奖励、验证器与信用分配 | RLE-C15, RLE-C16, RLE-C17, RLE-C18, RLE-C19, RLE-C20, RLE-C21 | 3 | 3 | 2 | 2 | 2 | 2 |
| S3 | 环境、Rollout 与 RL 数据 | RLE-C22, RLE-C23, RLE-C24, RLE-C25, RLE-C26 | 3 | 2 | 2 | 2 | 2 | 2 |
| S4 | RL 训练系统与扩展 | RLE-C27, RLE-C28, RLE-C29, RLE-C30, RLE-C31, RLE-C32, RLE-C33, RLE-C34 | 3 | 2 | 2 | 2 | 2 | 2 |
| S5 | 泛化、评估与实验科学 | RLE-C35, RLE-C36, RLE-C37, RLE-C38, RLE-C39, RLE-C40 | 3 | 2 | 2 | 2 | 2 | 2 |
| S6 | Agentic、多智能体与持续学习 | RLE-C41, RLE-C42, RLE-C43, RLE-C44, RLE-C45, RLE-C46 | 3 | 2 | 2 | 2 | 2 | 2 |
| S7 | 领域扩展与安全治理 | RLE-C47, RLE-C48, RLE-C49, RLE-C50, RLE-C51, RLE-C52, RLE-C53, RLE-C54 | 3 | 2 | 2 | 2 | 2 | 2 |

## 4. 学习路线与面试/前沿

- 路线 5 条：零基础/转岗：从数学与代码到 RL 工程（26–34 周）；ML/深度学习算法背景：快速转向 RL 工程（16–22 周）；后训练/数据/标注运营背景：补 RL 机制与环境系统（18–24 周）；训练/推理 Infra 背景：转向 RL 系统与算法协同（18–24 周）；RL/控制/机器人研究背景：扩展到 LLM、Agent 与 scaling（12–18 周）
- 起点诊断：15 题；综合剧本 6 个。
- 面试题库：36 题；基础题 6 / 原理题 6 / 推导题 6 / 场景分析题 6 / 系统设计题 6 / 深入追问 6。
- 前沿专题：10 个；Agentic RL 与环境规模化（主流）；组相对优化变体与序列级/去偏设计（主流）；异步/解耦 RL 与 rollout 经济学（主流）；奖励/验证器工程与 reward hacking 监控（主流）；RL scaling：规模、时程与算力分配（规模试点）；泛化、多样性与 elicitation 之争（规模试点）；多智能体、自博弈与开放式学习（规模试点）；约束/安全 RL、可扩展监督与 AI Control（规模试点）；持续学习、可塑性与 RL 自训练闭环（观察）；生成式/多模态、控制与工业决策的 RL 扩展（观察）。

## 5. 岗位路径一致性

- 岗位：强化学习工程师（Reinforcement Learning Engineer，rl-engineer）
- 路径：`rl` · 6 个核心阶段 · 核心主题 75 · 进阶主题 15 · 前沿主题 8 · 面试重点 16
- 路径覆盖 98 个主题，先修闭包另有 43 个；职业指南关联主题 89/89 被路径或先修闭包覆盖，全部可解析且已发布。
- 新增知识单元：core.rl.theory.cmdp（约束 MDP 与安全探索）、core.rl.theory.scaling（RL 扩展律与算力分配）、core.rl.agentic.scaling（环境规模化）、core.rl.offline.ope（离线策略评估 OPE）、core.mm.generation.rlft（生成模型 RL 微调），均通过 core 理论严格检查与内容审计。
