# 13 · 「大语言模型核心」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-24 · 范围：`core` 领域（7 个方向）

## 问题与目标

`foundations` 领域理论正文已完成；本阶段负责「大语言模型核心」`core` 领域，把 7 个方向（Transformer 与模型架构、Tokenization 与表示学习、预训练与数据、后训练与对齐、强化学习与大模型强化学习、推理能力与 Test-Time Scaling、多模态与生成模型）从知识架构推进到可独立学习的教材级理论体系，并补齐调研发现的遗漏、错误与过时内容。

## 页面层级与唯一归属

- 领域页：`/learn/core/` ← `src/content/handbook/core.md` + `domains/core.json`；
- 方向页：`/learn/core/<branch>/` ← `src/content/handbook/core/<branch>.md` + `storylines.json` + 数据；
- 主题页：`/learn/core/<branch>/<topic>/` ← `src/content/handbook/core/<branch>/<topic>.md`；
- 单元页：`/learn/core/<branch>/<topic>/<unit>/` ← `src/content/handbook/core/<branch>/<topic>/<unit>.md`。

ID 稳定：领域 `core`、方向 `core.<branch>`、主题 `core.<branch>.<topic>`、单元 `core.<branch>.<topic>.<unit>`。同一知识点核心正文只存在于单元 Markdown；主题页/方向页只做导航、聚合与跨单元综合。与 `foundations`、`systems`、`apps`、`agents`、`eval` 的边界通过主题级 `requires`/`related` 与正文交叉引用明确。

## 六个维度

1. Knowledge Tree：`core.json` 领域→方向→主题→单元→要点，页面自动展开；新主题/单元须通过知识校验。
2. Technology Evolution：`storylines.json` 每个方向一条九阶段主线，纳入新主题节点、并行路线、开放问题与 2024–2026 来源。
3. Prerequisite Graph：主题 `requires`（硬先修、无环）/`related`（软关联）；方向页展示分层先修图与跨域依赖。
4. Learning Roadmap：按先修拓扑给出方向内推荐顺序，并关联全站岗位路径（`paths.json`）；基础理论路径与核心岗位路径同步引用。
5. Learning Outcomes：方向与主题均增加 `outcomes`（能力—可观察标准），与单元正文“学完应能”和自测对应。
6. Research Frontier：方向与主题均增加 `frontier`（标题、年份、类型、来源 ID、摘要、开放问题），正文引用已核验来源并区分预印本/同行评议/技术报告。

## 质量与验收

单元正文须符合 `docs/core-theory/content-brief.md`：问题动机、先修直觉、定义假设、推导/机制、算法/复杂度、手算示例、比较表、边界/反例、2024+ 前沿、自测/面试题、来源与覆盖检查；状态由 `scripts/theory-report.mjs --domain core` 与人工审读共同判定。验收采用单元→模块→方向→领域四级审读，记录于 `docs/core-theory/qa-log.md`；构建后运行 `npm run check`、`npm run build`、`npm test`、浏览器/无障碍/窄屏检查与基础路径构建验证。

## 产物

- 正文：`src/content/handbook/core.md`、`core/<branch>.md`、`core/<branch>/<topic>.md`、`core/<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/core.json`、`storylines.json`、`sources.json`；
- 文档：`docs/core-theory/README.md`、`research-log.md`、`coverage.md`、`qa-log.md`、`tasks.json`、`final-report.md`；
- 脚本：`scripts/theory-report.mjs --domain core`、`scripts/sync-theory-tasks.mjs --domain core`、`scripts/theory-briefs.py core`（共用 `scripts/arxiv.py`、`scripts/add-sources.py`）。
