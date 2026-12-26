# AI Infra 工程师职业指南 · 最终报告

- 完成日期：2026-12-26
- 状态：**已完成并通过全部验收门禁**
- 领域：AI Infrastructure / AI 基础设施工程（岗位 slug：`ai-infra-engineer`；路径 id：`ai-infra`）
- 边界声明：按要求**不建设工程实战、可运行代码或 Demo**，聚焦理论能力、定量分析能力与专业判断能力。

## 1. 交付摘要

已将站内原有 4 阶段 / 24 核心主题的 `ai-infra` 岗位路径，升级为覆盖“岗位调研 → 能力模型 → 学习体系 → 面试体系 → 研究前沿 → 知识补齐 → 路径升级 → 全站集成”的完整职业指南，并复用全站唯一知识正文。

| 维度 | 交付结果 |
| --- | --- |
| 岗位调研 | 30 条 A 级企业官方岗位证据（OpenAI 8、Anthropic 6、Thinking Machines 4、Baseten 3、Modal 2、Perplexity 2、Cohere 2、CoreWeave 1、SambaNova 1、腾讯 1），10 家企业；区分行业通用能力与公司特定条件 |
| 能力模型 | 8 个能力领域 → 20 个模块 → 55 项能力（`AIC-C01`–`AIC-C55`）；四级资历 L1–L4；156 条依赖边（60 硬 / 96 软，无环且阶段一致）；重要度：必学 32 / 重点 19 / 进阶 3 / 选修 1 |
| 知识映射 | 52 个去重知识主题、241 个知识单元；每项能力具备 ≥2 主题、陈述、目标、检验任务、阶段与面试题；52/52 主题被路径或先修闭包覆盖并已发布 |
| 学习体系 | 7 个学习阶段 S0–S6；5 条不同背景路线（12–20 / 8–13 / 8–14 / 9–15 / 5–9 个月）；15 题起点诊断（A 5 / B 6 / C 4）；6 个综合剧本；五类成果（解释/推导/分析/比较/判断）与门禁 |
| 面试体系 | 6 类 × 6 题 = 36 题（基础与量化估算、原理与机制、推导与定量、场景诊断、系统设计、深入追问）；12 题含 KaTeX 公式（6 道推导题全部含公式与手算）；每题含结构化答案、要点、追问、陷阱与来源；36 题全部被能力引用 |
| 技术演进与前沿 | 6 个演进阶段 E1–E6、4 条并行路线；10 个前沿专题（主流验证 4 / 规模试点 4 / 早期观察 2），均含证据、岗位影响、开放问题、观察信号与练习 |
| 知识短缺补齐 | 新增 2 个系统单元：`sys.train.cluster.lifecycle`（GPU 集群生命周期、验收/burn-in、可观测与运营闭环）、`sys.hw.measure.capacity`（容量规划、功率/能源约束与 TCO）；同步领域数据、主题页、理论覆盖与审计 |
| 岗位路径升级 | `ai-infra`：6 个核心阶段（47 核心主题）+ 4 个进阶组（15 主题）+ 2 个前沿组（6 主题）+ 14 道面试重点；覆盖 68 个路径主题 + 44 个先修闭包主题，职业指南 52/52 主题覆盖 |
| 站点集成 | `/careers/ai-infra-engineer/` 11 个章节页面与专用 8 领域依赖图；`/careers/` 十指南入口；`/paths/ai-infra/` 指南提示；catalog 12 条 `career.aiinfra*`；搜索默认推荐；收藏/进度 uid `career.aiinfra`；`npm run career:aiinfra:*` 校验与报告 |
| 测试与文档 | 8 项专用 Node 测试；全站 102 项测试；浏览器桌面/320px/axe 验收；执行计划、任务、调研日志、缺口审计、覆盖清单、验收记录、设计文档 27 与 README |

## 2. 交付文件地图

### 2.1 数据与代码

- `src/data/careers/aiinfra-profile.json`：岗位定义、职责、边界、流程、交付物、指标、趋势、30 条证据、职业方向。
- `src/data/careers/aiinfra-model.json`：四级标准、8 领域 / 20 模块 / 55 能力 / 52 主题 / 241 单元、156 条依赖。
- `src/data/careers/aiinfra-learning.json`：7 阶段、五类成果、门禁、5 条路线、15 题诊断、6 个剧本。
- `src/data/careers/aiinfra-evolution.json`、`src/data/careers/aiinfra-frontier.json`：演进与前沿。
- `src/data/careers/aiinfra-interview/{meta,foundations,principles,derivations,scenarios,system-design,followups}.json`：36 题与评分元数据。
- `src/lib/careers-aiinfra.ts`、`src/lib/career-core.ts`：指南配置、校验与边界类型扩展（`aiInfraOwns`）。
- `src/components/CareerAiInfraDomainGraph.astro`：8 领域依赖图。
- `src/pages/careers/ai-infra-engineer/{index,competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}.astro`：11 个页面。
- 全站接入：`src/pages/careers/index.astro`、`src/pages/paths/[slug].astro`、`src/pages/catalog.json.ts`、`src/lib/search.ts`。

### 2.2 知识内容与路径

- `src/content/handbook/systems/train/cluster/lifecycle.md`（`sys.train.cluster.lifecycle`）。
- `src/content/handbook/systems/hw/measure/capacity.md`（`sys.hw.measure.capacity`）。
- `src/data/knowledge/domains/systems.json`、`src/data/knowledge/paths.json`（`ai-infra` 路径升级与先修闭包重算）。
- `src/content/handbook/systems/train/cluster.md`、`src/content/handbook/systems/hw/measure.md`（单元表、阅读路线、清单同步）。
- `docs/systems-theory/coverage.md`（自动重生成）。

### 2.3 脚本、测试与文档

- 脚本：`scripts/career-aiinfra-report.mjs`、`scripts/career-aiinfra-coverage.mjs`；`package.json` 注册 `career:aiinfra:check` / `career:aiinfra:report` 并纳入 `career:check` / `career:report`。
- 测试：`tests/career-aiinfra.test.mjs`（8 项）；`tests/browser.mjs` 新增 AI Infra 桌面/窄屏/axe/持久化检查；更新全站十指南 hub 计数与共享知识单元数断言。
- 文档：本目录 `PLAN.md`、`tasks.json`、`README.md`、[research-log.md](research-log.md)、[gap-audit.md](gap-audit.md)、[coverage.md](coverage.md)、[qa-log.md](qa-log.md)；`docs/design/27-ai-infra-career-guide.md`、`docs/design/18-career-guide.md`、`docs/design/10-knowledge-system.md`、`README.md`。
- 调研/报告产物：`output/research/ai-infra-jobs.json`（30 条官方岗位元数据）、`output/career-aiinfra-report.json`；浏览器截图 `output/playwright/career-aiinfra-*.png`、`narrow-aiinfra-career.png`。

## 3. 覆盖清单

逐能力“能力 → 领域 → 等级要求 → 阶段 → 主题数/单元数 → 检验任务 → 面试题”、逐主题“主题 → 关联能力 → 单元数 → 路径覆盖”、阶段成果矩阵、5 条路线、诊断/剧本、36 题分类与 10 个前沿专题，见 **[coverage.md](coverage.md)**（由脚本从数据自动生成，151 行）。

关键一致性结论：

- **能力领域（8）**：硬件、网络与性能建模（C01–C08）；算子、编译与内核（C09–C13）；分布式训练系统（C14–C22）；集群平台与可靠性（C23–C31）；推理系统与服务（C32–C39）；RL 与后训练基础设施（C40–C44）；平台工程、成本与安全（C45–C49）；技术判断与前沿（C50–C55）。
- **领域递进**：性能建模 → 内核/编译 → 训练系统 → 集群可靠性 → 推理服务 → RL 基础设施 → 平台/成本/安全 → 技术判断，依赖无环、无跨阶段倒置。
- **边界**：主责计算平台性能、容量规划、训练/推理运行时、集群调度与可靠性、多租户隔离与成本治理；明确区分算法研究（预训练/后训练/RL 目标与奖励）、数据工程（语料与质量）、Agent Infra（Agent 会话/沙箱/工具执行控制面）、SRE/数据中心设施、安全/法务合规裁决。
- **知识补齐位置**：集群生命周期/验收/观测与容量/功率/TCO 均回补到 `systems` 知识域唯一归属单元，岗位页只引用主题并解释学习理由、顺序与验收，不复制正文。

## 4. 验收证据摘要

完整命令输出、失败修复记录、浏览器断言与截图清单见 **[qa-log.md](qa-log.md)**。

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| 指南数据校验 | `npm run career:aiinfra:check` | errors 0 / warnings 0；55 能力 / 52 主题 / 241 单元 / 36 题 / 5 路线 / 10 前沿 |
| 全指南回归 | `npm run career:check` | 十份指南全部 errors 0 / warnings 0 |
| 报告与覆盖 | `node scripts/career-aiinfra-report.mjs --strict --write`；`node scripts/career-aiinfra-coverage.mjs` | `valid=true`；coverage.md 151 行 |
| 知识理论严格检查 | `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | units 142/142，issues 0，总字符 2,203,576 |
| 内容审计 | `node scripts/systems-audit.mjs` | issues 0；单元长度 min 9,645 / median 13,770 |
| 设计同步 | `npm run docs:sync -- --check` | 通过 |
| Astro/TS 检查 | `npm run check` | 225 文件，0 errors / 0 warnings |
| 静态构建 | `npm run build` | 成功，1491 页 |
| 全站测试 | `npm test` | 102 tests / 102 pass / 0 fail |
| 浏览器/无障碍 | `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`；桌面与 320px、axe 0 violations、公式/进度持久化/11 导航/55 能力/36 题等全部通过 |

## 5. 剩余缺口与限制

以下为已知边界，不影响本次范围内交付完成度：

1. **刻意不做工程实战与 Demo**：未新增可运行训练/推理代码、实验环境或交互式 Demo；检验任务以建模、推导、故障分析、系统设计、方案评审和证据审计为主，实际动手验收需结合使用者所在环境另行安排。
2. **岗位样本范围**：30 条 A 级证据来自 10 家企业、以美国/全球招聘页面为主（含腾讯 1 条），无法代表所有地区、全部公司层级或薪资水平；不同公司 title 与职责映射存在差异，已在调研日志标注“公司特定条件不外推”。
3. **时效性**：FP8/FP4、各厂商加速器规格、推理引擎版本、框架 API 与集群规模数据变化快；指南以机制与判断框架为主，具体版本/参数需按学习时的官方文档复核。
4. **前沿成熟度**：前沿专题中 4 项处于规模试点、2 项仍属早期观察，开放问题的答案随产业实践演进；指南明确标注证据等级与观察信号，不将其表述为稳定结论。
5. **公司专有栈不建模**：未复制任何企业的内部平台架构或专有工具链；岗位页覆盖可迁移的通用能力与边界，企业内部工具需入职后补齐。
6. **持续维护责任**：新增/调整主题或单元后，需按 README 维护规则同步 `coverage.md`、`systems-theory/coverage.md` 与测试计数；共享知识单元变动可能影响其他职业指南的单元总数断言（本次新增 2 个单元已同步更新 Agent Infra 与 RL 指南的期望值）。

## 6. 结论

AI Infra 工程师职业指南已在数据模型、学习路径、面试体系、研究前沿、知识内容补齐、全站集成、文档与验收证据上形成闭环。所有自动门禁与浏览器验收通过；剩余事项主要是范围外的实战训练与随行业演进的内容维护，而非本任务未完成项。
