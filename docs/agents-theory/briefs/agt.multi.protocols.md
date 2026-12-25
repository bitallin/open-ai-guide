# 写作简报 · 多 Agent 通信与协议

- 主题 ID：`agt.multi.protocols`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/protocols.md`
- 单元目录：`src/content/handbook/agents/multi/protocols/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.protocols, agt.harness.loop
- 相关主题：agt.infra.tools, agt.found.llm
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论多个智能体之间如何交换任务、状态与工件：结构化消息模型与相关标识，A2A 的 Agent Card 与任务生命周期如何与 MCP 的工具接入分工，消息总线和共享黑板如何解耦参与者，以及可靠投递、能力协商与互操作所需的语义约定。

## 本模块知识单元（按顺序写独立文件）

### 1. 消息模型与结构化格式（`agt.multi.protocols.message-model`）
- 文件：`src/content/handbook/agents/multi/protocols/message-model.md`
- order：1
- 摘要：多 Agent 消息通常包含消息 ID、发送者与接收者、会话或任务 ID、角色、内容部件与元数据；A2A 以 Parts 区分文本、文件与结构化数据，并携带 task/context 关联。结构化的信封与相关 ID 使并行对话可追踪、可去重、可重放。
- 必须覆盖的要点：
  - 信封字段至少包含消息 ID、会话/任务 ID、发送者、接收者与时间戳
  - A2A 的 Part 支持 text、file、data 三种内容，结构化数据避免脆弱的自然语言解析
  - correlation 与 causation 标识用于把子任务消息串回父请求和触发消息
  - schema 版本与扩展字段让协议升级时旧客户端能优雅降级
  - 事件流协议（AG-UI）与结构化信封的关系；消息模型需支持流式事件与任务关联
- 绑定来源 ID：a2a-spec、mcp-spec、agui-docs、agent-protocols-survey-2025

### 2. A2A 与 MCP：Agent 互操作的分工（`agt.multi.protocols.a2a-mcp`）
- 文件：`src/content/handbook/agents/multi/protocols/a2a-mcp.md`
- order：2
- 摘要：MCP 解决 Agent 到工具/数据源的接入，A2A 解决 Agent 到 Agent 的发现与任务委托：前者暴露 tools 与 resources，后者通过 Agent Card 声明能力与技能，用 task 生命周期追踪提交、工作中、完成或失败，并支持流式事件与产物交换。
- 必须覆盖的要点：
  - MCP 以 tools/resources/prompts 为中心，连接模型与外部能力而非对等智能体
  - A2A Agent Card 描述身份、能力、端点与认证要求，支持客户端发现远程 Agent
  - A2A task 有明确生命周期状态，消息与产物（artifact）围绕任务组织
  - 两者可组合：Agent 用 A2A 委派任务，再用 MCP 访问各自内部工具
  - 2025 协议综述比较 A2A/MCP 分工与治理边界；ACP/ANP 作为并行路线出现
- 绑定来源 ID：a2a-spec、mcp-spec、agent-interop-survey-2025、agent-protocols-survey-2025、acp-docs、anp-docs

### 3. 消息总线与共享黑板（`agt.multi.protocols.bus-blackboard`）
- 文件：`src/content/handbook/agents/multi/protocols/bus-blackboard.md`
- order：3
- 摘要：总线模式以主题或队列解耦生产者与消费者，适合事件通知与任务分发；黑板模式让多个 Agent 读写同一共享状态，由控制组件决定何时激活哪个 Agent。两者都需处理消息顺序、并发写冲突、背压与状态清理，否则共享介质会变成冲突源。
- 必须覆盖的要点：
  - 发布/订阅按主题广播，点对点队列竞争消费，语义不同需按场景选择
  - 黑板共享结构化状态加锁或版本号，避免多个 Agent 同时覆盖同一字段
  - 消息分区键决定同一会话内的顺序保证，跨分区不保证全序
  - 消费速率落后时用背压、丢弃策略或死信队列防止无限堆积
  - 通信冗余与消息剪枝（AgentPrune）；框架中的共享状态/交接状态
- 绑定来源 ID：guo-survey、agentprune-2024、multiagent-collab-survey-2025

### 4. 投递语义、能力协商与互操作（`agt.multi.protocols.interoperability`）
- 文件：`src/content/handbook/agents/multi/protocols/interoperability.md`
- order：4
- 摘要：跨组织或跨进程的 Agent 通信需明确至少一次投递、幂等键、确认与重试，以及超时后如何查询任务状态；连接前协商协议版本、认证方式与支持的内容类型，确保双方对错误码与流式语义有一致理解，否则失败难以定位。
- 必须覆盖的要点：
  - 消息消费者以消息 ID 幂等去重，发送方在超时后查询而非盲目重发
  - 推送通知与轮询状态结合，长任务通过流式事件或回调报告进度
  - 认证与授权在协议层协商，双方交换各自可接受的身份与凭证类型
  - 结构化消息比自由文本更省 token，但需要严格 schema 校验与错误返回
  - 身份、授权与跨组织信任是各协议共同缺口
- 绑定来源 ID：a2a-spec、mcp-spec、agent-interop-survey-2025、agent-protocols-survey-2025

### 5. 协议生态：AG-UI、ACP 与 ANP（`agt.multi.protocols.ecosystem`）
- 文件：`src/content/handbook/agents/multi/protocols/ecosystem.md`
- order：5
- 摘要：Agent 协议正按交互层次分化：MCP 接入工具与数据，A2A 承担 Agent 间任务委托，AG-UI 承载 Agent 与用户/前端的事件流，ACP 与 ANP 则探索跨应用、跨网络的发现与通信。2025 年综述给出了分类、治理与安全比较，但协议并存、版本快速演进，单协议无法覆盖全部互操作需求。
- 必须覆盖的要点：
  - AG-UI 面向 Agent–用户/前端交互，以事件流同步消息、工具调用与状态
  - ACP 面向 Agent、应用与人类的开放通信，ANP 强调去中心化身份、发现与开放网络规范
  - 协议按层次分工：用户交互层、Agent 协作层、工具/数据层，避免用一个协议包办全部
  - 2025 综述按通信模式、发现机制与治理模型比较 MCP/ACP/A2A/ANP，并指出身份、授权与跨组织信任仍是缺口
  - 协议版本演进快，选型需核对规范版本、SDK 生态与网关/观测配套
- 绑定来源 ID：a2a-spec、mcp-spec、agent-interop-survey-2025、agent-protocols-survey-2025、agui-docs、acp-docs、anp-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `a2a-spec` · standard · 2025 · Agent2Agent (A2A) Protocol Specification — A2A Project Contributors；开放协议规范；Agent Card、任务生命周期与流式交互 https://a2a-protocol.org/latest/specification/
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `agui-docs` · docs · 2025 · AG-UI Overview: Agent User Interaction Protocol — CopilotKit；官方文档；连接 Agent 后端与用户/前端的交互事件流协议（AG-UI） https://docs.ag-ui.com/
- `agent-protocols-survey-2025` · paper · 2025 · A Survey of AI Agent Protocols — Yingxuan Yang, Huacan Chai, Yuanyi Song et al.；预印本综述；提出 Agent 协议分类并比较 A2A、MCP 等协议的治理与安全挑战 https://arxiv.org/abs/2504.16736v3
- `agent-interop-survey-2025` · paper · 2025 · A survey of agent interoperability protocols: Model Context Protocol (MCP), Agent Communication Protocol (ACP), Agent-to-Agent Protocol (A2A), and Agent Network Protocol (ANP) — Abul Ehtesham, Aditi Singh, Gaurav Kumar Gupta et al.；预印本综述；比较 MCP、ACP、A2A、ANP 四类 Agent 互操作协议的架构与适用场景 https://arxiv.org/abs/2505.02279v2
- `acp-docs` · docs · 2025 · Agent Communication Protocol (ACP) — IBM / BeeAI；官方仓库；面向 Agent、应用与人类的开放通信协议（ACP） https://github.com/i-am-bee/acp
- `anp-docs` · docs · 2025 · Agent Network Protocol (ANP) — Agent Network Protocol Contributors；官方站点；面向开放网络的 Agent 协议（去中心化身份、发现与通信规范） https://agentnetworkprotocol.com/
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1

单元绑定来源：
- `a2a-spec` · standard · 2025 · Agent2Agent (A2A) Protocol Specification — A2A Project Contributors；开放协议规范；Agent Card、任务生命周期与流式交互 https://a2a-protocol.org/latest/specification/
- `acp-docs` · docs · 2025 · Agent Communication Protocol (ACP) — IBM / BeeAI；官方仓库；面向 Agent、应用与人类的开放通信协议（ACP） https://github.com/i-am-bee/acp
- `agent-interop-survey-2025` · paper · 2025 · A survey of agent interoperability protocols: Model Context Protocol (MCP), Agent Communication Protocol (ACP), Agent-to-Agent Protocol (A2A), and Agent Network Protocol (ANP) — Abul Ehtesham, Aditi Singh, Gaurav Kumar Gupta et al.；预印本综述；比较 MCP、ACP、A2A、ANP 四类 Agent 互操作协议的架构与适用场景 https://arxiv.org/abs/2505.02279v2
- `agent-protocols-survey-2025` · paper · 2025 · A Survey of AI Agent Protocols — Yingxuan Yang, Huacan Chai, Yuanyi Song et al.；预印本综述；提出 Agent 协议分类并比较 A2A、MCP 等协议的治理与安全挑战 https://arxiv.org/abs/2504.16736v3
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1
- `agui-docs` · docs · 2025 · AG-UI Overview: Agent User Interaction Protocol — CopilotKit；官方文档；连接 Agent 后端与用户/前端的交互事件流协议（AG-UI） https://docs.ag-ui.com/
- `anp-docs` · docs · 2025 · Agent Network Protocol (ANP) — Agent Network Protocol Contributors；官方站点；面向开放网络的 Agent 协议（去中心化身份、发现与通信规范） https://agentnetworkprotocol.com/
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1

## 技术演进上下文

- 阶段「理论基础」：理论基础来自分布式问题求解与多智能体系统：合同网协议描述招标-投标-中标式任务分配，黑板模型共享部分解，通信复杂度刻画协调开销，CTDE 与参数共享为协作学习提供方法，投票与辩论则被用于在无唯一真值时汇总判断。（局限：经典假设（理性代理、明确效用、近独立错误）在 LLM 身上往往不成立，理论需重新校准。）
- 阶段「技术突破」：应对方式是显式协议与可验证结构：A2A 为 Agent 间任务委托提供标准消息与任务生命周期，MCP 统一工具接入；LangGraph 等状态图持久化协作流程；验证器、仲裁者和辩论机制被嵌入交接点；Agent-as-a-Judge、MultiAgentBench 与过程指标让评估从单看终态转向轨迹诊断。（局限：验证器与裁判也会出错，协议和评估尚未覆盖开放环境与跨组织信任问题。）
- 阶段「当前主流」：当前工程实践倾向把多 Agent 收敛为受控编排：由主代理拆分可并行子任务并委派给子代理，通过 MCP/A2A 接入工具与外部代理，以结构化工件和验收标准交接，设置预算、超时与终止条件，并用分布式追踪记录每一步；评估关注成本对齐与协作失败分类。（局限：多数生产收益仍来自并行和上下文隔离，而非真正的协商，长期状态与跨代理记忆仍难管理。）
- 阶段「前沿探索」：前沿研究转向多 Agent 学习与开放式进化：共享记忆与轨迹筛选用于积累经验，协作强化学习探索联合策略，Voyager 与达尔文 Gödel 机尝试自动课程、技能库和自修改代码，生成式智能体则用大群体模拟社会行为与规范形成。（局限：自生成数据和自修改代码带来奖励黑客、评估污染与安全可控性争议，结果难以独立复现。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · 多 Agent 协作应用
- Agent Harness 工程师（`agent-harness`）：进阶 · 多 Agent 编排与故障
- Agent Infra 工程师（`agent-infra`）：进阶 · 多 Agent 平台化

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
