# 26 多模态算法工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [大模型算法研究员指南设计](25-researcher-career-guide.md)

> 岗位指南（完整技术书）见 `/guides/multimodal-engineer/`：10 篇 / 25 章 / 98 页，验收见 [guide-final-report.md](../careers/multimodal-engineer/guide-final-report.md)。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在八份指南之后，新增面向「多模态算法工程师」的第九份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `multimodal` 路径升级为覆盖全部职业主题的 5 个核心阶段、5 个进阶组与 2 个前沿组。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（Greenhouse/Ashby ATS、企业招聘页与腾讯招聘接口）、官方技术报告与 2024–2026 论文/预印本交叉建模。
- 聚焦“把图像/视频/音频/文本信号转成可训练、可评估、可部署的多模态能力”的岗位能力面：数学/信号/优化、模态编码器、跨模态对齐与多模态预训练、VLM 理解、生成与统一多模态、多模态评估与安全、多模态数据与训练系统、具身/交互/领域扩展、工程判断与协作；不把纯数据标注/运营、通用预训练/后训练/RL 算法、推理平台工程、独立安全/政策裁决或产品交付当作核心职责。
- 与预训练/后训练/RL/评估安全/Infra/数据/Agent/具身团队的分工：预训练负责文本基座与训练框架；后训练负责通用 SFT/偏好配方；RL 工程师负责 RL 机制与系统；评估安全提供独立测量与红队；Infra 负责集群/引擎/SLA；数据团队负责数据资产与清洗；多模态算法工程师负责视觉/音频编码器、连接器、多模态数据配方、跨模态对齐、VLM/生成/统一模型、多模态 RL 后训练、多模态评估与安全、视觉 token 压缩与 EPD 服务，以及模态干扰与成本判断。
- 样本集中于美国头部模型实验室与 AI 公司（OpenAI、Anthropic、Cohere、Thinking Machines、Google/DeepMind、NVIDIA、Perplexity）及中国腾讯（混元、微信、光子、企业微信），不外推为全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/multimodal-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`multimodalOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/multimodal-model.json` | 四级资历标准（L1–L4 均含边界）、9 个能力领域、22 个模块、57 项能力（MME-C01…MME-C57）及知识/目标/检验/面试映射，109 条能力依赖（48 硬 / 61 软） |
| `src/data/careers/multimodal-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 7 / C 3）、6 个综合问题解决剧本 |
| `src/data/careers/multimodal-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/multimodal-frontier.json` | 10 个前沿专题（mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/multimodal-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；11 题含 KaTeX 公式，其中 6 道推导题全部含公式） |
| `src/lib/careers-multimodal.ts` | 基于 `career-core.ts` 的多模态指南配置、校验与导出（`base: careers/multimodal-engineer/`、`idPattern: /^MME-C\d{2}$/`、`pathId: multimodal`、`boundaryOwnKey: multimodalOwns`） |
| `src/components/CareerMultimodalDomainGraph.astro` | 9 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/{core,eval}.json` + 5 个新单元页 | 补齐 `core.mm.vision.compress`、`core.mm.vlm.data`、`core.mm.video.world`、`core.mm.unified.rl`、`ev.safe.multimodal.injection`；新增 60+ 条来源并挂接主题/单元 |
| `src/lib/career-core.ts` | 边界类型扩展 `multimodalOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 9 个能力领域 → 22 个模块 → 57 项能力（MME-C01…MME-C57）→ 100 个知识主题 / 450 个能力—主题映射单元（与 `s.units` 一致）。
- 领域链：数学、信号与优化基础（C01–C06）→ 模态表征与编码器（C07–C13）→ 跨模态对齐与多模态预训练（C14–C21）→ 视觉语言模型与多模态理解（C22–C28）→ 生成模型与统一多模态（C29–C36）→ 多模态评估与安全（C37–C42）→ 多模态数据与训练系统（C43–C47）→ 具身、交互与领域扩展（C48–C53）→ 工程判断、协作与前沿（C54–C57）。
- 重要程度：必学 27、重点 24、进阶 3、选修 3。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 109 条直接能力依赖，无环且不违反学习阶段顺序（48 硬 / 61 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 现为**九指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程、大模型算法研究员、多模态算法工程师）；`/careers/multimodal-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-multimodal.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerMultimodalDomainGraph`。指南写入 `catalog.json`（概览 uid `career.multimodal`，章节 `career.multimodal.<slug>`）与搜索默认推荐；阶段门禁以 `data-stage="career.multimodal"` 记录在本机，收藏 uid 为 `career.multimodal`。

`/paths/multimodal/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第九份指南。

## 校验与测试

- `scripts/career-multimodal-report.mjs`（`npm run career:multimodal:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、100/100 职业主题被路径或先修闭包覆盖。
- `scripts/career-multimodal-coverage.mjs` 生成 `docs/careers/multimodal-engineer/coverage.md`。
- `tests/career-multimodal.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 57、知识树 9、先修 SVG、题数 36、11 个公式、矩阵 57 行、6 个剧本、3 个诊断 tier、8 个成果、10 个前沿、6 个演进阶段、九指南入口与路径提示。
- `tests/browser.mjs` 增加多模态指南桌面/320px 窄屏、收藏/进度持久化、公式、搜索、axe 可访问性检查；`/careers/` 卡片数断言更新为 9。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `multimodal` 路径只有 3 阶段 23 个核心主题；本次升级为 **5 个核心阶段**（`foundations` 33 主题、`modality-alignment` 17、`vlm-understanding` 27、`generation-unified` 10、`eval-safety` 27；共 114 个核心主题）+ 5 个进阶组（多模态训练与推理系统 24；多模态 Agent、计算机使用与实时交互 14；多模态检索、文档与 RAG 13；具身智能、世界模型与 3D 3；安全对齐、可解释性与产品治理 10）+ 2 个前沿组（多模态研究前沿与开放问题 8；多智能体、自进化与前沿扩展 8）+ 16 道面试重点，覆盖职业指南全部 100 个主题；先修闭包重算后为 0（全部 `requires` 已在核心阶段内）。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 5 个知识单元并同步 `domains/core.json`、`domains/eval.json` 与主题页 `core/mm/vision.md`、`core/mm/vlm.md`、`core/mm/video.md`、`core/mm/unified.md`、`eval/safe/multimodal.md` 及 `docs/core-theory/coverage.md`、`docs/eval-theory/coverage.md`：
  1. `core.mm.vision.compress`（《视觉 token 压缩与多模态推理效率》）；
  2. `core.mm.vlm.data`（《多模态数据配方与训练阶段：图文对、交错语料、合成描述与配比》）；
  3. `core.mm.video.world`（《长视频生成、可控性与世界模型：时空一致性、记忆与交互式模拟》）；
  4. `core.mm.unified.rl`（《统一多模态模型的强化学习：理解 RLVR、生成偏好优化与统一奖励》）；
  5. `ev.safe.multimodal.injection`（《视觉提示注入、跨模态越狱与防御：攻击面、红队与安全后训练》）。
- 5 个单元分别补足：视觉 token 压缩与推理效率；多模态数据配方与训练阶段；长视频/可控生成/世界模型；统一多模态 RL；视觉注入/跨模态越狱与防御；均通过 core/eval 理论严格检查与内容审计 0 issues。
- 新增 60+ 条经 arXiv API 核验的来源（总计 1,658），全部被主题/单元引用。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 的边界类型新增 `multimodalOwns`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“数学与信号→模态编码器→对齐预训练→VLM 理解→生成统一→评估安全→数据系统→具身扩展→工程判断”链路，而非某个模型或框架 API；把视觉 token 成本、数据配方、视觉必要性、奖励 hack、视觉注入与 EPD 服务作为一等能力。
- 证据分层：官方 ATS/招聘接口原文用于职责/边界/流程；官方技术报告、期刊/会议论文与 2024–2026 预印本用于机制、趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（CLIP InfoNCE 梯度/温度、视觉 token/KV/FLOPs、DDPM/流匹配/CFG、GRPO 优势/KL 最优、Q-Former 复杂度、样本量/McNemar）。
- 安全与治理：视觉提示注入、跨模态越狱、伪造 UI/Agent 视觉定位劫持、隐私/许可/内容溯源作为独立能力模块，并强调多模态算法工程师负责把攻击面、防御层次、残余风险与成本显式化并可复核，不替代产品/政策/法务的最终接受决定。
