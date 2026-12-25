---
uid: app.product.delivery
kind: topic
title: "需求、交付与体验"
description: "把 LLM 能力交付为可信产品：从任务边界与失败代价，到可纠正交互、影子/金丝雀节奏、SLO 运营与 trace/事故响应，形成可测量的产品交付闭环。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

模型 API 只提供一次概率性输出，离“可信产品”还差五道关：值不值得做、用户能不能纠错、改动怎样安全上线、上线后怎样运营、出了事故怎样追踪与复盘。很多项目败在任务边界没写清、交互把未核实内容当承诺、变更无法归因回滚、运营只盯可用性而看不见任务成功率与单位成本、事故时没有 trace 与版本证据。本模块把“需求—交互—迭代—运营—可观测性”组织成可测量的交付链，每一步都要求指标、失败判据与可复算模型。

学完本模块，你应能：

1. 用任务成功率、时间节省、错误成本与可逆性定义问题，划清规则、检索、生成与人工的边界并算盈亏平衡。
2. 设计流式呈现、停止/重生成/编辑、来源与置信披露、结构化澄清与错误恢复。
3. 用原型、影子、金丝雀与分阶段放量推动变更，聚焦单变量并保留版本与回滚点。
4. 用 SLI/SLO、单位成功成本、反馈回流与质量漂移持续运营，跟进模型与供应商更新。
5. 用 trace/span、采样/脱敏、仪表盘、告警/回滚/无责复盘建立可追溯的生产证据链。

## 知识树：五个单元的分工

五个单元沿“先定义、再设计、后发布、持续运营、闭环观测”递进。

| 顺序 | 知识单元 | 核心问题 | 关键产出与边界 |
| --- | --- | --- | --- |
| 1 | [需求定义与任务边界](unit:app.product.delivery.problem) | 值不值得做？失败代价与接管点在哪？ | 净增益、盈亏平衡、容错度、澄清/拒答阈值；不展开交互 |
| 2 | [交互设计与期望管理](unit:app.product.delivery.ux) | 如何让概率性输出可理解、可核实、可纠正？ | 流式/阶段状态、编辑/撤销、ECE 与披露阈值、接管入口 |
| 3 | [原型、实验与上线节奏](unit:app.product.delivery.iteration) | 如何证明变更变好并安全放量？ | 影子配对检验、金丝雀检测概率、单变量、版本元组与回滚 |
| 4 | [运营、成本与持续改进](unit:app.product.delivery.ops) | 上线后怎样持续看质量、成本与反馈？ | 复合 SLO、单位成功成本、预算/异常告警、反馈回流 |
| 5 | [可观测性、追踪与事故响应](unit:app.product.delivery.observability) | 如何追到单次请求并支撑复盘？ | trace/span 与 GenAI 字段、采样/脱敏、漂移回放、无责复盘 |

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="delivery-map-title delivery-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="delivery-map-title">需求、交付与体验主题的五个单元</title>
<desc id="delivery-map-desc">五个单元依次为需求定义与任务边界、交互设计与期望管理、原型实验与上线节奏、运营成本与持续改进、可观测性追踪与事故响应，后一阶段使用前一阶段的判据与数据并形成闭环。</desc>
<defs><marker id="delivery-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="40" width="136" height="72" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="62">1 需求与边界</text><text x="18" y="84" font-size="10" fill="#586779">净增益 · 容错 · 接管</text>
<rect x="162" y="40" width="136" height="72" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="172" y="62">2 交互与期望</text><text x="172" y="84" font-size="10" fill="#586779">流式 · 编辑 · 披露</text>
<rect x="316" y="40" width="136" height="72" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="326" y="62">3 迭代与上线</text><text x="326" y="84" font-size="10" fill="#586779">影子 · 金丝雀 · 回滚</text>
<rect x="470" y="40" width="136" height="72" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="480" y="62">4 运营与成本</text><text x="480" y="84" font-size="10" fill="#586779">SLO · 反馈 · 漂移</text>
<rect x="624" y="40" width="128" height="72" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="634" y="62">5 观测与事故</text><text x="634" y="84" font-size="10" fill="#586779">trace · 采样 · 复盘</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#delivery-arrow)">
<path d="M144 76 H160"/><path d="M298 76 H314"/><path d="M452 76 H468"/><path d="M606 76 H622"/>
</g>
<path d="M688 112 V128 H76 V112" stroke="#586779" stroke-width="1.4" fill="none" stroke-dasharray="5 4" marker-end="url(#delivery-arrow)"/>
<text x="318" y="142" font-family="sans-serif" font-size="10" fill="#586779">线上反馈、失败轨迹与回放证据回流需求与迭代</text>
</svg>
<figcaption>图 1：五个单元沿需求、交互、迭代、运营与观测递进，线上反馈与失败轨迹回流到需求与下一轮迭代。</figcaption>
</figure>

边界：本主题不重复 [应用评估与质量门禁](topic:app.product.eval) 的评测统计与门禁算法、[应用安全、隐私与合规](topic:app.product.safety) 的护栏与合规政策、[应用架构与路由](topic:app.product.architecture) 的路由缓存实现、[记忆与用户状态](topic:app.product.memory) 的记忆机制，以及 [信息检索与 RAG](branch:app.rag) 的检索算法；Agent 运行时观测与审计归 [追踪、审计与成本](topic:agt.infra.observability)，评测统计理论归 [统计显著性与不确定性](topic:ev.eval.stats)。

## 在技术演进主线中的位置

早期（2020–2023）应用把提示拼进一次 API 调用，问题集中在计费、流式与限流；中期（2023–2024）RAG、工具调用与评估兴起，团队建固定评测集、裁判与护栏，但常把“评测通过”当上线；当前（2024–2026）重点转向评测门禁、灰度发布、在线反馈与可观测性：影子/金丝雀、SLO 与错误预算、trace 与 GenAI 语义约定把产品、评估与运维连成闭环。完整阶段与来源节点见 [LLM 应用工程演进主线](story:app.product)。竞争点从“能不能接模型”转为“能否证明变更变好、出事能定位与回滚、成本与体验可度量”。

## 先修、关联与岗位路线

硬先修是 [应用评估与质量门禁](topic:app.product.eval)：基线、分层评测与门禁都依赖它。关联 [应用架构与路由](topic:app.product.architecture)（网关、路由、缓存与降级）、[应用安全、隐私与合规](topic:app.product.safety)（隐私、删除与合规）、[信息检索与 RAG](branch:app.rag)、[Agent 与多轮任务评估](topic:ev.eval.agent) 与 [统计显著性与不确定性](topic:ev.eval.stats)。岗位路线上，本主题是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）产品交付能力的核心，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）在可控上线与运营上的基础。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4→5 阅读，先算清任务盈亏平衡，再设计交互与恢复，随后掌握影子/金丝雀样本量、SLO 与单位成本、trace 采样与事故时间线。

**路线 B（线上诊断）**：用户投诉质量或延迟时，先看观测单元的 trace、p95/p99、TTFT 与检索命中，再回到运营单元归因与漂移分层，最后用迭代单元影子/回滚处理变更；交互问题回到 UX 的披露阈值与恢复成本。

**路线 C（评审）**：把五个单元的公式与清单当评审表——任务卡是否有失败代价与接管点、交互是否有纠正与证据、发布是否单变量与可回滚、运营是否有 SLO 与反馈闭环、观测是否有采样/脱敏与审计日志。

可观察成果：① 写出含成功率、失败损失、复核与接管的卡片并手算盈亏平衡；② 设计可停止、可编辑、可核实、可接管的交互并定义指标；③ 推导影子/金丝雀样本量与错误预算，写出发布清单与整包回滚；④ 定义复合 SLO、单位成功成本、反馈回流与漂移判定；⑤ 画出 trace/span、采样/脱敏、告警与无责复盘流程。

## 研究前沿与开放问题

前沿集中在四条线：工作流与 Agent 边界（[Building effective agents](source:anthropic-agents-2024)，工程博客，2024，未经同行评议）建议从简单方案起步；人机协作与不确定披露（[Human Interface Guidelines: Machine learning](source:apple-hig-ml)，官方设计指南，2025；[People + AI Guidebook](source:pair-guidebook)，设计指南/书，2019；[Microsoft HAX Toolkit](source:microsoft-hax)，交互设计工具包，2022）强调可纠正与人工接管；可观测性与反馈闭环（[Semantic Conventions for Generative AI Systems (GenAI)](source:otel-genai)，开放标准，2025；[Langfuse Documentation](source:langfuse-docs) 与 [Create strong empirical evaluations](source:anthropic-develop-tests)，官方文档，2025）把 trace、prompt、数据集与评估连接；事故与风险管理（[Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3)](source:nist-sp-800-61r3)，技术报告/官方报告，2025；[Site Reliability Engineering](source:sre-book)，教材，2016）提供错误预算与无责复盘骨架。

开放问题：概率性质量的 SLO；不确定提示的校准与过度依赖；低流量与长周期任务的影子/金丝雀与回放；多模型、多租户、多缓存层成本归因；供应商静默更新与版本兼容检测；可观测数据的隐私、采样与长时留存冲突。

## 单元阅读顺序与检查方式

1. [需求定义与任务边界](unit:app.product.delivery.problem)：复算盈亏平衡、复核阈值、容错度与分层样本量，写出任务卡。
2. [交互设计与期望管理](unit:app.product.delivery.ux)：复算 TTFT/TPOT 预算、ECE、披露阈值与恢复成本，设计可纠正交互。
3. [原型、实验与上线节奏](unit:app.product.delivery.iteration)：复算影子样本量、金丝雀检测概率与错误预算，写出发布清单与回滚演练。
4. [运营、成本与持续改进](unit:app.product.delivery.ops)：复算复合 SLO、单位成功成本、缓存收益与漂移显著性，设计反馈回流。
5. [可观测性、追踪与事故响应](unit:app.product.delivery.observability)：设计 trace 树、采样/脱敏策略，复算 p99、残余 PII 与 MTTR，演练复盘。

检查方式：给定场景与成本/流量假设，能否在 30 分钟内算出盈亏平衡、交互延迟与恢复预算、影子/金丝雀样本量、单位成功成本、SLO 燃烧与 trace 采样成本，并指出回滚/接管触发条件？完成标准是能独立复算各单元手算示例、说明假设失效时的现象，并用指标验证每个决定。
