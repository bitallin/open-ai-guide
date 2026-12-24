# 写作简报 · 监督微调与指令数据

- 主题 ID：`core.posttrain.sft`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/sft.md`
- 单元目录：`src/content/handbook/core/posttrain/sft/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, core.pretrain.sources, fnd.ml.learning
- 相关主题：core.posttrain.reward, core.posttrain.eval, core.posttrain.peft, core.rl.rlvr
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

监督微调（SFT）把预训练语言模型从通用的下一词预测器塑造成遵循指令的助手，核心在于指令—响应数据的构造与优化约定。它既决定模型初始的格式、语气与交互协议，也为后续偏好优化提供初始策略；主要争论集中在人工示范与合成数据的取舍、任务多样性、数据规模与质量（FLAN 多任务扩展与 LIMA 精选假说的分野），以及过拟合和能力回退。

## 本模块知识单元（按顺序写独立文件）

### 1. 指令微调的目标与样本格式（`core.posttrain.sft.objective`）
- 文件：`src/content/handbook/core/posttrain/sft/objective.md`
- order：1
- 摘要：SFT 通常仍以自回归似然为目标，但把输入组织为 prompt/response 的对话格式，并常在回答 token 上计算损失。它拟合的是给定指令条件下的条件分布 p(y|x)，而不是直接优化帮助性；掩码方式、对话模板与终止符设计会显著影响学习信号与后续阶段的一致性。
- 必须覆盖的要点：
  - 最小化条件负对数似然 −log p(y|x)，即对指令数据做加权最大似然；数据的分布决定模型的归纳偏置是模仿示范
  - 损失掩码只对 response token 计损失可避免模型浪费容量复制 prompt，但会改变有效 token 数与梯度权重
  - system/user/assistant 的角色标记、模板与 EOS 约定成为跨 SFT、DPO 与 RL 阶段共享的接口
  - 目标并不等价于最大化人类偏好或正确性，只是把示范中的格式、风格与知识调用方式压缩进策略
- 绑定来源 ID：instructgpt-2022

### 2. 指令数据的构造：人工示范、模板与合成（`core.posttrain.sft.data`）
- 文件：`src/content/handbook/core/posttrain/sft/data.md`
- order：2
- 摘要：指令数据来源决定 SFT 覆盖的任务分布：InstructGPT 使用标注员撰写的示范，FLAN 将既有 NLP 任务改写成自然语言指令模板，Self-Instruct 则以少量种子自举生成指令—输入—输出三元组。实际配方通常混合人工高质量种子、模板化任务与经过过滤的合成数据，并执行去重和污染检查。
- 必须覆盖的要点：
  - 人工示范质量高但成本高、任务覆盖窄；FLAN 用数十类任务模板与多任务训练换取零样本迁移
  - Self-Instruct 让模型从少量种子指令生成新指令与输出，再用 ROUGE 重叠、格式规则等启发式筛除低质或重复项
  - 合成数据需要多轮过滤（正确性、格式、重复、毒性）并结合强模型重写与难度分层，否则会放大模型既有偏差
  - 数据配比需平衡知识问答、推理、代码、多轮对话与安全拒答，避免单一模板导致模板化过拟合
- 绑定来源 ID：flan-2021、self-instruct-2022

### 3. 数据规模与质量：多任务定标到 LIMA 假说（`core.posttrain.sft.scaling`）
- 文件：`src/content/handbook/core/posttrain/sft/scaling.md`
- order：3
- 摘要：FLAN 路线强调任务数量、模板多样性与多任务训练带来零样本迁移；LIMA 仅用约 1000 条人工精选样本就得到有竞争力的对齐效果，并提出“表层对齐假说”：知识已在预训练获得，SFT 主要学习格式与交互风格。两者共同指向质量、多样性与去重之间的平衡，而非简单堆叠样本量。
- 必须覆盖的要点：
  - LIMA 的 1000 条样本刻意覆盖写作、问答、代码、工具等类别，论证少量高质量示范可激活预训练能力
  - 表层对齐假说预测 SFT 几乎不增加新知识，但难以解释复杂工具使用与长程规划能力的形成
  - 过多 epoch 或过大学习率会引发记忆化，表现为重复、模板化输出与分布外泛化退化
  - 指令数据去重与基准去污染是防止评测虚高、保持泛化评估有效的前提
- 绑定来源 ID：lima-2023

### 4. 训练配方与多阶段衔接（`core.posttrain.sft.recipe`）
- 文件：`src/content/handbook/core/posttrain/sft/recipe.md`
- order：4
- 摘要：SFT 的工程选择包括学习率与训练轮数、样本打包与截断、全参数或参数高效更新、特殊 token 与模板，以及如何与偏好优化和推理强化学习衔接。SFT 既是最小可行后训练步骤，也是 RLHF、DPO 与 RLVR 的初始策略与格式基线，其质量会传导到所有后续阶段。
- 必须覆盖的要点：
  - 学习率通常比预训练高一个量级但 epoch 少（约 1–3）；过度训练会降低训练损失却损害泛化
  - 样本打包与 prompt masking 影响吞吐与梯度噪声，截断长回答会系统性惩罚长输出并扭曲偏好
  - SFT 初始策略决定后续 RL 的探索分布以及奖励模型可被利用的起点
  - 多阶段配方（持续预训练 → SFT → 偏好优化 → 强化学习 → 安全微调）需要逐阶段测量能力回退与遗忘
- 绑定来源 ID：instructgpt-2022、tulu3-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `flan-2021` · paper · 2021 · Finetuned Language Models Are Zero-Shot Learners — Jason Wei et al.；同行评议；FLAN 多任务模板指令微调原始论文 https://arxiv.org/abs/2109.01652
- `lima-2023` · paper · 2023 · LIMA: Less Is More for Alignment — Chunting Zhou et al.；同行评议；1000 条精选样本与表层对齐假说 https://arxiv.org/abs/2305.11206

单元绑定来源：
- `flan-2021` · paper · 2021 · Finetuned Language Models Are Zero-Shot Learners — Jason Wei et al.；同行评议；FLAN 多任务模板指令微调原始论文 https://arxiv.org/abs/2109.01652
- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `lima-2023` · paper · 2023 · LIMA: Less Is More for Alignment — Chunting Zhou et al.；同行评议；1000 条精选样本与表层对齐假说 https://arxiv.org/abs/2305.11206
- `self-instruct-2022` · paper · 2022 · Self-Instruct: Aligning Language Models with Self-Generated Instructions — Wang et al.；同行评议（ACL 2023）；自生成指令数据流水线 https://arxiv.org/abs/2212.10560
- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124

## 技术演进上下文

- 阶段「问题背景」：预训练模型只优化语料上的下一词分布，并不学习意图：它可能续写有害内容、忽视指令、给出冗长或不切题的回答。要成为助手，需要把“什么算好回答”的外部偏好变成训练信号，由此引出指令示范、成对偏好与行为约束三类数据，以及如何在保持预训练知识与推理能力的同时改变行为的问题。（局限：人类偏好难以完整表述，标注成本随任务与规模增长，而“好回答”的定义随任务与人群变化。）
- 阶段「理论基础」：监督微调把指令遵循表述为条件分布拟合；偏好学习进一步假设成对判断来自潜在标量奖励（Bradley–Terry），RLHF 在 KL 正则下求解最优策略，形成“奖励模型 + 策略优化”的框架，也为 DPO 的隐式奖励闭式推导与对齐理论中的可辨识性讨论提供出发点。（局限：偏好可传递、标量效用可表示与离线分布一致等假设在真实数据中常被违反。）
- 阶段「早期方法」：2017–2022 年间，Christiano 用成对比较学习奖励函数，Ziegler 与 Stiennon 把强化学习用于语言生成与摘要，InstructGPT 确立 SFT→奖励模型→PPO 的三阶段流水线；另一路径上 FLAN 以多任务模板、Self-Instruct 以模型自举生成指令，探索低成本扩展指令微调覆盖面的方式。（局限：三阶段流水线依赖昂贵人工标注与难以稳定的 PPO，奖励模型的覆盖和容量也限制了扩展。）
- 阶段「当前主流」：2024–2025 年的开源与工业配方趋于多阶段流水线：持续预训练与 SFT 之后，组合偏好优化、可验证奖励强化学习与安全微调；Tulu 3、Llama 3 等报告公开数据配比、KL 调度与逐阶段消融，评估也从单一胜率扩展到能力回退、安全红队与校准，并强调训练数据的透明度。（局限：阶段叠加造成归因困难，能力税、过度拒答与奖励过优化随规模和优化强度放大。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 指令微调与参数高效训练
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
