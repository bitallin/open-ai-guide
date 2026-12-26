# 大模型算法研究员职业指南 · 验收日志

验收日期：2026-12-26 · 环境：仓库 `main` 工作区，Astro 7，Node 24，Chromium 1148（Playwright 通过 `CHROMIUM_PATH` 指定）。

| 检查 | 结果 |
| --- | --- |
| `npm run career:researcher:check` | `errors=0 warnings=0`；57 能力 / 19 模块 / 110 主题 / 493 单元映射 / 36 题 / 5 路线 / 10 前沿；路径覆盖 110/110 |
| `node scripts/career-researcher-report.mjs --strict --write` | 生成 `output/career-researcher-report.json`；`valid=true` |
| `node scripts/career-researcher-coverage.mjs` | 生成 `docs/careers/researcher/coverage.md`（212 行） |
| `validateKnowledge` | errors 0 / warnings 0；六领域 / 25 方向 / 228 主题 / 1,027 单元 / 1,605 来源 |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | core 61/61 主题、264/264 单元（333/333 条目）、4,256,853 非空白字符；issues 0；更新 `docs/core-theory/coverage.md` |
| `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | eval 34/34 主题、156/156 单元（194/194 条目）、2,701,611 非空白字符；issues 0；更新 `docs/eval-theory/coverage.md` |
| `node scripts/core-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/eval-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/systems-audit.mjs` | issues 0 / warnings 0 |
| `npm run docs:sync -- --check` | 通过（已同步 `docs/design/10-knowledge-system.md` 等设计索引） |
| `npm run check` | 0 errors / 0 warnings（仅未使用变量的类型提示） |
| `npm run build` | 成功；1,462 页，Pagefind 索引生成成功 |
| `npm test` | 86/86 通过（含 `tests/career-researcher.test.mjs` 8 项；`catalog.test.mjs` 全局内部链接与锚点检查、搜索意图测试通过） |
| `CHROMIUM_PATH=… npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏、11 章导航、公式、收藏与阶段进度持久化、搜索、axe 可访问性 0 violations |
| 页面内容断言 | 岗位页 `.career-boundary` 7、工作流 8；能力模型 57 卡 / 9 领域 / 4 级；知识树 9 域；先修 SVG 1；面试 36 题 / 11 个 `.katex-display`（D 类 6 题全含公式）；矩阵 57 行；路线 6 剧本 / 3 诊断 tier；成果 8 阶段与 `career.researcher` 复选框；前沿 10；演进 6；路径卡含“完整职业指南”；hub 8 张指南卡 |

## 关键命令输出摘录

- `npm run career:researcher:check`：`Career guide: 大模型算法研究员` / `capabilities=57 topics=110 units=493 questions=36 roadmaps=5 frontier=10` / `errors=0 warnings=0`。
- `node scripts/core-audit.mjs`：`"issues": 0, "warnings": 0`；`eval-audit.mjs` 同为 0/0；内容长度统计 core 单元最小 6,769、中位 14,672 字符；eval 单元最小 10,556、中位 14,751 字符。
- `npm run build`：`[build] 1462 page(s) built` / `[starlight:pagefind] Found 1462 HTML files` / `Complete!`。
- `npm test`：`tests 86` / `pass 86` / `fail 0`。
- `npm run test:browser`：退出码 0，`browser checks passed`；研究员章节截图写入 `output/playwright/career-researcher-*.png` 与 `narrow-researcher-career.png`。

## 说明

- 5 个新知识单元影响了既有指南的共享主题映射单元数：`career-agent` 398→401、`career-data` 208→209、`career-posttrain` 369→373、`career-rl` 407→410；已同步更新 4 个测试期望与对应 `coverage.md`（`agent-app-engineer`、`data-engineer`、`posttrain-engineer`、`rl-engineer`）。
- 既有六份指南测试与浏览器测试中的 `/careers/` 卡片数断言更新为 8；新增研究员指南桌面/窄屏/进度/公式/搜索/axe 检查。
- 搜索意图：岗位名默认导航到路径页；`src/lib/rank.mjs` 将“研究员”与“工程师”同等视为岗位名结尾，保证“大模型算法研究员”仍返回 `path.researcher`，同时职业指南通过别名与 `career.researcher` 条目被搜索与目录收录。
- 首次构建后发现 `core.reasoning.tts.scaling` 的一处文案笔误与 `rank.mjs` 的搜索意图修正，已重新构建并重跑 `npm test`、`npm run test:browser` 与本日志中的验收命令。
- 无未解决错误；残余缺口见 `final-report.md`。
