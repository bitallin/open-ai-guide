---
uid: agt.multi.topology
kind: topic
title: 协作拓扑与角色分工
description: 比较中心化、层级、去中心化、辩论小组与群聊交接五类多 Agent 组织形态，给出控制权、状态共享、成本与失效边界的选型框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多个 Agent 一定比一个 Agent 更强吗？Anthropic 在 2025 年的工程博客中报告，其 orchestrator-worker 研究系统在内部研究评测上比单 Agent 高 90.2%，同时多 Agent 系统约消耗聊天 15 倍的 token（[How we built our multi-agent research system](source:anthropic-multiagent)，2025，工程博客）；Cognition 同年则主张谨慎构建多 Agent，强调上下文共享与决策一致性会让协作变脆弱（[Don't Build Multi-Agents](source:cognition-multiagents)，2025，工程博客）。两组观点共同指向本主题的核心问题：**分工、并行与多视角冗余带来的收益，何时能超过通信、协调、上下文传递与重复调用增加的成本？** 角色边界、控制权归属与终止条件，又如何决定系统出错时是可控降级还是连锁失控？

本主题沿“组织形态”组织五个单元：中心化编排、层级式组织、去中心化与角色扮演社会、辩论与专家小组、群聊/交接/蜂群。前四者偏静态结构，第五者处理运行时控制权转移。学完应能：

1. 画出五类拓扑的控制权转移与状态共享图，标出发言者选择、终止条件、交接深度上限与检查点位置。
2. 针对可并行子任务、强串行依赖、专家路由与开放评审选择拓扑，并估算消息、延迟与 token 成本。
3. 识别中心单点、意图逐层衰减、消息风暴、同源错误相关性与上下文不一致等失效模式。
4. 设计包含等预算单 Agent 与 supervisor 基线的对照实验，用过程指标判断协作是否带来净收益。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的核心问题 | 不覆盖的边界 |
| --- | --- | --- | --- |
| 1 | [中心化编排：Orchestrator 与 Worker](unit:agt.multi.topology.centralized) | 调度者如何拆解、分派、验收与恢复？星型省了哪些消息、把哪些成本集中到中心？ | 多级层级、角色 SOP、运行时交接 |
| 2 | [层级式组织与角色专精](unit:agt.multi.topology.hierarchical) | 角色契约、SOP 阶段门与多级委派如何定义？深度如何影响延迟、token 与意图保真？ | 单层星型、去中心化角色扮演、handoff |
| 3 | [去中心化、点对点与角色扮演社会](unit:agt.multi.topology.decentralized) | 无中心时消息风暴、状态不一致与终止如何发生？CAMEL 与 ChatDev 为何不等于去中心化？ | 中心化与层级、辩论裁决、群聊管理器 |
| 4 | [辩论、专家小组与并行冗余](unit:agt.multi.topology.debate-panel) | 独立首轮、多轮互评与裁决如何工作？同源错误相关性如何削弱冗余收益？ | 组织层级、角色扮演社会、运行时 handoff |
| 5 | [群聊、交接与蜂群式协作](unit:agt.multi.topology.group) | 发言者如何选择？handoff 如何传递状态？蜂群如何终止与限深？ | 静态中心化/层级/辩论形态、框架选型总览 |

单元 1 给出 orchestrator-worker 的契约、星型通信与单点故障账本；单元 2 增加多级管理者与角色契约；单元 3 走到无全局调度者的另一极，澄清角色扮演与去中心化的区别；单元 4 推导同题多答的冗余收益与相关错误；单元 5 回到运行时，比较群聊、handoff 与蜂群并强调等预算基线。建议按 1→2→3→4→5 阅读；只关心线上路由时可先读 1 与 5，再回读 3 的终止与一致性部分。

<figure class="theory-figure">
<svg viewBox="0 0 760 280" role="img" aria-labelledby="topo-map-title topo-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="topo-map-title">协作拓扑五单元示意</title>
<desc id="topo-map-desc">从左到右依次是中心化编排、层级组织、去中心化点对点、辩论与专家小组、群聊交接与蜂群；每个框内用节点与连线示意控制权集中、逐级委派、对等通信、裁决汇总与运行时交接。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="20" width="140" height="200" rx="10" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="18" y="42" font-weight="700">1 中心化</text>
<circle cx="78" cy="78" r="14" fill="#d7efe9" stroke="#057465"/>
<text x="68" y="82" font-size="9">Orch</text>
<circle cx="38" cy="140" r="10" fill="#ffffff" stroke="#057465"/><circle cx="78" cy="150" r="10" fill="#ffffff" stroke="#057465"/><circle cx="118" cy="140" r="10" fill="#ffffff" stroke="#057465"/>
<line x1="70" y1="90" x2="42" y2="130" stroke="#057465"/><line x1="78" y1="92" x2="78" y2="140" stroke="#057465"/><line x1="86" y1="90" x2="114" y2="130" stroke="#057465"/>
<text x="18" y="200" font-size="9" fill="#586779">星型 · 任务契约 · 台账</text>
<rect x="158" y="20" width="140" height="200" rx="10" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="168" y="42" font-weight="700">2 层级</text>
<circle cx="228" cy="66" r="10" fill="#fbe3bd" stroke="#b57b22"/>
<circle cx="198" cy="108" r="9" fill="#ffffff" stroke="#b57b22"/><circle cx="258" cy="108" r="9" fill="#ffffff" stroke="#b57b22"/>
<circle cx="178" cy="150" r="8" fill="#ffffff" stroke="#b57b22"/><circle cx="208" cy="150" r="8" fill="#ffffff" stroke="#b57b22"/><circle cx="248" cy="150" r="8" fill="#ffffff" stroke="#b57b22"/><circle cx="278" cy="150" r="8" fill="#ffffff" stroke="#b57b22"/>
<line x1="222" y1="75" x2="202" y2="100" stroke="#b57b22"/><line x1="234" y1="75" x2="254" y2="100" stroke="#b57b22"/>
<line x1="194" y1="117" x2="182" y2="142" stroke="#b57b22"/><line x1="200" y1="117" x2="205" y2="142" stroke="#b57b22"/><line x1="255" y1="117" x2="251" y2="142" stroke="#b57b22"/><line x1="262" y1="117" x2="275" y2="142" stroke="#b57b22"/>
<text x="168" y="200" font-size="9" fill="#586779">角色契约 · SOP · 阶段门</text>
<rect x="308" y="20" width="140" height="200" rx="10" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="318" y="42" font-weight="700">3 去中心化</text>
<circle cx="350" cy="80" r="11" fill="#ffffff" stroke="#4a63a8"/><circle cx="406" cy="80" r="11" fill="#ffffff" stroke="#4a63a8"/>
<circle cx="345" cy="132" r="11" fill="#ffffff" stroke="#4a63a8"/><circle cx="410" cy="132" r="11" fill="#ffffff" stroke="#4a63a8"/>
<line x1="361" y1="80" x2="395" y2="80" stroke="#4a63a8"/><line x1="356" y1="90" x2="348" y2="121" stroke="#4a63a8"/><line x1="400" y1="90" x2="408" y2="121" stroke="#4a63a8"/><line x1="356" y1="132" x2="399" y2="132" stroke="#4a63a8"/><line x1="404" y1="90" x2="352" y2="122" stroke="#4a63a8"/>
<text x="318" y="200" font-size="9" fill="#586779">点对点 · 局部决策 · 审计</text>
<rect x="458" y="20" width="140" height="200" rx="10" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="468" y="42" font-weight="700">4 辩论/小组</text>
<circle cx="498" cy="82" r="11" fill="#ffffff" stroke="#5b4b9a"/><circle cx="528" cy="82" r="11" fill="#ffffff" stroke="#5b4b9a"/><circle cx="558" cy="82" r="11" fill="#ffffff" stroke="#5b4b9a"/>
<line x1="498" y1="93" x2="520" y2="128" stroke="#5b4b9a"/><line x1="528" y1="93" x2="528" y2="128" stroke="#5b4b9a"/><line x1="558" y1="93" x2="536" y2="128" stroke="#5b4b9a"/>
<rect x="508" y="130" width="40" height="24" rx="5" fill="#e3ddf5" stroke="#5b4b9a"/><text x="516" y="146" font-size="9">裁决</text>
<text x="468" y="200" font-size="9" fill="#586779">独立首轮 · 互评 · 验证器</text>
<rect x="608" y="20" width="144" height="200" rx="10" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="618" y="42" font-weight="700">5 群聊/交接</text>
<circle cx="645" cy="82" r="11" fill="#ffffff" stroke="#b23b3b"/><circle cx="690" cy="82" r="11" fill="#ffffff" stroke="#b23b3b"/><circle cx="730" cy="82" r="11" fill="#ffffff" stroke="#b23b3b"/>
<path d="M656 82 H679" stroke="#b23b3b" fill="none"/><path d="M701 82 H719" stroke="#b23b3b" fill="none"/>
<path d="M660 94 V125 H690 V94" stroke="#b23b3b" fill="none"/>
<text x="618" y="145" font-size="9" fill="#586779">发言者选择</text>
<text x="618" y="162" font-size="9" fill="#586779">handoff · swarm</text>
<text x="618" y="200" font-size="9" fill="#586779">终止条件 · 深度上限</text>
</g>
</svg>
<figcaption>图 1：五类拓扑共享分工目标，但控制权与状态共享方式不同；中心化把控制权集中在调度者，层级逐级委派，去中心化分散到对等节点，辩论由裁决者汇总，群聊与交接在运行时转移控制权。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [从单 Agent 到多 Agent 协作：分工、协议与可验证性](story:agt.multi) 中，本主题处在“问题背景”与“方法分化”之间。单 Agent 受上下文长度、工具数量与串行推理限制，早期工作借鉴组织分工：AutoGen（[AutoGen](source:autogen-paper)，2023，预印本）把可对话 Agent 与群聊编排做成框架；MetaGPT（[MetaGPT](source:metagpt-paper)，ICLR 2024，同行评议）把 SOP 与角色分工带进软件工程；CAMEL 与 ChatDev 用角色扮演与阶段对话模拟协作；辩论工作把多实例互评用于事实性与推理。早期方法控制流隐式、成本随轮数膨胀、缺少与单 Agent 的公平比较；随后框架开始提供显式控制与状态：AutoGen 的群聊管理器与终止条件、OpenAI Agents SDK 的 handoffs 与 tracing、LangGraph 的状态图与检查点。工程上则出现 orchestrator-worker 的收益与成本证据（[How we built our multi-agent research system](source:anthropic-multiagent)，2025，工程博客）与 Cognition 的反方观点（[Don't Build Multi-Agents](source:cognition-multiagents)，2025，工程博客）。[协作机制综述](source:multiagent-collab-survey-2025)（2025，预印本综述）把参与者、类型、结构、策略与协调协议放在统一框架中，说明这些路线是不同约束下的选择。

## 先修、关联与岗位路线

硬先修是 [LLM Agent 架构范式](topic:agt.found.llm) 与 [任务分解与规划](topic:agt.found.planning)，[Agent Loop 与状态机](topic:agt.harness.loop) 提供循环、预算与终止基础。直接相关的是 [设计模式与编排](topic:agt.harness.patterns) 与 [规划、协商与冲突解决](topic:agt.multi.coordination)。延伸阅读包括 [多 Agent 通信与协议](topic:agt.multi.protocols)、[多 Agent 框架](topic:agt.multi.frameworks)、[通信开销与错误传播](topic:agt.multi.failure)、[多 Agent 评估](topic:agt.multi.eval)、[子代理与任务委派](topic:agt.harness.subagent) 与 [上下文管理、压缩与工件](topic:agt.harness.context)；分支总览见 [Multi-Agent 与自主学习](branch:agt.multi)。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）进阶“多 Agent 协作应用”的基础，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）“多 Agent 编排与故障”的核心内容，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）“多 Agent 平台化”的先修。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读，先建立中心化契约与单点故障账本，再学层级角色与意图保真，然后学无中心通信与终止/审计，接着学辩论、相关错误与裁决，最后学群聊、handoff、蜂群与等预算比较。**路线 B（线上诊断）**：并行任务慢查中心汇总与并发上限；约束丢失查层级深度与跨层委派；消息多、状态不一致查对等通信与终止条件；投票没提升查同源错误相关性与裁决规则；群聊循环、交接后重复劳动查发言者选择、handoff 状态与终止条件。**路线 C（研究复现）**：追问模型与提示、Agent 数、轮数、token 预算、上下文过滤、终止条件、裁决方式与评测集，区分工程博客、预印本、同行评议与官方文档。

可观察成果：① 能画出五类拓扑的控制权与状态共享图，标出终止、深度上限与检查点；② 能针对给定任务选择拓扑并手算消息、延迟、上下文与成本；③ 能识别中心单点、意图衰减、消息风暴、同源错误与上下文不一致并给出修复；④ 能设计等预算单 Agent、supervisor、群聊/handoff 的对照实验，用成功率、token、轮数、交接次数与失败恢复率判断净收益。

## 研究前沿与开放问题

前沿集中在四组带条件的证据与争议。第一，**框架默认拓扑的演进**：AutoGen 文档（[AutoGen Documentation](source:autogen-docs)，2026，官方文档）提供轮询群聊、选择器群聊与 Swarm；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，2025，官方文档）用 handoffs 转移控制并支持输入过滤、guardrail 与 tracing；LangChain/LangGraph 文档（[LangGraph Documentation](source:langgraph-docs)，2026，官方文档）以状态图、检查点与人工介入为底座，列出 supervisor 与 handoffs 模式。这些是官方文档快照（访问于 2026-12-23），说明运行时控制权转移已成为默认能力，但上下文一致性、终止条件与交接成本仍缺统一评估。

第二，**orchestrator-worker 的收益与多 Agent 必要性之争**：Anthropic（2025，工程博客）报告研究系统的内部评测提升与约 15 倍 token 成本，并指出共享上下文、强依赖任务不适合多 Agent；Cognition（2025，工程博客）强调上下文共享与一致性；Magentic-One（[Magentic-One](source:magentic-one-2024)，2024，预印本）用 task ledger 与 progress ledger 做任务台账式编排。何时默认多 Agent、何时用单 Agent + 长上下文/子代理，仍是工程争议。第三，**拓扑分类与协作机制**：[协作机制综述](source:multiagent-collab-survey-2025)（2025，预印本综述）按参与者、类型、结构、策略与协调协议分类，为群聊、handoff、蜂群与层级提供坐标。第四，**角色扮演社会的边界**：CAMEL（同行评议，NeurIPS 2023）与 ChatDev（同行评议，ACL 2024）表明角色对话可行，但角色扮演不等于去中心化；2024–2026 年对等协作实践仍稀缺。

开放问题：如何在相同 token 与墙钟预算下比较拓扑；如何度量跨层意图损失与 handoff 状态一致性；如何估计同源错误相关性并设计裁决器；如何统一跨框架的交接状态 schema；以及如何在开放环境中验证多 Agent 系统的安全与可审计性。评估方法见 [多 Agent 评估](topic:agt.multi.eval)，失败与成本分析见 [通信开销与错误传播](topic:agt.multi.failure)。

## 单元阅读顺序与检查方式

1. [中心化编排：Orchestrator 与 Worker](unit:agt.multi.topology.centralized)：写出任务契约与星型消息公式，手算 8 个 worker 的消息边、延迟、上下文溢出与检查点收益。
2. [层级式组织与角色专精](unit:agt.multi.topology.hierarchical)：写出角色契约五要素与 SOP 阶段门；手算 3 叉 2 层树规模、提示 token、延迟与约束保真。
3. [去中心化、点对点与角色扮演社会](unit:agt.multi.topology.decentralized)：手算 6 个 Agent 的消息与 token、八卦扩散轮数、终止概率与预算上限；解释 CAMEL/ChatDev 为什么不是去中心化。
4. [辩论、专家小组与并行冗余](unit:agt.multi.topology.debate-panel)：推导独立与相关错误下的多数投票准确率；手算 3 Agent 3 轮的成本、边际收益与每百分点 token。
5. [群聊、交接与蜂群式协作](unit:agt.multi.topology.group)：手算群聊上下文二次增长、过滤收益、选择器成本与交接深度概率；用控制权/状态/可观测/恢复比较拓扑。

检查方式：给定任务描述、Agent 数、并发、上下文与预算，能否在十分钟内写出所选拓扑的消息、延迟、上下文与成本账本？给定故障现象（延迟高、约束丢失、消息风暴、投票无效、群聊循环、交接后重复劳动），能否定位到对应单元并给出可验证修复？完成标准是能独立复算五个单元的手算示例，并说清每个结论的假设、证据类型与失效条件。
