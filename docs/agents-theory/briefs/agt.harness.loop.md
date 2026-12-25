# 写作简报 · Agent Loop 与状态机

- 主题 ID：`agt.harness.loop`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/loop.md`
- 单元目录：`src/content/handbook/agents/harness/loop/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.concepts, agt.found.llm, core.posttrain.sft
- 相关主题：sys.inf.serving, agt.harness.recovery, agt.harness.context
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent Loop 是 harness 的核心控制流：读取状态、调用模型、解析动作、执行工具、回填观测并决定终止；状态机把开放循环约束为可审计的状态转移，显式管理副作用与预算。

## 本模块知识单元（按顺序写独立文件）

### 1. observe-think-act 循环（`agt.harness.loop.cycle`）
- 文件：`src/content/handbook/agents/harness/loop/cycle.md`
- order：1
- 摘要：一次迭代通常是：组装上下文、调用模型、解析输出（文本或工具调用）、在受控环境中执行、把结果作为观测追加，再判断继续或停止。
- 必须覆盖的要点：
  - 循环输入包括系统提示、历史消息、工具 schema 与当前状态
  - 模型输出需结构化解析：工具调用、纯文本或终止信号
  - 工具结果以结构化 observation 回填，并保留错误信息
  - 终止条件：完成、达到步数/token/时间预算或需人工介入
  - 流式与并行工具调用、实时音频循环扩展了同步 observe-think-act 的边界
- 绑定来源 ID：anthropic-agent-sdk、full-duplex-bench-2025

### 2. 状态机与显式状态（`agt.harness.loop.state-machine`）
- 文件：`src/content/handbook/agents/harness/loop/state-machine.md`
- order：2
- 摘要：用显式状态与转移条件描述任务进度（如规划、执行、等待审批、验证、完成/失败），比隐式消息堆叠更易审计、恢复与测试。
- 必须覆盖的要点：
  - 状态定义：初始、思考、工具执行、等待人工、验证、终止
  - 转移由模型建议与 harness 规则共同决定，禁止非法跳转
  - LangGraph 以图、通道与检查点表达有环控制流与持久状态
  - 事件流：模型输出、工具结果与人工审批作为事件驱动状态转移
  - 状态机可与工作流编排结合，把确定性步骤移出模型
  - 检查点、事件流与恢复让状态机可中断续跑
- 绑定来源 ID：langgraph-docs、langgraph-persistence、temporal-docs

### 3. 副作用与工具执行边界（`agt.harness.loop.side-effects`）
- 文件：`src/content/handbook/agents/harness/loop/side-effects.md`
- order：3
- 摘要：读操作与写操作、可逆与不可逆操作的副作用不同；harness 需在执行前分类、在执行中隔离、在执行后记录，确保失败时能回滚或补偿。
- 必须覆盖的要点：
  - 只读且幂等工具可直接重试；写操作需操作 ID、确认与回滚路径
  - 工具执行应经受控接口，不把任意 shell 或网络直接暴露给模型
  - 执行日志记录输入、输出、耗时与资源消耗，供审计与重放
  - 长时任务把进度与中间产物持久化，而非只存在上下文中
  - 代码执行沙箱与副作用边界；代码作为行动（CodeAct）要求更严格的隔离与审计
- 绑定来源 ID：anthropic-long-harness、code-as-harness-2026、codeact-2024、ai-code-sandboxes-2026

### 4. 预算、步数与终止控制（`agt.harness.loop.budget-control`）
- 文件：`src/content/handbook/agents/harness/loop/budget-control.md`
- order：4
- 摘要：开放循环必须有显式预算与停止规则，否则会无限重试或烧尽 token；harness 需在步数、token、时间、费用等维度设限并优雅收尾。
- 必须覆盖的要点：
  - 最大迭代数、token 预算、墙钟超时与金额上限分开配置
  - 接近预算时触发摘要、降级策略或让人工确认是否继续
  - 检测无进展循环：重复动作、状态哈希不变或连续失败
  - 终止时输出可交付结果与未完成说明，而非仅抛错
  - 搜索/研究场景需要搜索预算与停止条件，避免无限探索
- 绑定来源 ID：livelock-2026、anthropic-long-harness、deepresearcher-2025

### 5. 代码作为行动（CodeAct）（`agt.harness.loop.code-action`）
- 文件：`src/content/handbook/agents/harness/loop/code-action.md`
- order：5
- 摘要：让模型用可执行代码（通常是 Python 代码块）而不是 JSON 工具调用表达动作；harness 在沙箱中执行并把 stdout/异常回填。代码可组合多个工具、循环与数据变换，但要求更严格的执行隔离与错误处理。
- 必须覆盖的要点：
  - 动作即代码：单个代码块可组合多个工具调用、循环与变量状态
  - harness 负责解析代码块、在沙箱中执行并回填 stdout/异常
  - 与 JSON function calling 可混合：读写工具仍走受控接口
  - 沙箱、超时、依赖与资源配额是前提；副作用需幂等与审计
  - CodeAct 在交互式决策任务上优于 JSON/文本动作（ICML 2024）
- 绑定来源 ID：codeact-2024、code-as-harness-2026、anthropic-agent-sdk

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-agent-sdk` · blog · 2025 · Building agents with the Claude Agent SDK — Anthropic；工程博客（一手）；agent loop、工具与权限 https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `codeact-2024` · paper · 2024 · Executable Code Actions Elicit Better LLM Agents — Xingyao Wang, Yangyi Chen, Lifan Yuan et al.；同行评议（ICML 2024）；可执行代码动作提升 LLM Agent https://arxiv.org/abs/2402.01030v4

单元绑定来源：
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `anthropic-agent-sdk` · blog · 2025 · Building agents with the Claude Agent SDK — Anthropic；工程博客（一手）；agent loop、工具与权限 https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `code-as-harness-2026` · paper · 2026 · Code as Agent Harness — Xuying Ning et al.；预印本；把代码作为 Agent 推理、行动与验证的载体 https://arxiv.org/abs/2605.18747
- `codeact-2024` · paper · 2024 · Executable Code Actions Elicit Better LLM Agents — Xingyao Wang, Yangyi Chen, Lifan Yuan et al.；同行评议（ICML 2024）；可执行代码动作提升 LLM Agent https://arxiv.org/abs/2402.01030v4
- `deepresearcher-2025` · paper · 2025 · DeepResearcher: Scaling Deep Research via Reinforcement Learning in Real-world Environments — Yuxiang Zheng, Dayuan Fu, Xiangkun Hu et al.；同行评议（EMNLP 2025；arXiv 2025）；真实环境 RL 深度研究 https://arxiv.org/abs/2504.03160v4
- `full-duplex-bench-2025` · paper · 2025 · Full-Duplex-Bench: A Benchmark to Evaluate Full-duplex Spoken Dialogue Models on Turn-taking Capabilities — Guan-Ting Lin, Jiachen Lian, Tingle Li et al.；同行评议（ASRU 2025）；全双工语音对话轮次转换能力评测 https://arxiv.org/abs/2503.04721v3
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `livelock-2026` · paper · 2026 · Livelock in the Agent Harness: Delegation-Induced Liveness Failure in LLM Systems — Mohammad Hasan et al.；预印本；委派诱导的 harness 活锁失败 https://arxiv.org/abs/2612.09306
- `temporal-docs` · docs · 2025 · Temporal Documentation — Temporal Technologies；官方文档；durable execution、工作流历史与重试 https://docs.temporal.io/

## 技术演进上下文

- 阶段「问题背景」：模型 API 单轮生成文本，而真实任务需要访问文件、数据库、浏览器与外部服务；最原始的工具调用只是把模型输出解析为函数请求，缺少循环、权限与失败处理。（局限：一次性调用无法完成多步任务，错误与副作用不可控。）
- 阶段「理论基础」：ReAct 的推理-行动交错、Toolformer 的自监督工具学习与函数调用 schema 提供了理论基础：把工具使用建模为序列决策，并以结构化接口约束参数与结果。（局限：工具定义与模型训练耦合，缺少统一协议和运行时保障。）
- 阶段「早期方法」：早期 Agent 用自主循环与 prompt 串联，工具以手写函数注册；工作流框架把状态与分支显式化，开放平台把执行环境与事件流结合，开始形成控制层雏形。（局限：循环缺少预算、权限与恢复机制，长任务容易失控。）
- 阶段「当前主流」：当前主流 harness 组合事件循环或状态机、按需工具目录、上下文压缩与工件、权限审批、检查点与验证器；Coding Agent 在 SWE-bench 等任务上成为代表性落地形态。（局限：评测仍集中于终态成功率，可靠性、成本与长任务一致性覆盖不足。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：核心阶段 · 规划、记忆与工具调用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- Agent Infra 工程师（`agent-infra`）：核心阶段 · Harness 运行时集成
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
