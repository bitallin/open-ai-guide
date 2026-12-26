---
uid: "app.product.api"
kind: topic
title: "模型 API、流式与成本"
description: "从请求协议、流式增量、限流重试到 token 计费与缓存审计，建立可校验、可恢复、可归因的模型调用层设计框架。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

应用与概率模型之间只有一层可编程界面：模型 API。它看起来只是“发一段文本、收一段文本”，实际却决定了四类线上问题——字段与工具格式不匹配导致 400、流式半截 JSON 或断线没有状态、429/超时在重试中放大成拥塞、账单无法解释到功能与租户。协议、流式、韧性与成本相互耦合：缓存前缀改变首 token 延迟与输入计价，重试改变成本与幂等语义，流式取消决定输出 token 是否继续计费；任何一项单独优化都可能把问题推到另一项。

本模块把调用层当作可验证的系统边界：先把请求/响应规范化并记录版本与用量，再用事件状态机处理增量与取消，用错误分类、退避与幂等控制失败，最后用 token 账本、TTL、批处理与审计研究管理单位成本与隐私。学完模块，你应能设计一个可校验、可恢复、可归因的模型调用网关，而不只是写一个 API wrapper。

## 知识树：五个单元的分工

五个单元按“静态契约 → 动态传输 → 失败恢复 → 经济学与审计 → 长任务事件流/异步恢复”递进；后一单元使用前一单元产出的字段与状态，但不重复定义。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [消息、工具与多模态请求协议](unit:app.product.api.protocol) | 一次请求由哪些角色、工具、内容块与参数组成？ | 规范消息/工具/多模态块、采样与停止原因、token 预算、适配层与日志；不展开流式重组 |
| 2 | [流式输出与增量协议](unit:app.product.api.streaming) | 增量事件如何重组，取消/断线/半截 JSON 如何收尾？ | SSE 状态机、工具参数缓冲、TTFT/TPOT、取消与重试浪费；不重复字段定义 |
| 3 | [限流、重试与错误处理](unit:app.product.api.resilience) | 哪些错误可重试，怎样退避、超时、幂等与熔断？ | 错误分类、退避抖动、期望尝试与延迟、熔断降级、错误预算；不展开计费倍率 |
| 4 | [Token 计费、批处理与缓存](unit:app.product.api.cost) | 缓存、批处理与用量如何决定单位成本与隐私风险？ | 计费公式、TTL 与命中率、批处理、归因配额、缓存审计；不展开 KV 实现 |
| 5 | [Agent 任务事件流、取消与异步恢复](unit:app.product.api.agent-events) | 长任务如何推送进度、断线续传、取消并异步恢复？ | 任务/运行/事件信封、游标与重放、SSE/WS/Webhook/轮询取舍、取消/审批事件、幂等消费与背压 | 不重复单次 token 流重组与模型内部推理 |

<figure class="theory-figure">
<svg viewBox="0 0 760 132" role="img" aria-labelledby="api-map-title api-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="api-map-title">模型 API、流式与成本的五个单元</title>
<desc id="api-map-desc">前四个单元从左到右依次是请求协议、流式增量、错误恢复、计费与缓存审计，前者为后者提供字段与状态；第五单元扩展为长任务事件流与异步恢复。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="34" width="166" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="60">1 请求协议</text><text x="18" y="82" font-size="11" fill="#586779">消息·工具·多模态</text>
<rect x="194" y="34" width="166" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="204" y="60">2 流式增量</text><text x="204" y="82" font-size="11" fill="#586779">SSE·重组·取消</text>
<rect x="380" y="34" width="166" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="390" y="60">3 错误恢复</text><text x="390" y="82" font-size="11" fill="#586779">分类·退避·幂等</text>
<rect x="566" y="34" width="186" height="70" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="576" y="60">4 计费与审计</text><text x="576" y="82" font-size="11" fill="#586779">TTL·批处理·侧信道</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none">
<path d="M176 69 H192"/><path d="M362 69 H378"/><path d="M548 69 H564"/>
</g>
</svg>
<figcaption>图 1：前四个单元按契约、传输、恢复与经济学推进，共享请求标识、用量与停止原因；第五单元把流式语义扩展到长任务事件与恢复。</figcaption>
</figure>

边界：本模块只负责应用调用层的协议、流式语义、失败恢复与成本口径。推理引擎内部的 prefill/decode、调度与 KV 实现归 [服务指标、调度与容量](topic:sys.inf.serving) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)；Agent 运行时工具协议、MCP/A2A 与沙箱权限归 [工具协议与互操作](topic:agt.harness.protocols)；产品层的模型路由、语义缓存、回退编排与成本护栏归 [应用架构与路由](topic:app.product.architecture)；提示内容设计与验收归 [提示设计基础](topic:app.prompt.basics)；安全攻击面与隐私合规归 [应用安全、隐私与合规](topic:app.product.safety)。

## 在技术演进主线中的位置

早期应用直接把用户输入发给模型、拿回完整文本：没有会话状态、流式、错误恢复或成本归因，供应商一波动，体验与账单同时失控。随着工具调用与多模态输入进入请求协议，调用层开始需要结构化角色、工具 Schema、停止原因与请求 ID（[Anthropic Tool use](source:anthropic-tool-use)、[OpenAI Function calling](source:openai-function-calling)，官方文档，2025）。随后，流式输出成为交互默认，SSE 事件把文本、工具参数片段与用量拆成增量；2024–2026 年，提示缓存与批处理把成本模型变成产品功能的一部分，缓存时延甚至带来新的审计与隐私边界（[Anthropic Prompt caching](source:anthropic-prompt-caching)，官方文档，2025；[Auditing Prompt Caching](source:auditing-prompt-caching-2025)，同行评议，ICML 2025）。

从演进看，调用层的竞争点从“能连通”转向“可观测、可恢复、可归因”：请求 ID、模型版本、分类型 token 成为追溯凭证；重试预算与熔断成为多模型网关的默认组件；缓存与批处理折扣让单位成本可优化，也让 TTL、命中率与租户隔离成为设计变量。完整阶段见 [应用工程演进主线](story:app.product)。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics) 与 [结构化输出与约束](topic:app.prompt.structured)：前者提供指令与验收思路，后者提供 JSON Schema 与解析契约；[注意力机制](topic:core.arch.attention) 与 [Token 化](branch:core.token) 帮助理解为何模板序列化与 token 类别会影响模型行为与计费。关联主题：[服务指标、调度与容量](topic:sys.inf.serving)（排队、TTFT、吞吐与多租户容量）、[应用架构与路由](topic:app.product.architecture)（路由、语义缓存、回退与成本护栏）、[应用安全、隐私与合规](topic:app.product.safety)（密钥、提示注入、缓存隐私与合规）、[上下文工程](topic:app.prompt.context)（长上下文压缩与窗口预算）以及 [提示注入与不可信输入](topic:app.prompt.injection)（工具结果与多模态输入的信任边界）。

岗位路线上，本主题是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）调用层与成本能力的核心，也是 **推理优化工程师**（[推理优化工程师](path:inference)）理解线上与 API 计费口径的入口，以及 **AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）设计多模型网关与容量计划的先修。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 顺序阅读。先写带请求 ID、模型版本与分类型用量的规范化请求；再实现 SSE 状态机与工具参数缓冲；随后补错误分类、退避抖动、超时预算与幂等键；最后建立 token 成本模型、TTL 选择、批处理与归因报表。

**路线 B（线上诊断）**：看到 400/流式解析失败，回到单元 1 与 2 检查字段、配对与分帧；看到超时、重试风暴与重复副作用，走单元 3 的错误分类与截止时间；看到账单突增或缓存命中异常，走单元 4 的倍率、TTL、批处理与审计。**路线 C（架构设计）**：先对齐产品层的路由、语义缓存与回退（[应用架构与路由](topic:app.product.architecture)），再用本模块的协议、恢复与成本模型定义网关的 SLO、重试预算与预算配额；多步长任务再对照单元 5 设计任务事件流、取消与游标重放。

可观察成果：① 能在两家供应商间做规范化适配并说明字段差异；② 能手算 TTFT/TPOT、重试期望尝试与延迟、token/缓存/批处理成本；③ 能设计流式取消与断线恢复，区分只读与有副作用调用；④ 能写请求级用量日志并把成本归因到功能与租户；⑤ 能识别“缓存总省钱”“重试提高可靠性”“系统提示即安全边界”等反例。

## 研究前沿与开放问题

前沿集中在四条线。**协议与多模态**：官方文档把工具调用、图像/PDF 内容块、停止原因与用量标准化（[Anthropic Tool use](source:anthropic-tool-use)、[Anthropic Vision](source:anthropic-vision-docs)、[OpenAI Vision](source:openai-vision-docs)，官方文档，2025），但字段、限制与 token 口径仍因供应商与版本而异。**流式与恢复**：事件流覆盖文本、工具参数与用量，但跨供应商事件 schema、断流续传与“恰好一次”工具执行仍无通用标准。**缓存与成本**：[Prompt Cache](source:prompt-cache-2023)（同行评议，MLSys 2024；arXiv 2023）把前缀复用带入推理优化，商业 API 将其转为可计费机制（[Anthropic Prompt caching](source:anthropic-prompt-caching)，官方文档，2025），批处理以延迟换折扣（[Anthropic Batch](source:anthropic-batch-docs)，官方文档，2025）。**审计与隐私**：[Auditing Prompt Caching](source:auditing-prompt-caching-2025)（同行评议，ICML 2025）检测到跨用户缓存共享与计时侧信道，[CacheProbe](source:cacheprobe-2026)（研讨会论文，SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）审计网关共享凭据下的缓存隔离；结论受 API/网关版本与配置约束，仍需复现。

开放问题：跨供应商消息/工具/用量规范化是否出现事实标准；流式取消与断流后的计费透明和幂等如何统一；重试预算与降级质量如何门禁；缓存 TTL、租户隔离、删除保留与命中率如何联合优化；多模态 token 与长上下文阶梯价如何可复现核算；请求级可观测性如何连接质量/成本告警。

## 单元阅读顺序与检查方式

1. [消息、工具与多模态请求协议](unit:app.product.api.protocol)：写规范化请求与工具循环，手算温度分布、图像 token 与工具轮次；检查 ID 配对、截断与 usage。
2. [流式输出与增量协议](unit:app.product.api.streaming)：实现 SSE 行缓冲与块重组，手算 TTFT/TPOT 与取消节省；检查半截 JSON、取消竞态与 incomplete。
3. [限流、重试与错误处理](unit:app.product.api.resilience)：按错误分类表处理 4xx/429/5xx/超时，手算期望尝试、等待与错误预算；检查只读/写、幂等与熔断口径。
4. [Token 计费、批处理与缓存](unit:app.product.api.cost)：用假设单价算缓存写读、批处理与预算投影；检查 TTL/命中率盈亏平衡、批处理命中风险与侧信道。
5. [Agent 任务事件流、取消与异步恢复](unit:app.product.api.agent-events)：设计事件信封/序号/游标、取消传播与幂等消费，手算事件存储与轮询/SSE 成本。

检查方式：给定模型、图像/工具/历史 token 与到达率，能否写出请求预算、流式状态机、重试截止时间与单位成本？给定线上现象（400 增多、TTFT 高、重试风暴、账单异常），能否定位到协议、流式、恢复或计费单元并用数字验证？完成标准是能独立复算五单元手算示例并说清假设与失效边界。
