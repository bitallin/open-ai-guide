# 19 Agent 应用工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [预训练指南设计](18-career-guide.md)

> 在线阅读主线：2026-12-29 起，该岗位指南已重构为 10 篇 / 30 章 / 69 页的完整技术书，见 [Guide 系统设计 34](34-guide-system.md) 与 `src/content/guides/agent-app-engineer/`；本文件描述的参考手册（能力模型、知识树、面试、前沿）继续作为 Reference 层保留。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在 18 号文档的预训练指南之外，新增面向「Agent 应用工程师」的第二份完整指南，并抽取可复用 `career-core.ts` 数据契约。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面。
- 不建设新工程实战、运行代码或 Demo。
- 不按公司 JD 拼接：从 11 个 A 级官方岗位样本、1 个 B 级目录线索、官方技术文档与论文中区分行业通用能力与公司/岗位特定条件。
- 聚焦文本与通用工具型 Agent 应用（交付型为主）；实时语音、具身、模型后训练与底层 Harness/推理基础设施只作边界与选修迁移。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/agent-profile.json` | 岗位定义、职责、边界（`appOwns`）、八步工作流、交付物、指标、趋势、招聘证据与职业方向 |
| `src/data/careers/agent-model.json` | 四级资历标准、7 个能力领域、21 个模块、36 项能力及其知识/目标/检验/面试映射，含 74 条能力依赖（33 硬 / 41 软） |
| `src/data/careers/agent-learning.json` | 七个学习阶段（S0–S6）、五类成果、门禁、五条背景路线、11 题起点诊断、六个综合问题解决剧本 |
| `src/data/careers/agent-evolution.json` | 六个技术演进阶段、四条并行路线与阅读方法 |
| `src/data/careers/agent-frontier.json` | 10 个前沿专题、证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/agent-interview/*.json` | 面试元数据、评分表与 6 类 36 题（含 6 个推导公式、答案、关键点、追问、陷阱、来源） |
| `src/lib/careers-agent.ts` | 基于 `career-core.ts` 的 Agent 指南选择器、校验与导出 |
| `src/lib/career-core.ts` | 各职业指南共享的通用数据契约、校验与查询函数（`createCareerGuide`） |

## 能力模型

- 7 个能力领域 → 21 个模块 → 36 项能力 → 87 个知识主题 / 393 个知识单元。
- 领域：任务与产品建模（5）→ 推理、规划、记忆与上下文（5）→ 工具、协议与系统集成（6）→ 知识、检索与证据（5）→ 评估与质量工程（5）→ 安全、权限与可靠运行（5）→ 权衡、交付与技术判断（5）。
- 四类重要程度：必学 23、重点 11、进阶 1、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2。
- 74 条直接能力依赖，无环且不违反学习阶段顺序；跨领域依赖 39 条，显式列出。
- 每项能力必须有：≥2 个主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 当时为双指南入口（现为九指南入口，见 [20 号文档](20-agent-harness-career-guide.md)、[21 号文档](21-agent-infra-career-guide.md)、[22 号文档](22-data-engineer-career-guide.md)、[23 号文档](23-posttrain-career-guide.md) 、[24 号文档](24-rl-career-guide.md) 与 [25 号文档](25-researcher-career-guide.md)、[26 号文档](26-multimodal-career-guide.md)）；`/careers/agent-app-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-agent.ts` 导出的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta` 与 Agent 专用 `CareerAgentDomainGraph`。职业指南写入 `catalog.json`（概览 uid `career.agent-app`，章节 `career.agent-app.<slug>`）与搜索推荐；阶段门禁以 `data-stage="career.agent-app"` 记录在本机。

`/careers/` 入口建设时展示两份指南（`.career-role-card` = 2）；新增 Harness 指南后为 3 张卡片，测试断言同步更新；`/paths/agent-app/` 增加完整职业指南提示；`/paths/pretraining/` 原有提示保持不变。

## 校验与测试

- `scripts/career-agent-report.mjs`（`npm run career:agent:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖所有阶段且每条覆盖 7 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效等。
- `scripts/career-agent-coverage.mjs` 生成 `docs/careers/agent-app-engineer/coverage.md`。
- `tests/career-agent.test.mjs` 验证数据、构建页面 h1、章节导航、能力卡 36、知识树 7、先修 SVG、题数 36、6 个公式、矩阵 36 行、6 个剧本、3 个诊断 tier、7 个成果、10 个前沿、6 个演进阶段、四指南入口（原双指南）与路径提示。
- `tests/browser.mjs` 增加 Agent 指南桌面/窄屏、搜索/目录、收藏/进度、公式与 axe 可访问性检查；`/careers/` 卡片数断言更新为 2。
- `tests/catalog.test.mjs` 的全局内部链接检查覆盖新页面、锚点与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `agent-app` 路径为 4 阶段 / 34 主题；升级为 6 个核心阶段（任务建模与提示基础、推理与上下文、工具与协议、检索与证据链、评估安全与可靠运行、交付与技术判断）+ 进阶/前沿分组 + 16 面试重点，覆盖全部 87 个职业主题（含先修闭包）。
- 补齐 3 个 `apps` 单元并同步主题页与 `domains/apps.json`：`app.product.architecture.agent-runtime`、`app.product.api.agent-events`、`app.rag.production.feedback`。它们在 `apps` 理论严格审计中均通过，且被对应能力直接映射。
- 不单独造“岗位专属知识正文”：岗位页只讲为何学、学到什么程度、如何验证与组合。

## 设计取舍

- 复用机制：将预训练专用的 `careers.ts` 泛化为 `career-core.ts`，通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化差异；预训练导出与行为保持兼容，Agent 侧只需提供数据与少量配置。
- 能力依赖与主题依赖并存：能力图用于学习路线与阶段排序；主题 `requires` 继续由知识图校验。路径阶段最多 6 个，因此 Agent 指南的 7 个学习阶段（S0–S6）映射到 6 个核心路径阶段 + 进阶/前沿分组。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；强调假设、数量级、证据与退出条件。D 类推导题统一含 KaTeX 公式与手算过程。
- 判断与边界优先：岗位全景用“对方负责 / Agent 应用负责 / 交接物 / 常见混淆”四段式区分 6 个相邻角色，避免把 FDE、Harness 或 Infra 职责混入应用通用模型。
