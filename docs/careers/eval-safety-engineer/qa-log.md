# AI 评估与安全工程师职业指南 · 验收记录（QA Log）

- 验收日期：2026-12-27（岗位证据调研日期 2026-12-26；国内岗位补充复核 2026-12-27）
- 验收对象：`docs/careers/eval-safety-engineer/`、`src/data/careers/eval-safety-*`、`src/lib/careers-evalsafety.ts`、`src/pages/careers/eval-safety-engineer/`、`eval-safety` 岗位路径与 6 个新增 eval 知识单元。
- 结论：**全部自动门禁通过，无未解决失败项**。可复现命令与输出摘要见下表。

## 1. 数据与覆盖验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run career:evalsafety:check` | 通过（exit 0） | `capabilities=55 topics=64 units=296 questions=36 roadmaps=5 frontier=10 errors=0 warnings=0` |
| `node scripts/career-evalsafety-report.mjs --strict --write` | 通过（exit 0） | 写入 `output/career-evalsafety-report.json`；`valid=true`，`errors=[]`，`warnings=[]`；8 领域 / 18 模块 / 55 能力 / 64 主题 / 296 单元 / 36 题 / 5 路线 / 10 前沿；依赖边 89（硬 56 / 软 33）；路径对齐 64/64；来源 490（近五年 323） |
| `node scripts/career-evalsafety-coverage.mjs` | 通过（exit 0） | 生成 `docs/careers/eval-safety-engineer/coverage.md`（逐能力 55 行、逐主题 64 行、阶段成果、路线/面试/前沿与路径一致性；路径 id 修正为 `eval-safety`） |
| `npm run career:check` | 通过（exit 0） | 全部 13 份职业指南均 `errors=0 warnings=0`；评估与安全：55 能力 / 64 主题 / 296 单元 / 36 题 / 5 路线 / 10 前沿 |

数据完整性检查覆盖：四级资历（L1–L4）与 0–4 评级单调、重要度约束（必学 L2≥2、重点 L3≥2、进阶/选修 L4≥2）、8 领域 → 18 模块 → 55 能力（`ESE-C01`–`ESE-C55`）、每项能力 ≥2 个已发布主题/目标/检验任务/常见失败/阶段/面试题、89 条依赖无环且满足阶段顺序、5 条路线覆盖 8 个阶段、15 题起点诊断（A 5 / B 5 / C 5）、5 条路由规则、6 个综合剧本（PB1–PB6）、五类成果与门禁、10 个前沿专题、6 阶段演进、12 题含公式（`F02,F03,F04,P02,P03,P05,D01–D06`；6 道 D 类全部含公式与手算）、36 题全部被至少 1 项能力引用、所有主题/来源/题号/阶段引用有效。

## 2. 知识库与内容质量验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 通过（exit 0） | `expected 201 / present 201`，`topics 34/34`，`units 163/163`，`issues 0`；非空白字符 min 7,874 / median 14,610 / max 30,989；重写 `docs/eval-theory/coverage.md` |
| `node scripts/eval-audit.mjs --write` | 通过（exit 0） | `issues 0`、`warnings 0`；163 个单元均满足结构门禁（≥6000 非空白字符、≥1200 汉字、≥5 公式、≥2 表格、≥1 代码块、≥2 内部链接、≥2 来源、九类标题与证据类型标记） |
| `node scripts/knowledge-report.mjs` | 通过（exit 0） | 6 领域 / 25 方向 / 228 主题 / 1,048 单元 / 1,666 来源；errors 0 / warnings 0；路径 17 条；coverage 100%；reachable 227 |
| `npm test` 内知识校验 | 通过 | 全站 `validateKnowledge` errors 0 / warnings 0；主题、先修、路线、来源、路径、唯一知识归属与 legacy 重定向全部通过 |

新增知识单元核验：

1. `ev.eval.theory.psychometrics` — 心理测量、项目反应理论与题目分析。
2. `ev.eval.judge.aggregation` — 多裁判聚合、判定方差与噪声底。
3. `ev.eval.dynamic.continuous` — 连续基准、时间切分与基准完整性。
4. `ev.eval.safety.agentic` — 多轮、Agentic 与自适应红队评估。
5. `ev.safe.defense.case` — 安全案例、Assurance 论证与前沿安全框架。
6. `ev.safe.agent.cua` — 计算机使用 Agent 的安全评估与权限控制。

六者均含机制推导、公式、手算示例、代码块、`source:` 来源链接、失效边界与自测；已登记到 `src/data/knowledge/domains/eval.json`，并在对应 6 个主题页（`theory.md`、`judge.md`、`dynamic.md`、`safety.md`、`defense.md`、`agent.md`）的单元表、阅读路线与阅读清单中可发现；`eval-audit` 无孤立单元或无链接主题告警。

## 3. 工程、页面与链接验收

| 命令 | 结果 | 证据摘要 |
| --- | --- | --- |
| `npm run docs:sync -- --check` | 通过（exit 0） | `docs/design/10-knowledge-system.md` 已同步（1,048 单元目录） |
| `npm run check` | 通过（exit 0） | Astro/TypeScript 检查 270 个文件：0 errors、0 warnings、43 hints；评估与安全 11 页面无类型或模板错误 |
| `npm run build` | 通过（exit 0） | 静态构建成功，**1,538 页**；11 个 `/careers/eval-safety-engineer/*` 页面、`/careers/` 十三指南入口、`/paths/eval-safety/`、`catalog.json`、Pagefind 索引与 6 个新单元页生成 |
| `npm test` | 通过（exit 0） | **126 tests / 126 pass / 0 fail**；含评估与安全专用 8 项测试，以及全站内部链接、锚点、catalog、搜索命中、知识树、故事线、路径覆盖、理论手册与 legacy 重定向 |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | 通过（exit 0） | `browser checks passed`；覆盖 13 张指南卡、评估与安全 11 章节导航、7 边界卡、8 步流程、55 能力卡、8 领域、SVG 先修图、36 题/公式展开（含 D02）、8 阶段成果、55 行矩阵、6 剧本、10 前沿、6 演进、收藏/进度持久化、搜索“AI 评估与安全工程师”、320px 无横向溢出与 axe 可访问性；并修复 careers hub ref-links `target-size` |

### 首轮失败与修复记录

- **推导公式转义损坏**：面试 JSON 的 D02–D06 公式由普通 Python 字符串写入，`\frac`、`\kappa`、`\left` 等被解释为控制字符，构建后产生 5 个 `.katex-error`；改用 raw 字符串/正确 LaTeX 转义后重建，面试页 36 题、92 个行内公式、12 个显示公式（D01–D06 各 1 个）且 0 个 KaTeX 错误。
- **路径阶段约束**：初版 `eval-safety` 把 `core.posttrain.rlhf` / `core.posttrain.theory` 放在 `defense-control-privacy`、把 `agt.multi.emergence` 放在 `agent-security-governance`，触发硬先修顺序与前沿重复告警；调整为先修闭包/移除重复后重算 `recompute-path-prereqs.mjs`，knowledge-report 0/0 且 build 通过。
- **能力使用告警**：C09、C16、C19、C40、C51 未出现在工作流/剧本/前沿，产生 5 条 warning；补入 W2/W3/W4/W8 后校验 0/0。
- **无效引用**：能力模型/面试题目中曾出现 `ev.eval.human.practice`（单元误作主题）、若干无效来源 ID（F04/D02/D04）与漏映射主题；逐项修正后主题/来源 ID 全部有效，模型 64 个主题全覆盖。
- **覆盖脚本残留**：`career-evalsafety-coverage.mjs` 克隆自 RAG 脚本时路径 id 硬编码为 `rag`，已将生成行改为 `${path.id}` 并重生成 `coverage.md`（`eval-safety`）。
- **共享单元计数回归**：新增 6 个 eval 单元使引用相关主题的其他指南总单元数增加，同步测试断言：agent 408→414、aiinfra 243→244、data 211→215、harness 293→297、infra 205→207、multimodal 453→457、posttrain 374→379、rag 280→284、researcher 496→501、rl 415→420；并更新全部指南测试与浏览器脚本的 hub 卡片断言 12→13。
- **浏览器目标尺寸无障碍**：首次浏览器验收在 `/careers/` 因既有 `storylines/eval/res/` 链接（22.1px 高）在新增卡片后换行位置改变而触发 axe `target-size`；首页容器类名为 `.career-index`，为 `.career-index .ref-links` 增加换行/gap，并给链接设置 `inline-flex` + `min-height: 24px` 后重建，复测通过。
- **构建/测试并发干扰**：一次 `npm test` 与 `npm run build` 并发执行导致 dist 被重写，出现链接/手册/legacy 重定向临时失败；改为构建完成后再运行全量测试与浏览器验收，稳定复测通过。

## 4. 调研补充

- 2026-12-27 通过腾讯招聘官方 API 抽查 8 条国内评估/安全/红队岗位（MaaS 模型评测、AI 智能体评测、AI 评测负责人、微信安全大模型安全工程师、Agent 安全专家、混元 Agent Red Team 方向、腾讯云 AI Infra 评测、微信小程序智能体评测），逐条读取职责/要求并记录在 `research-log.md` 的“国内领先企业补充观察”一节；保持 30 条 A 级核心证据口径不变，明确标注补充观察不计入核心样本、不外推为行业门槛。

## 5. 部署验收（87 端口）

- 部署时间：2026-12-27；旧站备份到 `output/lan/previous-1798362221`；新站从 `dist/` 复制到 `output/lan/public`（`chmod -R a+rX`）；运行进程 `python3 -I output/lan/server.py`（`nobody`），PID 写入 `output/lan/server.pid`（54852）。
- HTTP 200 抽查（21 个 URL）：`/`、`/careers/`、`/careers/eval-safety-engineer/` 及 10 个章节页（`competency`、`knowledge-tree`、`evolution`、`prerequisites`、`roadmap`、`matrix`、`outcomes`、`interview`、`frontier`、`sources`）、`/paths/eval-safety/`、6 个新增知识单元页（`/learn/eval/eval/theory/psychometrics/`、`/learn/eval/eval/judge/aggregation/`、`/learn/eval/eval/dynamic/continuous/`、`/learn/eval/eval/safety/agentic/`、`/learn/eval/safe/defense/case/`、`/learn/eval/safe/agent/cua/`）、`/catalog.json` 均返回 200。
- `catalog.json` 共 177 个条目，包含 11 个 `career.eval-safety*` 条目（概览 `career.eval-safety` + 10 个章节）与 `path.eval-safety` 1 个；面试页抽查无 `katex-error`。
- 不存在的路径 `/not-a-real-page/` 返回自定义 404（HTTP 404），无目录列表。
