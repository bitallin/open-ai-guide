---
uid: agt.multi.learning
kind: topic
title: 多 Agent 学习与经验迁移
description: 从共享记忆、轨迹筛选与回放、协作式多智能体强化学习，到技能迁移与 Agentic RL，建立多 Agent 从交互经验中改进的机制、信用分配与经验污染视角。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

前面的多 Agent 主题回答了通信、分工、协调与评估，但还有一个更长期的问题：**多个 Agent 能否从自己和他人的交互经验中持续改进？** 团队每天产生成功与失败轨迹；如果经验只停留在一次会话里，每个新任务都要从零探索。本主题讨论“学习闭环”：把经验写进共享记忆、把轨迹筛选为训练数据、用强化学习优化协作策略、把技能迁移到新任务，以及 2025 年兴起的多轮/多 Agent Agentic RL。

但学习闭环有三个难点：**信用分配**（团队成败如何归因到具体 Agent/步骤）、**经验污染**（错误反思、过拟合轨迹或坏技能会扩散并越用越难清理）、**算力对齐**（多 Agent 训练常消耗数倍 token，必须与单 Agent、更多采样/rollout 的等算力基线比较）。此外，专精能提高局部效率但降低适应，共享技能更新可能破坏旧任务。学完本主题，你应能：

1. 设计共享记忆条目、写入审核、时效与角色权限，并把轨迹提炼为工作流或技能。
2. 用外部验证器筛选轨迹，推导接受精确率与错误自举，比较 SFT、蒸馏、回放与在线 RL。
3. 解释 CTDE（Centralized Training with Decentralized Execution，集中训练分布执行）、集中 critic、参数共享与 MAPPO 的成立条件，手算信用稀释、非平稳性与方差缩减。
4. 在新分布上评估技能迁移与角色专精，区分真实复用与记忆过拟合，设计版本化、回归测试与金丝雀。
5. 说明多轮 Agentic RL 的轨迹级/步骤级优势、GiGPO（Group-in-Group Policy Optimization）锚点分组、MALT（Multi-Agent LLM Training）/MAGRPO 联合训练与 Agent Lightning 解耦，并用等算力基线与置信区间报告收益。

## 知识树：五个单元的分工

表 1 给出五个单元的分工与边界；单元 1、2 关注经验如何被保存与变成数据，单元 3、5 关注策略如何被训练，单元 4 关注技能迁移与持续维护。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [共享记忆与知识沉淀](unit:agt.multi.learning.shared-memory) | 多 Agent 如何共享反思、工作流与技能？写入、权限、时效与污染如何治理？ | 单 Agent 记忆类型、运行时黑板、训练数据筛选 |
| 2 | [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay) | 如何用验证器筛选轨迹、蒸馏为单 Agent、混合成功/失败并监控多样性？ | 在线 RL 稳定性、共享记忆权限、技能版本化 |
| 3 | [协作式多智能体强化学习](unit:agt.multi.learning.marl) | CTDE、集中 critic、参数共享与 MAPPO 如何工作？信用分配与非平稳性如何量化？ | 多轮 LLM 训练系统、Agentic RL 基础设施 |
| 4 | [技能迁移、专精与持续学习](unit:agt.multi.learning.transfer) | 技能如何封装与迁移？专精何时值得？如何版本化与回归测试？ | 开放式探索课程、RL 算法推导、共享记忆写入 |
| 5 | [Agentic RL 与多 Agent 训练](unit:agt.multi.learning.agentic-rl) | 多轮/多 Agent LLM RL 如何做轨迹级/步骤级信用分配、稳定训练与解耦？ | 经典 MARL 基础、离线轨迹筛选、评估统计细节 |

<figure class="theory-figure">
<svg viewBox="0 0 760 190" role="img" aria-labelledby="agt-learning-map-title agt-learning-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="agt-learning-map-title">多 Agent 学习与经验迁移五单元</title>
<desc id="agt-learning-map-desc">从左到右是共享记忆、轨迹筛选与蒸馏、协作式多智能体强化学习、技能迁移与 Agentic RL；箭头表示经验写入、数据筛选、策略训练、迁移与多轮多 Agent 训练的依赖关系。</desc>
<defs><marker id="agt-learning-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="22" width="132" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="18" y="46" font-weight="700">1 共享记忆</text>
<text x="18" y="63" font-size="9" fill="#586779">反思 · 工作流 · 技能</text>
<rect x="154" y="22" width="132" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="164" y="46" font-weight="700">2 轨迹筛选</text>
<text x="164" y="63" font-size="9" fill="#586779">验证 · 蒸馏 · 回放</text>
<rect x="300" y="22" width="132" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="310" y="46" font-weight="700">3 协作 MARL</text>
<text x="310" y="63" font-size="9" fill="#586779">CTDE · MAPPO · 信用</text>
<rect x="446" y="22" width="132" height="62" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="456" y="46" font-weight="700">4 技能迁移</text>
<text x="456" y="63" font-size="9" fill="#586779">专精 · 版本 · 回归</text>
<rect x="592" y="22" width="160" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="602" y="46" font-weight="700">5 Agentic RL</text>
<text x="602" y="63" font-size="9" fill="#586779">多轮 · 步骤级 · 等算力</text>
<rect x="60" y="126" width="640" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="78" y="142" font-size="9" fill="#586779">贯穿判据：来源与验证 · 信用分配 · 经验污染 · 迁移分层 · 等算力基线</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#agt-learning-arr)">
<path d="M140 53 H152"/><path d="M286 53 H298"/><path d="M432 53 H444"/><path d="M578 53 H590"/>
<path d="M74 84 V126"/><path d="M218 84 V126"/><path d="M364 84 V126"/><path d="M512 84 V126"/>
</g>
</svg>
<figcaption>图 1：五个单元从共享记忆与轨迹筛选出发，进入协作强化学习与技能迁移，并在多轮多 Agent 训练中汇合；信用分配、经验污染与等算力基线贯穿全图。</figcaption>
</figure>

单元 1 是入口：先有可审计、可过期、可隔离的共享记忆，才有可用的反思、工作流与技能。单元 2 把轨迹变成训练数据；单元 3 提供 CTDE、集中 critic、参数共享与信用分配语言；单元 5 把同一组问题扩展到 LLM 多轮、多 Agent 与解耦训练；单元 4 依赖单元 1 的技能沉淀与单元 2 的评估方法，并为单元 5 的跨环境训练提供迁移视角。

## 在技术演进主线中的位置

在 [从单 Agent 到多 Agent 协作：分工、协议与可验证性](story:agt.multi) 中，本主题对应“理论基础”的 CTDE/参数共享与“前沿探索”的共享记忆、轨迹筛选、协作强化学习与技能库。四波演进：

- **2021–2022：** MAPPO 系统评估合作多智能体 PPO（[MAPPO](source:mappo-paper)，同行评议，NeurIPS 2022 Datasets & Benchmarks；arXiv 2021）；STaR 展示按答案筛选的迭代自训练（[STaR](source:star-paper)，同行评议，NeurIPS 2022）。
- **2023：** Reflexion 把失败反思写入情景记忆（[Reflexion](source:reflexion-2023)，同行评议，NeurIPS 2023）；Voyager 用自动课程、可执行技能库与自我验证持续扩展能力（[Voyager](source:voyager-paper)，同行评议期刊论文，TMLR 2024；arXiv 2023）。
- **2024：** AWM（Agent Workflow Memory）从轨迹归纳可复用工作流（[AWM](source:awm-2024)，同行评议，ICML 2025；arXiv 2024）；多 Agent 综述把记忆、知识共享与能力增长列为系统问题（[LLM-based Multi-Agent Survey](source:guo-survey)，综述，2024）。
- **2025：** RAGEN 研究多轮训练与稳定性（[RAGEN](source:ragen-2025)，预印本，2025）；AgentGym-RL 研究长程多轮训练（[AgentGym-RL](source:agentgym-rl-2025)，同行评议，ICLR 2026 Oral；arXiv 2025）；GiGPO 做步骤级信用分配（[GiGPO](source:gigpo-2025)，同行评议，NeurIPS 2025）；MALT/MAGRPO 做多 Agent 联合训练（[MALT](source:malt-2024)，同行评议，COLM 2025；[MAGRPO](source:marl-llm-collab-2025)，同行评议，AAAI 2026；arXiv 2025）；Agent Lightning 解耦训练与框架（[Agent Lightning](source:agent-lightning-2025)，预印本）；Agentic RL 综述系统化单步 MDP 与多轮 POMDP（[Agentic RL Survey](source:agentic-rl-survey-2025)，同行评议期刊综述，TMLR 2026；arXiv 2025）。

记忆/技能（低成本、可解释、依赖验证）、离线数据（稳定但受分布偏移）与在线 RL（可超越 SFT，但不稳定、成本高）三条线互相补足，而非简单替代。

## 先修、关联与岗位路线

硬先修是 [记忆机制](topic:agt.found.memory) 与 [强化学习基础](topic:core.rl.foundations)；建议具备 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient)、[策略优化算法家族](topic:core.rl.policy-opt) 与 [Agentic RL 与环境](topic:core.rl.agentic)，特别是 [GRPO：组内相对优势与无 critic 目标](unit:core.rl.policy-opt.grpo) 与 [多轮对话与工具调用的信用分配](unit:core.rl.credit.multiturn)。

边界：运行时成本与错误传播归 [通信开销与错误传播](topic:agt.multi.failure)；等算力基线与统计归 [多 Agent 评估](topic:agt.multi.eval) 与 [成本对齐、对照与统计显著性](unit:agt.multi.eval.cost-stat)；自举、开放探索与自修改归 [自我进化与开放式学习](topic:agt.multi.evolve)；单 Agent 记忆与反思归 [记忆机制](topic:agt.found.memory) 与 [反思、自我修正与元认知](topic:agt.found.reflection)；PPO/GRPO/GAE 推导归 [强化学习与大模型强化学习](branch:core.rl)。

岗位：**强化学习工程师**（[强化学习工程师](path:rl)）进阶“多智能体与自主学习”，**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）前沿“自我改进 Agent”，**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）前沿“长时 Agent 的可验证与学习”。

## 学习路线与学习成果

**路线 A（首次系统学习）：1 → 2 → 3 → 4 → 5。** 先读 [共享记忆与知识沉淀](unit:agt.multi.learning.shared-memory) 建立条目、过滤、权限与污染稳态；再读 [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay) 理解验证器、自举、蒸馏与分布偏差；然后读 [协作式多智能体强化学习](unit:agt.multi.learning.marl) 掌握 CTDE、MAPPO、信用稀释与非平稳性；接着读 [技能迁移、专精与持续学习](unit:agt.multi.learning.transfer) 学会专精—适应、迁移分层、版本化与金丝雀；最后读 [Agentic RL 与多 Agent 训练](unit:agt.multi.learning.agentic-rl) 串起多轮/多 Agent 训练、步骤级信用分配、解耦与等算力基线。

**路线 B（线上问题）。** 记忆复用后变差 → 查单元 1 的写入过滤、权限、时效与冲突；筛选后训练下降 → 查单元 2 的验证器、任务族分布、多样性与自举；训练不收敛 → 查单元 3 的信用分配、非平稳性与参数共享，再查单元 5 的 Echo Trap、horizon 课程与步骤级优势；专精后换任务变差 → 查单元 4 的专精—适应、路由与迁移分层；收益被质疑 → 查单元 5 的等算力基线、样本量与置信区间。

**路线 C（研究复现）。** 追问任务/基准、模型/工具/预算、验证器/奖励可靠性、共享记忆写入与清理、轨迹筛选与成功/失败混合、与单 Agent/更多 rollout/更大模型的等算力比较、方差/置信区间与独立复现。

完成本主题后应能：① 设计共享记忆与写入审核，用外部验证器筛选轨迹并监控自举与多样性；② 解释 CTDE/MAPPO、组相对优势、GiGPO 锚点分组、MALT/MAGRPO 与 Agent Lightning，手算信用稀释、非平稳性与等算力样本量；③ 在新分布分层评估迁移与专精，设计版本化、回归、金丝雀与回滚，并用等算力基线和置信区间报告结论。

## 研究前沿与开放问题

**第一组：Agentic RL 与多 Agent 训练成为 2025 主线。** RAGEN 研究多轮 RL 稳定性（[RAGEN](source:ragen-2025)，预印本，2025）；AgentGym-RL 研究长程多轮训练（[AgentGym-RL](source:agentgym-rl-2025)，同行评议，ICLR 2026 Oral；arXiv 2025）；GiGPO 做步骤级信用分配（[GiGPO](source:gigpo-2025)，同行评议，NeurIPS 2025）；MALT 做多 Agent 联合训练（[MALT](source:malt-2024)，同行评议，COLM 2025）。争议在信用分配、训练稳定性，以及收益是否只是更多 rollout/算力；2025 年结果中既有 NeurIPS/ICLR/AAAI/TMLR 同行评议，也有预印本，需逐条看证据等级，独立复现仍有限。

**第二组：训练与框架解耦、联合奖励与记忆提炼。** Agent Lightning 解耦训练与 Agent 框架（[Agent Lightning](source:agent-lightning-2025)，预印本，2025）；Agentic RL 综述梳理轨迹级优化与信用分配（[Agentic RL Survey](source:agentic-rl-survey-2025)，同行评议期刊综述，TMLR 2026；arXiv 2025）；MAGRPO 用联合奖励训练 LLM 协作（[MAGRPO](source:marl-llm-collab-2025)，同行评议，AAAI 2026；arXiv 2025）；AWM 从轨迹归纳工作流（[AWM](source:awm-2024)，同行评议，ICML 2025；arXiv 2024）。

开放问题：开放环境的可靠验证器、联合奖励到 Agent/步骤的分配、LLM 上下文中的锚点状态匹配、Echo Trap 类稳定性的训练目标化、等算力基线与统计功效的统一报告、共享记忆/技能库的污染与过时、跨环境训练中迁移与算力的归因，以及自生成任务的奖励黑客与评估过拟合。这些问题在 2026 年仍无统一答案。

## 单元阅读顺序与检查方式

1. [共享记忆与知识沉淀](unit:agt.multi.learning.shared-memory)：写条目字段，手算过滤后坏比例、稳态、时效交叉年龄与检索预算；解释角色隔离与污染传播。
2. [轨迹筛选、经验回放与蒸馏](unit:agt.multi.learning.experience-replay)：写验证器混淆矩阵，手算接受精确率、rollout 放大、错误自举、蒸馏盈亏平衡与任务族偏差；设计多样性监控。
3. [协作式多智能体强化学习](unit:agt.multi.learning.marl)：写 Dec-POMDP/CTDE，手算集中基线方差缩减与信用稀释；解释 MAPPO 成立条件、非平稳性与联合动作爆炸。
4. [技能迁移、专精与持续学习](unit:agt.multi.learning.transfer)：手算专精盈亏平衡与路由阈值、迁移与记忆过拟合、金丝雀影响面；设计版本化、回归与回滚。
5. [Agentic RL 与多 Agent 训练](unit:agt.multi.learning.agentic-rl)：手算组相对优势、GiGPO 组合优势、等算力基线置信区间与样本量；比较 RAGEN、AgentGym-RL、GiGPO、MALT、MAGRPO 与 Agent Lightning。

检查方式：给定任务分布、模型、预算与验证器，能否写出“记忆/数据/策略/迁移/训练”的账本并指出失效条件？给定一个“多 Agent 提升 X%”的结论，能否按任务、预算、验证器、信用分配、等算力基线与统计显著性逐项追问？完成标准是能独立复算五个单元的手算示例，并给出单 Agent 与多 Agent 的等算力比较方案。
