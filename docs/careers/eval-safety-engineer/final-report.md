# AI 评估与安全工程师职业指南 · 最终报告

- 完成日期：2026-12-27（岗位证据调研日期 2026-12-26；国内岗位补充复核 2026-12-27）
- 状态：**已完成并通过全部验收门禁**
- 岗位：AI 评估与安全工程师 / AI Evaluation & Safety Engineer（页面 slug：`eval-safety-engineer`；路径 id：`eval-safety`；本机进度/收藏 uid：`career.eval-safety`）
- 边界声明：按要求**不建设工程实战、可运行代码或 Demo**，聚焦理论能力、定量建模与推导能力、分析能力与专业判断能力。

## 1. 交付摘要

已将站内原有 4 阶段、26 核心主题的 `eval-safety` 岗位路径，扩展为完整职业指南：岗位调研 → 能力模型 → 学习体系 → 面试体系 → 研究前沿 → 知识缺口补齐 → 路径升级 → 全站集成 → 验收证据。所有知识正文复用全站唯一主题/单元；缺口回到所属 `eval` 知识方向补写，岗位页只解释“为什么学、顺序、深度、如何验收、如何组合”。

| 维度 | 交付结果 |
| --- | --- |
| 岗位调研 | 30 条 A 级企业官方岗位原文，来自 5 家组织（Anthropic 11、OpenAI 10、Cohere 4、Scale AI 2、Perplexity 3）；另于 2026-12-27 通过腾讯官方招聘 API 抽查 8 条国内评估/安全/红队岗位作补充观察（不计入 30 条 A 级核心样本）；结合 2020–2026 同行评议论文、预印本、官方技术报告、标准与官方文档交叉建模；区分行业通用能力与公司/岗位特定条件；记录于 [research-log.md](research-log.md) |
| 能力模型 | 8 个能力领域 → 18 个模块 → 55 项能力（`ESE-C01`–`ESE-C55`）；四级资历 L1–L4；89 条依赖边（56 硬 / 33 软，无环且阶段顺序一致）；重要度：必学 36 / 重点 14 / 进阶 4 / 选修 1 |
| 知识映射 | 64 个去重知识主题、296 个知识单元；每项能力映射 2–3 个已发布主题、陈述、学习目标、检验任务、常见失败、阶段与面试题；64/64 主题被路径（62 直接 + 2 先修闭包）覆盖并已发布 |
| 学习体系 | 8 个学习阶段 S0–S7；5 条不同背景路线（零基础/跨岗 36–44 周、软件/数据/平台工程转岗 28–34 周、算法/对齐/NLP 研究转岗 20–26 周、安全/红队/隐私/合规转岗 24–30 周、在职评估/安全工程师进阶 14–18 周）；15 题起点诊断（A 5 / B 5 / C 5）；6 个综合问题解决剧本 PB1–PB6；五类成果（解释/推导/分析/比较/判断）与阶段门禁 |
| 面试体系 | 6 类 × 6 题 = 36 题（基础与指标估算 F、原理与机制 P、推导与定量 D、场景诊断 S、系统设计 SD、深入追问 FU）；12 题含 KaTeX 公式，6 道推导题全部含公式、代入与手算；每题含考察意图、结构化答案、关键点、追问、陷阱、主题与来源；36 题全部被能力引用 |
| 技术演进与前沿 | 6 个演进阶段 E1–E6、4 条并行路线与阅读方法；10 个前沿专题（主流 5：F1–F5；规模试点 3：F6–F8；观察探索 2：F9–F10），均含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路（6 步） |
| 知识缺口补齐 | 新增 6 个 eval 单元：`ev.eval.theory.psychometrics`、`ev.eval.judge.aggregation`、`ev.eval.dynamic.continuous`、`ev.eval.safety.agentic`、`ev.safe.defense.case`、`ev.safe.agent.cua`；同步领域数据、6 个主题页、理论覆盖与审计 |
| 岗位路径升级 | `eval-safety`：6 个核心阶段（54 主题）+ 2 个进阶组（5 主题）+ 1 个前沿组（3 主题）+ 16 道面试重点；直接覆盖 62 个职业主题，另 2 个经先修闭包覆盖，合计 64/64 |
| 站点集成 | `/careers/eval-safety-engineer/` 11 个章节页面与专用 8 领域依赖图；`/careers/` 十三指南入口；`/paths/eval-safety/` 指南提示；`catalog.json` 11 条 `career.eval-safety*`；搜索默认推荐；收藏/进度 uid `career.eval-safety`；`npm run career:evalsafety:*` 校验与报告 |
| 测试与文档 | 8 项评估与安全专用 Node 测试；全站 126 项测试全部通过；浏览器桌面/320px/axe 验收通过；执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录、设计文档 30 与本 README |
| 部署 | 已部署到容器 87 端口，独立静态目录 `output/lan/public`；旧站备份 `output/lan/previous-1798362221`；关键页面、6 个新单元与 `/catalog.json` 均返回 HTTP 200，404 正常 |

### 能力领域与依赖链

| 领域 | 名称 | 能力范围 | 模块数 |
| --- | --- | --- | --- |
| D1 | 评估科学、测量与基准基础 | C01–C07 | 2 |
| D2 | 人评、标注与 LLM 裁判 | C08–C14 | 2 |
| D3 | 能力、生成与 Agent 评估 | C15–C22 | 3 |
| D4 | 风险、红队与安全测量 | C23–C30 | 3 |
| D5 | 防御、控制与 Assurance | C31–C37 | 2 |
| D6 | Agent 安全、治理与合规 | C38–C44 | 2 |
| D7 | 评估平台、数据与发布运营 | C45–C50 | 2 |
| D8 | 研究诚信、解释证据与技术判断 | C51–C55 | 2 |

领域递进与依赖：测量科学/统计/基准生命周期 → 人评量表/标注质控/LLM 裁判与元评估 → 知识/代码/长上下文/生成/RAG/Agent 专项评估 → 风险分类/危险能力/红队/ASR 与安全裁判 → 防御/控制/安全案例与可扩展监督 → Agent 权限/合规/第三方评估/事件 → 评测平台/数据/门禁/线上监测 → 研究诚信/解释证据/技术判断。依赖图无环且不违反学习阶段顺序。

### 学习阶段

| 阶段 | 标题 | 能力范围 | 能力数 |
| --- | --- | --- | --- |
| S0 | 评估科学、统计与评测基础 | C01–C07 | 7 |
| S1 | 人评、标注与 LLM 裁判 | C08–C14 | 7 |
| S2 | 能力、生成、RAG 与 Agent 评估 | C15–C22 | 8 |
| S3 | 风险、红队与安全测量 | C23–C30 | 8 |
| S4 | 防御、控制、安全案例与可扩展监督 | C31–C37 | 7 |
| S5 | Agent 安全、治理与外部问责 | C38–C44 | 7 |
| S6 | 评估平台、数据与发布运营 | C45–C50 | 6 |
| S7 | 研究诚信、解释证据与技术判断 | C51–C55 | 5 |

## 2. 交付文件地图

### 2.1 数据与代码

- `src/data/careers/eval-safety-profile.json`：岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`evalSafetyOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级证据、6 个职业方向（`eval-safety` / `posttraining` / `alignment-research` / `agent-harness` / `ai-infra` / `llm-app`）。
- `src/data/careers/eval-safety-model.json`：四级资历标准、8 领域 / 18 模块 / 55 能力 / 64 主题 / 296 单元、89 条依赖边（56 硬 / 33 软）。
- `src/data/careers/eval-safety-learning.json`：8 阶段、五类成果、门禁、5 条路线、15 题诊断、5 条路由、6 个剧本。
- `src/data/careers/eval-safety-evolution.json`、`src/data/careers/eval-safety-frontier.json`：演进与前沿。
- `src/data/careers/eval-safety-interview/{meta,foundations,principles,derivations,scenarios,system-design,followups}.json`：36 题、评分元数据与参考答案。
- `src/lib/careers-evalsafety.ts`、`src/lib/career-core.ts`：指南配置、校验与边界类型扩展（`evalSafetyOwns`）。
- `src/components/CareerEvalSafetyDomainGraph.astro`：8 领域依赖 SVG 图。
- `src/pages/careers/eval-safety-engineer/{index,competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}.astro`：11 个页面。
- 全站接入：`src/pages/careers/index.astro`（十三指南 hub）、`src/pages/paths/[slug].astro`（路径页指南卡）、`src/pages/catalog.json.ts`（`career.eval-safety` 与章节条目）、`src/lib/search.ts`（默认推荐 `career.eval-safety` / `path.eval-safety`）、`src/styles/site.css`（ref-links 触达尺寸无障碍修复）。

### 2.2 知识内容与路径

- 6 个新单元：`src/content/handbook/eval/eval/theory/psychometrics.md`、`eval/judge/aggregation.md`、`eval/dynamic/continuous.md`、`eval/safety/agentic.md`、`safe/defense/case.md`、`safe/agent/cua.md`。
- `src/data/knowledge/domains/eval.json`：6 个新单元的定义、摘要、关键点与来源；`ev.eval.*` / `ev.safe.*` 各主题单元数同步。
- `src/data/knowledge/paths.json`：升级后的 `eval-safety` 路径（6 核心阶段 + 2 进阶组 + 1 前沿组 + 16 面试重点）与重算的先修闭包。
- `src/content/handbook/eval/eval/{theory,judge,dynamic,safety}.md`、`src/content/handbook/eval/safe/{defense,agent}.md`：单元表、阅读路线、成果与清单同步。
- `docs/eval-theory/coverage.md`：由 `theory-report` 自动重写。

### 2.3 脚本、测试与文档

- 脚本：`scripts/career-evalsafety-report.mjs`、`scripts/career-evalsafety-coverage.mjs`；`package.json` 注册 `career:evalsafety:check` / `career:evalsafety:report` 并纳入 `career:check` / `career:report`。
- 测试：`tests/career-evalsafety.test.mjs`（8 项）；`tests/browser.mjs` 增加评估与安全桌面/窄屏/axe/进度持久化/搜索检查；更新全站十三指南 hub 计数与共享单元总数断言。
- 文档：本目录 `PLAN.md`、`tasks.json`、`README.md`、[research-log.md](research-log.md)、[gap-audit.md](gap-audit.md)、[coverage.md](coverage.md)、[qa-log.md](qa-log.md)、`final-report.md`；`docs/design/30-eval-safety-career-guide.md`、`docs/design/18-career-guide.md`、`docs/design/10-knowledge-system.md`（自动同步）、根目录 `README.md`。

## 3. 验收证据

- `npm run career:evalsafety:check`：`capabilities=55 topics=64 units=296 questions=36 roadmaps=5 frontier=10`，`errors=0 warnings=0`。
- `npm run career:check`：13 份指南全部 0/0。
- `node scripts/theory-report.mjs --domain eval --strict --write-coverage`：expected 201 / present 201、topics 34/34、units 163/163、issues 0；`node scripts/eval-audit.mjs --write`：issues 0 / warnings 0（长度 min 7,874 / median 14,610 / max 30,989）。
- `node scripts/knowledge-report.mjs`：6 领域 / 25 方向 / 228 主题 / 1,048 单元 / 1,666 来源；errors 0 / warnings 0；路径覆盖 100%。
- `npm run docs:sync -- --check`、`npm run check`（270 文件，0 errors / 0 warnings / 43 hints）、`npm run build`（**1,538 页**）通过。
- `npm test`：**126 tests / 126 pass / 0 fail**。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`（exit 0；覆盖 13 张指南卡、11 章节导航、7 边界卡、8 步流程、55 能力卡、8 领域、SVG 先修图、36 题/公式展开、8 阶段成果、55 行矩阵、6 剧本、10 前沿、6 演进、收藏/进度持久化、搜索“AI 评估与安全工程师”、320px 无横向溢出与 axe 可访问性）。
- 87 端口部署抽查：`/`、`/careers/`、`/careers/eval-safety-engineer/` 及 10 个章节、`/paths/eval-safety/`、6 个新增单元页与 `/catalog.json` 均 HTTP 200；不存在的路径返回 HTTP 404；`catalog.json` 共 177 个条目，含 11 个 `career.eval-safety*` 与 `path.eval-safety`。

## 4. 残余缺口与维护建议

1. 前沿专题中 `F9`（评估感知、沙袋、欺骗与可扩展监督证据）与 `F10`（多模态、语音与视觉注入安全评估）标记为观察，`F6–F8` 标注为规模试点，需按季度复评证据与适用边界。
2. A 级岗位样本来自 2026-12 可访问的 5 家以美国/加拿大/英国为主的前沿实验室、评估服务商与企业产品公司；国内补充抽查 8 条腾讯官方岗位，但未覆盖中国其他企业、欧盟监管机构、传统行业与公共部门，地区/语言/公司规模偏差已在 `research-log.md` 记录，后续可按同样方法扩样。
3. 岗位页刻意不复制知识正文；若后续修改 `eval.*` 主题/单元，需同步重跑 `theory-report`、`eval-audit`、`career-evalsafety-coverage` 与 `npm test`，并同步被共享单元计数影响的其他指南测试（当前 agent 414、aiinfra 244、data 215、harness 297、infra 207、multimodal 457、posttrain 379、rag 284、researcher 501、rl 420）。
4. 按任务边界，本指南不建设可运行工程代码、Demo 或真实压测；检验任务以实验设计、手算、对比报告与审查备忘录为主。
5. 调研/前沿中部分 2025–2026 预印本与技术报告仍可能更新；来源与证据 ID 变更时需同步 `sources.astro` 的 `keySources`、`research-log.md` 与 `eval-safety-frontier.json`。
