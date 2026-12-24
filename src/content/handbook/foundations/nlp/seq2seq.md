---
uid: fnd.nlp.seq2seq
kind: topic
title: 循环网络与 Seq2Seq
description: 从 RNN 的递归与 BPTT 出发，串联 LSTM/GRU 门控、编码器—解码器与加性/乘性注意力，解释定长上下文瓶颈、软对齐与并行性权衡，并导航四个知识单元的学习路线与边界。
order: 3
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

自然语言中的许多任务不是“给一个句子贴一个标签”，而是“把一个变长序列映射为另一个变长序列”：机器翻译把源语言句子变成目标语言句子，摘要把长文压缩为短摘要，语音识别把声学帧序列变成文字，对话系统根据上下文生成回复。循环神经网络（RNN）用同一个参数化函数在时间上反复作用，把任意长度输入压缩为隐状态；编码器—解码器（Seq2Seq）进一步把“读入”和“写出”拆成两个递归网络，使输出长度不再被输入长度锁死。

但这条路线有两个相互纠缠的矛盾。第一是**学习信号能否穿过时间**：RNN 的参数沿时间共享，反向传播必须在展开后的计算图上连乘 Jacobian；当序列变长时，连乘会指数衰减或爆炸，截断、裁剪与门控因此出现。第二是**信息能否穿过瓶颈**：编码器把整个输入压进一个定长向量，解码器每一步都只能看这个向量；句子越长，需要保留的细节越多，定长上下文越难承载，注意力机制通过“每一步动态选取编码器状态”缓解这一矛盾，并提供了软对齐以及通往 Transformer 的查询—键—值视角。

本模块的学习目标不是背诵公式，而是能沿着“表示—梯度—结构—对齐—复杂度”的主线回答：为什么循环网络可以处理变长序列，参数共享在计算图上意味着什么；为什么 BPTT 会出现梯度消失与爆炸，截断 BPTT 与梯度裁剪改变了什么、没有改变什么；LSTM/GRU 的门控如何构造近似恒等的梯度通路，参数代价与失效条件是什么；编码器—解码器如何定义序列概率、教师强制为何产生暴露偏差、beam search 为何不是精确搜索；Bahdanau 加性注意力与 Luong 乘性注意力如何计算动态上下文，软/硬对齐与对齐矩阵如何解读，以及 Transformer 如何把查询—键匹配一般化为缩放点积注意力。

**范围与唯一归属。** 本模块主讲 RNN/BPTT、LSTM/GRU、编码器—解码器与 RNN 注意力/软对齐。Transformer 的内部块、多头细节、掩码与位置编码归 [深度网络架构与归一化](topic:fnd.dl.architecture) 与 [注意力机制](topic:core.arch.attention)；状态空间模型（SSM）与混合序列架构归 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)；BLEU/ROUGE 等指标细节归 [机器翻译、摘要与生成指标](unit:fnd.nlp.tasks.mt-summarization)；RNN 语言模型的训练目标与困惑度归 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)；分词与子词算法归 tokenization 主题和 [子词、fastText 与形态感知词表示](unit:fnd.nlp.words.subword)。这些页面只做交叉引用，不重复推导。

## 知识树与单元地图

四个单元按“先建立时间上的计算与梯度，再修补梯度通路，再把序列映射到序列，最后解除定长瓶颈”的顺序组织。它们不是四个并列的名词，而是一条连续的问题链：单元 1 暴露了连乘 Jacobian 与并行性问题，单元 2 用门控改变状态更新的结构，单元 3 把循环单元组合成端到端序列映射并暴露出定长上下文瓶颈，单元 4 用动态对齐解除解码器对单一向量的依赖，并把注意力的计算结构推向 Transformer。

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="seq-flow-title seq-flow-desc" xmlns="http://www.w3.org/2000/svg">
<title id="seq-flow-title">循环网络与 Seq2Seq 的四个单元及依赖关系</title>
<desc id="seq-flow-desc">四个方框从左到右排列：RNN 与 BPTT、LSTM 与 GRU、编码器—解码器、注意力与软对齐；箭头表示问题链，底部标注对应数学或系统问题，右侧虚线箭头指向 Transformer 与状态空间模型等后续主题。</desc>
<defs><marker id="seq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif">
<rect x="15" y="60" width="155" height="70" rx="8" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="205" y="60" width="155" height="70" rx="8" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="395" y="60" width="160" height="70" rx="8" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="590" y="60" width="155" height="70" rx="8" fill="#e3f1ec" stroke="#057465" stroke-width="2"/>
<text x="92" y="88" text-anchor="middle" font-size="14" fill="#152234">1 RNN 与 BPTT</text>
<text x="92" y="109" text-anchor="middle" font-size="12" fill="#586779">递归状态与连乘梯度</text>
<text x="282" y="88" text-anchor="middle" font-size="14" fill="#152234">2 LSTM 与 GRU</text>
<text x="282" y="109" text-anchor="middle" font-size="12" fill="#586779">门控与加性状态路径</text>
<text x="475" y="88" text-anchor="middle" font-size="14" fill="#152234">3 编码器—解码器</text>
<text x="475" y="109" text-anchor="middle" font-size="12" fill="#586779">定长上下文与解码</text>
<text x="667" y="88" text-anchor="middle" font-size="14" fill="#152234">4 注意力与软对齐</text>
<text x="667" y="109" text-anchor="middle" font-size="12" fill="#586779">动态上下文与 Q/K/V</text>
<path d="M172 95 H203" stroke="#586779" stroke-width="2" marker-end="url(#seq-arrow)"/>
<path d="M362 95 H393" stroke="#586779" stroke-width="2" marker-end="url(#seq-arrow)"/>
<path d="M557 95 H588" stroke="#586779" stroke-width="2" marker-end="url(#seq-arrow)"/>
<path d="M747 95 H770" stroke="#057465" stroke-width="1.5" stroke-dasharray="4 4"/>
<text x="380" y="175" text-anchor="middle" font-size="12" fill="#586779">梯度消失/爆炸 · 状态容量 · 定长瓶颈 · 二次注意力代价</text>
<text x="380" y="205" text-anchor="middle" font-size="12" fill="#057465">后续：Transformer 内部块（fnd.dl.architecture）与状态空间模型</text>
</g>
</svg>
<figcaption>

图 1：四个单元形成问题链。每一步都在前一步暴露的限制上做修补：门控修补梯度通路，编码器—解码器暴露上下文瓶颈，注意力解除定长访问限制，但留下顺序计算与注意力矩阵代价。

</figcaption>
</figure>

| 单元 | 核心问题 | 关键机制 | 产物与检查点 | 与相邻单元的边界 |
| --- | --- | --- | --- | --- |
| [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) | 如何在变长序列上共享参数并求梯度？ | 隐状态递推、BPTT、截断、裁剪 | 手算标量 RNN 的梯度乘积；解释并行瓶颈 | 只讲基础递归与梯度；门控机制留给单元 2，通用反向传播留给 [反向传播与计算图](unit:fnd.dl.neural.backprop) |
| [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru) | 如何让记忆穿过多步而不衰减？ | 细胞状态、输入/遗忘/输出门、更新/重置门 | 推导加性细胞路径；比较参数量与梯度通路 | 讲门控单元内部；RNN LM 的训练目标见 [神经语言模型](unit:fnd.nlp.lm.neural) |
| [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder) | 如何实现变长输入到变长输出的端到端映射？ | 定长上下文、教师强制、beam search、copy/coverage | 手算 beam search 与长度归一化；分析暴露偏差 | 不展开注意力（单元 4）；不推导 BLEU（[生成指标](unit:fnd.nlp.tasks.mt-summarization)） |
| [加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment) | 如何让解码器每一步动态访问源序列？ | Bahdanau 加性、Luong 乘性、软/硬对齐、Q/K/V 一般化 | 手算注意力权重、上下文与熵；比较复杂度和并行性 | 只把 Transformer 作为一般化出口；块结构、多头与掩码见 [注意力机制](topic:core.arch.attention) |

## 演进脉络与在技术主线中的位置

把本模块放回 [自然语言处理基础主线](story:fnd.nlp)，可以看到它连接了“统计序列模型”和“可并行的深度序列模型”两个时代。统计机器翻译依赖噪声信道、短语表、显式对齐与启发式解码器（[Koehn, 2010](source:koehn-smt)），系统由大量语言相关特征拼装；n-gram 与 HMM 语言模型依赖局部马尔可夫假设。RNN 把隐状态作为不断更新的上下文表示，Cho 等的 RNN 编码器—解码器把短语打分和翻译变成端到端条件概率学习（[Cho et al., 2014](source:cho-2014-gru)），Sutskever 等的多层 LSTM Seq2Seq 则展示了纯神经模型在大规模翻译上的可行性（[Sutskever et al., 2014](source:sutskever-2014-seq2seq)）。

然而，定长上下文向量很快成为长句瓶颈。Bahdanau 等把“对齐”从统计翻译的硬性步骤变成可微的软注意力：解码器每一步对全部编码器状态加权求和（[Bahdanau et al., 2015](source:bahdanau-2015-attention)）；Luong 等系统比较了乘性、点积与局部注意力，并把它嵌入 seq2seq 训练与解码流程（[Luong et al., 2015](source:luong-2015-attention)）。Transformer 进一步去掉循环，把查询—键匹配一般化为可并行的缩放点积注意力（[Vaswani et al., 2017](source:vaswani-2017)）。需要强调这不是简单的“注意力替代 RNN”：Transformer 同时改变了训练并行性、梯度路径与位置建模方式，其内部块属于另一主题。

| 阶段 | 代表工作/思想 | 解决了什么 | 留下的瓶颈 |
| --- | --- | --- | --- |
| 统计机器翻译 | 噪声信道、短语表、显式对齐、beam 解码（[koehn-smt](source:koehn-smt)） | 模块可解释、可注入语言学约束 | 手工特征多、数据稀疏、表示难以自动学习 |
| RNN 编码器—解码器 | 隐状态压缩 + 自回归解码（[cho-2014-gru](source:cho-2014-gru)、[sutskever-2014-seq2seq](source:sutskever-2014-seq2seq)） | 端到端、变长输入输出、共享参数 | 定长上下文瓶颈、长程梯度、逐步计算 |
| 注意力与软对齐 | 加性/乘性注意力、局部注意力（[bahdanau-2015-attention](source:bahdanau-2015-attention)、[luong-2015-attention](source:luong-2015-attention)） | 动态上下文、改进长句、可观测对齐 | 仍依赖 RNN 顺序计算，注意力矩阵本身有代价 |
| 自注意力架构 | 缩放点积与并行序列建模（[vaswani-2017](source:vaswani-2017)） | 高度并行、灵活的长程交互 | 二次复杂度、长上下文、位置泛化 |
| 线性递归/状态空间 | S4、Mamba、Mamba-2 等（[s4-2021](source:s4-2021)、[mamba-2023](source:mamba-2023)、[mamba2-2024](source:mamba2-2024)） | 线性时间推理与长序列建模的另一种路径 | 状态容量与表达力、与注意力的能力差异 |

## 先修依赖与跨领域关联

**先修。** 本模块要求 [神经网络与反向传播](topic:fnd.dl.neural) 中的链式法则、计算图与 [反向传播与计算图](unit:fnd.dl.neural.backprop)、[初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)；还要求 [统计语言模型与序列标注](topic:fnd.nlp.lm) 中的条件概率、极大似然与 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)。数学上需要矩阵乘法与 Jacobian（[矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)）、范数与内积（[向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)）、softmax 与交叉熵（[最大熵与 softmax](unit:fnd.math.information.maxent-softmax)）。

**跨主题关联。** 注意力与 Transformer 的查询—键—值、多头、掩码细节见 [注意力机制](topic:core.arch.attention) 与 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)；Transformer 块与残差/归一化见 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)；状态空间模型与混合架构见 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)；翻译/摘要的评估与数据见 [经典 NLP 任务与评估](topic:fnd.nlp.tasks)；词表与子词问题见 [词表示与分布语义](topic:fnd.nlp.words)。

## 学习路线与学习成果

建议按单元顺序学习，但每一站都配一个“可复算检查点”，避免只看结论。

| 阶段 | 阅读 | 必须完成的练习 | 检查标准 |
| --- | --- | --- | --- |
| 1 | 单元 1 | 取标量 RNN $h_t=\tanh(w h_{t-1})$，计算 10 步梯度乘积并解释饱和 | 能写出 $J_t$、说明范数界与谱半径的作用 |
| 2 | 单元 2 | 计算 LSTM/GRU 参数量与门控梯度路径；复算 $0.9^{50}$ 与 $0.99^{50}$ | 能解释“门控缓解而非消除”消失，指出输出门与饱和的限制 |
| 3 | 单元 3 | 手算一个宽度为 1 与 2 的 beam search 反例；计算长度归一化前后排序 | 能说明教师强制与推断分布差异，以及 beam search 的近似性 |
| 4 | 单元 4 | 用 3 个二维编码器状态计算点积/加性注意力、上下文与熵 | 能比较 RNN 注意力和 Transformer 注意力的工作量、并行性与内存 |

学完本模块，你应能：
1. **推导** RNN 的 BPTT 梯度、LSTM/GRU 的加性状态梯度与注意力上下文梯度，明确每个结论的假设。
2. **计算** 小规模梯度乘积、门控状态、序列对数概率、beam 搜索候选和注意力权重，并检查数值是否自洽。
3. **比较** 全量/截断 BPTT、LSTM/GRU、贪心/beam/采样、加性/乘性/点积注意力在参数、复杂度、并行性与失效条件上的差异。
4. **诊断** 长程依赖失败、重复/漏译、训练与推断分布偏移、注意力弥散等问题，并说明应该检查哪些量、改哪些结构。
5. **划界**：知道哪些问题属于本模块，哪些应转向 Transformer 内部块、SSM、生成评估或语言模型单元。

## 研究前沿与开放问题

截至 2026 年底，序列建模的主线已经从“RNN 加注意力”转向“注意力与线性递归/状态空间的多条并行路线”，但本模块提出的问题并未消失：如何以有限状态承载长程信息、如何稳定地训练跨时间依赖、如何理解对齐与可解释性。

- **线性递归与注意力的对偶**：S4 用结构化状态空间高效建模长序列（[Gu et al., 2021](source:s4-2021)，ICLR 2022（arXiv 2021），同行评议），Mamba 引入选择性状态空间（[Gu & Dao, 2023](source:mamba-2023)，arXiv 预印本），Mamba-2 进一步给出结构化状态空间对偶，把注意力与 SSM 统一在同一框架下（[Dao & Gu, 2024](source:mamba2-2024)，ICML 2024，同行评议）。这些工作把“每步状态更新”重新放到显存与并行扫描的工程语境中。
- **混合架构**：Jamba 把 Transformer 层与 Mamba 层交错组合，探索长上下文下吞吐与质量的折中（[Lieber et al., 2024](source:jamba-2024)，arXiv 预印本，尚未作为定论）。这提示“RNN 还是 Transformer”不是二选一，混合层设计与状态更新策略是开放工程问题。
- **状态跟踪与表达力边界**：Merrill 等从形式语言与状态跟踪角度证明状态空间模型存在与 Transformer 类似的表达力限制（[Merrill et al., 2024](source:illusion-state-ssm-2024)，ICML 2024，同行评议）。这直接挑战“循环状态天然更适合跟踪状态”的直觉；可表达不代表可学习，可学习也不代表能泛化到更长序列。
- **对齐与可解释性**：注意力权重能否作为解释仍有争议。实验表明注意力分布可以在不改变预测的情况下被扰动，而某些模式也不必然对应语言对齐（[Jain & Wallace, 2019](source:attention-not-explanation-2019)，NAACL 2019）。在 NMT/LLM 中，如何定义可验证的对齐、如何区分“模型用了这个位置”与“权重看起来高”仍是开放问题。
- **长上下文解码与搜索**：编码器—解码器的定长瓶颈在长文档摘要、长对话与检索增强生成中以“上下文压缩/记忆”的形式重现。beam search 与采样、长度归一化、暴露偏差在大模型解码中仍有对应问题；评估与搜索目标不一致（例如对数似然与人工/任务指标不一致）尚未解决。

阅读前沿工作时要区分证据等级：会议论文与预印本、单一基准结果与多组复现、机制猜想与可证明定理。本模块把经典机制讲透，是为了让你能判断新架构究竟改变了哪一段：状态更新、梯度路径、对齐方式，还是只是训练/系统实现。

## 常见误区与阅读检查

1. **把“注意力”当作“解释”**：注意力权重是模型内部归一化后的相对分配，不是因果重要性的证明；阅读时应同时检查上下文向量、指标与消融实验。
2. **把 BPTT 当成 RNN 专属技巧**：BPTT 只是把计算图延时间展开后的反向传播；真正的问题是连乘 Jacobian、状态容量与并行性。任何递归/状态空间模型都要面对它。
3. **把“门控”当成“消除梯度消失”**：门控提供近似恒等路径，但梯度仍会因门饱和、输出门与长乘积衰减；应区分“更容易优化”与“保证可学”。
4. **把 beam search 当成精确最优解码**：beam search 是宽度受限的启发式搜索，长度归一化又会改变目标本身；应同时报告搜索宽度、长度惩罚和解码策略。
5. **重复归属**：Transformer 的 Q/K/V 细节、多头与掩码应在 [注意力机制](topic:core.arch.attention) 学习，BLEU/ROUGE 细节在 [生成指标](unit:fnd.nlp.tasks.mt-summarization) 学习；本模块只保留机制接口与交叉引用。

## 单元阅读顺序与检查方式

建议按 1→2→3→4 阅读，并在每个单元结束时回答自测题中的推导题与计算题，而不是只读结论。完成四个单元后，做一次综合检查：任选一句 8–12 个 token 的源句，写出编码器隐状态、解码器某一步的注意力分数、softmax 权重、上下文向量和 beam search 的候选分数；然后指出如果要把这个系统换成 Transformer，哪些部分是“直接替换”（如把加性打分换成缩放点积、把 RNN 查询换成自注意力），哪些部分是“必须新增”（位置编码、掩码、残差与层归一化、多头）。最后回到 [学习路线](path:foundations)，检查是否补齐了 [反向传播](unit:fnd.dl.neural.backprop)、[语言模型](unit:fnd.nlp.lm.neural) 与 [线性代数](topic:fnd.math.linear) 的先修。
