# 写作简报 · 需求、交付与体验

- 主题 ID：`app.product.delivery`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/delivery.md`
- 单元目录：`src/content/handbook/apps/product/delivery/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.product.eval
- 相关主题：app.product.memory, app.rag.arch, ev.eval.agent, agt.infra.observability, ev.eval.stats
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

把 LLM 能力交付为产品，需要从真实问题定义需求、设计可纠错的交互、管理期望与不确定性，并以可观测性、评测门禁与迭代运营持续验证价值、可用性与成本。

## 本模块知识单元（按顺序写独立文件）

### 1. 需求定义与任务边界（`app.product.delivery.problem`）
- 文件：`src/content/handbook/apps/product/delivery/problem.md`
- order：1
- 摘要：先判断任务是否真的需要生成式模型：明确用户、场景、成功标准与失败代价，划清模型可自主与必须人工控制的边界。
- 必须覆盖的要点：
  - 用任务成功率、时间节省与错误成本定义问题，而非追逐模型能力
  - 判断容错度：高容错适合生成，低容错需检索、规则或人工复核
  - 明确输入缺失、长尾与多语言场景的处理策略
  - 先做小范围原型与基线对比，验证相对旧方案的真实增益
  - 问题定义需明确用户能力边界、失败代价与人工接管点，参照 People + AI Guidebook 的能力/置信度框架
- 绑定来源 ID：anthropic-agents-2024、apple-hig-ml、pair-guidebook、anthropic-develop-tests

### 2. 交互设计与期望管理（`app.product.delivery.ux`）
- 文件：`src/content/handbook/apps/product/delivery/ux.md`
- order：2
- 摘要：LLM 交互具有概率性与不可完全预知性，界面需通过渐进呈现、可编辑、可撤销与依据展示来建立信任。
- 必须覆盖的要点：
  - 流式展示生成过程，但提供停止、重新生成与编辑入口
  - 对不确定或检索得来的内容展示来源与置信提示，允许用户核实
  - 提供结构化输入与澄清问题，减少模糊需求导致的失败
  - 错误恢复优先于完美主义：让用户修正而非从头重来
  - 参照 People + AI Guidebook 与 HAX 人机交互准则，明确能力、置信度与人工接管入口
- 绑定来源 ID：apple-hig-ml、anthropic-agents-2024、pair-guidebook、microsoft-hax

### 3. 原型、实验与上线节奏（`app.product.delivery.iteration`）
- 文件：`src/content/handbook/apps/product/delivery/iteration.md`
- order：3
- 摘要：以原型验证流程、以影子模式或小流量评估质量，再分阶段上线；把用户反馈与失败案例纳入迭代闭环。
- 必须覆盖的要点：
  - 先用脚本与固定样例跑通端到端，再接入真实流量与权限
  - 影子模式并行比较新方案，观察差异后再切换
  - 建立发布检查清单：模型版本、提示、评测、监控与回滚
  - 每次迭代聚焦一个变量，控制变更范围以便归因
  - 先影子模式与小流量验证，再灰度放量；每次变更保留提示、模型与索引版本及回滚点
- 绑定来源 ID：promptfoo-docs、anthropic-develop-tests、pair-guidebook

### 4. 运营、成本与持续改进（`app.product.delivery.ops`）
- 文件：`src/content/handbook/apps/product/delivery/ops.md`
- order：4
- 摘要：上线后需持续监控质量、延迟、成本与用户满意度，建立反馈通道、事故响应与能力更新机制。
- 必须覆盖的要点：
  - 仪表盘同时展示 p95 延迟、错误率、token 成本与任务成功率
  - 按功能与租户核算成本，设置预算与异常用量告警
  - 收集用户评分、纠错与未解决请求，定期标注并回流评测
  - 跟进模型更新与供应商变更，做兼容性与回归评估
  - 线上以 SLO 管理延迟与可用性，追踪 token 成本与质量漂移；模型更新需回归与回滚
- 绑定来源 ID：anthropic-develop-tests、apple-hig-ml、otel-genai、sre-book、langfuse-docs

### 5. 可观测性、追踪与事故响应（`app.product.delivery.observability`）
- 文件：`src/content/handbook/apps/product/delivery/observability.md`
- order：5
- 摘要：上线后的 LLM 应用需要以 trace、指标与日志刻画每次调用、检索与工具的质量、延迟和成本；可观测性把离线评测与线上反馈连接起来，并为模型、提示或索引变更的事故响应提供证据链。
- 必须覆盖的要点：
  - 按 OpenTelemetry GenAI 语义约定记录 span、模型、token 用量、工具调用与检索来源，敏感内容需脱敏与采样
  - 仪表盘覆盖 p95/p99 延迟、TTFT、错误率、token 成本、检索命中与任务成功率，并按功能与租户归因
  - 把用户反馈、低评分与失败轨迹回流为回归用例，用在线评测与影子回放监控质量漂移
  - 建立告警、降级、回滚与无责复盘流程，变更前后保留提示、模型与索引版本及审计日志
- 绑定来源 ID：otel-genai、langfuse-docs、sre-book、anthropic-develop-tests、nist-sp-800-61r3

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `apple-hig-ml` · docs · 2025 · Human Interface Guidelines: Machine learning — Apple；官方设计指南；机器学习的交互与信任设计 https://developer.apple.com/design/human-interface-guidelines/machine-learning
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `pair-guidebook` · book · 2019 · People + AI Guidebook — Google PAIR；人机协作体验设计指南；能力、置信与反馈模式 https://pair.withgoogle.com/guidebook/
- `microsoft-hax` · docs · 2022 · Microsoft HAX Toolkit: Guidelines for Human-AI Interaction — Microsoft HAX；人机交互设计工具包；AI 交互模式与检查表 https://www.microsoft.com/en-us/haxtoolkit/
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `sre-book` · book · 2016 · Site Reliability Engineering: How Google Runs Production Systems — Beyer et al.；SRE 教材；SLI/SLO、监控、事故响应与复盘 https://sre.google/sre-book/table-of-contents/
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `anthropic-develop-tests` · docs · 2025 · Create strong empirical evaluations — Anthropic；官方文档；评测设计与 LLM 裁判 https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests

单元绑定来源：
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-develop-tests` · docs · 2025 · Create strong empirical evaluations — Anthropic；官方文档；评测设计与 LLM 裁判 https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests
- `apple-hig-ml` · docs · 2025 · Human Interface Guidelines: Machine learning — Apple；官方设计指南；机器学习的交互与信任设计 https://developer.apple.com/design/human-interface-guidelines/machine-learning
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `microsoft-hax` · docs · 2022 · Microsoft HAX Toolkit: Guidelines for Human-AI Interaction — Microsoft HAX；人机交互设计工具包；AI 交互模式与检查表 https://www.microsoft.com/en-us/haxtoolkit/
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `pair-guidebook` · book · 2019 · People + AI Guidebook — Google PAIR；人机协作体验设计指南；能力、置信与反馈模式 https://pair.withgoogle.com/guidebook/
- `promptfoo-docs` · docs · 2025 · Promptfoo documentation — Promptfoo；官方文档；提示评测、红队与 CI 集成 https://www.promptfoo.dev/
- `sre-book` · book · 2016 · Site Reliability Engineering: How Google Runs Production Systems — Beyer et al.；SRE 教材；SLI/SLO、监控、事故响应与复盘 https://sre.google/sre-book/table-of-contents/

## 技术演进上下文

- 阶段「方法分化」：架构分化为轻量 API 编排加托管能力与自建模型网关、推理两条路线；交互分化为聊天助手、嵌入式 copilot 与自动化代理；治理上出现集中平台团队与产品团队自治的取舍。（局限：自建带来运维与合规负担，托管受锁定与配额限制；代理化放大权限与不可预测风险。）
- 阶段「当前主流」：主流实践采用分层架构：统一模型网关、路由与回退、分层缓存、带权限的记忆与检索、离线与在线评测门禁、隐私与内容护栏，以及监控和成本归因。（局限：长尾失败与模型升级回归仍存在，跨供应商兼容与成本预测困难，用户信任依赖透明与可控。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：核心阶段 · 应用架构与交付
- Agent 应用工程师（`agent-app`）：进阶 · 产品安全与交付

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
