---
uid: fnd.math.linear.spaces-norms
kind: unit
title: 向量空间、范数与内积
description: 从向量范数、内积与算子范数建立表示空间、半正定锥与子空间投影的几何语言，推导对偶范数与低秩正则化的关系，并用手算例子核对定义。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要向量空间、范数与内积

表示学习需要回答三类几何问题：两个嵌入有多相似？一个线性层最多把输入放大多少？协方差或 Hessian 在什么条件下“合法”？检索用余弦相似度比较嵌入，正则化用 $\ell_1$ 或 $\ell_2$ 惩罚参数，注意力 logits 幅度与线性层 Lipschitz 常数由算子范数控制，半正定锥与 Loewner 序则支撑优化和核方法。它们共享同一套语言：向量空间给出基与线性组合，范数度量大小，内积给出角度与正交性，矩阵范数把大小推广到线性映射，对偶范数刻画“用另一几何测量”的最优性条件。学完本单元，你应能

- 写出 $\ell_1$、$\ell_2$、$\ell_\infty$ 范数与内积，解释单位球几何如何影响稀疏性与鲁棒性；
- 区分半正定与正定矩阵，用二次型或特征值判断，并解释 Mahalanobis 距离与白化；
- 推导谱范数、核范数、Frobenius 范数的关系，证明谱范数与核范数互为对偶；
- 用修正 Gram–Schmidt 构造标准正交基，写出正交投影矩阵并说明成立条件；
- 说明半正定锥与 Loewner 序在优化、核方法与注意力稳定性分析中的作用。

先修是实数域线性代数。矩阵分解见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)，梯度与 Hessian 见 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)，模块导航见 [线性代数与矩阵分析](topic:fnd.math.linear)。

## 先修与直觉：长度、角度与算子几何

把向量看成箭头：范数给长度，内积编码长度与夹角，正交即夹角 $90^\circ$。矩阵 $A:\mathbb{R}^n\to\mathbb{R}^m$ 把单位球映成椭球，谱范数是椭球最长半轴，核范数是半轴之和，Frobenius 范数是元素平方和的平方根；投影把向量“照”到子空间上，使残差正交。

范数不唯一：$\ell_2$ 单位球是圆，$\ell_1$ 是菱形，$\ell_\infty$ 是正方形。菱形在坐标轴有尖角，线性目标等值线碰到尖角时最优解倾向落在坐标轴上，这是 $\ell_1$ 正则化稀疏性的几何来源；圆光滑严格凸，$\ell_2$ 正则化通常只缩小系数而不精确置零。边界是：这只是几何倾向，不保证任何数据上都唯一稀疏；余弦相似度忽略长度，也不是距离。下文默认有限维实向量空间、欧氏内积与标准基，矩阵均为实矩阵。

## 定义、符号与假设

**基与内积。** 向量 $x\in\mathbb{R}^n$ 用列向量表示。若 $v_1,\dots,v_n$ 线性无关且张成全空间，称为一组基。欧氏内积与 $\ell_2$ 范数为

$$
\langle x,y\rangle=x^\top y=\sum_{i=1}^n x_i y_i,\qquad \|x\|_2=\sqrt{x^\top x}.
$$

若 $\langle x,y\rangle=0$ 称正交；两两正交且单位长度的向量组称为标准正交组；正交矩阵 $Q$ 满足 $Q^\top Q=QQ^\top=I$，保持内积与长度。

**向量范数。** 函数 $\|\cdot\|:\mathbb{R}^n\to\mathbb{R}_{\ge0}$ 满足正定（$\|x\|=0\iff x=0$）、齐次（$\|\alpha x\|=|\alpha|\|x\|$）与三角不等式（$\|x+y\|\le\|x\|+\|y\|$）时称为范数。常用 $\ell_p$ 范数为

$$
\|x\|_p=\Big(\sum_{i=1}^n|x_i|^p\Big)^{1/p}\ (1\le p<\infty),\qquad
\|x\|_\infty=\max_i|x_i|.
$$

$0<p<1$ 的“准范数”不满足三角不等式，不在范数定义内。有限维空间中任意两个范数等价，例如 $\|x\|_\infty\le\|x\|_2\le\sqrt n\|x\|_\infty$ 与 $\|x\|_2\le\|x\|_1\le\sqrt n\|x\|_2$；但常数随维度增长，高维统计中不可忽略，详见 [高维概率与随机矩阵](topic:fnd.math.highdim)。

**算子范数与矩阵范数。** 对 $A\in\mathbb{R}^{m\times n}$ 与 $1\le p,q\le\infty$，诱导的算子范数为

$$
\|A\|_{p\to q}=\sup_{x\ne0}\frac{\|Ax\|_q}{\|x\|_p}=\max_{\|x\|_p=1}\|Ax\|_q.
$$

常用者为

$$
\|A\|_1=\max_j\sum_i|A_{ij}|,\quad
\|A\|_\infty=\max_i\sum_j|A_{ij}|,\quad
\|A\|_2=\sup_{\|x\|_2=1}\|Ax\|_2=\sigma_{\max}(A),
$$

以及 Frobenius 范数 $\|A\|_F=\sqrt{\operatorname{tr}(A^\top A)}$ 与核范数 $\|A\|_*=\sum_i\sigma_i(A)$，其中 $\sigma_1\ge\cdots\ge\sigma_r>0$ 为奇异值。$\|A\|_2$ 又称谱范数。

**对偶范数。** 对向量范数 $\|\cdot\|$，其在对偶配对下的对偶范数定义为 $\|y\|_*=\sup_{\|x\|\le1}y^\top x$。对矩阵空间 $\mathbb{R}^{m\times n}$ 使用 Frobenius 配对 $\langle B,A\rangle=\operatorname{tr}(B^\top A)=\sum_{ij}B_{ij}A_{ij}$，对偶关系定义在矩阵范数之间，而非逐元素范数之间。

**半正定与 Loewner 序。** 对实对称 $A=A^\top$，若对所有 $x$ 有 $x^\top A x\ge0$，称半正定（PSD），记 $A\succeq0$；若对 $x\ne0$ 严格大于零，称正定（PD），记 $A\succ0$。由谱定理 $A=Q\Lambda Q^\top$，故

$$
A\succeq0\iff\lambda_{\min}(A)\ge0,\qquad A\succ0\iff\lambda_{\min}(A)>0.
$$

正定还等价于所有顺序主子式大于零（Sylvester 判据），也等价于存在可逆 $R$ 使 $A=R^\top R$。对称矩阵空间上的 Loewner 序定义为 $A\succeq B\iff A-B\succeq0$；集合 $\mathcal{S}_+^n=\{A\in\mathbb{S}^n:A\succeq0\}$ 是半正定锥，其内部为正定矩阵，边界包含奇异半正定矩阵。以上均假设矩阵对称；非对称矩阵的二次型只依赖 $(A+A^\top)/2$，但其奇异值与非对称部分有关。

## 推导：对偶范数、矩阵范数与投影

### 1. 对偶范数与 Hölder 不等式

设 $1/p+1/q=1$。Hölder 不等式给出

$$
|y^\top x|\le\sum_i|y_i||x_i|\le\|x\|_p\Big(\sum_i|y_i|^q\Big)^{1/q}=\|x\|_p\|y\|_q,
$$

所以 $\|y\|_*\le\|y\|_q$。取 $x_i=\operatorname{sign}(y_i)|y_i|^{q-1}/\|y\|_q^{q-1}$（$1<q<\infty$）得 $\|x\|_p=1$ 且 $y^\top x=\|y\|_q$；$p=1,\infty$ 的边界情形分别取符号向量即可。因此

$$
\|y\|_*=\|y\|_q,\qquad \frac1p+\frac1q=1.
$$

即 $\ell_1$ 与 $\ell_\infty$ 互为对偶，$\ell_2$ 自对偶；几何上这是单位球的极体在 $p,q$ 间互换。例如在 $\|w\|_1\le t$ 约束下，线性目标 $a^\top w$ 的对偶约束正是 $\|a\|_\infty\le\lambda$，这正是 $\ell_1$ 球多面体结构的对偶表现；稀疏恢复还依赖设计矩阵的零空间性质。

### 2. 谱范数、核范数与对偶关系

由 SVD $A=U\Sigma V^\top$，对单位 $x$ 有 $\|Ax\|_2^2=\sum_i\sigma_i^2(v_i^\top x)^2\le\sigma_1^2$，取 $x=v_1$ 取等号，故 $\|A\|_2=\sigma_1$，并有变分表示 $\|A\|_2=\max_{\|u\|_2=\|v\|_2=1}u^\top Av$。谱范数次可乘：$\|AB\|_2\le\|A\|_2\|B\|_2$，因此控制线性层的 Lipschitz 常数。对注意力 logits $S=QK^\top/\sqrt{d_k}$，有 $\|S\|_2\le\|Q\|_2\|K\|_2/\sqrt{d_k}$ 且 $|S_{ij}|\le\|q_i\|_2\|k_j\|_2/\sqrt{d_k}$，这解释了为何归一化 $Q,K$ 或约束谱范数能稳定 softmax 输入。

由迹的循环性与 SVD，$\|A\|_F^2=\sum_i\sigma_i^2$，$\|A\|_*=\sum_i\sigma_i$，故 $\|A\|_2\le\|A\|_F\le\|A\|_*$ 且 $\|A\|_*\le\sqrt r\|A\|_F$。Frobenius 范数是拉直矩阵的 $\ell_2$ 范数，自对偶：$\max_{\|B\|_F\le1}\operatorname{tr}(B^\top A)=\|A\|_F$，等号在 $B=A/\|A\|_F$。

**谱范数与核范数互为对偶。** 对任意 $B$ 与 $A=U\Sigma V^\top$，von Neumann 迹不等式（把 $U^\top BV$ 用 SVD 展开再排序并用 Cauchy–Schwarz）给出

$$
\operatorname{tr}(B^\top A)=\sum_i\sigma_i(A)\,u_i^\top Bv_i
\le\sum_i\sigma_i(A)\sigma_i(B)
\le\|B\|_2\|A\|_*.
$$

取 $B=UV^\top$ 时 $\|B\|_2=1$ 且取等号，故 $\|A\|_*=\max_{\|B\|_2\le1}\operatorname{tr}(B^\top A)$。反过来对 $\|B\|_*\le1$，同一不等式给出 $\operatorname{tr}(B^\top A)\le\|A\|_2$，取 $B=u_1v_1^\top$ 取等号，故 $\|A\|_2=\max_{\|B\|_*\le1}\operatorname{tr}(B^\top A)$。对偶的实践含义：核范数最小化在 SVD 下表现为奇异值软阈值 $\sigma_i\mapsto\max(\sigma_i-\lambda,0)$；谱范数约束则限制最大奇异方向。注意核范数是秩函数的凸松弛，可能产生偏差，也不总能精确恢复最小秩解。

### 3. 半正定锥、二次型与 Mahalanobis 距离

对 $A=A^\top$，令 $A=Q\Lambda Q^\top$、$z=Q^\top x$，则 $x^\top Ax=\sum_i\lambda_i z_i^2$，由此立即得到谱判据：某 $\lambda_i<0$ 时取 $x=q_i$ 得负值；所有 $\lambda_i>0$ 且 $x\ne0$ 时严格为正。若 $A,B\succeq0$，$\alpha,\beta\ge0$，则 $x^\top(\alpha A+\beta B)x\ge0$，所以 $\mathcal{S}_+^n$ 是凸锥。它在 Frobenius 内积下自对偶：若 $Y,X\succeq0$，则 $\operatorname{tr}(Y^\top X)=\operatorname{tr}(Y^{1/2}XY^{1/2})\ge0$；反之若 $Y$ 有负特征值，取 $X=vv^\top\succeq0$ 得 $\operatorname{tr}(Y^\top X)=v^\top Yv<0$。Loewner 序不是全序：$\operatorname{diag}(1,0)$ 与 $\operatorname{diag}(0,1)$ 之差为 $\operatorname{diag}(1,-1)$，不可比较。注意 $A\succeq B$ 不蕴含 $A^2\succeq B^2$ 或逐元素不等式，但保持同余 $C^\top AC\succeq C^\top BC$。

设 $M\succ0$，Mahalanobis 距离定义为

$$
d_M(x,y)=\sqrt{(x-y)^\top M^{-1}(x-y)}.
$$

令 $z=M^{-1/2}x$，则 $d_M(x,y)=\|z_x-z_y\|_2$，即先做可逆线性变换再量欧氏距离，因此满足距离公理。若 $M$ 只是半正定（如协方差奇异），$M^{-1}$ 不存在，应在零特征子空间用伪逆或收缩 $M+\lambda I$，否则距离在该方向爆炸；这也对应 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 中的白化：取 $M=\Sigma$ 并缩放特征方向使协方差成为单位阵。Loewner 序在优化中给出强凸条件 $H\succeq\mu I$，在核方法中对应半正定核矩阵；涉及 $A^{-1}$ 的结论须附加正定性或改用伪逆。

### 4. 正交投影与 Gram–Schmidt

设 $q_1,\dots,q_k$ 标准正交，$Q=[q_1,\dots,q_k]$，$\mathcal{U}=\operatorname{span}\{q_1,\dots,q_k\}$。令

$$
P_{\mathcal{U}}x=QQ^\top x=\sum_{i=1}^k(q_i^\top x)q_i,\qquad r=x-P_{\mathcal{U}}x.
$$

对每个 $q_j$ 有 $q_j^\top r=0$，故 $r\perp\mathcal{U}$。对任意 $u\in\mathcal{U}$，$\|x-u\|_2^2=\|r\|_2^2+\|P_{\mathcal{U}}x-u\|_2^2\ge\|r\|_2^2$，所以 $P_{\mathcal{U}}x$ 是最近点，且

$$
\|r\|_2^2=\|x\|_2^2-\|Q^\top x\|_2^2=\|x\|_2^2-\sum_{i=1}^k(q_i^\top x)^2.
$$

投影矩阵满足 $P^\top=P=P^2$，特征值为 $1$（$k$ 重）与 $0$（$n-k$ 重）。若基 $B$ 不是标准正交，正交投影是 $B(B^\top B)^{-1}B^\top$（要求 $B$ 列满秩），直接写 $BB^\top$ 是错误的。Gram–Schmidt 逐步正交化：$u_j=a_j-\sum_{i<j}(q_i^\top a_j)q_i$，$q_j=u_j/\|u_j\|_2$；修正 Gram–Schmidt（MGS）每步立即从工作向量减去新分量，比经典版本稳定；若 $\|u_j\|_2$ 接近零则说明输入近似线性相关，应报告秩亏或截断。

## 算法流程：修正 Gram–Schmidt 与子空间投影

```text
输入: A = [a_1, ..., a_k] ∈ R^(n×k)，容差 τ > 0
输出: Q ∈ R^(n×k)，上三角 R ∈ R^(k×k)，或报告秩亏
1. 初始化 Q ← 0，R ← 0
2. for j = 1, ..., k:
3.     v ← a_j
4.     for i = 1, ..., j-1:              // 修正 Gram–Schmidt
5.         R[i,j] ← q_i^T v
6.         v ← v − R[i,j] q_i
7.     R[j,j] ← ||v||_2
8.     if R[j,j] ≤ τ: return "rank deficient at j"
9.     q_j ← v / R[j,j]
10. return Q, R
```

时间约 $2nk^2$ 次浮点乘加，空间 $O(nk)$。MGS 的正交性误差约 $O(\epsilon\kappa(A))$（经典 Gram–Schmidt 可差到 $O(\epsilon\kappa(A)^2)$），高精度时可再正交化或改用 Householder QR。已有标准正交基时投影只需 $O(nk)$ 时间；一般基需先 QR 或解正规方程，代价更高且条件数更差。失效条件：列近似相关时 $R_{jj}$ 很小，投影会把噪声方向当真实方向放大；高维稀疏数据上稠密正交化代价大。投影只在给定内积下最优，换加权内积则投影矩阵改变。

## 手算示例：范数、投影与半正定判定

**例 1：向量范数。** 取 $x=(3,-4)^\top$，则 $\|x\|_1=7$、$\|x\|_2=5$、$\|x\|_\infty=4$，满足 $\|x\|_\infty\le\|x\|_2\le\|x\|_1$。取 $y=(1,2)^\top$，$y^\top x=-5$、$\|y\|_2=\sqrt5$，Cauchy–Schwarz 给出 $5\le5\sqrt5$，成立但不取等号（两向量不共线）。

**例 2：余弦相似度不是距离。** 取 $a=(1,0)$、$b=(1,1)$，则 $\cos(a,b)=1/\sqrt2\approx0.707$。余弦对缩放不变（$\cos(2a,b)=\cos(a,b)$），对零向量未定义；若用 $1-\cos$ 作距离，对 $a=(1,0),b=(1,1)/\sqrt2,c=(0,1)$ 有 $d(a,c)=1>d(a,b)+d(b,c)\approx0.586$，三角不等式失效；$\arccos(\cos)$ 才是单位球面的度量。

**例 3：矩阵范数。** 取 $A=\operatorname{diag}(3,4)$，奇异值为 $4,3$，故 $\|A\|_2=4$、$\|A\|_*=7=\max_{\|B\|_2\le1}\operatorname{tr}(B^\top A)$（取 $B=I$）、$\|A\|_F=5$，且 $\|A\|_1=\|A\|_\infty=4$。再取 $C=\begin{pmatrix}3&4\\0&0\end{pmatrix}$：只有一个非零奇异值 $5$，故 $\|C\|_2=\|C\|_*=\|C\|_F=5$，但 $\|C\|_1=4$、$\|C\|_\infty=7$。把 $\|C\|_\infty$ 当作谱范数会高估 $40\%$，说明诱导范数不能混用。

**例 4：投影与正交化。** 取 $q=(1,1)^\top/\sqrt2$、$x=(2,3)^\top$，则 $q^\top x=5/\sqrt2$，

$$
Px=\frac52(1,1)^\top=(2.5,2.5)^\top,\qquad r=(-0.5,0.5)^\top,
$$

$\|r\|_2^2=0.5$，与勾股公式 $13-25/2=0.5$ 一致；$P=qq^\top=\frac12\begin{pmatrix}1&1\\1&1\end{pmatrix}$，$P^2=P=P^\top$，迹为 $1$。对 $v_1=(1,1)$、$v_2=(1,0)$ 做 Gram–Schmidt：$q_1=v_1/\sqrt2$，$v_2-(v_2^\top q_1)q_1=(\frac12,-\frac12)$，归一化得 $q_2=(1,-1)/\sqrt2$。

**例 5：半正定与 Mahalanobis。** 取 $M=\begin{pmatrix}2&1\\1&2\end{pmatrix}$，特征值 $3,1$ 均正，故 $M\succ0$；$x^\top Mx=2x_1^2+2x_1x_2+2x_2^2=(x_1+x_2)^2+x_1^2+x_2^2$。$M^{-1}=\frac13\begin{pmatrix}2&-1\\-1&2\end{pmatrix}$，对 $d=(1,0)^\top$ 有 $d_M(0,d)=\sqrt{2/3}\approx0.816$。取 $N=\begin{pmatrix}1&2\\2&1\end{pmatrix}$，虽元素全正，但特征值为 $3,-1$，$x=(1,-1)$ 给出 $x^\top Nx=-2<0$，是不定的。而 $\operatorname{diag}(1,0)$ 与 $\operatorname{diag}(0,1)$ 之差为 $\operatorname{diag}(1,-1)$，在 Loewner 序下不可比较。

## 变体、比较与权衡

| 范数 | 单位球形状 | 对偶 | 光滑性 | 典型作用与代价 |
| --- | --- | --- | --- | --- |
| $\ell_1$ | 菱形/交叉多面体 | $\ell_\infty$ | 坐标轴处不可微 | 稀疏正则、鲁棒损失；相关特征下不保证唯一稀疏解 |
| $\ell_2$ | 欧氏球 | $\ell_2$ | 除原点外光滑严格凸 | 权重衰减、最小能量解、高斯噪声最小二乘；不产生精确零 |
| $\ell_\infty$ | 立方体 | $\ell_1$ | 非光滑 | 最大坐标误差、鲁棒优化；对单点异常敏感 |
| 核范数 $\Vert \cdot\Vert _*$ | 秩-1 谱范数 $\le1$ 矩阵的凸包 | 谱范数 | 满秩处可微 | 低秩正则、矩阵补全；需 SVD，存在收缩偏差 |

| 矩阵范数 | 定义/计算 | 对偶 | 主要用途 | 局限 |
| --- | --- | --- | --- | --- |
| 诱导 $\Vert \cdot\Vert _1$ | 最大列绝对和 | $\Vert \cdot\Vert _\infty$ | 输入扰动、结构化界 | 不利用低秩结构 |
| 诱导 $\Vert \cdot\Vert _\infty$ | 最大行绝对和 | $\Vert \cdot\Vert _1$ | 元素最大误差 | 可能远大于谱范数 |
| 谱范数 $\Vert \cdot\Vert _2$ | $\sigma_{\max}$，幂迭代近似 | 核范数 | Lipschitz 常数、谱归一化 | 精确计算需 SVD；只控最大奇异方向 |
| 核范数 $\Vert \cdot\Vert _*$ | $\sum_i\sigma_i$ | 谱范数 | 低秩凸松弛、矩阵补全 | 有偏；不总能恢复最小秩解 |
| Frobenius $\Vert \cdot\Vert _F$ | 元素平方和开方 | 自身 | 权重衰减、最小二乘误差 | 与秩无关，对大奇异值不敏感 |

## 成立条件、反例与常见误区

1. **“元素全为正就半正定。”** $N=\begin{pmatrix}1&2\\2&1\end{pmatrix}$ 特征值 $3,-1$，$x=(1,-1)$ 给出 $x^\top Nx=-2$。半正定是二次型/特征值条件，不是元素符号条件；矩阵对称也不充分。
2. **“半正定等于正定。”** 样本数少于特征数或特征共线时协方差半正定但奇异，存在 $x\ne0$ 使 $x^\top\Sigma x=0$，此时 $\Sigma^{-1}$ 不存在，Mahalanobis 距离和白化必须用伪逆、截断或加 $\lambda I$；把半正定当正定会导致除零式不稳定。
3. **“$\ell_1$ 一定给出稀疏唯一解。”** 尖角只说明一般位置下倾向顶点；若特征完全共线或零空间不含稀疏方向，最优解可能不唯一或不稀疏；Lasso 的精确稀疏性依赖设计矩阵条件。反过来 $\ell_2$ 虽不精确置零，很多系数接近零时也近似稀疏。
4. **“对偶范数就是转置。”** 谱范数的对偶是核范数，Frobenius 自对偶，$\ell_1$ 对偶是 $\ell_\infty$；写错会给出错误的次梯度或对偶约束。
5. **“幂等矩阵就是正交投影。”** $P=\begin{pmatrix}1&1\\0&0\end{pmatrix}$ 满足 $P^2=P$ 但 $P^\top\ne P$，是斜投影；只有对称幂等矩阵对应正交投影。
6. **“范数等价所以数值没差别。”** 等价常数随维度变化，$\ell_1$ 与 $\ell_\infty$ 可差 $\sqrt n$ 倍；高维正则化路径与随机矩阵谱范数尾界都依赖具体范数。

## 前沿与开放问题

- **一般范数下的良性过拟合。** 经典最小二乘理论多假设 $\ell_2$ 与高斯/次高斯数据，而深度学习中 $\ell_1$、谱范数与核范数约束同样常见。2026 年 arXiv 预印本 [Barzilai & Shamir 2026](source:benign-overfit-general-2026) 研究一般范数与分布下的良性过拟合，试图刻画最小范数插值器的泛化如何依赖范数几何与数据分布。结论目前为预印本，具体阈值、必要充分条件与高维外推仍待复核。
- **矩阵浓度与谱范数尾界。** 2025 年 arXiv 预印本 [Peng et al. 2025](source:peng-matrix-concentration-2025) 建立鞅与遍历马尔可夫链的矩阵矩与浓度不等式，给出谱范数尾界工具；非几何遍历链、常数紧性及在随机优化/Markov 采样中的紧界仍是开放问题。
- **范数选择与训练稳定性。** 谱归一化、权重衰减、梯度裁剪与激活归一化对应不同范数/矩阵约束，但何种约束在何种架构与数据规模下带来可证明的稳定性或泛化收益仍无统一理论；把确定性范数工具（如 [Vershynin 2018](source:vershynin-hdp) 与 [Trefethen & Bau 1997](source:trefethen-bau)）与随机矩阵谱边、低精度算术结合，是活跃方向。

## 自测与面试追问

1. **概念题：** 为什么 $\ell_1$ 正则化更容易产生稀疏解？这种说法在什么条件下失效？  
   *要点：* 菱形单位球在坐标轴有顶点，线性目标最优解倾向落顶点；但几何只是倾向，特征共线、零空间不含稀疏方向或目标特殊时可不唯一/不稀疏；$\ell_2$ 球严格凸光滑，只缩小不置零。
2. **推导题：** 证明 $\|A\|_*=\max_{\|B\|_2\le1}\operatorname{tr}(B^\top A)$，指出等号矩阵。  
   *要点：* 用 SVD 与 von Neumann 迹不等式得 $\operatorname{tr}(B^\top A)\le\sum_i\sigma_i(B)\sigma_i(A)\le\|B\|_2\|A\|_*$；取 $B=UV^\top$ 为等号矩阵。
3. **计算题：** 对 $C=\begin{pmatrix}3&4\\0&0\end{pmatrix}$ 求 $\|C\|_1,\|C\|_\infty,\|C\|_2,\|C\|_F,\|C\|_*$，并用 $\|C\|_\infty$ 估计谱范数的误差是多少？  
   *要点：* $\|C\|_1=4$，$\|C\|_\infty=7$，其余三个均为 $5$；用 $7$ 估 $5$ 高估 $2$（相对 $40\%$）。
4. **应用题：** 检索时把词向量按 $\ell_2$ 归一化后做点积，它等于什么？零向量和长度信息会带来什么问题？  
   *要点：* 等于原向量的余弦相似度；零向量归一化未定义需特判；忽略长度可能丢失频率或置信度信息，若长度有意义应保留或另行编码。
5. **设计题：** 线性层后接 softmax 出现 logits 过大，如何用范数约束设计？  
   *要点：* 对 $W$ 做谱归一化/谱范数约束，因为 $\|Wx\|_2\le\|W\|_2\|x\|_2$ 直接控最大拉伸；Frobenius 满足 $\|W\|_2\le\|W\|_F$，约束更保守、无紧谱上界；还需考虑偏置与归一化层的影响。

## 参考资料与覆盖检查

- Gilbert Strang, *Introduction to Linear Algebra*（5th ed., 2016）：向量空间、正交性、投影与内积（[strang-la](source:strang-la)）。
- Lloyd N. Trefethen & David Bau, *Numerical Linear Algebra*（SIAM, 1997）：QR、Gram–Schmidt、条件数与数值稳定（[trefethen-bau](source:trefethen-bau)）。
- Stephen Boyd & Lieven Vandenberghe, *Convex Optimization*（Cambridge, 2004）：对偶范数、半正定锥与 Loewner 序（[boyd-cvx](source:boyd-cvx)）。
- Roman Vershynin, *High-Dimensional Probability*（Cambridge, 2018）：高维范数与谱范数（[vershynin-hdp](source:vershynin-hdp)）。
- Daniel Barzilai & Ohad Shamir, *Benign Overfitting for General Norms and Distributions*（2026，arXiv 预印本）（[benign-overfit-general-2026](source:benign-overfit-general-2026)）。

**覆盖检查。** 要点① $\ell_1,\ell_2,\ell_\infty$ 与单位球几何见定义、比较表与例 1；② 内积、夹角、余弦相似度见定义与例 2、误区 3；③ 半正定、正定条件、二次型与 Mahalanobis 距离见定义、推导 3 与例 5；④ 谱/算子范数、核范数、Frobenius 范数及对偶关系见定义、推导 2 与例 3；⑤ 正交基、Gram–Schmidt、投影与半正定锥见推导 3–4、算法与例 4。相邻边界：谱分解与低秩近似归 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)，梯度/Hessian 形状归 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)，岭回归与白化算法归 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)。
