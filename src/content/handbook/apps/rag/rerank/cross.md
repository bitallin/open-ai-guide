---
uid: app.rag.rerank.cross
kind: unit
title: "交叉编码器与精细打分"
description: "从查询—文档联合编码出发，推导交叉编码器的 FLOPs、候选数成本与跨域校准，并用 BERT-base 手算重排延迟与预算边界。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

混合召回把相关段落放进 top-100 并不难，难的是让生成器只看到真正相关的少数几条。用户问“高风险系统的日志保存义务”，首轮第 1 条讲风险分级，第 27 条才是义务条款；取 top-5 就缺关键证据。双塔（bi-encoder）独立编码查询与文档，交互在点积前已被压进各自向量；交叉编码器（cross-encoder）把两者拼接后送入同一 Transformer，让词级交互发生在注意力层，再用标量头输出相关性。代价是每对 $(q,d)$ 都要前向一次，无法为全库文档预计算表示。

二者是分工而非替代：召回追求覆盖，重排在小候选集上追求精度。本单元回答联合编码为何能捕获词级交互、单对与候选数代价如何推导，以及分数为何需要跨领域校准。

学完本单元，你应能：

1. 比较交叉编码器、双塔与后期交互的编码方式、预计算能力与在线代价。
2. 推导单对 FLOPs 与候选数线性复杂度，并手算给定配置下的延迟下界与最大候选数。
3. 说明 BERT 分类式重排与 MonoT5 序列到序列重排的输入输出、分数口径及证据条件。
4. 解释查询长度截断与分数分布漂移如何导致漏召与阈值失效，并说明校准方法。
5. 识别“重排候选越多越好”“分数跨域可直接复用”“交叉编码器可离线存文档向量”等误区。

## 先修与直觉

先修是 [多路融合与 RRF](unit:app.rag.hybrid.fusion) 产生的候选列表、[双塔结构](unit:app.rag.dense.biencoder) 中查询与文档独立编码的性质，以及 [文档分块](unit:app.rag.index.chunking) 中“检索对象是分块”的约定；候选来源不清楚时回看 [BM25 概率相关性框架](unit:app.rag.ir.bm25) 与 [混合检索与查询理解](topic:app.rag.hybrid)。本单元假设候选集已由前序阶段给出。

直觉上，双塔像把简历压成“能力标签卡”、把岗位压成“需求卡”再比距离：快，但丢掉词级互动。交叉编码器像面试官同时拿着岗位说明与简历逐条追问，每次只面对一名候选人，所以更准，但不能在简历入库时提前完成。后期交互（late interaction）居中：文档 token 向量预存，查询时做逐 token 最大相似度匹配（MaxSim），索引与查询计算更贵，归 [后期交互与 ColBERT](unit:app.rag.dense.colbert)。

两个边界：候选集没有相关段落时，交叉编码器无法凭空找回；联合编码更准不表示在所有数据上单调胜出，领域分布、截断与标注口径会让分数失真。

## 定义、符号与假设

**交叉编码器**：查询与文档 token 拼为 $[CLS]\,q\,[SEP]\,d\,[SEP]$，经 $L$ 层 Transformer 汇总后线性打分：

$$
s_\theta(q,d)=w^\top \operatorname{Enc}_\theta([\mathrm{CLS}]\,q\,[\mathrm{SEP}]\,d\,[\mathrm{SEP}]).
$$

同一序列内查询与文档互相注意，故文档表示依赖查询，不能离线算好复用。**MonoT5 式生成重排**则让模型以 `true`/`false` 输出判断，取 `true` 的条件概率：

$$
s_\theta^{\mathrm{t5}}(q,d)=P_\theta(\text{true}\mid \text{Query: }q\ \text{Document: }d\ \text{Relevant:}).
$$

分数是解码器目标 token 概率，与分类头 logit 不可混用。**候选与预算**：首轮返回 $C_N=(d_1,\dots,d_N)$，打分降序取 $k\le N$；$F_{\mathrm{pair}}$ 为单对前向 FLOPs。

| 符号 | 含义 | 单位或约定 |
| --- | --- | --- |
| $L_q,L_d,m$ | 查询、文档 token 数，$m\approx L_q+L_d$ | token |
| $L,n_h,d_h,d_{\mathrm{model}},P_{\mathrm{enc}}$ | 层数、头数、单头维、隐藏维、编码器参数量 | 层、个、维、个 |
| $N,k,F_{\mathrm{pair}},F_{\mathrm{rerank}}$ | 候选数、输出数、单对与总 FLOPs | 个、FLOP |
| $P_{\mathrm{peak}},\eta,B_{\mathrm{rerank}}$ | 峰值算力、有效比例、延迟预算 | FLOP/s、无量纲、s |
| $\tau,\delta,d_{\mathrm{emb}}$ | 分数阈值、分数平移、双塔维度 | 分、分、维 |

**假设与口径**：手算取 BERT-base 量级配置 $L=12,d_{\mathrm{model}}=768,n_h=12,d_h=64,P_{\mathrm{enc}}\approx8.5\times10^7$ 与 312 TFLOP/s 峰值；$m$ 忽略特殊 token，激活、Softmax、Dropout 与启动不计，一次乘加按 2 FLOP。30% 效率是示例假设，不是实测承诺；论文数字须连同语料、模型、候选数与评测集阅读。

## 机制推导：打分流程与候选数复杂度

### 联合编码与打分流程

拼接序列经词嵌入与段嵌入进入 $L$ 层 Transformer；每层对全部 $m$ 个位置做双向自注意力，查询与文档 token 互相可见，再经前馈网络。分类式重排器在 $[CLS]$ 表示上接线性头，用相关性标注微调；MonoT5 式重排器让解码器生成 `true`/`false` 并取目标 token 概率。共同点是文档表示依赖查询。工程流程可概括为：

```text
输入: 查询 q, 候选列表 C[1..N], 交叉编码器 Enc, 最大长度 L_max, 输出数 k
输出: 重排后的 top-k 候选、对应分数
1  for i = 1..N:
2      x_i ← Truncate([CLS] q [SEP] C[i] [SEP], L_max)
3      s_i ← Score(Enc(x_i))            # 标量 logit 或 P(true)
4  π ← 按 s_i 降序排列 C 的下标
5  return C[π(1..k)], s[π(1..k)]

时间: O(N · F_pair(m));  空间: O(N) 分数,
      批内朴素注意力激活 O(b·L·n_h·m^2)
```

### 单对 FLOPs 与候选数线性代价

设 $m\approx L_q+L_d$。线性投影与前馈对每个 token 约需 $2P_{\mathrm{enc}}$ FLOPs，共 $2P_{\mathrm{enc}}m$；每头每层的 $QK^\top$ 与 $AV$ 各约 $2m^2d_h$，共 $4m^2d_h$。乘上 $L$ 层与 $n_h$ 个头：

$$
F_{\mathrm{pair}}(m)\approx 2P_{\mathrm{enc}}m+4L\,n_h\,m^2d_h .
$$

对 $N$ 个长度相近的候选，总代价随候选数线性增长：

$$
F_{\mathrm{rerank}}(N)\approx\sum_{i=1}^{N}F_{\mathrm{pair}}(q,d_i)\approx N\,F_{\mathrm{pair}}(m).
$$

给定峰值算力与效率，理想延迟下界与预算内最大候选数为

$$
T_{\mathrm{prac}}\ge\frac{N F_{\mathrm{pair}}}{\eta P_{\mathrm{peak}}},
\qquad
N_{\max}\le\left\lfloor\frac{B_{\mathrm{rerank}}\eta P_{\mathrm{peak}}}{F_{\mathrm{pair}}}\right\rfloor .
$$

这是忽略固定开销的乐观上界，线上按 p95 留余量。双塔文档向量可离线算好，忽略 ANN 搜索时在线只需编码查询与点积：

$$
F_{\mathrm{bi}}(N)\approx F_{\mathrm{enc}}(L_q)+2N d_{\mathrm{emb}},
\qquad
F_{\mathrm{doc,off}}\approx\sum_{j=1}^{D}F_{\mathrm{enc}}(L_{d_j}),
$$

其中 $F_{\mathrm{enc}}$ 是编码器对给定 token 数的 FLOPs。在线代价比

$$
r(N)=\frac{N F_{\mathrm{pair}}(m)}{F_{\mathrm{enc}}(L_q)+2N d_{\mathrm{emb}}}
$$

在 $N$ 较大时趋于 $F_{\mathrm{pair}}/(2d_{\mathrm{emb}})\gg1$；这解释了为何交叉编码器只适合小候选集，全库召回依赖 [稠密检索](topic:app.rag.dense) 与 [ANN 索引](topic:app.rag.ann)。MonoT5 还需在解码器做交叉注意并自回归生成目标 token，单对代价更高且延迟依赖输出长度；实际通常限制输出为 `true`/`false` 并控候选数。

### 截断、长文档与分数校准

交叉编码器受最大输入长度 $L_{\max}$ 限制。查询占 $L_q$、特殊 token 占 $c\approx3$ 时，文档可用 token 数为

$$
L_d^{\max}=L_{\max}-L_q-c .
$$

超过部分被截断，位于尾部的证据会被系统性低估；长文档不仅有截断问题，还以 $m^2$ 抬高注意力成本。检索侧需分块并保留上下文（见 [上下文增强分块](unit:app.rag.index.contextual)）。

分数校准关注固定阈值在换模型或换领域后是否仍对应相同精度—召回。设原始分数为 $s$，目标领域出现整体平移 $\tilde s=s+\delta$，决策为 $\hat y=\mathbf{1}[s\ge\tau]$。若相关与不相关分数分别集中在 $\mu_r,\mu_n$，正平移让不相关候选大量越过阈值（假阳性上升），负平移让相关候选跌破阈值（假阴性上升）。工程上在目标领域抽带标注对拟合 Platt 缩放

$$
p=\sigma(a\,s+b),
$$

再按目标精度/召回或成本重新选阈值；模型版本、语言与候选分布变化都要分别校准。

## 手算示例：BERT-base 打分 100 个候选

取 $P_{\mathrm{enc}}=8.5\times10^7$、$L=12$、$n_h=12$、$d_h=64$，$L_q=32$、$L_d=160$，故 $m=192$。代入得线性部分 $2\times8.5\times10^7\times192=32.64$ GFLOP，注意力部分 $4\times12\times12\times192^2\times64=1.359$ GFLOP，单对合计约 34.0 GFLOP。若文档增至 320 token（$m=352$），线性 59.84 GFLOP、注意力 4.568 GFLOP，合计 64.41 GFLOP，约 1.89 倍。假设 312 TFLOP/s 峰值与 30% 有效效率（93.6 TFLOP/s），全部为理想算例：

| 场景 | $m$ | 单对 (GFLOP) | $N$ | 总计算 (TFLOP) | 峰值理想 (ms) | 30% 效率 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 精排 top-10 | 192 | 34.0 | 10 | 0.340 | 1.09 | 3.63 |
| 召回 top-100 重排 top-10 | 192 | 34.0 | 100 | 3.40 | 10.9 | 36.3 |
| 深排 top-1000 | 192 | 34.0 | 1000 | 34.0 | 109 | 363 |
| 长文档翻倍 | 352 | 64.4 | 100 | 6.44 | 20.6 | 68.8 |

三个结论：**候选数线性放大成本**——top-100 到 top-1000 把 30% 效率下的理想延迟从约 36 ms 推高到约 363 ms；**预算限制 N**——80 ms、30% 效率时 $N_{\max}\approx220$，还要留调度余量；**长文档不是免费参数**——长度翻倍使单对成本约乘 1.89。

双塔对比：32-token 查询编码约 $5.48$ GFLOP，100 次 768 维点积仅 $153{,}600$ FLOP，在线合计约 5.48 GFLOP；交叉编码器 100 候选需 3.40 TFLOP，约为其 620 倍。所以双塔/ANN 负责全库召回，交叉编码器负责 top-100 左右精排。

**校准小算例**：域内 3 个相关段落得分 $0.8,0.7,0.9$，3 个不相关 $0.2,0.3,0.4$，阈值 0.5 可完全分开。全体平移 $+0.3$ 后不相关变为 $0.5,0.6,0.7$，按 $s\ge0.5$ 全保留，精确率从 1 降到 0.5；在目标域重拟合后把阈值抬到 0.8 又能只留 3 个相关段落。

## 对比与权衡：交叉编码器、双塔与后期交互

| 方案 | 编码与交互 | 文档可预计算 | 在线代价（$N$ 候选） | 优势 | 边界 |
| --- | --- | --- | --- | --- | --- |
| 双塔 | 独立编码为单向量 | 是，可建 ANN | 查询编码 $+2Nd_{\mathrm{emb}}$ 加 ANN | 全库扩展、低延迟 | 无词级交互；见 [双塔](unit:app.rag.dense.biencoder) |
| 交叉编码器 | 拼接后联合编码 | 否，依赖查询 | 约 $N F_{\mathrm{pair}}$，随 $N$ 线性 | 词级交互、精度高 | 只适合小候选集 |
| 后期交互 | 文档 token 向量预存，MaxSim | 是，多向量索引 | 查询编码加逐 token 匹配 | 精度与预计算折中 | 存储与查询计算更贵；见 [后期交互](unit:app.rag.dense.colbert) |
| LLM 列表重排 | 生成模型读列表输出排列 | 否 | $T$ 次模型调用 | 世界知识、指令、复杂相关性 | 成本、偏置与解析风险；见 [LLM 重排](unit:app.rag.rerank.llm) |

## 误区、反例与失效条件

1. **误区：交叉编码器精度高，所以直接对 top-1000 重排。** 算例中 1000 个候选需约 34 TFLOP，30% 效率下约 363 ms，且与生成共享 GPU 会抬高 p95；应先由稀疏/稠密召回控候选，再用蒸馏、量化或级联筛选降本。
2. **误区：不同模型的 0 到 1 分数可共用一个阈值。** BERT logit、Sigmoid 概率、MonoT5 的 `true` 概率与指令重排器分数分布不同；平移 $+0.3$ 就足以让精确率从 1 掉到 0.5，跨模型上线必须重校准。
3. **误区：交叉编码器也能像双塔一样离线存文档向量。** 文档表示是查询的函数；压成单向量再交互退化为双塔，改存 token 向量则成为后期交互且查询计算更贵。
4. **误区：相关段落只要在候选里，重排一定把它排前。** 反例有尾部截断、分块丢上下文、领域术语差异、标注口径冲突、标题党压过正文；端到端召回还受首阶段上限约束（见 [多阶段管线](unit:app.rag.rerank.pipeline)）。
5. **误区：现代多语言/指令重排器免校准，长文档截尾无影响。** [Qwen3 Embedding](source:qwen3-embedding-2025)（预印本/技术报告，2025）统一嵌入与重排基座并支持多语言与指令，但领域分布、截断与负例仍改变分数；文档可用长度为 $L_{\max}-L_q-c$，关键条款落在尾部会持续低分，应分块或保留上下文而非只调大最大长度。

实现与硬件也会改变结论：$\eta$ 随批大小、长度、精度与内核变化；论文单条延迟不能当线上 p95。

## 前沿与开放问题（2024–2026）

流程基础来自 [Passage Re-ranking with BERT](source:passage-bert-2019)（预印本，2019）：BM25 取候选、BERT 逐对打分，确立“联合编码 + 小候选集”范式；[Document Ranking with a Pretrained Sequence-to-Sequence Model](source:monot5-2020)（同行评议，EMNLP Findings 2020）把重排写成输出 `true`/`false` 的序列到序列任务。两者数字都受语料、候选数与训练配置约束。

2024 年后的变化有三条。**统一基座与多语言/指令**：[Qwen3 Embedding](source:qwen3-embedding-2025)（预印本/技术报告，2025）把嵌入与重排放入同一基座家族并支持多语言与指令；**谱系与效率**：[The Evolution of Reranking Models in Information Retrieval](source:rerank-survey-2025)（预印本综述，2025）梳理启发式、神经、LLM 与推理式重排，指出评估条件与效率仍是缺口；**管线级验证**：[Searching for Best Practices in Retrieval-Augmented Generation](source:rag-best-practices-2024)（同行评议，EMNLP 2024）通过组件消融说明重排要与召回、重写、生成联合评估。此外，[BRIGHT](source:bright-2024)（预印本，2024）显示推理密集型相关性是普通语义检索与短文本重排器的薄弱场景。

开放问题：如何在不线性放大候选成本下处理长文档与深候选（蒸馏、稀疏注意力、低秩压缩、级联筛选）；多语言/多领域重排器分数校准如何迁移；如何在少量标注下蒸馏出低延迟学生模型；以及如何与生成预算联合分配算力。

## 自测与面试追问

以下 4 题用于自测：

**1. 概念：为何交叉编码器通常比双塔准，却不能离线预计算文档表示？**
要点：查询与文档拼在同一序列，自注意力每层建模词级对应、否定与限定；双塔在点积前把两者压成单向量。文档表示依赖查询，离线只能存文本、双塔向量或后期交互的 token 向量。

**2. 计算：BERT-base 量级（$P_{\mathrm{enc}}=8.5\times10^7,L=12,n_h=12,d_h=64$）对 50 个 192-token 候选打分，单对 FLOPs 与延迟是多少？**
要点：单对约 $32.64+1.359=34.0$ GFLOP；50 个为 1.70 TFLOP；峰值 312 TFLOP/s 下约 5.45 ms，30% 效率下约 18.2 ms，实际还需批处理与显存开销。

**3. 计算与诊断：重排预算 80 ms、效率 30% 最多放多少候选？线上相关段落得分从 0.8 掉到 0.4 先查什么？**
要点：$N_{\max}\approx0.080\times93.6\times10^{12}/(34.0\times10^9)\approx220$；长度翻倍到 352 token 时约降到 116。分数整体下降先查模型/分词/截断长度与版本、领域分布和候选构成，再在目标域抽样重拟合校准并重选阈值，而不是只改阈值。

**4. 设计：首阶段 Recall@100=0.90、总延迟 1.5 s、已有 34 GFLOP/对交叉编码器，如何定重排配置？**
要点：从总预算扣除生成、改写、网络后划出重排预算（如 200–300 ms），按实测 $\eta$ 与 p95 选 $N$（约 100）而非 1000；用带标注查询集测 nDCG@10、条件保留率与下游答案并做 A/B；若收益在 top-100 饱和，应提升首阶段召回或换强重排器，高价值查询可另设通道用 [LLM 重排](unit:app.rag.rerank.llm)。

## 参考资料

- [Passage Re-ranking with BERT](source:passage-bert-2019)：预印本（arXiv，2019）；BERT 对 BM25 候选做查询—段落联合编码重排。
- [Document Ranking with a Pretrained Sequence-to-Sequence Model](source:monot5-2020)：同行评议（EMNLP Findings 2020）；MonoT5 用 `true`/`false` 条件概率做序列到序列重排。
- [Qwen3 Embedding](source:qwen3-embedding-2025)：预印本/技术报告（arXiv，2025）；统一嵌入与重排基座，多语言与指令条件。
- [The Evolution of Reranking Models in Information Retrieval](source:rerank-survey-2025)：预印本综述（arXiv，2025）；启发式到 LLM 重排的演进与开放问题。

## 覆盖检查与边界

本单元覆盖简报全部要点：① 查询与文档拼接后联合编码，捕获词级交互与上下文依赖，适合小候选集重排；② 推导单对 FLOPs 与候选数线性复杂度，手算 100 候选并说明“召回 top-100、重排 top-10”的代价依据；③ 覆盖 Passage Re-ranking with BERT 与 MonoT5 的预训练重排机制与证据类型；④ 说明重排模型需在目标领域校准，用分数平移与 Platt 缩放展示跨域失真；⑤ 说明现代多语言/指令重排模型的能力、用途及放在召回之后的边界。

边界：本单元只讲单对打分、复杂度与校准，不展开学习排序目标（归 [学习排序](unit:app.rag.rerank.ltr)）、LLM 列表提示与推理式重排（归 [LLM 重排](unit:app.rag.rerank.llm)）、级联预算与逐阶段监控（归 [多阶段管线](unit:app.rag.rerank.pipeline)）。首轮召回与融合归 [信息检索基础](topic:app.rag.ir)、[稠密检索与表示](topic:app.rag.dense) 与 [混合检索与查询理解](topic:app.rag.hybrid)，ANN 归 [向量索引与近似最近邻](topic:app.rag.ann)，端到端评估归 [检索与 RAG 评估](topic:app.rag.eval)，引用与幻觉归 [证据核验、引用与幻觉](topic:app.rag.grounded)。
