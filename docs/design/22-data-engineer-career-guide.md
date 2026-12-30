# 22 大模型数据工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [Agent Infra 指南设计](21-agent-infra-career-guide.md)

> 在线阅读主线：2026-12-29 起，该岗位指南已重构为 10 篇 / 23 章 / 89 页的完整技术书，见 [Guide 系统设计 34](34-guide-system.md) 与 `src/content/guides/data-engineer/`；本文件描述的参考手册（能力模型、知识树、面试、前沿）继续作为 Reference 层保留。

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在预训练、Agent 应用、Agent Harness 与 Agent Infra 四份指南之后，新增面向「大模型数据工程师」的第五份完整指南（后续第六份后训练指南见 [23 号文档](23-posttrain-career-guide.md)），继续复用 `src/lib/career-core.ts` 数据契约，并把 `data` 路径升级为覆盖全部职业主题的 6 个核心阶段路径。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo。
- 不按公司 JD 拼接：从 27 条 A 级企业官方岗位样本（Greenhouse/Ashby ATS）、官方文档/规范、2024–2026 论文/预印本与法条/监管资料交叉建模。
- 聚焦面向基座预训练、后训练、RL 与多模态的**数据生产线**：数据契约与战略、来源/许可/隐私、网页与文档解析、语言分层与多模态接入、精确/近似/语义去重、规则与模型质量过滤、污染与安全、配比/选择/课程、合成与消融、分词/打包/格式、分布式管线与幂等回填、存储/版本/血统/成本、人工数据与标注运营、数据评估治理与前沿判断。
- 与预训练/后训练/平台/标注运营/法务的分工：模型算法侧决定目标与结构；数据平台侧提供通用计算/存储；法务决定风险接受与法律结论；标注运营管理人与供应商。数据工程师负责把来源、许可、处理、质量、配比、合成、版本、标注规范与证据做成可训练、可追溯、可复现、可审计的数据资产。
- 样本集中于美国头部模型厂商、AI 数据服务/标注公司与 AI 产品团队（Anthropic、OpenAI、Cohere、Scale AI、Surge AI、Snorkel AI、DatologyAI、Mercor、Cognition、Decagon），不外推为中国/欧洲全行业门槛。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/data-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`dataOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、27 条 A 级招聘证据、6 个职业方向 |
| `src/data/careers/data-model.json` | 四级资历标准（L1–L4 均含边界）、8 个能力领域、18 个模块、41 项能力（DT-C01…DT-C41）及知识/目标/检验/面试映射，129 条能力依赖（59 硬 / 70 软） |
| `src/data/careers/data-learning.json` | 7 个学习阶段（S0–S6）、五类成果、门禁、5 条背景路线、15 题起点诊断（A 5 / B 7 / C 3）、6 个综合问题解决剧本 |
| `src/data/careers/data-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行路线与 4 类阅读方法 |
| `src/data/careers/data-frontier.json` | 10 个前沿专题（mainstream 3 / pilot 7），含证据、岗位影响、开放问题、观察信号、练习与持续学习回路 |
| `src/data/careers/data-interview/*.json` | 面试元数据、评分表与 6 类 36 题（每题答案、关键点、追问、陷阱、来源；6 道推导题含 KaTeX 公式） |
| `src/lib/careers-data.ts` | 基于 `career-core.ts` 的数据指南配置、校验与导出 |
| `src/components/CareerDataDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/core.json` + `systems.json` + 3 个新单元页 | 补齐 `core.pretrain.sources.provenance`、`core.posttrain.sft.annotation`、`sys.train.data.corpus-infra`；新增 29 条来源并挂接主题/单元 |

## 能力模型

- 8 个能力领域 → 18 个模块 → 41 项能力（DT-C01…DT-C41）→ 46 个知识主题 / 206 个知识单元。
- 领域链：数据战略、来源与许可（C01–C05）→ 采集、解析与规范化（C06–C10）→ 去重、质量与污染（C11–C17）→ 配比、合成与课程（C18–C23）→ 分词、打包与数据形态（C24–C27）→ 数据管线与基础设施（C28–C33）→ 人工数据与标注运营（C34–C37）→ 数据评估、治理与前沿判断（C38–C41）。
- 重要程度：必学 26、重点 13、进阶 1、选修 1。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学能力 L2 ≥ 2；四项级别均有自主性、交付、证据与边界。
- 129 条直接能力依赖，无环且不违反学习阶段顺序（59 硬 / 70 软）；跨领域依赖显式列出。
- 每项能力必须有：≥2 个已发布主题、陈述、目标、检验任务、常见失败、所属阶段、至少 1 道面试题。

## 页面结构

`/careers/` 当时为**五指南**入口（预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程；现为九指南，新增后训练指南见 [23 号文档](23-posttrain-career-guide.md)，强化学习指南见 [24 号文档](24-rl-career-guide.md)，大模型算法研究员指南见 [25 号文档](25-researcher-career-guide.md)、[26 号文档](26-multimodal-career-guide.md)）；`/careers/data-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-data.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、参数化后的 `CareerNav`、`CareerMeta`、`createCareerGuide` 页面组件，使用专用 `CareerDataDomainGraph`。指南写入 `catalog.json`（概览 uid `career.data`，章节 `career.data.<slug>`）与搜索默认推荐，但不覆盖“大模型数据工程师”对岗位路径的导航意图；阶段门禁以 `data-stage="career.data"` 记录在本机，收藏 uid 为 `career.data`。

`/paths/data/` 增加完整职业指南提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第五份指南。

## 校验与测试

- `scripts/career-data-report.mjs`（`npm run career:data:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖所有阶段且每条覆盖全部 7 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、46/46 职业主题被路径或先修闭包覆盖。
- `scripts/career-data-coverage.mjs` 生成 `docs/careers/data-engineer/coverage.md`。
- `tests/career-data.test.mjs` 验证数据、构建页面 h1、章节导航、7 个边界卡、8 步流程、能力卡 41、知识树 8、先修 SVG、题数 36、6 个公式、矩阵 41 行、6 个剧本、3 个诊断 tier、7 个成果、10 个前沿、6 个演进阶段、五指南入口与路径提示。
- `tests/browser.mjs` 增加数据指南桌面/320px 窄屏、收藏/进度持久化、公式、axe 可访问性检查；`/careers/` 卡片数断言更新为 5。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目。

## 知识缺口补齐与路径

- 原 `data` 路径为 4 个阶段、8 个面试重点；本次升级为 **6 个核心阶段**（foundations 10 主题、sources-quality 6、mixture-synthetic 6、evaluation-audit 9、token-format 9、pipeline-storage 3；共 43 个核心主题）+ 3 个进阶组（多模态与领域数据 5、数据平台与系统深水区 5、后训练/RL 与对齐数据 4）+ 1 个前沿组（数据墙、合成数据与评测完整性 3）+ 16 道面试重点，覆盖职业指南全部 46 个主题；先修闭包重算后共 32 个先修主题。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径；`validateKnowledge` errors 0 / warnings 0。
- 补齐 3 个知识单元并同步 `domains/core.json`、`domains/systems.json`、主题页 `core/pretrain/sources.md`、`core/posttrain/sft.md`、`systems/train/data.md` 与 `docs/core-theory/coverage.md`、`docs/systems-theory/coverage.md`：
  1. `core.pretrain.sources.provenance`（《数据溯源、许可兼容与监管证据链》）；
  2. `core.posttrain.sft.annotation`（《人工数据运营：标注规范、质控统计与 RL 轨迹》）；
  3. `sys.train.data.corpus-infra`（《语料处理平台：分布式执行、幂等回填与数据血统》）。
- 3 个单元分别补足：来源/许可/同意/合同与监管证据链、抽样审计/内容指纹/删除传播与重训成本、记录级/token 级溯源边界；标注规范/一致性 κ/多数投票误差与相关性校正、单位合格成本、验证器噪声、轨迹可复现/复合成功率/奖励过优化、人类+模型混合与伦理边界；DAG 重试/尾延迟/倾斜、幂等写入与确定性、物化/流式与回填成本、列式/表格式 IO 与小文件、manifest/血统/单位 token 成本与工具对比；均按理论内容标准通过 core 253/253、systems 139/139 单元审计与 0 issue 内容审计。
- 新增 29 条来源（FineWeb2、Nemotron-CC、Datatrove、Data-Juicer、Organized Web、SemDeDup、data contamination 2026、Data Filtering Networks、Generative Curation、data-centric efficient 2025、BiMix、mixing surveys 2024/2026、selection survey 2024、mixing agent 2025、BeyondWeb、synthetic scaling 2025、mid-training survey 2025、FineVision、DataComp-VLM、Data Provenance 2023、OriginBlame 2026、EU AI Act 第 53 条、加州 AB 2013、Spark/Iceberg/Arrow/Parquet/HF Datasets/Ray Data 官方文档），全部经 HTTP/arXiv 核验并被主题/单元引用。

## 设计取舍

- 复用机制：`createCareerGuide` 通过 `idPattern`、`pathId`、`boundaryOwnKey` 参数化；在 `career-core.ts` 的边界类型新增 `dataOwns` 与 `boundaryOwnKey: 'dataOwns'`，不改既有指南的数据结构与页面组件。
- 领域建模围绕“数据资产生产线”而非工具清单：把许可/隐私、质量/污染、配比/合成、版本/血统、标注质量与治理证据作为一等能力，避免把某框架 API 或某云存储教程当岗位模型。
- 证据分层：官方 ATS 原文用于职责/边界/流程；官方文档/规范（Spark、Ray Data、Parquet、Arrow、Iceberg、HF Datasets、EU AI Act、AB 2013 等）与法条用于机制与约束；2023–2026 研究/预印本用于趋势与开放问题，并在单元中标注假设、证据等级与不确定边界。
- 面试答案按结构化教学答案编写，不宣称企业标准答案；6 道 D 类推导题含 KaTeX 公式、手算过程与边界条件（去重/碰撞、token/epoch/成本、Amdahl/排队/回填、合成漏斗/收益、功效/置信区间/污染检出、κ/审计样本量）。
- 合规与劳动边界显式：工程师负责让事实、权利、处理与证据可追溯、可核验、可执行；法律意见、风险接受、标注员劳动关系与安全政策签字不由工程师单独决定。
