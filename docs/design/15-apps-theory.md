# 15 · 「LLM 应用与知识增强」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-25 · 范围：`apps` 领域（3 个方向）

## 问题与目标

`foundations`、`core`、`systems` 领域理论正文已完成；本阶段负责「LLM 应用与知识增强」`apps` 领域，把 3 个方向（Prompt Engineering 与 Context Engineering、信息检索与 RAG、LLM 应用架构与产品工程）从知识架构推进到可独立学习的教材级理论体系，并补齐调研发现的遗漏、错误、过时内容与新兴方向。

应用领域的核心不是罗列提示技巧、向量数据库或产品名词，而是建立**可测量、可归因、可权衡**的应用工程思维：用 token 预算、召回率、延迟、成本、任务成功率与风险刻画约束；用提示分层、上下文预算、检索排序、缓存、路由、评估门禁与可观测性解释行为；把提示、检索、记忆、评估、安全与交付放回同一条「质量—成本—延迟—风险」的权衡脉络。

## 页面层级与唯一归属

- 领域页：`/learn/apps/` ← `src/content/handbook/apps.md` + `domains/apps.json`；
- 方向页：`/learn/apps/<branch>/` ← `src/content/handbook/apps/<branch>.md` + `storylines.json` + 数据；
- 主题页：`/learn/apps/<branch>/<topic>/` ← `src/content/handbook/apps/<branch>/<topic>.md`；
- 单元页：`/learn/apps/<branch>/<topic>/<unit>/` ← `src/content/handbook/apps/<branch>/<topic>/<unit>.md`。

ID 稳定：领域 `apps`、方向 `app.<branch>`、主题 `app.<branch>.<topic>`、单元 `app.<branch>.<topic>.<unit>`。同一知识点核心正文只存在于单元 Markdown；主题页/方向页只做导航、聚合与跨单元综合。与 `foundations`、`core`、`systems`、`agents`、`eval` 的边界通过主题级 `requires`/`related` 与正文交叉引用明确：例如注意力机制与推理模型在 `core`，KV 缓存与推理引擎在 `sys.inf.kv`，Agent 工具协议（MCP/A2A）、Agent 上下文管理与运行时可观测性在 `agt.*`，评测统计理论与安全攻防在 `eval` 领域。

## 六个维度

1. Knowledge Tree：`apps.json` 领域→方向→主题→单元→要点，页面自动展开；新主题/单元须通过知识校验。
2. Technology Evolution：`storylines.json` 每个方向一条九阶段主线，纳入新主题节点、并行路线、开放问题与 2024–2026 来源。
3. Prerequisite Graph：主题 `requires`（硬先修、无环）/`related`（软关联）；方向页展示分层先修图与跨域依赖。
4. Learning Roadmap：按先修拓扑给出方向内推荐顺序，并关联全站岗位路径（`paths.json`）；`llm-app`、`rag-search`、`agent-app` 等路径同步引用。
5. Learning Outcomes：方向与主题均增加 `outcomes`（能力—可观察标准），与单元正文“学完应能”和自测对应。
6. Research Frontier：方向与主题均增加 `frontier`（标题、年份、类型、来源 ID、摘要、开放问题），正文引用已核验来源并区分预印本/同行评议/技术报告。

## 质量与验收

单元正文须符合 `docs/apps-theory/content-brief.md`：问题动机、先修直觉、定义假设（含模型/语料/检索配置）、推导/机制、算法/复杂度、手算示例（token 预算、召回/排序指标、成本、延迟、统计误差等）、比较表、边界/反例、2024+ 前沿、自测/面试题、来源与覆盖检查；状态由 `scripts/theory-report.mjs --domain apps` 与人工审读共同判定。额外内容审计由 `scripts/apps-audit.mjs` 执行（2024+ 来源、证据类型、内部链接目标、占位文本、H1、标题公式、跨单元重复段落、长度分布）。验收采用单元→模块→方向→领域四级审读，记录于 `docs/apps-theory/qa-log.md`；构建后运行 `npm run check`、`npm run build`、`npm test`、浏览器/无障碍/窄屏检查与成品页面扫描。

## 本轮研究与知识树变化（2026-12-25）

- 方向调研补全：`docs/apps-theory/research/{app.prompt,app.rag,app.product}.md`；
- 新增 5 个知识单元（主题数保持 26，单元 105 → 110）：
  - `app.prompt.basics.multimodal`（多模态输入的提示与约束）；
  - `app.prompt.optimization.gepa`（反思式提示进化与 GEPA）；
  - `app.rag.ann.disk`（磁盘索引与内存层级 DiskANN/SPANN）；
  - `app.rag.arch.finetune`（检索增强微调 REPLUG/RAFT）；
  - `app.product.delivery.observability`（可观测性、追踪与事故响应）；
- 来源库新增 2024–2026 论文/官方资料，并给 20+ 个仅有 2023 前来源的单元补绑近期证据；更新 `storylines.json` 与 `paths.json` 相关表述。

## 产物

- 正文：`src/content/handbook/apps.md`、`apps/<branch>.md`、`apps/<branch>/<topic>.md`、`apps/<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/apps.json`、`storylines.json`、`paths.json`、`sources.json`；
- 文档：`docs/apps-theory/README.md`、`research-log.md`、`research/`、`content-brief.md`、`briefs/`、`coverage.md`、`qa-log.md`、`tasks.json`、`reviews/`、`final-report.md`；
- 脚本：`scripts/theory-report.mjs --domain apps`、`scripts/apps-audit.mjs`、`scripts/check-apps-topic.mjs`、`scripts/scan-apps-render.mjs`、`scripts/sync-theory-tasks.mjs --domain apps`、`scripts/theory-briefs.py apps`（共用 `scripts/arxiv.py`、`scripts/add-sources.py`）。

## 验收结果（2026-12-25）

- 规模：3 个方向、26 个主题、110 个知识单元、140 个内容页面全部落盘；`theory-report --domain apps --strict` 0 问题，`apps-audit` 0 issues/0 warnings/0 跨单元重复。
- 六维：`storylines.json` 3 条主线、`paths.json` 岗位路线、主题 `requires/related`、方向/主题 `outcomes` 与 `frontier` 已同步；26 个主题 `status: published`。
- 质量：14 份方向级/跨单元独立复核报告（`docs/apps-theory/reviews/`）逐项消项；修复了数值重算、来源会议/证据类型、跨单元重复、公式与边界等 blocker/major，并在 `docs/apps-theory/qa-log.md` 记录证据与真实剩余缺口。
- 构建与验证：`npm run check` 0 errors、`npm run build` 992 页成功、`npm test` 21/21 通过、浏览器测试通过、140 页渲染扫描 `bad=0/katexBad=0/rawDollarBad=0`。
- 真实限制：WebSearch 不可用导致无法做开放式网页检索；无付费数据库与全文逐篇核验；部分 2026 预印本/研讨会论文仅核对摘要与元数据；产品价格与 API 文档按 2025–2026 快照，需按上线时官方文档复核。
