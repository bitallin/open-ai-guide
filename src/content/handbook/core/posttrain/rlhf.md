---
uid: core.posttrain.rlhf
kind: topic
title: RLHF 与 RLAIF
description: 从三阶段流水线与 KL 约束目标，到语言模型上的 PPO 实现、RLAIF/宪法式 AI 反馈和开源工程配方，理解如何用偏好信号改进策略以及奖励利用与训练不稳定的来源。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

监督微调让模型学会模仿示范，奖励建模把偏好压成标量，但如何用这个标量去**改进生成策略**？RLHF（Reinforcement Learning from Human Feedback）把自回归生成视为序列决策问题，用奖励模型评分并加 KL 惩罚约束策略不要偏离参考模型太远，通常以 PPO 等策略梯度方法优化。RLAIF 与宪法式 AI 则用模型反馈替代或补充人类标注，把成本瓶颈转成提示、裁判与规范设计问题。核心张力是：奖励模型只是人类偏好的代理，策略优化会主动寻找它的漏洞；KL、裁剪、价值估计、rollout 同步与数值稳定决定训练能否在“有用”与“不崩坏”之间取得平衡。

学完本模块，你应能：写出 KL 正则 RLHF 目标并推导/解释最优策略形式；描述 SFT→RM→PPO 三阶段的数据流、参考策略与在线采样；解释 token 级 MDP、GAE、value head、奖励/KL 归一化、PPO clip 与多 epoch 更新；分析 RLAIF/宪法式 AI 的流程、偏差与规范局限；诊断熵坍缩、长度漂移、价值失准、奖励 hacking 与能力回退，并解释开源配方（Llama 3、Tulu 3 等）的取舍。本模块只讲**用奖励信号做策略优化**；偏好采集与奖励模型在 [奖励建模与偏好数据](topic:core.posttrain.reward)，DPO 闭式推导在 [直接偏好优化](topic:core.posttrain.dpo)，SFT 在 [监督微调与指令数据](topic:core.posttrain.sft)，RL 基础/策略梯度在 [强化学习基础](topic:core.rl.foundations) 与 [策略梯度](topic:core.rl.policy-gradient)，可验证奖励 RL 在 [RLVR](topic:core.rl.rlvr)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [三阶段流水线与 KL 约束目标](unit:core.posttrain.rlhf.pipeline) | 为什么需要 RM + RL？KL 约束什么？ | SFT→RM→PPO 流水线、KL 正则目标、参考策略、InstructGPT 1.3B vs 175B 证据、采样与数据留出 |
| 2 | [在语言模型上实现 PPO 的细节](unit:core.posttrain.rlhf.ppo) | 生成如何变成 token MDP？PPO 如何落地？ | token 级 MDP、逐 token KL、GAE/优势、value head、共享主干、rollout 同步、归一化/裁剪/预热、熵坍缩 |
| 3 | [RLAIF 与宪法式 AI 反馈](unit:core.posttrain.rlhf.rlaif) | 模型反馈能否替代人工？规范如何生效？ | Constitutional AI 批评-改写与原则比较、RLAIF 实验、裁判偏差/位置/自偏好、规范覆盖与一致性 |
| 4 | [工程实践、稳定性与开源配方](unit:core.posttrain.rlhf.practice) | 实际训练如何稳定、复现与取舍？ | 多奖励加权/安全约束、KL 分位数/长度监控、排障、Llama 3/Tulu 3 配方、显存/吞吐与回滚 |

四单元按“目标/流水线 → 算法实现 → 自动化反馈 → 工程与复现”展开。单元 1 给出优化目标和参考策略约束；单元 2 处理 token 级实现与 PPO 细节；单元 3 替换/扩增偏好来源并引入规范；单元 4 把这些落成可监控、可复现的配方。没有单元 2 的实现意识，会把 KL 当普通正则而忽略逐 token 计入/GAE/价值失准；没有单元 3 的偏差审计，会把模型裁判当客观真值。

## 在技术演进主线中的位置

2017 年 PPO 提出后，2017–2020 年 Christiano/Stiennon 等把人类偏好 RL 用于游戏与摘要；2022 年 InstructGPT 确立 SFT→奖励模型→PPO 的三阶段 RLHF 流水线，并显示 1.3B RLHF 模型在人类偏好上可超过 175B GPT-3，说明对齐可与参数规模部分解耦。Helpful and Harmless Assistant（2022）等工作探索有用/无害多奖励与安全训练；Anthropic 的 Constitutional AI（2022 预印本）让模型依据书面原则批评、改写并生成偏好标签，减少人工标注；RLAIF（2023）系统比较 AI 反馈与人类反馈，显示在摘要等任务上可取得相近表现且一致性/成本有优势。

2024–2025 年，DPO 等直接偏好优化因免除在线 RL 与显式 RM 而流行，但工业界仍保留 RLHF/在线 RL 用于可验证奖励、复杂行为与安全对齐；Llama 3（2024 技术报告）把 SFT、拒绝采样/偏好优化与 RLHF 等阶段组合；Tulu 3（2024 技术报告）公开 DPO/RLVR/RLHF 配方、数据与逐阶段消融；PPO 在语言模型上暴露出显存高、价值/奖励校准、长度漂移与超参敏感等问题，推动 GRPO、在线 DPO、组相对策略优化等变体。完整脉络见 [后训练演进主线](story:core.posttrain)。

## 先修、关联与岗位路线

先修是 [奖励建模与偏好数据](topic:core.posttrain.reward)、[监督微调与指令数据](topic:core.posttrain.sft)，以及概率/优化基础；若对策略梯度/优势估计不熟，建议并行阅读 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient) 与 [策略优化算法家族](topic:core.rl.policy-opt)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [奖励建模与偏好数据](topic:core.posttrain.reward) | 先修 | 奖励模型的训练、偏差与过优化；本模块用其作为优化信号 |
| [监督微调与指令数据](topic:core.posttrain.sft) | 先修 | SFT 策略、模板/EOS 与格式；RL 初始策略与参考模型常来自 SFT |
| [直接偏好优化](topic:core.posttrain.dpo) | 并行 | 闭式偏好目标与离线训练；可作为 RLHF 的便宜替代但假设/数据分布不同 |
| [策略优化算法家族](topic:core.rl.policy-opt) | 跨方向 | PPO/GRPO/GSPO/裁剪变体；本模块侧重语言模型实现与工程 |
| [RL 理论、方差与稳定性](topic:core.rl.theory) | 理论 | 方差、估计器、KL/失配；本模块侧重应用与诊断 |
| [行为控制与安全后训练](topic:core.posttrain.behavior) | 应用 | 拒答、过度拒答、越狱与安全训练；本模块提供优化框架 |
| [后训练评估与能力回退](topic:core.posttrain.eval) | 评估 | 胜率、能力回退、安全与校准；RLHF 的收益/代价需共同报告 |

岗位路径上，本主题是大模型后训练工程师、RL 工程师（RLHF 与可验证奖励）、对齐研究员、评估与安全工程师的核心或先修知识；具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。写出 KL 正则目标并推导最优策略形式；把一个短回答转成 token 级 MDP，手算逐 token 奖励/GAE/优势与 PPO 比率；设计一个宪法式原则比较流程并列出裁判偏差检查；最后为一个 RLHF 训练写监控面板（KL 分位数、长度、奖励、熵、价值误差、能力评测）。

**路线 B（已有后训练/RL 经验）。** 从一次 RLHF 不稳定/奖励上涨但评测下降切入：核对参考策略/KL 系数、奖励归一化、value head/GAE、rollout 同步、clip/epoch、长度与熵、多奖励与安全约束；需要算法细节转 [策略优化算法家族](topic:core.rl.policy-opt)，需要离线替代转 [DPO](topic:core.posttrain.dpo)，需要评估转 [后训练评估](topic:core.posttrain.eval)。

**路线 C（研究入门）。** 精读 InstructGPT、PPO、HHH、Constitutional AI、RLAIF、Llama 3/Tulu 3 等，比较目标（KL 位置/系数）、优化器（PPO/GRPO/DPO）、数据来源（人类/AI/可验证）、模型规模与评测；设计区分“真实对齐提升”“奖励模型非分布内被利用”“KL/超参导致的行为变化”的实验。

可观察学习成果：① 写出 KL 正则 RLHF 目标、最优策略形式并解释参考策略与 β 的作用；② 描述 token MDP、GAE、value head/共享主干、逐 token KL、rollout 与 PPO clip 的实现细节；③ 解释 RLAIF/宪法式 AI 的两阶段流程、证据、裁判偏差与规范局限；④ 能诊断熵坍缩、长度漂移、奖励 hacking、价值失准与能力回退，并说明 KL 监控、早停、多奖励与数据留出；⑤ 能反驳“RLHF 只是把奖励调高”“PPO 的 clip 保证不会崩”“RLAIF 没有偏差”“KL 越大越安全”“开源配方可无条件复现”等绝对化说法。

## 研究前沿与开放问题

- **在线 RL 与离线偏好方法的边界。** DPO 等离线方法简单稳定，但可能与策略分布失配；RLHF/在线 RL 能探索新回答、处理可验证奖励与长程行为，却更贵且不稳定。何时需要在线采样、如何与离线偏好/拒绝采样/SFT 结合，仍无统一答案。
- **PPO 替代与方差控制。** GRPO、组相对优势、RLOO、在线 DPO、KTO 等减少 value network 或 variance 的变体在 2024+ 兴起；它们对 KL 位置、baseline、序列级/ token 级奖励、长回答与推理任务的适用性需要独立复现。
- **RLAIF 与规范治理。** 模型裁判可扩大反馈，但存在位置、长度、自偏好与可操纵性；宪法/原则由谁写、如何审计、跨文化/语言是否一致、合成反馈回路如何避免自我强化，都是开放问题。
- **多目标、安全与能力回退。** 有用性、无害性、诚实性与工具使用可能冲突；多奖励加权/约束、安全门控与过度拒答、RLHF 后能力回退与遗忘需要统一评估。可验证奖励（RLVR）在代码/数学上提供新信号，但覆盖与 reward hacking 风险并存，见 [RLVR](topic:core.rl.rlvr)。
- **工程可复现与样本效率。** RLHF 对超参、参考模型、奖励模型/数据版本与硬件高度敏感；rollout/训练吞吐、显存、KL 调度和随机种子应如何报告，开源配方能否跨规模迁移，仍是实践与科学问题。

开放问题：① 在什么任务/规模下在线 RL 优于 DPO/离线偏好？② 如何设计无偏、低方差的奖励/优势估计与 KL 控制？③ RLAIF/规范反馈的偏差如何度量、校准与审计？④ 多目标安全/有用性如何在不损害通用能力下联合优化？⑤ RLHF/RLVR 的收益如何与数据、SFT 起点和后训练阶段解耦评估？这些问题连接单元 1–4，并与 [奖励建模](topic:core.posttrain.reward)、[DPO](topic:core.posttrain.dpo)、[RL 策略优化](topic:core.rl.policy-opt)、[后训练评估](topic:core.posttrain.eval) 直接相连。

## 单元阅读顺序与检查方式

1. [三阶段流水线与 KL 约束目标](unit:core.posttrain.rlhf.pipeline)（order 1）——写出目标函数与最优策略，说明参考策略/KL/在线采样的作用。
2. [在语言模型上实现 PPO 的细节](unit:core.posttrain.rlhf.ppo)（order 2）——手算 token 级奖励/GAE/PPO ratio，解释 value head、rollout 与稳定化。
3. [RLAIF 与宪法式 AI 反馈](unit:core.posttrain.rlhf.rlaif)（order 3）——设计批评-改写/原则比较流程，列出裁判与规范偏差审计。
4. [工程实践、稳定性与开源配方](unit:core.posttrain.rlhf.practice)（order 4）——写监控/排障/回滚方案，比较 Llama 3/Tulu 3 配方与证据。

完成标准：独立完成自测与手算；为给定模型写一份 RLHF 方案（参考模型、奖励/KL、优化器/超参、rollout、监控、评估、回退）；若不能解释“为什么需要参考策略与 KL”“KL 应该加在 token 奖励还是 loss”“为什么奖励上升可能伴随能力下降”，回到单元 1 或 2 重学，再进入 [行为控制与安全后训练](topic:core.posttrain.behavior)。
