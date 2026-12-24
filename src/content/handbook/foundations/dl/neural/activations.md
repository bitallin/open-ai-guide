---
uid: fnd.dl.neural.activations
kind: unit
title: 激活函数与梯度特性
description: 从导数与饱和行为出发比较 sigmoid、tanh、ReLU、Leaky/PReLU、GELU 与 SiLU，推导死亡神经元、方差传播和激活—初始化联动，并说明经验结论的适用条件。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要激活函数：非线性与梯度形态

在 [从感知机到多层感知机](unit:fnd.dl.neural.mlp) 中，线性层的堆叠如果缺少非线性，会退化为单个仿射变换。激活函数承担两项职责：第一，提供**非线性**，让多层复合能够表示分片线性、弯曲或阶梯状的决策边界；第二，决定**梯度形态**，即反向传播时局部导数的大小、稀疏性与饱和行为，从而影响深层网络能否在有限步内得到有效梯度信号。

这两项职责常常互相牵制。sigmoid 与 tanh 光滑且有界，却在 $|x|$ 较大时导数趋近于零，深层的连乘会把梯度压到数值精度以下；ReLU 在正半轴导数恒为 1、计算便宜并产生稀疏激活，但负半轴导数为 0，可能让神经元永久“死亡”，且在零点不可微；GELU 与 SiLU 用平滑的概率门控替代硬截断，改善了部分优化表现，却不再是单调函数，也带来更高的计算成本与更复杂的理论分析。激活函数不是孤立的“零件选择”，它与初始化尺度（[初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)）、归一化（[批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization)）以及优化器共同决定深度可训练性。

学完本单元，你应能：

- 写出 sigmoid、tanh、ReLU、LeakyReLU、PReLU、ELU、GELU、SiLU 的定义与导数，并推导 sigmoid/tanh 的最大导数与饱和区渐近行为；
- 解释 ReLU 的稀疏激活来源、死亡神经元的条件，以及 Leaky/PReLU/ELU 如何保留负半轴梯度；
- 说明 GELU 与 SiLU 的门控解释、平滑性、非单调性以及精确 GELU 与 tanh 近似的差别；
- 推导 ReLU/PReLU 下方差传播的临界权重尺度，并把激活二阶矩与 He 初始化联系起来；
- 区分经验规律与数学定理：知道“GELU/SiLU 更好”“ReLU 必然稀疏”等说法在什么条件下成立、何时失效。

先修：[从感知机到多层感知机](unit:fnd.dl.neural.mlp) 中的逐元素激活与前向矩阵形式；[偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain) 中的复合函数求导；[概率分布](unit:fnd.math.probability.distributions) 中的正态分布与二阶矩。若对链式法则或期望运算不熟，应先补相应单元。

## 先修与直觉：门控、饱和与梯度流

把激活函数看成对线性打分 $z=w^\top x+b$ 的“门”：门决定让多少信号通过。理想的门应满足三点：足够非线性以扩展函数类；对有效输入区域保持足够大的局部增益；在常见输入分布下不把梯度压扁。

<figure class="theory-figure">
<svg viewBox="0 0 700 250" role="img" aria-labelledby="act-title act-desc" xmlns="http://www.w3.org/2000/svg">
<title id="act-title">常见激活函数及其导数的示意图</title>
<desc id="act-desc">左图为激活函数示意曲线：sigmoid 的两端趋近 0 和 1，tanh 的两端趋近负 1 和正 1，ReLU 在负半轴为 0、正半轴为恒等直线，GELU 在负区间有轻微负凹陷后在正区间接近恒等。右图为导数示意：sigmoid 导数在 0 处达到最大值约 0.25 并向两侧衰减，tanh 导数在 0 处为 1 并向两侧衰减，ReLU 导数在负半轴为 0、正半轴为 1 且在 0 处跳变。</desc>
<defs><marker id="act-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g stroke="#a8b6c4" stroke-width="1.2" fill="none">
<line x1="36" y1="125" x2="300" y2="125"/><line x1="168" y1="206" x2="168" y2="36"/>
<line x1="386" y1="125" x2="650" y2="125"/><line x1="518" y1="206" x2="518" y2="36"/>
</g>
<g font-family="sans-serif" font-size="11" fill="#586779">
<text x="286" y="140">z</text><text x="176" y="44">f(z)</text>
<text x="636" y="140">z</text><text x="526" y="44">f′(z)</text>
<text x="20" y="238">左：激活函数示意（未按统一比例）</text><text x="370" y="238">右：局部导数示意（未按统一比例）</text>
</g>
<g fill="none" stroke-width="2">
<path d="M40 192 C110 192, 130 128, 168 125 C206 122, 226 58, 296 58" stroke="#2b6cb0"/>
<path d="M40 198 C108 198, 132 126, 168 125 C204 124, 228 52, 296 52" stroke="#b7791f" stroke-dasharray="5 3"/>
<path d="M40 195 H168 L296 37" stroke="#057465"/>
<path d="M40 125 C90 125, 108 130, 150 124 C190 118, 212 112, 250 48 C268 28, 282 37, 296 37" stroke="#8a3a3a" stroke-dasharray="2 3"/>
<path d="M40 125 C92 125, 112 140, 158 136 C200 132, 228 70, 260 48 C274 36, 286 37, 296 37" stroke="#6b46c1" stroke-dasharray="6 2 2 2"/>
<path d="M390 125 C455 125, 470 88, 518 86 C566 84, 581 125, 646 125" stroke="#2b6cb0"/>
<path d="M390 125 C455 125, 472 50, 518 44 C564 38, 581 125, 646 125" stroke="#b7791f" stroke-dasharray="5 3"/>
<path d="M390 125 H518 M518 125 V44 H646" stroke="#057465"/>
</g>
<g font-family="sans-serif" font-size="11">
<text x="236" y="52" fill="#2b6cb0">sigmoid</text><text x="242" y="202" fill="#b7791f">tanh</text>
<text x="240" y="24" fill="#057465">ReLU</text><text x="48" y="216" fill="#8a3a3a">GELU</text><text x="58" y="30" fill="#6b46c1">SiLU</text>
<text x="540" y="76" fill="#2b6cb0">sigmoid′（最大 0.25）</text><text x="540" y="32" fill="#b7791f">tanh′（最大 1）</text>
<text x="540" y="112" fill="#057465">ReLU′（0/1 阶跃）</text>
</g>
</svg>
<figcaption>

图 1：常见激活函数（左）与局部导数（右）的定性示意。曲线用于建立“饱和—增益—稀疏”的直觉，精确定义与数值见正文；右图显示 sigmoid 的最大导数只有 0.25，而 tanh 在原点为 1、ReLU 在正半轴为 1，这正是不同初始化尺度需要配套设计的直接原因。

</figcaption>
</figure>

直觉的边界有三条：① 局部导数大小不等于整网梯度大小，权重矩阵的奇异值、层宽与残差也会放大或缩小信号；② “饱和”是相对输入分布而言的，若归一化把预激活保持在 0 附近，sigmoid/tanh 可以工作得很好，反之 ReLU 也可能因负偏置而大面积死亡；③ 导数处处很大也不代表容易优化，非单调、非凸的激活可能引入额外局部极小或数值不稳定。

## 定义、符号与假设：常见激活函数

以下 $\phi:\mathbb{R}\to\mathbb{R}$ 均为逐元素作用的实函数，$z$ 表示某一维预激活（linear layer 输出）。导数在不可微点按子梯度或分段导数处理。符号表如下：

| 符号 | 定义 |
| --- | --- |
| $\sigma(z)$ | $1/(1+e^{-z})$，logistic sigmoid |
| $\Phi(z)$ | 标准正态分布函数 $\frac12\bigl(1+\operatorname{erf}(z/\sqrt2)\bigr)$ |
| $\varphi(z)$ | 标准正态密度 $(2\pi)^{-1/2}e^{-z^2/2}$ |
| $H(t)$ | 阈值函数 $\mathbf 1[t>0]$（用于极限说明，不作可微训练） |
| $a$ | LeakyReLU/PReLU 的负半轴斜率（$a>0$） |

**定义（sigmoid 与 tanh）。**

$$
\sigma(z)=\frac{1}{1+e^{-z}},\qquad
\tanh(z)=\frac{e^z-e^{-z}}{e^z+e^{-z}}=2\sigma(2z)-1.
$$

sigmoid 值域为 $(0,1)$，tanh 值域为 $(-1,1)$；tanh 是零中心的，sigmoid 不是。二者在 $\mathbb{R}$ 上光滑（$C^\infty$）、单调递增。

**定义（ReLU 及其变体）。**

$$
\operatorname{ReLU}(z)=\max(0,z),\qquad
\operatorname{LeakyReLU}_a(z)=
\begin{cases}z,&z\ge0\\ az,&z<0,\end{cases}
$$

PReLU 把斜率 $a$ 变为可学习参数（每个通道或每层共享）；ELU 定义为 $z$（$z>0$）与 $\alpha(e^z-1)$（$z\le0$）的分段组合，其中 $\alpha>0$ 为超参数，负半轴饱和到 $-\alpha$。LeakyReLU/PReLU 在负半轴保留非零斜率，ELU 在负半轴平滑但逐渐饱和。

**定义（GELU 与 SiLU）。**

$$
\operatorname{GELU}(z)=z\,\Phi(z),\qquad
\operatorname{SiLU}(z)=z\,\sigma(z).
$$

GELU 来自 [Hendrycks & Gimpel 2016](source:hendrycks-2016) 的预印本；SiLU（也称为 Swish，当 $\beta=1$ 时）是 $z\sigma(z)$。二者都是 $C^\infty$ 光滑的、非单调的、在负半轴有一个小的负值区域，在正半轴近似恒等。GELU 的常用 tanh 近似为

$$
\operatorname{GELU}_{\tanh}(z)=\frac12 z\left[1+\tanh\left(\sqrt{\frac2\pi}\,(z+0.044715z^3)\right)\right],
$$

在常用区间上与精确 GELU 的偏差为 $10^{-4}$ 量级；精确实现使用 $\operatorname{erf}$，近似实现用 tanh 以适配某些硬件，但两者数值与梯度并不完全相同。SwiGLU 等门控前馈结构属于 [Transformer 块](unit:core.arch.block.ffn) 与 [GLU Variants Improve Transformer](source:glu-2020)，本单元不展开其矩阵门控结构，只讨论逐元素激活性质。

**假设与注意事项。** 下文推导默认输入到激活的预激活 $z$ 在某一层内近似独立同分布、零均值（对称），且权重与输入独立；这些是初始化分析的理想化假设，真实训练中相关性、偏置、归一化与残差会破坏它们。定义与导数结论（如 $\sigma'=\sigma(1-\sigma)$）对所有可微点无条件成立；方差传播与稀疏概率结论则依赖上述分布假设，属于近似分析而非恒等式。

## 推导：导数、饱和、死亡与方差传播

### 1. sigmoid 与 tanh 的导数及饱和行为

对 sigmoid 直接求导：

$$
\sigma'(z)=\frac{d}{dz}\frac{1}{1+e^{-z}}
=\frac{e^{-z}}{(1+e^{-z})^2}
=\frac{1}{1+e^{-z}}\cdot\frac{e^{-z}}{1+e^{-z}}
=\sigma(z)\bigl(1-\sigma(z)\bigr).
$$

利用 $1-\sigma(z)=\sigma(-z)$，有 $\sigma'(z)=\sigma(z)\sigma(-z)>0$，且在 $z=0$ 处 $\sigma'(0)=\frac12\cdot\frac12=\frac14$。因为 $\sigma(z)(1-\sigma(z))=u(1-u)$ 在 $u=\frac12$ 处最大，所以

$$
0<\sigma'(z)\le\frac14,\qquad \max_z\sigma'(z)=\frac14.
$$

当 $z\to+\infty$ 时，$\sigma(z)=1-e^{-z}+O(e^{-2z})$，故 $\sigma'(z)=e^{-z}+O(e^{-2z})\to0$；当 $z\to-\infty$ 时 $\sigma(z)=e^z+O(e^{2z})$，$\sigma'(z)=e^z+O(e^{2z})\to0$。这就是**饱和**：两侧导数指数衰减，只有 0 附近有可观增益。

由 $\tanh z=2\sigma(2z)-1$ 与链式法则，

$$
\frac{d}{dz}\tanh z=2\cdot2\sigma'(2z)=4\sigma(2z)\bigl(1-\sigma(2z)\bigr)=1-\tanh^2z.
$$

记 $t=\tanh z\in(-1,1)$，$1-t^2$ 在 $t=0$ 处取最大值 1，因此 $0<\tanh'(z)\le1$，$\tanh'(0)=1$。当 $|z|\to\infty$ 时，$\tanh z=\pm(1-2e^{-2|z|}+O(e^{-4|z|}))$，故 $1-\tanh^2 z\approx4e^{-2|z|}$，同样指数饱和，但中心增益是 sigmoid 的 4 倍且输出零中心。对深层网络，若每层局部导数为 $d_l$，链式法则给出梯度缩放上界 $\prod_{l=1}^{L}|d_l|$；例如每层都取最大值 $\frac14$ 时，$L=10$ 的乘积为 $4^{-10}\approx9.54\times10^{-7}$，即使每层都处于最佳工作点，sigmoid 的纯乘法通路也会显著衰减（实际网络可通过权重尺度补偿一部分，所以这不能单独推出“sigmoid 网络一定无法训练”）。

### 2. ReLU、死亡神经元与 Leaky/PReLU 的梯度

ReLU 在 $z>0$ 时 $\operatorname{ReLU}'(z)=1$，在 $z<0$ 时为 0，在 $z=0$ 不可微（自动微分框架在 $z=0$ 处通常取次梯度 0 或 1 之一；有限测度意义下该点不影响期望梯度）。因此

$$
\operatorname{ReLU}'(z)=\mathbf 1[z>0]\quad(\text{a.e.}),\qquad
\operatorname{ReLU}(z)=\int_{-\infty}^{z}\mathbf 1[u>0]\,du.
$$

它没有正半轴饱和，正区间信号可无损通过；代价是负区间梯度完全为零。**死亡神经元**是指某个隐藏单元对所有训练输入都有 $z_i\le0$，于是该单元输出恒为 0，反向梯度 $\partial L/\partial w_i=\cdots\cdot \mathbf 1[z_i>0]=0$，参数永远不会从当前数据更新；例如一维输入 $x\in[0,1]$、$w=-2$、$b=-0.5$ 时 $z=-2x-0.5<0$ 恒成立。死亡可由负偏置、过大的权重或过大的学习率一步把神经元推入全负区域引起；一旦发生，Adam 等优化器也无法恢复，因为没有梯度信号。

LeakyReLU 与 PReLU 将负半轴改为斜率 $a>0$：$\phi'(z)=1$（$z>0$）、$\phi'(z)=a$（$z<0$）。只要 $a>0$，神经元对任何输入都有非零局部梯度，不会永久死亡；代价是负半轴的输出无界（线性增长）且引入了超参数或可学习参数。ELU 在负半轴用 $\alpha(e^z-1)$，导数为 $\alpha e^z$，在 $z\to-\infty$ 时趋近 0（仍会饱和），在 0 附近过渡到正半轴的导数 1（$\alpha=1$ 时在 0 处一阶光滑）；它使负半轴输出有界且均值更接近零，但“均值为零”并非对所有输入分布与 $\alpha$ 都精确成立。

**稀疏性的条件。** 若某层的预激活 $z$ 服从均值为 0 的连续对称分布，则 $P(z>0)=\frac12$，即一半单元激活；若分布不对称（正偏置、负权重主导、归一化改变）稀疏比例会偏离 $\frac12$。因此“ReLU 带来稀疏激活”是**条件性经验现象**，不是固定比例定理；稀疏性可能带来表示效率与正则效果，也可能意味着容量浪费与梯度稀疏。

### 3. GELU 与 SiLU 的概率门控、平滑性与非单调性

GELU 可写成对输出门控的期望。令 $m\sim\operatorname{Bernoulli}(\Phi(z))$ 为与输入独立（条件于 $z$）的 0-1 随机变量，则

$$
\mathbb E[m z]=z\,\mathbb E[m]=z\Phi(z)=\operatorname{GELU}(z).
$$

直观上，$m$ 以“$z$ 超过标准正态噪声 $U\sim\mathcal N(0,1)$ 的概率”开启信号：$P(U\le z)=\Phi(z)$。因此输入越大越容易被保留，输入越负越容易被门控掉；与 ReLU 的硬门 $\mathbf 1[z>0]$ 相比，GELU 把硬阈值换成平滑的软门，过渡区（约 $-2$ 到 $2$）有非零斜率，且允许小幅负值通过。SiLU 是“sigmoid 自门控”：$z\sigma(z)$，没有额外的正态分布解释，但形状相似：正半轴近似恒等，负半轴被压向 0 并略带负值。

求导：由于 $\Phi'(z)=\varphi(z)$（标准正态密度），

$$
\operatorname{GELU}'(z)=\Phi(z)+z\varphi(z),
$$

$$
\frac{d}{dz}\bigl(z\sigma(z)\bigr)=\sigma(z)+z\sigma'(z)
=\sigma(z)\bigl(1+z(1-\sigma(z))\bigr).
$$

两者都是 $C^\infty$ 光滑函数，严格来说不是单调函数：GELU 在 $z\approx-0.75$ 附近取到约 $-0.17$ 的极小值，SiLU 在 $z\approx-1.28$ 附近取到约 $-0.28$ 的极小值；导数在正区间某些点可略大于 1（例如 $\operatorname{GELU}'(1.41)\approx1.129$），在负区间有小幅负值。非单调性意味着“激活函数越大梯度越大”的单调直觉失效，但对于小批量优化，光滑的软门控常报告更平滑的梯度与更好的收敛（这是 [Hendrycks & Gimpel 2016](source:hendrycks-2016) 等工作的经验观察，不是“对所有任务、所有初始化都更优”的定理）。

### 4. 从激活二阶矩到方差传播与初始化

考虑一层线性变换后接逐元素激活：$z_j=\sum_{i=1}^{n}W_{ji}x_i+b_j$，$h_j=\phi(z_j)$。设 $x_i$ 独立同分布、均值 0、方差 $q_x=\mathbb E[x_i^2]$，$W_{ji}$ 独立同分布、均值 0、方差 $\sigma_w^2$，且 $b_j=0$。则

$$
\mathbb E[z_j]=\sum_i\mathbb E[W_{ji}]\mathbb E[x_i]=0,
\qquad
\operatorname{Var}(z_j)=\sum_{i=1}^{n}\mathbb E[W_{ji}^2]\mathbb E[x_i^2]=n\sigma_w^2 q_x.
$$

对激活输出记 $q_h=\mathbb E[h_j^2]$。若 $\phi=\operatorname{ReLU}$ 且 $z_j$ 的分布关于 0 对称，则正负两半对二阶矩贡献相同：$\mathbb E[z_j^2\mathbf 1[z_j>0]]=\frac12\mathbb E[z_j^2]$，因此

$$
q_h=\mathbb E\bigl[\operatorname{ReLU}(z_j)^2\bigr]
=\frac12 n\sigma_w^2 q_x.
$$

若希望激活的二阶矩在层间保持不变（$q_h=q_x$），需要

$$
n\sigma_w^2\cdot\frac12=1
\;\Longleftrightarrow\;
\sigma_w^2=\frac{2}{n},
\qquad W_{ji}\sim\mathcal N\!\left(0,\frac{2}{n}\right).
$$

这正是 [He 等 2015](source:he-2015-prelu) 的 He 初始化（fan-in 为 $n$）。对 PReLU，负半轴输出为 $az$，对称假设下

$$
\mathbb E[\phi(z)^2]
=\frac12\mathbb E[z^2]+\frac12 a^2\mathbb E[z^2]
=\frac{1+a^2}{2}\,\mathbb E[z^2]
=\frac{1+a^2}{2}n\sigma_w^2 q_x,
$$

故临界条件为

$$
\sigma_w^2=\frac{2}{(1+a^2)n}.
$$

当 $a=0$ 退化为 ReLU 的 $2/n$；当 $a\to1$ 退化为线性激活的 $1/n$。对 tanh 在小信号区 $\tanh z\approx z$，临界尺度为 $\sigma_w^2\approx1/n$；完整的前向—反向双向方差推导、Xavier 的 $2/(n_{\text{in}}+n_{\text{out}})$ 以及梯度连乘分析放在 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)，这里只强调：**激活的二阶矩系数 $c_\phi=\mathbb E[\phi(z)^2]/\mathbb E[z^2]$ 直接进入初始化公式**，因此换激活而不换初始化会改变信号尺度；这正是“激活选择与初始化联动”的定量含义。

反向传播时，局部导数也进入方差。对 ReLU，$\phi'(z)=\mathbf 1[z>0]$，在对称假设下 $\mathbb E[\phi'(z)^2]=\frac12$；若上游梯度各分量独立且与当前层权重独立，则反向传回的梯度二阶矩被因子 $n\sigma_w^2\cdot\frac12$ 缩放，与正向保持相同的临界尺度（宽度不相等时前向用 fan-in、反向用 fan-out，取折中或按前向定义是工程惯例）。对 sigmoid，$\mathbb E[\sigma'(z)^2]$ 取决于 $z$ 的分布；若 $z$ 集中在 0 附近，最大约 $1/16$，若饱和则更小，因此 sigmoid/tanh 应配合更小/更合适的权重尺度（Xavier）与归一化使用；对 GELU/SiLU，导数二阶矩与激活本身都依赖输入分布，没有独立的“万能常数”，需经验校准（通常沿用 He 或 Xavier 量级并配合归一化）。

## 算法、机制与复杂度：激活的前向、反向与数值实现

```text
输入: 预激活 Z (B×d), 激活类型/超参 a, 前向缓存
if ReLU:
    H ← max(Z, 0);   M ← (Z > 0)
elif LeakyReLU/PReLU:
    H ← where(Z > 0, Z, a·Z);   M_pos ← (Z > 0)
elif sigmoid:
    H ← σ(Z)
elif tanh:
    H ← tanh(Z)
elif GELU:
    H ← Z·Φ(Z)                   # 或 tanh 近似; 需缓存 Φ(Z), φ(Z)
elif SiLU:
    H ← Z·σ(Z)                   # 需缓存 σ(Z)
反向: 给定 G = ∂L/∂H
if ReLU:           ∂L/∂Z ← G ⊙ M
if Leaky/PReLU:    ∂L/∂Z ← G ⊙ where(Z > 0, 1, a)
if sigmoid:        ∂L/∂Z ← G ⊙ H ⊙ (1 - H)
if tanh:           ∂L/∂Z ← G ⊙ (1 - H²)
if GELU:           ∂L/∂Z ← G ⊙ (Φ(Z) + Z φ(Z))
if SiLU:           ∂L/∂Z ← G ⊙ σ(Z) ⊙ (1 + Z(1 - σ(Z)))
```

**复杂度与实现要点。** 所有激活都是逐元素操作，前向与反向时间均为 $O(Bd)$，空间为 $O(Bd)$ 的输出或缓存（ReLU 可用布尔掩码，位压缩可省内存；GELU/SiLU 需保存中间量或从输入重算）。主导开销在激活的超越函数：ReLU 仅比较与乘法，LeakyReLU/PReLU 仅多一个条件选择；sigmoid/tanh 需要 exp 或专门的近似；精确 GELU 需要 erf（许多库用多项式/tanh 近似）。在混合精度训练中，sigmoid、exp、GELU 的中间值容易在 fp16 下溢出或下溢，通常以 fp32 计算关键中间量（见 [混合精度、梯度裁剪与数值稳定性](unit:fnd.dl.training.numeric-stability)）。数值稳定实现应避免直接计算 $e^{z}$ 溢出：例如 sigmoid 使用分段表达式，或依赖库中稳定的 `tanh`/`log1p` 实现；`softplus(z)=\log(1+e^z)` 在 $z$ 大时也应使用 $\max(z,0)+\log(1+e^{-|z|})$。

## 手算示例：导数、死亡神经元与方差传播

### 例 1：sigmoid/tanh 在若干点的值与导数

利用 $\sigma'(z)=\sigma(z)(1-\sigma(z))$、$\tanh'(z)=1-\tanh^2 z$：

| $z$ | $\sigma(z)$ | $\sigma'(z)$ | $\tanh(z)$ | $\tanh'(z)$ |
| --- | --- | --- | --- | --- |
| 0 | 0.5000 | 0.2500 | 0.0000 | 1.0000 |
| 1 | 0.7311 | 0.1966 | 0.7616 | 0.4200 |
| 2 | 0.8808 | 0.1050 | 0.9640 | 0.0707 |
| 4 | 0.9820 | 0.0177 | 0.9993 | 0.0013 |
| -2 | 0.1192 | 0.1050 | -0.9640 | 0.0707 |

可以看到 $z=2$ 时 sigmoid 导数只剩 0.105，$z=4$ 时只有 0.0177；tanh 在 $z=2$ 时导数 0.0707，$z=4$ 时 0.0013。若一个 5 层 tanh 网络中每层预激活都在 $|z|\approx2$，则典型乘积因子约 $0.0707^5\approx1.8\times10^{-6}$；相反在 $z\approx0$ 附近每层导数约 1，乘积不会因激活本身衰减。这解释了为什么“保持预激活在 0 附近”与归一化、初始化相关。

### 例 2：ReLU、GELU、SiLU 的值与导数

在 $z=1$：ReLU $=1$，导数 $=1$；GELU $=1\cdot\Phi(1)=0.8413$，导数 $\Phi(1)+1\cdot\varphi(1)=0.8413+0.2420=1.0833$；SiLU $=1\cdot\sigma(1)=0.7311$，导数 $\sigma(1)(1+1\cdot(1-\sigma(1)))=0.7311\times1.2689=0.9277$。

在 $z=-1$：ReLU $=0$，导数 $=0$；GELU $=-1\cdot\Phi(-1)=-0.1587$，导数 $\Phi(-1)-1\cdot\varphi(-1)=0.1587-0.2420=-0.0833$；SiLU $=-0.2689$，导数 $\sigma(-1)(1-1\cdot(1-\sigma(-1)))=0.2689\times(1-0.7311)=0.0723$。可以看到 GELU 在负区间仍有小负值且导数可为负；SiLU 在 $-1$ 的导数已接近零，但正区间（如 $z=1$）仍保持约 0.93 的增益，不会像 ReLU 那样对负输入完全硬截断（不过两者在负区间都有“软死亡”风险）。

### 例 3：ReLU 与 PReLU 的方差传播与初始化

设输入 $n=100$ 维、各分量独立、均值 0、$q_x=1$，权重 $W_{ji}\sim\mathcal N(0,\sigma_w^2)$，偏置为 0。先取 $\sigma_w^2=1/n=0.01$：预激活方差 $n\sigma_w^2 q_x=1$；对 ReLU，$q_h=\frac12\cdot1=0.5$。若下一层继续用 $\sigma_w^2=0.01$，则下一层预激活方差为 $100\cdot0.01\cdot0.5=0.5$，每层乘 $0.5$，10 层后 $q=0.5^{10}=9.77\times10^{-4}$，信号趋近零。

改用 He 初始化 $\sigma_w^2=2/n=0.02$（标准差 $\sqrt{0.02}=0.1414$）：预激活方差 $100\cdot0.02=2$，ReLU 输出 $q_h=\frac12\cdot2=1$，各层保持 $q=1$。若激活是 PReLU、$a=0.25$，则 $c_\phi=(1+a^2)/2=(1+0.0625)/2=0.53125$；取相同的 $\sigma_w^2=0.02$ 时每层因子 $100\cdot0.02\cdot0.53125=1.0625$，会缓慢增长；按公式 $\sigma_w^2=2/((1+a^2)n)=2/(1.0625\cdot100)\approx0.01882$ 才能保持 $q=1$。这说明 PReLU 的负斜率会把最优权重方差略微调小。

### 例 4：一维死亡 ReLU

取单个 ReLU 单元 $h=\max(0,wx+b)$，训练数据 $x\in[0,1]$。若 $w=-2,b=-0.5$，则对所有 $x\in[0,1]$，$z=-2x-0.5\le-0.5<0$，$h\equiv0$，且 $\partial L/\partial w=(\partial L/\partial h)\cdot0\cdot x=0$、$\partial L/\partial b=0$。神经元永久输出 0，无法通过梯度恢复。若将激活改为 $\operatorname{LeakyReLU}_{0.1}$，则 $h=-0.1(2x+0.5)$，导数 $\partial h/\partial w=-0.1x$ 非零，参数仍可被更新进而有机会离开全负区。

## 比较与权衡：激活函数谱系

| 激活函数 | 定义与值域 | 导数 | 饱和/死亡 | 平滑性 | 计算代价 | 典型场景 |
| --- | --- | --- | --- | --- | --- | --- |
| sigmoid | $1/(1+e^{-z})$，$(0,1)$ | $\sigma(1-\sigma)\le1/4$ | 两侧饱和，梯度指数衰减 | $C^\infty$，非零中心 | 需 exp | 二分类输出、门控（作为输出时属单元 5） |
| tanh | $\frac{e^z-e^{-z}}{e^z+e^{-z}}$，$(-1,1)$ | $1-\tanh^2\le1$ | 两侧饱和，中心增益 1 | $C^\infty$，零中心 | 需 exp | RNN/旧式隐藏层、需要零中心的有界表示 |
| ReLU | $\max(0,z)$，$[0,\infty)$ | 1（正）/0（负），0 点不可微 | 正半轴不饱和；负半轴死亡 | 分段线性 | 极低（比较） | CNN/MLP 默认基线、深层网络 |
| LeakyReLU / PReLU | 负半轴 $az$，$a>0$ | 1 / $a$ | 负半轴仍有梯度；线性无界 | 除 0 点外线性 | 低；PReLU 多参数 | 缓解死亡神经元、小网络/CNN |
| ELU | 负半轴 $\alpha(e^z-1)$ | 1 / $\alpha e^z$ | 负半轴平滑饱和到 $-\alpha$ | 负半轴光滑；0 处左右导数为 $\alpha$ 与 1（$\alpha=1$ 时 $C^1$） | 需 exp | 希望零均值与平滑负半轴 |
| GELU | $z\Phi(z)$，约 $[-0.17,\infty)$ | $\Phi(z)+z\varphi(z)$ | 无硬饱和；负区间有负值；非单调 | $C^\infty$ | erf/tanh 近似 | Transformer FFN、现代 MLP |
| SiLU / Swish | $z\sigma(z)$，约 $[-0.28,\infty)$ | $\sigma(1+z(1-\sigma))$ | 正区间近似恒等；负区间软门控；非单调 | $C^\infty$ | 需 exp/近似 | 现代网络与 SwiGLU 门控前馈的组成直觉 |

**选择逻辑。** 若深度大且没有归一化/残差，sigmoid/tanh 因中心增益 ≤1 更依赖合适初始化；ReLU 因正区间不饱和成为 2010 年代深层网络的主力，但需处理死亡神经元与零中心问题；LeakyReLU/PReLU 以少量额外计算换取负区间梯度；GELU/SiLU 用平滑软门控替代硬截断，经验上在 Transformer/大规模预训练中表现良好，并被 LLaMA 等采用（[llama-2023](source:llama-2023) 采用 SwiGLU + RMSNorm，Swish 类门控的推广见 [glu-2020](source:glu-2020)）。但不同激活的差距常小于初始化、归一化、架构与数据的影响，且“GELU/SiLU 优于 ReLU”多为特定基准上的经验结论，不能当作普遍定理；此外 GELU 的精确与近似版本、SiLU 与 SwiGLU 并非同一组件（后者是两层线性投影的门控积，属 FFN 结构）。

## 成立条件、反例与误区

1. **“sigmoid 因为导数最大只有 1/4，所以任何深层 sigmoid 网络都无法训练。”** 不准确。导数上界给出的是最坏情况下的局部乘性因子；权重矩阵的奇异值若大于 1 可以补偿，归一化也能把预激活保持在非饱和区。准确表述是：在未做尺度管理且预激活落入饱和区时，sigmoid 的连乘梯度会指数衰减；采用小/适中权重初始化、归一化、残差与合理输入范围时，sigmoid 网络仍可训练。
2. **“ReLU 一定比 sigmoid/tanh 好。”** 经验规律而非定理。ReLU 缓解正区间饱和、计算便宜，但会产生死亡神经元、输出非零中心、无界激活；在需要输出有界/零中心或小网络场景，tanh、ELU、GELU 可能更合适；不同任务、深度与初始化下的最佳激活需实验确定。
3. **“ReLU 的稀疏激活比例一定是 50%。”** 条件性结论。只有当预激活在无偏置、对称分布下才近似一半；偏置、权重分布、归一化与数据偏斜都会改变比例。某些输入下 ReLU 可能几乎全激活或几乎全死亡，稀疏度不是激活函数的固定属性。
4. **“LeakyReLU/PReLU 消除了死亡神经元，因此不会出现梯度问题。”** 它们只保证负半轴有非零斜率；若学习率过大、权重爆炸、数值溢出或上游梯度为零，仍可能训练失败。斜率 $a$ 过大会让负半轴近似线性，削弱非线性；PReLU 还引入额外参数与过拟合风险。
5. **“GELU/SiLU 总是优于 ReLU，所以应无条件替换。”** 经验性。GELU/SiLU 的光滑门控在若干大规模模型上报告更好结果，但并非所有数据/预算/硬件上一致；它们需要 exp/erf，推理成本更高，且非单调性会让某些理论工具（如单调激活的逼近论证）不直接适用。引用时应写清实验范围与比较条件。
6. **“激活函数必须在每点可微，否则反向传播不成立。”** 错误。反向传播链式法则要求几乎处处可微且子梯度可用；ReLU、max pooling 等分段可微操作在工程中通过次梯度/分段导数工作。真正的问题是：在不可微点处的选择是约定而非唯一数学导数；若目标函数在这些点依赖测度集中的取值（如离散 argmax），梯度可能无意义，需要平滑松弛或替代估计。
7. **“tanh 导数最大为 1，所以不会梯度消失。”** 不准确。导数上界为 1 只说明中心区不放大；两侧饱和区导数指数趋零，连乘仍会消失；而 sigmoid 的中心增益 1/4 更小。梯度消失也不只由激活造成，还受权重尺度、深度、损失与归一化影响。
8. **“初始化公式对所有激活都一样，换激活不必调初始化。”** 错误。He 的 $2/n$ 来自 ReLU 的二阶矩系数 $\frac12$；PReLU 需要 $2/((1+a^2)n)$；tanh/线性小信号区常用 $2/(n_{\text{in}}+n_{\text{out}})$（Xavier）；GELU/SiLU 没有闭式线性系数，通常沿用经验尺度并依赖归一化。忽略联动会导致激活方差随深度指数漂移（见例 3 与单元 4）。

**边界与失效条件。** 本单元的方差推导基于独立同分布、零均值、权输入独立的近似；真实网络的激活相关、偏置非零、归一化改变分布、残差使不同层相加，都会使精确的二阶矩偏离公式。因此初始化公式是“启动时的尺度匹配”而非训练全程的保证；激活函数也不会修复数据无关问题、标签噪声或优化器超参数错误。反向传播的通用算法与梯度检验见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，深层梯度流的完整分析见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)。

## 前沿与开放问题

- **Transformer 内部激活与 FFN 特征的可解释性。** 2024 年 arXiv 综述 [A Primer on the Inner Workings of Transformer-based Language Models](source:mech-primer-2024) 梳理了 Transformer 内部组件（包括前馈网络与激活）的机制可解释性研究；开放问题在于 GELU/SwiGLU 等激活下的神经元/特征是否具有稳定语义、是否存在跨模型可迁移的稀疏特征分解，以及可解释性与性能之间的因果关系。
- **非线性动力学与特征学习。** 2025 年 ICML Position Track 论文 [Nam 等](source:layerwise-linear-2025) 主张用逐层线性模型解析神经坍缩、涌现、懒惰/丰富机制与 grokking；2026 年 arXiv 预印本 [He 等](source:modular-grokking-2026) 在模加法任务中研究 Fourier 特征、lottery ticket 与 grokking 动力学。这些工作关注“非线性激活如何让网络在训练中形成结构化特征”，而非哪种逐元素函数在单点上更好；其结论多为受控任务/理论模型，能否推广到现代大模型的 FFN 激活仍开放。
- **激活设计与硬件/低精度协同。** 现代模型在 FFN 中使用 GELU 或 SwiGLU 类门控，激活近似（tanh 近似 GELU、快速 sigmoid）与混合精度训练会同时改变数值误差与梯度；2024 年 arXiv 预印本 [Scaling Laws for Precision](source:precision-scaling-2024) 讨论精度与规模/数据量的耦合，但“具体激活近似在低精度下对收敛与校准的因果影响”仍缺少系统理论。
- **经验优于理论的缺口。** 为什么光滑门控在深层优化中常更稳定、非单调激活为何不损害（甚至有助于）优化、以及如何从函数逼近与优化动力学推出激活选择的充分条件，目前没有统一定论；多数结论仍依赖基准实验，阅读时应核对数据、模型规模与初始化设置。

## 自测与面试追问

1. **推导题**：证明 $\sigma'(z)=\sigma(z)(1-\sigma(z))\le1/4$，并写出 $\tanh'(z)$ 与 sigmoid 导数的关系。  
   *答案要点*：直接对 $1/(1+e^{-z})$ 求导并整理；利用 $u(1-u)$ 在 $u=1/2$ 的最大值；由 $\tanh z=2\sigma(2z)-1$ 得 $\tanh'(z)=4\sigma'(2z)=1-\tanh^2 z$。
2. **概念题**：什么是死亡 ReLU？给出一个具体参数例子，并说明 LeakyReLU 为什么能缓解、是否彻底解决。  
   *答案要点*：对所有训练输入预激活 $\le0$ 的 ReLU 单元输出恒 0、梯度恒 0；例子 $w=-2,b=-0.5,x\in[0,1]$；LeakyReLU 负半轴斜率为 $a>0$，保留非零梯度，因此一般不会永久死亡；但不能解决梯度爆炸、上游零梯度、数值溢出等问题。
3. **计算题**：设 $z=1$，计算 GELU、SiLU 的值与导数（已知 $\Phi(1)=0.8413$、$\varphi(1)=0.2420$、$\sigma(1)=0.7311$）。  
   *答案要点*：GELU $=0.8413$，导数 $=0.8413+0.2420=1.0833$；SiLU $=0.7311$，导数 $=0.7311(1+1\times0.2689)=0.9277$；可与 ReLU（值 1、导数 1）对比。
4. **推导/应用题**：输入维数 $n=100$、输入方差 1、权重对称零均值，分别用 ReLU、PReLU($a=0.25$)、线性激活，写出保持激活方差为 1 的权重方差并解释差异。  
   *答案要点*：线性 $1/n=0.01$；ReLU $2/n=0.02$（因为一半区域截断，二阶矩为一半）；PReLU $2/((1+a^2)n)\approx0.01882$；差异来自激活二阶矩系数 $c_\phi$。本题为自测，不是企业真题。
5. **设计/诊断题**：训练深层 MLP 时发现前几层激活几乎全为 0、损失不下降；给出至少三种可能原因与对应检查/修正。  
   *答案要点*：负偏置/权重初始化过大导致死亡 ReLU——检查各层激活均值与零比例，改用 He 初始化/较小学习率/LeakyReLU 或 GELU；输入未归一化或尺度不匹配——检查预激活方差并按激活二阶矩调整初始化/归一化；上游梯度为零（如损失或输出层配置错）——检查梯度范数与输出层；不要只换激活而忽略初始化与优化器。

## 参考资料与覆盖检查

- Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun, *Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification*（ICCV 2015，同行评议）：PReLU 与 He 初始化、ReLU/PReLU 方差分析（[he-2015-prelu](source:he-2015-prelu)）。
- Dan Hendrycks & Kevin Gimpel, *Gaussian Error Linear Units (GELUs)*（2016，arXiv 预印本）：GELU 定义、概率解释与 tanh 近似（[hendrycks-2016](source:hendrycks-2016)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：第 6 章激活函数、饱和与 ReLU 讨论（[goodfellow-dl](source:goodfellow-dl)）。
- Noam Shazeer, *GLU Variants Improve Transformer*（2020，arXiv 预印本）：SwiGLU 等门控前馈变体的经验比较（[glu-2020](source:glu-2020)）。
- Christopher M. Bishop & Hugh Bishop, *Deep Learning: Foundations and Concepts*（Springer, 2024）：现代激活、初始化与网络训练视角（[bishop-dl](source:bishop-dl)）。

**覆盖检查。** 本单元对应知识数据要点：① sigmoid、tanh 的饱和区与梯度消失——见“推导 1”、例 1 与误区 1/7；② ReLU 稀疏激活、死亡神经元与 Leaky 变体——见“推导 2”、例 4 与比较表；③ GELU/SiLU 的概率门控形式与平滑性——见“推导 3”、例 2 与图 1；④ 激活选择与初始化、深度可训练性的联动——见“推导 4”、例 3 与误区 8。边界：激活的逐点性质在此；完整的梯度计算见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，Xavier/He 的双向方差与残差梯度流见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)，归一化层结构与放置见 [深度网络架构与归一化](topic:fnd.dl.architecture)，SwiGLU 的矩阵门控结构见 [Transformer 块](unit:core.arch.block.ffn)。
