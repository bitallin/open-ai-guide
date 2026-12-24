---
uid: fnd.ml.classical.linear-logistic
kind: unit
title: 线性回归、逻辑回归与正则化
description: 从最小二乘的正交投影与 Gauss–Markov 假设出发，推导逻辑回归的对数似然、梯度与牛顿迭代，比较 L2、L1 与弹性网的收缩与稀疏机制，并用可复算的数值例子连接基函数展开与偏差–方差取舍。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要线性与逻辑回归：问题动机与学习目标

监督学习最基础的两个问题分别是「给定特征 $x$，预测一个连续值」和「给定特征 $x$，预测类别及其概率」。设样本为 $(x_i,y_i)_{i=1}^n$，其中 $x_i\in\mathbb{R}^p$ 是特征，$y_i\in\mathbb{R}$ 或 $y_i\in\{0,1\}$ 是标签。线性回归假设条件均值是特征的线性函数，逻辑回归假设类别对数几率（log-odds）是特征的线性函数；两者都属于**广义线性模型**（generalized linear model, GLM），共享凸优化、矩阵分解与正则化的代数结构。

这看起来是最简单的模型，但在大模型时代它们并未退场。文本过滤、点击率预估、稀疏特征筛选、可解释基线以及大模型数据管道中的质量分类器，仍大量使用线性或逻辑模型；更重要的是，它们是理解偏差–方差、正则化几何、过拟合与校准的入口。学完本单元，你应能：

- 写出最小二乘目标，推导正规方程，用正交投影解释 $\hat y$ 与残差，并说明 Gauss–Markov 假设与高斯假设各自的作用；
- 从对数似然推导逻辑回归的梯度与 Hessian，写出牛顿/IRLS 更新，解释为什么未正则化的完全可分数据没有有限 MLE；
- 推导岭回归的闭式解与奇异值收缩因子，推导正交设计下 Lasso 的软阈值解，并说明弹性网如何折中；
- 用基函数展开把线性模型推广到非线性边界，并用偏差–方差分解判断多项式阶数、正则强度与样本量之间的取舍；
- 辨认共线性、异方差、类别不平衡、完全分离与「系数即边际效应」等常见误区。

先修包括：[线性代数与矩阵分析](topic:fnd.math.linear) 中的内积、正交投影与 SVD（可先看 [最小二乘、PCA 与低秩近似](unit:fnd.math.linear.least-squares-pca)）；[微积分与最优化基础](topic:fnd.math.calculus) 中的梯度、Hessian 与凸性（见 [泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex)）；[学习理论与泛化](topic:fnd.ml.learning) 中的偏差–方差分解（见 [经验风险、泛化误差与偏差–方差](unit:fnd.ml.learning.risk-decomposition)）；以及 [优化理论](topic:fnd.ml.optimization) 中的梯度下降与收敛（见 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence)）。文本上的 TF-IDF、词袋、朴素贝叶斯与线性文本分类应用归 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass)，本单元只讲一般理论，不重复 NLP 特征工程。

## 先修与直觉：从条件均值到决策边界

先看不含公式的图像。把数据点画在平面上，最小二乘是在所有直线中找一条使竖直误差平方和最小的直线。它有两个等价解释：**在特征张成的空间里找离标签向量最近的向量**（正交投影），以及**用训练样本估计条件期望 $E[y\mid x]$**。当数据存在非线性弯曲时，直线不够用，于是先把 $x$ 映射成一组新特征 $\phi(x)$（例如多项式、样条、径向基），再在 $\phi$ 空间里拟合直线；模型对参数仍是线性的，但对原始输入已经非线性。

逻辑回归的图像是：输出先经过线性打分 $z=w^\top x+b$，再用 sigmoid 把打分压到 $(0,1)$，得到 $P(y=1\mid x)=\sigma(z)$。决策边界是 $z=0$，依然是一个超平面，但输出是概率而不是硬标签。直觉上，逻辑回归在做「用特征的对数几率做线性投票」。

正则化的直觉来自几何约束：L2 罚项相当于给参数加一个高斯先验或把参数限制在球内，它让权重整体变小、方向分布更均匀；L1 罚项对应拉普拉斯先验或菱形约束，菱形在坐标轴上的尖角使最优解常常落在坐标轴上，于是产生稀疏解。

这些直觉都有适用边界：正交投影解释依赖欧氏平方损失；概率输出依赖模型设定正确（尤其对数几率线性）；L1 稀疏性在特征高度相关或样本量小时可能选错变量；基函数展开不能自动解决外推问题。下面用严格定义和推导固定这些边界。

<figure class="theory-figure">
<svg viewBox="0 0 660 230" role="img" aria-labelledby="lin-log-title lin-log-desc" xmlns="http://www.w3.org/2000/svg">
<title id="lin-log-title">线性回归与逻辑回归的几何示意</title>
<desc id="lin-log-desc">左图显示三个样本点与最小二乘直线，竖直虚线表示残差；右图显示 sigmoid 曲线把线性打分映射为概率，水平线 0.5 对应决策边界。</desc>
<g stroke="#8aa0b3" stroke-width="1.3" fill="none">
<line x1="30" y1="190" x2="300" y2="190"/>
<line x1="50" y1="30" x2="50" y2="190"/>
<line x1="380" y1="190" x2="640" y2="190"/>
<line x1="400" y1="30" x2="400" y2="190"/>
<line x1="60" y1="170" x2="290" y2="60" stroke="#057465" stroke-width="2.4"/>
<circle cx="90" cy="160" r="5" fill="#152234"/>
<circle cx="180" cy="105" r="5" fill="#152234"/>
<circle cx="270" cy="75" r="5" fill="#152234"/>
<line x1="90" y1="160" x2="90" y2="164" stroke-dasharray="3 3"/>
<line x1="180" y1="105" x2="180" y2="112" stroke-dasharray="3 3"/>
<line x1="270" y1="75" x2="270" y2="83" stroke-dasharray="3 3"/>
<path d="M430 180 C 470 180, 490 175, 510 160 C 540 138, 555 60, 610 45" stroke="#057465" stroke-width="2.4"/>
<line x1="415" y1="115" x2="625" y2="115" stroke-dasharray="5 4" stroke="#a24b2a"/>
<text x="70" y="216" fill="#152234" font-size="13" font-family="sans-serif">最小二乘：最小化竖直残差平方和</text>
<text x="430" y="216" fill="#152234" font-size="13" font-family="sans-serif">sigmoid：线性打分到概率</text>
<text x="612" y="132" fill="#a24b2a" font-size="12" font-family="sans-serif">p=0.5</text>
</g>
</svg>
<figcaption>

图 1：左图是线性回归的正交投影视角——残差与特征列正交；右图是逻辑回归的概率视角——决策边界在打分 $z=0$ 处，概率由 sigmoid 给出。

</figcaption>
</figure>

## 严格定义、符号与假设

设训练集 $\mathcal D=\{(x_i,y_i)\}_{i=1}^n$。把每个样本的增广特征记为 $x_i=(1,x_{i1},\dots,x_{ip})^\top\in\mathbb{R}^{p+1}$，或把截距单独写成 $b$；设计矩阵 $X\in\mathbb{R}^{n\times p}$ 按行堆叠 $x_i^\top$，标签向量 $y\in\mathbb{R}^n$。为简化记号，下文默认 $X$ 已包含截距列；讨论惩罚项时会显式说明截距是否受罚。

**定义（线性回归与最小二乘估计）。** 线性模型为

$$
y_i=\beta_0+x_i^\top\beta+\varepsilon_i,\qquad \mathbb{E}[\varepsilon_i\mid x_i]=0,
$$

其中 $\beta\in\mathbb{R}^p$ 为斜率。最小二乘（OLS）估计定义为

$$
\hat\beta_{\mathrm{OLS}}=\arg\min_{\beta,\beta_0}\frac12\sum_{i=1}^n\bigl(y_i-\beta_0-x_i^\top\beta\bigr)^2
=\arg\min_{\beta}\frac12\|y-X\beta\|_2^2 .
$$

**定义（逻辑回归）。** 对二分类标签 $y_i\in\{0,1\}$，设

$$
P(y=1\mid x)=\sigma(w^\top x+b),\qquad \sigma(z)=\frac{1}{1+e^{-z}}=\frac{e^z}{1+e^z}.
$$

给定独立观测，负对数似然（交叉熵损失）为

$$
L(w,b)=-\sum_{i=1}^n\Bigl[y_i\log \sigma(z_i)+(1-y_i)\log\bigl(1-\sigma(z_i)\bigr)\Bigr],\qquad z_i=w^\top x_i+b .
$$

多分类推广是 softmax 模型：$P(y=k\mid x)=\frac{\exp(w_k^\top x+b_k)}{\sum_{l=1}^K\exp(w_l^\top x+b_l)}$，$-L$ 同样是凸的。

**定义（广义线性模型）。** 设 $y\mid x$ 属于指数族，其均值 $\mu(x)=\mathbb{E}[y\mid x]$，通过链接函数 $g$ 与线性预测子 $\eta=w^\top x+b$ 相连：

$$
g(\mu(x))=\eta=w^\top x+b .
$$

线性回归取 $g$ 为恒等映射、噪声为高斯；逻辑回归取 $g$ 为 logit，即 $g(\mu)=\log\frac{\mu}{1-\mu}$；Poisson 回归取 $g=\log$。指数族的对数配分函数 $A(\eta)$ 满足 $\mu=\nabla A(\eta)$，因此对数似然关于 $\eta$ 的导数和 Hessian 有统一形式。

**定义（正则化目标）。** 在给定损失上加惩罚：

$$
\min_\beta\;\frac12\|y-X\beta\|_2^2+\frac{\lambda_2}{2}\|\beta\|_2^2+\lambda_1\|\beta\|_1,
$$

$\lambda_2>0,\lambda_1=0$ 为岭回归（ridge/L2）；$\lambda_1>0,\lambda_2=0$ 为 Lasso（L1）；两者都大于零为弹性网（elastic net）。逻辑回归也可加同样的惩罚。

**关键假设与边界。** 对 OLS，无偏性只需要外生性 $\mathbb{E}[\varepsilon\mid X]=0$ 与满列秩；Gauss–Markov 定理还要求同方差且不相关 $\operatorname{Var}(\varepsilon\mid X)=\sigma^2 I$；$t$ 检验与 $F$ 检验的精确分布需要 $\varepsilon\mid X\sim N(0,\sigma^2I)$。对逻辑回归，需要条件独立、对数几率线性，以及（未正则化时）不存在完全或准完全分离；样本独立同分布是概率解释的基础。下文把「定义」「定理」「经验规律」分开陈述：正规方程与投影是定理，分离导致 MLE 不存在是定理，正则化强度通常靠交叉验证选择是经验做法。

## 推导一：最小二乘、正规方程与正交投影

### 正规方程与几何投影

展开目标函数并求梯度：

$$
L(\beta)=\frac12(y-X\beta)^\top(y-X\beta)
=\frac12 y^\top y-y^\top X\beta+\frac12\beta^\top X^\top X\beta,
$$

$$
\nabla_\beta L(\beta)=-X^\top y+X^\top X\beta .
$$

令梯度为零得到**正规方程**：

$$
X^\top X\hat\beta=X^\top y.
$$

若 $\operatorname{rank}(X)=p$（样本数 $n\ge p$ 且列线性无关），$X^\top X$ 可逆，于是

$$
\hat\beta=(X^\top X)^{-1}X^\top y .
$$

定义帽子矩阵 $H=X(X^\top X)^{-1}X^\top$。它对称且幂等：$H^\top=H$，$H^2=H$，因此是到列空间 $\operatorname{col}(X)$ 的正交投影。拟合值 $\hat y=Hy$，残差 $e=y-\hat y=(I-H)y$。最优性条件 $X^\top e=0$ 说明**残差与 $X$ 的每一列都正交**，所以 $\hat y$ 是列空间中距离 $y$ 最近的向量。勾股定理给出

$$
\|y\|_2^2=\|\hat y\|_2^2+\|e\|_2^2,
$$

这正是 PCA 与最小二乘共享的投影几何：把数据分解为「模型解释的部分」与「正交剩余部分」。当 $n>p$ 时，投影的维数为 $p$，残差空间维数为 $n-p$。

### Gauss–Markov 与统计性质

在 $\mathbb{E}[\varepsilon\mid X]=0$、$\operatorname{Var}(\varepsilon\mid X)=\sigma^2I$ 且满秩下：

$$
\mathbb{E}[\hat\beta\mid X]=\beta,\qquad
\operatorname{Var}(\hat\beta\mid X)=\sigma^2(X^\top X)^{-1}.
$$

证明 BLUE 性质：任取线性无偏估计 $\tilde\beta=Cy$，无偏要求 $CX=I$。把 $C$ 写成 $C=(X^\top X)^{-1}X^\top + D$，由 $CX=I$ 得 $DX=0$。于是

$$
CC^\top=(X^\top X)^{-1}+DD^\top,
$$

交叉项因 $DX=0$ 而消失。因此 $\operatorname{Var}(\tilde\beta\mid X)=\sigma^2(X^\top X)^{-1}+\sigma^2DD^\top\succeq\sigma^2(X^\top X)^{-1}$，等号当且仅当 $D=0$，即 OLS 是所有线性无偏估计中协方差矩阵最小者。注意这里不需要高斯误差；若进一步假设 $\varepsilon\mid X\sim N(0,\sigma^2I)$，则 $\hat\beta\sim N(\beta,\sigma^2(X^\top X)^{-1})$，且 $\|e\|_2^2/\sigma^2\sim\chi^2_{n-p}$，从而构造 $t$ 检验与置信区间。

### 多重共线性、秩亏与数值实现

若 $X$ 的列近似线性相关，则 $X^\top X$ 病态，$\kappa(X^\top X)=\kappa(X)^2$，OLS 系数方差中对应病态方向的分量被放大。令 $R_j^2$ 为第 $j$ 个特征对其余特征回归的决定系数，则方差膨胀因子

$$
\operatorname{VIF}_j=\frac{1}{1-R_j^2}.
$$

这**不会使 OLS 有偏**，但会让单个系数剧烈波动、符号不稳定；预测值 $\hat y$ 在训练分布内可能仍然稳定。当 $p>n$ 或列严格相关时，$X^\top X$ 奇异，$\hat\beta$ 不唯一，满足正规方程的任意解都给出相同的 $\hat y$；此时应使用 SVD/伪逆取最小范数解，或加入正则化。数值上优先用 QR 或 SVD 而不是显式构造 $X^\top X$，因为后者把条件数平方。含截距时，先中心化 $x$ 与 $y$ 可把斜率和截距分开：$\hat\beta_{\mathrm{OLS}}=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{\sum_i(x_i-\bar x)^2}$，截距 $\hat\beta_0=\bar y-\bar x^\top\hat\beta$。

## 推导二：逻辑回归的对数似然、梯度与牛顿法

### 对数似然、梯度与 Hessian

对单个样本，利用 $1-\sigma(z)=\sigma(-z)$，损失可写成

$$
\ell(y,z)=-y\log\sigma(z)-(1-y)\log(1-\sigma(z))
=-yz+\log(1+e^z).
$$

对 $z$ 求导：

$$
\frac{\partial\ell}{\partial z}=-y+\frac{e^z}{1+e^z}=\sigma(z)-y.
$$

因此全体样本的梯度和 Hessian 为

$$
\nabla_w L=X^\top(p-y),\qquad p_i=\sigma(x_i^\top w),
$$

$$
\nabla_w^2 L=X^\top D X,\qquad D=\operatorname{diag}\bigl(p_i(1-p_i)\bigr).
$$

由于 $p_i(1-p_i)>0$，$X^\top DX$ 半正定；若 $X$ 满列秩且没有 $p_i\in\{0,1\}$，则正定。于是 $L$ 是严格凸函数，任何驻点都是全局最小值。目标没有闭式解，需要迭代法。

### 牛顿法与 IRLS

牛顿法在当前点 $w_t$ 处二阶近似：

$$
w_{t+1}=w_t-\bigl(X^\top D_t X\bigr)^{-1}X^\top(p_t-y).
$$

把 $p_t-y$ 写成 $X^\top$ 与「工作残差」的关系，可以改写为加权最小二乘：

$$
z_t=z_t^{\text{linear}}+\bigl(p_t(1-p_t)\bigr)^{-1}(y-p_t),\qquad
w_{t+1}=\arg\min_w\frac12\sum_i p_{ti}(1-p_{ti})\bigl(z_{ti}-x_i^\top w\bigr)^2 .
$$

这正是**迭代重加权最小二乘**（IRLS）的雏形。对一般的 GLM，令链接 $\eta_i=g(\mu_i)$、方差函数 $V(\mu_i)$，工作响应和权重为

$$
z_i=\eta_i+(y_i-\mu_i)\frac{d\eta}{d\mu}\Big|_{\mu_i},\qquad
W_{ii}=\frac{1}{V(\mu_i)}\left(\frac{d\mu}{d\eta}\Big|_{\mu_i}\right)^2,
$$

再解加权最小二乘 $(X^\top WX)w_{\text{new}}=X^\top Wz$。对逻辑回归，$\mu=p$、$V(\mu)=\mu(1-\mu)$、$d\eta/d\mu=1/[\mu(1-\mu)]$，权重为 $p(1-p)$，工作响应为 $\eta+(y-p)/[p(1-p)]$，与上面的牛顿更新完全一致。对规范链接（canonical link）而言，IRLS 就是牛顿法，观测信息与期望 Fisher 信息相同；非规范链接下两者有差别，但都可用同一套加权最小二乘求解。多分类 softmax 的负对数似然为

$$
L(W)=-\sum_i\sum_k Y_{ik}\log\frac{\exp(w_k^\top x_i)}{\sum_l\exp(w_l^\top x_i)},\qquad
\frac{\partial L}{\partial W}=X^\top(P-Y),
$$

其中 $Y$ 是 one-hot 矩阵。由于给所有类别权重加上同一个向量 $v$ 不改变概率，参数存在 $K-1$ 维冗余；实践中固定一个参考类别或加 L2 罚项消除不可识别性。

### 完全分离：为什么有些数据没有有限 MLE

若存在 $w$ 使 $y_i(w^\top x_i)>0$ 对所有 $i$ 成立（严格线性可分），则沿 $tw$、$t\to\infty$ 时每个样本都被正确分类且 margin 线性增长，负对数似然趋于 $0$。形式上，设 $L(w)>0$ 且 $L(w/2)<L(w)$：把 $w$ 缩放为 $\tfrac12w$，所有分数减半但符号不变，每个样本的交叉熵更小，因此不存在有限的最优解，$\|w\|\to\infty$。带截距时还有准完全分离（$y_i(w^\top x_i+b)\ge0$ 且严格于某些点）也会使 MLE 在无穷远处。此时优化器可能报「不收敛」或给出很大的权重；解决方式是加 L2 惩罚、限制特征空间，或采用 Firth 惩罚；即便硬分类正确，概率校准也会崩坏。这一现象解释了为什么逻辑回归几乎总要与正则化或停止准则一起使用。

## 推导三：L2 收缩、L1 稀疏与弹性网

### 岭回归：闭式解与奇异值收缩

目标（截距不惩罚，先中心化）为

$$
L_\lambda(\beta)=\frac12\|y-X\beta\|_2^2+\frac{\lambda}{2}\|\beta\|_2^2.
$$

求梯度令零：

$$
-X^\top(y-X\beta)+\lambda\beta=0\;\Longrightarrow\;
\hat\beta_{\mathrm{ridge}}(\lambda)=(X^\top X+\lambda I)^{-1}X^\top y .
$$

对 $X$ 做 SVD $X=U\Sigma V^\top$，设奇异值 $\sigma_1\ge\cdots\ge\sigma_r>0$，则

$$
\hat\beta_{\mathrm{ridge}}=\sum_{j=1}^r\frac{\sigma_j}{\sigma_j^2+\lambda}(u_j^\top y)\,v_j,\qquad
\hat\beta_{\mathrm{OLS}}=\sum_{j=1}^r\frac{1}{\sigma_j}(u_j^\top y)\,v_j .
$$

与 OLS 相比，每个奇异方向被乘以收缩因子

$$
\frac{\sigma_j^2}{\sigma_j^2+\lambda}\in(0,1).
$$

小奇异值方向被压缩得更多，这正好抑制共线性导致的方差爆炸。拟合矩阵为 $H_\lambda=X(X^\top X+\lambda I)^{-1}X^\top=U\operatorname{diag}\bigl(\frac{\sigma_j^2}{\sigma_j^2+\lambda}\bigr)U^\top$，**有效自由度**定义为

$$
\operatorname{df}(\lambda)=\operatorname{tr}(H_\lambda)=\sum_{j=1}^r\frac{\sigma_j^2}{\sigma_j^2+\lambda},
$$

它随 $\lambda$ 从 $r$ 连续降到 $0$，可用于模型选择与广义交叉验证（GCV）。岭回归不会把系数精确压到零，但会缩小系数、稳定符号；它等价于高斯先验 $\beta\sim N(0,\sigma^2\lambda^{-1}I)$ 下的 MAP 估计。

### Lasso：次梯度、KKT 与软阈值

Lasso 目标为

$$
L_{\lambda_1}(\beta)=\frac12\|y-X\beta\|_2^2+\lambda_1\sum_{j=1}^p|\beta_j|.
$$

绝对值在零处不可微，但凸性给出最优性条件：存在次梯度 $s_j\in\partial|\hat\beta_j|$，其中 $s_j=\operatorname{sign}(\hat\beta_j)$（$\hat\beta_j\ne0$）且 $s_j\in[-1,1]$（$\hat\beta_j=0$），使得

$$
x_j^\top(y-X\hat\beta)=\lambda_1 s_j .
$$

因此非零坐标满足 $|x_j^\top(y-X\hat\beta)|=\lambda_1$，零坐标满足 $|x_j^\top(y-X\hat\beta)|\le\lambda_1$。在**正交设计** $X^\top X=I$ 下，令 $z=X^\top y$，坐标可分离，解为软阈值：

$$
\hat\beta_j=\operatorname{sign}(z_j)\bigl(|z_j|-\lambda_1\bigr)_+,
\qquad (t)_+=\max(t,0).
$$

这清楚展示 L1 的两个效应：小幅值 $|z_j|\le\lambda_1$ 被直接截为零，大幅值只向零收缩 $\lambda_1$。几何上，L1 球是菱形（高维是交叉多面体），其顶点在坐标轴上；目标函数的等高椭球最可能在顶点处与菱形相切，因此产生稀疏解。一般 L1 球是菱形而非欧氏球，这也是 Lasso 系数估计在高度相关特征间不稳定、倾向于任意选一个的原因。

### 弹性网与比较

弹性网目标为

$$
L_{\lambda_1,\lambda_2}(\beta)=\frac12\|y-X\beta\|_2^2+\lambda_1\|\beta\|_1+\frac{\lambda_2}{2}\|\beta\|_2^2 .
$$

在正交设计下，解为

$$
\hat\beta_j=\frac{\operatorname{sign}(z_j)(|z_j|-\lambda_1)_+}{1+\lambda_2}.
$$

L2 项带来「分组效应」：相关特征会倾向共同保留并共享权重，同时保证当 $p>n$ 时解唯一且严格凸（即使 $\lambda_1$ 存在）。当特征成组相关时，单纯 L1 往往只留一个特征；弹性网在实践中更稳定。对于整组特征，可以把组 L2 范数作为罚项（group lasso），实现组级稀疏。注意截距永远不应惩罚，否则模型对标签平移不再不变；所有带惩罚的特征应先标准化，否则量纲大的特征受罚更重，稀疏结果不可比。

| 方法 | 目标与解的形状 | 稀疏性 | 主要假设/适用场景 | 主要失效方式 |
| --- | --- | --- | --- | --- |
| OLS | 平方损失，闭式 $(X^\top X)^{-1}X^\top y$ | 无 | 满秩、外生、同方差用于推断 | 共线性、$p>n$ 时不稳定/不唯一 |
| Ridge | 平方损失 $+\frac{\lambda}{2}\lVert\beta\rVert_2^2$ | 不产生精确零 | 特征相关、需稳定预测；$p>n$ 也可用 | $\lambda$ 过大导致欠拟合；不筛变量 |
| Lasso | 平方损失 $+\lambda_1\lVert\beta\rVert_1$ | 坐标稀疏 | 愿意假设真模型稀疏；$p$ 较大但 $n$ 足够 | 相关特征任选、$p>n$ 时最多选 $n$ 个；符号不稳定 |
| Elastic Net | 混合 L1/L2 | 稀疏且分组 | 相关特征组、共线数据 | 需调两个超参；非相关特征也可被压缩 |
| Logistic + L2 | 交叉熵 $+\frac{\lambda}{2}\lVert w\rVert_2^2$ | 不产生零 | 二分类概率、可分数据也有限解 | 类别不平衡、校准与阈值需另行评估 |
| Softmax / GLM | 多分类或计数等指数族 | 依罚项而定 | 条件分布符合指定指数族与链接 | 链接设定错误、完全分离、冗余参数 |

## 推导四：基函数展开与偏差–方差权衡

### 从线性输入到非线性边界

把特征做映射 $\phi:\mathbb{R}^p\to\mathbb{R}^q$（例如 $\phi(x)=(1,x_1,x_2,x_1^2,x_1x_2,x_2^2)$），模型

$$
f_\beta(x)=\beta^\top\phi(x)
$$

对参数 $\beta$ 仍是线性的，但决策边界在原始 $x$ 空间可以是非线性的（取 $f_\beta(x)=0$ 得到多项式曲面）。常用的基包括多项式、分段多项式与样条（局部支撑、比高阶多项式稳定）、径向基与核特征（下一单元的核技巧把显式 $\phi$ 换成内积）。对任何基函数，设计矩阵换成 $\Phi=[\phi(x_1),\dots,\phi(x_n)]^\top$，OLS、岭回归、Lasso 的全部公式原样成立。

### 偏差–方差分解与正则化的统一视角

设 $y=f(x)+\varepsilon$，$\mathbb{E}[\varepsilon]=0$、$\operatorname{Var}(\varepsilon)=\sigma^2$，训练集 $\mathcal D$ 与测试点 $(x,y)$ 独立，$\hat f$ 由 $\mathcal D$ 得到。则对固定 $x$，

$$
\mathbb{E}_{\mathcal D,y}\bigl[(y-\hat f(x))^2\bigr]
=\sigma^2+\bigl(\mathbb{E}_{\mathcal D}[\hat f(x)]-f(x)\bigr)^2+\operatorname{Var}_{\mathcal D}\bigl(\hat f(x)\bigr).
$$

第一项是不可约噪声；第二项是偏差平方，衡量模型类/正则化把真实函数平均拉偏多少；第三项是方差，衡量训练集扰动造成预测的抖动。增加基函数个数、提高多项式阶数或减小 $\lambda$，通常降低偏差、增大方差；反之则降低方差、增大偏差。该分解只对平方损失精确成立，对 0-1 损失或交叉熵不能直接逐项相加（相关讨论见 [经验风险、泛化误差与偏差–方差](unit:fnd.ml.learning.risk-decomposition)）。

以正交设计 $X^\top X=I_p$、真模型 $y=X\beta+\varepsilon$ 为例，岭回归 $\hat\beta=(I+\lambda I)^{-1}X^\top y=\frac{1}{1+\lambda}\hat\beta_{\mathrm{OLS}}$。逐分量计算得

$$
\mathbb{E}\|\hat\beta_\lambda-\beta\|_2^2
=\frac{\lambda^2\|\beta\|_2^2+p\sigma^2}{(1+\lambda)^2}.
$$

对 $\lambda$ 求导置零得最优 $\lambda^*=\frac{p\sigma^2}{\|\beta\|_2^2}$：信号越强、噪声越小，最优正则越弱；参数越多（$p$ 大）或噪声越大，需要更强收缩。这解释了为什么正则化强度不能只看数据量，还要看信噪比。实践中 $\lambda$ 与多项式阶数通常用交叉验证选择，而不是解析公式（因为 $\beta$ 未知且设计不正交）。

### 多项式阶数不是越高越好

高阶多项式在训练集上可以逼近任意样本，但在区间边界容易出现龙格现象式振荡，且远离训练分布外推时误差爆炸。例如用 15 次多项式拟合 20 个含噪点，训练误差可以很低，测试误差却可能远大于线性模型。样条通过局部基函数与显式平滑罚项控制这种振荡；岭回归/Lasso 通过系数收缩控制有效自由度；这两种机制分别对应「限制函数空间」与「罚复杂度」。选择时应以验证集/交叉验证误差、残差诊断与任务代价为准，而不是训练误差。

## 算法、实现流程与复杂度

实现层面要区分「模型定义」「求解器」「模型选择」三件事。下面给出 IRLS 的核心循环与 Lasso 坐标下降的更新；两者都假设特征已标准化、截距单独处理。

```text
算法 L1: 逻辑回归 IRLS / 牛顿法
输入: X (n×p, 已标准化且可含截距), y∈{0,1}^n, 惩罚 λ≥0, 最大迭代 T
初始化: w ← 0 或 logit(类别先验)  # 截距初值
for t = 1..T:
    z ← X w
    p ← σ(z)                    # 逐元素 sigmoid
    g ← Xᵀ(p - y) + λ w          # 梯度（若截距不罚需从罚项排除）
    D ← diag(p ⊙ (1 - p))
    H ← Xᵀ D X + λ I
    Δ ← solve(H, g)              # 解线性方程组，避免显式求逆
    w ← w - Δ
    if ||Δ||₂ < ε: stop
返回 w
```

```text
算法 L2: Lasso 坐标下降（一次扫描）
输入: X (n×p), y, λ₁, 最大轮数 T
初始化: β ← 0
for t = 1..T:
    for j = 1..p:
        r ← y - Xβ + X[:,j] β_j          # 偏残差
        z_j ← X[:,j]ᵀ r                   # 若列已单位化，等价于相关系数
        β_j ← soft_threshold(z_j, λ₁) / ||X[:,j]||₂²
返回 β
```

复杂度（$n$ 样本、$p$ 特征，稠密矩阵）：

| 步骤 | 时间复杂度 | 空间复杂度 | 数值/实现要点 |
| --- | --- | --- | --- |
| OLS（QR/SVD） | $\mathcal O(np^2)$（$n\ge p$） | $\mathcal O(np)$ | 不显式形成 $X^\top X$，避免条件数平方 |
| OLS（正规方程） | $\mathcal O(np^2+p^3)$ | $\mathcal O(p^2)$ | 仅适合良态中小规模；共线时需伪逆/正则 |
| 逻辑回归梯度下降 | 每步 $\mathcal O(np)$ | $\mathcal O(p)$ | 全批量；步长需满足光滑性条件 |
| 逻辑回归 IRLS/牛顿 | 每轮 $\mathcal O(np^2+p^3)$ | $\mathcal O(np+p^2)$ | 通常 5–10 轮收敛；$p$ 大时改用 L-BFGS |
| Lasso 坐标下降 | 每轮 $\mathcal O(np)$ | $\mathcal O(p)$ | 需标准化特征；热启动加速正则路径 |
| 预测（线性/逻辑） | 每个样本 $\mathcal O(p)$ | $\mathcal O(p)$ | softmax 为 $\mathcal O(Kp)$；批量矩阵乘 |

若 $p$ 很大（如文本稀疏特征数十万维），显式 Hessian 不可行：逻辑回归可用 L-BFGS 或对偶坐标下降，Lasso 可用稀疏坐标下降/同伦法；数据矩阵 $X$ 稀疏时每步只需遍历非零元。若 $p\gg n$，岭回归可通过 $p\times p$ 或 $n\times n$ 的Woodbury 恒等式在 $\mathcal O(n^2p)$ 内求解：

$$
(X^\top X+\lambda I_p)^{-1}X^\top=\;X^\top(XX^\top+\lambda I_n)^{-1},
$$

把求逆从 $p$ 维移到 $n$ 维；这是核岭回归与后续核方法的思想来源之一。

## 手算示例：从最小二乘到正则化与逻辑回归

### 示例一：最小二乘与岭回归的逐步核算

取三个样本 $(x,y)=(0,1),(1,2),(2,2)$，含截距模型 $\hat y=\beta_0+\beta_1x$。设计矩阵与向量为

$$
X=\begin{pmatrix}1&0\\1&1\\1&2\end{pmatrix},\quad
y=\begin{pmatrix}1\\2\\2\end{pmatrix},\quad
X^\top X=\begin{pmatrix}3&3\\3&5\end{pmatrix},\quad
X^\top y=\begin{pmatrix}5\\6\end{pmatrix}.
$$

行列式 $\det(X^\top X)=15-9=6$，逆为 $\frac16\begin{pmatrix}5&-3\\-3&3\end{pmatrix}$，故

$$
\hat\beta=\frac16\begin{pmatrix}5&-3\\-3&3\end{pmatrix}\begin{pmatrix}5\\6\end{pmatrix}
=\begin{pmatrix}7/6\\1/2\end{pmatrix}.
$$

拟合值与残差为 $\hat y=(7/6,\,5/3,\,13/6)$，$e=(-1/6,\,1/3,\,-1/6)$。检查正交性：$\sum_i e_i=-1/6+1/3-1/6=0$，$\sum_i x_i e_i=0+1/3+2(-1/6)=0$，与 $X^\top e=0$ 一致；残差平方和 $\mathrm{RSS}=1/36+1/9+1/36=1/6$。用中心化公式也可验证：$\bar x=1,\bar y=5/3$，$S_{xx}=2$，$S_{xy}=1$，故斜率 $1/2$、截距 $5/3-1/2=7/6$。

现在对斜率加 L2 罚项、截距不罚，取 $\lambda=2$。中心化后 $X_c^\top X_c=S_{xx}=2$，$X_c^\top y_c=S_{xy}=1$，于是

$$
\hat\beta_{1,\mathrm{ridge}}=\frac{S_{xy}}{S_{xx}+\lambda}=\frac{1}{2+2}=\frac14,\qquad
\hat\beta_{0,\mathrm{ridge}}=\bar y-\hat\beta_{1,\mathrm{ridge}}\bar x=\frac53-\frac14=\frac{17}{12}.
$$

新预测为 $(17/12,\,5/3,\,23/12)$，残差为 $(-5/12,\,1/3,\,1/12)$，训练 RSS $=25/144+16/144+1/144=42/144=7/24\approx0.2917$，比 OLS 的 $1/6\approx0.1667$ 大。这正是正则化的代价：训练误差上升，但斜率从 $0.5$ 收缩到 $0.25$，对训练样本扰动的敏感度下降；若真实斜率较小，测试误差会下降。

### 示例二：L1/L2 软阈值与有效自由度

设正交设计下 $z=X^\top y=(0.8,-0.3)$，惩罚 $\lambda=0.5$。Lasso 的软阈值给出

$$
\hat\beta_{\mathrm{Lasso}}=(0.8-0.5,\;0)=(0.3,\;0),
$$

第二个系数被精确置零；岭回归取同一 $\lambda=0.5$（目标 $\frac12\|y-X\beta\|^2+\frac{\lambda}{2}\|\beta\|^2$）给出

$$
\hat\beta_{\mathrm{ridge}}=\frac{z}{1+\lambda}=\left(\frac{0.8}{1.5},\frac{-0.3}{1.5}\right)\approx(0.5333,-0.2),
$$

没有稀疏性但收缩更平滑。若 $X$ 的奇异值为 $(3,1)$、$\lambda=2$，则收缩因子分别为 $9/(9+2)=9/11$ 与 $1/(1+2)=1/3$，有效自由度

$$
\operatorname{df}(2)=\frac9{11}+\frac13=\frac{27+11}{33}=\frac{38}{33}\approx1.152,
$$

介于 0 与 2 之间，说明岭回归相当于约 1.15 个自由参数的平滑模型。

### 示例三：逻辑回归的 MLE 与牛顿步

取一维特征 $x=(-1,0,1)$，标签 $y=(0,1,0)$，模型 $p_i=\sigma(b+wx_i)$。由标签关于 $x$ 对称，最优解应满足 $w=0$。此时三个样本概率相同，均为 $p=\sigma(b)$，对数似然梯度条件为

$$
\sum_i(p_i-y_i)=3p-1=0\;\Longrightarrow\;p=\frac13,\qquad b=\operatorname{logit}\Bigl(\frac13\Bigr)=\log\frac{1/3}{2/3}=-\log 2\approx-0.6931.
$$

检验 $w$ 方向：$\sum_i x_i(p_i-y_i)=(-1)(1/3)+0+(1)(1/3)=0$，故 $(b,w)=(-\log2,0)$ 是驻点。负对数似然为

$$
L=-\log\frac13-2\log\frac23=3\log3-2\log2\approx3.2958-1.3863=1.9095.
$$

Hessian 为 $\sum_i p(1-p)\begin{pmatrix}1&x_i\\x_i&x_i^2\end{pmatrix}=\frac29\begin{pmatrix}3&0\\0&2\end{pmatrix}=\begin{pmatrix}2/3&0\\0&4/9\end{pmatrix}$，正定，因此是全局最小点。若从 $(b,w)=(0,0)$ 出发做一步牛顿法：此时 $p_i=1/2$，梯度 $\nabla_b L=3(1/2)-1=1/2$、$\nabla_w L=0$，Hessian 为 $\operatorname{diag}(3/4,1/2)$，于是

$$
\begin{pmatrix}b_1\\w_1\end{pmatrix}
=\begin{pmatrix}0\\0\end{pmatrix}
-\begin{pmatrix}4/3&0\\0&2\end{pmatrix}\begin{pmatrix}1/2\\0\end{pmatrix}
=\begin{pmatrix}-2/3\\0\end{pmatrix},
$$

已接近真值 $-\log2\approx-0.6931$；下一步会把 $b$ 修正到约 $-0.6929$，体现牛顿法的二次收敛速度。若把标签改为 $y=(0,1,1)$，数据被直线 $x=0$ 完全分离，最优解要求 $p_+=1,p_-=0$，对应 $w\to\infty$，不存在有限 MLE；这验证了上面的分离结论。

## 变体与对比：什么时候选哪一种

下表按「输出类型、核心假设、估计方式、典型用途、代价与边界」比较本单元的模型族：

| 模型/变体 | 输出与损失 | 估计与复杂度 | 典型用途 | 何时失效/不适用 |
| --- | --- | --- | --- | --- |
| OLS 线性回归 | 条件均值，平方损失 | 闭式解，$\mathcal O(np^2)$ | 低维可解释回归、基线、投影教学 | 共线性、$p>n$、异方差推断、非线性关系 |
| Ridge 岭回归 | 条件均值，平方损失 + L2 | 闭式解或 SVD，$\mathcal O(np^2)$ | 高维相关特征、稳定预测 | 需要变量选择时；$\lambda$ 过大欠拟合 |
| Lasso / Elastic Net | 条件均值，平方损失 + L1/L1+L2 | 坐标下降，$\mathcal O(np)$/轮 | 稀疏特征选择、高维回归 | 相关特征组、$p\gg n$ 时选择不稳定；需标准化 |
| 逻辑回归 | 二分类概率，交叉熵 + 可选 L2 | IRLS/L-BFGS，梯度 $\mathcal O(np)$ | 概率输出、基线分类、可解释系数 | 完全分离、非线性边界、特征交互缺失、类别校准差 |
| Softmax 回归 | 多分类概率，多类交叉熵 | 梯度下降/L-BFGS，每步 $\mathcal O(nKp)$ | 多分类线性基线 | $K$ 大、特征未标准化、权重冗余需处理 |
| 基函数/样条展开 | 非线性条件均值或概率 | 设计矩阵扩大为 $\Phi$，仍凸 | 低维非线性回归、可解释平滑模型 | 高维输入组合爆炸；外推不可靠；需调阶数/节点 |
| 广义线性模型 | 指数族均值，指定链接 | IRLS 或 Fisher scoring | 计数（Poisson）、比例（Gamma）等 | 方差函数/链接误设；过度离散；离群点 |

选型原则可以概括为三条：**先问输出是什么**（均值、概率还是计数），再问**假设是否可信**（线性、logit、独立性、稀疏性），最后问**代价与可解释性约束**（是否需要稀疏、是否需要概率校准、是否可在线更新）。如果只关心分类排序而不要求概率，线性 SVM/逻辑回归的差异可能小于特征与正则化的影响；如果需要概率与置信区间，校准与似然性质就很重要。

## 成立条件、反例与常见误区

1. **误区：「OLS 无偏必须假设高斯误差。」** 无偏性只需要 $\mathbb{E}[\varepsilon\mid X]=0$；Gauss–Markov 还需要同方差与不相关才能保证 OLS 是 BLUE；高斯假设用于有限样本的 $t/F$ 检验与极大似然效率。若误差重尾或异方差，OLS 估计仍无偏，但常规标准误错误，应使用稳健标准误（HC）或加权最小二乘。
2. **误区：「共线性会让预测完全失效。」** 共线性使单个系数的方差膨胀（$\operatorname{VIF}_j=1/(1-R_j^2)$），但训练分布内的预测 $\hat y$ 可能仍然稳定；若目标是解释系数，需要诊断并要求更少/正交的特征；若目标是预测，岭回归或主成分回归更合适。反例：两个几乎相同的特征同时进入模型，OLS 可能给出一个大正、一个大负的系数，和却稳定。
3. **误区：「逻辑回归系数就是特征增加一单位时概率的增加量。」** 系数是 log-odds 的变化；概率的边际效应为 $\partial p/\partial x_j=p(1-p)w_j$，随样本与位置变化。只有在 $p\approx0.5$、无交互项且其他变量固定时，系数才大致可解释为概率斜率的一半。
4. **反例：「完全可分数据仍有有限 MLE。」** 如示例三的 $y=(0,1,1)$、$x=(-1,0,1)$，$w\to\infty$ 时损失趋于 0 但永远无法达到，任何有限 $w$ 都不是最优；优化器不收敛不是实现错误，而是目标本身无有限极小点。加入 L2 后才存在唯一有限解。
5. **误区：「Lasso 选中的就是真特征，且 L1 总比 L2 好。」** Lasso 需要设计矩阵满足不可表示条件（irrepresentable condition）等较强假设才能保证符号恢复；特征高度相关时它会任意选择其中一个，且 $p>n$ 时非零系数最多约 $n$ 个（一般位置下）。岭回归在相关特征上预测更稳；弹性网在相关组上更合理。反例：两个完全相同的特征，Lasso 的目标对交换两系数不变，但解不唯一且通常只激活一个。
6. **误区：「加正则化一定提升测试误差。」** 正则化引入偏差；当信噪比高、样本充足或真实模型稀疏且特征正交时，过大的 $\lambda_1,\lambda_2$ 会过度收缩、欠拟合。应通过交叉验证选择，并确保截距不罚、特征标准化。
7. **误区：「多项式阶数越高拟合越好。」** 高阶多项式方差大、边界振荡、外推差；训练误差下降不等于测试误差下降。反例：在 $[-1,1]$ 上拟合带噪声的线性函数，15 次多项式的训练误差极小但边界预测剧烈波动。偏差–方差分解要求同时看偏差与方差，而非只看训练 RSS。
8. **误区：「逻辑回归只能处理线性边界，所以没用。」** 通过基函数展开、交互特征或核化，逻辑回归可得到非线性边界；但在高维原始输入上手工构造基函数会带来组合爆炸，这正是下一单元核方法与树模型要解决的问题。
9. **边界：异方差与类别不平衡。** 异方差下 OLS 无偏但推断要稳健；逻辑回归在极端类别不平衡时，截距会偏向多数类，准确率失去意义，应采用代价敏感损失、重加权、阈值调整与概率校准（见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration) 与 [类别不平衡、长尾学习与子群公平性](unit:fnd.ml.shift.longtail)）。

## 前沿与开放问题

经典线性模型本身已高度成熟，2024 年以后的研究更多出现在**大模型数据管道、经典基线的重新评估与分布偏移下的可靠性**三个方向。以下条目标注了来源类型，避免把预印本结论当作定论：

- **经典模型在 LLM 时代的文本分类定位。** 2026 年 KONVENS 接收的 OOM@GermEval 共享任务论文系统比较了经典机器学习、现代编码器 ModernGBERT 与少样本 LLM 在德语攻击性语言检测上的表现（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)，同行评议）。它重新把「小数据、可解释、低算力」场景下的线性/核/树基线放到同一评测协议中；争议点和开放问题包括调参预算是否公平、类别定义与标注噪声、概率校准以及少样本 LLM 的方差，结论依赖数据规模与评测设计，不能外推为「经典永远更好」或「LLM 全面替代」。
- **线性分类器作为大模型数据质量基础设施。** DataComp-LM 的受控数据配比实验把 fastText 质量分类器作为一个强基线，用于大规模网页文本过滤（[Li et al., 2024](source:dclm-2024)，arXiv 预印本）。这说明低复杂度的线性/词袋分类器在万亿 token 级数据管道中仍以吞吐与成本优势存在；开放问题包括分类器与目标分布错配、对少数群体/语言的偏差、审核与可追溯性。
- **回归作为预训练配比的代理模型。** RegMix 用小规模实验训练回归模型，再预测更大规模下的数据配比效果（[Liu et al., 2024](source:regmix-2024)，arXiv 预印本）。这里线性/回归模型扮演「实验设计代理」而非最终预测器；其外推是否在更大规模、不同模型族与非平稳数据上成立仍有待复现，也提醒我们线性模型的偏差在强交互场景中不可忽视。
- **分布偏移下的线性/逻辑模型。** 2026 年的统一综述把经典协变量偏移、标签偏移与基础模型分布偏移放在同一框架下，强调重要性加权与校准在支持不重叠时会失效（[Khan & Syed, 2026](source:khan-2026-shift-survey)，arXiv 预印本）。逻辑回归在标签偏移下可以通过先验调整修正（logit adjustment），但协变量偏移在高维特征上估计密度比仍不稳定，这是该方向的开放问题，详见 [分布偏移的类型、假设与可识别性](unit:fnd.ml.shift.taxonomy)。

## 自测与面试追问

1. **概念题**：为什么说最小二乘是「正交投影」？如果 $X$ 列满秩但存在强共线性，投影 $\hat y$ 与系数 $\hat\beta$ 谁的稳定性更好，为什么？  
   *答案要点*：$H=X(X^\top X)^{-1}X^\top$ 是到 $\operatorname{col}(X)$ 的正交投影，残差满足 $X^\top e=0$。共线性使 $X^\top X$ 病态，$\hat\beta$ 方差大、符号不稳；但 $\hat y$ 只依赖列空间投影，在训练分布内通常更稳定。条件是外生性且满秩；若 $p>n$，最小范数解或正则化才唯一。
2. **推导题**：从二分类负对数似然 $L=-\sum[y_i\log\sigma(x_i^\top w)+(1-y_i)\log(1-\sigma(x_i^\top w))]$ 推导梯度与 Hessian，并说明何时 Hessian 正定、为何完全分离时无有限 MLE。  
   *答案要点*：$\partial\ell/\partial z=\sigma(z)-y$，故 $\nabla L=X^\top(p-y)$，$\nabla^2L=X^\top\operatorname{diag}(p_i(1-p_i))X\succeq0$；满秩且 $p_i\notin\{0,1\}$ 时正定。若存在 $w$ 使所有 $y_iw^\top x_i>0$，沿 $tw$ 缩放使 $L(tw)\to0$ 但每个有限 $t$ 都有正损失，故无有限极小点；需惩罚或 Firth 修正。
3. **计算题**：在正交设计下 $X^\top y=(1.2,-0.4,0.7)$，分别取 $\lambda_1=0.5$ 的 Lasso 与 $\lambda=0.5$ 的岭回归，求系数；若 $X$ 的奇异值为 $(4,2,1)$、岭参数 $\lambda=3$，求收缩因子与有效自由度。  
   *答案要点*：Lasso 软阈值得 $(0.7,0,0.2)$；岭回归（目标含 $\lambda/2$）得 $(1.2, -0.4,0.7)/1.5=(0.8,-0.2667,0.4667)$。收缩因子 $16/19,\,4/7,\,1/4$，有效自由度 $df=16/19+4/7+1/4\approx0.8421+0.5714+0.25=1.6635$。
4. **诊断题**：你在一个二分类任务上发现逻辑回归训练集准确率 99%、验证集 73%，且某些特征系数符号与业务直觉相反；同时特征间相关系数很高。列出至少三种诊断与改进方案，并说明各自代价。  
   *答案要点*：先查数据泄漏与划分；检查完全/准完全分离与共线性（VIF、条件数），用 L2/Elastic Net 稳定系数；增加正则化并交叉验证；检查特征缩放与截距惩罚；用校准曲线/阈值调整评估概率；若需稀疏解释，用稳定性选择或分组特征而非直接相信单次 Lasso。
5. **设计题**：在大模型训练数据的多语言质量过滤中，你要在「线性/逻辑回归 + 词袋特征」与「微调编码器」之间选择。请给出决策标准、离线评估设计与上线监控要点。  
   *答案要点*：看数据规模、标注预算、吞吐/延迟/成本、分布漂移、可解释与审计要求；用时间与语言分层划分避免泄漏，报告置信区间与校准（[评估误差棒](source:errorbars-2024)）；上线监控特征漂移、类别先验变化、少数语言子群召回，保留人工抽检与模型版本回滚；不要把离线平均 F1 当作唯一标准。

## 参考资料与覆盖检查

- Hastie, Tibshirani & Friedman, *The Elements of Statistical Learning*（2nd ed., 2009）：第 3、4、7 章涵盖最小二乘、逻辑回归、正则化路径与模型评估（[esl](source:esl)）。
- Stanford CS229 课程讲义：最小二乘、逻辑回归、牛顿法与 GLM 的推导（[cs229](source:cs229)）。
- DataComp-LM：大模型数据配比与 fastText 质量分类器基线（[dclm-2024](source:dclm-2024)，arXiv 预印本）。
- RegMix：用小规模实验回归预测预训练数据配比（[regmix-2024](source:regmix-2024)，arXiv 预印本）。
- OOM@GermEval 2026 共享任务：经典 ML、现代编码器与少样本 LLM 的文本分类对比（[nlp-textclass-llm-2026](source:nlp-textclass-llm-2026)，KONVENS 2026 同行评议）。

**覆盖检查。** 本单元覆盖知识数据中的四个要点：① 最小二乘、正规方程与几何投影——见「推导一」「示例一」；② 逻辑回归的对数似然与梯度推导——见「推导二」「示例三」；③ L2 收缩、L1 稀疏与弹性网——见「推导三」「示例二」与对比表；④ 基函数展开、多项式特征与偏差–方差取舍——见「推导四」与误区。与相邻单元的边界：[支持向量机、间隔与核技巧](unit:fnd.ml.classical.svm-kernel) 接过「核化的线性模型」，本单元不展开对偶与 RKHS；文本特征、TF-IDF 与朴素贝叶斯文本分类归 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass)；评估指标与校准归 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)；过参数化与双下降归 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization)。版本复核日期为 2026-12-23。
