# 写作简报 · 参数高效微调与蒸馏

- 主题 ID：`core.posttrain.peft`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/peft.md`
- 单元目录：`src/content/handbook/core/posttrain/peft/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.sft, fnd.dl.neural
- 相关主题：sys.train.memory, core.posttrain.eval, core.rl.llm-rl
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

参数高效微调与蒸馏用更少的可训练参数或外部教师信号适配大模型：LoRA 以低秩分解注入可训练增量，QLoRA 叠加 4-bit 量化与分页优化器，使单卡微调大模型成为可能；蒸馏则以教师 logits 或生成序列为监督，构造小模型或合成数据。它们决定后训练的成本边界、多适配器复用方式与能力迁移路径。

## 本模块知识单元（按顺序写独立文件）

### 1. 适配器与低秩分解：LoRA 机制（`core.posttrain.peft.lora`）
- 文件：`src/content/handbook/core/posttrain/peft/lora.md`
- order：1
- 摘要：LoRA 冻结预训练权重 W，将更新写为低秩分解 ΔW = BA，其中 B、A 的秩 r 远小于维度 d，通常对注意力投影等特定线性层注入。B 以零初始化、A 随机初始化使初始更新为零；推理时可将 BA 合并回 W，不增加延迟。它把需要训练的参数与优化器状态降低数个量级。
- 必须覆盖的要点：
  - 前向为 h = Wx + (α/r)·B(Ax)，α 缩放控制增量尺度；初始 BA=0 保证从原始模型出发
  - 可训练参数量约为 O(r·d)，显著低于全量微调；r 常取 8–64，需在目标模块集合上调参
  - 冻结主干保留预训练知识，减少灾难性遗忘与优化器显存；推理时可合并权重避免额外延迟
  - 局限是低秩容量有限、不同任务需分别保存适配器，且长链式任务与领域迁移可能不及全参微调
- 绑定来源 ID：lora-2021

### 2. 量化微调与显存预算（`core.posttrain.peft.qlora`）
- 文件：`src/content/handbook/core/posttrain/peft/qlora.md`
- order：2
- 摘要：QLoRA 在冻结的 4-bit 量化底座上训练 LoRA 适配器，使用 NF4 数据格式假设权重近似正态分布，结合双重量化压缩量化常数，并用分页优化器在显存尖峰时把优化器状态换出到 CPU。它让 65B 级模型可在单张 48GB GPU 上微调，而性能接近 16-bit 微调。
- 必须覆盖的要点：
  - NF4 是信息论上接近最优的 4-bit 分位表示，配合逐块缩放使量化误差适合正态权重
  - 双重量化对量化常数再次量化以节省约 0.37 bit/参数的额外开销；分页优化器用统一内存防止 OOM
  - 存储的是基座、训练的是 LoRA 适配器；基座量化误差会限制可达到的上限，需对比 16-bit 基线
  - 显存预算还包括激活与序列长度、梯度检查点、batch 与优化器状态，量化只降低权重部分
- 绑定来源 ID：qlora-2023

### 3. 知识蒸馏与合成监督（`core.posttrain.peft.distill`）
- 文件：`src/content/handbook/core/posttrain/peft/distill.md`
- order：3
- 摘要：知识蒸馏用教师模型的软标签（带温度的 logits）或生成序列监督学生：Hinton 等人指出软目标携带类间相似性信息，可在小模型上保留教师泛化。大模型时代蒸馏扩展为序列级蒸馏、思维链蒸馏与用教师合成指令/回答数据，但会放大教师错误与风格偏差，需关注许可与能力上限。
- 必须覆盖的要点：
  - 经典 KD 损失为学生与教师的温度软化分布交叉熵，温度 T 越高软目标越平滑、暴露暗知识
  - 序列级蒸馏以教师输出为硬目标做 SFT；CoT 蒸馏可让学生模仿推理路径而非仅答案
  - 用强教师生成合成数据可低成本扩充指令与推理数据，但存在错误传播、同质化与许可限制
  - 学生能力受教师上界与数据多样性约束；蒸馏得到的 SFT 初始策略会影响后续 RL 的可塑性
- 绑定来源 ID：hinton-kd-2015、self-instruct-2022

### 4. 方法选择、复用与代价（`core.posttrain.peft.tradeoff`）
- 文件：`src/content/handbook/core/posttrain/peft/tradeoff.md`
- order：4
- 摘要：选择全参微调、LoRA、QLoRA 或蒸馏取决于显存、算力、任务难度与部署要求。LoRA 便于多任务适配器热插拔与联邦式存储，量化降低硬件门槛但可能损失精度；蒸馏把知识固化到更小模型或数据中。评估时要区分训练收益来自新增知识、格式模仿还是更强的教师信号。
- 必须覆盖的要点：
  - LoRA 与全参微调的差距随任务难度、数据量与目标模块覆盖变化，简单任务可持平、复杂推理常落后
  - 多适配器可共享同一底座并按请求路由，降低多租户部署成本，但需管理版本与合并策略
  - 量化底座加 LoRA 的性价比高，但需在目标任务上验证与 16-bit 的精度差与校准变化
  - 蒸馏可作为生成合成数据、压缩模型或自蒸馏提升稳定性的手段，需记录教师来源与污染风险
- 绑定来源 ID：lora-2021、qlora-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `lora-2021` · paper · 2021 · LoRA: Low-Rank Adaptation of Large Language Models — Edward J. Hu et al.；同行评议；低秩适配器原始论文 https://arxiv.org/abs/2106.09685
- `qlora-2023` · paper · 2023 · QLoRA: Efficient Finetuning of Quantized LLMs — Tim Dettmers et al.；同行评议；4-bit 量化底座上的 LoRA 微调 https://arxiv.org/abs/2305.14314
- `hinton-kd-2015` · paper · 2015 · Distilling the Knowledge in a Neural Network — Geoffrey Hinton et al.；预印本；知识蒸馏的经典表述 https://arxiv.org/abs/1503.02531

单元绑定来源：
- `hinton-kd-2015` · paper · 2015 · Distilling the Knowledge in a Neural Network — Geoffrey Hinton et al.；预印本；知识蒸馏的经典表述 https://arxiv.org/abs/1503.02531
- `lora-2021` · paper · 2021 · LoRA: Low-Rank Adaptation of Large Language Models — Edward J. Hu et al.；同行评议；低秩适配器原始论文 https://arxiv.org/abs/2106.09685
- `qlora-2023` · paper · 2023 · QLoRA: Efficient Finetuning of Quantized LLMs — Tim Dettmers et al.；同行评议；4-bit 量化底座上的 LoRA 微调 https://arxiv.org/abs/2305.14314
- `self-instruct-2022` · paper · 2022 · Self-Instruct: Aligning Language Models with Self-Generated Instructions — Wang et al.；同行评议（ACL 2023）；自生成指令数据流水线 https://arxiv.org/abs/2212.10560

## 技术演进上下文

- 阶段「方法分化」：此后方法分化为多条并行路线：在线 PPO/RLVR 与离线 DPO、IPO、KTO、ORPO、SimPO；人类反馈与 AI 反馈及宪法式规范；全参微调与 LoRA、QLoRA、蒸馏；通用偏好奖励与可验证奖励。安全后训练也逐步从通用能力训练中分阶段抽出，以显式红队与规范推理处理拒答行为。（局限：路线间的数据、计算预算与评测协议不一致，跨论文比较常把预算差异误读为方法优势。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 指令微调与参数高效训练
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
