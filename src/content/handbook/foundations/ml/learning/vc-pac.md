---
uid: fnd.ml.learning.vc-pac
kind: unit
title: 假设空间容量、VC 维与 PAC 学习
description: 从 PAC 可学习性的 (ε,δ) 定义出发，推导增长函数、打散与 VC 维，给出 VC 泛化界、结构风险最小化与样本复杂度上下界，并澄清无免费午餐定理。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要容量与 PAC 学习

第一单元把学习写成经验风险最小化，并证明 ERM 的估计误差被样本上的均匀收敛量

$$
\Delta(S)=\sup_{h\in\mathcal H}\bigl|R(h)-\hat R_S(h)\bigr|
$$

控制。但 $\Delta(S)$ 本身依赖什么？同样 $n=1000$ 个样本，在阈值分类器上可能足够，在所有可测函数上则连是否能泛化都谈不上。PAC 学习理论用一组精确的 $(\varepsilon,\delta)$ 语言回答：**给定假设类 $\mathcal H$，需要多少样本才能以高概率学到一个误差不超过 $\varepsilon$ 的假设？** 答案由一个组合量——增长函数与 VC 维——决定，并且与数据分布无关。

PAC 框架有两个必须分清的分支：**realizable** 设定假设存在某个目标概念 $f\in\mathcal H$ 能零误差地标注数据；**agnostic** 设定不假设这一点，只要求学到的假设接近 $\mathcal H$ 内最优。两者的样本复杂度差一个 $1/\varepsilon$ 因子（大致上），不能混用。另一个常见混淆是把“VC 维给出的样本复杂度下界”与“无免费午餐定理（NFL）”当成同一件事：前者说明容量 $d$ 的假设类需要多少样本，后者说明若对所有可能的目标函数均匀平均、没有任何先验，任何算法都无法优于随机猜测。它们回答的问题、证明方法与补救措施都不同。

学完本单元，你应能：

- 对 realizable 与 agnostic PAC 给出严格的 $(\varepsilon,\delta)$ 定义，并说明 ERM 在何种条件下满足它们；
- 计算增长函数、判断打散、求常见假设类的 VC 维（阈值、区间、半空间、有限类等）；
- 写出 VC 泛化界并用 Sauer–Shelah 引理解释其 $\sqrt{d\log(n/d)/n}$ 形式，说明均匀收敛与结构风险最小化；
- 区分 VC 问题中的上界与下界，给出样本复杂度量级并解释界何时空洞；
- 陈述并证明无免费午餐定理，说明它为何不否定 PAC 学习，以及如何用先验/假设类规避。

先修是 [概率论与统计推断](topic:fnd.math.probability) 中的期望、条件概率与 [大数定律、中心极限定理与集中不等式](unit:fnd.math.probability.concentration)，以及第一单元的 [经验风险、泛化误差与偏差-方差](unit:fnd.ml.learning.risk-decomposition)。本单元只讨论分布无关的假设类容量；Rademacher 复杂度、算法稳定性与 PAC-Bayes 将在后续单元给出更细或算法依赖的界。

## 定义、符号与假设

### 设定与记号

默认二分类：输入空间 $\mathcal X$，标签 $\mathcal Y=\{0,1\}$，假设类 $\mathcal H\subseteq\{0,1\}^{\mathcal X}$，损失为 0-1 损失 $\ell(h(x),y)=\mathbf 1\{h(x)\ne y\}$。在 realizable 设定中，样本由某个目标概念 $f\in\mathcal H$ 产生：$(x_i,y_i)=(x_i,f(x_i))$，$x_i\sim\mathcal D_{\mathcal X}$ 独立同分布；在 agnostic 设定中，$(x_i,y_i)\sim\mathcal D$ 为 $\mathcal X\times\{0,1\}$ 上的任意分布。记

$$
R(h)=\Pr_{(x,y)\sim\mathcal D}\bigl[h(x)\ne y\bigr],\qquad
\hat R_S(h)=\frac1n\sum_{i=1}^n\mathbf 1\{h(x_i)\ne y_i\}.
$$

在 realizable 情形下，$R(h)=\Pr_{x\sim\mathcal D_{\mathcal X}}[h(x)\ne f(x)]$，且 $R(f)=0$；在 agnostic 情形下，记 $R^*_{\mathcal H}=\inf_{h\in\mathcal H}R(h)$。所有概率、期望都默认样本 $S$ 独立同分布抽取；假设 $\mathcal H$ 可测，避免不可测集合导致的定义问题。下面的常数与对数因子在不同教材/证明中会变化，本文采用一种常用的形式并说明其量级；重要的是依赖的结构（$d$、$n$、$\delta$、$\varepsilon$ 的幂次），而不是某个具体常数。

### 定义：realizable 与 agnostic PAC 可学习性

**定义（realizable PAC 可学习）。** 称假设类 $\mathcal H$ 是 PAC 可学习的，若存在学习算法 $A$ 与函数 $m_{\mathcal H}:(0,1)^2\to\mathbb N$，使得对任意 $\varepsilon,\delta\in(0,1)$、任意 $\mathcal X$ 上的分布 $\mathcal D_{\mathcal X}$、任意目标概念 $f\in\mathcal H$，只要 $n\ge m_{\mathcal H}(\varepsilon,\delta)$，就有

$$
\Pr_{S\sim\mathcal D_{\mathcal X}^n}\Bigl[\Pr_{x\sim\mathcal D_{\mathcal X}}\bigl[A(S)(x)\ne f(x)\bigr]\le\varepsilon\Bigr]\ge1-\delta.
$$

这里“以至少 $1-\delta$ 的概率学到错误率不超过 $\varepsilon$ 的假设”就是 Probably Approximately Correct。若要求算法运行时间关于 $1/\varepsilon$、$1/\delta$、输入维数与表示长度多项式有界，称为高效 PAC 可学习；本单元主要讨论统计样本复杂度，效率问题需结合具体表示与优化，见 [优化理论](topic:fnd.ml.optimization)。

**定义（agnostic PAC 可学习）。** 不假设目标概念属于 $\mathcal H$，样本来自任意分布 $\mathcal D$ 在 $\mathcal X\times\{0,1\}$ 上。称 $\mathcal H$ 是 agnostic PAC 可学习的，若存在 $A$ 与 $m_{\mathcal H}$，使任意 $\varepsilon,\delta>0$、任意 $\mathcal D$，当 $n\ge m_{\mathcal H}(\varepsilon,\delta)$ 时，

$$
\Pr_{S\sim\mathcal D^n}\Bigl[R(A(S))\le \inf_{h\in\mathcal H}R(h)+\varepsilon\Bigr]\ge1-\delta.
$$

agnostic 的目标是“接近类内最优”，而不是接近 Bayes 最优；二者之差是假设类的近似误差（见第一单元）。若 $\mathcal H$ 包含 Bayes 最优函数（特别地，当 Bayes 风险为零且该零风险函数属于 $\mathcal H$ 时，即 realizable），两者可统一；仅有 Bayes 风险为零并不等价于 realizable，一般也不能把 agnostic 保证解读为 Bayes 风险上界。

**三个关键事实（后面证明/展开）。**

1. 有限 VC 维是 0-1 二分类分布无关 PAC 可学习的充要条件（在适当可测性下）：$\mathcal H$ 可 PAC 学习当且仅当 $\operatorname{VCdim}(\mathcal H)<\infty$。
2. 在 agnostic 设定下，ERM 是 PAC 学习算法：若 $d=\operatorname{VCdim}(\mathcal H)<\infty$，ERM 的估计误差由 $2\Delta(S)$ 控制，而 $\Delta(S)$ 以 $O(\sqrt{d\log(n/d)/n})$ 量级高概率收敛。
3. 样本复杂度下界与假设类复杂度 $d$ 有关；无免费午餐定理则说明若 $\mathcal H$ 是所有函数（$d=\infty$），或对所有目标/分布不加任何先验，则不存在普适最优算法。

### 增长函数、打散与 VC 维

**定义（限制与增长函数）。** 对 $S=(x_1,\dots,x_n)\in\mathcal X^n$，记 $\mathcal H$ 在 $S$ 上的限制为

$$
\mathcal H|_S=\bigl\{\bigl(h(x_1),\dots,h(x_n)\bigr):h\in\mathcal H\bigr\}\subseteq\{0,1\}^n.
$$

定义增长函数

$$
\Pi_{\mathcal H}(n)=\max_{S\in\mathcal X^n}\bigl|\mathcal H|_S\bigr|.
$$

显然 $0\le\Pi_{\mathcal H}(n)\le 2^n$。若 $\mathcal H$ 能实现 $S$ 上全部 $2^n$ 种标签组合，即 $|\mathcal H|_S|=2^n$，称 $\mathcal H$ **打散**（shatter）$S$。

**定义（VC 维）。** 假设类 $\mathcal H$ 的 Vapnik–Chervonenkis 维数为

$$
\operatorname{VCdim}(\mathcal H)=\max\bigl\{n\in\mathbb N_{\ge0}:\Pi_{\mathcal H}(n)=2^n\bigr\},
$$

若最大值不存在（即对任意 $n$ 都有被打散的 $n$ 点集），记 $\operatorname{VCdim}(\mathcal H)=\infty$。等价地，VC 维是最大的被 $\mathcal H$ 打散的有限点集大小。注意：若 $\operatorname{VCdim}=d$，则存在 $d$ 点被完全打散，且**不存在**任何 $d+1$ 点集被完全打散；但增长函数可以继续随 $n$ 增长（只是不再等于 $2^n$）。

**例子：一维阈值分类器。** 设 $\mathcal H_{\mathrm{th}}=\{h_\theta(x)=\mathbf 1\{x\ge\theta\}:\theta\in\mathbb R\}$。

- 单点集 $S=\{x_1\}$ 被打散：取 $\theta>x_1$ 得标签 $0$，取 $\theta\le x_1$ 得标签 $1$。
- 任意两点 $x_1<x_2$ 不被完全打散：标签 $(1,0)$ 无法实现，因为若 $h_\theta(x_1)=1$ 则 $\theta\le x_1<x_2$，必有 $h_\theta(x_2)=1$。因此 $\operatorname{VCdim}(\mathcal H_{\mathrm{th}})=1$。
- 增长函数：给定 $n$ 个有序点，阈值从左向右移动时，标签向量只在跨越某个点时改变，最多产生 $n+1$ 种不同向量（全 $1$、逐渐出现 $0$ 的 $n-1$ 个中间模式、全 $0$），且所有这些模式都能实现，故

$$
\Pi_{\mathcal H_{\mathrm{th}}}(n)=n+1.
$$

注意 $\Pi_{\mathcal H_{\mathrm{th}}}(n)$ 在 $n\ge2$ 时严格小于 $2^n$（$n=1$ 时二者相等，均为 2），但仍然随 $n$ 线性增长。这直接反驳了“达到 VC 维后增长函数就恒定”的误解。

**例子：一维区间分类器。** 设

$$
\mathcal H_{\mathrm{int}}=\{h_{a,b}(x)=\mathbf 1\{a\le x\le b\}: -\infty\le a\le b\le\infty\}.
$$

- 任意两点 $x_1<x_2$ 可被打散：空集（取区间避开两点）、$\{x_1\}$、$\{x_2\}$、$\{x_1,x_2\}$ 都可由某个区间实现。
- 任意三点 $x_1<x_2<x_3$ 不能被完全打散：标签 $(1,0,1)$ 要求区间同时包含 $x_1,x_3$ 而不包含中间的 $x_2$，不可能。故 $\operatorname{VCdim}(\mathcal H_{\mathrm{int}})=2$。
- 给定 $n$ 个有序点，区间选出的正类集合必须是一段连续下标（或空集）：空集有 $1$ 种，非空连续段有 $n(n+1)/2$ 种，所以

$$
\Pi_{\mathcal H_{\mathrm{int}}}(n)=1+\frac{n(n+1)}{2}.
$$

取 $n=2$ 得 $4=2^2$；取 $n=3$ 得 $7<8$；取 $n=4$ 得 $11<16$，确认 VC 维为 $2$，而增长函数仍按二次函数增长。

**例子：欧氏半空间与有限类。** 在 $\mathbb R^p$ 中，仿射半空间 $h_{w,b}(x)=\mathbf 1\{w^\top x+b\ge0\}$ 的 VC 维为 $p+1$（过原点的线性半空间为 $p$）。直观上，$p+1$ 个仿射无关的点可被任意线性分类；而 $p+2$ 个点存在 Radon 仿射依赖，无法实现所有标签。有限假设类 $|\mathcal H|=M<\infty$ 的 VC 维满足 $\operatorname{VCdim}(\mathcal H)\le\log_2 M$：打散 $n$ 个点需要至少 $2^n$ 个不同的假设。反过来 $d\le\log_2 M$ 不保证任何类都能达到该上界；例如有限类的增长函数 $\Pi_{\mathcal H}(n)\le M$，故当 $n>\log_2 M$ 时不可能等于 $2^n$。

| 假设类 | 增长函数 $\Pi_{\mathcal H}(n)$ | VC 维 | 说明 |
| --- | --- | ---: | --- |
| 有限类，$\vert \mathcal H\vert =M$ | $\le\min(2^n,M)$ | $\le\log_2 M$ | 打散 $d$ 点需 $2^d$ 个假设 |
| 一维阈值 | $n+1$ | $1$ | 不能实现 $(1,0)$ |
| 一维区间 | $1+n(n+1)/2$ | $2$ | 不能实现三点 $(1,0,1)$ |
| $\mathbb R^p$ 仿射半空间 | 多项式增长 | $p+1$ | Radon 定理给出上界 |
| 轴平行矩形（$\mathbb R^2$） | 多项式增长 | $4$ | 四条边各提供自由度 |
| 所有可测二值函数 | $2^n$ | $\infty$ | 不存在分布无关 PAC 保证 |
| 1-最近邻分类器 | 随 $n$ 指数/高次增长 | $\infty$ | 无可训练参数但容量无穷（经典反例） |

1-最近邻分类器没有“训练参数”，却能把任意有限点集以不同距离排列实现任意打散，因而 VC 维无穷；这提醒我们 VC 维不是参数个数，而是**可实现标签模式的组合容量**。实践中的最近邻在具体数据/分布上当然可能工作良好，但它没有分布无关的 0-1 PAC 保证；要获得保证需要分布假设或正则化/编辑规则。

## 推导：Sauer 引理、均匀收敛与样本复杂度

### 1. Sauer–Shelah 引理与增长函数的多项式界

**引理（Sauer–Shelah）。** 若 $\operatorname{VCdim}(\mathcal H)=d<\infty$，则对任意 $n\ge1$，

$$
\Pi_{\mathcal H}(n)\le\sum_{i=0}^{d}\binom{n}{i}.
$$

当 $n\ge d$ 时，进一步有

$$
\Pi_{\mathcal H}(n)\le\left(\frac{en}{d}\right)^d
$$

（约定 $d=0$ 时 $\Pi_{\mathcal H}(n)\le1$；$d\ge1$ 时用 $\sum_{i=0}^d\binom{n}{i}\le(en/d)^d$，可由二项式/归纳证明）。

**证明要点（对 $n+d$ 归纳）。** 取任意 $n$ 个点 $S\subseteq\mathcal X$。若 $n\le d$，则 $|\mathcal H|_S|\le2^n=\sum_{i=0}^n\binom{n}{i}\le\sum_{i=0}^d\binom{n}{i}$，结论成立。设 $n>d$，从 $S$ 中去掉一个点得到 $S'$（$n-1$ 点），并记

$$
\mathcal H|_{S'}^{\mathrm{both}}=\bigl\{h|_{S'}: h|_{S'}\text{ 在去掉点上可扩展为 }0\text{ 和 }1\text{ 两种}\bigr\}.
$$

若 $\mathcal H|_{S'}^{\mathrm{both}}$ 打散 $S'$ 中某个 $d$ 点集（或 $d$ 个以上点），则加上被去掉的点，$\mathcal H$ 就能打散这 $d+1$ 个点，矛盾。因此 $\operatorname{VCdim}(\mathcal H|_{S'}^{\mathrm{both}})\le d-1$。另一方面，$\mathcal H|_S$ 的不同标签向量数至多等于 $\mathcal H|_{S'}$ 的标签向量数（按在 $S'$ 上的限制计）加上同时有两种扩展的那些类（每多一个双扩展就多一个在 $S$ 上的不同向量）。由归纳假设，

$$
\begin{aligned}
|\mathcal H|_S|
&\le |\mathcal H|_{S'}|+|\mathcal H|_{S'}^{\mathrm{both}}|\\
&\le \sum_{i=0}^{d}\binom{n-1}{i}+\sum_{i=0}^{d-1}\binom{n-1}{i}
=\sum_{i=0}^{d}\binom{n}{i}.
\end{aligned}
$$

最后一步用了 Pascal 恒等式 $\binom{n-1}{i}+\binom{n-1}{i-1}=\binom{n}{i}$ 并调整求和边界。对 $S$ 取最大即得 $\Pi_{\mathcal H}(n)\le\sum_{i=0}^d\binom{n}{i}$。$\square$

Sauer 引理的意义是：有限 VC 维把“可能的标签模式数”从指数 $2^n$ 压到 $n$ 的多项式（次数 $d$）；因此对 $\Pi_{\mathcal H}(2n)$ 取对数只得到 $O(d\log(n/d))$，这是 VC 界中出现 $\sqrt{d\log n/n}$ 的根源。但注意 $d$ 可以很大：例如在 $n=1000$ 时，$d=100$ 的多项式界 $d\log(en/d)\approx100\log(27.2)\approx330$，仍然远大于 $n$ 的对数级容量，界可能大于 $1$。

### 2. 均匀收敛：VC 泛化界

**定理（VC 泛化界的一种形式）。** 设 $\mathcal H\subseteq\{0,1\}^{\mathcal X}$ 有有限 VC 维 $d\ge1$，损失为 0-1 损失，样本 $S\sim\mathcal D^n$ 独立同分布。则对任意 $\delta\in(0,1)$，以至少 $1-\delta$ 的概率，对所有 $h\in\mathcal H$ 同时有

$$
R(h)\le\hat R_S(h)+\sqrt{\frac{2d\log(2en/d)}{n}}+\sqrt{\frac{\log(1/\delta)}{2n}}.
$$

不同教材的常数与对数项可能写成 $\sqrt{\frac{2\log\Pi_{\mathcal H}(2n)}{n}}$、$\log(2n/\delta)$ 或 $n-1$ 等，量级都是 $\sqrt{d\log(n/d)/n}+\sqrt{\log(1/\delta)/n}$。证明分三步，下面给出每一步的角色与关键条件。

**第一步：对称化（symmetrization）。** 令 $S'=(Z'_1,\dots,Z'_n)$ 为独立同分布的 ghost 样本，$Z_i=(x_i,y_i)$，$Z'_i=(x'_i,y'_i)$。记

$$
\Phi(S)=\sup_{h\in\mathcal H}\bigl[R(h)-\hat R_S(h)\bigr].
$$

则 $\mathbb E_S[\Phi(S)]\le\mathbb E_{S,S'}\sup_{h}\bigl[\hat R_{S'}(h)-\hat R_S(h)\bigr]$，因为对固定 $h$，$\mathbb E_{S'}\hat R_{S'}(h)=R(h)$。这一步只用到 $S'$ 与 $S$ 同分布且独立，把对真实分布的期望换成了两个经验风险之差。

**第二步：用增长函数控制两个经验样本的差。** 对 $S,S'$ 的 $2n$ 个点，$\mathcal H$ 在这些点上的限制至多有 $\Pi_{\mathcal H}(2n)$ 种（因为损失是 0-1，标签确定损失）。对每种限制，用 Hoeffding/Chernoff 型集中不等式控制“在 $S$ 与 $S'$ 上的平均损失差”并做 union bound，得到

$$
\mathbb E_S[\Phi(S)]\le \sqrt{\frac{2\log\Pi_{\mathcal H}(2n)}{n}},
$$

一个常用的证明是先对 $2n$ 点上的每一种标签模式应用 Hoeffding，再对至多 $\Pi_{\mathcal H}(2n)$ 种模式取并；不同证明会得到常数差异。由 Sauer 引理 $\log\Pi_{\mathcal H}(2n)\le d\log(2en/d)$。

**第三步：从期望到高概率。** 改变一个样本点会使 $\Phi(S)$ 改变至多 $1/n$（损失有界于 $[0,1]$，上确界函数 Lipschitz）。由 McDiarmid 不等式，$\Phi(S)-\mathbb E\Phi(S)\le\sqrt{\log(1/\delta)/(2n)}$ 以概率至少 $1-\delta$ 成立。合并前两步得到定理中的界。注意第一、二步在 $\Pi_{\mathcal H}$ 上只要求 $\mathcal H$ 是二元函数类且 $S$ 独立同分布；若损失无界，对称化和集中步骤需要截断或有限矩假设，不能直接套用。

**推论（ERM 的泛化保证）。** 记

$$
B_n(d,\delta)=\sqrt{\frac{2d\log(2en/d)}{n}}+\sqrt{\frac{\log(1/\delta)}{2n}}.
$$

在定理事件上，对任意 $h\in\mathcal H$，$R(h)-\hat R_S(h)\le B_n(d,\delta)$。由第一单元的 ERM oracle inequality，对精确 ERM $\hat h_S$：

$$
R(\hat h_S)-R^*_{\mathcal H}\le 2\sup_{h\in\mathcal H}\bigl|R(h)-\hat R_S(h)\bigr|\le 2B_n(d,\delta).
$$

在 agnostic 设定下，这给出 $\Pr[R(\hat h_S)\le R^*_{\mathcal H}+2B_n(d,\delta)]\ge1-\delta$；在 realizable 设定下 $R^*_{\mathcal H}=0$（若 $f\in\mathcal H$），故 ERM 的误差以概率至少 $1-\delta$ 不超过 $2B_n(d,\delta)$。若 ERM 只能近似求解且经验风险多出 $\eta$，则右边再加 $\eta$。这解释了为什么有限 VC 维的 ERM 是 PAC 学习算法。

### 3. 样本复杂度上界

由 $2B_n(d,\delta)\le\varepsilon$ 解出 $n$。忽略常数与对数项，充分条件为

$$
n=O\left(\frac{d\log(1/\varepsilon)+\log(1/\delta)}{\varepsilon^2}\right).
$$

具体地，若要求 $2B_n\le\varepsilon$，可分别令两项不超过 $\varepsilon/4$：第一项要求 $n\gtrsim d\log(1/\varepsilon)/\varepsilon^2$（因为 $\log(2en/d)\le C\log(1/\varepsilon)$ 当 $n$ 取该量级且假设 $d\ge1$），第二项要求 $n\ge8\log(1/\delta)/\varepsilon^2$。这里出现 $1/\varepsilon^2$ 的原因是高概率集中界对 0-1 损失使用 Hoeffding/Chernoff 的 $\sqrt{1/n}$ 型偏差；即使真实数据完全无噪声，只用一致的最坏情形分析也会得到这个较慢的速率。

**Realizable 设定的改进。** 如果在 realizable 设定下使用一致的 ERM（存在零经验误差假设），并利用“零经验误差假设的版本空间”做计数/双样本分析，可以去掉一个 $1/\varepsilon$ 因子，得到标准量级

$$
n=O\left(\frac{d\log(1/\varepsilon)+\log(1/\delta)}{\varepsilon}\right)
$$

（不同证明中的对数因子与常数不同；本单元不展开全部组合细节，引用 [Mohri et al., 2018](source:mohri-fml) 的 PAC/VC 章节）。直观上，无噪声时观察到 $m$ 个样本能把“在某个小区域上出错”的假设排除掉，错误概率随 $1/m$ 而非 $1/\sqrt m$ 下降；但有噪声/模型误设（agnostic）时，需要从随机波动中区分好假设，速率退回 $1/\varepsilon^2$。

| 设定 | 假设 | ERM 目标 | 样本复杂度量级（忽略对数/常数） | 说明 |
| --- | --- | --- | --- | --- |
| realizable | $\exists f\in\mathcal H,\ R(f)=0$ | 找到 $R(h)\le\varepsilon$ 的假设 | $O\bigl((d\log(1/\varepsilon)+\log(1/\delta))/\varepsilon\bigr)$ | 可利用零训练误差与版本空间计数 |
| agnostic | 任意 $\mathcal D$ on $\mathcal X\times\{0,1\}$ | 找到 $R(h)\le R^*_{\mathcal H}+\varepsilon$ 的假设 | $O\bigl((d\log(1/\varepsilon)+\log(1/\delta))/\varepsilon^2\bigr)$ | 一致 VC 界直接给出 |
| 有限类 $M$（realizable） | 目标在 $\mathcal H$ 中 | 同上 | $O\bigl((\log M+\log(1/\delta))/\varepsilon\bigr)$ | 对 $M$ 个坏假设做 union bound |
| 有限类 $M$（agnostic） | 任意分布 | 同上 | $O\bigl((\log M+\log(1/\delta))/\varepsilon^2\bigr)$ | 用 Hoeffding + union bound |
| 无穷 VC | — | — | 不存在分布无关 PAC 保证 | 例：所有函数；见 NFL |

这些是**上界**（充分样本量），不是“恰好需要这么多”。常数因子、对数因子与上下界之间可能有量级差距；实际学习问题通常比最坏情况容易得多。

### 4. 样本复杂度下界：容量确实需要样本

为了说明 VC 维不仅是证明工具而且是信息论下界，需要证明：若 $\mathcal H$ 能打散 $d$ 个点，任何 PAC 算法都必须使用 $\Omega(d/\varepsilon)$（realizable）或 $\Omega(d/\varepsilon^2)$（agnostic）量级的样本（忽略对数与常数；不同文献的陈述形式略有差异）。下面给出下界思路，而非逐常数证明。

**Realizable 下界的基本构造。** 设 $S_0=\{x_1,\dots,x_d\}\subseteq\mathcal X$ 是打分点集，$\mathcal H|_{S_0}=\{0,1\}^{S_0}$。取 $\mathcal X$ 上的分布为 $S_0$ 上的均匀分布（或加一个极小权重的其余区域），目标概念 $f$ 在 $S_0$ 上的标签独立均匀随机（因为被打散，每个标签向量都对应某个 $f\in\mathcal H$）。若算法只观察到 $m$ 个样本，其中不同的点数为 $K\le m$；对未观察到的点，算法没有任何信息，最优预测的错误概率为 $1/2$。于是平均错误率至少 $(d-\mathbb E[K])/(2d)$。要让平均错误率不超过 $\varepsilon$ 或以高概率达到 $\varepsilon$，需要观察到接近 $d(1-2\varepsilon)$ 个不同点；当 $\varepsilon$ 较小时这给出 $\Omega(d)$ 的下界。要得到 $d/\varepsilon$ 的联合下界，可将 $d$ 个独立拆分/块与一维阈值下界（阈值分类器 $d=1$ 在均匀分布下达到误差 $\varepsilon$ 需 $\Omega(1/\varepsilon)$ 个样本）组合：把问题分成 $d$ 个等权块，每块需要约 $1/\varepsilon$ 个样本才能把该块错误率压到 $O(\varepsilon)$ 量级（因为 $d$ 块等权平均后每块只能贡献 $O(\varepsilon)$），合计 $\Omega(d/\varepsilon)$。这是对“VC 维为 $d$ 的类”的经典下界构造的直观版本。

**Agnostic 下界的基本构造。** 在 agnostic 下，即使只考虑两个很难区分的假设，噪声的随机性会使经验风险与真实风险差 $\Theta(1/\sqrt n)$，要判定风险最优至少需要 $n=\Omega(1/\varepsilon^2)$；再在打散的 $d$ 个点上复制这一难度，得到 $\Omega(d/\varepsilon^2)$。形式化证明可用 Le Cam 方法或假设检验的 KL 下界，这里不展开。

**区分两个“下界”问题。** VC 样本复杂度下界说的是：**给定一个 VC 维为 $d$ 的假设类**，存在分布/目标使任何 PAC 算法需要至少那么多样本。它的量级由 $d$ 控制，补救办法是改假设类、改数据分布或接受更大 $n$。无免费午餐定理则说：**若把所有可能的目标函数/分布不加限制地平均**，没有一个算法能优于随机猜测；它不是关于某个 $d$ 的定量公式，而是关于“没有先验/归纳偏置时学习不可能”的定性不可能定理。两者都重要，但不可互相替代。

### 5. 无免费午餐定理与分布先验

**定理（二分类无免费午餐，有限输入版）。** 设输入集 $\mathcal X$ 有限，$|\mathcal X|=N$，目标函数 $f:\mathcal X\to\{0,1\}$ 在所有 $2^{2^N}$ 个二值函数上均匀随机抽取。任意学习算法 $A$ 观察 $m$ 个训练点 $(x_i,f(x_i))$（$x_i$ 独立均匀抽取自 $\mathcal X$），输出假设 $h_S$。对任意未在训练集中出现的测试点 $x^*$，

$$
\mathbb E_{f,S}\bigl[\mathbf 1\{h_S(x^*)\ne f(x^*)\}\,\big|\,x^*\notin S\bigr]=\frac12.
$$

若测试点与训练点来自同一分布且可能落在训练集中，算法可以在已见点上记忆标签，因此对全体 $x$ 平均的错误率会依赖算法对已见点的行为（若在已见点上零错误且 $m$ 个训练点互异，平均约为 $(N-m)/(2N)$），并不再恒为 $1/2$；NFL 的精确表述通常条件于 $x^*\notin S$（off-training-set）。核心结论是：对未出现点的条件期望错误率恒为 $1/2$，任何算法都不占优。

**证明。** 因为 $f$ 是在所有函数上均匀抽取，$f$ 在 $S$ 涉及的点和 $x^*$ 上的取值是相互独立的公平随机比特。给定 $S$、训练标签与 $x^*$，$f(x^*)$ 仍独立于算法输出 $h_S(x^*)$（$h_S$ 只依赖 $S$ 与训练标签）。故无论 $h_S(x^*)$ 输出 $0$ 还是 $1$，

$$
\Pr\bigl[h_S(x^*)\ne f(x^*)\mid S,x^*\notin S\bigr]=\Pr\bigl[f(x^*)\ne h_S(x^*)\mid S\bigr]=\frac12.
$$

对 $S$、算法随机性与 $x^*$ 取期望即得结论。对连续/无限输入空间，用独立公平硬币定义随机函数 $f$ 的类似论证成立。$\square$

**直观含义与补救。** NFL 说明：如果没有对数据分布/目标函数的先验，算法之间的平均性能没有差别；要想泛化，必须引入归纳偏置。PAC 学习通过把 $\mathcal H$ 限制为有限 VC 维类，把先验写进假设空间；贝叶斯方法使用目标/参数先验；正则化、架构与数据增强提供另一种先验。NFL 不是说“具体分布上不能学习”，也不否定某个领域里好算法；它提醒我们任何保证都必须以某种关于世界的假设为前提。在 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift) 中，先验/训练分布一旦偏离部署分布，学到的偏置可能反而有害，这再次说明“先验不可避免”不等于“任意先验都有效”。

## 算法流程、复杂度与结构风险最小化

### 1. 结构风险最小化（SRM）

一个假设类按复杂度嵌套：$\mathcal H_1\subseteq\mathcal H_2\subseteq\cdots$，$\operatorname{VCdim}(\mathcal H_k)=d_k$ 递增，例如次数不超过 $k$ 的多项式、宽度不超过 $k$ 的网络、参数范数不超过 $k$ 的线性模型。对每个 $k$，取 $\delta_k>0$ 使 $\sum_{k\ge1}\delta_k\le\delta$（例如 $\delta_k=\delta/[k(k+1)]$，因为 $\sum_{k\ge1}1/[k(k+1)]=1$）。令

$$
B_k(n,\delta)=\sqrt{\frac{2d_k\log(2en/d_k)}{n}}+\sqrt{\frac{\log(1/\delta_k)}{2n}}.
$$

由 VC 界与并集界：以至少 $1-\delta$ 的概率，对所有 $k$ 与所有 $h\in\mathcal H_k$ 同时有 $R(h)\le\hat R_S(h)+B_k(n,\delta_k)$。定义 SRM 选择器

$$
\hat h_S\in\arg\min_{k\ge1,\ h\in\mathcal H_k}\bigl[\hat R_S(h)+B_k(n,\delta_k)\bigr].
$$

则在上述事件上，对任意固定的 $k^*$ 与 $h^*\in\mathcal H_{k^*}$，

$$
R(\hat h_S)\le\hat R_S(\hat h_S)+B_{\hat k}\le\hat R_S(h^*)+B_{k^*}\le R(h^*)+2B_{k^*},
$$

因此可以写成

$$
R(\hat h_S)\le\inf_{k\ge1}\Bigl\{\inf_{h\in\mathcal H_k}R(h)+2B_k(n,\delta_k)\Bigr\}.
$$

（最后一步：对每个固定的 $k,h^*$ 不等式都成立，取上确界下确界即可；常数 2 来自统一界与 $\hat R(h^*)\le R(h^*)+B_{k^*}$ 的组合。）这个式子清楚展示**结构风险最小化**的权衡：$k$ 增大时，近似误差 $\inf_{\mathcal H_k}R$ 下降，但复杂度项 $2B_k$ 上升（至少因 $\log d_k$ 与 $\log k$ 上升）；SRM 选二者之和最小的复杂度层。$\mathcal H_k$ 无限且不可数时，需要用覆盖数/离散化处理，这里只讨论可数嵌套类；实际做法常用验证集/交叉验证近似 SRM，见 [模型评估与统计推断](topic:fnd.ml.statistics)。

### 2. 伪代码与复杂度

```text
// 计算增长函数/VC 维（小规模或教学用，指数级）
输入: 可枚举的假设集合 H, 点集候选 X, 最大检查阶数 n_max
for n = 0..n_max:
    for 每个 n 点子集 S ⊂ X:
        patterns ← { (h(x) for x in S) : h ∈ H }  // 去重
        if |patterns| == 2^n:
            shattered[n] ← True; break
    if not shattered[n]: return n-1
return ∞ 或 n_max

// SRM 选择（理论版本）
输入: 嵌套类 H_k (k=1..K), 样本 S (n 条), 置信度 δ
δ_k ← δ / (k(k+1))                  // 保证 Σ δ_k ≤ δ
for k = 1..K:
    B_k ← sqrt(2 d_k log(2 e n / d_k) / n) + sqrt(log(1/δ_k) / (2n))
    ĥ_k ← argmin_{h ∈ H_k} ̂R_S(h)       // 若精确 ERM 不可行，用近似或正则化求解
    score_k ← ̂R_S(ĥ_k) + B_k
return argmin_k score_k, 及对应 B_k 作为证书
```

**复杂度。** 枚举增长函数/计算精确 VC 维：对每个 $n$ 需枚举 $\binom{|X|}{n}$ 个点集、每个点集枚举 $|\mathcal H|$ 个假设并比较 $2^n$ 种标签，时间 $O(2^n|\mathcal H|\cdot\text{点数})$ 量级，随 $n$ 指数增长；对一般假设类精确求 VC 维是计算困难的（即使对可枚举类，无多项式算法；神经网络上通常只能给上界/下界，例如 ReLU 网络有 $O(WL\log W)$ 或 $O(W^2)$ 等容量上界，下的界可低至 $\Omega(WL\log(W/L))$ 等，具体依参数化而变；这里不展开具体常数）。SRM 伪代码每个 $k$ 需解一次 ERM，时间为 $K$ 倍 ERM 成本加 $O(K)$ 计算界；理论上的 SRM 是概念工具，实际常用正则化路径、验证集或交叉验证近似。**统计复杂度与计算复杂度要分开**：Sauer/VC 给的是样本量保证，不保证 ERM 多项式时间可解（例如一般 0-1 损失 ERM 的 NP-hard 性）；反之，优化能解也不意味着样本足够。

## 手算示例：打散、增长函数与 VC 界数值

### 示例一：阈值与区间的打散计数

取 $\mathcal X=\mathbb R$。

- 阈值 $\mathcal H_{\mathrm{th}}$：对 $n=4$ 个有序点，增长函数 $\Pi(4)=4+1=5$，远小于 $2^4=16$；Sauer 上界 $\sum_{i=0}^1\binom4i=5$，恰好紧。VC 维为 $1$。
- 区间 $\mathcal H_{\mathrm{int}}$：对 $n=4$，增长函数 $1+4\cdot5/2=11$；Sauer 上界 $\sum_{i=0}^2\binom4i=1+4+6=11$，也紧。VC 维为 $2$。
- 对 $n=3$，区间增长函数 $1+3\cdot4/2=7$，差的正是标签 $(1,0,1)$ 这一种模式。这说明“不能打散三点”并不意味着模式数急剧下降，只少了一种。

### 示例二：VC 泛化界的数值行为

取 $d=1$（阈值类），$\delta=0.05$。

- $n=100$：第一项

$$
\sqrt{\frac{2\cdot1\cdot\log(2e\cdot100/1)}{100}}
=\sqrt{\frac{2\log(543.66)}{100}}
=\sqrt{\frac{2\cdot6.298}{100}}\approx0.3549.
$$

第二项 $\sqrt{\log(20)/(2\cdot100)}=\sqrt{2.9957/200}\approx0.1224$。两者相加 $B\approx0.4773$，ERM 的保证为 $2B\approx0.955$，几乎覆盖 $[0,1]$ 的整个范围，虽然阈值分类器的真实样本复杂度只有 $O(1/\varepsilon)$ 量级。这是分布无关界最坏情况、常数很松的典型表现。

- $n=10000$：第一项 $\sqrt{2\log(54366)/10000}\approx\sqrt{2\cdot10.904/10000}\approx0.0467$，第二项 $\sqrt{2.9957/20000}\approx0.0122$，$B\approx0.0589$，$2B\approx0.118$。从 $n=100$ 到 $n=10000$，样本量增 100 倍，界约缩小到约 $1/8$（$0.0589/0.4773\approx0.123$），对应 $O(1/\sqrt n)$ 的最坏情形速率（对数因子使其略快于 $1/10$），而真实阈值类为 $O(1/n)$（因为它是 realizable 且可用更好分析）。
- 取 $d=10$，$n=1000$，$\delta=0.05$：第一项 $\sqrt{2\cdot10\cdot\log(543.66)/1000}=\sqrt{20\cdot6.298/1000}\approx0.3549$；第二项 $0.0387$；$B\approx0.3936$，$2B\approx0.787$。若要求 $2B\le0.1$，按这组常数需 $n\approx1.0\times10^5$（用程序求解），而忽略常数/对数的量级公式给出约 $1.4\times10^4$；差距说明界很松。

若 $d=100,n=100$，则 $2d\log(2en/d)/n=2\log(2e)\approx3.386$，$B>1$，界大于 $1$，完全空洞。这并不是定理错了，而是最坏情形界对“容量接近样本量”的情形无能为力；这也是后续林 Rademacher 复杂度、PAC-Bayes 与数据依赖界要解决的问题。

| 数值设置 | $d$ | $n$ | $\delta$ | 第一项 | 第二项 | $B$ | ERM 保证 $2B$ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 阈值类 | 1 | 100 | 0.05 | 0.3549 | 0.1224 | 0.4773 | 0.9546 |
| 阈值类 | 1 | 10000 | 0.05 | 0.0467 | 0.0122 | 0.0589 | 0.1179 |
| 中等容量 | 10 | 1000 | 0.05 | 0.3549 | 0.0387 | 0.3936 | 0.7872 |
| 中等容量 | 10 | 10000 | 0.05 | 0.1312 | 0.0122 | 0.1434 | 0.2868 |
| 高容量 | 100 | 100 | 0.05 | 1.840 | 0.1224 | 1.963 | >1（空洞） |

### 示例三：无免费午餐的简单数值

令 $\mathcal X$ 有 $N=2$ 个点 $\{a,b\}$，$\mathcal H$ 是所有 $4$ 个函数 $\{0,1\}^{\{a,b\}}$。若训练只看到 $a$ 一次，测试在 $b$ 上，且目标函数从 4 个函数均匀抽取。无论算法在 $b$ 上预测 $0$ 还是 $1$，条件于训练标签，目标在 $b$ 上的值仍以 $1/2$ 概率为 $0$、$1/2$ 概率为 $1$，故期望错误率 $1/2$。如果目标分布偏向“$f(a)=f(b)$”，同样的算法就能利用该先验：例如总预测 $f(b)=f(a)$ 时，只要目标属于 $\{00,11\}$ 就有零错误。先验改变了可学习性，这正是“分布先验不可避免”的具体含义。

## 变体、比较与权衡：PAC 设定、容量与界

### 1. Realizable 与 agnostic 的对照

| 维度 | realizable PAC | agnostic PAC |
| --- | --- | --- |
| 数据假设 | $\exists f\in\mathcal H$ 使 $R(f)=0$，标签无噪声 | 无此假设，$(x,y)\sim$ 任意 $\mathcal D$ |
| 目标 | $R(A(S))\le\varepsilon$ | $R(A(S))\le\inf_{\mathcal H}R+\varepsilon$ |
| ERM 的角色 | 一致 ERM 可取零经验误差；更好速率需版本空间分析 | 一致 ERM 由 $2\Delta(S)$ 控制，直接满足 agnostic PAC |
| 样本复杂度（忽略对数） | $O((d+\log(1/\delta))/\varepsilon)$ 量级 | $O((d+\log(1/\delta))/\varepsilon^2)$ 量级 |
| 典型失效 | 目标不在 $\mathcal H$（模型误设/噪声）时零经验误差不存在 | 假设类容量大使界空洞；$R^*_{\mathcal H}$ 可能远大于 $R^*$ |
| 常见误用 | 用无噪声界估计 noisy 任务所需样本，严重低估 | 把 agnostic 的“接近类内最优”误读为“接近 Bayes 最优” |

### 2. 容量度量的比较

| 度量 | 定义/计算 | 依赖分布？ | 优点 | 局限 |
| --- | --- | --- | --- | --- |
| 增长函数 $\Pi_{\mathcal H}(n)$ | 大小 $n$ 样本上最多标签数 | 否（最坏样本） | 精确刻画有限样本模式数 | 需枚举/组合计算；对无限类可能无穷 |
| VC 维 $d$ | 最大打散集大小 | 否 | 单一整数，给出样本复杂度上下界 | 最坏情形；深度网络 $d$ 常极大导致空界；不区分数据几何 |
| Rademacher 复杂度 | 随机符号下假设类的最大相关 | 是（经验版本依赖样本） | 数据依赖、可处理实值/间隔损失 | 精确计算困难，上界仍可能松（见第三单元） |
| 稳定性 | 算法输出对单样本扰动的敏感度 | 依赖算法/分布 | 可解释正则化 ERM、SGD 等 | 需有界损失、常给出 $1/\sqrt n$ 项；随机化需处理（见第三单元） |
| PAC-Bayes KL | $D_{\mathrm{KL}}(Q\Vert P)$ | 先验固定，后验依赖数据 | 适用于随机化预测器、数据依赖复杂度 | 需选先验、界常松、损失有界（见第五单元） |

容量度量没有“谁绝对更好”：VC 维适合给出分布无关、可解释的保证；Rademacher/PAC-Bayes 适合利用数据或随机化；稳定性适合分析具体算法。选择取决于问题是否允许分布假设、是否关心非空洞数值证书，以及是否处理随机预测器。

## 成立条件、反例与常见误区

1. **“VC 维就是参数个数。”** 错误。1-最近邻没有可训练参数，但 VC 维无穷；深度网络的 VC 维可以随宽度/深度多项式甚至超线性增长，而参数个数并不决定是否泛化；反而有些 VC 维低的类参数量大（如共享参数的规则）。VC 维刻画可实现标签模式的组合容量，和参数化是两件事。
2. **“VC 维有限就能泛化，所以界一定非空洞。”** 错误。有限 $d$ 只保证存在有限样本量；当 $d$ 相对 $n$ 大时，$\sqrt{2d\log(2en/d)/n}$ 可超过 $1$，界空洞（如上面 $d=100,n=100$ 的例子）。分布无关界是最坏情况，不能解释深度网络的实际泛化。
3. **“增长函数在 $n=\operatorname{VCdim}$ 之后就不再增长。”** 错误。增长函数只在打散点处等于 $2^n$；之后仍可按多项式增长（阈值 $n+1$、区间 $1+n(n+1)/2$）。Sauer 引理说明的是上界为 $O(n^d)$，不是常数。VC 维是“首次偏离 $2^n$”的界点，不是增长停止点。
4. **“VC 样本复杂度下界就是无免费午餐定理。”** 错误。下界针对给定 VC 维 $d$ 的类，给出“需要多少样本”的定量结论；NFL 针对无先验的所有函数/目标，说明“没有任何算法在所有分布上平均更好”的定性不可能。一个限制 $\mathcal H$ 就能同时避开两者的难点：VC 有限使 $d$ 可控，NFL 的“所有函数”情形不适用。
5. **“PAC 保证的是训练误差小。”** 错误。PAC 保证的是真实风险 $R(A(S))$（以概率 $1-\delta$）；ERM 只让 $\hat R_S$ 小，需要均匀收敛把两者联系起来。若 $\operatorname{VCdim}=\infty$ 或损失无界/样本非 iid，均匀收敛可能失败，训练误差小并不意味着 PAC 保证。
6. **“无限 VC 维的类在任何分布上都不能学。”** 不准确。无限 VC 维意味着不存在仅依赖 $(\varepsilon,\delta)$ 的分布无关样本复杂度保证；但在特定分布、有正则化、先验或假设（如流形、低噪声、插值无噪声）下仍可能有效学习。NFL 的“无先验不可能”是平均意义，不是每个具体实例上的不可能。
7. **“Realizable 与 agnostic 只差在一个假设，结果可混用。”** 错误。realizable 的零误差存在性被破坏（标签噪声、模型误设）时，基于零训练误差的界与算法会失效；agnostic 的 $1/\varepsilon^2$ 速率也不能直接换成根的 $1/\varepsilon$ 速率，除非额外噪声/间隔/实现条件。实际任务通常更接近 agnostic 或介于两者之间。
8. **“SRM 一定比 ERM 好。”** 理论 SRM 需要可数嵌套类、精确复杂度界、正确选择 $\delta_k$ 与可能可计算的容量；若容量上界很松、类别不可数或选择规则用数据反复调参，SRM 可能空洞或过拟合。实践中交叉验证/正则化是零散的近似，需要独立验证集。

## 前沿与开放问题

VC/PAC 的定义与定理是成熟工具，但“如何度量深度网络容量、如何解释过参数化泛化”仍在快速发展。以下均为 sources.json 中已有来源，并标明状态：

- **懒惰—丰富训练动力学与容量失效**：Kumar 等人把 grokking 解释为从懒惰（lazy）到丰富（rich）训练动力学的转变（[Kumar et al., 2024](source:grokking-lazy-2024)，ICLR 2024，同行评议）。深度网络的 VC 维/参数容量上界往往极大，训练/测试行为却依赖动力学与隐式偏置；这促使研究者把“容量”从静态组合量扩展到训练过程中的有效复杂度。机制与后续分析见 [深度学习理论](topic:fnd.dl.theory) 的 [过参数化、双下降、良性过拟合与 Grokking](unit:fnd.dl.theory.generalization)。
- **逐层线性模型作为可分析代理**：Nam 等人的 Position 论文主张先研究逐层线性模型，以统一解释神经坍缩、涌现、懒惰/丰富区域与 grokking（[Nam et al., 2025](source:layerwise-linear-2025)，ICML 2025 Position Track，同行评议）。这类模型仍能保留特征学习与深度的关键效应，同时可做更细的动力学分析；但它是对真实网络的简化代理，结论向非线性、注意力架构外推时需要谨慎。
- **良性过拟合的一般化**：Barzilai 与 Shamir 在一般范数与分布下研究良性过拟合（[Barzilai & Shamir, 2026](source:benign-overfit-general-2026)，arXiv 预印本）。这与 VC 界的“容量大必坏”直觉相反：在插值区域，数据几何与范数可让估计误差保持小；但该结果是 2026 年预印本，尚未经过充分复现与同行评议，且主要在线性/凸设定下，不能直接当作深度网络定理。
- **开放问题**：能否为真实深度架构给出既非空洞又非平凡的分布相关容量上界？VC/PAC 的分布无关最坏情形分析能否与优化器隐式偏置、数据几何、模型规模定律结合？PAC-Bayes 与 Rademacher 数据依赖界在下一、第五单元给出替代方向，但它们自身也面临紧致性与先验选择问题。另一个开放点是多任务/基础模型中的“容量”应如何定义：参数共享、提示、上下文学习是否改变有效假设类仍缺少统一理论。

## 自测与面试追问

以下为自测题（非企业真题），建议先独立作答。

1. **概念题**：写出 realizable 与 agnostic PAC 的 $(\varepsilon,\delta)$ 定义，各举一个“假设被破坏”的场景，并说明为什么 agnostic 的样本复杂度通常多一个 $1/\varepsilon$。  
   *要点*：realizable 要求存在 $f\in\mathcal H$ 使 $R(f)=0$；标签噪声或模型误设破坏它，此时零经验误差不存在。agnostic 不假设可实现性，要用一致的 Hoeffding/VC 界区分真实风险更好的假设，偏差 $\sim1/\sqrt n$，故 $n\sim1/\varepsilon^2$；realizable 可借零训练误差与版本空间计数得到 $1/\varepsilon$ 量级。
2. **计算题**：证明一维区间分类器的 VC 维为 2，并写出 $n=5$ 时的增长函数值。  
   *要点*：两点可打散（空、单点、两点都可由区间实现）；三点不能实现 $(1,0,1)$ 模式，故 VCdim=2；$\Pi(5)=1+5\cdot6/2=16$，而 $2^5=32$。
3. **推导题**：从 VC 均匀收敛界推导 ERM 的 agnostic 保证 $R(\hat h_S)\le R^*_{\mathcal H}+2B$，并说明为什么系数是 2 而不是 1。  
   *要点*：用第一单元 ERM oracle inequality：$R(\hat h)\le\hat R_S(\hat h)+B\le\hat R_S(h^*)+B\le R(h^*)+2B$（最后用了 $\hat R_S(h^*)\le R(h^*)+B$ 的方向/绝对偏差）。系数 2 来自“估计 $\hat h$ 的风险”和“估计 $h^*$ 的经验风险”各需一次 $B$ 的控制；直观上 ERM 同时承受估计与比较的代价。
4. **数值题**：$d=10,n=1000,\delta=0.05$。计算 VC 界的两个项与 $2B$；若要求 $2B\le0.1$，说明为什么按这组常数需要约 $10^5$ 个样本，而量级公式说 $O(d\log(1/\varepsilon)/\varepsilon^2)$ 约 $10^4$ 量级。这个界是否意味着该假设类不可用？  
   *要点*：第一项 $\sqrt{2\cdot10\log(543.66)/1000}\approx0.3549$，第二项 $\sqrt{\log20/2000}\approx0.0387$，$B\approx0.3936$，$2B\approx0.787$；解 $2B\le0.1$ 得 $n\approx1.0\times10^5$（因对数/常数），量级公式忽略常数与对数给出 $1.4\times10^4$。界很松不代表类不可用，只说明最坏情形分析不能刻画实际样本需求；实际需要分布/算法依赖界或验证实验。
5. **设计/证明题**：陈述无免费午餐定理（二分类均匀目标版），并解释它为什么不与“有限 VC 维假设类可以 PAC 学习”矛盾。  
   *要点*：目标 $f$ 在所有二值函数上均匀随机，测试点未在训练集出现时，$f(x^*)$ 与训练标签独立且公平，因此任何算法输出 $h_S(x^*)$ 的期望错误率为 $1/2$；PAC 限制 $\mathcal H$ 为有限 VC 维类，等价于引入强先验，排除大多数任意函数，故不适用于 NFL 的平均所有函数设定。补救是先验/归纳偏置，代价是先验错配时可能失效。

## 参考资料与覆盖检查

- Mehryar Mohri, Afshin Rostamizadeh & Ameet Talwalkar, *Foundations of Machine Learning*（2nd ed., MIT Press, 2018）：PAC 学习、增长函数、VC 维、Sauer 引理、均匀收敛与 SRM（[mohri-fml](source:mohri-fml)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：容量、过拟合与模型选择的教材章节（[goodfellow-dl](source:goodfellow-dl)）。
- Christopher M. Bishop & Hugh Bishop, *Deep Learning: Foundations and Concepts*（Springer, 2024）：现代概率视角下的泛化与模型评估（[bishop-dl](source:bishop-dl)）。
- Andrew Ng et al., *CS229: Machine Learning*（Stanford, 2024）：PAC/VC 与学习理论的课程讲义（[cs229](source:cs229)）。
- Tanishq Kumar et al., *Grokking as the Transition from Lazy to Rich Training Dynamics*（ICLR 2024）：深度网络容量静态分析的挑战（[grokking-lazy-2024](source:grokking-lazy-2024)）。

**覆盖检查。** 本单元对应知识数据要点：① PAC 可学习性的 $(\varepsilon,\delta)$ 定义与 realizable/agnostic 设定——见“定义”与对照表；② 增长函数、打散与 VC 维的计算例子——见阈值、区间、半空间、有限类与手算示例；③ VC 泛化界、均匀收敛与结构风险最小化——见“VC 泛化界”的三步证明思路与 SRM 推导；④ VC 维给出的样本复杂度上界与下界——见“样本复杂度上界”“样本复杂度下界”与手算数值；⑤ 无免费午餐定理：分布先验不可避免——见 NFL 证明、数值示例与误区 4。边界：本单元只处理分布无关假设类容量与 0-1 二分类；Rademacher 复杂度与算法稳定性见 [Rademacher 复杂度与算法稳定性](unit:fnd.ml.learning.rademacher-stability)，过参数化/双下降见 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization)，PAC-Bayes 与 MDL 见 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)，评估统计见 [模型评估与统计推断](topic:fnd.ml.statistics)。
