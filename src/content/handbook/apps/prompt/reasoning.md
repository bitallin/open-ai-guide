---
uid: app.prompt.reasoning
kind: topic
title: 推理提示与反思
description: 从思维链与零样本触发、子问题分解、采样搜索与程序辅助，到自我反思与外部验证，理解推理提示的收益条件、token 与延迟成本、忠实性边界及推理模型时代的定位。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

应用失败往往源于一次生成要同时完成检索、算术、约束与格式，单条提示容易在中间出错、放大误差或写出不忠实解释。推理提示用显式步骤、分解、采样/搜索、程序执行与反思把复杂生成拆成可检查小步，代价是更多 token、延迟与验证负担。[思维链](source:cot-2022)、[自洽性采样](source:wang-2022-sc)、[思维树](source:tot-2023) 与 [s1](source:s1-2025) 分别用草稿、采样、搜索和预算换准确率；[推理模型](source:deepseek-r1-2025) 把长思考内化，[忠实性](source:cot-faithfulness-2025) 与[自纠边界](source:self-correct-limits-2023) 提醒不能把输出步骤当真值窗口。学完你应能：

1. 为多步任务选择单链 CoT、零样本触发、分解、采样、搜索、程序辅助或反思，并说明依据。
2. 估算 token、延迟与每正确回答成本，设置采样数、分解深度、思考长度与反思轮次预算。
3. 判断何时需要检索、计算器、测试或人工，设计停止、回退与人工接管。
4. 区分“步骤合理”“答案正确”“步骤忠实”，说明推理模型时代提示 CoT 的边际变化。

## 知识树：四个单元的分工

四个单元按“单链 → 分解 → 搜索 → 反思”递进：前三者解决怎么想得更广或更深，第四者解决如何据反馈改。

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [思维链与零样本触发](unit:app.prompt.reasoning.cot) | 机制、成本与忠实性边界 |
| 2 | [问题分解与 self-ask](unit:app.prompt.reasoning.decompose) | Self-Ask/Least-to-Most 拆子问题、对齐工具、误差放大与校验重试 |
| 3 | [多样本、树搜索与程序辅助](unit:app.prompt.reasoning.search) | SC 边际收益、ToT 节点/评估成本、PAL 执行与沙箱、预算强制 |
| 4 | [自我反思与迭代修正](unit:app.prompt.reasoning.reflection) | Self-Refine/Reflexion、外部验证、反思边际成本与停止条件 |

<figure class="theory-figure">
<svg viewBox="0 0 720 100" role="img" aria-labelledby="rm-t rm-d" xmlns="http://www.w3.org/2000/svg">
<title id="rm-t">推理提示与反思四单元</title>
<desc id="rm-d">从左到右：单链思维链、问题分解、搜索与程序辅助、自我反思；成本与外部验证需求向右上升。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="4" y="16" width="166" height="44" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="16" y="43">1 思维链与零样本</text>
<rect x="194" y="16" width="166" height="44" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="206" y="43">2 分解与 self-ask</text>
<rect x="384" y="16" width="174" height="44" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="396" y="43">3 搜索、程序与预算</text>
<rect x="582" y="16" width="134" height="44" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="594" y="43">4 自我反思</text>
<text x="190" y="88" font-size="11" fill="#586779">成本与外部验证需求向右上升 →</text>
</g>
</svg>
<figcaption>图 1：四个单元从单链草稿走向分解、搜索与反思；成本与外部验证需求向右上升。</figcaption>
</figure>

应用设计在本模块；机制与测量见 [思维链与提示式推理](topic:core.reasoning.cot) 与 [推理边界与忠实性](topic:core.reasoning.limits)；上下文归 [上下文工程](topic:app.prompt.context)，检索循环归 [Agentic RAG](topic:app.rag.agentic)。

## 在技术演进主线中的位置

2022 年，[思维链](source:cot-2022) 与零样本触发把“直接回答”改成“先写步骤再答”，[自洽性采样](source:wang-2022-sc) 与[思维树](source:tot-2023) 用采样/搜索换准确率。2023 年，[Self-Refine](source:self-refine-2023) 与 [Reflexion](source:reflexion-2023) 引入批评修改与失败记忆；2024 年的 [ICLR 2024 研究](source:self-correct-limits-2023) 指出无外部反馈时自纠推理可能无效甚至变差，反思需绑定测试、检索、规则或人工。

2024–2025 年，[DeepSeek-R1](source:deepseek-r1-2025) 等把长思考内化，[s1](source:s1-2025) 把“想多久”变成预算控制，[忠实性研究](source:cot-faithfulness-2025) 发现思维链未必说出真正影响因素；主线转为**按任务、模型、反馈与预算选择提示式/内化式推理、程序执行或外部验证**。完整脉络见 [Prompt 与 Context Engineering 演进主线](story:app.prompt)。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics)（指令、示例、角色分层与输出契约），否则推理提示的格式与验收无从谈起；机制视角可读 [思维链与提示式推理](topic:core.reasoning.cot)。

| 相关主题 | 关系与分工 |
| --- | --- |
| [上下文工程](topic:app.prompt.context) | 窗口预算、位置与压缩；压缩不能修正不忠实步骤 |
| [结构化输出与约束](topic:app.prompt.structured) | 把推理草稿与最终字段分开、受限解码与重试 |
| [Agentic RAG](topic:app.rag.agentic) | 检索—推理循环与多跳检索；本模块只讲提示层分解与预算 |

岗位路径上，本模块是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）设计多步任务与提示链的核心能力，也是 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）做查询分解、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）做工具验证与反思的先修。

## 学习路线与学习成果

**路线 A（首次，1→4）。** 读 [思维链与零样本触发](unit:app.prompt.reasoning.cot)：构造三类 CoT，手算成本与门槛；读 [问题分解与 self-ask](unit:app.prompt.reasoning.decompose)：对比两种分解，算链式准确率与重试成本；读 [多样本、树搜索与程序辅助](unit:app.prompt.reasoning.search)：算 `maj@k`、ToT 与预算强制成本；读 [自我反思与迭代修正](unit:app.prompt.reasoning.reflection)：算反思边际成本，设反馈与停止。

**路线 B（已有经验）。** 从症状切入：冗长无增益→单元 1；多跳复合错误→单元 2；采样成本爆炸/树搜索无效→单元 3；反思越改越差→单元 4。先画“任务—模型—反馈—预算”四元图，把“step by step”“多采几条”“再反思一轮”当待验证假设；审计时记录模型、示例、解码参数、验证器与成本口径。

可观察成果：能写方案与预算；判断何时分解/搜索/程序辅助/反思或换模型；区分正确率、忠实性与校准；指出“CoT 总能提升”“步骤=忠实”“多轮总更好”“采样越多越准”等反例。

## 研究前沿与开放问题

- **提示式推理与内化推理分工。** DeepSeek-R1（技术报告/预印本，2025）展示可验证奖励强化学习可激励长思考（[DeepSeek-R1](source:deepseek-r1-2025)）；模型已内化长思考后，显式 CoT 的边际收益变小，甚至与训练格式冲突。开放问题：如何按任务与模型选择两类推理；如何控制思考长度与成本。
- **思维链忠实性与监控。** Chen 等（2025，预印本）通过线索干预发现推理模型未必在思维链中说出真正影响答案的因素（[Reasoning Models Don't Always Say What They Think](source:cot-faithfulness-2025)）；基于 CoT 的监控需要外部验证、干预实验与多层证据。开放问题：如何测量并提升忠实性；如何设计不泄露敏感推理的监控。
- **测试时预算与自我修正边界。** s1（2025，预印本）用预算强制把思考长度变成可调量（[s1](source:s1-2025)）；采样数、树深度、程序执行与反思轮次都存在边际收益递减。Huang 等人（ICLR 2024，同行评议）发现无外部反馈时自纠推理可能无效或变差（[Large Language Models Cannot Self-Correct Reasoning Yet](source:self-correct-limits-2023)）；反思需测试、检索、规则或人工锚定。开放问题：按题预测最优预算、在线停止、低成本过程反馈、防止迎合测试或写入错误经验。

## 单元阅读顺序与检查方式

1. [思维链与零样本触发](unit:app.prompt.reasoning.cot)：两阶段解码伪代码、四类方案成本与门槛、忠实性边界。
2. [问题分解与 self-ask](unit:app.prompt.reasoning.decompose)：Self-Ask/Least-to-Most 对比、链式准确率与验证重试成本、工具对齐与回退。
3. [多样本、树搜索与程序辅助](unit:app.prompt.reasoning.search)：`maj@k` 与边际增益、ToT 节点/评估成本、预算强制与 PAL 选择。
4. [自我反思与迭代修正](unit:app.prompt.reasoning.reflection)：反思累积成功率与边际成本、外部反馈、停止与回滚。

检查方式：给定多步任务、模型与预算，能否在十分钟内给出方案、token/延迟估算、验证信号与停止规则？能否解释“准确率升但每正确回答成本也升”“写了步骤仍可能不忠实”“无测试时反思越改越差”？完成标准是能独立复算示例、写出方案与回退边界，并指出结论依赖的假设。
