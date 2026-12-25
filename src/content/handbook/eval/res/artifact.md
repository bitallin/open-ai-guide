---
uid: ev.res.artifact
kind: topic
title: 论文、模型卡、数据卡与开源
description: 研究产出不仅是分数，还包括可审计、可复用的论文、模型卡、数据卡、系统卡与开源资产；本主题讲清透明披露如何支持下游适用性判断与复现，同时控制隐私、安全、版权与双重用途风险。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

论文、模型卡、数据卡与「开源」仓库常被视为分数之外的附属品，直到复现失败、下游误用、数据含 PII/侵权或权重被微调绕过安全措施。可累积的科学资产必须让**声明可核对**（设置、失败运行、成本、偏离）、**适用性可判断**（用途、分群、校准、版本）、**来源可追溯**（动机、构成、同意、许可、去重、污染）与**发布边界明确**（各资产许可、在什么风险下公开或受控）。

核心张力是**透明披露 vs 隐私、安全、版权与商业约束**：卡片不替代红队，数据卡不授予权利，开源也非零风险。学完应能：

1. 按证据包写论文与清单自查，说明数据/模型/解码/成本/失败运行/AI 使用与预注册偏离。
2. 写出带用途、分群、校准、偏差、局限与版本绑定的模型卡/系统卡，说明其与安全评估分工。
3. 用 Datasheets 记录数据生命周期，抽样量化许可、去重、污染与 PII 残留，设计召回/退役。
4. 为资产分别选许可，评估双重用途与供应链风险，选择开放/受控/延迟发布并做版本审计。

## 知识树：四个单元的分工与单元地图

四个单元按「**报告→使用说明→数据来源→发布边界**」排列：前者承诺由后者证据支撑，后者许可/风险又回改前者披露。

| 顺序 | 单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [论文结构与可审计报告](unit:ev.res.artifact.paper) | 论文如何让每条声明可追溯并被复算？ | 证据包结构、NeurIPS 清单与 REFORMS 自查、审计抽样、选择性报告与失败运行 |
| 2 | [模型卡：用途、性能、偏差与局限](unit:ev.res.artifact.model) | 下游如何判断模型对目标人群是否适用？ | 用途/越界、分群与校准、区间、版本绑定、系统卡与 EU 透明文档 |
| 3 | [数据卡与数据集文档](unit:ev.res.artifact.data) | 数据的来历、权利、质量与生命周期如何记录？ | Datasheets 七区块、许可/同意/PII 抽样、去重与污染校正、召回/退役、DCLM/USCO/EU 数据治理 |
| 4 | [开源许可、发布策略与供应链](unit:ev.res.artifact.open) | 哪些资产以什么许可、对谁开放、如何验证依赖？ | 许可矩阵、开放度分级、受控/延迟发布、SBOM/锁定/签名、版权与监管边界 |

<figure class="theory-figure">
<svg viewBox="0 0 860 150" role="img" aria-labelledby="art-t art-d" xmlns="http://www.w3.org/2000/svg">
<title id="art-t">四单元地图</title>
<desc id="art-d">论文报告、模型卡、数据卡、开源发布依次相连，审计与许可反馈回到文档。</desc>
<g font-family="sans-serif" font-size="13" fill="#1e293b">
<rect x="10" y="20" width="190" height="56" rx="8" fill="#eef2ff" stroke="#4f46e5"/><text x="105" y="53" text-anchor="middle">1 论文报告</text>
<rect x="220" y="20" width="190" height="56" rx="8" fill="#ecfeff" stroke="#0891b2"/><text x="315" y="53" text-anchor="middle">2 模型卡</text>
<rect x="430" y="20" width="190" height="56" rx="8" fill="#f0fdf4" stroke="#16a34a"/><text x="525" y="53" text-anchor="middle">3 数据卡</text>
<rect x="640" y="20" width="210" height="56" rx="8" fill="#fff7ed" stroke="#ea580c"/><text x="745" y="53" text-anchor="middle">4 开源与供应链</text>
<rect x="220" y="112" width="410" height="30" rx="8" fill="#f8fafc" stroke="#64748b" stroke-dasharray="6 4"/><text x="425" y="132" text-anchor="middle">审计、复现与许可反馈</text>
<g stroke="#475569" stroke-width="2"><line x1="200" y1="48" x2="216" y2="48"/><line x1="410" y1="48" x2="426" y2="48"/><line x1="620" y1="48" x2="636" y2="48"/></g>
<path d="M 745 76 L 745 127 L 630 127" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>
<path d="M 220 127 L 105 127 L 105 76" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>
</g></svg>
<figcaption>图：四个单元从论文报告、模型卡、数据卡到开源发布依次递进，审计与许可反馈回到文档版本。</figcaption>
</figure>

边界上，本主题只讨论**产出文档与发布资产**：实验统计归 [研究问题、假设与可证伪性](topic:ev.res.method)、[统计推断与效应量](topic:ev.res.stats)；复现工程归 [可复现性与实验管理](topic:ev.res.repro)；泄漏与科研诚信归 [元科学、泄漏与科研诚信](topic:ev.res.integrity)；伦理审查归 [研究伦理、许可与审稿](topic:ev.res.ethics)；系统卡作为发布文档的结构、分群/校准与版本绑定属于本主题，系统卡中的安全/红队评估与分级披露细节归 [防御、红队与系统卡](topic:ev.safe.defense)；训练披露见 [预训练技术报告](topic:core.pretrain.reports)。

## 在技术演进主线中的位置

在 [科学研究方法与实验理论演进主线](story:ev.res) 中，本主题位于「从结果报告走向可审计资产」的阶段：

- **瓶颈**：复现危机暴露代码/数据缺失、种子与配置未记录；p-hacking、HARKing 与只报最佳结果让数字难以累积，文档缺位使下游无法判断适用性。
- **突破**：NeurIPS 论文清单（[NeurIPS Paper Checklist](source:neurips-paper-checklist)，会议文档，2024）、REFORMS（[REFORMS](source:reforms-2024)，同行评议期刊 2024；arXiv 2023）、模型卡（[Model Cards](source:modelcards-2018)，同行评议，2019）与数据卡（[Datasheets](source:datasheets-2018)，同行评议，2021）把用途、性能、偏差、许可与版本写入标准文档。
- **主流**：论文附清单/复现包与 AI 声明，模型附模型卡/系统卡（[GPT-4o System Card](source:gpt4o-2024)，技术报告，2024），数据附来源/许可记录；执行质量与卡片阅读率仍参差。
- **前沿**：模型开放度分级（[Model Openness Framework](source:model-openness-2024)，预印本 2024）、受控数据配方（[DataComp-LM](source:dclm-2024)，同行评议会议，NeurIPS 2024 Datasets and Benchmarks Track Poster；arXiv 2024）、训练数据版权与合规（[USCO 报告](source:usco-ai-copyright-2025)，官方报告 2025；[EU AI Act](source:eu-ai-act-2024)，欧盟法规 2024）、AI co-scientist 诚信评估（[IntegrityBench](source:integritybench-2026)，同行评议，NeurIPS 2026 Main）推动「文档—许可—风险—审计」一体化。

## 先修、关联主题与岗位路径

**硬先修**：[研究问题、假设与可证伪性](topic:ev.res.method)（可检验预测与预注册）与 [可复现性与实验管理](topic:ev.res.repro)（种子、配置、版本与追踪）；否则清单只会变成无证据勾选。关联 [研究伦理、许可与审稿](topic:ev.res.ethics)（同意、版权、署名与审稿责任）、[元科学、泄漏与科研诚信](topic:ev.res.integrity)（污染、选择报告与评审）、[防御、红队与系统卡](topic:ev.safe.defense)（安全评估边界）与 [预训练技术报告](topic:core.pretrain.reports)（训练披露实践）。

**岗位路径**：[大模型数据工程师](path:data) 核心阶段（清洗、去重、隐私与合规）、[大模型算法研究员](path:researcher) 进阶（科学产出与伦理）、[AI 评估与安全工程师](path:eval-safety) 进阶（研究质量与证据）。

## 学习路线与学习成果

推荐 **1→2→3→4**：先把声明做成可审计证据包，再组织成面向使用的模型卡，追溯上游数据与合规，最后处理许可、发布与供应链；发布中发现的版权/隐私/安全约束回改前三份文档。

完成后应具备四条可观察能力：① 按清单/REFORMS 写并抽查论文披露，复算审计样本量与选择性报告风险；② 写分群、校准与版本绑定的模型卡，解释 Simpson 式反转；③ 写 Datasheets 并算污染/去重/PII 区间、设计召回/退役；④ 拆解许可、算供应链与开放度权衡、选择发布模式。

## 研究前沿与开放问题

2024–2026 的进展集中在「文档制度化、开放分级化、合规化与可审计化」：REFORMS 把 ML 科学报告规范同行评议化（期刊 2024）；模型开放度框架把「开放」拆成组件与许可级别（预印本 2024）；GPT-4o 系统卡扩展到多模态但仍有未公开细节（技术报告 2024）；DCLM 用受控数据配方让数据选择可比较（同行评议会议，NeurIPS 2024 Datasets and Benchmarks Track Poster）；USCO 报告与 EU AI Act 把训练数据版权、版权政策与数据治理纳入发布边界（官方报告 2025/法规 2024）；IntegrityBench 把研究诚信列为 LLM co-scientist 能力维度（会议 2026）。

开放问题：① 披露颗粒度如何兼顾复现、隐私、商业与安全？② 文档是否真正改变下游选择与风险行为？③ 开放权重、受控访问与延迟发布的阈值与责任如何分配？④ 网页规模许可/同意与版权如何机器可读、可审计？⑤ AI 辅助研究与自动科研的责任如何归属？需区分预印本、同行评议、技术报告与法规，不把单张卡或单篇论文当普适结论。

## 单元阅读顺序与检查方式

顺序读 **1→2→3→4**。检查点：第 1 单元复算 80 篇试点 Wilson 区间、292 篇审计样本、选择性报告假阳性占比与 2.34 个标准误膨胀；第 2 单元从 700/300 分群算总体 85%、差 16.7 个百分点及区间、ECE 3.12 个百分点与 82.4% 组成反转；第 3 单元算 9.76% 去重、10% 污染下干净准确率 82.78% 与 1/2,000 PII 的 Wilson 上界 0.283%；第 4 单元算 120 依赖下 45.2% 风险、强 copyleft 的 [2.3%,10.5%] 区间与 0.80/0.60 开放度评分。边界自检：论文报告停在 1，适用性进 2，上游数据与许可/污染进 3，发布权限与供应链进 4；工程复现回 [可复现性与实验管理](topic:ev.res.repro)，伦理审稿回 [研究伦理、许可与审稿](topic:ev.res.ethics)。
