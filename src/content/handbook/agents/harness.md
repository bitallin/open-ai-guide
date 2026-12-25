---
uid: agt.harness
kind: branch
title: Agent Harness
description: 从控制循环与状态机、工具定义与函数调用、MCP/A2A 协议、上下文压缩与工件、权限与注入边界、检查点与幂等恢复、验证器与反馈，到 Coding/Computer-Use Agent、子代理与编排模式，建立单任务 Agent 可控、可恢复、可验证的执行控制知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

一个 LLM 本身只输出 token：它不会执行代码、不会读文件、不会调用支付接口，也不会在进程崩溃后记得自己做到哪一步。**Agent Harness 是包在模型之外的执行控制层**：它组装上下文、调用模型、解析动作、执行工具、把观测回填、维护状态与预算，并在失败时恢复、验证与终止。本方向回答：**如何把一个概率性的模型输出变成受控、可审计、可恢复、可验证的动作序列？** 它既不是模型训练，也不是多租户平台基础设施，而是单任务级别的"操作系统"。

可以用一个统一的视角理解本方向：Harness 在模型与真实世界之间架起一条**带状态的受控管道**。它受四条约束同时挤压：

- **自主性 vs 可控性**：模型越自由，越能处理开放任务，也越容易走偏、循环或执行越权动作；显式状态机、工具白名单、审批与预算把自由裁剪成可接受的形状。
- **上下文有限 vs 任务需要**：工具定义、历史消息、工具返回与检索证据都争夺同一个窗口；压缩、摘要、外部工件与接续摘要把"放不下"变成"分层存放"。
- **副作用不可逆 vs 必须重试**：写文件、发消息、支付、部署一旦失败重试就可能重复执行；幂等键、检查点、未决动作对账与补偿事务是安全重试的前提。
- **噪声执行 vs 可验证终态**：模型自述"完成了"并不可信；测试、退出码、终态断言、critic 与人类审批把"看起来完成"变成可检查的证据。

本方向只讲单任务控制层的机制与理论，不展开沙箱原语、队列租约、多租户调度与平台部署（属于 [Agent Infrastructure](branch:agt.infra)）；不重复单智能体的推理、规划、记忆与反思（属于 [Agent 基础、推理、规划与决策](branch:agt.found)）；不重复多智能体之间的协议协商、错误传播与自我进化（属于 [Multi-Agent 与自主学习](branch:agt.multi)）。工具协议（MCP/A2A）的协议语义在本方向，而网关、注册中心与凭证代理的平台实现属于 infra。

## 知识树：十四个模块的分工与依赖

本方向由十四个主题构成，围绕"执行循环 → 工具与协议 → 上下文与安全 → 恢复与验证 → 领域 Harness 与评估"展开；其中深度研究 Agent 与实时语音 Agent 是 2025–2026 出现的两个独立 Harness 形态：

<figure class="theory-figure">
<svg viewBox="0 0 760 385" role="img" aria-labelledby="harness-map-title harness-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="harness-map-title">Agent Harness 十四个模块的结构</title>
<desc id="harness-map-desc">核心是循环与状态机；工具、协议、上下文、权限、恢复、验证六个模块围绕循环工作；Coding、Computer-Use、子代理与编排模式是领域化 Harness；深度研究与实时语音是两个新形态；评估与可观测贯穿全图。</desc>
<defs><marker id="harness-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="270" y="10" width="220" height="50" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="282" y="32" font-weight="700">1 循环与状态机</text>
<text x="282" y="49" font-size="10" fill="#586779">observe-think-act · 预算</text>
<rect x="8" y="78" width="142" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="18" y="102" font-weight="700">2 工具与调用</text>
<text x="18" y="119" font-size="9" fill="#586779">schema · 解析 · 错误</text>
<rect x="160" y="78" width="142" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="170" y="102" font-weight="700">3 工具协议</text>
<text x="170" y="119" font-size="9" fill="#586779">MCP · A2A · Skills</text>
<rect x="312" y="78" width="142" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="322" y="102" font-weight="700">4 上下文管理</text>
<text x="322" y="119" font-size="9" fill="#586779">预算 · 压缩 · 工件</text>
<rect x="464" y="78" width="142" height="54" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="474" y="102" font-weight="700">5 权限与安全</text>
<text x="474" y="119" font-size="9" fill="#586779">最小权限 · 审批 · 注入</text>
<rect x="616" y="78" width="136" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="626" y="102" font-weight="700">6 恢复与幂等</text>
<text x="626" y="119" font-size="9" fill="#586779">检查点 · 租约 · 对账</text>
<rect x="100" y="152" width="270" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="112" y="174" font-weight="700">7 验证、测试与反馈</text>
<text x="112" y="191" font-size="10" fill="#586779">测试 · 终态 · critic · 有限重试</text>
<rect x="390" y="152" width="270" height="52" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="402" y="174" font-weight="700">8 设计模式与编排</text>
<text x="402" y="191" font-size="10" fill="#586779">workflow vs agent · 链 · 路由 · 并行</text>
<rect x="8" y="224" width="176" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="18" y="246" font-weight="700">9 Coding Agent</text>
<text x="18" y="263" font-size="10" fill="#586779">SWE-bench · ACI · 仓库地图</text>
<rect x="196" y="224" width="176" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="206" y="246" font-weight="700">10 Computer-Use</text>
<text x="206" y="263" font-size="10" fill="#586779">WebArena · OSWorld · 定位</text>
<rect x="384" y="224" width="176" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="394" y="246" font-weight="700">11 子代理与委派</text>
<text x="394" y="263" font-size="10" fill="#586779">上下文隔离 · 并行 · 失败传播</text>
<rect x="572" y="224" width="180" height="52" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="582" y="246" font-weight="700">12 评估与可观测</text>
<text x="582" y="263" font-size="10" fill="#586779">终态成功率 · 轨迹 · 成本</text>
<rect x="70" y="288" width="300" height="46" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="82" y="308" font-weight="700">13 深度研究 Agent</text>
<text x="82" y="325" font-size="10" fill="#586779">计划-搜索-阅读-综合 · 引用核验</text>
<rect x="390" y="288" width="300" height="46" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="402" y="308" font-weight="700">14 实时语音与全双工 Agent</text>
<text x="402" y="325" font-size="10" fill="#586779">流式音频 · 轮次/打断 · 延迟预算</text>
<rect x="70" y="348" width="620" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="88" y="365" font-size="10" fill="#586779">贯穿约束：显式状态 · 副作用分类 · 预算与终止 · 观测可回放 · 权限最小化 · 终态可验证</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#harness-map-arr)">
<path d="M320 60 V76"/><path d="M380 60 V76"/><path d="M440 60 V76"/>
<path d="M330 132 V150"/><path d="M430 132 V150"/><path d="M500 132 V150 H500 V160"/>
<path d="M235 204 V216 H96 V222"/><path d="M235 204 V216 H284 V222"/><path d="M390 204 V216 H472 V222"/><path d="M600 204 V216 H662 V222"/>
</g>
</svg>
<figcaption>图 1：循环与状态机是 Harness 的核心；工具、协议、上下文、权限与恢复围绕循环运行；验证、编排与领域 Harness 把单任务扩展为可靠执行；深度研究与实时语音是 2025–2026 的两个新形态；评估与可观测贯穿始终。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [Agent Loop 与状态机](topic:agt.harness.loop) | 一次任务如何被组织为可审计的状态转移？ | observe-think-act 循环、状态机与显式状态、副作用分类与执行边界、预算/步数/终止控制、代码作为行动（CodeAct） |
| [工具定义与函数调用](topic:agt.harness.tools) | 工具如何被定义、选择、调用与纠错？ | JSON Schema 工具设计、调用解析与参数校验、错误与重试语义、工具检索与选择、工具学习 |
| [工具协议与互操作](topic:agt.harness.protocols) | 工具与智能体之间如何标准化接入？ | MCP 架构与能力原语、MCP 安全与信任、A2A 智能体互操作、Agent Skills 与渐进式披露、function calling 约定 |
| [上下文管理、压缩与工件](topic:agt.harness.context) | 有限窗口如何承载长任务？ | 上下文预算与内容选择、压缩/摘要/裁剪、外部工件与文件系统卸载、记忆交接与会话接续、布局与缓存效率 |
| [权限、审批与安全边界](topic:agt.harness.permissions) | 模型可以做什么、必须先问谁？ | 最小权限与工具授权、审批与人类确认、不可信输入与提示注入、沙箱与安全边界、运行时护栏与输出校验；攻防理论归 `ev.safe` |
| [持久化、幂等与故障恢复](topic:agt.harness.recovery) | 进程崩溃或工具超时时如何安全继续？ | 检查点与事件日志、操作 ID 与幂等、重试/租约/对账、未决动作与崩溃一致性、故障注入与恢复测试 |
| [验证器、测试与反馈](topic:agt.harness.verification) | 如何确认任务真的完成？ | 单元测试与可执行检查、终态验收、critic/过程奖励、反馈闭环与有限重试；验证器训练归 `core.reasoning.verifier` |
| [Coding Agent](topic:agt.harness.coding) | 代码任务如何被可靠地探索、修改与验证？ | SWE-bench 与真实仓库任务、SWE-agent 与 ACI、仓库地图与代码检索、补丁/测试/评审、平台与无 Agent 基线 |
| [Computer-Use 与浏览器 Agent](topic:agt.harness.computer) | 如何通过截图、鼠标键盘操作真实软件？ | WebArena、OSWorld、视觉定位与动作空间、多模态 Web 基准、商业 CUA 与安全 |
| [子代理与任务委派](topic:agt.harness.subagent) | 何时拆分给子代理，如何控制风险？ | 上下文隔离与子任务接口、并行委派与编排、失败传播与委派层级、何时不该拆分 |
| [设计模式与编排](topic:agt.harness.patterns) | 哪些流程应确定性编排，哪些交给模型决策？ | workflow vs agent、chaining/routing、parallel/orchestrator-workers、evaluator-optimizer、图编排与确定性边界 |
| [Harness 评估与可观测性](topic:agt.harness.eval) | 如何度量单任务的可靠性与成本？ | 终态成功率与任务基准、可靠性与跨尝试一致性、轨迹评估与错误定位、成本/追踪/可观测、回归与持续评估 |
| [深度研究 Agent（Deep Research）](topic:agt.harness.research) | 如何让 Agent 在开放网络上持续检索、阅读与综合，并产出可核验的长报告？ | 计划-搜索-阅读-综合循环、开放网络检索与证据收集、报告合成/引用/忠实性、深度研究评测与训练；一次性 RAG 归 `app.rag`，本主题只讲长程研究循环与 harness |
| [实时语音与全双工 Agent](topic:agt.harness.realtime) | 如何在流式音频下低延迟地听、说、打断并调用工具？ | 流式语音循环与延迟预算、全双工轮次与打断、语音场景工具调用与状态同步、实时语音评测与安全；声学模型与语音编码归 `core.mm.audio` |

## 在技术演进主线中的位置

Harness 的演进可以看作"把模型越来越大胆的自主性，逐步关进可验证、可恢复的工程框架"的过程。完整演进见 [Agent Harness 演进主线](story:agt.harness)。

**第一阶段：提示链与工具调用（2022–2023）。** 最早的做法是把任务拆成固定 prompt chain，并用正则解析模型输出中的工具名；Toolformer（[Toolformer](source:toolformer-2023)，预印本）通过自监督标注学会何时调用 API，但离线训练不是在线控制。ReAct（[ReAct](source:react-2022)，ICLR 2023）确立 Thought-Action-Observation 循环，Anthropic 的 workflow/agent 区分（[Building Effective Agents](source:anthropic-agents-2024)，工程博客）把"预定义代码路径"与"模型动态决定流程"分开。

**第二阶段：显式状态、结构化调用与恢复（2023–2024）。** 工具调用从文本解析走向 JSON Schema 与原生 tool use（[Claude Tool Use](source:claude-tool-use-docs)、[JSON Schema](source:json-schema)）；LangGraph 用图、通道与检查点表达有环控制流（[LangGraph 文档](source:langgraph-docs)），中断/审批与线程级持久化成为机制（[Interrupts](source:langgraph-interrupts)、[Persistence](source:langgraph-persistence)）；Temporal（[Temporal 文档](source:temporal-docs)）与 Stripe 幂等键（[Idempotent Requests](source:stripe-idempotent)）提供持久执行与安全重试的工程范式。验证上，SWE-bench（[SWE-bench](source:swe-bench-2023)，ICLR 2024）把可执行测试作为 oracle，SWE-agent（[SWE-agent](source:swe-agent-2024)，NeurIPS 2024）提出为模型设计专用 Agent-Computer Interface。

**第三阶段：协议标准化与上下文工程（2024–2025）。** Model Context Protocol（[MCP 架构](source:mcp-arch)、[MCP 规范](source:mcp-spec)）把工具、资源与提示的发现/调用标准化，Agent2Agent（[A2A 规范](source:a2a-spec)）定义异构智能体的发现与任务生命周期；Agent Skills（[Agent Skills](source:anthropic-skills-blog)、[Claude Skills 文档](source:claude-skills-docs)）用渐进式披露把领域流程封装成可版本化文件夹。上下文工程成为独立课题：Anthropic 的上下文工程（[Effective Context Engineering](source:anthropic-context)，工程博客）、MemGPT 的分页式上下文管理（[MemGPT](source:memgpt-2023)，预印本）与 Lost in the Middle（[Lost in the Middle](source:lost-middle-2023)）共同说明"窗口有限、利用率更低"，压缩、工件与交接成为 harness 的必备机制。

**第四阶段：安全边界、领域 Harness 与评估（2024–2026）。** 间接提示注入从研究问题变成部署现实：AgentDojo（[AgentDojo](source:agentdojo-2024)，NeurIPS 2024）、InjecAgent（[InjecAgent](source:injecagent-2024)，ACL Findings 2024）与 CaMeL（[CaMeL](source:camel-2025)，预印本）推动"设计级隔离"与运行时策略；ToolEmu（[ToolEmu](source:toolemu-2023)，ICLR 2024）用 LM 仿真沙箱识别工具风险。领域 Harness 走向成熟：Coding Agent 从 SWE-bench Verified（[SWE-bench Verified](source:openai-swebench-verified)，官方报告）到 OpenHands（[OpenHands](source:openhands-2024)，ICLR 2025）与 Agentless（[Agentless](source:agentless-2024)，预印本）；Computer-Use 从 WebArena（[WebArena](source:webarena-2023)，ICLR 2024）到 OSWorld（[OSWorld](source:osworld-2024)，NeurIPS 2024），视觉定位从 Set-of-Mark（[Set-of-Mark](source:set-of-mark-2023)）到 SeeAct（[SeeAct](source:seeact-2024)，ICML 2024）与商业 CUA。评估从终态成功率扩展到可靠性、轨迹与成本：τ-bench（[τ-bench](source:taubench-2024)）、GAIA（[GAIA](source:gaia-2023)，ICLR 2024）、OpenTelemetry GenAI 语义约定（[OTel GenAI](source:otel-genai)）与轨迹错误分类（[TRAIL](source:trail-2025)）。长任务工程经验（[Effective Harnesses for Long-Running Agents](source:anthropic-long-harness)，工程博客）与 MCP 故障注入（[MCP Faults](source:mcp-faults-2026)，预印本）则提醒：恢复与容错必须独立设计与测试，模型更强不会自动带来可靠性。

贯穿演进的三组张力：**固定流程与自主循环**——workflow 可预测但难覆盖长尾，自主循环灵活却需要预算、状态机与验证器守住边界；**工具数量与上下文预算**——工具越多能力越强，schema 与描述越挤占上下文并降低选择准确率；**安全与效用**——审批与最小权限降低成功率，却减少不可逆损失，需要量化安全—效用前沿而不是二选一。

## 先修、关联与岗位路线

硬先修是 [Agent 定义、类型与历史](topic:agt.found.concepts) 与 [LLM Agent 架构范式](topic:agt.found.llm)（理解感知—规划—行动循环与四模块），[监督微调与指令数据](topic:core.posttrain.sft)（工具调用与指令遵循从何而来），以及 [结构化输出与约束](topic:app.prompt.structured)（JSON Schema 与函数调用约定）。上下文管理需要 [上下文工程](topic:app.prompt.context) 与 [KV Cache 与自回归解码](topic:sys.inf.kv) 的窗口/成本直觉；恢复需要 [操作系统、内存与并发](topic:fnd.eng.os) 的进程与持久化基础；评估需要 [模型评估与统计推断](topic:fnd.ml.statistics)。

与相邻领域的边界与关联：

- **基础领域**：推理、规划、搜索、记忆与反思的算法属于 [Agent 基础、推理、规划与决策](branch:agt.found)；harness 只负责把它们编排进受控循环并约束外部副作用。
- **Infra 领域**：沙箱原语（namespace/cgroup/microVM）、工作区 overlay/git、队列租约与配额、持久化存储、追踪审计平台、多租户与部署归 [Agent Infrastructure](branch:agt.infra)；harness 调用这些原语但不重复实现。
- **模型核心领域**：推理模型、过程监督、验证器训练与 test-time scaling 归 [推理能力与 Test-Time Scaling](branch:core.reasoning)；提示优化的自动搜索归 [提示优化与自动提示](topic:app.prompt.optimization)。
- **应用领域**：RAG、Agentic RAG 与记忆的产品管线属于 [信息检索与 RAG](branch:app.rag) 与 `app.product.memory`；注入的攻防理论属于 [安全、对齐与可解释性](branch:ev.safe)。
- **多智能体领域**：协议协商、拓扑、错误传播与自我进化属于 [Multi-Agent 与自主学习](branch:agt.multi)；子代理委派在本方向，是因为它仍是单任务内的控制机制。

岗位路径上，本方向是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的核心栈（循环与工具、上下文与权限、恢复与验证、领域 Harness 与评估），是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的核心阶段（工具、循环、模式、评估），也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的 Harness 集成阶段，并与 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的工作流与工具调用相邻。

## 学习路线与学习成果

**路线 A：首次系统学习（循环 → 工具 → 协议 → 上下文 → 权限 → 恢复 → 验证 → 模式 → 领域 Harness → 评估）。** 先读 [Agent Loop 与状态机](topic:agt.harness.loop)，建立显式状态、副作用分类与预算终止的框架；再读 [工具定义与函数调用](topic:agt.harness.tools) 与 [工具协议与互操作](topic:agt.harness.protocols)，掌握工具 schema、错误语义与 MCP/A2A/Skills；随后读 [上下文管理、压缩与工件](topic:agt.harness.context) 与 [权限、审批与安全边界](topic:agt.harness.permissions)，把上下文与信任边界当作设计对象；接着读 [持久化、幂等与故障恢复](topic:agt.harness.recovery) 与 [验证器、测试与反馈](topic:agt.harness.verification)，理解如何安全重试与判断完成；然后读 [设计模式与编排](topic:agt.harness.patterns)、[Coding Agent](topic:agt.harness.coding)、[Computer-Use 与浏览器 Agent](topic:agt.harness.computer) 与 [子代理与任务委派](topic:agt.harness.subagent)，把机制落到领域；最后读 [Harness 评估与可观测性](topic:agt.harness.eval) 收束。

**路线 B：按线上问题切入。** 工具参数错误或选错工具 → 查 [工具定义与函数调用](topic:agt.harness.tools) 的 schema 与工具检索；任务越权或数据外泄 → 查 [权限、审批与安全边界](topic:agt.harness.permissions) 与 [工具协议与互操作](topic:agt.harness.protocols) 的 MCP 信任边界；上下文爆炸或遗忘目标 → 查 [上下文管理、压缩与工件](topic:agt.harness.context) 的预算、压缩与交接；恢复后重复扣款或状态不一致 → 查 [持久化、幂等与故障恢复](topic:agt.harness.recovery) 的幂等键、未决动作与对账；Agent 自述完成但实际失败 → 查 [验证器、测试与反馈](topic:agt.harness.verification) 的终态验收与测试 oracle；代码/网页任务成功率低 → 查 [Coding Agent](topic:agt.harness.coding) 或 [Computer-Use 与浏览器 Agent](topic:agt.harness.computer) 的 ACI 与视觉定位。

**路线 C：研究复现路线。** 对每一个 Harness 机制追问：它解决的是哪类失败（spec、工具、上下文、恢复、验证）？在什么任务与模型上测量？基线的预算与尝试次数是否一致？错误累积与跨尝试方差是否报告？是否把模型能力提升误归因于 harness？对照 [失败模式、可靠性与理论边界](topic:agt.found.limits) 做误差分解。

完成本方向学习后，应形成五类可观察能力：① **控制流设计**——把一个任务写成显式状态机（含循环、等待人工、验证、终止）并说明每个转移的 guard 与预算；② **工具契约**——设计最小、强类型、可纠错的工具 schema，区分可重试与不可重试错误，处理并行调用与参数校验；③ **上下文与安全**——给出 token 预算表、压缩/工件/交接策略，画出信任边界并设计最小权限、审批与注入隔离；④ **恢复与验证**——用幂等键、检查点、未决动作对账设计安全重试，用测试/终态/critic 设计验证闭环并避免作弊；⑤ **评估与诊断**——设计终态成功率、跨尝试一致性、轨迹与成本指标，做回归对比并复算成本。

## 研究前沿与开放问题

当前前沿集中在五组问题，相关证据与争议见各主题的"前沿与开放问题"与 [演进主线](story:agt.harness)：

1. **长时任务的恢复、校验与交接**：Anthropic 的工程报告总结了跨上下文窗口的状态交接与终态验证（[Effective Harnesses](source:anthropic-long-harness)，工程博客）；MCP 故障注入研究（[MCP Faults](source:mcp-faults-2026)，预印本）显示模型规模不能替代故障容忍设计；活锁研究（[Livelock](source:livelock-2026)，预印本）揭示委托链的活性失败。开放问题：在相同模型与预算下，带检查点与幂等恢复的 harness 相比朴素重试能把长任务成功率提高多少、重复副作用率降到多少？如何为未见过的任务自动生成终态验收条件？
2. **协议、工具与供应链安全**：MCP/A2A/Skills 把工具与智能体互操作标准化（[MCP 规范](source:mcp-spec)、[A2A 规范](source:a2a-spec)、[Agent Skills](source:anthropic-skills-blog)），也扩大提示注入与工具投毒面（[MCP Security Survey](source:mcp-security-survey-2025)、[AgentDojo](source:agentdojo-2024)）；CaMeL 用能力与数据流控制做设计级隔离（[CaMeL](source:camel-2025)，预印本）。开放问题：最小权限与审批会降低多少任务完成率，安全—效用前沿能否被量化？如何在开放协议中携带可验证的能力与数据流标签？
3. **上下文工程与长窗口有效利用**：Context Rot、Lost in the Middle 与 ACON 表明窗口长度与有效利用率之间有巨大鸿沟（[Context Rot](source:chroma-context-rot)、[Lost in the Middle](source:lost-middle-2023)、[ACON](source:acon-2025)）；压缩、摘要与外部工件是当前主要手段。开放问题：压缩有多有损、如何验证关键信息未丢失？压缩策略能否自适应任务阶段？长窗口、检索与工件之间的最优分工如何随任务分布变化？
4. **Coding 与 Computer-Use 的长程能力**：SWE-bench 与 Verified 子集（[SWE-bench](source:swe-bench-2023)、[SWE-bench Verified](source:openai-swebench-verified)）、OSWorld 与 WebArena（[OSWorld](source:osworld-2024)、[WebArena](source:webarena-2023)）构成主要评测；ACI 设计（[SWE-agent](source:swe-agent-2024)）与视觉定位（[SeeAct](source:seeact-2024)）是两条改进主线。开放问题：如何区分"模型不会"与"接口设计不佳"？如何评测需要数小时、跨多个应用的终端与桌面任务？视觉 groundiing 与小目标点击的可靠性如何量化？
5. **子代理、编排与评估方法**：Anthropic 的 orchestrator-worker 多代理研究表明并行子代理在广度检索上有效，但 token 成本显著上升（[Anthropic Multi-Agent](source:anthropic-multiagent)，工程博客）；Cognition 则警告上下文共享与决策一致性问题（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客）。评估上，τ-bench 与 GAIA 暴露长程与工具—用户交互难题（[τ-bench](source:taubench-2024)、[GAIA](source:gaia-2023)），TRAIL 尝试轨迹错误定位（[TRAIL](source:trail-2025)，预印本）。开放问题：子代理隔离在何种任务结构下优于单代理长上下文，阈值如何度量？轨迹评估能否形成不诱发放刷分的稳定指标？如何把成本、可靠性与任务时域联合报告？

其他开放问题包括：动态工具集的版本化与撤回；审批疲劳与批量确认的粒度；多模态工具返回（图像、音频、文档）的上下文表示；以及"把代码作为推理、行动与验证的载体"（[Code as Harness](source:code-as-harness-2026)，预印本）在通用任务上的适用边界。上述问题在 2026 年仍无统一答案，正文会条件化呈现证据来源，不把单一预印本或厂商宣称写成定论。
