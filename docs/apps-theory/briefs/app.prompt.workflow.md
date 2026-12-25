# 写作简报 · 从提示到工作流

- 主题 ID：`app.prompt.workflow`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/workflow.md`
- 单元目录：`src/content/handbook/apps/prompt/workflow/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics, app.prompt.structured
- 相关主题：app.rag.agentic, agt.harness.patterns, app.product.architecture
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

当单次提示不足以可靠完成任务时，需要把步骤、路由、工具、重试与人工介入编排为工作流；核心张力是可控性与灵活性的取舍，决定何时用确定性流程、何时交给自主 Agent。

## 本模块知识单元（按顺序写独立文件）

### 1. 提示链与步骤编排（`app.prompt.workflow.chain`）
- 文件：`src/content/handbook/apps/prompt/workflow/chain.md`
- order：1
- 摘要：把复杂任务拆成有明确输入输出的串联步骤，每步使用不同提示、模型或工具，降低单次上下文负担并便于检查。
- 必须覆盖的要点：
  - 提示链将规划、检索、生成与校验分步执行，中间产物可观测可重放
  - 每步应定义输入输出契约、失败码与超时，避免隐式状态传递
  - 并行分支（如多查询、多评估）降低延迟，但需合并与去重逻辑
  - 过度拆分增加调用成本与错误累积，需按任务复杂度权衡粒度
- 绑定来源 ID：anthropic-agents-2024、prompt-report-2024

### 2. 路由与分类（`app.prompt.workflow.routing`）
- 文件：`src/content/handbook/apps/prompt/workflow/routing.md`
- order：2
- 摘要：路由先用分类器或规则判断请求类型、难度与风险，再分派到合适的提示、模型、工具或人工队列。
- 必须覆盖的要点：
  - 路由器可基于规则、小模型或 LLM 分类，输出类别、置信度与兜底路径
  - 按难度分派不同规模模型可同时控制成本与质量，但误路由会伤害体验
  - 路由决策需要可解释与可审计，高频类目可缓存映射
  - 低置信度或高风险请求应升级到更强模型或人工，而非强行归类
- 绑定来源 ID：anthropic-agents-2024、route-llm-2024

### 3. 重试、校验与回退（`app.prompt.workflow.resilience`）
- 文件：`src/content/handbook/apps/prompt/workflow/resilience.md`
- order：3
- 摘要：工作流需处理模型超时、格式错误、工具失败与内容不安全等异常，通过校验、重试、降级与补偿保证结果。
- 必须覆盖的要点：
  - 区分瞬时错误（限流、网络）与语义错误（格式、事实），采用不同重试策略
  - 指数退避与抖动控制重试风暴，幂等键避免重复执行副作用
  - 校验器或评判模型触发定向重试，失败后回退到保守答案或人工
  - 多方案并行竞速或级联时，需设定成本上限与接受条件
- 绑定来源 ID：anthropic-rate-limits、anthropic-agents-2024

### 4. Human-in-the-loop 与审批（`app.prompt.workflow.hitl`）
- 文件：`src/content/handbook/apps/prompt/workflow/hitl.md`
- order：4
- 摘要：在不确定、高风险或不可逆步骤前插入人工审批、澄清与接管，把人的判断作为工作流的受控节点。
- 必须覆盖的要点：
  - 定义人工介入触发条件：低置信度、高金额、敏感操作或政策命中
  - 提供足够上下文、建议动作与差异对比，降低审批者的认知负担
  - 审批结果要回到状态机并记录理由，支持审计与后续学习
  - 人工节点引入延迟与吞吐瓶颈，需按风险分级设置服务时限
  - 审批需与权限系统、幂等和审计日志结合；中断后的恢复依赖持久化检查点与明确状态
- 绑定来源 ID：anthropic-agents-2024、langgraph-docs、langgraph-interrupts、langgraph-persistence

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `langgraph-interrupts` · docs · 2024 · LangGraph: Human-in-the-loop / Interrupts — LangChain；官方文档；中断、审批与恢复 https://docs.langchain.com/oss/python/langgraph/interrupts
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence

单元绑定来源：
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-rate-limits` · docs · 2025 · Rate limits — Anthropic；官方文档；速率限制与重试建议 https://docs.anthropic.com/en/api/rate-limits
- `langgraph-docs` · docs · 2026 · LangGraph Documentation — LangChain；官方文档；有状态图编排、检查点与人工介入 https://docs.langchain.com/oss/python/langgraph/overview
- `langgraph-interrupts` · docs · 2024 · LangGraph: Human-in-the-loop / Interrupts — LangChain；官方文档；中断、审批与恢复 https://docs.langchain.com/oss/python/langgraph/interrupts
- `langgraph-persistence` · docs · 2024 · LangGraph Persistence — LangChain；官方文档；检查点与线程级状态持久化 https://docs.langchain.com/oss/python/langgraph/persistence
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `route-llm-2024` · paper · 2024 · RouteLLM: Learning to Route LLMs with Preference Data — Ong et al.；同行评议；用偏好数据学习强弱模型路由 https://arxiv.org/abs/2406.18665

## 技术演进上下文

- 阶段「技术突破」：结构化输出、函数调用与受限解码让模型结果可被程序消费；上下文工程把窗口当预算，结合压缩、分段与检索；APE、DSPy 把提示变成可搜索与可编译程序，工作流把单次调用扩展为可校验流程。（局限：受限解码只保语法不保语义，优化与编排引入新组件和失效模式，评测与调试成本上升。）
- 阶段「方法分化」：方法分成几条路线：继续打磨提示与上下文（自动提示、压缩、缓存）、把复杂度交给工作流与工具、或用 RAG 替代无限长上下文；工程上依风险在确定性 workflow 与自主 Agent 之间分工。（局限：路线间缺少统一的成本-质量模型，组件叠加导致延迟、调试与归因困难。）
- 阶段「当前主流」：当前主流是“系统提示 + 少量示例 + 结构化输出与工具调用 + 检索上下文 + 评测门禁”的组合：提示与模型版本被版本化管理，关键链路用确定性编排，失败时回退人工或更强模型。（局限：提示与模型版本强耦合，升级即回归；长尾失败与注入风险仍靠工程兜底，缺乏形式保证。）
- 阶段「开放问题」：该领域仍待回答：在固定 token 预算与延迟目标下如何选择指令、示例与证据的配比；长上下文中间信息利用率能否稳定提升；工具可写场景下的注入防御下限；以及工作流与 Agent 的任务边界。 2025 年后还须在真实 token 预算与推理模型条件下回答：自动优化如何避免过拟合评测器、上下文压缩如何保持引用忠实、以及设计级隔离的可用性代价。（局限：这些问题缺少统一基准与成本模型，结论常随模型版本和任务分布漂移。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：核心阶段 · 上下文、工作流与安全
- Agent 应用工程师（`agent-app`）：核心阶段 · Agent 概念与基础范式

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
