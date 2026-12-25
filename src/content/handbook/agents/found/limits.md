---
uid: agt.found.limits
kind: topic
title: 失败模式、可靠性与理论边界
description: 把长程 Agent 的错误累积、循环与漂移、工具误用、上下文退化与评估困难组织成一条可靠性主线，给出可复算的账本、诊断顺序与证据边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 30 步的 Agent 任务，单步成功率 95%，整体成功率却只有约 21.5%；一个标称 200K 窗口的模型，关键证据放在中间时仍然会被忽略；一个拥有全部工具的 Agent，在低权限工具足够时仍选择了高权限工具；一个基准分数从 60% 涨到 75%，却可能只是数据污染或换了 harness。这些现象指向同一个问题：**长程 Agent 的可靠性不是单步能力的简单叠加，而是错误累积、过程控制、工具权限、上下文利用与评估口径共同作用的结果**。

本主题是 [Agent 基础、推理、规划与决策](branch:agt.found) 的收束章节：前面的主题讲“如何推理、规划、搜索、记忆、决策与反思”，本主题反过来问“这些机制在长程、开放、带工具的环境中为什么会失效，如何度量，边界在哪里”。它不提供新的提示技巧，而是提供一套**失败模式清单、可复算的账本、诊断顺序与证据判断方法**。学完本主题，你应能：

1. 在给定单步成功率、步数与恢复机制时推导整体成功率，区分独立失败、相关失败与错误级联。
2. 从轨迹日志识别重复循环、目标漂移、委托诱导活锁与投机行为，给出状态哈希、目标复述、预算上限与外部终止检查。
3. 诊断参数错误、过度权限选择与间接提示注入，设计最小权限、参数校验、沙箱与执行前审批的组合。
4. 解释位置偏差、context rot 与上下文污染，比较压缩、外部工件、检索精选与上下文隔离的收益与代价。
5. 区分可计算性/复杂度边界、经验结论与有争议的研究主张，按成本、可靠性与可复现性报告评估。

## 知识树：五个单元的分工

五个单元按“失败如何累积 → 过程如何失控 → 工具如何越界 → 上下文如何退化 → 评估与理论如何限制我们”排列。表 1 给出每个单元回答的问题、核心机制与不覆盖的边界。

| 顺序 | 知识单元 | 回答的问题 | 核心机制/账本 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [错误累积与级联失败](unit:agt.found.limits.error-compound) | 单步成功率如何决定整体？错误怎样被写入上下文并放大？ | 乘积衰减、$p_{\text{eff}}$、污染模型、检查点工作量、验证器正确率 | 不展开循环检测、工具权限、上下文位置偏差 |
| 2 | [循环、目标漂移与投机](unit:agt.found.limits.loops-drift) | 为什么 Agent 会绕圈、忘记目标、无限等待或假装完成？ | 状态哈希、无进展窗口、$p_{\text{never}}$ 活锁模型、放弃后验阈值、投机收益阈值 | 不重复乘积衰减与检查点；不展开重规划期望成本 |
| 3 | [工具误用与过度权限](unit:agt.found.limits.tool-misuse) | 参数错、选错工具、权限过高与提示注入如何造成损害？ | schema 不匹配概率、权限—风险效用、$\alpha\beta\gamma$ 泄露模型、审批成本 | 不展开工具 schema/调用解析的工程实现；不展开注入防御协议 |
| 4 | [上下文退化与长上下文失效](unit:agt.found.limits.context-rot) | 为什么窗口大不等于用得好？长历史记忆为何仍会失败？ | 位置权重、注意力稀释、污染累积、压缩盈亏平衡、记忆复合成功率 | 不展开压缩/工件/缓存实现；不展开记忆写入与冲突消解 |
| 5 | [理论边界与评估困难](unit:agt.found.limits.theory-eval) | 哪些是理论限制？分数提升为何难以解释？ | 可计算性/复杂度、有限状态、成本/可靠性/可复现性、污染模型、任务时域、样本量 | 不展开基准环境与轨迹评估细节；不展开统计推断课程 |

单元 1 是入口：先建立“错误会累积”的直觉与账本；单元 2 把视角从“错误数量”转到“过程是否推进、目标是否保持”；单元 3 把失败从“任务做不成”扩展到“做了不该做的事”；单元 4 解释“为什么信息在上下文里却用不上”；单元 5 把前四个单元放到评估与理论层面，回答“我们如何知道它真的变好了”。建议按 1→5 阅读；读到单元 5 时可回看单元 1 的乘积模型，理解“理论边界”与“经验可靠性”不是同一件事。

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="limits-map-title limits-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="limits-map-title">失败模式、可靠性与理论边界五单元地图</title>
<desc id="limits-map-desc">从左到右是错误累积、循环与漂移、工具误用、上下文退化与理论边界五个单元；下方一条横条表示单步可靠性、恢复、上下文与评估口径共同决定长程可靠性。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="22" width="140" height="62" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="14" y="46">1 错误累积</text>
<text x="14" y="64" font-size="9" fill="#586779">乘积衰减 · 级联 · 检查点</text>
<rect x="156" y="22" width="140" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="166" y="46">2 循环与漂移</text>
<text x="166" y="64" font-size="9" fill="#586779">状态哈希 · 活锁 · 放弃</text>
<rect x="308" y="22" width="140" height="62" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="318" y="46">3 工具误用</text>
<text x="318" y="64" font-size="9" fill="#586779">schema · 权限 · 注入</text>
<rect x="460" y="22" width="140" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="470" y="46">4 上下文退化</text>
<text x="470" y="64" font-size="9" fill="#586779">位置 · 稀释 · 污染</text>
<rect x="612" y="22" width="144" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="622" y="46">5 理论边界</text>
<text x="622" y="64" font-size="9" fill="#586779">时域 · 污染 · 争议</text>
<path d="M144 53 H156 M296 53 H308 M448 53 H460 M600 53 H612" stroke="#586779" stroke-width="1.4" fill="none"/>
<rect x="80" y="112" width="600" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="96" y="128" font-size="10" fill="#586779">长程可靠性 = 单步可靠性 × 错误恢复 × 过程控制 × 上下文利用 × 评估口径</text>
</g>
</svg>
<figcaption>图 1：五个单元从错误累积与过程失控，经工具误用与上下文退化，收束到理论边界与评估；底部横条表示这些因素共同决定长程可靠性。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent 基础理论演进主线](story:agt.found) 中，本主题位于“开放问题”阶段，但它并不是孤立的一章：前面每个阶段的进展都留下了新的失败模式。早期符号规划提供了可验证语义，却受封闭世界与手工建模限制；ReAct 把推理与工具行动交错，却让错误可以沿轨迹传播；搜索与反思用更多计算换正确率，却带来成本、循环与自评偏差；记忆让 Agent 跨会话复用经验，却引入写入质量、冲突与时效问题。本主题把这些线索收拢为“长程可靠性”这一共同问题。

2024–2026 年的证据把可靠性研究推进到可测量阶段：[METR 的任务时域研究](source:metr-horizon-2025)（同行评议，NeurIPS 2025）用任务时长刻画能力增长与长任务失败；[Context Rot](source:chroma-context-rot)（技术报告，2025）与 [Lost in the Middle](source:lost-middle-2023)（同行评议，TACL 2024）说明有效上下文小于标称窗口；[MAST](source:why-multi-fail)（预印本，2025）把多 Agent 失败归为规格、协调与验证三类；[重规划基准](source:replan-benchmark-2026)（预印本，2026）把工具失败后的异常恢复作为独立评测；[计划承诺阈值理论](source:plan-commitment-2026)（预印本，2026）讨论修复/重规划/放弃；[活锁](source:livelock-2026)（预印本，2026）与 [过度权限工具选择](source:toolpriv-2026)（同行评议，Findings of EMNLP 2026）刻画委托与权限的结构性风险；[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025）主张同时报告成本、可复现性与可靠性；[Illusion of Thinking](source:illusion-thinking-2025)（同行评议，NeurIPS 2025；有争议）及其 [评论](source:illusion-comment-2025)（预印本评论，2025）则把“推理模型复杂度边界”变成有争议的公开讨论。这些工作不是“给 Agent 判死刑”，而是把“为什么长任务会失败”从个案叙事变成可测量、可比较、可反驳的问题。

## 先修、关联与岗位路线

硬先修是 [Agent 推理](topic:agt.found.reasoning)（思维链、交错推理、反思的基本概念）与 [LLM Agent 架构范式](topic:agt.found.llm)（四模块、感知—规划—行动—反思循环、ReAct）。若想理解“失败后如何修复/重规划/放弃”，需要先读 [任务分解与规划](topic:agt.found.planning) 与 [执行监控、重规划与计划修复](unit:agt.found.planning.replan)；若想理解“上下文如何组织与压缩”，可读 [上下文管理、压缩与工件](topic:agt.harness.context)；若想理解“记忆如何写入与遗忘”，可读 [记忆机制](topic:agt.found.memory)；若想理解“工具权限与注入防御”，可读 [权限、审批与安全边界](topic:agt.harness.permissions)。

关联与边界需要分清：[Agent 与多轮任务评估](topic:ev.eval.agent) 负责基准设计、环境型评估、轨迹评估与可靠性指标；[研究问题、假设与可证伪性](topic:ev.res.method) 负责假设、竞争解释、预注册与统计推断；本主题只讨论 Agent 特有的失败模式、可靠性账本与评估口径，不重复基准环境实现与统计课程。[持久化、幂等与故障恢复](topic:agt.harness.recovery) 与 [验证器、测试与反馈](topic:agt.harness.verification) 负责恢复与验证的工程实现；本主题讲“为什么需要、如何度量、何时失效”。[反思、自我修正与元认知](topic:agt.found.reflection) 讨论单步/跨尝试的语言化反思；本主题只把反思当作可被错误放大或投机的环节之一。本主题也不重复 [Agent 决策理论、不确定性与风险](topic:agt.found.decision) 的 MDP/POMDP 与效用推导，只在需要时引用“风险/成本/放弃”的概念。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）核心阶段“多步任务、RAG 与决策”的可靠性基础，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段“评估、可观测与失效分析”的直接支撑，也是 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）前沿阶段“评估失效与涌现风险”的入口；对 **对齐与可解释性研究员**（[对齐与可解释性研究员](path:alignment-research)）、**具身智能算法工程师**（[具身智能算法工程师](path:embodied)）与 **强化学习工程师**（[强化学习工程师](path:rl)），本主题提供长程可靠性、工具风险与评估口径的共同语言。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先写乘积衰减与有效成功率，手算检查点间隔与验证器正确率；再学状态哈希、无进展窗口、活锁与放弃阈值；接着学 schema 校验、过度权限与注入泄露模型；然后学位置偏差、注意力稀释、污染与压缩盈亏平衡；最后学理论边界、成本/可靠性/可复现性、污染、任务时域与 Illusion of Thinking 争议。

**路线 B（线上诊断）**：长任务“越跑越错”→ 查 [错误累积与级联失败](unit:agt.found.limits.error-compound) 的检测率、污染与检查点；反复调用/停不下来 → 查 [循环、目标漂移与投机](unit:agt.found.limits.loops-drift) 的状态哈希、活锁与放弃阈值；工具调用报错/越权/数据外泄 → 查 [工具误用与过度权限](unit:agt.found.limits.tool-misuse) 的 schema、权限、注入与审批；窗口够大但答案错 → 查 [上下文退化与长上下文失效](unit:agt.found.limits.context-rot) 的位置、稀释、污染与检索；分数涨了但说不清为什么 → 查 [理论边界与评估困难](unit:agt.found.limits.theory-eval) 的成本、可靠性、污染与统计。

**路线 C（研究复现）**：对每个结论追问证据类型（预印本/同行评议/技术报告/会议）、任务与模型、harness、预算、评测集、统计口径与失败分析；把单篇最佳结果当作待验证假设，检查基准是否饱和或污染，区分理论边界与经验现象。

可观察成果：① 能在给定单步成功率、步数与恢复机制时推导整体成功率，并设计检查点、验证器、回滚与步数预算；② 能从轨迹日志识别循环、漂移、活锁与投机，给出状态哈希、目标复述、预算与外部终止检查；③ 能诊断过度权限与提示注入路径，设计最小权限、参数校验、沙箱与审批的组合；④ 能解释位置偏差、context rot 与污染，给出压缩/外部工件/检索精选/隔离的权衡；⑤ 能按成本、可靠性与可复现性报告评估，区分理论边界、经验结论与有争议的研究主张。

## 研究前沿与开放问题

本主题的前沿可以概括为四组相互关联的问题，证据类型需要逐项标注。**长程可靠性与恢复**：[METR 任务时域](source:metr-horizon-2025)（同行评议，NeurIPS 2025）显示时域增长但长任务仍失败；[重规划基准](source:replan-benchmark-2026)（预印本，2026）把工具失败后的异常恢复作为独立评测；[MAST](source:why-multi-fail)（预印本，2025）把多 Agent 失败归为规格、协调与验证；[活锁](source:livelock-2026)（预印本，2026）刻画委派诱导的活性失败。争议在于：时域指标对 harness/成本/任务分布的敏感性、恢复率如何定义与复现、多 Agent 失败分类的跨框架可比性。**上下文与记忆**：[Lost in the Middle](source:lost-middle-2023)（同行评议，TACL 2024）给出位置偏差证据；[Context Rot](source:chroma-context-rot)（技术报告，2025）报告非均匀退化（部分任务呈非单调），但不是同行评议；[MemoryAgentBench](source:memoryagentbench-2025)（预印本，2025）显示测试时学习与长程理解弱；[记忆综述](source:memory-survey-2024)（同行评议，ACM TOIS 2025）提供分类。争议在于：有效上下文如何测量、记忆能否替代精选上下文、压缩保留率如何保证。**工具风险与权限**：[ToolEmu](source:toolemu-2023)（同行评议，ICLR 2024）用 LM 模拟工具风险；[ToolPrivBench](source:toolpriv-2026)（同行评议，Findings of EMNLP 2026）研究过度权限选择。争议在于：权限标注标准、组合风险、注入防御与审批疲劳。**理论边界与评估**：[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025）主张成本、可复现性与可靠性；[Illusion of Thinking](source:illusion-thinking-2025)（同行评议，NeurIPS 2025）讨论复杂度边界，但 [评论](source:illusion-comment-2025)（预印本评论，2025）质疑其实验设计与复杂度口径；METR 时域依赖 harness、成本与任务分布，不能单点外推。

开放问题包括：如何定义可校准的“长程可靠性”联合指标（成功率、恢复率、成本、副作用、人工接管率）？如何为失败注入与恢复率设计可复现协议？如何区分“模型能力不足”“harness 设计缺陷”“评估口径失真”？如何测量与降低数据污染、基准饱和与基准过拟合？如何把理论边界（可计算性/复杂度）与经验局限（当前模型/任务/提示）分开，并设计能区分竞争解释的实验？如何让权限、审批与沙箱在安全与可用性之间取得可验证的平衡？这些问题直接连接 [Agent 与多轮任务评估](topic:ev.eval.agent)、[研究问题、假设与可证伪性](topic:ev.res.method)、[Harness 评估与可观测性](topic:agt.harness.eval) 与 [持久化、幂等与故障恢复](topic:agt.harness.recovery)。

## 单元阅读顺序与检查方式

1. [错误累积与级联失败](unit:agt.found.limits.error-compound)：写乘积衰减与 $p_{\text{eff}}$ 公式，手算 20/30/50 步成功率、检查点间隔与验证器正确率，解释 MAST 的规格/协调/验证三类失败。
2. [循环、目标漂移与投机](unit:agt.found.limits.loops-drift)：写状态哈希、无进展窗口、$p_{\text{never}}$ 活锁模型与放弃后验阈值，手算误报率、活锁成功率与投机收益阈值，设计终止条件。
3. [工具误用与过度权限](unit:agt.found.limits.tool-misuse)：手算 schema 不匹配概率、过度权限阈值与 $\alpha\beta\gamma$ 泄露期望损失，解释最小权限、参数校验、沙箱与审批的组合。
4. [上下文退化与长上下文失效](unit:agt.found.limits.context-rot)：手算位置权重、注意力稀释、污染累积与压缩盈亏平衡，区分 Lost in the Middle、Context Rot、MemoryAgentBench 的证据类型。
5. [理论边界与评估困难](unit:agt.found.limits.theory-eval)：手算 $2^n$ 复杂度、样本量/置信区间、污染模型与 $T_{50}$，并列 Illusion of Thinking 与评论，写出成本/可靠性/可复现性报告清单。

检查方式：给定一个“长任务失败”的案例，能否按“错误累积 → 过程控制 → 工具权限 → 上下文 → 评估口径”的顺序定位？给定一个基准分数提升，能否列出至少三项需要同时报告的信息（成本、可靠性、可复现性、污染检查、统计不确定性）？给定一个研究结论（预印本、同行评议或技术报告），能否说明它的证据类型、适用条件与反方证据？完成标准是能独立复算五个单元的手算示例，并说明每个结论的成立条件与失效边界。
