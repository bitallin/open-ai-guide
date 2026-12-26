# 多模态算法工程师职业指南 · 验收日志

验收日期：2026-12-26 · 环境：仓库 `main` 工作区，Astro 7，Node 24，Chromium 1148（Playwright 通过 `CHROMIUM_PATH` 指定）。

| 检查 | 结果 |
| --- | --- |
| `npm run career:multimodal:check` | `errors=0 warnings=0`；57 能力 / 22 模块 / 100 主题 / 450 单元映射 / 36 题 / 5 路线 / 10 前沿；路径覆盖 100/100 |
| `node scripts/career-multimodal-report.mjs --strict --write` | 生成 `output/career-multimodal-report.json`；`valid=true` |
| `node scripts/career-multimodal-coverage.mjs` | 生成 `docs/careers/multimodal-engineer/coverage.md`（202 行） |
| `validateKnowledge` | errors 0 / warnings 0；六领域 / 25 方向 / 228 主题 / 1,032 单元 / 1,658 来源 |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | core 61/61 主题、268/268 单元；4,291,891 非空白字符；issues 0；更新 `docs/core-theory/coverage.md` |
| `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | eval 34/34 主题、157/157 单元；2,709,908 非空白字符；issues 0；更新 `docs/eval-theory/coverage.md` |
| `node scripts/core-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/eval-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/systems-audit.mjs` | issues 0 / warnings 0 |
| `npm run docs:sync -- --check` | 通过（已同步 `docs/design/10-knowledge-system.md` 等设计索引） |
| `npm run check` | 0 errors / 0 warnings（仅未使用变量的类型提示） |
| `npm run build` | 成功；1,478 页，Pagefind 索引生成成功 |
| `npm test` | 94/94 通过（含 `tests/career-multimodal.test.mjs` 8 项；`catalog.test.mjs` 全局内部链接与锚点检查、搜索意图测试通过） |
| `CHROMIUM_PATH=… npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏、11 章导航、公式、收藏与阶段进度持久化、搜索、axe 可访问性 0 violations |
| 页面内容断言 | 岗位页 `.career-boundary` 7、工作流 8；能力模型 57 卡 / 9 领域 / 4 级；知识树 9 域；先修 SVG 1；面试 36 题 / 11 个 `.katex-display`（D 类 6 题全含公式）；矩阵 57 行；路线 6 剧本 / 3 诊断 tier；成果 8 阶段与 `career.multimodal` 复选框；前沿 10；演进 6；路径卡含“完整职业指南”；hub 9 张指南卡 |

## 关键命令输出摘录

- `npm run career:multimodal:check`：`Career guide: 多模态算法工程师` / `capabilities=57 topics=100 units=450 questions=36 roadmaps=5 frontier=10` / `errors=0 warnings=0`。
- `node scripts/core-audit.mjs`：`"issues": 0, "warnings": 0`；`eval-audit.mjs`、`systems-audit.mjs` 同为 0/0。
- `npm run build`：`[build] 1478 page(s) built` / `[starlight:pagefind] Found 1478 HTML files` / `Complete!`。
- `npm test`：`tests 94` / `pass 94` / `fail 0`。
- `npm run test:browser`：退出码 0，`browser checks passed`；多模态章节截图写入 `output/playwright/career-multimodal-*.png` 与 `narrow-multimodal-career.png`。

## 说明

- 5 个新知识单元影响了既有指南的共享主题映射单元数：`career-data` 209→211、`career-posttrain` 373→374、`career-rl` 410→412、`career-researcher` 493→496；已同步更新 4 个测试期望与对应 `coverage.md`（`data-engineer`、`posttrain-engineer`、`rl-engineer`、`researcher`）。
- 既有八份指南测试与浏览器测试中的 `/careers/` 卡片数断言更新为 9；新增多模态指南桌面/窄屏/进度/公式/搜索/axe 检查。
- 搜索意图：岗位名默认导航到路径页；`career.multimodal` 与 `path.multimodal` 加入默认推荐，职业指南通过别名与 `career.multimodal` 条目被搜索与目录收录。
- 无未解决错误；残余缺口见 `final-report.md`。
