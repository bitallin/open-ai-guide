# 写作简报 · 上下文管理、压缩与工件

- 主题 ID：`agt.harness.context`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/context.md`
- 单元目录：`src/content/handbook/agents/harness/context/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop
- 相关主题：app.prompt.context, app.rag.index, agt.found.memory
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

上下文是 harness 唯一能直接影响模型的窗口；本主题覆盖上下文预算分配、长对话压缩与摘要、外部工件与文件系统卸载、记忆交接与检索注入，以缓解 context rot。

## 本模块知识单元（按顺序写独立文件）

### 1. 上下文预算与内容选择（`agt.harness.context.budget`）
- 文件：`src/content/handbook/agents/harness/context/budget.md`
- order：1
- 摘要：窗口预算需在系统指令、工具 schema、历史消息、工具结果与检索证据之间分配；harness 决定每步放入什么、丢弃什么，而非把全部日志堆进去。
- 必须覆盖的要点：
  - 系统提示与工具定义是固定开销，工具多时需按需加载
  - 近期消息优先，但关键约束与目标需显式保留
  - 长工具输出先摘要或截断，保留可定位引用
  - Lost in the Middle：关键信息放开头或结尾更易被利用
  - 有效上下文不等于窗口长度：RULER、NoLiMa 与 Context Rot 显示性能随长度与干扰下降
- 绑定来源 ID：anthropic-context、lost-middle-2023、ruler-2024、nolima-2025、chroma-context-rot、manus-context-2025

### 2. 压缩、摘要与裁剪（`agt.harness.context.compaction`）
- 文件：`src/content/handbook/agents/harness/context/compaction.md`
- order：2
- 摘要：当上下文接近上限时，harness 触发压缩：把旧消息摘要为状态与决策记录、裁剪无关噪声、保留未决任务与关键文件路径。
- 必须覆盖的要点：
  - 压缩触发：token 比例阈值、阶段切换或轮次边界
  - 摘要保留目标、约束、已完成行动、未决问题与重要标识符
  - 原始日志存外部存储，摘要中给出可回溯引用
  - 压缩有损：需验证关键信息未丢失，必要时滚动分阶段摘要
  - 压缩是有损优化：ACON 以反馈优化压缩策略，需任务校准与信息保全验证
- 绑定来源 ID：anthropic-context、acon-2025、chroma-context-rot、manus-context-2025

### 3. 外部工件与文件系统卸载（`agt.harness.context.artifacts`）
- 文件：`src/content/handbook/agents/harness/context/artifacts.md`
- order：3
- 摘要：把长文本、代码、检索结果与中间产物写入文件或工件，只在上下文保留指针与摘要；模型通过工具按需读取，避免窗口被一次性内容填满。
- 必须覆盖的要点：
  - 文件系统作为外部记忆，路径与摘要作为轻量引用
  - 工件可版本化、可审计，并跨压缩与会话保留
  - 读写工具需权限与路径沙箱，防止越权访问
  - Claude Code 等编码 Agent 以工作区文件承载大部分状态
  - 文件与笔记作为外部内存，工具结果落盘后按需回读并保留版本审计
- 绑定来源 ID：anthropic-context、anthropic-claude-code、manus-context-2025

### 4. 记忆交接与会话接续（`agt.harness.context.memory-handoff`）
- 文件：`src/content/handbook/agents/harness/context/memory-handoff.md`
- order：4
- 摘要：长任务常跨多个上下文窗口：harness 需在窗口结束时生成交接摘要、未决动作与验证结果，并在新窗口恢复，使任务可继续而非重头开始。
- 必须覆盖的要点：
  - handoff 摘要包含目标、进度、文件清单、失败尝试与下一步
  - 初始化阶段加载项目约定与关键工件，如 CLAUDE.md
  - 用持久化检查点保存状态，支持断点续跑
  - 多子代理时通过隔离上下文与显式返回摘要交接
  - 交接摘要与持久检查点支持跨窗口续跑；长任务需显式记录进度与未决动作
- 绑定来源 ID：anthropic-long-harness、langgraph-persistence、manus-context-2025、theagentcompany-paper

### 5. 上下文布局与缓存效率（`agt.harness.context.cache`）
- 文件：`src/content/handbook/agents/harness/context/cache.md`
- order：5
- 摘要：稳定前缀（系统提示、工具定义、固定文档）应放在前部以复用提示缓存；变动内容放后部，减少重复计算与成本。
- 必须覆盖的要点：
  - 前缀缓存：相同前缀命中可降低延迟与输入费用
  - 工具 schema 与系统提示保持稳定，避免每步重排
  - 检索证据与动态观测追加在后，并明确分隔标记
  - 缓存命中也需校验权限与内容新鲜度
  - 前缀缓存存在隔离与泄漏风险；缓存布局需兼顾权限与内容新鲜度
- 绑定来源 ID：anthropic-context、auditing-prompt-caching-2025、manus-context-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-context` · blog · 2025 · Effective context engineering for AI agents — Anthropic；工程博客（一手）；上下文预算、压缩与工件 https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- `memgpt-2023` · paper · 2023 · MemGPT: Towards LLMs as Operating Systems — Packer et al.；预印本；分层记忆与上下文管理 https://arxiv.org/abs/2310.08560
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `manus-context-2025` · blog · 2025 · Context Engineering for AI Agents: Lessons from Building Manus — Manus；工程博客（一手）；KV-cache 命中、工具遮蔽、文件系统记忆与错误保留 https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
- `acon-2025` · paper · 2025 · ACON: Optimizing Context Compression for Long-horizon LLM Agents — Minki Kang, Wei-Ning Chen, Dongge Han et al.；同行评议（ICML 2026）；面向长程 Agent 的上下文压缩优化 https://arxiv.org/abs/2510.00615v3
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2

单元绑定来源：
- `acon-2025` · paper · 2025 · ACON: Optimizing Context Compression for Long-horizon LLM Agents — Minki Kang, Wei-Ning Chen, Dongge Han et al.；同行评议（ICML 2026）；面向长程 Agent 的上下文压缩优化 https://arxiv.org/abs/2510.00615v3
- `anthropic-claude-code` · blog · 2025 · Claude Code: Best practices for agentic coding — Anthropic；工程博客（一手）；编码 Agent 工作流与验证实践 https://www.anthropic.com/engineering/claude-code-best-practices
- `anthropic-context` · blog · 2025 · Effective context engineering for AI agents — Anthropic；工程博客（一手）；上下文预算、压缩与工件 https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `manus-context-2025` · blog · 2025 · Context Engineering for AI Agents: Lessons from Building Manus — Manus；工程博客（一手）；KV-cache 命中、工具遮蔽、文件系统记忆与错误保留 https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；预印本；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161

## 技术演进上下文

- 阶段「早期方法」：早期 Agent 用自主循环与 prompt 串联，工具以手写函数注册；工作流框架把状态与分支显式化，开放平台把执行环境与事件流结合，开始形成控制层雏形。（局限：循环缺少预算、权限与恢复机制，长任务容易失控。）
- 阶段「核心瓶颈」：当任务延长到数十分钟、跨多文件与多服务时，上下文窗口溢出、工具错误、进程崩溃与不可逆副作用成为瓶颈；单靠更强模型无法解决，需要 harness 层机制。（局限：仅扩大上下文与增加模型规模不能消除循环与错误累积。）
- 阶段「技术突破」：Anthropic 归纳 workflow 与自主 Agent 的边界及多种编排模式，提出长任务 harness 的上下文重置、工具接口与终态验证；Claude Agent SDK 与 OpenAI Agents SDK 把这些机制产品化。（局限：模式仍依赖人工设计，跨任务泛化与成本控制未解。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · Coding 与 Computer Use 应用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 上下文、权限与验证恢复
- Agent Infra 工程师（`agent-infra`）：核心阶段 · Harness 运行时集成

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
