# 14 · 「大模型系统与基础设施」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-25 · 范围：`systems` 领域（3 个方向）

## 问题与目标

`foundations` 与 `core` 领域理论正文已完成；本阶段负责「大模型系统与基础设施」`systems` 领域，把 3 个方向（AI 计算与硬件基础、大模型训练系统、大模型推理系统）从知识架构推进到可独立学习的教材级理论体系，并补齐调研发现的遗漏、错误、过时内容与新兴方向。

系统领域的核心不是罗列硬件参数与框架名字，而是建立**可计算、可验证、可诊断**的系统思维：用字节、FLOPs、带宽、延迟、通信量与成本刻画约束；用 Roofline、显存模型、通信下界、排队论与容量模型解释性能；把硬件代际、并行策略、内核、编译器、训练框架、推理引擎与服务调度放回同一条“瓶颈—权衡—演进”脉络。

## 页面层级与唯一归属

- 领域页：`/learn/systems/` ← `src/content/handbook/systems.md` + `domains/systems.json`；
- 方向页：`/learn/systems/<branch>/` ← `src/content/handbook/systems/<branch>.md` + `storylines.json` + 数据；
- 主题页：`/learn/systems/<branch>/<topic>/` ← `src/content/handbook/systems/<branch>/<topic>.md`；
- 单元页：`/learn/systems/<branch>/<topic>/<unit>/` ← `src/content/handbook/systems/<branch>/<topic>/<unit>.md`。

ID 稳定：领域 `systems`、方向 `sys.<branch>`、主题 `sys.<branch>.<topic>`、单元 `sys.<branch>.<topic>.<unit>`。同一知识点核心正文只存在于单元 Markdown；主题页/方向页只做导航、聚合与跨单元综合。与 `foundations`、`core`、`apps`、`agents`、`eval` 的边界通过主题级 `requires`/`related` 与正文交叉引用明确：例如注意力算法在 `core.arch.attention`，KV cache 内存管理与推理引擎在 `sys.inf.kv`/`sys.inf.engine`；训练目标与 Scaling Laws 在 `core.pretrain`，并行、显存、通信与集群在 `sys.train`；Agent 沙箱与运行时在 `agt.infra`，本领域只处理底层模型服务与算力系统。

## 六个维度

1. Knowledge Tree：`systems.json` 领域→方向→主题→单元→要点，页面自动展开；新主题/单元须通过知识校验。
2. Technology Evolution：`storylines.json` 每个方向一条九阶段主线，纳入新主题节点、并行路线、开放问题与 2024–2026 来源。
3. Prerequisite Graph：主题 `requires`（硬先修、无环）/`related`（软关联）；方向页展示分层先修图与跨域依赖。
4. Learning Roadmap：按先修拓扑给出方向内推荐顺序，并关联全站岗位路径（`paths.json`）；AI Infra 与推理优化岗位路径同步引用。
5. Learning Outcomes：方向与主题均增加 `outcomes`（能力—可观察标准），与单元正文“学完应能”和自测对应。
6. Research Frontier：方向与主题均增加 `frontier`（标题、年份、类型、来源 ID、摘要、开放问题），正文引用已核验来源并区分预印本/同行评议/技术报告。

## 质量与验收

单元正文须符合 `docs/systems-theory/content-brief.md`：问题动机、先修直觉、定义假设（含硬件配置）、推导/机制、算法/复杂度、手算示例（显存/带宽/延迟/通信/成本）、比较表、边界/反例、2024+ 前沿、自测/面试题、来源与覆盖检查；状态由 `scripts/theory-report.mjs --domain systems` 与人工审读共同判定。额外内容审计由 `scripts/systems-audit.mjs` 执行（2024+ 来源、证据类型、内部链接目标、占位文本、H1、标题公式、跨单元重复段落、长度分布）。验收采用单元→模块→方向→领域四级审读，记录于 `docs/systems-theory/qa-log.md`；构建后运行 `npm run check`、`npm run build`、`npm test`、浏览器/无障碍/窄屏检查与成品页面扫描。

## 产物

- 正文：`src/content/handbook/systems.md`、`systems/<branch>.md`、`systems/<branch>/<topic>.md`、`systems/<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/systems.json`、`storylines.json`、`paths.json`、`sources.json`；
- 文档：`docs/systems-theory/README.md`、`research-log.md`、`research/`、`content-brief.md`、`briefs/`、`coverage.md`、`qa-log.md`、`tasks.json`、`final-report.md`；
- 脚本：`scripts/theory-report.mjs --domain systems`、`scripts/systems-audit.mjs`、`scripts/sync-theory-tasks.mjs --domain systems`、`scripts/theory-briefs.py systems`（共用 `scripts/arxiv.py`、`scripts/add-sources.py`）。
