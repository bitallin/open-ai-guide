---
uid: ev.res.method
kind: topic
title: 研究问题、假设与可证伪性
description: 从现象收敛为可回答的问题，构造带机制与数值预测的假设和竞争解释，用预注册、主动证伪与多宇宙约束迭代研究，避免常见方法谬误与过度概括。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

「新方法在基准上提高 4 个百分点」缺对象、分布、对照与边界；「50 个 OOD 测试没失败，所以失败率低于 1%」忽略零失败的 95% 上界约 5.8%；「20 个配置里有一个 $p=0.012$」不校正多重比较就可能只是挑选。研究从现象出发，但必须收敛为**有边界、可观测、可被反驳的问题与假设**。

本主题依次处理问题、假设、反驳与迭代管理。

## 知识树与单元分工

五单元按「问题 → 假设 → 反驳 → 实践 → 选题与组合」递进，各单元边界如下。

| 单元 | 核心问题 | 主要产出 |
| --- | --- | --- |
| [从现象到可回答的问题](unit:ev.res.method.question) | 什么才是真实、可检验的缺口？ | 问题六元组、估计量、探索/确认、文献与污染/饱和审计 |
| [假设、竞争解释与可证伪预测](unit:ev.res.method.hypothesis) | 如何把问题写成可反驳假设并区分竞争解释？ | 假设六元组、操作化与信度、功效规划、想法评分门槛 |
| [可证伪性、反例与预注册](unit:ev.res.method.falsify) | 什么观测能反驳？如何固定分析自由度？ | 证伪区域、失败率上界、预注册/注册报告、多宇宙、等效性 |
| [常见方法谬误与迭代研究管理](unit:ev.res.method.practice) | 快速迭代易犯哪些错？如何留下证据链？ | 谬误诊断、重复运行、部署权重、登记/版本/日志/harness/AI 披露 |
| [研究品味、议程设定与项目组合](unit:ev.res.method.agenda) | 有限资源应该投给哪些问题？何时停止？ | 品味评分卡、期望价值/EVSI、等边际组合分配、LLM 辅助选题证据、kill criteria 与治理 |

<figure class="theory-figure">
<svg viewBox="0 0 960 190" role="img" aria-labelledby="method-map-title method-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="method-map-title">研究问题、假设与可证伪性五单元结构</title>
<desc id="method-map-desc">五单元依次为问题、假设、证伪与预注册、谬误与迭代管理、研究品味与议程组合，箭头表示顺序，底部横带是共同证据基线。</desc>
<defs><marker id="method-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="20" y="16" width="160" height="58" rx="9" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="32" y="38" font-weight="700">1 问题</text>
<text x="32" y="58" font-size="10" fill="#586779">对象·指标·边界·审计</text>
<rect x="200" y="16" width="160" height="58" rx="9" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="212" y="38" font-weight="700">2 假设与竞争解释</text>
<text x="212" y="58" font-size="10" fill="#586779">变量·机制·操作化</text>
<rect x="380" y="16" width="170" height="58" rx="9" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="392" y="38" font-weight="700">3 证伪与预注册</text>
<text x="392" y="58" font-size="10" fill="#586779">证伪区域·探针·多宇宙</text>
<rect x="570" y="16" width="170" height="58" rx="9" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="582" y="38" font-weight="700">4 谬误与迭代管理</text>
<text x="582" y="58" font-size="10" fill="#586779">重复运行·登记·披露</text>
<rect x="760" y="16" width="180" height="58" rx="9" fill="#eef2fb" stroke="#3b5bb2" stroke-width="1.5"/>
<text x="772" y="38" font-weight="700">5 品味与议程组合</text>
<text x="772" y="58" font-size="10" fill="#586779">期望价值·EVSI·停止规则</text>
</g>
<g stroke="#586779" stroke-width="1.7" fill="none" marker-end="url(#method-arrow)">
<path d="M180 45 H197"/><path d="M360 45 H377"/><path d="M550 45 H567"/><path d="M740 45 H757"/>
<path d="M845 74 V96 H285 V78"/>
</g>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="20" y="116" width="920" height="58" rx="9" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="34" y="138" font-weight="700">共同证据基线（贯穿 1–5）：污染审计 · 文献定位 · 预注册/登记 · 版本与日志 · harness 与 AI 披露</text>
<text x="34" y="160">边界：统计见 fnd.ml.statistics；对照见 ev.res.experiment；诚信见 ev.res.integrity；自动研究见 ev.res.automation</text>
</g>
</svg>
<figcaption>图 1：五个单元从问题构造、假设与竞争解释，到证伪与预注册、常见谬误与迭代管理，再到研究品味与议程组合；底部横带是贯穿全流程的证据基线。</figcaption>
</figure>

五单元顺序：确认缺口 → 写假设 → 设计反驳 → 嵌入迭代管理 → 配置议程与组合。先修是 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 在技术演进主线中的位置

演进见 [科研方法演进主线](story:ev.res)。早期 ML/NLP 常以单数据集、单次运行与弱基线宣称进步；随后引入 bootstrap 区间、显著性检验与可复现性清单（[NeurIPS 2020 ML Reproducibility Checklist](source:ml-repro-checklist)，会议清单，2020）。Nature 调查显示复现失败普遍（[1,500 scientists lift the lid on reproducibility](source:nature-repro-2016)，期刊调查，2016，非同行评议研究）；Kapoor 与 Narayanan 系统整理数据泄漏与复现危机（[Leakage and the Reproducibility Crisis](source:kapoor-2023-leakage)，同行评议期刊，Patterns 2023），LLM 污染则在预训练阶段分为数据集级（selection/distribution，含逐字重合）与实例级变换（masking/noising/augmenting 等），并需区分语言理解、先验任务理解与转导学习等非污染现象（[A Taxonomy for Data Contamination](source:contamination-taxonomy-2024)，ACL 2024 CONDA 研讨会，同行评议研讨会论文）。

2024–2026 年反思推进到假设与选择如何产生：REFORMS 规范研究问题、数据与泄漏报告（[REFORMS](source:reforms-2024)，同行评议期刊，Science Advances 2024）；多宇宙分析显式展示设计决策的影响（[One Model Many Scores](source:multiverse-analysis-2024)，FAccT 2024，同行评议会议）；评估功效区分展示与比较（[Evaluation Power](source:evaluation-power-2026)，预印本，2026-12）；AI 生成想法（[ResearchAgent](source:researchagent-2024)，NAACL 2025，同行评议会议；[AI Idea Bench 2025](source:ai-idea-bench-2025)，预印本，2025-04）、harness 披露（[Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)，预印本，2026-05）与科研诚信基准（[IntegrityBench](source:integritybench-2026)，NeurIPS 2026 Main，同行评议会议）把责任纳入流程。

## 先修、关联与岗位路线

硬先修是 [模型评估与统计推断](topic:fnd.ml.statistics)；数学推导在其内。关联主题有 [对照实验、消融与混杂](topic:ev.res.experiment)、[统计推断与效应量](topic:ev.res.stats)、[文献阅读、综述与证据分级](topic:ev.res.literature)、[评估理论、指标与基准设计](topic:ev.eval.theory) 与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)。本主题不展开实验设计与污染检测。

岗位路径：本主题是 [大模型算法研究员](path:researcher) 的科学方法核心，也是 [AI 评估与安全工程师](path:eval-safety) 的研究质量基础与 [对齐与可解释性研究员](path:alignment-research) 的科学方法模块。

## 学习路线与学习成果

按 [问题](unit:ev.res.method.question) → [假设](unit:ev.res.method.hypothesis) → [证伪与预注册](unit:ev.res.method.falsify) → [谬误与迭代管理](unit:ev.res.method.practice) → [研究品味、议程设定与项目组合](unit:ev.res.method.agenda) 顺序阅读；只关心诊断可先读第 4 单元谬误总表。学完应能：① 写出问题规格并识别污染/饱和伪影；② 写出两条竞争假设及不同预测与先验样本量；③ 定义证伪区域与探针、解释失败率上界与不显著区间；④ 用登记、多宇宙与日志保存自由度；⑤ 划分 AI 辅助研究的人机责任。

## 研究前沿与开放问题

- **AI 生成研究想法**：ResearchAgent 以文献迭代生成想法（同行评议会议，NAACL 2025），AI Idea Bench 2025 将其基准化（预印本，2025-04）。争议是新颖性、可检验性与文献依据能否可靠评分。
- **预注册与快速迭代**：REFORMS（同行评议期刊，Science Advances 2024）与多宇宙分析（同行评议会议，FAccT 2024）提供报告与显式化选择工具，但登记/注册报告/多宇宙如何组合审计尚无标准；评估功效研究把展示/比较两类评估数据的失真与样本复杂度形式化，指出比较在若干条件下更样本高效且相对效率随任务与裁判变化（预印本，2026-12）。
- **反例与污染**：泄漏/污染分类（同行评议期刊，Patterns 2023；ACL 2024 研讨会）把「先审计再定缺口」推到前沿；动态基准、检测器假阳性与指标选择仍开放。
- **自动研究与责任**：harness 披露提案（预印本，2026-05）与 IntegrityBench（NeurIPS 2026 Main，同行评议会议）把可复现与诚信作为独立维度。

## 单元阅读顺序与检查方式

按 1→2→3→4→5 顺序读；每单元末尾「覆盖检查与边界」说明与实验、统计、诚信、自动化与伦理主题的分工。每读完一单元做三项检查：复算一个手算示例（污染调整、功效、FWER/探针上界、种子方差或部署权重）；指出至少一个结论的成立条件与反例；说明它对应哪个可观察判据或记录字段。
