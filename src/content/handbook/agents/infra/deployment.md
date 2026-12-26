---
uid: agt.infra.deployment
kind: topic
title: 平台部署与运维
description: 从 Agent 平台上线的可靠性目标、渐进式发布、灾备恢复到值班与事故响应，建立 SLI/SLO 错误预算、金丝雀与蓝绿、RPO/RTO 与恢复演练、变更与无责复盘的完整运维框架。
reviewed: "2026-12-26"
status: published
---

## 模块问题与学习目标

让 Agent 平台在真实流量、故障与变更下持续可用，比把它跑起来难得多：生产任务长时运行、跨天等待审批，租户共享队列与沙箱，提示模板、模型快照、工具 schema 或调度器配置的变更都可能改变成功率、延迟与成本，还会遇到区域故障、数据误删、日志损坏、告警噪声、值班失联、版本漂移与控制器脑裂。**部署与运维要回答的是：如何用可度量的可靠性目标约束发布速度，让坏变更可控地放量与回滚，在灾难后恢复可重放状态，并让值班、事故与复盘形成闭环。**

本主题沿“度量 → 发布 → 恢复 → 运营 → 控制面”组织五个单元，依次覆盖 SLI/SLO 与错误预算、金丝雀/蓝绿/expand-contract、RPO/RTO/备份/重放/演练、变更/值班/事故指挥/复盘与 Lease 接管，以及声明式控制面、对账、fencing 与多云端可移植性。学完本主题，你应能：

1. 从用户任务出发定义任务成功率、P95 完成时间与错误预算，区分平台故障、外部工具故障、任务不可解与模型能力失败，并用多窗口燃烧率告警与发布门禁约束发布。
2. 设计滚动、蓝绿、金丝雀与功能开关组合，推导放量样本量与暴露风险，用 expand-contract 处理 schema 演进，并版本化模型/提示/工具 schema 与回滚。
3. 定义 RPO/RTO，设计数据库 PITR、事件日志重放、对象存储工件恢复、降级模式与恢复演练，估算恢复时间与积压排空时间。
4. 编写告警 runbook，组织事故指挥、沟通与记录角色，做无责复盘并验证改进项，制定小步升级节奏，理解控制器与 Lease 接管边界。
5. 解释声明式对账、generation/conditions、幂等 finalizer、指数退避抖动与队列积压；推导租约接管窗口与 fencing token 防陈旧写，评估控制面/数据面边界与多云端可移植性取舍。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [SLI、SLO 与错误预算](unit:agt.infra.deployment.slo) | 什么算成功？如何区分平台、外部工具、不可解与模型能力失败？错误预算如何约束发布？多窗口燃烧率如何推导？ | 不展开金丝雀阶段与 schema 演进；不重复 trace/span 建模与成本计费 |
| 2 | [渐进式发布、灰度与回滚](unit:agt.infra.deployment.rollout) | 滚动、蓝绿、金丝雀与功能开关如何选？需要多少样本？schema 如何 expand-contract？模型/提示/工具如何版本化？ | 不重复 SLI/SLO 定义；不展开备份与灾备恢复 |
| 3 | [灾备、备份与恢复演练](unit:agt.infra.deployment.disaster-recovery) | RPO/RTO 如何映射到备份与复制？PITR 与事件重放如何组合？降级模式与恢复演练怎么做？ | 不展开常规发布与事故指挥；不重复事件模型与幂等键推导 |
| 4 | [变更、值班与事故响应](unit:agt.infra.deployment.operations) | runbook 应包含什么？事故中谁指挥、谁沟通、谁记录？无责复盘如何闭环？版本如何小步升级？Lease 接管边界是什么？ | 不重复灾备恢复流程；不展开 fencing token 的完整推导 |
| 5 | [控制面、声明式对账与多云端可移植性](unit:agt.infra.deployment.control-plane) | 期望/观测状态如何对账？幂等/finalizer/退避/队列如何设计？租约、fencing 与多区域/多云端边界在哪里？ | 不重复具体调度/配额算法、状态/事件日志存储与发布金丝雀细节 |

<figure class="theory-figure">
<svg viewBox="0 0 800 190" role="img" aria-labelledby="deploy-map-title deploy-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="deploy-map-title">平台部署与运维五单元关系</title>
<desc id="deploy-map-desc">五个单元从左到右是 SLI、SLO 与错误预算，渐进式发布与回滚，灾备、备份与恢复，变更、值班与事故响应，控制面、声明式对账与多云端可移植性；错误预算约束发布，发布与事故进入运营，复盘与演练反馈回目标与发布策略；底部共同底座为 trace、事件日志、审计与版本元组。</desc>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="6" y="46" width="146" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="68" font-size="10" font-weight="700">1 SLI、SLO 与预算</text>
<text x="16" y="84" font-size="8.5" fill="#586779">成功率 · P95 · 燃烧率</text>
<rect x="164" y="46" width="146" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="174" y="68" font-size="10" font-weight="700">2 渐进式发布</text>
<text x="174" y="84" font-size="8.5" fill="#586779">金丝雀 · 蓝绿 · schema</text>
<rect x="322" y="46" width="146" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="332" y="68" font-size="10" font-weight="700">3 灾备与备份</text>
<text x="332" y="84" font-size="8.5" fill="#586779">RPO/RTO · PITR · 重放</text>
<rect x="480" y="46" width="146" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="490" y="68" font-size="10" font-weight="700">4 变更与事故</text>
<text x="490" y="84" font-size="8.5" fill="#586779">runbook · 复盘 · Lease</text>
<rect x="638" y="46" width="156" height="66" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="648" y="68" font-size="10" font-weight="700">5 控制面与对账</text>
<text x="648" y="84" font-size="8.5" fill="#586779">租约/fencing · 可移植</text>
<path d="M152 78 H164 M310 78 H322 M468 78 H480 M626 78 H638" fill="none" stroke="#8aa0b3" stroke-width="1.2"/>
<path d="M716 112 L716 146 L79 146 L79 112" fill="none" stroke="#8aa0b3" stroke-width="1.2" stroke-dasharray="4 3"/>
<text x="200" y="164" font-size="8.5" fill="#586779">复盘、错误预算与演练反馈回到目标与发布策略；声明式控制面以对账与 fencing 支撑变更/恢复/运营</text>
<text x="200" y="181" font-size="8.5" fill="#586779">共同底座：trace、事件日志、审计与版本元组</text>
</g>
</svg>
<figcaption>图 1：五个单元构成上线后的持续运维循环；错误预算约束发布，发布与变更进入事故响应，复盘反馈回 SLO；灾备为恢复与降级提供支撑并接受演练验证，声明式控制面把期望状态、对账、租约/fencing 与多云端可移植性纳入同一运行框架。</figcaption>
</figure>

单元 1 是入口：没有统一的任务成功口径与归因规则，发布门禁与灾备演练都无法判断“恢复了没有”。单元 2 消费指标与预算，解决放量、回滚与 schema 兼容；单元 3 与单元 2 在版本固定、事件日志与 schema 上交叉，但关注数据丢失与区域故障后的恢复；单元 4 把前三者接入组织流程，并把复盘发现的告警缺失、回滚失败与演练缺口反馈回去；单元 5 从平台控制面角度解释期望状态如何持续收敛、租约接管与 fencing 如何防脑裂，以及自托管/多云端可移植性的边界。

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，部署与运维出现在“方法分化”与“前沿探索/开放问题”阶段：轻量容器追求密度，microVM/Kata 追求强隔离，集中式调度器与常驻池管理长时任务，按请求创建的无状态沙箱追求弹性，企业也在自建与托管沙箱间选择。各路线在冷启动、成本、运维复杂度与安全证明上各有短板，**部署与运维把这些取舍变成可运营契约**：SLO 定义哪些故障算平台的，发布策略决定坏变更影响多少人，灾备决定数据能丢多少，值班与事故响应决定故障持续多久，声明式控制面与 fencing 决定期望状态在故障/重启/接管后能否真正收敛到一致。

在“核心瓶颈”阶段，平台暴露出共享内核逃逸、并发重复执行、工作区残留、凭证泄露与缺少 SLO/成本可见性；[追踪、审计与成本](topic:agt.infra.observability) 提供可观测底座，[多租户与弹性扩缩容](topic:agt.infra.scaling) 提供容量与租户边界，[状态存储与事件日志](topic:agt.infra.persistence) 提供可重放状态，本主题把这些能力组织成可靠性目标、发布流程、恢复预案与运营节奏。演进方向不是“更多工具”，而是**把可靠性、变更安全、可恢复性与事故响应做成可度量、可演练、可自动验证的平台能力**。

## 先修、关联与岗位路线

硬先修是 [多租户与弹性扩缩容](topic:agt.infra.scaling) 与 [可靠性、容错与多租户](topic:sys.inf.reliability)。相关分工：可观测性归 [追踪、审计与成本](topic:agt.infra.observability)（[分布式追踪与 Agent span 建模](unit:agt.infra.observability.tracing)、[Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)）；评估归 [Harness 评估与可观测性](topic:agt.harness.eval) 与 [离线回归与持续评估](unit:agt.harness.eval.regression)；状态与事件归 [状态存储与事件日志](topic:agt.infra.persistence)（[事件日志与事件溯源](unit:agt.infra.persistence.event-log)、[检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)）；调度与租约归 [队列、租约、并发与配额](topic:agt.infra.scheduling)（[分布式锁、fencing token 与脑裂](unit:agt.infra.scheduling.fencing)）；运行时与安全归 [沙箱、容器与执行环境](topic:agt.infra.runtime) 与 [供应链、密钥与网络隔离](topic:agt.infra.security)。

岗位上是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段“状态、调度、可观测与部署”的关键能力，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）设计失败兜底、发布与成本控制的进阶基础。方向总览见 [Agent Infrastructure](branch:agt.infra)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：SLI/SLO 与归因 → 放量、样本量与 expand-contract → RPO/RTO、PITR、重放与演练 → 变更、值班、事故指挥、复盘与 Lease 接管。**路线 B（线上诊断）**：任务失败 → 查 SLI 口径与归因（单元 1）→ 查最近发布与 schema 变更（单元 2）→ 查降级或恢复流程（单元 3）→ 查值班、runbook、时间线与复盘（单元 4）。**路线 C（设计评审）**：给定任务量、SLO、失败率、备份规模、重放速率与值班规模，写出错误预算与门禁、放量阶段与样本量、RPO/RTO 与演练计划、runbook 与升级节奏，并说明失效条件。

可观察成果：① 能推导并手算 SLI、错误预算、燃烧率、发布门禁与样本量；② 能设计金丝雀/蓝绿/功能开关组合、expand-contract 与模型/提示/工具 schema 的版本化回滚；③ 能计算 RTO 组成、备份存储、重放与降级积压，并设计恢复演练；④ 能编写 runbook、组织事故角色、跟踪复盘验证关闭率，并解释 Lease 接管与陈旧 leader 风险。

## 研究前沿与开放问题

本主题的绑定来源以**官方文档与技术报告**为主（2025–2026），不是同行评议论文；以下前沿应理解为工程模式与公开工具能力的描述，而非普适规律。

- **发布门禁与放量自动化。** [Argo Rollouts 文档](source:argo-rollouts)（官方文档，2026）用 `AnalysisTemplate`/`AnalysisRun` 接入外部指标；[Kubernetes Operator 模式](source:k8s-operator)（官方文档，2026-12-25 访问）说明 CRD 与 reconcile 循环如何维持期望状态。争议在于：Agent 任务成功率受模型能力波动影响，模型失败与基础设施失败如何分开计入错误预算仍无行业共识；自动阈值、样本量与人工审批如何取舍也缺少公开对照证据。
- **事件响应与可重放灾备。** [NIST SP 800-61r3](source:nist-sp-800-61r3)（2025，官方报告/技术报告）给出事件响应与风险管理框架；[Temporal 文档](source:temporal-docs)（2025，官方文档）与 [Restate 文档](source:restate-docs)（2026，官方文档）说明持久执行历史如何成为可重放恢复资产。但恢复后重复副作用的可验证上界、跨区重放一致性、降级与重放演练覆盖仍缺少标准基准。
- **开放问题。** 如何可审计地区分模型能力失败与平台执行失败并处理多步误差放大；如何为长时、异步、跨天审批的任务定义 SLO 窗口与恢复目标；如何把 SLO、审计与灾备要求固化为可自动验证的平台契约；如何衡量发布速度、值班负荷与可靠性的组织权衡。这些问题与 [Agent Infrastructure 演进主线](story:agt.infra) 一致，也与 [Harness 评估与可观测性](topic:agt.harness.eval)、[追踪、审计与成本](topic:agt.infra.observability) 关联。

## 单元阅读顺序与检查方式

1. [SLI、SLO 与错误预算](unit:agt.infra.deployment.slo)：写 good event/valid task、错误预算与燃烧率公式；手算归因与预算消耗；解释多窗口阈值与发布门禁。
2. [渐进式发布、灰度与回滚](unit:agt.infra.deployment.rollout)：比较滚动/蓝绿/金丝雀/功能开关；手算放量暴露与样本量；设计 expand-contract 与版本化回滚。
3. [灾备、备份与恢复演练](unit:agt.infra.deployment.disaster-recovery)：定义 RPO/RTO；手算全量恢复、WAL 与事件重放，用公式估算降级积压；设计恢复演练。
4. [变更、值班与事故响应](unit:agt.infra.deployment.operations)：写 runbook 五要素；手算告警负荷与 Lease 接管窗口；理解单次事故总恢复时间的分解（检测、确认、止血、修复）与复盘验证关闭率。
5. [控制面、声明式对账与多云端可移植性](unit:agt.infra.deployment.control-plane)：手算对账差异、代际/conditions、退避/队列积压、租约接管窗口与 fencing 陈旧写、漂移检测时间；设计幂等控制器与多云端能力边界。

检查方式：给定任务量、SLO、失败率、备份规模、重放速率、Lease 参数与值班规模，能否在十分钟内写出错误预算、样本量、RTO、积压与接管窗口？给定线上故障，能否判断应归入 SLI 口径、发布回滚、灾备恢复还是事故响应？完成标准是能独立复算五个单元的手算示例，并说明失效条件。
