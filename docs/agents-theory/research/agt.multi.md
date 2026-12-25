# agt.multi 调研笔记（Multi-Agent 与自主学习）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/agents.json` 的 `agt.multi` 分支（9 个主题、36 个知识单元，全部为 4 单元/主题；逐条读取 summary/keypoints/requires/related/sources）；`src/data/knowledge/sources.json` 中绑定到 `agt.multi` 的 28 条来源及全量 1,287 条来源的标题/年份/URL 去重检查；`storylines.json` 的 `story.agt.multi`、`paths.json` 中引用 `agt.multi.*` 的路径；`docs/apps-theory/research/app.prompt.md` 与 `docs/design/11-theory-content-standard.md`。
- 检索工具：`python3 scripts/arxiv.py search/ids` 用于初步检索与批量核对，但 arXiv API 在调研期间对并发查询返回 HTTP 429，因此**逐条核验改用 `https://arxiv.org/abs/<id>` 页面元数据**（`citation_title`、`citation_date`、`citation_author`、comments/journal ref）与 arXiv HTML 检索页；官方文档/工程博客用 `curl` 直接访问并核对页面标题、描述与关键段落。当前环境 WebSearch 返回空结果、WebFetch 域名校验不可用，故未依赖通用网页搜索。
- 证据标记：**已核对** = arXiv abs 页面或官方页面返回与标题、日期、作者一致；**摘要核对** = 另读取了摘要片段用于判断内容范围；**待核验** = 仅检索命中或二手线索，不进入 source spec、不作为 suggestions 的必需来源。
- 说明：`output/authoring/agents-sources-multi.json` 只收录本次新增且已核对的 28 条来源；`sources.json` 已有但尚未绑定到 `agt.multi` 的 `agent-lightning-2025`、`agentic-rl-survey-2025`、`absolute-zero-2025`、`awm-2024`、`anthropic-multiagent`、`cognition-multiagents`、`openai-agents-sdk`、`trail-2025` 在建议中直接复用，不重复写入 spec。

---

## 现有覆盖评估

### 总体判断

现有 `agt.multi` 以「协议 → 拓扑 → 协调 → 框架 → 失败与成本 → 学习 → 进化 → 评估 → 涌现与安全」组织，9 个主题、36 个单元（每主题 4 单元，均未超过 5 单元上限），概念骨架完整，MAST、A2A/MCP、MultiAgentBench、Generative Agents、DGM 等关键来源已到位，单元摘要无明显事实错误。主要问题有三类：

1. **来源时间断层**：6 个单元的全部来源早于 2024 年（`topology.decentralized`、`learning.experience-replay`、`learning.transfer`、`evolve.self-training`、`evolve.open-ended`、`emergence.social-sim`）；另有 5 个单元只绑定 1 条来源（`protocols.bus-blackboard`、`failure.error-propagation`、`evolve.self-training`、`evolve.open-ended`、`emergence.social-sim`）。
2. **2025 年结构变化缺席**：协议仅覆盖 A2A+MCP，缺 AG-UI/ACP/ANP 分层与两篇 2025 协议综述；拓扑缺群聊/交接/蜂群；学习缺 agentic RL 与多 Agent 训练；进化缺 SICA/SEAL/AlphaEvolve/Gödel Agent；框架缺 OpenAI Agents SDK、Microsoft Agent Framework、Google ADK、AgentScope 1.0；评估缺 HAL/WorkArena/BattleAgentBench；涌现缺 AgentSociety、社会规范实验、AgentHarm 与 Secret Collusion。
3. **已有来源未绑定**：`sources.json` 中已存在 `anthropic-multiagent`（orchestrator-worker 与成本）、`cognition-multiagents`（反方工程观点）、`openai-agents-sdk`（handoffs）、`trail-2025`（轨迹错误定位）、`agent-lightning-2025`、`agentic-rl-survey-2025`、`absolute-zero-2025`、`awm-2024`，但均未绑定到 `agt.multi` 的任何单元，属于可直接复用的现成证据。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `agt.multi.protocols` | 中高 | 消息模型、A2A 与 MCP 分工、总线/黑板、投递语义与能力协商 | 只有 A2A+MCP；缺 AG-UI（Agent–用户交互）、ACP、ANP 与 2025 协议综述的分类/治理比较；`bus-blackboard` 仅 1 条综述来源；缺协议安全与跨组织信任 |
| `agt.multi.topology` | 中高 | 中心化、层级、去中心化、辩论四类及角色/SOP 说明 | 缺群聊（group chat）、交接（handoffs）、蜂群（swarm）拓扑；缺 2025 协作机制综述、Magentic-One 等实证；`decentralized` 全为 2023 来源；未纳入 Anthropic 多 Agent 系统与 Cognition 反方证据 |
| `agt.multi.coordination` | 中 | Contract Net、协商/承诺、冲突检测、投票与共识边界 | 缺 LLM 场景任务分配/市场拍卖的已核验实证；`consensus` 仅 debate+MAST 两条来源；投票/采样与等预算基线的讨论不足；多单元单源 |
| `agt.multi.frameworks` | 中高 | 对话式/图与 SOP/角色平台/抽象比较四类划分清晰 | 版图停在 2023–2024：缺 OpenAI Agents SDK、Microsoft Agent Framework、Google ADK、AgentScope 1.0；AutoGen 仍引 2023 预印本，未反映 v0.4/AG2 演进与 2026 文档快照 |
| `agt.multi.failure` | 中高 | MAST 三类失败、token 成本、错误传播、循环、可靠性模式 | `error-propagation` 仅 1 条来源；token 成本缺一手量化与通信剪枝证据（未绑定 Anthropic 博客）；缺提示注入在多 Agent 间传播的实证 |
| `agt.multi.learning` | 中 | 共享记忆、轨迹筛选/自训练、CTDE/MAPPO、技能迁移 | 缺 2024–2026 agentic RL 与多 Agent 训练（RAGEN、AgentGym-RL、GiGPO、MALT、Agent Lightning）；`marl` 仍以 MAPPO 2021 为主；`experience-replay`、`transfer` 全为 2023 及更早；缺轨迹到工作流的记忆提炼 |
| `agt.multi.evolve` | 中高 | STaR、Voyager、DGM/ADAS、演化风险 | 缺 SICA、SEAL、AlphaEvolve、Gödel Agent、Absolute Zero 与 2025 自我进化综述；`self-training`/`open-ended` 仅 2022/2023 来源；缺对自修改评测独立性/复现性的系统讨论 |
| `agt.multi.eval` | 中高 | MultiAgentBench/TheAgentCompany、过程指标、Agent-as-a-Judge、成本对齐 | 缺 WorkArena/BattleAgentBench 等基准与 HAL 成本感知排行榜；成本对齐缺实际 token 倍数/等预算对照数据；CollaborationBench、Cost-of-Pass 未检索到可核对条目（待核验） |
| `agt.multi.emergence` | 中 | 生成式智能体、集体行为、三类多 Agent 风险、分层治理 | `social-sim` 仅 2023 Generative Agents；缺 AgentSociety 等大规模模拟与社会规范涌现实验；风险缺 AgentHarm、Secret Collusion 与 2025 Agentic Misalignment 报告 |

### 具体错误与过时项

- **规模核对**：9 个主题均为 4 单元（共 36 单元），均未超过每主题 5 单元上限，因此每个主题都可新增至多 1 个单元；本次建议新增 3 个单元、不新增主题。
- **仅 pre-2024 来源的单元**（python 按 `sources.json` 年份统计）：`agt.multi.topology.decentralized`、`agt.multi.learning.experience-replay`、`agt.multi.learning.transfer`、`agt.multi.evolve.self-training`、`agt.multi.evolve.open-ended`、`agt.multi.emergence.social-sim`。
- **单来源单元**：`agt.multi.protocols.bus-blackboard`（`guo-survey`）、`agt.multi.failure.error-propagation`（`why-multi-fail`）、`agt.multi.evolve.self-training`（`star-paper`）、`agt.multi.evolve.open-ended`（`voyager-paper`）、`agt.multi.emergence.social-sim`（`generative-agents`）。
- **`protocols` 的过时简化**：主题把「Agent 互操作」等同于 A2A+MCP，缺 2025 年协议分层：AG-UI 站点标题为 “Agent User Interaction Protocol”（已核对），ACP 仓库自述为 “Open protocol for communication between AI agents, applications, and humans”，ANP 官方站点提供开放网络协议规范；两篇 2025 综述（2504.16736、2505.02279）分别给出协议分类与四协议比较。另 `bus-blackboard` 无一手来源。
- **`frameworks` 摘要过时**：Microsoft Agent Framework 官方文档明确写明 “combines AutoGen's simple agent abstractions with Semantic Kernel's enterprise features”（已核对），并支持 .NET/Python/Go；Google ADK 文档定位为 multi-agent 系统与 graph workflow（已核对）；AgentScope 1.0 已发表于 2508.16279；而 `frameworks.conversational` 仍只绑定 `autogen-paper`（2023 预印本）+`autogen-docs`，未提 OpenAI Agents SDK 的 handoffs/guardrails/tracing（`openai-agents-sdk` 已存在但未绑定）。
- **`failure.token-cost` 缺直接证据**：单元断言「轮数增加时 token 消耗可接近平方增长」，但只绑定 `why-multi-fail` 与 `guo-survey`；未绑定已存在的 `anthropic-multiagent`（工程博客，orchestrator-worker 的成本经验），也未引用 AgentPrune（2410.02506，摘要核对：定义 communication redundancy 并剪枝冗余/恶意消息）。
- **`learning.marl` 与主题不匹配**：仅 `mappo-paper`（2021）+`guo-survey`（2024）；2025 年已有 RAGEN、AgentGym-RL、GiGPO（NeurIPS 2025）、MALT（COLM 2025）、MARL 协作训练（2508.04652）与 agentic RL 综述（`agentic-rl-survey-2025`，已有），均未出现。
- **`evolve` 缺 2025 代表工作**：DGM/ADAS 之后缺 SICA（2504.15228）、SEAL（2506.10943）、AlphaEvolve（2506.13131）、2025 综述（2508.07407）；`evolve.risks` 未引用该综述；`evolve.self-training` 未纳入 `absolute-zero-2025`（已有）。
- **`eval.cost-stat` 缺数据来源**：要求「与等预算单 Agent 基线比较」，但没有成本倍数或等预算对照的引用；应绑定 `anthropic-multiagent`、`cognition-multiagents`、`hal-2025`。
- **`emergence` 证据缺口**：`social-sim` 仅 2023 年；2025 年已有 AgentSociety（2502.08691）与社会规范涌现实验（2410.08948）；`risks` 仅 `multiagent-risks` 报告，缺 AgentHarm（ICLR 2025）与 Secret Collusion 的基准/实证。
- **既有来源年份/venue 未见明显错误**：`why-multi-fail` 的 arXiv 页面 comment 为 “ArXiv v3”，仍是预印本（sources.json 标注正确）；`multiagent-debate`（ICML 2024）、`metagpt-paper`（ICLR 2024）、`chatdev-paper`（ACL 2024）等 arXiv 年份与会议年份差异已在 note 中说明。`a2a-spec` 站点（a2a-protocol.org）可达，`mcp-spec` 标注 2025-11-25 版本；协议正文需按版本号引用，避免把某个 2025 快照当作永久规范（A2A 治理/版本变更细节本次未核验，标记待核验）。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `agt.multi.protocols.ecosystem`（协议生态：AG-UI、ACP 与 ANP） | P0 | 新单元 | 协议分层是 2025 年最显著的结构变化；现有 4 单元只覆盖 A2A/MCP，有独立学习价值 |
| 新增单元 `agt.multi.topology.group`（群聊、交接与蜂群式协作） | P0 | 新单元 | group chat/handoffs/swarm 是主流框架的实际默认拓扑，现有 4 类拓扑未覆盖运行时控制权转移 |
| 新增单元 `agt.multi.learning.agentic-rl`（Agentic RL 与多 Agent 训练） | P0 | 新单元 | 2025 年 agentic RL 成为多 Agent 学习主线，现有 `marl` 仍停留在 MAPPO 2021 |
| 既有单元增补 2024–2026 来源（protocols/topology/failure/eval/emergence/learning/evolve） | P0 | 既有单元增补 | 6 个单元全部来源早于 2024，多个单元单源 |
| `frameworks` 主题补齐 2025–2026 框架版图 | P1 | 既有主题增补 | OpenAI Agents SDK、MS Agent Framework、Google ADK、AgentScope 1.0 改变选型与抽象比较 |
| 绑定 `anthropic-multiagent`、`cognition-multiagents`（已有来源） | P1 | 既有单元增补 | 多 Agent 收益与成本的工程正反证据，直接关系 `cost-stat`、`centralized`、`comparison` |
| 更新 storylines/paths 以挂接新单元与 2025 主线 | P1 | 六维/路径 | 现有 `story.agt.multi` 未提协议分层、handoff、agentic RL 与 HAL |
| 市场/拍卖式协调机制（auction/market-based coordination） | P2 | 待补单元/主题 | 理论上有独立价值，但本次未找到已核验的 2024–2026 一手来源，暂不加单元 |
| CollaborationBench、Cost-of-Pass 等基准 | P2 | 待核验 | 仅二手记忆线索，未在 arXiv 检索到可核对条目，不写入 spec |

### 新增单元 1：`agt.multi.protocols.ecosystem`（协议生态：AG-UI、ACP 与 ANP）

- 建议 id：`agt.multi.protocols.ecosystem`
- 建议标题：协议生态：AG-UI、ACP 与 ANP
- 建议 summary：Agent 协议正按交互层次分化：MCP 接入工具与数据，A2A 承担 Agent 间任务委托，AG-UI 承载 Agent 与用户/前端的事件流，ACP 与 ANP 则探索跨应用、跨网络的发现与通信。2025 年综述给出了分类、治理与安全比较，但协议并存、版本快速演进，单协议无法覆盖全部互操作需求。
- 建议 keypoints：
  1. AG-UI 面向 Agent–用户/前端交互，以事件流同步消息、工具调用与状态（具体事件类型需据官方文档正文核验）；
  2. ACP 面向 Agent、应用与人类的开放通信，ANP 强调去中心化身份、发现与开放网络规范；
  3. 协议按层次分工：用户交互层、Agent 协作层、工具/数据层，避免用一个协议包办全部；
  4. 2025 综述按通信模式、发现机制与治理模型比较 MCP/ACP/A2A/ANP，并指出身份、授权与跨组织信任仍是缺口；
  5. 协议版本演进快，选型需核对规范版本、SDK 生态与网关/观测配套。
- 建议 sources：`a2a-spec`、`mcp-spec`、`agent-interop-survey-2025`、`agent-protocols-survey-2025`、`agui-docs`、`acp-docs`、`anp-docs`。
- 归属边界：MCP 架构、工具接入与 A2A 消息字段细节归 `agt.harness.protocols` 与 `protocols.message-model`/`a2a-mcp`；本单元只讲协议分层、生态格局与选型比较，不重复规范字段。

### 新增单元 2：`agt.multi.topology.group`（群聊、交接与蜂群式协作）

- 建议 id：`agt.multi.topology.group`
- 建议标题：群聊、交接与蜂群式协作
- 建议 summary：除中心化、层级与辩论外，主流框架还提供群聊、交接与蜂群式拓扑：AutoGen 群聊管理器按策略选择下一位发言者，OpenAI Agents SDK 用 handoffs 在 Agent 间转移控制权，LangGraph 以 supervisor/swarm 等模式编排多 Agent。它们的共同难题是控制权转移时的上下文与状态传递、发言者选择、终止条件与成本。
- 建议 keypoints：
  1. 群聊由 manager 按轮询、自动选择或人工策略决定下一位发言者，灵活但控制流隐式、易循环；
  2. handoff 把任务连同对话状态转交另一个 Agent，适合分诊与专家路由，但上下文一致性依赖共享状态；
  3. 蜂群式对等交接没有中心调度者，需要显式终止条件、交接深度上限与预算；
  4. 拓扑比较应看控制权归属、状态共享方式、可观测性与失败恢复，而非 Agent 数量；
  5. 群聊/交接的收益需与等预算单 Agent 及 supervisor 基线比较，否则难以区分协作与更多调用。
- 建议 sources：`openai-agents-sdk`、`autogen-docs`、`langgraph-docs`、`multiagent-collab-survey-2025`、`cognition-multiagents`。
- 归属边界：静态的中心化/层级/辩论形态归 `topology` 其他单元；框架选型总览归 `frameworks.comparison`；协议消息格式归 `protocols`；本单元只讲运行时控制权转移与群聊/交接机制。

### 新增单元 3：`agt.multi.learning.agentic-rl`（Agentic RL 与多 Agent 训练）

- 建议 id：`agt.multi.learning.agentic-rl`
- 建议标题：Agentic RL 与多 Agent 训练
- 建议 summary：2025 年起，多 Agent 学习从经典 MARL（CTDE/MAPPO）扩展到 LLM Agent 的多轮强化学习：RAGEN 研究多轮训练中的自我演化与稳定性，AgentGym-RL 以多轮 RL 训练长程决策，GiGPO 用分组优势估计做步骤级信用分配，MALT 以多 Agent 轨迹联合训练，Agent Lightning 提供与框架解耦的训练基础设施。核心难题是信用分配、训练稳定性，以及多 Agent 增益能否对齐算力成本。
- 建议 keypoints：
  1. 多轮 agentic RL 把完整交互轨迹作为优化对象，需要轨迹级/步骤级优势估计与稳定化技巧；
  2. 多 Agent 训练的信用分配可从全局奖励、分组相对优势或步级切分入手，避免为每个 Agent 手写奖励；
  3. CTDE 与参数共享仍适用，但 LLM 预训练并未针对协调优化，需要联合奖励与足够采样；
  4. Agent Lightning 等基础设施把训练与 Agent 框架执行解耦，支持任意 Agent 的 RL 训练；
  5. 训练收益必须与单 Agent、更多采样/更多 rollout 的等算力基线比较（与 `eval.cost-stat` 对齐）。
- 建议 sources：`ragen-2025`、`agentgym-rl-2025`、`gigpo-2025`、`malt-2024`、`marl-llm-collab-2025`、`agentic-rl-survey-2025`、`agent-lightning-2025`、`mappo-paper`。
- 归属边界：经典 MARL/CTDE/MAPPO 归 `learning.marl`；单 Agent 的推理 RL 与验证器训练归 `core.rl.agentic` 等主题；本单元只讲 LLM 多 Agent/多轮 agentic RL 的训练方法与信用分配。

### 既有单元增补要点（摘要/要点/来源）

- `agt.multi.protocols.message-model`：补事件流协议（AG-UI）与结构化信封的关系；来源补 `agui-docs`、`agent-protocols-survey-2025`。
- `agt.multi.protocols.a2a-mcp`：补 2025 综述对 A2A/MCP 分工与治理边界的比较，以及 ACP/ANP 作为并行协议；来源补 `agent-interop-survey-2025`、`agent-protocols-survey-2025`、`acp-docs`、`anp-docs`。
- `agt.multi.protocols.bus-blackboard`：补通信冗余与消息剪枝，以及框架中的共享状态/交接状态；来源补 `agentprune-2024`、`multiagent-collab-survey-2025`（缓解单源）。
- `agt.multi.protocols.interoperability`：补身份、授权与跨组织信任是各协议共同缺口；来源补 `agent-interop-survey-2025`、`agent-protocols-survey-2025`。
- `agt.multi.topology.centralized`：补 orchestrator-worker 的工程证据与成本（Anthropic 多 Agent 研究系统）、Magentic-One 的任务台账式编排；来源补 `anthropic-multiagent`、`magentic-one-2024`、`cognition-multiagents`。
- `agt.multi.topology.hierarchical`：补 2025 协作机制综述对层级/角色结构的分类；来源补 `multiagent-collab-survey-2025`。
- `agt.multi.topology.decentralized`：补「角色扮演社会 ≠ 去中心化」的界定与 2024–2026 对等协作实践稀缺的判断；来源补 `multiagent-collab-survey-2025`、`agentscope-1-0-2025`（消息平台与分布式执行）。
- `agt.multi.topology.debate-panel`：补同源错误相关性与「冗余 vs 等预算采样」争议；来源补 `multiagent-collab-survey-2025`、`cognition-multiagents`。
- `agt.multi.coordination.task-allocation`：补「能力路由与 handoff 是 Contract Net 的现代变体」；来源补 `openai-agents-sdk`、`multiagent-collab-survey-2025`。
- `agt.multi.coordination.negotiation`：补协作机制分类与对话协商的终止/预算约束；来源补 `multiagent-collab-survey-2025`。
- `agt.multi.coordination.conflict-resolution`：补框架级共享状态、检查点与 handoff 状态交接带来的冲突面；来源补 `langgraph-docs`、`openai-agents-sdk`。
- `agt.multi.coordination.consensus`：补投票/辩论收益需与等预算独立采样比较、同源错误相关性；来源补 `multiagent-collab-survey-2025`、`multiagent-debate`（已有）、`why-multi-fail`（已有）。
- `agt.multi.frameworks.conversational`：补 OpenAI Agents SDK 的 handoffs/guardrails/tracing 与 AutoGen 群聊的演进；来源补 `openai-agents-sdk`、`autogen-docs`（已有）。
- `agt.multi.frameworks.graph-sop`：补 LangGraph 的 supervisor/swarm 概念与持久化检查点；来源补 `langgraph-docs`（已有）、`openai-agents-sdk`（对比 handoff）。
- `agt.multi.frameworks.role-platforms`：补 AgentScope 1.0 与 Google ADK 的开发者体验/部署抽象；来源补 `agentscope-1-0-2025`、`google-adk-docs`。
- `agt.multi.frameworks.comparison`：补 2025–2026 框架整合（Microsoft Agent Framework 合并 AutoGen 与 Semantic Kernel）、OpenAI Agents SDK 与 ADK 生态；来源补 `ms-agent-framework-docs`、`google-adk-docs`、`openai-agents-sdk`、`cognition-multiagents`。
- `agt.multi.failure.token-cost`：补通信冗余的形式化与剪枝（AgentPrune）以及 orchestrator-worker 的实际 token 成本证据；来源补 `agentprune-2024`、`anthropic-multiagent`。
- `agt.multi.failure.error-propagation`：补 LLM-to-LLM 提示注入传播与恶意/错误消息跨 Agent 扩散；来源补 `prompt-infection-2024`、`agentprune-2024`。
- `agt.multi.failure.loops`：补框架层终止条件与交接深度限制；来源补 `openai-agents-sdk`、`autogen-docs`。
- `agt.multi.failure.reliability`：补等预算单 Agent 基线与「多 Agent 并非常更优」的反方证据；来源补 `cognition-multiagents`。
- `agt.multi.learning.shared-memory`：补轨迹到可复用工作流/技能的记忆提炼（AWM）；来源补 `awm-2024`。
- `agt.multi.learning.experience-replay`：补 2024–2026 轨迹筛选与多轮 RL 训练；来源补 `awm-2024`、`ragen-2025`、`agentgym-rl-2025`。
- `agt.multi.learning.marl`：补 LLM 协作的 MARL 训练（联合奖励、信用分配）与 agentic RL 综述；来源补 `marl-llm-collab-2025`、`malt-2024`、`gigpo-2025`、`agentic-rl-survey-2025`、`mappo-paper`（已有）。
- `agt.multi.learning.transfer`：补跨环境训练与技能迁移的现代证据；来源补 `agentgym-rl-2025`、`awm-2024`、`absolute-zero-2025`。
- `agt.multi.evolve.self-training`：补零数据 self-play RL（Absolute Zero）与多轮 RL 中的自演化；来源补 `absolute-zero-2025`、`ragen-2025`。
- `agt.multi.evolve.open-ended`：补 2025 年自我进化综述与训练环境扩展；来源补 `self-evolving-survey-2025`、`agentgym-rl-2025`。
- `agt.multi.evolve.self-modifying`：补 SICA、SEAL（权重级自适配）、AlphaEvolve（演化式算法发现）、Gödel Agent（自指框架，已核对 2410.04444，本次未入 spec）；来源补 `sica-2025`、`seal-2025`、`alphaevolve-2025`、`self-evolving-survey-2025`。
- `agt.multi.evolve.risks`：补 2025 综述对安全/评估/伦理的归纳与 RSI 评估问题；来源补 `self-evolving-survey-2025`、`agentharm-2024`、`secret-collusion-2024`。
- `agt.multi.eval.task-suites`：补合作/竞争基准与排行榜基础设施；来源补 `battleagentbench-2024`、`hal-2025`。
- `agt.multi.eval.process-metrics`：补成本与可靠性维度、轨迹级错误定位；来源补 `hal-2025`、`trail-2025`（已有）。
- `agt.multi.eval.judging`：补评审者偏差与轨迹标注基准；来源补 `trail-2025`（已有）、`hal-2025`。
- `agt.multi.eval.cost-stat`：补多 Agent 相对单 Agent 的 token 成本工程证据与等预算/等算力基线争议；来源补 `anthropic-multiagent`、`cognition-multiagents`、`hal-2025`、`agentprune-2024`。
- `agt.multi.emergence.social-sim`：补大规模社会模拟 AgentSociety；来源补 `agentsociety-2025`。
- `agt.multi.emergence.collective`：补 LLM 群体中社会规范涌现与集体偏差的实验证据；来源补 `social-conventions-2024`、`agentsociety-2025`。
- `agt.multi.emergence.risks`：补 AgentHarm 与 Secret Collusion 的基准/实证，以及组织模拟中的自保性失配行为；来源补 `agentharm-2024`、`secret-collusion-2024`、`anthropic-agentic-misalignment-2025`。
- `agt.multi.emergence.safety-control`：补群体行为评估与共谋检测；来源补 `anthropic-agentic-misalignment-2025`、`secret-collusion-2024`、`agentharm-2024`。

---

## 2024–2026 前沿与争议

1. **协议分层与标准化竞争**（预印本综述 2504.16736、2505.02279；官方文档 AG-UI/ACP/ANP；已有规范 `a2a-spec`、`mcp-spec`）：MCP 成为工具/数据接入的事实标准，A2A 聚焦 Agent 间任务委托，AG-UI 把 Agent–用户交互纳入协议栈，ACP/ANP 提供替代路线。争议：协议并存下的身份、授权与跨组织信任仍缺成熟验证，规范版本在 2025 年内多次更新；正文引用必须标注版本与访问日期。相关：`protocols.ecosystem`。
2. **多 Agent 工程路线的分歧**（一手工程博客：`anthropic-multiagent` 与 `cognition-multiagents`，均已存在于 sources.json）：Anthropic 报告 orchestrator-worker 多 Agent 研究系统的收益与显著更高的 token 成本；Cognition 以「Don't Build Multi-Agents」主张上下文共享与一致性使多 Agent 易失败。争议：是否应默认多 Agent、何时用单 Agent + 长上下文/子代理。相关：`topology.centralized`、`frameworks.comparison`、`eval.cost-stat`。
3. **失败模式与错误传播的经验研究**（预印本：`why-multi-fail` 已有；`prompt-infection-2024`、`agentprune-2024` 新增）：MAST 将失败归为规格、协作失调与验证三类；Prompt Infection 展示 LLM-to-LLM 提示注入在多 Agent 间自我传播；AgentPrune 把通信冗余形式化并剪枝。争议：MAST 标注的类别重叠与跨框架可比性；可靠性失败与安全攻击的边界需要区分。相关：`failure.*`。
4. **Agentic RL 与多 Agent 训练成为 2025 主线**（预印本 RAGEN 2504.20073、AgentGym-RL 2509.08755、MARL 协作 2508.04652；NeurIPS 2025 GiGPO；COLM 2025 MALT；已有 `agent-lightning-2025`、`agentic-rl-survey-2025`）：从轨迹级优化到步级信用分配，再到训练与框架解耦。争议：联合奖励 vs 个体奖励、训练稳定性、多 Agent 训练的增益是否只是更多 rollout/算力；多数结果仍为预印本，缺独立复现。相关：`learning.agentic-rl`、`learning.marl`。
5. **自我进化走向代码/权重级自修改与演化式发现**（预印本 SICA 2504.15228、SEAL 2506.10943、AlphaEvolve 2506.13131、综述 2508.07407；已有 DGM、ADAS、Absolute Zero）：从提示/技能库（STaR/Voyager）扩展到修改自身代码、生成微调数据与演化搜索。争议：自评与基准过拟合、评估独立性、沙箱与可回滚性；「self-improving」宣称的证据等级参差（多为预印本）。相关：`evolve.*`。
6. **评估从终态走向轨迹、过程与成本对齐**（预印本 BattleAgentBench 2408.15971、HAL 2510.11977；已有 MultiAgentBench、TheAgentCompany、Agent-as-a-Judge、`trail-2025`）：HAL 把成本与可靠性纳入排行榜基础设施，TRAIL 做轨迹错误定位。争议：LLM-as-judge 偏差、基准污染、成本报告不规范、等预算基线缺失；CollaborationBench、Cost-of-Pass 等尚未核验。相关：`eval.*`。
7. **涌现社会模拟与多智能体安全**（预印本 AgentSociety 2502.08691、社会规范实验 2410.08948、AgentHarm ICLR 2025、Secret Collusion 2402.07510；一手报告 Anthropic Agentic Misalignment 2025；已有 `multiagent-risks` 报告）：从生成式智能体沙盒走向大规模社会模拟、规范涌现实验、Agent 有害行为基准与隐蔽共谋评估。争议：模拟的外部效度（LLM 仿真不能等同于人类社会）、共谋检测与监控、安全评估仍以单体拒绝率为主。相关：`emergence.social-sim`、`emergence.risks`、`emergence.safety-control`。

---

## 来源核验

新增 28 条（均已逐条核对 arXiv abs 页面或官方页面；`sources.json` 已有来源不重复收录）：

| id | arXiv / URL | 已核对标题（日期/venue） | 证据类型 | 支撑单元/主题 |
|---|---|---|---|---|
| `agent-interop-survey-2025` | 2505.02279 | A survey of agent interoperability protocols: MCP, ACP, A2A, and ANP（2025-05-04，arXiv） | 预印本综述 | `protocols.ecosystem`、`a2a-mcp` |
| `agent-protocols-survey-2025` | 2504.16736 | A Survey of AI Agent Protocols（2025-04-23，arXiv） | 预印本综述 | `protocols.ecosystem`、`interoperability` |
| `multiagent-collab-survey-2025` | 2501.06322 | Multi-Agent Collaboration Mechanisms: A Survey of LLMs（2025-01-10，arXiv） | 预印本综述 | `topology.group`、`decentralized`、`consensus` |
| `magentic-one-2024` | 2411.04468 | Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks（2024-11-07，arXiv） | 预印本 | `topology.centralized` |
| `prompt-infection-2024` | 2410.07283 | Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems（2024-10-09，arXiv） | 预印本 | `failure.error-propagation`、`emergence.risks` |
| `agentprune-2024` | 2410.02506 | Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems（2024-10-03，arXiv） | 预印本（摘要核对） | `failure.token-cost`、`protocols.bus-blackboard` |
| `agentgym-rl-2025` | 2509.08755 | AgentGym-RL: Training LLM Agents for Long-Horizon Decision Making through Multi-Turn RL（2025-09-10，arXiv） | 预印本 | `learning.agentic-rl`、`evolve.open-ended` |
| `ragen-2025` | 2504.20073 | RAGEN: Understanding Self-Evolution in LLM Agents via Multi-Turn RL（2025-04-24，arXiv） | 预印本 | `learning.agentic-rl`、`evolve.self-training` |
| `gigpo-2025` | 2505.10978 | Group-in-Group Policy Optimization for LLM Agent Training（2025-05-16，NeurIPS 2025） | 同行评议 | `learning.agentic-rl`、`learning.marl` |
| `malt-2024` | 2412.01928 | MALT: Improving Reasoning with Multi-Agent LLM Training（2024-12-02，COLM 2025） | 同行评议 | `learning.agentic-rl`、`learning.marl` |
| `marl-llm-collab-2025` | 2508.04652 | LLM Collaboration With Multi-Agent Reinforcement Learning（2025-08-06，arXiv） | 预印本（摘要核对） | `learning.agentic-rl`、`learning.marl` |
| `sica-2025` | 2504.15228 | A Self-Improving Coding Agent（2025-04-21，arXiv） | 预印本 | `evolve.self-modifying` |
| `seal-2025` | 2506.10943 | Self-Adapting Language Models（2025-06-12，arXiv） | 预印本 | `evolve.self-modifying`、`evolve.risks` |
| `alphaevolve-2025` | 2506.13131 | AlphaEvolve: A coding agent for scientific and algorithmic discovery（2025-06-16，arXiv） | 预印本 | `evolve.self-modifying`、`evolve.open-ended` |
| `self-evolving-survey-2025` | 2508.07407 | A Comprehensive Survey of Self-Evolving AI Agents（2025-08-10，arXiv） | 预印本综述 | `evolve.*` |
| `agentharm-2024` | 2410.09024 | AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents（2024-10-11，ICLR 2025） | 同行评议 | `emergence.risks`、`safety-control` |
| `secret-collusion-2024` | 2402.07510 | Secret Collusion among AI Agents: Multi-Agent Deception via Steganography（2024-02-12，arXiv） | 预印本 | `emergence.risks`、`safety-control` |
| `agentsociety-2025` | 2502.08691 | AgentSociety: Large-Scale Simulation of LLM-Driven Generative Agents…（2025-02-12，arXiv） | 预印本 | `emergence.social-sim`、`collective` |
| `social-conventions-2024` | 2410.08948 | Emergent social conventions and collective bias in LLM populations（2024-10-11，arXiv） | 预印本 | `emergence.collective` |
| `battleagentbench-2024` | 2408.15971 | BattleAgentBench: A Benchmark for Evaluating Cooperation and Competition Capabilities of LMs in Multi-Agent Systems（2024-08-28，arXiv） | 预印本 | `eval.task-suites` |
| `hal-2025` | 2510.11977 | Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation（2025-10-13，arXiv） | 预印本 | `eval.cost-stat`、`eval.process-metrics` |
| `agentscope-1-0-2025` | 2508.16279 | AgentScope 1.0: A Developer-Centric Framework for Building Agentic Applications（2025-08-22，arXiv） | 预印本 | `frameworks.role-platforms`、`topology.decentralized` |
| `agui-docs` | https://docs.ag-ui.com/ | AG-UI Overview: Agent User Interaction Protocol（2025，官方文档） | 官方文档 | `protocols.ecosystem`、`message-model` |
| `acp-docs` | https://github.com/i-am-bee/acp | Agent Communication Protocol (ACP)（2025，官方仓库） | 官方文档 | `protocols.ecosystem`、`a2a-mcp` |
| `anp-docs` | https://agentnetworkprotocol.com/ | Agent Network Protocol (ANP)（2025，官方站点） | 官方文档 | `protocols.ecosystem`、`a2a-mcp` |
| `ms-agent-framework-docs` | Microsoft Learn URL | Microsoft Agent Framework Overview（2025，官方文档） | 官方文档 | `frameworks.comparison`、`frameworks.role-platforms` |
| `google-adk-docs` | https://google.github.io/adk-docs/ | Agent Development Kit (ADK)（2025，官方文档） | 官方文档 | `frameworks.comparison`、`frameworks.role-platforms` |
| `anthropic-agentic-misalignment-2025` | https://www.anthropic.com/research/agentic-misalignment | Agentic misalignment: LLMs as insider threats（2025-06-20，Anthropic Research） | 一手研究报告 | `emergence.risks`、`safety-control` |

- 已复用（`sources.json` 已有、未重复入 spec）：`agent-lightning-2025`（2508.03680）、`agentic-rl-survey-2025`（2509.02547，TMLR）、`absolute-zero-2025`（2505.03335）、`awm-2024`（2409.07429，ICML 2025）、`anthropic-multiagent`、`cognition-multiagents`、`openai-agents-sdk`、`trail-2025`（2505.08638）。
- 已核对但本次未纳入 spec（控制数量与主题聚焦）：Gödel Agent（2410.04444，ACL 2025）、AgentGym（2406.04151）、WorkArena（2403.07718）、WorkArena++（2407.05291）、Mixture-of-Agents（2406.04692）、More Agents Is All You Need（2402.05120，TMLR）、Chain of Agents（2406.02818）；`2411.10109` 现题名已改为 “AI Simulations Grounded in Rich Self-Reports Increase Accuracy and Reduce Distortion”，若引用需按新题名并核对版本。
- 未核验 / 未纳入：CollaborationBench、Cost-of-Pass（arXiv HTML 检索无对应条目，标记待核验）；A2A 治理与版本变更细节、AG-UI 具体事件类型需在正文写作时据官方页面复核。
