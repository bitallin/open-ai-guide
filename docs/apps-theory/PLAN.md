# apps 领域建设 · 执行计划与断点记录

> 状态快照（每次大步骤后更新）：2026-12-25（已完成四级验收与构建验证；详见 qa-log.md / final-report.md）

## 已完成
- [x] 审查仓库、apps 数据（3 方向 / 26 主题 / 105 单元）、已有脚本与测试、已完成领域（foundations/core/systems）的规范与验收格式
- [x] 三个方向调研：`docs/apps-theory/research/app.{prompt,rag,product}.md`；识别 5 个新增单元与 20+ 单元来源缺口
- [x] 新建 `docs/design/15-apps-theory.md`、`docs/apps-theory/{README,content-brief,authoring-guide}.md`
- [x] 准备新增来源规格（`output/authoring/apps-sources-spec.json`）：2024–2026 论文与官方文档/课程/标准

## 待办（顺序）
1. [x] 核验并入库新增来源（`scripts/add-sources.py`），确认无重复 URL/ID、核验日期 2026-12-25；随后更新 sources.json 引用。
2. [x] 精读 3 份调研笔记；更新 `apps.json`：新增 5 单元、补关键要点与来源、写入 `outcomes`/`frontier`（脚本 `apply-apps-expansion.py`、`apply-apps-sixdim.py`）；更新 `storylines.json`、`paths.json`；运行 `node scripts/knowledge-report.mjs` 0 errors/0 warnings。
3. [x] 新建 `scripts/apps-audit.mjs`、`check-apps-topic.mjs`、`scan-apps-render.mjs`；修 `content.config.ts`（uid 正则含 app）、`rehype-theory-links.mjs`（handbookPrefixes 含 app）。
4. [x] 生成 `briefs/`（`python3 scripts/theory-briefs.py apps`，26 份）；更新 `research-log.md`。
5. [x] 分 5 批启动主题写作子 Agent（每主题 1 个 Agent：写 topic page + 单元页），批后运行 `node scripts/check-apps-topic.mjs <topic>` + `node scripts/apps-audit.mjs`。
   - 目标 26/26 主题、110/110 单元落盘且全部门禁 0 problems。
6. [x] 主 Agent 写 3 个方向页（六块结构）与领域页 `apps.md`。
7. [x] 逐主题修复 problems（脚本门禁、重复、公式、链接、标题一致性）；`theory-report --strict`、`apps-audit` 0 issues；预览图/渲染扫描无缺陷。
8. [x] `npm run check` → `npm run build` → `npm test` → 浏览器测试（CHROMIUM_PATH）；`scan-apps-render.mjs`。
9. [x] 方向级独立复核（3 个方向），修复并记录；写 `qa-log.md`、`coverage.md`（`--write-coverage`）、`tasks.json`（`sync-theory-tasks.mjs --domain apps`）、`final-report.md`；`npm run docs:sync`；提交 git commit。

## 关键约定
- 复核日期标记 `reviewed: "2026-12-25"`；来源 verified 日期 `2026-12-25`。
- 正文长度：单元 ≥6000 非空白 / ≥1200 汉字；主题 ≥2500/800；方向 ≥4000/1200；领域 ≥2500/800。
- 来源必须被知识数据引用（topic/unit/story/path sources），否则 test warns；frontier 的 sources 也必须在 sources.json 存在。
- 每个主题 3–5 个单元；path prerequisites 必须等于 closure（用 `recompute-path-prereqs.mjs` 或确认未变化）。
- 新增 5 单元：`app.prompt.basics.multimodal`、`app.prompt.optimization.gepa`、`app.rag.ann.disk`、`app.rag.arch.finetune`、`app.product.delivery.observability`。
- 唯一归属：MCP/A2A 与 Agent 上下文治理归 `agt.*`；评测统计与安全攻防理论归 `ev.*`；推理 KV/引擎归 `sys.inf`；注意力/推理模型归 `core`。

## 最终状态（2026-12-25）
- 四级验收完成（14 份独立复核报告全部消项）；自动化门禁、构建、测试、浏览器与渲染扫描全部通过；详见 `qa-log.md` 与 `final-report.md`。
