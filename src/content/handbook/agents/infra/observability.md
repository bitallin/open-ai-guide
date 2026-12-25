---
uid: agt.infra.observability
kind: topic
title: 追踪、审计与成本
description: 从 Agent 一次运行跨越模型、工具与沙箱的真实链路出发，建立 trace/span 建模、GenAI 语义约定、合规审计与 token 成本归因的统一可观测性框架，并给出采样、脱敏与预算熔断的可算判据。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 Agent 任务失败时，表面现象往往只有“任务超时”或“答案不对”，但运行可能包含多次模型调用、工具调用、沙箱命令、并发子代理与人工审批，且调用经过不同供应商 SDK。没有统一的可观测性，平台无法回答三个问题：**任务在哪一步、因为什么失败或变慢？谁在何时让哪个 Agent 访问了什么数据、执行了什么工具、由谁批准？这次运行花了多少钱，应记到哪个租户、会话或子代理头上？** 它们分别对应追踪（trace/span）、审计（audit）与成本（cost），共享同一条运行链路却不能互相替代：调试 trace 可采样、可滚动删除，合规证据不能；token 计数来自调用日志，账单口径还必须覆盖缓存读写与沙箱资源。

本主题不教接入某个观测产品，而是建立可计算模型：用 W3C Trace Context 传播上下文；用 OpenTelemetry GenAI 语义约定统一模型、工具与 Agent 的属性与指标；用追加写入、脱敏与防篡改存储构造审计证据；用同一份用量记录完成 token 计价、成本归因与预算熔断。学完本主题，你应能：

1. 为模型请求、工具调用、沙箱命令与并发子代理设计 trace/span，诊断断链与错接，手算尾部采样的存储与缓冲成本。
2. 用 `gen_ai.*` 属性与延迟、TTFT、错误率、token 分布指标比较供应商，说明开发态风险与内容脱敏边界。
3. 设计审计事件，区分调试日志与合规留存，并用哈希链/WORM 论证篡改可发现性。
4. 按输入、输出、缓存读写分别计价，把成本归因到租户、运行、步骤、工具与子代理，设置软硬预算并按 FOCUS 口径对账。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [分布式追踪与 Agent span 建模](unit:agt.infra.observability.tracing) | 一次运行如何变成 trace？span 如何表达嵌套与并发？上下文如何跨服务传播？尾部采样如何控成本？ | 属性字典/指标、审计与计费 |
| 2 | [GenAI 语义约定与指标](unit:agt.infra.observability.genai-telemetry) | `gen_ai.*` 属性如何统一模型、操作、token 与结束原因？延迟、TTFT、错误率、token 分布如何计算？ | span 传播/采样、成本与审计 |
| 3 | [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit) | 审计事件记什么？PII 与密钥如何脱敏？调试数据与合规证据如何分级？哈希链/WORM 如何取证？ | 计费、trace 结构、审批交互 |
| 4 | [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost) | 输入/输出/缓存 token 如何计价？成本如何归因与下钻？预算告警与熔断如何避免循环失控？ | trace 采样、审计事件、厂商定价表 |

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="obs-map-title obs-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="obs-map-title">追踪、审计与成本四单元关系</title>
<desc id="obs-map-desc">一次 Agent 运行产生统一上下文；单元一负责 trace 与 span 建模，单元二在其上标准化 GenAI 属性与指标，单元三与单元四分别消费同一条运行链路生成合规审计证据和成本归因记录。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="250" y="8" width="260" height="30" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.3"/>
<text x="262" y="28">一次 Agent 运行：模型 / 工具 / 沙箱 / 子代理</text>
<rect x="10" y="62" width="170" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="22" y="86">1 追踪与 span 建模</text>
<text x="22" y="104" font-size="9" fill="#586779">trace · traceparent · 采样</text>
<rect x="200" y="62" width="170" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="212" y="86">2 GenAI 语义约定</text>
<text x="212" y="104" font-size="9" fill="#586779">gen_ai.* · 延迟 · token</text>
<rect x="390" y="62" width="170" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="402" y="86">3 审计与合规留存</text>
<text x="402" y="104" font-size="9" fill="#586779">脱敏 · 哈希链 · WORM</text>
<rect x="580" y="62" width="170" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="592" y="86">4 计费与成本归因</text>
<text x="592" y="104" font-size="9" fill="#586779">缓存 token · 预算 · FOCUS</text>
<path d="M380 38 L380 50 L95 50 L95 62" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M380 38 L380 50 L285 50 L285 62" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M380 38 L380 50 L475 50 L475 62" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M380 38 L380 50 L665 50 L665 62" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="10" y="152" font-size="9" fill="#586779">共同底座：同一 trace_id 串联运行、步骤与子代理；同一份用量记录同时服务监控、账单与审计</text>
</g>
</svg>
<figcaption>图 1：四个单元共享一次 Agent 运行的上下文与用量记录，分别解决调试定位、跨供应商度量、合规取证和成本控制。</figcaption>
</figure>

单元 1 是入口：先有可用的 trace/span 与上下文传播，才谈得上属性和成本。单元 2 在 span 之上标准化字段与指标；单元 3 与单元 4 并行，分别抽取“不可否认的行为证据”与“可计价的资源消耗”。单元 4 的预算控制会反向影响单元 1 的采样与单元 2 的内容采集策略。

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，可观测性出现在“理论基础”阶段：用 trace、span 与语义约定描述请求路径。到“核心瓶颈”阶段，Agent 的请求链跨越模型供应商、工具网关、沙箱与子代理，没有统一 trace 就难以定位失败和计费；到“当前主流”阶段，平台以 OpenTelemetry 采集模型与工具调用、按租户归因 token 成本，并把审计日志与指标接入门禁。前沿集中在三个方向：GenAI 语义约定迁至独立仓库（`semconv-genai-dev`，开发态）；成本侧用 FOCUS 统一云、AI 与 SaaS 用量口径；审计侧面对 NIST SP 800-61r3（2025）与 EU AI Act（2024）的记录与留存义务。

核心不是“日志变多”，而是**证据链分层**：trace 面向调试，可采样、可滚动删除；审计事件面向合规，必须完整、受限访问、可发现篡改；成本记录面向财务，必须与账单口径一致。把三者混成一份日志，既查不清故障，也过不了审计。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)：理解模型调用、工具执行、观测与状态转移，才能给 span 命名并定义父子关系。相关分工：评估与离线回归归 [Harness 评估与可观测性](topic:agt.harness.eval)，其中 [轨迹评估与错误定位](unit:agt.harness.eval.trajectory) 消费 trace，[成本、追踪与可观测性](unit:agt.harness.eval.cost-observability) 看应用侧指标；运行时隔离归 [沙箱、容器与执行环境](topic:agt.infra.runtime)；任务状态与事件日志归 [状态存储与事件日志](topic:agt.infra.persistence)；审批交互归 [权限、审批与安全边界](topic:agt.harness.permissions)；平台 SLO 与事故响应归 [平台部署与运维](topic:agt.infra.deployment)。

岗位上是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段的关键能力，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）设计失败兜底与成本控制的基础。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：先把运行建成 trace 并理解上下文传播与尾部采样；再学 GenAI 属性与延迟/TTFT/错误率/token 指标；然后设计审计事件、脱敏与留存；最后用同一份用量记录做计价、归因与预算熔断。**路线 B（故障排查）**：按 trace 定位断链或长尾 span（单元 1）→ 看 `gen_ai.*` 属性与指标口径（单元 2）→ 越权或数据访问转审计（单元 3）→ 成本异常按运行/步骤/工具下钻（单元 4）。**路线 C（合规与成本评审）**：核对审计留存与访问控制（单元 3）→ 核对 token 缓存读写与沙箱资源口径（单元 4）→ 检查调试数据是否被误当合规证据。

可观察成果：① 能把一次 Agent 运行建成 trace，手算采样存储与缓冲、解释断链；② 能用统一属性与指标跨供应商比较延迟、错误率与 token 分布，说明开发态约定的迁移风险；③ 能设计追加写入、脱敏、可防篡改的审计方案，区分调试与合规留存；④ 能按输入/输出/缓存读写计价、归因到租户与子代理、设置软硬预算并做成本感知路由。

## 研究前沿与开放问题

本主题前沿以**官方文档、开放标准与官方报告**为主：

- **GenAI 遥测约定的迁库与开发态**：GenAI 语义约定由独立仓库维护（[OpenTelemetry GenAI 语义约定仓库](source:otel-genai-repo)，2026，官方仓库），主文档页已标注迁移（[Semantic Conventions for GenAI](source:otel-genai)，2025，开放标准）；仓库覆盖模型客户端 span/metrics/events、MCP 与各 provider，schema 为 `semconv-genai-dev`（开发态）。字段仍可能变动，平台私有字段与标准字段存在锁定与迁移成本。
- **成本归因与账单规范化**：FOCUS 规范（[FOCUS](source:focus-spec)，2026，开放规范）统一云、AI、SaaS 账单与用量字段；但 prompt cache 读写 token 计价、多租户/子代理分摊与沙箱存储/出网成本常被漏计，监控与账单口径仍易分裂。
- **审计与事件响应义务**：NIST SP 800-61r3（[NIST SP 800-61r3](source:nist-sp-800-61r3)，2025，官方报告）强调准备、证据与复盘；EU AI Act（[EU AI Act](source:eu-ai-act-2024)，2024，欧盟法规）对高风险 AI 系统提出记录能力与日志留存义务。二者都不是“所有 Agent 一律留存若干年”的通用规定，适用期限需按条文核对。

开放问题：如何让跨供应商的 Agent span 与 MCP 调用在同一语义下对齐；如何在采样与隐私约束下对长尾失败做根因分析；如何协调审计留存与“删除权/数据最小化”；如何把成本、成功率与延迟放进同一可归因模型。

## 单元阅读顺序与检查方式

1. [分布式追踪与 Agent span 建模](unit:agt.infra.observability.tracing)：写出 trace/span 模型与 traceparent，手算尾部采样存储与缓冲，解释异步断链。
2. [GenAI 语义约定与指标](unit:agt.infra.observability.genai-telemetry)：列出 `gen_ai.*` 属性，手算 TTFT、解码速率、重试错误率与直方图分位数，说明内容采集开关。
3. [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit)：写出审计事件字段，手算哈希截断碰撞与留存容量，比较调试日志与合规证据的保留期与访问控制。
4. [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)：手算含缓存读写的单次运行成本、缓存盈亏平衡、成本感知路由与预算并发超额，说明 FOCUS 字段映射。

检查方式：给定日运行量、span 数、错误率与慢请求比例，能否在十分钟内写出采样策略、存储量、缓冲内存与断链诊断？给定一组模型响应，能否算出 TTFT、解码速率、错误率、token 分位数与成本？给定审计与账单要求，能否分清哪些字段必须脱敏、哪些证据必须不可变、哪些成本必须与账单对账？
