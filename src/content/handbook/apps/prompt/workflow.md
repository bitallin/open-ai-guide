---
uid: app.prompt.workflow
kind: topic
title: "从提示到工作流"
description: "单次提示不足时，如何用提示链、路由、重试回退与人工审批把任务编排成可控流程，并判断何时交给自主 Agent。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单次提示适合一次抽取或回答，复杂任务却要先规划、检索、生成与校验，部分还要调用工具或请人批准。全塞进一个提示会让指令、证据与格式争窗口；没有中间状态，错误无法在发生处拦截，也不能只重跑失败步骤。工作流把多步调用组织成可观察、可校验、可恢复的流程：拆分有契约的步骤，在边界做路由、校验、重试、降级与审批，保存产物以便审计与重放。核心张力是可控性与灵活性：[Building effective agents](source:anthropic-agents-2024)（官方工程博客，2024）把 workflow 定义为预定义代码路径编排模型与工具，把 agent 定义为模型动态决定流程与工具使用；[LangGraph Documentation](source:langgraph-docs)（官方文档，2026）把状态图、检查点与中断作为运行时抽象。

学完本模块，你应能：

1. 区分 workflow 与 agent，并判断何时用确定性流程、何时用自主 Agent。
2. 定义步骤契约、失败码、超时与并行合并，手算成功率、成本与延迟。
3. 设计带置信度与兜底的路由器，用混淆矩阵评估误路由。
4. 设计重试、退避抖动、幂等、校验修复、熔断与回退。
5. 设计人工审批的触发、上下文、状态机、持久恢复与审计，判断何时改交给 Agent。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [提示链与步骤编排](unit:app.prompt.workflow.chain) | 如何拆成可检查的步骤并组织并行分支？ | 契约、重放、串并行延迟与误差累积；不展开路由与重试 |
| 2 | [路由与分类](unit:app.prompt.workflow.routing) | 请求该进哪条提示、模型、工具或人工队列？ | 类别、置信度、阈值、兜底与审计；网关路由归应用架构 |
| 3 | [重试、校验与回退](unit:app.prompt.workflow.resilience) | 失败或输出错误时如何恢复或降级？ | 错误分类、退避、幂等、校验修复、熔断与回退；审批归人工单元 |
| 4 | [Human-in-the-loop 与审批](unit:app.prompt.workflow.hitl) | 哪些操作必须人批准，如何中断与恢复？ | 触发、上下文、状态机、检查点与审计；Agent 权限见 Agent Harness |

<figure class="theory-figure">
<svg viewBox="0 0 680 90" role="img" aria-labelledby="wf-t wf-d" xmlns="http://www.w3.org/2000/svg">
<title id="wf-t">工作流四单元</title>
<desc id="wf-d">四个单元依次为提示链与编排、路由与分类、重试校验回退、人工审批。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="4" y="20" width="140" height="46" rx="7" fill="#eef6f4" stroke="#057465"/>
<text x="16" y="48">1 链与编排</text>
<rect x="174" y="20" width="140" height="46" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="186" y="48">2 路由与分类</text>
<rect x="344" y="20" width="140" height="46" rx="7" fill="#fff7ea" stroke="#b57b22"/>
<text x="356" y="48">3 重试与回退</text>
<rect x="514" y="20" width="160" height="46" rx="7" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="526" y="48">4 人工审批</text>
</g>
<g stroke="#555" stroke-width="1.6">
<path d="M144 43 H172"/><path d="M314 43 H342"/><path d="M484 43 H512"/>
</g>
</svg>
<figcaption>图 1：步骤编排、路由分流、异常处理与人工审批四层控制共同构成可控工作流。</figcaption>
</figure>

边界上，本主题只讲应用侧的确定性编排。自主 Agent 的规划循环、终止条件与多代理模式归 [Agent Harness 模式](topic:agt.harness.patterns) 与 [Agent Harness 循环](topic:agt.harness.loop)，工具协议与权限归 [Agent Harness](branch:agt.harness)，服务层模型配额、负载均衡与网关路由属于 [应用架构与路由](topic:app.product.architecture)。前置的指令、示例与结构化输出见 [提示设计基础](topic:app.prompt.basics) 与 [结构化输出与约束](topic:app.prompt.structured)。

## 在技术演进主线中的位置

工作流是提示工程在单次调用达到边界后的延伸（[主线](story:app.prompt)）。结构化输出与函数调用先把结果变成程序可消费的契约；上下文工程把窗口当预算；自动优化把提示变成可版本化参数；仍不足时，工作流把规划、检索、校验与审批排成有边界流程。两个转折是接口标准化与运行时状态化：LangGraph 等框架把线程级状态、检查点、中断与恢复作为一等能力（[LangGraph Interrupts](source:langgraph-interrupts)，官方文档，2024；[LangGraph Persistence](source:langgraph-persistence)，官方文档，2024）；路由也从规则走向偏好数据训练（[RouteLLM](source:route-llm-2024)，同行评议，ICLR 2025）。当前主流是“系统提示与少量示例 + 结构化输出与工具调用 + 检索上下文 + 评测门禁 + 关键链路确定性编排”，局限是每增步骤都增加延迟、成本与调试维度，升级会改变失败分布。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics)（指令分层、示例）与 [结构化输出与约束](topic:app.prompt.structured)（Schema、解析校验、函数调用）：前者提供单步语汇，后者提供步骤间契约。关联主题包括 [上下文工程](topic:app.prompt.context)、[提示优化与自动提示](topic:app.prompt.optimization)、[提示注入与不可信输入](topic:app.prompt.injection)、[Agent Harness 模式](topic:agt.harness.patterns) 与 [应用架构与路由](topic:app.product.architecture)。岗位上是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的核心内容、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的先修，并与 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的多阶段检索管线相关。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，先画含路由、校验与审批的流程图，再逐单元补齐契约、阈值、退避与状态机；每单元用带数字的小例子复算成本与延迟。

**路线 B（线上诊断）**：端到端错但单步正常，查 [提示链与步骤编排](unit:app.prompt.workflow.chain) 的契约与合并；体验不一致，查 [路由与分类](unit:app.prompt.workflow.routing) 的混淆矩阵；偶发失败或重复扣款，查 [重试、校验与回退](unit:app.prompt.workflow.resilience) 的幂等键；卡在等待人工或重启丢失，查 [Human-in-the-loop 与审批](unit:app.prompt.workflow.hitl) 的检查点与状态机。

**路线 C（研究与架构）**：精读 Anthropic 的 workflow/agent 分类、LangGraph 文档、RouteLLM 与 RouterBench、MCP 故障注入研究，比较固定流水线与自主 Agent 的成本与可复现性。

完成后应能：① 画出带状态、超时、失败码与审批门的工作流；② 用期望值、混淆矩阵与排队模型手算成本与延迟；③ 解释 workflow 与 agent 边界并给出选择判据；④ 为关键步骤设计契约、重试、幂等、审批、持久化与审计。

## 研究前沿与开放问题

2024–2026 年前沿集中在四方面。**workflow 与 agent 的边界**：Anthropic 的工程博客（[Building effective agents](source:anthropic-agents-2024)，官方工程博客，2024）总结五种 workflow 模式并主张从简；固定流水线与自主 Agent 的优劣仍随任务与基准变化。**状态化运行时**：LangGraph 文档把检查点、线程与中断恢复写进运行时，工程问题延伸到重启、超时与审批过期后的状态一致。**模型路由**：RouteLLM 用偏好数据学习强弱路由（同行评议，ICLR 2025），2026 年综述梳理动态路由与级联（[Dynamic Model Routing and Cascading](source:model-routing-survey-2026)，预印本，2026）；争议在于价格与质量口径不可直接横比。**审批与审计**：人工审批从回调变为持久化状态节点，但跨框架的统一中断语义与审计标准仍缺。

开放问题：如何给出 workflow 与 agent 的可检验切换条件？如何建立统一的成本—质量模型，使路由、重试、并行与审批收益可相加？审批中断后如何保证与外部副作用恰好一次？如何评测中间产物而不只看最终答案？这些问题在 2026 年仍无统一答案。

## 单元阅读顺序与检查方式

1. [提示链与步骤编排](unit:app.prompt.workflow.chain)：写出含并行分支的链与每步契约、失败码、超时；手算成功率、串并行延迟与成本，判断是否过度拆分。
2. [路由与分类](unit:app.prompt.workflow.routing)：由成本与质量推导升级阈值；用混淆矩阵手算误路由影响并设计兜底。
3. [重试、校验与回退](unit:app.prompt.workflow.resilience)：区分瞬时与语义错误；手算期望尝试、退避延迟与幂等键避免的重复副作用，设计校验修复、熔断与回退。
4. [Human-in-the-loop 与审批](unit:app.prompt.workflow.hitl)：写触发条件与状态机；用损失阈值与排队模型计算何时值得审批、需要多少审核人，说明中断恢复、权限绑定与审计。

检查方式：给定“检索—生成—执行—审批”场景，能否在十分钟内画出带状态、超时、重试、幂等键与审批门的流程图，估算成功率、P95 延迟与人工排队时间？完成标准是能独立复算四个单元的手算示例并说清单位、前提与失效条件。
