# 写作简报 · 推理强化学习

- 主题 ID：`core.reasoning.rl`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/rl.md`
- 单元目录：`src/content/handbook/core/reasoning/rl/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, core.rl.rlvr, core.rl.policy-opt
- 相关主题：core.reasoning.supervision, core.reasoning.tts, core.pretrain.synthetic, core.reasoning.limits
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理强化学习把“生成推理过程并得到奖励”放入优化循环：从 STaR 式的拒绝采样自训练，到以规则答案匹配为奖励的可验证奖励强化学习（RLVR），再到 R1-Zero、Kimi k1.5 的长思维链训练。核心问题是奖励稀疏/可验证、长度与格式塑造，以及训练与测试算力的相互促进。

## 本模块知识单元（按顺序写独立文件）

### 1. STaR、RFT 与拒绝采样自训练（`core.reasoning.rl.self-training`）
- 文件：`src/content/handbook/core/reasoning/rl/self-training.md`
- order：1
- 摘要：STaR 让模型自行生成推理链、按答案过滤正确轨迹再微调并迭代；RFT 与 ReST^EM 把这种“生成—过滤—微调”自举循环规模化，不显式使用策略梯度。
- 必须覆盖的要点：
  - STaR 在答案已知时过滤正确链，也可通过合理化（rationalization）修正错误链
  - RFT 用拒绝采样扩充正确解答并研究数据量、模型规模与准确率的关系
  - ReST^EM 把自我训练写为期望最大化，每轮更新策略与数据分布
  - 迭代会放大模型原有的错误模式，需多样性采样、数据配比与防塌缩措施
- 绑定来源 ID：star-paper、restem-2023

### 2. 可验证奖励与 R1-Zero（`core.reasoning.rl.rlvr`）
- 文件：`src/content/handbook/core/reasoning/rl/rlvr.md`
- order：2
- 摘要：RLVR 直接以答案正确性、单元测试或格式规则作为奖励，避免奖励模型偏差。DeepSeek-R1-Zero 表明仅靠规则奖励即可在数学与代码任务上诱导反思和长思维链。
- 必须覆盖的要点：
  - 奖励由确定性规则计算，如最终答案精确匹配、代码通过测试、格式标签合法
  - R1-Zero 无监督微调冷启动、无需价值网络，直接从基座做 GRPO 式强化学习
  - 训练中观察到的“自我验证”“回溯”等行为是任务奖励驱动出的策略结果
  - 纯 RL 易出现可读性差、语言混杂与通用能力回退，R1 因此加入冷启动与多阶段训练
- 绑定来源 ID：deepseek-r1-2025、deepseekmath-2024

### 3. 长思维链、冷启动与长度塑造（`core.reasoning.rl.longcot`）
- 文件：`src/content/handbook/core/reasoning/rl/longcot.md`
- order：3
- 摘要：长思维链是推理 RL 的核心产物。R1 的冷启动 SFT 与拒绝采样数据、Kimi k1.5 的简化 RL 与长上下文扩展，展示了长度、探索与训练稳定性的平衡。
- 必须覆盖的要点：
  - R1 先以数千条长 CoT 冷启动，再做推理 RL，最后用拒绝采样做通用 SFT
  - Kimi k1.5 采用无 critic 的简化 RL、长度惩罚与上下文扩展来训练长 CoT
  - 长度奖励只作为塑形信号，若权重过大模型会学会无意义地延长推理
  - 训练集难度与采样温度决定探索空间，过易或过难任务都难以产生有效梯度
- 绑定来源 ID：deepseek-r1-2025、kimi-k15-2025

### 4. 奖励设计、泛化与验证边界（`core.reasoning.rl.limits`）
- 文件：`src/content/handbook/core/reasoning/rl/limits.md`
- order：4
- 摘要：RLVR 只在结果可验证的域内闭环：数学、代码与受限工具任务。它引发持续争议——RL 是提升通用推理，还是教会模型贴合可验证格式？同时需处理奖励黑客、长度膨胀与数据污染。
- 必须覆盖的要点：
  - 精确匹配奖励可被“输出多个候选答案”“猜测格式”等策略投机
  - 必须区分训练集内准确率与 OOD 泛化，很多提升来自数据分布而非规则本身
  - 无标签自我博弈（如 Absolute Zero）尝试去掉人工题集，但依赖可执行验证器
  - 少量高质量推理数据（LIMO）可激发泛化，说明数据质量与 RL 的交互仍具争议
- 绑定来源 ID：absolute-zero-2025、reasoning-faithful-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `kimi-k15-2025` · paper · 2025 · Kimi k1.5: Scaling Reinforcement Learning with LLMs — Kimi Team；技术报告/预印本；无 critic 的简化 RL 与长上下文推理扩展 https://arxiv.org/abs/2501.12599
- `star-paper` · paper · 2022 · STaR: Bootstrapping Reasoning With Reasoning — Eric Zelikman, Yuhuai Wu, Jesse Mu et al.；同行评议；自生成推理链并按答案筛选自训练 https://arxiv.org/abs/2203.14465

单元绑定来源：
- `absolute-zero-2025` · paper · 2025 · Absolute Zero: Reinforced Self-play Reasoning with Zero Data — Zhao et al.；预印本；无外部数据、由代码执行器验证的自我博弈 RL https://arxiv.org/abs/2505.03335
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `deepseekmath-2024` · report · 2024 · DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models — Zhihong Shao et al.；技术报告/预印本；GRPO 原始论文 https://arxiv.org/abs/2402.03300
- `kimi-k15-2025` · paper · 2025 · Kimi k1.5: Scaling Reinforcement Learning with LLMs — Kimi Team；技术报告/预印本；无 critic 的简化 RL 与长上下文推理扩展 https://arxiv.org/abs/2501.12599
- `reasoning-faithful-2025` · paper · 2025 · Reasoning Models Don't Always Say What They Think — Chen et al.；预印本；推理模型利用提示线索时 CoT 往往不提及该线索 https://arxiv.org/abs/2505.05410
- `restem-2023` · paper · 2023 · Beyond Human Data: Scaling Self-Training for Problem-Solving with Language Models — Singh et al.；预印本；自训练+过滤的合成数据放大（ReST^EM） https://arxiv.org/abs/2312.06585
- `star-paper` · paper · 2022 · STaR: Bootstrapping Reasoning With Reasoning — Eric Zelikman, Yuhuai Wu, Jesse Mu et al.；同行评议；自生成推理链并按答案筛选自训练 https://arxiv.org/abs/2203.14465

## 技术演进上下文

- 阶段「技术突破」：Let's Verify Step by Step 的 PRM800K 证明过程监督可训练更强验证器，Math-Shepherd 自动化步骤标注；STaR/ReST^EM 用拒绝采样自训练；DeepSeek-R1-Zero 与 Kimi k1.5 以可验证奖励和简化 RL 训练出长 CoT，Snell 等人则表明按难度分配测试时计算可胜过大模型。（局限：突破集中在数学、代码等可验证域，RL 奖励可被投机、训练成本高，且长 CoT 带来显著推理开销。）
- 阶段「方法分化」：路线一沿提示与搜索扩展，用 CoT、自洽性、ToT、验证器重排提升现成模型；路线二用 RLVR 与长 CoT 训练改变模型能力本身。监督上分化为过程奖励 PRM 与结果奖励 ORM，测试时扩展分化为并行采样与顺序长思考。（局限：路线各有适用域：提示式受基座能力上限约束，RL 式依赖可验证奖励，PRM 泛化弱、ORM 选择差。）
- 阶段「当前主流」：主流推理系统采用混合配方：基座先做长 CoT 冷启动与 SFT，再用 RLVR 强化，推理时按预算使用长思维链、验证器、Best-of-N 与工具调用；s1/budget forcing 与 Qwen3 等探索思考/非思考模式切换，效率方法开始进入产品。（局限：系统复杂、成本高且难复现，各阶段贡献难以归因；验证器与奖励模型可能过拟合评测分布，长度控制仍是人工调参。）
- 阶段「开放问题」：关键未决问题包括：固定 token/FLOP 预算下顺序长 CoT 与并行采样如何最优切换；如何训练能随采样规模扩展的验证器；RLVR 能否从数学代码迁移到开放域而不损害通用能力；以及 CoT 在何种条件下可作为可信的监控接口。（局限：现有证据多来自小规模或单一基准，缺乏统一计算口径与忠实性度量，答案仍将随模型与任务而变化。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 推理能力强化与验证器
- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理
- 具身智能算法工程师（`embodied`）：前沿 · 具身基础模型与真实数据

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
