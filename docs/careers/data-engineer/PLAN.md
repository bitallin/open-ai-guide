# 大模型数据工程师职业指南 · 执行计划与完成记录

状态：**已完成并通过自动验收**（2026-12-26）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「大模型数据工程师」从一条 4 阶段的岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 范围与原则

- 只聚焦「大模型数据工程师」（面向基座预训练、后训练与多模态的数据生产线：来源与许可、解析、去重、质量、污染、配比、合成、分词打包、管线、标注与治理），不建设新工程实战、可运行代码或 Demo。
- 岗位能力以 27 条 A 级官方招聘原文、官方文档/规范与站内已验收理论内容交叉校验；区分行业通用能力与公司/岗位特定条件。
- 知识正文留在唯一归属的主题/单元页；指南页只做能力建模、路径组织、判断标准与迁移解释，不复制正文。
- 每项能力必须映射真实知识主题，具有可观察学习目标与检验任务。
- 复用既有 `career-core.ts` 数据契约与页面模式，不破坏预训练/Agent 应用/Agent Harness/Agent Infra 指南；五套指南在 `/careers/` 并列。

## 完成清单

1. [x] 盘点仓库结构、已有岗位路径、知识数据与构建/测试门禁（6 领域 / 25 方向 / 228 主题 / 1,011 单元 / 1,525 来源；原 data 路径 4 阶段 / 8 面试重点 / 33 先修）
2. [x] 调研岗位、职责边界与趋势证据（27 条 A 级官方岗位原文，[research-log.md](research-log.md)）
3. [x] 建立 8 领域 / 18 模块 / 41 能力 / 四级资历模型（必学 26 / 重点 13 / 进阶 1 / 选修 1，[coverage.md](coverage.md)）
4. [x] 设计 7 个学习阶段（S0–S6）、5 条背景路线（14–44 周）、五类成果、15 题起点诊断（A5/B7/C3）与 6 个综合剧本
5. [x] 编写 36 道六类面试题（28,491 非空白字符答案、72 追问、185 关键点、144 陷阱、6 个推导公式）
6. [x] 建设职业指南数据、校验脚本（`scripts/career-data-report.mjs`）、覆盖脚本（`scripts/career-data-coverage.mjs`）与测试（`tests/career-data.test.mjs`）
7. [x] 建设 `/careers/data-engineer/` 11 个章节页面、统一导航、`CareerDataDomainGraph` SVG 依赖图、能力矩阵与本机进度勾选；更新 `/careers/` 五指南入口
8. [x] 升级 `data` 岗位路径为 6 个核心阶段（43 主题）+ 3 个进阶组（14 主题）+ 1 个前沿组（3 主题）+ 16 面试重点，重算 17 条路径先修闭包；46/46 职业主题被路径（含先修闭包）覆盖
9. [x] 审查 46 主题覆盖；补齐数据溯源/许可/监管证据链、人工数据运营/标注质控/RL 轨迹、语料处理平台/幂等回填/血统 3 个知识单元（[gap-audit.md](gap-audit.md)）
10. [x] 通过数据校验、62/62 测试、构建 1,416 页、内部链接/锚点、渲染与浏览器/axe 验收（[qa-log.md](qa-log.md)）
11. [x] 完成覆盖清单、验收证据、残余缺口与最终报告（[final-report.md](final-report.md)、[coverage.md](coverage.md)）
12. [x] 更新根 README、设计文档 10/18/21/22 与知识快照 `docs/design/10-knowledge-system.md`
13. [x] 部署到 87 端口并验证关键页面与新增单元返回 200

## 验收门禁（最终结果）

- `npm run career:data:check`：errors 0 / warnings 0；41 能力、46 主题、206 单元、36 题、5 路线、10 前沿、129 依赖（59 硬 / 70 软）、路径覆盖 46/46。
- `node scripts/theory-report.mjs --domain core --strict --write-coverage`：61 主题 / 253 单元，issues 0，总非空白字符 4,138,489。
- `node scripts/theory-report.mjs --domain systems --strict --write-coverage`：31 主题 / 139 单元，issues 0，总非空白字符 2,169,918。
- `node scripts/core-audit.mjs` 与 `node scripts/systems-audit.mjs`：issues 0 / warnings 0。
- `validateKnowledge`：errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,014 单元 / 1,554 来源）。
- `npm run docs:sync -- --check`：通过。
- `npm run check`：150 files；0 errors；0 warnings（27 hints 为既有未使用导入）。
- `npm run build`：成功；1,416 HTML 页；Pagefind 索引 1,416 HTML 文件。
- `npm test`：62/62 通过；`CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`，axe 0 violations。

## 后续维护

见 `docs/careers/data-engineer/final-report.md` 第 7 节与 `docs/design/22-data-engineer-career-guide.md`。
