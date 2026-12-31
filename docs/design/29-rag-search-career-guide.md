# 29 RAG 与搜索算法工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [推理优化工程师指南设计](28-inference-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在既有十一份指南之后，新增面向「RAG 与搜索算法工程师」的第十二份完整职业指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `rag-search` 路径升级为 6 个核心阶段、2 个进阶组、2 个前沿组与 16 道面试重点，覆盖 61 个职业主题（路径含先修闭包后全部覆盖）。

> 命名区分：本指南使用页面目录 `/careers/rag-search-engineer/`、数据前缀 `rag-*`、能力 ID 前缀 `RSC-C`、指南库 `src/lib/careers-rag.ts`、进度/收藏 uid `career.rag-search`、路径 id `rag-search`；与检索/推荐算法、推理优化（`inference-engineer` / `IOE-C` / `inference`）和 Agent 应用（`agent-app-engineer`）明确区分。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（OpenAI、Anthropic、Cohere、Perplexity、Pinecone、Elastic、Databricks、Airbnb、Glean、Pinterest、腾讯）与 2020–2026 同行评议论文、预印本、官方技术报告与官方文档交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“在给定语料、查询分布、权限与延迟预算下，让用户以可验证证据获得可信答案或可信排序”：相关性建模与分层评测、文档解析/分块/混合索引、稠密/稀疏/多向量表示、混合召回与查询理解/Planner、排序/重排与点击去偏、RAG 证据组装/引用/拒答、结构化/多模态/Agentic 检索、在线实验与归因、搜索/RAG 平台容量/权限/安全治理。
- 与相邻岗位的分工：模型/后训练研究员负责模型能力与训练；数据工程/知识运营负责语料与标注；推理优化/AI Infra 负责引擎、KV、并发与成本底座；搜索平台/SRE/存储负责集群与可靠性；安全/合规负责威胁模型与合规裁决；多模态/文档智能负责解析模型与版面；RAG 与搜索算法工程师负责检索/排序质量、证据可信度、权限边界、P95 与单位成功查询成本的证据化决策。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/rag-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`ragOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向（含 `llm-app`、`agent-app`、`researcher`、`inference`、`data`、`eval-safety` 路径映射） |
| `src/data/careers/rag-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、21 个模块、55 项能力（`RSC-C01`…`RSC-C55`）及知识/目标/检验/面试映射，136 条能力依赖（67 硬 / 69 软） |
| `src/data/careers/rag-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 5 / C 5）、5 条路由规则、6 个综合问题解决剧本（PB1–PB6） |
| `src/data/careers/rag-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/rag-frontier.json` | 10 个前沿专题（F1–F10；mainstream 5 / pilot 3 / watch 2），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路（6 步） |
| `src/data/careers/rag-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；12 题含 KaTeX 公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-rag.ts` | 基于 `career-core.ts` 的 RAG 与搜索指南配置、校验与导出（`base: careers/rag-search-engineer/`、`idPattern: /^RSC-C\d{2}$/`、`pathId: rag-search`、`boundaryOwnKey: ragOwns`） |
| `src/components/CareerRagDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/apps.json` + 6 个新单元页 | 补齐 `app.rag.dense.sparse`、`app.rag.hybrid.planner`、`app.rag.rerank.bias`、`app.rag.eval.online`、`app.rag.production.cluster`、`app.rag.arch.generative`；同步 6 个主题页与 apps 审计/理论覆盖 |
| `src/lib/career-core.ts` | 边界类型扩展 `ragOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 21 个模块 → 55 项能力（`RSC-C01`…`RSC-C55`）→ 61 个去重知识主题 / 280 个知识单元。
- 领域链：检索理论、语言与评估基础（C01–C06，2 模块）→ 文档理解、分块与索引工程（C07–C14，3 模块）→ 表示学习、召回与查询理解（C15–C22，3 模块）→ 排序、重排与搜索排序学习（C23–C28，2 模块）→ RAG 架构、生成协同与证据核验（C29–C35，3 模块）→ 结构化、多模态与 Agentic 检索（C36–C42，3 模块）→ 评估、实验与持续改进闭环（C43–C48，2 模块）→ 搜索/RAG 平台、治理与技术判断（C49–C55，3 模块）。
- 重要程度：必学 36、重点 15、进阶 3（C22、C28、C41）、选修 1（C55）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 136 条直接能力依赖，无环且不违反学习阶段顺序（67 硬 / 69 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。
- 学习阶段：S0 C01–C06；S1 C07–C14；S2 C15–C22；S3 C23–C28；S4 C29–C35；S5 C36–C42；S6 C43–C48；S7 C49–C55。

## 页面结构

`/careers/` 现为**十二指南**入口（新增 RAG 与搜索算法工程师）；`/careers/rag-search-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-rag.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta` 等组件，并使用专用 `CareerRagDomainGraph`。指南写入 `catalog.json`（概览 uid `career.rag-search`，章节 `career.rag-search.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.rag-search"` 记录在本机，收藏 uid 为 `career.rag-search`。

`/paths/rag-search/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十二份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染（HTML 转义后替换，`displayMode:false`），公式包裹 `.career-inline-math` 横向滚动容器，兼容 320px 窄屏。

## 校验与测试

- `scripts/career-rag-report.mjs`（`npm run career:rag:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、61/61 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-rag-coverage.mjs` 生成 `docs/careers/rag-search-engineer/coverage.md`（55 能力 × 61 主题 × 8 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-rag.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、8 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/12 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 55、知识树 8、先修 SVG、36 题、12 显示公式、矩阵 55 行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、十二指南入口与路径提示。
- `tests/browser.mjs` 增加 RAG 与搜索桌面/320px 窄屏、收藏/进度持久化、公式（含展开推导题）、搜索“RAG 与搜索算法工程师”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 12。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；其他指南测试同步更新共享知识单元总数（新单元使 `career-agent` 408、`career-multimodal` 453，其余指南主题不引用新增单元）。

## 知识缺口补齐与路径

- 原 `rag-search` 路径只有 4 个阶段、21 个核心主题；本次升级为 **6 个核心阶段**：检索理论、语言与评测基础（9 主题）、文档、索引、表示与 ANN（8）、混合召回、查询理解与排序（3）、RAG 架构、证据链与忠实性（6）、结构化、多模态与 Agentic 检索（9）、评估、平台治理与技术判断（12）——共 47 个核心主题，另有 2 个进阶组（检索模型后训练、RAG 适配与多模态对齐 3；评估科学、鲁棒性与在线实验 3）、2 个前沿组（Agentic 检索与学习型搜索 2；长上下文与检索边界 1）与 16 道面试重点；职业指南 61/61 主题被路径或先修闭包覆盖。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 6 个知识单元并同步 `domains/apps.json`、对应主题页与 `docs/apps-theory/coverage.md`：
  1. `app.rag.dense.sparse`（《学习型稀疏与多向量表示：SPLADE、ColBERT 与生产取舍》）。
  2. `app.rag.hybrid.planner`（《搜索 Planner：查询意图、约束解码与多路改写》）。
  3. `app.rag.rerank.bias`（《位置偏差、点击模型与无偏学习排序》）。
  4. `app.rag.eval.online`（《在线搜索评估：A/B、Interleaving、switchback 与长期效应》）。
  5. `app.rag.production.cluster`（《分布式搜索索引与查询服务：分片、副本、段合并与容量》）。
  6. `app.rag.arch.generative`（《生成式检索与生成式排序：语义 ID、约束解码与校准》）。
- 6 个单元均通过 apps 理论严格检查（units 119/119，issues 0）与 `apps-audit`（issues 0 / warnings 0）。

## 页面与文档同步

- 根目录 `README.md` 更新为十二份指南、1,042 个知识单元、1,666 条来源；`docs/design/18-career-guide.md` 增加第十二份指南入口。
- `docs/careers/rag-search-engineer/` 保留执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录与最终报告；`output/` 下的岗位抓取与校验报告不入库。

## 岗位指南（Guide）集成

- 在 `/guides/rag-search-engineer/` 上线第 12 本完整在线技术书：**10 篇 / 28 章 / 94 页**，正文 182,596 个汉字（平均 1,943 字/页）。课程设计、写作简报、逐页规格与验收见 [guide-plan](../../careers/rag-search-engineer/guide-plan.md)、[guide-brief](../../careers/rag-search-engineer/guide-brief.md)、[guide-spec](../../careers/rag-search-engineer/guide-spec.json)、[guide-final-report](../../careers/rag-search-engineer/guide-final-report.md)。
- 十篇顺序：岗位认知 → 检索语言与评估 → 文档分块与索引 → 表示召回与查询理解 → 排序重排与学习排序 → RAG 架构与证据 → 结构化多模态与 Agentic 检索 → 评估实验与归因 → 平台治理与技术判断 → 研究前沿、面试与综合挑战。
- 复用 `books.json`、`src/lib/guides.ts`、Guide 页面/组件/搜索/进度，无岗位专属组件或路由；仅新增 `public/guides/rag-search-map.svg` 与 `books.json` 书籍条目。`scripts/guide-report.mjs` 新增 `rag-search-engineer` 配置，`npm run guide:report:rag` / `guide:lint:rag` 可独立复跑。
- 覆盖门禁：55/55 能力、61/61 职业主题、36/36 面试题、10/10 前沿专题；每页 ≥1100 汉字、1 个 Insight、Warning/Compare、Reflection、Exercise、FurtherReading 与 2 条以上 atoms；94 页全部通过。
- 教学设计：以 Cairn 企业知识搜索平台与 Kestrel/Osprey/Thistle/Finch/Ibis 模型族为贯穿案例；每页一个核心问题 + 可手算例子 + 边界 + 练习；两个综合挑战对应 PB1–PB3（检索质量提升）与 PB4–PB6（平台与忠实性组合故障）。实践为离线可复算的账本、配置与代码骨架，不依赖特定向量库或框架版本。
- 测试：`tests/guides.test.mjs` 增加 RAG 书的结构、组件、构建页与 catalog 断言；`tests/browser.mjs` 增加桌面目录、进度、Mermaid、Figure、KaTeX、收藏与 320px 检查；`/guides/` 已上线书目断言更新为 12 本。
- 维护：页面修改后运行 `npm run guide:lint:rag`、`node scripts/guide-report.mjs --role rag-search-engineer --strict --write`、`npm run guide:check`；新增/删除页面同步 `books.json`、测试中的 94 页断言与浏览器检查；外部引用应可回溯到 `sources.json` 或写作简报中的核验来源。
