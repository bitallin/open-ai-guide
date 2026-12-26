---
uid: app.rag.arch
kind: topic
title: RAG 架构演进
description: 把 Naive、Advanced、Modular、Adaptive、检索增强微调与生成式检索/排序放进同一条技术与证据管线，比较六种架构/路线的机制、误差、成本与适用边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“RAG 怎么做”在工程现场常有两种极端回答：一种是把 top-5 向量召回结果拼进提示词，另一种是把改写、多路召回、重排、压缩、迭代核验、路由和领域微调全部堆上。两种回答都可能失败——前者在查询表达失配、噪声证据或跨段推理时准确率骤降，后者延迟、成本和组件耦合快速上升，且单点优化未必换来端到端收益。本主题要回答的核心问题是：**面对给定语料、查询分布与预算，应如何编排检索与生成的时序、轮次、证据粒度与反馈，以及何时应把检索增强写入训练？**

六个单元沿“决策自由度与生成范式”展开：前五个单元围绕固定两段管线、检索前后增强、模块化、自适应与检索增强微调；第六个单元考察生成式检索/排序这一前沿分支：固定两段管线 -> 增加检索前后处理与迭代 -> 把能力拆成可组合模块 -> 让每个查询按需决定是否检索、检索几轮 -> 把检索监督写进参数（REPLUG 训练检索器或 RAFT 训练生成器）。每一级都增加能力，也同步增加延迟、成本、误差面与评估难度。学完本模块，你应能：

1. 画出五种架构的组件、数据流与反馈回路，指出检索噪声、冗余、查询失配和错误传播发生在哪一段。
2. 对触发条件、token 预算、重排/迭代/路由/微调成本写出公式并手算，判断性能上限由召回还是生成决定。
3. 依据更新频率、查询规模、时效、权限、引用要求与延迟预算选择架构，并说明为什么不是越复杂越好。
4. 设计端到端与分阶段结合的评测，识别把检索收益误归因于微调、把随机波动当成组件增益等反例。
5. 比较生成式检索/排序（语义 ID、自回归输出）与传统检索/交叉编码器的更新、校准、成本与回退边界。

## 知识树：六个单元的分工

六个单元不是六种互斥产品，而是同一设计空间里决策点逐步增多的五种模式，加上一条生成式检索/排序的前沿分支。下表给出分工与边界：

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 不负责的内容 |
| --- | --- | --- | --- | --- |
| 1 | [Naive RAG：索引、检索与生成](unit:app.rag.arch.naive) | 最简离线索引与在线拼接管线如何工作？误差如何逐段相乘？ | 条件生成/边缘化、token 预算、误差传播与 FiD 逐文档编码 | 不展开解析、分块算法与向量索引参数 |
| 2 | [Advanced RAG：检索前后增强](unit:app.rag.arch.advanced) | 改写、多查询、重排、压缩、迭代如何提升证据质量？ | 召回并集、重排候选上限、压缩盈亏与迭代收益递减 | 不展开重排模型结构与混合融合打分 |
| 3 | [Modular RAG 与可编排模块](unit:app.rag.arch.modular) | 如何把检索、融合、记忆与后处理解耦成可组合流程？ | 模块契约、任务模式、DAG 编排与配置评测成本 | 不讨论自主规划循环与工具协议 |
| 4 | [自适应与按需检索](unit:app.rag.arch.adaptive) | 何时不检索、何时单步、何时多步？路由错误如何代价化？ | 路由决策、阈值/回退、Adaptive-RAG 与 Self-RAG 机制 | 不展开 Agentic 多代理与 RL 搜索策略 |
| 5 | [检索增强微调（REPLUG 与 RAFT）](unit:app.rag.arch.finetune) | 何时应训练模型使用检索，而不是只在推理时拼接？ | REPLUG 似然监督、RAFT 抗干扰数据、RAG 与微调总成本 | 不展开优化器、LoRA/QLoRA 与 SFT 通用方法 |
| 6 | [生成式检索与生成式排序：语义 ID、校准与生产边界](unit:app.rag.arch.generative) | 能否让模型直接生成文档 ID/排序？更新、校准与成本边界在哪？ | 语义 ID/约束解码、生成式排序偏差、强基线对照与退出条件 | 不展开大规模训练细节；不主张替代成熟索引 |

<figure class="theory-figure">
<svg viewBox="0 0 760 210" role="img" aria-labelledby="arch-map-title arch-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="arch-map-title">RAG 架构演进：五个核心单元与生成式扩展</title>
<desc id="arch-map-desc">从左到右为朴素检索拼接、高级检索前后增强、模块化编排、自适应按需检索与检索增强微调，前四者属于推理期编排，最后一项把检索监督写入训练。</desc>
<defs><marker id="arch-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<text x="20" y="36" font-size="11" fill="#586779">推理期编排：检索时机 · 轮次 · 证据粒度 · 反馈</text>
<rect x="16" y="64" width="136" height="78" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="28" y="88" font-weight="700">1 Naive</text><text x="28" y="110" font-size="10.5" fill="#586779">切分 · 嵌入 · top-k</text><text x="28" y="126" font-size="10.5" fill="#586779">拼接上下文生成</text>
<rect x="164" y="64" width="136" height="78" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="176" y="88" font-weight="700">2 Advanced</text><text x="176" y="110" font-size="10.5" fill="#586779">查询改写 · 重排</text><text x="176" y="126" font-size="10.5" fill="#586779">压缩 · 迭代补证</text>
<rect x="312" y="64" width="136" height="78" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="324" y="88" font-weight="700">3 Modular</text><text x="324" y="110" font-size="10.5" fill="#586779">模块契约 · 融合</text><text x="324" y="126" font-size="10.5" fill="#586779">记忆 · 有向流程</text>
<rect x="460" y="64" width="136" height="78" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="472" y="88" font-weight="700">4 Adaptive</text><text x="472" y="110" font-size="10.5" fill="#586779">按需检索 · 路由</text><text x="472" y="126" font-size="10.5" fill="#586779">反思标记 · 回退</text>
<rect x="608" y="64" width="136" height="78" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="620" y="88" font-weight="700">5 检索增强微调</text><text x="620" y="110" font-size="10.5" fill="#586779">REPLUG · RAFT</text><text x="620" y="126" font-size="10.5" fill="#586779">似然监督 · 抗噪</text>
<text x="316" y="184" font-size="11" fill="#586779">训练期：把检索使用方式写入参数，与推理期管线互补</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#arch-map-arrow)">
<path d="M152 103 H162"/><path d="M300 103 H310"/><path d="M448 103 H458"/><path d="M596 103 H606"/>
</g>
</svg>
<figcaption>图 1：五种 RAG 架构按检索时机、编排方式与训练侧介入逐步展开，箭头表示能力叠加方向而非简单替代。</figcaption>
</figure>

## 在技术演进主线中的位置

这条线起于 [RAG 原始论文](source:rag-2020)（同行评议，NeurIPS 2020）：它让预训练检索器与生成器联合微调，用边缘化把文档分布与生成分布耦合起来；几乎同期的 [FiD](source:fid-2020)（同行评议，EACL 2021）把每篇文档独立编码后在解码器融合，缓解长上下文拼接压力。二者奠定了“检索 + 生成”的两种基本耦合方式，但当时尚未形成后来工程语境中的固定管线。

[2023 年 RAG 综述](source:rag-survey-2023)（综述，2023）把技术谱系整理为 Naive、Advanced、Modular 三阶段，随后 [Modular RAG](source:modular-rag-2024)（预印本，2024）用 LEGO 式模块与流程视角重新组织系统；[Adaptive-RAG](source:adaptive-rag-2024)（同行评议，NAACL 2024）和 [Self-RAG](source:self-rag-2023)（同行评议，ICLR 2024）把“是否检索、检索几次”交给分类器或反思标记；[RAFT](source:raft-2024)、[REPLUG](source:replug-2023) 与 [RAG vs Fine-tuning 案例研究](source:rag-vs-finetune-2024)（均为预印本，2024/2023）则把检索监督写进训练与选型讨论；[Best Practices 消融](source:rag-best-practices-2024)（同行评议，EMNLP 2024）用组件组合实验和 [RAG 综述 2024](source:rag-survey-2024)（预印本综述，2024）一起提醒：性能取决于完整管线、数据与成本，而非堆叠组件。完整脉络见 [信息检索与 RAG 演进主线](story:app.rag)。

## 先修、关联与岗位路线

硬先修是 [稠密检索与表示](topic:app.rag.dense)（查询/文档编码、双塔与对比训练）和 [文档解析、分块与索引](topic:app.rag.index)（解析、分块粒度、上下文增强与增量更新）；[信息检索基础](topic:app.rag.ir) 提供 BM25、召回与 nDCG 等底座。软关联包括 [上下文工程](topic:app.prompt.context)（窗口预算、位置效应、压缩与 RAG/长上下文取舍）、[Agentic RAG](topic:app.rag.agentic)、[证据核验、引用与幻觉](topic:app.rag.grounded)、[监督微调与指令数据](topic:core.posttrain.sft)、[参数高效微调与蒸馏](topic:core.posttrain.peft) 及 [检索与 RAG 评估](topic:app.rag.eval)。方向导航见 [信息检索与 RAG](branch:app.rag)，岗位对应 [RAG 与搜索算法工程师](path:rag-search)、[LLM 应用工程师](path:llm-app) 与 [Agent 应用工程师](path:agent-app)。

边界必须清晰：解析、分块与增量索引属于 [文档解析、分块与索引](topic:app.rag.index)；重排模型与多阶段打分属于 [重排与学习排序](topic:app.rag.rerank)；引用正确性、验证与冲突裁决属于 [证据核验、引用与幻觉](topic:app.rag.grounded)；自主规划、多跳循环与 RL 检索策略属于 [Agentic RAG](topic:app.rag.agentic)；优化器、LoRA 与通用 SFT 机制属于 [监督微调与指令数据](topic:core.posttrain.sft) 与 [参数高效微调与蒸馏](topic:core.posttrain.peft)。本主题只处理架构编排、检索与生成耦合以及检索增强训练的取舍。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1 -> 2 -> 3 -> 4 -> 5 顺序，每个单元至少复算一个手算示例（误差传播乘积、多查询并集、重排 token、路由成本、REPLUG/RAFT 成本与盈亏平衡）。

**路线 B（面试与选型）**：先记住“何时检索、检索几轮、证据如何进上下文、是否训练模型”四个决策轴，再用更新频率、查询规模、权限与引用要求筛选架构；准备至少三个反例：检索越多不一定越好、重排不能补救漏召回、自适应路由本身会错。

**路线 C（研究/前沿）**：精读原始论文与 2024 年后的综述、消融与基准，核对模型、检索器、top-k、分块长度、评测集与裁判设置，区分预印本最佳结果与可复现规律。

可观察成果：① 给定语料与负载，能画出一条明确的 RAG 流程并估算 token、延迟、成本与误差上限；② 能在 Naive、Advanced、Modular、Adaptive 与检索增强微调之间做出有依据的取舍，写出评测与回退方案；③ 能解释每个组件的失效条件，判断一次收益来自召回、排序、上下文组织还是训练数据，而不是只报“提升了”。

## 研究前沿与开放问题

2024 年后的主要进展把“固定管线”推向“可组合、可路由、可训练并持续评估”。证据上既有同行评议工作（[Adaptive-RAG](source:adaptive-rag-2024)、[Self-RAG](source:self-rag-2023)、[Best Practices](source:rag-best-practices-2024)，会议为 NAACL 2024、ICLR 2024 与 EMNLP 2024），也有预印本与综述（[Modular RAG](source:modular-rag-2024)、[RAFT](source:raft-2024)、[RAG vs Fine-tuning](source:rag-vs-finetune-2024)、[RAG 综述 2024](source:rag-survey-2024) 与 [Agentic RAG 综述](source:agentic-rag-survey-2025)，2025 综述）。[REPLUG](source:replug-2023) 与 [RAG 原始论文](source:rag-2020) 提供训练侧与早期联合微调的基础。

开放问题集中在四类：**路由与反馈的可靠性**——如何用可校准的置信度决定检索/不检索/多步，避免错误决策造成的遗漏或多余调用；**联合评测与归因**——如何把检索召回、重排、上下文组织与训练数据的贡献分开，避免配置混淆；**更新与可治理性**——微调把行为/格式固化进参数或检索器后，事实更新、删除、时效与权限如何与外部索引和混合 RAG 协同；**成本与边界**——长上下文、Agentic 搜索、多模态检索与按需检索各自在什么负载下优于固定管线。上述工作的结论均依赖各自的数据集、模型、检索配置与评测口径，不能直接当作普适最优。

## 单元阅读顺序与检查方式

1. [Naive RAG：索引、检索与生成](unit:app.rag.arch.naive)：复算 token 预算与三段误差传播，说明 FiD 为什么按文档编码。
2. [Advanced RAG：检索前后增强](unit:app.rag.arch.advanced)：复算多查询并集收益、重排候选上限与压缩盈亏，写出迭代停止条件。
3. [Modular RAG 与可编排模块](unit:app.rag.arch.modular)：画出模块契约与 DAG，比较固定管线与模块化编排的成本和一致性风险。
4. [自适应与按需检索](unit:app.rag.arch.adaptive)：用混淆矩阵复算路由的期望成本/准确率与回退触发条件。
5. [检索增强微调（REPLUG 与 RAFT）](unit:app.rag.arch.finetune)：复算 REPLUG 多次前向、RAFT 数据规模与“RAG vs 微调”盈亏平衡查询量。
6. [生成式检索与生成式排序](unit:app.rag.arch.generative)：手算语义 ID 空间/冲突、列表式重排与交叉编码器成本、logprob 校准反例，设计强基线与退出条件。

检查方式：任给一组语料规模、查询分布、延迟与预算约束，能否在十分钟内写出对应架构的 token/成本公式、指出最可能的失效点并给出评测对照？能否解释“加了重排但答案变差”“路由上线后成本反而上升”“微调后仍答旧政策”等现象？完成标准是能独立复算各单元手算示例，并说清其前提与失效边界。
