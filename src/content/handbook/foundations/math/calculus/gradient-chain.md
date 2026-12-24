---
uid: fnd.math.calculus.gradient-chain
kind: unit
title: 偏导、梯度与链式法则
description: 从偏导与方向导数出发建立梯度和 Jacobian 的形状约定，推导多元链式法则与反向模式 VJP，并连接到 Hessian、二阶近似及归一化流中的变量替换。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要偏导、梯度与链式法则

考虑两层网络：$x\in\mathbb{R}^n$，$u=W_1x+b_1$，$y=W_2u+b_2$，损失 $\mathcal{L}=\ell(y)$ 是标量，参数却有上百万个。逐参数做有限差分需要上百万次前向计算；逐层手推公式又容易在转置和形状上出错。多元微分用两个对象解决这一矛盾：**梯度**把各方向的局部变化率汇总成一个最速上升方向，**链式法则**把复合函数的变化率拆成局部导数的乘积。把链式法则放到有向无环计算图上并按逆拓扑序复用局部 Jacobian，就得到反向模式自动微分（VJP），它是反向传播与所有现代自动微分框架的数学核心。本单元结束时，你应能

- 区分偏导数存在、方向导数存在与可微，证明梯度方向是最速上升方向；
- 在统一的梯度布局（分母/Jacobian 约定）下写出梯度、Jacobian、Hessian 与 VJP/JVP 的形状，并说明与其他布局的转置关系；
- 推导多元链式法则，解释反向模式为什么对应 VJP 而非 JVP，并给出复杂度与内存代价；
- 说明 Hessian 对称性的 $C^2$ 条件，把它作为二阶泰勒近似的输入；
- 由链式法则推出多元积分变量替换与 Jacobian 行列式，理解归一化流与扩散模型的密度变换接口。

先修是 [线性代数与矩阵分析](topic:fnd.math.linear) 中的内积、矩阵乘法与范数，可回看 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms) 与 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)。本单元只建立数学接口；更系统的矩阵求导恒等式与自动微分实现见 [矩阵微积分与自动微分](unit:fnd.math.linear.matrix-calculus)，优化算法见 [无约束极值与梯度法](unit:fnd.math.calculus.unconstrained)。

直觉上，把 $f:\mathbb{R}^n\to\mathbb{R}$ 看成地形：偏导是沿坐标轴的坡度，梯度把各坐标坡度装进向量，方向导数是沿任意方向 $v$ 的坡度。这个“最陡方向”直觉只在欧氏内积、可微与局部尺度一致时成立；坐标缩放、尖点和大步长都会破坏它。

## 定义、符号与假设：偏导、方向导数与梯度

设 $U\subseteq\mathbb{R}^n$ 为开集，$f:U\to\mathbb{R}$。

- **偏导数**：$\dfrac{\partial f}{\partial x_i}(x)=\lim_{t\to0}\dfrac{f(x+te_i)-f(x)}{t}$，$e_i$ 为第 $i$ 个标准基向量。
- **梯度**：本手册统一采用**梯度布局（分母/Jacobian 约定）**，把梯度写成与变量同形的列向量
  $$
  \nabla f(x)=\left(\frac{\partial f}{\partial x_1}(x),\dots,\frac{\partial f}{\partial x_n}(x)\right)^\top\in\mathbb{R}^{n\times1}.
  $$
- **方向导数**：$D_vf(x)=\lim_{t\to0}\dfrac{f(x+tv)-f(x)}{t}$。
- **可微性（Fréchet）**：若存在 $a\in\mathbb{R}^n$ 使 $f(x+h)=f(x)+a^\top h+o(\|h\|_2)$（$h\to0$），则称 $f$ 在 $x$ 可微，且 $a=\nabla f(x)$。可微必连续且所有方向导数存在；反之不成立。

对向量值映射 $F:U\subseteq\mathbb{R}^n\to\mathbb{R}^m$，**Jacobian** 定义为
$$
J_F(x)=\frac{\partial F}{\partial x}\in\mathbb{R}^{m\times n},\qquad
(J_F)_{ij}=\frac{\partial F_i}{\partial x_j}.
$$
对 $C^2$ 函数 $f:\mathbb{R}^n\to\mathbb{R}$，**Hessian** 为 $H_f(x)=\nabla^2f(x)\in\mathbb{R}^{n\times n}$，$(H_f)_{ij}=\partial^2f/\partial x_i\partial x_j$。

**形状约定。** 本手册与矩阵微积分单元统一采用同一梯度布局（分母/Jacobian 约定）：标量对列向量求导得同维列向量（$n\times1$），向量对向量求导得 $m\times n$ 矩阵（$J_{ij}=\partial F_i/\partial x_j$）。严格按教材术语，前者属于分母布局、后者属于分子/Jacobian 布局；不同教材的其他约定会对其中一部分取转置，本手册以表中形状为准，两种约定不能混用。

| 对象 | 形状 | 微分关系 | 用途 |
| --- | --- | --- | --- |
| 梯度 $\nabla f$ | $n\times1$ | $df=\nabla f^\top dx$ | 最速上升方向 |
| Jacobian $J_F$ | $m\times n$ | $dF=J_F\,dx$ | 链式法则矩阵相乘 |
| Hessian $H_f$ | $n\times n$ | $d\nabla f=H_f\,dx$ | 曲率、二阶泰勒、牛顿法 |
| 矩阵梯度 $\nabla_A\phi$ | 与 $A$ 同形 | $d\phi=\operatorname{tr}((\nabla_A\phi)^\top dA)$ | 权重梯度 |
| VJP | 映射 $\mathbb{R}^m\to\mathbb{R}^n$ | $v\mapsto J_F^\top v$ | 反向模式 |
| JVP | 映射 $\mathbb{R}^n\to\mathbb{R}^m$ | $u\mapsto J_Fu$ | 前向模式 |

对 $F(x)=Wx+b$（$W\in\mathbb{R}^{m\times n}$）有 $J_F=W$。若标量损失 $\mathcal{L}$ 对 $u=Wx$ 的梯度为 $g\in\mathbb{R}^m$，则 $\partial\mathcal{L}/\partial x=W^\top g$、$\partial\mathcal{L}/\partial W=gx^\top$、$\partial\mathcal{L}/\partial b=g$。这可直接由 $d\mathcal{L}=g^\top W\,dx=(W^\top g)^\top dx$ 与 $d\mathcal{L}=\operatorname{tr}(g^\top dW\,x)=\operatorname{tr}((gx^\top)^\top dW)$ 验证。

## 推导：方向导数、链式法则与 Hessian 对称性

### 方向导数与最速上升

若 $f$ 在 $x$ 可微，取 $h=tv$、$t\to0$：
$$
f(x+tv)=f(x)+t\nabla f(x)^\top v+o(|t|\|v\|_2)
\;\Longrightarrow\;
D_vf(x)=\nabla f(x)^\top v.
$$
对单位方向 $\|v\|_2=1$，由柯西–施瓦茨不等式 $|D_vf(x)|\le\|\nabla f(x)\|_2$，当 $\nabla f(x)\ne0$ 时取 $v=\nabla f(x)/\|\nabla f(x)\|_2$ 达到等号，故梯度指向最速上升方向，负梯度指向最速下降方向，最大方向导数等于 $\|\nabla f\|_2$。该结论依赖欧氏范数；换用加权内积时最速方向变为 $A^{-1}\nabla f$，逆 Hessian 预条件即取 $A=H$。

### 多元链式法则

设 $G:\mathbb{R}^n\to\mathbb{R}^m$ 在 $x$ 可微，$F:\mathbb{R}^m\to\mathbb{R}^p$ 在 $G(x)$ 可微。令 $y=G(x)$，则
$$
G(x+h)=G(x)+J_G(x)h+o(\|h\|_2),\qquad
F(y+k)=F(y)+J_F(y)k+o(\|k\|_2).
$$
代入 $k=G(x+h)-G(x)=J_G(x)h+o(\|h\|_2)$，注意 $\|k\|_2=O(\|h\|_2)$ 使高阶项仍为 $o(\|h\|_2)$，得
$$
J_{F\circ G}(x)=J_F(G(x))\,J_G(x).
$$
当 $p=1$ 时 $J_F$ 退化为行向量 $(\nabla F)^\top$，故
$$
\nabla_x F(G(x))=J_G(x)^\top\nabla_y F(y)\in\mathbb{R}^{n\times1}.
$$
形状核对：$(n\times m)(m\times1)=n\times1$。只要知道计算图中每个基本操作的局部 VJP，就能组合出总导数。

### 计算图与反向模式 VJP

把计算表示成 DAG：节点 $v$ 存张量值，边表示可微操作。对标量输出 $\mathcal{L}$，定义伴随量 $\bar v=\partial\mathcal{L}/\partial v$。若 $v=f(u)$，则 $\bar u=J_{v\leftarrow u}^\top\bar v$；若 $u$ 被多个下游节点使用，则把贡献相加：
$$
\bar u=\sum_{v:\,u\to v}J_{v\leftarrow u}^\top\bar v.
$$
从 $\bar{\mathcal{L}}=1$ 出发按逆拓扑序计算即可。工程上局部 Jacobian 不必显式物化：逐元素乘法 $v=u\odot w$ 的 VJP 是 $\bar u=\bar v\odot w$；softmax $p=\operatorname{softmax}(z)$ 的 Jacobian 为 $J=\operatorname{diag}(p)-pp^\top$，但 VJP 可写成
$$
\bar z=J^\top\bar p=p\odot\big(\bar p-(p^\top\bar p)\mathbf{1}\big),
$$
把 $O(k^2)$ 的矩阵构造降为 $O(k)$。

反向模式计算的是 VJP（$J^\top v$），前向模式计算的是 JVP（$Ju$）；标量损失（$m=1$）时一次 VJP 就得到对全部参数的梯度，而前向模式需要 $n$ 次方向传播。把两者说反是常见错误。

### Hessian 对称性与二阶近似

若 $f$ 在开集上 $C^2$，则混合偏导可交换（Schwarz 定理），$H_f(x)$ 对称并可正交对角化。只假设二阶偏导存在而不连续时可能失效：令 $f(0,0)=0$，$(x,y)\ne(0,0)$ 时 $f(x,y)=xy(x^2-y^2)/(x^2+y^2)$，直接计算得 $\partial_x(\partial_y f)(0,0)=1$，而 $\partial_y(\partial_x f)(0,0)=-1$。实际模型在 $C^2$ 区域之外（如 ReLU、max-pooling）二阶导数通常只分片存在。

对 $C^2$ 函数，二阶展开的积分余项与 Peano 形式为
$$
f(x+d)=f(x)+\nabla f(x)^\top d+\int_0^1(1-t)\,d^\top H_f(x+td)\,d\,dt
=f(x)+\nabla f(x)^\top d+\tfrac12d^\top H_f(x)d+o(\|d\|_2^2).
$$
二次项只依赖 $H$ 的对称部分；沿单位方向 $v$ 的二阶方向导数为 $v^\top Hv$。它是 [泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex) 与 [无约束极值与梯度法](unit:fnd.math.calculus.unconstrained) 的直接输入。需要 $Hv$ 而不构造 $H$ 时，可用自动微分算 Hessian-向量积（HVP），成本与一次梯度同阶。

### 变量替换、Jacobian 行列式与归一化流

设 $T:U\to\mathbb{R}^n$ 是 $C^1$ 双射且 $\det J_T(x)\ne0$。对可积函数 $g$，多元积分变量替换为
$$
\int_{T(U)}g(y)\,dy=\int_U g(T(x))\,\bigl|\det J_T(x)\bigr|\,dx.
$$
$|\det J_T(x)|$ 是局部体积缩放因子。若 $Y=T(X)$ 且 $x=T^{-1}(y)$，密度变换为
$$
p_Y(y)=p_X\bigl(T^{-1}(y)\bigr)\bigl|\det J_{T^{-1}}(y)\bigr|
=\frac{p_X(x)}{\bigl|\det J_T(x)\bigr|},\qquad
\log p_Y(y)=\log p_X(x)-\log\bigl|\det J_T(x)\bigr|.
$$
仿射情形 $T(x)=Ax$ 给出 $p_Y(y)=p_X(A^{-1}y)/|\det A|$：例如 $A=\operatorname{diag}(2,1/2)$ 时 $|\det A|=1$，体积不变，但 $y=(2,0)$ 处的密度等于标准二维正态在 $(1,0)$ 处的值 $(2\pi)^{-1}e^{-1/2}$。

**归一化流。** 若 $z=f_\theta(x)$ 是可逆可微映射，$z$ 服从简单分布 $p_Z$，则
$$
\log p_\theta(x)=\log p_Z\bigl(f_\theta(x)\bigr)+\log\bigl|\det J_{f_\theta}(x)\bigr|.
$$
一般稠密行列式需 $O(d^3)$；实际流模型用三角 Jacobian（自回归流）或耦合层，使行列式只需乘对角元，$O(d)$，但采样与密度评估成本往往不对称（见 [归一化流](unit:fnd.dl.generative.flows)）。

**扩散与连续时间接口。** 若变换由 $\dot x(t)=v_t(x(t))$ 定义，密度满足连续性方程
$$
\partial_t p_t(x)+\nabla\cdot\bigl(p_t(x)v_t(x)\bigr)=0,
$$
沿轨迹 $x(t)$ 用链式法则：
$$
\frac{d}{dt}\log p_t(x(t))
=\partial_t\log p_t+v_t^\top\nabla_x\log p_t
=-\nabla\cdot v_t=-\operatorname{tr}\!\left(J_{v_t}(x(t))\right),
$$
积分得瞬时变量替换公式
$$
\log p_t(x(t))=\log p_0(x(0))-\int_0^t\operatorname{tr}\!\left(J_{v_s}(x(s))\right)ds.
$$
高维显式求迹太贵，可用 Hutchinson 估计 $\operatorname{tr}(A)=\mathbb{E}_\epsilon[\epsilon^\top A\epsilon]$（$\mathbb{E}\epsilon\epsilon^\top=I$）。该接口要求映射可逆、足够光滑、Jacobian 非奇异；离散词元需要去量化或离散流，不能直接套用。

## 算法、复杂度与变体对比

反向模式自动微分流程（标量输出）：

```text
输入: 计算图 G=(V,E), 参数叶节点 θ, 标量损失 L
1. 前向: 按拓扑序计算节点值，保存反向所需中间量
2. 初始化: L_bar ← 1; 其余节点 bar ← 0
3. 反向: 按逆拓扑序处理 v = f(u1, ..., uk):
       对每个输入 ui: u_bar_i ← u_bar_i + J_{v←ui}^T v_bar
4. 返回每个参数叶节点的 bar θ
```

若节点局部 VJP 成本为 $c_v$，一次反向传播时间为 $O(\sum_v c_v)$，通常与一次前向同阶；空间为保存中间量的 $O(|V|)$，可用梯度检查点以额外前向计算换取更低的激活内存。输出为 $m$ 维时，反向模式需 $m$ 次 VJP 才能得到完整 Jacobian，或前向模式需 $n$ 次 JVP。

| 方法 | 计算对象 | 一次传播代价 | 内存 | 适用与数值特点 |
| --- | --- | --- | --- | --- |
| 前向模式 JVP | $J_Fu$ | 一次前向量级，得一个方向 | $O(\Vert V\Vert )$ | 输入维数小、方向导数、JVP |
| 反向模式 VJP | $J_F^\top v$ | 一次前向量级，得一个输出种子 | $O(\Vert V\Vert )$，可检查点化 | 标量损失、参数极多；深度学习默认 |
| 有限差分 | 单个偏导近似 | 每参数一至两次函数求值 | $O(1)$ | 实现简单；步长受截断与舍入误差冲突，高维不可行 |
| 符号微分 | 表达式树 | 表达式可能膨胀 | 随表达式增长 | 精确但难处理控制流与大规模图 |

中心差分 $[f(x+\varepsilon e_i)-f(x-\varepsilon e_i)]/(2\varepsilon)$ 的截断误差为 $O(\varepsilon^2)$、舍入误差为 $O(\epsilon_{\text{mach}}/\varepsilon)$，双精度下最优误差约 $10^{-10}$–$10^{-11}$（步长约 $10^{-5}$–$10^{-6}$，依赖函数尺度），且每个参数至少两次求值；自动微分不受步长选择困扰。

## 手算示例：两层计算图、梯度与 Hessian

**例一：线性层的 VJP。** 取
$$
W=\begin{pmatrix}1&2\\0&-1\end{pmatrix},\quad
x=\begin{pmatrix}1\\2\end{pmatrix},\quad
y=\begin{pmatrix}3\\0\end{pmatrix},\quad
\mathcal{L}=\tfrac12\|Wx-y\|_2^2.
$$
前向：$u=Wx=(5,-2)^\top$，残差 $r=u-y=(2,-2)^\top$，$\mathcal{L}=4$。反向：$\bar r=r$，故
$$
\nabla_x\mathcal{L}=W^\top\bar r=(2,6)^\top,\qquad
\nabla_W\mathcal{L}=\bar r\,x^\top=\begin{pmatrix}2&4\\-2&-4\end{pmatrix},\qquad
\nabla_y\mathcal{L}=-\bar r=(-2,2)^\top.
$$
核对：展开 $\mathcal{L}=\tfrac12[(x_1+2x_2-3)^2+x_2^2]$，在 $x=(1,2)$ 处 $\partial\mathcal{L}/\partial x_1=2$、$\partial\mathcal{L}/\partial x_2=2\cdot2+2=6$，一致。取 $\eta=0.1$ 做一步梯度下降，$W$ 变为 $\begin{pmatrix}0.8&1.6\\0.2&-0.6\end{pmatrix}$。再验证 softmax：$p=(0.5,0.5)^\top$、$\bar p=(1,-1)^\top$ 时 $p^\top\bar p=0$，$\bar z=p\odot\bar p=(0.5,-0.5)^\top$，与显式 $J^\top\bar p$ 相同。

**例二：Hessian 与二阶展开。** 设 $f(x_1,x_2)=x_1^2+3x_1x_2+x_2^2$，则
$$
\nabla f(x)=\begin{pmatrix}2x_1+3x_2\\3x_1+2x_2\end{pmatrix},\qquad
H=\begin{pmatrix}2&3\\3&2\end{pmatrix}.
$$
在 $x=(1,-1)$：$\nabla f=(-1,1)^\top$，$f=-1$，$H$ 的特征值为 $5$（特征向量 $(1,1)^\top/\sqrt2$）与 $-1$（特征向量 $(1,-1)^\top/\sqrt2$），故曲率在两个主方向上符号相反；但该点梯度不为零，并非驻点（真正的驻点 $(0,0)$ 处 $H$ 同样不定，是鞍点）。函数为二次，二阶泰勒展开精确：
$$
f\bigl((1,-1)+d\bigr)=-1-d_1+d_2+d_1^2+3d_1d_2+d_2^2.
$$
取 $d=(0.1,-0.2)$：线性项 $-0.3$，二次项 $0.01-0.06+0.04=-0.01$，得 $-1.31$；直接代入 $f(1.1,-1.2)=1.21-3.96+1.44=-1.31$，一致。

**例三：三角变换的密度。** 令 $T(x_1,x_2)=(x_1,e^{x_1}x_2)$，则
$$
J_T=\begin{pmatrix}1&0\\e^{x_1}x_2&e^{x_1}\end{pmatrix},\qquad \det J_T=e^{x_1},\qquad T^{-1}(y)=(y_1,e^{-y_1}y_2).
$$
若 $X\sim\mathcal{N}(0,I_2)$，在 $y=(1,1)$ 处 $x=(1,e^{-1})$，
$$
\log p_Y(1,1)=\log p_X(1,e^{-1})+\log|\det J_T(1,e^{-1})|
=\log p_X(1,e^{-1})+1.
$$
三角矩阵的行列式只读对角元，因此稳定且便宜。

## 成立条件、反例、误区与边界

1. **“偏导数都存在就可微。”** 取 $f(0,0)=0$，$(x,y)\ne(0,0)$ 时 $f(x,y)=xy/\sqrt{x^2+y^2}$。原点处两个偏导均为 0，沿方向 $(a,b)$ 的方向导数为 $ab/\sqrt{a^2+b^2}$；方向 $(1,1)$ 给出 $1/\sqrt2$，方向 $(1,0)$ 给出 0，它不是方向的线性函数 $\nabla f^\top v$，故函数在原点不可微（即使它连续且所有方向导数存在）。
2. **“反向模式算的是 JVP。”** 反向传播的是伴随向量 $J^\top v$（VJP），前向模式传播 $Ju$（JVP）。标量损失对 $n$ 维参数反向只需一次传播，前向需 $n$ 次方向传播。
3. **“梯度就是最速下降方向。”** 仅在欧氏内积、可微且步长足够小时成立；坐标缩放会改变方向和条件数；$\|x\|_1$、$\max_i f_i$ 等非光滑函数在尖点处需要次梯度或近端算子；自动微分在不可微点的取值是框架约定（如 ReLU 在 0 处常取 0），不保证是某个特定广义导数。
4. **“Hessian 总是对称的。”** 需要混合偏导连续。上述 $f=xy(x^2-y^2)/(x^2+y^2)$ 在原点给出 $\partial_x(\partial_y f)=1$、$\partial_y(\partial_x f)=-1$。
5. **“变量替换只要乘 Jacobian 行列式。”** 必须取绝对值的行列式，并要求映射在有效区域内双射、Jacobian 非奇异（或退化集测度为零）。归一化流的可逆性是强约束；离散数据需要去量化或离散流。
6. **“似然公式中的散度迹可随便估计。”** 连续时间公式需要解轨迹与足够光滑的速度场；Hutchinson 估计无偏但方差随维数增大，流匹配训练避开显式似然不代表这些量不重要。Taylor 二阶模型也只在局部成立，Hessian 在一点正定不保证全局凸（详见 [泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex)）。

## 前沿与开放问题

- **连续流与精确似然**：流匹配与扩散模型用连续流定义生成过程，Jacobian 行列式与散度迹决定精确似然能否计算。2024 年技术指南系统整理了流匹配、条件流匹配与 ODE 采样的关系（[Lipman et al., 2024](source:flow-matching-guide-2024)，arXiv 预印本）；2026 年有将扩散、score 与流匹配统一到测度论视角的预印本（[Ranganath & Singhal, 2026](source:unified-diffusion-view-2026)，arXiv 预印本）。开放问题包括高维精确似然的成本、ODE 数值误差、迹估计方差与训练/采样权衡。
- **Jacobian 拉回与曲率**：2026 年有工作把 softmax 层 Fisher 度量经 Jacobian 拉回到隐藏层来设计激活干预（[Wang et al., 2026](source:fishback-2026)，arXiv 预印本），其可扩展性、跨模型一致性与因果验证仍无定论；预印本结果不应视为通用结论。
- **高阶与结构化导数**：HVP/JVP 的批量计算、稀疏或张量结构下的自动微分、低精度算术中的导数误差，是与大模型训练推理密切相关的工程前沿。

## 自测与面试追问

以下为自测题，不是企业真题。

1. **概念题**：为什么 $\nabla f$ 指向最速上升方向？若范数换成 $\|v\|_A=\sqrt{v^\top Av}$（$A\succ0$），最速上升方向是什么？  
   *要点*：$D_vf=\nabla f^\top v$ 与柯西–施瓦茨给出最大值 $\|\nabla f\|$；换内积后令 $w=A^{1/2}v$，方向为 $A^{-1}\nabla f$（归一化后）。
2. **推导题**：写出 $J_{F\circ G}=J_FJ_G$ 的推导，指出每步使用的前提。  
   *要点*：$G,F$ 分别在 $x,G(x)$ 可微，余项 $o(\|h\|)$ 与 $O(\|h\|)$ 相乘仍为高阶项。
3. **计算题**：对上面的 $W,x,y$，求 $\nabla_x\mathcal{L}$ 与 $\nabla_W\mathcal{L}$ 并核对形状。  
   *要点*：$Wx=(5,-2)^\top$，$r=(2,-2)^\top$，$\nabla_x=(2,6)^\top$，$\nabla_W=rx^\top=\begin{pmatrix}2&4\\-2&-4\end{pmatrix}$。
4. **设计题**：$10^8$ 参数、标量损失，选前向还是反向模式？显存不足时如何权衡？  
   *要点*：反向模式一次 VJP 得全部参数梯度；前向需要 $10^8$ 次传播。用检查点重算部分激活，以时间换内存。
5. **应用题**：对 $T(x_1,x_2)=(x_1,e^{x_1}x_2)$，写出密度变换中的逆映射与行列式，说明三角 Jacobian 的好处。  
   *要点*：$T^{-1}(y)=(y_1,e^{-y_1}y_2)$，$|\det J_T|=e^{x_1}=e^{y_1}$，$p_Y(y)=e^{-y_1}p_X(y_1,e^{-y_1}y_2)$；行列式只乘对角元，$O(d)$。

## 参考资料与覆盖检查

- Ian Goodfellow, Yoshua Bengio, Aaron Courville, *Deep Learning*（MIT Press, 2016）：多元微积分、链式法则与反向传播的教材讲解（[Goodfellow et al., 2016](source:goodfellow-dl)）。
- Stephen Boyd & Lieven Vandenberghe, *Convex Optimization*（Cambridge University Press, 2004）：向量/矩阵导数、梯度与 Hessian 的数学背景（[Boyd & Vandenberghe, 2004](source:boyd-cvx)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: Advanced Topics*（MIT Press, 2023）：归一化流、扩散与密度变换（[Murphy, 2023](source:murphy-pml2)）。
- Danilo Jimenez Rezende & Shakir Mohamed, *Variational Inference with Normalizing Flows*（ICML 2015）：变量替换与流模型密度的经典论文（[Rezende & Mohamed, 2015](source:rezende-2015-flows)）。
- Yaron Lipman et al., *Flow Matching Guide and Code*（2024，arXiv 预印本技术指南）：连续流与条件流匹配（[Lipman et al., 2024](source:flow-matching-guide-2024)）。

**覆盖检查。** 本单元覆盖全部要点：① 偏导数、方向导数与梯度的几何意义——见定义与“方向导数与最速上升”；② 多元链式法则与计算图局部梯度复用——见“多元链式法则”“计算图与反向模式 VJP”及例一；③ 标量-向量-矩阵导数形状约定及转置规则——见布局表与 VJP/JVP 讨论；④ Hessian 对称性与二阶泰勒近似输入——见“Hessian 对称性与二阶近似”及例二。按调研建议补充了 VJP/JVP 与前后向模式的对应、Hessian-向量积接口，以及变量替换、Jacobian 行列式与归一化流/扩散的密度接口。本单元止于求导与体积变换的数学；矩阵微积分单元继续讲矩阵导数恒等式与 AD 工程，[泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex) 使用这里的结果讨论近似与凸性，不重复链式法则推导。
