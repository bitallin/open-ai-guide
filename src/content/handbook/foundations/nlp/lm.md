---
uid: fnd.nlp.lm
kind: topic
title: 统计语言模型与序列标注
description: 从概率链式法则与马尔可夫假设出发，系统讲解 n-gram、平滑、困惑度、HMM/CRF 序列标注与神经语言模型，并导航五个知识单元的学习路线、边界与前沿。
order: 1
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

自然语言处理中最朴素也最持久的问题之一是：**给定已经出现的词，下一个词或下一个标签应该服从什么分布？** 这个问题同时连接三条线索：生成文本的语言模型、从观测词序列反推隐状态的序列标注，以及用分布式表示取代计数估计的神经语言模型。三者共享同一套概率语言：链式法则把联合概率分解为条件概率的乘积，马尔可夫假设把无限长的历史截断为有限上下文，动态规划把指数级路径搜索变成多项式时间，而困惑度与交叉熵把“模型对序列的惊讶程度”变成可比较的数值。

本模块的目标不是背诵一组经典公式，而是让读者能在具体任务中判断：一个建模假设哪里强、哪里弱，计数估计为什么会失败，平滑在分配什么概率质量，Viterbi 与后验解码到底在最大化什么，以及神经语言模型究竟继承和改变了哪些假设。学完本模块，你应能：

- 从链式法则与马尔可夫假设推导 n-gram 极大似然估计，说明参数规模爆炸、零概率与 Zipf 稀疏的必然性；
- 用交叉熵、熵率与困惑度准确刻画语言模型质量，识别“困惑度就是平均分支因子”等误述；
- 比较 Add-k、Good-Turing、Witten–Bell、回退与插值 Kneser–Ney 的概率质量分配和适用条件；
- 写出 HMM 的前向、后向、Viterbi 与 Baum–Welch 递推，并解释它们在有监督与无监督词性标注中的角色；
- 写出线性链 CRF 的条件似然、特征模板与配分函数，说明 BIO/BIOES 约束下精确解码的实现；
- 解释 NPLM 与 RNN LM 如何用分布式表示和共享参数缓解数据稀疏，同时保留哪些经典 RNN 的结构性限制。

## 知识树与单元分工

五个单元按“计数估计 → 概率质量再分配 → 隐状态推断 → 判别式标注 → 分布式表示”排列，前一个单元的问题正是后一个单元的直接动机；单元之间共享序列概率与动态规划语言，但主题不重复。

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle) | 为什么可以用局部计数估计下一个词？代价是什么？ | 马尔可夫假设、计数 MLE、零概率与 Zipf、困惑度与 bits/token |
| 2 | [平滑方法：Add-k、Good-Turing 与 Kneser-Ney](unit:fnd.nlp.lm.smoothing) | 训练中没出现的事件如何分到概率质量？ | Add-k、Good-Turing、绝对折扣、Witten–Bell、插值/回退 KN |
| 3 | [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) | 标签序列不可见时如何计算似然、学参数与解码？ | 生成假设、前向–后向、Viterbi、有监督 MLE 与 Baum–Welch、POS/生物序列应用 |
| 4 | [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging) | 如何直接建模 P(y\|x) 并把标签结构约束放进解码？ | 线性链 CRF、特征函数、BiLSTM–CRF、编码器 token 分类 + 转移矩阵、BIO/BIOES 精确解码 |
| 5 | [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural) | 分布式表示与循环状态如何改变条件概率估计？ | 嵌入表与窗口拼接、直接 softmax、RNN LM、BPTT/截断 BPTT、正则与大规模训练 |

下图给出五个单元之间的依赖关系。单元 1、2 属于“计数与平滑”分支；单元 3、4 属于“隐状态与结构化标注”分支；单元 5 把前两条线索引向表示学习，但只覆盖 NPLM 与 RNN LM 的前 Transformer 主线。

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="lm-map-title lm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="lm-map-title">统计语言模型与序列标注的单元依赖图</title>
<desc id="lm-map-desc">左侧为 n-gram 建模到平滑的计数分支，右侧为概率序列模型到 HMM、CRF 与神经语言模型的分支，箭头表示动机与先修依赖。</desc>
<defs><marker id="lm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="none" stroke="#586779" stroke-width="1.8">
<rect x="20" y="60" width="150" height="52" rx="8" fill="#eaf2f0" stroke="#057465"/>
<rect x="210" y="60" width="150" height="52" rx="8" fill="#eaf2f0" stroke="#057465"/>
<rect x="400" y="15" width="150" height="52" rx="8" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="400" y="110" width="150" height="52" rx="8" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="580" y="60" width="125" height="52" rx="8" fill="#e9edf6" stroke="#3f5f9e"/>
</g>
<g stroke="#586779" stroke-width="1.8" marker-end="url(#lm-arrow)">
<line x1="170" y1="86" x2="204" y2="86"/>
<line x1="360" y1="78" x2="394" y2="48"/>
<line x1="360" y1="94" x2="394" y2="128"/>
<line x1="550" y1="41" x2="576" y2="76"/>
<line x1="550" y1="136" x2="576" y2="100"/>
<line x1="285" y1="60" x2="285" y2="30"/>
</g>
<g fill="#152234" font-size="13" font-family="sans-serif" text-anchor="middle">
<text x="95" y="83">1 n-gram + MLE</text>
<text x="95" y="100">计数估计</text>
<text x="285" y="83">2 平滑 / KN</text>
<text x="285" y="100">分配零概率</text>
<text x="475" y="37">3 HMM / Viterbi</text>
<text x="475" y="54">隐状态生成</text>
<text x="475" y="133">4 CRF / 神经标注</text>
<text x="475" y="150">判别式与约束</text>
<text x="642" y="83">5 NPLM / RNN</text>
<text x="642" y="100">分布式表示</text>
<text x="285" y="24" font-size="12">先修：概率 + 信息论</text>
</g>
</svg>
<figcaption>

图 1：五个单元的动机链条。平滑单元直接回应 n-gram 的零概率；HMM 把条件概率推广为隐状态链；CRF 去掉生成式假设；神经 LM 用嵌入和循环状态缓解稀疏。

</figcaption>
</figure>

## 在技术演进主线中的位置

本主题处于 [自然语言处理基础](branch:fnd.nlp) 的第一条主线，对应 [NLP 技术演进主线](story:fnd.nlp) 中“理论基础 → 早期方法 → 核心瓶颈”三个阶段。20 世纪 80—90 年代，n-gram 与 HMM 把语言处理变成可计算的统计推断：语料计数、隐状态与动态规划首次让大规模词序列建模成为工程现实。90 年代末到 2000 年代，CRF 与判别式训练把人工特征和全局约束带入序列标注，最大熵与结构化预测成为 NER、POS、组块的常用工具。2003 年之后，NPLM 与 RNN LM 用分布式表示和参数共享逐渐取代手工计数特征，最终汇入 Transformer 与预训练模型。

这一演进不是简单的淘汰关系。n-gram 与困惑度仍是理解自回归语言模型的参照系；平滑与回退仍提供低资源、可解释、无需梯度的基线；HMM 的生成假设与 Viterbi 的精确动态规划仍是理解语音识别、生物序列分析和现代结构化解码的入口；CRF 的转移矩阵和 BIO 约束在神经序列标注、受限解码与信息抽取中依然有效。**需要警惕的是把历史结论当成永久规律**：Kneser–Ney 是 Chen & Goodman 1999 系统实验中历史最强的 n-gram 平滑基线，但神经语言模型之后不再是通用意义下的“最强”，其地位取决于数据规模、领域、验证集与是否允许端到端学习。

## 先修与跨主题关联

本主题的硬先修是 [概率论与统计推断](topic:fnd.math.probability) 与 [信息论与熵](topic:fnd.math.information)。前者提供条件概率、链式法则、贝叶斯公式、极大似然与 EM 所需的期望计算；后者提供交叉熵、KL 散度、熵率与编码长度，直接支撑困惑度的正确解释。尤其应熟悉 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation) 与 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)。

| 关联主题 | 关系 | 本主题与它的分工 |
| --- | --- | --- |
| [机器学习与优化](topic:fnd.ml.classical) | 理论与模型边界 | HMM/CRF 的一般定义、EM 推导、条件似然凸性与生成式/判别式比较归 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)；本主题聚焦 NLP 的词性标注、标签体系、发射/特征模板与工程解码 |
| [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) | 结构与训练 | RNN/LSTM 神经元、BPTT 机制与梯度消失/爆炸推导归 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) 与 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)；本主题只讲语言模型目标、输出分布与正则 |
| [词表示与分布语义](topic:fnd.nlp.words) | 表示学习 | 词向量的分布语义与共现矩阵归该主题；NPLM 的嵌入是词向量的直接前身，细节对比见 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) |
| [预训练理论基础与目标](topic:core.pretrain.objective) | 后续演进 | 上下文表示、掩码语言模型与自回归预训练目标归 [自回归语言建模](unit:core.pretrain.objective.ar) 与 [表示学习与线性表示](topic:core.token.repr)；本主题 neural 单元只做桥接 |
| [分词算法](topic:core.token.algorithms) | 离散化边界 | BPE/WordPiece/Unigram 等现代子词分词算法归 core.token；本主题的 bits/token 只说明分词对指标可比性的影响 |
| [经典 NLP 任务与评估](topic:fnd.nlp.tasks) | 任务与指标 | BIO/IOB 标签体系的完整任务级讨论、数据集与 macro/micro F1 归 [文本分类、序列标注与标签体系](unit:fnd.nlp.tasks.classification-tagging)；本主题从建模与解码角度使用标签体系 |
| [形式语言与自动机](topic:fnd.nlp.formal) | 结构与表达力 | FST、形态分析、CFG 解析归该主题；本主题只在 HMM 的有限状态表达与 CRF 的序列结构处引用 |

边界约定：本主题不重复推导通用 EM 的收敛性、不重讲 LSTM 门控细节、也不把 Transformer 预训练目标写成主体；需要这些内容时沿链接进入对应主题，保持每个单元“一个问题、一套推导、一组例子”。

## 学习路线与学习成果

**路线 A：按顺序建立完整链路。** 先读单元 1 并手算三元/二元计数与困惑度，再读单元 2 用同一计数表复算 Add-k、Witten–Bell 与 Kneser–Ney；随后进入单元 3 手算前向–后向与 Viterbi；单元 4 用转移矩阵和 BIO 约束改写解码；最后读单元 5，把计数表换成嵌入矩阵与 RNN 状态。该路线适合需要系统理解统计 NLP 的读者。

**路线 B：面向序列标注实践。** 从单元 3 的生成假设与 Viterbi 开始，跳读单元 4 的 CRF 条件似然与 BiLSTM–CRF；遇到“为什么 HMM 发射概率需要平滑”“为什么 CRF 配分函数可用前向算法”时回看单元 1、2。适合准备 NER/POS 项目或面试的读者。

**路线 C：面向大模型预训练。** 重点掌握单元 1 的困惑度与信息论口径、单元 5 的 NPLM/RNN LM 目标与训练，然后直接进入 [自回归语言建模](unit:core.pretrain.objective.ar)、[损失、困惑度与跨分词器比较](unit:core.pretrain.eval.loss) 与 [表示学习与分布语义](unit:core.token.repr.distributional)。需要注意：现代 Transformer 的交叉熵损失形式与 n-gram MLE 的条件似然同源，但参数化、上下文长度与分词粒度完全不同，不能以 n-gram 的直觉直接外推。

可观察的学习成果：① 能独立推导 n-gram MLE、平滑概率归一化、HMM 前向/后向/Viterbi、CRF 梯度与配分函数；② 能在给定计数表、转移/发射表、特征模板或嵌入维度的情况下手算并检查维度与概率和；③ 能解释困惑度、交叉熵与 bits/token 的关系，判断不同分词器或测试集上的数值是否可比；④ 能判断一个任务应使用生成式 HMM、判别式 CRF、编码器 token 分类还是自回归模型，并说明假设破坏时的失败模式。

检查方式：每读完一个单元，先合上正文完成“自测与面试追问”，再运行 `node scripts/theory-report.mjs` 确认结构项与字数；用同一个小语料复算平滑与 HMM 示例，确保数字与正文一致。

## 研究前沿与开放问题

统计语言模型的经典工具并没有在 2024 年后消失，反而成为分析现代序列模型的理论探针。以下仅引用已核验来源，并区分同行评议与预印本：

- **Transformer 如何学习上下文 n-gram。** ICML 2025 同行评议工作 [Varre et al., 2025](source:incontext-ngram-2025) 研究 Transformer 在上下文 n-gram 预测上的损失景观，刻画子 n-gram 近驻点的参数构型，解释训练平台期或分阶段学习现象。它把“n-gram 近似”从经验基线变成理解 Transformer 记忆与泛化的理论对象；但结论依赖简化模型，向真实规模与自然语言的外推、以及与归纳头等电路的关系仍待检验（见 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle)、[神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)）。
- **惊讶度估计的口径一致性。** 2026 年预印本 [Hopton et al., 2026](source:unigram-surprisal-2026) 指出心理语言学中常用“上下文 surprisal 来自神经语言模型、unigram surprisal 来自独立语料计数”的做法会割裂二者概率关系；作者在同一语言模型下用蒙特卡洛/边缘化方法统一估计，并报告预测贡献发生变化。该工作尚为预印本，估计器方差、跨语言与跨模型稳健性仍需复现；它对困惑度评估和词频效应的解释有直接影响（见 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle)）。
- **神经模型与形式语言表达边界。** 2026 年预印本 [DuSell et al., 2026](source:formal-lang-bench-2026) 系统基准评测未简化神经网络在形式语言类上的表现，回应“理论分析依赖硬注意力/简化假设、实证只测少量手工语言”的缺口。对本主题的启示是：n-gram 的有限状态假设、HMM 的马尔可夫假设与神经序列模型的表达力需要在同一形式语言框架下比较；但该基准仍为预印本，训练长度泛化与解码方式交互是开放问题（见 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi)、[CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)）。

此外，平滑与序列标注在低资源语言、领域外文本、受限解码与可解释评估中的价值仍是开放问题；CRF 类结构化层与 LLM 输出约束如何共享精确解码算法，也尚无统一答案。读者应把上述工作视为“正在形成的研究问题”，而不是已经写定的事实。
