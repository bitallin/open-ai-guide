---
uid: agt.multi.eval
kind: topic
title: 多 Agent 评估
description: 从终态基准、过程诊断、Agent-as-a-Judge 到成本对齐与统计显著性，建立能判断多 Agent 是否真的优于单 Agent 的评估体系。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多 Agent 系统已经能演示令人信服的协作：主代理拆任务、子代理并行搜索、评审者检查产物、仲裁者汇总意见。但工程决策要回答的问题比演示更尖锐：**多 Agent 是否真的优于单 Agent，在什么任务、什么预算、什么失败模式下优于？** 这个问题至少有三个混淆源。第一是**算力混淆**：多 Agent 往往消耗数倍 token 与调用次数；Anthropic 的工程博客报告 Agent 约 4 倍、多 Agent 约 15 倍于聊天的 token，且 token 使用量本身解释了 BrowseComp 上 80% 的性能方差（[Anthropic 多 Agent 研究系统](source:anthropic-multiagent)，2025，一手工程博客）。如果不做等预算对照，成功率提升可能只是“烧了更多算力”。第二是**过程混淆**：两个系统终态成功率相同，可能一个靠高效分工、一个靠冗长循环与偶然成功；MAST 在 7 个框架的 1,600 多条轨迹上发现大量失败来自规格、协作与验证，而不仅是模型能力（[为什么多 Agent 会失败](source:why-multi-fail)，2025，同行评议，NeurIPS 2025）。第三是**统计混淆**：小样本、单次运行、提示/角色配置的微小变化，都足以让排名翻转；HAL 在 9 个模型、9 个基准上做了 21,730 次 rollout，总成本约 4 万美元，并发现提高推理力度在多数运行中反而降低准确率（[HAL](source:hal-2025)，2025，同行评议，ICLR 2026；评测基础设施）。

本主题把“多 Agent 评估”拆成四个相互约束的问题：**任务有没有完成**（终态与基准）、**协作过程怎样**（过程指标与失败分类）、**评审是否可信**（Agent-as-a-Judge 与人工校准）、**增益是否超出算力且统计稳健**（成本对齐与显著性）。学完本主题，你应能：

1. 为一个多 Agent 任务定义初始状态、工具、成功判据、重置协议与运行次数，并选用 MultiAgentBench、TheAgentCompany、BattleAgentBench 等基准报告终态完成率，同时用里程碑与轨迹解释成功来源。
2. 从完整轨迹抽取消息数、轮次、token、里程碑达成率、冗余率、角色利用率与 MAST 三类失败比例，用 TRAIL 式定位找首错，并避免把高通信量误判为高质量。
3. 设计 Agent-as-a-Judge 的工具权限、评分细则、盲评/交叉评审与人工抽样，报告原始一致率、Cohen's kappa 与成本。
4. 报告每题 token、金额、墙钟与每成功成本，与等预算单 Agent 及简单工作流基线比较，跨多种子报告均值、方差、置信区间，并检查基准污染与提示/角色敏感性。

## 知识树：四个单元的分工

本主题的四个单元按“先定义成功，再解释过程，再审查产物，最后对齐成本与统计”的顺序组织。它们不是四个并列的指标包，而是一条评估流水线：没有终态基准，过程指标没有锚点；没有过程指标，终态分数无法归因；没有可信评审，过程与终态都可能是“裁判说了算”；没有成本与统计，前三者无法回答“值不值得”。

| 顺序 | 知识单元 | 回答的问题 | 主要产出 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [协作任务基准与终态评估](unit:agt.multi.eval.task-suites) | 任务是否完成？环境、工具、判据、重置如何定义？ | 基准五元组、终态成功率、里程碑加权、MultiAgentBench/TheAgentCompany/BattleAgentBench/HAL 比较 | 不展开过程失败分类、评审偏差、等预算统计 |
| 2 | [过程指标与协作质量诊断](unit:agt.multi.eval.process-metrics) | 为什么成/败？消息与 token 花在哪？失败属于规格、协作还是验证？ | 轨迹 schema、里程碑/冗余/角色熵、MAST 三类失败、TRAIL 定位、成本与可靠性维度 | 不展开基准环境、评审细则、等预算基线 |
| 3 | [Agent-as-a-Judge 与自动评审](unit:agt.multi.eval.judging) | 谁来判断产物与中间步骤？评审是否可信、贵不贵？ | 工具访问、四维评分细则、盲评/交换去偏、抽样复核、kappa 与成本 | 不展开基准判据、完整过程指标体系、统计功效 |
| 4 | [成本对齐、对照与统计显著性](unit:agt.multi.eval.cost-stat) | 增益是否超出算力？结果是否稳健、是否污染？ | 每成功成本、边际成本、等预算基线、配对置信区间、样本量、污染与提示敏感性 | 不展开基准设计、过程指标、评审工具实现 |

单元 1 是入口，先建立“什么算完成”；单元 2 在终态标签上增加过程与失败归因；单元 3 把评审从只读文本升级为带工具的智能体，并处理评审本身的偏差与成本；单元 4 把前三个单元的结果放进等预算、多种子与统计检验的框架，回答“是否值得”。建议按 1→2→3→4 阅读，并在读完 4 后回看 1 的基准设计，因为等预算基线与统计功效会改变你对“基准分数”的解释。

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="multi-eval-map-title multi-eval-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="multi-eval-map-title">多 Agent 评估四个单元与闭环</title>
<desc id="multi-eval-map-desc">从左到右依次是协作任务基准与终态评估、过程指标与协作质量诊断、Agent-as-a-Judge 与自动评审、成本对齐与统计显著性；第四单元把成本与统计结论回流到第一单元的基准设计，形成评估闭环。</desc>
<defs><marker id="multi-eval-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="20" width="168" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="42" font-weight="700">1 终态与基准</text>
<text x="14" y="58" font-size="9" fill="#586779">环境 · 工具 · 判据</text>
<text x="14" y="72" font-size="9" fill="#586779">里程碑 · 重置</text>
<rect x="196" y="20" width="168" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="206" y="42" font-weight="700">2 过程与诊断</text>
<text x="206" y="58" font-size="9" fill="#586779">消息 · token · 冗余</text>
<text x="206" y="72" font-size="9" fill="#586779">MAST · TRAIL</text>
<rect x="388" y="20" width="168" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="398" y="42" font-weight="700">3 评审 Agent</text>
<text x="398" y="58" font-size="9" fill="#586779">工具 · 细则 · 证据</text>
<text x="398" y="72" font-size="9" fill="#586779">盲评 · kappa</text>
<rect x="580" y="20" width="176" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="590" y="42" font-weight="700">4 成本与统计</text>
<text x="590" y="58" font-size="9" fill="#586779">等预算 · 每成功成本</text>
<text x="590" y="72" font-size="9" fill="#586779">区间 · 污染 · 敏感性</text>
<path d="M172 53 L194 53" stroke="#586779" stroke-width="1.4" marker-end="url(#multi-eval-map-arr)"/>
<path d="M364 53 L386 53" stroke="#586779" stroke-width="1.4" marker-end="url(#multi-eval-map-arr)"/>
<path d="M556 53 L578 53" stroke="#586779" stroke-width="1.4" marker-end="url(#multi-eval-map-arr)"/>
<path d="M668 88 C668 136, 88 136, 88 90" fill="none" stroke="#b57b22" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#multi-eval-map-arr)"/>
<text x="250" y="154" font-size="10" fill="#586779">成本与统计结论回流：改预算、改基线、改基准任务与报告口径</text>
</g>
</svg>
<figcaption>图 1：四个单元从终态基准出发，经过过程诊断与评审 Agent，进入成本对齐与统计检验，再把结论回流到基准设计与报告口径。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [多 Agent 协作演进主线](story:agt.multi) 中，评估不是最后才出现的“验收环节”，而是贯穿“核心瓶颈—技术突破—当前主流—开放问题”的反馈机制。早期多 Agent 工作（AutoGen、CAMEL、ChatDev、MetaGPT）展示了角色分工与阶段化对话的可行性，但控制流隐式、成本随轮数膨胀，且缺少与单 Agent 的公平比较；这对应主线的“问题背景”与“早期方法”。到了“核心瓶颈”阶段，规模化尝试暴露了 token 开销、错误沿交接链放大、循环与缺少过程指标的问题：没有过程指标，就无法判断收益来自协作还是更多计算。MAST（2025，同行评议，NeurIPS 2025）对 1,600+ 条轨迹的失败分类，正是对这一瓶颈的系统回应。

“技术突破”阶段的评估转向轨迹与可验证结构：MultiAgentBench（2025，同行评议，ACL 2025）把协作/竞争场景、里程碑 KPI 与拓扑/策略比较放进同一基准；TheAgentCompany（2024，同行评议，NeurIPS 2025）用模拟软件公司的 175 个职场任务、模拟同事与检查点评估长程工作；BattleAgentBench（2024，预印本）用七个子阶段和三个难度级别区分单 Agent、双 Agent 与多 Agent 的合作/竞争；Agent-as-a-Judge（2024，同行评议，ICML 2025）让评审智能体用工具检查中间产物与最终代码；TRAIL（2025，预印本）提供 148 条人工标注轨迹，把错误分类与定位变成可测任务。到了“当前主流”，评估开始关注成本对齐与失败分类：HAL（2025，同行评议，ICLR 2026；评测基础设施）把成本、可靠性与日志检查纳入排行榜；Anthropic 与 Cognition 的工程博客从正反两面讨论多 Agent 的 token 成本与上下文一致性；AgentPrune（2024，同行评议，ICLR 2025）则从通信冗余角度展示“更多消息”并不等于“更好协作”。开放问题阶段，等预算/等算力基线、可靠仲裁、评审校准、基准污染与评估器被优化，仍是未解难题。

这条时间线说明：多 Agent 评估的演进不是“换一个更大的 benchmark”，而是从**单一终态分数**走向**终态 + 过程 + 评审 + 成本 + 统计**的组合。每一层都解决前一层留下的归因问题，也引入新的偏差与成本。

## 先修、关联与岗位路线

硬先修是 [Agent 与多轮任务评估](topic:ev.eval.agent)（多步交互、工具调用、终态与轨迹的基本概念）与 [通信开销与错误传播](topic:agt.multi.failure)（token 膨胀、错误传播、循环与可靠性模式）。关联分工：[LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 讲单次裁判的范式、偏差与校准；[多 Agent 框架](topic:agt.multi.frameworks) 讲框架抽象与拓扑；[Agent Harness 评估与可观测性](topic:agt.harness.eval) 讲单 Agent 的终态、可靠性、轨迹、成本与离线回归；本主题只处理“多 Agent 协作带来的额外评估问题”：协作/竞争基准、过程与失败分类、评审 Agent、等预算与统计。多 Agent 通信协议归 [多 Agent 通信与协议](topic:agt.multi.protocols)；任务分配与协商归 [规划、协商与冲突解决](topic:agt.multi.coordination)；安全与涌现风险归 [涌现行为、社会模拟与安全](topic:agt.multi.emergence)。

岗位上是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的“前沿 · 自我改进 Agent”阶段（多 Agent 评估与防过拟合），也是 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）与 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）在“多 Agent 与评估”方向的进阶。它把 [多 Agent 协作演进主线](story:agt.multi) 中的“核心瓶颈”与“开放问题”变成可操作的测量与报告规范。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4 阅读：先用基准五元组与终态判据定义“完成”，再学轨迹 schema、里程碑/冗余/角色熵与 MAST 失败分类，随后进入 Agent-as-a-Judge 的工具、细则、偏差与抽样，最后用等预算基线、每成功成本、配对置信区间、污染与提示敏感性闭合评估。**路线 B（线上诊断）**：终态低但里程碑高 → 查最后集成/验证与失败分类（单元 1、2）；终态高但 token 高 → 查消息冗余、循环与每成功成本（单元 2、4）；评审分数与人工不一致 → 查评审工具、细则、同源/位置偏差与抽样（单元 3）；“多 Agent 更好”但无法复现 → 查等预算基线、种子数、污染与提示变体（单元 4）。**路线 C（研究复现/选型）**：对任何“某系统 60%”的结论，先问任务分布、工具、判定器、运行次数、模型/脚手架版本、token/金额/墙钟、是否等预算、是否多种子、是否污染、提示/角色配置；再决定能否跨论文比较。

可观察成果：① 能为一个多 Agent 任务写出基准五元组、终态判定与里程碑权重，并解释排名为何随权重变化；② 能从一条完整轨迹算出消息/token/冗余/里程碑/失败类别，指出首错步骤与可修复项；③ 能设计 Agent-as-a-Judge 的细则、工具权限、盲评与抽样，报告 kappa、成本与置信区间；④ 能对“多 Agent 优于单 Agent”给出等预算对照、每成功成本、边际成本、配对检验与污染/敏感性检查的完整报告。

## 研究前沿与开放问题

前沿是四组带条件的竞争，证据以**同行评议会议论文（NeurIPS 2025、ACL 2025、ICML 2025、ICLR 2025/2026）**为主，辅以**预印本（TRAIL、BattleAgentBench）**、**工程博客/一手技术报告**与同行评议综述（IJCAI 2024）。**成本感知排行榜与基础设施**：HAL（2025，同行评议，ICLR 2026；评测基础设施）用 21,730 次 rollout、9 模型×9 基准、约 4 万美元与 25 亿 token 日志，把成本、可靠性与日志异常行为纳入评测；它发现提高推理力度在多数运行中降低准确率，并发现 Agent 搜索基准答案等行为。**轨迹诊断与失败分类**：MAST（2025，同行评议，NeurIPS 2025）用 14 模式/3 类别与 1,600+ 条标注轨迹把失败归因到规格、协作与验证；TRAIL（2025，预印本）用 148 条人工标注轨迹与错误分类/定位基准，报告最好模型联合准确率仅 11%。**协作/竞争基准**：MultiAgentBench（2025，同行评议，ACL 2025）用里程碑 KPI 比较拓扑与规划策略；TheAgentCompany（2024，同行评议，NeurIPS 2025）用 175 个职场任务与检查点评估长程完成度；BattleAgentBench（2024，预印本）用七个子阶段区分单 Agent、双 Agent 与多 Agent 的合作/竞争。**等预算与成本争议**：Anthropic 的工程博客报告多 Agent 约 15 倍 token、内部评测提升 90.2%、token 使用量解释 80% 方差；Cognition 的工程博客反对默认多 Agent，强调上下文共享与一致性；AgentPrune（2024，同行评议，ICLR 2025）报告 28.1%–72.8% 的 token 可剪枝。这些结论的模型、基准与配置不同，不能直接横比。

开放问题包括：在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益；如何设计统一的事件 schema、成本口径与等预算报告规范；如何让评审 Agent 的步骤级判断可靠且不被奖励黑客利用；如何测量并校正评审者自偏好/位置偏差；如何对抗基准污染、提示敏感性与“评估器被优化”；以及多 Agent 共谋、欺骗与社会模拟的外部效度如何评估（与 [涌现行为、社会模拟与安全](topic:agt.multi.emergence) 交叉）。这些问题同时涉及方法设计、评估标准与安全治理，当前证据分散且结论相互冲突。

## 单元阅读顺序与检查方式

1. [协作任务基准与终态评估](unit:agt.multi.eval.task-suites)：基准五元组、加权终态—里程碑、排名翻转与 Wilson 区间。
2. [过程指标与协作质量诊断](unit:agt.multi.eval.process-metrics)：轨迹账本、token 二次增长、MAST 失败分类与 TRAIL 首错定位。
3. [Agent-as-a-Judge 与自动评审](unit:agt.multi.eval.judging)：四维细则、硬门控、顺序交换去偏、一致率与 kappa。
4. [成本对齐、对照与统计显著性](unit:agt.multi.eval.cost-stat)：每成功/边际成本、等预算协作溢价、配对标准误与污染/提示敏感性。

检查方式：给定一个基准分数，能否在十分钟内问出任务分布、工具、判定器、运行次数、模型/脚手架、token/金额/墙钟、是否等预算、种子数、污染与提示变体？给定一条失败轨迹，能否标出里程碑、消息/token 账本、冗余率、失败类别与首错位置？给定“多 Agent 高 20 个百分点”，能否算出每成功成本、边际成本与置信区间，并指出还缺哪些基线？完成标准是能独立复算四个单元的手算示例，并把它们组合成一次可复现、可归因、成本对齐的评估报告。
