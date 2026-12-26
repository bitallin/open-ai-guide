# Agent 应用工程师职业指南 · 执行计划与完成记录

状态：**已完成并通过自动验收**（2026-12-26） · 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「Agent 应用工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 范围与原则

- 只聚焦「Agent 应用工程师」（应用交付型，兼顾与 FDE/方案型、Harness 型、Infra 型的边界），不建设新工程实战、可运行代码或 Demo。
- 岗位能力以公开招聘要求、官方技术文档/论文与站内已验收理论内容三方交叉校验；区分行业通用能力与公司/岗位特定条件。
- 知识正文留在唯一归属的主题/单元页；指南页只做能力建模、路径组织、判断标准与迁移解释，不复制正文。
- 每项能力必须映射真实知识主题，具有可观察学习目标与检验方式。
- 复用既有 `career-core.ts` 数据契约与页面模式，不破坏预训练指南；两套指南在 `/careers/` 并列。

## 完成清单

1. [x] 盘点仓库结构、已有岗位路径、知识数据与构建/测试门禁（6 领域 / 228 主题 / 1,005 单元；原 agent-app 路径 4 阶段 34 主题；复用 careers 数据模型与页面模式）
2. [x] 调研岗位、职责边界与趋势证据（11 条 A 级官方 JD + 1 条 B 级目录线索，[research-log.md](research-log.md)）
3. [x] 建立 7 领域 / 21 模块 / 36 能力 / 四级资历模型（[coverage.md](coverage.md)）
4. [x] 设计 5 条背景路线（零基础、后端、LLM 应用、算法、方案交付/FDE）、7 个学习阶段、五类成果与 11 题起点诊断、6 个综合剧本
5. [x] 编写 36 道六类面试题（22,923 字答案、72 追问、146 关键点、118 陷阱、6 个推导公式）
6. [x] 建设职业指南数据、校验脚本（`scripts/career-agent-report.mjs`）与测试（`tests/career-agent.test.mjs`）
7. [x] 建设 `/careers/agent-app-engineer/` 11 个章节页面、统一导航、SVG 依赖图、能力矩阵与本机进度勾选；更新 `/careers/` 入口
8. [x] 升级 `agent-app` 岗位路径为 6 个核心阶段 + 进阶/前沿分组 + 16 面试重点，重算先修闭包；87/87 职业指南主题被路径覆盖
9. [x] 审查 87 主题覆盖；补齐 Agent 应用运行时、任务事件流/取消/异步恢复、RAG 线上反馈闭环 3 个知识单元（[gap-audit.md](gap-audit.md)）
10. [x] 通过数据校验、38/38 测试、构建 1,374 页、内部链接/锚点、渲染与浏览器/axe 验收（[qa-log.md](qa-log.md)）
11. [x] 完成覆盖清单、验收证据、残余缺口与最终报告（[final-report.md](final-report.md)、[coverage.md](coverage.md)）
12. [x] 重新构建并部署到 87 端口，验证关键页与新增知识单元返回 200

## 验收门禁（最终结果）

- `npm run career:agent:check`：errors 0 / warnings 0；36 能力、87 主题、396 单元、36 题、5 路线、10 前沿、87/87 路径覆盖。
- `node scripts/career-agent-report.mjs --strict --write`：通过并生成 `output/career-agent-report.json`。
- `npm test`：38/38 通过（含 Agent 职业指南 8 个测试与全局内部链接/锚点检查）。
- `node scripts/theory-report.mjs --domain apps --strict`：113/113 单元完整，issues 0。
- `node scripts/apps-audit.mjs`：issues 0 / warnings 0。
- `npm run check`：104 files，0 errors。
- `npm run build`：成功，1,374 HTML 页；Pagefind 与 sitemap 正常。
- `npm run test:browser`：passed（桌面、320px、公式、收藏/进度、axe 0 violations）。

## 断点续建约定

- 能力/路线/题目完成以 `npm run career:agent:check` 与构建页面断言为准；不以口头进度为准。
- 新增能力必须同步主题映射、目标、检验、阶段与面试题；改动 `paths.json` 后运行 `node scripts/recompute-path-prereqs.mjs`。
- 知识正文修改只落在唯一归属单元；新增 2024+ 前沿需同步 `sources.json`、`frontier` 与单元引用。
- 每季度复盘 `agent-frontier.json` 的状态、证据与残余缺口。
