# fnd.math 数学基础 · 调研报告

日期：2026-12-23　范围：`foundations.fnd.math` 现有 5 主题 20 单元，以及 `highdim` 候选主题与 `tensor-ops`、`stochastic`、`geometry`（信息几何）3 个候选新增单元。方法：只读审查 `docs/design/11-theory-content-standard.md`、`docs/design/12-foundations-theory.md`、`docs/theory/taxonomy-draft.md`、`src/data/knowledge/domains/foundations.json` 与 `sources.json`（当前 837 条）。arXiv 条目用 `python3 scripts/arxiv.py` 核验，书籍/DOI 用 `curl -L -s -m 20 -o /dev/null -w '%{http_code}'` 检查并辅以 Crossref 元数据；403 的出版页明确标注“未自动核验”。

**结论摘要**：① 现有目录整体正确，但有 3 个必须修正项：矩阵微积分反向模式/前向模式对应写反、概率集中单元与高维主题重叠且表述误导、线性代数缺少矩阵/对偶范数这一高维先修。② `fnd.math.highdim` 应保留在数学方向，4 单元框架合理，但 `projection` 同时装下 JL/草图化与高维回归，建议拆分。③ 3 个新增单元均应作为现有主题单元，不另建主题；与 `fnd.ml`、`core` 的边界见第 2、6 节。④ 经典来源 18 条、2024–2026 前沿 7 条，共 25 条建议加入 `sources.json`。

## 1. 现有目录审查

### 1.1 20 个单元逐项诊断

| 单元 | 审查结论与修正 |
| --- | --- |
| `linear.spaces-norms` | 基本正确；**缺矩阵范数**（谱/算子、核、Frobenius）及对偶范数，缺 PSD 锥与 Loewner 序；“正定矩阵”应区分半正定与正定条件。列为必须补（M3）。 |
| `linear.eigen-svd` | 正确；建议补奇异值扰动（Weyl/Hoffman–Wielandt）、伪逆，以及谱范数/核范数/Frobenius 范数下低秩近似的差异；与 `highdim.random-matrix` 的确定性/随机谱边界需注明。 |
| `linear.matrix-calculus` | **事实错误**：反向模式对应向量–Jacobian 积 VJP（$J^\top v$），前向模式对应 Jacobian–向量积 JVP（$Jv$）；原文“Jacobian-向量积与反向模式对应”写反。必须改（M1）；建议补 HVP 与二阶 AD。 |
| `linear.least-squares-pca` | 最小二乘与 PCA 主体正确；注意力“低秩倾向”是经验性、架构相关现象，并非 softmax 行随机的必然结果，且单元标题范围失衡。建议把注意力示例移到 `core.arch.attention`，本单元补岭回归/伪逆/白化；若保留示例须标注条件与反例。 |
| `calculus.gradient-chain` | 正确；需与 `matrix-calculus` 统一分子/分母布局约定，明确 VJP/JVP 接口；补方向导数与梯度关系、隐函数定理接口。 |
| `calculus.taylor-convex` | 正确；补强凸/光滑/条件数与收敛率假设的对应、非凸反例；避免把“局部极小即全局极小”写成一般结论。 |
| `calculus.unconstrained` | 正确；牛顿/拟牛顿只保留代价与适用条件，细节归 `fnd.ml.optimization`；鞍点判据与 Hessian 特征值条件要写全。 |
| `calculus.constrained` | 正确；**KKT 必要性需约束规范（LICQ/MFCQ 等）**，当前要点未写；Slater 条件、互补松弛、对偶间隙需写条件；SVM/L2 示例保留。 |
| `probability.distributions` | “协方差矩阵正定性”应为**半正定**并单列正定（满秩/非退化）条件；“范畴分布”应改为“类别分布（categorical）”；建议补 Beta/Dirichlet/Student-t/Laplace 与指数族充分统计量。 |
| `probability.bayes-conditioning` | 基本正确；与新增 `fnd.ml.bayes.foundations` 高度重叠。本单元限定概率规则、条件独立与共轭更新；证据/边缘似然、层次贝叶斯、后验预测计算放新主题。补边缘似然与预测分布的积分。 |
| `probability.estimation` | 正确但偏窄；补 M-估计/影响函数、正则条件（Fisher 信息、Cramér–Rao、渐近正态）；“MAP↔L2/L1”须写高斯/Laplace 先验与尺度条件；假设检验与置信区间归 `fnd.ml.statistics`，不重复。 |
| `probability.concentration` | **必须改（M2）**：与 `highdim.concentration` 重复；“高维集中现象与维度灾难的矛盾”把测度集中与样本复杂度混为一谈。本单元保留 LLN/CLT、Markov/Chebyshev/Hoeffding/Chernoff 经典标量界，高维、子高斯、矩阵浓度移交 `highdim`。 |
| `information.entropy-coding` | 正确；补微分熵及其可负/依赖单位、perplexity 底数；注明二元/ $D$ 元前缀码与 Kraft 不等式的条件。 |
| `information.divergences` | “JS 散度将其对称化”不准确：JS 使用混合分布 $M=(p+q)/2$，不是对称 KL 平均。ELBO 中 KL 项与最大熵推导和 `maxent-softmax`/`bayes.vi` 重复，应只保留 KL 应用示例；建议补 $f$-散度/Rényi、KL 链式法则与变分表示。 |
| `information.maxent-softmax` | 正确；补最大熵解存在/唯一性条件（约束可行、内部点）、温度与校准；不重复前单元的 KL/熵推导。 |
| `information.rate-distortion` | 正确；DPI 必须写明 Markov 链 $X\to Y\to Z$ 条件；`perplexity=2^H` 仅在 $H$ 以比特计时成立，或写 $\exp(H_{\text{nat}})$；“压缩视角联系泛化界”标为启发式/有条件。 |
| `discrete.logic-relations` | 正确；与 `fnd.eng.algorithms` 的复杂度/逻辑内容需分工；可选补布尔函数与布尔立方体 Fourier 作为学习理论接口。 |
| `discrete.counting` | 正确；生成函数与递推保留；可补概率方法作为通向高维概率的桥。 |
| `discrete.graphs` | 正确；与 `graph-algos` 边界清楚；补二部图/超图定义即可，不必扩成图论全科。 |
| `discrete.graph-algos` | 基本正确；Dijkstra 不适用负权，负权环由 Bellman–Ford 检测；NP 完全性只作边界，算法细节归 `fnd.eng.algorithms`。 |

### 1.2 主题级重要缺失

- **线性代数**：矩阵/算子范数与对偶范数（M3）、伪逆与线性系统条件数直觉；张量运算与收缩（新增 `tensor-ops`）；注意力的低秩/谱现象没有严格条件，应移出或改写。
- **微积分**：缺**多元积分、变量替换与 Jacobian 行列式**，以及散度/连续性方程等向量微积分。这些是概率变换、归一化流、扩散与流匹配的直接先修；建议扩充 `gradient-chain` 要点或后续新增 `fnd.math.calculus.integration`（不建议单独建“实分析/测度论”主题）。另缺 HVP、隐式函数定理的接口。
- **概率**：随机过程、马尔可夫链与混合（新增 `stochastic`）；M-估计/稳健估计；重尾/次指数分布在 `highdim` 承接。
- **信息论**：$f$-散度/Rényi、KL 链式法则与变分表示、信息几何（新增 `geometry`）；微分熵与连续变量。
- **离散数学**：布尔 Fourier/概率方法可作为可选桥接；复杂度与图算法细节不应扩张到 `fnd.eng.algorithms` 的领域。

### 1.3 必须修正项（不超过 3 个）

1. **M1：修正 `linear.matrix-calculus` 的模式对应错误。** 将“Jacobian-向量积与自动微分反向模式的对应”改为：“VJP（$J^\top v$）对应反向模式，JVP（$Jv$）对应前向模式；HVP 可由前向-反向组合得到”。同时把梯度/Jacobian 的分子/分母布局约定与 `calculus.gradient-chain` 统一。
2. **M2：重划 `probability.concentration` 与 `highdim.concentration` 的边界。** 删除或改写“高维集中现象与维度灾难的矛盾”：测度集中（函数值集中在均值附近）与维度灾难（距离集中、样本需求、邻域稀疏）是不同现象，不是逻辑矛盾。本单元只保留 LLN/CLT、经典标量浓度；子高斯/次指数、Bernstein、McDiarmid、Lipschitz 测度集中、矩阵浓度下放 `highdim`，并在两主题间建 `related`。
3. **M3：为 `linear.spaces-norms` 补矩阵范数与对偶范数。** 增加“谱/算子范数、核范数、Frobenius 范数及其对偶关系；PSD 锥与 Loewner 序；谱范数与 Lipschitz、注意力 logits 的联系”要点，并把“正定矩阵”改为“半正定矩阵及正定条件”。这是 `highdim.random-matrix`、优化条件数与谱归一化的硬先修，不补会造成高维主题先修断层。

### 1.4 建议随正文一并修订（非必须项）

JS 散度定义（混合分布而非对称 KL）、协方差半正定/类别分布术语、DPI 的 Markov 条件、perplexity 底数、MAP–L1/L2 等价条件、KKT 约束规范、注意力“低秩”表述与标题范围。这些属于表述精确化，不单列为必须修正项，避免为改而改。

## 2. 新主题验证与新增单元

### 2.1 `fnd.math.highdim` 是否合理

**结论：合理，应保留在 `fnd.math`，不应移入 `fnd.ml.learning`。** 它提供的是“维度无关/非渐近概率工具层”，被学习理论、统计、优化与 Transformer 理论共同调用，放在数学方向更稳定。先修 `fnd.math.probability` + `fnd.math.linear` 正确；建议 `related` 补 `fnd.ml.optimization`、`fnd.dl.theory`、`core.arch.theory`。

| 单元 | 建议精确范围与关键要点 | 边界与去重 |
| --- | --- | --- |
| `concentration` | 次高斯/次指数/Orlicz 范数；Hoeffding、Bernstein、McDiarmid/有界差分；Lipschitz 函数在 Gaussian/球面上的测度集中；矩阵 Bernstein/Chernoff 与尾界；经验过程/覆盖数的接口。 | 与 `probability.concentration` 以“经典标量 vs 维度无关/高维/矩阵”分界；泛化界与 VC/Rademacher 在 `fnd.ml.learning`，此处只提供概率工具。 |
| `geometry` | 高维球/立方体体积、测度集中与等周/Poincaré 直觉；距离集中、最近邻与维度灾难；随机向量范数/内积集中；覆盖数/$\varepsilon$-网与高维 Gaussian 几何。 | 不覆盖流形学习/表示假设（`fnd.ml.representation`）；不重复 `core.arch.theory` 的 Transformer 分析；只讲几何现象与概率引理。 |
| `random-matrix` | Wigner 半圆律、Marchenko–Pastur、谱边/Tracy–Widom 概览、样本协方差、spiked covariance/BBP、矩阵谱范数界；在 Hessian/注意力谱中的应用只作示例。 | 与 `linear.eigen-svd` 分界：确定性分解/条件数 vs 随机矩阵渐近谱与非渐近界；双下降与过参数化理论归 `fnd.ml.learning.overparameterization`/`fnd.dl.theory`，此处不重复。 |
| `projection` | JL 引理、Gaussian/稀疏/快速随机投影、sketching/随机特征；压缩感知与高维回归（稀疏性、minimax 速率、$\log p/n$、受限特征值）。 | 与 `linear.least-squares-pca` 的确定性 SVD/PCA 分界；与 `fnd.ml.statistics` 的评估/检验分界；高维回归是估计理论，不是评估协议。**该单元过宽，见 2.2。** |

**与 `core` 的边界**：`core.arch.attention`/`core.arch.theory` 负责机制、架构与 Transformer 理论结论；`highdim` 只提供其数学工具（谱范数、随机矩阵、JL、集中），不把架构经验写成数学定理。`core.pretrain.scaling` 负责 Scaling Law 经验与拟合，理论侧只在 `highdim.projection`/前沿中作条件性解释。`fnd.ml` 负责学习理论/优化算法/统计评估，`highdim` 不重复 PAC、双下降或优化器推导。

### 2.2 对 `highdim` 的修改建议

- 保留 4 单元可工作，但 **`projection` 建议拆成 `projection`（JL/随机投影/草图化/随机特征）与 `regression`（高维线性回归、压缩感知、稀疏恢复与 minimax 下界）**，主题变 5 单元（仍符合 3–5 单元标准）；若坚持 4 单元，应把“高维回归”移到 `fnd.ml.statistics` 并只在 `projection` 保留一句交叉引用。
- `concentration` 标题可改为“高维集中不等式与矩阵尾界”，`random-matrix` 补“spiked covariance/BBP”；`geometry` 不要写成“维度灾难与集中矛盾”，改为“高维几何与测度集中”。

### 2.3 三个建议新增单元

1. **`fnd.math.linear.tensor-ops`（张量运算）**
   - 精确范围：多重线性映射与张量索引；mode-$k$ 纤维/矩阵化与 $n$-mode 积；Einstein 求和/张量收缩、广播与批量矩阵乘；CP/Tucker 分解与张量秩；Tensor Train/MPS/MPO 与收缩图；注意力与自动微分中的张量形状/布局。
   - 关键要点：① 阶、形状、mode 矩阵化与 $n$-mode 积；② `einsum`/收缩、计算复杂度与批量 GEMM（$QK^\top$、多头 reshape）；③ CP/Tucker、HOSVD、张量秩与 NP-hard（Hillar–Lim）；④ TT/MPS 的 bond dimension 与参数量/压缩权衡；⑤ 张量收缩的导数与 VJP/JVP 接口。
   - 重复性：不与 `matrix-calculus` 重复（后者是向量/矩阵导数）；把 `least-squares-pca` 中注意力矩阵示例迁移到此，消除重复。建议保留为单元，不单建“张量”主题。

2. **`fnd.math.probability.stochastic`（随机过程）**
   - 精确范围：随机过程、滤子与适应过程；离散/连续时间马尔可夫链与转移核、Chapman–Kolmogorov；平稳分布、可逆性、不可约/非周期、谱隙、混合时间与耦合；鞅、停时与可选停止；Poisson 过程、布朗运动与 SDE（$dX=b\,dt+\sigma\,dW$）；Euler–Maruyama 仅作接口。
   - 关键要点：① 滤子/Markov 性/转移核；② 平稳、细致平衡、谱隙、混合时间与耦合；③ 鞅与 Azuma–Hoeffding/Freedman 的标量形式（矩阵/高阶浓度归 `highdim`）；④ 布朗运动/SDE 与时间离散化；⑤ 应用仅指向 MCMC、扩散、HMM/序列模型。
   - 重复性：不重复 `probability.distributions` 的静态分布，也不重复 `fnd.ml.bayes.mcmc` 的采样算法、`fnd.dl.diffusion` 的扩散训练与采样器；只提供过程定义、混合与随机分析语言。

3. **`fnd.math.information.geometry`（信息几何）**
   - 精确范围：统计流形；Fisher 信息矩阵作为 Fisher–Rao 度量；KL 的局部二阶展开与重参数不变性；指数族的对偶坐标、Bregman 散度与信息投影；自然梯度 $F^{-1}\nabla$、其参数化不变性与 Gauss–Newton/K-FAC 关系；镜像下降/对偶平均；与 Wasserstein 几何的对比。
   - 关键要点：① Fisher 度量、Fisher–Rao 距离、重参数化不变性；② $\mathrm{KL}(p_\theta\|p_{\theta+d\theta})\approx \frac12 d\theta^\top F d\theta$ 与 Bregman 对偶；③ 自然梯度、信赖域与二阶近似；④ mirror descent 的 Bregman 几何；⑤ Fisher–Rao vs KL vs Wasserstein 的适用边界。
   - 重复性：`probability.estimation` 已有 Fisher 信息/Cramér–Rao，`information.maxent-softmax` 已有指数族，`fnd.ml.optimization` 已有自适应优化器。本单元只讲**几何结构**与由其导出的自然梯度/镜像下降，交叉引用而不重复推导；与 `fnd.ml.bayes.vi` 的 KL 计算分工明确。

## 3. 经典来源（每单元 2–4 条）

核验说明：arXiv 条目均用 `python3 scripts/arxiv.py ids <id>` 核验；书籍/DOI 用 `curl` 状态码检查并以 Crossref 核对元数据。HTTP 200 记 `verified: 2026-12-23`；403 的出版页在 JSON 中不写 verified 并在 note 注明“未自动核验（元数据经 Crossref）”。

**`highdim.concentration`**
- `wainwright-hds`：Martin J. Wainwright, *High-Dimensional Statistics: A Non-Asymptotic Viewpoint*, 2019, book, Cambridge University Press; DOI 10.1017/9781108627771（200）。
- `boucheron-concentration`：Stéphane Boucheron, Gábor Lugosi, Pascal Massart, *Concentration Inequalities: A Nonasymptotic Theory of Independence*, 2013, book, Oxford University Press; DOI 10.1093/acprof:oso/9780199535255.001.0001（403，未自动核验）。
- `tropp-matrix-concentration`：Joel A. Tropp, *An Introduction to Matrix Concentration Inequalities*, 2015, survey, Foundations and Trends in Machine Learning; arXiv:1501.01571（已核验）。
- 既有 `vershynin-hdp`（2018, book, CUP）补足本单元高维概率基线。

**`highdim.geometry`**
- `blum-fods`：Avrim Blum, John Hopcroft, Ravindran Kannan, *Foundations of Data Science*, 2020, book, Cambridge University Press; 作者公开 PDF https://www.cs.cornell.edu/jeh/book.pdf（200）。
- `wainwright-hds`（同上；高维几何/集中/回归章节）。
- 既有 `vershynin-hdp`（测度集中与高维几何章节）。
- `boucheron-concentration`（测度集中/有界差分章节，必要时）。

**`highdim.random-matrix`**
- `tao-rmt`：Terence Tao, *Topics in Random Matrix Theory*, 2012, book, American Mathematical Society (GSM 132); 作者 PDF（200；Crossref 已核）。
- `couillet-liao-rmm`：Romain Couillet, Zhenyu Liao, *Random Matrix Methods for Machine Learning*, 2022, book, Cambridge University Press; DOI 10.1017/9781009128490（200）。
- `marchenko-pastur-1967`：V. A. Marchenko, L. A. Pastur, “Distribution of eigenvalues for some sets of random matrices”, 1967, paper, Mathematics of the USSR-Sbornik; DOI 10.1070/SM1967v001n04ABEH001994（403，未自动核验）。
- `tropp-matrix-concentration`（谱范数/矩阵浓度工具）。

**`highdim.projection`**
- `jl-1984`：William B. Johnson, Joram Lindenstrauss, “Extensions of Lipschitz mappings into a Hilbert space”, 1984, paper, Contemporary Mathematics 26 (AMS); DOI 10.1090/conm/026/737400（403，未自动核验）。
- `woodruff-sketching`：David P. Woodruff, “Sketching as a Tool for Numerical Linear Algebra”, 2014, survey, Foundations and Trends in Theoretical Computer Science; arXiv:1411.4357（已核验）。
- `blum-fods`（随机投影与高维几何章节）。
- `wainwright-hds`（高维回归/稀疏恢复章节）。

**`linear.tensor-ops`**
- `kolda-bader-2009`：Tamara G. Kolda, Brett W. Bader, “Tensor Decompositions and Applications”, 2009, paper, SIAM Review; DOI 10.1137/07070111X（403，未自动核验）。
- `hillar-lim-2013`：Christopher J. Hillar, Lek-Heng Lim, “Most tensor problems are NP-hard”, 2013, paper, Journal of the ACM; arXiv:0911.1393（已核验）。
- `oseledets-tt-2011`：Ivan V. Oseledets, “Tensor-Train Decomposition”, 2011, paper, SIAM Journal on Scientific Computing; DOI 10.1137/090752286（403，未自动核验）。

**`probability.stochastic`**
- `levin-mixing-2017`：David A. Levin, Yuval Peres, Elizabeth L. Wilmer, *Markov Chains and Mixing Times* (2nd ed.), 2017, book, American Mathematical Society; 作者 PDF（200；Crossref 已核）。
- `norris-markov-1997`：J. R. Norris, *Markov Chains*, 1997, book, Cambridge University Press; DOI 10.1017/CBO9780511810633（200）。
- `karatzas-shreve-1991`：Ioannis Karatzas, Steven E. Shreve, *Brownian Motion and Stochastic Calculus* (2nd ed.), 1991, book, Springer (GTM 113); DOI 10.1007/978-1-4612-0949-2（200；Crossref 电子版记 1998）。

**`information.geometry`**
- `amari-nagaoka-2000`：Shun-ichi Amari, Hiroshi Nagaoka, *Methods of Information Geometry*, 2000, book, American Mathematical Society (Translations of Mathematical Monographs 191); DOI 10.1090/mmono/191（403，未自动核验；Crossref 在线记录 2007）。
- `amari-1998-ng`：Shun-ichi Amari, “Natural Gradient Works Efficiently in Learning”, 1998, paper, Neural Computation 10(2); DOI 10.1162/089976698300017746（403，未自动核验）。
- `martens-2020-natural-gradient`：James Martens, “New Insights and Perspectives on the Natural Gradient Method”, 2020, paper, Journal of Machine Learning Research; arXiv:1412.1193（已核验；JMLR 正式版）。

## 4. 研究前沿（2024–2026）

检索命令（2026-12-23）：`python3 scripts/arxiv.py search 'all:"random matrix" AND all:"neural network"' --max 6 --sort date`；`... search 'all:"random matrix" AND all:"large language model"' --max 7 --sort date`；`... search 'all:"information geometry"' --max 7 --sort date`；`... search 'all:"natural gradient"' --max 7 --sort date`。概率主题因 API 限流，用 arXiv 高级检索限定 `submitted_date` 2024-01-01 至 2026-12-23 补充；所有入选条目均再用 `python3 scripts/arxiv.py ids ...` 核验。以下“预印本/同行评议”按 2026-12-23 状态标注。

| 主题 | 代表工作（建议 source id，年份，状态） | 贡献 | 开放问题 |
| --- | --- | --- | --- |
| `highdim` | `takanami-pehlevan-2026`：An Asymptotic Theory of Chain-of-Thought in In-Context Learning（2026，NeurIPS 2026 Spotlight，同行评议） | 用高维随机矩阵渐近精确刻画 CoT 深度、预训练数据与上下文长度对线性回归 ICL 泛化误差的影响，给出指数/多项式提升、饱和与 overthinking 的相变。 | 非线性/多层 Transformer 的 ICL、有限样本与训练动力学、最优推理深度调度与非高斯特征。 |
| `highdim` | `kallel-forgetting-2026`：A Spectral Perspective on Catastrophic Forgetting（2026，arXiv 预印本） | 用 Marchenko–Pastur 律为各权重矩阵建立奇异值参考范围，定义“谱边”方向；在控制/视觉/语言任务上撤回谱边权重变化可减轻遗忘。 | 谱边与遗忘的因果机制、理论保证、跨规模 LLM 与 LoRA/量化/不同优化器的普适性。 |
| `probability` | `bresar-mijatovic-2024`：Non-asymptotic bounds for forward processes in denoising diffusions: Ornstein–Uhlenbeck is hard to beat（2024，Annals of Applied Probability 录用） | 在最小数据假设（含流形假设）下给出前向扩散误差的显式非渐近 TV 界（关于终端时间 $T$），并比较 OU 与 kinetic Langevin 前向过程。 | 依赖数据维度的紧界、前向过程与 score 误差的端到端联合界、自适应前向过程。 |
| `probability` | `peng-matrix-concentration-2025`：Matrix Moment and Concentration Inequalities for Martingales and Ergodic Markov Chains...（2025，arXiv 预印本） | 建立矩阵局部鞅的谱范数 Rosenthal–Burkholder/BDG 不等式，以及几何遍历马尔可夫链的矩阵 Rosenthal/Hoeffding/Bernstein 界，弱于 $L^2$ 谱隙/$\psi$-混合假设。 | 非几何遍历链、常数紧性、随机优化/Markov 采样的应用界。 |
| `probability` | `bensimon-mixing-2026`：Mixing-Agnostic Estimation of Markov Chains（2026，arXiv 预印本） | 在 Rényi 散度率（阶 $1/2$）下研究单轨迹有限状态 Markov 链估计，最小最大轨迹长度线性于转移参数个数，估计器不依赖混合时间/谱隙。 | 连续状态与结构稀疏链、最优对数因子/常数、置信区间与模型选择。 |
| `information` | `ng-lora-2026`：NG-LoRA: Closed-Form Natural-Gradient Low-Rank Adaptation for Large Language Models（2026，KDD 2027 录用） | 把 LoRA 适配器初始化写成秩约束自然梯度目标闭式解；单次前向-反向在小校准集上估计 K-FAC 曲率，按 Fisher 几何初始化并训练。 | 大规模分布式/量化下曲率估计、泛化与鲁棒性、与全量微调及其他 PEFT 的理论比较。 |
| `information` | `fishback-2026`：FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers（2026，arXiv 预印本） | 指出现有激活干预默认欧氏空间，用 softmax 层 Fisher 信息度量经 Jacobian 拉回中间层，据此设计更稳定/更少副作用的 steering。 | 跨层与跨模型可扩展性、复杂概念与非线性层几何、与安全/能力评估的因果验证。 |

## 5. 建议加入 `sources.json` 的条目（25 条）

未列 `verified` 的条目为出版页 HTTP 403、仅经 Crossref 核验元数据，note 已注明。note 末的“引用”给出应挂载的主题/单元。

```json
[
  {"id":"wainwright-hds","title":"High-Dimensional Statistics: A Non-Asymptotic Viewpoint","authors":"Martin J. Wainwright","year":2019,"type":"book","url":"https://doi.org/10.1017/9781108627771","venue":"Cambridge University Press","note":"教材；集中不等式、经验过程、随机矩阵、高维回归。引用：fnd.math.highdim.concentration/geometry/projection；fnd.ml.statistics","verified":"2026-12-23"},
  {"id":"boucheron-concentration","title":"Concentration Inequalities: A Nonasymptotic Theory of Independence","authors":"Stéphane Boucheron, Gábor Lugosi, Pascal Massart","year":2013,"type":"book","url":"https://doi.org/10.1093/acprof:oso/9780199535255.001.0001","venue":"Oxford University Press","note":"教材；独立变量浓度不等式与熵方法。引用：fnd.math.highdim.concentration；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"tropp-matrix-concentration","title":"An Introduction to Matrix Concentration Inequalities","authors":"Joel A. Tropp","year":2015,"type":"survey","url":"https://arxiv.org/abs/1501.01571","venue":"Foundations and Trends in Machine Learning","note":"综述/专著；矩阵 Bernstein/Chernoff 与矩阵浓度工具。引用：fnd.math.highdim.concentration/random-matrix","verified":"2026-12-23"},
  {"id":"blum-fods","title":"Foundations of Data Science","authors":"Avrim Blum, John Hopcroft, Ravindran Kannan","year":2020,"type":"book","url":"https://www.cs.cornell.edu/jeh/book.pdf","venue":"Cambridge University Press","note":"教材；高维几何、集中、随机投影、SVD/PCA 与图。引用：fnd.math.highdim.geometry/projection","verified":"2026-12-23"},
  {"id":"tao-rmt","title":"Topics in Random Matrix Theory","authors":"Terence Tao","year":2012,"type":"book","url":"https://terrytao.files.wordpress.com/2011/02/matrix-book.pdf","venue":"American Mathematical Society, Graduate Studies in Mathematics 132","note":"教材；Wigner 半圆律、MP 分布与自由概率。引用：fnd.math.highdim.random-matrix","verified":"2026-12-23"},
  {"id":"couillet-liao-rmm","title":"Random Matrix Methods for Machine Learning","authors":"Romain Couillet, Zhenyu Liao","year":2022,"type":"book","url":"https://doi.org/10.1017/9781009128490","venue":"Cambridge University Press","note":"专著；随机矩阵方法在机器学习与高维推断中的应用。引用：fnd.math.highdim.random-matrix","verified":"2026-12-23"},
  {"id":"marchenko-pastur-1967","title":"Distribution of eigenvalues for some sets of random matrices","authors":"V. A. Marchenko, L. A. Pastur","year":1967,"type":"paper","url":"https://doi.org/10.1070/SM1967v001n04ABEH001994","venue":"Mathematics of the USSR-Sbornik 1(4)","note":"原始论文；样本协方差谱的 Marchenko–Pastur 律。引用：fnd.math.highdim.random-matrix；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"jl-1984","title":"Extensions of Lipschitz mappings into a Hilbert space","authors":"William B. Johnson, Joram Lindenstrauss","year":1984,"type":"paper","url":"https://doi.org/10.1090/conm/026/737400","venue":"Contemporary Mathematics 26, American Mathematical Society","note":"原始论文；JL 引理与随机投影嵌入。引用：fnd.math.highdim.projection；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"woodruff-sketching","title":"Sketching as a Tool for Numerical Linear Algebra","authors":"David P. Woodruff","year":2014,"type":"survey","url":"https://arxiv.org/abs/1411.4357","venue":"Foundations and Trends in Theoretical Computer Science","note":"综述；草图化、随机投影与数值线性代数。引用：fnd.math.highdim.projection","verified":"2026-12-23"},
  {"id":"kolda-bader-2009","title":"Tensor Decompositions and Applications","authors":"Tamara G. Kolda, Brett W. Bader","year":2009,"type":"paper","url":"https://doi.org/10.1137/07070111X","venue":"SIAM Review 51(3)","note":"综述；CP/Tucker 分解与张量应用。引用：fnd.math.linear.tensor-ops；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"hillar-lim-2013","title":"Most tensor problems are NP-hard","authors":"Christopher J. Hillar, Lek-Heng Lim","year":2013,"type":"paper","url":"https://arxiv.org/abs/0911.1393","venue":"Journal of the ACM 60(6)","note":"论文；张量秩与多数张量问题 NP-hard。引用：fnd.math.linear.tensor-ops","verified":"2026-12-23"},
  {"id":"oseledets-tt-2011","title":"Tensor-Train Decomposition","authors":"Ivan V. Oseledets","year":2011,"type":"paper","url":"https://doi.org/10.1137/090752286","venue":"SIAM Journal on Scientific Computing 33(5)","note":"论文；张量列/TT 分解与低秩压缩。引用：fnd.math.linear.tensor-ops；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"levin-mixing-2017","title":"Markov Chains and Mixing Times (2nd ed.)","authors":"David A. Levin, Yuval Peres, Elizabeth L. Wilmer","year":2017,"type":"book","url":"https://pages.uoregon.edu/dlevin/MARKOV/mcmt2e.pdf","venue":"American Mathematical Society","note":"教材；有限马尔可夫链、混合时间与谱隙。引用：fnd.math.probability.stochastic","verified":"2026-12-23"},
  {"id":"norris-markov-1997","title":"Markov Chains","authors":"J. R. Norris","year":1997,"type":"book","url":"https://doi.org/10.1017/CBO9780511810633","venue":"Cambridge University Press","note":"教材；离散时间马尔可夫链、可逆性与停时。引用：fnd.math.probability.stochastic","verified":"2026-12-23"},
  {"id":"karatzas-shreve-1991","title":"Brownian Motion and Stochastic Calculus (2nd ed.)","authors":"Ioannis Karatzas, Steven E. Shreve","year":1991,"type":"book","url":"https://doi.org/10.1007/978-1-4612-0949-2","venue":"Springer, Graduate Texts in Mathematics 113","note":"教材；布朗运动、随机积分与 SDE（Crossref 电子版记 1998）。引用：fnd.math.probability.stochastic","verified":"2026-12-23"},
  {"id":"amari-nagaoka-2000","title":"Methods of Information Geometry","authors":"Shun-ichi Amari, Hiroshi Nagaoka","year":2000,"type":"book","url":"https://doi.org/10.1090/mmono/191","venue":"American Mathematical Society, Translations of Mathematical Monographs 191","note":"专著；统计流形、Fisher–Rao 度量、对偶联络与信息投影（Crossref 在线记录 2007）。引用：fnd.math.information.geometry；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"amari-1998-ng","title":"Natural Gradient Works Efficiently in Learning","authors":"Shun-ichi Amari","year":1998,"type":"paper","url":"https://doi.org/10.1162/089976698300017746","venue":"Neural Computation 10(2)","note":"原始论文；自然梯度与 Fisher 信息矩阵。引用：fnd.math.information.geometry；未自动核验（出版页 403，元数据经 Crossref）"},
  {"id":"martens-2020-natural-gradient","title":"New Insights and Perspectives on the Natural Gradient Method","authors":"James Martens","year":2020,"type":"paper","url":"https://arxiv.org/abs/1412.1193","venue":"Journal of Machine Learning Research 21","note":"论文综述；自然梯度、Fisher/K-FAC 与二阶方法（JMLR 正式版）。引用：fnd.math.information.geometry","verified":"2026-12-23"},
  {"id":"takanami-pehlevan-2026","title":"An Asymptotic Theory of Chain-of-Thought in In-Context Learning","authors":"Kaito Takanami, Cengiz Pehlevan","year":2026,"type":"paper","url":"https://arxiv.org/abs/2606.03217","venue":"NeurIPS 2026 (Spotlight)","note":"同行评议；高维随机矩阵分析 CoT 深度与泛化相变。引用：fnd.math.highdim.random-matrix；frontier","verified":"2026-12-23"},
  {"id":"kallel-forgetting-2026","title":"A Spectral Perspective on Catastrophic Forgetting","authors":"Mahdi Kallel, Nour Jamoussi, Johannes Tölle, Marios Kountouris et al.","year":2026,"type":"paper","url":"https://arxiv.org/abs/2611.38717","venue":"arXiv","note":"预印本；MP 律谱边与灾难性遗忘。引用：fnd.math.highdim.random-matrix；fnd.math.linear.eigen-svd","verified":"2026-12-23"},
  {"id":"bresar-mijatovic-2024","title":"Non-asymptotic bounds for forward processes in denoising diffusions: Ornstein-Uhlenbeck is hard to beat","authors":"Miha Brešar, Aleksandar Mijatović","year":2024,"type":"paper","url":"https://arxiv.org/abs/2408.13799","venue":"Annals of Applied Probability (to appear)","note":"同行评议（录用）；扩散前向过程的非渐近 TV 界。引用：fnd.math.probability.stochastic","verified":"2026-12-23"},
  {"id":"peng-matrix-concentration-2025","title":"Matrix Moment and Concentration Inequalities for Martingales and Ergodic Markov Chains with Applications in Statistical Learning","authors":"Yang Peng, Yuchen Xin, Zhihua Zhang","year":2025,"type":"paper","url":"https://arxiv.org/abs/2508.04327","venue":"arXiv","note":"预印本；鞅与遍历马尔可夫链的矩阵浓度不等式。引用：fnd.math.probability.stochastic；fnd.math.highdim.concentration","verified":"2026-12-23"},
  {"id":"bensimon-mixing-2026","title":"Mixing-Agnostic Estimation of Markov Chains","authors":"Elia Bensimon, Aryeh Kontorovich, Geoffrey Wolfer","year":2026,"type":"paper","url":"https://arxiv.org/abs/2612.27428","venue":"arXiv","note":"预印本；不依赖混合时间的马尔可夫链估计。引用：fnd.math.probability.stochastic","verified":"2026-12-23"},
  {"id":"ng-lora-2026","title":"NG-LoRA: Closed-Form Natural-Gradient Low-Rank Adaptation for Large Language Models","authors":"Yan Wen, Zhaolu Kang, Siheng Wang, Shenghao Fu et al.","year":2026,"type":"paper","url":"https://arxiv.org/abs/2612.31559","venue":"KDD 2027 (accepted)","note":"同行评议（录用）；Fisher/K-FAC 自然梯度 LoRA 闭式初始化。引用：fnd.math.information.geometry；fnd.ml.optimization","verified":"2026-12-23"},
  {"id":"fishback-2026","title":"FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers","authors":"Sihan Wang, Jiayi Zhao, Qingyan Cao, Hongbo Yao et al.","year":2026,"type":"paper","url":"https://arxiv.org/abs/2605.17231","venue":"arXiv","note":"预印本；softmax Fisher 度量拉回到隐藏层的激活干预。引用：fnd.math.information.geometry；core.posttrain.peft","verified":"2026-12-23"}
]
```

## 6. 对 `taxonomy-draft` 的修改建议

1. **保留 `fnd.math.highdim` 及 4 单元框架，但拆分 `projection`。** 建议拆成 `projection`（JL、随机投影、草图化、随机特征）与 `regression`（高维线性回归、压缩感知、稀疏恢复、minimax 速率）两个单元；若必须保持 4 单元，则把高维回归移到 `fnd.ml.statistics`，`projection` 只保留随机投影/草图化并交叉引用。`concentration` 建议改题“高维集中不等式与矩阵尾界”，与 `probability.concentration` 显式分工。`random-matrix` 范围补 spiked covariance/BBP 与谱范数界。
2. **3 个新增单元不另建主题，按草案挂到 `linear`、`probability`、`information`。** `tensor-ops` 不与 `matrix-calculus` 重复，应承接注意力的张量形状/批量矩阵乘示例；`stochastic` 只讲过程/混合/鞅/SDE 接口，不碰 `fnd.ml.bayes.mcmc` 与 `fnd.dl.diffusion` 的算法；`information.geometry` 只讲统计流形/Fisher 几何/自然梯度/镜像下降，Fisher 估计与指数族推导仍分别在 `probability.estimation` 与 `information.maxent-softmax`，避免复制。
3. **不建议在 `fnd.math` 新增“张量”“随机过程”“信息几何”独立主题，也不建议新增纯数学主题（实分析、测度论、泛函分析）**；它们应作为现有主题的单元或先修接口。微积分的“积分/变量替换/Jacobian/向量微积分”是明显缺口，建议扩充现有单元或另行新增 `fnd.math.calculus.integration`，但因本轮限定 3 个新增数学单元，未纳入候选清单，请主 Agent 决策。
4. **与相邻主题的边界需写入 description**：`highdim` 与 `fnd.ml.learning`（泛化界）、`fnd.ml.statistics`（估计 vs 评估）、`fnd.ml.optimization`（算法 vs 谱/概率工具）、`core.arch.attention`/`core.arch.theory`（模型机制 vs 数学工具）以及 `core.pretrain.scaling`（经验 Scaling Law vs 理论条件）分别界定；`highdim` 的 `requires` 保持 `probability`+`linear`，`related` 建议补 `fnd.ml.optimization`、`fnd.dl.theory`、`core.arch.theory`。
5. **对相邻草案的冲突提示**：`fnd.ml.bayes.foundations` 与 `fnd.math.probability.bayes-conditioning` 重叠，前者应收窄为层次贝叶斯/证据/决策/模型错配或改名；`fnd.ml.causal.graphs` 与 `fnd.ml.classical.probabilistic-hmm`、`fnd.math.discrete.graphs` 重叠，通用 PGM 表示/推断应归 `fnd.ml.bayes.foundations`，因果主题只保留 DAG/SCM/do-演算；`fnd.math.discrete.graph-algos` 与 `fnd.eng.algorithms` 以“组合优化直觉/复杂度边界”为界，算法实现归后者。以上均不要求从数学方向删除主题，只要求收窄与交叉引用。
