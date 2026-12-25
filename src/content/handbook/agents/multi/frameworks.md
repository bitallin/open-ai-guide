---
uid: agt.multi.frameworks
kind: topic
title: 多 Agent 框架
description: 比较对话式、图与 SOP、角色团队与运行平台四类多 Agent 框架，建立从协调模型、状态持久化、可观测性到等预算评估的选型与诊断框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多 Agent 框架看起来是在选“库”或“SDK”，实际是在选**协调模型**：谁决定下一位发言者、控制流写在哪里、状态如何保存、失败如何恢复、协作过程如何被观察和验证。同一个任务，用群聊框架、状态图框架、角色团队框架或运行平台来实现，得到的不是“同一系统的不同语法”，而是不同的失败方式与成本结构：群聊灵活但控制流隐式、token 随轮数二次增长；状态图可审计但需要预先设计、改图成本高；角色团队贴近业务流程但模板假设强；运行平台方便并行与部署，却把消息语义、容错与运维复杂度带入系统。

这个模块要回答：AutoGen、CAMEL 如何用对话组织协作？LangGraph、MetaGPT 如何用状态图与标准流程约束协作？CrewAI、ChatDev、AgentScope、Google ADK 如何用角色团队、瀑布流程与平台抽象支撑开发？这些抽象之间如何比较，框架能否弥补协调设计缺陷，社区宣传的多 Agent 性能优势在等预算条件下是否仍然成立？学完本模块，你应能：

1. 把常见框架按 Agent 原语、状态图、角色团队与运行平台四类抽象归类，并说明其控制流假设。
2. 解释对话式、图/SOP、角色团队与平台四类协作机制，写出带预算、终止条件、检查点与重试的执行流程。
3. 推导并手算群聊 token 预算、检查点重放成本、并行加速上界与等预算成功率比较，判断协作收益是否真实。
4. 用检查点、重试、可观测性、沙箱、人工介入与协议接入等维度做选型矩阵，识别框架默认提示与流程造成的偏差。
5. 说明 2025–2026 年框架整合（Microsoft Agent Framework、OpenAI Agents SDK、Google ADK、AgentScope 1.0）对选型与迁移的影响。

## 知识树：四个单元的分工

本主题按“对话式 → 图与 SOP → 角色团队与平台 → 抽象比较”组织四个单元。前三个单元分别展开三类主要抽象，第四单元横向比较并给出选型与评估方法；它们不是四个孤立工具的介绍，而是四种对“控制流与状态放在哪里”的回答。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [对话式协调：AutoGen 与 CAMEL](unit:agt.multi.frameworks.conversational) | 可对话 Agent、群聊管理器、代码执行器如何工作？CAMEL 如何用角色扮演与 inception prompting 减少偏离？隐式控制流为何需要预算与终止条件？ | 不展开状态图、SOP 与角色团队平台；拓扑与协议细节归相邻主题 |
| 2 | [图与 SOP：LangGraph 与 MetaGPT](unit:agt.multi.frameworks.graph-sop) | 状态图如何表达节点、边、共享状态与条件分支？检查点与人工中断如何支持恢复与重放？MetaGPT 如何用 SOP 与结构化文档交接？ | 不重复群聊 token 推导；不展开 CrewAI/ChatDev/AgentScope 的平台细节 |
| 3 | [角色团队与平台：CrewAI、ChatDev 与 AgentScope](unit:agt.multi.frameworks.role-platforms) | CrewAI 的角色、任务与流程如何组织团队？ChatDev 的瀑布阶段如何生成软件？AgentScope 的消息、分布式执行与容错提供什么？ADK 的开发者/部署抽象是什么？ | 不重复 LangGraph 检查点与 MetaGPT SOP；不展开跨框架选型矩阵 |
| 4 | [框架抽象比较与选型边界](unit:agt.multi.frameworks.comparison) | 四类抽象如何比较？评估框架要看哪些能力？为什么跨框架基准不可直接比较？如何用等预算基线与统计检验判断协作收益？ | 不重复各框架 API 与单框架机制；只做横向比较与比较方法 |

<figure class="theory-figure">
<svg viewBox="0 0 760 226" role="img" aria-labelledby="fw-map-title fw-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="fw-map-title">多 Agent 框架四个单元与共同判据</title>
<desc id="fw-map-desc">从左到右依次是对话式协调、图与 SOP、角色团队与平台、框架抽象比较四个单元，箭头表示从机制到比较的阅读顺序；底部横条列出控制流、状态持久化、可观测性、沙箱、人工介入与成本对齐等共同判据。</desc>
<defs><marker id="fw-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="18" width="172" height="78" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="16" y="40" font-weight="700">1 对话式协调</text>
<text x="16" y="58" font-size="10">AutoGen · CAMEL</text>
<text x="16" y="74" font-size="9" fill="#586779">可对话 Agent · 群聊 · 代码执行</text>
<text x="16" y="88" font-size="9" fill="#586779">隐式控制流 · 轮次与预算</text>
<rect x="194" y="18" width="172" height="78" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="204" y="40" font-weight="700">2 图与 SOP</text>
<text x="204" y="58" font-size="10">LangGraph · MetaGPT</text>
<text x="204" y="74" font-size="9" fill="#586779">状态图 · 检查点 · 人工中断</text>
<text x="204" y="88" font-size="9" fill="#586779">SOP · 结构化文档交接</text>
<rect x="382" y="18" width="180" height="78" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="392" y="40" font-weight="700">3 角色团队与平台</text>
<text x="392" y="58" font-size="10">CrewAI · ChatDev · AgentScope</text>
<text x="392" y="74" font-size="9" fill="#586779">角色任务 · 瀑布阶段 · 消息平台</text>
<text x="392" y="88" font-size="9" fill="#586779">并行 · 容错 · ADK 部署抽象</text>
<rect x="578" y="18" width="176" height="78" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="588" y="40" font-weight="700">4 抽象比较与选型</text>
<text x="588" y="58" font-size="10">四类抽象 · 选型矩阵</text>
<text x="588" y="74" font-size="9" fill="#586779">等预算基线 · 统计检验</text>
<text x="588" y="88" font-size="9" fill="#586779">2025–2026 框架整合</text>
<rect x="6" y="122" width="748" height="26" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="18" y="139" font-size="10" fill="#586779">共同判据：控制流归属 · 状态持久化与恢复 · 可观测性 · 沙箱与权限 · 人工介入 · 成本与等预算对齐</text>
<rect x="6" y="160" width="748" height="24" rx="7" fill="#eef2fb" stroke="#b9c6df"/>
<text x="18" y="176" font-size="10" fill="#586779">相邻主题：协作拓扑（agt.multi.topology） · 通信与协议（agt.multi.protocols） · 失败与成本（agt.multi.failure） · 多 Agent 评估（agt.multi.eval）</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#fw-map-arr)">
<path d="M178 57 H192"/><path d="M366 57 H380"/><path d="M562 57 H576"/>
</g>
</svg>
<figcaption>图 1：四个单元从对话式与图/SOP 机制，到角色团队与平台抽象，最后到横向比较与等预算评估；底部列出贯穿全主题的判据与相邻主题。</figcaption>
</figure>

单元 1 是入口，解释“为什么对话式框架上手快但难控”；单元 2 接着回答“显式图与 SOP 如何换来控制权与可恢复性”；单元 3 把视角扩展到角色团队、瀑布流程与运行平台；单元 4 在前三者之上做抽象归类、选型矩阵、等预算比较与 2025–2026 整合。建议按 1→2→3→4 阅读；若正在做线上诊断，可先读单元 4 的选型矩阵，再回到对应单元查机制。

## 在技术演进主线中的位置

在 [从单 Agent 到多 Agent 协作：分工、协议与可验证性](story:agt.multi) 主线中，本主题位于“问题背景—早期方法—核心瓶颈—方法分化”的交汇处。早期方法阶段，AutoGen（[AutoGen](source:autogen-paper)，预印本，arXiv 2308.08155，2023）把可对话 Agent、群聊管理器与代码执行器组合成可编程范式；CAMEL（[CAMEL](source:camel-paper)，同行评议，NeurIPS 2023）用角色扮演与 inception prompting 让两个 Agent 自主完成任务；MetaGPT（[MetaGPT](source:metagpt-paper)，同行评议，ICLR 2024）把软件公司的 SOP 与结构化文档交接编码到多角色流程中，ChatDev（[ChatDev](source:chatdev-paper)，同行评议，ACL 2024）把瀑布阶段与角色对话编码到软件生成流程中。这些工作证明了“分工与产物交接”的可行性，也暴露了控制流隐式、成本随轮数膨胀、流程僵化等问题。

进入核心瓶颈阶段，多 Agent 系统在规模化时暴露出重复读取历史、错误沿交接链放大、循环与验证缺失；[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)（预印本，arXiv 2503.13657，2025）的 MAST 分类把这些失败归为规格与系统设计、Agent 间失调、任务验证与终止三大类。应对方向之一是显式结构与持久化：LangGraph（[LangGraph Documentation](source:langgraph-docs)，官方文档，2026 快照）用状态图、检查点与人工中断把控制流和恢复语义显式化；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025）把 handoffs、guardrails、sessions 与 tracing 做成原语。另一条方向是平台化：AgentScope（[AgentScope](source:agentscope-paper)，预印本，arXiv 2402.14034，2024；[AgentScope 1.0](source:agentscope-1-0-2025)，预印本，arXiv 2508.16279，2025）提供消息传递、并行/分布式执行与容错，Google ADK（[Agent Development Kit (ADK)](source:google-adk-docs)，官方文档，2025）把 Agent、工作流、工具、会话、评估与部署整合为开发套件。

2025–2026 年的整合信号是 Microsoft Agent Framework（[Microsoft Agent Framework Overview](source:ms-agent-framework-docs)，官方文档，2025）合并 AutoGen 的简单 Agent 抽象与 Semantic Kernel 的企业能力，并支持多 Agent 工作流与多语言。生态在向“Agent + 工作流 + handoff + 可观测性 + 部署”收敛，但默认提示、状态语义、重试与追踪格式仍不统一；因此本主题既讲各框架机制，也强调跨框架比较的边界与等预算评估。

## 先修、关联与岗位

硬先修是 [协作拓扑与角色分工](topic:agt.multi.topology) 与 [多 Agent 通信与协议](topic:agt.multi.protocols)：前者提供中心化、层级、去中心化、辩论、群聊/交接等拓扑词汇，后者提供消息模型、A2A/MCP、总线/黑板与投递语义。没有这两块，容易把“框架 API”误当成“协作设计”。

关联分工：单 Agent 循环、工具调用、上下文与子代理归 [Agent Harness 模式](topic:agt.harness.patterns) 与 [Agent Harness](branch:agt.harness)；通信冗余、错误级联、循环与可靠性模式归 [通信开销与错误传播](topic:agt.multi.failure)；任务分配、协商与冲突归 [规划、协商与冲突解决](topic:agt.multi.coordination)；任务套件、过程指标、裁判与成本统计归 [多 Agent 评估](topic:agt.multi.eval)；共享记忆、经验回放与协作学习归 [多 Agent 学习与经验迁移](topic:agt.multi.learning)；本主题只比较框架抽象与选型，不展开这些主题的算法与指标细节。

岗位上是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的进阶能力（多 Agent 协作应用、框架选型与失败诊断），也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的平台化基础（编排、检查点、可观测性、沙箱与部署抽象）。方向总览见 [Multi-Agent 与自主学习](branch:agt.multi)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。单元 1 写群聊 token 公式、手算 12 轮账本与终止概率；单元 2 推导检查点重放成本、手算 18,680 对 11,111 token 与检查点存储；单元 3 推导并行加速上界与重试期望、手算 6 任务账本；单元 4 做等预算成本比较、两比例显著性检验与选型矩阵。**路线 B（线上诊断）**：多 Agent 循环/成本高 → 查单元 1 的选择器、终止条件与预算；长时任务崩溃/审批卡住 → 查单元 2 的检查点、中断重放与幂等；业务团队调试难/工具失败被吞 → 查单元 3 的事件日志、错误处理与角色提示；选型或迁移争议 → 查单元 4 的抽象归类、等预算基线与 2025–2026 整合。**路线 C（研究复现）**：核对模型版本、默认提示、工具、最大轮数、token 预算、评测集与评分脚本，区分官方文档能力声明、同行评议论文与预印本结果。

可观察成果：① 能把一个多 Agent 系统归入四类抽象之一，并指出其控制流、状态与失败路径；② 能写出带预算、终止条件、检查点、重试与人工中断的伪代码，并手算成本与恢复收益；③ 能用同模型、同工具、同预算的评估设计判断协作收益，解释显著性；④ 能根据检查点、重试、可观测性、沙箱、人工介入与协议接入给出有条件的框架选型建议。

## 研究前沿与开放问题

前沿集中在四组带条件的竞争。**原语与整合**：OpenAI Agents SDK（官方文档，2025）以 handoffs/guardrails/tracing 收拢 Agent 原语，Microsoft Agent Framework（官方文档，2025）合并 AutoGen 与 Semantic Kernel 并支持多 Agent 工作流与多语言，Google ADK（官方文档，2025）把 Agent、工作流、工具、会话、评估与部署放在一套套件中；这些是官方能力声明，具体行为需按版本文档核对。**显式控制流与隐式对话**：LangGraph（官方文档，2026 快照）用状态图、检查点与中断实现可恢复流程，AutoGen（官方文档，2026 快照）在群聊上补可组合终止条件与团队接口；两者都在向 handoff、human-in-the-loop 与持久化靠拢，但“控制流应该显式到什么程度”仍有争议。**失败与验证**：MAST（预印本，arXiv 2503.13657，2025）显示规格、协作失调与验证缺失是主要失败来源；Anthropic 的 [Building effective agents](source:anthropic-agents-2024)（工程博客，2024）主张从最简单 workflow/单 Agent 开始，Cognition 的 [Don't Build Multi-Agents](source:cognition-multiagents)（工程博客，2025）强调上下文共享与隐式决策冲突；这些一手工程经验样本有限，但共同指向“框架不弥补协调设计缺陷”。**等预算评估**：多 Agent 系统往往调用更多次模型，跨框架基准又受默认提示、工具与预算影响；如何把成本、延迟、失败代价与统计显著性纳入统一比较，仍缺标准（见 [多 Agent 评估](topic:agt.multi.eval)）。

开放问题：如何定义可组合的框架抽象层，使团队按任务在对话式、状态图、角色团队与平台之间切换而不必整体迁移；如何用统一测试套件验证检查点恢复不重复副作用、重试不掩盖系统性错误、审批可审计；如何把轨迹级失败分类与过程指标反馈到框架默认提示与终止条件；以及如何在框架合并与云厂商耦合的趋势下保持可移植性。

## 单元阅读顺序与检查方式

1. [对话式协调：AutoGen 与 CAMEL](unit:agt.multi.frameworks.conversational)：写群聊累计 token 公式与截断几何期望，手算 12 轮 23,700 token、24 轮 83,400 token 与预算 20,000 下的最大轮数 10；解释选择器、终止条件与 CAMEL inception prompting 的失效。
2. [图与 SOP：LangGraph 与 MetaGPT](unit:agt.multi.frameworks.graph-sop)：推导无/有检查点的期望节点执行次数，手算 18,680 对 11,111 token 与 19.2 GB 检查点存储；解释中断重放的幂等约束与 SOP 的流程外失效。
3. [角色团队与平台：CrewAI、ChatDev 与 AgentScope](unit:agt.multi.frameworks.role-platforms)：推导并行加速上界与有上限重试期望，手算 6 任务 48 秒到 32 秒、14,070 token 与 2.0% 耗尽概率；列出高层平台必须检查的日志、错误处理与调试能力。
4. [框架抽象比较与选型边界](unit:agt.multi.frameworks.comparison)：用四类抽象归类候选框架，构建选型矩阵；手算每次成功成本 12,500 对 8,333 token、60,000 token 预算下 4.8 对 7.2 次期望成功、$z\approx1.33$ 不显著；说明为什么跨框架基准不可直接比较与 2025–2026 整合的影响。

检查方式：给定一个多 Agent 场景（任务类型、预算、是否需要审批/恢复、是否允许并行），能否在十分钟内选出抽象层级、画出控制流、写出终止与预算条件、估算 token 与恢复成本，并说明哪些证据支持你的判断？完成标准是能独立复算四个单元的手算示例，并能用等预算基线解释“协作收益”是否真实。
