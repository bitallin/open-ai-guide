---
uid: fnd.ml.bayes.vi
kind: unit
title: 变分推断、ELBO 与黑盒变分
description: "从 Jensen 与 KL 两种推导建立 ELBO，系统讲解平均场 CAVI、重参数化与得分函数梯度、黑盒变分与归一化流，并用可复算例子剖析低估方差、后验坍塌与 mode-seeking。"
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

[MCMC](unit:fnd.ml.bayes.mcmc) 用采样逼近后验，渐近正确但往往需要很多次似然评估、多链预热和收敛诊断；当数据是百万级样本、模型是深度网络、或需要对每个输入快速给出后验（如 VAE 编码器、在线推荐、重复拟合）时，MCMC 的成本常常不可接受。**变分推断（variational inference, VI）把后验计算改写成优化问题：选一个可计算、可抽样的分布族 $\mathcal Q=\{q_\phi\}$，在族内寻找与真实后验 $p(\theta\mid D)$ 最接近的 $q_\phi$，用 $q_\phi$ 代替后验做预测和决策。** 它把“积分”换成了“优化”，因此能利用随机梯度、分布式批次与自动微分，扩展到大模型和大数据；代价是引入近似偏差，而且这个偏差的方向与大小取决于变分族和优化结果。

[贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations) 中的图模型与共轭结构给出了后验的定义与精确可解的特例；本单元负责一般后验的优化近似。目标函数是**证据下界（ELBO）**，它既可以从 Jensen 不等式直接得到，也可以写成“对数证据减去 KL 散度”。平均场假设把联合分布分解为独立因子，使坐标上升变分推断（CAVI）逐块更新成为可能；但平均场常常低估后验方差，面对多峰后验会集中在单个众数。为了扩大可处理范围，研究者发展出重参数化梯度、得分函数估计、黑盒变分推断（BBVI）、摊销推断、归一化流、重要性加权下界与分层近似；而在深度隐变量模型中，还会遇到“后验坍塌（posterior collapse）”——近似后验退化成先验、隐变量被解码器忽略。

学完本单元，你应能：

1. 用 Jensen 不等式与 KL 两种方式推导 ELBO，并说明等号成立条件与证据间隙；
2. 推导平均场坐标上升（CAVI）的最优坐标公式，写出循环流程、收敛性质与局部最优风险；
3. 推导重参数化梯度与得分函数梯度，解释两者的适用分布、方差差异与控制变量；
4. 描述黑盒变分、随机小批量 ELBO、归一化流、分层/摊销变分与重要性加权下界，分析其计算复杂度与失效模式；
5. 解释 KL 方向的 mode-seeking 与 mean-field 低估方差，识别 posterior collapse，并在实际任务中选择合适的变分族与诊断方法。

## 先修与直觉

先修材料包括：

- [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)：后验、后验预测、联合分布与条件独立；
- [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)：KL 非负性、不对称性、链式法则；
- [偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain) 与 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence)：随机梯度与优化；
- [随机变量、分布与矩](unit:fnd.math.probability.distributions)：高斯、Bernoulli、指数族与重参数化。

**直觉一：ELBO 是“可计算的联合对数概率减去近似分布自己的不确定性”。** 对于隐变量模型 $p(x,z)=p(z)p(x\mid z)$，

$$
\mathcal L(q)=\mathbb E_{q(z)}[\log p(x,z)]-\mathbb E_{q(z)}[\log q(z)]
=\mathbb E_{q(z)}[\log p(x\mid z)]-\mathrm{KL}(q(z)\|p(z)).
$$

第一项希望 $q$ 集中在能解释数据的隐变量上，第二项把 $q$ 拉向先验、惩罚过度自信的近似；两项平衡得到近似后验。最大 ELBO 等价于最小化 $\mathrm{KL}(q\|p(z\mid x))$；而 $\log p(x)-\mathrm{ELBO}=\mathrm{KL}(q\|p(z\mid x))$ 就是证据间隙，即 ELBO 永远不会超过真实对数证据，差距正是近似分布与真实后验的 KL。

**直觉二：KL 的方向决定“性格”。** $\mathrm{KL}(q\|p)$ 中当 $p(z)\approx0$ 而 $q(z)>0$ 时会产生大惩罚，所以 $q$ 会避开 $p$ 的低密度区域，倾向于覆盖 $p$ 的一个众数并收缩方差，称为 **mode-seeking（众数寻找/零强迫）**；反向 $\mathrm{KL}(p\|q)$ 则要求 $q$ 在 $p$ 有质量的地方都有质量，称为 **mean-seeking（均值寻找/零避免）**，对多峰 $p$ 会拉宽 $q$ 覆盖多个峰。VI 通常优化前者，因此不要把 VI 当作“无偏的密度估计”。

**直觉三：平均场把联合后验拆成独立因子，换来可计算性。** $q(z)=\prod_j q_j(z_j)$ 意味着忽略参数间后验相关，容易逐坐标求闭式更新；代价是当真实后验强相关时，每个边缘的方差都会被系统性压缩，预测区间变窄、过度自信。

<figure class="theory-figure">
<svg viewBox="0 0 700 250" role="img" aria-labelledby="vi-fig-title vi-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="vi-fig-title">证据间隙与平均场近似的几何示意</title>
<desc id="vi-fig-desc">左图为堆叠条形：对数证据由 ELBO 与 KL 间隙组成；右图为相关的真实后验椭圆与轴对齐的较窄平均场椭圆，表示忽略相关性导致方差被低估。</desc>
<defs><marker id="vi-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<text x="110" y="26" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">证据间隙分解</text>
<rect x="40" y="48" width="150" height="46" rx="6" fill="#057465" opacity="0.85"/>
<text x="115" y="76" text-anchor="middle" font-size="12" fill="#ffffff" font-family="sans-serif">ELBO</text>
<rect x="190" y="48" width="70" height="46" rx="6" fill="#b0553c" opacity="0.85"/>
<text x="225" y="76" text-anchor="middle" font-size="12" fill="#ffffff" font-family="sans-serif">KL</text>
<line x1="40" y1="102" x2="260" y2="102" stroke="#586779" stroke-width="1.2"/>
<text x="150" y="120" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">log p(x) = ELBO + KL(q‖p(z|x))</text>
<text x="150" y="146" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">最大化 ELBO 等价于最小化 KL(q‖p)</text>
<text x="150" y="166" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">KL 间隙无法仅由 ELBO 得知</text>
<text x="520" y="26" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">相关后验与平均场近似</text>
<ellipse cx="520" cy="110" rx="125" ry="40" transform="rotate(-30 520 110)" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<ellipse cx="520" cy="110" rx="62" ry="30" fill="none" stroke="#b0553c" stroke-width="2"/>
<line x1="458" y1="110" x2="582" y2="110" stroke="#8aa0b3" stroke-width="1"/>
<line x1="520" y1="80" x2="520" y2="140" stroke="#8aa0b3" stroke-width="1"/>
<text x="520" y="190" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">绿色：真实后验（强相关）</text>
<text x="520" y="208" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">红色：平均场 q（轴对齐、方差更小）</text>
</svg>
<figcaption>

图 1：变分推断的两个核心事实。左图：对数证据被分成 ELBO 与不可见的 KL 间隙，所以“ELBO 变高”不代表“已经接近精确后验”，除非知道间隙；右图：当真实后验参数相关时，平均场分布忽略相关性并压缩边缘方差，后验预测会过度自信。

</figcaption>
</figure>

**直觉的边界。** 第一，平均场不只“忽略相关”，还会改变边缘方差（下一节对相关高斯给出精确结论 $v=1-\rho^2$）；第二，ELBO 的优化是非凸的（在变分参数上），对隐变量模型容易落入局部最优、出现后验坍塌或模式选择差异；第三，重参数化梯度只适用于可用固定噪声源重表示的分布，离散分布需要得分函数、Gumbel 松弛或专门的梯度估计；第四，VI 的准确性不能靠 ELBO 数值本身判断，需要和 MCMC、留出预测、后验预测检查或真实小模型对照。

## 定义、符号与假设

**模型与证据。** 设观测变量 $x$，隐变量 $z$（可以是参数 $\theta$），联合密度 $p(x,z)=p(z)p(x\mid z)$，边缘似然 $p(x)=\int p(x,z)dz$（连续情形；离散把积分换求和）。真实后验为 $p(z\mid x)=p(x,z)/p(x)$。

**变分分布族与 ELBO。** 取参数化分布族 $\mathcal Q=\{q_\phi(z)\}$，通常 $q_\phi$ 可归一化、可抽样且对数密度可算。定义

$$
\mathcal L(\phi)=\mathbb E_{q_\phi(z)}\left[\log\frac{p(x,z)}{q_\phi(z)}\right]
=\mathbb E_{q_\phi}[\log p(x,z)]-\mathbb E_{q_\phi}[\log q_\phi(z)].
$$

称 $\mathcal L(\phi)$ 为 **ELBO（evidence lower bound）**。对任意 $q$ 有 $\mathcal L(q)\le\log p(x)$，且

$$
\log p(x)-\mathcal L(\phi)=\mathrm{KL}\bigl(q_\phi(z)\,\|\,p(z\mid x)\bigr)\ge0.
$$

当且仅当 $q_\phi(z)=p(z\mid x)$ 几乎处处（在 $p(x,z)>0$ 的支撑上）时等号成立。

**平均场族与 CAVI。** 平均场假设 $q(z)=\prod_{j=1}^J q_j(z_j)$（对隐变量坐标，或对变量块做分组）。**坐标上升变分推断（CAVI）** 依次对每个 $q_j$ 最大化 ELBO、固定其余因子，直到 ELBO 收敛。若模型属于条件共轭指数族，$q_j^*$ 有闭式并常属于指数族。

**重参数化。** 若存在可微映射 $z=g_\phi(\varepsilon)$ 与与 $\phi$ 无关的基准分布 $p(\varepsilon)$，使得 $z\sim q_\phi$ 当且仅当 $\varepsilon\sim p(\varepsilon)$，则称 $q_\phi$ 可重参数化；对高斯 $z=\mu+\sigma\odot\varepsilon$、$\varepsilon\sim N(0,I)$ 是典型例子。重参数化梯度为

$$
\nabla_\phi \mathbb E_{q_\phi(z)}[f(z)]
=\mathbb E_{\varepsilon}\big[\nabla_\phi f(g_\phi(\varepsilon))\big]
=\mathbb E_{\varepsilon}\big[(\nabla_z f)(g_\phi(\varepsilon))^\top \nabla_\phi g_\phi(\varepsilon)\big].
$$

**得分函数梯度。** 不要求重参数化时，利用 $\nabla_\phi q_\phi=q_\phi\nabla_\phi\log q_\phi$，有

$$
\nabla_\phi \mathbb E_{q_\phi(z)}[f(z)]
=\int f(z)\nabla_\phi q_\phi(z)dz
=\mathbb E_{q_\phi}\big[f(z)\nabla_\phi\log q_\phi(z)\big],
$$

称为得分函数估计（score-function estimator）或 REINFORCE 型估计。对任意常数/基准 $b$（可依赖 $\phi$，但不对 $z$ 求导），

$$
\mathbb E_{q_\phi}\big[(f(z)-b)\nabla_\phi\log q_\phi(z)\big]
=\mathbb E_{q_\phi}[f(z)\nabla_\phi\log q_\phi(z)],
$$

因为 $\mathbb E_{q_\phi}[\nabla_\phi\log q_\phi]=\nabla_\phi\int q_\phi=0$。基准不改变期望，但常显著降低方差。

**黑盒变分与摊销推断。** **BBVI** 只用 $q_\phi$ 的采样与 $\nabla_\phi\log q_\phi$（以及 $\log p(x,z)$ 的求值）就能估计梯度，不要求模型条件分布共轭，也不要求 $z$ 可重参数化；因此模型可以是任意有向图、模拟器或深度网络。**摊销变分推断** 学习一个共享的推断网络 $q_\phi(z\mid x)$，对所有 $x$ 一次前向给出近似后验参数，牺牲一些精度换取重复推断时的摊销成本（VAE 是其代表应用，但 VAE 架构与生成目标见 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)）。

**$K$ 重重要性加权下界（IWAE）。** 从 $q_\phi(z)$ 抽 $z_1,\dots,z_K$，令重要性权重 $w_k=p(x,z_k)/q_\phi(z_k)$，则

$$
\mathcal L_K(\phi)=\mathbb E_{q_\phi(z_1)\cdots q_\phi(z_K)}
\left[\log\left(\frac1K\sum_{k=1}^K\frac{p(x,z_k)}{q_\phi(z_k)}\right)\right]
$$

也是 $\log p(x)$ 的下界，且 $\mathcal L_K\ge\mathcal L_1$；$K\to\infty$ 时趋于 $\log p(x)$（在权重可积条件下）。它用更多采样换更紧的界，但梯度方差与计算成本也增加。

**归一化流。** 若 $z_0\sim q_0$，经过依次可逆可微变换 $z_k=T_{\phi_k}(z_{k-1})$，$k=1,\dots,K$，则 $z_K$ 的密度为

$$
\log q_\phi(z_K)=\log q_0(z_0)-\sum_{k=1}^K\log\left|\det\frac{\partial T_{\phi_k}(z_{k-1})}{\partial z_{k-1}}\right|.
$$

通过堆叠变换，$q_\phi$ 可以逼近任意复杂后验；代价是保证可逆性并高效计算 Jacobian 行列式（见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)）。

**假设与边界。** 对任意 $q\ge0$ 且 $\int q=1$，若 $\int q\log q$ 有限，KL 非负性保证 ELBO 下界成立；但“优化 ELBO 得到的好后验”还依赖：$q_\phi$ 的支撑覆盖后验、优化到足够好的局部最优、Monte Carlo 梯度无偏且方差可控、模型本身没有严重错配。若使用反常先验或不可归一化联合，ELBO 中的先验项可能无定义；若后验是多峰而 $q$ 是单峰，KL 最小化只保证在所选 KL 方向下最接近某个峰，不保证覆盖全部后验质量。

## 推导：ELBO 的两种推导与梯度估计

### 1. ELBO 的 Jensen 推导与 KL 分解

**Jensen 推导。** 对任意 $z$ 在 $q$ 支撑内，$q(z)>0$；若 $p(x,z)>0$ 的支撑包含于 $q$ 的支撑，则

$$
\log p(x)
=\log\int p(x,z)\,dz
=\log\int q(z)\frac{p(x,z)}{q(z)}\,dz.
$$

利用凹函数 $\log$ 的加权 Jensen 不等式（权重为 $q(z)$，且 $\int q=1$）：

$$
\log\int q(z)\frac{p(x,z)}{q(z)}\,dz
\ge \int q(z)\log\frac{p(x,z)}{q(z)}\,dz
=\mathcal L(q).
$$

等号成立当且仅当被取对数的比值 $\frac{p(x,z)}{q(z)}$ 在 $q$ 的支撑上为常数，即 $q(z)\propto p(x,z)$，归一化后就是真实后验 $p(z\mid x)$；这与 KL 等于零的条件一致。

**KL 分解推导。** 从联合与边缘开始：

$$
\begin{aligned}
\log p(x)-\mathcal L(q)
&=\log p(x)-\int q(z)\log\frac{p(x,z)}{q(z)}dz\\
&=\int q(z)\log p(x)\,dz-\int q(z)\log\frac{p(x,z)}{q(z)}dz\\
&=\int q(z)\log\frac{p(x)p(z\mid x)}{p(x,z)}\,dz\\
&=\int q(z)\log\frac{q(z)}{p(z\mid x)}\,dz
=\mathrm{KL}\bigl(q(z)\|p(z\mid x)\bigr)\ge0.
\end{aligned}
$$

这里用了 $p(x,z)=p(x)p(z\mid x)$ 与 $\int q=1$。由 KL 非负性得 $\mathcal L(q)\le\log p(x)$；最大 ELBO 的解为 $q^*(z)=p(z\mid x)$，最大值 $\log p(x)$。这个推导也给出一个实践警示：ELBO 是可计算的下界，但其数值与真实对数证据之间的差距 $\mathrm{KL}$ 通常不可直接计算；**比较不同模型或不同变分族上的 ELBO 并不等价于比较证据**，除非非常小心参数化与变分族。

### 2. 平均场坐标上升（CAVI）推导

设 $q(z)=\prod_j q_j(z_j)$，固定所有 $q_{-j}$。将 ELBO 中与 $q_j$ 有关的部分写出来：

$$
\begin{aligned}
\mathcal L(q)
&=\int q_j(z_j)\left[\mathbb E_{q_{-j}}\log p(x,z)\right]dz_j
-\int q_j(z_j)\log q_j(z_j)\,dz_j + \text{const}\\
&=\int q_j(z_j)\log\frac{\exp\left(\mathbb E_{q_{-j}}\log p(x,z)\right)}{q_j(z_j)}\,dz_j+\text{const}\\
&=-\mathrm{KL}\Bigl(q_j(z_j)\,\Big\|\,\frac{\exp(\mathbb E_{q_{-j}}\log p(x,z))}{Z_j}\Bigr)+\text{const}',
\end{aligned}
$$

其中 $Z_j=\int \exp(\mathbb E_{q_{-j}}\log p(x,z))dz_j$ 是以 $z_j$ 为变量的归一化常数。对 $q_j$ 最大化等价于最小化这个 KL，因此最优坐标为

$$
\boxed{
\log q_j^*(z_j)=\mathbb E_{q_{-j}(z_{-j})}\big[\log p(x,z)\big]+\text{const}
=\mathbb E_{q_{-j}}\big[\log p(z_j\mid z_{-j})+\log p(x\mid z)\big]+\text{const}.
}
$$

后一个等式在 $p(x,z)=\prod_l p(z_l\mid z_{\mathrm{pa}(l)})p(x\mid z)$ 的有向图分解下成立；实际操作中只保留依赖 $z_j$ 的项，然后把对数归一化（通常识别出指数族形式，读出自然参数与期望充分统计量）。如果 $q_j$ 被限制在某个参数族（例如高斯），则要把上式投影到该族：对高斯，均值与协方差由期望充分统计量决定；若模型共轭，精确最优就是同一族。由于每一步都极大化 ELBO（或至少不降低），CAVI 单调收敛到 ELBO 的一个驻点；但 ELBO 在平均场约束下非凸，驻点可能是局部最优，依赖初始化。若某个坐标没有闭式，可嵌入梯度步骤、归一化流或 MH 更新（结构化变分/混合 VI）。

**小例子预览。** 对隐变量 $z_1,z_2$ 的高斯链模型，条件对数联合是二次型，CAVI 最优坐标保持高斯；更新公式就是条件期望下的精度相加与均值加权。下一节手算示例给出完整数值。

### 3. 重参数化梯度与得分函数梯度

**重参数化梯度。** 设 $z=g_\phi(\varepsilon)$，$\varepsilon\sim p(\varepsilon)$ 与 $\phi$ 无关，$f$ 与 $g_\phi$ 对相应变量可微，且允许交换期望与梯度（例如局部 Lipschitz 与可积梯度条件），则

$$
\nabla_\phi \mathbb E_{q_\phi(z)}[f(z)]
=\nabla_\phi\int f(g_\phi(\varepsilon))p(\varepsilon)d\varepsilon
=\mathbb E_{\varepsilon}\big[\nabla_z f(g_\phi(\varepsilon))^\top\nabla_\phi g_\phi(\varepsilon)\big].
$$

关键优点是梯度直接从被积函数对 $z$ 的导数传播到变换参数，只需要 $f(g_\phi(\varepsilon))$ 对 $\phi$ 可微（通常要求 $f$ 在 $z$ 上可微或至少沿路径可微）；与得分函数相比，它通常不乘上 $f$ 本身，方差更低。以高斯 $q_\phi(z)=N(\mu,\sigma^2)$、$z=\mu+\sigma\varepsilon$ 为例：

$$
\frac{\partial z}{\partial\mu}=1,\qquad
\frac{\partial z}{\partial\sigma}=\varepsilon,
$$

故对任意 $f$，

$$
\nabla_\mu\mathbb E_q[f(z)]=\mathbb E_\varepsilon[f'(\mu+\sigma\varepsilon)],\qquad
\nabla_\sigma\mathbb E_q[f(z)]=\mathbb E_\varepsilon[\varepsilon f'(\mu+\sigma\varepsilon)].
$$

对 ELBO，取 $f(z)=\log p(x,z)-\log q_\phi(z)$ 需要注意：$q_\phi$ 本身依赖 $\phi$，直接重参数化会得到正确的路径梯度，但对熵项可做解析简化。对平均场高斯 $q_\phi(z)=N(\mu,\sigma^2)$ 且先验 $p(z)=N(0,1)$，KL 项有闭式

$$
\mathrm{KL}(q\|p)=\frac12\left(\mu^2+\sigma^2-\log\sigma^2-1\right),
$$

因此 ELBO 的梯度可写成

$$
\begin{aligned}
\nabla_\mu\mathcal L
&=\mathbb E_{\varepsilon}\big[\nabla_z\log p(x\mid z)\big]-\mu,\\
\nabla_\sigma\mathcal L
&=\mathbb E_{\varepsilon}\big[\varepsilon\,\nabla_z\log p(x\mid z)\big]-\left(\sigma-\frac1\sigma\right).
\end{aligned}
$$

这一形式清楚显示了“数据项把均值拉向似然高处、先验 KL 把均值与方差拉向先验”的平衡；对深度模型，数据项用 Monte Carlo 估计，KL 项解析计算。**局部重参数化技巧（local reparameterization）** 进一步对全连接层的激活噪声按匹次采样而不是对每个权重独立采样，降低梯度方差并减少随机数生成成本。

**得分函数梯度与基准。** 不要求 $z$ 可重表示（例如离散类别、某些截断分布或黑盒采样器）时，用

$$
\nabla_\phi\mathbb E_{q_\phi}[f(z)]
=\mathbb E_{q_\phi}\big[f(z)\nabla_\phi\log q_\phi(z)\big].
$$

对高斯，$\nabla_\mu\log q=(z-\mu)/\sigma^2$，$\nabla_\sigma\log q=-1/\sigma+(z-\mu)^2/\sigma^3$；因此得分估计把 $f$ 乘以一个零均值得分项。因为 $\mathbb E[\nabla_\phi\log q]=0$，减去基准 $b$ 得到无偏估计

$$
\hat g_b=(f(z)-b)\nabla_\phi\log q_\phi(z),
$$

的方差为 $\operatorname{Var}((f-b)\nabla\log q)$，选择接近 $f$ 的均值（例如滑动平均或一次额外样本估计）可减少方差，但不会改变期望。还可以做 Rao–Blackwellization：对可解析积分的部分先积分，降低方差。**重参数化与得分函数的关键差别**：前者把随机性转移到与参数无关的噪声源，梯度估计通常方差小且对连续可微的 $f$ 有效；后者适用面广但会随 $f$ 的尺度放大方差，尤其在奖励/函数值大或维度高时不可忽视。对离散变量，重参数化不可直接用，可用 Gumbel–Softmax 等连续松弛（有偏）或得分函数/REINFORCE（无偏但高方差）。

### 4. 黑盒变分、随机小批量与归一化流

**小批量 ELBO。** 设数据 $x=(x_1,\dots,x_N)$ 在给定 $z$ 下条件独立，取大小为 $B$ 的均匀小批量 $S$。无偏估计为

$$
\widehat{\mathcal L}_S(\phi)
=\frac{N}{B}\sum_{i\in S}\mathbb E_{q_\phi(z)}\big[\log p(x_i\mid z)\big]
-\mathrm{KL}\bigl(q_\phi(z)\|p(z)\bigr).
$$

因为每个 $x_i$ 的对数似然项独立，所以对 $S$ 求平均后乘 $N/B$ 得到对全数据 ELBO 的无偏估计。随后用随机梯度上升更新 $\phi$。对全局隐变量 $z$，每个小批量都需从 $q_\phi$ 抽取 $z$（或用摊销 $q_\phi(z\mid x_i)$ 对每个样本抽样）；对大量局部隐变量如 VAE，每个样本的 $x_i$ 有自己的 $z_i$，小批量估计的方差通常可控。复杂度：每步计算 $B$ 个样本的编码/解码与一次重参数化梯度，成本线性于 $B$；相比全数据 MCMC，避免了链间相关与串行预热，但引入了优化偏差与 ELBO 间隙。

**BBVI 的一般流程。** 选择变分族 $q_\phi$（常为平均场或全协方差高斯），用得分函数梯度或重参数化（若有）估计 $\nabla_\phi\mathcal L$。BBVI 不要求模型是共轭指数族，因此可以用于复杂生成模型、概率程序与任意可微的 $\log p(x,z)$；其挑战是得分梯度方差大，需要基准、Rao–Blackwellization、控制变量、重要性采样或自适应提议。当 $q_\phi$ 选择平均场高斯且模型可重参数化时，重参数化 + 解析 KL 通常是首选；当隐变量离散或采样过程不可微时，才转向得分方法。

**归一化流扩大变分族。** 基础分布 $q_0$（如标准高斯）经可逆变换得到复杂分布。对耦合层（coupling layer）等结构，Jacobian 为三角或块三角矩阵，行列式可 $O(d)$ 计算；对一般线性变换，需要 $O(d^3)$。因此流的每一层在前向/反向传播中增加与结构成比例的开销，但在表达力上远超平均场。与扩散/连续流模型不同，归一化流的“流”指可逆密度变换，训练目标仍是变分下界或最大似然；详细生成建模见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)。流不是万能的：可逆性与 Jacobian 计算限制了架构，训练可能不稳定，且变分族再大也不自动保证优化到全局最优。

**摊销与分层近似。** 摊销变分把 $q_\phi(z\mid x)$ 参数化为神经网络，用所有数据训练一次后对新输入 $x$ 一次前向给出后验参数，适合大量重复推断；代价是 **摊销间隙（amortization gap）**：对某个特定 $x$，$q_\phi(z\mid x)$ 可能远不如单独优化的 $q$ 好，尤其当 $x$ 分布外或编码器容量不足时。分层变分（hierarchical VI）按模型的条件结构分解 $q$，例如 $q(z_1,\dots,z_L)=q(z_L)\prod_{l<L}q(z_l\mid z_{>l})$ 或反过来，保留层间依赖；层内可继续平均场。结构化变分（structured VI）用图结构或矩阵分解保留部分相关，是介于平均场与全协方差之间的折中。**后验坍塌**是深度隐变量模型的特有问题：当解码器 $p_\theta(x\mid z)$ 足够强（或训练早期），最优策略可能让 $q_\phi(z\mid x)\to p(z)$、KL 项趋于 0，模型忽略 $z$，ELBO 仍可很高；这可能是优化问题、模型容量问题或数据本身不需要隐变量。诊断包括按维度的 KL、互信息 $I_q(x;z)$、激活单元比例与重构质量；缓解方法包括 KL 退火/预热、free bits、$\beta$-VAE 式加权、更弱或受限解码器、跳连与层次结构，但需注意“坍塌”不一定总是坏事，可能反映数据中不存在需要隐变量的结构。

**与贝叶斯深度学习的衔接。** 这些变分工具是贝叶斯神经网络（权重后验近似）与深度生成模型（隐变量后验近似）的算法骨架：前者在权重空间选择 $q_\phi(W)$ 并用重参数化 ELBO 训练，后者常用摊销编码器 $q_\phi(z\mid x)$；两者都受平均场低估方差、优化局部最优与 KL 权重选择的影响。权重空间的具体方法、不确定性分解与校准问题见 [贝叶斯神经网络、不确定性分解与校准](unit:fnd.ml.bayes.bnn)。

**重要性加权与更紧界。** IWAE 用 $K$ 个样本估计 $\log\frac1K\sum_k w_k$，它是 $\log p(x)$ 的下界并随 $K$ 增大而变紧，但作为训练目标会增加计算与梯度方差（尤其对 $K$ 大）。还可以用 $\chi$-散度上界、Rényi 下界或序贯蒙特卡洛变分；选择取决于是否更重视紧致证据估计还是训练稳定性。

### 5. KL 方向、mode-seeking 与平均场低估方差

**两个 KL 方向的行为。** 对多峰目标 $p(z)$ 用单峰 $q$：

- 最小化 $\mathrm{KL}(q\|p)$：$q$ 若把质量放到 $p$ 的低密度区域会被重罚，因此会集中在某一个峰附近，可能完全忽略其他峰；方差往往被低估，称为 mode-seeking/zero-forcing。
- 最小化 $\mathrm{KL}(p\|q)$：$p$ 有质量的区域若 $q$ 很小会被重罚，因此 $q$ 会覆盖多个峰，可能把两峰之间的低密度区域也覆盖，方差被高估，称为 mean-seeking/zero-avoiding。

VI 通常优化前者，因此“近似后验”不一定覆盖所有后验质量；在需要尾部风险或多峰不确定性时，平均场/单峰 VI 可能给出危险的过度自信。

**相关高斯的精确结论。** 设目标 $p(z)=N(0,\Sigma)$，$\Sigma=\begin{pmatrix}1&\rho\\\rho&1\end{pmatrix}$，$|\rho|<1$。取平均场 $q(z)=N(0,v_1)N(0,v_2)$（由对称性最优均值 0，方差 $v_1=v_2=v$）。利用 $\Sigma^{-1}=\frac1{1-\rho^2}\begin{pmatrix}1&-\rho\\-\rho&1\end{pmatrix}$ 与 $q$ 下 $z_1\perp z_2$、$\mathbb E_q[z_1z_2]=0$：

$$
\mathbb E_q[\log p(z)]
=-\frac12\log\bigl((2\pi)^2(1-\rho^2)\bigr)-\frac12\frac{v_1+v_2}{1-\rho^2},
$$

$$
\mathbb E_q[\log q(z)]
=-\frac12\log\bigl((2\pi)^2v_1v_2\bigr)-1.
$$

因此

$$
\mathrm{KL}(q\|p)
=\frac12\log(1-\rho^2)-\frac12\log(v_1v_2)-1+\frac{v_1+v_2}{2(1-\rho^2)}.
$$

对 $v_1$ 求导并置零：

$$
-\frac{1}{2v_1}+\frac{1}{2(1-\rho^2)}=0
\quad\Longrightarrow\quad
v_1^*=1-\rho^2,
$$

同理 $v_2^*=1-\rho^2$。真实后验每个边缘的方差是 1，而最优平均场边缘方差只有 $1-\rho^2<1$：相关性越强，低估越严重。代入最优值得到最小 KL

$$
\mathrm{KL}(q^*\|p)=-\frac12\log(1-\rho^2).
$$

当 $\rho=0.9$ 时，$v^*=0.19$，KL 约 $0.830$ 奈特。这个公式精确地说明：平均场不是“近似忽略相关但边缘不变”，而是会改变边缘、压缩方差；下游若用 $q$ 的方差做区间或风险估计，会系统性过窄。

**为什么均值在对称高斯例子中对？** 因为平均场目标对均值的导数在 0 处为零，且二阶条件为正；并非所有模型都如此——非对称、多峰或存在强相关时，平均场最优均值也可能偏移，甚至跳向某个众数。关于后验坍塌，可理解为 KL 项与重构项竞争的一种极端：如果 $p(x\mid z)$ 对 $z$ 不敏感，任何 $z$ 都能解释 $x$，则最优 $q$ 退化为先验，KL 为 0；ELBO 的高低不能区分“真正学到了有用隐变量”与“解码器独自拟合了数据”。

## 算法、机制与复杂度

**CAVI 流程。**

```text
输入: 数据 x，联合分布 p(x,z)，平均场分解 q(z)=∏_{j=1}^J q_j(z_j)，容差 tol
初始化每个 q_j（例如取先验或随机初始化）
repeat:
    L_old ← ELBO(q)                       // 可选：用当前 q 估计 E_q[log p(x,z)-log q]
    for j = 1 to J:
        q_j(z_j) ∝ exp( E_{q_{-j}}[ log p(x,z) ] )   // 只保留依赖 z_j 的项并归一化
        （若有限制族，则投影/数值优化到该族的最优）
    L_new ← ELBO(q)
until |L_new - L_old| < tol 或达到最大轮数
输出: 近似后验 q*(z)、ELBO 估计；可再计算后验预测与方差
```

每轮更新时间取决于求期望 $\mathbb E_{q_{-j}}[\log p(x,z)]$ 的代价：在共轭指数族中，只需匹配期望充分统计量，通常为 $O(\text{因子数}\times\text{状态数})$；在高斯链中每坐标更新为常数或 $O(d^2)$（协方差）。若某个 $q_j$ 用流或数值优化，则每轮成本增加。空间主要是各因子的参数与模型因子表。

**随机变分（重参数化）流程。**

```text
输入: 模型 p(x,z)，变分族 q_φ（如均值场高斯或摊销编码器），学习率 η，批大小 B
初始化 φ（随机）
repeat:
    抽取小批量 S ⊂ {1,...,N}，|S|=B
    抽取噪声 ε ~ p(ε)（如 N(0,I)），z = g_φ(ε)（全局隐变量）
    ℓ_hat = (N/B) Σ_{i∈S} log p(x_i | z) - log q_φ(z) + log p(z)   // 或解析 KL
    用自动微分计算 ∇_φ ℓ_hat（重参数化；离散时用得分函数 + baseline）
    φ ← φ + η · (动量/自适应优化器更新)
until 收敛或验证指标不再改善
输出: 近似后验 q_φ(z)（或摊销 q_φ(z|x)），可抽样做预测
```

**复杂度与变分族对照。** 设隐变量维数 $d$、数据量 $N$、批大小 $B$、流层数 $K$、重要性样本数 $M$。

| 方法/变分族 | 每步主要开销 | 表达力 | 偏差来源 | 典型问题 |
| --- | --- | --- | --- | --- |
| 平均场高斯 CAVI | 每坐标期望充分统计量；$O(J)$ 或 $O(d^2)$/轮 | 低（无相关、单峰） | KL 间隙、均值场低估方差 | 强相关、多峰、后验坍塌 |
| 全协方差/结构化 VI | 协方差参数 $O(d^2)$；更新/求逆 $O(d^3)$ | 中（保留相关） | 仍受族限制；优化非凸 | 高维 $d$ 时内存与求逆昂贵 |
| 均值场高斯 + 重参数化随机 VI | 每次 $B$ 样本前向/反向 + 采样；$O(B d)$（简单模型） | 低到中 | 同上；小批量梯度方差 | 缩放方差、KL 解析错误、初始化坍塌 |
| BBVI（得分函数） | 每次 $B$ 次采样与 $\nabla\log q$ 评估；通常方差大 | 取决于 $q$ | 族限制 + 高方差梯度 | 基准选择不当、收敛慢、方差爆炸 |
| 归一化流变分 | 每层前向/反向 + Jacobian；耦合层 $O(d)$、线性层 $O(d^3)$ | 高 | 族充分但优化与 KL 间隙仍在 | 可逆性约束、训练不稳定、计算昂贵 |
| 摊销 VI / VAE 风格 | 每批编码器 $q_\phi(z\mid x)$ + 解码器；$O(B)$ 网络前向 | 依赖架构 | 摊销间隙、族限制、后验坍塌 | 编码器遗忘、OOD 下后验差、KL 权重难调 |
| IWAE / 重要性加权 | 每个样本 $K$ 次隐变量采样；$O(K)$ 倍 | 高（更紧界） | 仍是下界；梯度方差随 $K$ 变化 | 计算成本高、梯度偏置/方差控制难 |

| 比较维度 | VI | MCMC（见 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc)） |
| --- | --- | --- |
| 目标 | 优化 KL/ELBO，找近似分布 | 构造以精确后验为平稳分布的链 |
| 误差性质 | 固定族下有偏；优化不充分也有偏 | 遍历条件下渐近无偏，有限样本有偏差与相关误差 |
| 成本 | 每轮小批量即可；可摊销 | 每次迭代评估似然；多链预热；样本相关 |
| 可扩展性 | 高，适合大数据与深度模型 | 大模型/大样本昂贵；需并行或子采样修正 |
| 多峰 | 单峰平均场容易漏峰 | 也可能困在众数，但多链/温度可探索 |
| 诊断 | ELBO、后验预测检查、留出似然；缺少 KL 间隙直接值 | R-hat、ESS、散度、能量、SBC |
| 方差估计 | 常低估（mode-seeking） | 样本足够时较可靠 |

## 手算示例

### 例 1：高斯链的 CAVI 迭代与精确后验对照

设隐变量 $z_1,z_2$ 的模型为

$$
z_1\sim N(0,1),\qquad z_2\mid z_1\sim N(z_1,1),\qquad
x_i\mid z_2\sim N(z_2,1),\quad i=1,\dots,n=4,
$$

观测均值 $\bar x=2$。联合对数（忽略与 $z$ 无关的常数）为

$$
\log p(x,z)=-\frac12\left[z_1^2+(z_2-z_1)^2+\sum_{i=1}^4(x_i-z_2)^2\right]+\text{const}.
$$

因为 $\sum_i(x_i-z_2)^2=4(\bar x-z_2)^2+\sum_i(x_i-\bar x)^2=4(2-z_2)^2+\text{const}$，二次型矩阵为

$$
A=\begin{pmatrix}2&-1\\-1&1+4\end{pmatrix}
=\begin{pmatrix}2&-1\\-1&5\end{pmatrix},
\qquad b=\begin{pmatrix}0\\4\bar x\end{pmatrix}=\begin{pmatrix}0\\8\end{pmatrix},
$$

即 $\log p(x,z)=-\frac12 z^\top A z+b^\top z+\text{const}$。这是高斯联合，精确后验为 $N(A^{-1}b,A^{-1})$。计算得

$$
\det A=10-1=9,\qquad
A^{-1}=\frac19\begin{pmatrix}5&1\\1&2\end{pmatrix},
$$

所以精确后验均值为 $(8/9,16/9)\approx(0.8889,1.7778)$，协方差为 $\begin{pmatrix}5/9&1/9\\1/9&2/9\end{pmatrix}$，对角方差 $(0.5556,0.2222)$。

现在用平均场 $q(z)=q_1(z_1)q_2(z_2)$，初始均值 $(m_1,m_2)=(0,0)$。CAVI 最优坐标（也可以直接对二次型配方得到）：

- 固定 $q_2=N(m_2,v_2)$，关于 $z_1$ 的对数坐标为

$$
\log q_1(z_1)\propto -\frac12\left[z_1^2+\mathbb E_{q_2}[(z_2-z_1)^2]\right]
=-\frac12(2z_1^2-2m_2z_1)+\text{const},
$$

故 $q_1=N(m_2/2,1/2)$，即 $v_1=0.5$、$m_1=m_2/2$。

- 固定 $q_1$，关于 $z_2$ 的对数坐标为

$$
\log q_2(z_2)\propto -\frac12\left\{\mathbb E_{q_1}[(z_2-z_1)^2]+4(z_2-2)^2\right\}
=-\frac12\left[(1+4)z_2^2-2(m_1+8)z_2\right]+\text{const},
$$

故 $q_2=N\bigl((m_1+8)/5,\,1/5\bigr)$，即 $v_2=0.2$、$m_2=(m_1+8)/5$。

从 $(m_1,m_2)=(0,0)$ 开始迭代：

| 迭代 | $m_1$ | $m_2$ |
| ---: | ---: | ---: |
| 1 | 0.0000 | 1.6000 |
| 2 | 0.8000 | 1.7600 |
| 3 | 0.8800 | 1.7760 |
| 4 | 0.8880 | 1.7776 |
| 5 | 0.8888 | 1.7778 |

固定点满足 $m_1=m_2/2$、$m_2=(m_1+8)/5$，解得 $(m_1,m_2)=(8/9,16/9)$，与精确后验均值一致。但平均场方差为 $(0.5,0.2)$，分别小于精确边缘方差 $(0.5556,0.2222)$；且 $q$ 的隐变量相关系数为 0，而精确后验的相关系数为 $(1/9)/\sqrt{(5/9)(2/9)}\approx0.316$。这个例子既验证了 CAVI 更新推导，也展示了“均值可以准确但方差与相关被压缩”的典型现象。

### 例 2：强相关高斯的 mean-field 后果

对二维标准高斯目标、相关系数 $\rho$，前面已推得最优平均场方差 $v^*=1-\rho^2$、最小 KL $-\frac12\log(1-\rho^2)$。数值列出：

| $\rho$ | 真实边缘方差 | 平均场 $v^*$ | 最小 KL（奈特） |
| ---: | ---: | ---: | ---: |
| 0.0 | 1.00 | 1.00 | 0.000 |
| 0.5 | 1.00 | 0.75 | 0.144 |
| 0.9 | 1.00 | 0.19 | 0.830 |

当 $\rho=0.9$ 时，平均场认为每个边缘的标准差只有 $\sqrt{0.19}\approx0.436$，而真实标准差是 1；若用 $q$ 计算 95% 区间，会严重窄于真实覆盖。这说明“变分后验可计算”不等于“其方差可用于风险决策”。

### 例 3：重参数化与得分函数梯度方差

取 $q_\phi(z)=N(\mu,1)$（$\sigma=1$ 固定），目标泛函 $F(\mu)=\mathbb E_q[f(z)]$，$f(z)=z^2$。真实梯度为 $F'(\mu)=2\mu$；在 $\mu=0$ 时梯度为 0。

- **重参数化**：$z=\mu+\varepsilon$，$\varepsilon\sim N(0,1)$，$\nabla_\mu f(z)=2z$，故估计器 $\hat g_{\text{reparam}}=2(\mu+\varepsilon)$。在 $\mu=0$ 时 $\hat g=2\varepsilon$，均值 0、方差 4。
- **得分函数**：$\nabla_\mu\log q_\phi(z)=z-\mu$，故 $\hat g_{\text{score}}=f(z)(z-\mu)=z^2(z-\mu)$。在 $\mu=0$ 时 $\hat g=z^3$（因为 $z^2\cdot z$），均值 0，方差 $\mathbb E[z^6]=15$。

两者在均值上都无偏，但方差分别为 4 与 15：得分函数梯度在 $f$ 取值大或重尾时可能非常嘈杂；重参数化利用了 $f$ 的局部导数信息，通常更稳定。若 $f$ 不可微或 $q$ 不可重参数化（例如离散分布），则需要得分函数、基准、Gumbel 松弛或特殊的 Monte Carlo 梯度估计。

### 例 4：后验坍塌的简化诊断

设 VAE 式模型 $x\mid z$ 的似然几乎不依赖 $z$，即对所有 $z$ 有 $p_\theta(x\mid z)\approx p_\theta(x)$。则 ELBO 为

$$
\mathcal L(q)=\mathbb E_q[\log p(x\mid z)]-\mathrm{KL}(q(z|x)\|p(z))
\approx \log p(x)-\mathrm{KL}(q(z|x)\|p(z)).
$$

最大化时选 $q(z|x)=p(z)$（先验），KL 项为 0，ELBO 达到近似 $\log p(x)$；隐变量 $z$ 被完全忽略。这并不一定表示优化失败：如果数据确实不需要隐变量，这是合理的后验退化为先验；但若模型本应利用 $z$（如需要分离风格/内容），则需要检查 KL 项的逐维度贡献、互信息、激活单元比例，并考虑 KL 预热/自由比特/弱化解码器或改变模型结构。仅看总 ELBO 数值无法区分“有效隐变量”与“坍塌后纯解码器拟合”。

## 比较与权衡

**如何选择变分族与梯度估计。** 若模型共轭、维度低且需要精确坐标解，CAVI 的平均场或结构化分块最快；若模型是深度网络且隐变量连续、可用重参数化，使用摊销高斯或归一化流 + 小批量随机 VI；若隐变量离散或模型不可微，使用得分函数/BBVI + 基准或 Gumbel 松弛；若需要更紧证据下界与小模型精确比较，可用 IWAE 或增加重要性样本；若关心尾部/多峰不确定性，平均场和高斯 VI 往往不够，需要多峰变分族、混合分布、归一化流或回到 MCMC。实践中应同时追踪 ELBO（训练集与验证集）、KL 间隙代理、逐维度 KL、后验预测检查、下游任务校准与计算成本。

**KL 方向选择。**

| 目标 | 优化目标 | 多峰时行为 | 典型用途 | 风险 |
| --- | --- | --- | --- | --- |
| 变分推断常用 | $\mathrm{KL}(q\Vert p)$ | mode-seeking，集中一个峰；低估方差 | 需要可计算、可抽样近似后验 | 漏峰、过度自信、区间过窄 |
| 期望传播/反向 KL 视角 | $\mathrm{KL}(p\Vert q)$ | mean-seeking，覆盖多个峰；可能过宽 | 需要覆盖后验支持、密度估计 | 在低密度区域放质量、预测不精确 |
| 重要性加权界 | 多点 $q$ 加权 | $K$ 大可发现高权重样本，但仍依赖 $q$ | 紧致证据估计、小模型 | 计算与方差随 $K$ 增大；$q$ 尾部不足时权重爆炸 |

**ELBO 变体对比。**

| 目标/界 | 与 $\log p(x)$ 的关系 | 计算代价 | 主要用途与注意 |
| --- | --- | --- | --- |
| ELBO $\mathcal L_1$ | 下界，间隙 $\mathrm{KL}(q\Vert p(z\mid x))$ | 1 次 $z$ 采样/解析 KL | 标准 VI；训练稳定，间隙未知 |
| IWAE $\mathcal L_K$ | 更紧下界，$\mathcal L_1\le\mathcal L_K\le\log p(x)$ | $K$ 次隐变量采样与权重 | 小模型证据/生成建模；梯度方差与成本上升 |
| 引入流的基础 ELBO | 下界，但 $q$ 表达力更强 | 每层 Jacobian 代价 | 复杂后验近似；可逆性与训练稳定性挑战 |
| 摊销 $q_\phi(z\mid x)$ ELBO | 对每个 $x$ 的下界，但可能远离单独最优 | 一次编码器前向 + 采样 | 大规模重复推断；摊销间隙与 OOD 退化 |

## 误区、反例与边界

1. **“ELBO 最大就等于得到了精确后验。”** 反例：强相关高斯用平均场时，唯一最优的 $q^*$ 仍然有 $v^*=1-\rho^2$ 与 KL 间隙 $-\frac12\log(1-\rho^2)>0$；即使优化到全局最优，$q^*\ne p$。ELBO 的提升只表示在当前变分族内更好；不同模型/不同族比较 ELBO 更需谨慎（间隙不同、参数化不同，不能把 ELBO 当证据）。
2. **“平均场只忽略相关性，边缘方差仍准确。”** 例 2 给出精确反例：相关高斯真实边缘方差为 1，平均场最优为 $1-\rho^2$；$\rho=0.9$ 时缩到 0.19。忽略相关会让预测区间过窄、风险估计过度乐观；需要全协方差/结构 VI、流或 MCMC 才能恢复。
3. **“VI 就是带分布输出的 MAP。”** MAP 是后验密度的众数点估计，目标是 $\arg\max_z p(z\mid x)$；VI 是寻找一个归一化分布，ELBO 中含熵/体积项。把它们混同会忽略 VI 的方差行为与 mode-seeking 特性；对连续空间，delta 分布的平均场极限并不良定义（熵发散），不能简单视为 MAP。
4. **“重参数化对所有分布都适用。”** 离散类别分布不能直接用路径导数（$z$ 的取值不随 $\phi$ 连续变化）；需要得分函数、Gumbel–Softmax 松弛（引入偏差）或具体离散梯度技巧。截断分布、多峰混合、某些不可逆变换也存在重参数化困难；即便可重参数化，若 $f$ 对 $\phi$ 不连续/不可微，路径梯度也不可用。
5. **“得分函数梯度也一样好用。”** 例 3 显示 $f(z)=z^2$ 时方差 15 对 4；在高维、$f$ 取大值或重尾时差异可爆炸，需要 baseline、Rao–Blackwellization、控制变量、方差缩减与更多样本。得分函数适合离散/黑盒场景，但不应忽略其方差诊断。
6. **“ELBO 高说明模型证据高/模型更好。”** ELBO 只是 $\log p(x)$ 的下界；模型 A 的 ELBO 可能比模型 B 高，但 B 的真实证据更高或泛化更好，因为两族的 KL 间隙不同。比较模型应使用留出预测似然、WAIC/LOO、独立估计的证据（如 IWAE/桥采样）或下游任务；不要在变分族与模型先验未对齐时直接比较 ELBO。
7. **“后验坍塌总是不好的，调大 KL 权重就能解决。”** 坍塌可能是模型确实不需要隐变量（数据低维、解码器过强），也可能是优化先验与后验不匹配；盲目增大 $\beta$ 会牺牲重构质量、产生非真实解耦。应结合逐维度 KL、互信息、重构、下游任务与可视化诊断；$\beta$-VAE/free bits 只是调节手段，不是保证。
8. **“VI 优化是凸的，所以全局最优可期。”** ELBO 作为 $q$ 的泛函在全体归一化分布上是凹的（在适当意义下），但平均场约束集合非凸，参数化 $\phi$ 的目标也非凸；CAVI 单调收敛到局部驻点，初始化不同可能得到不同解（尤其多峰/离散模型）。随机 VI 的优化还可能受梯度方差、学习率与小批量噪声影响；需要用多次初始化/多种子与验证指标评估稳定性。
9. **“流的变分族足够大，就能保证可靠不确定性。”** 流增加表达力，但可逆性约束、Jacobian 成本、训练不稳定与优化不充分仍可能使结果偏离；大族也可能过拟合或难以训练，KL 方向的 mode-seeking 仍存在。真正可靠的不确定性需要后验预测检查、校准与（若可行）MCMC 对照。
10. **“ELBO 训练时观测到的数值下降/上升必然反映后验质量。”** 小批量 ELBO 是带噪的无偏估计，学习率、KL 解析项缩放（如 $\beta$）、梯度方差与验证集选择都会影响曲线；应该看验证集的 ELBO/似然、逐维度诊断与下游表现，而不只是训练 ELBO 的平滑度。

## 前沿与开放问题

- **更紧的界与更可靠的近似后验。** 重要性加权（IWAE）、$\chi$/Rényi 变形、序贯 Monte Carlo 变分与双向界试图缩小 ELBO 间隙；但它们会增加计算或梯度方差，且在高维/多峰模型中何时真正优于平均场仍依赖模型与数据。2026 年预印本综述比较深度不确定性量化方法与度量，把变分/拉普拉斯/集成/采样放在同一框架下评估（[Gillis–Trappenberg，2026](source:uncertainty-uq-2026)，预印本），强调 ELBO 高或近似族复杂并不自动带来校准与 OOD 可靠性。
- **大规模摊销推断与生成模型。** VAE、扩散与流模型的训练都依赖变分/变分式目标；把摊销 VI 扩展到基础模型规模后，摊销间隙、后验坍塌、KL 权重与 OOD 后验退化仍是核心问题。大语言模型与推荐系统中的隐变量建模需要在不牺牲训练稳定性的情况下保持可解释的不确定性，这与 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo) 和 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows) 相互交叉。
- **输出语义层面的不确定性。** 2024 年 *Nature* 的语义熵工作不是变分权重后验，而是在 LLM 多次生成的语义等价类上估计熵来检测幻觉（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)，同行评议）；它提示我们，当参数后验无法计算时，“在输出空间采样并定义语义等价”可能更直接，但语义分类器误差、采样覆盖与校准保证仍是开放问题；与 VI 的权重后验不同，不能混为一谈。
- **VI 在结构学习与离散模型中的扩展。** 离散隐变量、组合结构、因果图与稀疏先验下的 VI 需要连续松弛或得分函数，偏差与不可识别性问题突出；如何在高维离散空间保持梯度方差可控、得到校准的后验边缘概率，是当前理论与应用共同关注的方向。与 MCMC 的混合（Gibbs 中嵌入 VI、VI 初始化的 MCMC）也值得研究。

## 自测与面试追问

1. **推导题**：分别用 Jensen 不等式和 KL 分解推导 ELBO，并说明等号何时成立。  
   *要点*：写出 $\log p(x)=\log\int q\frac{p(x,z)}{q(z)}dz$ 后用 Jensen；KL 分解 $\log p(x)-\mathcal L(q)=\mathrm{KL}(q\|p(z\mid x))\ge0$。等号当且仅当 $q(z)=p(z\mid x)$ 几乎处处。
2. **推导/计算题**：对相关二维高斯 $N(0,\Sigma)$（方差 1、相关 $\rho$）做平均场近似，求最优边缘方差与最小 KL。$\rho=0.9$ 时意味着什么？  
   *要点*：列出 KL 表达式并求导得 $v_1^*=v_2^*=1-\rho^2$；$\rho=0.9$ 时 $v^*=0.19$、KL $=0.830$ 奈特；真实边缘方差为 1，平均场低估方差且忽略相关，预测区间过窄。
3. **机制题**：重参数化梯度与得分函数梯度有何区别？为什么离散隐变量不能直接用重参数化？  
   *要点*：重参数化把随机性转为固定噪声 $z=g_\phi(\varepsilon)$，梯度经 $\nabla_z f\cdot\nabla_\phi g$ 传播，通常方差低；得分函数用 $\nabla_\phi\log q_\phi$ 乘 $f$（可减 baseline），适用面广但方差高；离散类别变量取值不随参数连续可微变化，重参数化不可直接使用，需 Gumbel 松弛或得分函数。
4. **诊断题**：训练 VAE 时 ELBO 很高，但隐变量逐维度 KL 都接近 0、重构误差也很低。这说明什么？如何验证是否出现后验坍塌？  
   *要点*：可能是解码器忽略 $z$、$q(z|x)\approx p(z)$；检查重构对 $z$ 扰动的敏感性、互信息/激活单元、不同解码器容量、下游任务与样本多样性；用 KL 预热、free bits、弱化解码器或改变潜码结构观察是否恢复；若数据确实无需隐变量则坍塌是合理的，不一定是优化失败。
5. **设计题**：一个团队要用 VI 对 10 万维参数模型做快速部署决策，同时需要可信的风险区间。你会如何选择变分族、梯度估计与验证方案？有哪些必须报告的局限？  
   *要点*：可用小批量重参数化 VI + 平均场/低秩协方差或摊销编码器，离散部分用得分函数/松弛；报告 ELBO、逐维 KL、留出预测似然、后验预测检查与校准；认识到 mean-field 低估方差、mode-seeking 漏峰、摊销间隙与 KL 间隙不可见，必要时用 MCMC/Laplace 子采样对照或局部校准；大模型上计算预算限制也要说明，不能把 ELBO 当证据或置信保证。

## 参考资料与覆盖检查

- David M. Blei, Alp Kucukelbir, Jon D. McAuliffe, *Variational Inference: A Review for Statisticians*（JASA，2017）：ELBO、平均场/CAVI、BBVI、结构化 VI 与模型比较（[blei-2017-vi](source:blei-2017-vi)）。
- Diederik P. Kingma, Max Welling, *Auto-Encoding Variational Bayes*（ICLR，2014）：重参数化技巧、摊销变分与 VAE 的 ELBO（[kingma-2014-vae](source:kingma-2014-vae)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: Advanced Topics*（2023）：变分推断、流、IWAE 与深度生成模型（[murphy-pml2](source:murphy-pml2)）。
- Christopher M. Bishop, *Pattern Recognition and Machine Learning*（2006）：变分推断、平均场与指数族坐标更新（[bishop-prml](source:bishop-prml)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026，预印本）：不确定性方法与度量比较（[uncertainty-uq-2026](source:uncertainty-uq-2026)）。
- Sebastian Farquhar et al., *Detecting hallucinations in large language models using semantic entropy*（*Nature*，2024，同行评议）：输出语义不确定性（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① ELBO 的 Jensen 与 KL 两种推导——见“推导 1”；② 平均场分解与坐标上升 VI——见“推导 2”、CAVI 伪代码与例 1；③ 重参数化梯度与得分函数估计——见“推导 3”与例 3；④ 黑盒变分、归一化流与分层近似——见“推导 4”、复杂度表与相关对比；⑤ 后验坍塌、mode-seeking 与贝叶斯深度学习——见“推导 4、5”、例 2、例 4 与误区 7、9。边界：VAE 的架构、解码器与生成目标见 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)；归一化流的生成建模见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)；采样路线与诊断见 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc)；后验与模型比较见 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)；后验校准指标应用见 [模型评估与统计推断](topic:fnd.ml.statistics)。本单元只讨论一般变分推断算法，不复制生成模型架构与评估协议。
