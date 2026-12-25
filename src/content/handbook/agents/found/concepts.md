---
uid: agt.found.concepts
kind: topic
title: Agent 定义、类型与历史
description: 从理性 Agent 与 PEAS 出发，串起反应式、审议式、混合、BDI、强化学习与 LLM Agent 的谱系，建立用性能度量、环境耦合与承诺阈值分析 Agent 的框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

“Agent 是什么”看似定义问题，实际决定后续设计与评估：只把 Agent 当作“会调用工具的聊天模型”，会忽略性能度量、失败兜底与预算；只把它当作“全知最优决策者”，会忽略部分可观测、计算受限与动态环境。本主题从理性 Agent 框架出发，回答：感知—动作循环如何与环境耦合？反应式、基于模型、审议式与混合架构如何在延迟与推理深度间取舍？BDI 如何用承诺避免反复权衡？强化学习如何从交互中学习策略？这些路线又如何汇入 2022 年后的 LLM Agent 与 Agentic RL？

学完本主题，你应能：给定任务写出 PEAS、性能度量与预算；判断所需内部状态与推理深度；识别反复重规划与盲目承诺两类失败；解释学习型策略的样本效率与安全边界；把今天的 LLM Agent 放回 Agent 研究的连续谱中。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的核心问题 | 主要边界 |
| --- | --- | --- | --- |
| 1 | [理性 Agent 与环境耦合](unit:agt.found.concepts.rational-agent) | 如何感知、决策、行动？性能度量为何外生？ | 只讲循环、PEAS、受限最优与成本—延迟—可靠性口径 |
| 2 | [反应式、审议式与混合架构](unit:agt.found.concepts.taxonomy) | 内部状态与推理深度如何权衡？LLM 时代如何映射？ | 讲分类、信念更新、规划阈值与分层仲裁；不重复承诺与 RL 推导 |
| 3 | [BDI 与意图导向 Agent](unit:agt.found.concepts.bdi) | 意图如何带来承诺与重新考虑？ | 讲 BDI 三元组、承诺策略、修复/重规划/放弃阈值 |
| 4 | [强化学习与学习型 Agent](unit:agt.found.concepts.learning-agent) | 如何从交互与奖励学习策略？Agentic RL 改变了什么？ | 讲 MDP、值函数/策略梯度与 Agentic RL 轨迹视角；训练算法归 core.rl |
| 5 | [从符号 Agent 到 LLM Agent 的历史线索](unit:agt.found.concepts.history) | 每条路线解决什么瓶颈、留下什么局限？ | 讲历史坐标与范式关系；不重复各单元公式 |

<figure class="theory-figure">
<svg viewBox="0 0 760 48" role="img" aria-labelledby="concepts-map-title concepts-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="concepts-map-title">Agent 定义、类型与历史五单元结构</title>
<desc id="concepts-map-desc">从左到右是理性 Agent、架构谱系、BDI 承诺、学习型 Agent 与历史线索五个单元。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="4" width="140" height="40" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="28" font-weight="700">1 理性 Agent</text>
<rect x="158" y="4" width="140" height="40" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="168" y="28" font-weight="700">2 架构谱系</text>
<rect x="312" y="4" width="140" height="40" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="322" y="28" font-weight="700">3 BDI 承诺</text>
<rect x="466" y="4" width="140" height="40" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="476" y="28" font-weight="700">4 学习型 Agent</text>
<rect x="620" y="4" width="136" height="40" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="630" y="28" font-weight="700">5 历史线索</text>
</g>
</svg>
<figcaption>图 1：五个单元从理性 Agent 的定义与性能度量出发，经过架构、承诺与学习，最后用历史线索把各范式放回同一坐标系。</figcaption>
</figure>

单元 1 提供“循环 + 性能度量 + PEAS”的共同语言；单元 2 在循环上增加内部状态与推理深度；单元 3 在目标上增加承诺；单元 4 替换策略的来源；单元 5 用历史视角把前四者串起来。可顺序阅读，也可先读单元 1 与单元 5，再按问题回到中间三章。

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题对应“问题背景”与“理论基础”：早期 AI 就把智能体写成在环境中感知、决策并行动的理性实体（[AIMA](source:aima-book)，教材，2020）；符号规划、行为主义、BDI、POMDP、强化学习与多智能体系统分别回应知识表示、实时性、承诺、不确定性与学习；强化学习教材（[Sutton & Barto](source:sutton-barto-2018)，教材，2018）把这些方法统一到 MDP 与回报框架。2022 年后的 LLM Agent 把策略与知识来源换成预训练模型，同时把工具、记忆、验证与预算重新放回工程中心。

后续 [LLM Agent 架构范式](topic:agt.found.llm) 的四模块与 ReAct 循环、[任务分解与规划](topic:agt.found.planning) 的经典规划与 LLM 分解、[决策理论、不确定性与风险](topic:agt.found.decision) 的 MDP/POMDP 与效用、[失败模式、可靠性与理论边界](topic:agt.found.limits) 的循环与评估困难，都建立在本主题提供的语言上。

## 先修、关联与岗位路线

本主题没有硬性先修；概率与期望见 [概率论与统计推断](topic:fnd.math.probability)，强化学习完整推导见 [强化学习基础](topic:core.rl.foundations)。相关主题包括 [LLM Agent 架构范式](topic:agt.found.llm)、[决策理论、不确定性与风险](topic:agt.found.decision)、[任务分解与规划](topic:agt.found.planning) 与 [记忆机制](topic:agt.found.memory)。

岗位路径上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的核心阶段，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的先修，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）与 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的先修知识。与 [Agent Harness](branch:agt.harness) 的边界是：本主题讲概念、架构权衡与承诺/学习理论，harness 讲循环实现、工具、权限与恢复；与 [Multi-Agent 与自主学习](branch:agt.multi) 的边界是：本主题只讲单 Agent 的认知与决策基础。

## 学习路线与学习成果

**路线 A**：按 1→5 阅读，先建立循环与性能度量，再理解架构谱系、承诺、学习，最后用历史线索收束。**路线 B（按线上问题切入）**：成功率不低但上线亏本→单元 1；延迟高或规划器拖垮系统→单元 2；反复重规划或死守错误计划→单元 3；奖励高但行为异常→单元 4；想理解 Agentic RL 与记忆评测→单元 5。

完成本主题学习后，应形成四类可观察能力：① **建模**——把任务写成 PEAS、状态、动作、观测与性能度量；② **选型**——在反应式、基于模型、审议式与混合架构间给出有条件权衡，并算出规划阈值；③ **承诺**——用意图、重新考虑与修复/重规划/放弃阈值设计计划持久性；④ **证据判断**——区分值函数、策略梯度、搜索增强与 Agentic RL 的适用条件，识别奖励黑客、样本效率与安全边界。

## 研究前沿与开放问题

当前前沿是四组带条件的争论。**评估口径**：[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025；arXiv 2024）指出许多评测只看单一配置或最好一次运行，忽视成本、可复现性与跨次可靠性，主张成本约束下的比较。**训练闭环**：[Agentic RL Survey](source:agentic-rl-survey-2025)（同行评议综述，TMLR 2026；arXiv 2025）把多轮工具交互、环境、奖励与基础设施纳入统一版图；[DeepSeek-R1](source:deepseek-r1-2025)（技术报告/预印本，arXiv 2025；期刊版 Nature 2025）展示可验证奖励的大规模 RL 路线。**计划承诺**：[Plan Commitment](source:plan-commitment-2026)（预印本，2026）提出用阈值研究修复、重规划与放弃。**规划与记忆评测**：[Planning Survey](source:planning-survey-2024)（预印本综述，2024）梳理 LLM 规划方法；[LongMemEval](source:longmemeval-2024)（同行评议，ICLR 2025）与 [LoCoMo](source:locomo-2024)（同行评议，ACL 2024）把长期记忆作为独立评测对象。

开放问题包括：如何定义跨 harness 可比的性能度量与单位成功成本；如何校准信念、承诺阈值与放弃条件；如何让学习型策略在探索时保证安全与可逆；如何组合符号验证、LLM 语义与 RL 适应能力；以及如何建立防污染、可复现、含成本口径的 Agent 评测。上述问题在 2026 年仍无统一答案，各单元会按证据类型条件化呈现，不把单一预印本或厂商宣称写成定论。

## 单元阅读顺序与检查方式

1. [理性 Agent 与环境耦合](unit:agt.found.concepts.rational-agent)：写 PEAS 与感知—决策—动作循环；手算成本—延迟—可靠性反例。
2. [反应式、审议式与混合架构](unit:agt.found.concepts.taxonomy)：比较五种架构；推导反射/规划阈值并手算混合路由账本。
3. [BDI 与意图导向 Agent](unit:agt.found.concepts.bdi)：区分信念、愿望、意图；手算修复/重规划/放弃阈值。
4. [强化学习与学习型 Agent](unit:agt.found.concepts.learning-agent)：写 MDP 与值函数，推导 Q-learning 与策略梯度；手算稀疏奖励样本需求。
5. [从符号 Agent 到 LLM Agent 的历史线索](unit:agt.found.concepts.history)：用问题—瓶颈—回应梳理范式；手算搜索爆炸与 POMDP 信念更新。

检查方式：给定任务描述，能否在十分钟内写出 PEAS、性能度量、架构选型与可复算账本？给定“上线效果差”或“反复重规划”，能否按性能度量、架构阈值、承诺、学习与评估顺序定位？完成标准是能独立复算五个单元的手算示例。
