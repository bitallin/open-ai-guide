# 大模型预训练工程师职业指南 · 执行计划与完成记录

状态：**已完成并通过自动验收**（2026-12-25） · 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「大模型预训练工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 范围与原则

- 只聚焦「大模型预训练工程师」，不建设新工程实战、可运行代码或 Demo。
- 岗位能力以公开招聘要求、技术报告与站内已验收理论内容三方交叉校验；区分企业特定要求与行业通用能力。
- 知识正文留在唯一归属的主题/单元页；指南页只做能力建模、路径组织、判断标准与迁移解释，不复制正文。
- 每项能力必须映射真实知识主题，具有可观察学习目标与检验方式。

## 完成清单

1. [x] 盘点仓库结构、已有岗位路径、知识数据与构建/测试门禁（6 领域 / 228 主题 / 1,002 单元；原 pretraining 路径 4 阶段 8 题）
2. [x] 调研方向、岗位与趋势证据，记录来源与等级（[research-log.md](research-log.md)）
3. [x] 建立 7 领域 / 21 模块 / 35 能力 / 四级资历模型（[coverage.md](coverage.md)）
4. [x] 设计 5 条背景路线、7 个学习阶段、五类成果与 11 题起点诊断
5. [x] 编写 36 道六类面试题（20,589 字答案、72 追问、146 关键点、6 公式）
6. [x] 建设职业指南数据、校验脚本（`scripts/career-report.mjs`）与 9 个测试
7. [x] 建设 `/careers/` 与 `/careers/pretraining-engineer/` 12 个页面、导航、SVG 图、能力矩阵与进度勾选
8. [x] 升级 `pretraining` 岗位路径为 6 阶段 / 41 核心主题 / 16 面试重点 / 86 覆盖主题；78/78 职业指南主题被路径（含先修）覆盖
9. [x] 审查 78 主题覆盖；补齐 Muon 与 QK-clip 两处知识深度（[gap-audit.md](gap-audit.md)）
10. [x] 通过数据校验、30/30 测试、构建 1,360 页、内部链接/锚点、渲染与浏览器/axe 验收（[qa-log.md](qa-log.md)）
11. [x] 完成覆盖清单、验收证据、残余缺口与最终报告（[final-report.md](final-report.md)、[coverage.md](coverage.md)）

## 验收门禁（最终结果）

- `node scripts/career-report.mjs --strict --write`：errors 0 / warnings 0。
- `npm test`：30/30 通过。
- `npm run check`：89 files，0 errors。
- `npm run build`：成功，1,360 HTML 页；Pagefind 与 sitemap 正常。
- `npm run test:browser`：passed（桌面、320px、公式、收藏/进度、axe 0 violations）。
- 修改后的 core 理论：`theory-report --domain core --strict` 320/320、issues 0；`core-audit` issues 0。

## 断点续建约定

- 能力/路线/题目完成以 `npm run career:check` 与构建页面断言为准；不以口头进度为准。
- 新增能力必须同步主题映射、目标、检验、阶段与面试题；改动 `paths.json` 后运行 `node scripts/recompute-path-prereqs.mjs`。
- 知识正文修改只落在唯一归属单元；新增 2024+ 前沿需同步 `sources.json`、`frontier` 与单元引用。
- 每季度复盘 `pretraining-frontier.json` 的状态、证据与残余缺口。
