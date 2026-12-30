# 23 大模型后训练工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [大模型数据工程师指南设计](22-data-engineer-career-guide.md)

岗位指南（完整技术书）见 `/guides/posttrain-engineer/`：10 篇 / 22 章 / 80 页，验收见 [guide-final-report.md](../careers/posttrain-engineer/guide-final-report.md)。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在前五份指南之后，新增面向「大模型后训练工程师」的第六份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `posttraining` 路径升级为覆盖全部职业主题的 6 个核心阶段路径。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 27 条 A 级企业官方岗位样本（Greenhouse/Ashby ATS）、官方技术报告与 2024–2026 论文/预印本交叉建模。
- 聚焦“在给定基座、数据与系统约束下，通过 SFT、偏好优化、奖励建模、RLHF/DPO、RLVR、Agentic RL 与安全对齐，把基座塑造成可靠、可评估、行为可控的模型与 Agent”的岗位能力面；不把预训练架构、通用 RL 理论、数据工程、评估/安全研究或产品/应用工程当作核心职责。
- 与预训练/数据/评估安全/训练推理 Infra/Agent Harness/产品/法务的分工：预训练决定基座能力上限与 mid-training；数据工程负责数据资产与管线；评估/安全团队提供独立测量、红队与政策；Infra 负责训练/rollout 平台；Harness/应用负责运行时与产品交互；后训练工程师负责行为规范、配方/数据/奖励/验证器/环境、RL 训练、评估与发布证据。
- 样本集中于美国头部模型实验室与 AI 公司（Anthropic、OpenAI、Cohere、Thinking Machines、Perplexity、Scale AI、Mercor），不外推为中国/欧洲全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/posttrain-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`posttrainOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、27 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/posttrain-model.json` | 四级资历标准（L1–L4 均含边界）、9 个能力领域、19 个模块、49 项能力（PTC-C01…PTC-C49）及知识/目标/检验/面试映射，111 条能力依赖（40 硬 / 71 软） |
| `src/data/careers/posttrain-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 7 / C 3）、6 个综合问题解决剧本 |
| `src/data/careers/posttrain-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/posttrain-frontier.json` | 10 个前沿专题（mainstream 3 / pilot 5 / watch 2），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/posttrain-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；6 道推导题含 KaTeX 公式） |
| `src/lib/careers-posttrain.ts` | 基于 `career-core.ts` 的后训练指南配置、校验与导出（`base: careers/posttrain-engineer/`、`idPattern: /^PTC-C\d{2}$/`、`pathId: posttraining`、`boundaryOwnKey: posttrainOwns`） |
| `src/components/CareerPosttrainDomainGraph.astro` | 9 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/core.json` + `systems.json` + 3 个新单元页 | 补齐 `core.posttrain.behavior.persona`、`core.posttrain.eval.continual`、`sys.train.data.posttrain`；新增 26 条来源并挂接主题/单元 |

## 能力模型

- 9 个能力领域 → 19 个模块 → 49 项能力（PTC-C01…PTC-C49）→ 82 个知识主题 / 369 个能力—主题映射单元（跨能力去重为全站唯一正文；与 `s.units` 一致）。
- 领域链：后训练战略、行为规范与实验（C01–C04）→ 监督微调与参数高效适配（C05–C09）→ 偏好数据与奖励建模（C10–C15）→ RLHF 与偏好优化（C16–C21）→ 推理与验证器强化学习（C22–C27）→ Agent 与在线能力后训练（C28–C33）→ 安全对齐与模型行为（C34–C39）→ 评估、发布与训练系统（C40–C47）→ 领域扩展：Mid-training 与多模态（C48–C49）。
- 重要程度：必学 30、重点 16、进阶 2、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 111 条直接能力依赖，无环且不违反学习阶段顺序（40 硬 / 71 软）；跨领域 64 条边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 现为**六指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程）；`/careers/posttrain-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-posttrain.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerPosttrainDomainGraph`。指南写入 `catalog.json`（概览 uid `career.posttrain`，章节 `career.posttrain.<slug>`）与搜索默认推荐，但不覆盖“大模型后训练工程师”对岗位路径的导航意图；阶段门禁以 `data-stage="career.posttrain"` 记录在本机，收藏 uid 为 `career.posttrain`。

`/paths/posttraining/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第六份指南。

## 校验与测试

- `scripts/career-posttrain-report.mjs`（`npm run career:posttrain:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、82/82 职业主题被路径或先修闭包覆盖。
- `scripts/career-posttrain-coverage.mjs` 生成 `docs/careers/posttrain-engineer/coverage.md`。
- `tests/career-posttrain.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 49、知识树 9、先修 SVG、题数 36、6 个公式、矩阵 49 行、6 个剧本、3 个诊断 tier、8 个成果、10 个前沿、6 个演进阶段、六指南入口与路径提示。
- `tests/browser.mjs` 增加后训练指南桌面/320px 窄屏、收藏/进度持久化、公式、搜索、axe 可访问性检查；`/careers/` 卡片数断言更新为 6。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `posttraining` 路径为 4 个阶段、8 个面试重点；本次升级为 **6 个核心阶段**（`sft-eval` 11 主题、`preference-reward` 13、`rlhf-dpo` 8、`reasoning-agentic` 10、`agentic-safety` 13、`production-systems` 8；共 63 个核心主题）+ 3 个进阶组（Mid-training、合成与数据配方 4；多模态、语音与领域后训练 4；Agent 专项与安全治理 3）+ 2 个前沿组（可扩展监督、AI Control 与失配监测 3；测试时扩展、推理边界与模型行为 2）+ 16 道面试重点，覆盖职业指南全部 82 个主题；先修闭包重算后共 48 个先修主题。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 3 个知识单元并同步 `domains/core.json`、`domains/systems.json`、主题页 `core/posttrain/behavior.md`、`core/posttrain/eval.md`、`systems/train/data.md` 与 `docs/core-theory/coverage.md`、`docs/systems-theory/coverage.md`：
  1. `core.posttrain.behavior.persona`（《角色、谄媚与行为副作用》）；
  2. `core.posttrain.eval.continual`（《可塑性—稳定性权衡与持续后训练》）；
  3. `sys.train.data.posttrain`（《后训练数据管线：Schema、版本、合成与回放》）。
- 3 个单元分别补足：角色/身份提示对判断的泄漏与评估矩阵、谄媚单轮/多轮压力与去偏统计、人格/风格玩具与产品一致性、记忆/个性化副作用与不忠实解释；持续后训练任务矩阵、BWT/遗忘/可塑性、安全漂移与版本门禁、回放/参数隔离/EWC/LoRA 取舍、数据卫生与选择偏差；后训练统一 schema/manifest、通过率与接受纯度、单位合格成本、人工/模型混合评分、回放混合、训练—评估隔离与删除传播；另复用既有 AReaL 等来源；均通过 core/systems 理论严格检查与内容审计 0 issues。
- 新增 26 条来源（Agentic RL 工具包、焦点信用分配、reward hacking 监控、judge 可靠性审计、异步后训练收敛、安全 mid-training、RLVR 同质化与多样性、CoLES、SuperSycophantic、人格鲁棒性、置信度膨胀、Transport KL、异步 staleness 控制、on-policy 蒸馏 token、组优势不变性、记忆写入器、SN Bridge、噪声偏好回收、后训练/RL 推理/PRM/无监督后训练/Agentic 适应/个性化偏好综述、RL 缓解遗忘等），全部经 arXiv API 核验并被主题/单元引用。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 的边界类型新增 `posttrainOwns`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“行为—奖励—策略—环境—评估—发布”链路，而非某训练框架 API；把奖励/验证器可靠性、评估统计与发布门禁、模型行为与安全对齐作为一等能力。
- 证据分层：官方 ATS 原文用于职责/边界/流程；官方技术报告（Tulu 3、DeepSeek-R1、Qwen3、DAPO/GSPO、verl/AReaL 等）与 2025–2026 预印本用于机制、趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（BT/DPO/PPO-KL/GRPO 目标、评估样本量与区间、奖励过优化/长度偏差、异步吞吐/滞后等）。
- 模型行为、安全与对齐同时涉及技术与价值判断：工程师负责把目标、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终接受决定。
