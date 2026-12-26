# 强化学习工程师职业指南 · 验收日志

验收日期：2026-12-26 · 环境：仓库 `main` 工作区，Astro 7，Node 24，Chromium 1148（Playwright 通过 `CHROMIUM_PATH` 指定）。

| 检查 | 结果 |
| --- | --- |
| `npm run career:rl:check` | `errors=0 warnings=0`；54 能力 / 89 主题 / 407 单元映射 / 36 题 / 5 路线 / 10 前沿；路径覆盖 89/89 |
| `node scripts/career-rl-report.mjs --strict --write` | 生成 `output/career-rl-report.json`；`valid=true` |
| `node scripts/career-rl-coverage.mjs` | 生成 `docs/careers/rl-engineer/coverage.md`（188 行） |
| `validateKnowledge` | errors 0 / warnings 0；六领域 / 25 方向 / 228 主题 / 1,022 单元 / 1,590 来源 |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | core 61/61 主题、260/260 单元、4,211,608 字符；issues 0；更新 `docs/core-theory/coverage.md` |
| `node scripts/core-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/systems-audit.mjs` | issues 0 / warnings 0 |
| `npm run docs:sync -- --check` | 通过（已同步 `docs/design/10-knowledge-system.md` 等设计索引） |
| `npm run check` | 0 errors；新增文件仅类型提示（未使用变量），无错误 |
| `npm run build` | 成功；1,446 页，Pagefind 索引生成成功 |
| `npm test` | 78/78 通过（含 `tests/career-rl.test.mjs` 8 项；`catalog.test.mjs` 全局内部链接 56,892 项与资源/锚点检查通过） |
| `CHROMIUM_PATH=… npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏、11 章导航、公式、收藏与阶段进度持久化、搜索、axe 可访问性 0 violations |
| 页面内容断言 | 岗位页 `.career-boundary` 7、工作流 8；能力模型 54 卡 / 9 领域 / 4 级；知识树 9 域；先修 SVG 1；面试 36 题 / 11 个 `.katex-display`（D 类 6 题全含公式）；矩阵 54 行；路线 6 剧本 / 3 诊断 tier；成果 8 阶段与 `career.rl` 复选框；前沿 10；演进 6；路径卡含“完整职业指南”；hub 7 张指南卡 |

## 关键命令输出摘录

- `npm run career:rl:check`：`Career guide: 强化学习工程师` / `capabilities=54 topics=89 units=407 questions=36 roadmaps=5 frontier=10` / `errors=0 warnings=0`。
- `npm run build`：`[build] 1446 page(s) built` / `[starlight:pagefind] Found 1446 HTML files` / `Complete!`。
- `npm test`：`tests 78` / `pass 78` / `fail 0`。
- `npm run test:browser`：退出码 0，`browser checks passed`。

## 说明

- 既有 `career-data` 与 `career-posttrain` 测试中的单元数因新增 5 个知识单元影响其映射主题而更新为 208 与 369；同步更新对应覆盖率与报告数字。
- 既有五份指南测试与浏览器测试中的 `/careers/` 卡片数断言更新为 7，并新增 RL 指南桌面/窄屏/进度/公式/搜索/axe 检查。
- 无未解决错误；残余缺口见 `final-report.md`。
