# 具身智能算法工程师岗位指南 · 验收报告

- 完成日期：2026-12-31
- 状态：**已完成**（10 篇 / 30 章 / 100 页）
- 入口：`/guides/embodied-ai-engineer/`；参考手册：`/careers/embodied-ai-engineer/`；路径：`/paths/embodied/`
- 依据：`docs/design/32-embodied-ai-engineer-career-guide.md`、`docs/design/34-guide-system.md`、`src/data/careers/embodied-*.json` 与 `src/data/knowledge/`

## 1. 交付总览

| 维度 | 交付 | 规模 / 结果 |
| --- | --- | --- |
| 正文 | `src/content/guides/embodied-ai-engineer/*.mdx` | 10 篇 / 30 章 / 100 页；168,821 个汉字；约 664 分钟阅读 |
| 课程设计 | `guide-plan.md`、`guide-spec.json` | 逆向教学设计、53 项能力映射、逐页问题与验收约定 |
| 创作简报 | `guide-brief.md`、`guide-research.md` | Tern-1/Project Harbor 贯穿案例、统一数字、术语、来源与二次调研 |
| 清单与导航 | `books.json`；`guide-report.mjs`；`package.json` | 第 15 本书；published；10 篇结构；`guide:report:embodied`、`guide:lint:embodied` |
| 阅读地图 | `public/guides/embodied-map.svg`；`how-to-read-this-book.mdx` | 10 篇先修关系与三条学习主线，作为 Guide 内 Figure |
| 能力覆盖 | 页面 atoms → 53 项能力、47 个主题 | 53/53 能力、47/47 主题、36/36 面试题、10/10 前沿 |
| 测试 | `tests/guides.test.mjs`、`tests/browser.mjs` | 清单、authoring primitives、100 页构建、catalog、浏览器/axe、320px |
| 文档 | `guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、本报告 | 设计、进度、覆盖与验收可追溯；README 与设计文档同步为十五本书 |

## 2. 教学结构与内容

- **主线**：物理闭环任务规格 → 几何/动力学/控制 → 三维感知 → 数据引擎与模仿 → RL 与接触 → VLA 与基础模型 → 世界模型与规划 → Sim-to-Real 与实时 → 评估/安全/规模化 → 前沿综合。
- **十篇**：
  1. 入门 · 岗位、闭环与阅读地图（5 页）
  2. 具身建模基础：几何、运动学、动力学与控制（11 页）
  3. 三维感知、状态估计与场景理解（10 页）
  4. 机器人数据、示范学习与生成式策略（10 页）
  5. 强化学习、运动控制与灵巧操作（11 页）
  6. VLA 与具身基础模型（11 页）
  7. 世界模型、规划与长程自主（9 页）
  8. 仿真、Sim-to-Real 与实时部署（10 页）
  9. 评估、物理安全、人机协作与规模化（12 页）
  10. 前沿、面试与综合挑战（11 页）
- **贯穿案例**：Tern Robotics（虚构）；Tern-1（7-DoF 臂 + 两指夹爪，3 路 RGB-D，策略 5 Hz、动作块 16 步、执行 10 Hz、低层 200 Hz、安全 500 Hz）；Tern-H（16-DoF 腱驱动手、4 个 8×8 指尖触觉阵列）；Harbor-120（120 小时、14 类任务、3 站点、6 操作员、失败 18%）；Breakwater（200 场景）；Beacon；Logbook；Helm；Guardline；Lookout；Project Harbor。所有公司与数字为教学虚构。
- **写作原语**：Insight 100、Warning 99、Compare 51（105 sides）、Reflection 100、Exercise 100、FurtherReading 100、Example 16、Table 108、Block math 173、Code block 4、Mermaid 3、Figure 1、Term 5、AtomRef 2、Quote 1、Disclosure 1、Note 1、Tip 1、Callout 1。
- **实践闭环**：每页有 Reflection 与 Exercise；重点算例包括 SE(3) 复合、雅可比/阻尼最小二乘、阻抗与摩擦锥、MPC/QP、动作块与延迟、扩散/流匹配目标、BC 复合误差、DAgger、CQL/IQL、PPO/GAE、捕获点、CBF/停止距离、Wilson/McNemar/设计效应、安全案例与 Go/No-Go。
- **范围纪律**：不把演示或仿真分数当现场证据；CBF、安全案例、预印本结论均给出假设与边界；不提供真实危险操作配方。

## 3. 覆盖与质量证据

`node scripts/guide-report.mjs --role embodied-ai-engineer --strict --write`：

- 10 篇 / 30 章 / 100 页；168,821 个汉字；约 664 分钟；平均 1,688 汉字/页
- 53/53 能力、47/47 职业主题、36/36 面试题、10/10 前沿（F1–F10）
- 结构问题 0；提示 0；正文 1,405–2,004 汉字，没有过短/过长页
- `GUIDE_ROLE=embodied-ai-engineer node scripts/guide-page-lint.mjs --all`：100/100 通过

逐页统计、能力映射与前沿映射见 [`guide-coverage.md`](guide-coverage.md) 与 `output/guide-report-embodied.json`。

## 4. 四个视角的审校

- **初学者**：第 1 篇从“演示 90% 与现场 61% 的差别”进入岗位，再以闭环五段建立全书地图；第 2–3 篇在需要时才引入线性代数、概率与控制公式，并给出 Tern-1 数值算例。每页先给 Insight，再展开直觉、公式与边界，练习分入门/中级/高级，不要求读者先完成机器人学学位。
- **资深工程师**：关键推导均带假设与手算；延迟统一为“策略推理 p95 160 ms / 链路按分项 p95 相加 253 ms”，并区分平均、p95 与 p99.9；动作块、刷新周期、观测年龄、占空比与安全距离的计算相互一致；安全案例、故障注入、发布门坎与回滚条件写成可执行清单。
- **领域专家**：区分经典理论、行业主流、试点与未解决问题；VLA、触觉、人形、世界模型与端侧部署的表述标注预印本与证据状态；不把视频保真当可控，不把仿真分数当现场泛化，不把“没出事故”当安全证明；明确教学数字不对应真实公司或行业基准。
- **技术编辑**：统一术语（ODD、观测年龄、动作块、时间集成、力闭合、CBF、FTAS、HIL、MTBF、PPV 等）；统一“推理 p95 160 ms”与“全链路 253 ms”口径；修正观测年龄 0.96 s 与刷新频率 1.25 次/秒算例；修正聚类 Wilson 区间与 64% 区间；替换失效的 Underactuated 链接；修正 `CompareSide` 闭合标签导致的 MDX 错误；清理占位词与旧统计数字。

## 5. 验收命令与结果

| 验收项 | 命令 / 位置 | 结果 |
| --- | --- | --- |
| 单页 lint | `GUIDE_ROLE=embodied-ai-engineer node scripts/guide-page-lint.mjs --all` | 100/100 通过 |
| 结构/覆盖报告 | `node scripts/guide-report.mjs --role embodied-ai-engineer --strict --write` | exit 0；10/30/100；53/53、47/47、36/36、10/10；issues 0；warnings 0 |
| 类型/内容检查 | `npm run check` | 0 errors / 0 warnings / 49 hints |
| 全站构建 | `npm run build` | exit 0；2,959 页，Complete（5 分 50 秒） |
| Guide 测试 | `npm run guide:check` | 33/33 通过 |
| 全站 Node 测试 | `npm test` | 183/183 通过，0 失败 |
| 浏览器/无障碍 | `CHROMIUM_PATH=… npm run test:browser` | exit 0；`browser checks passed`；覆盖具身 Guide 落地页、文章页、Figure、KaTeX、收藏/继续阅读、搜索与 320px/axe |
| 外部链接 | 147 个唯一 URL，`curl -L` 批量检查 | 135 个返回 2xx/3xx；12 个出版社/标准/文档站在自动请求下返回 403（反爬），未发现 404；失效的 Underactuated 章节链接已替换为 200 页面 |

## 6. 审校中修正的问题

- 第 1 篇观测年龄算例原写“每 4 步刷新、0.4+0.16=0.56 s”，与 0.8 s 刷新周期不符；改为 0.8+0.16=0.96 s。
- 动作表示页原写“每 4 步刷新每秒推理 2.5 次”，应为 5 Hz ÷ 4 = 1.25 次/秒；已修正。
- 多处「端到端 p95 160 ms」与延迟页的「全链路 p95 253 ms」冲突；全书统一为“策略推理 p95 160 ms；链路按分项相加 253 ms”，计算观测年龄时注明下界。
- Wilson 区间统一为 61/100 → [51.2%, 70.0%]、72/100 → [62.5%, 79.9%]；64% → [54.2%, 72.7%]；聚类校正（n_eff=34.5）改为 [55.4%, 84.2%]。
- 修正 `human-robot-collaboration-safety-case.mdx` 中与正文同行的 `</CompareSide>`，解决 MDX 构建失败。
- 将 404 的 `https://underactuated.mit.edu/lipm.html` 换为 `https://underactuated.mit.edu/simple_legs.html`；对含括号的 Wikipedia 链接做 URL 编码。
- 补充 Quote、Disclosure、Note、Tip、Callout、Term、AtomRef 与 4 个代码块，避免只有“Insight + Warning”的单一节奏；全书不再有缺失的通用组件。
- 将 `latent-world-model-rssm-intercept` 更名为 `latent-world-model-rssm-elbo`，使 slug 与内容一致。
- 修正 `guide-report.mjs` 对 `embodied-interview/all.json` 的重复计数，使面试题口径与职业模型的 36 题一致。

## 7. 剩余缺口与维护

1. **招聘样本偏差**：岗位模型仍基于 30 条美国具身/人形公司 A 级岗位证据；中国、欧洲、日本与学术界岗位未纳入同规模样本。Guide 的能力设计尽量跨公司，但读者应把具体职级/年限要求视为公司特定条件。
2. **预印本与快速演进**：2025–2026 的 VLA、触觉、世界模型、安全案例与端侧部署多为预印本、技术报告或厂商材料；书中标注了证据状态，仍会随时间变化。建议季度复核 `embodied-frontier.json`、前沿 5 页与相关来源。
3. **教学数字为虚构**：Tern Robotics、Tern-1、Harbor-120、Breakwater、Beacon 与所有百分比、延迟、力/距离数字用于训练计算与判断，不代表任何真实公司、模型或行业基准。
4. **外部链接**：12 个 URL 对自动请求返回 403（OpenCV 文档、ISO、MIT Press、Science、Linux Foundation Wiki、Caltech 等），通常是反爬或地区策略；读者浏览器可访问性可能不同。维护时应重新批量核验。
5. **不提供真实机器人部署配方**：接触控制、CBF、故障注入与安全案例按“可审计的设计原则”讨论；具体硬件上的参数必须经系统辨识、风险评估与现场试验确定。
6. **持续更新流程**：修改正文后依次运行 `npm run guide:lint:embodied`、`npm run guide:report:embodied`、`node --test tests/guides.test.mjs`、`npm run check`、`npm run build`、`npm test` 与浏览器检查；页数/章节变化时同步 `books.json`、`tests/guides.test.mjs`、`guide-plan.md` 与 README 计数。
