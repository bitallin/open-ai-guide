# 写作简报 · 注意力机制

- 主题 ID：`core.arch.attention`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/attention.md`
- 单元目录：`src/content/handbook/core/arch/attention/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, fnd.nlp.seq2seq
- 相关主题：core.arch.position, core.arch.block, core.arch.efficient, sys.inf.kv
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

注意力机制让序列中任意两个位置直接交换信息，是 Transformer 取代循环结构的核心。它由查询—键相似度、softmax 权重与值加权求和构成，并通过多头、因果掩码与缩放点积适配自回归建模。围绕计算复杂度、KV 缓存与表达能力，发展出 MHA、MQA、GQA、MLA 等变体，并与有效感受野和可解释性紧密相关。

## 本模块知识单元（按顺序写独立文件）

### 1. Q/K/V 与缩放点积注意力（`core.arch.attention.qkv`）
- 文件：`src/content/handbook/core/arch/attention/qkv.md`
- order：1
- 摘要：将输入线性投影为查询 Q、键 K、值 V，以 QK^T/√d_k 度量位置间相关度，经 softmax 归一化后加权聚合 V；缩放抑制点积方差随维度增长导致的 softmax 饱和。
- 必须覆盖的要点：
  - 线性投影 Q=XW_Q、K=XW_K、V=XW_V，同一序列可分别承担查询、被查询与内容角色
  - 缩放因子 1/√d_k 将点积方差稳定在常数阶，避免维度增大时 softmax 进入饱和区
  - 注意力权重矩阵 A=softmax(QK^T/√d_k)，输出为 AV，计算与显存复杂度为 O(n^2 d)
  - 因果掩码把未来位置权重置为负无穷，使每个位置只聚合前缀信息
- 绑定来源 ID：vaswani-2017

### 2. 多头注意力与头维度（`core.arch.attention.multihead`）
- 文件：`src/content/handbook/core/arch/attention/multihead.md`
- order：2
- 摘要：把 d_model 拆成 h 个 d_k 维子空间并行计算注意力，再拼接并线性映射；不同头可学习局部、句法、长程等不同关系，单头维度与头数构成容量与通信的权衡。
- 必须覆盖的要点：
  - 总维度 d_model = h·d_k，各头共享输入但使用独立投影矩阵
  - 多头输出拼接后经 W_O 混合，使不同关系模式在残差流中重组
  - 增加头数会降低单头维度与每头表达力，实践中头数常与 d_model 成比例
  - 注意力权重可被可视化与探针分析，但权重高不等于因果贡献大
- 绑定来源 ID：vaswani-2017

### 3. 自注意力、交叉注意力与掩码（`core.arch.attention.cross`）
- 文件：`src/content/handbook/core/arch/attention/cross.md`
- order：3
- 摘要：编码器自注意力双向建模，解码器自注意力因果掩码；交叉注意力以解码状态为查询、编码器输出为键值。三种形态决定信息流方向，也区分 encoder-decoder、encoder-only 与 decoder-only 三类架构。
- 必须覆盖的要点：
  - 自注意力 Q/K/V 同源，双向或因果取决于掩码
  - 交叉注意力 Q 来自解码器、K/V 来自编码器，用于条件生成与翻译
  - 前缀 LM 等混合掩码兼顾双向上下文与自回归生成
  - padding mask 与序列打包 mask 防止无效位置或跨样本信息泄漏
- 绑定来源 ID：vaswani-2017、bert-2018

### 4. MHA→MQA→GQA→MLA 的 KV 压缩路线（`core.arch.attention.variants`）
- 文件：`src/content/handbook/core/arch/attention/variants.md`
- order：4
- 摘要：自回归解码时 KV 缓存随层数、头数与上下文线性增长，成为显存与带宽瓶颈。MQA 让所有查询头共享一个 K/V 头；GQA 分组共享；MLA 将 K/V 低秩压缩到潜在向量再在推理时还原，以更低缓存换取接近 MHA 的质量。
- 必须覆盖的要点：
  - MQA 把 KV 头数降为 1，大幅减少缓存读写，但可能损害质量与稳定性
  - GQA 将查询头分为 G 组、每组共享 KV，在质量与缓存间折中，已被 Llama 2/3 等采用
  - MLA 用低秩联合压缩 K/V 表示（DeepSeek-V2），缓存维度显著低于 MHA
  - 压缩方案须与 RoPE 位置编码、张量并行切分方式协同设计
- 绑定来源 ID：gqa-2023、deepseek-v2

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762
- `mqa-2019` · paper · 2019 · Fast Transformer Decoding: One Write-Head is All You Need — Shazeer；预印本；多查询注意力（MQA）原始工作，显著降低解码时 KV 缓存与带宽 https://arxiv.org/abs/1911.02150
- `gqa-2023` · paper · 2023 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints — Ainslie et al.；同行评议（EMNLP 2023）；分组查询注意力，以少量精度损失压缩 KV 缓存 https://arxiv.org/abs/2305.13245

单元绑定来源：
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `deepseek-v2` · report · 2024 · DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model — DeepSeek-AI；技术报告；MLA 低秩压缩 KV cache https://arxiv.org/abs/2405.04434
- `gqa-2023` · paper · 2023 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints — Ainslie et al.；同行评议（EMNLP 2023）；分组查询注意力，以少量精度损失压缩 KV 缓存 https://arxiv.org/abs/2305.13245
- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762

## 技术演进上下文

- 阶段「理论基础」：注意力最初作为 Seq2Seq 的编码器—解码器对齐机制，让解码器动态聚合编码器状态。随后工作把注意力用于同一序列内部，提出查询—键—值相似度加权与多头表示，形成自注意力；缩放点积与位置编码解决维度与次序问题，使注意力可以独立构成层并堆叠。（局限：注意力随序列长度平方增长，且本身不感知顺序，需位置编码与掩码补充。）
- 阶段「早期方法」：2017 年 Transformer 以多头自注意力、前馈网络、残差与 LayerNorm 替代循环，编码器—解码器在翻译上训练更快、质量更高。随后 BERT 用双向编码器加 MLM、GPT 用因果解码器加自回归、T5 用编码器—解码器加 span corruption，形成三类主干，各自在理解、生成与迁移任务上验证可行性。（局限：早期模型上下文仅数百到数千 token，深层 Post-LN 训练不稳，长序列计算昂贵。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：核心阶段 · Transformer 推理与硬件基础
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 稠密检索、索引与混合检索
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性
- 具身智能算法工程师（`embodied`）：核心阶段 · 感知、表征与交互基础
- 数学与 AI 基础理论（`foundations`）：进阶 · 大模型架构与训练理论

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
