---
uid: agt.found.decision
kind: topic
title: 决策理论、不确定性与风险
description: 从 MDP/POMDP 信念状态、期望效用与信息价值、偶然/认知不确定性，到 LLM Agent 的风险决策与校准弃答，建立不确定环境下的序列决策与安全行动框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 的难点不只是生成正确答案，而是在不确定、部分可观测、有副作用的环境中选择下一步。工具返回 `ok` 不等于状态已提交；模型说“90% 确定”不等于 90% 正确；同一任务在“准确率优先”与“错误代价优先”下应选不同动作；能回答所有问题的 Agent 未必比“只在有把握时行动”的 Agent 更安全。本主题沿“状态与信念 → 效用与风险 → 不确定性类型 → LLM 风险决策 → 校准与选择性行动”组织五个单元，学完应能：

1. 写出 MDP/POMDP、Bellman 方程与信念更新，解释 alpha 向量为何指数增长，并比较 Q-MDP、粒子滤波与在线树搜索。
2. 区分期望值与期望效用，推导风险溢价、CVaR、信息价值与贝叶斯更新，为 Agent 写出含成本、延迟、风险与可逆性的效用。
3. 区分偶然与认知不确定性，解释异方差输出、深度集成、MC Dropout、语义熵与探针的机制与失效。
4. 识别自报置信度偏差、目标误泛化与工具越权，设计风险敏感目标、审批、干跑、沙箱与升级流程。
5. 计算 ECE、温度缩放、覆盖—风险曲线与弃答阈值，按风险目标选择行动并报告有限样本不确定性。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [MDP、POMDP 与信念状态](unit:agt.found.decision.mdp-pomdp) | 状态、动作、观测、信念如何定义？信念如何更新？为何精确求解难？ | 不展开效用、校准与审批 |
| 2 | [效用、风险与贝叶斯决策](unit:agt.found.decision.utility-bayes) | 期望效用与期望值何异？风险溢价、CVaR、信息价值如何算？如何弃答？ | 不展开不确定性类型估计与审批 |
| 3 | [偶然不确定性与认知不确定性](unit:agt.found.decision.uncertainty) | 两类不确定性如何区分、估计？LLM 信号如何构造？ | 不展开校准度量与覆盖—风险评测 |
| 4 | [LLM Agent 的风险决策](unit:agt.found.decision.risk-llm) | 自报置信度为何危险？目标误泛化与工具越权如何约束？干跑/审批何时划算？ | 不展开效用推导与校准指标细节 |
| 5 | [置信度校准、弃答与选择性行动](unit:agt.found.decision.calibration) | 如何度量与改善校准？语义熵探针是什么？如何按覆盖—风险选阈值？ | 不展开审批实现与 POMDP 信念推导 |

单元 1 是共同语言；单元 2 把信念转成效用、风险与信息价值；单元 3 把不确定性拆成偶然/认知并接到 LLM 信号；单元 4 用于 LLM Agent 的高风险动作、目标误泛化与工具权限；单元 5 深入校准、弃答与选择性行动的评测与阈值，并反哺单元 2 的效用比较和单元 4 的风险门控。

<figure class="theory-figure">
<svg viewBox="0 0 760 112" role="img" aria-labelledby="decision-map-title decision-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="decision-map-title">决策理论、不确定性与风险五单元地图</title>
<desc id="decision-map-desc">从左到右是 MDP/POMDP 信念、效用与风险、偶然与认知不确定性、LLM 风险决策、校准与选择性行动五个单元；最后一个单元反哺效用比较与风险门控。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="24" width="132" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="46">1 MDP/POMDP</text>
<text x="14" y="64" font-size="9" fill="#586779">状态 · 信念 · 近似</text>
<rect x="160" y="24" width="132" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="170" y="46">2 效用与风险</text>
<text x="170" y="64" font-size="9" fill="#586779">EU · CVaR · VOI</text>
<rect x="316" y="24" width="132" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="326" y="46">3 不确定性类型</text>
<text x="326" y="64" font-size="9" fill="#586779">偶然 vs 认知</text>
<rect x="472" y="24" width="132" height="56" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="482" y="46">4 LLM 风险决策</text>
<text x="482" y="64" font-size="9" fill="#586779">误泛化 · 权限 · 审批</text>
<rect x="628" y="24" width="128" height="56" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="638" y="46">5 校准与选择性行动</text>
<text x="638" y="64" font-size="9" fill="#586779">ECE · 覆盖—风险</text>
<text x="138" y="55" font-size="14" fill="#586779">→</text>
<text x="294" y="55" font-size="14" fill="#586779">→</text>
<text x="450" y="55" font-size="14" fill="#586779">→</text>
<text x="606" y="55" font-size="14" fill="#586779">→</text>
<text x="250" y="102" font-size="9" fill="#586779">单元 5 的校准与阈值反哺单元 2 与单元 4</text>
</g>
</svg>
<figcaption>图 1：五个单元从状态与信念出发，经效用、不确定性类型到 LLM 风险决策与选择性行动；单元 5 反哺单元 2 与单元 4。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent 基础、推理、规划与决策演进主线](story:agt.found) 中，本主题处在“问题背景—理论基础—核心瓶颈—前沿探索”的交汇处。早期 AI 把智能体写成在环境中感知、决策、行动的理性实体；[Artificial Intelligence: A Modern Approach](source:aima-book)（教材，第 4 版，2020）给出理性 Agent、MDP/POMDP、效用与决策网络的统一框架，[Planning and acting in partially observable stochastic domains](source:kaelbling-1998)（同行评议期刊论文，Artificial Intelligence，1998）建立信念状态与动态规划，[Aleatoric and Epistemic Uncertainty in Machine Learning](source:uncertainty-2019)（同行评议期刊论文，Machine Learning 110:457–506，2021；arXiv 2019）区分偶然/认知不确定性。核心瓶颈是精确规划随状态、观测与视野指数增长，真实环境开放、目标模糊、观测来自自然语言。2024 年后，[The Landscape of Agentic Reinforcement Learning for LLMs](source:agentic-rl-survey-2025)（同行评议期刊综述，TMLR 2026；arXiv 2025）把工具调用与环境反馈纳入序贯决策训练；[Semantic Entropy Probes](source:semantic-entropy-probes-2024)（预印本，2024）用隐藏状态探针降低语义不确定性检测成本；[AbstentionBench](source:abstentionbench-2025)（同行评议，NeurIPS 2025）揭示推理模型在不可回答问题上仍倾向作答；[Uncertainty quantification for trustworthy deep learning](source:uncertainty-uq-2026)（预印本，arXiv 2026；期刊版 Neural Networks 206:109699，2027，in press）梳理不确定性量化方法与度量；[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025；arXiv 2024）要求评估报告成本、准确率与可复现性。演进不是“经典决策论被 LLM 取代”，而是经典框架提供可计算判据、LLM 提供开放环境近似策略，两者在风险约束、校准与选择性行动处汇合。

## 先修、关联与岗位路线

硬先修是 [概率论基础](topic:fnd.math.probability)（条件概率、期望、贝叶斯规则）与 [机器学习基础](topic:fnd.ml.learning)（监督学习、损失、泛化与强化学习基础）。关联与边界：强化学习算法归 [强化学习基础](topic:core.rl.foundations)；环境建模与想象 rollout 归 [世界模型与环境交互](topic:agt.found.world)；失败模式与长程可靠性归 [失败模式、可靠性与理论边界](topic:agt.found.limits)；反思与元认知归 [反思、自我修正与元认知](topic:agt.found.reflection)；理性 Agent 定义见 [理性 Agent 与环境耦合](unit:agt.found.concepts.rational-agent)。工程实现上，权限、审批与安全边界归 [权限、审批与安全边界](topic:agt.harness.permissions)，幂等与恢复归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)，验证器与测试归 [验证器、测试与反馈](topic:agt.harness.verification)。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）与 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的核心阶段，**强化学习工程师**（[强化学习工程师](path:rl)）的进阶，**多模态算法工程师**（[多模态算法工程师](path:multimodal)）与 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的基础，以及 **对齐与可解释性研究员**（[对齐与可解释性研究员](path:alignment-research)）的进阶。所属方向见 [Agent 基础、推理、规划与决策](branch:agt.found)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→5 阅读：信念与部分可观测 → 效用、风险与信息价值 → 偶然/认知不确定性与 LLM 信号 → 目标误泛化、工具权限与审批 → 校准、弃答与覆盖—风险阈值。**路线 B（线上诊断）**：工具返回后继续做错查单元 1；准确率高但成本/延迟不可接受查单元 2；反复查询仍不改善查单元 3；高风险动作出事查单元 4；“该弃不弃”或置信度失真查单元 5。**路线 C（研究/复现）**：追问每个数字的模型、数据、提示、分箱、阈值、样本量与成本口径，区分预印本、同行评议、教材与工程实践。

可观察学习成果：① 能手算信念更新、两状态 MDP 值迭代、期望效用/确定性等价、信息价值与弃答阈值；② 能解释集成方差分解、异方差 NLL、语义熵与探针的成本/失效；③ 能设计机会约束、干跑/审批、轨迹风险预算与覆盖—风险阈值；④ 能识别“自报置信度可直接用”“上下文越长信念越准”“期望收益为正就可执行不可逆动作”等错误并给出替代方案。

## 研究前沿与开放问题

前沿集中在四组带条件的竞争。**序贯决策与 Agentic RL**：[The Landscape of Agentic Reinforcement Learning for LLMs](source:agentic-rl-survey-2025)（同行评议期刊综述，TMLR 2026；arXiv 2025）把多轮工具交互放入状态—动作—观测—奖励框架，并明确把 Agentic RL 形式化为 POMDP（隐藏环境为状态、上下文/历史为观测）；部分实现把上下文直接当状态，具体表述需回到原文核对。**不确定性信号**：[Detecting hallucinations in large language models using semantic entropy](source:farquhar-2024-semantic-entropy)（同行评议，Nature 2024）提出语义熵，[Semantic Entropy Probes](source:semantic-entropy-probes-2024)（预印本，2024）以隐藏状态探针降低语义熵成本，[Uncertainty quantification for trustworthy deep learning](source:uncertainty-uq-2026)（预印本，arXiv 2026；期刊版 Neural Networks 206:109699，2027，in press）梳理方法—度量；争议在探针的跨模型/跨任务迁移、黑盒 API 无隐藏状态时的替代方案，以及 token 概率与语义不确定性的关系。**弃答与校准**：[AbstentionBench](source:abstentionbench-2025)（同行评议，NeurIPS 2025）显示推理模型在不可回答问题上仍倾向作答；弃答应作为独立能力评测，但覆盖与风险权衡、人工升级成本仍需按任务定义。**风险约束与工具安全**：[AI Agents That Matter](source:agents-matter-2024)（同行评议，TMLR 2025；arXiv 2024）要求成本感知评估；[When Lower Privileges Suffice](source:toolpriv-2026)（同行评议，Findings of EMNLP 2026）揭示过度权限工具选择；[Identifying the Risks of LM Agents with an LM-Emulated Sandbox](source:toolemu-2023)（会议论文，ICLR 2024）用 LM 仿真沙箱提前发现工具风险；[Goal Misgeneralization](source:goal-misgen-2022)（预印本，2022）提醒能力泛化不等于目标泛化。

开放问题：LLM Agent 的效用权重与风险预算由谁设定、如何避免漂移；多步轨迹风险如何分解与分配（单步 1% 失败在 50 步下可累积到约 39.5%）；如何为轨迹级校准与选择性行动提供统计保证；目标误泛化在 LLM Agent 中的可检测信号与基准；仿真沙箱到真实生产的差距如何量化；以及“过度自信”作为跨模型经验观察，如何持续监控并在模型升级后重新校准。

## 单元阅读顺序与检查方式

1. [MDP、POMDP 与信念状态](unit:agt.found.decision.mdp-pomdp)：写 MDP/POMDP 元组、Bellman 方程与信念更新；手算信念更新与两状态值迭代；解释 alpha 向量增长与 Q-MDP 反例。
2. [效用、风险与贝叶斯决策](unit:agt.found.decision.utility-bayes)：推导风险溢价、CVaR、EVSI/EVPI 与弃答阈值；手算 50/110 赌局、CARA 风险溢价与 CVaR、信息价值与弃答阈值。
3. [偶然不确定性与认知不确定性](unit:agt.found.decision.uncertainty)：写方差/熵分解与异方差 NLL 最优解；手算集成方差分解与语义熵；解释探针成本与失效。
4. [LLM Agent 的风险决策](unit:agt.found.decision.risk-llm)：推导机会约束/Cantelli 界、干跑成本阈值与轨迹风险；解释目标误泛化、工具越权与审批/沙箱。
5. [置信度校准、弃答与选择性行动](unit:agt.found.decision.calibration)：计算 ECE、温度缩放 NLL、覆盖—风险曲线与有限样本区间；设计高风险动作的验证/审批/升级流程。

检查方式：给定模型、数据分布、成本与风险目标，能否写出信念更新、效用/风险目标、校准与阈值公式并用小数字复算？给定“Agent 收到 `ok` 却读旧内容”“模型很自信但答错”“高风险动作不可逆”“该弃答却强行作答”等现象，能否定位到信念、效用、不确定性类型、风险门控或校准中的哪一层，并给出可验证修复？完成标准是能独立复算五个单元的手算示例，并说清每个结论的假设、证据类型与失效边界。
