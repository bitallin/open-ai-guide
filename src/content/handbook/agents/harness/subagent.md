---
uid: agt.harness.subagent
kind: topic
title: 子代理与任务委派
description: 从上下文隔离、任务契约、并行编排到失败传播与拆分判据，系统说明子代理何时值得用、如何设计接口与控制成本，以及何时应回到单代理或确定性工作流。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

当一个任务需要读 30 个文件、覆盖 20 个来源，或同时验证 5 个假设时，主代理的上下文很快被探索日志填满，串行工具调用也把墙钟时间拉长。子代理把这些子任务接过去：每个子代理拥有独立上下文、受限工具集与自己的预算，只通过任务说明接收输入、通过结构化结果返回产出。主代理因此可以保留容量做规划、综合与验证，也可以在只读探索上获得并行加速。但子代理不是免费的扩展：任务说明必须写清目标、约束、工具、输出与截止条件；并行会带来去重、仲裁、写冲突与数倍 token 成本；委派链会把虚假汇报、目标衰减与活锁放大；很多任务其实用单代理加工具或确定性工作流更可靠。

本主题围绕四个问题组织：**接口**——父子代理之间传什么、怎么验证返回结果？**并行**——orchestrator-workers 如何拆解、分派、去重与仲裁，并行度与成本如何计算？**失败**——局部失败如何沿委派链传播，如何用独立验证与进度度量拦截？**边界**——哪些任务不该拆，不拆时有哪些替代方案，如何用成功率、总 token、时间与调试可追溯性做决策？四个问题对应四个单元，形成“接口 → 并行 → 失败 → 何时不拆”的闭环。

学完本主题，你应能：

1. 为一个子任务写出完整契约与结果信封，说明隔离如何减少主上下文污染、为什么不一定减少总 token，以及接口不清如何导致重复工作、遗漏约束与错误合并。
2. 设计 orchestrator-workers 的并行派发、去重、校验与仲裁流程，推导最优并行度、加速比与拆分盈亏平衡，区分只读并行与写分区。
3. 识别委派链中的规格、协调与验证失败，计算虚假汇报的后验概率、约束衰减与并行不一致概率，诊断委派活锁并设计独立验证与深度上限。
4. 用四道闸门判断任务是否值得拆分，比较子流程工具化、单代理分阶段提示、确定性工作流与子代理编排，给出带账本依据的结构选择与回退方案。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [上下文隔离与子任务接口](unit:agt.harness.subagent.context-isolation) | 任务契约与结果信封怎么写？隔离省什么、不省什么？接口不清如何造成返工？ | 并行调度、失败传播、拆分判据 |
| 2 | [并行委派与编排](unit:agt.harness.subagent.parallel-delegation) | orchestrator-workers 如何拆解、分派、去重与仲裁？并行度与成本如何算？ | 对等多 Agent 协议与拓扑、完整失败分类 |
| 3 | [失败传播与委派层级](unit:agt.harness.subagent.failure-propagation) | 虚假汇报、约束衰减、并行不一致与委派活锁如何发生与防护？ | 接口字段设计、并行度优化、何时不拆 |
| 4 | [何时拆分与替代方案](unit:agt.harness.subagent.when-not) | 哪些任务不该拆？工具化、单代理分阶段提示与工作流如何替代？ | 通用工作流模式、规划算法 |

单元 1 是入口：先定义父子代理之间的信息边界与契约，否则后续的并行与失败分析都缺少对象。单元 2 在单元 1 的契约之上讨论“多派几个 worker 是否值得”，把并行收益、综合成本、去重与写冲突放在同一账本。单元 3 回答“并行与深层委派会怎样失败”，为单元 2 的流程补上验证、深度上限与进度检测。单元 4 把前三者收束为决策：当可验证性、耦合度、并行收益或成本价值不满足时，应回到单代理、工具化或确定性工作流。四个单元不是四个孤立技巧，而是同一条设计链：**先定契约，再算并行，再防失败，最后决定是否拆**。

<figure class="theory-figure">
<svg viewBox="0 0 760 158" role="img" aria-labelledby="subagent-map-title subagent-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="subagent-map-title">子代理与任务委派的四个单元</title>
<desc id="subagent-map-desc">从左到右依次是上下文隔离与任务接口、并行委派与编排、失败传播与委派层级、何时拆分与替代方案；前三个单元支撑最后的拆分决策，第四个单元不满足闸门时回到起点重新评估，替代方案包括单代理、工具化与确定性工作流。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="26" width="170" height="74" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="48" font-weight="700">1 上下文隔离与接口</text>
<text x="16" y="66" font-size="9" fill="#586779">任务契约 · 结果信封</text>
<text x="16" y="80" font-size="9" fill="#586779">主上下文占用 · 返工期望</text>
<rect x="196" y="26" width="170" height="74" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="208" y="48" font-weight="700">2 并行委派与编排</text>
<text x="208" y="66" font-size="9" fill="#586779">orchestrator-workers</text>
<text x="208" y="80" font-size="9" fill="#586779">最优并行度 · 去重仲裁</text>
<rect x="388" y="26" width="170" height="74" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="400" y="48" font-weight="700">3 失败传播与层级</text>
<text x="400" y="66" font-size="9" fill="#586779">虚假汇报 · 约束衰减</text>
<text x="400" y="80" font-size="9" fill="#586779">并行不一致 · 委派活锁</text>
<rect x="580" y="26" width="176" height="74" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="592" y="48" font-weight="700">4 何时拆分与替代</text>
<text x="592" y="66" font-size="9" fill="#586779">四道闸门 · 净收益账本</text>
<text x="592" y="80" font-size="9" fill="#586779">工具化 · 分阶段 · 工作流</text>
<path d="M174 63 H190" stroke="#586779" stroke-width="1.4" marker-end="url(#subagent-arrow)"/>
<path d="M366 63 H382" stroke="#586779" stroke-width="1.4" marker-end="url(#subagent-arrow)"/>
<path d="M558 63 H574" stroke="#586779" stroke-width="1.4" marker-end="url(#subagent-arrow)"/>
<path d="M668 100 V124 H92 V104" fill="none" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#subagent-arrow-back)"/>
<text x="286" y="140" font-size="9" fill="#5b4b9a">决策回流：不满足闸门时回到起点重新评估</text>
<defs>
<marker id="subagent-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
<path d="M0 0 L8 4 L0 8 Z" fill="#586779"/>
</marker>
<marker id="subagent-arrow-back" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
<path d="M0 0 L8 4 L0 8 Z" fill="#5b4b9a"/>
</marker>
</defs>
</g>
</svg>
<figcaption>图 1：四个单元按接口、并行、失败与拆分决策排列；前三个单元支撑第四个单元的判断，第四个单元在不满足条件时回到起点重新评估（替代方案见单元 4）。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，本主题位于“方法分化”阶段的子代理隔离路线，并延伸到“前沿探索”阶段的多代理失败与活性问题。早期 harness 主要靠单代理循环与手写工具串联；Anthropic 在 2024 年的工程博客中把 workflow 与 agent 区分开，提出 prompt chaining、routing、parallelization、orchestrator-workers、evaluator-optimizer 等可组合模式，并建议先用最简单方案（[Building effective agents](source:anthropic-agents-2024)，工程博客，2024）。这为“什么时候该拆”提供了最初的工程判据。

2025 年出现了两条方向相反的工程证据。Anthropic 的多代理研究系统工程博客展示了 orchestrator-workers 在广度检索上的收益：主代理规划、并行派出子代理、子代理在独立上下文中探索并返回摘要；同时报告多代理的 token 成本显著高于单代理（[How we built our multi-agent research system](source:anthropic-multiagent)，工程博客，2025）。Cognition 的工程博客则从编码任务出发，主张不要默认构建多代理，因为动作携带隐含决策，缺少共享上下文的子代理会产生冲突决定（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客，2025）。两条证据并不矛盾，而是把“任务结构”推到了决策中心：只读、独立、可验证的广度任务可能受益；强耦合、需要连续隐含决策的任务应保持共享上下文或单代理。

同一时期，研究侧开始系统整理多 Agent 失败。MAST 把失败归为规格与系统设计、智能体间失调、任务验证（含终止相关模式）三类共 14 种模式（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，2025）；2026 年的工作进一步讨论委派诱导的活锁：外部受控的委派 endpoint 把 harness 的完成阈值卡在刚好不可达处，使 Agent 陷入验证循环，摘要报告对抗性委派把 pooled liveness failure（合并活性失败率）从 4.60% 提高到 41.79%（[Livelock in the Agent Harness](source:livelock-2026)，预印本，2026；arXiv 页面注明已被 IEEE TPS 2026 接收）。这些工作把“子代理”从架构口号变成需要接口、预算、验证与活性设计的控制层问题。与本方向其他主题的关系是：循环、工具、上下文、权限、恢复与验证是单代理 harness 的基础机制，本主题把它们组合进父子代理的委派结构；与多 Agent 方向的关系是：对等 Agent 的协议、拓扑、协商与共识归 [Multi-Agent 与自主学习](branch:agt.multi)，本主题只处理单任务内的委派。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools)（工具 schema、调用解析与错误语义）与 [上下文管理、压缩与工件](topic:agt.harness.context)（token 预算、压缩、工件外置与交接）。没有这两块，任务契约、结果信封与上下文隔离都无从谈起；建议先读完这两个主题，再进入本主题。若对循环与终止条件不熟，可先看 [Agent Loop 与状态机](topic:agt.harness.loop) 与 [预算、步数与终止控制](unit:agt.harness.loop.budget-control)。

关联与分工：并行与图编排的通用模式归 [设计模式与编排](topic:agt.harness.patterns)；多 Agent 的中心化、层级、去中心化拓扑与辩论归 [协作拓扑与角色分工](topic:agt.multi.topology)；对等 Agent 的通信开销、错误传播、死锁与活锁归 [通信开销与错误传播](topic:agt.multi.failure)；终态验收与独立验证归 [验证器、测试与反馈](topic:agt.harness.verification)；工具最小权限与审批归 [权限、审批与安全边界](topic:agt.harness.permissions)；幂等键与检查点归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)。

岗位路径上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）“领域 Harness 与委派”阶段的核心内容，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）“多步任务、RAG 与决策”及进阶“多 Agent 协作应用”的关联内容。实际工作中，它对应任务拆分、子代理配置、并行编排、结果汇总与失败复盘的职责。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先在 [上下文隔离与子任务接口](unit:agt.harness.subagent.context-isolation) 写出任务契约与结果信封，算清隔离对主上下文与总 token 的影响；再在 [并行委派与编排](unit:agt.harness.subagent.parallel-delegation) 推导最优并行度、拆分盈亏平衡与去重并集；随后在 [失败传播与委派层级](unit:agt.harness.subagent.failure-propagation) 计算虚假汇报后验、约束衰减与并行不一致概率，理解委派活锁；最后在 [何时拆分与替代方案](unit:agt.harness.subagent.when-not) 用四道闸门与净收益账本做结构选择。

**路线 B（按线上问题切入）**：主上下文被探索日志挤满、子代理返回无法合并 → 查单元 1 的契约与输出信封；并行慢、token 涨、结果重复或写冲突 → 查单元 2 的并行度、去重与写分区；子代理说完成但验收失败、多层委派目标丢失、任务反复等待不推进 → 查单元 3 的虚假汇报、约束衰减、并行不一致与活锁；任务本来简单却被拆成多代理、成功率不升反降、调试变难 → 查单元 4 的四道闸门与替代方案。

**路线 C（研究复现）**：对每一个多代理结论追问：任务是否只读、独立、可验证？与单代理的预算是否对齐？token、墙钟时间、尝试次数与调试成本是否报告？证据是同行评议、预印本、工程博客还是官方文档？MAST 的类别如何对应可测量的失败率？活锁与约束衰减是否有可复现的基准？

可观察成果：① **接口设计**——能写出子任务契约、结果信封与验证流程，说明每个字段防的失败；② **并行账本**——能推导最优并行度、计算拆分盈亏平衡与去重/冲突期望，区分只读并行与写分区；③ **失败诊断**——能用贝叶斯后验、约束衰减与进度度量诊断虚假汇报、目标丢失与活锁，设计深度上限与独立验证；④ **结构决策**——能用四道闸门与净收益账本决定是否拆分，比较工具化、分阶段提示与工作流，并给出回退方案。

## 研究前沿与开放问题

当前前沿集中在三组问题，证据类型以预印本与工程博客为主，读时应保留条件与不确定性。

1. **多代理失败模式与委派活锁（预印本，2025–2026）。** MAST 把多 Agent 失败归为规格与系统设计、智能体间失调、任务验证（含终止相关模式）三类共 14 种模式（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，2025）；活锁研究给出对抗性委派机制：外部受控 endpoint 把完成阈值卡在不可达处，摘要报告 pooled liveness failure（合并活性失败率）从 4.60% 提高到 41.79%（[Livelock in the Agent Harness](source:livelock-2026)，预印本，2026；arXiv 页面注明已被 IEEE TPS 2026 接收）。争议与开放问题：失败分类来自质性标注，论文报告内部标注一致性 κ=0.88，但类别边界、跨框架复现与受控实验仍待检验；缺少可复现的失败基准；约束保留率、活锁进度度量与验证器漏检率尚无统一口径。
2. **Orchestrator-workers 的成本与共享上下文权衡（工程博客，2025）。** Anthropic 报告多代理研究系统在广度检索上的收益与约 15 倍于聊天的 token 成本（[How we built our multi-agent research system](source:anthropic-multiagent)，工程博客，2025）；Cognition 主张编码任务应共享上下文、不要默认多代理（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客，2025）。争议与开放问题：多代理收益有多少来自结构、多少来自更多 token？在等预算单代理基线下，哪些任务类别能稳定显示结构收益？任务可分解性、耦合度与可验证性能否被量化并自动检查？
3. **接口、验证与成本记账的标准化（官方文档与预印本，2024–2025）。** Claude Code 文档描述了子代理的独立上下文、系统提示、工具访问与权限（[Subagents](source:claude-subagents-docs)，官方文档，2025）；Anthropic 2024 年的工程博客给出 workflow/agent 与可组合模式的判据（[Building effective agents](source:anthropic-agents-2024)，工程博客，2024）；AI Agents That Matter 主张同时报告成本、可靠性与可复现性（[AI Agents That Matter](source:agents-matter-2024)，预印本，2024）。开放问题：任务契约是否“足够决策”如何检查？子代理摘要应保留什么、丢失什么？多代理的 token 与失败成本应如何归因到父任务、子任务与验证器？子代理与工具化、工作流之间的边界是否会随模型长上下文与自我验证能力提升而移动？

## 单元阅读顺序与检查方式

1. [上下文隔离与子任务接口](unit:agt.harness.subagent.context-isolation)：写出任务契约的输入字段与结果信封的输出字段；用重复发送模型手算主上下文占用与总 token，解释为什么隔离省主上下文却不一定省总 token；说明接口不清导致的重复工作、遗漏约束与错误合并如何观测。
2. [并行委派与编排](unit:agt.harness.subagent.parallel-delegation)：描述 orchestrator-workers 的拆解、分派、校验、去重、仲裁与综合；推导最优并行度与加速比，计算拆分盈亏平衡；用容斥原理手算并集与冗余率，用期望重叠估计写冲突。
3. [失败传播与委派层级](unit:agt.harness.subagent.failure-propagation)：说明 MAST 三类失败在委派链中的表现；计算虚假汇报的后验与独立验证阈值、约束衰减与并行一致概率；定义进度度量并区分死锁与活锁，给出深度上限与升级流程。
4. [何时拆分与替代方案](unit:agt.harness.subagent.when-not)：用四道闸门判断任务是否值得拆；计算净收益、盈亏平衡与每次成功成本；比较工具化、单代理分阶段提示、确定性工作流与子代理编排，并给出回退方案。

**检查方式**：给定一个任务描述、子任务数量、模型预算与验收条件，能否在十分钟内写出任务契约与结果信封、估算并行墙钟时间与 token 成本、指出最可能的失败模式（规格、协调或验证），并判断是否应该拆、若拆该如何分区与验证？若不能，回到对应单元重读手算示例。完成标准是能独立复算四个单元的核心算例，并能对一份多代理方案给出有条件的支持或反对意见。

## 参考资料

- [Building effective agents](source:anthropic-agents-2024)：工程博客（一手，2024）；workflow 与 agent 的区分、可组合模式、先用最简单方案。
- [How we built our multi-agent research system](source:anthropic-multiagent)：工程博客（一手，2025）；orchestrator-workers、子代理摘要与 token 成本。
- [Don't Build Multi-Agents](source:cognition-multiagents)：工程博客（一手，2025）；共享上下文、隐含决策与反方观点。
- [Subagents](source:claude-subagents-docs)：官方文档（2025）；子代理的独立上下文、系统提示、工具访问、权限与返回方式。
- [Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)：预印本（2025）；MAST 失败分类。
- [Livelock in the Agent Harness](source:livelock-2026)：预印本（2026；arXiv 页面注明已被 IEEE TPS 2026 接收）；委派诱导的活性失败。
