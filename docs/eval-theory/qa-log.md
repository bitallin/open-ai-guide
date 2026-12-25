# `eval` 领域四级验收与质量记录

- 验收日期：2026-12-25
- 验收范围：`src/content/handbook/eval.md`、`eval/{eval,safe,res}.md`、全部 34 个主题页与 155 个单元页；对应 `src/data/knowledge/domains/eval.json`、`storylines.json`、`paths.json`、`sources.json`
- 验收方法：自动化门禁 + 逐主题写作自检 + 方向级独立复核 + 定向修复 + 主 Agent 复验 + 全站构建/测试/浏览器/渲染扫描/设计文档同步
- 原则：页面数量、目录数量、字数、自动检查通过或构建成功只作为**必要证据**，不替代对学术准确性、推导、教学深度、边界与覆盖的人工判断。本轮所有复核报告、修复记录与残余缺口均如实保留。

## 1. 验收结论

**通过（附残余缺口与后续维护建议）。** `eval` 领域 3 个方向、34 个主题、155 个单元、193 个页面全部完成建设，六个知识维度贯通，岗位路径与先修图同步，方向级独立复核发现的 blocker/major 已全部修复并复验，构建、测试、浏览器与渲染扫描通过。主要残余风险为 2025–2026 预印本占比高、少数子主题的一手 2024+ 证据缺口与部分来源的年份/会议元数据口径，已在第 7 节逐条列出。

## 2. 四级验收记录

### 2.1 单元级

- 155/155 单元通过 `theory-report --domain eval --strict`：长度、9 类章节主题、公式、表格、伪代码、站内链接、来源链接（含 2024+）、证据类型与版本日期全部合格。
- 全部单元正文非空白字符：min 10,790、p10 11,500、median 14,751、p90 21,385、max 31,089；汉字数均 ≥1,200，远高于硬下限 6,000/1,200。长度高于写作指南的 7,500–11,500 软目标，但均为覆盖 keypoints、完整推导、多组手算与对照表所必需（未用列表或重复段落凑字数，shingle 重复检查为 0）。
- 逐单元独立复核覆盖 155/155：按方向与主题组由未参与写作的子 Agent 完整 Read 审读，核对 keypoints 覆盖、公式推导、手算复算、来源元数据与证据类型、边界/反例、自测、SVG/链接与渲染。12 份报告见 `docs/eval-theory/reviews/`。
- 所有 blocker/major 已修复并在对应主题上重跑 `check-eval-topic` 与 `eval-audit` 复验（见第 4 节）。

### 2.2 模块/主题级

- 34/34 主题页：含模块问题与学习目标、知识树/单元分工（链接本主题全部单元）、技术演进位置、先修/关联/岗位、学习路线与成果、研究前沿与开放问题、单元阅读顺序与检查方式、内联 SVG（`role="img"`、`<title>`/`<desc>`、纯文本 figcaption）。
- 34/34 主题的 `check-eval-topic` 均为 `count: 0`；每主题 3 条 `outcomes` 与 2–3 条 `frontier`（年份、证据类型、来源 ID）。
- 主题级复核按 12 组完成；复核初判：
  - `Fail` 并修复后复验：`ev.eval.judge`、`ev.eval.benchmarks`、`ev.eval.dynamic`、`ev.eval.stats`、`ev.eval.context`、`ev.res.scaling`、`ev.res.automation`。
  - 其余主题均为 `Pass` 或 `Pass with fixes`，其 blocker/major 已全部处理。
- 逐主题复核问题计数（按 12 份报告自述，未做跨报告去重）：**33 blocker、62 major**，另有 80+ 条 minor/nit（逐条见各报告 §6 与 §2）。修复后全部主题通过结构门禁与审计。

### 2.3 方向级

| 方向 | 主题/单元 | 独立复核报告 | 复核结论（修复前 → 修复后） |
| --- | --- | --- | --- |
| `ev.eval` | 11 主题 / 48 单元 | `eval-core-1.md`、`eval-2.md`、`eval-3.md`、`eval-4.md` | 4 个报告含 Fail 主题（benchmarks、dynamic、judge、stats、context），共 10 blocker / 24 major；全部修复后复验通过；方向页链接全部 11 主题，`context` 等新主题已并入路线/前沿 |
| `ev.safe` | 13 主题 / 62 单元 | `safe-1.md`、`safe-2.md`、`safe-3.md`、`safe-4.md` | 4 个报告均为 Pass / Pass with fixes，共 13 blocker / 22 major；全部修复后复验通过；方向页、3 条主线、5 条岗位路径同步 |
| `ev.res` | 10 主题 / 45 单元 | `res-1.md`、`res-2.md`、`res-3.md`、`res-4.md` | 4 个报告含 Fail 主题（scaling、automation），共 10 blocker / 16 major；全部修复后复验通过；方向页与主线、路径同步 |

- 方向页均含六块结构、内联 SVG 示意图、主题分工表、完整演进主线、先修/关联/岗位、学习路线与成果、研究前沿、阅读顺序与自检；已更新链接全部新主题（`ev.eval.context`、`ev.safe.control/capability/multimodal`、`ev.res.automation/integrity`）。
- 跨方向边界：测量与评估科学归 `ev.eval`，对齐/攻防/隐私/可解释性/治理/可扩展监督归 `ev.safe`，科研方法、统计推断方法学、复现、产出、伦理、自动化与诚信归 `ev.res`；与 `core`/`sys`/`app`/`agt`/`fnd` 的重复归属在主题 `requires`/`related` 与单元“覆盖检查与边界”逐条划分。

### 2.4 领域级

- 领域页 `src/content/handbook/eval.md`：三个方向分工、领域 SVG、四波演进、先修与边界、路线 A/B/C、前沿、岗位路径与自检；已链接全部 3 个方向与新增研究主题。
- 六个维度全部落地：
  - Knowledge Tree：3 方向 / 34 主题 / 155 单元 / 4,597 keypoints，页面自动展开；
  - Technology Evolution：3 条九阶段主线，含新主题节点、来源与线索（`storylines.json`）；
  - Prerequisite Graph：硬先修无环、跨域 requires 108、related 241，`knowledge-report` 0 errors/0 warnings；
  - Learning Roadmap：`paths.json` 17 条路径覆盖 228/228 主题（100%），新主题已并入 `eval-safety`、`alignment-research`、`researcher`、`agent-harness`、`posttraining`，prerequisites closure 重算一致；
  - Learning Outcomes：3 方向 + 34 主题 `outcomes`，与单元“学完应能”与自测对应；
  - Research Frontier：3 方向 + 34 主题 `frontier`，每条含年份、证据类型与存在的来源 ID，且每条至少 1 条 2024+ 来源。
- 数据规模：领域 `eval` 由 3 方向 / 28 主题 / 119 单元扩至 3 / 34 / 155；来源由 1,369 条增至 1,521 条（调研合并新增 150、跳过重复 3、复核补充 2）；34 个主题状态全部为 `published`，`pending`/`practice` 为 0。
- 页面总数：1 领域 + 3 方向 + 34 主题 + 155 单元 = 193 页；构建产物共 1,348 HTML 页面（含全站既有页面）。

## 3. 自动化门禁记录（最终轮）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 领域覆盖/结构 | `node scripts/theory-report.mjs --domain eval --strict` | exit 0；present 193/193，topics 34/34，units 155/155，issues 0 |
| 覆盖矩阵 | `node scripts/theory-report.mjs --domain eval --strict --write-coverage` | 已生成 `docs/eval-theory/coverage.md`；总非空白字符 2,690,627 |
| 内容审计 | `node scripts/eval-audit.mjs --write` | issues 0，warnings 0，duplicates 0；长度 min 10,790 / median 14,751 / max 31,089 |
| 逐主题门禁 | `node scripts/check-eval-topic.mjs <topic>` × 34 | 34/34 均 `count: 0`、`problems: []` |
| 知识数据校验 | `node scripts/knowledge-report.mjs` | errors 0，warnings 0；sources 1,521；covered 228/228（100%）；reachableWithPrereqs 212 |
| 设计同步检查 | `npm run check` | 0 errors，0 warnings，15 hints（既有未使用 import 提示） |
| 生产构建 | `npm run build` | 成功；1,348 HTML 页；最终构建 4m 23s；Pagefind 索引成功 |
| 单元/知识测试 | `npm test` | 21/21 通过（catalog、graph、search、handbook、legacy、practice、knowledge 等全部测试） |
| 浏览器检查 | `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | `browser checks passed` |
| 渲染扫描 | `node scripts/scan-eval-render.mjs` | pages 193，bad 0，h1Bad 0，katexBad 0，rawDollarBad 0，rawTexBad 0 |
| 设计文档同步 | `npm run docs:sync` | 通过 |
| 任务清单 | `node scripts/sync-theory-tasks.mjs --domain eval` | `topics 34, units 155, doneUnits 155` |

补充说明：
- `package.json` 的 `npm test` 堆上限由 `--max-old-space-size=8192` 调整为 `16384`：1,348 页的 catalog 测试需要把全部 HTML 载入 cheerio DOM，8,192 MB 触发 OOM；测试逻辑与断言未改动，调整后 21/21 通过。
- 首次渲染扫描发现 3 个安全单元因多行 `$$...$$` 排版被 micromark 误解析；随后对全部领域正文的显示公式做统一规范化（15 个文件、127 行非独立 `$$` 行改为独立块级分隔），重建后扫描 0 缺陷。
- catalog 测试发现领域页一处 `branch:core` 非法分支链接（应为完整分支 ID），已改为 `branch:core.arch`、`branch:core.posttrain`、`branch:core.reasoning` 三个合法链接；重新构建后测试通过。

## 4. 本轮发现并修复的典型问题

独立复核共指出 33 个 blocker、62 个 major（按报告计数）以及大量 minor/nit，均已逐条处理；代表性修复：

### 4.1 数学、公式与算例

- `ev.eval.judge.reward`：配对准确率差置信区间公式 `\hat\Delta_{\text{raw}}^2 N` 改为 `\hat\Delta_{\text{raw}}^2/N`，与手算 `b=60,c=20,N=400` 一致（SE≈0.02179，CI≈[0.057,0.143]）。
- `ev.eval.rag.endtoend`：交互项标准误由错误的 `sqrt(4×0.0025)` 改为 `sqrt(4×0.00124)≈0.0704`，同步 1.14 个标准误与 CI `[-0.058,0.218]`。
- `ev.eval.agent.cost`：将 `S_filter(B)` 明确为条件概率 `Pr(S=1|C≤B)`，修正联合概率无法推出 `S_trunc≤S_filter` 的口径错误；`trajectory` 修正可接受/错误指示量与 6/8 次工具调用矛盾；`reliability` 修正 `0.9^10` 的兜底批次概率；`safety/risk` 修正宏平均翻转 6.25pp/微平均 0.25pp。
- `ev.eval.stats`：3PL 信息量补上 `/(1-c_j)^2`（0.0844→0.15、132 题→75 题）；最优运行分配改正为 `1/m=(σ_I/σ_s)√(c_m/c_n)`；Wilson 区间 `[0.3968,0.8922]` 与标准误降幅修正；标注噪声方差分解口径修正。
- `ev.eval.context`：LongBench v2 人类专家成绩改为 53.7%（限时 15 分钟），∞Bench 删除无来源的平均长度，BABILong 的 RAG/长上下文两类趋势分开，有效长度上下界定义与算例一致。
- `ev.eval.benchmarks`：代码基准 90%/92% 标准误与区间修正；Leaderboard Illusion 开源模型合计 29.7% 与单一提供方/两家合计关系改写；推理基准 88.5% 为下界、90.5% 为上界；Chollet 2019 已含 400 公开+200 私有评估集，否认其提出私有集属误述。
- `ev.safe.defense`：KL 安全条件的符号与不等式方向改正；`0.1+0.8×0.8=0.74` 笔误；共同盲区残余风险改为 Fréchet 界 `c·max(0,a+b-1) ≤ ASR ≤ c·min(a,b)`；阈值放大比值修正。
- `ev.safe.mech/interp/control`：叠加下界改为对行平均并限定紧框架/等角；`m=16d` 成本 `192Nd²`；SAE/转向/指数与 CBM 错误样本 280 修正；PPV=8.33% 误报率 91.7%；DTR 单步模型重推并删除错误 `q*=0.5832`；`0.99^500≈0.66%`、`0.95^100≈0.5921%`；PPV 核对段重算。
- `ev.safe.agent/governance/capability/privacy`：排队积压由 12.5 改为 200 任务；ASR 不再乘任务效用；AND 规则 PPV≈0.962；δ 符号统一；遗忘可行性仅 C 可行、梯度差阈值 λ>2；EU AI Act 纳入 Regulation (EU) 2026/1744 时间表与条款；OWASP 2026 版本对照。
- `ev.safe.harm/attack/multimodal`：分类算例 48.3% 量词修正；AutoDAN 改为分层遗传搜索（目标似然为适应度、PPL 仅作防御基线）；Fair-IRT 与 DIF 关系校正；Audio Jailbreak/UniGuard/PAIR/Best-of-N/AgentPoison/Poison-Web 证据等级更新；多模态独立性方向、delta-method 与证据缺口限定。
- `ev.res.experiment/stats/repro`：处理组期望式删除对照误项；DiD 标准误 `16200→3240`；float32 反结合律第二式改为 `(a+c)+b=1`；配对两独立两组样本量关系与事后功效 0.34；config 玩具清单哈希可复算；crisis Wilson 项系数与运行时长口径。
- `ev.res.literature/scaling`：τ² 中间式与 t 预测区间；7 条来源由预印本改为 TMLR/NeurIPS/ICML/ICLR 同行评议；`D*/N*` 公式与 `D_eff≤D` 伪代码条件；验证器 `S_true/S_obs` 区分、自测数值、代理排名反转覆盖与模型裁剪覆盖；`pass@n` 与 rubric 5/7≈0.714、整链 0.715、漏记 20 次 22.9pp 修正。
- `ev.res.method/artifact/ethics`：DCLM 37,600 计数；Palavalli 污染分类限定为预训练数据集级/实例级；MOF 等级 Class III→II→I；Wilson 区间、SE 0.0291、GPAI/Annex III 分阶段日期；DCLM 证据等级改 NeurIPS 2024 D&B 同行评议。

### 4.2 来源、证据等级与元数据

- 系统性改正以下来源的 venue/note 证据等级：HELM→TMLR 2023、BIG-bench→TMLR 2022、GPQA→COLM 2024、LiveCodeBench→ICLR 2025、FaithBench→NAACL 2025、Leaderboard Illusion→NeurIPS 2025 D&B、contamination-2023→NAACL 2024、Fairness-IRT→WWW 2025、emergent-2022→TMLR 2022、observational-scaling/beyond-horizon→NeurIPS 2024 Spotlight、inference-optimal→ICML 2024、precision-scaling→ICLR 2025 Oral、upcycling→ICML 2025、DAPO→NeurIPS 2025 Poster、PAIR→SaTML 2025、Best-of-N→NeurIPS 2025、AgentPoison→NeurIPS 2024、Poison-Web→IEEE S&P 2024、Audio Jailbreak→ACL 2026、UniGuard→ICML 2025 R2-FM Workshop、DCLM→NeurIPS 2024 D&B、MLE-bench→ICLR 2025 Oral、rlaif-2023→ICML 2024、uniGuard 方法描述、emergent-misalignment 扩展版 Nature 2026、LMO-DP 方法描述、ICMJE 2026-01 页面更新等。
- 新增 2 条 2026 官方来源：`eu-ai-act-digital-omnibus-2026`、`owasp-llm-top10-2026`，并接入 `ev.safe.governance.eu/owasp`、`ev.safe.privacy.regulation`、`ev.res.ethics.data` 与相关主题来源。
- 清理错误来源绑定与概念混用：`gaia-2023`、`hallucination-survey-2022`、`ragas-2023`、`evalsafetygap-2026`、`ml-repro-checklist` 的误绑/过度外推调整；SAFE F1@K 无参考事实集口径、ICC(2,k) 与 ICC(3,1) 区分、Fair-IRT 项目特征曲线与组内相关 ICC 区分；`deception-probes-2026` 标题多余 `~`、`sabotage-evals-2024` 四类评估等元数据修正。

### 4.3 排版、链接与导航

- 15 个文件、127 行非独立 `$$` 显示公式统一规范为块级公式；重建后 193 个领域页面渲染扫描 0 缺陷。
- 修复 4 处 `(source=...)`/`(source/...)` 坏链（`interp.md` 1 处、`control/sabotage.md` 3 处），并修正 `judge/validity` 的 `topic:`→`unit:`、`human` 元评估链接标签、`05` 主题页 `branch:core` 非法分支链接。
- 修复 `ev.eval.safety.risk|redteam`、`ev.res.automation.governance|verification`、`ev.eval.human.agreement|practice` 的 28 字符 shingle 重叠，最终 audit warnings 0、duplicates 0；修复 `ev.res.method.question` 与其他单元相同显示公式导致的 exact-paragraph 重复（改写等价公式形式）。

## 5. 数据与知识结构一致性

- `eval.json`：3 方向 / 34 主题 / 155 单元 / 4,597 keypoints；34 个主题 `status: "published"`；每个主题至少 2 条来源且全部单元含 2024+ 来源；`outcomes` 与 `frontier` 34/34 主题 + 3/3 方向全覆盖。
- `sources.json`：1,521 条来源，无重复 ID/URL，均为 https；2024+ 来源 861 条（2024=323、2025=344、2026=194）；每条被知识数据引用（knowledge-report warnings 0）。
- `storylines.json`：3 条 eval 主线节点/来源/讨论线程更新（新增 `ev.eval.context`、`ev.safe.control/capability/multimodal`、`ev.res.automation/integrity` 与 5 条线程）。
- `paths.json`：17 条路径覆盖全部 228 主题；`eval-safety`、`alignment-research`、`researcher`、`agent-harness`、`posttraining` 纳入新主题；`recompute-path-prereqs.mjs` 后 prerequisites closure 一致、无环。
- 设计文档：`docs/design/17-eval-theory.md` 已填写本轮研究/树变化与最终验收结果；`npm run docs:sync` 同步设计快照；`docs/eval-theory/tasks.json` 显示 155 个单元全部完成。

## 6. 中断与恢复记录

- 任务采用持久化记录：`docs/eval-theory/PLAN.md`（阶段与断点）、`research-log.md`、`research/`（调研笔记）、`briefs/`（34 份简报）、`tasks.json`（自动同步 34 主题/155 单元/155 完成）。
- 写作阶段按方向分批启动 34 个主题写作子 Agent（每主题 1 个，主题页 + 全部单元页），受并发上限 20 约束逐批补位；每 Agent 完成后运行 `check-eval-topic` 并报告字符数与遗留问题。
- 复核阶段独立复核代理 12 个（每组 2–4 主题），只读正文、只写 `docs/eval-theory/reviews/` 报告；修复阶段由定向修复代理逐份报告修复，主 Agent 负责数据同步、重跑门禁与最终构建验收。
- 上下文压缩后按 `PLAN.md`、`research-log.md`、`tasks.json`、`output/eval-theory-report.json`、`output/eval-audit.json` 恢复进度；所有状态以实际文件与门禁输出为准，不依赖口头状态。

## 7. 真实剩余缺口（不粉饰）

1. **预印本比例与时效风险**：2026 年来源主要为预印本/技术报告/官方页面（如 `evalsafetygap-2026`、`benchleaking-2026`、`judge-verdict-variance-2026`、`judge-aggregation-2026`、`frauen-2026-causal-llm` 等），后续同行评议或复现可能改变结论；正文均已按“预印本/待同行评议”条件化表述，仍应持续跟踪。
2. **个别子主题的一手证据缺口**：`ev.safe.alignment.value` 缺 2024+ 偏好聚合/跨文化价值冲突实验；`ev.safe.multimodal` 缺音频专用护栏、视频/时序攻击与跨语言定量证据；`ev.safe.science.ida` 仍以概念/小规模论证为主；`ev.res.scaling.emergent` 缺 2024+ 直接复现“涌现能力”的一手研究；`ev.res.ethics` 缺 2024+ LLM 用户研究/标注者同意的专门指引。正文已明确标注证据缺口，未编造来源。
3. **法规与标准文本的核验层级**：EU AI Act/Digital Omnibus 时间表与条款依据官方公报与官方页面整理，ISO/IEC 42001 正文无法自动获取、依据公开标准信息；正文明确“不构成法律意见、具体以官方文本为准”。审计/复核已核对机构、版本与日期，但未进行法律级条款注释。
4. **来源年份/会议口径**：既有 `sources.json` 中部分 `year` 为 arXiv 首版年而 `venue` 为会议/期刊年（如 `reforms-2024` year 2023、`multiverse-analysis-2024` year 2023、`helm-2022` year 2022/TMLR 2023、`power-hungry` year 2023/FAccT 2024 等）；正文双标“会议年/arXiv 年”，`eval-audit` 的 2024+ 判定按 `year` 字段，因此相关单元均另引 2024+ 来源。后续可考虑统一字段或改审计规则。
5. **自动化审计的边界**：`eval-audit` 的“重复段落”按原文规范化整段比较，未先剥离公式/代码，相同显示公式可能触发 exact-paragraph 重复；本轮通过改写等价公式规避（未改脚本）。`check-eval-topic` 不解析 `(source=...)` 这类坏链语法，本轮靠复核报告与 grep 发现，后续可将链接语法检查并入门禁。
6. **篇幅分布**：为保留完整推导、手算与对照表，部分单元 15k–31k 非空白字符、部分主题页 6k–13k（高于 content-brief 的软目标）；硬性下限与结构门禁均通过，且未出现跨单元 shingle 重复。
7. **独立复核的性质**：复核由未参与写作的子 Agent 完成，已对关键手算与公式逐项复算并核对来源元数据，但并非外部人类同行评议；对个别论文表格/二级数字采用摘要与公开元数据核对，未逐篇下载全文重新统计。
8. **测试资源**：因全站页面增至 1,348 页，catalog 测试内存从 8 GB 提升至 16 GB 堆上限；这是测试资源调整，测试断言未变，但在低内存 CI 环境可能需要拆分测试或流式解析 DOM。
