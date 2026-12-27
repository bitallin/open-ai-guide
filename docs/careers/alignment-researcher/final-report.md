# 对齐与可解释性研究员职业指南 · 最终报告

- 完成日期：2026-12-27
- 状态：**已完成**（范围限定为理论能力、分析能力与专业判断；不含工程实战、可运行代码与 Demo）
- 指南入口：`/careers/alignment-researcher/`；知识路径：`/paths/alignment-research/`；部署地址：87 端口（`output/lan/public`）。

## 1. 交付总览与覆盖清单

| 维度 | 交付 | 规模 / 覆盖 |
| --- | --- | --- |
| 岗位调研 | `research-log.md`、`alignment-profile.json` | 6 家组织 30 条 A 级官方岗位证据；区分通用能力与公司/岗位特定条件；2025–2026 趋势进入能力模型 |
| 岗位全景 | `/careers/alignment-researcher/` | 岗位边界、7 类边界卡、8 步工作流、交付物、指标、趋势、6 个职业方向 |
| 能力模型 | `alignment-model.json` | 8 领域 / 16 模块 / 57 项能力（ALR-C01–C57）；必学 34 · 重点 20 · 进阶 2 · 选修 1；L1–L4 四级要求 |
| 知识树与先修图 | 能力模型 + 领域图组件 | 45 个去重主题、214 个关联单元；118 条依赖边（71 硬 / 47 软），无环且阶段顺序一致 |
| 技术演进 | `alignment-evolution.json` | 6 个演进阶段、4 条技术路线、阅读方法 |
| 学习路线 | `alignment-learning.json` | 8 阶段 S0–S7（每阶段 5 项成果）；5 条路线：零基础 40–52 周、软件/ML 30–38 周、后训练/RL/评估安全 24–32 周、认知/社科/政策 32–42 周、在职 14–20 周 |
| 起点诊断与综合检验 | 同上 | 15 题诊断（A/B/C 各 5，含路由规则）、6 个综合剧本（PB1–PB6） |
| 能力矩阵 | `/capabilities/` | 57 行：能力 → 知识 → 阶段 → 检验任务 → 面试题 |
| 学习成果 | `/outcomes/` | 8 阶段 × 解释/推导/分析/比较/判断与门禁 |
| 面试体系 | 36 题 + 14 公式 | 6 类 × 6 题：基础、原理、推导、场景、系统设计、深入追问；36 题全部被能力引用，6 道推导题含手算 |
| 研究前沿 | `alignment-frontier.json` | 10 个专题（4 主流验证 / 4 规模试点 / 2 观察探索），含证据、开放问题、信号、练习与能力映射 |
| 知识缺口补齐 | 4 个新单元 + 6 条新来源 | `ev.safe.mech.attribution`、`ev.safe.mech.diffing`、`ev.safe.interp.introspection`、`ev.safe.capability.audit` |
| 职业路径 | `alignment-research` | 6 核心阶段（46 主题）+ 3 进阶组（12 主题）+ 2 前沿组（8 主题）+ 16 面试重点；先修闭包 21 主题 |
| 站点集成 | 11 章节页面、目录、搜索、路径页、进度 | hub 14 张角色卡；`catalog.json` 的 `career.alignment*`；搜索默认推荐；`/paths/alignment-research/` 指南提示；收藏与阶段进度 |
| 文档与验收 | 本目录文档 | `PLAN`、`tasks.json`、`research-log`、`gap-audit`、`coverage`、`qa-log`、`README`、`final-report`；设计文档 `docs/design/31-*.md` 同步 |

- 全站知识库规模：6 领域 / 25 方向 / 228 主题 / **1,052 单元** / **1,672 来源**。
- 覆盖清单逐项矩阵见 [`coverage.md`](coverage.md)（能力、主题、阶段、路线、面试、路径一致性）。
- 能力闭环：57/57 能力均有知识主题、学习目标、检验任务、阶段和面试题；45/45 主题由 `alignment-research` 路径或先修闭包覆盖，且全部主题/单元已发布。

## 2. 验收证据

| 验收项 | 命令 / 位置 | 结果 |
| --- | --- | --- |
| 职业指南严格校验 | `npm run career:alignment:check` | exit 0；capabilities 57 / topics 45 / units 214 / questions 36 / roadmaps 5 / frontier 10；errors 0 / warnings 0 |
| 全站职业指南回归 | `npm run career:check` | 14 份指南全部通过（0 errors / 0 warnings） |
| 覆盖报告 | `npm run career:alignment:report` | exit 0；`output/career-alignment-report.json` 与 `coverage.md`（147 行）；`valid: true`；pathAligned 45/45 |
| 知识库校验 | `node scripts/knowledge-report.mjs` | 228 主题 / 1,052 单元 / 1,672 来源；errors 0 / warnings 0；路径覆盖 100% |
| 评估理论严格审计 | `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 205/205 expected；topics 34/34；units 167/167；issues 0 |
| Eval 单元审计 | `node scripts/eval-audit.mjs --write` | issues 0 / warnings 0；新增单元全部满足长度、结构、代码块、来源与链接要求 |
| 架构/类型检查 | `npm run check` | 285 文件；0 errors / 0 warnings / 45 hints |
| 站点构建 | `npm run build` | exit 0；1,553 HTML 文件；KaTeX 错误 0（`output/alignment-build.log`） |
| Node 全量测试 | `npm test` | **134 tests / 134 pass / 0 fail**（含 `tests/career-alignment.test.mjs` 8 项，`output/alignment-test.log`） |
| 浏览器/无障碍 | `npm run test:browser` | exit 0；`output/alignment-browser.log`: `browser checks passed`；对齐全流程、搜索、收藏/阶段持久化、320px 无溢出、axe 0 严重/中等问题 |
| 文档同步 | `npm run docs:sync -- --check` | exit 0；`docs/design/10-knowledge-system.md` 与数据一致 |
| 87 端口部署 | `output/lan/public`；备份 `output/lan/previous-1798365491` | `/careers/alignment-researcher/`、`/careers/`（14 卡）、`/paths/alignment-research/`、4 个新单元页、对应主题页、`/catalog.json` 均 HTTP 200；未知路径 404 |

完整命令结果与问题修复记录见 [`qa-log.md`](qa-log.md)；缺口判定与验证见 [`gap-audit.md`](gap-audit.md)。

## 3. 关键实现说明

- **岗位证据不直接拼 JD**：30 条样本按实际职责归类，先提炼跨组织通用能力（可证伪研究闭环、机制与因果证据、监督/AI Control、统计复现与沟通、证据到治理），再单列公司/岗位特定条件（使命方向、学历年限、地点、工具栈、发表要求），避免把单一实验室要求写成行业门槛。
- **为什么学、顺序、深度、验收、组合**：每个能力标注四档重要性、L1–L4 要求、所在阶段、检验任务与配套面试题；`alignment-research` 路径按先修关系重排（例如统计先修提前、RLHF/奖励模型/偏好方法进入 S0 以支撑对齐理论，攻击/防御顺序一致），进阶与前沿组使用非核心主题避免与主线重复。
- **复用优先、按缺口回补**：45 个主题中绝大多数复用既有 eval/safe、posttrain、reasoning、RL 与研究基础单元；只对“归因图/跨层转码器、模型差分、模型内省、自动化行为审计”四个 2025 方法缺口新增独立单元，并同步主题页、领域数据、来源与理论覆盖文档。
- **理论深度**：面试 36 题覆盖定义辨析、机制解释、公式推导（DPO、奖励过优化、PPV/基率、控制协议等 14 题含公式）、实验诊断、系统设计与追问；6 道推导题提供可核算的手算步骤。
- **范围约束**：前沿与场景题只讨论研究设计、测量、失败模式与伦理边界，不提供可运行攻击/规避代码或工程 Demo。

## 4. 剩余缺口与边界

1. **招聘样本地理与机构偏差**：30 条 A 级样本以美国前沿实验室、研究机构、可解释性公司与评估服务商为主；未系统纳入中国、欧盟、学术界、公共部门与监管机构岗位。能力模型与岗位证据已分列，后续可用国内官方招聘 API 补充，但不应改变已提炼的通用能力口径。
2. **证据成熟度**：归因图可扩展性、模型内省可靠性、自动化审计有效性、控制协议在真实部署中的鲁棒性等 2025–2026 结果多为预印本/技术报告，仍需独立复现；指南已在前沿页与正文标注证据类型与适用边界，不把它们写成安全认证。
3. **岗位动态性**：招聘页与方向会变化；本次为 2026-12-27 快照，建议季度复核 `profile.evidence` 与趋势/前沿信号，能力模型不依赖单一岗位是否仍开放。
4. **有意的范围外内容**：按任务约束未建设工程实战、运行代码、Demo、攻击配方；未覆盖高校博士/博后课程的系统调研、薪资/签证/安全审查细则和具体面试流程；这些不影响能力体系，但会影响个体求职策略。
5. **少量高阶/选修能力**：ALR-C06（内对齐/mesa-optimization）、ALR-C42（隐藏目标与共谋审计）为 advanced，ALR-C57（前沿跟踪与方法迁移）为 elective；它们已有知识映射、检验任务与面试题，但预期只在 L2+/L4 或持续学习中达到，不是入门门槛。

## 5. 维护建议

- 数据唯一来源：`src/data/careers/alignment-*.json`、`src/data/careers/alignment-interview/`；改动后依次运行 `npm run career:alignment:report`、`npm run career:alignment:check`、`node scripts/knowledge-report.mjs`。
- 新增或调整知识单元时回到所属 `ev.safe.*` / `ev.res.*` 主题，补齐单元文件、主题页表格/图、领域数据与来源，再跑 `theory-report --domain eval --strict --write-coverage`、`eval-audit --write`、`npm run docs:sync`。
- 新增能力/主题后同步 `alignment-model.json`、`alignment-learning.json`、面试题引用、路径 `alignment-research` 与 `tests/career-alignment.test.mjs` 的计数断言；全站回归用 `npm run career:check && npm test && npm run build && npm run test:browser`。
- 部署沿用 87 端口静态目录：备份 `output/lan/public` 为 `previous-<时间戳>`，复制 `dist/` 后重启 `output/lan/server.py` 并抽查关键 URL。
