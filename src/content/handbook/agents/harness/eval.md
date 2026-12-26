---
uid: agt.harness.eval
kind: topic
title: Harness 评估与可观测性
description: 从终态成功率、可靠性、轨迹诊断、成本可观测到离线回归，建立 Agent Harness 的任务级评估体系，能比较基准、报告统计口径并设计发布门禁。
reviewed: "2026-12-26"
status: published
---

## 模块问题与学习目标

单轮问答评估问的是“这段回答对不对”，Harness 评估问的是“这个任务有没有办成、是否稳定、花了多少、错在哪、下次会不会再错”。Agent 会调用工具、改变数据库、操作文件与网页、等待人工审批，它的目标通常不是生成一段好文字，而是让外部世界进入期望状态；因此评估的主指标是**终态成功率**，判定必须由独立于模型的判定器完成。但终态成功率只是起点：同样 60% 的平均成功率，可能来自“每个任务都稳定 60%”，也可能来自“一半任务永远成功、另一半几乎总失败”；一个 70% 的系统可能比 65% 的系统贵三倍；一次失败可能在第 4 步读错文件、也可能在第 20 步陷入循环；而一次发布后的成功率下降，可能只是 200 个用例的抽样噪声，也可能是安全策略被悄悄绕过。

本主题沿“终态与基准 → 可靠性 → 轨迹 → 成本与可观测性 → 离线回归”组织五个基础单元，再以“失效归因与受控消融 → Harness 披露与持续基准”两个元评估单元贯穿，把“成功率”放回**任务分布、预算、判定器、成本、轨迹、统计不确定性与可比性**的约束中。学完本主题，你应能：

1. 为任务定义终态断言与判定器，解读 GAIA、τ-bench/τ²-bench、SWE-bench/Pro、WebArena、TheAgentCompany 与 METR 时域的覆盖与局限，识别跨基准不可比。
2. 计算并报告 `pass^k`、跨任务方差、最坏任务、任务时域衰减、每成功成本与置信区间，区分模型能力与 harness 稳定性。
3. 设计 trace/span 记录模型调用、工具执行、子代理与审批，用过程指标与 TRAIL 式错误分类定位失败根因，并把轨迹用于 SFT/RL 时的去重与质量控制。
4. 把线上失败固化为可回放的回归用例，用统计门禁、flaky 管理与去污染基准（如 SWE-rebench）做持续评估。
5. 用结构化轨迹与失败分类定位首错/责任层，设计模型×Harness 的配对/因子消融，估计主效应、交互、预算归一化成本与置信度，不把混杂当因果。
6. 写出最小 Harness 披露清单并审计榜单/评测报告：识别缺失字段、预算不对称、模型—Harness 混杂、污染与不可复现；设计公开榜单、私有留出、内部回归与线上 A/B 的组合及持续基准治理。

## 知识树：七个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [终态成功率与任务基准](unit:agt.harness.eval.terminal-success) | 终态断言如何定义成功？四类基准如何判定？跨基准为何不可比？ | 判定器实现细节；SWE-bench/WebArena 的环境机制 |
| 2 | [可靠性与跨尝试一致性](unit:agt.harness.eval.reliability) | 平均成功率为何不够？`pass^k`、方差、时域与 harness 归因怎么算？ | 判定器设计；token/金额记账 |
| 3 | [轨迹评估与错误定位](unit:agt.harness.eval.trajectory) | trace 要记什么？过程指标与 TRAIL 错误定位？轨迹如何做 SFT/RL？ | 采集、采样与存储；测试生成与反馈修复 |
| 4 | [成本、追踪与可观测性](unit:agt.harness.eval.cost-observability) | 任务成本如何分解？span 模型、采样脱敏、告警？成本与成功率如何并列？ | 平台级基础设施；轨迹错误分析 |
| 5 | [离线回归与持续评估](unit:agt.harness.eval.regression) | 如何把失败固化为回放用例？门禁统计与去污染？Inspect/SWE-rebench 怎么用？ | 补丁测试机制；LLM 裁判偏差与校准 |
| 6 | [模型—Harness 失效归因与受控消融](unit:agt.harness.eval.attribution) | 失败在模型、上下文、工具、编排、基础设施还是评估器？如何用轨迹与 2×2/因子消融归因？ | 统计估计实现；各层机制的修复细节 |
| 7 | [Harness 披露、榜单审计与持续基准](unit:agt.harness.eval.disclosure) | 为什么未披露 Harness/预算的模型分数不可比？榜单如何审计？持续基准如何版本化与去污染？ | 具体任务构建/平台实现；动态评估全部方法 |

单元 1 是入口，定义“成功”与“基准”；单元 2 在单元 1 的终态标签上统计多次尝试的一致性、方差与时域；单元 3 从“成没成”转向“为什么”，建立 trace 字段、过程指标与错误定位；单元 4 把 trace 变成成本、采样、存储与告警；单元 5 把线上失败、统计门禁与去污染基准闭合成持续评估；单元 6 用轨迹与消融把失败归因到模型/上下文/工具/编排/基础设施/评估器，并区分主效应与交互；单元 7 负责评估的“元层”——披露什么、如何审计榜单、如何维持持续/去污染/可比基准。建议先读 1、2，再读 3、4、5，随后读 6 并用 7 检查所有比较的公平性与可复现性。

<figure class="theory-figure">
<svg viewBox="0 0 760 160" role="img" aria-labelledby="eval-map-title eval-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="eval-map-title">Harness 评估与可观测性七个单元</title>
<desc id="eval-map-desc">从左到右依次是终态成功率与任务基准、可靠性与跨尝试一致性、轨迹评估与错误定位、成本追踪与可观测性、离线回归与持续评估；第六个失效归因单元从轨迹定位责任层与交互，第七个披露与持续基准单元审计所有比较的可比性、预算、污染与复现性。</desc>
<defs><marker id="eval-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="22" width="136" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="44" font-weight="700">1 终态成功率</text>
<text x="14" y="60" font-size="9" fill="#586779">终态断言 · 任务基准</text>
<text x="14" y="74" font-size="9" fill="#586779">GAIA · τ-bench · SWE</text>
<rect x="156" y="22" width="136" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="166" y="44" font-weight="700">2 可靠性</text>
<text x="166" y="60" font-size="9" fill="#586779">pass^k · 方差 · 时域</text>
<text x="166" y="74" font-size="9" fill="#586779">预算归一化 · 置信区间</text>
<rect x="308" y="22" width="136" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="318" y="44" font-weight="700">3 轨迹与定位</text>
<text x="318" y="60" font-size="9" fill="#586779">trace · 过程指标</text>
<text x="318" y="74" font-size="9" fill="#586779">TRAIL · 错误定位</text>
<rect x="460" y="22" width="136" height="62" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="470" y="44" font-weight="700">4 成本与观测</text>
<text x="470" y="60" font-size="9" fill="#586779">span · 采样 · 脱敏</text>
<text x="470" y="74" font-size="9" fill="#586779">每成功成本 · 告警</text>
<rect x="612" y="22" width="144" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="622" y="44" font-weight="700">5 离线回归</text>
<text x="622" y="60" font-size="9" fill="#586779">回放 · 门禁 · flaky</text>
<text x="622" y="74" font-size="9" fill="#586779">Inspect · SWE-rebench</text>
<path d="M140 53 L154 53" stroke="#586779" stroke-width="1.4" marker-end="url(#eval-map-arr)"/>
<path d="M292 53 L306 53" stroke="#586779" stroke-width="1.4" marker-end="url(#eval-map-arr)"/>
<path d="M444 53 L458 53" stroke="#586779" stroke-width="1.4" marker-end="url(#eval-map-arr)"/>
<path d="M596 53 L610 53" stroke="#586779" stroke-width="1.4" marker-end="url(#eval-map-arr)"/>
<path d="M684 84 C684 122, 72 122, 72 86" fill="none" stroke="#b57b22" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#eval-map-arr)"/>
<text x="250" y="140" font-size="10" fill="#586779">线上失败与成本信号回流为回归用例与新基准任务</text>
</g>
</svg>
<figcaption>图 1：五个基础单元从终态成功与任务基准出发，经过可靠性、轨迹、成本观测，汇入离线回归与发布门禁；第 6 单元用归因/消融连接轨迹与决策，第 7 单元用披露/持续基准审计整个闭环。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，评估与可观测性出现在“当前主流”阶段：主流 harness 已组合事件循环、工具目录、上下文压缩、审批、检查点与验证器，但评测仍集中于终态成功率，对可靠性、成本与长任务一致性覆盖不足；到了“前沿探索”阶段，轨迹级评估与错误定位（TRAIL）成为新方向；而在“开放问题”阶段，如何衡量 harness 对模型能力的增益与稳定性、如何做预算归一化与跨实现比较，仍是未解问题。

沿时间线看，第一波（2023–2024）把“任务终态”立起来：[GAIA](source:gaia-2023)（同行评议，ICLR 2024）用真实世界多步问题与短答案检验通用助理；[τ-bench](source:taubench-2024)（预印本，2024）让模拟用户参与交互、检查最终数据库状态并提出 `pass^k`；SWE-bench 与 WebArena（同行评议，ICLR 2024）分别用测试与程序化检查判定代码与网页任务；[TheAgentCompany](source:theagentcompany-paper)（预印本，2024）把任务放进模拟职场软件环境。第二波（2024–2025）补可靠性与成本：[METR 时域](source:metr-horizon-2025)（预印本，2025）用 50% 成功率任务时域刻画长任务能力；[HAL](source:hal-2025)（预印本，2025）尝试统一评测基础设施、多次运行与成本口径；《AI Agents That Matter》（预印本，2024）主张成本控制的评测与统计显著性；[τ²-bench](source:tau2-bench-2025)（预印本，2025）把单方控制推进到双控制。第三波（2025–2026）转向过程与归因：[TRAIL](source:trail-2025)（预印本，2025）基于 trace 做错误分类与定位；[SWE-rebench](source:swe-rebench-2025)（同行评议，NeurIPS 2025）用持续采集与去污染对抗基准污染；[排行榜审计](source:harness-leaderboard-audit-2026)（预印本，2026，Agent Evaluation Science Symposium 2026）考察 Terminal-Bench 与 SWE-bench 上的 harness 优势是否 model-specific。演进主线不是“换一个更大的 benchmark”，而是从单一成功率走向“成功率 + 可靠性 + 过程 + 成本 + 回归”的评估体系。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop) 中的循环、状态与终止语义，以及 [验证器、测试与反馈](topic:agt.harness.verification) 中的验证器、测试与反馈闭环。关联分工：[Agent 评测](topic:ev.eval.agent) 是跨领域评测总览（涵盖 τ-bench、WebArena、GAIA 等基准、`pass^k`、轨迹错误传播与 token/工具成本等），[LLM 裁判](topic:ev.eval.judge) 讲裁判偏差与校准，[可观测性](topic:agt.infra.observability) 讲平台级遥测与多租户运维；本主题聚焦 harness 的任务级实现、统计口径与发布门禁（终态、可靠性、轨迹、成本与回归），不重复评测的一般概念。上下文预算与 [上下文预算与内容选择](unit:agt.harness.context.budget) 相关（token 成本与窗口），恢复机制与 [检查点与事件日志](unit:agt.harness.recovery.checkpoint) 相关（轨迹中的状态与回放）；代码任务的测试执行细节归 [SWE-bench 与真实仓库任务](unit:agt.harness.coding.swebench) 与 [补丁生成、测试与评审](unit:agt.harness.coding.patch-test)，网页任务的环境归 [WebArena 与浏览器环境](unit:agt.harness.computer.webarena)。

岗位上是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的“评估、可观测与失效分析”阶段，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的“评估、交付与产品化”阶段；在 [Agent Harness 方向](branch:agt.harness) 中，它是把循环、工具、上下文、权限、恢复、验证串成可发布系统的最后一环。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4→5→6→7 阅读：先用终态断言与基准定义“成功”，再学 `pass^k`、方差、时域与预算归一化，随后进入 trace 字段、过程指标与 TRAIL 错误定位，再把 trace 变成成本、采样、存储与告警，用回放套件/统计门禁/flaky 管理/去污染基准闭合发布流程，然后用第 6 单元做首错/责任层与 2×2 消融，最后用第 7 单元检查披露、预算与榜单可比性。**路线 B（线上诊断）**：成功率下降先查任务构成、判定器与预算（单元 1）与回归套件/门禁（单元 5）；时好时坏查 `pass^k`、方差与用户模拟器（单元 2）；知道失败但不知道原因查 trace 与首错定位（单元 3）；账单或延迟异常查任务账本、span 与审批等待（单元 4）；“以前能做现在不能”查回放用例、环境快照与工具录制（单元 5）。**路线 C（基准选型/研究复现）**：追问任务分布、工具集、预算、判定器、尝试次数、成本口径、污染与时间切分；对任何“某模型 70%”的结论，先问它在什么预算与什么 harness 下取得，并按第 7 单元的披露清单审计。**路线 D（模型/框架升级评审）**：按第 6 单元冻结版本/任务/预算，做模型×Harness 2×2 消融与交互分析；按第 7 单元检查榜单/评测的披露与污染；把“删除过时脚手架”与“保留后果性不变量”分开决策。

可观察成果：① 能为一个任务写出终态断言、不变量与判定器，并说明它与模型自评的区别；② 能对一组多次尝试计算 `pass^1`、`pass^k`、跨任务方差、最坏任务与置信区间，判断“平均分相同”是否可信；③ 能从一条 trace 算出过程指标、定位首错步骤并判断错误类别；④ 能写出任务成本分解、每成功成本与盈亏平衡，并设计采样、脱敏与告警；⑤ 能把线上失败固化为回归用例，用样本量、配对检验、多重比较与 flaky 管理设计发布门禁，并用 SWE-rebench 式新任务做去污染重跑。

## 研究前沿与开放问题

前沿是五组带条件的竞争，证据以预印本为主，也有同行评议与开放标准：

- **双控制与长程任务**：τ²-bench（2025，预印本）让用户也能在环境中执行动作，把评估从 Agent 单方操作推进到共享控制；TheAgentCompany（2024，预印本）与 METR 时域（2025，预印本）把任务拉到跨服务职场与小时级软件任务。争议是任务时域外推、模拟用户方差与跨工作可比性。
- **统一评测与成本口径**：HAL（2025，预印本）尝试统一任务格式、评测协议、多次运行与成本记录；《AI Agents That Matter》（2024，预印本）主张成本控制评测与统计显著性。争议是预算归一化应固定预算比成功率还是固定成功率比成本，以及单一排行榜能否承载不同业务的价值函数。2026 年的 [Harness 披露](source:harness-disclosure-2026)（预印本）与 [Terminal-Bench](source:terminal-bench-2026)、[Benchmarks as Software](source:benchmarks-as-software-2026)（预印本）进一步主张：比较必须公开执行层配置/预算/环境，基准要像软件一样持续运行、版本化与审计。
- **harness 与模型的归因**：排行榜审计（2026，预印本，Agent Evaluation Science Symposium 2026）审计 Terminal-Bench 与 SWE-bench，发现公开榜单记录缺少同一模型跨 harness 的配对比较，无法认证 harness 优势是否 model-specific；其引用的交叉研究显示换 harness/scaffold 可致显著分数波动与排名反转。HAL 与《AI Agents That Matter》从成本与方差两侧支持这一质疑。
- **轨迹与过程评估**：TRAIL（2025，预印本）用带标注的轨迹做错误分类与定位；Agent-as-a-Judge（2024，预印本）用评审 Agent 检查中间步骤与最终产物。争议是首错歧义、标注一致性、评审者偏差与评审成本。
- **持续去污染**：SWE-rebench（2025，同行评议，NeurIPS 2025）用自动采集管线持续生成新任务并去污染；它回应“旧基准饱和与训练数据泄漏导致虚高”的争议，但任务难度分布与环境复现随时间变化，跨时间比较仍需谨慎。

开放问题包括：如何为开放式任务定义可接受终态集合与部分分；如何把预算、重试、`pass^k` 与成本统一成可比较的报告规范；如何在没有跨 harness 配对实验时把榜单差异归因到模型、harness 与预算；如何让轨迹错误分类与自动定位在长轨迹上可靠；如何在采样、脱敏与隐私约束下保留诊断能力；以及如何让持续更新的基准在难度、环境与时间上保持可比。

## 单元阅读顺序与检查方式

1. [终态成功率与任务基准](unit:agt.harness.eval.terminal-success)：能写出任务六元组与终态成功率，说明 GAIA/τ-bench/SWE-bench/WebArena 的判定对象，并用权重与预算例子解释跨基准排名翻转。
2. [可靠性与跨尝试一致性](unit:agt.harness.eval.reliability)：能推导 `pass^k` 的界与跨任务方差，手算 4×8 尝试矩阵，解释 `pass^k` 与 `pass@k` 的区别、时域衰减与配对置信区间。
3. [轨迹评估与错误定位](unit:agt.harness.eval.trajectory)：能列出 trace 字段与关联，计算工具错误率、重试率与无效循环，说明 TRAIL 式定位指标与 SFT/RL 去重过滤流程。
4. [成本、追踪与可观测性](unit:agt.harness.eval.cost-observability)：能分解任务成本、画 span 调用树、按临界路径算墙钟，手算每成功成本、盈亏平衡与采样存储。
5. [离线回归与持续评估](unit:agt.harness.eval.regression)：能把失败转化为回放用例，计算样本量、配对检验、多重比较与 flaky 概率，说明 Inspect 抽象与 SWE-rebench 式去污染重跑。
6. [模型—Harness 失效归因与受控消融](unit:agt.harness.eval.attribution)：能为失败轨迹标注首错/责任层，手算 2×2 主效应、交互与每成功成本，解释观察性混杂并设计归因实验。
7. [Harness 披露、榜单审计与持续基准](unit:agt.harness.eval.disclosure)：能写最小披露清单、审计榜单预算/混杂/污染，手算总分分解与每成功成本，设计公开/私有/内部/线上组合与持续基准。

检查方式：给定一个基准分数，能否在十分钟内问出任务分布、工具集、预算、判定器、尝试次数、成本与污染？给定一条失败 trace，能否标出首错步骤、错误类别、过程指标与可修复项？给定成本与成功率，能否算出每成功成本与盈亏平衡？给定一次变更与 200 个用例，能否说明它最多能检测多大的回归、flaky 率与多重比较会带来什么误报？完成标准是能独立复算七个单元的手算示例，并把它们组合成一次可发布、可归因、可披露的评估。
