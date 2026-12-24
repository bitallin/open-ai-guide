---
uid: fnd.dl.generative.vae-elbo
kind: unit
title: 隐变量模型与变分自编码器
description: 从边际似然不可解推导证据下界与重参数化技巧，分析高斯 VAE 的 KL 闭式、后验坍塌与 β 权衡，并用一维线性高斯模型完整手算 ELBO 与梯度。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要隐变量模型与变分自编码器

许多数据可以看成“由低维原因生成的高维观测”：一张图像可被理解为光照、姿态、纹理等潜在因素的组合，一段文本背后有主题与语义结构。**隐变量模型**显式引入未观测变量 $z$，用先验 $p(z)$ 与条件解码器 $p_\theta(x\mid z)$ 描述生成过程：

$$
p_\theta(x)=\int p_\theta(x\mid z)\,p(z)\,\mathrm dz,\qquad
p_\theta(x,z)=p_\theta(x\mid z)\,p(z).
$$

理想情况下，训练只需最大化数据边缘似然 $\log p_\theta(x)$；但非线性解码器让这个积分不可解，而梯度 $\nabla_\theta\log p_\theta(x)$ 又依赖后验 $p_\theta(z\mid x)=p_\theta(x,z)/p_\theta(x)$，同样不可解。简单用采样近似后验需要知道后验本身；用 MCMC 逐样本推断代价高；用点估计替代后验（普通自编码器）又失去概率模型与生成一致性。

**变分自编码器（VAE）** 用两个网络同时解决这两个困难：编码器 $q_\phi(z\mid x)$ 作为可处理的近似后验，解码器 $p_\theta(x\mid z)$ 作为生成模型，训练目标——证据下界（ELBO）——把不可解的后验积分转成可计算的期望与 KL 项 [kingma-2014-vae](source:kingma-2014-vae)。它既是一个生成模型，也是一个表示学习框架，还是后来潜空间扩散与流模型的压缩底座。学完本单元，你应能

- 解释联合似然、边际似然、真实后验与变分后验的关系，说明 VAE 的两个不可解性来自哪里；
- 从 Jensen 不等式和 KL 恒等式两种方式推导 ELBO，并写出高斯 VAE 的 KL 闭式；
- 推导重参数化梯度，说明它为什么比 score-function 估计方差更低、要求哪些条件；
- 识别后验坍塌、β-VAE 的权衡与现代潜空间生成模型中的 VAE 角色，并能手算一个小型高斯 VAE 的 ELBO 与梯度。

先修：[概率论基础](topic:fnd.math.probability) 中的条件分布、高斯分布与期望；[信息论与熵](topic:fnd.math.information) 中的 KL 散度（可先读 [散度与互信息](unit:fnd.math.information.divergences)）；以及 [反向传播与计算图](unit:fnd.dl.neural.backprop) 中的链式法则与随机节点求导。一般的变分推断算法（坐标上升、全秩变分族、重要性采样等）由 [变分推断](unit:fnd.ml.bayes.vi) 系统讲解，本单元只聚焦 VAE 特有的目标、重参数化与失效模式。

## 先修与直觉

把普通自编码器想成“压缩—解压”：编码器把 $x$ 映射到瓶颈向量 $z$，解码器从 $z$ 重建 $x$。普通自编码器的 $z$ 没有定义分布，随机采一个 $z$ 往往生成无意义内容。VAE 的关键改动是：

1. 编码器不输出一个点，而是输出一个分布 $q_\phi(z\mid x)$（通常是对角高斯），并要求它接近标准高斯先验 $p(z)=\mathcal N(0,I)$；
2. 训练时从 $q_\phi(z\mid x)$ 采样 $z$ 再送入解码器，同时用 KL 项约束这个采样分布不要离先验太远；
3. 训练完成后，直接从先验采样 $z\sim\mathcal N(0,I)$，经解码器生成新样本。

直觉上，ELBO 就是“**在让 $z$ 尽量贴近先验的前提下，把 $x$ 尽量重建好**”。这个直觉有用，但有两个边界必须记住。第一，重建项不是简单的“误差越小越好”，它必须取对数似然（或等价地，固定方差的负平方误差加常数），且与 KL 项的量纲、维度和 β 权重共同决定权衡。第二，KL 项把 $q_\phi(z\mid x)$ 拉向先验 $p(z)$，既限制每个样本的 $z$ 偏离先验的程度（保证从先验收样生成可用），也起到正则作用；需要注意，ELBO 与真实似然的间隙是 $\mathrm{KL}(q_\phi(z\mid x)\Vert p_\theta(z\mid x))$，而不是 $\mathrm{KL}(q_\phi(z\mid x)\Vert p(z))$。把 $q$ 推向先验并不保证它更接近真实后验，二者由贝叶斯后验公式耦合。特别地，当解码器足够强时，训练可能把先验 KL 推到零而不使用隐变量，这就是后验坍塌。后文会把这些直觉变成公式。

<figure class="theory-figure">
<svg viewBox="0 0 700 220" role="img" aria-labelledby="vae-fig-title vae-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="vae-fig-title">变分自编码器的编码、先验匹配与解码</title>
<desc id="vae-fig-desc">左侧数据 x 经编码器得到变分后验 q(z|x)，中间隐变量 z 既要经解码器重建 x，又通过 KL 项匹配标准高斯先验 p(z)；训练时从 q 重参数采样 z，生成时直接从先验采样 z。</desc>
<defs><marker id="vae-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-size="13" fill="#152234" text-anchor="middle" font-family="sans-serif">
<rect x="20" y="80" width="70" height="46" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="55" y="108">x</text>
<rect x="140" y="65" width="140" height="76" rx="9" fill="#e6f3ef" stroke="#057465"/>
<text x="210" y="92">编码器 qφ(z|x)</text>
<text x="210" y="114">输出 μ, σ²</text>
<rect x="330" y="80" width="80" height="46" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="370" y="108">z</text>
<rect x="470" y="65" width="150" height="76" rx="9" fill="#e6f3ef" stroke="#057465"/>
<text x="545" y="92">解码器 pθ(x|z)</text>
<text x="545" y="114">重建或生成</text>
<rect x="330" y="10" width="140" height="40" rx="8" fill="#fff6e6" stroke="#b07a1e"/>
<text x="400" y="35">先验 p(z)=N(0,I)</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#vae-arrow)">
<path d="M90 103 H136"/>
<path d="M280 103 H326"/>
<path d="M410 103 H466"/>
<path d="M370 78 V 54"/>
</g>
<g font-size="12" fill="#586779" font-family="sans-serif">
<text x="370" y="160" text-anchor="middle">KL(qφ(z|x) ‖ p(z)) 把后验拉向先验</text>
<text x="210" y="190" text-anchor="middle">训练：z = μ + σ ⊙ ε，ε ~ N(0, I)</text>
<text x="545" y="190" text-anchor="middle">生成：z ~ N(0, I) 再解码</text>
</g>
</svg>
<figcaption>

图 1：VAE 的前向与推断关系。编码器给出摊销变分后验，重参数化让 $\varepsilon$ 的随机性与参数梯度分离；KL 项同时塑造编码器并与重建项权衡。

</figcaption>
</figure>

与 [自回归分解](unit:fnd.dl.generative.autoregressive) 的直觉对比：隐变量模型假设观测在给定 $z$ 后条件独立（或由解码器生成），积分 $z$ 是“对潜因子的边际化”；自回归模型不引入潜变量，而是把联合分布直接按顺序分解。二者可以结合（例如自回归解码器的 VAE），但目标不同：前者把复杂度放入隐变量，后者把复杂度放入序列条件。与 [归一化流](unit:fnd.dl.generative.flows) 对比：VAE 的变分下界允许 $q$ 与真实后验有差距，换来计算与维度的灵活性；流追求精确变量替换，但要求可逆且保持维度。与 [扩散模型与流匹配](topic:fnd.dl.diffusion) 对比：扩散的 ELBO 也是变分下界，但其潜变量是整条噪声链，且前向过程被固定为高斯加噪，推导归扩散主题；本单元只讲单层隐变量 VAE。

## 严格定义、符号与假设

**数据与模型。** 设观测 $x\in\mathbb R^{D}$（或离散空间），隐变量 $z\in\mathbb R^{K}$。生成模型为

$$
p_\theta(x,z)=p_\theta(x\mid z)\,p(z),\qquad p(z)=\mathcal N(0,I_K),
$$

其中 $p_\theta(x\mid z)$ 由解码器网络参数化：连续数据常用 $\mathcal N(x;\mu_\theta(z),\operatorname{diag}(\sigma_\theta^2(z)))$ 或固定方差高斯，二值/离散数据常用 Bernoulli/softmax。边缘似然为

$$
p_\theta(x)=\int p_\theta(x\mid z)\,p(z)\,\mathrm dz,
\qquad
\log p_\theta(x)
$$

通常不可解，因为解码器是非线性网络且 $K$、$D$ 较大。真实后验

$$
p_\theta(z\mid x)=\frac{p_\theta(x\mid z)\,p(z)}{p_\theta(x)}
$$

同样不可解，且分母正是上面那个积分。

**定义（变分分布与 ELBO）。** 选择一个由参数 $\phi$ 控制的**摊销变分分布** $q_\phi(z\mid x)$，通常取对角高斯

$$
q_\phi(z\mid x)=\mathcal N\bigl(z;\mu_\phi(x),\operatorname{diag}(\sigma_\phi^2(x))\bigr).
$$

定义证据下界（evidence lower bound, ELBO）

$$
\mathcal L(\theta,\phi;x)
=\mathbb E_{z\sim q_\phi(\cdot\mid x)}
\left[\log\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]
=\mathbb E_{q_\phi(z\mid x)}\bigl[\log p_\theta(x,z)-\log q_\phi(z\mid x)\bigr].
$$

利用 $p_\theta(x,z)=p_\theta(x\mid z)p(z)$ 可写成两种等价形式：

$$
\mathcal L(\theta,\phi;x)
=\underbrace{\mathbb E_{q_\phi(z\mid x)}[\log p_\theta(x\mid z)]}_{\text{reconstruction}}
-\underbrace{\mathrm{KL}\bigl(q_\phi(z\mid x)\Vert p(z)\bigr)}_{\text{KL to prior}},
$$

以及

$$
\mathcal L(\theta,\phi;x)
=\mathbb E_{q_\phi(z\mid x)}[\log p_\theta(x\mid z)]
-\mathbb E_{q_\phi(z\mid x)}[\log q_\phi(z\mid x)-\log p(z)].
$$

**定义（β 加权目标）。** 在实际中常优化

$$
\mathcal L_\beta(\theta,\phi;x)
=\mathbb E_{q_\phi(z\mid x)}[\log p_\theta(x\mid z)]
-\beta\,\mathrm{KL}\bigl(q_\phi(z\mid x)\Vert p(z)\bigr),
$$

当 $\beta=1$ 时就是 ELBO；$\beta\ne1$ 时是对重建与先验匹配的加权目标，通常称为 β-VAE 一族 [murphy-pml2](source:murphy-pml2)。**只有 $\beta=1$ 时有严格的证据下界解释**；$\beta\ne1$ 不是一般意义上的 lower bound，而是带偏置正则的目标（下文会解释其含义与代价）。

**假设与条件。**

1. 数据样本（近似）独立同分布；对每个样本 $x^{(i)}$ 使用同一个编码器 $q_\phi(z\mid x^{(i)})$，参数共享，这称为摊销推断。
2. 变分分布与先验具有相同支撑；若某 $x$ 使 $q_\phi(z\mid x)$ 在真实后验正密度的区域为零，KL 可能无穷大；实践中用重参数化高斯、连续参数化与梯度优化避免。
3. 重参数化需要从固定的基分布 $\varepsilon\sim p(\varepsilon)$ 到 $z$ 的可微映射；对角高斯满足此条件，离散隐变量一般不直接满足。
4. 重建项是对数似然而不是任意损失；若用 MSE 替代，需要明确它对应“固定方差高斯”且忽略与 $\sigma$ 有关的常数，否则损失数值不能当作似然。
5. 变分族与解码器容量有限：即使优化完美，ELBO 与 $\log p_\theta(x)$ 之间仍有 KL 间隙；这个间隙不显式出现在训练损失中，需要理论或诊断方法估计。

## 推导：ELBO、间隙与重参数化

### 1. 用 Jensen 不等式得到下界

对任意 $x$ 与任意在 $q$ 支撑上为正的近似后验 $q(z)$：

$$
\begin{aligned}
\log p_\theta(x)
&=\log\int p_\theta(x,z)\,\mathrm dz\\
&=\log\int q(z)\frac{p_\theta(x,z)}{q(z)}\,\mathrm dz\\
&\ge\int q(z)\log\frac{p_\theta(x,z)}{q(z)}\,\mathrm dz
=\mathcal L(\theta,\phi;x).
\end{aligned}
$$

第三步是 Jensen 不等式，因为 $\log$ 为凹函数且 $q$ 是概率密度；等号当且仅当 $p_\theta(x,z)/q(z)$ 在 $q$ 的支撑上为常数，即 $q(z)=p_\theta(z\mid x)$（真实后验）几乎处处成立。注意 Jensen 下界本身对任意 $q$ 成立，与 $\theta$ 是否是真实数据生成参数无关；我们通过同时优化 $\theta$ 和 $\phi$ 让下界尽量紧且尽量高。

把积分展开：

$$
\begin{aligned}
\mathcal L
&=\int q(z)\bigl[\log p_\theta(x\mid z)+\log p(z)-\log q(z)\bigr]\,\mathrm dz\\
&=\mathbb E_q[\log p_\theta(x\mid z)]
-\int q(z)\log\frac{q(z)}{p(z)}\,\mathrm dz\\
&=\mathbb E_q[\log p_\theta(x\mid z)]-\mathrm{KL}(q\Vert p(z)).
\end{aligned}
$$

这里的第一步用了生成模型分解，最后一步是 KL 的定义。注意 KL 项只依赖 $q_\phi(z\mid x)$ 与固定的先验 $p(z)$，与 $\theta$ 无关（但会随 $\phi$ 和 $x$ 变化），因此它既是正则项，也是推断网络要匹配先验的压力。

### 2. 用 KL 恒等式说明间隙

更直接地，把 $\log p_\theta(x)$ 在 $q$ 下取期望，因为 $\log p_\theta(x)$ 与 $z$ 无关：

$$
\begin{aligned}
\log p_\theta(x)
&=\mathbb E_{q}\bigl[\log p_\theta(x)\bigr]\\
&=\mathbb E_q\left[\log\frac{p_\theta(x,z)}{q(z)}
+\log\frac{q(z)}{p_\theta(z\mid x)}\right]\\
&=\mathcal L(\theta,\phi;x)
+\mathrm{KL}\bigl(q_\phi(z\mid x)\Vert p_\theta(z\mid x)\bigr).
\end{aligned}
$$

第二步用了 $p_\theta(x,z)=p_\theta(z\mid x)p_\theta(x)$。因此

$$
\log p_\theta(x)-\mathcal L(\theta,\phi;x)
=\mathrm{KL}\bigl(q_\phi(z\mid x)\Vert p_\theta(z\mid x)\bigr)\ge0.
$$

这个恒等式告诉我们：最大化 ELBO 等价于同时做两件事——增大 $\log p_\theta(x)$ 和缩小近似后验与真实后验的 KL（对固定 $\theta$ 最大化 $\mathcal L$ 就是在变分族内最小化与真实后验的 KL）。但它也提醒一个常见误解：**ELBO 提高不自动保证边缘似然提高**，因为间隙 $\mathrm{KL}(q\Vert p_\theta(z\mid x))$ 可能随 $\theta$ 变化而增大；只有间隙受控或变分族足够灵活时，才能把 ELBO 当作边缘似然的可靠代理。

如果变分族包含真实后验（例如任意灵活分布），则对每个 $\theta$ 存在 $q^*=p_\theta(z\mid x)$ 使间隙为零，此时精确最大似然可写为 $\max_\theta\max_q\mathcal L$。VAE 的摊销网络用一个共享网络预测 $q_\phi$ 的均值与方差，不能对每个样本独立优化，因此还会产生 **摊销间隙**：固定 $\theta$ 时，$q_\phi(\cdot\mid x)$ 可能无法精确等于 $p_\theta(\cdot\mid x)$，即使网络容量很大也受优化与参数共享限制。

### 3. 高斯变分后验的 KL 闭式

设 $q(z)=\mathcal N(\mu,\operatorname{diag}(\sigma_1^2,\dots,\sigma_K^2))$，$p(z)=\mathcal N(0,I_K)$。逐维计算：

$$
\begin{aligned}
\mathrm{KL}(q\Vert p)
&=\mathbb E_q\left[\sum_{j=1}^{K}
\Bigl(-\frac12\log(2\pi\sigma_j^2)
-\frac{(z_j-\mu_j)^2}{2\sigma_j^2}
+\frac12\log(2\pi)+\frac{z_j^2}{2}\Bigr)\right]\\
&=\sum_{j=1}^{K}\left[
-\frac12\log\sigma_j^2-\frac12+\frac{\mu_j^2+\sigma_j^2}{2}
\right]\\
&=\frac12\sum_{j=1}^{K}
\bigl(\mu_j^2+\sigma_j^2-1-\log\sigma_j^2\bigr).
\end{aligned}
$$

推导中使用了 $\mathbb E_q[(z_j-\mu_j)^2]=\sigma_j^2$ 与 $\mathbb E_q[z_j^2]=\mu_j^2+\sigma_j^2$，以及 $\log(2\pi)$ 项的抵消。这个闭式使 KL 项不需要采样估计，也减少了方差：它只依赖编码器输出的 $\mu_j$ 与 $\log\sigma_j^2$，而且对每个维度可独立计算。数值实现中通常让编码器输出 $\log\sigma_j^2$ 而不是 $\sigma_j$，避免负数并对指数溢出做裁剪；如果维度 $K$ 很大，KL 的线性求和也容易向量化。

若解码器是固定方差的高斯 $p_\theta(x\mid z)=\mathcal N(x;\mu_\theta(z),\sigma_x^2 I)$，则

$$
-\log p_\theta(x\mid z)
=\frac{1}{2\sigma_x^2}\|x-\mu_\theta(z)\|_2^2
+\frac{D}{2}\log(2\pi\sigma_x^2),
$$

最大化重建项等价于最小化平方误差（再乘常数），但这只在 $\sigma_x$ 固定且我们关心的是对 $x$ 的负对数似然时成立。若 $\sigma_x$ 也学习，或使用 Bernoulli/离散解码器，重建项的常数和尺度会改变，ELBO 的数值不能直接跨模型比较。

### 4. 重参数化技巧与梯度

对 $\theta$ 的梯度可以直接在采样下计算：

$$
\nabla_\theta\mathcal L
=\mathbb E_{q_\phi(z\mid x)}
\bigl[\nabla_\theta\log p_\theta(x\mid z)\bigr]
+\text{(no }\theta\text{ gradient from KL)},
$$

因为 $q_\phi$ 不依赖 $\theta$，期望可以移到梯度外。困难在于 $\phi$：$q_\phi(z\mid x)$ 的支撑/密度依赖 $\phi$，直接写

$$
\nabla_\phi\mathbb E_{z\sim q_\phi}[f(z)]
=\mathbb E_{z\sim q_\phi}\bigl[f(z)\nabla_\phi\log q_\phi(z)\bigr]
$$

得到的是 score-function（REINFORCE）估计器。虽无偏，但当 $f$ 的尺度大或 $\nabla\log q$ 方差大时，估计方差很高，且只利用了 $f$ 的值、没有利用 $f$ 对 $z$ 的导数。VAE 的突破是**重参数化**：把随机性移到与 $\phi$ 无关的噪声 $\varepsilon$ 中。以对角高斯为例：

$$
\varepsilon\sim\mathcal N(0,I_K),\qquad
z=\mu_\phi(x)+\sigma_\phi(x)\odot\varepsilon,
\qquad \sigma_\phi(x)=\exp\!\Bigl(\tfrac12\log\sigma_\phi^2(x)\Bigr).
$$

于是 $\mathbb E_{z\sim q_\phi}[f(z)]=\mathbb E_{\varepsilon\sim\mathcal N(0,I)}[f(\mu_\phi+\sigma_\phi\odot\varepsilon)]$，而 $\varepsilon$ 的分布不依赖 $\phi$，可以直接把梯度移进期望：

$$
\nabla_\phi\mathbb E_{q_\phi}[f(z)]
=\mathbb E_{\varepsilon}\bigl[\nabla_\phi f(\mu_\phi+\sigma_\phi\odot\varepsilon)\bigr],
$$

展开链式法则得到

$$
\nabla_{\mu_j}\mathbb E_q[f(z)]=\mathbb E_\varepsilon\bigl[\partial_{z_j}f(z)\bigr],\qquad
\nabla_{\sigma_j}\mathbb E_q[f(z)]=\mathbb E_\varepsilon\bigl[\varepsilon_j\,\partial_{z_j}f(z)\bigr].
$$

注意第二式对 $\sigma_j$ 的导数利用了 $z$ 关于 $\sigma_j$ 的线性关系；如果参数化的是 $\log\sigma_j^2$，只需再乘 $\partial\sigma_j/\partial\log\sigma_j^2=\sigma_j/2$。对重建项 $f(z)=\log p_\theta(x\mid z)$，其 $z$ 梯度由解码器反向传播给出；对 KL 项可以直接用闭式梯度，不需要重参数化采样。这样一次反传就能同时更新 $\theta$ 和 $\phi$。

**方差对比的小例子。** 取 $z\sim\mathcal N(\mu,\sigma^2)$，$f(z)=z^2$，则真实期望 $g(\mu,\sigma)=\mu^2+\sigma^2$，其梯度为 $\partial_\mu g=2\mu$、$\partial_\sigma g=2\sigma$。重参数化估计器在 $\mu=0,\sigma=1$ 时对 $\mu$ 的估计是 $2z=2\varepsilon$，方差为 $4$；score-function 估计器是 $f(z)\,\partial_\mu\log q(z)=z^2\cdot(z-\mu)/\sigma^2$，在 $\mu=0,\sigma=1$ 时等于 $\varepsilon^3$，其方差为 $\mathbb E[\varepsilon^6]=15$（标准正态六阶矩为 $15$），明显大于重参数化的 $4$。这只是一个示例，说明重参数化利用了路径导数；它并不保证在所有 $f$ 上都优于 score-function，但对于可微解码器通常显著降低方差。

**成立条件。** 重参数化要求：(i) $q_\phi$ 可由固定分布的确定性可微变换得到；(ii) 该变换对 $\phi$ 与噪声可微；(iii) 期望与梯度可交换（通常由可积与连续性条件保证）。离散隐变量（如类别潜变量）通常不满足这种直接表示，需要 Gumbel-Softmax 松弛、straight-through 估计或 REINFORCE，这些方法会引入偏差或额外方差；这解释了为什么离散 VAE/VQ-VAE 使用不同的估计技巧。

### 5. 后验坍塌的机制

考虑一种极端参数化：解码器完全忽略 $z$，即 $p_\theta(x\mid z)=p_\theta(x)$。此时对任意 $q_\phi(z\mid x)$，重建项为

$$
\mathbb E_{q_\phi(z\mid x)}[\log p_\theta(x\mid z)]=\log p_\theta(x),
$$

与 $z$ 无关；ELBO 变为

$$
\mathcal L=\log p_\theta(x)-\mathrm{KL}\bigl(q_\phi(z\mid x)\Vert p(z)\bigr).
$$

最大化它会把 $q_\phi(z\mid x)$ 推到先验 $p(z)$，使 KL 项为零；隐变量完全不携带关于 $x$ 的信息，模型退化为无隐变量的分布 $p_\theta(x)$。这就是**后验坍塌**的极端形式：当解码器足够强（例如自回归解码器可以直接建模 $p(x)$），训练可能优先优化重建而把 KL 压到零，编码器输出趋近先验，$q$ 与 $p_\theta(z\mid x)$ 都接近先验，ELBO 可以很高（甚至接近 $\log p_\theta(x)$），但隐变量没有作用。

更一般地，ELBO 不是无条件地“逼”使用隐变量：若 $z$ 带来的重建增益小于 KL 代价，最优解就会让 $q$ 靠近先验；而重建增益的大小又取决于解码器对 $z$ 的敏感度、模型容量和数据复杂度。β 加权目标 $\mathbb E_q[\log p_\theta(x\mid z)]-\beta\mathrm{KL}(q\Vert p)$ 把 KL 的代价乘上 $\beta$：$\beta$ 增大时，模型更愿意让 $q$ 贴近先验（更强正则，常被用于鼓励解耦表示，但也可能加重坍塌、牺牲重建）；$\beta$ 减小时，重建主导，KL 约束变弱，隐变量可能携带更多信息但先验匹配变差，直接从先验采样的样本质量下降。β-VAE 的实验通常报告“重建—解耦—先验匹配”的三方权衡，而非单向改进 [murphy-pml2](source:murphy-pml2)。实践中的 KL warm-up、free bits、容量约束与更强的解码器/编码器设计，都是在这条权衡曲线上做选择。

## 算法流程与复杂度

### 训练：摊销变分推断

```text
输入: 数据 x, 编码器 qφ(z|x), 解码器 pθ(x|z), 先验 p(z)=N(0,I)
for mini-batch B:
  μ, logσ² ← Encoder_φ(x)                 // 每个样本输出 K 维均值与对数方差
  σ ← exp(0.5 * logσ²)
  ε ~ N(0, I); z ← μ + σ ⊙ ε              // 重参数化
  recon ← log pθ(x | z)                   // 高斯: -||x-μθ(z)||²/(2σx²)+const
                                          // Bernoulli: x log p + (1-x) log(1-p)
  kl ← 0.5 * Σ_j (μ_j² + σ_j² − 1 − logσ_j²)
  loss ← mean_B [−recon + β * kl]
  反向传播更新 θ, φ
```

**生成采样。** $z\sim\mathcal N(0,I_K)$，$x\sim p_\theta(x\mid z)$（或取解码器均值）。**编码。** 对任意 $x$，一次编码器前向得到 $q_\phi(z\mid x)$，可采样表示 $\tilde z$ 或取均值 $\mu_\phi(x)$ 作为表示；这与普通自编码器的区别是输出是分布参数。

**复杂度。** 令编码器、解码器单样本前向代价分别为 $C_{\mathrm{enc}}$、$C_{\mathrm{dec}}$。每个数据点每次训练迭代只需一次编码、一次解码和一个重参数样本（也可用 $L$ 个样本做重要性加权下界，代价线性增长）；KL 闭式计算为 $O(K)$；采样与似然评估各需要一次解码器/编码器前向。相比“对每个样本用 MCMC/优化求后验”的非摊销变分推断，VAE 用共享网络把单样本推断降到常数次网络前向，代价是摊销间隙和共享参数的表达能力限制。若解码器本身是自回归模型，$C_{\mathrm{dec}}$ 会随序列长度增长（见 [自回归分解](unit:fnd.dl.generative.autoregressive)），并且要小心后验坍塌。训练中一般无需显式计算 $Z(\theta)$ 或边缘似然；边缘似然只能通过 ELBO 下界或重要性采样估计。

| 量/步骤 | 是否需要采样 | 是否需要 $Z(\theta)$ | 复杂度（单个 $x$） | 数值注意 |
| --- | --- | --- | --- | --- |
| 编码 $q_\phi(z\mid x)$ | 否（输出参数） | 否 | $O(C_{\mathrm{enc}})$ | 输出 $\log\sigma^2$，裁剪极值 |
| 重参数采样 | 是（一个 $\varepsilon$） | 否 | $O(K)$ | $z=\mu+\sigma\odot\varepsilon$，保持可导 |
| 重建项 | 是（用 $z$） | 否 | $O(C_{\mathrm{dec}})$ | 高斯需乘 $1/(2\sigma_x^2)$ 并加常数 |
| 先验 KL | 否（闭式） | 否 | $O(K)$ | 对角高斯；非高斯可用采样估计 |
| 训练梯度 | 重参数化 | 否 | 一次反传 | 不要对采样做 reinforce 而不用路径导数 |
| 边缘似然 $\log p_\theta(x)$ | 一般需重要性采样 | 否（隐式） | 多次解码器前向 | ELBO 严格小于等于它，间隙未知 |

## 手算示例：一维线性高斯 VAE

考虑最简单的可解析模型：隐变量 $z\in\mathbb R$，先验 $p(z)=\mathcal N(0,1)$；解码器 $p_\theta(x\mid z)=\mathcal N(x;z,0.5^2)$，即观测均值等于 $z$、观测方差 $\sigma_x^2=0.25$；观测到 $x=1$。取变分分布 $q_\phi(z\mid x)=\mathcal N(\mu,\sigma^2)$。这个模型虽然不是神经网络，但保留了 VAE 的全部结构：我们可以精确算出 ELBO、真实边缘似然、真实后验与间隙。

### 1. 给定 q = N(0.5, 0.25) 的 ELBO

**重建项。** 对 $z\sim\mathcal N(\mu,\sigma^2)$，

$$
\mathbb E_q[(x-z)^2]=\sigma^2+(x-\mu)^2.
$$

代入 $x=1,\mu=0.5,\sigma^2=0.25$，得 $\mathbb E_q[(1-z)^2]=0.25+(0.5)^2=0.5$。于是

$$
\begin{aligned}
\mathbb E_q[\log p(x\mid z)]
&=-\frac12\log(2\pi\sigma_x^2)
-\frac{1}{2\sigma_x^2}\mathbb E_q[(1-z)^2]\\
&=-\frac12\log\frac{\pi}{2}-\frac{0.5}{0.5}\\
&\approx-0.2258-1.0000=-1.2258.
\end{aligned}
$$

**KL 项。** 用上面的闭式：

$$
\mathrm{KL}(q\Vert p)=\frac12\bigl(0.5^2+0.5^2-1-\log 0.5^2\bigr)
=\frac12(0.5-1+1.3863)\approx0.4431.
$$

**ELBO：**

$$
\mathcal L=\mathbb E_q[\log p(x\mid z)]-\mathrm{KL}(q\Vert p)
\approx-1.2258-0.4431=-1.6689.
$$

### 2. 真实似然、真实后验与间隙

因为 $x=z+\epsilon$，$z\sim\mathcal N(0,1)$，$\epsilon\sim\mathcal N(0,0.25)$ 且独立，所以边缘分布是 $x\sim\mathcal N(0,1.25)$。在 $x=1$ 处

$$
\log p(x)=-\frac12\log(2\pi\cdot1.25)-\frac{1^2}{2\cdot1.25}
\approx-1.0305-0.4000=-1.4305.
$$

真实后验由高斯共轭得到：后验方差 $\sigma_{\mathrm{post}}^2=(1/1+1/0.25)^{-1}=0.2$，后验均值 $\mu_{\mathrm{post}}=\sigma_{\mathrm{post}}^2\cdot(1/0.25)=0.2\times4=0.8$，即 $p(z\mid x)=\mathcal N(0.8,0.2)$。计算近似后验与它的 KL：

$$
\begin{aligned}
\mathrm{KL}\bigl(\mathcal N(0.5,0.25)\Vert\mathcal N(0.8,0.2)\bigr)
&=\frac12\left[\frac{0.25}{0.2}+\frac{(0.5-0.8)^2}{0.2}-1+\log\frac{0.2}{0.25}\right]\\
&=\frac12\left[1.25+0.45-1-0.2231\right]\approx0.2384.
\end{aligned}
$$

检验恒等式：$\log p(x)-\mathcal L\approx-1.4305-(-1.6689)=0.2384$，正好等于间隙，数值完全一致。这说明当 $q$ 偏离真实后验时，ELBO 比真实似然低出来的正是 KL 间隙。

### 3. 最优 q 与一次梯度更新

若取 $q=\mathcal N(0.8,0.2)$（即真实后验），则：

- 重建项：$\mathbb E_q[(1-z)^2]=0.2+(0.2)^2=0.24$，故 $\mathbb E_q[\log p]=-0.2258-0.48=-0.7058$；
- KL：$\frac12(0.8^2+0.2-1-\log0.2)=\frac12(0.84-1+1.6094)\approx0.7247$；
- ELBO $=-0.7058-0.7247=-1.4305$，恰好等于 $\log p(x)$，间隙为零。

再固定 $\sigma^2=0.25$，看 ELBO 对均值 $\mu$ 的梯度。重建项对 $\mu$ 的导数为 $-\frac{1}{2\sigma_x^2}\frac{\partial}{\partial\mu}[\sigma^2+(1-\mu)^2]=-2\cdot(-2(1-\mu))=4(1-\mu)$；KL 对 $\mu$ 的导数为 $\mu$。所以

$$
\frac{\partial\mathcal L}{\partial\mu}
=4(1-\mu)-\mu.
$$

在 $\mu=0.5$ 处梯度为 $4\times0.5-0.5=1.5>0$，沿正方向更新会提高 ELBO；令梯度为零得 $\mu=0.8$，正好是真实后验均值。若做一步梯度上升 $\mu\leftarrow0.5+0.1\times1.5=0.65$，ELBO 会上升但仍低于真实似然；这说明 ELBO 优化是在“$\theta$ 固定时逼近后验”和“$\theta$ 变化时提高联合拟合”之间交替进行。这个例子也验证了重参数化梯度：$z=\mu+\sigma\varepsilon$ 时 $\partial_{\mu}\mathbb E_q[f(z)]=\mathbb E_\varepsilon[f'(z)]$，与上面直接对积分求导一致。

## 变体、比较与权衡

### 1. VAE 目标与模型的常见变体

| 变体 | 目标/结构改动 | 好处 | 代价或失效 | 典型用途 |
| --- | --- | --- | --- | --- |
| 原始 Gaussian VAE | $\beta=1$ 的 ELBO，对角高斯 $q_\phi$ | 稳定、可摊销、有概率解释 | 重建可能模糊；摊销与后验间隙；后验坍塌 | 表示学习、基准生成模型 |
| β-VAE 加权目标 | 重建项 $-\beta\,\mathrm{KL}(q\Vert p)$ | 调节先验压力，可能鼓励更独立的隐因子 | $\beta\ne1$ 不严格是下界；重建变差或坍塌；解耦证据依赖数据/指标 | 解耦表示研究 |
| 条件 VAE | 编码器与解码器都以标签/条件 $c$ 为输入 | 可控生成、条件似然 | 条件覆盖不足；条件偏差 | 条件生成、可控属性 |
| 强解码器 VAE | 自回归/像素解码器 | 重建更精细、样本更锐利 | 更容易忽略 $z$，后验坍塌风险上升 | 图像/语音生成、与 AR 结合 |
| 离散/向量量化 VAE | 离散隐变量、VQ 或 straight-through | 离散码便于接自回归/Transformer；压缩率高 | 重参数化不能直接用；码本坍塌/利用率问题 | 图像/音频 tokenizer、多模态模型 |
| 潜空间扩散/流中的 VAE | 自编码器 $x\leftrightarrow z$，再在 $z$ 上训练扩散/流 | 降维后生成建模更快、可扩展到高分辨率 | 自编码器重建误差成为生成上限；潜空间分布未必匹配简单先验 | 文生图、视频生成（如 [ldm-2021](source:ldm-2021)、[sd3-2024](source:sd3-2024)） |

其中潜空间扩散/流中的“VAE”通常不是以 ELBO 为唯一目标的标准 VAE，而是带 KL 正则或矢量量化正则的自编码器：它把像素空间压缩到低维潜空间，再在潜空间上学习生成过程 [ldm-2021](source:ldm-2021)。[sd3-2024](source:sd3-2024) 等 2024 年工作继续使用压缩潜空间来做高分辨率 rectified flow 生成，说明 VAE 家族的价值从“直接生成器”扩展为“表示压缩器”。详细扩散/流目标见 [扩散模型与流匹配](topic:fnd.dl.diffusion)。

### 2. 五条生成路线的横向比较

| 路线 | 目标/似然 | 是否有显式隐变量 | 训练信号 | 采样方式 | 优势 | 主要弱点 |
| --- | --- | --- | --- | --- | --- | --- |
| [自回归](unit:fnd.dl.generative.autoregressive) | 精确分解似然 | 可选（历史前缀） | 每 token NLL | 顺序逐项 | 似然精确、易并行训练 | 采样顺序、误差累积、离散化依赖 |
| VAE（本单元） | ELBO 下界（$\beta=1$） | 是，$z$ | 重建 + KL | $z\sim p(z)$ 一次解码 | 稳定、编码器提供表示、可摊销 | 下界不紧、模糊、后验坍塌 |
| [GAN](unit:fnd.dl.generative.gan-game) | 无显式似然，极小极大 | 是，噪声 $z$，隐式 | 判别器分类信号 | 生成器一次前向 | 样本通常锐利、采样快 | 训练不稳、模式坍塌、评估困难 |
| [归一化流](unit:fnd.dl.generative.flows) | 精确变量替换似然 | 双射 $z\leftrightarrow x$ | 精确 NLL | 反向/正向可逆变换 | 精确似然、可精确潜变量推断 | 维度保持、可逆性与雅可比约束、表达能力受限 |
| [能量模型](unit:fnd.dl.generative.ebm) | 未归一化 $p\propto e^{-E}$ | 可显式/隐式 | MLE + MCMC 或 score matching | MCMC/Langevin | 灵活、可表示约束、与物理/记忆统一 | 配分函数不可解、采样慢、训练不稳 |

VAE 的核心取舍是：**用近似后验换取可处理性和摊销推断**。如果下游需要精确似然或可逆表示，选流模型；如果首要目标是高保真样本且能接受动态博弈，考虑 GAN 或扩散/流匹配；如果只需要一个稳定、可编码、能降维的潜变量模型，VAE 往往是首选或至少是可靠的底座。选择时要看任务对“似然、样本质量、推断速度、表示质量”的优先次序，而不是只看样本外观。

## 常见误区、反例与边界

1. **“最大化 ELBO 就等于最大化边缘似然。”** 式 $\log p_\theta(x)=\mathcal L+\mathrm{KL}(q\Vert p_\theta(z\mid x))$ 表明二者相差一个非负间隙。固定 $\theta$ 时优化 $q$ 可以减小间隙；但训练中同时更新 $\theta$，间隙可能变化。反例思路：若变分族很弱，ELBO 高但真实似然可能低于另一个 ELBO 较低但间隙更小的模型；实际中 ELBO 只是下界，报告边缘似然时需要用重要性采样等方法并公开方差。只有变分族足够灵活且优化充分时，ELBO 才逼近真实似然。
2. **“KL 项为零就说明隐变量学得很好。”** 若 $q_\phi(z\mid x)=p(z)$ 对每个 $x$ 成立，KL 为零，但此时隐变量完全独立于 $x$（后验坍塌的极端形式）。如果解码器 $p_\theta(x\mid z)$ 也忽略 $z$，ELBO 可以达到 $\log p_\theta(x)$ 而 $z$ 毫无作用。因此应同时检查 KL 是否被“压死”、每维 KL 是否接近零、重建项在 $z$ 扰动下是否变化、互信息或 active units 是否非零；仅看 ELBO 数值不够。
3. **“重参数化对所有隐变量都适用。”** 重参数化需要从固定基分布到 $z$ 的可微确定性变换。类别隐变量、离散码本索引没有这样的直接写法；实践中用 Gumbel-Softmax（近似但可微）、straight-through（有偏）或 REINFORCE（无偏高方差）。若把离散采样直接套入重参数化，会得到错误梯度或不可导图。即使都是连续分布，若对象是变分参数依赖的截断/支撑依赖参数的分布，也需要额外重参数化或校正。
4. **“VAE 的模糊样本完全是高斯解码器的错。”** 高斯/MSE 解码器确实倾向于输出条件均值，从而平滑细节；但模糊还来自：ELBO 鼓励覆盖多个后验模式（近似后验的覆盖行为）、隐空间容量与先验匹配、训练不足以及解码器解码方式。反例：把解码器换成自回归或离散输出可以生成锐利样本，但可能带来后验坍塌；反过来，换用离散隐变量或强先验也可能改变清晰度。应把“似然假设、隐变量容量、训练目标、解码器结构”分开诊断，而不是把问题归为单一原因。
5. **“β>1 总是提高表示质量，β<1 总是更好重建所以更好。”** β 加权不是免费午餐：β>1 加重 KL 压力，可能促进某些数据上的解耦，但也会压低重建、加重后验坍塌，且 $\beta\ne1$ 时目标不是严格的边缘似然下界；β<1 放松先验匹配，可能提高重建却让 $q$ 偏离先验，从而损害“先验采样生成”的质量。权衡取决于数据、解码器容量与评估指标，不能据单一实验宣称普遍规律。
6. **“MSE 重建损失就是负对数似然。”** 对固定方差高斯，MSE 与负对数似然只差一个由 $\sigma_x$ 与维度决定的常数；若 $\sigma_x$ 可学习、使用 Bernoulli 解码器或逐像素异方差，常数和权重会改变；若数据被归一化或缩放，似然值也随之变化。因此报告 VAE 损失时必须写清解码器分布、方差是否固定、是否对 $D$ 求和或平均；跨模型比较不能用“重建 MSE 更小”替代似然比较。
7. **“摊销推断没有代价。”** 编码器只有一个共享网络，对每个 $x$ 输出的 $q_\phi(z\mid x)$ 受参数共享与网络容量限制；即使训练损失很小，仍可能存在摊销间隙（$q_\phi$ 与真实后验的距离）。对高维复杂数据，单峰对角高斯后验也可能过窄，导致生成样本覆盖不足；需要更灵活的变分族、分层/流式后验（见 [归一化流](unit:fnd.dl.generative.flows)）或重要性加权目标来缓解，代价是计算量上升。

## 研究前沿与开放问题

VAE 本身是 2014 年提出的成熟框架，但它在 2024 年后的生成建模生态中以几种新角色持续出现：

- **潜空间压缩器。** 高分辨率潜空间扩散与 rectified flow 模型（如 [ldm-2021](source:ldm-2021)、2024 年同行评议的 [sd3-2024](source:sd3-2024)）先用自编码器把图像压缩到低维潜空间，再在潜空间训练生成模型。此时自编码器的重建误差、KL 正则强度与通道数会直接成为生成质量的上限；开放问题是：如何在“压缩率、感知重建、潜空间语义结构、生成模型可学习性”之间做系统权衡，以及 VAE 的 KL 项是否应被部分或全部替换为其他正则（如感知损失、VQ 约束）。
- **离散词表与连续潜空间的路线之争。** [Chameleon](source:chameleon-2024)（2024，arXiv 预印本）等统一多模态模型把图像离散化为 token，再用自回归建模；与之相对，潜空间扩散/流模型保留连续潜变量。开放问题包括：离散化在何种尺度下损失视觉信息？连续 VAE 潜变量是否能避免 tokenizer 层级的瓶颈？两类表示的性能差异是否会在更大规模上收敛，目前仍有争议。
- **变分推断与表示学习的理论度量。** 经典 VAE 文献关注 ELBO 与重建—KL 权衡；现代研究更关心“编码器表示是否可迁移、是否编码语义因子、是否会在强解码器下坍塌”。对这些现象，需要区分模型容量、数据与优化动力学的作用；单一 β 或单一损失曲线不足以解释。相关信息论工具（率失真、互信息估计）可回到 [率失真理论](unit:fnd.math.information.rate-distortion) 与 [散度与互信息](unit:fnd.math.information.divergences)。

**开放问题总括：** (1) 在大型生成模型中，VAE 的最优目标应该更偏向精确重建、先验匹配还是表示可解释性？(2) 如何可靠地度量摊销变分后验与真实后验的差距，并在高维潜空间中避免后验坍塌？(3) 离散 token 与连续 VAE 潜空间是否存在统一最优表示，还是取决于模态、分辨率与下游任务？(4) 扩散/流模型的 ELBO 与 VAE 的 ELBO 能否在统一变分框架中解释其各自优势？这些问题在 2024–2026 年的多模态与高分辨率生成工作中仍未解决，需结合 [扩散模型与流匹配](topic:fnd.dl.diffusion) 阅读。

## 自测与面试追问

1. **概念题：为什么 VAE 需要变分后验 $q_\phi(z\mid x)$，而不是直接使用真实后验 $p_\theta(z\mid x)$？**  
   *答案要点*：真实后验的分母是 $p_\theta(x)=\int p_\theta(x\mid z)p(z)\mathrm dz$，非线性解码器下不可解，且依赖未知的 $\theta$；$q_\phi$ 是一个可处理、可摊销的近似，用 ELBO 同时训练 $\theta$ 与 $\phi$。最大化 ELBO 会在变分族内最小化 $q_\phi$ 与真实后验的 KL；若真实后验恰好可解（如线性高斯模型），可用闭式检验 ELBO 的紧性。
2. **推导题：从 Jensen 不等式推出 ELBO，并证明 $\log p_\theta(x)-\mathcal L=\mathrm{KL}(q\Vert p_\theta(z\mid x))$。**  
   *答案要点*：先写成 $\log\int q\,(p/q)$ 再用 Jensen；或把 $\log p_\theta(x)$ 代成 $\mathbb E_q[\log p_\theta(x)]$，拆成 $\mathbb E_q[\log p_\theta(x,z)-\log q]+\mathbb E_q[\log q-\log p_\theta(z\mid x)]$，前者是 ELBO，后者是 KL。注意所有积分/期望存在的条件；KL 非负，所以等号仅在 $q=p_\theta(z\mid x)$ 几乎处处成立。
3. **计算题：对文中一维高斯模型，若 $q=\mathcal N(0.5,0.25)$，计算 ELBO、真实似然与间隙；求 ELBO 对 $\mu$ 的梯度并说明最优 $\mu$。**  
   *答案要点*：重建项 $\approx-1.2258$，KL $\approx0.4431$，ELBO $\approx-1.6689$；真实 $\log p(x)\approx-1.4305$，间隙 $\approx0.2384$。固定 $\sigma^2=0.25$ 时 $\partial_\mu\mathcal L=4(1-\mu)-\mu$，在 $\mu=0.5$ 处为 $1.5$，最优 $\mu=0.8$（与真实后验均值一致）。注意确认使用的是高斯解码器的方差 $0.25$ 与先验 $\mathcal N(0,1)$。
4. **设计题：你的 VAE 训练中重建很好、KL 很快降到接近零，但采样质量差。你会检查什么？**  
   *答案要点*：先确认是否后验坍塌（每维 KL、active units、z 扰动对重建影响、q 是否接近先验）；检查解码器是否过强而忽略 $z$；检查 β 是否过大或 KL warm-up 是否过早；检查先验与聚合后验的失配（prior hole）；检查解码器分布与尺度、隐变量维度、训练数据与生成样本的预处理；可尝试 free bits、降低 β、增强编码器、使用更灵活后验或分层 VAE，并区分“重建好但生成差”究竟是坍塌、先验失配还是评估问题。
5. **面试追问：已知 $q_\phi(z\mid x)$ 是高斯，为什么重参数化比 score-function 估计通常更好？在什么情况下仍会失效？**  
   *答案要点*：重参数化把随机性移到固定噪声 $\varepsilon$，利用 $f$ 对 $z$ 的路径导数，通常方差更低；score-function 只利用 $f$ 的值与 $\nabla\log q$，方差可能很大。要求变换对 $\phi$ 可微、支撑不依赖参数且期望可交换；对于离散隐变量、不可微采样或梯度过噪/衰减（如解码器饱和）等情形会失效，需要 Gumbel-Softmax、straight-through、REINFORCE 或其他估计器。

## 参考资料与覆盖检查

- Diederik P. Kingma 与 Max Welling，*Auto-Encoding Variational Bayes*（ICLR 2014）：VAE、ELBO 与重参数化技巧的原始论文 [kingma-2014-vae](source:kingma-2014-vae)。
- Kevin P. Murphy，*Probabilistic Machine Learning: Advanced Topics*（MIT Press, 2023）：变分推断、VAE 变体与后验坍塌/β 权衡的教材讨论 [murphy-pml2](source:murphy-pml2)。
- Christopher M. Bishop 与 Hugh Bishop，*Deep Learning: Foundations and Concepts*（Springer, 2024）：概率生成模型与变分推断的现代教材视角 [bishop-dl](source:bishop-dl)。
- Robin Rombach 等，*High-Resolution Image Synthesis with Latent Diffusion Models*（CVPR 2022）：潜空间 VAE 与扩散模型结合的代表工作 [ldm-2021](source:ldm-2021)。
- Patrick Esser 等，*Scaling Rectified Flow Transformers for High-Resolution Image Synthesis*（ICML 2024）：潜空间压缩自编码器与 rectified flow 的规模化 [sd3-2024](source:sd3-2024)。

**覆盖检查。** 本单元覆盖知识数据要点：① 边际似然不可解与变分近似——见“为什么需要”与“严格定义”，以及 Jensen/KL 推导；② ELBO=重建项−KL($q\Vert p$) 的推导结构——见“推导 1、2、3”；③ 重参数化技巧与低方差梯度估计——见“推导 4”与手算；④ 后验坍塌、β-VAE 与先验/后验权衡——见“推导 5”、变体表与误区 2、5。与相邻单元的边界：一般变分推断算法（坐标上升、重要性加权、全秩变分族）见 [变分推断](unit:fnd.ml.bayes.vi)；扩散的马尔可夫链 ELBO 与去噪目标见 [扩散模型与流匹配](topic:fnd.dl.diffusion)；可逆后验与精确似然见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)；自回归条件分解见 [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive)。完成本单元后，建议先用自测 2、3 复算 ELBO，再进入 GAN 的博弈视角比较“不使用似然”的替代路径。
