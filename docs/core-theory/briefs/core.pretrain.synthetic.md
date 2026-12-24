# 写作简报 · 合成数据

- 主题 ID：`core.pretrain.synthetic`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/synthetic.md`
- 单元目录：`src/content/handbook/core/pretrain/synthetic/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.sources, core.pretrain.quality
- 相关主题：core.pretrain.mixture, core.pretrain.midtrain, core.posttrain.sft, core.pretrain.scaling
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

合成数据用模型或模板生成训练文本，试图以低成本扩展数据规模与难度。Phi 系列用合成教材、TinyStories 用简单故事、Self-Instruct 与 ReST-EM 用自生成指令或推理数据；Cosmopedia 式流水线按主题生成教科书。其争议集中在模型崩溃、分布尾部丢失、多样性不足、基准污染与收益能否外推到真实数据，证据多来自小规模或特定领域实验。

## 本模块知识单元（按顺序写独立文件）

### 1. 为什么使用合成数据：规模、难度与分布控制（`core.pretrain.synthetic.motivation`）
- 文件：`src/content/handbook/core/pretrain/synthetic/motivation.md`
- order：1
- 摘要：高质量真实数据有限且清洗昂贵，合成数据可定向生成教材、对话、代码与推理步骤，控制难度、风格与主题分布。Phi 用模型生成的教科书式语料训练小模型，TinyStories 用合成简单故事研究小模型能力；但合成内容的真实性、覆盖面与许可仍需审计。
- 必须覆盖的要点：
  - 真实高质量语料有限，合成可定向补充稀缺领域与难度层级
  - Phi 以教科书式合成文本训练 1.3B 模型，强调数据质量而非数量
  - TinyStories 用合成简单故事剥离复杂性，研究小模型的语言能力边界
  - 合成文本可能缺乏事实根基、多样性不足，需与真实数据混合
- 绑定来源 ID：phi-2023、tinystories-2023

### 2. 生成流水线：指令、自训练与过滤（`core.pretrain.synthetic.pipelines`）
- 文件：`src/content/handbook/core/pretrain/synthetic/pipelines.md`
- order：2
- 摘要：Self-Instruct 让模型从种子任务生成新指令与回答并过滤低质样本；ReST-EM 通过采样、过滤与微调迭代放大可验证任务数据；教科书流水线按主题提示生成内容并去重。流水线通常包含提示模板、多样性控制、质量分类器、去重与防污染检查。
- 必须覆盖的要点：
  - 从少量种子任务出发，提示模型生成新指令、输入与输出
  - 过滤低质/重复样本与去重可显著影响合成数据有效性
  - ReST-EM 在可验证任务上反复采样、筛选并微调模型放大数据
  - 合成数据发布前需做基准去污染与许可审查
- 绑定来源 ID：self-instruct-2022、restem-2023

### 3. 模型崩溃、自消费与尾部丢失（`core.pretrain.synthetic.risks`）
- 文件：`src/content/handbook/core/pretrain/synthetic/risks.md`
- order：3
- 摘要：递归训练在生成数据上会丢失分布尾部与罕见事件，导致模型退化；完全自消费可导致模型崩溃（MAD、Curse of Recursion）。保留真实数据、累积而非替换合成数据、控制合成比例可缓解；但大规模长期效应与理论条件仍有争议。
- 必须覆盖的要点：
  - 递归训练会逐代丢失分布尾部与罕见事件，产生模型崩溃
  - 自消费生成模型会收敛到低多样性、低质量的分布
  - 累积真实与合成数据可避免崩溃，但合成比例与迭代轮次需控制
  - 理论预测依赖分布假设，与大规模真实预训练仍有差距
- 绑定来源 ID：curse-2023、mad-2023

### 4. 收益证据、局限与小规模争议（`core.pretrain.synthetic.evidence`）
- 文件：`src/content/handbook/core/pretrain/synthetic/evidence.md`
- order：4
- 摘要：合成数据在代码、数学、指令跟随等可验证领域收益较稳定，但 Phi 等方法声称小模型超越更大模型的结果依赖基准选择，且难以区分数据质量、训练轮次与评测污染。合成数据可能放大模型偏差、缺乏长尾事实，其规模扩展是否持续有效尚无定论。
- 必须覆盖的要点：
  - 可验证领域（代码、数学）中合成数据收益较易复现
  - Phi-1 结果依赖基准、去重与训练细节，存在评测污染质疑
  - 合成数据可能继承教师模型偏差并缺少长尾事实
  - 小规模消融不能直接外推到万亿 token 预训练
- 绑定来源 ID：phi-2023、phi15-2023

### 5. 前沿：蒸馏、验证与程序化生成（`core.pretrain.synthetic.frontier`）
- 文件：`src/content/handbook/core/pretrain/synthetic/frontier.md`
- order：5
- 摘要：2024–2026 的合成数据更强调可验证性：程序生成代码或数学题、执行反馈筛解、强模型蒸馏弱模型、合成推理链与工具轨迹；同时用模型集合与规则验证降低错误。挑战包括教师偏差、许可、数据追溯与评测饱和，合成数据与真实数据的最优配比仍是开放问题。
- 必须覆盖的要点：
  - 强到弱蒸馏把大模型的输出作为小模型训练数据
  - 程序生成题目与执行反馈可提供可验证的合成推理数据
  - 推理链与工具轨迹合成需控制错误传播与格式一致性
  - 合成数据需可追溯、去污染并与真实数据按比例混合
- 绑定来源 ID：gemma2-2024、qwen3-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `phi-2023` · paper · 2023 · Textbooks Are All You Need — Gunasekar et al.；预印本；合成教材数据训练 1.3B phi-1，数据质量主张存在小规模争议 https://arxiv.org/abs/2306.11644
- `self-instruct-2022` · paper · 2022 · Self-Instruct: Aligning Language Models with Self-Generated Instructions — Wang et al.；同行评议（ACL 2023）；自生成指令数据流水线 https://arxiv.org/abs/2212.10560
- `curse-2023` · paper · 2023 · The Curse of Recursion: Training on Generated Data Makes Models Forget — Shumailov et al.；预印本；递归训练导致分布尾部丢失的模型崩溃现象 https://arxiv.org/abs/2305.17493

单元绑定来源：
- `curse-2023` · paper · 2023 · The Curse of Recursion: Training on Generated Data Makes Models Forget — Shumailov et al.；预印本；递归训练导致分布尾部丢失的模型崩溃现象 https://arxiv.org/abs/2305.17493
- `gemma2-2024` · report · 2024 · Gemma 2: Improving Open Language Models at a Practical Size — Gemma Team；技术报告（预印本）；滑动窗口/全注意力交替、logit soft-capping、蒸馏 https://arxiv.org/abs/2408.00118
- `mad-2023` · paper · 2023 · Self-Consuming Generative Models Go MAD — Alemohammad et al.；同行评议（ICLR 2024）；自消费生成模型的退化与稀释 https://arxiv.org/abs/2307.01850
- `phi-2023` · paper · 2023 · Textbooks Are All You Need — Gunasekar et al.；预印本；合成教材数据训练 1.3B phi-1，数据质量主张存在小规模争议 https://arxiv.org/abs/2306.11644
- `phi15-2023` · paper · 2023 · Textbooks Are All You Need II: phi-1.5 technical report — Li et al.；预印本；合成数据训练的 1.3B 模型及局限分析 https://arxiv.org/abs/2309.05463
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388
- `restem-2023` · paper · 2023 · Beyond Human Data: Scaling Self-Training for Problem-Solving with Language Models — Singh et al.；预印本；自训练+过滤的合成数据放大（ReST^EM） https://arxiv.org/abs/2312.06585
- `self-instruct-2022` · paper · 2022 · Self-Instruct: Aligning Language Models with Self-Generated Instructions — Wang et al.；同行评议（ACL 2023）；自生成指令数据流水线 https://arxiv.org/abs/2212.10560
- `tinystories-2023` · paper · 2023 · TinyStories: How Small Can Language Models Be and Still Speak Coherent English? — Eldan, Li；预印本；用合成简单故事研究小模型能力与数据分布 https://arxiv.org/abs/2305.07759

## 技术演进上下文

- 阶段「方法分化」：预训练路线分化：目标上 decoder-only 自回归成为主流，但 encoder-only、encoder-decoder、FIM 与多 token 预测仍有空间；规模上稠密与 MoE、全精度与低精度、固定训练长度与过训练及推理最优并存；数据上网页过滤、精选高质量、合成数据与领域 mid-training 形成不同配比。（局限：各路线依赖不同数据与算力口径，最优方案随部署成本与任务变化，难以直接比较。）
- 阶段「前沿探索」：前沿围绕数据墙与可持续扩展：重复训练、累积真实与合成数据、模型崩溃缓解、可验证合成数据与多模态及私有数据；缩放律向 MoE、词表、精度、推理成本与测试时计算扩展；评测方法学应对污染、饱和与突现指标争议；2025–2026 年还出现 MoE upcycling 缩放与门控理论等新线索。（局限：外推假设常在新数据分布或架构上失效，合成数据长期效应与稀疏模型效率仍有争议。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 数据深水区：去重、合成与持续训练
- 大模型数据工程师（`data`）：核心阶段 · 配比、合成数据与课程

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
