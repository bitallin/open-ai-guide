# 写作简报 · 工具定义与函数调用

- 主题 ID：`agt.harness.tools`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/tools.md`
- 单元目录：`src/content/handbook/agents/harness/tools/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop
- 相关主题：app.prompt.structured, agt.harness.protocols, agt.harness.permissions
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

工具是 harness 暴露给模型的受控能力；本主题覆盖工具 schema 设计、函数调用解析与参数校验、错误处理与重试，以及大规模工具集下的检索与选择。

## 本模块知识单元（按顺序写独立文件）

### 1. 工具定义与 JSON Schema（`agt.harness.tools.schema`）
- 文件：`src/content/handbook/agents/harness/tools/schema.md`
- order：1
- 摘要：工具定义以名称、描述与参数 schema 暴露给模型；清晰命名、最小参数集、强类型与枚举约束能显著降低参数错误与歧义。
- 必须覆盖的要点：
  - 名称与描述告诉模型何时用，schema 约束怎么用
  - 参数尽量扁平、必填明确，避免深层嵌套与模糊字段
  - JSON Schema 或结构化输出可把参数校验前移到生成阶段
  - 工具数量与描述长度会占用上下文，需要分组或按需暴露
- 绑定来源 ID：anthropic-tools、json-schema

### 2. 函数调用解析与参数校验（`agt.harness.tools.call-parse`）
- 文件：`src/content/handbook/agents/harness/tools/call-parse.md`
- order：2
- 摘要：模型返回的函数调用需由 harness 解析、对照 schema 校验并补全默认值；非法参数应在执行前被拒绝并返回可纠正的错误信息。
- 必须覆盖的要点：
  - 解析输出并绑定到工具名与参数对象，拒绝未注册工具
  - 执行前做 JSON Schema 校验、类型转换与业务规则检查
  - 校验失败返回结构化错误，让模型在下一轮修正参数
  - 原生 tool use 接口支持单次响应中的多个并行调用
- 绑定来源 ID：claude-tool-use-docs、openai-agents-sdk

### 3. 错误处理与重试语义（`agt.harness.tools.errors`）
- 文件：`src/content/handbook/agents/harness/tools/errors.md`
- order：3
- 摘要：工具错误分为参数错误、权限错误、瞬时故障与永久故障；harness 需区分可重试与不可重试，返回机器可读错误并避免盲目重试。
- 必须覆盖的要点：
  - 瞬时错误如超时、限流可用指数退避重试，写操作配幂等键
  - 永久错误如 4xx 或 schema 不匹配直接返回并触发改参数
  - 错误信息应包含 cause、可操作建议与是否可重试
  - MCP 故障注入研究表明模型规模不能替代故障容忍设计
  - 永久/瞬态/间歇故障分类与重试边界；MCP 故障注入表明规模不能替代容错
- 绑定来源 ID：mcp-faults-2026

### 4. 工具检索与选择（`agt.harness.tools.retrieval`）
- 文件：`src/content/handbook/agents/harness/tools/retrieval.md`
- order：4
- 摘要：当工具目录很大时，把所有 schema 塞进上下文既昂贵又降低选择准确率；工具检索、分组路由与代码模式可缩减候选集。
- 必须覆盖的要点：
  - 基于语义检索按任务召回相关工具子集
  - Gorilla 用检索增强的 API 选择，ToolLLM 训练大规模 API 调用
  - 路由层预选工具子集，或用代码模式以脚本组合工具
  - 工具文档即检索语料，描述质量直接影响召回与误选
  - 2024+ 工具目录膨胀、MCP 工具发现、权限标注与按需暴露；语义检索之外需分组路由
- 绑定来源 ID：gorilla-2023、toolllm-2023、anthropic-tools、openai-function-calling、toolpriv-2026

### 5. 工具学习与自我调用（`agt.harness.tools.learning`）
- 文件：`src/content/handbook/agents/harness/tools/learning.md`
- order：5
- 摘要：工具使用能力既可经提示与少量示例激发，也可通过训练让模型学会何时调用、如何构造参数并在失败后修正。
- 必须覆盖的要点：
  - Toolformer 以自监督方式标注 API 调用并微调模型
  - 函数调用训练数据包含轨迹、参数与错误恢复样本
  - 模型需要判断需要工具与直接回答之间的边界
  - 工具集变化时需持续评测与再训练，避免过时工具偏好
  - 2025 工具使用 RL（Search-R1、ReTool）与 Agentic RL；工具集变化需持续评测
- 绑定来源 ID：toolformer-2023、search-r1-2025、re-tool-2025、agentic-rl-survey-2025、r1-searcher-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-tools` · blog · 2025 · Writing effective tools for agents — Anthropic；工程博客（一手）；工具设计与评测原则 https://www.anthropic.com/engineering/writing-tools-for-agents
- `claude-tool-use-docs` · docs · 2024 · Tool use with Claude — Anthropic；官方文档；工具 schema、tool use 与错误处理 https://docs.claude.com/en/docs/agents-and-tools/tool-use/overview
- `toolformer-2023` · paper · 2023 · Toolformer: Language Models Can Teach Themselves to Use Tools — Timo Schick et al.；同行评议（NeurIPS 2023）；自监督工具调用学习 https://arxiv.org/abs/2302.04761
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；预印本；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516

单元绑定来源：
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `anthropic-tools` · blog · 2025 · Writing effective tools for agents — Anthropic；工程博客（一手）；工具设计与评测原则 https://www.anthropic.com/engineering/writing-tools-for-agents
- `claude-tool-use-docs` · docs · 2024 · Tool use with Claude — Anthropic；官方文档；工具 schema、tool use 与错误处理 https://docs.claude.com/en/docs/agents-and-tools/tool-use/overview
- `gorilla-2023` · paper · 2023 · Gorilla: Large Language Model Connected with Massive APIs — Shishir G. Patil et al.；同行评议（NeurIPS 2024）；检索增强的 API 调用 https://arxiv.org/abs/2305.15334
- `json-schema` · standard · 2020 · JSON Schema — JSON Schema Org；标准；工具参数与结构化输出的 schema 约束 https://json-schema.org/
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `r1-searcher-2025` · paper · 2025 · R1-Searcher: Incentivizing the Search Capability in LLMs via Reinforcement Learning — Huatong Song, Jinhao Jiang, Yingqian Min et al.；预印本；RL 激励搜索 https://arxiv.org/abs/2503.05592v2
- `re-tool-2025` · paper · 2025 · ReTool: Reinforcement Learning for Strategic Tool Use in LLMs — Jiazhan Feng et al.；预印本；代码执行工具的战略性使用 https://arxiv.org/abs/2504.11536
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `toolformer-2023` · paper · 2023 · Toolformer: Language Models Can Teach Themselves to Use Tools — Timo Schick et al.；同行评议（NeurIPS 2023）；自监督工具调用学习 https://arxiv.org/abs/2302.04761
- `toolllm-2023` · paper · 2023 · ToolLLM: Facilitating Large Language Models to Master 16000+ Real-world APIs — Yujia Qin et al.；同行评议（ICLR 2024）；大规模 API 工具学习与检索 https://arxiv.org/abs/2307.16789
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；预印本；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023

## 技术演进上下文

- 阶段「问题背景」：模型 API 单轮生成文本，而真实任务需要访问文件、数据库、浏览器与外部服务；最原始的工具调用只是把模型输出解析为函数请求，缺少循环、权限与失败处理。（局限：一次性调用无法完成多步任务，错误与副作用不可控。）
- 阶段「理论基础」：ReAct 的推理-行动交错、Toolformer 的自监督工具学习与函数调用 schema 提供了理论基础：把工具使用建模为序列决策，并以结构化接口约束参数与结果。（局限：工具定义与模型训练耦合，缺少统一协议和运行时保障。）
- 阶段「当前主流」：当前主流 harness 组合事件循环或状态机、按需工具目录、上下文压缩与工件、权限审批、检查点与验证器；Coding Agent 在 SWE-bench 等任务上成为代表性落地形态。（局限：评测仍集中于终态成功率，可靠性、成本与长任务一致性覆盖不足。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：核心阶段 · 规划、记忆与工具调用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- Agent Infra 工程师（`agent-infra`）：核心阶段 · Harness 运行时集成
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
