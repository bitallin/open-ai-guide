# 「数学与人工智能基础」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-27 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：5 / 5
- 主题导论：37 / 37
- 知识单元正文：167 / 167
- 正文字符数（非空白）：3,668,851
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| 数学基础（fnd.math） | 8/8 | 36/36 | 36 |
| 机器学习与优化理论（fnd.ml） | 8/8 | 36/36 | 36 |
| 深度学习基础（fnd.dl） | 9/9 | 41/41 | 41 |
| 自然语言处理基础（fnd.nlp） | 7/7 | 31/31 | 31 |
| 编程与计算基础（fnd.eng） | 5/5 | 23/23 | 23 |

## 逐主题与单元

### 线性代数与矩阵分析（fnd.math.linear）

- 主题导论：完成（5004 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 向量空间、范数与内积（fnd.math.linear.spaces-norms） | complete | 12062 | 3529 |  |
| 特征值、SVD 与低秩近似（fnd.math.linear.eigen-svd） | complete | 11006 | 3484 |  |
| 矩阵求导、Jacobian 与 Hessian（fnd.math.linear.matrix-calculus） | complete | 12132 | 3502 |  |
| 最小二乘、PCA 与注意力矩阵（fnd.math.linear.least-squares-pca） | complete | 11955 | 3984 |  |
| 张量、爱因斯坦求和与线性映射复合（fnd.math.linear.tensor-ops） | complete | 11982 | 3528 |  |

### 微积分与最优化基础（fnd.math.calculus）

- 主题导论：完成（4812 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 偏导、梯度与链式法则（fnd.math.calculus.gradient-chain） | complete | 11757 | 3332 |  |
| 泰勒展开与凸性判别（fnd.math.calculus.taylor-convex） | complete | 12116 | 3953 |  |
| 无约束极值与梯度法（fnd.math.calculus.unconstrained） | complete | 11858 | 3891 |  |
| 拉格朗日乘子、KKT 与对偶（fnd.math.calculus.constrained） | complete | 11974 | 4022 |  |

### 概率论与统计推断（fnd.math.probability）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 随机变量、分布与矩（fnd.math.probability.distributions） | complete | 11916 | 3205 |  |
| 条件概率、贝叶斯定理与推断（fnd.math.probability.bayes-conditioning） | complete | 12114 | 3657 |  |
| 极大似然、MAP 与估计性质（fnd.math.probability.estimation） | complete | 11935 | 3140 |  |
| 大数定律、中心极限定理与集中不等式（fnd.math.probability.concentration） | complete | 12062 | 3175 |  |
| 随机过程、马尔可夫链与混合时间（fnd.math.probability.stochastic） | complete | 11957 | 3256 |  |

### 信息论与熵（fnd.math.information）

- 主题导论：完成（5008 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 熵、联合熵与编码长度（fnd.math.information.entropy-coding） | complete | 10084 | 3065 |  |
| KL 散度、JS 散度与互信息（fnd.math.information.divergences） | complete | 11961 | 2944 |  |
| 最大熵原理与指数族（fnd.math.information.maxent-softmax） | complete | 13608 | 4337 |  |
| 率失真、数据处理与模型压缩（fnd.math.information.rate-distortion） | complete | 17939 | 5537 |  |
| 信息几何、Fisher 信息与自然梯度（fnd.math.information.geometry） | complete | 24848 | 7736 |  |

### 高维概率与随机矩阵（fnd.math.highdim）

- 主题导论：完成（5125 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 高维集中不等式与矩阵尾界（fnd.math.highdim.concentration） | complete | 12718 | 3151 |  |
| 高维几何、测度集中与维度灾难（fnd.math.highdim.geometry） | complete | 18049 | 7223 |  |
| 随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布（fnd.math.highdim.random-matrix） | complete | 17751 | 7048 |  |
| 随机投影、Johnson–Lindenstrauss 引理与素描（fnd.math.highdim.projection） | complete | 20676 | 8017 |  |
| 高维回归、稀疏恢复与相变（fnd.math.highdim.regression） | complete | 26985 | 9924 |  |

### 离散数学、图论与组合（fnd.math.discrete）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 集合、关系与逻辑（fnd.math.discrete.logic-relations） | complete | 11998 | 5035 |  |
| 排列组合与概率计数（fnd.math.discrete.counting） | complete | 12130 | 4531 |  |
| 图表示、遍历与连通性（fnd.math.discrete.graphs） | complete | 11894 | 5345 |  |
| 最短路径、匹配与组合优化（fnd.math.discrete.graph-algos） | complete | 12046 | 4389 |  |

### 博弈论、机制设计与社会选择（fnd.math.game）

- 主题导论：完成（5861 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 策略博弈、纳什均衡与混合策略（fnd.math.game.normal-form） | complete | 6975 | 3607 |  |
| 机制设计、显示原理与激励相容（fnd.math.game.mechanism） | complete | 8957 | 4094 |  |
| 社会选择、偏好聚合与 AI 对齐（fnd.math.game.social-choice） | complete | 7416 | 4028 |  |
| 合作博弈、核与 Shapley 值（fnd.math.game.cooperative） | complete | 7575 | 3280 |  |

### 形式化数学与证明工程（fnd.math.proof）

- 主题导论：完成（5614 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 依赖类型、命题即类型与证明项（fnd.math.proof.dependent-type） | complete | 7878 | 3608 |  |
| Lean 4、mathlib 与证明工程（fnd.math.proof.lean-mathlib） | complete | 6192 | 3124 |  |
| 自动形式化、神经证明器与 AI for Math（fnd.math.proof.autoformalization） | complete | 7098 | 3693 |  |
| 形式化规格、运行时监控与安全案例（fnd.math.proof.verified-ai） | complete | 7707 | 4474 |  |

### 学习理论与泛化（fnd.ml.learning）

- 主题导论：完成（6022 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 经验风险、泛化误差与偏差-方差（fnd.ml.learning.risk-decomposition） | complete | 19662 | 7336 |  |
| 假设空间容量、VC 维与 PAC 学习（fnd.ml.learning.vc-pac） | complete | 23131 | 7995 |  |
| Rademacher 复杂度与算法稳定性（fnd.ml.learning.rademacher-stability） | complete | 27089 | 8371 |  |
| 过参数化、双下降与隐式正则（fnd.ml.learning.overparameterization） | complete | 23348 | 9692 |  |
| PAC-Bayes、压缩界与最小描述长度（fnd.ml.learning.pac-bayes） | complete | 27064 | 8978 |  |

### 优化理论（fnd.ml.optimization）

- 主题导论：完成（7811 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 梯度下降、步长与收敛率（fnd.ml.optimization.gd-convergence） | complete | 17060 | 5659 |  |
| 随机梯度、方差与批量（fnd.ml.optimization.sgd-variance） | complete | 20168 | 8415 |  |
| 动量、自适应学习率与 Adam/AdamW（fnd.ml.optimization.adaptive-methods） | complete | 21180 | 6751 |  |
| 非凸优化、鞍点与隐式偏置（fnd.ml.optimization.nonconvex-landscape） | complete | 20143 | 9425 |  |
| 大规模优化器：二阶近似与 LLM 优化器（fnd.ml.optimization.large-scale） | complete | 24109 | 8388 |  |

### 经典机器学习模型（fnd.ml.classical）

- 主题导论：完成（8490 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 线性回归、逻辑回归与正则化（fnd.ml.classical.linear-logistic） | complete | 22260 | 7723 |  |
| 支持向量机、间隔与核技巧（fnd.ml.classical.svm-kernel） | complete | 21327 | 7421 |  |
| 决策树、随机森林与梯度提升（fnd.ml.classical.trees-ensembles） | complete | 23999 | 9707 |  |
| 朴素贝叶斯、HMM 与序列模型（fnd.ml.classical.probabilistic-hmm） | complete | 29026 | 9374 |  |

### 表示学习与自监督（fnd.ml.representation）

- 主题导论：完成（8715 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分布式假设、流形假设与表示动机（fnd.ml.representation.distributed-manifold） | complete | 18498 | 7826 |  |
| 对比学习、InfoNCE 与负样本（fnd.ml.representation.contrastive-infonce） | complete | 19822 | 7049 |  |
| 对齐-均匀性、坍塌与无负样本方法（fnd.ml.representation.alignment-collapse） | complete | 24293 | 9093 |  |
| 生成式自监督、掩码与自回归目标（fnd.ml.representation.masked-autoregressive） | complete | 26264 | 10266 |  |

### 模型评估与统计推断（fnd.ml.statistics）

- 主题导论：完成（9441 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 训练/验证/测试划分与交叉验证（fnd.ml.statistics.splits-cv） | complete | 18000 | 7635 |  |
| 自助法与重采样估计（fnd.ml.statistics.bootstrap） | complete | 21100 | 7636 |  |
| 假设检验、置信区间与多重比较（fnd.ml.statistics.hypothesis-multiple） | complete | 26772 | 9843 |  |
| 指标、校准与分布偏移（fnd.ml.statistics.metrics-calibration） | complete | 28177 | 10196 |  |

### 贝叶斯推断与概率建模（fnd.ml.bayes）

- 主题导论：完成（11312 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 贝叶斯推断、概率图模型与证据（fnd.ml.bayes.foundations） | complete | 23313 | 9077 |  |
| 马尔可夫链蒙特卡洛：Metropolis–Hastings 到 HMC（fnd.ml.bayes.mcmc） | complete | 25677 | 9886 |  |
| 变分推断、ELBO 与黑盒变分（fnd.ml.bayes.vi） | complete | 25278 | 9093 |  |
| 高斯过程、核函数与贝叶斯非参数（fnd.ml.bayes.gp） | complete | 26081 | 9830 |  |
| 贝叶斯神经网络、不确定性分解与校准（fnd.ml.bayes.bnn） | complete | 28921 | 11046 |  |

### 因果推断与因果机器学习（fnd.ml.causal）

- 主题导论：完成（10973 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 因果图、d-分离与结构因果模型（fnd.ml.causal.graphs） | complete | 18676 | 7338 |  |
| 潜在结果、识别假设与 do-演算（fnd.ml.causal.identification） | complete | 25943 | 9224 |  |
| 因果效应估计、元学习器与双重稳健（fnd.ml.causal.estimation） | complete | 26983 | 10293 |  |
| 因果发现、因果表示学习与稳健性（fnd.ml.causal.discovery） | complete | 26252 | 12280 |  |

### 分布偏移、鲁棒性与 OOD 泛化（fnd.ml.shift）

- 主题导论：完成（8260 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分布偏移的类型、假设与可识别性（fnd.ml.shift.taxonomy） | complete | 22805 | 9368 |  |
| 重要性加权、协变量偏移与领域适应（fnd.ml.shift.correction） | complete | 24684 | 9652 |  |
| 不变风险最小化、因果不变性与领域泛化（fnd.ml.shift.invariance） | complete | 23569 | 9949 |  |
| OOD 检测、选择性预测与覆盖保证（fnd.ml.shift.ood-selective） | complete | 25686 | 10723 |  |
| 类别不平衡、长尾学习与子群公平性（fnd.ml.shift.longtail） | complete | 25659 | 10586 |  |

### 神经网络与反向传播（fnd.dl.neural）

- 主题导论：完成（8594 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 从感知机到多层感知机（fnd.dl.neural.mlp） | complete | 16230 | 6374 |  |
| 激活函数与梯度特性（fnd.dl.neural.activations） | complete | 18436 | 6021 |  |
| 反向传播与计算图（fnd.dl.neural.backprop） | complete | 21304 | 6358 |  |
| 初始化、梯度流与残差连接（fnd.dl.neural.init-residual） | complete | 21628 | 7545 |  |
| 输出层、损失函数与概率校准（fnd.dl.neural.loss-output） | complete | 22875 | 8523 |  |

### 深度网络架构与归一化（fnd.dl.architecture）

- 主题导论：完成（11000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 卷积、池化与归纳偏置（fnd.dl.architecture.conv-pooling） | complete | 16516 | 7097 |  |
| 批归一化、层归一化与 RMSNorm（fnd.dl.architecture.normalization） | complete | 20788 | 7765 |  |
| Dropout、权重衰减与数据增强（fnd.dl.architecture.regularization） | complete | 21461 | 9277 |  |
| 残差块、注意力块与架构谱系（fnd.dl.architecture.blocks-attention） | complete | 21211 | 9091 |  |
| 序列架构、状态空间模型与混合架构（fnd.dl.architecture.sequence） | complete | 27312 | 10503 |  |

### 生成模型基础（fnd.dl.generative）

- 主题导论：完成（8356 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 自回归分解与似然建模（fnd.dl.generative.autoregressive） | complete | 17409 | 7163 |  |
| 隐变量模型与变分自编码器（fnd.dl.generative.vae-elbo） | complete | 22150 | 7435 |  |
| 生成对抗网络与极小极大博弈（fnd.dl.generative.gan-game） | complete | 20384 | 8349 |  |
| 归一化流、可逆变换与变量替换（fnd.dl.generative.flows） | complete | 22726 | 8406 |  |
| 能量模型、Hopfield 网络与生成建模统一视角（fnd.dl.generative.ebm） | complete | 31548 | 10272 |  |

### 深度学习训练实践（fnd.dl.training）

- 主题导论：完成（8553 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 训练循环、过拟合小批量与调试（fnd.dl.training.loop-debug） | complete | 20699 | 9680 |  |
| 学习率、预热与调度（fnd.dl.training.lr-warmup） | complete | 26210 | 10848 |  |
| 混合精度、梯度裁剪与数值稳定性（fnd.dl.training.numeric-stability） | complete | 26239 | 11662 |  |
| 批大小、数据管道与常见故障（fnd.dl.training.batch-data-faults） | complete | 30628 | 15215 |  |

### PyTorch 与自动微分（fnd.dl.pytorch）

- 主题导论：完成（10011 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 张量、广播与设备管理（fnd.dl.pytorch.tensors） | complete | 17125 | 6179 |  |
| 计算图、梯度记录与反向模式微分（fnd.dl.pytorch.autograd） | complete | 19723 | 7274 |  |
| nn.Module、损失与优化器（fnd.dl.pytorch.modules-optim） | complete | 23321 | 8249 |  |
| 混合精度、数据加载与 torch.compile（fnd.dl.pytorch.amp-data-compile） | complete | 25801 | 10675 |  |
| 从最小实现理解训练到生成（fnd.dl.pytorch.minimal-gpt） | complete | 27106 | 9274 |  |

### 扩散模型与流匹配（fnd.dl.diffusion）

- 主题导论：完成（9654 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 前向扩散、变分下界与闭式高斯转移（fnd.dl.diffusion.forward） | complete | 19561 | 5381 |  |
| 去噪分数匹配、Score SDE 与概率流 ODE（fnd.dl.diffusion.score） | complete | 17825 | 5030 |  |
| 采样器、DDIM、高阶求解器与蒸馏加速（fnd.dl.diffusion.sampling） | complete | 20139 | 6019 |  |
| 条件生成、分类器 Guidance 与 CFG（fnd.dl.diffusion.guidance） | complete | 19056 | 6279 |  |
| 流匹配、Rectified Flow 与概率路径（fnd.dl.diffusion.flow） | complete | 20907 | 7228 |  |

### 深度学习理论（fnd.dl.theory）

- 主题导论：完成（6690 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 表示能力、万能逼近与深度分离（fnd.dl.theory.approximation） | complete | 17105 | 7844 |  |
| 无限宽极限、神经正切核与特征学习（fnd.dl.theory.ntk） | complete | 21792 | 7726 |  |
| 损失景观、隐式偏置与优化动力学（fnd.dl.theory.landscape） | complete | 19839 | 9120 |  |
| 过参数化、双下降、良性过拟合与 Grokking（fnd.dl.theory.generalization） | complete | 24446 | 11372 |  |

### 图神经网络与几何深度学习（fnd.dl.gnn）

- 主题导论：完成（11418 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 图表示、消息传递与 WL 表达能力（fnd.dl.gnn.message-passing） | complete | 22433 | 9976 |  |
| 谱图理论、谱卷积与过平滑（fnd.dl.gnn.spectral） | complete | 24914 | 9762 |  |
| GraphSAGE、GAT 与图 Transformer（fnd.dl.gnn.attention） | complete | 27491 | 12466 |  |
| 等变与不变网络、几何深度学习与图生成（fnd.dl.gnn.geometric） | complete | 30665 | 14594 |  |

### 学习动力学与特征学习（fnd.dl.dynamics）

- 主题导论：完成（5594 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 平均场极限、Wasserstein 梯度流与特征演化（fnd.dl.dynamics.mean-field） | complete | 7500 | 3197 |  |
| 参数化、宽度缩放与 μP/Tensor Programs（fnd.dl.dynamics.parameterization） | complete | 9251 | 3584 |  |
| 惰性/丰富区、NTK 与特征学习（fnd.dl.dynamics.feature-regime） | complete | 8289 | 3356 |  |
| 边缘稳定性、Grokking、涌现与相变（fnd.dl.dynamics.phase-stability） | complete | 8179 | 3924 |  |

### 统计语言模型与序列标注（fnd.nlp.lm）

- 主题导论：完成（7236 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| n-gram 语言模型与极大似然（fnd.nlp.lm.ngram-mle） | complete | 16712 | 6113 |  |
| 平滑方法：Add-k、Good-Turing 与 Kneser-Ney（fnd.nlp.lm.smoothing） | complete | 19808 | 7177 |  |
| HMM、维特比与序列标注（fnd.nlp.lm.hmm-viterbi） | complete | 20748 | 6491 |  |
| CRF 与神经序列标注（fnd.nlp.lm.crf-neural-tagging） | complete | 21059 | 8137 |  |
| 神经语言模型：NPLM 与 RNN LM（fnd.nlp.lm.neural） | complete | 22540 | 7964 |  |

### 词表示与分布语义（fnd.nlp.words）

- 主题导论：完成（11624 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分布语义与共现矩阵（fnd.nlp.words.distributional-pmi） | complete | 17616 | 6780 |  |
| Skip-gram、CBOW 与层次 Softmax（fnd.nlp.words.word2vec） | complete | 20374 | 7401 |  |
| 负采样与高频词下采样（fnd.nlp.words.negative-sampling） | complete | 19555 | 6271 |  |
| GloVe、全局共现与上下文表示的过渡（fnd.nlp.words.glove-contextual） | complete | 20462 | 7878 |  |
| 子词、fastText 与形态感知词表示（fnd.nlp.words.subword） | complete | 19166 | 7682 |  |

### 循环网络与 Seq2Seq（fnd.nlp.seq2seq）

- 主题导论：完成（9338 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| RNN 递归计算与时间反向传播（fnd.nlp.seq2seq.rnn-bptt） | complete | 18344 | 7027 |  |
| LSTM、GRU 与门控机制（fnd.nlp.seq2seq.lstm-gru） | complete | 19823 | 7084 |  |
| 编码器-解码器与定长上下文瓶颈（fnd.nlp.seq2seq.encoder-decoder） | complete | 20714 | 9753 |  |
| 加性/乘性注意力与软对齐（fnd.nlp.seq2seq.attention-alignment） | complete | 26242 | 9625 |  |

### 经典 NLP 任务与评估（fnd.nlp.tasks）

- 主题导论：完成（8590 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 文本分类、序列标注与标签体系（fnd.nlp.tasks.classification-tagging） | complete | 19794 | 8054 |  |
| 句法分析、语义角色与共指（fnd.nlp.tasks.parsing-coref） | complete | 22986 | 9687 |  |
| 机器翻译、摘要与生成指标（fnd.nlp.tasks.mt-summarization） | complete | 22239 | 9491 |  |
| 阅读理解、问答与 GLUE/SQuAD（fnd.nlp.tasks.qa-understanding） | complete | 22988 | 10842 |  |

### 语言学、多语言与语料（fnd.nlp.linguistics）

- 主题导论：完成（7514 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 语言层级、歧义与分布证据（fnd.nlp.linguistics.levels-ambiguity） | complete | 18010 | 8932 |  |
| 语言类型学与多语言差异（fnd.nlp.linguistics.typology-multilingual） | complete | 20743 | 10530 |  |
| 语料库、标注规范与一致性（fnd.nlp.linguistics.corpora-annotation） | complete | 23396 | 10679 |  |
| 数据偏差、领域偏移与低资源语言（fnd.nlp.linguistics.bias-low-resource） | complete | 23925 | 12280 |  |

### 文本特征、主题模型与经典分类（fnd.nlp.textclass）

- 主题导论：完成（12475 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 文本预处理、词袋、n-gram 与特征选择（fnd.nlp.textclass.features） | complete | 19862 | 8633 |  |
| 向量空间模型、TF-IDF 与 BM25（fnd.nlp.textclass.tfidf-bm25） | complete | 23324 | 9044 |  |
| 朴素贝叶斯、逻辑回归与线性文本分类（fnd.nlp.textclass.nb-linear） | complete | 29986 | 11751 |  |
| LSA、pLSA 与 LDA 主题模型（fnd.nlp.textclass.topic-models） | complete | 30180 | 10490 |  |

### 形式语言、句法与语义（fnd.nlp.formal）

- 主题导论：完成（13066 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 形式文法、乔姆斯基层级与文法等价（fnd.nlp.formal.grammar） | complete | 20464 | 9735 |  |
| 有限状态自动机、转导与形态分析（fnd.nlp.formal.automata） | complete | 21885 | 9301 |  |
| 上下文无关文法、CKY 与 PCFG（fnd.nlp.formal.cfg） | complete | 24899 | 9256 |  |
| 依存句法、转移式与图式解析（fnd.nlp.formal.dependency） | complete | 22813 | 9385 |  |
| 组合范畴文法、λ-演算与形式语义（fnd.nlp.formal.semantics） | complete | 24721 | 10554 |  |

### Python、软件工程与实验工具（fnd.eng.python）

- 主题导论：完成（8821 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Python 语义、容器与性能陷阱（fnd.eng.python.python-core） | complete | 20727 | 9284 |  |
| 环境、依赖管理与项目结构（fnd.eng.python.env-deps） | complete | 20564 | 10587 |  |
| 单元测试、属性测试与测试夹具（fnd.eng.python.testing） | complete | 21063 | 10901 |  |
| 静态检查、格式化与类型标注（fnd.eng.python.quality-types） | complete | 23360 | 11513 |  |
| 版本控制、实验记录与实验追踪（fnd.eng.python.experiment-repro） | complete | 24125 | 13173 |  |

### 算法、数据结构与复杂度（fnd.eng.algorithms）

- 主题导论：完成（7969 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 渐近分析、递归式与复杂度类别（fnd.eng.algorithms.asymptotics） | complete | 17071 | 6584 |  |
| 数组、哈希表、树与堆（fnd.eng.algorithms.data-structures） | complete | 15173 | 7057 |  |
| 排序、分治与动态规划（fnd.eng.algorithms.sorting-dp） | complete | 17702 | 7804 |  |
| 图算法、图存储与概率数据结构（fnd.eng.algorithms.graph-approximation） | complete | 29776 | 11670 |  |

### 操作系统、内存与并发（fnd.eng.os）

- 主题导论：完成（11158 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 进程、线程与调度（fnd.eng.os.processes-threads） | complete | 19374 | 10166 |  |
| 虚拟内存、页表与缓存层次（fnd.eng.os.virtual-memory） | complete | 20944 | 9627 |  |
| 锁、原子操作与内存模型（fnd.eng.os.concurrency-sync） | complete | 26423 | 12848 |  |
| 文件系统、I/O、mmap 与性能剖析（fnd.eng.os.io-fs-perf） | complete | 26784 | 12681 |  |
| 虚拟化、容器与隔离（fnd.eng.os.containers） | complete | 30722 | 12477 |  |

### 网络、数据库与分布式基础（fnd.eng.networks）

- 主题导论：完成（9193 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分层模型、TCP/IP 与 HTTP/TLS（fnd.eng.networks.networking-http） | complete | 18203 | 8059 |  |
| 关系模型、索引与事务（fnd.eng.networks.db-index-tx） | complete | 17111 | 8070 |  |
| 存储布局、WAL 与缓存语义（fnd.eng.networks.storage-wal-cache） | complete | 19707 | 9566 |  |
| 复制、共识与容错（fnd.eng.networks.replication-consensus） | complete | 20828 | 10416 |  |
| RPC、消息队列与对象存储（fnd.eng.networks.rpc-messaging） | complete | 22100 | 11558 |  |

### 数值计算与性能基础（fnd.eng.hpc）

- 主题导论：完成（11990 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| IEEE 754、舍入误差、条件数与数值稳定性（fnd.eng.hpc.floating） | complete | 16452 | 5540 |  |
| 内存层次、数据布局与缓存友好性（fnd.eng.hpc.memory） | complete | 16703 | 7755 |  |
| 向量化、BLAS/LAPACK 与并行分解（fnd.eng.hpc.blas） | complete | 24087 | 8948 |  |
| Roofline、算术强度与并行性能建模（fnd.eng.hpc.perf-model） | complete | 26952 | 9631 |  |

