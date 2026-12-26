---
uid: core.rl.offline
kind: topic
title: 离线 RL 与模仿学习
description: 从固定数据集的分布偏移出发，梳理离线 RL 的问题设定、模仿学习（BC/DAgger/GAIL）、保守值方法（BCQ/CQL/IQL/AWAC）、序列建模/偏好优化视角，以及 IPS/DR/置信区间的离线策略评估与在线微调风险边界。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

在线 RL 可以反复与环境交互，用探索纠正错误价值估计；离线 RL 只有一份预先收集的固定数据集，训练中不能再查询环境。此时最大化数据中的 Q 值会把策略推向数据未覆盖的高估动作：函数逼近器在外推区随意给值，贝尔曼备份再把误差传回已见状态，形成“分布偏移—外推误差—策略利用—误差放大”的闭环。模仿学习从专家示范学习行为，也面临复合误差、协变量偏移与专家覆盖有限的问题；但离线数据在 LLM 对齐中恰恰是最常见的形态（人类偏好、示范回答、历史日志）。

本模块要让读者建立离线学习的统一视角：区分**值保守、优势加权、策略约束、模仿学习与序列建模**几条路线；理解 BC 的复合误差、DAgger 的交互纠正、GAIL 的对抗逆强化学习；推导 BCQ 的候选支撑、CQL 的保守正则、IQL 的 expectile 回归与 AWAC 的优势加权；理解 Decision Transformer 如何把回报条件化重写为序列监督，以及 DPO 类偏好优化为什么是离线 RL 在 LLM 对齐中的特殊延伸。学完应能为一个固定数据集选择方法、设计离线评估（含 IPS/DR/置信区间/ESS）并识别过度保守、外推漏洞与 OPE 高估。

本模块只讲**固定数据条件下的策略学习与保守/序列化方法**；在线 RL 的 MDP 基础在 [强化学习基础](topic:core.rl.foundations)，策略梯度与 PPO 在 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)，经典深度 RL 算法在 [经典深度 RL 算法](topic:core.rl.algorithms)，离线偏好优化与 DPO 在 [直接偏好优化](topic:core.posttrain.dpo)。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [离线 RL 的问题设定与分布偏移](unit:core.rl.offline.problem) | 为什么离线 RL 会失败？ | 固定数据集、行为策略/目标策略、支持约束、贝尔曼备份 OOD 高估与离线评估（FQE/IS/DR/模拟器） |
| 2 | [模仿学习：BC、DAgger 与 GAIL](unit:core.rl.offline.imitation) | 只有专家示范时怎么学？ | BC 的复合误差界、DAgger 交互纠正、GAIL 逆强化学习与对抗训练、覆盖假设 |
| 3 | [保守值方法：BCQ、CQL、IQL 与 AWAC](unit:core.rl.offline.value) | 如何抑制 OOD 动作价值？ | BCQ 生成候选、CQL 保守正则、IQL expectile/AWR、AWAC 优势加权与在线微调接口 |
| 4 | [序列建模与偏好优化视角](unit:core.rl.offline.sequence) | 能否绕开值函数？ | Decision Transformer 回报条件化、DPO/偏好优化与离线 RL 的联系、序列/值路线对比 |
| 5 | [离线策略评估：IPS、双重稳健与置信区间](unit:core.rl.offline.ope) | 如何只用日志可靠估计目标策略价值？ | IPS/SNIPS/DR、覆盖/无混杂/延迟反馈假设、ESS/权重诊断、置信区间与上线门禁 |

五单元沿“问题与失效 → 模仿学习 → 保守值方法 → 序列与偏好 → 离线策略评估”递进。读者应抓住两条主线：一是**如何处理分布外动作**（限制候选、惩罚 Q、不查询 OOD、改用序列监督）；二是**如何离线评估**（仅看数据内 TD 误差不足以判断策略价值；IPS/DR 也有覆盖/方差/混杂/延迟假设）。这两条主线决定方法选择与实验结论可信度。

## 在技术演进主线中的位置

2018 年前后 BCQ 首先把行为支撑限制引入离线 Q 学习，CQL 则用 log-sum-exp 正则压低 OOD Q 值，IQL 用 expectile 回归绕开对 OOD 动作的 $\max$ 查询，AWAC 把离线 critic 与优势加权行为克隆接到在线微调。模仿学习从 BC 的复合误差分析走到 DAgger 的在线纠正，再到 GAIL 用判别器恢复奖励。2021 年 Decision Transformer 把轨迹改写为“回报—状态—动作”序列，引发值函数与序列建模的路线之争。LLM 时代，离线偏好数据使 DPO 等目标成为离线的隐式奖励优化；RLHF/RLVR 之后的离线变体、拒绝采样与迭代 DPO 又把离线与在线边界重新模糊。与此同时，离线策略评估从 IPS 发展到自归一化/双重稳健、顺序/anytime-valid 推断与延迟反馈诊断，成为推荐/定价/运营等离线决策上线前的必要门禁；但覆盖不足、未观测混杂与 OPE 高估仍常见。完整脉络见 [强化学习演进主线](story:core.rl) 与 [后训练评估](topic:core.posttrain.eval)。

## 先修、关联与岗位路线

先修是 [强化学习基础](topic:core.rl.foundations) 与 [函数逼近与近似动态规划](unit:core.rl.foundations.bellman)；需要理解 Bellman 备份、策略评估、重要性采样与随机优化。若对深度网络回归与分布偏移不熟，可参考 [深度学习训练基础](topic:fnd.dl.training)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [强化学习基础](topic:core.rl.foundations) | 先修 | MDP、Bellman、值/策略迭代与 TD |
| [经典深度 RL 算法](topic:core.rl.algorithms) | 在线算法对照 | DQN/SAC/PPO；本模块把交互替换为固定数据 |
| [直接偏好优化](topic:core.posttrain.dpo) | LLM 延伸 | DPO 的隐式奖励与偏好数据离线优化；本模块侧重 RL 视角 |
| [策略优化与算法变体](topic:core.rl.policy-opt) | 在线配方 | GRPO/DAPO 等；本模块讨论失去在线交互后的偏差 |
| [信用分配与探索](topic:core.rl.credit) | 共享难点 | 长时域、稀疏奖励与 OOD 信用；离线设置放大这些困难 |

岗位路径上，本主题适合 RL 算法、后训练/偏好优化、机器人与推荐系统岗位；评估岗位需理解分布偏移与离线评估陷阱。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4→5 阅读。手算一个两状态一动作的朴素 FQI 例子，观察 OOD 动作 Q 值如何被 $\max$ 选中并继续抬高；推导 BC 的 $T$ 步误差界；写出 CQL 目标与 IQL expectile 目标；解释 Decision Transformer 的输入序列和 DPO 隐式奖励；在一个带日志的上下文 bandit 例子上手算 IPS/SNIPS/DR、权重与 ESS/置信区间。

**路线 B（已有 RL 基础）。** 直接比较单元 3 与 4：给定数据覆盖差、奖励稀疏、动作可生成、是否需要在线微调，分别选择 BCQ/CQL/IQL/AWAC/DT/DPO 并说明风险；为你的离线实验设计 FQE、行为克隆基线与策略熵/OOD Q 差诊断，避免只看训练损失。

**路线 C（研究入门）。** 对照单元 3 的保守机制与单元 4 的序列/偏好目标，结合 [CQL](source:cql-2020)、[IQL](source:iql-2021)、[Decision Transformer](source:decision-transformer-2021) 与偏好优化文献，分析“值保守”“行为约束”“回报条件化”“隐式奖励”各自的理论保证与失效条件。

可观察学习成果：① 能形式化离线 RL 的支持约束与 OOD 高估来源；② 能推导 BC 复合误差并解释 DAgger 与 GAIL 的修正思路；③ 能比较 BCQ、CQL、IQL、AWAC 的目标、代价与适用条件；④ 能解释 DT 与 DPO 如何绕开显式 Q 值及其边界；⑤ 能设计离线评估、基线、诊断指标与在线微调安全协议；⑥ 能推导 IPS/SNIPS/DR、诊断 ESS/覆盖/延迟反馈，给出置信区间与“OPE→小流量→全量”的上线门禁。

## 研究前沿与开放问题

- **离线评估的可靠性。** FQE、重要性采样、双重稳健与模拟器各有偏差/方差与可迁移性问题；离线选择出的策略与在线表现仍可能脱节，如何给出置信区间与可验证下界是核心难题。
- **保守性的自动调节。** $\alpha$、$\tau$ 与候选集大小决定过度保守与不足保守；数据覆盖不均、奖励尺度变化与多模态行为分布下，如何自适应保守程度仍缺稳健方法。
- **大规模动作与序列模型。** LLM 的 token/序列动作空间巨大，显式 log-sum-exp 与 Q 评估昂贵；序列模型、DPO 与隐式奖励提供了替代，但它们是否保留 RL 的探索/时序信用优势仍有争议。
- **离线到在线微调。** AWAC、IQL+在线修正与回放策略如何避免初期策略踩到 critic 误差区、如何设定探索幅度与安全回退，是机器人与 LLM 对齐共同的工程问题。
- **OPE 的统计与延迟反馈。** 低 ESS/重尾权重下的置信区间、anytime-valid/顺序推断、延迟/部分反馈、未观测混杂的敏感性分析；LLM/Agent 日志的策略评估。见[离线策略评估](unit:core.rl.offline.ope)。

开放问题：① 如何对离线策略给出可置信的价值下界并检测数据覆盖不足？② 大动作空间下哪些保守化方法仍可扩展？③ 序列建模与值方法何时可证明等价或互补？④ 离线偏好优化能否避免 reward hacking 与数据外推？⑤ 在低重叠/长时程/非平稳/延迟反馈日志下，如何给出可靠的 OPE 置信区间与数据采集策略？⑥ 未观测混杂下部分识别的边界如何与业务上线阈值结合？这些问题连接 [经典深度 RL](topic:core.rl.algorithms)、[策略优化](topic:core.rl.policy-opt)、[信用分配](topic:core.rl.credit)、[直接偏好优化](topic:core.posttrain.dpo)、[离线策略评估](unit:core.rl.offline.ope) 与 [后训练评估](topic:core.posttrain.eval)。

## 单元阅读顺序与检查方式

1. [离线 RL 的问题设定与分布偏移](unit:core.rl.offline.problem)（order 1）——推导贝尔曼备份的 OOD 高估，设计 FQE/IS 评估。
2. [模仿学习：BC、DAgger 与 GAIL](unit:core.rl.offline.imitation)（order 2）——手算复合误差并比较三种模仿路线。
3. [保守值方法：BCQ、CQL、IQL 与 AWAC](unit:core.rl.offline.value)（order 3）——手算 CQL 正则、IQL expectile 与优势权重。
4. [序列建模与偏好优化视角](unit:core.rl.offline.sequence)（order 4）——写 DT 序列构造与 DPO 目标，比较其与值方法的边界。
5. [离线策略评估：IPS、双重稳健与置信区间](unit:core.rl.offline.ope)（order 5）——手算 IPS/SNIPS/DR/ESS，诊断覆盖/延迟反馈并设计上线门禁。

完成标准：针对固定行为日志设计一套离线学习方案，包含方法选择、基线、OOD 诊断、评估器与风险清单；能解释“为什么低 TD 损失不代表策略好”“为什么 CQL/IQL 不能保证发现数据外的好策略”“为什么 OPE 点估计提升不等于可上线”；能给出 OPE 置信区间/敏感性分析与小流量实验方案。若混淆离线与在线假设或忽略数据覆盖，回到单元 1–3 重学；若把 OPE 当上线保证，回看单元 5。
