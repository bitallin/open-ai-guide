# 写作简报 · 语言学、多语言与语料

- 主题 ID：`fnd.nlp.linguistics`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/linguistics.md`
- 单元目录：`src/content/handbook/foundations/nlp/linguistics/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：无
- 相关主题：core.pretrain.sources, core.token.vocab, ev.res.ethics
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

语言学为 NLP 提供音系、形态、句法、语义与语用的结构知识，语料工程决定模型可观察的数据分布。本主题覆盖语言层级与歧义、世界语言类型学与多语言差异、语料标注与 Universal Dependencies，以及数据偏差与低资源语言。

## 本模块知识单元（按顺序写独立文件）

### 1. 语言层级、歧义与分布证据（`fnd.nlp.linguistics.levels-ambiguity`）
- 文件：`src/content/handbook/foundations/nlp/linguistics/levels-ambiguity.md`
- order：1
- 摘要：语言在音系、形态、句法、语义与语用多个层级组织，同一表层形式常有多种解释。歧义消解依赖上下文与统计证据，规则符号方法与统计学习方法由此形成长期张力。
- 必须覆盖的要点：
  - 音系、形态、句法、语义与语用层级
  - 词汇歧义、结构歧义与指代歧义
  - 组合性与上下文依赖的建模难度
  - 规则/符号方法 vs 统计/神经方法
- 绑定来源 ID：slp3、nltk-book

### 2. 语言类型学与多语言差异（`fnd.nlp.linguistics.typology-multilingual`）
- 文件：`src/content/handbook/foundations/nlp/linguistics/typology-multilingual.md`
- order：2
- 摘要：世界语言在语序、形态与音系上差异巨大，类型学数据揭示共性与变异。形态丰富语言对分词、子词切分与迁移学习提出挑战，多语言模型需要在共享表示与语言特有结构间权衡。
- 必须覆盖的要点：
  - SVO/SOV 等语序类型与形态类型
  - 黏着、屈折与空格分词语言的差异
  - 语料资源不均衡与零样本跨语言迁移
  - 共享词表/子词对多语言的压缩与公平性
- 绑定来源 ID：wals、slp3

### 3. 语料库、标注规范与一致性（`fnd.nlp.linguistics.corpora-annotation`）
- 文件：`src/content/handbook/foundations/nlp/linguistics/corpora-annotation.md`
- order：3
- 摘要：语料库是经验语言学的数据基础，标注规范把语言学概念固化为可操作标签。标注一致性、树库转换与跨语言对齐决定监督数据的质量，也影响模型评估的可靠性。
- 必须覆盖的要点：
  - 树库、依存标注与 Universal Dependencies 规范（CoNLL-U）
  - 标注指南、歧义裁决与一致性系数（Cohen/Fleiss κ、Krippendorff α、ICC）
  - 众包标注与专家标注的成本/质量差异
  - 语料许可、隐私与再分发限制
  - UD 版本、语言覆盖与树库转换
- 绑定来源 ID：ud、conll2003

### 4. 数据偏差、领域偏移与低资源语言（`fnd.nlp.linguistics.bias-low-resource`）
- 文件：`src/content/handbook/foundations/nlp/linguistics/bias-low-resource.md`
- order：4
- 摘要：语料来源决定了模型看到的语言变体、人口分布与领域，偏差会被模型放大。低资源语言、非标准拼写与特定领域数据稀缺，促使研究者转向迁移、合成与社区参与式数据建设。
- 必须覆盖的要点：
  - 语域、领域与体裁分布偏移
  - 人口统计偏差、刻板印象与代表性
  - 低资源语言的数据缺口与评估盲区
  - 基础模型数据治理与社区参与
- 绑定来源 ID：bommasani-2021-fm、slp3

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `ud` · project · 2024 · Universal Dependencies — Universal Dependencies Consortium；多语言依存树库标准与语料 https://universaldependencies.org/
- `wals` · docs · 2013 · The World Atlas of Language Structures Online — Martin Haspelmath et al.；语言类型学数据库；语序、形态与音系特征 https://wals.info/

单元绑定来源：
- `bommasani-2021-fm` · paper · 2021 · On the Opportunities and Risks of Foundation Models — Rishi Bommasani et al.；预印本综述；基础模型的机遇、风险与涌现 https://arxiv.org/abs/2108.07258
- `conll2003` · paper · 2003 · Introduction to the CoNLL-2003 Shared Task: Language-Independent Named Entity Recognition — Erik F. Tjong Kim Sang, Fien De Meulder；同行评议；NER 标注体系与共享任务数据 https://aclanthology.org/W03-0419/
- `nltk-book` · book · 2009 · Natural Language Processing with Python — Steven Bird, Ewan Klein, Edward Loper；教材；语料处理、词性标注与句法分析实践 https://www.nltk.org/book/
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `ud` · project · 2024 · Universal Dependencies — Universal Dependencies Consortium；多语言依存树库标准与语料 https://universaldependencies.org/
- `wals` · docs · 2013 · The World Atlas of Language Structures Online — Martin Haspelmath et al.；语言类型学数据库；语序、形态与音系特征 https://wals.info/

## 技术演进上下文

- 阶段「问题背景」：早期 NLP 以规则、词典与符号语言学为主，形式语法和语义网络试图刻画语言层级。机器翻译等应用暴露出手工规则覆盖不全、歧义处理困难，需要数据驱动方法。（局限：规则难以覆盖开放域语言变异，知识获取成为瓶颈。）
- 阶段「前沿探索」：长上下文、多语言与低资源迁移、检索增强、结构化输出与智能体使用成为前沿；形式语言理论重新用于分析 Transformer 的可计算能力与长度泛化，BM25 与稠密检索的互补、人工评估与对抗评测受到重视。（局限：长文本与多语言评测仍缺可靠基准，模型能力与任务指标时常脱节。）
- 阶段「开放问题」：开放问题包括：多语言模型如何避免资源不均衡与英语中心偏差？如何度量模型真正理解结构而非表面模式？生成式评估如何兼顾忠实性、覆盖度与可验证性？（局限：语言能力缺乏统一定义，评估与理论都难以跨语言、跨任务比较。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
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
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
