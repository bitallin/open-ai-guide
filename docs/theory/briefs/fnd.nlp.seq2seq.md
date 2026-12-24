# 写作简报 · 循环网络与 Seq2Seq

- 主题 ID：`fnd.nlp.seq2seq`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/seq2seq.md`
- 单元目录：`src/content/handbook/foundations/nlp/seq2seq/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, fnd.nlp.lm
- 相关主题：core.arch.attention, fnd.nlp.tasks, fnd.nlp.words
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

循环网络通过隐状态递归处理变长序列，Seq2Seq 用编码器-解码器实现端到端翻译，注意力缓解固定向量瓶颈。本主题覆盖 RNN/LSTM/GRU、BPTT 与梯度问题、编码器-解码器、加性/乘性注意力与 beam search，是 Transformer 的直接前身。

## 本模块知识单元（按顺序写独立文件）

### 1. RNN 递归计算与时间反向传播（`fnd.nlp.seq2seq.rnn-bptt`）
- 文件：`src/content/handbook/foundations/nlp/seq2seq/rnn-bptt.md`
- order：1
- 摘要：RNN 在每一步把当前输入与上一隐状态映射为新隐状态，参数沿时间共享。BPTT 展开时间步反向求导，长序列导致连乘 Jacobian，产生梯度消失/爆炸与并行性差。
- 必须覆盖的要点：
  - 隐状态递推 h_t=f(h_{t-1},x_t) 与参数共享
  - 沿时间展开的 BPTT 与截断策略
  - 梯度消失/爆炸、梯度裁剪与长程依赖
  - 循环结构逐步计算带来的并行瓶颈
- 绑定来源 ID：karpathy-rnn、slp3

### 2. LSTM、GRU 与门控机制（`fnd.nlp.seq2seq.lstm-gru`）
- 文件：`src/content/handbook/foundations/nlp/seq2seq/lstm-gru.md`
- order：2
- 摘要：LSTM 用细胞状态与输入/遗忘/输出门控制信息流，缓解长程梯度衰减；GRU 合并门控、参数更少。门控递归网络在机器翻译、语音与字符级语言建模中成为标准序列模型。
- 必须覆盖的要点：
  - 细胞状态与三个门的加性更新
  - GRU 的更新门、重置门与参数节省
  - 门控如何提供近似恒等的梯度通路
  - 字符级生成与序列建模的经验观察
- 绑定来源 ID：colah-lstm、cho-2014-gru

### 3. 编码器-解码器与定长上下文瓶颈（`fnd.nlp.seq2seq.encoder-decoder`）
- 文件：`src/content/handbook/foundations/nlp/seq2seq/encoder-decoder.md`
- order：3
- 摘要：编码器把输入序列压缩为定长向量，解码器据此逐步生成输出，实现端到端翻译。固定向量难以承载长句全部信息，教师强制训练与暴露偏差、beam search 解码成为标准技巧。
- 必须覆盖的要点：
  - 编码器-解码器结构与定长上下文向量
  - 多层 LSTM、双向编码器与输入反转等工程技巧
  - 教师强制、暴露偏差与序列损失
  - beam search、长度归一化与解码（BLEU 细节见 fnd.nlp.tasks）
  - copy/pointer 与 coverage 等经典扩展
- 绑定来源 ID：sutskever-2014-seq2seq、koehn-smt

### 4. 加性/乘性注意力与软对齐（`fnd.nlp.seq2seq.attention-alignment`）
- 文件：`src/content/handbook/foundations/nlp/seq2seq/attention-alignment.md`
- order：4
- 摘要：注意力让解码器每步对编码器全部状态加权求和，权重由当前状态与各输入位置匹配度决定。它缓解定长瓶颈、提供可解释对齐，其 Q/K/V 思路直接演化为 Transformer。
- 必须覆盖的要点：
  - 编码器状态加权和与动态上下文向量
  - Bahdanau 加性注意力与 Luong 乘性/点积
  - 对齐矩阵、软对齐与硬对齐
  - RNN 每步 O(T) vs Transformer 总 O(T²) 与并行性
  - Transformer 把查询-键匹配一般化为 Q/K/V 缩放点积注意力
- 绑定来源 ID：bahdanau-2015-attention、luong-2015-attention

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `cho-2014-gru` · paper · 2014 · Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation — Kyunghyun Cho et al.；同行评议；GRU 与 RNN 编码器-解码器 https://arxiv.org/abs/1406.1078
- `sutskever-2014-seq2seq` · paper · 2014 · Sequence to Sequence Learning with Neural Networks — Ilya Sutskever, Oriol Vinyals, Quoc V. Le；同行评议；基于 LSTM 的编码器-解码器 https://arxiv.org/abs/1409.3215
- `bahdanau-2015-attention` · paper · 2015 · Neural Machine Translation by Jointly Learning to Align and Translate — Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio；同行评议；加性注意力与软对齐 https://arxiv.org/abs/1409.0473

单元绑定来源：
- `bahdanau-2015-attention` · paper · 2015 · Neural Machine Translation by Jointly Learning to Align and Translate — Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio；同行评议；加性注意力与软对齐 https://arxiv.org/abs/1409.0473
- `cho-2014-gru` · paper · 2014 · Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation — Kyunghyun Cho et al.；同行评议；GRU 与 RNN 编码器-解码器 https://arxiv.org/abs/1406.1078
- `colah-lstm` · blog · 2015 · Understanding LSTM Networks — Christopher Olah；技术博客；LSTM/GRU 门控结构的直观图解 https://colah.github.io/posts/2015-08-Understanding-LSTMs/
- `karpathy-rnn` · blog · 2015 · The Unreasonable Effectiveness of Recurrent Neural Networks — Andrej Karpathy；工程博客（一手）；字符级 RNN 的直观实验 https://karpathy.github.io/2015/05/21/rnn-effectiveness/
- `koehn-smt` · book · 2010 · Statistical Machine Translation — Philipp Koehn；教材；噪声信道模型、对齐、解码与 BLEU https://www.statmt.org/book/
- `luong-2015-attention` · paper · 2015 · Effective Approaches to Attention-based Neural Machine Translation — Minh-Thang Luong, Hieu Pham, Christopher D. Manning；同行评议；乘性注意力与全局/局部注意力 https://arxiv.org/abs/1508.04025
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `sutskever-2014-seq2seq` · paper · 2014 · Sequence to Sequence Learning with Neural Networks — Ilya Sutskever, Oriol Vinyals, Quoc V. Le；同行评议；基于 LSTM 的编码器-解码器 https://arxiv.org/abs/1409.3215

## 技术演进上下文

- 阶段「核心瓶颈」：数据稀疏、未登录词、多义性与长距离依赖同时困扰统计方法；SMT 与分类器依赖大量语言特定特征。循环网络虽引入分布式表示，但定长上下文和梯度问题仍限制长句。（局限：可扩展性与表示能力受限，手工特征难以随数据规模自动改进。）
- 阶段「技术突破」：神经语言模型、Word2vec 与 LSTM 让表示学习普及；Seq2Seq 端到端翻译结合注意力对齐，显著缓解定长瓶颈。分布式表示与 GPU 训练改变了 NLP 的建模范式。（局限：序列模型仍需逐步计算，注意力仅作为 RNN 的补丁，并行性受限。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
