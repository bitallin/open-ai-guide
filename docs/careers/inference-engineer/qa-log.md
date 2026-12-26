# 推理优化工程师职业指南 · 验收记录（QA Log）

- 验收日期：2026-12-26
- 验收对象：`docs/careers/inference-engineer/`、`src/data/careers/inference-*`、`src/lib/careers-inference.ts`、`src/pages/careers/inference-engineer/`、`inference` 岗位路径与 2 个新增系统知识单元。
- 结论：**全部自动门禁通过，无未解决失败项**。可复现命令与输出摘要见下表。

## 1. 数据与覆盖验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run career:inference:check` | 通过（exit 0） | `capabilities=55 topics=43 units=196 questions=36 roadmaps=5 frontier=10 errors=0 warnings=0` |
| `node scripts/career-inference-report.mjs --strict --write` | 通过（exit 0） | 写入 `output/career-inference-report.json`；`valid=true`，`errors=[]`，`warnings=[]`；8 领域 / 21 模块 / 55 能力 / 43 主题 / 196 单元 / 36 题 / 5 路线 / 10 前沿；依赖边 130（硬 64 / 软 66）；路径对齐 43/43；来源 321（近五年 232） |
| `node scripts/career-inference-coverage.mjs` | 通过（exit 0） | 生成 `docs/careers/inference-engineer/coverage.md`（脚本报告 142 行，含逐能力 55 行、逐主题 43 行、阶段成果、路线/面试/前沿与路径一致性） |
| `npm run career:check` | 通过（exit 0） | 全部 11 份职业指南均 `errors=0 warnings=0`；推理优化：55 能力 / 43 主题 / 196 单元 / 36 题 / 5 路线 / 10 前沿 |

数据完整性检查覆盖：四级资历（L1–L4）与 0–4 评级单调、重要度约束（必学 L2≥2、重点 L3≥2、进阶/选修 L4≥2）、8 领域 → 21 模块 → 55 能力（`IOE-C01`–`IOE-C55`）、每项能力 ≥3 个已发布主题/目标/检验任务/常见失败/阶段/面试题（最少 3 主题、13 单元）、130 条依赖无环且满足阶段顺序、5 条路线覆盖 7 个阶段、15 题起点诊断（A 5 / B 6 / C 4）、5 条路由规则、6 个综合剧本、五类成果（每阶段每类 ≥2 条）与门禁、10 个前沿专题、6 阶段演进、`F01,F03,F05,P02,P05,D01–D06,SD02` 共 12 题含公式（6 道 D 类全部含公式与手算）、36 题全部被至少 1 项能力引用、所有主题/来源/题号/阶段引用有效。

## 2. 知识库与内容质量验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | 通过（exit 0） | `expected 179 / present 179`，`topics 31/31`，`units 144/144`，`issues 0`，`totalChars 2,222,655`；重写 `docs/systems-theory/coverage.md` |
| `node scripts/systems-audit.mjs --write` | 通过（exit 0） | `issues 0`、`warnings 0`；144 个单元非空白字符长度 min 8,788 / median 13,712 / max 24,745（高于 >6,000 门禁） |
| `npm test` 内知识校验 | 通过 | 全站 `validateKnowledge` errors 0 / warnings 0；主题、先修、路线、来源、路径、唯一知识归属与 legacy 重定向全部通过 |

新增知识单元核验：

1. `sys.inf.serving.attribution` — 《推理性能归因、优化实验与回归闭环》（`src/content/handbook/systems/inf/serving/attribution.md`），`sys.inf.serving` 第 6 单元（主题 5 → 6 单元）。
2. `sys.inf.spec.serving` — 《投机解码的生产集成、自适应与收益边界》（`src/content/handbook/systems/inf/spec/serving.md`），`sys.inf.spec` 第 6 单元（主题 5 → 6 单元）。

两者均含机制推导、公式、手算示例、伪代码块、`source:` 来源链接、失效边界与自测；已登记到 `src/data/knowledge/domains/systems.json`，并在 `src/content/handbook/systems/inf/serving.md`、`src/content/handbook/systems/inf/spec.md` 的单元表、六单元 SVG 图、阅读路线与阅读清单中可发现；`systems-audit` 无孤立单元或无链接主题告警。

## 3. 工程、页面与链接验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run docs:sync -- --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 已同步（包含新增 2 个单元与当前 1,036 单元目录） |
| `npm run check` | 通过（exit 0） | Astro/TypeScript 检查 240 个文件：0 errors、0 warnings、39 hints；推理优化 11 页面无类型或模板错误 |
| `npm run build` | 通过（exit 0） | 静态构建成功，**1,504 页**（构建耗时 1m30s）；11 个 `/careers/inference-engineer/*` 页面、`/careers/` 十一指南入口、`/paths/inference/`、`catalog.json`、Pagefind 索引与 2 个新单元页生成 |
| `npm test` | 通过（exit 0） | **110 tests / 110 pass / 0 fail**；含推理优化专用 8 项测试，以及全站内部链接、锚点、catalog、搜索命中、知识树、故事线、路径覆盖、理论手册与 legacy 重定向 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | 通过（exit 0） | `browser checks passed` |

### 首轮失败与修复记录

- **能力模型自检**：首轮生成 52 项能力，补齐 `IOE-C40/C41`（推理/Agent 与多模态负载）与 `IOE-C48`（弹性扩缩）后达到 55；无效主题 `fnd.math.optimization` 改为 `fnd.math.calculus`；删除跨阶段倒置边 `C44 → C39` 并补全前向边后得到 130 条（64 硬/66 软）；修正 `C45` 评级以满足必学 L2≥2；为 4 项未在流程/剧本/前沿出现的能力补上使用位置，并补齐 `F04` 的能力引用。
- **面试公式与路径覆盖**：公式题由 11 增至 12（为 `P05` 增加显存/有效位宽公式）；`inference` 路径原仅 4 阶段 23 主题，升级为 6 核心阶段后 43/43 主题被路径或先修闭包覆盖。
- **共享单元计数回归**：新增 2 个系统单元位于 `sys.inf.serving` 与 `sys.inf.spec`，使引用这些主题的其他指南总单元数增加，首轮 `npm test` 6 项失败；同步更新 `career-agent` 401→402、`career-aiinfra` 241→243、`career-harness` 292→293、`career-infra` 204→205、`career-multimodal` 450→452、`career-rl` 413→415，并更新全站 hub 卡片断言 10→11。
- **推理专用测试**：最初沿用数值 ID 顺序断言 `C*` 依赖，但存在 3 条同阶段且编号不递增的合法边（`C34→C32`、`C41→C40`、`C42→C41` 语义为阶段顺序）；改为按学习阶段序校验并增加自环检查后 8 项全通过。
- **浏览器窄屏溢出**：320px 下面试页横向溢出 179px，定位为答案段落中未渲染的行内 TeX 长 token。为推理面试页增加行内 KaTeX 渲染（`displayMode: false`，`set:html` 前转义 HTML）、`.career-inline-math` 独立横向滚动容器与答题区 `overflow-wrap: anywhere`；同时修复 4 处 JSON 转义控制字符（`\rho`/`\times`/`\alpha`）与 D05/D06 两处货币 `$` 写法。重建后窄屏溢出 0，`.katex-error` 为 0。
- **测试代码笔误**：浏览器脚本中 `locator(...).text()` 并非 Playwright API，改为 `innerText()` 后通过。

## 4. 浏览器、交互与无障碍验收

`tests/browser.mjs` 在 Chromium 桌面视口与 320px 窄屏下通过，覆盖推理优化：

- 岗位全景：11 个章节导航、当前页高亮、7 个边界卡、8 步工作流、收藏按钮 `career.inference` 写入。
- 能力模型：55 张能力卡、4 个资历卡、8 个领域卡；知识树：8 个领域；先修图：专用 SVG 1 张。
- 面试体系：36 题；公式渲染 0 个 `.katex-error`；展开 `D01` 显示 KaTeX 公式块；行内公式在 320px 内不撑破页面。
- 学习成果：7 个阶段成果；勾选 `S0` 后刷新仍保留；`/library/` 进度中出现指向 `/careers/inference-engineer/` 的条目。
- 能力矩阵：55 行能力；路线：6 个综合剧本、3 个诊断层级；前沿：10 张卡片；演进：6 个阶段；来源：来源列表可渲染；`/paths/inference/` 显示“完整职业指南”。
- `/careers/` 十一指南入口显示 11 张角色卡；搜索“推理优化工程师”并筛选“职业指南”可命中 `/careers/inference-engineer/`。
- 所有推理优化页面执行 axe-core WCAG 2 A/AA + 2.1 A/AA + 2.2 AA 审计，0 violations；无页面脚本错误与 ≥400 响应。
- 320px 窄屏面试页横向溢出 `scrollWidth - innerWidth = 0`（门禁 ≤ 1），并通过 axe。
- 截图证据（`output/playwright/`）：`career-inference-overview.png`、`career-inference-competency.png`、`career-inference-prerequisites.png`、`career-inference-interview.png`、`career-inference-frontier.png`、`narrow-inference-career.png`。

## 5. 人工内容审查

- 岗位页只回答“为什么学、学习顺序、深度边界、如何验收、如何组合”，不复制知识正文；主题链接指向全站唯一主题页。
- 能力—知识—面试闭环：43/43 职业主题已发布且在 `inference` 路径或先修闭包中；每项能力至少 1 道面试题，36 题全部被至少 1 项能力引用。
- 调研证据分层：30 条 A 级企业官方岗位原文用于职责与边界；官方技术报告、论文/预印本用于机制与趋势，并在 `research-log.md` 标注行业通用条件 vs 公司/岗位特定条件及样本局限。
- 范围约束：未新增工程实战、可运行项目或 Demo；面试题以分析、定量推导、系统设计、故障诊断与方案判断为主。
- 页面对比：`/careers/index.astro`、`/paths/inference/`、catalog 与搜索默认推荐均指向新指南；无残留的旧岗位（AI Infra / AIC / `aiinfraOwns`）文本。

## 6. 复现方式

```bash
npm run career:inference:check
node scripts/career-inference-report.mjs --strict --write
node scripts/career-inference-coverage.mjs
node scripts/theory-report.mjs --domain systems --strict --write-coverage
node scripts/systems-audit.mjs --write
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

说明：`accounting` 输出中的 `problemsByKind` 是检查对象计数（1 domain / 3 branches / 31 topics / 144 units），问题数以 `issues: 0` 为准；`systems-audit` 的单元长度与 `theory-report` 的 `totalChars` 随正文修订变化，本次数值见上表。
