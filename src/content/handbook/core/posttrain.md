---
uid: core.posttrain
kind: branch
title: 后训练与对齐
description: 从指令微调、偏好/奖励建模、RLHF/RLAIF 与 DPO，到参数高效微调/蒸馏、对齐理论、行为安全与后训练评估，理解如何把预训练基座塑造成有用、可控且有边界的助手并测量其代价。
reviewed: "2026-12-24"
status: published
---

## 这个方向回答什么问题

预训练模型学到的是语料上的下一词分布，不是“遵循指令、按人类偏好回答、拒绝有害请求、诚实表达不确定”的助手。后训练（post-training）把这些外部要求变成训练信号：指令示范（SFT）、成对偏好与奖励模型（RM）、策略优化（RLHF/RLAIF）、直接偏好优化（DPO 家族）、参数高效适配/蒸馏，以及安全行为训练。每一步都在改变模型的行为分布，也会带来新问题：奖励模型只是代理，过度优化会 reward hacking；SFT 数据可能放大模板/记忆；RL 可能损失通用能力或过度拒答；对齐的“正确目标”本身存在规范争议。

本方向的核心问题是：**如何用有限、带噪、可能是模型生成或人类标注的数据，把基座塑造成有用、无害、诚实且可评估的助手，同时保持能力与可复现性？** 学完后，你应能解释 SFT/RM/RLHF/DPO 的目标与数据流；写出 KL 正则、BT 偏好、DPO 隐式奖励与 PPO/GAE 的关键公式；诊断奖励过优化、长度/格式偏置、似然位移、能力回退与过度拒答；设计多阶段配方、偏好/安全数据与评估协议；比较全参、LoRA/QLoRA、蒸馏与在线 RL 的成本/收益；并对规范/监督的理论争议保持证据分级。

## 知识树：八个主题的分工

本方向现有 8 个主题、32 个知识单元：

1. [监督微调与指令数据](topic:core.posttrain.sft)——SFT 条件目标/响应掩码/模板接口、人工/模板/合成指令数据、FLAN 与 LIMA 规模质量之争、学习率/epoch/packing/截断与多阶段衔接。
2. [奖励建模与偏好数据](topic:core.posttrain.reward)——成对偏好采集/位置偏置/一致性、Bradley–Terry/Plackett–Luce 损失、奖励模型结构/集成/偏置、奖励过优化与 Goodhart。
3. [RLHF 与 RLAIF](topic:core.posttrain.rlhf)——SFT→RM→PPO 流水线与 KL 正则、token 级 MDP/GAE/value head、Constitutional AI/RLAIF、工程稳定与开源配方。
4. [直接偏好优化](topic:core.posttrain.dpo)——KL 正则到 DPO 闭式推导、IPO/KTO/ORPO/SimPO 变体、在线/迭代/自博弈、似然位移/长度/β/reference 与实践取舍。
5. [参数高效微调与蒸馏](topic:core.posttrain.peft)——LoRA 低秩机制/参数、QLoRA NF4/双重量化/分页优化器显存、温度 KD/序列/CoT/合成监督、方法选择/多适配器/代价。
6. [对齐理论与规范](topic:core.posttrain.theory)——外部/内部对齐、偏好可辨识性与 BT 假设、可扩展监督（debate/弱到强/递归分解）、规范/宪法与治理张力。
7. [行为控制与安全后训练](topic:core.posttrain.behavior)——安全对齐数据/流程、过度拒答与安全—有用性边界、越狱机制/对抗韧性、推理式安全/可控干预。
8. [后训练评估与能力回退](topic:core.posttrain.eval)——能力/指令/安全/校准维度、对齐税/灾难性遗忘、人评/LLM-as-Judge/基准、实验协议与配方消融。

八个主题按“数据与目标（1–4）→ 训练手段（5）→ 理论与安全（6–7）→ 测量（8）”排列。唯一归属：SFT 数据/目标在 1，偏好数据/RM 在 2，PPO/KL/RLAIF 在 3，DPO 推导/变体在 4，LoRA/QLoRA/蒸馏在 5，规范性/可扩展监督在 6，拒答/越狱/安全训练在 7，评估协议/回退在 8；安全/效用/规范交叉处只链接与比较。

## 技术演进：从 SFT 到多阶段偏好与安全配方

2019–2022 年，FLAN 多任务指令模板与 InstructGPT 的 SFT→RM→PPO 三阶段确立指令跟随与 RLHF 范式；Helpful and Harmless Assistant 探索有用/无害多奖励，Constitutional AI 与 RLAIF 用模型反馈/书面原则降低标注成本；LIMA 的约 1000 条精选示范与“表层对齐假说”引发规模—质量争论。2023 年 DPO 用闭式推导消去显式奖励模型与在线采样，迅速成为开源默认；IPO/KTO/ORPO/SimPO 等修正过自信、参考模型、成对数据与长度偏置；Self-Rewarding/SPO/迭代 DPO 等把偏好学习扩展为在线/自博弈循环。

2024–2025 年，配方趋于多阶段：持续/中段训练 → SFT → 偏好优化（DPO/RLHF）→ 可验证奖励 RL（代码/数学）→ 安全微调；Llama 3、Tulu 3、Qwen/Gemma 等技术报告公开更多数据组合、KL/超参、消融与逐阶段评估。QLoRA/LoRA 与蒸馏让低成本适配和合成监督普及，也带来量化误差、教师偏差与多适配器治理；安全侧关注过度拒答、越狱鲁棒性、推理式安全与能力回退。对齐理论/规范从“偏好可表示”扩展到可扩展监督、规范不确定性与治理。完整脉络见 [后训练演进主线](story:core.posttrain)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [预训练目标](topic:core.pretrain.objective)、[数据来源与分布](topic:core.pretrain.sources)、[Transformer 块](topic:core.arch.block)、[概率论](topic:fnd.math.probability) 与 [神经网络与反向传播](topic:fnd.dl.neural)；偏好/RL 部分还需 [强化学习基础](topic:core.rl.foundations) 与 [策略梯度](topic:core.rl.policy-gradient)。主题/单元页自动列出完整先修。

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [预训练与数据](topic:core.pretrain.objective) | 先修 | 基座能力、数据/目标/缩放；后训练不能凭空创造预训练缺失知识 |
| [Transformer 与架构](topic:core.arch.block) / [MoE](topic:core.arch.moe) | 结构先修 | 模型结构/参数/显存；LoRA/QLoRA/RL 训练需架构与显存知识 |
| [强化学习与大模型 RL](topic:core.rl.foundations) | 方法先修/交叉 | MDP/策略梯度/KL/方差与 RLVR/agentic RL；后训练侧重偏好/安全与配方 |
| [Tokenization 与嵌入](topic:core.token.embedding) | 接口 | 特殊 token/模板/输出头/嵌入绑定；模板与 EOS 是后训练格式契约 |
| [评估与安全](topic:ev.eval.theory) / [机制解释](topic:ev.safe.mech) | 评估 | 基准/人评/红队/可解释性与安全；后训练评估侧重阶段能力/回退与配方消融 |
| [推理系统](topic:sys.inf.kv) | 部署 | 量化/推理延迟/部署多适配器；训练量化与推理量化目标不同 |

岗位路径上，本方向是**大模型后训练工程师**、**强化学习工程师**、**对齐研究员**、**大模型评估与安全工程师**、**多模态算法工程师**（VLM 指令微调）、**Agent 工程师**的核心或先修；数据/预训练/推理岗位也需理解后训练数据/评测/成本。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 SFT → 2 奖励建模 → 3 RLHF → 4 DPO → 5 PEFT/蒸馏 → 6 对齐理论 → 7 行为安全 → 8 后训练评估。每读完一个模块，为一个给定基座设计后训练方案：数据来源/配比、目标/损失、参考模型/KL/β、显存/算力、监控、安全与评测；并做手算（条件 NLL/mask、BT 损失、RLHF 目标、DPO 梯度、LoRA/QLoRA 显存、KD 温度、回退指标）。

**路线 B（已有微调/RL 经验）。** 从实际故障切入：奖励涨但真实质量降→2/4，DPO 长度/似然异常→4，在线 RL 不稳定→3，显存/LoRA 效果差→5，过度拒答/越狱→7，能力回退/评测失真→8，偏好/规范假设→2/6。对照 [预训练](topic:core.pretrain.objective) 与 [RL 基础](topic:core.rl.foundations) 补齐先修。

**路线 C（研究入门）。** 完成 A 后精读 SFT/偏好/RLHF/DPO/PEFT/安全/评估代表论文与技术报告，记录数据来源/规模、损失/超参、模型规模、基线、评测与偏差；设计控制实验区分“真实偏好/能力提升”“长度/格式/裁判偏置”“奖励黑客/似然位移”“数据污染/泄漏”，并对规范/可扩展监督保持证据分级。

可观察学习成果：① **目标/推导**：写出 SFT 条件 NLL、BT 损失与平移自由度、KL 正则 RLHF 最优策略、DPO 闭式/梯度、PPO/GAE 与 KD 温度损失；② **数据/配方**：设计指令、偏好、安全与合成数据，处理去重/去污染/版权/许可与多阶段配比；③ **训练诊断**：解释奖励过优化、长度/格式偏置、似然位移、熵坍缩、价值失准与能力回退，设计监控/早停/回滚；④ **效率/部署**：计算 LoRA/QLoRA/全参/蒸馏的显存/参数/质量取舍与多适配器治理；⑤ **评估/规范**：设计能力/指令/安全/校准评估与 LLM-as-Judge 偏差控制，识别规范不确定性与可扩展监督争议。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：8 主题 32 单元通过 `requires/related` 与单元 `order` 连接；主题页给单元分工，本页给方向综合与路线。
- **Technology Evolution**：一条主线 SFT/FLAN → RLHF → RLAIF/Constitutional → DPO 家族 → 多阶段偏好+RLVR+安全配方；并行路线包括“离线偏好 vs 在线 RL”“显式 RM vs 隐式策略”“人类反馈 vs AI 反馈/可验证奖励”“全参 vs PEFT/蒸馏”。
- **Prerequisite Graph**：数据字段给出硬先修（SFT 需 pretrain objective/sources/ml，reward 需 sft/probability，rlhf 需 reward/sft/rl 基础，dpo 需 rlhf/reward，peft 需 sft/neural，theory 需 rlhf/dpo，behavior 需 sft/rlhf/安全评估，eval 需 sft/rlhf/评估）；页面自动展示传递闭包。
- **Learning Roadmap**：主题页模块顺序、`paths.json` 岗位阶段（后训练核心、RL 核心、对齐研究、安全评估）与 A/B/C 路线互链；每模块配手算与产出物。
- **Learning Outcomes**：每主题 2–3 条“能力—可观察标准”，单元自测对齐；方向成果覆盖目标推导、数据配方、诊断、效率与评估/规范，而非记几个算法名。
- **Research Frontier**：2024+ 代表方向包括 DPO 家族/在线迭代、奖励模型评测与过优化控制、RLAIF 偏差、LoRA 多适配器/量化、偏好可辨识性/可扩展监督、过度拒答/越狱/推理式安全、后训练能力回退与评估协议。**争议焦点**：BT/标量偏好假设与群体/多维偏好的冲突；离线 DPO vs 在线 RL 的边界；模型裁判/自奖励的偏差与反馈回路；KL/参考策略能否防止 reward hacking；PEFT 能否匹配全参；安全—有用性/过度拒答的度量；规范由谁制定与如何审计。详见主题页与 `docs/core-theory/research/core.posttrain.md`。

## 单元阅读顺序与检查方式

方向内建议主题顺序 1→8；若专注推理/RL，可在 1–4 后进入 [RLVR](topic:core.rl.rlvr) 与 [RL 策略优化](topic:core.rl.policy-opt)；若专注安全/评估，完成 1–4/6/7/8；若专注部署，完成 1/4/5/8 并与推理系统互链。

检查方式：① 每主题独立完成自测与手算；② 为给定基座产出完整后训练方案（数据/目标/参考模型/超参/显存/监控/安全/评测/回滚），并对比至少两种路线（如 DPO vs PPO、LoRA vs 全参）；③ 随机抽一单元，说明先修、所属主题、演进阶段与相邻边界；④ 给出反例/失效（如奖励分数升但真实降、chosen 似然反降、LLM 裁判偏好自己/更长回答、安全微调导致能力回退、RLAIF 规范循环），写出诊断与修正；⑤ 对照 `coverage.md`/QA 记录确认能识别真实缺口与证据等级。完成后，读者应能把“对齐”还原为数据、目标、优化、安全与评估的可检验决策，而不是停留在“多训点偏好数据”的口号。
