# 执行进度 · Agent Harness 工程师职业指南

- 更新时间：2026-12-26
- 当前状态：**全部 12 项任务完成**；数据、知识、页面与自动验收通过。

## 已完成

- T01 仓库与知识盘点：确认数据契约、页面模板与构建/测试门禁。
- T02 岗位调研：19 条 A 级官方岗位证据，提炼 8 个行业通用能力域与公司特定条件。
- T03 能力模型：8 领域 / 23 模块 / 40 能力 / 92 依赖 / 四级资历边界完整。
- T04 学习路线：6 阶段、5 条背景路线、15 题诊断、6 个综合剧本。
- T05 面试体系：6 类 36 题、23,348 字答案、72 追问、147 关键点、151 陷阱、6 个公式。
- T06 技术演进与前沿：E1–E6、4 并行路线、RF1–RF10。
- T07 知识回补：新增 3 个 agents 单元；`agt.harness.loop` 6 单元、`agt.harness.eval` 7 单元；单元上限调整为 3–8 并记录理由。
- T08 路径升级：`agent-harness` 6 核心阶段 + 进阶/前沿 + 16 面试重点；先修闭包重算；63/63 覆盖。
- T09 数据与脚本：`careers-harness.ts`、`career-harness-report.mjs`、`career-harness-coverage.mjs`、`tests/career-harness.test.mjs`、package scripts。
- T10 页面集成：11 页、SVG 图、三指南 hub、路径 callout、catalog、搜索默认推荐、收藏与进度。
- T11 验收：check 0 errors；build 1,388 页；test 46/46；browser passed；axe 0 violations。
- T12 文档：README/PLAN/research-log/gap-audit/qa-log/final-report/coverage、设计文档 20、根 README。

## 当前验证快照

- `npm run career:harness:check`：errors 0 / warnings 0；40 能力、63 主题、289 单元、36 题、5 路线、10 前沿、路径覆盖 63/63。
- `node scripts/theory-report.mjs --domain agents --strict`：196/196 单元，issues 0。
- `node scripts/agents-audit.mjs`：issues 0 / warnings 0。
- `validateKnowledge`：errors 0 / warnings 0；228 主题 / 1,008 单元。
- `npm test`：46/46；`npm run test:browser`：passed。

## 后续维护

见 `docs/careers/agent-harness-engineer/final-report.md` 第 7 节与 `docs/design/20-agent-harness-career-guide.md`。
