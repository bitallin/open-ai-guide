---
uid: fnd.dl.diffusion.sampling
kind: unit
title: 采样器、DDIM、高阶求解器与蒸馏加速
description: 系统比较 DDPM 祖先采样、DDIM 隐式确定性采样、高阶 ODE 求解器、EDM 参数化、渐进蒸馏与一致性模型，分析步数、质量、多样性与似然的取舍及误差来源。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

DDPM 训练目标只需一个高斯去噪回归，但生成一张图通常要沿马尔可夫链走 $T=1000$ 步；每步一次神经网络前向，在高分辨率图像上代价巨大。更根本的问题是：**训练的扩散链有 $T$ 步，是否意味着采样必须走 $T$ 步？** 如果逆向过程被看成某个连续时间概率流 ODE 的离散化，那么可以用更大步长、更高阶数值方法，甚至把多步去噪器“蒸馏”成一步模型。不同采样器在样本质量、多样性、似然与计算量上表现不同，错误来源也不同：有些误差来自离散步长，有些来自 score 估计偏差，有些来自引导或蒸馏的近似。

本单元围绕采样效率回答：DDPM 的祖先采样是什么；DDIM 如何定义一族非马尔可夫逆向过程并在确定性极限下给出 ODE 采样；高阶 ODE 求解器与 EDM 参数化如何改进步数与数值稳定性；渐进蒸馏和一致性模型如何把多步过程压缩为少步；如何正确比较采样步数、FID、似然、多样性与误差来源。

学完应能：

- 写出 DDPM 逆向一步的均值、方差与重参数化采样，说明噪声注入的作用；
- 从匹配边缘的要求推导 DDIM 逆向转移族，解释 $\eta=0$ 的确定性采样与 $\eta=1$ 回到 DDPM 的关系；
- 说明概率流 ODE 的 Euler/Heun 离散、EDM 的 $\sigma$ 参数化与时间步调度，并估计局部/全局离散误差阶；
- 描述渐进蒸馏与一致性模型的训练目标、步数减半方式与单步采样公式；
- 分析采样步数、NFE、FID/似然、多样性与误差来源之间的权衡，指出常见评估误区。

先修：[前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) 中的逆向均值与方差、[去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score) 中的逆向 SDE/ODE，以及 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic) 中的马尔可夫链与数值误差概念。对 ODE 数值方法不熟时，可先复习 [泰勒展开与凸优化](unit:fnd.math.calculus.taylor-convex)。

## 先修与直觉

把采样想成从完全噪声出发，沿着一条“去噪轨迹”走到数据。DDPM 每一步都加一点新噪声，相当于在轨迹周围随机抖动，因此需要很多小步才能不破坏结构；DDIM 把同一族边缘分布的去噪过程写成确定性 ODE，允许用更大的步长跨过去；高阶求解器进一步用曲线信息（多点评分或 Heun 校正）提高每步精度。蒸馏则换一种思路：不再改善数值积分，而是训练一个更小的“学生”网络，让它一次跨过教师的多步结果。

一个直观类比是下山：DDPM 每走一小步还随机晃动，像是有噪声的随机游走；DDIM 是沿等高线梯度流走；高阶 ODE 是预测曲率后走更大的步；蒸馏则是把老师的多步路线压成“直达地图”。这个类比有边界：扩散的“地形”是随时间变化的分数场，且不同轨迹共享边缘分布而非同一条路径；蒸馏学生的误差不是简单“走得更准”，而是对教师轨迹的回归误差，可能忽略教师未覆盖的模式。

<figure class="theory-figure">
<svg viewBox="0 0 700 170" role="img" aria-labelledby="sampler-path-title sampler-path-desc" xmlns="http://www.w3.org/2000/svg">
<title id="sampler-path-title">不同采样器的轨迹与网络评估次数</title>
<desc id="sampler-path-desc">左图显示从噪声出发到数据的随机祖先采样轨迹带抖动，中间 DDIM 确定性轨迹平滑，右图 EDM Heun 用预测点与校正点走大步；底部标注每种采样器的每步网络评估次数。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="110" y="22" text-anchor="middle" fill="#586779">DDPM 祖先采样</text>
<text x="350" y="22" text-anchor="middle" fill="#586779">DDIM η=0</text>
<text x="590" y="22" text-anchor="middle" fill="#586779">EDM Heun</text>
<line x1="30" y1="140" x2="190" y2="140" stroke="#c4d0db"/><line x1="270" y1="140" x2="430" y2="140" stroke="#c4d0db"/><line x1="510" y1="140" x2="670" y2="140" stroke="#c4d0db"/>
<circle cx="44" cy="128" r="5" fill="#a06a1b"/>
<path d="M44 128 L62 112 L56 96 L82 88 L78 70 L104 62 L120 50" fill="none" stroke="#a06a1b" stroke-width="1.6"/>
<circle cx="120" cy="50" r="5" fill="#057465"/>
<text x="110" y="158" text-anchor="middle" fill="#586779">1 NFE/步，随机</text>
<circle cx="284" cy="128" r="5" fill="#a06a1b"/>
<path d="M284 128 C 315 118, 330 100, 355 86 C 375 74, 390 60, 410 50" fill="none" stroke="#057465" stroke-width="1.6"/>
<circle cx="410" cy="50" r="5" fill="#057465"/>
<text x="350" y="158" text-anchor="middle" fill="#586779">1 NFE/步，确定性 ODE 一阶</text>
<circle cx="524" cy="128" r="5" fill="#a06a1b"/>
<path d="M524 128 L575 82" fill="none" stroke="#057465" stroke-width="1.6"/>
<circle cx="575" cy="82" r="4" fill="none" stroke="#a06a1b"/>
<path d="M575 82 L620 48" fill="none" stroke="#057465" stroke-width="1.6" stroke-dasharray="4 3"/>
<circle cx="620" cy="48" r="5" fill="#057465"/>
<text x="590" y="158" text-anchor="middle" fill="#586779">2 NFE/步，二阶校正</text>
<text x="347" y="32" text-anchor="middle" fill="#8aa0b3">← 起点：噪声 t=T</text>
<text x="640" y="32" text-anchor="middle" fill="#8aa0b3">终点：数据 t=0 →</text>
</g>
</svg>
<figcaption>

图 1：同一噪声起点下的采样轨迹示意。DDPM 每步注入噪声并需多步；DDIM 给出确定性轨迹；EDM Heun 用 Euler 预测与终点导数校正，以双倍 NFE 换取二阶精度。实际轨迹与 NFE 取决于模型、调度与步数。

</figcaption>
</figure>

## 定义、符号与假设

**DDPM 逆向过程（祖先采样）。** 给定训练好的 $\varepsilon_\theta(x_t,t)$ 与固定方差 $\sigma_t^2$，[Ho et al. 2020](source:ddpm-2020) 定义

$$
p_\theta(x_{t-1}\mid x_t)
=\mathcal N\!\left(\mu_\theta(x_t,t),\sigma_t^2I\right),
$$

其中

$$
\mu_\theta(x_t,t)=\frac{1}{\sqrt{\alpha_t}}
\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\varepsilon_\theta(x_t,t)\right),
\qquad
\sigma_t^2\in\left\{\beta_t,\ \tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t\right\}.
$$

从 $x_T\sim\mathcal N(0,I)$ 开始，对 $t=T,\dots,1$ 采样

$$
x_{t-1}=\mu_\theta(x_t,t)+\sigma_t z_t,\qquad z_t\sim\mathcal N(0,I),
$$

其中 $t=1$ 时通常取 $z_1=0$。这称为**祖先采样**（ancestral sampling）：每一步都依赖上一时刻并注入独立高斯噪声，是马尔可夫链的反向采样。

**DDIM 的非马尔可夫逆向族。** [Song et al. 2020/2021](source:song-2021-ddim) 引入参数 $\sigma_t$（称为 $\sigma_t$ 或 $\eta$ 相关方差），定义逆向条件

$$
q_\sigma(x_{t-1}\mid x_t,x_0)
=\mathcal N\!\left(
\sqrt{\bar\alpha_{t-1}}x_0+
\sqrt{1-\bar\alpha_{t-1}-\sigma_t^2}\,
\frac{x_t-\sqrt{\bar\alpha_t}x_0}{\sqrt{1-\bar\alpha_t}},
\ \sigma_t^2I
\right).
$$

它保持边缘 $q_\sigma(x_t\mid x_0)=\mathcal N(\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I)$，但逆向转移不再只依赖 $x_t$（还通过 $x_0$ 的条件化实现），因此是非马尔可夫的。取 $\sigma_t^2=\eta\tilde\beta_t$、$\eta\in[0,1]$；$\eta=0$ 称 DDIM，完全确定性；$\eta=1$ 且取相应方差时回到 DDPM 的逆向均值/方差形式（见推导 1）。用预测 $\varepsilon_\theta$ 替代噪声，并用

$$
\hat x_0(x_t,t)=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta(x_t,t)}{\sqrt{\bar\alpha_t}}
$$

这一转移族的直接形式为

$$
x_{t-1}
=\sqrt{\bar\alpha_{t-1}}\,\hat x_0
+\sqrt{1-\bar\alpha_{t-1}-\sigma_t^2}\,
\frac{x_t-\sqrt{\bar\alpha_t}\,\hat x_0}{\sqrt{1-\bar\alpha_t}}
+\sigma_t z_t.
$$

更直接地把 $x_t=\sqrt{\bar\alpha_t}\hat x_0+\sqrt{1-\bar\alpha_t}\varepsilon_\theta$ 代入其中 $\frac{x_t-\sqrt{\bar\alpha_t}\hat x_0}{\sqrt{1-\bar\alpha_t}}=\varepsilon_\theta$，得到等价的噪声形式

$$
x_{t-1}
=\sqrt{\bar\alpha_{t-1}}\,\hat x_0
+\sqrt{1-\bar\alpha_{t-1}-\sigma_t^2}\,\varepsilon_\theta
+\sigma_t z_t,\qquad z_t\sim\mathcal N(0,I).
$$

当 $\sigma_t=0$ 时没有随机项，$x_{t-1}$ 由 $x_t$ 唯一决定；当 $\sigma_t^2=\tilde\beta_t$ 时与 DDPM 后验采样一致。

**确定性与随机性的边界。** DDPM 的链是马尔可夫的、每步注入噪声；DDIM 定义一组共享边缘的非马尔可夫过程，$\eta$ 控制随机性。二者不是“同一算法的两种写法”：DDIM 的训练目标可复用 DDPM 的目标，但采样轨迹与离散误差性质不同。$\eta=0$ 的 DDIM 可视为 VP-SDE 概率流 ODE 的一阶离散化；$\eta=1$ 的随机采样则对应逆向 SDE 的某种离散化。

**EDM 参数化。** [Karras et al. 2022](source:karras-2022-edm) 把前向写成 $x=x_0+\sigma\varepsilon$（VE 视角），训练去噪器 $D_\theta(x;\sigma)$ 预测 $x_0$，损失

$$
L(\theta)=\mathbb E_{\sigma,x_0,\varepsilon}\left[\lambda(\sigma)\,
\|D_\theta(x_0+\sigma\varepsilon;\sigma)-x_0\|^2\right],
\qquad
\lambda(\sigma)=\frac{\sigma^2+\sigma_{\mathrm{data}}^2}{(\sigma\sigma_{\mathrm{data}})^2},
$$

并用预条件

$$
D_\theta(x;\sigma)=c_{\mathrm{skip}}(\sigma)x+c_{\mathrm{out}}(\sigma)F_\theta(c_{\mathrm{in}}(\sigma)x;c_{\mathrm{noise}}(\sigma)).
$$

由 score 与去噪器关系 $s_\theta(x;\sigma)=(D_\theta(x;\sigma)-x)/\sigma^2$，概率流 ODE 在 $\sigma$ 时间下写为

$$
\frac{dx}{d\sigma}=\frac{x-D_\theta(x;\sigma)}{\sigma}.
$$

采样从 $\sigma=\sigma_{\max}$ 到 $\sigma_{\min}$，常用时间步

$$
\sigma_i=\left(\sigma_{\max}^{1/\rho}+\frac{i}{N-1}
(\sigma_{\min}^{1/\rho}-\sigma_{\max}^{1/\rho})\right)^\rho,
$$

以及 Euler 或 Heun 二阶求解器。

**渐进蒸馏。** [Salimans & Ho 2022](source:salimans-2022-progressive-distill) 把教师 $p_\theta$ 的 $N$ 步确定性采样器（DDIM 类）蒸馏为学生 $p_{\theta'}$，使其一步近似教师两步：给定 $x_t$，教师做两次去噪得到 $\tilde x_{t-2}$，学生一步从 $x_t$ 预测 $x_{t-2}$，最小化 $\|\tilde x_{t-2}-p_{\theta'}(x_t)\|^2$（实际目标可含 $x_0$ 或噪声参数化与时间权重）。每轮把采样步数减半，重复 $\log_2 N$ 轮，从而用 $T=1000$ 训练的教师最终得到 $N=1,2,4$ 步学生。条件生成时教师带 guidance，学生也可学习引导后的去噪目标。

**一致性模型。** [Song et al. 2023](source:song-2023-consistency) 学习满足边界条件 $f_\theta(x,\varepsilon)=x$ 的一致性函数（convention 上时间从噪声到数据），要求同一条概率流 ODE 轨迹上的任意两点映射到相同的原点：

$$
f_\theta(x_t,t)=f_\theta(x_{t'},t'),\qquad
(x_t,t)\ \text{与}\ (x_{t'},t')\ \text{在同一 ODE 轨迹上}.
$$

训练损失用相邻 ODE 点构造（一致性训练）或对预训练扩散模型蒸馏（一致性蒸馏）：

$$
\mathcal L(\theta)=\mathbb E_{t,x_t}\left[d\!\left(f_\theta(x_{t+\Delta},t+\Delta),\ f_{\theta^-}(x_t,t)\right)\right],
$$

其中 $f_{\theta^-}$ 是 EMA 目标网络，$d$ 通常是平方误差或带权距离，边界参数化常写成 $f_\theta(x,t)=c_{\mathrm{skip}}(t)x+c_{\mathrm{out}}(t)F_\theta(x,t)$。训练好后单步采样 $x_0=f_\theta(z,T)$，$z\sim\mathcal N(0,I)$；多步一致性采样可用中间噪声再细化。

## 推导：DDIM 转移族与 ODE 求解器

### 1. 从边缘匹配推出 DDIM 逆向转移

设 $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon$，$\varepsilon\sim\mathcal N(0,I)$。我们希望构造一个线性高斯逆向转移

$$
x_{t-1}=A x_t+B x_0+C z,\qquad z\sim\mathcal N(0,I),\ z\perp(x_t,x_0),
$$

并保持 $x_{t-1}\mid x_0\sim\mathcal N(\sqrt{\bar\alpha_{t-1}}x_0,(1-\bar\alpha_{t-1})I)$。对 $x_0$ 合并均值项：

$$
\mathbb E[x_{t-1}\mid x_0]
=A\sqrt{\bar\alpha_t}x_0+Bx_0
=(A\sqrt{\bar\alpha_t}+B)x_0
\stackrel{!}{=}\sqrt{\bar\alpha_{t-1}}x_0,
$$

故 $B=\sqrt{\bar\alpha_{t-1}}-A\sqrt{\bar\alpha_t}$。再看噪声方差：

$$
\operatorname{Var}(x_{t-1}\mid x_0)
=A^2(1-\bar\alpha_t)+C^2
\stackrel{!}{=}1-\bar\alpha_{t-1}.
$$

把 $C^2=\sigma_t^2$ 作为自由参数，解得

$$
A=\sqrt{\frac{1-\bar\alpha_{t-1}-\sigma_t^2}{1-\bar\alpha_t}}.
$$

代回 $B$ 并把 $x_{t-1}$ 写成以 $x_0$ 和 $(x_t-\sqrt{\bar\alpha_t}x_0)$ 表示：

$$
\begin{aligned}
x_{t-1}
&=\sqrt{\bar\alpha_{t-1}}x_0
+A\left(x_t-\sqrt{\bar\alpha_t}x_0\right)+\sigma_t z\\
&=\sqrt{\bar\alpha_{t-1}}x_0
+\sqrt{1-\bar\alpha_{t-1}-\sigma_t^2}\,
\frac{x_t-\sqrt{\bar\alpha_t}x_0}{\sqrt{1-\bar\alpha_t}}
+\sigma_t z.
\end{aligned}
$$

这正是 DDIM 转移。成立条件是 $0\le\sigma_t^2\le1-\bar\alpha_{t-1}$；$\sigma_t^2$ 越大，随机性越强，但不能超过方差预算。取 $\sigma_t^2=\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t$，代入可验证 $A=\frac{\sqrt{\alpha_t}(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}$，$B=\frac{\sqrt{\bar\alpha_{t-1}}\beta_t}{1-\bar\alpha_t}$，恰好恢复 DDPM 后验均值；这说明 DDPM 是该非马尔可夫族在特定方差选择下的成员。$\eta=0$ 时 $C=0$，过程完全确定，且 $B$ 与 $A$ 唯一。

**与概率流 ODE 的联系。** 在连续时间极限下，令 $t$ 为连续噪声水平，$\sigma_t\to0$ 的 DDIM 更新可写成一阶 ODE 步。设 $\alpha(t)=\sqrt{\bar\alpha_t}$、$\sigma(t)=\sqrt{1-\bar\alpha_t}$。由 $x_t=\alpha_t\hat x_0+\sigma_t\varepsilon_\theta$ 与 DDIM 更新 $x_{t-1}=\alpha_{t-1}\hat x_0+\sigma_{t-1}\varepsilon_\theta$（$\sigma_t=0$），把 $\hat x_0=(x_t-\sigma_t\varepsilon_\theta)/\alpha_t$ 代入得

$$
x_{t-1}-x_t
=\left(\frac{\alpha_{t-1}}{\alpha_t}-1\right)x_t
+\left(\sigma_{t-1}-\frac{\alpha_{t-1}\sigma_t}{\alpha_t}\right)\varepsilon_\theta.
$$

当 $\Delta t$ 很小时，第一项约为 $-\frac{\alpha'_t}{\alpha_t}x_t\Delta t$，第二项为 $-\left(\sigma'_t-\frac{\alpha'_t}{\alpha_t}\sigma_t\right)\varepsilon_\theta\Delta t$，故正向时间导数为 $\dot x=\frac{\alpha'_t}{\alpha_t}x+(\sigma'_t-\frac{\alpha'_t}{\alpha_t}\sigma_t)\varepsilon_\theta$。用 $\varepsilon_\theta=-\sigma_t s_\theta$ 且对 VP 路径 $\alpha'=-\frac12\beta\alpha$、$\sigma=\sqrt{1-\alpha^2}$，可算得 $(\sigma'_t-\frac{\alpha'_t}{\alpha_t}\sigma_t)=\frac{\beta}{2\sigma}$，于是 $\dot x=-\frac{\beta}{2}x-\frac{\beta}{2}s_\theta$，正是 VP 概率流 ODE $f-\frac12g^2s_\theta$ 的形式；因此 DDIM（$\eta=0$）是概率流 ODE 的一阶数值离散，而不是另一条独立路径。

### 2. EDM 概率流 ODE 与 Euler/Heun 误差

在 EDM 的 VE 参数化 $x=x_0+\sigma\varepsilon$ 下，$p_\sigma(x)=\int p(x_0)\mathcal N(x;x_0,\sigma^2I)dx_0$。由去噪器与 score 的关系

$$
s_\theta(x;\sigma)=\frac{D_\theta(x;\sigma)-x}{\sigma^2}
$$

（与 [score 单元](unit:fnd.dl.diffusion.score) 的高斯去噪公式同源）。概率流 ODE 在 VE-SDE（$f=0$，$g^2=2\sigma\dot\sigma$，时间取 $\sigma$ 增大的方向）下为

$$
\frac{dx}{d\sigma}
=-\sigma\,s_\theta(x;\sigma)
=\frac{x-D_\theta(x;\sigma)}{\sigma}.
$$

**Euler 步。** 从 $\sigma_i$ 到 $\sigma_{i+1}<\sigma_i$（时间反向积分）：

$$
x_{i+1}=x_i+(\sigma_{i+1}-\sigma_i)\frac{x_i-D_\theta(x_i;\sigma_i)}{\sigma_i}.
$$

若用步长 $h=\sigma_{i+1}-\sigma_i$，单步局部截断误差为 $\mathcal O(h^2)$，$N$ 步全局误差 $\mathcal O(h)$（一阶）。每步 1 次网络评估。

**Heun 步（二阶）。** 先做 Euler 预测

$$
x_{i+1}^{\mathrm{pred}}
=x_i+h\,\frac{x_i-D_\theta(x_i;\sigma_i)}{\sigma_i},
$$

再在终点评估导数并取平均：

$$
x_{i+1}
=x_i+\frac h2\left(
\frac{x_i-D_\theta(x_i;\sigma_i)}{\sigma_i}
+\frac{x_{i+1}^{\mathrm{pred}}-D_\theta(x_{i+1}^{\mathrm{pred}};\sigma_{i+1})}{\sigma_{i+1}}
\right).
$$

局部误差 $\mathcal O(h^3)$、全局 $\mathcal O(h^2)$，代价是每步 2 次网络评估（总 NFE $=2N$）。注意这里假设 $D_\theta$ 足够光滑且步长不跨越 $\sigma$ 的剧烈变化区；若 $\sigma_{i+1}$ 很小、分母 $\sigma_{i+1}$ 导致放大，实际实现常在最后几步关闭二阶校正或使用自适应步长。EDM 的时间步 $\sigma_i$ 用 $\rho$ 控制分布：$\rho$ 越大，越密集地靠近 $\sigma_{\min}$，因为低噪声区对细节生成影响大。时间步与求解器共同决定离散误差，不能只看 $N$。

### 3. 渐进蒸馏的步数减半与误差传递

设教师确定性采样器为 $s_{\theta}(x,t)$，一次两步映射为 $F_\theta^2(x_t)=F_\theta(F_\theta(x_t))$（这里把一步记为 $F_\theta$）。学生 $F_{\theta'}$ 要满足

$$
F_{\theta'}(x_t)\approx F_\theta^2(x_t).
$$

损失可用学生参数化直接回归教师两步结果，或回归其对应的 $x_0$/噪声参数。训练数据由教师采样轨迹与真实数据/噪声产生。每轮蒸馏后，学生采样步数变为教师的一半；用学生替换教师继续下一轮，重复 $\log_2 T$ 次可得 $1$ 步模型。误差来源有三层：教师本身对真实分布的偏差；学生有限容量对复合映射 $F_\theta^2$ 的近似误差；多轮蒸馏的误差累积。最后一层尤其危险：每一轮只保证在教师轨迹分布上近似，学生偏差会把下一轮输入推离教师训练分布。实践中用更多训练数据、时间重参数化、加权损失与引导训练来缓解，但不能消除。蒸馏模型通常步数少、推理快，但多样性与条件控制可能不如原始多步采样；它也不是“更准确的积分器”。

### 4. 一致性模型的边界条件与训练目标

一致性函数 $f_\theta(x,t)$ 要求 $f_\theta(x_0,0)=x_0$（数据端），且在 ODE 轨迹上常值。参数化必须保证边界：常见形式

$$
f_\theta(x,t)=c_{\mathrm{skip}}(t)x+c_{\mathrm{out}}(t)F_\theta(x,t),
$$

其中 $c_{\mathrm{skip}}(t_0)=1$、$c_{\mathrm{out}}(t_0)=0$，使得 $t=t_0$ 时 $f_\theta(x,t_0)=x$。训练时从数据分布采样 $x$，加噪得 $x_t$，用 teacher ODE/EMA 网络从 $x_t$ 走一步得到 $x_{t'}$，再要求 $f_\theta(x_{t'},t')$ 匹配 $f_{\theta^-}(x_t,t)$（stop-gradient EMA 目标）。这里的关键假设是相邻点在同一 ODE 轨迹上、EMA 目标稳定；若 $\Delta$ 过大或 ODE 求解误差大，标签本身不准。单步采样直接用

$$
x_0=f_\theta(z,t_{\max}),\qquad z\sim\mathcal N(0,I),
$$

多步采样则在每一步用 $f_\theta$ 预测 $x_0$ 后重新加噪到较低噪声水平，在质量与步数之间折中。一致性模型与一致性蒸馏（对预训练扩散模型）共享目标，后者避免从头训练扩散教师之外的额外成本。

## 算法、机制与复杂度

**一、DDPM 祖先采样。**

```text
输入: ε_θ, 调度 α_t, β_t, ᾱ_t, 方差 σ_t²
x_T ~ N(0,I)
for t = T, T-1, ..., 1:
    ε ← ε_θ(x_t, t)
    μ ← (1/√α_t) (x_t - (β_t/√(1-ᾱ_t)) ε)
    z ← N(0,I) (t=1 时 z=0)
    x_{t-1} ← μ + σ_t z
return x_0
```

每步 1 次网络评估，$T$ 步总 NFE $=T$。内存只保留当前 $x_t$ 与 $\varepsilon_\theta$ 的前向激活（推理时无需存储全部时间步激活）。

**二、DDIM 确定性采样。**

```text
输入: ε_θ, ᾱ_t, 步长序列 t_1 > t_2 > ... > t_S = 0, η ∈ [0,1]
x_{t_1} ~ N(0,I)
for i = 1..S-1:
    t ← t_i, t' ← t_{i+1}
    ε ← ε_θ(x_t, t)
    x̂_0 ← (x_t - √(1-ᾱ_t) ε) / √ᾱ_t
    σ² ← η * ((1-ᾱ_{t'})/(1-ᾱ_t)) * (1 - ᾱ_t/ᾱ_{t'})  // 非相邻时间步的推广
    x_{t'} ← √ᾱ_{t'} x̂_0 + √(1-ᾱ_{t'}-σ²) ε + σ z
return x_0
```

实现时通常用连续时间或非等间隔 $\bar\alpha(t)$，公式需按具体调度写；伪代码中 $\sigma^2$ 必须满足 $0\le\sigma^2\le1-\bar\alpha_{t'}$。$\eta=0$ 时去掉 $z$ 项。相比 DDPM，DDIM 可用 $S\ll T$ 步（如 10–50 步）采样；每步仍 1 次网络评估，总 NFE $=S$；但步长变大后离散误差上升，样本可能变平滑或丢失细节。

**三、EDM Heun 采样。**

```text
输入: D_θ(x;σ), σ_max, σ_min, 步数 N, ρ
x ~ N(0, σ_max² I)
计算 σ_i (i=0..N-1) 为 ρ 调度
for i = 0..N-2:
    d_i ← (x_i - D_θ(x_i; σ_i)) / σ_i
    x_pred ← x_i + (σ_{i+1}-σ_i) d_i
    if σ_{i+1} > 0:
        d_{i+1} ← (x_pred - D_θ(x_pred; σ_{i+1})) / σ_{i+1}
        x_{i+1} ← x_i + (σ_{i+1}-σ_i)(d_i + d_{i+1})/2
    else:
        x_{i+1} ← x_pred
return x
```

每步 Heun 需要 2 次网络评估（Euler 预测一次、校正一次），总 NFE 约 $2(N-1)$；若采用 Euler 则为 $N$。$\sigma_{\min}>0$ 时最终仍是含噪样本，需要去噪或设 $\sigma_{\min}=0$（此时最后一步用 Euler 避免除以零）。

**四、蒸馏与一致性。**

```text
渐进蒸馏（一轮）:
给定教师 F_θ (N 步确定性采样器), 学生 F_θ'
for 每次更新:
    x0 ~ 数据, ε ~ N(0,I), t ~ 时间分布
    x_t ← √ᾱ_t x0 + √(1-ᾱ_t) ε
    ỹ ← F_θ(F_θ(x_t))            // 教师两步
    损失 ← ||F_θ'(x_t) - ỹ||² (可按参数化加权)
减少步数 N ← N/2，重复 log2 N 轮

一致性模型:
for 每次更新:
    采样轨迹点 (x_t, t) 与相邻 ODE 点 (x_{t'}, t')
    损失 ← d(f_θ(x_{t'},t'), f_{θ^-}(x_t,t))
    更新 θ；θ^- 用 EMA 更新
单步采样: x0 = f_θ(z, t_max)
```

渐进蒸馏每轮用教师两步构造目标，总训练成本随轮数上升但远低于从头训练；一致性训练每步需要 ODE 步进/EMA 目标，训练成本高于纯 DDPM，但采样只需 1–4 次网络评估。两者的推理复杂度与训练复杂度要分开比较。

## 手算示例：DDPM 与 DDIM 在同一组均值上方差不同

沿用前向示例的调度：$\beta_1=0.1$、$\beta_2=0.2$，故 $\alpha_1=0.9$、$\alpha_2=0.8$、$\bar\alpha_1=0.9$、$\bar\alpha_2=0.72$。设 $x_2=0.5$，模型完美地给出噪声 $\varepsilon=-0.6586$，于是 $\hat x_0=1$。

**DDPM 一步。** 逆向后验 $q(x_1\mid x_2,x_0)$ 的均值与方差为

$$
\tilde\mu_2=\frac{\sqrt{0.8}\times0.1}{0.28}(0.5)
+\frac{\sqrt{0.9}\times0.2}{0.28}(1)
=0.3194\times0.5+0.6776=0.8373,
$$

$$
\tilde\beta_2=\frac{0.1}{0.28}\times0.2=0.07143,\qquad \sigma_2=0.2673.
$$

若抽到 $z=0$，DDPM 输出 $x_1=0.8373$；若抽到 $z=1$，输出 $1.1046$。每一步的随机性使同一起点产生不同样本。

**DDIM（$\eta=0$）。** 令 $\sigma_2=0$，转移系数

$$
A=\sqrt{\frac{1-0.9}{1-0.72}}=\sqrt{\frac{0.1}{0.28}}=0.5976,
\qquad
B=\sqrt{0.9}-A\sqrt{0.72}=0.9487-0.5071=0.4416.
$$

于是

$$
x_1=Ax_2+Bx_0=0.5976\times0.5+0.4416\times1=0.7404.
$$

等价地，用 $\varepsilon$ 形式：

$$
x_1=\sqrt{0.9}\,\hat x_0+\sqrt{1-0.9}\,\varepsilon
=0.9487+0.3162\times(-0.6586)=0.7404.
$$

这里没有随机项，输出唯一。注意与 DDPM 均值 $0.8373$ 不同：两者在对 $x_2\sim q(x_2\mid x_0)$ 积分后的 $x_1\mid x_0$ 边缘仍为 $\mathcal N(\sqrt{0.9}x_0,0.1)$（均值 $0.9487$），但在固定点 $x_2=0.5$ 上的条件均值与方差不同，边缘一致性是平均意义而非逐样本相同。随机性大小改变了从 $x_2$ 到 $x_1$ 的转移核。再取 $\eta=0.5$ 时 $\sigma^2=0.5\times0.07143=0.03571$，算得 $\sigma=0.189$、$A=0.4792$、$B=0.5421$，输出 $x_1=0.4792\times0.5+0.5421+0.189z$；$\eta$ 连续插值了确定性与祖先采样。

**EDM Heun 一步。** 设 $\sigma_i=1$、$\sigma_{i+1}=0.5$、当前 $x_i=1.2$，网络给出 $D_\theta(1.2;1)=0.8$、$D_\theta(x_{\mathrm{pred}};0.5)=0.85$。Euler 预测：

$$
d_i=\frac{1.2-0.8}{1}=0.4,\qquad
x_{\mathrm{pred}}=1.2+(0.5-1)\times0.4=1.0.
$$

终点导数 $d_{i+1}=(1.0-0.85)/0.5=0.3$，Heun 校正：

$$
x_{i+1}=1.2+(-0.5)\times\frac{0.4+0.3}{2}=1.025.
$$

Euler 结果 $1.0$ 与 Heun 结果 $1.025$ 不同，差值展示了二阶校正对局部误差的修正；代价是每步多一次网络评估。若 $D_\theta$ 在两点间变化剧烈（或 $\sigma_{i+1}$ 很小导致 $d_{i+1}$ 数值放大），Heun 校正也可能失效，需要更密的时间步或自适应步长。

## 变体、比较与权衡

| 采样器 | 每步随机性 | 每步 NFE | 常用步数 | 优点 | 主要代价/风险 |
| --- | --- | ---: | ---: | --- | --- |
| DDPM 祖先采样 | 有（$\sigma_t>0$） | 1 | 数百–千 | 与训练目标一致、实现简单、多样性好 | 步数多；离散反向核近似；随机误差 |
| DDIM（$\eta=0$） | 无 | 1 | 10–100 | 确定性、可大步长、轨迹可复现 | 步数少时模糊/细节损失；不直接优化似然 |
| DDIM（$\eta\in(0,1]$） | 部分 | 1 | 20–100 | 在随机性与速度间调节 | 需要重新调 $\eta$ 与调度；非马尔可夫近似 |
| EDM Euler/Heun | 无（ODE） | 1 / 2 | 20–50 | $\sigma$ 参数化与调度清晰；Heun 二阶 | Heun 双倍评估；低 $\sigma$ 数值敏感 |
| DPM-Solver 等高阶 ODE | 无 | 1–3 | 10–20 | 指数积分/多步高阶，少步质量好 | 需要高阶导数/历史点；实现与 step size 敏感 |
| 渐进蒸馏学生 | 取决于学生 | 1 | 1,2,4,8 | 推理极快；质量接近教师 | 训练成本与误差累积；多样性/条件性可能退化 |
| 一致性模型 | 单步无（可加噪多步） | 1–4 | 1–4 | 单步生成；可蒸馏或从头训练 | 训练目标/EMA 细节敏感；多步与质量权衡 |

| 误差来源 | 具体表现 | 诊断/缓解 |
| --- | --- | --- |
| score 估计误差 | 网络预测偏差、训练分布未覆盖的噪声区、有限容量 | 增大模型/数据、改进条件化与噪声调度、多尺度权重 |
| 离散化误差 | 大步长导致轨迹偏离、样本模糊或伪影；高阶求解器局部误差 | 更密时间步、更高阶求解器、自适应步长、EDM 调度 |
| 分数场不连续/尺度失配 | 噪声水平之间预测不一致，ODE 积分震荡 | 连续时间参数化、时间嵌入、检查 $\sigma$ 区间 |
| guidance/蒸馏误差 | 引导过强导致过饱和/多样性下降；学生偏离教师轨迹 | 调低 guidance、训练时引导蒸馏、加权目标与 EMA |
| 终端/边界误差 | $\sigma_{\min}>0$ 残留噪声；$t=T$ 先验与数据尺度不匹配 | 设置 $\sigma_{\min}$ 与终端去噪步骤；检查数据缩放与先验 |
| 评估误差 | FID 样本量不足或有偏；用训练集参考；似然与质量不一致 | 固定评估协议、足够样本、多种指标与人工检查 |

**为什么选择 A 而非 B：** 若需要最高感知质量且不计推理成本，DDPM/随机采样加足够步数可能更稳；若需要确定性复现与可调步数，DDIM $\eta=0$ 或 ODE 求解器是默认起点；若需要极低延迟（实时/边缘），蒸馏与一致性模型更有吸引力，但要接受训练成本与多样性风险；若需要精确似然或可逆的变量变换，概率流 ODE 加迹估计比随机采样更合适。不存在一个“普遍最优采样器”：步数、质量、多样性、似然与计算预算构成多目标权衡。

## 成立条件、反例、误区与局限

1. **“DDIM 就是去掉噪声的 DDPM。”** 错。DDIM 定义的是非马尔可夫逆向族，其逆向转移显式依赖 $x_0$ 的条件化；$\eta=0$ 时是确定性过程，和 DDPM 的随机反向链不是同一个条件分布。二者可在特定 $\eta$ 与方差选择下共享边缘，但采样轨迹与样本不同。
2. **“步数越少，FID 一定越差。”** 不一定。在相同 NFE 下，高阶求解器/更好调度可能优于更多步的 DDPM；但步数过少必然放大离散化误差，且在高曲率或低噪声区需要更密网格。反过来，步数更多也不一定更好：每步注入噪声会累积随机误差，score 偏差也可能被更多步放大。比较必须控制 NFE、模型、训练预算与评估样本量。
3. **“DDIM 确定性意味着似然更高或质量更好。”** 确定性只消除采样随机性；它不保证 ODE 离散误差更小，也不保证似然更高。早期工作常报告 DDIM 在少步下质量好，但高步数似然与样本质量的关系受终端方差、$\sigma_{\min}$、网络容量与训练权重影响；同一模型的 SDE 采样可能更锐利，ODE 采样可能更平滑。
4. **“Heun/高阶求解器总是优于 Euler。”** 只在导数平滑且步长合适时成立。若 $D_\theta$ 在相邻 $\sigma$ 间变化大、低 $\sigma$ 处 $1/\sigma$ 放大误差、或终端 $\sigma=0$，二阶校正可能放大噪声估计误差；实现中需要特殊处理末端、自适应步长与数值精度（FP16 下尤甚）。
5. **“蒸馏学生只是把教师的步数压缩，质量不会变差。”** 学生近似的是教师在轨迹上的复合映射，存在容量误差与多轮误差累积；教师若已经偏离真实分布，学生会继承偏差。蒸馏还可能降低多样性、削弱 guidance 可控性或对训练数据覆盖敏感；不能把“NFE 少”当成“等价模型”。
6. **“一致性模型单步就能达到教师多步的质量。”** 单步生成依赖学到的全局一致性映射，训练标签来自 ODE 点，误差会累积；实践中常用多步一致性采样或额外细化来提升质量。单步与多步、蒸馏与从头训练的选择需要按任务检验，不能仅凭论文最佳设置外推。
7. **“采样步数等于训练步数。”** 训练目标定义在 $T$ 步链上，但采样可在任意时间子序列或连续时间进行；DDIM/EDM/一致性模型都利用这种自由度。不过若训练与采样的噪声调度、尺度、时间区间不匹配，少步采样会失效——例如用固定离散步训练的 $\varepsilon_\theta$，直接跳到很远的 $t$ 而不重新对齐时间嵌入/尺度。
8. **“FID 低就是生成模型更好。”** FID 依赖 Inception 特征、参考集、样本量与分辨率，存在有偏与高方差；它不衡量条件一致性、多样性的全部方面，也不衡量似然。需要同时报告 precision/recall、条件指标、似然与人工评估，并固定随机种子与评估协议。
9. **“蒸馏/一致性模型不需要原始扩散模型。”** 一致性蒸馏与大多数蒸馏方法依赖预训练教师；一致性训练可从零训练但目标中使用 ODE 步进与 EMA，仍需要仔细设计时间调度与网络。把二者当作完全无监督的单步生成器会误导复现。

## 前沿与开放问题

- **统一设计空间与采样器理论。** [Karras et al. 2022](source:karras-2022-edm)（NeurIPS 2022，同行评议）把 EDM 的 $\sigma$ 参数化、预条件、损失权重与 Euler/Heun 求解器放进同一设计空间，指出许多扩散变体只是重参数化；但“最优”调度仍取决于数据、模型与预算。2024 年的 [Flow Matching Guide and Code](source:flow-matching-guide-2024)（arXiv 预印本技术指南）进一步把概率路径、速度场与 ODE 求解器统一，推动直线路径/少步采样研究；其开放问题是：在给定 NFE 下，路径几何（扩散路径 vs 线性/OT 路径）与求解器阶数如何联合优化，是否存在可证明的误差下界？
- **少步生成与蒸馏。** [Salimans & Ho 2022](source:salimans-2022-progressive-distill)（ICML 2022，同行评议）提出渐进蒸馏；[Song et al. 2023](source:song-2023-consistency)（ICML 2023，同行评议）提出一致性模型。两者的共同问题是训练误差累积、多样性下降与条件引导的保持。后续大量蒸馏/少步方法（包括对抗蒸馏、分布匹配蒸馏等）在公开基准上报告 1–4 步生成，但不同教师、数据、评估协议下的比较仍不统一；“一步模型是否牺牲了模式覆盖”与“能否同时兼顾似然与感知质量”仍是开放问题。
- **几何与测度视角下的采样误差。** 2026 年的 [Mirafzali & Marinescu 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 预印本](source:unified-diffusion-view-2026) 尝试从几何与测度论统一扩散/流模型，并讨论采样器离散化、score/速度误差与概率路径的关系。**注意**：这些是预印本结论，相关数学假设（光滑性、有限噪声、紧支撑）与实际离散数据生成之间仍有距离。开放问题包括：高维下可用样本量估计的 FID/似然误差界、SDE 与 ODE 采样的质量—多样性理论、以及蒸馏模型的可辨识性与模式覆盖保证。

## 自测与面试追问

1. **概念题**：DDPM 的逆向链与 DDIM 的逆向族本质区别是什么？$\eta$ 控制什么？  
   *要点*：DDPM 是马尔可夫链，每步注入独立噪声，逆向转移只依赖当前 $x_t$；DDIM 通过条件 $x_0$ 定义非马尔可夫线性高斯转移，共享前向边缘；$\eta$ 缩放逆向转移的方差（$\sigma_t^2=\eta\tilde\beta_t$），$\eta=0$ 确定、$\eta=1$ 回到 DDPM 类随机采样，介于两者可连续插值。
2. **推导题**：从保持 $q(x_{t-1}\mid x_0)$ 与 $q(x_t\mid x_0)$ 边缘的要求，推导 DDIM 转移的系数 $A,B$，并说明 $\eta=1$ 为何恢复 DDPM 后验均值。  
   *要点*：写 $x_{t-1}=Ax_t+Bx_0+Cz$，匹配均值与方差得到 $B=\sqrt{\bar\alpha_{t-1}}-A\sqrt{\bar\alpha_t}$、$A^2=(1-\bar\alpha_{t-1}-\sigma_t^2)/(1-\bar\alpha_t)$；取 $\sigma_t^2=\tilde\beta_t$ 代入即得 DDPM 后验的 $A,B$。
3. **计算题**：沿用 $\beta_1=0.1,\beta_2=0.2,x_2=0.5,x_0=1$，分别计算 DDPM（$z=0$）、DDIM（$\eta=0$）与 DDIM（$\eta=0.5$，不含随机项）的一步结果。  
   *提示*：DDPM 均值 $0.8373$；DDIM 确定性 $0.7404$；$\eta=0.5$ 时 $\sigma^2=0.03571$、$A=0.4792$、$B=0.5421$，无随机项均值 $0.4792\times0.5+0.5421=0.7817$。
4. **应用题**：EDM Heun 一步中 $\sigma_i=1,\sigma_{i+1}=0.5,x_i=1.2,D(1.2;1)=0.8,D(1.0;0.5)=0.85$，求 Euler 与 Heun 结果，并解释为什么 Heun 需要 2 次 NFE。  
   *要点*：Euler 预测 $d_i=0.4$，$x_{\mathrm{pred}}=1.0$；终点导数 $d_{i+1}=0.3$，Heun $=1.2-0.5\times(0.4+0.3)/2=1.025$；两次函数评估分别用于起点导数和终点校正。
5. **设计题**：你会如何在“高保真延时敏感”与“需要多样性与条件可控”两个场景之间选采样策略？请说明评估计划与风险。  
   *要点*：延时敏感选蒸馏/一致性/少步 ODE，但需额外训练、监控多样性/模式覆盖、条件一致性，并报告 NFE 与质量；多样性/条件可控选多步随机采样或调低 / 合适的 guidance，比较 precision/recall、FID、条件 CLIP 等、似然与人工评估。固定评估集、样本量、随机种子，并区分 score 误差与离散化误差。

## 参考资料与覆盖检查

- [Ho et al. 2020](source:ddpm-2020)：DDPM 祖先采样与逆向方差，NeurIPS 2020 同行评议。
- [Song et al. 2020/2021](source:song-2021-ddim)：DDIM 非马尔可夫族、确定性采样与 ODE 联系，ICLR 2021 同行评议。
- [Karras et al. 2022](source:karras-2022-edm)：EDM 参数化、时间步调度与 Euler/Heun 求解器设计空间，NeurIPS 2022 同行评议。
- [Salimans & Ho 2022](source:salimans-2022-progressive-distill)：渐进蒸馏，ICML 2022 同行评议。
- [Song et al. 2023](source:song-2023-consistency)：一致性模型与少步生成，ICML 2023 同行评议。

**覆盖检查。** 本单元对应知识数据要点：① 祖先采样与 DDPM 离散反向过程——见定义、算法与手算示例；② DDIM 非马尔可夫族与确定性采样——见推导 1 与手算示例；③ 高阶 ODE 求解器、DPM-Solver 与 EDM 参数化——见 EDM 定义、推导 2、算法三与比较表（DPM-Solver 作为高阶 ODE 求解器家族在比较表中列类型，本单元不展开其未在来源库中的具体论文实现）；④ 渐进蒸馏、一致性模型与少步生成——见定义、推导 3、4 与算法四；⑤ 采样步数、FID/似然、多样性与误差来源——见比较表、误区与自测。边界说明：前向链与 ELBO 归 [前向扩散](unit:fnd.dl.diffusion.forward)；score SDE、逆向 SDE 与概率流 ODE 的推导归 [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score)；条件 guidance 的交互与 CFG 归 [条件生成、分类器 Guidance 与 CFG](unit:fnd.dl.diffusion.guidance)；流匹配的独立路径训练归 [流匹配、Rectified Flow 与概率路径](unit:fnd.dl.diffusion.flow)。
