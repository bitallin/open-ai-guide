# 18 岗位职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南页面](../../src/pages/careers/index.astro)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。首个完整指南面向「大模型预训练工程师」，后续岗位可复用同一模型；第二份「Agent 应用工程师」指南见 [19 号文档](19-agent-app-career-guide.md)，第三份「Agent Harness 工程师」指南见 [20 号文档](20-agent-harness-career-guide.md)，第四份「Agent Infra 工程师」指南见 [21 号文档](21-agent-infra-career-guide.md)，第五份「大模型数据工程师」指南见 [22 号文档](22-data-engineer-career-guide.md)，第六份「大模型后训练工程师」指南见 [23 号文档](23-posttrain-career-guide.md)，第七份「强化学习工程师」指南见 [24 号文档](24-rl-career-guide.md)，第八份「大模型算法研究员」指南见 [25 号文档](25-researcher-career-guide.md)，第九份「多模态算法工程师」指南见 [26 号文档](26-multimodal-career-guide.md)，第十份「AI Infra 工程师」指南见 [27 号文档](27-ai-infra-career-guide.md)，第十一份「推理优化工程师」指南见 [28 号文档](28-inference-career-guide.md)，第十二份「RAG 与搜索算法工程师」指南见 [29 号文档](29-rag-search-career-guide.md)，第十三份「AI 评估与安全工程师」指南见 [30 号文档](30-eval-safety-career-guide.md)，第十四份「对齐与可解释性研究员」指南见 [31 号文档](31-alignment-researcher-career-guide.md)，第十五份「具身智能算法工程师」指南见 [32 号文档](32-embodied-ai-engineer-career-guide.md)，第十六份「数学与 AI 基础理论研究员」指南见 [33 号文档](33-math-ai-foundations-career-guide.md)；通用数据契约已抽到 `src/lib/career-core.ts`。

## 岗位指南（Guide）

在职业指南参考手册之上，2026-12-29 已交付面向读者的完整在线技术书 `/guides/pretraining-engineer/`：10 篇 / 22 章 / 86 页，贯穿案例为 Atlas 基座计划，覆盖 35 项能力、78 个主题、36 道面试题与 10 个研究前沿。课程设计见 [guide-plan.md](../careers/pretraining-engineer/guide-plan.md)，覆盖报告见 [guide-coverage.md](../careers/pretraining-engineer/guide-coverage.md)，验收与四视角审校见 [guide-final-report.md](../careers/pretraining-engineer/guide-final-report.md)。2026-12-30 增补 `/guides/data-engineer/`（大模型数据工程师）：10 篇 / 23 章 / 89 页，覆盖 41 项能力、46 个主题、36 道面试题与 10 个研究前沿，课程设计见 [guide-plan.md](../careers/data-engineer/guide-plan.md)，覆盖报告见 [guide-coverage.md](../careers/data-engineer/guide-coverage.md)，验收与四视角审校见 [guide-final-report.md](../careers/data-engineer/guide-final-report.md)。2026-12-31 增补 `/guides/embodied-ai-engineer/`（具身智能算法工程师）：10 篇 / 30 章 / 100 页，覆盖 53 项能力、47 个主题、36 道面试题与 10 个研究前沿，课程设计见 [guide-plan.md](../careers/embodied-ai-engineer/guide-plan.md)，覆盖报告见 [guide-coverage.md](../careers/embodied-ai-engineer/guide-coverage.md)，验收与四视角审校见 [guide-final-report.md](../careers/embodied-ai-engineer/guide-final-report.md)。职业指南参考手册保留为能力模型、知识树、面试题库与研究资料资产。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面。
- 不建设新工程实战、运行代码或 Demo。
- 不按公司 JD 拼接：从多来源招聘原文、技术报告与课程中区分行业通用能力与公司/岗位特定条件。
- 范围聚焦文本/通用基座预训练；多模态/领域仅作为选修迁移。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/pretraining-profile.json` | 岗位定义、职责、边界、工作流、交付物、指标、趋势、招聘证据 |
| `src/data/careers/pretraining-model.json` | 四级资历标准、7 个能力领域、21 个模块、35 项能力及其知识/目标/检验/面试映射，含 68 条能力依赖 |
| `src/data/careers/pretraining-learning.json` | 七个学习阶段、五类成果、门禁、五条背景路线、起点诊断、六个综合问题解决剧本 |
| `src/data/careers/pretraining-evolution.json` | 六个技术演进阶段、四条并行路线与阅读方法 |
| `src/data/careers/interview/*.json` | 面试元数据、评分表与 6 类 36 题（含答案、关键点、追问、陷阱、来源） |
| `src/data/careers/pretraining-frontier.json` | 10 个前沿专题、证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |


## 能力模型

- 7 个能力领域 → 21 个模块 → 35 项能力 → 78 个知识主题 / 352 个知识单元。
- 四类重要程度：必学（must，24）、重点（focus，5）、进阶（advanced，4）、选修（elective，2）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求。
- 68 条直接能力依赖（58 硬、10 软），无环且不违反学习阶段顺序；跨领域依赖显式列出。
- 每项能力必须有：≥2 个主题、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 为入口；`/careers/pretraining-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers.ts` 导出的数据与校验函数驱动，共享 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`、`CareerDomainGraph`。职业指南入口同时写入 `catalog.json`（搜索/目录）与学习进度：概览页 uid 为 `career.pretraining`，阶段门禁以 `data-stage="career.pretraining"` 记录在本机。

## 校验与测试

- `scripts/career-report.mjs`（`npm run career:check`）检查：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖所有阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效等。
- `tests/career.test.mjs` 验证数据、构建页面 h1、章节导航、能力卡/题数/矩阵行/阶段数与公式。
- `tests/browser.mjs` 增加职业指南桌面/窄屏、搜索/目录、进度保存、公式与 axe 可访问性检查。
- `tests/catalog.test.mjs` 的全局内部链接检查会覆盖新页面与锚点。

## 设计取舍

- 能力依赖与知识主题依赖并存：能力图用于学习路线与阶段排序；主题 `requires` 继续用于知识图校验。两者通过映射与阶段顺序校验保持一致。
- 不单独造“岗位专属知识正文”：岗位页只讲为何学、学到什么程度、如何验证与组合；缺失深度回补到原知识主题/单元（本次补了 Muon 与 QK-clip 两处）。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；强调假设、数量级、证据与退出条件。
