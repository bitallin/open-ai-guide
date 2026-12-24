---
uid: fnd.dl.diffusion.score
kind: unit
title: 去噪分数匹配、Score SDE 与概率流 ODE
description: 从数据对数密度的梯度出发推导去噪分数匹配、噪声预测与 score 的对应，以及 Fokker–Planck 方程下的逆向 SDE 和概率流 ODE，建立离散扩散与连续时间生成理论的桥梁。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

扩散模型的前向过程写出闭式高斯后，训练为何不必显式计算数据似然？答案藏在**分数函数**（score）里：$s(x)=\nabla_x\log p(x)$ 只依赖对数密度的梯度，归一化常数（配分函数）取对数后求梯度就消失。理论上只要估计 $s(x)$，就能用 Langevin 动力学从任意初值走到高密度区域；但直接在数据分布上做分数匹配会遇到数据流形低维、低密度区梯度估计不准的问题。

本单元要解决四个矛盾：第一，如何避免显式计算 $p(x)$ 与配分函数；第二，如何在低密度区稳定估计 score；第三，离散时间 DDPM 的噪声预测与连续时间 score 如何精确对应；第四，前向 SDE 的逆过程与保持边缘分布的确定性 ODE 是什么关系。这些问题的答案统一了 DDPM、NCSN、Score SDE 与 DDIM，也是流匹配中速度—分数对偶的起点。

学完应能：

- 写出 score、分数匹配目标与去噪分数匹配目标，并解释为什么要对多个噪声尺度训练；
- 推导 score matching 的免配分函数形式，以及去噪分数匹配的最优解是含噪分布 $q_\sigma$ 的 score；
- 从 DDPM 的噪声预测推出 $s_\theta(x_t,t)=-\varepsilon_\theta(x_t,t)/\sqrt{1-\bar\alpha_t}$，并用 Tweedie 公式反推 $x_0$ 的条件期望；
- 写出 VP/VE 前向 SDE、由 Fokker–Planck 方程推导逆向 SDE，并说明概率流 ODE 为何保持相同边缘分布；
- 比较退火 Langevin、逆向 SDE、概率流 ODE 的采样行为、随机性与误差来源。

先修：[前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) 中的高斯边缘与 ELBO，[随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic) 中的马尔可夫链、Fokker–Planck 与 SDE 接口，以及 [微积分与最优化基础](topic:fnd.math.calculus) 中的分部积分与梯度恒等式。跨主题的 [能量模型、Hopfield 网络与生成建模统一视角](unit:fnd.dl.generative.ebm) 从能量 $E=-\log p$ 角度解释同样的 score 恒等式，本单元只承担扩散侧推导。

## 先修与直觉

把概率密度想象成地形，score 是“最陡上坡方向”：在数据密集处附近指向更高密度，在低密度区则把粒子推回数据区域。Langevin 采样 $x_{k+1}=x_k+\frac{\eta}{2}\nabla_x\log p(x_k)+\sqrt{\eta}\,z_k$ 在精确 score 下收敛到 $p$；问题在于真实数据的 $p(x)$ 往往是低维流形上的测度，直接算 $\log p$ 没有意义，低密度区的经验估计也很噪声大。

扩散的解法是**先给数据加不同强度的高斯噪声**，得到光滑的含噪分布 $q_\sigma(x)=\int p(y)\mathcal N(x;y,\sigma^2I)\,dy$。加噪后支撑铺满全空间，score 处处有定义，而且可以利用“加噪—去噪”的监督关系学习：给定带噪样本 $x$，理想去噪器预测的条件均值 $D(x)=\mathbb E[y\mid x]$ 与 score 满足 $s_\sigma(x)=(D(x)-x)/\sigma^2$。这解释了为什么 DDPM 学“预测噪声”其实等价于学 score：噪声标签就是去噪方向。

直觉的边界：score 不是概率密度，只确定 $p$ 到常数倍；单个噪声尺度上的 score 只适用该尺度，不同尺度的估计必须一致，退火 Langevin 才能工作；若 score 网络只是任意向量场而非某个密度的梯度，动力学不一定收敛到正确分布。

<figure class="theory-figure">
<svg viewBox="0 0 700 160" role="img" aria-labelledby="score-flow-title score-flow-desc" xmlns="http://www.w3.org/2000/svg">
<title id="score-flow-title">score 场、退火 Langevin 与概率流 ODE</title>
<desc id="score-flow-desc">左侧用箭头表示指向高密度区域的对数密度梯度场；中间是从高噪声到低噪声的退火 Langevin 随机轨迹；右侧是同一前向 SDE 对应的确定性概率流 ODE 轨迹。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="86" y="22" text-anchor="middle" fill="#586779">score 场 ∇ log p_t(x)</text>
<text x="330" y="22" text-anchor="middle" fill="#586779">退火 Langevin（随机）</text>
<text x="570" y="22" text-anchor="middle" fill="#586779">概率流 ODE（确定）</text>
<circle cx="86" cy="88" r="48" fill="#eef5f2" stroke="#9bb8ae"/>
<circle cx="86" cy="88" r="8" fill="#057465"/>
<path d="M32 108 L68 92 M28 72 L68 84 M108 48 L94 78 M140 92 L106 92 M118 130 L96 102 M52 136 L76 102" stroke="#057465" stroke-width="1.5" marker-end="url(#score-arrow)"/>
<path d="M250 120 L280 110 L300 112 L320 96 L350 92 L380 78" fill="none" stroke="#a06a1b" stroke-width="1.8" stroke-dasharray="4 3"/>
<circle cx="250" cy="120" r="4" fill="#a06a1b"/><circle cx="380" cy="78" r="5" fill="#057465"/>
<text x="312" y="146" text-anchor="middle" fill="#586779">从大噪声到小噪声逐步注入随机项</text>
<path d="M500 120 C 530 118, 540 96, 565 96 C 590 96, 604 82, 625 78" fill="none" stroke="#057465" stroke-width="1.8"/>
<circle cx="500" cy="120" r="4" fill="#a06a1b"/><circle cx="625" cy="78" r="5" fill="#057465"/>
<text x="562" y="146" text-anchor="middle" fill="#586779">相同边缘 p_t，轨迹唯一</text>
</g>
<defs><marker id="score-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker></defs>
</svg>
<figcaption>

图 1：score 指向高密度区域；退火 Langevin 从大噪声尺度逐级降到小噪声尺度并用随机步细调；概率流 ODE 用确定性速度场生成同一族边缘分布。

</figcaption>
</figure>

## 定义、符号与假设

**定义（score 函数与分数匹配）。** 对 $\mathbb R^d$ 上可微密度 $p(x)>0$，其 score 为

$$
s_p(x)=\nabla_x\log p(x)=\frac{\nabla_x p(x)}{p(x)}.
$$

给定模型分布 $q_\theta(x)$（可归一化或只差常数），**显式分数匹配**目标为

$$
J_{\mathrm{ESM}}(q_\theta\|p)=\frac12\mathbb E_{p(x)}\left[\|s_q(x;\theta)-s_p(x)\|^2\right].
$$

它依赖未知的 $s_p(x)$，无法直接优化。

**积分恒等式与免配分函数目标。** 在 $p$ 光滑、边界衰减（分部积分无边界项）假设下，

$$
\mathbb E_p[\|s_\theta\|^2]
=\int p(x)\|\nabla\log q_\theta\|^2dx,\qquad
\mathbb E_p\langle s_\theta,s_p\rangle
=\int \nabla\log q_\theta\cdot\nabla p\,dx
=-\int p\,\Delta\log q_\theta\,dx.
$$

因此

$$
J_{\mathrm{ESM}}
=\frac12\mathbb E_p\left[\|\nabla\log q_\theta\|^2+2\Delta\log q_\theta\right]+\text{const},
$$

其中 $\Delta=\sum_i\partial_{x_i}^2$ 是 Laplacian。右端只需求 $q_\theta$ 的对数密度导数，不需要 $p$ 的未知归一化常数。该目标要求密度二阶可微且边界条件成立；对离散数据或非光滑密度不能直接使用。

**去噪分数匹配。** 设含噪分布

$$
q_\sigma(x)=\int p(y)\,\mathcal N(x;y,\sigma^2I)\,dy,
$$

并假设观测到的噪声样本来自 $q_\sigma$。**去噪分数匹配**目标把真实 score 替换为噪声条件 score：

$$
J_{\mathrm{DSM}}(\theta)
=\mathbb E_{y\sim p,\,x\sim q_\sigma(x\mid y)}\left\|s_\theta(x)-\nabla_x\log q_\sigma(x\mid y)\right\|^2,
$$

其中 $q_\sigma(x\mid y)=\mathcal N(x;y,\sigma^2I)$，$\nabla_x\log q_\sigma(x\mid y)=-(x-y)/\sigma^2$。在正则条件下，$J_{\mathrm{DSM}}$ 与 $J_{\mathrm{ESM}}$ 只差一个与 $\theta$ 无关的常数。

**多尺度与退火 Langevin。** 选几何级数的噪声水平 $\sigma_1>\sigma_2>\cdots>\sigma_L>0$，用加权目标

$$
L(\theta)=\sum_{l=1}^L\lambda(\sigma_l)\,
\mathbb E_{y,x_l}\left\|s_\theta(x_l,l)+\frac{x_l-y}{\sigma_l^2}\right\|^2,
$$

其中 $x_l=y+\sigma_l\xi$，$y\sim p$，$\xi\sim\mathcal N(0,I)$。采样时从最大噪声水平开始，对 $l=L,\dots,1$ 执行多步 Langevin（步长 $\eta_l$ 常按 $\sigma_l^2$ 缩放）：

$$
x\leftarrow x+\frac{\eta_l}{2}s_\theta(x,l)+\sqrt{\eta_l}\,z,\qquad z\sim\mathcal N(0,I).
$$

这就是 [Song & Ermon 2019](source:song-2019-ncsn) 的噪声条件分数网络（NCSN）与退火 Langevin 的核心。

**连续时间前向 SDE 与逆过程。** 一般前向 SDE 写成

$$
dx=f(x,t)\,dt+g(t)\,dw,
$$

其中 $w$ 是标准 Wiener 过程。VP-SDE 取 $f(x,t)=-\frac12\beta(t)x$、$g(t)=\sqrt{\beta(t)}$；VE-SDE 取 $f(x,t)=0$、$g(t)=\sqrt{\frac{d}{dt}\sigma^2(t)}$。设 $p_t(x)$ 是时刻 $t$ 的边缘密度，**Fokker–Planck 方程**为

$$
\frac{\partial p_t}{\partial t}
=-\nabla\cdot(f(x,t)p_t)+\frac12 g(t)^2\Delta p_t.
$$

对应的**逆向 SDE**（从 $T$ 向 $0$ 积分）为

$$
dx=\big[f(x,t)-g(t)^2\nabla_x\log p_t(x)\big]dt+g(t)\,d\bar w,
$$

**概率流 ODE** 为

$$
\frac{dx}{dt}=f(x,t)-\frac12 g(t)^2\nabla_x\log p_t(x).
$$

这两个过程的边缘分布都满足同一 Fokker–Planck 方程，因而在理想条件下给出相同的 $p_t$；区别在于随机性、轨迹和采样器误差。

**符号与假设清单。** $p$ 为数据分布，$q_\sigma$ 为含噪分布，$s_\theta$ 为参数化 score 网络，$D_\theta$ 为去噪器，$\varepsilon_\theta$ 为 DDPM 噪声预测；$\sigma$ 或 $t$ 表示噪声尺度；$w,\bar w$ 是独立 Wiener 过程；所有梯度与 Laplacian 对 $x$ 计算。连续时间推导假设 $p_t$ 足够光滑、衰减足够快、SDE 解存在且 Fokker–Planck 方程有唯一解；实际数据流形、离散像素与非紧支撑需要用高斯平滑近似处理。

## 推导：从分数匹配到概率流 ODE

### 1. 免配分函数目标的分部积分

对固定 $\theta$，记 $h(x)=\log q_\theta(x)$。展开

$$
J_{\mathrm{ESM}}
=\frac12\mathbb E_p[\|\nabla h\|^2]-\mathbb E_p[\nabla h\cdot\nabla\log p]+\frac12\mathbb E_p[\|\nabla\log p\|^2].
$$

最后一项与 $\theta$ 无关。中间项用 $\nabla\log p=\nabla p/p$ 与分部积分：

$$
\mathbb E_p[\nabla h\cdot\nabla\log p]
=\int \nabla h\cdot\nabla p\,dx
=-\int p\,\nabla\cdot\nabla h\,dx
=-\mathbb E_p[\Delta h].
$$

代入即得 $J_{\mathrm{ESM}}=\frac12\mathbb E_p[\|\nabla h\|^2+2\Delta h]+\text{const}$。因为 $q_\theta$ 的对数梯度不依赖归一化常数，若 $q_\theta=Z_\theta^{-1}\tilde q_\theta$，$\nabla\log q_\theta=\nabla\log\tilde q_\theta$，配分函数自动消失。边界项为零是前提：如果 $p$ 在边界有非零通量或 $q_\theta$ 在边界不衰减，分部积分会产生额外项，score matching 目标就会偏差。

### 2. 去噪分数匹配为什么成立

记 $q_\sigma(x\mid y)$ 为加噪核，$q_\sigma(x)=\int p(y)q_\sigma(x\mid y)dy$。由贝叶斯公式，$p(y\mid x)=p(y)q_\sigma(x\mid y)/q_\sigma(x)$。对任意 $x$，

$$
\nabla_x\log q_\sigma(x)
=\frac{\nabla_x q_\sigma(x)}{q_\sigma(x)}
=\frac{\int p(y)\nabla_x q_\sigma(x\mid y)dy}{q_\sigma(x)}
=\int p(y\mid x)\nabla_x\log q_\sigma(x\mid y)dy
=\mathbb E_{y\mid x}[\nabla_x\log q_\sigma(x\mid y)].
$$

这说明含噪分布的真实 score 恰好是条件 score 的后验期望。现在展开 $J_{\mathrm{DSM}}$：

$$
\begin{aligned}
J_{\mathrm{DSM}}
&=\mathbb E_{x\sim q_\sigma}\|s_\theta(x)\|^2
-2\mathbb E_{x\sim q_\sigma}\left\langle s_\theta(x),\mathbb E_{y\mid x}[\nabla\log q_\sigma(x\mid y)]\right\rangle
+\text{const}\\
&=\mathbb E_{x\sim q_\sigma}\|s_\theta(x)\|^2
-2\mathbb E_{x\sim q_\sigma}\langle s_\theta(x),s_{q_\sigma}(x)\rangle+\text{const}\\
&=J_{\mathrm{ESM}}(q_\theta\|q_\sigma)+\text{const}.
\end{aligned}
$$

第一行用了 $x$ 边缘相同，关键步骤是用上面的后验期望恒等式把条件 score 换成边缘 score。于是最小化 $J_{\mathrm{DSM}}$ 的最优解 $s_{\theta^*}(x)=s_{q_\sigma}(x)$。注意常数取决于 $\sigma$ 与数据，虽不影响该 $\sigma$ 下的最优参数，却会影响不同 $\sigma$ 之间的损失权重比较。

代入高斯条件 score：

$$
\nabla_x\log q_\sigma(x\mid y)=-\frac{x-y}{\sigma^2},\qquad
J_{\mathrm{DSM}}=\mathbb E\left\|s_\theta(x)+\frac{x-y}{\sigma^2}\right\|^2.
$$

若定义 $\hat y(x)=x+\sigma^2 s_\theta(x)$，这就是 $\sigma^{-4}\mathbb E\|\hat y(x)-y\|^2$ 的缩放形式；因此最小二乘最优的 $s_\theta$ 等于 $(D(x)-x)/\sigma^2$，其中 $D(x)=\mathbb E[y\mid x]$ 是理想去噪器。这就是 [Vincent 2011 关于去噪自编码器与 score matching 联系](source:vincent-2011-denoising) 的核心恒等式，也是扩散模型“去噪即学 score”的数学依据。

### 3. DDPM 噪声预测与 score 的精确对应

取 DDPM 的闭式边缘 $q_t(x_t\mid x_0)=\mathcal N(\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I)$。对任意 $x_t$，固定 $t$ 时记 $\sigma_t^2=1-\bar\alpha_t$。由上一节，(条件) score 为

$$
\nabla_{x_t}\log q_t(x_t\mid x_0)
=-\frac{x_t-\sqrt{\bar\alpha_t}x_0}{1-\bar\alpha_t}
=-\frac{\varepsilon}{\sqrt{1-\bar\alpha_t}}.
$$

边缘 score 是后验条件 score 的期望：

$$
\nabla_{x_t}\log q_t(x_t)
=\mathbb E_{x_0\mid x_t}\left[-\frac{x_t-\sqrt{\bar\alpha_t}x_0}{1-\bar\alpha_t}\right]
=-\frac{\varepsilon_\theta^*(x_t,t)}{\sqrt{1-\bar\alpha_t}},
$$

若网络训练到最优，$\varepsilon_\theta(x_t,t)\approx\mathbb E[\varepsilon\mid x_t]$，于是

$$
\boxed{s_\theta(x_t,t)=-\frac{\varepsilon_\theta(x_t,t)}{\sqrt{1-\bar\alpha_t}}}.
$$

反过来，由 score 可恢复条件均值。**Tweedie 公式**（高斯族情形）为

$$
\mathbb E[x_0\mid x_t]
=\frac{x_t+(1-\bar\alpha_t)\nabla_{x_t}\log q_t(x_t)}{\sqrt{\bar\alpha_t}}
=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta(x_t,t)}{\sqrt{\bar\alpha_t}}
=:\hat x_0(x_t,t).
$$

推导：把 $x_0\mid x_t$ 的后验写成 $q(x_0)q_t(x_t\mid x_0)/q_t(x_t)$，对 $x_t$ 求导并利用高斯条件 score；或直接用重参数化，把条件期望写为 $x_t$ 与噪声后验均值的线性组合。Tweedie 公式显示 $\hat x_0$ 与 $\varepsilon_\theta$ 完全等价，也说明 score 在 $t\to T$ 时方差 $1-\bar\alpha_t$ 较大，将 $\varepsilon_\theta$ 除以 $\sqrt{1-\bar\alpha_t}$ 会放大误差；因此网络直接预测噪声而不是显式预测 score 往往更稳定。

### 4. Fokker–Planck 与逆向 SDE

前向 SDE $dx=f\,dt+g\,dw$ 对应 Fokker–Planck 方程：

$$
\partial_t p_t=-\nabla\cdot(f p_t)+\frac12 g^2\Delta p_t.
$$

现在定义反向时间过程。令 $q_\tau(x)=p_{T-\tau}(x)$，$\tau\in[0,T]$。则

$$
\partial_\tau q_\tau=-\partial_t p_t\big|_{t=T-\tau}
=\nabla\cdot(f p_t)-\frac12 g^2\Delta p_t.
$$

希望找到从 $x_T\sim p_T$ 出发、边缘为 $q_\tau$ 的 SDE $dx=\tilde f\,d\tau+g\,d\bar w$，其 Fokker–Planck 为

$$
\partial_\tau q_\tau=-\nabla\cdot(\tilde f q_\tau)+\frac12 g^2\Delta q_\tau.
$$

取 $\tilde f=-f+g^2\nabla\log q_\tau$，则

$$
-\nabla\cdot(\tilde f q_\tau)
=\nabla\cdot(fq_\tau)-\nabla\cdot(g^2\nabla q_\tau)
=\nabla\cdot(fq_\tau)-g^2\Delta q_\tau.
$$

加上 $\frac12 g^2\Delta q_\tau$ 后得到 $\nabla\cdot(fq_\tau)-\frac12 g^2\Delta q_\tau$，与上面一致。因此逆向 SDE 为

$$
dx=\big[f(x,t)-g(t)^2\nabla_x\log p_t(x)\big]dt+g(t)\,d\bar w.
$$

推导只验证了 Fokker–Planck 方程层面的边缘一致性；严格结论还需 SDE 解的唯一性、$\nabla\log p_t$ 的正则性以及时间反演测度的绝对连续性。若 score 估计有偏，逆向 SDE 不再保持真实边缘，误差会随积分累积。

### 5. 概率流 ODE 为什么保持边缘

考虑确定性流 $\dot x=\tilde v(x,t)$，其连续性方程为 $\partial_t p_t+\nabla\cdot(p_t\tilde v)=0$。取

$$
\tilde v(x,t)=f(x,t)-\frac12 g(t)^2\nabla_x\log p_t(x),
$$

则

$$
\nabla\cdot(p_t\tilde v)
=\nabla\cdot(f p_t)-\frac12 g^2\nabla\cdot(p_t\nabla\log p_t)
=\nabla\cdot(f p_t)-\frac12 g^2\Delta p_t.
$$

代入连续性方程得 $\partial_t p_t=-\nabla\cdot(f p_t)+\frac12 g^2\Delta p_t$，正是前向 Fokker–Planck 方程。因此该 ODE 与 SDE 在所有时刻有相同的边缘 $p_t$。直观上，SDE 的扩散项把质量向各方向抹开，而概率流 ODE 用漂移项精确补偿这种抹开，只保留确定性输运。若用流量匹配（flow matching）的语言，$\tilde v$ 正是连接 $p_0$ 与 $p_T$ 的概率路径速度场；与 DDPM 路径比较可得 $\tilde v$ 与 $v$ 预测的等价关系。

### 6. 与 DDPM/DDIM 的对应

在 VP 情形，$f=-\frac12\beta(t)x$、$g^2=\beta(t)$，连续化后的离散更新与 DDPM 的祖先采样一致；而 DDIM 的确定性更新正是上式概率流 ODE 的一阶离散（见 [采样器单元](unit:fnd.dl.diffusion.sampling)）。把 DDPM 噪声预测代入 score：

$$
s_\theta(x_t,t)=-\frac{\varepsilon_\theta(x_t,t)}{\sqrt{1-\bar\alpha_t}},
$$

得到将噪声网络转为 score SDE/ODE 采样器的接口。反过来，若用连续时间 score 训练，离散化为高斯噪声水平即可得到 DDPM/NCSN 的噪声预测损失。两者的训练目标只差噪声调度与时间参数化。

## 算法、机制与复杂度

**训练（多噪声去噪分数匹配）。** 输入数据、噪声水平集合 $\{\sigma_l\}$、网络 $s_\theta(x,\sigma)$。

```text
输入: 数据 p, 噪声水平 σ_1>...>σ_L, 网络 s_θ, 权重 λ_l
for 每次更新:
    y ~ p,  l ~ 离散分布,  ξ ~ N(0,I)
    x ← y + σ_l ξ
    目标 score ← -(x - y) / σ_l²
    损失 ← λ_l * ||s_θ(x, σ_l) - 目标 score||²
    θ ← θ - η ∇_θ 损失
```

若使用 DDPM 形式，等价写法是采样 $t$、$x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\varepsilon$ 并回归 $\varepsilon$，再通过 $s_\theta=-\varepsilon_\theta/\sqrt{1-\bar\alpha_t}$ 转换。每次迭代只需一次网络前向与反向，复杂度由网络与维度 $d$ 决定；多噪声目标无需对数据似然求值，也不用求 Jacobian 或 Laplacian（因为用了去噪分数匹配的等价形式）。

**采样（三种机制）。**

```text
A. 退火 Langevin:
   x ~ 先验 (如 N(0, σ_L² I))
   for l = L..1:
       for k = 1..K_l:
           z ~ N(0,I)
           x ← x + (η_l/2) s_θ(x,σ_l) + sqrt(η_l) z
   return x

B. 逆向 SDE:
   x ~ p_T
   for t = T..0 (反向步长 Δt):
       z ~ N(0,I)
       x ← x + [f(x,t) - g(t)² s_θ(x,t)] Δt + g(t) sqrt(|Δt|) z

C. 概率流 ODE:
   x ~ p_T
   用 Euler/Heun/RK 等求解 dx/dt = f(x,t) - (1/2)g(t)² s_θ(x,t)
   从 t=T 积分到 t=0（时间反向时注意符号）
   return x
```

三种方式的共同计算瓶颈都是每步一次（或高阶求解器每步多次）score 网络评估；A 额外需要退火调度与每层步数 $K_l$，B 每步有随机噪声、轨迹不唯一，C 确定性且可用高阶 ODE 求解器减少函数评估次数。空间复杂度通常为 $\mathcal O(B\cdot C_{\text{net}})$，与使用 DDPM 采样相同；若要精确似然，概率流 ODE 需同时积分迹（瞬时变量变换）或使用 Hutchinson 估计，成本显著上升。

## 手算示例：一维高斯上的分数匹配与采样

设 $p$ 是标准高斯 $\mathcal N(0,1)$。先取单个噪声水平 $\sigma=1$，则 $q_\sigma=\mathcal N(0,2)$，其真实 score 为

$$
s_{q_\sigma}(x)=-\frac{x}{2}.
$$

在 $x=2$ 处，真实 score 为 $-1$。若观测到噪声点 $x=2$，由高斯去噪公式

$$
D(x)=\mathbb E[y\mid x]=x\frac{1}{1+\sigma^2}=\frac{x}{2}=1,\qquad
s_{q_\sigma}(x)=\frac{D(x)-x}{\sigma^2}=\frac{1-2}{1}=-1.
$$

若模型输出 $s_\theta(2)=0.5$，它在 $\sigma=1$ 下的平方误差是 $(0.5-(-1))^2=2.25$；注意这不是对数据 $p$ 的误差，而是对含噪分布 $q_\sigma$ 的误差，因此不同 $\sigma$ 的损失数值不能直接跨尺度比较。再取 $\sigma=0.5$，$q_\sigma=\mathcal N(0,1.25)$，在 $x=2$ 处 $s=-2/1.25=-1.6$，$D=2/1.25=1.6$；同一位置的 score 随噪声尺度变化，这解释了单尺度模型无法覆盖全部噪声水平。

**与 DDPM 参数的对应。** 取 $\bar\alpha_t=0.72$，则 $1-\bar\alpha_t=0.28$、$\sqrt{1-\bar\alpha_t}=0.5292$。若 $x_0=1$、观测 $x_t=0.5$，实现的噪声为

$$
\varepsilon=\frac{0.5-\sqrt{0.72}}{0.5292}
=\frac{0.5-0.8485}{0.5292}=-0.6586.
$$

由 $s=-\varepsilon/\sqrt{1-\bar\alpha_t}$ 得

$$
s(0.5)=\frac{0.6586}{0.5292}=1.2446.
$$

也可直接用条件高斯算：均值 $0.8485$、方差 $0.28$，score $=-(0.5-0.8485)/0.28=1.2446$。再验证 Tweedie：

$$
\hat x_0=\frac{x_t+(1-\bar\alpha_t)s}{\sqrt{\bar\alpha_t}}
=\frac{0.5+0.28\times1.2446}{0.8485}=1.000.
$$

**Langevin 一步的数值。** 设当前 $x=2$、$\sigma=1$、步长 $\eta=0.1$、随机数 $z=0.5$。则

$$
x' =2+\frac{0.1}{2}\times(-1)+\sqrt{0.1}\times0.5
=2-0.05+0.1581=2.1081.
$$

注意随机项可以使样本暂时远离高密度区；Langevin 依赖多步平均与退火，单步并不保证降低能量。若 score 估计错误为 $\hat s=0$，则漂移项消失，只剩扩散，样本会扩散到 $x=2+\sqrt{0.1}\times0.5$ 附近而不是被拉回。

## 变体、比较与权衡

| 方法 | 学什么 | 是否需配分函数/Laplacian | 采样方式 | 主要局限 |
| --- | --- | --- | --- | --- |
| 显式分数匹配 | $s_\theta=\nabla\log q_\theta$ 对齐 $s_p$ | 需 $s_p$ 或 Jacobian；显式形式通常不可直接算 | 配合 Langevin | 真实数据 score 不可得，低密度区估计差 |
| 去噪分数匹配（单尺度） | $s_\theta(x)$ 对齐 $-(x-y)/\sigma^2$ | 不需要 Laplacian 与 $Z$ | Langevin | 单尺度覆盖不足，数据流形外误差大 |
| 多尺度 DSM / NCSN | $s_\theta(x,\sigma_l)$ 各尺度 | 不需要 | 退火 Langevin | 尺度调度与权重敏感；采样慢 |
| DDPM 噪声预测 | $\varepsilon_\theta(x_t,t)$ | 只需 MSE 回归 | 祖先采样或反向 SDE/ODE | 离散时间、权重与调度；$t\to0$ 数值 |
| Score SDE | 连续时间 $s_\theta(x,t)$ 或 $\varepsilon_\theta$ | 不需要显式配分函数 | 逆向 SDE 或概率流 ODE | 需要 SDE 数值积分、正则性假设 |

| 前向 SDE | $f(x,t)$ | $g(t)$ | 噪声尺度行为 | 常见用途 |
| --- | --- | --- | --- | --- |
| VP-SDE | $-\frac12\beta(t)x$ | $\sqrt{\beta(t)}$ | $x_t$ 保持在 $O(1)$ 方差 | 与 DDPM 路径一致，图像生成常用 |
| VE-SDE | $0$ | $\sqrt{\dot\sigma^2(t)}$ | 噪声方差随 $t$ 增大 | 与 NCSN 加噪一致，便于 score 分析 |
| Sub-VP-SDE | 修正 VP 方差 | 相应修正 | 方差更小、路径不同 | 在某些似然/样本权衡下更好 |

**SDE 采样与 ODE 采样的取舍。** 逆向 SDE 保留随机性，通常样本多样性更好，但需要离散化修正与随机误差控制；概率流 ODE 确定性、可复用高阶求解器与自适应步长，便于似然计算，但在某些数据集上可能生成过于“平均”的样本。两者共享同一 score，可在 [采样器单元](unit:fnd.dl.diffusion.sampling) 中与 DDIM、EDM 对照。

## 成立条件、反例、误区与局限

1. **“score 就是概率密度。”** 错。score 只确定密度到常数倍；反过来，给定任意向量场不一定存在标量势 $\log p$ 使其为梯度。若 $\nabla\times s_\theta\neq0$（在 $d>1$ 时），它不能是任何概率密度的 score，可能仍让 Langevin 产生看似合理的样本，但失去概率解释与大尺度正确性。正则化、多尺度一致性或使用 score 结构约束可缓解。
2. **“分数匹配不需要任何边界假设。”** 分部积分要求边界项消失；若数据分布有紧支撑边界、密度在边界不衰减，或 $q_\theta$ 在边界不光滑，免配分函数目标会产生边界项偏差。连续时间 SDE 推导还假设 $p_t$ 光滑、正密度与唯一弱解；低维流形上 $t=0$ 处不成立，需把 $t>0$ 或加噪后的分布作为对象。
3. **“去噪分数匹配直接恢复了数据分布 $p$。”** 它恢复的是特定噪声尺度下的含噪分布 $q_\sigma$；要恢复 $p$，需要让 $\sigma\to0$ 的极限、并满足噪声尺度覆盖与去噪器一致性。只用单一 $\sigma$ 的 DSM 模型在远小于 $\sigma$ 的尺度上不可信；这正是 NCSN 要多尺度、扩散需要连续调度的原因。
4. **“DDPM 训练的是 score 或似然，不是噪声。”** 在最优解与正确缩放下三者可以互相换算，但训练目标本身是回归噪声/去噪器，不是显式似然；网络输出受限、时间参数化与损失权重都会使这种等价只在“最优的约束类”下成立。直接把 $\varepsilon_\theta$ 当作 score 用而未除 $\sqrt{1-\bar\alpha_t}$，会得到错误的漂移尺度。
5. **“逆向 SDE 就是把前向 SDE 的漂移取负。”** 错。除以漂移取负，还需加上 score 修正项 $g^2\nabla\log p_t$（并且时间方向反转）。忽略该项会使前向加噪过程继续扩散而无法去噪。
6. **“概率流 ODE 与逆向 SDE 产生同一批样本。”** 二者有相同边缘分布，但耦合不同：给定同一个噪声初值，ODE 轨迹是确定的，SDE 每次随机；因此单样本和条件路径不同。只有在分布意义下边缘相同，不能说采样结果逐一对应。
7. **“score 网络可以任意参数化，不需要一致性。”** 实践中 $s_\theta(x,\sigma)$ 是黑箱；若不同 $\sigma$ 的估计不一致（例如在交叉项处拼接不连续），退火 Langevin 或 SDE 积分会在尺度切换处产生伪影。时间嵌入、噪声条件化与 $\sigma$ 的连续参数化正是为此。
8. **“VE 与 VP 只是缩放差异，可随意替换。”** 它们定义不同的前向路径、边界（$t=0$ 时 VE 仍有非零噪声）与似然行为；在固定 $T$ 下终端先验与信噪比不同。实际替换需要重新匹配调度、尺度与损失权重。

## 前沿与开放问题

- **连续时间理论、几何与统一视角。** [Song et al. 2021](source:song-2021-sde)（ICLR 2021，同行评议）建立了 score SDE、逆向 SDE、概率流 ODE 与 DDIM 的统一框架；[Mirafzali & Marinescu 2026 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 2026 预印本](source:unified-diffusion-view-2026)（两者均为 2026 年预印本）从几何、随机分析与测度论角度梳理 score、扩散与流匹配的现代表述。**仍需注意**：预印本的统一讨论多聚焦理论结构，关于非光滑数据、奇异流形与有限样本的严格收敛结果仍不完整。
- **去噪与 score 的有限数据误差。** 去噪分数匹配把问题变成监督回归，但高维数据下网络泛化误差、噪声尺度覆盖、不同 $\sigma$ 的损失权重如何共同决定 score 估计误差，仍缺少精细理论。2024 年的 [Flow Matching Guide and Code](source:flow-matching-guide-2024)（预印本技术指南）从更一般的概率路径角度重新审视速度场/score 回归，说明训练目标的选择（路径、权重、时间采样）不仅影响收敛速度，也影响样本几何；其统一表述如何在有限样本与真实模型中取舍仍是开放问题。
- **Score 估计与采样器的交互。** 概率流 ODE 可以用高阶求解器减小离散误差，但 score 误差会被积分放大；逆向 SDE 的随机性可以“纠正”部分 score 偏差，却带来额外方差。如何区分 score 估计误差与离散化误差、在给定计算预算下自适应选择 SDE/ODE 或混合采样，是持续的研究方向。相关方法在 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling) 进一步展开。
- **离散数据、流形与可积性约束。** 语言 token、图结构等离散对象的 score 需要推广到离散状态空间或商空间；连续模型在低维流形上的 score 具有奇异性，需要扩散时间截断或热核正则化。如何在保持可计算性的同时保证 score 场可积、避免模式坍塌，仍是生成建模的开放问题。

## 自测与面试追问

1. **概念题**：为什么最小化 score matching 不需要知道数据分布 $p(x)$ 的归一化常数？给出分部积分目标。  
   *要点*：$\nabla\log p=\nabla p/p$ 消去 $Z$；展开 $J$ 并用分部积分把含 $\nabla\log p$ 的交叉项变成 $-\mathbb E_p[\Delta\log q_\theta]$，只依赖模型 $\log q_\theta$ 的一、二阶导数与数据样本；但需要边界项为零。
2. **推导题**：证明去噪分数匹配目标的最优解是 $q_\sigma(x)=\int p(y)\mathcal N(x;y,\sigma^2I)dy$ 的 score。  
   *要点*：$q_\sigma$ 的 score 等于条件 score 的后验期望；展开 $J_{\mathrm{DSM}}$，与 $J_{\mathrm{ESM}}(q_\theta\|q_\sigma)$ 只差常数；高斯条件 score 为 $-(x-y)/\sigma^2$。
3. **计算题**：设 $p=\mathcal N(0,1)$，$\sigma=1$，模型在 $x=2$ 输出 $s_\theta=0.2$，求该点对 $q_\sigma$ 的平方误差与理想去噪器输出。若再取 $\sigma=0.5$，同一 $x$ 的理想 score 是多少？  
   *要点*：$q_\sigma=\mathcal N(0,2)$，理想 score $=-1$，平方误差 $1.44$；$D=x/(1+\sigma^2)=1$。$\sigma=0.5$ 时 $q=\mathcal N(0,1.25)$，score $=-2/1.25=-1.6$；强调损失不能跨尺度直接比较。
4. **推导/应用题**：从 Fokker–Planck 方程说明逆向 SDE 为何含 $g^2\nabla\log p_t$，并解释概率流 ODE 为何去掉随机项仍能保持边缘。  
   *要点*：时间反演后 $\partial_\tau q_\tau=\nabla\cdot(fq)-\frac12g^2\Delta q$；取 $\tilde f=-f+g^2\nabla\log q$ 可匹配；ODE 取 $\tilde v=f-\frac12g^2\nabla\log q$，连续性方程产生相同的 $+\frac12g^2\Delta p$ 项。
5. **设计/比较题**：为什么 NCSN 需要多个噪声水平与退火 Langevin，而不是只训练一个 $\sigma$ 的 score？给出至少两个失效模式。  
   *要点*：单尺度 score 只在对应噪声尺度附近准确，无法处理数据流形小尺度几何与远离数据密度的区域；退火从大 $\sigma$ 到小 $\sigma$ 先用平滑 score 找到粗结构，再用小 $\sigma$ 细化；若尺度权重或调度不当，会停留在噪声尺度或无法收敛到数据流形。还要区分 score 估计误差与 Langevin/MCMC 混合时间误差。

## 参考资料与覆盖检查

- [Song & Ermon 2019](source:song-2019-ncsn)：噪声条件分数网络与退火 Langevin，NeurIPS 2019 同行评议。
- [Song et al. 2021](source:song-2021-sde)：Score SDE、逆向 SDE、概率流 ODE 与 DDIM 联系，ICLR 2021 同行评议。
- [Ho et al. 2020](source:ddpm-2020)：离散时间噪声预测目标与 score 对应的现代基础，NeurIPS 2020 同行评议。
- [Vincent 2011 关于去噪自编码器与 score matching 的联系](source:vincent-2011-denoising)：去噪与分数匹配的早期理论联系（Neural Computation 2011）。
- [Flow Matching Guide and Code](source:flow-matching-guide-2024)：2024 年预印本技术指南，用于延伸比较概率路径、速度场回归与扩散目标。

**覆盖检查。** 本单元对应知识数据要点：① score 函数与退火 Langevin——见定义、算法与手算示例；② 去噪分数匹配与去噪自编码器——见推导 1、2；③ 噪声预测参数化与 score 的对应——见推导 3 与手算示例；④ score SDE、Fokker–Planck 与逆向 SDE——见定义与推导 4；⑤ 概率流 ODE 与确定性采样——见推导 5、6 与比较表。边界说明：前向链与 ELBO 推导归 [前向扩散](unit:fnd.dl.diffusion.forward)；采样器的离散化、DDIM、EDM 与蒸馏归 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling)；条件 score 与 guidance 归 [条件生成与 CFG](unit:fnd.dl.diffusion.guidance)；能量模型一侧的 $E=-\log p$ 与 MCMC/对比散度归 [能量模型单元](unit:fnd.dl.generative.ebm) 及 [贝叶斯基础](unit:fnd.ml.bayes.foundations)，本单元不重复其算法推导。
