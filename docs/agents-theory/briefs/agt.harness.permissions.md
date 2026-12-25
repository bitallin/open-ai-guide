# 写作简报 · 权限、审批与安全边界

- 主题 ID：`agt.harness.permissions`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/permissions.md`
- 单元目录：`src/content/handbook/agents/harness/permissions/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools
- 相关主题：agt.infra.security, ev.safe.agent, app.prompt.injection, ev.safe.attack
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Harness 在模型与真实副作用之间执行最小权限、审批与沙箱边界：区分可信与不可信输入，限制工具与文件访问，让不可逆操作需人类确认，并防御提示注入。

## 本模块知识单元（按顺序写独立文件）

### 1. 最小权限与工具授权（`agt.harness.permissions.least-privilege`）
- 文件：`src/content/handbook/agents/harness/permissions/least-privilege.md`
- order：1
- 摘要：每个工具与凭据只授予完成任务所需的最小范围；读/写、本地/远端、单次/持久权限需分级，避免模型选择权限过高的工具。
- 必须覆盖的要点：
  - 按动作与资源划分 scope，默认拒绝而非默认允许
  - 凭据短期化、按任务下发，避免长期密钥进入上下文
  - 工具目录显式标注权限等级，减少过度权限选择
  - 网络与文件访问采用白名单，限制外泄通道
  - 模型倾向选择权限过高的工具（ToolPrivBench），需要权限等级标注与运行时策略
- 绑定来源 ID：toolpriv-2026、mcp-security-survey-2025

### 2. 审批与人类确认（`agt.harness.permissions.approval`）
- 文件：`src/content/handbook/agents/harness/permissions/approval.md`
- order：2
- 摘要：对不可逆、高成本或涉及外部系统的动作，harness 在执行前暂停并请求人类确认；审批应展示动作、参数、影响范围与预期结果。
- 必须覆盖的要点：
  - 审批点：写文件、发消息、支付、删除、部署与访问敏感数据
  - human-in-the-loop 状态可持久化中断，支持异步恢复
  - 审批粒度与批量：避免确认疲劳，同时保留高风险闸门
  - LangGraph interrupts 与 Agents SDK guardrails 提供机制
- 绑定来源 ID：langgraph-interrupts、openai-agents-sdk

### 3. 不可信输入与提示注入（`agt.harness.permissions.untrusted`）
- 文件：`src/content/handbook/agents/harness/permissions/untrusted.md`
- order：3
- 摘要：网页、文件、工具返回与用户内容均可能携带指令；harness 需在数据与指令之间建立边界，不把不可信内容当作高优先级指令执行。
- 必须覆盖的要点：
  - 间接提示注入：外部内容诱导 Agent 泄露数据或调用敏感工具
  - CaMeL 以能力与数据流控制把不可信数据与行动隔离
  - 注入基准显示现有 Agent 在多类间接注入下普遍脆弱
  - 缓解：来源标注、内容净化、权限隔离与执行前策略检查
  - 间接注入基准 AgentDojo/InjecAgent 与协议层注入；CaMeL 用能力与数据流做设计级隔离
- 绑定来源 ID：camel-2025、injecagent-2024、agentdojo-2024、prompt-injection-protocol-2025

### 4. 沙箱与安全边界（`agt.harness.permissions.sandbox-boundary`）
- 文件：`src/content/handbook/agents/harness/permissions/sandbox-boundary.md`
- order：4
- 摘要：Harness 级权限控制规定能调用什么，基础设施级沙箱保证即使越权也受限：文件系统、网络、进程与资源配额共同构成隔离边界。
- 必须覆盖的要点：
  - harness 内做策略判定，infra 侧做容器、虚拟机或微 VM 隔离
  - 文件系统只挂载任务工作区，网络默认关闭或走代理白名单
  - 限制 CPU、内存与执行时间，防止失控循环与资源耗尽
  - 执行环境可丢弃并从干净快照重建，降低持久化污染
  - 引擎级沙箱比较、网络/文件边界与可丢弃执行环境
- 绑定来源 ID：toolemu-2023、anthropic-agent-sdk、ai-code-sandboxes-2026

### 5. 运行时护栏与输出校验（`agt.harness.permissions.guardrails`）
- 文件：`src/content/handbook/agents/harness/permissions/guardrails.md`
- order：5
- 摘要：权限规则约束 Agent 能调用什么，护栏则在输入、工具调用与输出路径上执行策略检查与内容校验；两者叠加构成纵深防御，但需控制误报、延迟与自适应绕过风险。
- 必须覆盖的要点：
  - 三层护栏：输入（注入/越狱/敏感信息）、工具调用（参数与权限）、输出（格式/PII/有害内容）
  - 声明式策略与可编程 rail（如 NeMo Guardrails）；动作可拒绝、改写、脱敏或升级人工
  - 输出校验：JSON Schema、引用与事实校验、敏感数据过滤
  - 误报与过度拒绝会损害可用性；护栏不能替代沙箱与最小权限
  - 护栏自身需评测召回率、误报率、延迟与对抗绕过
- 绑定来源 ID：guardrails-2024、nemo-guardrails-2023、openai-agents-sdk、mcp-security-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；预印本；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `langgraph-interrupts` · docs · 2024 · LangGraph: Human-in-the-loop / Interrupts — LangChain；官方文档；中断、审批与恢复 https://docs.langchain.com/oss/python/langgraph/interrupts
- `injecagent-2024` · paper · 2024 · InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents — Qiusi Zhan et al.；同行评议（ACL Findings）；间接提示注入基准 https://arxiv.org/abs/2403.02691
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501

单元绑定来源：
- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `anthropic-agent-sdk` · blog · 2025 · Building agents with the Claude Agent SDK — Anthropic；工程博客（一手）；agent loop、工具与权限 https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；预印本；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `injecagent-2024` · paper · 2024 · InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents — Qiusi Zhan et al.；同行评议（ACL Findings）；间接提示注入基准 https://arxiv.org/abs/2403.02691
- `langgraph-interrupts` · docs · 2024 · LangGraph: Human-in-the-loop / Interrupts — LangChain；官方文档；中断、审批与恢复 https://docs.langchain.com/oss/python/langgraph/interrupts
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `toolemu-2023` · paper · 2023 · Identifying the Risks of LM Agents with an LM-Emulated Sandbox — Yangjun Ruan et al.；同行评议（ICLR 2024）；工具 Agent 风险仿真 https://arxiv.org/abs/2309.15817
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；预印本；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023

## 技术演进上下文

- 阶段「方法分化」：路线分化：一是持久化执行路线（Temporal、检查点、事件日志、幂等与对账）；二是安全边界路线（CaMeL、审批、沙箱与注入防御）；三是专用 Agent 路线（Coding Agent 与 Computer-Use Agent）；四是子代理隔离路线。（局限：不同路线的延迟、成本与实现复杂度不同，缺少统一评估口径。）
- 阶段「开放问题」：开放问题包括：如何在不可信输入与工具生态中保证权限最小化与可验证边界；如何以可接受成本提供长任务级持久化与幂等；以及如何衡量 harness 对模型能力的增益与稳定性。（局限：缺少跨实现的标准化基准、预算归一化方法与形式化保证。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：核心阶段 · 上下文、权限与验证恢复
- Agent Infra 工程师（`agent-infra`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
