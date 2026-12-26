# 强化学习工程师职业指南 · 最终报告

提交日期：2026-12-26 · 状态：**完成并通过自动验收** · 设计文档：[24 强化学习工程师职业指南](../../design/24-rl-career-guide.md)

## 1. 交付成果

| 交付物 | 内容 |
| --- | --- |
| 职业指南页面 | `/careers/rl-engineer/` 11 个章节：岗位全景、能力模型、知识树、技术演进、先修图、学习路线、能力矩阵、学习成果、面试体系、研究前沿、调研证据 |
| 专用依赖图 | `CAREER RL` 9 领域 SVG 图（形式化→算法族→奖励信用→环境数据→RL 系统→评估泛化→Agentic→领域扩展→安全治理，含跨领域虚线） |
| 能力模型 | 9 领域 → 20 模块 → 54 项能力（RLE-C01–RLE-C54）→ 89 知识主题 / 407 能力—主题单元；四级资历标准；164 条依赖（58 硬 / 106 软）；必学 31、重点 19、进阶 1、选修 3 |
| 学习体系 | 8 阶段（S0–S7，五类成果与门禁）、5 条背景路线、15 题起点诊断（A5/B7/C3）、6 个综合问题解决剧本、8 条学习原则 |
| 面试体系 | 6 类 × 6 题 = 36 题；32,882 答案字符、144 要点、72 追问、72 陷阱、11 个 KaTeX 公式（6 道 D 类推导题全含公式）；评分表与作答策略 |
| 演进与前沿 | 6 阶段演进（E1–E6）、4 条并行路线；10 个前沿专题（主流 4 / 试点 4 / 观察 2），每题含证据、岗位含义、开放问题、观察信号与上手练习；持续学习回路 |
| 岗位调研证据 | 30 条 A 级官方岗位原文（Anthropic 11、OpenAI 4、Cohere 4、Thinking Machines 4、Mercor 3、Scale AI 1、Tencent 腾讯 3），每条附 URL、职责信号与不外推的特定条件 |
| 知识缺口补齐 | 新增 5 个通过严格理论检查与内容审计的知识单元：`core.rl.theory.cmdp`、`core.rl.theory.scaling`、`core.rl.agentic.scaling`、`core.rl.offline.ope`、`core.mm.generation.rlft`；新增 10 条经 arXiv API 核验的来源（总计 1,590） |
| 岗位路径升级 | `rl` 路径：6 核心阶段（75 主题）+ 3 进阶组（15 主题）+ 2 前沿组（8 主题）+ 16 面试重点；先修闭包 47 主题；89/89 职业主题被路径或先修闭包覆盖 |
| 站点集成 | `/careers/` 七指南入口、catalog 12 条 `career.rl*`、搜索默认推荐（`career.rl`、`path.rl`）、`/paths/rl/` 完整指南提示、收藏与阶段进度 uid `career.rl` |
| 数据与脚本 | `src/data/careers/rl-{profile,model,learning,evolution,frontier}.json`、`rl-interview/*.json`、`src/lib/careers-rl.ts`、`career-core.ts` 的 `rlOwns` 扩展、`scripts/career-rl-report.mjs`、`scripts/career-rl-coverage.mjs`、`tests/career-rl.test.mjs` |
| 文档与任务 | `PLAN.md`、`README.md`、`research-log.md`、`gap-audit.md`、`coverage.md`、`qa-log.md`、`final-report.md`、`tasks.json`（T01–T13 done）、`output/career-rl-report.json` |

## 2. 覆盖清单（摘要）

- 能力覆盖：54/54 能力至少映射 2 个已发布知识主题；54/54 有可观察目标、检验任务、学习阶段与至少 1 道面试题。
- 主题覆盖：89/89 关联主题已发布；89/89 被 `rl` 路径（含 47 个先修闭包主题）覆盖。
- 路径结构：6 核心阶段、2–6 阶段约束满足、无重复核心主题、先修顺序符合无环图并经 `recompute-path-prereqs.mjs` 重算。
- 面试覆盖：6 类各 6 题；36 题全部被能力映射引用；每题有答案、≥3 要点、≥1 追问、≥1 陷阱、≥1 主题。
- 前沿覆盖：10 个专题均 ≥4 条证据来源（去重后仍满足）、≥2 开放问题、≥2 观察信号、≥1 上手练习、≥2 能力映射。
- 逐项明细：见 [coverage.md](coverage.md) 与 [gap-audit.md](gap-audit.md)。

## 3. 验收证据

- `npm run career:rl:check`：`errors=0 warnings=0`。
- `node scripts/career-rl-report.mjs --strict --write`：成功，`capabilities=54 topics=89 units=407 questions=36 roadmaps=5 frontier=10`。
- `validateKnowledge`：errors 0 / warnings 0（228 主题 / 1,022 单元 / 1,590 来源）。
- `node scripts/theory-report.mjs --domain core --strict --write-coverage`：core 61/61 主题、260/260 单元、4,211,608 非空白字符；issues 0；`docs/core-theory/coverage.md` 已更新。
- `node scripts/core-audit.mjs`、`node scripts/systems-audit.mjs`：均 issues 0 / warnings 0。
- `npm run check`：0 errors。
- `npm run build`：成功构建 1,446 页，Pagefind 索引完成。
- `npm test`：78/78 通过，含 RL 指南 8 项与 `catalog.test.mjs` 全局内部链接/锚点/搜索意图检查。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`（桌面与 320px 窄屏、导航、公式渲染 0 error、收藏/进度持久化、搜索、axe 0 violations）。
- 人工核对：11 个页面均由统一数据驱动，无 `undefined`、`[object Object]` 或 KaTeX error；岗位页只解释为何学/顺序/深度/验收/组合，未复制知识正文。

## 4. 真实局限与残余缺口

1. **样本代表性**：30 条 A 级岗位来自 Anthropic、OpenAI、Cohere、Thinking Machines、Mercor、Scale AI 与腾讯；缺其他中国模型实验室/应用公司、欧洲/日韩/印度、传统行业甲方、独角兽、公共部门与高校逐岗样本，不用于薪资/录取率/学历/地域门槛推断。
2. **岗位命名漂移**：RL 职责常分散在 RL Engineering、RL Scaling、RL Systems/RL Infra、RL Data、Environments Infrastructure、RL Environments、Agentic Environments、Post-Training、Code RL、Cybersecurity RL、Multi-Agent Scaling、RL/Reasoning、多模态 RL 与“强化学习系统/算法/专家工程师”等 title 中；本指南按职责建模，投递时仍需逐条核对团队边界。
3. **2026 证据时效**：Agentic RL 环境、异步/解耦系统、奖励/验证器审计、泛化与多样性、安全 RL 与 scaling 仍在快速演化；2025–2026 预印本与产品文档未经长期独立复现，指南以条件化表述、证据类型与观察信号标注，需按季度复核。
4. **模型时长**：L1–L4、周数与路线时长是教学规划，不是招聘承诺；个体进度取决于基础、投入、团队反馈与是否真正做过可复现配方、奖励/验证器审计、环境与系统调试、评估与事故复盘。
5. **范围边界**：本指南聚焦 LLM/Agent 与通用 RL 的能力分析与专业判断；GPU 内核/CUDA/Triton 优化、训练推理平台 SLA、产品交互、法务政策只在边界与协作中涉及；连续控制/机器人、博弈/世界模型、推荐定价、生成式 RL 作为领域扩展而非统一深度；底层数学证明不要求达到研究者深度；按任务要求未建设工程实战、可运行代码或 Demo。
6. **面试答案性质**：参考答案是结构化教学答案，不是唯一标准；真实面试会依据任务、奖励/验证器、环境、系统与业务约束调整。

## 5. 后续维护

- 证据与趋势：每季度复核 `research-log.md`、`rl-profile.json` 与 `rl-frontier.json`，更新新岗位样本、论文与系统公告，并同步 `sources` 页面与面试依据。
- 知识单元：主题正文只在唯一归属的知识主题/单元维护；若新增单元，需同步主题页单元表/阅读路线/清单、`domains/core.json`、来源、`docs/core-theory/coverage.md` 并通过 strict 理论报告与审计。
- 能力与路径：修改能力需同步主题映射、目标、检验、阶段与面试题；修改 `rl` 路径后运行 `recompute-path-prereqs.mjs` 并检查 2–6 核心阶段、无重复主题、先修顺序与进阶/前沿分组约束。
- 回归门禁：提交前运行 `npm run career:rl:check`、`npm run check`、`npm run build`、`npm test`；有 Chromium 时运行 `npm run test:browser`。
