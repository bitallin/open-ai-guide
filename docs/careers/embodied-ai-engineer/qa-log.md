# 具身智能算法工程师职业指南 · QA 日志

- 日期：2026-12-27
- 环境：Node v24.22.2，Playwright/Chromium（`/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`），Python 3.8
- 范围：数据校验、知识图/理论审计、Astro 构建、全站 Node 测试、桌面/320px 浏览器与 axe 可访问性、87 端口部署抽查。

## 1. 数据与校验

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `npm run career:embodied:check` | 通过（exit 0） | 53 能力 / 47 主题 / 225 单元 / 36 题 / 5 路线 / 10 前沿；errors 0 / warnings 0 |
| `npm run career:embodied:report` | 通过（exit 0） | 生成 `output/career-embodied-ai-report.json` 与 `docs/careers/embodied-ai-engineer/coverage.md`（144 行）；valid true；pathAligned 47/47 |
| `npm run career:check` | 通过（exit 0） | 全部 15 份职业指南 errors 0 / warnings 0；具身指南校验通过 |
| `node scripts/knowledge-report.mjs` | 通过（exit 0） | 231 主题 / 1,064 单元 / 1,704 来源；errors 0 / warnings 0；路径覆盖 100% |
| `node scripts/core-audit.mjs` | 通过（exit 0） | issues 0 / warnings 0；新增 core 单元通过长度/结构/公式/表格/代码块/来源/链接检查 |
| `node scripts/eval-audit.mjs` | 通过（exit 0） | issues 0 / warnings 0；新增 eval 单元通过同上检查 |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | 通过（exit 0） | 7 branches / 63 topics / 277 units；issues 0；重写 `docs/core-theory/coverage.md` |
| `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 通过（exit 0） | 3 branches / 35 topics / 170 units；issues 0；重写 `docs/eval-theory/coverage.md` |
| `node scripts/sync-design.mjs --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 已同步（231 主题目录） |

## 2. 类型、构建与测试

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `npm run check` | 通过（exit 0） | 300 文件，0 errors / 0 warnings / 47 hints |
| `npm run build` | 通过（exit 0） | 1,579 HTML 文件；构建 4m 27s（`/tmp/build.log`）；全量静态测试 KaTeX error 0 |
| `npm test` | 通过（exit 0） | **142 tests / 142 pass / 0 fail**；含 `tests/career-embodied-ai.test.mjs` 8 项、全站链接/锚点/搜索与 15 份指南回归 |
| `node --test tests/career-embodied-ai.test.mjs` | 通过（exit 0） | 8/8 pass；能力/阶段/面试/演进/前沿数据与构建页面断言 |
| `node --test tests/catalog.test.mjs` | 通过（exit 0） | 全局链接、锚点、Pagefind、内部链接、搜索 Hit@3/MRR、意图与路径覆盖均通过 |
| `CHROMIUM_PATH=... npm run test:browser` | 通过（exit 0） | 见下节浏览器/可访问性证据；最终日志 `browser checks passed` |

## 3. 浏览器与可访问性（已执行，通过）

- 具身指南：11 章节导航、7 边界卡、8 步流程、53 能力卡、8 领域、SVG 先修图、36 题（D01 展开显示公式）、53 行矩阵、6 剧本、3 诊断组、8 成果、10 前沿、6 演进、来源列表。
- 持久化：`data-bookmark="career.embodied"` 收藏、`data-stage="career.embodied"` S0 阶段进度刷新后保留、`/library/` 进度链接。
- 搜索：`具身智能算法工程师` 在职业指南过滤下命中 `/careers/embodied-ai-engineer/`；搜索后恢复“全部”过滤，原搜索回归（含发现式/意图）通过。
- 窄屏：`/careers/embodied-ai-engineer/interview/` 在 320px 宽度无横向溢出（`scrollWidth - innerWidth ≤ 1`）。
- axe：新增页面与流程执行 `audit()`，0 严重/中等问题；`errors` 最终为空。
- 截图：`output/playwright/narrow-embodied-career.png` 等由 browser 脚本生成。
- 最终日志：`/tmp/browser.log` → `browser checks passed`（exit 0，`npm run test:browser`）。

## 4. 部署抽查（87 端口，已执行，通过）

- 部署：将 `dist/` 同步到 `output/lan/public`，旧版本备份为 `output/lan/previous-1798377624`，沿用 `output/lan/server.py`（87 端口）。
- 抽查结果：`/careers/embodied-ai-engineer/`、`/careers/`（15 张角色卡）、`/paths/embodied/`、`/careers/embodied-ai-engineer/interview/`、`/careers/embodied-ai-engineer/matrix/`、`/careers/embodied-ai-engineer/frontier/`、新增主题页 `/learn/core/mm/3d/`、`/learn/core/mm/robot/`、`/learn/eval/eval/embodied/` 与 12 个抽样新单元页均 HTTP 200；`/careers/no-such-role/` 返回 404。
- `catalog.json` 含 `career.embodied`、`career.embodied.*` 与 `path.embodied`。

## 5. 发现并修复的问题

1. **路径覆盖缺口**：`EAI-C41` 初稿引用 `core.rl.agentic`，但 `embodied` 路径与先修闭包未覆盖，`career:embodied:check` 报 `embodied path does not cover career topic core.rl.agentic`；将 C41 第三个主题改为语义更贴合的 `core.mm.robot` 后 errors 0 / warnings 0。
2. **主题单元数上限**：新增的 world/sim2real/safety 初始全部挂在 `core.mm.embodied`，导致主题 10 单元超过每主题 3–8 上限；拆分为独立主题 `core.mm.robot`（world/sim2real/safety）、新建 `core.mm.3d` 与 `ev.eval.embodied`，`core.mm.embodied` 保留 7 单元，全部通过 core/eval 理论检查与内容审计。
3. **路径校验顺序与重复**：`embodied` 路径初稿重复 `core.mm.video` 且 `ev.res.method` 排在 `ev.res.experiment` 之后；修正重复并把 `ev.res.method`、`ev.res.stats` 前移到合适阶段，运行 `recompute-path-prereqs.mjs` 后 errors 0。
4. **面试公式渲染**：原始构建只给 6 道 D 类设置 `formula`；按要求给 F02、F06、P01、P03、P04、P06、SD04、FU05 增加显式公式，共 14 题显示公式、6 道推导全部 Formula，页面 `.katex-display` 断言 14 且 `.katex-error` 为 0。
5. **共享知识单元计数变化**：`core.mm.embodied` 由 4 → 7 单元、`ev.eval.*` 新增具身单元，使多模态 460、RL 424、研究员 508；同步更新三个指南测试的 `stats.units` 断言，避免回归。
6. **Hub 卡片计数**：新增第十五份指南后，其他 13 个指南测试与浏览器测试的 `.career-role-card` 断言从 14 更新为 15。
7. **浏览器搜索过滤状态**：新增“具身智能算法工程师”查询后原搜索用例的 `职业指南` 过滤未复位，导致后续 `切换浏览器` 用例超时；点击“全部”恢复过滤后复跑通过。
8. **知识设计目录同步**：新增主题/单元后 `docs/design/10-knowledge-system.md` 目录快照过期，运行 `npm run docs:sync` 并更新正文主题数至 231 后 `sync-design --check` 通过。
9. **国内样本补充核查**：WebSearch 未返回实时结果；通过官方招聘页 WebFetch 读取宇树科技 `unitree.com/careers` 的岗位标题目录作为 B 级补充（详情页为动态前端未读到正文），未伪造成 A 级证据；国内缺口写入 research-log 与 final-report。
