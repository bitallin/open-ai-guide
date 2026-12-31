# 对齐与可解释性研究员岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-31
- 状态：**建设中**（目标 10 篇 / 28 章 / 100 页）
- 依据：`docs/design/31-alignment-researcher-career-guide.md`、`docs/design/34-guide-system.md`、`src/data/careers/alignment-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个核心问题、连续阅读、少即是多；以 **Kestrel Labs / Project Lantern** 贯穿案例把假设、实验、机制证据、监控与控制连成一条可证伪的研究链。

## 1. 逆向教学设计

**终局能力**：在监督者可能弱于模型、模型可能感知评估、机制证据仍有替代误差的条件下，把“模型是否对齐、是否在隐藏、解释是否可信、监控是否可靠”变成**带假设、对照、效应量、外推边界与失效条件的证据**，并据此支持训练、监控、发布或继续研究。

1. **研究科学（S0）**：可证伪问题、构念与测量、因果识别、对照与预算匹配、效应量/功效/多重比较、预注册与可复现、规模外推与模型差分。
2. **对齐理论（S0–S1）**：外/内对齐、意图与偏好形式化、规范不确定性、Goodhart/规格博弈、mesa-optimization、目标泛化错误、价值聚合、欺骗与权力寻求、可修正性。
3. **偏好与行为塑形（S1–S2）**：偏好数据与奖励模型、RLHF、DPO、宪法式 AI/RLAIF、奖励过优化、PRM/验证器、安全微调、窄微调泛化、对齐伪装、隐藏信号。
4. **可扩展监督（S3）**：弱到强、辩论、IDA、监督实验设计、弱裁判、验证器与测试时计算、监控器校准、PPV 与对抗评估。
5. **可解释性基础（S4）**：线性表示、探针、概念/TCAV、Logit/Tuned Lens、忠实性、注意力/显著性、解释评测、激活修补、必要/充分性、激活转向、内省验证。
6. **机制可解释性（S5）**：叠加、SAE、转码器/跨编码器、SAE 评估、归纳头/事实定位、归因图与电路追踪、模型差分、自动化、内省与安全应用。
7. **欺骗与控制（S6）**：评估感知/沙袋、情境欺骗、隐藏目标与共谋、欺骗实验、抗欺骗训练、CoT 可监控性、探针边界、AI Control、重采样/审计、破坏评估、人机在环预算。
8. **伦理与判断（S7）**：双重用途与发布、文献批判、研究品味、证据到安全案例、治理边界、跨团队协作、前沿迁移。
9. **前沿与表达**：10 个前沿专题（6 页覆盖）、4 页面试、2 个综合挑战、职业成长与技术写作。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位、问题与研究地图 | 认识这个岗位；演进主线与阅读地图 | 5 | 定位与阅读 |
| 2 研究科学：从问题到可辩护的证据 | 提问、测量与因果识别；对照、统计与稳健性；外推、模型差分与可复现 | 10 | S0（C01–C04, C48–C52） |
| 3 对齐理论、规范与优化失配 | 对齐问题与规范；优化失配与策略行为理论；失败模式与证据边界 | 11 | S0–S1（C01–C07） |
| 4 偏好学习、奖励建模与行为塑形 | 偏好数据与奖励模型；反馈扩展与奖励评估；行为干预与泛化 | 11 | S1–S2（C05–C15） |
| 5 可扩展监督、验证与监控 | 可扩展监督理论；监督实验与失效；监控器、校准与对抗 | 10 | S3（C16–C23） |
| 6 可解释性基础：表征、探针与因果干预 | 表征、探针与读出；解释的忠实性与评估；因果干预与机制证据 | 11 | S4（C24–C31） |
| 7 机制可解释性：叠加、SAE、电路与规模化 | 叠加、特征分解与 SAE；电路、归因图与模型差分；规模化、内省与安全应用 | 11 | S5（C32–C39） |
| 8 欺骗、评估感知与 AI Control | 评估感知与策略行为；欺骗检测与可监控性；AI Control 协议与安全案例 | 11 | S6（C40–C47） |
| 9 研究伦理、治理与技术判断 | 研究诚信与品味；从证据到决定 | 7 | S7（C53–C57） |
| 10 前沿、面试与综合挑战 | 研究前沿；面试体系；综合挑战与成长 | 13 | F1–F10、综合 |

逐页清单见下方。每页需满足：1 个 Insight、≥3 个 H2、至少 1 个 Warning/Compare、Reflection、Exercise、FurtherReading；正文 1100–2600 汉字；至少 2 个有效 atom。

## 3. 逐页清单

### 第 1 篇 · 入门 · 岗位、问题与研究地图（5 页）
先看清这个岗位到底对什么负责，再拿到一条从研究问题走到可辩护证据的阅读路线。
- **认识这个岗位**：`what-is-alignment-researcher`、`a-day-in-alignment-research`
- **演进主线与阅读地图**：`alignment-research-history`、`alignment-first-principles`、`how-to-read-this-book`

### 第 2 篇 · 研究科学：从问题到可辩护的证据（10 页）
可证伪问题、因果识别、对照与功效、外推与可复现：后面所有对齐与可解释性研究共同的方法语言。
- **提问、测量与因果识别**：`from-phenomenon-to-falsifiable-hypothesis`、`constructs-measurement-alignment`、`causal-inference-identification`
- **对照、统计与稳健性**：`controls-budget-matching-confounders`、`effect-size-power-bootstrap`、`multiplicity-selection-replication`、`preregistration-open-research`
- **外推、模型差分与可复现**：`scaling-extrapolation-small-models`、`model-diffing-experiment-ledger`、`research-integrity-llm-review`

### 第 3 篇 · 对齐理论、规范与优化失配（11 页）
对齐不是“让模型听话”，而是在规范不确定、优化目标不完备、策略会适应训练的条件下，说清目标、失配与证据边界。
- **对齐问题与规范**：`alignment-problem-inner-outer`、`human-intent-preference-formalization`、`normative-uncertainty-value-pluralism`
- **优化失配与策略行为理论**：`goodhart-spec-gaming-reward-hacking`、`mesa-optimization-deceptive-alignment`、`goal-misgeneralization-emergent-misalignment`、`preference-aggregation-social-choice`
- **失败模式与证据边界**：`sycophancy-power-seeking-deception`、`alignment-faking-situational-behavior`、`inner-alignment-evidence-limits`、`corrigibility-off-switch-incentives`

### 第 4 篇 · 偏好学习、奖励建模与行为塑形（11 页）
偏好数据、RLHF、DPO 与行为微调能改变模型，但它们优化的是代理目标；理解目标推导与失效条件，才能判断“更对齐”是测量、训练还是错觉。
- **偏好数据与奖励模型**：`preference-data-annotation-bias`、`bradley-terry-reward-modeling`、`rlhf-kl-objective-derivation`、`dpo-derivation-assumptions`
- **反馈扩展与奖励评估**：`constitutional-ai-rlaif`、`reward-model-evaluation-overoptimization`、`process-reward-verifiers-supervision`、`behavior-control-safety-finetuning`
- **行为干预与泛化**：`narrow-finetuning-emergent-misalignment`、`alignment-faking-training-pressure`、`data-poisoning-hidden-signals`

### 第 5 篇 · 可扩展监督、验证与监控（10 页）
当监督者弱于被监督模型，如何把“更聪明”变成“更可验证”？弱到强、辩论、IDA、过程验证与监控器构成一条从理论到测量的路线。
- **可扩展监督理论**：`scalable-oversight-problem`、`weak-to-strong-generalization`、`debate-and-ida`
- **监督实验与失效**：`oversight-experiment-design`、`asymmetric-supervision-weak-judges`、`verifier-selection-test-time-compute`、`oversight-evidence-limits`
- **监控器、校准与对抗**：`llm-supervisor-calibration`、`monitor-adversarial-evaluation`、`monitor-ppv-infrastructure`

### 第 6 篇 · 可解释性基础：表征、探针与因果干预（11 页）
解释的词不等于解释的证。先学会从残差流中读出概念，再用因果干预区分“可解码”“被使用”和“足以解释行为”。
- **表征、探针与读出**：`linear-representation-hypothesis`、`probing-decodable-vs-used`、`concept-extraction-tcav`、`logit-lens-tuned-lens`
- **解释的忠实性与评估**：`interpretability-faithfulness`、`attention-saliency-attribution`、`interpretability-evaluation-benchmarks`
- **因果干预与机制证据**：`activation-patching`、`causal-evidence-necessity-sufficiency`、`activation-steering-representation-engineering`、`from-probe-to-causal-claim`

### 第 7 篇 · 机制可解释性：叠加、SAE、电路与规模化（11 页）
从多义神经元到稀疏特征、转码器、归因图与模型差分：机制解释如何从玩具电路走向可审计的真实模型，又在哪里失真。
- **叠加、特征分解与 SAE**：`superposition-polysemanticity`、`sparse-autoencoders`、`transcoders-crosscoders-diffing`、`sae-evaluation-benchmarks`
- **电路、归因图与模型差分**：`circuits-induction-heads-factual-recall`、`attribution-graphs-circuit-tracing`、`model-diffing-finetuning-attribution`
- **规模化、内省与安全应用**：`automated-interpretability-scaling`、`introspection-self-report-verification`、`mechanistic-evidence-safety-case`、`interpretability-hidden-objective-audit`

### 第 8 篇 · 欺骗、评估感知与 AI Control（11 页）
当模型可能知道自己在被评估、可能隐藏意图，监测分数就不再等于安全。用威胁模型、对抗实验与控制协议把“可能被骗”写成可计算的残余风险。
- **评估感知与策略行为**：`eval-awareness-sandbagging`、`in-context-scheming-deception`、`hidden-goals-collusion-audit`
- **欺骗检测与可监控性**：`deception-evaluation-design`、`anti-deception-training-limits`、`cot-faithfulness-monitorability`、`deception-probes-detection-limits`
- **AI Control 协议与安全案例**：`ai-control-threat-model`、`control-protocols-monitor-resample`、`sabotage-eval-control-safety-case`、`human-in-loop-control-budget`

### 第 9 篇 · 研究伦理、治理与技术判断（7 页）
从“做出一个结果”到“值得相信、可以发布、能被治理”：研究品味、双重用途、证据分级、跨团队协作与决策沟通。
- **研究诚信与品味**：`dual-use-publication-ethics`、`literature-critical-appraisal`、`research-agenda-taste`
- **从证据到决定**：`evidence-to-safety-case-governance`、`governance-frontier-research-boundaries`、`cross-team-research-collaboration`、`frontier-tracking-method-transfer`

### 第 10 篇 · 前沿、面试与综合挑战（13 页）
把前八篇的能力放进十个前沿争议、四类面试追问和两个综合调查里：在证据不完整时仍能做出可辩护的研究判断。
- **研究前沿**：`frontier-map`、`frontier-mechanistic-interpretability`、`frontier-introspection-audit`、`frontier-control-safety-case`、`frontier-oversight-measurement`、`frontier-normative-governance`
- **面试体系**：`interview-foundations-derivations`、`interview-alignment-theory`、`interview-interpretability`、`interview-scenarios-system-design`
- **综合挑战与成长**：`capstone-deception-investigation`、`capstone-control-safety-case`、`career-growth-research-communication`

## 4. 教学主线与贯穿案例

- 主线：`可证伪问题与规范 → 目标与偏好代理 → 训练压力下的泛化 → 监督者弱时的验证 → 内部表征与机制 → 特征、电路与模型差分 → 评估感知、欺骗与控制 → 证据、伦理与决策 → 前沿综合`。
- 贯穿案例：Kestrel Labs 的 **Project Lantern** 与 **Tidewater** 评估套件；模型 Kestrel-2（9B / 32 层 / d=4096）与 Prism 小模型族（12M / 85M / 410M / 1.3B）；工具链 PrismScope；实验台账 Fieldnote；评审机构 ARP。
- 所有数字为教学设定，页内算例保持与 `guide-brief.md` 的锚点一致；不把虚构数字写成实证结论。

## 5. 验收约定

- `GUIDE_ROLE=alignment-researcher node scripts/guide-page-lint.mjs --all`：100/100 通过。
- `node scripts/guide-report.mjs --role alignment-researcher --strict --write`：100 页；57/57 能力、45/45 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- `npm run guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser` 通过。
- 四个视角审校（初学者、资深研究者、领域专家、技术编辑）；事实、公式、数值与链接复核；补齐不唯一的引用。

## 6. 交付物

- 正文：`src/content/guides/alignment-researcher/*.mdx`（100 页）
- 清单与配置：`src/data/guides/books.json`、`scripts/guide-report.mjs`、`package.json`、测试。
- 文档：`guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、`guide-final-report.md`。
