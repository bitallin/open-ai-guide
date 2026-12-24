---
uid: fnd.dl.generative.flows
kind: unit
title: 归一化流、可逆变换与变量替换
description: 从变量替换公式推导归一化流的精确对数似然，分析 RealNVP 耦合层、MAF/IAF 与连续流的雅可比结构与计算代价，并用一维与二维数值例子复算 log-det 与密度变化。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么需要归一化流

VAE 通过近似后验和 ELBO 换来了可处理的训练目标，但下界与真实似然之间有间隙，样本也可能因重建假设而模糊；GAN 用博弈绕开似然，却没有可直接计算的密度。**归一化流（normalizing flow）** 试图同时得到三件事：**可精确计算的似然、可精确的双向变换、可并行或高效的密度评估**。它的基本构造非常直接：选一个简单基分布（如标准高斯），用一系列可逆且可微的变换把基分布“推”成复杂数据分布；变量替换公式告诉我们对数密度的精确变化量。

这条路线由 Rezende 与 Mohamed 引入变分推断，用可逆变换增强后验 $q$ 的灵活度 [rezende-2015-flows](source:rezende-2015-flows)；RealNVP 用仿射耦合层把流扩展到高维密度估计 [dinh-2016-realnvp](source:dinh-2016-realnvp)。归一化流还是理解连续时间生成模型、神经常微分方程与 [扩散模型与流匹配](topic:fnd.dl.diffusion) 的重要桥梁：连续归一化流通过 ODE 定义连续变换，而流匹配则把“学习变换”改成“回归概率路径的速度场”。学完本单元，你应能

- 写出并证明多维变量替换公式，明确可逆、可微、同维度与雅可比非零等条件；
- 解释复合流、耦合层与自回归流的三角雅可比结构，手算 log-det 与密度比；
- 区分 RealNVP/Glow、MAF/IAF 与连续流的计算方向、表达能力与采样/密度评估代价；
- 说明可逆性、维度保持、拓扑与数值积分带来的限制，区分归一化流、变分流与流匹配的不同目标。

先修：[概率论基础](topic:fnd.math.probability) 中的密度变换与多元分布（可先读 [常见分布](unit:fnd.math.probability.distributions)）、[矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus) 中的 Jacobian 与链式法则，以及 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中行列式与可逆性的几何直觉。需要变分推断背景时可回到 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo) 与 [变分推断](unit:fnd.ml.bayes.vi)。

## 先修与直觉

想象把一团概率质量从标准高斯“挤”到数据形状上。一个可微可逆变换会把空间中的小体积元放大或缩小；为了让总概率质量保持为一，概率密度必须按体积变化的倒数缩放。线性变换中体积缩放由 $|\det A|$ 给出；一般变换在局部由 Jacobian 行列式 $|\det J_f(z)|$ 给出。于是若 $x=f(z)$，直觉上的关系是

$$
p_X(x)=\frac{p_Z(z)}{|\det J_f(z)|},
\qquad z=f^{-1}(x).
$$

这就是变量替换公式。把多个可逆层串起来，体积缩放因子相乘，对数密度变化量相加；训练时最大化 $\log p_X(x)$ 等价于最小化负对数似然。采样更简单：从基分布取样，逐层正向变换即可。**归一化流的“美”在于密度与采样共享同一组可逆映射；它的“难”也在于此——每一步都必须是可逆的，而且雅可比行列式必须算得起。**

直觉的边界有三个。第一，**流的维度必须保持不变**：一个从 $\mathbb R^D$ 到 $\mathbb R^D$ 的双射不能把数据压缩到更低维流形；要降维需借助条件分解、变分下界或额外变量。第二，**连续可逆映射保持拓扑性质**：标准高斯的支撑是整个 $\mathbb R^D$（密度处处为正，支撑连通），若变换是到 $\mathbb R^D$ 的同胚，则输出密度仍处处为正，不能精确得到有零密度间隙的分离支撑或低维支撑上的分布；它可以近似多峰，但“精确零质量区域”做不到。第三，**可逆不等于易算**：一般稠密 Jacobian 的行列式代价 $O(D^3)$ 且数值不稳定，因此实际流模型必须设计成三角 Jacobian、对角/块对角或连续时间形式。

## 严格定义、符号与假设

**定义（可逆变换与流）。** 设 $\mathcal X=\mathbb R^D$，基分布 $p_Z$ 有密度。函数 $f_\theta:\mathbb R^D\to\mathbb R^D$ 若为双射、连续可微且其逆 $f_\theta^{-1}$ 也连续可微（即微分同胚），则定义了一个流层。把多层变换复合

$$
f_\theta=f_{\theta_K}\circ\cdots\circ f_{\theta_1},
\qquad x=f_\theta(z),\quad z\sim p_Z,
$$

得到生成分布 $p_X$。如果每层都是微分同胚，$f_\theta$ 也是微分同胚，其 Jacobian 可逆。

**定义（变量替换与精确对数似然）。** 在 $f_\theta$ 为微分同胚的假设下，

$$
p_X(x)=p_Z\bigl(f_\theta^{-1}(x)\bigr)
\left|\det \frac{\partial f_\theta^{-1}(x)}{\partial x}\right|
=\frac{p_Z\bigl(f_\theta^{-1}(x)\bigr)}
{\left|\det \frac{\partial f_\theta}{\partial z}\bigl(f_\theta^{-1}(x)\bigr)\right|}.
$$

定义 $z=f_\theta^{-1}(x)$，并对两边取对数：

$$
\log p_X(x)=\log p_Z(z)-\log\left|\det J_{f_\theta}(z)\right|,
\qquad J_f(z)=\frac{\partial f(z)}{\partial z}.
$$

若 $f=f_K\circ\cdots\circ f_1$，链式法则给出

$$
\log p_X(x)=\log p_Z(z_0)-\sum_{k=1}^{K}\log\left|\det J_{f_k}(z_{k-1})\right|,
$$

其中 $z_0=f_1^{-1}\circ\cdots\circ f_K^{-1}(x)$，$z_k=f_k(z_{k-1})$。这就是“归一化流”名称的来源：每一步用变量替换追踪归一化常数；只要每层 log-det 可算，整体精确似然就可算，无需显式积分或近似后验。

**假设与约束。**

1. **同维度**：$f$ 的输入输出维度相同。若数据位于低维流形或需要用低维隐变量压缩高维观测，纯流需要维度增强、去量化或条件化，不能直接做无损失降维。
2. **双射与可微**：$f$ 可逆且正反都可微；因此不能在主干中使用 ReLU 这类不可逆逐元素函数（但耦合层中的条件网络可以是任意网络，因为它只计算变换参数而不构成被求逆的部分）。
3. **雅可比非零**：在几乎所有点上 $\det J_f(z)\neq0$；这也是局部可逆的条件之一。密度在 $f$ 的支撑上定义；若 $p_Z$ 为正则输出密度也为正，不能产生精确的零密度区域。
4. **数值可算性**：即使表达能力强，稠密 $D\times D$ 雅可比的行列式一般要 $O(D^3)$，且条件数差时不稳定；实际模型要求结构化 Jacobian（三角、块对角、对角）或连续时间积分。
5. **测度论版本**：离散数据没有相对于 Lebesgue 测度的密度，不能直接套用上述密度公式；需先做去量化（如加均匀噪声）或使用离散流/向量量化，并在报告中说明分布与似然定义。

**变分流（normalizing flow as variational family）。** 在 [VAE](unit:fnd.dl.generative.vae-elbo) 与一般变分推断中，我们常需要灵活的近似后验 $q_\phi(w\mid x)$。Rezende 与 Mohamed 的办法是：从简单基分布 $q_0(\varepsilon)$ 出发，施加 $K$ 个可逆映射 $w=f_K\circ\cdots\circ f_1(\varepsilon)$，得到

$$
\log q_K(w)=\log q_0(\varepsilon)
-\sum_{k=1}^{K}\log\left|\det J_{f_k}(w_{k-1})\right|,
$$

并用此 $q_K$ 计算 ELBO。这里的流用来降低近似后验与真实后验的 KL 间隙，不改变 ELBO 本身仍为下界的事实 [rezende-2015-flows](source:rezende-2015-flows)。这一视角与 [变分推断](unit:fnd.ml.bayes.vi) 的一般框架一致，区别只是把 $q$ 参数化为可逆流而不是独立高斯或全协方差高斯。

<figure class="theory-figure">
<svg viewBox="0 0 720 230" role="img" aria-labelledby="flow-fig-title flow-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="flow-fig-title">归一化流的正向采样与反向密度计算</title>
<desc id="flow-fig-desc">基分布经多个可逆层映射到数据分布；正向逐层采样得到样本，反向逐层求逆同时累加雅可比行列式的对数，从基密度减去这些项就得到精确对数似然。</desc>
<defs><marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-size="13" fill="#152234" text-anchor="middle" font-family="sans-serif">
<rect x="25" y="70" width="120" height="52" rx="9" fill="#e6f3ef" stroke="#057465"/>
<text x="85" y="92">基分布 pZ</text><text x="85" y="111">z ~ N(0,I)</text>
<rect x="195" y="70" width="110" height="52" rx="9" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="250" y="92">可逆层 f1</text><text x="250" y="111">log|det J1|</text>
<rect x="355" y="70" width="110" height="52" rx="9" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="410" y="92">可逆层 f2</text><text x="410" y="111">log|det J2|</text>
<rect x="520" y="70" width="170" height="52" rx="9" fill="#eef1fb" stroke="#4b5fa8"/>
<text x="605" y="92">数据分布 pX</text><text x="605" y="111">x = fK(...f1(z))</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#flow-arrow)">
<path d="M145 88 H191"/>
<path d="M305 88 H351"/>
<path d="M465 88 H516"/>
</g>
<g stroke="#057465" stroke-width="1.6" fill="none" marker-end="url(#flow-arrow)">
<path d="M145 112 H191" transform="translate(0,20)"/>
<path d="M305 112 H351" transform="translate(0,20)"/>
<path d="M465 112 H516" transform="translate(0,20)"/>
</g>
<g font-size="12" fill="#586779" font-family="sans-serif">
<text x="360" y="175" text-anchor="middle">正向采样：z → f1 → f2 → … → x（每层一次可逆计算）</text>
<text x="360" y="200" text-anchor="middle">反向求密度：x → fK⁻¹ → … → z，log pX(x) = log pZ(z) − Σ log|det Jk|</text>
</g>
</svg>
<figcaption>

图 1：离散归一化流的两个方向。正向（上）从基分布采样；反向（下）从数据求隐变量并累加各层 log-det，得到精确对数似然。耦合层和自回归流都通过三角 Jacobian 把 log-det 降到线性或逐层可算的代价。

</figcaption>
</figure>

## 推导：变量替换、耦合结构与连续时间

### 1. 变量替换公式的推导

先看一维情形。设 $f$ 严格单调且可微，$x=f(z)$。分布函数满足

$$
F_X(x)=P(X\le x)=P(f(Z)\le x)=P(Z\le f^{-1}(x))=F_Z(f^{-1}(x)).
$$

对 $x$ 求导并用链式法则，设 $g=f^{-1}$：

$$
p_X(x)=F_X'(x)=F_Z'(g(x))\,g'(x)
=p_Z(g(x))\,|g'(x)|,
$$

其中绝对值保证密度非负（$g$ 可能递减）。在 $D$ 维，取任意 Borel 集 $A$：

$$
P(X\in A)=P(Z\in f^{-1}(A))
=\int_{f^{-1}(A)}p_Z(z)\,\mathrm dz.
$$

在 $z=g(x)=f^{-1}(x)$ 下作变量替换（要求 $f$ 为 $C^1$ 微分同胚，$g$ 的 Jacobian 连续且非零）：

$$
\int_{f^{-1}(A)}p_Z(z)\,\mathrm dz
=\int_A p_Z(g(x))\left|\det\frac{\partial g(x)}{\partial x}\right|\mathrm dx.
$$

由于对任意 $A$ 成立，被积函数定义了 $X$ 的密度：

$$
p_X(x)=p_Z(g(x))\left|\det J_g(x)\right|.
$$

又因为 $g=f^{-1}$，在 $z=g(x)$ 处 $J_g(x)=J_f(z)^{-1}$，所以 $\det J_g(x)=1/\det J_f(z)$，代入得到 $p_X(x)=p_Z(z)/|\det J_f(z)|$，即所需公式。**每一步使用的条件**：$f$ 双射；$f$ 与 $f^{-1}$ 可微；$p_Z$ 有密度；变量替换定理适用。若 $f$ 不满足可逆或 Jacobian 奇异，变量替换公式不能这样写：例如 ReLU 逐元素网络把负数区间压到零，无法从输出唯一恢复输入，且输出分布可能有原子/低维支撑，没有普通密度。

**复合流的推导。** 若 $f=f_K\circ\cdots\circ f_1$，各层 Jacobian 满足 $J_f(z_0)=J_{f_K}(z_{K-1})\cdots J_{f_1}(z_0)$（$z_k=f_k(z_{k-1})$），行列式乘法给出

$$
\log|\det J_f(z_0)|=\sum_{k=1}^{K}\log|\det J_{f_k}(z_{k-1})|.
$$

因此只需设计每层 $f_k$ 使逆变换与 log-det 都便宜；整体深度可以表示复杂分布。

### 2. 仿射耦合层：RealNVP 的三角雅可比

RealNVP 的核心是**仿射耦合层** [dinh-2016-realnvp](source:dinh-2016-realnvp)。把输入 $x\in\mathbb R^D$ 分成两部分 $x=(x_A,x_B)$，其中 $x_A\in\mathbb R^{d_A}$、$x_B\in\mathbb R^{d_B}$。定义网络 $s_\theta,t_\theta:\mathbb R^{d_A}\to\mathbb R^{d_B}$（可以是任意深度的神经网络，不必可逆），再定义输出 $y=(y_A,y_B)$：

$$
\begin{aligned}
y_A&=x_A,\\
y_B&=x_B\odot\exp\bigl(s_\theta(x_A)\bigr)+t_\theta(x_A).
\end{aligned}
$$

这里 $\odot$ 是逐元素乘法，$\exp$ 逐元素作用。**逆变换**为

$$
x_A=y_A,\qquad
x_B=\bigl(y_B-t_\theta(y_A)\bigr)\odot\exp\bigl(-s_\theta(y_A)\bigr).
$$

只要 $s_\theta$ 的输出有限，$\exp(s)$ 严格为正，逆变换总存在；不需要 $s_\theta$ 或 $t_\theta$ 自身可逆。求 Jacobian（输出 $y$ 对输入 $x$ 排序为 $(y_A,y_B)$ 与 $(x_A,x_B)$）：

$$
J_y(x)=
\begin{pmatrix}
I_{d_A} & 0\\
\dfrac{\partial y_B}{\partial x_A} & \operatorname{diag}\bigl(e^{s_\theta(x_A)}\bigr)
\end{pmatrix}.
$$

这是分块下三角矩阵，行列式等于对角块行列式乘积：

$$
\det J_y(x)=\prod_{j=1}^{d_B}e^{s_{\theta,j}(x_A)},
\qquad
\log|\det J_y(x)|=\sum_{j=1}^{d_B}s_{\theta,j}(x_A).
$$

注意 $\partial y_B/\partial x_A$ 的项完全不影响行列式；这正是耦合层能把 log-det 降到 $O(d_B)$ 的原因。**采样**从基分布取出 $x_A$，用 $x_A$ 计算 $s,t$ 后直接得到 $x_B$，一次前向并行；**密度评估**从数据 $x$ 出发，用 $x_A$ 计算 $s,t$，反解 $x_B$ 并加回 log-det；两个方向都便宜。

单层耦合层的限制是 $x_A$ 分量保持不变（恒等），所以需要交替使用不同的划分（棋盘格划分、按通道/空间划分）并加入置换或可逆线性混合，才能让每个维度的信息在多层中被变换。实际 RealNVP 使用棋盘格（图像空间）或通道划分与尺度网络，交替层共享参数或独立参数；深度通常较大以增加表达力 [dinh-2016-realnvp](source:dinh-2016-realnvp)。

**Glow 的两个扩展。** Glow 在耦合层之外加入两类可逆操作（以下为标准实现描述）：

- **可逆 1×1 卷积**：对通道维做可学习的线性混合 $W\in\mathbb R^{C\times C}$（每个空间位置共享，可带偏置）。其 log-det 为空间位置数 $H\cdot W$ 乘 $\log|\det W|$（每个位置的行列式相同）；这让通道可以任意混合并改变排列，但需保证 $W$ 可逆且在训练中数值稳定。
- **ActNorm（激活归一化）**：仿射变换 $y=s\odot x+b$，其参数（逐通道尺度与偏置）用首批数据的统计量初始化，使初始激活为零均值、单位方差，之后作为可训练参数；它提供稳定的数据相关初始化，且 log-det 为空间位置数乘 $\sum_c\log|s_c|$。

这些操作都保持可逆且行列式可算，使流能用较少层数达到更强的表达力；代价是参数量、初始化与数值稳定性的管理。

### 3. 自回归流：MAF 与 IAF

另一类保持三角 Jacobian 的结构是**自回归流**。它们把每个坐标的输出写成前面坐标的函数：

$$
x_i=\mu_i(x_{<i})+\exp\bigl(s_i(x_{<i})\bigr)z_i,
\qquad i=1,\dots,D,
$$

其中 $\mu_i,s_i$ 是以 $x_{<i}$ 为条件的网络输出（这里为了表示 MAF 方向，条件变量是数据 $x$ 的早期坐标）。它的 Jacobian 是下三角的：第 $i$ 行只依赖 $z_i$ 及其之前的坐标，故

$$
J_{x}(z)=
\begin{pmatrix}
e^{s_1} & 0 & \cdots & 0\\
* & e^{s_2} & \ddots & \vdots\\
\vdots & \ddots & \ddots & 0\\
* & \cdots & * & e^{s_D}
\end{pmatrix},
\qquad
\log|\det J_x(z)|=\sum_{i=1}^{D}s_i(x_{<i}).
$$

这类模型有两种常见方向，必须区分清楚：

- **MAF（Masked Autoregressive Flow）**：条件网络以数据坐标 $x_{<i}$ 为输入，即上式。**密度评估** $x\to z$ 时，给定 $x$ 后所有 $\mu_i(x_{<i}),s_i(x_{<i})$ 可以并行算出（通过掩码网络/MADE），所以 $z_i=(x_i-\mu_i(x_{<i}))e^{-s_i(x_{<i})}$ 并行；**采样**时要从基分布 $z$ 生成 $x$，由于 $x_i$ 依赖 $x_{<i}$，必须逐维顺序计算。因此 MAF 适合快速密度估计，但采样慢。
- **IAF（Inverse Autoregressive Flow）**：条件网络以基变量 $z_{<i}$ 为输入，
  $$
  x_i=\mu_i(z_{<i})+\exp\bigl(s_i(z_{<i})\bigr)z_i.
  $$
  **采样**时所有 $z$ 已从基分布得到，所有 $\mu_i,s_i$ 可并行算，因此 $x$ 一次并行生成；**密度评估** $x\to z$ 需要逐个求 $z_i$（因为要用已知的 $z_{<i}$），故顺序进行。IAF 适合需要快速采样的变分后验（如 [rezende-2015-flows](source:rezende-2015-flows) 之后的灵活后验流），但不适合作为快速似然评估的密度模型。

两类自回归流都可使用**掩码卷积**或 MADE 来在并行计算中强制自回归依赖：对全连接层使用二进制掩码，使输出坐标 $i$ 不接收输入坐标 $\ge i$；对卷积使用因果掩码（例如核大小 $3$ 的一维卷积中，输出 $i$ 只允许看输入 $i-2,i-1$，对应掩码 $[1,1,0]$）。掩码把参数共享与自回归约束结合起来：不用为每个坐标单独训练网络，又保持三角 Jacobian 与 log-det 的线性计算。对图像，可以把空间位置按某种顺序展开，用掩码卷积建模（像素 CNN 式自回归流）；但任意顺序的选择会影响依赖长度与学习难度，这与 [自回归分解](unit:fnd.dl.generative.autoregressive) 中“顺序改变条件分布可学习性”的讨论一致。

### 4. 连续归一化流与瞬时变量替换

离散层要求固定数量的可逆映射，而**连续归一化流**（continuous normalizing flow, CNF）把深度推向连续时间。定义 ODE

$$
\frac{\mathrm dz(t)}{\mathrm dt}=f_\theta\bigl(t,z(t)\bigr),
\qquad z(0)\sim p_0,
$$

并令数据 $x=z(1)$。若 $f_\theta$ 对 $z$ 满足 Lipschitz 条件（及适当增长条件），ODE 在 $[0,1]$ 上存在唯一解，且不同初值的解不相交，因此流映射 $\phi_t:z(0)\mapsto z(t)$ 可逆，逆映射由反向积分 $\mathrm dz/\mathrm dt=-f_\theta(t,z)$ 得到。它不要求固定层数（深度由积分时间与求解器决定），状态维度仍与数据维度一致；$f_\theta$ 的输出维度也等于状态维度，用连续时间自动满足可逆性；代价是前向/反向都需要数值积分。

密度沿轨道如何变化？设 $z(t)$ 是上述解，$J(t)=\partial z(t)/\partial z(0)$，则

$$
\frac{\mathrm dJ}{\mathrm dt}
=\frac{\partial f_\theta}{\partial z}\bigl(t,z(t)\bigr)J(t),
\qquad
\frac{\mathrm d}{\mathrm dt}\log|\det J(t)|
=\operatorname{tr}\!\left(J(t)^{-1}\frac{\mathrm dJ}{\mathrm dt}\right)
=\operatorname{tr}\!\left(\frac{\partial f_\theta}{\partial z}\bigl(t,z(t)\bigr)\right).
$$

第一式是变分方程；第二式用了 $\det$ 的对数导数公式与迹的循环性质。概率质量守恒给出 $p_t(z(t))|\det J(t)|=p_0(z(0))$，所以

$$
\frac{\mathrm d}{\mathrm dt}\log p_t\bigl(z(t)\bigr)
=-\operatorname{tr}\!\left(\frac{\partial f_\theta}{\partial z}\bigl(t,z(t)\bigr)\right)
=-\nabla\cdot f_\theta\bigl(t,z(t)\bigr).
$$

沿轨道积分：

$$
\log p_1(x)=\log p_0\bigl(z(0)\bigr)
-\int_0^1\operatorname{tr}\!\left(\frac{\partial f_\theta}{\partial z}\bigl(t,z(t)\bigr)\right)\mathrm dt,
\qquad x=z(1).
$$

这就是**瞬时变量替换公式**。它允许用任意连续时间网络定义精确（在精确 ODE 解意义下）的密度；但计算上需要在求解 ODE 的同时计算迹或散度。直接计算 Jacobian 的迹在高维代价大；常用 Hutchinson 迹估计

$$
\operatorname{tr}(A)=\mathbb E_{\varepsilon}\bigl[\varepsilon^\top A\varepsilon\bigr],
\qquad \mathbb E[\varepsilon]=0,\ \operatorname{Cov}(\varepsilon)=I,
$$

以便用向量-Jacobian 积以 $O(D)$ 量级估计迹，但会引入方差；也可对低维模型精确计算。训练时用伴随法（adjoint sensitivity）或直接对离散化求解器反传，前者内存 $O(1)$ 但需额外求解反向 ODE，后者内存随步数增长；精度与时间由求解器容差控制。

**与流匹配的区别。** 连续归一化流通过 ODE 和散度项计算精确似然，训练目标是精确 NLL（或变分下界）；流匹配（flow matching）则直接回归一个速度场，使概率路径从基分布传输到数据分布，训练不需要模拟 ODE 或求迹，且条件流匹配目标可用闭式回归，采样时才用 ODE 求解。流匹配的推导、条件路径与引导归 [扩散模型与流匹配](topic:fnd.dl.diffusion) 中的 [流匹配单元](unit:fnd.dl.diffusion.flow)，本单元只保留它作为“连续流”的概念接口，不重复推导。两者的联系是：CNF 定义了由速度场生成的精确密度；但“给一个速度场”并不自动意味着它是某个数据分布的最优传输，训练目标决定学到的场。

### 5. 变分后验中的归一化流（补充推导）

在变分推断中，令 $w_0\sim q_0$，并用流定义近似后验 $w_K=f_K\circ\cdots\circ f_1(w_0)$，则

$$
\log q_K(w_K)=\log q_0(w_0)-\sum_{k=1}^{K}\log|\det J_{f_k}(w_{k-1})|.
$$

把它代入 ELBO：

$$
\mathcal L
=\mathbb E_{w_0\sim q_0}\left[
\log p_\theta(x,w_K)-\log q_0(w_0)
+\sum_{k=1}^{K}\log|\det J_{f_k}(w_{k-1})|
\right].
$$

因为 $\log|\det|$ 是流参数的可微函数，整个目标可用重参数化路径求导；流越灵活，$q_K$ 越接近真实后验，ELBO 间隙越小。但注意即使 $q_K$ 的表达力达到任意密度，固定的 $\theta$ 下仍需优化才能逼近后验；变分流不会使 ELBO 自动等于 $\log p_\theta(x)$。这部分与 [变分推断](unit:fnd.ml.bayes.vi) 的通用理论一致，且常与 [VAE](unit:fnd.dl.generative.vae-elbo) 结合形成后验流（posterior flow）。

## 算法流程与复杂度

### 1. 密度评估（给定样本 x）

```text
输入: 样本 x, K 个可逆层 f1..fK（含逆变换 f_k^{-1}）
z ← x; logdet ← 0
for k = K down to 1:
    logdet ← logdet + log|det ∂f_k/∂z_eval|   // 在输入到该层的点处计算
    z ← f_k^{-1}(z)                         // 逐层求逆
return log p_Z(z) − logdet
```

这里 `f_k^{-1}` 与 log-det 必须成对使用同一层的输入点；对耦合层与自回归流，log-det 由三角对角直接给出，求逆也只需一次条件网络计算或逐维计算。注意层顺序、参数共享与置换/混合技巧会改变实现细节，但公式结构不变。

### 2. 采样（从基分布生成）

```text
输入: 基分布 pZ, K 个可逆层 f1..fK
z ← sample(pZ)
for k = 1..K:
    z ← f_k(z)
return x ← z
```

### 3. 复杂度与数值问题

| 结构 | 单层 log-det | 正向采样 | 密度评估（反向） | 参数/表达力 | 主要数值风险 |
| --- | --- | --- | --- | --- | --- |
| 仿射耦合层（RealNVP） | $O(d_B)$（对角） | 并行 $O(\text{network})$ | 并行，一次条件网络 + 逆仿射 | 每层只变一半坐标，需交替/混合 | s 爆炸/下溢；浮点下求逆误差；需合理初始化 |
| Glow 耦合 + 1×1 卷积 + ActNorm | 耦合 $O(d_B)$；1×1 卷积含 $\log\vert \det W\vert $；ActNorm 对角 | 并行 | 并行；可逆线性层求逆为 $O(C^3)$ | 表达力更强、可逆混合通道 | 卷积矩阵奇异/条件数差；需正则与数值稳定 |
| MAF（自回归流） | $O(D)$（三角对角） | **顺序** $O(D)$ 次条件网络 | **并行**（给定 $x$） | 高表达力，适合密度估计 | 深条件网络不稳定；采样慢 |
| IAF | $O(D)$ | **并行** | **顺序** | 高表达力，适合变分后验采样 | 密度评估慢；反向累积误差 |
| 连续流（CNF） | 迹 $O(D^2)$ 或 Hutchinson $O(D)$ 向量积 | ODE 求解 $N$ 步 | ODE 求解 + 迹/散度 | 连续深度、灵活 | 数值积分误差、步长/容差、反向 ODE 代价、adjoint 近似 |
| 稠密可逆矩阵 | $O(D^3)$ | 线性变换 $O(D^2)$ | 求逆 $O(D^3)$ | 表达力强但昂贵 | 奇异/病态、溢出、梯度不稳定 |

**训练代价。** 离散流训练通常一次前向、一次反向，层数与宽度决定成本；若要在反向中重算以省内存，可利用可逆性从输出重建中间激活（可逆网络梯度检查点技术）。连续流每次训练需要求解 ODE（前向与反向伴随），代价远高于离散流，且步数/精度是可调超参。无论哪种实现，**精确似然与数值精确性之间有差距**：训练的 log-det 里 $\log|\det J|$ 可能达到很大数值，需用 log-sum-exp、截断尺度参数、稳定初始化、正交/谱约束等方式防止 NaN 与梯度爆炸。

## 手算示例：一维仿射、二维耦合与连续线性流

### 1. 一维仿射流

设基分布 $z\sim\mathcal N(0,1)$，流 $x=az+b$，取 $a=2,b=1$。求 $x=3$ 处的密度。由逆变换 $z=(x-b)/a=(3-1)/2=1$。基密度

$$
\log p_Z(1)=-\frac12\log(2\pi)-\frac12
\approx-0.91894-0.5=-1.41894.
$$

因 $|\det J|=|a|=2$，$\log|\det J|=\log2\approx0.69315$，故

$$
\log p_X(3)=\log p_Z(1)-\log2
\approx-1.41894-0.69315=-2.11209,
$$

即 $p_X(3)\approx e^{-2.11209}\approx0.1210$。直接代入公式 $p_X(3)=\frac12\phi(1)=\frac12\cdot0.24197\approx0.12099$，一致。注意若 $a=0.5$（压缩），$\log|\det|=-\log2$，密度在对应点会增大；概率质量守恒由密度缩放补偿。

### 2. 二维仿射耦合层

设 $D=2$，划分 $x_A=x_1$、$x_B=x_2$，取 $s(x_1)=0.3$、$t(x_1)=0.5$（常数输出即可作为示例）。基样本 $z=(1,2)$，正向：

$$
y_1=z_1=1,\qquad
y_2=z_2e^{0.3}+0.5=2\times1.34986+0.5=3.19972.
$$

Jacobian 为

$$
\begin{pmatrix}
1 & 0\\
\partial y_2/\partial x_1 & e^{0.3}
\end{pmatrix},
\qquad
\log|\det J|=\log(e^{0.3})=0.3.
$$

逆变换验证：$x_1=1$，$x_2=(3.19972-0.5)e^{-0.3}=2.0$，恢复原样本。若基分布是 $\mathcal N(0,I_2)$，则

$$
\log p_Z(1,2)=-\log(2\pi)-\frac{1^2+2^2}{2}
\approx-1.83788-2.5=-4.33788,
$$

所以 $y=(1,3.19972)$ 处数据密度为

$$
\log p_X(y)=-4.33788-0.3=-4.63788.
$$

注意 $\partial y_2/\partial x_1$ 一项虽然不为零，但因为它位于对角块之外，不影响行列式；这正是耦合层设计的关键。若改用深层网络计算 $s,t$，网络本身无需可逆，只要其输出是有限实数，逆映射总能解析写出。

### 3. 自回归流的 log-det

取 $D=2$，MAF 风格变换

$$
x_1=z_1,\qquad
x_2=\mu_2(x_1)+\exp(s_2(x_1))z_2,
$$

在点 $x_1=1$ 设 $s_2(1)=0.3$、$\mu_2(1)=0.5$，基样本 $z=(1,1)$。则

$$
x_1=1,\qquad x_2=0.5+e^{0.3}\times1=1.84986,
$$

Jacobian 下三角，$\log|\det J|=s_2(1)=0.3$。密度评估时给定 $x=(1,1.84986)$ 可直接算 $z_2=(x_2-0.5)e^{-0.3}=1$，且 $s_2(x_1)$ 一次并行；但要从 $z$ 生成 $x$，$x_2$ 依赖已生成的 $x_1$（若更一般地 $\mu_2,s_2$ 依赖其他坐标），因此顺序采样。若交换条件变量——用 $z_{<i}$ 而非 $x_{<i}$ 计算 $\mu_i,s_i$——则采样可从已知 $z$ 并行，但密度评估要顺序求逆，这就是 IAF 的取向。

### 4. 连续线性流与瞬时变量替换

取一维 ODE

$$
\frac{\mathrm dz}{\mathrm dt}=a z,\qquad a=0.2,\quad t\in[0,1],
$$

则解 $z(t)=e^{a t}z(0)$，流映射 $x=z(1)=e^{0.2}z(0)$，$\log|\det J|=a=0.2$。瞬时变量替换公式给出

$$
\log p_1(x)=\log p_0(e^{-0.2}x)-\int_0^1 a\,\mathrm dt
=\log p_0(e^{-0.2}x)-0.2.
$$

这与一维仿射流 $x=e^{0.2}z$ 的密度公式完全一致（取 $e^{0.2}\approx1.2214$ 的缩放因子）。若用步长 $h=0.1$ 的显式 Euler 离散，每步乘 $1+ah=1.02$，十步的总 log-det 为 $10\ln1.02\approx0.1980$，与精确值 $0.2$ 相差约 $0.002$；减小步长或改用高阶求解器可以降低离散误差。这说明连续流的“精确”依赖于 ODE 求解精度与 $f$ 的光滑性：理论上是瞬时变量替换，数值上仍有截断误差。

## 变体、比较与权衡

| 模型/路线 | 可逆构造 | log-det 代价 | 采样 | 密度评估 | 适用场景与代价 |
| --- | --- | --- | --- | --- | --- |
| 平面/径向流（Rezende 2015） | $z+\hat u h(w^\top z+b)$ 等 | 高效（矩阵行列式引理） | 正向快 | 反向快 | 变分后验增强；单层表达力有限，多峰拟合需多流层 |
| RealNVP 耦合层 | 仿射耦合 + 交替划分 | 线性（对角） | 并行 | 并行 | 连续数据密度估计；需深层与划分；不能精确表示低维支撑 |
| Glow | 耦合 + 1×1 卷积 + ActNorm | 线性 + 小矩阵行列式 | 并行 | 并行 | 高分辨率图像似然；参数多，数值稳定与可逆线性层管理复杂 |
| MAF | 数据条件下的自回归三角映射 | 线性（对角） | 顺序 | 并行 | 密度估计；顺序采样慢 |
| IAF | 基变量条件下的自回归三角映射 | 线性（对角） | 并行 | 顺序 | 变分后验/快速采样；密度评估慢 |
| 连续流（CNF） | ODE 流映射 | 迹 $O(D^2)$ 或 Hutchinson | ODE 求解 | ODE + 散度 | 连续深度、与神经 ODE/流匹配接口；数值误差与成本 |
| 流匹配（见 [扩散主题](topic:fnd.dl.diffusion)） | 学习速度场，不强制逐步可逆网络 | 训练不需 log-det（条件回归目标） | ODE 求解 | 需额外 ODE/散度计算才得似然 | 大规模生成与连续路径；本单元不展开其目标推导 |

**为什么选择归一化流而不是 VAE/GAN/自回归？**

- 若需要**精确似然与精确隐变量推断**（数据压缩、密度估计、变分推断中的灵活后验），且数据是连续、同维度的，流模型提供可计算的 $\log p_X(x)$ 和双向映射；VAE 只给下界，GAN 没有显式似然，自回归则需要选定顺序且采样顺序。
- 若首要目标是**高维图像/视频的感知质量与规模化**，流模型的可逆约束、维度保持与精确密度要求会限制参数效率；扩散/流匹配通常更易扩展到高分辨率（见 [扩散模型与流匹配](topic:fnd.dl.diffusion)）。但流模型是连续流、可逆生成与精确似然的理论基础。
- 若需要**快速采样**且能接受密度评估慢，IAF/自回归流或 GAN；若需要**快速密度评估**，MAF 或耦合流；若需要**任意非可逆条件网络**参与变换参数计算，耦合层的条件网络可自由设计，但被变换部分必须保持简单可逆形式 [dinh-2016-realnvp](source:dinh-2016-realnvp)。

**表达力与约束的权衡。** 增加层数与隐藏宽度可提升表达力，但计算与内存增长；耦合层每层只改变一半坐标，需交替划分；自回归流表达力强但采样/密度一侧是顺序的；连续流表达力由 ODE 向量场决定，但求解器精度、刚性与计算成本成为瓶颈；1×1 卷积提供通道混合，却引入 $O(C^3)$ 行列式与可逆矩阵约束。实际选择要同时考虑数据维度、预处理（是否连续化/去量化）、似然评估需求与采样预算。

## 常见误区、反例与边界

1. **“归一化流可以拟合任意分布，包括低维流形上的分布。”** 错。$D$ 维到 $D$ 维的微分同胚把标准高斯的处处正密度映射为处处正密度；它不能把整个 $\mathbb R^D$ 的体积压到一个 $d<D$ 的流形上（流形测度为零，概率质量会发散或需要奇异 Jacobian）。它也不能精确产生带零密度间隙的分离支撑（支撑的连通性在连续双射下保持）。图像、音频等数据常近似位于低维流形，实际做法是加去量化噪声/离散化、条件分解、把流与 VAE/自回归结合，或在低维潜空间建模；这些做法改变了目标分布或引入其他近似。多峰分布可以通过可逆映射逼近，但峰之间的密度不会精确为零。
2. **“只要网络可逆，雅可比行列式就自然便宜。”** 错。一般可逆网络（如非线性全连接）的 Jacobian 是稠密 $D\times D$，计算行列式需 $O(D^3)$，且有条件数/数值秩问题；耦合层、自回归流、1×1 卷积、对角/三角结构是关键设计，不是可逆性自动带来的。用数值差分估行列式既慢又不稳定；在 float 精度下，即使理论上可逆，逆变换也可能因指数缩放溢出而不可靠。
3. **“精确似然一定意味着更好的生成质量。”** 对连续数据，似然以数据坐标的密度为单位，会被高维细节与预处理主导；加入微小噪声/去量化会改变似然值；高似然模型可能在低密度区域生成糟糕样本，而感知质量好的模型未必在 bits/dim 上最优。流模型报告似然时需说明数据预处理（例如图像 8-bit 去量化、缩放）、单位（nats 或 bits/dim）、数据集划分与可逆实现数值误差；不能把不同预处理的似然直接比较，也不能用高似然替代视觉/下游评估。
4. **“连续流在理论可逆，所以实际也精确可逆。”** 错。CNF 的可逆性依赖 ODE 解的存在唯一性与光滑性条件（如 Lipschitz）；数值求解器有截断/离散化误差，反向积分会累积误差；训练时伴随法计算的是近似梯度，误差受求解器容差与轨迹稳定性影响。对刚性与长轨迹问题，采样/密度评估可能耗时巨大且不可精确回放；需要报告求解器、容差与误差检查。
5. **“MAF 与 IAF 只是同一模型的两个名字。”** 错。二者都用三角 Jacobian 与 $O(D)$ log-det，但条件变量不同：MAF 用数据 $x_{<i}$，所以给定 $x$ 的密度评估并行、采样顺序；IAF 用基变量 $z_{<i}$，所以给定 $z$ 的采样并行、密度评估顺序。选型取决于服务的是密度估计还是变分后验快速采样；实现时若把方向搞反，会在推理时遇到意想不到的顺序瓶颈或公式错误 [rezende-2015-flows](source:rezende-2015-flows)。
6. **“耦合层里的 $s,t$ 网络也必须可逆。”** 错。只有被变换的那一半 $x_B$ 使用仿射/可逆映射；条件网络 $s_\theta(x_A),t_\theta(x_A)$ 只需输出有限实数（离散/连续）、可微即可参与梯度，无需可逆。因此耦合层可以把任意复杂神经网络作为“条件器”，同时保持整体 Jacobian 三角与 log-det 线性。若把 $s,t$ 误设为可逆约束，会不必要地限制表达力。
7. **“流匹配就是归一化流的一种实现。”** 两者有重叠的连续时间视角，但目标不同：归一化流训练最大化精确似然（或变分下界），需要可逆变换与 Jacobian/散度；流匹配训练回归速度场（条件流匹配目标通常不需要模拟 ODE 或求散度），采样时解 ODE，似然需要再解 ODE 求散度。具体推导与条件流匹配归 [扩散模型与流匹配](topic:fnd.dl.diffusion) 的 [流匹配单元](unit:fnd.dl.diffusion.flow)，不能把“会采样”误认为“会精确似然”。
8. **“变分流让 ELBO 等于真实似然。”** 错。流只让 $q$ 更灵活，ELBO 仍是下界；优化可能停在局部解，且模型参数 $\theta$ 与后验同时更新，间隙可能变化。即使 $q$ 学得很好，若生成模型族不包含真实分布，$\log p_\theta(x)$ 仍有限 Gap；流的价值是减小近似间隙，不是消除模型失配。

## 研究前沿与开放问题

归一化流作为一个成熟但仍在演化的方向，2024 年后的主要活跃点集中在连续流与生成建模的统一、规模化以及可逆约束的放松：

- **流匹配与连续流的系统化。** [Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024，arXiv 预印本技术指南）系统给出条件流匹配、概率路径与 ODE/SDE 采样的推导与代码，把连续流思想整理成可复用的训练框架；它详细内容归 [流匹配单元](unit:fnd.dl.diffusion.flow)，但对本单元的启示是：连续归一化流的“速度场”视角可以与无需精确似然的回归目标结合，从而避开逐样本 ODE 求迹的高成本。开放问题：有限样本下速度场回归误差如何转化为样本/似然误差，精确似然目标与仿真无关（simulation-free）训练如何统一。
- **高分辨率生成中的流结构。** [Scaling Rectified Flow Transformers](source:sd3-2024)（ICML 2024，同行评议）报告 rectified flow Transformer 在大规模文生图上的训练，并在潜空间中使用压缩自编码器；这说明连续流思路已扩展到大规模生成，但其成功依赖潜空间压缩、架构与训练配方，而非经典归一化流那种逐步可逆层 + 精确 log-det 的直接似然。开放问题：可逆性约束与生成质量、采样步数、训练稳定性之间的定量关系；潜空间流/扩散与精确密度模型能否共享表示。
- **几何与测度论统一。** [Geometry and Stochastic Analysis of Flow and Diffusion Models](source:mirafzali-2026-diffusion-survey) 与 [A Unified Measure-Theoretic View of Diffusion, Score-Based, and Flow Matching Generative Models](source:unified-diffusion-view-2026)（均为 2026，arXiv 预印本综述）从随机分析/测度论角度梳理流、扩散与 score 模型。它们把可逆流、连续时间变化和概率路径放在同一几何框架中，但**预印本综述的统一叙述仍需经过统一定义、误差分析与跨规模实验验证**；离散数据、低维支撑与 EBM 的边界仍有争议。
- **经典基础文献。** [Rezende & Mohamed 2015](source:rezende-2015-flows) 与 [Dinh et al. 2017](source:dinh-2016-realnvp) 仍是变分流与耦合层的核心来源；[Flow Matching](source:flowmatching-2022) 与 [Rectified Flow](source:rectifiedflow-2022)（均为 ICLR 2023，同行评议）是连续流与路径拉直的基础（尽管发表于 2023 前）。对比这些工作时应区分：哪类模型有精确似然、哪类模型只保证采样与路径；不要以单一 FID 或单一似然判断路线优劣。

**开放问题总括：** (1) 如何在保持精确似然与可逆性的同时提高高维数据上的参数效率与训练稳定性？(2) 连续流/流匹配的仿真无关训练能否提供可计算且紧的似然界，并与传统归一化流统一？(3) 低维流形、离散数据与多模态条件数据需要怎样的去量化/条件流/混合结构？(4) 可逆性约束是否本质上限制表达力，还是在足够深度/宽度与合适结构下可以逼近任意连续密度，逼近速率与维度如何？这些问题的答案依赖于数据模态、计算预算与评估协议，不能仅凭预印本结论推断。

## 自测与面试追问

1. **推导题：从一维 CDF 出发推导变量替换公式，并说明多维版本需要哪些条件。**  
   *答案要点*：对严格单调可微 $f$，$F_X(x)=F_Z(f^{-1}(x))$，求导得 $p_X(x)=p_Z(f^{-1}(x))|(f^{-1})'(x)|$；多维用 $P(X\in A)=\int_{f^{-1}(A)}p_Z(z)dz$ 换元，得到 $p_X(x)=p_Z(f^{-1}(x))|\det J_{f^{-1}}(x)|=p_Z(z)/|\det J_f(z)|$。条件：双射（微分同胚）、$f$ 与逆可微、Jacobian 非零 a.e.、密度存在、变量替换定理适用；离散数据需去量化或离散流。
2. **计算题：仿射耦合层 $D=2$，$y_1=z_1$，$y_2=z_2e^{s(z_1)}+t(z_1)$，取 $s=0.3,t=0.5$，输入 $z=(1,2)$，求输出、Jacobian、log-det，并验证逆变换。**  
   *答案要点*：$y=(1,3.19972)$；Jacobian 为下三角 $\begin{pmatrix}1&0\\ \partial y_2/\partial x_1&e^{0.3}\end{pmatrix}$，log-det $=0.3$；逆变换 $x_1=1,x_2=(3.19972-0.5)e^{-0.3}=2$。注意 $\partial y_2/\partial x_1$ 不在对角线上，不影响行列式。
3. **比较题：MAF 与 IAF 在密度评估和采样上的复杂度方向为何相反？分别适合什么任务？**  
   *答案要点*：MAF 的条件网络以数据 $x_{<i}$ 为输入；给定 $x$ 时所有 $\mu_i,s_i$ 可并行算出，所以密度评估并行，但采样要从 $z$ 逐维生成 $x$，顺序进行。IAF 条件于基变量 $z_{<i}$，采样时所有 $z$ 已知可并行生成 $x$，但密度评估要从 $x$ 顺序求 $z_i$。MAF 适合密度估计/似然评估，IAF 适合需要快速采样的变分后验；两者 log-det 都是对角求和 $O(D)$。
4. **概念题：为什么连续归一化流可以用散度的积分表示 log-det？这个结论依赖什么条件，数值上有什么代价？**  
   *答案要点*：沿 ODE $dz/dt=f(t,z)$，体积 Jacobian $J$ 满足 $dJ/dt=(\partial f/\partial z)J$，故 $d\log|\det J|/dt=\operatorname{tr}(\partial f/\partial z)=\nabla\cdot f$；由质量守恒得 $d\log p_t/dt=-\operatorname{tr}(\partial f/\partial z)$，沿轨迹积分即可。依赖 $f$ 的 Lipschitz/光滑性保证解存在唯一、流映射可逆；数值上要解 ODE 并估迹（精确迹 $O(D^2)$ 或 Hutchinson $O(D)$ 向量积），伴随反传/离散化带来误差与计算成本，反向积分也累积误差；不满足光滑性时公式与可逆性都可能失效。
5. **设计题：若要用归一化流对 8-bit 图像做精确似然建模，你会遇到哪些结构性问题？会怎样处理？**  
   *答案要点*：图像近似位于低维流形且是离散 8-bit，直接套用连续流不合理；需要去量化（如将像素除以 255 并加均匀噪声/离散化 logistic 混合）或使用离散流；同维度变换不能降维，计算高维 Jacobian 需用耦合/Glow 等三角/块结构；为避免零密度支撑与拓扑限制，需去量化或条件化；似然比较必须统一预处理与单位；参数效率/高分辨率需 Jacobian 结构、多尺度与高效反传；评估要补充样本质量、FID/精确率召回率，而不能只看 bits/dim。可参考 [dinh-2016-realnvp](source:dinh-2016-realnvp) 的 RealNVP 与 [sd3-2024](source:sd3-2024) 中潜空间压缩的做法。

## 参考资料与覆盖检查

- Danilo Jimenez Rezende 与 Shakir Mohamed，*Variational Inference with Normalizing Flows*（ICML 2015）：变分推断中的归一化流与灵活后验 [rezende-2015-flows](source:rezende-2015-flows)。
- Laurent Dinh、Jascha Sohl-Dickstein 与 Samy Bengio，*Density estimation using Real NVP*（ICLR 2017）：仿射耦合层与高维密度估计 [dinh-2016-realnvp](source:dinh-2016-realnvp)。
- Ian Goodfellow、Yoshua Bengio 与 Aaron Courville，*Deep Learning*（MIT Press, 2016）：生成模型与概率基础的教材背景 [goodfellow-dl](source:goodfellow-dl)。
- Christopher M. Bishop 与 Hugh Bishop，*Deep Learning: Foundations and Concepts*（Springer, 2024）：包含可逆流与连续时间模型的现代教材视角 [bishop-dl](source:bishop-dl)。
- Yaron Lipman 等，*Flow Matching Guide and Code*（2024，arXiv 预印本技术指南）：连续流与流匹配的系统化推导 [flow-matching-guide-2024](source:flow-matching-guide-2024)；以及 *Flow Matching for Generative Modeling*（ICLR 2023）与 *Flow Straight and Fast*（ICLR 2023）作为基础 [flowmatching-2022](source:flowmatching-2022)、[rectifiedflow-2022](source:rectifiedflow-2022)。
- Patrick Esser 等，*Scaling Rectified Flow Transformers*（ICML 2024）：连续流的大规模生成应用 [sd3-2024](source:sd3-2024)；2026 年几何/测度统一综述 [mirafzali-2026-diffusion-survey](source:mirafzali-2026-diffusion-survey)、[unified-diffusion-view-2026](source:unified-diffusion-view-2026)。

**覆盖检查。** 本单元覆盖知识数据要点：① 变量替换公式与精确对数似然——见“严格定义”与“推导 1”；② 可逆耦合层（RealNVP/Glow）与雅可比计算——见“推导 2”、手算 2 与变体表；③ 自回归流与掩码卷积（MAF/IAF）——见“推导 3”、手算 3 与比较表；④ 连续归一化流与神经常微分方程——见“推导 4”、手算 4 与复杂度表；⑤ 可逆性约束、维度压缩与生成质量权衡——见“先修与直觉”、变体表与误区 1–8。与相邻单元的边界：VAE 的 ELBO、变分后验与重参数化见 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)；一般变分推断算法见 [变分推断](unit:fnd.ml.bayes.vi)；自回归分解的条件顺序与误差累积见 [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive)；能量与 score 视角见 [能量模型、Hopfield 网络与生成建模统一视角](unit:fnd.dl.generative.ebm)；流匹配、扩散 ELBO 与采样器推导归 [扩散模型与流匹配](topic:fnd.dl.diffusion) 及其 [流匹配单元](unit:fnd.dl.diffusion.flow)。完成本单元后，建议用二维耦合层数值核对 log-det，再进入 EBM 的 score 视角或按主题页进入扩散主题。
