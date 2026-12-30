# 强化学习工程师指南 · 创作进度与一致性记录

- 完成日期：2026-12-30
- 当前阶段：**92 页正文、站点集成、四视角审校、自动与浏览器验收全部完成**
- 规模：10 篇 / 24 章 / 92 页；正文 182,911 汉字（平均 1,988 字/页，预计阅读 709 分钟）
- 贯穿案例：Meridian Lab 的 Orbit RL 栈（Orbit-Train / Orbit-Rollout / Orbit-Gym / Orbit-Judge / Orbit-Eval）；Atlas-7B/32B 基座 → Mara-R1（RLVR）→ Mara-R2（Agentic RL）→ Mara-R3（异步规模化）

## 1. 阶段检查表

- [x] P1 深度调研与岗位能力分析：复用并复核 54 项能力、89 个职业主题、36 道面试题、10 个研究前沿、30 条 A 级招聘证据
- [x] P2 逆向课程设计：确定五层能力、10 篇 24 章 92 页结构、先修顺序与贯穿案例（`guide-plan.md`、`guide-spec.json`）
- [x] P3 第 1–3 篇（入门、基础、核心理论）23 页
- [x] P4 第 4 篇（关键技术）21 页
- [x] P5 第 5–6 篇（工程实现、生产实践）18 页
- [x] P6 第 7–8 篇（高级进阶、专家专题）15 页
- [x] P7 第 9–10 篇（研究前沿、面试与综合挑战）15 页
- [x] P8 项目集成：manifest、SVG 图示、报告脚本、npm 脚本、Guide 测试、浏览器测试、catalog 索引、README 与设计文档
- [x] P9 四视角审校：初学者、资深工程师、领域专家、技术编辑
- [x] P10 全书验收：strict 报告、guide:check、check、build、全量测试、浏览器测试
- [x] P11 87 端口发布与产物抽查（备份 `output/lan/previous-1798635956`；92/92 页 200，目录含 `guide.rl-engineer`）
- [x] P12 最终报告：`guide-final-report.md`（交付摘要、四视角审校记录、验收证据、剩余缺口与维护规则）

## 2. 质量门禁

| 检查 | 结果 |
| --- | --- |
| 结构 | 10 篇 / 24 章 / 92 页；每页 1 个 Insight、Warning/Compare、Reflection、Exercise、FurtherReading；每页 ≥ 3 个二级标题 |
| 长度 | 1,594–2,312 汉字（目标 1,500–2,100；硬上限 2,600），无过短或超长页面 |
| 覆盖 | 54/54 能力；89/89 职业主题；36/36 面试题；10/10 研究前沿 |
| 原子关联 | 92/92 页至少 2 个真实 atoms；Term / AtomRef 全部可解析；站内页链接无断链 |
| 写作原语 | Insight 92、Warning 91、Compare 33、Example 27、Disclosure 5、Term 23、AtomRef 23、Quote 1、Note 1、Tip 1、Callout 1、Figure 1、Mermaid 7、代码块 93、表格 138、公式 218 |
| 构建 | `npm run check` 0 errors / 0 warnings；`npm run build` 成功，2,191 个 HTML |
| 测试 | `npm run guide:check` 17/17；`npm test` 167/167 |
| 浏览器 | 桌面与 320px 窄屏通过，含 92 页目录/进度、Insight、Figure、Term/AtomRef、KaTeX、代码复制、收藏、继续阅读与 axe；`browser checks passed` |
| 报告 | `node scripts/guide-report.mjs --role rl-engineer --strict`：0 issues / 0 warnings |
| 发布 | 87 端口 `/guides/rl-engineer/` 200，92/92 页 200，目录条目 `pages: 92`，未知路径 404 |

最终交付与审校记录见 [guide-final-report.md](guide-final-report.md)。

## 3. 术语与符号约定

- 策略 $\pi_\theta$、旧策略 $\pi_{\text{old}}$、参考策略 $\pi_{\text{ref}}$、行为策略 $\mu$（离策略/OPE 语境；个别页按惯例写作 $\pi_b$）、奖励 $r$、折扣 $\gamma$、GAE $\lambda$、KL 系数 $\beta$、真值优势 $A^\pi$、估计优势 $\hat A$、裁剪 $\epsilon$、组大小 $G$、学习率 $\eta$。
- GRPO 组内优势默认使用总体标准差（除以 $G$）；正文明确说明原论文未指定 ddof、PyTorch/TRL 等默认样本标准差，训练与评估必须固定口径。
- KL 项区分按 token 平均与按序列求和；pass@k 用无偏估计 $\hat{\text{pass@}k}=1-\binom{n-c}{k}/\binom{n}{k}$。
- 所有教学数字标注“示意/算例/假设”；真实论文数字按原文口径引用。
- 经典 RL 与 LLM RL 并重；函数逼近、策略梯度、信任域等共享概念在当前岗位语境重讲，不复制原子正文或其它指南段落。

## 4. 集成清单

- `src/data/guides/books.json`：`rl-engineer` 条目
- `src/content/guides/rl-engineer/*.mdx`：92 页正文
- `public/guides/rl-loop.svg`：RL 工程闭环图
- `scripts/guide-report.mjs`：`rl-engineer` 配置
- `package.json`：`guide:report:rl`、`guide:lint:rl` 与总报告
- `tests/guides.test.mjs`：manifest、92 页、组件、构建页、catalog 断言
- `tests/browser.mjs`：岗位落地页、Figure、Term、KaTeX、代码复制、进度与收藏
- `docs/careers/rl-engineer/guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、`guide-final-report.md`、`guide-spec.json`
- 根 README、`docs/design/34-guide-system.md`、`src/content/guides/README.md`

## 5. 维护规则

1. 改页后运行 `npm run guide:lint:rl`、`node scripts/guide-report.mjs --role rl-engineer --strict` 与 `npm run guide:check`。
2. 新增/删除页面同步 manifest、测试页数与浏览器读数；每季度按 `rl-frontier.json` 复核前沿页。
3. 新外链优先对齐 `src/data/knowledge/sources.json`；无法对齐时必须是可核实的论文或官方仓库，并说明证据等级。
4. 保持一页一问题、先结论后机制、必有边界与练习；共享概念在本岗位语境重讲，不复制原子正文。

## 6. 写作批次记录

| 批次 | 页面 | 状态 |
| --- | --- | --- |
| 锚点 | `what-is-rl-engineer`、`how-to-read-this-book` | 完成 |
| B01 | a-day-in-rl-engineering、rl-engineering-history、rl-first-principles | 完成 |
| B02 | probability-and-decision-models、optimization-and-function-approximation、statistics-and-experiment-design、rl-evaluation-metrics | 完成 |
| B03 | transformer-tokenizer-and-logprobs、training-memory-and-parallelism、inference-and-rollout-basics、rl-data-trajectories-and-environments | 完成 |
| B04 | mdps-pomdps-and-objectives、value-functions-bellman-and-dp、monte-carlo-td-and-dqn、policy-gradient-and-variance | 完成 |
| B05 | actor-critic-and-gae、trust-region-ppo-and-kl、off-policy-correction-and-staleness、reward-design-and-misspecification、credit-assignment-and-exploration、offline-rl-and-ope | 完成 |
| B06 | llm-as-bandit-and-token-mdp、rlhf-ppo-reward-model-and-kl、dpo-and-online-preference、grpo-group-relative-advantage、grpo-variants-dapo-gspo | 完成 |
| B07 | rlvr-verifier-and-reasoning、cold-start-long-cot-and-curriculum、length-entropy-and-stability、reward-model-calibration-and-overoptimization、process-reward-and-generative-judge、reward-hacking-and-audit、multi-reward-and-constrained-objectives | 完成 |
| B08 | rollout-trajectories-and-data、rl-environments-and-sandboxes、task-generation-curriculum-and-randomization、async-rl-weightsync-and-staleness、trajectory-filtering-replay-and-contamination | 完成 |
| B09 | multi-turn-agentic-rl、search-code-and-computer-use-rl、long-horizon-memory-and-pomdp、multi-agent-self-play-and-population、build-reinforce-and-gae、build-dqn-and-replay、build-ppo-and-trust-region | 完成 |
| B10 | build-grpo-rlvr-loop、build-reward-model-and-verifier、build-offline-rl-and-ope、build-agentic-rl-env-and-rollout、build-distributed-rl-architecture、build-eval-and-run-health-harness、distributed-rl-architecture-and-scheduling、memory-parallelism-and-numerics | 完成 |
| B11 | rollout-throughput-and-cost-modeling、reliability-checkpointing-and-observability、experiment-design-and-attribution、generalization-and-ood-evaluation、contamination-and-dynamic-evaluation、statistics-for-rl-experiments、production-feedback-and-continual-improvement、rl-scaling-laws-and-compute-allocation | 完成 |
| B12 | rl-scaling-experiments、generalization-elicitation-and-diversity、continual-learning-plasticity-and-self-training、reward-overoptimization-diagnosis、training-failure-forensics、reproducibility-and-recipe-transfer、capacity-cost-and-cluster-economics | 完成 |
| B13 | safety-constrained-rl、scalable-oversight-and-ai-control、training-audit-env-security-and-governance、rl-for-generative-and-multimodal-models、rl-for-control-robotics-and-games、rl-for-industry-decisions、expert-tradeoffs-and-architecture-judgment | 完成 |
| B14 | frontier-map、frontier-agentic-rl-and-environments、frontier-group-relative-and-sequence-level、frontier-async-rl-and-rollout-economics、frontier-reward-verifier-and-hacking、frontier-rl-scaling-and-generalization、frontier-multi-agent-open-ended-and-continual、frontier-safety-oversight-and-domain-extensions | 完成 |
| B15 | interview-map、interview-foundations-and-derivations、interview-principles-and-scenarios、interview-system-design、interview-followups-and-communication、capstone-challenges、career-growth | 完成 |
