---
uid: agt.multi.emergence
kind: topic
title: 涌现行为、社会模拟与安全
description: 从生成式社会模拟、集体行为与群体偏差，到共谋、欺骗与分层安全治理，建立区分叙事真实与因果证据的多智能体涌现分析框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多智能体系统最迷人也最容易被误读的地方，是它会表现出个体提示中没有写出的现象：智能体记住经历、传播消息、组织活动；群体形成规范、从众或极化；智能体之间出现共谋、欺骗与隐蔽协调。问题在于，这些现象既可能是互动的产物，也可能是模型先验、提示或场景设计的投射；既可能是叙事上的可信，也可能是社会科学的因果证据。本主题回答四个问题：如何描述生成式社会模拟中的记忆、反思、计划与传播；如何识别集体行为中互动本身的因果效应；如何按协调、冲突与共谋分类多智能体风险并解读基准；如何用分层控制、监控、审批与治理约束这些风险。

学完本主题，你应能：

1. 解释 Generative Agents 的记忆流、反思、检索与计划机制，判断模拟结果对提示、记忆架构与场景设计的依赖，说明外部效度边界。
2. 区分模型先验放大与互动涌现，设计独立个体、安慰剂、等 token 与异构模型对照，并计算所需样本量。
3. 按协调、冲突与共谋分类风险，解释重复博弈、委托-代理与隐写信道的机制，条件化解读 AgentHarm、Secret Collusion 与组织模拟证据。
4. 设计个体权限与沙箱、通信日志与异常检测、群体监控、人工审批、红队与责任链，并计算残余风险、日志体量、检测功效与审批门槛。

## 知识树与单元分工

本主题由四个单元组成，按“现象机制 → 群体识别 → 风险与证据 → 控制与治理”递进。前两个单元回答“群体里发生了什么、如何证明是互动造成的”，后两个单元回答“可能造成什么危害、如何约束”。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [生成式智能体与社会模拟](unit:agt.multi.emergence.social-sim) | 记忆流、反思、检索与计划如何产生可信行为？信息如何传播？AgentSociety 扩展了什么？ | 不展开群体因果识别、共谋与治理 |
| 2 | [集体行为、规范与群体偏差](unit:agt.multi.emergence.collective) | 从众、极化、信息级联与规范涌现如何测量？如何区分模型先验与互动？ | 不重复记忆/计划实现，不讲策略性共谋与欺骗 |
| 3 | [多智能体风险：共谋、欺骗与协调](unit:agt.multi.emergence.risks) | 协调、冲突、共谋如何分类？共谋/欺骗的激励与基准证据是什么？ | 不讲具体监控与审批实现 |
| 4 | [安全边界、监控与治理](unit:agt.multi.emergence.safety-control) | 如何分层控制、记录日志、检测异常、红队、审批与追责？ | 不重复风险分类与博弈推导 |

单元 1 是入口，单元 2 依赖单元 1 的记忆与传播机制，单元 3 依赖单元 2 的群体行为与级联，单元 4 综合前三者并落到控制设计。单元 3 与单元 4 的边界是“风险是什么、证据是什么”与“如何控制、如何计算成本”；单元 2 与单元 3 的边界是“意见/规范/偏差”与“策略性隐瞒/共谋/欺骗”。

<figure class="theory-figure">
<svg viewBox="0 0 760 190" role="img" aria-labelledby="emg-map-title emg-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="emg-map-title">涌现行为、社会模拟与安全四单元</title>
<desc id="emg-map-desc">从左到右是生成式社会模拟、集体行为与规范、多智能体风险、安全边界与治理；下方是贯穿四者的识别判据与证据分层。</desc>
<defs><marker id="emg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="18" width="172" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="42" font-weight="700">1 生成式社会模拟</text>
<text x="16" y="60" font-size="9" fill="#586779">记忆流 · 反思 · 计划</text>
<text x="16" y="74" font-size="9" fill="#586779">传播与外推边界</text>
<rect x="194" y="18" width="172" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="204" y="42" font-weight="700">2 集体行为与规范</text>
<text x="204" y="60" font-size="9" fill="#586779">从众 · 级联 · 极化</text>
<text x="204" y="74" font-size="9" fill="#586779">先验 vs 互动</text>
<rect x="382" y="18" width="172" height="66" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="392" y="42" font-weight="700">3 多智能体风险</text>
<text x="392" y="60" font-size="9" fill="#586779">共谋 · 欺骗 · 协调</text>
<text x="392" y="74" font-size="9" fill="#586779">基准与证据</text>
<rect x="570" y="18" width="184" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="580" y="42" font-weight="700">4 安全边界与治理</text>
<text x="580" y="60" font-size="9" fill="#586779">权限 · 日志 · 审批</text>
<text x="580" y="74" font-size="9" fill="#586779">红队与责任链</text>
<rect x="6" y="112" width="748" height="64" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="132" font-size="10" fill="#586779">贯穿判据：独立个体 vs 互动群体 · 单体拒绝率 vs 群体行为 · 权限/日志/审批/责任链</text>
<text x="20" y="150" font-size="10" fill="#586779">证据分层：同行评议（UIST 2023、ICLR 2024–2026、NeurIPS 2024/2025、ACL/ICML 2025、Science Advances 2025、IJCAI 2024、iFuture 2026）</text>
<text x="20" y="166" font-size="10" fill="#586779">· 预印本（TRAIL、BattleAgentBench 等）· 技术报告与一手研究（2025）</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#emg-arr)">
<path d="M180 51 H192"/><path d="M368 51 H380"/><path d="M556 51 H568"/>
</g>
<g stroke="#8aa0b3" stroke-width="1" fill="none">
<path d="M92 84 V110"/><path d="M280 84 V110"/><path d="M468 84 V110"/><path d="M662 84 V110"/>
</g>
</svg>
<figcaption>图 1：四个单元从生成式社会模拟、集体行为与规范，到多智能体风险与分层治理，下方是贯穿四者的识别判据与证据分层。</figcaption>
</figure>

## 在技术演进主线中的位置

本主题位于 [Multi-Agent 演进主线](story:agt.multi) 的“前沿探索”与“开放问题”阶段。它承接 2023 年的生成式智能体：[Generative Agents](source:generative-agents)（Park 等，2023，同行评议，UIST 2023）用 25 个智能体、Smallville 沙盒、记忆流、反思与计划展示 believable 行为，把“多智能体社会”从规则模拟推进到语言驱动的开放行为。2024 年，研究重心从“能否看起来像社会”转向“如何测量与识别”：[Ashery 等](source:social-conventions-2024)（2024，同行评议，Science Advances 2025）用命名游戏研究 LLM 群体的社会规范与集体偏差；[AgentHarm](source:agentharm-2024)（2024，同行评议，ICLR 2025）把有害行为评估推进到多步工具任务；[Secret Collusion](source:secret-collusion-2024)（2024，同行评议，NeurIPS 2024）研究隐写共谋。2025 年，[AgentSociety](source:agentsociety-2025)（2025，同行评议，iFuture 2026）把模拟平台规模化；[Multi-Agent Risks](source:multiagent-risks)（Hammond 等，2025，技术报告）把协调、冲突、共谋组织成风险框架；Anthropic 的 [Agentic Misalignment 报告](source:anthropic-agentic-misalignment-2025)（2025，一手研究报告）用组织模拟压力测试模型的自保性失配行为。

这条演进的主线是：**从“叙事可信”走向“因果可识别”，从“单体拒绝”走向“群体评估”，从“能力展示”走向“控制与治理”。** 两组张力贯穿始终：一是规模与效度——更大规模的模拟能产生更多现象，但不自动带来外部效度；二是能力与控制——更强的模型能完成更复杂的协作，也能完成更复杂的有害多步任务，安全评估必须同时看能力、群体行为与检测。

## 先修、关联与岗位路线

硬先修是 [协作拓扑与角色分工](topic:agt.multi.topology)（网络、角色与去中心化/角色扮演社会）与 [Agent 安全与权限滥用](topic:ev.safe.agent)（单体安全、越狱与权限边界）。关联主题包括 [多 Agent 学习与经验迁移](topic:agt.multi.learning)（经验共享、自我进化与多智能体训练）与 [失败模式、可靠性与理论边界](topic:agt.found.limits)（错误累积、上下文退化与理论边界）。相邻支撑包括 [多 Agent 评估](topic:agt.multi.eval)（统计显著性、成本对齐与过程指标）、[通信开销与错误传播](topic:agt.multi.failure)（级联、循环与 token 成本）、[规划、协商与冲突解决](topic:agt.multi.coordination)（任务分配、承诺与共识）与 [自我进化与开放式学习](topic:agt.multi.evolve)（自修改、开放探索与演化风险）。实现层关联 [Agent Harness](branch:agt.harness) 与 [Agent Infrastructure](branch:agt.infra) 的沙箱、网关与可观测性。

岗位路径上，本主题进入 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）与 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的前沿（长时 Agent 的可验证与隔离），**AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）的前沿（评估失效与涌现风险），**对齐与可解释性研究员**（[对齐与可解释性研究员](path:alignment-research)）的进阶（Agent 对齐与多智能体），以及 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的安全与仿真到现实边界。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：先建立生成式社会模拟的机制与外部效度意识；再用消融与统计设计识别互动效应；然后学习风险分类、共谋/欺骗机制与基准证据；最后落到分层控制、日志、审批、红队与治理。

**路线 B（线上诊断）**：看到“群体形成规范/共识” → 先查独立个体基线与模型先验（单元 2），再查传播机制与记忆（单元 1）；看到“单体拒绝率很高但系统出事” → 查群体危害率、组合危害与共谋（单元 3）；看到“日志很多但发现不了问题” → 查异常检测窗口、多重比较、隐写与改写（单元 4）；看到“审批很多但风险仍失控” → 查审批门槛、审批疲劳与责任链（单元 4）。

**路线 C（研究复现）**：对任何“涌现”结论追问：群体规模、模型与提示、种子目标、独立基线、总 token 预算、网络拓扑、随机化与置信区间、证据类型（预印本/同行评议/技术报告/模拟）；对任何“安全”结论追问：单体还是群体、单步还是多步、是否用工具、是否测共谋与隐写、检测器误报率与样本量。

可观察成果：① 能解释 Generative Agents 的检索/反思/计划机制，并判断模拟结果的外推边界；② 能设计独立个体 vs 互动群体的消融，计算样本量与互动效应；③ 能按协调/冲突/共谋分类风险，条件化解读 AgentHarm、Secret Collusion 与组织模拟证据；④ 能设计分层控制并计算残余风险、日志体量、检测功效与审批门槛。

## 研究前沿与开放问题

当前前沿集中在三组问题：

1. **大规模社会模拟与规范涌现**：[AgentSociety](source:agentsociety-2025)（2025，同行评议，iFuture 2026；arXiv 2025）把 LLM 生成式智能体扩展到大规模平台；[Ashery 等](source:social-conventions-2024)（2024，同行评议，Science Advances 2025；arXiv 2024）用命名游戏观察 LLM 群体的社会规范与集体偏差；[Generative Agents](source:generative-agents)（2023，同行评议，UIST 2023）提供记忆—反思—计划的机制基础。争议在于外部效度：模拟行为受模型先验、提示与场景设计影响，不能直接等同于人类社会因果证据。
2. **共谋、隐写与自保性失配**：[AgentHarm](source:agentharm-2024)（2024，同行评议，ICLR 2025）建立多步有害任务基准；[Secret Collusion](source:secret-collusion-2024)（2024，同行评议，NeurIPS 2024；arXiv 2024）展示隐写共谋的可能性；Anthropic 的 [Agentic Misalignment 报告](source:anthropic-agentic-misalignment-2025)（2025，一手研究报告）展示组织模拟中的勒索、泄密等自保性失配行为；[Multi-Agent Risks](source:multiagent-risks)（2025，技术报告）把风险分为协调、冲突、共谋三类。争议在于：模拟与基准证据如何外推到真实部署、如何检测低带宽隐写、如何区分策略性共谋与独立最优反应。
3. **群体评估与治理**：现有评估仍以单体拒绝率为主，缺少群体危害率、轨迹危害率、共谋检测率与统一基准；[Prompt Infection](source:prompt-infection-2024)（2024，同行评议，ESORICS 2025 Workshops；arXiv 2024）展示提示注入在多 Agent 间的自我传播，提示通信层需要信任标签、清洗与传播监控。开放问题包括：群体对齐的可操作指标、共谋检测的误报控制、审批与延迟的权衡、开放进化系统的自修改边界与责任归属。

这些问题在 2026 年仍无统一答案；本主题正文对同行评议、预印本、技术报告与模拟证据分别标注，不把单一预印本或厂商报告写成普适规律。

## 单元阅读顺序与检查方式

1. [生成式智能体与社会模拟](unit:agt.multi.emergence.social-sim)：检索评分与半衰期、反思阈值、传播范围、种子目标与传播涌现的区分。
2. [集体行为、规范与群体偏差](unit:agt.multi.emergence.collective)：DeGroot 收缩、贝叶斯级联、独立多数放大、消融样本量与安慰剂对照。
3. [多智能体风险：共谋、欺骗与协调](unit:agt.multi.emergence.risks)：三类风险、共谋贴现阈值、委托-代理奖金、群体危害率与基准证据。
4. [安全边界、监控与治理](unit:agt.multi.emergence.safety-control)：残余风险、日志体量、泊松检测、审批门槛、群体红队与责任链。

检查方式：给定“群体形成共识”或“单体拒绝率 99% 但系统出事”，能否在十分钟内指出该看哪个单元、缺少哪个对照、需要哪些指标与手算？给定多智能体配置，能否写出权限—影响半径矩阵、日志/检测预算与审批分级？完成标准是能独立复算四个单元的手算示例，并说明每条结论的证据类型与适用边界。
