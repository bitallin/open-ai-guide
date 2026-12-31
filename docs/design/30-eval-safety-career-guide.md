# 30 AI 评估与安全工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [RAG 与搜索算法工程师指南设计](29-rag-search-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在既有十二份指南之后，新增面向「AI 评估与安全工程师」的第十三份完整职业指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `eval-safety` 路径升级为 6 个核心阶段、2 个进阶组、1 个前沿组与 16 道面试重点，覆盖 64 个职业主题（路径或先修闭包 64/64 全部覆盖）。

> 命名区分：本指南使用页面目录 `/careers/eval-safety-engineer/`、数据前缀 `eval-safety-*`、能力 ID 前缀 `ESE-C`、指南库 `src/lib/careers-evalsafety.ts`、进度/收藏 uid `career.eval-safety`、路径 id `eval-safety`；与对齐/可解释性研究、后训练、Agent Harness、AI Infra/评测平台、RAG/应用评估等相邻岗位明确区分。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力、推导能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（Anthropic 11、OpenAI 10、Cohere 4、Scale AI 2、Perplexity 3）与 2020–2026 同行评议论文、预印本、官方技术报告、标准与官方文档交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“在给定发布/部署决策、风险阈值、预算与证据要求下，用可复现测量判断模型/系统能否上线、有哪些残余风险、需要什么缓解与监测”：构念操作化与统计推断、基准生命周期与污染对抗、人评/标注/LLM 裁判元评估、能力/生成/Agent 专项评估、风险与红队、ASR/误拒与安全裁判、防御/控制/assurance 与安全案例、Agent 安全/治理/合规、评测平台/发布门禁/监测、研究诚信/解释证据/技术判断。
- 与相邻岗位的分工：预训练/后训练负责算法与训练；对齐/可解释性研究负责机制假说；AI Infra/评测平台负责基础设施与服务 SLA；Agent Harness/安全工程负责缓解落地；数据/标注与红队运营负责执行供给；产品/法务/政策负责价值与合规裁决；RAG/应用评估工程师负责其系统内评估。本岗位负责评估方法、测量质量、证据链与决策接口，不替代训练算法、生产 SLA、法律意见或事故处置，也不提供具体攻击配方或可运行越狱提示。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/eval-safety-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`evalSafetyOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向（含 `eval-safety`、`posttraining`、`alignment-research`、`agent-harness`、`ai-infra`、`llm-app` 路径映射） |
| `src/data/careers/eval-safety-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、18 个模块、55 项能力（`ESE-C01`…`ESE-C55`）及知识/目标/检验/面试映射，89 条能力依赖（56 硬 / 33 软） |
| `src/data/careers/eval-safety-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 5 / C 5）、5 条路由规则、6 个综合问题解决剧本（PB1–PB6） |
| `src/data/careers/eval-safety-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/eval-safety-frontier.json` | 10 个前沿专题（F1–F10；mainstream 5 / pilot 3 / watch 2），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路（6 步） |
| `src/data/careers/eval-safety-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；12 题含 KaTeX 公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-evalsafety.ts` | 基于 `career-core.ts` 的评估与安全指南配置、校验与导出（`base: careers/eval-safety-engineer/`、`idPattern: /^ESE-C\d{2}$/`、`pathId: eval-safety`、`boundaryOwnKey: evalSafetyOwns`） |
| `src/components/CareerEvalSafetyDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/eval.json` + 6 个新单元页 | 补齐 `ev.eval.theory.psychometrics`、`ev.eval.judge.aggregation`、`ev.eval.dynamic.continuous`、`ev.eval.safety.agentic`、`ev.safe.defense.case`、`ev.safe.agent.cua`；同步 6 个主题页与 eval 审计/理论覆盖 |
| `src/lib/career-core.ts` | 边界类型扩展可选 `evalSafetyOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 18 个模块 → 55 项能力（`ESE-C01`…`ESE-C55`）→ 64 个去重知识主题 / 296 个知识单元。
- 领域链：评估科学、测量与基准基础（C01–C07，2 模块）→ 人评、标注与 LLM 裁判（C08–C14，2 模块）→ 能力、生成与 Agent 评估（C15–C22，3 模块）→ 风险、红队与安全测量（C23–C30，3 模块）→ 防御、控制与 Assurance（C31–C37，2 模块）→ Agent 安全、治理与合规（C38–C44，2 模块）→ 评估平台、数据与发布运营（C45–C50，2 模块）→ 研究诚信、解释证据与技术判断（C51–C55，2 模块）。
- 重要程度：必学 36、重点 14（C09、C11、C14、C29、C33、C35、C39、C41、C42、C47、C49、C50、C54、C55）、进阶 4（C04、C36、C37、C53）、选修 1（C44）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 89 条直接能力依赖，无环且不违反学习阶段顺序（56 硬 / 33 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。
- 学习阶段：S0 C01–C07；S1 C08–C14；S2 C15–C22；S3 C23–C30；S4 C31–C37；S5 C38–C44；S6 C45–C50；S7 C51–C55。

## 页面结构

`/careers/` 现为**十三指南**入口（新增 AI 评估与安全工程师）；`/careers/eval-safety-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-evalsafety.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta` 等组件，并使用专用 `CareerEvalSafetyDomainGraph`。指南写入 `catalog.json`（概览 uid `career.eval-safety`，章节 `career.eval-safety.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.eval-safety"` 记录在本机，收藏 uid 为 `career.eval-safety`。

`/paths/eval-safety/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十三份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染（HTML 转义后替换，`displayMode:false`），公式包裹 `.career-inline-math` 横向滚动容器，兼容 320px 窄屏。

## 校验与测试

- `scripts/career-evalsafety-report.mjs`（`npm run career:evalsafety:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、64/64 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-evalsafety-coverage.mjs` 生成 `docs/careers/eval-safety-engineer/coverage.md`（55 能力 × 64 主题 × 8 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-evalsafety.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、8 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/12 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 55、知识树 8、先修 SVG、36 题、12 显示公式、矩阵 55 行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、十三指南入口与路径提示。
- `tests/browser.mjs` 增加 AI 评估与安全工程师桌面/320px 窄屏、收藏/进度持久化、公式（含展开推导题）、搜索“AI 评估与安全工程师”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 13。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；其他指南测试同步更新共享知识单元总数（新单元使 `career-agent` 414、`career-aiinfra` 244、`career-data` 215、`career-harness` 297、`career-infra` 207、`career-multimodal` 457、`career-posttrain` 379、`career-rag` 284、`career-researcher` 501、`career-rl` 420）。

## 知识缺口补齐与路径

- 原 `eval-safety` 路径只有 4 个阶段、26 个核心主题；本次升级为 **6 个核心阶段**：评估科学、统计与基准基础（10 主题）、人评、裁判与专项评估（11）、风险、红队与安全测量（11）、防御、控制、隐私与监督（6）、Agent 安全、治理与评估运营（8）、研究诚信、证据与专业判断（8）——共 54 个核心主题，另有 2 个进阶组（评估科学、证据综合与形式验证 3；可解释性、机制证据与高级控制安全 2）、1 个前沿组（评估失效、策略行为与涌现风险 3）与 16 道面试重点；职业指南 64/64 主题被路径或先修闭包覆盖。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 6 个知识单元并同步 `domains/eval.json`、对应主题页与 `docs/eval-theory/coverage.md`：
  1. `ev.eval.theory.psychometrics`（《心理测量、项目反应理论与题目分析》）。
  2. `ev.eval.judge.aggregation`（《多裁判聚合、判定方差与噪声底》）。
  3. `ev.eval.dynamic.continuous`（《连续基准、时间切分与基准完整性》）。
  4. `ev.eval.safety.agentic`（《多轮、Agentic 与自适应红队评估》）。
  5. `ev.safe.defense.case`（《安全案例、Assurance 论证与前沿安全框架》）。
  6. `ev.safe.agent.cua`（《计算机使用 Agent 的安全评估与权限控制》）。
- 6 个单元均通过 eval 理论严格检查（present 201/201，topics 34/34，units 163/163，issues 0）与 `eval-audit`（issues 0 / warnings 0）。

## 页面与文档同步

- 根目录 `README.md` 更新为十三份指南、1,048 个知识单元、1,666 条来源；`docs/design/18-career-guide.md` 增加第十三份指南入口。
- `docs/careers/eval-safety-engineer/` 保留执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录与最终报告；`output/` 下的岗位抓取与校验报告不入库。

## 岗位指南（Guide）正文（2026-12-31 增补）

在职业指南参考层之上，新增面向连续阅读的岗位技术书 `/guides/eval-safety-engineer/`：10 篇 / 24 章 / 100 页，复用通用 Guide 系统（`books.json`、`GuideShell`、`EstimateMinutes`、原子解析、进度与搜索），不新增岗位专属页面或组件。

- 课程设计：`docs/careers/eval-safety-engineer/guide-plan.md`（逆向教学设计、八层能力、先修与三条路线）、`guide-brief.md`（统一表达约定、Halcyon AI / Aegis 贯穿案例与一致数字）、`guide-spec.json`（100 页逐页摘要、atoms、outcomes 与写作要点）。
- 贯穿案例：Halcyon AI（Halcyon-2 / Halcyon-2V / Halcyon-Agent）、产品 Halo Chat / Halo Desk / Halo Dev、平台 Aegis（12,000 题、14 切片、36 类风险、3 裁判 × 3 次重复、5% 抽检、200 查询攻击预算）、租户 Cedar Bank / Atlas Airlines / Orbit Retail、外审 Vantage Assurance、发布评审 RRB。
- 覆盖：55/55 能力、64/64 职业主题、36/36 面试题、10/10 前沿（按页面 atoms 映射）；每页 1 个 Insight、≥3 个 H2、Warning/Compare、Reflection、Exercise、FurtherReading。
- 集成：`src/data/guides/books.json` 第 13 本书；`scripts/guide-report.mjs --role eval-safety-engineer`；`npm run guide:report:eval-safety` 与 `guide:lint:eval-safety`；`public/guides/eval-safety-map.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 的 13 本书与 100 页读数断言。
- 验收报告：`docs/careers/eval-safety-engineer/guide-final-report.md` 与 `guide-coverage.md`（脚本生成）。
