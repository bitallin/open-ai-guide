---
uid: ev.res.ethics
kind: topic
title: 研究伦理、许可与审稿
description: 沿研究生命周期组织人类受试者与知情同意、数据许可与版权、双重用途发布审查、署名与同行评审四条线，解释开放科学、创新速度与保护受试者、避免滥用、维护证据诚信之间的可执行权衡。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

研究伦理不是投稿前的一张合规清单，而是研究设计的约束条件：能否招募、使用数据、发布权重与评审，决定研究能否开始、共享与被信任。在 LLM 时代，受试者可能是被记录对话的用户、接触有毒内容的标注者与被抓取的社区；数据同时受版权、许可、服务条款与同意约束；产出可能是模型权重、Agent 脚手架或自动生成的论文；评审者可能把未发表稿件交给对话模型。美国版权局生成式 AI 训练报告（2025 预发布版）、欧盟《人工智能法案》（2024）、NeurIPS 伦理准则（2024）、International AI Safety Report 2025 与多项 LLM 辅助审稿、科研诚信研究把这些问题推到前沿，但尚无统一、可跨法域直接套用的操作标准。

核心张力是**开放科学、创新速度与共享收益**对**保护受试者、避免能力滥用与维护证据诚信**；两者不是「支持/反对」阵营，而是同一研究生命周期不同阶段的约束组合。学完应能：判断何时需要 IRB/同意与再评估；审计许可、版权与来源并选择发布方式；为敏感能力与自动科研设计双重用途审查与发布闸门；按实质贡献处理署名、COI、AI 披露与评审责任。

## 知识树：四个单元的分工与边界

四个单元按「人 → 数据 → 发布 → 传播」排列，后一单元以前一单元的决策为输入，也把新的用途和风险反馈给前一单元要求再评估。

| 顺序 | 知识单元 | 核心问题 | 主要产物与边界 |
| --- | --- | --- | --- |
| 1 | [人类受试者、IRB 与知情同意](unit:ev.res.ethics.human) | 谁是人/受影响参与者，风险、同意与审查如何成立？ | IRB 判定、同意/assent、弱势群体保护、失访与再识别风险；不展开数据版权与评审制度 |
| 2 | [数据许可、版权与数据集来源](unit:ev.res.ethics.data) | 这份数据能用于什么、能否再发布、如何追溯？ | 许可/条款/版权/同意核对、数据集发布许可、数据卡与 provenance；不展开法律条文解释 |
| 3 | [双重用途、安全审查与发布风险](unit:ev.res.ethics.dualuse) | 能力提升会让谁获得什么、发布如何降低滥用？ | 威胁模型、uplift、预期伤害、分级/受控/延迟发布与红队；不构造危险任务 |
| 4 | [署名、利益冲突与同行评审伦理](unit:ev.res.ethics.review) | 谁对内容负责，COI 与 AI 使用如何披露与评审？ | 贡献与署名、COI 管理、评审可见性、AI 披露与人类问责；不重复一致性统计细节 |

边界上，隐私保护技术归 [隐私、记忆与数据保护](topic:ev.safe.privacy)，法规体系与风险分级归 [治理、法规与标准](topic:ev.safe.governance)，数据卡字段与模型卡归 [论文、模型卡、数据卡与开源](topic:ev.res.artifact)，泄漏、选择性报告与论文工厂的实证检测归 [元科学、泄漏与科研诚信](topic:ev.res.integrity)，自动科研的人机分工归 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation)。本主题聚焦伦理判断、披露规范与发布/评审机制，不提供法律意见或安全评测算法。

<figure class="theory-figure">
<svg viewBox="0 0 960 430" role="img" aria-labelledby="ethics-tree-title ethics-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ethics-tree-title">研究伦理、许可与审稿的主题结构</title>
<desc id="ethics-tree-desc">从研究前的人类受试者与同意，到数据获取时的许可与溯源，再到发布时的双重用途闸门，最后到传播时的署名、利益冲突、披露与同行评审；下方箭头表示新用途、新证据或事件触发再评估与撤回。</desc>
<defs>
<marker id="ethics-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M 0 0 L 10 5 L 0 10 z" fill="#475569"/>
</marker>
</defs>
<rect x="20" y="18" width="920" height="52" rx="10" fill="#fef2f2" stroke="#dc2626" stroke-width="1.5"/>
<text x="480" y="40" text-anchor="middle" font-size="14" font-weight="700" fill="#7f1d1d">核心张力：开放科学、创新速度与共享收益</text>
<text x="480" y="59" text-anchor="middle" font-size="12" fill="#991b1b">对照：保护受试者 · 避免能力滥用 · 维护证据诚信 · 尊重权利边界</text>
<rect x="20" y="100" width="220" height="112" rx="12" fill="#eef2ff" stroke="#4f46e5" stroke-width="1.5"/>
<text x="130" y="126" text-anchor="middle" font-size="14" font-weight="700" fill="#1e1b4b">1 人类受试者与 IRB</text>
<text x="130" y="148" text-anchor="middle" font-size="11" fill="#4338ca">IRB 路径 · 同意/assent</text>
<text x="130" y="165" text-anchor="middle" font-size="11" fill="#4338ca">弱势群体 · 数据最小化</text>
<text x="130" y="182" text-anchor="middle" font-size="11" fill="#4338ca">同意理解 · 失访 · 再识别</text>
<text x="130" y="199" text-anchor="middle" font-size="11" fill="#4338ca">复评与补充同意触发</text>
<rect x="260" y="100" width="220" height="112" rx="12" fill="#ecfeff" stroke="#0891b2" stroke-width="1.5"/>
<text x="370" y="126" text-anchor="middle" font-size="14" font-weight="700" fill="#164e63">2 数据与许可</text>
<text x="370" y="148" text-anchor="middle" font-size="11" fill="#0e7490">版权 · 许可 · 服务条款</text>
<text x="370" y="165" text-anchor="middle" font-size="11" fill="#0e7490">同意范围 · 混料权限</text>
<text x="370" y="182" text-anchor="middle" font-size="11" fill="#0e7490">过滤代价 · provenance</text>
<text x="370" y="199" text-anchor="middle" font-size="11" fill="#0e7490">数据卡 · 撤回机制</text>
<rect x="500" y="100" width="220" height="112" rx="12" fill="#fff7ed" stroke="#ea580c" stroke-width="1.5"/>
<text x="610" y="126" text-anchor="middle" font-size="14" font-weight="700" fill="#7c2d12">3 双重用途与发布</text>
<text x="610" y="148" text-anchor="middle" font-size="11" fill="#c2410c">能力门槛 · uplift</text>
<text x="610" y="165" text-anchor="middle" font-size="11" fill="#c2410c">威胁模型 · 受影响群体</text>
<text x="610" y="182" text-anchor="middle" font-size="11" fill="#c2410c">分级/受控/延迟发布</text>
<text x="610" y="199" text-anchor="middle" font-size="11" fill="#c2410c">红队 · 监测 · 撤回</text>
<rect x="740" y="100" width="200" height="112" rx="12" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.5"/>
<text x="840" y="126" text-anchor="middle" font-size="14" font-weight="700" fill="#14532d">4 署名与评审</text>
<text x="840" y="148" text-anchor="middle" font-size="11" fill="#15803d">贡献 · 署名 · COI</text>
<text x="840" y="165" text-anchor="middle" font-size="11" fill="#15803d">盲评/开放评审</text>
<text x="840" y="182" text-anchor="middle" font-size="11" fill="#15803d">AI 披露与责任</text>
<text x="840" y="199" text-anchor="middle" font-size="11" fill="#15803d">保密 · 可执行意见</text>
<line x1="240" y1="156" x2="256" y2="156" stroke="#475569" stroke-width="1.8" marker-end="url(#ethics-arrow)"/>
<line x1="480" y1="156" x2="496" y2="156" stroke="#475569" stroke-width="1.8" marker-end="url(#ethics-arrow)"/>
<line x1="720" y1="156" x2="736" y2="156" stroke="#475569" stroke-width="1.8" marker-end="url(#ethics-arrow)"/>
<rect x="20" y="238" width="920" height="56" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
<text x="480" y="260" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">贯穿机制：披露 · 记录判断依据 · 分层治理 · 独立复核 · 可申诉</text>
<text x="480" y="279" text-anchor="middle" font-size="11" fill="#475569">每单元都产出可审计记录：审查判定、许可与来源、风险与缓解、署名/COI/AI 披露</text>
<path d="M 840 212 L 840 222 L 480 222 L 480 234" fill="none" stroke="#475569" stroke-width="1.8" marker-end="url(#ethics-arrow)"/>
<path d="M 130 212 L 130 222 L 10 222 L 10 310 L 480 310 L 480 326" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4" marker-end="url(#ethics-arrow)"/>
<rect x="20" y="326" width="920" height="72" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="1.5"/>
<text x="480" y="350" text-anchor="middle" font-size="13" font-weight="700" fill="#7c2d12">反馈回路：新用途、新数据源、协议变更、安全事件、权利请求、评审质疑</text>
<text x="480" y="371" text-anchor="middle" font-size="11" fill="#9a3412">触发再评估：补充同意 / 重新审查 / 重新加权与过滤 / 调整发布与撤回 / 更正或撤稿</text>
<text x="480" y="388" text-anchor="middle" font-size="11" fill="#9a3412">目标是让决定可解释、可复核、可停止，而不是一次性盖章</text>
</svg>
<figcaption>图：研究伦理主题沿研究生命周期的四个单元与反馈回路。从人类受试者与 IRB、数据许可与来源、双重用途发布到署名与同行评审，底部反馈表示新用途、协议变更或安全事件触发再评估与撤回。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [科研方法演进主线](story:ev.res) 中，伦理先以专业规范与法规基线出现：APA 伦理原则（2017 修订版）与共同规则（45 CFR Part 46，2018 修订版）确立知情同意、IRB、弱势群体保护与保密；随后 Datasheets for Datasets（CACM 2021；arXiv 2018，同行评议期刊）与 Creative Commons 许可族（2024，官方文档）把数据文档与许可表达纳入方法工具箱。2024–2026 年合规与透明度要求叠加：美国版权局生成式 AI 训练报告（2025-05-09 预发布版，官方报告）讨论合理使用逐案判断，欧盟《人工智能法案》（Regulation (EU) 2024/1689，2024；2024-08-01 生效）提出数据治理与训练数据摘要等义务，DCLM（2024，同行评议会议，NeurIPS 2024 Datasets and Benchmarks Track Poster）显示语料筛选与配比会显著影响模型质量。

与此同时，会议伦理准则（[NeurIPS Ethics Guidelines](source:neurips-ethics)，2024）把 IRB、公平报酬、同意、数据许可与双重用途发布写入投稿规范；[International AI Safety Report 2025](source:international-ai-safety-report-2025)（2025-01-29，国际专家报告）综合前沿能力与风险证据；多项预印本（[Ye 等，2024](source:llm-peer-review-risks-2024)；[Zhou 等，2025](source:llm-scholarly-peer-review-2025)；[Akella 等，2025](source:prereview-pitfalls-2025)）与会议论文 [IntegrityBench](source:integritybench-2026)（NeurIPS 2026 Main，同行评议）开始量化 LLM 评审操纵、偏差、置信度与自动科研诚信风险。本主题正处交汇处：方法学教人如何把研究做对，研究伦理决定这些做法能否对人与社会负责。

## 先修、关联与岗位路线

硬先修是 [研究问题、假设与可证伪性](topic:ev.res.method) 与 [文献阅读、综述与证据分级](topic:ev.res.literature)：前者提供研究设计与可证伪性，后者提供证据分级。关联 [治理、法规与标准](topic:ev.safe.governance)（风险分级与法规）、[隐私、记忆与数据保护](topic:ev.safe.privacy)（隐私技术与合规）、[论文、模型卡、数据卡与开源](topic:ev.res.artifact)（文档与许可）、[元科学、泄漏与科研诚信](topic:ev.res.integrity)（泄漏、可疑实践与评审危机）、[AI 驱动的科研自动化与自动发现](topic:ev.res.automation)（自动科研的人类监督）；也可回看 [模型与 Agent 评估](branch:ev.eval) 的人评协议与 [AI 安全、对齐与可解释性](branch:ev.safe) 的风险分类。

岗位路线方面，本主题是 [大模型算法研究员](path:researcher) 科学产出与伦理阶段的必修内容，也是 [AI 评估与安全工程师](path:eval-safety) 研究质量与证据阶段的基础：研究者需知道何时需要 IRB/同意、数据能否使用与共享、模型或评测能否发布；安全工程师需把双重用途审查、披露与评审责任接入发布流程。它不替代法律顾问、伦理委员会或机构审查，而是帮助你写出可被审查、复核与质疑的决策记录。

## 学习路线与学习成果

推荐按 1 → 2 → 3 → 4 的固定顺序：先确定「谁受影响、如何同意与再评估」（[人类受试者、IRB 与知情同意](unit:ev.res.ethics.human)），再检查「数据权利与来源」（[数据许可、版权与数据集来源](unit:ev.res.ethics.data)），然后在发布前评估「能力增量、可及性与缓解」（[双重用途、安全审查与发布风险](unit:ev.res.ethics.dualuse)），最后处理「署名、COI、披露与评审责任」（[署名、利益冲突与同行评审伦理](unit:ev.res.ethics.review)）。若时间有限，面向数据/合规优先读 1、2；面向安全发布优先读 1、3；面向审稿与编辑优先读 3、4（涉及未发表稿件保密时先补 1、2）。

学完应能产出四项可观察成果：① 为一项 LLM 用户研究写下 IRB 判定、同意要点、弱势群体保护与再评估触发清单；② 为一份多来源语料写出许可矩阵、受限份额、provenance 覆盖与发布方式选择；③ 为一个敏感能力模型写出威胁模型、uplift 估计、残余伤害与分级发布/监测方案；④ 为一次投稿或评审写出署名依据、COI 披露、AI 使用披露与可执行审稿意见，并说明人类责任。

## 研究前沿与开放问题

2024–2026 年的证据呈现三条线，但成熟度不同：**法规与官方报告**（[EU AI Act](source:eu-ai-act-2024)，2024；[USCO Part 3](source:usco-ai-copyright-2025)，2025-05-09 预发布版）提供方向与义务框架，却仍依赖法域、角色与实施文本；**会议与专业规范**（[NeurIPS Ethics Guidelines](source:neurips-ethics)，2024；ICMJE 2024）给出研究伦理与评审披露要求，但不提供统一阈值或执行裁决；**实证研究与基准**（[Ye 等，2024](source:llm-peer-review-risks-2024)；[Zhou 等，2025](source:llm-scholarly-peer-review-2025)；[Akella 等，2025](source:prereview-pitfalls-2025)；[IntegrityBench](source:integritybench-2026)）揭示 LLM 评审操纵、低相关、过度自信与自动科研诚信失败，但多为预印本、特定模型/数据与模拟，尚不能直接外推为真实会议或部署的发生率。

开放问题贯穿四个单元：LLM 用户研究、标注者心理保护与社区同意的 2024+ 专门 IRB 指引仍不足；训练数据版权合理使用与文本挖掘例外的边界仍在判例与许可市场中演化；双重用途门槛如何覆盖说服、监控与自动科研而不只盯 CBRN；自动科研 Agent 的批准点、工具权限与发布责任如何制度化；LLM 辅助评审的保密、检测、偏见与披露粒度如何界定；数据卡/许可元数据是否真正改变下游决策、撤回如何传播到已训练模型；跨法域、跨平台伦理与合规如何协调。这些问题需方法学、法学、安全评估、科研诚信与治理研究共同回答。

## 单元阅读顺序与检查方式

固定顺序 1 → 2 → 3 → 4。每读完一个单元，先合上页面回答该单元核心问题，再做三项检查：**复算**一个数值算例（写明分母、样本量、假设与区间）；**划界**写出它与相邻单元的分工，并指出至少一个不能由该结论推出的主张；**定级**说明所引来源是标准/法规、官方报告、会议准则、同行评议论文还是预印本，以及它支持什么、不支持什么。读完后做综合演练：给出一项含用户对话、第三方语料与模型发布的虚构研究，依次写出 IRB/同意与再评估、数据许可与发布、双重用途闸门、署名/COI/AI 披露与审稿责任四份备忘录。各单元自测题附答案要点，可用于自查与面试追问，但不是企业真题；统计口径对照 [统计显著性与不确定性](topic:ev.eval.stats) 与 [评估理论、指标与基准设计](topic:ev.eval.theory)，法规细节以官方文本与机构审查为准。
