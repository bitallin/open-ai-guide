# 写作简报 · 规划、协商与冲突解决

- 主题 ID：`agt.multi.coordination`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/coordination.md`
- 单元目录：`src/content/handbook/agents/multi/coordination/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.planning, agt.multi.topology
- 相关主题：agt.found.decision, agt.multi.failure
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题关注多 Agent 如何把总目标落到具体分工：合同网协议通过招标投标分配任务，协商与承诺协议协调资源与依赖，冲突检测处理并行修改与目标分歧，投票、裁决与共识机制在无唯一真值时汇总意见。核心张力是自治性与全局一致性。

## 本模块知识单元（按顺序写独立文件）

### 1. 任务分配：Contract Net 与能力匹配（`agt.multi.coordination.task-allocation`）
- 文件：`src/content/handbook/agents/multi/coordination/task-allocation.md`
- order：1
- 摘要：合同网协议由发起者广播任务公告，候选者按能力与负载投标，发起者评标并授予合同，中标者执行后回报结果；在 LLM 多 Agent 中可演化为基于能力卡、成本与置信度的任务匹配，并支持再分配与失败重招标。
- 必须覆盖的要点：
  - 公告、投标、中标、回报四阶段构成任务分配的经典握手
  - 投标可包含能力匹配度、预计成本、历史成功率与当前负载
  - 任务粒度需足够小以便重分配，又足够大以减少协商轮次
  - 中标者失败后的超时检测与再招标防止任务永久搁置
  - 能力路由与 handoff 是 Contract Net 的现代变体
- 绑定来源 ID：contract-net-1980、guo-survey、openai-agents-sdk、multiagent-collab-survey-2025

### 2. 协商、承诺与共享计划（`agt.multi.coordination.negotiation`）
- 文件：`src/content/handbook/agents/multi/coordination/negotiation.md`
- order：2
- 摘要：Agent 需要就谁做什么、何时做、依赖什么达成承诺，并在计划变化时重新协商；共享计划把任务、依赖和资源约束显式化，使冲突能在执行前被发现。协商的核心是让局部目标与预算、时限和全局约束对齐，而非无限对话。
- 必须覆盖的要点：
  - 承诺记录任务负责人、截止时间与前置条件，作为重规划依据
  - 共享计划显式表达任务依赖图，支持并行执行与关键路径判断
  - 资源竞争通过预算、优先级或时间窗协商，避免同时占用同一配额
  - 失败或环境变化触发局部重新协商，而非整盘推倒重来
  - 协作机制分类与对话协商的终止/预算约束
- 绑定来源 ID：guo-survey、a2a-spec、multiagent-collab-survey-2025

### 3. 冲突检测与解决机制（`agt.multi.coordination.conflict-resolution`）
- 文件：`src/content/handbook/agents/multi/coordination/conflict-resolution.md`
- order：3
- 摘要：多个 Agent 可能同时编辑文件、争用工具或提出互斥计划；解决手段包括乐观并发与版本校验、锁与租约、冲突时回退重试、引入仲裁者裁决，以及把无法自动解决的冲突升级给人类。关键是让冲突显式暴露而不是被静默覆盖。
- 必须覆盖的要点：
  - 版本号或内容哈希在写入前校验，发现并发修改则合并或拒绝
  - 共享资源用租约与 fencing 避免过期持有者继续写入
  - 目标冲突由更高层仲裁者依据优先级或验收标准裁决
  - 无法自动裁决或高风险决策保留人工介入与审批通道
  - 框架级共享状态、检查点与 handoff 状态交接带来的冲突面
- 绑定来源 ID：kleppmann-locking、why-multi-fail、langgraph-docs、openai-agents-sdk

### 4. 投票、辩论裁决与共识边界（`agt.multi.coordination.consensus`）
- 文件：`src/content/handbook/agents/multi/coordination/consensus.md`
- order：4
- 摘要：在无单一真值时，多 Agent 可用多数投票、排序聚合、辩论后裁决或 LLM 裁判汇总答案；但投票假设错误相互独立，而 LLM 之间常共享训练偏差。共识机制提高稳定性的同时可能抹平少数正确意见，需要保留异议与验证证据。
- 必须覆盖的要点：
  - 多数投票简单但受相关错误影响，独立采样与异构模型可增加多样性
  - 辩论后的裁判综合论证而非仅计票，可保留理由与证据链
  - 记录少数意见与置信度，避免共识掩盖单个 Agent 的正确警示
  - 存在可验证答案时优先用外部验证器，而不是靠投票决定事实
  - 投票/辩论收益需与等预算独立采样比较，考虑同源错误相关性
- 绑定来源 ID：multiagent-debate、why-multi-fail、multiagent-collab-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `contract-net-1980` · paper · 1980 · The Contract Net Protocol: High-Level Communication and Control in a Distributed Problem Solver — Reid G. Smith；经典论文；招标-投标-中标式任务分配 https://doi.org/10.1109/TC.1980.1675516
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview

单元绑定来源：
- `a2a-spec` · standard · 2025 · Agent2Agent (A2A) Protocol Specification — A2A Project Contributors；开放协议规范；Agent Card、任务生命周期与流式交互 https://a2a-protocol.org/latest/specification/
- `contract-net-1980` · paper · 1980 · The Contract Net Protocol: High-Level Communication and Control in a Distributed Problem Solver — Reid G. Smith；经典论文；招标-投标-中标式任务分配 https://doi.org/10.1109/TC.1980.1675516
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `kleppmann-locking` · blog · 2016 · How to do distributed locking — Martin Kleppmann；工程博客（一手）；fencing token 与 Redlock 批评 https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `multiagent-collab-survey-2025` · paper · 2025 · Multi-Agent Collaboration Mechanisms: A Survey of LLMs — Khanh-Tung Tran, Dung Dao, Minh-Duong Nguyen et al.；预印本综述；从参与者、类型、机制、结构、策略等维度梳理 LLM 多 Agent 协作 https://arxiv.org/abs/2501.06322v1
- `multiagent-debate` · paper · 2023 · Improving Factuality and Reasoning in Language Models through Multiagent Debate — Yilun Du, Shuang Li, Antonio Torralba et al.；同行评议；多智能体多轮辩论提升事实性与推理 https://arxiv.org/abs/2305.14325
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「理论基础」：理论基础来自分布式问题求解与多智能体系统：合同网协议描述招标-投标-中标式任务分配，黑板模型共享部分解，通信复杂度刻画协调开销，CTDE 与参数共享为协作学习提供方法，投票与辩论则被用于在无唯一真值时汇总判断。（局限：经典假设（理性代理、明确效用、近独立错误）在 LLM 身上往往不成立，理论需重新校准。）
- 阶段「早期方法」：AutoGen、CAMEL、ChatDev 与 MetaGPT 等工作把多 Agent 变成可编程范式：通过角色提示、群聊管理器和阶段化对话模拟软件开发等流程，展示了分工与产物交接的可行性，也推动了框架和开发者社区的快速扩张。（局限：控制流隐式、成本随轮数膨胀，系统容易陷入客套循环或偏离目标，给调试和复现带来困难。）
- 阶段「技术突破」：应对方式是显式协议与可验证结构：A2A 为 Agent 间任务委托提供标准消息与任务生命周期，MCP 统一工具接入；LangGraph 等状态图持久化协作流程；验证器、仲裁者和辩论机制被嵌入交接点；Agent-as-a-Judge、MultiAgentBench 与过程指标让评估从单看终态转向轨迹诊断。（局限：验证器与裁判也会出错，协议和评估尚未覆盖开放环境与跨组织信任问题。）
- 阶段「方法分化」：实践分化为几条路线：中心化或层级式编排以可控性和可审计性为优先；去中心化、辩论和角色扮演社会强调多样性与自组织；另一条路线主张先扩展单 Agent 的上下文、工具和搜索，仅在可并行或可验证的子任务上才引入多 Agent。（局限：路线选择缺乏统一决策准则，不同框架与提示设计使实证结果难以横向比较。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · 多 Agent 协作应用
- Agent Harness 工程师（`agent-harness`）：进阶 · 多 Agent 编排与故障

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
