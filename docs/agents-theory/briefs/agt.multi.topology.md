# 写作简报 · 协作拓扑与角色分工

- 主题 ID：`agt.multi.topology`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/topology.md`
- 单元目录：`src/content/handbook/agents/multi/topology/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.llm, agt.found.planning
- 相关主题：agt.harness.patterns, agt.multi.coordination
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题比较多 Agent 的组织形态：中心化 orchestrator 调度 worker，层级式组织按角色与 SOP 逐级委派，去中心化网络让对等 Agent 自行通信，辩论与专家小组则用并行冗余换取质量。核心问题是分工带来的收益何时超过协调成本，以及角色边界如何定义。

## 本模块知识单元（按顺序写独立文件）

### 1. 中心化编排：Orchestrator 与 Worker（`agt.multi.topology.centralized`）
- 文件：`src/content/handbook/agents/multi/topology/centralized.md`
- order：1
- 摘要：中心化拓扑由 supervisor 负责拆解目标、分派子任务、收集结果并决定下一步，worker 只处理各自任务；它避免所有 Agent 两两通信，状态集中易调试，但调度者成为瓶颈与单点，且其上下文需要容纳所有子任务的关键信息。
- 必须覆盖的要点：
  - supervisor 持有全局计划与子任务契约，worker 仅接收必要上下文
  - 星型拓扑把通信限制在中心与成员之间，降低消息轮次与 token 开销
  - 中心节点故障导致整体停滞，需要检查点与可替换的调度者
  - 适合可并行、子任务边界清晰的场景，串行依赖强时收益有限
  - orchestrator-worker 的工程证据与 token 成本（Anthropic 多 Agent 研究系统）、Magentic-One 的任务台账式编排
- 绑定来源 ID：anthropic-agents-2024、autogen-paper、anthropic-multiagent、magentic-one-2024、cognition-multiagents

### 2. 层级式组织与角色专精（`agt.multi.topology.hierarchical`）
- 文件：`src/content/handbook/agents/multi/topology/hierarchical.md`
- order：2
- 摘要：层级拓扑在中心化基础上引入多级管理者与专精角色，如产品经理、架构师、工程师与测试；MetaGPT 用标准作业程序把角色绑定到文档与阶段产物，使协作可预测。层级越深，交付延迟、信息失真与上下文裁剪损失越大。
- 必须覆盖的要点：
  - 角色由输入输出契约、可用工具与验收标准定义，而不只是一句人设提示
  - SOP 规定阶段顺序与交接文档，减少自由对话的随意性
  - 跨层委派需传递目标、约束与验收条件，避免意图逐层丢失
  - 作用类似软件组织的职责分离，但人工流程成本被转成延迟与 token
  - 2025 协作机制综述对层级与角色结构的分类
- 绑定来源 ID：metagpt-paper、guo-survey、multiagent-collab-survey-2025

### 3. 去中心化、点对点与角色扮演社会（`agt.multi.topology.decentralized`）
- 文件：`src/content/handbook/agents/multi/topology/decentralized.md`
- order：3
- 摘要：去中心化拓扑没有全局调度者，Agent 通过对等消息或共享环境互动；CAMEL 用 inception prompting 让 assistant 与 user 两种角色自主推进任务，ChatDev 则以多阶段角色对话模拟软件公司。这类系统灵活但容易失去目标约束与终止条件。
- 必须覆盖的要点：
  - 点对点通信与本地决策降低中心瓶颈，却增加消息风暴与状态不一致
  - CAMEL 的角色扮演依赖初始任务细化，避免双方对话偏离或陷入客套循环
  - ChatDev 以阶段划分与角色交接控制流程，本质是脚本化的分布式对话
  - 缺少全局观察者时，需要终止判定、预算上限与事后轨迹审计
  - 角色扮演社会不等于去中心化；2024–2026 的对等协作实践仍稀缺，需明确界定
- 绑定来源 ID：camel-paper、chatdev-paper、multiagent-collab-survey-2025、agentscope-1-0-2025

### 4. 辩论、专家小组与并行冗余（`agt.multi.topology.debate-panel`）
- 文件：`src/content/handbook/agents/multi/topology/debate-panel.md`
- order：4
- 摘要：辩论拓扑让多个 Agent 对同一问题独立作答并多轮互评，最终由裁决者汇总；专家小组则让不同角色从不同视角并行给出方案。该方法利用分歧暴露错误，但成本随轮数与人数增长，且同源模型的错误可能高度相关，未必能被辩论纠正。
- 必须覆盖的要点：
  - 独立首轮生成保证观点多样，后续轮次互相阅读并修正答案
  - 多轮辩论在事实性和数学推理上可提升准确率，但收益随轮数递减
  - 同模型不同提示的 Agent 存在相关错误，冗余不等于独立验证
  - 裁决者需有明确规则或验证器，否则分歧可能被自信的错误答案主导
  - 同源错误相关性与冗余 vs 等预算采样的争议
- 绑定来源 ID：multiagent-debate、guo-survey、multiagent-collab-survey-2025、cognition-multiagents

### 5. 群聊、交接与蜂群式协作（`agt.multi.topology.group`）
- 文件：`src/content/handbook/agents/multi/topology/group.md`
- order：5
- 摘要：除中心化、层级与辩论外，主流框架还提供群聊、交接与蜂群式拓扑：AutoGen 群聊管理器按策略选择下一位发言者，OpenAI Agents SDK 用 handoffs 在 Agent 间转移控制权，LangGraph 以 supervisor/swarm 等模式编排多 Agent。它们的共同难题是控制权转移时的上下文与状态传递、发言者选择、终止条件与成本。
- 必须覆盖的要点：
  - 群聊由 manager 按轮询、自动选择或人工策略决定下一位发言者，灵活但控制流隐式、易循环
  - handoff 把任务连同对话状态转交另一个 Agent，适合分诊与专家路由，但上下文一致性依赖共享状态
  - 蜂群式对等交接没有中心调度者，需要显式终止条件、交接深度上限与预算
  - 拓扑比较应看控制权归属、状态共享方式、可观测性与失败恢复，而非 Agent 数量
  - 群聊/交接的收益需与等预算单 Agent 及 supervisor 基线比较，否则难以区分协作与更多调用
- 绑定来源 ID：openai-agents-sdk、autogen-docs、langgraph-docs、multiagent-collab-survey-2025、cognition-multiagents

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `metagpt-paper` · paper · 2023 · MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework — Sirui Hong, Mingchen Zhuge, Jiaqi Chen et al.；同行评议；SOP 与角色化软件开发流程 https://arxiv.org/abs/2308.00352
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `magentic-one-2024` · paper · 2024 · Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks — Adam Fourney, Gagan Bansal, Hussein Mozannar et al.；预印本；通用多 Agent 系统，orchestrator 借助任务台账与进度追踪协调专精 Agent https://arxiv.org/abs/2411.04468v1
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1
- `agentscope-1-0-2025` · paper · 2025 · AgentScope 1.0: A Developer-Centric Framework for Building Agentic Applications — Dawei Gao, Zitao Li, Yuexiang Xie et al.；预印本；面向开发者的 Agent 应用框架 AgentScope 1.0，涵盖多 Agent 与部署抽象 https://arxiv.org/abs/2508.16279v1
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview

单元绑定来源：
- `agentscope-1-0-2025` · paper · 2025 · AgentScope 1.0: A Developer-Centric Framework for Building Agentic Applications — Dawei Gao, Zitao Li, Yuexiang Xie et al.；预印本；面向开发者的 Agent 应用框架 AgentScope 1.0，涵盖多 Agent 与部署抽象 https://arxiv.org/abs/2508.16279v1
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `autogen-paper` · paper · 2023 · AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation — Qingyun Wu, Gagan Bansal, Jieyu Zhang et al.；预印本；可对话 Agent 与群聊编排 https://arxiv.org/abs/2308.08155
- `camel-paper` · paper · 2023 · CAMEL: Communicative Agents for "Mind" Exploration of Large Language Model Society — Guohao Li, Hasan Abed Al Kader Hammoud, Hani Itani et al.；同行评议；角色扮演式对话与 inception prompting https://arxiv.org/abs/2303.17760
- `chatdev-paper` · paper · 2023 · ChatDev: Communicative Agents for Software Development — Chen Qian, Wei Liu, Hongzhang Liu et al.；同行评议；多角色瀑布式软件开发流程 https://arxiv.org/abs/2307.07924
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `magentic-one-2024` · paper · 2024 · Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks — Adam Fourney, Gagan Bansal, Hussein Mozannar et al.；预印本；通用多 Agent 系统，orchestrator 借助任务台账与进度追踪协调专精 Agent https://arxiv.org/abs/2411.04468v1
- `metagpt-paper` · paper · 2023 · MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework — Sirui Hong, Mingchen Zhuge, Jiaqi Chen et al.；同行评议；SOP 与角色化软件开发流程 https://arxiv.org/abs/2308.00352
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1
- `multiagent-debate` · paper · 2023 · Improving Factuality and Reasoning in Language Models through Multiagent Debate — Yilun Du, Shuang Li, Antonio Torralba et al.；同行评议；多智能体多轮辩论提升事实性与推理 https://arxiv.org/abs/2305.14325
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/

## 技术演进上下文

- 阶段「问题背景」：单 Agent 在长上下文、多技能任务中会受上下文长度、工具数量与串行推理的限制；研究者借鉴分布式人工智能与组织分工，设想让多个专长不同的 LLM 分别规划、执行与检查，以并行和冗余提升复杂任务表现，早期多智能体系统和角色扮演实验由此出现。（局限：多 Agent 需要额外通信、协调与资源，早期工作多为演示，缺少与单 Agent 的公平比较。）
- 阶段「早期方法」：AutoGen、CAMEL、ChatDev 与 MetaGPT 等工作把多 Agent 变成可编程范式：通过角色提示、群聊管理器和阶段化对话模拟软件开发等流程，展示了分工与产物交接的可行性，也推动了框架和开发者社区的快速扩张。（局限：控制流隐式、成本随轮数膨胀，系统容易陷入客套循环或偏离目标，给调试和复现带来困难。）
- 阶段「方法分化」：实践分化为几条路线：中心化或层级式编排以可控性和可审计性为优先；去中心化、辩论和角色扮演社会强调多样性与自组织；另一条路线主张先扩展单 Agent 的上下文、工具和搜索，仅在可并行或可验证的子任务上才引入多 Agent。（局限：路线选择缺乏统一决策准则，不同框架与提示设计使实证结果难以横向比较。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · 多 Agent 协作应用
- Agent Harness 工程师（`agent-harness`）：进阶 · 多 Agent 编排与故障
- Agent Infra 工程师（`agent-infra`）：进阶 · 多 Agent 平台化

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
