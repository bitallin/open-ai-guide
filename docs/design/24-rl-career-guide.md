# 24 强化学习工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [大模型后训练工程师指南设计](23-posttrain-career-guide.md)

岗位指南（完整技术书）见 `/guides/rl-engineer/`：10 篇 / 24 章 / 92 页，验收见 [guide-final-report.md](../careers/rl-engineer/guide-final-report.md)。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在六份指南之后，新增面向「强化学习工程师」的第七份完整指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `rl` 路径升级为覆盖全部职业主题的 6 个核心阶段路径。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（Greenhouse/Ashby ATS、企业招聘页与腾讯招聘接口）、官方技术报告与 2024–2026 论文/预印本交叉建模。
- 聚焦“把 RL 原理落成可扩展、可复现、可验证的算法与系统：形式化目标与约束、设计奖励/验证器与环境、实现 PPO/GRPO/DPO/离线 RL、控制方差与稳定性、建设或协同 rollout/异步训练系统、用泛化与统计评估证明真实收益”的岗位能力面；不把预训练架构、后训练完整配方、数据工程、评估/安全研究、训练/推理平台或产品应用当作核心职责。
- 与后训练/预训练/训练推理 Infra/数据与环境工程/评估安全对齐/Agent Harness 与产品/法务治理的分工：后训练负责行为规范、SFT/偏好数据与整体发布配方；预训练决定基座能力与 mid-training；Infra 负责集群/引擎/SLA；数据与环境团队负责数据资产与标注运营；评估安全提供独立测量、红队与政策；Harness/应用负责运行时与产品交互；RL 工程师负责 RL 机制、奖励/验证器/环境/轨迹、策略优化、异步系统与训练评估证据。
- 样本集中于美国头部模型实验室与 AI 公司（Anthropic、OpenAI、Cohere、Thinking Machines、Mercor、Scale AI）及中国腾讯（微信 WeLM、混元、腾讯云 MaaS），不外推为全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/rl-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`rlOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/rl-model.json` | 四级资历标准（L1–L4 均含边界）、9 个能力领域、20 个模块、54 项能力（RLE-C01…RLE-C54）及知识/目标/检验/面试映射，164 条能力依赖（58 硬 / 106 软） |
| `src/data/careers/rl-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 7 / C 3）、6 个综合问题解决剧本 |
| `src/data/careers/rl-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/rl-frontier.json` | 10 个前沿专题（mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/rl-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；11 题含 KaTeX 公式，其中 6 道推导题全部含公式） |
| `src/lib/careers-rl.ts` | 基于 `career-core.ts` 的 RL 指南配置、校验与导出（`base: careers/rl-engineer/`、`idPattern: /^RLE-C\d{2}$/`、`pathId: rl`、`boundaryOwnKey: rlOwns`） |
| `src/components/CareerRlDomainGraph.astro` | 9 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/core.json` + 5 个新单元页 | 补齐 `core.rl.theory.cmdp`、`core.rl.theory.scaling`、`core.rl.agentic.scaling`、`core.rl.offline.ope`、`core.mm.generation.rlft`；新增 10 条来源并挂接主题/单元 |
| `src/lib/career-core.ts` | 边界类型扩展 `rlOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 9 个能力领域 → 20 个模块 → 54 项能力（RLE-C01…RLE-C54）→ 89 个知识主题 / 407 个能力—主题映射单元（跨能力去重为全站唯一正文；与 `s.units` 一致）。
- 领域链：数学基础与问题形式化（C01–C05）→ 策略优化算法族（C06–C14）→ 奖励、验证器与信用分配（C15–C21）→ 环境、Rollout 与 RL 数据（C22–C26）→ RL 训练系统与扩展（C27–C34）→ 泛化、评估与实验科学（C35–C40）→ Agentic、多智能体与持续学习（C41–C46）→ 领域扩展：控制、生成与工业决策（C47–C50）→ 安全、对齐与治理（C51–C54）。
- 重要程度：必学 31、重点 19、进阶 1、选修 3。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 164 条直接能力依赖，无环且不违反学习阶段顺序（58 硬 / 106 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 当时为**七指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程；现为九指南，新增大模型算法研究员指南见 [25 号文档](25-researcher-career-guide.md)、[26 号文档](26-multimodal-career-guide.md)）；`/careers/rl-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-rl.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerRlDomainGraph`。指南写入 `catalog.json`（概览 uid `career.rl`，章节 `career.rl.<slug>`）与搜索默认推荐；阶段门禁以 `data-stage="career.rl"` 记录在本机，收藏 uid 为 `career.rl`。

`/paths/rl/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第七份指南（作者注：现为九指南，见 25 号文档）。

## 校验与测试

- `scripts/career-rl-report.mjs`（`npm run career:rl:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、89/89 职业主题被路径或先修闭包覆盖。
- `scripts/career-rl-coverage.mjs` 生成 `docs/careers/rl-engineer/coverage.md`。
- `tests/career-rl.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 54、知识树 9、先修 SVG、题数 36、11 个公式、矩阵 54 行、6 个剧本、3 个诊断 tier、8 个成果、10 个前沿、6 个演进阶段、七指南入口与路径提示（作者注：现为九指南）。
- `tests/browser.mjs` 增加 RL 指南桌面/320px 窄屏、收藏/进度持久化、公式、搜索、axe 可访问性检查；`/careers/` 卡片数断言更新为 7。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `rl` 路径只有基础阶段；本次升级为 **6 个核心阶段**（`foundations` 10 主题、`llm-rl-reward` 9、`reward-credit-env` 11、`rl-systems` 17、`evaluation-science` 13、`agentic-multi` 15；共 75 个核心主题）+ 3 个进阶组（安全、对齐与可控 RL 6；环境安全、治理与隐私 5；生成式、多模态与控制扩展 4）+ 2 个前沿组（RL scaling、长时程与测试时计算 4；多智能体、自进化与开放环境 4）+ 16 道面试重点，覆盖职业指南全部 89 个主题；先修闭包重算后共 47 个先修主题。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 5 个知识单元并同步 `domains/core.json` 与主题页 `core/rl/theory.md`、`core/rl/agentic.md`、`core/rl/offline.md`、`core/mm/generation.md` 及 `docs/core-theory/coverage.md`：
  1. `core.rl.theory.cmdp`（《约束 MDP 与安全探索》）；
  2. `core.rl.theory.scaling`（《RL 扩展律与算力分配》）；
  3. `core.rl.agentic.scaling`（《环境规模化：任务生成、难度课程与质量审计》）；
  4. `core.rl.offline.ope`（《离线策略评估：IPS、双重稳健与置信区间》）；
  5. `core.mm.generation.rlft`（《生成模型的 RL 微调：奖励加权、DPO 与策略梯度》）。
- 5 个单元分别补足：约束 MDP/Lagrangian/CPO、安全探索与风险敏感目标；RL scaling 的规模/时程/批量/采样与算力分配、scaling 实验设计；环境规模化的任务生成/课程/质量审计；OPE 的 IPS/双重稳健/置信区间与延迟反馈诊断；生成模型 RL 微调的奖励加权、DPO 与策略梯度迁移；均通过 core 理论严格检查与内容审计 0 issues。
- 新增 10 条来源（CPO、安全探索、DDPO、DPOK、Human Feedback Diffusion、DR-OPE、PSRO、MuZero、延迟反馈 bandit OPE 诊断、anytime-valid OPE），全部经 arXiv API 核验并被主题/单元引用。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 的边界类型新增 `rlOwns`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“形式化—优化—奖励/信用—环境/数据—系统—评估—Agentic—领域/安全”链路，而非某算法名或训练框架 API；把奖励/验证器可靠性、环境/rollout、异步系统与泛化评估作为一等能力。
- 证据分层：官方 ATS/招聘接口原文用于职责/边界/流程；官方技术报告与开源系统文档（DeepSeek-R1、DAPO/GSPO、verl/AReaL/OpenRLHF 等）与 2024–2026 预印本用于机制、趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（策略梯度/GAE、KL-DPO、PPO 裁剪、GRPO 统计与偏置、奖励过优化/代理—真实 gap、pass@k/置信区间/样本量与配对检验）。
- 安全与治理：约束 MDP、安全探索、可扩展监督与训练审计作为独立能力领域，并强调 RL 工程师负责把目标、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终接受决定。
