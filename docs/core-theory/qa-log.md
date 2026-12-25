# 「大语言模型核心」领域质量验收记录（QA Log）

验收日期：2026-12-24。范围：`core` 领域 7 个方向、61 个主题、251 个知识单元与领域导论。验收分四级：单元 → 主题 → 方向 → 领域。本记录只记实际检查、发现与修复，不用页面数量、字数或构建成功代替内容质量判断。

## 1. 验收标准与依据

- 内容标准：`docs/design/11-theory-content-standard.md`、`docs/design/13-core-theory.md`、`docs/core-theory/content-brief.md`。
- 结构门：`node scripts/theory-report.mjs --domain core --strict`（动机、定义、推导、手算、比较、局限、前沿、自测、参考九类主题；长度、公式、表格、代码块、站内/来源链接；source ID 存在性；数据 `status` 一致性）。
- 内容审计：`node scripts/core-audit.mjs --write`（2024+ 来源、证据类型、内部链接目标、占位文本、H1、标题公式、跨单元重复段落、长度分布）。
- 站点验证：`npm run check`、`npm run build`、`npm test`、`npm run test:browser`（Playwright 导航/链接/KaTeX/可访问性）。
- 自定义成品审计：对 `dist/learn/core/**/*.html` 与 `dist/learn/core/index.html` 共 321 页检查 H1 数量、`.katex-error`、可见正文中未渲染的 `$`/TeX 命令。

## 2. 结构性/事实性问题与修复记录

1. **知识树缺口补齐**：新增主题 `core.arch.diffusion`（离散扩散、掩码过程与训练目标；训练目标、参数化与似然界；并行解码、重掩码与块扩散；规模化、系统与开放问题），同步纳入 `domains/core.json`、`storylines.json`、`paths.json`、`sources.json` 与方向页；来源新增并核对 `d3pm-2021`、`sedd-2024`、`mdlm-2024`、`llada-2025`、`bd3lm-2025`、`mercury-2025`。
2. **跨域/跨层链接修复**：将不存在的 target 统一替换为真实存在的主题/单元（`ev.eval.basic`→`ev.eval.theory`、`ev.safe.redteam`→`ev.safe.defense`、`sys.train.distributed`→`sys.train.parallel`、`app.agent.security`→`ev.safe.agent`、`app.prompt.engineering`→`app.prompt.basics`；`core.rl.foundations.*` 改为对应 `unit:`；`agt.harness` 改为 `branch:agt.harness`；`story:core.agents`→`story:agt.harness`；`unit:core.reasoning.verifier`→`topic:core.reasoning.verifier`；`topic:core.mm`→`branch:core.mm`）。修复后审计 unresolved link 为 0。
3. **标题与正文一致性**：修复页面与数据标题不一致（`core.token.eval`、`core.pretrain.objective.masked`、`core.rl.policy-opt.variants`、`core.rl.offline.*`、`core.rl.theory.estimator`）；数据中全部 61 个主题、7 个方向与领域导论补齐 `outcomes`/`frontier` 等六维字段，所有主题 `status: published`，`theory-report` 的 `statusMismatch` 为 0。
4. **2024+ 来源与证据标记**：对 27 个旧主题单元与后续新生成单元补齐真实存在于 `sources.json` 的 2024+ 相关来源（如 `rlhf-book-2024`、`inference-optimal-2024`、`rewarding-progress-2024`、`flat-rlvr-2026`、`spo-2024` 等），并修正正文中“不添加 source 链接”等与补充来源矛盾的表述；为缺证据类型标记的前沿节补充预印本/同行评议/技术报告标注。审计 `no 2024+ source link` 与 `no evidence-type marker` 均为 0。
5. **公式与 Markdown 渲染修复**：
   - 4 个文件使用 `\[...\]` 导致 KaTeX 不渲染（`arch/attention/variants.md`、`token/vocab/size.md`、`pretrain/dedup/contamination.md`、`posttrain/eval/methods.md`），统一转换为 `$$...$$` 独立行显示公式。
   - 对全量 `src/content/handbook/core` 规范显示公式定界符：修复多行 `$$` 定界符与内容同行造成的 `Can't use function '$' in math mode`、`\tag works only in display equations`；为无 `aligned` 环境但含 `&` 的多行块补 `\begin{aligned}`；`token/algorithms/wordpiece.md` 中 `\text{##...}` 改为 `\text{\#\#...}`；`mm/vlm/frontier.md` 双重转义反斜杠统一还原；`arch/theory/circuits.md` 缺失 `$` 的 `x_{1:T}` 补全。
   - 修复表格内数学裸管道（如 `\|`、`|y_i|`、`|\mathcal D|`、`|\mathcal A|`），改为 `\lVert`/`\lvert...\rvert`。
   - 修复后成品扫描：321 个核心页面 `katex-error = 0`、`rawMath = 0`、`badH1 = 0`。
6. **重复/占位/转义内容**：解码双重 JSON 转义的 `pretrain/dedup/pipeline.md` 与 `mm/unified/hybrid.md`；重写 `posttrain/eval/methods.md` 的 47 字占位 stub；补齐虚假写入的 `posttrain/reward/overopt.md`；消除 `posttrain/dpo/practice.md` 与 `rlhf/practice.md`、`rl/offline/sequence.md` 与另一页、`mm/embodied/challenges.md` 与 `mm/vlm/challenges.md` 的重复公式/段落；审计占位语与跨单元重复为 0。
7. **数据引用与来源库**：校验 `core.json` 中 `requires`/`related`/`sources`/`frontier.sources` 全部可解析；修正 `offline` 前沿来源拼写与 `core.reasoning.cot.structured` 空来源；补齐 `cs336-2025` 在 `core.posttrain.eval` 单元中的引用以通过来源使用检查；`docs/design/10-knowledge-system.md` 通过 `npm run docs:sync` 同步。
8. **测试环境修复**：全量内容并入后 `tests/catalog.test.mjs` 在 Node 默认 4GB 堆下解析全部 736 个 HTML 时 OOM；在 `package.json` 的 `test` 脚本中加入 `--max-old-space-size=8192` 后 21/21 通过（非降低断言、非跳过测试）。Browser 测试因环境未安装 Playwright 固定版本浏览器，使用本机已有 Chromium 并通过 `CHROMIUM_PATH` 指定后通过。

## 3. 单元/主题审读记录

- 全部 251 个单元通过 `theory-report --strict` 的九类主题/长度/公式/表格/伪代码/链接/来源检查；`core-audit` 输出 251 units、issues 0、warnings 0；长度分布：min 6,769、p10 9,751、median 14,942、p90 20,503、max 27,905 非空白字符。
- 全部 61 个主题页通过主题检查并链接本主题全部单元；7 个方向页通过方向检查并链接全部主题；领域页 `src/content/handbook/core.md` 通过领域检查并链接全部 7 个方向。
- 内容抽读覆盖：对新增/补写的 `core.arch.diffusion`、`core.rl.policy-opt`、`core.rl.credit`、`core.rl.agentic`、`core.rl.theory`、`core.reasoning.rl`、`core.reasoning.tts`、`core.reasoning.verifier`、`core.reasoning.limits`、`core.reasoning.tools`、`core.mm.eval.*`、`core.mm.unified.*`、`core.mm.embodied.*` 以及由本轮主代理补写的 `core.rl.theory.mismatch`、`core.mm.unified.anytoany`、`core.mm.unified.tensions`、`core.mm.embodied.data`、`core.mm.embodied.edge` 做了结构、公式、手算与边界表述抽读；抽读中发现的标题/公式/Markdown/链接类问题已记入第 2 节并修复。
- 独立审读限制：本轮未组织外部领域专家对全部 251 个单元逐段复算与事实核验；已做的是逐页结构/引用/公式渲染/重复审计与高风险新主题抽读。此点作为真实剩余缺口记录在第 5 节与 `final-report.md`。

## 4. 方向级复核

| 方向 | 主题/单元 | 四维检查 | 结果与证据 |
| --- | --- | --- | --- |
| Transformer 与模型架构（core.arch，含新增 diffusion） | 8 / 34 | 知识树、演进、先修、路径、六维 | 全部完成；扩散主题纳入故事线与路径；构建扫描无错误 |
| Tokenization 与表示学习（core.token） | 5 / 21 | 同上 | 全部完成；分词/评估/表示主题链接与来源审计通过 |
| 预训练与数据（core.pretrain） | 13 / 56 | 同上 | 全部完成；报告与数据专题补齐 2024+ 来源 |
| 后训练与对齐（core.posttrain） | 8 / 32 | 同上 | 全部完成；奖励/PEFT/理论单元 2024+ 来源与标题对齐 |
| 强化学习与大模型强化学习（core.rl） | 10 / 40 | 同上 | 全部完成；RL 基础/算法/离/LLM RL/RLVR/策略优化/信用/Agentic/理论均有单元与主题页 |
| 推理能力与 Test-Time Scaling（core.reasoning） | 8 / 32 | 同上 | 全部完成；CoT/搜索/监督/RL/TTS/验证器/边界/工具全覆盖 |
| 多模态与生成模型（core.mm） | 9 / 36 | 同上 | 全部完成；视觉/对齐/VLM/音频/视频/生成/统一/具身/评估全覆盖 |

方向页均通过 `theory-report`（六块结构：知识树、演进、先修、路线、成果、前沿）；方向级可视化与导航由 `npm run test:browser` 覆盖首页、知识地图、方向页、主题页、单元页、路径、故事线、资源与覆盖页。

## 5. 领域级验收与最终命令证据

- `node scripts/theory-report.mjs --domain core --strict`：320/320 条目（领域 1、方向 7/7、主题 61/61、单元 251/251），`issues: 0`，`problems: []`，`statusMismatch: []`，`totalChars: 4,115,071`。
- `node scripts/core-audit.mjs --write`：`units: 251`，`issues: 0`，`warnings: 0`，`lengthStats` 如上。
- `npm run check`：0 errors，0 warnings（15 TypeScript hints 为既有未使用导入提示）。
- `npm run build`：736 页构建成功，Pagefind 搜索索引生成成功。
- `npm test`：21 tests / 21 pass / 0 fail（包含知识数据校验、先修无环、故事线九阶段、路径覆盖、来源可追溯、中文检索 Hit@3、all internal href/资源/fragment 解析、Pagefind、legacy URL、实践实验校验等）。
- `npm run test:browser`：`browser checks passed`（使用 `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`）。
- 自定义核心成品扫描：321 个核心 HTML，`badH1=0`、`katexErr=0`、`rawMath=0`。

## 6. 真实剩余缺口

1. **外部专家独立审读**：尚未由外部领域专家对全部 251 个单元逐条复算公式、核对引用原文与评估手算数值；本轮仅完成上述自动化门禁、成品渲染检查与高风险单元抽读。论文引用元数据来自 `sources.json` 的既有核验记录（2026-12-23/24），但正文对个别预印本结论的表述仍可能与原文最新版本存在版本差异。
2. **浏览器覆盖范围**：`tests/browser.mjs` 覆盖了代表性页面（首页、知识地图、foundations 方向/主题/单元、core 领域页与部分导航、故事线、路径、资源与覆盖页）以及 axe 可访问性检查；未对全部 320 个 core 页面逐页做截图/视觉回归或跨设备矩阵。
3. **事件/版本漂移**：2025–2026 年预印本与技术报告更新快，部分前沿结论仅代表写作时来源状态；后续版本可能改变模型能力、评测分数或复现结果。
4. **人工语言编辑**：个别单元由并行子代理生成后经结构/一致性修复，文风与术语统一性仍可进一步人工润色；这不影响结构门禁与来源/公式校验，但属于后续编辑质量空间。
