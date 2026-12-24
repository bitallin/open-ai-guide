# 写作简报 · 位置编码与外推

- 主题 ID：`core.arch.position`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/position.md`
- 单元目录：`src/content/handbook/core/arch/position/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention
- 相关主题：core.arch.efficient, core.arch.families, core.pretrain.midtrain
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Transformer 本身对输入顺序不敏感，位置编码为 token 注入次序信息，并决定模型能否外推到训练时未见过的序列长度。方案从绝对位置嵌入、正弦编码、相对位置与旋转位置（RoPE），发展到 ALiBi 线性偏置、位置插值、YaRN 等长上下文扩展方法，核心争议在于长度外推、局部性归纳偏置与注意力分数稳定性。

## 本模块知识单元（按顺序写独立文件）

### 1. 绝对位置编码：正弦与可学习嵌入（`core.arch.position.absolute`）
- 文件：`src/content/handbook/core/arch/position/absolute.md`
- order：1
- 摘要：早期 Transformer 将正弦/余弦函数或可学习向量加到 token 嵌入上，以绝对索引标识位置；实现简单，但难以外推到更长序列，且位置与内容在残差流中纠缠。
- 必须覆盖的要点：
  - 正弦编码用不同频率的正余弦对，理论上允许任意位置由线性函数表示
  - 可学习绝对嵌入受训练最大长度限制，扩展时需插值或重新训练
  - 绝对位置向量直接加到 token 嵌入，参数与词表无关
  - 绝对方案对相对距离的归纳偏置较弱，长序列表现受限
- 绑定来源 ID：vaswani-2017

### 2. 相对位置与局部性偏置（`core.arch.position.relative`）
- 文件：`src/content/handbook/core/arch/position/relative.md`
- order：2
- 摘要：相对位置编码按查询与键的距离或相对索引建模，更贴近局部性与平移不变直觉。代表包括 T5 相对偏置桶以及 ALiBi：后者直接在注意力 logits 上减去与距离成比例的线性惩罚，训练短序列即可外推更长输入。
- 必须覆盖的要点：
  - 相对位置以 i−j 的距离或分桶表示，提升长度外推与平移鲁棒性
  - ALiBi 在注意力 logits 上加负斜率乘距离，无需位置嵌入参数
  - 不同头使用不同斜率，形成多尺度的局部性偏好
  - 相对偏置改变注意力分布，但会削弱远距离检索的灵活性
- 绑定来源 ID：alibi-2021

### 3. 旋转位置编码 RoPE（`core.arch.position.rope`）
- 文件：`src/content/handbook/core/arch/position/rope.md`
- order：3
- 摘要：RoPE 把查询和键的成对维度按位置角度旋转，使内积只依赖相对位移，从而把相对位置信息编码进注意力分数。它无需额外位置嵌入、与自注意力内积结构兼容，成为 Llama、Qwen、DeepSeek 等解码器的主流选择。
- 必须覆盖的要点：
  - 将 d 维向量分成 d/2 个二维子空间，按位置 n 旋转角度 n·θ_i
  - 旋转后内积 q_m^T k_n 只含 m−n 的相对项，实现相对位置编码
  - 旋转角度基频与不同维度尺度决定频率分辨率与可外推长度
  - 可直接作用于每层 Q/K，无需修改注意力整体结构
- 绑定来源 ID：rope-2021

### 4. 长上下文扩展与外推方法（`core.arch.position.extrapolation`）
- 文件：`src/content/handbook/core/arch/position/extrapolation.md`
- order：4
- 摘要：训练长度之外直接外推会使位置频率失配、注意力分数异常。位置插值（PI）把超出范围的位置压缩回训练区间；YaRN 对不同维度分频缩放并结合温度修正；NTK 感知缩放、动态 NTK 与继续预训练共同用于 32K–1M 上下文扩展。
- 必须覆盖的要点：
  - 位置插值按比例压缩位置索引，需少量微调恢复局部频率
  - YaRN 对低频维度插值、高频维度保留，并调整注意力温度与基频
  - 外推性能取决于评测长度、任务类型与注意力熵，短文本基准不能代表长上下文
  - 长上下文扩展常与长文档继续预训练、文档打包策略配套
- 绑定来源 ID：pi-2023、yarn-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `rope-2021` · paper · 2021 · RoFormer: Enhanced Transformer with Rotary Position Embedding — Su et al.；预印本；旋转位置编码（RoPE），现代解码器主流位置方案 https://arxiv.org/abs/2104.09864
- `alibi-2021` · paper · 2021 · Train Short, Test Long: Attention with Linear Biases Enables Input Length Extrapolation — Press et al.；同行评议（ICLR 2022）；ALiBi 线性偏置与长度外推 https://arxiv.org/abs/2108.12409
- `yarn-2023` · paper · 2023 · YaRN: Efficient Context Window Extension of Large Language Models — Peng et al.；同行评议（ICLR 2024）；RoPE 维数分频缩放，兼顾长上下文与效率 https://arxiv.org/abs/2309.00071

单元绑定来源：
- `alibi-2021` · paper · 2021 · Train Short, Test Long: Attention with Linear Biases Enables Input Length Extrapolation — Press et al.；同行评议（ICLR 2022）；ALiBi 线性偏置与长度外推 https://arxiv.org/abs/2108.12409
- `pi-2023` · paper · 2023 · Extending Context Window of Large Language Models via Positional Interpolation — Chen et al.；预印本；位置插值（PI）用于上下文窗口扩展 https://arxiv.org/abs/2306.15595
- `rope-2021` · paper · 2021 · RoFormer: Enhanced Transformer with Rotary Position Embedding — Su et al.；预印本；旋转位置编码（RoPE），现代解码器主流位置方案 https://arxiv.org/abs/2104.09864
- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762
- `yarn-2023` · paper · 2023 · YaRN: Efficient Context Window Extension of Large Language Models — Peng et al.；同行评议（ICLR 2024）；RoPE 维数分频缩放，兼顾长上下文与效率 https://arxiv.org/abs/2309.00071

## 技术演进上下文

- 阶段「理论基础」：注意力最初作为 Seq2Seq 的编码器—解码器对齐机制，让解码器动态聚合编码器状态。随后工作把注意力用于同一序列内部，提出查询—键—值相似度加权与多头表示，形成自注意力；缩放点积与位置编码解决维度与次序问题，使注意力可以独立构成层并堆叠。（局限：注意力随序列长度平方增长，且本身不感知顺序，需位置编码与掩码补充。）
- 阶段「核心瓶颈」：参数与上下文继续扩大后，注意力二次计算和 KV 缓存成为显存与带宽瓶颈；Post-LN 深网梯度不稳定，位置编码限制长度外推；稠密模型每 token 激活全部参数，训练与推理成本随规模线性上升。这些瓶颈推动高效注意力、归一化改进与稀疏化三条路线。（局限：精确注意力仍受 token 数平方限制，长上下文质量与外推能力未被根本解决。）
- 阶段「技术突破」：FlashAttention 以 IO 感知分块实现精确注意力加速；Pre-LN 与 RMSNorm 让深层训练稳定；RoPE 与 GQA 成为解码器标准配置；稀疏 MoE（Switch、GShard）在固定激活计算下扩大总容量；GPT-3 与 Llama 证明 decoder-only 自回归可扩展为通用基座。（局限：FlashAttention 不改变二次复杂度，MoE 引入通信与负载均衡难题，长上下文仍需外推方法。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：核心阶段 · Transformer 推理与硬件基础
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 机制解释与模型内部
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
