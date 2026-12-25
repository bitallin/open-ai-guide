---
uid: app.rag.index
kind: topic
title: 文档解析、分块与索引
description: 从异构文档的版面解析到分块、上下文增强与元数据索引，解释索引管线如何决定 RAG 的证据质量、更新成本与权限边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 RAG 系统的答案上限，往往在模型读到问题前已被决定：合并单元格被解析成错乱字形；合同里「上述期限」的块找不到主语；刚撤回的文档因缺版本与权限字段仍在索引。检索、重排与生成只能在索引给出的候选上工作，原始文档到检索单元之间的有损变换会向下游传播。

本模块回答：异构文档如何解析为带结构文本？长文档如何切成可匹配、可引用、成本可控的单元？孤立块如何补回语境？元数据与版本如何支撑多租户、增量更新与删除传播？目标是索引不仅“找得到”，还要“找得对、引得回、改得动、删得净”。

学完你应能：① 选择解析与版面恢复路线并设计抽检；② 推导块数、存储、切缝与粒度权衡；③ 推导上下文前缀、父子块与晚分块的成本收益；④ 设计元数据契约、过滤下推、增量与删除级联。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [文档解析与版面结构](unit:app.rag.index.parsing) | 解析 PDF/扫描件/表格/脚注为带结构文档树；Docling/Nougat、误差传播与抽检 |
| 2 | [分块策略与粒度](unit:app.rag.index.chunking) | 块长、重叠、结构/语义/命题粒度；块数/存储/切缝/信噪比与策略对比 |
| 3 | [上下文增强、父子块与晚分块](unit:app.rag.index.contextual) | 前缀 token、父子块预算、晚分块计算倍数与 ROI；不重复块长公式 |
| 4 | [元数据、多字段索引与增量更新](unit:app.rag.index.metadata) | 字段契约、过滤下推、哈希增量、删除与撤权级联 |

<figure class="theory-figure">
<svg viewBox="0 0 620 92" role="img" aria-labelledby="idx-map-t idx-map-d" xmlns="http://www.w3.org/2000/svg">
<title id="idx-map-t">索引管线四单元</title>
<desc id="idx-map-d">解析、分块、上下文增强、元数据增量四阶段，元数据与版本贯穿。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="10" width="142" height="44" rx="6" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="28">1 解析与版面</text>
<rect x="160" y="10" width="142" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="170" y="28">2 分块与粒度</text>
<rect x="316" y="10" width="142" height="44" rx="6" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="326" y="28">3 上下文增强</text>
<rect x="472" y="10" width="144" height="44" rx="6" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="482" y="28">4 元数据与增量</text>
<text x="4" y="80" font-size="10" fill="#586779">元数据与版本（doc_id、权限、哈希）贯穿四阶段，支撑过滤、引用与删除传播。</text>
</g>
</svg>
<figcaption>图 1：四单元依次为解析、分块、上下文增强与元数据增量，元数据与版本贯穿管线。</figcaption>
</figure>

依赖：1 的版面结构是 2 的边界，2 的块数决定 3 的代价，4 的哈希/版本影响 2 的边界稳定性与 3 的缓存失效；建议按 1→2→3→4 学习后回看。边界：视觉检索归 [多模态与长文档 RAG](topic:app.rag.multimodal)，索引与过滤 ANN 归 [向量索引与近似最近邻](topic:app.rag.ann)，词项归 [信息检索基础](topic:app.rag.ir)，嵌入归 [稠密检索与表示](topic:app.rag.dense)，生产治理归 [生产化与治理](topic:app.rag.production)。

## 在技术演进主线中的位置

早期 RAG 把文档固定长度切分、嵌入、建库；简单但切缝破坏语境、解析错误无记录、索引无法版本化。随着多租户与持续更新，索引变成需要解析质量、上下文表示、元数据与增量传播的系统：

- **解析**：[Nougat](source:nougat-2023)（同行评议，ICLR 2024；arXiv 2023）端到端页面转 Markdown，[Docling Technical Report](source:docling-2024)（技术报告，2024）封装版面与表格模型；[MM-RAG Survey](source:mmrag-survey-2025)（预印本综述，2025）并列文本化与视觉表示。
- **粒度与上下文**：[Dense X Retrieval](source:dense-x-2023)（同行评议，EMNLP 2024；arXiv 2023）显示粒度影响检索；上下文前缀（[工程博客](source:anthropic-contextual-retrieval)，2024，非同行评议）与晚分块（[预印本](source:late-chunking-2024)，2024）分别改文本与改编码，都受成本与窗口约束。
- **可治理索引**：Pinecone 文档（[索引](source:pinecone-index-docs)、[删除](source:pinecone-delete-docs)，官方文档，2025）给出命名空间、过滤与按元数据删除；[Production RAG guide](source:llamaindex-production)（官方文档，2025）强调检索/合成块解耦与元数据过滤。

完整脉络见 [信息检索与 RAG 演进主线](story:app.rag)。本模块处于 IR 基础之后、ANN/混合/重排之前。

## 先修、关联与岗位路线

**硬先修**：[信息检索基础](topic:app.rag.ir)（词项匹配与相关性指标决定解析/分块为何影响召回）。**关联**：[向量索引与近似最近邻](topic:app.rag.ann) 与其 [过滤检索、更新与删除](unit:app.rag.ann.filter) 消费块并下推过滤；[多模态与长文档 RAG](topic:app.rag.multimodal) 承接页面图像与长文档；[生产化与治理](topic:app.rag.production) 的 [增量索引与删除传播](unit:app.rag.production.lifecycle) 与 [权限、多租户](unit:app.rag.production.permission) 承接组织策略；[检索与 RAG 评估](topic:app.rag.eval)、[证据核验与引用](topic:app.rag.grounded) 消费块与引用。

**岗位路线**：[RAG 与搜索算法工程师](path:rag-search) 核心基础、[LLM 应用工程师](path:llm-app) RAG 核心、[多模态算法工程师](path:multimodal) 版面与长文档入口、[Agent 应用工程师](path:agent-app) 工具知识库先修；也支撑 [推理优化工程师](path:inference) 的容量估算。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，建立解析输入契约、块粒度与成本、上下文增强选择、元数据与删除传播；读完 4 后回看 2 的边界稳定与 3 的版本绑定。

**路线 B（线上诊断）**：召回不到 → 查解析是否丢表格/脚注/顺序（1）与分块切缝/过碎（2）；命中但缺条件 → 查上下文增强与父子块（3）；命中旧版、跨租户或删不净 → 查元数据与删除传播（4）；召回正常而答错 → 转重排、上下文工程与引用核验。

**路线 C（研究/审计）**：对每个“提升 X%”核对文档类型、块长、模型、top-$k$、评测集与证据类型；复算块数、存储、切缝、前缀 token 倍数与增量重嵌入量。

**成果**：① 独立复算块数、存储、切缝与上下文 token 倍数；② 为手册/对话/表格语料设计解析抽检、分块与上下文增强；③ 写出元数据契约、过滤下推与哈希增量/删除流程；④ 识别“解析器够准”“块越大越全”“前缀全上”“删向量就删干净”等错误前提。

## 研究前沿与开放问题

2024–2026 年沿三条线并行：

- **解析**：Docling（技术报告，2024）与 Nougat（同行评议，ICLR 2024；arXiv 2023）分别代表模块化版面/表格管线与端到端页面模型，MM-RAG 综述（2025）并列文本化与视觉表示。开放：表格/脚注/公式保真、结构级评估、页面模型解析的幻觉检测。
- **粒度与上下文**：Dense X（同行评议，EMNLP 2024；arXiv 2023）把命题级粒度带入设计；上下文前缀（工程博客，2024，非同行评议）与晚分块（预印本，2024）分别改文本与改编码，都受块长、模型、缓存与窗口约束。开放：自适应粒度、选择性加前缀、前缀幻觉检测、与词项/混合检索及增量更新结合。
- **元数据与治理**：Pinecone 文档（官方文档，2025）提供过滤、命名空间与删除语义但以最终一致为主；生产指南（LlamaIndex，2025）强调检索/合成块解耦与元数据过滤；[RAG Does Not Work for Enterprises](source:rag-enterprises-2024)（预印本，2024）强调数据安全与集成；[CacheProbe](source:cacheprobe-2026)（研讨会论文，SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）把提示缓存隔离带入权限传播。开放：过滤下推、可验证删除与撤权 SLA、schema 演进、增量边界稳定、页面级元数据。

## 单元阅读顺序与检查方式

1. [文档解析与版面结构](unit:app.rag.index.parsing)：先读。检查各解析路线的失效、误差向块/编号/字段的传播与分层抽检。
2. [分块策略与粒度](unit:app.rag.index.chunking)：检查块数、重叠膨胀、切缝概率与信噪比；手算 6,000 token 文档在 512/64 下的块数与 FP16 存储；解释“召回升但答案正确率降”。
3. [上下文增强、父子块与晚分块](unit:app.rag.index.contextual)：检查前缀无缓存/缓存 token 当量、父子块存储与 8k 预算、晚分块注意力约 $K$ 倍与窗口，并用失败样本做 ROI。
4. [元数据、多字段索引与增量更新](unit:app.rag.index.metadata)：检查必存字段与缺失后果、选择性与后过滤/精确扫描代价、全量/文档级/块级重嵌入量及版本修正、撤权/删除级联与暴露窗口。

**检查方式**：给定语料、文档类型、模型与 SLO，能否在十分钟内写出块数/存储、切缝、前缀 token 倍数、父子块上下文、增量重嵌入量与删除窗口算式？给定“表格答错列”“召回有答案却答错”“换模型后成本暴涨”“撤回文档仍被引用”，能否按 1→4 定位并回退？完成标准是独立复算四单元算例、说明假设与边界，并判断与 [向量索引与近似最近邻](topic:app.rag.ann)、[多模态与长文档 RAG](topic:app.rag.multimodal)、[生产化与治理](topic:app.rag.production) 的分工。
