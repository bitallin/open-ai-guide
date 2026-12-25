# ev.res 调研笔记（科学研究方法与实验理论）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/eval.json` 的 `ev.res` 分支（8 主题 / 32 单元，逐条读取 summary / keypoints / requires / related / sources）；`src/data/knowledge/sources.json` 全量 1,369 条中绑定到 `ev.res` 的 37 条来源及全库 id/标题/年份去重检查；`storylines.json` 的 `story.ev.res`；`paths.json` 中引用 `ev.res.*` 的路径（`researcher`、`eval-safety`、`alignment-research`、`foundations`、`pretraining`、`data`、`posttraining`、`rl`、`ai-infra`）；`docs/design/11-theory-content-standard.md`、`docs/eval-theory/content-brief.md` 与 `docs/agents-theory/research/agt.multi.md`。
- 检索工具与可用性：`scripts/arxiv.py` 在批量查询时返回 HTTP 429，逐条核验改用 `https://arxiv.org/abs/<id>` 页面元数据（`citation_title`、`citation_date`、`citation_author`、comments、journal-ref）和 arXiv HTML 检索页（`arxiv.org/search`，按提交日期倒序核对标题/日期）；期刊/会议 DOI 用 Crossref API 复核（REFORMS、Kapoor、Egger、Duval-Tweedie、Virtual Lab）；官方文档/报告用 `curl` 核对页面标题、日期与正文片段（US Copyright Office、International AI Safety Report、EUR-Lex）。通用 WebSearch 返回过 `arXiv:xxxx.xxxxx` 形式占位结果，**未采用**；所有 arXiv 号均以上述一手元数据为准。
- 证据标记：**已核对** = arXiv abs 页或 DOI/官方页面返回与标题、日期、作者一致；**摘要/元数据核对** = 读取了 abs 元数据与 comment/journal_ref，未全文精读；**待核验** = 仅二手线索或未能访问一手页面，不进入 spec、不作为建议的唯一依据。
- 本笔记对应来源规格：`output/authoring/eval-sources-res.json` 仅收录 `sources.json` 中尚不存在的 50 条候选新来源（含 2 篇经典方法论文与 1 篇 Nature 论文、2 份官方报告）。`sources.json` 已存在且可直接复用的来源（不重复入 spec）：`dclm-2024`、`eu-ai-act-2024`、`gpt4o-2024`、`errorbars-2024`、`evalsafetygap-2026`、`frauen-2026-causal-llm`、`observational-scaling-2024`、`inference-optimal-2024`、`beyond-horizon-2024`、`precision-scaling-2024`、`monkeys-2024`、`s1-2025`、`kimi-k15-2025`、`dapo-2025`、`upcycling-2025`、`livebench-2024`、`contamination-2023`、`benchleaking-2026`、`self-preference-2024`、`llm-judge-survey-2024`、`psychometric-judge-2026`、`sglang-deterministic-blog`、`power-hungry`、`neurips-repro`、`oci-image-spec`、`mlperf-training`、`mlperf-inference`、`neurips-ethics`、`neurips-paper-checklist`、`icmje`、`openreview-docs`、`commonrule-2018`、`apa-ethics`、`prisma-2020`、`cochrane-handbook`、`grade-2008`、`keshav-2007`。

---

## 现有覆盖评估

### 总体判断

现有 `ev.res` 以「问题/假设 → 对照与消融 → 统计推断 → 可复现性 → 论文/模型卡/数据卡 → 文献与证据分级 → 小规模外推 → 伦理审稿」组织，8 主题、32 单元（每主题 4 单元），概念骨架完整，经典来源（Kaplan、Chinchilla、Mirage、ASA、Dice/PRISMA、Cochrane、GRADE、Model Cards、Datasheets）基本准确，未见伪造来源或明显数字错误。主要问题有四类：

1. **2024–2026 证据断层**：12 个单元的全部绑定来源早于 2024 年（见下表），且相当多单元为 2 条经典来源；这不符合正文每单元至少 1 条 2024+ 来源的硬性要求。
2. **两个大主题缺失**：**AI 驱动的科研自动化**（MLE-bench、RE-Bench、PaperBench、AI Scientist、Co-Scientist、AstaBench 等）与**元科学/科研诚信/泄漏**（Kapoor & Narayanan、REFORMS、CORE-Bench、论文工厂、引用幻觉、同行评审危机）在当前 8 主题中完全没有对应主题或单元；仅在 `repro.crisis`、`literature` 和 `ethics.review` 中以一句话带过。
3. **方法学前沿缺口**：缺因果识别/准实验设计、方差分解与多宇宙/规格曲线、测试时/RL 缩放与能力预测、计算可复现性审计与能耗核算、系统卡/训练数据版权/发布合规。
4. **来源绑定与论证错位**：`evalsafetygap-2026` 是一篇“LLM 评估—安全失败”综述，却被用于支撑预注册、混杂控制、LLM 辅助文献阅读与引用核验等一般方法论点；`ml-repro-checklist` 被用于数据文档与随机化设计，替代了更直接的 Datasheets/REFORMS/数据卡来源。`ev.res.stats.multiple` 唯一 2024+ 来源是 `statsmodels` 文档，缺研究级证据。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `ev.res.method` | 中高 | 好问题、竞争假设、可证伪、预注册与常见谬误；SEP/ASA 来源稳妥 | `hypothesis`、`falsify` 无 2024+ 来源；`evalsafetygap-2026` 与预注册/假设论点不匹配；缺“AI 生成假设/研究想法”和注册报告/多宇宙预注册；缺 REFORMS 报告规范 |
| `ev.res.experiment` | 中高 | 对照、预算匹配、消融/因子设计、基线公平与内外效度完整 | `control`、`ablation` 无 2024+ 来源；缺因果识别与准实验、干扰/整群随机化、harness/评测脚本披露；`confound` 用 `evalsafetygap-2026` 支撑混杂论点偏弱 |
| `ev.res.stats` | 中 | 估计/bootstrap、检验、效应量/功效、多重比较框架清楚 | `test`、`effect` 无 2024+；缺方差分解（模型/种子/提示/题目/裁判）、多宇宙/规格曲线、等效性/ROPE、AI 裁判聚合设计；与 `ev.eval.stats.report` 边界需写清 |
| `ev.res.repro` | 中高 | 种子/确定性、配置版本、实验追踪、复现危机与清单完整 | `determinism`/`config`/`tracking` 依赖 2024 文档但缺 token 级非确定性、harness 披露、审计基准；`crisis` 未绑定 CORE-Bench/REPRO-Bench/LLM-SE 复现危机；能耗/算力核算完全缺位（`power-hungry` 已存在未绑定） |
| `ev.res.artifact` | 中高 | 论文/模型卡/数据卡/许可四单元结构清晰 | `model`、`data` 无 2024+；缺系统卡、EU AI Act、USCO 训练数据版权、Model Openness Framework、DataComp-LM 数据透明度；AI 辅助写作披露未落到 unit；供应链仅泛谈 |
| `ev.res.literature` | 中高 | PRISMA 2020、Cochrane 2024、GRADE、三遍阅读法齐备 | 缺 LLM 辅助系统综述筛选（LLM4SCREENLIT、PaperQA2）、发表偏倚定量检验（Egger/trim-and-fill）；`read` 用 `evalsafetygap-2026` 支撑 LLM 辅助阅读与幻觉引用，来源错位；缺 living review/引用核对 |
| `ev.res.scaling` | 中 | 缩放律、计算最优、涌现争议、代理指标/迁移框架完整 | `laws`、`compute`、`emergent` 无 2024+；缺测试时/推理缩放、RL 缩放、precision/observational scaling、训练时程、能力预测与预测不确定性；`emergent` 无 2024+ 直接来源（只有 `errorbars-2024` 可作指标不确定性补充） |
| `ev.res.ethics` | 中高 | IRB/知情同意、数据许可、双重用途、署名/COI/审稿四单元完整 | `human` 无 2024+ 且缺 LLM 人类受试者/社区同意；`dualuse` 缺 International AI Safety Report 2025 等 2025 报告；`review` 缺同行评审危机与 LLM 辅助审稿实证；`data` 缺 USCO 版权与 EU AI Act；开放科学/预印本/注册报告未与审稿单元贯通 |

### 具体错误、过时与证据不匹配项

- **仅 pre-2024 来源的 12 个单元**：`ev.res.method.hypothesis`、`ev.res.method.falsify`、`ev.res.experiment.control`、`ev.res.experiment.ablation`、`ev.res.stats.test`、`ev.res.stats.effect`、`ev.res.artifact.model`、`ev.res.artifact.data`、`ev.res.scaling.laws`、`ev.res.scaling.compute`、`ev.res.scaling.emergent`、`ev.res.ethics.human`。
- **单来源或脆弱来源**：`ev.res.repro.tracking`（`wandb-docs`+`ml-repro-checklist`，无独立审计证据）、`ev.res.scaling.laws`（仅 2 篇 2020/2022 经典）、`ev.res.experiment.control`/`ablation`（`nist-handbook` 2012 + 2020 清单，无 2024+ 实验方法研究）、`ev.res.ethics.human`（APA 2017 + Common Rule 2018，无 AI 时代人类受试者指引）。
- **来源—论点不匹配**：`ev.res.method.question`、`ev.res.method.hypothesis`、`method.falsify` 的部分论点引用 `sep-scientific-method`/`ml-repro-checklist` 尚可，但 `evalsafetygap-2026` 是一篇评估—安全失败综述，不能单独支撑“预注册/文献基准审计/实验混杂”这类方法学主张；`ev.res.literature.read` 用 `evalsafetygap-2026` 支撑“LLM 辅助综述与 hallucinated citation”也不直接，应改用 `paperqa2-2024`、`llm4screenlit-2025`、`phantom-references-2026`。
- **过时表述/范围过宽**：
  - `ev.res.artifact.model` 仍只引 Model Cards 2018 与 GPT-4 2023 报告，未反映 2024–2026 系统卡（`gpt4o-2024` 已在库）、EU AI Act GPAI 文档义务与训练数据版权（USCO 2025）。
  - `ev.res.artifact.data` 用 `ml-repro-checklist` 支撑“个人数据、同意、许可、版本、去重、污染检查”，更直接来源应为 `datasheets-2018`+`dclm-2024`+USCO/EU AI Act。
  - `ev.res.scaling.laws`/`compute` 未纳入 `observational-scaling-2024`、`inference-optimal-2024`、`beyond-horizon-2024`、`precision-scaling-2024`（均已在库），导致“小规模拟合外推”讨论停在 2022 年。
  - `ev.res.scaling.emergent` 只引 Wei 2022 与 Schaeffer 2023，未纳入 2024+ 指标不确定性/评测方差证据（可绑 `errorbars-2024`），也没有 2024+ 直接“涌现”综述（标为待核验）。
  - `ev.res.literature.synthesis` 未包含 Egger 检验与 trim-and-fill，导致“发表偏倚”停留在概念层，缺可操作统计方法来源。
  - `ev.res.ethics.review` 只覆盖署名/COI/审稿规范，缺同行评审危机与 LLM 辅助审稿的实证评估（`2412.01708`、`2502.11193`、`2512.22145`）。
  - `ev.res.experiment.ablation` 的“因子设计比一次只改一个变量更高效”表述过强：因子设计能估交互但样本量与实现成本更高，应改为“在可承受运行数下更高效，且需报告交互与多重比较”。
- **统计边界**：`ev.res.stats` 与 `ev.eval.stats`、`fnd.ml.statistics` 有内容靠近；现有 `ev.res.stats` 没有复制指标公式，但新增方差分解/多宇宙单元需明确只讲研究设计与推断流程，指标定义和校准归 `ev.eval.theory`/`ev.eval.stats`，数学推导归 `fnd.ml.statistics`。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增主题 `ev.res.automation`（5 单元） | P0 | 新主题 | 2024–2026 最大空白：自动研究 Agent 的基准、端到端系统、想法生成、验证与治理均无覆盖 |
| 新增主题 `ev.res.integrity`（4 单元） | P0 | 新主题 | 泄漏/污染、论文工厂、引用幻觉、同行评审危机与可疑研究实践缺系统位置 |
| 新增单元 `ev.res.experiment.causal` | P1 | 新单元 | 研究设计因果识别、准实验、干扰与敏感性分析缺口；与 `fnd.ml.causal` 明确分层 |
| 新增单元 `ev.res.stats.variance` | P0 | 新单元 | 方差分解、多宇宙/规格曲线、AI 裁判聚合、功效与等效性缺可操作单元 |
| 新增单元 `ev.res.repro.audit` | P0 | 新单元 | 计算可复现性基准、非确定性推理、harness 披露、容器/锁文件与能耗核算缺位 |
| 新增单元 `ev.res.scaling.forecast` | P1 | 新单元 | 测试时/RL 缩放、推理成本与能力预测是 2024–2026 主线，现有四单元停在预训练缩放 |
| 既有 8 主题增补 2024+ 来源与要点 | P0 | 既有单元增补 | 12 个单元无 2024+ 来源；多个单元只有经典来源或来源错位 |
| 更新 `requires`/`related`、storyline 与 paths | P1 | 结构/路径 | 新主题需挂接 researcher/eval-safety/alignment-research 与故事线 |
| 六维 `outcomes`/`frontier` 增补 | P1 | 六维 | 用能力—可观察标准与 2024+ 代表工作约束新主题 |
| 心理测量/IRT 归属 `ev.eval.theory`（跨引） | P1 | 边界建议 | 避免在 `ev.res` 重复测量理论；只在 `ev.res.stats` 做交叉引用与来源共享 |

### 新增主题 1：`ev.res.automation`（AI 驱动的科研自动化与自动发现）

- 建议 id：`ev.res.automation`
- 建议 title：AI 驱动的科研自动化与自动发现
- 建议 summary：LLM Agent 开始承担文献调研、想法生成、实验执行、论文写作与评审。主题覆盖研究代理基准、端到端发现系统、假设与新颖性评估、验证/复现，以及人类监督与披露；核心张力是自动化吞吐与证据可信度——基准分数、论文产出与真实科学贡献之间仍需可审计的验证链。
- 建议 requires：`ev.res.method`、`ev.res.experiment`、`ev.res.repro`
- 建议 related：`agt.harness.research`、`ev.res.integrity`、`ev.res.artifact`、`ev.res.ethics`、`ev.eval.agent`、`ev.res.literature`
- 建议主题 sources：`mle-bench-2024`、`rebench-2024`、`paperbench-2025`、`ai-scientist-2024`、`coscientist-2025`、`astabench-2025`、`corebench-2024`、`integritybench-2026`

#### 单元 1：`ev.res.automation.benchmarks`（研究代理基准：ML 工程与科学发现）

- 建议 title：研究代理基准：ML 工程与科学发现
- summary：研究代理基准把开放科研任务转成可评分环境，从 Kaggle ML 工程（MLE-bench）、ML 研究流程（MLAgentBench、MLGym）、AI R&D 预算任务（RE-Bench）、数据驱动科学发现（ScienceAgentBench）到完整科研套件（AstaBench）。核心问题是任务真实性、评分器效度、人工基线、算力/时间预算与训练集污染。
- keypoints：
  1. 基准需说明任务来源、环境可执行性、评分器（单元测试、隐藏 rubric、专家评审）与人工/专家基线，否则分数不可解释；
  2. MLE-bench 用 Kaggle 竞赛与奖牌基线、RE-Bench 用专家时间/算力预算、AstaBench 用多任务套件，分别量 ML 工程、R&D 与科研工作流能力；
  3. 必须报告时间、token、工具调用与算力预算；不控预算的 Agent 排名会被“更多尝试/更多采样”混淆；
  4. 污染与训练集泄漏是核心威胁：需检查任务/答案是否进入预训练与后训练，并使用留出/动态任务；
  5. 评分器鲁棒性与人工复核：自动 rubric 与 LLM 评审需校准，避免把格式合规或评审偏差当科学能力。
- 建议 sources：`mle-bench-2024`、`mlagentbench-2023`、`rebench-2024`、`scienceagentbench-2025`、`mlgym-2025`、`astabench-2025`、`evalsafetygap-2026`（评估失败边界）
- 边界：只讲科研任务基准及预算/评分设计；通用 Agent 环境基准归 `ev.eval.agent`，深度研究 Agent 评测归 `agt.harness.research.eval`，统计比较归 `ev.res.stats`。

#### 单元 2：`ev.res.automation.end2end`（端到端发现系统：从假设到实验闭环）

- 建议 title：端到端发现系统：从假设到实验闭环
- summary：端到端系统把想法生成、代码/实验执行、结果分析与论文写作连成闭环：AI Scientist 及其 v2 用 agentic tree search 自动生成与评审论文，Co-Scientist 以多 Agent 辩论生成并验证生物医学假设，Virtual Lab 让 Agent 设计纳米抗体并进入湿实验验证。关键是区分“可运行流水线”与“产生可靠科学发现”。
- keypoints：
  1. 端到端闭环包括假设/计划、实验实现、结果解释、写作与内部评审，每一环都会传播错误；
  2. AI Scientist 类系统证明可以低成本产出完整论文草稿，但新颖性、正确性与评审可靠性需独立验证；
  3. Co-Scientist 用多 Agent 生成—辩论—排序—验证，展示假设空间扩展与湿实验闭环的可行路径；
  4. Virtual Lab 用专家评审与实验验证连接计算假设和真实实验，说明“干实验 + 湿实验”联合验证的重要性；
  5. 端到端产出必须报告人工介入点、模型/工具版本、失败运行与验证方式；不把单次成功当通用发现能力。
- 建议 sources：`ai-scientist-2024`、`ai-scientist-v2-2025`、`coscientist-2025`、`virtual-lab-2025`、`paperbench-2025`
- 边界：本单元讲系统架构与验证范式；模型训练/推理效率归 `core`/`sys`；深度研究检索报告归 `agt.harness.research`；自动论文写作的伦理与披露归 `ev.res.automation.governance` 与 `ev.res.ethics.review`。

#### 单元 3：`ev.res.automation.hypothesis`（假设生成、想法评估与新颖性）

- 建议 title：假设生成、想法评估与新颖性
- summary：自动研究的核心不是写代码而是提出有价值且可检验的想法。AI Idea Bench、ResearchAgent 等评估想法生成与文献迭代，NoveltyBench 评估输出多样性与新颖性；难点是“新颖”与“可行/正确/重要”的权衡，以及用 LLM 评审想法时的偏差。
- keypoints：
  1. 想法评估需分开新颖性、可行性、正确性/可检验性、重要性与文献依据，不能压成单一“创意分”；
  2. 研究想法生成应基于文献检索与缺口定位，输出竞争假设和可证伪预测，而非只给标题；
  3. 多样性/新颖性指标（如 NoveltyBench 的语义多样性）与专家判断可能不一致，需报告指标定义与人工复核；
  4. LLM 评审会受表面表达、熟悉度与自我偏好影响，想法评分必须盲化、随机化并校准；
  5. 评估集应防污染与防“想法泄漏”：训练或提示中出现过的想法不能作为新颖性证据。
- 建议 sources：`ai-idea-bench-2025`、`noveltybench-2025`、`researchagent-2024`、`paperbench-2025`、`self-preference-2024`（已有）
- 边界：科学假设的哲学与可证伪性归 `ev.res.method`；文本多样性/创意评估指标归 `ev.eval.generation`；本单元只讲研究想法生成与评估设计。

#### 单元 4：`ev.res.automation.verification`（验证、复现与科学可信度）

- 建议 title：验证、复现与科学可信度
- summary：自动化系统可以生成大量看似合理的论文、代码与结论，验证成为瓶颈。PaperBench 评估 Agent 复制论文的能力，CORE-Bench/REPRO-Bench 评估计算与社会科学的可复现性判断，IntegrityBench 评估作为 co-scientist 的研究诚信；需要区分复现实验、验证结论与评估科学贡献。
- keypoints：
  1. 验证层级：代码可运行、结果可复现、结论可核对、主张与证据一致；不同层级需不同评分器；
  2. PaperBench 用 rubric 分解论文复制任务，CORE-Bench/REPRO-Bench 用可执行环境与真实论文检查复现判断；
  3. 自动验证器本身需被验证：rubric 覆盖、评审一致性、对抗样本与人工抽检缺一不可；
  4. 证据链审计：保存实验配置、日志、数据/模型版本与失败尝试，支持第三方复核；
  5. 科学可信度不等于“能复现代码”：还需检查假设是否被支持、基线是否公平、统计不确定性与外部效度。
- 建议 sources：`paperbench-2025`、`corebench-2024`、`reprobench-2025`、`integritybench-2026`、`reforms-2024`、`errorbars-2024`（已有）
- 边界：技术性复现机制（种子、容器、日志）归 `ev.res.repro` 与新增 `ev.res.repro.audit`；科研诚信制度归 `ev.res.integrity`；本单元只讲自动研究系统的验证基准与证据分层。

#### 单元 5：`ev.res.automation.governance`（人类监督、披露与责任）

- 建议 title：人类监督、披露与责任
- summary：自动研究系统把“谁对科学结论负责”推到前台：需要人类在假设选择、实验批准、结果解释与论文署名中承担实质责任，披露 AI 使用范围与模型版本，并防止评审/评估被自动化操纵。IntegrityBench 与同行评审风险研究给出可评估的诚信维度。
- keypoints：
  1. 人类监督要落在实质决策点（假设批准、高风险实验、论文主张与署名），不是形式化点击确认；
  2. 披露 AI 使用范围、模型/工具版本、提示与人工修改比例，作者对内容与引用真实性负责（ICMJE/NeurIPS 规范）；
  3. 自动评审/自动验证器需防 prompt injection、隐私泄露、利益冲突与自评偏差，且不能替代外部同行评审；
  4. 高风险领域（生物、化学、网络、医疗）需额外双重用途与安全审查，限制自主实验执行；
  5. 审查应覆盖整个生命周期：数据/文献许可、实验安全、结果发布、署名与撤稿责任。
- 建议 sources：`integritybench-2026`、`llm-peer-review-risks-2024`、`llm-scholarly-peer-review-2025`、`international-ai-safety-report-2025`、`icmje`（已有）、`neurips-ethics`（已有）
- 边界：一般研究伦理/IRB/许可归 `ev.res.ethics`；同行评审系统实证归 `ev.res.integrity.peerreview`；本单元只讲自动研究系统的人机分工、披露与责任。

### 新增主题 2：`ev.res.integrity`（元科学、泄漏与科研诚信）

- 建议 id：`ev.res.integrity`
- 建议 title：元科学、泄漏与科研诚信
- 建议 summary：科研产出不仅取决于方法本身，还受激励结构与评审制度影响。主题覆盖数据泄漏与基准污染、可疑研究实践/发表偏倚、论文工厂与引用幻觉、同行评审危机与 LLM 辅助评审；核心张力是发表速度、开放性与证据完整性。
- 建议 requires：`ev.res.method`、`ev.res.literature`
- 建议 related：`ev.res.repro`、`ev.res.artifact`、`ev.res.ethics`、`ev.res.automation`、`ev.res.stats`
- 建议主题 sources：`kapoor-2023-leakage`、`reforms-2024`、`phantom-references-2026`、`llm-peer-review-risks-2024`、`integritybench-2026`

#### 单元 1：`ev.res.integrity.leakage`（数据泄漏、基准污染与检测）

- 建议 title：数据泄漏、基准污染与检测
- 建议 summary：数据泄漏（训练/测试污染、时间泄漏、特征/标签泄漏）会系统性夸大模型表现，是 ML 科学复现危机的主要来源之一。Kapoor & Narayanan 给出泄漏分类与再分析流程，REFORMS 给出报告清单；LLM 时代还需区分预训练污染、后训练污染与基准任务重叠。
- keypoints：
  1. 泄漏类型：训练—测试重叠、时间/未来信息、特征构造含标签、样本/实体重复、调参选择偏差与基准过拟合；
  2. 检测手段：n-gram/嵌入重叠、canary/后缀、困惑度与记忆检查、时间切分与私有/动态基准；单一方法不足以定性；
  3. 报告与复核：REFORMS 要求数据来源、划分、预处理与模型选择流程可审计；泄漏怀疑应做再分析/去除后重跑；
  4. LLM 特有风险：预训练语料包含基准答案、后训练数据混入测试题、benchmark 在社区传播后被“剧透”；
  5. 泄漏不一定等于作弊，但会破坏泛化结论；需区分 benchmark contamination 与真实能力提升。
- 建议 sources：`kapoor-2023-leakage`、`reforms-2024`、`contamination-taxonomy-2024`、`contamination-survey-2025`、`livebench-2024`（已有）、`contamination-2023`（已有）、`benchleaking-2026`（已有）
- 边界：基准生命周期设计归 `ev.eval.theory.lifecycle`；污染检测算法细节归 `ev.eval.dynamic`；本单元讲科研证据层的泄漏分类、审计与报告。

#### 单元 2：`ev.res.integrity.qrp`（可疑研究实践、选择性报告与发表偏倚）

- 建议 title：可疑研究实践、选择性报告与发表偏倚
- 建议 summary：p-hacking、HARKing、选择性报告、只报最佳种子/数据集、文件抽屉与发表偏倚会让文献中的效应系统性偏大。多宇宙分析/规格曲线把分析选择显式化，Egger 检验与 trim-and-fill 提供发表偏倚量化；预注册和注册报告是对策。
- keypoints：
  1. 常见 QRP：事后改假设（HARKing）、反复看 p 值、挑指标/种子/子组、只报显著结果、隐藏失败运行；
  2. 多宇宙/规格曲线：枚举合理分析选择并展示结果分布，区分“稳健结论”与“选择出来的显著”；
  3. 发表偏倚检测：漏斗图、Egger 回归、trim-and-fill 估计缺失研究；需注意小样本效应与异质性会混淆；
  4. 预注册/注册报告固定假设、主指标、样本量与排除规则；探索性分析必须标注并做多重比较校正；
  5. 报告全部运行（含负结果）与原始输出，减少选择性报告；评审应检查分析计划偏离。
- 建议 sources：`multiverse-analysis-2024`、`reforms-2024`、`egger-1997`、`duval-tweedie-2000`、`evaluation-power-2026`、`asa-pvalue-2016`（已有）、`errorbars-2024`（已有）
- 边界：统计检验与功效数学归 `fnd.ml.statistics`；研究级比较/误差棒归 `ev.res.stats`；本单元讲科研实践偏差与证据完整性。

#### 单元 3：`ev.res.integrity.misconduct`（论文工厂、引用幻觉与撤稿）

- 建议 title：论文工厂、引用幻觉与撤稿
- 建议 summary：论文工厂以批量生产、买卖署名与伪造数据污染会议/期刊；LLM 又带来“幻觉引用”问题——不存在的文献仍可能通过评审。需要引用核验、异常检测、撤稿/关注声明与责任追溯，并区分“AI 辅助写作”与“AI 生成虚假证据”。
- keypoints：
  1. 论文工厂特征：模板化文本/图表、异常署名与引用网络、批量投稿、数据/图像复用；会议与期刊需检测与调查流程；
  2. 引用幻觉：LLM 生成不存在或错配的参考文献，且可能被审稿人与数据库漏检；必须逐条回溯 DOI/原文；
  3. 自动核验工具只能辅助：标题/作者/DOI 匹配、全文/语义核对与人工抽检结合，不能把“未检索到”直接判假；
  4. 撤稿、关注声明与更正应可追溯；作者与编辑对 AI 使用披露、引用真实性负责；
  5. 评估自动科研系统时需把“研究诚信”作为独立能力维度（如 IntegrityBench），而非只看论文数量。
- 建议 sources：`phantom-references-2026`、`llm-hallucinations-wild-2026`、`paper-mills-conference-2026`、`integritybench-2026`、`icmje`（已有）
- 边界：科学不端行为的规范与作者责任归 `ev.res.ethics.review`；文献检索核验流程归 `ev.res.literature.read`；本单元讲实证类型、检测与制度后果。

#### 单元 4：`ev.res.integrity.peerreview`（同行评审危机与 LLM 辅助审稿）

- 建议 title：同行评审危机与 LLM 辅助审稿
- 建议 summary：审稿人负担上升、评审质量不稳定与激励不足构成“同行评审危机”；LLM 可辅助筛查、总结与初评，但存在幻觉、偏见、保密与 prompt injection 风险。需要实证评估 LLM 评审与人类的一致性、盲评/开放评审的偏差及披露规范。
- keypoints：
  1. 评审危机：投稿量增长、审稿人疲劳、评审延迟与不一致；单盲/双盲/开放评审各有声望偏差与报复/从众风险；
  2. LLM 辅助评审的合理用途：格式检查、摘要、统计/复现清单核对；高风险判断（创新性、正确性、伦理）需人类负责；
  3. 风险：评审泄漏、提示注入、评分偏差、自我偏好、捏造理由/引用、对作者使用 AI 的歧视或反向偏见；
  4. 评估方法：用人类评审作参照但需控制分歧；盲化模型身份、随机顺序、报告一致性与错误类型；
  5. 披露与治理：投稿/审稿的 AI 使用政策、保密与利益冲突管理；LLM 不应作为唯一决定者。
- 建议 sources：`llm-peer-review-risks-2024`、`llm-scholarly-peer-review-2025`、`prereview-pitfalls-2025`、`icmje`（已有）、`openreview-docs`（已有）、`neurips-ethics`（已有）
- 边界：署名/COI/审稿伦理规范归 `ev.res.ethics.review`；本单元讲评审系统的实证问题与 LLM 辅助评审设计；自动研究系统责任归 `ev.res.automation.governance`。

### 新增既有主题单元 1：`ev.res.experiment.causal`（因果识别、准实验与干扰效应）

- 建议 title：因果识别、准实验与干扰效应
- summary：LLM 研究常用观察比较（不同模型、数据配比或提示）冒充因果结论。本单元讲实验设计层的因果识别：潜在结果、DAG/后门准则的最小回顾（细节链接 `fnd.ml.causal`）、随机化与整群/配对设计、干扰/溢出、准实验（DiD、IV、断点）与敏感性分析，并强调实验 vs 观察的证据边界。
- keypoints：
  1. 先写清干预（模型/数据/提示/训练配方）、结果、时间顺序与可能未观测混杂，再选识别策略；
  2. 随机化/配对/分层控制可观测与不可观测混杂；LLM 中需处理题目难度配对、模型/种子相关与整群（数据集/用户）结构；
  3. 干扰与溢出：多 Agent、共享数据/缓存、用户间互动会破坏 SUTVA，需整群随机化或暴露映射；
  4. 准实验仅在识别假设可辩护时使用（平行趋势、排他限制、阈值连续性），并做安慰剂/负对照与敏感性分析；
  5. 因果方法可服务于数据配比、奖励模型、路由与评估（`frauen-2026-causal-llm`），但不能替代机制性实验；观察性关联与实验因果结论分开报告。
- 建议 sources：`frauen-2026-causal-llm`（已有，KDD 2026）、`causal-discovery-bench-2026`、`harness-disclosure-2026`
- 边界：因果图、do-演算、识别与估计量数学归 `fnd.ml.causal`；通用实验设计/混杂归 `ev.res.experiment.confound`；本单元只讲 LLM 研究中的设计选择、识别假设与干扰处理。

### 新增既有主题单元 2：`ev.res.stats.variance`（评估方差分解、多宇宙分析与稳健推断）

- 建议 title：评估方差分解、多宇宙分析与稳健推断
- summary：评测分数是题目、模型、种子、提示、解码与评审器共同作用的随机变量。本单元把方差分解、配对/分层 bootstrap、重复运行、多宇宙/规格曲线、AI 裁判聚合与等效性/ROPE 放进同一研究设计框架，回答“差异是否超出选择与噪声”。
- keypoints：
  1. 方差来源：题目抽样/难度、模型/种子/训练随机性、提示与解码、评审器/标注者、数据版本；分层报告优于单一均值；
  2. 估计：配对/分层 bootstrap 保持题目/群组结构；重复运行报告均值+区间+失败运行；避免把同题比较当独立样本；
  3. 多宇宙/规格曲线：枚举合理分析选择（指标、聚合、过滤、模型选择），报告选择分布而非只挑最显著结果；
  4. AI 裁判聚合：顺序、批次、重复与聚合方式会改变排序；需随机化、重复与设计效应校正；
  5. 等效性/ROPE：不显著不等于相等，需预先定义可忽略差异并做等效性检验或贝叶斯区间；本单元讲研究设计选择的方差与稳健性，指标定义/校准与排行榜统计细节归 `ev.eval.stats`。
- 建议 sources：`errorbars-2024`（已有）、`multiverse-analysis-2024`、`judge-verdict-variance-2026`、`judge-aggregation-2026`、`evaluation-power-2026`、`psychometric-judge-2026`（已有）
- 边界：指标公式与校准归 `ev.eval.theory`/`ev.eval.stats`；基础统计推导归 `fnd.ml.statistics`；多宇宙在诚信语境归 `ev.res.integrity.qrp`。

### 新增既有主题单元 3：`ev.res.repro.audit`（可复现性审计、确定性推理与能耗核算）

- 建议 title：可复现性审计、确定性推理与能耗核算
- summary：可复现性不只是“发代码”，还需要可执行环境、独立审计、确定性推理与资源/能耗披露。本单元覆盖计算可复现性基准（CORE-Bench、REPRO-Bench）、LLM 软件工程复现危机、token 级非确定性与确定性推理（SGLang）、harness 披露、容器/锁文件与算力/能耗核算。
- keypoints：
  1. 独立审计：按产物（代码、数据、配置、日志、结果）清单复核，区分“可复现/可重复/可推广”；
  2. 计算可复现性基准：CORE-Bench/REPRO-Bench 用真实论文与沙箱任务测 Agent 能否复现，揭示自动复现的瓶颈；
  3. 非确定性：GPU 原子操作、并行归约、CUDA/cuDNN、低精度与批处理导致非逐位确定性；LLM API 还受版本/温度/路由影响，需重复运行与 token 概率审计；
  4. 确定性推理与 harness 披露：固定 kernel/调度、记录模型快照与 harness 配置，Agent 对比必须报告 harness 否则不可复现；
  5. 产物与资源核算：容器镜像摘要、锁文件、依赖/硬件/CUDA 版本、数据哈希；报告训练/推理 FLOPs、GPU 小时、能耗与碳排放口径（如 `power-hungry`、MLPerf），避免只报分数。
- 建议 sources：`corebench-2024`、`reprobench-2025`、`llm-se-repro-crisis-2025`、`repro-assessment-llm-2026`、`nondeterminism-token-2026`、`harness-disclosure-2026`、`sglang-deterministic-blog`（已有）、`power-hungry`（已有）、`neurips-repro`（已有）、`oci-image-spec`（已有）、`mlperf-training`/`mlperf-inference`（已有）
- 边界：随机种子/配置/追踪基础归 `ev.res.repro.determinism/config/tracking`；LLM 推理内核/服务归 `sys.inf`；本单元讲审计方法、确定性证据与资源核算。

### 新增既有主题单元 4：`ev.res.scaling.forecast`（推理/测试时扩展、能力预测与外推不确定性）

- 建议 title：推理/测试时扩展、能力预测与外推不确定性
- summary：2024–2026 缩放研究从预训练参数/数据扩展到推理（测试时）计算、重复采样、RL 与推理成本感知训练。本单元讲如何从少规模观测外推、如何量化拟合与外推不确定性、如何评估“预测未来能力”的主张（包括 AI 研究者调查与情景预测），以及缩放结论的证据边界。
- keypoints：
  1. 测试时/推理缩放：增加采样或推理步数可在特定任务上等效扩大参数，但收益依任务、验证器与预算；不能与预训练缩放混为一谈；
  2. 训练/推理成本权衡：推理感知最优（inference-optimal）、固定预算训练时程（beyond-horizon）、低精度（precision scaling）改变“最优模型尺寸”结论；
  3. 外推方法：观测缩放律用少量模型拟合下游能力，但依赖模型池代表性、指标与任务分布；需报告拟合区间、残差与分布偏移；
  4. 重复采样与验证器：pass@k/覆盖提升依赖验证器选择，需报告等预算、验证器质量与污染；
  5. 预测与排名稳定性：专家调查（AI forecasting）与情景预测是主观/条件性证据，不应写成确定性预测；小规模代理排名可随规模反转，需跨规模验证与置信区间。
- 建议 sources：`test-time-scaling-2024`、`ai-forecasts-2024`、`observational-scaling-2024`（已有）、`inference-optimal-2024`（已有）、`beyond-horizon-2024`（已有）、`precision-scaling-2024`（已有）、`monkeys-2024`（已有）、`s1-2025`（已有）、`kimi-k15-2025`（已有）、`dapo-2025`（已有）
- 边界：缩放律数学推导、Chinchilla 配比与架构/精度缩放细节归 `core.pretrain.scaling`；预训练评估与污染归 `core.pretrain.eval`；本单元只讲外推方法、证据强度与预测不确定性。

### 既有单元增补要点（摘要/要点/来源）

- `ev.res.method.hypothesis`：补“AI 生成假设需可证伪/竞争解释/文献依据”，来源补 `reforms-2024`、`researchagent-2024`、`ai-idea-bench-2025`（自动化主题交叉引用）。
- `ev.res.method.falsify`：补预注册与注册报告、探索/确认分离、多宇宙分析显式化选择；来源补 `reforms-2024`、`multiverse-analysis-2024`、`evaluation-power-2026`。
- `ev.res.method.question`：保留 SEP，但将 `evalsafetygap-2026` 降为辅助评估失败证据；补 `kapoor-2023-leakage`/`contamination-taxonomy-2024` 说明“先审计基准与污染”。
- `ev.res.method.practice`：补“实验登记/harness 披露/多宇宙”与 AI 辅助研究责任；来源补 `harness-disclosure-2026`、`integritybench-2026`。
- `ev.res.experiment.control`：补配对/整群/分层随机化与干扰；来源补 `multiverse-analysis-2024`、`harness-disclosure-2026`。
- `ev.res.experiment.confound`：保留预算匹配，补因果图/识别假设最小回顾与“观察比较≠因果”；来源补 `frauen-2026-causal-llm`（已有）、`causal-discovery-bench-2026`；将 `evalsafetygap-2026` 作为评估失败例证而非混杂理论来源。
- `ev.res.experiment.ablation`：修正“因子设计更高效”为“在可承受运行数与交互假设下更高效”，补多重比较、负对照与交互效应报告；来源补 `multiverse-analysis-2024`、`judge-aggregation-2026`。
- `ev.res.experiment.baseline`：补 harness/评测脚本/模型快照对齐与等预算基线；来源补 `harness-disclosure-2026`、`errorbars-2024`（已有）。
- `ev.res.stats.estimate`：补配对/分层 bootstrap 与方差来源；来源补 `errorbars-2024`（已有）、`judge-verdict-variance-2026`。
- `ev.res.stats.test`：补功效/等价性/顺序与批次设计；来源补 `evaluation-power-2026`、`judge-aggregation-2026`。
- `ev.res.stats.effect`：补统计功效规划与等效性/ROPE，区分统计显著与实际重要；来源补 `evaluation-power-2026`、`multiverse-analysis-2024`。
- `ev.res.stats.multiple`：补多宇宙/规格曲线与 AI 裁判聚合选择偏差；来源补 `multiverse-analysis-2024`、`judge-aggregation-2026`、`evaluation-power-2026`。
- `ev.res.repro.determinism`：补 token 概率非确定性、低精度/并行与 API 版本漂移；来源补 `nondeterminism-token-2026`、`sglang-deterministic-blog`（已有）。
- `ev.res.repro.config`：补 harness 配置、容器摘要、模型/数据快照与数据版本；来源补 `harness-disclosure-2026`、`oci-image-spec`（已有）、`dclm-2024`（已有）。
- `ev.res.repro.tracking`：补审计日志与自动复现评估；来源补 `repro-assessment-llm-2026`、`corebench-2024`、`reprobench-2025`。
- `ev.res.repro.crisis`：把“复现失败调查”更新为计算可复现性基准与 LLM-SE 复现危机证据；来源补 `llm-se-repro-crisis-2025`、`corebench-2024`、`reprobench-2025`、`neurips-repro`（已有）、`power-hungry`（已有）。
- `ev.res.artifact.paper`：补 REFORMS 清单、AI 使用披露与失败运行/资源报告；来源补 `reforms-2024`、`integritybench-2026`。
- `ev.res.artifact.model`：补系统卡、模型版本/评测版本绑定与 EU AI Act 透明度；来源补 `gpt4o-2024`（已有）、`model-openness-2024`、`eu-ai-act-2024`（已有）。
- `ev.res.artifact.data`：补 Datasheets→DCLM 数据配方/许可、USCO 训练数据版权与 EU AI Act 数据治理；来源补 `dclm-2024`（已有）、`usco-ai-copyright-2025`、`eu-ai-act-2024`（已有）。
- `ev.res.artifact.open`：补模型开放度分级、开放权重发布策略与训练数据版权；来源补 `model-openness-2024`、`usco-ai-copyright-2025`、`eu-ai-act-2024`（已有）。
- `ev.res.literature.search`：补 LLM 筛选、PRISMA 流程与人工复核；来源补 `llm4screenlit-2025`、`paperqa2-2024`。
- `ev.res.literature.appraisal`：补 GRADE 在 AI/ML 证据的适配与污染/泄漏评估；来源补 `reforms-2024`、`contamination-taxonomy-2024`。
- `ev.res.literature.synthesis`：补发表偏倚定量检验、异质性、AI 领域不可比性；来源补 `egger-1997`、`duval-tweedie-2000`、`multiverse-analysis-2024`。
- `ev.res.literature.read`：替换 `evalsafetygap-2026` 的直接依赖为 `paperqa2-2024`、`llm4screenlit-2025`、`phantom-references-2026`；保留 `keshav-2007` 三遍阅读法。
- `ev.res.scaling.laws`：补观测缩放、外推不确定性与下游能力≠损失；来源补 `observational-scaling-2024`（已有）、`beyond-horizon-2024`（已有）。
- `ev.res.scaling.compute`：补推理成本、训练时程与低精度缩放；来源补 `inference-optimal-2024`（已有）、`precision-scaling-2024`（已有）、`upcycling-2025`（已有）。
- `ev.res.scaling.emergent`：补指标分辨率/方差与不连续指标批判；来源补 `errorbars-2024`（已有）；**待核验**：未找到 2024+ 直接“涌现能力”综述/复现的一手来源，正文前需补检。
- `ev.res.scaling.proxy`：补测试时/推理缩放与验证器选择；来源补 `test-time-scaling-2024`、`monkeys-2024`（已有）、`s1-2025`（已有）。
- `ev.res.ethics.human`：至少绑定已有的 `neurips-ethics`（2024）与 `international-ai-safety-report-2025` 作边界；**待核验**：AI/LLM 研究的人类受试者 IRB、社区同意与知情同意的 2024+ 一手来源未找到，需后续补检。
- `ev.res.ethics.data`：补训练数据版权、EU AI Act 与数据来源审计；来源补 `usco-ai-copyright-2025`、`eu-ai-act-2024`（已有）、`dclm-2024`（已有）。
- `ev.res.ethics.dualuse`：补 2025 国际安全报告、生物/网络/化学双重用途评估；来源补 `international-ai-safety-report-2025`、`integritybench-2026`（自动研究风险）。
- `ev.res.ethics.review`：补同行评审危机与 LLM 辅助审稿披露；来源补 `llm-peer-review-risks-2024`、`llm-scholarly-peer-review-2025`、`prereview-pitfalls-2025`。

### 归属边界与心理测量建议

- **心理测量/IRT 归属 `ev.eval`，不在 `ev.res` 新建主题**：`ev.eval.theory` 负责构念/效度、指标、基准生命周期与测量理论；`ev.eval.stats` 负责抽样方差、配对比较、多重比较与报告。建议在 `ev.eval.theory` 新增单元 `ev.eval.theory.psychometrics`（或把 IRT/信度并入 `ev.eval.stats.report`），覆盖 IRT/2PL/3PL、题目难度/区分度、自适应测试、Cronbach α/ICC、评分者信度与基准题目质量；来源为 `llm-psychometrics-survey-2025`、`psychometric-leaderboards-2025`、`evaluating-llm-psychometrics-2024`、`stop-human-tests-2025`，并可用已有 `psychometric-judge-2026`。`ev.res.stats` 只在 `variance` 单元交叉引用 IRT 与信度，避免重复推导与重复指标定义。
- `ev.res.automation` 与 `agt.harness.research`：后者讲深度研究 Agent 的计划—搜索—阅读—综合 harness 与评测；本主题讲更广的科研代理基准、端到端自动发现、验证与治理。两者共享 MLE-bench/RE-Bench? 深度研究评测归 `agt.harness.research.eval`，基座模型训练/推理归 `core`/`sys`。
- `ev.res.integrity` 与 `ev.res.repro`：`repro` 讲种子/配置/环境/审计的技术可复现性；`integrity` 讲泄漏、选择性报告、论文工厂、引用幻觉与评审制度。
- `ev.res.automation` 与 `ev.res.literature`：LLM 辅助检索/筛选/综合的证据方法归 `literature`；自动研究系统的端到端能力与验证归 `automation`。

### `requires` / `related`、storyline 与 paths 建议

- `ev.res.automation`：requires `ev.res.method`、`ev.res.experiment`、`ev.res.repro`；related `ev.res.integrity`、`ev.res.literature`、`ev.res.artifact`、`ev.res.ethics`、`agt.harness.research`、`ev.eval.agent`。
- `ev.res.integrity`：requires `ev.res.method`、`ev.res.literature`；related `ev.res.repro`、`ev.res.stats`、`ev.res.artifact`、`ev.res.ethics`、`ev.res.automation`。
- `ev.res.stats`：related 增加 `ev.eval.stats`、`ev.eval.theory`；`ev.res.experiment`：related 增加 `fnd.ml.causal`；`ev.res.literature`：related 增加 `ev.res.integrity`、`ev.res.automation`；`ev.res.repro`：related 增加 `ev.res.integrity`、`ev.res.automation`；`ev.res.artifact`：related 增加 `ev.res.integrity`；`ev.res.ethics`：related 增加 `ev.res.integrity`、`ev.res.automation`；`ev.res.scaling`：related 保留 `core.pretrain.scaling`、增加 `core.pretrain.eval`。
- **storyline `story.ev.res`**：`bottleneck` 节点增 `ev.res.integrity`（泄漏/污染/论文工厂/评审危机）；`breakthrough` 增 `ev.res.automation`（自动研究基准与系统）；`divergence` 增 `ev.res.integrity`（开放科学/预印本 vs 严格评审）；`mainstream` 增 `ev.res.automation`（人类监督下的自动化工作流）与 `ev.res.repro.audit`（审计/能耗）；`frontier` 增 `ev.res.automation`、`ev.res.integrity`、`ev.res.artifact`（合规/系统卡）；`open` 增 `ev.res.automation`、`ev.res.integrity`、`ev.res.artifact`；`threads` 新增“自动化科研吞吐 vs 独立验证/同行评审”（nodes: automation, integrity, ethics）与“测量效度 vs 规模化产出”（nodes: stats, literature, integrity）；`sources` 增 `reforms-2024`、`corebench-2024`、`eu-ai-act-2024`、`coscientist-2025`、`paperbench-2025`，更新 `frontier`/`open` 摘要以覆盖自动发现、泄漏/诚信与训练数据版权。
- **paths**：`researcher` 的 `science` 阶段增加 `ev.res.automation`、`ev.res.integrity`，`advanced` 的“科学产出与伦理”增加 `ev.res.integrity`；`eval-safety` 的“研究质量与证据”增加 `ev.res.automation`、`ev.res.integrity`；`alignment-research` 的“可扩展监督与科学方法”增加 `ev.res.automation`、`ev.res.integrity`；`foundations` 的“评估、因果与科学方法”增加 `ev.res.integrity` 与 `ev.res.experiment`（causal 单元）；`pretraining`/`data`/`posttraining` 的 frontier/评估相关阶段按需挂 `ev.res.scaling`/`ev.res.stats`（已有则不改重复）；`ai-infra` 无需新增。
- **六维 `outcomes` 建议**（能力—可观察标准）：
  - `ev.res.automation`：
    1. 基准解读：能区分 MLE-bench/MLAgentBench/RE-Bench/ScienceAgentBench/AstaBench 的任务域、评分器、人工基线与预算，并指出污染与预算混淆风险；
    2. 端到端审计：能拆解 AI Scientist/Co-Scientist/Virtual Lab 的假设—实验—验证链，列出人工介入、湿实验验证与失败运行要求；
    3. 想法评估：能用新颖性/可行性/正确性/重要性多指标设计想法评估，并说明 LLM 评审盲化与校准方法；
    4. 验证与治理：能用 PaperBench/CORE-Bench/REPRO-Bench/IntegrityBench 设计自动验证与披露方案，并识别高风险自主实验的审查点。
  - `ev.res.integrity`：
    1. 泄漏审计：能按 Kapoor 分类检查训练—测试/时间/特征/重复泄漏并设计再分析与 REFORMS 报告；
    2. 选择偏差：能识别 HARKing/p-hacking/选择性报告，设计多宇宙/规格曲线或预注册方案；
    3. 引用核验：能核验 LLM 生成引用的 DOI/作者/内容一致性，解释论文工厂与撤稿信号；
    4. 评审评估：能区分人类与 LLM 评审的偏差、保密与披露风险，给出人机分工方案。
  - 既有主题补充 outcome：`ev.res.stats` 增加“能分解评测方差并设计配对/分层 bootstrap、功效与等效性分析”；`ev.res.repro` 增加“能审计 token 级非确定性、harness 与能耗”；`ev.res.scaling` 增加“能区分预训练/测试时/RL 缩放并量化外推不确定性”。
- **六维 `frontier` 建议**（代表工作，标 type/年份）：
  1. “端到端自动科研与实验室闭环”，2024–2026，预印本/期刊/系统报告，来源 `ai-scientist-2024`、`ai-scientist-v2-2025`、`coscientist-2025`、`virtual-lab-2025`；
  2. “研究代理基准与预算/污染审计”，2024–2026，预印本/会议，来源 `mle-bench-2024`、`rebench-2024`、`paperbench-2025`、`scienceagentbench-2025`、`astabench-2025`；
  3. “泄漏、污染与可复现性再分析”，2022–2026，期刊/预印本，来源 `kapoor-2023-leakage`、`reforms-2024`、`contamination-taxonomy-2024`、`contamination-survey-2025`、`benchleaking-2026`；
  4. “引用幻觉与论文工厂”，2024–2026，预印本/期刊，来源 `phantom-references-2026`、`llm-hallucinations-wild-2026`、`paper-mills-conference-2026`、`integritybench-2026`；
  5. “LLM 辅助同行评审风险与实证”，2024–2025，预印本/期刊，来源 `llm-peer-review-risks-2024`、`llm-scholarly-peer-review-2025`、`prereview-pitfalls-2025`；
  6. “推理/测试时缩放与能力预测”，2024–2026，预印本/期刊，来源 `test-time-scaling-2024`、`ai-forecasts-2024`、`observational-scaling-2024`、`s1-2025`、`kimi-k15-2025`；
  7. “方差分解、裁判不稳定与多宇宙”，2024–2026，会议/预印本，来源 `errorbars-2024`、`multiverse-analysis-2024`、`judge-verdict-variance-2026`、`judge-aggregation-2026`、`evaluation-power-2026`；
  8. “心理测量与 IRT 评测”（建议挂 `ev.eval.theory`/`ev.eval.stats`），2024–2026，预印本，来源 `llm-psychometrics-survey-2025`、`psychometric-leaderboards-2025`、`evaluating-llm-psychometrics-2024`、`stop-human-tests-2025`；
  9. “发布合规与数据/模型透明度”，2024–2026，法规/报告/预印本，来源 `eu-ai-act-2024`、`usco-ai-copyright-2025`、`model-openness-2024`、`dclm-2024`；
  10. “可复现性审计与非确定性”，2024–2026，预印本/期刊/官方文档，来源 `corebench-2024`、`reprobench-2025`、`llm-se-repro-crisis-2025`、`nondeterminism-token-2026`、`harness-disclosure-2026`。

---

## 2024–2026 前沿与争议

1. **自动科研从“写论文”走向基准化与实验闭环**（`ai-scientist-2024` 预印本；`ai-scientist-v2-2025` 预印本；`coscientist-2025` 预印本、comment 标注 Nature 2026；`virtual-lab-2025` Nature 2025-07-29 同行评议；`paperbench-2025` 预印本；`rebench-2024` 预印本；`astabench-2025` ICLR 2026）：从自动生成论文到湿实验验证和多 Agent 假设生成，能力宣称快速升级。争议：新颖性/正确性评价多依赖 LLM rubric 或专家小样本，缺少独立复现与跨领域验证；论文数量不等于科学贡献。
2. **研究代理基准泛滥与“任务/预算/污染”可比性**（`mle-bench-2024`、`mlagentbench-2023`、`scienceagentbench-2025`、`mlgym-2025`、`astabench-2025`）：基准覆盖 ML 工程、R&D、科学发现与完整科研套件，但预算、脚手架、评分器和训练集污染使排行榜难横向比较。争议：等预算/等工具基线与真实科研自主性的权衡；“人工基线”是否公平。
3. **泄漏与污染的再分析运动**（`kapoor-2023-leakage` Patterns 2023；`reforms-2024` Science Advances 2024；`contamination-taxonomy-2024` ACL 2024 workshop；`contamination-survey-2025` 预印本；`benchleaking-2026` 已有 2026 预印本；`livebench-2024` ICLR 2025）：从“ML 科学可复现危机”扩展到 LLM 预训练/后训练污染与榜单泄漏。争议：检测方法的假阳性/假阴性、污染是否必然否定能力结论、动态/私有基准的成本与公平性。
4. **引用幻觉、论文工厂与评审失信**（`phantom-references-2026` 预印本；`llm-hallucinations-wild-2026` 预印本；`paper-mills-conference-2026` 预印本；`integritybench-2026` NeurIPS 2026）：不存在的引用能通过顶会评审，论文工厂进入会议论文集，LLM 作为 co-scientist 的诚信缺少评估。争议：自动检测的责任边界、作者/编辑/会议责任、撤稿与关注声明的效率。
5. **同行评审危机与 LLM 辅助审稿**（`llm-peer-review-risks-2024` 预印本；`llm-scholarly-peer-review-2025` 预印本；`prereview-pitfalls-2025` 预印本）：LLM 辅助评审有提升效率的潜力，但存在保密、幻觉、偏见、prompt injection 与责任归属问题。争议：是否应禁止/限制 LLM 评审、如何验证评审质量、盲评/开放评审的偏差。
6. **推理/测试时缩放与预测**（`test-time-scaling-2024` 预印本；`ai-forecasts-2024` JAIR 2025；`observational-scaling-2024` 预印本；`s1-2025`、`kimi-k15-2025`、`dapo-2025` 预印本）：从扩大参数转向扩大推理/RL 计算，能力预测开始结合观测缩放与专家调查。争议：测试时收益随验证器/任务变化、预测的主观性与不可比性、小规模排名反转。
7. **方差、裁判不稳定与多宇宙**（`errorbars-2024` 预印本；`multiverse-analysis-2024` FAccT 2024；`judge-verdict-variance-2026` 预印本；`judge-aggregation-2026` 预印本；`evaluation-power-2026` 预印本）：评测排名受题目/种子/裁判/批次影响，单一均值或 best-of-n 会夸大差异。争议：如何统一报告方差与多宇宙选择、裁判评分是否可跨任务聚合。
8. **心理测量/IRT 进入基准审计，但归属应谨慎**（`llm-psychometrics-survey-2025`、`psychometric-leaderboards-2025`、`evaluating-llm-psychometrics-2024`、`stop-human-tests-2025`）：IRT/自适应测试可提高评测效率与题目诊断，但单维性/局部独立假设在 LLM 基准常被破坏，且“用人类测验测 AI”存在构念效度争议。建议归 `ev.eval.theory`/`ev.eval.stats`，`ev.res.stats` 只作跨引。
9. **可复现性审计、非确定性与能耗透明**（`corebench-2024` 预印本；`reprobench-2025` ACL 2025 Findings；`llm-se-repro-crisis-2025` 预印本；`nondeterminism-token-2026` IEEE TC 2026；`harness-disclosure-2026` 预印本）：计算复现基准与 token 概率揭示“同配置不同结果”，Agent 研究必须披露 harness；能耗/算力口径仍不统一。争议：非确定性的可接受范围、审计成本与私有模型 API 不可复现。
10. **合规与发布透明度**（`eu-ai-act-2024` 欧盟法规 2024；`usco-ai-copyright-2025` 官方报告 2025；`model-openness-2024` 预印本；`dclm-2024` 预印本）：EU AI Act、训练数据版权报告与模型开放度框架推动系统卡、训练数据摘要与许可披露。争议：训练数据版权结论仍在演化、开放权重与安全风险的平衡、模型卡是否真正影响下游决策。

---

## 来源核验表（`eval-sources-res.json` 全部 50 条）

说明：arXiv 条目均通过 `https://arxiv.org/abs/<id>` 页面 `citation_title`/`citation_date`/`citation_author`/comments/journal-ref 核对（2026-12-25）；非 arXiv 条目通过 Crossref DOI 或官方页面核对。证据类型按“预印本 / 同行评议 / 会议 / 期刊 / 官方报告”标注；会议/期刊状态只采用 abs comment、journal_ref 或 Crossref 明示信息。

| id | arXiv / DOI | 年 | 核验方式 | 证据类型 | 建议绑定 |
|---|---|---|---|---|---|
| `mle-bench-2024` | 2410.07095 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `mlagentbench-2023` | 2310.03302 | 2023 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `rebench-2024` | 2411.15114 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `ai-scientist-2024` | 2408.06292 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.end2end` |
| `ai-scientist-v2-2025` | 2504.08066 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.end2end` |
| `paperbench-2025` | 2504.01848 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.verification` |
| `scienceagentbench-2025` | 2410.05080 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `coscientist-2025` | 2502.18864 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.end2end` |
| `mlgym-2025` | 2502.14499 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `astabench-2025` | 2510.21652 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.benchmarks` |
| `ai-idea-bench-2025` | 2504.14191 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.hypothesis` |
| `noveltybench-2025` | 2504.05228 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.hypothesis` |
| `researchagent-2024` | 2404.07738 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.hypothesis` |
| `virtual-lab-2025` | https://doi.org/10.1038/s41586-025-09442-9 | 2025 | Crossref DOI | 同行评议期刊（Nature） | `automation.end2end` |
| `corebench-2024` | 2409.11363 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.verification / repro.audit` |
| `reprobench-2025` | 2507.18901 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.verification / repro.audit` |
| `kapoor-2023-leakage` | 2207.07048 | 2022/2023 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.leakage` |
| `reforms-2024` | 2308.07832 | 2023/2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.leakage / artifact.paper / automation.verification` |
| `contamination-taxonomy-2024` | 2407.08716 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.leakage` |
| `contamination-survey-2025` | 2502.14425 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.leakage` |
| `phantom-references-2026` | 2607.00738 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.misconduct / literature.read` |
| `llm-hallucinations-wild-2026` | 2605.07723 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.misconduct` |
| `paper-mills-conference-2026` | 2604.22458 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.misconduct` |
| `llm-peer-review-risks-2024` | 2412.01708 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.peerreview / automation.governance` |
| `llm-scholarly-peer-review-2025` | 2502.11193 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.peerreview / automation.governance` |
| `prereview-pitfalls-2025` | 2512.22145 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `integrity.peerreview` |
| `integritybench-2026` | 2608.12345 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `automation.verification / governance; integrity.misconduct` |
| `llm-se-repro-crisis-2025` | 2512.00651 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `repro.audit` |
| `replicability-social-science-llm-2026` | 2611.06639 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `repro.audit` |
| `repro-assessment-llm-2026` | 2606.13670 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `repro.audit` |
| `nondeterminism-token-2026` | 2601.06118 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `repro.audit / repro.determinism` |
| `harness-disclosure-2026` | 2605.23950 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `repro.audit / automation / experiment.baseline` |
| `llm4screenlit-2025` | 2511.12635 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `literature.search` |
| `paperqa2-2024` | 2409.13740 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `literature.read` |
| `judge-aggregation-2026` | 2610.07755 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `stats.variance / integrity.qrp` |
| `judge-verdict-variance-2026` | 2609.33044 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `stats.variance` |
| `evaluation-power-2026` | 2612.31804 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `stats.variance / integrity.qrp` |
| `multiverse-analysis-2024` | 2308.16681 | 2023 | arXiv abs 元数据 | 预印本/会议（见备注） | `stats.variance / integrity.qrp` |
| `causal-discovery-bench-2026` | 2611.09934 | 2026 | arXiv abs 元数据 | 预印本/会议（见备注） | `experiment.causal` |
| `test-time-scaling-2024` | 2408.03314 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `scaling.forecast` |
| `ai-forecasts-2024` | 2401.02843 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `scaling.forecast` |
| `llm-psychometrics-survey-2025` | 2505.08245 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `ev.eval.theory（心理测量，跨引）` |
| `psychometric-leaderboards-2025` | 2501.17200 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `ev.eval.theory（心理测量，跨引）` |
| `evaluating-llm-psychometrics-2024` | 2406.17675 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `ev.eval.theory（心理测量，跨引）` |
| `stop-human-tests-2025` | 2507.23009 | 2025 | arXiv abs 元数据 | 预印本/会议（见备注） | `ev.eval.theory（心理测量，跨引）` |
| `model-openness-2024` | 2403.13784 | 2024 | arXiv abs 元数据 | 预印本/会议（见备注） | `artifact.model / artifact.open` |
| `usco-ai-copyright-2025` | https://www.copyright.gov/ai/ | 2025 | 官方页面 | 官方报告 | `artifact.data / artifact.open / ethics.data` |
| `international-ai-safety-report-2025` | https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025 | 2025 | 官方页面 | 官方报告 | `ethics.dualuse / automation.governance` |
| `egger-1997` | https://doi.org/10.1136/bmj.315.7109.629 | 1997 | Crossref DOI | 同行评议期刊（经典） | `literature.synthesis / integrity.qrp` |
| `duval-tweedie-2000` | https://doi.org/10.1111/j.0006-341x.2000.00455.x | 2000 | Crossref DOI | 同行评议期刊（经典） | `literature.synthesis / integrity.qrp` |

---

## 已核对但未纳入 spec / 待核验项

- 已核对但为控制数量未纳入 spec（可作为后续补充）：`Agent Laboratory`（2501.04227，预印本）、`Robin`（2505.13400，预印本）、`ResearchBench`（2503.21248，ACL 2026 Findings）、`EXP-Bench`（2505.24785，预印本）、`AI Scientist-v2` 相关同行评审信息未确认（按预印本）；`The AI Scientist` 预印本；`Data Provenance Initiative`（2310.16787，预印本 2023）；`citation-detection-tools`（2607.22693，Quantitative Science Studies 接收）；`SciIntBench`（2605.29468，预印本）；`RIDAR`（2610.31372，预印本）；`Patches/PaperQA` 等未逐一验证的不再列出。
- **待核验（不作为唯一来源）**：
  - `ev.res.scaling.emergent` 的 2024+ 直接“涌现能力”综述/复现（本次未检索到可核对的一手条目；正文前需补检）；
  - AI/LLM 研究的人类受试者 IRB/知情同意/社区同意 2024+ 一手指引（`ethics.human` 目前只能用 `neurips-ethics` 2024 与 `international-ai-safety-report-2025` 作边界，缺直接 IRB 文献）；
  - EU AI Act 页面 `eur-lex.europa.eu/eli/reg/2024/1689/oj` 本次返回 HTTP 202 反爬；法规编号/年份已由 ELI URL 与既有 `eu-ai-act-2024` 记录核对，正文引用需再打开官方 HTML/PDF 核对条款号与生效日期；
  - International AI Safety Report 2025 页面标题/日期已核对，但具体章节结论未逐页核验，正文引用需按章节页码核对；
  - `mle-bench-2024` abs comment 仅写 “ICLR version”，未写年份，spec 以“comment 标注 ICLR 会议版本”表达，未断言具体 ICLR 年份；
  - `coscientist-2025` 的 venue 采用 abs comment “Nature (2026)”，正文引用应同时标注 arXiv 2025 预印本与 Nature 2026 版本差异。
