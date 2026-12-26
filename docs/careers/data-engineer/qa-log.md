# QA 日志 · 大模型数据工程师职业指南

- 日期：2026-12-26
- 环境：Node v24.22.2；Astro 7.5.3；Playwright Chromium 1148；静态构建、浏览器验收与 87 端口部署

## 1. 数据与内容门禁

| 命令 | 结果 |
| --- | --- |
| `node scripts/career-data-report.mjs --strict --write` | errors 0 / warnings 0；8 领域、18 模块、41 能力、46 主题、206 单元、36 题、5 路线、10 前沿、129 依赖（59 硬 / 70 软）、路径覆盖 46/46；写出 `output/career-data-report.json` |
| `npm run career:check` | 五份指南全部 errors 0 / warnings 0（预训练 35/78/354、Agent 应用 36/87/398、Agent Harness 40/63/292、Agent Infra 40/42/203、数据 41/46/206） |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | 61/61 主题，253/253 单元，issues 0；总非空白字符 4,138,489；生成 `docs/core-theory/coverage.md` |
| `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | 31/31 主题，139/139 单元，issues 0；总非空白字符 2,169,918；生成 `docs/systems-theory/coverage.md` |
| `node scripts/core-audit.mjs` | issues 0 / warnings 0；253 单元；长度 min 6,769 / p10 9,724 / median 14,932 / max 27,905 |
| `node scripts/systems-audit.mjs` | issues 0 / warnings 0；139 单元；长度 min 9,645 / p10 10,983 / median 13,871 / max 24,745 |
| `validateKnowledge`（`src/lib/knowledge.ts`） | errors 0 / warnings 0；6 领域 / 25 方向 / 228 主题 / 1,014 单元 / 1,554 来源；`data` 路径先修闭包 32 主题 |
| `node scripts/recompute-path-prereqs.mjs` | 重算 17 条路径先修闭包；`data` 路径核心 43 主题、先修 32 主题、覆盖职业主题 46/46 |
| `node scripts/career-data-coverage.mjs` | 生成 `docs/careers/data-engineer/coverage.md`（130 行） |
| `node scripts/sync-design.mjs --check` | 通过；`docs/design/10-knowledge-system.md` 快照与 228 主题 / 1,014 单元 / 1,554 来源一致 |

## 2. 类型、构建与测试

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 150 files；0 errors；0 warnings；27 hints（含既有未使用导入提示） |
| `npm run build` | 成功；1,416 HTML 页；Pagefind 索引 1,416 HTML 文件；sitemap 与 `catalog.json` 生成 |
| `npm test` | **62/62 通过（0 fail / 0 skipped）**；新增 `tests/career-data.test.mjs` 8 个测试；全局“内部 href/资源/锚点可解析”测试通过；Pagefind 搜索测试通过 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | **browser checks passed**：桌面与 320px 窄屏无横向溢出、公式 0 KaTeX error、收藏/本机进度持久化、搜索/目录、axe-core 0 violations |

## 3. 构建页面断言

- `/careers/`：1 个 h1，`.career-role-card` = 5（预训练 + Agent 应用 + Agent Harness + Agent Infra + 大模型数据工程）；五份指南章节入口完整；搜索默认推荐包含 `career.data` 与 `path.data`。
- `/careers/data-engineer/`：1 个 h1，`.career-nav a` = 11，`.career-boundary` = 7，`.career-flow > li` = 8；收藏 uid `career.data` 可保存并在 `/library/` 显示。
- `/careers/data-engineer/competency/`：`.career-cap-card` = 41，`.career-level-card` = 4，`.career-domain-card` = 8；L1–L4 均渲染边界。
- `/careers/data-engineer/knowledge-tree/`：`.career-tree-domain` = 8；显示 46 主题 / 206 单元。
- `/careers/data-engineer/prerequisites/`：`.career-graph svg` = 1；129 条依赖、6 个典型闭包、6 类先修断层完整。
- `/careers/data-engineer/roadmap/`：`.career-diag-tier` = 3（15 题），`.career-playbook-steps` = 6，5 条路线均含 7 阶段。
- `/careers/data-engineer/matrix/`：`.career-matrix tbody tr:not(.matrix-group)` = 41。
- `/careers/data-engineer/outcomes/`：`.career-outcome` = 7，`input[data-stage="career.data"]` = 7；S0 勾选刷新后保持，并在 `/library/` 产生进度链接。
- `/careers/data-engineer/interview/`：`.career-question` = 36，`.katex-display` = 6，`.katex-error` = 0；`#q-D01` 展开后公式渲染正常。
- `/careers/data-engineer/frontier/`：`.career-frontier-card` = 10。
- `/careers/data-engineer/evolution/`：`.career-evolution > li` = 6。
- `/careers/data-engineer/sources/`：`.source-list li` ≥ 10；岗位样本表 27 条 A 级；3 个新增单元说明与真实局限渲染。
- `/paths/data/`：显示“完整职业指南”链接；6 个核心阶段与进阶/前沿分组；先修闭包重算后拓扑顺序有效。
- 3 个新增知识单元页：`/learn/core/pretrain/sources/provenance/`、`/learn/core/posttrain/sft/annotation/`、`/learn/systems/train/data/corpus-infra/` 均构建并进入目录/搜索；对应主题页显示 5 个单元。

## 4. 修复记录

| 问题 | 发现 | 修复 |
| --- | --- | --- |
| 初版职业数据校验错误 | `career-data-report --strict` 报 21 个错误：S2–S6 部分成果类别仅 1 条，且 `DT-C26` 未被工作流/剧本/前沿引用 | 为 S2–S6 补齐每类 ≥2 条成果；将 `DT-C26` 纳入 WF6 能力链；重跑 errors 0 / warnings 0 |
| 路径覆盖不足 | 原 `data` 路径仅 4 阶段、8 面试重点，职业主题未全部覆盖 | 升级为 6 核心阶段 + 3 进阶组 + 1 前沿组 + 16 面试重点；重算先修闭包，覆盖 46/46 主题 |
| 3 个新增单元缺代码块 | 首次严格理论检查：`core.pretrain.sources.provenance` 报 `no pseudocode/code block`；`sys.train.data.corpus-infra` 同报 | 为 provenance 增加 YAML manifest 示例，为 corpus-infra 增加幂等分区回填伪代码；重跑两领域严格检查 0 problems |
| 新增单元未挂接来源 | 新增 29 条来源尚无主题/单元引用，会触发 “source never referenced” 警告 | 将 29 条来源分别挂接到 core/systems 相关主题与 3 个新单元 JSON `sources`；`validateKnowledge` 0/0 |
| 共享单元数级联 | 3 个新单元被既有指南共享主题引用，Agent 应用指南单元数从 397 变为 398 | 更新 `tests/career-agent.test.mjs` 断言为 398；数据指南断言为 206 |
| 指南 hub 卡片数 | 新增第五份指南后，4 个既有职业测试仍断言 `.career-role-card` = 4 | 四处职业测试与浏览器测试更新为 5；浏览器测试新增完整数据指南流程 |
| 四级资历文案长度 | `tests/career-data.test.mjs` 报 `L1 autonomy` 过短（19 < 20 字符） | 扩写 L1 自主性描述为更完整的“需要在明确指导下执行，按清单完成并在遇到异常或不确定时主动上报”，重跑通过 |
| 前沿证据拼写 | `data-frontier.json` RF4 claim 中 “ByondWeb” 拼写错误 | 修正为 “BeyondWeb” |
| 设计快照滞后 | `npm test` 首步 `sync-design --check` 报 `docs/design/10-knowledge-system.md` 过期 | 运行 `npm run docs:sync` 更新快照，检查通过 |

## 5. 部署验收（87 端口）

- 部署时间：2026-12-26；旧站备份到 `output/lan/previous-1798283630`；新站从 `dist/` 复制到 `output/lan/public`（`chmod -R a+rX`）；运行进程 `python3 -I output/lan/server.py`（`nobody`），PID 写入 `output/lan/server.pid`（1245）。
- HTTP 200 抽查（18 个 URL）：`/`、`/careers/`、`/careers/data-engineer/` 及 10 个章节页（`competency`、`knowledge-tree`、`evolution`、`prerequisites`、`roadmap`、`matrix`、`outcomes`、`interview`、`frontier`、`sources`）、`/paths/data/`、3 个新增知识单元页（`/learn/core/pretrain/sources/provenance/`、`/learn/core/posttrain/sft/annotation/`、`/learn/systems/train/data/corpus-infra/`）、`/catalog.json` 均返回 200。
- `catalog.json` 共 89 个条目，包含 11 个 `career.data*` 条目（概览 `career.data` + 10 个章节）与 `path.data` 1 个。
- 不存在的路径 `/not-a-real-page/` 返回自定义 404（HTTP 404），无目录列表。

## 6. 残余验证边界

- 自动测试与 axe 不替代外部专家对能力模型、面试答案与新增单元的事实/论证质量人工审阅。
- 未做跨浏览器（Firefox/Safari）实机测试；仅 Chromium 桌面与 320px 视口。
- 未对 2025–2026 预印本/产品文档/法规模板做独立外部复现或法律审阅；证据等级与不确定性已在 sources 页、research-log 与各单元中标注。
- 3 个新增单元为理论/分析内容，无实验代码或可运行 demo（符合岗位指南范围）；其算例参数为教学示意，需在具体组织数据与管线上实测校准。
- 招聘样本集中于美国头部模型厂商与 AI 数据公司（Anthropic、OpenAI、Cohere、Scale AI、Surge AI、Snorkel AI、DatologyAI、Mercor、Cognition、Decagon），不代表中国/欧洲全行业门槛。
