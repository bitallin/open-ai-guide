---
uid: app.rag.ir
kind: topic
title: 信息检索基础
description: 建立词项检索的共同语言：从倒排索引与查询模型出发，掌握 TF-IDF、BM25 的推导与手算，并用 TREC、nDCG/MRR 与下游效用判断检索质量。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

企业知识库、搜索与 RAG 都要先回答同一个前置问题：**在百万到亿级文档中，如何用可解释、可复现、成本可控的方式找出候选，并证明这些候选确实更好？** 倒排表、词项权重与相关性判断没打牢，上层向量库、混合检索与重排就会失去对照：不知道分词为何漏召回、长文档为何霸榜、离线提升是否真帮生成。本主题把经典信息检索（Information Retrieval，IR）压缩为四个衔接单元：查询与索引结构、词项权重与相似度、概率化 BM25 打分、测试集合与指标评估。

学完本主题，你应能：

1. 解释倒排索引、位置与查询处理器如何决定候选和短语/布尔匹配，并估算存储与查询代价。
2. 推导 TF-IDF 与余弦相似度，手算稀疏向量排序并说明词项独立假设的失效边界。
3. 从二元独立模型推导 BM25 的 IDF、$k_1$ 饱和与 $b$ 长度归一，手算并解释参数敏感性。
4. 复述 TREC 主题—文档集—判断池流程，计算 P@k、Recall@k、MAP、MRR、nDCG 与置信区间。
5. 区分离线指标与生成收益，按语料、模型、top-$k$ 与成本条件评价稀疏检索与下游效用。

## 知识树与单元分工

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [检索任务、倒排索引与查询模型](unit:app.rag.ir.foundations) | 如何把文档集与查询变成词项匹配？ | 词典、倒排记录、位置、布尔/短语查询与查询处理器；不推导排序权重 |
| 2 | [向量空间模型、TF-IDF 与相似度](unit:app.rag.ir.tfidf) | 部分匹配如何连续打分并比较篇幅？ | TF-IDF、余弦、稀疏向量与词项独立局限；不推导 BM25 |
| 3 | [BM25 概率相关性框架](unit:app.rag.ir.bm25) | 如何从概率相关性得到饱和与长度归一？ | BIM/RSJ 推导、$k_1,b$、BM25F、手算与规模化证据；不重复向量空间 |
| 4 | [相关性评估、TREC 与指标](unit:app.rag.ir.eval) | 如何用主题、判断池与指标判断检索与下游价值？ | TREC 池化、P@k/Recall@k/MAP/MRR/nDCG、偏差、置信区间与 eRAG；不展开生成侧 |

<figure class="theory-figure">
<svg viewBox="0 0 740 200" role="img" aria-labelledby="ir-map-title ir-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ir-map-title">信息检索基础四个单元的关系</title>
<desc id="ir-map-desc">四个单元从左到右为检索任务与倒排索引、向量空间与 TF-IDF、BM25 概率相关性框架、相关性评估与 TREC 指标。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="48" width="166" height="78" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="72" font-weight="700">1 任务与倒排索引</text>
<text x="20" y="94" font-size="11" fill="#586779">词典 · 倒排表 · 位置</text>
<rect x="196" y="48" width="166" height="78" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="72" font-weight="700">2 TF-IDF 与余弦</text>
<text x="208" y="94" font-size="11" fill="#586779">权重 · 范数 · 稀疏向量</text>
<rect x="384" y="48" width="166" height="78" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="72" font-weight="700">3 BM25 打分</text>
<text x="396" y="94" font-size="11" fill="#586779">饱和 · 长度归一 · IDF</text>
<rect x="572" y="48" width="160" height="78" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="584" y="72" font-weight="700">4 TREC 与指标</text>
<text x="584" y="94" font-size="11" fill="#586779">池化 · nDCG · 下游效用</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none">
<path d="M174 87 H194"/><path d="M362 87 H382"/><path d="M550 87 H570"/>
</g>
</svg>
<figcaption>图 1：从倒排结构与查询模型出发，经 TF-IDF 表示与 BM25 打分，落到 TREC 式评估与下游效用检验。</figcaption>
</figure>

## 在技术演进主线中的位置

信息检索是 RAG 的前史与底座。布尔检索、向量空间模型、TF-IDF、BM25 与 TREC 在 1990–2000 年代奠定“词项匹配 + 排序 + 可复现评测”范式；DPR、REALM、ColBERT 等神经检索引入表示学习，却未取消词项索引与离线评估。2024–2026 年的两股证据是：[BM25 at Scale](source:bm25-scale-2026)（预印本，2026）报告强稀疏基线在大规模 RAG 中仍有竞争力；[eRAG](source:erag-2024)（SIGIR 2024，同行评议）与 [TREC 2024 RAG Track](source:trec-rag)（评测项目，2024）推动评估走向“是否帮助下游生成”。完整脉络见 [信息检索与 RAG 演进主线](story:app.rag)。

## 先修、关联与岗位路线

硬先修是 [词表示与分布语义](topic:fnd.nlp.words) 与 [模型评估与统计推断](topic:fnd.ml.statistics)。后续进入 [稠密检索与表示](topic:app.rag.dense) 与 [检索与 RAG 评估](topic:app.rag.eval)，并衔接 [文档解析、分块与索引](topic:app.rag.index)、[混合检索与查询理解](topic:app.rag.hybrid)、[重排与学习排序](topic:app.rag.rerank)；评测理论见 [检索与 RAG 评估](topic:ev.eval.rag)。

岗位路径上，本主题是 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的核心基础，也服务于 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的检索与工具增强，以及 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的先修。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读，依次手算倒排表与短语查询、5 文档 TF-IDF 余弦、10 文档 BM25 与参数敏感度、nDCG@5/MRR/MAP 与判断池偏差。

**路线 B（线上故障诊断）**：查不到先看分词、归一化、倒排与查询处理器；排序被堆词或长文档带偏，检查 TF 饱和、长度归一与 $k_1,b$；离线升但答案差，检查判断池、截断与下游效用。

**路线 C（研究/审计）**：对“检索提升 X%”核对语料、查询集、嵌入模型、top-$k$、重排器、判断来源、增益/截断与显著性。

可观察成果：① 独立写出倒排、TF-IDF、BM25 与指标公式并手算；② 解释分词、长度归一、$k_1,b$ 与 IDF 变体造成的差异；③ 设计带判断池与统计检验的评估方案；④ 区分检索相关性与下游效用，选择稀疏、稠密或混合方案。

## 研究前沿与开放问题

争议集中在“稀疏基线是否仍强”和“离线指标是否代表 RAG 效用”。[BM25 at Scale](source:bm25-scale-2026)（预印本，2026）报告强稀疏基线在部分大规模 RAG 设置下仍有竞争力，但依赖语料、嵌入模型与成本口径；[BEIR](source:beir-2021)（NeurIPS 2021，同行评议）显示 BM25 是零样本域外强基线。[eRAG](source:erag-2024)（SIGIR 2024，同行评议）与 [TREC 2024 RAG Track](source:trec-rag)（评测项目，2024）把评估推进到端到端 RAG；[TREC](source:trec)（NIST 官方站点，2025）与 [CS276](source:cs276)（课程，2025）提供测试集合传统与教学口径。开放问题：如何设计无偏且低成本的判断池与自动评估器？如何校准 LLM 评估器与人工判断？多跳与时效查询如何定义指标？

## 单元阅读顺序与检查方式

1. [检索任务、倒排索引与查询模型](unit:app.rag.ir.foundations)：复算 4 文档位置倒排表、布尔/短语查询与存储估算，说明分词与查询处理器对召回的影响。
2. [向量空间模型、TF-IDF 与相似度](unit:app.rag.ir.tfidf)：复算 5 文档 IDF、稀疏向量、范数与余弦，解释长文档稀释与词项独立局限。
3. [BM25 概率相关性框架](unit:app.rag.ir.bm25)：复算 10 文档 BM25 与参数敏感度，写出饱和项导数、半饱和点与 IDF 负值检查。
4. [相关性评估、TREC 与指标](unit:app.rag.ir.eval)：手算 nDCG@5、P@3、Recall@3、AP、MRR、判断池偏差与置信区间，说明离线与下游效用差异。

检查方式：每单元末尾有“覆盖检查与边界”和自测追问；完成标准是能不看正文复述定义、独立手算示例、指出至少三条反例，并对给定语料/查询/模型/判断池写出带配置说明的评估报告。

## 参考资料

- [Introduction to Information Retrieval](source:ir-book)（教材，2008）：倒排、查询模型、TF-IDF、BM25 与评估的经典定义。
- [CS276: Information Retrieval and Web Search](source:cs276)（课程，2025）：索引、排序、相关性与 TREC 评测口径。
- [BM25 at Scale](source:bm25-scale-2026)（预印本，2026）：28 档规模下 BM25/稠密/图/Agent RAG 的准确率—成本对比。
- [Evaluating Retrieval Quality in Retrieval-Augmented Generation](source:erag-2024)（SIGIR 2024，同行评议）：eRAG 用下游 LLM 贡献评估检索质量。
- [Text REtrieval Conference (TREC)](source:trec)（NIST 官方站点，2025）：评测传统与测试集合入口。
