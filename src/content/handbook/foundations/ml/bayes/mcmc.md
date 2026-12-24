---
uid: fnd.ml.bayes.mcmc
kind: unit
title: 马尔可夫链蒙特卡洛：Metropolis–Hastings 到 HMC
description: "从平稳分布与细致平衡推导 Metropolis–Hastings、Gibbs、HMC 与 NUTS，解释混合、有效样本量、R-hat 与散度诊断，并用手算链与跳蛙轨迹检查每一步。"
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

在 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations) 中，后验写成

$$
p(\theta\mid D)=\frac{p(D\mid\theta)p(\theta)}{\int p(D\mid\theta')p(\theta')d\theta'},
$$

几乎所有实际关心的问题最后都归结为后验期望

$$
\mathbb E_{p(\theta\mid D)}[g(\theta)]=\int g(\theta)p(\theta\mid D)d\theta,
$$

例如参数均值、预测概率、风险、可信区间分位数。参数维度只有 1 或 2 时，可以把网格铺得很密做数值积分；一旦维度到几十或几百，网格点数 $m^d$ 迅速超过宇宙原子数；重要性采样在高维中又常遇到权重退化（少数样本占据几乎全部权重）。**马尔可夫链蒙特卡洛（MCMC）换了一个思路：构造一条随机游走的马尔可夫链，使其平稳分布正好是目标后验 $\pi$，然后让链运行足够久，用链上的样本平均 $\frac1N\sum_{t=1}^N g(\theta^{(t)})$ 逼近积分。**

这一思想的历史源头是 Metropolis 等人在 1953 年为统计物理状态方程计算提出的随机抽样算法（[Metropolis 等，1953](source:metropolis-1953)）；Hastings 在 1970 年把它写成适用于一般目标与一般提议分布的 Metropolis–Hastings（MH）算法（[Hastings，1970](source:hastings-1970)）。随后 Gibbs 采样利用条件分布把高维问题拆解，Hamiltonian Monte Carlo（HMC）利用梯度改进连续空间的探索，Hoffman 与 Gelman 的 No-U-Turn Sampler（NUTS）又让轨迹长度自适应，成为现代概率编程系统（如 Stan、PyMC）的核心（[Hoffman–Gelman，2014](source:hoffman-2014-nuts)）。

但“构造一条链”只是开始。采样器可能混合极慢、困在某个局部众数、或者因为跳蛙离散化与参数化问题产生偏差；链上样本高度相关，直接把它们当独立同分布样本会严重低估误差。因此，本单元的学习目标不是背算法名字，而是建立以下能力：

1. 用转移核、平稳分布、细致平衡与遍历定理说明 MCMC 为何有效，说明“渐近正确”依赖什么条件；
2. 推导 Metropolis–Hastings 的接受率，解释提议分布、接受率、自适应预热与高维缩放的关系；
3. 推导 Gibbs 采样的不变性，解释为何高度相关参数会让 Gibbs 混合缓慢；
4. 推导 HMC 的哈密顿动力学、跳蛙积分、Metropolis 修正与 NUTS 自适应路径长度，说明梯度与几何的作用；
5. 使用痕迹图、分裂 R-hat、有效样本量（ESS）、散度（divergence）与后验预测检查诊断链，区分“链还没收敛”“链停在错误分布”“链混合慢”三类问题。

## 先修与直觉

本单元先修包括：

- [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)：转移矩阵、平稳分布、可逆性、谱隙、混合时间与耦合；本单元直接使用这些定义，不再重复一般马尔可夫链的收敛证明。
- [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 与 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)：后验密度、条件分布、共轭结构、后验预测；MCMC 只负责**计算**后验，不改变后验的定义。
- [微积分与最优化基础](topic:fnd.math.calculus) 与 [偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain)：HMC 需要梯度和二阶能量守恒直觉。

**直觉一：MCMC 是“带纠错的随机游走”。** 假设目标分布是一片地形，高度代表概率质量。最简单的方式是在当前位置附近随机迈一步，如果新位置“更高”就接受，如果更低则按高度比随机决定是否接受；长期停留时间自然与高度成比例。Metropolis 接受率正是为了维持这一比例。提议越远，探索越快但越容易被拒绝；提议越近，接受率高但每一步几乎原地不动。高维下所有方向都近似正交，随机游走的步长与接受率需要精细平衡，这解释了为什么简单随机游走在高维很吃力。

**直觉二：Gibbs 是“逐坐标条件更新”。** 若能从每个变量的条件分布 $p(\theta_j\mid\theta_{-j},D)$ 精确抽样，就轮流更新每个坐标，每一步都恰好保持联合目标分布不变。它在共轭层次模型中非常高效，因为条件分布有闭式；但当两个参数高度相关时，逐坐标更新只能沿着很窄的“山脊”小步挪动，相关性越强越慢。

**直觉三：HMC 是“让粒子沿能量面滑行”。** 把参数 $\theta$ 看成位置、引入辅助动量和随机初速度，让系统在势能 $U(\theta)=-\log\pi(\theta)$ 与动能之间交换能量，沿着梯度方向平滑地滑过参数空间；跳蛙积分保持体积和可逆性，最后用 Metropolis 步骤修正离散化误差。它能在高相关、高维后验中提出远离当前点的候选，同时保持较高接受率。

**直觉的边界。** 平稳分布存在不意味着链一定能到达：若目标多峰而提议只能局部移动，链可能长期困在一个峰；若提议分布的支撑不能覆盖目标，链甚至不会有正确的平稳分布；HMC 需要连续可微的对数密度与梯度，离散参数不能直接使用；所有收敛诊断都只能提供证据，不能证明“从未访问过的区域没有质量”。此外，链上样本相关，误差估计必须用 ESS 而不是简单把 $N$ 当成独立样本量。

<figure class="theory-figure">
<svg viewBox="0 0 660 250" role="img" aria-labelledby="mcmc-fig-title mcmc-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mcmc-fig-title">随机游走与哈密顿蒙特卡洛在相关目标上的路径对比</title>
<desc id="mcmc-fig-desc">左图椭圆等高线中，随机游走 Metropolis 的折线在短轴方向反复被拒绝或弹跳，沿长轴移动缓慢；右图 HMC 轨迹借助梯度沿椭圆长轴平滑推进到远端。</desc>
<defs><marker id="mcmc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<ellipse cx="165" cy="125" rx="120" ry="42" transform="rotate(-24 165 125)" fill="none" stroke="#8aa0b3" stroke-width="1.5"/>
<ellipse cx="165" cy="125" rx="78" ry="26" transform="rotate(-24 165 125)" fill="none" stroke="#c2d1dd" stroke-width="1.2" stroke-dasharray="4 3"/>
<polyline points="70,160 82,138 72,152 88,128 78,145 96,124 86,141 105,121 96,138 116,118 108,136 128,116 120,134 141,113 134,131 156,110 150,128 172,107 167,125 190,104 186,122 210,101" fill="none" stroke="#b0553c" stroke-width="1.8"/>
<circle cx="70" cy="160" r="4" fill="#b0553c"/>
<text x="165" y="42" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">随机游走 MH</text>
<text x="165" y="222" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">短轴方向反复试探，长轴方向扩散慢</text>
<ellipse cx="480" cy="125" rx="120" ry="42" transform="rotate(-24 480 125)" fill="none" stroke="#8aa0b3" stroke-width="1.5"/>
<ellipse cx="480" cy="125" rx="78" ry="26" transform="rotate(-24 480 125)" fill="none" stroke="#c2d1dd" stroke-width="1.2" stroke-dasharray="4 3"/>
<path d="M385 160 C 420 148, 445 138, 478 128 C 512 118, 540 104, 575 92" fill="none" stroke="#057465" stroke-width="2.4" marker-end="url(#mcmc-arrow)"/>
<circle cx="385" cy="160" r="4" fill="#057465"/>
<circle cx="575" cy="92" r="4" fill="#057465"/>
<text x="480" y="42" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">HMC / NUTS（示意）</text>
<text x="480" y="222" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">利用梯度沿长轴滑行，再以 Metropolis 修正离散误差</text>
</svg>
<figcaption>

图 1：强相关目标上的两种探索方式。椭圆表示后验等高线；随机游走在短轴方向来回震荡，沿长轴的有效移动很慢；HMC 沿梯度方向积累动量，能用较少步数到达远端，但需要可微的对数密度、梯度计算以及针对几何的质量矩阵与步长调参。

</figcaption>
</figure>

## 定义、符号与假设

**状态空间与转移核。** 设目标分布 $\pi$ 定义在可测空间 $(\Theta,\mathcal B)$ 上。马尔可夫链 $\theta^{(0)},\theta^{(1)},\dots$ 由转移核 $T(\theta,d\theta')=\mathbb P(\theta^{(t+1)}\in d\theta'\mid\theta^{(t)}=\theta)$ 描述；若 $T$ 有密度 $T(\theta,\theta')$，则

$$
\pi(d\theta')=\int \pi(d\theta)T(\theta,d\theta')
$$

时称 $\pi$ 为**平稳分布/不变分布**。若对任意有界可测 $f$，

$$
\frac1N\sum_{t=1}^N f(\theta^{(t)})\xrightarrow[N\to\infty]{a.s.}\int f(\theta)\pi(d\theta)
$$

则称链关于 $\pi$ 遍历（ergodic）；这通常由 $\pi$-不可约、非周期、正常返/ Harris 回归等条件保证。**细致平衡（detailed balance）** 要求

$$
\pi(d\theta)T(\theta,d\theta')=\pi(d\theta')T(\theta',d\theta),
$$

满足它的链称为可逆链，此时由两边对 $\theta$ 积分立刻得到平稳性：$\int\pi(d\theta)T(\theta,d\theta')=\pi(d\theta')\int T(\theta',d\theta)=\pi(d\theta')$。注意细致平衡是**充分条件而非必要条件**；后面会给出不变但不可逆的反例。

**混合时间与收敛速度。** 对可逆链，非平凡特征值 $\lambda_2$ 决定谱隙 $1-|\lambda_2|$；从初始分布 $\mu$ 出发，与 $\pi$ 的总变差距离在 $t$ 步后满足

$$
\|\mu T^t-\pi\|_{\mathrm{TV}}\le \frac12\sqrt{\frac{1}{\pi_{\min}}}|\lambda_2|^t
$$

（有限状态链；一般状态空间使用谱隙与 $L^2(\pi)$ 范数）。混合时间 $t_{\mathrm{mix}}(\varepsilon)=\min\{t:\sup_\mu\|\mu T^t-\pi\|_{\mathrm{TV}}\le\varepsilon\}$ 刻画需要跑多久；它可能随维度指数增长，也可能因几何结构非常小。

**马尔可夫链中心极限定理与有效样本量。** 若 $g$ 在 $\pi$ 下二阶可积且链足够遍历，则

$$
\sqrt{N}\left(\frac1N\sum_{t=1}^N g(\theta^{(t)})-\mathbb E_\pi[g]\right)
\xrightarrow{d} N(0,\sigma_g^2),
\qquad
\sigma_g^2=\operatorname{Var}_\pi(g)\left(1+2\sum_{k=1}^{\infty}\rho_k\right),
$$

其中 $\rho_k=\operatorname{Corr}_\pi(g(\theta^{(0)}),g(\theta^{(k)}))$。若样本独立，$\rho_k=0$，$\sigma_g^2=\operatorname{Var}_\pi(g)$；正相关使方差膨胀。定义**有效样本量**

$$
\mathrm{ESS}_g=\frac{N\operatorname{Var}_\pi(g)}{\sigma_g^2}
=\frac{N}{1+2\sum_{k\ge1}\rho_k},
$$

它表示与 $N$ 个独立样本相当的样本量。链高度自相关时 ESS 可能远小于 $N$；用 $N$ 计算标准误 $\sqrt{\mathrm{Var}/N}$ 会过度自信。实践中用自协方差谱窗或批次均值估计 $\sigma_g^2$，并对分裂 R-hat 与 ESS 同时检查。

**Metropolis–Hastings 的定义。** 给定提议核 $q(\theta'\mid\theta)$，MH 从当前状态 $\theta$ 抽取候选 $\theta'\sim q(\cdot\mid\theta)$，以

$$
\alpha(\theta,\theta')=\min\left\{1,\frac{\pi(\theta')q(\theta\mid\theta')}{\pi(\theta)q(\theta'\mid\theta)}\right\}
$$

接受，否则保持 $\theta$。其转移核可写为

$$
T(\theta,d\theta')=q(\theta'\mid\theta)\alpha(\theta,\theta')d\theta'
+\delta_\theta(d\theta')\left(1-\int q(z\mid\theta)\alpha(\theta,z)dz\right).
$$

**Gibbs 采样。** 将 $\theta$ 分为块 $(\theta_1,\dots,\theta_B)$，第 $b$ 步从条件分布 $\pi(\theta_b\mid\theta_{-b})$ 抽样。若某个条件分布无法直接抽样，可在该步内嵌一个 MH 更新，称为 Metropolis-within-Gibbs。

**Hamiltonian Monte Carlo 的定义。** 对连续参数 $\theta\in\mathbb R^d$，令势能 $U(\theta)=-\log\tilde\pi(\theta)$（$\tilde\pi$ 为未归一化目标密度），引入辅助动量 $r\in\mathbb R^d$ 与质量矩阵 $M\succ0$，联合目标为

$$
\pi_{\mathrm{ext}}(\theta,r)\propto \exp\big(-U(\theta)-K(r)\big),
\qquad
K(r)=\frac12 r^\top M^{-1}r.
$$

定义哈密顿量 $H(\theta,r)=U(\theta)+K(r)$；哈密顿方程为

$$
\dot\theta=\frac{\partial H}{\partial r}=M^{-1}r,\qquad
\dot r=-\frac{\partial H}{\partial\theta}=-\nabla_\theta U(\theta).
$$

精确哈密顿流保持 $H$ 不变、保体积且可逆，因此保持 $\pi_{\mathrm{ext}}$。每轮开始时从 $r\sim N(0,M)$ 采样新动量，积分一定步数后以

$$
\min\left\{1,\exp\big(H(\theta,r)-H(\theta',r')\big)\right\}
$$

接受新状态 $\theta'$，并丢弃动量（下一次重新采样）。这样 $\theta$ 的边缘链的平稳分布就是目标 $\pi$。

**假设与边界。** 目标 $\pi$ 必须存在且可归一化；MH 的提议需满足支撑条件：若 $\pi(\theta')>0$ 且 $T(\theta,\cdot)$ 不可忽略，则 $q(\theta'\mid\theta)>0$（或在其可达区域内），否则不可约性失败。中心极限定理与 ESS 需要 $g$ 在该链下有足够高阶矩且链几何遍历/一致遍历；多峰且势垒高的目标不满足快速混合，有限样本诊断可能看不出缺失的众数。HMC 需要 $\log\pi$ 可微且梯度可计算；离散参数需边缘化、用专门的离散采样器或混合算法。所有 MCMC 结果都依赖“$\pi$ 写对”这一前提：遗漏 Jacobian、似然尺度错误或先验未归一化，采样再多也只会得到错误分布。

## 推导：细致平衡、MH、Gibbs、HMC 与 NUTS

### 1. 细致平衡、平稳性与混合

先验证细致平衡蕴含平稳性：对任意可测集 $A$，

$$
\int\pi(d\theta)T(\theta,A)
=\int\pi(d\theta)\int_A T(\theta,d\theta')
=\int_A\left[\int\pi(d\theta)T(\theta,d\theta')\right]
=\int_A\pi(d\theta')=\pi(A).
$$

第二条等号只是交换积分顺序。链的混合由转移核的迭代 $T^t$ 描述。可逆链的总变差距离可由谱分解或耦合论证给出上界；在有限状态链中，若 $1=\lambda_1>|\lambda_2|\ge\cdots$，则 $t$ 步分布与 $\pi$ 的差按 $|\lambda_2|^t$ 衰减（需要结合初始分布具体常数），因此 $\lambda_2$ 越接近 1，混合越慢。随机游走的局部移动、Gibbs 的坐标更新慢、HMC 的长距离移动，本质上都在改变 $|\lambda_2|$ 与高维几何的匹配程度。关于谱隙、混合时间与耦合的严格定义与证明，见 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)。

### 2. Metropolis–Hastings：接受率的推导与特例

对 $\theta\ne\theta'$，MH 的转移密度（相对于 $q$ 与 Lebesgue 测度）为

$$
\pi(\theta)T(\theta,\theta')
=\pi(\theta)q(\theta'\mid\theta)\alpha(\theta,\theta').
$$

代入接受率定义并注意对任意 $a,b>0$，$a\min(1,b/a)=\min(a,b)$：

$$
\begin{aligned}
\pi(\theta)q(\theta'\mid\theta)\alpha(\theta,\theta')
&=\pi(\theta)q(\theta'\mid\theta)
\min\left(1,\frac{\pi(\theta')q(\theta\mid\theta')}{\pi(\theta)q(\theta'\mid\theta)}\right)\\
&=\min\big(\pi(\theta)q(\theta'\mid\theta),\ \pi(\theta')q(\theta\mid\theta')\big).
\end{aligned}
$$

这个表达式关于 $\theta,\theta'$ 对称，所以

$$
\pi(\theta)T(\theta,\theta')=\pi(\theta')T(\theta',\theta),
$$

即 MH 关于 $\pi$ 可逆。连续情形加上对角留项 $\delta_\theta$ 后，同样的对称性给出细致平衡；因此 $\pi$ 为平稳分布。若 $q$ 对称（$q(\theta'\mid\theta)=q(\theta\mid\theta')$），接受率简化为

$$
\alpha(\theta,\theta')=\min\left\{1,\frac{\pi(\theta')}{\pi(\theta)}\right\},
$$

这就是 Metropolis 算法的形式；若用先验作为独立提议 $q(\theta'\mid\theta)=p(\theta')$，接受率为 $\min\{1,p(D\mid\theta')/p(D\mid\theta)\}$，即独立的似然比更新。

**接受率、步长与高维缩放。** 对称随机游走提议 $\theta'=\theta+\epsilon L z$（$z$ 为标准高斯，$L$ 为协方差缩放）时，接受率与步长、目标维度 $d$ 和几何有关。对光滑目标，在高维渐近下若提议协方差按 $\sigma^2=\ell^2\Sigma_\pi/d$ 缩放，最优平均接受率约为 $0.234$（不同维度有修正，一维约 $0.44$）；步长太大导致大量拒绝、链几乎不动，步长太小则每步只移动极小距离、相关时间很大。因此实践通常：

1. 用目标协方差（或其对角/低秩近似）预条件提议，使长短轴匹配；
2. 在预热阶段自适应调整步长，使连续区域接受率落在约 $0.2$–$0.5$ 或达到目标值（例如对 NUTS 约 0.8）；
3. 预热后冻结自适应参数，或者使用满足“递减自适应”条件的自适应 MCMC，以保证非平稳阶段的偏差可控。

自适应本身会破坏严格马尔可夫性；如果让步长永远随数据不断变化，目标平稳分布可能偏移。常见做法是只在 warmup 调参、之后保持固定核，这样只需要满足简单的不变性与遍历条件。

### 3. Gibbs 采样：条件核的不变性与相关性的代价

把参数分为两块 $\theta=(\theta_1,\theta_2)$。从 $\theta_1\mid\theta_2$ 抽样得到核 $K_1$，从 $\theta_2\mid\theta_1$ 抽样得到 $K_2$。先看 $K_1$：对任意 $(\theta_1',\theta_2)$，

$$
\begin{aligned}
\pi(\theta_1,\theta_2)\,p(\theta_1'\mid\theta_2)
&=\pi(\theta_2)\,p(\theta_1\mid\theta_2)\,p(\theta_1'\mid\theta_2)\\
&=\pi(\theta_2)\,p(\theta_1'\mid\theta_2)\,p(\theta_1\mid\theta_2)
=\pi(\theta_1',\theta_2)\,p(\theta_1\mid\theta_2),
\end{aligned}
$$

故 $K_1$ 关于 $\pi$ 满足细致平衡；$K_2$ 同理。每个分量都保持 $\pi$，因此复合核 $K=K_2K_1$ 也保持 $\pi$：对任意 $A$，$\int\pi(dx)K_1K_2(A)=\int\pi(dy)K_2(A)=\pi(A)$。需要提醒的是，复合的确定性扫描**一般不满足细致平衡**（$K_2K_1$ 的伴随是 $K_1K_2$，二者通常不同）；例如在两个变量的相关分布上，先更新 $\theta_1$ 再更新 $\theta_2$ 的转移不一定可逆。随机扫描的混合核 $\frac1B\sum_b K_b$ 保持可逆性。非可逆性不影响 $\pi$ 的平稳性与（在正则条件下的）遍历性，但会影响谱分析、收敛界与某些诊断假设的适用性。在实际模型中，如果先验与似然共轭，条件分布属于指数族，可直接从 Gamma、正态、Dirichlet 等分布抽样；若不共轭，就要在条件更新中嵌入 MH 或 slice sampling。

**为什么 Gibbs 在强相关时慢？** 以二元正态 $(\theta_1,\theta_2)\sim N(0,\Sigma)$、方差均为 1、相关系数为 $\rho$ 为例。条件分布为

$$
\theta_1\mid\theta_2\sim N(\rho\theta_2,1-\rho^2),\qquad
\theta_2\mid\theta_1\sim N(\rho\theta_1,1-\rho^2).
$$

一次完整扫描可写成

$$
\theta_1^{(t+1)}=\rho\theta_2^{(t)}+\sqrt{1-\rho^2}\,\varepsilon_1,
\qquad
\theta_2^{(t+1)}=\rho\theta_1^{(t+1)}+\sqrt{1-\rho^2}\,\varepsilon_2,
$$

其中 $\varepsilon_1,\varepsilon_2$ 独立标准正态。对 $\theta_1^{(t)}$ 取条件期望：

$$
\mathbb E[\theta_1^{(t+1)}\mid\theta_1^{(t)}]
=\rho\,\mathbb E[\theta_2^{(t)}\mid\theta_1^{(t)}]
=\rho^2\theta_1^{(t)},
$$

故扫描后 $\theta_1$ 的一阶自相关为 $\rho^2$。当 $|\rho|\to1$，自相关接近 1，ESS 急剧下降；虽然每步都精确抽样条件分布，但每次只在极窄的带状区域移动。这也是为什么强相关模型应重参数化、使用块更新或改用 HMC。

### 4. Hamiltonian Monte Carlo：为什么梯度能走得更远

**精确哈密顿流保持目标分布。** 对任意时间 $t$，刘维尔定理给出流映射 $\Phi_t$ 的 Jacobian 行列式为 1；沿轨迹 $dH/dt=(\nabla_\theta H)^\top\dot\theta+(\nabla_r H)^\top\dot r=\nabla_\theta H\cdot M^{-1}r-r\cdot\nabla_\theta H=0$，故 $H(\Phi_t(\theta,r))=H(\theta,r)$。因此 $\Phi_t$ 保持扩展目标密度 $\exp(-H)$，且 $\Phi_t$ 时间可逆（把动量取负后反向积分）。若能在每一步精确解哈密顿方程，HMC 的提议将以概率 1 被接受，并且可以一步走到很远的距离；动量 $r$ 在 $U$ 与 $K$ 之间振荡，使轨迹沿着后验的“窄谷”前进而不是随机游走。

**跳蛙积分。** 精确哈密顿流通常没有闭式解，需要数值积分。跳蛙法（leapfrog）对步长 $\epsilon$ 做

$$
\begin{aligned}
r_{1/2}&=r-\frac{\epsilon}{2}\nabla U(\theta),\\
\theta'&=\theta+\epsilon M^{-1}r_{1/2},\\
r'&=r_{1/2}-\frac{\epsilon}{2}\nabla U(\theta').
\end{aligned}
$$

它由三个简单的辛映射构成：对 $r$ 用势能梯度平移半步、对 $\theta$ 用动量平移整步、再用更新后的 $\theta$ 对 $r$ 平移半个势能梯度步。每个映射都保体积且可逆，因此整个跳蛙映射保体积、时间可逆；但离散化不再严格保持 $H$。对光滑 $U$，局部能量误差为 $O(\epsilon^3)$，经过 $L$ 步的全局误差通常为 $O(\epsilon^2)$（在稳定区域）。因此需要 Metropolis 修正：在积分 $L$ 步后，以

$$
\alpha=\min\left\{1,\exp\big(H(\theta,r)-H(\theta',r')\big)\right\}
$$

接受。这一步同时保证了对离散化误差的修正；**如果为了省事不做接受/拒绝，只用跳蛙更新 $\theta$，链的平稳分布会被系统性偏差污染**。即使 $\epsilon$ 很小，偏差依然存在，只是变小。

**为什么动量有用？** 假设目标近似为二维高斯，坐标已经白化，质量矩阵 $M=I$。哈密顿方程给出 $\dot\theta=r,\dot r=-\theta$，解是圆运动 $\theta(t)=\theta(0)\cos t+r(0)\sin t$。随机给方向与速度后，粒子沿等高线绕行；在闭合轨道上运行四分之一周期就有机会到达相隔较远但等高线的点。对强相关目标，只要用 $M^{-1}$ 近似目标协方差（质量矩阵取协方差逆），轨迹就能沿椭圆长轴滑行；如果 $M=I$，沿窄方向的振荡会限制步长，效率下降。HMC 因此需要至少三个调参决策：质量矩阵 $M$、步长 $\epsilon$、轨迹长度 $L$。$L$ 太小退化为随机游走，$L$ 太大则会绕回来甚至走向相反方向，浪费计算并可能产生周期性问题。

### 5. NUTS：自适应路径长度

HMC 的轨迹长度 $L$ 需要手工选择：后验几何沿方向、沿位置变化，固定 $L$ 很难对所有区域合适。No-U-Turn Sampler（NUTS）在每轮从初始点向“前进”和“后退”两个方向构造二叉轨迹树，每次把轨迹长度翻倍，直到轨迹两端出现掉头（U-turn）迹象——具体而言，用两端点位移 $\theta^+-\theta^-$ 与端点动量 $r^-,r^+$ 的内积判断，当某一端的内积变为负值时，说明继续前进会折返到已走过的区域，于是停止扩展。这样既能在简单区域使用较长轨迹、在弯曲区域自动缩短，又无需用户手选 $L$。NUTS 还在轨迹上使用 slice sampling 与多项式抽样选择最终状态，而不是简单地取树的所有叶子平均，以保持对扩展目标分布的细致平衡；树构建的递归随机化（正向/反向顺序）也保证可逆性。原论文给出的算法在理想条件下关于目标分布正确，并建议目标接受率约 0.8，配合双平均（dual averaging）在预热期自适应步长（[Hoffman–Gelman，2014](source:hoffman-2014-nuts)）。

NUTS 的代价与边界：

- 每轮需要构建变长树，最坏情况下 leapfrog 步数按 $2^j$ 增长；实际实现设置最大树深（例如 10），防止极端情况无界探索；
- 仍需调步长和质量矩阵；目标接受率只是启发式，不是收敛保证；
- 对层次模型中的漏斗几何、极端尺度差异，固定质量矩阵与步长可能产生散度（divergences），需要重参数化、非中心化或更灵活的度量；
- 连续可微仍是前提；离散参数、混合模型中的离散分配需要边缘化或专门算法。

### 6. 收敛诊断、有效样本量与偏差-方差

**预热（warmup/burn-in）与初始偏差。** 从任意初始点 $\theta^{(0)}$（例如先验抽样或优化点）出发，链在早期样本仍依赖初值，估计量有偏差；随着步数增加偏差衰减。预热的长度应至少覆盖从初值到高概率区域的时间与自适应调参过程；一般建议丢弃预热样本、保留多条从过度离散初值出发的链用于诊断。预热不是“随便丢 1000 步”，而是需要结合痕迹图、R-hat、ESS、散度与能量诊断动态判断。

**估计量的偏差-方差。** 设丢弃 $B$ 步预热后的平均为 $\hat g_{B,N}=\frac1N\sum_{t=B+1}^{B+N}g(\theta^{(t)})$。其均方误差

$$
\mathrm{MSE}(\hat g_{B,N})
=\underbrace{\big(\mathbb E[\hat g_{B,N}]-\mathbb E_\pi[g]\big)^2}_{\text{初始偏差/瞬态偏差}}
+\underbrace{\operatorname{Var}(\hat g_{B,N})}_{\approx \sigma_g^2/N}.
$$

增加 $N$ 降低方差，但不消除初始偏差；如果链混合很慢，瞬态偏差可能持续很久，甚至看起来平稳。减小偏差要靠更好的初始化/预热、重参数化、改变提议或采样器；降低方差要靠增加有效样本量，而不是单纯保存更多高度相关的样本。**细化（thinning）** 每 $k$ 步保留一个样本可以降低保留样本间的相关性，但不会增加信息总量；在计算预算固定时，它通常降低 ESS 并浪费似然评估，除非存储为主要瓶颈或诊断显示自相关极强。多个独立链的并行是更有效的方差与诊断策略。

**分裂 R-hat。** 先对每条链的预热后样本切成两半，设分裂后共有 $M$ 条链（原始链数为其一半）、每条链长 $n$，这是“分裂 R-hat”的常用做法。记链内样本方差为 $s_m^2$，链均值 $\bar\theta_m$，总均值 $\bar\theta$。定义

$$
W=\frac1M\sum_{m=1}^M s_m^2,\qquad
B=\frac{n}{M-1}\sum_{m=1}^M(\bar\theta_m-\bar\theta)^2,
\qquad
\hat V=\frac{n-1}{n}W+\frac{B}{n},
\qquad
\hat R=\sqrt{\frac{\hat V}{W}}.
$$

直观上 $\hat V$ 混合了链内方差与链间均值差异：若所有链都从同一平稳分布独立抽样且混合良好，$B/n$ 与 $W$ 同阶，$\hat R\approx1$；若链仍未从不同初值收敛到同一区域，$B$ 变大，$\hat R$ 显著大于 1。现代实践常把 $\hat R$ 的分裂版本与秩归一化结合，常用经验阈值为 $\hat R<1.01$（较宽松时为 1.05）；但阈值不是定理：低 $\hat R$ 只说明这些链在观测统计量上一致，可能所有链都只访问了同一局部众数。预热后多条链的不同起点、宽先验覆盖与后验预测检查仍是必要的。

**有效样本量与蒙特卡洛标准误。** 用自协方差估计 $\hat\rho_k$ 后计算 $\widehat{\mathrm{ESS}}_g$ 与 MCSE $\approx\sqrt{\operatorname{Var}_\pi(g)/\mathrm{ESS}_g}$。常用经验目标是对主要参数总 ESS 至少数百、每条链至少约 100，且对尾部/分位数等需要更多样本；具体数值取决于决策所需的精度，应以 MCSE 与后验摘要的稳定性为准。低 ESS 会导致后验均值、分位数、模型比较指标噪声大，甚至不同实现得出不同结论。

**散度、能量与深度模型诊断。** 在 HMC/NUTS 中，若积分误差过大导致接受概率极低，跳蛙轨迹会出现散度（divergence）警告；后验预热后的散度往往提示几何问题（层次模型的漏斗、尺度极端、质量矩阵不适）或步长过大。散度比例很小（例如 0.1%）也应在意，应结合重参数化、提高目标接受率、增加预热迭代或改变度量矩阵处理；不能简单忽略。能量图（energy plot）检查边际能量分布与 $\log\pi$ 的一致性，能发现重尾或混合不足；后验预测检查（PPC）比较模拟数据与观测数据，检查模型是否漏掉结构；模拟校准（SBC）从先验生成参数再从模型生成数据，检查后验区间是否按名义频率覆盖，是验证采样器与模型代码的强力工具。它们的对比如下：

| 诊断 | 主要检测什么 | 不能保证什么 | 典型处置 |
| --- | --- | --- | --- |
| 痕迹图 | 链是否停留在某区域、是否明显未混合 | 不能定量覆盖所有众数 | 多链不同初值、延长预热 |
| 分裂 R-hat | 链间均值/方差是否一致 | 多链同困一个众数时不报警；低 R-hat 不代表精确 | 增加独立链、改采样器/重参数化 |
| ESS / MCSE | 估计量的有效信息量与误差 | ESS 高仍可能有模型错配 | 增加迭代/链、降低自相关、报告 MCSE |
| 散度 | HMC 轨迹能量误差与几何问题 | 无散度不保证正确 | 非中心化、调步长/质量矩阵、检查模型 |
| 能量图 / BFMI | 能量探索是否充分 | 对一般 MH 不适用 | 调整预热与采样器 |
| 后验预测检查 | 模型能否生成类似数据 | 不能证明模型正确 | 改进似然/层次结构、检查异常值 |
| 模拟校准（SBC） | 采样器与模型代码的覆盖正确性 | 昂贵、依赖先验模拟 | 小规模测试管线、定位偏差 |

## 算法、机制与复杂度

**Metropolis–Hastings 伪代码。**

```text
输入: 目标对数密度 log π(θ)（未归一化也可），初始 θ^(0)，提议 q(·|θ)，步数 N
for t = 0 to N-1:
    从 q(θ' | θ^(t)) 抽取候选 θ'
    log_ratio ← log π(θ') + log q(θ^(t) | θ') - log π(θ^(t)) - log q(θ' | θ^(t))
    u ~ Uniform(0, 1)
    if log(u) < min(0, log_ratio):
        θ^(t+1) ← θ'
    else:
        θ^(t+1) ← θ^(t)
    每步可记录 θ^(t+1) 与诊断量
输出: 预处理/预热后的样本链；对任意 g 计算样本均值与 ESS
```

对随机游走 MH，$q(\theta'\mid\theta)=q(\theta\mid\theta')$ 可使对数比只剩 $\log\pi(\theta')-\log\pi(\theta)$；对独立建议，$q$ 不依赖 $\theta$，对数比包含先验/提议比的修正。每次提议需要一次（或两次）对数目标评估；对称情形只需一次新评估。复杂度为每步 $O(d)$ 生成候选 + 一次对数密度/似然评估；若似然有 $n$ 个样本且未做充分统计量，评估代价 $O(n)$。

**HMC / NUTS 的核心循环。** 下面给出 HMC 形式；NUTS 把固定步数 $L$ 替换为倍增树与 U-turn 检查，并在轨迹上做 slice/多项式抽样。

```text
输入: 势能 U(θ) = -log π(θ) 及其梯度 ∇U，质量矩阵 M，步长 ε，步数 L
for t = 0 to N-1:
    抽取动量 r ~ N(0, M)
    (θ0, r0) ← (θ^(t), r)
    for l = 1 to L:                       # leapfrog
        r ← r - (ε/2) ∇U(θ)
        θ ← θ + ε M^{-1} r
        r ← r - (ε/2) ∇U(θ)
    当前 H0 = U(θ0) + 0.5 r0^T M^{-1} r0
    新 H1 = U(θ) + 0.5 r^T M^{-1} r
    以概率 min(1, exp(H0 - H1)) 接受 θ 作为 θ^(t+1)，否则保持 θ0
    预热期调整 ε（及 M）使接受率达到目标（NUTS 常用约 0.8）
输出: 后验样本链；记录是否产生散度（能量误差过大）
```

HMC 每次 leapfrog 步需要一次梯度评估与一次势能评估（中间可复用）；$L$ 步的总代价约 $L$ 倍单次梯度+似然。NUTS 每轮构建树的步数可变，最坏 $2^j$（受最大树深限制），平均常落在几十步量级；因此它对每轮似然/梯度评估的预算有要求。对神经网络或大样本模型，梯度评估可以从全数据降为小批量估计，但小批量噪声会破坏精确的细致平衡；需要用随机梯度 MCMC 的偏差修正、延迟拒绝或 SGLD 等专门方法，不能直接把随机梯度丢进 MH 就宣称目标正确。下面是方法对比与复杂度表：

| 方法 | 每轮典型代价 | 需要梯度 | 调参负担 | 高维/强相关表现 | 离散参数 | 主要失效模式 |
| --- | --- | --- | --- | --- | --- | --- |
| 随机游走 MH | 1 次 log π 评估 + $O(d)$ 提议 | 否 | 步长/协方差；高维接受率约 0.234 | 高维扩散慢；强相关需预条件 | 可直接用 | 步长过大拒绝多、过小混合慢 |
| 独立 MH | 1 次提议 + 1 次 log π | 否 | 提议核质量 | 提议接近后验时极快；否则退化 | 可用 | 提议支撑/尾部不匹配，接受率过低 |
| Gibbs / 块 Gibbs | 每次条件抽样；共轭时 $O(1)$–$O(K)$ | 否 | 条件分布推导；分块方式 | 强相关极慢（$\rho^2$ 自相关） | 可用（需条件抽样） | 条件分布复杂或不共轭；混合退化 |
| HMC | $L$ 次梯度 + log π；每步 $O(d)$ | 是 | 步长、质量矩阵、路径长度 $L$ | 强相关/高维优于 RWM；依赖几何 | 不直接适用 | 漏斗几何、步长过大产生散度、轨迹回绕 |
| NUTS | 自适应树，最坏 $O(2^j)$ 步 | 是 | 步长与质量矩阵仍要调；目标接受率 | 自动选路径长度，现代连续后验主力 | 不直接适用 | 散度、最大树深、计算昂贵、诊断不足 |

| 方法 | 代表性历史/来源 | 关键不变性 | 适合什么时候用 |
| --- | --- | --- | --- |
| Metropolis 算法 | [Metropolis 等，1953](source:metropolis-1953) | 对称提议下的细致平衡 | 低维、梯度不可得、教学基线 |
| Metropolis–Hastings | [Hastings，1970](source:hastings-1970) | 非对称提议的细致平衡 | 一般提议分布、贝叶斯更新、独立提议 |
| Gibbs / 条件抽样 | 经典统计与图模型实践 | 条件核复合保持 $\pi$ | 共轭模型、条件分布容易抽样 |
| HMC | 统计物理哈密顿动力学思想 | 扩展空间哈密顿流 + MH 修正 | 连续、可微、强相关的中高维后验 |
| NUTS | [Hoffman–Gelman，2014](source:hoffman-2014-nuts) | 自适应轨迹 + 可逆树构建 | 现代概率编程默认连续采样器 |

## 手算示例

### 例 1：两状态链的细致平衡、平稳分布与混合

设目标 $\pi=(0.3,0.7)$（状态 1、2）。提议核在每一步以 $0.5$ 概率提议另一个状态、以 $0.5$ 概率提议原状态。转移规则为：从状态 1 提议状态 2 的接受率为 $\min(1,0.7/0.3)=1$；从状态 2 提议状态 1 的接受率为 $\min(1,0.3/0.7)=3/7$。于是转移矩阵为

$$
P=\begin{pmatrix}
0.5 & 0.5\\
\frac{3}{14} & \frac{11}{14}
\end{pmatrix}
$$

其中 $P_{21}=0.5\times(3/7)=3/14$，$P_{22}=0.5+0.5\times(4/7)=11/14$。检验细致平衡：

$$
\pi_1P_{12}=0.3\times0.5=0.15,\qquad
\pi_2P_{21}=0.7\times\frac{3}{14}=0.15.
$$

故 $\pi P=\pi$。矩阵的特征值为 $1$ 与 $P_{11}+P_{22}-1=\frac12+\frac{11}{14}-1=\frac{2}{7}\approx0.2857$，即谱隙 $\approx0.7143$。从状态 1 出发，$t$ 步后处于状态 2 的概率为

$$
\mathbb P(X_t=2)=0.7\left(1-\left(\frac27\right)^t\right).
$$

$t=1$ 时为 $0.5$，$t=3$ 时为 $0.7(1-8/343)\approx0.6837$；很快就接近 0.7。这个例子说明：即使提议不是“精确后验抽样”，只要接受率按目标比修正，链的平稳分布就是 $\pi$；混合速度由第二特征值控制。

### 例 2：Beta 后验上的随机游走接受率

设目标为 $\operatorname{Beta}(8,4)$（可来自 7 次成功、10 次试验与均匀先验的 Beta–Binomial 后验，见 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning)）。忽略归一化常数，$\log\pi(\theta)=7\log\theta+3\log(1-\theta)$。取对称提议：当前 $\theta=0.7$，提议 $\theta'=0.75$，接受率为

$$
\alpha=\min\left\{1,\frac{\pi(0.75)}{\pi(0.7)}\right\}
=\min\left\{1,\left(\frac{0.75}{0.7}\right)^7\left(\frac{0.25}{0.3}\right)^3\right\}.
$$

计算对数比：

$$
7\log(0.75/0.7)+3\log(0.25/0.3)
\approx 7(0.06899)+3(-0.18232)
\approx 0.4829-0.5470=-0.0640,
$$

故 $\alpha\approx e^{-0.0640}\approx0.938$。若当前在尾部 $\theta=0.9$，提议 $\theta'=0.95$：

$$
7\log(0.95/0.9)+3\log(0.05/0.1)
\approx 7(0.05407)+3(-0.69315)
\approx0.3785-2.0794=-1.7009,
$$

故 $\alpha\approx e^{-1.7009}\approx0.183$。在尾部，向更极端的提议大多被拒绝，链会被拉回高密度区域；这也解释为什么自适应步长在尾部可能过大、需要按局部曲率调整。

### 例 3：跳蛙积分在 1 维高斯上的能量误差

取标准正态目标 $\pi(\theta)\propto e^{-\theta^2/2}$，势能 $U(\theta)=\theta^2/2$，质量 $M=1$，从 $\theta=0$、$r=1$ 出发。初始 $H_0=U(0)+r^2/2=0.5$。

当 $\epsilon=1$、$L=2$ 步时：

- 第一步：$r_{1/2}=1-\frac12\cdot0=1$，$\theta=0+1\cdot1=1$，$r'=1-\frac12\cdot1=0.5$；
- 第二步：$r_{1/2}=0.5-\frac12\cdot1=0$，$\theta=1+1\cdot0=1$，$r'=0-\frac12\cdot1=-0.5$。

终点 $\theta=1,r=-0.5$，$H_1=0.5\cdot1^2+0.5\cdot(-0.5)^2=0.625$；能量误差 $\Delta H=H_1-H_0=0.125$，MH 接受概率为 $\min(1,e^{-0.125})\approx0.883$。若把步长减半到 $\epsilon=0.5$、仍走 $L=2$ 步：

- 第一步：$r_{1/2}=1$，$\theta=0.5$，$r=1-\frac12(0.5)\cdot0.5=0.875$；
- 第二步：$r_{1/2}=0.875-0.25\cdot0.5=0.75$，$\theta=0.875$，$r=0.75-0.25\cdot0.875=0.53125$。

此时 $H_1=0.5(0.875)^2+0.5(0.53125)^2\approx0.3828+0.1411=0.5239$，能量误差 $0.0239$，接受概率约 $0.976$。步长减半，能量误差按 $O(\epsilon^2)$ 预期缩小到约四分之一（本例从 $0.125$ 降到 $0.0239$）。注意这两步都走向了 $\theta>0$，但跳蛙是保体积、可逆的，误差通过 MH 步骤得到修正。

### 例 4：两链分裂 R-hat 的计算

设两条链各 4 个样本：链 1 为 $(1,2,3,4)$，链 2 为 $(2,3,4,5)$。链内样本方差（$n-1$ 分母）都为 $5/3\approx1.6667$，故 $W=1.6667$。链均值分别为 $2.5,3.5$，总均值 $3$，链均值样本方差为

$$
\frac{(2.5-3)^2+(3.5-3)^2}{2-1}=0.5,
$$

于是 $B=n\times0.5=4\times0.5=2$，

$$
\hat V=\frac{4-1}{4}\cdot1.6667+\frac{2}{4}=1.25+0.5=1.75,
\qquad
\hat R=\sqrt{\frac{1.75}{1.6667}}=\sqrt{1.05}\approx1.0247.
$$

$\hat R>1.01$，提示两链的位置尚未充分一致；虽然 4 个样本太短不能得出严肃结论，但它展示了 R-hat 如何把链间差异与链内噪声比较。实际诊断必须同时看 ESS 与轨迹，而不是只报一个 $\hat R$。

## 比较与权衡

**采样器的选择取决于目标几何与计算预算。** 一般决策顺序是：若模型共轭且能直接抽样，优先 Gibbs 或精确条件抽样；若参数连续、维度中高、需要梯度且可微，优先 NUTS/HMC；若只有似然（如复杂模拟器）或离散空间，使用自适应随机游走 MH、独立 MH、多元离散情形用块更新、或混合算法；若有多个众数，考虑多链、并行回火或专门初始化。实际工程还应结合后验计算目的：如果只关心预测且模型简单，VI/拉普拉斯或 bootstrap 可能更划算；如果关心小概率尾部或严格校准，MCMC 更合适。

| 维度 | MCMC | 变分推断（见 [变分推断、ELBO 与黑盒变分](unit:fnd.ml.bayes.vi)） |
| --- | --- | --- |
| 是否无偏/渐近一致 | 在遍历条件下对后验期望渐近一致 | 固定分布族时一般有偏；优化到最优 $q$ 仍可能有 KL 间隙 |
| 是否保证得到后验样本 | 是，但样本相关；需诊断 | 否，只能从近似 $q$ 抽样 |
| 可扩展性 | 大样本/大模型下每次似然/梯度昂贵，链串行或需并行 | 小批量随机梯度易扩展；可摊销 |
| 多峰后验 | 可能遗漏或困在众数；诊断可能不报警 | 往往拟合单一众数（mode-seeking） |
| 不确定性校准 | 样本足够且模型正确时接近精确；诊断有风险 | 平均场常低估方差；需校准与诊断 |
| 计算成本 | 高；需要多链、预热与 ESS 检查 | 低到中；调优化、局部极小与梯度方差 |

**调参与诊断的优先级。** 计算预算有限时，应按“先保证模型和目标密度正确（含 Jacobian、先验、数值稳定）→ 再保证链能探索（重参数化、多链、NUTS 自适应）→ 最后增加样本/提升 ESS”的顺序分配。若目标密度写错，任何诊断都只是在验证一条错误链；若几何导致散度，增加迭代只会重复失败。预热中应观察自适应参数是否稳定，预热后冻结；对主要参数检查分裂 $\hat R$、ESS、MCSE 与轨迹；对层次模型检查漏斗与散度；对模型本身做事后预测检查与先验敏感性分析。

## 误区、反例与边界

1. **“R-hat 小于 1.01 就说明收敛了。”** 反例：一个双峰后验，四条链都初始化在较低峰且从未跨越势垒，它们彼此很一致，R-hat 可以低于 1.01，但链根本没有探索另一个峰；如果那个峰质量更大，所有估计都会错。诊断必须配合过度离散的多链起点、先验/后验预测检查、模拟校准（SBC）与对模型结构的理解；R-hat 不能检测“所有链共同错”。
2. **“把链跑长一点就能解决混合问题。”** 如果混合受几何限制，延长链只增加相关样本，ESS 增长缓慢，计算成本线性增长；强相关导致 Gibbs 每步自相关 $\rho^2$，需要重参数化、块更新或 HMC。若提议支撑不够或目标密度写错，链的平稳分布甚至不是目标，延长只会更精确地收敛到错误答案。
3. **“细化（thinning）能提高精度。”** 细化只减少保留样本的自相关，不增加每次似然评估的信息；在固定计算时间下通常降低 ESS。它适合存储受限或减少大规模输出，但不是收敛技巧；应优先增加独立链、改进提议或延长预热。
4. **“细致平衡是平稳性的必要条件。”** 反例：三状态均匀目标上的确定性循环 $1\to2\to3\to1$ 以 $\pi=(1/3,1/3,1/3)$ 为平稳分布，但不满足细致平衡（$\pi_1T_{12}=1/3\neq\pi_2T_{21}=0$）；加上适当的随机停留后它可以非可逆并混合。非可逆采样器可在某些场景加速，但分析更复杂；MH 的可逆性是方便而强的充分条件。
5. **“HMC 没调好就只是采样慢，不会偏。”** 跳蛙离散化带来 $O(\epsilon^2)$ 能量误差；如果省去 Metropolis 接受步骤，目标分布会被系统偏差污染。即使保留 MH，若质量矩阵与步长极不匹配，能量误差变大导致高拒绝率与散度，效率崩溃；若梯度实现有错误（符号、缩放、遗漏项），链仍可能“运行”，但目标错误。必须检查梯度数值并用小规模已知后验验证（如单位高斯）。
6. **“Gibbs 总是比 MH 高效。”** 只在能方便抽样条件分布且参数弱相关时常常成立；强相关时 Gibbs 自相关接近 1（例见二元正态 $\rho^2$），而 HMC 借助联合梯度可在相同维度更快；非共轭条件分布还需要内嵌 MH，成本与调参上升。此外，块更新方式不同也会显著改变混合速度。
7. **“散度只是数值警告，可以忽略。”** 后验预热后的散度提示几何问题或步长过大；忽略它们可能得到有偏样本而不自知。常见修复包括非中心化参数化（$z\sim N(0,1),\, \theta=\mu+\tau z$ 代替 $\theta\sim N(\mu,\tau^2)$ 以打破漏斗）、尺度标准化、增加预热、提高目标接受率、增加最大树深或改变质量矩阵。修复后应重新检查诊断与后验摘要。
8. **“从先验抽样作为初始点，链一开始就在正确分布附近。”** 先验可能比后验宽得多，初期样本需要较长时间才能集中；若先验与后验差异大，初始偏差持续更久。更稳妥的是多链从先验与优化点混合出发，或使用短链的变分/拉普拉斯估计初始化；关键是检查预热后的链是否已进入目标区域。
9. **“MCMC 样本可以当作独立样本做标准误。”** 链样本相关；用 $N$ 估计标准误会低估误差（正相关时），使后验摘要看起来过度精确。应报告 ESS 与 MCSE，使用马尔可夫链方差估计；跨链结果也要考虑链数。
10. **“离散参数也可以用 NUTS。”** NUTS/HMC 依赖梯度与连续路径；离散参数不能直接求梯度。通常对离散隐变量边缘化（若可）、使用 Gibbs/离散 MH 的混合算法，或使用连续松弛但要明确其近似与偏差；不要对 one-hot 参数直接套 HMC。

## 前沿与开放问题

- **可扩展的 MCMC 与大规模不确定性。** MCMC 仍是中小维度与科学建模的黄金标准，但在大模型或大样本上，每次似然/梯度评估昂贵，多链预热与 ESS 要求使成本极高；随机梯度 MCMC、子采样修正、并行/多链架构与基于预条件的采样器持续被研究。如何在偏差修正、内存与收敛速度之间取得可证明的权衡仍是开放问题。
- **后验几何与诊断。** 层次模型中的漏斗、强相关参数与多峰后验是现代采样器最难处理的几何；NUTS 的散度诊断能提示问题，但不能替代重参数化与模型设计。模拟校准（SBC）与后验预测检查正在成为概率编程工作流的常规组成部分，但计算成本、先验选择与高维覆盖的统计性质仍需研究。
- **2024 年后的不确定性与采样视角。** 2026 年预印本综述系统比较深度模型不确定性量化方法与度量（[Gillis–Trappenberg，2026](source:uncertainty-uq-2026)，预印本），其中 MCMC 常作为参照但难以用于万亿参数模型；如何只用少量采样/集成近似得到可信不确定性仍是核心争议。2024 年 *Nature* 的语义熵工作通过对生成语义聚类估计输出不确定性并检测幻觉（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)，同行评议）；它使用采样而非参数空间 MCMC，提醒我们把“采样得到的不确定性”与“权重后验样本”区分开，但语义等价类划分、采样预算与校准保证仍有限。
- **非可逆与非欧几里得采样。** 非可逆 MH、Riemannian HMC（用位置依赖度量适应局部几何）与离散/混合空间采样器在特定问题上可加速，但理论保证、调参成本与软件支持不如 NUTS 成熟；它们能否在真实高维模型中稳定优于标准方法，尚无统一结论。

## 自测与面试追问

1. **推导题**：证明满足细致平衡的转移核以 $\pi$ 为平稳分布，并推导 Metropolis–Hastings 接受率。  
   *要点*：对 $\pi(d\theta)T(\theta,d\theta')$ 积分并用细致平衡；MH 的接受率使 $\pi(\theta)q(\theta'\mid\theta)\alpha(\theta,\theta')$ 关于 $(\theta,\theta')$ 对称，等于 $\min(\pi(\theta)q(\theta'\mid\theta),\pi(\theta')q(\theta\mid\theta'))$。
2. **概念/计算题**：设 $(\theta_1,\theta_2)$ 为标准二元正态，相关系数 $\rho$。Gibbs 扫描后 $\theta_1$ 的一阶自相关是多少？$\rho=0.95$ 时意味着什么？  
   *要点*：一次完整扫描后 $\mathbb E[\theta_1^{(t+1)}\mid\theta_1^{(t)}]=\rho^2\theta_1^{(t)}$，自相关为 $\rho^2=0.9025$；即使单步条件抽样精确，沿窄脊移动仍很慢，ESS 会大幅下降，应考虑 HMC、块更新或重参数化。
3. **机制题**：HMC 为什么要引入辅助动量与 Metropolis 接受步骤？如果精确求解哈密顿方程，还需要接受步骤吗？  
   *要点*：动量使轨迹沿势能梯度滑行，能把能量在动能与势能间转换，从而在强相关/高维中提出远距离候选；精确哈密顿流保持 $H$ 不变且保体积、可逆，因此理想情况下无需拒绝；实际使用跳蛙等离散积分会有 $O(\epsilon^2)$ 能量误差，需要 MH 修正以保持精确平稳分布。时间可逆还要求积分结束时翻转动量或正确设计路径。
4. **诊断题**：四条链的 $\hat R=1.004$、总 ESS 约 2000，但后验均值在不同运行间不稳定，且后验预测检查显示模拟数据缺少观测数据中的离群点。可能原因是什么？下一步怎么做？  
   *要点*：先怀疑模型错配/缺失结构（后验预测检查异常）或链只探索了单一众数/多峰、预热或几何问题；检查轨迹与散度、多起点、先验预测、模拟校准（SBC），用后验预测检查比较不同模型；不要仅凭 R-hat/ESS 宣布收敛；模型错配时增加迭代不会修复。
5. **设计题**：一个 50 组层次 logistic 模型用 NUTS 采样出现较多散度，部分组样本少导致参数接近边界。你会如何诊断和修复？  
   *要点*：先检查非中心化参数化（$\theta_j=\mu+\tau z_j$，$z_j\sim N(0,1)$）、尺度标准化、弱信息先验与组间方差 $\tau$ 的边界；增大目标接受率/调整步长、增加预热、改进质量矩阵；检查梯度与模型代码；概率积分与向量化提高效率；比较完全贝叶斯与经验贝叶斯/变分作为诊断；修复后重新检查散度、R-hat、ESS 与后验预测。

## 参考资料与覆盖检查

- Nicholas Metropolis, Arianna W. Rosenbluth, Marshall N. Rosenbluth, Augusta H. Teller, Edward Teller, *Equation of state calculations by fast computing machines*（1953）：Metropolis 算法原始论文（[metropolis-1953](source:metropolis-1953)）。
- W. Keith Hastings, *Monte Carlo sampling methods using Markov chains and their applications*（1970）：Metropolis–Hastings 推广（[hastings-1970](source:hastings-1970)）。
- Matthew D. Hoffman, Andrew Gelman, *The No-U-Turn Sampler: Adaptively Setting Path Lengths in Hamiltonian Monte Carlo*（2014）：HMC 路径长度自适应与 NUTS（[hoffman-2014-nuts](source:hoffman-2014-nuts)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: Advanced Topics*（2023）：MCMC、HMC/NUTS、诊断与高维推断（[murphy-pml2](source:murphy-pml2)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026，预印本）：不确定性方法与度量（[uncertainty-uq-2026](source:uncertainty-uq-2026)）。
- Sebastian Farquhar et al., *Detecting hallucinations in large language models using semantic entropy*（*Nature*，2024，同行评议）：采样输出不确定性（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① 平稳分布、细致平衡与混合时间——见“定义”“推导 1”、例 1、例 4；② Metropolis–Hastings 接受率与提议分布——见“推导 2”、伪代码与例 2；③ Gibbs 采样与条件共轭结构——见“推导 3”与二元正态自相关计算；④ HMC/NUTS 的哈密顿动力学与自适应路径——见“推导 4、5”、图 1、例 3 与复杂度表；⑤ 收敛诊断、有效样本量、预热与偏差-方差——见“推导 6”、R-hat 计算与诊断表。边界：马尔可夫链混合与谱隙的严格证明见 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)；后验的定义与模型比较见 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)；优化近似路线见 [变分推断、ELBO 与黑盒变分](unit:fnd.ml.bayes.vi)；隐变量生成模型中的 MCMC 训练见 [能量模型、Hopfield 网络与生成建模统一视角](unit:fnd.dl.generative.ebm)，序列 HMM 的前向-后向精确推断见 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)；本单元只处理采样计算，不重复这些主题。
