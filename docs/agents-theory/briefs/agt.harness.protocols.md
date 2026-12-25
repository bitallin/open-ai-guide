# 写作简报 · 工具协议与互操作

- 主题 ID：`agt.harness.protocols`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/protocols.md`
- 单元目录：`src/content/handbook/agents/harness/protocols/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools
- 相关主题：agt.infra.tools, agt.multi.protocols, app.product.architecture
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

工具协议标准化了模型、工具与外部服务之间的发现、调用与权限边界；本主题覆盖 MCP 的架构/资源/工具/提示、A2A 的智能体互操作、Agent Skills 以及 function calling 等接口约定。

## 本模块知识单元（按顺序写独立文件）

### 1. MCP 架构与能力原语（`agt.harness.protocols.mcp`）
- 文件：`src/content/handbook/agents/harness/protocols/mcp.md`
- order：1
- 摘要：Model Context Protocol 采用 client-server 架构：host 应用内运行 client，连接提供工具、资源与提示的 server；协议负责能力协商、消息格式与生命周期。
- 必须覆盖的要点：
  - 三类服务端原语：tools 可调用、resources 可读、prompts 模板
  - 客户端原语包括 sampling、roots 与 elicitation 等交互能力
  - 基于 JSON-RPC 的消息与能力协商，支持 stdio 与 HTTP 传输
  - 把 N×M 工具适配转为 MCP server 的标准化封装
  - 传输为 stdio 与 Streamable HTTP；2025-11-25 规范新增 Registry、Extensions、Tasks、Elicitation 与 Authorization 章节
- 绑定来源 ID：mcp-arch、mcp-spec

### 2. MCP 的安全与信任边界（`agt.harness.protocols.mcp-trust`）
- 文件：`src/content/handbook/agents/harness/protocols/mcp-trust.md`
- order：2
- 摘要：MCP 把外部服务接入模型上下文，也引入提示注入、越权工具与数据外泄风险；规范要求授权、用户同意与对 server 的信任管理。
- 必须覆盖的要点：
  - 传输授权与 OAuth 资源服务器语义，最小 scope 授权
  - 工具描述与返回内容可能携带不可信指令，需要隔离与标注
  - 客户端应对工具调用展示确认，并限制 roots 与文件系统边界
  - server 供应链可信性、版本与权限审计是部署要点
  - 工具投毒、跨 server 工具阴影与协议层提示注入构成供应链风险，需要来源审查与最小权限
- 绑定来源 ID：mcp-spec、agentdojo-2024、mcp-security-survey-2025、prompt-injection-protocol-2025、nist-prompt-injection-taxonomy-2026

### 3. A2A：智能体间互操作（`agt.harness.protocols.a2a`）
- 文件：`src/content/handbook/agents/harness/protocols/a2a.md`
- order：3
- 摘要：Agent2Agent（A2A）协议面向异构智能体之间的发现、任务委派与消息交换，定义 Agent Card、任务生命周期与流式或推送更新等接口。
- 必须覆盖的要点：
  - Agent Card 描述能力、技能、端点与认证要求，供发现
  - 任务有状态生命周期与 artifact 产出，支持长时异步
  - 基于 HTTP/JSON-RPC 与 SSE，支持多轮上下文与部分结果
  - 与 MCP 分工：MCP 连工具与资源，A2A 连智能体
- 绑定来源 ID：a2a-spec、mcp-arch

### 4. Agent Skills 与渐进式披露（`agt.harness.protocols.skills`）
- 文件：`src/content/handbook/agents/harness/protocols/skills.md`
- order：4
- 摘要：Agent Skills 以文件夹封装说明、脚本与资源，模型先读元数据、按需加载指令与文件；它把领域流程做成可组合、可版本化的人工制品。
- 必须覆盖的要点：
  - SKILL.md 提供名称、描述与操作指南，按需懒加载
  - 渐进式披露控制上下文占用，避免一次性注入全部流程
  - 技能可包含可执行脚本与参考文档，降低重复提示劳动
  - 技能来源需可信审查，防止恶意指令通过技能注入
  - 技能包可携带注入载荷，需来源审查、签名与权限最小化
- 绑定来源 ID：anthropic-skills-blog、claude-skills-docs、mcp-security-survey-2025、prompt-injection-protocol-2025

### 5. Function Calling 与结构化输出约定（`agt.harness.protocols.function-calling`）
- 文件：`src/content/handbook/agents/harness/protocols/function-calling.md`
- order：5
- 摘要：各家 API 的 function calling 以 JSON schema 声明工具，模型输出调用请求而非直接执行；结构化输出进一步约束响应格式，提升解析可靠性。
- 必须覆盖的要点：
  - OpenAI 等 API 的工具定义、tool_choice 与并行调用是通用约定
  - 严格 schema 的结构化输出减少解析失败与幻觉字段
  - harness 负责实际执行、权限检查与结果回填
  - 跨厂商差异需要适配层，MCP 等协议可降低耦合
  - 2025 严格结构化输出、tool_choice、并行调用与流式参数约定
- 绑定来源 ID：openai-structured-outputs-announcement、claude-tool-use-docs、openai-function-calling、openai-structured-outputs、anthropic-structured-outputs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mcp-arch` · docs · 2025 · Model Context Protocol: Architecture Overview — Anthropic / MCP Contributors；官方文档；host/client/server 架构与能力原语 https://modelcontextprotocol.io/docs/learn/architecture
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `a2a-spec` · standard · 2025 · Agent2Agent (A2A) Protocol Specification — A2A Project Contributors；开放协议规范；Agent Card、任务生命周期与流式交互 https://a2a-protocol.org/latest/specification/
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling

单元绑定来源：
- `a2a-spec` · standard · 2025 · Agent2Agent (A2A) Protocol Specification — A2A Project Contributors；开放协议规范；Agent Card、任务生命周期与流式交互 https://a2a-protocol.org/latest/specification/
- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `anthropic-skills-blog` · blog · 2025 · Equipping agents for the real world with Agent Skills — Anthropic；工程博客（一手）；Agent Skills 与渐进式披露 https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
- `anthropic-structured-outputs` · docs · 2025 · Structured outputs — Anthropic；官方文档；结构化输出与 schema https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs
- `claude-skills-docs` · docs · 2025 · Agent Skills — Anthropic；官方文档；SKILL.md 结构、加载与调用 https://code.claude.com/docs/en/skills
- `claude-tool-use-docs` · docs · 2024 · Tool use with Claude — Anthropic；官方文档；工具 schema、tool use 与错误处理 https://docs.claude.com/en/docs/agents-and-tools/tool-use/overview
- `mcp-arch` · docs · 2025 · Model Context Protocol: Architecture Overview — Anthropic / MCP Contributors；官方文档；host/client/server 架构与能力原语 https://modelcontextprotocol.io/docs/learn/architecture
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `openai-structured-outputs` · docs · 2025 · Structured Outputs guide — OpenAI；官方文档；JSON Schema 约束输出（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/structured-outputs
- `openai-structured-outputs-announcement` · blog · 2024 · Introducing Structured Outputs in the API — OpenAI；官方博客；JSON Schema 约束的结构化输出 https://openai.com/index/introducing-structured-outputs-in-the-api/
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2

## 技术演进上下文

- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- Agent Infra 工程师（`agent-infra`）：核心阶段 · Harness 运行时集成

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
