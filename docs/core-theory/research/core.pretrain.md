# core.pretrain · 预训练与数据 · 调研记录

调研日期：2026-12-24 · 范围：`core.pretrain`（13 个主题、56 个知识单元） · 方法：审查 `domains/core.json` 的主题/单元/先修、`storylines.json`、`paths.json` 与 `sources.json` 的来源元数据；对照 `output/source-verification.json` 中本方向 arXiv、技术报告与官方页的核验状态；重点复核 2023–2026 的数据受限、配比、合成数据、非标准学习率日程与评测方法学工作。对未读到实验细节的报告只引用其明确披露的配置，不补写未经查证的数值。

## 1. 知识树审计

方向围绕“用什么目标、在什么数据上、以什么资源与优化方式训练基座模型，以及怎样判断训练结果可信”。现有 13 个主题形成完整生命周期：

1. `objective`：AR、MLM/去噪、目标比较与 decoder-only 收敛、FIM/MTP。
2. `sources`：Common Crawl 网页、书籍/百科/学术/代码、token 口径与组成审计、许可与治理。
3. `quality`：语言识别、正文抽取、启发式规则、分类器过滤、质量—多样性权衡。
4. `dedup`：精确/近似去重、基准污染、隐私与成员推断。
5. `mixture`：DoReMi、Data Mixing Laws、RegMix、DSIR、退火与课程。
6. `scaling`：Kaplan、Chinchilla、固定预算日程/过训练、数据受限重复、MoE/词表/精度修正。
7. `optim`：AdamW/Adafactor、warmup/调度、批大小—学习率耦合、梯度裁剪、μP、loss spike。
8. `batch`：packing、文档边界掩码、padding/截断、全局批大小、梯度累积、数据排序。
9. `synthetic`：合成教材、自我博弈/指令、模型崩溃与累积真实/合成数据。
10. `midtrain`：持续预训练、长上下文、退火、领域适应与遗忘。
11. `eval`：验证损失/困惑度、下下游、bits-per-byte、污染、统计与外推。
12. `reports`：GPT-3/Gopher/Chinchilla、Llama/Qwen/Gemma/DeepSeek 等技术报告与批判性阅读。
13. `frontier`：数据墙、重复/合成、低精度、推理感知缩放、评测方法学。

未发现需要新建的独立主题；但写作时必须处理三组边界：① `scaling` 讲经验幂律与预算分配，`optim` 讲优化器/稳定性，不要把训练配方差异误读为缩放律修正；② `synthetic` 讨论生成方法与分布风险，`midtrain`/`reports` 只把合成数据作为具体配方的一部分；③ `eval` 的评测方法学与 `core.pretrain.frontier`、`ev.eval.dynamic` 交叉，本方向不重复评测域的理论，只讨论预训练场景特有的污染、PPL/bpb 与算力口径。

## 2. 必须澄清的表述

- **Kaplan vs Chinchilla**：Kaplan 2020 的幂律与配比建议依赖特定学习率日程/拟合协议；Chinchilla 2022 用多方法估计计算最优约 20 token/参数并训练 70B 模型，但“20”不是普适常数——词表、架构、数据质量、推理成本与训练日程都会改变最优点。Llama 3 等主动“过训练”是为降低推理成本，不是推翻 Chinchilla，而是改变了优化目标（见 `inference-optimal-2024`、`beyond-horizon-2024`）。
- **数据重复**：`data-constrained-2023` 报告有限 epoch 内重复数据仍有价值但收益递减，约 4 epoch 后边际价值显著下降；该结论依赖其模型/数据设定，不能直接套到所有语料（尤其是低资源语言与代码），也不意味着重复无限安全。
- **合成数据与模型崩溃**：`collapse-2024` 指出在保留真实数据并累积合成数据等条件下，递归训练不一定必然崩溃；这与“模型崩溃不可避免”的强断言不同。正文需区分模型崩溃的机制、实验条件与缓解方案，不把特定结果推广为合成数据普遍安全。
- **缩放与突现**：`observational-scaling-2024` 等主张用观测方法预测能力/性能，但对外推假设、评测饱和、指标不连续（mirage 之争）存在争议；应并列呈现而不是把“能力平滑涌现”写成定论。
- **调度与优化**：WSD、cosine、常数+冷却与 warmup 的收益依赖 batch/模型/步数；`minicpm-2024`、`beyond-horizon-2024` 等预印本/技术报告提供具体配方，不能当作跨规模定理。
- **数据治理**：公开可见不等于可任意用于训练，遵守 robots.txt 不等于获得版权许可；许可兼容、PII、记忆与基准污染是不同风险，数据卡与审计记录需覆盖来源、许可、处理版本与删除/退出机制。

## 3. 2024–2026 前沿与来源状态

- 数据与配比：`fineweb-2024`（15T token 开放网页与过滤消融）、`dclm-2024`（DCLM 基线/数据池）、`dolma-2024`（约 3T token 开放语料与许可）、`mixing-laws-2024`（数据混合律）、`regmix-2024`（配比回归）、`collapse-2024`（递归训练与累积数据条件）。
- 缩放与预算：`beyond-horizon-2024`（固定 token 预算下模型尺寸/训练时长与常数学习率+冷却）、`inference-optimal-2024`（推理成本纳入缩放）、`data-constrained-2023`（重复数据）、`moe-scaling-2024`/`upcycling-2025`（稀疏扩展）、`vocab-scaling-2024`、`precision-scaling-2024`（词表/精度维度）。
- 训练与模型报告：`llama3-2024`（15T token、128K 词表、长上下文阶段）、`olmo-2024`/`olmo2-2024`（开放数据/代码/检查点与两阶段训练）、`minicpm-2024`（WSD 与过训练小模型）、`deepseek-v3-2024`（FP8、MoE、MTP、无辅助损失均衡，技术报告需独立复现）、`gemma2-2024`/`gemma3-2025`、`qwen3-2025`。
- 评测与可信度：`observational-scaling-2024`、`benchleaking-2026`（预印本，报告基准污染上升，使用其趋势时需核对定义与数据）、`wimbd-2023`（大规模数据审计）。

证据分级：上述工作大多为 2024–2026 预印本或技术报告；少量为同行评议（如特定数据集/方法论文）。正文引用时标明类型与实验范围，避免把厂商报告中的“最佳结果”当作普遍缩放律或安全保证。数据统计（如 token 数、epoch 数、模型参数）均需带来源版本与口径。

## 4. 单元写作与审读提示

- 每个单元必须给出一个可复算例子（token/算力/FLOPs 预算、重复率/污染率、混合配比、损失/学习率日程、batch token 数等），并写清假设；至少一张比较表、三条误区/反例、3–5 道递进自测。
- `scaling` 需区分 N（总参数/激活参数）、D（训练 token）、C（训练 FLOPs）以及推理成本；不要把 20 token/参数写成普适常数；MoE 与 upcycling 必须说明激活参数与总参数的差异。
- `optim`/`batch` 需把数值稳定性、warmup/调度、batch size/lr、梯度累积、packing/文档边界与 loss spike 的因果链讲清；优化器与架构（Pre-LN、QK-Norm、soft-capping）相互作用，训练配方不是单因素定律。
- `eval`/`reports`/`frontier` 要区分 PPL、bits-per-byte、下游准确率、上下文学习与缩放外推；同一基准的变化需排除污染与提示格式差异，并报告不确定性。
- 岗位路径：预训练工程师侧重 `objective/scaling/optim/batch`，数据工程师侧重 `sources/quality/dedup/mixture/synthetic`，评估与安全岗位需理解 `eval/frontier` 的污染与泄露风险，算法研究员连接所有主题。边界与 `core.token.*`（分词/词表）、`core.arch.*`（架构）、`ev.eval.*`（评测理论）和 `sys.train.*`（系统实现）明确交叉引用，不重复推导。
