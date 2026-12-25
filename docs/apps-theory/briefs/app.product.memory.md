# 写作简报 · 记忆与用户状态

- 主题 ID：`app.product.memory`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/memory.md`
- 单元目录：`src/content/handbook/apps/product/memory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.context, app.product.architecture
- 相关主题：agt.found.memory, app.rag.arch, agt.harness.context
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

记忆让应用跨轮次、跨会话保持用户偏好、事实与任务状态；需要在短期上下文、长期存储与检索召回之间设计写入、更新、遗忘与权限策略。

## 本模块知识单元（按顺序写独立文件）

### 1. 短期会话与上下文状态（`app.product.memory.short`）
- 文件：`src/content/handbook/apps/product/memory/short.md`
- order：1
- 摘要：短期记忆是当前会话的消息与任务状态，受上下文窗口限制，需要裁剪、摘要与状态机管理。
- 必须覆盖的要点：
  - 保留近期轮次与关键槽位，历史按需摘要而非全量堆叠
  - 任务状态机跟踪步骤、工具结果与待确认项，避免只靠自然语言历史
  - 压缩会丢失细节，重要实体与用户约束应结构化保存
  - 多标签页与多端会话需定义状态合并与同步规则
  - 短期记忆是上下文预算与状态机问题；分层（工作记忆/会话状态/外部工件）比全量堆叠更可控
- 绑定来源 ID：memgpt-2023、anthropic-context-windows、memory-survey-2024、anthropic-context

### 2. 长期记忆的写入、抽取与检索（`app.product.memory.longterm`）
- 文件：`src/content/handbook/apps/product/memory/longterm.md`
- order：2
- 摘要：长期记忆从交互中抽取事实、偏好与事件，写入外部存储，再按相关性与时效召回供模型使用。
- 必须覆盖的要点：
  - 写入策略决定记什么：显式用户偏好、稳定事实与可复用经验优先
  - 记忆条目需带来源、时间、作用域与置信度，支持冲突消解
  - Mem0 等系统以抽取-存储-检索管线管理多类长期记忆
  - 召回需结合时间衰减、重要性与语义相似度，并限制注入数量
  - 长期记忆写入需抽取、冲突消解、来源与置信度；Mem0 与 A-MEM 探索图化与自组织记忆，但评估与隐私仍不成熟
- 绑定来源 ID：mem0-2025、memorybank-2023、a-mem-2025、memory-survey-2024

### 3. 情节记忆、反思与经验复用（`app.product.memory.episodic`）
- 文件：`src/content/handbook/apps/product/memory/episodic.md`
- order：3
- 摘要：情节记忆保存具体交互与结果，智能体可对经历做反思形成高层记忆，支持跨任务经验迁移。
- 必须覆盖的要点：
  - Generative Agents 用记忆流记录事件，并按新近、重要与相关检索
  - 反思把零散观察综合为高层判断，减少每次从原始事件推理
  - 经验条目需可归因与可更新，避免错误经验固化放大
  - 跨任务共享记忆要有隔离与遗忘机制，防止污染
  - 情节记忆与经验复用（Generative Agents、Reflexion、AWM）支持跨任务迁移，但错误经验会固化，需要隔离、淘汰与验证
- 绑定来源 ID：generative-agents、reflexion-2023、awm-2024、a-mem-2025

### 4. 记忆评估、隐私与遗忘（`app.product.memory.eval`）
- 文件：`src/content/handbook/apps/product/memory/eval.md`
- order：4
- 摘要：记忆系统的价值需在长期对话中评估准确性、一致性与用户可控性；同时要满足删除权、隐私与防止记忆投毒。
- 必须覆盖的要点：
  - LongMemEval 评估信息抽取、多会话推理、知识更新与时间推理
  - 指标包括召回准确、过时信息抑制与错误改写率
  - 用户应能查看、纠正与删除记忆，删除需传播到摘要与缓存
  - 记忆是隐私敏感数据，需最小化收集与加密存储
  - 记忆评估覆盖抽取、多会话推理、知识更新与时间推理（LongMemEval）；删除与更正需传播到摘要、索引与缓存
- 绑定来源 ID：longmemeval-2024、mem0-2025、memory-survey-2024、llm-agents-mooc-2024、locomo-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `memgpt-2023` · paper · 2023 · MemGPT: Towards LLMs as Operating Systems — Packer et al.；预印本；分层记忆与上下文管理 https://arxiv.org/abs/2310.08560
- `longmemeval-2024` · paper · 2024 · LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory — Wu et al.；同行评议；长期交互记忆五维评估 https://arxiv.org/abs/2410.10813
- `mem0-2025` · paper · 2025 · Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory — Chhikara et al.；同行评议（ECAI 2025；arXiv 2025）；可扩展长期记忆提取与检索 https://arxiv.org/abs/2504.19413
- `a-mem-2025` · paper · 2025 · A-MEM: Agentic Memory for LLM Agents — Wujiang Xu et al.；同行评议（NeurIPS 2025；arXiv 2025）；动态链接的 Agent 记忆 https://arxiv.org/abs/2502.12110
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `llm-agents-mooc-2024` · course · 2024 · Large Language Model Agents (Fall 2024 MOOC) — Berkeley, Stanford et al.；课程；LLM Agent、检索、记忆、评测与安全 https://llmagents-learning.org/f24
- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366

单元绑定来源：
- `a-mem-2025` · paper · 2025 · A-MEM: Agentic Memory for LLM Agents — Wujiang Xu et al.；同行评议（NeurIPS 2025；arXiv 2025）；动态链接的 Agent 记忆 https://arxiv.org/abs/2502.12110
- `anthropic-context` · blog · 2025 · Effective context engineering for AI agents — Anthropic；工程博客（一手）；上下文预算、压缩与工件 https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- `anthropic-context-windows` · docs · 2025 · Context windows — Anthropic；官方文档；上下文窗口与 token 预算 https://docs.anthropic.com/en/docs/build-with-claude/context-windows
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `generative-agents` · paper · 2023 · Generative Agents: Interactive Simulacra of Human Behavior — Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai et al.；同行评议；记忆流、反思与 25 个智能体社会模拟 https://arxiv.org/abs/2304.03442
- `llm-agents-mooc-2024` · course · 2024 · Large Language Model Agents (Fall 2024 MOOC) — Berkeley, Stanford et al.；课程；LLM Agent、检索、记忆、评测与安全 https://llmagents-learning.org/f24
- `locomo-2024` · paper · 2024 · Evaluating Very Long-Term Conversational Memory of LLM Agents — Maharana et al.；同行评议（ACL 2024）；超长对话记忆基准 LoCoMo https://arxiv.org/abs/2402.17753
- `longmemeval-2024` · paper · 2024 · LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory — Wu et al.；同行评议；长期交互记忆五维评估 https://arxiv.org/abs/2410.10813
- `mem0-2025` · paper · 2025 · Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory — Chhikara et al.；同行评议（ECAI 2025；arXiv 2025）；可扩展长期记忆提取与检索 https://arxiv.org/abs/2504.19413
- `memgpt-2023` · paper · 2023 · MemGPT: Towards LLMs as Operating Systems — Packer et al.；预印本；分层记忆与上下文管理 https://arxiv.org/abs/2310.08560
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `memorybank-2023` · paper · 2023 · MemoryBank: Enhancing Large Language Models with Long-Term Memory — Zhong et al.；同行评议；长期记忆与遗忘曲线 https://arxiv.org/abs/2305.10250
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366

## 技术演进上下文

- 阶段「早期方法」：应用开始加入对话状态、模板化提示、流式前端与简单 RAG，通过重试和备用模型应对失败，并用日志与人工抽检观察质量；部分团队开始沉淀少量固定评测样例。（局限：逻辑散落在业务代码，缓存与权限不一致，评测依赖个案直觉，成本不可控。）
- 阶段「前沿探索」：前沿探索自适应路由与级联、端到端可观测与自动根因分析、用户可控记忆与遗忘、语义缓存一致性与面向代理的权限审批架构；评测走向影子回放与持续学习。 2024–2026 年 LLM-as-Judge 校准、动态模型路由综述、提示缓存侧信道审计、Mem0/A-MEM 记忆与 OpenTelemetry GenAI 可观测性，把应用工程推向评测统计化与运行可审计。（局限：自适应系统难以验证，记忆删除与缓存失效的传播尚无统一标准，监管要求持续演化。）
- 阶段「开放问题」：该领域仍待回答：路由、缓存与级联能在质量约束下把单位任务成本降低多少；LLM 裁判与在线指标的相关系数需达到多少才足以作为发布门禁；用户可控记忆的删除能否在缓存与多端会话中保持一致；以及语义缓存如何兼顾命中率与多租户隐私。 仍需回答：路由/缓存/级联在质量约束下能降低多少单位成本、裁判与在线指标的相关系数达到多少才可作门禁、记忆删除与缓存隔离如何在多端一致，以及开源与商业栈之间的语义与成本可比性。（局限：这些问题需要跨租户的真实流量与长期实验，离线评测无法完全代表线上收益与风险。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：进阶 · 在线系统与记忆
- LLM 应用工程师（`llm-app`）：核心阶段 · 应用架构与交付
- Agent 应用工程师（`agent-app`）：核心阶段 · 评估、交付与产品化

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
