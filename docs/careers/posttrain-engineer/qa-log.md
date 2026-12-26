# 大模型后训练工程师职业指南 · 验收日志

- 日期：2026-12-26
- 环境：Node.js v24.22.2、npm、Python 3.8、Chromium（Playwright 1148）。
- 结论：以下门禁全部通过；浏览器检查在桌面与 320px 视口执行，无 axe violations。

## 1. 数据与结构校验

| 命令/检查 | 结果 |
| --- | --- |
| `npm run career:posttrain:check` | `errors=0 warnings=0`；49 能力 / 82 主题 / 369 单元映射 / 36 题 / 5 路线 / 10 前沿；路径覆盖 82/82 |
| `node scripts/career-posttrain-report.mjs --strict --write` | 写入 `output/career-posttrain-report.json` |
| `node scripts/career-posttrain-coverage.mjs` | 写入 `docs/careers/posttrain-engineer/coverage.md`（176 行） |
| `npm run career:check` | 六份指南全部 `errors=0 warnings=0`（预训练 35、Agent 应用 36、Harness 40、Infra 40、数据 41、后训练 49 项能力） |
| `node scripts/recompute-path-prereqs.mjs` | 17 条路径先修闭包重算完成；`posttraining` 先修 48 主题、核心 63 主题、进阶 11、前沿 5 |
| `node scripts/knowledge-report.mjs` | `validateKnowledge` errors 0 / warnings 0；6 领域 / 25 方向 / 228 主题 / 1,017 单元 / 1,580 来源；路径 17；覆盖 228/228 |

## 2. 理论内容与知识缺口审计

| 命令 | 结果 |
| --- | --- |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | expected/present 324/324；topics 61/61；units 255/255；issues 0；非空白字符 4,159,540 |
| `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | expected/present 175/175；topics 31/31；units 140/140；issues 0；非空白字符 2,181,674 |
| `node scripts/core-audit.mjs` | issues 0 / warnings 0；最短单元 6,769 非空白字符 |
| `node scripts/systems-audit.mjs` | issues 0 / warnings 0；最短单元 9,645 非空白字符 |
| 新增单元自检 | `core.posttrain.behavior.persona` 9,398 字符/4,950 汉字、6 公式、3 表、1 代码块；`core.posttrain.eval.continual` 10,335/4,848、6 公式、2 表、1 代码块；`sys.train.data.posttrain` 10,960/5,063、≥5 公式、多表、1 代码块；均含 ≥2 内部链接与 ≥2 来源链接 |
| `npm run docs:sync -- --check` | 通过（`docs/design/10-knowledge-system.md` 与知识数据同步） |

## 3. 站点构建与测试

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 165 files：0 errors / 0 warnings（29 hints，沿用既有页面提示） |
| `npm run build` | 成功；1,430 HTML 页；Pagefind 1,430 文件；4m 19s |
| `npm test` | 70/70 通过（0 fail / 0 skipped）；含 `tests/career-posttrain.test.mjs`、全部既有指南测试、knowledge/catalog 全局链接/锚点/搜索 Hit@3 测试（development 40/40 MRR 0.950；regression 30/30 MRR 0.944） |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed` |

### 浏览器验收覆盖（`tests/browser.mjs`）

- `/careers/` 六张指南卡片（`.career-role-card` = 6）。
- `/careers/posttrain-engineer/`：h1=1、章节导航 11、当前页高亮、边界卡 7、工作流 8；收藏 `career.posttrain` 写入本机。
- 能力模型：能力卡 49、资历卡 4、领域卡 9；知识树 9 个领域；先修图 SVG 1 个。
- 面试体系：36 题、无 KaTeX error、D01 展开后有公式渲染；6 个 `.katex-display`。
- 学习成果：8 个阶段；勾选 `data-stage="career.posttrain"` S0 后刷新保持；`/library/` 出现进度入口。
- 能力矩阵 49 行；学习路线 6 剧本、3 诊断 tier；前沿 10 卡；演进 6 阶段；证据页来源列表。
- 320px 窄屏无横向溢出；axe 自动审计 0 violations；键盘搜索可定位职业指南（按“职业指南”筛选命中 `/careers/posttrain-engineer/`）。

## 4. 关键文件与页面计数

- 新页面：`src/pages/careers/posttrain-engineer/` 11 个 Astro 文件 + `src/components/CareerPosttrainDomainGraph.astro`。
- 新数据：6 个 JSON 数据文件 + `posttrain-interview/` 7 个 JSON。
- 新库/脚本：`src/lib/careers-posttrain.ts`、`scripts/career-posttrain-report.mjs`、`scripts/career-posttrain-coverage.mjs`、`tests/career-posttrain.test.mjs`。
- 集成修改：`src/lib/career-core.ts`（新增 `posttrainOwns` / `boundaryOwnKey`）、`src/pages/careers/index.astro`、`src/pages/catalog.json.ts`、`src/lib/search.ts`、`src/pages/paths/[slug].astro`、`package.json`、`tests/browser.mjs`、四份既有指南测试的 hub 卡片数断言。
- 知识数据：`core.json` + `systems.json` 新增 3 单元、26 条来源；`paths.json` 升级 `posttraining` 路径 + 重算 17 条路径先修。
- 内容文档：`core/posttrain/behavior.md`、`core/posttrain/eval.md`、`systems/train/data.md` 更新为 5/5/6 单元；3 个新单元页。

## 5. 部署验收（87 端口）

| 项目 | 结果 |
| --- | --- |
| 部署方式 | 停止旧 `output/lan/server.py`；旧 `public` 备份为 `output/lan/previous-1798287962`；复制本次 `dist` 到 `output/lan/public`；以 `python3 -I output/lan/server.py` 重启（pid 19119，端口 87） |
| 关键 URL 抽查 | `/careers/`、`/careers/posttrain-engineer/`、`/careers/posttrain-engineer/sources/`、`/paths/posttraining/`、3 个新单元 URL 均 HTTP 200 |
| 不存在路径 | `/careers/not-a-real-page/` 返回 404 |
| `catalog.json` | entries 100、topics 2875；含 `career.posttrain*` 11 条（概览 + 10 章节）与 `path.posttraining` 1 条 |
| 浏览器/链接 | 由本地构建后 `npm test` 与 `npm run test:browser` 覆盖；部署为同一 `dist` 拷贝 |
