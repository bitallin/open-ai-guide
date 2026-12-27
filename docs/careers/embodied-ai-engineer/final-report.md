# 具身智能算法工程师职业指南 · 最终报告

- 完成日期：2026-12-27
- 状态：**已完成**（范围限定为理论能力、分析能力、推导能力与专业判断；不含工程实战、可运行代码与 Demo）
- 指南入口：`/careers/embodied-ai-engineer/`；知识路径：`/paths/embodied/`；部署地址：87 端口（`output/lan/public`）。

## 1. 交付总览与覆盖清单

| 维度 | 交付 | 规模 / 覆盖 |
| --- | --- | --- |
| 岗位调研 | `research-log.md`、`embodied-profile.json` | 6 家美国具身/人形与机器人基础模型公司 30 条 A 级官方岗位证据（Physical Intelligence 5、1X 6、Generalist 6、Figure AI 4、Apptronik 6、Agility Robotics 3）；区分通用能力与公司/岗位特定条件；补充宇树科技官方招聘目录 B 级核查 |
| 岗位全景 | `/careers/embodied-ai-engineer/` | 岗位定义/使命、职责、负责/协作/不负责、7 类边界卡、8 步工作流、8 交付物、8 指标、8 趋势、6 个职业方向 |
| 能力模型 | `embodied-model.json` | 8 领域 / 16 模块 / 53 项能力（EAI-C01–C53）；必学 35 · 重点 16 · 进阶 1（C52）· 选修 1（C53）；L1–L4 四级要求 |
| 知识树与先修图 | 能力模型 + 领域图组件 | 47 个去重主题、225 个关联单元；136 条依赖边（83 硬 / 53 软），无环且阶段顺序一致 |
| 技术演进 | `embodied-evolution.json` | 6 个演进阶段 E1–E6、4 条技术主线 T1–T4、7 条阅读方法 |
| 学习路线 | `embodied-learning.json` | 8 阶段 S0–S7（每阶段 5 项成果）；5 条路线：机器人/控制转具身 7–9 月、ML/多模态转闭环 8–10 月、RL/决策转机器人学习 7–9 月、视觉/感知/数据转操作与场景 8–10 月、零基础全日制 12–15 月 |
| 起点诊断与综合检验 | 同上 | 15 题诊断（A/B/C 各 5，4 条路由规则）、6 个综合剧本 PB1–PB6、6 条学习原则 |
| 能力矩阵 | `/careers/embodied-ai-engineer/matrix/` | 53 行：能力 → 知识 → 阶段 → 检验任务 → 面试题；0–4 等级要求 |
| 学习成果 | `/careers/embodied-ai-engineer/outcomes/` | 8 阶段 × 解释/推导/分析/比较/判断与门禁；`data-stage="career.embodied"` 本机进度 |
| 面试体系 | 36 题 + 14 公式 | 6 类 × 6 题：基础与具身建模、原理与机制、推导与定量、场景诊断、系统设计、深入追问；36 题全部被能力引用，6 道 D 类推导全部含公式与手算 |
| 研究前沿 | `embodied-frontier.json` | 10 个专题（6 主流验证 / 4 试点验证），含证据、岗位影响、开放问题、观察信号、练习、6 步持续学习回路与 5 条信息源 |
| 知识缺口补齐 | 12 个新单元 + 3 个新主题 | core.mm.embodied 增补 3 单元；新增 core.mm.3d、core.mm.robot、ev.eval.embodied 各 3 单元 |
| 职业路径 | `embodied` | 6 核心阶段（57 主题）+ 3 进阶组（14 主题）+ 2 前沿组（8 主题）+ 16 条面试重点；先修闭包另有 40 主题；47/47 职业主题被覆盖 |
| 站点集成 | 11 章节页面、目录、搜索、路径页、进度 | hub 15 张角色卡；`catalog.json` 的 `career.embodied` / `career.embodied.*`；搜索默认推荐；`/paths/embodied/` 完整指南提示；收藏与阶段进度 |
| 文档与验收 | 本目录文档 | `PLAN`、`tasks.json`、`research-log`、`gap-audit`、`coverage`、`qa-log`、`README`、`final-report`；设计文档 `docs/design/32-embodied-ai-engineer-career-guide.md`；README/design 18/10 与 core/eval coverage 同步 |

- 全站知识库规模：6 领域 / 25 方向 / **231 主题** / **1,064 单元** / **1,704 来源**（本岗位调研新增 32 条来源）。
- 覆盖清单逐项矩阵见 [`coverage.md`](coverage.md)（能力、主题、阶段、路线、面试、路径一致性）。
- 能力闭环：53/53 能力均有 ≥2 知识主题、学习目标、检验任务、失败模式、阶段与面试题；47/47 主题由 `embodied` 路径或先修闭包覆盖，且全部主题/单元已发布。

## 2. 验收证据

| 验收项 | 命令 / 位置 | 结果 |
| --- | --- | --- |
| 职业指南严格校验 | `npm run career:embodied:check` | exit 0；capabilities 53 / topics 47 / units 225 / questions 36 / roadmaps 5 / frontier 10；errors 0 / warnings 0 |
| 覆盖报告 | `npm run career:embodied:report` | exit 0；`output/career-embodied-ai-report.json` 与 `coverage.md`（144 行）；valid true；pathAligned 47/47 |
| 全站职业指南回归 | `npm run career:check` | 15 份指南全部通过（0 errors / 0 warnings） |
| 知识库校验 | `node scripts/knowledge-report.mjs` | 231 主题 / 1,064 单元 / 1,704 来源 / 25 演进主线 / 17 路径；errors 0 / warnings 0；路径覆盖 100% |
| Core 理论严格审计 | `node scripts/theory-report.mjs --domain core --strict --write-coverage` | 7 branches / 63 topics / 277 units；issues 0；重写 `docs/core-theory/coverage.md` |
| Eval 理论严格审计 | `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 3 branches / 35 topics / 170 units；issues 0；重写 `docs/eval-theory/coverage.md` |
| 内容审计 | `node scripts/core-audit.mjs`；`node scripts/eval-audit.mjs` | 均 issues 0 / warnings 0；新增单元长度/结构/公式/表格/代码块/内部链接/来源要求全部满足 |
| 架构/类型检查 | `npm run check` | 300 文件；0 errors / 0 warnings / 47 hints |
| 站点构建 | `npm run build` | exit 0；1,579 HTML 文件；构建约 4m 27s；静态测试 `.katex-error` 0 |
| Node 全量测试 | `npm test` | **142 tests / 142 pass / 0 fail**；含 `tests/career-embodied-ai.test.mjs` 8 项与 15 份指南回归 |
| 浏览器/无障碍 | `CHROMIUM_PATH=... npm run test:browser` | exit 0；`browser checks passed`；覆盖具身全流程、搜索、收藏/阶段持久化、320px 无溢出、axe 0 严重/中等问题 |
| 文档同步 | `node scripts/sync-design.mjs --check` | exit 0；`docs/design/10-knowledge-system.md` 目录与 231 主题一致 |
| 87 端口部署 | `output/lan/public`；备份 `output/lan/previous-1798377624` | `/careers/embodied-ai-engineer/`、`/careers/`（15 卡）、`/paths/embodied/`、章节页与新增单元页均 HTTP 200；未知路径 404 |

完整命令结果与问题修复记录见 [`qa-log.md`](qa-log.md)；缺口判定与验证见 [`gap-audit.md`](gap-audit.md)。

## 3. 关键实现说明

- **岗位证据不直接拼 JD**：30 条 A 级样本按实际职责归类，提炼跨组织通用能力（任务/ODD 与闭环、感知/数据、模仿/RL/控制、VLA/世界模型、Sim-to-Real/实时、真机评测/物理安全），再单列公司/团队特定方向（VLA/后训练、人形全身/灵巧、运动 MPC、机电/控制集成、数据/部署等），避免把单一公司要求写成行业门槛。国内岗位补充仅作为 B 级目录证据记录，未伪造成 A 级。
- **为什么学、顺序、深度、验收、组合**：每个能力标注四档重要性、L1–L4 要求、所在阶段、检验任务与配套面试题；`embodied` 路径按先修关系拆成 6 核心阶段 + 3 进阶组 + 2 前沿组，覆盖 47/47 职业主题；每项能力在 workflow/playbook/frontier 中都有使用。
- **复用优先、按缺口回补**：47 个主题绝大多数复用既有数学、RL、多模态、评估/安全与研究基础单元；只对生成式动作/灵巧腿足、3D 几何/SLAM/场景、世界模型/Sim-to-Real/物理安全、具身仿真/现场/安全关键评测等缺口新增 12 个单元（3 个新主题 + 1 个主题扩展）。新单元通过 core/eval 理论严格检查与内容审计，并同步领域数据、主题页与覆盖文档。
- **面试体系**：36 题覆盖定义辨析、机制解释、公式推导、场景诊断、系统设计与深入追问；14 题含显式公式（动作块/观测年龄、流匹配目标、摩擦锥/阻抗、捕获点、CBF/停止距离/PPV、MPPI/rollout 误差、延迟预算、CI 等），6 道推导题提供可核算手算步骤；所有题被能力映射引用。
- **范围约束**：前沿与场景题讨论研究设计、测量、失败模式与安全边界，不提供可运行攻击代码或工程 Demo；实现与推导属于理论/分析层，真机/接触/延迟结论均要求证据边界。

## 4. 剩余缺口与边界

1. **招聘样本地理与机构偏差**：30 条 A 级证据以美国具身/人形/机器人基础模型公司为主；中国、欧洲、日本、学术界与监管岗位未纳入同规模样本。已对宇树科技官方招聘目录做 B 级补充核查（可见具身智能算法/软件、具身数据评估、深度强化学习、AI 算法等标题），但详情页动态前端未稳定读取正文；国内其他公司未取得稳定官方正文。后续应按季度补采，不应用 B 级标题/第三方摘要替代 A 级证据。
2. **证据成熟度**：2026 具身数据/世界模型/安全/评测材料多为预印本或厂商报告，真机/接触/触觉/人形安全的一手同行评议与公开数据仍少于语言模型；指南已标注来源与边界，不把实验结果写成安全认证。
3. **岗位动态性**：招聘页与团队方向会变化；本次为 2026-12-27 快照，建议季度复核 `profile.evidence`、趋势与前沿信号，能力模型不依赖单一岗位是否仍开放。
4. **有意的范围外内容**：按任务约束未建设工程实战、运行代码、Demo、真机部署或攻击配方；未系统调研高校课程、薪资/签证/安全审查细则与具体面试流程；这些不影响能力体系，但会影响个体求职策略。
5. **高阶/选修能力**：EAI-C52（人机协作、安全案例与发布治理）为 advanced，EAI-C53（规模化部署、运营与跨团队技术判断）为 elective；二者已有知识映射、检验与面试题，预期在 L2+/L4 或持续学习中达到，不是入门门槛。
6. **真人/真机数据验证缺失**：本指南未做真实机器人实验；真机、接触、遥操作、现场安全指标与统计假设需在实际项目中验证，指南给出的是可迁移的建模、推导、诊断与验证方法。

## 5. 维护建议

- 数据唯一来源：`src/data/careers/embodied-*.json`、`src/data/careers/embodied-interview/`；改动后依次运行 `npm run career:embodied:report`、`npm run career:embodied:check`、`node scripts/knowledge-report.mjs`。
- 新增或调整知识单元时回到所属 `core.mm.*` / `ev.eval.*` 主题，补齐单元文件、主题页表格/图、领域数据与来源，再跑 `theory-report --domain core/eval --strict --write-coverage`、`core-audit`、`eval-audit`、`npm run docs:sync`。
- 新增能力/主题后同步 `embodied-model.json`、`embodied-learning.json`、面试题引用、路径 `embodied` 与 `tests/career-embodied-ai.test.mjs` 的计数断言；全站回归用 `npm run career:check && npm test && npm run build && npm run test:browser`。
- 部署沿用 87 端口静态目录：备份旧版本为 `output/lan/previous-<时间戳>`，同步 `dist/` 到 `output/lan/public`，抽查关键 URL 与 `catalog.json`；保留可回滚版本。
