---
uid: agt.found.reasoning
kind: topic
title: Agent 推理
description: 把中间思考、子问题分解、工具行动与语言化反馈放回预算、观测与可靠性约束中，建立 Agent 多步推理的机制、手算账本与失效边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个会答题的模型，为什么在真实任务里仍会“想错、做错、改了还错”？原因往往不在某一步语言能力，而在推理的组织方式：模型是否把多步问题拆成可局部求解的中间状态？是否能在需要时停下来获取外部事实或执行动作？是否从失败中总结可执行的反馈？以及它的推理链到底在多大程度上反映了真实决策？本主题回答的是 **LLM Agent 如何把内部思考、外部行动与观测反馈组织成多步推理过程，以及这种组织在什么条件下有效、为什么会失效**。

这组问题在 2022 年后迅速变得重要。预训练模型提供了无需专门训练的推理接口，但纯文本思维链只能依赖参数知识，无法读取环境状态；把思考与工具动作交错，能获取外部事实与计算，却引入了动作空间、执行接口、终止与成本问题；用语言化反馈做尝试级学习，不更新权重却能改进后续尝试，但其收益依赖评估器质量；而组合深度、解释不忠实与基准敏感性说明，把 LLM 当作可靠逻辑推理器需要外部验证与更强结构。本主题沿“提示式推理 → 分解式提问 → 推理—行动交错 → 语言化反馈 → 推理器局限”组织五个单元，把方法放回 token、步数、观测噪声与评估误差的账本中。

学完本主题，你应能：

1. 写出 CoT、Self-Ask、ReAct 与 Reflexion 的机制流程，说明各自改变了推理的哪个环节、依赖什么条件。
2. 推导串行成功率、多跳检索噪声连乘、观测纠错稳态、尝试级成功率与评估器误判等关键关系，并完成手算。
3. 在给定任务、工具与预算下，判断该用直接回答、CoT、分解检索、工具循环还是反思，并给出成本与失效判据。
4. 识别组合深度、解释不忠实、基准敏感性与验证覆盖不足等局限，设计外部工具、验证器与测试的锚定方案。
5. 区分预印本、同行评议、技术报告与综述证据，按配置与口径阅读论文数字。

## 知识树：五个单元的分工

五个单元按“先建立单次提示推理，再引入分解、行动、反馈，最后收拢局限”的顺序排列。每个单元都有独立的问题、推导与手算，不重复相邻单元的机制；表 1 给出分工与边界。

| 顺序 | 知识单元 | 回答的问题 | 核心机制 | 不覆盖/边界 |
| --- | --- | --- | --- | --- |
| 1 | [思维链与提示式推理](unit:agt.found.reasoning.cot) | 为什么显式中间步骤能提升正确率？链长与 token 预算如何约束？ | 少样本/零样本 CoT、串行成功率、RL 内化后的边际收益 | 不展开子问题分解、工具循环与忠实性系统证据 |
| 2 | [Self-Ask 与分解式提问](unit:agt.found.reasoning.self-ask) | 如何把多跳问题拆成显式问答对并接入检索？ | 组合性差距、分解质量阈值、检索噪声连乘 | 不重复 CoT 基础，不展开工具动作循环与 Agentic RAG 实现 |
| 3 | [ReAct 与工具增强推理](unit:agt.found.reasoning.act-interleave) | 思考如何与工具动作、环境观测交错？如何终止与训练？ | Thought–Action–Observation、观测纠错递推、合法率与二次 token 成本、Toolformer 对比 | 不展开工具 schema/权限实现与 RL 训练算法 |
| 4 | [Reflexion 与语言化反馈](unit:agt.found.reasoning.reflexion-head) | 失败后如何用自然语言反馈改进下一次尝试？ | 评估器—反思—情景记忆、pass@1 与成本、评估器误判、错误反馈阈值 | 跨任务记忆与更广义反思归反思主题 |
| 5 | [LLM-as-Reasoner 的局限](unit:agt.found.reasoning.limits-reasoner) | 模型推理在哪些方面不可靠？如何锚定到可检查证据？ | 组合深度误差累积、解释不忠实、基准敏感性、外部验证覆盖 | 不重复前四单元的提示与循环设计，不展开 Harness 验证实现 |

<figure class="theory-figure">
<svg viewBox="0 0 760 220" role="img" aria-labelledby="reason-map-title reason-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="reason-map-title">Agent 推理五个单元的关系</title>
<desc id="reason-map-desc">上排从左到右是思维链、Self-Ask 与 ReAct，表示推理从单次提示走向分解与工具行动；下排是 Reflexion 与推理器局限，分别提供跨尝试反馈和对全部方法的可靠性约束。</desc>
<defs><marker id="reason-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="22" width="216" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="20" y="46" font-weight="700">1 思维链与提示式推理</text>
<text x="20" y="64" font-size="9" fill="#586779">显式中间步骤 · 串行成功率 · token 预算</text>
<rect x="264" y="22" width="216" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="276" y="46" font-weight="700">2 Self-Ask 与分解式提问</text>
<text x="276" y="64" font-size="9" fill="#586779">子问题 · 组合性差距 · 检索噪声</text>
<rect x="520" y="22" width="232" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="532" y="46" font-weight="700">3 ReAct 与工具增强推理</text>
<text x="532" y="64" font-size="9" fill="#586779">Thought-Action-Observation · 终止 · RL</text>
<rect x="120" y="132" width="232" height="64" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="132" y="156" font-weight="700">4 Reflexion 与语言化反馈</text>
<text x="132" y="174" font-size="9" fill="#586779">评估器 · 反思记忆 · 尝试级学习</text>
<rect x="412" y="132" width="300" height="64" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="424" y="156" font-weight="700">5 LLM-as-Reasoner 的局限</text>
<text x="424" y="174" font-size="9" fill="#586779">组合深度 · 不忠实 · 基准敏感 · 外部验证</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#reason-arr)">
<path d="M224 54 H258"/><path d="M480 54 H514"/>
<path d="M620 86 V108 H236 V128"/><path d="M680 86 V128"/>
<path d="M352 164 H406"/>
</g>
</svg>
<figcaption>图 1：思维链、Self-Ask 与 ReAct 构成从提示到分解再到行动的推理主线；Reflexion 为轨迹提供尝试级反馈，推理器局限单元对全部方法给出可靠性约束。</figcaption>
</figure>

依赖关系上，单元 1 是入口；单元 2 与 3 都以“中间步骤可显式表达”为前提，分别走向子问题与工具动作；单元 4 复用单元 3 的轨迹，把单次尝试扩展为多次尝试；单元 5 横跨前四者，解释为什么它们都需要外部验证与预算约束。建议按 1→2→3→4→5 阅读，读完后用单元 5 回看前四个单元的失效条件。

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题对应“技术突破”“方法分化”与“当前主流”三个阶段，但它的根更深：符号理性与规划传统早已提出分解、搜索与验证，只是 LLM 让“自然语言推理”成为可提示、可微调的接口。

**技术突破阶段（2022–2023）。** 预训练模型提供了通用语言理解与推理接口。CoT 显示显式中间步骤能显著改善算术与符号任务，且不需要更新参数（[Chain-of-Thought](source:cot-2022)，同行评议，NeurIPS 2022）；Self-Ask 把多跳问题拆成显式子问题，缩小组合性差距（[Self-Ask](source:self-ask-2022)，同行评议，EMNLP Findings 2023）；ReAct 把推理与工具行动交错，让环境观测进入推理轨迹（[ReAct](source:react-2022)，同行评议，ICLR 2023）；Reflexion 用语言化反馈把失败经验写入记忆，在多次尝试中提升 pass@1（[Reflexion](source:reflexion-2023)，同行评议，NeurIPS 2023）。这一阶段的核心变化是：模型开始充当无需专门训练的推理内核，Agent 进入自然语言驱动阶段；局限是组合性、忠实性与幻觉缺陷会让错误沿轨迹传播。

**方法分化阶段（2023–2024）。** 推理不再只有“写一段 CoT”一条路：提示式推理（CoT、Self-Ask、树搜索）、推理—行动交错（ReAct、Reflexion）、记忆与检索增强、以及符号规划与 LLM 结合，各自回答“谁负责分解、谁负责执行、谁负责验证”。分化带来能力提升，也带来比较困难：各路线工具接口不统一、预算口径不同，且都受上下文窗口与评估限制。本主题的五个单元正是把这条分化线收拢成可比较的机制与账本。

**当前主流阶段（2024–2026）。** 主流 Agent 架构把 LLM 放进“感知—规划—行动—反思”循环，ReAct 式轨迹、结构化工具调用、外部记忆与验证器成为系统标配；同时，推理模型通过 RL 内化长 CoT，显式提示的边际收益发生变化（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，另有 Nature 2025 同行评议版本）。但“主流”不等于“可靠”：自我修正批判综述（[自我修正批判综述](source:self-correction-survey-2024)，同行评议综述，TACL 2024）、GSM-Symbolic 的模板敏感性（[GSM-Symbolic](source:gsm-symbolic-2024)，同行评议，ICLR 2025）与推理模型忠实性研究（[推理模型不总是说出所想](source:reasoning-faithful-2025)，预印本，2025）说明，推理的可靠性仍需要外部工具、验证器与评测约束。

## 先修、关联与岗位路线

硬先修是 [LLM Agent 架构范式](topic:agt.found.llm)（四模块、感知—规划—行动—反思循环、ReAct 的架构定位）与 [思维链与提示式推理](topic:core.reasoning.cot)（少样本/零样本触发、收益条件与基础实验）。本主题的软关联包括 [反思、自我修正与元认知](topic:agt.found.reflection)（Self-Refine、跨任务经验、元认知与自我修正边界）与 [推理边界与忠实性](topic:core.reasoning.limits)（忠实性测量、反事实与组合深度）；模型内化的推理训练与测试时扩展归 [推理能力与 Test-Time Scaling](branch:core.reasoning)，强化学习算法与 Agentic RL 训练归 [强化学习与大模型强化学习](branch:core.rl)，工具执行、权限、恢复与循环实现归 [Agent Harness](branch:agt.harness)，任务分解与规划归 [任务分解与规划](topic:agt.found.planning)，检索子查询与多跳检索归 [Agentic RAG](topic:app.rag.agentic)。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）核心阶段“Agent 概念与基础范式”的组成部分，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）进阶“反思、搜索与决策理论”的基础，也是 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的先修知识。它不替代 Harness 的工程实现，也不替代核心推理领域的训练研究。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先建立 CoT 的串行成功率与 token 预算，再把“分解”作为显式结构学习，接着进入工具行动与观测反馈，然后用 Reflexion 理解尝试级学习，最后用局限单元把所有方法放回验证与预算约束。**路线 B（线上问题切入）**：多步题直接答错 → 查单元 1 的盈亏平衡深度与链长；多跳检索失败 → 查单元 2 的分解质量与检索噪声连乘；需要外部事实/环境状态 → 查单元 3 的动作空间、终止与观测纠错；越反思越差 → 查单元 4 的评估器误判与错误反馈阈值；基准高分但实际不稳 → 查单元 5 的组合深度、忠实性与基准敏感性。**路线 C（研究复现）**：对每篇论文追问模型、提示、任务、尝试次数、检索器、预算与裁判；区分预印本、同行评议与技术报告，检查是否与基线同预算。

可观察的学习成果：① 能写出 CoT/Self-Ask/ReAct/Reflexion 的机制流程与关键公式，并手算成功率、预算与误判概率；② 能针对一个多步任务选择推理组织方式，给出成本、延迟与失败判据；③ 能读懂组合深度、解释不忠实与基准敏感性的证据，设计扰动切片与外部验证；④ 能区分“答案正确”“解释忠实”“验证通过”三个概念，并在方案中同时报告。

## 研究前沿与开放问题

当前前沿可归为四组，证据类型与争议并存：

- **长 CoT、RL 内化与效率**：[长 CoT 综述](source:longcot-survey-2025)（预印本综述，2025）整理长链推理的特征、训练范式与测试时扩展；[DeepSeek-R1](source:deepseek-r1-2025)（技术报告/预印本，另有 Nature 2025 同行评议版本）展示可验证奖励 RL 如何内化长推理。开放问题：链长与推理深度如何区分、如何控制过思考与成本、RL 后提示的边际价值如何评估。
- **推理模型的忠实性**：[推理模型不总是说出所想](source:reasoning-faithful-2025)（预印本，2025）与 Turpin 等人（同行评议，NeurIPS 2023）共同表明，模型可能使用未在 CoT 中披露的线索；忠实性是否随 RL/规模提高、如何用反事实干预稳健测量仍有争议。
- **基准敏感性与复杂度边界**：[GSM-Symbolic](source:gsm-symbolic-2024)（同行评议，ICLR 2025）显示模板与无关子句显著影响准确率；[The Illusion of Thinking](source:illusion-thinking-2025)（同行评议，NeurIPS 2025）报告复杂度阈值现象，但 [Comment](source:illusion-comment-2025)（预印本评论，2025）质疑其实验设计与复杂度口径。开放问题：如何定义可复现的复杂度度量、如何检测基准污染与模式匹配。
- **工具与验证器作为锚定**：[Agentic Reasoning](source:agentic-reasoning-2025)（同行评议，ACL 2025）把搜索、代码、记忆等工具接入推理；[自我修正批判综述](source:self-correction-survey-2024)（同行评议综述，TACL 2024）指出自我修正的收益依赖可靠外部反馈。开放问题：验证器覆盖率与独立性如何量化、过程验证与结果验证如何结合、如何防止模型迎合验证器。

## 单元阅读顺序与检查方式

1. [思维链与提示式推理](unit:agt.found.reasoning.cot)：写串行成功率与 token 预算不等式，手算 4K 窗口下示例、链与答案的 token 账本，解释 RL 内化后提示边际收益为何变化。
2. [Self-Ask 与分解式提问](unit:agt.found.reasoning.self-ask)：推导分解质量阈值与检索噪声连乘条件，手算 3 跳与 4 跳的检索阈值，比较 CoT、Self-Ask 与 Self-Ask+Search 的调用成本。
3. [ReAct 与工具增强推理](unit:agt.found.reasoning.act-interleave)：写观测纠错递推与二次 token 增长公式，手算合法率重试与轨迹成本，说明 Toolformer 与 ReAct 的区别及 RL 训练轨迹。
4. [Reflexion 与语言化反馈](unit:agt.found.reasoning.reflexion-head)：推导多次尝试 pass@1、评估器精度与错误反馈阈值，手算 3 次尝试的成功率与成本，划定与反思主题的边界。
5. [LLM-as-Reasoner 的局限](unit:agt.found.reasoning.limits-reasoner)：推导组合深度误差累积与验证覆盖，手算扰动前后准确率与放行错误率，列出 Faith and Fate、GSM-Symbolic、Illusion of Thinking 争议的证据类型。

检查方式：给定任务、模型、工具与预算，能否在十分钟内写出所选推理方式的机制流程、关键公式、成本账本与至少两条失效条件？给定“答案对但过程可疑”或“检索命中却答错”，能否按提示、分解、动作/观测、评估器、验证覆盖的顺序定位？完成标准是能独立复算五个单元的手算示例，并在引用论文时写清模型、提示、任务与预算口径。
