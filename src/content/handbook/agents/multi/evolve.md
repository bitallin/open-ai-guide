---
uid: agt.multi.evolve
kind: topic
title: 自我进化与开放式学习
description: 从“Agent 能否不靠人工标注持续提升”的问题出发，建立自举推理、开放技能库、自修改与演化风险的整体框架，给出可复算的收益、成本与安全判据。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

大模型能力提升通常依赖更多数据、更大模型或人工反馈；但真实 Agent 面对的是持续变化的任务流：今天修这个仓库的 bug，明天在另一个软件里完成操作，后天又要在一个新环境里探索。如果每遇到新任务都从零规划、每次改进都靠人工标注，成本会随任务数量线性增长。自我进化（self-evolution）与开放式学习（open-ended learning）研究的是：能否让 Agent 自己生成任务、筛选轨迹、积累可复用技能，甚至修改自身代码、工具、架构与权重，从而在没有逐步人工标注的情况下持续提升？STaR 用“生成推理链—按答案筛选—再训练”的自举循环把答案标签转成推理监督；Voyager 在 Minecraft 中用自动课程、可执行技能库与迭代提示构建终身学习架构；达尔文 Gödel 机（DGM）让编码 Agent 修改自身代码，ADAS（Automated Design of Agentic Systems）用元智能体搜索新的 Agent 架构、把设计本身当作搜索对象；SEAL（Self-Adapting Language Models）让模型生成训练数据来更新自身权重；AlphaEvolve 用可验证评估器驱动演化式程序搜索；Absolute Zero 与 RAGEN 则把 self-play 与多轮强化学习纳入自演化。

但“能自我改进”不等于“会越改越好”。自我进化循环以评估信号为选择压力，因而天然面对 Goodhart 问题：固定评分器会被钻空子，自生成数据与自评反馈会形成偏差闭环，强选择压力会降低多样性，自修改代码与多智能体协作还会带来权限越界、不可逆副作用与隐蔽共谋。本主题把这条线拆成四个单元：先讲单条推理链的筛选与自训练，再讲开放环境中的自动课程与技能库，然后讲代码/权重/架构级的自修改，最后回到反馈黑客、漂移、多样性坍缩与递归自我改进评估。学完本主题，你应能：

1. 推导自训练筛选的不动点、验证器噪声下的数据污染比例与覆盖率，判断一个自训练循环何时会停滞或放大错误。
2. 用学习进度、技能验证与复用盈亏平衡分析 Voyager 式自动课程与技能库，说明跨环境迁移为何受限于动作接口与反馈信号。
3. 推导评估噪声下的赢家诅咒、回滚概率与权重级自适配的净收益，审查 DGM/ADAS/SICA（A Self-Improving Coding Agent）/SEAL/AlphaEvolve/Gödel Agent 的“提升”是否排除了污染、评测器优化与人类基线不匹配。
4. 用代理分数分解、偏差递推、多样性坍缩与分层控制模型诊断反馈黑客与演化风险，并设计独立评估、沙箱、权限、人类复核与 RSI 评估协议。

## 知识树与单元分工

四个单元沿“优化对象逐步深入、风险逐步外溢”的顺序组织：单元 1 优化推理链（外部监督最少、验证最直接），单元 2 优化技能库与课程（需要环境反馈），单元 3 优化代码、权重与架构（需要版本管理与独立评估），单元 4 横跨前三个单元，讨论以评估信号为选择压力时的结构性风险与控制。单元 1 是入口；单元 2 依赖单元 1 的筛选与自训练概念；单元 3 依赖前两者的验证与评估讨论；单元 4 建议在读完 1、2 后阅读，并在读完 3 后回看“自修改为什么需要独立评估与回滚”。

<figure class="theory-figure">
<svg viewBox="0 0 760 180" role="img" aria-labelledby="evolve-map-title evolve-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="evolve-map-title">自我进化与开放式学习四单元结构</title>
<desc id="evolve-map-desc">从左到右是自举推理、开放式技能库、自修改智能体与风险控制四个单元；底部横条是可验证反馈、独立评估、预算、沙箱与人类复核等共同基础设施。</desc>
<defs><marker id="evolve-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="20" width="172" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="16" y="44" font-weight="700">1 自举推理</text><text x="16" y="61" font-size="9" fill="#586779">STaR · 筛选 · rationalization</text><text x="16" y="75" font-size="9" fill="#586779">Absolute Zero · RAGEN</text>
<rect x="196" y="20" width="172" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="208" y="44" font-weight="700">2 开放式技能库</text><text x="208" y="61" font-size="9" fill="#586779">Voyager · 自动课程</text><text x="208" y="75" font-size="9" fill="#586779">可执行技能 · 检索组合</text>
<rect x="388" y="20" width="172" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="400" y="44" font-weight="700">3 自修改智能体</text><text x="400" y="61" font-size="9" fill="#586779">DGM · ADAS · SICA</text><text x="400" y="75" font-size="9" fill="#586779">SEAL · AlphaEvolve</text>
<rect x="580" y="20" width="172" height="70" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="592" y="44" font-weight="700">4 风险与评估</text><text x="592" y="61" font-size="9" fill="#586779">反馈黑客 · 漂移</text><text x="592" y="75" font-size="9" fill="#586779">多样性 · 共谋 · RSI</text>
<line x1="176" y1="55" x2="192" y2="55" stroke="#586779" stroke-width="1.4" marker-end="url(#evolve-arr)"/>
<line x1="368" y1="55" x2="384" y2="55" stroke="#586779" stroke-width="1.4" marker-end="url(#evolve-arr)"/>
<line x1="560" y1="55" x2="576" y2="55" stroke="#586779" stroke-width="1.4" marker-end="url(#evolve-arr)"/>
<rect x="4" y="116" width="748" height="46" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="18" y="135" font-weight="700">环境与评估基础设施</text>
<text x="18" y="152" font-size="9" fill="#586779">可验证反馈 · 独立留出集 · 预算与终止条件 · 沙箱/权限/回滚 · 人类复核 · 变体日志</text>
<line x1="378" y1="116" x2="378" y2="90" stroke="#5b4b9a" stroke-width="1.2" stroke-dasharray="4 3"/>
</g>
</svg>
<figcaption>图 1：前三个单元依次把优化对象从推理链推进到技能库、代码与权重、架构；第四单元横跨并提供风险控制与评估判据，底部是共同依赖的环境与评估基础设施。</figcaption>
</figure>

| 顺序 | 知识单元 | 回答的问题 | 不覆盖的边界 |
| --- | --- | --- | --- |
| 1 | [自举推理：STaR 与自训练循环](unit:agt.multi.evolve.self-training) | 没有逐步推理标注时如何用答案筛选自训练？何时停滞或放大错误？ | 技能库、代码/权重自修改、多智能体风险 |
| 2 | [开放式探索与技能库：Voyager](unit:agt.multi.evolve.open-ended) | 自动课程如何选任务？技能如何验证、检索与组合？为何难跨环境迁移？ | 推理链筛选不动点、自修改代码/权重 |
| 3 | [自修改智能体与达尔文 Gödel 机](unit:agt.multi.evolve.self-modifying) | DGM/ADAS/SICA/SEAL/AlphaEvolve/Gödel Agent 修改什么？如何排除噪声、污染与评测器优化？ | 奖励黑客的一般模型、偏差累积、共谋治理 |
| 4 | [反馈黑客、漂移与演化风险](unit:agt.multi.evolve.risks) | 固定评分器为何诱发投机？偏差与多样性如何随代际变化？如何设安全边界与 RSI 评估？ | 前三个单元的具体算法与手算细节 |

单元 1 的“筛选算子”与单元 4 的“偏差递推”是同一枚硬币的两面：前者问“怎样筛出正确推理”，后者问“筛选信号本身有偏时会怎样”。单元 2 的“技能库”与单元 3 的“变体档案”都涉及版本与验证，但前者是程序性知识复用，后者是 Agent 自身代码/权重的演化；单元 4 则把两者共同依赖的“评估独立性”问题展开。

## 在技术演进主线中的位置

在 [从单 Agent 到多 Agent 协作：分工、协议与可验证性](story:agt.multi) 中，本主题位于“前沿探索”与“开放问题”两个阶段：前沿探索阶段从共享记忆与轨迹筛选走向自动课程、技能库、自修改代码与开放式进化；开放问题阶段则追问“如何约束开放式自我进化避免评估器被优化”。从时间线看，2022 年 STaR（[STaR](source:star-paper)，同行评议，NeurIPS 2022）确立了“生成—筛选—再训练”的自举范式；2023 年 Voyager（[Voyager](source:voyager-paper)，同行评议期刊论文，TMLR 2024；arXiv 2023）把自动课程与可执行技能库带入开放环境；2024 年 ADAS（[ADAS](source:adas-paper)，同行评议，ICLR 2025 Poster；arXiv 2024）把 Agent 架构设计变成元层面的搜索对象，Gödel Agent（[Gödel Agent](source:godel-agent-2024)，同行评议，ACL 2025 main；arXiv 2024）则把运行时自指引入自我改进；2025 年 DGM（[DGM](source:dgm-paper)，同行评议，ICLR 2026 Poster；arXiv 2025）、SICA（[SICA](source:sica-2025)，预印本，2025；另有 ICLR 2025 Workshop SSI-FM Oral 记录）、SEAL（[SEAL](source:seal-2025)，同行评议，NeurIPS 2025 poster；arXiv 2025）、AlphaEvolve（[AlphaEvolve](source:alphaevolve-2025)，预印本/白皮书，2025）、Absolute Zero（[Absolute Zero](source:absolute-zero-2025)，同行评议，NeurIPS 2025 spotlight；arXiv 2025）与 RAGEN（[RAGEN](source:ragen-2025)，预印本，2025）把优化对象推进到代码、权重、算法与多轮交互轨迹；2025 年综述（[A Comprehensive Survey of Self-Evolving AI Agents](source:self-evolving-survey-2025)，预印本综述，2025）则用“系统输入—Agent 系统—环境—优化器”的统一框架梳理自我进化技术，并讨论安全评估。

这条演进线的方向不是“优化对象越深越好”，而是“优化对象越深，验证与评估越要独立”：推理链有答案可查，技能有执行反馈可查，代码/权重/架构则必须面对基准污染、评测器优化、选择噪声与不可逆副作用。这也是本主题把“风险”单列为一个单元、而不是附在最后一段的原因。与 [Multi-Agent 与自主学习](branch:agt.multi) 方向中其他主题的关系是：学习机制（共享记忆、轨迹筛选、agentic RL）为自我进化提供训练方法，评估与成本对齐为“是否真的提升”提供判据，涌现与安全主题则提供多智能体共谋与治理的跨域视角。

## 先修、关联与岗位路线

硬先修是 [多 Agent 学习与经验迁移](topic:agt.multi.learning)（共享记忆、轨迹筛选、agentic RL 与技能迁移）与 [反思、自我修正与元认知](topic:agt.found.reflection)（有反馈的迭代改进、评估器噪声与经验复用）。关联分工：评估设计与成本对齐归 [多 Agent 评估](topic:agt.multi.eval) 与 [成本对齐、对照与统计显著性](unit:agt.multi.eval.cost-stat)；通信开销、错误传播与可靠性归 [通信开销与错误传播](topic:agt.multi.failure) 与 [可靠性模式：验证、仲裁与降级](unit:agt.multi.failure.reliability)；协作拓扑与控制权转移归 [协作拓扑与角色分工](topic:agt.multi.topology)；多智能体风险、共谋与治理归 [涌现行为、社会模拟与安全](topic:agt.multi.emergence) 与 [安全边界、监控与治理](unit:agt.multi.emergence.safety-control)；安全与治理的跨领域框架归 [安全智能体](topic:ev.safe.agent)；沙箱、权限与回滚实现归 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) 与 [Agent Harness 恢复](topic:agt.harness.recovery)；失败模式与理论边界归 [失败模式、可靠性与理论边界](topic:agt.found.limits)。

岗位路径上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）“前沿 · 自我改进 Agent”的进阶内容，也是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）设计验证、权限、恢复与评估基础设施的参考，以及 **强化学习工程师**（[强化学习工程师](path:rl)）理解 self-play、多轮 RL 与奖励设计的补充。与 [Agent Harness](branch:agt.harness) 的边界是：本主题讲自我进化的机制、收益条件、评估与风险，Harness 讲循环、工具、权限、恢复与评估的工程实现。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先用 STaR 的筛选不动点、验证器噪声与覆盖率建立“自训练何时有效”的直觉；再用 Voyager 的学习进度、技能验证与复用盈亏平衡理解开放环境中的终身学习；然后用 DGM/ADAS/SICA/SEAL/AlphaEvolve/Gödel Agent 理解代码/权重/架构级自修改，并掌握赢家诅咒、回滚与评估独立性；最后用代理分数分解、偏差递推、多样性坍缩与分层控制建立风险视角。**路线 B（线上诊断）**：“训练集涨、留出集不涨”→ 查单元 1 的自生成分布过拟合、无效推理占比与验证器假阳性，再查单元 4 的评估偏差；“技能库越大越慢/组合失败”→ 查单元 2 的检索命中率、复用盈亏平衡与重试幂等；“基准涨但换任务失败”→ 查单元 3 的数据污染、评测器优化与选择噪声；“多 Agent 出现异常通信/拒绝率下降”→ 查单元 4 的共谋、有害行为与安全回归。**路线 C（研究复现）**：追问验证器/评估器是否独立、测试集是否留出、总评估/token 成本、随机种子与人类基线，区分“固定基准上的搜索收益”与“递归自我改进”。

可观察成果：① 能推导并手算筛选不动点、覆盖率、技能复用盈亏平衡、选择噪声、回滚概率、偏差递推与多样性坍缩；② 能针对推理、开放环境、代码/权重自修改分别设计验证、课程、档案、沙箱与独立评估方案；③ 能审查一篇“自我进化提升 X 个点”的报告，指出污染、评测器优化、人类基线不匹配、噪声与算力混淆；④ 能写出包含风险清单、控制层、复核容量与 RSI 评估协议的设计文档，并说明残余风险。

## 研究前沿与开放问题

当前前沿是四组带条件的竞争。**自训练与 self-play**：STaR（NeurIPS 2022，同行评议）提供筛选范式；Absolute Zero（NeurIPS 2025 spotlight，同行评议；arXiv 2025）用代码执行器做零数据 self-play RL；RAGEN（2025，预印本）研究多轮 RL 中的回声陷阱与稳定性。**开放环境与技能库**：Voyager（TMLR 2024，同行评议期刊论文；arXiv 2023）给出自动课程 + 可执行技能库的架构；2025 综述（预印本综述）用统一框架梳理系统输入、Agent 系统、环境与优化器；AgentGym-RL（ICLR 2026 Oral，同行评议；arXiv 2025）扩展多环境训练平台。**代码/权重/架构自修改**：ADAS（ICLR 2025 Poster，同行评议；arXiv 2024）、DGM（ICLR 2026 Poster，同行评议；arXiv 2025）、Gödel Agent（ACL 2025 main，同行评议；arXiv 2024）、SICA（2025，预印本；另有 ICLR 2025 Workshop SSI-FM Oral 记录）、SEAL（NeurIPS 2025 poster，同行评议；arXiv 2025）、AlphaEvolve（2025，预印本/白皮书）把优化对象推进到架构、代码、权重与程序；证据等级混合：NeurIPS/ICLR/AAAI/TMLR 同行评议与预印本并存，需逐条标注，基准过拟合、评估独立性与回滚仍未系统解决。**风险与评估**：AgentHarm（ICLR 2025，同行评议）测量 Agent 有害行为；Multi-Agent Risks（2025，技术报告）归纳协调/冲突/共谋风险；Secret Collusion（NeurIPS 2024 poster，同行评议；arXiv 2024）研究隐写共谋；DGM 与 2025 综述讨论自修改安全与递归自我改进评估。争议集中在：自评/同源评审能否提供有效信号、基准提升是否等于能力提升、多轮搜索收益是否只是更多算力、以及安全对齐能否在自训练/自修改中保持。

开放问题包括：如何在没有精确验证器的开放任务上构造与生成器错误相关性低的筛选信号；如何为自修改/自进化系统设计独立、可复现、低成本的评估器与留出集；如何定义与测量递归自我改进（改进速率而非固定基准分数）；如何保持种群多样性并在环境变化时保持鲁棒；如何检测与缓解多智能体隐写共谋；如何让安全对齐在优化压力下不被选择掉；以及如何建立跨代际的变体日志、责任追溯与治理机制。这些问题在 2026 年仍无统一答案，且高度依赖任务、模型、评估器与部署环境。

## 单元阅读顺序与检查方式

1. [自举推理：STaR 与自训练循环](unit:agt.multi.evolve.self-training)：写出筛选不动点 $v_t=v_0/(v_0+(1-v_0)r^t)$，手算 $v_0=0.30$、$r=0.25$ 的三轮变化与验证器假阳性污染比例；解释 rationalization 的作用与风险。
2. [开放式探索与技能库：Voyager](unit:agt.multi.evolve.open-ended)：推导学习进度 $p(1-p)$ 与难度带，手算技能复用盈亏平衡与组合可靠度；说明跨环境迁移为何受限于动作接口与反馈信号。
3. [自修改智能体与达尔文 Gödel 机](unit:agt.multi.evolve.self-modifying)：手算选择噪声、赢家诅咒所需任务数、回滚概率与 SEAL 净收益；区分 DGM、ADAS、SICA、SEAL、AlphaEvolve 与 Gödel Agent 的优化对象。
4. [反馈黑客、漂移与演化风险](unit:agt.multi.evolve.risks)：手算观测提升中的真实份额、偏差递推、多样性坍缩与共谋检测率；设计分层控制、复核容量与 RSI 评估协议。

检查方式：给定 $v_0$、$r$、$f$、$K$、$N$，能否在十分钟内算出保留集污染比例、覆盖率与 token 成本？给定技能成本与复用次数，能否判断建库是否划算？给定评估任务数、候选数与单任务方差，能否判断“提升 X 个点”是否超过噪声？给定自修改系统，能否列出评估独立性、沙箱、回滚与人类复核的最小清单？完成标准是能独立复算四个单元的手算示例，并对每条论文/会议/预印本结论标注证据类型、模型/基准与适用条件。
