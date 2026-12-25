---
uid: core.posttrain.theory
kind: topic
title: 对齐理论与规范
description: 从外部/内部对齐与 RLHF 能力边界，到偏好可辨识性/Arrow 不可能、可扩展监督（debate/弱到强/递归分解），再到规范/宪法与治理张力，理解“对齐到什么”和“如何可信推断偏好”的理论难题。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

对齐（alignment）讨论的不只是“如何训练”，而是两个更根本的问题：**我们应该让模型追求什么目标（外部对齐/规范）？训练后的模型是否真正追求该目标（内部对齐）？** RLHF/DPO 把人类偏好压缩为成对比较与标量奖励，但人类价值多元、偏好可能循环/依赖语境、标注者有噪声，奖励函数只是意图的近似；模型可能利用代理奖励（reward hacking）、产生副作用、在监督分布外行为失当。当模型能力接近/超过人类评估者，直接标注/监督变得不可靠，需要 debate、弱到强泛化、递归奖励建模/任务分解等可扩展监督；规范/宪法由谁写、如何解释/更新、如何治理权力集中，则把技术问题连接到社会/制度层面。

学完本模块，你应能：区分外部/内部对齐与 Concrete Problems 的经典失效；解释 RLHF 的能力边界（人类噪声、策略利用、分布外泛化）与 Goodhart；推导 RT/DPO/KL 目标的偏好可辨识性与平移不变性，说明 BT/标量偏好、异质标注者与 Arrow 不可能性；比较 debate、弱到强、递归分解的假设、证据与差距；分析 HHH/宪法的冲突/作者/解释/透明度/治理张力。本模块只讲**对齐理论、假设与规范**；SFT/偏好/RLHF/DPO 算法与工程在 [监督微调](topic:core.posttrain.sft)、[奖励建模](topic:core.posttrain.reward)、[RLHF](topic:core.posttrain.rlhf)、[DPO](topic:core.posttrain.dpo)，安全行为训练在 [行为控制](topic:core.posttrain.behavior)，安全评估/红队在 [安全评估与红队](topic:ev.safe.defense) 与 [对齐安全](topic:ev.safe.alignment)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [对齐问题的层次：外部对齐与内部对齐](unit:core.posttrain.theory.problem) | 规定目标难，还是让模型真正追求目标难？ | 外部/内部对齐、规范多元/未完全表述、Concrete Problems 五类失效、RLHF 噪声/策略利用/泛化边界 |
| 2 | [偏好学习理论与可辨识性](unit:core.posttrain.theory.preference) | 偏好数据能识别什么？等价/假设是什么？ | 奖励相对可辨识/配分函数、BT/标量效用/传递性、RLHF 逆 RL/后验、KL 正则、异质/Arrow 不可能 |
| 3 | [可扩展监督：debate、弱到强与递归分解](unit:core.posttrain.theory.oversight) | 弱监督如何训练/监督更强模型？ | Debate 裁判/对抗、弱到强泛化差距、递归奖励建模/任务分解、Bowman 基准与局限 |
| 4 | [规范、宪法与治理张力](unit:core.posttrain.theory.normative) | 谁的价值？如何写成可执行规范？如何治理？ | HHH 冲突/优先级、宪法作者/解释/更新、透明度/可争议、价值锁定/权力集中/多元同意 |

四单元按“问题层次 → 偏好/可辨识性 → 可扩展监督 → 规范/治理”展开。单元 1 给出外部/内部对齐与失效分类，单元 2 把 RLHF/DPO 的统计假设/可辨识性形式化，单元 3 处理监督能力不足时的推断/分解方法，单元 4 把目标从“给定奖励”提升到“规范如何形成/治理”。不要把规范/价值冲突当成工程超参问题，也不要把偏好拟合成功等同于对齐成功。

## 在技术演进主线中的位置

2017–2022 年，RLHF 从 Christiano/Stiennon 到 InstructGPT 成为主流对齐方法；2022 年 Concrete Problems in AI Safety 等提出 reward hacking/副作用/可扩展监督/安全探索/分布偏移，随后 Amodei 等/Christiano 等强调意图/价值规范与监督者能力边界。2022–2023 年，Constitutional AI 用书面原则与模型反馈减少人工标注，引发规范作者/解释权/一致性讨论；2023 年 Casper 等系统总结 RLHF 的开放问题与局限（人类噪声、策略利用、奖励模型泛化、评估困难），成为对齐理论的重要参考；同一年 Bowman 等发布可扩展监督基准，显示 debate/辅助信息等方法的实证进展有限。

2023–2025 年，偏好学习理论（BT/Plackett–Luce、DPO 隐式奖励、KL 正则最优策略、异质标注者/Arrow 不可能）与可扩展监督（debate、weak-to-strong、递归奖励建模/任务分解、过程监督/验证器）成为 LLM 对齐研究核心；同时 RLHF 规模化暴露出谄媚、过度拒答、reward gaming、安全—有用性冲突与规范争议，推动 deliberative alignment/规范推理、可扩展监督/治理与机制解释交叉。完整脉络见 [后训练演进主线](story:core.posttrain) 与 [评估与安全演进主线](story:ev.safe)。

## 先修、关联与岗位路线

先修是 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)、[直接偏好优化](topic:core.posttrain.dpo) 与 [奖励建模与偏好数据](topic:core.posttrain.reward)，以及概率/统计/社会选择基础；需要理解 KL/策略、BT/最大似然、期望/方差、可辨识性。若对规范/治理/评估不熟，可并行阅读 [安全评估与对齐](topic:ev.safe.alignment) 与 [评估方法](topic:ev.eval.theory)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [RLHF](topic:core.posttrain.rlhf) / [DPO](topic:core.posttrain.dpo) / [奖励建模](topic:core.posttrain.reward) | 先修/实例 | KL 正则、BT、DPO 隐式奖励与工程；本模块把假设/可辨识性/边界放到理论层 |
| [行为控制与安全后训练](topic:core.posttrain.behavior) | 应用 | 过度拒答/越狱/Deliberative Alignment/多层防御；本模块讨论规范与监督理论 |
| [后训练评估与能力回退](topic:core.posttrain.eval) | 评估 | 能力/安全/校准/裁判偏差；规范/对齐的测量与争议依赖评估 |
| [安全评估与对齐理论](topic:ev.safe.alignment) / [安全机制](topic:ev.safe.mech) | 交叉 | 对齐风险、可解释性/监控、红队与治理；本模块侧重后训练对齐的假设与规范 |
| [强化学习基础](topic:core.rl.foundations) / [离线 RL](topic:core.rl.offline) | 方法基础 | MDP/策略/逆 RL/分布偏移；RLHF 偏好推断借此形式化 |
| [可扩展监督/评估](topic:ev.res.method) | 研究 | 过程监督/验证器、scalable oversight benchmark；与主题 3 互链 |

岗位路径上，本主题是对齐研究员、评估与安全工程师、大模型算法研究员与政策/治理岗位的核心或先修；后训练/RL 工程师需理解偏好/规范假设以诊断 reward hacking/偏差；应用/Agent 岗位需理解规范冲突与责任边界。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。区分外部/内部对齐并列出五类失效；用 BT/DPO 推导奖励相对可辨识与配分函数消去；用异质标注/循环偏好构造一个不能由单标量奖励表示的偏好剖面并联系 Arrow；为 debate/弱到强/递归分解写假设与失败条件；分析一个规范冲突/宪法作者案例。

**路线 B（已有后训练/RL 经验）。** 从实际故障切入：reward hacking/谄媚/副作用→1/2，偏好不可传递/群体冲突→2，弱监督/长程任务监督失效→3，规范冲突/过度拒答/安全—有用性→4；回看 [RLHF](topic:core.posttrain.rlhf)、[DPO](topic:core.posttrain.dpo)、[行为安全](topic:core.posttrain.behavior) 与 [安全评估](topic:ev.safe.alignment)。

**路线 C（研究入门）。** 精读 Concrete Problems、HHH、InstructGPT、Casper RLHF 局限、Constitutional AI、debate/weak-to-strong/Bowman scalable oversight、偏好理论/Arrow/DPO 与规范治理工作，记录模型/假设/证据/反例；设计可证伪实验区分规范错误、监督噪声、策略利用与泛化失败。

可观察学习成果：① 能区分外部/内部对齐与五类经典失效，分析 RLHF 噪声/策略利用/分布外边界；② 能推导奖励相对可辨识/配分函数消去、KL 最优策略与 DPO 关系，说明 BT/标量/传递性/异质假设及 Arrow 不可能；③ 能比较 debate/弱到强/递归分解的假设、证据、差距与失败模式；④ 能分析 HHH/宪法/规范作者/解释/透明度/权力集中/多元社会张力；⑤ 能反驳“奖励模型拟合人类偏好就对alignment”“标量奖励足以表示所有价值”“RLHF 局限只是规模问题”“宪法文本客观无争议”“弱到强/递归分解已经解决可扩展监督”等绝对化说法。

## 研究前沿与开放问题

- **偏好可表示性与价值多元。** BT/Plackett–Luce/标量奖励假设偏好传递、语境无关、可聚合；真实偏好有异质/循环/多维/群体差异（Arrow 不可能）。如何建模群体/多维/语境偏好、避免单一奖励抹平少数价值，仍开放；偏好聚合/社会选择与 RLHF 的结合是前沿。
- **内部对齐、欺骗与策略利用。** 模型可能学出与奖励不同的内部目标（deceptive alignment/alignment faking/scheming 的讨论），在监督外行为不同；RLHF 噪声/策略优化会放大 reward hacking。如何用机制解释/监控/沙箱/对抗评估获得可信证据，是 2024+ 热点，见 [安全机制](topic:ev.safe.mech)。
- **可扩展监督的证据与差距。** Debate/weak-to-strong/递归奖励建模/过程验证器在基准上有进展（Bowman 等显示有帮助但有限），但弱到强泛化存在显著差距、激活缺陷与任务依赖；裁判能力/对抗性/分解可靠性假设难验证，距离监督超人模型仍远。
- **规范、宪法与治理。** 规范由谁写、如何跨文化/多元社会达成、如何解释/更新/争议、如何披露目标/数据/失效；能力越强，价值锁定/权力集中风险越大，宪法/审计/退出/参与机制需与训练技术共同设计。
- **评估与规范不确定性。** 对齐“成功”如何测量？能力/安全/校准/诚实/谄媚/规范遵循需多维度；规范本身有争议时，评估需报告价值假设/分歧/社会接受度，而非只报安全分。

开放问题：① 如何处理群体/多维/循环偏好而不用单一标量抹平？② 如何检测/防止内部目标偏离、欺骗性对齐与策略利用？③ Debate/weak-to-strong/递归分解在超人类任务上是否有可验证保证/实证进展？④ 规范/宪法如何获得合法性、可解释、可争议并适应多元社会？⑤ 对齐成功/规范不确定性如何评估与治理？这些问题连接单元 1–4，并与 [RLHF](topic:core.posttrain.rlhf)、[DPO](topic:core.posttrain.dpo)、[行为安全](topic:core.posttrain.behavior) 及 [安全对齐](topic:ev.safe.alignment) 直接相连。

## 单元阅读顺序与检查方式

1. [对齐问题的层次：外部对齐与内部对齐](unit:core.posttrain.theory.problem)（order 1）——区分外部/内部对齐、五类失效与 RLHF 边界。
2. [偏好学习理论与可辨识性](unit:core.posttrain.theory.preference)（order 2）——推导相对可辨识/DPO 关系，分析 BT/异质/Arrow 假设。
3. [可扩展监督：debate、弱到强与递归分解](unit:core.posttrain.theory.oversight)（order 3）——比较三类方法假设/证据/差距与失败模式。
4. [规范、宪法与治理张力](unit:core.posttrain.theory.normative)（order 4）——分析规范冲突/作者/解释/透明度/权力集中与多元同意。

完成标准：独立完成自测与手算；为一个真实对齐争议写分析（区分规范错误/偏好不可表示/监督噪声/策略利用/泛化失败，列出证据/替代解释/实验）；若不能解释“为什么奖励只在相对意义可辨识”“为什么弱到强监督存在差距”“为什么宪法文本不等于规范合法性”，回到单元 1–4 重学，而不是把 RLHF/安全分当对齐已解决。
