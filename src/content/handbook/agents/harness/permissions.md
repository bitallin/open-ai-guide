---
uid: agt.harness.permissions
kind: topic
title: 权限、审批与安全边界
description: 从最小权限、人类审批、不可信输入隔离、沙箱边界到运行时护栏，建立 Agent Harness 在模型与真实副作用之间的纵深防御体系，并能计算风险、审批阈值与隔离成本。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

模型只输出 token，但 Harness 会把 token 变成写文件、发消息、支付、删除与部署。模型是概率性的，工具返回与网页内容可能夹带指令，执行环境可能被越权代码触碰；一旦副作用发生，事后道歉无法撤销。本模块回答一个核心问题：**在模型与真实世界之间，如何用权限、审批、输入隔离、沙箱与运行时护栏组成纵深防御，使 Agent 既能完成任务，又不至于把一次误判或一次注入变成不可逆事故？**

这个问题包含四个互相牵制的矛盾。**能力与风险**：工具越多、权限越宽，任务越容易完成，但爆炸半径也越大；**安全与可用性**：审批与拒绝降低事故率，却会拖慢任务、制造确认疲劳与过度拒绝；**检测与保证**：分类器与护栏能降低注入成功率，但没有完备防御，攻击者会自适应；**策略与执行**：Harness 能判定“该不该做”，却无法单独保证“即使判错也伤不到宿主机”。本模块不把安全写成口号，而是把每个机制落到可计算的风险、阈值、成本与失效条件上。

学完本模块，你应能：

1. 按动作与资源划分 scope，设计默认拒绝、短期凭据、权限等级标注与白名单，并计算过度权限的期望损失。
2. 判断哪些动作需要审批，推导审批阈值与批量边界，设计持久化中断、异步恢复、动作摘要绑定与幂等重放。
3. 区分直接/间接/协议层提示注入，用来源标注、能力与数据流隔离、执行前策略检查限制不可信数据的影响。
4. 区分 Harness 策略与 Infra 沙箱，配置文件系统、网络、进程、资源配额与可丢弃环境，并比较隔离引擎。
5. 设计输入、工具调用与输出三层护栏，推导最优阈值与基率精确率，评测召回、误报、延迟与对抗绕过。

## 知识树：五个单元的分工

五个单元按“授权 → 审批 → 输入信任 → 执行隔离 → 运行时检查”排列，前两者决定“谁可以做什么、何时问人”，中间两者决定“不可信内容能影响什么、即使越权能碰到什么”，最后一个单元在三层路径上做检查与校验。它们不是五个独立产品，而是同一策略链路的不同控制点。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [最小权限与工具授权](unit:agt.harness.permissions.least-privilege) | 每个工具与凭据如何只授予完成任务所需的最小 scope？ | 工具 schema 与调用解析；审批交互；沙箱实现 |
| 2 | [审批与人类确认](unit:agt.harness.permissions.approval) | 哪些不可逆/高成本动作必须停下来问人？如何避免确认疲劳与重复执行？ | 审批策略与状态机；不重复讲最小权限与注入隔离 |
| 3 | [不可信输入与提示注入](unit:agt.harness.permissions.untrusted) | 网页、文件、工具返回中的指令如何不变成高优先级命令？ | 注入基准、CaMeL 能力/数据流；不重复讲输出护栏细节 |
| 4 | [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) | 即使策略失效，执行环境还能把损害限制在什么范围？ | 文件/网络/进程/资源/生命周期与引擎比较；不重复讲策略判定 |
| 5 | [运行时护栏与输出校验](unit:agt.harness.permissions.guardrails) | 输入、工具调用与输出路径上如何检查、拒绝、改写、脱敏或升级？ | 三层护栏、阈值与误报；不替代沙箱与最小权限 |

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="perm-map-title perm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="perm-map-title">权限、审批与安全边界的五单元结构</title>
<desc id="perm-map-desc">从左到右是模型、策略判定、审批闸门、沙箱执行与真实工具；最小权限决定能力范围，审批拦截不可逆动作，不可信输入隔离限制数据影响，沙箱限制越权后果，护栏在输入、工具调用与输出三层检查。</desc>
<defs><marker id="perm-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="92" width="108" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="20" y="114" font-weight="700">模型输出</text><text x="20" y="131" font-size="9" fill="#586779">动作与参数</text>
<rect x="136" y="88" width="132" height="60" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="148" y="110" font-weight="700">1 最小权限</text><text x="148" y="127" font-size="9" fill="#586779">scope · 凭据 · 等级</text>
<rect x="288" y="88" width="132" height="60" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="300" y="110" font-weight="700">2 审批</text><text x="300" y="127" font-size="9" fill="#586779">中断 · 摘要 · 恢复</text>
<rect x="440" y="88" width="140" height="60" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/><text x="452" y="110" font-weight="700">4 沙箱边界</text><text x="452" y="127" font-size="9" fill="#586779">文件 · 网络 · 资源</text>
<rect x="600" y="92" width="148" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="612" y="114" font-weight="700">真实工具/副作用</text><text x="612" y="131" font-size="9" fill="#586779">写文件 · 支付 · 部署</text>
<rect x="136" y="16" width="132" height="50" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="148" y="38" font-weight="700">3 不可信输入</text><text x="148" y="55" font-size="9" fill="#586779">注入 · 能力/数据流</text>
<rect x="288" y="16" width="132" height="50" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="300" y="38" font-weight="700">5 护栏</text><text x="300" y="55" font-size="9" fill="#586779">输入 · 工具 · 输出</text>
<rect x="440" y="16" width="140" height="50" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="452" y="38" font-weight="700">输出校验</text><text x="452" y="55" font-size="9" fill="#586779">Schema · 引用 · PII</text>
<text x="8" y="190" font-size="10" fill="#586779">策略判定（harness）：允许什么、是否审批</text>
<text x="8" y="210" font-size="10" fill="#586779">隔离执行（infra）：即使越权能碰到什么</text>
<text x="8" y="230" font-size="10" fill="#586779">护栏（runtime）：输入、工具调用与输出路径上的检查、拒绝、改写、脱敏与升级</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#perm-arr)">
<path d="M116 118 H132"/><path d="M268 118 H284"/><path d="M420 118 H436"/><path d="M580 118 H596"/>
<path d="M202 66 V84"/><path d="M268 41 H284"/><path d="M420 41 H436"/>
</g>
</svg>
<figcaption>图 1：模型输出先经过最小权限与审批，再进入沙箱执行真实工具；不可信输入通过能力与数据流隔离限制影响，运行时护栏在输入、工具调用与输出三层做检查与校验。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，本主题位于“方法分化”阶段的安全边界路线：与持久化执行路线（检查点、幂等、对账）并行，回答“模型越来越自主时，如何把副作用关进可控框架”。完整脉络见 [Agent Harness](branch:agt.harness)。

**第一阶段：工具调用与权限提示（2022–2023）。** 工具以 JSON/函数调用暴露，权限主要靠系统提示与工具白名单；风险研究开始出现：ToolEmu（[ToolEmu](source:toolemu-2023)，同行评议，ICLR 2024）用 LM 仿真沙箱识别工具 Agent 的风险行为，提示“能调用工具”不等于“调用安全”。

**第二阶段：审批、中断与权限模式（2023–2024）。** 工作流引擎把人类确认做成可持久化的中断：LangGraph interrupts（[LangGraph Interrupts](source:langgraph-interrupts)，官方文档，2024）用 checkpointer 保存状态、恢复执行；框架开始提供工具审批、权限模式与审计。这一阶段解决了“怎么停下来问人”，但审批粒度、确认疲劳与恢复幂等仍是工程难点。

**第三阶段：设计级隔离与安全评测（2024–2026）。** 间接提示注入成为部署现实：InjecAgent（[InjecAgent](source:injecagent-2024)，同行评议，ACL Findings 2024）与 AgentDojo（[AgentDojo](source:agentdojo-2024)，同行评议，NeurIPS 2024）把攻击与防御变成可测任务；CaMeL（[CaMeL](source:camel-2025)，同行评议，SaTML 2026）用能力与数据流控制做设计级隔离；Protocol Exploits 综述（[Protocol Exploits](source:prompt-injection-protocol-2025)，同行评议期刊综述，ICT Express 2026）与 MCP 安全综述（[MCP Security Survey](source:mcp-security-survey-2025)，同行评议期刊综述，ACM TOSEM 2026）把威胁扩展到工具协议与供应链。护栏也从单点过滤走向系统化设计（[Guardrails](source:guardrails-2024)，同行评议，ICML 2024）与可编程 rail（[NeMo Guardrails](source:nemo-guardrails-2023)，同行评议，EMNLP 2023）。

**第四阶段：权限最小化与沙箱引擎化（2025–2026，含 2026 年正式发表工作）。** ToolPrivBench（[ToolPrivBench](source:toolpriv-2026)，同行评议，Findings of EMNLP 2026）指出模型会偏好高权限工具，要求权限标注与运行时策略；AI Code Sandboxes（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，预印本，2026）把沙箱选型推进到引擎级攻击面、CVE 历史、补丁节奏与 fuzzing；Anthropic Agent SDK 工程博客（[Anthropic Agent SDK](source:anthropic-agent-sdk)，工程博客，2025）与 OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025）把权限、审批、护栏做成框架能力。演进方向不是“找到单一防御”，而是**分层：最小权限限制能力、审批拦截不可逆动作、能力/数据流限制注入影响、沙箱限制越权后果、护栏降低违规概率**。

贯穿本主题的三组张力：**自主性与可控性**——更多权限让 Agent 更能干，也让误判更贵；**安全与效用**——审批、拒绝与隔离都会降低成功率或增加延迟，需要量化安全—效用前沿；**检测与保证**——分类器/护栏是概率性的，能力/沙箱/最小权限是结构性的，二者必须组合而不是互相替代。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools)：理解工具 schema、调用解析与参数校验，否则无法设计 scope、审批负载与工具护栏；[Agent Loop 与状态机](topic:agt.harness.loop)：理解循环、副作用分类与预算终止，审批与超时都依赖它。关联分工：协议层的工具发现、MCP/A2A 与信任边界归 [工具协议与互操作](topic:agt.harness.protocols)；检查点、幂等键、租约与未决动作对账归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；上下文压缩与工件生命周期归 [上下文管理、压缩与工件](topic:agt.harness.context)；终态验证与测试 oracle 归 [验证器、测试与反馈](topic:agt.harness.verification)。

跨域关联：沙箱原语、密钥管理、网络隔离与供应链的平台实现归 [供应链、密钥与网络隔离](topic:agt.infra.security)；应用层注入分类与基础防御归 [提示注入与不可信输入](topic:app.prompt.injection)；越狱、对抗攻击与安全评测归 [越狱、注入与对抗攻击](topic:ev.safe.attack) 与 [Agent 安全与权限滥用](topic:ev.safe.agent)；结构化输出与 JSON Schema 归 [结构化输出与约束](topic:app.prompt.structured)；Harness 的成本、延迟与成功率评估归 [Harness 评估与可观测性](topic:agt.harness.eval)。

岗位路径上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的核心阶段“上下文、权限与验证恢复”，是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）在工具与循环之后的必备安全能力，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的先修知识（沙箱、密钥、网络隔离在 infra 侧落地）。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先读 [最小权限与工具授权](unit:agt.harness.permissions.least-privilege)，建立 scope、默认拒绝、短期凭据与权限等级；再读 [审批与人类确认](unit:agt.harness.permissions.approval)，理解审批阈值、批量、持久化中断与恢复；随后读 [不可信输入与提示注入](unit:agt.harness.permissions.untrusted)，建立指令/数据边界、能力与数据流隔离；接着读 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)，理解文件、网络、资源与可丢弃环境；最后读 [运行时护栏与输出校验](unit:agt.harness.permissions.guardrails)，把三层检查、阈值与误报收束为运行时闭环。

**路线 B（线上问题切入）**：任务越权或数据外泄 → 查最小权限、scope 与网络白名单；不可逆动作被误执行 → 查审批点、摘要绑定、幂等与超时；Agent 被网页/邮件诱导 → 查间接注入、能力/数据流与来源标注；执行环境被越权访问 → 查挂载、网络、进程与资源配额；输出格式错、PII 泄露或引用不支持 → 查输出护栏与 Schema/引用校验；确认框太多没人看 → 查审批粒度、批量与风险分层。

**路线 C（研究与评测）**：对每个机制追问证据类型（预印本/同行评议/官方文档/工程博客）、任务集、模型、攻击者假设、效用与安全指标是否同时报告；区分“检测型防御的召回/误报”与“结构性边界的能力约束”；检查是否把单篇预印本或厂商宣称当成普适规律。

可观察成果：① 能按动作与资源写出 scope 与任务授权，计算过度权限的期望损失；② 能推导审批阈值、批量条件与超时 SLA，设计可恢复的审批状态机；③ 能画出指令/数据信任边界，用能力与数据流解释 CaMeL 类隔离，并计算多层防御的残余风险；④ 能配置文件、网络、进程、资源与可丢弃环境的沙箱基线，比较隔离引擎；⑤ 能设计三层护栏并评测召回、误报、精确率、延迟与任务效用，说明其与最小权限/沙箱/审批的组合关系。

## 研究前沿与开放问题

当前前沿集中在五组问题：

1. **过度权限与工具选择**：ToolPrivBench（[ToolPrivBench](source:toolpriv-2026)，同行评议，Findings of EMNLP 2026）显示模型在低权限工具足够时仍可能选择高权限工具，要求权限等级标注与运行时策略。开放问题：如何定义跨工具可比的权限等级；如何测量真实任务中的过度权限率；标注应放在描述、提示还是策略层；模型训练能否改变选择偏好。
2. **间接注入与设计级隔离**：InjecAgent 与 AgentDojo（同行评议，2024）显示工具集成 Agent 在多类间接注入下普遍脆弱；CaMeL（[CaMeL](source:camel-2025)，同行评议，SaTML 2026）用能力与数据流控制把不可信数据与行动隔离。争议与开放问题：没有完备防御；设计级隔离牺牲可用性与延迟；策略编写与表达限制；如何形式化并验证“数据不影响控制流”。
3. **协议层与工具生态安全**：MCP 安全综述（[MCP Security Survey](source:mcp-security-survey-2025)，同行评议期刊综述，ACM TOSEM 2026）与 Protocol Exploits（[Protocol Exploits](source:prompt-injection-protocol-2025)，同行评议期刊综述，ICT Express 2026）把威胁扩展到工具描述投毒、跨服务器工具阴影、A2A 消息与供应链。开放问题：协议层如何携带可验证的来源与能力标签；跨服务器组合如何做数据流检查；工具市场如何审查与撤销。
4. **运行时护栏与输出校验**：Guardrails 立场论文（[Guardrails](source:guardrails-2024)，同行评议，ICML 2024）主张系统化设计；NeMo Guardrails（[NeMo Guardrails](source:nemo-guardrails-2023)，同行评议，EMNLP 2023）展示可编程 rail；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025）把输入/输出 guardrails 集成进 agent loop。开放问题：误报/过度拒绝与延迟的权衡；基率下精确率与复核负担；护栏对自适应绕过与组合攻击的鲁棒性；跨框架策略标准。
5. **沙箱引擎与可丢弃环境**：AI Code Sandboxes（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，预印本，2026）比较五款引擎的攻击面、泄漏、可堆叠性、CVE 历史、补丁节奏与 fuzzing；ToolEmu（[ToolEmu](source:toolemu-2023)，同行评议，ICLR 2024）用 LM 仿真沙箱做部署前风险识别。开放问题：可复现的逃逸/横向移动基准；GPU、浏览器、桌面与多租户隔离；补丁节奏与 CVE 历史的标准化评估；快照/工件供应链完整性。

总体开放问题：如何在可接受成本下量化安全—效用前沿，并在同一任务集上同时报告任务成功率、攻击成功率、误报率、延迟与成本；如何把审批、最小权限、能力/数据流、沙箱与护栏组合成可验证的纵深防御；如何评测自适应攻击与多轮、多 Agent 场景下的组合风险；以及如何让人类审批获得足够信息而不被确认疲劳吞没。

## 单元阅读顺序与检查方式

1. [最小权限与工具授权](unit:agt.harness.permissions.least-privilege)：写出 scope 与任务授权，手算凭据泄漏概率、scope 收益—风险阈值与过度权限期望损失；能解释为什么“工具少”不等于最小权限。
2. [审批与人类确认](unit:agt.harness.permissions.approval)：推导审批阈值 $p^*=c/(rL)$ 与批量条件，手算确认疲劳、超时 SLA；设计持久化中断、摘要绑定与幂等恢复。
3. [不可信输入与提示注入](unit:agt.harness.permissions.untrusted)：区分直接/间接/协议注入，写出能力/数据流安全目标，手算多层防御残余风险与隔离成本；能解释 CaMeL 的边界。
4. [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)：列出文件、网络、进程、资源、生命周期、凭据六个控制面；手算联合拦截概率、资源成本上界与污染概率；比较隔离引擎。
5. [运行时护栏与输出校验](unit:agt.harness.permissions.guardrails)：设计三层护栏，推导最优阈值与基率精确率，手算复核负担与延迟；能评测召回、误报、效用与绕过。

检查方式：给定一个具体 Agent 任务（例如“读取客户邮件、查询知识库并生成回复”），能否画出信任边界与五层控制点，列出每层的允许/拒绝/升级动作，计算一个审批阈值或护栏工作点，并指出如果策略失效沙箱还能挡住什么？完成标准是能独立复算五个单元的手算示例，并能对任意“越权/外泄/误执行”事故定位到具体缺失的控制层。
