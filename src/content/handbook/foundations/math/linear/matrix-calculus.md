---
uid: fnd.math.linear.matrix-calculus
kind: unit
title: 矩阵求导、Jacobian 与 Hessian
description: 统一梯度、Jacobian 与 Hessian 的形状约定，推导计算图上的矩阵链式法则与二次型曲率，并明确 VJP 对应反向模式、JVP 对应前向模式。
order: 3
reviewed: "2026-12-23"
status: published
---

## 为什么需要矩阵求导

一个线性层 $y=Wx$ 后接损失，参数 $W$ 有数百万个元素；逐元素写偏导并手算链式法则既容易弄错转置，也无法批量计算。反向传播把“标量损失对参数矩阵的导数”写成矩阵乘法，只需一次反向扫描；二阶优化与敏感度分析则需要 Hessian、Hessian–向量积（HVP）和 Jacobian 的形状关系。若分不清向量–Jacobian 积（VJP）与 Jacobian–向量积（JVP），就会把前向模式与反向模式的对应、功能和代价全部说反。

核心矛盾是：**导数的定义是线性映射，而实现接口是数组与形状**。学完本单元，你应能

- 写出梯度、Jacobian、Hessian 与矩阵变量梯度的定义、形状和布局约定；
- 推导矩阵链式法则、二次型的梯度与 Hessian 对称性，以及线性层的批量梯度；
- 完整推导 VJP、JVP 的定义与伴随恒等式，并说明它们分别对应反向模式与前向模式；
- 说明反向模式为何对“多参数、标量损失”高效、前向模式何时更合适，以及 HVP 如何计算；
- 识别布局转置、模式对应、Hessian 对称性与非光滑操作等错误。

先修见 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)、[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [微积分与最优化基础](topic:fnd.math.calculus)；高阶张量见 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)。本页属于 [线性代数与矩阵分析](topic:fnd.math.linear)。

## 先修与直觉：导数是局部线性映射

对 $F:\mathbb{R}^n\to\mathbb{R}^m$，点 $x$ 处的导数是线性映射 $J(x):\mathbb{R}^n\to\mathbb{R}^m$，满足

$$
F(x+\delta)=F(x)+J(x)\delta+o(\|\delta\|_2),\qquad \delta\to0.
$$

固定方向 $v$，方向导数 $D_vF(x)=\lim_{t\to0}\frac{F(x+tv)-F(x)}{t}=J(x)v$；对 $f:\mathbb{R}^n\to\mathbb{R}$，$D_vf(x)=\nabla f(x)^\top v$。链式法则是线性映射的复合 $J_{g\circ f}=J_gJ_f$；Hessian 描述梯度如何随输入变化，像局部二次碗的曲率；反向传播把上游“影响力向量”经局部 Jacobian 的转置传回参数。

边界：以上要求 $F$ 在 $x$ 可微（如 $C^1$）。ReLU、池化、采样与离散控制流在部分点不可微，自动微分给出所选次梯度或分段导数，而非唯一数学导数；有限差分只是数值近似。下文默认实值、欧氏范数，一阶要求 $C^1$，二阶要求 $C^2$。

## 定义、符号与布局约定

本单元统一采用工程中常说的**分母/Jacobian 布局**（下称梯度布局）：梯度与变量同形（列向量 $n\times1$），Jacobian 取 $J_{ij}=\partial F_i/\partial x_j$（$m\times n$），满足 $D_vF=J_Fv$。严格按教材术语，标量梯度写成列向量属于分母布局，而把向量对向量导数排成 $m\times n$（输出为行）属于分子/Jacobian 布局；本手册明确以这两条形状规则为准，同一推导中不能混用。

| 对象 | 定义 | 形状与约定 |
| --- | --- | --- |
| 梯度 | $\nabla f(x)=(\partial f/\partial x_1,\dots,\partial f/\partial x_n)^\top$ | $n\times1$，与 $x$ 同形 |
| Jacobian | $J_F(x)_{ij}=\partial F_i/\partial x_j$ | $m\times n$，满足 $D_vF=J_Fv$ |
| Hessian | $H_f(x)_{ij}=\partial^2f/\partial x_i\partial x_j$ | $n\times n$，$f\in C^2$ 时对称 |
| 矩阵变量梯度 | $\langle \nabla_Xf,\delta X\rangle=\operatorname{tr}((\nabla_Xf)^\top\delta X)$ | 与 $X$ 同形 |

若把布局约定整体换成“梯度为 $1\times n$ 行向量、向量对向量导数记为 $n\times m$”，链式顺序与转置位置会相应改变；混用两种约定是转置错误的常见来源。若 $f\in C^2$，由 Schwarz 定理混合偏导可交换，故 $H_f=H_f^\top$；二阶展开为

$$
f(x+\delta)=f(x)+\nabla f(x)^\top\delta+\frac12\delta^\top H_f(x)\delta+o(\|\delta\|_2^2).
$$

微分写法不依赖布局：$df=\nabla f^\top\delta=\operatorname{tr}((\nabla f)^\top\delta)$，对矩阵变量则由 $df=\operatorname{tr}(G^\top dX)$ 定义梯度 $G$。

## 推导：链式法则、二次型与 VJP/JVP

### 1. 链式法则与批量线性层

设 $z=f(x)\in\mathbb{R}^p$、$y=g(z)\in\mathbb{R}^m$ 可微。由 $\delta z=J_f(x)\delta+o(\|\delta\|)$ 得

$$
g(z+\delta z)=g(z)+J_g(z)\delta z+o(\|\delta z\|)
=g(z)+J_g(z)J_f(x)\delta+o(\|\delta\|),
$$

故 $J_{g\circ f}(x)=J_g(f(x))J_f(x)\in\mathbb{R}^{m\times n}$。计算图中若有多条路径，总 Jacobian 是各路径矩阵乘积之和；矩阵变量情形只需把 $dx,dz,dy$ 视为与变量同形的微分并保持线性映射顺序。

**线性层。** 对 $y=Wx$、$\ell=\frac12\|y-t\|_2^2$，令 $r=y-t$，则

$$
d\ell=r^\top dy=r^\top dW\,x=\operatorname{tr}(xr^\top dW)
=\langle rx^\top,dW\rangle,
$$

故 $\nabla_W\ell=rx^\top\in\mathbb{R}^{d\times n}$，$\nabla_x\ell=W^\top r\in\mathbb{R}^n$。批量情形 $X\in\mathbb{R}^{m\times n}$、$W\in\mathbb{R}^{d\times n}$、$Y=XW^\top$，设上游 $G=\partial\ell/\partial Y\in\mathbb{R}^{m\times d}$。由 $dY=dX\,W^\top+X\,dW^\top$ 得

$$
\partial\ell=\operatorname{tr}(G^\top dX\,W^\top)+\operatorname{tr}(G^\top X\,dW^\top)
=\langle GW,dX\rangle+\langle G^\top X,dW\rangle,
$$

所以 $\nabla_X\ell=GW\in\mathbb{R}^{m\times n}$，$\nabla_W\ell=G^\top X\in\mathbb{R}^{d\times n}$。推导只做一次微分与迹循环，却同时确定批量、转置与形状。

### 2. 二次型的梯度与 Hessian

设 $A\in\mathbb{R}^{n\times n}$ 不必对称，$f(x)=x^\top Ax$。对增量 $h$：

$$
f(x+h)-f(x)=x^\top Ah+h^\top Ax+h^\top Ah
=h^\top(A^\top+A)x+h^\top Ah.
$$

线性项给出梯度，二次项 $|h^\top Ah|\le\|A\|_2\|h\|_2^2=o(\|h\|)$，故

$$
\nabla f(x)=(A+A^\top)x,\qquad H_f(x)=A+A^\top.
$$

当 $A$ 对称时简化为 $\nabla f=2Ax$、$H_f=2A$。无论 $A$ 是否对称，$x^\top Ax=x^\top\frac{A+A^\top}{2}x$，二次型只依赖对称部分；Hessian $A+A^\top$ 总是对称。进一步，Hessian 沿方向 $v$ 的作用是

$$
\left.\frac{d}{dt}\nabla f(x+tv)\right|_{t=0}=H_f(x)v=(A+A^\top)v.
$$

$H_f\succ0$ 对应邻域严格凸，$H_f$ 有负特征值则存在下降方向，不定时为鞍点可能；这些判据依赖 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms) 的半正定与 Loewner 序。

### 3. VJP 与反向模式

设 $F:\mathbb{R}^n\to\mathbb{R}^m$ 的 Jacobian 为 $J\in\mathbb{R}^{m\times n}$。给定 $v\in\mathbb{R}^m$，**向量–Jacobian 积**（VJP）定义为

$$
\operatorname{VJP}_F(x;v)=J^\top v\in\mathbb{R}^n,
$$

对应行向量形式 $v^\top J$。对任意 $u\in\mathbb{R}^n$、$v\in\mathbb{R}^m$，伴随恒等式

$$
\langle v,Ju\rangle=v^\top Ju=(J^\top v)^\top u=\langle J^\top v,u\rangle
$$

表明 $J^\top$ 是 $J$ 在欧氏内积下的伴随算子。VJP 不需要显式构造 $J$，只需沿计算图从输出向输入传播局部转置乘积。

**反向模式自动微分**从标量损失的种子 $\bar s=1$ 开始，按拓扑序逆序处理节点。若 $z_i=\phi(p)$，则把上游伴随 $\bar z_i$ 通过局部 VJP 传回并累加到父节点：

$$
\bar p\mathrel{+}=J_\phi(p)^\top\bar z_i.
$$

因为输出是标量，一次反向扫描得到全部输入梯度；时间约为前向的常数倍（常见 2–4 倍），与参数个数 $n$ 无关；代价是保存前向中间量，显存随深度与激活规模增长。若输出 $F$ 是向量（$m>1$），需对 $m$ 个基向量分别做 VJP 才能拼出完整 $J$，故反向模式适合 $m\ll n$。

**完整反向推导。** 设 $y=g(z)$、$z=f(x)$，标量损失对 $y$ 的梯度为 $v$，则

$$
\nabla_z\ell=J_g(z)^\top v,\qquad
\nabla_x\ell=J_f(x)^\top J_g(z)^\top v
=\big(J_g(z)J_f(x)\big)^\top v.
$$

最后一步用了 $(AB)^\top=B^\top A^\top$，与正向链式法则一致。反向的“倒序”是转置链式法则的结果；实现从不显式构造 $J_gJ_f$，只做 VJP。

### 4. JVP 与前向模式

给定输入切向量 $u\in\mathbb{R}^n$，**Jacobian–向量积**（JVP）定义为

$$
\operatorname{JVP}_F(x;u)=Ju\in\mathbb{R}^m,
$$

它正是方向导数 $D_uF(x)=\left.\frac{d}{dt}F(x+tu)\right|_{t=0}$。前向模式从输入切向量开始，按拓扑序同步传播“值 + 切向”：$\dot z=J_f(x)u$、$\dot y=J_g(z)\dot z=J_gJ_fu$。一次前向扫描得到一个方向的 JVP；完整 $m\times n$ Jacobian 需要 $n$ 个单位输入方向的 JVP，因此前向模式适合 $n\ll m$ 或只需方向导数的场景。

**明确对应关系：反向模式计算 VJP（$J^\top v$），前向模式计算 JVP（$Jv$）。** 二者通过伴随恒等式 $v^\top Ju=(J^\top v)^\top u$ 联系，分别向输入空间和输出空间传播；它们不是同一运算的两种写法。完整 Jacobian 的最优选择是反向做 $m$ 次 VJP、前向做 $n$ 次 JVP，取 $\min(m,n)$ 较小一侧；对 $m=1$ 的标量损失，一次反向扫描即得全部 $n$ 个梯度，而前向需要 $n$ 次。

### 5. HVP 与二阶自动微分

对标量 $f:\mathbb{R}^n\to\mathbb{R}$，Hessian $H=\nabla^2f\in\mathbb{R}^{n\times n}$，Hessian–向量积定义为

$$
\operatorname{HVP}_f(x;v)=H(x)v=\left.\frac{d}{dt}\nabla f(x+tv)\right|_{t=0}.
$$

它是梯度映射的 JVP，可由**前向-反向组合**得到：把“计算梯度的反向程序”作为被前向模式微分的对象，或对 JVP 程序做反向模式；代价约与若干次梯度同阶，无需显式构造 $n\times n$ Hessian。若用中心差分 $\frac{\nabla f(x+\epsilon v)-\nabla f(x-\epsilon v)}{2\epsilon}$ 近似，会引入 $\epsilon$ 选择与舍入误差，只适合粗略检查。Newton–CG、自然梯度与 K-FAC 依赖 HVP 或块近似；非光滑点（如 ReLU）处 Hessian 不存在。完整 Hessian 需 $n$ 次 HVP或 $O(n^2)$ 存储，参数极大时通常只计算其在子空间上的作用。

## 算法流程：反向模式与 HVP

```text
输入: 计算图节点按拓扑序 x_1,...,x_N，x_N 为标量损失；
      每个节点的局部 VJP 规则；前向保存的中间量
输出: 所有叶节点的梯度 bar x
1. 前向: 依次计算 x_i，保存反向所需的激活、索引与形状
2. 初始化伴随: bar x_i ← 0；bar x_N ← 1
3. 反向: for i = N, N-1, ..., 1:
4.     if x_i 是叶节点或需要梯度:
5.         对每个父节点 p ∈ parents(x_i) 且 p 需要梯度:
6.             bar x_p ← bar x_p + VJP_{x_i/p}(bar x_i)
7.     可选释放不再需要的中间量（或改用检查点机制）
8. return {bar x_j : x_j 为叶节点}
```

复杂度：前向、反向各一次，总时间约为前向常数倍；显存为中间量加伴随，可用激活检查点换显存。HVP 在反向程序外再套一层前向模式（或对 JVP 做反向），时间约 2–4 倍梯度。**失效条件：** `detach`、条件索引与离散分支截断梯度；就地修改破坏前向值，框架会报错或要求 clone（[PyTorch Autograd 文档](source:pytorch-autograd)）；softmax/exp 未平移可能溢出产生 NaN；自定义反向规则写错形状或转置时程序仍运行但数值错误；浮点非结合性使累加顺序影响误差。高精度、低精度训练都应做数值检查。

## 手算示例：二次型、线性层与向量积

**例 1：非对称二次型。** 取 $A=\begin{pmatrix}2&1\\0&3\end{pmatrix}$、$x=(1,2)^\top$，$f=x^\top Ax=2x_1^2+x_1x_2+3x_2^2$。在 $x=(1,2)$ 处 $f=16$，且

$$
A+A^\top=\begin{pmatrix}4&1\\1&6\end{pmatrix},\qquad
\nabla f(1,2)=\begin{pmatrix}4&1\\1&6\end{pmatrix}\begin{pmatrix}1\\2\end{pmatrix}=\begin{pmatrix}6\\13\end{pmatrix}.
$$

直接求偏导核对：$\partial f/\partial x_1=4x_1+x_2=6$，$\partial f/\partial x_2=x_1+6x_2=13$；Hessian 为 $H=A+A^\top$。取 $v=(1,-1)^\top$，方向导数 $\nabla f^\top v=-7$；沿 $x+tv=(1+t,2-t)$ 展开

$$
f(x+tv)=2(1+t)^2+(1+t)(2-t)+3(2-t)^2=16-7t+4t^2,
$$

一次项 $-7$ 与方向导数一致，二阶导数 $8=v^\top Hv$。若误用 $2Ax$，得 $2(4,6)=(8,12)$，与正确梯度不同；$2Ax$ 只在 $A$ 对称时成立。

**例 2：线性层梯度。** 取 $W=\begin{pmatrix}1&2\\3&4\end{pmatrix}$、$x=(1,-1)^\top$、$t=(0,1)^\top$，则

$$
y=Wx=\begin{pmatrix}-1\\-1\end{pmatrix},\quad r=y-t=\begin{pmatrix}-1\\-2\end{pmatrix},\quad \ell=\frac12\|r\|_2^2=\frac52,\quad \nabla_W\ell=rx^\top=\begin{pmatrix}-1&1\\-2&2\end{pmatrix}.
$$

核对：把 $W_{11}$ 增 $\varepsilon$ 时 $r_1=-1+\varepsilon$，$\ell=2.5-\varepsilon+\frac12\varepsilon^2$，导数 $-1$ 等于 $(\nabla_W\ell)_{11}$；把 $W_{12}$ 增 $\varepsilon$ 时 $y_1$ 减 $\varepsilon$，导数 $+1$ 等于 $(\nabla_W\ell)_{12}$。

**例 3：VJP、JVP 与 HVP。** 取 $A=\begin{pmatrix}1&2\\0&1\end{pmatrix}$、$x=(1,-1)^\top$，$F(x)=Ax$，则 $J=A$、$Ax=(-1,-1)^\top$。取 $v=(1,1)^\top$，JVP 为 $Jv=Av=(3,1)^\top$；取 $u=(1,0)^\top$，$A^\top=\begin{pmatrix}1&0\\2&1\end{pmatrix}$，VJP 为 $J^\top u=A^\top u=(1,2)^\top$。伴随恒等式：$u^\top Jv=(1,0)\cdot(3,1)=3=(1,2)\cdot(1,1)=(J^\top u)^\top v$。对 $f(x)=\frac12\|Ax\|_2^2$，在 $x=(1,-1)$ 处 $f=1$，

$$
\nabla f=A^\top Ax=\begin{pmatrix}1&2\\2&5\end{pmatrix}\begin{pmatrix}1\\-1\end{pmatrix}=\begin{pmatrix}-1\\-3\end{pmatrix},\qquad H=A^\top A=\begin{pmatrix}1&2\\2&5\end{pmatrix}.
$$

取 $v=(1,1)^\top$，HVP 为 $Hv=(3,7)^\top$：沿 $v$ 走一步 $t$，梯度约增加 $t(3,7)$。

## 变体、比较与权衡

| 维度 | 反向模式（VJP，$J^\top v$） | 前向模式（JVP，$Jv$） |
| --- | --- | --- |
| 传播方向 | 输出→输入，乘局部 Jacobian 的转置 | 输入→输出，局部 Jacobian 乘切向量 |
| 单次扫描得到 | 一个输出伴随对应的全部输入梯度 | 一个输入方向对应的输出变化 |
| 标量损失 $m=1$ | 一次扫描得全部 $n$ 个梯度，代价与 $n$ 无关 | 需 $n$ 次扫描才能得完整梯度 |
| 向量输出 $m>1$ | 需 $m$ 次 VJP 得完整 Jacobian | 需 $n$ 次 JVP 得完整 Jacobian |
| 显存 | 保存前向中间量，可用检查点换显存 | 每步只需当前值与切向量，显存低 |
| 适合场景 | 大量参数、标量/少量输出、深度学习训练 | 少量输入、大量输出、方向导数、灵敏度分析 |

**softmax 的 Jacobian。** 令 $S=\sum_je^{z_j}$、$p_i=e^{z_i}/S$，直接求导得

$$
\frac{\partial p_i}{\partial z_j}
=\frac{e^{z_i}\delta_{ij}S-e^{z_i}e^{z_j}}{S^2}
=p_i(\delta_{ij}-p_j)
=\big(\operatorname{diag}(p)-pp^\top\big)_{ij}.
$$

它对称半正定且行和为零；反向传播经过 softmax 只需矩阵–向量乘，不必显式构造 $n\times n$ 矩阵。实现上优先用框架自动微分或手写 VJP 规则；需要二阶信息时先判断是否只需 HVP。

## 成立条件、反例与误区

1. **“反向模式对应 JVP，前向模式对应 VJP。”** 恰好相反：**反向模式对应 VJP（$J^\top v$），前向模式对应 JVP（$Jv$）**。这一混淆会同时导致成本判断错误：标量损失下反向一次即可得到全部梯度；若以为反向要按输入维数展开，会错误放弃反向传播；若以为前向一次够，则会漏掉其他输入方向的梯度。
2. **“$\nabla_x(x^\top Ax)=2Ax$ 对所有 $A$ 成立。”** 只有 $A$ 对称成立，一般梯度为 $(A+A^\top)x$。反例 $A=\begin{pmatrix}2&1\\0&3\end{pmatrix}$、$x=(1,2)$：正确梯度 $(6,13)$，而 $2Ax=(8,12)$。二次型只依赖 $A$ 的对称部分，但线性映射与外积中的非对称部分不能随意对称化。
3. **“Hessian 对称，所以 Jacobian 也对称。”** Hessian 对称需 $f\in C^2$；一般向量值映射的 Jacobian 是 $m\times n$，既非方阵也未必对称。ReLU 网络是分段线性函数，在活跃区域 Hessian 为零，在边界处不可微；非光滑映射不能套用经典 Hessian 对称结论。
4. **“自动微分是有限差分或符号求导。”** 自动微分对程序中每个基本运算应用链式法则，没有有限差分的截断误差，也不像符号求导那样展开表达式；但它仍受浮点舍入、溢出与非结合性影响，对 `argmax`、条件分支、离散采样只能给出所选分支或次梯度，必须按模型语义处理（[Baydin et al. 2018](source:baydin-2018-autodiff)）。
5. **“反向传播需要显式构造 Jacobian 再相乘。”** 实现只计算 VJP：每个算子给出 $\bar x=J_\phi^\top\bar y$ 的规则，从不构造 $J_\phi$；把 VJP 当完整 Jacobian 会错误估计内存为 $O(mn)$。
6. **“布局只是形式，转置随便放。”** 批量线性层中 $G^\top X$（$d\times n$）与 $XG^\top$（$m\times d$）通常形状不匹配；方阵时还可能静默算错。先标出 $m,n,d$ 并核对内积/迹配对可避免大部分转置错误。另外，$\log\det A$ 的梯度为 $A^{-\top}$（需可逆），并非任意 $A$ 都有 $A^{-1}$；半正定奇异矩阵需正则化或特征分解。

## 前沿与开放问题

- **二阶曲率与大模型适配器。** 自然梯度与 K-FAC 用 Fisher 信息矩阵（Hessian 的 Gauss–Newton 近似）改进优化，[Martens 2020](source:martens-2020-natural-gradient) 综述其几何与计算。2026 年 KDD 2027 录用的同行评议工作 [NG-LoRA](source:ng-lora-2026) 把 LoRA 初始化写成秩约束自然梯度目标的闭式解，用单次前向-反向在小校准集上估计 K-FAC/Fisher 曲率；其分布式/量化下的曲率估计、泛化以及与其他 PEFT 的理论比较仍待研究。
- **Jacobian 拉回与激活干预。** 2026 年 arXiv 预印本 [FishBack](source:fishback-2026) 指出激活干预默认欧氏几何会忽略 softmax 层的不确定性结构，提出用 softmax 层 Fisher 信息经 Jacobian 拉回到中间层，设计更稳定、副作用更小的激活 steering。该工作为预印本，跨层/跨模型扩展、复杂概念与非线性层几何、以及因果验证仍是开放问题。
- **规模与低精度。** 万亿参数与长上下文下，HVP、分块二阶近似、检查点与分布式 VJP 的代价仍是瓶颈；非光滑/离散操作的梯度语义、量化与并行归约下的数值正确性也是活跃问题。PyTorch 官方文档（2025）记录动态图与 `backward` 语义及陷阱（[pytorch-autograd](source:pytorch-autograd)）。

## 自测与面试追问

1. **概念题：** 为什么说导数是局部线性映射？梯度、Jacobian、Hessian 在本单元的布局约定下是什么形状？  
   *要点：* $F(x+\delta)=F(x)+J\delta+o(\|\delta\|)$；梯度 $n\times1$，Jacobian $m\times n$，Hessian $n\times n$ 且 $f\in C^2$ 时对称；矩阵变量梯度与变量同形。
2. **区分题：** VJP 与 JVP 分别是什么？对应哪种自动微分模式？为什么标量损失下反向模式只需一次扫描？  
   *要点：* VJP 是 $J^\top v$，反向模式从输出传播伴随；JVP 是 $Jv$，前向模式传播输入切向量。标量损失 $m=1$ 时 $J^\top\cdot1$ 即完整梯度，故反向一次得全部输入梯度，前向需 $n$ 次。
3. **推导题：** 推导 $f(x)=x^\top Ax$ 的梯度与 Hessian，并用 $A=\begin{pmatrix}2&1\\0&3\end{pmatrix}$、$x=(1,2)$ 核对。  
   *要点：* 展开 $f(x+h)-f(x)=h^\top(A^\top+A)x+h^\top Ah$，得梯度 $(A^\top+A)x$、Hessian $A+A^\top$；代入得梯度 $(6,13)$，Hessian $\begin{pmatrix}4&1\\1&6\end{pmatrix}$。
4. **计算题：** 设 $A=\begin{pmatrix}1&2\\0&1\end{pmatrix}$、$x=(1,-1)$、$v=(1,1)$、$u=(1,0)$，求 $Jv$、$J^\top u$ 以及 $f(x)=\frac12\|Ax\|^2$ 沿 $v$ 的 HVP。  
   *要点：* $Jv=(3,1)^\top$；$J^\top u=(1,2)^\top$；$\nabla f=A^\top Ax=(-1,-3)^\top$，$H=A^\top A=\begin{pmatrix}1&2\\2&5\end{pmatrix}$，$Hv=(3,7)^\top$。
5. **设计题：** 自写反向规则训练不收敛但梯度形状正确，应检查哪些假设？  
   *要点：* 核对布局与转置（$\nabla_W=G^\top X$ 而非 $XG^\top$）；检查局部 VJP 是否满足伴随恒等式；检查 `detach`/条件分支是否截断梯度；检查就地操作、保存值与 softmax 数值稳定；用中心差分抽查分量；区分 HVP 与完整 Hessian。

## 参考资料与覆盖检查

- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：矩阵微积分与反向传播（[goodfellow-dl](source:goodfellow-dl)）。
- Atılım Güneş Baydin et al., *Automatic Differentiation in Machine Learning: A Survey*（JMLR, 2018）：VJP/JVP 与计算图（[baydin-2018-autodiff](source:baydin-2018-autodiff)）。
- PyTorch Team, *PyTorch Autograd Documentation*（2025）：动态图与 `backward` 语义（[pytorch-autograd](source:pytorch-autograd)）。
- James Martens, *New Insights and Perspectives on the Natural Gradient Method*（JMLR, 2020）：Fisher/Hessian 与自然梯度（[martens-2020-natural-gradient](source:martens-2020-natural-gradient)）。
- Yan Wen et al., *NG-LoRA*（KDD 2027 录用，2026）（[ng-lora-2026](source:ng-lora-2026)）；Sihan Wang et al., *FishBack*（2026，arXiv 预印本）（[fishback-2026](source:fishback-2026)）。

**覆盖检查。** 要点① 梯度、Jacobian、Hessian 的形状与布局见“定义”与布局表；② 计算图上的矩阵链式法则见“推导 1”与反向算法；③ 二次型梯度与 Hessian 对称性见“推导 2”与例 1；④ VJP 对应反向模式、JVP 对应前向模式及完整推导见“推导 3–4”、算法与误区 1。边界：范数与半正定归 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)，谱分解与条件数归 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)，高阶张量收缩归 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)。
