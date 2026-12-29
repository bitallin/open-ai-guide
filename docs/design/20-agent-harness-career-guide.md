# 20 Agent Harness 工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [预训练指南设计](18-career-guide.md) · [Agent 应用指南设计](19-agent-app-career-guide.md)

> 在线阅读主线：2026-12-28 起，该岗位指南已重构为 10 篇 / 27 章 / 73 页的完整技术书，见 [Guide 系统设计 34](34-guide-system.md) 与 `src/content/guides/agent-harness-engineer/`；本文件描述的参考手册（能力模型、知识树、面试、前沿）继续作为 Reference 层保留。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在 18 号预训练指南与 19 号 Agent 应用指南之后，新增面向「Agent Harness 工程师」的第三份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `agent-harness` 路径升级为 6 个核心阶段的完整岗位路径。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo。
- 不按公司 JD 拼接：从 19 个 A 级企业官方岗位样本、官方技术文档/规范与 2024–2026 论文中区分行业通用能力与公司/岗位特定条件。
- 聚焦“模型之外、任务之内”的单任务执行控制层；集群/多租户平台、云沙箱引擎实现、基座训练与推理内核只作边界与选修；实时语音、Computer-Use 与研究发现是领域方向/选修，不设为全员统一深度。
- 样本仅覆盖美国头部模型厂商与 AI 原生/平台公司（OpenAI、Anthropic、GitLab、Perplexity、Decagon、Harvey、Replit、Ramp），不外推为中国/欧洲全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/harness-profile.json` | 岗位定义、职责、边界（`harnessOwns`）、八步工作流、交付物、指标、8 个趋势、6 个职业方向与 19 条 A 级招聘证据 |
| `src/data/careers/harness-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、23 个模块、40 项能力及其知识/目标/检验/面试映射，含 92 条能力依赖（57 硬 / 35 软） |
| `src/data/careers/harness-learning.json` | 六个学习阶段（S0–S5）、五类成果、门禁、五条背景路线、15 题起点诊断、六个综合问题解决剧本 |
| `src/data/careers/harness-evolution.json` | 六个技术演进阶段（E1–E6）、四条并行路线与四类阅读方法 |
| `src/data/careers/harness-frontier.json` | 10 个前沿专题、证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/harness-interview/*.json` | 面试元数据、评分表与 6 类 36 题（含 6 个推导公式、答案、关键点、追问、陷阱、来源） |
| `src/lib/careers-harness.ts` | 基于 `career-core.ts` 的 Harness 指南配置、校验与导出 |
| `src/components/CareerHarnessDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |

## 能力模型

- 8 个能力领域 → 23 个模块 → 40 项能力（AH-C01…AH-C40）→ 63 个知识主题 / 289 个知识单元。
- 领域链：架构与任务契约（5）→ 工具执行与协议（5）→ 上下文、记忆与工作区（4）→ 安全、权限与沙箱（5）→ 持久化、恢复与验证（6）→ 评估、归因与可观测（5）→ 编排与领域 Harness（5）→ 性能、演进与技术判断（5）。
- 重要程度：必学 24、重点 13、进阶 2、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2；四项级别均有自主性、交付、证据与边界。
- 92 条直接能力依赖，无环且不违反学习阶段顺序（57 硬 / 35 软）；跨领域依赖显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 当时为三指南入口（现为九指南入口，见 [21 号文档](21-agent-infra-career-guide.md)、[22 号文档](22-data-engineer-career-guide.md)、[23 号文档](23-posttrain-career-guide.md) 、[24 号文档](24-rl-career-guide.md) 与 [25 号文档](25-researcher-career-guide.md)、[26 号文档](26-multimodal-career-guide.md)）；`/careers/agent-harness-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-harness.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta`，使用 Harness 专用 `CareerHarnessDomainGraph`。职业指南写入 `catalog.json`（概览 uid `career.agent-harness`，章节 `career.agent-harness.<slug>`）与搜索默认推荐，但不覆盖“Agent Harness 工程师”对岗位路径的导航意图；阶段门禁以 `data-stage="career.agent-harness"` 记录在本机。

`/paths/agent-harness/` 增加完整职业指南提示；`/paths/pretraining/` 与 `/paths/agent-app/` 原有提示保持不变。

## 校验与测试

- `scripts/career-harness-report.mjs`（`npm run career:harness:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖所有阶段且每条覆盖 6 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效等。
- `scripts/career-harness-coverage.mjs` 生成 `docs/careers/agent-harness-engineer/coverage.md`。
- `tests/career-harness.test.mjs` 验证数据、构建页面 h1、章节导航、能力卡 40、知识树 8、先修 SVG、题数 36、6 个公式、矩阵 40 行、6 个剧本、3 个诊断 tier、6 个成果、10 个前沿、6 个演进阶段、四指南入口与路径提示。
- `tests/browser.mjs` 增加 Harness 指南桌面/窄屏、收藏/进度、公式与 axe 可访问性检查；`/careers/` 卡片数断言更新为 3。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `agent-harness` 路径为 4 个核心阶段；升级为 6 个核心阶段（loop-tools-protocol、context-security、recovery-verification、evaluation-attribution、domains-orchestration、judgment-evolution）+ 3 个进阶组 + 2 个前沿组 + 16 道面试重点，覆盖职业指南全部 63 个主题（含先修闭包；共覆盖 78 个路径内主题）。
- 补齐 3 个 `agents` 知识单元并同步 `domains/agents.json`、主题页 `loop.md`/`eval.md` 与 `docs/agents-theory/coverage.md`：
  1. `agt.harness.loop.co-design`（Harness 假设与模型协同）；
  2. `agt.harness.eval.attribution`（模型—Harness 失效归因与受控消融）；
  3. `agt.harness.eval.disclosure`（Harness 披露、榜单审计与持续基准）。
- 单元上限调整：知识校验原先要求每主题 3–5 个单元；Harness 的三个深度单元与既有主题高度耦合，拆成新主题会人为割裂控制语义与评估证据，因此将上限放宽到 8（常规仍 3–5），`agt.harness.loop` 为 6 单元、`agt.harness.eval` 为 7 单元，并同步 `docs/design/11-theory-content-standard.md` 与 `tests/knowledge.test.mjs`。`agents` 领域当时为 42 主题 / 196 单元；Agent Infra 指南回补 3 单元后现为 42 主题 / 199 单元，理论审计与内容审计 0 issues。

## 设计取舍

- 复用机制：不新增通用框架，`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；边界字段使用 `harnessOwns`，与 Agent 应用指南的 `appOwns` 不冲突。
- 领域建模围绕“执行控制层”而非“框架清单”：把工具、上下文、安全、恢复、评估作为一等能力领域，避免把某个 LangGraph/Agent SDK 教程当岗位模型。
- 模型—Harness 协同作为独立前沿与能力：要求工程师显式记录 Harness 对模型能力的假设，在模型升级后做消融归因与简化，而非只维护固定脚手架。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；D 类推导题含 KaTeX 公式、手算过程与边界条件（如 pass^k、预算触发、恢复窗口、容量/成本、归因实验与统计检验）。
- 判断与边界优先：岗位全景用“对方负责 / Harness 负责 / 交接物 / 常见混淆”四段式区分应用、Infra、模型研究、平台产品、安全与领域产品 6 个相邻角色。
