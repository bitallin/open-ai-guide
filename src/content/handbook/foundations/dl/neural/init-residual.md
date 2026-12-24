---
uid: fnd.dl.neural.init-residual
kind: unit
title: 初始化、梯度流与残差连接
description: 从方差传播推导 Xavier、He 与 PReLU 初始化，解释连乘 Jacobian 导致的梯度消失与爆炸，并展开残差块恒等路径的梯度传播与归一化协同。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么初始化与残差决定深度可训练性

[从感知机到多层感知机](unit:fnd.dl.neural.mlp) 说明了更深的网络原则上可以表示更复杂的函数，[反向传播与计算图](unit:fnd.dl.neural.backprop) 给出了计算梯度的算法。但在实践中，**表达能力并不自动转化为可训练性**：若每层把信号的方差乘以一个略小于 1 的因子，经过 50 层后方差会衰减到 $10^{-15}$ 量级，梯度与激活一起消失；若因子略大于 1，则方差指数增长并引发溢出与梯度爆炸。更糟的是，简单地把普通网络堆到上百层，训练误差反而可能比浅网络更高——这不是过拟合，而是优化本身出了问题（[He 等 2016](source:he-2016-resnet) 将这一现象称为退化问题）。

初始化要回答的是：在训练开始时，如何选择每层权重的尺度，使前向激活与反向梯度在层间保持稳定，不因深度指数衰减或增长？残差连接要回答的是：在训练过程中，即使某些层难以优化，能否提供一条恒等路径，让信号和梯度直接跨层传播，使深层网络至少不劣于对应的浅层网络？归一化手段（BatchNorm、LayerNorm、RMSNorm）则从另一侧稳定每层的激活尺度与优化景观；它与初始化、残差共同改善深度可训练性，但三者的角色与边界必须分清。

学完本单元，你应能：

- 在独立同分布、零均值假设下推导单层前向方差递推 $q_l=n_{l-1}\sigma_w^2c_\phi q_{l-1}$，并得到 ReLU 的 He 条件与线性/tanh 的 Xavier 条件；
- 推导反向传播的方差递推，说明前向与反向对 $n_{\text{in}}$、$n_{\text{out}}$ 的不同要求，以及 PReLU 的 $(1+a^2)$ 修正；
- 用连乘 Jacobian 与标量因子模型解释梯度消失/爆炸，明确其成立条件与局限；
- 写出残差块 $y=x+F(x)$ 的梯度 $\bar x=\bar y+J_F^\top\bar y$ 与多块展开，说明恒等路径为何缓解退化，以及何时残差也无法挽救；
- 区分初始化、归一化与残差的作用，诊断常见训练故障并说明“零初始化”“He 适用于所有激活”等误区的错误所在。

先修：[激活函数与梯度特性](unit:fnd.dl.neural.activations)（二阶矩与导数）、[反向传播与计算图](unit:fnd.dl.neural.backprop)（Jacobian 与伴随变量）、[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)（范数与谱视角）以及 [概率分布](unit:fnd.math.probability.distributions)（期望与方差）。归一化层的定义与放置见 [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization)，残差流和 Pre-LN/Post-LN 在 Transformer 中的结构见 [残差流与块结构](unit:core.arch.block.residual) 与 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)，本单元不重复其公式。

## 先修与直觉：信号与梯度都是需要守恒的尺度

把一层网络看成对信号做两步操作：线性混合 $z=Wh$ 把 $n$ 个近似独立的输入分量按权重加权求和，通常会把方差放大 $n\sigma_w^2$ 倍；逐元素激活 $\phi$ 再按输入分布决定保留多少二阶矩（例如 ReLU 只保留正半轴，约一半）。如果每层的总因子恰好为 1，方差在层间保持平稳；小于 1 则指数衰减，大于 1 则指数增长。反向传播时，上游梯度经过转置权重与激活导数传回，同样存在每层因子，但权重形状变为 $n_{\text{out}}$ 而不是 $n_{\text{in}}$。**前向与反向要同时稳定，才谈得上深层可训练。**

<figure class="theory-figure">
<svg viewBox="0 0 680 240" role="img" aria-labelledby="init-title init-desc" xmlns="http://www.w3.org/2000/svg">
<title id="init-title">初始化尺度对深层信号的影响与残差恒等路径</title>
<desc id="init-desc">左图是信号方差随深度变化的示意：初始化过小时曲线指数下降趋于零，He/Xavier 临界尺度保持水平，初始化过大时曲线指数上升。右图是残差块 y 等于 x 加 F(x)：输入 x 沿上方恒等捷径直达加法节点，另一条支路经过 F(x)；反向时梯度沿两条路径相加，恒等捷径提供不经过 F 的直通梯度。</desc>
<defs><marker id="ir-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker><marker id="ir-arrow2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker></defs>
<g stroke="#a8b6c4" stroke-width="1.2" fill="none">
<line x1="36" y1="180" x2="280" y2="180"/><line x1="36" y1="180" x2="36" y2="28"/>
<line x1="370" y1="180" x2="650" y2="180"/><line x1="370" y1="180" x2="370" y2="28"/>
</g>
<g font-family="sans-serif" font-size="11" fill="#586779">
<text x="244" y="198">深度 l</text><text x="14" y="38">方差 q_l</text>
<text x="508" y="198">前向信号</text><text x="14" y="38"></text>
</g>
<g fill="none" stroke-width="2">
<path d="M44 62 C100 70, 170 140, 272 174" stroke="#8a3a3a"/>
<line x1="44" y1="104" x2="272" y2="104" stroke="#057465"/>
<path d="M44 150 C100 145, 170 100, 272 34" stroke="#b7791f"/>
</g>
<g font-family="sans-serif" font-size="10">
<text x="198" y="166" fill="#8a3a3a">过小： q_l → 0</text>
<text x="194" y="96" fill="#057465">临界： q_l = 常数</text>
<text x="194" y="40" fill="#b7791f">过大： q_l 指数增长</text>
</g>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="392" y="78" width="64" height="34" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="414" y="100">x</text>
<rect x="520" y="50" width="88" height="34" rx="6" fill="#eef6f4" stroke="#057465"/><text x="532" y="72">F(x)</text>
<circle cx="528" cy="132" r="14" fill="#fff7ea" stroke="#b57b22"/><text x="522" y="137" font-size="15">+</text>
<rect x="588" y="114" width="56" height="34" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="608" y="136">y</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#ir-arrow)">
<path d="M456 92 H500"/><path d="M500 92 C510 92, 512 67, 520 67"/>
<path d="M456 100 C480 124, 504 128, 514 130"/>
<path d="M608 67 C636 67, 642 104, 640 114"/>
<path d="M542 132 H586"/>
</g>
<g stroke="#057465" stroke-width="1.6" fill="none" marker-end="url(#ir-arrow2)" stroke-dasharray="5 3">
<path d="M610 150 C560 190, 450 182, 420 118"/>
</g>
<text x="456" y="184" font-family="sans-serif" font-size="11" fill="#057465">反向：梯度沿 x 捷径与 F 支路相加</text>
</svg>
<figcaption>

图 1：左图是方差传播的定性示意（临界尺度下激活二阶矩稳定；过小/过大分别指数衰减/增长）。右图是残差块：$y=x+F(x)$，恒等捷径不经过 $F$；反向时 $\bar x=\bar y+J_F^\top\bar y$，即使 $F$ 支路梯度很小，直通路径仍能传递梯度（但不能抵抗 $F$ 主动抵消 $x$ 的情形）。

</figcaption>
</figure>

直觉的边界：方差传播是**均值场近似**，假设同层单元独立同分布、权重零均值、输入与权重独立且忽略偏置；真实网络存在相关性、有限宽度涨落、归一化引入的批间/通道间耦合以及残差相加。因此初始化公式保证的是“初始化瞬间的典型尺度”，不是训练全程的梯度上界；残差也不是万能药，若 $F(x)\approx -x$ 或整体输出被强烈缩放，恒等路径并不能保证不消失。下面的推导会明确这些假设。

## 定义、符号与假设：方差传播、初始化与残差块

**定义 1（层的方差传播）。** 对第 $l$ 层，记输入 $h^{(l-1)}\in\mathbb{R}^{n_{l-1}}$ 各分量的二阶矩为 $q_{l-1}=\mathbb E[(h_j^{(l-1)})^2]$，预激活 $z^{(l)}=W^{(l)}h^{(l-1)}+b^{(l)}$，激活 $h^{(l)}=\phi(z^{(l)})$，$q_l=\mathbb E[(h_i^{(l)})^2]$。假设 $b^{(l)}=0$；$W^{(l)}_{ij}$ 独立同分布、均值 0、方差 $\sigma_w^2$，与 $h^{(l-1)}$ 独立；同层输入分量独立同分布。对零均值对称分布的预激活，定义前向与反向的二阶矩系数

$$
c_\phi:=\frac{\mathbb E[\phi(z)^2]}{\mathbb E[z^2]},\qquad
c'_\phi:=\mathbb E[\phi'(z)^2].
$$

例如 ReLU 有 $c_\phi=c'_\phi=\frac12$，PReLU($a$) 有 $c_\phi=c'_\phi=\frac{1+a^2}{2}$，线性激活有 $c_\phi=c'_\phi=1$。下文会在具体激活处使用这些系数；当预激活分布不零均值或不对称时，系数需要按实际分布重新计算，不能直接套用。

**定义 2（Xavier/Glorot 与 He/Kaiming 初始化）。** 对形状 $n_{\text{in}}\times n_{\text{out}}$ 的权重矩阵：

- **Xavier/Glorot 正态**：$W_{ij}\sim\mathcal N(0,\sigma_w^2)$，其中 $\sigma_w^2=\dfrac{2}{n_{\text{in}}+n_{\text{out}}}$；均匀版本 $W_{ij}\sim U[-r,r]$，$r=\sqrt{6/(n_{\text{in}}+n_{\text{out}})}$。
- **He/Kaiming 正态（ReLU）**：$W_{ij}\sim\mathcal N(0,2/n_{\text{in}})$；均匀版本 $W_{ij}\sim U[-r,r]$，$r=\sqrt{6/n_{\text{in}}}$。对 PReLU（负斜率 $a$）相应地把方差改为 $\dfrac{2}{(1+a^2)n_{\text{in}}}$（[He 等 2015](source:he-2015-prelu)）。

**定义 3（残差块与恒等捷径）。** 残差块为非线性的残差映射加上输入本身：

$$
y=x+F(x;\theta_F),
$$

其中 $F$ 是由若干层（卷积/线性/归一化/激活）组成的支路，$x$ 与 $y$ 形状相同。若主支路改变了维度，可用投影捷径 $y=W_sx+F(x;\theta_F)$（$W_s$ 为可学习线性映射或固定映射），但此时捷径不再是严格恒等。多个残差块堆叠为 $x_{l+1}=x_l+F_l(x_l)$。

**假设与记号。** 本单元默认列向量约定 $z=Wh+b$，$W\in\mathbb{R}^{n_{\text{out}}\times n_{\text{in}}}$；批量行约定下 $Z=HW^\top$ 的转置关系不影响方差结论。初始化可在网络前向之前计算，因此 $n_{\text{in}},n_{\text{out}}$ 已知。反向传播的伴随变量记为 $\bar h=\partial L/\partial h$。归一化层的详细公式（均值/方差统计、可学习缩放、推理行为）属于架构主题，这里只把它们作为稳定尺度的协作者讨论。

## 推导：方差保持、梯度连乘与残差路径

### 1. 前向方差递推

对第 $l$ 层的第 $i$ 个预激活：

$$
z_i=\sum_{j=1}^{n_{l-1}}W_{ij}h_j+b_i.
$$

在 $W$ 与 $h$ 独立、零均值、$b_i=0$ 下：

$$
\mathbb E[z_i]=\sum_{j=1}^{n_{l-1}}\mathbb E[W_{ij}]\mathbb E[h_j]=0,
$$

$$
\operatorname{Var}(z_i)=\sum_{j=1}^{n_{l-1}}\mathbb E[W_{ij}^2]\mathbb E[h_j^2]
=n_{l-1}\sigma_w^2 q_{l-1}
=:q_{z,l}.
$$

于是激活后的二阶矩为

$$
q_l=\mathbb E[\phi(z_i)^2]=c_\phi\,q_{z,l}
=c_\phi\,n_{l-1}\sigma_w^2 q_{l-1}.
$$

**线性激活或 tanh 的小信号区。** 若 $\phi(z)\approx z$（恒等，或 tanh 在 $|z|\ll1$ 时 0 附近展开），则 $c_\phi\approx1$，前向保持方差要求

$$
n_{l-1}\sigma_w^2=1
\;\Longleftrightarrow\;
\sigma_w^2=\frac{1}{n_{l-1}}.
$$

**ReLU。** 若 $z_i$ 的分布关于 0 对称（零均值、连续），则

$$
\mathbb E[z_i^2\mathbf 1[z_i>0]]=\frac12\mathbb E[z_i^2]
\;\Longrightarrow\;
c_{\operatorname{ReLU}}=\frac12,
$$

因此前向保持 $q_l=q_{l-1}$ 需要

$$
n_{l-1}\sigma_w^2\cdot\frac12=1
\;\Longleftrightarrow\;
\sigma_w^2=\frac{2}{n_{l-1}}.
$$

**PReLU。** 负半轴输出 $az$，对称假设下

$$
\mathbb E[\phi(z)^2]=\frac12\mathbb E[z^2]+\frac12a^2\mathbb E[z^2]=\frac{1+a^2}{2}\mathbb E[z^2],
$$

故前向保持条件为

$$
\sigma_w^2=\frac{2}{(1+a^2)n_{l-1}}.
$$

**sigmoid/tanh 的说明。** tanh 在 0 附近 $\tanh z=z+O(z^3)$，可用线性近似；sigmoid 不是零中心，且 $\sigma(z)=\frac12+\frac{z}{4}+O(z^3)$，其输出均值约 $\frac12$、方差约 $\frac{1}{16}\operatorname{Var}(z)$，不能直接写成上面的 $c_\phi q_z$。工程上 sigmoid 网络常配合归一化与较小权重尺度；Xavier 的经典推导主要在 tanh/线性小信号近似下成立（Glorot & Bengio 2010），对 sigmoid 需要额外考虑均值偏移与较小的中心导数。

### 2. 反向方差递推与 Xavier 的双向折中

设第 $l$ 层上游伴随 $g^{(l)}=\partial L/\partial h^{(l)}$，其各分量独立同分布、二阶矩为 $q_g^{(l)}$，且与 $W^{(l)}$、$z^{(l)}$ 独立。由链式法则

$$
\frac{\partial L}{\partial z_i^{(l)}}=g_i^{(l)}\phi'(z_i^{(l)}),\qquad
\frac{\partial L}{\partial h_j^{(l-1)}}=\sum_{i=1}^{n_l}W_{ij}^{(l)}\frac{\partial L}{\partial z_i^{(l)}}.
$$

对第 $j$ 个输入分量取二阶矩：

$$
\mathbb E\!\left[\left(\frac{\partial L}{\partial h_j^{(l-1)}}\right)^2\right]
=\sum_{i=1}^{n_l}\mathbb E[W_{ij}^2]\,
\mathbb E\!\left[(g_i^{(l)})^2(\phi'(z_i^{(l)}))^2\right]
\approx n_l\sigma_w^2\,\mathbb E[\phi'(z)^2]\,q_g^{(l)}.
$$

这里用到了 $g_i^{(l)}$ 与 $z_i^{(l)}$ 独立的近似；记 $c'_\phi=\mathbb E[\phi'(z)^2]$（对 ReLU，$\phi'^2=\mathbf 1[z>0]$，对称分布下 $c'_{\operatorname{ReLU}}=\frac12$），则反向因子为 $n_l\sigma_w^2 c'_\phi$。于是：

- **线性/tanh 小信号区**（$c'_\phi\approx1$）：反向保持需要 $n_l\sigma_w^2=1$，即 $\sigma_w^2=1/n_{\text{out}}$；而前向需要 $\sigma_w^2=1/n_{\text{in}}$。当 $n_{\text{in}}\ne n_{\text{out}}$ 时二者不能同时满足。Xavier 取折中 $\sigma_w^2=2/(n_{\text{in}}+n_{\text{out}})$：当 $n_{\text{in}}=n_{\text{out}}=n$ 时 $\sigma_w^2=1/n$，前向和反向都恰好为 1；当 $n_{\text{in}}=100,n_{\text{out}}=50$ 时，前向因子 $100\cdot(2/150)=1.333$，反向因子 $50\cdot(2/150)=0.667$，二者的几何平均为 $\frac{2\sqrt{n_{\text{in}}n_{\text{out}}}}{n_{\text{in}}+n_{\text{out}}}=\frac{2\sqrt{5000}}{150}\approx0.943$，接近 1，避免任一方向过度偏移。均匀分布 $U[-r,r]$ 的方差为 $r^2/3$，令 $r^2/3=2/(n_{\text{in}}+n_{\text{out}})$ 得 $r=\sqrt{6/(n_{\text{in}}+n_{\text{out}})}$。

- **ReLU**：$c'_\phi=\frac12$，反向保持需要 $\sigma_w^2=2/n_{\text{out}}$，前向需要 $2/n_{\text{in}}$；当 $n_{\text{in}}=n_{\text{out}}$ 时二者一致均为 $2/n$。He 初始化采用 fan-in 的 $2/n_{\text{in}}$，保证前向不衰减（初始化时），并指出对常见同宽层反向也稳定；宽度变化很大时需注意反向尺度偏差。PReLU 把 $c'_\phi$ 变为 $\mathbb E[\phi'^2]=\frac12(1^2)+\frac12 a^2=\frac{1+a^2}{2}$，前后向临界方差同为 $2/((1+a^2)n)$（等宽时）。

### 3. 连乘 Jacobian：梯度消失与爆炸

对 $L$ 层网络，损失对第 $l$ 层表示的梯度按链式法则写成雅可比矩阵乘积：

$$
\frac{\partial L}{\partial h^{(l)}}
=\prod_{k=l+1}^{L}\left(\frac{\partial h^{(k)}}{\partial h^{(k-1)}}\right)^\top\frac{\partial L}{\partial h^{(L)}},
\qquad
\frac{\partial h^{(k)}}{\partial h^{(k-1)}}=\operatorname{diag}\!\bigl(\phi'(z^{(k)})\bigr)W^{(k)}.
$$

若把每层雅可比$\frac{\partial h^{(k)}}{\partial h^{(k-1)}}$ 的典型作用尺度记为 $\rho_k$（例如按独立同分布近似下的均方根增益 $\rho\approx\sqrt{n\sigma_w^2c'_\phi}$），则沿深度的梯度尺度乘积为

$$
\prod_{k=l+1}^{L}\rho_k\approx\rho^{L-l},
\qquad
\log\|\bar h^{(l)}\|\approx (L-l)\log\rho+C.
$$

因此：

- $\rho<1$：随深度指数**衰减**（梯度消失）；$\rho>1$：指数**增长**（梯度爆炸）；$\rho=1$ 是临界状态。
- 例如 $L-l=10$ 时，$\rho=0.5$ 给出 $9.77\times10^{-4}$，$\rho=1.2$ 给出 $6.19$，$\rho=2$ 给出 $1024$；若 $\rho$ 的误差为 1% 或层数加倍，指数会迅速放大偏差。
- 对 sigmoid，即使预激活始终在 0 附近，每层局部导数最大也只有 $1/4$，纯激活乘积 $0.25^{10}\approx9.54\times10^{-7}$；权重尺度若能放大 4 倍以上可部分抵消，但一旦进入饱和区导数更小，补偿更困难。对 ReLU，正半轴导数 1（不衰减），负半轴为 0；若用错误的小初始化 $\sigma_w^2=1/n$，则前向/反向的均方根每层乘 $\sqrt{1/2}\approx0.707$，10 层后约 $0.707^{10}=0.031$，20 层后约 $10^{-3}$。
- 注意：真实网络的每层增益并非独立标量，权重矩阵的奇异值谱有宽分布，输入/激活相关且随训练变化；上面的 $\rho$ 是均值场近似与“典型尺度”说明，不能替代对具体网络的条件数分析。但它准确指出了初始化、激活导数与深度三者的指数耦合，解释了为什么仅改变初始化就能决定 50 层网络能否开始训练。

### 4. 残差块的梯度与恒等路径

对残差块 $y=x+F(x;\theta)$，给定上游伴随 $\bar y=\partial L/\partial y$，链式法则给出

$$
\bar x=\frac{\partial L}{\partial x}
=\bar y+\left(\frac{\partial F}{\partial x}\right)^\top\bar y
=\bigl(I+J_F(x)^\top\bigr)\bar y,
\qquad
\bar\theta=\left(\frac{\partial F}{\partial\theta}\right)^\top\bar y.
$$

第一项 $\bar y$ 来自恒等捷径，不经过 $F$ 的任何权重与激活；第二项来自主支路。即使 $F$ 在初始化时很小（例如最后一层权重接近 0），第二项很小，第一项仍把上游梯度无损送到更前的层。对 $L$ 个残差块 $x_{l+1}=x_l+F_l(x_l)$，从 $x_L$ 到 $x_l$ 的 Jacobian 为

$$
\frac{\partial x_L}{\partial x_l}
=\prod_{k=L-1}^{l}\bigl(I+J_{F_k}(x_k)\bigr)
=I+\sum_{\varnothing\ne S\subseteq\{l,\dots,L-1\}}\Bigl(\prod_{k\in S}J_{F_k}(x_k)\Bigr),
$$

其中展开式的首项是仅由恒等矩阵相乘得到的单位矩阵 $I$：它对应一条完全不经过任何 $F_k$ 的直通路径。即使每个 $J_{F_k}$ 的典型尺度很小，梯度也可以通过恒等项传回；若所有 $J_{F_k}=0$，Jacobian 恰为 $I$，深层网络退化为恒等映射但梯度不消失。用标量示意两个残差块：$F_1(x)=c_1x$、$F_2(x)=c_2x$，则 $x_2=(1+c_1)(1+c_2)x_0$，导数为 $1+c_1+c_2+c_1c_2$；若 $c_1=c_2=0.01$，导数为 $1.0201$，而对应的普通非残差复合 $c_1c_2$ 只有 $10^{-4}$。若 $c_1=c_2=-0.5$，残差导数 $(0.5)^2=0.25$，说明残差并不能抵抗主支路主动抵消输入的强负权重——它的保障来自恒等项，而非无条件放大。

**为什么残差改善深度优化而不只是梯度。** 首先，它把目标函数从“学习完整映射 $H(x)$”改写为“学习残差 $F(x)=H(x)-x$”；当最优映射接近恒等（深层网络常需要保留浅层信息）时，$F$ 只需接近 0，初始化为接近 0 的支路更容易优化。其次，恒等路径使网络在初始化时接近浅层网络，深层网络至少可以复制浅层行为，缓解 [He 等 2016](source:he-2016-resnet) 观察到的退化：更深的普通网络训练误差反而更高。再次，残差相加不引入额外非线性，几乎不增加计算量（若形状相同），却显著改变了优化景观与梯度尺度。注意，残差块仍然可能学习非恒等的映射，捷径也可以是带投影的 $W_sx$；原始 ResNet 在维度变化时使用投影或补零，而恒等捷径在大量基准上表现良好。

### 5. 归一化、残差与初始化的协作及边界

归一化层（BatchNorm/LayerNorm）在每次前向中把激活按统计量重新缩放/平移，使有效激活尺度不再完全依赖初始权重与深度；它们还能平滑优化景观、允许更大学习率，但其机制并非简单的“消除内部协变量偏移”（[Santurkar 等 2018](source:santurkar-2018-bn) 对这一解释提出质疑并给出优化景观证据；BatchNorm 与 LayerNorm 的定义见 [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization)）。归一化与残差的角色不同：

- **残差**提供加性的恒等梯度通路，使梯度不必穿过每个非线性支路的连乘；
- **归一化**控制激活的尺度/分布，使深层信号不会因初始尺度误差指数漂移，并常允许更深网络使用更大学习率；
- **初始化**（Xavier/He/PReLU 修正）在训练开始前匹配激活的二阶矩，使前向/反向的典型增益接近 1。

三者不能互相替代：没有残差的归一化深层网络仍可能因每层支路梯度连乘而难优化；没有归一化的极深残差网络仍可能出现激活方差随深度增长，需要残差缩放（如 DeepNet 的残差缩放，见 [DeepNet](source:deepnet-2022)）或良好初始化；仅靠初始化不能保证训练全程稳定，优化器与数据分布也会改变尺度。对于 Transformer，Pre-LN 放置使梯度路径更直接、训练更稳定（[On Layer Normalization in the Transformer Architecture](source:preln-2022)），具体放置与残差流结构见 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)。

**零初始化的细节。** 若把普通 MLP 的所有隐藏权重初始化为 0，所有隐藏单元输出相同、梯度相同，网络保持置换对称性，永远无法打破对称（即使偏置不同，若权重为 0，第一层梯度也可能因后续层为零而为 0；一般需要随机初始化打破对称）。偏置初始化为 0 通常是安全的，因为随机权重已打破对称。残差分支的末端层（如最后一个卷积/线性层或归一化缩放）常被初始化为 0，使块在开始时接近恒等映射；这与“所有层全 0”不同：分支前面的随机层提供非零输入，末端层获得非零梯度并逐渐学习离开零，从而保留可训练性。

## 算法、机制与复杂度：初始化与前向/反向诊断

```text
输入: 各层输入/输出维度 {(n_in,l, n_out,l)}, 激活类型 φ, 残差标志
for l = 1..L:
    if φ 为 ReLU:
        σ_w² ← 2 / n_in,l                 # He 初始化
    elif φ 为 PReLU(a):
        σ_w² ← 2 / ((1 + a²)·n_in,l)      # He 对 PReLU 的修正
    elif φ 为 tanh 或线性小信号:
        σ_w² ← 2 / (n_in,l + n_out,l)     # Xavier/Glorot
    else:                                  # sigmoid/GELU/SiLU 等
        σ_w² ← 经验尺度（常配合归一化）
    W_l ~ N(0, σ_w²) 或 U[-√(3σ_w²), √(3σ_w²)]
    b_l ← 0                              # 若需非零偏置，按数据/激活中心设置
    if 残差末端层: 可将该层权重/缩放初始化为 0 使块≈恒等
```

**复杂度。** 初始化只需遍历参数一次，$O(P)$ 时间与存储，无前向开销；残差相加在同形状时为 $O(Bd)$ 逐元素加法，几乎不增加 FLOPs，若需要投影捷径则增加 $d_{\text{in}}d_{\text{out}}$ 参数与一次矩阵乘；反向时残差只增加一次加法与一次梯度累加（$\bar x=\bar y+(\partial F/\partial x)^\top\bar y$），不改变同阶复杂度。诊断时可在每层注册前向/反向 hook（机制见 [PyTorch 与自动微分](topic:fnd.dl.pytorch)）记录：

- 激活/预激活的均值与标准差（按通道/批量），观察是否随层数近似恒定、是否大量为零（死亡 ReLU）或饱和（sigmoid/tanh 进入两端）；
- 梯度范数按层分布（$\|\bar W_l\|_F$ 或相对范数 $\|\bar h_l\|/\|\bar h_{l+1}\|$），观察是否指数衰减/增长；
- 残差块的支路输出范数与主路径比值 $\|F(x)\|/\|x\|$，判断块是否接近恒等及学习进度；
- 训练初期用小批量在单次前向/反向上检查，而非只看训练后期的平均损失。

**诊断顺序。** 若深层网络 loss 不下降：先确认数据/标签、前向形状与损失实现，再检查各层激活与梯度尺度；若发现梯度随层数指数衰减，优先调整初始化（匹配激活）、引入残差或归一化，并检查激活是否饱和/死亡；若梯度爆炸，检查初始化、梯度裁剪与学习率（裁剪策略属于训练实践）；若所有检查正常但训练仍差，再考虑架构深度、宽度或优化器。不要把“加深网络”本身当作提升性能的充分条件。

## 手算示例：方差、梯度连乘与残差展开

### 例 1：ReLU 网络的方差随深度

设每层输入维数 $n=100$、$q_0=1$、权重零均值独立、偏置 0，激活 ReLU。根据 $q_l=\frac12 n\sigma_w^2 q_{l-1}$：

| 初始化 | 每层因子 $f=\frac12 n\sigma_w^2$ | $q_5$ | $q_{10}$ | 现象 |
| --- | --- | --- | --- | --- |
| 过小 $\sigma_w^2=0.01$ | $0.5$ | $0.03125$ | $9.77\times10^{-4}$ | 信号与梯度趋于零 |
| He $\sigma_w^2=0.02$ | $1.0$ | $1$ | $1$ | 初始方差保持 |
| 过大 $\sigma_w^2=0.04$ | $2.0$ | $32$ | $1024$ | 指数增长、易溢出 |

例如 He 初始化的标准差为 $\sqrt{2/100}=\sqrt{0.02}\approx0.1414$，均匀版本边界为 $\sqrt{6/100}\approx0.2449$；前者的方差为 $0.02$，后者方差 $r^2/3=0.02$，两者相同但尾部不同（均匀有硬边界）。

### 例 2：Xavier 与 PReLU 的计算

**Xavier。** 若 $n_{\text{in}}=n_{\text{out}}=100$，则 $\sigma_w^2=2/(100+100)=0.01$，标准差 $0.1$；前向因子 $100\cdot0.01=1$，反向因子 $100\cdot0.01=1$，双向均稳定。均匀版本 $r=\sqrt{6/200}=\sqrt{0.03}\approx0.1732$，方差 $r^2/3=0.01$。若 $n_{\text{in}}=100,n_{\text{out}}=50$，则 $\sigma_w^2=2/150\approx0.01333$，标准差约 $0.1155$；前向因子 $100\times0.01333=1.333$，反向因子 $50\times0.01333=0.667$，这是对不等宽层的折中。

**PReLU($a=0.25$)。** 取 $n=100$，前向二阶矩系数 $c_\phi=(1+a^2)/2=(1+0.0625)/2=0.53125$，临界方差 $\sigma_w^2=2/((1+a^2)n)=2/(1.0625\times100)\approx0.01882$，标准差约 $0.1372$；与 ReLU 的 $0.02$ 相比略小，因为负半轴仍贡献 $a^2$ 比例的方差。

### 例 3：梯度连乘与残差块的对比

考虑 10 层的标量链式结构（省略具体权重，只看每层典型 Jacobian 因子 $\rho$）：

| $\rho$ | $\rho^{10}$ | 含义 |
| --- | --- | --- |
| 0.5 | $9.77\times10^{-4}$ | 每层损失一半，10 层后梯度消失 |
| 1.0 | 1 | 临界稳定 |
| 1.2 | $6.19$ | 10 层后放大约 6 倍 |
| 2.0 | $1024$ | 10 层后放大约千倍，易爆炸 |

再看 2 个残差块的标量情形：$F_1(x)=c_1x$、$F_2(x)=c_2x$，则

$$
x_1=(1+c_1)x_0,\qquad x_2=(1+c_2)x_1=(1+c_1)(1+c_2)x_0,
$$

$$
\frac{dx_2}{dx_0}=(1+c_1)(1+c_2)=1+c_1+c_2+c_1c_2.
$$

取 $c_1=c_2=0.01$：残差导数 $1.0201$，其中 $1$ 是恒等路径贡献、$0.01+0.01+0.0001$ 是支路贡献；若没有残差、只按普通复合 $F_2(F_1(x))=c_1c_2x$，导数只有 $10^{-4}$。取 $c_1=c_2=-0.5$：残差导数变为 $0.25$，与普通复合 $0.25$ 相同——因为 $F$ 把输入抵消了一半，恒等项 $1$ 与被抵消项相加后仍然变小。这提醒我们：**残差提供的是直通路径，不保证对任意 $F$ 都有大梯度**；它的典型收益来自初始化/训练中 $F$ 较小或接近恒等更新，以及梯度中“至少一条不经过 $F$ 的路径”。

### 例 4：极端深度的残差缩放示意

若把残差块写成 $x_{l+1}=x_l+\alpha F(x_l)$，在 $F$ 输出尺度大致不变时，每块对信号的线性增益约为 $1+\alpha$；$\alpha=1$、深度 100 时名义方差可能随层增长，而在 $F$ 未归一化时更明显。这就是为什么深层残差网络通常要配合归一化、零初始化末端层或把 $\alpha$ 设小（DeepNet 等对极深 Transformer 使用残差缩放与初始化配合，见 [DeepNet](source:deepnet-2022)）。另一方面若 $\alpha$ 过小，支路学习信号弱；这构成深度、宽度、初始化与归一化之间的工程权衡。

## 比较与权衡：初始化方案、残差变体与修复手段

| 初始化方案 | 权重方差/尺度 | 目标激活与假设 | 优点 | 失效/局限 |
| --- | --- | --- | --- | --- |
| 全零初始化 | 0 | 无 | 实现最简单 | 隐藏单元对称、无法打破对称；普通深层网络完全无法训练（残差末端零初始化是特例） |
| 固定小块高斯（与宽度无关） | 固定 $\sigma_w^2$ | 无 | 简单 | 宽度大时方差 $\propto n$ 爆炸，宽度小时衰减；不能随架构缩放 |
| Xavier/Glorot | $\frac{2}{n_{\text{in}}+n_{\text{out}}}$ | 线性/tanh 小信号；双向折中 | 同时平衡前向与反向 | 对 ReLU 的 1/2 截断系数不匹配（会衰减）；对 sigmoid 非零均值不精确 |
| He/Kaiming | $\frac{2}{n_{\text{in}}}$（ReLU）、$\frac{2}{(1+a^2)n_{\text{in}}}$（PReLU） | ReLU/PReLU，独立对称假设 | 匹配正半轴二阶矩，深层 ReLU 常用 | 不适用于 tanh/线性（偏大）；宽度差异大时反向尺度可能偏离；训练中分布变化仍会打破 |
| LeCun | $\frac{1}{n_{\text{in}}}$ | 线性/小信号 | 保持前向方差 | 未同时保证反向；深层 ReLU 会衰减 |
| 正交初始化 | 权重矩阵正交（或按增益缩放） | 保持向量范数，常用于 RNN/极深线性网络 | 奇异值全为 1、不放大不压缩 | 非线性激活仍需考虑增益；计算成本高；不能保证训练动力学稳定 |

| 手段 | 主要作用 | 不替代什么 | 典型失效 |
| --- | --- | --- | --- |
| He/Xavier 初始化 | 训练开始前匹配前向/反向典型方差 | 不能保证训练全程或任意宽度/激活 | 训练中激活分布漂移；不匹配激活；深层仍需归一化/残差 |
| 残差连接 $y=x+F(x)$ | 提供恒等梯度通路，缓解深层退化 | 不能修复数据/优化器问题；不能抵抗 $F\approx-x$ 的抵消 | 极深时方差增长、需要归一化/残差缩放；形状不匹配需投影 |
| BatchNorm/LayerNorm/RMSNorm | 稳定激活尺度、改善优化景观 | 不等于恒等捷径；具体统计与放置有差异 | 小批量/变长序列（BN）、推理/训练不一致、放置不当（Post-LN 深层不稳定） |
| 梯度裁剪/学习率调度 | 抑制爆炸、稳定优化步长 | 不解决初始化导致的消失；属于训练主题 | 裁剪阈值过大/过小、与自适应优化器交互 |
| 权重衰减/正则化 | 控制过拟合与范数增长 | 不修复方差传播或死亡 ReLU | 过度正则导致欠拟合；BatchNorm 下实现细节（AdamW） |

**选择逻辑。** 对普通 MLP/CNN，ReLU/PReLU 配 He、tanh 配 Xavier 是默认起点；深层网络应配合归一化与残差。对 Transformer，残差流 + LayerNorm/RMSNorm 已是默认结构，初始化常按层数与宽度做缩放（如 DeepNet 的残差缩放、μP 的宽度相关缩放，见 [DeepNet](source:deepnet-2022) 与 [Tensor Programs V](source:mup-2022)），但具体配方需要结合架构、优化器与精度来验证；本单元的原则是“先看前向/反向尺度的层间分布，再决定是初始化、归一化还是残差的问题”。

## 成立条件、反例与误区

1. **“Xavier/He 初始化能保证网络永不梯度消失/爆炸。”** 错误。推导依赖独立同分布、零均值、权重与输入独立、激活二阶矩近似等假设；训练中激活相关性、偏置、归一化、残差、非对称激活与有限宽度涨落都会偏离。初始化只保证**起始时刻**的典型尺度，不能保证长期训练、任意数据或任意激活。
2. **“He 初始化适用于所有激活。”** 错误。$2/n$ 中的因子 2 来自 ReLU 在对称分布下保留一半二阶矩；对线性激活或 tanh 小信号区应为 $1/n$ 或 Xavier 的 $2/(n_{\text{in}}+n_{\text{out}})$，He 会把信号方差大约放大 2 倍每层；对 PReLU 需用 $2/((1+a^2)n)$；对 sigmoid、GELU、SiLU 没有相同的简单线性系数，通常要配合归一化或经验缩放。反过来，对 ReLU 使用 Xavier 会让每层方差因子约 $0.5$，深层衰减。
3. **“残差连接保证深层网络一定有梯度，所以可以无限加深。”** 不准确。残差提供恒等项 $I$，但当 $F$ 的支路梯度为很大的负值抵消恒等项时，$(I+J_F)$ 仍可很小；同时极深残差网络会面临激活方差增长、数值精度与优化不稳定，需要归一化、残差缩放或合适初始化。残差主要缓解退化与优化，不保证任意深度、任意宽度的可训练性。
4. **“退化问题就是过拟合。”** 错误。He 等发现更深的普通网络在**训练误差**上也比浅网络差，因此不是泛化问题，而是优化/可训练性问题；残差学习把目标改为学习残差，使深层网络至少能接近恒等映射，从而缓解退化（[He 等 2016](source:he-2016-resnet)）。
5. **“所有层都初始化为 0 可以起点最稳。”** 错误。普通网络中全零权重会使所有隐藏单元完全相同，前向与反向梯度保持对称，网络可能永远停留在对称子空间；必须用随机初始化打破对称（偏置可以为零）。残差分支末端零初始化是例外，因为前面的随机层已经打破了对称，且末端层能从非零输入获得梯度。
6. **“有了 BatchNorm/LayerNorm 就不需要关心初始化和残差。”** 错误。归一化能在一定程度上稳定尺度和优化景观，但不提供恒等梯度捷径；不同归一化对批量、序列长度、放置位置敏感，且推理/训练行为不同；极深网络仍需要合理初始化与残差缩放。归一化也不保证不梯度消失，只是改变了条件数。
7. **“梯度范数小就是梯度消失，调大学习率即可。”** 不准确。梯度小可能来自初始化尺度、饱和激活、死亡 ReLU、损失缩放、数据问题或接近极小；先诊断层间梯度分布与激活状态，再决定改初始化、激活、残差、归一化还是损失。盲目放大学习率可能引起爆炸/震荡。

**边界与失效条件。** 均值场方差分析忽略单元间相关性与有限宽度效应；在极宽或特殊初始化（如 NTK 参数化）下网络可能停留在“懒惰”区，学到的特征与方差分析不同（见 [无限宽极限、神经正切核与特征学习](unit:fnd.dl.theory.ntk)）。归一化的完整机制（如 BatchNorm 的优化景观解释）仍有争议（[Santurkar 等 2018](source:santurkar-2018-bn)）。残差、归一化与初始化可以改善可训练性，但不能解决标签噪声、数据分布偏移、容量不足或优化器超参数不当；深层网络的严格可训练性理论仍是 [深度学习理论](topic:fnd.dl.theory) 的开放问题。

## 前沿与开放问题

- **懒惰/丰富训练与初始化尺度。** 2024 年 ICLR 论文 [Grokking as the Transition from Lazy to Rich Training Dynamics](source:grokking-lazy-2024) 把 grokking 解释为网络从 NTK 式懒惰训练向特征学习（rich）动力学的转变，并与初始化/残差动力学相关；2025 年 ICML Position Track 论文 [Nam 等](source:layerwise-linear-2025) 主张用逐层线性模型统一分析神经坍缩、涌现、懒惰/丰富机制与 grokking。开放问题：初始化尺度、宽度与深度如何定量决定 lazy/rich 边界；这些受控结论能否外推到真实深网与 Transformer。
- **模加法与 Fourier 特征。** 2026 年 arXiv 预印本 [He 等](source:modular-grokking-2026) 研究模加法任务中 Fourier 特征、lottery ticket 与 grokking 的动力学；其结论属于预印本且任务受控，但提示初始化/训练动力学如何影响最终表示。开放问题：残差/归一化与初始化如何共同决定特征出现的时间尺度。
- **极深网络的稳定配方。** 2022 年预印本 [DeepNet](source:deepnet-2022) 通过残差缩放与初始化把 Transformer 扩展到 1,000 层；2022 年 NeurIPS 论文 [Tensor Programs V](source:mup-2022) 研究宽度相关参数化与超参数迁移（μP）。虽然这些不是 2024 年以后的工作，但它们奠定了“宽度/深度缩放时初始化如何随规模变化”的现代问题；此后对极深/极宽网络的初始化、归一化与残差缩放是否可统一，以及低精度训练下的方差控制，仍是开放方向（低精度与缩放关系可参见 [Scaling Laws for Precision](source:precision-scaling-2024)，训练实践见 [深度学习训练实践](topic:fnd.dl.training)）。
- **归一化与残差的理论机制。** BatchNorm 为什么有用（[Santurkar 等 2018](source:santurkar-2018-bn) 的优化景观解释与 ICS 争论）、Pre-LN/Post-LN 的梯度稳定性（[preln-2022](source:preln-2022)）、以及残差流中的信息叠加与秩行为（参见 [注意力秩坍塌](source:attention-rank-2021) 等相关研究），说明深网可训练性仍是经验配方领先于统一理论；本单元只给出初始化与梯度路径的经典分析，完整架构理论见 [深度学习理论](topic:fnd.dl.theory)。

## 自测与面试追问

1. **推导题**：在零均值、独立同分布且激活对称的假设下，推导 ReLU 网络保持激活方差所需权重方差，以及 PReLU($a$) 的修正。  
   *答案要点*：$\operatorname{Var}(z)=n_{\text{in}}\sigma_w^2q_{l-1}$；ReLU 的 $c_\phi=1/2$，故 $n_{\text{in}}\sigma_w^2/2=1\Rightarrow\sigma_w^2=2/n_{\text{in}}$；PReLU 的 $c_\phi=(1+a^2)/2$，故 $\sigma_w^2=2/((1+a^2)n_{\text{in}})$。本题为自测，不是企业真题。
2. **推导/比较题**：Xavier 初始化的 $\frac{2}{n_{\text{in}}+n_{\text{out}}}$ 从何而来？当 $n_{\text{in}}=100,n_{\text{out}}=50$ 时前向与反向因子各是多少？  
   *答案要点*：线性小信号前向要求 $n_{\text{in}}\sigma_w^2=1$，反向要求 $n_{\text{out}}\sigma_w^2=1$，折中取 $\sigma_w^2=2/(n_{\text{in}}+n_{\text{out}})$；$n_{\text{in}}=100,n_{\text{out}}=50$ 时前向 $100\cdot0.01333=1.333$、反向 $50\cdot0.01333=0.667$，两者都不极端，等宽时均为 1。
3. **计算题**：10 层网络每层梯度因子为 0.8，10 层后梯度相对初始放大/缩小多少？若改为残差块且 $F$ 支路每层因子为 0.8、恒等项为 1，两个残差块的线性因子是多少（标量示意）？  
   *答案要点*：普通连乘 $0.8^{10}\approx0.1074$；残差标量每块因子 $1+0.8=1.8$，两块 $(1.8)^2=3.24$（注意具体网络需考虑 $F$ 的双向路径与归一化，不能把标量例子直接外推到整网）。
4. **诊断题**：50 层 ReLU MLP 训练损失几乎不下降，各层激活标准差从第 1 层到第 50 层按约 0.7 倍逐层衰减，梯度范数也指数衰减。给出至少三种针对性的修改与预期效果。  
   *答案要点*：改用 He 初始化 $\sigma_w^2=2/n_{\text{in}}$ 使方差因子约 1；加入残差连接提供恒等梯度路径；加入归一化（BatchNorm/LayerNorm）稳定激活尺度并允许更大学习率；检查是否采用 ReLU 与正确 fan-in、是否有死亡 ReLU；修改后重新检查层间方差/梯度分布（不要只调学习率）。
5. **概念题**：为什么全零初始化会破坏训练，而残差分支最后一层零初始化却可以是好做法？  
   *答案要点*：全零普通网络的所有隐藏单元输出与梯度相同，对称性无法打破；残差块末端零初始化时前面已有随机权重，块初始为恒等映射，末端层能从前面的非零输入获得非零梯度并逐渐学习残差，不会把所有层锁死在对称子空间。

## 参考资料与覆盖检查

- Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun, *Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification*（ICCV 2015，同行评议）：PReLU 与 He 初始化的方差推导（[he-2015-prelu](source:he-2015-prelu)）。
- Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun, *Deep Residual Learning for Image Recognition*（CVPR 2016，同行评议）：残差学习、百层以上网络与退化问题（[he-2016-resnet](source:he-2016-resnet)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：第 8 章初始化、梯度消失/爆炸与优化挑战（[goodfellow-dl](source:goodfellow-dl)）。
- Shibani Santurkar, Dimitris Tsipras, Andrew Ilyas & Aleksander Madry, *How Does Batch Normalization Help Optimization?*（NeurIPS 2018，同行评议）：BatchNorm 优化景观解释（[santurkar-2018-bn](source:santurkar-2018-bn)）。
- Greg Yang et al., *Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer*（NeurIPS 2022，同行评议）：宽度相关参数化与超参数迁移的现代视角（[mup-2022](source:mup-2022)）。

**覆盖检查。** 本单元对应知识数据要点：① Xavier 与 He 初始化的方差保持推导——见“推导 1–2”、例 1–2 与比较表；② 梯度消失/爆炸的连乘 Jacobian 解释——见“推导 3”、例 3、图 1 与误区；③ 残差块 $y=x+F(x)$ 与恒等映射捷径——见“定义 3”“推导 4”、例 3 与图 1；④ 归一化与残差共同改善深度可训练性——见“推导 5”与比较表，归一化的完整定义与放置留给 [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization) 与 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)。与相邻单元的边界：激活函数的局部导数见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)，反向传播算法与 VJP 见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，优化器与大规模训练配方见 [优化理论](topic:fnd.ml.optimization) 与 [深度学习训练实践](topic:fnd.dl.training)。
