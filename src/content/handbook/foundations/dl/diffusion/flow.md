---
uid: fnd.dl.diffusion.flow
kind: unit
title: 流匹配、Rectified Flow 与概率路径
description: 从连续性方程与条件流匹配出发，推导速度场回归目标、概率路径设计、Rectified Flow 直线化与扩散/score 的对偶关系，并比较训练稳定性与采样效率。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

扩散模型通过“加噪—去噪”学习 score，采样要解反向 SDE/概率流 ODE；流匹配（Flow Matching）换了一个更直接的视角：**给定一个从数据分布到噪声分布（或反过来）的概率路径，直接回归沿该路径的速度场**，再用常微分方程把噪声输运成数据。它不需要显式计算似然或配分函数，训练目标是简单的均方回归；条件流匹配（Conditional Flow Matching, CFM）把难以求的边际速度场目标替换为可采样的条件速度目标，并且许多扩散路径只是它的特例。

这条路线带来的新问题同样重要：如何设计概率路径（直线、VP 扩散、最优传输）才能让采样既快又准确？条件路径是直线是否意味着学到的边际速度场也直？Rectified Flow 如何通过重流（reflow）逐步拉直轨迹？流匹配与 score 扩散究竟是同一数学对象的不同参数化，还是不同的生成模型？它与 guidance、蒸馏如何结合？本单元将逐一回答这些问题，并与 [扩散主题前四单元](topic:fnd.dl.diffusion) 建立对偶与边界。

学完应能：

- 写出连续流、速度场、连续性方程与概率路径的关系，并从质量守恒推导连续性方程；
- 推导条件流匹配目标与边际流匹配目标的等价（相差常数），给出高斯条件路径的速度解析式；
- 推导高斯路径下速度场与 score 的对偶公式，并说明 DDPM 的 $v$ 预测与 VP 路径速度的关系；
- 描述 Rectified Flow、最优传输耦合与随机插值的路径设计、重流算法与直线化目标；
- 比较流匹配与扩散在训练目标、训练稳定性、采样步数与质量控制上的差异，识别常见误区。

先修：[前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) 的高斯条件路径与噪声参数化、[去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score) 的 score 与概率流 ODE、[常微分方程数值方法](unit:fnd.math.calculus.taylor-convex) 的 Euler/ODE 概念，以及 [线性代数与矩阵分析](topic:fnd.math.linear) 中的变换与耦合。跨主题的归一化流基础（变量替换、雅可比）见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)，本单元不重复其可逆性与 coupling 层推导。

## 先修与直觉

把数据分布想象成一团质量，噪声分布是另一团质量。**流**就是一个速度场 $v_t(x)$，让每个粒子沿 $\dot x=v_t(x)$ 运动，使 $t=0$ 时的质量分布变成 $t=1$ 时的另一分布。连续性方程说的就是：质量不能凭空产生或消失，密度的局部变化必须由速度场的通量平衡。给定一条连接两端的概率路径 $p_t$，问题变成“找一个速度场生成这条路径”；流匹配的做法是构造一条容易采样的**条件路径**（例如在某个数据点和某个噪声点之间走直线），先用解析的**条件速度**作为回归目标训练网络，再证明这个目标的最优解正是边际路径所需的速度场。

与扩散的直觉对比：扩散先把数据打散成噪声，再学习逆向去噪；流匹配直接设计“输运路线”，训练网络学习沿路线的瞬时速度。扩散的 VP 路径其实也是流匹配的合法概率路径，只是其条件速度与 score 通过信噪比关联。直线路径（每个条件对走直线）最理想，因为常速度场用一步 Euler 就能精确积分；但大量数据—噪声对交叉，边际平均后的速度场通常仍然弯曲，这正是 Rectified Flow 要拉直的对象。

直觉的边界：条件路径直不意味着边际速度场直；边际速度场是条件速度在给定当前位置下的**后验平均**，不是对所有条件对的简单平均。另一个边界是：流匹配的回归目标在最优解处与扩散 score 目标在给定高斯路径下等价，但训练时的时间采样、损失权重、路径选择会让两者在有限容量/有限样本下表现不同；不能说“流匹配就是更快的扩散”或“流匹配不需要噪声调度”这种口号式结论。

<figure class="theory-figure">
<svg viewBox="0 0 700 190" role="img" aria-labelledby="flow-path-title flow-path-desc" xmlns="http://www.w3.org/2000/svg">
<title id="flow-path-title">条件直线路径与边际弯曲路径</title>
<desc id="flow-path-desc">左图是多条从噪声点到数据点的直线条件插值，轨迹速度恒定；右图是这些直线在网络边际平均后形成的弯曲速度场与不同起点到达数据的弯曲轨迹，说明条件路径直不等于边际路径直。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="160" y="22" text-anchor="middle" fill="#586779">条件路径：每条直线</text>
<text x="520" y="22" text-anchor="middle" fill="#586779">学到的边际流：平均后弯曲</text>
<line x1="36" y1="160" x2="296" y2="160" stroke="#c4d0db"/><line x1="396" y1="160" x2="656" y2="160" stroke="#c4d0db"/>
<text x="300" y="176" text-anchor="middle" fill="#586779">t=0 数据</text><text x="40" y="176" fill="#586779">t=1 噪声</text>
<circle cx="62" cy="122" r="4" fill="#a06a1b"/><path d="M62 122 L228 64" stroke="#057465" stroke-width="1.6" marker-end="url(#flow-arrow)"/><circle cx="228" cy="64" r="4" fill="#057465"/>
<circle cx="84" cy="88" r="4" fill="#a06a1b"/><path d="M84 88 L250 58" stroke="#057465" stroke-width="1.6" marker-end="url(#flow-arrow)"/><circle cx="250" cy="58" r="4" fill="#057465"/>
<circle cx="70" cy="142" r="4" fill="#a06a1b"/><path d="M70 142 L198 76" stroke="#057465" stroke-width="1.6" marker-end="url(#flow-arrow)"/><circle cx="198" cy="76" r="4" fill="#057465"/>
<text x="150" y="140" fill="#586779">u = ε - x0，速度恒定</text>
<circle cx="422" cy="122" r="4" fill="#a06a1b"/><path d="M422 122 C 470 128, 520 96, 588 64" fill="none" stroke="#057465" stroke-width="1.8" marker-end="url(#flow-arrow)"/><circle cx="588" cy="64" r="4" fill="#057465"/>
<circle cx="444" cy="88" r="4" fill="#a06a1b"/><path d="M444 88 C 492 98, 540 76, 610 58" fill="none" stroke="#057465" stroke-width="1.8" marker-end="url(#flow-arrow)"/><circle cx="610" cy="58" r="4" fill="#057465"/>
<text x="520" y="140" fill="#586779">v_t(x) = E[u_t | x_t = x]</text>
</g>
<defs><marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker></defs>
</svg>
<figcaption>

图 1：线性插值的条件路径在每对（数据，噪声）之间是直线、速度恒定；但网络只观察 $x_t$，最优目标是条件速度的后验平均，不同直线交叉使边际速度场弯曲，少步 Euler 因此产生误差。

</figcaption>
</figure>

## 定义、符号与假设

**概率路径与速度场。** 设数据分布 $p_{\mathrm{data}}$ 在时间 $t=0$，噪声分布 $p_{\mathrm{noise}}=\mathcal N(0,I)$ 在 $t=1$（不同文献可能把时间方向反过来；本单元固定“数据在 $t=0$、噪声在 $t=1$”，采样时从 $t=1$ 积分回 $t=0$）。概率路径 $\{p_t\}_{t\in[0,1]}$ 是一族概率密度，满足 $p_0=p_{\mathrm{data}}$、$p_1=p_{\mathrm{noise}}$。速度场 $v_t(x)\in\mathbb R^d$ 生成该路径，若

$$
\frac{\partial p_t(x)}{\partial t}+\nabla\cdot\big(p_t(x)v_t(x)\big)=0
\qquad\text{（连续性方程）},
$$

且流 $\Phi_t$ 满足 $\dot\Phi_t(x)=v_t(\Phi_t(x))$、$\Phi_0=\mathrm{id}$，使得 $\Phi_t$ 把 $p_0$ 推前为 $p_t$。等价地，随机变量 $X_0\sim p_0$ 沿 ODE $dX_t=v_t(X_t)dt$ 演化，则 $X_t\sim p_t$；采样时解反向 ODE 从 $t=1$ 到 $t=0$。

**条件路径与条件速度。** 引入条件变量 $z$（可以是数据点 $x_0$、噪声点 $x_1$，或配对 $z=(x_0,x_1)$）。**条件概率路径** $p_t(x\mid z)$ 满足对每个 $z$ 自身的连续性方程，并由条件速度 $u_t(x\mid z)$ 生成：

$$
\partial_t p_t(x\mid z)+\nabla\cdot\big(p_t(x\mid z)u_t(x\mid z)\big)=0.
$$

若 $p_t(x)=\int p_t(x\mid z)p(z)dz$，且 $u_t$ 满足适当正则性，边际速度场可写为

$$
v_t(x)=\mathbb E_{z\sim p(z\mid x_t=x)}\big[u_t(x\mid z)\big]
=\int u_t(x\mid z)\,\frac{p_t(x\mid z)p(z)}{p_t(x)}\,dz.
$$

推导见下文：把条件连续性方程对 $z$ 积分，并注意 $p_t(x\mid z)p(z)=p_t(x)p(z\mid x_t=x)$。

**条件流匹配（CFM）目标。** 对可采样的条件路径，定义

$$
\mathcal L_{\mathrm{CFM}}(\theta)
=\mathbb E_{t\sim q(t),\,z\sim p(z),\,x_t\sim p_t(\cdot\mid z)}
\left[\|v_\theta(x_t,t)-u_t(x_t\mid z)\|^2\right],
$$

其中 $q(t)$ 是时间采样分布（常取 $[0,1]$ 上的均匀或带偏分布）。若 $p_t$ 来自联合插值，$x_t$ 可直接由 $z$ 与噪声重参数化采样，无需数值解 ODE。目标不含似然、雅可比或配分函数，只需一次网络前向与回归。

**边际流匹配目标。** 理想目标是

$$
\mathcal L_{\mathrm{FM}}(\theta)
=\mathbb E_{t,x_t\sim p_t}\left[\|v_\theta(x_t,t)-v_t(x_t)\|^2\right],
$$

它依赖未知的 $v_t(x)$。下一节的恒等式说明 $\mathcal L_{\mathrm{CFM}}$ 与 $\mathcal L_{\mathrm{FM}}$ 只差一个不依赖 $\theta$ 的常数。

**线性高斯插值与一般高斯路径。** 常用条件路径取

$$
x_t=\alpha_t x_0+\sigma_t\varepsilon,
\qquad \varepsilon\sim\mathcal N(0,I),
$$

其中 $x_0\sim p_{\mathrm{data}}$，$\alpha_0=1$、$\sigma_0=0$、$\alpha_1=0$、$\sigma_1=1$，且 $\alpha_t$ 单调下降、$\sigma_t$ 单调上升（常见 $\alpha_t,\sigma_t\ge0$）。对配对 $z=(x_0,\varepsilon)$，条件速度为

$$
u_t(x_t\mid x_0,\varepsilon)=\alpha'_t x_0+\sigma'_t\varepsilon.
$$

最简单的选择是**线性插值** $\alpha_t=1-t$、$\sigma_t=t$，此时 $x_t=(1-t)x_0+t\varepsilon$，$u_t=\varepsilon-x_0$，沿每个条件对速度恒定、轨迹是直线。注意：条件速度 $u_t$ 是“给定配对 $z$ 且位于 $x_t$”的速度；网络输入只看到 $x_t$，看不到 $z$，因此 CFM 教网络输出条件速度的**条件期望**，而不是每条直线各自的斜率。

**耦合、Rectified Flow 与最优传输。** 初始耦合 $\pi_0=p_{\mathrm{data}}\times p_{\mathrm{noise}}$ 把数据点与独立噪声配对；条件插值给出路径与目标。**Rectified Flow** 用目标

$$
\mathcal L_{\mathrm{RF}}(v)=\mathbb E_{(X_0,X_1)\sim\pi_0,\,t\in[0,1]}
\left\|(X_1-X_0)-v((1-t)X_0+tX_1,t)\right\|^2,
$$

训练后解 ODE $dZ_t/dt=v(Z_t,t)$，把 $t=0$ 的数据映射到 $t=1$ 的噪声（或反向采样），记流映射 $T_v:x_0\mapsto\Phi_1(x_0)$。把每个数据点与其 ODE 终点配对，得到确定性耦合 $\pi_1=(\mathrm{id},T_v)_\#p_{\mathrm{data}}$；再以 $\pi_1$ 作为配对分布重训，称为**重流（reflow）**。**最优传输（OT）耦合** $\pi_{\mathrm{OT}}$ 在边缘约束下最小化 $\mathbb E\|X_1-X_0\|^2$；高斯分布之间可用仿射映射求解，一般高维分布需要熵正则/近似求解。**随机插值**把线性插值推广为带随机性的桥过程，使扩散 SDE、流匹配与 score 学习落在同一框架内。

**假设与正则性。** 目标恒等式与连续性方程假设 $p_t(x)$ 对 $(x,t)$ 足够光滑且在边界衰减，$u_t$ 可积、一致有界，允许交换积分与求导；网络 $v_\theta$ 足够表达。实际训练中 $t=0$ 处 $\sigma_t=0$ 会导致 $p_t$ 奇异，通常使用 $t\in[\epsilon,1-\epsilon]$ 或噪声调度避免端点；离散数据需要别的路径；最优传输/重流在有限样本下只有近似保证。

## 推导：连续性方程、CFM 等价与速度—分数对偶

### 1. 从质量守恒推出连续性方程

取任意光滑紧支撑测试函数 $\varphi$，考虑 $\int\varphi(x)p_t(x)dx$。在无源汇的运动中，粒子沿速度场 $v_t$ 运动，因此

$$
\frac{d}{dt}\int \varphi(x)p_t(x)dx
=\int \nabla\varphi(x)\cdot v_t(x)\,p_t(x)dx.
$$

右边用分部积分（无边界项）：

$$
\int \nabla\varphi\cdot(v_t p_t)dx
=-\int \varphi\,\nabla\cdot(p_t v_t)dx.
$$

因为对任意 $\varphi$ 成立，故 $\partial_t p_t+\nabla\cdot(p_t v_t)=0$。反过来，给定满足连续性方程的路径与适当正则速度场，流映射 $\Phi_t$ 把 $p_0$ 推前为 $p_t$。对 Dirac 条件路径 $p_t(x\mid z)=\delta(x-\alpha_t x_0-\sigma_t\varepsilon)$，取 $u_t=\alpha'_t x_0+\sigma'_t\varepsilon$，其对任意测试函数的导数为

$$
\frac{d}{dt}\varphi(\alpha_t x_0+\sigma_t\varepsilon)
=\nabla\varphi\cdot(\alpha'_t x_0+\sigma'_t\varepsilon),
$$

与连续性方程的弱形式一致。对高斯条件路径（给定 $x_0$ 而不给定 $\varepsilon$），$p_t(x\mid x_0)=\mathcal N(\alpha_t x_0,\sigma_t^2I)$，条件速度为

$$
u_t(x\mid x_0)
=\left(\alpha'_t-\frac{\sigma'_t}{\sigma_t}\alpha_t\right)x_0
+\frac{\sigma'_t}{\sigma_t}x.
$$

验证：把 $x=\alpha_t x_0+\sigma_t\varepsilon$ 代入，上式等于 $\alpha'_t x_0+\sigma'_t\varepsilon$，与配对速度一致，但仅用 $x_0$ 与 $x$（对 $\varepsilon$ 取条件均值）。对线性插值 $\alpha=1-t,\sigma=t$，$\sigma'/\sigma=1/t$，第一项系数为 $-1-(1/t)(1-t)=-1/t$，故 $u_t(x\mid x_0)=(x-x_0)/t$，这正是把 $x_t=(1-t)x_0+t\varepsilon$ 中的 $\varepsilon-x_0$ 用 $x_0,x_t$ 表示的结果。

### 2. 条件流匹配与边际流匹配只差常数

固定 $t$ 与 $x\sim p_t$。条件 $z$ 的后验分布为 $p(z\mid x_t=x)=p_t(x\mid z)p(z)/p_t(x)$。由边际速度定义

$$
v_t(x)=\mathbb E_{z\mid x}[u_t(x\mid z)].
$$

展开平方并加上减去 $v_t$：

$$
\begin{aligned}
\mathbb E_{z\sim p(z),x\sim p_t(\cdot\mid z)}
\|v_\theta(x,t)-u_t(x\mid z)\|^2
&=\mathbb E_{x\sim p_t}\mathbb E_{z\mid x}
\left[\|v_\theta(x,t)-v_t(x)+v_t(x)-u_t(x\mid z)\|^2\right]\\
&=\mathbb E_{x\sim p_t}\|v_\theta(x,t)-v_t(x)\|^2\\
&\quad+\mathbb E_{x\sim p_t}\mathbb E_{z\mid x}\|u_t(x\mid z)-v_t(x)\|^2\\
&\quad+2\mathbb E_{x\sim p_t}\left\langle v_\theta(x,t)-v_t(x),\,v_t(x)-\mathbb E_{z\mid x}u_t(x\mid z)\right\rangle.
\end{aligned}
$$

最后一项因 $\mathbb E_{z\mid x}u_t=v_t$ 为零；第二项与 $\theta$ 无关。第一项正是 $\mathcal L_{\mathrm{FM}}$。因此

$$
\mathcal L_{\mathrm{CFM}}(\theta)=\mathcal L_{\mathrm{FM}}(\theta)+C,
\qquad
C=\mathbb E_{t,x,z\mid x}\|u_t(x\mid z)-v_t(x)\|^2\ge0.
$$

所以最小化可采样的 CFM 目标等价于最小化未知的边际 FM 目标。注意两个推论：第一，CFM 的最优解是条件速度的后验均值 $v_t$，不是任意条件速度；第二，$C$ 衡量条件速度在给定 $x$ 下的方差（路径的“不可约不确定性”/交叉程度），它与路径和耦合有关。若不同条件对的直线在同一 $x$ 处交叉且速度差异大，则 $C$ 大，CFM 的回归难度与有限样本误差也大——这是直线化/减少交叉的动机之一。

**关于 $\sigma_t=0$ 的端点。** 上述推导在 $\sigma_t>0$ 或 $t\in(0,1)$ 成立（条件路径是密度而非 Dirac 测度）；若在 $t=0$ 直接使用 $\sigma=0$，$p_t(x\mid z)$ 是 Dirac，Gaussian 条件速度的公式可通过极限理解，但训练时通常避开 $t=0$ 或令 $\sigma_t$ 最小为正。反过来 $t=1$ 时 $\alpha=0$，速度与 score 公式可能奇异，需要端点处理。

### 3. 高斯路径下速度场与 score 的对偶

对一般高斯路径 $x_t=\alpha_t x_0+\sigma_t\varepsilon$，$p_t(x)=\int p_{\mathrm{data}}(y)\mathcal N(x;\alpha_t y,\sigma_t^2I)dy$。记 $s_t(x)=\nabla_x\log p_t(x)$。由贝叶斯/高斯族恒等式（与 [score 单元](unit:fnd.dl.diffusion.score) 的 Tweedie 公式同源）：

$$
\mathbb E[x_0\mid x_t=x]
=\frac{x+\sigma_t^2 s_t(x)}{\alpha_t},
\qquad
\mathbb E[\varepsilon\mid x_t=x]
=\frac{x-\alpha_t\mathbb E[x_0\mid x]}{\sigma_t}
=-\sigma_t s_t(x).
$$

第二条可由 $x_t=\alpha_t x_0+\sigma_t\varepsilon$ 与前一条代入验证。条件速度的边际平均为

$$
\begin{aligned}
v_t(x)
&=\mathbb E[\alpha'_t x_0+\sigma'_t\varepsilon\mid x_t=x]\\
&=\alpha'_t\frac{x+\sigma_t^2s_t(x)}{\alpha_t}
+\sigma'_t(-\sigma_t s_t(x))\\
&=\frac{\alpha'_t}{\alpha_t}x
+\left(\frac{\alpha'_t\sigma_t^2}{\alpha_t}-\sigma'_t\sigma_t\right)s_t(x).
\end{aligned}
$$

这就是**速度—分数对偶公式**。它说明：给定高斯路径，学习速度场与学习 score 是同一信息的两种线性组合；不同的是路径 $(\alpha_t,\sigma_t)$ 与时间参数化决定系数，且 $\alpha_t\to0$ 时公式有奇异性，需要按时间重参数化或使用 $v$ 预测。

**线性路径的显式形式。** 取 $\alpha_t=1-t,\sigma_t=t$，则 $\alpha'=-1,\sigma'=1$，上式变成

$$
v_t(x)=-\frac{x}{1-t}-\frac{t}{1-t}\,s_t(x),
\qquad t\in(0,1).
$$

**VP 路径与 $v$ 预测。** 取 $\alpha_t=\sqrt{\bar\alpha_t}$、$\sigma_t=\sqrt{1-\bar\alpha_t}$（时间 $t$ 从数据增大到噪声），记 $\beta(t)$ 为连续调度，则 $\alpha'=-\frac12\beta\alpha$、$\sigma'=\frac{\beta\alpha^2}{2\sigma}$。代入对偶公式（可直接计算括号：$\alpha'\sigma^2/\alpha-\sigma'\sigma=-\beta\sigma^2/2-\beta\alpha^2/2=-\beta/2$）：

$$
v_t(x)=-\frac{\beta}{2}x-\frac{\beta}{2}s_t(x)
=f(x,t)-\frac12g(t)^2s_t(x),
$$

其中 $f=-\frac12\beta x$、$g^2=\beta$（VP-SDE）。这恰好是概率流 ODE 的漂移，因此 **扩散 VP 路径下的流匹配速度场就是概率流 ODE 的速度场**。再与 DDPM 的 $v$ 预测比较：定义 $v_{\mathrm{pred}}=\alpha\varepsilon-\sigma x_0$（与 [前向扩散单元](unit:fnd.dl.diffusion.forward) 一致），则

$$
\alpha'_t x_0+\sigma'_t\varepsilon
=\frac{\beta\alpha}{2\sigma}\big(\alpha\varepsilon-\sigma x_0\big)
=\frac{\beta\alpha}{2\sigma}v_{\mathrm{pred}}.
$$

即 VP 路径上的条件速度与 $v_{\mathrm{pred}}$ 相差时间依赖的正因子 $\beta\alpha/(2\sigma)$；训练时若直接回归速度或回归 $v_{\mathrm{pred}}$，损失目标只差一个已知权重，但在端点 $\sigma\to0$ 时因子发散，需要适当参数化/加权。这个等价关系也说明扩散与流匹配在“相同路径”下可以互相转换，但训练路径、时间采样与损失权重仍可不同。

### 4. Rectified Flow、耦合与重流

对线性插值 $X_t=(1-t)X_0+tX_1$、目标 $X_1-X_0$，条件路径在每对 $(X_0,X_1)$ 上速度恒定。但边际速度 $v_t(x)=\mathbb E[X_1-X_0\mid X_t=x]$ 会随 $x,t$ 变化；若不同配对的直线在 $x_t$ 处交叉，条件速度的平均产生弯曲甚至多值。定义耦合的传输代价

$$
T(\pi)=\mathbb E_{(X_0,X_1)\sim\pi}\|X_1-X_0\|^2
$$

以及流映射 $T_v:x\mapsto\Phi_1(x)$。给定初始耦合 $\pi_k$，训练 $v_k$ 得到确定性映射 $T_{v_k}$，定义重流后的耦合

$$
\pi_{k+1}=(\mathrm{id},T_{v_k})_\#\,p_{\mathrm{data}}.
$$

由于 $\pi_{k+1}$ 的两个边缘仍为 $p_{\mathrm{data}}$ 与 $p_{\mathrm{noise}}$（确定性流保持边缘），可以继续训练。重流的效应是：$\pi_k$ 的随机配对被替换为“由当前 ODE 所诱导的确定性配对”，从而减少不同轨迹的交叉；在理想无限容量与精确优化下，直线条件路径与确定性耦合使边际路径更接近直线，$T(\pi_{k+1})\le T(\pi_k)$ 的传输代价下降（这是 [Liu et al. 2022](source:rectifiedflow-2022) 的目标与经验观察；有限容量、有限样本与离散求解器下不会精确成立）。注意：即使每一步条件路径是直线，学到的边际 ODE 也可能因平均而弯曲；**一次重流不保证所有样本一步生成**，通常需要多次重流与蒸馏才能逼近少步。最优传输耦合 $\pi_{\mathrm{OT}}$ 最小化 $T(\pi)$，其位移插值给出测地线式的直线输运；对高斯到高斯情形，OT 映射是仿射的，路径可由线性速度精确描述；高维非高斯分布求解 OT 成本高，Rectified Flow 可视为用重流逐步逼近 OT 的实用替代。

**随机插值与速度/score 的统一。** 更一般的随机插值在路径中引入随机噪声（例如 $dX_t=u_t(X_t)dt+\epsilon_t dW_t$ 或带桥的随机过程），由连续性方程/Fokker–Planck 同时描述密度演化；扩散的 VP/VE-SDE 是其中特例，流匹配对应确定性极限（$\epsilon_t=0$）。在 Gaussian 插值下，随机与确定性路径的 score/速度仍由同一恒等式关联，但训练目标与采样几何不同。**注意**：不同文献对“随机插值”的定义与时间方向略有差异，使用时应核对路径与 SDE/ODE 约定。

## 算法、机制与复杂度

**条件流匹配训练与 ODE 采样。**

```text
训练:
输入: 数据 p_data, 路径 α_t, σ_t, 网络 v_θ, 时间分布 q(t)
for 每次更新:
    x0 ~ p_data,  ε ~ N(0,I),  t ~ q(t)
    x_t ← α_t x0 + σ_t ε
    u_t ← α'_t x0 + σ'_t ε        // 线性路径时 u_t = ε - x0
    损失 ← ||v_θ(x_t, t) - u_t||²
    更新 θ

采样:
z ~ N(0,I)                       // 对应 t=1 的噪声
for t 从 1 到 0，步长 Δt < 0:
    z ← z + v_θ(z, t) Δt          // 或 Heun/高阶 ODE 求解器
return z                         // 近似 p_data 样本
```

训练中 $x_t$ 是解析重参数化，不需要模拟 ODE；每次迭代一次网络前向与回归，复杂度由网络决定。采样是 ODE 数值积分，Euler 每步 1 次 NFE，Heun 每步 2 次；步数取决于路径曲率与求解器阶数。若训练时使用线性路径且条件速度恒定，理想情况下单个条件对一步可积分，但边际速度场在有限数据/容量下仍可能弯曲，不能直接假设 1 NFE 足够。

**Rectified Flow 重流。**

```text
输入: 初始耦合 π_0 (如独立耦合), 最大轮数 K
for k = 0..K-1:
    // 在 π_k 上训练速度场 v_k
    for 每次更新:
        采样 (X0, X1) ~ π_k,  t ~ U[0,1]
        X_t ← (1-t)X0 + tX1
        损失 ← ||(X1-X0) - v_k(X_t, t)||²
    更新 v_k
    // 用当前 ODE 生成确定性配对
    π_{k+1} ← { (X0, Φ_1^{v_k}(X0)) : X0 ~ p_data }
return v_K (及对应确定性采样器)
```

重流每轮都要用当前 ODE 生成/更新配对（可由已训练流近似；实际实现会缓存或在线采样），训练成本按轮数增加；推理时仍可只用最终速度场与少量 Euler 步，但高质量少步通常需要蒸馏/一致性方法配合。随机插值/扩散路径的训练与采样流程与 ODE 类似，只是条件路径和采样 SDE 不同。

**复杂度与数值注意。** 单次训练迭代与扩散相同量级（一次网络前向+反向）；采样 NFE 与步数成正比，ODE 求解器可用高阶但每步 NFE 增加。端点 $t=0$（线性路径 $\alpha=1,\sigma=0$）与 $t=1$（$\alpha=0,\sigma=1$）附近的条件速度/score 可能数值不稳定，需在 $t$ 采样分布上截断、使用 logit-normal 时间采样（中间时间更密）或重新参数化。大批量训练时 $x_t$ 与 $u_t$ 的形状与数据相同；高分辨率图像中 $t$ 的条件嵌入与网络容量是关键。

## 手算示例：高斯数据上的线性流匹配

设一维数据 $x_0\sim\mathcal N(1,1)$，噪声 $\varepsilon\sim\mathcal N(0,1)$，线性路径 $x_t=(1-t)x_0+t\varepsilon$，故 $\alpha_t=1-t$、$\sigma_t=t$、$u_t=\varepsilon-x_0$。取 $t=0.25$，则 $\alpha=0.75,\sigma=0.25$，边缘分布为高斯：

$$
p_t=\mathcal N\!\left((1-t)\mu,\ (1-t)^2\cdot1+t^2\cdot1\right)
=\mathcal N(0.75,\,0.75^2+0.25^2)
=\mathcal N(0.75,0.625).
$$

在 $x_t=1$ 处，score 为

$$
s_t(1)=-\frac{1-0.75}{0.625}=-0.4.
$$

由对偶公式：

$$
\mathbb E[x_0\mid x_t=1]=\frac{1+0.25^2(-0.4)}{0.75}
=\frac{1-0.025}{0.75}=1.3,
\qquad
\mathbb E[\varepsilon\mid x_t=1]=-0.25\times(-0.4)=0.1.
$$

于是边际速度 $v_{0.25}(1)=\mathbb E[\varepsilon-x_0\mid x_t=1]=0.1-1.3=-1.2$。用对偶公式直接算：

$$
v_t(1)=-\frac{1}{0.75}-\frac{0.25}{0.75}(-0.4)
=-1.3333+0.1333=-1.2,
$$

两者一致。若某网络在该点预测 $v_\theta=-1.0$，边际 FM 损失为 $(-1.0-(-1.2))^2=0.04$。

**条件目标与边际目标的差别。** 取一个具体配对 $x_0=1.3$、$\varepsilon=-0.2$。则

$$
x_{0.25}=0.75\times1.3+0.25\times(-0.2)=0.975-0.05=0.925,
$$

条件速度 $u=\varepsilon-x_0=-1.5$。在 $x_t=0.925$ 处重新算边际量：$s_{0.25}(0.925)=-(0.925-0.75)/0.625=-0.28$，故

$$
v_{0.25}(0.925)=-\frac{0.925}{0.75}-\frac{0.25}{0.75}(-0.28)
=-1.2333+0.0933=-1.14.
$$

也就是说，网络在 $x_t=0.925$ 处看到的 marginal 目标是 $-1.14$，而不是这个特定配对的条件速度 $-1.5$；二者差 $0.36$。CFM 的最优解对所有经过该点的配对做后验加权平均，不能单独恢复某一条条件直线。这正说明条件路径直不等于边际速度沿直线；网络容量/数据有限时，交叉配对的平均会造成弯曲。

**一步 Euler 的精确与不精确。** 对上述单一配对，若已知条件速度 $u=-1.5$，从 $t=1$ 的 $\varepsilon=-0.2$ 反向一步到 $t=0$：

$$
x_0^{\mathrm{pair}}=-0.2+(0-1)\times(-1.5)=1.3,
$$

精确恢复该配对数据；这是因为条件轨迹是直线且速度恒定。但用边际速度场从噪声 $-0.2$ 做一步 Euler，在 $t=1$ 时 $v_1(x)=x-\mu=x-1$（因为 $p_1=\mathcal N(0,1)$、$\mathbb E[x_0|x_1]=\mu=1$），$v_1(-0.2)=-1.2$，一步得到

$$
x_0^{\mathrm{marginal}}=-0.2+(-1)\times(-1.2)=1.0,
$$

不是 $1.3$，而是接近数据均值 $1$；因为一步 Euler 只用了起点速度，忽略了路径上边际速度场的变化。要得到更准确的样本需要更小步长、更多步或更好的路径（更直/OT）。这个对比给出流匹配采样误差的两个来源：条件路径不直造成的边际曲率，以及数值积分误差。

## 变体、比较与权衡

| 方法/路径 | 条件路径 | 训练目标 | 采样方式 | 优势 | 代价/风险 |
| --- | --- | --- | --- | --- | --- |
| 线性 CFM / Rectified Flow 初始 | $x_t=(1-t)x_0+t\varepsilon$ | $u=\varepsilon-x_0$ | ODE 反向积分 | 目标简单、无 $\beta$ 调度、条件路径直 | 边际路径可能弯曲；独立耦合交叉多 |
| VP 扩散路径（流匹配视角） | $\alpha_t=\sqrt{\bar\alpha_t},\sigma_t=\sqrt{1-\bar\alpha_t}$ | 速度或噪声/score 回归 | PF ODE 或逆向 SDE | 与 DDPM/score SDE 统一；噪声尺度可控 | 调度与权重敏感；端点奇异；路径较弯 |
| 最优传输 CFM | 线性插值 + OT 耦合 | $\varepsilon-x_0$ | 少数 ODE 步 | 路径更直、传输代价更低 | 高维 OT 计算昂贵；有限样本近似 |
| Rectified Flow + reflow | 线性插值，重流更新耦合 | $X_1-X_0$ | ODE 少步 | 逐步拉直、逼近 OT；可蒸馏 | 多轮训练成本；有限容量不保证真直/一步 |
| 随机插值 / diffusion | 带随机项的桥/路径 | 速度或 score 回归 | SDE 或 ODE | 统一框架；可调随机性与路径 | 目标与符号约定多；采样离散化与方差 |
| 一致性/蒸馏流模型 | 学到的 ODE 轨迹 | 一致性/蒸馏损失 | 1–4 NFE | 推理极快 | 教师误差与模式覆盖问题 |

| 维度 | 扩散（VP/VE SDE） | 流匹配（线性/CFM） |
| --- | --- | --- |
| 核心对象 | score $\nabla\log p_t$ 或噪声 $\varepsilon$ | 速度场 $v_t$，路径 $p_t$ |
| 训练目标 | 噪声/去噪/score 回归（可加权） | 条件速度回归（可加权） |
| 是否需要噪声调度 $\beta_t$ | 需要（决定路径） | 需要选 $\alpha_t,\sigma_t$（线性路径无需 $\beta$） |
| 采样器 | 逆向 SDE、PF ODE、DDIM、祖先采样 | 反向 ODE（Euler/Heun/高阶） |
| 与 score 关系 | 直接定义 | 高斯路径下由对偶公式转换 |
| 优点 | 理论成熟、似然/ELBO 框架完整、随机采样多样 | 训练目标直接、路径可设计、直线化/OT 路线自然 |
| 局限 | 路径通常弯曲、需多步与调度 | 边际速度可能弯曲、少步不自动；高维 OT 难 |

**为什么选择 A 而非 B：** 若团队已有扩散/score 基础设施、需要成熟的似然分析与随机采样，VP/VE 扩散是稳健起点；若关注训练稳定性、路径设计与少步生成，线性 CFM 与 Rectified Flow 提供更直接的速度场目标和直线化工具；若需要精确的最优传输几何，可在小规模或高斯近似下使用 OT 耦合，高维则用重流/近似；若需要单步/极低延迟，最终通常仍要蒸馏或一致性模型，而不是仅靠路径设计。

## 成立条件、反例、误区与局限

1. **“条件路径是直线，所以学到的模型可以一步生成。”** 错。条件路径直只保证给定配对 $z$ 时条件速度恒定；网络看到 $x_t$ 却不知道 $z$，其最优目标是条件速度的后验平均。不同配对交叉时平均速度随 $x_t$ 变化，边际轨迹仍可能弯曲（手算示例中 $x_t=0.925$ 的目标为 $-1.14$，而该配对是 $-1.5$）。一步生成需要额外条件（确定性耦合、重流/蒸馏等），不是线性插值的自动结果。
2. **“CFM 的最优解是条件速度的平均（对所有 $z$ 等权）。”** 错。是对给定 $x_t=x$ 的后验分布 $p(z\mid x_t=x)$ 加权：$v_t(x)=\mathbb E_{z\mid x}[u_t]$。把条件速度对 $p(z)$ 直接平均会得到与 $x$ 无关的常向量，无法生成数据。这个区别是 CFM 与朴素条件平均的核心。
3. **“流匹配与扩散是两类互斥模型。”** 不成立。VP 路径上的流匹配速度场就是概率流 ODE 的漂移，且与 DDPM 的 $v$ 预测相差一个已知时间因子；扩散可视为流匹配框架下的特定路径与参数化，流匹配也可以选择扩散式的弯曲路径。二者的差别更多在训练目标设计、时间采样、权重、采样几何与工程实现，而不是数学上不相交的家族。
4. **“Rectified Flow 重流一次一定是全局最优 OT，且轨迹完全直。”** 不成立。有限容量网络、有限数据、离散 ODE 与近似配对下，重流只逐步减少交叉与传输代价、改善直线性，不能保证精确 OT 或所有轨迹直线；多次重流与蒸馏的经验效果依赖任务。高维 OT 本身的精确求解也不可行，通常用近似。
5. **“流匹配不需要噪声尺度/时间调度，所以不需要调参。”** 它确实不需要扩散的 $\beta_t$ 调度，但路径选择 $\alpha_t,\sigma_t$、时间采样分布（均匀 vs logit-normal）、损失权重、端点处理与网络架构仍决定性能。线性路径把质量集中在中间时间；均匀时间采样在高噪声/低噪声端的权衡与扩散类似，需要调参与消融。
6. **“CFM 损失与边际 FM 损失的常数 $C$ 不影响训练，所以路径选择无关紧要。”** $C$ 与 $\theta$ 无关，但它反映条件速度的条件方差（跨配对交叉程度）；$C$ 越大，相同模型容量和样本量下要拟合的函数越复杂、方差越大，采样曲线越可能弯。路径/耦合选择影响学习难度与实际性能，不能因为最优解相同就认为训练行为相同。
7. **“最优传输耦合总能一步 sample。”** 即使采用 OT 耦合，若数据分布复杂、数据到噪声的 OT 映射不是线性的或需要解决高维匹配，离散/有限样本下的速度场仍可能不是常速度；OT 几何保证由连续性方程和耦合定义，不保证有限网络一步精确积分。对一般分布，少步仍需误差控制/蒸馏。
8. **“流匹配不需要 log-likelihood/ELBO，因此无法做似然评估或模型比较。”** 流匹配定义 ODE 与概率路径，可通过瞬时变量变换计算精确对数似然（需要积分散度或 Hutchinson 估计），成本较高但并非不能；与扩散一样，似然与样本质量可能不一致。随机插值的 SDE 形式也可导出似然。
9. **“时间方向/符号约定无关紧要。”** 流匹配文献有的从噪声 $t=0$ 到数据 $t=1$，有的反过来；速度、score 对偶公式、ODE 积分方向、CFG 中条件速度的符号都会变化。混用约定会导致符号错误（例如把 $v_t$ 代入反向 ODE 却忘了时间反向），复现时必须固定约定并检查数值。
10. **“离散数据也能直接套用连续流匹配。”** 线性插值 $x_t=(1-t)x_0+t\varepsilon$ 依赖连续空间欧氏插值；对 token 等离散对象，需要定义离散路径、嵌入空间或离散流（如 categorical flow/CTMC），不能把连续速度场与高斯 ODE 公式直接照搬。

## 前沿与开放问题

- **流匹配统一理论与训练目标。** [Lipman et al. 2022](source:flowmatching-2022)（ICLR 2023，同行评议）提出条件流匹配与一般概率路径；[Liu et al. 2022](source:rectifiedflow-2022)（ICLR 2023，同行评议）提出 Rectified Flow 与重流拉直；[Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024 年 arXiv 预印本）系统整理流匹配、概率路径、OT 与代码。**开放问题**：有限容量/有限样本下 CFM 的泛化误差与路径曲率如何定量关联？重流何时能保证（或逼近）全局 OT 与一步生成？随机插值与扩散/流匹配的严格等价需要哪些正则性条件？2026 年的 [Mirafzali & Marinescu 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 预印本](source:unified-diffusion-view-2026) 从几何/测度论角度给出统一图景，但这些结果多为预印本理论，尚需在真实规模上检验可计算性与假设。
- **路径几何、耦合与大规模缩放。** [Esser et al. 2024](source:sd3-2024)（ICML 2024，同行评议）用 Rectified Flow 与 MMDiT 在大规模文本到图像上报告训练配方，并采用 logit-normal 时间采样与特定噪声尺度；这类经验表明路径/时间采样与模型规模、数据质量强耦合。2026 年的统一视角工作继续讨论概率路径的几何与最优传输。**争议/开放问题**：直线化是否在所有数据域与预算下都优于扩散路径？OT 耦合在高维/多模态数据上的近似质量如何影响样本多样性？流匹配与扩散在缩放律上是否存在实质差异，还是主要由架构、时间采样与训练目标权重造成？这些需要跨数据、跨规模的受控比较。
- **条件引导、蒸馏与多模态统一。** 条件流匹配的引导遵循与 CFG 类似的公式（速度的条件—无条件差），但在直线路径与少步采样下，引导会改变轨迹直线性与误差累积；把 guidance 与重流/蒸馏结合（如引导蒸馏）仍缺乏理论保证。多模态生成（文本、图像、视频、离散 token）中连续流匹配与自回归/离散扩散的统一目标、离散路径的定义、跨模态条件注入与评估协议，都是 2024 年后持续活跃的开放领域。阅读预印本时应区分其假设、验证规模与未解决的失败模式。

## 自测与面试追问

1. **概念题**：写出连续性方程并说明它与概率路径、速度场的关系；为什么 $p_t$ 与 $v_t$ 不能各自独立任意指定？  
   *要点*：$\partial_tp_t+\nabla\cdot(p_tv_t)=0$；给定路径 $p_t$ 需找到满足方程的 $v_t$ 才能由 ODE 生成边缘；质量守恒约束了密度变化与速度散度的关系，非任意速度都能生成给定路径。
2. **推导题**：证明 $\mathcal L_{\mathrm{CFM}}=\mathcal L_{\mathrm{FM}}+C$，并说明 $C$ 的含义与路径选择的关系。  
   *要点*：对 $z\mid x_t$ 取全期望，展开平方，交叉项为零；$C=\mathbb E\|u_t-v_t\|^2$ 是条件速度在给定 $x_t$ 下的方差，反映不同条件配对在同一点交叉/速度差异程度；$C$ 不依赖 $\theta$ 但影响学习难度与路径曲率。
3. **计算题**：数据 $x_0\sim\mathcal N(1,1)$、噪声 $\varepsilon\sim\mathcal N(0,1)$、线性路径 $x_t=(1-t)x_0+t\varepsilon$，在 $t=0.25$、$x_t=1$ 处求 score、$\mathbb E[x_0\mid x_t]$、$\mathbb E[\varepsilon\mid x_t]$ 与边际速度 $v_t(1)$；并说明配对 $x_0=1.3,\varepsilon=-0.2$ 的条件速度为何不同于边际速度。  
   *提示*：$p_t=\mathcal N(0.75,0.625)$，score $=-0.4$；条件期望 $1.3$ 与 $0.1$，$v=-1.2$；配对 $x_t=0.925$，$u=-1.5$，该点边际目标 $-1.14$，因为网络只看到 $x_t$ 做后验平均。
4. **推导/应用题**：说明高斯路径下速度场与 score 的对偶公式，并验证 VP 路径的流匹配速度等于概率流 ODE 的漂移；它与 DDPM 的 $v$ 预测差什么因子？  
   *要点*：$v_t=(\alpha'/\alpha)x+(\alpha'\sigma^2/\alpha-\sigma'\sigma)s_t$；VP 代入得 $-\frac\beta2x-\frac\beta2s$，与 PF ODE 一致；$v_{\mathrm{pred}}=\alpha\varepsilon-\sigma x_0$，条件速度 $=\frac{\beta\alpha}{2\sigma}v_{\mathrm{pred}}$。
5. **设计/比较题**：给定一个高维图像生成任务，只允许 4 次网络评估，你会在“扩散多步 + 蒸馏”“线性流匹配 + 重流/蒸馏”“一致性模型”之间如何选择？给出实验与失败模式检查。  
   *要点*：比较训练成本、教师/学生误差、4 NFE 质量、多样性与条件一致性；Flow Matching 可设计线性路径但边际仍弯，重流需多轮；扩散蒸馏成熟但继承教师偏差；一致性模型单步/少步需 EMA 与 ODE 标签。固定 NFE、数据与评估协议，报告 FID、precision/recall、条件指标、样本人工检查，并区分 score/速度估计误差、离散化误差与蒸馏误差。

## 参考资料与覆盖检查

- [Lipman et al. 2022](source:flowmatching-2022)：Flow Matching for Generative Modeling，ICLR 2023 同行评议；条件流匹配与概率路径。
- [Liu et al. 2022](source:rectifiedflow-2022)：Rectified Flow，ICLR 2023 同行评议；直线化与重流。
- [Lipman et al. 2024](source:flow-matching-guide-2024)：Flow Matching Guide and Code，2024 年 arXiv 预印本技术指南；统一推导、概率路径与代码。
- [Ranganath & Singhal 2026](source:unified-diffusion-view-2026)：A Unified Measure-Theoretic View of Diffusion, Score-Based, and Flow Matching Generative Models，2026 年 arXiv 预印本；测度论统一视角。
- [Mirafzali & Marinescu 2026](source:mirafzali-2026-diffusion-survey)：Geometry and Stochastic Analysis of Flow and Diffusion Models: A Survey，2026 年预印本综述；几何与随机分析。
- [Esser et al. 2024](source:sd3-2024)：Scaling Rectified Flow Transformers for High-Resolution Image Synthesis，ICML 2024 同行评议；大规模 rectified flow 配方。

**覆盖检查。** 本单元对应知识数据要点：① 连续流、速度场与连续性方程——见定义与推导 1；② 条件流匹配与边际流匹配目标——见定义与推导 2；③ 概率路径、最优传输耦合与直线化——见定义、推导 4 与比较表；④ Rectified Flow、随机插值与蒸馏——见定义、推导 4、算法与比较表（随机插值以统一框架讨论，蒸馏的教师/学生细节与 [采样器单元](unit:fnd.dl.diffusion.sampling) 交叉引用）；⑤ 与扩散/score 的对偶、训练稳定性与采样效率——见推导 3、手算示例与比较表。边界说明：前向链与 ELBO 归 [前向扩散](unit:fnd.dl.diffusion.forward)；score 匹配、SDE 与概率流 ODE 的推导归 [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score)；DDIM/EDM/一致性/渐进蒸馏归 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling)；条件引导公式与 CFG 归 [条件生成、分类器 Guidance 与 CFG](unit:fnd.dl.diffusion.guidance)；归一化流的可逆变换与雅可比基础归 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)，本单元不重复。
