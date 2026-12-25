---
uid: app.prompt
kind: branch
title: Prompt Engineering 与 Context Engineering
description: 从指令分层、推理提示、上下文预算、结构化输出与自动优化，到注入防御与工作流编排，建立把任务意图稳定转成模型输入并控制成本、风险与可控性的工程知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

大模型本身是一个概率性的序列生成器，它并不知道应用要什么格式、遵循什么政策、什么时候该拒答，也不会自动看到用户刚上传的文档或刚刚变化的库存。**提示与上下文工程要回答：如何把任务意图、可用证据、约束与验收标准，组织成模型能够稳定消费的输入，并在有限的上下文窗口、延迟预算与安全边界内，让输出可检查、可纠错、可归因？** 这既不是“写好一句咒语”的技巧，也不是把模型换大就能解决的问题。

可以用一个统一的视角理解本方向：模型在每个解码步只看到**此刻的上下文**，而上下文的每一段内容都在争夺有限的注意力与 token 预算。于是应用面临一个四元权衡——**信息完整性**（关键证据不能丢）、**注意力有效性**（有效上下文远小于标称窗口，中间位置与长噪声会降低利用）、**成本与延迟**（输入 token、压缩、多次采样、重试都要付费）、**可控与安全**（指令与不可信数据必须分层，工具与权限要最小化）。任何提示技巧、上下文压缩、约束解码、自动优化或工作流编排，本质上都是在这四个维度上做取舍。

更具体地说，本方向覆盖一组相互依赖的工程矛盾：

- **指令与数据的边界**：系统规则、用户意图、检索证据和工具返回混在同一上下文里时，谁有权覆盖谁？一条藏在网页里的“忽略前文”是否会被执行？
- **显式推理与模型内化推理的边界**：思维链、自洽投票、树搜索曾用提示换推理；推理模型（R1/o1 类）把长思考练进权重之后，哪些提示仍然有效，哪些只是增加延迟并制造不忠实的解释？
- **窗口预算与有效利用**：标称 128K/1M token 的窗口不等于模型能同样好地利用每一段；预算表、证据排序、压缩与外部记忆是不同层面的手段。
- **自然语言输出与程序契约**：结构化输出、JSON Schema、受限解码与函数调用决定模型能否被下游系统可靠消费；语法合法仍不等于语义正确。
- **手工提示与自动优化**：从 APE、DSPy、TextGrad 到 GEPA，提示本身成为可搜索、可编译、可进化的参数，但评测依赖、过拟合与成本也随之放大。

本方向只建设理论原理、机制推导、手算估算与伪代码，不提供可运行工程代码或环境搭建；具体模型的注意力与训练机制属于 [Transformer 与模型架构](branch:core.arch)，推理服务的 KV 与前缀缓存属于 [大模型推理系统](branch:sys.inf)，Agent 的上下文压缩/工件/子代理编排属于 [Agent Harness](branch:agt.harness)。

## 知识树：七个模块的分工与依赖

本方向由七个主题、三十个知识单元构成，按“输入设计 → 推理与上下文 → 约束与优化 → 防御与编排”的递进组织：

<figure class="theory-figure">
<svg viewBox="0 0 740 300" role="img" aria-labelledby="prompt-map-title prompt-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="prompt-map-title">Prompt 与 Context Engineering 七个模块的结构</title>
<desc id="prompt-map-desc">第一层是提示设计基础，向推理提示、上下文工程、结构化输出、自动优化、提示注入与工作流六个模块展开；六个模块共享指令、证据、约束与安全边界。</desc>
<defs><marker id="prompt-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="250" y="14" width="240" height="54" rx="9" fill="#eef6f4" stroke="#057465" stroke-width="1.6"/>
<text x="264" y="38" font-weight="700">1 提示设计基础</text>
<text x="264" y="56" font-size="10" fill="#586779">指令分层 · 角色 · 示例 · 多模态 · 失效</text>
<rect x="10" y="100" width="216" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="22" y="124" font-weight="700">2 推理提示与反思</text>
<text x="22" y="142" font-size="10" fill="#586779">CoT · 分解 · 搜索 · 反思边界</text>
<rect x="248" y="100" width="226" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="260" y="124" font-weight="700">3 上下文工程</text>
<text x="260" y="142" font-size="10" fill="#586779">窗口预算 · 位置 · 压缩 · RAG/长上下文</text>
<rect x="496" y="100" width="234" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="508" y="124" font-weight="700">4 结构化输出与约束</text>
<text x="508" y="142" font-size="10" fill="#586779">Schema · 受限解码 · 工具 · 校验</text>
<rect x="10" y="186" width="216" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="22" y="210" font-weight="700">5 提示优化与自动提示</text>
<text x="22" y="228" font-size="10" fill="#586779">搜索 · DSPy · 文本梯度 · GEPA</text>
<rect x="248" y="186" width="226" height="58" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="260" y="210" font-weight="700">6 提示注入与不可信输入</text>
<text x="260" y="228" font-size="10" fill="#586779">直接/间接 · 隔离 · 设计级防御 · 监控</text>
<rect x="496" y="186" width="234" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="508" y="210" font-weight="700">7 从提示到工作流</text>
<text x="508" y="228" font-size="10" fill="#586779">链 · 路由 · 韧性 · 人工审批</text>
<rect x="80" y="264" width="580" height="26" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="98" y="282" font-size="11" fill="#586779">贯穿约束：token 预算 · 验收标准 · 证据可追溯 · 不可信输入隔离 · 可评测与回滚</text>
</g>
<g stroke="#586779" stroke-width="1.7" fill="none" marker-end="url(#prompt-map-arr)">
<path d="M330 68 V84 H118 V98"/><path d="M370 68 V84 H360 V98"/><path d="M410 68 V84 H610 V98"/>
<path d="M118 158 V172 H118 V184"/><path d="M360 158 V172 H360 V184"/><path d="M610 158 V172 H610 V184"/>
</g>
</svg>
<figcaption>图 1：提示设计基础支撑推理、上下文、结构化、优化、防御与工作流六个模块；所有模块共享预算、验收、证据与安全约束。</figcaption>
</figure>

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [提示设计基础](topic:app.prompt.basics) | 如何把任务目标、约束与示例写成可执行输入？ | 指令结构与验收标准、角色与系统提示、少样本示例选择、失效模式与调试、多模态输入的提示与约束。只讲输入构造，不展开模型训练与专业知识注入 |
| [推理提示与反思](topic:app.prompt.reasoning) | 显式中间步骤、分解、投票与反思何时有用、何时有害？ | 思维链与零样本触发、Self-Ask/Least-to-Most 分解、自洽/树搜索/程序辅助、自我反思与修正局限；与 `core.reasoning` 的内建推理和 TTS 分工 |
| [上下文工程](topic:app.prompt.context) | 有限窗口如何分配预算、排列证据、压缩与取舍？ | 窗口预算、位置偏置与 Context Rot、压缩裁剪与记忆卸载、RAG 与长上下文取舍；Agent 上下文编排归 [Agent Harness 上下文管理](topic:agt.harness.context)，KV 缓存归 [KV Cache 与自回归解码](topic:sys.inf.kv) |
| [结构化输出与约束](topic:app.prompt.structured) | 如何让输出可被程序消费且可靠降级？ | JSON Schema 契约、受限解码（Outlines/XGrammar）、函数调用与参数、解析/重试/容错；MCP 等工具协议归 [工具协议与互操作](topic:agt.harness.protocols) |
| [提示优化与自动提示](topic:app.prompt.optimization) | 如何把提示当作可搜索/可编译/可进化的参数？ | 离散搜索与进化、DSPy 声明式编译、文本梯度、优化评估闭环、GEPA 反思式进化；RL 微调归 `core.posttrain.peft` 与 `core.rl` |
| [提示注入与不可信输入](topic:app.prompt.injection) | 恶意指令混入输入/网页/工具时如何防越权？ | 直接注入与越狱、间接注入与数据通道、隔离/最小权限/设计级防御（StruQ/CaMeL）、监控与红队；攻防理论归 [安全、对齐与可解释性](branch:ev.safe) |
| [从提示到工作流](topic:app.prompt.workflow) | 单次提示不够时如何组织步骤、路由、重试与人工介入？ | 提示链与步骤编排、路由与分类、韧性/重试/回退、Human-in-the-loop；自主 Agent 循环与模式归 [Agent Harness](branch:agt.harness) |

七个模块不是并列的知识清单，而是一条依赖链：**基础**提供指令与示例的语汇；**推理**与**上下文**决定“给模型什么、让模型怎么想”；**结构化**把输出接入程序；**优化**在评测闭环上自动改进前三者；**注入防御**为所有不可信输入通道设防；**工作流**在单次提示达到能力边界时，把多个提示与工具调用编排成可控流程。越往后的模块越依赖评测与版本管理，也越容易与 Agent 领域接壤；本方向始终从“输入与单次/多步提示”的视角展开，不把 Agent 的规划、自我进化与运行时沙箱搬进来。

## 在技术演进主线中的位置

提示工程不是从“会说话的模型”突然出现的技巧，而是随着模型能力、上下文长度与应用形态不断重定义边界的工程层。其演进主线见 [Prompt 与 Context Engineering 演进主线](story:app.prompt)，可概括为五个阶段与两条长期张力。

**第一阶段：手工提示与少样本示例（2020–2022）。** GPT-3（[GPT-3](source:gpt3-2020)，预印本/NeurIPS 2020）证明大模型可通过上下文示例完成新任务，无需更新权重；InstructGPT（[InstructGPT](source:instructgpt-2022)，同行评议，NeurIPS 2022）用人类反馈的指令微调让模型学会遵循系统/用户指令。角色设定、指令分层、few-shot 示例成为连接用户意图与模型行为的第一层接口。局限是手工提示不可复现、对示例顺序与分布敏感，而提示层无法提供新知识。

**第二阶段：推理提示与测试时计算（2022–2023）。** CoT（[Chain-of-Thought](source:cot-2022)，同行评议，NeurIPS 2022）用带推理步骤的示例显著提升多步任务；零样本触发（[Zero-shot CoT](source:kojima-2022-zcot)）、Self-Ask（[Self-Ask](source:self-ask-2022)）与 Least-to-Most（[Least-to-Most](source:least-to-most-2022)）把问题分解与逐步求解变成提示模式；自洽投票（[Self-Consistency](source:wang-2022-sc)）与思维树（[Tree of Thoughts](source:tot-2023)）用更多采样/搜索换正确率；Self-Refine（[Self-Refine](source:self-refine-2023)）与 Reflexion（[Reflexion](source:reflexion-2023)）把批评与反思引入迭代。与此同时，[Huang et al.](source:self-correct-limits-2023)（ICLR 2024）指出无外部反馈时模型难以可靠自纠，暴露了反思路线的边界。这一阶段的核心矛盾是：想得更久更细能提升推理，但中间步骤本身可能合理化错误答案并放大延迟与 token 成本。

**第三阶段：上下文瓶颈与约束接口（2023–2024）。** 长上下文窗口普及后，[Lost in the Middle](source:lost-middle-2023) 发现关键信息位于输入中部时利用率显著下降，注意力并非均匀覆盖；LLMLingua/LongLLMLingua（[LLMLingua](source:llmlingua-2023)、[LongLLMLingua](source:longllmlingua-2023)）用 token 级压缩降低上下文占用；上下文窗口与预算管理进入工程视野。另一条线是输出可靠性：JSON Schema、Outlines（[Outlines](source:outlines-2023)）与语法约束解码把格式要求从“提示里祈祷”变成采样阶段的 token 掩码；OpenAI/Anthropic 的结构化输出与函数调用文档（[OpenAI Structured Outputs](source:openai-structured-outputs)、[Anthropic Structured Outputs](source:anthropic-structured-outputs)）把工具调用接口标准化。同时，间接提示注入研究（[Greshake et al.](source:indirect-inject-2023)）表明网页、文档与工具返回可以携带恶意指令，安全性不能再只靠系统提示免责声明。

**第四阶段：上下文工程、自动优化与设计级防御（2024–2025）。** 应用遇到长上下文“有窗口但用不好”的瓶颈：RULER（[RULER](source:ruler-2024)）与 NoLiMa（[NoLiMa](source:nolima-2025)）评测显示模型在长上下文与反字面匹配任务上明显退化，Chroma 的 Context Rot（[Context Rot](source:chroma-context-rot)）报告性能随输入长度增长而下降；Long-Context Survey（[Long-Context Survey](source:longcontext-survey-2025)）系统梳理训练、外推与效率。提示优化从 APE（[APE](source:ape-2022)）、OPRO（[OPRO](source:opro-2023)）走向 DSPy 编译（[DSPy](source:dspy-2023)，ICLR 2024；[MIPROv2](source:dspy-mipro-2024)）、TextGrad（[TextGrad](source:textgrad-2024)）与 GEPA（[GEPA](source:gepa-2025)，预印本）的反思式进化；上下文压缩也从剪枝走向以反馈优化的 ACON（[ACON](source:acon-2025)，预印本）。安全侧，StruQ（[StruQ](source:struq-2024)）与 CaMeL（[CaMeL](source:camel-2025)，预印本）把防御从过滤器提升到结构化查询与能力/信息流隔离；AgentDojo（[AgentDojo](source:agentdojo-2024)）与 NIST 防御分类（[NIST Taxonomy](source:nist-prompt-injection-taxonomy-2026)）推动评测与分类系统化。

**第五阶段：推理模型内化与智能体上下文（2025–2026）。** DeepSeek-R1（[DeepSeek-R1](source:deepseek-r1-2025)）证明纯 RL 可以激励模型自主生成更长的思考链；s1（[s1](source:s1-2025)）用简单的预算强制激发推理；Anthropic 的推理忠实性研究发现模型并不总是说出真正影响其答案的因素（[Reasoning Models Don't Always Say What They Think](source:cot-faithfulness-2025)）。这使显式 CoT 提示从“万能的推理增强器”退回到有条件使用的工具：简单抽取任务可能只需直接输出，复杂可验证任务需要分解与验证器。同时，Anthropic（[Effective Context Engineering](source:anthropic-context)）与 Manus（[Context Engineering for LLM Agents](source:manus-context-2025)）总结出上下文预算、压缩、文件系统记忆与 KV 缓存命中等工程经验，但其中与 Agent 上下文管理重叠的部分已归入 [Agent Harness 上下文管理](topic:agt.harness.context)，本方向只保留输入设计层面的原则。

贯穿演进的两条张力始终存在：**可控性与灵活性**——规则化提示、结构化输出、工作流让系统可预测，但难以覆盖长尾；自主推理与自动优化更灵活，却带来成本、不忠实与注入风险。**提示层与系统层**——提示能改变模型先验和输出风格，却不能凭空注入知识、不能保证事实正确，也不能替代检索、工具与权限控制；当问题变成知识时效、计算或权限时，正确的做法是把复杂度交给系统组件，而不是继续堆叠指令。

## 先修、关联与岗位路线

硬先修是 [Transformer 块与归一化](topic:core.arch.block)（注意力、上下文窗口与自回归解码的物理基础）与 [监督微调与指令数据](topic:core.posttrain.sft)（指令遵循行为从何而来）；理解上下文长度与 token 成本可先读 [KV Cache 与自回归解码](topic:sys.inf.kv)。先修不要求会训练模型，但需要知道：模型每步只看到当前上下文、生成长度受输出预算限制、采样参数会影响随机性与格式漂移。

与相邻领域的边界与关联如下：

- **核心模型领域**：注意力机制与位置编码解释模型为什么受位置偏置影响（[注意力机制](topic:core.arch.attention)、[位置编码与外推](topic:core.arch.position)）；推理模型与测试时缩放属于 [推理能力与 Test-Time Scaling](branch:core.reasoning)，本方向只讲提示层如何与之配合；指令数据与偏好训练属于 [后训练与对齐](branch:core.posttrain)。
- **系统领域**：前缀缓存、KV 压缩与上下文窗口的物理成本归 [大模型推理系统](branch:sys.inf)；本方向只计算 token 预算与应用侧取舍，不展开分页与注意力内核。
- **RAG 领域**：检索、重排与证据核验归 [信息检索与 RAG](branch:app.rag)；上下文工程只决定检索结果如何进入预算和排序。
- **Agent 领域**：Agent 的工具协议（MCP/A2A）、上下文压缩/工件/子代理、权限与沙箱分别归 [Agent Harness](branch:agt.harness) 与 [Agent Infrastructure](branch:agt.infra)；本方向的注入防御与工作流只覆盖应用输入与确定性编排边界。
- **评测与安全领域**：LLM 裁判校准、评测统计显著性属于 [评估、安全与研究](branch:ev.eval)；提示注入的攻击/防御理论在 [安全、对齐与可解释性](branch:ev.safe) 也有对应视角。

岗位路径上，本方向是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的核心栈，也是 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的进阶（查询理解、提示优化）与 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的先修（结构化输出、工作流、注入边界）。不同岗位的侧重不同：应用工程师要能独立设计并评测提示与上下文管线；RAG 工程师重点关注查询改写、证据布局与引用；Agent 工程师重点关注不可信工具输出、上下文预算与人工审批。

## 学习路线与学习成果

**路线 A：首次系统学习（输入 → 推理 → 上下文 → 约束 → 优化 → 安全 → 工作流）。** 先读 [提示设计基础](topic:app.prompt.basics)，建立指令四要素、角色分层、示例选择与验收标准；再读 [推理提示与反思](topic:app.prompt.reasoning)，理解 CoT、分解、投票与反思的适用边界；随后读 [上下文工程](topic:app.prompt.context)，把窗口当预算，掌握位置偏置、压缩与 RAG/长上下文取舍；接着读 [结构化输出与约束](topic:app.prompt.structured)，让输出可被程序消费；然后进入 [提示优化与自动提示](topic:app.prompt.optimization)，学会把优化当作带评测闭环的实验；再读 [提示注入与不可信输入](topic:app.prompt.injection)，为所有外部输入建立信任边界；最后读 [从提示到工作流](topic:app.prompt.workflow)，把单次提示不足的任务编排成可控流程。

**路线 B：按线上问题切入。** 输出格式漂移 → 先看 [结构化输出与约束](topic:app.prompt.structured) 的 Schema 与受限解码，再查 [失效模式与调试](unit:app.prompt.basics.failures)；证据被忽略或答案范围外 → 先看 [上下文工程](topic:app.prompt.context) 的预算与位置，再查检索质量（[信息检索与 RAG](branch:app.rag)）；提示效果不稳定 → 用 [提示优化与自动提示](topic:app.prompt.optimization) 的评估闭环定位，而不是继续手改；出现越权或数据外泄 → 读 [提示注入与不可信输入](topic:app.prompt.injection) 的信任边界与隔离，再联系统一的安全政策；多步任务失败 → 判断是提示链缺少校验还是应交由工作流/Agent（[从提示到工作流](topic:app.prompt.workflow)）。

**路线 C：研究/审计路线。** 对每个“提示技巧提升 X%”的结论追问：基线提示与模型版本是什么？评测集规模与统计显著性？是否有测试集泄漏或裁判偏置？提升来自推理、格式还是随机性？是否可复现（温度、采样数、示例顺序）？阅读 2024–2026 原始论文与官方文档时，把预印本最佳结果当作待验证假设，与系统级成本一起比较。

完成本方向学习后，应形成五类可观察能力：① **输入设计**——能为一个具体任务写出含目标、输入、约束与验收标准的指令，选择示例并组织多模态证据；② **上下文预算**——能给出一张 token 预算表，解释位置、压缩与长上下文的取舍并做手算成本估算；③ **输出契约**——能设计 JSON Schema/工具参数，解释受限解码与重试降级的边界；④ **优化与评测**——能比较搜索/编译/梯度/反思式方法的成本，设计留出集与防过拟合门禁；⑤ **安全与编排**——能画出信任边界，选择隔离/最小权限/设计级防御与工作流/人工审批方案。

## 研究前沿与开放问题

当前前沿集中在四组问题，相关证据与争议见各主题的“前沿与开放问题”及 [研究记录](story:app.prompt)：

1. **上下文工程与有效利用率**：Context Rot、RULER 与 NoLiMa（2024–2025）表明模型表现随输入长度、干扰与位置显著变化，标称窗口与有效利用率之间存在巨大鸿沟。开放问题：如何用统一指标刻画任务的有效上下文预算？压缩（LLMLingua/ACON）如何在压缩率、延迟与事实忠实性之间给出可保证的边界？长上下文与 RAG 的最优混合比例如何随查询分布变化（[Context Rot](source:chroma-context-rot)、[RULER](source:ruler-2024)、[NoLiMa](source:nolima-2025)、[ACON](source:acon-2025)、[RAG or Long-Context](source:rag-longcontext-2024)）？
2. **推理模型时代的提示分工**：DeepSeek-R1、s1 与推理忠实性研究表明模型可以在权重内完成长思考，也可能给出不忠实于真实决策过程的解释（[DeepSeek-R1](source:deepseek-r1-2025)、[s1](source:s1-2025)、[Reasoning Models Don't Always Say What They Think](source:cot-faithfulness-2025)）。开放问题：何时仍应显式提示分解/自洽，何时应直接依赖模型内建思考？如何在不泄露敏感推理的前提下利用思维链做监控与调试？
3. **自动提示优化的泛化与公平比较**：从 APE 到 DSPy、TextGrad 与 GEPA，优化器越来越强，但都依赖评测器与搜索预算。GEPA 报告以较少 rollout 超过 GRPO 等 RL 微调（预印本，[GEPA](source:gepa-2025)），需要独立复现与统一成本口径（rollout 数、token、延迟、训练与推理成本）。开放问题：如何避免优化器过拟合评测集、奖励模型或裁判偏好？自动化优化与人工提示的边际成本在什么规模下发生反转？
4. **注入防御的设计边界与协议层威胁**：从提示层过滤到结构化查询（StruQ）、能力控制与信息流隔离（CaMeL），再到 MCP 等工具协议引入的间接注入通道（[CaMeL](source:camel-2025)、[StruQ](source:struq-2024)、[Prompt Injections to Protocol Exploits](source:prompt-injection-protocol-2025)、[MCP Security Survey](source:mcp-security-survey-2025)）。开放问题：设计级隔离会损失多少任务完成率与延迟？是否存在可组合的防御下限？安全分类器在自适应攻击与 RAG 上下文污染下如何避免误报与漏报（[NIST Taxonomy Revision](source:nist-prompt-injection-taxonomy-2026)）？

其他开放问题包括：多模态输入的 token 预算与定位精度如何跨模型规范化；结构化输出与工具调用在长参数、流式与部分失败时如何保证一致性；提示与模型版本的管理能否像软件依赖一样形成可复现的回归体系。上述问题在 2026 年仍无统一答案，正文会条件化呈现证据来源，不把单一预印本或厂商宣称写成定论。
