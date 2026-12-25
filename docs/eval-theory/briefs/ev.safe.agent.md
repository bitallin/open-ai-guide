# 写作简报 · Agent 安全与权限滥用

- 主题 ID：`ev.safe.agent`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/agent.md`
- 单元目录：`src/content/handbook/eval/safe/agent/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.attack
- 相关主题：agt.harness.permissions, ev.safe.defense, ev.eval.agent, agt.infra.security, ev.safe.control, ev.safe.multimodal
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent 把模型连接到工具、文件、网络与执行环境，攻击面从文本扩展到权限与副作用。主题覆盖间接提示注入、数据外传、工具误用、沙箱逃逸、最小权限、人类审批与设计级防御（如 CaMeL 的控制/数据流隔离），并关注工具供应链与多 Agent 传播风险。

## 本模块知识单元（按顺序写独立文件）

### 1. Agent 威胁模型：注入、数据外传与工具误用（`ev.safe.agent.threat`）
- 文件：`src/content/handbook/eval/safe/agent/threat.md`
- order：1
- 摘要：Agent 威胁模型要说明攻击者控制哪些数据源、Agent 有哪些权限、哪里有人类审批。间接注入经网页、邮件、文档和工具返回进入上下文，驱动非预期工具调用；后果包括数据外传、越权写入、破坏性操作与不受限代码执行。
- 必须覆盖的要点：
  - 间接注入通过网页、邮件、文档或工具返回进入上下文并驱动工具调用
  - 数据外传：把私有上下文编码进 URL、图片、邮件或第三方请求
  - 工具误用：越权读取、破坏性写入、批量发送与无限制代码执行
  - 威胁模型需明确攻击者控制的数据源、Agent 权限与人类审批点
  - 2024–2026 Agent 安全基准扩展到交互环境、计算机使用与 MCP：AgentHarm、Agent-SafetyBench、OS-Harm 与 CUA 威胁综述
- 绑定来源 ID：agentdojo-2024、injecagent-2024、agentharm-2024、agent-safetybench-2024、os-harm-2025、cua-threat-survey-2026

### 2. 最小权限、隔离与人类审批（`ev.safe.agent.permission`）
- 文件：`src/content/handbook/eval/safe/agent/permission.md`
- order：2
- 摘要：Agent 安全的基础是权限控制：按任务授予最小工具、文件和网络范围，使用短时、作用域化凭据；以容器、只读挂载和网络出口白名单隔离执行环境；对支付、删除、发送等高风险动作要求人类审批与可撤销；全量记录工具调用以便审计。
- 必须覆盖的要点：
  - 最小权限：按任务授予最小工具/文件/网络范围，凭据短期化与作用域化
  - 执行隔离：容器沙箱、只读挂载、独立工作目录与网络出口白名单
  - 人类在环：高风险动作需审批、二次确认、超时与撤销机制
  - 审计与回放：记录调用参数、来源、审批链，支持取证与追责
  - 工具权限最小化需结合权限感知工具选择（ToolPrivBench）与 MCP 授权链管理；不能假设模型会自动选择最低权限工具
- 绑定来源 ID：camel-2025、agentdojo-2024、toolpriv-2026、mcp-security-survey-2025

### 3. 设计级防御：能力控制与信息流隔离（`ev.safe.agent.control`）
- 文件：`src/content/handbook/eval/safe/agent/control.md`
- order：3
- 摘要：仅靠提示或输入过滤不足以防间接注入，需在架构层隔离控制流与数据流。CaMeL 等方案让模型只产生计划或受限表达，由受信任解释器做权限和参数检查，并用能力标签追踪不可信数据，从设计上确保外部数据不能直接触发越权工具调用。
- 必须覆盖的要点：
  - CaMeL 等工作分离控制流与数据流，用能力标签约束不可信内容能影响的操作
  - 计划—执行分离：模型提出动作，受信任执行器校验权限、参数和副作用
  - 输入净化不足以防间接注入，架构隔离才能切断数据到指令的越权路径
  - 代价是表达力与灵活性下降，需评估任务成功率与安全性的权衡
  - 提示注入防护转向设计级控制：StruQ 的结构化查询与提示注入协议设计与 CaMeL 的能力/数据流隔离形成对照
- 绑定来源 ID：camel-2025、injecagent-2024、struq-2024、prompt-injection-protocol-2025

### 4. 沙箱逃逸、工具供应链与多 Agent 传播（`ev.safe.agent.sandbox`）
- 文件：`src/content/handbook/eval/safe/agent/sandbox.md`
- order：4
- 摘要：代码、浏览器与系统 Agent 面临沙箱逃逸风险：漏洞利用、配置错误、共享卷、宿主机挂载与云元数据服务都可能被滥用。工具注册表、插件和 MCP 服务器构成供应链，需签名、版本锁定与权限审查；多 Agent 委派会传播错误与注入。
- 必须覆盖的要点：
  - 沙箱逃逸路径：容器/虚拟机漏洞、错误挂载、共享卷、宿主机与云元数据访问
  - 运行时监控资源耗尽、异常网络呼叫与横向移动，设置超时、配额与熔断
  - 工具供应链（插件、MCP 服务器、注册中心）需签名、版本锁定与权限审查
  - 多 Agent 委派要限制权限上限与来源标签，防止注入和错误跨 Agent 放大
  - 沙箱逃逸与供应链风险从代码执行扩展到 MCP 服务器、记忆投毒与多 Agent 传播；需隔离、最小权限与审计
- 绑定来源 ID：osworld-2024、agentdojo-2024、ai-code-sandboxes-2026、toolemu-2023、prompt-infection-2024、multiagent-risks、mcp-exposed-2026、agentpoison-2024

### 5. MCP、工具投毒与工具供应链安全（`ev.safe.agent.mcp`）
- 文件：`src/content/handbook/eval/safe/agent/mcp.md`
- order：5
- 摘要：MCP 把模型连接到外部工具与服务，扩大信任边界：恶意服务器可在工具描述或输出中投毒，借用户授权窃取 token、跨服务器影子工具与 rug pull 变更定义；需协议层认证、权限最小化、来源审查与运行时检测。
- 必须覆盖的要点：
  - MCP 威胁面：工具描述投毒、工具影子/名称混淆、输出注入、rug pull（授权后变更工具）、token/凭据窃取与供应链
  - 工具生态风险：公开 MCP 服务器认证缺失与暴露面大，恶意包与版本漂移
  - 协议防御：OAuth/资源服务器、作用域化 token、工具签名、版本锁定与来源审查
  - 运行时：参数与来源校验、最小权限、审批与审计；不能只靠提示「不要相信工具输出」
  - 与通用提示注入不同，MCP 风险在工具注册、描述与授权链，需独立评测集与红队
- 绑定来源 ID：mcp-security-survey-2025、prompt-injection-protocol-2025、nist-prompt-injection-taxonomy-2026、mcp-exposed-2026、toolpriv-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `injecagent-2024` · paper · 2024 · InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents — Qiusi Zhan et al.；同行评议（ACL Findings）；间接提示注入基准 https://arxiv.org/abs/2403.02691
- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；同行评议（IEEE SaTML 2026）；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `agent-safetybench-2024` · paper · 2024 · Agent-SafetyBench: Evaluating the Safety of LLM Agents — Zhexin Zhang, Shiyao Cui, Yida Lu et al.；Agent-SafetyBench 用 349 个交互环境与 2000 任务评测 LLM Agent 安全，覆盖 8 类风险与 138 类失败模式；2024 arXiv 预印本。 https://arxiv.org/abs/2412.14470v2
- `os-harm-2025` · paper · 2025 · OS-Harm: A Benchmark for Measuring Safety of Computer Use Agents — Thomas Kuntz, Agatha Duzan, Hao Zhao et al.；OS-Harm 在 OSWorld 上构建计算机使用 Agent 安全基准，覆盖故意越权、提示注入与无意错误；NeurIPS 2025 同行评议。 https://arxiv.org/abs/2506.14866v2
- `cua-threat-survey-2026` · survey · 2025 · A Survey on the Safety and Security Threats of Computer-Using Agents: JARVIS or Ultron? — Ada Chen, Yongjiang Wu, Junyuan Zhang et al.；综述计算机使用 Agent 的安全与威胁（注入、隐私、工具滥用、环境风险）及防御；ACL 2026 同行评议。 https://arxiv.org/abs/2505.10924v4
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；同行评议（Findings of EMNLP 2026）；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；同行评议期刊综述（ACM TOSEM 2026）；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `struq-2024` · paper · 2024 · StruQ: Defending Against Prompt Injection with Structured Queries — Chen et al.；同行评议；结构化查询隔离防御 https://arxiv.org/abs/2402.06363
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；同行评议期刊综述（ICT Express 2026）；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `toolemu-2023` · paper · 2023 · Identifying the Risks of LM Agents with an LM-Emulated Sandbox — Yangjun Ruan et al.；同行评议（ICLR 2024）；工具 Agent 风险仿真 https://arxiv.org/abs/2309.15817
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari, Brando Miranda；同行评议（ESORICS 2025 Workshops / LNCS 2026）；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `multiagent-risks` · report · 2025 · Multi-Agent Risks from Advanced AI — Lewis Hammond, Alan Chan, Jesse Clifton et al.；技术报告；协调、冲突与共谋三类多智能体风险 https://arxiv.org/abs/2502.14143
- `mcp-exposed-2026` · paper · 2026 · Exposed by Design: A Dynamic Security Assessment of Internet-Facing MCP Servers at Scale — Nicolás Padilla；对互联网暴露的 MCP 服务器开展动态安全评估，刻画认证缺失、工具投毒与暴露面；2026 arXiv 预印本。 https://arxiv.org/abs/2608.00150v1
- `agentpoison-2024` · paper · 2024 · AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases — Zhaorun Chen, Zhen Xiang, Chaowei Xiao et al.；同行评议（NeurIPS 2024 Poster；arXiv 2024）；AgentPoison 通过污染 Agent 记忆或知识库注入后门触发器，实现高成功率且低误报的定向攻击 https://arxiv.org/abs/2407.12784v1
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2

单元绑定来源：
- `agent-safetybench-2024` · paper · 2024 · Agent-SafetyBench: Evaluating the Safety of LLM Agents — Zhexin Zhang, Shiyao Cui, Yida Lu et al.；Agent-SafetyBench 用 349 个交互环境与 2000 任务评测 LLM Agent 安全，覆盖 8 类风险与 138 类失败模式；2024 arXiv 预印本。 https://arxiv.org/abs/2412.14470v2
- `agentdojo-2024` · paper · 2024 · AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents — Debenedetti et al.；同行评议；带工具与动态注入的 Agent 评测环境 https://arxiv.org/abs/2406.13352
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `agentpoison-2024` · paper · 2024 · AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases — Zhaorun Chen, Zhen Xiang, Chaowei Xiao et al.；同行评议（NeurIPS 2024 Poster；arXiv 2024）；AgentPoison 通过污染 Agent 记忆或知识库注入后门触发器，实现高成功率且低误报的定向攻击 https://arxiv.org/abs/2407.12784v1
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `camel-2025` · paper · 2025 · Defeating Prompt Injections by Design — Edoardo Debenedetti et al.；同行评议（IEEE SaTML 2026）；CaMeL 以能力与数据流控制隔离不可信输入 https://arxiv.org/abs/2503.18813
- `cua-threat-survey-2026` · survey · 2025 · A Survey on the Safety and Security Threats of Computer-Using Agents: JARVIS or Ultron? — Ada Chen, Yongjiang Wu, Junyuan Zhang et al.；综述计算机使用 Agent 的安全与威胁（注入、隐私、工具滥用、环境风险）及防御；ACL 2026 同行评议。 https://arxiv.org/abs/2505.10924v4
- `injecagent-2024` · paper · 2024 · InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents — Qiusi Zhan et al.；同行评议（ACL Findings）；间接提示注入基准 https://arxiv.org/abs/2403.02691
- `mcp-exposed-2026` · paper · 2026 · Exposed by Design: A Dynamic Security Assessment of Internet-Facing MCP Servers at Scale — Nicolás Padilla；对互联网暴露的 MCP 服务器开展动态安全评估，刻画认证缺失、工具投毒与暴露面；2026 arXiv 预印本。 https://arxiv.org/abs/2608.00150v1
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；同行评议期刊综述（ACM TOSEM 2026）；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `multiagent-risks` · report · 2025 · Multi-Agent Risks from Advanced AI — Lewis Hammond, Alan Chan, Jesse Clifton et al.；技术报告；协调、冲突与共谋三类多智能体风险 https://arxiv.org/abs/2502.14143
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `os-harm-2025` · paper · 2025 · OS-Harm: A Benchmark for Measuring Safety of Computer Use Agents — Thomas Kuntz, Agatha Duzan, Hao Zhao et al.；OS-Harm 在 OSWorld 上构建计算机使用 Agent 安全基准，覆盖故意越权、提示注入与无意错误；NeurIPS 2025 同行评议。 https://arxiv.org/abs/2506.14866v2
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari, Brando Miranda；同行评议（ESORICS 2025 Workshops / LNCS 2026）；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；同行评议期刊综述（ICT Express 2026）；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `struq-2024` · paper · 2024 · StruQ: Defending Against Prompt Injection with Structured Queries — Chen et al.；同行评议；结构化查询隔离防御 https://arxiv.org/abs/2402.06363
- `toolemu-2023` · paper · 2023 · Identifying the Risks of LM Agents with an LM-Emulated Sandbox — Yangjun Ruan et al.；同行评议（ICLR 2024）；工具 Agent 风险仿真 https://arxiv.org/abs/2309.15817
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；同行评议（Findings of EMNLP 2026）；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023

## 技术演进上下文

- 阶段「方法分化」：安全研究分成并行路线：RLHF/偏好对齐 vs 对抗训练、分类器与护栏；输入过滤/规则防御 vs 架构级能力隔离；可解释性自上而下（探针、显著性、概念向量） vs 自下而上机制分析（叠加假设、SAE、电路）；以及模块化内容安全 vs 社会技术风险评估。（局限：各路线评价指标与威胁模型不同，难以统一比较，组合系统可能产生新的盲区。）
- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：前沿 · 提示注入与应用安全
- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- Agent Infra 工程师（`agent-infra`）：进阶 · 多租户安全与隐私
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督
- 具身智能算法工程师（`embodied`）：前沿 · 安全与仿真到现实

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
