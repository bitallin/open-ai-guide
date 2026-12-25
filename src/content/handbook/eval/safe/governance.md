---
uid: ev.safe.governance
kind: topic
title: 治理、法规与标准
description: 从 NIST AI RMF 与生成式 AI Profile、欧盟 AI Act、ISO/IEC 42001、OWASP LLM Top 10 到前沿安全框架与审计，系统理解 AI 风险如何被制度化、验证与问责，并学会区分合规证据与真实技术安全证据。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

当模型从实验室进入产品、供应链与公共决策，风险问题就不再只是“模型会不会答错”，而是：谁有权定义可接受风险？谁保存控制有效的证据？能力越界时谁能让发布停下？监管者、客户与公众又如何验证声明不是自我描述？治理把风险管理、评估与责任制度化：既有自愿框架与共识清单（NIST AI RMF、NIST AI 600-1、ISO/IEC 42001、OWASP LLM Top 10），也有具法律约束力的欧盟 AI Act，还有前沿实验室的安全框架/责任扩展政策、国际承诺、第三方评估与事件披露。多套制度并存，使组织常陷入“文件很多、证据很薄、技术安全与合规语言各说各话”的困境。

本模块的核心问题是：如何把治理文本转成可执行、可审计、技术上可检验的流程与证据，同时不被“合规=安全”或“框架=法律”的错觉误导。学完本主题，你应能：

1. 把 NIST AI RMF/600-1、欧盟 AI Act、ISO/IEC 42001 与 OWASP/ATLAS 映射到模型生命周期、角色责任与证据对象。
2. 区分法律义务、自愿标准、管理体系认证与技术安全证据，指出各自能证明什么、不能证明什么。
3. 推导并复算风险容忍度与残余风险、内部审核抽样、护栏误报基率、阈值测量误差、累计部署风险与框架映射覆盖等口径。
4. 比较前沿安全框架、第三方评估、外部审计与事件披露的效度条件，并分析开源与双重用途研究的差异化治理和开放问题。

## 知识树与单元分工

五个单元不是并列的框架摘要，而是“风险语言 → 法律义务 → 管理体系 → 应用控制 → 前沿制度”的递进与反馈闭环。下图给出治理的层次结构与证据流向；表 1 说明各单元回答什么、彼此如何划界。

<figure class="theory-figure">
<svg viewBox="0 0 880 430" role="img" aria-labelledby="gov-title gov-desc" xmlns="http://www.w3.org/2000/svg">
<title id="gov-title">AI 治理的分层结构与证据闭环</title>
<desc id="gov-desc">自上而下四层：法律与监管、标准与框架、应用与对抗基线、组织运行与证据。层间箭头表示义务映射、证据生成与复核反馈，形成从法定要求到技术证据再到改进的闭环。</desc>
<defs><marker id="gov-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="14" fill="#152234">
<rect x="50" y="18" width="780" height="64" rx="10" fill="#e6f0f7" stroke="#2f6f8f" stroke-width="1.5"/>
<text x="440" y="44" text-anchor="middle" font-weight="600">法律与监管：EU AI Act、GPAI 行为准则</text>
<text x="440" y="64" text-anchor="middle" font-size="12">强制义务 · 风险分级 · 合格评定 · 罚则与时间表</text>
<rect x="50" y="106" width="780" height="64" rx="10" fill="#eaf4ee" stroke="#2f7a52" stroke-width="1.5"/>
<text x="440" y="132" text-anchor="middle" font-weight="600">标准与框架：NIST AI RMF / 600-1 / 800-1、ISO/IEC 42001、CAISSI</text>
<text x="440" y="152" text-anchor="middle" font-size="12">自愿框架 · 管理体系 · 能力评估与标准建设</text>
<rect x="50" y="194" width="780" height="64" rx="10" fill="#f6f1e4" stroke="#9a742a" stroke-width="1.5"/>
<text x="440" y="220" text-anchor="middle" font-weight="600">应用与对抗基线：OWASP LLM Top 10、MITRE ATLAS</text>
<text x="440" y="240" text-anchor="middle" font-size="12">应用层风险 · 信任边界 · 对抗战术与技术</text>
<rect x="50" y="282" width="780" height="76" rx="10" fill="#f2ecf7" stroke="#6b4b8a" stroke-width="1.5"/>
<text x="440" y="308" text-anchor="middle" font-weight="600">组织运行与证据：风险登记册、AIMS 审核、红队与评估、外部审计与披露</text>
<text x="440" y="328" text-anchor="middle" font-size="12">RSP / FSF · 第三方评估 · 事件报告 · 供应链合同 · 决策记录</text>
<text x="440" y="347" text-anchor="middle" font-size="12">产出：可复核证据包 与 残余风险签收</text>
</g>
<g stroke="#586779" stroke-width="2" marker-end="url(#gov-arrow)" fill="none">
<path d="M440 82 V102"/><path d="M440 170 V190"/><path d="M440 258 V278"/>
</g>
<g font-size="11" fill="#586779" font-family="sans-serif">
<text x="452" y="97">义务映射</text><text x="452" y="185">控制与度量</text><text x="452" y="273">执行与证据</text>
</g>
<path d="M835 320 H858 V50 H838" stroke="#586779" stroke-width="1.5" fill="none" stroke-dasharray="5 4" marker-end="url(#gov-arrow)"/>
<text x="822" y="188" font-size="11" fill="#586779" font-family="sans-serif" transform="rotate(90 822 188)">反馈与复核</text>
</svg>
<figcaption>图 1：AI 治理是法律义务、标准框架、应用基线与组织证据之间的循环，而不是单一清单或一次合规。</figcaption>
</figure>

表 1：本主题五个单元的分工（按阅读顺序）

| 单元 | 回答的核心问题 | 主要产出 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [风险框架：NIST AI RMF 与生成式 AI Profile](unit:ev.safe.governance.risk) | 如何把不确定风险变成容忍度、责任与可审计决策？ | 四职能闭环、残余风险与容忍度公式、控制优先级、AI 600-1 本地映射 | 只讲一般风险量化与框架语言；法律条款、认证审核与应用清单留给后四单元 |
| [欧盟 AI Act 的风险分级与义务](unit:ev.safe.governance.eu) | 哪些用途被禁止/列为高风险？GPAI 与系统义务如何区分？ | 四档风险、义务证据包、训练算力与罚则上限计算、GPAI 系统性风险 | 只讲法律义务与合规映射；不重复一般风险公式或管理体系细节 |
| [ISO/IEC 42001 与 AI 管理体系](unit:ev.safe.governance.iso) | 组织如何用 PDCA 维持责任、影响评估、内审与改进？ | AIMS 条款映射、风险/影响评估区分、审核抽样与认证≠技术安全 | 只讲管理体系与审核保证；不替代法律义务或应用层控制 |
| [应用安全基线：OWASP LLM Top 10](unit:ev.safe.governance.owasp) | 应用层十类风险如何识别、排序、控制与量化？ | Ten 类风险机制表、护栏基率、分层绕过、RAG 投毒与无界消耗 | 只讲应用层基线与 ATLAS 互补；不重复模型对齐、注入算法与 Agent 架构 |
| [前沿模型承诺、透明度与审计](unit:ev.safe.governance.frontier) | 能力阈值、外部评估、披露与开源治理如何变得可信？ | RSP/FSF/GPAI Code/Seoul/800-1 比较、阈值误差与累计风险、审计覆盖 | 综合制度与验证机制；不重复前四单元的公式细节与法律条款 |

阅读顺序建议为 1→2→3→4→5；也可以先读第 4 单元建立应用层直觉再回看治理框架，但第 5 单元会回用前四单元的风险、合规、管理与控制语言，因此不宜先读。

## 在技术演进主线中的位置

在 [AI 安全演进主线](story:ev.safe) 中，治理从 2023 年的自愿框架与评估研究起步：NIST AI RMF 1.0（[AI RMF](source:nist-ai-rmf)，2023）给出四职能语言，ISO/IEC 42001（[ISO/IEC 42001](source:iso-42001-2023)，2023）把 AI 纳入可认证管理体系，社会技术安全评估研究强调部署情境与受影响群体。2024–2026 年进入多层制度化阶段：欧盟 AI Act（2024）把 AI 系统与 GPAI 的部分义务法律化，其 2026 年修订 Regulation (EU) 2026/1744 将附件 III/附件 I 高风险义务分别推至 2027-12-02 与 2028-08-02，并加入自 2026-12-02 适用的禁止性实践与旧系统过渡；欧盟委员会依据其制定的 GPAI 行为准则（2025）进一步细化透明度、版权与系统性风险的安全实践；NIST AI 600-1（2024）与 AI 800-1 初始公开草案（2025）补充生成式 AI 与双重用途基础模型的风险实践；首尔前沿 AI 安全承诺（2024）、DeepMind FSF（2025）、Anthropic RSP（2026 页面更新）、International AI Safety Report（2025）、NIST CAISSI（2026）与前沿安全框架评估预印本（2025）构成“承诺—评估—披露—标准建设”的并行轨道。整体仍处于“纵深防御加系统卡/模型卡、对齐多套治理框架”的当前主流阶段，局限是合规文档与真实技术安全脱节、跨层监控与供应链薄弱；开放问题集中在阈值可比性、第三方访问与审计独立、开源与双重用途差异化治理以及国际互认。相关来源见 [EU AI Act](source:eu-ai-act-2024)、[GPAI Code](source:eu-gpai-code-2025)、[NIST AI 800-1](source:nist-ai-800-1-2025) 与 [International AI Safety Report](source:intl-ai-safety-report-2025)。

## 先修、关联与岗位路线

先修主题包括 [危害分类与风险维度](topic:ev.safe.harm)（危害、威胁、脆弱性与风险）与 [对齐理论与规范](topic:core.posttrain.theory)（规范目标、安全约束与训练后行为）；统计与测量基础可参考 [评估理论、指标与基准设计](topic:ev.eval.theory)。密切关联方向有 [防御、红队与系统卡](topic:ev.safe.defense)、[研究伦理、许可与审稿](topic:ev.res.ethics)、[AI 评估与安全](topic:ev.eval.safety)、[应用安全、隐私与合规](topic:app.product.safety) 与 [危险能力、评估感知与策略行为](topic:ev.safe.capability)；数据合规与隐私侧可对照 [隐私、记忆与数据保护](topic:ev.safe.privacy)。

岗位路径上，本主题是 [AI 评估与安全工程师](path:eval-safety) 的核心治理模块、[对齐与可解释性研究员](path:alignment-research) 的安全制度与审计视角、[大模型数据工程师](path:data) 的数据与合规依据，以及 [Agent Harness 工程师](path:agent-harness) 的工具权限与安全基线背景。不同岗位侧重不同：评估工程师要能从法规/框架设计要求出可复算的评测与证据；研究员要能指出框架阈值与测量假设的效度边界；数据工程师要把数据 provenance、版权与隐私义务落入流水线；Agent 工程师要把过度代理、供应链与输出处理控制落到架构。

## 学习路线与学习成果

**路线 A（治理与合规主线）**：从 [风险框架](unit:ev.safe.governance.risk) 建立容忍度、角色与证据语言，再读 [欧盟 AI Act](unit:ev.safe.governance.eu) 明确法定义务与时间表，接着 [ISO/IEC 42001](unit:ev.safe.governance.iso) 了解管理体系、内审与认证边界，随后 [OWASP LLM Top 10](unit:ev.safe.governance.owasp) 掌握应用层控制，最后用 [前沿模型承诺、透明度与审计](unit:ev.safe.governance.frontier) 综合阈值、外部验证与披露。

**路线 B（工程与安全主线）**：先读 [OWASP LLM Top 10](unit:ev.safe.governance.owasp) 识别应用风险与量化方法，再读 [风险框架](unit:ev.safe.governance.risk) 与 [ISO/IEC 42001](unit:ev.safe.governance.iso) 把控制纳入组织流程，补 [欧盟 AI Act](unit:ev.safe.governance.eu) 的法律义务，最后读 [前沿模型承诺、透明度与审计](unit:ev.safe.governance.frontier) 检验治理证据是否经得起外部验证。

学完后应形成三类可观察能力：① **治理框架与风险映射**：能把 NIST AI RMF/600-1、EU AI Act、ISO/IEC 42001 与 OWASP/ATLAS 映射到生命周期、角色与证据；② **前沿安全框架与阈值管理**：能比较实验室 RSP/FSF 与政策承诺的评估范围、阈值触发、停训/部署门控与外部评估接口；③ **合规审计与事件响应**：能设计评估记录、第三方访问、系统卡披露与事件响应流程，区分过程合规、安全案例与技术安全证据。

## 研究前沿与开放问题

**前沿一：前沿安全框架、条款落地与第三方评估（2026，混合证据）**。EU GPAI Code（[GPAI Code](source:eu-gpai-code-2025)）细化透明度、版权、系统性风险评估与安全举措；Anthropic RSP（[Responsible Scaling Policy](source:anthropic-rsp-2026)）与 DeepMind FSF（[Frontier Safety Framework](source:deepmind-fsf-2025)）更新阈值、评估与缓解；前沿安全框架评估研究（[Evaluating AI Providers' Frontier Safety Frameworks](source:frontier-safety-frameworks-eval-2025)，2025 预印本）提出比较准则；NIST CAISSI（[CAISSI](source:nist-caissi-2026)）探索超级智能评测与标准。争议：自我监管阈值是否可信、第三方评估的访问权与独立性、不同框架阈值如何比较。

**前沿二：双重用途模型滥用风险与关键基础设施（2025，标准/报告与威胁情报）**。NIST AI 800-1（[AI 800-1](source:nist-ai-800-1-2025)）给出双重用途基础模型的能力评估、红队与发布决策实践；International AI Safety Report（[International AI Safety Report 2025](source:intl-ai-safety-report-2025)）汇总能力、风险与治理证据；首尔前沿 AI 安全承诺（[Frontier AI Safety Commitments](source:seoul-frontier-commitments-2024)）推动国际协作；MITRE ATLAS（[MITRE ATLAS](source:mitre-atlas-2026)）提供 AI 系统对抗战术与技术知识库。争议：风险测量与阈值设定、国家安全边界、披露激励与开源/双重用途差异化规则。

总体而言，2024–2026 的证据以官方法规/标准/政策文件、机构报告与少量预印本为主，缺少跨机构可比数据和因果评估；开放问题包括阈值与评测的可比性、审计访问与认可标准、严重事件报告口径、供应链合同约束力、互认机制与合规碎片化，以及如何衡量治理是否真的降低了技术风险而非只增加文档。

## 单元阅读顺序与检查方式

建议按单元 1→5 阅读，每读完一个单元做四项检查：① **复算**：独立完成该单元至少一个手算示例（如残余风险、罚则分段、审核抽样、护栏精确率或阈值误触发）；② **标注证据**：为每个关键结论写下证据类型（法规/官方报告/标准/预印本/同行评议会议或期刊）与适用模型、数据、版本、口径；③ **找反例**：说明该单元至少一个假设被破坏时会发生什么（如控制相关性、零事件、分层抽样、低基率、阈值误差）；④ **划边界**：能用一句话说明它与相邻单元的分工，不把“合规文档”“过程认证”与“技术安全证据”混为一谈。若不能复算、说不清分母与假设，或把框架名称当结论，应回到对应单元重读，而不是把治理等同于收集证书与模板；完整理解后再进入 [前沿模型承诺、透明度与审计](unit:ev.safe.governance.frontier) 做跨制度综合。
