# 写作简报 · 表示学习与线性表示

- 主题 ID：`core.token.repr`
- 所属方向：`core.token` · Tokenization 与表示学习
- 主题页文件：`src/content/handbook/core/token/repr.md`
- 单元目录：`src/content/handbook/core/token/repr/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.token.embedding, fnd.dl.neural
- 相关主题：core.arch.theory, ev.safe.interp, core.token.eval
- 方向调研笔记：`docs/core-theory/research/core.token.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

表示学习关注 token、句子与概念的嵌入空间是否线性编码语义、句法与事实。从 word2vec 的分布式假设到 BERT 上下文表示，再到线性表示假说、叠加与稀疏自编码器，研究显示概念常以方向编码，但多义性、几何各向异性与探测方法的因果性仍有争议。

## 本模块知识单元（按顺序写独立文件）

### 1. 分布式表示与上下文嵌入（`core.token.repr.distributional`）
- 文件：`src/content/handbook/core/token/repr/distributional.md`
- order：1
- 摘要：word2vec 用共现预测学习词向量，语义相似体现在几何邻近；BERT 等上下文嵌入按上下文改变表示，静态词向量退化为多层或多 token 平均。探针研究发现 BERT 的层间表示从词法、句法到语义层次递进，但静态与上下文的边界并非绝对。
- 必须覆盖的要点：
  - word2vec 的 skip-gram/CBOW 用局部共现预测学习稠密词向量
  - 分布式假设将语义相似与向量空间邻近对应，但反例与各向异性存在
  - 上下文嵌入按语境变化，同词在不同句中的向量不同
  - 层间线性探针显示句法、语义信息在深度上分层编码
- 绑定来源 ID：mikolov-2013-word2vec、tenney-2019

### 2. 线性表示假说与因果结构（`core.token.repr.linear`）
- 文件：`src/content/handbook/core/token/repr/linear.md`
- order：2
- 摘要：线性表示假说认为概念在激活空间中对应方向，分类器权重与激活的内积决定行为；CCS 通过对比一致性在无监督下寻找潜在知识方向；空间与时间的线性结构进一步支持该假说。但探测准确只表明信息存在，不证明模型在推理中使用该方向，需要因果干预与消融验证。
- 必须覆盖的要点：
  - 概念方向假说：语义属性可用激活空间中的向量方向表示
  - 线性探针可由激活线性预测属性，但无法单独证明因果使用
  - CCS 通过正反陈述的对比一致性寻找潜在真假方向，无需标签
  - 模型内部可形成与物理空间、时间对应的线性结构，但仍需干预检验
- 绑定来源 ID：linear-rep-2023、ccs-2022

### 3. 叠加、多义性与稀疏特征（`core.token.repr.superposition`）
- 文件：`src/content/handbook/core/token/repr/superposition.md`
- order：3
- 摘要：模型维度少于待表示概念数时，可用近似正交的稀疏方向叠加编码多个特征，这解释了单个神经元的多义性。Toy Models 展示叠加随稀疏度出现的相变；稀疏自编码器用超完备字典把激活分解为更稀疏、更可解释的特征，但重构误差与稀疏度存在权衡。
- 必须覆盖的要点：
  - 叠加使有限维度编码远超维数的特征，代价是干扰与多义神经元
  - 特征稀疏度、重要性不均衡时叠加更划算，存在相变行为
  - 稀疏自编码器以 L1 稀疏约束学习超完备特征字典
  - SAE 特征的可解释性受字典宽度、稀疏系数与重构质量影响
- 绑定来源 ID：superposition-2022、sae-features-2023

### 4. 表示的可解释性边界与争议（`core.token.repr.limitations`）
- 文件：`src/content/handbook/core/token/repr/limitations.md`
- order：4
- 摘要：大规模 SAE 特征（如 Claude 3 Sonnet 的 scaling monosemanticity）展示了提取可解释特征与干预的潜力，但特征选择、稳定性、评估标准与'单义'主张仍受质疑。线性结构可能只覆盖部分表征，非线性编码与计算电路仍需其他工具；可解释性发现的应用必须通过因果实验验证。
- 必须覆盖的要点：
  - 大规模 SAE 可提取概念特征并用于激活干预，但特征集合依赖训练设置
  - 特征稳定性与可重复性不足，不同字典可能给出不同解释
  - 线性方向只是表征的一部分，非线性组合与电路需要机制分析补充
  - 可解释性结论应通过激活修补、消融与下游安全用例验证
- 绑定来源 ID：monosemanticity-2024、physics-lm-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `linear-rep-2023` · paper · 2023 · The Linear Representation Hypothesis and the Geometry of Large Language Models — Park et al.；预印本；线性表示假说，概念方向与因果内积 https://arxiv.org/abs/2311.03658
- `superposition-2022` · paper · 2022 · Toy Models of Superposition — Elhage et al.；预印本/工程报告；叠加假说，解释神经元多义性 https://arxiv.org/abs/2209.10652
- `sae-features-2023` · paper · 2023 · Sparse Autoencoders Find Highly Interpretable Features in Language Models — Hoagy Cunningham et al.；同行评议；稀疏自编码器可解释特征 https://arxiv.org/abs/2309.08600

单元绑定来源：
- `ccs-2022` · paper · 2022 · Discovering Latent Knowledge in Language Models Without Supervision — Burns et al.；同行评议（ICLR 2023）；无监督对比一致性搜索（CCS）探测潜在知识 https://arxiv.org/abs/2212.03827
- `linear-rep-2023` · paper · 2023 · The Linear Representation Hypothesis and the Geometry of Large Language Models — Park et al.；预印本；线性表示假说，概念方向与因果内积 https://arxiv.org/abs/2311.03658
- `mikolov-2013-word2vec` · paper · 2013 · Efficient Estimation of Word Representations in Vector Space — Tomas Mikolov et al.；预印本；CBOW 与 Skip-gram 词向量 https://arxiv.org/abs/1301.3781
- `monosemanticity-2024` · blog · 2024 · Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet — Templeton et al.；工程博客（一手）；大规模稀疏字典学习提取可解释特征，存在方法学争议 https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html
- `physics-lm-2023` · paper · 2023 · Physics of Language Models: Part 3.1, Knowledge Storage and Extraction — Allen-Zhu, Li；预印本；以可控实验研究语言模型如何存储与提取知识 https://arxiv.org/abs/2309.14316
- `sae-features-2023` · paper · 2023 · Sparse Autoencoders Find Highly Interpretable Features in Language Models — Hoagy Cunningham et al.；同行评议；稀疏自编码器可解释特征 https://arxiv.org/abs/2309.08600
- `superposition-2022` · paper · 2022 · Toy Models of Superposition — Elhage et al.；预印本/工程报告；叠加假说，解释神经元多义性 https://arxiv.org/abs/2209.10652
- `tenney-2019` · paper · 2019 · Visualizing and Measuring the Geometry of BERT — Tenney et al.；同行评议（NeurIPS 2019）；探测 BERT 表示中的句法/语义几何 https://arxiv.org/abs/1906.02715

## 技术演进上下文

- 阶段「理论基础」：子词方法以信息论与最小描述长度视角在词表大小与序列长度间折中：BPE 近似合并高频片段，Unigram 用语言模型概率对分词与词表剪枝，WordPiece 以似然增益选择合并。分布式假设则把语义相似映射为向量空间邻近，为后续嵌入学习提供理论直觉。（局限：压缩或似然目标与下游语言能力并不等价，领域缺乏统一评估标准。）
- 阶段「方法分化」：分词路线出现分化：字节级 BPE 成为工业主流；字符与字节级以及无分词器方案（如动态字节分块的 Byte Latent Transformer）重新挑战固定 token；表示侧从静态 word2vec 走向 BERT 上下文表示，并进一步出现线性表示假说、叠加理论、稀疏自编码器与机制可解释性研究。（局限：无分词器方案训练与推理成本高，表示可解释性方法仍缺稳定评估与因果验证。）
- 阶段「前沿探索」：前沿包括无分词器动态分块、按语言与模态自适应词表、词表扩展与持续学习、把分词器与模型联合训练；表示侧则用稀疏自编码器、线性探针与机制电路研究概念方向、事实存储与多义叠加，并探索可解释特征用于监控与安全干预。（局限：新方法多在学术规模验证，工业替换成本高；可解释性结论常被质疑稳定性与外推性。）
- 阶段「开放问题」：开放问题包括：固定算力下最优词表大小与训练 token 数如何联合缩放，是否存在跨语言的最优分配？无分词器架构能否在千亿规模匹配 BPE 的效率与质量？嵌入与输出权重绑定应如何随模型规模取舍？稀疏自编码器特征是否稳定、可因果干预并足以支持安全应用？（局限：不同研究采用不同模型、数据与评测，结论可比性与复现性不足。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 可解释性与机制
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 重排、生成与证据核验
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
