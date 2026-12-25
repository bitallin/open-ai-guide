---
uid: agents
kind: domain
title: Agent 智能体
description: 沿着 Agent 基础与推理规划、Agent Harness、Agent 基础设施、多智能体与自主学习四条主线，建立以目标、控制循环、工具、状态、权限、可靠性与成本解释和设计自主智能体的知识体系。
reviewed: "2026-12-25"
status: published
---

## 领域范围与要回答的问题

「Agent 智能体」回答一个把"会说话的模型"变成"能在环境中完成任务的系统"的总问题：**模型如何感知环境、表示目标、规划并执行动作、使用工具与外部状态，在失败、不确定性、权限约束与成本预算下持续修正，最终把任务推进到可验证的终态？** 一个模型能在问答基准上答对问题，不等于它能可靠地操作一个仓库、一个浏览器或一个业务系统：同一个任务，控制循环不同、工具接口不同、上下文管理不同、权限与恢复机制不同，成功率、成本与风险可能相差数量级。这些差异不能靠"换更大的模型"或"多写几句提示"解释，而要还原为**控制流、状态与副作用、观测与验证、预算与恢复、权限与隔离、协作与通信**这些系统约束。

本领域覆盖四条主线：**Agent 基础、推理、规划与决策**（单智能体的认知与控制基础）、**Agent Harness**（包在模型之外的单任务控制层）、**Agent Infrastructure**（把智能体变成可运营平台的基础设施）、**Multi-Agent 与自主学习**（多个智能体如何协作、学习与演化）。四条主线共享同一套分析工具：用目标、状态、动作、观测与终止条件描述一个智能体；用错误累积、成功率连乘、上下文退化与反馈闭环解释可靠性；用 token/步数/时间预算、队列与租约、成本归因做工程取舍；用最小权限、不可信输入隔离、幂等与审计管理风险。学习过程中应始终区分**经典理论/教材结论、同行评议论文、预印本最佳结果、厂商文档与工程博客**，并写清模型版本、环境与工具配置、尝试次数与预算口径。

本领域讲理论原理、机制推导、手算示例、评估方法与伪代码，不提供环境搭建或可运行工程代码。模型架构、训练与推理机制属于 [大语言模型核心](branch:core.arch)；强化学习训练目标、信用分配与 Agentic RL 的 rollout 基础设施属于 [强化学习与大模型强化学习](branch:core.rl)；推理服务、KV 缓存与调度引擎属于 [大模型系统与基础设施](branch:sys.inf)；提示工程与检索增强（RAG）属于 [LLM 应用与知识增强](branch:app.prompt)；评测统计、安全攻防与治理理论属于 [评估、安全与研究](branch:ev.eval)；数学与工程先修属于 [数学与人工智能基础](branch:fnd.math)。

## 四大方向与知识结构

四个方向按"单智能体的认知与决策 → 单任务的执行控制 → 多任务的平台基础设施 → 多智能体与社会协作"递进，同时相互反馈：基础理论决定可表达的目标与推理方式，Harness 把模型输出落成受控动作，Infrastructure 让大量任务可隔离、可调度、可观测，Multi-Agent 把单智能体组合成分工体系。

<figure class="theory-figure">
<svg viewBox="0 0 760 280" role="img" aria-labelledby="agents-map-title agents-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="agents-map-title">Agent 智能体四大方向关系图</title>
<desc id="agents-map-desc">第一层是 Agent 基础、推理、规划与决策，第二层是 Agent Harness 控制循环、工具、上下文、权限与恢复，第三层是 Agent Infrastructure 的沙箱、调度、状态与可观测平台，右侧是 Multi-Agent 与自主学习。底层共享目标表示、验证、可靠性与成本口径。</desc>
<defs><marker id="agents-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="24" width="360" height="92" rx="10" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="24" y="50" font-weight="700">1 Agent 基础、推理、规划与决策</text>
<text x="24" y="70" font-size="11" fill="#586779">理性 Agent · BDI · LLM 架构 · 推理与反思</text>
<text x="24" y="88" font-size="11" fill="#586779">规划 · 搜索 · 记忆 · 决策 · 世界模型 · 失败边界</text>
<rect x="10" y="136" width="360" height="92" rx="10" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.6"/>
<text x="24" y="162" font-weight="700">2 Agent Harness</text>
<text x="24" y="182" font-size="11" fill="#586779">循环与状态机 · 工具与协议 · 上下文与工件</text>
<text x="24" y="200" font-size="11" fill="#586779">权限与注入边界 · 恢复与幂等 · 验证 · Coding/Computer</text>
<rect x="390" y="24" width="360" height="92" rx="10" fill="#fff7ea" stroke="#b57b22" stroke-width="1.6"/>
<text x="404" y="50" font-weight="700">3 Agent Infrastructure</text>
<text x="404" y="70" font-size="11" fill="#586779">沙箱与工作区 · 队列 · 租约 · 配额 · 持久化事件日志</text>
<text x="404" y="88" font-size="11" fill="#586779">追踪审计成本 · 工具网关 · 多租户 · 安全 · 部署运维</text>
<rect x="390" y="136" width="360" height="92" rx="10" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.6"/>
<text x="404" y="162" font-weight="700">4 Multi-Agent 与自主学习</text>
<text x="404" y="182" font-size="11" fill="#586779">协议 · 拓扑 · 协商与冲突 · 框架 · 错误传播</text>
<text x="404" y="200" font-size="11" fill="#586779">共享记忆 · 自我进化 · 多 Agent 评估 · 涌现与安全</text>
<rect x="70" y="246" width="620" height="26" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="88" y="264" font-size="11" fill="#586779">贯穿约束：目标与终态可验证 · 副作用可恢复 · 权限最小化 · 预算可控 · 失败可观测 · 成本可归因</text>
</g>
<g stroke="#586779" stroke-width="1.7" fill="none" marker-end="url(#agents-map-arr)">
<path d="M190 116 V134"/><path d="M370 70 H388"/><path d="M570 116 V134"/>
</g>
</svg>
<figcaption>图 1：Agent 基础支撑 Harness 的执行控制，Harness 与 Infrastructure 分别在单任务与平台层落实施工约束，Multi-Agent 在单智能体之上组织协作、学习与演化。</figcaption>
</figure>

| 方向 | 核心问题 | 主要模块与边界 |
| --- | --- | --- |
| [Agent 基础、推理、规划与决策](branch:agt.found) | 自主智能体如何表示目标、推理、规划并从反馈中学习？ | 定义与类型（理性 Agent/BDI/RL）、LLM Agent 架构、推理、任务分解与规划、树搜索、记忆、决策理论、反思、世界模型、失败边界。只讲单智能体的认知与控制，不展开 harness 实现与平台运行时 |
| [Agent Harness](branch:agt.harness) | 如何把模型输出落成受控、可恢复、可验证的动作序列？ | 循环与状态机、工具与函数调用、MCP/A2A/Skills 协议、上下文压缩与工件、权限与审批、检查点与幂等、验证器与反馈、Coding Agent、Computer-Use Agent、子代理、编排模式、评估与可观测。只讲单任务控制层，沙箱/调度平台归 infra |
| [Agent Infrastructure](branch:agt.infra) | 如何把大量 Agent 任务变成可隔离、可调度、可运维的平台？ | 沙箱与隔离原语、工作区与 overlay/git、队列租约与并发配额、状态存储与事件日志、追踪审计与成本、工具注册与权限网关、多租户与弹性、供应链与网络隔离、SLO 与灾备。只讲平台侧，模型服务本身归 `sys.inf` |
| [Multi-Agent 与自主学习](branch:agt.multi) | 多个智能体如何通信、分工、协商、学习与演化？ | 消息与协议、协作拓扑、任务分配与共识、框架比较、通信开销与错误传播、共享记忆与经验迁移、自我进化、多 Agent 评估、涌现行为与安全。只讲协作层，单 Agent 能力基础归前三个方向 |

四个方向不是并列的知识清单，而是一条依赖链：**基础**提供目标、推理、记忆与决策的语言；**Harness** 把它们组织成有状态、有工具、有权限、可恢复的执行循环；**Infrastructure** 把单次执行扩展到多租户、可调度、可观测的平台；**Multi-Agent** 在多个执行单元之间引入协议、分工、协商与集体行为。越往后，系统假设越强、失败面越宽、越依赖验证与成本对齐；因此每个方向都以"失效条件—可验证判据—手算账本"收尾，而不是停在使用建议。

## 学习路线与阅读顺序

面向不同背景与目标，建议三条路线：

1. **从零系统学习（大学生/转行研究生）**：先修 [概率论与统计推断](topic:fnd.math.probability)、[强化学习基础](topic:core.rl.foundations)、[基础模型与提示](topic:app.prompt.basics)；随后按方向阅读——[Agent 定义、类型与历史](topic:agt.found.concepts) → [LLM Agent 架构范式](topic:agt.found.llm) → [任务分解与规划](topic:agt.found.planning) → [记忆机制](topic:agt.found.memory) → [Agent Loop 与状态机](topic:agt.harness.loop) → [工具定义与函数调用](topic:agt.harness.tools) → [上下文管理、压缩与工件](topic:agt.harness.context) → [持久化、幂等与故障恢复](topic:agt.harness.recovery) → [沙箱、容器与执行环境](topic:agt.infra.runtime) → [协作拓扑与角色分工](topic:agt.multi.topology)。每个方向先读方向页的演进主线，再按主题页给出的单元顺序学习。
2. **工程实现取向（Agent 应用/Harness/Infra 工程师）**：以岗位路径的"核心阶段 → 进阶 → 前沿"为骨架：[Agent 应用工程师](path:agent-app) 侧重推理、规划、记忆、工具、反思与多 Agent 应用；[Agent Harness 工程师](path:agent-harness) 侧重循环、协议、上下文、权限、恢复、验证与 Coding/Computer-Use；[Agent Infra 工程师](path:agent-infra) 侧重沙箱、工作区、调度、持久化、可观测与多租户安全。先读 [失败模式、可靠性与理论边界](topic:agt.found.limits) 与 [Harness 评估与可观测性](topic:agt.harness.eval)，再回头实现。
3. **研究取向（研究生/研究员）**：以 [搜索与树搜索](topic:agt.found.search)、[反思、自我修正与元认知](topic:agt.found.reflection)、[世界模型与环境交互](topic:agt.found.world)、[自我进化与开放式学习](topic:agt.multi.evolve)、[涌现行为、社会模拟与安全](topic:agt.multi.emergence) 为前沿入口，配合各方向"研究前沿与开放问题"与 2024–2026 来源阅读；同时对照 [评估、安全与研究](branch:ev.eval) 的评测统计与安全攻防理论，避免把单次基准结果当普适结论。

三条路线共享同一检查方式：每读完一个单元，回答"为什么产生、如何推导、何时有效、为什么失效、后续如何改进"；每读完一个主题，用单元末尾的自测与面试追问检查能否复述机制、复算账本并设计对照实验。

## 学习成果与验收方式

完成本领域后，学习者应能：

1. **建模与推导**：把一个开放任务写成目标、状态空间、动作与观测的决策问题，说明部分可观测、不确定性与预算约束如何改变最优策略；推导错误累积、成功率连乘、重试期望、队列等待与成本模型。
2. **系统设计**：设计一个含显式状态机、工具 schema 校验、上下文预算、权限分级、幂等键与检查点的 harness；为长任务给出恢复、验证与终止策略，并说明每项机制的失效条件。
3. **平台与安全**：解释容器/microVM/用户态内核的隔离边界与代价，选择队列、租约与配额方案，设计追踪、审计、成本归因与渐近发布；用最小权限与不可信输入隔离约束攻击面。
4. **多智能体与评估**：比较集中式、层级式与去中心化拓扑的协调成本与失败模式，识别错误传播、循环与虚假汇报；为 Agent 设计可复现评估（终态成功、跨尝试一致性、轨迹诊断、成本对齐与统计显著性）。

验收不依赖自述，而依赖可观察证据：单元正文的推导与手算示例可以复算，伪代码可以检验，单元自测与面试追问提供阶段性检查；全领域以方向级独立复核、自动门禁、构建与渲染扫描记录验收结果（见 `docs/agents-theory/qa-log.md`）。

## 研究前沿与开放问题

本领域的前沿集中在五个相互交织的问题上，均以 2024–2026 年的论文、技术报告与官方文档为依据，并在各方向方向页与主题页展开：

- **长程可靠性与时域**：任务时域随模型能力增长，但长任务成功率仍随步数快速衰减（[METR 时域测量](source:metr-horizon-2025)，预印本）；错误累积、循环、活锁与上下文退化是核心瓶颈，验证器、检查点与外部环境反馈如何组合仍无定论。
- **上下文工程与记忆**：标称长窗口不等于有效利用（[Context Rot](source:chroma-context-rot)，工程测量报告；[Lost in the Middle](source:lost-middle-2023)，同行评议）；压缩策略、记忆写入与检索、遗忘与冲突消解、记忆评测（[LongMemEval](source:longmemeval-2024)、[LoCoMo](source:locomo-2024)）构成活跃战线。
- **工具、协议与安全边界**：MCP、A2A、Agent Skills 把工具与智能体互操作标准化（[MCP 规范](source:mcp-spec)、[A2A 规范](source:a2a-spec)）；同时提示注入、工具投毒与过度权限成为结构性风险（[AgentDojo](source:agentdojo-2024)、[CaMeL](source:camel-2025)），设计级隔离与运行时策略仍在演进。
- **编码与计算机使用**：SWE-bench 把代码 Agent 推到真实仓库任务（[SWE-bench](source:swe-bench-2023)），SWE-agent 提出面向模型的 ACI（[SWE-agent](source:swe-agent-2024)），OSWorld 与 WebArena 把评测扩展到真实桌面与网页（[OSWorld](source:osworld-2024)、[WebArena](source:webarena-2023)）；长程终端任务与视觉 grounding 仍是短板。
- **自我进化与多智能体**：自修改智能体与开放式学习（[Darwin Gödel Machine](source:dgm-paper)）展示了持续改进的可能，也带来评估过拟合、奖励黑客与可控性争议；多智能体失败分类（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)）与协作评测（[MultiAgentBench](source:multiagentbench-paper)）提示"多 Agent 更优"需要与单 Agent 计算量对齐后再判断。

开放问题包括：如何在没有可靠外部 oracle 时验证中间状态？如何为长时 Agent 定义可校准的时域与成本指标？如何让记忆可删除、可审计且不被污染？如何在不牺牲自主性的前提下约束多智能体涌现与共谋？这些问题的进展依赖本领域与评测、安全、系统方向的协同，也要求正文持续区分成熟结论与预印本主张。
