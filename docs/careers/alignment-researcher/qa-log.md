# 对齐与可解释性研究员职业指南 · QA 日志

- 日期：2026-12-27
- 环境：Node v24.22.2，Playwright/Chromium（`/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`），Python 3.8
- 范围：数据校验、知识图/理论审计、Astro 构建、全站 Node 测试、桌面/320px 浏览器与 axe 可访问性、87 端口部署抽查。

## 1. 数据与校验

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `npm run career:alignment:check` | 通过（exit 0） | 57 能力 / 45 主题 / 214 单元 / 36 题 / 5 路线 / 10 前沿；errors 0 / warnings 0 |
| `npm run career:check` | 通过（exit 0） | 14 份职业指南全部 errors 0 / warnings 0；alignment 检查通过 |
| `node scripts/knowledge-report.mjs` | 通过（exit 0） | 6 领域 / 25 方向 / 228 主题 / 1,052 单元 / 1,672 来源；errors 0 / warnings 0；路径覆盖 100% |
| `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 通过（exit 0） | expected 205 / present 205，topics 34/34，units 167/167，issues 0；重写 `docs/eval-theory/coverage.md` |
| `node scripts/eval-audit.mjs --write` | 通过（exit 0） | issues 0 / warnings 0；长度 min 7,543 / median 14,410 / max 31,089（新增单元均 ≥ 7.5k 非空白字符） |
| `node scripts/check-eval-topic.mjs ev.safe.mech` / `ev.safe.interp` / `ev.safe.capability` | 通过（exit 0） | 三个受影响主题及其新单元 problems 0 |
| `npm run docs:sync -- --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 已同步（1,052 单元目录） |

## 2. 类型、构建与测试

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `npm run check` | 通过（exit 0） | 285 文件，0 errors / 0 warnings / 45 hints（既有 hint 不变） |
| `npm run build` | 通过（exit 0） | 1,553 HTML 文件；构建日志 `output/alignment-build.log`；KaTeX 错误 0 |
| `npm test` | 通过（exit 0） | **134 tests / 134 pass / 0 fail**；含 `tests/career-alignment.test.mjs` 8 项、全站链接/锚点/搜索与 14 份指南回归 |
| `npm run career:alignment:report` | 通过（exit 0） | 生成 `output/career-alignment-report.json` 与 `docs/careers/alignment-researcher/coverage.md`（147 行） |
| `CHROMIUM_PATH=... npm run test:browser` | 通过（exit 0） | 见下节浏览器/可访问性证据与 `output/alignment-browser.log` |

## 3. 浏览器与可访问性（已执行，通过）

- 对齐指南：11 章节导航、7 边界卡、8 步流程、57 能力卡、8 领域、SVG 先修图、36 题（D01 展开显示公式）、57 行矩阵、6 剧本、3 诊断组、8 成果、10 前沿、6 演进、来源列表。
- 持久化：`data-bookmark="career.alignment"` 收藏、`data-stage="career.alignment"` S0 阶段进度刷新后保留、`/library/` 进度链接。
- 搜索：`对齐与可解释性研究员` 命中 `/careers/alignment-researcher/`；搜索回归（含发现式/意图）通过。
- 窄屏：`/careers/alignment-researcher/interview/` 在 320px 宽度无横向溢出（`scrollWidth - innerWidth ≤ 1`）。
- axe：新增页面与流程执行 `audit()`，0 严重/中等问题；`errors` 最终为空。
- 截图：`output/playwright/narrow-alignment-career.png` 等由 browser 脚本生成。
- 最终日志：`output/alignment-browser.log` → `browser checks passed`（exit 0，`npm run test:browser`）。

## 4. 部署抽查（87 端口，已执行，通过）

- 部署：将 `dist/` 复制到 `output/lan/public`，旧版本备份为 `output/lan/previous-1798365491`，重启 `output/lan/server.py`（新 PID 见 `output/lan/server.pid`）。
- 抽查结果：`/careers/alignment-researcher/`、`/careers/`（14 张角色卡）、`/paths/alignment-research/`、4 个新增单元页（`/learn/eval/safe/mech/attribution/`、`/learn/eval/safe/mech/diffing/`、`/learn/eval/safe/interp/introspection/`、`/learn/eval/safe/capability/audit/`）、对应主题页与 `/catalog.json` 均为 HTTP 200；`/careers/no-such-role/` 返回 404（自定义 404 页）。
- `catalog.json` 含 `career.alignment` 与 `path.alignment-research`。

## 5. 发现并修复的问题

1. 复制模板遗留 `b.evalSafetyOwns`、旧评估/红队文案与硬编码 55/7 阶段：逐页重写为对齐/机制/控制口径，改用 `b.alignmentOwns` 与数据驱动计数。
2. 新知识单元初稿使用 `(source:id)` 纯文本，未满足 `eval-audit` 的 `](source:id)` 与 2024+ 来源规则；统一改为 Markdown 链接并补充 2025 来源后 0 issues。
3. 新单元缺理论检查要求的代码块；补充验证伪代码（归因图、模型差分、内省、自动审计）后 `check-eval-topic` 全通过。
4. 能力图一度出现 `C45→C46→C47→C45` 环；删除 `C47→C45` 反向软边并保留 `C45→C47`、`C46→C47` 后无环。
5. `alignment-research` 路径初稿把 `fnd.ml.statistics` 放在后段，且进阶/前沿重复核心主题；重排到第一阶段并改用非核心主题后 `knowledge-report` 0 errors / 0 warnings。
6. `subliminal-learning-2025` 未被任何主题/单元 source 引用（warning）；补入 `ev.safe.alignment.misgeneralization` 与主题来源后清除。
7. 路径升级后其他指南共享单元计数变化（posttrain 380、rl 421、researcher 505、eval-safety 300）与 hub 卡片 14：同步更新测试，避免回归。
