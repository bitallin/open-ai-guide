---
uid: agt.harness.recovery
kind: topic
title: 持久化、幂等与故障恢复
description: 从长任务的崩溃、超时与部分成功出发，建立检查点、幂等键、重试租约、未决动作与故障注入的恢复体系，能设计可恢复状态并验证恢复路径。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 从“能跑一次”走向“能连续跑几十分钟”时，最先暴露的往往不是推理能力，而是**失败后的状态问题**：进程被调度系统驱逐，重启后不知道哪些文件改过、哪些工具调用已经成功；工具响应超时，模型决定重试，服务端却已经扣款；worker 卡死，任务永远停在“运行中”；人工审批挂了两天，恢复时外部状态早已变化。更麻烦的是，这些问题在正常路径的单测里几乎不出现，只有在真实故障下才集中爆发。

本模块讨论 harness 控制层的**持久化、幂等与故障恢复**：如何把任务状态、对话与工具调用记录持久化并在重启后安全续跑；如何让写操作在至少一次投递下安全重试；如何用退避、租约与对账处理瞬时错误和失联 worker；如何记录未决动作、做探测与补偿、保存人工挂起状态；以及如何用故障注入验证这些机制真的成立。它与 [Agent Loop 与状态机](topic:agt.harness.loop)、[工具定义与函数调用](topic:agt.harness.tools)、[上下文管理、压缩与工件](topic:agt.harness.context) 分工明确：本模块不重新讲循环怎么转、工具 schema 怎么写、上下文怎么压缩，而是回答“循环中断、工具失败、进程重启之后，系统如何恢复到一致状态”。

学完本模块，你应能：

1. 设计任务状态、对话与工具调用的事件日志与检查点，推导检查点粒度、存储与恢复时延的权衡，并能从最近检查点安全恢复。
2. 为可能重试的写操作设计稳定幂等键与服务端去重语义，区分幂等写、键控写、非幂等调用与不可逆动作。
3. 为瞬时故障设计带抖动的退避与重试预算，为长任务设计租约、心跳与接管，为内外部状态偏差设计对账循环。
4. 定义动作生命周期，在恢复时扫描未决动作、探测外部状态，并设计补偿事务与人工挂起的过期升级策略。
5. 设计覆盖永久、瞬态、间歇故障与崩溃点、部分响应、乱序的测试矩阵，用恢复时延、重复副作用与未决残留等指标验证恢复路径。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [检查点与事件日志](unit:agt.harness.recovery.checkpoint) | 状态如何持久化？事件溯源、快照与检查点粒度如何权衡？ | 幂等键设计、租约、补偿与测试 |
| 2 | [操作 ID 与幂等](unit:agt.harness.recovery.idempotency) | 写操作为什么能安全重试？幂等键如何生成、持久化与过期？ | 检查点格式、退避与租约、测试矩阵 |
| 3 | [重试、租约与对账](unit:agt.harness.recovery.retry-lease) | 瞬时错误如何退避？失联 worker 如何接管？状态偏差如何收敛？ | 动作生命周期与补偿、人工挂起 |
| 4 | [未决动作与崩溃一致性](unit:agt.harness.recovery.pending-actions) | 动作发出后结果未知怎么办？跨系统失败如何补偿？人工挂起如何过期升级？ | 幂等键实现、故障注入统计 |
| 5 | [故障注入与恢复测试](unit:agt.harness.recovery.durable-failure) | 如何注入故障验证恢复？测多少、看哪些指标、如何判断模型与 harness 的贡献？ | 前四者的机制细节 |

这五个单元按“状态怎么存 → 写操作怎么去重 → 失败怎么重试与对账 → 未知动作怎么确认与补偿 → 怎么证明恢复有效”递进。单元 1 是入口；单元 2 依赖单元 1 的“意图先持久化”；单元 3 依赖单元 2 的“重试必须可去重”；单元 4 综合前三者处理最难的未决窗口；单元 5 横向验证前四者的机制，建议在读完前四个单元后回看。

<figure class="theory-figure">
<svg viewBox="0 0 740 150" role="img" aria-labelledby="recovery-map-title recovery-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="recovery-map-title">持久化、幂等与故障恢复五单元关系</title>
<desc id="recovery-map-desc">从左到右是检查点与事件日志、操作 ID 与幂等、重试租约与对账、未决动作与崩溃一致性，第五个单元故障注入与恢复测试位于下方并横向覆盖前四个单元。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="16" width="136" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="40">1 检查点与事件日志</text><text x="14" y="58" font-size="9" fill="#586779">事件溯源 · 快照 · 重放</text>
<rect x="152" y="16" width="136" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="162" y="40">2 操作 ID 与幂等</text><text x="162" y="58" font-size="9" fill="#586779">稳定键 · 服务端去重</text>
<rect x="300" y="16" width="136" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="310" y="40">3 重试、租约与对账</text><text x="310" y="58" font-size="9" fill="#586779">退避 · 接管 · 收敛</text>
<rect x="448" y="16" width="140" height="58" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="458" y="40">4 未决动作与一致性</text><text x="458" y="58" font-size="9" fill="#586779">探测 · 补偿 · 挂起</text>
<rect x="600" y="16" width="136" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="610" y="40">5 故障注入与测试</text><text x="610" y="58" font-size="9" fill="#586779">矩阵 · 指标 · 样本量</text>
<path d="M140 45 H150 M288 45 H298 M436 45 H446 M588 45 H598" stroke="#8aa0b3" stroke-width="1.4"/>
<rect x="4" y="96" width="732" height="38" rx="8" fill="#f7f7f7" stroke="#b9b9b9" stroke-width="1.2" stroke-dasharray="5 4"/>
<text x="16" y="120" font-size="10" fill="#586779">单元 5 横向覆盖：对前四个单元的检查点、幂等、对账与未决动作注入故障并测量恢复时延、重复副作用与未决残留</text>
</g>
</svg>
<figcaption>图 1：前四个单元依次解决状态持久化、写操作去重、重试租约对账与未决动作，第五个单元横向验证恢复路径。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 方向](branch:agt.harness) 的 [演进主线](story:agt.harness) 中，本主题位于“核心瓶颈”阶段：当任务从几分钟延长到数十分钟、跨多文件与多服务时，上下文溢出、工具错误、进程崩溃与不可逆副作用成为主要矛盾，单靠更强的模型或更长的上下文无法消除错误累积。主线把持久化执行路线与安全边界、专用 Agent、子代理隔离并列；本主题就是**持久化执行路线**在控制层的展开。

从工程脉络看，这条路线吸收了三支成熟实践：工作流引擎的持久执行与活动重试（[Temporal 文档](source:temporal-docs)，官方文档，2025）、API 层的幂等键与重复请求语义（[Stripe 幂等请求文档](source:stripe-idempotent)，官方文档，2024）、集群控制器的期望状态对账（[Kubernetes 控制器文档](source:k8s-controllers)，官方文档，2024）；Agent 框架则把检查点、线程状态与人工中断做进运行时（[LangGraph Persistence 文档](source:langgraph-persistence)，官方文档，2024）。2025 年 Anthropic 的长任务 harness 工程博客（[Effective harnesses for long-running agents](source:anthropic-long-harness)，工程博客，2025）把这些机制落到跨会话进度、干净状态与终态验证；2026 年的同行评议论文（[MCP 故障注入研究](source:mcp-faults-2026)，NeurIPS 2026 poster，2026）则提醒：在其测试的两个 gpt-oss 骨干（20B/120B）与三种 agent 栈上，扩大模型规模未带来故障容忍，恢复逻辑必须被独立测试。演进的主线不是“更强的模型自动更可靠”，而是把至少一次投递、幂等写、周期对账与终态验证组合成可控系统。

## 先修、关联与岗位路线

**先修**：本主题要求先读 [Agent Loop 与状态机](topic:agt.harness.loop)，理解循环的状态转移、终止条件与副作用边界；其中 [Agent Loop 的副作用边界](unit:agt.harness.loop.side-effects) 与 [Agent Loop 的预算控制](unit:agt.harness.loop.budget-control) 对理解“哪些动作需要持久化、重试消耗什么预算”尤其重要。工具侧需要 [工具定义与函数调用](topic:agt.harness.tools) 与 [工具错误与重试](unit:agt.harness.tools.errors)；上下文侧可参考 [上下文交接](unit:agt.harness.context.memory-handoff)。

**关联与边界**：底层日志、复制、WAL 与存储引擎归 [持久化与状态](topic:agt.infra.persistence)；任务队列、租约与资源调度实现归 [调度与资源管理](topic:agt.infra.scheduling)；训练集群的容错与检查点归 [训练集群](topic:sys.train.cluster)。控制层内，终态断言与验收归 [验证器、测试与反馈](topic:agt.harness.verification)；恢复可靠性、成本与回归的评估口径归 [Harness 评估与可观测性](topic:agt.harness.eval)；工具协议的信任与权限归 [工具协议与互操作](topic:agt.harness.protocols)。本主题只讲“失败之后如何保持一致并继续”，不展开存储引擎内部或调度器实现。

**岗位路线**：本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段“上下文、权限与验证恢复”的组成部分，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段“Harness 运行时集成”的必备知识；对 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）而言，写工具幂等、审批挂起与失败恢复是上线长任务的前提。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 顺序阅读。先建立“事件日志 + 稀疏快照 + 外部校验”的恢复框架，再理解幂等键如何让重试安全，然后用退避、租约与对账处理瞬时错误和失联，接着进入最难的未决动作、补偿与人工挂起，最后用故障注入与统计验证前四者。**路线 B（线上诊断）**：出现重复扣款 → 查 [操作 ID 与幂等](unit:agt.harness.recovery.idempotency) 的键稳定性、服务端占键与 TTL，以及 [未决动作与崩溃一致性](unit:agt.harness.recovery.pending-actions) 的探测；任务重启后进度丢失或重复 → 查 [检查点与事件日志](unit:agt.harness.recovery.checkpoint) 的粒度、意图记录与确定性重放；任务卡在“运行中” → 查 [重试、租约与对账](unit:agt.harness.recovery.retry-lease) 的租约、心跳与接管；内部记录与外部状态不一致 → 查对账循环与补偿；修复后不知是否有效 → 查 [故障注入与恢复测试](unit:agt.harness.recovery.durable-failure) 的矩阵与指标。**路线 C（设计评审）**：逐项追问“键在哪生成、何时持久化、失败重试是否复用、未决动作如何探测、补偿是否幂等、挂起何时过期、如何证明”。

**可观察成果**：① 能写出检查点间隔、存储与恢复时延的账本，并解释为什么事件日志不等于审计日志；② 能给出一个写工具的幂等键、服务端记录、并发与过期设计，并估算重复率与键碰撞；③ 能画出重试、租约与对账的状态与伪代码，解释接管延迟与重叠窗口的权衡；④ 能定义动作生命周期、探测阈值、补偿顺序与人工挂起策略；⑤ 能设计故障注入矩阵、计算样本量，并报告恢复时延、重复副作用与未决残留的置信区间。

## 研究前沿与开放问题

前沿证据以**官方文档**与**工程博客**为主，研究证据仍少：2026 年预印本 [MCP 故障注入研究](source:mcp-faults-2026)（同行评议，NeurIPS 2026 poster，arXiv:2610.32555）在协议层注入永久、瞬态与间歇故障，标题指出扩大模型规模并不能买到故障容忍；[Temporal 文档](source:temporal-docs)（官方文档，2025）、[Stripe 幂等请求文档](source:stripe-idempotent)（官方文档，2024）、[Kubernetes 控制器文档](source:k8s-controllers)（官方文档，2024）与 [LangGraph Persistence 文档](source:langgraph-persistence)（官方文档，2024）构成持久执行、幂等键、对账与检查点的工程共识；[Anthropic 的长任务 harness 博客](source:anthropic-long-harness)（工程博客，2025）给出跨会话进度交接与终态验证的实践。这些来源的证据强度不同：官方文档是接口语义，不是受控实验；工程博客是单团队经验；具体故障比例、模型与数值结果以论文原文为准（同行评议不改变其配置相关性）。

开放问题集中在四组：**跨系统一致性**——幂等键只覆盖单个服务，跨服务失败仍依赖补偿与人工，缺少统一的未决动作协议与探测接口；**写工具声明**——工具协议与 schema 尚未强制声明读/写、可逆性与幂等能力，模型只能靠描述文本猜测；**成本与粒度**——检查点、探测、重试与补偿都有成本，如何按任务阶段、风险与预算自适应调整，缺少跨实现的成本归一化；**评测与基准**——缺少统一的故障分类、恢复指标与可复现基准，部分成功、重复副作用与“模型能力 vs harness 容错”的贡献难以比较。此外，长任务的可恢复性如何与上下文压缩、权限审批、终态验证协同，仍是开放的设计问题。

## 单元阅读顺序与检查方式

1. [检查点与事件日志](unit:agt.harness.recovery.checkpoint)：写事件溯源公式，推导检查点间隔与恢复时延上界，手算 2,000 步任务的存储与恢复时间；解释 LangGraph 与 Temporal 的边界。
2. [操作 ID 与幂等](unit:agt.harness.recovery.idempotency)：写服务端去重伪代码，手算 10,000 次写操作的重复次数、64 位与 128 位键碰撞；区分五类操作的处理策略。
3. [重试、租约与对账](unit:agt.harness.recovery.retry-lease)：手算完全抖动的期望等待、租约重叠期望与对账收敛轮数；解释 Kubernetes controller 的水平触发与幂等对账。
4. [未决动作与崩溃一致性](unit:agt.harness.recovery.pending-actions)：手算平均在途动作、探测与重试阈值、四步流程的期望补偿成本；设计人工挂起的过期与升级。
5. [故障注入与恢复测试](unit:agt.harness.recovery.durable-failure)：手算测试矩阵规模、149 与 299 的样本量、$k$ 次连续成功概率与重复率置信区间；解释为什么模型更强不自动更容错。

检查方式：给定一个任务与工具清单，能否在十分钟内画出事件日志与检查点方案、指出哪些工具需要幂等键、哪些动作可能进入 `unknown`、补偿顺序是什么、人工挂起何时过期？给定一次线上重复扣款或重启后重复执行，能否按“检查点—幂等键—重试租约—未决动作—测试”顺序定位并给出可验证的修复？完成标准是能独立复算五个单元的手算示例，并能为一个包含外部写操作的长任务写出恢复流程与故障注入计划。
