# eval 领域建设 · 执行计划与断点记录

> 状态快照（最终）：2026-12-25（调研完成 → 知识树重构/六维完成 → 正文完成 → 四级验收完成）

## 目标
完整建设「评估、安全与研究」（`eval`）领域：3 个方向（`ev.eval` 模型与 Agent 评估、`ev.safe` AI 安全/对齐与可解释性、`ev.res` 科学研究方法与实验理论）的知识树、六维数据、教材级正文与四级质量验收，并补齐调研发现的知识盲区与 2024–2026 前沿。

## 已完成
- [x] 审查仓库、eval 数据（3 方向 / 28 主题 / 119 单元骨架、0 正文）、已有脚本与已完成领域（foundations/core/systems/apps/agents）的规范与验收格式
- [x] 建立 `docs/eval-theory/` 目录与 `content-brief.md`、`authoring-guide.md`、`review-guide.md`；新建脚本 `eval-audit.mjs`、`check-eval-topic.mjs`、`scan-eval-render.mjs`、`apply-eval-expansion.py`、`apply-eval-sixdim.py`、`merge-eval-sources.py`；`content.config.ts` 与 `rehype-theory-links.mjs` 支持 `ev` 前缀

## 待办（顺序）
1. [ ] 三方向调研（`docs/eval-theory/research/ev.{eval,safe,res}.md`）与新增来源规格（`output/authoring/eval-sources-{eval,safe,res}.json`）
2. [ ] 核验并入库新增来源（`output/authoring/merge-eval-sources.py`）
3. [ ] 更新 `eval.json`：新增主题/单元、补关键要点与来源、写入 `outcomes`/`frontier`；更新 `storylines.json`、`paths.json`；`node scripts/knowledge-report.mjs` 0 errors / 0 warnings
4. [ ] 生成 `briefs/`（`python3 scripts/theory-briefs.py eval`）；更新 `research-log.md`
5. [ ] 分批启动主题写作子 Agent（每主题 1 个 Agent：主题页 + 单元页），批后运行 `node scripts/check-eval-topic.mjs <topic>` + `node scripts/eval-audit.mjs`
6. [ ] 主 Agent 写 3 个方向页（六块结构）与领域页 `eval.md`
7. [ ] 逐主题修复 problems（脚本门禁、重复、公式、链接、标题一致性）；`theory-report --strict`、`eval-audit` 0 issues；构建后 `scan-eval-render.mjs` 无缺陷
8. [ ] 方向级独立复核（3 个方向，主题组复核与复验），修复并记录；写 `qa-log.md`、`coverage.md`、`tasks.json`、`final-report.md`；更新设计文档 17；`npm run docs:sync`；提交 git commit

## 关键约定
- 复核日期与来源 `verified` 日期统一为 `2026-12-25`。
- 正文长度：单元 ≥6000 非空白 / ≥1200 汉字（目标 7,500–11,500）；主题 ≥2500/800；方向 ≥4000/1200；领域 ≥2500/800。
- 来源必须被知识数据引用（topic/unit/story/path sources），否则 `knowledge-report` test warns；frontier 的 sources 也必须在 `sources.json` 存在。
- 每个主题 3–5 个单元；path prerequisites 必须等于 closure（用 `scripts/recompute-path-prereqs.mjs` 或确认未变化）。
- 唯一归属：测量与评测科学归 `ev.eval`；对齐/攻防/隐私/可解释性/治理/可扩展监督归 `ev.safe`；科研方法、统计推断方法学、复现、产出与伦理归 `ev.res`；训练算法归 `core`，Agent 编排/工程归 `agt`，统计工具归 `fnd.ml.statistics`。
- 不得用页面数、字数或自动检查代替质量；每单元须有可复算算例、明确假设与 2024+ 证据。

## 断点续建约定
- 单元是否完成以 `src/content/handbook/eval/...` 中存在合格 Markdown 并通过 `theory-report` 与 `eval-audit` 为准。
- 每次修改数据或正文后运行 `node scripts/theory-report.mjs --domain eval`、`node scripts/eval-audit.mjs --write` 与 `node scripts/sync-theory-tasks.mjs --domain eval`；`npm run docs:sync` 更新设计文档中的知识系统快照。
