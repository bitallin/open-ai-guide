# 28 推理优化工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [AI Infra 工程师指南设计](27-ai-infra-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在既有十份指南之后，新增面向「推理优化工程师」的第十一份完整职业指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `inference` 路径升级为 6 个核心阶段、4 个进阶组、2 个前沿组与 14 道面试重点，覆盖 43 个职业主题（路径含先修闭包后为 82 + 23 个主题）。

> 命名区分：本指南使用页面目录 `/careers/inference-engineer/`、数据前缀 `inference-*`、能力 ID 前缀 `IOE-C`、指南库 `src/lib/careers-inference.ts`、进度/收藏 uid `career.inference`、路径 id `inference`；与 AI Infra（`ai-infra-engineer` / `AIC-C` / `aiinfra`）明确区分。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（OpenAI、Thinking Machines、Baseten、Modal、Perplexity、Cohere、Fireworks、Cerebras、Snowflake、Anthropic、SambaNova、腾讯）与 2024–2026 官方技术报告、论文/预印本交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“在给定模型、硬件、SLO 与质量约束下，把请求从网关到 token 流式返回的全路径延迟、goodput 与单位成本做到最优”：负载与性能建模、加速器/内核/编译、KV 与显存治理、批处理/调度/引擎、量化/压缩/质量门禁、解码加速与模型协同、分布式推理/PD/EP/路由、容量/可靠性/经济性与技术判断。
- 与相邻岗位的分工：模型算法/后训练负责训练目标、后训练与模型结构选择；AI Infra/训练平台负责训练系统与集群；推理平台/SRE 负责生产平台控制面与站点可靠性；内核/编译器/硬件团队负责底层内核与硬件；产品/应用/Agent 负责业务与体验；安全/合规负责威胁模型与合规裁决；推理优化工程师负责模型—推理系统的性能、质量—系统收益、容量与成本证据。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/inference-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`inferenceOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向（含 `ai-infra`、`researcher`、`multimodal`、`rl`、`llm-app` 路径映射） |
| `src/data/careers/inference-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、21 个模块、55 项能力（`IOE-C01`…`IOE-C55`）及知识/目标/检验/面试映射，130 条能力依赖（64 硬 / 66 软） |
| `src/data/careers/inference-learning.json` | 7 个学习阶段（S0–S6）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 6 / C 4）、5 条路由规则、6 个综合问题解决剧本（PB1–PB6） |
| `src/data/careers/inference-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/inference-frontier.json` | 10 个前沿专题（F1–F10；mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题与持续学习回路（6 步） |
| `src/data/careers/inference-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；12 题含 KaTeX 公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-inference.ts` | 基于 `career-core.ts` 的推理优化指南配置、校验与导出（`base: careers/inference-engineer/`、`idPattern: /^IOE-C\d{2}$/`、`pathId: inference`、`boundaryOwnKey: inferenceOwns`） |
| `src/components/CareerInferenceDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/systems.json` + 2 个新单元页 | 补齐 `sys.inf.serving.attribution`、`sys.inf.spec.serving`；同步主题页与 systems 审计/理论覆盖 |
| `src/lib/career-core.ts` | 边界类型扩展 `inferenceOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 21 个模块 → 55 项能力（`IOE-C01`…`IOE-C55`）→ 43 个去重知识主题 / 196 个知识单元。
- 领域链：推理负载、数学与性能建模（C01–C07，3 模块）→ 加速器、内核与编译（C08–C14，3 模块）→ KV Cache 与显存治理（C15–C20，2 模块）→ 批处理、调度与推理引擎（C21–C27，2 模块）→ 量化、压缩与精度治理（C28–C34，2 模块）→ 解码加速与模型—系统协同（C35–C41，3 模块）→ 分布式推理与大规模服务（C42–C48，3 模块）→ 容量、可靠性、经济性与技术判断（C49–C55，3 模块）。
- 重要程度：必学 33、重点 18、进阶 3（C14、C31、C34）、选修 1（C47）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 130 条直接能力依赖，无环且不违反学习阶段顺序（64 硬 / 66 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。
- 学习阶段：S0 C01–C07；S1 C08–C16；S2 C17–C24；S3 C25–C34；S4 C35–C39；S5 C42–C53；S6 C40、C41、C54、C55。

## 页面结构

`/careers/` 现为**十一指南**入口（新增推理优化工程师）；`/careers/inference-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-inference.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta` 等组件，并使用专用 `CareerInferenceDomainGraph`。指南写入 `catalog.json`（概览 uid `career.inference`，章节 `career.inference.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.inference"` 记录在本机，收藏 uid 为 `career.inference`。

`/paths/inference/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十一份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染（HTML 转义后替换，`displayMode:false`），公式包裹 `.career-inline-math` 横向滚动容器，兼容 320px 窄屏。

## 校验与测试

- `scripts/career-inference-report.mjs`（`npm run career:inference:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 7 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、43/43 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-inference-coverage.mjs` 生成 `docs/careers/inference-engineer/coverage.md`（55 能力 × 43 主题 × 7 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-inference.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、7 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/12 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 55、知识树 8、先修 SVG、36 题、12 显示公式、矩阵 55 行、6 剧本、3 诊断 tier、7 成果、10 前沿、6 演进、十一指南入口与路径提示。
- `tests/browser.mjs` 增加推理优化桌面/320px 窄屏、收藏/进度持久化、公式（含展开 `D01`）、搜索“推理优化工程师”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 11。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；其他指南测试同步更新共享知识单元总数（新单元使 `career-agent` 402、`career-aiinfra` 243、`career-harness` 293、`career-infra` 205、`career-multimodal` 452、`career-rl` 415）。

## 知识缺口补齐与路径

- 原 `inference` 路径只有 4 个阶段、23 个核心主题；本次升级为 **6 个核心阶段**：单卡基础：数学、架构、GPU 与内核（13 主题）、KV/批处理与推理引擎（6）、压缩/解码与模型结构协同（5）、分布式/MoE 与异构执行（4）、服务指标/容量/可靠性与经济性（4）、应用接口/评估/安全与技术治理（11）——共 43 个核心主题，另有 4 个进阶组（6/10/5/10，共 31 主题）、2 个前沿组（4/4，共 8 主题）与 14 道面试重点；路径共覆盖 82 个主题，先修闭包另含 23 个主题；职业指南 43/43 主题覆盖。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 2 个知识单元并同步 `domains/systems.json`、主题页 `systems/inf/serving.md`、`systems/inf/spec.md` 与 `docs/systems-theory/coverage.md`：
  1. `sys.inf.serving.attribution`（《推理性能归因、优化实验与回归闭环》）：统一指标口径与请求时间瀑布、数量级一致性检查、可证伪假设与证据矩阵、分层/配对/随机顺序 A/B、样本量与多重比较、护栏指标与回归门禁、手算示例与伪代码。
  2. `sys.inf.spec.serving`（《投机解码的生产集成、自适应与收益边界》）：`E[L]`、`cγ`、`v(γ,B,C)` 收益模型，高 batch/长上下文/量化/树验证/流式的成本变化，自适应步数与开关、与连续批处理/CUDA Graph/PD 的集成边界、监控与自动关闭、手算与失效边界。
- 两个单元均通过 systems 理论严格检查（units 144/144，issues 0）与 `systems-audit`（issues 0 / warnings 0）。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 边界类型新增 `inferenceOwns`，不改既有指南数据结构与页面组件。
- 领域建模围绕“负载/SLO/性能模型 → 硬件/内核/编译 → KV/显存 → 调度/引擎 → 量化/压缩/质量 → 解码/模型协同 → 分布式/PD/EP/路由 → 容量/可靠性/TCO/技术判断”链路，而非某个框架 API；把 KV 账本、roofline、goodput、PD 配比、草稿经济学、TCO/能源与隔离治理作为一等能力。
- 证据分层：官方 ATS/招聘接口原文用于职责/边界/流程；官方技术报告、会议/期刊论文与 2024–2026 预印本用于机制、趋势与开放问题；岗位样本的公司特定条件（资历、地点、Rust/CUDA 栈、自研硅片、内部框架）不纳入通用门槛。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；12 道含公式题覆盖 KV/并发、FLOPs/AI、接受率/加速比、M/G/1 排队、有效位宽/单位 token 成本、PD/容量配比与 PD 规划；6 道 D 类全部要求手算与边界检查。
- 面试页行内公式渲染仅服务本指南的 `$...$` 教学内容，不改变其他指南页面与全局 Markdown 渲染；宽度用独立滚动容器约束，先保证窄屏不溢出再保证可读性。
- 安全与治理：多租户隔离、共享 KV/前缀缓存残留、机密推理开销、权重与数据保护作为独立能力；强调推理优化工程师提供性能/容量/隔离落地证据，不替代安全/合规最终裁决。

## 岗位指南（Guide）集成

- 在 `/guides/inference-engineer/` 上线第 11 本完整在线技术书：**10 篇 / 26 章 / 83 页**，正文约 15.4 万汉字（平均 1,852 字/页）。课程设计、写作简报、逐页规格与验收见 [guide-plan](../../careers/inference-engineer/guide-plan.md)、[guide-brief](../../careers/inference-engineer/guide-brief.md)、[guide-spec](../../careers/inference-engineer/guide-spec.json)、[guide-final-report](../../careers/inference-engineer/guide-final-report.md)。
- 十篇顺序：岗位认知 → 负载、数学与测量 → 硬件、内核与编译 → KV 与显存治理 → 批处理、调度与引擎 → 量化、压缩与质量 → 解码加速与负载协同 → 分布式与大规模服务 → 容量、可靠性与治理 → 研究前沿、面试与综合挑战。
- 复用 `books.json`、`src/lib/guides.ts`、Guide 页面/组件/搜索/进度，无推理岗位专属组件或路由；仅新增 `public/guides/inference-optimization-map.svg` 与 `books.json` 书籍条目。`scripts/guide-report.mjs` 新增 `inference-engineer` 配置，`npm run guide:report:inference` / `guide:lint:inference` 可独立复跑。
- 覆盖门禁：55/55 能力、43/43 职业主题、36/36 面试题、10/10 前沿专题；每页 ≥1100 汉字、1 个 Insight、Warning/Compare、Reflection、Exercise、FurtherReading 与 2 条以上 atoms；83 页全部通过。
- 教学设计：以 Aurora 平台与 Atlas 模型族为贯穿案例（Atlas-8B/70B/MoE/Reasoner/VL）；每页一个核心问题 + 可手算例子 + 边界 + 练习；两个综合挑战对应“把 P99 打回 SLO”与“质量回退与流量突增”。实践为离线可复算的账本、配置与压测设计，不依赖特定 GPU 或框架版本。
- 测试：`tests/guides.test.mjs` 增加推理书的结构、组件、构建页与 catalog 断言；`tests/browser.mjs` 增加桌面/320px 的目录、进度、Mermaid、Figure、KaTeX、收藏与搜索检查；`/guides/` 已上线书目断言更新为 11 本。
- 维护：页面修改后运行 `npm run guide:lint:inference`、`node scripts/guide-report.mjs --role inference-engineer --strict --write`、`npm run guide:check`；新增/删除页面同步 `books.json`、测试中的 83 页断言与浏览器检查；外部引用应可回溯到 `sources.json` 或写作简报中的核验来源。
