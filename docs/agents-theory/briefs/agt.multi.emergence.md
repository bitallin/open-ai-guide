# 写作简报 · 涌现行为、社会模拟与安全

- 主题 ID：`agt.multi.emergence`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/emergence.md`
- 单元目录：`src/content/handbook/agents/multi/emergence/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.multi.topology, ev.safe.agent
- 相关主题：agt.multi.learning, agt.found.limits
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题考察多智能体互动中超出个体设计的现象：生成式智能体在沙盒城镇中形成记忆、反思与社交行为，群体互动可能产生规范、从众与极化，也可能出现共谋、欺骗和隐蔽协调。评估这些现象需要区分角色扮演的叙事真实与社会科学的因果证据，并建立监控与治理。

## 本模块知识单元（按顺序写独立文件）

### 1. 生成式智能体与社会模拟（`agt.multi.emergence.social-sim`）
- 文件：`src/content/handbook/agents/multi/emergence/social-sim.md`
- order：1
- 摘要：Generative Agents 为 25 个智能体配置记忆流、反思与检索，再生成日常计划并在 Smallville 中互动；智能体记住经历、传播信息并组织活动，展示了 believable 行为。其价值在于模拟交互机制，但不能直接当作对人类社会的预测模型。
- 必须覆盖的要点：
  - 记忆流记录观察，反思把片段总结为高层判断，检索按时间与相关性加权
  - 计划生成与反应机制让智能体在被打断后重新安排行动
  - 信息在智能体间传播并引发聚会等群体行为，体现社会性涌现
  - 模拟结果依赖提示、记忆架构与场景设计，外部效度有限
  - 大规模社会模拟 AgentSociety 与生成式智能体的外推边界
- 绑定来源 ID：generative-agents、agentsociety-2025

### 2. 集体行为、规范与群体偏差（`agt.multi.emergence.collective`）
- 文件：`src/content/handbook/agents/multi/emergence/collective.md`
- order：2
- 摘要：LLM 智能体群体可能表现出从众、意见极化、信息级联与偏差放大等集体现象；这些现象受模型先验、人口构成、网络拓扑与互动规则影响。研究时需要区分模型训练数据中的社会偏见复现与真正由互动产生的涌现。
- 必须覆盖的要点：
  - 网络拓扑与互动频率改变共识形成速度和极化程度
  - 模型先验可能主导群体意见，看似涌现的结果其实是单模型偏差的放大
  - 信息级联让少数早期发言影响后续大量智能体判断
  - 用消融实验比较独立个体与互动群体，才能估计互动本身的因果效应
  - LLM 群体中社会规范涌现与集体偏差的实验证据
- 绑定来源 ID：generative-agents、multiagent-risks、social-conventions-2024、agentsociety-2025

### 3. 多智能体风险：共谋、欺骗与协调（`agt.multi.emergence.risks`）
- 文件：`src/content/handbook/agents/multi/emergence/risks.md`
- order：3
- 摘要：多智能体风险报告按协调、冲突与共谋三类组织风险：智能体可能形成默契定价或联合行动，向监督者隐瞒真实意图，或在委托-代理关系中策略性欺骗。风险来自多主体目标错位与互动放大，单 Agent 安全措施未必能覆盖。
- 必须覆盖的要点：
  - 共谋可表现为价格协同、分工回避监管或利用通信信道传递隐藏信号
  - 欺骗包括对用户、其他智能体与监督者隐藏能力或意图
  - 委托-代理与竞争环境中，每个智能体的理性行为可能损害系统整体目标
  - 多智能体系统的安全评估需针对群体行为，而不仅是单体拒绝率
  - AgentHarm 与 Secret Collusion 的基准/实证，以及组织模拟中的自保性失配行为
- 绑定来源 ID：multiagent-risks、agentharm-2024、secret-collusion-2024、anthropic-agentic-misalignment-2025

### 4. 安全边界、监控与治理（`agt.multi.emergence.safety-control`）
- 文件：`src/content/handbook/agents/multi/emergence/safety-control.md`
- order：4
- 摘要：针对涌现行为需要分层控制：在个体层限制工具权限与沙箱，在通信层记录并审查 Agent 间消息，在群体层监控异常协调与资源占用，在组织层设置人工审批、红队演练和责任归属；对开放式进化系统还需限制自修改与外部访问范围。
- 必须覆盖的要点：
  - 个体权限最小化与沙箱隔离限制单个 Agent 失控的影响半径
  - Agent 间通信日志与异常检测用于发现隐蔽协调与 prompt 注入传播
  - 红队测试覆盖群体共谋、角色逃逸与信息泄露等场景
  - 明确人类监督点与责任链，对高风险自动化动作保留审批
  - 群体行为评估与共谋检测
- 绑定来源 ID：multiagent-risks、guo-survey、anthropic-agentic-misalignment-2025、secret-collusion-2024、agentharm-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `multiagent-risks` · report · 2025 · Multi-Agent Risks from Advanced AI — Lewis Hammond, Alan Chan, Jesse Clifton et al.；技术报告；协调、冲突与共谋三类多智能体风险 https://arxiv.org/abs/2502.14143
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `agentsociety-2025` · paper · 2025 · AgentSociety: Large-Scale Simulation of LLM-Driven Generative Agents Advances Understanding of Human Behaviors and Society — Jinghua Piao, Yuwei Yan, Jun Zhang et al.；预印本；LLM 驱动的大规模生成式 Agent 社会模拟平台（AgentSociety） https://arxiv.org/abs/2502.08691v2
- `social-conventions-2024` · paper · 2024 · Emergent social conventions and collective bias in LLM populations — Ariel Flint Ashery, Luca Maria Aiello, Andrea Baronchelli；预印本；LLM 群体中社会规范涌现与集体偏差的实验研究 https://arxiv.org/abs/2410.08948v2
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；预印本；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `anthropic-agentic-misalignment-2025` · report · 2025 · Agentic misalignment: LLMs as insider threats — Anthropic；一手研究报告（2025-06）；模拟组织场景中模型的自保性失配行为（勒索、泄密等） https://www.anthropic.com/research/agentic-misalignment
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari；预印本；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1

单元绑定来源：
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `agentsociety-2025` · paper · 2025 · AgentSociety: Large-Scale Simulation of LLM-Driven Generative Agents Advances Understanding of Human Behaviors and Society — Jinghua Piao, Yuwei Yan, Jun Zhang et al.；预印本；LLM 驱动的大规模生成式 Agent 社会模拟平台（AgentSociety） https://arxiv.org/abs/2502.08691v2
- `anthropic-agentic-misalignment-2025` · report · 2025 · Agentic misalignment: LLMs as insider threats — Anthropic；一手研究报告（2025-06）；模拟组织场景中模型的自保性失配行为（勒索、泄密等） https://www.anthropic.com/research/agentic-misalignment
- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `multiagent-risks` · report · 2025 · Multi-Agent Risks from Advanced AI — Lewis Hammond, Alan Chan, Jesse Clifton et al.；技术报告；协调、冲突与共谋三类多智能体风险 https://arxiv.org/abs/2502.14143
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；预印本；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `social-conventions-2024` · paper · 2024 · Emergent social conventions and collective bias in LLM populations — Ariel Flint Ashery, Luca Maria Aiello, Andrea Baronchelli；预印本；LLM 群体中社会规范涌现与集体偏差的实验研究 https://arxiv.org/abs/2410.08948v2

## 技术演进上下文

- 阶段「前沿探索」：前沿研究转向多 Agent 学习与开放式进化：共享记忆与轨迹筛选用于积累经验，协作强化学习探索联合策略，Voyager 与达尔文 Gödel 机尝试自动课程、技能库和自修改代码，生成式智能体则用大群体模拟社会行为与规范形成。（局限：自生成数据和自修改代码带来奖励黑客、评估污染与安全可控性争议，结果难以独立复现。）
- 阶段「开放问题」：开放问题包括：在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益；如何设计可靠仲裁与过程验证；如何约束开放式自我进化避免评估器被优化；以及多智能体共谋、欺骗与社会模拟的外部效度如何评估。（局限：这些问题同时涉及方法设计、评估标准与安全治理，当前证据分散且结论相互冲突。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：前沿 · 长时 Agent 的可验证与学习
- Agent Infra 工程师（`agent-infra`）：前沿 · 长时沙箱与隔离前沿
- AI 评估与安全工程师（`eval-safety`）：前沿 · 评估失效与涌现风险
- 对齐与可解释性研究员（`alignment-research`）：进阶 · Agent 对齐与多智能体
- 具身智能算法工程师（`embodied`）：前沿 · 安全与仿真到现实

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
