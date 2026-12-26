# QA 日志 · Agent Infra 工程师职业指南

- 日期：2026-12-26
- 环境：Node v24.22.2；Astro 7.5.3；Playwright Chromium 1148；静态构建与浏览器验收

## 1. 数据与内容门禁

| 命令 | 结果 |
| --- | --- |
| `node scripts/career-infra-report.mjs --strict --write` | errors 0 / warnings 0；8 领域、19 模块、40 能力、42 主题、203 单元、36 题、5 路线、10 前沿、144 依赖（85 硬 / 59 软）、路径覆盖 42/42；写出 `output/career-infra-report.json` |
| `npm run career:check` | 四份指南全部 errors 0 / warnings 0（预训练、Agent 应用、Agent Harness、Agent Infra） |
| `node scripts/theory-report.mjs --domain agents --strict --write-coverage` | expected 246 / present 246；42/42 主题，199/199 单元，issues 0；总非空白字符 3,348,555；生成 `docs/agents-theory/coverage.md` |
| `node scripts/agents-audit.mjs` | issues 0 / warnings 0；duplicates 0；长度 min 9,356 / median 14,407 / max 21,632 |
| `validateKnowledge`（`src/lib/knowledge.ts`） | errors 0 / warnings 0；6 领域 / 25 方向 / 228 主题 / 1,011 单元 / 1,525 来源；`agent-infra` 路径先修闭包 53 主题 |
| `node scripts/recompute-path-prereqs.mjs` | 重算 17 条路径先修闭包；`agent-infra` 先修与核心主题闭包一致 |
| `node scripts/career-infra-coverage.mjs` | 生成 `docs/careers/agent-infra-engineer/coverage.md`（126 行） |
| `node scripts/sync-design.mjs --check` | 通过；`docs/design/10-knowledge-system.md` 快照与 228 主题数据一致 |

## 2. 类型、构建与测试

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 135 files；0 errors；0 warnings；25 hints（含既有未使用导入提示） |
| `npm run build` | 成功；1,402 HTML 页；Pagefind 索引 1,402 HTML 文件；sitemap 与 `catalog.json` 生成 |
| `npm test` | **54/54 通过**；新增 `tests/career-infra.test.mjs` 8 个测试；全局“内部 href/资源/锚点可解析”测试通过 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | **browser checks passed**：桌面与 320px 窄屏无横向溢出、公式 0 KaTeX error、搜索/目录、收藏、本机进度持久化、axe-core 0 violations |

## 3. 构建页面断言

- `/careers/`：1 个 h1，`.career-role-card` = 4（预训练 + Agent 应用 + Agent Harness + Agent Infra），四份指南章节入口完整；搜索默认推荐包含 `career.agent-infra` 与 `path.agent-infra`，但“Agent Infra 工程师”意图仍优先返回 `path.agent-infra`。
- `/careers/agent-infra-engineer/`：1 个 h1，`.career-nav a` = 11，`.career-boundary` = 7，`.career-flow > li` = 8；收藏 uid `career.agent-infra` 可保存并在 `/library/` 显示。
- `/careers/agent-infra-engineer/competency/`：`.career-cap-card` = 40，`.career-level-card` = 4，`.career-domain-card` = 8；L1–L4 均渲染边界。
- `/careers/agent-infra-engineer/knowledge-tree/`：`.career-tree-domain` = 8；显示 42 主题 / 203 单元。
- `/careers/agent-infra-engineer/prerequisites/`：`.career-graph svg` = 1；144 条依赖、6 个典型闭包、6 类先修断层完整。
- `/careers/agent-infra-engineer/roadmap/`：`.career-diag-tier` = 3（15 题），`.career-playbook-steps` = 6，5 条路线均含 7 阶段。
- `/careers/agent-infra-engineer/matrix/`：`.career-matrix tbody tr:not(.matrix-group)` = 40。
- `/careers/agent-infra-engineer/outcomes/`：`.career-outcome` = 7，`input[data-stage="career.agent-infra"]` = 7；S0 勾选刷新后保持，并在 `/library/` 产生进度链接。
- `/careers/agent-infra-engineer/interview/`：`.career-question` = 36，`.katex-display` = 6，`.katex-error` = 0；`#q-D01` 展开后公式渲染正常。
- `/careers/agent-infra-engineer/frontier/`：`.career-frontier-card` = 10。
- `/careers/agent-infra-engineer/evolution/`：`.career-evolution > li` = 6。
- `/careers/agent-infra-engineer/sources/`：`.source-list li` ≥ 10；岗位样本表 21 条 A 级；3 个新增单元说明与真实局限渲染。
- `/paths/agent-infra/`：显示“完整职业指南”链接；6 个核心阶段与进阶/前沿分组；先修闭包重算后拓扑顺序有效。
- 3 个新增知识单元页：`/learn/agents/infra/runtime/managed-environments/`、`/learn/agents/infra/scaling/fair-isolation/`、`/learn/agents/infra/deployment/control-plane/` 均构建并进入目录/搜索；`runtime`/`scaling`/`deployment` 主题页分别显示 6/5/5 单元，SVG 与阅读路线同步。

## 4. 修复记录

| 问题 | 发现 | 修复 |
| --- | --- | --- |
| 路径阶段超限与先修倒置 | 构建 `catalog.json` 时 `validateKnowledge` 报 `agent-infra: expected 2-6 core stages`、重复 `fnd.math.probability`、`fnd.eng.algorithms`/`agt.harness.verification`/`sys.inf.distributed`/`sys.inf.serving` 先修顺序错误及 frontier 与 core 重复 | 将 7 阶段合并为 6 个有效阶段：algorithms/os 前置、verification 并入平台契约、distributed/serving 前移、realtime 仅保留在前沿组、移除 frontier 中重复的 distributed；重算先修后 `validateKnowledge` 0/0，职业报告 42/42 |
| 新单元缺代码块/公式符号不平衡 | `theory-report --domain agents --strict` 报 3 个单元 `no pseudocode/code block` 与 1 个 `unbalanced $ signs` | 为 3 个单元补 YAML 契约/策略/对象示例；将 `$X 计` 改为 `X 元计`；重跑后 199/199、issues 0 |
| 前沿证据类型标记缺失 | `agents-audit` 报 `no evidence-type marker for frontier` | 在 `control-plane` 单元“假设与口径”中标注官方技术报告/规范文档（非同行评议），审计 0 issues |
| 级联单元数快照 | 新增 3 个单元被 Agent 应用/Harness 指南共享主题引用，`tests/career-agent.test.mjs` 与 `tests/career-harness.test.mjs` 的单元数断言（396/289）失败 | 更新为 397 / 292；同步文档统计并重新生成 `output/career-*-report.json` 与覆盖清单 |
| 指南 hub 卡片数 | 新增第四份指南后，Agent 应用/Harness 测试与浏览器测试仍断言 `.career-role-card` = 3 | 三处断言更新为 4；浏览器测试新增 Infra 桌面/窄屏流程 |
| 窄屏溢出/公式/可访问性 | 浏览器验收覆盖 320px Infra 面试页与 axe 检查 | `browser checks passed`；axe 0 violations；无横向溢出 |
| 文档快照滞后 | 新增 3 单元后 `docs/design/10-knowledge-system.md` 与数据不一致 | 运行 `npm run docs:sync` 更新快照；`sync-design --check` 通过 |

## 5. 部署验收（87 端口）

- 部署时间：2026-12-26；旧站备份到 `output/lan/previous-1798279413`；运行进程 `python3 -I output/lan/server.py`（`nobody`），PID 写入 `output/lan/server.pid`（52993）。
- HTTP 200 抽查：`/`、`/careers/`、`/careers/agent-infra-engineer/` 及 10 个章节、`/paths/agent-infra/`、`/careers/agent-harness-engineer/`、`/careers/agent-app-engineer/`、`/careers/pretraining-engineer/`、3 个新增知识单元页（`/learn/agents/infra/runtime/managed-environments/`、`/learn/agents/infra/scaling/fair-isolation/`、`/learn/agents/infra/deployment/control-plane/`）、`/catalog.json` 均返回 200。
- `catalog.json` 中包含 `career.agent-infra` 与 10 个 `career.agent-infra.<slug>` 条目（共 11 个）。
- 不存在的路径返回自定义 404（HTTP 404），无目录列表。

## 6. 残余验证边界

- 自动测试与 axe 不替代外部专家对能力模型、面试答案与新增单元的事实/论证质量人工审阅。
- 未做跨浏览器（Firefox/Safari）实机测试；仅 Chromium 桌面与 320px 视口。
- 未对 2026 年预印本/产品文档做独立外部复现；证据等级与不确定性已在 sources 页、research-log 与各单元中标注。
- 3 个新增单元为理论/分析内容，无实验代码或可运行 demo（符合岗位指南范围）；其算例参数为教学示意，需在具体平台实测。
