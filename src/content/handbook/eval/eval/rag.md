---
uid: ev.eval.rag
kind: topic
title: "检索与 RAG 评估"
description: "把检索质量、生成忠实性与端到端效果拆开测量，再以领域、多跳、噪声与监控口径补齐真实 RAG 的评估边界。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 RAG 回答错误，可能因为证据未进候选集、证据进入但排在截断线后、生成器忽略证据或臆造声明，也可能因为问题在语料中不可回答而系统硬答。只看端到端准确率，这些原因被压成一个数字；只看 Recall@k，又会把“检到但不会用”误判为检索良好。本模块回答：**给定语料、查询分布与预算，如何把检索、生成、端到端与领域场景分开测量，使分数指向可干预组件，并说明证据等级与边界。**

学完本模块，应能：

1. 复算 Recall@k、Precision@k、MRR、nDCG@k、MAP 与 eRAG 检索效用，说明分母、标签与重排候选池影响。
2. 把回答拆成声明，计算 faithfulness、answer relevancy、context precision/recall 与 claim P/R/F1，识别裁判偏差、截断与引用堆砌。
3. 设计端到端 2x2 对照、ARES 式 PPI 区间与 RAGChecker claim 诊断，区分“没检到”“检到没用对”“自己编”。
4. 在 CRAG、AbstentionBench、RAGTruth、MultiHop-RAG 等场景报告弃答、多跳、噪声注入与监控口径，避免把单一基准或厂商数字外推。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [检索指标：recall@k、MRR、nDCG 与基准](unit:ev.eval.rag.retrieval) | 证据是否进入前 k、排序多靠前、换域是否成立？ | 检索指标与 BEIR/MTEB/BRIGHT/eRAG |
| 2 | [忠实性与上下文相关：RAGAS 系列指标](unit:ev.eval.rag.faithfulness) | 声明是否被支持、是否切题、证据是否用上？ | faithfulness、context P/R、claim P/R/F1；RAGTruth/RAGBench |
| 3 | [端到端效果与组件归因：ARES、RAGChecker](unit:ev.eval.rag.endtoend) | 总分差距来自检索还是生成？ | 2x2 对照、PPI、CR/CP/CU/NS/Hallu/SK |
| 4 | [领域、多跳、噪声与生产监控](unit:ev.eval.rag.domain) | 动态事实、不可回答、多跳、恶意文档与漂移？ | 弃答、多跳分解、ASR、时效；监控归 app.rag.eval |

<figure class="theory-figure">
<svg viewBox="0 0 480 90" role="img" aria-labelledby="rag-topic-title rag-topic-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rag-topic-title">检索与 RAG 评估单元关系</title>
<desc id="rag-topic-desc">检索指标与忠实性汇入端到端归因，领域噪声监控另成一单元。</desc>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="4" y="10" width="110" height="34" rx="5" fill="#eef6f4" stroke="#057465"/>
<text x="12" y="31">1 检索指标</text>
<rect x="122" y="10" width="118" height="34" rx="5" fill="#fff7ea" stroke="#b57b22"/>
<text x="130" y="31">2 忠实性</text>
<rect x="248" y="10" width="110" height="34" rx="5" fill="#eef2fb" stroke="#4a63a8"/>
<text x="256" y="31">3 端到端</text>
<rect x="366" y="10" width="110" height="34" rx="5" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="374" y="31">4 领域监控</text>
<text x="4" y="72" fill="#586779">retrieval → faithfulness → attribution → domain</text>
</g>
</svg>
<figcaption>图 1：四个单元从检索、忠实性到端到端归因与领域监控的递进。</figcaption>
</figure>

## 在技术演进主线中的位置

RAG 评估沿三条线叠加。**检索指标传统**由 [BEIR](source:beir-2021)（同行评议，NeurIPS 2021）与 [MTEB](source:mteb-2022)（同行评议，EACL 2023）检验跨任务泛化。**生成侧自动评估**由 [RAGAS](source:ragas-2023)（同行评议，EACL 2024 Demo）建立免人工参考维度，[RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）与 [ARES](source:ares-2023)（同行评议，NAACL 2024）推进 claim 分解与轻量裁判。**真实场景**由 [RAGTruth](source:ragtruth-2024)（同行评议，ACL 2024）、[RAGBench](source:ragbench-2024)（预印本，2024）、[MultiHop-RAG](source:multihop-rag-2024)（同行评议，COLM 2024）、[CRUD-RAG](source:crud-rag-2024)（同行评议，ACM TOIS 2025）、[CRAG](source:crag-benchmark-2024)（同行评议，NeurIPS 2024 D&B）、[AbstentionBench](source:abstentionbench-2025)（同行评议，NeurIPS 2025）与 [TREC RAG](source:trec-rag)（评测项目，2024）补齐多跳、中文、动态事实、不可回答与真实查询。主线见 [评估、安全与研究演进](story:ev.eval)；2024–2025 年进一步补齐推理密集检索（[BRIGHT](source:bright-2024)，同行评议，ICLR 2025 Spotlight）与端到端检索（[eRAG](source:erag-2024)，同行评议，SIGIR 2024）。

## 先修、关联与岗位

硬先修是 [生成质量评估](topic:ev.eval.generation) 的忠实性/事实性/有用性区分；建议先学 [生成质量的四个维度](unit:ev.eval.generation.dimensions) 与 [评估理论、指标与基准设计](topic:ev.eval.theory)。关联 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)、[统计显著性与不确定性](topic:ev.eval.stats)、[信息检索与 RAG](branch:app.rag)、[信息检索与 RAG 评估](topic:app.rag.eval)、[混合检索与查询理解](topic:app.rag.hybrid)、[证据核验、引用与幻觉](topic:app.rag.grounded) 与 [生产化与治理](topic:app.rag.production)。

岗位对应 [RAG 与搜索算法工程师](path:rag-search) 与 [AI 评估与安全工程师](path:eval-safety)；方向见 [模型与 Agent 评估](branch:ev.eval)，安全测量见 [安全与红队评估](topic:ev.eval.safety)。

## 学习路线与学习成果

**路线 A（组件基础）**：按 1 → 2，先手算检索指标与重排上界，再手算 faithfulness、claim P/R/F1 与裁判误差校正。

**路线 B（端到端诊断）**：从 3 的 2x2 对照、PPI 区间与 RAGChecker 分解进入，用日志回答“差距来自哪、换组件是否复现”；弃答与多跳退化再读 4。

**路线 C（领域与运营）**：先读 4，回读 1–3 补口径，再在 CRAG、AbstentionBench、RAGBench、MultiHop-RAG、CRUD-RAG 或内部留出集复测。

可观察成果：① 能复算检索指标并说明候选池、切块与标签边界；② 能逐声明判定支持/矛盾/无依据并定位问题；③ 能设计 2x2 或 oracle-context 实验并报告主效应、交互与区间；④ 能识别“检索高分等于回答正确”“引用多等于忠实”“弃答率低等于质量高”“打开率上升等于变好”等误读。

## 研究前沿与开放问题

2024 年后的前沿沿三条线展开。**推理密集与端到端检索效用**：[BRIGHT](source:bright-2024)（同行评议，ICLR 2025 Spotlight）暴露常规嵌入在推理相关性上的落差；[eRAG](source:erag-2024)（同行评议，SIGIR 2024）以逐文档下游效用替代相关性标签，但每查询需 $k$ 次生成。**细粒度诊断与人工标注**：[RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）做 claim 级与组件分解；[RAGTruth](source:ragtruth-2024)（同行评议，ACL 2024）提供近 18,000 条响应词级标注；[RAGBench](source:ragbench-2024)（预印本，2024）提供 10 万条工业样本与 TRACe 标签。**真实分布与弃答**：[CRAG](source:crag-benchmark-2024)（同行评议，NeurIPS 2024 D&B）含 4,409 对问答与模拟 API；[MultiHop-RAG](source:multihop-rag-2024)（同行评议，COLM 2024）、[CRUD-RAG](source:crud-rag-2024)（同行评议，ACM TOIS 2025）与 [TREC RAG](source:trec-rag)（评测项目，2024）补多跳、中文与真实查询；[AbstentionBench](source:abstentionbench-2025)（同行评议，NeurIPS 2025）覆盖不可回答问题。

开放问题：合成查询与真实流量分布差如何量化；claim 拆分与蕴含裁判在跨语言、长上下文与多轮 Agentic RAG 下是否稳定；推理检索相关性如何标注；动态事实的时间切分与答案时效如何统一；弃答阈值如何与业务代价、校准及过度拒答优化；投毒/注入威胁模型与 ASR 如何外推。这些问题与 [评估理论](topic:ev.eval.theory)、[统计显著性与不确定性](topic:ev.eval.stats)、[安全与红队评估](topic:ev.eval.safety) 及 [领域、多跳、噪声与生产监控](unit:ev.eval.rag.domain) 交叉。

## 单元阅读顺序与检查方式

建议按 `ev.eval.rag.retrieval` → `ev.eval.rag.faithfulness` → `ev.eval.rag.endtoend` → `ev.eval.rag.domain` 阅读：先建立检索与生成仪表，再做归因，最后处理领域与时间问题。每单元含手算、对比表、伪代码、自测与边界检查。

检查分三层：**结构检查**（frontmatter、公式、表格、伪代码、链接、证据类型）；**算例复核**（重算 Recall@k、MRR、nDCG、faithfulness、claim P/R/F1、PPI、2x2 交互、弃答混淆与 Wilson 区间）；**边界复核**（不把检索分数外推到端到端、不把忠实度外推到事实正确、不把离线上线外推，也不复述其他单元）。工程评测归 [信息检索与 RAG 评估](topic:app.rag.eval)。
