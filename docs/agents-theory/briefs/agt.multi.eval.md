# 写作简报 · 多 Agent 评估

- 主题 ID：`agt.multi.eval`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/eval.md`
- 单元目录：`src/content/handbook/agents/multi/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.agent, agt.multi.failure
- 相关主题：ev.eval.judge, agt.multi.frameworks
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论如何衡量多 Agent 系统是否真的优于单 Agent：用协作与竞争任务、真实职场模拟等基准测终态结果，用里程碑、消息效率与失败分类等过程指标诊断协作，用 Agent-as-a-Judge 自动审查轨迹，并在相同计算与成本预算下比较并报告统计不确定性。

## 本模块知识单元（按顺序写独立文件）

### 1. 协作任务基准与终态评估（`agt.multi.eval.task-suites`）
- 文件：`src/content/handbook/agents/multi/eval/task-suites.md`
- order：1
- 摘要：多 Agent 评估需要可复现环境与明确成功标准：MultiAgentBench 覆盖协作与竞争场景并用里程碑衡量进展，TheAgentCompany 模拟真实职场软件任务，AgentBench 评估多环境单 Agent 能力。终态评估看任务是否完成，但难以解释协作过程为何成功或失败。
- 必须覆盖的要点：
  - 基准需定义环境初始状态、可用工具、成功判据与可重复运行方式
  - MultiAgentBench 同时考察协作与竞争，并用里程碑记录过程进展
  - TheAgentCompany 以真实任务检验 consequential 工作场景的完成度
  - 终态分数应与轨迹分析结合，否则无法区分能力与偶然成功
  - 合作/竞争基准与排行榜基础设施（BattleAgentBench、HAL）
- 绑定来源 ID：multiagentbench-paper、theagentcompany-paper、battleagentbench-2024、hal-2025

### 2. 过程指标与协作质量诊断（`agt.multi.eval.process-metrics`）
- 文件：`src/content/handbook/agents/multi/eval/process-metrics.md`
- order：2
- 摘要：过程评估观察协作本身：消息数量、轮次、冗余程度、角色利用率、子任务完成里程碑，以及 MAST 分类下的规格、协作失调与验证失败比例。过程指标能定位瓶颈与无效通信，但需避免把指标本身当作优化目标而诱发刷分。
- 必须覆盖的要点：
  - 里程碑达成率衡量进展，消息数与 token 消耗衡量协调成本
  - MAST 失败分类把错误归因到规格、协作与验证三类以指导改进
  - 过程指标需与终态正确率联合解读，避免高通信量被误判为高质量
  - 从完整轨迹自动抽取指标时需统一事件 schema 与标注规则
  - 成本与可靠性维度、轨迹级错误定位
- 绑定来源 ID：why-multi-fail、multiagentbench-paper、hal-2025、trail-2025

### 3. Agent-as-a-Judge 与自动评审（`agt.multi.eval.judging`）
- 文件：`src/content/handbook/agents/multi/eval/judging.md`
- order：3
- 摘要：Agent-as-a-Judge 让具备工具的评审智能体检查执行轨迹、中间产物与最终代码，并按细则给出判断，相比单次 LLM 打分能验证更多中间步骤；其可靠性受评审模型偏差、工具访问权限与细则设计影响，仍需人类抽样校准。
- 必须覆盖的要点：
  - 评审 Agent 可运行测试与检查文件，降低只读文本打分的盲区
  - 评分细则需覆盖正确性、完整性与过程质量，并明确证据要求
  - 评审者与被评者同源时存在自偏好与位置偏差，需盲评与交叉评审
  - 自动评审成本高，需抽样人工复核并报告评审一致性
  - 评审者偏差与轨迹标注基准
- 绑定来源 ID：agent-as-judge、guo-survey、trail-2025、hal-2025

### 4. 成本对齐、对照与统计显著性（`agt.multi.eval.cost-stat`）
- 文件：`src/content/handbook/agents/multi/eval/cost-stat.md`
- order：4
- 摘要：多 Agent 常消耗数倍 token 与调用次数，若不与单 Agent 做计算成本对齐，就难以判断增益来自协作还是更多算力；评估还应比较相同模型、工具与预算下的基线，跨多随机种子报告方差与置信区间，并检查基准污染与提示敏感性。
- 必须覆盖的要点：
  - 报告每题 token、金额、墙钟时间，并与等预算单 Agent 基线比较
  - 保留单 Agent 与简单工作流基线，避免把算力堆叠误认为协作创新
  - 多次运行报告均值、方差与置信区间，任务难且样本少时尤为关键
  - 检查基准题是否进入训练数据，并测试提示与角色配置的稳健性
  - 多 Agent 相对单 Agent 的 token 成本工程证据与等预算/等算力基线争议
- 绑定来源 ID：multiagentbench-paper、why-multi-fail、anthropic-multiagent、cognition-multiagents、hal-2025、agentprune-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `multiagentbench-paper` · paper · 2025 · MultiAgentBench: Evaluating the Collaboration and Competition of LLM Agents — Kunlun Zhu, Hongyi Du, Zhaochen Hong et al.；预印本；协作与竞争场景及里程碑指标 https://arxiv.org/abs/2503.01935
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；预印本；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `battleagentbench-2024` · paper · 2024 · BattleAgentBench: A Benchmark for Evaluating Cooperation and Competition Capabilities of Language Models in Multi-Agent Systems — Wei Wang, Dan Zhang, Tao Feng et al.；预印本；评估语言模型在多 Agent 系统中合作与竞争能力的基准 https://arxiv.org/abs/2408.15971v1
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；预印本/评测基础设施；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `trail-2025` · paper · 2025 · TRAIL: Trace Reasoning and Agentic Issue Localization — Darshan Deshpande et al.；预印本；Agent 轨迹错误分类与定位基准 https://arxiv.org/abs/2505.08638
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1

单元绑定来源：
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；预印本；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `battleagentbench-2024` · paper · 2024 · BattleAgentBench: A Benchmark for Evaluating Cooperation and Competition Capabilities of Language Models in Multi-Agent Systems — Wei Wang, Dan Zhang, Tao Feng et al.；预印本；评估语言模型在多 Agent 系统中合作与竞争能力的基准 https://arxiv.org/abs/2408.15971v1
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；预印本/评测基础设施；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `multiagentbench-paper` · paper · 2025 · MultiAgentBench: Evaluating the Collaboration and Competition of LLM Agents — Kunlun Zhu, Hongyi Du, Zhaochen Hong et al.；预印本；协作与竞争场景及里程碑指标 https://arxiv.org/abs/2503.01935
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；预印本；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161
- `trail-2025` · paper · 2025 · TRAIL: Trace Reasoning and Agentic Issue Localization — Darshan Deshpande et al.；预印本；Agent 轨迹错误分类与定位基准 https://arxiv.org/abs/2505.08638
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「核心瓶颈」：规模化尝试暴露了多 Agent 的结构性问题：每个 Agent 重复读取对话历史导致 token 开销激增，上游错误沿交接链放大，Agent 互相等待或反复委派，且缺少过程指标就无法判断收益来自协作还是更多计算；MAST 等失败研究发现大量系统失败源于规格、协作失调和验证缺失。（局限：盲目增加 Agent 数量和对话轮次收益递减甚至为负，现有框架缺少内建验证与预算约束。）
- 阶段「技术突破」：应对方式是显式协议与可验证结构：A2A 为 Agent 间任务委托提供标准消息与任务生命周期，MCP 统一工具接入；LangGraph 等状态图持久化协作流程；验证器、仲裁者和辩论机制被嵌入交接点；Agent-as-a-Judge、MultiAgentBench 与过程指标让评估从单看终态转向轨迹诊断。（局限：验证器与裁判也会出错，协议和评估尚未覆盖开放环境与跨组织信任问题。）
- 阶段「当前主流」：当前工程实践倾向把多 Agent 收敛为受控编排：由主代理拆分可并行子任务并委派给子代理，通过 MCP/A2A 接入工具与外部代理，以结构化工件和验收标准交接，设置预算、超时与终止条件，并用分布式追踪记录每一步；评估关注成本对齐与协作失败分类。（局限：多数生产收益仍来自并行和上下文隔离，而非真正的协商，长期状态与跨代理记忆仍难管理。）
- 阶段「开放问题」：开放问题包括：在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益；如何设计可靠仲裁与过程验证；如何约束开放式自我进化避免评估器被优化；以及多智能体共谋、欺骗与社会模拟的外部效度如何评估。（局限：这些问题同时涉及方法设计、评估标准与安全治理，当前证据分散且结论相互冲突。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：前沿 · 自我改进 Agent

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
