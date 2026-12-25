# 16 · 「Agent 智能体」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-25 · 范围：`agents` 领域（4 个方向）

## 问题与目标

`foundations`、`core`、`systems`、`apps` 领域理论正文已完成；本阶段负责「Agent 智能体」`agents` 领域，把 4 个方向（Agent 基础、推理、规划与决策；Agent Harness；Agent Infrastructure；Multi-Agent 与自主学习）从知识架构推进到可独立学习的教材级理论体系，并补齐调研发现的遗漏、错误、过时内容与新兴方向。

Agent 领域的核心不是罗列框架名字、提示模板或论文摘要，而是建立**可归因、可恢复、可验证**的 agent 工程思维：用控制循环、状态机、工具 schema、上下文预算、权限边界、幂等键、租约、队列与成本刻画约束；用失败模式、错误累积、上下文退化、错误传播与验证闭环解释可靠性；把规划、记忆、反思、工具调用、协议、沙箱、调度、多智能体协作放回同一条「能力—可靠性—成本—安全」的权衡脉络。

## 页面层级与唯一归属

- 领域页：`/learn/agents/` ← `src/content/handbook/agents.md` + `domains/agents.json`；
- 方向页：`/learn/agents/<branch>/` ← `src/content/handbook/agents/<branch>.md` + `storylines.json` + 数据；
- 主题页：`/learn/agents/<branch>/<topic>/` ← `src/content/handbook/agents/<branch>/<topic>.md`；
- 单元页：`/learn/agents/<branch>/<topic>/<unit>/` ← `src/content/handbook/agents/<branch>/<topic>/<unit>.md`。

ID 稳定：领域 `agents`、方向 `agt.<branch>`、主题 `agt.<branch>.<topic>`、单元 `agt.<branch>.<topic>.<unit>`。同一知识点核心正文只存在于单元 Markdown；主题页/方向页只做导航、聚合与跨单元综合。与 `foundations`、`core`、`systems`、`apps`、`eval` 的边界通过主题级 `requires`/`related` 与正文交叉引用明确：例如模型推理与 test-time scaling 在 `core.reasoning`，Agentic RL 训练（环境、rollout、信用分配）在 `core.rl.agentic`，模型服务与 KV/前缀缓存引擎在 `sys.inf`，提示与检索（RAG）在 `app.prompt` / `app.rag`，评测统计与安全攻防理论在 `ev.eval` / `ev.safe`。

## 六个维度

1. Knowledge Tree：`agents.json` 领域→方向→主题→单元→要点，页面自动展开；新主题/单元须通过知识校验。
2. Technology Evolution：`storylines.json` 每个方向一条九阶段主线，纳入新主题节点、并行路线、开放问题与 2024–2026 来源。
3. Prerequisite Graph：主题 `requires`（硬先修、无环）/`related`（软关联）；方向页展示分层先修图与跨域依赖。
4. Learning Roadmap：按先修拓扑给出方向内推荐顺序，并关联全站岗位路径（`paths.json`）；`agent-app`、`agent-harness`、`agent-infra` 等路径同步引用。
5. Learning Outcomes：方向与主题均增加 `outcomes`（能力—可观察标准），与单元正文“学完应能”和自测对应。
6. Research Frontier：方向与主题均增加 `frontier`（标题、年份、类型、来源 ID、摘要、开放问题），正文引用已核验来源并区分预印本/同行评议/技术报告。

## 质量与验收

单元正文须符合 `docs/agents-theory/content-brief.md`：问题动机、先修直觉、定义假设（含模型/环境/工具配置）、推导/机制、算法/复杂度、手算示例（token/步数预算、成功率连乘、重试期望、队列/租约、成本归因等）、比较表、边界/反例、2024+ 前沿、自测/面试题、来源与覆盖检查；状态由 `scripts/theory-report.mjs --domain agents` 与人工审读共同判定。额外内容审计由 `scripts/agents-audit.mjs` 执行（2024+ 来源、证据类型、内部链接目标、占位文本、H1、标题公式、跨单元重复段落、长度分布）。验收采用单元→模块→方向→领域四级审读，记录于 `docs/agents-theory/qa-log.md`；构建后运行 `npm run check`、`npm run build`、`npm test`、浏览器/无障碍/窄屏检查与成品页面扫描。

## 本轮研究与知识树变化（2026-12-25）

- 方向调研补全：`docs/agents-theory/research/{agt.found,agt.harness,agt.infra,agt.multi}.md`（四份，含逐主题覆盖评估、逐单元增补要点、来源核验表）。
- 知识树重构（40 主题 / 174 单元 → **42 主题 / 193 单元**）：
  - 新增 2 个主题：`agt.harness.research`（深度研究 Agent，4 单元）、`agt.harness.realtime`（实时语音与全双工 Agent，4 单元）；
  - 新增 11 个单元：`agt.found.planning.replan`、`agt.found.decision.calibration`、`agt.found.search.learned-search`；`agt.harness.loop.code-action`、`agt.harness.permissions.guardrails`；`agt.infra.runtime.snapshot-restore`、`agt.infra.persistence.durable-exec`、`agt.infra.security.tool-supply`；`agt.multi.protocols.ecosystem`、`agt.multi.topology.group`、`agt.multi.learning.agentic-rl`。
  - 155 个既有单元补 2024–2026 要点与来源（44 个仅有 2023 前来源的单元全部补齐）；40 个主题补来源；4 条主线补节点/来源/并行路线；`paths.json` 的 `agent-harness`、`agent-app`、`llm-app` 接入新主题并重算先修闭包。
- 来源库新增 81 条 2024–2026 论文/官方资料/标准（全站 1,287 → 1,368），并修正若干来源错配与规范状态（OTel GenAI 迁库与开发态、MCP 2025-11-25、Kubernetes Lease≠fencing token 等）。
- 六维：4 方向与 42 主题写入 `outcomes`（142 条）与 `frontier`（95 条）；`knowledge-report` 0 errors / 0 warnings。

## 产物

- 正文：`src/content/handbook/agents.md`、`agents/<branch>.md`、`agents/<branch>/<topic>.md`、`agents/<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/agents.json`、`storylines.json`、`paths.json`、`sources.json`；
- 文档：`docs/agents-theory/README.md`、`research-log.md`、`research/`、`content-brief.md`、`briefs/`、`coverage.md`、`qa-log.md`、`tasks.json`、`reviews/`、`final-report.md`；
- 脚本：`scripts/theory-report.mjs --domain agents`、`scripts/agents-audit.mjs`、`scripts/check-agents-topic.mjs`、`scripts/scan-agents-render.mjs`、`scripts/sync-theory-tasks.mjs --domain agents`、`scripts/theory-briefs.py agents`（共用 `scripts/arxiv.py`、`scripts/add-sources.py`）。

## 验收结果

见 `docs/agents-theory/qa-log.md` 与 `docs/agents-theory/final-report.md`（全部方向完成后填写）。
