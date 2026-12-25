---
uid: app.rag.multimodal
kind: topic
title: 多模态与长文档 RAG
description: 从版面表格公式解析、ColPali 与 VisRAG 页面视觉检索、LongRAG 与 RAPTOR 长文档聚合，到多模态证据融合与引用，解释各路线如何按信息损失、索引成本与延迟取舍。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

企业文档的关键内容常不在干净正文里：毛利率在跨页表格，适用条件在脚注，趋势在图表纵轴，签章靠页面图像判断。只抽纯文本再切块会丢掉表格行列、公式结构与图表空间关系；被删内容不会出现在检索结果里，模型只能凭语言先验补写。即使文本完整，200 页文档的跨章问题也无法靠单个 512 token 块回答，而全文塞进长上下文会遇到位置偏置、证据遗漏与成本激增。

本主题讨论**知识以 PDF、幻灯片、扫描件、表格、公式与图像形态存在时，如何完成“解析—检索—聚合—融合生成”全链路**；它要求每个环节回答：为保留关键证据，愿意付出多少索引体积、上下文 token 与延迟，何时退回更便宜的文本路线。

学完本模块，你应能：

1. 解释版面分析、表格结构、公式转 LaTeX 与图像保留解决的信息损失，估算页面图像、OCR 与解析的存储和计算代价。
2. 推导 ColPali 式页面多向量的 patch 数、向量维、存储与 MaxSim 成本，比较其与 VisRAG 整页单向量、文本块检索的边界。
3. 计算长检索单元、摘要树与多证据聚合的 token 账本，设计包含位置偏置与证据遗漏率的评测。
4. 设计多模态证据清单、一致性校验、引用与路由决策，识别“视觉检索无解析损失”“长上下文替代检索”“引用有链接即有支持”等误区。

## 知识树：四个单元的分工

四个单元按“输入如何进入系统 → 如何被检索 → 长文档如何聚合 → 证据如何融合生成”递进；前三者处理证据形成与召回，第四个处理融合与可验证输出。

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [版面、表格与图像解析](unit:app.rag.multimodal.parsing) | 表格、公式、图表与扫描件如何变成可检索结构或保留页面图像？ | 版面/表格/公式解析、OCR 误差与页面图像代价；不展开分块与视觉嵌入 |
| 2 | [视觉检索与页面嵌入](unit:app.rag.multimodal.visual) | 为什么以及怎样直接对页面图像编码与检索？ | ColPali 多向量 + MaxSim、VisRAG 整页表示、分辨率/存储/延迟推导 |
| 3 | [长文档检索与分层聚合](unit:app.rag.multimodal.longdoc) | 跨章问题如何用长检索单元、摘要树与多证据聚合回答？ | LongRAG 式长单元、分层摘要树、证据覆盖与位置偏置报告 |
| 4 | [多模态融合与生成](unit:app.rag.multimodal.ragpipe) | 文本、图像、表格证据如何对齐、校验、送模与引用？ | 证据清单、视觉 token 预算、融合方式、一致性校验、路由与引用 |

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="mm-map-title mm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mm-map-title">多模态与长文档 RAG 四个单元的分工</title>
<desc id="mm-map-desc">四个单元从左到右依次是版面表格公式解析、视觉检索与页面嵌入、长文档分层聚合、多模态融合与生成，箭头表示证据从页面进入索引再到答案的流向。</desc>
<defs><marker id="mm-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<text x="18" y="30" font-size="11" fill="#586779">离线：解析与建索引</text>
<text x="438" y="30" font-size="11" fill="#586779">在线：检索、聚合与融合</text>
<rect x="14" y="52" width="162" height="96" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="26" y="78" font-weight="700">1 解析</text>
<text x="26" y="100" font-size="10.5" fill="#586779">版面 · 表格 · 公式</text>
<text x="26" y="118" font-size="10.5" fill="#586779">OCR · 页面图像保留</text>
<text x="26" y="136" font-size="10.5" fill="#586779">Docling / Nougat</text>
<rect x="200" y="52" width="162" height="96" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="212" y="78" font-weight="700">2 视觉检索</text>
<text x="212" y="100" font-size="10.5" fill="#586779">页面图像嵌入</text>
<text x="212" y="118" font-size="10.5" fill="#586779">ColPali 多向量</text>
<text x="212" y="136" font-size="10.5" fill="#586779">VisRAG 整页单元</text>
<rect x="386" y="52" width="162" height="96" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="398" y="78" font-weight="700">3 长文档聚合</text>
<text x="398" y="100" font-size="10.5" fill="#586779">长检索单元</text>
<text x="398" y="118" font-size="10.5" fill="#586779">分层摘要树</text>
<text x="398" y="136" font-size="10.5" fill="#586779">跨章多证据覆盖</text>
<rect x="572" y="52" width="174" height="96" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="584" y="78" font-weight="700">4 融合与生成</text>
<text x="584" y="100" font-size="10.5" fill="#586779">证据清单 · 一致性</text>
<text x="584" y="118" font-size="10.5" fill="#586779">视觉 token 预算</text>
<text x="584" y="136" font-size="10.5" fill="#586779">模态来源引用</text>
<text x="18" y="186" font-size="11" fill="#586779">路由：按页面类型、查询类型与预算选择文本化、视觉检索或混合路径</text>
<text x="18" y="210" font-size="11" fill="#586779">输出：带页码/区域/模态来源的答案；冲突时并列或拒答</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#mm-map-arrow)">
<path d="M176 100 H198"/><path d="M362 100 H384"/><path d="M548 100 H570"/>
</g>
</svg>
<figcaption>图 1：多模态与长文档 RAG 的证据流，前两单元决定页面如何进入索引，后两单元决定证据如何被聚合、校验与引用。</figcaption>
</figure>

边界：纯文本分块与晚分块归 [文档解析、分块与索引](topic:app.rag.index)；结构化查询与 RAPTOR 树细节归 [图检索与结构化 RAG](topic:app.rag.structured)；上下文预算与位置效应归 [上下文工程](topic:app.prompt.context)；引用、冲突与幻觉归 [证据核验、引用与幻觉](topic:app.rag.grounded)；视觉编码器架构归 [视觉语言模型](topic:core.mm.vlm)。

## 在技术演进主线中的位置

多模态 RAG 是 2024 年后从文本中心检索分出的路线；[多模态 RAG 综述](source:mmrag-survey-2025)（预印本综述，2025）把任务拆为解析、检索、融合、生成与评估，并指出“先解析成文本”的每一步都在做有损选择。

演进主线有三条并行脉络。**解析路线**：[Docling](source:docling-2024)（技术报告，2024）式模块化版面/表格管线与 [Nougat](source:nougat-2023)（同行评议，ICLR 2024）式端到端学术页面模型，Docling 侧保留版面/表格结构与 JSON/Markdown；Nougat 侧输出带 LaTeX 的 Markdown，但表格结构与单元格锚点有限。**页面表示路线**：[ColPali](source:colpali-2024) 与 [VisRAG](source:visrag-2024)（均同行评议，ICLR 2025）把页面图像作为检索与生成单元，绕过 OCR 直接编码页面。**长文档路线**：[RAPTOR](source:raptor-2024)（同行评议，ICLR 2024）用递归聚类摘要树连接局部与全局，[LongRAG](source:longrag-2024)（预印本，2024）用长检索单元配合长上下文生成器减少检索次数；[Lost in the Middle](source:lost-middle-2023)（TACL 2024，同行评议）提醒长上下文存在位置偏置。完整脉络见 [信息检索与 RAG 演进主线](story:app.rag)。

## 先修、关联与岗位路线

硬先修是 [文档解析、分块与索引](topic:app.rag.index) 与 [视觉语言模型](topic:core.mm.vlm)。相关主题：[图检索与结构化 RAG](topic:app.rag.structured)、[RAG 架构演进](topic:app.rag.arch)、[证据核验、引用与幻觉](topic:app.rag.grounded)、[上下文工程](topic:app.prompt.context)、[提示设计基础](topic:app.prompt.basics) 与 [检索与 RAG 评估](topic:app.rag.eval)。视觉编码器与 token 预算见 [视觉表征与编码](topic:core.mm.vision)；文本嵌入训练见 [稠密检索与表示](topic:app.rag.dense)。

岗位对应 **多模态算法工程师**（[多模态算法工程师](path:multimodal)）、**RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）与 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）；方向导论见 [信息检索与 RAG](branch:app.rag)。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1 → 2 → 3 → 4 顺序，完成四组手算——解析与表格 token 账本、448×448 页面的 patch/存储/MaxSim 成本、长文档单元数与摘要树成本、视觉 token 预算与管线延迟分解。

**路线 B（方案选型）**：拿一份真实文档，回答四问：页面是否有可靠文本层；关键证据在表格、公式还是图表；是否需要跨章多证据；输出对引用定位与延迟的要求，据此选择路线。

**路线 C（研究与诊断）**：精读 ColPali、VisRAG、LongRAG、RAPTOR 与综述，核对骨干模型、分辨率、top-$k$、单元长度、生成模型与评测集；把线上失败分解为解析损失、检索缺失、聚合遗漏、模态冲突或引用错误。

可观察成果：① 能写出页面图像、向量、上下文 token 与成本的估算式并说明假设；② 能画出带路由、证据清单、一致性检查与引用的流程并说明各分支失效条件；③ 能设计同时报告覆盖率、证据遗漏率、位置分箱准确率与引用支持率的评测。

## 研究前沿与开放问题

2024–2026 年的代表性工作集中在三条线。**页面表示**：[ColPali](source:colpali-2024) 与 [VisRAG](source:visrag-2024)（均同行评议，ICLR 2025）证明直接页面图像检索可行，但存储、分辨率与页级粒度仍是约束；[多模态 RAG 综述](source:mmrag-survey-2025)（预印本综述，2025）整理了两条路线的对照。**长文档聚合**：[LongRAG](source:longrag-2024)（预印本，2024）与 [RAPTOR](source:raptor-2024)（同行评议，ICLR 2024）分别从长检索单元与摘要树切入；[RAG or Long-Context](source:rag-longcontext-2024)（EMNLP 2024，同行评议）与 [In Defense of RAG](source:in-defense-rag-2024)（预印本，2024）讨论检索与长上下文的成本收益边界。**长上下文利用**：[Lost in the Middle](source:lost-middle-2023)（TACL 2024，同行评议）、[RULER](source:ruler-2024)（同行评议，COLM 2024）与 [NoLiMa](source:nolima-2025)（同行评议，ICML 2025）指出字面匹配测得的“有效窗口”常小于标称窗口。

开放问题：① 表格/图表/公式的检索粒度与引用定位；② 视觉多向量索引的成本与自适应分辨率；③ 跨章证据覆盖率指标与摘要树增量更新；④ 图表与文本冲突时的裁决与拒答边界；⑤ 视觉 token 压缩与引用核验如何避免“引用存在但不支持结论”。结论均依赖模型、语料与评测配置，不能把单篇预印本当作普适规律。

## 单元阅读顺序与检查方式

1. [版面、表格与图像解析](unit:app.rag.multimodal.parsing)：识别纯文本抽取丢失的信息，复算 OCR/解析成本与页面图像保留代价。
2. [视觉检索与页面嵌入](unit:app.rag.multimodal.visual)：复算 ColPali patch/存储/MaxSim 成本，说明 VisRAG 整页单元与文本块的分工。
3. [长文档检索与分层聚合](unit:app.rag.multimodal.longdoc)：复算长单元与摘要树的 token 账本，写出遗漏率与位置偏置报告。
4. [多模态融合与生成](unit:app.rag.multimodal.ragpipe)：完成视觉 token 预算、管线延迟、冲突检测与路由盈亏平衡计算。

检查方式：给定页面类型、查询类型、延迟与预算，能否在十分钟内给出“文本化/视觉/混合”路线、token 与存储估算及失败判据？能否解释“OCR 准确但表格错”“页面召回对但用错列”“长上下文加入后跨章更差”“引用了图片但答非所问”？完成标准是独立复算四组手算并说清前提与边界。
