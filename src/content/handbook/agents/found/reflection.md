---
uid: agt.found.reflection
kind: topic
title: 反思、自我修正与元认知
description: 从“反思何时有效、何时越改越错”的核心问题出发，建立自我修正、尝试级记忆、元认知策略、跨任务经验与外评条件的整体框架，并给出可复算的收益与成本判据。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 的输出很少一次完美：代码可能不通过测试，计划可能漏掉约束，回答可能自信地出错。直觉的补救办法是“让模型反思一下”，但反思不是免费且万能的：多花几轮会带来 token 成本与延迟，同源自评可能共享盲区，没有外部误差信号时模型可能只做表面修改甚至把对的改错。2023 年的 Self-Refine 与 Reflexion 展示了语言反馈的潜力，2024 年的批判性综述与多项独立工作又把问题拉回条件：**反馈从哪里来、任务是否可验证、批评者是否独立、评测是否公平，决定了反思是改进还是噪声**。本主题把这组张力拆成五个单元：先讲单份输出的迭代修订，再讲同一任务跨尝试的反思记忆，然后讲“要不要想、要不要搜、要不要承认不知道”的元认知控制，接着讲跨任务经验如何沉淀与淘汰，最后回到可靠性的根本条件与外评证据。

学完本主题，你应能：

1. 写出生成—反馈—修订循环的状态、终止条件与成本账本，推导收益递减与“越改越错”的条件。
2. 解释 Reflexion 的 Actor–Evaluator–Self-Reflection 循环与语言化记忆，分析评估器真实性如何影响成功率与成本。
3. 用期望效用阈值、进度监控与弃答判据设计元认知控制，并说明自报置信度为何不能单独作为弃答依据。
4. 推导经验规则的精度—覆盖权衡、过期阈值与工作流复用成本，设计经验库的验证、版本与淘汰机制。
5. 用检测率、误报率、同源盲区与等算力基线审查自我修正的证据，区分同行评议、预印本与有争议的结论。

## 知识树与单元分工

五个单元沿“单输出 → 跨尝试 → 元层控制 → 跨任务沉淀 → 条件与边界”组织：单元 1 是入口，单元 2 加入跨尝试记忆，单元 3 在策略层决定何时使用前两者，单元 4 扩展到跨任务经验，单元 5 横跨并检验前四者的有效性。

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="refl-map-title refl-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="refl-map-title">反思、自我修正与元认知五单元结构</title>
<desc id="refl-map-desc">从左到右依次是 Self-Refine、Reflexion、元认知与策略选择、跨任务经验提炼；下方横条是自我修正的局限与外评，表示它对前四个单元提供条件检查。</desc>
<defs><marker id="refl-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="20" width="168" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="16" y="44" font-weight="700">1 Self-Refine</text><text x="16" y="61" font-size="9" fill="#586779">生成—反馈—修订</text><text x="16" y="75" font-size="9" fill="#586779">收益递减 · 成本账本</text>
<rect x="196" y="20" width="168" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="208" y="44" font-weight="700">2 Reflexion</text><text x="208" y="61" font-size="9" fill="#586779">Actor–Evaluator–Reflection</text><text x="208" y="75" font-size="9" fill="#586779">跨尝试记忆 · 评估器</text>
<rect x="388" y="20" width="168" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="400" y="44" font-weight="700">3 元认知与策略选择</text><text x="400" y="61" font-size="9" fill="#586779">监控 · 效用阈值</text><text x="400" y="75" font-size="9" fill="#586779">弃答 · Self-Discover</text>
<rect x="580" y="20" width="172" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="592" y="44" font-weight="700">4 跨任务经验提炼</text><text x="592" y="61" font-size="9" fill="#586779">规则 · 工作流 · 技能</text><text x="592" y="75" font-size="9" fill="#586779">迁移 · 偏差 · 淘汰</text>
<line x1="174" y1="53" x2="192" y2="53" stroke="#586779" stroke-width="1.4" marker-end="url(#refl-arr)"/>
<line x1="366" y1="53" x2="384" y2="53" stroke="#586779" stroke-width="1.4" marker-end="url(#refl-arr)"/>
<line x1="558" y1="53" x2="576" y2="53" stroke="#586779" stroke-width="1.4" marker-end="url(#refl-arr)"/>
<rect x="4" y="116" width="748" height="42" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="18" y="134" font-weight="700">5 自我修正的局限与外评</text>
<text x="18" y="150" font-size="9" fill="#586779">检测率 · 误报率 · 同源盲区 · 独立批评者 · 过程奖励 · 等算力基线 · 证据类型与争议</text>
<line x1="88" y1="116" x2="88" y2="86" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3"/>
<line x1="280" y1="116" x2="280" y2="86" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3"/>
<line x1="472" y1="116" x2="472" y2="86" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3"/>
<line x1="666" y1="116" x2="666" y2="86" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3"/>
</g>
</svg>
<figcaption>图 1：前四个单元依次覆盖单输出修订、跨尝试记忆、元认知策略与跨任务经验；第五单元横跨并提供可靠性条件与外评。</figcaption>
</figure>

| 顺序 | 知识单元 | 回答的问题 | 不覆盖的边界 |
| --- | --- | --- | --- |
| 1 | [Self-Refine 与迭代式自我反馈](unit:agt.found.reflection.self-refine) | 同一模型如何生成、反馈并修订？收益何时递减或变负？ | 跨尝试记忆、外部验证器实现 |
| 2 | [Reflexion 的尝试级学习](unit:agt.found.reflection.reflexion) | 如何把失败写成语言反思并在下次尝试使用？评估器如何影响结果？ | Thought–Action–Observation 模板、跨任务经验 |
| 3 | [元认知与策略选择](unit:agt.found.reflection.meta-cognition) | 何时直接答、思考、检索、调用工具、弃答或求助？ | 校准指标细节、树搜索算法、审批实现 |
| 4 | [跨任务经验提炼](unit:agt.found.reflection.experience) | 多条轨迹如何沉淀为规则、工作流或技能？如何验证与淘汰？ | ExpeL/AWM/Voyager 机制细节、多 Agent 迁移 |
| 5 | [自我修正的局限与外评](unit:agt.found.reflection.limits) | 无外部信号时为何失效？独立批评者、PRM 与评测口径如何审查？ | 验证器工程、PRM 训练细节、复杂度理论 |

单元 1 修订同一份输出，单元 2 修订下一次尝试的上下文；单元 3 位于策略层，不重复前两单元的循环机制；单元 4 位于跨任务层，机制细节归 [经验记忆与工作流复用](unit:agt.found.memory.experience)；单元 5 是横切的条件检查，建议在读完 1、2 后阅读，并在读完 4 后回看“把猜测固化为经验”的风险。

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题承接 [Agent 推理](topic:agt.found.reasoning) 的思维链、分解与 ReAct 轨迹，把“一次生成”扩展为“带反馈的多次修订与跨尝试记忆”，并为 [失败模式、可靠性与理论边界](topic:agt.found.limits) 提供失效机制。演进可分三步：2023 年，Self-Refine 与 Reflexion 把语言反馈做成循环与情景记忆（[Self-Refine](source:self-refine-2023)、[Reflexion](source:reflexion-2023)，均为同行评议，NeurIPS 2023）；2024–2025 年，Kamoi 等综述把问题条件化（[综述](source:self-correction-survey-2024)，同行评议，TACL 2024），Huang 等给出推理负面证据（[Huang 等](source:self-correct-limits-2023)，同行评议，ICLR 2024），CriticGPT（[预印本](source:criticgpt-2024)，2024）、Let's Verify（[同行评议](source:lets-verify-2023)，ICLR 2024）、Self-Discover（[同行评议](source:self-discover-2024)，NeurIPS 2024）、ExpeL（[同行评议](source:expel-2023)，AAAI 2024）与 AWM（[同行评议](source:awm-2024)，ICML 2025）把路线分化为独立批评、过程奖励、元认知策略与经验记忆；2025 年，AbstentionBench（[同行评议](source:abstentionbench-2025)，NeurIPS 2025）、MemoryAgentBench（[预印本](source:memoryagentbench-2025)）与 MemOS（[预印本](source:memos-2025)）把弃答、记忆能力与记忆治理变成独立评测维度，The Illusion of Thinking（[同行评议](source:illusion-thinking-2025)，NeurIPS 2025）及其评论（[预印本](source:illusion-comment-2025)）的争议则强调实验设计审查。总体方向不是“反思无效”，而是“有效性被条件化、拆分评测并纳入系统生命周期”。

## 先修、关联与岗位路线

硬先修是 [Agent 推理](topic:agt.found.reasoning)（思维链、分解、ReAct 轨迹与语言化反馈）与 [LLM Agent 架构范式](topic:agt.found.llm)（记忆、规划、行动与反思循环在 Agent 中的位置）。关联分工：验证器、测试与批评器的工程实现归 [验证器、测试与反馈](topic:agt.harness.verification) 与 [Critic、过程奖励与 LLM 评审](unit:agt.harness.verification.critic)；过程奖励模型的训练归 [推理验证器](topic:core.reasoning.verifier)；记忆类型、写入与遗忘归 [记忆机制](topic:agt.found.memory)；置信度校准、选择性预测与弃答指标归 [置信度校准、弃答与选择性行动](unit:agt.found.decision.calibration)；重规划与执行监控归 [执行监控、重规划与计划修复](unit:agt.found.planning.replan)；错误累积、循环与目标漂移归 [失败模式、可靠性与理论边界](topic:agt.found.limits)；不可逆动作的恢复与幂等归 [Agent Harness 恢复](topic:agt.harness.recovery)；多 Agent 的经验迁移归 [多 Agent 学习与经验迁移](topic:agt.multi.learning)。

岗位路径上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的核心阶段（反思、记忆与规划范式），是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的进阶（反思、搜索与决策理论，验证器与反馈闭环），也为 **强化学习工程师**（[强化学习工程师](path:rl)）的“多智能体与自主学习”与 **多模态算法工程师**（[多模态算法工程师](path:multimodal)）的“具身与世界模型基础”提供反思与经验机制的基础。与 [Agent Harness](branch:agt.harness) 的边界是：本主题讲认知层面的机制、收益条件与失效分析，Harness 讲循环、工具、权限、恢复与评估的工程实现。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先掌握 Self-Refine 的递推、固定点与成本账本；再用 Reflexion 理解跨尝试记忆、评估器灵敏度与特异度；然后用元认知的效用阈值、监控窗口与弃答判断建立策略层视角；接着用经验规则、工作流与技能库理解跨任务迁移、精度—覆盖权衡与过期淘汰；最后用检测—修正模型、同源盲区、PRM 与等算力基线检查所有结论的可靠性。

**路线 B（线上问题诊断）**：“反思越改越差”→ 先看第 5 单元的检测率/误报率与第 1 单元的不动点，确认是否有外部信号；“成功率虚高”→ 看第 2 单元的评估器真实性与虚假成功；“不会承认不知道”→ 看第 3 单元的弃答阈值与 AbstentionBench；“经验库越用越差”→ 看第 4 单元的过期阈值、精度与淘汰；“同一个 bug 反复出现”→ 看第 4 单元的技能验证与第 5 单元的证据记录。

可观察成果：① 能写出修正递推、评估器噪声、弃答阈值与精度—覆盖公式，并手算收益与成本；② 能针对写作、代码、推理、开放问答分别判断 Self-Refine、Reflexion、外部验证与 PRM 的适用性；③ 能审查一篇“自我修正提升 X 个点”的报告，指出等算力、oracle、污染与任务选择问题；④ 能设计带记忆窗口、预算、验证器、证据记录与淘汰机制的经验复用方案。

## 研究前沿与开放问题

当前前沿是四组带条件的竞争。**自我修正的条件**：Kamoi 等（TACL 2024，同行评议综述）与 Huang 等（ICLR 2024，同行评议）分别给出条件清单与推理负面证据，CriticGPT（2024，预印本）展示独立批评者的能力与幻觉风险。**元认知与弃答**：Self-Discover（NeurIPS 2024，同行评议）在特定基准以更少计算超过 CoT-Self-Consistency；AbstentionBench（NeurIPS 2025，同行评议）显示推理微调平均使弃答下降 24%；Semantic Entropy Probes（2024，预印本）提供廉价不确定性信号，但校准仍是问题。**经验与记忆**：ExpeL（AAAI 2024，同行评议）、AWM（ICML 2025，同行评议）与 Voyager（TMLR 2024，同行评议）代表规则、工作流与技能；MemoryAgentBench（2025，预印本）与 MemOS（2025，预印本）推动四项能力评测与生命周期治理，争议在迁移度量、过期与安全边界。**评测争议**：The Illusion of Thinking（NeurIPS 2025，同行评议）与 Lawsen 的评论（2025，预印本）说明失败边界同样需要可复现实验设计。

开放问题包括：如何为开放任务构造可靠、低成本、低相关性的外部反馈；如何学习停止策略与元认知控制器；如何评估“知道自己不知道”而不只是弃答率；如何定义与度量跨任务经验迁移并避免污染；如何把语言化记忆与参数化学习结合；以及如何在等算力、去污染、可复现的协议下比较不同反思方法。这些问题在 2026 年仍无统一答案，高度依赖任务、模型、验证信号与成本口径。

## 单元阅读顺序与检查方式

1. [Self-Refine 与迭代式自我反馈](unit:agt.found.reflection.self-refine)：写出递推与不动点，手算三轮正确率、token 与成本，解释为何总输入随轮数二次增长。
2. [Reflexion 的尝试级学习](unit:agt.found.reflection.reflexion)：写出三角色循环与记忆更新，手算记忆方案与无记忆重试的每成功任务 token，计算评估器噪声下的虚假成功比例。
3. [元认知与策略选择](unit:agt.found.reflection.meta-cognition)：推导弃答阈值与策略切换条件，手算策略效用、监控窗口误报与校准偏差的影响。
4. [跨任务经验提炼](unit:agt.found.reflection.experience)：推导精度—覆盖盈亏平衡与过期阈值，手算验证前后净收益、工作流成本与淘汰周期。
5. [自我修正的局限与外评](unit:agt.found.reflection.limits)：推导检测—修正模型与等算力基线，手算有/无外部信号两种情形，审查一个“自我修正提升”的实验结论。

检查方式：给定初始正确率、检测率、误报率、修正成功率与破坏率，能否判断自我修正是否有正收益，并给出等算力重试基线？给定任务类型、预算与风险参数，能否在直接回答、CoT、检索、工具、弃答之间给出有条件的策略选择？给定一个经验库，能否计算精度—覆盖净收益、过期阈值与淘汰周期？完成标准是能独立复算五个单元的手算示例，并对每条论文结论标注证据类型、模型/基准与适用条件。
