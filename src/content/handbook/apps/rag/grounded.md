---
uid: app.rag.grounded
kind: topic
title: 证据核验、引用与幻觉
description: 从引用生成、后验核验、冲突仲裁到原子事实评估，建立判断 RAG 回答是否有证据支持、可追溯与应否拒答的理论框架与学习路线。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“检索到了”不等于“答对了”，“答对了”也不等于“有依据”。一个 RAG 系统可能在检索缺失时靠参数记忆给出无出处的回答，可能忠实引用一份过期政策，可能把两份正式文件各自摘要后折中，或在证据充足时补出上下文没有的数字。**本模块回答四件事：如何让每个事实陈述可追溯到支持证据，如何事后检查与修订，冲突或证据不足时如何裁决与拒答，以及如何细粒度度量幻觉。**

学完本模块，你应能：

1. 写出句级引用与后验校验流程，区分引用存在、正确与支持结论，计算引用召回、精度与声明级支持率。
2. 解释 CoVe、RARR、CRAG 的核验机制，估算校验器误差、调用成本与停止条件。
3. 对文档冲突、记忆冲突与时效版本差异做适用性过滤与可审计裁决，推导拒答/澄清的覆盖率—错误成本阈值。
4. 用原子事实分解、FActScore、RAGTruth 风格标注与混淆矩阵评估幻觉，识别粒度、裁判偏差与样本量影响。

## 知识树：四个单元的分工

四个单元按“绑定证据 → 核验与修订 → 冲突与拒答 → 幻觉分解与评估”递进，前者为后者提供输入，评估再回流校准前序策略。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [引用生成与句级归因](unit:app.rag.grounded.citation) | 引用怎么生成、对齐与评估？ | 句级引用、ALCE 召回/精度、严格支持与声明级指标、CiteGuard 后验校验；不展开核验回路 |
| 2 | [事实验证与一致性检查](unit:app.rag.grounded.verify) | 生成后如何检查、修订与停止？ | CoVe、RARR、CRAG、校验器误差、成本与停止条件；不展开冲突裁决 |
| 3 | [冲突、时效与拒答](unit:app.rag.grounded.conflict) | 证据冲突/不足时信谁、答不答？ | 冲突分类、适用性过滤、裁决矩阵、拒答与覆盖率权衡；不重复核验算法 |
| 4 | [幻觉分解与原子事实评估](unit:app.rag.grounded.halluc) | 如何分解、标注与度量幻觉？ | FActScore、RAGTruth 标注、粒度/裁判误差/检测指标与三段归因 |

<figure class="theory-figure">
<svg viewBox="0 0 760 120" role="img" aria-labelledby="gr-map-title gr-map-desc" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="12" fill="#152234">
<title id="gr-map-title">证据核验主题的四个单元与证据流</title>
<desc id="gr-map-desc">四个单元依次为引用生成与句级归因、事实验证与一致性检查、冲突时效与拒答、幻觉分解与原子事实评估。</desc>
<defs><marker id="gr-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g>
<rect x="8" y="30" width="170" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="54" font-weight="700">1 引用生成与句级归因</text>
<rect x="200" y="30" width="170" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="212" y="54" font-weight="700">2 事实验证与修改</text>
<rect x="392" y="30" width="170" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="404" y="54" font-weight="700">3 冲突、时效与拒答</text>
<rect x="584" y="30" width="168" height="58" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="596" y="54" font-weight="700">4 幻觉分解与评估</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#gr-map-arrow)">
<path d="M178 59 H198"/><path d="M370 59 H390"/><path d="M562 59 H582"/><path d="M668 88 V106 H93 V90"/>
</g>
</svg>
<figcaption>图 1：四个单元沿引用生成、核验修订、冲突拒答与幻觉评估分工，评估结果回流到前序环节。</figcaption>
</figure>

边界：本主题只处理“回答与证据是否支持、冲突与评估”的机制。检索、重排与索引归 [RAG 架构演进](topic:app.rag.arch)；通用评估指标与基准归 [检索与 RAG 评估](topic:app.rag.eval)；提示层思考归 [推理提示与反思](topic:app.prompt.reasoning)；安全与真实性理论归 [生成质量评估](topic:ev.eval.generation) 与 [对齐问题与理论](topic:ev.safe.alignment)。

## 在技术演进主线中的位置

在 [从词项匹配到证据治理：检索增强生成的演进主线](story:app.rag) 中，早期工作先让外部证据进入模型：[WebGPT](source:webgpt-2021)（预印本，arXiv 2021）用浏览时收集 references 与人类偏好训练带引用回答；[ALCE](source:alce-2023)（同行评议，EMNLP 2023）把带引用生成变成可复现任务与自动评估，发现最佳模型在 ELI5 上仍有约一半生成未被所引内容完整支持。

随后分化出三条线：**核验与修订**（[CoVe](source:cove-2023) 同行评议 ACL Findings 2024、[RARR](source:rarr-2023) 同行评议 ACL 2023 与检索回退 [CRAG](source:crag-2024) 预印本 2024）；**冲突与拒答**（[Knowledge Conflicts for LLMs: A Survey](source:knowledge-conflicts-2024) 同行评议 EMNLP 2024 区分 context–memory、inter-context 与 intra-memory）；**细粒度幻觉评估**（[FActScore](source:factscore-2023) 同行评议 EMNLP 2023、[RAGTruth](source:ragtruth-2024) 同行评议 ACL 2024、[RAGChecker](source:ragchecker-2024) 同行评议 NeurIPS 2024）。当前“检索—重排—带引用生成—评测”主流管线中，本主题承担最后一道证据治理；2025 年 [CiteGuard](source:citeguard-2025)（预印本，页面标注 ACL 2026 主会接收）把引用校验推进为检索感知的归因对齐。

## 先修、关联与岗位路线

**先修**：[RAG 架构演进](topic:app.rag.arch)；引用单元还需 [文档解析、分块与索引](topic:app.rag.index)；指标背景读 [检索与 RAG 评估](topic:app.rag.eval) 与 [忠实度、答案相关与上下文利用](unit:app.rag.eval.generation)。**关联**：[行为控制与安全后训练](topic:core.posttrain.behavior)、[生成质量评估](topic:ev.eval.generation)、[对齐问题与理论](topic:ev.safe.alignment)、[自适应与按需检索](unit:app.rag.arch.adaptive)。

**岗位**：[RAG 与搜索算法工程师](path:rag-search)（核心阶段：重排、生成与证据核验）、[LLM 应用工程师](path:llm-app)（RAG 与工具增强）与 [Agent 应用工程师](path:agent-app)。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，先掌握引用三层指标，再学 CoVe/RARR/CRAG 的核验回路与停止条件，接着做冲突裁决矩阵与拒答阈值，最后用原子事实分解与 RAGTruth 检测指标收束。

**路线 B（线上诊断）**：先分检索缺失、证据误读与生成无依据：查金标证据入上下文率、上下文支持率、冲突率与无依据率；检索缺失回到检索与分块，证据到位却冲突/无依据则加引用绑定、NLI/LLM 核验与约束生成，误拒多则查校验器校准与阈值；冲突证据先做权限/范围/版本过滤。

**路线 C（研究/平台）**：精读 ALCE、FActScore、RAGTruth、RAGChecker 与 CiteGuard，核对数据、模型、分解器、裁判与指标口径。

**可观察成果**：① 设计句级引用与后验校验流程，区分引用召回、ALCE 精度、严格支持与声明级支持；② 手算裁决矩阵、拒答阈值与历史时点反转，写出校验器残余错误、期望收益与停止条件；③ 按 FActScore/RAGTruth 口径报告粒度、裁判误差、置信区间与一致性，并把失败归因到检索、误读或生成。

## 研究前沿与开放问题

2024–2026 的前沿有三条：**词级标注**——[RAGTruth](source:ragtruth-2024)（同行评议，ACL 2024）提供近 18,000 条 RAG 响应的词/跨度级标注与类型分析；**声明级诊断**——[RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）用 claim 级指标分开诊断检索与生成；**引用归因与后验校验**——[CiteGuard](source:citeguard-2025)（预印本，2025，页面标注 ACL 2026 主会接收）把引用评估表述为与人类作者引用一致，在 CiteME 上 68.1% 对人工 69.2%。基础侧有 FActScore 与 ALCE（均为 EMNLP 2023 同行评议），应用侧有 CRAG（预印本，2024）与 [RAG 综述](source:rag-survey-2024)（arXiv 2024）。

开放问题：原子事实分解稳定性与跨语言泛化；LLM 裁判校准、误差抵消与人工抽检配比；多有效引用下的归因评估；时间/版本/范围冲突基准与“覆盖率—选择性错误率—成本”曲线；预算感知停止条件与误拒代价；词级检测器向真实分布、多模态与长文档迁移；与投毒、隐私删除传播等安全治理的交叉（见 [生产化与治理](topic:app.rag.production)）。

## 单元阅读顺序与检查方式

1. [引用生成与句级归因](unit:app.rag.grounded.citation)：手算引用存在率、召回、ALCE 精度、严格支持率与声明级支持率，解释单条错误引用为何可能不降低 precision，并比较标题级与句子级引用的核验时间。
2. [事实验证与一致性检查](unit:app.rag.grounded.verify)：写出 CoVe 四步、RARR 检索修订、CRAG 三路动作，手算残余错误、CRAG 混淆矩阵与停止轮次，说明 NLI、LLM 裁判与人工抽检的误差和成本。
3. [冲突、时效与拒答](unit:app.rag.grounded.conflict)：对证据表做适用性过滤与裁决评分，处理历史时点查询，并用 $p>1-c_{\mathrm{abs}}/c_{\mathrm{err}}$ 解释拒答阈值与覆盖率变化。
4. [幻觉分解与原子事实评估](unit:app.rag.grounded.halluc)：区分内在/外在幻觉与 RAGTruth 子类，手算原子事实支持率、裁判偏差与置信区间、跨度级指标和标注一致率，并把错误归因到检索、误读或生成。

**检查方式**：给一个 8 句回答与若干证据，能否在十分钟内完成“拆声明 → 引用三层指标 → 冲突裁决 → 核验成本/停止条件 → 原子事实与检测指标”的复核？给定线上失败案例，能否判断是检索缺失、证据误读、生成无依据、引用错配还是冲突未决，并给出可观察的修复指标？论文口径仍回到各单元来源核对。
