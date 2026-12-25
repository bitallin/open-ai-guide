# systems 领域建设 · 执行计划与断点记录

> 状态快照（每次大步骤后更新）：2026-12-25（**已完成**）

## 已完成
- [x] 审查仓库、systems 数据（3 方向 / 23 主题 / 93 单元）、existing scripts/tests
- [x] 路由与链接修复：`src/pages/learn/[domain]/[branch]/[topic]/[unit].astro` prefixDomain 增加 sys 等；`src/lib/rehype-theory-links.mjs` handbookPrefixes 增加 sys
- [x] 新建 `scripts/systems-audit.mjs`（core-audit 的 systems 版）、`scripts/scan-systems-render.mjs`、`scripts/check-systems-topic.mjs`、`scripts/recompute-path-prereqs.mjs`
- [x] 新建 `docs/design/14-systems-theory.md`、`docs/systems-theory/{README,content-brief,authoring-guide}.md`
- [x] 起草并应用 26 个条目（3 分支 + 23 主题）的 `outcomes`/`frontier` 到 systems.json（`scripts/apply-systems-sixdim.py` + `output/authoring/systems-sixdim-draft.json`）
- [x] 写入领域导论 `src/content/handbook/systems.md`
- [x] 3 个方向调研完成：`docs/systems-theory/research/sys.{hw,train,inf}.md`
- [x] 知识树重构：新增 8 主题 / 45 单元（31 主题 / 138 单元）；补齐 123 个 arXiv + 73 个非 arXiv 来源（1227 条）；更新 storylines/paths；knowledge-report 0 errors 0 warnings

## 待办（顺序）
1. [x] 读取 3 份调研笔记；核对 arXiv ID；确定新增主题/单元；更新 systems.json；新增/核验 sources.json；更新 storylines.json、paths.json；`node scripts/knowledge-report.mjs` 0 errors/0 warnings。
2. [x] 更新 `research-log.md`；生成 `briefs/`（`python3 scripts/theory-briefs.py systems`，31 份）。
3. [x] 分 7 批启动写作子 Agent（每主题 1 个 Agent，写 topic page + units），每批后运行 `node scripts/check-systems-topic.mjs` + `node scripts/systems-audit.mjs`。
   - 31/31 主题全部完成（hw 8、train 10、inf 13），138/138 单元落盘且 `check-systems-topic` 全部 0 problems。
   - 返工说明：`sys.hw.storage`、`sys.train.memory`、`sys.train.parallel`、`sys.hw.measure`、`sys.train.communication` 曾因任务提示的单元 ID 与数据不一致而由原 Agent 按 `systems.json`/简报修正；`sys.hw.storage` 现为 hierarchy/dataloading/sharding/caching/gds。
   - 已修：`src/content.config.ts` uid 正则加入 `sys.*`（原先构建报错）；`scripts/systems-audit.mjs` 改读 `systems.json`；`scripts/theory-briefs.py` reviewed 日期改为 2026-12-25。
4. [x] 主 Agent 写 3 个方向页（六块结构）并更新领域页（如新增主题）。方向页 `hw.md`(8 主题 37 单元)、`train.md`(10 主题 46 单元)、`inf.md`(13 主题 55 单元) 已按新树重写，领域页 `systems.md` 已完成。
5. [x] 逐主题修复 problems（脚本门禁、重复、公式、链接、标题一致性）；`theory-report --strict`、`systems-audit` 0 issues；全部主题 status=published。
6. [x] `npm run check` → `npm run build` → `npm test` → 浏览器测试（CHROMIUM_PATH）；`scan-systems-render.mjs`。
7. [x] 写 `qa-log.md`、`coverage.md`（`--write-coverage`）、`tasks.json`（`sync-theory-tasks.mjs --domain systems`）、`final-report.md`；`npm run docs:sync`；提交 git commit。

## 关键约定
- 复核日期标记 `reviewed: "2026-12-25"`；来源 verified 日期 `2026-12-25`。
- 正文长度：单元 ≥6000 非空白 / ≥1200 汉字；主题 ≥2500/800；方向 ≥4000/1200；领域 ≥2500/800。
- 来源必须被知识数据引用（topic/unit/story/path sources），否则 test warns。
- `frontier` 的 sources 也必须在 sources.json 存在。
- 每个主题 3–5 个单元；path prerequisites 必须等于 closure（用 recompute 脚本）。

## 最终状态（2026-12-25）
- 31/31 主题、138/138 单元正文完成；全部主题 `status: published`。
- 四级验收完成：单元/主题门禁 0，方向复核修复（hw 17、inf 12、train 主 Agent 2）并记录；全站 check/build/test/browser/render scan 通过。
- 交付文档：`qa-log.md`、`coverage.md`、`tasks.json`、`final-report.md`、`reviews/`。
- 真实剩余缺口见 `qa-log.md` 第 7 节与 `final-report.md` 第 5 节（训练无第二方独立审稿、无人类专家评审、部分厂商规格/2026 预印本待独立核验、6 仓库链接超时、无集群实测等）。
