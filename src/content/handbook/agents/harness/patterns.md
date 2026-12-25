---
uid: agt.harness.patterns
kind: topic
title: 设计模式与编排
description: 从确定性 workflow 到自主 Agent 的编排谱系出发，掌握 chaining、routing、并行、orchestrator-workers、evaluator-optimizer 与图编排的适用条件、成本账本与失效边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 工程里最常见的一个争论是：“这个任务该写成固定流程，还是让模型自己决定下一步？”支持固定流程的人强调可预测、可测试、成本可控；支持自主循环的人强调开放任务、长尾适应与环境反馈。真实系统往往两者兼有：外层用代码约束骨架，内层在局部开放问题上让模型自主；而无论选择哪种结构，都要回答同一组问题——控制流由谁决定？每一步的失败如何校验与回退？并行与多轮调用的成本如何放大？哪些逻辑必须留在确定性代码里？

本主题沿“架构选择 → 顺序与分流 → 并行与动态拆解 → 反思循环 → 图编排与确定性边界”组织五个单元，把 Anthropic 归纳的 workflow/agent 模式（[Building effective agents](source:anthropic-agents-2024)，2024，工程博客）放回成本、延迟、可靠性与可测试性的约束中。我们不把模式当作清单去堆叠，而是反复追问：它为什么出现、在什么条件下成立、何时失效、后续如何改进。学完本主题，你应能：

1. 用控制流归属区分 workflow、agent 与混合架构，按任务覆盖率、单次成功成本与尾部延迟选择结构。
2. 推导 gate 的误接受/误拒绝、路由的误配成本与级联升级的盈亏平衡，设计带兜底的分流。
3. 推导 sectioning 的加速比、voting 的可靠性增益与 orchestrator-workers 的 token 放大，处理合并冲突与重复工作。
4. 为反思循环设定通过标准、最大轮数与收益递减停机，判断何时必须读取外部测试结果。
5. 用状态图显式表达节点、条件边、并行合并、检查点与人工中断，并把路由、校验、预算与权限留在代码。

## 知识树与单元分工

五个单元按“先定架构，再排顺序，再扩并行，再做迭代，最后落成可恢复的图”排列。它们不是五种互斥的产品，而是可组合的构件：一个生产系统可能外层是图编排，节点内用 chaining，某个节点路由到并行 worker，另一些节点跑 evaluator-optimizer。

| 顺序 | 知识单元 | 回答的核心问题 | 主要边界（不覆盖） |
| --- | --- | --- | --- |
| 1 | [Workflow 与 Autonomous Agent 的区分](unit:agt.harness.patterns.workflow-vs-agent) | 控制流放在代码还是模型？如何用成本、方差与覆盖率测量？ | 循环内部机制、提示级写法 |
| 2 | [Prompt Chaining 与 Routing](unit:agt.harness.patterns.chaining-routing) | 如何拆顺序步骤并用 gate 校验？如何分类分发并兜底？ | 并行、迭代、状态持久化 |
| 3 | [Parallelization 与 Orchestrator-Workers](unit:agt.harness.patterns.parallel-orch) | 何时并行、何时投票、何时动态拆解？token 如何放大？ | 子代理上下文隔离、多 agent 拓扑 |
| 4 | [Evaluator-Optimizer 与反思循环](unit:agt.harness.patterns.evaluator-optimizer) | 生成与评估如何分离？何时停机？共享盲区如何量化？ | 测试框架、单次 gate 细节 |
| 5 | [图编排与确定性边界](unit:agt.harness.patterns.langgraph-orchestration) | 如何显式表达状态、循环、检查点与人工中断？哪些逻辑留在代码？ | 恢复协议、权限与审批实现 |

<figure class="theory-figure">
<svg viewBox="0 0 760 205" role="img" aria-labelledby="patterns-map-title patterns-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="patterns-map-title">设计模式与编排：五单元与架构谱系轴</title>
<desc id="patterns-map-desc">上方横轴从左侧确定性 workflow 指向右侧自主 Agent；下方五个单元按阅读顺序从左到右排列，依次为架构区分、链式与路由、并行与动态拆解、评估优化循环、图编排，不表示各单元在谱系上的位置；底部横条表示路由、校验、预算与权限等确定性代码边界。</desc>
<defs>
<marker id="pm-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<line x1="10" y1="26" x2="746" y2="26" stroke="#586779" stroke-width="1.4" marker-end="url(#pm-arrow)"/>
<text x="10" y="18" font-size="10" fill="#586779">架构谱系轴：确定性 workflow（代码决定路径）</text>
<text x="270" y="18" font-size="9" fill="#586779">单元按阅读顺序排列（1→5），不表示在谱系上的位置</text>
<text x="610" y="18" font-size="10" fill="#586779">自主 Agent（模型决定控制流）</text>
<rect x="6" y="48" width="140" height="72" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="70" font-weight="bold">1 架构区分</text><text x="16" y="88" font-size="9" fill="#586779">workflow / agent / 混合</text><text x="16" y="104" font-size="9" fill="#586779">覆盖率 · 成本 · 方差</text>
<rect x="154" y="48" width="140" height="72" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="164" y="70" font-weight="bold">2 链式与路由</text><text x="164" y="88" font-size="9" fill="#586779">chaining · gate · routing</text><text x="164" y="104" font-size="9" fill="#586779">误判 · 兜底 · 级联</text>
<rect x="302" y="48" width="146" height="72" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="312" y="70" font-weight="bold">3 并行与动态拆解</text><text x="312" y="88" font-size="9" fill="#586779">sectioning · voting</text><text x="312" y="104" font-size="9" fill="#586779">orchestrator-workers</text>
<rect x="456" y="48" width="140" height="72" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="466" y="70" font-weight="bold">4 评估优化循环</text><text x="466" y="88" font-size="9" fill="#586779">生成 · 评估 · 修改</text><text x="466" y="104" font-size="9" fill="#586779">停机 · 盲区 · 外部验证</text>
<rect x="604" y="48" width="146" height="72" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="614" y="70" font-weight="bold">5 图编排与边界</text><text x="614" y="88" font-size="9" fill="#586779">状态图 · reducer · 检查点</text><text x="614" y="104" font-size="9" fill="#586779">人工中断 · 确定性逻辑</text>
<rect x="6" y="144" width="744" height="40" rx="8" fill="#f2f5f8" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="20" y="169" font-size="10" fill="#152234">确定性边界：路由规则 · schema 校验 · 格式化 · 预算与步数 · 权限审批 · 检查点与中断（外层约束，内层自治）</text>
</g>
</svg>
<figcaption>图 1：五个单元按阅读顺序排列（1→5）；上方轴表示本主题讨论的架构谱系（从确定性 workflow 到自主 Agent），不表示各单元在谱系上的位置；底部横条表示始终留在代码里的确定性边界。</figcaption>
</figure>

单元 1 是总纲，给出判断框架与账本；单元 2、3、4 分别展开顺序/分流、并行/动态拆解、迭代/评估三种构件；单元 5 把这些构件落成可恢复、可审计的状态图，并明确确定性代码与模型决策的分界。建议按顺序阅读，读完单元 3 后回看单元 1 的覆盖率与成本算例，读完单元 5 后回看四个单元的控制流在状态图里如何表达。

## 在技术演进主线中的位置

在 [Agent Harness 的演进主线](story:agt.harness) 中（所属方向见 [Agent Harness](branch:agt.harness)），本主题位于“早期方法”与“技术突破”两个阶段之间：早期 Agent 用自主循环与 prompt 串联，工具以手写函数注册，工作流框架开始把状态与分支显式化，但循环缺少预算、权限与恢复机制；随后 Anthropic 系统归纳 workflow 与自主 Agent 的边界及多种编排模式（[Building effective agents](source:anthropic-agents-2024)，2024，工程博客），Claude Agent SDK 等把循环、工具与权限产品化（[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)，2025，工程博客），LangGraph 一类框架则把状态、检查点与人工中断显式化为图（[LangGraph Documentation](source:langgraph-docs)，2026，官方文档）。本主题不重复循环、工具、上下文、权限、恢复与验证的底层机制，而是回答“这些机制如何组合成可选的编排结构”。

从问题演化看，第一代问题是“能不能让模型调用工具”；第二代问题是“多步任务如何拆、如何校验、如何控制成本”；第三代问题是“长时任务如何恢复、如何审计、如何在人机之间交接”。本主题的五个单元正好对应这三代问题的编排侧：单元 1 回答“要不要自主”，单元 2 回答“顺序与分流怎么做”，单元 3 回答“并行与动态拆解怎么做”，单元 4 回答“迭代改进怎么做”，单元 5 回答“如何把控制流显式化并保证可恢复”。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)（循环、状态与预算）与 [任务分解与规划](topic:agt.found.planning)（把任务拆成步骤）。关联分工：提示层面的链式写法与路由模板归 [从提示到工作流](topic:app.prompt.workflow)；多 agent 的角色、辩论与去中心化拓扑归 [协作拓扑与角色分工](topic:agt.multi.topology)；子代理的上下文隔离、失败传播与“何时不拆”归 [子代理与任务委派](topic:agt.harness.subagent)；上下文压缩与预算归 [上下文管理、压缩与工件](topic:agt.harness.context)；检查点、幂等与重试归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；测试、终态检查与 critic 归 [验证器、测试与反馈](topic:agt.harness.verification)；成本与可靠性评测归 [Harness 评估与可观测性](topic:agt.harness.eval)；反思与自我修正的理论背景归 [反思、自我修正与元认知](topic:agt.found.reflection)。

岗位上是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的核心阶段（编排结构、确定性边界、检查点与人工中断），**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的核心阶段（多步任务、路由与成本权衡），以及 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）进阶“Agent 化改造”的必读内容。

## 学习路线与学习成果

**路线 A（首次系统学习）**：1 → 2 → 3 → 4 → 5。先用单元 1 的覆盖率与单次成功成本建立判断框架，再用单元 2 的 gate/路由账本理解顺序与分流，用单元 3 的加速比、投票公式与 token 放大理解并行，用单元 4 的收敛/停机公式理解迭代，最后用单元 5 的状态图、reducer 与检查点把控制流显式化。**路线 B（线上诊断）**：成本失控 → 查 agent 步数方差、orchestrator fan-out 与合并开销（单元 1、3）；解决率下降 → 查路由误配、gate 误接受与评估者盲区（单元 2、4）；恢复后重复副作用 → 查检查点顺序、幂等键与中断恢复（单元 5 与恢复主题）；“偶现”不一致 → 查并行 reducer 的交换律与单写者（单元 5）。**路线 C（方案评审）**：要求给出每个模式的成立条件、成本公式、失败切片与回退路径，拒绝“因为别人用了”的选型。

可观察成果：① 能在十分钟内为一个任务写出覆盖率、单次成功成本、P95 延迟与失败分类，并据此选择 workflow/混合/agent；② 能推导 gate、路由、投票、检查点间隔与停机阈值的数值并解释假设；③ 能设计带 reducer、检查点与人工中断的状态图，指出哪些逻辑必须留在代码；④ 能识别过度框架化、共享盲区、合并冲突与 token 放大等失效模式，并给出可观测指标。

## 研究前沿与开放问题

前沿证据呈现“工程经验多、对照实验少”的特点，需要按来源类型区分。**模式分类与工程经验（工程博客，一手）**：Anthropic 的 [Building effective agents](source:anthropic-agents-2024)（2024）给出 workflow/agent 区分与五种模式；[Building agents with the Claude Agent SDK](source:anthropic-agent-sdk)（2025）把循环、工具与权限落成接口。**官方文档与模式库（官方文档）**：Microsoft 的 [AI Agent Design Patterns](source:ms-patterns)（2025）整理编排模式；[LangGraph Documentation](source:langgraph-docs)（2026）给出状态图、检查点与人工中断的语义。**同行评议与预印本**：[Self-Refine](source:self-refine-2023)（NeurIPS 2023，同行评议）报告同模型反思在 7 项任务上的改进；[AI Agents That Matter](source:agents-matter-2024)（2024，预印本）批评 Agent 评估忽视成本、可复现性与统计显著性。

开放问题集中在四处。第一，**模式选择的定量判据**：何时该从 workflow 升级到 agent、从顺序升级到并行，目前多靠经验与任务级测量，缺少跨任务可迁移的阈值。第二，**成本归一化与归因**：同一模型换 harness 可致显著分数波动与排名反转，token、工具、人工与返工成本的口径不统一，排行榜难以归因到模型或模式本身。第三，**相关性与合并语义**：voting 的误差相关性、异构评估者的残余盲区、并行 reducer 的确定性，都缺少标准测量方法；合并冲突与部分失败处理也没有统一语义。第四，**跨框架编排标准**：状态 schema、检查点格式、中断/恢复协议在不同框架间不兼容，迁移成本高；如何定义可移植的编排中间表示仍是开放问题。

## 单元阅读顺序与检查方式

1. [Workflow 与 Autonomous Agent 的区分](unit:agt.harness.patterns.workflow-vs-agent)：用“控制流由谁决定”区分三者；手算四阶段 workflow 的成功率/期望成本、agent 的步数方差与覆盖率盈亏平衡；说清混合架构的契约、上限与回退。
2. [Prompt Chaining 与 Routing](unit:agt.harness.patterns.chaining-routing)：写 gate 的误接受/误拒绝公式；手算 gate 通过率、路由成本/解决率、级联升级与拆链盈亏平衡；设计规则→分类器→LLM→兜底的分层路由。
3. [Parallelization 与 Orchestrator-Workers](unit:agt.harness.patterns.parallel-orch)：推导多数票、sectioning 加速比、token 放大与覆盖饱和；手算 voting 成本、并发上限、部分失败成功率；设计 orchestrator 的预算、去重与合并规则。
4. [Evaluator-Optimizer 与反思循环](unit:agt.harness.patterns.evaluator-optimizer)：推导几何收敛的停机点、封顶通过概率与共享盲区；手算最优轮数、期望轮数与人工返工阈值；设计外部验证接入与无进展检测。
5. [图编排与确定性边界](unit:agt.harness.patterns.langgraph-orchestration)：写状态转移与 reducer 交换律/幂等条件；手算检查点间隔、审批阈值与路径数量；设计带检查点与人工中断的状态图，划清确定性逻辑边界。

检查方式：给定任务描述、模型单价、单步成功率、失败返工成本与延迟要求，能否在十分钟内选出架构、写出成本公式并给出回退方案？给定“成本降了但解决率崩了”“并行后偶现不一致”“恢复后重复退款”等现象，能否按单元 1→5 的顺序定位到覆盖率、路由、合并、检查点或 reducer？完成标准是能独立复算五个单元的手算示例，并解释每个公式的成立条件与失效边界。跨单元阅读时，可配合 [Harness 评估与可观测性](topic:agt.harness.eval) 选择指标与轨迹记录，配合 [持久化、幂等与故障恢复](topic:agt.harness.recovery) 检查恢复与幂等实现。
