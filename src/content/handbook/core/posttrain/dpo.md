---
uid: core.posttrain.dpo
kind: topic
title: 直接偏好优化
description: 从 KL 正则 RLHF 到 DPO 的闭式隐式奖励推导，到 IPO/KTO/ORPO/SimPO 变体、在线迭代自博弈与训练细节偏置，理解离线偏好优化能省掉什么、又继承了哪些假设与失效模式。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

直接偏好优化（DPO）的核心发现是：在 KL 正则化的 RLHF 目标下，最优策略与奖励之间存在闭式关系，把奖励用策略/参考策略的对数概率比表示并代入 Bradley–Terry 偏好损失，配分函数在偏好差中消去，于是可以**不训练显式奖励模型、不做在线 RL 采样**，直接在偏好对上优化策略。这使后训练更便宜、更稳定、更易工程化；但推导依赖离线数据分布、参考策略与 BT 假设，实践中会出现似然位移（chosen 与 rejected 的绝对概率都可能下降）、长度偏置、过自信、分布偏移等问题。IPO/KTO/ORPO/SimPO 与在线/迭代/自博弈变体分别尝试修正这些缺陷。

学完本模块，你应能：从 KL 正则目标推导 DPO 损失与梯度；解释参考策略、β 与配分函数消去条件；比较 IPO/KTO/ORPO/SimPO 的动机、目标与应用场景；分析在线/迭代 DPO、OAIF、Self-Rewarding 与 SPO 如何缓解分布偏移及引入新偏差；诊断 β、学习率、reference 更新、似然位移、长度变化与数据质量，并决定何时选 DPO 家族、何时选 PPO/RLVR。本模块只讲**直接偏好优化的推导、变体与实践**；偏好数据/BT 奖励在 [奖励建模与偏好数据](topic:core.posttrain.reward)，PPO/KL 目标在 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)，RL 离线/策略优化基础在 [离线 RL 与模仿学习](topic:core.rl.offline) 与 [策略优化算法家族](topic:core.rl.policy-opt)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [从 KL 正则 RLHF 到 DPO 的闭式推导](unit:core.posttrain.dpo.derivation) | 为什么可以消去奖励模型和在线采样？ | 最优策略 $\\pi^*\\propto\\pi_{\\mathrm{ref}}e^{r/\\beta}$、隐式奖励、BT 代入、DPO 损失/梯度与离线假设 |
| 2 | [损失变体：IPO、KTO、ORPO 与 SimPO](unit:core.posttrain.dpo.family) | DPO 的过自信/成对/参考模型/长度问题如何修？ | IPO 回归式目标、KTO 非成对 utility、ORPO 单阶段 odds-ratio、SimPO 长度归一化+margin |
| 3 | [在线、迭代与自博弈变体](unit:core.posttrain.dpo.variants) | 离线分布偏移如何缓解？会引入哪些新问题？ | 迭代 DPO、OAIF、Self-Rewarding、SPO 自博弈、在线采样成本与自我偏好偏差 |
| 4 | [训练细节、偏置与取舍](unit:core.posttrain.dpo.practice) | β/学习率/reference/数据如何影响结果？ | 似然位移、长度/风格偏置、reference 更新、DPO vs PPO/RLVR 的选型条件与评估 |

四单元按“闭式推导 → 损失家族 → 在线/自博弈扩展 → 实践偏置与选型”组织。单元 1 给出 DPO 成立的数学条件；单元 2 在相同偏好数据上修改模型/目标；单元 3 放松离线假设、引入当前策略采样；单元 4 把这些落回真实训练的诊断与选择。读每个变体都要问：它改变了哪个假设/损失项？代价是显存、采样、额外参考模型还是偏差？

## 在技术演进主线中的位置

2022 年 InstructGPT 的 RLHF 需要 SFT、奖励模型与 PPO 三个模型/阶段，显存高、对超参敏感；2023 年 DPO 论文给出闭式推导，把偏好学习变成类似监督学习的二分类损失，迅速被开源社区采用；随后 IPO（2023）从偏好回归角度处理过拟合，KTO（2024）借鉴前景理论支持非成对二元反馈，ORPO（2024）把 SFT 与偏好优化合并为单阶段且去掉 reference，SimPO（2024）去掉 reference 并用长度归一化+目标 margin。2024 年的 Self-Rewarding、OAIF、SPO 等把 DPO 扩展为迭代/在线/自博弈过程，而 Online DPO/RLHF 继续处理可验证奖励与复杂行为。

2024–2025 年的开源与工业配方常把 DPO 家族与 SFT、拒绝采样、RLVR 组合（如 Tulu 3 报告同时比较 DPO/RLVR/RLHF），并根据任务是否有可验证奖励、是否需要在线探索来选择。争议包括：DPO 是否真正学到偏好还是利用长度/表面特征；似然位移是否损害生成多样性；离线数据与策略分布失配如何量化；DPO 与 PPO/GRPO 在不同模型规模/任务上的胜率是否稳定。完整脉络见 [后训练演进主线](story:core.posttrain)。

## 先修、关联与岗位路线

先修是 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)、[奖励建模与偏好数据](topic:core.posttrain.reward) 与概率/微积分基础；需要熟悉对数似然、sigmoid、KL 与 log-sum-exp。若对离线 RL/保守更新不熟，可并行阅读 [离线 RL 与模仿学习](topic:core.rl.offline)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [RLHF 与 RLAIF](topic:core.posttrain.rlhf) | 先修 | KL 正则目标、PPO、参考策略与在线采样；DPO 是其闭式离线重写 |
| [奖励建模与偏好数据](topic:core.posttrain.reward) | 先修 | BT 损失、偏好采集与过优化；DPO 免显式 RM 但共享 BT 假设 |
| [监督微调与指令数据](topic:core.posttrain.sft) | 先修 | SFT 策略/格式与参考模型来源；ORPO 等把 SFT 与偏好合并 |
| [离线 RL 与模仿学习](topic:core.rl.offline) | 理论 | 离线分布偏移、保守更新、重要性权重；解释 DPO 的 offline 假设 |
| [RLVR](topic:core.rl.rlvr) / [策略优化](topic:core.rl.policy-opt) | 对比/组合 | 可验证奖励与在线探索；DPO 与 PPO/GRPO 的互补与选型 |
| [后训练评估与能力回退](topic:core.posttrain.eval) | 评估 | 胜率、长度/风格偏置、似然位移、多样性与能力回退 |

岗位路径上，本主题是大模型后训练工程师、对齐研究员、RL 工程师与评估岗位的核心或先修知识；应用/Agent 工程师需要理解 DPO 数据的来源与偏置以评估模型行为。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。从 KL 目标手推 DPO 损失与梯度；用 4 条偏好样本手算 DPO/IPO/KTO/SimPO 损失及梯度符号；比较 ORPO 单阶段公式；画出迭代 DPO/OAIF/Self-Rewarding 的数据流与偏差回路；为一次 DPO 训练写监控（隐式奖励、chosen/rejected 似然、长度、熵、KL 到 reference、评测）。

**路线 B（已有后训练经验）。** 从一次 DPO 效果不佳切入：检查偏好数据质量/长度偏置、β/学习率、reference 是否过旧、似然位移、训练/评测长度变化、是否混入污染；再比较 PPO/RLVR/在线采样是否更适合任务；涉及 BT/RM 回看 [奖励建模](topic:core.posttrain.reward)，涉及 KL/PPO 回看 [RLHF](topic:core.posttrain.rlhf)。

**路线 C（研究入门）。** 精读 DPO、IPO、KTO、ORPO、SimPO、Self-Rewarding、SPO/迭代 DPO 原文，记录数据来源、损失、reference/β、模型规模、评测与基线；设计控制实验区分“真实偏好提升”“长度/格式偏置”“似然位移/多样性下降”“在线探索收益”。

可观察学习成果：① 能推导 DPO 闭式关系、损失与梯度，解释配分函数为何消去及离线假设；② 能比较 IPO/KTO/ORPO/SimPO 的改动、适用数据与代价；③ 能分析迭代/在线/自博弈 DPO 的分布刷新、成本与自我偏好/裁判偏差；④ 能诊断 β、reference、似然位移、长度与数据质量问题，说明 DPO vs PPO/RLVR 选型；⑤ 能反驳“DPO 不用奖励模型所以没有偏好假设”“chosen 似然一定上升”“DPO 永远比 RLHF 简单更好”“自奖励没有偏差”等绝对化说法。

## 研究前沿与开放问题

- **离线假设与分布偏移。** DPO 的闭式推导假设偏好来自最优 KL 策略诱导的分布；实际偏好数据常由旧模型/人类/AI 在策略外生成。如何量化覆盖、用在线/迭代采样或混合目标修正，同时保持稳定性/成本可控，仍是开放问题。
- **似然位移与生成质量。** DPO 可能降低 chosen 的绝对似然、增加长度或压缩多样性；IPO/SimPO/ORPO 等用不同 loss 修正，但不同模型/数据下的胜率、长度、校准与多样性权衡缺统一报告。
- **自奖励、AI 反馈与反馈回路。** Self-Rewarding、OAIF 等用模型生成偏好并迭代，扩大规模但可能放大自我偏好、风格/长度偏差与评测污染；如何与人类锚点、可验证奖励和独立评估结合，是 2024+ 核心问题。
- **DPO 与在线 RL/可验证奖励的边界。** 对代码/数学等可验证奖励，RLVR/GRPO/PPO 可在线探索；对有复杂工具/多轮任务，在线 RL 可能更有效但更贵。DPO 家族作为便宜离线基线，何时足够、何时需要在线，需要按任务/规模/预算的决策框架。
- **数据质量、合成偏好与评估。** 偏好对的质量、长度控制、合成数据来源与污染会直接决定 DPO 结果；评测需防止 benchmark 泄漏、长度偏好与“回答更长=更好”的裁判偏差。

开放问题：① DPO 的离线假设在什么数据/策略距离下仍近似成立，如何可检验？② 如何设计既能提升偏好又不造成似然位移/多样性下降的目标？③ 自奖励/合成偏好如何校准与审计？④ DPO 家族与 PPO/RLVR/在线偏好方法的最优组合是什么？⑤ 如何公平评估 DPO 的胜率、长度/格式偏置、校准与能力回退？这些问题连接单元 1–4，并与 [RLHF](topic:core.posttrain.rlhf)、[奖励建模](topic:core.posttrain.reward)、[RLVR](topic:core.rl.rlvr) 及 [后训练评估](topic:core.posttrain.eval) 直接相连。

## 单元阅读顺序与检查方式

1. [从 KL 正则 RLHF 到 DPO 的闭式推导](unit:core.posttrain.dpo.derivation)（order 1）——手推隐式奖励与 DPO 损失/梯度，列出离线/BT 假设。
2. [损失变体：IPO、KTO、ORPO 与 SimPO](unit:core.posttrain.dpo.family)（order 2）——写出各损失并比较其针对的 DPO 缺陷。
3. [在线、迭代与自博弈变体](unit:core.posttrain.dpo.variants)（order 3）——画出迭代 DPO/OAIF/Self-Rewarding/SPO 的数据流与偏差。
4. [训练细节、偏置与取舍](unit:core.posttrain.dpo.practice)（order 4）——诊断 β/reference/似然位移/长度/数据质量，给出 DPO vs PPO/RLVR 选型。

完成标准：独立完成自测与手算；为给定偏好数据写一份 DPO 训练与监控方案，说明参考策略/β、变体选择、长度/似然/多样性监控、评测与回退，并对比 PPO/RLVR 方案；若不能解释“配分函数为何消去”或“为什么 chosen 似然可能下降”，回到单元 1 或 4 重学，而不是只套用公开超参。
