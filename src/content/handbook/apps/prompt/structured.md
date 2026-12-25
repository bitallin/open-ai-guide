---
uid: app.prompt.structured
kind: topic
title: 结构化输出与约束
description: 从 JSON Schema 契约、受限解码、函数调用与校验容错四条路径，理解结构化输出的正确性、延迟与表达力权衡。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

大模型天然输出自由文本，但应用需要程序能消费的字段、枚举与工具参数。工程师最常见的做法是在提示里写“请只输出 JSON”，随后发现 Markdown 围栏、解释性前后文、缺失字段、字符串化的数字与越界枚举仍会进入下游。若一个对象有 12 个必填字段、每字段正确率 97%，独立假设下整份一次通过的概率只有 $0.97^{12}\approx 0.694$；再多一次重试或放宽约束都会带来 token、延迟与业务错误的连锁成本。结构化输出要解决的正是“把意图稳定转成机器可读结果”的问题，核心张力是**正确性、延迟、表达力与可维护性**：约束越强，语法越稳，但可能压窄开放文本的表达；推理端掩码越复杂，延迟可能上升；工具能执行真实动作，也带来权限与不可逆副作用；模式一旦演进，提示、解析器与业务规则必须一起迁移。

本模块不把结构化输出当成一个“JSON 模式开关”，而是拆成四段工程链路：先把输出契约写清楚，再理解生成时如何用语法约束消除非法 token，再把工具调用当作带权限与副作用的受控动作，最后用分层校验、错误反馈、流式完整性与审计处理失败。

学完本模块，你应能：

1. 为业务对象设计可执行的 JSON Schema 契约，区分模式校验与业务校验，并管理模式版本与兼容性。
2. 解释受限解码的状态机、词表掩码、词元边界与开销来源，判断语法合法与语义正确的差距。
3. 设计工具定义、参数校验、权限与幂等策略，以及并行调用、流式参数与部分失败的编排状态。
4. 实现解析分层、带错误路径的重试、截断与流式检查、降级与审计，并能手算失败率、期望尝试与成本。
5. 用证据分级阅读 2024–2026 年的引擎论文与官方文档，不把预印本自报加速比或厂商文档表述当作跨场景定律。

## 知识树：四个单元的分工

四个单元按“契约设计 → 生成约束 → 工具动作 → 失败恢复”递进，每个单元只负责一段边界，前后用接口衔接。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [JSON Schema 与输出契约](unit:app.prompt.structured.schema) | 字段、类型、枚举、必填与版本如何变成可校验契约？ | 误差累积、嵌套与 token 开销、模式+业务双层校验、版本兼容；不展开掩码机制与重试算法 |
| 2 | [受限解码与语法约束](unit:app.prompt.structured.decoding) | 非法 token 如何在采样阶段被屏蔽？开销与保证边界在哪里？ | 状态机/下推自动机、掩码与重归一化、词元边界、预计算与持久化栈、语法≠语义 |
| 3 | [函数调用与工具参数](unit:app.prompt.structured.tools) | 模型如何选择工具、填参数并安全执行？ | 工具描述与参数模式、校验/授权/幂等、并行与流式、部分失败与结果回执、MCP 接口边界 |
| 4 | [解析、重试与容错](unit:app.prompt.structured.validation) | 截断、缺字段、类型错误与业务失败如何被分类、修复与兜底？ | 解析分层、错误路径反馈、重试概率与成本、流式提交、人工复核与审计 |

<figure class="theory-figure">
<svg viewBox="0 0 720 214" role="img" aria-labelledby="structured-map-title structured-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="structured-map-title">结构化输出主题的四个单元与反馈闭环</title>
<desc id="structured-map-desc">四个单元从左到右依次为 JSON Schema 契约、受限解码与语法约束、函数调用与工具参数、解析重试与容错；下方一条虚线从校验容错返回契约与解码，表示用失败统计改进模式、约束与重试预算。</desc>
<defs>
<marker id="structured-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
<marker id="structured-map-feedback" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b57b22"/></marker>
</defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="44" width="158" height="82" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="68">1 契约与模式</text>
<text x="20" y="88" font-size="11" fill="#586779">JSON Schema · 字段/枚举</text>
<text x="20" y="106" font-size="11" fill="#586779">业务规则 · 版本</text>
<rect x="190" y="44" width="158" height="82" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="202" y="68">2 受限解码</text>
<text x="202" y="88" font-size="11" fill="#586779">状态机 · 词表掩码</text>
<text x="202" y="106" font-size="11" fill="#586779">词元边界 · 开销</text>
<rect x="372" y="44" width="158" height="82" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="384" y="68">3 函数调用与工具</text>
<text x="384" y="88" font-size="11" fill="#586779">描述 · 参数 · 权限</text>
<text x="384" y="106" font-size="11" fill="#586779">并行 · 流式 · 回执</text>
<rect x="554" y="44" width="158" height="82" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="566" y="68">4 解析与容错</text>
<text x="566" y="88" font-size="11" fill="#586779">分层校验 · 反馈重试</text>
<text x="566" y="106" font-size="11" fill="#586779">流式提交 · 审计</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#structured-map-arrow)">
<path d="M168 85 H188"/>
<path d="M350 85 H370"/>
<path d="M532 85 H552"/>
</g>
<g stroke="#b57b22" stroke-width="1.6" fill="none" stroke-dasharray="6 4" marker-end="url(#structured-map-feedback)">
<path d="M633 128 V166 H88 V130"/>
</g>
<text x="360" y="188" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#8a5a14">失败统计与审计反馈：调整模式、约束强度、工具授权与重试预算</text>
</svg>
<figcaption>图 1：四个单元从输出契约到受限解码、工具调用与失败恢复，虚线表示用校验与审计结果反向改进前端约束。</figcaption>
</figure>

边界：本主题只负责应用层的输出契约、生成约束、工具调用编排与输出容错。检索与引用的真实性归 [信息检索与 RAG](branch:app.rag)（如 [引用生成与句级归因](unit:app.rag.grounded.citation)）；Agent 运行时对工具注册、调用解析、权限审批与协议实现归 [Agent Harness 工具定义与函数调用](topic:agt.harness.tools) 与 [工具协议与互操作](topic:agt.harness.protocols)；MCP 的协议架构、安全信任与 A2A 归上述协议主题，不在本主题展开；API 消息、工具块与流式传输格式归 [消息、工具与多模态请求协议](unit:app.product.api.protocol)；注入防御的整体架构归 [提示注入与不可信输入](topic:app.prompt.injection)；工作流级重试、补偿与人工审批归 [从提示到工作流](topic:app.prompt.workflow)。

## 在技术演进主线中的位置

在 [输入设计与约束演进主线](story:app.prompt) 中，结构化输出处在「核心瓶颈」之后的「技术突破」段：当任务进入长上下文、多轮与外部数据，仅靠自然语言要求格式会同时遇到格式漂移、工具参数不可解析与失败不可恢复三类问题；结构化输出、函数调用与受限解码把模型结果变成可被程序消费、校验与编排的接口。当前主流组合是“系统提示与少量示例 + 结构化输出/工具调用 + 检索上下文 + 评测门禁”，其中结构化约束位于 Prompt 层与工具/工作流层的交界，向上承接指令与上下文，向下提供可控的字段与调用。

从证据看，这条路线有几个清晰节点。早期做法是把格式写进提示并用正则/JSON 解析兜底；随后，文法引导的受限解码被系统化：GCD 把形式文法用于结构化 NLP 任务（[Grammar-Constrained Decoding](source:grammar-decoding-2023)，同行评议，EMNLP 2023），Outlines 用有限状态机与词表索引实现引导生成（[Efficient Guided Generation](source:outlines-2023)，预印本，2023）；2024 年提出、2025 年发表于 MLSys 的 XGrammar 进一步把词表拆分、持久化栈与推理引擎协同，论文摘要报告最高 100 倍相对加速与近零端到端开销（[XGrammar](source:xgrammar-2024)，同行评议，MLSys 2025，自报结果，依赖配置）；同一时期，厂商把 JSON Schema 约束输出与函数调用做进 API（[Structured Outputs guide](source:openai-structured-outputs)，官方文档，2025；[Function calling guide](source:openai-function-calling)，官方文档，2025），工具设计与评测也成为工程实践（[Writing effective tools for agents](source:anthropic-tools)，工程博客，2025）。工具协议生态的扩张则把发现、调用与权限边界标准化，同时带来新的信任问题（[MCP 综述](source:mcp-security-survey-2025)，综述，2025；协议架构归 `agt.harness.protocols`）。

这条演进线的局限也很明确：受限解码只保语法/模式层合法，不保证字段值真实与业务正确；函数调用把模型输出接到真实副作用，带来权限、幂等与注入风险；协议标准化不会自动给出安全保证；官方文档与预印本数字会随版本、模型、文法与硬件变化。因此本主题始终把“语法保证—业务校验—容错审计”分三层讲，避免把某一层的成功当作端到端正确。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics)：先掌握指令结构、系统/用户分层、少样本与失效模式，尤其是 [指令结构与验收标准](unit:app.prompt.basics.instruction) 中“目标—输入—约束—验收”的写法。没有这层基础，容易把 Schema 当成提示词的替代品，或把格式失败误诊为“模型不听话”。

关联主题按方向分三类。上下文与注入侧：[上下文工程](topic:app.prompt.context) 提供 token 预算与窗口约束（模式与工具定义都会占用上下文），[提示注入与不可信输入](topic:app.prompt.injection) 说明工具结果与外部文本为何必须当数据隔离。流程与执行侧：[从提示到工作流](topic:app.prompt.workflow) 负责跨步骤重试、路由、回退与人工审批；[Agentic RAG](topic:app.rag.agentic) 把检索结果作为工具参数与观察接入。Agent 与产品侧：[Agent Harness 工具定义与函数调用](topic:agt.harness.tools) 细化工具注册、调用解析与错误语义；[工具协议与互操作](topic:agt.harness.protocols) 负责 MCP/A2A 架构与安全；[消息、工具与多模态请求协议](unit:app.product.api.protocol) 与 [流式输出与增量协议](unit:app.product.api.streaming) 定义请求、工具块与流式传输格式。

岗位路线上，本主题是 [LLM 应用工程师](path:llm-app) 核心阶段“提示、调用与结构化输出”的直接基础，也是 [RAG 与搜索算法工程师](path:rag-search) 在查询理解和数据管道中必须掌握的接口能力，以及 [Agent 应用工程师](path:agent-app) 理解工具调用、权限与失败语义的入口。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 顺序阅读。每读一个单元完成一项手算：单元 1 计算字段误差累积与模式 token 开销；单元 2 手算掩码 softmax 重归一化与 128K 词表掩码内存；单元 3 计算工具数量—token—选择成功率的盈亏平衡点与并行部分失败概率；单元 4 计算带反馈重试与盲重的残留失败率、期望尝试次数与截断概率。

**路线 B（线上故障诊断）**：遇到结构化相关故障先按现象分流。解析失败多且集中 → 查单元 4（截断/围栏/流式提交）；Schema 通过但业务失败 → 查单元 1（业务校验缺失）与单元 3（工具参数业务校验与权限）；延迟变高但输出正确 → 查单元 2（掩码/文法开销）与单元 3（串行/重试次数）；工具动作重复或越权 → 查单元 3（幂等、授权、并行重试）；输出合法但内容敷衍 → 查单元 1 的字段自由度过窄与单元 2 的过度约束。

**路线 C（研究与架构选型）**：精读 Outlines、GCD、XGrammar 与厂商结构化输出/函数调用文档、MCP 综述；每读一项都记录模型、文法、词表、硬件、基线、提示与评测集；把“最高加速比”“近零开销”拆成问题规模、上下文相关 token 比例、缓存命中与引擎集成方式，再判断是否适用于自己的负载。

可观察学习成果：① 能独立把一个业务对象写成带业务校验与版本规则的契约；② 能解释并估算受限解码的掩码、边界与开销，区分语法与语义保证；③ 能设计工具定义、授权、幂等与并行/流式编排状态，并说明 MCP 等协议的接口边界；④ 能实现带错误路径反馈、有限重试、流式提交与审计的容错链路，并用概率/成本算例论证预算。

## 研究前沿与开放问题

2024–2026 年的前沿可以归为三条线。**生成约束引擎**：XGrammar（[XGrammar](source:xgrammar-2024)，同行评议，MLSys 2025）以词表拆分、持久化栈与推理引擎协同降低约束解码开销，摘要报告最高 100 倍加速与近零端到端开销，但结果是论文自报、条件依赖；上游机制见 [受限解码与语法约束](unit:app.prompt.structured.decoding)。**接口与工具生态**：厂商文档把 Schema 约束输出、工具定义与调用做成标准接口（[Structured Outputs guide](source:openai-structured-outputs)，官方文档，2025；[Function calling guide](source:openai-function-calling)，官方文档，2025），工程侧出现以评测驱动的工具设计原则（[Writing effective tools for agents](source:anthropic-tools)，工程博客，2025）；这些是产品文档与一手经验，保证范围与行为随版本变化。**工具协议与信任边界**：MCP 生态扩展了发现、调用与权限边界，也把提示注入、越权与数据外泄扩展到协议层（[MCP 综述](source:mcp-security-survey-2025)，综述，2025）；协议架构与安全理论归 Agent Harness 工具协议主题，本主题只保留应用侧校验、回执与权限边界。

开放问题集中在五处。第一，**语义正确性**：语法/模式合法容易量化，“合法但错误”如何低成本检测、如何在评测中分层报告仍缺统一标准。第二，**跨供应商互操作与版本治理**：JSON Schema 子集、严格模式、错误/拒绝状态与流式行为各不相同，模式、提示与模型三方升级的契约测试、灰度与回放方法尚未标准化。第三，**约束与推理质量**：对需要中间推理的任务，强约束字段、开放字段与自由推理如何配比，如何预测约束前后语义质量变化。第四，**截断、流式与部分失败**：输出预算、字段级暂定提交、撤回与幂等如何与读写路径一致地结合，尤其跨工具与人工审批时。第五，**工具选择与权限**：大规模工具库的检索、描述质量与投毒风险、最小权限与审批粒度的可用性代价，仍缺少公开、可复现的统一基准。以上结论都绑定模型、接口版本与任务分布，应在自己的评测集上复验。

## 单元阅读顺序与检查方式

建议按以下顺序阅读，并在每步做一次自检：

1. [JSON Schema 与输出契约](unit:app.prompt.structured.schema)：能写出带字段、类型、枚举、必填、附加属性策略与版本号的模式；能解释为什么 Schema 通过不等于业务正确，并手算 12 字段误差累积与模式 token 开销。
2. [受限解码与语法约束](unit:app.prompt.structured.decoding)：能画出状态机/下推自动机与掩码公式，手算掩码 softmax、位集内存与预计算收益；能说出语法合法不保证语义、以及截断与词元边界失效条件。
3. [函数调用与工具参数](unit:app.prompt.structured.tools)：能设计工具描述与 Schema、校验/授权/幂等顺序、结果回执与并行/流式状态；能手算工具选择盈亏平衡与部分失败概率，并说清 MCP 只在本页哪条边界出现。
4. [解析、重试与容错](unit:app.prompt.structured.validation)：能实现分层校验、错误路径反馈、有限重试与流式提交；能手算带反馈与盲重的残留失败率、期望尝试、截断概率，并设计审计与人工降级。

检查方式：给定一个真实业务场景（如退款申请或病历摘要），在十分钟内回答四个问题——契约如何分层与分版本；生成阶段哪类错误可由约束消除、哪类不能；哪些工具动作需要授权、幂等与并行状态；失败后按哪类错误重试、降级与留痕。若能把四个单元的手算例子独立复算并说清前提、单位与失效条件，且能指出相邻主题（工作流、RAG、Agent 工具协议、注入防御）各自的归属，即达到本主题的完成标准。
