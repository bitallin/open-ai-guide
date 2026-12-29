# 大模型预训练工程师岗位指南（Guide）· 课程设计与执行计划

- 开始日期：2026-12-29
- 状态：已完成（10 篇 / 22 章 / 86 页；自动与浏览器验收通过）
- 目标：把 `/guides/pretraining-engineer/` 从参考版落地页重构为从入门到专家的完整在线技术书，与 Agent Harness（73 页）、Agent 应用（69 页）、Agent Infra（80 页）并列。
- 依据：`docs/design/34-guide-system.md`（内容模型与阅读系统）、`docs/design/18-career-guide.md`、`src/data/careers/pretraining-*.json`（35 项能力 / 7 阶段 / 36 道面试题 / 10 个研究前沿 / 6 个演进阶段）、`src/data/knowledge/`（78 个相关主题、352 个知识单元）。
- 参考体验：<https://harness-guide.com/zh/guide/what-is-harness/>（单页一概念、连续阅读、少即是多）；课程与教材（Stanford CS336 Language Modeling from Scratch、CS224N、CMU 11-711、Jurafsky & Martin《Speech and Language Processing》、Goodfellow《Deep Learning》）、技术报告（GPT-3、Gopher、PaLM、Chinchilla、Llama 3、OLMo 2、DeepSeek-V3、Qwen3、Gemma 3、Kimi K2）、经典与 2024–2026 论文（Kaplan、Chinchilla、FlashAttention、RoPE、YaRN、MoE、Mamba、NSA、BLT、LLaDA、Data Mixing Laws、FineWeb/DCLM/Dolma、Muon、FP8/FP4 等）、开源项目（Megatron-LM、DeepSpeed、PyTorch FSDP2、OLMo-core、nanoGPT/llm.c、lm-evaluation-harness、tiktoken、SentencePiece、Triton）与代表性招聘原文。

## 1. 深度调研摘要

### 1.1 岗位与边界

- **岗位样本（A 级企业官方招聘原文）**：Anthropic *Research Engineer, Pretraining Scaling*；Anthropic *Data Infra Engineer, Pretraining*；ByteDance Seed *Research Engineer – Pretraining Infrastructure*；相邻边界样本包括 OpenAI *Research Engineer/Research Scientist – Post Training*；另有 MiniMax 训练框架实习与 DeepSeek 招聘目录（B 级证据）。
- **岗位一句话**：把语料、算力与训练框架组织成**可预测、可复现、可审计**的基座模型训练配方——在预算内控制损失、能力、稳定性、吞吐与风险，并交付检查点、训练报告与决策依据。
- **职责六件事**：能力目标→预算建模；分词器/结构/目标选型；数据配方与版本；并行/精度/批次与稳定性；训练监控、故障定位与恢复；评估审计、报告与检查点移交。
- **与相邻角色分工**：
  - **大模型数据工程师**：语料的采集、抽取、清洗、去重、许可与可追溯管线；预训练工程师决定训练用什么分布、配比、课程与退火，并验证数据选择对损失与能力的影响。
  - **后训练工程师**：SFT、偏好优化、RLHF/RLVR 与行为控制；预训练交付基座的知识、语言、代码/数学潜能、分词器、上下文窗口与稳定收敛的检查点。
  - **AI Infra 工程师**：GPU/加速器性能、集群调度、通信库、内核、编译与平台可用性；预训练工程师对模型负载的并行/精度/批次/重计算配方与端到端效率负责，双方共享瓶颈证据。
  - **大模型算法研究员**：提出新方法与机制假设；预训练工程师把方法变成可规模化的训练配方，验证在真实数据/算力/多阶段流程中的收益与代价。
  - **推理优化工程师**：推理引擎、KV 管理、批处理与量化；预训练阶段决定层数/宽度、GQA/MLA、MoE、词表、上下文长度与目标函数等推理成本相关结构。
- **能力模型**：7 个能力领域（数学/优化/实验 4 项 → 架构/分词/规模 7 项 → 数据/配比/治理 5 项 → 优化/精度/稳定 4 项 → 系统/硬件/性能 5 项 → 评估/交付/判断 5 项 → 前沿/方向 5 项）→ 21 个模块 → 35 项能力（PT-C01…PT-C35）→ 78 个知识主题 / 352 个知识单元；L1–L4 四级资历。

### 1.2 技术演进主线（E1–E6）

1. **E1 2017–2019 可扩展主干与预训练范式**：Transformer、Pre-LN、BERT/GPT/T5 分化，decoder-only 与 next-token 目标逐步收敛。
2. **E2 2020–2021 规模化时代**：Kaplan 缩放律、GPT-3、稀疏 MoE、数据/模型/流水线并行与显存墙（ZeRO、Megatron）。
3. **E3 2022–2023 计算最优与数据质量觉醒**：Chinchilla 修正 20 tokens/param；Gopher/FineWeb 等质量过滤与去重；PaLM 的 loss spike 与稳定性实践。
4. **E4 2023–2024 开放复现、MoE 与长上下文系统化**：Llama/OLMo 类开放配方与工件；DeepSeek-V2 MLA、Mixtral；RoPE 外推与长上下文继续训练；FP8/BF16 与通信重叠。
5. **E5 2024–2025 多目标规模化与后训练协同**：推理感知缩放、数据受限/重复训练、合成数据、mid-training 与退火、MoE 无辅助损失均衡、FP8 生产化。
6. **E6 2025–2026 前沿多元**：FP4 早期验证、Muon/MuonClip 类优化器、长上下文并行、稀疏注意力 NSA、字节级 BLT、扩散/块扩散语言模型、自动化内核与评估科学；主线从“可预测的规模化”转向“多目标约束优化”。

**四条并行路线**：稠密 vs 稀疏（MoE）；精确注意力 vs 高效/替代序列建模；自回归 token 预测 vs 扩散/字节等新范式；数据扩展 vs 合成/重复/多模态增量。四条路线不是替代关系，而是在预算、数据、延迟与风险约束下并存。

### 1.3 方法论与证据分级

- **逆向教学设计（Backward Design）**：先定义专家终局能力与可观测证据，再反推 10 篇、22 章、86 页、贯穿案例与练习。
- **一页一核心问题**：`问题 → 直觉 → 原理 → 示例 → 局限 → 演进`；开头给可复述结论（`Insight`），再展开机制与边界。
- **与原子库分工**：Guide 独立完成主线教学；细粒度定义/推导用 `AtomRef`、`Term` 与 `FurtherReading` 渐进披露，不复制原子正文。
- **事实分层**：经典机制（Transformer、缩放律、优化器）、行业主流（Llama/DeepSeek 类配方、Megatron/FSDP、FP8）、前沿研究（2024–2026 预印本/技术报告）分别标注证据等级；所有数字为教学示意并写明假设。
- **调研限制**：岗位样本偏向头部实验室与基础设施团队；2025–2026 前沿证据多为预印本或作者技术报告；大模型技术报告披露程度不一致，引用时区分“作者报告”与“独立复现”。

## 2. 逆向设计：终局能力

读完并完成练习后，读者能够独立设计、执行、诊断并交付一次基座模型预训练：

1. **岗位判断**：说清预训练与数据、后训练、Infra、研究、推理的边界，把交接写成可检验的配方、检查点与报告。
2. **预算与缩放**：给定 FLOPs、数据与部署约束，用缩放律估算模型/数据/训练时长/成本，并说明假设与失效条件。
3. **架构与分词**：在 dense/MoE、注意力变体、位置编码、归一化与词表之间做有证据的取舍，估算质量、显存、吞吐与部署代价。
4. **数据配方**：设计来源治理、质量过滤、去重、去污染、配比、课程、退火与合成数据验证，证明数据决策的收益。
5. **优化与数值**：配置优化器、学习率日程、批大小、精度与稳定性策略；设计数值验证与长尾能力回归。
6. **分布式系统**：为给定模型/集群设计并行组合，分解显存、通信、气泡与 MFU，定位吞吐与故障瓶颈。
7. **训练运行**：建立可观测性、告警与值班手册，在 loss spike/卡死/NaN/慢卡时完成定位、恢复与复盘。
8. **评估与交付**：设计抗污染、带不确定性的验证与下游评测，写训练报告、做 Go/No-Go、交付可复现检查点。
9. **前沿判断**：把论文主张拆成假设、证据、成本与试点，为新架构、优化器、精度与数据策略给出采用/观望/退出的决策。

**可观测验收**：每页 2–4 条可检验 `outcomes`；每页 Reflection + Exercise + FurtherReading；每页至少一个例子/代码/公式/图/表与一处 Warning/Compare。**六个综合挑战（PC1–PC6）**：① 固定预算内 7B 基座配方；② loss spike 事故复盘；③ 验证损失与下游不一致；④ 数据墙下的扩展策略；⑤ MoE + FP8 训练系统；⑥ 8K→256K 长上下文扩展。

**面试主线**：36 题六类（F 基础 / P 原理 / D 推导 / S 场景 / SD 系统设计 / FU 追问）与第 10 篇四页面试正文一一对应；第 4 篇的评估与交付页提供可追溯的知识底座。

## 3. 贯穿案例：Atlas 基座计划

- **业务**：Meridian Lab 的 Atlas 基座系列，面向编码、数学与多语言场景，为后训练与推理团队提供基座检查点。所有数字为教学示意，不映射任何真实机构的实际配置。
- **失败代价**：一次 6T token 训练因 loss spike 损失两周算力；数据污染让下游分数虚高；KV 结构与词表选错导致推理成本翻倍；检查点缺优化器状态导致恢复后曲线漂移；未清理的 PII/许可问题阻断发布。
- **v0（单卡小实验）**：120M 参数、2B token、单机 8 卡，验证损失闭环与数据管线。
- **v1（7B dense 基座）**：7B 参数、2T token、64 卡、8K 上下文，建立训练配方卡、看板与检查点恢复。
- **v2（数据重构）**：6T token 池，重建质量/去重/去污染/配比/退火流程，固定验证集与污染审计。
- **v3（长上下文）**：8K → 128K，位置调整 + 长文档课程 + 上下文并行，短任务回归。
- **v4（Atlas-MoE 与 FP8）**：70B 总参 / 7B 激活的 MoE，2048 卡，FP8 混合精度与专家并行。
- **v5（生产交付）**：评估门禁、检查点包、模型卡、Go/No-Go 与后训练/推理移交。
- **v6（2027 路线）**：FP4 试点、Muon 类优化器、合成数据与评估有效性实验。

**术语基线**：基座模型、预训练、后训练、mid-training/持续预训练、退火、训练配方、数据配方、缩放律、计算最优、分词器、词表、打包（packing）、文档边界掩码、全局批大小、梯度累积、学习率日程、预热、权重衰减、梯度裁剪、混合精度、激活重计算、数据并行/分片数据并行、张量并行、流水线并行、上下文并行、专家并行、集合通信、MFU、goodput、检查点、断点续训、验证损失、bits-per-byte、去重、去污染、PII、溯源（provenance）、合成数据、模型崩溃、基准污染。

## 4. 全书结构（10 篇 / 22 章 / 86 页）

> 页 slug 发布后不改名。目标每页 1,400–1,900 汉字（下限 1,100，上限 2,600）；每页以 `Insight` 开头，至少一个例子/代码/公式/图/表，一处 `Warning` 或 `Compare`，文末 `Reflection` + `Exercise` + `FurtherReading`，2–4 条 outcomes、2–5 个 atoms。

### 第 1 篇 入门 · 岗位认知（5 页 / 2 章）

先看清预训练工程师交付什么、一天怎么工作、技术主线如何演进，再拿到整本书的阅读地图。

#### 第 1–2 页 · 认识这个岗位

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 1 | `what-is-pretraining-engineer` | 什么是大模型预训练工程师 | 这个岗位交付什么，与数据、后训练、Infra、研究和推理如何分工？ | 训练配方卡的六个字段；数据/算法/系统三角；五个相邻角色边界；Atlas v0 | `core.pretrain.objective`, `core.pretrain.scaling`, `core.pretrain.reports`, `core.pretrain.eval`, `sys.train.frameworks` |
| 2 | `a-day-in-pretraining` | 预训练工程师的一天 | 真实工作日如何从预算评审走到 loss spike 排查、评估与检查点移交？ | WF1–WF8；例会与评审；故障值班；五类交付物；证据文化 | `core.pretrain.reports`, `sys.train.cluster`, `core.pretrain.eval`, `core.pretrain.mixture`, `core.pretrain.optim` |

#### 第 3–5 页 · 演进与阅读地图

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 3 | `pretraining-history` | 从 Transformer 到多目标缩放：技术演进主线 | 每一代预训练为何出现、解决什么、又把瓶颈推到哪里？ | E1–E6 六个阶段；四条并行路线（稠密/MoE、精确/高效注意力、自回归/新范式、数据扩展/合成）；2026 现状 | `core.pretrain.reports`, `core.arch.families`, `core.pretrain.scaling`, `fnd.nlp.lm`, `core.arch.moe`, `core.pretrain.frontier` |
| 4 | `pretraining-principles` | 第一性原理：把训练变成可证伪的工程 | 哪些约束不随模型换代而改变？如何用可证伪假设替代直觉？ | 三个约束、五条不变量、训练循环的物质基础、证据等级与停止条件 | `core.pretrain.objective`, `core.pretrain.eval`, `ev.res.experiment`, `sys.hw.precision`, `core.pretrain.scaling` |
| 5 | `how-to-read-this-book` | 阅读地图、贯穿案例与学习路线 | 如何读这本书，按背景该从哪里开始？ | 十篇依赖图；三条路线；Atlas 版本表；术语与大纲约定 | `core.pretrain.scaling`, `core.pretrain.frontier`, `core.pretrain.eval`, `core.pretrain.reports` |

### 第 2 篇 基础 · 必要的训练科学语言（8 页 / 3 章）

补齐损失与信息论、概率与实验、反向传播、Transformer 解剖、GPU、分布式与数据管线的最小知识语言。

#### 第 6–9 页 · 数学、优化与实验

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 6 | `language-modeling-objective` | 语言建模目标：交叉熵、困惑度与 bits-per-byte | 模型究竟在最小化什么？三个指标如何换算，为什么跨词表不能直接比困惑度？ | 条件概率分解；NLL/CE 与 logits 梯度；PPL；bits-per-token/byte；4-token 手算 | `fnd.math.information`, `fnd.nlp.lm`, `core.pretrain.objective`, `core.pretrain.eval`, `fnd.math.information.entropy-coding` |
| 7 | `probability-and-uncertainty` | 概率、估计与不确定性 | 如何判断一个训练结果是真的还是噪声？ | 随机变量与期望；MLE；方差、标准误、CLT；bootstrap；集中不等式直觉 | `fnd.math.probability`, `fnd.ml.statistics`, `fnd.math.highdim`, `fnd.math.probability.concentration` |
| 8 | `backprop-and-optimization-basics` | 反向传播、梯度与优化器 | 梯度如何穿过 Transformer，AdamW 每一步做了什么？ | 计算图与链式法则；交叉熵梯度；SGD/动量/AdamW；权重衰减与梯度裁剪；学习率 | `fnd.dl.neural`, `fnd.dl.pytorch`, `fnd.ml.optimization`, `fnd.ml.learning`, `fnd.dl.neural.backprop` |
| 9 | `experiment-design-basics` | 实验设计、因果与统计推断 | 如何设计一个能区分数据、优化与系统原因的预训练消融？ | 假设与变量；对照与等算力；配对与随机化；混杂；多重比较；可证伪与预注册 | `ev.res.experiment`, `ev.res.stats`, `ev.res.method`, `fnd.ml.statistics`, `ev.res.experiment.ablation` |

#### 第 10–12 页 · 模型与系统

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 10 | `transformer-anatomy-basics` | Transformer 解剖：注意力、残差与归一化 | 一个 decoder-only Transformer 由哪些部件组成，信息如何流动？ | QKV 与缩放点积；多头与因果掩码；残差流；LayerNorm/RMSNorm；MLP/SwiGLU；参数与计算量 | `core.arch.attention`, `core.arch.block`, `fnd.dl.architecture`, `core.arch.families` |
| 11 | `gpu-performance-basics` | GPU、显存层次与 Roofline | 算力、带宽与显存如何决定训练速度？ | SM/Tensor Core；寄存器/共享内存/HBM；算术强度与 Roofline；TFLOPS 与 MFU 的差别；显存容量 | `sys.hw.gpu`, `sys.hw.measure`, `sys.hw.accelerators`, `fnd.eng.hpc`, `sys.hw.gpu.roofline` |
| 12 | `distributed-training-basics` | 数据、张量、流水线与通信原语 | 一张卡放不下模型时，切什么、通信什么？ | DP/TP/PP/CP/EP 的切分对象；AllReduce/AllGather/ReduceScatter/AllToAll；通信量数量级；显存去向 | `sys.train.parallel`, `sys.train.communication`, `sys.train.memory`, `sys.train.data`, `sys.train.parallel.dp` |

#### 数据供应

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 13 | `data-pipeline-basics` | 从原始文本到训练批次 | 一份语料如何变成 GPU 能消费、可恢复、可复现的批次？ | 分词/分片/打包；文档边界；全局批与数据顺序；预取与 I/O；恢复游标 | `sys.train.data`, `sys.hw.storage`, `fnd.eng.os`, `sys.train.frameworks` |

### 第 3 篇 核心理论 · 训练配方的科学（8 页 / 2 章）

把缩放律、架构、数据、优化、系统与评估连成一组可推导、可证伪的模型。

#### 第 14–18 页 · 规模、结构与数据

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 14 | `scaling-laws-theory` | Scaling Laws：从 Kaplan 到多目标缩放 | 损失如何随参数、数据与算力变化？为什么 20 tokens/参数不是定律？ | Kaplan 幂律；Chinchilla 三项拟合；6ND；固定训练时长、推理感知、数据受限、词表/精度/MoE 修正 | `core.pretrain.scaling`, `ev.res.scaling`, `core.token.vocab`, `sys.hw.precision`, `core.pretrain.scaling.chinchilla`, `core.pretrain.scaling.horizon` |
| 15 | `attention-and-block-theory` | 注意力变体、块结构与稳定性设计 | MHA→GQA/MLA 与 Pre-RMSNorm/SwiGLU 各自解决了什么问题？ | 注意力复杂度与 KV 公式；GQA/MQA/MLA；Pre/Post-LN；RMSNorm；SwiGLU；QK-Norm/softcap；初始化 | `core.arch.attention`, `core.arch.block`, `core.arch.families`, `core.arch.efficient` |
| 16 | `position-and-long-context-theory` | 位置编码、长度外推与长上下文 | 模型如何知道顺序，又为什么在长于训练长度时失效？ | 绝对/相对位置；RoPE 旋转与频率；ALiBi；外推失配；PI/NTK/YaRN；长上下文训练与评估耦合 | `core.arch.position`, `core.arch.efficient`, `sys.train.longctx`, `core.pretrain.midtrain` |
| 17 | `moe-theory` | MoE：稀疏路由、负载均衡与缩放 | 为什么更大的总参数可以只花更少的激活计算，代价是什么？ | 稀疏路由 top-k；容量因子与丢弃；aux loss 与无辅助损失偏置；共享/细粒度专家；all-to-all；缩放与争议 | `core.arch.moe`, `sys.train.moe`, `core.arch.families`, `core.arch.moe.balance` |
| 18 | `data-mixture-theory` | 数据质量、去重与配比理论 | 数据从哪里来、如何定义好坏、各域该占多少？ | 来源与许可；质量过滤的收益/偏差；去重谱系；DoReMi/Mixing Laws/RegMix/DSIR；课程与退火；配比外推 | `core.pretrain.sources`, `core.pretrain.quality`, `core.pretrain.dedup`, `core.pretrain.mixture`, `core.pretrain.mixture.weights` |

#### 第 19–21 页 · 优化、系统与评估

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 19 | `optimization-dynamics-theory` | 优化动态、临界批大小与稳定性 | 为什么大模型需要 warmup、裁剪与 QK-Norm？loss spike 的物理来源是什么？ | 梯度噪声尺度；临界批大小；学习率与批大小耦合；AdamW 预条件；残差流/logit 爆炸；spike 分类 | `fnd.ml.optimization`, `core.pretrain.optim`, `core.pretrain.batch`, `core.pretrain.eval`, `core.pretrain.optim.stability` |
| 20 | `training-system-physics` | 训练系统物理：显存、通信、气泡与 MFU | 一次训练步的时间与显存花在哪里，如何预测而不是试出来？ | 6ND 与 MFU；显存六项分解；集合通信体积；TP/PP/DP 权衡；气泡公式；goodput | `sys.train.parallel`, `sys.train.memory`, `sys.train.communication`, `sys.train.efficiency`, `sys.hw.gpu` |
| 21 | `evaluation-science` | 预训练评估科学：损失、能力与不确定性 | 验证损失与下游分数能告诉我们什么，不能告诉我们什么？ | 验证分布与泄漏；PPL/bpb；缩放评估；下游基准饱和；方差与置信区间；指标选择与突现争议 | `core.pretrain.eval`, `ev.eval.theory`, `ev.eval.stats`, `ev.res.stats`, `ev.eval.stats.ci` |

### 第 4 篇 关键技术 · 训练配方的子系统（27 页 / 5 章）

逐个拆解架构与分词、数据配方、优化与数值、分布式与性能、评估与交付五大子系统。

#### 第 22–27 页 · 架构与分词

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 22 | `attention-kv-engineering` | 注意力实现、KV 结构与长上下文效率 | GQA/MLA、FlashAttention 与稀疏注意力如何把长上下文变成可负担？ | KV 缓存公式与手算；MHA/MQA/GQA/MLA；FlashAttention IO；滑动窗口/稀疏；MLA 吸收矩阵 | `core.arch.attention`, `core.arch.efficient`, `sys.train.longctx`, `core.arch.attention.variants` |
| 23 | `transformer-block-recipes` | 块结构配方：归一化、FFN、初始化与稳定性 | 一个稳定可扩展的 Transformer 块长什么样，哪些改动值得做？ | Pre-RMSNorm；SwiGLU/GeGLU；QK-Norm；logit soft-capping；初始化与残差缩放；消融边界 | `core.arch.block`, `core.arch.families`, `fnd.dl.architecture`, `core.arch.block.norm-type` |
| 24 | `long-context-engineering` | 长上下文工程：RoPE 扩展、数据课程与并行 | 把 8K 模型扩到 128K–256K，位置、数据、系统、评估各做什么？ | PI/NTK/YaRN；长文档数据配比；CP/序列并行；短任务回归；大海捞针与长文推理评估 | `core.arch.position`, `core.pretrain.midtrain`, `sys.train.longctx`, `core.arch.position.extrapolation` |
| 25 | `moe-training-recipes` | MoE 训练配方：路由、均衡与专家并行 | 如何让专家真的被用起来，而不是坍缩或通信卡死？ | 路由与容量；aux-free 偏置；router z-loss；专家并行与 all-to-all 重叠；共享专家；FP8；监控指标 | `core.arch.moe`, `sys.train.moe`, `sys.train.parallel`, `core.arch.moe.balance` |
| 26 | `efficient-and-alternative-architectures` | 线性/混合、稀疏与扩散语言模型 | 一个新架构何时值得下注，如何做公平对照？ | 线性注意力/SSM/RWKV；混合层；稀疏注意力 NSA；字节级 BLT；扩散 LM/块扩散；证据边界与试点设计 | `core.arch.efficient`, `core.arch.diffusion`, `core.arch.theory`, `fnd.dl.generative`, `fnd.dl.diffusion`, `core.arch.efficient.hybrid` |
| 27 | `tokenizer-design-and-evaluation` | 分词器设计、词表与评估 | 为什么分词器是模型配方的一部分，而非预处理细节？ | BPE/WordPiece/Unigram/SentencePiece/byte-level；词表大小与嵌入参数；fertility/bpb；多语言与代码；词表扩展与检查点兼容 | `core.token.algorithms`, `core.token.vocab`, `core.token.embedding`, `core.token.eval`, `core.token.algorithms.bpe` |

#### 第 28–33 页 · 数据配方

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 28 | `data-sourcing-and-governance` | 语料来源、许可、隐私与治理 | 哪些数据能用、怎么证明、如何应对删除与合规要求？ | 网页/书籍/代码/学术/多语言；许可矩阵；PII 与版权；provenance 与数据卡；删除传播 | `core.pretrain.sources`, `ev.safe.privacy`, `ev.safe.governance`, `core.pretrain.sources.provenance` |
| 29 | `quality-filtering-and-dedup` | 清洗、质量过滤与去重 | 过滤器和去重器提高了什么，又悄悄删掉了什么？ | 抽取/语言识别/启发式/分类器；Gopher 规则；FineWeb-Edu/DCLM；精确/近邻/语义去重；MinHash LSH；质量—多样性权衡 | `core.pretrain.quality`, `core.pretrain.dedup`, `core.pretrain.sources`, `core.pretrain.quality.tradeoff` |
| 30 | `decontamination-and-benchmarks` | 基准污染：检测、审计与防护 | 测试集混进训练集后，分数还能信吗？如何发现和度量？ | 污染类型；13-gram 重叠/子串/嵌入检测；误删与漏检；时间切分；LiveBench/LiveCodeBench；审计报告 | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.eval.dynamic`, `core.pretrain.dedup.contamination` |
| 31 | `data-mixture-and-curriculum` | 数据配比、课程与退火 | 各域权重怎么定，什么时候放什么数据？ | DoReMi；Data Mixing Laws；RegMix；DSIR；小规模代理实验；退火数据；课程与阶段；配比过拟合 | `core.pretrain.mixture`, `sys.train.data`, `core.pretrain.eval`, `core.pretrain.mixture.curriculum` |
| 32 | `synthetic-data` | 合成数据：生成、验证与崩溃风险 | 合成 token 是免费午餐还是回声室？ | 蒸馏/程序化/改写/教材；生成—验证—过滤—混合；多样性指标；模型崩溃与尾部丢失；污染与同源评估 | `core.pretrain.synthetic`, `core.pretrain.quality`, `core.pretrain.frontier`, `ev.eval.dynamic`, `core.pretrain.synthetic.risks` |
| 33 | `packed-data-pipeline` | 打包、文档边界与可重放数据流 | 如何让每条样本位置正确、不泄漏、可恢复？ | packing 与 padding 效率；文档注意力掩码与 position id；全局 batch 与 DP/TP/PP 分片；种子与恢复；tokenizer 版本 | `sys.train.data`, `core.pretrain.batch`, `sys.hw.storage`, `fnd.eng.os`, `core.pretrain.batch.packing` |

#### 第 34–38 页 · 优化、数值与稳定性

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 34 | `optimizer-recipes` | 优化器配方：AdamW、Adafactor 与 Muon | 不同优化器在更新什么，换优化器意味着重新扫哪些超参？ | AdamW 偏差修正/解耦衰减；Adafactor 因子化；Muon 正交化；嵌入/头与隐藏层的分组；超参迁移 | `core.pretrain.optim`, `fnd.ml.optimization`, `core.pretrain.batch`, `core.pretrain.optim.optimizers` |
| 35 | `lr-schedules-and-batching` | 学习率日程、批大小与梯度累积 | warmup、cosine 与 WSD 如何选，批大小与学习率为何耦合？ | warmup 机制；cosine/linear/wsd；临界批大小；全局批与梯度累积；超参缩放规则；改动的归因 | `core.pretrain.optim`, `core.pretrain.batch`, `core.pretrain.scaling`, `core.pretrain.optim.schedules` |
| 36 | `low-precision-training` | 低精度训练：BF16、FP8 与 FP4 | 把精度降下来时，哪些数值必须保留在更高精度？ | FP16/BF16/FP8 E4M3/E5M2/FP4；缩放粒度；主权重与累加；DeepSeek-V3 FP8 配方；FP4 早期证据 | `sys.hw.precision`, `core.pretrain.optim`, `core.pretrain.scaling`, `sys.train.memory` |
| 37 | `numerical-verification` | 数值验证：溢出、累加精度与长尾能力 | 如何证明低精度没有偷走长尾能力？ | 溢出/下溢/舍入；误差传播；loss 之外的验证集；稀有事实/多语言/代码；分阶段 A/B 与回退 | `sys.hw.precision`, `sys.hw.gpu`, `sys.hw.measure`, `core.pretrain.eval` |
| 38 | `stability-monitoring-and-spikes` | 稳定性监控、loss spike 与回滚 | 什么时候该跳过数据、降学习率、回滚或重启？ | 监控指标树；spike 分类；PaLM/OLMo 经验；回滚点；最小复现；事故时间线 | `core.pretrain.optim`, `core.pretrain.eval`, `sys.train.cluster`, `core.pretrain.frontier`, `core.pretrain.optim.stability` |

#### 第 39–43 页 · 分布式与性能

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 39 | `parallelism-strategies` | 并行策略组合：DP/FSDP、TP、PP、CP 与 EP | 如何把模型放上集群，同时控制通信与气泡？ | ZeRO/FSDP2；TP 列/行切分；PP 1F1B/交错；SP/CP；EP；组合示例与放置原则 | `sys.train.parallel`, `sys.train.frameworks`, `sys.train.memory`, `core.arch.attention` |
| 40 | `memory-and-recomputation` | 显存分解、激活重计算与卸载 | 显存到底被谁吃了，重计算省下多少、多花多少？ | 参数/梯度/优化器/激活/缓冲；全量与选择性重计算；混合精度状态；offload；碎片与 OOM | `sys.train.memory`, `sys.train.parallel`, `sys.train.longctx` |
| 41 | `communication-and-topology` | 集合通信、拓扑与重叠 | AllReduce、AllGather、AllToAll 的流量和拓扑约束怎么算？ | Ring/tree 算法；NVLink/IB/RoCE；通信桶与重叠；TP/DP/EP 的通信域；慢卡与拥塞 | `sys.train.communication`, `sys.hw.accelerators`, `sys.train.parallel`, `sys.train.moe` |
| 42 | `performance-and-mfu` | 性能归因、MFU、goodput 与成本 | MFU 只有 35% 时，时间花在哪里，如何按收益排序？ | Roofline；内核/访存/通信/气泡/重计算/数据供给/故障分解；tokens/s 与时间到损失；成本模型 | `sys.hw.gpu`, `sys.hw.measure`, `sys.train.efficiency`, `sys.hw.kernels`, `sys.hw.compilers` |
| 43 | `training-frameworks-and-reliability` | 训练框架、检查点与集群容错 | Megatron、DeepSpeed、FSDP2、JAX 各管什么，可靠性怎么建？ | 框架抽象对比；分片检查点；异步保存；故障检测；慢卡隔离；重启与恢复目标；可观测性 | `sys.train.frameworks`, `sys.train.cluster`, `sys.train.data`, `sys.train.efficiency` |

#### 第 44–48 页 · 评估与交付

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 44 | `validation-design` | 验证集设计、监控与曲线诊断 | 验证损失涨跌背后可能是哪五类原因？ | 验证集构成与分布匹配；去污染；监控频率；过拟合/分布偏移/泄漏；曲线诊断清单 | `core.pretrain.eval`, `fnd.ml.statistics`, `core.pretrain.scaling`, `ev.eval.theory` |
| 45 | `downstream-evaluation` | 下游评测：基准、提示与方差 | 基座评测怎样才算公平、可信、可比较？ | MMLU/GSM8K/HumanEval/HELM；少样本与生成评测；提示敏感性；CI 与配对检验；饱和与长尾 | `core.pretrain.eval`, `ev.eval.benchmarks`, `ev.eval.stats`, `ev.res.stats` |
| 46 | `contamination-audit` | 污染审计与评测有效性 | 污染检测能发现什么、不能发现什么，如何写审计报告？ | n-gram/子串/语义/时间检测；误删代价；动态基准；Leaderboard 过拟合；审计抽样与证据链 | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.eval.dynamic`, `ev.eval.benchmarks` |
| 47 | `training-report-and-reproducibility` | 训练报告、复现与检查点移交 | 一份可复现的训练报告必须写清哪些数字与文件？ | 报告字段；确定性来源；复现容差；检查点包；数据/配置哈希；失败记录；模型卡 | `core.pretrain.reports`, `ev.res.repro`, `ev.res.artifact`, `fnd.eng.python` |
| 48 | `technical-evidence-and-decisions` | 证据评估、技术选型与决策备忘录 | 面对“新方法涨点”的论文，如何决定是否采用？ | 假设—证据—成本—边界；规模外推；基线公平性；试点与退出条件；决策备忘录结构 | `core.pretrain.frontier`, `core.arch.theory`, `ev.res.literature`, `ev.res.scaling`, `ev.res.method` |

### 第 5 篇 工程实现 · 从零搭建 Atlas 训练栈（7 页 / 2 章）

把每个子系统写成可运行的最小实现：分词与数据、模型、训练循环、检查点恢复、缩放实验、评估与集成蓝图。

#### 第 49–54 页 · 从零实现核心部件

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 49 | `build-tokenizer-and-data` | 实现分词器训练与可重放数据管线 | 最小分词器与打包数据流需要哪些接口、测试与版本号？ | BPE 训练；bpb 评估；tokenize 分片；packing + document mask；种子与 resume | `core.token.algorithms`, `core.token.eval`, `sys.train.data`, `core.pretrain.batch`, `fnd.eng.python` |
| 50 | `build-minimal-transformer` | 实现最小 decoder-only Transformer | 几十行代码如何组成一个可训练、可导出参数量的模型？ | embedding/RMSNorm/attention/RoPE/SwiGLU；causal mask；参数统计；前向 shape 检查 | `core.arch.block`, `core.arch.attention`, `core.token.embedding`, `fnd.dl.pytorch`, `core.arch.position` |
| 51 | `build-training-loop` | 实现训练循环：优化、混合精度与监控 | 一个可信的训练循环必须记录什么、检查什么？ | AdamW/裁剪/日程；AMP 与 GradScaler；梯度累积；loss 日志；NaN 早停；确定性种子 | `core.pretrain.optim`, `core.pretrain.batch`, `fnd.dl.pytorch`, `sys.hw.precision`, `core.pretrain.eval` |
| 52 | `build-checkpoint-resume` | 实现分片检查点与确定性恢复 | 如何证明恢复后继续训练和没中断过一样？ | 检查点内容清单；原子写与校验；分片；数据游标；恢复测试与容差；损坏注入 | `sys.train.frameworks`, `sys.train.cluster`, `sys.train.data`, `ev.res.repro`, `sys.train.efficiency` |
| 53 | `build-scaling-lab` | 实现多尺度消融与缩放拟合工具 | 如何让一组小实验产出可信的外推结论？ | 实验配置矩阵；多种子/配对；等算力基线；幂律拟合与置信带；结果表与停止规则 | `ev.res.experiment`, `ev.res.stats`, `core.pretrain.scaling`, `ev.res.scaling`, `ev.res.repro` |
| 54 | `build-eval-harness` | 实现评估、去污染与报告流水线 | 怎样用一条命令产出可复核的评估报告？ | 任务适配器；few-shot/生成；bootstrap CI；污染重叠；缓存与版本；报告 JSON | `core.pretrain.eval`, `ev.eval.benchmarks`, `ev.eval.stats`, `core.pretrain.dedup`, `ev.res.repro` |

#### 组装与验收

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 55 | `build-pretraining-blueprint` | 集成蓝图：组装 Atlas v1 训练栈 | 六个组件如何拼成可复现的 7B 训练配方，验收标准是什么？ | 架构图；配置 schema；启动检查；端到端验收；里程碑；反模式清单 | `core.pretrain.objective`, `core.pretrain.scaling`, `sys.train.parallel`, `core.pretrain.reports`, `sys.train.frameworks` |

### 第 6 篇 生产实践 · 大规模训练运行与交付（7 页 / 2 章）

上线之后：可观测性、事故响应、检查点与恢复、算力成本、数据合规、发布移交与跨团队协作。

#### 第 56–59 页 · 运行与可靠性

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 56 | `production-observability` | 训练可观测性：指标、看板与告警 | 哪些指标能在故障前 10 分钟发出信号，如何避免告警疲劳？ | loss/grad/norm/update ratio；激活与注意力统计；路由负载；吞吐与 MFU；数据分布；告警分级 | `sys.train.cluster`, `sys.train.efficiency`, `core.pretrain.optim`, `core.pretrain.eval`, `sys.hw.measure` |
| 57 | `incident-response` | 训练事故响应与无责复盘 | loss spike、卡死或 NaN 出现后的前 30 分钟做什么？ | 事故分级；止血与保留现场；分流实验；回滚/跳过/降压；沟通；无责复盘与行动项 | `core.pretrain.optim`, `sys.train.cluster`, `core.pretrain.eval`, `sys.train.frameworks`, `ev.res.repro` |
| 58 | `checkpoint-recovery-dr` | 检查点、故障恢复与灾备演练 | 如何把 RPO/RTO、损坏与区域故障变成可验证的承诺？ | 检查点频率；异步保存；多副本/跨区；完整性校验；恢复演练；数据游标一致性；游戏日 | `sys.train.cluster`, `sys.train.frameworks`, `sys.train.efficiency`, `sys.hw.storage`, `sys.train.data` |
| 59 | `cost-and-capacity` | 算力预算、成本归因与容量规划 | 一次训练的真实成本如何拆到批次、故障与回滚？ | GPU 天与单位成本；MFU/goodput；故障与排队成本；预算模型；扩容与超额；成本优化顺序 | `sys.train.efficiency`, `sys.hw.gpu`, `sys.hw.measure`, `core.pretrain.scaling`, `sys.hw.accelerators` |

#### 第 60–62 页 · 交付与治理

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 60 | `data-governance-compliance` | 数据合规、隐私与审计留存 | 许可、PII、版权与删除请求如何落到训练流程里？ | 许可矩阵；PII 检测与脱敏；退出与删除传播；数据卡；审计日志；监管证据链 | `core.pretrain.sources`, `ev.safe.privacy`, `ev.safe.governance`, `ev.res.ethics`, `core.pretrain.sources.legality` |
| 61 | `release-and-handoff` | 基座发布、Go/No-Go 与检查点移交 | 什么证据足以支持发布，交接包里必须有什么？ | 发布门禁；评估套件；长尾与安全能力；检查点包；已知失败清单；Go/No-Go 会议；下游验收 | `core.pretrain.reports`, `core.pretrain.eval`, `ev.res.artifact`, `ev.res.repro`, `core.pretrain.midtrain` |
| 62 | `cross-team-collaboration` | 跨团队协作、接口与决策记录 | 数据、算法、系统、后训练、法务如何在接口上对齐？ | RACI/所有权；接口契约；评审会；风险签字；决策记录 ADR；升级路径 | `core.pretrain.sources`, `ev.safe.governance`, `ev.safe.privacy`, `ev.res.ethics`, `core.pretrain.reports` |

### 第 7 篇 高级进阶 · 规模与阶段的设计（6 页 / 2 章）

从多尺度实验、长上下文与大规模 MoE，到 mid-training、预训练—后训练接口与多模态迁移。

#### 第 63–65 页 · 规模化设计

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 63 | `scaling-experiments-at-scale` | 多尺度实验、拟合与外推 | 如何用 1/100 成本的实验预测大模型行为，何时会失效？ | IsoFLOPs 设计；代理指标；拟合区间；外推误差；多种子与配对；干预实验 | `ev.res.experiment`, `ev.res.scaling`, `core.pretrain.scaling`, `ev.res.stats`, `ev.res.method` |
| 64 | `long-context-at-scale` | 长上下文扩展：8K 到 256K 的系统配方 | 长上下文训练的数据、位置、并行与评估如何联动？ | 长文档筛选与配比；位置调整组合；CP/序列并行；序列长度课程；短任务保持；评测陷阱 | `core.arch.position`, `core.pretrain.midtrain`, `sys.train.longctx`, `sys.train.parallel`, `core.arch.efficient` |
| 65 | `moe-at-scale` | 大规模 MoE：专家并行、通信与均衡 | MoE 的收益在什么规模与拓扑下会被系统开销吃掉？ | EP 域与 all-to-all；容量因子/丢弃；无辅助损失均衡；shared/fine-grained；FP8；专家负载监控 | `core.arch.moe`, `sys.train.moe`, `sys.train.parallel`, `sys.train.communication`, `sys.hw.precision` |

#### 第 66–68 页 · 训练生命周期

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 66 | `midtraining-and-annealing` | Mid-training 与退火：基座能力的第二阶段 | 为什么同一模型在训练末期用不同数据，能力会显著不同？ | WSD 退火；高质量上采样；长上下文与推理数据；学习率切换；遗忘与污染；阶段评估 | `core.pretrain.midtrain`, `core.pretrain.mixture`, `core.pretrain.optim`, `core.pretrain.eval`, `core.pretrain.synthetic` |
| 67 | `pretraining-to-posttraining` | 预训练—后训练接口与检查点契约 | 基座把什么交给后训练，哪些缺陷后训练补不回来？ | 分词器/上下文/格式；能力清单；检查点与配置；评估基线；数据与合成接口；责任边界 | `core.pretrain.midtrain`, `core.pretrain.synthetic`, `core.pretrain.reports`, `core.pretrain.mixture`, `ev.res.artifact` |
| 68 | `multimodal-pretraining-transfer` | 领域与多模态预训练迁移 | 视觉、语音、视频如何改变数据、目标、并行与评估？ | 编码器与 token；对齐目标；数据单位；打包与显存；统一模型；迁移与重建清单 | `core.mm.vision`, `core.mm.vlm`, `core.mm.audio`, `core.mm.unified`, `core.mm.alignment` |

### 第 8 篇 专家专题 · 深水区（6 页 / 1 章）

loss spike 取证、FP8/FP4 生产化、Muon 类优化器、数据墙经济、评测有效性与万卡集群可靠性。

#### 第 69–74 页 · 深水区专题

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 69 | `loss-spike-forensics` | loss spike 取证：从信号到根因 | 同样是一条尖刺，如何区分数据、优化、数值、路由与硬件？ | 证据链；梯度/激活/注意力/路由/数据位置；时间关联；最小复现；修复与验证 | `core.pretrain.optim`, `core.pretrain.frontier`, `core.arch.moe`, `sys.train.cluster` |
| 70 | `fp8-fp4-production` | FP8 生产化与 FP4 早期验证 | FP8 为什么能进生产，FP4 还缺什么证据？ | E4M3/E5M2；块缩放；主权重；DeepSeek-V3 配方；FP4 格式与块缩放；长尾能力与试点门禁 | `sys.hw.precision`, `core.pretrain.optim`, `sys.hw.kernels`, `core.pretrain.scaling`, `sys.hw.autokernel` |
| 71 | `muon-and-new-optimizers` | Muon 类优化器：机制、收益与风险 | 正交化更新为什么有效，迁移到生产需要改什么？ | 动量正交化/Newton–Schulz；RMS 匹配与学习率；嵌入/头用 AdamW；MuonClip/QK-clip；证据与未决问题 | `core.pretrain.optim`, `fnd.ml.optimization`, `core.pretrain.frontier`, `core.arch.moe` |
| 72 | `data-wall-economics` | 数据墙：重复、合成与边际收益 | 当唯一高质量 token 用尽时，怎样分配有限的算力与数据？ | 库存估算；重复 epoch 收益衰减；合成分层与验证；私域/多模态；边际收益决策表 | `core.pretrain.frontier`, `core.pretrain.synthetic`, `core.pretrain.sources`, `core.pretrain.scaling`, `core.pretrain.midtrain` |
| 73 | `evaluation-validity-deep` | 评测有效性、污染与统计争议 | 为什么两个排行榜第一可能都不成立？ | 构念效度；饱和与选择偏差；污染路径；多重比较；方差分解；项目反应理论；可复现协议 | `core.pretrain.eval`, `ev.eval.dynamic`, `ev.res.integrity`, `ev.res.stats`, `ev.eval.theory` |
| 74 | `cluster-failures-at-scale` | 万卡集群的故障、慢卡与值班 | 故障是常态时，如何让训练仍然按计划前进？ | 故障分类与频率；慢卡检测；NCCL 超时；弹性并行；检查点频率；值班升级；故障注入演练 | `sys.train.cluster`, `sys.train.efficiency`, `sys.train.frameworks`, `sys.hw.measure`, `sys.train.parallel` |

### 第 9 篇 研究前沿 · 正在变化的问题（5 页 / 1 章）

用证据等级与可证伪试点判断 2026 年数据、缩放、精度、优化器、架构、长上下文、可靠性与评估的变化。

#### 第 75–79 页 · 前沿专题

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 75 | `frontier-map` | 2026 前沿地图：如何判断一项新进展 | 哪些变化真的改变了预训练的约束，证据到什么级别？ | RF1–RF10 地图；主流/试点/观察；证据等级；试点与退出条件；信息来源节奏 | `core.pretrain.frontier`, `ev.res.repro`, `ev.res.automation`, `ev.res.literature` |
| 76 | `frontier-data-and-scaling` | 前沿一：数据墙、多目标缩放与训练—后训练协同 | 数据受限、推理成本与 mid-training 如何重塑缩放目标？ | RF1/RF2/RF8；数据受限缩放；推理感知；合成与重复；mid-training/退火；开放问题 | `core.pretrain.frontier`, `core.pretrain.synthetic`, `core.pretrain.sources`, `core.pretrain.scaling`, `core.pretrain.midtrain`, `core.pretrain.mixture` |
| 77 | `frontier-optimization-and-precision` | 前沿二：低精度与优化器稳定性 | FP8→FP4 与 Muon 类优化器的生产门槛是什么？ | RF4/RF5；FP8/FP4 证据；块缩放与长尾；Muon/MuonClip；MoE loss spike；观察信号 | `sys.hw.precision`, `core.pretrain.optim`, `core.arch.moe`, `core.pretrain.scaling`, `sys.train.moe` |
| 78 | `frontier-architecture-and-context` | 前沿三：MoE 协同、长上下文与架构多元 | MoE 协同设计、长上下文与线性/扩散/字节模型将如何分化？ | RF3/RF6/RF7；专家并行；CP 与长上下文课程；稀疏注意力 NSA；Mamba/混合；扩散与字节模型 | `core.arch.efficient`, `core.arch.diffusion`, `core.arch.position`, `sys.train.longctx`, `core.arch.theory`, `core.arch.moe` |
| 79 | `frontier-reliability-and-evaluation` | 前沿四：可靠性、自动化内核与评估科学 | 万卡可靠性、自动生成内核与抗污染评测会把预训练带向哪里？ | RF9/RF10；故障与 goodput；内核生成/验证；动态评测；污染审计；可复现开放模型 | `sys.train.cluster`, `sys.train.efficiency`, `sys.hw.autokernel`, `core.pretrain.eval`, `ev.eval.dynamic`, `ev.res.repro` |

### 第 10 篇 面试与综合挑战（7 页 / 2 章）

把全书知识变成面试表达、推导估算、场景追问、系统设计、六个综合挑战与成长路线。

#### 第 80–84 页 · 面试

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 80 | `interview-map` | 面试地图：六类题、评分维度与答题结构 | 预训练面试如何判断候选人，怎样组织答案？ | F/P/D/S/SD/FU 六类；评分维度；结论—机制—数字—边界结构；高频失误 | `core.pretrain.objective`, `core.pretrain.scaling`, `core.pretrain.eval`, `core.pretrain.reports` |
| 81 | `interview-foundations` | 基础与原理题：F01–F06、P01–P06 | 十二道基础与原理题如何答出机制、数字与边界？ | CE/PPL/bpb；AdamW；Pre-LN/RMSNorm；位置外推；分词器；统计；MHA/GQA/MLA；Chinchilla；配比；去重；MoE；梯度累积 | `fnd.math.information`, `core.arch.block`, `core.arch.position`, `core.token.algorithms`, `core.pretrain.optim`, `core.pretrain.scaling` |
| 82 | `interview-derivations` | 推导与估算题：D01–D06 | 如何手算梯度、bpb、6ND、KV、气泡与长上下文 FLOPs？ | D01–D06 公式、代入、假设与边界；单位与数量级 | `core.pretrain.scaling`, `core.arch.attention`, `core.arch.efficient`, `sys.train.parallel`, `sys.train.efficiency`, `core.pretrain.objective` |
| 83 | `interview-scenarios` | 场景与追问题：S01–S06、FU01–FU06 | 面对 loss spike、评估不符、数据受限与规模假设变化，如何推演？ | S01–S06 框架；FU01–FU06 追问；分流实验；停止规则；沟通 | `core.pretrain.optim`, `core.pretrain.eval`, `core.pretrain.frontier`, `core.pretrain.dedup`, `core.arch.moe`, `core.arch.position` |
| 84 | `interview-system-design` | 系统设计题：SD01–SD06 | 45 分钟如何设计 7B 基座、MoE 系统、数据管线与发布包？ | 澄清清单；预算；架构/数据/系统/评估；SD01–SD06 骨架；取舍与失败信号 | `core.pretrain.scaling`, `core.arch.moe`, `sys.train.parallel`, `core.pretrain.sources`, `sys.hw.precision`, `core.pretrain.reports` |

#### 第 85–86 页 · 综合挑战与成长

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 85 | `capstone-challenges` | 六个综合挑战 | 如何用端到端项目证明自己能独立交付预训练配方？ | PC1–PC6：预算内 7B 配方、spike 复盘、评估不符、数据墙、MoE/FP8 系统、长上下文扩展；验收与反模式 | `core.pretrain.scaling`, `core.pretrain.mixture`, `sys.hw.precision`, `core.pretrain.eval`, `core.pretrain.frontier` |
| 86 | `career-growth` | 成长路线、作品集与技术判断 | 从 L1 到 L4 如何积累可迁移的证据与判断力？ | 四级路线；六个方向；作品集；决策备忘录；持续学习；职业伦理 | `core.pretrain.frontier`, `ev.res.literature`, `ev.res.repro`, `core.pretrain.reports` |

## 5. 覆盖映射

- **能力**：35/35 项能力由页面 `atoms` 覆盖（每项至少 2 页）；主映射由 `scripts/guide-report.mjs --role pretraining-engineer` 自动核验。
- **职业主题**：78/78 个主题均有页面 `atoms` 直接引用或通过知识单元前缀引用。
- **面试题**：36/36 题（F/P/D/S/SD/FU 六类各 6 题）的 `topics` 均落入 78 主题集合，由页面 atoms 自动覆盖。
- **研究前沿**：RF1–RF10 全部落在第 9 篇与第 4/7/8 篇对应专题页。
- **阶段**：S0 数学与闭环（第 2–3 篇）→ S1 架构/分词/缩放（第 3–4 篇）→ S2 数据配方（第 4 篇第 7–12 页）→ S3 优化/精度/稳定（第 4 篇第 13–17 页）→ S4 分布式系统与可靠性（第 4 篇第 18–22 页、第 6 篇）→ S5 评估/交付/判断（第 4 篇第 23–28 页、第 6 篇）→ S6 前沿与专家（第 7–9 篇）。

### 5.1 能力 → 代表页面（自动生成）

| 能力 | 标题 | 领域 | 覆盖页数 | 代表页面 |
| --- | --- | ---: | ---: | --- |
| PT-C01 | 语言建模目标与信息论 | 数学、优化与训练科学 | 29 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C02 | 概率统计与不确定性 | 数学、优化与训练科学 | 3 | `probability-and-uncertainty` `experiment-design-basics` `validation-design` |
| PT-C03 | 反向传播、优化器与优化动态 | 数学、优化与训练科学 | 6 | `backprop-and-optimization-basics` `optimization-dynamics-theory` `optimizer-recipes` |
| PT-C04 | 实验设计、因果与统计推断 | 数学、优化与训练科学 | 10 | `pretraining-principles` `probability-and-uncertainty` `experiment-design-basics` |
| PT-C05 | 注意力机制、KV 结构与复杂度 | 模型架构、分词与规模设计 | 12 | `transformer-anatomy-basics` `attention-and-block-theory` `position-and-long-context-theory` |
| PT-C06 | Transformer 块、归一化与稳定性设计 | 模型架构、分词与规模设计 | 7 | `pretraining-history` `transformer-anatomy-basics` `attention-and-block-theory` |
| PT-C07 | 位置编码、长度外推与长上下文 | 模型架构、分词与规模设计 | 16 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C08 | MoE 路由、负载均衡与缩放 | 模型架构、分词与规模设计 | 14 | `pretraining-history` `transformer-anatomy-basics` `attention-and-block-theory` |
| PT-C09 | 高效序列建模与替代架构判断 | 模型架构、分词与规模设计 | 8 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C10 | 分词器设计、词表与评估 | 模型架构、分词与规模设计 | 5 | `scaling-laws-theory` `tokenizer-design-and-evaluation` `build-tokenizer-and-data` |
| PT-C11 | Scaling Laws 与算力/数据分配 | 模型架构、分词与规模设计 | 30 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| PT-C12 | 语料来源、许可、隐私与治理 | 数据、配比与治理 | 22 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C13 | 清洗、去重、质量过滤与去污染 | 数据、配比与治理 | 34 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C14 | 数据配比、课程与退火 | 数据、配比与治理 | 39 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C15 | 合成数据、验证与模型崩溃风险 | 数据、配比与治理 | 21 | `pretraining-history` `how-to-read-this-book` `data-mixture-theory` |
| PT-C16 | 数据管线、打包与训练数据系统 | 数据、配比与治理 | 9 | `gpu-performance-basics` `distributed-training-basics` `data-pipeline-basics` |
| PT-C17 | 优化器、学习率调度与批大小 | 优化配方、数值与稳定性 | 19 | `a-day-in-pretraining` `backprop-and-optimization-basics` `optimization-dynamics-theory` |
| PT-C18 | 批次组织、序列打包与数据顺序 | 优化配方、数值与稳定性 | 20 | `a-day-in-pretraining` `distributed-training-basics` `data-pipeline-basics` |
| PT-C19 | 低精度训练与数值验证 | 优化配方、数值与稳定性 | 38 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C20 | 稳定性诊断、回滚与事故复盘 | 优化配方、数值与稳定性 | 44 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C21 | 分布式并行策略组合 | 分布式训练、硬件与性能 | 25 | `what-is-pretraining-engineer` `transformer-anatomy-basics` `distributed-training-basics` |
| PT-C22 | 显存管理、重计算与卸载 | 分布式训练、硬件与性能 | 17 | `distributed-training-basics` `position-and-long-context-theory` `training-system-physics` |
| PT-C23 | 集合通信、重叠与拓扑 | 分布式训练、硬件与性能 | 16 | `gpu-performance-basics` `distributed-training-basics` `moe-theory` |
| PT-C24 | GPU 性能模型、MFU 与成本 | 分布式训练、硬件与性能 | 13 | `gpu-performance-basics` `training-system-physics` `numerical-verification` |
| PT-C25 | 训练框架、集群容错与可观测性 | 分布式训练、硬件与性能 | 22 | `what-is-pretraining-engineer` `a-day-in-pretraining` `distributed-training-basics` |
| PT-C26 | 验证损失、缩放评估与曲线诊断 | 评估、交付与技术判断 | 42 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C27 | 下游评测、污染审计与不确定性 | 评估、交付与技术判断 | 29 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C28 | 训练报告、复现与检查点移交 | 评估、交付与技术判断 | 28 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C29 | 研究证据评估与前沿采用判断 | 评估、交付与技术判断 | 19 | `pretraining-history` `how-to-read-this-book` `experiment-design-basics` |
| PT-C30 | 跨团队协作、风险与发布判断 | 评估、交付与技术判断 | 18 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C31 | 扩散、线性/混合与字节级架构判断 | 前沿与方向选择 | 11 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C32 | 新优化器、低精度与系统协同 | 前沿与方向选择 | 26 | `pretraining-principles` `distributed-training-basics` `scaling-laws-theory` |
| PT-C33 | 数据受限下的扩展策略 | 前沿与方向选择 | 36 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| PT-C34 | 研究议程、复现与开放科学 | 前沿与方向选择 | 13 | `experiment-design-basics` `training-report-and-reproducibility` `technical-evidence-and-decisions` |
| PT-C35 | 领域与多模态预训练迁移 | 前沿与方向选择 | 1 | `multimodal-pretraining-transfer` |

### 5.2 78 个职业主题 → 页面

| 主题 | 标题 | 覆盖页数 | 代表页面 |
| --- | --- | ---: | --- |
| `core.arch.attention` | 注意力机制 | 6 | `transformer-anatomy-basics` `attention-and-block-theory` `attention-kv-engineering` |
| `core.arch.block` | Transformer 块与归一化 | 5 | `transformer-anatomy-basics` `attention-and-block-theory` `transformer-block-recipes` |
| `core.arch.diffusion` | 扩散语言模型与并行解码 | 2 | `efficient-and-alternative-architectures` `frontier-architecture-and-context` |
| `core.arch.efficient` | 高效序列建模与长上下文架构 | 7 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| `core.arch.families` | 模型家族与结构设计 | 5 | `pretraining-history` `transformer-anatomy-basics` `attention-and-block-theory` |
| `core.arch.moe` | 混合专家模型（MoE） | 10 | `pretraining-history` `moe-theory` `moe-training-recipes` |
| `core.arch.position` | 位置编码与外推 | 7 | `position-and-long-context-theory` `long-context-engineering` `build-minimal-transformer` |
| `core.arch.theory` | Transformer 理论与分析 | 3 | `efficient-and-alternative-architectures` `technical-evidence-and-decisions` `frontier-architecture-and-context` |
| `core.mm.alignment` | 对比学习与跨模态对齐 | 1 | `multimodal-pretraining-transfer` |
| `core.mm.audio` | 语音与音频模型 | 1 | `multimodal-pretraining-transfer` |
| `core.mm.unified` | 统一多模态与任意到任意 | 1 | `multimodal-pretraining-transfer` |
| `core.mm.vision` | 视觉表征与编码 | 1 | `multimodal-pretraining-transfer` |
| `core.mm.vlm` | 视觉语言模型 | 1 | `multimodal-pretraining-transfer` |
| `core.pretrain.batch` | 训练样本组织 | 6 | `optimization-dynamics-theory` `packed-data-pipeline` `optimizer-recipes` |
| `core.pretrain.dedup` | 去重、污染与隐私 | 6 | `data-mixture-theory` `quality-filtering-and-dedup` `decontamination-and-benchmarks` |
| `core.pretrain.eval` | 预训练评估与科学方法 | 25 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| `core.pretrain.frontier` | 前沿研究与开放问题 | 13 | `pretraining-history` `how-to-read-this-book` `synthetic-data` |
| `core.pretrain.midtrain` | 持续预训练与 Mid-training | 8 | `position-and-long-context-theory` `long-context-engineering` `release-and-handoff` |
| `core.pretrain.mixture` | 数据选择、配比与课程 | 7 | `a-day-in-pretraining` `data-mixture-theory` `data-mixture-and-curriculum` |
| `core.pretrain.objective` | 预训练理论基础与目标 | 6 | `what-is-pretraining-engineer` `pretraining-principles` `language-modeling-objective` |
| `core.pretrain.optim` | 训练优化与稳定性 | 16 | `a-day-in-pretraining` `optimization-dynamics-theory` `optimizer-recipes` |
| `core.pretrain.quality` | 数据清洗与质量控制 | 3 | `data-mixture-theory` `quality-filtering-and-dedup` `synthetic-data` |
| `core.pretrain.reports` | 经典模型与技术报告 | 12 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| `core.pretrain.scaling` | Scaling Laws | 21 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| `core.pretrain.sources` | 数据来源与分布 | 8 | `data-mixture-theory` `data-sourcing-and-governance` `quality-filtering-and-dedup` |
| `core.pretrain.synthetic` | 合成数据 | 5 | `synthetic-data` `midtraining-and-annealing` `pretraining-to-posttraining` |
| `core.token.algorithms` | 分词算法 | 3 | `tokenizer-design-and-evaluation` `build-tokenizer-and-data` `interview-foundations` |
| `core.token.embedding` | 嵌入、输出头与权重绑定 | 2 | `tokenizer-design-and-evaluation` `build-minimal-transformer` |
| `core.token.eval` | 分词器训练与评估 | 2 | `tokenizer-design-and-evaluation` `build-tokenizer-and-data` |
| `core.token.vocab` | 词表、压缩率与多语言 | 2 | `scaling-laws-theory` `tokenizer-design-and-evaluation` |
| `ev.eval.benchmarks` | 静态基准与能力测量 | 3 | `downstream-evaluation` `contamination-audit` `build-eval-harness` |
| `ev.eval.dynamic` | 动态、自适应与抗污染评估 | 5 | `decontamination-and-benchmarks` `synthetic-data` `contamination-audit` |
| `ev.eval.stats` | 统计显著性与不确定性 | 3 | `evaluation-science` `downstream-evaluation` `build-eval-harness` |
| `ev.eval.theory` | 评估理论、指标与基准设计 | 3 | `evaluation-science` `validation-design` `evaluation-validity-deep` |
| `ev.res.artifact` | 论文、模型卡、数据卡与开源 | 3 | `training-report-and-reproducibility` `release-and-handoff` `pretraining-to-posttraining` |
| `ev.res.automation` | AI 驱动的科研自动化与自动发现 | 1 | `frontier-map` |
| `ev.res.ethics` | 研究伦理、许可与审稿 | 2 | `data-governance-compliance` `cross-team-collaboration` |
| `ev.res.experiment` | 对照实验、消融与混杂 | 4 | `pretraining-principles` `experiment-design-basics` `build-scaling-lab` |
| `ev.res.integrity` | 元科学、泄漏与科研诚信 | 1 | `evaluation-validity-deep` |
| `ev.res.literature` | 文献阅读、综述与证据分级 | 3 | `technical-evidence-and-decisions` `frontier-map` `career-growth` |
| `ev.res.method` | 研究问题、假设与可证伪性 | 3 | `experiment-design-basics` `technical-evidence-and-decisions` `scaling-experiments-at-scale` |
| `ev.res.repro` | 可复现性与实验管理 | 9 | `training-report-and-reproducibility` `build-checkpoint-resume` `build-scaling-lab` |
| `ev.res.scaling` | 小规模实验与规模化外推 | 4 | `scaling-laws-theory` `technical-evidence-and-decisions` `build-scaling-lab` |
| `ev.res.stats` | 统计推断与效应量 | 6 | `experiment-design-basics` `evaluation-science` `downstream-evaluation` |
| `ev.safe.governance` | 治理、法规与标准 | 3 | `data-sourcing-and-governance` `data-governance-compliance` `cross-team-collaboration` |
| `ev.safe.privacy` | 隐私、记忆与数据保护 | 3 | `data-sourcing-and-governance` `data-governance-compliance` `cross-team-collaboration` |
| `fnd.dl.architecture` | 深度网络架构与归一化 | 2 | `transformer-anatomy-basics` `transformer-block-recipes` |
| `fnd.dl.diffusion` | 扩散模型与流匹配 | 1 | `efficient-and-alternative-architectures` |
| `fnd.dl.generative` | 生成模型基础 | 1 | `efficient-and-alternative-architectures` |
| `fnd.dl.neural` | 神经网络与反向传播 | 1 | `backprop-and-optimization-basics` |
| `fnd.dl.pytorch` | PyTorch 与自动微分 | 3 | `backprop-and-optimization-basics` `build-minimal-transformer` `build-training-loop` |
| `fnd.eng.hpc` | 数值计算与性能基础 | 1 | `gpu-performance-basics` |
| `fnd.eng.os` | 操作系统、内存与并发 | 2 | `data-pipeline-basics` `packed-data-pipeline` |
| `fnd.eng.python` | Python、软件工程与实验工具 | 2 | `training-report-and-reproducibility` `build-tokenizer-and-data` |
| `fnd.math.highdim` | 高维概率与随机矩阵 | 1 | `probability-and-uncertainty` |
| `fnd.math.information` | 信息论与熵 | 2 | `language-modeling-objective` `interview-foundations` |
| `fnd.math.probability` | 概率论与统计推断 | 1 | `probability-and-uncertainty` |
| `fnd.ml.learning` | 学习理论与泛化 | 1 | `backprop-and-optimization-basics` |
| `fnd.ml.optimization` | 优化理论 | 4 | `backprop-and-optimization-basics` `optimization-dynamics-theory` `optimizer-recipes` |
| `fnd.ml.statistics` | 模型评估与统计推断 | 3 | `probability-and-uncertainty` `experiment-design-basics` `validation-design` |
| `fnd.nlp.lm` | 统计语言模型与序列标注 | 2 | `pretraining-history` `language-modeling-objective` |
| `sys.hw.accelerators` | 专用加速器与互联 | 3 | `gpu-performance-basics` `communication-and-topology` `cost-and-capacity` |
| `sys.hw.autokernel` | 自动化内核生成与优化 | 2 | `fp8-fp4-production` `frontier-reliability-and-evaluation` |
| `sys.hw.compilers` | 计算图与编译器 | 1 | `performance-and-mfu` |
| `sys.hw.gpu` | GPU 架构与性能模型 | 5 | `gpu-performance-basics` `training-system-physics` `numerical-verification` |
| `sys.hw.kernels` | GPU 编程与算子 | 2 | `performance-and-mfu` `fp8-fp4-production` |
| `sys.hw.measure` | 性能剖析、基准与能耗 | 6 | `gpu-performance-basics` `numerical-verification` `performance-and-mfu` |
| `sys.hw.precision` | 低精度数值格式与训练数值 | 10 | `pretraining-principles` `scaling-laws-theory` `low-precision-training` |
| `sys.hw.storage` | 存储层次与数据供给 | 3 | `data-pipeline-basics` `packed-data-pipeline` `checkpoint-recovery-dr` |
| `sys.train.cluster` | 集群调度、容错与检查点 | 10 | `a-day-in-pretraining` `stability-monitoring-and-spikes` `training-frameworks-and-reliability` |
| `sys.train.communication` | 集合通信与重叠 | 4 | `distributed-training-basics` `training-system-physics` `communication-and-topology` |
| `sys.train.data` | 数据预处理与加载系统 | 8 | `distributed-training-basics` `data-pipeline-basics` `data-mixture-and-curriculum` |
| `sys.train.efficiency` | 吞吐、MFU 与成本 | 10 | `training-system-physics` `performance-and-mfu` `training-frameworks-and-reliability` |
| `sys.train.frameworks` | 训练框架 | 9 | `what-is-pretraining-engineer` `data-pipeline-basics` `parallelism-strategies` |
| `sys.train.longctx` | 长上下文训练系统 | 6 | `position-and-long-context-theory` `attention-kv-engineering` `long-context-engineering` |
| `sys.train.memory` | 显存管理与重计算 | 5 | `distributed-training-basics` `training-system-physics` `low-precision-training` |
| `sys.train.moe` | 混合专家（MoE）训练系统 | 5 | `moe-theory` `moe-training-recipes` `communication-and-topology` |
| `sys.train.parallel` | 并行策略 | 12 | `distributed-training-basics` `training-system-physics` `moe-training-recipes` |
## 6. 写作与一致性约定

- **贯穿案例**：Atlas 基座计划（Meridian Lab），版本 v0–v6；所有数字标注“教学示意”并写明假设；示例公司/团队/配置文件均为虚构。
- **术语统一**：训练配方（模型 + 分词器 + 数据 + 优化 + 系统 + 评估）、数据配方、缩放律、计算最优、词表/分词器、打包/文档边界掩码、全局批大小/梯度累积、MFU/goodput、检查点/断点续训、验证损失/bits-per-byte、去重/去污染、mid-training/退火、预训练—后训练接口。首次出现给中英文与一句定义，优先使用 `<Term>`。
- **与相邻指南去重**：Agent Infra 指南讲平台承载、隔离、调度、状态与 SRE；Agent 应用/Harness 讲单任务循环与工具；本书讲**模型训练本身**（目标、架构、数据、优化、系统、评估、交付），只在交接处链接，不复制正文。
- **引用与来源**：外部事实链接到原始论文/官方文档/技术报告（优先 `sources.json` 中的 URL）；2024–2026 预印本与作者报告标注“预印本/作者报告”；不编造数字、案例或引文。
- **风格**：一页一问题；先 Insight 后机制；拒绝空话、套话与重复；图/表/公式/代码只在降低认知成本时使用；每页至少一个可手算或可复现的例子。
- **安全与合规**：所有数据、许可与 PII 讨论以合规与治理为目的；示例中的密钥、数据集、数字均为虚构；不提供绕过许可或隐私保护的操作步骤。

## 7. 验收门禁

1. `node scripts/guide-report.mjs --role pretraining-engineer --strict --write`：86 页结构完整；35/35 能力、78/78 职业主题、36/36 面试题、10/10 前沿覆盖；每页长度与必需组件通过；0 issue / 0 warning。
2. `npm run guide:check`：manifest 与全部页面构建（Harness 73 页、App 69 页、Infra 80 页、Pretraining 86 页同时通过）。
3. `npm run check`、`npm run build`、`npm test`、`npm run test:browser`：链接、渲染、目录、进度、窄屏与可访问性通过。
4. 四视角审校（初学者 / 资深工程师 / 领域专家 / 技术编辑）记录在 `guide-final-report.md`，发现的问题修复并复跑。

## 8. 进度持久化

每完成一批页面更新 `docs/careers/pretraining-engineer/guide-progress.md`；完成后生成 `guide-coverage.md`（自动）与 `guide-final-report.md`，并同步根 README、`docs/design/34-guide-system.md`、`docs/design/18-career-guide.md` 与 `src/content/guides/README.md`。
