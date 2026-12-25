---
uid: agt.found.llm
kind: topic
title: LLM Agent 架构范式
description: 从 profile、memory、planning、action 四模块到 ReAct 与 CoALA，梳理 LLM Agent 的架构谱系、闭环机制、设计权衡与失效边界，建立可比较的架构语言。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

当 LLM 要在环境中完成任务时，问题变成控制结构：角色与工具如何定义？跨步状态放在哪里？下一步由代码还是模型决定？动作结果如何回到推理？任务何时算完成？本主题以“模型作为控制核心”，回答四模块分工、闭环机制、从 prompt chain 到事件驱动的谱系、ReAct 范式与 CoALA 比较坐标。

学完本主题，你应能：用四模块描述 Agent 并推导上下文预算；设计带状态、预算、验证器与终止条件的闭环；有条件地选择架构形态；分析 ReAct 轨迹与训练化边界；用 CoALA 比较记忆、行动与决策过程。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [Profile、Memory、Planning、Action 四模块](unit:agt.found.llm.four-modules) | 职责、接口与上下文预算；循环归 2，CoALA 归 5 |
| 2 | [感知-规划-行动-反思循环](unit:agt.found.llm.perceive-think-act) | 观测、反馈、终止与反思成本；ReAct 格式归 4 |
| 3 | [从 prompt chain 到自治循环的架构谱系](unit:agt.found.llm.architecture-spectrum) | 形态选择、收益阈值与长时交接 |
| 4 | [推理-行动交错范式](unit:agt.found.llm.react-paradigm) | Thought/Action/Observation 轨迹、证据价值与错误传播 |
| 5 | [CoALA：语言 Agent 的认知架构视角](unit:agt.found.llm.cognitive-arch) | 记忆类型、行动空间与决策过程；提供比较坐标 |

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="llm-map-title llm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="llm-map-title">LLM Agent 架构范式五个单元的结构</title>
<desc id="llm-map-desc">上排从左到右是四模块、感知规划行动反思循环、架构谱系与 ReAct 范式；下排是 CoALA 认知架构，作为比较前四者的坐标系。</desc>
<defs><marker id="llm-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="18" width="168" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="20" y="40" font-weight="700">1 四模块</text>
<text x="20" y="57" font-size="9" fill="#586779">profile · memory</text>
<text x="20" y="71" font-size="9" fill="#586779">planning · action</text>
<rect x="196" y="18" width="168" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="208" y="40" font-weight="700">2 感知-规划-行动-反思循环</text>
<text x="208" y="57" font-size="9" fill="#586779">观测 → 决策 → 动作</text>
<text x="208" y="71" font-size="9" fill="#586779">反馈 · 终止 · 预算</text>
<rect x="384" y="18" width="168" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="396" y="40" font-weight="700">3 架构谱系</text>
<text x="396" y="57" font-size="9" fill="#586779">流水线 · 路由编排</text>
<text x="396" y="71" font-size="9" fill="#586779">自治循环 · 事件驱动</text>
<rect x="572" y="18" width="180" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="584" y="40" font-weight="700">4 ReAct 范式</text>
<text x="584" y="57" font-size="9" fill="#586779">Thought · Action</text>
<text x="584" y="71" font-size="9" fill="#586779">Observation · 训练轨迹</text>
<rect x="8" y="150" width="744" height="72" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="22" y="174" font-weight="700">5 CoALA 认知架构（比较坐标系）</text>
<text x="22" y="193" font-size="10" fill="#586779">工作 / 情景 / 语义 / 程序性记忆 · 内部行动（推理、检索、学习）与外部行动（工具、环境）</text>
<text x="22" y="210" font-size="10" fill="#586779">决策过程：规划 · 执行 · 反思；用于比较前四者的记忆类型、行动空间与控制流</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#llm-map-arr)">
<path d="M176 51 H194"/><path d="M364 51 H382"/><path d="M552 51 H570"/>
<path d="M92 84 V142"/><path d="M280 84 V142"/><path d="M468 84 V142"/><path d="M660 84 V142"/>
</g>
<text x="196" y="108" font-size="9" fill="#586779">职责与预算</text>
<text x="384" y="108" font-size="9" fill="#586779">闭环与反馈</text>
<text x="572" y="108" font-size="9" fill="#586779">形态与轨迹</text>
<text x="120" y="130" font-size="9" fill="#586779">单元 5 为前四者提供记忆与行动的比较语言</text>
</svg>
<figcaption>图 1：上排四个单元依次覆盖模块职责、闭环机制、架构谱系与 ReAct 范式；下排 CoALA 作为统一坐标系，比较记忆类型、行动空间与决策过程。</figcaption>
</figure>

建议按 1→2→3→4→5 阅读；若先关心实现，可读完 1、2 后先读 4。

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题对应“技术突破”与“当前主流”：ReAct（[ReAct](source:react-2022)，同行评议，ICLR 2023）把 Thought、Action、Observation 交错；Wang 等（[LLM Autonomous Agents Survey](source:agent-survey-2023)，综述，2023）用四模块归纳 LLM 自主 Agent；CoALA（[CoALA](source:coala-2023)，同行评议，TMLR 2024）统一记忆与行动；Agentic RL 综述（[Agentic RL Survey](source:agentic-rl-survey-2025)，同行评议综述，TMLR 2026；arXiv 2025）把多轮交互纳入训练；Anthropic 工程博客（[Building effective agents](source:anthropic-agents-2024)，2024）总结 workflow/agent 区分与长时 harness。

## 先修、关联与岗位路线

硬先修是 [Agent 定义、类型与历史](topic:agt.found.concepts) 与 [监督微调与指令数据](topic:core.posttrain.sft)。相关主题包括 [Agent Loop 与状态机](topic:agt.harness.loop)、[上下文工程](topic:app.prompt.context) 与 [Agentic RL 与环境](topic:core.rl.agentic)；控制循环、工具、权限与恢复属于 [Agent Harness](branch:agt.harness)。

岗位路线上，本主题是 Agent 应用工程师（[Agent 应用工程师](path:agent-app)）与 Agent Harness 工程师（[Agent Harness 工程师](path:agent-harness)）的核心阶段、LLM 应用工程师（[LLM 应用工程师](path:llm-app)）的进阶，也是 Agent Infra 与具身智能算法工程师的先修。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4→5 阅读。**路线 B（线上诊断）**：角色/工具/记忆配置错位→1；循环不终止或反思无效→2；架构选型不当或长时状态丢失→3；ReAct 格式失败或错误传播→4；记忆类型缺失或程序性记忆过时→5；工具权限→[工具定义与函数调用](topic:agt.harness.tools) 与 [权限、审批与安全边界](topic:agt.harness.permissions)。

可观察成果：写出上下文预算与最大步数；设计带状态、预算、验证器与终止条件的闭环；给出有条件的架构选型；分析 ReAct 轨迹并用 CoALA 比较两种 Agent。

## 研究前沿与开放问题

当前前沿有四组问题。**规划与记忆**：规划综述（预印本，2024）梳理规划方法；记忆综述（[Memory Survey](source:memory-survey-2024)，同行评议综述，ACM TOIS 2025；arXiv 2024）整理记忆机制。**工具与推理融合**：Agentic Reasoning（ACL 2025）接入搜索、代码与记忆；ReAct 轨迹被用于 agentic RL 训练，但错误传播仍在。**训练闭环**：Agentic RL 综述（TMLR 2026）覆盖多轮交互、环境与奖励，算法细节归 [Agentic RL 与环境](topic:core.rl.agentic)。**长时运行与评测**：[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025；arXiv 2024）主张同时报告成本、可靠性与可复现性。

开放问题：如何把失败归因到模块或工具契约？如何比较规划、记忆与推理的边际收益？验证器不完美时如何校准完成？

## 单元阅读顺序与检查方式

1. [Profile、Memory、Planning、Action 四模块](unit:agt.found.llm.four-modules)：写职责与接口，手算 32K 窗口最大步数。
2. [感知-规划-行动-反思循环](unit:agt.found.llm.perceive-think-act)：写闭环与终止条件，手算 $p^T$、期望步数与反思阈值。
3. [从 prompt chain 到自治循环的架构谱系](unit:agt.found.llm.architecture-spectrum)：比较四类形态，手算收益阈值与窗口交接。
4. [推理-行动交错范式](unit:agt.found.llm.react-paradigm)：写 ReAct 轨迹，手算价值信息与错误传播。
5. [CoALA：语言 Agent 的认知架构视角](unit:agt.found.llm.cognitive-arch)：列四类记忆与行动，手算记忆合并阈值。

检查方式：能否写出预算不等式与最大步数？能否算出期望步数与反思阈值？能否给出有条件的架构选型？完成标准是能独立复算五个单元的手算示例并说明前提。
