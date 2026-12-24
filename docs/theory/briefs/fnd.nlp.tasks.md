# 写作简报 · 经典 NLP 任务与评估

- 主题 ID：`fnd.nlp.tasks`
- 所属方向：`fnd.nlp` · 自然语言处理基础
- 主题页文件：`src/content/handbook/foundations/nlp/tasks.md`
- 单元目录：`src/content/handbook/foundations/nlp/tasks/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.nlp.lm
- 相关主题：ev.eval.benchmarks, ev.eval.generation, app.rag.eval
- 方向调研笔记：`docs/theory/research/fnd.nlp.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

NLP 任务体系界定模型要解决什么以及如何度量：分类、序列标注、句法、问答、机器翻译与摘要各有数据形式与指标。本主题覆盖任务形式化、标注体系、经典数据集、BLEU/ROUGE/F1 等指标及其缺陷，以及基准过拟合与人工评估。

## 本模块知识单元（按顺序写独立文件）

### 1. 文本分类、序列标注与标签体系（`fnd.nlp.tasks.classification-tagging`）
- 文件：`src/content/handbook/foundations/nlp/tasks/classification-tagging.md`
- order：1
- 摘要：文本分类为整段文本分配标签，序列标注为每个 token 分配标签并通过 BIO 编码边界。类别不平衡、多标签、边界模糊与标注噪声是评估时的常见问题。
- 必须覆盖的要点：
  - 文档/句子分类与多标签设定
  - BIO/IOB 标签体系与实体边界
  - 精确率/召回率/F1 的宏/微平均与长尾
  - 标注一致性、噪声与困难样本
  - 分类器与特征工程见 fnd.nlp.textclass，不在本单元重复
- 绑定来源 ID：conll2003、slp3

### 2. 句法分析、语义角色与共指（`fnd.nlp.tasks.parsing-coref`）
- 文件：`src/content/handbook/foundations/nlp/tasks/parsing-coref.md`
- order：2
- 摘要：句法分析恢复句子的成分或依存结构，语义角色标注识别谓词的论元，共指消解连接指向同一实体的提及。结构化输出与组合式评估使这些任务区别于简单分类。
- 必须覆盖的要点：
  - 成分句法树、依存树与项目性定义
  - 转移式/图式依存解析的任务设置（CKY 算法见 formal.cfg）
  - 语义角色标注的谓词与论元角色
  - 共指链、指代消解与 MUC/B³/CEAF 口径
  - UAS/LAS、SRL 与共指指标边界
- 绑定来源 ID：slp3、nltk-book

### 3. 机器翻译、摘要与生成指标（`fnd.nlp.tasks.mt-summarization`）
- 文件：`src/content/handbook/foundations/nlp/tasks/mt-summarization.md`
- order：3
- 摘要：机器翻译与摘要属于序列生成任务。BLEU 用 n-gram 精确率加长度惩罚评估翻译，ROUGE 用 n-gram 召回评估摘要；它们与人类判断相关但不一致，易受表面匹配影响。
- 必须覆盖的要点：
  - BLEU 的修正 n-gram 精确率与 brevity penalty
  - ROUGE-N/L（LCS 的 F 形式）与摘要评估
  - chrF/COMET/BERTScore、显著性检验与人工评估指向 ev.eval
  - 摘要的抽取式 vs 生成式评估差异
  - 现代 soft 指标、LLM 评估与基准污染见 ev.eval.generation
- 绑定来源 ID：bleu-2002、rouge-2004、soft-metrics-2026

### 4. 阅读理解、问答与 GLUE/SQuAD（`fnd.nlp.tasks.qa-understanding`）
- 文件：`src/content/handbook/foundations/nlp/tasks/qa-understanding.md`
- order：4
- 摘要：抽取式阅读理解给定段落与问题定位答案片段，SQuAD 以 EM/F1 评测。GLUE 汇集多任务 NLU 诊断语言理解，但基准饱和、捷径学习与训练集污染使评估可信度受到质疑。
- 必须覆盖的要点：
  - SQuAD 1.1/2.0 的答案跨度、EM 与 token-F1、不可回答设定
  - 问答中的对抗样本与鲁棒性
  - GLUE 与 SuperGLUE 多任务集合
  - 预训练/评测泄漏、捷径学习与基准饱和
  - 评估方法学与动态基准见 ev.eval.benchmarks/dynamic
- 绑定来源 ID：rajpurkar-2016-squad、wang-2018-glue、benchleaking-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `conll2003` · paper · 2003 · Introduction to the CoNLL-2003 Shared Task: Language-Independent Named Entity Recognition — Erik F. Tjong Kim Sang, Fien De Meulder；同行评议；NER 标注体系与共享任务数据 https://aclanthology.org/W03-0419/
- `bleu-2002` · paper · 2002 · BLEU: a Method for Automatic Evaluation of Machine Translation — Kishore Papineni et al.；同行评议；n-gram 精确率与长度惩罚指标 https://aclanthology.org/P02-1040/

单元绑定来源：
- `benchleaking-2026` · paper · 2026 · Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models — Yiwei Qin et al.；预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验） https://arxiv.org/abs/2611.21315
- `bleu-2002` · paper · 2002 · BLEU: a Method for Automatic Evaluation of Machine Translation — Kishore Papineni et al.；同行评议；n-gram 精确率与长度惩罚指标 https://aclanthology.org/P02-1040/
- `conll2003` · paper · 2003 · Introduction to the CoNLL-2003 Shared Task: Language-Independent Named Entity Recognition — Erik F. Tjong Kim Sang, Fien De Meulder；同行评议；NER 标注体系与共享任务数据 https://aclanthology.org/W03-0419/
- `nltk-book` · book · 2009 · Natural Language Processing with Python — Steven Bird, Ewan Klein, Edward Loper；教材；语料处理、词性标注与句法分析实践 https://www.nltk.org/book/
- `rajpurkar-2016-squad` · paper · 2016 · SQuAD: 100,000+ Questions for Machine Comprehension of Text — Pranav Rajpurkar et al.；同行评议；抽取式阅读理解数据集 https://arxiv.org/abs/1606.05250
- `rouge-2004` · paper · 2004 · ROUGE: A Package for Automatic Evaluation of Summaries — Chin-Yew Lin；同行评议；摘要评估的召回导向 n-gram 指标 https://aclanthology.org/W04-1013/
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `soft-metrics-2026` · paper · 2026 · Soft Metrics: Continuous Relaxations of ChrF, BLEU, and ROUGE — Vilém Zouhar et al.；预印本；ChrF/BLEU/ROUGE 的连续松弛与可微性（arXiv API 核验） https://arxiv.org/abs/2612.34587
- `wang-2018-glue` · paper · 2018 · GLUE: A Multi-Task Benchmark and Analysis Platform for Natural Language Understanding — Alex Wang et al.；同行评议；多任务 NLU 基准与诊断集 https://arxiv.org/abs/1804.07461

## 技术演进上下文

- 阶段「问题背景」：早期 NLP 以规则、词典与符号语言学为主，形式语法和语义网络试图刻画语言层级。机器翻译等应用暴露出手工规则覆盖不全、歧义处理困难，需要数据驱动方法。（局限：规则难以覆盖开放域语言变异，知识获取成为瓶颈。）
- 阶段「早期方法」：HMM/CRF 成为序列标注主力，统计机器翻译用噪声信道模型与对齐；词袋、TF-IDF/BM25 与主题模型支撑文本分类与检索，词向量与共现矩阵开始流行。大量任务依赖人工特征、标注语料与候选重排。（局限：特征工程繁重、标注数据昂贵，统计模型难以捕捉深层语义。）
- 阶段「当前主流」：Transformer 加预训练-微调成为默认范式，BERT/GPT 类模型统一分类、问答、翻译与生成；子词分词与大规模语料替代手工特征，NLP 与 LLM 的边界逐渐模糊。（局限：模型规模与评估成本飙升，基准饱和、污染与语言公平问题突出。）
- 阶段「开放问题」：开放问题包括：多语言模型如何避免资源不均衡与英语中心偏差？如何度量模型真正理解结构而非表面模式？生成式评估如何兼顾忠实性、覆盖度与可验证性？（局限：语言能力缺乏统一定义，评估与理论都难以跨语言、跨任务比较。）

## 岗位路径出现位置

- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
