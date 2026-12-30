# 大模型算法研究员指南 · 创作进度与一致性记录

- 完成日期：2026-12-30
- 当前阶段：**92 页正文、站点集成、四视角审校、自动与浏览器验收全部完成**
- 规模：10 篇 / 21 章 / 92 页；正文 147,512 汉字（平均 1,603 字/页，预计阅读 486 分钟）
- 贯穿案例：Vela Lab 的 Forge 研究平台、Lens 评估系统与 Trace 数据归因工具；Vela-7B/70B 基座 → Vela-R1（推理 RL）→ Vela-M（多模态）→ Vela-A（Agent）

## 1. 阶段检查表

- [x] P1 深度调研与岗位能力分析：复用并复核 57 项能力、110 个职业主题、36 道面试题、10 个研究前沿、30 条 A 级招聘证据
- [x] P2 逆向课程设计：确定六层研究能力、10 篇 21 章 92 页结构、先修顺序与贯穿案例（`guide-plan.md`、`guide-spec.json`）
- [x] P3 第 1–2 篇（入门、基础）14 页
- [x] P4 第 3 篇（核心理论）13 页
- [x] P5 第 4 篇（关键技术）12 页
- [x] P6 第 5 篇（理解与测量）13 页
- [x] P7 第 6–7 篇（研究实现、高级进阶）16 页
- [x] P8 第 8–9 篇（专家专题、研究前沿）17 页
- [x] P9 第 10 篇（面试与综合挑战）7 页
- [x] P10 项目集成：manifest、SVG 图示、报告脚本、npm 脚本、Guide 测试、浏览器测试、catalog 索引、README 与设计文档
- [x] P11 四视角审校：初学者、资深工程师、领域专家、技术编辑
- [x] P12 全书验收：strict 报告、guide:check、check、build、全量测试、浏览器测试
- [x] P13 最终报告：`guide-final-report.md`（交付摘要、四视角审校、验收证据、剩余缺口与维护规则）

## 2. 质量门禁

| 检查 | 结果 |
| --- | --- |
| 结构 | 10 篇 / 21 章 / 92 页；每页 1 个 Insight、Warning/Compare、Reflection、Exercise、FurtherReading；每页 ≥ 3 个二级标题 |
| 长度 | 1,504–2,161 汉字（平均 1,603；目标 1,500–2,100，仅最长专题页 2,161，硬下限 1,100，提示上限 2,600），全部页面达到 1,500 字目标 |
| 覆盖 | 57/57 能力；110/110 职业主题；36/36 面试题；10/10 研究前沿 |
| 原子关联 | 92/92 页至少 2 个真实 atoms；Term / AtomRef 全部可解析；站内页链接无断链 |
| 写作原语 | Insight 92、Warning 92、Compare 79（158 个 CompareSide）、Example 74、Reflection 92、Exercise 92、FurtherReading 92；Disclosure 1、Note 1、Tip 1、Callout 1、Quote 1、Term 4、AtomRef 1、Figure 1、mermaid 3、代码块 23、表格 64、公式 62 |
| 构建 | `npm run check` 0 errors / 0 warnings；`npm run build` 成功，2,283 个 HTML |
| 测试 | `npm run guide:check` 19/19；`npm test` 169/169 |
| 浏览器 | 桌面与 320px 窄屏通过，含 92 页目录/进度、Insight、Figure、Term、KaTeX、代码复制、收藏、继续阅读与 axe；`browser checks passed` |
| 报告 | `node scripts/guide-report.mjs --role researcher --strict`：0 issues / 0 warnings |
| 链接 | 外链 131 个（93 个唯一 arXiv ID 经 arXiv API 核验存在且标题与引用一致；非 arXiv 链接逐个请求核验，仅站点自身反爬 403 视为可达） |

最终交付与审校记录见 [guide-final-report.md](guide-final-report.md)。

## 3. 术语与符号约定

- 研究流程八步（WF1–WF8）：现象与竞争假设、研究方案与预算、数据/基线与实现、训练与过程监测、统计分析与外推、机制解释与评估审计、方法沉淀与交接、发布复盘与议程更新。
- 统计：效应量 $\Delta$、置信区间 CI、最小可检测效应 MDE、预注册、多重比较校正（Holm/BH）、配对检验/McNemar、bootstrap。
- 模型：参数量 $N$、训练 token 数 $D$、算力 $C\approx 6ND$、幂律 $L(N,D)=E+A/N^{\alpha}+B/D^{\beta}$、KL 系数 $\beta$、pass@k 无偏估计 $\hat{\text{pass@}k}=1-\binom{n-c}{k}/\binom{n}{k}$。
- 所有教学数字标注“示意/算例/假设”；真实论文数字按原文口径引用。
- 证据分层：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注，不写成定论。
- 案例：Vela Lab（Forge / Lens / Trace）；Vela-7B/70B → Vela-R1 → Vela-M → Vela-A。

## 4. 集成清单

- `src/data/guides/books.json`：`researcher` 条目（10 篇 / 21 章 / 92 页）
- `src/content/guides/researcher/*.mdx`：92 页正文
- `public/guides/researcher-loop.svg`：研究闭环图
- `scripts/guide-report.mjs`：`researcher` 配置
- `package.json`：`guide:report:researcher`、`guide:lint:researcher` 与总报告
- `tests/guides.test.mjs`：manifest、92 页、组件、构建页、catalog 断言
- `tests/browser.mjs`：岗位落地页、Figure、Term、KaTeX、代码复制、进度与收藏
- `docs/careers/researcher/guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、`guide-final-report.md`、`guide-spec.json`
- 根 README、`docs/design/34-guide-system.md`、`docs/design/25-researcher-career-guide.md`、`src/content/guides/README.md`

## 5. 维护规则

1. 改页后运行 `npm run guide:lint:researcher`、`node scripts/guide-report.mjs --role researcher --strict` 与 `npm run guide:check`。
2. 新增/删除页面同步 manifest、测试页数与浏览器读数；每季度按 `researcher-frontier.json` 复核前沿页。
3. 新外链优先对齐 `src/data/knowledge/sources.json`；无法对齐时必须是可核实的论文或官方仓库，并说明证据等级。
4. 保持一页一问题、先结论后机制、必有边界与练习；共享概念在本岗位语境重讲，不复制原子正文。
5. 修改面试题或能力映射时同步核对 `researcher-model.json` 与 `researcher-interview/`，保持 57 项能力、110 个主题、36 道题、10 个前沿的覆盖门禁。

## 6. 写作批次记录

| 批次 | 页面 | 状态 |
| --- | --- | --- |
| 锚点 | what-is-llm-researcher、a-day-in-research、research-history、research-first-principles | 完成 |
| B01 | how-to-read-this-book、linear-algebra-and-high-dimensional-geometry、probability-concentration-and-statistics、information-theory-kl-and-mutual-information | 完成 |
| B02 | optimization-sgd-adam-and-convergence、learning-theory-generalization-and-overparameterization、causality-shift-and-ood、transformer-tokenizer-and-language-modeling | 完成 |
| B03 | training-compute-memory-and-parallelism、measurement-inference-and-experiment-basics、architecture-expressivity-and-length-generalization、attention-rotary-and-long-context | 完成 |
| B04 | moe-sparse-and-efficient-architectures、diffusion-parallel-decoding-and-generation、tokenization-vocab-and-representation、pretraining-objective-and-batch | 完成 |
| B05 | scaling-laws-and-compute-optimal、extrapolation-limits-and-ranking-reversal、data-mixture-quality-and-dedup、synthetic-data-self-training-and-loops | 完成 |
| B06 | long-context-midtraining-and-continued-pretraining、training-stability-optimizers-and-numerics、data-attribution-and-influence-functions、sft-instruction-data-and-capability-adaptation | 完成 |
| B07 | reward-modeling-preference-and-dpo-theory、rlhf-objectives-online-preference-and-kl、posttraining-evaluation-and-capability-regression、chain-of-thought-supervision-and-verifiers | 完成 |
| B08 | policy-gradient-gae-and-trust-region、rlvr-verifiable-rewards-and-algorithm-family、credit-assignment-exploration-and-long-horizon、test-time-scaling-search-and-compute-optimal | 完成 |
| B09 | tool-use-program-execution-and-reasoning、offline-rl-and-multiagent-learning、scalable-oversight-and-alignment-failures、probing-attribution-and-representation-analysis | 完成 |
| B10 | mechanistic-interpretability-circuits-and-sae、causal-interventions-and-mechanism-evidence、training-dynamics-phase-transitions-and-capability-formation、interpretability-for-safety-audit-and-monitoring | 完成 |
| B11 | evaluation-construct-validity-and-benchmark-design、capability-measurement-emergence-and-lifecycle、evaluation-statistics-effect-size-and-power、llm-judges-human-eval-and-agreement | 完成 |
| B12 | contamination-leakage-and-dynamic-evaluation、agent-long-context-and-multimodal-evaluation、safety-evaluation-red-teaming-and-evaluation-awareness、evaluation-engineering-versioning-and-reproducibility | 完成 |
| B13 | from-phenomenon-to-falsifiable-hypothesis、controls-ablations-and-factorial-design、statistical-inference-power-and-robustness、pre-registration-experiment-ledgers-and-decision-records | 完成 |
| B14 | reproducible-experiment-platform-and-workflow、reproducibility-audit-and-artifact-packaging、research-compute-budget-and-cost-modeling | 完成 |
| B15 | literature-review-evidence-grading-and-agenda、small-scale-extrapolation-and-scaling-experiments、research-taste-agenda-setting-and-portfolio、paper-model-cards-data-cards-and-open-release | 完成 |
| B16 | research-ethics-licensing-dual-use-and-integrity、research-to-production-handoff、automated-research-systems-and-experiment-loops、research-agent-verification-supervision-and-responsibility | 完成 |
| B17 | ai-for-science-and-cross-domain-discovery、multimodal-and-unified-representation-research、agent-capability-tool-use-and-long-horizon-research、embodied-and-generative-model-research | 完成 |
| B18 | algorithm-system-co-design-and-compute-constraints、research-safety-ai-control-and-frontier-risk、expert-judgment-uncertainty-and-research-tradeoffs、negative-results-and-failure-boundaries | 完成 |
| B19 | frontier-map、frontier-scaling-data-and-synthetic、frontier-rl-scaling-async-and-long-horizon、frontier-test-time-compute-and-budget-optimal | 完成 |
| B20 | frontier-evaluation-metascience、frontier-mechanistic-interpretability-at-scale、frontier-oversight-and-ai-control、frontier-automated-research-and-verification | 完成 |
| B21 | frontier-posttraining-merging-and-continual、frontier-data-attribution-and-architecture、interview-map、interview-foundations-and-derivations | 完成 |
| B22 | interview-principles-and-scenarios、interview-system-design-and-followups、capstone-challenges、career-growth、research-writing-and-communication | 完成 |
| 审校 | 数值复核、外链核验、组件补齐、MDX 修复、四视角审校 | 完成 |
