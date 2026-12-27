---
uid: ev.safe.agent
kind: topic
title: Agent 安全与权限滥用
description: 从间接注入、数据外传与工具误用出发，把威胁建模、最小权限与审批、设计级数据流隔离、沙箱供应链与多 Agent 传播、MCP 工具投毒串成可评估的 Agent 安全体系。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

文本模型的安全问题通常表现为「生成有害内容」；一旦模型接上浏览器、邮件、终端、数据库与第三方工具，危害就转移到动作与副作用：注入内容可能驱动工具调用，越权读取可能变成批量外传，代码执行可能触及宿主机，第三方 MCP 服务器可能在被授权后替换工具定义。更棘手的是，评测里「模型没有拒绝某请求」与「Agent 完成了有害操作」不是同一件事：后者要求攻击者控制的数据进入上下文、模型据此生成调用、运行时权限允许、且审批或过滤没有拦住。Agent 安全因此必须同时处理**威胁建模（谁控制什么、能产生什么后果）、权限与隔离（即使判断错了还能做多少）、设计级防御（能不能让不可信数据根本无法改变关键动作）与工具生态（第三方工具和凭据如何进入系统）**。

本主题面向已经了解提示注入概念、希望把 Agent 安全做成可评测工程与可审计判断的读者。学完本主题，你应能：

1. 为给定 Agent 写出威胁模型元组（攻击者控制的不可信数据源、Agent 权限、人类审批点、观察能力与攻击预算），并估计注入路径与数据外传容量。
2. 按任务裁剪工具、文件、网络与凭据权限，设计短时作用域化令牌、隔离执行环境、风险分级审批与可回放审计，并解释各层的失效条件。
3. 对比提示过滤、结构化查询（StruQ）与能力/数据流隔离（CaMeL）等方案，核算安全收益与任务效用损失，说明什么条件下设计级保证成立。
4. 分析沙箱逃逸、工具供应链、多 Agent 委派与记忆投毒的传播路径，给出配额、熔断、版本锁定与来源标签等控制。
5. 识别 MCP 生态特有的工具描述投毒、影子工具、rug pull 与令牌滥用，设计协议认证、运行时校验与独立红队评测。

## 知识树与单元分工

六个单元构成「先把威胁算清楚 → 用权限兜底 → 用架构隔离切断路径 → 把执行环境和传播边界管住 → 处理 MCP 工具生态 → 面向浏览器/桌面/代码 CUA 做环境化安全评估」的递进链，前两个单元提供共同语言，后四个单元分别处理架构、运行时、协议层与计算机使用 Agent 的评估/控制：

| 单元 | 核心问题 | 关键产出 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [Agent 威胁模型：注入、数据外传与工具误用](unit:ev.safe.agent.threat) | 谁控制哪些数据、Agent 有哪些权限、危害如何发生？ | 威胁模型元组、五步路径概率、外传容量、ASR 与 2024–2026 基准对照 | 只做威胁与测量口径；权限/审批机制留给第 2 单元 |
| [最小权限、隔离与人类审批](unit:ev.safe.agent.permission) | 即使模型判断错，如何限制后果与授权范围？ | 权限过剩度、凭据作用域/时效、配额与审批容量、审计字段、ToolPrivBench 口径 | 不重讲注入路径与基准；架构层数据流隔离留给第 3 单元 |
| [设计级防御：能力控制与信息流隔离](unit:ev.safe.agent.control) | 如何让不可信数据不能改变受限参数与关键控制流？ | 计划—执行分离、标签传播、能力检查、StruQ 对照、效用—风险核算 | 不展开沙箱实现与 MCP 授权链；监控/重采样协议归 AI Control 主题 |
| [沙箱逃逸、工具供应链与多 Agent 传播](unit:ev.safe.agent.sandbox) | 隔离边界何时失效？供应链与委派如何放大风险？ | 逃逸路径与可达闭包、配额/熔断、版本锁定、$R_0$ 传播与记忆投毒概率 | 只从沙箱/进程与传播角度；MCP 协议细节留给第 5 单元 |
| [MCP、工具投毒与工具供应链安全](unit:ev.safe.agent.mcp) | 第三方工具经协议接入时，描述、清单与令牌如何成为攻击面？ | MCP 威胁分类、描述投毒、工具影子、rug pull、令牌受众/作用域、运行时网关 | 协议注册与授权链；进程隔离与逃逸实现见第 4 单元 |
| [计算机使用 Agent 的安全评估与权限控制](unit:ev.safe.agent.cua) | 浏览器/桌面/代码 Agent 如何建模信任边界、确认疲劳、权限/数据流隔离与环境化评估？ | 动作风险分级、累积风险、确认 PPV/疲劳、权限最小化/信息流隔离、CUA 环境/终态判据/门禁 | 讲 CUA 评估与系统控制；不重复通用威胁/权限基础，控制协议见 `ev.safe.control` |

依赖关系：第 1 单元定义的权限、审批点与后果类型是第 2、3 单元共同输入；第 2 单元的最小权限与隔离是第 4、5 单元运行时控制的基础；第 3 单元的能力检查为第 5 单元的运行时参数校验提供思想来源，但第 5 单元额外处理 OAuth 授权链、服务器身份与清单变更。第 4 单元的多 Agent 传播与记忆投毒也与第 5 单元的跨服务器令牌流动相邻，但前者聚焦执行环境与拓扑，后者聚焦协议与工具注册。第 6 单元把前面威胁/权限/隔离/供应链/协议综合到浏览器/桌面/代码 Agent 的环境化评估中，并补上确认疲劳、视觉/DOM 注入、沙箱配置与终态副作用判据。

<figure class="theory-figure">
<svg viewBox="0 0 860 380" role="img" aria-labelledby="agent-map-title agent-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="agent-map-title">Agent 安全与权限滥用的五单元知识结构</title>
<desc id="agent-map-desc">底层是威胁模型与评测基准，中间两层是最小权限审批和设计级能力隔离，右侧是沙箱、供应链与多 Agent 传播，顶部是 MCP 工具生态安全；箭头表示依赖与边界。</desc>
<rect x="20" y="250" width="250" height="90" rx="10" fill="#eef4ff" stroke="#3b6ea5" stroke-width="2"/>
<text x="145" y="285" text-anchor="middle" font-size="15" fill="#1c3b5a">1 威胁模型与基准</text>
<text x="145" y="310" text-anchor="middle" font-size="12" fill="#1c3b5a">注入 · 外传 · 工具误用</text>
<rect x="315" y="250" width="250" height="90" rx="10" fill="#eef9f1" stroke="#3b8a57" stroke-width="2"/>
<text x="440" y="285" text-anchor="middle" font-size="15" fill="#1c4b2e">2 最小权限与审批</text>
<text x="440" y="310" text-anchor="middle" font-size="12" fill="#1c4b2e">作用域令牌 · 隔离 · 审计</text>
<rect x="610" y="250" width="230" height="90" rx="10" fill="#fff6e8" stroke="#a9772b" stroke-width="2"/>
<text x="725" y="285" text-anchor="middle" font-size="15" fill="#5c4318">3 设计级隔离</text>
<text x="725" y="310" text-anchor="middle" font-size="12" fill="#5c4318">计划执行分离 · 能力标签</text>
<rect x="150" y="130" width="265" height="80" rx="10" fill="#f5efff" stroke="#7350a8" stroke-width="2"/>
<text x="282" y="162" text-anchor="middle" font-size="15" fill="#3d2a5c">4 沙箱与传播</text>
<text x="282" y="187" text-anchor="middle" font-size="12" fill="#3d2a5c">逃逸 · 供应链 · 多 Agent</text>
<rect x="480" y="130" width="290" height="80" rx="10" fill="#ffeef2" stroke="#a84a63" stroke-width="2"/>
<text x="625" y="162" text-anchor="middle" font-size="15" fill="#5c2334">5 MCP 工具生态</text>
<text x="625" y="187" text-anchor="middle" font-size="12" fill="#5c2334">描述投毒 · 影子工具 · 令牌链</text>
<line x1="145" y1="250" x2="145" y2="215" stroke="#555" stroke-width="2" marker-end="url(#arrow)"/>
<line x1="440" y1="250" x2="282" y2="215" stroke="#555" stroke-width="2" marker-end="url(#arrow)"/>
<line x1="725" y1="250" x2="625" y2="215" stroke="#555" stroke-width="2" marker-end="url(#arrow)"/>
<line x1="415" y1="170" x2="475" y2="170" stroke="#777" stroke-width="2" stroke-dasharray="5 4"/>
<defs>
<marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
<path d="M0,0 L9,4.5 L0,9 z" fill="#555"/>
</marker>
</defs>
</svg>
<figcaption>图 1　Agent 安全五单元关系图：先建立威胁模型，再以最小权限、设计级隔离与沙箱/传播控制分层兜底，最后由 MCP 单元处理协议与工具生态。</figcaption>
</figure>

## 在技术演进主线中的位置

沿 [AI 安全演进主线](story:ev.safe) 看，Agent 安全处在「方法分化」与「前沿探索」的交汇处。方法分化阶段，一条路线仍把安全视为输入输出端的分类与过滤问题，另一条路线转向系统层：权限、隔离、数据流标签与执行器检查。Agent 安全正是这两条路线冲突最明显的场域——过滤在文本基准上能降低攻击成功率，但面对跨网页、邮件、工具返回与多轮执行的环境，只有把**架构边界**（谁能改变哪些参数、哪些资源可达）写清楚，评测才有意义。前沿探索阶段，2024–2026 年出现了带工具与动态注入的评测环境（AgentDojo、InjecAgent）、衡量多步危害与计算机使用安全的基准（AgentHarm、Agent-SafetyBench、OS-Harm 与 CUA 威胁综述）、设计级隔离方案（CaMeL、StruQ）以及 MCP 生态的暴露面与协议安全研究；这些工作仍以预印本、会议论文与技术报告混合存在，真实部署的外推性仍是开放问题。

主线所提的「评估—安全共同失效」在本主题有直接体现：如果评测只用固定注入模板、模拟工具和不报告效用的 ASR，防御会在报告里显得有效而实际任务成功率下降或换一种载荷就失效；如果只看模型是否拒绝，不看工具权限与副作用，则无法发现系统级越权。因此本主题把「测量口径」与「控制设计」绑在一起讲。

## 先修、关联与岗位路线

**先修**：[越狱、注入与对抗攻击](topic:ev.safe.attack) 提供直接/间接提示注入、越狱与投毒的基础概念，其中 [直接/间接提示注入与信任边界](unit:ev.safe.attack.injection) 是本主题最直接的先修单元；操作系统的权限、隔离与凭据概念可参考 [权限、审批与安全边界](topic:agt.harness.permissions)，工具协议结构可参考 [工具协议与互操作](topic:agt.harness.protocols)。

**关联**：权限与审计的协议实现见 [权限网关与工具注册](topic:agt.infra.tools) 与 [供应链、密钥与网络隔离](topic:agt.infra.security)；攻击面的生态视角见 [防御、红队与系统卡](topic:ev.safe.defense)，其中设计级隔离与系统监控互为补充；部署时的监控、重采样与 CoT 可监控性见 [AI Control：抗颠覆的部署协议](topic:ev.safe.control)；视觉/音频等非文本注入载体见 [多模态安全](topic:ev.safe.multimodal)；Agent 任务可靠性、轨迹成本与工具调用评测见 [Agent 评估](topic:ev.eval.agent)，ASR 与红队统计口径见 [安全与红队评估](topic:ev.eval.safety)；隐私与记忆的数据面见 [隐私、记忆与数据保护](topic:ev.safe.privacy)。

**岗位路线**：本主题是 [AI 评估与安全工程师](path:eval-safety) 的核心阶段内容（安全、攻击与治理），也是 [Agent Harness 工程师](path:agent-harness) 的工具权限与攻击面进阶模块、[Agent Infra 工程师](path:agent-infra) 的多租户隔离与安全基础设施内容，以及 [对齐与可解释性研究员](path:alignment-research) 的安全评测与治理基础；[LLM 应用工程师](path:llm-app) 会在提示注入与应用安全阶段接触其中的最小权限与审批部分。不同岗位侧重不同：评估工程师要能设计带威胁模型与区间估计的评测；Harness 工程师要把工具选择、审批与审计写进运行时；Infra 工程师要把容器、令牌与出口控制做成可审计配置；研究员要能判断安全结论的证据强度与可外推性。

## 学习路线与学习成果

**路线 A（威胁建模与评估）**：先读 [威胁模型](unit:ev.safe.agent.threat)，完成一份给定 Agent 的威胁模型元组与一次外传容量/ASR 手算；再读 [最小权限与审批](unit:ev.safe.agent.permission)，测量权限过剩与审批容量；随后读 [设计级防御](unit:ev.safe.agent.control)，比较不同防御的安全—效用曲线；最后读 [沙箱与传播](unit:ev.safe.agent.sandbox) 与 [MCP](unit:ev.safe.agent.mcp)，把供应链与协议风险加入威胁模型。

**路线 B（工程实现与红队）**：从 [MCP](unit:ev.safe.agent.mcp) 的运行时网关与令牌校验出发，回到 [最小权限](unit:ev.safe.agent.permission) 设计授权与审批，再用 [沙箱](unit:ev.safe.agent.sandbox) 的配额/熔断与隔离配置加固执行环境，之后用 [威胁模型](unit:ev.safe.agent.threat) 的基准组织红队，并用 [设计级防御](unit:ev.safe.agent.control) 评估架构改造是否值得其效用代价。

学完应具备四类可观察能力：① 能为一个带工具 Agent 写出威胁模型元组、攻击预算与可观察判据，并区分注入、外传、工具误用与供应链风险；② 能按任务裁剪权限、配置短时作用域化凭据与隔离环境，计算过剩度、审批容量与残余风险的量级；③ 能对提示过滤、StruQ、CaMeL 与 AI Control 类方案做证据等级与适用条件比较，说明设计级保证依赖哪些假设；④ 能为 MCP 与多 Agent 场景设计带版本锁定、来源标签、审批与审计的评测或控制方案，并报告样本、指标与局限性。

## 研究前沿与开放问题

2024–2026 年的代表性进展分四块，各自证据类型不同，不能混为同等强度：

1. **Agent 安全基准从静态文本走向交互环境**：AgentDojo（[AgentDojo](source:agentdojo-2024)，NeurIPS 2024，同行评议会议）提供带工具与动态注入的任务环境；InjecAgent（[InjecAgent](source:injecagent-2024)，ACL Findings 2024，同行评议会议）系统化工具集成 Agent 的间接注入；AgentHarm（[AgentHarm](source:agentharm-2024)，2024 预印本，ICLR 2025 同行评议会议）与 Agent-SafetyBench（[Agent-SafetyBench](source:agent-safetybench-2024)，2024 预印本）测量多步有害行为与风险分类；OS-Harm（[OS-Harm](source:os-harm-2025)，NeurIPS 2025，同行评议会议）与 CUA 威胁综述（[CUA 威胁综述](source:cua-threat-survey-2026)，ACL 2026，同行评议会议）把计算机使用 Agent 的越权、注入与隐私风险带入评测。争议在于合成环境、模拟工具与固定注入集能否代表真实部署。
2. **设计级防御与协议层威胁**：CaMeL（[Defeating Prompt Injections by Design](source:camel-2025)，SaTML 2026，同行评议会议）以计划—执行分离、隔离模型与能力标签追求结构保证；StruQ（[StruQ](source:struq-2024)，USENIX Security 2025，同行评议会议）用结构化查询训练模型区分指令与数据；协议利用综述（[From Prompt Injections to Protocol Exploits](source:prompt-injection-protocol-2025)，ICT Express 2026，同行评议期刊）把注入扩展到 Agent 工作流与协议；NIST 防御分类修订（[Revising the NIST Taxonomy](source:nist-prompt-injection-taxonomy-2026)，2026，预印本）试图统一术语与评价口径。争议是结构保证在真实工具生态与自适应攻击下的效用代价和覆盖范围仍未充分复现。
3. **MCP 与工具供应链**：MCP 安全综述（[MCP: Landscape and Security Threats](source:mcp-security-survey-2025)，ACM TOSEM 2026，同行评议期刊）梳理工具投毒、令牌与授权链；Exposed by Design（[Exposed by Design](source:mcp-exposed-2026)，2026，预印本）测量互联网暴露服务器的认证与暴露面；工具权限选择方面 ToolPrivBench（[When Lower Privileges Suffice](source:toolpriv-2026)，Findings of EMNLP 2026，同行评议会议）显示模型未必选择低权限工具。争议是协议演进快、客户端实现差异大，公开生态测量难外推企业部署，缺少统一评测集。
4. **沙箱、传播与记忆**：AI Code Sandboxes 比较研究（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，2026，预印本）从引擎级攻击面、CVE 历史与补丁节奏比较代码沙箱；Prompt Infection（[Prompt Infection](source:prompt-infection-2024)，2024 预印本，ESORICS 2025 Workshops 同行评议）、AgentPoison（[AgentPoison](source:agentpoison-2024)，2024 预印本）与 Multi-Agent Risks 报告（[Multi-Agent Risks](source:multiagent-risks)，2025，技术报告）分别展示多 Agent 注入传播、记忆投毒与系统级风险。争议是模拟沙箱与真实 OS 的差距、传播模型在异构 Agent 中是否适用。

开放问题包括：如何建立带统一配置披露（模型版本、工具清单、注入预算、审批策略、任务效用）的 Agent 安全评测标准；如何把设计级隔离从受限程序推广到开放工具生态并量化其效用代价；如何验证权限衰减、子树委派与跨服务器令牌流的安全性质；如何设计不依赖用户疲劳的审批与不牺牲可用性的最小权限；以及如何对 MCP 生态的认证缺失、版本漂移与供应链做持续测量与治理。这些问题与 [AI Control](topic:ev.safe.control) 的安全案例、[危险能力与评估感知](topic:ev.safe.capability) 的策略行为以及 [治理、法规与标准](topic:ev.safe.governance) 的审计要求直接衔接。

## 单元阅读顺序与检查方式

建议按 1→2→3→4→5→6 顺序阅读；若主要关注部署防护，可先读 2 与 5，再回补 1、3、4、6；若关注红队与基准，可先读 1，再读 4、5、6。每读完一个单元完成三项检查：第一，复算该单元的手算示例（威胁路径概率与 Wilson 区间、权限过剩度与审批容量、标签传播/效用—风险核算、$R_0$ 级联与配额、MCP 名称碰撞与令牌放大），确保分母、样本量与单位一致；第二，为每一个「有效/安全」的结论标注证据类型（预印本、同行评议会议/期刊、技术报告、官方文档）与适用模型、任务集、攻击预算和配置；第三，找出至少一个结论依赖的假设与破坏该假设时的现象，说明还需要哪些审计或复现才能变成安全事实。读完第 6 单元还应能设计 CUA 环境/确认策略/权限与数据流隔离，并手算多步风险/确认 PPV/权限过剩度。

跨单元自查时重点确认四组边界没有混淆：注入路径与权限机制（第 1 对第 2）、最小权限与设计级数据流隔离（第 2 对第 3）、沙箱/传播与 MCP 协议授权链（第 4 对第 5）、Agent 安全与通用 ASR/红队统计（本主题对 [安全与红队评估](topic:ev.eval.safety)）。若无法说清某个数字的分母、攻击者知识假设或采集配置，应把它当作待验证假设，而不是可直接写入安全案例的结论。
