# 写作简报 · 训练优化与稳定性

- 主题 ID：`core.pretrain.optim`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/optim.md`
- 单元目录：`src/content/handbook/core/pretrain/optim/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.optimization, fnd.dl.training
- 相关主题：core.pretrain.scaling, core.pretrain.batch, core.arch.block, sys.train.memory
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

预训练优化在极大批量、深层网络与有限显存下追求稳定与吞吐。核心包括 Adam、AdamW、Adafactor 等优化器，warmup 与 cosine 或 WSD 学习率调度，批大小与学习率的耦合（临界批大小），梯度裁剪与 logit、归一化约束，μP 超参数迁移以及 loss spike 处理。稳定性问题往往来自残差流、注意力 logits、异常数据或学习率，需要系统化监控与回退策略。

## 本模块知识单元（按顺序写独立文件）

### 1. Adam、AdamW 与低显存优化器（`core.pretrain.optim.optimizers`）
- 文件：`src/content/handbook/core/pretrain/optim/optimizers.md`
- order：1
- 摘要：Transformer 预训练默认使用 Adam 系列：一阶动量与二阶动量自适应缩放参数步长；AdamW 将权重衰减与梯度更新解耦，成为大模型标准。Adafactor 通过因子化二阶矩降低显存，LAMB 针对超大批量做层自适应缩放，减少调参需求。
- 必须覆盖的要点：
  - Adam 用偏差校正的一阶、二阶矩估计为每个参数分配自适应步长
  - AdamW 把权重衰减从梯度更新中解耦，改善泛化与正则效果
  - Adafactor 因子化二阶矩并用行/列统计替代完整矩阵，显存显著低于 Adam
  - LAMB 按层归一化更新幅度，支持数万批量而没有明显损失
- 绑定来源 ID：adafactor-2018、lamb-2019

### 2. 学习率调度：warmup、cosine 与 WSD（`core.pretrain.optim.schedules`）
- 文件：`src/content/handbook/core/pretrain/optim/schedules.md`
- order：2
- 摘要：大模型训练常用线性 warmup 后接 cosine 衰减；WSD（warmup-stable-decay）保持常数学习率较长时间再短促衰减，便于在任意时刻接续退火并降低调参成本，被 MiniCPM 等采用。调度与总训练步数、批大小和目标泛化紧密相关，改变日程会改变最优模型与数据配比。
- 必须覆盖的要点：
  - warmup 缓解早期 Adam 二阶矩不稳与深层网络梯度爆炸
  - cosine 衰减平滑降低学习率到接近零，是长期默认选择
  - WSD 先升后稳再降，稳定段可随时接退火或继续预训练
  - 固定训练预算下学习率日程会改变最优模型尺寸与训练 token 数
- 绑定来源 ID：minicpm-2024、beyond-horizon-2024

### 3. 批大小、学习率与临界批大小（`core.pretrain.optim.batch-lr`）
- 文件：`src/content/handbook/core/pretrain/optim/batch-lr.md`
- order：3
- 摘要：增大批大小可提高并行效率，但梯度噪声相对减小，需要相应提高学习率；McCandlish 等用梯度噪声尺度刻画临界批大小，超过后每步进展饱和。不衰减学习率而增大批大小在理想条件下与衰减等价，但大模型实践仍受泛化与稳定性约束。
- 必须覆盖的要点：
  - 小批量下学习率常随批大小线性放大，过大时会失去稳定性
  - 临界批大小由梯度噪声尺度决定，超过后增加批量几乎不减少步数
  - 学习率衰减与按比例增大批大小在凸近似下有等价性
  - 超大模型常使用自适应/层归一化优化器或更长 warmup 来支持大批量
- 绑定来源 ID：critical-batch-2018、dont-decay-2017

### 4. 稳定性：梯度裁剪、归一化与 loss spike（`core.pretrain.optim.stability`）
- 文件：`src/content/handbook/core/pretrain/optim/stability.md`
- order：4
- 摘要：训练不稳定表现为 loss spike、梯度爆炸或发散。常用手段包括全局梯度范数裁剪、Pre-LN、RMSNorm、QK-Norm、logit soft-capping、router z-loss、小初始化与残差缩放；μP 使超参数随宽度迁移；出现 spike 时需回滚检查点、调低学习率或隔离异常数据。
- 必须覆盖的要点：
  - 梯度范数裁剪把更新限制在阈值内，防止异常 batch 放大梯度
  - Pre-LN/RMSNorm/QK-Norm 与 logit soft-capping 约束激活和注意力尺度
  - μP 通过宽度相关的参数化使最优学习率可跨规模零样本迁移
  - spike 处理包括回滚、跳批、降低学习率与检查数据与数值异常
- 绑定来源 ID：clip-2012、spike-2023

### 5. 混合精度、显存与数值格式（`core.pretrain.optim.precision`）
- 文件：`src/content/handbook/core/pretrain/optim/precision.md`
- order：5
- 摘要：大模型训练普遍使用 bf16 或 fp16 混合精度，主权重与优化器状态保留 fp32；fp8 训练在新型加速器上进一步降低带宽需求，但需细致的缩放与稳定性处理。精度缩放律显示低精度会改变最优模型尺寸，量化误差在参数、激活与梯度上的分布不同。
- 必须覆盖的要点：
  - bf16 动态范围大、fp16 需 loss scaling，二者都保留 fp32 主权重
  - 混合精度降低显存与带宽，使更大模型和批量可训练
  - fp8 训练依赖缩放因子、块级量化与稳定的数值范围控制
  - 低精度会引入额外损失，其最优模型尺寸与数据量偏离全精度缩放律
- 绑定来源 ID：precision-scaling-2024、deepseek-v3-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kingma-2015-adam` · paper · 2015 · Adam: A Method for Stochastic Optimization — Diederik P. Kingma, Jimmy Ba；同行评议；Adam 优化器原始论文 https://arxiv.org/abs/1412.6980
- `adamw-2017` · paper · 2017 · Decoupled Weight Decay Regularization — Loshchilov, Hutter；同行评议（ICLR 2019）；AdamW 解耦权重衰减 https://arxiv.org/abs/1711.05101
- `mup-2022` · paper · 2022 · Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer — Yang et al.；同行评议（NeurIPS 2022）；μP 超参数迁移 https://arxiv.org/abs/2203.03466

单元绑定来源：
- `adafactor-2018` · paper · 2018 · Adafactor: Adaptive Learning Rates with Sublinear Memory Cost — Shazeer, Stern；同行评议（ICML 2018）；无动量二阶统计的低显存自适应优化器 https://arxiv.org/abs/1804.04235
- `beyond-horizon-2024` · paper · 2024 · Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations — Hagele et al.；预印本；固定 token 预算下模型尺寸与训练时长的权衡，常数学习率+冷却 https://arxiv.org/abs/2405.18392
- `clip-2012` · paper · 2012 · On the difficulty of training Recurrent Neural Networks — Pascanu et al.；同行评议（ICML 2013）；梯度裁剪与 RNN 训练不稳定性 https://arxiv.org/abs/1211.5063
- `critical-batch-2018` · paper · 2018 · An Empirical Model of Large-Batch Training — McCandlish et al.；预印本；梯度噪声尺度与临界批大小 https://arxiv.org/abs/1812.06162
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `dont-decay-2017` · paper · 2017 · Don't Decay the Learning Rate, Increase the Batch Size — Smith et al.；同行评议（ICLR 2018）；学习率衰减与批大小等价性 https://arxiv.org/abs/1711.00489
- `lamb-2019` · paper · 2019 · Large Batch Optimization for Deep Learning: Training BERT in 76 minutes — You et al.；同行评议（ICLR 2020）；LAMB 与超大批量训练 https://arxiv.org/abs/1904.00962
- `minicpm-2024` · paper · 2024 · MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies — Hu et al.；预印本；WSD 学习率调度、过训练小模型与数据配比实践 https://arxiv.org/abs/2404.06395
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；预印本；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `spike-2023` · paper · 2023 · Spike No More: Stabilizing the Pre-training of Large Language Models — Takase et al.；预印本；loss spike 成因分析与稳定性改进 https://arxiv.org/abs/2312.16903

## 技术演进上下文

- 阶段「核心瓶颈」：2020 年 GPT-3 175B 展示少样本学习，但训练算力与数据量急剧上升：高质量文本有限、数据重复与污染、超参不稳、单次训练成本巨大。Kaplan 缩放律建议优先扩大模型，随后 Chinchilla 指出数据与参数需约 20 比 1 均衡，显示资源分配本身成为核心科学与工程问题。（局限：缩放律拟合依赖特定协议，数据质量与分布未进入模型，训练稳定性拖慢大规模实验。）
- 阶段「当前主流」：当前基座训练通常包含：大规模清洗去重语料、数万亿 token 的自回归预训练、高质量与合成数据配比、长上下文 mid-training，以及 SFT 与 RLHF 后训练。缩放律（数据受限、推理感知、低精度）用于规划资源；开放模型报告（Llama 3、OLMo 2、DeepSeek-V3、Qwen3）成为可复现与审计的共同基础。（局限：高质量数据接近瓶颈，合成数据与低精度带来新风险，训练成本与能耗仍巨大。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- 大模型后训练工程师（`posttraining`）：进阶 · 训练稳定性与基础设施
- 强化学习工程师（`rl`）：前沿 · RL 泛化与尺度
- AI Infra 工程师（`ai-infra`）：进阶 · 集群运维与研究
- 数学与 AI 基础理论（`foundations`）：进阶 · 大模型架构与训练理论

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
