# 写作简报 · 统计推断与效应量

- 主题 ID：`ev.res.stats`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/stats.md`
- 单元目录：`src/content/handbook/eval/res/stats/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.statistics
- 相关主题：ev.eval.stats, ev.res.experiment, ev.res.method, ev.res.repro, ev.eval.theory
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

统计推断把观测差异与随机噪声区分开：报告点估计与置信区间，选择合适检验，计算效应量、功效与多重比较校正。它反对把 p<0.05 当作唯一结论，也反对只报均值不报方差；在 LLM 研究中特别要处理配对题目结构、非正态指标和模型/任务选择偏差。

## 本模块知识单元（按顺序写独立文件）

### 1. 估计、标准误与置信区间（`ev.res.stats.estimate`）
- 文件：`src/content/handbook/eval/res/stats/estimate.md`
- order：1
- 摘要：点估计必须与不确定性一起报告。置信区间表达采样变异范围，不能覆盖模型选择、数据污染等系统偏差；bootstrap 适合 F1、胜率、分位数等非正态指标，需按独立数据单元（题目、文档或用户）重采样，并用配对/分层 bootstrap 处理样本相关性。
- 必须覆盖的要点：
  - 报告点估计、标准误与置信区间，区分统计显著性与实际重要性
  - bootstrap 重采样适合非正态指标（F1、胜率、分位数），按题目或样本单元重采样
  - 配对/分层 bootstrap 处理同题比较与分层数据，避免把相关样本当独立
  - 置信区间只反映采样不确定性，不涵盖模型选择、污染与测量偏差
  - 配对或分层 bootstrap 保持题目与群组结构；方差分解区分题目难度、种子、提示、解码与评审器贡献
- 绑定来源 ID：efron-1979、errorbars-2024、judge-verdict-variance-2026

### 2. 假设检验、p 值与常见检验（`ev.res.stats.test`）
- 文件：`src/content/handbook/eval/res/stats/test.md`
- order：2
- 摘要：p 值是在原假设下观测到当前或更极端结果的概率，不是原假设为真的概率。需事先定义原假设、统计量与单双尾，并同时报告效应量和置信区间；常见检验包括 t 检验、ANOVA、置换检验、Wilcoxon 与配对二值 McNemar，ASA 声明反对机械使用 0.05 阈值。
- 必须覆盖的要点：
  - p 值解释：原假设下观测到该或更极端结果的概率，不是原假设为真的概率
  - 检验选择依数据结构：配对二值用 McNemar，非正态用置换或 Wilcoxon
  - 同时报告效应量与置信区间，避免只报 p 值或机械用 0.05 决策
  - 检验假设（独立、方差齐性、分布）需核查，违反时换用稳健或随机化方法
  - 研究设计需预先规划功效、等效性/ROPE 与顺序/批次设计；裁判判词方差与评估功效影响最小可检测差异
- 绑定来源 ID：asa-pvalue-2016、dror-2018、evaluation-power-2026、judge-aggregation-2026

### 3. 效应量、统计功效与样本量（`ev.res.stats.effect`）
- 文件：`src/content/handbook/eval/res/stats/effect.md`
- order：3
- 摘要：效应量（Cohen's d、η²、R²、胜率差）让不同研究可以累积比较；统计功效是发现真实效应的概率，取决于效应量、显著性水平和样本量。事后功效分析不可靠，应做事前功效/精度规划或事后报告置信区间精度；多终点研究要区分主次指标。
- 必须覆盖的要点：
  - 效应量指标：Cohen's d、η²、R²、胜率差与相对提升，用于跨研究比较
  - 功效分析：效应量越小、显著性阈值越严，所需样本量越大
  - 先验功效或精度规划优于事后功效分析；事后可报告置信区间宽度
  - 区分主终点与次终点，避免把探索性结果包装为确认性发现
  - 统计功效规划与等效性/ROPE 应同时报告：统计显著、实际重要与可忽略差异需要分别判断
- 绑定来源 ID：lakens-2013、asa-pvalue-2016、evaluation-power-2026、multiverse-analysis-2024

### 4. 多重比较、选择偏差与等效性检验（`ev.res.stats.multiple`）
- 文件：`src/content/handbook/eval/res/stats/multiple.md`
- order：4
- 摘要：多次比较、多数据集、多超参会放大假阳性，需要 FDR/FWER 校正；只报告最佳种子或最佳数据集会夸大效果。若目标是证明“差异可忽略”，应做等效性检验或贝叶斯区间，而不是把“不显著”解释为“相同”。
- 必须覆盖的要点：
  - Benjamini-Hochberg 控制 FDR；Bonferroni/Holm 控制 FWER，需说明选择
  - 模型、种子、数据集与指标的选择偏差会系统性夸大效应，需报告全部运行
  - 等效性检验（TOST）与贝叶斯区间用于证明差异在可忽略范围内
  - 负结果与全部实验记录公开，减少发表偏倚与“文件抽屉”问题
  - 多宇宙分析与规格曲线显式化选择偏差；AI 裁判的顺序、批次与聚合选择本身也是多重比较来源
- 绑定来源 ID：statsmodels-multipletests、lakens-2013、multiverse-analysis-2024、judge-aggregation-2026、evaluation-power-2026

### 5. 评估方差分解、多宇宙分析与稳健推断（`ev.res.stats.variance`）
- 文件：`src/content/handbook/eval/res/stats/variance.md`
- order：5
- 摘要：评测分数是题目、模型、种子、提示、解码与评审器共同作用的随机变量。本单元把方差分解、配对或分层 bootstrap、重复运行、多宇宙或规格曲线、AI 裁判聚合与等效性/ROPE 放进同一研究设计框架，回答「差异是否超出选择与噪声」。
- 必须覆盖的要点：
  - 方差来源：题目抽样与难度、模型/种子/训练随机性、提示与解码、评审器或标注者、数据版本；分层报告优于单一均值
  - 估计：配对或分层 bootstrap 保持题目与群组结构；重复运行报告均值、区间与失败运行；避免把同题比较当独立样本
  - 多宇宙与规格曲线：枚举合理分析选择（指标、聚合、过滤、模型选择），报告选择分布而非只挑最显著结果
  - AI 裁判聚合：顺序、批次、重复与聚合方式会改变排序；需随机化、重复与设计效应校正
  - 等效性/ROPE：不显著不等于相等，需预先定义可忽略差异并做等效性检验或贝叶斯区间
- 绑定来源 ID：errorbars-2024、multiverse-analysis-2024、judge-verdict-variance-2026、judge-aggregation-2026、evaluation-power-2026、psychometric-judge-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `lakens-2013` · paper · 2013 · Calculating and reporting effect sizes to facilitate cumulative science: a practical primer for t-tests and ANOVAs — Daniël Lakens；同行评议；效应量实践指南 https://doi.org/10.3389/fpsyg.2013.00863
- `efron-1979` · paper · 1979 · Bootstrap Methods: Another Look at the Jackknife — Bradley Efron；同行评议；bootstrap 原始论文 https://doi.org/10.1214/aos/1176344552
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `judge-verdict-variance-2026` · paper · 2026 · Pinned and Still Unstable: Within-Judge Verdict Variance and the Noise Floor of LLM-as-Judge Leaderboards — Krishna Chytanya Ayyagari；预印本（2026-09）；LLM-as-Judge 排行榜中裁判判词方差与噪声下限 https://arxiv.org/abs/2609.33044v2
- `judge-aggregation-2026` · paper · 2026 · Trustworthy Method Comparison with AI Judges: Estimation and Design under Order, Batch, and Aggregation Effects — Tianxi Li, Jie Ding；预印本（2026-10）；AI 裁判比较中的顺序、批次与聚合效应估计与设计 https://arxiv.org/abs/2610.07755v1
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `dror-2018` · paper · 2018 · The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing — Rotem Dror et al.；同行评议；NLP 显著性检验指南 https://aclanthology.org/P18-1128/
- `statsmodels-multipletests` · docs · 2024 · statsmodels: Multiple comparisons — statsmodels developers；官方文档；BH/FDR 与 FWER 多重比较校正实现 https://www.statsmodels.org/stable/stats.html
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877

单元绑定来源：
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `dror-2018` · paper · 2018 · The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing — Rotem Dror et al.；同行评议；NLP 显著性检验指南 https://aclanthology.org/P18-1128/
- `efron-1979` · paper · 1979 · Bootstrap Methods: Another Look at the Jackknife — Bradley Efron；同行评议；bootstrap 原始论文 https://doi.org/10.1214/aos/1176344552
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `judge-aggregation-2026` · paper · 2026 · Trustworthy Method Comparison with AI Judges: Estimation and Design under Order, Batch, and Aggregation Effects — Tianxi Li, Jie Ding；预印本（2026-10）；AI 裁判比较中的顺序、批次与聚合效应估计与设计 https://arxiv.org/abs/2610.07755v1
- `judge-verdict-variance-2026` · paper · 2026 · Pinned and Still Unstable: Within-Judge Verdict Variance and the Noise Floor of LLM-as-Judge Leaderboards — Krishna Chytanya Ayyagari；预印本（2026-09）；LLM-as-Judge 排行榜中裁判判词方差与噪声下限 https://arxiv.org/abs/2609.33044v2
- `lakens-2013` · paper · 2013 · Calculating and reporting effect sizes to facilitate cumulative science: a practical primer for t-tests and ANOVAs — Daniël Lakens；同行评议；效应量实践指南 https://doi.org/10.3389/fpsyg.2013.00863
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877
- `statsmodels-multipletests` · docs · 2024 · statsmodels: Multiple comparisons — statsmodels developers；官方文档；BH/FDR 与 FWER 多重比较校正实现 https://www.statsmodels.org/stable/stats.html

## 技术演进上下文

- 阶段「问题背景」：经验研究依赖观察、假设与实验，但机器学习早期论文常以单次结果、单一数据集和对比弱基线宣称进步。科学方法中的可证伪性、对照、随机化与重复原则提供反思框架；随着复现失败积累，社区开始系统讨论研究方法与证据标准问题。（局限：研究问题与基准指标脱节，过度概括、弱对照与选择性报告普遍存在。）
- 阶段「理论基础」：实验设计理论（Fisher、NIST/DOE 手册）给出随机化、重复、区组与因子设计；统计推断理论区分估计、假设检验、功效与多重比较；科学哲学讨论证伪、竞争假设与归纳风险。这些理论为“从观测差异推出因果结论”提供必要条件与误差框架。（局限：经典实验设计假设环境受控、样本独立，直接迁移到大规模 ML 训练与开放基准时需重新审视。）
- 阶段「早期方法」：NLP/ML 论文逐步采用对照实验、消融与统计显著性检验：BLEU 等自动指标的置信区间与 bootstrap、Dror 等的显著性检验指南、Koehn 的配对 bootstrap 方法。实验从“跑一次看分数”转向报告多次运行、方差和基线差异，模型/任务比较开始有统计意识。（局限：显著性检验常被误用，p<0.05 替代效应量；多指标与多数据集选择偏差仍普遍。）
- 阶段「核心瓶颈」：可复现性危机集中暴露：代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致；同时 p-hacking、HARKing、只在最佳种子或最佳数据集上报告结果，以及 LLM 算力对比不公平（预算/数据/调参次数不匹配）使结论难以累积。（局限：补做复现成本高、激励不足；论文页数限制和激烈竞赛进一步压缩方法披露。）
- 阶段「当前主流」：主流研究实践包括：预注册分析计划（或实验登记）、配对/分层 bootstrap 置信区间、效应量与功效报告、多重比较校正、固定随机种子与多次运行、公开代码/数据/提示、使用实验追踪和论文清单；AI 论文普遍附模型卡或系统卡，评估强调误差棒和污染控制。（局限：执行质量参差，计算与隐私限制让完全开放困难；统计规范在会议之间仍不统一。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：前沿 · RL 泛化与尺度
- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- 对齐与可解释性研究员（`alignment-research`）：前沿 · 对齐理论与优化前沿
- 数学与 AI 基础理论（`foundations`）：进阶 · 评估、因果与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
