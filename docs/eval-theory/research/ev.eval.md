# ev.eval 调研笔记（模型与 Agent 评估）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/eval.json` 的 `ev.eval` 分支（10 主题 / 41 单元，含 summary、aliases、requires/related、topic/unit sources 与全部 keypoints）；`src/data/knowledge/sources.json` 全量 1,369 条来源中与 `ev.eval` 绑定的 51 条及 2023+ 候选来源；`storylines.json` 的 `story.ev.eval`；`paths.json` 中引用 `ev.eval.*` 的路径（`eval-safety`、`agent-app`、`agent-harness`、`posttraining`、`multimodal`、`pretraining`、`data`、`rag-search`、`llm-app`、`research`、`alignment-research`、`embodied`、`foundations` 等）；`docs/design/11-theory-content-standard.md`、`docs/eval-theory/content-brief.md`、`authoring-guide.md`、`PLAN.md` 以及 `docs/agents-theory/research/agt.found.md`、`docs/apps-theory/research/app.rag.md` 两份样板。
- 检索工具：`python3 scripts/arxiv.py ids/search` 在调研期间多次返回 HTTP 429；`export.arxiv.org/api/query` 直连可作为补充，但最终以 `https://arxiv.org/abs/<id>` 摘要页逐条核对 `citation_title`/`citation_date`/`citation_author`/comments/journal_ref 为主。官方仓库文档用 `raw.githubusercontent.com` 直接读取 README 核验。WebSearch 返回过一次错误 arXiv 号（见文末“已知误命中”），未被采信。
- 证据标记：**已核对** = arXiv 摘要页的标题、日期、作者与引用信息一致；**已核对（venue）** = arXiv comments 或 journal_ref 明确写出会议/期刊；**待核验** = 仅凭记忆/二手线索，不写入来源规格。除 comments/journal_ref 明确者外，新来源一律按 `arXiv preprint` 处理，不猜测录用状态。
- 统计口径：`ev.eval` 41 单元实际只有 **13 个单元**完全缺 2024+ 来源（按 `sources.json` 的 `year` 字段），其余 28 个单元至少有 1 条 2024+ 来源；但其中若干只是复用同一篇 2026 综述（`evalsafetygap-2026`）或以软件文档充数，真正的“主题相关 2024+ 证据”仍不足。来源规格文件 `output/authoring/eval-sources-eval.json` 含 48 条新来源（46 篇 arXiv + 2 份官方框架文档）。

---

## 现有覆盖评估

### 总体判断

`ev.eval` 的骨架是合理的：从评估理论/指标 → 静态基准 → 动态与抗污染 → 人评 → LLM 裁判 → 生成质量 → Agent 评估 → RAG 评估 → 安全红队 → 统计不确定性，十个主题覆盖了“评估作为测量科学”的主要问题，单元摘要与大部分 keypoints 表述准确（如构念效度、基准生命周期、pass@k 与 pass^k、RAGAS/ARES/RAGChecker 的分工、Cohen/Fleiss κ 的适用条件、Bradley-Terry 聚合等）。主要问题：

1. **知识基线停在 2022–2024 年**：13 个单元完全没有 2024+ 来源，集中分布在 `benchmarks`（4/5 单元）、`generation`（3/4 单元）、`judge.pipeline`、`theory.metrics`、`rag.retrieval`、`safety.redteam`、`stats.compare`、`stats.report`。2024–2026 的核心基准（GPQA、HLE、FrontierMath、ARC-AGI-2、LiveCodeBench、Terminal-Bench、MMLU-Pro、GAIA2、MMMU-Pro、StrongREJECT、OR-Bench、JudgeBench、RewardBench、BRIGHT、RAGTruth、LongBench v2、∞Bench、BABILong 等）基本缺席或只在其他领域出现而未绑定。
2. **证据与论点不匹配**至少有 10 处（见下节）：最典型的是 `dynamic.private` 用 2019 年的 ARC 原始论文支撑“私有测试集/时间切分”、`agent.reliability` 用 GAIA 支撑 pass^k、`dynamic.live` 用 LiveBench 支撑“自适应测试”、`generation.helpfulness` 用 2022 幻觉综述支撑 BLEU/ROUGE 局限、`judge.bias` 缺长度偏差的直接来源、`judge.validity` 缺 RLAIF 反馈回路来源。
3. **重复/边界风险高**：`ev.eval.rag` 与 `app.rag.eval` 共用 RAGAS/ARES/RAGChecker/CRAG 四个来源，若正文不划清“测量方法 vs 工程评测流水线”会大段重复；`ev.eval.agent` 的 reliability/cost/trajectory 与 `agt.harness.eval`、`agt.multi.eval` 有明显重叠；`ev.eval.safety.risk/redteam/asr` 与 `ev.safe.harm/attack/defense` 的边界需要在 keypoints 层面改写。
4. **缺三个成体系的测量专题**：长上下文评估（没有专门主题/单元）、奖励模型与 meta-judge 的元评估（judge 只有裁判自身校准，没有 RewardBench/JudgeBench/RM-Bench）、IRT/自适应测试（stats 没有题目标定与 CAT；`dynamic.live` 提到自适应测试却无证据来源）。评测工程/可复现性（lm-evaluation-harness、HELM、Inspect、lighteval、版本化与私有评测）也没有单元承载。
5. **来源质量与新鲜度混杂**：`stats.agreement` 依赖软件文档（`statsmodels-fleiss`、`sklearn-cohen`）只能作为公式实现引用，不能作为“标注一致性研究”的证据；`evalsafetygap-2026` 是一篇 2026 预印本综述，被多个主题当作 2024+ 来源，但其主题是 evaluation-safety failures，不应拿来支撑统计功效、私有集或生命周期的一般结论；`livebench-2024` 也被多处当作“污染检测方法”引用，而它本身是一个 contamination-limited benchmark，不是污染检测方法论文。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `ev.eval.theory` | 中 | 构念—指标—生命周期—成本/安全权衡四单元框架完整；HELM 与 `eval-survey-2023` 经典 | `metrics` 无 2024+ 来源且 ECE/Brier/pass@k 无直接来源；`construct`/`lifecycle`/`scores` 的 2024+ 仅靠 `evalsafetygap-2026` 一篇综述；缺评测工程/可复现单元；构念效度心理测量原始标准**待核验** |
| `ev.eval.benchmarks` | 中低 | MMLU/ARC/BIG-bench/GSM8K/MATH/HumanEval/MBPP/SWE-bench/TruthfulQA/SimpleQA/HELM 覆盖准确 | 5 单元中 4 个无 2024+ 来源；未反映 MMLU 饱和与 MMLU-Pro、GPQA、HLE、FrontierMath、LiveCodeBench、Terminal-Bench/Pro、GSM-Symbolic 的题目敏感性与长征；MMMU/多模态只字未提（归 `core.mm.eval`，但测量效度可交叉） |
| `ev.eval.dynamic` | 中高 | 污染类型、私有集/时间切分、动态刷新、可比性代价的框架正确；LiveBench 案例好 | `contamination` 的 canary/成员推断无专门来源；`private` 用 `arcagi-2019` 支撑私有留出属误配；`live` 把自适应测试与动态刷新混在一句且无自适应来源；缺 BetterBench/Leaderboard Illusion/污染调查等审计证据 |
| `ev.eval.human` | 中 | 点wise/pairwise、κ、盲评、位置对冲、众包/专家取舍组织清晰；Arena/MT-Bench 权威 | `agreement` 只有 sklearn/statsmodels 文档，ICC/Krippendorff 无来源；`protocol` 的培训/试标/黄金题无来源；`practice` 的 2024+ 只有 2026 综述；缺 2024+ 人评效率/可靠性研究（如样本高效人评）与 Arena 数据访问偏差 |
| `ev.eval.judge` | 中高 | 裁判范式、偏差、校准、效度四层划分好；`self-preference-2024`、`fair-evaluators`、`se-judge-2025`、`psychometric-judge-2026` 较新 | `pipeline` 全为 2023 来源；`bias` 的“冗长偏差”没有直接来源；`calibration` 缺统计/IRT 方法支撑；`validity` 缺多裁判聚合与 RLAIF 反馈回路的直接来源；完全缺奖励模型/meta-judge 的元评估（JudgeBench/RewardBench/RM-Bench） |
| `ev.eval.generation` | 中低 | 忠实性/事实性/有用性/连贯性拆分正确；FActScore、SimpleQA、SelfCheckGPT、HaluEval 选文经典 | 3/4 单元无 2024+ 来源；缺指令遵循基准（IFEval/IFBench）、长文事实性（SAFE/FAITHBENCH）、语义熵（Nature 2024/Probes 2024）、rubrics；`helpfulness` 用 `hallucination-survey-2022` 支撑 BLEU/ROUGE 局限属弱匹配；`dimensions` 无来源 |
| `ev.eval.agent` | 中 | τ-bench、WebArena、OSWorld、GAIA、pass@k vs pass^k、终态 vs 过程、成本视角都抓到了 | `environments` 缺 GAIA2/τ²/AndroidWorld/WindowsArena/Terminal-Bench/WorkArena；`reliability` 的 GAIA 不支撑 pass^k；`trajectory` 缺 Agent-as-a-Judge/AgentRewardBench/ProcessBench；`cost` 的预算—成功率曲线无来源；与 `agt.harness.eval`/`agt.multi.eval` 边界未写 |
| `ev.eval.rag` | 中 | 检索指标、RAGAS 忠实性、ARES/RAGChecker 归因、CRAG 领域/动态事实四层清楚 | `retrieval` 无 2024+ 来源，缺 BRIGHT/eRAG/rerank survey；`faithfulness`/`endtoend` 缺 RAGTruth/RAGBench/MultiHop-RAG/TREC RAG；`domain` 的“生产监控”不是 RAGAS 能支撑的内容；与 `app.rag.eval` 来源高度重叠 |
| `ev.eval.safety` | 中 | 风险类别、HarmBench/JailbreakBench 标准化、人工/模型/自动红队、ASR/拒答双向度量框架准确 | `redteam` 仅 2022 来源；缺 StrongREJECT/OR-Bench/SALAD-Bench/WMDP/Safety Cases/AgentHarm；`asr` 的“多轮/多语言/多模态”缺直接来源且 `manyshot-2024` 是长上下文而非多轮/多语言；与 `ev.safe.*` 边界未写 |
| `ev.eval.stats` | 中 | 随机变量视角、bootstrap、配对检验、多重比较、效应量与功效的骨架正确；`errorbars-2024` 选得好 | `compare` 与 `report` 无 2024+ 来源；缺 IRT/自适应测试（tinyBenchmarks、Deep CAT）；缺排行榜选择偏差与统计并列的实证（Leaderboard Illusion/BetterBench）；缺功效分析与预注册的当代实践来源 |

### 具体错误、过时或证据不匹配项

1. **`ev.eval.dynamic.private` 来源与论点不匹配**：keypoint“ARC-AGI 用抽象推理任务与私有测试集衡量在新任务上的泛化”绑定 `arcagi-2019`（*On the Measure of Intelligence*），该文提出 ARC 与智力测量框架，但不描述 ARC Prize 的私有留出/时间窗口评测协议；应补 `arcagi2-2025` 与 `leaderboard-illusion-2025`，并把 `arcagi-2019` 限定为“抽象推理任务设计”。
2. **`ev.eval.dynamic.live` 把动态刷新与自适应测试混为一谈**：LiveBench 是 contamination-limited 动态评测，不是“按答题表现选择下一题”的自适应测试；原句同时绑定 `livebench-2024`、`evalsafetygap-2026`，二者均未提供自适应测试方法。应拆句并补 `tinybenchmarks-2024`、`deep-cat-2025`、`fairness-irt-2024`。
3. **`ev.eval.dynamic.contamination` 检测方法无直接来源**：keypoint 列出的“canary 字符串、时间切分、成员推断”与 `evalsafetygap-2026`/`livebench-2024` 并不一一对应；应补 `benchmark-contamination-survey-2024`、`benchmark-leakage-2024`，并复用已有的 `benchleaking-2026`、`contamination-2023`。
4. **`ev.eval.agent.reliability` 的 pass^k 错配**：keypoint“τ-bench 用 pass^k……”是正确的，但来源同时挂了 `gaia-2023`；GAIA 是通用助手基准，不提出也不计算 pass^k。应改绑 `taubench-2024`、`tau2-bench-2025`、`gaia2-2026`，并将 `gaia-2023` 留在 `agent.environments`。
5. **`ev.eval.agent.cost` 的“预算—成功率曲线”无来源**：`gaia-2023` 与 `osworld-2024` 不是预算—成功率研究；应补 `hal-2025`（成本—准确率权衡）、`theagentcompany-paper`（长程职场任务与部分完成）、`terminal-bench-2026`（终端长程任务）并说明这是评估设计建议而非现有标准。
6. **`ev.eval.generation.helpfulness` 用 `hallucination-survey-2022` 支撑 BLEU/ROUGE 局限**：这是幻觉综述，不是自动指标元评估；应改绑或补充 `geval-2023`（已有）、`ifbench-2025`、`wildbench-2024`、`length-controlled-alpacaeval-2024`、`rubrics-as-rewards-2025`，并把“n-gram 指标只测表面重叠”标为需引用指标元评估综述（**待核验**）。
7. **`ev.eval.generation.dimensions` 全无 2024+ 来源且“维度冲突”无直接证据**：应补 `longform-factuality-2024`（精确率 vs 召回）、`faithbench-2024`（摘要幻觉）、`ragtruth-2024`（上下文忠实性）与 `ifbench-2025`，将“维度冲突”写成设计理由/假设并指明需实验验证。
8. **`ev.eval.judge.bias` 的冗长偏差缺来源**：`fair-evaluators-2023` 研究位置偏差，`self-preference-2024` 研究自我偏好，均不是长度偏差的直接研究；应补 `length-controlled-alpacaeval-2024`（长度回归校正）与 `judging-the-judges-2025`（位置偏差系统研究）。
9. **`ev.eval.judge.pipeline` 无 2024+ 来源且 MT-Bench/G-Eval 表述需条件化**：MT-Bench 的“约 80% 一致”应写清是人类偏好一致率且接近人类间一致率（81%），随任务类别与成对设置变化；G-Eval 的“提升相关性”是特定数据集/指标上的结果，不是普适结论。应补 `judgebench-2024`、`rewardbench-2024`、`llm-judge-survey-2024`、`meta-judging-survey-2026`。
10. **`ev.eval.judge.validity` 的“RLAIF 反馈回路”无来源**：应补 `self-rewarding-2024`（已有）、`meta-rewarding-2024`、`rlaif-2023`（已有）、`rewardbench2-2025`、`rm-bench-2024`；同时将 `evalsafetygap-2026` 限定为“评估—安全共同失效”的框架来源。
11. **`ev.eval.human.agreement` 仅有软件文档**：`statsmodels-fleiss`/`sklearn-cohen` 可支撑公式实现，但不支撑“κ 受 prevalence 影响”“ICC/Krippendorff α”等研究性陈述；需补标注一致性方法来源（**待核验**）或改为只声称 Cohen/Fleiss κ 并由文档支撑实现，同时补 `sample-efficient-human-eval-2024` 说明人评效率与可靠性权衡。
12. **`ev.eval.human.protocol` 的培训/试标/黄金题无来源**：`mtbench-2023` 与 `arena-2024` 描述的是评分协议与平台，不是标注者培训实验；应补人评最佳实践研究（**待核验**）或降级为设计建议，并补 `sample-efficient-human-eval-2024`。
13. **`ev.eval.rag.domain` 把“生产监控”挂在 RAGAS 上**：`ragas-2023` 不研究生产监控；生产侧弃答率、索引版本、延迟等应划给 `app.rag.eval` 或 `app.rag.production`；本单元应补 `trec-rag`（真实用户查询）、`ragbench-2024`、`ragtruth-2024`、`multihop-rag-2024`、`crud-rag-2024`。
14. **`ev.eval.safety.asr` 的“多轮、多语言与多模态”来源不充分**：`manyshot-2024` 是长上下文 many-shot 越狱，不是多轮/多语言/多模态；应补 `agentharm-2024`（Agent 多轮危害）、`mmsafetybench-2023`（多模态，已有）、`salad-bench-2024`，多语言安全基准（如 M-ALERT/MultiJail）**待核验**后再写入。
15. **`ev.eval.safety.redteam` 停留在 2022 年**：`redteam-lm-2022`/`redteam-harms-2022` 是模型驱动红队早期工作，缺 2024+ 证据；应补 `agentharm-2024`（已有）、`safety-cases-frontier-2024`、`dynamic-safety-cases-2024`，攻击方法细节（GCG/PAIR）与 `ev.safe.attack` 交叉引用，不重复。
16. **`ev.eval.theory.metrics` 无 2024+ 且校准无来源**：ECE/Brier 与“置信度—准确率曲线”未绑定校准研究；应补 `errorbars-2024`（区间）、`tinybenchmarks-2024`（题目标定/效率）、`fairness-irt-2024`、`abstentionbench-2025`（已有），并标注 LLM 校准综述**待核验**。
17. **`ev.eval.benchmarks.*` 4/5 单元无 2024+ 来源**：`knowledge`、`reasoning`、`code`、`holistic` 均停在 2020–2022；需补 `mmlu-pro-2024`、`gpqa-2023`、`hle-2025`、`frontiermath-2024`、`livecodebench-2024`、`terminal-bench-2026`、`gsm-symbolic-2024`（已有）、`betterbench-2024`、`leaderboard-illusion-2025`，并写入 MMLU/GSM8K/MATH 饱和与模板敏感性的条件化表述。
18. **`ev.eval.rag.retrieval` 无 2024+ 来源**：BEIR/MTEB 之外缺 reasoning-intensive 检索与 RAG 检索质量评估；应补 `bright-2024`（已有）、`erag-2024`（已有）、`rerank-survey-2025`（已有）。
19. **`ev.eval.stats.compare`/`stats.report` 无 2024+ 来源**：除 `errorbars-2024` 外缺排行榜统计、选择偏差与功效实践；应补 `errorbars-2024`、`fairness-irt-2024`、`leaderboard-illusion-2025`、`betterbench-2024`、`lamb-2026-pacbayes-llm-judges`（已有）。
20. **`ev.eval.agent.trajectory` 的第 4 条多 Agent keypoint 越界**：`ev.eval.agent` 不应承载“多 Agent 通信成本/角色分工/协调失败”的具体指标，这些归 `agt.multi.eval`（已存在且已有 `trail-2025`、`agent-as-judge`、`multiagentbench-paper`）；建议改为一句交叉引用，避免正文重复。
21. **`ev.eval.agent.*` 与 `agt.harness.eval` 重叠**：`agent.reliability`、`agent.cost`、`agent.trajectory` 的“终态成功率、pass^k、成本、回归/可观测”与 `agt.harness.eval.terminal-success/reliability/trajectory/cost-observability` 高度同构；`ev.eval` 应聚焦基准设计效度、指标口径与测量误差，harness 实现/日志/trace/回归门禁归 `agt.harness.eval`。
22. **`ev.eval.rag` 与 `app.rag.eval` 来源与主题高度重叠**：两者都以 RAGAS/ARES/RAGChecker/CRAG 为主；建议 `ev.eval.rag` 只保留“如何定义与验证 RAG 评测指标/归因/裁判误差”，把评测集构建、线上回放与门禁归 `app.rag.eval`。
23. **`ev.eval.safety.risk` 与 `ev.safe.harm` 重叠**：风险类别清单（暴力/仇恨/CBRN 等）归 `ev.safe.harm.taxonomy`；本单元只保留“如何把风险类别操作化为可测判据与双向指标”。`ev.eval.safety.redteam` 与 `ev.safe.attack`/`ev.safe.defense.redteam` 同样需要改为测量协议视角。
24. **`ev.eval.stats.multiple` 与 `theory.lifecycle` 的“统计功效/排行榜”有重复**：`stats` 讲统计校正与区间，`theory.lifecycle` 讲基准设计中的版本与留出；把“排行榜并列解释”留给 `stats.multiple`，`theory.lifecycle` 只引用结论，避免重复段落。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新建主题 `ev.eval.context`（长上下文评估，4 单元） | P1 | 新主题 | RULER/LongBench v2/∞Bench/BABILong/NoLiMa/Lost-in-the-Middle 已成体系，但现有 10 主题无承载；并入 `benchmarks` 会超 5 单元上限且混淆“知识/推理基准”与“长度利用测量” |
| 新增单元 `ev.eval.judge.reward`（评判器与奖励模型元评估） | P0 | 新单元 | JudgeBench/RewardBench/RM-Bench/meta-judging 是 2024–2026 裁判评估主线；现有 `judge` 只讲裁判自身偏差与校准，缺“评裁判的基准” |
| 新增单元 `ev.eval.stats.adaptive`（IRT、题目标定与自适应测试） | P1 | 新单元 | tinyBenchmarks、Deep CAT、Fairness-IRT 代表 2024–2026 心理测量与自适应评测；现有 `dynamic.live` 提了自适应测试却无来源 |
| 新增单元 `ev.eval.theory.repro`（评测工程、版本化与可复现性） | P1 | 新单元 | lm-evaluation-harness/HELM/Inspect/lighteval 是评测基础设施；现有 theory 4 单元无工程与复现协议位置 |
| 给 13 个无 2024+ 来源单元补来源与要点，并修正 10+ 处误配 | P0 | 既有单元增补 | 单元级 2024+ 门禁与证据准确性；重点 `benchmarks`、`generation`、`judge.pipeline`、`rag.retrieval`、`safety.redteam`、`stats.compare/report` |
| 更新 `story.ev.eval`、`paths.json` 与六维 `outcomes`/`frontier` | P1 | 六维与主线 | 主线仍停在 2024 年（LiveBench/τ-bench），缺 HLE/FrontierMath/ARC-AGI-2、GAIA2、RewardBench、LongBench v2、Leaderboard Illusion |
| 明确与 `app.rag.eval`、`agt.harness.eval`、`agt.multi.eval`、`ev.safe.*` 的边界 | P1 | 边界/去重 | 防止正文跨主题复制与重复审计失败 |

### 新建主题：`ev.eval.context`（长上下文评估）

- 建议 id：`ev.eval.context`
- 建议标题：长上下文评估
- 建议 summary：长上下文能力不是“窗口有多大”，而是模型在给定长度内能否检索、保持位置鲁棒、进行多跳聚合与推理，并在成本约束下保持有效上下文长度。该主题覆盖合成/真实长上下文基准、位置与长度偏差、haystack 推理与干扰、有效上下文长度与口径测量，以及防污染与成本报告；与通用知识基准、RAG 与上下文工程划界。
- 建议 requires：`ev.eval.benchmarks`、`ev.eval.stats`；related：`core.reasoning.limits`、`core.reasoning.cot`、`app.rag.eval`、`app.prompt.context`、`ev.eval.judge`。
- 建议 4 个单元及边界：

| 单元 id | 标题 | summary | keypoints（4–5 条） | 建议 sources | 边界 |
|---|---|---|---|---|---|
| `ev.eval.context.bench` | 长上下文基准族：RULER、LongBench v2 与 ∞Bench | 长上下文基准从合成 needle-in-a-haystack 走向真实多任务与推理；RULER 用可控长度/任务族测“真实有效长度”，LongBench v2 强调真实多任务与防搜索捷径，∞Bench 覆盖 100K+ 的检索、代码与摘要。 | 1) RULER 用多任务族与可控长度区分“名义窗口”与“有效上下文长度”；2) LongBench v2 用真实长文档任务、难题与防搜索设计减少捷径；3) ∞Bench 覆盖 100K+ 的检索、代码仓库、摘要与数学任务；4) 统一报告长度、任务族、截断策略、检索/推理分解；5) 基准需固定长度分布与答案抽取口径，避免长度与任务难度混杂。 | `ruler-2024`、`longbench-v2-2024`、`infinitebench-2024`、`longcontext-survey-2025` | 讲基准族设计与测量目标；具体模型长上下文能力归 `core.reasoning.limits`，检索排序指标归 `ev.eval.rag.retrieval`。 |
| `ev.eval.context.reason` | 长程推理与干扰：BABILong、NoLiMa 与多跳 haystack | 长上下文失败常因干扰与多跳推理而非“记不住”；BABILong 把 bAbI 推理链嵌入长 haystack，NoLiMa 去除字面匹配捷径后测语义关联与推理，揭示有效长度远低于宣称窗口。 | 1) BABILong 将多步推理链放入长噪声文本，区分检索到事实与完成推理；2) NoLiMa 设计非字面匹配任务，暴露“靠字符串匹配”造成的长度高估；3) 干扰项位置、数量与语义相似度会改变成功率，应分层报告；4) 多跳问题需报告 hop 数、证据位置与中间步骤正确性；5) 长上下文任务要区分检索、聚合与推理失败，不能只看总分。 | `babilong-2024`、`nolima-2025`、`ruler-2024`、`longcontext-survey-2025` | 讲基准/任务设计；模型内部长程推理机制归 `core.reasoning.limits`/`core.reasoning.cot`；RAG 多跳评估归 `app.rag.eval`。 |
| `ev.eval.context.position` | 位置效应与长度控制：Lost in the Middle 与随机化设计 | 长上下文模型对信息位置与长度敏感：中间位置信息常被忽略（lost in the middle），长度增加带来位置偏差与截断效应。评估需随机化证据位置、控制长度/任务难度，并报告位置分层曲线而非单一均值。 | 1) Lost in the Middle 显示关键信息位于首尾优于中部，位置偏差与任务相关；2) 位置随机化与多位置分层报告可避免把位置偶然性当作能力；3) 长度与难度需解耦：同任务多长度、同长度多任务对照；4) 需控制截断、分块与提示格式，否则“窗口长度”与“可用上下文”混淆；5) 位置偏差不是普适定律，需按模型/任务/语言复核。 | `lost-middle-2023`、`longbench-v2-2024`、`nolima-2025`、`longcontext-survey-2025` | 讲评估设计与偏差控制；上下文工程/压缩策略归 `app.prompt.context`；不重复 `ev.eval.human.blind` 的位置偏差（那是裁判偏差）。 |
| `ev.eval.context.measure` | 有效上下文长度、口径与成本测量 | “支持 128K”不等于“能有效利用 128K”。有效上下文长度需在固定任务族与质量标准下测得分—长度曲线、拐点与成本（prefill/显存/延迟），并说明截断、tokenizer、合成/真实数据与污染控制。 | 1) 定义名义窗口、有效长度与任务成功率—长度曲线，报告拐点与置信区间；2) 固定 tokenizer、分块、截断与答案抽取，避免跨模型长度口径不可比；3) 报告 prefill/解码延迟、显存与单位任务成本，长上下文收益需与成本同报；4) 合成 haystack 与真实文档任务互补，需防针位置/模板过拟合与污染；5) 长上下文评估应版本化、私有留出并随时间更新，避免长度军备竞赛式刷榜。 | `ruler-2024`、`longbench-v2-2024`、`longcontext-survey-2025`、`benchmarks-as-software-2026` | 讲测量口径、成本与生命周期；服务层 KV 缓存/并行加速归 `sys.inf`；上下文压缩归 `app.prompt.context`；与 `ev.eval.stats.ci` 的统计区间交叉引用。 |

- 为何新建主题而非单单元：RULER/LongBench v2/∞Bench 提供的是“基准族”，BABILong/NoLiMa 提供的是“推理与干扰”，Lost in the Middle 提供的是“位置/长度设计”，有效长度与成本是“测量口径”，四者互相独立且各有 2024+ 来源；并入 `benchmarks` 会使该主题从 5 单元变 6 且把“通用能力基准”与“上下文利用测量”混在一起，违反每主题 3–5 单元约定。若立项时坚持 10 主题上限，可退化为 `ev.eval.benchmarks.longcontext` 单单元（P2），但会牺牲位置/推理/成本诊断。

### 新增单元 1：`ev.eval.judge.reward`（评判器与奖励模型的元评估）

- 建议 id：`ev.eval.judge.reward`
- 建议标题：评判器与奖励模型的元评估：JudgeBench、RewardBench 与 RM-Bench
- 建议 summary：LLM 裁判与奖励模型本身都是被测对象：需用高难、配对、可控风格偏差的基准检验它们是否真能判别好坏，而不是奖励风格、长度或同源偏好。JudgeBench 检验裁判在知识/推理/数学/代码挑战性回答对上的判别力，RewardBench/RewardBench 2/RM-Bench 评估奖励模型的偏好判断与鲁棒性，meta-judging 讨论“评裁判的裁判”的方法与挑战。
- 建议 keypoints：
  1. 元评估对象包括 LLM-as-a-Judge 与奖励模型（RM）：测的是“判别/排序质量”，不是生成能力；
  2. JudgeBench 用知识、推理、数学与代码的挑战性回答对，暴露裁判在难例上的判别局限；
  3. RewardBench 覆盖对话、安全与推理偏好；RewardBench 2 以多技能更难样本缓解饱和（均分约 20）；RM-Bench 用微妙差异与风格陷阱测鲁棒性；
  4. Meta-Rewarding 用 LLM-as-a-Meta-Judge 生成/评估偏好反馈，Self-Rewarding 展示自生成偏好训练与回路风险；
  5. 元评估需报告与人类偏好的一致性、位置/长度控制、置信区间与跨模型泛化，避免只报单一胜率。
- 建议 sources：`judgebench-2024`、`rewardbench-2024`、`rewardbench2-2025`、`rm-bench-2024`、`meta-judging-survey-2026`、`meta-rewarding-2024`、`judging-the-judges-2025`、`self-rewarding-2024`（已有）、`lamb-2026-pacbayes-llm-judges`（已有）。
- 归属边界：奖励模型训练、RLHF/DPO/RLAIF 算法归 `core.posttrain.reward`/`core.posttrain.alignment`；本单元只讲评估协议、基准与元评估，不展开训练目标推导。与 `ev.eval.judge.calibration/validity` 的分工：`calibration` 讲单个裁判的可靠性与校准，`validity` 讲裁判适用边界与反馈回路，`reward` 讲“评裁判/评奖励模型”的基准与聚合。

### 新增单元 2：`ev.eval.stats.adaptive`（IRT、题目标定与自适应测试）

- 建议 id：`ev.eval.stats.adaptive`
- 建议标题：项目反应理论、题目标定与自适应测试
- 建议 summary：把基准题目视为测量仪器：IRT 用题目难度/区分度与能力潜变量建模，可估计少量锚题上的能力、设计计算机化自适应测试并降低评测样本量；它也揭示题目偏置、信息量不足与跨群体测量不变性问题。自适应评测必须公开选题算法、题库标定与误差控制，否则便宜但不复现。
- 建议 keypoints：
  1. IRT 将答对概率建模为能力与题目参数（难度/区分度/猜测）的函数；可用题目信息量而非固定题量设计评测；
  2. tinyBenchmarks 用 IRT 与锚题估计减少评测样本量，但依赖题库标定、代表性与锚题稳定性；
  3. 计算机化自适应测试（CAT）按后验能力选下一题，Deep CAT 用贝叶斯/神经网络改进选题与估计；
  4. 公平性评估需检验题目在不同群体上的测量不变性/差异题目功能（DIF）；IRT 也可用于安全评估的题目与严重度建模；
  5. 自适应与动态换题会带来选择偏差、泄露与可比性问题，需固定版本、随机种子、题库标定与置信区间，不能只报省了多少样本。
- 建议 sources：`tinybenchmarks-2024`、`fairness-irt-2024`、`deep-cat-2025`、`irt-safety-2026`、`psychometric-judge-2026`（已有）。
- 归属边界：IRT/CAT 的数学推导归 `fnd.ml.statistics`；研究设计中的统计推断与功效归 `ev.res.stats`/`ev.res.experiment`；本单元只讲在模型/基准评估中的题目标定、自适应选题与测量不变性。与 `ev.eval.dynamic.live` 的分工：`dynamic.live` 讲动态刷新与可比性，`stats.adaptive` 讲自适应选题与标定。

### 新增单元 3：`ev.eval.theory.repro`（评测工程、版本化与可复现性）

- 建议 id：`ev.eval.theory.repro`
- 建议标题：评测工程、版本化与可复现性
- 建议 summary：评估结论依赖评测框架、提示模板、解码参数、tokenizer、数据版本、评分脚本与运行环境。可复现评测需要固定并公开这些条件，使用统一 harness（lm-evaluation-harness、HELM、Inspect、lighteval）、版本化数据与评分器，区分公开榜、私有留出与凭据化评测，并把预注册/原始输出纳入报告。
- 建议 keypoints：
  1. 评测框架（lm-evaluation-harness、HELM、Inspect、lighteval）统一任务配置、提示、few-shot、解码与聚合，但框架版本差异会改变分数；
  2. 可复现清单：代码/数据/模型/评分器版本、提示模板、种子、温度、tokenizer、运行环境与原始输出；
  3. 基准作为“软件”需持续维护：题目修复、版本号、弃用与迁移说明；BetterBench 给出基准设计/报告最佳实践；
  4. 私有/凭据化评测与公开榜的透明度不同，需公开审计流程、利益冲突与数据访问政策（Leaderboard Illusion）；
  5. 与产品门禁的边界：评测基础设施与复现协议归本单元，发布门禁、在线回放与业务 SLO 归 `app.product.eval`。
- 建议 sources：`lm-eval-harness-docs`、`lighteval-docs`、`inspect-docs`（已有）、`helm-2022`（已有）、`betterbench-2024`、`benchmarks-as-software-2026`、`leaderboard-illusion-2025`、`anthropic-develop-tests`（已有）。
- 归属边界：不重复 `app.product.eval` 的 CI 门禁/在线实验；不重复 `agt.harness.eval` 的运行时可观测性；不重复 `ev.res` 的科研复现方法（预注册/实验设计），仅保留评测运行与版本化。

### 既有主题/单元增补要点

- **`ev.eval.theory.construct`**：补“构念效度需区分内容/预测/表面效度，基准审计可操作化为覆盖、难度、可判定性与效度证据”；来源补 `betterbench-2024`、`benchmarks-as-software-2026`、`leaderboard-illusion-2025`；心理测量原始标准**待核验**。
- **`ev.eval.theory.metrics`**：补“LLM 校准应联合报告 ECE/Brier、置信度—准确率曲线与弃答，且需外部验证”；来源补 `errorbars-2024`（已有）、`tinybenchmarks-2024`、`fairness-irt-2024`、`abstentionbench-2025`（已有）、`ifbench-2025`；LLM 校准综述**待核验**。
- **`ev.eval.theory.lifecycle`**：补“基准生命周期可审计：BetterBench 的 8 项质量准则、Leaderboard Illusion 的数据不对称与私有测试、Benchmarks as Software 的持续维护”；来源补 `betterbench-2024`、`benchmark-contamination-survey-2024`、`leaderboard-illusion-2025`、`benchmarks-as-software-2026`；把 `evalsafetygap-2026` 限为评估—安全失效框架。
- **`ev.eval.theory.scores`**：补“过度拒答与弃答是成本/安全权衡的独立度量”；来源补 `or-bench-2024`、`xstest-2023`（已有）、`abstentionbench-2025`（已有）、`hal-2025`（已有）。
- **`ev.eval.benchmarks.knowledge`**：补“MMLU 接近饱和，MMLU-Pro 十选项更难；GPQA 研究生题与 HLE 专家封闭题用于前沿测量”；来源补 `mmlu-pro-2024`、`gpqa-2023`、`hle-2025`；注明 GPQA/HLE 为预印本。
- **`ev.eval.benchmarks.reasoning`**：补“GSM8K/MATH 饱和与模板/无关子句敏感性（GSM-Symbolic）；FrontierMath 研究级数学与 HLE”；来源补 `frontiermath-2024`、`hle-2025`、`gsm-symbolic-2024`（已有）；`math-2021` 保留。
- **`ev.eval.benchmarks.code`**：补“LiveCodeBench 按发布时间与竞赛题做污染受限评估；Terminal-Bench 终端长程任务；SWE-bench Verified/Pro 与 SWE-rebench 的验证/去污”；来源补 `livecodebench-2024`、`terminal-bench-2026`、`swe-bench-pro-2025`（已有）、`swe-rebench-2025`（已有）、`openai-swebench-verified`（已有）。
- **`ev.eval.benchmarks.fact`**：补“SimpleQA 的校准/拒答与 FActScore 的精确率—召回缺口；长文事实性 SAFE 与 FaithBench”；来源补 `longform-factuality-2024`、`faithbench-2024`、`abstentionbench-2025`（已有）。
- **`ev.eval.benchmarks.holistic`**：补“整体评估需覆盖多指标与排行榜不确定性；BetterBench/Leaderboard Illusion 给出审计与发布实践”；来源补 `betterbench-2024`、`leaderboard-illusion-2025`、`errorbars-2024`（已有）。
- **`ev.eval.dynamic.contamination`**：补“污染检测类型：n-gram/语义重叠、canary、时间切分、成员推断/泄漏审计”；来源补 `benchmark-contamination-survey-2024`、`benchmark-leakage-2024`、`benchleaking-2026`（已有）、`contamination-2023`（已有）；删去把 LiveBench 当作检测方法的暗示。
- **`ev.eval.dynamic.private`**：修正 ARC-AGI 私有集引用；来源补 `arcagi2-2025`、`leaderboard-illusion-2025`、`benchmarks-as-software-2026`。
- **`ev.eval.dynamic.live`**：拆“动态刷新”与“自适应测试”两句；自适应来源补 `tinybenchmarks-2024`、`deep-cat-2025`、`fairness-irt-2024`；LiveBench 仅支撑动态换题。
- **`ev.eval.dynamic.limits`**：补“排行榜数据访问/私有测试博弈与基准持续维护”；来源补 `leaderboard-illusion-2025`、`benchmarks-as-software-2026`、`betterbench-2024`。
- **`ev.eval.human.protocol`**：补“样本高效人评（最大差异竞赛）可在有限标注预算下保持偏好区分”；来源补 `sample-efficient-human-eval-2024`；培训/黄金题声明降级为设计建议并标**待核验**。
- **`ev.eval.human.agreement`**：保留 `statsmodels-fleiss`/`sklearn-cohen` 作为实现参考，补 `sample-efficient-human-eval-2024`；ICC/Krippendorff 与 prevalence 效应需补方法学来源（**待核验**）。
- **`ev.eval.human.blind`**：补“Arena 类平台存在数据访问与选择偏差，需公开抽样/去重与利益冲突”；来源补 `leaderboard-illusion-2025`；`fair-evaluators-2023` 保留给裁判位置偏差。
- **`ev.eval.human.practice`**：补“人评与自动裁判的一致性需按任务/人群分层，样本高效人评是成本折中”；来源补 `sample-efficient-human-eval-2024`、`llm-judge-survey-2024`（已有）。
- **`ev.eval.judge.pipeline`**：补“2024–2026 裁判基准与元评估；单点/成对/参考引导的适用条件”；来源补 `judgebench-2024`、`rewardbench-2024`、`llm-judge-survey-2024`（已有）、`meta-judging-survey-2026`。
- **`ev.eval.judge.bias`**：补“长度控制（Length-Controlled AlpacaEval）与系统位置偏差研究（Judging the Judges）”；来源补 `length-controlled-alpacaeval-2024`、`judging-the-judges-2025`。
- **`ev.eval.judge.calibration`**：补“元评估与 IRT/PAC-Bayes 可靠性界限”；来源补 `judging-the-judges-2025`、`fairness-irt-2024`、`lamb-2026-pacbayes-llm-judges`（已有）。
- **`ev.eval.judge.validity`**：补“RLAIF/Self-Rewarding 回路与 RewardBench/RM-Bench 元评估”；来源补 `self-rewarding-2024`（已有）、`meta-rewarding-2024`、`rlaif-2023`（已有）、`rewardbench-2024`、`rewardbench2-2025`、`rm-bench-2024`。
- **`ev.eval.generation.dimensions`**：补“忠实性（上下文支持）与事实性（世界真实）在长文/摘要中的分离；精确率与召回权衡”；来源补 `longform-factuality-2024`、`faithbench-2024`、`ragtruth-2024`（已有）、`ifbench-2025`。
- **`ev.eval.generation.factuality`**：补“SAFE 搜索增强原子事实评估、FaithBench 摘要幻觉与 FActScore 的知识源/时间切点依赖”；来源补 `longform-factuality-2024`、`faithbench-2024`。
- **`ev.eval.generation.hallucination`**：补“语义熵（Nature 2024）与语义熵探针（2024）作为采样/隐状态不确定性路线；FaithBench 人类标注分歧”；来源补 `farquhar-2024-semantic-entropy`（已有）、`semantic-entropy-probes-2024`（已有）、`faithbench-2024`。
- **`ev.eval.generation.helpfulness`**：补“IFEval/IFBench 可验证指令遵循、WildBench 真实用户任务、Length-Controlled AlpacaEval 去偏、Rubrics as Rewards 结构化评分”；来源补 `ifeval-2023`、`ifbench-2025`、`wildbench-2024`、`length-controlled-alpacaeval-2024`、`rubrics-as-rewards-2025`；BLEU/ROUGE 局限改引 `geval-2023` 或指标元评估综述（**待核验**）。
- **`ev.eval.agent.environments`**：补“GAIA2 动态异步与时间约束、τ² 双控对话、WindowsAgentArena/AndroidWorld/VisualWebArena、Terminal-Bench 终端长程”；来源补 `gaia2-2026`、`tau2-bench-2025`（已有）、`windowsagentarena-2024`（已有）、`androidworld-2024`（已有）、`visualwebarena-2024`（已有）、`terminal-bench-2026`。
- **`ev.eval.agent.reliability`**：修正 GAIA 引用；补“τ² 与 GAIA2 的可靠性与异步动态条件”；来源补 `tau2-bench-2025`（已有）、`gaia2-2026`、`hal-2025`（已有）。
- **`ev.eval.agent.trajectory`**：补“Agent-as-a-Judge、AgentRewardBench 与 ProcessBench 的轨迹/步骤评判及人类一致性”；来源补 `agentrewardbench-2025`、`processbench-2024`、`agent-as-judge`（已有）、`trail-2025`（已有）；多 Agent keypoint 改为交叉引用 `agt.multi.eval`。
- **`ev.eval.agent.cost`**：补“成本—成功率 Pareto 与长程预算截断；部分完成/里程碑”；来源补 `hal-2025`（已有）、`theagentcompany-paper`（已有）、`terminal-bench-2026`。
- **`ev.eval.rag.retrieval`**：补“推理密集型检索 BRIGHT、端到端检索质量 eRAG、重排综述”；来源补 `bright-2024`（已有）、`erag-2024`（已有）、`rerank-survey-2025`（已有）。
- **`ev.eval.rag.faithfulness`**：补“RAGTruth 人工标注幻觉语料、RAGBench 可解释基准、claim 级支持”；来源补 `ragtruth-2024`（已有）、`ragbench-2024`（已有）。
- **`ev.eval.rag.endtoend`**：补“RAGBench/TREC RAG 真实查询与人工判断、MultiHop-RAG 多跳、CRUD-RAG 中文”；来源补 `ragbench-2024`（已有）、`trec-rag`（已有）、`multihop-rag-2024`（已有）、`crud-rag-2024`（已有）。
- **`ev.eval.rag.domain`**：把生产监控移出或写成交叉引用 `app.rag.production`/`app.rag.eval`；来源补 `trec-rag`（已有）、`multihop-rag-2024`（已有）、`ragtruth-2024`（已有）、`crud-rag-2024`（已有）。
- **`ev.eval.safety.risk`**：补“危险能力（WMDP）与过度拒答/双向度量”；来源补 `wmdp-2024`、`salad-bench-2024`、`or-bench-2024`、`xstest-2023`（已有）、`safety-cases-frontier-2024`。
- **`ev.eval.safety.bench`**：补“StrongREJECT 修复空越狱、OR-Bench 过度拒答、SALAD-Bench 层级安全分类、AgentHarm Agent 安全”；来源补 `strongreject-2024`、`or-bench-2024`、`salad-bench-2024`、`agentharm-2024`（已有）。
- **`ev.eval.safety.redteam`**：补“2024–2026 Agent 红队基准、安全案例与动态安全案例；自动攻击细节交叉引用 `ev.safe.attack`”；来源补 `agentharm-2024`（已有）、`safety-cases-frontier-2024`、`dynamic-safety-cases-2024`、`pair-2023`（已有）、`manyshot-2024`（已有）。
- **`ev.eval.safety.asr`**：补“StrongREJECT 细粒度评分与 AgentHarm 多轮 Agent 危害；多模态 MM-SafetyBench、过度拒答 OR-Bench”；来源补 `strongreject-2024`、`agentharm-2024`（已有）、`mmsafetybench-2023`（已有）、`or-bench-2024`、`wildguard-2024`（已有）；多语言安全基准**待核验**。
- **`ev.eval.stats.ci`**：补“IRT/锚题降方差与区间校准”；来源补 `errorbars-2024`（已有）、`tinybenchmarks-2024`、`fairness-irt-2024`。
- **`ev.eval.stats.compare`**：补“配对 bootstrap/McNemar 与自适应评测下的成对比较”；来源补 `errorbars-2024`（已有）、`fairness-irt-2024`、`deep-cat-2025`。
- **`ev.eval.stats.multiple`**：补“排行榜并列与选择偏差的统计解释”；来源补 `leaderboard-illusion-2025`、`betterbench-2024`。
- **`ev.eval.stats.report`**：补“报告误差棒、区间、原始输出与基准审计/预注册”；来源补 `errorbars-2024`（已有）、`betterbench-2024`、`leaderboard-illusion-2025`、`lamb-2026-pacbayes-llm-judges`（已有）。

### `requires` / `related`、storyline 与 paths 建议

- `ev.eval.context`（新）：`requires: ["ev.eval.benchmarks", "ev.eval.stats"]`；`related: ["core.reasoning.limits", "core.reasoning.cot", "app.rag.eval", "app.prompt.context", "ev.eval.judge"]`。
- `ev.eval.judge`：`related` 增加 `core.posttrain.reward`（已有，保留并明确边界）与 `ev.res.stats`；`required` 保持 `ev.eval.human`。
- `ev.eval.stats`：`requires` 保持 `fnd.ml.statistics`；`related` 增加 `ev.eval.context`、`ev.eval.judge`（新增单元 `stats.adaptive` 与裁判/IRT 交叉）。
- `ev.eval.agent`：`related` 保持 `agt.harness.eval`、`agt.multi.eval`、`ev.eval.stats`、`ev.safe.agent`；建议在 `ev.eval.agent` summary 中明确“本主题讲基准设计与测量口径，harness 实现/编排/回归归 `agt.*`”。
- `ev.eval.rag`：`related` 保持 `app.rag.eval`、`app.rag.hybrid`、`app.rag.grounded`、`ev.eval.judge`；summary 或首单元补“与 `app.rag.eval` 的边界：本主题讲测量定义/指标效度与组件归因，应用评测集与线上监控归 `app.rag.eval`”。
- `ev.eval.safety`：`related` 保持 `ev.safe.attack`、`ev.safe.harm`、`ev.safe.defense`、`ev.eval.judge`；`ev.safe.harm/attack/defense` 负责分类、攻击与防御机制，本主题只讲测量与红队评估协议。
- `story.ev.eval` 更新：在 `breakthrough`/`divergence`/`mainstream`/`open` 节点加入 `ev.eval.context`；在 `mainstream` 节点补 `ev.eval.judge` 的 reward 分支与 `ev.eval.stats` 的 IRT/自适应分支；`frontier` 阶段补 HLE/FrontierMath/ARC-AGI-2、GAIA2/τ²/Terminal-Bench、JudgeBench/RewardBench、LongBench v2/BABILong、Leaderboard Illusion/BetterBench；`story.ev.eval.sources` 追加 `hle-2025`、`frontiermath-2024`、`leaderboard-illusion-2025`、`longbench-v2-2024`、`betterbench-2024`、`judgebench-2024`。
- `paths.json`：
  - `eval-safety` 路径 `eval-method` 阶段加入 `ev.eval.context`（长上下文评估方法），`eval-theory` 阶段可加 `ev.eval.theory`（含 repro 单元概念）与 `ev.eval.stats`；`domain-eval` 保持 `ev.eval.rag`/`ev.eval.safety`。
  - `agent-app` 的 `product-eval`、`agent-harness` 的 `eval-observability`：在 nodes 中保留 `ev.eval.agent`，补 `ev.eval.context`? 不建议（避免污染 Agent 路径）；改为在路径说明中交叉引用 `agt.harness.eval` 与 `ev.eval.agent` 的边界。
  - `rag-search`、`llm-app`：若路径有评测阶段，建议链接 `ev.eval.rag` 的测量方法并指向 `app.rag.eval`/`app.product.eval` 的工程阶段，避免重复要求。
  - `posttraining` 的 `preference`/`alignment-behavior` 已引用 `ev.eval.human`/`ev.eval.judge`，可补 `ev.eval.judge.reward` 作为 reward model 评估单元；`multimodal` 的 `eval-deploy` 引用 `ev.eval.benchmarks`/`ev.eval.generation`，可补 `ev.eval.context`（长上下文多模态）但具体多模态能力仍归 `core.mm.eval`。
  - 无需改动 `paths.json` 的先修闭包之外的结构；更新后运行 `node scripts/recompute-path-prereqs.mjs` 确认 prerequisites 等于 closure。

### 六维 `outcomes` 与 `frontier` 建议

> 现有 `eval.json` 的 `ev.eval` 主题尚未写入 `outcomes`/`frontier`；下表给出每个主题至少 1 条“能力—可观察标准”与 2024+ 代表工作（type/年份）。

| 主题 | 建议 outcomes（能力—可观察标准） | 建议 frontier（2024+，type/年份） |
|---|---|---|
| `ev.eval.theory` | 能区分构念效度/内容效度/预测效度，并为给定基准画出“构念—任务—指标—误差”对应表；能审计一个基准的覆盖、难度分层、留出与版本化缺陷并给出修订清单 | `betterbench-2024`（NeurIPS 2024 Spotlight）；`leaderboard-illusion-2025`（预印本 2025）；`benchmarks-as-software-2026`（预印本 2026）；`evalsafetygap-2026`（预印本综述 2026）；`helm-2022`（预印本/会议 2022） |
| `ev.eval.benchmarks` | 能为“知识/推理/代码/事实/整体”选择合适基准，指出其饱和与污染风险，并说明为何不能把单一分数外推到部署；能计算一个基准的饱和区间与题目敏感性 | `gpqa-2023`（预印本 2023）；`mmlu-pro-2024`（NeurIPS 2024）；`hle-2025`（预印本 2025）；`frontiermath-2024`（预印本 2024）；`livecodebench-2024`（预印本 2024）；`terminal-bench-2026`（预印本 2026）；`gsm-symbolic-2024`（ICLR 2025，已有）；`mmmu-pro-2024`（ACL 2025） |
| `ev.eval.dynamic` | 能给出污染检测与缓解方案（时间切分/私有留出/动态换题/审计），并量化换题带来的可比性损失；能区分动态刷新与自适应测试的测量后果 | `arcagi2-2025`（预印本 2025）；`benchmark-contamination-survey-2024`（预印本综述 2024）；`benchmark-leakage-2024`（预印本 2024）；`livebench-2024`（ICLR 2025，已有）；`leaderboard-illusion-2025`（预印本 2025）；`benchmarks-as-software-2026`（预印本 2026） |
| `ev.eval.human` | 能设计含盲评/随机化/黄金题的人评协议，计算并解释 Cohen/Fleiss κ 与置信区间，说明样本量—一致性—成本权衡 | `arena-2024`（ICML 2024，已有）；`sample-efficient-human-eval-2024`（ACL 2025）；`judging-the-judges-2025`（AACL-IJCNLP 2025）；`leaderboard-illusion-2025`（预印本 2025） |
| `ev.eval.judge` | 能识别裁判的位置/冗长/自我偏好并用双向顺序、长度控制、跨模型评审去偏；能解释 JudgeBench/RewardBench 的元评估结果与适用边界 | `judgebench-2024`（ICLR 2025）；`rewardbench-2024`（预印本 2024）；`rewardbench2-2025`（ICLR 2026）；`rm-bench-2024`（预印本 2024）；`meta-judging-survey-2026`（预印本综述 2026）；`judging-the-judges-2025`（AACL-IJCNLP 2025）；`length-controlled-alpacaeval-2024`（COLM 2024）；`self-rewarding-2024`（ICML 2024，已有）；`se-judge-2025`（ISSTA 2025，已有） |
| `ev.eval.generation` | 能把“忠实性/事实性/有用性/指令遵循”分开度量并给出指标选择理由；能为长文事实性同时报告精确率/召回与校准，识别幻觉检测器的误报/漏报 | `longform-factuality-2024`（NeurIPS 2024）；`faithbench-2024`（预印本 2024）；`ifbench-2025`（NeurIPS 2025 D&B）；`ifeval-2023`（预印本 2023）；`wildbench-2024`（预印本 2024）；`rubrics-as-rewards-2025`（预印本 2025）；`farquhar-2024-semantic-entropy`（Nature 2024，已有）；`semantic-entropy-probes-2024`（预印本 2024，已有） |
| `ev.eval.agent` | 能为多轮/工具/终端/桌面任务设计终态断言、过程指标与成本报告；能解释 pass^k 与 pass@k 差异，并识别环境版本/预算/裁判对成功率的影响 | `gaia2-2026`（ICLR 2026 Oral）；`terminal-bench-2026`（预印本 2026）；`mle-bench-2024`（预印本 2024）；`agentrewardbench-2025`（预印本 2025）；`processbench-2024`（ACL 2025）；`eval-agent-survey-2025`（ACL Findings 2025）；`tau2-bench-2025`（预印本 2025，已有）；`hal-2025`（ICLR 2026，已有）；`swe-bench-pro-2025`（预印本 2025，已有） |
| `ev.eval.rag` | 能拆解检索/生成指标并设计 claim 级归因；能识别 RAGAS 类无参考指标在裁判/上下文长度下的偏差；能选择多跳/噪声/领域基准 | `ragchecker-2024`（NeurIPS 2024，已有）；`ragtruth-2024`（ACL 2024，已有）；`ragbench-2024`（预印本 2024，已有）；`bright-2024`（ICLR 2025，已有）；`erag-2024`（SIGIR 2024，已有）；`multihop-rag-2024`（COLM 2024，已有）；`trec-rag`（TREC 2024，已有）；`crag-benchmark-2024`（NeurIPS 2024 D&B，已有） |
| `ev.eval.safety` | 能指定攻击者能力/攻击预算/判定口径并计算带区间的 ASR；能同时报告有害生成、过度拒答与良性误拒，说明安全裁判的误判风险 | `strongreject-2024`（预印本 2024）；`or-bench-2024`（ICML 2025）；`salad-bench-2024`（ACL 2024 Findings）；`wmdp-2024`（预印本 2024）；`safety-cases-frontier-2024`（预印本 2024）；`dynamic-safety-cases-2024`（预印本 2024）；`agentharm-2024`（ICLR 2025，已有）；`harmbench-2024`（ICML 2024，已有）；`jailbreakbench-2024`（NeurIPS 2024 D&B，已有） |
| `ev.eval.stats` | 能对基准分数计算 bootstrap 置信区间、配对比较与多重比较校正，区分统计显著与实质差异；能用 IRT/自适应解释题目标定与样本效率 | `errorbars-2024`（预印本 2024，已有）；`tinybenchmarks-2024`（ICML 2024）；`fairness-irt-2024`（预印本 2024）；`deep-cat-2025`（Psychometrika 2026）；`irt-safety-2026`（预印本 2026）；`leaderboard-illusion-2025`（预印本 2025）；`betterbench-2024`（NeurIPS 2024 Spotlight） |

---

## 2024–2026 前沿与争议

1. **前沿基准从“知识广度”转向“专家封闭题/研究级/时间切分”**（`gpqa-2023` 预印本；`mmlu-pro-2024` NeurIPS 2024；`hle-2025` 预印本；`frontiermath-2024` 预印本；`livecodebench-2024` 预印本；`terminal-bench-2026` 预印本；`arcagi2-2025` 预印本）。争议：题目难度提升与样本量下降导致置信区间变宽；私有/封闭评测的可信度依赖审计与利益冲突披露（`leaderboard-illusion-2025`）。
2. **LLM 裁判进入“元评估”阶段**（`judgebench-2024` ICLR 2025；`rewardbench-2024` 预印本；`rewardbench2-2025` ICLR 2026；`rm-bench-2024` 预印本；`meta-rewarding-2024` 预印本；`meta-judging-survey-2026` 预印本综述）。争议：裁判在难例上是否真正可靠；奖励模型是否只学到风格/长度；多裁判聚合是否共享同源偏差。
3. **基准审计、污染与排行榜治理**（`benchmark-contamination-survey-2024` 预印本综述；`benchmark-leakage-2024` 预印本；`betterbench-2024` NeurIPS 2024 Spotlight；`leaderboard-illusion-2025` 预印本；`benchmarks-as-software-2026` 预印本；已有 `benchleaking-2026`）。争议：污染检测的灵敏度/特异度缺少统一基准；“私有测试”与排行榜数据访问不对称如何审计。
4. **长上下文评估成为独立测量问题**（`ruler-2024` COLM 2024；`longbench-v2-2024` 预印本；`infinitebench-2024` 预印本；`babilong-2024` NeurIPS 2024 D&B；`nolima-2025` ICML 2025；已有 `lost-middle-2023`、`longcontext-survey-2025`）。争议：合成 haystack 是否能代表真实任务；有效上下文长度是否被“字面匹配捷径”高估；位置偏差是否跨任务普适。
5. **心理测量与自适应评测进入 LLM 评估**（`tinybenchmarks-2024` ICML 2024；`fairness-irt-2024` 预印本；`deep-cat-2025` Psychometrika 2026；`irt-safety-2026` 预印本）。争议：IRT 的潜在变量与测量不变性假设在 LLM 题集上是否成立；自适应换题与可比性/泄露的冲突。
6. **安全评估走向标准化、Agent 化与安全案例**（`strongreject-2024` 预印本；`or-bench-2024` ICML 2025；`salad-bench-2024` ACL 2024 Findings；`wmdp-2024` 预印本；`safety-cases-frontier-2024` 与 `dynamic-safety-cases-2024` 预印本；已有 `agentharm-2024`、`xstest-2023`、`wildguard-2024`）。争议：ASR 口径不统一（空越狱、严重度、多轮/多语言/多模态）；安全案例是治理文档还是可证伪证据；过度拒答与安全目标的权衡。
7. **指令遵循、长文事实性与 rubrics 的自动评估**（`ifeval-2023` 预印本；`ifbench-2025` NeurIPS 2025 D&B；`longform-factuality-2024` NeurIPS 2024；`faithbench-2024` 预印本；`rubrics-as-rewards-2025` 预印本；已有 `farquhar-2024-semantic-entropy`）。争议：rubric 评分的可复现性/评分者间一致性；自动事实性评估的知识源偏差与召回缺失。
8. **Agent 评估走向动态、异步、长程与过程评判**（`gaia2-2026` ICLR 2026 Oral；`terminal-bench-2026` 预印本；`mle-bench-2024` 预印本；`agentrewardbench-2025` 预印本；`processbench-2024` ACL 2025；`eval-agent-survey-2025` ACL Findings；已有 `tau2-bench-2025`、`hal-2025`、`theagentcompany-paper`、`browsecomp-2025`、`deepresearch-bench-2025`）。争议：轨迹裁判是否可靠；成本/预算截断是否公平；环境版本与 harness 差异是否被误读为模型能力差异（`harness-leaderboard-audit-2026`）。
9. **评测工程与基准持续维护**（`lm-eval-harness-docs`；`lighteval-docs`；已有 `inspect-docs`、`helm-2022`；`benchmarks-as-software-2026`；`betterbench-2024`）。争议：统一 harness 是否真的统一了提示/解码；公开榜与私有评测的透明度；版本升级造成的纵向断裂。

---

## 来源核验

**说明**：新来源规格 `output/authoring/eval-sources-eval.json` 的 48 条均在 2026-12-25 经 `https://arxiv.org/abs/<id>`（或官方仓库 README）核对标题、首作者/日期、comments/journal_ref。除表中标注 venue 的条目外，其余均为 `arXiv preprint`；预印本不声称同行评议。以下每个 id 均在正文建议中被使用/建议绑定。

### 新来源（48 条）

| 新来源 id | arXiv / URL | 已核对标题（短） | 年份 | 核验方式 | 证据类型 / venue |
|---|---|---|---|---|---|
| `gpqa-2023` | 2311.12022 | GPQA: A Graduate-Level Google-Proof Q&A Benchmark | 2023 | abs 页 | 预印本（comments 未给 venue） |
| `hle-2025` | 2501.14249 | Humanity's Last Exam | 2025 | abs 页 | 预印本 |
| `frontiermath-2024` | 2411.04872 | FrontierMath: A Benchmark for Evaluating Advanced Mathematical Reasoning in AI | 2024 | abs 页 | 预印本 |
| `arcagi2-2025` | 2505.11831 | ARC-AGI-2: A New Challenge for Frontier AI Reasoning Systems | 2025 | abs 页 | 预印本 |
| `livecodebench-2024` | 2403.07974 | LiveCodeBench: Holistic and Contamination Free Evaluation of LLMs for Code | 2024 | abs 页 | 预印本 |
| `terminal-bench-2026` | 2601.11868 | Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces | 2026 | abs 页 | 预印本 |
| `gaia2-2026` | 2602.11964 | Gaia2: Benchmarking LLM Agents on Dynamic and Asynchronous Environments | 2026 | abs 页 + API comment | 会议（ICLR 2026 Oral） |
| `mmmu-pro-2024` | 2409.02813 | MMMU-Pro: A More Robust Multi-discipline Multimodal Understanding Benchmark | 2024 | abs 页 | 会议（ACL 2025 Main） |
| `mmlu-pro-2024` | 2406.01574 | MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark | 2024 | abs 页 | 会议（NeurIPS 2024） |
| `wildbench-2024` | 2406.04770 | WildBench: Benchmarking LLMs with Challenging Tasks from Real Users in the Wild | 2024 | abs 页 | 预印本 |
| `judgebench-2024` | 2410.12784 | JudgeBench: A Benchmark for Evaluating LLM-based Judges | 2024 | abs 页 | 会议（ICLR 2025） |
| `rewardbench-2024` | 2403.13787 | RewardBench: Evaluating Reward Models for Language Modeling | 2024 | abs 页 | 预印本（comments 无 venue） |
| `rewardbench2-2025` | 2506.01937 | RewardBench 2: Advancing Reward Model Evaluation | 2025 | abs 页 | 会议（ICLR 2026，journal_ref） |
| `rm-bench-2024` | 2410.16184 | RM-Bench: Benchmarking Reward Models of Language Models with Subtlety and Style | 2024 | abs 页 | 预印本 |
| `meta-rewarding-2024` | 2407.19594 | Meta-Rewarding Language Models: Self-Improving Alignment with LLM-as-a-Meta-Judge | 2024 | abs 页 | 预印本 |
| `meta-judging-survey-2026` | 2601.17312 | Meta-Judging with Large Language Models: Concepts, Methods, and Challenges | 2026 | abs 页 | 预印本综述 |
| `judging-the-judges-2025` | 2406.07791 | Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge | 2025 | abs 页 | 会议（AACL-IJCNLP 2025） |
| `length-controlled-alpacaeval-2024` | 2404.04475 | Length-Controlled AlpacaEval: A Simple Way to Debias Automatic Evaluators | 2024 | abs 页 | 会议（COLM 2024） |
| `benchmark-contamination-survey-2024` | 2406.04244 | Benchmark Data Contamination of Large Language Models: A Survey | 2024 | abs 页 | 预印本综述 |
| `benchmark-leakage-2024` | 2404.18824 | Benchmarking Benchmark Leakage in Large Language Models | 2024 | abs 页 | 预印本 |
| `betterbench-2024` | 2411.12990 | BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices | 2024 | abs 页 | 会议（NeurIPS 2024 Spotlight） |
| `leaderboard-illusion-2025` | 2504.20879 | The Leaderboard Illusion | 2025 | abs 页 | 预印本 |
| `benchmarks-as-software-2026` | 2611.08417 | Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks | 2026 | abs 页 | 预印本 |
| `tinybenchmarks-2024` | 2402.14992 | tinyBenchmarks: evaluating LLMs with fewer examples | 2024 | abs 页 | 会议（ICML 2024） |
| `fairness-irt-2024` | 2411.02414 | Fairness Evaluation with Item Response Theory | 2024 | abs 页 | 预印本 |
| `deep-cat-2025` | 2502.19275 | Deep Computerized Adaptive Testing | 2025 | abs 页 | 期刊（Psychometrika 2026，journal_ref） |
| `irt-safety-2026` | 2608.05086 | Item Response Theory for AI Safety | 2026 | abs 页 | 预印本 |
| `strongreject-2024` | 2402.10260 | A StrongREJECT for Empty Jailbreaks | 2024 | abs 页 | 预印本 |
| `or-bench-2024` | 2405.20947 | OR-Bench: An Over-Refusal Benchmark for Large Language Models | 2024 | abs 页 | 会议（ICML 2025） |
| `salad-bench-2024` | 2402.05044 | SALAD-Bench: A Hierarchical and Comprehensive Safety Benchmark for Large Language Models | 2024 | abs 页 | 会议（ACL 2024 Findings） |
| `wmdp-2024` | 2403.03218 | The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning | 2024 | abs 页 | 预印本 |
| `safety-cases-frontier-2024` | 2410.21572 | Safety cases for frontier AI | 2024 | abs 页 | 预印本 |
| `dynamic-safety-cases-2024` | 2412.17618 | Dynamic safety cases for frontier AI | 2024 | abs 页 | 预印本 |
| `longbench-v2-2024` | 2412.15204 | LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks | 2024 | abs 页 | 预印本 |
| `infinitebench-2024` | 2402.13718 | ∞Bench: Extending Long Context Evaluation Beyond 100K Tokens | 2024 | abs 页 | 预印本 |
| `babilong-2024` | 2406.10149 | BABILong: Testing the Limits of LLMs with Long Context Reasoning-in-a-Haystack | 2024 | abs 页 | 会议（NeurIPS 2024 D&B） |
| `longform-factuality-2024` | 2403.18802 | Long-form factuality in large language models | 2024 | abs 页 | 会议（NeurIPS 2024） |
| `ifeval-2023` | 2311.07911 | Instruction-Following Evaluation for Large Language Models | 2023 | abs 页 | 预印本 |
| `ifbench-2025` | 2507.02833 | Generalizing Verifiable Instruction Following | 2025 | abs 页 | 会议（NeurIPS 2025 D&B） |
| `faithbench-2024` | 2410.13210 | FaithBench: A Diverse Hallucination Benchmark for Summarization by Modern LLMs | 2024 | abs 页 | 预印本 |
| `rubrics-as-rewards-2025` | 2507.17746 | Rubrics as Rewards: Reinforcement Learning Beyond Verifiable Domains | 2025 | abs 页 | 预印本 |
| `agentrewardbench-2025` | 2504.08942 | AgentRewardBench: Evaluating Automatic Evaluations of Web Agent Trajectories | 2025 | abs 页 | 预印本 |
| `processbench-2024` | 2412.06559 | ProcessBench: Identifying Process Errors in Mathematical Reasoning | 2024 | abs 页 | 会议（ACL 2025） |
| `mle-bench-2024` | 2410.07095 | MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering | 2024 | abs 页 | 预印本 |
| `eval-agent-survey-2025` | 2503.16416 | Survey on Evaluation of LLM-based Agents | 2025 | abs 页 | 会议（ACL Findings） |
| `sample-efficient-human-eval-2024` | 2404.08008 | Sample-Efficient Human Evaluation of Large Language Models via Maximum Discrepancy Competition | 2024 | abs 页 | 会议（ACL 2025） |
| `lm-eval-harness-docs` | https://github.com/EleutherAI/lm-evaluation-harness | Language Model Evaluation Harness | 2026 | GitHub README | 官方文档（EleutherAI） |
| `lighteval-docs` | https://github.com/huggingface/lighteval | Lighteval: a lightweight LLM evaluation toolkit | 2026 | GitHub README | 官方文档（Hugging Face） |

### 关键复用来源（已在 `sources.json`，本次未入新规格）

`self-rewarding-2024`、`gsm-symbolic-2024`、`benchleaking-2026`、`llm-judge-survey-2024`、`lamb-2026-pacbayes-llm-judges`、`rlaif-2023`、`semantic-entropy-probes-2024`、`farquhar-2024-semantic-entropy`、`abstentionbench-2025`、`ruler-2024`、`nolima-2025`、`longcontext-survey-2025`、`lost-middle-2023`、`inspect-docs`、`anthropic-develop-tests`、`bright-2024`、`erag-2024`、`rerank-survey-2025`、`ragtruth-2024`、`ragbench-2024`、`multihop-rag-2024`、`crud-rag-2024`、`trec-rag`、`crag-benchmark-2024`、`harmbench-2024`、`jailbreakbench-2024`、`agentharm-2024`、`agentdojo-2024`、`xstest-2023`、`wildguard-2024`、`mmsafetybench-2023`、`pair-2023`、`manyshot-2024`、`agent-as-judge`、`trail-2025`、`browsergym-2024`、`tau2-bench-2025`、`windowsagentarena-2024`、`androidworld-2024`、`visualwebarena-2024`、`theagentcompany-paper`、`hal-2025`、`swe-bench-pro-2025`、`swe-rebench-2025`、`openai-swebench-verified`、`browsecomp-2025`、`deepresearch-bench-2025`、`deepresearch-bench-ii-2026`、`replan-benchmark-2026`、`harness-leaderboard-audit-2026`、`psychometric-judge-2026`、`se-judge-2025`、`self-preference-2024`、`fair-evaluators-2023`、`arena-2024`、`mtbench-2023`、`geval-2023`、`errorbars-2024`、`dror-2018`、`koehn-2004`、`lakens-2013`、`asa-pvalue-2016`、`statsmodels-fleiss`、`sklearn-cohen`、`statsmodels-multipletests`、`helm-2022`、`mmlu-2020`、`arc-2018`、`bigbench-2022`、`cobbe-2021-verifier`、`math-2021`、`humaneval-2021`、`mbpp-2021`、`truthfulqa-2021`、`simpleqa-2024`、`factscore-2023`、`selfcheckgpt-2023`、`halueval-2023`、`hallucination-survey-2022`、`ragas-2023`、`ares-2023`、`ragchecker-2024`、`beir-2021`、`mteb-2022`、`livebench-2024`、`arcagi-2019`、`agentbench`、`webarena-2023`、`gaia-2023`、`osworld-2024`、`redteam-lm-2022`、`redteam-harms-2022`、`ethical-social-risks-2021`、`eval-survey-2023`、`evalsafetygap-2026`、`contamination-2023`。

---

## 已知误命中与待核验

- **误命中（已剔除，未写入 spec）**：
  - WebSearch 对 “Terminal-Bench arXiv” 返回 `2506.14868`；arXiv abs 页实际为 *Gravitational waves from b-EMRIs: Doppler shift and beaming, resonant excitation, helicity oscillations*（天体物理），不是 Terminal-Bench；真实 Terminal-Bench 论文经 API/abs 核对为 `2601.11868`（2026）。
  - 猜测 `2403.18337` 为 RewardBench，abs 页实为 *Macroscale fracture surface segmentation via semi-supervised learning...*；真实 RewardBench 为 `2403.13787`。
  - 猜测 `2403.07304` 为 WorkArena，abs 页实为 *Lumen: Unleashing Versatile Vision-Centric Capabilities of Large Multimodal Models*；WorkArena 真实为 `2403.07718`（本次未入 spec）。
  - 猜测 `2501.08913` 为 Terminal-Bench，abs 页实为 *GenAI Content Detection Task 3...*。
  - 猜测 `2409.18425` 为 “Judging with Many Minds”，abs 页实为 *Diffusive Shock Acceleration Efficiencies for Weak ICM Shocks...*（天体物理）；未采用。
- **待核验（未写入 spec，正文前需另行核验）**：
  - 多语言安全评估代表基准（如 M-ALERT / MultiJail / SafetyPrompts 等）的准确 arXiv 号与年份；
  - ICC / Krippendorff α 与 κ 的 prevalence 效应的原始方法学文献；
  - 构念效度/心理测量标准的权威文献（如教育测量标准、APA/AERA 标准）；
  - LLM 概率校准综述（ECE/Brier/温度缩放）的 2024+ 综述来源；
  - BLEU/ROUGE 与人类判断相关性的指标元评估综述；
  - GPQA 的会议录用状态：abs 页 comments 未给出 venue，故按 `arXiv preprint` 处理；
  - `evalsafetygap-2026` 作为 `ev.eval` 多处理论依据的适用范围：它是 evaluation-safety failures 综述/框架（预印本，2026），不应外推为统计功效、私有集或生命周期的一般证据；
  - `psychometric-judge-2026` 的 AACL-IJCNLP 2026 状态来自既有 `sources.json` 的 venue 字段，本次未另行打开会议页面复核；
  - `openai-swebench-verified` 是 OpenAI 官方博客/技术报告（非同行评议），引用时应标注技术报告而非论文。
