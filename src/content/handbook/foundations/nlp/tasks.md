---
uid: fnd.nlp.tasks
kind: topic
title: 经典 NLP 任务与评估
description: 从任务形式化、标注与标签体系出发，系统梳理分类、序列标注、句法语义、问答、翻译与摘要的经典任务，并推导与批判性比较 BLEU、ROUGE、F1、EM 等评估指标及其失效边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

评估不是模型训练结束后的附属步骤，而是任务定义的一部分。一个 NLP 任务至少要同时回答：模型看到什么输入、产生什么输出、输出属于哪个标签空间、用哪个数据分布训练与测试、以及什么分数代表“更好”。这些问题定义不清，模型结构再先进也可能在优化一个与真实需求不一致的目标。

本模块要解决四个相互交织的问题。第一，**如何把自然语言任务写成明确的输入—输出与标签体系**，例如多类分类、多标签分类、BIO 序列标注、句法树、谓词论元结构、共指链或答案跨度。第二，**如何从任务定义推出评估指标**：精确率、召回率与 F1 如何聚合，宏平均与微平均各自衡量什么，实体级边界匹配为何不同于 token 准确率，EM 与 token-F1 如何互补。第三，**生成任务的评估为何困难**：BLEU 的 n-gram 精确率与长度惩罚、ROUGE 的召回导向与最长公共子序列，以及学习型指标和人工评估的位置。第四，**分数本身何时可信**：标注一致性、测试集规模、统计显著性、捷径学习、基准饱和与预训练/评测泄漏如何改变结论。

学完本模块，你应能：

- 把分类、序列标注、句法语义、问答、翻译与摘要任务写成明确的输入、输出、标签集合和评估协议；
- 独立推导并手算宏/微 F1、实体级 F1、BLEU、ROUGE-L、EM、token-F1、UAS/LAS 与 MUC/B³/CEAF 等核心指标；
- 判断一个指标在长尾、边界错误、不可回答问题、同义改写或基准污染下会如何失效；
- 为一个具体任务设计包含数据划分、置信区间、显著性检验、人工评估与污染检查的评估方案。

本模块的硬先修是 [统计语言模型与序列标注](topic:fnd.nlp.lm)：n-gram 概率、序列标注、HMM/CRF 与困惑度提供了“序列如何被建模”的基础。概率与信息论、线性代数用于理解计数、期望与矩阵化的评测汇总；完整先修关系见下方边界说明。

## 模块知识树：四个单元的分工

<p>本模块围绕“任务形式化 → 结构化输出 → 生成评估 → 基准可信度”组织为四个知识单元。它们不是四种模型的并列介绍，而是按输出结构和评估对象逐层展开：输出从离散标签到树与链，再到自由文本，最后把评估放回基准与数据生态中检验。</p>

<figure class="theory-figure">
<svg viewBox="0 0 760 300" role="img" aria-labelledby="tasks-tree-title tasks-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tasks-tree-title">经典 NLP 任务与评估的四个单元</title>
<desc id="tasks-tree-desc">四个方框从左到右依次是分类与序列标注、句法与共指、机器翻译与摘要、问答与理解基准；上方标注从标签到结构到文本到基准的可信度递进，底部标注共享的标注数据与评估方法。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="20" y="60" width="160" height="92" rx="8" fill="#eef5f2" stroke="#057465" stroke-width="1.5"/>
<text x="35" y="86" font-size="14" font-weight="bold">分类与序列标注</text>
<text x="35" y="108">多类 / 多标签</text>
<text x="35" y="126">BIO 边界与实体 F1</text>
<text x="35" y="144">宏/微平均、标注噪声</text>
<rect x="205" y="60" width="160" height="92" rx="8" fill="#eef2f8" stroke="#335c99" stroke-width="1.5"/>
<text x="220" y="86" font-size="14" font-weight="bold">句法与共指</text>
<text x="220" y="108">成分树 / 依存树</text>
<text x="220" y="126">SRL 论元与共指链</text>
<text x="220" y="144">UAS/LAS、MUC/B³/CEAF</text>
<rect x="390" y="60" width="160" height="92" rx="8" fill="#f6f1e8" stroke="#9a6a1b" stroke-width="1.5"/>
<text x="405" y="86" font-size="14" font-weight="bold">翻译与摘要</text>
<text x="405" y="108">序列到序列生成</text>
<text x="405" y="126">BLEU / ROUGE</text>
<text x="405" y="144">表面匹配与人工评估</text>
<rect x="575" y="60" width="165" height="92" rx="8" fill="#f5eef3" stroke="#7a3e72" stroke-width="1.5"/>
<text x="590" y="86" font-size="14" font-weight="bold">问答与理解基准</text>
<text x="590" y="108">答案跨度与不可回答</text>
<text x="590" y="126">EM / token-F1</text>
<text x="590" y="144">GLUE、污染与饱和</text>
<text x="20" y="30" font-size="14" fill="#586779">任务输出：离散标签 → 结构化树/链 → 自由文本 → 基准整体行为</text>
<text x="20" y="205" font-size="14" fill="#586779">共享基础：标注规范、训练/开发/测试划分、指标实现与报告协议</text>
<rect x="20" y="225" width="720" height="48" rx="8" fill="#f7f8fa" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="35" y="246">统计显著性、置信区间、污染与动态评测 → 评估理论、统计推断与模型风险</text>
<text x="35" y="264">分类器与特征工程 → 文本分类主题；CKY 算法 → 形式语言主题；语义与标注规范 → 语言学主题</text>
</g>
</svg>
<figcaption>

图 1：模块按输出结构由简单到复杂展开；底部同时标出容易交叉归属的主题边界。每个单元都要求把“数据—标签—指标—失效模式”放在同一条链上理解。

</figcaption>
</figure>

| 单元 | 任务形态 | 核心输出 | 核心指标 | 主要风险 | 阅读重点 |
| --- | --- | --- | --- | --- | --- |
| [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging) | 离散标签、序列标签 | 类别、多标签向量、BIO 标签序列 | 宏/微 F1、精确率/召回率、实体级 F1 | 类别不平衡、边界模糊、标注噪声 | 把标签体系与聚合方式对应起来 |
| [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref) | 结构化预测、聚类 | 成分树、依存树、谓词论元、共指链 | UAS/LAS、SRL F1、MUC/B³/CEAF | 项目性假设、跨度匹配、提及集合与口径 | 理解结构化输出指标为何彼此不等价 |
| [机器翻译、摘要与生成指标](unit:fnd.nlp.tasks.mt-summarization) | 条件序列生成、摘录或生成 | 译文、抽取式或生成式摘要 | BLEU、ROUGE-N/L、chrF、学习型指标 | 表面匹配、同义改写、长度与参考偏差 | 推导 BLEU 与 ROUGE 的来源与盲点 |
| [阅读理解、问答与 GLUE/SQuAD](unit:fnd.nlp.tasks.qa-understanding) | 跨度抽取、多任务理解 | 答案跨度、不可回答判定、任务标签 | EM、token-F1、GLUE/SuperGLUE 总分 | 不可回答偏差、捷径学习、污染与饱和 | 把基准分数放回可信评估协议中解释 |

四个单元的先后依赖是：单元 1 建立标签、精确率/召回率、宏/微平均与标注噪声的语言，这些是后续所有指标的公共词表；单元 2 将输出从标签提升为树与等价类，指标也随结构改变；单元 3 进入开放生成，说明表面 n-gram 指标的能力与极限；单元 4 则把单任务指标放进 SQuAD、GLUE 等基准生态，处理饱和、污染与捷径等系统性问题。学习时不必严格串行，但若跳过单元 1，会难以解释单元 2 中实体/论元精确匹配的计数，以及单元 4 中 EM/F1 的选择。

## 任务形式化与评估的公共语言

设输入空间为 $\mathcal X$、输出空间为 $\mathcal Y$。学习目标是寻找映射 $f_\theta:\mathcal X\to\mathcal Y$，但在评估中我们实际计算的是测试集 $D=\{(x_i,y_i)\}_{i=1}^{n}$ 上的经验指标

$$
\hat M(f_\theta)=\frac{1}{n}\sum_{i=1}^{n}m\big(f_\theta(x_i),y_i\big),
$$

其中 $m$ 是单个样本的效用函数。这个简单表达式隐藏了三个关键选择：**输出如何表示**（类别、标签序列、树、链还是文本）、**单样本如何打分**（精确匹配还是部分匹配）、**样本如何聚合**（微平均、宏平均还是按任务平均）。任务定义与指标设计正是对这三项选择作出可检验的约定。

对分类与结构化任务，指标通常可以写为精确率、召回率、F1 或其加权汇总。对生成任务，参考文本与候选文本之间没有唯一的对齐方式，必须引入替代指标，例如基于 n-gram 的 BLEU/ROUGE 或学习型打分；这些替代指标衡量的是与参考的局部相似度，而不是语义正确性的充分统计量。对整个基准，还要再叠加抽样方差、基准污染与开发者针对测试集的适配，因此“排行榜分数”是系统性偏差与抽样噪声共同作用的结果，而不是能力的直接读数。

## 在技术演进主线中的位置

二十世纪中后期，NLP 以规则、词典与符号语法为主，回答的是“语言结构如何形式化”。机器翻译、语音识别与信息抽取等应用暴露出人工规则的覆盖瓶颈，推动统计方法兴起：n-gram 语言模型、HMM/CRF 序列标注与统计机器翻译把任务写成带标注语料的监督学习问题。也正是在这个阶段，共享任务、标注指南与自动指标成为基础设施：CoNLL 实体识别任务定义了 BIO 标签与实体级 F1，消息理解会议（MUC）推动了共指链及其评估，BLEU 与 ROUGE 分别成为机器翻译和摘要的事实标准。

预训练语言模型时代把任务统一为“预训练—微调”或提示，SQuAD 与 GLUE 成为衡量语言理解的公共基准。随后出现的不是指标的终结，而是评估可信度的新问题：模型在基准上逼近甚至超过人类上限，基准饱和、标注伪影、捷径学习、预训练语料与测试集重叠使高分越来越难解释。2024 年之后，统计误差棒、动态/抗污染基准、连续可微的软指标与基准泄漏审计成为研究前沿。相关内容在本模块给出任务与指标的基础，完整的评估方法学、统计检验、人类评估和生成式评测协议分别交叉连接到 [评估理论基础](topic:ev.eval.theory)、[生成质量评估](topic:ev.eval.generation) 与 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 先修、跨领域关联与边界

**先修。** 阅读本模块前应掌握 [统计语言模型与序列标注](topic:fnd.nlp.lm) 中的概率链式法则、条件概率、n-gram 模型、序列标注的因子分解与 Viterbi 解码；了解 [概率与分布](topic:fnd.math.probability) 中的期望、方差与二项抽样，便于理解指标方差与置信区间；若需实现检索或分类特征，可参考 [文本表示、主题模型与经典分类](topic:fnd.nlp.textclass) 的特征与模型单元，但本模块不重复分类器推导与特征工程。

**相关主题。** 生成指标、LLM 裁判与人工评估的系统方法见 [生成质量评估](topic:ev.eval.generation)；基准设计、动态评测与污染检测见 [静态基准与能力测量](topic:ev.eval.benchmarks) 与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；显著性检验与置信区间见 [统计显著性与不确定性](topic:ev.eval.stats)；RAG 评估中的检索与答案指标见 [检索与 RAG 评估](topic:ev.eval.rag) 及 [RAG 评估](topic:app.rag.eval)。

**唯一归属与去重。** 本模块负责任务定义、标签体系、数据集设计、核心自动指标及其边界；以下内容不在本模块展开：

- 分类器、朴素贝叶斯、逻辑回归、SVM 与文本特征工程属于 [文本分类主题](topic:fnd.nlp.textclass)，本模块只在“分类标签与评估口径”层面讨论多类、多标签与长尾；
- CKY/PCFG 的推导与算法属于 [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg)，本模块只定义成分树、解析任务与评估；
- HMM/CRF 的通用推导、训练与 Viterbi 属于 [统计语言模型与序列标注](topic:fnd.nlp.lm) 与机器学习经典模型主题，本模块只讨论 BIO 标签体系、结构化输出与评估；
- 标注一致性的完整统计（多标注者 kappa、Krippendorff α、ICC）参见 [语料库、标注规范与一致性](unit:fnd.nlp.linguistics.corpora-annotation) 与 [一致性度量](unit:ev.eval.human.agreement)，本模块从“任务标签噪声如何影响指标上限”角度引用；
- 显著性检验、多重比较、基准污染检测、LLM-as-a-Judge 与软指标的训练影响属于评估与统计主题，本模块给出任务侧动机并明确交叉引用，不重复方法学推导。

## 学习路线与学习成果

建议按以下顺序学习，每步都完成一个可复算的小练习：

1. **先读单元 1**，用一个小型混淆矩阵手算宏/微 F1，再手写一个 BIO 序列到实体区间的解码器，理解为什么 token 准确率高但实体 F1 可以很低。
2. **读单元 2**，在一棵小依存树上计算 UAS 与 LAS，检查项目性；然后用 5 个提及、2 条金标链的玩具例子分别计算 MUC、B³ 与 CEAF，体会三个口径如何给出不同数值。
3. **读单元 3**，手算一个包含部分匹配与长度差的 BLEU，以及一个 ROUGE-L 的 LCS 例子；说明为什么两个指标对同义改写和语序的敏感度不同。
4. **读单元 4**，对 SQuAD 风格的答案集合手算 EM 与 token-F1，推导不可回答阈值，并设计一个包含测试集去重、置信区间与动态测试集的评估报告。
5. **综合练习**：任选一个真实任务，写出其输入、输出、标签体系、指标公式、汇总方式、三个可能被刷高的路径，以及对应的防护措施。

完成本模块后，应能展示四项可观察能力：把开放描述的任务转化为形式化规格；独立实现并复算至少三类指标；对指标结果进行错误分析并指出其失效条件；为基准评估写出含数据来源、统计不确定性和污染控制的评估方案。

## 研究前沿与开放问题

- **连续可微的生成指标。** [Soft Metrics](source:soft-metrics-2026)（Zouhar 等，2026，预印本）提出用期望 n-gram 计数把 ChrF、BLEU 与 ROUGE 松弛为连续可微的软指标，用于梯度分析、优化与误差诊断。它提出了一个开放问题：可微性与人类判断相关性、跨语言可靠性之间能否兼得？目前结果来自预印本，尚不能当作已确立的替代标准。
- **基准污染从后训练蔓延到预训练基座。** [Benchleaking Is Accelerating](source:benchleaking-2026)（Qin 等，2026，预印本）报告基准泄漏正在加剧，并将其与针对排行榜的“benchmaxxing”区分开来；这提示基准分数可能反映记忆而非能力。该文为预印本，泄漏检测的可审计性、动态与私有测试集的成本仍是开放问题，评估方法学详见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)。
- **误差棒与统计报告。** [Adding Error Bars to Evals](source:errorbars-2024)（Miller，2024，预印本）主张把语言模型评估分数视为随机变量，报告抽样方差、置信区间与成对比较，而不是只报一个小数点差异。如何把误差棒、多重比较校正和基准生命周期纳入常规报告仍未形成统一标准，见 [统计显著性与不确定性](topic:ev.eval.stats)。
- **动态与抗污染基准。** [LiveBench](source:livebench-2024)（White 等，2024/ICLR 2025 spotlight，同行评议）使用持续更新、客观可判的题目降低污染风险；但动态基准的跨版本可比性、题目生成成本与长期维护仍具争议。
- **任务定义与指标之间的错配。** 从 SQuAD 不可回答设定到共指三指标的排序差异，再到摘要的忠实性，任务目标与自动指标之间的缺口反复出现。如何构造既低成本又对语义、事实性和结构敏感，且能抵抗表面匹配与数据泄漏的指标，是本模块的核心开放问题。

## 单元阅读顺序与检查方式

1. 先读 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)，完成宏/微 F1 与 BIO 边界的手算；
2. 再读 [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref)，完成 UAS/LAS 与 MUC/B³/CEAF 的手算；
3. 接着读 [机器翻译、摘要与生成指标](unit:fnd.nlp.tasks.mt-summarization)，完成 BLEU 与 ROUGE-L 的手算并比较抽取式与生成式摘要；
4. 最后读 [阅读理解、问答与 GLUE/SQuAD](unit:fnd.nlp.tasks.qa-understanding)，把单任务指标放回基准饱和、捷径学习与污染审计的框架中；
5. 用 `node scripts/theory-report.mjs` 检查本主题各页的结构、公式、链接和字数，再按各单元的“覆盖检查”逐条核对要点，最后回到 [自然语言处理基础](branch:fnd.nlp) 与 [学习路线](path:foundations) 检查与相邻主题的衔接。

## 参考资料

- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：任务形式化、序列标注、句法语义、机器翻译与摘要的教材主线（[slp3](source:slp3)）。
- Erik F. Tjong Kim Sang & Fien De Meulder, *Introduction to the CoNLL-2003 Shared Task*（2003）：实体识别标签体系与共享任务评估（[conll2003](source:conll2003)）。
- Kishore Papineni 等, *BLEU: a Method for Automatic Evaluation of Machine Translation*（2002）：修正 n-gram 精确率与长度惩罚（[bleu-2002](source:bleu-2002)）。
- Chin-Yew Lin, *ROUGE: A Package for Automatic Evaluation of Summaries*（2004）：摘要评估的召回导向指标（[rouge-2004](source:rouge-2004)）。
- Pranav Rajpurkar 等, *SQuAD: 100,000+ Questions for Machine Comprehension of Text*（2016）：抽取式阅读理解的答案跨度与评估设定（[rajpurkar-2016-squad](source:rajpurkar-2016-squad)）。
- Alex Wang 等, *GLUE: A Multi-Task Benchmark and Analysis Platform for Natural Language Understanding*（2018）：多任务 NLU 基准与诊断集（[wang-2018-glue](source:wang-2018-glue)）。
