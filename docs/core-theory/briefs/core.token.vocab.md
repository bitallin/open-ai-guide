# 写作简报 · 词表、压缩率与多语言

- 主题 ID：`core.token.vocab`
- 所属方向：`core.token` · Tokenization 与表示学习
- 主题页文件：`src/content/handbook/core/token/vocab.md`
- 单元目录：`src/content/handbook/core/token/vocab/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.token.algorithms
- 相关主题：core.token.eval, core.token.embedding, core.arch.families, core.pretrain.scaling
- 方向调研笔记：`docs/core-theory/research/core.token.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

词表大小与构成决定嵌入参数量、平均序列长度、多语言公平性与训练推理成本。过小导致长序列与碎片化，过大使 softmax 与嵌入矩阵膨胀、尾部 token 欠训练。Qwen、Llama 3、Gemma 等扩至 128K–150K 以上；缩放律研究提出词表应随模型与数据规模增长；压缩率、fertility 与跨语言差异是核心指标。

## 本模块知识单元（按顺序写独立文件）

### 1. 词表规模与参数/算力权衡（`core.token.vocab.size`）
- 文件：`src/content/handbook/core/token/vocab/size.md`
- order：1
- 摘要：词表 V 直接决定输入嵌入与输出 softmax 的参数量，并与平均序列长度反向相关。 Scaling Laws with Vocabulary 显示最优词表随模型规模与训练 token 数增长；大模型承受更大词表的能力更强，而小模型过大词表会浪费容量。
- 必须覆盖的要点：
  - 嵌入与未绑定输出头参数量约 2·V·d，权重绑定时可减半
  - V 越大平均序列越短、注意力计算越省，但每个 token 需承载更多信息
  - 联合缩放律表明最优 V 随模型参数量与数据量上升而增大
  - 需在固定算力/数据下比较不同 V，否则结论被序列长度差异混淆
- 绑定来源 ID：vocab-scaling-2024

### 2. 压缩率、fertility 与序列长度（`core.token.vocab.compression`）
- 文件：`src/content/handbook/core/token/vocab/compression.md`
- order：2
- 摘要：压缩率常以 chars/token、bytes/token 或 tokens/word（fertility）衡量。更高压缩减少序列长度与训练步数，却使每个 token 的预测难度与词表覆盖压力上升；压缩率与下游表现并非单调关系，必须在相同算力与数据曝光下比较。
- 必须覆盖的要点：
  - chars/token 或 bytes/token 越高，同文本的 token 序列越短
  - fertility 衡量每词被切成多少 token，跨语言差异显著
  - 高压缩词表未必带来更好下游效果，Tokenization Is More Than Compression 对此做了系统比较
  - 比较分词器应固定模型、算力与训练数据，而非仅固定 token 数
- 绑定来源 ID：tokenization-compression-2024、vocab-scaling-2024

### 3. 多语言、文字系统与公平性（`core.token.vocab.multilingual`）
- 文件：`src/content/handbook/core/token/vocab/multilingual.md`
- order：3
- 摘要：以英文为中心的 BPE 词表会把中文、日文、韩文、阿拉伯文等切成更多碎片，导致同等内容耗用更多 token、成本更高、有效上下文更短。扩大词表并均衡分配多语言子词可缓解；字节回退保证可编码但不保证效率，语言识别与采样配比同样影响公平性。
- 必须覆盖的要点：
  - 非拉丁脚本在英文词表下 fertility 更高，推理成本与延迟不平等
  - Qwen2 使用约 151K 词表，Llama 3 扩至 128K 以覆盖多语言与代码
  - 字节回退解决可编码性，却以极长序列为代价，不能替代语言覆盖
  - 多语言词表分配需与语料配比、评测集语言分布联合设计
- 绑定来源 ID：qwen2-2024、llama3-2024

### 4. 特殊 token、数字、代码与模板（`core.token.vocab.design`）
- 文件：`src/content/handbook/core/token/vocab/design.md`
- order：4
- 摘要：除自然语言子词外，词表还承载特殊控制符、角色/轮次标记、数字切分、空白与缩进模式。特殊 token 预留空间影响后续扩展；数字切分方式影响算术；代码的缩进与空白需要稳定编码；聊天模板与工具调用标记也常由 tokenizer 定义。
- 必须覆盖的要点：
  - BOS、EOS、PAD、角色与工具标记需避免与普通文本冲突并预留扩展位
  - 数字逐位切分利于算术泛化，整体数字 token 压缩更高但泛化受限
  - 代码中的缩进、换行与常见标识符应获得稳定且较短的编码
  - 聊天模板与特殊 token 是接口契约的一部分，变更需评估兼容性
- 绑定来源 ID：llama3-2024、tiktoken

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vocab-scaling-2024` · paper · 2024 · Scaling Laws with Vocabulary: Larger Models Deserve Larger Vocabularies — Tao et al.；预印本；词表大小与模型/数据规模的联合缩放规律 https://arxiv.org/abs/2407.13623
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `qwen2-2024` · report · 2024 · Qwen2 Technical Report — Qwen Team；技术报告（预印本）；含 151K 词汇与 GQA 的开放模型系列 https://arxiv.org/abs/2407.10671

单元绑定来源：
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `qwen2-2024` · report · 2024 · Qwen2 Technical Report — Qwen Team；技术报告（预印本）；含 151K 词汇与 GQA 的开放模型系列 https://arxiv.org/abs/2407.10671
- `tiktoken` · project · 2023 · tiktoken: A fast BPE tokenizer for use with OpenAI's models — OpenAI；官方开源项目（一手）；byte-level BPE 的高效实现 https://github.com/openai/tiktoken
- `tokenization-compression-2024` · paper · 2024 · Tokenization Is More Than Compression — Schmidt et al.；同行评议（EMNLP 2024）；比较不同分词器与压缩率，讨论分词对下游的影响 https://arxiv.org/abs/2402.18376
- `vocab-scaling-2024` · paper · 2024 · Scaling Laws with Vocabulary: Larger Models Deserve Larger Vocabularies — Tao et al.；预印本；词表大小与模型/数据规模的联合缩放规律 https://arxiv.org/abs/2407.13623

## 技术演进上下文

- 阶段「早期方法」：2015–2018 年，BPE 被引入神经机器翻译以处理稀有词，WordPiece 随 BERT 成为掩码语言模型的标准分词器，SentencePiece 将原始文本、空格与 Unicode 规范化纳入统一框架，支持 Unigram 与 BPE，解决了中文等无空格语言的预分词问题。（局限：早期词表以英文为中心、规模约 30K，非拉丁脚本碎片化严重，字节回退不普及。）
- 阶段「核心瓶颈」：随着多语言与代码规模扩大，英文中心词表导致非拉丁文本 fertility 高、token 成本不平；小词表使序列变长，大词表使嵌入与 softmax 参数膨胀。同时，分词边界影响压缩率、语义单元与可学习性，压缩率与下游性能的关系并不简单，需要受控评估。（局限：缺乏统一评估指标与公平算力比较，词表大小与多语言配比难以同时优化。）
- 阶段「技术突破」：GPT-2 的 byte-level BPE 以 256 字节为底座消除 OOV；tiktoken 提供高效实现；SentencePiece 的 Unigram 与 BPE 以及子词正则提升翻译鲁棒性；Llama 3、Qwen 等将词表扩大到 128K–151K，并改进多语言、代码与数字覆盖；缩放律研究进一步给出词表随模型规模增长的依据。（局限：大词表推高嵌入与输出层成本，尾部 token 训练不足，词表选择与模型、数据规模强耦合。）
- 阶段「当前主流」：当前主流是高压缩多语言 BPE 或 Unigram 词表配合特殊 token 与聊天模板；嵌入层与输出头在部分模型绑定、部分解耦，维度与初始化受 μP 等缩放方法约束。评估以 bits-per-byte、fertility、多语言 parity 与下游任务联合进行，强调固定算力比较与分词器审计。（局限：多语言公平与词表尾部覆盖仍不理想，模板与特殊 token 的接口兼容性带来新风险。）
- 阶段「开放问题」：开放问题包括：固定算力下最优词表大小与训练 token 数如何联合缩放，是否存在跨语言的最优分配？无分词器架构能否在千亿规模匹配 BPE 的效率与质量？嵌入与输出权重绑定应如何随模型规模取舍？稀疏自编码器特征是否稳定、可因果干预并足以支持安全应用？（局限：不同研究采用不同模型、数据与评测，结论可比性与复现性不足。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 数据深水区：去重、合成与持续训练
- 大模型数据工程师（`data`）：进阶 · 分词器与多语言数据

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
