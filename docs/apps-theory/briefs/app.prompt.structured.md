# 写作简报 · 结构化输出与约束

- 主题 ID：`app.prompt.structured`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/structured.md`
- 单元目录：`src/content/handbook/apps/prompt/structured/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：app.prompt.workflow, app.rag.agentic
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

结构化输出让模型生成可被程序消费的 JSON、枚举或工具调用参数；路径从提示要求、模式校验到受限解码与函数调用，核心是正确性、延迟与表达力的权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. JSON Schema 与输出契约（`app.prompt.structured.schema`）
- 文件：`src/content/handbook/apps/prompt/structured/schema.md`
- order：1
- 摘要：用 JSON Schema、类型定义与枚举显式描述字段、必填项与取值范围，把自然语言要求变成机器可校验的契约。
- 必须覆盖的要点：
  - 字段命名、类型、枚举与必填约束应在模式中声明，而非只在提示里口头要求
  - 嵌套与可选字段会增加模型出错面，模式应尽量扁平并给出示例值
  - 结构化输出需经过模式校验与业务规则校验，失败进入重试或降级
  - 模式版本需随接口演进管理，避免下游解析器与提示脱节
- 绑定来源 ID：json-schema、openai-structured-outputs

### 2. 受限解码与语法约束（`app.prompt.structured.decoding`）
- 文件：`src/content/handbook/apps/prompt/structured/decoding.md`
- order：2
- 摘要：受限解码在每一步屏蔽不符合语法或模式的 token，使输出在采样阶段即满足 JSON、正则或上下文无关文法。
- 必须覆盖的要点：
  - 语法引导解码把 JSON schema 转为状态机，在词表上掩码非法 token
  - 实现需处理 tokenizer 边界对齐与预计算掩码，否则引入额外延迟
  - 受限解码保证语法合法但不保证语义正确，仍需字段级校验
  - 对开放文本字段保留自由生成，避免过度约束造成内容质量下降
  - XGrammar 等语法引擎用预计算 token 掩码与持久化栈降低受限解码开销，但只保证语法合法，不保证语义正确
- 绑定来源 ID：grammar-decoding-2023、outlines-2023、xgrammar-2024

### 3. 函数调用与工具参数（`app.prompt.structured.tools`）
- 文件：`src/content/handbook/apps/prompt/structured/tools.md`
- order：3
- 摘要：函数调用把工具名、参数模式与调用意图绑定到模型输出，使模型能在生成中选择调用并填写结构化参数。
- 必须覆盖的要点：
  - 工具描述与参数模式是模型决策的一部分，名称清晰、粒度单一比数量堆叠重要
  - 模型可能编造参数、选错工具或不调用，需要校验、重试与权限控制
  - 工具结果回填后应标记来源与错误状态，防止把异常输出当事实
  - 并行调用、流式参数与部分失败需要编排层的状态管理
  - 工具描述与参数模式是模型决策的一部分；MCP 等协议把发现、调用与权限边界标准化（协议架构归 Agent Harness 工具协议主题）
- 绑定来源 ID：openai-function-calling、anthropic-tool-use、anthropic-tools、mcp-security-survey-2025

### 4. 解析、重试与容错（`app.prompt.structured.validation`）
- 文件：`src/content/handbook/apps/prompt/structured/validation.md`
- order：4
- 摘要：结构化管道必须处理截断、字段缺失、类型错误与模式漂移；用校验器、修复提示与降级输出保证下游稳定。
- 必须覆盖的要点：
  - 先做语法解析再按 schema 校验，区分可修复错误与不可恢复失败
  - 重试时附带具体错误路径与合法示例，通常比原样重试更有效
  - 对长输出设置字段级流式解析与完整性检查，防止半截 JSON
  - 高价值流程保留人工复核或安全默认值，避免错误结构进入写操作
  - 解析失败需区分语法错误与业务约束错误，采用有上限的重试或修复，并保留原始输出用于审计
- 绑定来源 ID：openai-structured-outputs、anthropic-structured-outputs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `openai-structured-outputs` · docs · 2025 · Structured Outputs guide — OpenAI；官方文档；JSON Schema 约束输出（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/structured-outputs
- `grammar-decoding-2023` · paper · 2023 · Grammar-Constrained Decoding for Structured NLP Tasks without Finetuning — Geng et al.；同行评议；文法引导受限解码 https://arxiv.org/abs/2305.13971
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `xgrammar-2024` · paper · 2024 · XGrammar: Flexible and Efficient Structured Generation Engine for Large Language Models — Yixin Dong, Charlie F. Ruan, Yaxing Cai et al.；同行评议（MLSys 2025）；语法约束解码引擎 https://arxiv.org/abs/2411.15100v3
- `anthropic-tools` · blog · 2025 · Writing effective tools for agents — Anthropic；工程博客（一手）；工具设计与评测原则 https://www.anthropic.com/engineering/writing-tools-for-agents

单元绑定来源：
- `anthropic-structured-outputs` · docs · 2025 · Structured outputs — Anthropic；官方文档；结构化输出与 schema https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs
- `anthropic-tool-use` · docs · 2025 · Tool use with Claude — Anthropic；官方文档；工具定义与调用协议 https://docs.anthropic.com/en/docs/build-with-claude/tool-use/overview
- `anthropic-tools` · blog · 2025 · Writing effective tools for agents — Anthropic；工程博客（一手）；工具设计与评测原则 https://www.anthropic.com/engineering/writing-tools-for-agents
- `grammar-decoding-2023` · paper · 2023 · Grammar-Constrained Decoding for Structured NLP Tasks without Finetuning — Geng et al.；同行评议；文法引导受限解码 https://arxiv.org/abs/2305.13971
- `json-schema` · standard · 2020 · JSON Schema — JSON Schema Org；标准；工具参数与结构化输出的 schema 约束 https://json-schema.org/
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `openai-structured-outputs` · docs · 2025 · Structured Outputs guide — OpenAI；官方文档；JSON Schema 约束输出（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/structured-outputs
- `outlines-2023` · paper · 2023 · Efficient Guided Generation for Large Language Models — Willard, Louf；预印本；基于有限状态机的结构化生成 https://arxiv.org/abs/2307.09702
- `xgrammar-2024` · paper · 2024 · XGrammar: Flexible and Efficient Structured Generation Engine for Large Language Models — Yixin Dong, Charlie F. Ruan, Yaxing Cai et al.；同行评议（MLSys 2025）；语法约束解码引擎 https://arxiv.org/abs/2411.15100v3

## 技术演进上下文

- 阶段「核心瓶颈」：当任务进入长上下文、多轮对话与外部数据，信息位置偏置、窗口预算、格式漂移和提示注入成为主要瓶颈；模型对上下文中间证据利用差，单次提示难以可靠完成多步工作。（局限：简单加长上下文与堆叠指令会抬高成本与噪声，且提示层无法解决知识时效、权限与可验证性问题。）
- 阶段「技术突破」：结构化输出、函数调用与受限解码让模型结果可被程序消费；上下文工程把窗口当预算，结合压缩、分段与检索；APE、DSPy 把提示变成可搜索与可编译程序，工作流把单次调用扩展为可校验流程。（局限：受限解码只保语法不保语义，优化与编排引入新组件和失效模式，评测与调试成本上升。）
- 阶段「当前主流」：当前主流是“系统提示 + 少量示例 + 结构化输出与工具调用 + 检索上下文 + 评测门禁”的组合：提示与模型版本被版本化管理，关键链路用确定性编排，失败时回退人工或更强模型。（局限：提示与模型版本强耦合，升级即回归；长尾失败与注入风险仍靠工程兜底，缺乏形式保证。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：进阶 · 查询理解与提示工程
- LLM 应用工程师（`llm-app`）：核心阶段 · 提示、调用与结构化输出
- Agent 应用工程师（`agent-app`）：核心阶段 · Agent 概念与基础范式

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
