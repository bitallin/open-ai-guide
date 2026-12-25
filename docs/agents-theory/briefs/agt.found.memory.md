# 写作简报 · 记忆机制

- 主题 ID：`agt.found.memory`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/memory.md`
- 单元目录：`src/content/handbook/agents/found/memory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.llm
- 相关主题：app.product.memory, app.rag.ann
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

记忆让 Agent 在单次上下文之外保存与检索经验；本主题覆盖短期/长期、情景/语义记忆的划分，向量记忆与检索写入，以及记忆的更新、压缩与遗忘策略。

## 本模块知识单元（按顺序写独立文件）

### 1. 短期、长期、情景与语义记忆（`agt.found.memory.types`）
- 文件：`src/content/handbook/agents/found/memory/types.md`
- order：1
- 摘要：按保持时间与内容类型可将 Agent 记忆分为工作记忆、情景记忆与语义记忆，另有程序性记忆保存技能与流程；不同记忆对应不同读写与检索方式。
- 必须覆盖的要点：
  - 工作记忆受上下文窗口限制，承载当前对话与工具结果
  - 情景记忆记录带时间与情境的事件，支持经验回溯与反思
  - 语义记忆存储实体、关系与通用知识，可来自检索或压缩
  - 程序性记忆保存可复用技能、代码片段与工作流，如 Voyager 技能库
- 绑定来源 ID：memory-survey-2024、coala-2023

### 2. 向量记忆与检索式记忆（`agt.found.memory.vector-store`）
- 文件：`src/content/handbook/agents/found/memory/vector-store.md`
- order：2
- 摘要：把经历或文档编码为向量并存入向量库，Agent 在需要时按语义相似度检索；Generative Agents 的 memory stream 用时间衰减与重要性加权排序选取回忆。
- 必须覆盖的要点：
  - 编码-存储-检索三步，相似度常用余弦或内积
  - 生成式 Agent 记忆流按 recency、importance、relevance 综合打分
  - MemGPT 把上下文视为内存层次，用函数调用在内外存间换页
  - 检索噪声与 embedding 漂移会让无关记忆进入上下文
  - 向量记忆之外出现图/时序记忆与混合检索；LongMemEval/LoCoMo 显示记忆检索准确不等于长期对话回答准确
- 绑定来源 ID：generative-agents、memgpt-2023、mem0-2025、longmemeval-2024、locomo-2024、zep-2025

### 3. 记忆写入、摘要与反思（`agt.found.memory.reflect-write`）
- 文件：`src/content/handbook/agents/found/memory/reflect-write.md`
- order：3
- 摘要：Agent 需决定何时把原始交互写入长期记忆、如何压缩为高层反思；Generative Agents 周期性综合记忆生成反思，A-MEM 用动态链接组织笔记，强化经验复用。
- 必须覆盖的要点：
  - 写入触发：重要事件、任务完成或显式用户指令
  - 摘要压缩把多轮交互降为事实与教训，缓解上下文膨胀
  - 反思生成高层观察并回写记忆，形成记忆网络
  - A-MEM 以 Zettelkasten 式双向链接与动态更新组织记忆
  - 写入需抽取、去重、时间戳与来源追踪；MemOS 把记忆当作可调度系统资源，Zep 用时序知识图谱组织事件与事实
- 绑定来源 ID：generative-agents、a-mem-2025、zep-2025、memos-2025、mem0-2025

### 4. 遗忘、冲突与记忆管理（`agt.found.memory.forgetting`）
- 文件：`src/content/handbook/agents/found/memory/forgetting.md`
- order：4
- 摘要：长期记忆不只会增长：需要按时间、重要性或访问频率遗忘、合并重复条目、处理新旧事实冲突，并防止错误记忆污染后续推理。
- 必须覆盖的要点：
  - 衰减或淘汰策略：时间衰减、最近最少使用、按容量配额淘汰
  - 冲突消解：时间戳优先、来源可信度或显式用户纠正
  - 隐私与合规：可删除用户数据、限制敏感记忆持久化
  - 记忆中毒：恶意内容写入长期记忆后会被反复检索与放大
  - 冲突消解是记忆评测的独立能力维度；时序知识图谱用双时间/有效期处理事实过期与更新
- 绑定来源 ID：memory-survey-2024、mem0-2025、memoryagentbench-2025、zep-2025

### 5. 经验记忆与工作流复用（`agt.found.memory.experience`）
- 文件：`src/content/handbook/agents/found/memory/experience.md`
- order：5
- 摘要：Agent 可把成功与失败轨迹提炼为可复用经验：ExpeL 从对比轨迹中抽取规则，AWM 归纳可复用的工作流，Voyager 积累可执行技能库。
- 必须覆盖的要点：
  - ExpeL 跨任务反思，抽取自然语言洞见并检索用于新任务
  - AWM 把轨迹抽象为工作流，在新任务中按需注入提示
  - Voyager 在 Minecraft 中维护可验证代码技能库并持续扩展
  - 经验泛化受任务分布影响，错误经验会迁移为系统性偏差
  - MemoryAgentBench 将准确检索、测试时学习、长程理解与冲突消解列为独立能力，经验复用需在这些维度上评测
- 绑定来源 ID：expel-2023、awm-2024、memoryagentbench-2025、memos-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `memgpt-2023` · paper · 2023 · MemGPT: Towards LLMs as Operating Systems — Packer et al.；预印本；分层记忆与上下文管理 https://arxiv.org/abs/2310.08560
- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `longmemeval-2024` · paper · 2024 · LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory — Wu et al.；同行评议；长期交互记忆五维评估 https://arxiv.org/abs/2410.10813
- `locomo-2024` · paper · 2024 · Evaluating Very Long-Term Conversational Memory of LLM Agents — Maharana et al.；同行评议（ACL 2024）；超长对话记忆基准 LoCoMo https://arxiv.org/abs/2402.17753
- `mem0-2025` · paper · 2025 · Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory — Chhikara et al.；同行评议（ECAI 2025；arXiv 2025）；可扩展长期记忆提取与检索 https://arxiv.org/abs/2504.19413
- `zep-2025` · paper · 2025 · Zep: A Temporal Knowledge Graph Architecture for Agent Memory — Preston Rasmussen, Pavlo Paliychuk, Travis Beauvais et al.；预印本；基于 Graphiti 的时序知识图谱 Agent 记忆架构，处理事实有效期与冲突 https://arxiv.org/abs/2501.13956v1
- `memoryagentbench-2025` · paper · 2025 · Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions — Yuanzhe Hu, Yu Wang, Julian McAuley；预印本；增量多轮交互下的记忆评测（检索、测试时学习、长程理解、冲突消解） https://arxiv.org/abs/2507.05257v4
- `memos-2025` · paper · 2025 · MemOS: A Memory OS for AI System — Zhiyu Li, Chenyang Xi, Chunyu Li et al.；预印本；MemOS 记忆操作系统，将记忆作为可调度系统资源 https://arxiv.org/abs/2507.03724v4

单元绑定来源：
- `a-mem-2025` · paper · 2025 · A-MEM: Agentic Memory for LLM Agents — Wujiang Xu et al.；同行评议（NeurIPS 2025；arXiv 2025）；动态链接的 Agent 记忆 https://arxiv.org/abs/2502.12110
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `coala-2023` · paper · 2023 · Cognitive Architectures for Language Agents — Theodore R. Sumers et al.；同行评议（TMLR）；语言 Agent 的认知架构框架 https://arxiv.org/abs/2309.02427
- `expel-2023` · paper · 2023 · ExpeL: LLM Agents Are Experiential Learners — Andrew Zhao et al.；同行评议（AAAI 2024）；跨任务经验规则提炼 https://arxiv.org/abs/2308.10144
- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `locomo-2024` · paper · 2024 · Evaluating Very Long-Term Conversational Memory of LLM Agents — Maharana et al.；同行评议（ACL 2024）；超长对话记忆基准 LoCoMo https://arxiv.org/abs/2402.17753
- `longmemeval-2024` · paper · 2024 · LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory — Wu et al.；同行评议；长期交互记忆五维评估 https://arxiv.org/abs/2410.10813
- `mem0-2025` · paper · 2025 · Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory — Chhikara et al.；同行评议（ECAI 2025；arXiv 2025）；可扩展长期记忆提取与检索 https://arxiv.org/abs/2504.19413
- `memgpt-2023` · paper · 2023 · MemGPT: Towards LLMs as Operating Systems — Packer et al.；预印本；分层记忆与上下文管理 https://arxiv.org/abs/2310.08560
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `memoryagentbench-2025` · paper · 2025 · Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions — Yuanzhe Hu, Yu Wang, Julian McAuley；预印本；增量多轮交互下的记忆评测（检索、测试时学习、长程理解、冲突消解） https://arxiv.org/abs/2507.05257v4
- `memos-2025` · paper · 2025 · MemOS: A Memory OS for AI System — Zhiyu Li, Chenyang Xi, Chunyu Li et al.；预印本；MemOS 记忆操作系统，将记忆作为可调度系统资源 https://arxiv.org/abs/2507.03724v4
- `zep-2025` · paper · 2025 · Zep: A Temporal Knowledge Graph Architecture for Agent Memory — Preston Rasmussen, Pavlo Paliychuk, Travis Beauvais et al.；预印本；基于 Graphiti 的时序知识图谱 Agent 记忆架构，处理事实有效期与冲突 https://arxiv.org/abs/2501.13956v1

## 技术演进上下文

- 阶段「方法分化」：之后出现多条并行路线：提示式推理（CoT、Self-Ask、ToT）、推理-行动交错（ReAct、Reflexion）、记忆与检索增强（Generative Agents、MemGPT），以及符号规划与 LLM 结合（LLM+P、HTN），它们对“谁负责规划”给出不同答案。（局限：各路线工具与接口不统一，难以比较，且都受上下文与评估限制。）
- 阶段「当前主流」：当前主流把 LLM Agent 描述为 profile、memory、planning、action 四模块与感知-规划-行动-反思循环：ReAct 式轨迹、结构化工具调用、外部记忆与验证器成为系统标配，CoALA 提供统一认知架构语言。（局限：主流实现仍依赖提示与工程拼接，缺少端到端可靠性与理论保证。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · 记忆与知识组织
- Agent 应用工程师（`agent-app`）：核心阶段 · 规划、记忆与工具调用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
