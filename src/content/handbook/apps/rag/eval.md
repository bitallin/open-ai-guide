---
uid: app.rag.eval
kind: topic
title: "检索与 RAG 评估"
description: "把检索指标、生成忠实度、端到端基准与在线 rubric 串成可复算的评估闭环，用于诊断瓶颈、构建评测集与防止发布回退。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 RAG 回答错了，可能源于相关证据未召回、被挤出窗口、上下文噪声或冲突、生成器不按证据回答、无答案硬答，或评测器与参考答案有误。只看端到端正确率会混淆原因，只看检索 recall 又会把“找到材料但不会用”判成检索良好。本模块回答：**给定实际语料、查询分布与预算，如何同时度量检索、生成与用户价值，并把分数转成诊断、评测集和发布门禁？**

学完本模块，你应能：

1. 选择并手算 hit@k、recall@k、MRR、nDCG 与 eRAG 等检索指标，说明标签来源、截断与噪声对结论的影响。
2. 用声明级方法计算 faithfulness、answer relevance、context precision/recall 与 claim P/R/F1，解释 RAGAS、ARES、RAGChecker、RAGTruth 的分工与偏置。
3. 阅读并使用 RGB、CRUD-RAG、CRAG、MultiHop-RAG 等端到端基准，把总分按拒答、证据状态与子集分解到检索或生成瓶颈。
4. 构建来自日志的分层评测集、rubric、样本量与 CI 门禁，并用在线指标校准离线结论，识别企业数据、权限与流程导致的失败。
5. 设计在线 A/B/Interleaving/switchback 与长期 holdout，计算样本量并处理新奇/学习/溢出/多重比较问题。

## 知识树：五个单元的分工

五个单元按“组件可算 → 端到端可归因 → 评测可持续 → 在线实验验证价值”组织，前两者做仪表，后两者做标尺与闭环，新增单元把离线结论接到线上因果决策：

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [检索指标：hit@k、recall 与 nDCG](unit:app.rag.eval.retrieval) | 相关证据有没有进入前 k、排得多靠前？标签从哪里来、是否可信？ | hit@k、recall@k、MRR、DCG/IDCG、nDCG、eRAG 手算；不展开生成忠实度与端到端基准 |
| 2 | [忠实度、答案相关与上下文利用](unit:app.rag.eval.generation) | 回答是否被证据支持、是否切题、证据是否被用上？ | 声明分解、faithfulness、answer relevance、context precision/recall/utilization、claim P/R/F1、ARES 与裁判偏置；不重复检索排序指标 |
| 3 | [端到端评估与基准集](unit:app.rag.eval.e2e) | 完整管线的答案正确率、拒答、鲁棒性与多跳表现如何分解？ | RGB、CRUD-RAG、CRAG、MultiHop-RAG、RAGBench 与 RAGChecker 关联；端到端分数与证据状态分解；不重讲指标定义 |
| 4 | [评测集构建与在线度量](unit:app.rag.eval.rubric) | 如何从日志构建可版本化、可发布门禁并与线上校准的评测体系？ | 分层采样与重加权、标注一致性与 κ、rubric 权重、样本量与 CI、在线指标、企业失败归因；不重讲单一指标公式 |
| 5 | [在线搜索评估：A/B、Interleaving 与长期效应](unit:app.rag.eval.online) | 如何用在线实验验证离线改动并处理新奇/学习/溢出/多重比较？ | 主指标/护栏、样本量与聚类随机、A/B/Interleaving/switchback、长期 holdout；不重推统计基础 |

<figure class="theory-figure">
<svg viewBox="0 0 760 330" role="img" aria-labelledby="eval-map-title eval-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="eval-map-title">检索与 RAG 评估主题：四个核心单元与在线实验扩展</title>
<desc id="eval-map-desc">上方左侧为检索指标，上方右侧为生成指标；两者共同支撑中间的端到端基准与归因，下方是评测集构建、rubric、CI 门禁与在线度量。</desc>
<defs><marker id="eval-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="24" y="34" width="330" height="72" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="38" y="58" font-weight="700">1 检索指标</text><text x="38" y="82" font-size="11" fill="#586779">hit@k · recall@k · MRR · nDCG · eRAG</text>
<rect x="406" y="34" width="330" height="72" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="420" y="58" font-weight="700">2 生成指标</text><text x="420" y="82" font-size="11" fill="#586779">faithfulness · relevance · context 利用</text>
<rect x="214" y="148" width="332" height="72" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="228" y="172" font-weight="700">3 端到端基准与归因</text><text x="228" y="196" font-size="11" fill="#586779">RGB · CRUD-RAG · CRAG · MultiHop-RAG</text>
<rect x="214" y="246" width="332" height="72" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="228" y="270" font-weight="700">4 评测集构建与在线度量</text><text x="228" y="294" font-size="11" fill="#586779">分层采样 · rubric · CI 门禁 · 在线指标</text>
<text x="462" y="132" font-size="10.5" fill="#586779">组件诊断</text>
<text x="462" y="236" font-size="10.5" fill="#586779">标尺与闭环</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#eval-map-arrow)">
<path d="M189 106 L300 146"/><path d="M571 106 L460 146"/><path d="M380 220 V244"/>
</g>
</svg>
<figcaption>图 1：检索与生成指标支撑端到端基准与归因，评测集与在线度量再把结果校准回组件诊断。</figcaption>
</figure>

边界：指标一般定义、评估理论、统计推断与基准生命周期属于 [检索与 RAG 评估（评估域）](topic:ev.eval.rag)、[统计显著性与不确定性](topic:ev.eval.stats) 与 [评估理论、指标与基准设计](topic:ev.eval.theory)；检索器、索引、混合召回、重排、图与多模态机制属于 [信息检索与 RAG](branch:app.rag) 其他主题；引用、验证与冲突裁决属于 [证据核验、引用与幻觉](topic:app.rag.grounded)；缓存、权限与索引生命周期属于 [生产化与治理](topic:app.rag.production)。本主题只处理 RAG 评估口径、诊断、基准使用、评测集与在线闭环。

## 在技术演进主线中的位置

RAG 评估沿着三条线叠加：**IR 指标传统**——从 TREC 式相关判断、recall/MRR/nDCG 到 BEIR（[BEIR](source:beir-2021)，同行评议，NeurIPS 2021）的异构零样本检索；**生成质量与自动裁判**——[RAGAS](source:ragas-2023)（同行评议，EACL 2024 Demo）把忠实度、答案相关与上下文指标变成可计算流程，[ARES](source:ares-2023)（同行评议，NAACL 2024）用轻量裁判、少量人工标注与置信区间提高可比较性；**端到端基准与细粒度诊断**——[RGB](source:rgb-2023)（同行评议，AAAI 2024）测试噪声、拒答、信息整合与反事实鲁棒，[RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）与 [RAGTruth](source:ragtruth-2024)（同行评议，ACL 2024）把错误拆到声明与词级，2024 年后的 [eRAG](source:erag-2024)（同行评议，SIGIR 2024）与 [BRIGHT](source:bright-2024)（同行评议，ICLR 2025 Spotlight）进一步把检索质量与下游效用、推理密集型相关性联系起来。

落地层面，[CRUD-RAG](source:crud-rag-2024)（ACM TOIS 2025）补中文，[CRAG Benchmark](source:crag-benchmark-2024)（NeurIPS 2024 D&B）整合多领域问答，[MultiHop-RAG](source:multihop-rag-2024)（COLM 2024）面向新闻多跳；[TREC 2024 RAG Track](source:trec-rag)（评测项目，2024）提供共享语料、查询与评测流程，[Ragas 文档](source:ragas-docs)（官方文档，2025）覆盖指标与测试集生成；[企业 RAG 失败分析](source:rag-enterprises-2024)（预印本，2024）从安全、准确性、扩展与集成等障碍讨论企业落地。完整演进见 [信息检索与 RAG 演进主线](story:app.rag)。

## 先修、关联与岗位路线

硬先修是 [RAG 架构演进](topic:app.rag.arch)；建议先学 [信息检索基础](topic:app.rag.ir)、[稠密检索与表示](topic:app.rag.dense)、[文档解析、分块与索引](topic:app.rag.index) 与 [重排与学习排序](topic:app.rag.rerank) 以理解被评估对象。软关联：[检索与 RAG 评估（评估域）](topic:ev.eval.rag)、[LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)、[应用评估与质量门禁](topic:app.product.eval)、[统计显著性与不确定性](topic:ev.eval.stats) 与 [证据核验、引用与幻觉](topic:app.rag.grounded)。

岗位对应 [RAG 与搜索算法工程师](path:rag-search)、[LLM 应用工程师](path:llm-app) 与 [Agent 应用工程师](path:agent-app)；方向导航见 [信息检索与 RAG](branch:app.rag)。组件实现与优化留在 [RAG 架构演进](topic:app.rag.arch)、[混合检索与查询理解](topic:app.rag.hybrid)、[重排与学习排序](topic:app.rag.rerank) 与 [生产化与治理](topic:app.rag.production)。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1 → 2 → 3 → 4 顺序，每单元至少手算一个例子：retrieval 的 Recall@k/MRR/nDCG 与 eRAG 聚合、generation 的声明级 P/R/F1 与 context precision、e2e 的拒答/整体成功率与证据状态分解、rubric 的分层重加权、rubric 权重与 κ/置信区间。

**路线 B（线上诊断）**：回答错了先查证据状态与检索指标，再查生成声明支持与利用率，最后用端到端基准确认；遇到“离线涨、线上跌”回到采样层、权限/时效切片与评测器配置；任何结论都带上 $k$、语料快照、模型与裁判版本。

**路线 C（研究/体系）**：精读 RAGAS/ARES/RAGChecker/RAGTruth 与 eRAG、BRIGHT、CRAG、MultiHop-RAG、RGB、RAGBench 等来源，核对数据、模型、提示、裁判与指标定义；把“指标分数”“组件归因”“用户任务成功”分成三层证据，不把单一论文最佳结果或单一基准当普遍规律。

可观察成果：① 给定一组查询、语料与标签，能独立复算 retrieval/generation/e2e 的核心指标并解释分母；② 给定一个低分或线上事故，能按证据状态与组件指标定位最可能的瓶颈并设计下一步实验；③ 能设计含长尾、无答案、权限/时效分层的评测集、rubric、CI 门禁与在线校准闭环；④ 能识别“高召回等于高生成收益”“LLM 裁判即客观真值”“端到端总分可跨基准横比”“加权高分掩盖关键失败”等误区。

## 研究前沿与开放问题

2024–2026 的进展集中在四个方向。**细粒度诊断与效用对齐**：[eRAG](source:erag-2024)（SIGIR 2024）把下游效用引入检索评分，[RAGChecker](source:ragchecker-2024)（NeurIPS 2024）与 [RAGTruth](source:ragtruth-2024)（ACL 2024）分别提供声明级诊断与词级幻觉语料；争议在效用与特定生成器绑定、声明分解与裁判成本。**推理密集型与多维基准**：[BRIGHT](source:bright-2024)（ICLR 2025 Spotlight）显示需要推理判断相关性的任务仍是弱点；[RGB](source:rgb-2023)（AAAI 2024）、[CRAG](source:crag-benchmark-2024)、[MultiHop-RAG](source:multihop-rag-2024)（COLM 2024）、[CRUD-RAG](source:crud-rag-2024) 与 [RAGBench](source:ragbench-2024)（预印本，2024）覆盖噪声、拒答、多跳、中文、综合问答与可解释标签，但静态快照、构念覆盖与评测器差异使跨基准比较仍需谨慎。**工程化与在线校准**：[TREC 2024 RAG Track](source:trec-rag) 推动共享语料与评测流程，[Ragas 文档](source:ragas-docs) 覆盖指标与测试集生成；[企业 RAG 失败分析](source:rag-enterprises-2024)（预印本，2024）提醒安全、准确性、扩展与集成等非模型障碍。**裁判可靠性**：[ARES](source:ares-2023)（NAACL 2024）用人工校准与置信区间改善自动评估，但位置/长度/风格偏置、跨版本可比性与多语言迁移仍开放，详见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

开放问题还包括：推理密集型检索与生成失败的联合归因、动态/时效语料上的持续评估、多模态与 Agentic RAG 的端到端指标、权限感知与隐私保护评测、成本/延迟约束下的任务成功，以及合成评测集偏差、评测集污染、离线—在线长期校准与统计功效；相关方法见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)、[统计显著性与不确定性](topic:ev.eval.stats) 与 [应用评估与质量门禁](topic:app.product.eval)。

## 单元阅读顺序与检查方式

1. [检索指标：hit@k、recall 与 nDCG](unit:app.rag.eval.retrieval)：复算 hit@k、recall@k、MRR、DCG/IDCG/nDCG 与 eRAG 聚合，解释标签来源、缺失与 BRIGHT/eRAG 所指出的高召回不等价于高生成收益。
2. [忠实度、答案相关与上下文利用](unit:app.rag.eval.generation)：手算小声明集的 faithfulness、claim P/R/F1、context precision/recall/utilization，比较 RAGAS/ARES/RAGChecker/RAGTruth 并设计裁判偏置控制。
3. [端到端评估与基准集](unit:app.rag.eval.e2e)：手算拒答/整体成功率与证据状态分解，说明 RGB 四类测试、CRUD-RAG/CRAG/MultiHop-RAG/RAGBench 的覆盖与报告清单。
4. [评测集构建与在线度量](unit:app.rag.eval.rubric)：手算分层重加权、Cohen's kappa、rubric 权重与样本量/置信区间，设计 CI 门禁、在线指标与离线—在线校准闭环。
5. [在线搜索评估：A/B、Interleaving 与长期效应](unit:app.rag.eval.online)：手算任务成功率样本量/时长与聚类影响，比较 A/B、Interleaving、switchback，设计预注册、护栏与长期 holdout。

检查方式：给定一组评测结果或一次线上事故，能否在十分钟内写出关键公式与分母，判断瓶颈在检索、生成、评测器还是数据/权限，并给出最小下一步实验？能否解释“召回很高但答错”“同一总分两种瓶颈”“离线涨分线上投诉”“加权分高但不应发布”等现象？完成标准是能独立复算各单元手算示例、说清前提与失效边界，并报告语料、模型、提示、裁判、样本与在线实验配置。
