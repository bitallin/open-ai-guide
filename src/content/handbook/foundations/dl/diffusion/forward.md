---
uid: fnd.dl.diffusion.forward
kind: unit
title: 前向扩散、变分下界与闭式高斯转移
description: 从马尔可夫前向链出发推导高斯闭式边缘、逆向条件后验与 DDPM 变分下界，厘清时间加权 ELBO 与等权简化噪声损失的差别，并比较噪声、x0 与 v 参数化。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

自回归模型逐 token 采样、VAE 用单层隐变量压缩数据、GAN 依赖对抗博弈；扩散模型换了一条路线：**先构造一个已知的、逐步把数据变成噪声的前向过程，再学习如何一步步把噪声还原为数据**。这样做的代价是采样需要很多步，收益是训练目标可以写成一条清晰的变分下界，且不要求对抗判别器或可逆变换。理解扩散模型必须先把前向链、闭式边缘和变分下界这三件事算清楚，否则后面的 score、采样器与 guidance 都只是公式记忆。

本单元解决的具体问题是：固定前向分布 $q$ 后，为什么任意时刻的边缘 $q(x_t\mid x_0)$ 都是高斯？为什么逆向条件 $q(x_{t-1}\mid x_t,x_0)$ 也能写出闭式？变分下界如何精确分解为各时刻的 KL 项？神经网络的噪声预测目标与原始 ELBO 究竟哪里相同、哪里不同？

学完应能：

- 写出前向马尔可夫链与 $\beta_t$ 调度的定义，独立推导 $q(x_t\mid x_0)=\mathcal N(\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I)$；
- 用配方法推导逆向条件高斯 $q(x_{t-1}\mid x_t,x_0)$ 的均值与方差；
- 从 Jensen 不等式推出完整 ELBO，并说明 $L_T$、$L_{t-1}$、$L_0$ 各自对应什么，区分时间加权 ELBO 与 DDPM 的简化等权损失；
- 在噪声预测、$x_0$ 预测与 $v$ 预测之间换算，解释信噪比对参数化与数值稳定性的影响；
- 说明扩散模型是深层层级 VAE 的特例，以及离散时间链到连续时间 SDE 的对应关系。

先修：[生成模型基础](topic:fnd.dl.generative) 中的 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)、[概率论与统计推断](topic:fnd.math.probability) 中的 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 与 [贝叶斯条件化](unit:fnd.math.probability.bayes-conditioning)。对高斯分布、条件期望与 KL 散度不熟时，应先回到这些单元。

## 先修与直觉

把 $x_0$ 想成一幅图像，前向过程每步加上少量高斯噪声：起初仍能看出图像，随着 $t$ 增大，结构被逐步淹没，最终接近标准正态分布。每一步都很小，因此整条链是“慢扩散”；由于每步都是线性高斯，任意一步对 $x_0$ 的条件分布仍有闭式高斯表达。逆向时，单看 $x_t$ 无法知道原来的 $x_0$，但如果同时知道 $x_0$，中间状态 $x_{t-1}$ 的后验就是一个高斯；这正是扩散模型能构造逐时刻监督目标的根源。

另一个直觉是把扩散看成**多层 VAE**：$x_1,\dots,x_T$ 是隐变量，编码器 $q(x_{1:T}\mid x_0)$ 被固定为加噪链而不是学习的，解码器 $p_\theta(x_{0:T})$ 共享参数并由时间步 $t$ 条件化。VAE 的“编码器—解码器—ELBO”结构仍在，只是编码器不需要学习、每层隐变量与数据同维、后验通过 $x_0$ 变得易算。这个类比的边界是：扩散的 ELBO 通常不是紧的，且采样不是从单一隐变量一次解码，而是从 $x_T$ 逐步去噪。

直觉的适用边界：闭式高斯结论依赖“前向转移是线性高斯”与“各步独立加噪”；如果使用非高斯前向、离散状态加噪或数据被限制在低维流形上，闭式表达和 KL 形式都要改写。此外，神经网络参数化的逆向过程并不等于真实后验 $q(x_{t-1}\mid x_t)$，ELBO 之所以可算，是因为我们特意构造了同时依赖 $x_0$ 的条件后验。

<figure class="theory-figure">
<svg viewBox="0 0 700 170" role="img" aria-labelledby="fwd-chain-title fwd-chain-desc" xmlns="http://www.w3.org/2000/svg">
<title id="fwd-chain-title">前向加噪链与逆向去噪链</title>
<desc id="fwd-chain-desc">上方从左到右是数据分布逐步加噪到纯噪声的前向马尔可夫链；下方从右到左是神经网络参数化的逆向去噪链，每一步预测噪声并采样上一时刻。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="60" y="24" fill="#586779">前向 q(x_t | x_{t-1})：固定加噪</text>
<text x="60" y="150" fill="#586779">逆向 p_θ(x_{t-1} | x_t)：学习去噪</text>
<rect x="40" y="42" width="96" height="42" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="88" y="68" text-anchor="middle">x0 数据</text>
<rect x="186" y="42" width="96" height="42" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="234" y="68" text-anchor="middle">x1</text>
<rect x="332" y="42" width="96" height="42" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="380" y="68" text-anchor="middle">… x_t …</text>
<rect x="478" y="42" width="96" height="42" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="526" y="68" text-anchor="middle">x_{t-1}</text>
<rect x="606" y="42" width="70" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="641" y="68" text-anchor="middle">x_T</text>
<path d="M138 63 H184 M284 63 H330 M430 63 H476 M576 63 H604" stroke="#586779" stroke-width="1.6" marker-end="url(#fwd-arrow)"/>
<rect x="40" y="96" width="96" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="88" y="122" text-anchor="middle">x0</text>
<rect x="186" y="96" width="96" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="234" y="122" text-anchor="middle">x1</text>
<rect x="332" y="96" width="96" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="380" y="122" text-anchor="middle">… x_t …</text>
<rect x="478" y="96" width="96" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="526" y="122" text-anchor="middle">x_{t-1}</text>
<rect x="606" y="96" width="70" height="42" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="641" y="122" text-anchor="middle">x_T</text>
<path d="M604 117 H578 M476 117 H432 M330 117 H286 M184 117 H140" stroke="#586779" stroke-width="1.6" marker-end="url(#fwd-arrow)"/>
</g>
<defs><marker id="fwd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：扩散是一条固定的前向加噪马尔可夫链和一条学习的逆向去噪链。前向转移为闭式高斯，逆向转移用网络预测均值/噪声，ELBO 把两条链逐时刻对齐。

</figcaption>
</figure>

## 定义、符号与假设

**基本对象与假设。** 数据 $x_0\in\mathbb R^d$ 服从未知分布 $q(x_0)$（可先假定有界、二阶矩有限；实践中把像素缩放到 $[-1,1]$ 或 $[0,1]$）。给定时间步数 $T\ge1$，**前向噪声调度** $0<\beta_t<1$，定义

$$
\alpha_t=1-\beta_t,\qquad
\bar\alpha_t=\prod_{s=1}^{t}\alpha_s,\qquad
\bar\alpha_0=1.
$$

前向马尔可夫链定义为

$$
q(x_{1:T}\mid x_0)=\prod_{t=1}^{T}q(x_t\mid x_{t-1}),\qquad
q(x_t\mid x_{t-1})=\mathcal N\!\left(\sqrt{\alpha_t}\,x_{t-1},\,\beta_t I\right).
$$

等价地，用独立噪声表示：$x_t=\sqrt{\alpha_t}x_{t-1}+\sqrt{\beta_t}\,\varepsilon_t$，$\varepsilon_t\sim\mathcal N(0,I)$。假设不同时刻的噪声独立。

**闭式边缘（命题）。** 对任意 $t\ge1$，

$$
q(x_t\mid x_0)=\mathcal N\!\left(\sqrt{\bar\alpha_t}\,x_0,\,(1-\bar\alpha_t)I\right),
$$

即 $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\bar\varepsilon_t$，$\bar\varepsilon_t\sim\mathcal N(0,I)$。当 $T\to\infty$ 且 $\prod_t\alpha_t\to0$ 时，$q(x_T\mid x_0)\to\mathcal N(0,I)$，因此先验 $p(x_T)=\mathcal N(0,I)$ 是自然选择；若终端信噪比不趋零，这个先验会引入近似误差，后文会讨论。

**逆向参数化。** 真实逆向后验 $q(x_{t-1}\mid x_t)$ 不可解，但给定 $x_0$ 的条件后验有闭式（见推导）。学习模型把逆向链写成高斯：

$$
p_\theta(x_{0:T})=p(x_T)\prod_{t=1}^{T}p_\theta(x_{t-1}\mid x_t),\qquad
p_\theta(x_{t-1}\mid x_t)=\mathcal N\!\left(\mu_\theta(x_t,t),\,\sigma_t^2 I\right).
$$

常见选择是固定方差 $\sigma_t^2=\beta_t$ 或 $\sigma_t^2=\tilde\beta_t:=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t$，也可让网络预测方差（学习方差通常对对数似然有帮助，但对样本质量未必）。下文先固定方差，把重点放在均值参数化。

**记号约定。** 带波浪线的 $\tilde\mu_t,\tilde\beta_t$ 表示后验 $q(x_{t-1}\mid x_t,x_0)$ 的参数；$\varepsilon_\theta(x_t,t)$ 表示网络对噪声的预测；$\hat x_0$ 表示由 $x_t$ 与 $\varepsilon_\theta$ 反推的干净数据估计；所有范数默认欧氏范数，$\|\cdot\|^2$ 表示逐元素平方和。注意不要把“$q$ 的前向链”“$q$ 的后验条件分布”与“$p_\theta$ 的逆向链”混为一谈。

## 推导：闭式边缘、后验与变分下界

### 1. 前向边缘为什么是高斯

先验证 $t=1$：$x_1=\sqrt{\alpha_1}x_0+\sqrt{\beta_1}\varepsilon_1$，故 $q(x_1\mid x_0)=\mathcal N(\sqrt{\bar\alpha_1}x_0,\beta_1I)$，与命题一致。假设 $q(x_{t-1}\mid x_0)=\mathcal N(\sqrt{\bar\alpha_{t-1}}x_0,(1-\bar\alpha_{t-1})I)$，写成

$$
x_{t-1}=\sqrt{\bar\alpha_{t-1}}x_0+\sqrt{1-\bar\alpha_{t-1}}\,\bar\varepsilon_{t-1}.
$$

代入前向一步：

$$
x_t=\sqrt{\alpha_t}x_{t-1}+\sqrt{\beta_t}\varepsilon_t
=\sqrt{\alpha_t\bar\alpha_{t-1}}x_0
+\sqrt{\alpha_t(1-\bar\alpha_{t-1})}\,\bar\varepsilon_{t-1}
+\sqrt{\beta_t}\,\varepsilon_t.
$$

两项噪声独立且均值零，方差为

$$
\alpha_t(1-\bar\alpha_{t-1})+\beta_t
=\alpha_t-\alpha_t\bar\alpha_{t-1}+1-\alpha_t
=1-\bar\alpha_t.
$$

系数 $\sqrt{\alpha_t\bar\alpha_{t-1}}=\sqrt{\bar\alpha_t}$。高斯和不相关即独立，故得到命题。归纳同时说明：$\bar\alpha_t$ 单调下降，累计信噪比

$$
\operatorname{SNR}(t)=\frac{\bar\alpha_t}{1-\bar\alpha_t}
$$

单调下降；$t$ 越大，$x_t$ 中信号分量越小、噪声分量越大。

### 2. 逆向条件后验的配方法

要求 $q(x_{t-1}\mid x_t,x_0)$。由贝叶斯公式与马尔可夫性，

$$
q(x_{t-1}\mid x_t,x_0)=\frac{q(x_t\mid x_{t-1})q(x_{t-1}\mid x_0)}{q(x_t\mid x_0)}.
$$

分子是关于 $x_{t-1}$ 的两个高斯密度乘积，分母与 $x_{t-1}$ 无关，因此后验仍是高斯。把指数部分写成二次型：

$$
-\frac{1}{2}\left[
\frac{\|x_t-\sqrt{\alpha_t}x_{t-1}\|^2}{\beta_t}
+\frac{\|x_{t-1}-\sqrt{\bar\alpha_{t-1}}x_0\|^2}{1-\bar\alpha_{t-1}}
\right].
$$

合并 $x_{t-1}$ 的二次项与一次项，令

$$
A=\frac{\alpha_t}{\beta_t}+\frac{1}{1-\bar\alpha_{t-1}}
=\frac{\alpha_t(1-\bar\alpha_{t-1})+\beta_t}{\beta_t(1-\bar\alpha_{t-1})}
=\frac{1-\bar\alpha_t}{\beta_t(1-\bar\alpha_{t-1})}.
$$

二次项系数为 $A$，故方差为 $\tilde\beta_t=1/A=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t$。一次项系数为

$$
\frac{\sqrt{\alpha_t}}{\beta_t}x_t+\frac{\sqrt{\bar\alpha_{t-1}}}{1-\bar\alpha_{t-1}}x_0.
$$

高斯均值等于一次项系数除以 $A$，得到

$$
\tilde\mu_t(x_t,x_0)
=\frac{\sqrt{\alpha_t}(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}x_t
+\frac{\sqrt{\bar\alpha_{t-1}}\,\beta_t}{1-\bar\alpha_t}x_0.
$$

因此

$$
q(x_{t-1}\mid x_t,x_0)=\mathcal N\!\left(\tilde\mu_t(x_t,x_0),\tilde\beta_t I\right).
$$

这个结果有两个重要含义：其一，已知 $x_0$ 时逆向一步是显式高斯，可作为变分下界中“真实后验”的基准；其二，$\tilde\mu_t$ 是 $x_t$ 与 $x_0$ 的线性组合，若把 $x_0$ 用 $x_t$ 与噪声 $\varepsilon$ 表示，就会得到只依赖 $x_t$ 和 $\varepsilon$ 的均值形式，这是 DDPM 参数化的来源。

### 3. 从 Jensen 不等式到分层 ELBO

对任意 $q(x_{1:T}\mid x_0)$，

$$
\log p_\theta(x_0)
=\log\int p_\theta(x_{0:T})\,dx_{1:T}
=\log\mathbb E_{q(x_{1:T}\mid x_0)}\left[\frac{p_\theta(x_{0:T})}{q(x_{1:T}\mid x_0)}\right]
\ge \mathbb E_q\left[\log\frac{p_\theta(x_{0:T})}{q(x_{1:T}\mid x_0)}\right].
$$

记右端为 $\mathcal L_{\mathrm{ELBO}}$。展开 $p_\theta(x_{0:T})=p(x_T)\prod_{t=1}^T p_\theta(x_{t-1}\mid x_t)$ 与 $q(x_{1:T}\mid x_0)=\prod_{t=1}^T q(x_t\mid x_{t-1})$，利用链式分解的逆向形式

$$
\sum_{t=1}^T\log q(x_t\mid x_{t-1})
=\log q(x_T\mid x_0)+\sum_{t=2}^T\log q(x_{t-1}\mid x_t,x_0),
$$

并将 $t=2,\dots,T$ 的项配对（$t=1$ 的前向因子 $q(x_1\mid x_0)$ 在逆向形式中已被吸收），得到

$$
\begin{aligned}
\mathcal L_{\mathrm{ELBO}}
&=\mathbb E_q\Big[\log p(x_T)
+\sum_{t=1}^T\log p_\theta(x_{t-1}\mid x_t)
-\sum_{t=1}^T\log q(x_t\mid x_{t-1})\Big]\\
&=\mathbb E_q\big[\log p(x_T)-\log q(x_T\mid x_0)\big]\\
&\quad+\sum_{t=2}^T\mathbb E_q\big[\log p_\theta(x_{t-1}\mid x_t)-\log q(x_{t-1}\mid x_t,x_0)\big]\\
&\quad+\mathbb E_q\big[\log p_\theta(x_0\mid x_1)\big].
\end{aligned}
$$

定义负 ELBO（训练中最小化的损失）$L:=-\mathcal L_{\mathrm{ELBO}}=L_T+\sum_{t=2}^T L_{t-1}+L_0$，其中

$$
L_T=D_{\mathrm{KL}}\big(q(x_T\mid x_0)\,\|\,p(x_T)\big),\qquad
L_{t-1}=D_{\mathrm{KL}}\big(q(x_{t-1}\mid x_t,x_0)\,\|\,p_\theta(x_{t-1}\mid x_t)\big),
$$

以及 $L_0=-\mathbb E_q[\log p_\theta(x_0\mid x_1)]$。注意这里 $L$ 是正定的负 ELBO 损失；原始 ELBO 是 $-L$。取期望后，$L_T$ 不含可学习参数；当 $\bar\alpha_T\approx0$ 时 $q(x_T\mid x_0)\approx\mathcal N(0,I)$，该项接近零。训练的核心是各时刻的 KL 与终端重建项。

### 4. 固定方差时 KL 如何化为噪声 MSE

设 $p_\theta(x_{t-1}\mid x_t)=\mathcal N(\mu_\theta(x_t,t),\sigma_t^2I)$，真实后验为 $\mathcal N(\tilde\mu_t,\tilde\beta_tI)$。两个同协方差高斯之间的 KL 为

$$
D_{\mathrm{KL}}
=\frac{1}{2}\left[\frac{\|\tilde\mu_t-\mu_\theta\|^2}{\sigma_t^2}
+d\frac{\tilde\beta_t}{\sigma_t^2}-d
+d\log\frac{\sigma_t^2}{\tilde\beta_t}\right].
$$

与 $\theta$ 有关的只有第一项，因此最小化 $L_{t-1}$ 等价于最小化 $\|\tilde\mu_t-\mu_\theta\|^2$。由闭式边缘可得 $\varepsilon=\frac{x_t-\sqrt{\bar\alpha_t}x_0}{\sqrt{1-\bar\alpha_t}}$，所以 $x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\varepsilon}{\sqrt{\bar\alpha_t}}$。把 $x_0$ 代入 $\tilde\mu_t$：

$$
\tilde\mu_t(x_t,x_0)
=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\varepsilon\right),
$$

（可直接代入并合并 $x_t$ 项验证）。于是若把均值参数化为

$$
\mu_\theta(x_t,t)=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\varepsilon_\theta(x_t,t)\right),
$$

就有 $\tilde\mu_t-\mu_\theta=\frac{\beta_t}{\sqrt{\alpha_t(1-\bar\alpha_t)}}(\varepsilon_\theta-\varepsilon)$。代入方差 $\sigma_t^2$，该步 KL 中与 $\theta$ 相关的部分为

$$
\frac{\beta_t^2}{2\sigma_t^2\alpha_t(1-\bar\alpha_t)}
\mathbb E_{x_0,\varepsilon}\left[\|\varepsilon-\varepsilon_\theta(x_t,t)\|^2\right].
$$

若取 $\sigma_t^2=\tilde\beta_t$，权重变为时间依赖的函数；若取 $\sigma_t^2=\beta_t$，权重同样依赖 $t$。**DDPM 原始变分界对应的负 ELBO（即式 $L=L_T+\sum L_{t-1}+L_0$）包含这些带时间权重的项，再加上 $L_0$ 与 $L_T$**。而 [Ho et al. 2020](source:ddpm-2020) 提出丢弃这些权重，直接优化

$$
L_{\mathrm{simple}}=\mathbb E_{t,x_0,\varepsilon}\left[\|\varepsilon-\varepsilon_\theta(x_t,t)\|^2\right],
$$

其中 $t\sim\mathcal U\{1,\dots,T\}$、$x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\varepsilon$。注意 $L_{\mathrm{simple}}$ 是**等权**噪声 MSE，不是把原始 ELBO 的权重“保留”或“加权”；它也不是对 ELBO 的精确等价改写。去掉权重相当于重新加权训练信号：早期时刻（噪声小、样本容易去噪）与晚期时刻（噪声大、预测困难）被赋予相同权重，作者报告这有助于改善生成质量。理论工作者也指出，按信噪比加权时不同 $t$ 的损失尺度差异很大，是否等权取决于目标（似然 vs 样本质量）。

### 5. 噪声、x0 与 v 参数化

同一路径 $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\varepsilon$ 有三种常见预测对象：

$$
\varepsilon=\frac{x_t-\sqrt{\bar\alpha_t}x_0}{\sqrt{1-\bar\alpha_t}},\qquad
x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\varepsilon}{\sqrt{\bar\alpha_t}},
$$

以及 $v=\sqrt{\bar\alpha_t}\,\varepsilon-\sqrt{1-\bar\alpha_t}\,x_0$（不同文献可能差符号或时间方向，本文按此定义）。三者线性相关，任意两个可推出第三个，例如由 $v$ 与 $x_0$ 反解

$$
\varepsilon=\frac{v+\sqrt{1-\bar\alpha_t}\,x_0}{\sqrt{\bar\alpha_t}},\qquad
x_0=\frac{\sqrt{\bar\alpha_t}\,\varepsilon-v}{\sqrt{1-\bar\alpha_t}}.
$$

但数值行为不同：在 $t\approx0$ 时 $\bar\alpha_t\approx1$，$x_0$ 预测直接由 $x_t$ 给出且稳定，$\varepsilon$ 预测含除以 $\sqrt{1-\bar\alpha_t}$ 的小量，误差会被放大；在 $t\approx T$ 且 $\bar\alpha_t\approx0$ 时 $x_0$ 预测要除以 $\sqrt{\bar\alpha_t}$，同样不稳定，噪声预测反而更自然。$v$ 预测在两端都不出现极端除法，是 [Salimans & Ho 2022 的渐进蒸馏](source:salimans-2022-progressive-distill) 与后续工作中常用的折中。选择参数化还会改变损失隐含的时间加权：若仍最小化等权 $\varepsilon$ 误差而改用 $x_0$ 参数化，换算到 $x_0$ 误差的权重为 $\bar\alpha_t/(1-\bar\alpha_t)$（信噪比），在低噪声处趋于无穷、会把低噪声误差的权重放得很大；反过来，直接对 $x_0$ 做等权 MSE 相当于给 $\varepsilon$ 误差乘 $(1-\bar\alpha_t)/\bar\alpha_t$，低噪声处的权重很小。

### 6. 连续时间极限与 VAE 的关系

令离散步长 $\Delta t=1/T$，规定 $\beta_t=\bar\beta(t/T)/T$，其中 $\bar\beta(\cdot)$ 是连续调度。则 $\bar\alpha_t\to\exp(-\int_0^s\bar\beta(u)du)$，令 $\alpha(s)=\exp(-\int_0^s\bar\beta(u)du)$。前向一步 $x_{s+\Delta s}=\sqrt{1-\bar\beta(s)\Delta s}\,x_s+\sqrt{\bar\beta(s)\Delta s}\,\varepsilon$ 在 $\Delta s\to0$ 时满足

$$
dx=-\frac12\bar\beta(s)x\,ds+\sqrt{\bar\beta(s)}\,dw,
$$

这是 **VP-SDE**（方差保持 SDE），也是 [Song et al. 2021](source:song-2021-sde) 统一的连续时间前向过程。离散 ELBO 在步长趋零时趋向连续时间变分界；采样步数 $T$ 与训练步数不必相同，这是后续 DDIM 与高阶求解器的前提。

与 VAE 的关系可以严格写成：扩散的隐变量是 $x_1,\dots,x_T$，编码器 $q(x_{1:T}\mid x_0)=\prod_t q(x_t\mid x_{t-1})$ 固定，解码器 $p_\theta(x_{0:T})$ 与 VAE 一样对 $x_0$ 定义了 ELBO；差别在于扩散的隐变量维度与数据相同、转移逐层高斯、解码器在所有层共享权重并通过时间嵌入区分。它不是“普通 VAE 加噪声”这种直观口号可以替代的：普通 VAE 的编码器要学习，扩散的编码器固定；普通 VAE 的后验通常没有逐层闭式，扩散通过条件 $x_0$ 的后验获得闭式监督。

## 算法、机制与复杂度

**训练算法（DDPM 形式）。** 输入数据集、噪声调度 $\{\beta_t\}$ 与网络 $\varepsilon_\theta$，输出训练好的 $\theta$。

```text
输入: 数据分布 q(x0), 时间步 T, 调度 β_1..β_T, 网络 ε_θ
计算: ᾱ_t = ∏_{s≤t}(1-β_s)
for 每次参数更新:
    x0 ~ q(x0),  t ~ Uniform{1..T},  ε ~ N(0,I)
    x_t ← sqrt(ᾱ_t) * x0 + sqrt(1-ᾱ_t) * ε
    损失 L ← ||ε - ε_θ(x_t, t)||²
    θ ← θ - η ∇_θ L
```

每次迭代只需一次网络前向与一次反向，$x_t$ 的采样是 $\mathcal O(d)$ 的逐元素运算；计算瓶颈是网络本身（例如 U-Net/Transformer）的一次前向与反向。空间复杂度由网络激活与批量大小决定，通常为 $\mathcal O(B\cdot C_{\text{net}})$；推理时每步需要一次网络评估，共 $T$ 步（或后续采样器更少步）。

**逆向后验采样（祖先采样）。** 给定 $x_T\sim\mathcal N(0,I)$，对 $t=T,\dots,1$：

```text
z ~ N(0,I)（t=1 时可取 0）
x_{t-1} ← μ_θ(x_t, t) + σ_t z
其中 μ_θ = (1/√α_t)(x_t - (β_t/√(1-ᾱ_t)) ε_θ(x_t,t))
```

复杂度同样是 $T$ 次网络评估；若网络对每个样本独立运行，内存可只保留当前 $x_t$ 与采样状态。这里的“祖先”指按马尔可夫链从 $t$ 到 $t-1$ 逐层采样，每次注入新噪声；它与后续 DDIM 的确定性采样不同。

## 手算示例：两步链上的前向、后验与 KL

取 $T=2$、$\beta_1=0.1$、$\beta_2=0.2$，则 $\alpha_1=0.9$、$\alpha_2=0.8$、$\bar\alpha_1=0.9$、$\bar\alpha_2=0.72$。设观测数据为标量 $x_0=1$。

**前向边缘。** $t=1$：$q(x_1\mid x_0)=\mathcal N(\sqrt{0.9}\cdot1,0.1)$，即均值 $0.9487$、方差 $0.1$。$t=2$：$q(x_2\mid x_0)=\mathcal N(\sqrt{0.72}\cdot1,0.28)$，均值 $0.8485$、方差 $0.28$；此时 $\operatorname{SNR}(2)=0.72/0.28=2.571$。若取一个具体样本 $x_2=0.5$，则实现的噪声可由重参数化反解：

$$
\varepsilon=\frac{0.5-\sqrt{0.72}}{\sqrt{0.28}}
=\frac{-0.3485}{0.5292}=-0.6586.
$$

**逆向条件后验。** 对 $t=2$，$\tilde\beta_2=\frac{1-0.9}{1-0.72}\times0.2=\frac{0.1}{0.28}\times0.2=0.07143$，标准差 $0.2673$。均值系数为

$$
\tilde\mu_2=\frac{\sqrt{0.8}\cdot0.1}{0.28}x_2
+\frac{\sqrt{0.9}\cdot0.2}{0.28}x_0
=0.3194x_2+0.6776x_0.
$$

代入 $x_2=0.5,x_0=1$，得到 $\tilde\mu_2=0.1597+0.6776=0.8373$。如果网络在 $(x_2,2)$ 处输出 $\mu_\theta=0.80$、且 $\sigma_2^2=\tilde\beta_2=0.07143$，那么这一步 KL 为

$$
D_{\mathrm{KL}}=\frac{(0.8373-0.80)^2}{2\times0.07143}
=\frac{0.001391}{0.14286}=0.00974\ \text{nats}.
$$

**噪声预测的损失。** 若网络预测 $\hat\varepsilon=-0.5$，则单样本简化损失为 $(-0.6586-(-0.5))^2=0.02516$。用该 $\hat\varepsilon$ 反推 $x_0$：

$$
\hat x_0=\frac{x_2-\sqrt{0.28}\,\hat\varepsilon}{\sqrt{0.72}}
=\frac{0.5-0.5292\times(-0.5)}{0.8485}=0.9012.
$$

误差方向解释了高噪声时 $x_0$ 估计为何不稳定：$\sqrt{\bar\alpha_t}$ 在 $t$ 增大时变小，同样的噪声误差会被放大为更大的数据误差。同一个例子也验证了 $\varepsilon$ 与 $x_0$ 参数化的代数一致性：用真实 $\varepsilon$ 代入会精确还原 $x_0=1$。

## 变体、比较与权衡

### 噪声调度与路径

| 调度 | 定义或特点 | 终端信噪比 | 优点与代价 |
| --- | --- | --- | --- |
| 线性 $\beta_t$ | 例如 $\beta_t$ 从 $10^{-4}$ 线性增到 $0.02$ | 依赖 $T$ 与调度；DDPM 的 $T=1000$ 设置下 $\bar\alpha_T$ 已很小，但较小 $T$ 时未必接近 0 | 简单；高噪声段时间较长时可能浪费预算，DDPM 原始选择 |
| 余弦 $\bar\alpha_t$ | $\bar\alpha_t=\cos^2(\frac{\pi}{2}\frac{t/T+s}{1+s})$ | 可控制到接近 0 | 早期加噪更平缓、后期更快，改善低分辨率图像样本质量；需要设置偏移 $s$ |
| VP 连续调度 | $\alpha(s)=\exp(-\int_0^s\bar\beta(u)du)$ | 取决于 $\bar\beta$ 积分 | 与 VP-SDE 对应；易推广到连续时间 |
| VE 调度 | $x_t=x_0+\sigma_t\varepsilon$，$\sigma_t$ 递增 | $\sigma_T\to\infty$ | 与 VE-SDE 对应，score 估计更直接；终端尺度大，数值范围需缩放 |

[Song et al. 2021](source:song-2021-sde) 把不同离散调度放进 SDE 框架；[Karras et al. 2022](source:karras-2022-edm) 进一步说明许多看似不同的扩散设计只是在时间参数化、噪声尺度与权重上的重参数化，并给出 EDM 的 $\sigma$ 参数化。

### 参数化与训练目标

| 预测对象 | 目标定义 | 数值稳定区间 | 主要风险 |
| --- | --- | --- | --- |
| 噪声 $\varepsilon$ | 预测 $\varepsilon$ | 高噪声端较稳定 | 低噪声端反推 $x_0$ 时除 $\sqrt{1-\bar\alpha_t}$ |
| 数据 $x_0$ | 预测干净样本 | 低噪声端较稳定 | 高噪声端除 $\sqrt{\bar\alpha_t}$，误差放大 |
| 速度 $v$ | $v=\sqrt{\bar\alpha_t}\varepsilon-\sqrt{1-\bar\alpha_t}x_0$ | 两端较平衡 | 需要统一符号约定；与 flow matching 的 $v$ 可能差时间方向 |
| 学习方差 | 同时预测均值与 $\log$ 方差 | 改善似然 | 优化更复杂；对样本质量未必最优 |

| 目标 | 权重 | 与 ELBO 关系 | 适用场景 |
| --- | --- | --- | --- |
| 原始 ELBO（DDPM） | 各时刻含 $\beta_t^2/(2\sigma_t^2\alpha_t(1-\bar\alpha_t))$ 及 $L_0$ | 是证据下界本身 | 追求对数似然、需要严谨变分界 |
| 简化损失 $L_{\mathrm{simple}}$ | 各时刻等权 | 是重新加权后的回归目标，不逐项等于 ELBO | 图像/音频生成实践中质量更好、训练更稳 |
| 信噪比加权/EDM 损失 | 按 $\lambda(\sigma)$ 显式加权 | 可对应不同噪声尺度下的最小方差估计 | 统一不同噪声尺度，改善高/低噪声分配 |

## 成立条件、反例、误区与局限

1. **“简化损失就是原始 ELBO。”** 不成立。原始 ELBO 含时间依赖的 KL 权重与终端重建项；简化损失把权重大致等权化，二者优化目标不同。可以把 $L_{\mathrm{simple}}$ 看作对 ELBO 的再加权，但不能在论文或面试中把它当作 ELBO 的等价形式。
2. **“前向链的参数需要学习。”** 不需要。$q$ 的调度是人工设定的超参数；可学习的是逆向 $p_\theta$。把 $q$ 也参数化会改变变分界的比较基准，通常不是 DDPM 的做法。
3. **“$q(x_{t-1}\mid x_t)$ 是闭式高斯。”** 只有给定 $x_0$ 的条件后验 $q(x_{t-1}\mid x_t,x_0)$ 是闭式；$q(x_{t-1}\mid x_t)$ 需要积分掉 $x_0$，通常是多峰混合分布，不可直接写成单一高斯。网络用高斯参数化它是变分近似，不是精确等式。
4. **“噪声预测和 $x_0$ 预测在任何时刻都同样稳定。”** 反例就是上面的手算：低噪声端 $x_0$ 预测稳定，但若把 $x_0$ 预测换算成 $\varepsilon$ 要除以 $\sqrt{1-\bar\alpha_t}$，$x_0$ 的小误差会被放大成很大的 $\varepsilon$ 误差；$\varepsilon$ 预测在低噪声端反推 $x_0$ 只除以 $\sqrt{\bar\alpha_t}\approx1$，是稳定的。高噪声端相反：$\varepsilon$ 预测稳定，而 $x_0$ 预测换算或反推要除以 $\sqrt{\bar\alpha_t}$ 小量，误差爆炸。DDPM 原始工作在噪声预测与小方差固定方案下更稳；后续 v 预测正是为了缓解两端问题。
5. **“只要 $T$ 足够大，扩散就自动精确逼近数据分布。”** 需要同时满足模型足够表达、优化充分、终端 $q(x_T\mid x_0)\approx\mathcal N(0,I)$、以及采样器离散化误差可控等条件。若 $\bar\alpha_T$ 不趋零（例如线性调度在较小 $T$ 下），先验不匹配会使 $L_T$ 非零；若模型容量或数据量不足，大 $T$ 只增加采样步数而不保证质量。
6. **“前向加噪必须让 $\beta_t$ 很小。”** 从 ELBO 推导看，任意 $0<\beta_t<1$ 都定义合法链；让 $\beta_t$ 小主要为了连续时间极限、训练平滑性与采样器近似。反过来，若 $\beta_t\to1$ 很快，$x_t$ 几乎立刻变成纯噪声，早期信息丢失、$L_0$ 与反向难以学习。
7. **“扩散模型是特殊的 VAE，所以 ELBO 一定紧。”** 结构相似不等于界紧：扩散的变分后验是固定的前向链，逆向近似可能偏离真实后验；扩散的样本质量与对数似然也不完全同步，似然优化与感知质量之间存在权衡。
8. **“数据真实分布一定存在且光滑。”** 实际数据常集中在低维流形，前向加噪使 $q(x_t)$ 在高维空间有光滑密度，但 $t\to0$ 时密度在流形附近高度集中，score 与似然估计会遇到奇异性；连续时间理论常需光滑性或热核平滑假设。反例：离散图像集合上的扩散模型只能定义在离散状态空间，不能直接套用高斯 ELBO 公式。

## 前沿与开放问题

- **噪声调度、权重与参数化的统一。** [Karras et al. 2022](source:karras-2022-edm)（NeurIPS 2022，同行评议）系统比较了扩散的训练与采样设计空间，表明时间参数化、噪声尺度、损失权重与求解器选择可以统一分析；[Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion)（NeurIPS 2021，同行评议）则在网络架构与采样改进上把扩散的样本质量推到新水平。随后工作继续追问：在固定训练预算下，最优调度是否应由数据分布与模型容量共同决定？目前多数结论仍是经验性缩放实验，而不是普遍定理。
- **连续时间变分界与精确似然。** [Song et al. 2021 的 score SDE 框架](source:song-2021-sde)（ICLR 2021，同行评议）给出连续时间 ELBO、逆 SDE 与概率流 ODE 的统一视角，使“似然—采样质量”分歧可以被精确表述：同一前向 SDE 的 ODE 极限可能有更高似然，而随机采样器更常产生高感知质量样本。开放问题包括：如何在不用多步 ODE 的情况下得到紧凑似然界、如何让离散训练真正逼近连续时间 ELBO，以及终端信噪比、数据缩放与网络参数化如何共同影响似然估计。
- **2024 年后的流匹配与统一视角。** [Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024 年 arXiv 预印本技术指南）把前向路径、条件流与速度回归系统化，说明扩散的高斯路径只是更一般概率路径的一类；[Mirafzali & Marinescu 2026 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 2026 预印本](source:unified-diffusion-view-2026)（均为预印本）从几何、随机分析与测度论角度重新整理扩散、score 与流匹配。**争议与开放问题**：这些统一框架能否导出比经验调度更好的训练目标？有限样本下连续时间 ELBO、速度回归与样本质量之间是否存在可证明的权衡？预印本中的统一数学表述是否具有可计算性，仍需在真实规模实验中检验。

## 自测与面试追问

1. **概念题**：为什么 $q(x_t\mid x_0)$ 是高斯，而 $q(x_{t-1}\mid x_t)$ 一般不是高斯？  
   *答案要点*：前者是线性高斯变换的复合，独立高斯和仍高斯，均值方差可归纳；后者是对 $x_0$ 的积分，混合多个高斯，通常多峰，需要网络用高斯近似。
2. **推导题**：从贝叶斯公式推出 $q(x_{t-1}\mid x_t,x_0)$ 的均值与方差，并验证方差 $\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t$。  
   *要点*：写出分子 $q(x_t\mid x_{t-1})q(x_{t-1}\mid x_0)$，对 $x_{t-1}$ 配方；二次项系数 $A=\frac{\alpha_t}{\beta_t}+\frac1{1-\bar\alpha_{t-1}}$，取倒数得方差；一次项系数除以 $A$ 得均值。
3. **计算题**：给定 $\beta_1=0.1,\beta_2=0.2,x_0=1,x_2=0.5$，求 $q(x_2\mid x_0)$ 的均值方差、$q(x_1\mid x_2,x_0)$ 的均值方差，以及若网络预测 $\hat x_0=0.9$ 时该步高斯 KL 的均值部分（取 $\sigma_2^2=\tilde\beta_2$）。  
   *提示*：均值方差见手算示例；若预测均值为 $\tilde\mu$ 对应 $\hat x_0=0.9$ 的组合系数，计算 $\frac{(\mu_{\mathrm{pred}}-\tilde\mu)^2}{2\tilde\beta_2}$，注意不要把固定方差项的常数算进去。
4. **比较题**：原始 ELBO 与 $L_{\mathrm{simple}}$ 的差别是什么？为什么去掉权重反而可能提升样本质量？  
   *答案要点*：ELBO 中每步 KL 的权重依赖 $\beta_t,\alpha_t,\sigma_t^2$ 与 $t$；简化损失等权，让网络更平均地学习各个噪声水平的去噪；对感知质量重要的并不是对似然贡献最大的时刻（通常是低噪声、小方差时刻），等权训练可改善高噪声与中间噪声的拟合。评价时应注明目标不同。
5. **设计题**：若在 $t=T$ 时训练发现 $x_0$ 预测损失爆掉，可能原因是什么？你会如何调整参数化、调度或预测目标？  
   *要点*：$x_0$ 预测含除以 $\sqrt{\bar\alpha_T}$；终端 $\bar\alpha_T$ 接近零时反推不稳定，预测误差被放大，也可能是终端信噪比未真正到零或数据尺度未归一化。可改用 $\varepsilon$ 或 $v$ 参数化、检查 $\bar\alpha_T$ 与调度、限制终端时间、使用 EDM 式尺度预条件、对损失做信噪比加权/裁剪，并验证数值精度。

## 参考资料与覆盖检查

- [Sohl-Dickstein et al. 2015](source:sohl-dickstein-2015)：扩散概率模型的热力学起源与早期变分表述，ICML 2015 同行评议。
- [Ho et al. 2020](source:ddpm-2020)：DDPM 现代形式、简化噪声预测目标与图像生成实验，NeurIPS 2020 同行评议。
- [Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion)：架构改进与采样器改进，NeurIPS 2021 同行评议。
- [Song et al. 2021](source:song-2021-sde)：连续时间 VP/VE SDE、逆向 SDE 与概率流 ODE 的统一框架，ICLR 2021 同行评议。
- [Murphy 2023](source:murphy-pml2) 与 [Bishop & Bishop 2024](source:bishop-dl)：教材级的生成模型、变分推断与扩散背景，适合补充公式推导与练习。

**覆盖检查。** 本单元对应知识数据要点：① 前向马尔可夫链、$\beta_t$ 调度与闭式边缘 $q(x_t\mid x_0)$——见定义与推导 1；② 逆过程参数化与变分下界分解——见推导 2、3、4；③ 原始加权 ELBO 与简化等权噪声 MSE 的区别——见推导 4、比较表与误区 1；④ 噪声预测、$x_0$ 预测与信噪比参数化——见推导 5、手算示例与比较表；⑤ 连续时间极限及与 VAE 层次隐变量的关系——见推导 6。边界说明：本单元不展开 score 匹配与连续时间 SDE 的严格理论，那属于 [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score)；采样器的具体加速属于 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling)；条件生成与 guidance 属于下一单元；一般变分推断（MCMC/VI 算法）归 [贝叶斯基础](unit:fnd.ml.bayes.foundations) 与 [概率论与统计推断](topic:fnd.math.probability)，生成模型家族总览归 [生成模型基础](topic:fnd.dl.generative)。
