# 大模型算法研究员职业指南 · 最终报告

提交日期：2026-12-26 · 状态：**完成并通过自动验收** · 设计文档：[25 大模型算法研究员职业指南](../../design/25-researcher-career-guide.md)

## 1. 交付成果

| 交付物 | 内容 |
| --- | --- |
| 职业指南页面 | `/careers/researcher/` 11 个章节：岗位全景、能力模型、知识树、技术演进、先修图、学习路线、能力矩阵、学习成果、面试体系、研究前沿、调研证据 |
| 专用依赖图 | 9 领域依赖 SVG 图（`CareerResearcherDomainGraph`，数学理论→架构预训练→后训练对齐→推理与 RL→可解释性→评估测量→研究科学→自动研究→前沿扩展，含跨领域虚线） |
| 能力模型 | 9 领域 → 19 模块 → 57 项能力（RSR-C01–RSR-C57）→ 110 知识主题 / 493 能力—主题单元；四级资历标准；130 条依赖（59 硬 / 71 软）；必学 28、重点 24、进阶 1、选修 4 |
| 学习体系 | 8 阶段（S0–S7，五类成果与门禁）、5 条背景路线（零基础/本科生、ML/深度学习算法工程师、预训练/后训练/RL 工程师、学术研究者/博士生、评估/安全/对齐从业者）、15 题起点诊断（A5/B7/C3）、6 个综合问题解决剧本、8 条学习原则 |
| 面试体系 | 6 类 × 6 题 = 36 题（基础/原理/推导/场景分析/系统设计/深入追问各 6）；28,096 答案字符、145 要点、72 追问、72 陷阱、11 个 KaTeX 公式（6 道 D 类推导题全含公式）；评分表与作答策略 |
| 演进与前沿 | 6 阶段演进（E1–E6）、4 条并行路线；10 个前沿专题（主流 4 / 试点 4 / 观察 2），每题含 ≥4 条证据、岗位含义、开放问题、观察信号与上手练习；持续学习回路 |
| 岗位调研证据 | 30 条 A 级官方岗位原文（Anthropic 8、OpenAI 6、Cohere 1、Thinking Machines 5、Mercor 2、Perplexity 1、Scale AI 2、Tencent 腾讯 5），每条附 URL、职责信号与不外推的特定条件 |
| 知识缺口补齐 | 新增 5 个通过严格理论检查与内容审计的知识单元：`ev.res.method.agenda`（研究品味、议程设定与项目组合）、`core.pretrain.mixture.attribution`（数据归因、影响函数与配比反事实）、`core.reasoning.tts.scaling`（测试时扩展律与计算最优分配）、`core.rl.theory.generalization`（RL 泛化、多样性与能力边界）、`core.posttrain.peft.merging`（模型合并与权重空间迁移）；新增 15 条经 arXiv API 核验的来源（总计 1,605） |
| 岗位路径升级 | `researcher` 路径：5 核心阶段（113 主题）+ 5 进阶组（31 主题）+ 2 前沿组（8 主题）+ 16 面试重点；覆盖 152 主题；110/110 职业主题被路径或先修闭包覆盖 |
| 站点集成 | `/careers/` 八指南入口、catalog 12 条 `career.researcher*`、搜索默认推荐（`career.researcher`、`path.researcher`）、`/paths/researcher/` 完整指南提示、收藏与阶段进度 uid `career.researcher` |
| 数据与脚本 | `src/data/careers/researcher-{profile,model,learning,evolution,frontier}.json`、`researcher-interview/*.json`、`src/lib/careers-researcher.ts`、`career-core.ts` 的 `researcherOwns` 扩展、`scripts/career-researcher-report.mjs`、`scripts/career-researcher-coverage.mjs`、`tests/career-researcher.test.mjs` |
| 文档与任务 | `PLAN.md`、`README.md`、`research-log.md`、`gap-audit.md`、`coverage.md`、`qa-log.md`、`final-report.md`、`tasks.json`（T01–T13 done）、`output/career-researcher-report.json`、设计文档 25、README 与设计文档 18–24 索引更新 |

## 2. 覆盖清单（摘要）

- 能力覆盖：57/57 能力至少映射 2 个已发布知识主题；57/57 有可观察目标、检验任务、学习阶段与至少 1 道面试题。
- 主题覆盖：110/110 关联主题已发布；110/110 被 `researcher` 路径（含先修闭包）覆盖；路径共覆盖 152 个主题。
- 路径结构：5 核心阶段、2–6 阶段约束满足、无重复核心主题、先修顺序符合无环图并经 `recompute-path-prereqs.mjs` 重算（先修闭包为 0，全部 requires 已在核心阶段内）。
- 面试覆盖：6 类各 6 题；36 题全部被能力映射引用；每题有答案、≥3 要点、≥1 追问、≥1 陷阱、≥1 主题；11 题含公式。
- 前沿覆盖：10 个专题均 ≥4 条证据来源、≥2 开放问题、≥2 观察信号、≥1 上手练习、≥2 能力映射。
- 知识缺口：5 个新增单元分别落在 5 个核心主题（`ev.res.method`、`core.pretrain.mixture`、`core.reasoning.tts`、`core.rl.theory`、`core.posttrain.peft`），主题页单元表/阅读路线/检查方式同步；15 条新增来源全部在主题/单元中被引用；core/eval 理论严格检查与内容审计 0 issues。
- 逐项明细：见 [coverage.md](coverage.md) 与 [gap-audit.md](gap-audit.md)。

## 3. 验收证据

- `npm run career:researcher:check`：`errors=0 warnings=0`；`capabilities=57 topics=110 units=493 questions=36 roadmaps=5 frontier=10`。
- `node scripts/career-researcher-report.mjs --strict --write`：成功，`valid=true`，写入 `output/career-researcher-report.json`。
- `validateKnowledge`：errors 0 / warnings 0（六领域 / 25 方向 / 228 主题 / 1,027 单元 / 1,605 来源 / 17 路径）。
- `node scripts/theory-report.mjs --domain core --strict --write-coverage`：core 61/61 主题、264/264 单元、4,256,853 非空白字符；issues 0。
- `node scripts/theory-report.mjs --domain eval --strict --write-coverage`：eval 34/34 主题、156/156 单元、2,701,611 非空白字符；issues 0。
- `node scripts/core-audit.mjs`、`node scripts/eval-audit.mjs`、`node scripts/systems-audit.mjs`：均 issues 0 / warnings 0。
- `npm run docs:sync -- --check`：通过。
- `npm run check`：0 errors / 0 warnings。
- `npm run build`：成功构建 1,462 页，Pagefind 索引完成。
- `npm test`：86/86 通过，含研究员指南 8 项与 `catalog.test.mjs` 全局内部链接/锚点/搜索意图检查。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`（桌面与 320px 窄屏、导航、公式渲染 0 error、收藏/进度持久化、搜索、axe 0 violations）。
- 人工核对：11 个页面均由统一数据驱动，无 `undefined`、`[object Object]` 或 KaTeX error；岗位页只解释为何学/顺序/深度/验收/组合，未复制知识正文。

## 4. 真实局限与残余缺口

1. **样本代表性**：30 条 A 级岗位来自 Anthropic、OpenAI、Cohere、Thinking Machines、Mercor、Perplexity、Scale AI 与腾讯（混元/微信/腾讯云）；缺其他中国模型实验室/应用公司、欧洲/日韩/印度、传统行业甲方、公共部门与高校逐岗样本，不用于薪资/录取率/学历/地域门槛推断。
2. **岗位命名漂移**：研究职责常分散在 Research Scientist、Research Engineer、Researcher、算法研究员、预训练/后训练/推理/多模态算法研究员、RL Scaling/Evaluations/Interpretability/Alignment/Model Behavior 等 title 中；本指南按职责建模，投递时仍需逐条核对团队边界。
3. **2026 证据时效**：RLVR 泛化、测试时扩展、数据归因、机制可解释性规模化、可扩展监督与 AI Control、自动研究等仍在快速演化；2025–2026 预印本与产品文档未经长期独立复现，指南以条件化表述、证据类型与观察信号标注，需按季度复核。
4. **模型时长**：L1–L4、周数与路线时长是教学规划，不是招聘承诺；个体进度取决于基础、投入、团队反馈与是否真正做过可复现研究计划、消融与评估审计。
5. **范围边界**：本指南聚焦理论能力、分析能力与专业判断能力；按任务要求未建设工程实战、可运行代码或 Demo；GPU 内核/CUDA/Triton、训练推理平台 SLA、产品交互、法务政策只在边界与协作中涉及；多模态/Agent/系统协同/前沿风险作为进阶与前沿能力，不假设所有研究员都深入这些方向。
6. **面试答案性质**：参考答案是结构化教学答案，不是唯一标准；真实面试会依据任务、模型、数据、评测与安全约束调整。

## 5. 后续维护

- 证据与趋势：每季度复核 `research-log.md`、`researcher-profile.json` 与 `researcher-frontier.json`，更新新岗位样本、论文与系统公告，并同步 `sources` 页面与面试依据。
- 知识单元：主题正文只在唯一归属的知识主题/单元维护；若新增单元，需同步主题页单元表/阅读路线/清单、`domains/core.json` 或 `domains/eval.json`、来源、`docs/core-theory/coverage.md`/`docs/eval-theory/coverage.md` 并通过 strict 理论报告与审计。
- 能力与路径：修改能力需同步主题映射、目标、检验、阶段与面试题；修改 `researcher` 路径后运行 `recompute-path-prereqs.mjs` 并检查 2–6 核心阶段、无重复主题、先修顺序与进阶/前沿分组约束。
- 回归门禁：提交前运行 `npm run career:researcher:check`、`npm run check`、`npm run build`、`npm test`；有 Chromium 时运行 `npm run test:browser`。
