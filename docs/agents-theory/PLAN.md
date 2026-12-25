# agents 领域建设 · 执行计划与断点记录

> 状态快照（每次大步骤后更新）：2026-12-25（已完成四级验收、独立复核消项与全站构建测试）

## 已完成
- [x] 审查仓库、agents 数据（4 方向 / 40 主题 / 174 单元）、已有脚本与测试、已完成领域（foundations/core/systems/apps）的规范与验收格式
- [x] 建立 `docs/agents-theory/` 目录与 `content-brief.md`、`authoring-guide.md`、`review-guide.md`；新建 `docs/design/16-agents-theory.md`
- [x] 新建 `scripts/agents-audit.mjs`、`check-agents-topic.mjs`、`scan-agents-render.mjs`、`apply-agents-sixdim.py`；更新 `content.config.ts`（uid 正则含 `agt`）与 `rehype-theory-links.mjs`（handbookPrefixes 含 `agt`）

## 待办（顺序）
1. [x] 四方向调研（`docs/agents-theory/research/agt.{found,harness,infra,multi}.md`）与新增来源规格（`output/authoring/agents-sources-{found,harness,infra,multi}.json`）
2. [x] 核验并入库新增来源（`output/authoring/merge-agents-sources.py`，81 条入库；核验日期 2026-12-25）
3. [x] 更新 `agents.json`：新增 2 主题/11 单元、补关键要点与来源、写入 `outcomes`/`frontier`；更新 `storylines.json`、`paths.json`；`node scripts/knowledge-report.mjs` 0 errors / 0 warnings（42 主题 / 193 单元 / 1368 来源）
4. [x] 生成 `briefs/`（`python3 scripts/theory-briefs.py agents`）；更新 `research-log.md`
5. [x] 分批启动主题写作子 Agent（每主题 1 个 Agent：主题页 + 单元页），批后运行 `node scripts/check-agents-topic.mjs <topic>` + `node scripts/agents-audit.mjs`（42/42 主题、193/193 单元全部完成，门禁 count 0）
6. [x] 主 Agent 写 4 个方向页（六块结构）与领域页 `agents.md`
7. [x] 逐主题修复 problems（脚本门禁、重复、公式、链接、标题一致性）；`theory-report --strict`、`agents-audit` 0 issues；预览图 / 渲染扫描无缺陷（240 页 bad=0）
8. [x] `npm run check` → `npm run build` → `npm test` → 浏览器测试；`scan-agents-render.mjs`（全部通过）
9. [x] 方向级独立复核（4 个方向，21 组 + 4 组复验），修复并记录；写 `qa-log.md`、`coverage.md`、`tasks.json`、`final-report.md`；`npm run docs:sync`；提交 git commit

## 关键约定
- 复核日期标记 `reviewed: "2026-12-25"`；来源 verified 日期 `2026-12-25`。
- 正文长度：单元 ≥6000 非空白 / ≥1200 汉字；主题 ≥2500/800；方向 ≥4000/1200；领域 ≥2500/800。
- 来源必须被知识数据引用（topic/unit/story/path sources），否则 test warns；frontier 的 sources 也必须在 sources.json 存在。
- 每个主题 3–5 个单元；path prerequisites 必须等于 closure（用 `recompute-path-prereqs.mjs` 或确认未变化）。
- 唯一归属：Agentic RL 训练归 `core.rl.agentic`；模型推理/服务/KV 归 `core.reasoning`/`sys.inf`；提示/RAG 归 `app.*`；评测统计与安全攻防理论归 `ev.*`。

## 断点续建约定
- 单元是否完成以 `src/content/handbook/agents/...` 中存在合格 Markdown 并通过 `theory-report` 与 `agents-audit` 为准，不用口头状态。
- 每次修改数据或正文后运行 `node scripts/theory-report.mjs --domain agents`、`node scripts/agents-audit.mjs --write` 与 `node scripts/sync-theory-tasks.mjs --domain agents`；`npm run docs:sync` 更新设计文档中的知识系统快照。
