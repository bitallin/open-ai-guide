---
uid: app.rag.rerank
kind: topic
title: 重排与学习排序
description: 从交叉编码器、学习排序、LLM 列表重排到多阶段管线预算与线上反馈去偏，解释如何用有限算力把候选集精炼为可信证据，并给出可手算的复杂度、延迟、位置偏差与召回边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

首轮混合检索通常返回 top-100 候选，相关段落多在其中却未必排在前 5；直接拼进生成上下文既浪费 token 又引入噪声。重排用联合判断把少数相关候选推到前面，受三约束：单对越精细越贵、候选越多越慢、证据需阈值而非全量拼接。

学完应能：

1. 解释双塔、交叉编码器与后期交互的差异，复算交叉编码器的 FLOPs、延迟与候选数关系。
2. 写出点式、配对与列表式 LTR 目标以及 RankNet、LambdaRank、LambdaMART 的公式与梯度。
3. 说明 RankGPT 滑动窗口、位置偏置、多轮聚合与 Rank-R1 推理式重排的机制和成本边界。
4. 设计召回—粗排—精排—重排—证据选择的级联管线，按预算分配候选数并监控逐阶段指标。
5. 解释点击日志的位置/展示/策略偏差，写出 IPS/无偏 LTR 基本公式并设计去偏与反馈实验。

## 知识树：五个单元的分工

五个单元按“单对模型 → 训练目标 → 生成式重排 → 系统管线 → 反馈偏差与无偏学习”递进，前一单元的输出是后一单元的输入。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [交叉编码器与精细打分](unit:app.rag.rerank.cross) | 联合编码为何更准？代价如何随候选数增长？ | FLOPs、BERT/MonoT5、跨域校准；不展开 LTR 与预算 |
| 2 | [学习排序：点式、配对与列表目标](unit:app.rag.rerank.ltr) | 如何用监督或弱信号学习排序？ | RankNet/LambdaRank/LambdaMART、点击偏差与冷启动 |
| 3 | [LLM 重排与列表式提示](unit:app.rag.rerank.llm) | 如何让 LLM 直接读列表并输出排列？ | RankGPT 滑动窗口、位置偏置、Rank-R1 与成本 |
| 4 | [多阶段检索与重排管线](unit:app.rag.rerank.pipeline) | 如何在延迟与候选预算内组合阶段？ | 级联预算、召回上限、阈值与逐阶段监控 |
| 5 | [排序反馈中的位置偏差、点击模型与无偏学习](unit:app.rag.rerank.bias) | 点击为何有偏？如何用 IPS/点击模型/随机探索做无偏排序？ | 位置/选择/信任偏差、倾向加权方差、随机化与人工锚点、反馈回路 |

<figure class="theory-figure">
<svg viewBox="0 0 720 120" role="img" aria-labelledby="rr-map-title rr-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rr-map-title">重排主题：四单元主线与反馈去偏扩展</title>
<desc id="rr-map-desc">交叉编码器、学习排序、LLM 重排与多阶段管线依次衔接。</desc>
<defs><marker id="rr-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="6" y="30" width="160" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="20" y="62">1 交叉编码器</text>
<rect x="190" y="30" width="160" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="204" y="62">2 学习排序</text>
<rect x="374" y="30" width="160" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="388" y="62">3 LLM 重排</text>
<rect x="558" y="30" width="156" height="56" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/><text x="572" y="62">4 多阶段管线</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#rr-map-arrow)">
<path d="M168 58 H188"/><path d="M352 58 H372"/><path d="M536 58 H556"/>
</g>
</svg>
<figcaption>图 1：四个主线单元从逐对打分递进到训练目标、生成式列表重排与管线预算；第五单元补充线上反馈的位置偏差与无偏学习。</figcaption>
</figure>

边界：首轮召回、查询改写与多路融合属于 [信息检索基础](topic:app.rag.ir)、[稠密检索与表示](topic:app.rag.dense) 与 [混合检索与查询理解](topic:app.rag.hybrid)；ANN 索引属于 [向量索引与近似最近邻](topic:app.rag.ann)；本主题假设候选列表已经产生，只讨论候选之上的精炼、学习与预算。引用、核验与拒答归 [证据核验、引用与幻觉](topic:app.rag.grounded)，评估归 [检索与 RAG 评估](topic:app.rag.eval)，删除、权限与缓存归 [生产化与治理](topic:app.rag.production)。

## 在技术演进主线中的位置

检索从 BM25 与倒排走到稠密、混合召回，再到“召回—重排—证据治理”的分层管线（见 [主线](story:app.rag)）。学习排序的工业基线 [LambdaMART 概览](source:lambdamart-2010)（技术报告，2010）给出配对损失、指标缩放梯度与提升树；[Passage Re-ranking with BERT](source:passage-bert-2019)（预印本，2019）用联合编码对 BM25 候选逐对重排；[MonoT5](source:monot5-2020)（同行评议，EMNLP Findings 2020）以生成 true/false 完成序列到序列重排。

大模型带来生成式列表重排：[RankGPT](source:rankgpt-2023)（同行评议，EMNLP 2023）用滑动窗口让 LLM 输出排列；[重排综述](source:rerank-survey-2025)（预印本综述，2025）梳理启发式到推理式重排的谱系；[Rank-R1](source:rank-r1-2025)（预印本，2025）用强化学习激励推理；[Cohere Rerank 文档](source:cohere-rerank-docs)（官方文档，2025）把交叉编码器重排封装为列表打分接口。完整脉络见 [方向页](branch:app.rag)。

## 先修、关联与岗位路线

硬先修是 [混合检索与查询理解](topic:app.rag.hybrid)（尤其 [多路融合](unit:app.rag.hybrid.fusion)）、[信息检索基础](topic:app.rag.ir) 的 [BM25](unit:app.rag.ir.bm25) 与 [指标](unit:app.rag.ir.eval)，以及 [稠密检索](topic:app.rag.dense) 的 [双塔](unit:app.rag.dense.biencoder) 与 [后期交互](unit:app.rag.dense.colbert)。关联 [RAG 架构演进](topic:app.rag.arch)、[检索与 RAG 评估](topic:app.rag.eval) 与 [证据核验](topic:app.rag.grounded)。岗位对应 **RAG 与搜索算法工程师**（[rag-search](path:rag-search)）与 **LLM 应用工程师**（[llm-app](path:llm-app)）。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，复算 BERT-base 的 100 候选 FLOPs、3 文档 nDCG/LambdaRank 更新、RankGPT 窗口费用与 1,500 ms 预算上限。

**路线 B（线上诊断）**：比较首阶段 Recall@N 与重排条件保留率，定位召回、排序、阈值或生成；延迟看分位，跨域看校准。

**路线 C（研究/架构）**：精读 Passage Re-ranking with BERT、MonoT5、RankGPT、Rank-R1 与重排综述，核对模型、语料与成本口径。

成果：能手算复杂度、梯度与预算；能选型双塔/交叉编码器/LTR/LLM；能设计带阈值、回退和监控的级联；能识别“重排越深越好”“LLM 理由可信”“召回不足靠重排补救”等反例。

## 研究前沿与开放问题

**统一基座与多语言/指令重排**：[Qwen3 Embedding](source:qwen3-embedding-2025)（预印本/技术报告，2025）把嵌入与重排放入同一基座家族，支持多语言与指令，但领域校准、长文档截断与推理成本仍需验证。**推理式重排与 RL**：[Rank-R1](source:rank-r1-2025)（预印本，2025）用强化学习让 LLM 先推理再排序，在复杂相关性上显示潜力；奖励设计、推理忠实度、训练稳定性与延迟仍开放。**系统化评估与选型**：[重排综述](source:rerank-survey-2025)（预印本综述，2025）梳理模型演进，[RAG 最佳实践](source:rag-best-practices-2024)（同行评议，EMNLP 2024）通过组件消融把重排放回完整管线，提醒单组件提升不等于端到端最优。

开放问题：固定预算下候选数、模型规模与 LLM 调用深度如何联合分配；列表长度上限与位置偏置能否稳定消除；重排分数如何跨模型、跨领域校准；推理式重排是否忠实且值得额外 token。

## 单元阅读顺序与检查方式

1. [交叉编码器与精细打分](unit:app.rag.rerank.cross)：复算单对 FLOPs 与 100 候选延迟，解释不可预计算与跨域校准。
2. [学习排序：点式、配对与列表目标](unit:app.rag.rerank.ltr)：写出三类目标与 LambdaRank 梯度，手算 nDCG/ΔNDCG 与 IPS 校正。
3. [LLM 重排与列表式提示](unit:app.rag.rerank.llm)：复算窗口调用与费用，说明位置偏置、聚合、解析失败与推理式重排边界。
4. [多阶段检索与重排管线](unit:app.rag.rerank.pipeline)：按预算拆解阶段、计算召回上限与阈值证据集，设计逐阶段监控。
5. [排序反馈中的位置偏差、点击模型与无偏学习](unit:app.rag.rerank.bias)：手算两位置 IPS 校正与权重方差，比较 PBM/级联/随机交换，设计日志字段、去偏训练与反馈回路监控。

检查方式：给定查询集、首阶段 Recall@100、延迟与模型配置，能否在十分钟内写出候选上限、重排延迟下界、召回上限与阈值方案？能否解释“Recall@100 很高但答案仍错”“LLM 重排使 p95 超标”“跨域分数偏低”？完成标准是复算手算示例并说清前提。
