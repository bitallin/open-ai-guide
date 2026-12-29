# 21 Agent Infra 工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [Agent Harness 指南设计](20-agent-harness-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在预训练、Agent 应用与 Agent Harness 三份指南之后，新增面向「Agent Infra 工程师」的第四份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `agent-infra` 路径升级为覆盖全部职业主题的 6 个核心阶段路径。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo。
- 不按公司 JD 拼接：从 21 条 A 级企业官方岗位样本、官方技术文档/规范与 2024–2026 论文/技术报告交叉建模。
- 聚焦多租户 Agent 执行平台的**平台层**：沙箱/工作区/运行时会话、状态/事件/持久恢复、队列/租约/fencing/配额/公平调度、容量/成本、身份/凭证/网络/工具网关、安全/供应链/审计、SLO/灾备/控制面与多云端可移植性。
- 与 Agent Harness 的分工：Harness 负责单任务控制语义（循环、上下文、验证、模式选择、终态判定、轨迹归因）；Infra 负责承载这些语义的多租户运行底座与平台 SLO。与 AI Infra/推理的分工：后者负责 GPU 训练/推理引擎与模型服务内部；Infra 负责 Agent 会话与工具执行生命周期及与推理平台的配额/缓存命名空间/容量接口。
- 样本集中于美国头部模型厂商与 AI 原生/基础设施公司（OpenAI、Anthropic、E2B、Cognition、GitLab、Decagon、Replit），不外推为中国/欧洲全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/infra-profile.json` | 岗位定义、职责、负责/协作/不负责范围、7 个相邻角色边界（`infraOwns`）、8 步工作流、7 类交付物、7 组指标、8 个趋势、21 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/infra-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、19 个模块、40 项能力（AI-C01…AI-C40）及知识/目标/检验/面试映射，144 条能力依赖（85 硬 / 59 软） |
| `src/data/careers/infra-learning.json` | 7 个学习阶段（S0–S6）、五类成果、门禁、5 条背景路线、15 题起点诊断（A/B/C 各 5）、6 个综合问题解决剧本 |
| `src/data/careers/infra-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与 4 类阅读方法 |
| `src/data/careers/infra-frontier.json` | 10 个前沿专题（pilot 6 / mainstream 3 / watch 1），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/infra-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；6 道推导题含 KaTeX 公式） |
| `src/lib/careers-infra.ts` | 基于 `career-core.ts` 的 Infra 指南配置、校验与导出 |
| `src/components/CareerInfraDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/agents.json` + 3 个新单元页 | 补齐 `agt.infra.runtime.managed-environments`、`agt.infra.scaling.fair-isolation`、`agt.infra.deployment.control-plane` |

## 能力模型

- 8 个能力领域 → 19 个模块 → 40 项能力（AI-C01…AI-C40）→ 42 个知识主题 / 203 个知识单元。
- 领域链：平台架构与生命周期契约（C01–C03）→ 沙箱隔离与工作区（C04–C09）→ 状态、持久化与恢复（C10–C14）→ 调度、租约与多租户（C15–C20）→ 弹性容量与成本（C21–C24）→ 身份、网络与工具网关（C25–C29）→ 安全、供应链与治理（C30–C33）→ 可靠性、可观测与演进（C34–C40）。
- 重要程度：必学 25、重点 12、进阶 2、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2；四项级别均有自主性、交付、证据与边界。
- 144 条直接能力依赖，无环且不违反学习阶段顺序（85 硬 / 59 软）；跨领域依赖显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 当时为**四指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra；现为九指南，新增见 [22 号文档](22-data-engineer-career-guide.md)、[23 号文档](23-posttrain-career-guide.md)、[24 号文档](24-rl-career-guide.md) 与 [25 号文档](25-researcher-career-guide.md)、[26 号文档](26-multimodal-career-guide.md)）；`/careers/agent-infra-engineer/` 有 11 个章节页面：

1. 岗位全景（`/`）
2. 能力模型（`competency/`）
3. 知识树（`knowledge-tree/`）
4. 技术演进（`evolution/`）
5. 先修图（`prerequisites/`）
6. 学习路线（`roadmap/`）
7. 能力矩阵（`matrix/`）
8. 学习成果（`outcomes/`）
9. 面试体系（`interview/`）
10. 研究前沿（`frontier/`）
11. 调研证据（`sources/`）

页面由 `src/lib/careers-infra.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用 Infra 专用 `CareerInfraDomainGraph`。指南写入 `catalog.json`（概览 uid `career.agent-infra`，章节 `career.agent-infra.<slug>`）与搜索默认推荐，但不覆盖“Agent Infra 工程师”对岗位路径的导航意图；阶段门禁以 `data-stage="career.agent-infra"` 记录在本机。

`/paths/agent-infra/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第四份指南。

## 校验与测试

- `scripts/career-infra-report.mjs`（`npm run career:infra:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖所有阶段且每条覆盖全部 7 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、42/42 职业主题被路径或先修闭包覆盖。
- `scripts/career-infra-coverage.mjs` 生成 `docs/careers/agent-infra-engineer/coverage.md`。
- `tests/career-infra.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 40、知识树 8、先修 SVG、题数 36、6 个公式、矩阵 40 行、6 个剧本、3 个诊断 tier、7 个成果、10 个前沿、6 个演进阶段、四指南入口与路径提示。
- `tests/browser.mjs` 增加 Infra 指南桌面/320px 窄屏、收藏/进度持久化、公式、axe 可访问性检查；`/careers/` 卡片数断言更新为 4。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `agent-infra` 路径覆盖 21 个主题且仅 4 个阶段；本次升级为 **6 个核心阶段**（platform-contract、sandbox-workspace、state-recovery、scheduling-capacity、identity-security、reliability-evolution；40 个核心主题）+ 3 个进阶组（11 主题）+ 2 个前沿组（6 主题）+ 16 道面试重点（21 个主题），覆盖职业指南全部 42 个主题；先修闭包重算后共 53 个先修主题。
- 为满足知识校验的阶段/先修约束，原 7 个草稿阶段压缩为 6 个有效阶段：将 `fnd.eng.algorithms` 提前到 workspace 阶段之前、将 `agt.harness.verification` 并入平台契约阶段、将 `sys.inf.distributed` 与 `sys.inf.serving` 移到可靠性/调度之前，并把 `agt.harness.realtime` 保留在前沿组而不重复出现在核心阶段；同时移除 frontier 中与 core 重复的 `sys.inf.distributed`。
- 补齐 3 个 `agents` 知识单元并同步 `domains/agents.json`、`runtime.md`/`scaling.md`/`deployment.md` 主题页与 `docs/agents-theory/coverage.md`：
  1. `agt.infra.runtime.managed-environments`（《托管执行环境：会话、环境与自托管数据面》）；
  2. `agt.infra.scaling.fair-isolation`（《公平调度、隔离等级与噪声邻居》）；
  3. `agt.infra.deployment.control-plane`（《控制面、声明式对账与多云端可移植性》）。
- 3 个单元分别补足：托管 Agent 对象契约/事件保留/断连缓冲/自托管容量与隔离、共享池加权公平/令牌桶/缓存哈希碰撞/噪声邻居 slowdown/隔离溢价、声明式对账/幂等 finalizer/退避与队列/租约接管/fencing/多云端可移植性；均按理论内容标准通过 199/199 单元审计与 0 issue 内容审计。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；在 `career-core.ts` 的边界类型新增 `infraOwns` 与 `boundaryOwnKey: 'infraOwns'`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“多租户执行平台”而非框架/厂商清单：把沙箱、状态、调度、身份网关、安全治理、可观测与成本作为一等能力，避免把某 Kubernetes 发行版或某沙箱产品的教程当岗位模型。
- 证据分层：官方 ATS 原文用于职责/边界/流；官方文档/规范（Managed Agents、E2B、Firecracker、gVisor、Kubernetes/Operator/Lease、KEDA、Kueue、MCP、SPIFFE/OAuth 等）用于机制；2024–2026 预印本/论文集用于趋势与开放问题，并在单元中标注证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（容量/分位数、租约/fencing、成本/隔离溢价、快照/预热、重试/队列、SLO/错误预算）。
- 安全/合规与风险接受边界显式：人员/团队模型不替代组织风险签字与合规判断；平台工程师负责给出可测控制与证据。


## 岗位指南（Guide）落地

- 在职业指南（参考手册层）之上，建设面向连续阅读的完整岗位技术书：`/guides/agent-infra-engineer/`，10 篇 / 23 章 / 80 页，贯穿案例为 Beacon 多租户 Agent 执行平台。
- 课程设计与执行计划见 [guide-plan.md](../careers/agent-infra-engineer/guide-plan.md)；覆盖与逐页质量报告见 [guide-coverage.md](../careers/agent-infra-engineer/guide-coverage.md)；验收与四视角审校见 [guide-final-report.md](../careers/agent-infra-engineer/guide-final-report.md)。
- 复用通用 Guide 系统（`src/data/guides/books.json` 清单、`src/content/guides/agent-infra-engineer/*.mdx` 正文、`scripts/guide-report.mjs --role agent-infra-engineer`）；无岗位专属页面或组件硬编码。覆盖 40/40 能力、42/42 职业主题、36/36 面试题、10/10 前沿（按页面 `atoms` 映射）。
