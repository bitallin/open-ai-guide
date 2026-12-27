# 数学与 AI 基础理论研究员职业指南 · 执行计划

状态：已完成（2026-12-27） · 范围：岗位调研与能力建模、8 阶段学习体系、36 题面试体系、10 个前沿专题、知识缺口补齐、`foundations` 路径升级与站点集成。

## 交付范围

- 目录 `/careers/math-ai-foundations/`：岗位全景、能力模型、知识树、技术演进、先修图、学习路线、能力矩阵、学习成果、面试体系、研究前沿、调研证据共 11 个章节。
- 数据前缀 `mathai-*`，能力 ID `MAI-C01`–`MAI-C48`，路径 `foundations`，进度 uid `career.mathai`。
- 8 个能力领域 → 16 个模块 → 48 项能力；8 个学习阶段；5 条背景路线；15 题诊断；6 个综合剧本。
- 6 类 × 6 题 = 36 道面试题，其中 14 题含显式公式（display KaTeX）、6 道推导全部要求手算/推导。
- 知识缺口回补：3 个新主题/12 个新单元（`fnd.math.game`、`fnd.math.proof`、`fnd.dl.dynamics`），新增 31 条来源，同步 foundations 领域/主题页/单元页/storylines。
- 升级 `foundations` 路径：6 核心阶段、2 进阶组、3 前沿组与 16 条面试重点，覆盖全部 47 个职业主题（含先修闭包）；重算 17 条路径先修。
- 文档：设计文档 33、执行计划、任务清单、调研日志、缺口审计、覆盖清单、QA 日志、最终报告与 README。

## 验收门禁

1. `career:mathai:check` errors 0 / warnings 0；48 项能力全部具备知识、目标、检验、阶段与题号。
2. 依赖图无环且不违反 8 阶段顺序；5 条路线覆盖全部阶段；15 诊断/6 剧本完整。
3. 职业主题 47/47 被 `foundations` 路径或先修闭包覆盖；所有主题已发布。
4. `fnd.math.game`、`fnd.math.proof`、`fnd.dl.dynamics` 通过 foundations 理论严格检查 0 issues、全站知识校验 0 errors/0 warnings，且 12 单元均 ≥6000 非空白字符/含推导/代码/来源/内链要求。
5. `npm run check`、`npm run build`、`npm test`、目录链接/搜索/无障碍与浏览器检查通过。
6. 覆盖清单、QA 日志、最终报告与剩余缺口同步；部署抽查（如执行）记录在 qa-log。
