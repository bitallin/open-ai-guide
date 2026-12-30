# 25 大模型算法研究员职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [强化学习工程师指南设计](24-rl-career-guide.md)

> 岗位指南（完整技术书）见 `/guides/researcher/`：10 篇 / 21 章 / 92 页，验收见 [guide-final-report.md](../careers/researcher/guide-final-report.md)。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在七份指南之后，新增面向「大模型算法研究员」的第八份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `researcher` 路径升级为覆盖全部职业主题的 5 个核心阶段、5 个进阶组与 2 个前沿组。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（Greenhouse/Ashby ATS、企业招聘页与腾讯招聘接口）、官方技术报告与 2024–2026 论文/预印本交叉建模。
- 聚焦“把开放现象转成可证伪研究问题、设计干净实验、做统计与外推、形成可复用结论”的岗位能力面：数学/学习理论/优化、架构与预训练科学、后训练与对齐、推理/RL/测试时计算、机制可解释性、评估测量科学、研究设计与实验科学、研究自动化、前沿扩展与协同设计；不把纯工程实现、产品交付、平台 SLA、标注运营或法务政策当作核心职责。
- 与预训练/后训练/RL/对齐与可解释性/评估安全/Infra/数据工程及多模态应用团队的分工：预训练负责基座训练与数据配方工程化；后训练负责 SFT/偏好数据与发布配方；RL 工程师负责 RL 机制、系统与训练评估；评估安全提供独立测量与红队；Infra 负责集群/引擎/SLA；数据团队负责数据资产与清洗；研究员负责问题定义、假设、实验设计、机制解释、统计推断与结论边界，以及对能力/安全风险的研究判断。
- 样本集中于美国头部模型实验室与 AI 公司（Anthropic、OpenAI、Cohere、Thinking Machines、Mercor、Perplexity、Scale AI）及中国腾讯（混元、微信、腾讯云），不外推为全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/researcher-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`researcherOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/researcher-model.json` | 四级资历标准（L1–L4 均含边界）、9 个能力领域、19 个模块、57 项能力（RSR-C01…RSR-C57）及知识/目标/检验/面试映射，130 条能力依赖（59 硬 / 71 软） |
| `src/data/careers/researcher-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 7 / C 3）、6 个综合问题解决剧本 |
| `src/data/careers/researcher-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/researcher-frontier.json` | 10 个前沿专题（mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/researcher-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；11 题含 KaTeX 公式，其中 6 道推导题全部含公式） |
| `src/lib/careers-researcher.ts` | 基于 `career-core.ts` 的研究员指南配置、校验与导出（`base: careers/researcher/`、`idPattern: /^RSR-C\d{2}$/`、`pathId: researcher`、`boundaryOwnKey: researcherOwns`） |
| `src/components/CareerResearcherDomainGraph.astro` | 9 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/{core,eval}.json` + 5 个新单元页 | 补齐 `ev.res.method.agenda`、`core.pretrain.mixture.attribution`、`core.reasoning.tts.scaling`、`core.rl.theory.generalization`、`core.posttrain.peft.merging`；新增 15 条来源并挂接主题/单元 |
| `src/lib/career-core.ts` | 边界类型扩展 `researcherOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 9 个能力领域 → 19 个模块 → 57 项能力（RSR-C01…RSR-C57）→ 110 个知识主题 / 493 个能力—主题映射单元（与 `s.units` 一致）。
- 领域链：数学与理论工具（C01–C06）→ 模型架构与预训练科学（C07–C17）→ 后训练与对齐算法（C18–C22）→ 推理、RL 与测试时计算（C23–C29）→ 可解释性与模型机制（C30–C33）→ 评估与测量科学（C34–C41）→ 研究设计与实验科学（C42–C49）→ 研究自动化与科学发现（C50–C52）→ 前沿扩展与协同设计（C53–C57）。
- 重要程度：必学 28、重点 24、进阶 1、选修 4。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 130 条直接能力依赖，无环且不违反学习阶段顺序（59 硬 / 71 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 现为**九指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程、大模型算法研究员、多模态算法工程师）；`/careers/researcher/` 有 11 个章节页面：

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

页面由 `src/lib/careers-researcher.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerResearcherDomainGraph`。指南写入 `catalog.json`（概览 uid `career.researcher`，章节 `career.researcher.<slug>`）与搜索默认推荐；阶段门禁以 `data-stage="career.researcher"` 记录在本机，收藏 uid 为 `career.researcher`。

`/paths/researcher/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第九份指南。

## 校验与测试

- `scripts/career-researcher-report.mjs`（`npm run career:researcher:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、110/110 职业主题被路径或先修闭包覆盖。
- `scripts/career-researcher-coverage.mjs` 生成 `docs/careers/researcher/coverage.md`。
- `tests/career-researcher.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 57、知识树 9、先修 SVG、题数 36、11 个公式、矩阵 57 行、6 个剧本、3 个诊断 tier、8 个成果、10 个前沿、6 个演进阶段、九指南入口与路径提示。
- `tests/browser.mjs` 增加研究员指南桌面/320px 窄屏、收藏/进度持久化、公式、搜索、axe 可访问性检查；`/careers/` 卡片数断言更新为 8。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `researcher` 路径只有 4 阶段 23 个核心主题；本次升级为 **5 个核心阶段**（`foundations` 29 主题、`arch-pretrain` 26、`posttrain-reasoning` 31、`interpretability-safety` 7、`evaluation-science` 20；共 113 个核心主题）+ 5 个进阶组（多模态与统一表示 8；Agent 能力、工具与长时程 6；算法—系统协同设计 9；推理经济性与服务约束 6；安全、隐私与前沿风险 2）+ 2 个前沿组（开放研究议程 4；自动研究、自进化与多智能体前沿 4）+ 16 道面试重点，覆盖职业指南全部 110 个主题；先修闭包重算后为 0（全部 `requires` 已在核心阶段内）。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 5 个知识单元并同步 `domains/core.json`、`domains/eval.json` 与主题页 `core/pretrain/mixture.md`、`core/reasoning/tts.md`、`core/rl/theory.md`、`core/posttrain/peft.md`、`eval/res/method.md` 及 `docs/core-theory/coverage.md`、`docs/eval-theory/coverage.md`：
  1. `ev.res.method.agenda`（《研究品味、议程设定与项目组合》）；
  2. `core.pretrain.mixture.attribution`（《数据归因、影响函数与配比反事实》）；
  3. `core.reasoning.tts.scaling`（《测试时扩展律与计算最优分配》）；
  4. `core.rl.theory.generalization`（《RL 泛化、多样性与能力边界》）；
  5. `core.posttrain.peft.merging`（《模型合并与权重空间迁移》）。
- 5 个单元分别补足：研究品味/议程/组合与 LLM 选题评测；数据归因与影响函数；测试时扩展律与预算分配；RLVR 泛化/多样性与能力边界；模型合并与权重空间迁移；均通过 core/eval 理论严格检查与内容审计 0 issues。
- 新增 15 条经 arXiv API 核验的来源（总计 1,605），全部被主题/单元引用。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 的边界类型新增 `researcherOwns`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“数学→架构预训练→后训练→推理 RL→可解释性→评估测量→研究科学→自动研究→前沿扩展与安全”链路，而非某篇论文或框架 API；把可证伪性、统计功效、数据归因、评估元科学、可复现与科研诚信作为一等能力。
- 证据分层：官方 ATS/招聘接口原文用于职责/边界/流程；官方技术报告、期刊/会议论文与 2024–2026 预印本用于机制、趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（Scaling 最优配比、DPO、pass@k/置信区间、Adam/临界批、BPB/压缩、样本量/McNemar）。
- 安全与治理：可解释性与机制审计、CoT 监控与 AI Control、科研诚信与双重用途、前沿风险作为独立能力模块，并强调研究员负责把假设、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终接受决定。
