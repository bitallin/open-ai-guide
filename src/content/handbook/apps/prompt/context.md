---
uid: app.prompt.context
kind: topic
title: 上下文工程
description: 把上下文窗口当作有限预算资源，系统梳理 token 分配、位置偏置、压缩卸载与 RAG/长上下文取舍，形成可核算、可评测的上下文工程方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 200K 窗口里同时住着系统安全规则、工具定义、多轮历史、检索证据、PDF 页面与长报告预留。材料放得更多不等于答得更好：关键证据落在长上下文中部可能被忽略，旧工具输出会挤掉当前约束，高压缩比可能改写金额与引用，检索增强生成（Retrieval-Augmented Generation，RAG）与整库长读在成本、延迟、权限与更新上各有硬约束。本模块把上下文窗口视为**有限预算资源**，回答一个中心问题：在给定的 token 预算与延迟目标下，放什么、放哪里、怎么压、证据从哪里来，才能让模型稳定用上关键信息？

学完本模块，你应能：① 编制可复算的 token 预算表，监控 p95 余量与截断，并区分标称窗口与实测有效预算；② 用位置扰动诊断证据利用，设计首尾布局、干扰控制与引用核验；③ 在 token 压缩、摘要、结构化笔记与外部工件间选择，估算成本、理论失真与可恢复性；④ 按查询分布、语料规模、更新频率、权限与 SLO 比较 RAG、长上下文与混合路由，并设计 A/B。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [上下文窗口与预算分配](unit:app.prompt.context.window) | 输入输出如何共享窗口？超窗先砍谁？ | 预算等式、分阶段预算表、p95 截断、有效预算；不展开排序与压缩 |
| 2 | [位置效应与 Lost in the Middle](unit:app.prompt.context.position) | 证据存在，为何模型不用？ | U 形曲线、干扰稀释、夹心排序、位置扰动；不重算窗口与压缩成本 |
| 3 | [压缩、裁剪与记忆卸载](unit:app.prompt.context.compression) | 如何变小而不失真？ | LLMLingua/LongLLMlingua/ACON、硬字段保护、可恢复卸载、Manus 经验；不重复 RAG 经济 |
| 4 | [RAG 与长上下文的取舍](unit:app.prompt.context.rag-vs-long) | 证据整库长读还是检索筛选？ | 成本/延迟盈亏、召回上限、混合展开与路由、A/B；不展开索引与重排实现 |

四者是递进而非并列技巧：预算给出约束对象；位置解释“装得下”为何不等于“用得上”；压缩与卸载把有限空间让给高信号内容；RAG/长上下文取舍决定证据集合如何形成。只掌握一块会留下典型单点失效，例如预算清楚但证据在中部丢失、压缩省钱但数字被改写、演示很准但成本与权限不可持续。

<figure class="theory-figure">
<svg viewBox="0 0 760 210" role="img" aria-labelledby="ctx-map-title ctx-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ctx-map-title">上下文工程主题的四个知识单元</title>
<desc id="ctx-map-desc">四个方框从左到右依次为窗口与预算分配、位置效应与干扰、压缩与记忆卸载、RAG 与长上下文的取舍，箭头表示从容量账本到利用、压缩与证据来源的递进关系。</desc>
<defs><marker id="ctx-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="52" width="166" height="84" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="77">1 窗口与预算</text><text x="20" y="99" font-size="11" fill="#586779">输入+输出 · p95</text><text x="20" y="117" font-size="11" fill="#586779">截断优先级 · 有效预算</text>
<rect x="198" y="52" width="166" height="84" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="210" y="77">2 位置与干扰</text><text x="210" y="99" font-size="11" fill="#586779">Lost in the Middle</text><text x="210" y="117" font-size="11" fill="#586779">夹心排序 · 位置扰动</text>
<rect x="388" y="52" width="166" height="84" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="400" y="77">3 压缩与卸载</text><text x="400" y="99" font-size="11" fill="#586779">剪枝 · 摘要 · 工件</text><text x="400" y="117" font-size="11" fill="#586779">硬字段保护 · 缓存</text>
<rect x="578" y="52" width="174" height="84" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="590" y="77">4 RAG 与长上下文</text><text x="590" y="99" font-size="11" fill="#586779">成本 · 延迟 · 召回</text><text x="590" y="117" font-size="11" fill="#586779">混合展开 · 路由 · A/B</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#ctx-map-arrow)">
<path d="M174 94 H196"/><path d="M364 94 H386"/><path d="M554 94 H576"/>
</g>
</svg>
<figcaption>图 1：四个单元从窗口预算出发，依次处理位置利用、压缩卸载与证据来源取舍。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [从提示技巧到上下文工程](story:app.prompt) 主线中，上下文工程对应“核心瓶颈”：长上下文、多轮对话与外部数据让位置偏置、窗口预算、格式漂移成为主要矛盾，单次提示难以可靠完成多步工作，简单加长与堆叠指令只会抬高成本与噪声。到“技术突破”与“方法分化”，实践把窗口当预算并结合压缩、分段与检索，出现“继续优化上下文”“交给工作流与工具”“用 RAG 替代无限长上下文”等并行路线；当前主流是系统提示、少量示例、结构化输出与工具调用、检索上下文与评测门禁的组合。2024–2025 年的 RULER、NoLiMa、Context Rot、ACON 与 Manus 工程总结，把位置利用、有效预算、压缩失真与缓存命中推进为可测量的问题。

它与 [检索增强生成主线](story:app.rag) 在证据治理处交叉：检索从大语料筛选候选，降低位置偏置、成本与权限压力；长上下文承载完整章节或整篇材料，减少分块截断与召回漏；混合与路由把二者接起来。本主题不是 RAG 的替代或附属，而是决定二者如何分工、预算如何分配、证据如何摆放与压缩的上层方法。

## 先修、关联与岗位

硬先修是 [提示设计基础](topic:app.prompt.basics)，尤其 [指令结构与验收标准](unit:app.prompt.basics.instruction) 与 [提示失效模式与调试](unit:app.prompt.basics.failures)：预算必须保护目标、约束与验收标准，诊断决定该改检索、位置、压缩还是窗口。相关主题包括 [推理提示与反思](topic:app.prompt.reasoning)（草稿与思维链也占预算）、[RAG 架构演进](topic:app.rag.arch)（证据组织与更新治理）、[KV Cache 与自回归解码](topic:sys.inf.kv)（首 token 延迟与前缀缓存）与 [上下文管理、压缩与工件](topic:agt.harness.context)（Agent 运行时预算调度、压缩触发与工件）。

边界：本主题只讲提示与上下文输入层的预算、布局、压缩与证据取舍；KV 字节、分页与调度归 `sys.inf` 的推理主题，向量索引、分块、混合检索与重排算法归 `app.rag` 检索主题，工具协议、权限审批与运行时状态机归 `agt` 领域。岗位上是 [LLM 应用工程师](path:llm-app) 在上下文、工作流与安全阶段的核心能力，也是 [RAG 与搜索算法工程师](path:rag-search)、[推理优化工程师](path:inference) 的应用侧性能预算与 [Agent 应用工程师](path:agent-app) 的先修知识；方向归属 [Prompt Engineering 与 Context Engineering](branch:app.prompt)。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，每单元完成一次手算：32K 预算表与 p95 余量、6 条证据的夹心排序与干扰稀释、4 倍压缩的净成本与盈亏平衡、100K 语料的 RAG/长上下文成本与延迟对照。**路线 B（线上诊断）**：答案漏证据先分检索召回与位置利用；成本或 TTFT 高先看长度分布、p95、缓存；数字/引用错先查摘要与硬字段；更新/权限异常先查 RAG/长上下文边界、ACL 与缓存失效。**路线 C（研究与设计）**：核对论文的模型、语料、块数、提示、裁判与预算口径，在真实查询切片上做离线评测与线上 A/B。

可观察成果：① 独立完成预算表、p95 截断与有效预算测量；② 设计位置扰动、夹心排序、干扰控制与引用核验；③ 为任务选择压缩/摘要/工件并保证硬字段保留与每正确答成本可算；④ 在给定分布、更新/权限与 SLO 下比较 RAG、长上下文与混合并规划 A/B。这些对应知识数据中的主题成果“上下文预算与布局”与“压缩与 RAG/长上下文取舍”。

## 研究前沿与开放问题

- **有效长度与位置利用。** [RULER](source:ruler-2024)（同行评议，COLM 2024；arXiv 2024）在 17 个模型、13 类任务上显示 NIAH 近满分与长度增加后的性能下降并存，约一半模型在 32K 维持不住满意表现；[NoLiMa](source:nolima-2025)（同行评议，ICML 2025；arXiv 2025）去除字面匹配后，13 个模型中 11 个在 32K 低于短上下文基线 50%，GPT-4o 从 99.3% 降到 69.7%；[Context Rot](source:chroma-context-rot)（技术报告，2025）在 18 个模型上发现长度本身即导致简单任务性能非均匀退化；[Lost in the Middle](source:lost-middle-2023)（同行评议，TACL 2024）提供首尾优先、中部丢失的基础观察；[长上下文建模综述](source:longcontext-survey-2025)（综述，2025）汇总数据、架构、训练、基础设施与评测。开放问题是缺乏统一有效预算基准，机制与跨模型迁移仍未定。
- **压缩、缓存与上下文工程。** [LLMLingua](source:llmlingua-2023)（同行评议，EMNLP 2023）与 [LongLLMlingua](source:longllmlingua-2023)（同行评议，ACL 2024）奠定 token 级剪枝及问题感知重排压缩；[ACON](source:acon-2025)（同行评议，ICML 2026；arXiv 2025）用失败反馈优化压缩准则并蒸馏小压缩器，报告峰值 token 降低 26%–54%；[Effective context engineering](source:anthropic-context)（工程博客，一手，2025）与 [Context windows](source:anthropic-context-windows)（官方文档，2025）给出共享窗口、压缩、笔记、子代理与按需检索框架；[Manus 工程博客](source:manus-context-2025)（一手，2025-07-18）总结 KV-cache 命中、工具遮蔽、文件系统即上下文、错误保留与复述目标。争议在于保真度、硬字段保留与评估门禁尚未统一，论文结果与工程经验都需按任务与模型版本复测。
- **RAG 与长上下文取舍。** [RAG or Long-Context LLMs?](source:rag-longcontext-2024)（同行评议，EMNLP 2024 工业Track）报告资源充足时长上下文平均性能优于 RAG、RAG 成本优势明显，并提出 Self-Route 路由；[In Defense of RAG](source:in-defense-rag-2024)（预印本，2024）用保序 OP-RAG 报告检索块数—质量倒 U 形与甜点，主张以更少 token 胜整段长上下文。二者设置不同（平均 vs 甜点、不同检索器/任务/预算），不构成简单矛盾；工程方向是按查询切片混合、扩展与路由并用 A/B 验证。开放问题包括公平的同预算基准、路由校准与后备、块→章节→文档的最优扩展粒度、更新/ACL 与缓存共存，以及工具/子代理与提示层压缩的职责边界。

## 单元阅读顺序与检查方式

1. [上下文窗口与预算分配](unit:app.prompt.context.window)：完成一张 32K 或 64K 预算表，复算证据块数、p95 余量与截断率；检查是否保护安全规则、当前用户约束与输出预留，并给出溢出路由/拆分信号。
2. [位置效应与 Lost in the Middle](unit:app.prompt.context.position)：设计 5 桶位置扰动实验，复算夹心排序收益、干扰份额与样本量；区分“召回不到”与“召回但不用”，说明布局、重排、编号与引用核验如何配合。
3. [压缩、裁剪与记忆卸载](unit:app.prompt.context.compression)：复算 4–6 倍压缩的净成本、盈亏平衡与缓存命中成本；列出硬字段白名单、摘要校验、可恢复卸载与失真风险。
4. [RAG 与长上下文的取舍](unit:app.prompt.context.rag-vs-long)：计算 RAG 与长上下文的成本/延迟盈亏、Recall@k 与多跳上限；在质量下限下比较 RAG、LC 与混合的每正确答成本，写出 A/B 切片方案。

检查方式：给定模型窗口、查询分布、语料规模、更新与权限约束，能否在十分钟内写出预算、布局、压缩/卸载与证据来源方案，并给出成本、延迟、质量与失效条件的量化估计？能否解释“证据在上下文里不等于被使用”“压缩省钱不等于每正确答更便宜”“长上下文不是 RAG 的免费替代”？完成标准是能独立复算全部手算示例、写明假设与边界，并在自己的任务上设计可复现的小规模评测，而非背论文数字或直接套用单一方案。
