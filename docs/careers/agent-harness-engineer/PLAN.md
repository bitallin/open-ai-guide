# Agent Harness 工程师职业指南 · 执行计划与完成记录

状态：**已完成并通过自动验收**（2026-12-26）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「Agent Harness 工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 范围与原则

- 只聚焦「Agent Harness 工程师」（单任务执行控制层，兼顾与 Agent 应用、Agent Infra、模型后训练、平台产品、安全与领域产品的边界），不建设新工程实战、可运行代码或 Demo。
- 岗位能力以 19 条 A 级官方招聘原文、官方技术文档/规范与站内已验收理论内容交叉校验；区分行业通用能力与公司/岗位特定条件。
- 知识正文留在唯一归属的主题/单元页；指南页只做能力建模、路径组织、判断标准与迁移解释，不复制正文。
- 每项能力必须映射真实知识主题，具有可观察学习目标与检验方式。
- 复用既有 `career-core.ts` 数据契约与页面模式，不破坏预训练/Agent 应用指南；三套指南在 `/careers/` 并列。

## 完成清单

1. [x] 盘点仓库结构、已有岗位路径、知识数据与构建/测试门禁（6 领域 / 228 主题 / 1,008 单元；原 agent-harness 路径 4 阶段；复用 careers 数据模型与页面模式）
2. [x] 调研岗位、职责边界与趋势证据（19 条 A 级官方 JD，[research-log.md](research-log.md)）
3. [x] 建立 8 领域 / 23 模块 / 40 能力 / 四级资历模型（[coverage.md](coverage.md)）
4. [x] 设计 5 条背景路线（零基础、后端/分布式、Agent 应用、Infra/平台/沙箱、模型/研究）、6 个学习阶段、五类成果与 15 题起点诊断、6 个综合剧本
5. [x] 编写 36 道六类面试题（23,348 字答案、72 追问、147 关键点、151 陷阱、6 个推导公式）
6. [x] 建设职业指南数据、校验脚本（`scripts/career-harness-report.mjs`）、覆盖脚本与测试（`tests/career-harness.test.mjs`）
7. [x] 建设 `/careers/agent-harness-engineer/` 11 个章节页面、统一导航、SVG 依赖图、能力矩阵与本机进度勾选；更新 `/careers/` 三指南入口
8. [x] 升级 `agent-harness` 岗位路径为 6 个核心阶段 + 3 个进阶组 + 2 个前沿组 + 16 面试重点，重算先修闭包；63/63 职业指南主题被路径覆盖
9. [x] 审查 63 主题覆盖；补齐 Harness 假设与模型协同、失效归因与受控消融、Harness 披露与持续基准 3 个知识单元（[gap-audit.md](gap-audit.md)）
10. [x] 通过数据校验、46/46 测试、构建 1,388 页、内部链接/锚点、渲染与浏览器/axe 验收（[qa-log.md](qa-log.md)）
11. [x] 完成覆盖清单、验收证据、残余缺口与最终报告（[final-report.md](final-report.md)、[coverage.md](coverage.md)）
12. [x] 更新根 README、设计文档 18/19/20 与知识快照 `docs/design/10-knowledge-system.md`

## 验收门禁（最终结果）

- `npm run career:harness:check`：errors 0 / warnings 0；40 能力、63 主题、289 单元、36 题、5 路线、10 前沿、92 依赖（57 硬 / 35 软）、路径覆盖 63/63。
- `node scripts/theory-report.mjs --domain agents --strict`：196/196 单元完整，issues 0。
- `node scripts/agents-audit.mjs`：issues 0 / warnings 0。
- `validateKnowledge`：errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,008 单元）。
- `npm run check`：120 files，0 errors。
- `npm run build`：成功，1,388 HTML 页；Pagefind 与 sitemap 正常。
- `npm test`：46/46 通过（含 Harness 职业指南 8 个测试与全局内部链接/锚点检查）。
- `npm run test:browser`：passed（桌面、320px、公式、收藏/进度、axe 0 violations）。

## 断点续建约定

- 能力/路线/题目完成以 `npm run career:harness:check` 与构建页面断言为准；不以口头进度为准。
- 新增能力必须同步主题映射、目标、检验、阶段与面试题；改动 `paths.json` 后运行 `node scripts/recompute-path-prereqs.mjs`。
- 知识正文修改只落在唯一归属单元；新增 2024+ 前沿需同步 `sources.json`、`frontier` 与单元引用。
- 主题单元数应保持 3–8（常规 3–5）；超出 5 时在 gap-audit 与设计文档说明理由并同步测试。
- 每季度复盘 `harness-frontier.json` 的状态、证据与残余缺口。
