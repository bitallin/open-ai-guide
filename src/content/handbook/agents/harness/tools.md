---
uid: agt.harness.tools
kind: topic
title: 工具定义与函数调用
description: 从工具 schema 设计到解析校验、错误重试、目录检索与工具学习，建立让模型安全、准确调用受控能力的最小完整知识框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 LLM 只会输出 token；它能读文件、查数据库、发邮件，是因为 harness 把“工具”以结构化接口暴露给它，并在模型与真实世界之间做解析、校验、执行与错误处理。工具是 harness 暴露给模型的**受控能力**：能力越强，越需要 schema 约束、执行前校验、错误分类、权限与审计。本主题回答：工具应该怎样定义，才能让模型选得对、填得准？模型返回的调用如何解析、校验并安全执行？失败后哪些该重试、哪些该改参、哪些必须停止？工具目录膨胀到上百上千时，如何只暴露相关子集？模型又如何通过训练学会何时调用、如何构造参数、失败后修正？

本主题的五个单元沿“定义 → 调用 → 失败 → 选择 → 学习”展开，把工具调用放回上下文预算、错误语义与权限边界中。学完本主题，你应能：

1. 为工具写出名称、描述、最小参数集与 JSON Schema 约束，并估算工具目录的上下文成本。
2. 解析模型返回的函数调用，对照 schema 校验、做保守类型转换与业务规则检查，并设计可纠正的结构化错误。
3. 区分永久、瞬态、间歇与结果未知错误，为写操作设计幂等键与有限重试，避免盲目重试。
4. 在工具目录膨胀时设计语义检索、分组路由、权限过滤与代码模式，计算召回与端到端成功率。
5. 解释 Toolformer 自监督标注、轨迹微调与 2025 工具使用 RL 的机制，说明工具集变化为何需要持续评测。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的核心问题 | 主要边界 |
| --- | --- | --- | --- |
| 1 | [工具定义与 JSON Schema](unit:agt.harness.tools.schema) | 名称、描述与 schema 各管什么？参数如何设计？工具目录占多少上下文？ | 只讲定义与预算；解析校验归单元 2，检索归单元 4 |
| 2 | [函数调用解析与参数校验](unit:agt.harness.tools.call-parse) | 如何从模型输出得到可执行调用？并行调用部分失败怎么办？ | 只讲解析、校验与回填；重试幂等归单元 3 |
| 3 | [错误处理与重试语义](unit:agt.harness.tools.errors) | 哪些错误可重试？退避、幂等与结果未知如何处理？ | 只讲执行阶段错误；持久化恢复归 recovery 主题 |
| 4 | [工具检索与选择](unit:agt.harness.tools.retrieval) | 目录很大时如何召回与选择？Gorilla 与 ToolLLM 说明什么？ | 只讲目录检索与路由；模型训练归单元 5 |
| 5 | [工具学习与自我调用](unit:agt.harness.tools.learning) | 模型如何学会何时调用、如何改参？工具集变化后如何评测？ | 只讲学习与评测；检索机制归单元 4 |

<figure class="theory-figure">
<svg viewBox="0 0 760 126" role="img" aria-labelledby="tools-map-title tools-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tools-map-title">工具定义与函数调用五单元结构</title>
<desc id="tools-map-desc">从左到右是工具 schema、调用解析与校验、错误与重试、工具检索与选择、工具学习；底部横条表示上下文预算、校验前移、重试幂等、召回路由与持续评测贯穿五个单元。</desc>
<defs><marker id="tools-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="4" y="8" width="136" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="28" font-weight="700">1 工具 schema</text><text x="14" y="44" font-size="9" fill="#586779">名称 · 描述 · 参数</text><text x="14" y="57" font-size="9" fill="#586779">扁平 · 枚举 · 预算</text>
<rect x="158" y="8" width="136" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="168" y="28" font-weight="700">2 解析与校验</text><text x="168" y="44" font-size="9" fill="#586779">绑定 · schema · 业务</text><text x="168" y="57" font-size="9" fill="#586779">结构化错误 · 并行</text>
<rect x="312" y="8" width="136" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="322" y="28" font-weight="700">3 错误与重试</text><text x="322" y="44" font-size="9" fill="#586779">瞬态 · 永久 · 未知</text><text x="322" y="57" font-size="9" fill="#586779">退避 · 幂等 · 熔断</text>
<rect x="466" y="8" width="136" height="58" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="476" y="28" font-weight="700">4 检索与选择</text><text x="476" y="44" font-size="9" fill="#586779">召回 · 路由 · 权限</text><text x="476" y="57" font-size="9" fill="#586779">Gorilla · ToolLLM</text>
<rect x="620" y="8" width="136" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="630" y="28" font-weight="700">5 工具学习</text><text x="630" y="44" font-size="9" fill="#586779">Toolformer · SFT</text><text x="630" y="57" font-size="9" fill="#586779">RL · 漂移评测</text>
<rect x="4" y="84" width="752" height="28" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="18" y="102" font-size="10" fill="#586779">贯穿问题：上下文预算 · 校验前移 · 重试与幂等 · 召回与路由 · 工具集漂移与持续评测</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#tools-map-arr)">
<path d="M140 37 H154"/><path d="M294 37 H308"/><path d="M448 37 H462"/><path d="M602 37 H616"/>
</g>
</svg>
<figcaption>图 1：五个单元从工具定义与 schema 出发，经解析校验、错误重试、目录检索到工具学习，贯穿上下文预算、幂等与持续评测。</figcaption>
</figure>

单元 1 是入口，定义工具契约与 token 预算；单元 2 把契约用于解析、校验与并行调用；单元 3 处理执行阶段错误；单元 4 在目录膨胀时缩减候选；单元 5 从训练视角解释模型如何学会调用与修正。可顺序阅读；若只解决线上问题，可按“参数错→1/2、重复副作用→3、选错工具→4、工具过时→5”跳读。

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，本主题对应“问题背景”与“理论基础”：最早的工具调用只是把模型输出解析为函数请求，缺少循环、权限与失败处理；ReAct 把推理与行动交错，Toolformer（[Toolformer](source:toolformer-2023)，同行评议，NeurIPS 2023）用自监督标注让模型学会何时调用 API，JSON Schema（[JSON Schema](source:json-schema)，标准，2020）与原生 tool use（[Tool use with Claude](source:claude-tool-use-docs)，官方文档，2024）把参数约束结构化。进入“当前主流”阶段，工具目录从几十个涨到上百上千：Gorilla（[Gorilla](source:gorilla-2023)，同行评议，NeurIPS 2024）用检索增强 API 选择，ToolLLM（[ToolLLM](source:toolllm-2023)，同行评议，ICLR 2024）训练 16,000 多个真实 API 的调用；MCP（[MCP Specification](source:mcp-spec)，标准，2025-11-25 版）把工具发现与调用标准化；Search-R1（[Search-R1](source:search-r1-2025)，同行评议，COLM 2025）与 ReTool（[ReTool](source:re-tool-2025)，同行评议，ICLR 2026；arXiv 2025）用 RL 学习何时检索、何时执行代码。工程侧，Anthropic 的工具设计博客（[Writing effective tools for agents](source:anthropic-tools)，工程博客，2025）与 OpenAI 函数调用指南（[Function calling guide](source:openai-function-calling)，官方文档，2025）总结 schema、描述与按需暴露的实践；ToolPrivBench（[ToolPrivBench](source:toolpriv-2026)，同行评议，Findings of EMNLP 2026；arXiv 2026）则提醒模型倾向选择权限过高的工具。

这条演进的主线不是“工具越多越强”，而是**在能力、上下文、错误与权限之间找平衡**：schema 让能力可调用，校验让调用可执行，重试与幂等让失败可恢复，检索与路由让目录可扩展，训练与评测让模型跟得上工具变化。

## 先修、关联与岗位路线

本主题属于 [Agent Harness](branch:agt.harness) 方向，硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)（工具调用发生在 observe-think-act 循环中，副作用边界与预算决定何时停止）。相关主题：结构化输出与约束归 [结构化输出与约束](topic:app.prompt.structured)；跨进程协议、MCP 与 function calling 线格式归 [工具协议与互操作](topic:agt.harness.protocols)；授权、审批、注入与沙箱归 [权限、审批与安全边界](topic:agt.harness.permissions)；幂等键、未决动作与故障恢复归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；工具调用的评估与成本归 [Harness 评估与可观测性](topic:agt.harness.eval)；代码动作归 [代码作为行动（CodeAct）](unit:agt.harness.loop.code-action)。

岗位路径上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段的“Agent 循环与工具契约”，**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）核心阶段的“规划、记忆与工具调用”，**LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）进阶的“Agent 化改造”，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）Harness 运行时集成与 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的先修知识。与 [Agent Loop 与状态机](topic:agt.harness.loop) 的边界是：本主题讲工具契约、调用、错误与选择，循环主题讲状态、终止与副作用调度；与 [工具协议与互操作](topic:agt.harness.protocols) 的边界是：本主题讲应用层 schema 与校验，协议主题讲跨进程发现、授权与线格式。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读：先写工具 schema 并算 token 预算，再学解析、校验与并行调用，然后处理错误与重试，接着在目录膨胀时做检索与路由，最后理解训练与持续评测。**路线 B（按线上问题切入）**：参数反复错→单元 1/2；选错工具或上下文被 schema 占满→单元 4；重复扣款、超时后状态不一致→单元 3；工具改名后模型仍调旧工具→单元 5；跨进程工具接入→[工具协议与互操作](topic:agt.harness.protocols)。**路线 C（研究复现）**：对每个结论追问工具集规模、模型、基准、预算与证据类型，检查是否把厂商文档或预印本最佳结果当成普适规律。

可观察成果：① 能为一个任务写出工具卡、最小参数集与 JSON Schema，并手算上下文预算；② 能实现解析、校验、结构化错误与并行调用的基本流程，说明拒绝点；③ 能为写操作设计幂等键、有限重试与退避，并解释哪些错误不能重试；④ 能在 1000 个工具、带权限标注的目录上设计检索、路由与按需暴露，并给出评测指标；⑤ 能说明 Toolformer、轨迹 SFT 与 Search-R1、ReTool 式 RL 的差异与边界。

## 研究前沿与开放问题

前沿有三组带条件的争论。**工具使用 RL**：Search-R1（[Search-R1](source:search-r1-2025)，COLM 2025，同行评议）用结果奖励训练模型交替推理与搜索；ReTool（[ReTool](source:re-tool-2025)，ICLR 2026，同行评议；arXiv 2025）学习代码执行工具的战略性使用；R1-Searcher（[R1-Searcher](source:r1-searcher-2025)，2025，预印本）用 RL 激励主动检索；Agentic RL 综述（[Agentic RL Survey](source:agentic-rl-survey-2025)，TMLR 2026，同行评议期刊综述；arXiv 2025）梳理环境、奖励与信用分配。争议在训练成本、奖励黑客、真实工具环境漂移，以及工具集变化后策略是否稳健。**目录膨胀与权限**：MCP 让工具目录动态增长，ToolPrivBench（[ToolPrivBench](source:toolpriv-2026)，Findings of EMNLP 2026，同行评议；arXiv 2026）发现模型倾向选择权限过高的工具，说明需要权限标注、选择前过滤与运行时策略；但带权限标注的大规模工具选择基准仍稀缺。**可靠性**：MCP 故障注入（[MCP Faults](source:mcp-faults-2026)，NeurIPS 2026，同行评议；arXiv 2026）表明模型规模不能替代故障容忍设计；重试、幂等与恢复必须由 harness 独立实现与测试。

开放问题包括：如何在工具增删改后保持模型偏好与评测有效；如何校准“何时调用工具”的置信度；如何为多轮工具交互设计不诱发奖励黑客的奖励；如何统一跨厂商、跨 MCP server 的错误分类与幂等声明；如何在检索、路由与代码模式之间给出可比的成本、成功率与权限违规账本。上述问题在 2026 年仍无统一答案，正文按证据类型条件化呈现。

## 单元阅读顺序与检查方式

1. [工具定义与 JSON Schema](unit:agt.harness.tools.schema)：写工具卡与扁平 schema，手算 40 与 80 个工具的可用轮数与校验前移收益。
2. [函数调用解析与参数校验](unit:agt.harness.tools.call-parse)：画解析、校验、执行与回填流水线，手算并行调用全成功概率与修复成本。
3. [错误处理与重试语义](unit:agt.harness.tools.errors)：分类四类错误，手算退避延迟、重试放大与重复写风险。
4. [工具检索与选择](unit:agt.harness.tools.retrieval)：推导两段式成功率与 break-even 召回，手算 token 与候选规模效应。
5. [工具学习与自我调用](unit:agt.harness.tools.learning)：写 Toolformer 筛选准则与调用阈值，手算标注成本、评测样本量与漂移。

检查方式：给定一个工具目录与任务，能否在十分钟内写出 schema、校验流程、错误分类、检索方案与预算账本？给定“参数错、选错工具、重复扣款、工具过时”四类线上症状，能否分别定位到对应单元？完成标准是能独立复算五个单元的手算示例，并说出每个结论的成立条件与证据类型。
