# RAG 与搜索算法工程师职业指南 · 验收记录（QA Log）

- 验收日期：2026-12-26
- 验收对象：`docs/careers/rag-search-engineer/`、`src/data/careers/rag-*`、`src/lib/careers-rag.ts`、`src/pages/careers/rag-search-engineer/`、`rag-search` 岗位路径与 6 个新增 apps 知识单元。
- 结论：**全部自动门禁通过，无未解决失败项**。可复现命令与输出摘要见下表。

## 1. 数据与覆盖验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run career:rag:check` | 通过（exit 0） | `capabilities=55 topics=61 units=280 questions=36 roadmaps=5 frontier=10 errors=0 warnings=0` |
| `node scripts/career-rag-report.mjs --strict --write` | 通过（exit 0） | 写入 `output/career-rag-report.json`；`valid=true`，`errors=[]`，`warnings=[]`；8 领域 / 21 模块 / 55 能力 / 61 主题 / 280 单元 / 36 题 / 5 路线 / 10 前沿；依赖边 136（硬 67 / 软 69）；路径对齐 61/61；来源 444（近五年 288） |
| `node scripts/career-rag-coverage.mjs` | 通过（exit 0） | 生成 `docs/careers/rag-search-engineer/coverage.md`（逐能力 55 行、逐主题 61 行、阶段成果、路线/面试/前沿与路径一致性） |
| `npm run career:check` | 通过（exit 0） | 全部 12 份职业指南均 `errors=0 warnings=0`；RAG 与搜索：55 能力 / 61 主题 / 280 单元 / 36 题 / 5 路线 / 10 前沿 |

数据完整性检查覆盖：四级资历（L1–L4）与 0–4 评级单调、重要度约束（必学 L2≥2、重点 L3≥2、进阶/选修 L4≥2）、8 领域 → 21 模块 → 55 能力（`RSC-C01`–`RSC-C55`）、每项能力 ≥2 个已发布主题/目标/检验任务/常见失败/阶段/面试题、136 条依赖无环且满足阶段顺序、5 条路线覆盖 8 个阶段、15 题起点诊断（A 5 / B 5 / C 5）、5 条路由规则、6 个综合剧本（PB1–PB6）、五类成果与门禁、10 个前沿专题、6 阶段演进、12 题含公式（`F03,F05,F06,P02,P06,D01–D06,SD02`；6 道 D 类全部含公式与手算）、36 题全部被至少 1 项能力引用、所有主题/来源/题号/阶段引用有效。

## 2. 知识库与内容质量验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `node scripts/theory-report.mjs --domain apps --strict --write-coverage` | 通过（exit 0） | `expected 149 / present 149`，`topics 26/26`，`units 119/119`，`issues 0`，非空白字符 min 6,233 / median 11,513 / max 24,285；重写 `docs/apps-theory/coverage.md` |
| `node scripts/apps-audit.mjs` | 通过（exit 0） | `issues 0`、`warnings 0`；119 个单元均满足结构门禁（≥6000 非空白字符、≥1200 汉字、≥5 公式、≥2 表格、≥1 代码块、≥2 内部链接、≥2 来源、九类标题与证据类型标记） |
| `npm test` 内知识校验 | 通过 | 全站 `validateKnowledge` errors 0 / warnings 0；主题、先修、路线、来源、路径、唯一知识归属与 legacy 重定向全部通过 |

新增知识单元核验：

1. `app.rag.dense.sparse` — 学习型稀疏与多向量表示（SPLADE/ColBERT）。
2. `app.rag.hybrid.planner` — 搜索 Planner、约束解码与多路改写。
3. `app.rag.rerank.bias` — 位置偏差、点击模型与无偏排序。
4. `app.rag.eval.online` — 在线搜索评估（A/B、Interleaving、switchback）。
5. `app.rag.production.cluster` — 分布式搜索索引/查询服务与容量。
6. `app.rag.arch.generative` — 生成式检索/排序、语义 ID 与校准。

六者均含机制推导、公式、手算示例、代码块、`source:` 来源链接、失效边界与自测；已登记到 `src/data/knowledge/domains/apps.json`，并在对应 6 个主题页（`dense.md`、`hybrid.md`、`rerank.md`、`eval.md`、`production.md`、`arch.md`）的单元表、阅读路线与阅读清单中可发现；`apps-audit` 无孤立单元或无链接主题告警。

## 3. 工程、页面与链接验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run docs:sync -- --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 已同步（1,042 单元目录） |
| `npm run check` | 通过（exit 0） | Astro/TypeScript 检查 255 个文件：0 errors、0 warnings、41 hints；RAG 与搜索 11 页面无类型或模板错误 |
| `npm run build` | 通过（exit 0） | 静态构建成功，**1,521 页**；11 个 `/careers/rag-search-engineer/*` 页面、`/careers/` 十二指南入口、`/paths/rag-search/`、`catalog.json`、Pagefind 索引与 6 个新单元页生成 |
| `npm test` | 通过（exit 0） | **118 tests / 118 pass / 0 fail**；含 RAG 与搜索专用 8 项测试，以及全站内部链接、锚点、catalog、搜索命中、知识树、故事线、路径覆盖、理论手册与 legacy 重定向 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | 通过（exit 0） | `browser checks passed`；覆盖 12 张指南卡、RAG 章节导航、55 能力卡、8 领域、SVG 先修图、36 题/公式展开、8 阶段成果、55 行矩阵、6 剧本、10 前沿、6 演进、收藏/进度持久化、搜索“RAG 与搜索算法工程师”、320px 无横向溢出与 axe 可访问性 |

### 首轮失败与修复记录

- **公式定界符**：RAG 面试 JSON 的 12 个 `formula` 字段带有外层 `$...$`，面试页按原始 TeX 渲染时产出 12 个 `.katex-error`；统一去除外层定界符后重建，测试与浏览器均无 KaTeX 错误。
- **共享单元计数回归**：新增 6 个 apps 单元位于 `app.rag.*` 主题，使引用这些主题的其他指南总单元数增加：同步 `career-agent` 402→408、`career-multimodal` 452→453；并更新全部 12 份指南测试与浏览器脚本的 hub 卡片断言 11→12。
- **章节页推理残留**：克隆自推理优化指南的 7 个页面仍含 KV/prefill/goodput/TCO 等文案；已逐页改写为 RAG/搜索叙事（矩阵自评证据、路线与脚本、学习成果、技术演进、前沿判断五问、面试准备提示、调研证据来源与通用/特定条件），并用 grep 确认无推理专用残留。
- **路径阶段约束**：`validateKnowledge` 限制每条路径最多 6 个核心阶段；`rag-search` 采用 6 个核心阶段（47 主题）+ 2 个进阶组（6 主题）+ 2 个前沿组（3 主题）覆盖全部 61 个职业主题，先修闭包重算后 `errors 0 / warnings 0`。
- **研究日志链接**：修正 `[eRAG](source-2024)` 为 `[eRAG](source:erag-2024)`；`hybrid.md` 补充搜索 Planner 学习目标。
