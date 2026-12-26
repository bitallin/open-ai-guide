# 大模型预训练工程师职业指南 · 验收记录

- 日期：2026-12-25
- 验收对象：职业指南数据、12 个页面（入口 + 岗位全景 + 10 个专题）、关联的知识库改动、路径升级、导航/搜索/进度集成。
- 结论：**全部自动门禁通过**；真实残余缺口见第 5 节。

## 1. 数据与能力模型

`node scripts/career-report.mjs --strict --write`：**errors 0 / warnings 0**，生成 `output/career-report.json`。

| 项目 | 结果 |
| --- | --- |
| 能力领域 / 模块 / 能力 | 7 / 21 / 35 |
| 重要度 | 必学 24、重点 5、进阶 4、选修 2 |
| 知识主题 / 知识单元 | 78 / 352（全部 `published`） |
| 学习阶段 / 路线 | 7 / 5（每条路线均覆盖全部阶段） |
| 能力依赖 | 68 条（硬 58、软 10），无环，满足阶段顺序 |
| 面试题 | 36 题，6 类各 6 题；平均参考答案 571 字，共 20,589 字；72 个追问、146 个关键点 |
| 前沿专题 | 10（主流 5 / 规模试点 4 / 观察 1） |
| 来源引用 | 直接引用 406 个来源，其中 225 个为 2024+；全站来源总数 1,522 |
| 岗位路径对齐 | `pretraining` 路径（含先修闭包）覆盖 78/78 个职业指南主题；路径覆盖 86 主题 + 15 项先修 |

**逐项检查**：35/35 能力有 ≥2 主题、可观察目标、检验任务、阶段与 ≥1 道面试题；报告中的 `coverage` 全部为 35/35，`allTopicsPublished=true`。完整清单见 [coverage.md](coverage.md)。

## 2. 内容质量审查

- 所有 35 项能力都有 `objective`（为什么学/能做什么）、`check`（如何检验）与 `failure`（常见失败），不是术语表。
- 学习阶段均有 `explain / derive / analyze / compare / judge` 五类成果（每类 ≥2 条）、≥2 条可观察门禁与常见失败。
- 36 道题全部含考察意图、2 段以上参考答案、≥3 个关键点、≥1 个追问、≥1 个陷阱与主题映射；6 道推导题包含公式（KaTeX 渲染）。
- 6 个综合问题解决剧本把能力链组合到预算配方、loss spike、验证 loss/下游不一致、数据墙、结构/部署成本、8K→256K 长上下文。
- 6 个职业发展方向（研究、系统、数据、后训练、推理、技术负责人）给出需补能力、相邻方向、转型证据、风险与对应岗位路径。
- 行业通用能力与公司/岗位特定要求分开记录；A/B 级证据划分与调研限制见 [research-log.md](research-log.md) 与指南 `sources/` 页。

## 3. 知识缺口补齐与回归

| 修改 | 验证 |
| --- | --- |
| `core.pretrain.optim.optimizers` 增加 Muon 机制、证据与工程边界小节，并更新摘要/keypoint/来源 | `core-audit` issues 0；`theory-report --domain core --strict` 320/320、issues 0 |
| `core.pretrain.optim.stability` 增加 Kimi K2 MuonClip/QK-clip 作者报告与限制 | 同上；未引入重复/坏链 |
| 新增来源 `kimi-k2-2025`（arXiv:2507.20534，verified 2026-12-25） | `sources.json` 1,522 条；路径与知识正文均引用 |
| `paths.json` 的 `pretraining` 升级为 6 阶段 / 41 个核心主题 / 16 道面试重点 / 86 个覆盖主题 | `knowledge-report` errors 0 / warnings 0；路径先修闭包重算通过 |

全局知识报告（`node scripts/knowledge-report.mjs`）：6 领域、25 方向、228 主题、1,002 单元、4,599 keypoints、415 条 hard requires、805 条 related、25 条演进主线、17 条路径、1,522 来源；覆盖 228/228（100%），errors 0 / warnings 0。

## 4. 构建、链接、渲染与浏览器验收

| 验收项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 类型与内容检查 | `npm run check` | 89 files，0 errors |
| 生产构建 | `npm run build` | 成功，1,360 个 HTML 页面；12 个职业指南页面；Pagefind 索引成功 |
| 全量测试 | `npm test` | 30/30 通过（含新增 9 个职业指南测试；全局内部链接检查覆盖职业指南页面与锚点） |
| 重算/数据校验 | `node scripts/career-report.mjs --strict --write` | errors 0 / warnings 0 |
| KaTeX / 页面结构 | `tests/career.test.mjs` 与构建后扫描 | 12 页 h1 均为 1；`.katex-error` 0；36 题页面 6 个公式渲染为 `.katex-display` |
| 浏览器交互 | `npm run test:browser` | passed：桌面/320px 窄屏、搜索、目录、收藏、阶段进度持久化、返回路径 |
| 无障碍 | axe-core（WCAG 2 A/AA、2.1、2.2 AA） | 0 violations（职业指南各主要页面均纳入 browser 流程） |
| 水平溢出 | 320×720 viewport | 职业指南面试页 `scrollWidth-innerWidth <= 1`；原 learn/path 检查保持通过 |
| Sitemap | `dist/sitemap-0.xml` | 12 个 `/careers/...` URL 全部收录 |
| 目录/搜索/进度 | 构建后 catalog 与浏览器流程 | 职业指南入口与 10 个专题进入 `catalog.json`；搜索过滤新增“职业指南”；概览可收藏；S0 阶段勾选刷新后保留并在 `/library/` 显示 |

## 5. 真实残余缺口

1. **外部人类评审缺失**：本次为作者侧数据校验、自动测试与构建后浏览器/axe 检查；未组织独立外部专家盲审。面试答案与能力模型仍需真实面试官/团队校准。
2. **招聘样本偏差**：A 级样本集中在 Anthropic、OpenAI、ByteDance Seed、MiniMax 等中美头部团队；中国多数动态招聘页只能拿到 B 级目录，未覆盖中小企业与行业甲方，不能用于行业统计。
3. **前沿时效**：Muon/FP4/扩散 LM/上下文并行等 2025–2026 证据多为预印本或作者技术报告；Kimi K2 的“零 loss spike”为作者报告，等待独立复现。
4. **领域范围**：文本/通用基座为核心；多模态、语音、视频仅作为选修迁移（C35），没有建设完整多模态预训练岗位体系。
5. **非知识化能力**：跨团队沟通、值班、许可谈判等组织实践只能通过工作流、场景题与门禁间接检验，无法由页面阅读完全证明。
6. **工程实战未更新**：按目标要求未新增可运行训练代码、Demo 或集群实验；已有实践章节保留原样并仍映射到升级后的 `pretraining` 路径。
7. **路线时长**：周数为规划参考，未做学习科学意义上的有效性试验（无前后测对照）；真实个体差异大。
