# 写作简报 · 因果推断与因果机器学习

- 主题 ID：`fnd.ml.causal`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/causal.md`
- 单元目录：`src/content/handbook/foundations/ml/causal/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability, fnd.ml.statistics
- 相关主题：fnd.ml.classical, fnd.ml.shift, ev.res.experiment, ev.res.method
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

因果推断研究“如果干预会怎样”，区分相关与因果。本主题从因果图、d-分离与结构因果模型出发，覆盖潜在结果、识别假设、效应估计（元学习器、双重稳健/双重机器学习）与因果发现，并讨论因果表示学习及其假设边界。

## 本模块知识单元（按顺序写独立文件）

### 1. 因果图、d-分离与结构因果模型（`fnd.ml.causal.graphs`）
- 文件：`src/content/handbook/foundations/ml/causal/graphs.md`
- order：1
- 摘要：有向无环图编码条件独立与生成机制，d-分离给出图上的独立性判定；结构因果模型把每个变量写成外生噪声与父节点的函数，定义干预 do(X=x) 与反事实，为识别与估计提供语义。本单元聚焦因果图与 SCM，不展开通用概率图模型的推断算法。
- 必须覆盖的要点：
  - 有向无环图、贝叶斯网络与 d-分离
  - v-结构、马尔可夫等价类与忠实性
  - 结构因果模型、结构方程与外生噪声
  - 干预 do-算子、图手术与反事实
  - 无环假设、未观测混杂与模型可检验性
- 绑定来源 ID：pearl-2009-causality、peters-2017-causal-inference

### 2. 潜在结果、识别假设与 do-演算（`fnd.ml.causal.identification`）
- 文件：`src/content/handbook/foundations/ml/causal/identification.md`
- order：2
- 摘要：Neyman–Rubin 潜在结果把因果效应定义为同一单位不同处理的潜在结果之差，随机化保证可识别；观测数据下需后门/前门准则、工具变量、断点回归或双重差分等识别策略，且都依赖不可检验假设。
- 必须覆盖的要点：
  - 潜在结果、ATE/ATT/CATE 与 SUTVA
  - 随机实验、区组与整群随机化
  - 后门准则、前门准则与 do-演算
  - 工具变量、断点回归与双重差分
  - 一致性、正性、可忽略性与敏感性分析
- 绑定来源 ID：pearl-2009-causality、hernan-robin-2020-whatif、pearl-1995-causal-diagrams、rubin-1974

### 3. 因果效应估计、元学习器与双重稳健（`fnd.ml.causal.estimation`）
- 文件：`src/content/handbook/foundations/ml/causal/estimation.md`
- order：3
- 摘要：识别之后要在有限样本估计处理效应。倾向得分、匹配、IPW、双重稳健与双重机器学习提供不同偏差-方差权衡；T/S/X-learner 与因果森林面向异质效应，交叉拟合避免过拟合偏差，正性/重叠与敏感性分析决定结论可信度。
- 必须覆盖的要点：
  - 倾向得分、匹配、分层与逆概率加权
  - 双重稳健与 Neyman 正交估计
  - 元学习器（S/T/X）与异质效应 CATE
  - 双重机器学习、交叉拟合与去偏
  - 因果森林、置信区间、重叠诊断与敏感性
- 绑定来源 ID：kunzel-2019-metalearners、chernozhukov-2018-dml、athey-wager-2017-causal-forest、rosenbaum-rubin-1983

### 4. 因果发现、因果表示学习与稳健性（`fnd.ml.causal.discovery`）
- 文件：`src/content/handbook/foundations/ml/causal/discovery.md`
- order：4
- 摘要：因果发现从观测数据推断图结构，PC/FCI、GES 与函数因果模型依赖忠实性、无未观测混杂等假设；因果表示学习希望从高维观测中恢复潜在因果因子，用于分布外泛化与可解释性，但其可识别性条件与 LLM 时代的应用仍在快速发展。
- 必须覆盖的要点：
  - 约束型因果发现（PC/FCI）与条件独立检验
  - 分数型发现、GES 与马尔可夫等价类
  - 函数因果模型、非高斯/非线性可识别性
  - 因果表示学习、解耦与可识别性条件
  - 干涉数据、稳健性、LLM 因果评估与假设边界
- 绑定来源 ID：peters-2017-causal-inference、scholkopf-2021-causal-rep、frauen-2026-causal-llm、zheng-2026-dsreg、causal-rl-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `pearl-2009-causality` · book · 2009 · Causality: Models, Reasoning, and Inference (2nd ed.) — Judea Pearl；教材；因果图、结构因果模型、do-演算与反事实（作者页 curl 200） https://bayes.cs.ucla.edu/BOOK-2K/
- `peters-2017-causal-inference` · book · 2017 · Elements of Causal Inference: Foundations and Learning Algorithms — Jonas Peters, Dominik Janzing, Bernhard Schölkopf；教材；因果发现、SCM、干预与不变性（MIT Press 页面 curl 403，2026-12-23；可经 ISBN 9780262037310 核验） https://mitpress.mit.edu/9780262037310/elements-of-causal-inference/
- `hernan-robin-2020-whatif` · book · 2020 · Causal Inference: What If — Miguel A. Hernán, James M. Robins；教材（免费在线）；潜在结果、识别假设、IPW 与 g-方法（curl 200） https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/
- `kunzel-2019-metalearners` · paper · 2019 · Meta-learners for Estimating Heterogeneous Treatment Effects using Machine Learning — Sören R. Künzel, Jasjeet S. Sekhon, Peter J. Bickel et al.；异质处理效应估计的元学习器 https://arxiv.org/abs/1706.03461v6

单元绑定来源：
- `athey-wager-2017-causal-forest` · paper · 2019 · Estimation and Inference of Heterogeneous Treatment Effects using Random Forests — Stefan Wager, Susan Athey；因果森林与异质处理效应推断 https://arxiv.org/abs/1510.04342v4
- `causal-rl-survey-2025` · paper · 2025 · Unifying Causal Reinforcement Learning: Survey, Taxonomy, Algorithms and Applications — Cristiano da Costa Cunha, Wei Liu, Tim French et al.；2025 预印本；因果强化学习综述 https://arxiv.org/abs/2512.18135v1
- `chernozhukov-2018-dml` · paper · 2018 · Double/Debiased Machine Learning for Treatment and Causal Parameters — Victor Chernozhukov, Denis Chetverikov, Mert Demirer et al.；双重/去偏机器学习 https://arxiv.org/abs/1608.00060v7
- `frauen-2026-causal-llm` · paper · 2026 · Causal methods for LLM development and evaluation — Dennis Frauen et al.；同行评议（KDD 2026）；因果方法用于 LLM 数据配比、奖励模型、路由与评估 https://arxiv.org/abs/2605.25998
- `hernan-robin-2020-whatif` · book · 2020 · Causal Inference: What If — Miguel A. Hernán, James M. Robins；教材（免费在线）；潜在结果、识别假设、IPW 与 g-方法（curl 200） https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/
- `kunzel-2019-metalearners` · paper · 2019 · Meta-learners for Estimating Heterogeneous Treatment Effects using Machine Learning — Sören R. Künzel, Jasjeet S. Sekhon, Peter J. Bickel et al.；异质处理效应估计的元学习器 https://arxiv.org/abs/1706.03461v6
- `pearl-1995-causal-diagrams` · paper · 1995 · Causal diagrams for empirical research — Judea Pearl；因果图、do-演算与识别 https://doi.org/10.1093/biomet/82.4.669
- `pearl-2009-causality` · book · 2009 · Causality: Models, Reasoning, and Inference (2nd ed.) — Judea Pearl；教材；因果图、结构因果模型、do-演算与反事实（作者页 curl 200） https://bayes.cs.ucla.edu/BOOK-2K/
- `peters-2017-causal-inference` · book · 2017 · Elements of Causal Inference: Foundations and Learning Algorithms — Jonas Peters, Dominik Janzing, Bernhard Schölkopf；教材；因果发现、SCM、干预与不变性（MIT Press 页面 curl 403，2026-12-23；可经 ISBN 9780262037310 核验） https://mitpress.mit.edu/9780262037310/elements-of-causal-inference/
- `rosenbaum-rubin-1983` · paper · 1983 · The central role of the propensity score in observational studies for causal effects — Paul R. Rosenbaum, Donald B. Rubin；倾向得分与观测研究 https://doi.org/10.1093/biomet/70.1.41
- `rubin-1974` · paper · 1974 · Estimating causal effects of treatments in randomized and nonrandomized studies — Donald B. Rubin；潜在结果因果模型 https://doi.org/10.1037/h0037350
- `scholkopf-2021-causal-rep` · paper · 2021 · Towards Causal Representation Learning — Bernhard Schölkopf, Francesco Locatello, Stefan Bauer et al.；因果表示学习：独立机制与可识别性 https://arxiv.org/abs/2102.11107v1
- `zheng-2026-dsreg` · paper · 2026 · DSReg: Provably Recovering Individual World Latents without Reconstruction — Yujia Zheng, David Klindt, Randall Balestriero, Bernhard Schölkopf；预印本（2026-10）；无重建/无标签下可识别个体潜变量，连接因果表示学习与世界模型 https://arxiv.org/abs/2610.09457

## 技术演进上下文

- 阶段「方法分化」：方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。（局限：不同社区的基线与评估习惯不同，跨方法结论常不可直接迁移。）
- 阶段「前沿探索」：双下降、隐式偏置、神经正切核与 PAC-Bayes 重新激活学习理论；贝叶斯推断、因果表示学习与分布偏移/OOD 泛化成为可信机器学习的核心；自监督与基础模型探索无标注迁移；评估理论关注动态基准、污染、置信区间与不确定性。（局限：新理论多在小模型或简化设定下验证，向基础模型外推仍需谨慎。）
- 阶段「开放问题」：核心开放问题包括：能否给出解释过参数化与记忆的统一泛化理论？自监督表示的质量如何跨任务度量与比较？统计显著性如何与真实部署收益对齐？（局限：开放问题需要新度量与受控实验，现有基准与理论工具都存在缺口。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
