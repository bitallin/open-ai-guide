# 推理优化工程师职业指南 · 最终报告

- 完成日期：2026-12-26
- 状态：**已完成并通过全部验收门禁**
- 岗位：推理优化工程师 / Inference Optimization Engineer（页面 slug：`inference-engineer`；路径 id：`inference`；本机进度/收藏 uid：`career.inference`）
- 边界声明：按要求**不建设工程实战、可运行代码或 Demo**，聚焦理论能力、定量建模能力、分析能力与专业判断能力。

## 1. 交付摘要

已将站内原有 4 阶段、23 核心主题的 `inference` 岗位路径，扩展为完整职业指南：岗位调研 → 能力模型 → 学习体系 → 面试体系 → 研究前沿 → 知识缺口补齐 → 路径升级 → 全站集成 → 验收证据。所有知识正文复用全站唯一主题/单元；缺口回到所属 `systems` 知识方向补写，岗位页只解释“为什么学、顺序、深度、如何验收、如何组合”。

| 维度 | 交付结果 |
| --- | --- |
| 岗位调研 | 30 条 A 级企业官方岗位原文，来自 12 家组织（OpenAI 3、Thinking Machines 2、Baseten 4、Modal 2、Perplexity 1、Cohere 2、Fireworks 1、Cerebras 3、Snowflake 1、Anthropic 4、SambaNova 2、腾讯 5）；另结合 2024–2026 官方技术报告/论文；并对照 Stanford CS149/CS336、CMU 15-442/15-642、MIT 6.172/6.5940 与 GPU MODE 等公开课程校准学习顺序；区分行业通用能力与公司/岗位特定条件；记录于 [research-log.md](research-log.md) |
| 能力模型 | 8 个能力领域 → 21 个模块 → 55 项能力（`IOE-C01`–`IOE-C55`）；四级资历 L1–L4；130 条依赖边（64 硬 / 66 软，无环且阶段顺序一致）；重要度：必学 33 / 重点 18 / 进阶 3 / 选修 1 |
| 知识映射 | 43 个去重知识主题、196 个知识单元；每项能力映射 3–5 个已发布主题、陈述、学习目标、检验任务、常见失败、阶段与面试题；43/43 主题被路径或先修闭包覆盖并已发布 |
| 学习体系 | 7 个学习阶段 S0–S6；5 条不同背景路线（22–30 / 14–20 / 16–22 / 12–18 / 12–18 周）；15 题起点诊断（A 5 / B 6 / C 4）与 5 条路由规则；6 个综合问题解决剧本 PB1–PB6；五类成果（解释/推导/分析/比较/判断）与阶段门禁 |
| 面试体系 | 6 类 × 6 题 = 36 题（基础、指标与估算 F；原理与机制 P；推导与定量 D；场景诊断 S；系统设计 SD；深入追问 FU）；12 题含 KaTeX 公式，6 道推导题全部含公式、代入与手算；每题含考察意图、结构化答案、关键点、追问、陷阱、主题与来源；36 题全部被能力引用 |
| 技术演进与前沿 | 6 个演进阶段 E1–E6、4 条并行路线与阅读方法；10 个前沿专题（主流 4 / 试点 4 / 观察 2），均含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路 |
| 知识缺口补齐 | 新增 2 个系统单元：`sys.inf.serving.attribution`（《推理性能归因、优化实验与回归闭环》）与 `sys.inf.spec.serving`（《投机解码的生产集成、自适应与收益边界》）；同步领域数据、主题页、理论覆盖与审计 |
| 岗位路径升级 | `inference`：6 个核心阶段（43 核心主题）+ 4 个进阶组（31 主题）+ 2 个前沿组（8 主题）+ 14 道面试重点；覆盖 82 个主题，先修闭包另含 23 个主题；职业指南 43/43 主题覆盖 |
| 站点集成 | `/careers/inference-engineer/` 11 个章节页面与专用 8 领域依赖图；`/careers/` 十一指南入口；`/paths/inference/` 指南提示；`catalog.json` 12 条 `career.inference*`；搜索默认推荐；收藏/进度 uid `career.inference`；`npm run career:inference:*` 校验与报告 |
| 测试与文档 | 8 项推理专用 Node 测试；全站 110 项测试全部通过；浏览器桌面/320px/axe 验收通过；执行计划、任务清单、调研日志、缺口审计、覆盖清单、验收记录、设计文档 28 与本 README |

### 能力领域与依赖链

| 领域 | 名称 | 能力范围 | 模块数 |
| --- | --- | --- | --- |
| `workload` | 推理负载、数学与性能建模 | C01–C07 | 3 |
| `hardware` | 加速器、内核与编译 | C08–C14 | 3 |
| `kv` | KV Cache 与显存治理 | C15–C20 | 2 |
| `engine` | 批处理、调度与推理引擎 | C21–C27 | 2 |
| `quant` | 量化、压缩与精度治理 | C28–C34 | 2 |
| `decode` | 解码加速与模型—系统协同 | C35–C41 | 3 |
| `distributed` | 分布式推理与大规模服务 | C42–C48 | 3 |
| `serving` | 容量、可靠性、经济性与技术判断 | C49–C55 | 3 |

领域递进与依赖：负载/SLO/性能模型 → 加速器/内核/编译 → KV/分页/缓存 → 批处理/调度/引擎 → 量化/压缩/质量门禁 → 解码加速/模型结构协同 → 分布式/PD/EP/路由 → 容量/可靠性/TCO/技术判断。依赖图无环且不违反学习阶段顺序。

### 学习阶段

| 阶段 | 主题 | 能力数 |
| --- | --- | --- |
| S0 推理问题、负载与性能模型 | C01–C07 | 7 |
| S1 单卡执行：硬件、内核与 KV | C08–C16 | 9 |
| S2 显存治理、调度与引擎 | C17–C24 | 8 |
| S3 引擎集成、量化与压缩 | C25–C34 | 10 |
| S4 解码加速与模型—系统协同 | C35–C39 | 5 |
| S5 分布式、容量、可靠性与成本 | C42–C53 | 12 |
| S6 推理场景扩展、治理与技术判断 | C40、C41、C54、C55 | 4 |

## 2. 交付文件地图

### 2.1 数据与代码

- `src/data/careers/inference-profile.json`：岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`inferenceOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级证据、6 个职业方向（`ai-infra` / `researcher` / `multimodal` / `rl` / `llm-app` 路径映射）。
- `src/data/careers/inference-model.json`：四级资历标准、8 领域 / 21 模块 / 55 能力 / 43 主题 / 196 单元、130 条依赖边。
- `src/data/careers/inference-learning.json`：7 阶段、五类成果、门禁、5 条路线、15 题诊断、5 条路由、6 个剧本。
- `src/data/careers/inference-evolution.json`、`src/data/careers/inference-frontier.json`：演进与前沿。
- `src/data/careers/inference-interview/{meta,foundations,principles,derivations,scenarios,system-design,followups}.json`：36 题、评分元数据与参考答案。
- `src/lib/careers-inference.ts`、`src/lib/career-core.ts`：指南配置、校验与边界类型扩展（`inferenceOwns`）。
- `src/components/CareerInferenceDomainGraph.astro`：8 领域依赖 SVG 图。
- `src/pages/careers/inference-engineer/{index,competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}.astro`：11 个页面。
- 面试页在保存原始来源文本的同时，对 `answer`/`keyPoints` 等字段做行内 KaTeX 渲染（`displayMode:false`、HTML 转义、长公式独立横向滚动），避免窄屏溢出并保留公式可读性。
- 全站接入：`src/pages/careers/index.astro`（十一指南 hub）、`src/pages/paths/[slug].astro`（路径页指南卡）、`src/pages/catalog.json.ts`（`career.inference` 与章节条目）、`src/lib/search.ts`（默认推荐 `career.inference` / `path.inference`）。

### 2.2 知识内容与路径

- `src/content/handbook/systems/inf/serving/attribution.md`（`sys.inf.serving.attribution`）。
- `src/content/handbook/systems/inf/spec/serving.md`（`sys.inf.spec.serving`）。
- `src/data/knowledge/domains/systems.json`：两个新单元的定义、摘要、关键点与来源；`sys.inf.serving`、`sys.inf.spec` 各 6 个单元。
- `src/data/knowledge/paths.json`：升级后的 `inference` 路径（6 核心阶段 + 4 进阶组 + 2 前沿组 + 14 面试重点）与重算的先修闭包。
- `src/content/handbook/systems/inf/serving.md`、`src/content/handbook/systems/inf/spec.md`：单元表、SVG 阅读图、阅读路线、成果与清单同步。
- `docs/systems-theory/coverage.md`：由 `theory-report` 自动重写。

### 2.3 脚本、测试与文档

- 脚本：`scripts/career-inference-report.mjs`、`scripts/career-inference-coverage.mjs`；`package.json` 注册 `career:inference:check` / `career:inference:report` 并纳入 `career:check` / `career:report`。
- 测试：`tests/career-inference.test.mjs`（8 项）；`tests/browser.mjs` 增加推理优化桌面/窄屏/axe/进度持久化/搜索检查；更新全站十一指南 hub 计数与共享单元总数断言。
- 文档：本目录 `PLAN.md`、`tasks.json`、`README.md`、[research-log.md](research-log.md)、[gap-audit.md](gap-audit.md)、[coverage.md](coverage.md)、[qa-log.md](qa-log.md)、`final-report.md`；`docs/design/28-inference-career-guide.md`、`docs/design/18-career-guide.md`、`docs/design/10-knowledge-system.md`（自动同步）、根目录 `README.md`。
- 调研/构建产物（本地工作产物，`output/` 不入库）：`output/research/inference-jobs.json`（30 条岗位元数据）、`output/research/inference-jobs-raw.json`（岗位原文）、`output/career-inference-report.json`、`output/inference-build.log`；浏览器截图 `output/playwright/career-inference-*.png` 与 `narrow-inference-career.png`。

## 3. 覆盖清单

逐能力“能力 → 领域 → 重要度 → 主题数/单元数 → 核心主题”、逐主题“主题 → 最高重要度 → 关联能力 → 单元数 → 路径覆盖”、阶段成果、5 条路线、诊断/剧本、36 题分类与 10 个前沿专题，见 **[coverage.md](coverage.md)**（由脚本从数据自动生成，142 行）。

关键一致性结论：

- **规模**：8 领域 / 21 模块 / 55 能力 / 43 主题 / 196 单元 / 130 依赖边（64 硬·66 软）。
- **覆盖**：55/55 能力具备 ≥3 个已发布主题、目标、检验、失败模式、阶段与面试题；43/43 职业主题被 `inference` 路径或先修闭包覆盖；12 道公式题、6 道 D 类推导题、36 题全部引用。
- **边界**：主责请求级性能建模与归因、KV/显存治理、批处理/调度、量化/压缩、解码加速、分布式推理、容量/可靠性/TCO 与技术路线；明确区分模型算法/后训练、AI Infra/训练平台、平台/SRE、内核/编译/硬件团队、产品/应用、硬件/云厂商与安全/合规裁决。
- **知识补齐位置**：推理性能归因与实验闭环、投机解码生产经济学分别回补到 `systems` 知识域 `sys.inf.serving` 与 `sys.inf.spec` 的唯一单元；岗位页只引用主题并解释学习理由、顺序与验收。

## 4. 验收证据摘要

完整命令输出、失败修复记录与浏览器断言见 **[qa-log.md](qa-log.md)**。

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| 指南数据校验 | `npm run career:inference:check` | errors 0 / warnings 0；55 能力 / 43 主题 / 196 单元 / 36 题 / 5 路线 / 10 前沿 |
| 全指南回归 | `npm run career:check` | 11 份指南全部 errors 0 / warnings 0 |
| 报告与覆盖 | `node scripts/career-inference-report.mjs --strict --write`；`node scripts/career-inference-coverage.mjs` | `valid=true`；依赖 130（硬 64/软 66）；路径对齐 43/43；来源 321（近五年 232）；生成 `coverage.md` 142 行 |
| 知识理论严格检查 | `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | expected 179 / present 179；topics 31/31；units 144/144；issues 0；totalChars 2,222,655 |
| 内容审计 | `node scripts/systems-audit.mjs --write` | issues 0；warnings 0；单元长度 min 8,788 / median 13,712 / max 24,745 |
| 设计同步 | `npm run docs:sync -- --check` | 通过 |
| Astro/TS 检查 | `npm run check` | 240 文件，0 errors / 0 warnings / 39 hints |
| 静态构建 | `npm run build` | 成功，1,504 页（1m30s） |
| 全站测试 | `npm test` | 110 tests / 110 pass / 0 fail |
| 浏览器/无障碍 | `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`；桌面与 320px、axe 0 violations、公式、进度持久化、11 导航、55 能力、36 题、搜索等全部通过 |

## 5. 剩余缺口与限制

以下为已知边界，不影响本次范围内交付完成度：

1. **刻意不建工程实战与 Demo**：未新增可运行推理服务、内核、量化工具或交互式 Demo；检验任务以建模、推导、诊断、系统设计、方案评审和证据审计为主，真实环境中的压测/调优需在使用者所在平台另行安排。
2. **岗位样本范围**：30 条 A 级证据来自 12 家组织的官方招聘页面，以美国头部 AI 实验室/推理平台为主并含腾讯 5 条，无法代表所有地区、行业、资历与薪酬；不同公司 title 与职责映射有差异，公司特定技术栈与自研硬件已在调研日志中标注“不外推”。
3. **时效性**：推理引擎版本（vLLM/SGLang/TensorRT-LLM）、GPU/NPU 规格、FP8/FP4 与 KV 量化支持、前沿论文和产品形态变化快；指南以机制与判断框架为主，具体版本/参数需按学习时官方文档复核。
4. **前沿成熟度**：10 个前沿专题中 4 个为规模试点、2 个为早期观察，开放问题的答案会随产业实践演进；指南标注证据等级、观察信号与失败条件，不把论文峰值表述为普适结论。
5. **公司专有栈不建模**：未复制任何企业内部推理平台、框架修改或专有硬件路径；岗位页覆盖可迁移的通用能力和边界，企业内部工具需入职后补齐。
6. **维护耦合**：新增/调整共享知识单元会改变其他职业指南的单元总数断言；本次新增 2 个单元已同步更新 6 份指南的测试计数。后续新增单元须按 README 维护规则同步 `coverage.md`、`docs/systems-theory/coverage.md`、主题页与相关测试。

## 6. 结论

推理优化工程师职业指南已在岗位调研、能力模型、学习体系、面试体系、研究前沿、知识缺口补齐、路径升级、全站集成、测试与验收文档上形成闭环。全部自动门禁与浏览器验收通过；剩余事项主要是范围外的实战训练与随行业演进的内容维护，而非本任务未完成项。
