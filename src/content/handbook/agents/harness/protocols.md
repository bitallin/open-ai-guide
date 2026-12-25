---
uid: agt.harness.protocols
kind: topic
title: 工具协议与互操作
description: 围绕 MCP、A2A、Agent Skills 与 function calling，建立工具与智能体之间发现、调用、权限与结果回填的协议视角，能比较传输、信任边界与结构化输出约定并诊断互操作故障。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

模型本身只输出 token：它不会自动发现外部工具有哪些、参数该怎么填、调用后结果如何回到上下文，也不会在调用失败时知道该重试还是该停下。把这些能力接进 Agent，最直接的办法是每个宿主应用为每个工具写一套适配；但宿主与工具的数量一多，适配成本按乘积增长，认证、错误码、schema 与生命周期在各处重复实现且行为漂移。协议化的目标是把“连接、发现、调用、回填”变成可复用的公共约定：工具方实现一次 server，宿主实现一次 client；智能体之间用标准任务接口委派；领域流程用可版本化的技能文件夹封装；模型 API 用统一 schema 声明工具并约束输出格式。

但协议不是免费的。多一层协议就多一层信任边界：工具描述、工具返回、资源内容与技能包都可能携带不可信指令；OAuth 令牌的受众、scope 与透传规则决定越权半径；跨厂商的 schema 方言与并行调用语义让“写一次到处跑”并不自动成立。本模块要回答的核心问题是：**如何让模型、工具与外部服务在发现、调用、权限与结果回填上达成可互操作、可审计且可失效分析的约定？** 学完本主题，你应能：

1. 画出 MCP 的 host/client/server 结构，说明 tools/resources/prompts 与 sampling/roots/elicitation 的控制权、能力协商、stdio 与 Streamable HTTP 传输及 2025-11-25 规范修订。
2. 识别 MCP 的授权与信任边界，解释 OAuth 2.1 资源服务器语义、工具投毒、跨 server 工具阴影与供应链风险，并给出最小权限与审计方案。
3. 描述 A2A 的 Agent Card、任务生命周期、多轮上下文、流式与推送机制，计算委派可靠性与轮询开销，并划清 A2A 与 MCP 的分工。
4. 解释 Agent Skills 的目录结构、`SKILL.md` 元数据与三级渐进式披露，推导技能 token 账本并评估技能来源与注入风险。
5. 比较 OpenAI 与 Anthropic 的 function calling 约定、`tool_choice`、并行调用与严格结构化输出，理解 harness 的执行、权限与错误回填职责。

## 知识树：五个单元的分工

五个单元按“协议架构 → 协议信任 → 智能体互操作 → 技能封装 → 模型接口约定”排列。单元 1 建立 MCP 的词汇与机制，是理解后续协议与信任问题的入口；单元 2 在同一架构上追问“哪些内容不可信、授权如何传递”；单元 3 把视角从“Agent 连工具”扩展到“Agent 连 Agent”；单元 4 讲另一种封装形态——用文件夹与按需加载承载流程与脚本；单元 5 回到模型 API 层，讲工具如何被声明、调用请求如何被约束、harness 如何回填结果。五者不是互斥方案，而是同一系统中的不同层：模型 API 的调用约定在最底层，MCP/A2A 在其上做发现与传输，Skills 封装领域流程，信任边界贯穿全部。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [MCP 架构与能力原语](unit:agt.harness.protocols.mcp) | 宿主、客户端与 server 如何分工？三类服务端原语与三类客户端原语各由谁控制？ | 协议架构、生命周期、传输与 2025-11-25 规范修订；安全与信任留给单元 2 |
| 2 | [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust) | 工具描述、返回内容与技能包为何不可信？OAuth、确认、roots 与供应链审计各自挡住哪一段？ | 协议级授权与注入风险；通用注入理论与审批交互见权限主题 |
| 3 | [A2A：智能体间互操作](unit:agt.harness.protocols.a2a) | 异构智能体如何发现、委派长任务并流式/推送更新？与 MCP 如何分工？ | Agent Card、任务生命周期与交付机制；多 Agent 拓扑与群体行为见多智能体主题 |
| 4 | [Agent Skills 与渐进式披露](unit:agt.harness.protocols.skills) | 如何用文件夹封装流程、脚本与参考文档，并只把需要的内容放进上下文？ | 技能结构、token 账本与来源风险；上下文压缩与缓存见上下文主题 |
| 5 | [Function Calling 与结构化输出约定](unit:agt.harness.protocols.function-calling) | 模型 API 如何声明工具、控制选择与并行、约束输出格式？harness 负责什么？ | 调用约定、严格 schema 与重试/并行推导；schema 设计与解析实现见工具主题 |

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="protocols-map-title protocols-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="protocols-map-title">工具协议与互操作五个单元的分层关系</title>
<desc id="protocols-map-desc">底层是模型 API 的 function calling 与结构化输出；中间层左侧是 MCP 架构与能力原语，右侧是 A2A 智能体互操作；上层是 Agent Skills 与渐进式披露；贯穿三层的是 MCP 的安全与信任边界。</desc>
<defs><marker id="protocols-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<rect x="12" y="8" width="696" height="210" rx="10" fill="none" stroke="#b23b3b" stroke-width="1.2" stroke-dasharray="6 4"/>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="20" y="16" width="680" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="34" y="38" font-weight="700">4 Agent Skills 与渐进式披露</text>
<text x="34" y="55" font-size="10" fill="#586779">SKILL.md 元数据 · 按需加载 · 脚本与参考文档 · 来源审查</text>
<text x="470" y="42" font-size="11" fill="#7a2a2a">贯穿各层：2 MCP 的安全与信任边界</text>
<rect x="20" y="86" width="330" height="60" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="34" y="109" font-weight="700">1 MCP 架构与能力原语</text>
<text x="34" y="126" font-size="10" fill="#586779">host/client/server · tools/resources/prompts</text>
<text x="34" y="139" font-size="10" fill="#586779">stdio · Streamable HTTP · 能力协商</text>
<rect x="370" y="86" width="330" height="60" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="384" y="109" font-weight="700">3 A2A 智能体间互操作</text>
<text x="384" y="126" font-size="10" fill="#586779">Agent Card · Task 生命周期</text>
<text x="384" y="139" font-size="10" fill="#586779">轮询 · SSE · 推送 · contextId</text>
<rect x="20" y="164" width="680" height="48" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="34" y="185" font-weight="700">5 Function Calling 与结构化输出约定</text>
<text x="34" y="202" font-size="10" fill="#586779">tools schema · tool_choice · 并行调用 · 严格 schema · harness 执行与回填</text>
<rect x="20" y="222" width="680" height="22" rx="6" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.2"/>
<text x="34" y="237" font-size="10" fill="#7a2a2a">贯穿边界：2 MCP 的安全与信任边界 —— OAuth 2.1 · 最小 scope · 用户同意 · 工具投毒 · 跨 server 阴影 · 供应链审计</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#protocols-map-arr)">
<path d="M360 68 V84"/>
<path d="M185 146 V162"/>
<path d="M535 146 V162"/>
</g>
</svg>
<figcaption>图 1：模型 API 的调用约定位于底层，MCP 与 A2A 在其上分别连接工具与智能体，Agent Skills 封装流程并按需披露，MCP 的信任边界贯穿各层。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，本主题处于“协议标准化与上下文工程（2024–2025）”阶段，并延伸到“前沿探索”的协议化互操作。早期做法是提示词里描述函数、正则解析输出；2023–2024 年各家 API 相继提供原生函数调用，把工具定义、调用请求与结果回填变成接口约定（[Tool use with Claude](source:claude-tool-use-docs)，官方文档，2024）。2024 年 11 月 MCP 发布，把“每个宿主 × 每个工具”的适配改为“宿主实现 client、工具实现 server”；2025 年规范连续修订，2025-11-25 版明确 stdio 与 Streamable HTTP 传输、OAuth 2.1 资源服务器语义，并纳入 Tasks（实验性）、URL 模式 Elicitation、增量 scope 同意与 Authorization 更新；Registry 与 Extensions 是配套的独立文档/预览，不是该修订新增的规范章节（[MCP 规范](source:mcp-spec)，官方标准，2025-11-25）。2026 年 3 月发布的 A2A v1.0.0 规范定义 Agent Card、任务生命周期、流式与推送更新，补齐智能体之间的应用层互操作（[A2A 规范](source:a2a-spec)，开放标准，2026）。

另一条线是“流程封装”的演化：系统提示与 `CLAUDE.md` 只能常驻，长流程会挤占上下文；Agent Skills 把流程、脚本与参考文档放进文件夹，启动时只加载元数据，相关时再读正文与文件（[Agent Skills 博客](source:anthropic-skills-blog)，工程博客，2025；[Claude Skills 文档](source:claude-skills-docs)，官方文档，2025）。与此同时，结构化输出从“提示模型输出 JSON”走向受限解码：OpenAI 在 2024 年 8 月发布 Structured Outputs，用 schema 编译的文法约束每个 token，官方博客报告其在复杂 schema 评测上达到 100%（[Structured Outputs 公告](source:openai-structured-outputs-announcement)，官方博客，2024-08-06）；2025 年的文档继续补充严格 schema、`tool_choice` 与并行调用约定。

演进的主线不是“协议越多越好”，而是**把重复适配、发现、授权与格式约束从每个应用内部移到可复用的协议层**；代价是信任边界扩大、版本与扩展治理复杂化、以及协议层性能与可观测性开销。下一阶段的前沿正集中在安全与供应链（MCP 安全综述、协议利用综述）、跨协议身份映射、技能评测与签名、以及结构化输出的语义正确性上。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools) 中的 [工具定义与 JSON Schema](unit:agt.harness.tools.schema)、[函数调用解析与参数校验](unit:agt.harness.tools.call-parse) 与 [错误处理与重试语义](unit:agt.harness.tools.errors)；同时需要 [observe-think-act 循环](unit:agt.harness.loop.cycle) 的调用位置直觉与 [上下文预算与内容选择](unit:agt.harness.context.budget) 的 token 账本。关联分工如下：协议的平台实现（网关、注册中心、凭证代理、多租户部署）属于 [Agent Infrastructure 工具层](topic:agt.infra.tools)；多智能体之间的拓扑、协商与群体错误传播属于 [Multi-Agent 协议](topic:agt.multi.protocols)；通用提示注入、审批与最小权限属于 [不可信输入与提示注入](unit:agt.harness.permissions.untrusted)、[审批与人类确认](unit:agt.harness.permissions.approval) 与 [最小权限与工具授权](unit:agt.harness.permissions.least-privilege)；产品侧的协议选型与系统架构属于 [产品架构](topic:app.product.architecture)。

岗位路径上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）在“Agent 循环与工具契约”阶段的核心内容，是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）在多步工具调用与集成阶段的必备能力，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）在 Harness 运行时集成时需要理解的上游协议语义。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4→5 阅读。先掌握 MCP 的三层角色、原语、生命周期与传输；再在同一架构上分析信任边界与授权；然后把视角扩展到 A2A 的 Agent Card 与任务生命周期；接着学习 Skills 的文件夹结构、渐进式披露与来源风险；最后回到模型 API 的 function calling 与结构化输出，把底层调用约定与上层协议串起来。若你已熟悉 OpenAI/Anthropic 工具调用，也可先读单元 5 建立 API 直觉，再回到单元 1。

**路线 B（线上问题诊断）**：工具没被发现或列表缺失 → 查 [MCP 架构与能力原语](unit:agt.harness.protocols.mcp) 的 `tools/list` 分页、能力协商与会话；工具描述或返回内容引发越权 → 查 [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust) 的工具投毒、阴影、OAuth 与确认；跨团队/跨厂商智能体委派失败或任务重复 → 查 [A2A：智能体间互操作](unit:agt.harness.protocols.a2a) 的 Agent Card、任务状态与幂等；提示词越写越长、流程复用困难 → 查 [Agent Skills 与渐进式披露](unit:agt.harness.protocols.skills) 的元数据预算与触发；参数解析失败、并行调用错配、结构化输出异常 → 查 [Function Calling 与结构化输出约定](unit:agt.harness.protocols.function-calling) 的严格模式、`tool_choice` 与 harness 回填。

**路线 C（研究复现与选型）**：比较协议方案与点对点集成时，先算 $N\times M$ 适配成本与协议端点成本，再核对信任与供应链代价；看到论文或厂商数字时，追问模型版本、schema 复杂度、提示、并行设置、评测集与日期；看到安全结论时，区分同行评议评测（如 AgentDojo）、预印本综述与官方规范，并检查防御层是否独立。

可观察的学习成果：① 能画出 MCP 与 A2A 的架构与消息流，并在给定场景下选择 MCP、A2A、Skills 或直接函数调用；② 能对一个 MCP 部署做信任边界审查，识别工具投毒、阴影、令牌透传与过宽 scope；③ 能写出工具调用循环的校验、权限、并行与错误回填伪代码，并解释严格 schema 的保证与例外；④ 能手算协议适配成本、工具目录 token、轮询开销、委派可靠性与重试期望，并据此做容量与预算规划。

## 研究前沿与开放问题

当前前沿由四条相互交织的线组成，证据类型需要分别标注。

1. **MCP 规范与安全治理（官方标准 + 预印本综述）**：2025-11-25 规范把 Streamable HTTP、OAuth 2.1 资源服务器、Tasks（实验性）、URL 模式 Elicitation、增量 scope 同意与 Authorization 更新纳入，并配套 Registry（预览）与 Extensions 独立文档（[MCP 规范](source:mcp-spec)，官方标准，2025）。安全侧，[MCP 安全综述](source:mcp-security-survey-2025)（预印本综述，arXiv 2025）梳理生命周期、威胁分类与防护；[从提示注入到协议利用](source:prompt-injection-protocol-2025)（预印本综述，arXiv 2025）覆盖主机—工具与智能体—智能体通信的 30 多种攻击技术；[NIST 提示注入防御分类修订](source:nist-prompt-injection-taxonomy-2026)（预印本系统综述，arXiv 2026）回顾 86 项研究并修订防御分类。争议在于：没有完备防御，各层防御的误报、延迟与相关性缺少统一评测；Registry 的身份、签名与撤回机制仍在演进。
2. **A2A 与跨协议互操作（开放标准）**：A2A 规范定义 Agent Card、任务状态、流式与推送、幂等、版本协商、安全方案、扩展与多协议绑定（[A2A 规范](source:a2a-spec)，开放标准，v1.0.0，2026）。开放问题：MCP 的 OAuth 2.1 与 A2A 的安全方案如何映射同一用户身份与 scope？Agent Card 的发现与信任治理由谁负责？取消、输入补充与补偿动作的状态机边界如何测试？
3. **Skills 的渐进式披露与供应链（工程博客/官方文档 + 预印本综述）**：Anthropic 的工程博客与 Claude Code 文档给出一手设计与加载规则（[Agent Skills 博客](source:anthropic-skills-blog)、[Claude Skills 文档](source:claude-skills-docs)，2025）；MCP 安全综述与协议威胁综述（均早于 Agent Skills 发布）覆盖插件、工具包与 MCP 的供应链和注入风险，可作为技能包的类比证据，但技能包专项评测仍稀少。开放问题：技能效果的独立评测、描述截断下的触发可靠性、跨宿主的权限声明与签名标准、技能组合冲突。
4. **结构化输出与语义正确性（官方博客/文档）**：OpenAI 的 Structured Outputs 公告描述受限解码、首次 schema 编译延迟与拒绝/截断/并行不兼容等边界（[Structured Outputs 公告](source:openai-structured-outputs-announcement)，官方博客，2024）；Anthropic 文档提供 JSON Schema 约束响应（[Structured outputs](source:anthropic-structured-outputs)，官方文档，2025）。开放问题：跨厂商 schema 子集与流式参数解析、并行调用与严格模式的组合、以及“格式正确”之后如何验证语义正确。

## 单元阅读顺序与检查方式

1. [MCP 架构与能力原语](unit:agt.harness.protocols.mcp)：能写出 host/client/server 职责、三类服务端与三类客户端原语、初始化与能力协商规则；能手算 12 宿主×40 工具的适配成本与 41 个工具目录的 token 占比。
2. [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust)：能解释 OAuth 2.1 资源服务器、受众绑定、令牌透传与困惑的代理人；能手算注入概率与三层防御的独立/最坏界；能为读文件 + 发邮件场景设计确认、roots 与审计。
3. [A2A：智能体间互操作](unit:agt.harness.protocols.a2a)：能画出任务状态机与 `taskId`/`contextId` 规则；能比较轮询、SSE 与推送；能手算 120 秒任务的轮询开销与 2-of-3 委派可靠性。
4. [Agent Skills 与渐进式披露](unit:agt.harness.protocols.skills)：能说明三级披露与 `SKILL.md` 字段差异；能手算 60 个技能全量注入与按需加载的 token 差；能列出技能包的注入与供应链控制。
5. [Function Calling 与结构化输出约定](unit:agt.harness.protocols.function-calling)：能对比两家 API 的工具定义、调用与回填；能推导带重试上限的期望尝试次数与并行时延；能解释受限解码的保证与例外。

检查方式：给定宿主数、工具数与成本参数，能否在十分钟内算出直接集成与协议集成的成本及盈亏平衡？给定 MCP 版本号与部署形态，能否判断传输、认证与能力协商是否合规？给定一段工具描述或工具返回，能否识别注入与越权路径并映射到控制？给定技能数量、元数据与正文长度，能否算出上下文成本与恶意包风险？给定 $p$、$n$、$K$，能否算出任务失败率与额外调用？完成标准是能独立复算五个单元的手算示例，并在诊断题中按“模型 API 约定 → 协议与传输 → 信任边界 → 技能/上下文 → 评估与审计”的顺序排查。
