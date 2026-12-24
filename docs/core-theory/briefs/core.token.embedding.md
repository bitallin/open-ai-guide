# 写作简报 · 嵌入、输出头与权重绑定

- 主题 ID：`core.token.embedding`
- 所属方向：`core.token` · Tokenization 与表示学习
- 主题页文件：`src/content/handbook/core/token/embedding.md`
- 单元目录：`src/content/handbook/core/token/embedding/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.token.algorithms, fnd.dl.neural
- 相关主题：core.token.repr, core.arch.block, core.pretrain.optim, core.token.vocab
- 方向调研笔记：`docs/core-theory/research/core.token.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

嵌入层将 token id 映射为 d 维向量，输出头把隐藏状态映射回词表 logits；两者可共享权重（weight tying）以减少参数、改善尾部 token 并稳定训练，也可解耦以增加表达。维度、初始化、归一化、缩放因子与输出 softmax 的设计直接影响训练稳定性与生成分布，是词表规模、模型宽度与推理成本之间的枢纽。

## 本模块知识单元（按顺序写独立文件）

### 1. 嵌入查找与词表矩阵（`core.token.embedding.lookup`）
- 文件：`src/content/handbook/core/token/embedding/lookup.md`
- order：1
- 摘要：嵌入矩阵 E 的每一行是一个 token 的向量表示，前向时按 id 查表取出并送入 Transformer 块。嵌入通常采用较小方差的正态初始化，并与位置编码或归一化配合；其参数量为 V×d，超大词表时可能主导模型参数与显存。
- 必须覆盖的要点：
  - 前向等价于 one-hot 与 E 相乘，实现为按 id 的行查找
  - 常见初始化为标准差 0.02 的正态分布，或按维度的缩放初始化
  - 参数量为 V×d，大词表模型中嵌入层可占总参数相当比例
  - Embedding 学习率与权重衰减常单独设置，避免破坏已学词向量
- 绑定来源 ID：output-embedding-2016

### 2. 权重绑定（Weight Tying）的利弊（`core.token.embedding.tying`）
- 文件：`src/content/handbook/core/token/embedding/tying.md`
- order：2
- 摘要：权重绑定让输入嵌入矩阵与输出投影共享同一 V×d 矩阵，减少参数并把输入、输出空间对齐。Press 与 Wolf 的经验工作以及 Inan 等人的损失分解都支持其正则化收益；小模型受益明显，但部分大模型（如 Llama）选择不绑定以保留输出侧自由度。
- 必须覆盖的要点：
  - 输入嵌入与输出头共享矩阵，可节省约 V×d 参数
  - 共享使 token 表示同时受下一 token 预测梯度塑造，具正则作用
  - Gemma 等模型采用绑定，Llama 系列通常不绑定
  - 绑定可能限制输入与输出空间表达，对大规模模型收益未必一致
- 绑定来源 ID：output-embedding-2016、tying-2016

### 3. 输出头、logits 与 softmax（`core.token.embedding.head`）
- 文件：`src/content/handbook/core/token/embedding/head.md`
- order：3
- 摘要：隐藏状态经未嵌入矩阵投影为词表 logits，再经 softmax 得到下一 token 分布。大词表使输出投影与 softmax 计算昂贵，需词表并行或分块；logit 幅值控制（归一化、温度、soft-capping）影响训练稳定性与生成分布。
- 必须覆盖的要点：
  - logits 等于隐藏状态乘输出矩阵，维度为词表大小 V
  - 大 V 下输出层计算与显存占用高，常用词表并行跨设备切分
  - 温度缩放与 top-k/top-p 采样作用于 softmax 分布，不改变模型本身
  - Gemma 2 使用 logit soft-capping 限制 logits 范围以稳定训练
- 绑定来源 ID：gemma2-2024、gpt2-2019

### 4. 嵌入空间、缩放与归一化（`core.token.embedding.geometry`）
- 文件：`src/content/handbook/core/token/embedding/geometry.md`
- order：4
- 摘要：嵌入向量与未嵌入向量的范数、均值及夹角影响优化与生成。μP 等参数化方法要求嵌入初始化及学习率随宽度缩放；层归一化前后尺度需与残差流匹配；向量各向异性与范数增长会影响表示几何和下游线性探测，故常配合归一化或尺度约束。
- 必须覆盖的要点：
  - 嵌入范数随训练增长，未归一化时可能使 logits 尺度失控
  - μP 要求嵌入初始化与学习率随模型宽度做相应缩放
  - 各向异性（向量集中在一锥面）会削弱余弦相似度等几何度量
  - 输出 logit 归一化或 soft-capping 可解耦表示范数与预测置信度
- 绑定来源 ID：mup-2022、gemma-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `output-embedding-2016` · paper · 2016 · Using the Output Embedding to Improve Language Models — Press, Wolf；同行评议（EACL 2017）；输出层与输入嵌入共享（weight tying）的实证 https://arxiv.org/abs/1608.05859
- `tying-2016` · paper · 2016 · Tying Word Vectors and Word Classifiers: A Loss Framework for Language Modeling — Inan et al.；同行评议（ICLR 2017）；从损失分解角度论证输入/输出权重绑定 https://arxiv.org/abs/1611.01462
- `gemma-2024` · report · 2024 · Gemma: Open Models Based on Gemini Research and Technology — Gemma Team；技术报告（预印本）；GEMM 与词嵌入绑定等设计细节 https://arxiv.org/abs/2403.08295

单元绑定来源：
- `gemma-2024` · report · 2024 · Gemma: Open Models Based on Gemini Research and Technology — Gemma Team；技术报告（预印本）；GEMM 与词嵌入绑定等设计细节 https://arxiv.org/abs/2403.08295
- `gemma2-2024` · report · 2024 · Gemma 2: Improving Open Language Models at a Practical Size — Gemma Team；技术报告（预印本）；滑动窗口/全注意力交替、logit soft-capping、蒸馏 https://arxiv.org/abs/2408.00118
- `gpt2-2019` · blog · 2019 · Language Models are Unsupervised Multitask Learners — Radford et al.；技术报告/博客（一手）；GPT-2 与 byte-level BPE https://openai.com/index/better-language-models/
- `mup-2022` · paper · 2022 · Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer — Yang et al.；同行评议（NeurIPS 2022）；μP 超参数迁移 https://arxiv.org/abs/2203.03466
- `output-embedding-2016` · paper · 2016 · Using the Output Embedding to Improve Language Models — Press, Wolf；同行评议（EACL 2017）；输出层与输入嵌入共享（weight tying）的实证 https://arxiv.org/abs/1608.05859
- `tying-2016` · paper · 2016 · Tying Word Vectors and Word Classifiers: A Loss Framework for Language Modeling — Inan et al.；同行评议（ICLR 2017）；从损失分解角度论证输入/输出权重绑定 https://arxiv.org/abs/1611.01462

## 技术演进上下文

- 阶段「技术突破」：GPT-2 的 byte-level BPE 以 256 字节为底座消除 OOV；tiktoken 提供高效实现；SentencePiece 的 Unigram 与 BPE 以及子词正则提升翻译鲁棒性；Llama 3、Qwen 等将词表扩大到 128K–151K，并改进多语言、代码与数字覆盖；缩放律研究进一步给出词表随模型规模增长的依据。（局限：大词表推高嵌入与输出层成本，尾部 token 训练不足，词表选择与模型、数据规模强耦合。）
- 阶段「当前主流」：当前主流是高压缩多语言 BPE 或 Unigram 词表配合特殊 token 与聊天模板；嵌入层与输出头在部分模型绑定、部分解耦，维度与初始化受 μP 等缩放方法约束。评估以 bits-per-byte、fertility、多语言 parity 与下游任务联合进行，强调固定算力比较与分词器审计。（局限：多语言公平与词表尾部覆盖仍不理想，模板与特殊 token 的接口兼容性带来新风险。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- 大模型后训练工程师（`posttraining`）：进阶 · 训练稳定性与基础设施
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 稠密检索、索引与混合检索
- 对齐与可解释性研究员（`alignment-research`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
