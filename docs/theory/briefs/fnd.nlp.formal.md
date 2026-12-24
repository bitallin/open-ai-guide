# 写作简报 · 形式语言、句法与语义

- 主题 ID：`fnd.nlp.formal`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/formal.md`
- 单元目录：`src/content/handbook/foundations/nlp/formal/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.discrete
- 相关主题：fnd.nlp.linguistics, fnd.nlp.tasks, fnd.nlp.seq2seq
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

形式语言理论用文法、自动机与计算模型刻画语言的结构与可判定性；句法分析从 CFG/PCFG 到依存语法恢复句子结构，形式语义则把句法组合映射为可计算的逻辑意义。本主题为理解语言学、解析算法与神经模型的表达能力提供理论框架。

## 本模块知识单元（按顺序写独立文件）

### 1. 形式文法、乔姆斯基层级与文法等价（`fnd.nlp.formal.grammar`）
- 文件：`src/content/handbook/foundations/nlp/formal/grammar.md`
- order：1
- 摘要：形式文法用产生式定义语言；乔姆斯基层级按产生式形式划分为正则、上下文无关、上下文有关与无限制文法，对应逐级增强的计算模型，为分析算法复杂度与神经网络表达能力提供标尺。
- 必须覆盖的要点：
  - 字母表、字符串、语言与产生式
  - 乔姆斯基层级与包含关系
  - 正则/上下文无关/上下文有关/递归可枚举
  - 文法歧义、左递归与范式转换
  - 形式语言与自然语言的边界
- 绑定来源 ID：chomsky-1956、kozen-1997-automata、illusion-state-ssm-2024

### 2. 有限状态自动机、转导与形态分析（`fnd.nlp.formal.automata`）
- 文件：`src/content/handbook/foundations/nlp/formal/automata.md`
- order：2
- 摘要：有限状态自动机识别正则语言，确定化与最小化给出规范形式；有限状态转导器把输入串映射为输出串，用于词形分析、拼写纠错与序列标签，但无法捕获跨括号/远程依存的结构。
- 必须覆盖的要点：
  - DFA/NFA 与子集构造、最小化
  - 正则表达式、泵引理与语言闭包
  - 有限状态转导、加权 FST 与 Viterbi
  - 形态分析、拼写纠错与分词
  - FST 的局限与上下文无关扩展
- 绑定来源 ID：kozen-1997-automata、slp3、mohri-1997-fst

### 3. 上下文无关文法、CKY 与 PCFG（`fnd.nlp.formal.cfg`）
- 文件：`src/content/handbook/foundations/nlp/formal/cfg.md`
- order：3
- 摘要：CFG 用非终结符、终结符与产生式描述句法嵌套，CKY/Earley 算法在 O(n³) 时间做识别与解析；PCFG 为产生式加概率，用 inside 算法求边际、Viterbi 求最可能树，但独立性假设与标注不一致限制效果。
- 必须覆盖的要点：
  - CFG、推导树与歧义
  - Chomsky 范式与 CKY 动态规划
  - Earley 算法与复杂度
  - PCFG、inside-outside 与 EM 估计
  - 语言模型化、标注不一致与结构监督
- 绑定来源 ID：manning-schutze-1999、klein-manning-2003、slp3

### 4. 依存句法、转移式与图式解析（`fnd.nlp.formal.dependency`）
- 文件：`src/content/handbook/foundations/nlp/formal/dependency.md`
- order：4
- 摘要：依存语法用词间有向关系表示句法结构，转移式（arc-standard/arc-eager）与图式（Eisner/MST）解析给出不同的时间-搜索权衡；投影性、非投影性与 UD 标注规范决定可解析性与评估口径。
- 必须覆盖的要点：
  - 依存树、投影性与非投影性
  - 转移式解析（arc-standard/arc-eager）与复杂度
  - 图式解析（Eisner/MST）与全局优化
  - 依存标注规范与 UD 的边界（语料与规范见 linguistics）
  - UAS/LAS 评估与典型错误
- 绑定来源 ID：kubler-2009-dependency、slp3、ud

### 5. 组合范畴文法、λ-演算与形式语义（`fnd.nlp.formal.semantics`）
- 文件：`src/content/handbook/foundations/nlp/formal/semantics.md`
- order：5
- 摘要：形式语义把句法结构组合映射为可计算的逻辑意义：λ-演算与类型论提供组合机制，蒙塔古语法把自然语言表达式解释为模型论对象，CCG 统一句法与语义组合；本单元还讨论量词辖域、事件语义、语义解析与组合泛化。
- 必须覆盖的要点：
  - λ-演算、类型与 β-归约
  - 蒙塔古语法、模型论语义与类型提升
  - 组合范畴文法（CCG）的句法—语义接口
  - 量词辖域、事件语义与语义解析
  - 组合泛化、神经符号与语义评测前沿
- 绑定来源 ID：steedman-2000、montague-1970、heim-kratzer-1998、imperfective-paradox-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `chomsky-1956` · paper · 1956 · Three models for the description of language — Noam Chomsky；形式语言与生成文法的奠基论文 https://doi.org/10.1109/TIT.1956.1056813
- `kozen-1997-automata` · book · 1997 · Automata and Computability — Dexter C. Kozen；教材；自动机、可计算性与形式语言经典导论（Springer 页面 200，题名核验） https://link.springer.com/book/10.1007/978-1-4612-1844-9
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `klein-manning-2003` · paper · 2003 · Accurate Unlexicalized Parsing — Dan Klein, Christopher D. Manning；PCFG 与无词化句法分析 https://aclanthology.org/P03-1054/
- `formal-lang-bench-2026` · paper · 2026 · Benchmarking Neural Networks on Formal Language Classes — Brian DuSell, Alexandra Butoi, Selim Jerad et al.；2026 预印本；形式语言类别的神经网络基准 https://arxiv.org/abs/2612.00199v1

单元绑定来源：
- `chomsky-1956` · paper · 1956 · Three models for the description of language — Noam Chomsky；形式语言与生成文法的奠基论文 https://doi.org/10.1109/TIT.1956.1056813
- `heim-kratzer-1998` · book · 1998 · Semantics in Generative Grammar — Irene Heim, Angelika Kratzer；生成语法语义学教材 https://www.wiley.com/en-us/Semantics+in+Generative+Grammar-p-9780631197133
- `illusion-state-ssm-2024` · paper · 2024 · The Illusion of State in State-Space Models — William Merrill, Jackson Petty, Ashish Sabharwal；同行评议（ICML 2024）；状态空间模型的状态跟踪与形式语言表达力限制（arXiv API 核验） https://arxiv.org/abs/2404.08819
- `imperfective-paradox-2026` · paper · 2026 · The Imperfective Paradox in Large Language Models — Bolei Ma, Yusuke Miyao；同行评议（ACL 2026）；事件组合语义的 ImperfectiveNLI 诊断与目的论偏置（arXiv API 核验） https://arxiv.org/abs/2601.09373
- `klein-manning-2003` · paper · 2003 · Accurate Unlexicalized Parsing — Dan Klein, Christopher D. Manning；PCFG 与无词化句法分析 https://aclanthology.org/P03-1054/
- `kozen-1997-automata` · book · 1997 · Automata and Computability — Dexter C. Kozen；教材；自动机、可计算性与形式语言经典导论（Springer 页面 200，题名核验） https://link.springer.com/book/10.1007/978-1-4612-1844-9
- `kubler-2009-dependency` · book · 2009 · Dependency Parsing — Sandra Kübler, Ryan McDonald, Joakim Nivre；依存句法分析教材 https://doi.org/10.1007/978-3-031-02131-2
- `manning-schutze-1999` · book · 1999 · Foundations of Statistical Natural Language Processing — Christopher D. Manning, Hinrich Schütze；统计 NLP 教材；NLP 基础来源 https://nlp.stanford.edu/fsnlp/
- `mohri-1997-fst` · paper · 1997 · Finite-State Transducers in Language and Speech Processing — Mehryar Mohri；同行评议期刊；加权有限状态转导与语言/语音处理（ACL Anthology 页面 200，BibTeX 元数据核验） https://aclanthology.org/J97-2003/
- `montague-1970` · paper · 1970 · Universal grammar — Richard Montague；蒙塔古形式语义学 https://doi.org/10.1111/j.1755-2567.1970.tb00434.x
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `steedman-2000` · book · 2000 · The Syntactic Process — Mark Steedman；组合范畴文法与句法—语义接口 https://doi.org/10.7551/mitpress/6591.001.0001
- `ud` · project · 2024 · Universal Dependencies — Universal Dependencies Consortium；多语言依存树库标准与语料 https://universaldependencies.org/

## 技术演进上下文

- 阶段「问题背景」：早期 NLP 以规则、词典与符号语言学为主，形式语法和语义网络试图刻画语言层级。机器翻译等应用暴露出手工规则覆盖不全、歧义处理困难，需要数据驱动方法。（局限：规则难以覆盖开放域语言变异，知识获取成为瓶颈。）
- 阶段「理论基础」：信息论与概率语言模型提供序列概率框架，n-gram 与马尔可夫假设把估计变为计数问题；分布语义假设说明上下文可用于词义表示。语料统计与香农熵成为评估依据。（局限：n-gram 条件独立性过强，参数随阶数指数增长，零概率和长程依赖突出。）
- 阶段「前沿探索」：长上下文、多语言与低资源迁移、检索增强、结构化输出与智能体使用成为前沿；形式语言理论重新用于分析 Transformer 的可计算能力与长度泛化，BM25 与稠密检索的互补、人工评估与对抗评测受到重视。（局限：长文本与多语言评测仍缺可靠基准，模型能力与任务指标时常脱节。）
- 阶段「开放问题」：开放问题包括：多语言模型如何避免资源不均衡与英语中心偏差？如何度量模型真正理解结构而非表面模式？生成式评估如何兼顾忠实性、覆盖度与可验证性？（局限：语言能力缺乏统一定义，评估与理论都难以跨语言、跨任务比较。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
