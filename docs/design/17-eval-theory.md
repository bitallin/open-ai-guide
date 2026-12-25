# 17 · 「评估、安全与研究」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-25 · 范围：`eval` 领域（3 个方向：模型与 Agent 评估、AI 安全/对齐与可解释性、科学研究方法与实验理论）

## 问题与目标

`foundations`、`core`、`systems`、`apps`、`agents` 五个领域理论正文已完成；本阶段负责「评估、安全与研究」`eval` 领域，把 3 个方向（`ev.eval` 模型与 Agent 评估、`ev.safe` AI 安全、对齐与可解释性、`ev.res` 科学研究方法与实验理论）从知识骨架推进到可独立学习的教材级理论体系，并补齐调研发现的遗漏、错误、过时内容与 2024–2026 新兴方向。

本领域的核心不是罗列基准榜单、攻击模板、法规条文或论文摘要，而是建立**可测量、可证伪、可追责**的理论与证据标准：用构念效度、抽样单位、指标分母、不确定性区间、对照设计与证据等级刻画“我们如何知道”；用威胁模型、攻击预算、权限边界、隐私预算与安全案例刻画“风险如何产生与缓解”；用随机化、消融、复现、外推与伦理约束刻画“结论能走多远”。评估分支回答“真实能力与风险如何被可信地测量”，安全分支回答“如何让模型理解并遵循人类意图、避免滥用与失控”，研究分支回答“如何提出可证伪问题、做干净对照并让结果可复现”。

## 页面层级与唯一归属

- 领域页：`/learn/eval/` ← `src/content/handbook/eval.md` + `domains/eval.json`；
- 方向页：`/learn/eval/<branch>/` ← `src/content/handbook/eval/<branch>.md` + `storylines.json` + 数据；
- 主题页：`/learn/eval/<branch>/<topic>/` ← `src/content/handbook/eval/<branch>/<topic>.md`；
- 单元页：`/learn/eval/<branch>/<topic>/<unit>/` ← `src/content/handbook/eval/<branch>/<topic>/<unit>.md`。

ID 稳定：领域 `eval`、方向 `ev.<branch>`、主题 `ev.<branch>.<topic>`、单元 `ev.<branch>.<topic>.<unit>`。同一知识点核心正文只存在于单元 Markdown；主题页/方向页只做导航、聚合与跨单元综合。与 `foundations`、`core`、`systems`、`apps`、`agents` 的边界通过主题级 `requires`/`related` 与正文交叉引用明确：统计工具与因果推断归 `fnd.ml.statistics`/`fnd.ml.causal`；训练算法与行为控制归 `core.posttrain.*`；缩放律技术内容归 `core.pretrain.scaling`；预训练/后训练/多模态评估归 `core.pretrain.eval`/`core.posttrain.eval`/`core.mm.eval`；应用层评测门禁与在线实验归 `app.product.eval`/`app.rag.eval`；Agent 工程评估与多智能体评估归 `agt.harness.eval`/`agt.multi.eval`；本领域只讲测量科学、安全理论与科研方法学。

## 六个维度

1. Knowledge Tree：`eval.json` 领域→方向→主题→单元→要点，页面自动展开；新主题/单元须通过知识校验。
2. Technology Evolution：`storylines.json` 每个方向一条九阶段主线，纳入新主题节点、并行路线、开放问题与 2024–2026 来源。
3. Prerequisite Graph：主题 `requires`（硬先修、无环）/`related`（软关联）；方向页展示分层先修图与跨域依赖。
4. Learning Roadmap：按先修拓扑给出方向内推荐顺序，并关联全站岗位路径（`paths.json`）；`eval-safety`、`alignment-research`、`researcher` 等路径同步引用。
5. Learning Outcomes：方向与主题均增加 `outcomes`（能力—可观察标准），与单元正文“学完应能”和自测对应。
6. Research Frontier：方向与主题均增加 `frontier`（标题、年份、类型、来源 ID、摘要与开放问题），正文引用已核验来源并区分预印本/同行评议/技术报告/标准。

## 质量与验收

单元正文须符合 `docs/eval-theory/content-brief.md`：问题动机、先修直觉、定义假设（含数据集/样本量/模型/裁判/攻击预算配置）、推导/机制、算法/复杂度、手算示例（如指标、区间、kappa、ECE、pass^k、bootstrap、功效、ASR、DP 预算、缩放拟合等）、比较表、边界/反例、2024+ 前沿、自测/面试题、来源与覆盖检查；状态由 `scripts/theory-report.mjs --domain eval` 与人工审读共同判定。额外内容审计由 `scripts/eval-audit.mjs` 执行（2024+ 来源、证据类型、内部链接目标、占位文本、H1、标题公式、跨单元重复段落、长度分布）。验收采用单元→模块→方向→领域四级审读，记录于 `docs/eval-theory/qa-log.md`；构建后运行 `npm run check`、`npm run build`、`npm test`、浏览器/无障碍/窄屏检查与成品页面扫描。

## 本轮研究与知识树变化（2026-12-25）

- **知识树**：`eval` 由 3 方向 / 28 主题 / 119 单元扩展为 **3 方向 / 34 主题 / 155 单元**（`ev.eval` 11 主题 48 单元、`ev.safe` 13 主题 62 单元、`ev.res` 10 主题 45 单元）。
- **新增主题 6 个**：
  - `ev.eval.context` 长上下文、上下文工程与多会话评估（4 单元）；
  - `ev.safe.control` AI 控制：抗颠覆的部署协议（5 单元）；`ev.safe.capability` 危险能力、评估感知与策略行为（4 单元）；`ev.safe.multimodal` 多模态安全：视觉、音频与跨模态攻击（4 单元）；
  - `ev.res.automation` AI 驱动的科研自动化与自动发现（5 单元）；`ev.res.integrity` 元科学、泄漏与科研诚信（4 单元）。
- **新增既有主题单元 10 个**：`ev.eval.judge.reward`、`ev.eval.stats.adaptive`、`ev.eval.theory.repro`、`ev.safe.interp.steering`、`ev.safe.agent.mcp`、`ev.safe.alignment.misgeneralization`、`ev.res.experiment.causal`、`ev.res.stats.variance`、`ev.res.repro.audit`、`ev.res.scaling.forecast`（共 10 个；其中 3 个属 `ev.eval`，3 个属 `ev.safe`，4 个属 `ev.res`）。
- **来源**：`sources.json` 新增 152 条来源（调研合并 150 条、去重跳过 3 条；复核补充 2 条 2026 官方来源），总量 **1521**；2024+ 来源中 2024 年 323 条、2025 年 344 条、2026 年 194 条；每条新增来源记录 `verified: 2026-12-25`，方向调研笔记记录预印本/同行评议/技术报告/标准等证据类型与待核验项。
- **关键修正**：修正既有单元对 `gaia-2023`、`hallucination-survey-2022`、`ragas-2023`、`evalsafetygap-2026`、`ml-repro-checklist` 的不当来源绑定；把 `ev.eval.stats.adaptive` 与 `ev.eval.dynamic` 的自适应测试/动态基准概念分开；把心理测量/IRT 归属 `ev.eval.stats.adaptive`、`ev.res.stats` 只引用方法学结论；删除/替换过度外推的单一来源。
- **六维同步**：3 个方向与 34 个主题均写入 `outcomes` 与 `frontier`；3 条 storyline 补齐新主题节点、来源与线索；`eval-safety`、`alignment-research`、`researcher`、`agent-harness`、`posttraining` 路径纳入新主题并重算 prerequisites closure；`paths` 覆盖率 100%，`knowledge-report` 0 errors / 0 warnings。
- **文档与脚本**：新增方向调研笔记（`research/ev.{eval,safe,res}.md`）、来源规格、34 份简报、`apply-eval-expansion.py`、`apply-eval-sixdim.py`、`eval-audit.mjs`、`check-eval-topic.mjs`、`scan-eval-render.mjs`；`content.config.ts` 与 `rehype-theory-links.mjs` 支持 `ev` 前缀。

## 产物

- 正文：`src/content/handbook/eval.md`、`eval/<branch>.md`、`eval/<branch>/<topic>.md`、`eval/<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/eval.json`、`storylines.json`、`paths.json`、`sources.json`；
- 文档：`docs/eval-theory/README.md`、`research-log.md`、`research/`、`content-brief.md`、`briefs/`、`coverage.md`、`qa-log.md`、`tasks.json`、`reviews/`、`final-report.md`；
- 脚本：`scripts/theory-report.mjs --domain eval`、`scripts/eval-audit.mjs`、`scripts/check-eval-topic.mjs`、`scripts/scan-eval-render.mjs`、`scripts/sync-theory-tasks.mjs --domain eval`、`scripts/theory-briefs.py eval`（共用 `scripts/arxiv.py`、`scripts/add-sources.py`）。

## 验收结果

**通过（2026-12-25）。** 四级验收与复核全部完成：

- **范围完成**：3 方向 / 34 主题 / 155 单元 / 193 页面全部建设并发布；`theory-report --domain eval --strict` exit 0（issues 0）。
- **内容审计**：`eval-audit --write` issues 0 / warnings 0 / duplicates 0（单元非空白字符 min 10,790、median 14,751、max 31,089）。
- **独立复核**：12 份方向级复核报告覆盖全部 34 主题与 155 单元，修复前计 33 blocker、62 major 与 80+ minor/nit；全部逐条修复后在对应主题复验通过并重跑全领域门禁。
- **六维与数据**：`knowledge-report` 0 errors / 0 warnings；来源 1,521 条；全部 228 主题路径覆盖 100%；34 主题状态 `published`；先修无环、storyline 9 阶段与来源/线索齐全。
- **构建与运行**：`npm run check` 0 errors / 0 warnings；`npm run build` 成功（1,348 HTML 页）；`npm test` 21/21 通过（因 catalog 测试需载入全站 DOM，Node 堆上限调至 16 GB）；`npm run test:browser` 通过；`scan-eval-render.mjs` 193 页 bad 0（KaTeX/rawDollar/rawTex/H1 全 0）；`npm run docs:sync` 与任务同步通过。
- **记录与残余缺口**：详见 `docs/eval-theory/qa-log.md` 与 `docs/eval-theory/final-report.md`；主要残余为 2026 预印本时效、个别子主题一手证据缺口、法规/标准核验层级、部分来源 year/venue 口径与测试资源限制，均已在文档中如实列出。
