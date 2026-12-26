# RAG 与搜索算法工程师职业指南 · 最终报告

- 完成日期：2026-12-26
- 状态：**已完成并通过全部验收门禁**
- 岗位：RAG 与搜索算法工程师 / RAG & Search Algorithm Engineer（页面 slug：`rag-search-engineer`；路径 id：`rag-search`；本机进度/收藏 uid：`career.rag-search`）
- 边界声明：按要求**不建设工程实战、可运行代码或 Demo**，聚焦理论能力、定量建模能力、分析能力与专业判断能力。

## 1. 交付摘要

已将站内原有 4 阶段、21 核心主题的 `rag-search` 岗位路径，扩展为完整职业指南：岗位调研 → 能力模型 → 学习体系 → 面试体系 → 研究前沿 → 知识缺口补齐 → 路径升级 → 全站集成 → 验收证据。所有知识正文复用全站唯一主题/单元；缺口回到所属 `apps` 知识方向补写，岗位页只解释“为什么学、顺序、深度、如何验收、如何组合”。

| 维度 | 交付结果 |
| --- | --- |
| 岗位调研 | 30 条 A 级企业官方岗位原文，来自 11 家组织（OpenAI 2、Anthropic 2、Cohere 1、Perplexity 6、Pinecone 1、Elastic 3、Databricks 1、Airbnb 2、Glean 1、Pinterest 2、腾讯 9）；另结合 2020–2026 同行评议论文、预印本、官方技术报告与官方文档；区分行业通用能力与公司/岗位特定条件；记录于 [research-log.md](research-log.md) |
| 能力模型 | 8 个能力领域 → 21 个模块 → 55 项能力（`RSC-C01`–`RSC-C55`）；四级资历 L1–L4；136 条依赖边（67 硬 / 69 软，无环且阶段顺序一致）；重要度：必学 36 / 重点 15 / 进阶 3 / 选修 1 |
| 知识映射 | 61 个去重知识主题、280 个知识单元；每项能力映射 2–3 个已发布主题、陈述、学习目标、检验任务、常见失败、阶段与面试题；61/61 主题被路径或先修闭包覆盖并已发布 |
| 学习体系 | 8 个学习阶段 S0–S7；5 条不同背景路线（36–44 / 24–30 / 14–18 / 18–24 / 26–34 周）；15 题起点诊断（A 5 / B 5 / C 5）与 5 条路由规则；6 个综合问题解决剧本 PB1–PB6；五类成果（解释/推导/分析/比较/判断）与阶段门禁 |
| 面试体系 | 6 类 × 6 题 = 36 题（基础、指标与估算 F；原理与机制 P；推导与定量 D；场景诊断 S；系统设计 SD；深入追问 FU）；12 题含 KaTeX 公式，6 道推导题全部含公式、代入与手算；每题含考察意图、结构化答案、关键点、追问、陷阱、主题与来源；36 题全部被能力引用 |
| 技术演进与前沿 | 6 个演进阶段 E1–E6、4 条并行路线与阅读方法；10 个前沿专题（主流 5 / 试点 3 / 观察 2），均含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路 |
| 知识缺口补齐 | 新增 6 个 apps 单元：`app.rag.dense.sparse`、`app.rag.hybrid.planner`、`app.rag.rerank.bias`、`app.rag.eval.online`、`app.rag.production.cluster`、`app.rag.arch.generative`；同步领域数据、6 个主题页、理论覆盖与审计 |
| 岗位路径升级 | `rag-search`：6 个核心阶段（47 主题）+ 2 个进阶组（6 主题）+ 2 个前沿组（3 主题）+ 16 道面试重点；覆盖 61 个职业主题（含先修闭包 61/61） |
| 站点集成 | `/careers/rag-search-engineer/` 11 个章节页面与专用 8 领域依赖图；`/careers/` 十二指南入口；`/paths/rag-search/` 指南提示；`catalog.json` 12 条 `career.rag-search*`；搜索默认推荐；收藏/进度 uid `career.rag-search`；`npm run career:rag:*` 校验与报告 |
| 测试与文档 | 8 项 RAG 专用 Node 测试；全站 118 项测试全部通过；浏览器桌面/320px/axe 验收通过；执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录、设计文档 29 与本 README |

### 能力领域与依赖链

| 领域 | 名称 | 能力范围 | 模块数 |
| --- | --- | --- | --- |
| D1 | 检索理论、语言与评估基础 | C01–C06 | 2 |
| D2 | 文档理解、分块与索引工程 | C07–C14 | 3 |
| D3 | 表示学习、召回与查询理解 | C15–C22 | 3 |
| D4 | 排序、重排与搜索排序学习 | C23–C28 | 2 |
| D5 | RAG 架构、生成协同与证据核验 | C29–C35 | 3 |
| D6 | 结构化、多模态与 Agentic 检索 | C36–C42 | 3 |
| D7 | 评估、实验与持续改进闭环 | C43–C48 | 2 |
| D8 | 搜索/RAG 平台、治理与技术判断 | C49–C55 | 3 |

领域递进与依赖：检索理论/相关性/指标 → 文档解析/分块/索引/ANN → 表示学习/混合召回/查询理解与 Planner → 级联/重排/学习排序与去偏 → RAG 架构/证据组装/引用/拒答 → 图/多模态/Agentic 检索 → 分层评测/在线实验/归因 → 分布式平台/容量/权限/安全/治理。依赖图无环且不违反学习阶段顺序。

### 学习阶段

| 阶段 | 主题 | 能力数 |
| --- | --- | --- |
| S0 检索基础与评测语言 | C01–C06 | 6 |
| S1 文档、索引与 ANN 工程 | C07–C14 | 8 |
| S2 表示、召回与查询理解 | C15–C22 | 8 |
| S3 排序、重排与反馈学习 | C23–C28 | 6 |
| S4 RAG 架构、证据与忠实性 | C29–C35 | 7 |
| S5 结构化、多模态与 Agentic 检索 | C36–C42 | 7 |
| S6 评估、实验与归因闭环 | C43–C48 | 6 |
| S7 平台、安全治理与技术判断 | C49–C55 | 7 |

## 2. 交付文件地图

### 2.1 数据与代码

- `src/data/careers/rag-profile.json`：岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`ragOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级证据、6 个职业方向（`llm-app` / `agent-app` / `researcher` / `inference` / `data` / `eval-safety`）。
- `src/data/careers/rag-model.json`：四级资历标准、8 领域 / 21 模块 / 55 能力 / 61 主题 / 280 单元、136 条依赖边。
- `src/data/careers/rag-learning.json`：8 阶段、五类成果、门禁、5 条路线、15 题诊断、5 条路由、6 个剧本。
- `src/data/careers/rag-evolution.json`、`src/data/careers/rag-frontier.json`：演进与前沿。
- `src/data/careers/rag-interview/{meta,foundations,principles,derivations,scenarios,system-design,followups}.json`：36 题、评分元数据与参考答案。
- `src/lib/careers-rag.ts`、`src/lib/career-core.ts`：指南配置、校验与边界类型扩展（`ragOwns`）。
- `src/components/CareerRagDomainGraph.astro`：8 领域依赖 SVG 图。
- `src/pages/careers/rag-search-engineer/{index,competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}.astro`：11 个页面。
- 全站接入：`src/pages/careers/index.astro`（十二指南 hub）、`src/pages/paths/[slug].astro`（路径页指南卡）、`src/pages/catalog.json.ts`（`career.rag-search` 与章节条目）、`src/lib/search.ts`（默认推荐 `career.rag-search` / `path.rag-search`）。

### 2.2 知识内容与路径

- 6 个新单元：`src/content/handbook/apps/rag/dense/sparse.md`、`hybrid/planner.md`、`rerank/bias.md`、`eval/online.md`、`production/cluster.md`、`arch/generative.md`。
- `src/data/knowledge/domains/apps.json`：6 个新单元的定义、摘要、关键点与来源；`app.rag` 各主题单元数同步。
- `src/data/knowledge/paths.json`：升级后的 `rag-search` 路径（6 核心阶段 + 2 进阶组 + 2 前沿组 + 16 面试重点）与重算的先修闭包。
- `src/content/handbook/apps/rag/{dense,hybrid,rerank,arch,eval,production}.md`：单元表、阅读路线、成果与清单同步。
- `docs/apps-theory/coverage.md`：由 `theory-report` 自动重写。

### 2.3 脚本、测试与文档

- 脚本：`scripts/career-rag-report.mjs`、`scripts/career-rag-coverage.mjs`；`package.json` 注册 `career:rag:check` / `career:rag:report` 并纳入 `career:check` / `career:report`。
- 测试：`tests/career-rag.test.mjs`（8 项）；`tests/browser.mjs` 增加 RAG 与搜索桌面/窄屏/axe/进度持久化/搜索检查；更新全站十二指南 hub 计数与共享单元总数断言。
- 文档：本目录 `PLAN.md`、`tasks.json`、`README.md`、[research-log.md](research-log.md)、[gap-audit.md](gap-audit.md)、[coverage.md](coverage.md)、[qa-log.md](qa-log.md)、`final-report.md`；`docs/design/29-rag-search-career-guide.md`、`docs/design/18-career-guide.md`、`docs/design/10-knowledge-system.md`（自动同步）、根目录 `README.md`。

## 3. 验收证据

- `npm run career:rag:check`：`capabilities=55 topics=61 units=280 questions=36 roadmaps=5 frontier=10`，`errors=0 warnings=0`。
- `npm run career:check`：12 份指南全部 0/0。
- `node scripts/theory-report.mjs --domain apps --strict --write-coverage`：149/149、topics 26/26、units 119/119、issues 0；`node scripts/apps-audit.mjs`：issues 0 / warnings 0。
- `npm run docs:sync -- --check`、`npm run check`（255 文件，0 errors / 0 warnings / 41 hints）、`npm run build`（1,521 页）通过。
- `npm test`：118 tests / 118 pass / 0 fail。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`。

## 4. 残余缺口与维护建议

1. 前沿专题中 `F9`（搜索 Agent RL / Deep Research）与 `F10`（生成式检索与生成式排序）标记为观察，需按季度复评证据与适用边界。
2. 官方岗位样本主要覆盖 2026-12 可访问的 11 家组织官方渠道；地区、语言与公司规模偏差已在 `research-log.md` 记录，后续可按同样方法扩样。
3. 岗位页刻意不复制知识正文；若后续修改 `app.rag.*` 主题/单元，需同步重跑 `theory-report`、`apps-audit`、`career-rag-coverage` 与 `npm test`。
4. 按任务边界，本指南不建设可运行工程代码、Demo 或真实压测；检验任务以实验设计、手算与对比报告为主。
