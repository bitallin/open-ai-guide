# 33 数学与 AI 基础理论研究员职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [具身智能算法工程师指南设计](32-embodied-ai-engineer-career-guide.md) · [岗位指南通用契约](18-career-guide.md)

## 目标

在既有十五份指南之后，新增面向「数学与 AI 基础理论研究员」（AI Foundations Researcher · Mathematical Foundations of AI）的第十六份完整职业指南，复用 `src/lib/career-core.ts` 数据契约；同时补齐博弈/机制/社会选择、形式化证明/AI4Math、学习动力学/特征学习三个知识缺口，并把 `foundations` 路径升级为 **6 个核心阶段、2 个进阶组、3 个前沿组与 16 条面试重点**，覆盖全部 47 个职业去重知识主题（路径或先修闭包 47/47）。

> 命名区分：页面目录 `/careers/math-ai-foundations/`、数据前缀 `mathai-*`、能力 ID `MAI-C01`–`MAI-C48`、指南库 `src/lib/careers-mathai.ts`、收藏/进度 uid `career.mathai`、路径 id `foundations`、边界键 `mathaiOwns`。与算法研究员（模型/算法研究）、对齐与可解释性研究员（机制/安全实证）、AI 评估与安全工程师（评估/红队/安全工程）、RL/后训练/预训练工程师（训练配方与系统）区分：本岗位强调把模型/评估/对齐/安全问题形式化为定义/假设/定理/反例/可证伪实验，并做证据审计与条件性决策。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 按任务要求不建设工程实战、运行代码或 Demo：聚焦理论能力、推导能力、分析能力、证据审计与专业判断。
- 不按公司 JD 拼接：从 32 条 A 级企业/实验室官方岗位（OpenAI 4、Anthropic 4、Google DeepMind 4、NVIDIA 4、Cohere 2、Thinking Machines 2、Salesforce 1、Amazon 2、上海人工智能实验室 5、ByteDance（字节跳动） 1、ByteDance Seed 3）与 1944–2026 经典/同行评议论文、预印本、官方技术报告/文档/课程交叉建模；区分行业通用能力与公司/团队特定条件。
- 不把单一数学技巧、论文数量、toy 构造、单一 benchmark 或“定理/验证通过”当核心能力或安全保证。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/mathai-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`mathaiOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、32 条 A 级招聘证据、6 个职业方向（`researcher`、`alignment-research`、`eval-safety`、`posttraining`、`rl`、`pretraining`） |
| `src/data/careers/mathai-model.json` | 四级资历标准（L1–L4）、8 个能力领域、16 个模块、48 项能力（`MAI-C01`…`MAI-C48`）及知识/目标/检验/失败/面试映射，97 条能力依赖（57 硬 / 40 软） |
| `src/data/careers/mathai-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线（R1–R5）、15 题起点诊断（A/B/C 各 5）、4 条路由规则、6 个综合问题剧本（PB1–PB6，含 decision）与 6 条学习原则 |
| `src/data/careers/mathai-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行主线（泛化与动力学 / 生成建模 / 偏好激励与安全 / 形式化与证据科学）与 7 条阅读方法 |
| `src/data/careers/mathai-frontier.json` | 10 个前沿专题（F1–F10；mainstream 6 / pilot 4），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题、6 步持续学习回路与 5 条信息源 |
| `src/data/careers/mathai-interview/*.json` | 面试元数据、6 类评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；14 题含 KaTeX 显式公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-mathai.ts` | 基于 `career-core.ts` 的指南配置、校验与导出（`base: careers/math-ai-foundations/`、`idPattern: /^MAI-C\d{2}$/`、`pathId: foundations`、`boundaryOwnKey: mathaiOwns`） |
| `src/components/CareerMathAiDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/foundations.json` + 新主题/单元页 | 新增 `fnd.math.game`、`fnd.math.proof`、`fnd.dl.dynamics` 三个主题/12 个单元；同步 `storylines.json`、`paths.json`、`sources.json`（31 条新来源）、`docs/theory/coverage.md` |
| `src/lib/career-core.ts` | 边界类型扩展可选 `mathaiOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 16 个模块 → 48 项能力 → 47 个去重知识主题 / 220 个关联知识单元。
- 领域链：
  1. `math-language` 数学语言与证明（C01–C07）
  2. `learning-theory` 统计学习理论与泛化（C08–C13）
  3. `optimization-dynamics` 优化与学习动力学（C14–C20）
  4. `deep-theory-scaling` 深度学习理论、架构与尺度（C21–C25）
  5. `generative-probabilistic` 概率建模与生成理论（C26–C31）
  6. `causal-stat-science` 因果、统计与科学方法（C32–C36）
  7. `safety-formal-theory` 安全、对齐与形式化理论（C37–C42）
  8. `research-craft` 研究工艺与技术判断（C43–C48）
- 重要程度：必学 26、重点 19、进阶 3（C25、C34、C42）、选修 0（选修不设硬门槛，按方向补充治理/组织/领导力）。
- L1–L4 四级资历标准；每项能力给出 0–4 等级要求；必学 L2 ≥ 2、重点 L3 ≥ 2、进阶/选修 L4 ≥ 2；48 项能力全部满足 ≥2 主题、目标、检验、失败模式、阶段与 ≥1 道面试题。
- 97 条直接能力依赖，无环且不违反学习阶段顺序（57 硬 / 40 软）；跨领域边显式列出。
- 学习阶段：S0 C01–C07；S1 C08–C13；S2 C14–C20；S3 C21–C25；S4 C26–C31；S5 C32–C36；S6 C37–C42；S7 C43–C48。

## 页面结构

`/careers/` 现为**十六指南**入口（新增数学与 AI 基础理论研究员）；`/careers/math-ai-foundations/` 有 11 个章节页面：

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

页面由 `src/lib/careers-mathai.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`，使用专用 `CareerMathAiDomainGraph`。指南写入 `catalog.json`（概览 uid `career.mathai`，章节 `career.mathai.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.mathai"` 记录在本机，收藏 uid 为 `career.mathai`。

`/paths/foundations/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十六份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染，显式公式（14 题）以 display KaTeX 渲染并可在窄屏横向滚动。

## 校验与测试

- `scripts/career-mathai-report.mjs`（`npm run career:mathai:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、47/47 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-mathai-coverage.mjs` 生成 `docs/careers/math-ai-foundations/coverage.md`（48 能力 × 47 主题 × 8 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-mathai.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、8 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/14 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 48、知识树 8、先修 SVG、36 题、14 显示公式、矩阵 48 行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、十六指南入口与路径提示。
- `tests/browser.mjs` 增加数学与 AI 基础理论研究员桌面/320px 窄屏、收藏/进度持久化、公式（含展开推导题）、搜索“数学与 AI 基础理论研究员”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 16。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；foundations 理论页断言更新为 37 主题/167 单元；其他指南测试同步更新 `/careers/` 卡片数 16。

## 知识缺口补齐与路径

- 新增 `fnd.math.game`（4 单元）、`fnd.math.proof`（4 单元）、`fnd.dl.dynamics`（4 单元），共 3 主题/12 单元；新增 31 条来源（1,704→1,735）。
- `foundations` 路径升级：6 核心阶段 49 主题（数学/证明、统计/博弈/因果、深度/动力学、生成/架构、推理系统、评估安全研究）；2 个进阶组 7 主题；3 个前沿组 3 主题；16 条面试重点；更新 4 项 mastery；重算 17 条路径先修闭包。
- 研究前沿与面试题直接引用新增单元与来源；`mathai-frontier.json` 为每个专题提供至少 2 条证据、≥2 开放问题、≥2 信号、≥1 练习与 ≥2 能力映射。

## 验收证据

见 [`docs/careers/math-ai-foundations/final-report.md`](../../careers/math-ai-foundations/final-report.md)、[`qa-log.md`](../../careers/math-ai-foundations/qa-log.md) 与 [`coverage.md`](../../careers/math-ai-foundations/coverage.md)。核心命令：

```bash
node scripts/theory-report.mjs --domain foundations --strict --write-coverage
node scripts/knowledge-report.mjs
npm run career:mathai:check
npm run career:mathai:report
npm run check
npm run build
npm test
CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser
```
