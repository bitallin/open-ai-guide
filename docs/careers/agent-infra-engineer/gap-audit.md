# 岗位能力—知识覆盖与缺口审计

- 日期：2026-12-26
- 对象：40 项能力（AI-C01…AI-C40）映射到 42 个知识主题、203 个知识单元。
- 结论：40/40 项能力具备 ≥2 个已发布主题支撑；42/42 主题状态为 `published`，均有学习目标与检验任务。发现 3 处“能力有要求、主题存在但单元级支撑不足”的深度缺口，已在 `agents` 领域补齐 3 个知识单元；其余边界项记录理由。`agent-infra` 路径升级为 6 个核心阶段 + 3 个进阶组 + 2 个前沿组 + 16 面试重点，覆盖全部 42 个职业主题（含先修闭包）。

## 1. 自动覆盖结果

| 检查 | 结果 |
| --- | --- |
| 能力映射到 ≥2 个主题 | 40 / 40 |
| 能力有可观察学习目标 | 40 / 40 |
| 能力有检验任务 | 40 / 40 |
| 能力映射到 ≥1 道面试题 | 40 / 40 |
| 能力归入唯一学习阶段 | 40 / 40 |
| 关联主题已发布 | 42 / 42 |
| 路径（含先修闭包）覆盖职业主题 | 42 / 42 |
| 能力依赖/阶段顺序错误 | 0（144 边：85 硬 / 59 软） |
| 悬空主题/来源/题号/阶段引用 | 0 |
| 职业指南规则校验 | errors 0 / warnings 0 |

完整的 40 项能力 → 知识主题 → 阶段 → 检验 → 面试题映射见 [coverage.md](coverage.md)；知识数据全局校验（`validateKnowledge`）为 errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,011 单元 / 1,525 来源）。

## 2. 发现并补齐的缺口

### 缺口 A：托管执行环境与会话/环境/自托管契约缺少独立单元

- **发现**：能力 AI-C01（平台定位与责任边界）、AI-C02（Agent 会话生命周期与 API 契约）、AI-C07（启动性能与主机运行时）、AI-C09（领域执行环境）与 AI-C40（自建/托管判断）要求工程师理解托管平台把 Agent/Environment/Session/Events 作为稳定对象、控制面/数据面可用性、自托管 worker 边界、事件保留/重放与迁移成本；`agt.infra.runtime` 原 5 个单元覆盖隔离原语、容器/microVM、gVisor、加固与快照，但缺少把“会话/环境对象模型 + 自托管数据面 + 事件流”连起来的内容，导致能力只能借外部文档或零散段落理解。
- **处理**：新增单元 `agt.infra.runtime.managed-environments`（《托管执行环境：会话、环境与自托管数据面》，order 6）。正文覆盖：Environment 与 Session 对象模型、Agent 配置/版本化、事件流/游标/工件引用、控制面与数据面分离及端到端可用性、断连降级窗口与本地缓冲、自托管集群容量与拓扑（CPU/内存约束、宿主预留、隔离等级/噪声邻居）、事件保留与重放成本（重放带宽、检查点收益）、暂停/恢复/备份与版本兼容。同步更新 `domains/agents.json`、主题页 `runtime.md`（SVG 扩展为六单元、表行/阅读路线/清单同步）与来源。
- **边界**：不规定某厂商 API 字段，不展开隔离引擎实现（归同主题前 5 单元）、调度公平（归 scaling）、持久执行重放算法（归 persistence）与网络/凭证强制点（归 security/tools）；聚焦平台对象契约、可靠性与自托管责任边界。

### 缺口 B：加权公平、噪声邻居、缓存/CoW 泄露与隔离溢价缺少独立单元

- **发现**：能力 AI-C18（多租户隔离、噪声邻居与侧信道）与 AI-C19（配额、公平调度与准入控制）要求覆盖层级配额/权重/上限/保留/借还/令牌桶/准入、隔离等级、公平性 SLI、噪声邻居 slowdown、缓存哈希碰撞、CoW 泄露与隔离溢价；`agt.infra.scaling` 原 4 个单元分别讲租户模型、扩缩容、会话亲和与容量排队，虽然 tenancy 与 capacity 提到共享/专属池和配额，但缺少把公平与隔离机制、量化指标与成本判断组合起来的单元；`agt.infra.scheduling.quota-rate` 偏限流算法，不覆盖噪声邻居/缓存隔离/隔离等级与溢价。
- **处理**：新增单元 `agt.infra.scaling.fair-isolation`（《公平调度、隔离等级与噪声邻居》，order 5）。正文覆盖：公平域与隔离等级 L0–L4、加权份额 $s_i^*$、保留/上限/借还、令牌桶突发/耗尽、准入与抢占/扩缩关系、噪声邻居 slowdown 与 SLO 风险、缓存哈希碰撞概率（40/64/128 位算例）、CoW/快照页跨租户风险、隔离溢价与单位成功成本、Kueue/KEDA/Kubernetes 原语与论文证据边界。同步更新 `domains/agents.json`、主题页 `scaling.md`（SVG 扩展为五单元、表行/学习目标/清单同步）与来源。
- **边界**：不替代运行时隔离引擎加固（runtime）、不展开队列/租约/fencing 完整协议（scheduling）、不提供厂商定价，不把预印本数值当行业基准。

### 缺口 C：声明式控制面、对账、fencing 与多云端可移植性缺少独立单元

- **发现**：能力 AI-C16（fencing/脑裂防护）在既有 scheduling/fencing 单元已有协议内容，但 AI-C37（灰度、Schema 与回滚）、AI-C38（灾备/事故/演练）与 AI-C40（自建/托管/多云端判断）要求从平台控制面视角理解期望/观测状态对账、generation/conditions、幂等 finalizer、退避抖动与队列积压、租约接管/fencing、控制面/数据面边界与跨云能力边界；`agt.infra.deployment` 原 4 个单元（SLO、发布、灾备、运维）覆盖运维流程，但缺少把声明式控制面机制与可移植性决策组织起来的单元。
- **处理**：新增单元 `agt.infra.deployment.control-plane`（《控制面、声明式对账与多云端可移植性》，order 5）。正文覆盖：期望/观测状态与代际/条件、水平触发对账、幂等 finalizer/乐观并发、指数退避/全抖动、队列积压算例、resync 漂移检测时间、租约 TTL/续租/接管窗口、fencing token 陈旧写拒绝、控制面/数据面故障边界、Kubernetes Operator/Lease/KEDA/Kueue 原语、多云端三层可移植性（API 契约/实现可替换/能力可移植）与升级兼容/多区域可用性算例。同步更新 `domains/agents.json`、主题页 `deployment.md`（SVG 扩展为五单元、表行/学习目标/清单同步）与来源。
- **边界**：不重复调度/配额算法、状态/事件日志存储与金丝雀发布细节；不提供具体云厂商价格或可用性保证；官方文档作为原语证据而非独立性能结论。

### 知识缺口之外主动补齐的岗位路径

- 原 `agent-infra` 路径只覆盖 21 个主题、4 个阶段，远低于 42 个能力主题。升级为 6 个核心阶段（40 主题）+ 3 个进阶组（11 主题）+ 2 个前沿组（6 主题）+ 16 个面试重点（覆盖 21 主题）；`node scripts/recompute-path-prereqs.mjs` 重算 17 条路径先修闭包，`agent-infra` 先修 53 个主题。
- 路径模型校验要求核心阶段 2–6；初稿 7 阶段被拒绝后合并为 6 阶段并调整先修顺序：`fnd.eng.algorithms` 置于 `fnd.eng.os` 之前、`agt.harness.verification` 并入平台契约阶段、`sys.inf.distributed`/`sys.inf.serving` 置于 `sys.inf.reliability` 之前、`agt.harness.realtime` 仅保留在前沿组避免与核心重复。最终 `validateKnowledge` errors 0 / warnings 0。

## 3. 未新增主题的边界项与理由

| 能力/主题 | 为何不新增主题或单元 | 现有承载 |
| --- | --- | --- |
| AI-C04/C05 Linux 隔离与引擎选型 | `agt.infra.runtime` 前 5 单元与 `security.runtime-threat` 已覆盖隔离原语、容器/microVM/gVisor、加固、快照与逃逸边界；缺口在托管契约而非引擎机制 | `agt.infra.runtime.*`、`agt.infra.security.runtime-threat`、`ev.safe.attack` |
| AI-C06/C07 快照/预热/启动性能 | `agt.infra.runtime.snapshot-restore`、`agt.infra.scaling.autoscaling`、`agt.infra.scaling.capacity` 已有形式化与算例；本次在 fair-isolation 中补充隔离溢价/缓存碰撞视角 | `agt.infra.runtime.snapshot-restore`、`agt.infra.scaling.autoscaling`、`agt.infra.scaling.capacity` |
| AI-C19 配额/公平/限流 | 新增 `fair-isolation` 补公平与隔离机制；限流算法/令牌桶/并发控制已在 `agt.infra.scheduling.quota-rate` 与 `capacity` 中 | `agt.infra.scheduling.quota-rate`、`agt.infra.scaling.fair-isolation` |
| AI-C25–C29 身份/凭证/网络/工具/MCP | `agents.json` 中 `security.*`、`tools.*` 与 `harness.protocols`/`permissions` 已有 4–5 个单元；岗位指南页只做能力组合与边界，不复制正文 | `agt.infra.security.*`、`agt.infra.tools.*`、`agt.harness.protocols`、`agt.harness.permissions` |
| AI-C30–C33 威胁/检测/供应链/隐私审计 | `ev.safe.*` 与 `infra.security.*` 已有理论/工程单元；岗位新增内容聚焦运行时平台落地而非新主题 | `ev.safe.attack/defense/control/privacy/governance`、`agt.infra.security.supply-chain` |
| AI-C34–C39 可观测/SLO/发布/灾备/评估 | `infra.observability.*`、`infra.deployment.*`、`harness.eval.*`、`multi.failure` 已有多单元；新增 control-plane 补控制面/对账/可移植性，不再拆主题 | `agt.infra.observability`、`agt.infra.deployment`、`agt.harness.eval` |
| AI-C40 自建/托管/多云端 | 新增 control-plane 单元提供控制面/数据面与可移植性框架；决策方法与 TCO 分布在 `capacity`、`observability.cost`、`deployment` 与面试 SD/FU 题 | `agt.infra.deployment.control-plane`、`agt.infra.scaling.capacity`、`agt.infra.observability.cost` |

## 4. 复核方式

- 每次改动能力/主题映射后执行：`npm run career:infra:check`、`node scripts/career-infra-coverage.mjs`、`node scripts/theory-report.mjs --domain agents --strict --write-coverage`、`node scripts/agents-audit.mjs` 与 `validateKnowledge`（经 `npm run build` 或 Node 导入）。
- 新增单元需同时更新主题页单元表/SVG/阅读路线/清单、`domains/agents.json`、来源引用与 `docs/agents-theory/coverage.md`；本次 3 个单元均达到理论内容标准并通过内容审计 0 issue。
- 新增/调整路径阶段需重跑 `node scripts/recompute-path-prereqs.mjs` 并满足 2–6 核心阶段、先修顺序、去重、frontier/advanced 不重复约束。

## 5. 残余风险

- 3 个新增单元均大量引用 2025–2026 预印本/官方文档与教学算例；其绝对数值（超时/容量/碰撞概率/成本溢价等）依赖配置与负载，不能直接作为跨组织基准，需要组织内实测复核。
- 能力模型主要基于美国头部平台岗位样本，低资源/中小团队与中国/欧洲市场的职责差异未覆盖；后续应按组织样本重审“必学/重点/选修”配比。
- 本审计验证的是“能力—主题—单元—检验—题号”覆盖与理论门禁，不替代外部专家对面试答案与单元论证质量的人工审阅。
