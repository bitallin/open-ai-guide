# 31 对齐与可解释性研究员职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [AI 评估与安全工程师指南设计](30-eval-safety-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在既有十三份指南之后，新增面向「对齐与可解释性研究员」的第十四份完整职业指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `alignment-research` 路径升级为 **6 个核心阶段、3 个进阶组、2 个前沿组与 16 道面试重点**，覆盖 45 个职业主题（路径或先修闭包 45/45 全部覆盖）。

> 命名区分：本指南使用页面目录 `/careers/alignment-researcher/`、数据前缀 `alignment-*`、能力 ID 前缀 `ALR-C`、指南库 `src/lib/careers-alignment.ts`、进度/收藏 uid `career.alignment`、路径 id `alignment-research`；与 AI 评估与安全工程师（发布门禁/测量/红队/安全案例）、后训练工程师（生产训练配方）、大模型算法研究员（广义算法研究）、AI Infra / Agent Harness 等相邻岗位明确区分。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力、推导能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（Anthropic 9、OpenAI 12、Redwood Research 3、Goodfire 3、Scale AI 2、Perplexity 1）与 2016–2026 论文、预印本、官方技术报告交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“在能力持续提升、监督者可能弱于模型、机制证据仍有替代误差/字典覆盖限制的条件下，设计可证伪的对齐/可解释性研究，区分相关性、因果、外推与规范判断，并把证据转成训练/控制/审计/安全案例决策”：对齐理论/规范形式化、偏好学习/奖励过优化、行为塑形/对齐失效、可扩展监督/监控、可解释性基础/探针/因果干预、机制可解释性/SAE/电路/归因图/模型差分、欺骗/评估感知/AI Control、研究方法/统计/复现/伦理治理。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/alignment-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`alignmentOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向（`alignment-research`、`posttraining`、`eval-safety`、`researcher` 等路径映射） |
| `src/data/careers/alignment-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、16 个模块、57 项能力（`ALR-C01`…`ALR-C57`）及知识/目标/检验/面试映射，118 条能力依赖（71 硬 / 47 软） |
| `src/data/careers/alignment-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A/B/C 各 5）、5 条路由规则、6 个综合问题解决剧本（PB1–PB6） |
| `src/data/careers/alignment-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/alignment-frontier.json` | 10 个前沿专题（F1–F10；mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路（6 步） |
| `src/data/careers/alignment-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；14 题含 KaTeX 公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-alignment.ts` | 基于 `career-core.ts` 的指南配置、校验与导出（`base: careers/alignment-researcher/`、`idPattern: /^ALR-C\d{2}$/`、`pathId: alignment-research`、`boundaryOwnKey: alignmentOwns`） |
| `src/components/CareerAlignmentDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/eval.json` + 4 个新单元页 | 补齐 `ev.safe.mech.attribution`、`ev.safe.mech.diffing`、`ev.safe.interp.introspection`、`ev.safe.capability.audit`；同步 3 个主题页、领域数据与 eval 审计/理论覆盖 |
| `src/lib/career-core.ts` | 边界类型扩展可选 `alignmentOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 16 个模块 → 57 项能力（`ALR-C01`…`ALR-C57`）→ 45 个去重知识主题 / 214 个知识单元（补齐后）。
- 领域链：对齐理论、规范与形式化（C01–C07）→ 偏好学习、奖励建模与行为塑形（C08–C15）→ 可扩展监督、验证与监控（C16–C23）→ 可解释性基础：表征、探针与因果干预（C24–C31）→ 机制可解释性：叠加、SAE、电路与规模化（C32–C39）→ 欺骗、评估感知与 AI Control（C40–C47）→ 研究方法、统计与外推（C48–C52）→ 研究伦理、治理与技术判断（C53–C57）。
- 重要程度：必学 34、重点 20、进阶 2（C06、C42）、选修 1（C57）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 118 条直接能力依赖，无环且不违反学习阶段顺序（71 硬 / 47 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。
- 学习阶段：S0 C01–C04/C48–C50；S1 C05–C11；S2 C12–C15/C51–C52；S3 C16–C23；S4 C24–C31；S5 C32–C39；S6 C40–C47；S7 C53–C57。

## 页面结构

`/careers/` 现为**十四指南**入口（新增对齐与可解释性研究员）；`/careers/alignment-researcher/` 有 11 个章节页面：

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

页面由 `src/lib/careers-alignment.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta` 等组件，并使用专用 `CareerAlignmentDomainGraph`。指南写入 `catalog.json`（概览 uid `career.alignment`，章节 `career.alignment.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.alignment"` 记录在本机，收藏 uid 为 `career.alignment`。

`/paths/alignment-research/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十四份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染（沿用既有组件），公式包裹 `.career-inline-math` 横向滚动容器，兼容 320px 窄屏。

## 校验与测试

- `scripts/career-alignment-report.mjs`（`npm run career:alignment:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、45/45 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-alignment-coverage.mjs` 生成 `docs/careers/alignment-researcher/coverage.md`（57 能力 × 45 主题 × 8 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-alignment.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、8 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/14 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 57、知识树 8、先修 SVG、36 题、14 显示公式、矩阵 57 行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、十四指南入口与路径提示。
- `tests/browser.mjs` 增加对齐与可解释性研究员桌面/320px 窄屏、收藏/进度持久化、公式（含展开推导题）、搜索“对齐与可解释性研究员”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 14。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；其他指南测试同步更新共享知识单元总数（posttrain 380、rl 421、researcher 505、eval-safety 300）。

## 知识缺口补齐与路径

- 原 `alignment-research` 路径只有 4 个阶段、24 个核心主题、13 个进阶主题、6 个前沿主题与 8 道面试重点；本次升级为 **6 个核心阶段**（对齐理论/规范/研究基础、偏好学习/行为塑形、可扩展监督/监控、可解释性基础、机制可解释性/归因图/模型差分、欺骗/控制/治理）+ 3 个进阶组 + 2 个前沿组与 16 道面试重点；职业指南 45/45 主题被路径或先修闭包覆盖。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0；knowledge-report：228 主题 / 1,052 单元 / 1,672 来源。
- 补齐 4 个知识单元并同步 `domains/eval.json`、对应主题页与 `docs/eval-theory/coverage.md`：
  1. `ev.safe.mech.attribution`（《归因图与电路追踪》）。
  2. `ev.safe.mech.diffing`（《跨编码器、模型差分与微调归因》）。
  3. `ev.safe.interp.introspection`（《模型内省、自我报告与可验证性》）。
  4. `ev.safe.capability.audit`（《自动化行为审计与开放式探测》）。
- 4 个单元均通过 eval 理论严格检查（present 205/205，topics 34/34，units 167/167，issues 0）与 `eval-audit`（issues 0 / warnings 0）。

## 页面与文档同步

- 根目录 `README.md` 更新为十四份指南、1,052 个知识单元、1,672 条来源；`docs/design/18-career-guide.md` 增加第十四份指南入口。
- `docs/careers/alignment-researcher/` 保留执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录与最终报告；`output/` 下的岗位抓取与校验报告不入库。
- 新增 6 条 2025 来源（归因图方法/生物案例、机制可解释性开放问题、模型内省、Petri 自动审计、隐藏信号传递），`sources` 总数 1,672；`subliminal-learning-2025` 补入 `ev.safe.alignment.misgeneralization` 与主题来源。
