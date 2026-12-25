---
uid: ev.res.integrity
kind: topic
title: 元科学、泄漏与科研诚信
description: 从数据泄漏与基准污染、可疑研究实践与发表偏倚、论文工厂与引用幻觉，到同行评审危机与 LLM 辅助审稿，建立科研证据完整性的分类、量化、审计与治理框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

教学构造的 60.4% 分数，在不同划分、调参记录与语料审计下可能意味着不同的能力；同一个显著比较，若从数十个分析、种子与子组中挑出，可能只是「分叉小径」上恰好拍照的一条；同一篇排版精良的综述可能引用不存在的文献；同一场会议在投稿增长 20%、回应率下降时，评审质量与公平性都会承压。科研产出也取决于**激励结构、发表筛选与评审制度**。本主题关心**如何判断并维护证据完整性**：测量、选择、产出与把关是否失真。核心张力是**发表速度、开放性与证据完整性**的权衡。

学完本主题应能：

1. 区分数据泄漏、可疑研究实践、学术不端与评审失灵，指出各自作用的层级。
2. 读懂并设计泄漏审计、多宇宙/规格曲线、Egger/trim-and-fill、引用核验与 LLM 审稿评估，说明各指标的分母、假设与失效条件。
3. 在给定数据来源、划分、分析空间、引用清单、评审方案与模型配置时复算关键量，并判断外推边界。
4. 把研究诚信作为独立维度纳入自动科研系统评估，写出披露、保密与责任规范。

## 知识树：四个单元的分工

四个单元按「测量—分析—产出—把关」排列：测量层的泄漏会放大分析层的选择偏差，产出层的问题污染评审输入，评审失灵又降低泄漏与不端被发现的概率。

| 单元 | 核心问题 | 关键工具与边界 |
| --- | --- | --- |
| [数据泄漏、基准污染与检测](unit:ev.res.integrity.leakage) | 分数被划分、时间、特征或语料污染抬高？ | 混合账本、检测器 PPV、canary、切分、REFORMS 审计；生命周期归 `ev.eval.theory` |
| [可疑研究实践、选择性报告与发表偏倚](unit:ev.res.integrity.qrp) | 分析选择与发表筛选如何让效应偏大？ | FWER/BH、截断正态、规格曲线、Egger、trim-and-fill；检验数学归 `ev.res.stats` |
| [论文工厂、引用幻觉与撤稿](unit:ev.res.integrity.misconduct) | 批量造假与虚假引用如何识别与纠正？ | 存在性/支持性指标、PPV、模板相似度、引用回溯、撤稿链；署名归 `ev.res.ethics` |
| [同行评审危机与 LLM 辅助审稿](unit:ev.res.integrity.peerreview) | 评审为何超载、不一致，LLM 边界在哪？ | 评审负荷、κ/PPV、可靠性 vs 效度、盲化/重复、保密与注入；一致性归 `ev.eval.human` |

<figure class="theory-figure">
<svg viewBox="0 0 720 46" role="img" aria-labelledby="im-title im-desc" xmlns="http://www.w3.org/2000/svg">
<title id="im-title">科研证据完整性的四层结构</title>
<desc id="im-desc">从左到右依次是泄漏与污染、选择与发表偏倚、论文工厂与引用幻觉、同行评审与 LLM 辅助审稿；虚线表示评审与纠错反馈。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="4" width="164" height="30" rx="5" fill="#eef6f4" stroke="#057465"/><text x="14" y="23">1 泄漏与基准污染</text>
<rect x="188" y="4" width="164" height="30" rx="5" fill="#f6f8fb" stroke="#4a63a8"/><text x="198" y="23">2 选择与发表偏倚</text>
<rect x="372" y="4" width="164" height="30" rx="5" fill="#fff7ea" stroke="#b57b22"/><text x="382" y="23">3 工厂与引用幻觉</text>
<rect x="556" y="4" width="160" height="30" rx="5" fill="#f3f0fa" stroke="#5b4b9a"/><text x="566" y="23">4 评审与 LLM 审稿</text>
<text x="170" y="23">→</text><text x="354" y="23">→</text><text x="538" y="23">→</text>
<path d="M640 36 C520 44,200 44,90 36" fill="none" stroke="#8aa0b3" stroke-dasharray="4 4"/>
</g>
</svg>
<figcaption>图 1：四个单元从测量、分析、产出到把关依次展开，虚线表示评审与纠错反馈回路。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [科学研究方法演进主线](story:ev.res) 中，本主题处于「可复现性与证据整合」之后的制度与诚信阶段。Kapoor 与 Narayanan（[Leakage and the Reproducibility Crisis](source:kapoor-2023-leakage)，同行评议期刊，Patterns 2023）把数据泄漏系统化为 ML 复现危机的主要来源；REFORMS（[REFORMS](source:reforms-2024)，同行评议期刊，Science Advances 2024）提供报告清单；污染分类学（[污染分类学](source:contamination-taxonomy-2024)，同行评议研讨会，ACL 2024 CONDA）与 2025 综述（[污染综述](source:contamination-survey-2025)，预印本，2025-02）扩展到 LLM 全生命周期；多宇宙分析（[多宇宙分析](source:multiverse-analysis-2024)，同行评议会议，FAccT 2024）与评估功效（[Evaluation Power](source:evaluation-power-2026)，预印本，2026-12）重估选择偏差。

2024–2026 年继续推向产出与评审：幻觉引用仍能通过顶级会议评审（[Phantom References](source:phantom-references-2026)，预印本，2026-07），论文工厂进入会议论文集（[Opening Pandora's box](source:paper-mills-conference-2026)，预印本，2026-04），LLM 评审风险受到实证分析（[LLM 评审风险](source:llm-peer-review-risks-2024)，预印本，2024-12；[LLM 在学术写作与评审中的渗透](source:llm-scholarly-peer-review-2025)，预印本，2025-02），IntegrityBench（[IntegrityBench](source:integritybench-2026)，同行评议会议，NeurIPS 2026 Main）把研究诚信做成独立评估维度。期刊/会议与预印本证据强度不齐，新结论多待复核。

## 先修、关联与岗位路线

硬先修是 [研究问题、假设与可证伪性](topic:ev.res.method) 与 [文献阅读、综述与证据分级](topic:ev.res.literature)。相关边界：[可复现性与实验管理](topic:ev.res.repro) 讲种子/配置/环境；[论文、模型卡、数据卡与开源](topic:ev.res.artifact) 讲产出披露；[研究伦理、许可与审稿](topic:ev.res.ethics) 讲受试者、许可、署名/COI；[AI 驱动的科研自动化与自动发现](topic:ev.res.automation) 讲研究代理与验证；[统计推断与效应量](topic:ev.res.stats) 讲检验与多重比较。跨领域见 [评估理论](topic:ev.eval.theory) 与 [动态评估](topic:ev.eval.dynamic)。

本主题服务三条岗位路线：[大模型算法研究员](path:researcher) 避免泄漏、选择性报告与不可核验引用；[AI 评估与安全工程师](path:eval-safety) 做污染审计与评审评估；[对齐与可解释性研究员](path:alignment-research) 把可信度与责任链设计进系统。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4 建立「测量—分析—产出—把关」的证据链。**路线 B（问题切入）**：分数异常偏高查 [泄漏与污染](unit:ev.res.integrity.leakage)；只在某些种子/子组显著查 [选择与发表偏倚](unit:ev.res.integrity.qrp)；引用查不到或疑似批量投稿查 [论文工厂与引用幻觉](unit:ev.res.integrity.misconduct)；评审质量波动与 LLM 参与查 [同行评审与 LLM 辅助审稿](unit:ev.res.integrity.peerreview)。**路线 C（审计复算）**：手算膨胀、PPV、规格曲线/BH、Egger/trim-and-fill、κ/样本量并写下失效条件。

可观察成果：① 写泄漏审计与 REFORMS 报告；② 识别 QRP 并设计预注册与多宇宙分析；③ 核验引用、处理论文工厂线索、区分 AI 辅助与伪造；④ 设计 LLM 审稿评估并量化 κ/PPV、写披露与责任规则。

## 研究前沿与开放问题

前沿有四条主线。**泄漏与污染**：从 ML 扩展到 LLM，动态/私有基准降低暴露，但低流行率假阳性、去污染归因与可比性仍有争议。**选择与稳健性**：多宇宙/规格曲线显式化分析自由，但空间界定带主观性；Egger 与 trim-and-fill 在少数研究的 AI 评估中不稳定。**产出诚信**：相关实证多为预印本，IntegrityBench 提供可测构念，但外推待验证。**评审制度**：LLM 辅助评审风险较清晰，但缺少随机对照评估，允许/禁止与激励改革无共识。

开放问题：能否建立不依赖训练语料访问的分层审计标准？如何为 LLM 引用的主张建立可追溯原文的责任链？如何设计有可核对效度的诚信/评审基准？如何在高产出下保护预注册与负结果？撤稿如何跨平台实时传播？评审劳动如何计入职业评价？2026 年仍无统一答案。

## 单元阅读顺序与检查方式

建议按 1→2→3→4 阅读，并在每单元完成手算与自测：

1. [数据泄漏、基准污染与检测](unit:ev.res.integrity.leakage)：五类泄漏与检测证据链，复算混合账本、检测器 PPV、canary 区间，写 REFORMS 审计。
2. [可疑研究实践、选择性报告与发表偏倚](unit:ev.res.integrity.qrp)：HARKing/p-hacking/选择性报告/文件抽屉，复算 FWER、BH、选择膨胀、规格曲线、Egger 与 trim-and-fill。
3. [论文工厂、引用幻觉与撤稿](unit:ev.res.integrity.misconduct)：论文工厂、引用幻觉/错配、AI 辅助与伪造边界，复算存在性/支持性指标、PPV、模板相似度。
4. [同行评审危机与 LLM 辅助审稿](unit:ev.res.integrity.peerreview)：评审负荷、模式偏差、LLM 边界与风险，复算负荷、κ/PPV、人类基线与样本量。

检查标准是「给定配置能否复算、能否说出失效条件」：给定划分与污染比例算膨胀与区间；给定分析空间与 p 值识别选择并校正；给定引用清单区分未解析、错配与不存在；给定评审数据算 κ/PPV 并解释高一致不等于高效度。跨主题问题转交 [可复现性与实验管理](topic:ev.res.repro)、[研究伦理、许可与审稿](topic:ev.res.ethics) 与 [统计推断与效应量](topic:ev.res.stats)。
