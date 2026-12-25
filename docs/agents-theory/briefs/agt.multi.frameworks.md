# 写作简报 · 多 Agent 框架

- 主题 ID：`agt.multi.frameworks`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/frameworks.md`
- 单元目录：`src/content/handbook/agents/multi/frameworks/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.multi.topology, agt.multi.protocols
- 相关主题：agt.harness.patterns, agt.multi.eval
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题比较多 Agent 开发框架：AutoGen、CAMEL 以对话驱动协调，LangGraph、MetaGPT 以状态图和标准流程约束协作，CrewAI、ChatDev、AgentScope 提供角色团队与消息平台抽象；评价需关注状态管理、可观测性、容错与协作收益是否真实。

## 本模块知识单元（按顺序写独立文件）

### 1. 对话式协调：AutoGen 与 CAMEL（`agt.multi.frameworks.conversational`）
- 文件：`src/content/handbook/agents/multi/frameworks/conversational.md`
- order：1
- 摘要：AutoGen 把 Agent 抽象为可对话对象，通过群聊管理器选择下一位发言者，并可挂接代码执行器；CAMEL 用角色扮演与 inception prompting 让两个 Agent 自主完成任务。对话式框架上手快，但控制流隐式、token 消耗高且容易产生循环。
- 必须覆盖的要点：
  - AutoGen 的 conversable agent、group chat 与 code executor 构成核心抽象
  - 群聊发言者选择策略决定协作质量，轮询、自动选择与人工介入均可用
  - CAMEL 通过角色描述与任务细化减少双方偏离目标
  - 隐式对话控制流难以预测，需要最大轮次、预算与终止条件
  - OpenAI Agents SDK 的 handoffs/guardrails/tracing 与 AutoGen 群聊的演进
- 绑定来源 ID：autogen-paper、autogen-docs、openai-agents-sdk

### 2. 图与 SOP：LangGraph 与 MetaGPT（`agt.multi.frameworks.graph-sop`）
- 文件：`src/content/handbook/agents/multi/frameworks/graph-sop.md`
- order：2
- 摘要：LangGraph 用节点、边和共享状态定义显式工作流，支持条件分支、检查点与人工介入；MetaGPT 把软件公司流程编码为角色与标准作业程序，用共享消息池传递结构化产物。两者用显式结构换取可预测性，但需要预先设计流程，适应性受限。
- 必须覆盖的要点：
  - LangGraph 的状态图把 Agent 调用、工具与分支编排成可恢复执行图
  - 检查点与人工介入节点使长时任务可暂停、调试与重放
  - MetaGPT 将需求、设计、编码、测试绑定到角色与文档交接
  - SOP 降低自由发挥带来的漂移，却可能无法处理流程外任务
  - LangGraph 的 supervisor/swarm 概念与持久化检查点
- 绑定来源 ID：langgraph-docs、metagpt-paper、openai-agents-sdk

### 3. 角色团队与平台：CrewAI、ChatDev 与 AgentScope（`agt.multi.frameworks.role-platforms`）
- 文件：`src/content/handbook/agents/multi/frameworks/role-platforms.md`
- order：3
- 摘要：CrewAI 以 Crew、Agent、Task 和流程抽象组织角色团队，适合业务流程式协作；ChatDev 以多阶段角色对话模拟软件开发；AgentScope 提供消息传递、并行执行与容错机制，偏向研究型多 Agent 平台。三者面向的开发体验与可靠性侧重不同。
- 必须覆盖的要点：
  - CrewAI 用角色、目标、背景故事和任务描述定义团队成员与流程
  - ChatDev 的瀑布阶段与角色对话展示端到端软件生成流程
  - AgentScope 提供消息系统、分布式执行与容错，支撑研究与原型实验
  - 平台抽象越高层，越需要检查其事件日志、错误处理与调试能力
  - AgentScope 1.0 与 Google ADK 的开发者体验/部署抽象
- 绑定来源 ID：crewai-docs、agentscope-paper、agentscope-1-0-2025、google-adk-docs

### 4. 框架抽象比较与选型边界（`agt.multi.frameworks.comparison`）
- 文件：`src/content/handbook/agents/multi/frameworks/comparison.md`
- order：4
- 摘要：选择框架实际上是在选择协调模型：对话式灵活但难控，图式可验证但需设计，角色团队贴近业务流程，平台型方便实验。应比较状态持久化、工具与协议接入、沙箱、可观测性和测试支持；社区宣传的多 Agent 性能优势需要与单 Agent 基线对齐计算量后再判断。
- 必须覆盖的要点：
  - 抽象层级分为 Agent 原语、状态图、角色团队与运行平台四类
  - 评估框架需看检查点、重试、可观测性、沙箱与人工介入能力
  - 不同框架的默认提示与流程差异大，跨框架基准结果不可直接比较
  - 框架不弥补协调设计缺陷，协作失败往往来自流程与验证而非 API
  - 2025–2026 框架整合（Microsoft Agent Framework 合并 AutoGen 与 Semantic Kernel）、OpenAI Agents SDK 与 ADK 生态
- 绑定来源 ID：why-multi-fail、anthropic-agents-2024、ms-agent-framework-docs、google-adk-docs、openai-agents-sdk、cognition-multiagents

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `autogen-paper` · paper · 2023 · AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation — Qingyun Wu, Gagan Bansal, Jieyu Zhang et al.；预印本；可对话 Agent 与群聊编排 https://arxiv.org/abs/2308.08155
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `agentbench` · paper · 2023 · AgentBench: Evaluating LLMs as Agents — Xiao Liu, Hao Yu, Hanchen Zhang, et al.；同行评议；多环境 Agent 评测 https://arxiv.org/abs/2308.03688
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `agentscope-1-0-2025` · paper · 2025 · AgentScope 1.0: A Developer-Centric Framework for Building Agentic Applications — Dawei Gao, Zitao Li, Yuexiang Xie et al.；预印本；面向开发者的 Agent 应用框架 AgentScope 1.0，涵盖多 Agent 与部署抽象 https://arxiv.org/abs/2508.16279v1
- `google-adk-docs` · docs · 2025 · Agent Development Kit (ADK) — Google；官方文档；Google 开源的多 Agent 开发套件（Agent、图工作流与部署） https://google.github.io/adk-docs/
- `ms-agent-framework-docs` · docs · 2025 · Microsoft Agent Framework Overview — Microsoft；官方文档；合并 AutoGen 与 Semantic Kernel 能力、支持多 Agent 工作流的框架（.NET/Python/Go） https://learn.microsoft.com/en-us/agent-framework/overview/agent-framework-overview
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents

单元绑定来源：
- `agentscope-1-0-2025` · paper · 2025 · AgentScope 1.0: A Developer-Centric Framework for Building Agentic Applications — Dawei Gao, Zitao Li, Yuexiang Xie et al.；预印本；面向开发者的 Agent 应用框架 AgentScope 1.0，涵盖多 Agent 与部署抽象 https://arxiv.org/abs/2508.16279v1
- `agentscope-paper` · paper · 2024 · AgentScope: A Flexible yet Robust Multi-Agent Platform — Dawei Gao, Zitao Li, Xuchen Pan et al.；预印本；消息传递平台与容错设计 https://arxiv.org/abs/2402.14034
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `autogen-paper` · paper · 2023 · AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation — Qingyun Wu, Gagan Bansal, Jieyu Zhang et al.；预印本；可对话 Agent 与群聊编排 https://arxiv.org/abs/2308.08155
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `crewai-docs` · docs · 2026 · CrewAI Documentation — CrewAI；官方文档；Crew、Agent、Task 与流程抽象 https://docs.crewai.com/
- `google-adk-docs` · docs · 2025 · Agent Development Kit (ADK) — Google；官方文档；Google 开源的多 Agent 开发套件（Agent、图工作流与部署） https://google.github.io/adk-docs/
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `metagpt-paper` · paper · 2023 · MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework — Sirui Hong, Mingchen Zhuge, Jiaqi Chen et al.；同行评议；SOP 与角色化软件开发流程 https://arxiv.org/abs/2308.00352
- `ms-agent-framework-docs` · docs · 2025 · Microsoft Agent Framework Overview — Microsoft；官方文档；合并 AutoGen 与 Semantic Kernel 能力、支持多 Agent 工作流的框架（.NET/Python/Go） https://learn.microsoft.com/en-us/agent-framework/overview/agent-framework-overview
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「问题背景」：单 Agent 在长上下文、多技能任务中会受上下文长度、工具数量与串行推理的限制；研究者借鉴分布式人工智能与组织分工，设想让多个专长不同的 LLM 分别规划、执行与检查，以并行和冗余提升复杂任务表现，早期多智能体系统和角色扮演实验由此出现。（局限：多 Agent 需要额外通信、协调与资源，早期工作多为演示，缺少与单 Agent 的公平比较。）
- 阶段「早期方法」：AutoGen、CAMEL、ChatDev 与 MetaGPT 等工作把多 Agent 变成可编程范式：通过角色提示、群聊管理器和阶段化对话模拟软件开发等流程，展示了分工与产物交接的可行性，也推动了框架和开发者社区的快速扩张。（局限：控制流隐式、成本随轮数膨胀，系统容易陷入客套循环或偏离目标，给调试和复现带来困难。）
- 阶段「核心瓶颈」：规模化尝试暴露了多 Agent 的结构性问题：每个 Agent 重复读取对话历史导致 token 开销激增，上游错误沿交接链放大，Agent 互相等待或反复委派，且缺少过程指标就无法判断收益来自协作还是更多计算；MAST 等失败研究发现大量系统失败源于规格、协作失调和验证缺失。（局限：盲目增加 Agent 数量和对话轮次收益递减甚至为负，现有框架缺少内建验证与预算约束。）
- 阶段「方法分化」：实践分化为几条路线：中心化或层级式编排以可控性和可审计性为优先；去中心化、辩论和角色扮演社会强调多样性与自组织；另一条路线主张先扩展单 Agent 的上下文、工具和搜索，仅在可并行或可验证的子任务上才引入多 Agent。（局限：路线选择缺乏统一决策准则，不同框架与提示设计使实证结果难以横向比较。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · 多 Agent 协作应用
- Agent Infra 工程师（`agent-infra`）：进阶 · 多 Agent 平台化

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
