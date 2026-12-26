# Agent Infra 工程师职业指南 · 执行计划与完成记录

状态：**已完成并通过自动验收**（2026-12-26）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「Agent Infra 工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 范围与原则

- 只聚焦「Agent Infra 工程师」（多租户 Agent 执行平台：沙箱/工作区、状态/事件/恢复、队列/租约/配额/公平、容量/成本、身份/网络/工具网关、安全治理、SLO/控制面/可移植性），不建设新工程实战、可运行代码或 Demo。
- 岗位能力以 21 条 A 级官方招聘原文、官方技术文档/规范与站内已验收理论内容交叉校验；区分行业通用能力与公司/岗位特定条件。
- 知识正文留在唯一归属的主题/单元页；指南页只做能力建模、路径组织、判断标准与迁移解释，不复制正文。
- 每项能力必须映射真实知识主题，具有可观察学习目标与检验任务。
- 复用既有 `career-core.ts` 数据契约与页面模式，不破坏预训练/Agent 应用/Agent Harness 指南；四套指南在 `/careers/` 并列。

## 完成清单

1. [x] 盘点仓库结构、已有岗位路径、知识数据与构建/测试门禁（6 领域 / 228 主题 / 1,008 单元；原 agent-infra 路径覆盖 21 主题 / 4 阶段；复用 careers 数据模型与页面模式）
2. [x] 调研岗位、职责边界与趋势证据（21 条 A 级官方 JD，[research-log.md](research-log.md)）
3. [x] 建立 8 领域 / 19 模块 / 40 能力 / 四级资历模型（[coverage.md](coverage.md)）
4. [x] 设计 7 个学习阶段、5 条背景路线（40–52 周至 18–26 周）、五类成果与 15 题起点诊断、6 个综合剧本
5. [x] 编写 36 道六类面试题（29,928 非空白字符答案、72 追问、144 关键点、190 陷阱、6 个推导公式）
6. [x] 建设职业指南数据、校验脚本（`scripts/career-infra-report.mjs`）、覆盖脚本与测试（`tests/career-infra.test.mjs`）
7. [x] 建设 `/careers/agent-infra-engineer/` 11 个章节页面、统一导航、SVG 依赖图、能力矩阵与本机进度勾选；更新 `/careers/` 四指南入口
8. [x] 升级 `agent-infra` 岗位路径为 6 个核心阶段 + 3 个进阶组 + 2 个前沿组 + 16 面试重点，重算 17 条路径先修闭包；42/42 职业主题被路径覆盖
9. [x] 审查 42 主题覆盖；补齐托管执行环境、公平调度/隔离等级/噪声邻居、控制面/声明式对账/多云端可移植性 3 个知识单元（[gap-audit.md](gap-audit.md)）
10. [x] 通过数据校验、54/54 测试、构建 1,402 页、内部链接/锚点、渲染与浏览器/axe 验收（[qa-log.md](qa-log.md)）
11. [x] 完成覆盖清单、验收证据、残余缺口与最终报告（[final-report.md](final-report.md)、[coverage.md](coverage.md)）
12. [x] 更新根 README、设计文档 18/19/20/21 与知识快照 `docs/design/10-knowledge-system.md`

## 验收门禁（最终结果）

- `npm run career:infra:check`：errors 0 / warnings 0；40 能力、42 主题、203 单元、36 题、5 路线、10 前沿、144 依赖（85 硬 / 59 软）、路径覆盖 42/42。
- `node scripts/theory-report.mjs --domain agents --strict`：199/199 单元完整，42/42 主题，issues 0；总非空白字符 3,348,555。
- `node scripts/agents-audit.mjs`：issues 0 / warnings 0；duplicates 0；长度 min 9,356 / median 14,407 / max 21,632。
- `validateKnowledge`：errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,011 单元 / 1,525 来源）。
- `npm run docs:sync -- --check`：通过（快照与 228 主题一致）。
- `npm run check`：135 files；0 errors；0 warnings（25 hints 为既有未使用导入）。
- `npm run build`：成功；1,402 HTML 页；Pagefind 索引 1,402 HTML 文件。
- `npm test`：54/54 通过；`npm run test:browser`（Chromium 1148）：`browser checks passed`，axe 0 violations。

## 后续维护

见 `docs/careers/agent-infra-engineer/final-report.md` 第 7 节与 `docs/design/21-agent-infra-career-guide.md`。
