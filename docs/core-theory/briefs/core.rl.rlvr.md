# 写作简报 · 可验证奖励强化学习

- 主题 ID：`core.rl.rlvr`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/rlvr.md`
- 单元目录：`src/content/handbook/core/rl/rlvr/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.llm-rl, core.posttrain.sft
- 相关主题：core.reasoning.rl, core.reasoning.verifier, core.reasoning.supervision, core.rl.policy-opt
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

可验证奖励强化学习（RLVR）用程序化 verifier（答案匹配、单元测试、编译器与规则检查）替代学习型奖励模型，为数学、代码和形式化任务提供客观的终端奖励。它显著提升推理与代码能力并催生 DeepSeek-R1 式训练，但也暴露 reward hacking、长度膨胀、熵坍缩与能力上限等争议；核心问题是可验证性的边界以及 ORM 与 PRM 的分工。

## 本模块知识单元（按顺序写独立文件）

### 1. 验证器与奖励设计：规则、测试与格式（`core.rl.rlvr.reward`）
- 文件：`src/content/handbook/core/rl/rlvr/reward.md`
- order：1
- 摘要：RLVR 的奖励来自可执行或规则化的验证器：数学题比对最终答案、代码跑单元测试、形式化任务用证明检查器，另加格式奖励要求答案置于指定标签中。奖励通常为 0/1 终值，也可结合部分正确、长度与格式项。验证器的覆盖范围、容错与抗作弊能力直接决定训练信号质量。
- 必须覆盖的要点：
  - 答案提取与等价性判定是常见脆弱点：等价写法、单位、多解与抽取失败都会造成假阴性
  - 代码任务需隔离沙箱执行单测，防超时、资源滥用与非确定性；验证器本身可能被模型针对性利用
  - 格式奖励可稳定解析但会诱发格式投机（例如只输出标签与猜测），需限制权重
  - 可验证性只覆盖有明确真值的域，开放写作、多轮规划与主观质量仍需学习型奖励
- 绑定来源 ID：deepseek-r1-2025、tulu3-2024

### 2. ORM 与 PRM：结果监督 vs 过程监督（`core.rl.rlvr.orm-prm`）
- 文件：`src/content/handbook/core/rl/rlvr/orm-prm.md`
- order：2
- 摘要：结果奖励模型（ORM）只看最终答案是否正确，信号稀疏但易扩展；过程奖励模型（PRM）对推理每一步打分，提供更稠密的信用，但需要昂贵的人工或自动标注。Let's Verify Step by Step 显示过程监督在数学上优于结果监督，然而 PRM 奖励在 RL 中可能被过度优化或产生步骤级偏差，需与验证器组合并用。
- 必须覆盖的要点：
  - ORM 对整条轨迹给 0/1 或概率分，实现简单、与 RLVR 的 verifier 互补（用于无真值任务）
  - PRM 对中间步骤打分，可作奖励塑形、搜索引导或价值函数；标注成本高且评分标准难统一
  - 过程奖励被 RL 直接优化时可能奖励“看起来正确”的步骤，导致冗余、谄媚或错误推理被保留
  - Auto-PRM 可从结果标签回溯构造步骤标签，但噪声与偏差会传播；需评估步骤级准确率与增益
- 绑定来源 ID：lets-verify-2023

### 3. 训练动力学：长度、熵与能力边界（`core.rl.rlvr.dynamics`）
- 文件：`src/content/handbook/core/rl/rlvr/dynamics.md`
- order：3
- 摘要：RLVR 训练中常见回答长度增长、策略熵下降与 pass@k 多样性收缩。Yue 等人质疑 RL 是否真正扩展了基座模型的能力边界，发现 RL 提升 pass@1 但常降低大 k 下的覆盖率；DeepSeek-R1 则展示纯 RL 可激发长链推理。长度膨胀与熵坍缩是稳定性与探索之间的关键张力。
- 必须覆盖的要点：
  - 长度增长部分来自长度与正确性的相关性与损失归一化偏置，并非总是推理更深
  - 熵坍缩表现为策略分布变尖、罕见正确轨迹被压制，最终损害多样性与探索
  - 能力边界之争：RL 可能只是把基座模型已有能力集中到高概率路径，而非凭空新增知识
  - 不同任务（数学、代码、多模态）的 RLVR 动力学不同，需报告 pass@k、熵与长度曲线
- 绑定来源 ID：rl-capacity-2025、flat-rlvr-2026

### 4. 前沿进展、争议与开放问题（`core.rl.rlvr.frontier`）
- 文件：`src/content/handbook/core/rl/rlvr/frontier.md`
- order：4
- 摘要：2025–2026 的前沿包括极少样本 RLVR（单条示例即可激发数学推理）、按模型弱点自动合成题目的课程、多模态与一致性感知 RLVR，以及面向世界模型的任务对齐奖励。争议集中在可验证奖励的域外泛化、是否应回归学习型奖励、以及 RL 训练数据的规模与合成质量边界。
- 必须覆盖的要点：
  - 单样本 RLVR 显示少量可验证样本即可带来显著提升，但提升中有多少来自格式校正仍需拆解
  - SwS 等方法用模型自身失败模式合成新题，缓解高质量可验证题目稀缺；需防污染与分布自洽
  - Group DRO 式采样与动态 rollout 分配试图处理重尾、已解与未解混杂的题目分布
  - 域外泛化（数学到代码/科学）与跨模态一致性仍是关键检验，尚无稳定结论
- 绑定来源 ID：one-shot-rlvr-2025、sws-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050

单元绑定来源：
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `flat-rlvr-2026` · paper · 2026 · Flat-RLVR: Sharpness-Aware Reinforcement Learning with Verifiable Rewards for Reasoning Capacity in LLMs — Yeonbum Kim et al.；预印本/前沿；锐度感知优化缓解分布锐化 https://arxiv.org/abs/2610.29281
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `one-shot-rlvr-2025` · paper · 2025 · Reinforcement Learning for Reasoning in Large Language Models with One Training Example — Yiping Wang et al.；预印本/前沿；单示例 RLVR 的经验研究 https://arxiv.org/abs/2504.20571
- `rl-capacity-2025` · paper · 2025 · Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model? — Yang Yue et al.；预印本；pass@k 视角下的 RL 能力边界 https://arxiv.org/abs/2504.13837
- `sws-2025` · paper · 2025 · SwS: Self-aware Weakness-driven Problem Synthesis in Reinforcement Learning for LLM Reasoning — Xiao Liang et al.；预印本/前沿；按弱点合成训练题 https://arxiv.org/abs/2506.08989
- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124

## 技术演进上下文

- 阶段「技术突破」：PPO 的裁剪目标与 GAE 成为深度 RL 与 RLHF 的通用基线；Christiano 与 InstructGPT 将偏好奖励模型接入 PPO，把大模型对齐变成大规模 RL 工程；GRPO 进一步以组内相对优势去掉 critic，使可验证奖励的推理强化学习在算力与显存上变得可扩展。（局限：PPO/GRPO 的稳定性仍依赖实现细节与奖励设计，奖励 hacking 与长度偏置持续存在。）
- 阶段「方法分化」：方法分成并行路线：学习型奖励模型与可验证 verifier 奖励；结果奖励 ORM 与过程奖励 PRM；在线 PPO/GRPO 与离线 DPO/模仿学习；有 critic 的 PPO 与无 critic 的 GRPO；token 级重要性比与序列级比值（GSPO）。它们在奖励来源、方差控制与工程成本上作出不同假设。（局限：路线间常因数据、预算和评测不一致而难以定论，缺乏统一的统计比较协议。）
- 阶段「当前主流」：2025 年起 RLVR 与 GRPO 家族成为推理模型训练的主流配方，DAPO 等在采样过滤、clip-higher、token 级损失与超长奖励整形上系统化改进；多轮 Agentic RL 与工具环境训练兴起，verl、OpenRLHF 等系统把 rollout、训练与奖励服务解耦，支撑异步大规模训练。（局限：熵坍缩、长度膨胀、探索不足与真实环境成本成为规模化瓶颈，稳定性依赖大量调参经验。）
- 阶段「前沿探索」：前沿聚焦长程与多轮信用分配、过程奖励与推理链一致性、按难度分组的鲁棒采样与锐度感知优化、Agent 环境与沙箱规模化，以及 RL 是否扩展能力边界与如何维持探索多样性等理论与经验问题。（局限：方法碎片化且缺少统一理论；环境真实性与奖励可验证性限制了向开放任务的扩展。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 推理能力强化与验证器
- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理
- 具身智能算法工程师（`embodied`）：前沿 · 具身基础模型与真实数据

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
