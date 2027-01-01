# 具身智能算法工程师岗位指南 · 统一创作简报

- 更新：2026-12-31
- 适用：`src/content/guides/embodied-ai-engineer/*.mdx` 全书 100 页
- 依据：`src/data/careers/embodied-*.json`、`docs/design/32-embodied-ai-engineer-career-guide.md`、`docs/design/34-guide-system.md`

## 1. 这本书要解决的问题

读者读完不是“知道具身智能有哪些热词”，而是能在物理闭环、接触、延迟、分布偏移与统计不确定性同时存在的条件下：

1. 把“让机器人做 X”写成任务规格、ODD、成功/失败/接管/安全口径、闭环接口与可检验假设；
2. 推导几何、运动学、动力学、阻抗/MPC、动作块、扩散/流匹配、RL、CBF、延迟与评估统计的关键量，并说清假设；
3. 设计数据采集、模仿/RL、VLA 预训练/后训练、世界模型与 Sim-to-Real 方案，解释其收益、代价和失效边界；
4. 诊断“仿真好、真机差”“离线好、闭环差”“平均延迟低、偶尔卡顿”“换站点就掉点”等真实问题；
5. 把评估、物理安全、人机协作与发布治理转成可复核的证据链，明确残余风险和回滚条件。

写作对象是从入门到专家的工程师与研究者。默认读者具备线性代数、概率统计、Python 与基础深度学习；不要求在真实机器人上工作过。控制、三维视觉、RL 等先修均在相应篇章用本岗位语言重建，不假设读者已修过机器人学。

## 2. 统一表达约定

- 一页只回答一个核心问题。标题给出问题或判断，不堆术语。
- 开头 `<Insight>` 给可复述的结论；随后用具体场景或最小数字展开，再讲原理、算例、边界与下一步。不要写“在当今时代”“总而言之”“值得注意的是”“不仅仅是……更是……”。
- 每页 1300–2100 个汉字（硬门槛 1100，超过 2600 会警告）。至少一个表格、公式、代码、Mermaid 或可计算的 `<Example>`。
- 术语首次出现给中文、英文原名与一句解释；具体事实给来源；预印本标“预印本”，不把单篇结果写成定论。区分经典理论、行业主流、试点/前沿与未解决问题。
- 公式中不使用中文；正文与公式中的小于号用 `&lt;` 或 `\lt`；金额写成“0.50 美元”，避免裸 `$` 被当成数学定界符。
- 每页恰有 1 个 `<Insight>`、至少 3 个 `##`、至少 1 个 `<Warning>` 或 `<Compare>`，结尾有 `<Reflection>`、`<Exercise>` 与 `<FurtherReading>`（2–4 条，优先原子链接，至少 1 条真实外部来源）。
- frontmatter：`title`、`summary`（≥20 字）、`updated: 2026-12-31`、`atoms`（≥2 个真实主题/单元 ID）、`outcomes`（2–4 条）。
- 可用组件：`Insight`、`Warning`、`Tip`、`Note`、`Callout`、`Example`、`Compare`/`CompareSide`、`Disclosure`、`Reflection`、`Exercise`、`Quote`、`Figure`、`FurtherReading`、`Term`、`AtomRef`、`Mermaid`。不认识的 HTML 标签不会渲染，正文中不要写裸 `<`。
- 站内页面链接格式 `/guides/embodied-ai-engineer/<slug>/`；知识链接用 `[标题](topic:<id>)` 或 `[标题](unit:<id>)`；只引用 `src/data/knowledge/domains/*.json` 中存在的 ID。页面 frontmatter 的 `atoms` 用页面清单给定的 ID，不要改动或少于 2 个。
- 代码块标注语言；图优先用 Mermaid，避免难以维护的复杂 SVG。
- 每页结尾自然承接，不写“下一章我们将……”的空洞预告；可以用一句具体问题把读者推向下一篇。

## 3. 贯穿案例：Tern Robotics 与 Project Harbor

**Tern Robotics** 是虚构机器人公司，所有公司、模型、人物与数字均为教学虚构，不对应任何真实机构。

- **Tern-1**：移动操作机器人，全向底盘 + 7-DoF 机械臂 + 两指夹爪；头部与腕部共 3 路 RGB-D（30 Hz，腕部 20 Hz）；关节状态 50 Hz；高层策略 5 Hz，输出 16 步动作块（3.2 秒），执行层按 10 Hz 插值跟踪；低层关节阻抗/位置环 200 Hz；安全监控 500 Hz。
- **Tern-H**：Tern-1 的灵巧变体，16-DoF 腱驱动手，4 个指尖各一个 8×8 触觉阵列（100 Hz），另有腕部六维力/力矩传感器（200 Hz）。
- **Harbor-120**：120 小时遥操作数据，14 类任务，3 个站点（A/B/C），6 名操作员；每条 episode 记录任务、操作员、站点、标定版本、关节/图像/动作/力/触觉、成功与失败原因。
- **Breakwater**：仿真套件，200 个场景、14 类任务，支持并行与随机种子；**Beacon**：现场评估协议，主指标为首次尝试成功率、人工接管率、单位成功成本、严重安全事件。
- **Logbook**：数据版本与实验台账；**Helm**：机载运行时（模型加载、动作块缓存、看门狗、降级）；**Guardline**：安全监控与授权层；**Lookout**：世界模型研究原型。
- **Project Harbor**：把 Tern-1 从 3 个站点的小批试点推到多站点部署的跨团队项目。全书用它串起任务、数据、策略、部署与安全决策。

### 3.1 全书统一算例锚点

- 策略输出 5 Hz、动作块 H=16（3.2 秒）；一次策略推理 p95=160 ms；若每块都等推理完成再执行，观测年龄至少 0.16 秒；若每 4 步刷新并保留旧块尾部，需单独计算最坏观测年龄与块内漂移。
- 标定误差：重投影误差 1.2 px（640×480、焦距 525 px、深度 0.8 m）约等于 1.8 mm 像素方向误差；仅说明标定残差，不等于任务误差。
- 停止距离：速度 1.0 m/s，检测+决策 0.15 s，制动 0.10 s，保守距离约 0.25 m；加上 0.2 s 通信/执行延迟则为 0.45 m。
- 阻抗：$K=200$ N/m、外力 10 N 时准静态位移 5 cm；$B=40$ N·s/m 决定弛豫时间 $B/K=0.2$ s。
- 摩擦：$\mu=0.5$、法向力 20 N 时切向承载上限 10 N；力闭合需同时满足摩擦锥与力矩平衡。
- 抓取/操作：Tern-H 单指接触力上限 15 N，四指合计 60 N；不要把“夹得紧”直接等同于“抓得稳”。
- 步态：质心高度 0.8 m，$\omega=\sqrt{g/z_c}\approx 3.5$ s$^{-1}$；速度 0.6 m/s 时捕获点前移 $x=\dot{x}/\omega\approx 0.17$ m。
- 数据：Harbor-120 的 120 小时 = 432,000 秒；若平均 episode 30 秒，约 14,400 条；失败样本占 18%，其中 40% 为抓取滑移、25% 为遮挡、20% 为超时、15% 为其他。
- 评估：Beacon 100 次首次尝试成功率从 61% 提到 72%（+11 个百分点）；n=100 时 Wilson 95% 区间分别约 [51.2%, 70.0%] 与 [62.5%, 79.9%]，差异不是“谁高谁低”一句话能说完；配对试验用 McNemar。每组 100 次、基线 0.61、目标 0.72 的粗略功效约 0.37（教学近似），要稳定检出 11 个点需要更大样本或配对设计。
- 仿真—真机：Breakwater 上 14 类任务平均 82%，Beacon 现场 61%，差距 21 个百分点；不同任务差距 4–35 个百分点，必须按任务/站点分解，不能只报一个平均。
- 延迟：推理 120 ms + 图像 33 ms + 排队 20 ms + 动作执行 40 ms = 213 ms；控制层只能补偿已知延迟，不能消除分布尾部。
- 安全：检测半径 0.8 m、人类最大速度 1.5 m/s、系统反应 0.25 s 时，最坏接近量 0.375 m；保护距离要再叠加制动距离与测量不确定度。
- 世界模型：规划时域 12 步、每步 0.2 s 即为 2.4 秒想象；视频模型在 4 步后误差开始主导，不能把“画面清楚”当作“接触正确”。
- 统计：同一站点 5 个场景各 20 次（100 次）与 100 个独立场景各 1 次不是同一设计；聚类会放大区间，设计效应 $\sqrt{1+(m-1)\rho}$。

### 3.2 统一术语

具身智能、视觉—语言—动作模型（VLA）、开放词汇、示教/遥操作、动作块（action chunk）、时间集成（temporal ensembling）、行为克隆（BC）、DAgger、扩散策略、流匹配（flow matching）、离线 RL、域随机化（DR）、Sim-to-Real、系统辨识、数字孪生、占位/ESDF、手眼标定、IMU 预积分、因子图、VIO/SLAM、6D 位姿、TSDF、NeRF/3DGS、阻抗/导纳、力闭合、摩擦锥、WBC、MPC/LQR/MPPI、LIPM/ZMP/捕获点、CMDP、安全集/CBF、安全案例、残余风险、首次尝试成功率（FTAS）、人工接管（HIL）、单位成功成本、Wilson 区间、McNemar 检验、设计效应、前向/逆运动学、雅可比、奇异、SE(3)、RSSM、TAMP、EDF、看门狗。

## 4. 教学主线

`任务与物理闭环 → 几何/动力学/控制 → 三维感知 → 数据与模仿 → RL 与接触 → VLA 与基础模型 → 世界模型与规划 → Sim-to-Real 与实时 → 评估/安全/规模化 → 前沿综合`。

每一篇回答上一篇留下的问题：

- 建模篇把“会做”拆成状态、动作、接触与控制；
- 感知篇解释机器人如何知道“在哪、看到什么、有多确定”；
- 数据篇解释策略为什么会被数据分布和动作表示限制；
- RL 篇解释如何超过示教，以及奖励/接触/安全为何是主要难点；
- VLA 篇把基础模型接到动作上，并算清后训练、泛化与延迟的账；
- 世界模型篇追问“预测能不能用于规划”；
- 仿真与部署篇把仿真差距、系统辨识和实时预算落到工程；
- 评估与安全篇把成功率、统计区间、安全案例和机队运营连成证据链；
- 前沿篇不追热点，而是区分已部署、试点与未解决问题。

## 5. 外部来源原则

优先引用 `src/data/knowledge/sources.json` 中的原始论文与官方文档，例如：

- 基础与课程：`Modern Robotics`（https://hades.mech.northwestern.edu/index.php/Modern_Robotics）、MIT `Underactuated Robotics`（https://underactuated.mit.edu/）、Stanford CS224R（https://cs224r.stanford.edu/）、`Probabilistic Robotics`（Thrun/Burgard/Fox）。
- 模仿与生成式动作：`diffusion-policy`（https://arxiv.org/abs/2303.04137）、`act-2023`（https://arxiv.org/abs/2304.13705）、`pi0-2024`（https://arxiv.org/abs/2410.24164）、`flow-matching` 相关原始论文。
- VLA/基础模型：`rt1-2022`、`rt2-2023`、`openvla`（https://arxiv.org/abs/2406.09246）、`octo-2024`、`gr00t-n1-2025`（https://arxiv.org/abs/2503.14734）、`pi05-2025`（https://arxiv.org/abs/2504.16054）、`gemini-robotics-2025`（https://arxiv.org/abs/2503.20020）、`gemini-robotics15-2025`（https://arxiv.org/abs/2510.03342）。
- 仿真/基准：`isaac-gym-2021`、`maniskill3-2024`、`libero-2023`、`calvin-2021`、`rlbench-2019`、`robomimic-2021`、`metaworld-2019`、`lerobot-docs`（https://huggingface.co/docs/lerobot/index）。
- 物理与安全：`mujoco-docs`、`isaac-lab-docs`、`learning-to-walk-2021`、`whole-body-mpc-2023`、`humanoid-loco-manipulation-2025`、`domain-randomization-2017`。
- 2025–2026 预印本：`embodiment-gap-2026`、`tactile-robot-learning-2026`、`hierarchical-dexterous-2026`、`silent-failures-physical-ai-2026`、`mia-vla-bench-2026`、`household-hazards-vla-2026`、`robots-need-more-2026`、`no-free-checker-2026`；引用时标明“预印本”或“综述”，不当作定论。

不编造精确数字。教材/课程链接用官方主页；论文给 arXiv 页面；标准给 ISO 官方页面或正式编号。算例中的数字若为教学设定，正文写“教学设定”。

## 6. 每页自检清单

- [ ] frontmatter 完整，atoms 与页面清单一致且有效，outcomes 2–4 条。
- [ ] 恰有 1 个 Insight；至少 3 个 `##`；至少 1 个 Warning/Compare；有 Reflection、Exercise、FurtherReading。
- [ ] 正文 1300–2100 汉字；至少一个具体数字/公式/代码/图/表/Example。
- [ ] 核心问题单一；标题、第一段和结尾彼此呼应；没有空话和重复。
- [ ] 公式无中文；`<` 写成 `&lt;` 或 `\lt`；没有裸 `$` 金额；代码块有语言标记。
- [ ] 外部链接真实；预印本标注；没有把教学数字写成实证结论。
- [ ] 页内链接只指向 manifest 中存在的 slug；原子链接只指向存在的 topic/unit。
