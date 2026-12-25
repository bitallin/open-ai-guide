---
uid: core.reasoning
kind: branch
title: 推理能力与 Test-Time Scaling
description: 从思维链与采样搜索、过程/结果监督、推理强化学习，到验证器、Test-Time Scaling、忠实性边界与工具增强，理解多步推理从何而来、如何用推理阶段算力换准确率以及其可信边界。
reviewed: "2026-12-24"
status: published
---

## 这个方向回答什么问题

多步推理能力从哪里来？是预训练规模/数据自然涌现，还是可以通过提示、采样搜索、过程监督、RL 或推理阶段额外算力显著提升？本方向以思维链为起点，沿着“生成多条推理路径 → 用采样/搜索/验证器选择或训练 → 用 RL 提升策略 → 分配测试时预算 → 检查忠实性与工具执行”展开。核心张力是：**模型能提出候选（覆盖）与能识别正确候选（选择）不是同一能力**；增加更多 token/采样可以提高覆盖，但若验证器/奖励不可靠，选择会失败；更长思维链可能过度思考、产生看似合理但不忠实的解释；可验证奖励（答案匹配/单测/校验器）提供客观信号，却也带来 reward hacking、长度膨胀、熵坍缩与可验证性边界。

学完本方向，你应能：设计并评估 CoT/自洽/树搜索/Best-of-N/预算分配；区分过程监督（PRM）与结果监督（ORM）、自动标注与人工标注；解释 STaR/拒绝采样/RLVR/长思维链训练与策略优化；分析验证器、自我修正、奖励分歧；评估 Test-Time Scaling 的并行/顺序轴与 pass@k vs maj@k/过度思考；识别推理不忠实、组合性边界、记忆/捷径与监控问题；设计工具/程序执行/ReAct/搜索增强推理并处理工具选择/误差传播/沙箱。

## 知识树：八个主题的分工

本方向现有 8 个主题、32 个知识单元：

1. [思维链与提示式推理](topic:core.reasoning.cot)——少样本 CoT 与规模涌现、零样本触发语、Least-to-Most/Plan-and-Solve/Self-Ask、收益条件/成本/解释性争议。
2. [采样、搜索与自洽](topic:core.reasoning.search)——自洽性采样/多数投票、思维树/前瞻搜索、Best-of-N 与验证器重排、搜索预算与计算最优分配。
3. [过程监督与结果监督](topic:core.reasoning.supervision)——ORM/PRM 定义与目标、自动过程标注、比较与信用分配；PRM800K 等证据。
4. [推理强化学习](topic:core.reasoning.rl)——STaR/拒绝采样自训练、RLVR、长思维链（R1-Zero/Kimi k1.5）、长度与格式塑造、能力上限/elicitation。
5. [Test-Time Scaling](topic:core.reasoning.tts)——并行/顺序轴、pass@k/maj@k、采样与长度预算、推理模型/验证器/早停、过度思考与成本。
6. [验证器与自我修正](topic:core.reasoning.verifier)——奖励/过程验证器、内在自验证、自我修正边界、critic 与外部反馈、奖励分歧/攻击。
7. [推理边界与忠实性](topic:core.reasoning.limits)——推理链忠实性、背诵/记忆、组合深度与分布外、监控/奖励操纵与隐藏推理。
8. [程序执行与工具增强推理](topic:core.reasoning.tools)——程序化提示/代码执行、ReAct、ToRA/MathCoder、搜索/检索增强、工具选择与误差传播。

八个主题按“提示 → 采样/搜索 → 监督/RL 训练 → 测试时预算 → 验证/忠实性 → 工具执行”组织。唯一归属：提示式 CoT 在 1，采样/投票/树搜索/Best-of-N/预算在 2，PRM/ORM 与自动标注在 3，STaR/RLVR/长 CoT 训练在 4，推理时预算与 pass@k/过度思考在 5，验证器/自我修正/critic 在 6，忠实性/组合性/监控边界在 7，程序/工具/检索执行在 8；通用 RL 算法与理论在 [强化学习与大模型强化学习](topic:core.rl.foundations)，LLM RLHF/RLVR 在 [RLVR](topic:core.rl.rlvr) 与 [策略优化家族](topic:core.rl.policy-opt)，后训练 SFT/偏好数据在 [后训练与对齐](topic:core.posttrain.sft)。

## 技术演进：从提示技巧到推理强化学习与测试时计算

2022 年 Wei 等的少样本 CoT 与 Kojima 等的零样本触发提示证明“生成中间步骤”能显著提升大模型算术/常识/符号任务；随后 Least-to-Most/Plan-and-Solve/Self-Ask 将推理结构化。2022–2023 年，自洽性采样（multiple CoT + 多数投票）、Tree-of-Thoughts、Best-of-N 与验证器重排把“一条链”扩展为搜索；同时过程监督（PRM800K）显示步骤级监督比结果监督更能可靠验证推理，但人工标注昂贵，推动自动过程标注。STaR/拒绝采样自训练让模型用正确样本微调自己，为后续 RLVR 铺路；2024–2025 年，可验证奖励 RL（RLVR：答案匹配、单测、编译器）与 GRPO 等策略优化带动 DeepSeek-R1/Z1、Kimi k1.5 等长思维链训练，把推理能力提升与测试时算力/RL rollout 预算紧密耦合。

与此并行，Test-Time Scaling 研究系统化把推理阶段计算转化为准确率：并行轴（多次采样/投票/搜索）与顺序轴（更长思维链/更多步骤）、验证器/早停/预算分配；过度思考与长度控制成为新问题。验证器/自我修正研究质疑“没有外部反馈模型能否真正自我纠错”，并关注奖励分歧/验证器可被利用；忠实性研究显示模型输出推理可能省略关键因素或事后合理化。工具/程序执行（PoT/ReAct/ToRA/搜索增强）把部分计算外包给解释器与检索，缓解算术/知识错误但引入工具选择、沙箱与误差传播。完整脉络见 [推理能力与 Test-Time Scaling 演进主线](story:core.reasoning)。

## 先修图、跨方向关联与岗位路线

硬先修：[语言模型基础](topic:fnd.nlp.lm)、[预训练理论基础与目标](topic:core.pretrain.objective)、[监督微调与指令数据](topic:core.posttrain.sft)、[强化学习基础](topic:core.rl.foundations) 与概率/信息论；过程监督/RL 部分还需 [奖励建模与偏好数据](topic:core.posttrain.reward) 与 [策略梯度](topic:core.rl.policy-gradient)。单元页自动展示传递先修。

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [预训练与目标](topic:core.pretrain.objective) / [后训练](topic:core.posttrain.sft) | 先修 | 基座/指令模型、生成与 SFT 数据；推理能力受预训练与 SFT 数据影响 |
| [强化学习与大模型 RL](topic:core.rl.rlvr) / [策略优化](topic:core.rl.policy-opt) | 训练机制 | MDP/策略梯度/RLVR/GRPO/长度与熵；本方向聚焦推理任务/长 CoT/测试时权衡 |
| [后训练奖励](topic:core.posttrain.reward) / [对齐评估](topic:core.posttrain.eval) | 评估/奖励 | RM/偏好、能力/安全评估；推理验证器与 LLM judge 有偏差/攻击面 |
| [Agent 与工具](topic:agt.found.reasoning) / [ReAct](topic:core.reasoning.tools) | 应用/环境 | 多轮工具/检索/计划；本方向侧重推理-行动交替与执行验证 |
| [评估基础](topic:ev.eval.theory) / [安全机制](topic:ev.safe.mech) | 评估/安全 | 基准、污染、忠实性/监控与可解释性；推理链可被监控也可能不忠实 |
| [系统与推理](topic:sys.inf.kv) | 系统 | 长生成/KV/吞吐/采样成本；Test-Time Scaling 受推理系统成本约束 |

岗位路径上，本方向是**大模型算法研究员**（推理/测试时计算）、**强化学习工程师**、**评估与安全工程师**、**Agent 应用工程师**与**对齐/可解释性研究员**的核心或先修；后训练/预训练工程师也需理解推理数据/评估与 RLVR。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 CoT → 2 采样/搜索 → 3 过程/结果监督 → 4 推理 RL → 5 Test-Time Scaling → 6 验证器 → 7 边界/忠实性 → 8 工具。每读一个主题，为一个多步数学/代码任务设计端到端方案（提示/采样/验证/RL/预算/工具）并做手算（投票成功概率、搜索预算、RL 优势、长度/成本、忠实验证）。

**路线 B（已有后训练/RL 经验）。** 从故障/争议切入：CoT 不提升或成本高→1/5，采样很多但选不对→2/6，PRM 标注/泛化差→3/6，RLVR 长度膨胀/熵坍缩/reward hack→4/7，验证器被攻击或自我修正无效→6/7，工具调用错误/安全→8，组合/记忆边界→7；对照 [RL 基础](topic:core.rl.foundations)/[RLVR](topic:core.rl.rlvr) 补齐机制。

**路线 C（研究入门）。** 精读 CoT、自洽/ToT、PRM800K、STaR、DeepSeek-R1、Kimi k1.5、Test-Time Scaling、验证器/自我修正、忠实性/监控与工具推理代表工作，记录模型/数据/训练/评测/预算与消融；设计可复现实验区分覆盖、选择、长度/预算、真实性/忠实性与技能泛化。

可观察学习成果：① 能解释 CoT 机制/规模条件、结构化提示与成本；② 能计算采样投票/pass@k/maj@k/搜索/Best-of-N 的覆盖与选择并分配预算；③ 能推导 ORM/PRM 目标与标注/信用分配，比较过程/结果监督；④ 能解释 STaR/RLVR/长 CoT/GRPO 等训练机制与长度/熵/reward hacking 风险；⑤ 能评估 Test-Time Scaling、验证器/自我修正、忠实性与工具增强的收益、失效与安全边界；⑥ 能反驳“CoT 总是提升所有任务”“多采样投票总能提准确率”“PRM 一定优于 ORM”“RL 一定扩展推理上限”“模型写出步骤就忠实”“自我修正无需外部反馈”“工具调用越多越好”等绝对化说法。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：8 主题 32 单元通过 `requires/related` 与单元 `order` 连接；主题页给单元分工，本页做方向综合与路线。
- **Technology Evolution**：一条主线 CoT 提示 → 采样/树搜索/自洽 → PRM/ORM 监督 → STaR/RLVR/长 CoT → Test-Time Scaling/验证器/工具；并行路线包括“提示 vs 训练”“结果监督 vs 过程监督”“并行采样 vs 顺序长思维链”“纯文本推理 vs 工具/程序执行”。
- **Prerequisite Graph**：数据中的硬先修（cot 需 objective/sft，search 需 cot，supervision 需 search/cot，rl 需 supervision/rl 基础，tts 需 search/rl，verifier 需 supervision/search，limits 需 cot/tts，tools 需 cot/agents）自动展示传递闭包与跨域依赖。
- **Learning Roadmap**：主题页拓扑顺序、`paths.json` 岗位阶段（RL/后训练核心、对齐研究、评估安全、Agent）与 A/B/C 路线互链；每主题配手算/方案产出。
- **Learning Outcomes**：每主题 2–3 条“能力—可观察标准”，单元自测对齐；方向成果覆盖提示/搜索/监督/RL/预算/忠实性/工具，而非只记“CoT/RLVR”名词。
- **Research Frontier**：2024+ 热点包括长思维链 RL（R1/Z1/k1.5）、GRPO/DAPO 等策略优化、PRM 自动标注/验证器攻击、Test-Time Scaling 预算与过度思考、过程级评估/忠实性/监控、多模态/工具/Agent 推理、pass@k vs maj@k 的覆盖—选择错配。**争议焦点**：RL 是扩展推理上限还是采样/elicitation；可验证奖励的覆盖与 reward hacking；长度/格式奖励是否扭曲推理；过程监督的泛化与标注成本；验证器/自我修正能否无外部反馈；推理链能否作为可靠监控；工具执行对推理能力的迁移与安全。详见主题页、`docs/core-theory/research/core.reasoning.md` 与 [调研记录](source:deepseek-r1-2025)。

## 单元阅读顺序与检查方式

方向内建议 1→8 主题顺序；若专注 RLVR/评测，可在 1–4 后进入 [RLVR](topic:core.rl.rlvr) 与 [后训练评估](topic:core.posttrain.eval)；若专注 Agent/工具，完成 1/2/8 与 [Agentic RL](topic:core.rl.agentic)；若专注安全/可解释性，完成 3/6/7 与 [评估安全](topic:ev.safe.mech)。

检查方式：① 每主题独立完成自测与手算；② 为给定推理任务写端到端方案（模型/提示/采样/验证/RL/预算/工具/评估）；③ 随机选一单元，说明先修、所属主题、演进阶段与相邻边界；④ 给出反例/失效（如 maj@k 因选择偏差下降、长 CoT 过度思考、PRM 被 hack、验证器只奖励长度、工具误差传播），写出诊断与修正；⑤ 对照 `coverage.md`/QA 记录确认能识别缺口与证据等级。完成后，读者应能把“让模型更会推理”还原为覆盖、选择、训练、预算、忠实性与工具的系统设计，而不是盲目增加 token 或套用某个 prompt。
