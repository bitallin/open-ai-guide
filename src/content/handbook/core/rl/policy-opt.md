---
uid: core.rl.policy-opt
kind: topic
title: 策略优化算法家族
description: 系统比较面向 LLM 的策略优化配方：GRPO 的组内相对优势与无 critic 目标、裁剪/KL/损失归一化的设计空间、GSPO 序列级比值，以及 DAPO、Dr. GRPO、Flat-RLVR 等变体的偏差—方差—成本取舍。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

当生成被写成 token 级策略后，策略优化就决定“同一批 rollout 如何变成梯度”。PPO 用学习 critic 估计优势、token 级重要性比与裁剪控制步长；GRPO 去掉 critic，用同一提示的一组回答的相对奖励得到优势；DAPO、Dr. GRPO、GSPO、Flat-RLVR 等继续改动采样、裁剪区间、序列/ token 归一化、KL 估计与锐度感知，以应对长思维链、MoE、长尾样本与长度偏置。它们的差别看似只是几个公式，实际会改变梯度权重、方差、长度行为、熵坍缩速度与训练稳定性。

本模块的目标是让读者把 LLM 策略优化拆成清晰的设计维度：**优势来源（critic vs 组内）、重要性比层级（token vs 序列）、裁剪与 KL 方式、损失归一化（token/序列/长度）、采样与课程（动态采样、组大小）、优化器正则（锐度/分布鲁棒）**，并分析每个选择的偏差、方差、显存与吞吐成本。学完应能读懂并推导 GRPO/DAPO/GSPO/Flat-RLVR 目标，解释长度偏置、熵坍缩与方差来源，诊断“奖励涨但推理退化”的现象，并为实验选择合适基线、消融与报告口径。

本模块只讲**LLM 策略优化的目标与配方变体**；LLM MDP、KL 基础目标与 PPO 实现见 [RLHF 的强化学习视角](topic:core.rl.llm-rl)，策略梯度与 GAE 推导见 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)，可验证奖励与训练动力学见 [可验证奖励强化学习](topic:core.rl.rlvr)，经典 PPO/SAC 见 [经典深度 RL 算法](topic:core.rl.algorithms)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [GRPO：组内相对优势与无 critic 目标](unit:core.rl.policy-opt.grpo) | 能否不用 critic？ | 组采样、组内均值/标准差优势、长度归一化、PPO 式剪切与 KL、组大小—方差—成本 |
| 2 | [裁剪、KL 与损失归一化的设计空间](unit:core.rl.policy-opt.clip) | 同一目标为何训崩或长度膨胀？ | clip-higher、k1/k2/k3 KL 估计、无 KL 变体、token/序列/长度归一化偏置 |
| 3 | [序列级比值：GSPO 与 off-policy 稳定性](unit:core.rl.policy-opt.gspo) | token 级比值为何方差爆炸？ | 序列联合概率的几何平均比、序列级剪切、梯度含 $1/L$、MoE 路由切换与异步稳定性 |
| 4 | [DAPO、Dr. GRPO、Flat-RLVR 等改进路线](unit:core.rl.policy-opt.variants) | 如何系统修补 GRPO？ | 解耦裁剪、动态采样、token 级损失、超长奖励整形、去长度/标准差偏置、锐度与分布鲁棒 |

四单元由“基础组相对目标 → 超参/归一化设计 → 序列级重要性比 → 组合变体与正则”递进。学习时应把每个变体映射到设计维度表：它改了什么、目标偏差如何变化、在哪些任务/模型上证据支持、代价是什么，而不是把 DAPO/GSPO 等名称当作无关联技巧堆砌。

## 在技术演进主线中的位置

2022 年 InstructGPT 的 PPO 使用共享主干 critic 与 token 级裁剪；2024 年 [DeepSeekMath](source:deepseekmath-2024) 提出 GRPO，以组内归一化替代 critic，降低显存并适配可验证奖励；2025 年 [DAPO](source:dapo-2025) 公开解耦裁剪、动态采样、token 级损失与超长奖励整形等配方，[Dr. GRPO](source:dr-grpo-2025) 批判性分析长度与标准差归一化偏置，[GSPO](source:gspo-2025) 用序列级几何平均比提升 MoE 与异步 off-policy 稳定性，[Flat-RLVR](source:flat-rlvr-2026) 与 [Group DRO RL](source:group-dro-rl-2026) 则关注锐度与分布鲁棒。以上多为预印本或技术报告，结论依赖模型、数据与实现，不能直接当作普遍定律。完整脉络见 [强化学习演进主线](story:core.rl)。

## 先修、关联与岗位路线

先修是 [RLHF 的强化学习视角](topic:core.rl.llm-rl) 与 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)；需要理解重要性采样、KL 散度、优势估计、梯度裁剪与 Adam 更新。若对可变长度序列的掩码与归一化不熟，可先复习 [Transformer 架构与注意力机制](topic:core.arch.attention)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [RLHF 的强化学习视角](topic:core.rl.llm-rl) | 先修 | LLM MDP、逐 token KL 奖励、PPO/GAE 基础 |
| [可验证奖励强化学习](topic:core.rl.rlvr) | 应用场景 | 规则/测试奖励、长度与熵动力学、能力上限争议 |
| [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient) | 理论 | 策略梯度定理、基线、GAE 与方差缩减 |
| [信用分配与探索](topic:core.rl.credit) | 机制 | token 级信用、多轮与长时域；本模块侧重损失归一化与比值层级 |
| [后训练评估](topic:core.posttrain.eval) | 评估 | 长度、熵、pass@k、回退与消融；本模块提供优化原因的诊断 |

岗位路径上，本主题是后训练/RL 算法工程师、推理模型研究员与训练系统工程师的核心；评估岗位需理解超参/归一化对结论的混杂。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4 阅读。写出 GRPO 目标与组内优势公式，手算一组 4 条回答的均值/标准差与 token 损失权重；比较 PPO token 比值与 GSPO 序列比值的梯度方差；列出 DAPO 四项改动各自针对的失效模式。

**路线 B（已有 RLHF 经验）。** 从一次训练事故切入：长度膨胀→单元 2/4；熵快速坍缩或组奖励全同→单元 1/4；MoE 或异步 rollout 训练发散→单元 3；奖励上升但 pass@k 下降→单元 3/4 与 [RLVR 动力学](topic:core.rl.rlvr)。逐项检查优势归一化、损失归一化、KL 估计、clip-higher、动态采样与超长惩罚。

**路线 C（研究入门）。** 对照 [DAPO](source:dapo-2025)、[Dr. GRPO](source:dr-grpo-2025)、[GSPO](source:gspo-2025) 与 [Flat-RLVR](source:flat-rlvr-2026) 的推导和实验设置，梳理“偏差从何而来、方差如何变化、在哪些设置下可复现”；自行设计控制变量消融，报告种子、长度、熵、KL、奖励与独立留出评测。

可观察学习成果：① 能写出 PPO/GRPO/DAPO/GSPO 的目标差异与优势来源；② 能推导 token/序列/长度归一化对样本梯度的重加权；③ 能解释 k1/k2/k3 KL 估计、clip-higher 与无 KL 变体的偏差—方差取舍；④ 能诊断长度偏置、熵坍缩、MoE 路由切换与异步陈旧度问题；⑤ 能设计包含基线、变量与公平评测的 RL 消融实验。

## 研究前沿与开放问题

- **优势估计的方差与成本。** 组大小增大降低组内方差但增加采样与训练成本；组内奖励全同、长回答与稀疏奖励时优势接近零或噪声大。动态采样、重加权与跨组基线如何在不引入偏差的前提下稳定训练，仍缺统一理论。
- **归一化与长度耦合。** token 级平均、序列级平均、长度惩罚与标准差缩放都会改变“长回答/高奖励样本”的权重；DAPO/Dr. GRPO/GSPO 的修正各有假设，如何在数学上同时保证无偏、长度不变与低方差尚无定论。
- **MoE、异步与 off-policy。** 推理引擎与训练引擎精度/kernel 不同、MoE 路由在更新后切换，使同一序列的 token 概率比方差巨大；序列级比值裁剪、陈旧 rollout 修正与重要性权重截断的稳定性保证仍待研究。
- **锐度、探索与能力边界。** Flat-RLVR、Group DRO 与熵/温度调节试图缓解分布锐化与多样性下降，但“RL 是否扩展基座能力”仍存争议；需要区分训练目标、采样预算、题目分布与评测口径。

开放问题：① 组大小、采样温度与优势标准化如何联合选择？② 序列级与 token 级比值能否统一为有偏—方差最优的估计器？③ 如何在不牺牲推理多样性的前提下防止熵坍缩？④ 各种变体在跨模型、跨数据、跨任务上的可复现增益是什么？这些问题连接 [RLHF 视角](topic:core.rl.llm-rl)、[可验证奖励强化学习](topic:core.rl.rlvr)、[信用分配与探索](topic:core.rl.credit)、[训练系统与 RL Infra](topic:sys.train.rl-infra) 与 [后训练评估](topic:core.posttrain.eval)。

## 单元阅读顺序与检查方式

1. [GRPO：组内相对优势与无 critic 目标](unit:core.rl.policy-opt.grpo)（order 1）——手算组内优势、归一化与 token 级损失。
2. [裁剪、KL 与损失归一化的设计空间](unit:core.rl.policy-opt.clip)（order 2）——比较 k1/k2/k3、clip-higher 与长度归一化偏差。
3. [序列级比值：GSPO 与 off-policy 稳定性](unit:core.rl.policy-opt.gspo)（order 3）——推导序列几何平均比及其梯度，分析 MoE/异步场景。
4. [DAPO、Dr. GRPO、Flat-RLVR 等改进路线](unit:core.rl.policy-opt.variants)（order 4）——把各变体映射到设计维度并设计消融。

完成标准：给定一次 RLVR 训练日志（长度持续上升、熵下降、组奖励趋于相同、MoE 训练偶发发散），能分别提出诊断指标与针对性修复，并说明每项修复的代价与可能副作用；能独立推导 GRPO 与 GSPO 的损失差异。若只会背诵变体名称而不能解释梯度重加权与长度偏置来源，回到单元 1–3 重学。
