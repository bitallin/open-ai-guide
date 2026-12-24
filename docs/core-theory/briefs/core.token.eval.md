# 写作简报 · 分词器训练与评估

- 主题 ID：`core.token.eval`
- 所属方向：`core.token` · Tokenization 与表示学习
- 主题页文件：`src/content/handbook/core/token/eval.md`
- 单元目录：`src/content/handbook/core/token/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.token.algorithms, core.token.vocab
- 相关主题：core.token.embedding, core.pretrain.eval, core.token.repr
- 方向调研笔记：`docs/core-theory/research/core.token.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

分词器评估需同时看压缩效率、语言覆盖、序列统计与下游任务，而非只看词表大小或平均 token 数。常用指标包括 bits-per-byte、chars/token、fertility、Rényi 熵与多语言 parity；需在相同算力与数据条件下比较，并检查鲁棒性（大小写、空白、Unicode、罕见或故障 token）与可复现性。

## 本模块知识单元（按顺序写独立文件）

### 1. 内在指标：压缩率、bpb 与熵（`core.token.eval.intrinsic`）
- 文件：`src/content/handbook/core/token/eval/intrinsic.md`
- order：1
- 摘要：内在评价不训练大模型，直接统计分词器在语料上的压缩与覆盖特性：bytes/token、chars/token、tokens/word（fertility）、词表利用率与 Rényi 熵。bits-per-byte 通过把困惑度按字节归一化，使不同词表/不同分词器的语言模型可比。
- 必须覆盖的要点：
  - bytes/token 与 chars/token 衡量压缩效率，越高序列越短
  - fertility 即每词 token 数，能暴露脚本/语言间的碎片化差异
  - bits-per-byte 将交叉熵除以 UTF-8 字节数，跨分词器比较语言模型
  - Rényi 熵与词表覆盖率刻画分词分布的均匀性与长尾使用
- 绑定来源 ID：tokenization-compression-2024、sentencepiece-2018

### 2. 下游影响与受控比较（`core.token.eval.downstream`）
- 文件：`src/content/handbook/core/token/eval/downstream.md`
- order：2
- 摘要：分词器通过序列长度、词表难度与子词边界影响模型学习，压缩率高不必然下游更好。受控比较需固定模型规模、训练算力与数据，或至少固定 token 预算并同时报告字节级指标；更换分词器通常需要重新训练嵌入与模型，旧结论不可直接迁移。
- 必须覆盖的要点：
  - 压缩率与下游任务表现并非单调关系，代码、数学对切分尤其敏感
  - 公平比较应匹配算力/数据或匹配 token 预算，并控制模型尺寸
  - 换分词器需重训嵌入或整模型，评测需包含字节级归一化指标
  - 词表规模缩放律表明最优分词器依赖模型与数据规模
- 绑定来源 ID：tokenization-compression-2024、vocab-scaling-2024

### 3. 鲁棒性、故障 token 与多语言一致性（`core.token.eval.robustness`）
- 文件：`src/content/handbook/core/token/eval/robustness.md`
- order：3
- 摘要：分词器对大小写、空白、Unicode 规范化、组合字符与罕见脚本敏感，可能出现无法稳定编码的故障 token 或模型未充分训练的罕见 token。多语言一致性要求不同文字系统在 fertility 与 bits-per-byte 上尽量接近；聊天特殊 token 与用户文本冲突也会带来注入或误解析风险。
- 必须覆盖的要点：
  - Unicode 规范化与空白处理需固定，否则同一文本可得不同 token
  - 罕见/故障 token 常对应异常梯度或生成退化，需专项审计
  - 不同文字 fertility 差异会放大推理成本与上下文占用不平等
  - 特殊 token 与普通文本同形或用户可控时需防护注入与模板破坏
- 绑定来源 ID：sentencepiece-2018、llama3-2024

### 4. 评估协议与可复现工具（`core.token.eval.protocol`）
- 文件：`src/content/handbook/core/token/eval/protocol.md`
- order：4
- 摘要：可靠的分词器评估需在留出语料上训练/测试，报告多语言配额、词表利用与压缩统计，并公开词表、规范化规则与训练代码。可复现流程包括固定语料版本、扫描词表大小、记录解码可逆性与特殊 token 行为，并在小规模模型上做验证。
- 必须覆盖的要点：
  - 在留出语料上统计压缩与覆盖，避免训练语料泄漏抬高指标
  - 扫描词表大小与算法（BPE/Unigram）并记录规范化配置
  - 公开词表文件、合并规则与训练代码，保证可复现与可审计
  - 在受控小模型上验证分词器改动，再决定是否用于大规模预训练
- 绑定来源 ID：cs336、tokenization-compression-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `tokenization-compression-2024` · paper · 2024 · Tokenization Is More Than Compression — Schmidt et al.；同行评议（EMNLP 2024）；比较不同分词器与压缩率，讨论分词对下游的影响 https://arxiv.org/abs/2402.18376
- `sentencepiece-2018` · paper · 2018 · SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing — Kudo, Richardson；同行评议（EMNLP 2018）；语言无关、可逆、含 Unigram 训练的子词框架 https://arxiv.org/abs/1808.06226
- `vocab-scaling-2024` · paper · 2024 · Scaling Laws with Vocabulary: Larger Models Deserve Larger Vocabularies — Tao et al.；预印本；词表大小与模型/数据规模的联合缩放规律 https://arxiv.org/abs/2407.13623

单元绑定来源：
- `cs336` · course · 2025 · CS336: Language Modeling from Scratch — Stanford CS336 Teaching Team；课程（一手）；覆盖分词、Transformer、缩放律、数据与评测的实现型课程 https://cs336.stanford.edu/
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `sentencepiece-2018` · paper · 2018 · SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing — Kudo, Richardson；同行评议（EMNLP 2018）；语言无关、可逆、含 Unigram 训练的子词框架 https://arxiv.org/abs/1808.06226
- `tokenization-compression-2024` · paper · 2024 · Tokenization Is More Than Compression — Schmidt et al.；同行评议（EMNLP 2024）；比较不同分词器与压缩率，讨论分词对下游的影响 https://arxiv.org/abs/2402.18376
- `vocab-scaling-2024` · paper · 2024 · Scaling Laws with Vocabulary: Larger Models Deserve Larger Vocabularies — Tao et al.；预印本；词表大小与模型/数据规模的联合缩放规律 https://arxiv.org/abs/2407.13623

## 技术演进上下文

- 阶段「核心瓶颈」：随着多语言与代码规模扩大，英文中心词表导致非拉丁文本 fertility 高、token 成本不平；小词表使序列变长，大词表使嵌入与 softmax 参数膨胀。同时，分词边界影响压缩率、语义单元与可学习性，压缩率与下游性能的关系并不简单，需要受控评估。（局限：缺乏统一评估指标与公平算力比较，词表大小与多语言配比难以同时优化。）
- 阶段「当前主流」：当前主流是高压缩多语言 BPE 或 Unigram 词表配合特殊 token 与聊天模板；嵌入层与输出头在部分模型绑定、部分解耦，维度与初始化受 μP 等缩放方法约束。评估以 bits-per-byte、fertility、多语言 parity 与下游任务联合进行，强调固定算力比较与分词器审计。（局限：多语言公平与词表尾部覆盖仍不理想，模板与特殊 token 的接口兼容性带来新风险。）
- 阶段「开放问题」：开放问题包括：固定算力下最优词表大小与训练 token 数如何联合缩放，是否存在跨语言的最优分配？无分词器架构能否在千亿规模匹配 BPE 的效率与质量？嵌入与输出权重绑定应如何随模型规模取舍？稀疏自编码器特征是否稳定、可因果干预并足以支持安全应用？（局限：不同研究采用不同模型、数据与评测，结论可比性与复现性不足。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 数据深水区：去重、合成与持续训练
- 大模型数据工程师（`data`）：进阶 · 分词器与多语言数据

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
