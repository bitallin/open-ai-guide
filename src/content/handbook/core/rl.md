---
uid: core.rl
kind: branch
title: 强化学习与大模型强化学习
description: 从 MDP、Bellman、策略梯度与经典深度 RL，到离线 RL、LLM RLHF/RLVR、策略优化家族、信用分配、Agentic RL 与稳定性理论，理解大模型强化学习的数学基础、算法谱系与开放边界。
reviewed: "2026-12-24"
status: published
---

## 这个方向回答什么问题

强化学习研究智能体如何通过与环境交互、接收延迟奖励来学习序列决策；大模型强化学习（LLM RL）把自回归生成、多轮对话、工具调用与推理过程写成决策问题，用奖励信号改进策略。这个方向要回答的核心问题是：**当奖励延迟/稀疏/由模型代理时，如何定义目标、估计优势、分配信用、控制方差与分布漂移，并在有限 rollout/显存预算下稳定地提升真实能力？** 从 MDP/Bellman/策略梯度到 PPO/GRPO、RLHF/RLVR、多轮 Agentic RL，数学基础一致，但语言动作空间巨大、episode 长、奖励多为序列末或可验证结果、训练与推理耦合，经典假设（小动作空间、低方差、on-policy 数据丰富、奖励可靠）经常失效。

本方向要求读者建立三层判断：**形式化**（MDP、回报、Bellman、优势、KL/策略梯度）、**算法机制**（Actor-Critic/GAE、DQN/TRPO/PPO、离线 RL、GRPO/DAPO/GSPO 等变体）、**大模型训练动力学**（长度/熵坍缩、奖励 hacking、信用分配、rollout 成本、稳定与可复现）。学完后，你应能推导策略梯度/GAE/PPO/KL 目标，比较 PPO/GRPO/离线偏好方法的取舍，设计奖励/优势/探索/多轮信用分配方案，诊断长度膨胀、熵坍缩、奖励失配与不稳定，并对“RL 一定提升推理上限/可验证奖励没有偏差/在线 RL 总优于 DPO”等说法给出条件与反例。

## 知识树：十个主题的分工

本方向现有 10 个主题、40 个知识单元：

1. [强化学习基础](topic:core.rl.foundations)——MDP/回报/折扣、Bellman 方程/最优性/压缩映射、值迭代/策略迭代、MC/TD(λ)/探索/on-off-policy。
2. [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient)——REINFORCE/策略梯度定理、Actor-Critic/优势、GAE 偏差—方差、方差缩减/基线/重要性采样。
3. [经典深度 RL 算法](topic:core.rl.algorithms)——DQN/经验回放/目标网络、TRPO 信任域、PPO 裁剪、SAC/off-policy 连续控制。
4. [离线 RL 与模仿学习](topic:core.rl.offline)——固定数据集/分布偏移、值保守（CQL/IQL）、优势加权、BC/DAgger/GAIL、Decision Transformer 序列建模。
5. [RLHF 的强化学习视角](topic:core.rl.llm-rl)——token MDP、KL 正则目标、策略梯度/值/优势估计、长序列/稀疏奖励/rollout 成本。
6. [可验证奖励强化学习](topic:core.rl.rlvr)——程序化 verifier（答案匹配/单测/编译器/规则）、数学/代码/形式化奖励、DeepSeek-R1 式训练、reward hacking/长度膨胀/熵坍缩、ORM/PRM 分工。
7. [策略优化算法家族](topic:core.rl.policy-opt)——PPO/GRPO/DAPO/Dr.GRPO/GSPO/Flat-RLVR，组内相对优势、token/序列级损失归一化、clip/KL、长度偏差与方差。
8. [信用分配、探索与多轮 RL](topic:core.rl.credit)——终端稀疏奖励归因、GAE/过程奖励、轮次级优势、熵/新颖性探索、多轮会话级奖励与跨轮状态。
9. [Agentic RL 与环境](topic:core.rl.agentic)——Search-R1、ReTool、ReAct 式训练、工具/检索/代码执行/计算机操作、沙箱/rollout/奖励服务、环境真实性与安全。
10. [RL 理论、方差与稳定性](topic:core.rl.theory)——估计器偏差—方差、KL/裁剪对分布漂移的约束、组相对优势统计、长度/熵演化、奖励失配与优化边界。

十个主题按“基础 → 策略梯度 → 深度 RL → 离线/LLM 应用 → RLVR/策略优化/信用分配/Agent → 理论”展开。唯一归属：MDP/Bellman/DP/MC-TD 在 1，策略梯度/AC/GAE 在 2，DQN/TRPO/PPO/SAC 在 3，离线数据/模仿/保守值在 4，LLM MDP/KL 框架在 5，可验证奖励/RLVR 动态在 6，LLM 策略优化家族在 7，信用分配/探索/多轮在 8，Agent 环境/工具在 9，方差/稳定性/理论在 10；后训练中的 SFT/偏好/RM/安全配方在 [后训练与对齐](topic:core.posttrain.sft)，此处不重复。

## 技术演进：从表格 RL 到大模型可验证奖励

1950–1990 年代，Bellman 动态规划、TD(λ)、Q-learning 与策略梯度奠定 MDP/值估计基础；Sutton/Barto 教材系统化；2013–2017 年深度 RL 兴起：DQN 用经验回放与目标网络玩 Atari，TRPO/PPO 解决策略更新的步长/样效率，SAC 用最大熵与双 Q 提升连续控制。2017–2022 年，RLHF 把人类偏好 RL 用于语言模型：Christiano/Stiennon 的成对比较+奖励模型，InstructGPT 的 SFT→RM→PPO 流水线，以及 Helpful-and-Harmless 多奖励/安全训练；离线 RL/模仿学习同时发展保守值/序列建模（CQL/IQL/Decision Transformer），与偏好优化相连。

2023–2025 年，LLM RL 成为焦点：DPO 等离线偏好方法因简单稳定流行，但在线 RL/RLVR 在数学/代码等可验证任务上显示提升推理能力的潜力；DeepSeek-R1/Z1、Kimi k1.5 等工作用规则奖励/长思维链/GRPO 等训练，引发“RL 是扩展能力上限还是 elicitation/采样效率”的争论。策略优化家族围绕 PPO 的 value network/显存/长度偏差演进：GRPO 用组内相对优势去 critic，DAPO/Dr.GRPO/GSPO/Flat-RLVR 调整 clip、token/序列归一化、动态采样与长度控制；Agentic RL 将多轮工具/检索/代码执行纳入环境，带来 rollout 基础设施、沙箱、奖励服务与长程信用分配挑战。完整脉络见 [强化学习与大模型强化学习演进主线](story:core.rl) 与 [后训练演进主线](story:core.posttrain)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [概率论](topic:fnd.math.probability)、[神经网络与反向传播](topic:fnd.dl.neural)、[优化基础](topic:fnd.ml.optimization) 与 [语言模型基础](topic:fnd.nlp.lm)；LLM RL 部分需 [预训练目标](topic:core.pretrain.objective)、[SFT](topic:core.posttrain.sft)、[奖励建模](topic:core.posttrain.reward)。主题/单元页自动展示传递先修。

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [后训练与对齐](topic:core.posttrain.sft) / [RLHF](topic:core.posttrain.rlhf) / [DPO](topic:core.posttrain.dpo) | 应用/交叉 | SFT/偏好/对齐配方；RL 方向侧重 MDP/策略优化/RLVR/信用分配/理论 |
| [预训练与数据](topic:core.pretrain.objective) / [缩放律](topic:core.pretrain.scaling) | 先修/定量 | 策略/基座、算力与缩放；RL 数据/rollout 预算与 scaling 相互限制 |
| [推理能力](topic:core.reasoning.cot) / [推理 RL](topic:core.reasoning.rl) | 交叉 | CoT/搜索/验证器/长思维链；RL 方向提供策略梯度/GRPO/RLVR 机制 |
| [Agent 与工具](topic:agt.found.reasoning) | 应用 | 多轮工具/环境/记忆；Agentic RL 把环境交互纳入训练循环 |
| [训练系统与推理](topic:sys.train.parallel) / [KV](topic:sys.inf.kv) | 系统 | rollout/训练并行、显存、吞吐与奖励服务；RL 算法受系统成本约束 |
| [评估与安全](topic:ev.eval.theory) / [行为安全](topic:core.posttrain.behavior) | 评估 | 能力/安全/奖励 hacking/过度拒答；RL 的收益与副作用需独立评估 |

岗位路径上，本方向是**强化学习工程师**、**大模型后训练工程师**、**对齐/可解释性研究员**、**Agent 应用/基础设施工程师**与**评估安全工程师**的核心或先修；预训练/推理/多模态岗位也需理解 RL 训练/rollout 成本与数据影响。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5→6→7→8→9→10 阅读。先手算小 MDP 的 Bellman/值迭代/策略梯度，再推导 GAE/PPO/KL 目标，比较离线 RL 与 BC，最后把 token MDP/GRPO/RLVR/多轮信用分配写成公式；每读一个算法都回答：目标/估计器是什么？方差/偏差在哪里？on/off-policy？奖励从哪里来？长度/熵会怎样变？

**路线 B（已有后训练/RL 经验）。** 从 RLHF/GRPO/RLVR 的故障切入：奖励涨但真实能力降→6/10，长度膨胀/熵坍缩→7/10，多轮/工具信用分配→8/9，PPO 显存/价值失准→2/3/7，KL/裁剪不稳定→2/5/10；对照 [后训练](topic:core.posttrain.rlhf)、[DPO](topic:core.posttrain.dpo) 与 [推理 RL](topic:core.reasoning.rl) 形成完整配方。

**路线 C（研究入门）。** 精读 Sutton/Barto、DQN/TRPO/PPO/SAC、CQL/IQL/Decision Transformer、InstructGPT、DeepSeek-R1、GRPO/DAPO/GSPO、Search-R1/ReTool 等，记录环境/数据、奖励/验证器、估计器/优化器、模型规模、预算、评测与失败模式；设计可复现的 RL/RLVR/多轮实验，报告种子/方差/长度/熵/奖励 hacking 与独立评测。

可观察学习成果：① **形式化推导**：写出 MDP/Bellman/策略梯度/AC/GAE/PPO/KL/离线值目标，说明假设与偏差—方差；② **算法比较**：比较 DQN/TRPO/PPO/SAC、离线 RL/BC/DT、PPO/GRPO/DAPO/GSPO、ORM/PRM，给出适用条件；③ **LLM RL 机制**：解释 token MDP、奖励塑形、长度/熵/组相对优势、KL/裁剪、rollout 成本与 reward hacking；④ **信用与 Agent**：设计多轮/工具任务的探索、信用分配、沙箱/奖励服务与安全约束；⑤ **理论/诊断**：分析方差/不稳定/奖励失配，设计监控/消融/独立评估并区分 RL 新能力 vs elicitation/采样。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：10 主题 40 单元通过 `requires/related` 与单元 `order` 连接；主题页给单元分工，本页给方向综合与路线。
- **Technology Evolution**：一条主线 表格 RL/策略梯度 → 深度 RL(DQN/TRPO/PPO/SAC) → 离线 RL/偏好 → RLHF → RLVR/GRPO/长思维链 → Agentic RL；并行路线包括 on-policy vs off-policy、值函数 vs 无 critic 组相对、人类/RM 奖励 vs 可验证奖励、单轮 vs 多轮 Agent。
- **Prerequisite Graph**：数据中的硬先修（foundations 需 probability，policy-gradient 需 foundations，algorithms 需 policy-gradient/neural，offline 需 foundations/离线数据，llm-rl 需 foundations/policy-gradient/posttrain 基础，rlvr 需 llm-rl/推理，policy-opt 需 policy-gradient/llm-rl，credit 需 policy-gradient/llm-rl，agentic 需 credit/工具环境，theory 需 policy-gradient/llm-rl/统计）；页面自动列传递闭包。
- **Learning Roadmap**：主题页拓扑顺序、`paths.json` 岗位阶段（RL 核心、后训练核心/进阶、对齐研究、Agent 基础设施）与 A/B/C 路线互链。
- **Learning Outcomes**：每主题 2–3 条“能力—可观察标准”，单元自测对齐；方向成果强调推导、算法比较、LLM RL 机制、信用/Agent 与理论诊断，而非只背算法缩写。
- **Research Frontier**：2024+ 热点包括 RLVR 能力上限/熵坍缩/长度膨胀、GRPO/DAPO/GSPO 等策略优化家族、reward hacking/验证器偏差、过程奖励与信用分配、多轮/工具 Agentic RL、rollout 基础设施与训练稳定性、KL/裁剪/方差理论。**争议焦点**：RL 是否真正提升推理上限还是采样/elicitation；可验证奖励能否覆盖开放任务；组相对优势/无 critic 的方差与偏差；长度/格式奖励是否扭曲推理；在线 RL 与 DPO/离线偏好边界；多轮环境奖励设计、安全与可复现性。详见主题页、`docs/core-theory/research/core.rl.md` 与 [调研记录](source:deepseek-r1-2025)。

## 单元阅读顺序与检查方式

方向内建议 1→10 主题顺序；若专注后训练/RLHF，可在 1/2/5 后进入 [RLHF](topic:core.posttrain.rlhf) 与 [策略优化家族](topic:core.rl.policy-opt)；若专注推理，完成 1/2/5/6/7/8 后进入 [推理 RL](topic:core.reasoning.rl)；若专注 Agent，在 1/2/5/8 后进入 [Agentic RL](topic:core.rl.agentic) 与工具/环境主题。

检查方式：① 每主题独立完成自测与手算；② 为给定任务写 RL 方案（环境/MDP、奖励/验证器、估计器/优化器、KL/裁剪、rollout/预算、监控、独立评估）；③ 随机选一单元，说明先修、所属主题、演进阶段与相邻边界；④ 给出反例/失效（如 reward 上涨真实能力降、长度膨胀/熵坍缩、组内全同奖励优势为零、可验证奖励被 hack、离线 RL 外推动作错误、多轮信用分配失败），写出诊断与修正；⑤ 对照 `coverage.md`/QA 记录确认能识别缺口与证据等级。完成后，读者应能把“RL 训练”还原为 MDP/估计器/奖励/预算/评估的可检验设计，而不是只调大学习率或换一个算法名。
