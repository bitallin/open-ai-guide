# 27 AI Infra 工程师职业指南：数据模型、页面与验收

> 2026-12-31 增补：在参考手册之上新增岗位指南技术书 `/guides/ai-infra-engineer/`（10 篇 / 26 章 / 101 页），按 `docs/design/34-guide-system.md` 的通用容器组织，复用同一套页面、组件、清单与报告脚本；课程设计见 [docs/careers/ai-infra-engineer/guide-plan.md](../careers/ai-infra-engineer/guide-plan.md)。参考手册的 55 项能力、52 个职业主题、36 道面试题与 10 个前沿专题通过页面 `atoms` 与指南映射。


[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [多模态算法工程师指南设计](26-multimodal-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在九份指南之后，新增面向「AI Infra 工程师」的第十份完整职业指南，继续复用 `src/lib/career-core.ts` 数据契约，并把 `ai-infra` 路径升级为 6 个核心阶段、4 个进阶组、2 个前沿组与 14 道面试重点，覆盖 52 个职业主题（路径含先修闭包）。

> 命名区分：`agent-infra`（Agent Infra 工程师，run: `career:infra:*`）与 `ai-infra`（AI Infra 工程师，run: `career:aiinfra:*`）是两个不同岗位；本指南新增目录 `docs/careers/ai-infra-engineer/` 与页面 `/careers/ai-infra-engineer/`，不复用 Agent Infra 页面或数据。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位样本（OpenAI、Anthropic、Thinking Machines、Modal、Baseten、Perplexity、Cohere、CoreWeave、SambaNova、Tencent 腾讯）与 2024–2026 官方技术报告、论文/预印本交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“把硬件/内核/并行/集群/推理/RL 运行时连成可靠且经济的算力平台”：性能建模、GPU 内核与编译、分布式训练、集群调度/可靠性/观测、推理引擎/服务容量、RL 训练基础设施、平台成本/隔离与技术判断；不把算法/奖励设计、Agent 业务运行时、数据中心现场维修/供电或法务/政策裁决当作核心职责。
- 与相邻岗位的分工：预训练/后训练/RL 算法决定模型目标、数据/奖励/评测；数据工程师负责语料内容与质量；Agent Infra 负责 Agent 沙箱/会话/工具执行控制面；SRE/数据中心负责设施/维修；安全/法务负责威胁模型与合规裁决；AI Infra 负责计算平台性能、容量、可靠性、隔离落地和可审计证据。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/aiinfra-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`aiInfraOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/aiinfra-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、20 个模块、55 项能力（AIC-C01…C55）及知识/目标/检验/面试映射，156 条能力依赖（60 硬 / 96 软） |
| `src/data/careers/aiinfra-learning.json` | 7 个学习阶段（S0–S6）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 6 / C 4）、6 个综合问题解决剧本 |
| `src/data/careers/aiinfra-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与阅读方法 |
| `src/data/careers/aiinfra-frontier.json` | 10 个前沿专题（mainstream 4 / pilot 4 / watch 2），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/aiinfra-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；12 题含 KaTeX 公式，6 道 D 类推导全部含公式） |
| `src/lib/careers-aiinfra.ts` | 基于 `career-core.ts` 的 AI Infra 指南配置、校验与导出（`base: careers/ai-infra-engineer/`、`idPattern: /^AIC-C\d{2}$/`、`pathId: ai-infra`、`boundaryOwnKey: aiInfraOwns`） |
| `src/components/CareerAiInfraDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/systems.json` + 2 个新单元页 | 补齐 `sys.train.cluster.lifecycle`、`sys.hw.measure.capacity`；同步主题页与 systems 审计/理论覆盖 |
| `src/lib/career-core.ts` | 边界类型扩展 `aiInfraOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 20 个模块 → 55 项能力（AIC-C01…AIC-C55）→ 52 个去重知识主题 / 241 个知识单元。
- 领域链：硬件、网络与性能建模（C01–C08）→ 算子、编译与内核（C09–C13）→ 分布式训练系统（C14–C22）→ 集群平台与可靠性（C23–C31）→ 推理系统与服务（C32–C39）→ RL 训练基础设施（C40–C44）→ 平台工程、成本与安全（C45–C49）→ 技术判断与前沿（C50–C55）。
- 重要程度：必学 32、重点 19、进阶 3、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2，重点 L3 ≥ 2，进阶/选修 L4 ≥ 2。
- 156 条直接能力依赖，无环且不违反学习阶段顺序（60 硬 / 96 软）；跨领域边显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 现为**十指南**入口（新增 AI Infra 工程师）；`/careers/ai-infra-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-aiinfra.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerAiInfraDomainGraph`。指南写入 `catalog.json`（概览 uid `career.aiinfra`，章节 `career.aiinfra.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.aiinfra"` 记录在本机，收藏 uid 为 `career.aiinfra`。

`/paths/ai-infra/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十份指南。

## 校验与测试

- `scripts/career-aiinfra-report.mjs`（`npm run career:aiinfra:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 7 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、52/52 职业主题被路径或先修闭包覆盖。
- `scripts/career-aiinfra-coverage.mjs` 生成 `docs/careers/ai-infra-engineer/coverage.md`。
- `tests/career-aiinfra.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 55、知识树 8、先修 SVG、题数 36、公式 12、矩阵 55 行、6 个剧本、3 个诊断 tier、7 个成果、10 个前沿、6 个演进阶段、十指南入口与路径提示。
- `tests/browser.mjs` 增加 AI Infra 桌面/320px 窄屏、收藏/进度持久化、公式、搜索、axe 可访问性检查；`/careers/` 卡片数断言更新为 10。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `ai-infra` 路径只有 4 个核心阶段 24 个核心主题；本次升级为 **6 个核心阶段**（hardware 9、kernel-compiler-data 5、distributed-training 8、inference-serving 12、rl-infrastructure 4、platform-judgment 9；共 47 个核心主题）+ 4 个进阶组（模型—系统协同与长上下文/多模态深化 5；预训练稳定性、框架与 ML 工程基础 4；评估、应用安全与 Agent 边界 3；研究证据、制品与可复现方法 3）+ 2 个前沿组（硬件协同/边缘部署/能源开放问题 3；RL 算法—系统协同、Test-Time Scaling 与 Agentic 训练 3）+ 14 道面试重点，覆盖职业指南全部 52 个主题；先修闭包重算后为 50 项（全部 `requires` 已在核心阶段内由先修闭包补齐）。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warn 0。
- 补齐 2 个知识单元并同步 `domains/systems.json`、主题页 `systems/train/cluster.md`、`systems/hw/measure.md` 与 `docs/systems-theory/coverage.md`：
  1. `sys.train.cluster.lifecycle`（《GPU 集群生命周期、验收与可观测运营》）；
  2. `sys.hw.measure.capacity`（《容量规划、功率/能源约束与 TCO 核算》）。
- 两个单元分别补足：节点 provisioning/burn-in/验收/隔离/复验、配置漂移、跨层遥测归因、变更演练与多租户运营；带 SLO/排队/故障/功率封顶的有效容量规划、功率感知配置、全系统能耗盲区与单位 token/任务 TCO。均通过 systems 理论严格检查（units 142/142，issues 0）与 `systems-audit` 0 issues。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；`career-core.ts` 的边界类型新增 `aiInfraOwns`，不改既有指南数据结构与页面组件。
- 领域建模围绕“硬件/内存/网络/性能模型 → 内核/编译 → 分布式训练/通信 → 集群调度/可靠性/观测 → 推理引擎/KV/容量 → RL 系统 → 平台/成本/隔离 → 技术判断”链路，而非某个框架 API；把 MFU vs goodput、KV/排队、故障/恢复、有效容量/TCO、隔离与功率约束作为一等能力。
- 证据分层：官方 ATS/招聘接口原文用于职责/边界/流程；官方技术报告、会议/期刊论文与 2024–2026 预印本用于机制、趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；12 道含公式题覆盖 roofline、集合通信、KV/并发、显存/FLOPs/通信、流水线气泡、排队、检查点、投机解码与量化/训推一致性边界（F01–F06、P05 与 6 道 D 全部含公式）。
- 安全与治理：多租户隔离、共享 KV/前缀缓存残留、机密计算开销、权重/数据保护、权限与供应链审计、协作边界作为独立能力；强调 AI Infra 负责控制落地与证据，不替代安全/法务最终合规接受。
