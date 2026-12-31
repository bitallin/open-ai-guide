# RAG 与搜索算法工程师岗位指南 · 建设进度

- 更新：2026-12-31
- 状态：**已完成**（10 篇 / 28 章 / 94 页；55/55 能力、61/61 主题、36/36 面试题、10/10 前沿；自动验收与四视角审校通过）
- 目标：在既有职业模型（`src/data/careers/rag-*.json`）之上，交付一本从入门到专家的完整在线技术书。

## 阶段记录

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 调研与职业模型 | 已完成（2026-12-26 资产） | 30 条 A 级岗位证据、55 能力、61 主题、36 面试题、10 前沿、研究日志 |
| 课程设计与 spec | 已完成 | `guide-plan.md`、`guide-brief.md`、`guide-spec.json`（94 页） |
| 清单与公共配置 | 已完成 | `books.json` 第 12 本书；`guide-report.mjs` config；package scripts；SVG 地图 |
| 第 1 篇（5 页） | 已完成 | 岗位定义、一天、演进主线、三本账、阅读地图 |
| 第 2 篇（9 页） | 已完成 | BM25、倒排、表示、指标、池化标注、多语言、日志、统计 |
| 第 3 篇（10 页） | 已完成 | 解析、分块、上下文增强、schema、索引结构、ANN、过滤、增量、蓝图 |
| 第 4 篇（11 页） | 已完成 | 双塔、难负例、模型卡、后期交互、SPLADE、融合、归一化/改写/分解/Planner、生成式 |
| 第 5 篇（8 页） | 已完成 | 级联、cross-encoder/LLM 重排、LTR、点击偏差、无偏 LTR、多目标、生成式排序、蒸馏 |
| 第 6 篇（10 页） | 已完成 | 范式、联合训练、长上下文、上下文工程、证据组装、引用、验证拒答、幻觉、选型 |
| 第 7 篇（10 页） | 已完成 | 表格/SQL、图、树、多模态解析、视觉检索、融合、Agentic 循环、多跳、RL、多代理 |
| 第 8 篇（9 页） | 已完成 | 分层评测、裁判、忠实性拒答、声明级诊断、归因、污染、在线实验、长期、门禁 |
| 第 9 篇（9 页） | 已完成 | 分布式索引、容量成本、可观测、权限隐私、可靠性、投毒注入、审计、build/buy、蓝图 |
| 第 10 篇（13 页） | 已完成 | 前沿地图 + 5 前沿页、4 面试页、2 综合挑战、成长写作 |
| 集成与测试 | 已完成 | 报告脚本、npm scripts、SVG 地图、catalog、Guide 测试与浏览器检查 |
| 全书审校与验收 | 已完成 | 四视角审校、数值复算与修正、构建/测试、最终报告 |

## 一致性与审校记录

- 贯穿案例：Cairn 平台 / Kestrel / Osprey / Thistle / Finch / Ibis；租户 Acme、Meridian、Skyline。
- 统一数字：1,200 万文档、1.8 亿块（320 token/块）、500 万查询/日、180 QPS、P95 检索 600 ms、Answer 2.5 s、单位成功答案成本 $0.012。
- 外部链接：优先来自 `src/data/knowledge/sources.json` 的真实论文与文档；预印本明确标注。
- 每页：1 个 Insight、≥3 个 H2、Warning/Compare、Reflection、Exercise、FurtherReading；正文 1300–2200 汉字；至少 2 个表格/公式/代码/示例。

## 最终验收记录（2026-12-31）

- 页面 lint：`GUIDE_ROLE=rag-search-engineer node scripts/guide-page-lint.mjs --all`，94/94 通过。
- 结构与覆盖报告：`node scripts/guide-report.mjs --role rag-search-engineer --strict --write`，10 篇 / 28 章 / 94 页、182,596 汉字、平均 1,943、约 732 分钟；55/55 能力、61/61 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- 构建：`npm run build` 成功。
- 测试：`npm run guide:check` 27/27；`npm run check` 0 errors / 0 warnings；`npm test` 177/177；`npm run test:browser` 通过。
- 外部链接：77 个唯一 URL；自动请求 76 个返回 200，`https://nlp.stanford.edu/IR-book/` 在当前环境 TLS 握手失败（该 URL 记录在 `sources.json` 并被既有指南引用，非新增虚构来源）。
- 最终报告：[guide-final-report.md](guide-final-report.md)。
