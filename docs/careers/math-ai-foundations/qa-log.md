# 数学与 AI 基础理论研究员职业指南 · QA 与验收日志

- 日期：2026-12-27
- 环境：Node v24.22.0；Astro 7 / Starlight；Chromium `chromium-1148`；站点构建 1,605 页。
- 结论：全部校验、构建、Node 测试与浏览器检查通过；无阻断性缺口。

## 1. 知识/理论校验

| 命令 | 结果 |
| --- | --- |
| `node scripts/theory-report.mjs --domain foundations --strict --write-coverage` | expected 210 / present 210；5 branches；**37 topics / 167 units**；totalChars 3,668,851；**issues 0** |
| `node scripts/knowledge-report.mjs` | 6 domains / 25 branches / **234 topics / 1,076 units / 4,928 keypoints / 1,735 sources / 17 paths**；coverage 100%；**errors 0 / warnings 0**；reachable 232/234 |
| `node scripts/recompute-path-prereqs.mjs` | 重算 17 条路径先修闭包；`foundations` 覆盖职业主题 47/47 |
| `node scripts/career-mathai-report.mjs --strict` | 48 caps / 47 topics / 220 units / 36 questions / 5 roadmaps / 10 frontier；**errors 0 / warnings 0** |
| `node scripts/career-mathai-coverage.mjs` | 生成 `docs/careers/math-ai-foundations/coverage.md`（140 行） |
| `node scripts/sync-design.mjs --check` | OK（`docs/design/10-knowledge-system.md` 与数据一致） |

## 2. 类型与构建

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 315 files：**0 errors / 0 warnings**（49 hints 为原有未使用变量提示） |
| `npm run build` | **1605 pages**，含 11 个 `/careers/math-ai-foundations/*` 页面、`/paths/foundations/`、`/storylines/foundations/{math,ml,dl}/`、Pagefind 完成；耗时约 1m35s–4m22s |
| 链接/锚点（`tests/catalog.test.mjs`） | 所有内部 href、资源、fragment（含新主题/单元、`source:` 外部链接、resource source 锚点）解析通过 |

## 3. 自动测试

| 命令 | 结果 |
| --- | --- |
| `npm test` | **150 tests / 150 pass / 0 fail**；包含 `tests/career-mathai.test.mjs` 8 项、catalog 全局链接、Pagefind 中文搜索、搜索意图、foundations 37 主题/167 单元渲染、知识校验、17 条路径校验 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | **browser checks passed**（桌面 + 320px；axe wcag2a/2aa/21a/21aa/22aa 无违规；无 pageerror/4xx） |

`tests/career-mathai.test.mjs` 覆盖：
- 数据一致性：8 领域/16 模块/48 能力（26 must / 19 focus / 3 advanced / 0 elective）、47 主题/220 单元、97 依赖边（57 硬/40 软）、8 阶段、5 路线、15 诊断、6 剧本、36 题（6×6，14 显式公式，6 D 类手算）、32 条 A 级证据、6 演进阶段、4 主线、10 前沿。
- 每项能力：≥2 主题、目标/检验/失败、阶段、≥1 面试题、题号有效。
- 页面渲染：h1 唯一、11 章节导航、7 边界卡、8 流程、48 能力卡、8 领域卡、4 资历卡、8 知识树域、先修 SVG、36 题、14 display 公式、48 矩阵行、6 剧本、3 诊断 tier、8 成果、10 前沿、6 演进、16 张 hub 卡、`/paths/foundations/` 完整指南提示、无 `undefined`/`[object Object]`/`.katex-error`。
- 浏览器：收藏 `career.mathai`、进度 `data-stage="career.mathai"` 持久化与 `/library/` 展示、D01 展开显示公式、搜索“数学与 AI 基础理论研究员”命中职业指南、`/paths/foundations/` 提示、320px 无横向溢出（`overflowMathaiCareer <= 1`）与 axe 检查。

## 4. 过程中发现并修复的问题

1. **JSON LaTeX 控制字符**：部分由普通 Python 字符串生成的内容把 `\frac/\approx/\bar/\alpha/\top/\to/\tau` 变成 `\x0c/\x07/\x08/\t` 控制字符，导致 interview 页 6 个 KaTeX 错误（`.katex-error` 6）。修复后 `.katex-error` 0，`.katex-display` 14。
2. **`source/` 链接误写**：`proof.md` 中一个 source 链接写成 `source/no-free-checker-2026`，未被 rehype 插件转换，导致内部链接测试失败；改为 `source:` 后通过。
3. **`autoformalization.md` 公式括号不平衡**：`P(\text{证明成功}|正确形式化})` 的 `}` 导致 KaTeX 错误；修正为 `P(\text{证明成功}\mid\text{正确形式化})` 并通过全部单元 `.katex-error = 0` 检查。
4. **搜索意图**：`数学与 AI 基础理论研究员` 原优先命中 `career.mathai` 而非 `path.foundations`；将 `foundations` 路径 title 对齐为“数学与 AI 基础理论研究员”并加入别名后，`rank()` 首结果命中路径，`tests/queries.json` 通过。
5. **依赖图/阶段顺序**：初版能力图有 `C20→C23` 与 `C23→C20` 形成环、以及 `C43/C44 (S7)→C36/C35 (S5)` 逆阶段边；删除重复反向边并把实验/审计前置边改为 `C35→C44`、`C36→C44`、`C36→C43`，依赖图无环且全部阶段前向。
6. **能力未被流程/剧本/前沿使用**：C04/C05/C10/C11/C16/C21/C22/C27 初版未出现在工作流/剧本/前沿，已加入对应前沿专题能力列表，0 warnings。
7. **无障碍 target-size**：interview 页 `details > summary` 高度 23px 触发 axe target-size（`#q-P06`）；增加 `line-height:1.5; padding-block:0.35rem` 后浏览器测试通过。
8. **引用边界修正**：`no-free-checker-2026` 实际为机器人策略验证器综述（非“AI 数学检查器”），仅在验证器/安全监控语境引用；形式化/AI4Math 论证改用 `lean-*`、`leandojo-v2-2026`、`ai-for-mathematics-2026`、`crisis-ai-generated-mathematics-2026` 等来源。

## 5. 部署抽查

本次未执行 87 端口部署抽查（任务未要求）；已完成本地生产构建 `dist/` 与 `astro preview` 浏览器验收。如需上线，沿用仓库既有的 `output/lan/public` 发布流程即可。
