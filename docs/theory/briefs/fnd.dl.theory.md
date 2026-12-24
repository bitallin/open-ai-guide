# 写作简报 · 深度学习理论

- 主题 ID：`fnd.dl.theory`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/theory.md`
- 单元目录：`src/content/handbook/foundations/dl/theory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.learning, fnd.dl.neural
- 相关主题：fnd.ml.optimization, fnd.math.highdim, core.arch.theory
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

深度学习理论研究深度网络为何能表达、优化与泛化。本主题覆盖函数逼近与深度分离、无限宽极限与神经正切核、特征学习与损失景观、过参数化下的双下降与良性过拟合，以及经验规律与严格理论之间的差距。

## 本模块知识单元（按顺序写独立文件）

### 1. 表示能力、万能逼近与深度分离（`fnd.dl.theory.approximation`）
- 文件：`src/content/handbook/foundations/dl/theory/approximation.md`
- order：1
- 摘要：万能逼近定理说明单隐层网络可逼近紧集上的连续函数，但所需宽度可能指数增长；深度网络通过组合与层次结构获得更高表达效率，深度分离结果刻画深度相对宽度的优势及其假设限制。表达存在性不等于可学习性。
- 必须覆盖的要点：
  - 万能逼近定理与激活函数、紧域条件
  - 宽度-深度权衡与参数计数
  - 深度分离与分层组合表达
  - 结构归纳偏置与等变表示
  - 表达存在性与梯度可学习性的差距
- 绑定来源 ID：cybenko-1989、hornik-1991、telgarsky-2016-depth、goodfellow-dl

### 2. 无限宽极限、神经正切核与特征学习（`fnd.dl.theory.ntk`）
- 文件：`src/content/handbook/foundations/dl/theory/ntk.md`
- order：2
- 摘要：当网络宽度趋于无穷且学习率按比例缩放时，训练输出近似为关于初始参数的线性模型，其核为神经正切核（NTK）；NTK 给出核回归式收敛与泛化分析，但依赖“惰性训练”假设。有限宽的真实网络会进入特征学习（rich）区域，NTK 不能完整解释。
- 必须覆盖的要点：
  - 无限宽极限与高斯过程等价
  - 神经正切核定义与梯度流
  - 核回归视角、泛化界与 μP 缩放
  - 惰性（lazy）vs 丰富（rich）训练区域
  - NTK 的适用边界、特征学习与争议
- 绑定来源 ID：jacot-2018-ntk、chizat-2019-lazy、allen-zhu-2019-convergence、grokking-lazy-2024、layerwise-linear-2025

### 3. 损失景观、隐式偏置与优化动力学（`fnd.dl.theory.landscape`）
- 文件：`src/content/handbook/foundations/dl/theory/landscape.md`
- order：3
- 摘要：深度学习损失非凸，但过参数化使大多局部极小具有相近或较低损失；损失景观的平坦/尖锐、模式连通性与 Hessian 谱刻画优化难度，梯度下降的隐式偏置与参数化对称性决定最终解。本单元聚焦深网特有几何，优化算法细节见 fnd.ml.optimization。
- 必须覆盖的要点：
  - 局部极小、鞍点与临界点几何
  - 平坦/尖锐极小与泛化的争议
  - 模式连通性与线性插值
  - 隐式偏置、最小范数解与参数化对称性
  - 边缘稳定性（edge of stability）与学习率动力学
- 绑定来源 ID：li-2018-loss-landscape、neyshabur-2017-generalization、jacot-2018-ntk

### 4. 过参数化、双下降、良性过拟合与 Grokking（`fnd.dl.theory.generalization`）
- 文件：`src/content/handbook/foundations/dl/theory/generalization.md`
- order：4
- 摘要：经典容量界预测过参数化必过拟合，但深度网络可拟合随机标签仍泛化；双下降曲线在插值阈值处出现峰值后再次下降，良性过拟合与隐式正则解释部分现象，grokking 则展示延迟泛化的相变。本单元聚焦深网机制，双下降的现象定义与统计视角见 fnd.ml.learning.overparameterization。
- 必须覆盖的要点：
  - 随机标签记忆与经典容量界冲突
  - 插值解、最小范数与良性过拟合
  - 双下降的模型/样本/训练轮次维度
  - grokking 相变、延迟泛化与机制解释
  - 数据几何、标签噪声与样本复杂度
- 绑定来源 ID：zhang-2017-rethinking、nakkiran-2020-double-descent、belkin-2019-double-descent-weak、bartlett-2020-benign、power-2022-grokking、nanda-2023-grokking、modular-grokking-2026、belkin-2019-reconciling

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `jacot-2018-ntk` · paper · 2018 · Neural Tangent Kernel: Convergence and Generalization in Neural Networks — Arthur Jacot, Franck Gabriel, Clément Hongler；同行评议；神经正切核与无限宽网络的核回归极限 https://arxiv.org/abs/1806.07572
- `zhang-2017-rethinking` · paper · 2017 · Understanding deep learning requires rethinking generalization — Chiyuan Zhang et al.；同行评议；随机标签拟合与经典泛化理论冲突 https://arxiv.org/abs/1611.03530
- `nakkiran-2020-double-descent` · paper · 2020 · Deep Double Descent: Where Bigger Models and More Data Hurt — Preetum Nakkiran et al.；同行评议；模型大小/数据量上的双下降现象 https://arxiv.org/abs/1912.02292
- `chizat-2019-lazy` · paper · 2018 · On Lazy Training in Differentiable Programming — Lenaic Chizat, Edouard Oyallon, Francis Bach；惰性训练：过参数化模型的尺度条件 https://arxiv.org/abs/1812.07956v5

单元绑定来源：
- `allen-zhu-2019-convergence` · paper · 2018 · A Convergence Theory for Deep Learning via Over-Parameterization — Zeyuan Allen-Zhu, Yuanzhi Li, Zhao Song；过参数化深度网络的收敛理论 https://arxiv.org/abs/1811.03962v5
- `bartlett-2020-benign` · paper · 2019 · Benign Overfitting in Linear Regression — Peter L. Bartlett, Philip M. Long, Gábor Lugosi et al.；线性回归中的良性过拟合 https://arxiv.org/abs/1906.11300v3
- `belkin-2019-double-descent-weak` · paper · 2019 · Two models of double descent for weak features — Mikhail Belkin, Daniel Hsu, Ji Xu；弱特征模型的两类双下降现象 https://arxiv.org/abs/1903.07571v2
- `belkin-2019-reconciling` · paper · 2019 · Reconciling modern machine-learning practice and the classical bias–variance trade-off — Mikhail Belkin, Daniel Hsu, Siyuan Ma, Soumik Mandal；双下降与插值阈值（出版社页可能 403） https://doi.org/10.1073/pnas.1903070116
- `chizat-2019-lazy` · paper · 2018 · On Lazy Training in Differentiable Programming — Lenaic Chizat, Edouard Oyallon, Francis Bach；惰性训练：过参数化模型的尺度条件 https://arxiv.org/abs/1812.07956v5
- `cybenko-1989` · paper · 1989 · Approximation by superpositions of a sigmoidal function — George Cybenko；同行评议期刊；Sigmoid 叠加万能逼近定理经典来源；引用：fnd.dl.theory.approximation https://link.springer.com/article/10.1007/BF02551274
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `grokking-lazy-2024` · paper · 2024 · Grokking as the Transition from Lazy to Rich Training Dynamics — Tanishq Kumar, Blake Bordelon, Samuel J. Gershman, Cengiz Pehlevan；同行评议（ICLR 2024，arXiv 2023）；grokking 的懒惰到丰富动力学解释；引用：fnd.dl.theory.generalization、fnd.dl.theory.ntk https://arxiv.org/abs/2310.06110
- `hornik-1991` · paper · 1991 · Approximation capabilities of multilayer feedforward networks — Kurt Hornik；多层前馈网络的万能逼近 https://doi.org/10.1016/0893-6080(91)90009-T
- `jacot-2018-ntk` · paper · 2018 · Neural Tangent Kernel: Convergence and Generalization in Neural Networks — Arthur Jacot, Franck Gabriel, Clément Hongler；同行评议；神经正切核与无限宽网络的核回归极限 https://arxiv.org/abs/1806.07572
- `layerwise-linear-2025` · paper · 2025 · Position: Solve Layerwise Linear Models First to Understand Neural Dynamical Phenomena (Neural Collapse, Emergence, Lazy/Rich Regime, and Grokking) — Yoonsoo Nam et al.；同行评议（Position Track）；逐层线性模型统一解释神经坍缩、涌现、懒惰/丰富与 grokking；引用：fnd.dl.theory.generalization、fnd.dl.theory.landscape https://arxiv.org/abs/2502.21009
- `li-2018-loss-landscape` · paper · 2017 · Visualizing the Loss Landscape of Neural Nets — Hao Li, Zheng Xu, Gavin Taylor et al.；神经网络损失景观可视化与尖锐/平坦极小 https://arxiv.org/abs/1712.09913v3
- `modular-grokking-2026` · paper · 2026 · On the Mechanism and Dynamics of Modular Addition: Fourier Features, Lottery Ticket, and Grokking — Jianliang He, Leda Wang, Siyu Chen et al.；2026 预印本；模加法中的 Fourier 特征与 grokking 动力学 https://arxiv.org/abs/2602.16849v1
- `nakkiran-2020-double-descent` · paper · 2020 · Deep Double Descent: Where Bigger Models and More Data Hurt — Preetum Nakkiran et al.；同行评议；模型大小/数据量上的双下降现象 https://arxiv.org/abs/1912.02292
- `nanda-2023-grokking` · paper · 2023 · Progress measures for grokking via mechanistic interpretability — Neel Nanda, Lawrence Chan, Tom Lieberum et al.；grokking 的机制可解释性进展度量 https://arxiv.org/abs/2301.05217v3
- `neyshabur-2017-generalization` · paper · 2017 · Exploring Generalization in Deep Learning — Behnam Neyshabur, Srinadh Bhojanapalli, David McAllester et al.；深度网络泛化的再审视与隐式正则 https://arxiv.org/abs/1706.08947v2
- `power-2022-grokking` · paper · 2022 · Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets — Alethea Power, Yuri Burda, Harri Edwards et al.；grokking：小算法数据集上的延迟泛化现象 https://arxiv.org/abs/2201.02177v1
- `telgarsky-2016-depth` · paper · 2016 · Benefits of depth in neural networks — Matus Telgarsky；同行评议；深度分离与深度表示收益构造；引用：fnd.dl.theory.approximation https://arxiv.org/abs/1602.04485
- `zhang-2017-rethinking` · paper · 2017 · Understanding deep learning requires rethinking generalization — Chiyuan Zhang et al.；同行评议；随机标签拟合与经典泛化理论冲突 https://arxiv.org/abs/1611.03530

## 技术演进上下文

- 阶段「前沿探索」：缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。（局限：缩放律适用边界、架构可替换性与训练稳定性仍存争议。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
