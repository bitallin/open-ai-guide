# QA 日志 · Agent 应用工程师职业指南

- 日期：2026-12-26
- 环境：Node v24.22.2；Astro 7.5.3；Playwright Chromium 1148；站点构建与浏览器验收

## 1. 数据与内容门禁

| 命令 | 结果 |
| --- | --- |
| `node scripts/career-agent-report.mjs --strict --write` | errors 0 / warnings 0；36 能力、87 主题、396 单元、36 题、5 路线、10 前沿、74 依赖（33 硬 / 41 软）、路径覆盖 87/87；写出 `output/career-agent-report.json` |
| `node scripts/career-report.mjs --strict` | errors 0 / warnings 0；预训练指南回归无变化（35 能力、78 主题、352 单元、36 题、10 前沿） |
| `node scripts/theory-report.mjs --domain apps --strict` | 113/113 单元完整，issues 0；branch 3/3，topic 26/26 |
| `node scripts/theory-report.mjs --domain apps --write-coverage` | 更新 `docs/apps-theory/coverage.md`（随 3 个新单元更新） |
| `node scripts/apps-audit.mjs` | exit 0；issues 0 / warnings 0 |
| `node scripts/career-agent-coverage.mjs` | 生成 `docs/careers/agent-app-engineer/coverage.md`（166 行） |
| `knowledge.validateKnowledge` | errors 0 / warnings 0 |
| `npm run docs:sync` | `docs/design/10-knowledge-system.md` 与数据一致；`sync-design --check` 通过 |

## 2. 类型、构建与测试

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 104 files；0 errors；21 hints（含既有未使用导入提示） |
| `npm run build` | 成功；1,374 HTML 页；Pagefind 索引 1,374 文件；sitemap 与 `catalog.json` 生成 |
| `npm test` | **38/38 通过**；新增 `tests/career-agent.test.mjs` 8 个测试；全局“内部 href/资源/锚点可解析”测试通过（修复了 `feedback.md` 1 处 `source/`→`source:` 与演进页 `/storylines/eval/safety/`→`/storylines/eval/safe/` 路由） |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | **browser checks passed**：桌面与 320px 窄屏无横向溢出、公式 0 KaTeX error、搜索/目录、收藏、本机进度持久化、axe-core 0 violations |

## 3. 构建页面断言

- `/careers/`：1 个 h1，`.career-role-card` = 2（预训练 + Agent 应用），两份指南的章节入口完整。
- `/careers/agent-app-engineer/`：1 个 h1，`.career-nav a` = 11，`.career-boundary` = 6，`.career-flow > li` = 8；收藏 uid `career.agent-app` 可保存并在 `/library/` 显示。
- `/careers/agent-app-engineer/competency/`：`.career-cap-card` = 36，`.career-level-card` = 4，`.career-domain-card` = 7。
- `/careers/agent-app-engineer/knowledge-tree/`：`.career-tree-domain` = 7；显示 87 主题 / 396 单元。
- `/careers/agent-app-engineer/prerequisites/`：`.career-graph svg` = 1；跨领域依赖与闭包表完整。
- `/careers/agent-app-engineer/roadmap/`：`.career-diag-tier` = 3（11 题），`.career-playbook-steps` = 6，5 条路线均含 7 阶段。
- `/careers/agent-app-engineer/matrix/`：`.career-matrix tbody tr:not(.matrix-group)` = 36。
- `/careers/agent-app-engineer/outcomes/`：`.career-outcome` = 7，`input[data-stage="career.agent-app"]` = 7；S0 勾选刷新后保持，并在 `/library/` 产生进度链接。
- `/careers/agent-app-engineer/interview/`：`.career-question` = 36，`.katex-display` = 6，`.katex-error` = 0；`#q-D01` 展开后公式渲染正常。
- `/careers/agent-app-engineer/frontier/`：`.career-frontier-card` = 10。
- `/careers/agent-app-engineer/evolution/`：`.career-evolution > li` = 6。
- `/careers/agent-app-engineer/sources/`：`.source-list li` = 22 个关键来源；岗位样本表 12 条（11 A 级 + 1 B 级）。
- `/paths/agent-app/`：显示“完整职业指南”链接；6 个核心阶段与进阶/前沿分组；先修闭包重算后拓扑顺序有效。

## 4. 修复记录

| 问题 | 发现 | 修复 |
| --- | --- | --- |
| `mojibake`/印地语字符 | 复核 `agent-frontier.json` RF6 signals 含 `शोध` | 改为“研究” |
| `source/` 链接语法 | 全局内部链接测试报 `feedback/index.html -> source/agentic-rag-survey-2025` | 改为 `(source:agentic-rag-survey-2025)` |
| 演进页路由 404 | 全局内部链接测试报 `/storylines/eval/safety/` | 改为 `/storylines/eval/safe/` |
| 引擎 anchor topic 不存在 | 构建报 `Unknown topic: ev.safe.prompt-injection` | 改为 `app.prompt.injection` |
| 浏览器断言选择器错误 | 浏览器测试 sources 页 `.source-row` 为 0 | 改为 `.source-list li` |

## 5. 部署验收（87 端口）

- 部署时间：2026-12-26；旧站备份到 `output/lan/previous-1798270049`；运行进程 `python3 -I output/lan/server.py`（`nobody`），PID 写入 `output/lan/server.pid`（62341）。
- HTTP 200 抽查：`/careers/`、`/careers/agent-app-engineer/` 及 10 个章节、`/paths/agent-app/`、`/careers/pretraining-engineer/`、3 个新增知识单元页（`/learn/apps/product/architecture/agent-runtime/`、`/learn/apps/product/api/agent-events/`、`/learn/apps/rag/production/feedback/`）。
- `catalog.json` 中可见 `career.agent-app` 与 10 个 `career.agent-app.<slug>` 条目。
- 不存在的路径返回自定义 404（HTTP 404）。

## 6. 残余验证边界

- 自动测试与 axe 不替代外部专家对能力模型与答案质量的人工审阅。
- 未做跨浏览器（Firefox/Safari）实机测试；仅 Chromium 桌面与 320px 视口。
- 未对 2026 年预印本/产品文档做独立事实核查；来源证据等级与不确定性已在 sources 页与 research-log 标注。
