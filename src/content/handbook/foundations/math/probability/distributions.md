---
uid: fnd.math.probability.distributions
kind: unit
title: 随机变量、分布与矩
description: 从公理化定义出发梳理 PMF、PDF、CDF、期望方差协方差与常见分布族，证明协方差矩阵的半正定与正定条件，并推导指数族的矩母函数与高斯条件分布。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

训练一个语言模型时：下一个 token 是 50,000 维的类别变量；样本损失是重尾连续变量；dropout 保留率是 $[0,1]$ 内的比例；嵌入近似服从多维高斯分布但协方差常常奇异。**建模的第一步是回答“这个量取值的概率规律是什么、它有哪些矩、变换后属于什么分布族”**。若把比例当高斯、奇异协方差当可逆、不相关当独立，后续似然与不确定性估计都会建立在错误假设上。

本单元结束时，你应能：

- 准确定义随机变量、CDF、PMF、PDF，以及期望、方差、协方差矩阵与相关系数；
- 写出伯努利、类别（categorical）、高斯、泊松、Beta、Dirichlet、Student-t、Laplace 与 Gamma 分布的参数、密度或概率质量函数及常用矩；
- 证明协方差矩阵必为半正定并给出“满秩/非退化时才正定”的条件，把常见分布写成指数族形式，解释自然参数、对数配分函数与充分统计量；
- 计算边缘与条件高斯分布，区分独立、条件独立与不相关。

先修是 [微积分与最优化基础](topic:fnd.math.calculus) 中的积分与多元微分，以及 [线性代数与矩阵分析](topic:fnd.math.linear) 中的正定矩阵、特征值与 Cholesky 分解。若对半正定与正定的区别不熟，请先回顾 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms) 与主题页 [概率论与统计推断](topic:fnd.math.probability)。

## 先修与直觉

把概率想象成质量：离散随机变量的 PMF 是每个点上的质量块，连续随机变量的 PDF 是质量密度，CDF 是从左端累积到 $x$ 的总质量。期望是质量分布的质心，方差是绕质心的转动惯量，协方差矩阵描述多个坐标如何一起倾斜；对二维变量，协方差矩阵的等高线是一圈椭圆，其特征向量是椭圆主轴、特征值是轴长的平方。**协方差矩阵只能是半正定，因为任何方向上的投影方差都不可能为负**；椭圆退化成一条线段或一个点时，矩阵就是奇异的。

边界是：它只依赖前两阶矩，抓不住重尾极端事件；密度可大于 1；不相关不排除非线性依赖；随机变量是一次抽样，分布是可重复规律。

## 定义、符号与假设

**随机变量与分布函数。** 给定概率空间 $(\Omega,\mathcal{F},\mathbb{P})$，随机变量是可测映射 $X:\Omega\to\mathbb{R}$，其累积分布函数（CDF）为

$$
F_X(x)=\mathbb{P}(X\le x),\qquad x\in\mathbb{R}.
$$

$F_X$ 单调不减、右连续且两端极限为 $0,1$。若 $X$ 取可数多个值，称离散型，概率质量函数（PMF）为

$$
p_X(x_k)=\mathbb{P}(X=x_k),\qquad \sum_k p_X(x_k)=1.
$$

若存在非负可积函数 $f_X$ 使 $F_X(x)=\int_{-\infty}^x f_X(t)\,dt$，称连续型，$f_X$ 为概率密度函数（PDF），满足 $\int_{\mathbb{R}} f_X(x)\,dx=1$。PDF 的值不是概率（可大于 1），连续型变量取单点的概率为 0，只对集合积分。

**矩与协方差。** 对满足相应可积性的随机变量，定义

$$
\mathbb{E}[X]=\sum_x x\,p_X(x)
\quad\text{或}\quad
\mathbb{E}[X]=\int_{\mathbb{R}} x f_X(x)\,dx,
$$

$$
\operatorname{Var}(X)=\mathbb{E}\big[(X-\mathbb{E}[X])^2\big]
=\mathbb{E}[X^2]-\mathbb{E}[X]^2 .
$$

对随机向量 $X\in\mathbb{R}^d$，均值 $\mu=\mathbb{E}[X]$，协方差矩阵

$$
\Sigma=\operatorname{Cov}(X)=\mathbb{E}\big[(X-\mu)(X-\mu)^\top\big]\in\mathbb{R}^{d\times d},
\qquad \Sigma_{ij}=\operatorname{Cov}(X_i,X_j).
$$

对非零方差变量，相关系数 $\rho_{ij}=\Sigma_{ij}/\sqrt{\Sigma_{ii}\Sigma_{jj}}\in[-1,1]$。对常数矩阵 $A\in\mathbb{R}^{m\times d}$ 与向量 $b\in\mathbb{R}^m$，

$$
\mathbb{E}[AX+b]=A\mu+b,\qquad
\operatorname{Cov}(AX+b)=A\Sigma A^\top .
$$

**独立、条件概率与条件独立。** 事件 $A,B$ 独立指 $\mathbb{P}(A\cap B)=\mathbb{P}(A)\mathbb{P}(B)$；随机变量独立等价于联合 CDF 分解为边缘之积，或在有密度时 $f_{X,Y}(x,y)=f_X(x)f_Y(y)$。对 $\mathbb{P}(B)>0$，

$$
\mathbb{P}(A\mid B)=\frac{\mathbb{P}(A\cap B)}{\mathbb{P}(B)}.
$$

条件密度 $f_{X\mid Y}(x\mid y)=f_{X,Y}(x,y)/f_Y(y)$；条件期望 $\mathbb{E}[X\mid Y=y]=\int x f_{X\mid Y}(x\mid y)\,dx$ 满足全期望公式 $\mathbb{E}[\mathbb{E}[X\mid Y]]=\mathbb{E}[X]$。称 $X$ 与 $Y$ 在给定 $Z$ 下条件独立，若

$$
p(x,y\mid z)=p(x\mid z)\,p(y\mid z)
$$

对所有使 $p_Z(z)>0$ 的 $z$ 成立。

**假设。** 下文默认涉及期望与协方差时相应二阶矩有限；涉及密度时关于 Lebesgue 测度存在。二阶矩不存在时协方差与相关系数无定义，不能照搬公式。

## 推导：协方差结构、指数族与条件高斯

### 1. 协方差矩阵为什么半正定，何时正定

对任意 $a\in\mathbb{R}^d$，由双线性性，

$$
a^\top\Sigma a
=\mathbb{E}\big[a^\top(X-\mu)(X-\mu)^\top a\big]
=\mathbb{E}\big[(a^\top(X-\mu))^2\big]\ge 0.
$$

因此 $\Sigma$ 必为对称半正定矩阵，特征值全部非负。进一步，$\Sigma$ 正定（即对一切 $a\ne0$ 有 $a^\top\Sigma a>0$）等价于 $\Sigma$ 满秩 $\operatorname{rank}(\Sigma)=d$，也等价于不存在非零 $a$ 使 $a^\top X$ 几乎必然为常数（支撑不落在真仿射超平面内，分量无确定性线性关系）。

例如取 $Z\sim N(0,1)$，令 $X=(Z,Z)^\top$，则

$$
\Sigma=\begin{pmatrix}1&1\\1&1\end{pmatrix},
$$

它半正定（特征值 $2,0$）但不满秩，因此不是正定矩阵；$X$ 的支撑只在直线 $x_1=x_2$ 上，关于二维 Lebesgue 测度没有密度。实际数据中，存在精确共线性或样本数 $n<d$ 时，经验协方差 $\frac1n\sum_i(x_i-\bar x)(x_i-\bar x)^\top$ 的秩至多为 $\min(n-1,d)$，必然奇异；PCA、岭回归与协方差估计都必须处理这种退化。

若 $\Sigma$ 正定，存在 Cholesky 分解 $\Sigma=LL^\top$ 与特征分解 $\Sigma=Q\Lambda Q^\top$。取 $Z\sim N(0,I_d)$，则 $X=\mu+LZ\sim N(\mu,\Sigma)$。更一般地，$X\sim N(\mu,\Sigma)$ 且 $A$ 行满秩时 $AX+b\sim N(A\mu+b,A\Sigma A^\top)$；若 $A\Sigma A^\top$ 奇异，像分布退化到子空间。边缘化是取 $A$ 为坐标选择矩阵的特例：高斯向量的任意子向量仍为高斯。

### 2. 条件高斯分布的推导

把高斯向量 $X=(X_1,X_2)$ 按协方差分块 $\Sigma=\begin{pmatrix}\Sigma_{11}&\Sigma_{12}\\ \Sigma_{21}&\Sigma_{22}\end{pmatrix}$，均值 $\mu=(\mu_1,\mu_2)$，假定 $\Sigma_{22}\succ 0$。记 $M=\Sigma_{11}-\Sigma_{12}\Sigma_{22}^{-1}\Sigma_{21}$ 与 $B=\Sigma_{12}\Sigma_{22}^{-1}$。分块求逆（Schur 补）给出 $\Sigma^{11}=M^{-1}$ 与 $\Sigma^{12}=-M^{-1}B$，于是联合密度中与 $x_1$ 有关的部分为

$$
-\frac12(x_1-\mu_1)^\top M^{-1}(x_1-\mu_1)
+(x_1-\mu_1)^\top M^{-1}B(x_2-\mu_2)+\text{const}.
$$

对 $x_1$ 配方（令 $\delta=B(x_2-\mu_2)$）：

$$
-\frac12(x_1-\mu_1-\delta)^\top M^{-1}(x_1-\mu_1-\delta)+\text{const}.
$$

条件密度是 $x_1$ 的高斯密度，因此

$$
X_1\mid X_2=x_2\ \sim\
N\!\Big(\mu_1+\Sigma_{12}\Sigma_{22}^{-1}(x_2-\mu_2),\;
\Sigma_{11}-\Sigma_{12}\Sigma_{22}^{-1}\Sigma_{21}\Big).
$$

条件均值关于 $x_2$ 线性，条件协方差与 $x_2$ 无关；$\Sigma_{22}$ 奇异时改用 Moore–Penrose 伪逆并在支撑上解释。

### 3. 指数族的对数配分函数与矩

设自然的指数族形式为

$$
p(x\mid\eta)=h(x)\exp\!\big(\eta^\top T(x)-A(\eta)\big),
\qquad
A(\eta)=\log\int h(x)\exp\!\big(\eta^\top T(x)\big)\,dx,
$$

其中 $\eta$ 为自然参数，$T(x)$ 为充分统计量，$h(x)$ 为基础测度，$A$ 为对数配分函数（在 $A<\infty$ 的自然参数空间 $\mathcal{H}$ 上凸）。对 $\eta$ 求梯度与 Hessian：

$$
\nabla_\eta A(\eta)
=\frac{\int T(x)h(x)e^{\eta^\top T(x)}dx}{\int h(x)e^{\eta^\top T(x)}dx}
=\mathbb{E}_\eta[T(X)],
$$

$$
\nabla_\eta^2 A(\eta)
=\operatorname{Cov}_\eta(T(X))\succeq 0.
$$

即 $A$ 的梯度给出充分统计量均值、Hessian 给出其协方差。对样本 $x_1,\dots,x_n$，对数似然为

$$
\ell(\eta)=\eta^\top\sum_{i=1}^n T(x_i)-nA(\eta)+\sum_{i=1}^n\log h(x_i),
$$

它关于 $\eta$ 凹（$-A$ 凹）；若 $T$ 最小充分且 $\mathcal{H}$ 有内点则严格凹，矩匹配方程 $\nabla A(\eta)=\frac1n\sum_i T(x_i)$ 给出唯一 MLE：

| 分布 | 自然参数 $\eta$ | 充分统计量 $T(x)$ | $A(\eta)$ |
| --- | --- | --- | --- |
| 伯努利 $p$ | $\log\frac{p}{1-p}$ | $x\in\{0,1\}$ | $\log(1+e^\eta)$ |
| 类别分布 $p_1,\dots,p_K$ | $\eta_k=\log p_k$（去掉冗余参考类） | one-hot $e_x\in\{0,1\}^K$ | $\log\sum_{k=1}^K e^{\eta_k}$ |
| 泊松 $\lambda$ | $\log\lambda$ | $x\in\mathbb{N}$ | $e^\eta$ |
| 高斯 $N(\mu,\sigma^2)$ | $(\mu/\sigma^2,\,-1/(2\sigma^2))$ | $(x,x^2)$ | $\frac{\eta_1^2}{-4\eta_2}-\frac12\log(-2\eta_2)$ |
| Beta $\alpha,\beta$ | $(\alpha-1,\beta-1)$ | $(\log x,\log(1-x))$ | $\log B(\alpha,\beta)$ |

类别分布用 $K$ 个 logits 时有 one-hot 冗余：$\sum_k p_k=1$ 使 $\eta$ 只能确定到差一个常数，称过完备参数化；令 $\eta_K=0$ 得最小参数化。指数族统一了常见分布，但不穷尽所有分布：端点未知的 $U[0,\theta]$ 不属于正则指数族。

## 算法流程与复杂度

计算边缘或条件分布用基于 Cholesky 的流程，避免显式求逆。

```text
输入: μ (d维), Σ (d×d 对称), 指标集合 A, B（A∪B={1..d}），观测 x_B
1. 检查 Σ 对称且特征值/Cholesky 主元非负；若奇异，先投影到非零特征子空间
2. 取子块 Σ_AA, Σ_AB, Σ_BB, μ_A, μ_B
3. 对 Σ_BB 做 Cholesky: Σ_BB = L L^T        // 需 Σ_BB ≻ 0
4. 解 L y = x_B − μ_B; 解 L^T z = y        // z = Σ_BB^{-1}(x_B − μ_B)
5. μ_{A|B} = μ_A + Σ_AB z
6. 解 L W = Σ_BA                           // W = L^{-1}Σ_BA
7. Σ_{A|B} = Σ_AA − W^T W
8. 返回 μ_{A|B}, Σ_{A|B}；边缘分布直接取 (μ_A, Σ_AA)
```

复杂度：Cholesky 为 $O(d_B^3)$，三角求解 $O(d_B^2)$，条件均值 $O(d_A d_B)$，条件协方差 $O(d_A d_B^2+d_A^2d_B)$，空间 $O(d^2)$；只做边缘化仅需 $O(d_A^2)$ 切片。数值上应使用 Cholesky/特征分解而非显式求逆 $\Sigma^{-1}$；当 $\Sigma_{22}$ 条件数大时，经 $L$ 求解的误差会放大，可正则化 $\Sigma_{22}+\varepsilon I$ 或在低秩子空间计算。

## 手算示例

### 例 1：二维协方差的正定性、相关性与条件分布

取

$$
\Sigma=\begin{pmatrix}4&2\\2&3\end{pmatrix},\qquad \mu=(0,0)^\top .
$$

先看正定性：顺序主子式 $\Delta_1=4>0$，$\Delta_2=\det\Sigma=4\cdot3-2\cdot2=8>0$，故 $\Sigma\succ0$。特征值满足 $\lambda^2-7\lambda+8=0$，即

$$
\lambda_{1,2}=\frac{7\pm\sqrt{49-32}}{2}=\frac{7\pm\sqrt{17}}{2}
\approx 5.5616,\ 1.4384,
$$

均大于 0，与正定一致。相关系数

$$
\rho_{12}=\frac{2}{\sqrt{4\cdot3}}=\frac1{\sqrt3}\approx0.5774.
$$

现在给定 $X_2=2$，求 $X_1\mid X_2=2$。由公式

$$
\mathbb{E}[X_1\mid X_2=2]=0+\frac{2}{3}\cdot 2=\frac43,
$$

$$
\operatorname{Var}(X_1\mid X_2=2)=4-\frac{2\cdot2}{3}=4-\frac43=\frac83\approx2.6667.
$$

因此 $X_1\mid X_2=2\sim N(4/3,\,8/3)$。条件均值斜率为 $\Sigma_{12}/\Sigma_{22}=2/3$，条件方差 $8/3<4$，符合“观测到 $X_2$ 降低 $X_1$ 的不确定性”。

### 例 2：Beta 分布的矩与形状

设 $X\sim\operatorname{Beta}(\alpha,\beta)$，密度 $f(x)=\frac{1}{B(\alpha,\beta)}x^{\alpha-1}(1-x)^{\beta-1}$，$x\in[0,1]$，其中 $B(\alpha,\beta)=\frac{\Gamma(\alpha)\Gamma(\beta)}{\Gamma(\alpha+\beta)}$。由 Beta 函数递推 $B(\alpha+1,\beta)=\frac{\alpha}{\alpha+\beta}B(\alpha,\beta)$ 得

$$
\mathbb{E}[X]=\frac{\alpha}{\alpha+\beta},\qquad
\mathbb{E}[X^2]=\frac{\alpha(\alpha+1)}{(\alpha+\beta)(\alpha+\beta+1)},
$$

故

$$
\operatorname{Var}(X)=\frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}.
$$

取 $\alpha=\beta=2$，均值 $1/2$，方差 $\frac{4}{16\cdot5}=\frac1{20}=0.05$，众数 $1/2$；均匀分布 $\operatorname{Beta}(1,1)$ 的方差为 $1/12\approx0.0833$，可见 $\operatorname{Beta}(2,2)$ 更集中在 $1/2$ 附近。

### 例 3：离散与指数族快速复算

- **类别分布**：$p=(0.5,0.3,0.2)$，则 $\mathbb{P}(X=3)=0.2$。若用 one-hot 表示，$\mathbb{E}[X]=(0.5,0.3,0.2)^\top$，$\operatorname{Cov}(X)=\operatorname{diag}(p)-pp^\top$，矩阵秩至多为 $K-1=2$，因为三个分量之和恒为 1，协方差必然奇异。
- **伯努利指数族**：取 $p=0.7$，自然参数 $\eta=\log\frac{0.7}{0.3}=\log(7/3)\approx0.8473$，$A(\eta)=\log(1+e^\eta)\approx1.2040$，$\nabla A=0.7$，$\nabla^2A=0.7\cdot0.3=0.21$，正好等于 $p(1-p)$。这验证了“梯度给均值、Hessian 给方差”。

### 例 4：Student-t 与 Laplace 的重尾

取 $t_\nu$ 分布（位置 0、尺度 1），其密度为

$$
f(x)=\frac{\Gamma((\nu+1)/2)}{\sqrt{\nu\pi}\,\Gamma(\nu/2)}
\Big(1+\frac{x^2}{\nu}\Big)^{-(\nu+1)/2}.
$$

当 $\nu>2$ 时方差为 $\nu/(\nu-2)$；$1<\nu\le 2$ 时方差无穷；$\nu\le1$ 时均值不存在（$\nu=1$ 为 Cauchy）。Laplace 尾部按指数衰减，厚于高斯的平方指数尾而薄于 Student-t 的多项式尾。

## 变体、比较与权衡

| 分布 | 参数与取值 | PMF 或 PDF | 均值 | 方差 | 典型建模场景 |
| --- | --- | --- | --- | --- | --- |
| 伯努利 | $p\in[0,1]$，$x\in\{0,1\}$ | $p^x(1-p)^{1-x}$ | $p$ | $p(1-p)$ | 二分类标签、单次成功 |
| 类别（categorical） | $p_k\ge0,\sum_k p_k=1$，$x\in\{1,\dots,K\}$ | $\prod_k p_k^{\mathbf{1}[x=k]}$ | 无自然标量均值 | 协方差 $\operatorname{diag}(p)-pp^\top$ | 下一个 token、多分类 |
| 高斯 | $\mu\in\mathbb{R}^d,\ \Sigma\succ0$（奇异时无 Lebesgue 密度，见推导 1） | $(2\pi)^{-d/2}\det(\Sigma)^{-1/2}e^{-\frac12(x-\mu)^\top\Sigma^{-1}(x-\mu)}$ | $\mu$ | $\Sigma$ | 加性噪声、嵌入、线性模型 |
| 泊松 | $\lambda>0$，$x\in\mathbb{N}$ | $e^{-\lambda}\lambda^x/x!$ | $\lambda$ | $\lambda$ | 单位时间/区域计数 |
| Beta | $\alpha,\beta>0$，$x\in[0,1]$ | $\frac{x^{\alpha-1}(1-x)^{\beta-1}}{B(\alpha,\beta)}$ | $\frac{\alpha}{\alpha+\beta}$ | $\frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}$ | 比例先验、校准概率 |
| Dirichlet | $\alpha\in\mathbb{R}_+^K$，$x\in\Delta^{K-1}$ | $\frac{1}{B(\alpha)}\prod_k x_k^{\alpha_k-1}$ | $\alpha_k/\alpha_0$ | $\frac{\alpha_k(\alpha_0-\alpha_k)}{\alpha_0^2(\alpha_0+1)}$，奇异 | 类别分布参数的先验 |
| Student-t | $\nu>0,\mu,\sigma$ | 见例 4 | $\mu$（$\nu>1$） | $\frac{\nu}{\nu-2}\sigma^2$（$\nu>2$） | 稳健回归、重尾误差 |
| Laplace | $\mu\in\mathbb{R},b>0$ | $\frac{1}{2b}e^{-\vert x-\mu\vert /b}$ | $\mu$ | $2b^2$ | 稀疏先验、L1 正则对应 |

**高斯、Laplace、Student-t 的取舍。** 高斯有闭式边缘与条件分布，但对离群点敏感；Laplace 的对数密度对应绝对损失（L1 稀疏先验）；Student-t 可看成方差随机的高斯混合，自由度 $\nu$ 控制尾部厚度，$\nu\to\infty$ 退化为高斯，适合强噪声场景但矩可能不存在、边缘计算更复杂。选择应依据损失、尾部与是否需要闭式推断。

**独立、条件独立、不相关对照。**

| 概念 | 定义 | 与其它概念的关系 | 反例 |
| --- | --- | --- | --- |
| 不相关 | $\operatorname{Cov}(X,Y)=0$ | 联合高斯时与独立等价；一般情形仅是独立必要条件 | $X\in\{-1,0,1\}$ 均匀，$Y=X^2$，协方差 0 但依赖 |
| 独立 | $p(x,y)=p(x)p(y)$ | 独立必不相关；联合高斯时二者等价 | 上述 $X,Y$ 不独立 |
| 条件独立 | $p(x,y\mid z)=p(x\mid z)p(y\mid z)$ | 不蕴含边缘独立，边缘独立也不蕴含条件独立 | $Z=X\oplus Y$（$X,Y$ 独立硬币）给边缘独立但条件依赖；$X=Y=Z$ 给条件独立但边缘依赖 |

## 误区、反例与局限

1. **“协方差矩阵是正定的。”** 错，只能是半正定。$X=(Z,Z)$ 给 $\Sigma=\begin{pmatrix}1&1\\1&1\end{pmatrix}$ 半正定不满秩；类别 one-hot 的协方差秩至多 $K-1$；样本协方差在 $n<d$ 时秩至多 $n-1$。只有非退化、分量无确定性线性关系时才正定。
2. **“不相关就是独立。”** 仅对联合高斯成立。$X$ 均匀取 $\{-1,0,1\}$、$Y=X^2$ 时 $\operatorname{Cov}(X,Y)=\mathbb{E}[X^3]=0$，但 $Y$ 完全由 $X$ 决定。
3. **“密度值大就是概率大。”** PDF 不是概率。$\sigma=0.1$ 的一维高斯在 $x=0$ 处密度约 $1/(0.1\sqrt{2\pi})\approx3.989>1$，但单点概率为 0。只有积分区间上的面积才是概率。
4. **“独立与条件独立互推。”** 两者都不蕴含对方：令 $X,Y$ 独立公平硬币、$Z=X\oplus Y$，则 $X,Y$ 边缘独立但给定 $Z$ 后 $Y=Z\oplus X$，条件依赖；令 $Z$ 为公平硬币且 $X=Y=Z$，则给定 $Z$ 后 $X,Y$ 条件独立（都等于确定常数），但边缘完全相关。
5. **“类别分布与多项式分布是一回事。”** 类别分布是一次抽取取 $K$ 类之一，输出 one-hot 向量（各分量和为 1）；多项式分布是 $n$ 次独立类别抽取的计数（各分量和为 $n$）。中文应使用“类别分布（categorical）”，不要写成“范畴分布”。
6. **“Student-t 与 Laplace 可以随便用方差公式。”** $t_\nu$ 在 $\nu\le2$ 时方差不存在，$\nu\le1$ 时均值不存在；用样本方差或二阶矩方法处理这类分布会给出误导性结论。类似地，Cauchy 的大数定律不成立，样本均值不收敛。

## 前沿与开放问题

- **分布假设在偏移下的系统化刻画。** 经典建模假设训练与测试同分布；2026 年的综述统一讨论了协变量偏移、标签偏移、概念偏移与基础模型时代的表征偏移（[Khan–Syed 2026](source:khan-2026-shift-survey)，预印本综述）。哪些矩在何种偏移下可迁移、何时必须重估协方差或尾部参数，仍待回答。
- **重尾与一般分布下的过参数化估计。** 针对一般范数与重尾分布的良性过拟合研究表明，估计量的极限行为随数据分布与范数显著变化（[Barzilai–Shamir 2026](source:benign-overfit-general-2026)，预印本）。LLM 嵌入与损失若普遍重尾，如何选取数值稳定又捕捉尾部的分布族仍缺少统一理论。

## 自测与面试追问

1. **概念题**：为什么任意随机向量的协方差矩阵必为半正定？何时可以断言正定？  
   *答案要点*：$a^\top\Sigma a=\operatorname{Var}(a^\top X)\ge0$；正定等价于 $\Sigma$ 满秩，也等价于支撑不落在真仿射超平面内。
2. **推导题**：从指数族形式推出 $\nabla A=\mathbb{E}[T(X)]$ 与 $\nabla^2A=\operatorname{Cov}(T(X))$，并说明对数似然的凹性。  
   *提示*：对归一化积分求导；对数似然 Hessian 为 $-n\nabla^2A\preceq0$，最小参数化下严格负定。
3. **计算题**：设 $\Sigma=\begin{pmatrix}4&2\\2&3\end{pmatrix}$，$\mu=0$，求 $X_1\mid X_2=2$ 的均值与方差，并解释条件方差为何小于边缘方差。  
   *答案*：均值 $4/3$，方差 $8/3$；观测 $X_2$ 解释了 $X_1$ 的部分方差。
4. **应用/设计题**：50,000 类别的 token 预测若直接建稠密协方差模型会遇到什么问题？应改用哪些结构化分布？  
   *要点*：one-hot 协方差 $\operatorname{diag}(p)-pp^\top$ 秩至多 $K-1$ 且存储 $O(K^2)$；可用 softmax 参数化、低秩/块结构或条件独立，但要意识到近似丢弃类别相关性。

## 参考资料与覆盖检查

- Kevin P. Murphy, *Probabilistic Machine Learning: An Introduction*（2022）：概率分布、指数族、协方差与高斯变换（[murphy-pml1](source:murphy-pml1)）。
- Christopher M. Bishop, *Pattern Recognition and Machine Learning*（2006）：Beta/Dirichlet、指数族与条件高斯（[bishop-prml](source:bishop-prml)）。
- Roman Vershynin, *High-Dimensional Probability*（2018）：协方差与样本协方差的高维性质（[vershynin-hdp](source:vershynin-hdp)）。

**覆盖检查。** 已覆盖：① PMF、PDF、CDF 与矩定义（定义节、例 1–2）；② 伯努利、类别、高斯、泊松、Beta/Dirichlet 与指数族，并补 Student-t、Laplace、Gamma（对照表、例 2–4、推导 3）；③ 边缘、条件分布、独立/条件独立（条件高斯、对照表）；④ 协方差半正定与满秩正定条件、相关性、高斯变换（推导 1–2、例 1）；⑤ 指数族充分统计量、对数配分函数与自然参数（推导 3、例 3）。边界：参数估计见 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)，共轭后验见 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning)，高维结构见 [高维概率与随机矩阵](topic:fnd.math.highdim)。
