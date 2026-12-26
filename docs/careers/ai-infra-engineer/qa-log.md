# AI Infra 工程师职业指南 · 验收记录（QA Log）

- 验收日期：2026-12-26
- 验收对象：`docs/careers/ai-infra-engineer/`、`src/data/careers/aiinfra-*`、`src/lib/careers-aiinfra.ts`、`src/pages/careers/ai-infra-engineer/`、`ai-infra` 岗位路径与 2 个新增系统知识单元。
- 结论：**全部自动门禁通过，无未解决失败项**。最终可复现命令与输出摘要见下表。

## 1. 数据与覆盖验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run career:aiinfra:check` | 通过（exit 0） | `capabilities=55 topics=52 units=241 questions=36 roadmaps=5 frontier=10 errors=0 warnings=0` |
| `node scripts/career-aiinfra-report.mjs --strict --write` | 通过（exit 0） | 写入 `output/career-aiinfra-report.json`；`valid=true`，`errors=[]`，`warnings=[]`；依赖边 156（硬 60 / 软 96），路径对齐 52/52，来源 346（近五年 248） |
| `node scripts/career-aiinfra-coverage.mjs` | 通过（exit 0） | 生成 `docs/careers/ai-infra-engineer/coverage.md`（151 行，含逐能力矩阵、逐主题矩阵、阶段成果、路线/面试/前沿与路径一致性） |
| `npm run career:check` | 通过（exit 0） | 十份职业指南全部 `errors=0 warnings=0`；AI Infra：55 能力 / 52 主题 / 241 单元 / 36 题 / 5 路线 / 10 前沿 |

数据完整性检查覆盖：四级资历与 0–4 评级、8 领域 → 20 模块 → 55 能力（`AIC-C01`–`AIC-C55`）、每项能力 ≥2 个已发布主题/目标/检验任务/阶段/面试题、156 条依赖无环且符合阶段顺序、5 条路线覆盖 7 阶段、15 题起点诊断、6 个综合剧本、五类成果与门禁、10 个前沿专题、6 阶段演进、所有主题/来源/题号/阶段引用有效。

## 2. 知识库与内容质量验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | 通过（exit 0） | `units 142/142`，`topics 31/31`，`branches 3/3`，`expected 177 / present 177`，`issues 0`，`totalChars 2,203,576`；更新 `docs/systems-theory/coverage.md` |
| `node scripts/systems-audit.mjs` | 通过（exit 0） | `issues 0`；单元非空白字符长度 min 9,645 / median 13,770 / max 24,745（高于 >6,000 门禁） |
| `npm test` 内知识校验 | 通过 | 全站 `validateKnowledge` errors 0 / warnings 0；主题、先修、路线、来源、路径与唯一知识归属校验通过 |

新增知识单元核验：

1. `sys.train.cluster.lifecycle` — 《GPU 集群生命周期、验收与可观测运营》（`src/content/handbook/systems/train/cluster/lifecycle.md`）
2. `sys.hw.measure.capacity` — 《容量规划、功率/能源约束与 TCO 核算》（`src/content/handbook/systems/hw/measure/capacity.md`）

两者均含机制推导、伪代码块、`source:` 来源链接、公式/阈值/算例，已登记到 `src/data/knowledge/domains/systems.json`，并在主题页 `systems/train/cluster.md`、`systems/hw/measure.md` 的单元表、阅读路线与阅读清单中可发现；`systems-audit` 无孤立单元或无链接主题告警。

## 3. 工程、页面与链接验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run docs:sync -- --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 生成内容与数据一致 |
| `npm run check` | 通过（exit 0） | Astro/TypeScript 检查 225 个文件：0 errors、0 warnings、37 hints；无 AI Infra 页面错误 |
| `npm run build` | 通过（exit 0） | 静态构建成功，1491 页；11 个 `/careers/ai-infra-engineer/*` 页面、`/careers/`、`/paths/ai-infra/`、`catalog.json`、Pagefind 索引与 2 个新单元页生成 |
| `npm test` | 通过（exit 0） | 102 tests / 102 pass / 0 fail；含全站内部链接、锚点、catalog、搜索命中、知识树、故事线、路径覆盖、理论手册与 legacy 重定向 |
| `CHROMIUM_PATH=... npm run test:browser` | 通过（exit 0） | `browser checks passed` |

### 首轮失败与修复记录

- 首轮 `npm test` 仅 2 项失败：`tests/career-infra.test.mjs` 单元总数断言 `203 !== 204`、`tests/career-rl.test.mjs` 单元总数断言 `412 !== 413`。原因是为补齐 AI Infra 缺口新增的 2 个系统单元同时属于既有 Agent Infra 与 RL 指南所引主题的共享单元，总数各 +1；已同步更新两处期望值并重跑，102 项全部通过。
- 中途修复 `src/pages/careers/ai-infra-engineer/sources.astro` 生成脚本误替换导致的页面损坏；从 `HEAD` 版多模态页面重新生成并重建，`npm run check` 与页面测试恢复通过。
- 文档一致性复核中修正两处旧公式计数（设计文档测试说明、README 维护规则），统一为 12 道含公式题。

## 4. 浏览器、交互与无障碍验收

`tests/browser.mjs` 在 Chromium 桌面视口与 320px 窄屏下通过，覆盖 AI Infra：

- 岗位全景：11 个章节导航、当前页高亮、7 个边界卡、8 步工作流、收藏按钮 `career.aiinfra` 写入。
- 能力模型：55 张能力卡、4 个资历卡、8 个领域卡。
- 知识树：8 个领域；先修图：SVG 1 张；反馈/路径语义可读。
- 面试体系：36 题；公式渲染 0 个 `.katex-error`；展开 `D01` 显示 KaTeX 公式块。
- 学习成果：7 个阶段成果；勾选 `S0` 后刷新仍保留；`/library/` 进度中出现指向 `/careers/ai-infra-engineer/` 的条目。
- 能力矩阵：55 行能力；路线：6 个综合剧本、3 个诊断层级；前沿：10 张卡片；演进：6 个阶段；来源：来源列表可渲染。
- 所有 AI Infra 页面执行 axe-core WCAG 2 A/AA + 2.1 A/AA + 2.2 AA 审计，0 violations；无页面脚本错误与 ≥400 响应。
- 320px 窄屏面试页横向溢出 `scrollWidth - innerWidth <= 1`，并通过 axe。
- 截图证据（`output/playwright/`）：`career-aiinfra-overview.png`、`career-aiinfra-competency.png`、`career-aiinfra-prerequisites.png`、`career-aiinfra-interview.png`、`career-aiinfra-frontier.png`、`narrow-aiinfra-career.png`。

## 5. 人工内容审查

- 岗位页只回答“为什么学、学习顺序、深度边界、如何验收、如何组合”，不复制知识正文；主题链接指向全站唯一主题页。
- 能力—知识—面试闭环：52/52 职业主题已发布且在 `ai-infra` 路径或其先修闭包中；每项能力至少 1 道面试题，36 题全部被至少 1 项能力引用。
- 调研证据分层：30 条 A 级企业官方岗位原文用于职责与边界；技术报告/论文用于机制与趋势，并在 `research-log.md` 标注通用条件 vs 公司特定条件及样本局限。
- 范围约束：未新增工程实战、可运行项目或 Demo；面试题以分析/推导/系统设计/判断为主。

## 6. 复现方式

```bash
npm run career:aiinfra:check
node scripts/career-aiinfra-report.mjs --strict --write
node scripts/career-aiinfra-coverage.mjs
node scripts/theory-report.mjs --domain systems --strict --write-coverage
node scripts/systems-audit.mjs
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

说明：`accounting` 输出中的 `problemsByKind` 是检查对象计数（1 domain / 3 branches / 31 topics / 142 units），问题数以 `issues: 0` 为准。
