---
uid: core.reasoning.verifier
kind: topic
title: 验证器与自我修正
description: 分析验证器作为选择与早停信号的作用，比较内在自我修正（Self-Refine/Reflexion）与其边界，并讨论 critic 模型、过程验证器与可扩展监督及奖励黑客风险。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

验证器回答问题“这个答案/这一步对不对”，并把分数用于重排、早停、搜索或训练奖励；自我修正则让模型基于反馈改写答案。二者看似接近，关键差别是**反馈从哪里来**：外部验证器（规则、单元测试、独立 critic、人类）提供新信息，模型的内在自我修正只依赖自身已有知识——若模型当初生成错误答案，它能否凭空识别并改正？大量实验显示，无外部反馈时自我修正常收益有限，甚至把正确答案改错；Critic 模型与过程验证器可以引入独立监督，但又受分布偏移、评估偏差与奖励黑客限制。

本模块让读者理解验证器的数学角色（打分、校准、选择阈值）、不同验证器类型与训练/推理用法、内在自我修正的机制与失败边界、critic 模型与可扩展监督的假设与代价。学完应能为给定任务选择验证器/自我修正路线，计算验证器精度/召回与早停阈值对净收益的影响，解释“验证器与生成器共享盲区”“自我修正确认偏误”“critic 过优化”等失效，并设计受控评测。

本模块只讲**验证器与自我修正的信号、算法与边界**；过程/结果监督数据与聚合在 [过程监督与结果监督](topic:core.reasoning.supervision)，搜索/投票/预算在 [测试时扩展与搜索](topic:core.reasoning.search) 与 [Test-Time Scaling](topic:core.reasoning.tts)，推理忠实性与监控在 [推理边界与忠实性](topic:core.reasoning.limits)，可验证奖励 RL 在 [可验证奖励强化学习](topic:core.rl.rlvr)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [验证器作为选择与早停信号](unit:core.reasoning.verifier.reward) | 如何用分数选答案/停搜索？ | 打分函数、校准与阈值、Best-of-N/束搜索/早停、精召与共享盲区、推理型验证器 |
| 2 | [内在自我修正与 Self-Refine/Reflexion](unit:core.reasoning.verifier.intrinsic) | 无外部反馈能否改错？ | 生成—批评—修订循环、Reflexion 记忆、停止规则、计算成本与收益条件 |
| 3 | [内在自我修正的边界](unit:core.reasoning.verifier.limit) | 为什么自我修正常无效/变差？ | 确认偏误、错误检测上限、反馈信息量、正确改错的条件与反例 |
| 4 | [Critic 模型与可扩展监督](unit:core.reasoning.verifier.critic) | 独立 critic 如何训练与校准？ | Critic 数据/训练、过程验证器、弱到强监督、奖励黑客与校准评测 |

四单元按“外部信号用法 → 内在修正机制 → 边界与反例 → 独立 critic/可扩展监督”递进。核心主线是**信息从哪来**：验证器必须提供生成器自身没有的信息；若 critic 与生成器同源同错，重排与修正只在表面变化，甚至放大自信错误。

## 在技术演进主线中的位置

2022 年 Cobbe 等训练结果验证器做 Best-of-N 重排；2023 年 Self-Refine 与 Reflexion 展示模型自反馈/反思记忆的提示式修正，但同期的 “self-correction limits” 研究指出无外部反馈时性能提升有限甚至下降；Let's Verify Step by Step 与 PRM800K 推动过程验证器；2024 年 CriticGPT 等工作用独立 critic 模型帮助发现代码错误，展示可扩展监督的潜力与成本。2025 年推理模型与推理型验证器把验证器从分类器扩展为“生成判断理由”的评审者，但验证器偏差、过优化与可扩展监督仍是争议中心。完整脉络见 [推理与思维链演进主线](story:core.reasoning)。

## 先修、关联与岗位路线

先修是 [思维链与推理提示](topic:core.reasoning.cot)、[概率与统计基础](topic:fnd.math.probability) 与 [过程监督与结果监督](topic:core.reasoning.supervision)；需要理解分类器精确率/召回率、校准、条件独立与序列决策。若对搜索/投票不熟，可先读 [测试时扩展与搜索](topic:core.reasoning.search)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [过程监督与结果监督](topic:core.reasoning.supervision) | 先修 | ORM/PRM 训练数据、标注与聚合；本模块侧重验证器的使用、校准与修正 |
| [测试时扩展与搜索](topic:core.reasoning.search) | 用法 | Best-of-N、树搜索与投票；验证器作为打分/早停函数 |
| [Test-Time Scaling](topic:core.reasoning.tts) | 预算 | 验证器预算与采样/顺序预算分配 |
| [RLHF 的强化学习视角](topic:core.rl.llm-rl) | 训练 | 验证器/奖励如何进入 RL 与过优化风险 |
| [推理边界与忠实性](topic:core.reasoning.limits) | 边界 | 不忠实推理、监控与安全；本模块讨论验证器局限 |

岗位路径上，本主题适合推理/验证器研究、评估与安全岗位；数据岗位需理解验证器训练标签与一致性。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4 阅读。手算一个二分类验证器的精确率、召回率、假阳性/假阴性并推导 Best-of-N 选择准确率；设计一个 Self-Refine 两轮例子，分析何时改对、何时改错；解释 Reflexion 记忆的收益条件；为一个 critic 训练集设计正负样本与偏差检查。

**路线 B（已有推理经验）。** 从失败案例切入：投票重排不涨→单元 1 校准/共享盲区；自我修正改错正确答案→单元 2/3；Critic 高分但真实错误→单元 4 过优化/分布偏移；验证器换任务退化→单元 1/4。检查验证器训练分布、偏置、反馈信息与停止规则。

**路线 C（研究入门）。** 对照 Self-Refine/Reflexion、self-correction 边界研究与 CriticGPT，区分“提示级自反馈”“训练 critic”“过程验证器”的信息来源与成本；设计控制反馈类型（无/自反馈/外部符号/独立 critic）与反馈质量（正确/随机/反向）的实验。

可观察学习成果：① 能写出验证器打分、校准与早停/选择规则，并推导阈值对净收益的影响；② 能描述 Self-Refine/Reflexion 流程并指出其信息与成本边界；③ 能解释无外部反馈时自我修正的确认偏误与错误检测上限；④ 能训练/评估 critic 模型与过程验证器，识别分布偏移与奖励黑客；⑤ 能设计可扩展监督与人类复核方案并报告不确定性。

## 研究前沿与开放问题

- **验证器校准与共享盲区。** 验证器可能过度自信、与生成器共享训练偏差，或在换任务/策略后失效；如何量化验证器独立信息、校准阈值并检测共享盲区，仍缺标准。
- **自我修正何时有效。** 外部工具、检索、代码执行或独立 critic 能提供新信息时修正才有根据；纯自反馈在何种任务/模型规模下仍有收益、如何避免把正确答案改错，需要更严格对照。
- **Critic 与可扩展监督。** 用模型评审模型可扩大监督规模，但 critic 自身偏差、被策略利用与评估困难会累积；弱到强监督、辩论与人类抽检如何组合仍是核心。
- **验证器作为训练奖励。** 将验证器/PRM 用于 RL 会引发过优化与奖励黑客（冗长、格式、看似合理步骤）；如何混合结果验证、KL 约束与过程监控，需理论与实验并进。

开放问题：① 如何测量验证器相对生成器的信息增益？② 自我修正的收益边界由任务、模型还是反馈格式决定？③ 如何训练既准确又校准、抗过优化的 critic？④ 可扩展监督中人类应审核什么、如何保证一致性？这些问题连接 [监督](topic:core.reasoning.supervision)、[搜索](topic:core.reasoning.search)、[TTS](topic:core.reasoning.tts)、[RLVR](topic:core.rl.rlvr) 与 [推理边界](topic:core.reasoning.limits)。

## 单元阅读顺序与检查方式

1. [验证器作为选择与早停信号](unit:core.reasoning.verifier.reward)（order 1）——手算精召/阈值与选择收益，设计早停规则。
2. [内在自我修正与 Self-Refine/Reflexion](unit:core.reasoning.verifier.intrinsic)（order 2）——画出生成—批评—修订循环与停止条件。
3. [内在自我修正的边界](unit:core.reasoning.verifier.limit)（order 3）——构造改错/改对的对照例子并解释信息条件。
4. [Critic 模型与可扩展监督](unit:core.reasoning.verifier.critic)（order 4）——设计 critic 数据、校准评测与人类复核。

完成标准：为一个推理任务设计验证器/自我修正方案，说明反馈信息来自哪里、如何校准、何时停止、如何防止共享盲区与过优化，并给出至少三个失败反例。若不能解释“为什么无外部反馈的自我修正可能变差”，回到单元 2–3 重学。
