---
uid: app.product.safety
kind: topic
title: "应用安全、隐私与合规"
description: "从风险政策与三拦截点，到输入输出护栏、隐私最小化与删除传播，再到审计证据链、事件响应与供应链治理，建立 LLM 应用安全合规的系统框架。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个接入检索与工具的企业助手，风险很少以“模型说了坏话”这种单一形态出现：它可能被检索文档里的指令诱导去发邮件，可能在一次正常的总结请求里泄露个人数据，可能因模型供应商静默更新而质量漂移，也可能在用户要求删除后仍从向量、摘要、缓存或备份里被召回。只加一个内容过滤器，既定义不了什么该拒绝，也拦不住工具副作用，更无法回答“谁在何时对哪些数据做了什么、证据在哪”。**本模块要回答：如何把可接受使用边界、内容与动作护栏、隐私与数据权利、审计与事件响应一起设计成可验证、可追溯、可改进的系统？**

本模块按“先定义、再执行、再保护、后问责”组织四个单元：政策把危害类型与严重度转成拦截点与阈值；护栏把政策转成分类器、级联与可编程规则并校准误杀/漏检；隐私把数据最小化、保留期、删除传播与法规要求落到数据流；治理用审计、事件响应、供应链与上线门禁形成闭环。学完模块，你应能设计一个分层的应用安全方案，给出可观察指标、手算阈值与成本，并说清每个结论的假设与合规边界。

## 知识树：四个单元的分工

四个单元从“规则是什么”逐步走到“如何执行、如何保护数据、如何留证改进”：

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [风险分类与使用政策](unit:app.product.safety.policy) | 什么允许、什么禁止、什么需授权/披露？在哪拦截？ | 5×5 风险矩阵、严重度下限、成本阈值、入口—工具—输出三点与 OWASP/NIST 控制清单；不展开分类器实现 |
| 2 | [输入输出护栏与内容过滤](unit:app.product.safety.guardrails) | 如何检测、级联与校准误杀/漏检？ | Llama Guard、NeMo Guardrails、WildGuard、HarmBench、基率/级联/成本公式与过拒；不重复政策定义 |
| 3 | [隐私、数据最小化与合规](unit:app.product.safety.privacy) | 数据该收多少、留多久、如何删与防泄露？ | 最小化判据、保留体积、删除传播、抽取/成员推断、GDPR/EU AI Act/NIST 对齐；不重复攻击理论 |
| 4 | [审计、事件响应与供应链](unit:app.product.safety.governance) | 如何留证、追溯、响应与管好供应链？ | 审计事件与哈希链、事件分级、供应链/BOM 与版本锁定、红队门禁、SP 800-61r3/ISO 42001 对齐；不重复前三个单元 |

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="safety-map-title safety-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="safety-map-title">应用安全、隐私与合规的四个单元</title>
<desc id="safety-map-desc">四个单元从左到右依次为风险分类与政策、输入输出护栏、隐私与数据合规、审计与治理；下方是入口、工具、输出三个拦截点与证据指标带。</desc>
<defs><marker id="safety-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="24" width="166" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="50">1 风险分类与政策</text><text x="20" y="72" font-size="11" fill="#586779">风险矩阵 · 阈值 · 三拦截点</text>
<rect x="194" y="24" width="166" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="206" y="50">2 输入输出护栏</text><text x="206" y="72" font-size="11" fill="#586779">分类器 · 级联 · 误杀校准</text>
<rect x="380" y="24" width="166" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="392" y="50">3 隐私与数据合规</text><text x="392" y="72" font-size="11" fill="#586779">最小化 · 删除 · 成员推断</text>
<rect x="566" y="24" width="186" height="70" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="578" y="50">4 审计与治理</text><text x="578" y="72" font-size="11" fill="#586779">证据链 · 响应 · 供应链</text>
<rect x="8" y="116" width="744" height="40" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="22" y="141" font-size="11" fill="#586779">贯穿：入口 → 工具 → 输出拦截点 ｜ 误报/漏放 · 残留副本 · 可重建率 · ASR/事件响应指标 ｜ 法务边界</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#safety-map-arrow)">
<path d="M174 59 H192"/><path d="M360 59 H378"/><path d="M546 59 H564"/>
<path d="M91 94 V114"/><path d="M277 94 V114"/><path d="M463 94 V114"/><path d="M659 94 V114"/>
</g>
</svg>
<figcaption>图 1：政策定义边界与拦截点，护栏执行检测与级联，隐私约束数据流与权利响应，治理沉淀审计证据、事件响应与供应链控制。</figcaption>
</figure>

边界：本模块只负责**应用产品层的政策、护栏落地、隐私工程与合规对齐、审计治理与事件响应**。越狱、提示注入、对抗攻击与红队理论归 [越狱、注入与对抗攻击](topic:ev.safe.attack) 与 [防御、红队与系统卡](topic:ev.safe.defense)；记忆化、成员推断理论、差分隐私与遗忘归 [隐私、记忆与数据保护](topic:ev.safe.privacy)；RAG 语料投毒与检索安全红队归 [投毒、隐私与安全治理](unit:app.rag.production.security)；提示注入防线归 [提示注入与不可信输入](topic:app.prompt.injection)；Agent 工具权限与沙箱归 [权限、审批与安全边界](topic:agt.harness.permissions) 与 [供应链、密钥与网络隔离](topic:agt.infra.security)；产品交付与可观测性归 [需求、交付与体验](topic:app.product.delivery)；法律条文适用与合规结论需法务确认。

## 在技术演进主线中的位置

早期 LLM 应用的“安全”多是输出关键词过滤与系统提示里的一句“不要回答有害内容”。随着工具调用、检索增强与多租户进入产品，攻击面从模型输出扩展到检索语料、工具动作、缓存、记忆与日志，实践逐步转向分层架构。这一演进嵌在 [LLM 应用工程主线](story:app.product) 中，大致分三段：

1. **过滤器与提示声明期（2022–2023）**：以提示词约束、黑名单词表与简单审核 API 为主；系统提示常被当作安全边界，误杀与绕过同时存在；缺少政策分档、工具动作控制与证据记录。
2. **护栏与框架期（2023–2024）**：安全分类器与可编程护栏出现。[Llama Guard](source:llamaguard-2023)（预印本，2023）把 policy 放进提示并对输入/输出做安全分类；[NeMo Guardrails](source:nemo-guardrails-2023)（同行评议系统演示，EMNLP 2023）用可编程 rails 约束话题、对话、输出与工具执行；OWASP LLM Top 10 与 [NIST AI RMF](source:nist-ai-rmf)（框架，2023）提供风险清单与治理骨架。实践开始把“过滤”拆成入口/工具/输出多个点，但仍常缺少统计校准与隐私数据流。
3. **校准、隐私与治理期（2024–2026）**：评估走向基率/级联/成本与对抗校准：[WildGuard](source:wildguard-2024)（同行评议，NeurIPS 2024 Datasets & Benchmarks）提供开放审核任务与模型，[HarmBench](source:harmbench-2024)（同行评议，ICML 2024）标准化自动化红队与稳健拒答，护栏立场论文（[Building Guardrails for LLMs](source:guardrails-2024)，同行评议，ICML 2024 Position）指出评估与鲁棒性缺口；隐私侧出现 RAG 成员推断（[Riddle Me This!](source:mia-rag-2025)，同行评议，CCS 2025）、训练数据抽取研究（[Scalable Extraction](source:scalable-extract-2023)，同行评议，ICLR 2025）与数据最小化；治理侧，[NIST 生成式 AI Profile](source:nist-genai-600-1-2024)（报告，2024）、[EU AI Act](source:eu-ai-act-2024)（法规，2024）、[NIST SP 800-61r3](source:nist-sp-800-61r3)（报告，2025）与 [ISO/IEC 42001](source:iso-42001-2023)（标准，2023）把风险管理、事件响应、供应链与可追溯性纳入上线流程。共同教训是：安全不是单点过滤器，而是**政策—检测—隐私—证据**的闭环，且依赖多模型/多租户下的持续校准。

## 先修、关联与岗位路线

硬先修是 [提示注入与不可信输入](topic:app.prompt.injection)（不可信输入、指令/数据边界与注入场景）与 [应用架构与路由](topic:app.product.architecture)（分层、网关、检索与工具编排、缓存与降级）；此外 [应用评估与质量门禁](topic:app.product.eval) 的指标与门禁思想、[记忆与用户状态](topic:app.product.memory) 的状态与删除语义有助于理解隐私和证据链。关联主题：[防御、红队与系统卡](topic:ev.safe.defense)、[隐私、记忆与数据保护](topic:ev.safe.privacy)、[生产化与治理](topic:app.rag.production) 的生产安全、[需求、交付与体验](topic:app.product.delivery) 的可观测性与运营。岗位路线上，本模块是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的安全工程基础、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的上线前置，以及 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）在应用侧的落点；合规与法务角色可把本模块作为工程对齐清单。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 顺序读。先写 5×5 风险矩阵与三个拦截点，再算分类器基率精确率、级联与阈值；随后做字段最小化、保留体积、删除残余与成员推断探针；最后设计审计事件、事件分级、供应链清单与红队门禁。

**路线 B（线上诊断）**：拦截列表大多是正常请求 → 先查基率、FPR、过拒与上下文（单元 2、1）；工具误动作 → 查工具拦截与权限（单元 1、2）；用户删除后仍被召回 → 查派生存储、删除传播与备份（单元 3）；质量漂移/供应商变更/事故无法追溯 → 查版本锁定、审计字段与事件响应（单元 4）。

**路线 C（架构与合规）**：先用政策与判断把危害/风险分级，再选规则、分类器、可编程护栏与人工复核的组合；把隐私控制嵌入数据流（最小化、保留、删除、第三方）；最后用 NIST SP 800-61r3、NIST GenAI Profile、EU AI Act、GDPR 与 ISO/IEC 42001 做控制映射与证据清单，并由法务确认适用。

可观察成果：① 能独立复算风险矩阵分档、阈值、基率精确率、级联成本、保留体积、删除残余与红队样本量；② 能解释 Llama Guard、NeMo Guardrails、WildGuard 与 HarmBench 的机制差别并组合使用；③ 能设计入口—工具—输出护栏与误杀/漏检校准；④ 能给出数据最小化、保留、删除传播与法规控制映射；⑤ 能设计审计事件 schema、事件分级响应、供应链清单与上线门禁，并识别“清单即合规”“分数即概率”“删主库即删除”等反例。

## 研究前沿与开放问题

**护栏鲁棒性与校准。** WildGuard（同行评议，NeurIPS 2024 Datasets & Benchmarks）与 HarmBench（同行评议，ICML 2024）推动开放审核与标准化红队；ICML 2024 立场论文 [Building Guardrails for LLMs](source:guardrails-2024) 指出评估口径与鲁棒性缺口。争议集中在：小模型分类器对自适应越狱、长上下文与多模态的鲁棒性上限；低基率下的分数校准与误杀代价；RAG 上下文与工具结果如何进入分类器；以及公开基准的污染与不可迁移。工程上应把 ASR、TPR/FPR、过拒率与人工复核成本一起报告。

**隐私攻击与数据治理。** Riddle Me This!（同行评议，CCS 2025）展示 RAG 语料成员推断，训练数据抽取研究（同行评议，USENIX Security 2021 与 ICLR 2025）说明记忆与重复、对齐和攻击预算相关；删除在向量、摘要、缓存、备份与模型权重上的传播尚无统一标准，差分隐私与遗忘的效用—隐私前沿仍在探索。方向包括查询限流与最少可观测信号、权限隔离、密钥销毁、可验证删除与隐私评估基准。

**标准、法规与事件响应。** NIST 生成式 AI Profile（报告，2024）列举 12 类生成式 AI 风险；EU AI Act（法规，2024）按风险分级并分期适用，要求高风险日志、人工监督、上市后监测与严重事件报告；NIST SP 800-61r3（报告，2025）把事件响应嵌入 CSF 2.0 风险管理；ISO/IEC 42001（标准，2023）提供可认证的 AI 管理体系。争议与开放问题包括：合规解释与实施规则仍在演化；AI Act 与 GDPR 的证据如何共用；跨组织事件报告与近失共享不成熟；供应链（模型/数据/工具）的 AI-BOM、签名与变更通知缺乏统一标准；以及红队统计、第三方评估可信度与法律保留/删除冲突。引用这些材料时需标注证据类型与时间，合规判断需法务确认。

## 单元阅读顺序与检查方式

1. [风险分类与使用政策](unit:app.product.safety.policy)：手算 5×5 分档、严重度下限、成本阈值 $p^*$、多点漏放与残余风险优先级；检查是否把政策落到入口/工具/输出并有 owner、规则与测试。
2. [输入输出护栏与内容过滤](unit:app.product.safety.guardrails)：手算基率精确率、级联 TPR/FPR/成本、阈值似然比、过拒与 RAG 上下文 ASR；检查误杀/漏检样本、阈值依据与对抗校准。
3. [隐私、数据最小化与合规](unit:app.product.safety.privacy)：手算保留体积、字段最小化判据、删除残余、成员推断探针优势与第三方期望损失；检查删除 fan-out、访问控制、处理者与权利响应。
4. [审计、事件响应与供应链](unit:app.product.safety.governance)：手算审计可重建率、检测投资回报、供应链暴露、事件分级与红队样本量；检查审计字段/哈希链、事件流程、AI-BOM/版本锁定与上线门禁。

检查方式：给定一个带检索与工具的助手，能否在一天内列出风险矩阵、三个拦截点的规则与阈值、基率与级联成本、数据流与删除残余、审计事件 schema 与事件分级？能否从线上现象（拦截大多是正常请求、删除后仍召回、供应商变更导致漂移、事故无法追溯）定位到具体单元并用数字验证？完成标准是能独立复算四个单元的手算示例，并说明前提、失效条件与非法律意见边界。
