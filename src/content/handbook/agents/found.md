---
uid: agt.found
kind: branch
title: Agent 基础、推理、规划与决策
description: 从理性 Agent、BDI 与强化学习到 LLM Agent 四模块架构，建立目标表示、推理、任务分解与规划、搜索、记忆、决策、反思、世界模型与失败边界的单智能体认知与控制知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

一个"会回答问题的模型"距离"能在环境里完成任务的智能体"还差什么？差的不是一句"你是一个助手"的角色提示，而是一整套认知与控制结构：**智能体拿什么表示目标和世界状态、如何在信息不完整时推理与分解任务、如何在多个候选路径中搜索和取舍、如何把经历写入记忆并在将来检索、如何在不确定与风险下做决策、如何从失败中反思并修正、以及这些环节为什么在长程任务中会系统性失效？** 本方向负责回答这些问题，为 Harness、Infrastructure 与 Multi-Agent 三个方向提供共同的概念语言。

可以用一个统一的视角理解本方向：智能体是一个在部分可观测环境中运行的**决策与控制系统**。它在每个时间步获得观测 $o_t$、维护内部状态与记忆、选择内部行动（推理、检索、反思）或外部行动（工具调用、环境动作），并根据新的观测更新信念。于是有三组长期张力决定了所有方法的设计空间：

- **显式知识 vs 学习适应**：符号规划、BDI 与 PDDL 提供可验证的语义但依赖手写模型；强化学习从交互中学习但样本昂贵、奖励难设计；LLM 用预训练知识充当推理内核，泛化强却存在幻觉、非忠实与组合性缺陷。
- **推理深度 vs 成本与可靠性**：思维链、分解、树搜索与反思用更多计算换正确率，但中间步骤可能合理化错误答案、沿轨迹传播，并受上下文窗口与 token 预算限制。
- **内部状态 vs 外部环境**：记忆、世界模型与反思让智能体不必每次从零开始，但错误记忆会污染后续推理，世界模型的复合误差会随 rollout 长度放大，没有外部验证的自评并不可靠。

本方向只讲单智能体的认知与控制理论、机制推导、手算示例与伪代码，不提供环境搭建或可运行工程代码。控制循环的工程实现、工具 schema、权限与恢复属于 [Agent Harness](branch:agt.harness)；沙箱、调度与多租户平台属于 [Agent Infrastructure](branch:agt.infra)；多智能体协作与自我进化属于 [Multi-Agent 与自主学习](branch:agt.multi)；强化学习训练算法与 Agentic RL 的 rollout 基础设施属于 [强化学习与大模型强化学习](branch:core.rl)；思维链的模型内化与 test-time scaling 属于 [推理能力与 Test-Time Scaling](branch:core.reasoning)。

## 知识树：十个模块的分工与依赖

本方向由十个主题、四十九个知识单元构成，按"概念与架构 → 推理与规划 → 搜索与记忆 → 决策与反思 → 世界模型与边界"递进。模块之间不是并列清单，而是围绕同一条认知控制链分工：

<figure class="theory-figure">
<svg viewBox="0 0 760 320" role="img" aria-labelledby="found-map-title found-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="found-map-title">Agent 基础方向十个模块的结构</title>
<desc id="found-map-desc">顶部是 Agent 定义与 LLM Agent 架构；中部是推理、规划、搜索、记忆四个模块；下部是决策、反思、世界模型与失败边界。箭头表示概念支撑与依赖关系。</desc>
<defs><marker id="found-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="250" y="10" width="260" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="264" y="32" font-weight="700">1 Agent 定义、类型与历史</text>
<text x="264" y="49" font-size="10" fill="#586779">理性 Agent · BDI · RL · 历史</text>
<rect x="250" y="76" width="260" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="264" y="98" font-weight="700">2 LLM Agent 架构范式</text>
<text x="264" y="115" font-size="10" fill="#586779">四模块 · ReAct · CoALA</text>
<rect x="8" y="146" width="176" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="20" y="170" font-weight="700">3 推理</text>
<text x="20" y="188" font-size="10" fill="#586779">CoT · Self-Ask · 反思维度</text>
<rect x="196" y="146" width="176" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="170" font-weight="700">4 任务分解与规划</text>
<text x="208" y="188" font-size="10" fill="#586779">PDDL · Plan-Execute · LLM+P</text>
<rect x="384" y="146" width="176" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="396" y="170" font-weight="700">5 搜索与树搜索</text>
<text x="396" y="188" font-size="10" fill="#586779">MCTS · ToT · LATS</text>
<rect x="572" y="146" width="180" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="584" y="170" font-weight="700">6 记忆机制</text>
<text x="584" y="188" font-size="10" fill="#586779">工作/情景/语义 · 检索 · 遗忘</text>
<rect x="8" y="218" width="176" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="20" y="242" font-weight="700">7 决策与不确定性</text>
<text x="20" y="260" font-size="10" fill="#586779">MDP/POMDP · 效用 · 风险</text>
<rect x="196" y="218" width="176" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="208" y="242" font-weight="700">8 反思与元认知</text>
<text x="208" y="260" font-size="10" fill="#586779">Self-Refine · Reflexion · 边界</text>
<rect x="384" y="218" width="176" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="242" font-weight="700">9 世界模型与环境</text>
<text x="396" y="260" font-size="10" fill="#586779">Rollout · 潜空间 · 接口</text>
<rect x="572" y="218" width="180" height="56" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="584" y="242" font-weight="700">10 失败模式与边界</text>
<text x="584" y="260" font-size="10" fill="#586779">错误累积 · 循环 · 上下文退化</text>
<rect x="100" y="292" width="560" height="22" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="116" y="308" font-size="10" fill="#586779">贯穿问题：目标表示 · 部分可观测 · 预算约束 · 验证信号 · 成本与可靠性权衡</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#found-map-arr)">
<path d="M380 62 V74"/><path d="M330 128 V136 H96 V144"/><path d="M360 128 V136 H284 V144"/><path d="M410 128 V136 H472 V144"/><path d="M440 128 V136 H662 V144"/>
<path d="M96 202 V216"/><path d="M284 202 V216"/><path d="M472 144 V204 H662 V216"/>
</g>
</svg>
<figcaption>图 1：概念与架构模块支撑推理、规划、搜索与记忆四个执行性模块；决策、反思、世界模型与失败边界刻画控制与可靠性。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [Agent 定义、类型与历史](topic:agt.found.concepts) | 什么是智能体，理性、BDI 与学习型谱系如何分野？ | 理性 Agent 与环境耦合、反应式/审议式/混合架构、BDI、强化学习 Agent、从符号到 LLM 的历史线索。只讲概念谱系，不展开 LLM 实现 |
| [LLM Agent 架构范式](topic:agt.found.llm) | LLM 作为控制核心时由哪些模块组成、自主性谱系如何划分？ | Profile/Memory/Planning/Action 四模块、感知-规划-行动-反思循环、从 prompt chain 到自治循环的谱系、ReAct 范式、CoALA 认知架构 |
| [Agent 推理](topic:agt.found.reasoning) | 中间思考、分解与动作交错如何影响多步任务？ | 思维链、Self-Ask、ReAct 交错、Reflexion 反馈、LLM 作为推理器的局限；模型内化推理与 TTS 归 `core.reasoning` |
| [任务分解与规划](topic:agt.found.planning) | 如何把目标拆成可执行步骤，并让计划可验证？ | 经典规划/PDDL/HTN、LLM 任务分解、Plan-and-Execute/ReWOO、LLM+P 神经符号规划、执行中重规划；harness 级编排模式归 [设计模式与编排](topic:agt.harness.patterns) |
| [搜索与树搜索](topic:agt.found.search) | 如何在候选思考与行动上分配搜索预算？ | MCTS、Tree of Thoughts、LATS、LLM 作为策略与价值函数；采样与自洽的基础归 `core.reasoning.search` |
| [记忆机制](topic:agt.found.memory) | 智能体如何跨步骤、跨会话保存与检索经验？ | 短期/长期/情景/语义/程序性记忆、向量与检索式记忆、写入/摘要/反思、遗忘与冲突、经验与工作流复用；产品级记忆编排归 `app.product.memory` |
| [决策理论、不确定性与风险](topic:agt.found.decision) | 不确定、部分可观测与有风险时如何选择行动？ | MDP/POMDP 与信念状态、效用与贝叶斯决策、偶然/认知不确定性、LLM Agent 的风险决策 |
| [反思、自我修正与元认知](topic:agt.found.reflection) | 自我批评与修正何时有效，边界在哪里？ | Self-Refine、Reflexion 的尝试级学习、元认知与策略选择、跨任务经验提炼、无外部信号时的自我修正局限 |
| [世界模型与环境交互](topic:agt.found.world) | 智能体如何预测行动后果并与环境交互？ | 基于模型的规划与想象 rollout、潜空间/生成式世界模型、环境接口与交互基准、LLM 的隐式环境建模 |
| [失败模式、可靠性与理论边界](topic:agt.found.limits) | 长程任务为什么失败，如何度量与缓解？ | 错误累积、循环与目标漂移、工具误用与过度权限、上下文退化、理论边界与评估方法；评测统计归 `ev.eval` |

## 在技术演进主线中的位置

本方向的知识不是从 ReAct 开始的：它继承了人工智能六十年的理性 Agent、规划与决策传统，又在 2022 年后被 LLM 重新组织。完整演进见 [Agent 基础演进主线](story:agt.found)，可概括为五个阶段。

**第一阶段：符号理性与决策理论（1950s–1990s）。** Russell & Norvig 的理性 Agent 框架（[AIMA](source:aima-book)，教材）把智能体定义为感知—决策—动作循环中的受限最优决策者，并以 PEAS 描述任务环境；STRIPS/PDDL 与 HTN 用搜索与分层分解生成可验证计划；BDI 用信念、愿望与意图把实践推理与承诺显式化。这条线提供了严格语义，但受知识获取瓶颈与开放环境建模困难限制。

**第二阶段：反应式、概率与学习（1980s–2010s）。** Brooks 的包容架构用快速条件—动作响应环境，弥补符号系统的实时性缺陷；POMDP（[Kaelbling et al.](source:kaelbling-1998)，综述）用信念状态刻画部分可观测决策；强化学习（[Sutton & Barto](source:sutton-barto-2018)，教材）与 AlphaZero（[AlphaZero](source:alphazero-2017)，同行评议）把策略从交互与搜索中学习出来，但样本效率、奖励设计与可解释性仍是瓶颈。

**第三阶段：LLM 成为通用推理内核（2022–2023）。** 预训练模型提供了无需专门训练的语言推理接口：CoT（[Chain-of-Thought](source:cot-2022)）显示显式中间步骤的价值，ReAct（[ReAct](source:react-2022)，同行评议 ICLR 2023）把 Thought、Action 与 Observation 交错，Self-Ask（[Self-Ask](source:self-ask-2022)）把多跳问题拆成子问题，Reflexion（[Reflexion](source:reflexion-2023)，NeurIPS 2023）用语言化反馈做尝试级学习。Wang 等的综述（[LLM Autonomous Agents Survey](source:agent-survey-2023)）把 LLM 自主 Agent 归纳为 profile、memory、planning、action 四模块；CoALA（[CoALA](source:coala-2023)，TMLR 2024）用认知架构语言统一工作记忆、情景/语义记忆与内部/外部行动。

**第四阶段：搜索、记忆与反思的机制化（2023–2024）。** 推理从单链走向搜索：ToT（[Tree of Thoughts](source:tot-2023)，NeurIPS 2023）把思考当作搜索节点，LATS（[LATS](source:lats-2023)，ICML 2024）把 MCTS 引入语言 Agent 并把环境观测作为价值信号；规划上，Plan-and-Solve（[Plan-and-Solve](source:plan-and-solve-2023)）、ReWOO（[ReWOO](source:rewoo-2023)）、LLM+P（[LLM+P](source:llm-p-2023)）在"先规划再执行"与"交给符号规划器"之间分化，PlanBench（[PlanBench](source:planbench-2022)）则暴露 LLM 在严格规划上的短板。记忆从 MemGPT 的分页式上下文管理（[MemGPT](source:memgpt-2023)）与 Generative Agents 的记忆流（[Generative Agents](source:generative-agents)，UIST 2023）发展到 A-MEM 的链接式记忆（[A-MEM](source:a-mem-2025)，NeurIPS 2025）与 ExpeL、AWM 的经验工作流（[ExpeL](source:expel-2023)、[Agent Workflow Memory](source:awm-2024)）。反思路线也逐渐明确边界：Self-Refine 与 Reflexion 提示了语言反馈的潜力，但 [Huang et al.](source:self-correct-limits-2023)（ICLR 2024）与 CriticGPT（[CriticGPT](source:criticgpt-2024)，预印本）表明没有外部信号时自我修正不可靠，批评者需要异构化或贴近可验证任务。

**第五阶段：可靠性、时域与学习（2024–2026）。** 研究焦点转向"为什么长任务会失败"以及"如何用外部信号约束智能体"：METR 用任务时域测量（[METR](source:metr-horizon-2025)，预印本）显示模型能完成的软件任务时长增长，但长任务成功率仍快速衰减；Chroma 的 Context Rot 报告（[Context Rot](source:chroma-context-rot)，工程测量）与 Lost in the Middle（[Lost in the Middle](source:lost-middle-2023)）表明有效上下文远小于标称窗口；AI Agents That Matter（[AI Agents That Matter](source:agents-matter-2024)，预印本）主张同时报告成本、可靠性与可复现性；活锁（[Livelock in the Agent Harness](source:livelock-2026)，预印本）与过度权限工具选择（[Over-Privileged Tool Selection](source:toolpriv-2026)，预印本）刻画了委托与权限的结构性风险。世界模型方向，DreamerV3（[DreamerV3](source:dreamerv3-2023)）与 Genie（[Genie](source:genie-2024)）推进了潜空间与生成式交互环境，V-JEPA 2（[V-JEPA 2](source:vjepa2-2025)，预印本）把预测式表征用于机器人规划。

贯穿演进的张力是同一组：**符号的严谨 vs 学习的适应**，**推理深度 vs 成本与不忠实**，**内部记忆 vs 外部验证**。每一步方法演进都在某一端下注，也把新的失效模式留给下一个阶段——这正是本方向最后一章"失败模式、可靠性与理论边界"要把它们收拢起来的原因。

## 先修、关联与岗位路线

硬先修来自 [概率论与统计推断](topic:fnd.math.probability)、[强化学习基础](topic:core.rl.foundations)（MDP、策略与值函数的基本语言，供决策理论与学习型 Agent 使用）与 [离散数学、图论与组合](topic:fnd.math.discrete)（搜索、状态空间与图论基础）；[LLM Agent 架构范式](topic:agt.found.llm) 还需要 [监督微调与指令数据](topic:core.posttrain.sft) 才能理解指令遵循从何而来，[Agent 推理](topic:agt.found.reasoning) 依赖 [思维链与提示式推理](topic:core.reasoning.cot)，[搜索与树搜索](topic:agt.found.search) 依赖 [采样、搜索与自洽](topic:core.reasoning.search) 与 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)。本方向不要求训练模型，但需要知道：模型每步只看到当前上下文、生成长度受输出预算限制、采样温度影响候选多样性。

与相邻领域的边界与关联如下：

- **核心模型领域**：推理模型内化、过程监督、验证器与 test-time scaling 归 [推理能力与 Test-Time Scaling](branch:core.reasoning)；本方向只讲 Agent 如何组织推理、行动与反馈。强化学习算法（PPO、GRPO、信用分配）与 Agentic RL 环境归 [强化学习与大模型强化学习](branch:core.rl)。
- **系统领域**：KV 缓存、推理引擎与前缀缓存属于 [大模型推理系统](branch:sys.inf)；本方向的上下文预算讨论的是"放什么、丢什么"，不是缓存内核。
- **应用领域**：提示设计、上下文工程与 RAG 归 [LLM 应用与知识增强](branch:app.prompt) 与 [信息检索与 RAG](branch:app.rag)；记忆的产品形态与检索管线在 `app.product.memory`。
- **Harness 与 Infra**：控制循环、工具、权限、恢复、验证分别归 [Agent Harness](branch:agt.harness)；沙箱、调度、持久化与可观测归 [Agent Infrastructure](branch:agt.infra)。本方向给出概念与算法，不重复工程实现。
- **评测与安全**：评测统计、LLM 裁判与安全攻防理论归 [评估、安全与研究](branch:ev.eval)；本方向的"理论边界与评估困难"只讨论 Agent 特有的误差累积、时域与成本口径。

岗位路径上，本方向是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的核心阶段（概念与范式、规划/记忆/反思、搜索/决策/失败边界），是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的先修与进阶（推理、规划、记忆、搜索、反思），也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）理解 Harness 运行时的基础，同时与 **大模型算法研究员**（[大模型算法研究员](path:researcher)）的推理与学习研究相邻。

## 学习路线与学习成果

**路线 A：首次系统学习（概念 → 架构 → 推理 → 规划 → 搜索 → 记忆 → 决策 → 反思 → 世界模型 → 边界）。** 先读 [Agent 定义、类型与历史](topic:agt.found.concepts) 与 [LLM Agent 架构范式](topic:agt.found.llm)，建立理性 Agent、四模块与感知—规划—行动—反思循环的框架；再读 [Agent 推理](topic:agt.found.reasoning)，理解 CoT、分解、ReAct 与反思在 Agent 中的位置；随后读 [任务分解与规划](topic:agt.found.planning) 与 [搜索与树搜索](topic:agt.found.search)，把"生成计划"与"搜索候选"分开；接着读 [记忆机制](topic:agt.found.memory) 与 [决策理论、不确定性与风险](topic:agt.found.decision)，补齐状态与风险视角；最后读 [反思、自我修正与元认知](topic:agt.found.reflection)、[世界模型与环境交互](topic:agt.found.world) 和 [失败模式、可靠性与理论边界](topic:agt.found.limits)，用失败条件回看前面所有方法。

**路线 B：按线上问题切入。** 多步任务答案错误 → 先查 [Agent 推理](topic:agt.found.reasoning) 的分解与观测反馈，再查是否该用 [搜索与树搜索](topic:agt.found.search) 或外部验证；计划不可执行 → 读 [任务分解与规划](topic:agt.found.planning) 的 PDDL/HTN 与 LLM+P 边界；跨会话遗忘或记错 → 读 [记忆机制](topic:agt.found.memory) 的写入、检索与冲突消解；反复重试无进展 → 读 [失败模式、可靠性与理论边界](topic:agt.found.limits) 的循环、目标漂移与活锁；反思越改越差 → 读 [反思、自我修正与元认知](topic:agt.found.reflection) 的"无外部信号不可靠"与验证器设计。

**路线 C：研究复现路线。** 对每篇论文追问：任务、环境、模型版本、尝试次数与预算是什么？增益来自更多采样/搜索还是机制本身？是否与单链基线在相同 token 成本下对齐？错误分析与失败率是否报告？阅读 2024–2026 预印本时，把单组最佳结果当作待验证假设，并检查基准是否饱和或污染。

完成本方向学习后，应形成五类可观察能力：① **概念建模**——把任务写成状态、观测、动作、目标与预算的五元结构，区分反应式、审议式与混合策略；② **推理与规划**——说明 CoT、分解、搜索、反思的适用条件，解释为什么严格规划需要符号规划器或验证器，并能比较 Plan-and-Execute 与 ReAct 的成本；③ **记忆与决策**——设计记忆类型与读写/遗忘策略，写出 POMDP 信念更新与期望效用/风险目标；④ **可靠性与诊断**——推导错误累积与成功率衰减，识别循环、目标漂移、上下文退化并给出缓解措施；⑤ **证据判断**——区分综述、同行评议、预印本与工程测量，写出一个可复现的评估配置。

## 研究前沿与开放问题

当前前沿集中在五组问题，相关证据与争议见各主题的"前沿与开放问题"与 [演进主线](story:agt.found)：

1. **长程可靠性、时域与错误累积**：METR 的时域测量显示模型可完成的软件任务时长在增长，但长任务成功率仍随步数与时长急剧衰减（[METR](source:metr-horizon-2025)，预印本）；Context Rot 与 Lost in the Middle 说明有效上下文随输入增长而退化（[Context Rot](source:chroma-context-rot)、[Lost in the Middle](source:lost-middle-2023)）。开放问题：如何定义可校准的任务时域、成本与可靠性联合指标？错误累积能否由检查点、验证器或子目标隔离给出可验证上界？
2. **记忆的评测、写入与污染**：LongMemEval 与 LoCoMo 把长期对话记忆拆成多类能力（[LongMemEval](source:longmemeval-2024)、[LoCoMo](source:locomo-2024)）；Mem0 与 A-MEM 探索可扩展的长期记忆结构（[Mem0](source:mem0-2025)、[A-MEM](source:a-mem-2025)）。开放问题：什么写入判据能降低记忆中毒与错误经验迁移？如何做可证明的删除、过期与冲突消解？记忆检索与上下文预算如何联合优化？
3. **自我修正的边界与外部验证**：无外部信号时 LLM 自我修正可能无效或变差（[Huang et al.](source:self-correct-limits-2023)，ICLR 2024）；CriticGPT 显示批评模型可以发现人类也会漏掉的 bug（[CriticGPT](source:criticgpt-2024)，预印本）；LLM-as-a-Verifier 与过程奖励是另一条路线。开放问题：批评者与生成者同源时的共享盲区如何量化？验证器本身被 reward hacking 时如何防护？
4. **搜索、规划与学习的统一**：MCTS/ToT/LATS 用显式搜索换正确率，但价值函数常由同一个 LLM 自评；LLM+P 把规划交给符号器但受自然语言到 PDDL 的翻译瓶颈限制（[LLM+P](source:llm-p-2023)）；Agentic RL 把工具与多轮交互纳入训练（见 [强化学习与大模型强化学习](branch:core.rl)）。开放问题：搜索与训练如何共享同一个价值估计？如何在没有可验证奖励的开放任务中学习规划？
5. **世界模型与预测式规划**：DreamerV3、Genie 与 V-JEPA 2 推进潜空间与生成式世界模型（[DreamerV3](source:dreamerv3-2023)、[Genie](source:genie-2024)、[V-JEPA 2](source:vjepa2-2025)），但复合误差、动作可控性与长期一致性仍是主要障碍。开放问题：LLM Agent 的隐式世界模型在工具与软件环境中是否足以做显式预测？预测误差能否作为可靠的反思信号？

其他开放问题包括：多模态与具身环境中的目标表示；反思与元认知信号的可校准性；Agent 的"幻觉行动"如何在执行前检测；以及如何把哲学式的"意图""承诺"（BDI）与 LLM 的隐式状态对齐。上述问题在 2026 年仍无统一答案，正文会条件化呈现证据来源，不把单一预印本或厂商宣称写成定论。
