# 写作简报 · 对照实验、消融与混杂

- 主题 ID：`ev.res.experiment`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/experiment.md`
- 单元目录：`src/content/handbook/eval/res/experiment/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method, fnd.ml.statistics
- 相关主题：ev.res.stats, ev.res.scaling, ev.eval.theory, ev.res.repro, fnd.ml.causal
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

干净对照是因果归因的基础。主题覆盖自变量与因变量定义、可比较基线、等算力/等数据预算、消融与因子设计、混杂变量和内部/外部效度；在 LLM 研究中，数据规模、训练步数、提示模板、评测脚本与调参次数都是必须控制的混杂。

## 本模块知识单元（按顺序写独立文件）

### 1. 自变量、因变量与对照设计（`ev.res.experiment.control`）
- 文件：`src/content/handbook/eval/res/experiment/control.md`
- order：1
- 摘要：实验设计先定义操纵的自变量、测量的因变量与保持不变的协变量。对照包括无处理基线、强基线和消融；随机化或配对用于控制隐藏混杂。预注册主指标能避免事后从多指标中挑选“最好看”的结果。
- 必须覆盖的要点：
  - 明确自变量、因变量与不变协变量，避免同时改动多个因素导致归因不清
  - 对照类型：无处理基线、强基线（公平的现有方法）与消融（移除组件）
  - 随机化/配对（数据划分、题目分配、种子）控制隐藏混杂与顺序效应
  - 固定主指标与分析计划，避免事后挑选最有利的指标
  - 配对、整群与分层随机化可处理题目难度、种子相关与用户/数据集依赖；干扰与溢出会破坏可比较性
- 绑定来源 ID：nist-handbook、ml-repro-checklist、multiverse-analysis-2024、harness-disclosure-2026

### 2. 混杂变量与计算预算匹配（`ev.res.experiment.confound`）
- 文件：`src/content/handbook/eval/res/experiment/confound.md`
- order：2
- 摘要：LLM 实验的主要混杂包括模型规模、数据量、训练步数、算力、提示模板、解码参数、评测器与调参次数。比较方法应在等算力/等数据/等推理预算下进行，或报告预算曲线；分层、配对与回归可用于控制残余混杂。
- 必须覆盖的要点：
  - 常见混杂：模型规模、数据量、训练步数、算力、提示模板、解码与评分器
  - 预算匹配：等算力、等数据或等推理成本比较，否则报告预算—性能曲线
  - 调参公平：所有方法共享搜索预算、早停规则与超参选择流程
  - 用分层、配对、协变量回归与敏感性分析估计残余混杂影响
  - 用因果图与识别假设做最小回顾：观察比较（不同模型或配比）不等于因果；评估失败例证与混杂理论区分
- 绑定来源 ID：nist-handbook、evalsafetygap-2026、frauen-2026-causal-llm、causal-discovery-bench-2026

### 3. 消融、因子设计与归因（`ev.res.experiment.ablation`）
- 文件：`src/content/handbook/eval/res/experiment/ablation.md`
- order：3
- 摘要：消融通过移除或替换组件检验其因果贡献，但要防止连带破坏导致误判。因子设计（如 2×2）同时估计主效应与交互效应，比单变量消融信息更全；负对照和随机化消融（乱序、打乱标签、替换为随机模块）用于排除实现伪影。
- 必须覆盖的要点：
  - 消融设计要区分移除、替换与打乱，并警惕连带破坏造成的过度归因
  - 因子设计在可承受运行数与交互假设下更高效，需报告主效应、交互效应与多重比较
  - 报告消融后的训练成本、可替代组件和失败模式，而不只报分数下降
  - 负对照：随机化模块、打乱标签或乱序输入用于发现实现与数据伪影
  - 全因子或部分因子设计需与多重比较校正、多重宇宙分析结合，避免从大量消融中挑选显著结果
- 绑定来源 ID：nist-handbook、ml-repro-checklist、multiverse-analysis-2024、judge-aggregation-2026

### 4. 基线公平性、提示敏感性与内外效度（`ev.res.experiment.baseline`）
- 文件：`src/content/handbook/eval/res/experiment/baseline.md`
- order：4
- 摘要：基线应是最强公开方法与同预算的朴素方法，避免稻草人对照。提示模板、少样本示例与解码参数会带来数个百分点波动，需要敏感性分析和置信区间；内部效度关注因果是否成立，外部效度关注结论能否跨数据域、语言、模型规模和部署场景成立。
- 必须覆盖的要点：
  - 基线选择：强基线加上同预算朴素基线，避免只与弱方法比较
  - 共享提示、解码、评测脚本与调参预算，报告提示敏感性分析与方差
  - 报告均值、种子数、失败运行与剔除标准，不用最好结果代表方法
  - 内部效度靠随机化与操作化；外部效度靠跨域、跨语言、跨规模验证
  - 等预算基线要对齐 harness、评测脚本与模型快照；否则工具或版本差异会被误读为方法能力
- 绑定来源 ID：errorbars-2024、nature-repro-2016、harness-disclosure-2026

### 5. 因果识别、准实验与干扰效应（`ev.res.experiment.causal`）
- 文件：`src/content/handbook/eval/res/experiment/causal.md`
- order：5
- 摘要：LLM 研究常用观察比较（不同模型、数据配比或提示）冒充因果结论。本单元讲实验设计层的因果识别：潜在结果、DAG 与后门准则的最小回顾、随机化与整群/配对设计、干扰与溢出、准实验（DiD、IV、断点）与敏感性分析，并强调实验与观察的证据边界。
- 必须覆盖的要点：
  - 先写清干预（模型、数据、提示、训练配方）、结果、时间顺序与可能未观测混杂，再选识别策略
  - 随机化、配对与分层控制可观测与不可观测混杂；LLM 中需处理题目难度配对、模型/种子相关与整群结构
  - 干扰与溢出：多 Agent、共享数据或缓存、用户间互动会破坏 SUTVA，需整群随机化或暴露映射
  - 准实验仅在识别假设可辩护时使用（平行趋势、排他限制、阈值连续性），并做安慰剂、负对照与敏感性分析
  - 因果方法可服务于数据配比、奖励模型、路由与评估，但不能替代机制性实验；观察性关联与实验因果结论分开报告
- 绑定来源 ID：frauen-2026-causal-llm、causal-discovery-bench-2026、harness-disclosure-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `nist-handbook` · docs · 2012 · NIST/SEMATECH e-Handbook of Statistical Methods — NIST/SEMATECH；统计方法与实验设计手册 https://www.itl.nist.gov/div898/handbook/
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `causal-discovery-bench-2026` · paper · 2026 · Causal Discovery Bench: Can LLMs Autonomously Conduct Effective Experiments? — Zhuoyang Liu, Ning Peng, Ming Shen et al.；预印本（2026-10）；LLM 自主开展有效实验的因果发现基准 https://arxiv.org/abs/2611.09934v2
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `frauen-2026-causal-llm` · paper · 2026 · Causal methods for LLM development and evaluation — Dennis Frauen et al.；同行评议（KDD 2026）；因果方法用于 LLM 数据配比、奖励模型、路由与评估 https://arxiv.org/abs/2605.25998
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `judge-aggregation-2026` · paper · 2026 · Trustworthy Method Comparison with AI Judges: Estimation and Design under Order, Batch, and Aggregation Effects — Tianxi Li, Jie Ding；预印本（2026-10）；AI 裁判比较中的顺序、批次与聚合效应估计与设计 https://arxiv.org/abs/2610.07755v1

单元绑定来源：
- `causal-discovery-bench-2026` · paper · 2026 · Causal Discovery Bench: Can LLMs Autonomously Conduct Effective Experiments? — Zhuoyang Liu, Ning Peng, Ming Shen et al.；预印本（2026-10）；LLM 自主开展有效实验的因果发现基准 https://arxiv.org/abs/2611.09934v2
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `frauen-2026-causal-llm` · paper · 2026 · Causal methods for LLM development and evaluation — Dennis Frauen et al.；同行评议（KDD 2026）；因果方法用于 LLM 数据配比、奖励模型、路由与评估 https://arxiv.org/abs/2605.25998
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `judge-aggregation-2026` · paper · 2026 · Trustworthy Method Comparison with AI Judges: Estimation and Design under Order, Batch, and Aggregation Effects — Tianxi Li, Jie Ding；预印本（2026-10）；AI 裁判比较中的顺序、批次与聚合效应估计与设计 https://arxiv.org/abs/2610.07755v1
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `nist-handbook` · docs · 2012 · NIST/SEMATECH e-Handbook of Statistical Methods — NIST/SEMATECH；统计方法与实验设计手册 https://www.itl.nist.gov/div898/handbook/

## 技术演进上下文

- 阶段「理论基础」：实验设计理论（Fisher、NIST/DOE 手册）给出随机化、重复、区组与因子设计；统计推断理论区分估计、假设检验、功效与多重比较；科学哲学讨论证伪、竞争假设与归纳风险。这些理论为“从观测差异推出因果结论”提供必要条件与误差框架。（局限：经典实验设计假设环境受控、样本独立，直接迁移到大规模 ML 训练与开放基准时需重新审视。）
- 阶段「早期方法」：NLP/ML 论文逐步采用对照实验、消融与统计显著性检验：BLEU 等自动指标的置信区间与 bootstrap、Dror 等的显著性检验指南、Koehn 的配对 bootstrap 方法。实验从“跑一次看分数”转向报告多次运行、方差和基线差异，模型/任务比较开始有统计意识。（局限：显著性检验常被误用，p<0.05 替代效应量；多指标与多数据集选择偏差仍普遍。）
- 阶段「核心瓶颈」：可复现性危机集中暴露：代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致；同时 p-hacking、HARKing、只在最佳种子或最佳数据集上报告结果，以及 LLM 算力对比不公平（预算/数据/调参次数不匹配）使结论难以累积。（局限：补做复现成本高、激励不足；论文页数限制和激烈竞赛进一步压缩方法披露。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：前沿 · 数据配方与合成数据的可扩展性
- 大模型后训练工程师（`posttraining`）：进阶 · 评估与数据飞轮
- 强化学习工程师（`rl`）：前沿 · RL 泛化与尺度
- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法
- 数学与 AI 基础理论（`foundations`）：进阶 · 评估、因果与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
