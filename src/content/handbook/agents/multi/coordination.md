---
uid: agt.multi.coordination
kind: topic
title: 规划、协商与冲突解决
description: 从任务分配、承诺与共享计划、冲突检测与裁决，到投票与辩论的共识边界，建立多 Agent 把总目标落到分工并保持全局一致性的协调知识体系。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

多 Agent 系统最常见的误解是“把任务拆开、多找几个 Agent 并行做，就会更快更好”。真实系统里，拆分之后立刻出现一串协调问题：谁来做哪个子任务、依据什么评标？每个 Agent 答应了什么、什么时候交、依赖谁的产物？两个 Agent 同时改同一个文件或抢同一份配额怎么办？当没有唯一真值时，多个 Agent 意见不一致，是投票、辩论还是直接跑验证器？本主题把这些问题组织成一条从“分配”到“承诺”再到“冲突裁决”和“共识边界”的链路，核心张力是**自治性与全局一致性**：给 Agent 越多自治，局部响应越快，但越需要显式机制防止计划漂移、静默覆盖和错误共识；管得越死，全局越可控，但协调开销和延迟越高。

本主题不讨论“多 Agent 一定优于单 Agent”这类结论，而是给出可复算的判据：什么时候值得招标、任务拆多细、承诺怎么写、冲突如何暴露、投票何时有效、验证器何时优先。学完本主题，你应能：

1. 设计或模拟 Contract Net 的公告—投标—中标—回报流程，按能力、成本、历史成功率与负载评标，并处理超时与再招标。
2. 写出含负责人、截止时间、前置条件与验收标准的承诺，用依赖图表达共享计划并计算关键路径，在变化时做局部重协商。
3. 用版本号/内容哈希、租约与 fencing token、仲裁者和人工升级通道处理并发写、资源争用与目标分歧。
4. 根据是否存在可验证答案选择外部验证器、多数投票、排序聚合或辩论后裁判，估算错误相关性、等预算成本与少数意见价值。

## 知识树：四个单元的分工

本主题四个单元按“事前分配 → 事中承诺与计划 → 执行冲突 → 无唯一真值时的汇总”排列，前后有依赖但不重复。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [任务分配：Contract Net 与能力匹配](unit:agt.multi.coordination.task-allocation) | 谁来做？如何评标？失败后如何再招标？ | 不展开承诺记录、依赖图与资源配额协商 |
| 2 | [协商、承诺与共享计划](unit:agt.multi.coordination.negotiation) | 谁在何时交付什么？计划如何表达与局部修复？ | 不重复投标评分；不展开并发写与租约细节 |
| 3 | [冲突检测与解决机制](unit:agt.multi.coordination.conflict-resolution) | 并发写、资源争用、目标分歧如何暴露与裁决？ | 不重复承诺与关键路径；不展开分布式共识算法 |
| 4 | [投票、辩论裁决与共识边界](unit:agt.multi.coordination.consensus) | 无唯一真值时如何汇总意见？何时该用验证器？ | 不重复辩论拓扑与裁判评测基准 |

<figure class="theory-figure">
<svg viewBox="0 0 760 190" role="img" aria-labelledby="coord-map-title coord-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="coord-map-title">规划、协商与冲突解决四单元链路</title>
<desc id="coord-map-desc">从左到右是任务分配、协商与共享计划、冲突检测与解决、投票辩论与共识边界；下方一条回边表示失败或变化触发局部重协商与再招标。</desc>
<defs><marker id="coord-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="20" width="168" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="44" font-weight="700">1 任务分配</text>
<text x="20" y="62" font-size="10" fill="#586779">公告 · 投标 · 授标 · 回报</text>
<text x="20" y="76" font-size="10" fill="#586779">能力匹配 · 超时再招标</text>
<rect x="200" y="20" width="168" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="212" y="44" font-weight="700">2 协商与共享计划</text>
<text x="212" y="62" font-size="10" fill="#586779">承诺 · 依赖 DAG · 关键路径</text>
<text x="212" y="76" font-size="10" fill="#586779">配额协商 · 局部重协商</text>
<rect x="392" y="20" width="168" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="404" y="44" font-weight="700">3 冲突检测与解决</text>
<text x="404" y="62" font-size="10" fill="#586779">版本/哈希 · 租约/fencing</text>
<text x="404" y="76" font-size="10" fill="#586779">仲裁者 · 人工审批</text>
<rect x="584" y="20" width="168" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="596" y="44" font-weight="700">4 投票与共识边界</text>
<text x="596" y="62" font-size="10" fill="#586779">投票 · 排序聚合 · 辩论裁判</text>
<text x="596" y="76" font-size="10" fill="#586779">外部验证器 · 少数意见</text>
<rect x="60" y="132" width="640" height="28" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="78" y="150" font-size="10" fill="#586779">贯穿判据：显式记录承诺 · 让冲突可检测 · 与等预算独立采样/单 Agent 基线比较 · 保留异议与证据</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#coord-map-arr)">
<path d="M176 52 H198"/><path d="M368 52 H390"/><path d="M560 52 H582"/>
<path d="M492 84 V106 H100 V84"/>
<path d="M284 84 V106 H100 V84"/>
</g>
</svg>
<figcaption>图 1：四个单元构成从任务分配、承诺与共享计划到冲突裁决和共识汇总的链路；失败或变化沿下方回边触发局部重协商与再招标。</figcaption>
</figure>

单元 1 是入口，回答“谁来做”；单元 2 把分配结果固化成承诺与依赖图，回答“何时做、依赖什么”；单元 3 处理执行中同时发生的写、资源占用与目标分歧；单元 4 处理无法由计划或验证器直接判定时的意见汇总。建议按 1→2→3→4 阅读；读完单元 3 后可回看单元 2 的局部重协商，因为版本校验与租约正是局部修复的执行保障。

## 在技术演进主线中的位置

在 [Multi-Agent 演进主线](story:agt.multi) 的“理论基础”阶段，本主题的直接思想来源是分布式问题求解与多智能体系统：Contract Net（[Contract Net](source:contract-net-1980)，IEEE Transactions on Computers 1980）提出广播任务、投标、授标与回报的任务分配协议；承诺与共享计划把分布式 AI 中的承诺语义、依赖关系与资源约束引入协作；投票与辩论则用于在无唯一真值时汇总判断。这一阶段的局限是：经典理论假设理性代理、明确效用与近独立错误，而 LLM 往往不满足这些假设——它会高估能力、给出模糊承诺、共享训练偏差。

在“早期方法”阶段，AutoGen、CAMEL、ChatDev、MetaGPT 等把多 Agent 变成可编程范式：角色提示、群聊管理器与阶段化对话让分工与产物交接变得廉价，但控制流隐式、成本随轮数膨胀，协调往往停留在自然语言对话里，缺少显式承诺、依赖图与冲突检查。本主题的四个单元正是对这类“隐式协调”的纠偏：把任务分配写成可评标的流程，把承诺写成结构化记录，把冲突检测放到写入与提交前，把共识与等预算基线对齐。

在“技术突破”阶段，显式协议与可验证结构成为主线：A2A（[A2A 规范](source:a2a-spec)，开放协议规范，2025）为 Agent 间任务委托提供 Agent Card、任务生命周期与流式交互；LangGraph（[LangGraph 文档](source:langgraph-docs)，官方文档，2026，访问于 2026-12-23）把有状态图、检查点与人工介入变成运行时能力；OpenAI Agents SDK（[OpenAI Agents SDK](source:openai-agents-sdk)，官方文档，2025，访问于 2026-12-23）提供 handoffs、guardrails 与 tracing；多智能体辩论（[Multiagent Debate](source:multiagent-debate)，同行评议，ICML 2024）与 MAST 失败分类（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，2025）分别从共识机制与失败归因两侧推动评估。实践随之分化：中心化编排强调可控与可审计，去中心化辩论强调多样性，另一条路线主张先扩展单 Agent，只在可并行或可验证的子任务上引入多 Agent。本主题的立场是条件化的：任务分配、协商、冲突裁决与共识机制各有适用条件，不能把“多 Agent”当作默认答案。

## 先修、关联与岗位路线

硬先修是 [任务分解与规划](topic:agt.found.planning)（总目标如何拆成可执行任务、执行监控与重规划）与 [协作拓扑与角色分工](topic:agt.multi.topology)（中心化、层级、去中心化、辩论等结构）。相关主题包括 [决策理论、不确定性与风险](topic:agt.found.decision)（期望损失、贝叶斯更新与置信度校准）、[通信开销与错误传播](topic:agt.multi.failure)（token 成本、错误级联、循环与死锁）、[多 Agent 评估](topic:agt.multi.eval)（过程指标、成本对齐与统计显著性）、[多 Agent 框架](topic:agt.multi.frameworks)（协调原语如何被框架编码）与 [多 Agent 通信与协议](topic:agt.multi.protocols)（消息模型、A2A/MCP 分工与任务生命周期）。本主题只讲协调机制本身，不重复协议字段、框架选型与失败分类细节。

岗位路径上，本主题进入 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的进阶“多 Agent 协作应用”，以及 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的进阶“多 Agent 编排与故障”。上游关联 [Agent 基础、推理、规划与决策](branch:agt.found) 与 [Agent Harness](branch:agt.harness)；下游的评估与平台化归 [多 Agent 评估](topic:agt.multi.eval) 与 [Agent Infrastructure](branch:agt.infra)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按单元顺序阅读。先写清 Contract Net 的四阶段与评标函数，手算能力匹配、任务粒度与超时重试；再把任务分配结果写成承诺与依赖 DAG，手算关键路径、配额分配与协商轮数上限；接着学习版本/哈希校验、租约与 fencing、仲裁阈值和框架级冲突面；最后学习多数投票、排序聚合、辩论与外部验证器的适用边界，手算 Condorcet 概率、有效样本量、辩论成本与少数意见后验。

**路线 B（线上问题切入）**：任务总在截止时间前没人做 → 查任务分配是否有明确负责人、截止时间与回报，超时后是否再招标（[任务分配：Contract Net 与能力匹配](unit:agt.multi.coordination.task-allocation)）；计划一变就全员重来 → 查承诺是否结构化、依赖图是否显式、是否只做局部重协商（[协商、承诺与共享计划](unit:agt.multi.coordination.negotiation)）；修改偶尔丢失或重复提交 → 查版本/哈希校验、租约与 fencing、handoff 在途操作与检查点恢复（[冲突检测与解决机制](unit:agt.multi.coordination.conflict-resolution)）；投票全票通过但事实错误，或少数正确警告被忽略 → 查错误相关性、等预算基线与外部验证器优先级（[投票、辩论裁决与共识边界](unit:agt.multi.coordination.consensus)）。

**路线 C（研究复现）**：对任何“多 Agent 协调提升 X%”的结论追问：单 Agent 或独立采样基线是否使用相同模型、工具与总 token 预算？任务是否可分解、错误是否独立？承诺、冲突与共识的评估指标是什么？是否报告方差、多次运行与成本？对照 MAST 做失败归因，并检查基准与训练数据是否重叠。

完成本主题学习后，应形成三类可观察能力：① **任务分配与协商**——能实现或模拟合同网流程，按能力、成本、历史成功率与负载评标并处理超时再招标；能记录承诺、用依赖图显式化共享计划并在变化时局部重协商。② **冲突检测与解决**——能用版本号/内容哈希、锁与租约/fencing token 检测并发写与过期持有者，设计仲裁者裁决和人工升级通道，并说明框架共享状态、检查点与 handoff 状态交接的冲突面。③ **共识与投票边界**——能根据是否存在可验证答案选择外部验证器、多数投票、排序聚合或辩论后裁判，估算同源错误相关性对投票收益的影响，并记录少数意见、置信度与理由链。

## 研究前沿与开放问题

本主题的前沿集中在四组带条件的问题，证据类型以预印本综述、同行评议论文与官方文档为主，具体实验数字需回到原文核对配置。

1. **协作机制分类与框架级协调原语。** [Multi-Agent Collaboration Mechanisms: A Survey of LLMs](source:multiagent-collab-survey-2025)（预印本综述，2025）从参与者、协作类型、结构、机制与策略等维度梳理 LLM 协作，并指出无限对话循环与失败处理是可靠性挑战；[Large Language Model based Multi-Agents: A Survey of Progress and Challenges](source:guo-survey)（预印本综述，2024）把多模态、幻觉、集体智能、规模化以及评估与基准列为挑战，并在编排/规模化讨论中涉及角色与任务分配。工程侧，OpenAI Agents SDK 的 handoffs 与 LangGraph 的共享状态/检查点把能力路由、任务交接和冲突检查落成运行时原语，但跨框架的协调开销、承诺兑现率与失败归因仍无统一口径。
2. **任务分配的实证缺口。** 截至调研时（2026-12），已核验来源中尚未找到 LLM 场景下显式拍卖/招投标机制的对照实证；多数框架采用静态路由或 handoff。开放问题是：LLM 投标如何校准、如何在不确定成本估计下做稳健评标、如何检测投标合谋、如何在不破坏已有承诺的前提下动态重分配。
3. **冲突与状态交接的语义合并。** 版本号/哈希、租约与 fencing token 能处理“谁先谁后”和“过期持有者”，但 LLM 生成内容的语义合并（配置、代码、计划是否仍满足验收标准）仍缺通用方法；共享状态键的 reducer、检查点分叉与 handoff 在途操作取消，在框架文档中已有原语，但跨节点、跨组织的一致性仍依赖应用设计。MAST（[Why Do Multi-Agent LLM Systems Fail?](source:why-multi-fail)，预印本，2025）指出大量失败来自规格与系统设计、协作失调、任务验证与终止缺失，而不仅是技术竞态。
4. **辩论与投票的等预算基线及同源错误相关性。** 多智能体辩论（[Multiagent Debate](source:multiagent-debate)，同行评议，ICML 2024）报告事实性与推理提升；本主题用几何衰减示意模型讨论边际收益递减（该论文在其设置下报告更多 Agent 与轮数仍有增益，未给出普遍递减规律）；同模型、同提示、共享上下文会让错误高度相关，冗余不等于独立验证。多数工作未报告与等预算独立采样的对照，也未量化错误相关结构。开放问题包括：如何测量 LLM 群体的 $\rho$、如何校准 LLM 裁判、如何记录并利用少数意见、何时应把可验证问题交给外部验证器而非投票。

其他开放问题：跨组织协商中的身份、授权与责任归属；承诺与预算的在线校准；高风险决策的人工审批粒度；以及“多 Agent 社会”作为协调实验平台时的外部效度与伦理边界。上述问题在 2026 年仍无统一答案，正文条件化呈现证据，不把单一预印本或厂商文档写成定论。

## 单元阅读顺序与检查方式

1. [任务分配：Contract Net 与能力匹配](unit:agt.multi.coordination.task-allocation)：写四阶段与评标函数，手算能力匹配、最优任务粒度与超时重试；解释 handoff 为什么是退化招标。
2. [协商、承诺与共享计划](unit:agt.multi.coordination.negotiation)：写承诺字段与依赖 DAG，手算关键路径、配额分配、协商轮数上限与局部重协商代价。
3. [冲突检测与解决机制](unit:agt.multi.coordination.conflict-resolution)：手算 CAS 冲突概率、租约暂停风险与自动/人工升级阈值；说明共享状态、检查点与 handoff 的冲突面。
4. [投票、辩论裁决与共识边界](unit:agt.multi.coordination.consensus)：手算 Condorcet 正确率、有效样本量、辩论等预算成本、验证器盈亏平衡与少数意见后验。

检查方式：给定一个多 Agent 场景（任务清单、候选 Agent、依赖、配额、并发写、可验证性），能否在十分钟内判断该用哪种分配/协商/冲突/共识机制，写出关键公式并手算至少一个数字？给定“计划总返工”“修改偶尔丢失”“投票全票通过但事实错误”，能否按分配→承诺→冲突→共识的顺序定位根因？完成标准是能独立复算四个单元的手算示例，并说明每个结论的成立条件与失效边界。
