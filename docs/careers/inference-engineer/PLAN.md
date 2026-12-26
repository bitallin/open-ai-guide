# 推理优化工程师职业指南 · 执行计划

状态：**已完成并通过全部验收**（2026-12-26；证据见 [tasks.json](tasks.json)、[qa-log.md](qa-log.md) 与 [final-report.md](final-report.md)）

## 范围

- 建设 `/careers/inference-engineer/` 11 个章节页面与专用 8 领域依赖图。
- 建设递归能力模型：8 领域 → 21 模块 → 55 项能力（IOE-C01–C55）→ 知识主题/单元 → 检验与面试题。
- 建设 7 阶段学习体系、5 条背景路线、15 题起点诊断、6 个综合剧本、四级资历矩阵与五类学习成果。
- 建设 6 类 36 题面试体系（12 题含 KaTeX 公式，6 道推导题全部含公式与手算）。
- 建设 10 个前沿专题、6 阶段演进主线与 4 条并行路线。
- 升级 `inference` 岗位路径（6 个核心阶段 + 4 个进阶组 + 2 个前沿组 + 14 道面试重点），补齐知识缺口并更新先修闭包。
- 不建设新工程实战、可运行代码或 Demo；聚焦理论、分析与专业判断。

## 任务分解（与 tasks.json 一致）

全部 T01–T12 已完成；逐项证据见 `tasks.json`。

| 阶段 | 任务 | 完成标准 |
| --- | --- | --- |
| T01 | 仓库与知识体系盘点 | 确认六领域知识图、既有十份指南复用模式与 `inference` 原路径缺口 |
| T02 | 岗位与趋势调研 | 30 条 A 级官方岗位原文、来源/技术报告交叉证据、行业通用与特定条件区分 |
| T03 | 能力模型 | 55 项能力、四级标准、无环依赖与重要度分布 |
| T04 | 学习体系 | 7 阶段、5 路线、15 题诊断、6 剧本、五类成果与门禁 |
| T05 | 面试体系 | 6 类 × 6 题、12 个公式、答案/要点/追问/陷阱/来源齐全 |
| T06 | 演进与前沿 | 6 阶段、4 路线、10 前沿专题（主流/试点/观察） |
| T07 | 知识缺口补齐 | 2 个新单元通过 systems theory strict 与 systems-audit 0 issues |
| T08 | 路径升级 | `inference` 6 核心阶段 + 4 进阶组 + 2 前沿组 + 14 面试重点；全部职业主题覆盖 |
| T09 | 数据/校验/测试 | `careers-inference.ts`、report/coverage 脚本、`career-inference.test.mjs` |
| T10 | 页面与站点集成 | 11 页面、11 指南 hub、catalog、搜索默认推荐、路径卡提示、收藏/进度 uid `career.inference` |
| T11 | 全量验收 | check、build、node tests、browser/axe、链接/公式/无障碍/窄屏 |
| T12 | 交付文档 | coverage、research-log、gap-audit、qa-log、final-report、README、设计文档 28 |

## 验收门禁

- `npm run career:inference:check`：errors 0 / warnings 0。
- `validateKnowledge`：errors 0 / warnings 0；systems 理论报告 strict issues 0，systems audit 0 issues。
- `npm run check`：0 errors；`npm run build` 成功；`npm test` 全通过。
- 浏览器验收：桌面与 320px 窄屏、章节导航、公式、收藏/进度持久化、搜索与 axe 0 violations。
- 人工核对：岗位页只解释为何学、顺序、深度、验收、组合，不复制知识正文。
