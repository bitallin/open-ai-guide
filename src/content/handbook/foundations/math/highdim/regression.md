---
uid: fnd.math.highdim.regression
kind: unit
title: 高维回归、稀疏恢复与相变
description: 推导高维最小二乘、岭回归与最小范数插值解的偏差-方差与风险，解释双下降和良性过拟合的谱几何条件，并给出 Lasso、压缩感知的恢复条件与 minimax 下界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

经典线性回归通常假设样本数 $n$ 远大于特征数 $p$：最小二乘估计无偏，方差约为 $\sigma^2 p/n$，随着 $p$ 增大趋近 $1$ 之前风险缓慢上升。但现代模型经常处在 $p\approx n$ 或 $p\gg n$ 的区域：基因、文本、图像特征与神经网络随机特征都可能让特征数超过样本数。此时最小二乘解不唯一，最小范数插值解可以把训练数据完全拟合；直觉上“插值噪声 = 过拟合”，但精确计算表明，$p$ 远大于 $n$ 时最小范数解的测试风险反而可以下降，甚至接近零噪声下的最优预测风险，这就是**双下降**与**良性过拟合**。

另一方面，若真实参数只有少数非零（稀疏），即使 $p\gg n$，通过 $\ell_1$ 正则化的 Lasso 或压缩感知仍可从 $n\approx s\log(p/s)$ 个测量中恢复信号；若真实参数稠密且无结构，则需要 $n\gtrsim p$ 才能有效估计。高维回归的核心问题因此不是“$p>n$ 能不能做”，而是：**模型类、真实参数结构和协方差谱如何共同决定风险与相变阈值？**

本单元结束后，你应能：

- 写出高维最小二乘、岭回归与最小范数插值解的偏差-方差分解，并计算各向同性高斯设计下的精确风险；
- 解释样本-维度比 $p/n$、插值阈值与双下降曲线的几何来源，区分 $p<n$、$p\approx n$ 与 $p\gg n$；
- 推导 Lasso 的基本不等式、受限特征值条件下的 $\ell_2$ 误差率，陈述压缩感知的 RIP/零空间条件与样本复杂度；
- 给出 $s$-稀疏参数类的 minimax 下界 $s\log(p/s)/n$ 的证明思路，并说明 Lasso 达到该速率；
- 解释良性过拟合、协方差谱条件与样本复杂度相变，识别其成立边界与常见夸大表述。

**与相邻单元的边界。** [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 讲确定性最小二乘、伪逆、PCA 的线性代数计算；本单元讲**随机设计下的统计风险、概率保证、稀疏恢复与相变**。随机矩阵的极限谱（MP/BBP）在 [随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布](unit:fnd.math.highdim.random-matrix) 中推导，本单元把它作为刻画岭回归/最小二乘风险的谱工具；[模型评估与统计推断](topic:fnd.ml.statistics) 负责评估协议、交叉验证、置信区间与检验，本单元不重复评估设计。深度学习中的双下降、良性过拟合、隐式偏置等更一般讨论归 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization) 与 [学习理论与泛化](topic:fnd.ml.learning)；本单元只在**线性/弱特征模型**中做可计算的精确分析，作为概念与数学原型。

## 先修与直觉

先修包括 [线性代数与矩阵分析](topic:fnd.math.linear) 中的最小二乘、伪逆与 SVD，[概率论与统计推断](topic:fnd.math.probability) 中的期望、方差、条件期望与高斯分布，以及 [高维集中不等式与矩阵尾界](unit:fnd.math.highdim.concentration) 中的次高斯尾界。推荐先读 [随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布](unit:fnd.math.highdim.random-matrix) 中的 MP 律与 spiked covariance 部分，因为岭回归/最小二乘的高维风险曲线与样本协方差的谱分布直接相关。

直觉上，最小二乘的方差来自对样本协方差 $(X^\top X)^{-1}$ 求逆：当 $p$ 接近 $n$ 时，$X^\top X$ 的最小特征值可能非常接近 $0$，逆矩阵的迹爆炸，方差以 $p/(n-p)$ 发散；过了 $p=n$ 的插值阈值，最小范数解把噪声分配到一个高维零空间中，如果 $p$ 远大于 $n$，每个噪声方向的方差被“摊薄”，测试风险反而回落。这一图像解释了双下降的“峰”：峰值来自矩阵接近奇异，而不是某个神秘的“模型复杂度爆炸”。

直觉的边界：① 双下降不是线性回归的必然定律，它取决于特征协方差、噪声结构、正则化与模型选择；在真实深度网络中，曲线形状受优化器、训练时间、数据分布影响；② 良性过拟合并不意味着“任意过参数化都能泛化”；若协方差各向同性且 $p$ 只是略大于 $n$，最小范数解的风险仍然发散；③ 稀疏恢复只在真实参数稀疏、设计满足受限特征值/不相关性时有效；稠密参数不会因为用了 Lasso 就变得可恢复。

## 符号、假设与严格定义

| 符号 | 含义 | 默认假设 |
| --- | --- | --- |
| $X\in\mathbb R^{n\times p}$ | 设计矩阵 | 行 $x_i^\top$ 独立同分布，均值 $0$，协方差 $\Sigma$ |
| $\beta^*\in\mathbb R^p$ | 真实参数 | 先验未知；稠密或 $s$-稀疏 |
| $y=X\beta^*+\varepsilon$ | 响应 | $\mathbb E\varepsilon=0$，$\operatorname{Cov}(\varepsilon)=\sigma^2I_n$（或次高斯） |
| $\hat\beta$ | 估计量 | 可测于 $(X,y)$ |
| $R_{\mathrm{est}}(\hat\beta)$ | 参数估计风险 | $\mathbb E\Vert \hat\beta-\beta^*\Vert _2^2$ |
| $R_{\mathrm{pred}}(\hat\beta)$ | 新样本预测风险 | 独立 $x\sim$ 行分布时 $\mathbb E[(x^\top(\hat\beta-\beta^*))^2]$ + 噪声项（若对比含噪 $y_{\mathrm{new}}$） |
| $c=p/n$ | 样本-维度比 | 高维渐近 $p,n\to\infty$，$c\in(0,\infty)$ |
| $s$ | 稀疏度 | $\Vert \beta^*\Vert _0\le s$ |
| $\lambda$ | 正则化参数 | 岭惩罚或 Lasso 惩罚强度 |

**定义（估计量）。** 在 $\operatorname{rank}(X)=p$（通常 $n\ge p$）时，最小二乘估计为

$$
\hat\beta_{\mathrm{OLS}}=(X^\top X)^{-1}X^\top y.
$$

对任意 $\lambda>0$，岭回归（Tikhonov）估计为

$$
\hat\beta_\lambda=(X^\top X+\lambda I_p)^{-1}X^\top y.
$$

当 $p>n$ 或 $X$ 列秩亏时，$\hat\beta_{\min}=\arg\min_{\beta:X\beta=y}\|\beta\|_2$ 称为**最小范数插值解**，其显式为 $\hat\beta_{\min}=X^\top(XX^\top)^{-1}y$（假设 $XX^\top$ 可逆，即 $X$ 行满秩）。可以验证，对任意 $\lambda>0$，当 $p>n$ 时 $\lim_{\lambda\downarrow0}\hat\beta_\lambda=\hat\beta_{\min}$：岭回归在 $\lambda\to0$ 时自动选择最小范数解。

Lasso 估计为

$$
\hat\beta_{\mathrm{Lasso}}=\arg\min_{\beta\in\mathbb R^p}\left\{\frac{1}{2n}\|y-X\beta\|_2^2+\lambda\|\beta\|_1\right\}.
$$

**定义（插值与良性过拟合）。** 若 $\|y-X\hat\beta\|_2=0$（在训练集上完全拟合），称估计量**插值**。若在 $p>n$、模型可完全拟合训练噪声的情况下，新样本预测风险仍收敛到与零模型/贝叶斯风险同阶的水平（而不是发散），称该现象为**良性过拟合**（benign overfitting）。定义中的“良性”是相对于最优可比预测器而言；在固定 $\beta^*$ 范数、各向同性设计中，$p\gg n$ 的最小范数解接近零预测器，因此“良性”不等于“学会了真实信号”，而是“过拟合噪声的额外代价可以忽略”。

**假设分层。** 本单元区分三类结果：（i）固定设计 $X$ 的条件偏差-方差恒等式——对任意固定 $X$ 精确成立；（ii）随机高斯/次高斯设计下的期望风险——需要行独立、协方差结构、$p,n$ 渐近假设；（iii）稀疏恢复的确定性/概率保证——需要 $\beta^*$ 稀疏、设计满足 RE/RIP、噪声水平已知或可估计。不要把（i）的恒等式当作（ii）的分布结论，也不要把（iii）的速率无条件用于稠密模型。

## 推导：偏差-方差、双下降、稀疏恢复与 minimax 界

### 1. 最小二乘与岭回归的偏差-方差分解

先在固定 $X$ 下推导。把 $y=X\beta^*+\varepsilon$ 代入岭回归：

$$
\hat\beta_\lambda=(X^\top X+\lambda I)^{-1}X^\top(X\beta^*+\varepsilon)
=\beta^*-\lambda(X^\top X+\lambda I)^{-1}\beta^*
+(X^\top X+\lambda I)^{-1}X^\top\varepsilon.
$$

因此偏差向量与协方差分别为

$$
\operatorname{bias}(\hat\beta_\lambda)
=-\lambda(X^\top X+\lambda I)^{-1}\beta^*,
\qquad
\operatorname{Cov}(\hat\beta_\lambda\mid X)
=\sigma^2(X^\top X+\lambda I)^{-1}X^\top X(X^\top X+\lambda I)^{-1}.
$$

取期望（对噪声）得条件估计风险：

$$
\mathbb E\left[\|\hat\beta_\lambda-\beta^*\|_2^2\mid X\right]
=\sigma^2\operatorname{tr}\!\left[(X^\top X+\lambda I)^{-1}X^\top X(X^\top X+\lambda I)^{-1}\right]
+\lambda^2\,\beta^{*\top}(X^\top X+\lambda I)^{-2}\beta^*.
$$

当 $\lambda=0$ 且 $X^\top X$ 可逆时，退化为 OLS：

$$
\hat\beta_{\mathrm{OLS}}-\beta^*=(X^\top X)^{-1}X^\top\varepsilon,
\qquad
\mathbb E\left[\|\hat\beta_{\mathrm{OLS}}-\beta^*\|_2^2\mid X\right]
=\sigma^2\operatorname{tr}\big((X^\top X)^{-1}\big).
$$

若新测试点 $x$ 与训练行同分布、$\mathbb E[xx^\top]=\Sigma=I$ 且与训练集独立（这里设计各向同性），则不含噪与含噪的预测风险分别为

$$
R_{\mathrm{pred}}^{\mathrm{signal}}(\hat\beta)
=\mathbb E\left[(x^\top(\hat\beta-\beta^*))^2\right]
=\mathbb E\|\hat\beta-\beta^*\|_2^2,
\qquad
R_{\mathrm{pred}}^{\mathrm{noisy}}(\hat\beta)=R_{\mathrm{pred}}^{\mathrm{signal}}+\sigma^2.
$$

若行 $x_i\stackrel{\text{iid}}{\sim}N(0,I_p)$（$X\in\mathbb R^{n\times p}$），则 $X^\top X\sim\operatorname{Wishart}_p(n,I_p)$。对 $p\le n-2$，Wishart 逆矩阵的期望为 $\mathbb E[(X^\top X)^{-1}]=I_p/(n-p-1)$，于是

$$
\mathbb E\|\hat\beta_{\mathrm{OLS}}-\beta^*\|_2^2
=\frac{\sigma^2 p}{n-p-1}
=\frac{\sigma^2 c}{1-c-1/n}\ \xrightarrow[n\to\infty]{}\ \frac{\sigma^2 c}{1-c},
\qquad c=\frac pn<1.
$$

$c\uparrow1$ 时分母 $n-p-1$ 趋于 $0$，方差发散；$p$ 接近 $n$ 时虽然训练残差可以很小，但测试误差会爆炸。这一公式也说明“$p<n$ 就安全”是错误直觉：当 $p/n$ 不小（例如 $0.8$），方差已经达到 $\sigma^2\cdot4$；只有 $c\ll1$ 时 OLS 才接近经典低维行为。当 $\Sigma\ne I$ 时，方差为 $\sigma^2\operatorname{tr}((X^\top X)^{-1})$ 的期望由 $\Sigma^{-1}$ 与样本谱的交互决定；若 $\Sigma$ 本身病态，风险更大。

岭回归的偏差-方差公式同时展示了正则化的作用：$\lambda$ 增大使偏差项 $\propto\lambda^2$ 上升，但缩小方差项；在 $p>n$ 时，$\lambda>0$ 是保证 $(X^\top X+\lambda I)$ 可逆和稳定求解所必需的。对固定 $X$ 且 $X^\top X=nI$（正交设计）的简单情形，设 $\beta^*\in\mathbb R^p$、$X^\top X=nI$，则

$$
\mathbb E\|\hat\beta_\lambda-\beta^*\|_2^2
=\frac{\lambda^2\|\beta^*\|_2^2+n\sigma^2 p}{(n+\lambda)^2}.
$$

这个式子可以直接手算（见后文例子），也清楚显示 $\lambda$ 的最优值取决于信号能量与噪声方差：在上述正交设计下，对 $\lambda$ 求导可得最优 $\lambda^*=\sigma^2p/\|\beta^*\|_2^2$（当 $\lambda\ge0$ 范围内）。

### 2. 最小范数插值、p 大于 n 与双下降

当 $p>n$ 且 $X$ 行满秩时，满足 $X\hat\beta=y$ 的解有无穷多个，最小范数解为

$$
\hat\beta_{\min}=X^\top(XX^\top)^{-1}y
=\underbrace{X^\top(XX^\top)^{-1}X\beta^*}_{P_X\beta^*}
+\underbrace{X^\top(XX^\top)^{-1}\varepsilon}_{v},
$$

其中 $P_X=X^\top(XX^\top)^{-1}X$ 是向 $\operatorname{row}(X)$ 的正交投影（秩 $n$）。于是偏差平方与方差分别为

$$
\|(I-P_X)\beta^*\|_2^2,\qquad
\mathbb E\|v\|_2^2
=\sigma^2\operatorname{tr}\big(X^\top(XX^\top)^{-2}X\big)
=\sigma^2\operatorname{tr}\big((XX^\top)^{-1}\big).
$$

若 $X$ 的行 $x_i\stackrel{\text{iid}}{\sim}N(0,I_p)$，则 $P_X$ 是 $\mathbb R^p$ 中的均匀随机 $n$ 维投影，$\mathbb E\|P_X\beta^*\|^2=(n/p)\|\beta^*\|^2$，因此

$$
\mathbb E\|(I-P_X)\beta^*\|_2^2
=\left(1-\frac np\right)\|\beta^*\|_2^2.
$$

对 $p\ge n+2$，$XX^\top\sim\operatorname{Wishart}_n(p,I_n)$，$\mathbb E[(XX^\top)^{-1}]=I_n/(p-n-1)$，从而

$$
\mathbb E\|\hat\beta_{\min}-\beta^*\|_2^2
=\left(1-\frac np\right)\|\beta^*\|_2^2
+\frac{\sigma^2 n}{p-n-1}.
$$

用 $c=p/n>1$ 表示：

$$
\mathbb E\|\hat\beta_{\min}-\beta^*\|_2^2
=\left(1-\frac1c\right)r^2+\frac{\sigma^2}{c-1}+\text{有限样本修正},
\qquad r=\|\beta^*\|_2.
$$

这个公式包含了双下降的全部核心几何：

- $c\downarrow1$（$p$ 从上方接近 $n$）：方差项 $\sigma^2/(c-1)$ 发散，插值阈值处出现尖峰；
- $c\to\infty$：方差项 $\to0$，偏差项 $\to r^2$；估计风险趋于 $r^2$，若加上噪声则为 $r^2+\sigma^2$，即与“零预测器”相同的风险——此时最小范数解把噪声摊薄到高维零空间，所以过拟合噪声的额外代价消失（良性过拟合），但它也没有足够样本学会稠密信号；
- 对固定 $r>\sigma$，风险在 $p$ 略大于 $n$ 后先下降，可能在 $c=r/(r-\sigma)$ 附近达到最小值，随后上升并趋于 $r^2$（若无噪声基准）——因此“第二次下降”后的行为依赖信号能量约定：经典双下降常把 $\beta^*$ 的范数与模型参数化缩放一起考虑，使风险可以继续降到零；本单元采用固定 $r$ 的约定，故需要区分“相对零模型的良性”和“绝对学会了信号”。这一点在引用实验曲线时必须核对参数化与范数缩放。

**插值阈值处的矩阵几何。** 在 $p\approx n$ 时，$XX^\top$ 是 $n\times n$ 随机矩阵，最小特征值约为 $p(1-\sqrt{n/p})^2=(\sqrt p-\sqrt n)^2$ 量级（对 $X$ 条目方差 $1$ 的 Wishart，若 $p>n$ 对应 Wishart 参数 $n$；Wishart 最小特征值的倒数期望由 $p-n-1$ 控制），当 $p-n$ 小的时候最小特征值接近零，逆矩阵迹发散；同时 $P_X$ 的偏差 $r^2(1-n/p)$ 很小，模型近似插值训练数据。**峰不是“参数量刚好等于样本量”这一整数点的魔法，而是随机矩阵在最小奇异值趋于零时的逆矩阵放大效应。** 过参数化区域的“第二次下降”则来自 $p\gg n$ 时零空间维数大、噪声方向多，单个测试方向上的噪声投影被平均掉。

**随机特征与弱特征模型。** [Belkin, Hsu & Xu (2019)](source:belkin-2019-double-descent-weak) 研究了两个弱特征模型：其一是带 $N$ 个随机特征的线性回归（特征映射固定、只训练最后一层线性权重），其二是高维线性回归。当特征数 $N$ 与样本数 $n$ 同阶并穿过 $N\approx n$ 的插值阈值时，测试风险出现峰值，之后随 $N$ 增大再次下降。其机制与上面的 $p>n$ 最小范数公式一致：在 $N\approx n$ 处设计矩阵接近奇异，最小范数解或伪逆放大噪声；$N\gg n$ 时噪声被分散。注意该文为 2019 年 arXiv 版本，属于双下降研究的早期经典模型，不是对所有非线性网络的定理。

**岭回归在高维的 MP 极限。** 为把第 1 节的固定设计公式与 [随机矩阵单元](unit:fnd.math.highdim.random-matrix) 连接，设 $X$ 行独立 $N(0,I_p)$、$p/n\to c$，令 $S=X^\top X/n$（其经验谱收敛到 MP 律），$\alpha=\lambda/n$。当 $p,n\to\infty$ 且 $\beta^*$ 为随机/各向同性方向、$r=\|\beta^*\|_2$ 时，令

$$
m(\alpha)=\int\frac{1}{x+\alpha}\,d\mu_{MP,c}(x)
$$

（$m(\alpha)$ 与随机矩阵单元的 Stieltjes 变换在 $z=-\alpha$ 处对应）。则岭回归的渐近估计风险为

$$
R(\lambda)
=\alpha^2 r^2\big(-m'(\alpha)\big)
+\sigma^2 c\big[m(\alpha)+\alpha m'(\alpha)\big],
$$

其中 $m'(\alpha)<0$，且 $m(\alpha)$ 满足 $-\alpha c m^2+(c-1-\alpha)m+1=0$（把随机矩阵单元的方程代入 $z=-\alpha$ 并整理）。当 $\alpha\downarrow0$ 时，$m(0)$ 对 $c<1$ 为 $1/(1-c)$，方差项 $\to\sigma^2 c/(1-c)$，与 OLS 公式一致；当 $c>1$、$\alpha\downarrow0$ 时 $m(\alpha)\sim(1-1/c)/\alpha$ 型项接管，对应最小范数解与 $0$ 处原子。这个公式把随机矩阵谱与回归风险连接起来，也说明为什么固定 $c$ 的渐近风险曲线是确定性的：有限维中的随机波动在 $p,n\to\infty$ 时被 MP 律平均。

### 3. Lasso、受限特征值与压缩感知

**Lasso 基本不等式。** 令 $h=\hat\beta_{\mathrm{Lasso}}-\beta^*$，$S=\operatorname{supp}(\beta^*)$、$|S|=s$。由 $\hat\beta$ 的最优性，

$$
\frac{1}{2n}\|X\hat\beta-y\|_2^2+\lambda\|\hat\beta\|_1
\le \frac{1}{2n}\|X\beta^*-y\|_2^2+\lambda\|\beta^*\|_1.
$$

代入 $y=X\beta^*+\varepsilon$，记 $Z=\frac1nX^\top\varepsilon$，展开并整理得

$$
\frac{1}{2n}\|Xh\|_2^2
\le \langle Z,h\rangle+\lambda\big(\|\beta^*\|_1-\|\hat\beta\|_1\big).
$$

若 $\lambda\ge2\|Z\|_\infty$，则 $|\langle Z,h\rangle|\le\|Z\|_\infty\|h\|_1\le\frac\lambda2\|h\|_1$，再分解 $\|h\|_1=\|h_S\|_1+\|h_{S^c}\|_1$：

$$
\frac{1}{2n}\|Xh\|_2^2+\frac\lambda2\|h_{S^c}\|_1
\le \frac{3\lambda}{2}\|h_S\|_1.
$$

这个不等式立即推出两条重要信息。第一，$h$ 落在**圆锥** $\mathcal C_3(S)=\{h:\|h_{S^c}\|_1\le3\|h_S\|_1\}$ 中（否则左端非负而右端小于左端的 $\lambda$ 项，产生矛盾）。第二，若 $X$ 在圆锥上满足**受限特征值（restricted eigenvalue）**条件

$$
\min_{h\in\mathcal C_3(S),\,h\ne0}\frac{\|Xh\|_2^2}{n\|h\|_2^2}\ge\kappa^2(s)>0,
$$

则

$$
\frac{\kappa^2(s)}{2}\|h\|_2^2\le\frac{3\lambda}{2}\|h_S\|_1
\le\frac{3\lambda\sqrt s}{2}\|h\|_2,
$$

从而

$$
\|\hat\beta_{\mathrm{Lasso}}-\beta^*\|_2
\le\frac{3\lambda\sqrt s}{\kappa^2(s)}.
$$

现在控制 $\lambda$：若 $X$ 的行独立、零均值、协方差 $\Sigma$（为简化取 $\Sigma=I$）、次高斯，且 $\varepsilon_i$ 独立次高斯方差 $\sigma^2$，则 $Z_j=\frac1n\sum_i X_{ij}\varepsilon_i$ 是独立次高斯和，满足 $\mathbb P(\|Z\|_\infty\ge t)\lesssim p\exp(-cnt^2/\sigma^2)$。取 $t\asymp\sigma\sqrt{\log p/n}$，则 $\lambda\asymp\sigma\sqrt{\log p/n}$ 时 $\lambda\ge2\|Z\|_\infty$ 以高概率成立，于是

$$
\|\hat\beta_{\mathrm{Lasso}}-\beta^*\|_2^2
\lesssim \frac{\sigma^2 s\log p}{n\,\kappa^4(s)}.
$$

若 $\kappa(s)$ 为常数，则 $\ell_2$ 误差率为 $O(\sigma\sqrt{s\log p/n})$，平方误差 $O(\sigma^2 s\log p/n)$。当 $s\ll p$ 时，$\log p$ 可写成 $\log(p/s)$ 加常数（因为 $\log p=\log(p/s)+\log s$；在标准定理中常用 $\log(p/s)$ 精化尾部或直接得到 $\log p$ 上界），最小化上界时 $\lambda$ 常取 $\sigma\sqrt{\log p/n}$；若噪声方差未知，可用交叉验证或归一化估计。$\Sigma\ne I$ 时，$X$ 的列相关会影响 $\kappa(s)$ 与 $\|Z\|_\infty$ 的尾部，受限特征值条件可能失效。

**Lasso 的偏差与支撑恢复。** $\ell_1$ 惩罚会把系数向零收缩，因此 Lasso 对强信号有 $O(\lambda)$ 偏差；若要精确恢复支撑 $\operatorname{supp}(\hat\beta)=\operatorname{supp}(\beta^*)$，除 RE 外还常需**不相关性/不可表示条件**与**最小信号强度** $|\beta_j^*|\gtrsim\sigma\sqrt{\log p/n}$。弱信号会被阈值化掉；高相关列会导致支撑选择错误。若只关心预测或 $\ell_2$ 误差，RE 条件通常足够（不同文献的 RE 定义与常数略有差异；本单元采用圆锥上全 $\ell_2$ 范数的版本）。实际中常用 debiased Lasso、自适应 Lasso 或 relaxed Lasso 减少偏差与改进行支持恢复。

**压缩感知与 RIP。** 无噪声压缩感知考虑 $y=X\beta^*$ 且 $\beta^*$ 为 $s$-稀疏，求解基追踪 $\min\{\|\beta\|_1:X\beta=y\}$。若 $X$ 满足 $2s$ 阶**受限等距性质（RIP）**：

$$
(1-\delta_{2s})\|v\|_2^2
\le \frac1n\|Xv\|_2^2
\le(1+\delta_{2s})\|v\|_2^2,
\qquad \forall v:\|v\|_0\le2s,
$$

且 $\delta_{2s}<\sqrt2-1$（经典充分阈值，不同证明常数略有差异），则基追踪精确恢复 $s$-稀疏信号；有噪声时，$\ell_1$ 正则化/约束恢复给出 $\bar\beta$ 满足 $\|\bar\beta-\beta^*\|_2\lesssim\sigma\sqrt{s\log p/n}$ 型稳定性。随机高斯矩阵 $X_{ij}\stackrel{\text{iid}}{\sim}N(0,1)$（按 $X/\sqrt n$ 归一化以匹配上式）以高概率满足 $2s$ 阶 RIP，只要

$$
n\gtrsim \frac{s\log(p/s)}{\delta_{2s}^2}
$$

（固定 $\delta$ 时 $n=O(s\log(p/s))$；常数依赖失败概率与具体 RIP 定理）。更一般地，次高斯矩阵、部分随机傅里叶矩阵等也可满足相应 RIP；但实际结构化测量矩阵（如欠采样 MRI、压缩成像）需要验证其相干性或使用专门的恢复定理。

**为什么 $\ell_1$ 能恢复稀疏？** 零空间条件给出几何解释：$X$ 在 $s$-稀疏向量附近保持 $\ell_2$ 距离（RIP），而 $\ell_1$ 球在稀疏方向上“尖锐”，使得通过 $y$ 的仿射空间与 $\ell_1$ 球相切的唯一点是真实稀疏解；若真实解不稀疏或测量不足，其他稀疏解或密集解会产生更小的 $\ell_1$ 范数，恢复失败。压缩感知的测量数下界见下一节：$n$ 不可能显著小于 $s\log(p/s)$。

### 4. Minimax 下界与样本复杂度相变

**定理（稀疏线性回归 minimax 下界，概念形式）。** 考虑 $y=X\beta^*+\varepsilon$，$\varepsilon\sim N(0,\sigma^2I_n)$，$X$ 行 iid $N(0,I_p)$（或满足适当正则性），参数类

$$
\mathcal B_s=\{\beta\in\mathbb R^p:\|\beta\|_0\le s,\ \|\beta\|_2\le R\}.
$$

则存在常数 $c,C>0$，使得对充分大的 $p,n$ 与 $s\le p/2$，

$$
\inf_{\hat\beta}\sup_{\beta^*\in\mathcal B_s}
\mathbb E\|\hat\beta-\beta^*\|_2^2
\ge c\,\sigma^2\,\frac{s\log(p/s)}{n}
\wedge R^2,
$$

而 Lasso 在高概率/期望意义下达到 $C\sigma^2 s\log(p/s)/n$（忽略 $\kappa$ 常数与对数修正）；因此稀疏线性回归的 minimax 速率（在 $\ell_2$ 误差上）为 $\Theta(s\log(p/s)/n)$。对应的预测风险速率同为 $\Theta(s\log(p/s)/n)$（设计各向同性时与参数 $\ell_2$ 风险同阶）。

*证明思路（Fano/Assouad 型打包）。* 在 $\mathcal B_s$ 中构造 $M$ 个两两 $\ell_2$ 距离至少为某个 $\delta$ 的 $s$-稀疏码字。选择支撑：$\binom{p}{s}$ 种，利用 $\binom{p}{s}\ge(p/s)^s$ 得 $\log M\gtrsim s\log(p/s)$；在每个支撑上取振幅为 $a$ 的符号码字，码字间距离 $a\sqrt s$。对高斯噪声，两个均值相差 $\Delta$ 的分布之间的 KL 散度为 $\|\Delta\|_2^2/(2\sigma^2)$（每样本），$n$ 个样本后为 $n\|\Delta\|_2^2/(2\sigma^2)$。若码字间最小距离取 $\delta=a\sqrt s$，Fano 不等式要求 $nI\lesssim\log M$，即 $n\delta^2/\sigma^2\lesssim\log M\lesssim s\log(p/s)$，于是

$$
\delta^2\asymp\frac{\sigma^2 s\log(p/s)}{n}.
$$

任何估计器都至少以常数概率把某些码字混淆，故 minimax 风险至少为 $c\delta^2$；截断到 $R^2$ 得到 $\wedge R^2$。严格证明还需处理混合假设、选择符号/连续振幅与覆盖数，但核心的“信息量 $\log M$ / 样本数 $n$”与上面的计数一致。这个推导也解释了速率中的每一项：$s$ 来自每个稀疏码字的自由度，$\log(p/s)$ 来自支撑选择（组合复杂度），$1/n$ 来自高斯噪声平均。若 $p$ 固定而 $s=p$（稠密），则 $\log(p/s)=\log2=O(1)$，公式给出 $O(p/n)$，与低维 OLS 的 $p/n$ 风险一致；但注意此时“$s$-稀疏”已没有稀疏性，真实需要的样本量是 $n\gtrsim p$ 才能让风险小于常数。

**相变视角。** 把样本复杂度 $n$ 与稀疏度、维度的组合 $s\log(p/s)$ 比较，可以得到几个阈值：

| 区域 | 条件 | 典型现象 | 适用工具 |
| --- | --- | --- | --- |
| 低维稠密 | $p\ll n$ | OLS 风险 $\sigma^2p/(n-p)$ 稳定；岭回归只作轻微正则 | 经典最小二乘/偏差-方差 |
| 高维稠密、$c<1$ | $p/n=c\in(0,1)$ | MP 谱展宽，OLS 方差 $\sigma^2c/(1-c)$；近 $c=1$ 发散 | MP 律、岭回归风险 |
| 插值阈值 | $p\approx n$ | 最小二乘/最小范数解接近奇异；双下降峰值；训练残差小、测试风险大 | 随机矩阵最小奇异值分析 |
| 过参数化稠密 | $p\gg n$ | 最小范数解插值；风险趋于零预测器水平；噪声被摊薄（严格意义“良性”依赖范数/协方差） | 最小范数解、随机投影 |
| 稀疏可恢复 | $n\gtrsim s\log(p/s)$ | Lasso/压缩感知高概率恢复；速率 $\sigma^2 s\log(p/s)/n$ | RE/RIP、minimax 下界 |
| 稀疏但测量不足 | $n\ll s\log(p/s)$ | 信息论不可区分；任何估计器都有不可忽略风险 | Fano 下界、相变阈值 |
| 结构化良性过拟合 | 协方差谱衰减/有效秩条件满足 | 信号方向可学、噪声在低方差体中被无害拟合 | spiked covariance/自由概率、良性过拟合理论 |

### 5. 良性过拟合、协方差谱与几何条件

前面对各向同性情形已经给出了一个精确的“良性”例子：$p\gg n$ 时最小范数插值的噪声方差 $\sigma^2 n/(p-n-1)\to0$，而偏差停留在零预测器水平 $r^2$，因此相对于任何依赖 $x$ 的预测器而言，它并没有比“忽略特征”差；如果真实信号集中在少数方向，则可以进一步学习这些方向。但当总体协方差 $\Sigma\ne I$ 时，情况由**协方差谱与样本-维度比**共同决定。

设 $X$ 行 iid $N(0,\Sigma)$，$\Sigma$ 的特征值为 $\lambda_1\ge\lambda_2\ge\cdots\ge\lambda_p\ge0$。最小范数插值解可写成对样本协方差特征基的谱收缩；直观上，特征值较大的方向信噪比高、样本方差小，可以被学习；特征值很小的方向主要承载噪声，但最小范数解会把噪声分配到这些方向上，而测试样本在这些方向上的方差也小，所以对测试预测影响有限。线性高斯模型中，良性过拟合的典型充分条件（不同论文形式略有差异，以下为几何直觉的概括）是：存在截断位置 $k$，使信号主要集中在头部 $k$ 个特征方向、尾部信号可忽略，且 $k/n\to0$，尾部有效秩满足

$$
r_k(\Sigma)=\frac{\sum_{i>k}\lambda_i}{\lambda_{k+1}},\qquad
R_k(\Sigma)=\frac{(\sum_{i>k}\lambda_i)^2}{\sum_{i>k}\lambda_i^2},\qquad
\frac{r_k(\Sigma)}{n}\to\infty,\qquad
\frac{R_k(\Sigma)}{n}\to\infty.
$$

其中 $\lambda_i$ 按降序排列，$R_k$ 是尾部谱的有效秩（$r_k$ 与 $R_k$ 的关系满足 $r_k\le R_k\le r_k^2$）。这里 $r_k$ 与 $R_k$ 远大于样本量 $n$，要求尾部方差分散到大量低方差方向、单个尾部方向不主导，从而把最小范数插值的噪声项 $\sigma^2(k/n+n/R_k)$ 压小（经典高维线性回归分析中，$k/n$ 与 $n/R_k$ 正是风险上界的两个核心项）。若协方差各向同性（$\lambda_i\equiv1$），$r_k=R_k\approx p-k$，只要 $p/n\to\infty$ 就满足噪声被摊薄的条件；但信号偏差仍趋于 $r^2$，于是退化为上面各向同性公式（$p\gg n$ 时噪声项小但信号偏差大）。若尾部有效秩不足（$R_k/n$ 不趋于无穷）或尾部信号不可忽略，则良性过拟合可能失效，方差仍可发散。

**一般范数与分布的推广。** [Barzilai & Shamir (2026)](source:benign-overfit-general-2026)（2026 年 arXiv 预印本）研究一般范数与分布下的良性过拟合，试图把上述基于高斯/平方损失的谱条件推广到更一般的损失/正则几何。该类工作说明良性过拟合不是 $\ell_2$/高斯模型的偶然现象，但其定理条件与常数仍依赖范数、数据分布与噪声假设；不能据此断言任意深度网络都良性过拟合。对本单元而言，核心几何信息是：**噪声是否“良性”取决于它在测试分布下能造成多大预测方差；高维协方差的小特征值方向提供了大量低测试方差的噪声容纳空间，而信号方向的信噪比与尾部谱的有效秩决定了能否在容纳噪声的同时学习信号。**

## 算法、机制与复杂度

下面的流程用于在高维回归中选择估计方法并诊断双下降/稀疏恢复可行性。输入是 $n,p$、稀疏度先验、噪声水平估计与计算预算；输出是方法选择、正则化参数与风险/相变诊断。

```text
输入: X (n×p), y, 稀疏度假设 s 或稠密先验, 噪声方差估计 σ², 候选正则化 λ
1. 计算样本-维度比 c = p/n，检查 X 的秩与奇异值/条件数
2. 若 p < n - 2 且无稀疏先验:
       计算 OLS: β_OLS = (X^T X)^(-1) X^T y
       估计方差风险 σ² p/(n-p-1); 若 c 接近 1 或条件数很大,
       改用岭回归: β_λ = (X^T X + λI)^(-1) X^T y
3. 若 p > n 且参数稠密:
       计算最小范数插值解 β_min = X^T (X X^T)^(-1) y
       检查 p/n 与协方差谱: p/n 接近 1 时风险高; p/n 大时注意信号偏差
       用岭回归或主成分回归做谱收缩, 用验证集选 λ
4. 若参数 s-稀疏 (s ≪ p):
       取 λ ~ σ sqrt(log p / n)
       用 proximal gradient / coordinate descent 解 Lasso:
          β ← β - η X^T (Xβ-y)/n
          β ← soft_threshold(β, ηλ)
       检查支撑大小、验证误差与受限特征值/相关性诊断
       若需要精确支撑且信号弱, 考虑 debiased/adaptive Lasso
5. 若想在 p>n 下做预测:
       用训练/验证/测试划分或交叉验证检查双下降峰是否在 c≈1 附近
       比较岭、最小范数、稀疏惩罚与零预测器的验证风险
6. 若 p≫n 且无稀疏/低秩/谱结构:
       报告"无结构不可学习"风险, 不要仅凭插值训练误差宣称泛化
输出: 估计器、正则化参数、风险估计与失效风险诊断
```

复杂度上，OLS/岭回归的常规求解为 $O(np^2+p^3)$（形成 $X^\top X$ 并做 Cholesky/特征分解；$p>n$ 时改用 $XX^\top$ 的 $n\times n$ 系统，复杂度 $O(n^2p+n^3)$）；最小范数解用 $X^\top(XX^\top)^{-1}y$，复杂度 $O(n^2p)$ 量级。Lasso 的坐标下降每轮约 $O(np)$（或利用稀疏结构 $O(\mathrm{nnz}(X))$），通常需要 $O(1/\varepsilon)$ 轮达到 $\varepsilon$ 精度；近端梯度每次迭代 $O(np)$，步长 $\eta\le1/L$（$L=\|X\|_2^2/n$），收敛率为 $O(1/k)$（强凸/受限强凸时可更快）。存储上，$n,p$ 都很大时要避免显式构造 $X^\top X$，可用矩阵-向量乘与迭代法；数值上，$X^\top X$ 的条件数是 $X$ 的平方，病态时应使用 QR/SVD 而非正规方程。**失效条件：** 当 $p$ 极大且 $X$ 稠密、内存不足时，精确 Lasso/OLS 不可行，需要随机化/素描或分布式优化；当稀疏度 $s$ 未知且真实参数稠密时，Lasso 会引入大偏差；当 $n<p$ 且需要解误差而非仅预测时，最小范数解的 $\ell_2$ 误差可能不收敛（各向同性下偏差 $r^2(1-n/p)\to r^2$）。

## 手算示例：岭回归、双下降曲线与 Lasso 软阈值

**例 1（正交设计下的岭回归）。** 取 $n=4,p=2$，设计满足 $X^\top X=4I_2$，真实参数 $\beta^*=(1,-1)^\top$，噪声方差 $\sigma^2=4$（即 $\sigma=2$）。设 $\lambda=1$。

- OLS（$\lambda=0$）：偏差 $0$；协方差 $\sigma^2(X^\top X)^{-1}=4\cdot\frac14I=I$，迹为 $2$，所以估计风险 $=2$。
- 岭回归：$X^\top X+\lambda I=5I$，$(X^\top X+\lambda I)^{-1}=\frac15I$。偏差向量为
  $$
  -\lambda(X^\top X+\lambda I)^{-1}\beta^*
  =-\frac15(1,-1)^\top=(-0.2,0.2)^\top,
  $$
  偏差平方和 $=0.04+0.04=0.08$。协方差矩阵为
  $$
  \sigma^2(X^\top X+\lambda I)^{-1}X^\top X(X^\top X+\lambda I)^{-1}
  =4\cdot\frac15\cdot4\cdot\frac15\,I
  =\frac{16}{25}I=0.64I,
  $$
  迹为 $1.28$。总估计风险 $=0.08+1.28=1.36<2$：在这个小例中，$\lambda=1$ 用少量偏差显著降低了方差，风险优于 OLS。按正交设计公式 $\lambda^*=\sigma^2p/\|\beta^*\|^2=4\times2/2=4$，在 $\lambda=4$ 时风险为
  $$
  \frac{4^2\times2+4\times4\times2}{(4+4)^2}
  =\frac{32+32}{64}=1,
  $$
  确实比 $\lambda=1$ 更低；这说明最优 $\lambda$ 依赖噪声与信号能量，实际中需通过验证集估计，而不是凭直觉固定。

**例 2（各向同性高斯设计下的双下降）。** 取 $n=100$、$\sigma=1$、$\|\beta^*\|_2=r=1$。对 $p<n$，用
$$
R_{\mathrm{est}}(p)=\frac{\sigma^2 p}{n-p-1};
$$
对 $p>n$，用
$$
R_{\mathrm{est}}(p)=\left(1-\frac np\right)r^2+\frac{\sigma^2 n}{p-n-1}.
$$
（含噪测试风险还要加 $\sigma^2=1$；下表只列估计风险。）逐步代入：

| $p$ | 区域 | 偏差平方 | 方差 | 估计风险 $R_{\mathrm{est}}$ | 含噪测试风险 |
| ---: | --- | ---: | ---: | ---: | ---: |
| 50 | $p<n$ | $0$（OLS 无偏） | $50/49\approx1.0204$ | $1.0204$ | $2.0204$ |
| 80 | $p<n$ | $0$ | $80/19\approx4.2105$ | $4.2105$ | $5.2105$ |
| 95 | $p<n$ | $0$ | $95/4=23.75$ | $23.75$ | $24.75$ |
| 105 | $p>n$ | $1-100/105=0.0476$ | $100/(105-100-1)=25$ | $25.0476$ | $26.0476$ |
| 120 | $p>n$ | $1/6\approx0.1667$ | $100/19\approx5.2632$ | $5.4298$ | $6.4298$ |
| 200 | $p>n$ | $0.5$ | $100/99\approx1.0101$ | $1.5101$ | $2.5101$ |
| 1000 | $p>n$ | $0.9$ | $100/899\approx0.1112$ | $1.0112$ | $2.0112$ |

表格清楚地展示了插值阈值附近的风险尖峰：表中两个公式的分母分别在 $p\to n-1$（OLS）与 $p\to n+1$（最小范数）时归零，$p=n-1,n,n+1$ 处有限样本期望风险发散；随后在 $p>n$ 区域风险迅速下降并趋于 $r^2+\sigma^2=2$（含噪风险），这个极限正是“零预测器”的风险。若取 $r=2$，则 $p=200$ 时估计风险为
$$
\left(1-\frac{100}{200}\right)4+\frac{100}{99}
=2+1.0101=3.0101,
$$
而 $p=1000$ 时为 $0.9\times4+0.1112=3.7112$，极限为 $r^2=4$；风险在 $p=200$ 附近达到低点后缓慢上升，呈现“下降—峰—下降—回升到无信息平台”的形态。注意这里的“回升”不是模型变差，而是因为固定信号范数在 $p\to\infty$ 时每维信号能量趋于零，任何有限样本都无法学到信号；若信号按不同方式缩放（例如总范数随 $p$ 增长），曲线的绝对高度会不同，但插值峰仍由 $p\approx n$ 控制。

**例 3（Lasso 的正交设计软阈值）。** 若 $X^\top X/n=I_p$，则 Lasso 的解逐坐标解耦。对第 $j$ 个坐标，令 $z_j=\frac1nX_j^\top y$，最小化 $\frac12(\beta_j-z_j)^2+\lambda|\beta_j|$ 得软阈值

$$
\hat\beta_j=S_\lambda(z_j)=\operatorname{sign}(z_j)\max(|z_j|-\lambda,0).
$$

取 $\lambda=0.2$、$z=(1.40,-0.30,0.10)$：
$$
\hat\beta=(1.40-0.2,\,-(0.30-0.2),\,0)=(1.20,\,-0.10,\,0).
$$
第三个坐标 $0.10<0.2$ 被压为 $0$，体现稀疏性；第二个坐标保留但向零收缩，体现 Lasso 偏差。若真实参数是 $(1.2,-0.1,0)$ 且噪声很小，支撑被正确恢复；若真实第三个系数是 $0.1$（信号弱于噪声水平），Lasso 将其误删，说明支撑恢复需要最小信号条件。

**例 4（压缩感知样本量规模）。** 取 $p=10^6$、$s=10$。则
$$
s\log\frac{p}{s}=10\log(10^5)\approx10\times11.513=115.13
$$
（自然对数）。信息论下界与高斯 RIP 样本复杂度都表明 $n$ 至少需要 $\Theta(s\log(p/s))$ 量级，即约数百到数千次测量（带常数与失败概率因子），远小于 $p=10^6$；而若没有稀疏假设、需要估计稠密 $\beta^*$，则 $n$ 至少要 $\gtrsim p$ 量级，两者是根本不同的统计问题。若误把 $s=10$ 的稀疏算法用于 $s\approx p/2$ 的稠密数据，样本量 $n\sim100$ 时无法恢复，误差接近信号能量。

## 变体、比较与权衡

下表比较高维回归中的主要估计器。

| 方法 | 目标/正则 | 偏差 | 方差 | 适用 $p,n$ 区域 | 核心假设/注意点 |
| --- | --- | --- | --- | --- | --- |
| OLS | $\min\Vert y-X\beta\Vert ^2$ | 无偏（线性模型） | $\sigma^2p/(n-p-1)$ 型，$p\to n$ 发散 | $p<n$ 且 $p/n$ 较小 | 满列秩；病态时用 QR/SVD；$c$ 大时风险高 |
| 岭回归 | $\ell_2$ 惩罚 $\lambda\Vert \beta\Vert ^2$ | 有偏，随 $\lambda$ 增大 | 被压低；$p>n$ 时可逆 | 所有区域，尤其 $p\approx n$ 或相关特征 | $\lambda$ 需验证/理论选择；偏差在强信号时明显 |
| 最小范数插值 | $\min\Vert \beta\Vert _2$ s.t. $X\beta=y$ | 偏差 $r^2(1-n/p)$ | $p\approx n$ 发散；$p\gg n$ 下降 | $p>n$ 稠密参数/双下降研究 | 只控制 $\ell_2$ 最小，不保证信号方向；$p$ 刚好大于 $n$ 很危险 |
| Lasso | $\ell_1$ 惩罚 $\lambda\Vert \beta\Vert _1$ | 收缩偏差；弱信号被删 | 稀疏时方差低 | $s\ll p$，$n\gtrsim s\log(p/s)$ | 需要 RE/RIP/不相关性；高相关与弱信号会失败 |
| 弹性网/自适应 Lasso | $\ell_1+\ell_2$ 或加权 $\ell_1$ | 可减少偏差/分组选择 | 介于两者 | 高相关组特征、需要稳定解 | 额外超参数；理论条件依变体而定 |
| 主成分回归/谱收缩 | 截断/收缩样本谱 | 丢弃小奇异方向产生偏差 | 抑制噪声方向方差 | 协方差有效秩低、谱衰减快 | 需选截断秩；小奇异方向可能有微弱信号 |

下表给出样本-维度比与结构假设下的相变判断：

| 条件/区域 | 风险或可恢复性 | 关键阈值 | 失败模式 |
| --- | --- | --- | --- |
| $p<n$，$c$ 小 | OLS 风险 $\approx\sigma^2p/(n-p)$ | $p/n\to1$ 发散 | 近共线、高 $c$、重尾噪声 |
| $p\approx n$ | 最小二乘/最小范数风险尖峰 | $p-n=O(1)$ | 最小奇异值接近 $0$；训练误差小但测试发散 |
| $p\gg n$，稠密 | 最小范数风险 $r^2(1-n/p)+\sigma^2n/(p-n-1)$ | $p/n\to\infty$ 趋于零模型 | 信号未学到；不适用于需要 $\ell_2$ 系数恢复的任务 |
| $s$-稀疏，$n\gtrsim s\log(p/s)$ | Lasso 误差 $O(\sigma\sqrt{s\log p/n})$ | $n\approx C s\log(p/s)$ | 设计相关性破坏 RE；弱信号支撑错选 |
| $s$-稀疏，$n\ll s\log(p/s)$ | 任何估计器有常数风险 | 信息论相变 | Fano 下界；不可区分 |
| 协方差谱衰减/有效秩大 | 可良性过拟合并学习大特征方向 | $r_k\to\infty$，$r_k/n,R_k/n\to0$ | 各向同性尾部、噪声与信号对齐、重尾 |
| 随机特征数 $D\approx n$ | 可能出现双下降峰 | $D/n\approx1$ | 随机特征协方差/正则化选择不当；特征尺度未校准 |

**为什么选择 A 而不是 B。** 如果 $p$ 接近或超过 $n$ 且参数稠密，岭回归/谱收缩通常比 OLS 更稳定，但需要验证集选 $\lambda$；如果你需要稀疏解释且相信真实稀疏度小，Lasso 在 RE/RIP 条件满足时可以用 $n\ll p$ 恢复，否则岭回归/主成分回归更稳妥；如果目标是预测且数据确实高维稠密，最小范数插值在 $p\gg n$ 时的“良性”表现值得考虑，但在 $p$ 略大于 $n$ 或协方差/噪声结构不好时会严重过拟合，必须用验证集诊断；若评估需要置信区间/假设检验，应使用 [模型评估与统计推断](topic:fnd.ml.statistics) 中的工具（如 debiased Lasso、Bootstrap），而不是直接对 Lasso 系数做朴素 t 检验。

## 成立条件、反例与常见误区

1. **误区：“$p<n$ 时 OLS 一定可靠。”** 由 $\sigma^2p/(n-p-1)$，当 $p/n$ 从 $0.1$ 增到 $0.9$ 时方差从约 $0.11\sigma^2$ 增到约 $9\sigma^2$（$p=90,n=100$ 时 $90/9=10$）。此外 $X$ 条件数可能远大于 $1$，实际方差与数值误差都更大。OLS 的经典 $p/n\to0$ 假设必须核验，不能只看 $p<n$ 这一符号条件。
2. **误区：“$p>n$ 一定过拟合，无法泛化。”** 各向同性高斯设计的精确公式显示 $p\gg n$ 时最小范数解的估计风险趋于 $r^2$（加噪为 $r^2+\sigma^2$），不比零预测器差；在适当协方差谱下可以学习信号方向，出现双下降与良性过拟合。但 $p$ 略大于 $n$ 时方差 $\sigma^2 n/(p-n-1)$ 发散，所以“$p>n$”本身不是充分条件；$p/n$、谱与噪声结构决定结果。
3. **误区：“双下降推翻了偏差-方差分解。”** 偏差-方差分解对平方损失仍然精确成立（条件于 $X$ 或取期望）；双下降只是说明方差随模型复杂度（$p$ 或特征数 $D$）不是单调增加：在插值阈值附近最小奇异值趋零导致方差爆炸，过参数化区域零空间大、噪声被摊薄导致方差下降。它不意味着“方差不重要”或“越复杂越好”；在 $p=n$ 处风险仍然很高。
4. **误区：“只要有稀疏性，Lasso 在任意设计下都能恢复。”** Lasso 需要受限特征值/零空间条件；若两列高度相关或完全共线，$Xh$ 在这些方向能量很小，RE 常数 $\kappa(s)$ 趋于零，误差界失效（实际中可能选错特征或预测不稳定）。此外弱信号 $|\beta_j^*|\lesssim\sigma\sqrt{\log p/n}$ 会被软阈值删掉，支撑恢复需要最小信号强度。若 $n\ll s\log(p/s)$，任何估计器（包括 Lasso）都无法可靠恢复，这是 minimax 下界。
5. **误区：“压缩感知下界说明高斯矩阵是唯一或总是最优的测量矩阵。”** $s\log(p/s)$ 是信息论下界；高斯/次高斯矩阵可达到（常数因子、RIP/失败概率依赖），但实际应用中的部分傅里叶、稀疏测量、结构测量矩阵可能通过相干性/特定算法达到接近下界，或受结构限制需要更多测量。下界不排除特定结构/先验（树稀疏、组稀疏、低秩+稀疏）进一步降低样本量；它只说明在一般 $s$-稀疏类上无法突破该阶。
6. **误区：“良性过拟合意味着噪声完全无害/模型学到了真实信号。”** 在最简单的各向同性 $p\gg n$ 例中，噪声方差项趋于零，但信号偏差趋于 $r^2$，模型其实接近“忽略特征”的零预测器，并非学会了稠密 $\beta^*$；良性是相对于最坏可能过拟合（插值阈值附近的发散）和零预测器而言。只有在协方差具有大有效秩尾部且信号集中在大特征方向时，才能同时压低噪声与信号偏差。若噪声重尾、与信号相关或测试分布偏移，良性过拟合可能失效。
7. **误区：“minimax 速率 $s\log(p/s)/n$ 意味着 Lasso 在所有常数下都达到最优。”** 速率是对阶的理解，常数依赖 RE 常数、设计分布、噪声次高斯常数与失败概率；不同论文可能给出 $\log p$ 而非 $\log(p/s)$（当 $s$ 不是很小时二者同阶）；在 $\ell_\infty$ 系数误差、支撑恢复或不同稀疏类（弱 $\ell_q$ 球）下速率不同。将 minimax 上界中的 $\log p$ 随意替换为 $\log(p/s)$ 时需要核对具体的尾部/覆盖证明，不能只做代数改写。
8. **误区：“岭回归会无限压缩信号，因此总是不如 OLS。”** 岭回归的偏差在信噪比高且 $\lambda$ 很小时可忽略；在 $p$ 接近 $n$ 或特征相关时，适当 $\lambda$ 可以显著降低方差并优于 OLS（例子 1 中风险 $1.36<2$）。但当真实 $\beta^*$ 的范数很大、需要无偏推断或任务对收缩偏差敏感时，岭回归不合适；$\lambda$ 应通过验证或理论（如 $\lambda\approx\sigma^2 p/\|\beta^*\|^2$ 型）选取，不能固定不变。
9. **误区：“高维渐近 $p,n\to\infty$ 的结论直接适用于 $p=10^6,n=10^3$。”** 渐近曲线可能给出很好直觉，但有限样本中 $p/n$ 与 $p-n$ 的整数尺度、$X$ 的分布（非高斯、重尾、相关性）、噪声水平未知、正则化选择都会改变实际双下降峰的位置与高度。应用时要报告样本-维度比、噪声估计与验证曲线，而不是只声称“双下降所以过参数化没问题”。

## 前沿研究与开放问题

高维回归的经典理论（OLS/岭回归偏差-方差、Lasso 的 RE/RIP 界、压缩感知的 minimax 下界）与双下降的线性/随机特征模型已相对成熟；2024–2026 年的前沿集中在**良性过拟合的一般化**、**高维渐近工具解释现代推理/微调现象**以及**深度学习中的相变**。

- **一般范数与分布下的良性过拟合。** [Barzilai & Shamir (2026)](source:benign-overfit-general-2026)（2026 年 arXiv 预印本）研究一般范数与分布下的良性过拟合，把线性高斯/平方损失中依赖协方差谱的条件推广到更一般的损失与正则化几何。该工作对“噪声在低测试方差方向被容纳”的几何机制给出更一般的刻画，但其结论仍依赖显式范数与分布假设；是否覆盖非线性神经网络、对抗噪声与非平稳数据仍是开放问题。阅读时应明确其为 2026 预印本，未经长期同行评议与独立复现。
- **上下文学习与链式思考的高维回归理论。** [Takanami & Pehlevan (2026)](source:takanami-pehlevan-2026)（NeurIPS 2026 Spotlight，同行评议）聚焦线性回归的上下文学习（in-context learning）：一个 Transformer 在上下文中看到若干示例后预测新样本，工作用高维随机矩阵渐近分析 CoT 深度、预训练数据分布与上下文长度对泛化误差的影响，得到指数/多项式提升、饱和与 overthinking 等相变区域。它把本单元的“高维线性回归 + 相变”推进到“推理步数也是变量”的场景，说明相变分析可以解释算法层面的现象；但模型限定为线性回归与特定生成过程，向非线性 Transformer、多层特征学习、有限样本与训练动力学的推广仍开放。该文也提示：本单元的双下降/最小范数公式是更复杂 ICL 相变的特例与直觉来源，但不能直接当作深度 Transformer 的定理。
- **随机矩阵/自由概率与高维回归风险。** [Couillet & Liao (2022)](source:couillet-liao-rmm)（专著）与 [Ameli et al. (2026)](source:free-decompression-2026)（2026 年预印本）分别从机器学习随机矩阵方法与代数谱曲线角度刻画高维模型。对回归而言，一个核心问题是：当设计协方差具有低秩+对角/尖峰结构、特征由神经网络学习而非固定随机特征时，岭回归/Lasso/最小范数解的风险公式如何变化？现有渐近理论多假设固定特征或线性生成模型，特征学习与优化算法的隐式偏置如何进入风险曲线仍是开放问题。

**开放问题。** ① 在一般范数、重尾噪声、结构化协方差与非独立样本下，良性过拟合的充要条件是什么？② Lasso/低秩正则化的相变边界在有限样本、相关设计和未知稀疏度下如何精确刻画（常数、对数因子、算法相变 vs 信息论相变）？③ 随机特征/神经网络模型中，特征学习（feature learning）如何改变双下降曲线，为什么某些过参数化模型在插值阈值附近不出现峰而另一些出现？④ 训练算法（SGD、Adam、早停）的隐式偏置如何与最小范数/$\ell_1$ 几何交互，是否可用本单元的风险公式作为基线预测？⑤ 上下文学习/链式思考的相变在高维非线性模型中的普适性如何？这些问题中，线性回归 OLS/岭/最小范数、Lasso 的 RE/RIP 结果和 minimax 下界是教材级结论；2024–2026 的新结果是特定假设下的预印本/会议论文，应按其条件引用。

## 自测与面试追问

1. **概念题：** 为什么在 $p\gg n$ 的各向同性高斯线性回归中，最小范数插值解的风险可以趋于零预测器水平，而 $p\approx n$ 时却发散？  
   *答案要点：* 方差项 $\sigma^2 n/(p-n-1)$ 在 $p\sim n$ 时分母趋于零（$XX^\top$ 最小特征值接近零，逆矩阵放大噪声）；$p\gg n$ 时分母大、方差小，噪声被分散到 $p-n$ 维零空间，测试方向上投影小。偏差项 $r^2(1-n/p)$ 在 $p\gg n$ 时趋于 $r^2$，所以模型没有学到稠密信号，只是不比零预测器差。
2. **推导题：** 从岭回归的正规方程出发推导其偏差与协方差公式，并说明为什么 $p>n$ 时只要 $\lambda>0$ 就总是可逆，且 $\lambda\downarrow0$ 收敛到最小范数解。  
   *答案要点：* 代入 $y=X\beta^*+\varepsilon$ 得 $\hat\beta_\lambda-\beta^*=-\lambda(X^\top X+\lambda I)^{-1}\beta^*+(X^\top X+\lambda I)^{-1}X^\top\varepsilon$；$\lambda>0$ 时 $X^\top X+\lambda I\succeq\lambda I$ 可逆；用 SVD 或 $(X^\top X+\lambda I)^{-1}X^\top=X^\top(XX^\top+\lambda I)^{-1}$ 取 $\lambda\downarrow0$ 得 $X^\top(XX^\top)^{-1}y$（要求 $XX^\top$ 可逆）。
3. **计算题：** 取 $n=200,p=100,\sigma=1,r=\|\beta^*\|=1$，用本单元公式求 OLS 的估计风险，以及 $p=400$ 时最小范数插值的估计风险。  
   *答案要点：* OLS：$p/(n-p-1)=100/(99)=1.0101$，风险约 $1.0101$（含噪测试风险加 $1$ 为 $2.0101$）。$p=400>n$：偏差 $1-200/400=0.5$，方差 $200/(400-200-1)=200/199\approx1.0050$，估计风险 $\approx1.5050$，含噪 $\approx2.5050$。
4. **应用题：** 你用 Lasso 在 $p=10^4$、$n=500$ 上做基因选择，得到 120 个非零系数。你认为结果可靠吗？请说出需要检查的假设与诊断。  
   *答案要点：* 稀疏度先验、样本量是否满足 $n\gtrsim s\log(p/s)$（$s=120$ 时 $s\log(83)\approx120\times4.42=530>500$，接近/不足）、设计列相关性/RE、最小信号强度、噪声水平、交叉验证是否稳定、支撑在不同子样本/随机种子下是否一致、是否需 debiased Lasso 与多重比较校正。可先做稳定性选择/重采样，若支撑高度不稳定或设计高度相关，结果不可靠。
5. **设计题：** 一个推荐系统有 $n=10^7$ 条交互、$p=10^5$ 个特征且严重共线。你会在 OLS、岭回归、最小范数插值、Lasso 之间如何选择？说明计算与统计考虑。  
   *答案要点：* $p<n$ 但 $c=0.01$ 且共线：OLS 可解但方差大且病态；岭回归稳定共线、可用验证选 $\lambda$；Lasso 可用于稀疏特征选择但相关组会不稳定（弹性网/组 Lasso 更合适）；最小范数插值不适合 $p<n$ 且非高维插值场景。计算上 $p=10^5$ 不能显式形成 $p\times p$ 矩阵，需 SGD/近端方法/特征哈希或随机素描；统计上要划分验证/测试、检查共线性与校准。
6. **辨析题：** “双下降说明模型越参数化越好”。请评价该说法，并用本单元的公式与假设说明何时成立、何时不成立。  
   *答案要点：* 不准确。双下降描述风险随复杂度在插值阈值附近先升后降；在 $p\gg n$ 各向同性模型中风险趋于零预测器水平（$r^2+\sigma^2$），并非学到信号；若 $p$ 接近 $n$、协方差谱/噪声不满足良性条件、或任务需要系数/$\ell_2$ 恢复，风险可发散或误差不收敛。真实深度网络还受特征学习、优化、数据分布影响；不能从线性模型曲线推出“越复杂越好”。

## 参考资料与覆盖检查

- [Wainwright (2019)](source:wainwright-hd)：*High-Dimensional Statistics: A Non-Asymptotic Viewpoint*，第 7 章 Lasso 与正则化 M-估计、第 15 章高维线性回归与 minimax 下界。
- [Vershynin (2018)](source:vershynin-hdp)：*High-Dimensional Probability*，次高斯/次指数尾部、样本协方差谱界与高维几何。
- [Blum, Hopcroft & Kannan (2020)](source:blum-fods)：*Foundations of Data Science*，最小二乘、过参数化、插值/奇异性与高维数据直觉。
- [Belkin, Hsu & Xu (2019)](source:belkin-2019-double-descent-weak)：*Two models of double descent for weak features*，高维线性与随机特征模型双下降（2019 年 arXiv 版本）。
- [Barzilai & Shamir (2026)](source:benign-overfit-general-2026)：*Benign Overfitting for General Norms and Distributions*（2026 年 arXiv 预印本），一般范数与分布下良性过拟合。
- [Takanami & Pehlevan (2026)](source:takanami-pehlevan-2026)：*An Asymptotic Theory of Chain-of-Thought in In-Context Learning*（NeurIPS 2026 Spotlight，同行评议），高维随机矩阵分析 ICL 线性回归与相变。
- [Couillet & Liao (2022)](source:couillet-liao-rmm)：*Random Matrix Methods for Machine Learning*，高维回归、spiked 模型与随机矩阵应用。

**覆盖检查。** 本单元对应知识要点：① 高维最小二乘/岭回归的偏差-方差与风险——见“推导 1”、例 1 与估计器比较表；② 样本-维度比、插值阈值与双下降——见“推导 2”、例 2 与相变表；③ 稀疏性、Lasso 与压缩感知恢复条件——见“推导 3”、例 3–4；④ 受限特征值、minimax 下界与 $\log p/n$ 速率——见“推导 3–4”；⑤ 良性过拟合、协方差谱与样本复杂度相变——见“推导 5”与相变表、误区 6。与 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 的边界是确定性线性代数计算；与 [随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布 in [随机矩阵](unit:fnd.math.highdim.random-matrix) 的边界是谱分布与回归风险的接口（本单元给出 MP/岭回归风险公式）；与 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization) 及 [学习理论与泛化](topic:fnd.ml.learning) 的边界是线性/弱特征模型原型与一般（深度）泛化理论；与 [模型评估与统计推断](topic:fnd.ml.statistics) 的边界是估计风险与评估协议。复习日期：2026-12-23。
