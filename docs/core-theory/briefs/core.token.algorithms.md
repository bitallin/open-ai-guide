# 写作简报 · 分词算法

- 主题 ID：`core.token.algorithms`
- 所属方向：`core.token` · Tokenization 与表示学习
- 主题页文件：`src/content/handbook/core/token/algorithms.md`
- 单元目录：`src/content/handbook/core/token/algorithms/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.nlp.words, fnd.nlp.lm
- 相关主题：core.token.vocab, core.token.eval, core.arch.families
- 方向调研笔记：`docs/core-theory/research/core.token.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

分词算法把连续文本离散化为词表单元。主流子词方法包括 BPE 的自底向上合并、WordPiece 的似然增益合并与 Unigram 语言模型的剪枝/采样；SentencePiece 以统一框架支持多种算法与语言无关训练。字节/字符级与无分词器方案则试图消除 OOV、固定词表与脚本偏差，核心张力是词表大小、序列长度、语义单元与可逆性之间的取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. BPE 与合并式分词（`core.token.algorithms.bpe`）
- 文件：`src/content/handbook/core/token/algorithms/bpe.md`
- order：1
- 摘要：BPE 从字符或字节词表出发，反复统计语料中最高频的相邻符号对并合并为新单元，直到达到目标词表大小。它用数据驱动合并逼近常见词片段，能表示未登录词；GPT-2 的 byte-level BPE 以 256 个字节为起点彻底避免 UNK。
- 必须覆盖的要点：
  - 初始符号为字符或字节，迭代选择最高频相邻对并加入词表
  - 合并次数决定词表大小，训练语料与预分词规则显著影响结果
  - byte-level BPE 以 256 个字节为底座，任何 Unicode 文本都可编码
  - 解码只需按序拼接并做字节解码，tiktoken 提供高效实现
- 绑定来源 ID：bpe-2015、gpt2-2019

### 2. WordPiece 与 BERT 分词（`core.token.algorithms.wordpiece`）
- 文件：`src/content/handbook/core/token/algorithms/wordpiece.md`
- order：2
- 摘要：WordPiece 同样从字符开始合并相邻单元，但选择标准是合并后语言模型似然的增益而非单纯频次；BERT 采用 WordPiece，以 ## 标记词内续接片段，并加入 [CLS]、[SEP]、[MASK] 等特殊符号。它与 BPE 的差异主要在合并评分与实现细节。
- 必须覆盖的要点：
  - 以子词语言模型似然增益选择合并对，而非仅看共现频次
  - 词内续接使用前缀 ##，支持贪心最长匹配与子词回退
  - 特殊 token 将分类、分隔、掩码等控制信号纳入同一词表
  - BERT 的英文词表约 30K，脚本覆盖有限，依赖 ## 与 [UNK] 处理生僻词
- 绑定来源 ID：bert-2018

### 3. Unigram 语言模型分词与子词正则（`core.token.algorithms.unigram`）
- 文件：`src/content/handbook/core/token/algorithms/unigram.md`
- order：3
- 摘要：Unigram 从一个较大的候选子词集合出发，用 EM 估计 token 概率，再按删除后语料似然损失剪枝至目标词表。它天然给出多种合法分词的概率，可用于子词采样正则，提升模型对分割噪声的鲁棒性；SentencePiece 同时支持 Unigram 与 BPE。
- 必须覆盖的要点：
  - 以 Unigram 语言模型对分词序列建模，EM 估计词概率
  - 从大词表开始迭代剪枝，优先删除对似然影响最小的单元
  - 同一字符串可有多种分词，按概率采样即子词正则
  - 推理时用 Viterbi 求最优分割，概率模型还可给出分割分布
- 绑定来源 ID：subword-reg-2018、sentencepiece-2018

### 4. SentencePiece 与可逆文本处理（`core.token.algorithms.sentencepiece`）
- 文件：`src/content/handbook/core/token/algorithms/sentencepiece.md`
- order：4
- 摘要：SentencePiece 直接在原始文本上训练与切分，用占位符表示空格，不依赖语言特定的预分词；空格、Unicode 规范化、字节回退与特殊 token 都被纳入可逆流水线，因此适合中文、日文等无空格语言及多语言共享词表。
- 必须覆盖的要点：
  - 以 ▁ 显式表示空格，使原始文本可直接训练，无需预分词
  - 规范化、切分与反切分组成可逆流水线，避免信息丢失
  - 支持字节回退，任何输入都可编码，降低 OOV 与空白敏感问题
  - 提供 BPE 与 Unigram 两种训练模式，可作为库被 Hugging Face 等集成
- 绑定来源 ID：sentencepiece-2018

### 5. 字符、字节与无分词器探索（`core.token.algorithms.boundary`）
- 文件：`src/content/handbook/core/token/algorithms/boundary.md`
- order：5
- 摘要：字符级词表小但序列长，字节级彻底消除 OOV 却进一步拉长序列；无分词器路线用动态字节分块或学习式压缩绕过固定词表。2024 年 Byte Latent Transformer 按字节熵动态分块，说明 token 边界并非唯一选择，但训练与推理成本、成熟度仍是障碍。
- 必须覆盖的要点：
  - 字符/字节级消除未登录词，但序列变长、单 token 语义密度下降
  - Tokenization Is More Than Compression 指出压缩率并不直接决定下游性能
  - Byte Latent Transformer 用动态 patch 替代固定 token，探索无分词器架构
  - 固定词表便于缓存与批处理，无分词器方案需重新设计注意力与评测口径
- 绑定来源 ID：tokenization-compression-2024、blt-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `bpe-2015` · paper · 2015 · Neural Machine Translation of Rare Words with Subword Units — Sennrich et al.；同行评议（ACL 2016）；将 BPE 引入 NMT，子词分割奠基论文 https://arxiv.org/abs/1508.07909
- `sentencepiece-2018` · paper · 2018 · SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing — Kudo, Richardson；同行评议（EMNLP 2018）；语言无关、可逆、含 Unigram 训练的子词框架 https://arxiv.org/abs/1808.06226
- `subword-reg-2018` · paper · 2018 · Subword Regularization: Improving Neural Network Translation Models with Multiple Subword Candidates — Kudo；同行评议（ACL 2018）；Unigram 语言模型分词与采样子词正则 https://arxiv.org/abs/1804.10959

单元绑定来源：
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `blt-2024` · paper · 2024 · Byte Latent Transformer: Patches Scale Better Than Tokens — Pagnoni et al.；预印本；动态字节分块、无固定分词器的架构探索 https://arxiv.org/abs/2412.09871
- `bpe-2015` · paper · 2015 · Neural Machine Translation of Rare Words with Subword Units — Sennrich et al.；同行评议（ACL 2016）；将 BPE 引入 NMT，子词分割奠基论文 https://arxiv.org/abs/1508.07909
- `gpt2-2019` · blog · 2019 · Language Models are Unsupervised Multitask Learners — Radford et al.；技术报告/博客（一手）；GPT-2 与 byte-level BPE https://openai.com/index/better-language-models/
- `sentencepiece-2018` · paper · 2018 · SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing — Kudo, Richardson；同行评议（EMNLP 2018）；语言无关、可逆、含 Unigram 训练的子词框架 https://arxiv.org/abs/1808.06226
- `subword-reg-2018` · paper · 2018 · Subword Regularization: Improving Neural Network Translation Models with Multiple Subword Candidates — Kudo；同行评议（ACL 2018）；Unigram 语言模型分词与采样子词正则 https://arxiv.org/abs/1804.10959
- `tokenization-compression-2024` · paper · 2024 · Tokenization Is More Than Compression — Schmidt et al.；同行评议（EMNLP 2024）；比较不同分词器与压缩率，讨论分词对下游的影响 https://arxiv.org/abs/2402.18376

## 技术演进上下文

- 阶段「理论基础」：子词方法以信息论与最小描述长度视角在词表大小与序列长度间折中：BPE 近似合并高频片段，Unigram 用语言模型概率对分词与词表剪枝，WordPiece 以似然增益选择合并。分布式假设则把语义相似映射为向量空间邻近，为后续嵌入学习提供理论直觉。（局限：压缩或似然目标与下游语言能力并不等价，领域缺乏统一评估标准。）
- 阶段「早期方法」：2015–2018 年，BPE 被引入神经机器翻译以处理稀有词，WordPiece 随 BERT 成为掩码语言模型的标准分词器，SentencePiece 将原始文本、空格与 Unicode 规范化纳入统一框架，支持 Unigram 与 BPE，解决了中文等无空格语言的预分词问题。（局限：早期词表以英文为中心、规模约 30K，非拉丁脚本碎片化严重，字节回退不普及。）
- 阶段「技术突破」：GPT-2 的 byte-level BPE 以 256 字节为底座消除 OOV；tiktoken 提供高效实现；SentencePiece 的 Unigram 与 BPE 以及子词正则提升翻译鲁棒性；Llama 3、Qwen 等将词表扩大到 128K–151K，并改进多语言、代码与数字覆盖；缩放律研究进一步给出词表随模型规模增长的依据。（局限：大词表推高嵌入与输出层成本，尾部 token 训练不足，词表选择与模型、数据规模强耦合。）
- 阶段「方法分化」：分词路线出现分化：字节级 BPE 成为工业主流；字符与字节级以及无分词器方案（如动态字节分块的 Byte Latent Transformer）重新挑战固定 token；表示侧从静态 word2vec 走向 BERT 上下文表示，并进一步出现线性表示假说、叠加理论、稀疏自编码器与机制可解释性研究。（局限：无分词器方案训练与推理成本高，表示可解释性方法仍缺稳定评估与因果验证。）
- 阶段「前沿探索」：前沿包括无分词器动态分块、按语言与模态自适应词表、词表扩展与持续学习、把分词器与模型联合训练；表示侧则用稀疏自编码器、线性探针与机制电路研究概念方向、事实存储与多义叠加，并探索可解释特征用于监控与安全干预。（局限：新方法多在学术规模验证，工业替换成本高；可解释性结论常被质疑稳定性与外推性。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 预训练目标与数学基础
- 大模型数据工程师（`data`）：核心阶段 · 语料来源、语言与分词基础
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
