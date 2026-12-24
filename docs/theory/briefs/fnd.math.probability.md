# 写作简报 · 概率论与统计推断

- 主题 ID：`fnd.math.probability`
- 所属方向：`fnd.math` · 数学基础
- 主题页文件：`src/content/handbook/foundations/math/probability.md`
- 单元目录：`src/content/handbook/foundations/math/probability/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.calculus
- 相关主题：fnd.ml.statistics, fnd.ml.learning, fnd.math.information
- 方向调研笔记：`docs/theory/research/fnd.math.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

概率论用随机变量、分布与条件概率描述数据生成过程，统计推断从有限样本反推总体参数。本主题覆盖常见分布、贝叶斯推断、极大似然与估计性质、大数定律和集中不等式，以及随机过程与马尔可夫链，为损失函数、不确定性与泛化分析奠基。

## 本模块知识单元（按顺序写独立文件）

### 1. 随机变量、分布与矩（`fnd.math.probability.distributions`）
- 文件：`src/content/handbook/foundations/math/probability/distributions.md`
- order：1
- 摘要：随机变量把试验结果映射为数值，分布描述取值的概率规律，期望方差与协方差刻画位置、离散度和线性关联。常见分布族（含 Beta、Dirichlet、Student-t、Laplace）与指数族为建模提供统一参数形式；协方差矩阵半正定，满秩时才正定。
- 必须覆盖的要点：
  - PMF、PDF、CDF 与期望、方差、协方差的定义
  - 伯努利、类别（categorical）、高斯、泊松、Beta/Dirichlet 与指数族
  - 边缘分布、条件分布与独立/条件独立
  - 协方差矩阵半正定；满秩/非退化时正定；相关性与高斯变换
  - 指数族的充分统计量、对数配分函数与自然参数
- 绑定来源 ID：murphy-pml1、bishop-prml

### 2. 条件概率、贝叶斯定理与推断（`fnd.math.probability.bayes-conditioning`）
- 文件：`src/content/handbook/foundations/math/probability/bayes-conditioning.md`
- order：2
- 摘要：条件概率描述在已知信息下的事件更新，贝叶斯定理把先验与似然结合成后验。它提供处理隐变量、模型参数与不确定性的统一推断框架，也是贝叶斯学习与图模型的基石。
- 必须覆盖的要点：
  - 条件概率、全概率公式与乘法法则
  - 贝叶斯定理的先验-似然-后验分解
  - 共轭先验与后验的超参数更新
  - 边缘化、隐变量与预测分布的积分
- 绑定来源 ID：murphy-pml1、bishop-prml

### 3. 极大似然、MAP 与估计性质（`fnd.math.probability.estimation`）
- 文件：`src/content/handbook/foundations/math/probability/estimation.md`
- order：3
- 摘要：极大似然选择使观测数据概率最大的参数，MAP 进一步叠加先验。估计的偏差、方差、一致性与 Fisher 信息决定其效率，解释了经验风险最小化与正则化的统计来源。
- 必须覆盖的要点：
  - 对数似然、得分函数与 MLE 求解
  - 偏差-方差分解与估计量的一致性、渐近正态性
  - MAP 与 L2/L1 正则的等价关系（高斯/Laplace 先验与尺度条件）
  - Fisher 信息、Cramér–Rao 下界与有效估计
  - M-估计、影响函数与稳健估计的边界
- 绑定来源 ID：bishop-prml、murphy-pml1

### 4. 大数定律、中心极限定理与集中不等式（`fnd.math.probability.concentration`）
- 文件：`src/content/handbook/foundations/math/probability/concentration.md`
- order：4
- 摘要：本单元覆盖经典极限定理与标量浓度：大数定律保证样本均值收敛，中心极限定理给出渐近高斯波动，Markov/Chebyshev/Hoeffding/Chernoff 对独立有界和给出有限样本尾界。子高斯/次指数、矩阵浓度与高维几何在“高维概率与随机矩阵”主题展开，测度集中与维度灾难是不同现象。
- 必须覆盖的要点：
  - 弱/强大数定律与依概率/几乎必然/依分布收敛
  - 中心极限定理与样本均值方差 1/n 缩放
  - Markov、Chebyshev、Hoeffding 与 Chernoff 标量界
  - 经典界的假设、常数与有限样本紧性
  - 与高维/矩阵浓度的边界：维度无关与矩阵尾界见 fnd.math.highdim
- 绑定来源 ID：vershynin-hdp、murphy-pml2

### 5. 随机过程、马尔可夫链与混合时间（`fnd.math.probability.stochastic`）
- 文件：`src/content/handbook/foundations/math/probability/stochastic.md`
- order：5
- 摘要：随机过程描述随时间演化的随机变量族；马尔可夫链的转移矩阵、平稳分布与混合时间刻画记忆衰减与采样收敛，是 MCMC、序列模型、排队与扩散过程的共同基础；连续时间还引出泊松过程与布朗运动。
- 必须覆盖的要点：
  - 随机过程、过滤与马尔可夫性
  - 转移矩阵、Chapman–Kolmogorov 与平稳分布
  - 不可约、周期、可逆与混合时间
  - 泊松过程、布朗运动与随机微分方程直觉
  - 在 MCMC、序列模型与扩散过程中的应用
- 绑定来源 ID：mackay-itila、vershynin-hdp、murphy-pml1、levin-mixing-2017、norris-markov-1997、karatzas-shreve-1991、bresar-mijatovic-2024、bensimon-mixing-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `murphy-pml1` · book · 2022 · Probabilistic Machine Learning: An Introduction — Kevin P. Murphy；教材；概率建模、推断与经典机器学习 https://probml.github.io/pml-book/book1.html
- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `vershynin-hdp` · book · 2018 · High-Dimensional Probability — Roman Vershynin；教材；集中不等式、随机矩阵与高维几何 https://www.math.uci.edu/~rvershyn/papers/HDP-book/HDP-book.html

单元绑定来源：
- `bensimon-mixing-2026` · paper · 2026 · Mixing-Agnostic Estimation of Markov Chains — Elia Bensimon, Aryeh Kontorovich, Geoffrey Wolfer；预印本；不依赖混合时间的马尔可夫链估计。引用：fnd.math.probability.stochastic https://arxiv.org/abs/2612.27428
- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `bresar-mijatovic-2024` · paper · 2024 · Non-asymptotic bounds for forward processes in denoising diffusions: Ornstein-Uhlenbeck is hard to beat — Miha Brešar, Aleksandar Mijatović；同行评议（录用）；扩散前向过程的非渐近 TV 界。引用：fnd.math.probability.stochastic https://arxiv.org/abs/2408.13799
- `karatzas-shreve-1991` · book · 1991 · Brownian Motion and Stochastic Calculus (2nd ed.) — Ioannis Karatzas, Steven E. Shreve；教材；布朗运动、随机积分与 SDE（Crossref 电子版记 1998）。引用：fnd.math.probability.stochastic https://doi.org/10.1007/978-1-4612-0949-2
- `levin-mixing-2017` · book · 2017 · Markov Chains and Mixing Times (2nd ed.) — David A. Levin, Yuval Peres, Elizabeth L. Wilmer；教材；有限马尔可夫链、混合时间与谱隙。引用：fnd.math.probability.stochastic https://pages.uoregon.edu/dlevin/MARKOV/mcmt2e.pdf
- `mackay-itila` · book · 2003 · Information Theory, Inference, and Learning Algorithms — David J. C. MacKay；教材；熵、KL、编码与学习算法的信息论视角 https://www.inference.org.uk/mackay/itila/
- `murphy-pml1` · book · 2022 · Probabilistic Machine Learning: An Introduction — Kevin P. Murphy；教材；概率建模、推断与经典机器学习 https://probml.github.io/pml-book/book1.html
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html
- `norris-markov-1997` · book · 1997 · Markov Chains — J. R. Norris；教材；离散时间马尔可夫链、可逆性与停时。引用：fnd.math.probability.stochastic https://doi.org/10.1017/CBO9780511810633
- `vershynin-hdp` · book · 2018 · High-Dimensional Probability — Roman Vershynin；教材；集中不等式、随机矩阵与高维几何 https://www.math.uci.edu/~rvershyn/papers/HDP-book/HDP-book.html

## 技术演进上下文

- 阶段「问题背景」：19 世纪至 20 世纪中叶，最小二乘、高斯误差理论与矩阵代数逐步结合，研究者开始用向量、矩阵和随机变量描述观测数据与拟合误差。线性模型配平方损失成为最初的“学习”范式，概率分布用于解释噪声。（局限：线性模型、高斯噪声与低维假设在非线性与高维数据上迅速失效。）
- 阶段「理论基础」：20 世纪中后期，测度论概率、凸优化、Fisher 信息与香农信息论相继成熟，学习问题得以统一表述为风险最小化、统计推断与编码问题。矩阵分解、梯度、KL 散度与高维集中不等式成为跨领域的共同语言。（局限：经典理论依赖凸性、独立同分布和渐近假设，难以直接覆盖现代深度网络。）
- 阶段「核心瓶颈」：数据维度升高后，样本复杂度呈指数增长，协方差矩阵病态、估计方差大；高维球面几何使距离集中、最近邻失去区分度，而深度网络的非凸目标与过参数化行为又超出传统偏差-方差和容量界。理论家需要新的高维工具重新解释泛化。（局限：维度灾难与松散的泛化界使“为什么模型能泛化”成为核心难题。）
- 阶段「方法分化」：研究分化为频率派优化路线、贝叶斯不确定性与生成路线，以及以图论和组合为核心的离散搜索/结构化路线。概率视角强调后验与不确定性，优化视角强调规模与预测，离散视角强调约束与推理。（局限：各路线目标与度量不同，跨范式比较容易失真，也造成解释与方法的割裂。）
- 阶段「前沿探索」：高维集中、随机矩阵、非凸优化动力学、神经正切核与信息几何成为新前沿，尝试为过参数化、训练动力学与泛化提供可检验解释。随机矩阵谱、Johnson–Lindenstrauss 嵌入与最优传输把经典线性代数、概率与生成建模连接起来。（局限：高维分析常依赖线性、无限宽或高斯数据等简化假设，向大模型外推仍有距离。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：核心阶段 · RL 数学与基础算法
- 大模型算法研究员（`researcher`）：核心阶段 · 数学语言与基础
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 检索理论与文本表示
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 对齐问题与理论基础
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
