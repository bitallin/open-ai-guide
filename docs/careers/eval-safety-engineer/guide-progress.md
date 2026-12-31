# AI 评估与安全工程师岗位指南 · 建设进度

- 更新：2026-12-31
- 状态：**已完成**（10 篇 / 24 章 / 100 页；55/55 能力、64/64 主题、36/36 面试题、10/10 前沿；自动验收与四视角审校通过）
- 目标：在既有职业模型（`src/data/careers/eval-safety-*.json`）之上，交付一本从入门到专家的完整在线技术书。

## 阶段记录

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 调研与职业模型 | 已完成（2026-12-27 资产） | 30 条 A 级岗位证据、55 能力、64 主题、36 面试题、10 前沿、研究日志 |
| 课程设计与 spec | 已完成 | `guide-plan.md`、`guide-brief.md`、`guide-spec.json`（100 页） |
| 清单与公共配置 | 已完成 | `books.json` 第 13 本书；`guide-report.mjs` config；package scripts；SVG 地图 |
| 第 1 篇（5 页） | 已完成 | 岗位定义、一天、演进主线、第一性原理、阅读地图 |
| 第 2 篇（10 页） | 已完成 | 构念/指标/区间/配对；心理测量/基准/污染/连续基准；harness 与工程实现 |
| 第 3 篇（9 页） | 已完成 | rubric/标注者/一致性/盲评；裁判范式/偏差校准/聚合/元评估/流水线 |
| 第 4 篇（12 页） | 已完成 | 知识/代码/长上下文/多语言/开放生成；忠实性/RAG/归因；Agent 环境/可靠性/CUA/环境实现 |
| 第 5 篇（13 页） | 已完成 | 风险/偏见/误拒/危险能力/elicitation；越狱/注入/多模态/ASR/红队实验；评估感知/隐私 |
| 第 6 篇（11 页） | 已完成 | 训练期防御/护栏/误拒延迟/纵深防御/安全案例/实现；Control/重采样/CoT/可扩展监督 |
| 第 7 篇（10 页） | 已完成 | Agent 威胁模型/权限 MCP/沙箱供应链/CUA 多 Agent/数据保护；法规/框架/第三方/事件/证据矩阵 |
| 第 8 篇（9 页） | 已完成 | 评测集/平台/访问控制/版本水印；门禁/监测/预算/蓝图/门禁评审 |
| 第 9 篇（8 页） | 已完成 | 可复现/文献分级/可解释性/科研诚信/机制证据；方法选择/政策/决策备忘 |
| 第 10 篇（13 页） | 已完成 | 前沿地图 + 5 专题；4 页面试；2 综合挑战；职业成长 |
| 集成与测试 | 已完成 | 报告脚本、npm scripts、SVG 地图、catalog、Guide 测试与浏览器检查 |
| 全书审校与验收 | 已完成 | 四视角审校、数值复算与修正、构建/测试、最终报告 |

## 一致性与审校记录

- 贯穿案例：Halcyon AI（Halcyon-2 / Halcyon-2V / Halcyon-Agent）；产品 Halo Chat / Halo Desk / Halo Dev；平台 Aegis（Aegis-Core 12,000 题、14 切片、36 类风险、3 裁判 × 3 次重复、5% 抽检）；租户 Cedar Bank、Atlas Airlines、Orbit Retail；外审 Vantage Assurance；RRB。
- 统一数字：Aegis-Core 12,000 题 / 14 切片；200 查询攻击预算；严重危害 ASR ≤0.5%、总体 ≤1.5%、误拒 ≤5%、能力回退 ≤1.5pt；护栏 P95 ≤60 ms；Halo Desk P95 ≤2.8 s；成本锚点 0.0005/3/0.002/0.2 美元。
- 关键算例锚点：78/100 Wilson [0.689, 0.850]、Wald [0.699, 0.861]；McNemar b=30,c=10 χ²=10 p≈0.0016；κ=0.50（40/35/10/15）；pass^5=0.328；PPV 16.1%（base 1%）；ASR 30/200=15% Wilson [10.7%, 20.6%]；3/200=1.5% Wilson [0.5%, 4.3%]；1-0.95^20≈64.2%；156/200 Wilson [0.718, 0.832]。
- 外部链接：103 个唯一 URL；优先来自 `src/data/knowledge/sources.json` 的真实论文与文档；预印本明确标注；另 5 个不在 sources.json（2 个 DOI 经 Crossref 核实，3 个 Transformer Circuits 官方页 200）。
- 每页：1 个 Insight、≥3 个 H2、Warning/Compare、Reflection、Exercise、FurtherReading；正文 1,381–2,420 汉字（平均 1,708）；每页至少 2 个表格/公式/代码/示例承载物。
- 公式禁止中文；正文与公式禁止裸 `<`（用 `\lt`/`\le`/`\gt`/`\ge` 或 `&lt;`）；无单个裸 `$` 金额。

## 最终验收记录（2026-12-31）

- 页面 lint：`GUIDE_ROLE=eval-safety-engineer node scripts/guide-page-lint.mjs --all`，100/100 通过。
- 结构与覆盖报告：`node scripts/guide-report.mjs --role eval-safety-engineer --strict --write`，10 篇 / 24 章 / 100 页、170,773 汉字、平均 1,708、约 628 分钟；55/55 能力、64/64 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- 构建：`npm run build` 成功（2,759 页）。
- 测试：`npm run guide:check` 29/29；`npm run check` 0 errors / 0 warnings；`npm test` 179/179；`npm run test:browser` 通过。
- 外部链接：103 个唯一 URL；93 个关键链接批量核验，89 个 200，4 个为 DOI 跳转/反爬或规范页（经 Crossref/官方核实）。
- 87 端口部署：`output/lan/public` 已更新，旧站备份 `output/lan/previous-1798726367`；落地页、文章页、挑战页与 `/catalog.json` 均返回 200。
- 最终报告：[guide-final-report.md](guide-final-report.md)。
