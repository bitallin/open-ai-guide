---
uid: agt.multi.failure
kind: topic
title: 通信开销与错误传播
description: 从 token 膨胀、错误级联、循环死锁与验证缺失四个角度建立多 Agent 失败与成本的诊断框架，学会用预算、验证门、仲裁与降级设计可靠协作。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多 Agent 系统最常见的两种失望，一种是“账单比预期高一个数量级”，另一种是“看起来每个 Agent 都在工作，最后结果却错了”。这两种失望往往来自同一个结构：多 Agent 把一次模型调用拆成多次调用、多个上下文和多条交接，每一层都带来新的 token 复制、新的误解接口、新的等待关系与新的验证缺口。Anthropic 的工程博客报告，在其内部数据中，单 Agent 约使用聊天交互 4 倍的 token，多 Agent 约使用聊天交互 15 倍；在 BrowseComp 分析中，token 用量本身解释 80% 的性能方差（[Anthropic 多 Agent 研究系统](source:anthropic-multiagent)，工程博客，2025）。MAST 则基于 7 个框架的 1600 余条标注轨迹提出 14 种失败模式、3 类失败，说明大量多 Agent 失败发生在规格、协作与验证，而不只是模型知识不足（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，arXiv 2503.13657，2025）。

本模块要回答的是：**多 Agent 的代价花在哪里、失败从哪里来、为什么停不下来、怎样设计才可靠？** 它不是“多 Agent 优缺点”的泛泛清单，而是一条可操作的诊断链：先把 token 账本算清楚（谁在重读、重述、压缩、剪枝），再看错误如何沿交接接口传播与放大（规格、协作、验证、注入），再看消息持续产生但任务不推进的非终止行为（死锁、活锁、循环委派、责任真空），最后用验证、仲裁、熔断与降级把风险关进笼子，并用等预算单 Agent 基线检验收益。学完本模块，你应能：

1. 按参与者数、轮数、共享历史与固定前缀推导多 Agent 的 token 消耗，判断成本瓶颈在“人多”还是“轮多”，并设计 token/轮次/墙钟硬预算与逐 Agent 账本。
2. 用 MAST 的三类失败标注轨迹，区分规格歧义、协作失调、验证缺口与提示注入传播，定位错误放大节点与责任边界。
3. 识别循环委派、死锁、活锁与责任真空，设计进度检测、看门狗、交接深度上限与负责人记录。
4. 在交接点设置结构化验收与独立验证器，校准误报/漏报，设计仲裁、熔断与降级阶梯，并用等预算单 Agent 基线与错误相关性检验“多 Agent 更优”的说法。

## 知识树：四个单元的分工

表 1 给出四个单元的分工与边界。它们按“成本 → 错误 → 循环 → 治理”排列，前两者回答“为什么贵、为什么错”，后两者回答“为什么停不下来、怎样变可靠”。

| 顺序 | 知识单元 | 回答的问题 | 主要方法/证据 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [通信开销与上下文膨胀](unit:agt.multi.failure.token-cost) | token 花在哪里？为什么轮数增加会接近平方增长？共享工件与摘要压缩省什么、丢什么？ | 读取重数推导、压缩盈亏平衡、AgentPrune、orchestrator-worker 成本 | 不展开消息字段、协议投递与单 Agent 上下文实现 |
| 2 | [错误传播与级联失败](unit:agt.multi.failure.error-propagation) | 上游错误如何沿交接链放大？规格、协作与验证各对应哪类失败？提示注入如何扩散？ | MAST 14 模式 3 类、误差递推、交接遗漏、扇出放大、Prompt Infection | 不展开单 Agent 检查点数学、安全治理与共识理论 |
| 3 | [循环、死锁与活锁](unit:agt.multi.failure.loops) | 为什么消息不断但任务不推进？如何用轮次/墙钟/token/进度窗口/深度上限终止？ | 进度势函数、截断几何分布、委派树、OpenAI Agents SDK 与 AutoGen 终止接口 | 不重复 token 账本、错误分类与恢复实现 |
| 4 | [可靠性模式：验证、仲裁与降级](unit:agt.multi.failure.reliability) | 怎样在交接点验证、仲裁与熔断？验证器与冗余何时失效？等预算基线如何做？ | 交接契约、PPV/NPV 与期望成本、错误相关性投票、熔断阈值、Cognition/Anthropic/Multiagent Debate | 不展开测试框架、共识定理与评测统计细节 |

单元 1 是成本底座：没有账本，就无法判断单元 2 的“错误放大”与单元 3 的“循环”是 token 问题还是控制问题。单元 2 把失败从“最终答案错”拆到“哪一步、哪类、谁负责”；单元 3 处理“过程不推进”的时间维度；单元 4 把前三者的诊断转成设计模式，并强制用等预算基线检查收益。建议按 1→2→3→4 阅读；若线上问题明确，也可按“成本高→1、结果错→2、卡住→3、要落地→4”跳读，但最终应回到单元 4 做整体校验。

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="failure-map-title failure-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="failure-map-title">通信开销与错误传播四个单元</title>
<desc id="failure-map-desc">从左到右是通信开销、错误传播、循环终止与可靠性模式；四者由成本到错误、由循环到治理形成诊断链，底部是预算、进度、验证与等预算基线的共同判据。</desc>
<defs><marker id="failure-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="18" width="160" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="16" y="42" font-weight="700">1 通信开销</text><text x="16" y="59" font-size="9" fill="#586779">读取重数 · 平方增长</text><text x="16" y="72" font-size="9" fill="#586779">预算 · 账本 · 剪枝</text>
<rect x="186" y="18" width="160" height="62" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/><text x="198" y="42" font-weight="700">2 错误传播</text><text x="198" y="59" font-size="9" fill="#586779">MAST · 交接接口</text><text x="198" y="72" font-size="9" fill="#586779">级联 · 扇出 · 注入</text>
<rect x="368" y="18" width="160" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="380" y="42" font-weight="700">3 循环与终止</text><text x="380" y="59" font-size="9" fill="#586779">死锁 · 活锁 · 委派</text><text x="380" y="72" font-size="9" fill="#586779">进度 · 看门狗 · 深度</text>
<rect x="550" y="18" width="166" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="562" y="42" font-weight="700">4 可靠性模式</text><text x="562" y="59" font-size="9" fill="#586779">契约 · 验证 · 仲裁</text><text x="562" y="72" font-size="9" fill="#586779">熔断 · 降级 · 等预算</text>
<rect x="60" y="112" width="600" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/><text x="78" y="129" font-size="10" fill="#586779">共同判据：token/轮次/墙钟硬预算 · 进度与状态检测 · 独立验证 · 错误相关性 · 等预算单 Agent 基线</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#failure-map-arr)">
<path d="M166 49 H184"/><path d="M348 49 H366"/><path d="M530 49 H548"/>
</g>
</svg>
<figcaption>图 1：四个单元从通信成本到错误传播、循环终止与可靠性模式，形成一条从诊断到治理的链路。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [从单 Agent 到多 Agent 协作：分工、协议与可验证性](story:agt.multi) 中，本主题位于“核心瓶颈”阶段，并延伸到“当前主流”与“开放问题”。早期多 Agent 工作（AutoGen、CAMEL、ChatDev、MetaGPT）展示了角色分工与阶段化对话的可行性，但也暴露了控制流隐式、成本随轮数膨胀、系统容易陷入客套循环的问题。规模化之后，三类证据把失败与成本推到台前：

- **成本与冗余。** AgentPrune（[AgentPrune](source:agentprune-2024)，预印本，arXiv 2410.02506，2024）报告多种通信结构相对简单链式结构可增加 2 至 11.8 倍 token，并把“大量消息传递对协作智能没有实质贡献”形式化为通信冗余；通过一次性剪枝，在六个基准上报告 28.1%–72.8% 的 token 减少与 5.6 美元对 43.7 美元的成本对比。Anthropic 的工程博客（[Anthropic 多 Agent 研究系统](source:anthropic-multiagent)，工程博客，2025）报告 orchestrator-worker 的收益与约 15 倍 token 成本，并指出 token 用量解释 80% 的性能方差；Cognition 的工程博客（[Don't Build Multi-Agents](source:cognition-multiagents)，工程博客，2025）则从上下文共享与决策一致性角度提出反方观点。两者共同把“等预算比较”推到多 Agent 工程的核心。
- **失败分类与传播。** MAST（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，arXiv 2503.13657，2025）基于 7 个框架的 1600+ 条标注轨迹提出 14 种模式、3 类失败（系统设计与规格、Agent 间协作失调、任务验证与终止），报告标注一致性 $\kappa=0.88$，并用干预实验说明修正角色规格与增加高层验证可带来 9.4%/15.6% 的提升，但单点修复不够。Prompt Infection（[Prompt Infection](source:prompt-infection-2024)，预印本，arXiv 2410.07283，2024）展示恶意提示可以在互连 Agent 间自我复制，即使 Agent 不公开共享全部通信；LLM Tagging 与现有防护组合才显著缓解。
- **可靠性与冗余的边界。** 多智能体辩论（[Multiagent Debate](source:multiagent-debate)，同行评议，ICML 2024；arXiv 2305.14325）报告多实例多轮辩论可提升数学/策略推理与事实有效性，但实例共享模型先验、错误可能相关，且多轮辩论消耗更多 token；它是否优于等预算的独立采样，需要按任务与配置检验。当前主流工程实践因此倾向于受控编排：主代理拆分可并行子任务、结构化工件与验收标准交接、设置预算/超时/终止条件、用追踪记录每一步，并把验证器、仲裁者与降级路径作为一等组件（参见 [协作拓扑与角色分工](topic:agt.multi.topology) 与 [多 Agent 评估](topic:agt.multi.eval)）。

本主题不重复协议字段、拓扑选型与评测统计；它关注的是这些设计背后的**代价与失效机制**。在“开放问题”阶段，故事线列出“在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益”“如何设计可靠仲裁与过程验证”等问题；本主题的四个单元正是回答这些问题的诊断工具。

## 先修、关联与岗位路线

硬先修是 [多 Agent 通信与协议](topic:agt.multi.protocols)（消息模型、总线/黑板、投递语义）与 [协作拓扑与角色分工](topic:agt.multi.topology)（中心化、层级、去中心化、辩论、群聊/交接）；没有这两者，就无法判断“重复读取”“交接接口”“委派链”在具体系统里长什么样。相关主题是 [失败模式、可靠性与理论边界](topic:agt.found.limits)（单 Agent 的错误累积、循环、上下文退化）与 [多 Agent 评估](topic:agt.multi.eval)（过程指标、成本对齐、统计显著性）。跨领域关联包括 [验证器、测试与反馈](topic:agt.harness.verification)（单 Agent 的验证器与反馈闭环）、[上下文管理、压缩与工件](topic:agt.harness.context)（压缩、工件与缓存）、[持久化、幂等与故障恢复](topic:agt.harness.recovery)（超时/取消后的幂等与对账）、[规划、协商与冲突解决](topic:agt.multi.coordination)（任务分配、承诺与共识）以及 [涌现行为、社会模拟与安全](topic:agt.multi.emergence) 与 [安全、对齐与可解释性](branch:ev.safe)（提示注入、共谋与安全治理）。

岗位路径上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）进阶阶段“多 Agent 编排与故障”的核心内容，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）进阶阶段“多 Agent 平台化”的故障隔离与成本治理基础；对 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）而言，它是从“能搭多 Agent 应用”走向“能运营多 Agent 应用”的必经环节。它也与 [Agent 基础、推理、规划与决策](branch:agt.found) 中的单 Agent 失败模式、[Agent Harness](branch:agt.harness) 中的验证与恢复、[Agent Infrastructure](branch:agt.infra) 中的调度与可观测性直接衔接。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先用 [通信开销与上下文膨胀](unit:agt.multi.failure.token-cost) 建立 token 账本，理解平方增长、共享工件、摘要压缩与 AgentPrune；再用 [错误传播与级联失败](unit:agt.multi.failure.error-propagation) 学会用 MAST 标注轨迹、推导误差递推、计算交接遗漏与扇出放大；接着用 [循环、死锁与活锁](unit:agt.multi.failure.loops) 设计终止协议、进度检测与委派深度上限；最后用 [可靠性模式：验证、仲裁与降级](unit:agt.multi.failure.reliability) 把验证、仲裁、熔断、降级与等预算基线组合成可落地的方案。

**路线 B（线上诊断）**：成本过高 → 先查 [通信开销与上下文膨胀](unit:agt.multi.failure.token-cost) 的逐 Agent 账本、历史重读与固定前缀，再看拓扑是否过度拆分（[协作拓扑与角色分工](topic:agt.multi.topology)）；结果错误 → 查 [错误传播与级联失败](unit:agt.multi.failure.error-propagation) 的 MAST 分类、交接字段与验证缺口，必要时查 [提示注入与安全治理](topic:agt.multi.emergence)；卡住/不结束 → 查 [循环、死锁与活锁](unit:agt.multi.failure.loops) 的进度检测、超时与深度上限；想落地可靠性 → 查 [可靠性模式：验证、仲裁与降级](unit:agt.multi.failure.reliability) 的验证器校准、错误相关性、熔断阈值与等预算基线。

**路线 C（研究复现）**：对任何“多 Agent 提升 X%”的结论追问：单 Agent 基线是否使用相同模型、工具与总 token/调用/墙钟预算？增益来自并行、更多采样、还是信息交换？是否报告方差、多次运行与失败分布？错误是否独立，是否测量了副本间相关性？验证器是否独立、是否校准？任务是否适合多 Agent（可并行、上下文可分区、失败可验证）？对照 MAST 做错误归因，并检查基准是否与训练数据重叠。

完成本模块后，应形成四类可观察能力：① **成本量化**——能在十分钟内写出 token 账本、判断平方项来源、设计硬预算与逐 Agent 归因；② **失败定位**——能用 MAST 标注轨迹、区分上游误解/交接接口/验证缺口/注入传播，并定位放大节点；③ **终止与责任**——能设计轮次/墙钟/token/进度/深度终止条件，记录 owner 与 final_owner，避免无限嵌套与责任真空；④ **可靠性设计**——能设置交接契约、独立验证器、仲裁、熔断与降级，校准误报/漏报，并用等预算基线与错误相关性检验收益。

## 研究前沿与开放问题

本模块的前沿证据类型不同，读时要区分。**失败分类与干预**：MAST（预印本，arXiv 2503.13657，2025）用 7 个框架的 1600+ 条轨迹、150 条人工标注轨迹构建 14 模式 3 类分类法，报告 $\kappa=0.88$，并用 LLM-as-a-Judge 扩展标注；干预实验显示修正角色规格提升 9.4%、增加高层目标验证提升 15.6%，但作者强调单点修复不够。争议在于类别重叠、跨框架可比性，以及“失败分类能否直接转化为设计规则”。**通信冗余与剪枝**：AgentPrune（预印本，arXiv 2410.02506，2024）形式化通信冗余并做时空图一次性剪枝，报告 28.1%–72.8% 的 token 减少与面对两类 Agent 对抗攻击时 3.5%–10.8% 的提升；争议在于剪枝可能误删长尾关键消息、静态剪枝对任务分布变化的鲁棒性，以及对抗防御是否可复现。**提示注入传播**：Prompt Infection（预印本，arXiv 2410.07283，2024）展示 LLM-to-LLM 自我复制，即使不公开共享全部通信；LLM Tagging 与现有防护组合才显著缓解；争议在于真实多 Agent 系统中的传播率、防御覆盖率，以及“可靠性失败”与“安全攻击”的边界。**等预算与冗余可靠性**：Anthropic 与 Cognition 的工程博客（2025，一手经验）分别给出“多 Agent 靠更多 token 取得收益”与“上下文共享/决策一致性使多 Agent 易失败”的正反观点；Multiagent Debate（同行评议，ICML 2024；arXiv 2305.14325）报告多实例辩论的推理与事实性收益，但实例共享模型先验、错误可能相关；HAL（[HAL](source:hal-2025)，预印本，arXiv 2510.11977，2025）尝试把成本与可靠性纳入统一评测。争议在于：等预算下多 Agent 的稳定净增益出现在哪些任务分布；如何测量并降低错误相关性；如何校准验证器与仲裁者；如何设计既有探索性又能保证终止的协议。

开放问题包括：在等 token、等墙钟、等成本三种预算下，多 Agent 相对单 Agent 的增益边界；如何定义跨任务可迁移的通信冗余与进度信号；如何让摘要压缩带有可验证保真度；如何检测分布式 Agent 间的等待环与责任真空；如何校准 LLM 验证器/裁判并避免其成为新的错误传播节点；如何把验证、剪枝、来源标记与安全治理联合设计；以及如何评估循环率、失败分布与降级质量，而不只看最终成功率。这些问题与 [多 Agent 评估](topic:agt.multi.eval) 的成本对齐、[多 Agent 学习与经验迁移](topic:agt.multi.learning) 的经验筛选、[自我进化与开放式学习](topic:agt.multi.evolve) 的评估独立性以及 [涌现行为、社会模拟与安全](topic:agt.multi.emergence) 的监控治理相互交织。

## 单元阅读顺序与检查方式

1. [通信开销与上下文膨胀](unit:agt.multi.failure.token-cost)：写出读取重数与平方公式；手算 4 Agent、10 轮的输入/输出 token、成本占比、摘要压缩盈亏平衡与 120,000 token 下的最大轮数；解释 AgentPrune 与 orchestrator-worker 成本证据的条件。
2. [错误传播与级联失败](unit:agt.multi.failure.error-propagation)：复述 MAST 三类与代表性模式；推导误差递推与稳态；手算 5 阶段端到端成功率、4 次交接至少一次遗漏、扇出放大与提示感染分支近似；用失败分类排出改进优先级。
3. [循环、死锁与活锁](unit:agt.multi.failure.loops)：区分死锁、活锁、循环委派与责任真空；手算看门狗误杀与期望轮数、委派树节点数与预算；对照 OpenAI Agents SDK 与 AutoGen 的终止接口，说明 `max_turns` 与进度检测的边界。
4. [可靠性模式：验证、仲裁与降级](unit:agt.multi.failure.reliability)：设计交接契约；手算验证器 PPV/NPV 与期望成本、错误相关性下的多数投票、熔断阈值；用等预算表检验多 Agent 收益；复述 Multiagent Debate 与 Cognition 反方观点的证据边界。

检查方式：给定参与者数、轮数、消息长度与固定前缀，能否在十分钟内写出 token 账本与预算上限？给定一段失败轨迹，能否用 MAST 标注并指出放大节点与责任边界？给定“消息不断但不结束”，能否用进度势函数、看门狗与深度上限给出终止方案？给定“多 Agent 提升 X%”，能否构造等预算单 Agent 基线、错误相关性检查与验证器校准方案？完成标准是能独立复算四个单元的手算示例，并把结论写成带条件与证据类型的诊断报告。
