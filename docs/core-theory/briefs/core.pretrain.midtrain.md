# 写作简报 · 持续预训练与 Mid-training

- 主题 ID：`core.pretrain.midtrain`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/midtrain.md`
- 单元目录：`src/content/handbook/core/pretrain/midtrain/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, core.pretrain.mixture
- 相关主题：core.pretrain.scaling, core.pretrain.synthetic, core.posttrain.sft, core.arch.position
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Mid-training（持续预训练或中期训练）位于主预训练与后训练之间，用有针对性数据与目标把通用基座塑造成特定能力与更长上下文。典型阶段包括长上下文扩展、高质量退火、数学/代码/推理数据混入、指令格式预热与领域适应。代表实践见 Llama 3、OLMo 2、Qwen、Gemma 与 MiniCPM 的技术报告；核心权衡是能力提升、灾难性遗忘与评测污染，且缺乏统一定义与可比协议。

## 本模块知识单元（按顺序写独立文件）

### 1. 定位与阶段划分（`core.pretrain.midtrain.definition`）
- 文件：`src/content/handbook/core/pretrain/midtrain/definition.md`
- order：1
- 摘要：Mid-training 通常指预训练完成后的继续训练：使用更小、更精选或合成的数据，持续更新全部或大多数参数，目标从语言建模扩展到长上下文、代码、数学、推理与工具使用。它不同于 LoRA 等参数高效微调，也不等同于 SFT/RLHF；不同报告对阶段边界与名称并不一致。
- 必须覆盖的要点：
  - 位于主预训练与后训练之间，仍以语言建模类目标持续更新参数
  - 通常使用更精选、更小规模或合成数据，更新全部或多数参数
  - 与参数高效微调不同，mid-training 往往改变基础通用能力
  - OLMo 2 等报告把 mid-training 作为独立阶段并公开数据与消融
- 绑定来源 ID：olmo2-2024、dont-stop-2020

### 2. 长上下文 mid-training（`core.pretrain.midtrain.longctx`）
- 文件：`src/content/handbook/core/pretrain/midtrain/longctx.md`
- order：2
- 摘要：扩展上下文通常先用位置插值或 YaRN 调整 RoPE，再以长文档继续训练，配合文档打包、长度渐进与长上下文数据混合。Llama 3 将上下文从 8K 扩到 128K 并做长上下文继续训练；Gemma 3 等也把长上下文作为阶段目标。关键在于长距离检索、位置泛化与短任务性能不退化。
- 必须覆盖的要点：
  - 先通过位置插值、YaRN 或基频调整扩展 RoPE 可表示范围
  - 用长文档语料继续训练，并逐步增加序列长度以稳定优化
  - 需同时评估长距离检索、长文档推理与原始短任务是否回退
  - 长上下文评测应区分真实文档与拼接样本，防止格式捷径
- 绑定来源 ID：llama3-2024、yarn-2023

### 3. 退火、数据混合与领域适应（`core.pretrain.midtrain.annealing`）
- 文件：`src/content/handbook/core/pretrain/midtrain/annealing.md`
- order：3
- 摘要：Mid-training 常通过提高高质量、数学、代码与合成数据比例并配合学习率退火，提升目标能力。DAPT/TAPT 表明领域继续预训练可在小模型上显著涨点；MiniCPM 等工作将 WSD 调度与退火结合。但继续训练容易过拟合小数据、遗忘通用能力，需混合通用语料与多任务评测。
- 必须覆盖的要点：
  - 退火阶段切换高质量、数学、代码与合成数据并降低学习率
  - DAPT/TAPT 通过领域与任务语料继续预训练提升下游表现
  - WSD 调度在稳定段后可接短促退火，便于分阶段继续训练
  - 继续训练需混合通用数据并监控灾难性遗忘
- 绑定来源 ID：dont-stop-2020、minicpm-2024

### 4. 目标与数据形态：FIM、合成与推理（`core.pretrain.midtrain.objectives`）
- 文件：`src/content/handbook/core/pretrain/midtrain/objectives.md`
- order：4
- 摘要：Mid-training 阶段常加入 FIM 以支持代码补全、加入合成教材与推理数据、以及长对话或工具轨迹。目标可以是标准自回归、FIM、多 token 预测或带思考格式的预训练数据；数据形态需与后训练模板衔接，避免预训练与后训练的格式不一致。
- 必须覆盖的要点：
  - FIM 训练使基座具备代码中间补全与编辑能力
  - 合成教材、推理链、长对话与工具轨迹常在此阶段加入
  - 数据格式需与后训练聊天模板、特殊 token 对齐
  - 多 token 预测等辅助目标可作为预训练信号扩展
- 绑定来源 ID：fim-2022

### 5. 证据、遗忘与评测挑战（`core.pretrain.midtrain.evidence`）
- 文件：`src/content/handbook/core/pretrain/midtrain/evidence.md`
- order：5
- 摘要：Mid-training 的收益常与后训练混合、评测集相关；缺少阶段消融时难以归因。继续训练可能造成通用能力回退、灾难性遗忘、基准污染与数据重复；报告需给出阶段数据、步数、学习率、上下文长度与多任务评测。OLMo 2、Qwen3 等报告提供了不同程度的阶段记录，但统一协议仍缺失。
- 必须覆盖的要点：
  - 阶段收益需与后训练贡献分开，否则容易误归因
  - 继续训练可能引发通用能力回退与灾难性遗忘
  - 阶段数据若与评测集重叠会造成污染，需去污染与时间切分
  - 开放模型与检查点有助复现阶段结果，但协议仍不统一
- 绑定来源 ID：olmo2-2024、qwen3-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `olmo2-2024` · report · 2024 · 2 OLMo 2 Furious — OLMo Team；技术报告（预印本）；两阶段预训练+mid-training 与稳定性实践 https://arxiv.org/abs/2501.00656
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `dont-stop-2020` · paper · 2020 · Don't Stop Pretraining: Adapt Language Models to Domains and Tasks — Gururangan et al.；同行评议（ACL 2020）；领域自适应持续预训练（DAPT/TAPT） https://arxiv.org/abs/2004.10964

单元绑定来源：
- `dont-stop-2020` · paper · 2020 · Don't Stop Pretraining: Adapt Language Models to Domains and Tasks — Gururangan et al.；同行评议（ACL 2020）；领域自适应持续预训练（DAPT/TAPT） https://arxiv.org/abs/2004.10964
- `fim-2022` · paper · 2022 · Efficient Training of Language Models to Fill in the Middle — Bavarian et al.；预印本；FIM 目标与文档级训练/评测细节 https://arxiv.org/abs/2207.14255
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `minicpm-2024` · paper · 2024 · MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies — Hu et al.；预印本；WSD 学习率调度、过训练小模型与数据配比实践 https://arxiv.org/abs/2404.06395
- `olmo2-2024` · report · 2024 · 2 OLMo 2 Furious — OLMo Team；技术报告（预印本）；两阶段预训练+mid-training 与稳定性实践 https://arxiv.org/abs/2501.00656
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388
- `yarn-2023` · paper · 2023 · YaRN: Efficient Context Window Extension of Large Language Models — Peng et al.；同行评议（ICLR 2024）；RoPE 维数分频缩放，兼顾长上下文与效率 https://arxiv.org/abs/2309.00071

## 技术演进上下文

- 阶段「当前主流」：当前基座训练通常包含：大规模清洗去重语料、数万亿 token 的自回归预训练、高质量与合成数据配比、长上下文 mid-training，以及 SFT 与 RLHF 后训练。缩放律（数据受限、推理感知、低精度）用于规划资源；开放模型报告（Llama 3、OLMo 2、DeepSeek-V3、Qwen3）成为可复现与审计的共同基础。（局限：高质量数据接近瓶颈，合成数据与低精度带来新风险，训练成本与能耗仍巨大。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 数据深水区：去重、合成与持续训练
- 大模型数据工程师（`data`）：核心阶段 · 配比、合成数据与课程

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
