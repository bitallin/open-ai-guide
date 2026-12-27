# 具身智能算法工程师职业指南 · 知识缺口审计与补齐

- 日期：2026-12-27
- 目标：逐项核对 53 项能力所需知识主题/单元的支撑，复用全站唯一知识页面，不复制正文。
- 结果：职业模型 47 个去重知识主题全部被 `embodied` 路径或先修闭包覆盖；`knowledge-report` errors 0 / warnings 0；`core`/`eval` 理论严格检查 issues 0；core/eval 内容审计 0 issues / 0 warnings。

## 1. 审计前状态

- 全站知识：228 个主题、1,052 个单元、1,672 条来源；`core.mm.embodied` 仅有 4 个单元（VLA、数据、端侧、挑战），没有独立的 3D 几何/场景、Sim-to-Real/物理安全与具身评测主题。
- `core.mm.embodied` 4 个单元难以承载：生成式动作（扩散/ACT/流匹配）、灵巧/触觉/力控、腿足/全身/MPC、3D 感知/标定/场景、世界模型/Sim-to-Real/物理安全、仿真-真机-安全关键评测。
- 原 `embodied` 路径只有基础/感知/策略/部署等少量主题，无法覆盖岗位模型的 8 个能力领域与 47 个主题。

## 2. 补齐内容（12 个新单元 + 3 个新主题 + 1 个主题扩展）

| 主题 | 新/改单元 | 页面 | 支撑能力 |
| --- | --- | --- | --- |
| `core.mm.embodied`（扩展为 7 单元） | `policy` 生成式动作：扩散、ACT 与流匹配 | `src/content/handbook/core/mm/embodied/policy.md` | C18–C20、C28–C32、C45 |
| `core.mm.embodied` | `contact` 灵巧操作、触觉与接触丰富控制 | `src/content/handbook/core/mm/embodied/contact.md` | C25–C27、C03–C06 |
| `core.mm.embodied` | `locomotion` 腿足运动、全身控制与移动操作 | `src/content/handbook/core/mm/embodied/locomotion.md` | C23–C24、C27 |
| `core.mm.3d`（新主题，3 单元） | `geometry` 多视图几何、相机模型与机器人标定 | `src/content/handbook/core/mm/3d/geometry.md` | C03、C08、C10 |
| `core.mm.3d` | `slam` 深度估计、位姿跟踪、SLAM 与占用地图 | `src/content/handbook/core/mm/3d/slam.md` | C09、C11、C39 |
| `core.mm.3d` | `scene` 场景表示、开放词汇三维感知与仿真就绪资产 | `src/content/handbook/core/mm/3d/scene.md` | C09、C12–C13、C39 |
| `core.mm.robot`（新主题，3 单元） | `world` 具身世界模型、预测与规划 | `src/content/handbook/core/mm/robot/world.md` | C35–C37、C24 |
| `core.mm.robot` | `sim2real` Sim-to-Real：系统辨识、域随机化与数字孪生 | `src/content/handbook/core/mm/robot/sim2real.md` | C41–C44、C42 |
| `core.mm.robot` | `safety` 物理安全、约束控制与人机协作 | `src/content/handbook/core/mm/robot/safety.md` | C27、C49、C51–C53 |
| `ev.eval.embodied`（新主题，3 单元） | `sim` 具身仿真基准、任务套件与泛化评估 | `src/content/handbook/eval/eval/embodied/sim.md` | C44、C47、C49–C50 |
| `ev.eval.embodied` | `field` 真机与现场评估 | `src/content/handbook/eval/eval/embodied/field.md` | C48–C49、C53 |
| `ev.eval.embodied` | `critical` 安全关键场景、人机协作与具身安全案例评测 | `src/content/handbook/eval/eval/embodied/critical.md` | C49、C51–C53 |

同步更新：`core.json`（新主题与单元、来源引用）、`eval.json`（`ev.eval.embodied` 与来源引用）、新主题页 `core/mm/3d.md`、`core/mm/robot.md`、`eval/eval/embodied.md`、`core/mm/embodied.md`（7 单元）、`core/mm.md`（11 主题/45 单元）、`eval/eval.md`（12 主题含具身评测）、`paths.json` 的 `embodied` 路径与先修闭包。

## 3. 审计后状态

- 知识：231 个主题、1,064 个单元、1,704 条来源、25 条演进主线、17 条岗位路径；`knowledge-report` errors 0 / warnings 0 / coverage 100。
- core 理论：7 branches / 63 topics / 277 units 完成检查，issues 0；core-audit 0 issues / 0 warnings。
- eval 理论：3 branches / 35 topics / 170 units 完成检查，issues 0；eval-audit 0 issues / 0 warnings。
- 新增单元均满足理论正文标准（≥6000 非空白字符、≥1200 汉字、≥9 类章节、≥5 公式、≥2 表格、代码块、≥2 内部链接、来源链接与 2024+ 来源、证据类型关键词）。
- `embodied` 路径：6 核心阶段 + 3 进阶组 + 2 前沿组 + 16 条面试重点；47/47 职业主题被覆盖或位于先修闭包。

## 4. 剩余缺口

- 真机/接触/触觉/人形安全的一手同行评议与公开数据仍少于语言模型；部分 2026 材料为预印本或厂商报告。
- 中文/国内具身岗位、学术界与监管岗位未作同规模调研。
- 没有实际机器人硬件与工程 Demo 验证；本指南聚焦理论、推导、诊断与系统判断，不能替代真实机器人/数据/部署经验。
