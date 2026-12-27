# 32 具身智能算法工程师职业指南：数据模型、页面与验收

[返回文档索引](../../README.md) · [岗位指南入口](../../src/pages/careers/index.astro) · [对齐与可解释性研究员指南设计](31-alignment-researcher-career-guide.md)

## 目标

岗位路径（`paths.json`）回答“学哪些主题”；职业指南回答“为什么学、按什么顺序学、学到什么程度、如何证明会用、不同知识如何共同解决专业问题”。本设计在既有十四份指南之后，新增面向「具身智能算法工程师」的第十五份完整职业指南，复用 `src/lib/career-core.ts` 数据契约，并把 `embodied` 路径升级为 **6 个核心阶段、3 个进阶组、2 个前沿组与 16 条面试重点**，覆盖全部 47 个职业去重知识主题（路径或先修闭包 47/47）。

> 命名区分：页面目录 `/careers/embodied-ai-engineer/`、数据前缀 `embodied-*`、能力 ID 前缀 `EAI-C`、指南库 `src/lib/careers-embodied-ai.ts`、收藏/进度 uid `career.embodied`、路径 id `embodied`；与多模态算法工程师（通用视觉/视频/生成）、强化学习工程师（通用 RL 算法/RLHF/RLVR）、AI Infra/推理优化（集群/引擎/内核）、AI 评估与安全（测量/红队/安全案例）、对齐与可解释性研究员（机制/对齐研究）、控制/硬件与产品现场运营明确区分。

## 边界

- 不复制知识正文：所有主题链接到全站唯一归属的 `topic` 页面；岗位页只回答为何学、学到什么程度、如何验收与组合。
- 不建设新工程实战、运行代码或 Demo：按任务要求聚焦理论能力、分析能力、推导能力与专业判断能力。
- 不按公司 JD 拼接：从 30 条 A 级企业官方岗位（Physical Intelligence 5、1X 6、Generalist 6、Figure AI 4、Apptronik 6、Agility Robotics 3）与 2017–2026 论文、预印本、官方技术报告/文档交叉建模；区分行业通用能力与公司特定条件。
- 聚焦“物理闭环中的可验证能力”：任务/ODD、几何/标定/控制、数据引擎、模仿/RL/生成式动作、VLA、世界模型、Sim-to-Real、实时延迟、真机/现场评测与物理安全，而不是单个 demo、开源仓库调用或 benchmark 刷分。

## 数据文件

| 文件 | 内容 |
| --- | --- |
| `src/data/careers/embodied-profile.json` | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`embodiedOwns`）、8 步工作流 W1–W8、8 类交付物、8 组指标、8 个趋势、30 条 A 级招聘证据、6 个职业方向（`rl`、`multimodal`、`inference`、`ai-infra`、`eval-safety`、`researcher`） |
| `src/data/careers/embodied-model.json` | 四级资历标准（L1–L4）、8 个能力领域、16 个模块、53 项能力（`EAI-C01`…`EAI-C53`）及知识/目标/检验/面试映射，136 条能力依赖（83 硬 / 53 软） |
| `src/data/careers/embodied-learning.json` | 8 个学习阶段（S0–S7）、五类成果、门禁、5 条背景路线（R1–R5）、15 题起点诊断（A/B/C 各 5）、4 条路由规则、6 个综合问题剧本（PB1–PB6）与 6 条学习原则 |
| `src/data/careers/embodied-evolution.json` | 6 个技术演进阶段（E1–E6）、4 条并行主线（策略/数据/仿真迁移/评估安全）与 7 条阅读方法 |
| `src/data/careers/embodied-frontier.json` | 10 个前沿专题（F1–F10；mainstream 6 / pilot 4），含证据、岗位影响、开放问题、观察信号、练习、关联能力/主题、6 步持续学习回路与 5 条信息源 |
| `src/data/careers/embodied-interview/*.json` | 面试元数据、6 类评分表与 6 类 36 题（每题回答、关键点、追问、陷阱、主题、来源；14 题含 KaTeX 公式，6 道 D 类推导全部含公式与手算） |
| `src/lib/careers-embodied-ai.ts` | 基于 `career-core.ts` 的指南配置、校验与导出（`base: careers/embodied-ai-engineer/`、`idPattern: /^EAI-C\d{2}$/`、`pathId: embodied`、`boundaryOwnKey: embodiedOwns`） |
| `src/components/CareerEmbodiedAiDomainGraph.astro` | 8 领域依赖 SVG 图与跨领域连接 |
| `src/data/knowledge/domains/core.json`、`eval.json` + 新主题/单元页 | 新增 `core.mm.3d`、`core.mm.robot`、`ev.eval.embodied`；扩展 `core.mm.embodied`；共新增/补齐 12 个知识单元并同步路径/来源 |
| `src/lib/career-core.ts` | 边界类型扩展可选 `embodiedOwns`，不改既有指南数据结构与页面组件 |

## 能力模型

- 8 个能力领域 → 16 个模块 → 53 项能力（`EAI-C01`…`EAI-C53`）→ 47 个去重知识主题 / 225 个知识单元（补齐后）。
- 领域链：
  1. `found` 具身建模、运动学与闭环基础（EAI-C01–C07）
  2. `perceive` 三维感知、状态估计与场景理解（EAI-C08–C13）
  3. `data-imitation` 机器人数据、示范学习与生成式策略（EAI-C14–C20）
  4. `rl-control` 强化学习、运动控制与灵巧操作（EAI-C21–C27）
  5. `vla` VLA 与具身基础模型（EAI-C28–C34）
  6. `world-planning` 世界模型、规划与长程自主（EAI-C35–C40）
  7. `sim-deploy` 仿真、Sim-to-Real 与实时部署（EAI-C41–C46）
  8. `eval-safety` 评估、物理安全、人机协作与规模化（EAI-C47–C53）
- 重要程度：必学 35、重点 16、进阶 1（C52）、选修 1（C53）。
- L1–L4 四级资历标准；每项能力给出 0–4 的等级要求；必学 L2 ≥ 2、重点 L3 ≥ 2、进阶/选修 L4 ≥ 2；53 项能力全部满足 ≥2 主题、目标、检验、失败模式、阶段与 ≥1 道面试题。
- 136 条直接能力依赖，无环且不违反学习阶段顺序（83 硬 / 53 软）；跨领域边显式列出。
- 学习阶段：S0 C01–C07；S1 C08–C17；S2 C18–C20；S3 C21–C27；S4 C28–C34；S5 C35–C40；S6 C41–C46；S7 C47–C53。

## 页面结构

`/careers/` 现为**十五指南**入口（新增具身智能算法工程师）；`/careers/embodied-ai-engineer/` 有 11 个章节页面：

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

页面由 `src/lib/careers-embodied-ai.ts` 的数据与校验函数驱动，复用 `Shell`、`Breadcrumbs`、`CareerNav`、`CareerMeta`，使用专用 `CareerEmbodiedAiDomainGraph`。指南写入 `catalog.json`（概览 uid `career.embodied`，章节 `career.embodied.<slug>`）并从搜索默认推荐暴露；阶段门禁以 `data-stage="career.embodied"` 记录在本机，收藏 uid 为 `career.embodied`。

`/paths/embodied/` 增加“完整职业指南”提示；`/careers/` hub、搜索默认推荐与 `paths/[slug].astro` 同步支持第十五份指南。面试页对答案/要点等文本中的 `$...$` 做行内 KaTeX 渲染，显式公式（14 题）以 display KaTeX 渲染并可在窄屏横向滚动。

## 校验与测试

- `scripts/career-embodied-ai-report.mjs`（`npm run career:embodied:check`）复用 `career-core` 校验：字段完整、ID 唯一、主题/来源/题号/阶段引用有效、评级单调与分类规则、依赖无环且阶段顺序一致、5 条路线覆盖全部 8 阶段、每题答案/要点/追问/陷阱、前沿证据与开放问题、每项能力映射题号有效、47/47 职业主题被路径或先修闭包覆盖，并检查能力在流程/剧本/前沿中的使用。
- `scripts/career-embodied-ai-coverage.mjs` 生成 `docs/careers/embodied-ai-engineer/coverage.md`（53 能力 × 47 主题 × 8 阶段 × 5 路线 × 36 题 × 10 前沿）。
- `tests/career-embodied-ai.test.mjs` 验证数据完整性、四级标准与无环阶段顺序、8 阶段/5 路线/15 诊断/6 剧本、面试 36 题/6 类/14 公式/6 推导手算/全部引用、岗位/演进/前沿结构，以及构建页面 h1、11 章节导航、7 边界卡、8 步流程、能力卡 53、知识树 8、先修 SVG、36 题、14 显示公式、矩阵 53 行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、十五指南入口与路径提示。
- `tests/browser.mjs` 增加具身智能算法工程师桌面/320px 窄屏、收藏/进度持久化、公式（含展开推导题）、搜索“具身智能算法工程师”、页面链接与 axe 可访问性检查；`/careers/` 卡片数断言更新为 15。
- `tests/catalog.test.mjs` 的全局内部链接、锚点与搜索意图测试覆盖新页面与 `catalog.json` 条目；其他指南测试同步更新共享知识单元总数（multimodal 460、rl 424、researcher 508）。

## 知识缺口补齐与路径

- 原 `embodied` 路径只有基础/感知/策略/部署等少量主题，无法覆盖具身岗位的几何/接触/全身/世界模型/Sim-to-Real/评测/物理安全。
- 本次补齐/新增 12 个知识单元：
  1. `core.mm.embodied.policy`（生成式动作：扩散、ACT 与流匹配）
  2. `core.mm.embodied.contact`（灵巧操作、触觉与接触丰富控制）
  3. `core.mm.embodied.locomotion`（腿足运动、全身控制与移动操作）
  4. `core.mm.3d.geometry`（多视图几何、相机模型与机器人标定）
  5. `core.mm.3d.slam`（深度估计、位姿跟踪、SLAM 与占用地图）
  6. `core.mm.3d.scene`（场景表示、开放词汇三维感知与仿真就绪资产）
  7. `core.mm.robot.world`（具身世界模型、预测与规划）
  8. `core.mm.robot.sim2real`（Sim-to-Real：系统辨识、域随机化与数字孪生）
  9. `core.mm.robot.safety`（物理安全、约束控制与人机协作）
  10. `ev.eval.embodied.sim`（具身仿真基准、任务套件与泛化评估）
  11. `ev.eval.embodied.field`（真机与现场评估）
  12. `ev.eval.embodied.critical`（安全关键场景、人机协作与具身安全案例评测）
- 新主题 `core.mm.3d`、`core.mm.robot`、`ev.eval.embodied` 与扩展后的 `core.mm.embodied`（7 单元）同步领域数据、主题页、路径先修；`node scripts/recompute-path-prereqs.mjs` 重算 17 条路径。
- 校验：`knowledge-report` 231 主题 / 1,064 单元 / 1,704 来源 / errors 0 / warnings 0 / coverage 100；core 理论 7 branches / 63 topics / 277 units、eval 理论 3 branches / 35 topics / 170 units 均 issues 0；core-audit / eval-audit 0 issues / 0 warnings。
- `embodied` 路径升级为 6 个核心阶段 + 3 个进阶组 + 2 个前沿组 + 16 条面试重点；47/47 职业主题被路径或先修闭包覆盖。

## 页面与文档同步

- 根目录 `README.md` 更新为十五份指南、1,064 个知识单元、1,704 条来源；`docs/design/18-career-guide.md` 增加第十五份指南入口与 32 号设计文档。
- `docs/careers/embodied-ai-engineer/` 保存执行计划、任务清单、调研日志、缺口审计、覆盖清单、QA 日志与最终报告；`output/` 下的岗位抓取与校验报告不入库。
- `docs/design/10-knowledge-system.md` 由 `npm run docs:sync` 同步新主题/单元树；`docs/core-theory/coverage.md`、`docs/eval-theory/coverage.md` 由理论报告重新生成。
