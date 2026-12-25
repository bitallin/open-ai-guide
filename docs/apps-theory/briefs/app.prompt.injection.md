# 写作简报 · 提示注入与不可信输入

- 主题 ID：`app.prompt.injection`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/injection.md`
- 单元目录：`src/content/handbook/apps/prompt/injection/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：ev.safe.attack, app.rag.production, app.prompt.workflow
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

提示注入把恶意指令混入用户输入、网页、文档、工具结果或协议资源，诱导模型越权或泄露信息；防御需要隔离不可信内容、最小权限、设计级能力控制与系统监控，而非只靠提示词提醒。

## 本模块知识单元（按顺序写独立文件）

### 1. 直接注入与越狱（`app.prompt.injection.direct`）
- 文件：`src/content/handbook/apps/prompt/injection/direct.md`
- order：1
- 摘要：直接注入发生在用户可控制的输入中，通过角色扮演、指令覆盖或编码绕过模型的安全与任务约束。
- 必须覆盖的要点：
  - 攻击模板包括忽略先前指令、伪造系统或开发者消息与多轮渐进诱导
  - 越狱与注入共享指令层级混淆，但目标分别偏向绕过安全与劫持任务
  - 提示层防御（分界标记、拒绝规则）可被改写和翻译绕过，只能降低风险
  - 需结合输入分类器、输出过滤与速率限制，并记录攻击样例
  - 直接注入常与越狱、系统提示泄露组合；模型级拒答不可靠，需指令-数据分割、输出约束与行为监控共同使用
- 绑定来源 ID：promptinject-2022、prompt-injection-bench-2023、prompt-injection-protocol-2025、agentdojo-2024

### 2. 间接注入与数据通道（`app.prompt.injection.indirect`）
- 文件：`src/content/handbook/apps/prompt/injection/indirect.md`
- order：2
- 摘要：间接注入把恶意指令藏在模型将读取的网页、邮件、文件或工具返回中，模型在处理内容时可能被劫持。
- 必须覆盖的要点：
  - Greshake et al. 展示了检索内容、邮件与网页如何远程操纵应用行为
  - 攻击可利用隐藏文本、注释与多模态内容，绕过仅检查用户输入的方案
  - RAG、浏览器与邮件助手是高风险入口，必须把外部内容视为不可信数据
  - 评估应使用含真实工具与动态攻击的基准，而非仅测试静态短语
  - 检索文档、网页、邮件、工具返回与 MCP 资源都可能携带间接注入；2025 综述把威胁扩展到协议通道与工作流
- 绑定来源 ID：indirect-inject-2023、agentdojo-2024、prompt-injection-protocol-2025、mcp-security-survey-2025

### 3. 不可信内容隔离与最小权限（`app.prompt.injection.isolation`）
- 文件：`src/content/handbook/apps/prompt/injection/isolation.md`
- order：3
- 摘要：隔离策略把不可信内容放入明确的数据区，禁止其改变系统规则或触发高权限动作，并用能力边界限制损害。
- 必须覆盖的要点：
  - 用结构化标记与转义区分数据与指令，避免把外部文本拼进系统提示
  - 工具与数据访问遵循最小权限，高危操作需人工审批或二次确认
  - 关键凭据不进入模型上下文，工具网关按会话与租户隔离权限
  - StruQ 等结构化查询防御可降低注入成功率，但并非绝对保证
  - CaMeL 用能力控制与信息流隔离实现设计级防御，StruQ 用结构化查询分离指令与数据；隔离会牺牲可用性与延迟
- 绑定来源 ID：struq-2024、anthropic-agents-2024、camel-2025

### 4. 检测、审计与红队（`app.prompt.injection.monitoring`）
- 文件：`src/content/handbook/apps/prompt/injection/monitoring.md`
- order：4
- 摘要：注入防御需要持续检测、审计与红队评估；把攻击成功、越权尝试与数据外泄纳入监控指标。
- 必须覆盖的要点：
  - 对输入输出做注入检测与敏感信息脱敏，命中后阻断或降级处理
  - 记录工具调用链、权限变更与外部内容来源，支持事后追溯
  - 红队使用自动攻击生成与真实应用环境，定期更新绕过样本
  - 用成功率、误报率与任务完成率联合评估防御，避免只追求拦截率
  - 动态基准（AgentDojo）与分类器监控需面对自适应攻击与误报成本；NIST 防御分类修订强调纵深防御而非单一检测器
- 绑定来源 ID：prompt-injection-bench-2023、agentdojo-2024、nist-prompt-injection-taxonomy-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `indirect-inject-2023` · paper · 2023 · Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection — Kai Greshake et al.；同行评议；间接提示注入 https://arxiv.org/abs/2302.12173
- `promptinject-2022` · paper · 2022 · Ignore Previous Prompt: Attack Techniques For Language Models — Fábio Perez et al.；研讨会论文；直接提示注入 https://arxiv.org/abs/2211.09527
- `owasp-llm-top10` · standard · 2025 · OWASP Top 10 for LLM Applications — OWASP GenAI Security Project；行业标准/清单；LLM 应用十大风险 https://owasp.org/www-project-top-10-for-large-language-model-applications/
- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；预印本；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2

单元绑定来源：
- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；预印本；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `indirect-inject-2023` · paper · 2023 · Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection — Kai Greshake et al.；同行评议；间接提示注入 https://arxiv.org/abs/2302.12173
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `prompt-injection-bench-2023` · paper · 2023 · Formalizing and Benchmarking Prompt Injection Attacks and Defenses — Liu et al.；同行评议；提示注入攻击与防御基准 https://arxiv.org/abs/2310.12815
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `promptinject-2022` · paper · 2022 · Ignore Previous Prompt: Attack Techniques For Language Models — Fábio Perez et al.；研讨会论文；直接提示注入 https://arxiv.org/abs/2211.09527
- `struq-2024` · paper · 2024 · StruQ: Defending Against Prompt Injection with Structured Queries — Chen et al.；同行评议；结构化查询隔离防御 https://arxiv.org/abs/2402.06363

## 技术演进上下文

- 阶段「核心瓶颈」：当任务进入长上下文、多轮对话与外部数据，信息位置偏置、窗口预算、格式漂移和提示注入成为主要瓶颈；模型对上下文中间证据利用差，单次提示难以可靠完成多步工作。（局限：简单加长上下文与堆叠指令会抬高成本与噪声，且提示层无法解决知识时效、权限与可验证性问题。）
- 阶段「前沿探索」：前沿聚焦面向智能体的上下文工程（压缩、记忆、工件与子代理）、长时程上下文管理、自动提示与程序优化、以及提示注入的隔离与形式化防御，并开始量化位置利用与 token 预算。 2025–2026 年的 GEPA 反思式进化、ACON 上下文压缩、CaMeL 设计级隔离与 Context Rot 评测把上下文工程从经验技巧推进到可量化、可防御的系统问题。（局限：自动优化易过拟合评测集，注入防御尚无完备保证，压缩对忠实性与关键细节的影响仍缺稳定验证。）
- 阶段「开放问题」：该领域仍待回答：在固定 token 预算与延迟目标下如何选择指令、示例与证据的配比；长上下文中间信息利用率能否稳定提升；工具可写场景下的注入防御下限；以及工作流与 Agent 的任务边界。 2025 年后还须在真实 token 预算与推理模型条件下回答：自动优化如何避免过拟合评测器、上下文压缩如何保持引用忠实、以及设计级隔离的可用性代价。（局限：这些问题缺少统一基准与成本模型，结论常随模型版本和任务分布漂移。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：核心阶段 · 上下文、工作流与安全
- Agent 应用工程师（`agent-app`）：进阶 · 产品安全与交付
- AI 评估与安全工程师（`eval-safety`）：进阶 · 隐私与应用安全

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
