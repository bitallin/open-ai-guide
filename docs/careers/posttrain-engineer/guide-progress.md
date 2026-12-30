# 大模型后训练工程师指南 · 创作进度与一致性记录

- 完成日期：2026-12-30
- 当前阶段：**80 页正文、站点集成、四视角审校、自动与浏览器验收全部完成**
- 规模：10 篇 / 22 章 / 80 页；正文 157,692 汉字（平均 1,971 字/页，预计阅读 584 分钟）
- 贯穿案例：Meridian Lab 的 Atlas 基座 → M0 行为契约 → M1 SFT（Mira-S1）→ M2 偏好/DPO（Mira-D1）→ M3 RLVR（Mira-R1）→ M4 Agentic RL（Mira-A1）→ M5 安全与发布（Mira-1.0）

## 1. 阶段检查表

- [x] P1 深度调研与岗位能力分析：复用并复核 49 项能力、82 个主题、36 道面试题、10 个研究前沿、27 条 A 级招聘证据
- [x] P2 逆向课程设计：确定六层能力、10 篇 22 章 80 页结构、先修顺序与贯穿案例（`guide-plan.md`）
- [x] P3 第 1–3 篇（入门、基础、核心理论）21 页
- [x] P4 第 4 篇（关键技术）19 页
- [x] P5 第 5–6 篇（工程实现、生产实践）14 页
- [x] P6 第 7–8 篇（高级进阶、专家专题）13 页
- [x] P7 第 9–10 篇（研究前沿、面试与综合挑战）13 页
- [x] P8 项目集成：manifest、SVG 图示、报告脚本、npm 脚本、Guide 测试、浏览器测试、catalog 索引、README 与设计文档
- [x] P9 四视角审校：初学者、资深工程师、领域专家、技术编辑
- [x] P10 全书验收：strict 报告、guide:check、check、build、全量测试、浏览器测试
- [x] P11 87 端口发布与产物抽查

## 2. 质量门禁

| 检查 | 结果 |
| --- | --- |
| 结构 | 10 篇 / 22 章 / 80 页；每页 1 个 Insight、Warning/Compare、Reflection、Exercise、FurtherReading；每页 ≥ 3 个二级标题 |
| 长度 | 1,579–2,599 汉字（目标 1,500–2,100；硬上限 2,600），无过短或超长页面 |
| 覆盖 | 49/49 能力；82/82 职业主题；36/36 面试题；10/10 研究前沿 |
| 原子关联 | 80/80 页至少 2 个真实 atoms；Term / AtomRef 全部可解析；站内页链接无断链 |
| 写作原语 | Insight 80、Warning 80、Compare 23、Example 31、Disclosure 13、Term 23、AtomRef 54、Quote 5、Figure 1、Mermaid 5、代码块 69、表格 105、公式 114 |
| 构建 | `npm run check` 0 errors / 0 warnings；`npm run build` 成功，2,099 个 HTML |
| 测试 | `npm run guide:check` 15/15；`npm test` 165/165 |
| 浏览器 | 桌面与 320px 窄屏通过，含 80 页目录/进度、Insight、术语浮层、Figure、KaTeX、代码复制、收藏、继续阅读与 axe；`browser checks passed` |
| 报告 | `node scripts/guide-report.mjs --role posttrain-engineer --strict`：0 issues / 0 warnings |

## 3. 术语与符号约定

- 策略 $\pi_\theta$、参考策略 $\pi_{\text{ref}}$、奖励 $r$、KL 系数 $\beta$、优势 $\hat A$、PPO 裁剪 $\epsilon$。
- GRPO 组内优势默认使用总体标准差；正文若使用样本标准差会明确说明口径差异。
- DPO 的 $\beta$ 越大越保守，SFT 掩码只覆盖 assistant 正文与 EOS；评估默认报告样本量、配对方式与置信区间。
- 所有教学数字均标注“示意/算例/假设”；真实论文数字按原文口径引用。

## 4. 集成清单

- `src/data/guides/books.json`：`posttrain-engineer` 条目
- `src/content/guides/posttrain-engineer/*.mdx`：80 页正文
- `public/guides/posttrain-loop.svg`：后训练闭环图
- `scripts/guide-report.mjs`：`posttrain-engineer` 配置
- `package.json`：`guide:report:posttrain`、`guide:lint:posttrain` 与总报告
- `tests/guides.test.mjs`：manifest、80 页、组件、构建页、catalog 断言
- `tests/browser.mjs`：岗位落地页、Figure、Term、KaTeX、代码复制、进度与收藏
- `docs/careers/posttrain-engineer/guide-plan.md`、`guide-progress.md`、`guide-final-report.md`、`guide-coverage.md`
- 根 README、`docs/design/34-guide-system.md`、`src/content/guides/README.md`

## 5. 维护规则

1. 改页后运行 `npm run guide:lint:posttrain`、`node scripts/guide-report.mjs --role posttrain-engineer --strict` 与 `npm run guide:check`。
2. 新增/删除页面同步 manifest、测试页数与浏览器读数；每季度按 `posttrain-frontier.json` 复核前沿页。
3. 新外链优先对齐 `src/data/knowledge/sources.json`；无法对齐时必须是可核实的论文或官方仓库，并说明证据等级。
4. 保持一页一问题、先结论后机制、必有边界与练习；共享概念在本岗位语境重讲，不复制原子正文。

## 6. 87 端口发布记录

- 备份：`output/lan/previous-1798625197`
- 同步：`rsync -a --delete dist/ output/lan/public/`，`chmod -R a+rX output/lan/public`
- 抽查：`/guides/posttrain-engineer/` HTTP 200 且含“10 篇 · 22 章 · 80 页”；80/80 页面 HTTP 200；其余五本指南首页 200；`catalog.json` 含 `guide.posttrain-engineer`（`pages: 80`）与 80 条页面条目；未知路径 404。
- 服务进程：`python3 -I output/lan/server.py`（nobody，87 端口）。
