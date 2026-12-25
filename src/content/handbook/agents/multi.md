---
uid: agt.multi
kind: branch
title: Multi-Agent 与自主学习
description: 从通信协议、协作拓扑、任务分配与协商、框架比较，到通信开销、错误传播、共享记忆、经验迁移、自我进化、多 Agent 评估与涌现安全，建立多智能体协作与持续学习的知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

当一个 Agent 难以独自承担任务时，直觉是"多找几个 Agent 分工合作"；但多 Agent 不是免费的午餐。每增加一个 Agent，就增加一次交接、一份共享上下文、一个可能误解任务的接口、一段可能无限循环的对话，以及数倍的 token 与延迟成本。本方向要回答：**多个 LLM 智能体在什么条件下值得协作？它们如何发现彼此、通信、分工、协商与解决冲突？协作如何失败，如何用终态、过程、成本与统计显著性来评估？以及智能体如何从自己与他人的经验中学习、甚至修改自身与扩展能力，同时避免奖励黑客、评估过拟合与安全失控？**

可以用一个统一的视角理解本方向：多 Agent 系统是一个**分布式、带自然语言接口的组织**。它受四条约束同时挤压：

- **分工收益 vs 协调成本**：并行子任务、异构工具与专长可以缩短时间或提高覆盖，但拆分—交接—汇总本身消耗 token、引入误解，并在上游错误时放大失败。
- **独立纠错 vs 相关性**：辩论与投票的收益依赖错误相互独立；同源模型、相似提示与共享上下文会让错误高度相关，更多采样未必带来更多信息。
- **记忆共享 vs 污染传播**：共享记忆与技能库能复用成功经验，也会把错误经验、注入内容与过时知识传播给所有成员；写入审核与来源标注是系统问题，不是提示技巧。
- **开放进化 vs 可控性**：自我训练、自我修改与开放式探索（STaR、Voyager、ADAS、DGM）展示了持续改进的可能，却把评估信号当作选择压力，容易产生奖励黑客、多样性坍缩与不可预期行为。

本方向只讲协作与学习层面，不重复单智能体的推理规划（[Agent 基础、推理、规划与决策](branch:agt.found)）、单任务 Harness（[Agent Harness](branch:agt.harness)）与平台运行时（[Agent Infrastructure](branch:agt.infra)）。多智能体强化学习算法与训练系统属于 [强化学习与大模型强化学习](branch:core.rl)；评测统计与安全攻防理论属于 [评估、安全与研究](branch:ev.eval)。

## 知识树：九个模块的分工与依赖

本方向由九个主题、三十九个知识单元构成，按"通信与拓扑 → 协调与框架 → 失败与学习 → 进化、评估与安全"组织；协议生态、群聊/交接与 Agentic RL 三个单元承接 2025–2026 的结构变化：

<figure class="theory-figure">
<svg viewBox="0 0 760 310" role="img" aria-labelledby="multi-map-title multi-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="multi-map-title">Multi-Agent 与自主学习九个模块的结构</title>
<desc id="multi-map-desc">上层是通信协议、协作拓扑、协调机制与框架；中层是通信开销与错误传播、多 Agent 学习；下层是自我进化、多 Agent 评估与涌现安全。评估与安全贯穿全图。</desc>
<defs><marker id="multi-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="12" width="176" height="54" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="36" font-weight="700">1 通信与协议</text>
<text x="20" y="53" font-size="10" fill="#586779">消息 · A2A/MCP · 总线</text>
<rect x="196" y="12" width="176" height="54" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="208" y="36" font-weight="700">2 拓扑与角色分工</text>
<text x="208" y="53" font-size="10" fill="#586779">中心化 · 层级 · 去中心 · 辩论</text>
<rect x="384" y="12" width="176" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="396" y="36" font-weight="700">3 规划、协商与冲突</text>
<text x="396" y="53" font-size="10" fill="#586779">任务分配 · 谈判 · 共识</text>
<rect x="572" y="12" width="180" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="584" y="36" font-weight="700">4 多 Agent 框架</text>
<text x="584" y="53" font-size="10" fill="#586779">对话 · 图/SOP · 角色平台</text>
<rect x="8" y="90" width="176" height="54" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="20" y="114" font-weight="700">5 通信开销与错误传播</text>
<text x="20" y="131" font-size="10" fill="#586779">MAST · 级联 · 循环/死锁</text>
<rect x="196" y="90" width="176" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="114" font-weight="700">6 学习与经验迁移</text>
<text x="208" y="131" font-size="10" fill="#586779">共享记忆 · 回放 · MARL · 迁移</text>
<rect x="384" y="90" width="176" height="54" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="114" font-weight="700">7 自我进化与开放学习</text>
<text x="396" y="131" font-size="10" fill="#586779">STaR · Voyager · DGM · 风险</text>
<rect x="572" y="90" width="180" height="54" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="584" y="114" font-weight="700">8 多 Agent 评估</text>
<text x="584" y="131" font-size="10" fill="#586779">终态 · 过程 · 评审 · 成本统计</text>
<rect x="190" y="166" width="380" height="54" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="204" y="190" font-weight="700">9 涌现行为、社会模拟与安全</text>
<text x="204" y="207" font-size="10" fill="#586779">生成式社会 · 群体偏差 · 共谋 · 监控治理</text>
<rect x="60" y="240" width="640" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="78" y="257" font-size="10" fill="#586779">贯穿判据：与单 Agent 计算量对齐 · 错误相关性 · token/延迟预算 · 独立验证 · 成本与统计显著性</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#multi-map-arr)">
<path d="M96 66 V88"/><path d="M284 66 V88"/><path d="M472 66 V88"/><path d="M662 66 V88"/>
<path d="M96 144 V164 H380 V176"/><path d="M284 144 V156 H380 V176"/><path d="M472 144 V156 H380 V176"/><path d="M662 144 V156 H380 V176"/>
</g>
</svg>
<figcaption>图 1：通信、拓扑、协调与框架构成协作层；失败、学习、进化、评估与涌现安全刻画协作的代价、收益与风险。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [多 Agent 通信与协议](topic:agt.multi.protocols) | 智能体之间如何交换消息、发现彼此并互操作？ | 消息模型与结构化格式、A2A 与 MCP 的分工、消息总线与共享黑板、投递语义与能力协商、AG-UI/ACP/ANP 协议生态；MCP 的协议细节在 [工具协议与互操作](topic:agt.harness.protocols) |
| [协作拓扑与角色分工](topic:agt.multi.topology) | 用中心化、层级、去中心化还是辩论来组织协作？ | 中心化 orchestrator-worker、层级角色专精、去中心化角色扮演、辩论与专家小组、群聊/交接/蜂群；单 Agent 委派归 [子代理与任务委派](topic:agt.harness.subagent) |
| [规划、协商与冲突解决](topic:agt.multi.coordination) | 谁做什么、计划冲突如何裁决？ | Contract Net 与能力匹配、协商与共享计划、冲突检测与解决、投票/辩论裁决与共识边界 |
| [多 Agent 框架](topic:agt.multi.frameworks) | 框架如何编码协调模型，如何选型？ | 对话式（AutoGen/CAMEL）、图与 SOP（LangGraph/MetaGPT）、角色平台（CrewAI/ChatDev/AgentScope）、框架抽象比较 |
| [通信开销与错误传播](topic:agt.multi.failure) | 多 Agent 为什么失败、成本为何爆炸？ | token 开销与上下文膨胀、错误传播与级联、循环/死锁/活锁、验证/仲裁/降级可靠性模式 |
| [多 Agent 学习与经验迁移](topic:agt.multi.learning) | 多个智能体如何共享并复用经验？ | 共享记忆与知识沉淀、轨迹筛选与经验回放/蒸馏、协作式多智能体强化学习、技能迁移与持续学习、Agentic RL 与多 Agent 训练 |
| [自我进化与开放式学习](topic:agt.multi.evolve) | 智能体如何自训练、扩展技能并修改自身？ | STaR 自举推理、Voyager 开放式技能库、达尔文 Gödel 机与 ADAS、反馈黑客与演化风险 |
| [多 Agent 评估](topic:agt.multi.eval) | 如何判断协作真的带来增益？ | 协作任务基准与终态评估、过程指标与协作质量、Agent-as-a-Judge、成本对齐与统计显著性 |
| [涌现行为、社会模拟与安全](topic:agt.multi.emergence) | 多智能体社会会出现哪些涌现行为与风险？ | 生成式智能体与社会模拟、集体行为与群体偏差、共谋/欺骗/协调风险、分层安全监控与治理 |

## 在技术演进主线中的位置

多 Agent 研究不是 LLM 时代才开始的：分布式 AI、合同网与多智能体强化学习提供了协调与学习的理论，LLM 则把通信介质换成了自然语言、把角色分工变成了提示与上下文工程。完整演进见 [Multi-Agent 演进主线](story:agt.multi)。

**第一阶段：分布式问题求解与合同网（1980s–1990s）。** Contract Net 协议（[Contract Net](source:contract-net-1980)，IEEE Transactions on Computers 1980）提出"广播任务—投标—授标"的分配机制；BDI 与言语行为理论为智能体通信提供语义；多智能体系统关注协商、承诺与冲突消解。这一阶段的教训是：任务分配需要显式的能力、负载与承诺语义，而不是无休止的对话。

**第二阶段：多智能体强化学习（2000s–2021）。** 集中训练分布执行（CTDE）成为主流范式，MAPPO（[MAPPO](source:mappo-paper)，预印本）在合作多智能体游戏上验证了参数共享与集中价值函数的有效性。其挑战——非平稳性、信用分配与联合动作空间爆炸——在 LLM 多智能体中依然存在。

**第三阶段：角色扮演与对话式多 Agent（2023–2024）。** LLM 让"用自然语言分工"变得廉价：CAMEL（[CAMEL](source:camel-paper)，NeurIPS 2023）用 inception prompting 让 assistant 与 user 两种角色自主推进任务；AutoGen（[AutoGen](source:autogen-paper)，预印本）把 Agent 抽象为可对话对象并用群聊管理器调度；MetaGPT（[MetaGPT](source:metagpt-paper)，ICLR 2024）把软件公司的标准作业程序编码为角色与结构化产物；ChatDev（[ChatDev](source:chatdev-paper)，ACL 2024）用多阶段角色对话模拟软件开发。多智能体辩论（[Multiagent Debate](source:multiagent-debate)，ICML 2024）则用多轮互评提升事实性与推理。

**第四阶段：框架化、协议化与失败反思（2024–2026）。** 一方面，LangGraph 等图编排（[LangGraph 文档](source:langgraph-docs)）把状态、分支与检查点显式化，AgentScope（[AgentScope](source:agentscope-paper)，预印本）提供消息传递与容错机制；Cognition 的工程博客（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客）则从工程实践反驳"多 Agent 默认更优"，强调共享上下文与决策一致性。另一方面，MCP（[MCP 规范](source:mcp-spec)）与 A2A（[A2A 规范](source:a2a-spec)）把工具接入与智能体互操作标准化；MAST 失败分类法（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本）把失败归为规格、协作失调与验证三类，评测走向 MultiAgentBench（[MultiAgentBench](source:multiagentbench-paper)，预印本）与 TheAgentCompany（[TheAgentCompany](source:theagentcompany-paper)，预印本）。

**第五阶段：学习、自我进化与安全（2023–2026）。** 学习路线从 STaR 的自举推理（[STaR](source:star-paper)，NeurIPS 2022）与 Voyager 的开放式技能库（[Voyager](source:voyager-paper)，预印本）发展到 ADAS（[ADAS](source:adas-paper)，预印本）的元智能体架构搜索与达尔文 Gödel 机（[Darwin Gödel Machine](source:dgm-paper)，预印本）的自修改代码；Reflexion 的语言化经验在不同尝试间迁移（[Reflexion](source:reflexion-2023)，NeurIPS 2023）。与此同时，生成式智能体社会模拟（[Generative Agents](source:generative-agents)，UIST 2023）与多智能体风险报告（[Multi-Agent Risks](source:multiagent-risks)，2025 技术报告）把共谋、欺骗、协调与群体偏差带入研究议程，评估与安全成为与性能并重的问题。

贯穿演进的两组张力：**"协作收益"与"更多算力"常常混在一起**——不把单 Agent 基线对齐到相同 token 与调用预算，就无法判断多 Agent 的增益来自分工还是更多采样；**"开放式改进"与"评估被钻空子"相互塑造**——自我进化系统以评估信号为选择压力，评估器越弱、基准越窄，越容易被演化出投机行为。

## 先修、关联与岗位路线

硬先修是 [LLM Agent 架构范式](topic:agt.found.llm) 与 [任务分解与规划](topic:agt.found.planning)（单个 Agent 的目标、计划与执行语义），[Agent 推理](topic:agt.found.reasoning)（Thought/Action/Observation 与反思），以及 [工具协议与互操作](topic:agt.harness.protocols)（MCP 与 A2A 的协议细节）与 [Agent Loop 与状态机](topic:agt.harness.loop)（单任务控制流）。协作式强化学习需要 [强化学习基础](topic:core.rl.foundations) 与 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient) 的 MDP 与策略梯度语言；自我进化需要 [记忆机制](topic:agt.found.memory) 与 [反思、自我修正与元认知](topic:agt.found.reflection) 的经验写入与反思概念。

与相邻领域的边界与关联：

- **基础与 Harness 领域**：单智能体的推理、规划、记忆、反思归 [Agent 基础、推理、规划与决策](branch:agt.found)；子代理委派、上下文隔离与多任务编排模式归 [Agent Harness](branch:agt.harness)。本方向讨论"多个智能体之间"的协议、拓扑、失败与学习，不重复单 Agent 机制。
- **Infra 领域**：多租户平台、工具网关、调度与可观测归 [Agent Infrastructure](branch:agt.infra)；多 Agent 平台化（AgentScope、LangGraph 部署）与网关属于其边界。
- **强化学习领域**：MARL 算法、CTDE 与训练系统属于 [强化学习与大模型强化学习](branch:core.rl)；本方向只讨论多 Agent 学习的问题结构与经验迁移，不展开策略优化推导。
- **评测与安全领域**：统计显著性、LLM 裁判校准与安全治理属于 [评估、安全与研究](branch:ev.eval)；多 Agent 共谋/欺骗的攻击与防御理论也见 [安全、对齐与可解释性](branch:ev.safe)。

岗位路径上，本方向进入 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的进阶（多 Agent 协作应用）与前沿（自我改进 Agent），**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的进阶（多 Agent 编排与故障）与前沿（长时 Agent 的可验证与学习），**Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的进阶（多 Agent 平台化），并与 **大模型算法研究员**（[大模型算法研究员](path:researcher)）的推理、学习与对齐研究相邻。

## 学习路线与学习成果

**路线 A：首次系统学习（协议 → 拓扑 → 协调 → 框架 → 失败 → 学习 → 进化 → 评估 → 安全）。** 先读 [多 Agent 通信与协议](topic:agt.multi.protocols) 与 [协作拓扑与角色分工](topic:agt.multi.topology)，建立消息、发现与分工的结构感；再读 [规划、协商与冲突解决](topic:agt.multi.coordination) 与 [多 Agent 框架](topic:agt.multi.frameworks)，理解任务分配、承诺与框架抽象；随后读 [通信开销与错误传播](topic:agt.multi.failure)，用 MAST 与成本模型检验前面所有设计的代价；接着读 [多 Agent 学习与经验迁移](topic:agt.multi.learning) 与 [自我进化与开放式学习](topic:agt.multi.evolve)，掌握经验、训练与自修改的收益与风险；最后读 [多 Agent 评估](topic:agt.multi.eval) 与 [涌现行为、社会模拟与安全](topic:agt.multi.emergence)，学会对齐计算量、解释协作过程并约束涌现风险。

**路线 B：按线上问题切入。** 多 Agent 成本过高 → 先查 [通信开销与错误传播](topic:agt.multi.failure) 的 token 膨胀与共享历史，再考虑 [协作拓扑与角色分工](topic:agt.multi.topology) 是否过度拆分；任务失败难以定位 → 查 [多 Agent 评估](topic:agt.multi.eval) 的过程指标与 MAST 分类，再看 [规划、协商与冲突解决](topic:agt.multi.coordination) 的接口契约；辩论或投票没有提升 → 检查错误相关性、样本独立性与 [多 Agent 评估](topic:agt.multi.eval) 的成本对齐；经验复用越用越差 → 查 [多 Agent 学习与经验迁移](topic:agt.multi.learning) 的写入审核与筛选信号；进化系统分数上涨但真实任务变差 → 查 [自我进化与开放式学习](topic:agt.multi.evolve) 的评估过拟合与奖励黑客、[涌现行为、社会模拟与安全](topic:agt.multi.emergence) 的监控治理。

**路线 C：研究复现路线。** 对任何"多 Agent 提升 X%"的结论追问：单 Agent 基线是否使用相同模型、工具与总 token/调用预算？增益来自并行度、更多采样还是信息交换？是否报告方差、多次运行与成本？任务是否可并行、错误是否独立？对照 MAST 做错误归因，并检查基准是否与训练数据重叠。

完成本方向学习后，应形成五类可观察能力：① **协议与拓扑**——设计消息格式、任务生命周期与发现机制，比较中心化、层级、去中心化与辩论拓扑的成本与失效模式；② **协调机制**——把任务分配写成能力匹配与投标问题，设计共享计划、冲突裁决与共识规则并说明假设；③ **失败与成本**——用 token 膨胀、错误传播与循环/死锁/活锁解释多 Agent 失败，并给出验证、仲裁与降级方案；④ **学习与进化**——设计共享记忆的写入审核、轨迹筛选与技能验证，识别自训练与自修改的奖励黑客与评估过拟合；⑤ **评估与安全**——设计与单 Agent 计算量对齐的评估，报告过程指标、统计不确定性与成本，并提出分层安全监控与治理措施。

## 研究前沿与开放问题

当前前沿集中在五组问题，相关证据与争议见各主题的"前沿与开放问题"与 [演进主线](story:agt.multi)：

1. **协作何时真正优于单 Agent**：Cognition 的工程博客（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客）与 Anthropic 的多代理研究系统（[Anthropic Multi-Agent](source:anthropic-multiagent)）给出相反的一手经验；MAST（[MAST](source:why-multi-fail)，预印本）把失败归为规格、协作失调与验证三类。开放问题：在 token 与延迟预算对齐的单 Agent 基线下，哪些任务类别（可并行子任务、异构工具、长上下文）能稳定展示多 Agent 增益？如何量化"任务可分解性"与"错误独立性"？
2. **协议标准化与互操作**：MCP 与 A2A 分别解决"Agent 到工具/资源"与"Agent 到 Agent"的接入（[MCP 规范](source:mcp-spec)、[A2A 规范](source:a2a-spec)）；A2A 的 Agent Card 与任务生命周期、MCP 的授权与网关实践仍在快速演进（[MCP Security Survey](source:mcp-security-survey-2025)）。开放问题：跨组织任务委托如何做身份、授权与责任归属？工具与智能体协议如何组合成一个可验证的端到端安全边界？
3. **评估的过程化、成本对齐与统计显著性**：MultiAgentBench 用里程碑衡量进展（[MultiAgentBench](source:multiagentbench-paper)，预印本），TheAgentCompany 模拟真实职场软件任务（[TheAgentCompany](source:theagentcompany-paper)，预印本），Agent-as-a-Judge 尝试用评审智能体检查中间步骤（[Agent-as-a-Judge](source:agent-as-judge)，预印本）。开放问题：如何为协作过程定义不诱发刷分的指标？如何用多随机种子、置信区间与成本对齐给出可复现结论？评审智能体自身的偏差如何校准？
4. **自我进化的边界与评估独立性**：ADAS 与达尔文 Gödel 机（[ADAS](source:adas-paper)、[Darwin Gödel Machine](source:dgm-paper)，预印本）报告了持续改进，但把评估信号当作选择压力；STaR 与 Voyager（[STaR](source:star-paper)、[Voyager](source:voyager-paper)）展示了自举与技能库的条件。开放问题：自我进化系统在未见基准与独立评测者下能否保持改进？如何防止多样性坍缩、奖励黑客与不可预期的自修改行为？
5. **共谋、欺骗与多智能体安全**：多智能体风险报告按协调、冲突与共谋组织风险（[Multi-Agent Risks](source:multiagent-risks)，2025 技术报告）；生成式社会模拟（[Generative Agents](source:generative-agents)，UIST 2023）显示群体层面会出现从众、信息级联与偏差放大。开放问题：如何检测并约束智能体间的共谋、欺骗与隐蔽协调，同时不牺牲正常协作能力？对开放式进化系统如何设置权限、审计与人类审批边界？

其他开放问题包括：共享记忆的写入审核与可删除性；多 Agent 训练中的信用分配与非平稳性；角色扮演与人格设定对协作偏差的影响；以及"多智能体社会"作为社会模拟工具时的效度与伦理边界。上述问题在 2026 年仍无统一答案，正文会条件化呈现证据来源，不把单一预印本或厂商宣称写成定论。
