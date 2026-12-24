---
uid: fnd.ml.statistics.bootstrap
kind: unit
title: 自助法与重采样估计
description: 从经验分布与 plug-in 原理出发，推导 bootstrap 标准误、偏差修正与 BCa 区间，说明成对/分层/聚类/块重采样的适用条件，并用可复算的小样本例子展示重尾与非光滑统计量的失效边界。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

评估模型时，我们关心的往往不是一个光滑的样本均值，而是中位数、AUC、F1、最大误差、分位数风险、两个模型指标的差值，或者经过复杂流程（交叉验证 + 超参数选择）得到的性能估计。对这些统计量，**解析求标准误与置信区间通常很困难**：AUC 是排序统计量，F1 含阈值与比值，中位数与最大值是非光滑泛函；Delta 方法要求统计量可微、渐近正态，且在指标接近边界或样本较小时失效。

自助法（bootstrap）由 Bradley Efron 在 1979 年系统提出，思想极其朴素：总体分布 $F$ 未知，就用经验分布 $\hat F_n$ 代替它；从 $\hat F_n$ 有放回抽样得到“重采样样本”，在计算机上重复模拟“如果总体就是 $\hat F_n$，估计量会如何波动”。它把难以解析的抽样分布问题转化为可重复的蒙特卡洛计算，因此成为模型评估、置信区间与 A/B 实验中最通用的不确定性工具之一（[Efron 1979](source:efron-1979)）。

本单元要回答的核心问题是：**在什么条件下，用经验分布模拟出来的重采样分布能可信地近似真实抽样分布？对于依赖数据、重尾数据和小样本，它如何失效，应该改用哪种重采样方案？**

学完本单元，你应能：

- 写出经验分布函数、bootstrap 样本与 plug-in 估计量，解释为什么 bootstrap 方差与通常的样本方差估计一致但又不完全相等；
- 推导 bootstrap 标准误与偏差估计，说明偏差修正何时会过矫正；
- 写出百分位、基本、学生化与 BCa 区间的定义，解释 BCa 的偏差修正与加速项分别来自哪里；
- 区分独立同分布 bootstrap、分层 bootstrap、成对 bootstrap、聚类 bootstrap 与块 bootstrap，并为时间序列或相关数据选择合适方案；
- 识别 bootstrap 的失败情形：非光滑统计量、重尾/无限方差、依赖数据、参数模型误设与计算成本，并说明替代方案。

## 先修与直觉

先修是 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 中的累计分布函数与期望方差、[极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation) 中的抽样分布与偏差–方差权衡，以及 [训练/验证/测试划分与交叉验证](unit:fnd.ml.statistics.splits-cv) 中“用有限样本估计泛化风险”的基本框架。若对“统计量本身是随机变量、其分布随样本量变化”还不熟，可先回顾 [大数定律、中心极限定理与集中不等式](unit:fnd.math.probability.concentration)。

**直觉图像：用“样本世界”模拟“真实世界”。** 假设真实的 $X_1,\dots,X_n$ 是从未知总体 $F$ 抽出的。我们无法让总体重来一次，但手里有样本；把这 $n$ 个观测当作一个离散总体，每个点权重 $1/n$，再从中抽 $n$ 次（有放回），得到一组“看起来像原样本”的数据。重复 $B$ 次，每次都重新计算统计量 $\hat\theta^*$，得到一堆 $\hat\theta^*$ 的取值；这堆值的分布，就是对 $\hat\theta$ 抽样分布的蒙特卡洛近似。

这个图像有三个容易忽略的边界：**第一，它假设 $F$ 可以由 $\hat F_n$ 很好地代表**，小样本或离群值占比高时，这个替代误差很大；**第二，它假设观测可交换**，时间序列或分组数据不能独立重抽；**第三，插值/重采样的误差不会自动反映统计量本身的病态**，中位数、最大值、极端分位数等非光滑统计量可能收敛很慢甚至不一致。

<figure class="theory-figure">
<svg viewBox="0 0 680 230" role="img" aria-labelledby="boot-title boot-desc" xmlns="http://www.w3.org/2000/svg">
<title id="boot-title">自助法的重采样流程</title>
<desc id="boot-desc">左侧是原始样本与经验分布，中间通过有放回抽样生成多个 bootstrap 样本，右侧把每个样本的统计量汇总成直方图，用来近似抽样分布。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="18" y="58" width="150" height="70" rx="6" fill="#e8eff4" stroke="#8aa0b3"/>
<text x="34" y="84">原始样本</text>
<text x="34" y="106">x₁, x₂, …, xₙ</text>
<text x="34" y="146">经验分布 F̂ₙ</text>
<path d="M178 93 H236" stroke="#586779" stroke-width="2" marker-end="url(#barrow)"/>
<text x="182" y="82" font-size="12">有放回重采样</text>
<g>
<rect x="252" y="32" width="130" height="34" rx="4" fill="#dce8e5" stroke="#8aa0b3"/>
<text x="268" y="54">样本 *1</text>
<rect x="252" y="78" width="130" height="34" rx="4" fill="#dce8e5" stroke="#8aa0b3"/>
<text x="268" y="100">样本 *2</text>
<text x="294" y="134">⋮</text>
<rect x="252" y="144" width="130" height="34" rx="4" fill="#dce8e5" stroke="#8aa0b3"/>
<text x="264" y="166">样本 *B</text>
</g>
<path d="M396 105 H452" stroke="#586779" stroke-width="2" marker-end="url(#barrow)"/>
<text x="400" y="94" font-size="12">计算 T(·)</text>
<rect x="468" y="52" width="190" height="112" fill="#f7fafc" stroke="#8aa0b3"/>
<path d="M480 152 H646" stroke="#586779"/>
<rect x="492" y="124" width="22" height="28" fill="#057465"/>
<rect x="524" y="96" width="22" height="56" fill="#057465"/>
<rect x="556" y="70" width="22" height="82" fill="#057465"/>
<rect x="588" y="102" width="22" height="50" fill="#057465"/>
<text x="482" y="176" font-size="12">θ̂* 的分布：SE、偏差、分位数</text>
</g>
<defs><marker id="barrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：非参数 bootstrap 的流程。原始样本定义经验分布；每次从经验分布独立抽 $n$ 个点，计算同一个统计量；$B$ 个统计量的经验分布近似原统计量的抽样分布。

</figcaption>
</figure>

## 定义、符号与假设

设 $X_1,\dots,X_n$ 独立同分布，取值于 $\mathcal X$，分布为 $F$，统计量为 $\hat\theta_n=T(X_1,\dots,X_n)$（可以是向量）。其抽样分布记为 $G_n(t;F)=\mathbb P_F(\hat\theta_n\le t)$。

**经验分布函数（empirical CDF）。**

$$
\hat F_n(t)=\frac{W_n(t)}{n},\qquad
W_n(t)=\sum_{i=1}^n\mathbf 1\{X_i\le t\}.
$$

它给每个观测质量 $1/n$。由 Glivenko–Cantelli 定理，$\sup_t|\hat F_n(t)-F(t)|\to0$ 几乎必然；Dvoretzky–Kiefer–Wolfowitz 不等式进一步给出 $\mathbb P(\sup_t|\hat F_n(t)-F(t)|>\varepsilon)\le 2e^{-2n\varepsilon^2}$。这保证了经验分布在分布层面一致逼近 $F$，但并不自动保证由它导出的所有统计量分布也一致逼近。

**Bootstrap 样本与样本计数。** 非参数 bootstrap 从 $\hat F_n$ 独立有放回抽取 $n$ 个值，记为 $X_1^*,\dots,X_n^*$。等价地，令 $N_i=\#\{j:X_j^*=X_i\}$，则

$$
(N_1,\dots,N_n)\sim\operatorname{Multinomial}\!\left(n;\frac1n,\dots,\frac1n\right).
$$

每个观测被抽中的次数满足 $\mathbb E^*[N_i]=1$，$\operatorname{Var}^*[N_i]=1-1/n$，不同 $N_i$ 的协方差为 $-1/n$。一个观测完全不被抽中的概率为

$$
\left(1-\frac1n\right)^n\longrightarrow e^{-1}\approx0.3679,
$$

因此 bootstrap 样本平均包含约 $1-e^{-1}\approx0.632$ 比例的**不同**原始观测；约 $36.8\%$ 的原始观测不会出现。这个事实有助于理解：bootstrap 样本不是原始样本的简单复制，而是对原样本的“有放回扰动”。

**Bootstrap 统计量、标准误与偏差。** 记 $\hat\theta^{*(b)}=T(X_1^{*(b)},\dots,X_n^{*(b)})$，$b=1,\dots,B$，其中每个 bootstrap 样本独立地从 $\hat F_n$ 抽取。条件于原始样本，定义

$$
\overline{\theta^*}=\frac1B\sum_{b=1}^B\hat\theta^{*(b)},\qquad
\widehat{SE}_{\text{boot}}
=\sqrt{\frac{1}{B-1}\sum_{b=1}^B\big(\hat\theta^{*(b)}-\overline{\theta^*}\big)^2},
$$

以及 bootstrap 偏差估计与偏差修正估计量

$$
\widehat{\operatorname{Bias}}_{\text{boot}}=\overline{\theta^*}-\hat\theta,
\qquad
\hat\theta_{\text{bc}}
=\hat\theta-\widehat{\operatorname{Bias}}_{\text{boot}}
=2\hat\theta-\overline{\theta^*}.
$$

注意：$\widehat{\operatorname{Bias}}_{\text{boot}}$ 估计的是 $\mathbb E_{\hat F_n}[\hat\theta^*]-\hat\theta$，也就是“在经验分布上，估计量的期望与当前估计之差”。它并不自动等于真实偏差 $\mathbb E_F[\hat\theta]-\theta(F)$；两者相差一个由 $F$ 与 $\hat F_n$ 差异导致的项。偏差修正可以利用 bootstrap 重采样再做一次，但非线性统计量上可能过矫正。

**Bootstrap 置信区间。** 给定置信水平 $1-\alpha$，记 $\hat\theta^*_{(\alpha)}$ 为 $B$ 个 bootstrap 统计量的 $\alpha$ 分位数（采用适当的顺序统计量插值）。常见四类区间：

- 百分位区间（percentile）：$\big[\hat\theta^*_{(\alpha/2)},\hat\theta^*_{(1-\alpha/2)}\big]$；
- 基本/枢轴区间（basic/pivotal）：$\big[2\hat\theta-\hat\theta^*_{(1-\alpha/2)},\,2\hat\theta-\hat\theta^*_{(\alpha/2)}\big]$；
- 学生化区间（bootstrap-t）：对每个重采样计算 $\hat\theta^{*(b)}$ 及其标准误 $\widehat{SE}^{*(b)}$，取 $T^{*(b)}=(\hat\theta^{*(b)}-\hat\theta)/\widehat{SE}^{*(b)}$ 的分位数；
- BCa 区间（bias-corrected and accelerated）：同时修正中位数偏差与尺度/偏度，下面给出定义。

**BCa 的两个修正量与端点。** 记 $\Phi$ 为标准正态 CDF，$\Phi^{-1}$ 为其分位数函数，$z_\alpha=\Phi^{-1}(\alpha)$。定义偏差修正量

$$
z_0=\Phi^{-1}\!\left(\frac{1}{B}\sum_{b=1}^B
\mathbf 1\big\{\hat\theta^{*(b)}<\hat\theta\big\}\right),
$$

以及由留一法（jackknife）估计的加速量

$$
a=\frac{\sum_{i=1}^n\big(\bar\theta_{(\cdot)}-\hat\theta_{(i)}\big)^3}
{6\left\{\sum_{i=1}^n\big(\bar\theta_{(\cdot)}-\hat\theta_{(i)}\big)^2\right\}^{3/2}},
\qquad
\hat\theta_{(i)}=T(X_1,\dots,X_{i-1},X_{i+1},\dots,X_n),
$$

其中 $\bar\theta_{(\cdot)}=\frac1n\sum_{i=1}^n\hat\theta_{(i)}$。则 BCa 区间的两个分位点比例为

$$
\alpha_1=\Phi\!\left(
z_0+\frac{z_0+z_{\alpha/2}}{1-a(z_0+z_{\alpha/2})}
\right),\qquad
\alpha_2=\Phi\!\left(
z_0+\frac{z_0+z_{1-\alpha/2}}{1-a(z_0+z_{1-\alpha/2})}
\right),
$$

BCa 区间为 $\big[\hat\theta^*_{(\alpha_1)},\hat\theta^*_{(\alpha_2)}\big]$。当 $z_0=0,a=0$ 时，它退化为百分位区间；当 $z_0\ne0,a=0$ 时，分位点在正态刻度上整体平移 $2z_0$；加速量 $a$ 则使区间在偏斜方向上不对称。

**假设清单。** 非参数 bootstrap 的基本一致性通常需要：① 样本 i.i.d.（或满足相应重采样方案的依赖结构）；② 统计量 $T$ 是分布 $F$ 的合适泛函，在 $F$ 处满足正则性（例如 Hadamard 可微，或在 Donsker 类上连续）；③ 相关矩存在（均值需有限二阶矩，方差估计需有限四阶矩）；④ 对依赖数据，重采样单位与依赖单位匹配。违反这些条件时，需要 $m$-out-of-$n$ 子抽样、块 bootstrap、子群/聚类重采样或回到参数模型。

## 推导：经验分布、偏差与 BCa 区间

### 1. 为什么 bootstrap 对样本均值给出正确标准误

先看最简单的情形：$X_i$ i.i.d.，$\mu=\mathbb E X$，$\hat\theta=\bar X$。条件于原始样本，$X^*$ 服从 $\hat F_n$，因此

$$
\mathbb E^*[X^*]=\frac1n\sum_{i=1}^n X_i=\bar X,
\qquad
\operatorname{Var}^*(X^*)
=\mathbb E^*[(X^*)^2]-(\mathbb E^*[X^*])^2
=\frac1n\sum_{i=1}^n X_i^2-\bar X^2
=\frac1n\sum_{i=1}^n(X_i-\bar X)^2
\equiv\hat\sigma_n^2.
$$

独立同分布地从 $\hat F_n$ 抽 $n$ 个，故

$$
\operatorname{Var}^*(\bar X^*)=\frac{\operatorname{Var}^*(X^*)}{n}
=\frac{\hat\sigma_n^2}{n}.
$$

于是 bootstrap 标准误为 $\widehat{SE}_{\text{boot}}=\hat\sigma_n/\sqrt n$；而常规无偏样本标准差是 $s=\sqrt{\frac{1}{n-1}\sum(X_i-\bar X)^2}=\sqrt{\frac{n}{n-1}}\hat\sigma_n$，两者相差因子 $\sqrt{(n-1)/n}$。$n$ 大时几乎相同；$n$ 小时 bootstrap 用有偏方差估计，会略微低估标准误。这个推导也说明：bootstrap 不是“无中生有地增加信息”，它只是把样本内变异重排成抽样变异；当 $\hat F_n$ 与 $F$ 接近、且统计量光滑时，由 Delta 方法或经验过程理论可以证明重采样分布与真实抽样分布同阶接近。

更一般地，对光滑泛函，设 $\hat\theta_n$ 的渐近线性表示为

$$
\sqrt n(\hat\theta_n-\theta(F))
=\frac{1}{\sqrt n}\sum_{i=1}^n \psi_F(X_i)+o_p(1),
\qquad \mathbb E_F[\psi_F(X)]=0,
$$

其中 $\psi_F$ 为影响函数（influence function）。用 $\hat F_n$ 代替 $F$ 得到插件影响函数 $\psi_{\hat F_n}$。记 $N_i$ 为第 $i$ 个原始观测在 bootstrap 样本中出现的次数，则 $(N_1,\dots,N_n)$ 服从多元多项分布，$\mathbb E^*[N_i-1]=0$、$\operatorname{Var}^*(N_i)=1-1/n$、$\operatorname{Cov}^*(N_i,N_j)=-1/n$（$i\ne j$）。条件于原始样本，一阶展开给出

$$
\sqrt n(\hat\theta_n^*-\hat\theta_n)
=\frac{1}{\sqrt n}\sum_{i=1}^n (N_i-1)\,\psi_{\hat F_n}(X_i)+o_{p^*}(1),
$$

其中 $o_{p^*}$ 表示在给定样本下依概率收敛。由于 $\sum_i\psi_{\hat F_n}(X_i)\approx0$，上式的条件方差约为 $\frac1n\sum_i\psi_{\hat F_n}(X_i)^2$，与真实渐近方差 $\operatorname{Var}_F(\psi_F(X))$ 在 $\hat F_n\to F$ 时一致；条件分布与 $\sqrt n(\hat\theta_n-\theta(F))$ 有相同的正态极限。这一步的严格表述需要 $F$ 的 Donsker 性质与泛函的 Hadamard 可微性；对中位数、分位数、AUC 等，需要单独验证（中位数在密度为正处是渐近可处理的；最大值不满足）。

### 2. 偏差、偏度与 BCa 的动机

点估计 $\hat\theta$ 的偏差为 $b(F)=\mathbb E_F[\hat\theta]-\theta(F)$。当 $\hat F_n$ 代替 $F$ 时，计算得到的“bootstrap 偏差”为 $b(\hat F_n)=\mathbb E_{\hat F_n}[\hat\theta^*]-\hat\theta$。若 $b(\cdot)$ 作为泛函是光滑的，且 $n$ 较大，则 $b(\hat F_n)$ 是 $b(F)$ 的相合估计；于是 $\hat\theta-b(\hat F_n)=2\hat\theta-\overline{\theta^*}$ 是二阶偏差修正。但要注意两点：第一，$\overline{\theta^*}$ 本身只是蒙特卡洛均值，$B$ 有限时会带来 $O(B^{-1/2})$ 的蒙特卡洛误差；第二，在非光滑统计量附近，$b(\hat F_n)$ 与 $b(F)$ 未必接近，修正可能把估计推向更差的方向。

BCa 的构造从“把统计量变换到近似正态刻度”出发。设存在单调变换 $\phi$ 使

$$
\phi(\hat\theta)-\phi(\theta)
\sim \mathcal N\big(-z_0\sigma_\phi,\ \sigma_\phi^2\big)
$$

并且变换的局部尺度随 $\theta$ 变化，用加速常数 $a$ 控制；推导（Efron 的 BCa 方法）得到分位点 $\alpha_1,\alpha_2$ 的公式如上。$z_0$ 修正“bootstrap 分布的中位数离 $\hat\theta$ 多远”（偏倚方向），$a$ 修正“估计量的标准误随 $\theta$ 变化多快”（偏度/非线性）。在正则条件下，BCa 与 bootstrap-t 的覆盖率误差可达 $\mathcal O(n^{-1})$，而百分位与基本区间通常为 $\mathcal O(n^{-1/2})$；但这一阶数结论依赖统计量光滑与变换存在，对中位数、最大值、离散指标并不自动成立。BCa 对单调重参数化保持等变（变换-尊重），但需要额外 $n$ 次留一法重拟合来估计 $a$，计算成本不可忽略。

### 3. 依赖数据为什么破坏 i.i.d. bootstrap

设平稳 AR(1) 序列 $X_t=\rho X_{t-1}+\varepsilon_t$，其中 $\varepsilon_t$ 独立同分布、均值零、方差 $\sigma_\varepsilon^2$，$|\rho|<1$。则 $\operatorname{Var}(X_t)=\sigma_\varepsilon^2/(1-\rho^2)$，样本均值的渐近方差为

$$
\operatorname{Var}(\bar X)\approx
\frac{1}{n}\left(\gamma_0+2\sum_{k=1}^{\infty}\gamma_k\right)
=\frac{1}{n}\frac{\sigma_\varepsilon^2}{(1-\rho)^2},
$$

这里 $\gamma_k=\operatorname{Cov}(X_t,X_{t+k})=\rho^k\sigma_\varepsilon^2/(1-\rho^2)$。若错误地使用 i.i.d. bootstrap，它用样本方差 $\gamma_0=\sigma_\varepsilon^2/(1-\rho^2)$ 作为每步方差，得到 $n^{-1}\gamma_0$；两者之比为

$$
\frac{\text{真实长程方差}}{\gamma_0}
=\frac{1+\rho}{1-\rho}.
$$

当 $\rho=0.5$ 时，真实方差是 i.i.d. bootstrap 所估计的 $3$ 倍，标准误被低估约 $\sqrt3\approx1.73$ 倍；当 $\rho=0.8$ 时比值是 $9$，标准误低估 $3$ 倍。i.i.d. 重采样把序列打乱，破坏了自相关，导致置信区间过窄、显著性虚高。解决办法是让重采样单位与依赖单位一致：成对 bootstrap 保留同一测试项上的两个模型预测；聚类 bootstrap 以整组（文档、用户、题目）为单位；时间序列用移动块/圆块/平稳 bootstrap；若有明显非平稳趋势，需要先建模趋势或使用专门的块长选择。

### 4. 非光滑统计量的反例：中位数与最大值

中位数在总体密度为正处是渐近线性（影响函数为 $\frac{1}{2f(m)}[ \mathbf 1\{x\le m\}-\frac12]$），因此大样本下 bootstrap 可用；但小样本、离散或离群值时，bootstrap 分布可能由少数取值主导。更严重的是最大值：样本最大值 $\hat\theta=X_{(n)}$ 的 bootstrap 版本 $\hat\theta^*=X^*_{(n)}$ 必然满足 $\hat\theta^*\le\hat\theta$，且

$$
\mathbb P^*(\hat\theta^*=\hat\theta)
=1-\left(1-\frac1n\right)^n
\longrightarrow 1-e^{-1}\approx0.632.
$$

也就是说，约 $36.8\%$ 的 bootstrap 样本的最大值严格小于观测最大值；bootstrap 无法生成超过观测最大值的新极端值，因而对总体最大值/上尾分位数的不确定性系统性低估。若真实分布是均匀分布 $U(0,\theta)$，真实参数在样本最大值之上仍有可能取更大值，但 percentile/BCa 区间上界不可能超过 $\hat\theta$，覆盖概率无法达到名义水平；这种情况下应使用参数 bootstrap（利用均匀分布结构）或极值理论，而非硬套非参数 bootstrap。

## 算法、机制与复杂度

### 标准非参数 bootstrap 与 BCa

```text
输入: 原始样本 X[1..n], 统计量函数 T, 重复次数 B, 置信水平 1-α, 随机种子
输出: 估计值 θ̂, bootstrap SE, 偏差估计, 置信区间

1. θ̂ ← T(X)
2. for b = 1..B:
3.     indices ← 从 {1,...,n} 有放回均匀抽 n 个整数
4.     X* ← X[indices]
5.     θ*[b] ← T(X*)
6. SE_boot ← sd(θ*[1..B])
7. bias_boot ← mean(θ*) - θ̂
8. 百分位区间 ← [quantile(θ*, α/2), quantile(θ*, 1-α/2)]
9. 如做 BCa:
10.    z0 ← Φ⁻¹( mean(θ* < θ̂) )
11.    for i = 1..n: θ_(i) ← T(X 去掉第 i 个样本)   // 需要 n 次拟合
12.    a ← 由 θ_(i) 的三阶/二阶中心矩计算
13.    计算 α1, α2; 返回 [quantile(θ*, α1), quantile(θ*, α2)]
```

若 $T$ 是一次排序或简单统计量，单次重采样成本为 $\mathcal O(n)$（排序时为 $\mathcal O(n\log n)$），总成本 $\mathcal O(B\,n\log n)$（以排序统计量为上限）。若 $T$ 是在 n 个样本上训练模型再评估，则单次成本是训练/预测成本 $C_{\text{fit}}(n)$，总成本 $\mathcal O(B\,C_{\text{fit}}(n))$；此时 bootstrap 往往要在已有预测序列上做，而不是真的重训模型（见“何时重训、何时只重抽”）。BCa 额外需要 $n$ 次留一法重拟合，若每次重训很贵，可用近似刀切法或只做百分位/Studentized 区间。Studentized bootstrap 若在每个重采样内再估计 SE，可能带来 $O(B^2)$ 或内嵌重采样成本，适合 $T$ 便宜、需要二阶精度的场景。

**蒙特卡洛误差与 $B$ 的选择。** $B$ 控制的是“用有限次模拟近似 bootstrap 分布”的误差，而不是 bootstrap 近似真实抽样分布的误差。$B=1000$ 足以稳定估计标准误与 95% 百分位端点（端点顺序统计量在第 25 与 975 位附近）；BCa 的尾部可能更极端，建议 $B=2000\text{–}10000$，或用 $B$ 递增检查端点稳定性。固定随机种子、报告 $B$ 与重采样单位是复现性的基本要求。计算上可按样本/折/组并行；只需保存统计量序列（内存 $\mathcal O(B)$）或流式估计矩。

### 常见重采样方案

```text
成对 bootstrap(比较模型 A、B, 同一测试集):
for b = 1..B:
    I* ← 从测试索引 {1..m} 有放回抽 m 个
    θ_A* ← metric_A(I*); θ_B* ← metric_B(I*)
    Δ*[b] ← θ_A* - θ_B*
return Δ̂ = metric_A - metric_B, CI from quantiles of Δ*

聚类 bootstrap(每个 cluster 含多个样本):
for b = 1..B:
    有放回抽 G 个 cluster (cluster 数 G)
    合并被抽中 cluster 的全部样本 I*
    计算 T(I*)

块 bootstrap(时间序列, 块长 ℓ):
for b = 1..B:
    将序列切成 n-ℓ+1 个长度为 ℓ 的重叠块
    有放回抽 ⌈n/ℓ⌉ 个块, 拼接后截取前 n 个观测
    计算 T(*)
```

- **成对 bootstrap（paired bootstrap）**：对同一测试样本上的两个模型/两个指标做联合重采样，保留同一样本上的相关性。比较模型差值时，它对差值分布建模，通常比分别给两个指标做区间再比较更有功效；对比同一测试集上的 AUC 差异是典型用法。
- **分层 bootstrap（stratified bootstrap）**：在每个类别内分别有放回抽 $n_c$ 个，使重采样保持类别计数（或按设计比例）。适合类别极不平衡时的 PR-AUC/F1、稀有子群指标；若某类样本数很少（如 3 个），类内 bootstrap 分布离散，区间仍不可靠。
- **聚类 bootstrap（cluster bootstrap）**：重采样单位是 cluster（患者、文档、用户、题目）。LLM 评估中同一题目多次采样、同一段落多个问答对属于同一 cluster；若在样本级重采样，会把相关回答当独立，低估方差。两级/多级 bootstrap 可先重抽 cluster，再在 cluster 内重抽样本，代价更高但能反映层级方差。
- **块 bootstrap（block bootstrap）**：移动块（moving block）从所有长度为 $\ell$ 的连续块中有放回抽；圆块（circular block）把序列首尾相接避免边缘效应；平稳 bootstrap 用几何分布随机块长。块长 $\ell$ 要在“保留依赖”和“足够多独立块”之间权衡：$\ell$ 太小低估长期依赖，$\ell$ 太大导致块数少、方差大。经验上 $\ell$ 随 $n$ 增大（如 $n^{1/3}$ 量级），但最优块长依赖自相关结构与目标统计量，最好做敏感性分析。
- **$m$-out-of-$n$ 子抽样**：抽 $m=o(n)$ 且 $m\to\infty$ 的样本（可无放回），用于重尾、非光滑或 bootstrap 不一致的统计量；归一化因子用 $(n/m)^\alpha$ 或已知收敛率。它的理论性质与计算成本需要具体问题具体分析。
- **参数/半参数 bootstrap**：先拟合参数模型 $\hat F_\theta$，再从 $\hat F_\theta$ 生成 $n$ 个样本重算统计量。若模型正确且样本小，它可能比非参数 bootstrap 更精确；若模型误设，区间会集中到错误目标，产生系统偏差。模型评估中若使用“拟合模型生成数据再拟合”的流程，参数 bootstrap 也只能反映该拟合模型下的不确定性，不能替代模型诊断。

## 手算示例：均值、中位数与 BCa 分位数

### 示例 1：均值的 bootstrap 标准误

取样本 $x=(1,2,3,4,5)$，$n=5$，$\bar x=3$。离差平方和为

$$
(1-3)^2+(2-3)^2+(3-3)^2+(4-3)^2+(5-3)^2
=4+1+0+1+4=10.
$$

因此 $\hat\sigma_n^2=10/5=2$，$\operatorname{Var}^*(\bar X^*)=\hat\sigma_n^2/n=2/5=0.4$，$\widehat{SE}_{\text{boot}}=\sqrt{0.4}\approx0.6325$。而常规无偏标准差 $s=\sqrt{10/(5-1)}=\sqrt{2.5}\approx1.5811$，$s/\sqrt5\approx0.7071$。两者相差 $\sqrt{4/5}\approx0.894$ 倍；样例说明了 bootstrap 用 $1/n$ 方差定义导致的小样本轻微低估，也说明精确解析计算与 bootstrap 结果在光滑统计量上一致。

### 示例 2：中位数的精确 bootstrap 分布（n=3）

取 $x=(1,2,100)$，样本中位数 $\hat\theta=2$。每次从这 3 个值中有放回抽 3 个，共有 $3^3=27$ 个等概率有序样本。中位数（第二个顺序统计量）的取值计数：

- 中位数为 $1$：至少抽到两个 $1$。概率计数为 $\binom32 1^2\cdot 2+\binom33 1^3=6+1=7$，即 $7/27\approx0.259$；
- 中位数为 $100$：同理 $7/27\approx0.259$；
- 中位数为 $2$：其余 $27-7-7=13$，即 $13/27\approx0.481$。

于是 bootstrap 均值为

$$
\overline{\theta^*}=\frac{7\cdot1+13\cdot2+7\cdot100}{27}
=\frac{7+26+700}{27}=\frac{733}{27}\approx27.15.
$$

bootstrap 偏差估计为 $\overline{\theta^*}-\hat\theta\approx25.15$，偏差修正估计 $2\cdot2-27.15=-23.15$，完全离谱。原因不是算错，而是该样本只有 3 个点、分布离散且含极端值：总体中位数在这三个只取值 $\{1,2,100\}$ 的离散分布上其实就是 $2$（对称），观测中位数没有明显向上偏差；但 bootstrap 有 $7/27$ 的概率把中位数拉到 $100$，产生巨大方差并“假装”出严重偏差。95% 百分位区间约为 $[1,100]$（因为 $2.5\%$ 分位落在 $1$，$97.5\%$ 分位落在 $100$）；基本区间则是

$$
[\,2\cdot2-100,\ 2\cdot2-1\,]=[-96,3],
$$

直观上荒诞。此例同时展示了：非光滑统计量在小样本下 bootstrap 分布离散且偏斜；百分位区间覆盖较宽但可能保守，基本区间会被错误枢轴化；偏差修正对非光滑统计量可能灾难性放大噪声。

### 示例 3：BCa 分位点的机械计算

设某 bootstrap 实验得到 $z_0=0.10$、加速量 $a=0.05$，置信水平 $0.95$，$z_{0.025}=-1.96$，$z_{0.975}=1.96$。则下端点比例

$$
\alpha_1=\Phi\!\left(0.10+\frac{0.10-1.96}{1-0.05(0.10-1.96)}\right)
=\Phi\!\left(0.10+\frac{-1.86}{1.093}\right)
=\Phi(-1.602)\approx0.0546,
$$

上端点比例

$$
\alpha_2=\Phi\!\left(0.10+\frac{0.10+1.96}{1-0.05(2.06)}\right)
=\Phi\!\left(0.10+\frac{2.06}{0.897}\right)
=\Phi(2.397)\approx0.9917.
$$

因此 BCa 取 bootstrap 分布的约 $5.5\%$ 与 $99.2\%$ 分位数，而不是对称的 $2.5\%$ 与 $97.5\%$。若 $a$ 增大或 $z_0$ 偏离 0，端点偏移会更明显；若必要分位点超出 $[\min\theta^*,\max\theta^*]$，说明 bootstrap 分布支撑不足，应报告问题而不是强行截断。

## 变体、对比与权衡

| 区间/方法 | 端点定义/思想 | 变换等变 | 渐近精度（正则条件） | 主要代价与失败点 |
| --- | --- | --- | --- | --- |
| 百分位区间 | bootstrap 统计量的 $\alpha/2,1-\alpha/2$ 分位 | 是（单调变换） | 一阶 $\mathcal O(n^{-1/2})$ | 偏差/偏度大时覆盖不准；非光滑/离散时差 |
| 基本（枢轴）区间 | $2\hat\theta-\hat\theta^*_{(1-\alpha/2)}$ 等 | 一般否 | 一阶 | 依赖枢轴近似；对偏斜统计量与有界统计量可给出越界值 |
| 学生化 / bootstrap-t | 对 $(\hat\theta^*-\hat\theta)/\widehat{SE}^*$ 取分位 | 近似 | 二阶 $\mathcal O(n^{-1})$ | 需要每个重采样内的 SE，计算重；小样本 SE* 不稳 |
| BCa | 用 $z_0$ 与 $a$ 修正分位点 | 是 | 二阶 $\mathcal O(n^{-1})$ | 需 $n$ 次刀切重拟合；非光滑/重尾/离散时不保证；$B$ 需足够大 |
| 偏差修正（bias-corrected） | 仅 $z_0$ 修正（$a=0$） | 是 | 二阶（更弱条件） | 只修中位数偏差，不修尺度/偏度 |
| 参数 bootstrap | 从拟合参数模型生成样本 | 视模型 | 模型正确时可很好 | 模型误设导致偏差；参数边界时正则性失效 |
| 子抽样 / $m$-out-of-$n$ | 抽更小样本并缩放 | 视方案 | 非正则/重尾可用 | 需要选 $m$ 与缩放率；计算与理论细节多 |

| 重采样方案 | 重采样单位 | 保留的结构 | 适用场景 | 失效示例 |
| --- | --- | --- | --- | --- |
| i.i.d. bootstrap | 单个样本 | 仅边际分布 | 独立同分布、统计量光滑 | 时间序列/分组/同一题目重复采样 |
| 分层 bootstrap | 类别内样本 | 类别计数 | 类别不平衡、PR-AUC/F1、子群 | 类别样本极少、类内分布离散 |
| 成对 bootstrap | 测试样本（联合两模型） | 样本级配对/相关性 | 同测试集比较两个模型或指标 | 不同测试集、测试项不独立 |
| 聚类 bootstrap | 整组（患者/文档/题目） | 组内相关 | 多层级数据、LLM 评估中一题多答 | 组数太少、组大小差异极大未做层级调整 |
| 块 bootstrap | 连续块 | 局部时间依赖 | 平稳时间序列、文本/语音流 | 强非平稳、块长选择不当 |
| $m$-out-of-$n$ | 更小样本 | 局部邻域 | 重尾、极值、非光滑统计量 | 缩放指数未知、$m$ 选择主观 |

**为什么在模型评估里常做“成对/bootstrap on predictions”而不重训模型？** 如果目标是评估“已训练好的模型在从同一总体新抽测试集上的指标波动”，测试样本是主要随机性来源，重抽样测试预测即可；但若目标是评估“训练过程（数据抽样 + 优化随机性）导致的结果波动”，仅重抽测试集不够，需要重抽训练集/种子/折，并把模型重训纳入 bootstrap；后者成本高，且不同随机性来源的层级结构要明确。否则会出现“置信区间只覆盖测试噪声，不覆盖训练噪声”的误读。

## 成立条件、反例、误区与局限

1. **“bootstrap 能从小样本中变出更多信息。”** 不能。bootstrap 只把经验分布当作总体；当 $n=3$ 时，经验分布只有 3 个支撑点，无法反映真实总体中未观察到的值。示例 2 的中位数分布、最大值无法超过样本最大值都说明：小样本下重采样分布可能高度离散、偏倚甚至完全错误；此时应报告原始不确定性、使用参数假设（需验证）或收集更多数据。
2. **“bootstrap 标准误和解析标准误总是一样的。”** 对样本均值，二者只差 $\sqrt{(n-1)/n}$；对比例 $\hat p$，bootstrap 方差为 $\hat p(1-\hat p)/n$，与二项分布方差一致；但对中位数、AUC、F1、比率估计，bootstrap 给出的是非线性统计量的近似，可能依赖重采样次数与平滑方式。不要用 bootstrap 结果去“验证”一个错误解析公式；应检查统计量是否光滑、是否正则。
3. **“偏差修正一定让估计更准。”** 不一定。$\hat\theta_{\text{bc}}=2\hat\theta-\overline{\theta^*}$ 在示例 2 中把中位数从 2 修正成 $-23.15$；当 bootstrap 偏差估计主要由少数极端重采样造成时，修正会放大方差。偏差修正适用于偏差随 $n$ 平滑衰减、统计量正则的情形；对离散/非光滑/边界统计量，需谨慎并使用有理论依据的替代方案（如偏差校正的百分位法、$m$-out-of-$n$）。
4. **“BCa 是万能升级版，永远比百分位好。”** BCa 的二阶精度结论依赖统计量光滑、$z_0$ 与 $a$ 可稳定估计、$B$ 足够大；对中位数小样本、最大值、AUC 在类别极少时、离散计数指标，$a$ 的刀切估计可能不稳定，区间覆盖可能反而不如百分位区间。BCa 还需 $n$ 次额外重拟合；在昂贵模型上通常不可行，实践中可报告百分位/成对 bootstrap 并明确方法。
5. **“重采样数据几乎没有依赖，按样本抽就行。”** 反例：同一患者多次测量、同一文档多段、同一题目多采样、时间序列相邻点。i.i.d. bootstrap 会低估方差；AR(1) 中 $\rho=0.5$ 时真实方差是 i.i.d. 估计的 3 倍。应先确定独立单位（患者/文档/题目/时间块），再在该层级重采样；若同时有多个层级，使用分层/多级 bootstrap 并报告层级结构。
6. **“bootstrap 可以做任何假设检验，直接看置信区间是否包含 0。”** 用 bootstrap 分布反推检验并非处处有效：若要在原假设下重采样，需先构造满足原假设的经验分布（例如中心化、置换标签、参数约束），而不是从无约束的 $\hat F_n$ 直接抽。比较两个模型时，成对 bootstrap 差值区间或置换检验通常比分别做区间稳健；但必须保留配对结构，并注意多重比较（见 [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple)）。
7. **“块 bootstrap 解决一切时间序列问题。”** 块 bootstrap 假设序列近似平稳或局部平稳，块长需要选择；强趋势、单位根、结构突变或长记忆序列会破坏其一致性。对非平稳序列应先做差分/去趋势/变点分析，或使用专门方法；对极值分位数应使用极值理论而非普通块 bootstrap。
8. **“bootstrap 的 $B$ 越大结果越可信。”** 增大 $B$ 只降低蒙特卡洛误差，不会修正 bootstrap 近似的偏差；若统计量非正则、样本太小或数据有依赖，$B=10^6$ 也只是更精确地算出一个错误答案。应先检查重采样单位、统计量正则性和样本结构，再选择 $B$ 与区间类型。
9. **“bootstrap 是贝叶斯后验。”** 经典非参数 bootstrap 是频率派工具：它近似的是统计量的抽样分布，而不是参数的后验分布。贝叶斯 bootstrap 给样本分配 Dirichlet 权重（相当于对离散分布加先验），给出的是后验式重采样；两者在无信息极限下有时数值相近，但解释不同。贝叶斯建模与后验推断见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。

## 前沿与开放问题

- **LLM 评估中的聚类与配对误差棒。** [Miller 2024](source:errorbars-2024)（arXiv 预印本）将语言模型评测视为从题目超总体抽样，指出同一题目多次采样、同一模板多题、同源上下文会形成聚类；他建议用分层/聚类重采样与配对设计得到误差棒，并讨论了不同评测设计的方差缩减与样本量规划。该框架为 bootstrap 在 LLM 评估中的正确使用提供了方向，但其具体方差公式与建议仍需在不同模型、任务与采样预算下独立复核；特别是“题目独立”假设在动态/自适应基准中很难成立。
- **不确定性度量与校准的统一比较。** [Gillis & Trappenberg 2026](source:uncertainty-uq-2026)（arXiv 预印本综述）比较深度模型的不确定性量化方法与度量，强调评测指标（含校准、区间覆盖、选择性风险）在不同数据与模型规模下缺乏统一口径。开放问题包括：bootstrap 区间在分布内与分布外评估中的覆盖差异、重尾/多模态输出下区间构造、以及如何比较不同重采样层级（样本、题目、会话、模型种子）对总不确定性的贡献。
- **自适应与在线评估。** 当评估数据流式到达、测试集会随模型迭代更新、或研究者根据中间结果决定继续采样时，固定 $B$ 的离线 bootstrap 区间不再有名义覆盖。将 bootstrap 与序贯检验、随时有效的置信序列、自适应重采样结合，是当前统计方法与大模型评测交叉的活跃方向；相关工作也需与 [评估理论、指标与基准设计](topic:ev.eval.theory) 和 [统计显著性与不确定性](topic:ev.eval.stats) 的协议设计结合。
- **非正则统计量与计算预算。** 许多常用指标（F1 在阈值边界、最大误差、极值分位数、大模型对齐中的胜率）是非光滑或离散的；$m$-out-of-$n$、子抽样、平滑化与半参数 bootstrap 在小样本和重尾下的表现仍缺少统一指导。与此同时，为每个重采样重新训练大模型在计算上不可行，需要发展基于预测缓存、近似影响函数或局部重训练的“模型级 bootstrap”，并明确其忽略的随机性来源。

## 自测与面试追问

以下为自测题，不是企业真题；请先手算再核对。

1. **概念题**：非参数 bootstrap 与参数 bootstrap 的区别是什么？各自依赖什么假设？  
   *要点*：非参数 bootstrap 从经验分布 $\hat F_n$ 重采样，不假设分布族，但依赖样本独立、统计量正则、经验分布能代表总体；参数 bootstrap 先拟合参数模型再从 $\hat F_\theta$ 生成数据，模型正确时小样本更有效，模型误设时会把错误模型的偏差当作不确定性。两者都不是“增加信息”，只是估计抽样分布的不同方式。
2. **推导/计算题**：样本 $x=(1,2,3,4,5)$，求均值的 bootstrap 标准误与常规无偏标准误，并解释差异来源。  
   *要点*：$\hat\sigma_n^2=2$，bootstrap 方差 $=2/5=0.4$，$SE\approx0.6325$；$s=\sqrt{2.5}\approx1.5811$，$s/\sqrt5\approx0.7071$。差异来自 bootstrap 的经验分布方差用 $1/n$ 而非 $1/(n-1)$，小样本时 bootstrap 略低估。
3. **反例题**：对 $x=(1,2,100)$ 做中位数 bootstrap，写出 27 个重采样的中位数分布、bootstrap 偏差估计与 95% 百分位/基本区间，并解释为什么偏差修正会失败。  
   *要点*：$P(\text{中位数}=1)=P(=100)=7/27$，$P(=2)=13/27$；均值 $733/27\approx27.15$；偏差估计 $+25.15$；百分位区间 $[1,100]$；基本区间 $[-96,3]$；偏差修正 $-23.15$。原因是样本仅 3 点且离散含极端值，bootstrap 分布非光滑、离散、偏斜；偏差泛函不光滑，修正会放大噪声。
4. **设计题**：你有 500 道题，每道题让模型采样 5 次，用 LLM judge 打分，比较两个模型；如何使用 bootstrap 得到差值的 95% 置信区间？  
   *要点*：重采样单位应是题目而不是 2500 个回答；对题目有放回抽 500 个，每次取该题全部 5 个回答及两模型配对结果，重新计算两模型平均分差值；重复 $B\ge2000$；报告百分位或 BCa（若按题目聚类，BCa 的刀切需按题目留一）。若同一题的两个模型使用相同随机种子/共享上下文，保留配对；若 judge 本身有随机性，应把 judge 重复也纳入层级或在评分平均后估计其方差；同时报告题目数、每题采样数与聚类层级。
5. **面试追问**：有人说“我们已经做了 10 折交叉验证，折间标准误很小，所以两个模型差异显著”。你怎么回应？  
   *要点*：折间并非独立：训练集高度重叠，朴素折间方差低估；应使用 Nadeau–Bengio 修正（$1/k+n_{\text{test}}/n_{\text{train}}$）或在数据集/题目层面做配对重采样/置换；同时检查是否存在重复样本、分组泄漏、同一测试集反复使用、多种子相关性；报告效应量与置信区间，而不只看标准误和 p 值（见 [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple)）。

## 参考资料与覆盖检查

- Bradley Efron, *Bootstrap Methods: Another Look at the Jackknife*（The Annals of Statistics, 1979）：bootstrap 原始论文，提出用经验分布重采样估计标准误、偏差与置信区间（[Efron 1979](source:efron-1979)）。
- Trevor Hastie, Robert Tibshirani, Jerome Friedman, *The Elements of Statistical Learning*（2nd ed., 2009）：模型评估、重采样方法与置信区间章节（[ESL](source:esl)）。
- NIST/SEMATECH, *e-Handbook of Statistical Methods*（2012）：自助法、偏差校正与重采样方法的参考手册（[NIST e-Handbook](source:nist-handbook)）。
- Evan Miller, *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations*（2024, arXiv 预印本）：LLM 评估的聚类、配对与误差棒（[Miller 2024](source:errorbars-2024)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026, arXiv 预印本综述）：不确定性度量与方法比较（[Gillis & Trappenberg 2026](source:uncertainty-uq-2026)）。

**覆盖检查。** 本单元对应知识数据的四条要点：① 经验分布函数与有放回重采样——见定义、图 1 与推导 1；② bootstrap 标准误、偏差修正与 BCa 区间——见定义、推导 2、示例 1 与 3、区间对比表；③ 成对/分层 bootstrap 与时间序列块采样——见算法与重采样方案对比表、AR(1) 推导；④ 失败情形：重尾、参数依赖与计算成本——见非光滑反例、成立条件/反例/误区第 1–8 条、复杂度讨论。与相邻单元的边界：本单元负责重采样分布、区间与偏差估计的机制；交叉验证的数据划分与训练规模偏差见 [训练/验证/测试划分与交叉验证](unit:fnd.ml.statistics.splits-cv)，显著性检验、多重比较与效应量见 [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple)，指标与校准的定义见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)；贝叶斯后验与 MCMC/VI 见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，分布偏移下的重采样与选择性预测见 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)。
