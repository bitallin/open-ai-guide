---
uid: app.product
kind: branch
title: LLM 应用架构与产品工程
description: 从模型 API、分层架构与路由、记忆、应用评估与质量门禁，到安全合规、可观测性与产品交付，建立把概率性模型能力组织成可评估、可运维、可交付系统的工程知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

模型 API 本身只提供一次概率性的文本/结构化输出；真实产品还要面对多租户、限流、成本、幻觉、隐私、合规、版本升级与用户信任。**LLM 应用架构与产品工程要回答：如何把不确定的模型能力组织成质量可度量、成本可控制、故障可恢复、风险可治理、体验可交付的产品系统？** 这不是“把模型接进后端”那么简单，而要在**质量—成本—延迟—风险**四个维度之间持续做工程取舍。

与确定性软件不同，LLM 应用的每个请求都可能以一定概率失败：模型可能答错、拒答、格式漂移、引用错误或不连贯。系统不能假设单次调用正确，而要通过**分层架构**（网关、编排、能力、数据、可观测）、**缓存与路由**（前缀/语义缓存、模型路由、级联与降级）、**记忆**（短期会话状态、长期事实与记忆评估）、**评估**（分层评测集、LLM 裁判校准、统计门禁、在线实验）、**安全**（政策、护栏、隐私、合规、治理）与**可观测性**（trace、指标、事故响应）来“兜住”概率性，并在失败时优雅降级、可追溯、可回滚。

本方向的核心矛盾可以概括为四组：

- **质量与成本/延迟**：更大模型、更多检索与重排、多裁判与多抽样通常提升质量，但直接推高 token 成本与尾延迟；路由、级联、缓存和批处理是降本手段，却引入误判、陈旧与一致性风险。
- **个性化与隐私合规**：记忆与长期状态提升体验，但记忆是隐私敏感数据，需最小化收集、权限隔离、保留期与删除传播；语义缓存与提示缓存可能跨租户泄漏。
- **评测的规模化与可信度**：LLM 裁判能扩展评估，但存在位置、冗长、自我偏好与校准问题；线上指标与离线分数可能脱节，统计方差会制造“假回归/假提升”。
- **速度与安全治理**：快速迭代要求频繁发布，但模型升级、提示变更、索引重建与合规要求需要门禁、审计、事件响应与回滚；过度护栏又损害体验与可用性。

本方向只建设理论原理、机制、评估与设计方法，不提供可运行工程代码、部署脚本或 Demo；推理引擎与 KV/前缀缓存机制归 [大模型推理系统](branch:sys.inf)，Agent 依赖的 Agent Loop 与工具协议编排归 [Agent 智能体](branch:agt.found)，评测统计与安全攻防理论归 [评估、安全与研究](branch:ev.eval)，RAG 的检索与索引细节归 [信息检索与 RAG](branch:app.rag)。

## 知识树：六个模块的分工与依赖

本方向由六个主题、二十五个知识单元构成，按“调用层 → 架构层 → 状态层 → 评估层 → 安全层 → 交付层”递进：

<figure class="theory-figure">
<svg viewBox="0 0 740 280" role="img" aria-labelledby="product-map-title product-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="product-map-title">LLM 应用架构与产品工程六个模块</title>
<desc id="product-map-desc">模型 API 是入口，应用架构与路由组织能力层，记忆保存状态，评估与安全贯穿质量与风险，交付与可观测性连接用户与线上运行。</desc>
<defs><marker id="product-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="18" y="26" width="164" height="66" rx="9" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="30" y="52" font-weight="700">1 模型 API 与成本</text><text x="30" y="72" font-size="10" fill="#586779">协议 · 流式 · 重试 · 缓存计费</text>
<rect x="206" y="26" width="164" height="66" rx="9" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.6"/>
<text x="218" y="52" font-weight="700">2 应用架构与路由</text><text x="218" y="72" font-size="10" fill="#586779">分层 · 路由 · 缓存 · 降级</text>
<rect x="394" y="26" width="164" height="66" rx="9" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.6"/>
<text x="406" y="52" font-weight="700">3 记忆与用户状态</text><text x="406" y="72" font-size="10" fill="#586779">短期 · 长期 · 情节 · 遗忘</text>
<rect x="582" y="26" width="150" height="66" rx="9" fill="#fff7ea" stroke="#b57b22" stroke-width="1.6"/>
<text x="594" y="52" font-weight="700">4 应用评估</text><text x="594" y="72" font-size="10" fill="#586779">数据 · 裁判 · 门禁 · 在线</text>
<rect x="110" y="128" width="230" height="66" rx="9" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.6"/>
<text x="122" y="154" font-weight="700">5 安全、隐私与合规</text><text x="122" y="174" font-size="10" fill="#586779">政策 · 护栏 · 隐私 · 治理/事故</text>
<rect x="390" y="128" width="240" height="66" rx="9" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.6"/>
<text x="402" y="154" font-weight="700">6 需求、交付与体验</text><text x="402" y="174" font-size="10" fill="#586779">问题 · UX · 迭代 · 运营/可观测性</text>
<rect x="90" y="226" width="560" height="34" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="108" y="248" font-size="11" fill="#586779">贯穿口径：任务成功率 · p95 延迟 · 单位任务成本 · 安全/合规风险 · 用户信任与可纠正性</text>
</g>
<g stroke="#586779" stroke-width="1.7" fill="none" marker-end="url(#product-map-arr)">
<path d="M182 59 H204"/><path d="M370 59 H392"/><path d="M558 59 H580"/>
<path d="M290 92 V106 H226 V126"/><path d="M476 92 V106 H510 V126"/>
</g>
</svg>
<figcaption>图 1：调用层、架构层与状态层构成应用骨架；评估定义质量与门禁、安全约束风险边界、交付与可观测性连接用户与线上运行。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [模型 API、流式与成本](topic:app.product.api) | 如何稳定调用模型并计算成本？ | 消息/工具/多模态协议、流式增量协议、限流重试与错误处理、Token 计费/批处理/提示缓存；推理引擎内部调度归 [大模型推理系统](branch:sys.inf) |
| [应用架构与路由](topic:app.product.architecture) | 如何分层、路由、缓存与降级？ | 分层架构（网关/编排/能力/数据/可观测）、模型与提示路由、语义/提示缓存、回退降级；Agent 模式归 [设计模式与编排](topic:agt.harness.patterns) |
| [记忆与用户状态](topic:app.product.memory) | 如何跨轮次与会话保持用户状态？ | 短期会话与上下文状态、长期记忆抽取/写入/召回、情节记忆与反思、记忆评估/隐私/遗忘；记忆认知理论归 [记忆机制](topic:agt.found.memory)，Agent 上下文压缩归 [上下文管理、压缩与工件](topic:agt.harness.context) |
| [应用评估与质量门禁](topic:app.product.eval) | 如何知道版本变更变好还是变坏？ | 评测集与任务分布、LLM 裁判/规则/人工抽检、CI 门禁与发布流程、在线实验与用户反馈；统计显著性理论归 [评估、安全与研究](branch:ev.eval) |
| [应用安全、隐私与合规](topic:app.product.safety) | 如何控制内容、权限、隐私与合规风险？ | 风险政策、输入输出护栏、隐私/删除/数据最小化、审计/事件响应/供应链；注入攻防原理归 [提示注入与不可信输入](topic:app.prompt.injection) 与 [安全、对齐与可解释性](branch:ev.safe) |
| [需求、交付与体验](topic:app.product.delivery) | 如何把能力交付为可信产品并持续运营？ | 需求定义与任务边界、交互设计与期望管理、原型/实验/上线节奏、运营/成本/持续改进、可观测性/追踪/事故响应 |

六个主题构成一条闭环：**API** 是成本与可靠性的源头；**架构**把模型调用、检索、工具与缓存组织成可运营系统；**记忆**让应用有状态；**评估**提供质量信号与门禁；**安全**给出风险边界与合规约束；**交付与可观测性**把产品价值、用户体验与线上反馈带回下一轮迭代。评估与安全不是发布前的“检查项”，而是与调用/架构同等的一等公民：没有评估就无法判断路由、缓存、记忆与模型升级是否真正有效；没有安全与合规，系统规模越大风险越高。本方向不重复讲 RAG 的检索算法（见 [信息检索与 RAG](branch:app.rag)）或 Agent 的规划与工具协议（见 [Agent 智能体](branch:agt.found)），只在架构与产品层面定义它们的接口、门禁与治理。

## 在技术演进主线中的位置

LLM 应用工程从 2023 年的“提示 + API 调用”迅速演进为多层平台。其演进主线见 [LLM 应用工程演进主线](story:app.product)。

**第一阶段：单次 API 调用与提示模板（2020–2023）。** 早期应用把用户输入拼进提示，通过一次 Chat Completion 返回文本；开发者很快遇到**令牌计费、速率限制、错误重试、流式体验**等问题。模型 API 文档与 SDK 开始提供流式、函数调用、批处理与缓存等能力（[OpenAI Function Calling](source:openai-function-calling)、[Anthropic Tool Use](source:anthropic-tool-use)、[Anthropic Prompt Caching](source:anthropic-prompt-caching)、[OpenAI Structured Outputs](source:openai-structured-outputs)）。局限是应用逻辑散落在业务代码里，状态、缓存、降级与质量评估都缺失；模型版本变化即可让线上表现漂移。

**第二阶段：RAG 与工具化，应用架构起步（2023–2024）。** 检索增强（[RAG](source:rag-2020)、[RAG Survey 2023](source:rag-survey-2023)）与函数调用让应用能访问外部知识和工具；向量数据库、编排框架与缓存出现。语义缓存（[MeanCache](source:mean-cache-2024)）、模型路由（[RouteLLM](source:route-llm-2024)、[RouterBench](source:routerbench-2024)）与级联降本（[FrugalGPT](source:frugalgpt-2023)）开始系统化。评估主要依赖人工抽检与固定样例，缺少统计意识与门禁；记忆系统从 MemGPT（[MemGPT](source:memgpt-2023)）与 Generative Agents（[Generative Agents](source:generative-agents)）等研究走向工程。

**第三阶段：评估、护栏与可观测性成为基础设施（2023–2024）。** LLM 裁判（[MT-Bench](source:mtbench-2023)）把评估规模化，但也暴露出位置与自我偏好等偏差（[Fair Evaluators](source:fair-evaluators-2023)）；安全护栏从内容审核扩展到可编程对话约束（[Llama Guard](source:llamaguard-2023)、[NeMo Guardrails](source:nemo-guardrails-2023)）；OWASP 发布 LLM 应用 Top 10（[OWASP LLM Top 10](source:owasp-llm-top10)），NIST 发布 AI 风险管理框架（[NIST AI RMF](source:nist-ai-rmf)）；可观测性与追踪工具开始出现。

**第四阶段：评测校准、路由与缓存安全、合规落地（2024–2025）。** 评估走向可校准与可复现：LLM-as-a-Judge 综述（[LLM-as-a-Judge Survey](source:llm-judge-survey-2024)）、开源裁判模型（[Prometheus 2](source:prometheus-2-2024)）、自我偏好研究（[Self-Preference](source:self-preference-2024)）与误差条方法（[Adding Error Bars to Evals](source:errorbars-2024)）强调统计纪律；长上下文与检索评估（[RAGChecker](source:ragchecker-2024)、[RAGTruth](source:ragtruth-2024)）让应用评估可以下钻到组件。安全与合规方面，OWASP 2025 更新应用风险（[OWASP LLM Top 10](source:owasp-llm-top10)）、NIST GenAI Profile（[NIST AI 600-1](source:nist-genai-600-1-2024)）、EU AI Act（[EU AI Act](source:eu-ai-act-2024)）、GDPR（[GDPR](source:gdpr)）与 [NIST SP 800-61r3](source:nist-sp-800-61r3) 形成从风险管理到事件响应的标准集合。记忆系统走向可扩展与企业级：Mem0（[Mem0](source:mem0-2025)）、A-MEM（[A-MEM](source:a-mem-2025)）与长期记忆评测（[LongMemEval](source:longmemeval-2024)）提出写入、抽取、检索与评估问题；生成式应用的评测也分化出专门的 RAG/Agent 管线。缓存与提示工程方面，提示缓存成为降本核心，但其计时侧信道与隔离风险被审计研究揭示（[Auditing Prompt Caching](source:auditing-prompt-caching-2025)、[CacheProbe](source:cacheprobe-2026)）。路由与级联从单点方法走向系统综述（[Dynamic Model Routing and Cascading](source:model-routing-survey-2026)）。

**第五阶段：可观测性标准、Agent 化与治理深化（2025–2026）。** OpenTelemetry 的 GenAI 语义约定（[OpenTelemetry GenAI Semantic Conventions](source:otel-genai)）与 Langfuse 等 LLM 可观测性平台（[Langfuse Docs](source:langfuse-docs)）把模型调用、检索、工具与评估统一到 trace 与指标；Google SRE 的 SLO/事故响应实践（[SRE Book](source:sre-book)）与 NIST SP 800-61r3 把可靠性工程引入 LLM 应用。安全侧，护栏模型与红队基准（[WildGuard](source:wildguard-2024)、[HarmBench](source:harmbench-2024)、[Guardrails 综述](source:guardrails-2024)）走向开放评测；RAG 成员推断（[Riddle Me This!](source:mia-rag-2025)）与缓存审计让隐私边界延伸到检索与缓存层。人机交互指南（[Apple HIG ML](source:apple-hig-ml)、[People + AI Guidebook](source:pair-guidebook)、[Microsoft HAX Toolkit](source:microsoft-hax)）为“可纠正、可解释、可接管”的产品体验提供原则。同时，多 Agent 与工具协议（[Agent 2 Agent](source:a2a-spec)、[MCP](source:mcp-spec)）由 Agent 领域承接，但应用架构必须为其预留权限、审批与可观测性。

贯穿演进的主线是：**从“调用一次模型”到“运营一个概率性系统”**；从靠模型能力单点提升，到靠架构、评估、记忆、缓存、安全与可观测性共同保证质量与成本。每一个降本手段（路由、缓存、批处理、小模型）都带来新风险（误判、陈旧、跨租户泄漏、质量漂移），因此必须纳入评估与治理闭环，而不是孤立优化。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics) 与业务系统/软件工程常识（可选阅读 [网络、数据库与分布式基础](topic:fnd.eng.networks) 与 [操作系统、内存与并发](topic:fnd.eng.os)）；评估主题需要 [模型评估与统计推断](topic:fnd.ml.statistics)；架构主题需要 [RAG 架构演进](topic:app.rag.arch) 与 [从提示到工作流](topic:app.prompt.workflow)。跨域边界：

- **系统领域**：推理服务的批处理、KV/前缀缓存、容量与 SLO 归 [大模型推理系统](branch:sys.inf)；本方向只使用其价格与延迟模型，不重复实现调度与内核。
- **Agent 领域**：Agent Loop、工具协议（MCP/A2A）、权限与沙箱、运行时可观测性分别归 [Agent Harness](branch:agt.harness) 与 [Agent Infrastructure](branch:agt.infra)；本方向处理“应用如何接入与治理这些能力”。
- **评估与安全领域**：统计显著性、裁判心理测量、对齐与安全攻防理论归 [评估、安全与研究](branch:ev.eval)；本方向应用这些理论做产品门禁、护栏与合规。
- **提示与 RAG 领域**：提示设计、上下文工程与检索管线分别归 [Prompt Engineering 与 Context Engineering](branch:app.prompt) 与 [信息检索与 RAG](branch:app.rag)；本方向只定义它们在应用架构中的组合与接口。

岗位路径上，本方向是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的完整核心栈，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的产品与评估阶段、**RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的在线系统与记忆进阶、**AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）与 **推理优化工程师**（[推理优化工程师](path:inference)）的成本/服务指标关联、**AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）的应用侧落地。不同岗位的侧重不同：应用工程师要能端到端设计并交付；Agent 应用工程师强调工具、权限与多步任务评估；平台/Infra 工程师强调成本、容量与可观测性；评估与安全岗位强调指标、红队与合规。

## 学习路线与学习成果

**路线 A：首次系统学习（调用 → 架构 → 记忆 → 评估 → 安全 → 交付）。** 先读 [模型 API、流式与成本](topic:app.product.api)，理解消息协议、流式增量、限流重试与 token 计费；再读 [应用架构与路由](topic:app.product.architecture)，画出网关、编排、能力、数据与可观测分层；接着读 [记忆与用户状态](topic:app.product.memory)，区分短期/长期/情节记忆并理解写入、召回与遗忘；然后读 [应用评估与质量门禁](topic:app.product.eval)，掌握数据集、裁判、统计门禁与在线实验；再读 [应用安全、隐私与合规](topic:app.product.safety)，把政策和法规落到护栏、隐私与治理；最后读 [需求、交付与体验](topic:app.product.delivery)，把需求、UX、迭代与可观测性连成产品闭环。

**路线 B：按线上问题诊断。** 成本超支 → 查 [模型 API、流式与成本](topic:app.product.api) 的计费/缓存/批处理，再查 [应用架构与路由](topic:app.product.architecture) 的路由与缓存命中；延迟抖动 → 查路由/级联、缓存与超时重试，回到 [应用架构与路由](topic:app.product.architecture)；输出质量问题 → 查 [应用评估与质量门禁](topic:app.product.eval) 的评测集与裁判偏差，再定位提示/检索（[Prompt Engineering 与 Context Engineering](branch:app.prompt)、[信息检索与 RAG](branch:app.rag)）；越权/隐私投诉 → 查 [应用安全、隐私与合规](topic:app.product.safety) 与 [提示注入与不可信输入](topic:app.prompt.injection)；用户不信任或不会用 → 查 [需求、交付与体验](topic:app.product.delivery) 的期望管理与可纠正交互。

**路线 C：研究/审计路线。** 对每个“路由降本 X%”“语义缓存提效 Y%”“裁判与人类一致率 Z%”的结论追问：评估集与线上分布是否一致？模型版本、提示、取样参数与延迟预算？是否把成本转嫁到重试/降级/人工？统计显著性如何？安全与权限是否覆盖？阅读 2024–2026 论文、官方文档与标准时区分同行评议、预印本、厂商文档与博客，并检查是否存在自我偏好、基准污染或成本漏算。

完成本方向学习后，应形成五类可观察能力：① **成本与调用工程**——能读懂消息/流式协议，设计重试、幂等、退避与预算，手算 token/缓存/批处理成本；② **架构与路由**——能画出分层架构与请求流，选择模型路由、语义缓存与降级策略并说明失效条件；③ **评估与门禁**——能构建分层评测集、选择裁判与规则、设计带统计不确定性的发布门禁与在线实验；④ **安全与合规**——能把风险政策映射为输入/工具/输出拦截点，设计隐私最小化、删除与事件响应；⑤ **交付与观测**——能定义需求边界与可纠正 UX，设计 trace/指标/SLO 与版本回滚，形成持续改进闭环。

## 研究前沿与开放问题

当前前沿与争议集中在六组问题，详细论证与来源见各主题“前沿与开放问题”与 [研究调研记录](story:app.product)：

1. **模型路由与级联的系统化**：RouteLLM、RouterBench 之后，2026 年综述把动态路由与级联作为独立研究方向（[Dynamic Model Routing and Cascading](source:model-routing-survey-2026)）。开放问题：分布漂移下路由器的可靠性、误判成本、路由与缓存/批处理的交互，以及质量-成本帕累托的可复现评测。
2. **LLM 裁判的校准与统计纪律**：LLM-as-a-Judge 综述（[LLM-as-a-Judge Survey](source:llm-judge-survey-2024)）、Prometheus 2（[Prometheus 2](source:prometheus-2-2024)）、自我偏好（[Self-Preference](source:self-preference-2024)）、心理测量视角（[Psychometric Judge](source:psychometric-judge-2026)）与误差条（[Error Bars](source:errorbars-2024)）共同表明裁判并非可靠“金标”。开放问题：裁判分数与人类偏好的一致性在哪些任务/维度达到可用阈值？多裁判/校准/配对比较如何控制成本？样本量与置信区间如何进入门禁？
3. **提示缓存、语义缓存与隔离安全**：提示缓存（[Anthropic Prompt Caching](source:anthropic-prompt-caching)）是重要降本手段，但审计研究发现缓存时序可以泄漏跨用户信息（[Auditing Prompt Caching](source:auditing-prompt-caching-2025)），网关缓存隔离需要专门审计（[CacheProbe](source:cacheprobe-2026)）；语义缓存存在误命中与陈旧风险（[MeanCache](source:mean-cache-2024)、[vCache](source:vcache-2025)）。开放问题：如何在命中率、TTL、权限、隐私与成本之间设计缓存键与失效协议？
4. **可扩展记忆与长期评估**：Mem0（[Mem0](source:mem0-2025)）、A-MEM（[A-MEM](source:a-mem-2025)）、Agent Workflow Memory（[AWM](source:awm-2024)）与记忆综述（[Memory Survey](source:memory-survey-2024)、[Memory Survey 2024](source:memory-survey-2024)）推动记忆系统化；LongMemEval（[LongMemEval](source:longmemeval-2024)）提供长期交互评测。开放问题：记忆抽取与图化是否优于简单检索？记忆评估如何避免污染与裁判偏差？删除权、跨端一致性与记忆投毒如何保证？
5. **护栏、隐私攻击与合规治理**：WildGuard（[WildGuard](source:wildguard-2024)，NeurIPS 2024 D&B）、HarmBench（[HarmBench](source:harmbench-2024)，ICML 2024）与护栏立场论文（[Guardrails](source:guardrails-2024)，ICML 2024 Position）推动安全评测开放化；Riddle Me This! 的 Interrogation Attack（[Riddle Me This!](source:mia-rag-2025)）揭示检索系统成员推断；NIST GenAI Profile（[NIST AI 600-1](source:nist-genai-600-1-2024)）、EU AI Act（[EU AI Act](source:eu-ai-act-2024)）与 NIST SP 800-61r3（[NIST SP 800-61r3](source:nist-sp-800-61r3)）构成合规与事件响应基线。开放问题：护栏对自适应越狱与间接注入的鲁棒性、误报/漏报校准、合规解释的确定性，以及跨租户缓存/记忆隔离的技术证明。
6. **可观测性标准化与交付体验**：OpenTelemetry GenAI 语义约定（[OpenTelemetry GenAI](source:otel-genai)）与 Langfuse 等平台（[Langfuse Docs](source:langfuse-docs)）正把 trace、成本与评估统一；人机交互指南（[People + AI Guidebook](source:pair-guidebook)、[Microsoft HAX Toolkit](source:microsoft-hax)、[Apple HIG ML](source:apple-hig-ml)）强调可纠正与渐进披露。开放问题：如何在不泄露敏感提示的前提下采样与审计？线上质量漂移如何用统计方法检测？用户对概率性输出的信任校准如何量化并在界面中体现？

总体而言，本方向的“最佳实践”高度依赖模型版本、流量分布、合规辖区与成本结构；正文会明确每个结论的条件与证据类型，不把厂商推荐、单一基准或预印本结果当作普适规律。
