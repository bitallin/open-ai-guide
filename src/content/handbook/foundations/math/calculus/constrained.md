---
uid: fnd.math.calculus.constrained
kind: unit
title: 拉格朗日乘子、KKT 与对偶
description: 从等式约束的拉格朗日条件出发，写清 KKT 四组条件、LICQ/MFCQ 与 Slater 条件、弱/强对偶及敏感性，并用岭回归、L2 约束和 SVM 演示其对应关系。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么需要约束优化与 KKT 条件

很多学习问题不只是“最小化损失”：支持向量机要求样本留在间隔正确一侧，参数范数受限的模型要求 $\|w\|_2\le R$，策略优化常带 KL 或信任域约束，资源分配受预算限制。一般形式是
$$
\min_{x\in\mathbb{R}^n} f_0(x)\quad\text{s.t.}\quad f_i(x)\le0\ (i=1,\dots,m),\quad h_j(x)=0\ (j=1,\dots,p).
$$
无约束时只需梯度为零；带约束时最优点梯度不必为零，而是被约束“顶住”。拉格朗日乘子平衡约束法向与目标梯度，KKT 条件把最优性写成可检查的方程组，对偶则把原问题转化为对乘子的最大化，支撑 SVM 对偶、核方法、影子价格与内点法。本单元结束时，你应能

- 写出等式约束的拉格朗日函数与梯度条件，说明正则性（秩条件）的作用；
- 列出 KKT 四组条件，区分 LICQ、MFCQ 与 Slater 条件；
- 证明弱对偶与凸情形的 KKT 充分性，说明强对偶条件、对偶间隙与敏感性；
- 把 SVM 与 L2 正则化/岭回归写成约束或惩罚形式，解释支持向量与乘子；
- 识别“无约束规范也能用 KKT”“强对偶总成立”“L2 惩罚总等价于硬约束”等误区。

先修是 [偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain)、[泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex) 与 [无约束极值与梯度法](unit:fnd.math.calculus.unconstrained)。SVM 模型见 [经典机器学习模型](topic:fnd.ml.classical) 中的 [支持向量机与核方法](unit:fnd.ml.classical.svm-kernel)，算法细节见 [优化理论](topic:fnd.ml.optimization)。

直觉上，无约束最优是“坡度为零”；在约束边界上，目标负梯度不必为零，只要落在约束法向张成的锥里，“想往外走的力量”就被约束力抵消。乘子是约束边界的“价格”：约束越限制目标，乘子（在适当符号下）越大。

## 定义、符号与假设：标准问题、拉格朗日函数与对偶

设 $D=\bigcap_k\operatorname{dom}f_k$，可行集 $\mathcal{X}=\{x\in D:f_i(x)\le0,\ h_j(x)=0\}$，最优值 $p^*=\inf_{x\in\mathcal{X}}f_0(x)$。若 $f_0,f_i$ 凸、$h_j$ 仿射且 $D$ 凸，称为**凸优化问题**；否则为一般（非凸）问题。拉格朗日函数与对偶函数定义为
$$
L(x,\lambda,\mu)=f_0(x)+\sum_{i=1}^m\lambda_i f_i(x)+\sum_{j=1}^p\mu_j h_j(x),\qquad
g(\lambda,\mu)=\inf_{x\in D}L(x,\lambda,\mu),
$$
其中 $\lambda\ge0$。对偶问题为 $\max_{\lambda\ge0,\mu}g(\lambda,\mu)$，最优值 $d^*$；$g$ 是凹函数（见推导）。

**KKT 条件。** 若存在 $\lambda^*\ge0,\mu^*$ 与可行点 $x^*$ 满足下表四组条件，则称 $(x^*,\lambda^*,\mu^*)$ 满足 KKT：

| 条件 | 表达式 | 含义 |
| --- | --- | --- |
| 平稳性 | $\nabla f_0(x^*)+\sum_i\lambda_i^*\nabla f_i(x^*)+\sum_j\mu_j^*\nabla h_j(x^*)=0$ | 目标梯度被约束法向平衡 |
| 原始可行 | $f_i(x^*)\le0,\ h_j(x^*)=0$ | $x^*$ 在可行集内 |
| 对偶可行 | $\lambda_i^*\ge0$ | 与 $f_i\le0$ 的符号配套 |
| 互补松弛 | $\lambda_i^* f_i(x^*)=0$ | 不起作用约束乘子为零；起作用约束可正可零 |

**符号约定。** 本单元统一写成 $f_i(x)\le0$ 与 $\lambda_i\ge0$；若写成 $g_i(x)\ge0$，拉格朗日项为 $-\lambda_i g_i$（或乘子非正）。约束乘以正常数会按比例缩放对应乘子，使用文献时须先核对符号。

**约束规范与强对偶条件。**

| 条件 | 陈述 | 作用与边界 |
| --- | --- | --- |
| LICQ | 在 $x^*$ 处，起作用不等式的梯度与所有等式梯度线性无关 | 推出 KKT 必要性；充分非必要；梯度相关时失效 |
| MFCQ | 等式梯度线性无关，且存在 $d$ 使 $\nabla h_j(x^*)^\top d=0$、起作用 $i$ 满足 $\nabla f_i(x^*)^\top d<0$ | 比 LICQ 弱（LICQ $\Rightarrow$ MFCQ）；足以推出 KKT 必要性 |
| Slater | 凸问题存在严格可行点：$f_i(x)<0$（非仿射不等式）、$h_j(x)=0$，且 $x$ 在定义域相对内部 | 保证凸问题强对偶；仿射不等式只需可行 |
| 线性约束 | 所有 $f_i,h_j$ 仿射 | 线性化与可行集一致；凸/LP 结构清楚，无界/不可行仍需单独讨论 |

LICQ/MFCQ 是**局部**约束规范，保证 KKT 乘子存在；Slater 是**全局**凸可行性条件，保证强对偶。非凸问题即使满足 LICQ 也不保证强对偶；凸问题即使不满足 Slater，只要找到 KKT 乘子仍足以保证全局最优。

## 推导：等式条件、KKT 与对偶

### 等式约束与拉格朗日条件

设 $\min f_0(x)$ s.t. $h(x)=0$，$h:\mathbb{R}^n\to\mathbb{R}^p$。若 $x^*$ 是局部极小且 $Dh(x^*)$ 行满秩（等式 LICQ），则存在 $\mu\in\mathbb{R}^p$ 使
$$
\nabla f_0(x^*)+\bigl(Dh(x^*)\bigr)^\top\mu=0.
$$
**证明。** 对任意满足 $x(0)=x^*$、$h(x(t))\equiv0$ 的可微曲线，求导得 $Dh(x^*)x'(0)=0$；由局部极小，$\nabla f_0(x^*){}^\top x'(0)=0$。故 $\nabla f_0(x^*)$ 与 $\ker Dh(x^*)$ 正交，即属于 $\ker Dh(x^*)^\perp=\operatorname{range}(Dh(x^*)^\top)$，从而存在 $\mu$。若 $Dh$ 不满秩，切空间描述不充分，条件可能失效。二阶必要条件为：对所有 $d\in\ker Dh(x^*)$，
$$
d^\top\Bigl(\nabla^2f_0(x^*)+\sum_{j=1}^p\mu_j\nabla^2h_j(x^*)\Bigr)d\ge0,
$$
即拉格朗日函数对 $x$ 的 Hessian 在可行切空间上半正定；切空间上严格正定且平稳性成立时为严格局部极小（充分条件）。

### KKT 条件的必要性与充分性

**必要性（MFCQ/LICQ 下）。** 设 $x^*$ 局部极小，起作用集 $A=\{i:f_i(x^*)=0\}$。MFCQ 保证切锥等于线性化锥；一阶必要条件要求对所有满足 $Dh\,d=0$、$Df_i\,d\le0\ (i\in A)$ 的 $d$，有 $\nabla f_0(x^*)^\top d\ge0$。由 Farkas 引理，这等价于存在 $\lambda_i\ge0\ (i\in A)$ 与 $\mu$ 使
$$
\nabla f_0(x^*)+\sum_{i\in A}\lambda_i\nabla f_i(x^*)+\sum_{j=1}^p\mu_j\nabla h_j(x^*)=0.
$$
令不在 $A$ 中的 $\lambda_i=0$ 即得互补松弛与全部 KKT 条件。LICQ 推出 MFCQ（满行秩梯度矩阵可解出 $Dh\,d=0$、$Df_i\,d<0$ 的方向）。**没有约束规范时 KKT 可能失效**，反例见后文。

**充分性（凸问题）。** 设 $f_0,f_i$ 凸、$h_j$ 仿射，$(x^*,\lambda^*,\mu^*)$ 满足 KKT。对任意可行 $x$，由凸性一阶下界：
$$
f_0(x)\ge f_0(x^*)+\nabla f_0(x^*)^\top(x-x^*)
=f_0(x^*)-\sum_i\lambda_i^*\nabla f_i(x^*)^\top(x-x^*)-\sum_j\mu_j^*\nabla h_j(x^*)^\top(x-x^*).
$$
对 $\lambda_i^*>0$ 的起作用约束，$\nabla f_i(x^*)^\top(x-x^*)\le f_i(x)-f_i(x^*)=f_i(x)\le0$，故 $-\sum_i\lambda_i^*\nabla f_i(x^*)^\top(x-x^*)\ge0$；对仿射等式，$\nabla h_j(x^*)^\top(x-x^*)=h_j(x)-h_j(x^*)=0$。于是 $f_0(x)\ge f_0(x^*)$，$x^*$ 全局最优。此证明不需要 Slater：只要 KKT 方程组有解，就是凸问题的全局最优证书。

### 弱对偶、强对偶与敏感性

**弱对偶。** 对任意 $\lambda\ge0,\mu$ 与可行 $x$，
$$
g(\lambda,\mu)\le L(x,\lambda,\mu)=f_0(x)+\sum_i\lambda_i f_i(x)+\mu^\top h(x)\le f_0(x),
$$
因为 $f_i(x)\le0$、$h(x)=0$。对 $x$ 取下确界再对乘子取上确界得 $d^*\le p^*$；差 $p^*-d^*\ge0$ 称为**对偶间隙**。弱对偶不要求凸性。

**对偶函数的凹性。** 对两组乘子 $z_1,z_2$ 与 $\theta\in[0,1]$，
$$
g(\theta z_1+(1-\theta)z_2)
=\inf_x\bigl[\theta L(x,z_1)+(1-\theta)L(x,z_2)\bigr]
\ge\theta g(z_1)+(1-\theta)g(z_2),
$$
故 $g$ 凹，对偶问题是凹最大化；但 $g$ 可能不可微或取 $-\infty$。

**强对偶。** 若凸问题满足 Slater（及常规定义域/最优值假设），则 $d^*=p^*$，对偶最优解存在。若 $x^*$ 与 $(\lambda^*,\mu^*)$ 分别最优，则 $f_0(x^*)=g(\lambda^*,\mu^*)=L(x^*,\lambda^*,\mu^*)$，从而 $\sum_i\lambda_i^*f_i(x^*)=0$，每个 $\lambda_i^*f_i(x^*)=0$；若下确界在 $x^*$ 取到则满足平稳性。强对偶不保证原问题有最优解，也不保证任意对偶最优解能恢复可行原解。

**Slater 失效反例。** 凸问题
$$
\min_{x\in\mathbb{R},\,y>0}\ e^{-x}\quad\text{s.t.}\quad \frac{x^2}{y}\le0.
$$
约束等价于 $x=0$，故 $p^*=e^0=1$；严格可行要求 $x^2/y<0$，不可能。对 $L=e^{-x}+\lambda x^2/y$（$\lambda\ge0$），固定 $\lambda$ 后令 $y\to\infty$ 使第二项趋零，再令 $x\to\infty$ 使 $e^{-x}\to0$，故 $g(\lambda)=0$、$d^*=0$，对偶间隙为 1。可见凸性本身不足以保证强对偶。

**敏感性（包络解释）。** 把约束扰动为 $f_i(x)\le u_i$、$h_j(x)=v_j$，最优值记为 $p^*(u,v)$。在强对偶、最优乘子存在且值函数可微时，
$$
\frac{\partial p^*}{\partial u_i}(0,0)=-\lambda_i^*,\qquad
\frac{\partial p^*}{\partial v_j}(0,0)=-\mu_j^*.
$$
因为扰动后的拉格朗日函数为 $f_0+\sum\lambda_i(f_i-u_i)+\sum\mu_j(h_j-v_j)$，包络定理对参数求导只保留显式依赖。因此乘子衡量“放松约束一单位能降低多少目标”：$\lambda_i>0$ 表示约束起作用且有正影子价格，$\lambda_i=0$ 表示局部放松不改善目标（不紧或退化）。注意符号与参数化：$f_i\le u_i$ 中增大 $u_i$ 是放松，$p^*$ 不应上升，导数为 $-\lambda_i\le0$；若约束是下界 $x\ge b$（写成 $-x+b\le0$），增大 $b$ 是收紧，符号需按参数化重算。

## 算法与机制：对偶求解与障碍法

对偶方法先消去原变量得到乘子上的凹问题，再恢复并验证 KKT：

```text
输入: f0, f_i, h_j, 容差 ε
1. 检查凸性/Slater (强对偶) 与 LICQ/MFCQ (KKT 必要性)
2. 构造 L(x, λ, μ) 与 g(λ, μ) = inf_x L
3. 若强对偶成立: 求解 max_{λ≥0, μ} g(λ, μ) 得 λ*, μ*
   否则只能得到 d* ≤ p*, 需报告对偶间隙
4. 恢复 x*: 解平稳性方程或取 x* ∈ argmin_x L(x, λ*, μ*)
5. 验证原始/对偶可行性、互补松弛与 p*-d* ≤ ε
```

若 $L(\cdot,\lambda,\mu)$ 的最小值易算，对偶是凹最大化；$g$ 可能不可微，需要次梯度、切割平面或内点法。对偶把变量数从 $n$ 变为 $m+p$，适合约束少或需要核技巧的问题（如 SVM），但每次评估 $g$ 都要解一个 $n$ 维最小化子问题，强对偶不成立时 $d^*$ 只是下界。

对一般凸不等式问题，**对数障碍法/内点法**在可行域内部求解：取 $t>0$，解
$$
\min_{x\in D,\ h(x)=0}\ \phi_t(x)=t f_0(x)-\sum_{i=1}^m\log\bigl(-f_i(x)\bigr),
$$
要求严格可行 $f_i(x)<0$。由 $\nabla\phi_t=t\nabla f_0-\sum_i(f_i^{-1})\nabla f_i=0$ 对比平稳性得近似乘子 $\lambda_i\approx-1/(tf_i(x))>0$，对偶间隙约 $m/t$；外层 $t$ 按倍数增大。

```text
输入: 严格可行 x, t>0, 倍数 μ>1, 容差 ε
重复:
  用牛顿法求解 min_x t f0(x) - Σ log(-f_i(x))  s.t. h(x)=0
  λ_i ← -1/(t f_i(x)); 若 m/t ≤ ε 停止
  t ← μ t
```

外层迭代数约 $O(\sqrt m\log(1/\varepsilon))$（自协调障碍与适当参数下），内层每步牛顿求解约 $O(n^3)$ 或利用稀疏结构。失效条件：无严格可行起点（需 Phase I）、非凸约束使中心路径失去意义、$t$ 很大时 Hessian 病态、约束残差与数值精度冲突。大规模实现与复杂度分析归 [优化理论](topic:fnd.ml.optimization)。

## 手算示例：等式、不等式、岭回归与一维 SVM

**例一：等式约束的投影。** 解 $\min\frac12(x^2+y^2)$ s.t. $x+y=1$。令 $L=\frac12(x^2+y^2)+\mu(x+y-1)$，平稳性 $x+\mu=0$、$y+\mu=0$、$x+y=1$，得 $x=y=1/2$、$\mu=-1/2$，$p^*=1/4$。若约束改为 $x+y=b$，则 $p^*(b)=b^2/4$，$dp^*/db=b/2$，在 $b=1$ 处为 $1/2=-\mu$，符合敏感性公式。

**例二：不等式约束。** 解 $\min (x-2)^2+y^2$ s.t. $x+y\le1$。记 $L=(x-2)^2+y^2+\lambda(x+y-1)$，平稳性 $2(x-2)+\lambda=0$、$2y+\lambda=0$，故 $x=2-\lambda/2$、$y=-\lambda/2$。若约束起作用，$x+y=2-\lambda=1$ 得 $\lambda=1$、$x=1.5$、$y=-0.5$，满足 $\lambda\ge0$ 与互补松弛，目标值为 $1/2$。若约束不起作用（$\lambda=0$），最优点为 $(2,0)$，但 $2>1$ 不可行。故 $x^*=(1.5,-0.5)$、$\lambda^*=1$。把右端改为 $1+\varepsilon$ 可得 $p^*=1/2-\varepsilon+\varepsilon^2/2$，$\varepsilon=0$ 处导数为 $-1=-\lambda^*$。

**例三：岭回归与 L2 硬约束。** 岭回归 $\min_w J(w)=\frac12(w-1)^2+\frac{\lambda}{2}w^2$ 在 $\lambda=1$ 时由 $(w-1)+w=0$ 得 $w=1/2$，$J=1/4$。对应约束问题
$$
\min_w\ \tfrac12(w-1)^2\quad\text{s.t.}\quad \tfrac12w^2\le R.
$$
取 $R=1/8$ 时约束在 $w=1/2$ 起作用。令 $L=\frac12(w-1)^2+\alpha(\frac12w^2-\frac18)$，平稳性 $(w-1)+\alpha w=0$，代入 $w=1/2$ 得 $\alpha=1$。对偶 $g(\alpha)=\inf_w[\frac12(1+\alpha)w^2-w+\frac12-\frac{\alpha}{8}]$ 在 $w=1/(1+\alpha)$ 取到，$\alpha=1$ 时 $g=1/8=p^*$；且 $J(w^*)=p^*+\alpha R=1/8+1/8=1/4$。一般地，对凸损失，岭惩罚 $\lambda$ 与范数球约束通过拉格朗日函数对应，$\lambda$ 是约束的影子价格；对非凸网络损失，此等价不再有保证。

**例四：一维硬间隔 SVM。** 两个样本 $(x_1,y_1)=(1,+1)$、$(x_2,y_2)=(-1,-1)$，原始问题
$$
\min_{w,b}\ \tfrac12w^2\quad\text{s.t.}\quad 1-y_i(wx_i+b)\le0,\quad i=1,2.
$$
拉格朗日函数 $L=\frac12w^2+\alpha_1(1-w-b)+\alpha_2(1-w+b)$，$\alpha_i\ge0$。平稳性：
$$
w-\alpha_1-\alpha_2=0,\qquad -\alpha_1+\alpha_2=0
\Longrightarrow \alpha_1=\alpha_2=\alpha,\ w=2\alpha.
$$
两样本都在间隔边界（约束起作用）：$1-w-b=0$、$1-w+b=0$，得 $b=0$、$w=1$、$\alpha=1/2$；原始目标 $1/2$。对偶函数 $g(\alpha)=2\alpha-\frac12(2\alpha)^2=2\alpha-2\alpha^2$ 在 $\alpha=1/2$ 取最大值 $1/2$，与原始值相同；两个样本 $\alpha_i>0$，都是支持向量。软间隔 SVM 把约束改为 $1-y_i(w^\top\phi(x_i)+b)\le\xi_i$、$\xi_i\ge0$，乘子满足 $0\le\alpha_i\le C$，互补松弛为 $\alpha_i(1-y_if_i-\xi_i)=0$、$\beta_i\xi_i=0$；支持向量对应 $\alpha_i>0$，边界上无松弛点对应 $0<\alpha_i<C$。核化用 $K(x_i,x_j)=\phi(x_i)^\top\phi(x_j)$ 替代内积，这是对偶形式的重要收益（见 [支持向量机与核方法](unit:fnd.ml.classical.svm-kernel)）。

## 变体与比较：原始、对偶与惩罚

| 视角 | 形式 | 关键假设 | 优点 | 代价/边界 |
| --- | --- | --- | --- | --- |
| 等式拉格朗日 | $f_0+\mu^\top h$，平稳性 | 等式梯度行满秩 | 方程直接求解；几何清晰 | 梯度相关时乘子不唯一或条件失效 |
| 凸不等式对偶 | $\max_{\lambda\ge0,\mu}g$ | 凸性 + Slater 保证强对偶 | 变量数转为约束数；支持核方法 | $g$ 可能不可微；非凸时有间隙 |
| 惩罚/正则化 | $f_0+\frac\lambda2\Vert w\Vert ^2$ | 凸损失下可等价于约束 | 无约束算法；实现简单 | 需选 $\lambda$；非凸时与硬约束不等价 |
| 障碍/内点法 | $tf_0-\sum\log(-f_i)$ | 凸问题、严格可行起点 | 收敛阶高；原始-对偶同时逼近 | 需 Phase I；$t$ 大时病态；每步昂贵 |
| SVM 原始/对偶 | 原始 $w,b,\xi$；对偶 $\alpha\in[0,C]$ | 凸二次规划；强对偶 | 对偶支持核技巧与稀疏支持向量 | 对偶规模随样本数增长；核矩阵 $O(n^2)$ |

SVM 的原始形式是带线性不等式约束的凸二次规划，线性约束使最优性结构清楚；对偶变量 $\alpha_i$ 稀疏地选出支持向量，并只通过内积进入目标，因此可用核函数。岭回归的 L2 惩罚在凸损失下等价于范数球约束，乘子 $\lambda$ 控制球半径与收缩幅度；该等价不能随意外推到非凸目标：对深度网络，硬约束与固定系数惩罚可能给出不同的局部解与泛化行为，因为对偶间隙可能非零。选择原始还是对偶取决于 $n$ 与 $m$ 的规模、是否需要核、能否承受每步最小化 $L$：样本多或特征多常用原始一阶/内点法，样本少或需核映射常用对偶。

## 成立条件、反例、误区与边界

1. **“KKT 对任意局部极小都成立。”** 需要约束规范。反例：$\min x$ s.t. $x^2\le0$（$x\in\mathbb{R}$）。可行集为 $\{0\}$，最优值 0；约束梯度在 0 处为 0，LICQ 失效。$L=x+\lambda x^2$ 的平稳性 $1+2\lambda x=0$ 在 $x=0$ 变成 $1=0$，不存在乘子。KKT 是“在约束规范下”的必要条件。
2. **“LICQ、MFCQ、Slater 是一回事。”** LICQ 是梯度线性无关的局部条件，MFCQ 允许梯度相关但要求严格可行方向，二者用于 KKT 必要性且 LICQ $\Rightarrow$ MFCQ；Slater 是凸问题的全局严格可行条件，用于强对偶。凸问题可以满足 LICQ 却不满足 Slater，结论用途不同。
3. **“凸问题一定强对偶。”** 不成立；上文的 $\min e^{-x}$ s.t. $x^2/y\le0$（$y>0$）有 $p^*=1$、$d^*=0$，对偶间隙为 1，原因正是 Slater 失效。非凸问题更可能有正间隙；强对偶不成立时对偶最优值只是下界。
4. **“互补松弛意味着起作用约束乘子都大于零。”** 互补松弛只要求 $\lambda_i^*f_i(x^*)=0$：不紧约束（$f_i<0$）必有 $\lambda_i^*=0$；起作用约束（$f_i=0$）的乘子可正可零（退化或冗余）。SVM 中也不是所有样本都是支持向量：间隔外点 $\alpha_i=0$，边界无松弛点 $0<\alpha_i<C$，松弛点 $\alpha_i=C$。
5. **“对偶函数可微、对偶最优解唯一且总能恢复原解。”** $g$ 是下确界，可能在多个原变量点取到而不可微；对偶最优乘子可能不唯一或不存在，且 $\arg\min_x L(x,\lambda^*,\mu^*)$ 中的点未必原始可行。需检查可行性、互补松弛与下确界可达性。
6. **“L2 惩罚总等价于 L2 硬约束/乘子大小与约束缩放无关。”** 等价仅在凸损失、约束满足 Slater 等条件下成立；非凸网络可能因对偶间隙产生不同解。约束乘以正数 $c$ 会把对应乘子除以 $c$，写成 $g_i\ge0$ 也会反号；只有先固定标准形式与符号，$\partial p^*/\partial u_i=-\lambda_i$ 才可直接使用，约束梯度相关时乘子不唯一，敏感性解释需谨慎。

## 前沿与开放问题

- **结构约束与低秩适配**：秩约束、低秩因子化是非凸约束，不能直接套用线性约束的 KKT 与强对偶。2026 年有工作把 LoRA 初始化写成秩约束自然梯度目标的闭式解，并用单次前向-反向在小校准集上估计 K-FAC 曲率（[Wen et al., 2026](source:ng-lora-2026)，KDD 2027 录用）；秩约束通过参数化/闭式投影处理，开放问题包括全局最优性与对偶间隙、分布式/量化曲率估计、泛化与鲁棒性。
- **分布鲁棒优化与对偶**：最坏组风险、KL 或 Wasserstein 不确定集上的鲁棒优化天然写成 min-max/对偶形式。2026 年有预印本把分组分布鲁棒优化用于大语言模型推理数据（[Panaganti et al., 2026](source:group-dro-rl-2026)，arXiv 预印本）；其强对偶条件、对偶间隙、内层最大化近似误差与外推到大规模训练仍待验证，应按预印本成果看待。
- **训练中的约束实践**：KL 约束/惩罚、信任域与安全约束在大模型中普遍存在，但非凸参数化下的乘子解释、可行性保证与低精度/分布式数值问题仍开放；实际系统常用惩罚与近似对偶，而非严格求解 KKT。

## 自测与面试追问

以下为自测题，不是企业真题。

1. **概念题**：写出 KKT 四组条件；若把不等式写成 $f_i(x)\ge0$，拉格朗日项与乘子符号如何调整？  
   *要点*：平稳性、原始可行、对偶可行（$\lambda\ge0$）、互补松弛；$f_i\ge0$ 时用 $-\lambda_i f_i$ 且 $\lambda_i\ge0$（或保持 $+\lambda_i f_i$ 但 $\lambda_i\le0$），整体一致。
2. **推导题**：证明弱对偶 $d^*\le p^*$，说明凸问题中 KKT 为何足以推出全局最优。  
   *要点*：$g\le L(x,\lambda,\mu)\le f_0(x)$ 对可行 $x$、$\lambda\ge0$ 成立；凸性一阶下界使约束梯度项非正，互补松弛与可行性令其贡献非负。
3. **计算题**：解 $\min (x-2)^2+y^2$ s.t. $x+y\le1$，写出乘子、最优点与目标值；右端改为 $1+\varepsilon$ 时目标值一阶变化是多少？  
   *要点*：$(1.5,-0.5)$，$\lambda=1$，$p^*=1/2$；$p^*(1+\varepsilon)=1/2-\varepsilon+\varepsilon^2/2$，导数 $-1=-\lambda$。
4. **分析题**：为什么 $\min x$ s.t. $x^2\le0$ 在 $x=0$ 处不满足 KKT？违反了什么约束规范？  
   *要点*：约束梯度为 0，起作用约束梯度线性相关，LICQ 失效；$1+2\lambda x=1\ne0$ 无乘子解。
5. **设计题**：把岭回归写成约束问题并说明乘子含义；为什么该等价不自动适用于神经网络 L2 正则化？  
   *要点*：$\min\frac12\|Xw-y\|^2$ s.t. $\frac12\|w\|^2\le R$，在凸损失下由拉格朗日/强对偶对应，$\lambda$ 是范数约束的影子价格；非凸网络损失可能有对偶间隙与多个局部解，硬约束与惩罚不等价。

## 参考资料与覆盖检查

- Stephen Boyd & Lieven Vandenberghe, *Convex Optimization*（2004）：拉格朗日对偶、KKT、约束规范、Slater 与内点法（[Boyd & Vandenberghe, 2004](source:boyd-cvx)）。
- Corinna Cortes & Vladimir Vapnik, *Support-vector networks*（1995）：软间隔 SVM 与对偶 KKT 结构（[Cortes & Vapnik, 1995](source:vapnik-1995)）。
- Yan Wen et al., *NG-LoRA*（KDD 2027 录用，2026）：秩约束自然梯度初始化（[Wen et al., 2026](source:ng-lora-2026)）。
- Kishan Panaganti et al., *Group Distributionally Robust Optimization-Driven Reinforcement Learning for LLM Reasoning*（arXiv 预印本，2026）：分组鲁棒优化（[Panaganti et al., 2026](source:group-dro-rl-2026)）。

**覆盖检查。** ① 等式约束的拉格朗日函数与梯度条件：见“等式约束”与例一；② KKT 四组条件：定义表与必要/充分性推导；③ 约束规范（LICQ/MFCQ/线性约束）、Slater 与强对偶：条件表、推导与 Slater 失效反例；④ 对偶函数、弱对偶、对偶间隙与敏感性：对偶推导、包络解释与例一/例二；⑤ 约束形式在 SVM 与 L2 正则化中的对应：例三、例四与对比表。按调研建议写清 KKT 必要性依赖 MFCQ/LICQ，区分 LICQ/MFCQ 与 Slater，强调强对偶需要条件而非凸性自动保证。边界：无约束算法见 [无约束极值与梯度法](unit:fnd.math.calculus.unconstrained)，凸性见 [泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex)，SVM 核与模型见 [支持向量机与核方法](unit:fnd.ml.classical.svm-kernel)，内点法/大规模实现见 [优化理论](topic:fnd.ml.optimization)。
