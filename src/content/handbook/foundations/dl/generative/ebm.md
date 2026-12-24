---
uid: fnd.dl.generative.ebm
kind: unit
title: 能量模型、Hopfield 网络与生成建模统一视角
description: 从 Boltzmann 分布推导能量模型最大似然梯度与配分函数困难，分析对比散度、RBM 与 Hopfield/现代 Hopfield 的能量下降和注意力等价，并用多组手算例子连接 score 与扩散模型。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要能量模型

生成建模不一定非要从“归一化的显式密度”出发。**能量模型（energy-based model, EBM）** 只指定一个未归一化的势函数 $E_\theta(x)$：能量越低，概率越大；归一化由配分函数 $Z(\theta)$ 自动完成。这种写法在物理、统计力学与联想记忆中非常自然：系统的稳定状态对应能量极小点，概率分布服从 Boltzmann 分布；学习则通过调整能量地形，让数据落在低能区域、其他区域能量升高 [lecun-2006-ebm](source:lecun-2006-ebm)。

EBM 的吸引力在于三件事：**极大的建模灵活性**（任何可微能量函数都定义合法分布，只要配分函数有限）、**与约束/组合结构的自然接口**（能量可加、可定义可行域惩罚），以及**统一视角**（分数 $\nabla_x\log p$ 就是负的能量梯度；Hopfield 记忆是能量极小点；现代 Hopfield 的更新与 Transformer 注意力有形式对应；扩散模型可以视为多尺度能量/分数模型）。但它也带来一个贯穿全单元的核心困难：**配分函数 $Z(\theta)$ 不可解，模型采样（负相）困难**。从 MLE 的梯度推导会看到，梯度由正相（数据项）与负相（模型项）之差组成；学习既要把数据处的能量压低，也要根据模型当前分布抬高其误赋予概率的区域（更准确地说，是让正相与负相达到平衡）。若没有正确的负相采样，训练就会偏。

学完本单元，你应能

- 定义能量函数、配分函数与 Boltzmann 分布，推导最大似然梯度中的正相/负相以及 score 与负能量梯度的恒等式；
- 推导 RBM 的条件分布、对比散度更新与配分函数困难，说明 CD 为什么是有偏近似以及常见训练问题；
- 写出经典 Hopfield 能量、证明异步更新使能量不增，计算存储模式与记忆容量的量级，并给出同步更新的反例；
- 推导现代 Hopfield 能量与更新规则，说明其与注意力在何种条件下形式对应、不能夸大为什么等价；
- 比较 EBM、score matching、NCSN 与扩散/score SDE 的目标与采样，明确本单元和 [扩散模型与流匹配](topic:fnd.dl.diffusion)、[马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc) 的边界。

先修：[概率论基础](topic:fnd.math.probability) 的指数族与条件分布、[信息论与熵](topic:fnd.math.information) 的 KL 散度，以及 [梯度与链式法则](unit:fnd.math.calculus.gradient-chain) 的求导。MCMC 的通用理论（Metropolis–Hastings、Gibbs 采样、混合时间、tempering）归 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc)；本单元只使用 Langevin/Gibbs 说明能量模型训练，不重复采样算法的一般证明。连续时间扩散的 ELBO、score SDE 与采样器归 [扩散模型与流匹配](topic:fnd.dl.diffusion)。

## 先修与直觉

把概率分布想成一片“能量地形”：谷底对应高概率的样本，高山对应低概率区域。归一化常数 $Z$ 是把所有高度上的 Boltzmann 权重 $\exp(-E)$ 加总（连续时为积分）后得到的分母。两个状态的概率比只取决于能量差：

$$
\frac{p_\theta(x)}{p_\theta(x')}
=\exp\bigl(-E_\theta(x)+E_\theta(x')\bigr),
$$

因此平移能量常数不影响分布，能量也没有绝对零点；只有相对高低有意义。**学习的目标**是把数据放到低能谷底，同时把模型目前会“误放”概率质量的区域能量抬高；这两件事在梯度里分别由正相（数据期望）与负相（模型样本期望）承担。若只压数据能量、不抬高其他区域，模型可以把能量在训练点上无限降低，得到退化的尖峰或使配分函数失控，而不是学到覆盖数据的分布。

**Hopfield 记忆**是同一直觉的动力学版本：把记忆模式编码成能量函数的局部极小点，初始状态若在模式吸引域内，异步更新会沿着能量下降滑到该模式。经典 Hopfield 使用二次能量与对称权重，更新规则是逐神经元翻转；现代 Hopfield 用 softmax 型连续能量，把能量极小点条件变成注意力式的加权平均更新，因此与 Transformer 的注意力计算产生形式联系 [ramsauer-2020-hopfield](source:ramsauer-2020-hopfield)。

**直觉的边界**：能量地形可以很复杂（多峰、平坦、病态条件），而 $Z$ 的计算等价于在高维空间中对整个地形积分；从 $p_\theta$ 采样需要在能量地形上正确游走，若山脊/峡谷使 MCMC 混合缓慢，训练与评估都会失真。理论上的表达式写起来简单，不代表计算上可行。后文的推导会把“不可解”落在 $Z$ 的积分和负相采样上。

<figure class="theory-figure">
<svg viewBox="0 0 700 240" role="img" aria-labelledby="ebm-fig-title ebm-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ebm-fig-title">能量地形、Boltzmann 分布与 Hopfield 吸引子</title>
<desc id="ebm-fig-desc">上图是一条双谷能量曲线，能量低的谷底对应概率密度的高峰；归一化常数 Z 是所有状态的指数加权之和。Hopfield 网络把记忆模式放在能量极小点，异步更新沿能量下降方向移动。</desc>
<defs><marker id="ebm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<line x1="50" y1="175" x2="650" y2="175" stroke="#8aa0b3" stroke-width="1.4"/>
<line x1="50" y1="30" x2="50" y2="175" stroke="#8aa0b3" stroke-width="1.4"/>
<path d="M60 55 C 130 55, 150 160, 220 160 C 280 160, 300 80, 350 80 C 400 80, 420 160, 480 160 C 550 160, 570 70, 640 70" fill="none" stroke="#057465" stroke-width="2.4"/>
<g fill="#b07a1e" font-size="12" font-family="sans-serif" text-anchor="middle">
<text x="220" y="185">低能谷底 A</text><text x="480" y="185">低能谷底 B</text><text x="350" y="205">高能山脊（低概率）</text>
</g>
<g fill="#586779" font-size="12" font-family="sans-serif">
<text x="62" y="26">能量 E(x)</text>
<text x="62" y="195">状态 x</text>
<text x="560" y="36">p(x) ∝ exp(−E(x)) / Z</text>
</g>
<path d="M220 150 C 230 90, 260 70, 300 62" fill="none" stroke="#586779" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#ebm-arrow)"/>
<text x="235" y="54" font-size="12" fill="#586779" font-family="sans-serif">Hopfield 异步更新沿能量下降</text>
</svg>
<figcaption>

图 1：能量越低，Boltzmann 概率越大；多个局部极小点可以编码多个记忆模式。Hopfield 的异步更新让状态沿能量下降进入吸引子；生成模型的配分函数 $Z$ 则要把所有地势加权求和，通常不可解。

</figcaption>
</figure>

## 严格定义、符号与假设

**定义（能量模型与 Boltzmann 分布）。** 令状态空间 $\mathcal X$（有限离散集或 $\mathbb R^D$），能量函数 $E_\theta:\mathcal X\to\mathbb R$ 由参数 $\theta$ 可微参数化。定义配分函数

$$
Z(\theta)=\sum_{x\in\mathcal X}e^{-E_\theta(x)}
\quad(\text{discrete}),\qquad
Z(\theta)=\int_{\mathcal X}e^{-E_\theta(x)}\,\mathrm dx
\quad(\text{continuous}).
$$

若 $0<Z(\theta)<\infty$，Boltzmann 分布定义为

$$
p_\theta(x)=\frac{e^{-E_\theta(x)}}{Z(\theta)},
\qquad
\log p_\theta(x)=-E_\theta(x)-\log Z(\theta).
$$

温度 $\beta$ 可以吸收到能量定义中（$E\to\beta E$），本单元默认 $\beta=1$；若显式写出，则 $p_\theta(x)\propto e^{-\beta E_\theta(x)}$。若 $\mathcal X$ 连续且 $p_\theta$ 有密度，密度就是对 Lebesgue 测度的表达式；离散情形为概率质量函数。

**定义（最大似然目标）。** 给定数据分布 $p_{\mathrm{data}}$（或经验分布 $\hat p_{\mathrm{data}}$），负对数似然为

$$
\ell(\theta)
=-\mathbb E_{p_{\mathrm{data}}}\bigl[\log p_\theta(x)\bigr]
=\mathbb E_{p_{\mathrm{data}}}\bigl[E_\theta(x)\bigr]+\log Z(\theta).
$$

它与 KL 的关系是

$$
\mathrm{KL}(p_{\mathrm{data}}\Vert p_\theta)
=\mathbb E_{p_{\mathrm{data}}}[\log p_{\mathrm{data}}]
+\mathbb E_{p_{\mathrm{data}}}[E_\theta]
+\log Z(\theta),
$$

第一项与 $\theta$ 无关，因此最小化 KL 等价于最小化负对数似然。

**定义（score）。** 对 $x$ 的梯度称为 score：

$$
s_\theta(x)=\nabla_x\log p_\theta(x)
=-\nabla_x E_\theta(x),
$$

因为在 $x$ 方向求导时 $\log Z(\theta)$ 与 $\log$ 常数项消失。这个恒等式是 EBM 与 score matching、扩散模型的接口；注意它要求 $E_\theta$ 对 $x$ 可微，且在边界项处理上有可积条件。

**假设与成立条件。**

1. **有限配分函数**：$Z(\theta)<\infty$。离散有限状态只要能量有限即可；连续状态要求 $e^{-E_\theta}$ 可积，例如能量在无穷远处增长或至少不趋向 $-\infty$。若 $E_\theta$ 可无界下降，分布可能不存在或退化，MLE 也可能无上界。
2. **能量仅定义到常数**：$E_\theta(x)+c$ 与 $E_\theta(x)$ 给出相同分布；参数化中若存在常数平移自由度，梯度会有相应不变性（$\partial_\theta E$ 的常数项被正负相抵消）。
3. **可微性**：要对 $\theta$ 求导并交换积分/求和与求导，需要 $E_\theta$ 对 $\theta$ 可微且 $\int |\partial_\theta e^{-E_\theta}|<\infty$ 等正则条件；否则梯度公式需修正。
4. **采样近似**：MLE 的负相 $\mathbb E_{p_\theta}$ 通常无法精确计算，用 MCMC/变分近似时得到的是有偏/有噪声梯度；步数、混合与初始化决定偏差。Langevin 动力学的离散化也会引入平稳分布偏差（见算法节）。
5. **模型族与可识别性**：能量参数化可能存在不可识别冗余（如添加常数、缩放对称性）；不同能量可定义同一分布；评估似然需要知道 $Z$ 或使用相对比较/估计。

**经典 Hopfield 定义（预备）。** 设有 $N$ 个二值神经元 $s_i\in\{-1,+1\}$，对称权重 $W_{ij}=W_{ji}$、无自连接 $W_{ii}=0$，阈值 $\theta_i$。能量定义为

$$
E(s)=-\frac12\sum_{i=1}^{N}\sum_{j=1}^{N}W_{ij}s_i s_j
+\sum_{i=1}^{N}\theta_i s_i
=-\frac12 s^\top W s+\theta^\top s.
$$

阈值项与常数项约定不同的文献可能符号相反，但能量差与更新方向不变。

## 推导：配分函数、对比散度与 Hopfield 动力学

### 1. 从最大熵到 Boltzmann 分布（动机推导）

在给定平均能量约束 $\mathbb E_p[E(x)]=c$ 与归一化 $\int p=1$ 下最大化微分熵 $H(p)=-\int p\log p$。构造拉格朗日函数

$$
\mathcal J(p)=-\int p\log p\,\mathrm dx
-\lambda_0\Bigl(\int p\,\mathrm dx-1\Bigr)
-\beta\Bigl(\int pE\,\mathrm dx-c\Bigr).
$$

对 $p(x)$ 变分并令系数为零：

$$
-\log p(x)-1-\lambda_0-\beta E(x)=0
\quad\Longrightarrow\quad
p(x)=e^{-1-\lambda_0}e^{-\beta E(x)}.
$$

归一化即得 $p(x)=e^{-\beta E(x)}/Z(\beta)$。这解释了为什么“给定平均能量的最大熵分布”是指数族/Boltzmann 形式；在生成建模中我们不再固定平均能量，而是把 $E_\theta$ 参数化并从数据学习。

### 2. 最大似然梯度：正相与负相

由 $\ell(\theta)=\mathbb E_{p_{\mathrm{data}}}[E_\theta(x)]+\log Z(\theta)$，对 $\theta$ 求导。第二项：

$$
\begin{aligned}
\nabla_\theta\log Z(\theta)
&=\frac{1}{Z(\theta)}\nabla_\theta\int e^{-E_\theta(x)}\,\mathrm dx\\
&=\frac{1}{Z(\theta)}\int e^{-E_\theta(x)}
\bigl(-\nabla_\theta E_\theta(x)\bigr)\,\mathrm dx\\
&=-\mathbb E_{x\sim p_\theta}\bigl[\nabla_\theta E_\theta(x)\bigr].
\end{aligned}
$$

这里交换了积分与梯度（需正则条件），并用了 $p_\theta=e^{-E_\theta}/Z$。因此

$$
\nabla_\theta\ell(\theta)
=\mathbb E_{x\sim p_{\mathrm{data}}}\bigl[\nabla_\theta E_\theta(x)\bigr]
-\mathbb E_{x\sim p_\theta}\bigl[\nabla_\theta E_\theta(x)\bigr].
$$

等价地，$\nabla_\theta\log p_\theta(x)=-\nabla_\theta E_\theta(x)+\mathbb E_{p_\theta}[\nabla_\theta E_\theta(x')]$。**正相**（数据项）降低数据点的能量；**负相**（模型项）提高模型当前采样的能量。当 $p_\theta=p_{\mathrm{data}}$ 时两项相等，期望梯度为零（在正则条件下是驻点；对凸能量族则是全局最优）。如果只最小化数据能量而忽略负相，就会缺少归一化带来的补偿；模型可以把训练点能量无限压低或把概率质量集中到少数训练点，不能保证学到正确的分布。

这也解释了为什么配分函数不可解是核心障碍：求负相需要对当前 $p_\theta$ 采样，而 $p_\theta$ 本身只知道未归一化能量。对 $K$ 维离散模型可枚举求和；对高维连续模型通常需 MCMC（或变分/score matching 等替代）。

### 3. 受限 Boltzmann 机（RBM）的条件分布与 CD 更新

RBM 是最经典的能量生成模型之一 [hinton-2006-rbm](source:hinton-2006-rbm)。令可见变量 $v\in\{0,1\}^{n_v}$、隐变量 $h\in\{0,1\}^{n_h}$，参数 $W\in\mathbb R^{n_v\times n_h}$、$b\in\mathbb R^{n_v}$、$c\in\mathbb R^{n_h}$。能量定义为

$$
E(v,h)=-v^\top W h-b^\top v-c^\top h.
$$

联合分布 $p(v,h)=e^{-E(v,h)}/Z$，其中 $Z=\sum_{v,h}e^{-E(v,h)}$。RBM 的名称来自“同层无连接”：给定 $v$ 时各 $h_j$ 条件独立，给定 $h$ 时各 $v_i$ 条件独立。逐个推导：

$$
\begin{aligned}
p(h_j=1\mid v)
&=\frac{\sum_{h_{-j}}e^{-E(v,h_j=1,h_{-j})}}
{\sum_{h_j\in\{0,1\}}\sum_{h_{-j}}e^{-E(v,h_j,h_{-j})}}\\
&=\frac{\exp\bigl(c_j+\sum_i W_{ij}v_i\bigr)}
{1+\exp\bigl(c_j+\sum_i W_{ij}v_i\bigr)}\\
&=\sigma\Bigl(c_j+\sum_i W_{ij}v_i\Bigr),
\end{aligned}
$$

其中 $\sigma(a)=1/(1+e^{-a})$。推导关键是：固定 $v,h_{-j}$ 时，$h_j=1$ 相对 $h_j=0$ 的能量差为 $-(c_j+\sum_i W_{ij}v_i)$，其他项在分子分母中抵消。同理

$$
p(v_i=1\mid h)=\sigma\Bigl(b_i+\sum_j W_{ij}h_j\Bigr).
$$

因此 RBM 可以用 **block Gibbs 采样**在 $v$ 与 $h$ 之间交替采样；无需枚举 $2^{n_v+n_h}$ 个状态。由一般能量梯度公式 $\nabla_\theta\ell=\mathbb E_{p_{\mathrm{data}}}[\nabla_\theta E]-\mathbb E_{p_\theta}[\nabla_\theta E]$，并注意 RBM 的能量对 $W$ 的导数是 $\partial E/\partial W_{ij}=-v_i h_j$（对 $b,c$ 同理为 $-v,-h$），得到 RBM 参数的精确 MLE 梯度

$$
\begin{aligned}
\nabla_W\ell
&=-\mathbb E_{p_{\mathrm{data}}}[v h^\top]
+\mathbb E_{p_\theta}[v h^\top],\\
\nabla_b\ell
&=-\mathbb E_{p_{\mathrm{data}}}[v]
+\mathbb E_{p_\theta}[v],\\
\nabla_c\ell
&=-\mathbb E_{p_{\mathrm{data}}}[h]
+\mathbb E_{p_\theta}[h].
\end{aligned}
$$

因此梯度下降的更新方向是“数据统计量减模型统计量”。第一项用数据批次直接估计；第二项需要从 $p_\theta$ 采样。**对比散度（contrastive divergence, CD）** 的做法是从数据出发运行 $k$ 步 Gibbs 链，用链末端近似 $p_\theta$：

```text
输入: 数据 v0 ~ p_data, 步数 k
h0 ~ p(h | v0)                     // 从数据出发
v1 ~ p(v | h0); h1 ~ p(h | v1)
...
vk ~ p(v | h_{k-1}); hk ~ p(h | vk)
CD-k 更新:
  ΔW ∝ v0 h0^T − vk hk^T
  Δb ∝ v0 − vk
  Δc ∝ h0 − hk
```

实际实现中常做小批量平均、带动量、加权重衰减，并对 $k=1$ 使用单步重构。**CD 不是精确最大似然梯度**：链从数据分布初始化且只走 $k$ 步，没有混合到平稳分布 $p_\theta$；因此它优化的是某个隐含目标的有偏近似，偏差取决于 $k$、数据流形与权重规模。$k=1$ 便宜但偏差大；增大 $k$ 或使用持久链（persistent CD）可减小混合问题但代价上升。训练困难还包括：

- 权重变大时条件概率饱和，Gibbs 链几乎不移动，样本与数据接近，CD 梯度消失（“权重爆炸/混合慢”问题）；
- 每一批更新都要运行链，时间成本高；隐单元与可见单元数增大时矩阵乘成本上升；
- 配分函数似然无法直接评估，只能用重构误差、退火重要性采样或近似下界监控；
- 如果使用多层模型，逐层贪心训练或联合训练都需处理以上问题 [hinton-2006-rbm](source:hinton-2006-rbm)。

### 4. Hopfield 能量下降与记忆容量

**异步更新。** 经典 Hopfield 每次选一个神经元 $i$，计算局部场 $h_i=\sum_{j\ne i}W_{ij}s_j$，按

$$
s_i\leftarrow
\begin{cases}
+1,& h_i-\theta_i>0,\\
-1,& h_i-\theta_i<0,
\end{cases}
$$

更新（等于 0 时保持原值或按约定处理）。设翻转前的状态为 $s$、翻转后为 $s'$，只有 $s_i$ 变化，$s_i'-s_i\in\{-2,+2\}$（若翻转）。由于 $W$ 对称且 $W_{ii}=0$：

$$
\begin{aligned}
\Delta E
&=E(s')-E(s)\\
&=-\frac12\sum_{k\ne i}W_{ik}(s_i'-s_i)s_k
-\frac12\sum_{j\ne i}W_{ji}s_j(s_i'-s_i)
+\theta_i(s_i'-s_i)\\
&=-(s_i'-s_i)\Bigl(\sum_{k\ne i}W_{ik}s_k-\theta_i\Bigr)
=-(s_i'-s_i)(h_i-\theta_i).
\end{aligned}
$$

第二个等号利用了 $W_{ik}=W_{ki}$ 使两个求和相等，合并系数 $-\frac12\cdot2=-1$。若该神经元确实翻转，则 $s_i'=\operatorname{sign}(h_i-\theta_i)$ 与 $s_i$ 相反，所以 $(s_i'-s_i)$ 与 $(h_i-\theta_i)$ 同号，乘积为正，$\Delta E<0$。若 $s_i$ 已等于符号，则不翻转，能量不变。因此每次异步有效翻转都严格降低能量；状态空间有限，能量有下界，系统最终到达能量局部极小点（固定点，满足 $s_i=\operatorname{sign}(h_i-\theta_i)$ 对所有 $i$）。这正是“记忆以能量极小点存储”的数学含义 [hopfield-1982](source:hopfield-1982)。

**反例：同步更新未必下降。** 若所有神经元同时更新，能量变化可能不再满足上述逐点下降证明。取 $N=2$、$W_{12}=W_{21}=1$、无偏置，状态 $s=(1,-1)$：$h_1=-1$、$h_2=1$，同步更新得到 $s'=(-1,1)$；下一步又回到 $(1,-1)$，形成周期 2 循环。两个状态的能量均为 $E=-\frac12(W_{12}s_1s_2+W_{21}s_2s_1)=1$，并不下降。因此“Hopfield 更新必降能量”的结论依赖**异步更新（或特殊的对称/约束条件）**；同步更新需要额外的能量 Lyapunov 条件或改用能量下降的异步方式 [hopfield-1982](source:hopfield-1982)。

**Hebbian 存储与容量量级。** 若给定 $P$ 个二值模式 $\xi^\mu\in\{-1,+1\}^N$，常用 Hebbian 权重

$$
W_{ij}=\frac1N\sum_{\mu=1}^{P}\xi_i^\mu\xi_j^\mu
\quad(i\ne j),\qquad W_{ii}=0.
$$

若当前状态是第 $\nu$ 个模式 $\xi^\nu$，其局部场为

$$
\begin{aligned}
h_i
&=\sum_{j\ne i}W_{ij}\xi_j^\nu
=\frac1N\sum_{\mu}\sum_{j\ne i}\xi_i^\mu\xi_j^\mu\xi_j^\nu\\
&=\xi_i^\nu+\underbrace{\frac1N\sum_{\mu\ne\nu}\sum_{j\ne i}
\xi_i^\mu\xi_j^\mu\xi_j^\nu}_{C_i\ \text{crosstalk}}.
\end{aligned}
$$

第一项来自 $\mu=\nu$：$(1/N)\xi_i^\nu\sum_{j\ne i}(\xi_j^\nu)^2=(N-1)/N\,\xi_i^\nu\approx\xi_i^\nu$。对随机独立模式，串扰 $C_i$ 是许多零均值 $\pm1/N$ 项之和，典型幅度约为 $\sqrt{P/N}$（因为约有 $P N$ 项，每项方差 $1/N^2$）。当 $P/N$ 增大到常数时，串扰与信号 $\pm1$ 同量级，检索开始出错；经典统计力学分析给出的临界存储量约为 $P\approx0.14N$（具体数值依赖更新规则、允许错误率与模式随机假设；Hopfield 原始讨论也有约 $0.15N$ 的量级估计）。关键结论是：**经典成对 Hopfield 网络的存储容量是 $O(N)$，不是 $2^N$**；把多个模式同时编码会因串扰而互相干扰。

### 5. 现代 Hopfield 网络与注意力

Ramsauer 等提出**现代连续 Hopfield 网络**，用指数交互能量替代二次能量，使容量在适当条件下可随维度指数增长，并把更新规则与注意力联系起来 [ramsauer-2020-hopfield](source:ramsauer-2020-hopfield)。

设存储模式 $x_1,\dots,x_P\in\mathbb R^d$，把它们堆成矩阵 $X\in\mathbb R^{P\times d}$（每行一个模式），查询状态 $\xi\in\mathbb R^d$，逆温度 $\beta>0$。定义

$$
E(\xi)
=-\frac1\beta\log\sum_{i=1}^{P}\exp\bigl(\beta x_i^\top\xi\bigr)
+\frac12\xi^\top\xi
$$

（可加与 $\xi$ 无关的常数）。记 $p_i(\xi)=\operatorname{softmax}\bigl(\beta X\xi\bigr)_i$，即

$$
p_i(\xi)=\frac{\exp(\beta x_i^\top\xi)}
{\sum_{j=1}^{P}\exp(\beta x_j^\top\xi)}.
$$

对能量求梯度：

$$
\nabla_\xi E(\xi)
=-\sum_{i=1}^{P}p_i(\xi)x_i+\xi
=\xi-X^\top p(\xi).
$$

令梯度为零（或做固定点迭代）得到更新规则

$$
\xi_{\mathrm{new}}=X^\top\operatorname{softmax}\bigl(\beta X\xi\bigr)
=\sum_{i=1}^{P}\operatorname{softmax}\bigl(\beta x_i^\top\xi\bigr)\,x_i.
$$

它把查询与各模式做内积、经 softmax 得到权重、再对模式做加权平均；$\beta$ 大时趋近最近邻（硬检索），$\beta$ 小时趋向平均（软检索）。形式的对应关系如下：若在注意力中令查询 $q=\xi$、键和值都等于存储模式 $X$（即 $k_i=v_i=x_i$），缩放因子为 $\beta$，则单头注意力输出正是

$$
\operatorname{Attention}(q,K,V)
=\sum_i\operatorname{softmax}\bigl(\beta\, q^\top k_i\bigr)v_i
=X^\top\operatorname{softmax}\bigl(\beta X\xi\bigr).
$$

因此**现代 Hopfield 的一步检索更新 = 键值共享时的单头 softmax 注意力**；在满足模式分离条件时，论文证明了迭代检索的收敛/容量性质，并指出堆叠这样的 Hopfield 层可以对应 Transformer 的层结构 [ramsauer-2020-hopfield](source:ramsauer-2020-hopfield)。但要注意等价性的边界：

- 标准注意力有独立的查询/键/值投影 $W_Q,W_K,W_V$、多头、因果掩码、位置编码、残差与前馈网络；现代 Hopfield 的基本形式只有共享键值的模式矩阵，因此不能把“Hopfield 更新公式与注意力同形”说成“Transformer 就是 Hopfield 网络”；
- 现代 Hopfield 的容量指数优势依赖模式的分离/范数条件与 $\beta$ 设置；对相关模式或有限 $\beta$，检索是软加权平均而非精确最近邻；
- 注意力在序列中通常允许键值随输入变化（动态键值），而经典 Hopfield 的模式是训练后固定的记忆；现代 Hopfield 的扩展（如动态/连续模式）需要额外建模；
- 能量下降与收敛性质是针对其定义的连续能量/固定点迭代，而不是说任意注意力前向传播都单调降低某个能量。

**手算演示与能量下降。** 取两个模式 $x_1=(1,0)$、$x_2=(0,1)$，$\beta=1$，查询 $\xi_0=(1,0)$。相似度为 $(1,0)$，softmax 权重为 $(0.7311,0.2689)$，更新

$$
\xi_1=(0.7311,0.2689).
$$

能量（忽略常数）为 $E(\xi)=-\log\sum_i e^{x_i^\top\xi}+\frac12\|\xi\|^2$：

- 在 $\xi_0$：$\sum e = e^1+e^0\approx3.7183$，$\log\approx1.3133$，$\frac12\|\xi_0\|^2=0.5$，故 $E(\xi_0)\approx-0.8133$；
- 在 $\xi_1$：相似度 $(0.7311,0.2689)$，$\sum e\approx2.0773+1.3088=3.3861$，$\log\approx1.2197$，$\frac12\|\xi_1\|^2\approx0.3034$，故 $E(\xi_1)\approx-0.9163$。

一步更新确实降低了能量，查询被拉向第一个模式；当 $\beta=4$ 时，权重变为 $(0.9820,0.0180)$，更新更接近 $(1,0)$；$\beta=0.5$ 时权重更平坦，更新更接近平均。这个数值例子展示了温度参数在“检索/平均”之间的作用；迭代继续会收敛到该能量的固定点（在本例中不需要很多步），固定点与存储模式的距离受 $\beta$ 控制。

### 6. 能量模型与 score matching、扩散模型的统一与差异

**score 与能量。** 由 $p_\theta(x)=e^{-E_\theta(x)}/Z(\theta)$ 得

$$
s_\theta(x)=\nabla_x\log p_\theta(x)=-\nabla_x E_\theta(x).
$$

**score matching 避免配分函数。** 理想地，score matching 最小化

$$
J(\theta)=\frac12\mathbb E_{x\sim p_{\mathrm{data}}}
\bigl[\|s_\theta(x)-\nabla_x\log p_{\mathrm{data}}(x)\|_2^2\bigr].
$$

目标中的 $\nabla_x\log p_{\mathrm{data}}$ 未知，但可通过分部积分（假设边界项消失）改写为

$$
\begin{aligned}
J(\theta)
&=\frac12\mathbb E_{p_{\mathrm{data}}}[\|s_\theta(x)\|^2]
-\mathbb E_{p_{\mathrm{data}}}[s_\theta(x)^\top \nabla_x\log p_{\mathrm{data}}(x)]
+\text{const}\\
&=\frac12\mathbb E_{p_{\mathrm{data}}}[\|s_\theta(x)\|^2]
+\mathbb E_{p_{\mathrm{data}}}[\nabla_x\cdot s_\theta(x)]
+\text{const}.
\end{aligned}
$$

关键步骤：$\mathbb E_{p_{\mathrm{data}}}[s_\theta^\top \nabla\log p_{\mathrm{data}}]=\int s_\theta^\top \nabla p_{\mathrm{data}}\,\mathrm dx=-\int p_{\mathrm{data}}\nabla\cdot s_\theta\,\mathrm dx$。第二次等号要求边界通量为零。这样目标只依赖 $p_{\mathrm{data}}$ 的样本与 $s_\theta$，不需要 $Z(\theta)$，也不需要显式归一化；但对隐含密度（只有采样器）或高维数据，计算 $\nabla\cdot s_\theta$（Jacobi 迹）昂贵，可用 Hutchinson 估计，或使用**去噪 score matching**：对加噪数据 $\tilde x=x+\sigma\varepsilon$ 学习扰动分布的 score，目标可写成对噪声的回归（如 [song-2019-ncsn](source:song-2019-ncsn) 所做）。去噪 score matching 不需要真实 score，且方差可控；噪声尺度的选择与多尺度退火是后续工作的关键。

**Langevin 采样。** 给定 score/energy，可以用 Langevin 动力学近似从 $p_\theta$ 采样：

$$
x_{k+1}=x_k+\frac{\eta}{2}\nabla_x\log p_\theta(x_k)+\sqrt{\eta}\,\varepsilon_k
=x_k-\frac{\eta}{2}\nabla_x E_\theta(x_k)+\sqrt{\eta}\,\varepsilon_k,
\qquad \varepsilon_k\sim\mathcal N(0,I),
$$

其中 $\eta$ 是步长。在精确梯度与 $\eta\to0$ 极限下，连续时间 Langevin 扩散的平稳分布是 $p_\theta$；离散步长会带来偏差。例如对一维高斯 $E(x)=x^2/(2\sigma^2)$，更新为 $x_{k+1}=(1-\eta/(2\sigma^2))x_k+\sqrt{\eta}\varepsilon_k$，其平稳方差为 $\sigma^2/(1-\eta/(4\sigma^2))$；取 $\sigma^2=1,\eta=0.1$ 得约 $1.0256$，比真实方差大 $2.56\%$。这提醒我们：EBM 采样质量不仅取决于能量学习，还取决于 Langevin 步长/步数、退火与修正（Metropolis 校正或更精细的积分器）。多尺度退火 Langevin（从高噪声到低噪声）可以缓解多峰混合问题，是 NCSN 与扩散模型的前身 [song-2019-ncsn](source:song-2019-ncsn)。

**隐式 EBM 的 MCMC 训练。** [Du & Mordatch 2019](source:du-2019-ebm) 用 Langevin 动力学从数据初始化或从回放缓冲区（replay buffer）采样负样本，与正样本一起更新能量网络；回放机制降低每次从零开始混合的成本并保持负样本多样性。该工作展示了隐式 EBM 的生成与泛化，但训练仍面临 MCMC 混合、超参数、能量缩放与评估等困难；它没有消除配分函数，只是用近似采样处理负相。算法可概括为：

```text
输入: 数据, 能量 Eθ, 回放缓冲区 B, Langevin 步数 K, 步长 η
repeat:
  x+ ~ p_data
  x− ← 从 B 取出或用噪声初始化
  repeat K 次: x− ← x− − (η/2)∇x Eθ(x−) + √η ε
  计算正相 E_{x+}[∇θ Eθ] 与负相 E_{x−}[∇θ Eθ]
  θ ← θ − ηθ (正相 − 负相)          // 最小化 NLL 的随机梯度
  把新 x− 写入 B
```

**与 score-based/diffusion 模型的统一与差异。** 分数模型学的是 $s_\theta(x)$（等价于能量梯度），可通过 EBM 视角理解；扩散模型把前向加噪过程固定为一系列噪声尺度（或连续时间 SDE），学习每个尺度上的去噪/score，采样时反向去噪或解 reverse SDE/ODE。它们共享 $s=-\nabla E$ 的数学核心，但目标、似然与采样不同：

| 维度 | 能量模型（本单元） | score matching / NCSN | 扩散模型（DDPM/SDE） |
| --- | --- | --- | --- |
| 建模对象 | 静态能量 $E_\theta(x)$ 或等价未归一化密度 | score $\nabla_x\log p_\theta$（可为多噪声尺度） | 前向马尔可夫链/SDE 下的时间依赖分布 $p_t(x_t)$，学习噪声/score |
| 训练目标 | 精确 MLE 需负相 MCMC；或经 score matching | score matching/去噪 score matching，无需 $Z$ | 变分 ELBO 或去噪 score matching 目标；$(t,x_t)$ 条件回归 |
| 配分函数 | 显式存在但不可解；是负相来源 | 不出现（只学梯度场） | 不显式；ELBO/score 目标避开 $Z$ |
| 采样 | MCMC/Langevin（需混合，步长偏差） | 退火 Langevin / 多尺度采样 | 反向扩散 SDE/ODE，多步去噪；有 DDIM/高阶采样器等 |
| 似然 | 不可直接算（除小状态/近似） | 需要额外积分速度场/散度才能得似然 | ELBO 可作似然下界，质量与似然仍不同 |
| 优点 | 灵活、与物理/记忆/约束自然结合 | 避免配分函数；多尺度缓解混合 | 训练稳定、覆盖/质量强、易大规模扩展 |
| 主要难点 | $Z$ 与 MCMC 混合/训练偏置 | 多尺度权重、采样质量、score 估计 | 采样步数/计算成本、精确似然、引导与多样性 |
| 代表来源 | [lecun-2006-ebm](source:lecun-2006-ebm)、[hinton-2006-rbm](source:hinton-2006-rbm)、[du-2019-ebm](source:du-2019-ebm) | [song-2019-ncsn](source:song-2019-ncsn) | [ddpm-2020](source:ddpm-2020)、[song-2021-sde](source:song-2021-sde) |

**几个关键差异的澄清。** 扩散模型可以写成一系列条件能量/score 模型，但它有**预定的前向加噪过程**与**多时间尺度**结构，训练目标不是静态 MLE；NCSN/score matching 也可使用多噪声尺度，因此它与扩散的边界在具体噪声调度、目标加权与采样上而非单一“有没有能量”上。EBM 的静态密度和扩散的 $p_t$ 不同：$p_0$ 是数据（或 $p_{\mathrm{data}}$），$p_T$ 是简单先验；扩散的便捷性很大程度来自已知前向过程使训练目标可化为回归/ELBO。详细扩散 ELBO、score SDE 与采样器推导归 [扩散模型与流匹配](topic:fnd.dl.diffusion) 的 [前向与目标](unit:fnd.dl.diffusion.forward)、[分数匹配与 score SDE](unit:fnd.dl.diffusion.score) 与 [采样](unit:fnd.dl.diffusion.sampling)；本单元只保留能量/score 的统一接口。

**与归一化流的关系。** 归一化流用可逆变换计算精确似然，EBM 用能量差/score 避开显式归一化；连续归一化流的瞬时变量替换也使用能量/散度语言（$\log p$ 的演化），但流模型需要可逆性与 Jacobian/散度计算，而 EBM 只需能量梯度、通常不需要可逆性。流匹配则回归速度场；三者在连续时间视角下通过“概率路径、score、速度场”彼此联系，详见 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows) 与 [扩散模型与流匹配](topic:fnd.dl.diffusion)。

## 算法流程与复杂度

### 1. 能量模型的 MLE/隐式 EBM 训练

```text
输入: 数据批次 x+, 能量网络 Eθ, 负样本估计器(如 Langevin), 步数 K
repeat:
  x+ ~ p_data
  x− ~ pθ 的近似（MCMC/回放缓冲区，必要时先做 K 步 Langevin）
  g_pos ← mean ∇θ Eθ(x+)
  g_neg ← mean ∇θ Eθ(x−)
  θ ← θ − η (g_pos − g_neg)        // 梯度下降：min E_pd[E]+logZ
```

**输入/输出。** 输入数据、能量参数化与采样预算；输出能量参数 $\theta$（生成时再用 Langevin/反向采样得到样本）。若用精确配分函数（小离散状态），可直接计算损失；高维连续模型用近似负相。

**复杂度。** 每个训练迭代包括：$K$ 步 MCMC，每一步计算一次 $\nabla_x E_\theta$（若能量为神经网络，前向+反向代价 $O(C_E)$）加上数据批次与负样本批次的 $\nabla_\theta E_\theta$（$O(C_E)$）。总成本约为 $O(B K C_E + B C_E)$（$B$ 为批大小，$C_E$ 为单样本能量梯度/前向反传代价，粗略按网络大小计）；显存还受回放缓冲区与链状态影响。采样时同样要跑 $K$ 步 Langevin 或更好的 MCMC，耗时随 $K$ 线性增长；配分函数计算对高维不可行。与扩散模型相比，EBM 每步训练需要 MCMC 内循环，而对数似然无法直接监控；与 RBM 的 CD-k 相比，链长度与权重尺度同样影响偏差。

**RBM CD-k 的复杂度。** 若可见/隐单元数分别为 $n_v,n_h$，一次条件采样（所有隐藏或所有可见同时）主要是矩阵乘 $O(n_v n_h)$；CD-k 每样本约 $O(k n_v n_h)$，权重更新再由统计量外积得到 $O(n_v n_h)$。这比枚举 $2^{n_v+n_h}$ 个状态或求精确 $Z$ 便宜得多，但近似梯度有偏；大 RBM/深度信念网络训练还需层间协调与正则 [hinton-2006-rbm](source:hinton-2006-rbm)。

### 2. Hopfield 检索与现代 Hopfield 更新

```text
经典 Hopfield 检索(异步):
输入: 权重 W, 初始状态 s
repeat until 稳定或达到上限:
  随机选 i; h_i ← Σ_{j≠i} W_ij s_j − θ_i
  if h_i * s_i < 0: s_i ← −s_i
输出: s（局部能量极小点）

现代 Hopfield 一步:
输入: 模式矩阵 X (P×d), 查询 ξ, 逆温度 β > 0
p ← softmax(β X ξ)                 // P 维注意力权重
ξ_new ← X^T p                      // d 维加权平均
```

**复杂度。** 经典 Hopfield 稠密权重矩阵 $N\times N$：一次局部场计算 $O(N)$，一次扫描（sweep）$O(N^2)$，存储权重 $O(N^2)$；若以模式列表存储 $P$ 个模式，则每次局部场计算 $O(PN)$、内存 $O(PN)$。现代 Hopfield 一步需计算 $P$ 个内积（$P d$）再矩阵加权（$P d$），即 $O(Pd)$，与单头注意力在序列长度 $P$、维度 $d$ 上的复杂度相同；存储 $P$ 个模式为 $O(Pd)$。若用多层/多头，成本按层数、头数放大，详见 [注意力机制](topic:core.arch.attention) 与 [Transformer 块与架构谱系](unit:fnd.dl.architecture.blocks-attention)。

### 3. Score matching 与 Langevin 的数值注意事项

Score matching 目标中的 $\nabla\cdot s_\theta$ 是 Jacobian 迹：精确计算对神经网络的输入梯度代价为 $O(D^2)$（或反向传播 $D$ 次）；Hutchinson 估计用 $M$ 个随机向量 $\varepsilon$ 近似，成本 $M$ 次向量-Jacobian 积；M 越大越高方差越低。去噪 score matching 通过对具体噪声样本的回归避免显式迹，但需选择噪声尺度与权重（多尺度 NCSN/扩散的噪声调度是核心设计）。Langevin 离散化偏差与 MCMC 混合时间是 EBM 训练的典型瓶颈：步长太小收敛慢，步长太大偏离目标/不稳定；多峰的深能垒需要退火/回放/多链；这些通用采样问题在 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc) 中系统讨论，本单元只强调它们会直接进入 EBM 的负相估计并影响最大似然梯度。

## 手算示例：两态能量、RBM 更新、Hopfield 与现代 Hopfield

### 1. 两态能量模型与正负相

设 $x\in\{0,1\}$，能量 $E(0)=0$、$E(1)=a$（参数只有 $a$）。则

$$
Z=1+e^{-a},\qquad
p_\theta(1)=\frac{e^{-a}}{1+e^{-a}}=\sigma(-a),\qquad
p_\theta(0)=\frac{1}{1+e^{-a}}.
$$

取 $a=\ln 3$，则 $e^{-a}=1/3$，$Z=4/3$，$p_\theta(1)=1/4$、$p_\theta(0)=3/4$，且 $\log Z=\ln(4/3)\approx0.28768$。若数据分布为 $p_{\mathrm{data}}=(0.75,0.25)$（即 $p_{\mathrm{data}}(1)=0.25$），则模型与数据一致；负对数似然为

$$
\ell(a)=\mathbb E_{p_{\mathrm{data}}}[E]
+\log Z
=0.25\ln3+\ln(4/3)
\approx0.27465+0.28768=0.56234.
$$

对单个数据点 $x=1$，$-\log p_\theta(1)=a+\log Z=\ln3+\ln(4/3)=\ln4\approx1.38629$；对 $x=0$ 则为 $\log Z\approx0.28768$。**梯度**：$\partial\ell/\partial a=p_{\mathrm{data}}(1)-p_\theta(1)$。在 $a=\ln3$ 处为 $0.25-0.25=0$，是驻点；若数据全为 $x=1$（$p_{\mathrm{data}}(1)=1$），梯度为 $1-0.25=0.75>0$，梯度下降 $a\leftarrow a-\eta\cdot0.75$ 会降低 $a$，使 $p_\theta(1)=\sigma(-a)$ 增大——这正是负相随模型概率变化而自动补偿的体现。若只保留数据项，梯度恒为 $p_{\mathrm{data}}(1)$，不会出现这个随 $p_\theta$ 减小的补偿项。

### 2. 一个小型 RBM 的 CD-1 均值场更新

取 $n_v=2$、$n_h=1$，权重 $W=(1,-0.5)$（即 $W_{11}=1,W_{21}=-0.5$），偏置 $b=c=0$。给定数据 $v=(1,0)$：

$$
p(h=1\mid v)=\sigma\bigl(1\cdot1+(-0.5)\cdot0\bigr)
=\sigma(1)\approx0.7311.
$$

为了手算，下面用**条件期望（均值场）** 代替随机采样；真实 CD-1 需要对 $h$、$v$ 各采样一次。重构可见概率（对 $h$ 的期望）：

$$
\begin{aligned}
\mathbb E[v_1\mid v]
&=p(h=1)\sigma(1)+\bigl(1-p(h=1)\bigr)\sigma(0)\\
&\approx0.7311\times0.7311+0.2689\times0.5
\approx0.6690,\\
\mathbb E[v_2\mid v]
&=p(h=1)\sigma(-0.5)+\bigl(1-p(h=1)\bigr)\sigma(0)\\
&\approx0.7311\times0.3775+0.2689\times0.5
\approx0.4105.
\end{aligned}
$$

再用重构可见期望计算隐藏概率：

$$
p(h=1\mid v_{\mathrm{recon}})
=\sigma\bigl(1\cdot0.6690+(-0.5)\cdot0.4105\bigr)
=\sigma(0.4637)\approx0.6139.
$$

正相统计量（$W$ 的）：$v_1 h$ 的期望 $=1\times0.7311$，$v_2 h=0$。负相统计量：$v_1'h'\approx0.6690\times0.6139\approx0.4107$，$v_2'h'\approx0.4105\times0.6139\approx0.2520$。因此 CD 更新方向（$\eta>0$）：

$$
\Delta W_1\approx\eta(0.7311-0.4107)=\eta\cdot0.3204,\qquad
\Delta W_2\approx\eta(0-0.2520)=-\eta\cdot0.2520.
$$

它对应把数据模式 $(v_1=1)$ 与隐藏单元的共现增强，同时减弱 $v_2$ 在这个数据点下的正相关；实际训练会在大量数据与采样噪声下平均。这个例子也显示了 CD-1 的核心计算：用条件采样/期望近似负相，但链只走一步，因此结果是有偏的。

### 3. 经典 Hopfield：一个四神经元记忆的能量下降

取 $N=4$、模式 $\xi=(1,1,1,-1)$，Hebbian 权重 $W_{ij}=\frac14\xi_i\xi_j$（$i\ne j$），$W_{ii}=0$，无偏置：

$$
W_{12}=W_{13}=W_{23}=\frac14,\quad
W_{14}=W_{24}=W_{34}=-\frac14,
\quad W_{21}=W_{31}=W_{32}=\frac14,
$$

其余元素按 $W_{ij}=W_{ji}$ 与 $W_{ii}=0$ 补齐。

（完整矩阵按对称性填写。）对存储模式 $\xi$，每个有序对满足 $W_{ij}\xi_i\xi_j=\frac14(\xi_i\xi_j)^2=\frac14$，共有 $N(N-1)=12$ 个有序对，故

$$
E(\xi)=-\frac12\sum_{i\ne j}W_{ij}\xi_i\xi_j
=-\frac12\cdot 12\cdot\frac14=-1.5.
$$

取被污染状态 $s=(1,1,1,1)$。计算局部场：

$$
\begin{aligned}
h_1&=W_{12}+W_{13}+W_{14}=\tfrac14(1+1-1)=\tfrac14,\\
h_2&=\tfrac14,\qquad h_3=\tfrac14,\\
h_4&=W_{41}+W_{42}+W_{43}=-\tfrac34.
\end{aligned}
$$

异步更新时若选中神经元 $4$，因 $h_4<0$ 翻转 $s_4: +1\to-1$，状态变为 $\xi$。能量变化

$$
\Delta E=-(s_4'-s_4)h_4=-(-2)\bigl(-\tfrac34\bigr)=-1.5,
$$

即从 $E(1,1,1,1)=0$ 降到 $-1.5$，与公式一致。若先选 $1,2,3$，其局部场为正、状态不变；最终仍会到 $\xi$。这个例子也让我们看到串扰与容量：若再存入其他模式，$h_i$ 中的额外项就是 $C_i$，会干扰 $h_i$ 的符号；当模式数超过 $O(N)$ 时，检索错误迅速增加。

### 4. 现代 Hopfield 更新与能量（续）

模式 $x_1=(1,0)$、$x_2=(0,1)$，$\beta=1$、查询 $\xi_0=(1,0)$ 的数值已在推导中给出：权重 $(0.7311,0.2689)$，更新 $\xi_1=(0.7311,0.2689)$，能量由 $-0.8133$ 降到 $-0.9163$。若把 $\beta$ 增大为 $4$，权重 $(0.9820,0.0180)$，更新 $(0.9820,0.0180)$，更接近存储模式；若 $\beta=0.5$，权重更平均。这个数值还能验证注意力形式：若把 $q=\xi_0$、$K=V=[x_1;x_2]$、缩放因子 $\beta=1$，单头注意力输出正是 $\sum_i\operatorname{softmax}(q^\top k_i)v_i=(0.7311,0.2689)$，与现代 Hopfield 更新完全相同；不同之处在于 Transformer 通常学习独立的 $W_Q,W_K,W_V$、使用多头与因果掩码。关于注意力细节请读 [QKV 投影](unit:core.arch.attention.qkv) 与 [多头注意力](unit:core.arch.attention.multihead)。

## 变体、比较与权衡

### 1. 能量/score 模型的训练路线比较

| 方法 | 目标 | 是否需要配分函数/负相 | 采样/推断 | 优缺点 |
| --- | --- | --- | --- | --- |
| 精确 MLE（小离散状态） | $\mathbb E_{p_d}[E]+\log Z$ | 需要 $Z$（可枚举） | 精确求和/枚举 | 理论清晰；仅适合低维离散或可分解结构 |
| RBM + CD-k | 近似 MLE，CD-k 负相 | 需要近似负相；$Z$ 不可解 | block Gibbs $k$ 步 | 条件分布简单、可堆叠 DBN；CD 有偏、混合慢、训练困难 [hinton-2006-rbm](source:hinton-2006-rbm) |
| 隐式 EBM + Langevin MCMC | MLE，负相由 Langevin/回放近似 | 需要近似负相 | Langevin 多步 + 回放 | 能量网络灵活；MCMC 成本、偏差与评估困难 [du-2019-ebm](source:du-2019-ebm) |
| Score matching（显式计算散度） | $\frac12\mathbb E[\Vert s\Vert ^2]+\mathbb E[\nabla\cdot s]$ | 不需要 $Z$ | 需另行采样 | 避开 $Z$；高维 Jacobian 迹昂贵，边界条件需验证 |
| 去噪 score matching / NCSN | 多噪声尺度的 score 回归 | 不需要 $Z$ | 退火 Langevin | 混合改善、训练稳定；噪声尺度/权重需设计 [song-2019-ncsn](source:song-2019-ncsn) |
| 扩散模型（DDPM/Score SDE） | 固定前向链的 ELBO/去噪回归 | 不需要显式 $Z$ | 反向扩散/ODE | 高维生成强、易扩展；多步采样、似然下界不紧 [ddpm-2020](source:ddpm-2020)、[song-2021-sde](source:song-2021-sde) |

### 2. 经典 Hopfield 与现代 Hopfield/注意力

| 维度 | 经典 Hopfield（1982） | 现代连续 Hopfield（2020） | 单头注意力（对照） |
| --- | --- | --- | --- |
| 状态 | 二值 $s_i\in\{-1,+1\}$ | 连续 $\xi\in\mathbb R^d$ | 查询/键/值向量 |
| 能量 | 二次 $-\frac12 s^\top W s+\theta^\top s$ | $-\beta^{-1}\log\sum_i e^{\beta x_i^\top\xi}+\frac12\Vert \xi\Vert ^2$ | 无显式能量（可写出相关能量形式） |
| 更新 | 异步逐神经元 sign 翻转 | $\xi\leftarrow X^\top\operatorname{softmax}(\beta X\xi)$ | $\sum_i\operatorname{softmax}(\beta q^\top k_i)v_i$ |
| 存储容量 | $O(N)$，典型临界约 $0.14N$ | 在模式分离条件下可指数增长（论文结果） | 由键值数量/维度/模型决定 |
| 与注意力关系 | 无直接对应 | 键值共享时一步更新 = 单头 softmax 注意力 | 独立 $W_Q,W_K,W_V$、多头、掩码、MLP 等 |
| 主要限制 | 相关模式串扰、容量线性、同步更新可能循环 | 容量依赖分离度与 $\beta$；非精确最近邻；结构与 Transformer 不完全相同 | 二次复杂度、训练动力学与表示能力问题 |

### 3. 何时用 EBM 而不是其他生成路线？

- 若任务需要**显式的能量结构**（如约束满足、组合优化、物理先验、检索记忆），或需要灵活定义非归一化评分/约束，EBM 的概念框架直接；经典 Hopfield 适合作为内容可寻址记忆的动力学模型，现代 Hopfield 提供与注意力统一的检索视角。
- 若目标是**高维连续数据的高质量生成**，扩散/流匹配通常比静态 EBM 更容易训练和扩展（因为多尺度加噪把复杂能量地形平滑化，训练目标化为去噪回归/ELBO）；详见 [扩散模型与流匹配](topic:fnd.dl.diffusion)。
- 若只需要**能量 / 判别分数**而不需生成，能量/score 学习（包括 score matching）可避免采样；但若需要从模型采样，就必须承担 MCMC 或反向扩散的成本。
- 若需要**精确似然**，小离散 EBM 可枚举；高维连续模型通常只能近似（ELBO、重要性采样、score ODE 的似然），应与 [归一化流](unit:fnd.dl.generative.flows) 的精确似然比较取舍。

## 常见误区、反例与边界

1. **“能量值就是负对数概率，可以直接比较绝对数值。”** 只有相对值有意义：$p(x)=e^{-E(x)}/Z$ 中的 $Z$ 未知；任意常数平移 $E\to E+c$ 不改变分布，也不改变概率比。不同模型（不同参数化、不同 $Z$）的能量值不能直接比较；要比较样本概率需估计 $\log Z$ 或使用密度比/重要性采样。若 $Z=\infty$（能量不满足可积/有下界等条件），分布根本不存在，能量公式无效。
2. **“只把数据点的能量压低就是最大似然。”** 最大似然梯度是 $\mathbb E_{p_d}[\nabla E]-\mathbb E_{p_\theta}[\nabla E]$，负相来自 $\nabla\log Z$。去掉负相后，模型可以通过降低训练点能量来无限改善训练目标（连续模型中可形成 Dirac 尖峰或使 $Z$ 无界），却不保证覆盖数据分布或归一化。反例：在两态模型中只做正相会使 $a$ 一直减小，$p_\theta(1)\to1$，即使数据中还有概率在 $x=0$ 也不受惩罚（除非把 $x=0$ 的 NLL 纳入）；在连续模型里，能量在训练点无限下降可导致密度奇异/过拟合。
3. **“对比散度（CD）就是精确最大似然。”** CD 从数据初始化并只走 $k$ 步，用截断链末端近似 $p_\theta$，因此不是精确梯度；其偏差随 $k$、权重尺度、数据流形变化，不是简单“多走几步就无偏”。$k=1$ 的 RBM 训练可能工作良好，但那是近似目标/正则化与架构共同作用的结果；不能把 CD 更新当作精确 MLE 的理论保证。持久链、回放缓冲、并行 tempering 等只是不同的近似方案，各有偏差与成本。
4. **“Hopfield 网络容量随神经元数指数增长，可以存 $2^N$ 个模式。”** 经典成对 Hopfield 的容量是 $O(N)$，典型临界约 $0.14N$（依赖更新规则与错误率），因为随机模式间的串扰方差约为 $P/N$，当 $P$ 超过常数倍 $N$ 时信号被噪声淹没。现代连续 Hopfield 在模式分离、适当 $\beta$ 等条件下可达到指数级容量（Ramsauer 等的结果），但这不是经典模型的容量，也不是对任意相关模式无条件成立。“现代”与“经典”不能混为一谈。
5. **“现代 Hopfield 更新就是 Transformer 注意力，所以二者完全等价。”** 在键和值共享、单头、无额外投影/掩码/位置编码/MLP 的特定设置下，一步更新公式与 softmax 注意力同形；但 Transformer 有学习的 $W_Q,W_K,W_V$、多头拼接、因果/填充掩码、位置编码、残差与前馈层，且键值随输入动态变化。能量下降/检索收敛保证也是针对现代 Hopfield 的特定能量和固定点迭代，不能直接套到完整 Transformer 的前向传播上。这是一个“形式结构对应”，不是模型级等价。
6. **“同步更新也会严格降低 Hopfield 能量。”** 反例：$N=2$、$W_{12}=W_{21}=1$、无偏置的状态 $(1,-1)$ 与 $(-1,1)$ 构成同步更新周期，能量都为 $1$ 不下降。能量下降证明依赖异步翻转及对称/零对角条件；若权重不对称、同步更新或存在自适应阈值，系统可能出现周期或混沌，不能假定收敛到固定点。
7. **“score matching 学到 score 就等于得到归一化密度 $p_\theta$，所以能量模型训练很简单。”** Score matching 消除了对 $Z$ 的显式依赖，但只学 $\nabla_x\log p$；从 score 恢复归一化密度需要积分/求解（例如解 ODE 求散度）或做归一化估计；采样仍需 Langevin/扩散过程，混合与离散化问题仍在。并且显式 score matching 需计算 $\nabla\cdot s_\theta$（高维昂贵），去噪 score matching 虽避免显式散度但引入噪声条件与多尺度设计。Score matching 不保证能量对 $\theta$ 的可识别性，也不能直接给 $\log Z$。
8. **“扩散模型就是一种（静态）能量模型，所以二者训练可以互换。”** 扩散的前向过程是预设的噪声链，模型学习的是时间条件噪声/score；其目标（ELBO 或去噪回归）与静态 EBM 的 MLE+负相不同，采样用反向链/ODE 而非直接 MCMC，似然通过 ELBO 下界而非显式 $\log Z$。二者通过 $s=-\nabla E$ 与多尺度 score 建立联系，但训练、采样与评估不可简单互换；详见 [扩散模型与流匹配](topic:fnd.dl.diffusion) 与本单元的比较表。
9. **“Langevin 采样只要步长小就无偏。”** 离散 Langevin 即使梯度精确，也有离散化偏差：对一维高斯 $\mathcal N(0,\sigma^2)$，平稳方差为 $\sigma^2/(1-\eta/(4\sigma^2))$，取 $\sigma^2=1,\eta=0.1$ 得 $1.0256$，比真实值大 $2.56\%$；且步长太小会增大混合时间，多峰分布还有局部陷阱。需要 Metropolis 校正、退火、多链/回放或更精确积分器，并监控链的混合（有效样本量、跨链差异等）。
10. **“能量模型没有归一化常数问题，因为 $Z$ 可以忽略。”** 对 $\log p(x)$ 的梯度/score，$Z$ 确实消失；但对概率值、似然评估、采样归一化与最大似然训练，$Z$ 不可忽略。正是在训练负相中，$Z$ 以模型期望出现，导致高维 EBM 的困难；score matching 是绕开它的替代，而非证明它无关紧要。

## 研究前沿与开放问题

EBM/Hopfield 的经典数学已较成熟，2024 年后的主要活跃问题是如何把“能量/score 视角”与大规模连续生成、多尺度建模和注意力架构接起来。以下使用来源库中 2024 年后的工作，并明确其类型：

- **扩散、score 与流匹配的统一视角。** [A Unified Measure-Theoretic View of Diffusion, Score-Based, and Flow Matching Generative Models](source:unified-diffusion-view-2026)（2026，arXiv 预印本）与 [Geometry and Stochastic Analysis of Flow and Diffusion Models](source:mirafzali-2026-diffusion-survey)（2026，arXiv 预印本综述）从测度论/随机分析角度统一扩散、score 与流匹配，把 score / 能量梯度 / 速度场放在同一概率路径框架内。它们与 [Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024，arXiv 预印本技术指南）一起，说明现代连续生成模型在很大程度上是“学习能量/score 场并沿概率路径采样”的不同参数化。**这些是预印本或综述，统一框架的定理假设、离散数据适用性与跨规模预测仍需同行评议与复现验证**；对本单元的具体含义是：静态 EBM 的 $\nabla\log p=-\nabla E$ 与扩散的多尺度 score 是同一数学对象的不同时间/尺度形式，但训练目标与采样仍不同。
- **从大规模生成模型回看 EBM 的角色。** 2024 年在高分辨率图像生成上取得规模化的代表工作（如 [Scaling Rectified Flow Transformers](source:sd3-2024)，ICML 2024 同行评议）使用的是连续流/扩散与潜空间自编码器，而非静态 EBM 的 MLE+MCMC 训练；但这并不意味着能量/score 视角无关：去噪目标本质上学习 score（= 负能量梯度），引导、条件 score 修正与能量加权都可以在 score 框架中表述。开放问题：能否设计无需昂贵 MCMC 的、可扩展到高维图像/视频的显式能量模型？静态能量与多尺度/时间依赖能量的表达能力与训练稳定性如何定量比较？
- **Hopfield–注意力联系与记忆/检索。** [Hopfield Networks is All You Need](source:ramsauer-2020-hopfield)（ICLR 2021，同行评议；发表早于 2024 年，但仍是现代 Hopfield 的核心来源）把经典 Hopfield 推广为连续能量与 softmax 更新，并建立与注意力的形式联系。2024 年后 Transformer 的规模与记忆研究继续发展（本来源库的相关工作主要从注意力/架构单元讨论）；开放问题包括：现代 Hopfield 的容量/收敛定理在相关模式、有限 $\beta$、多头投影与训练动态下如何推广？如何把能量下降的检索保证与注意力的学习表示结合起来？这些问题的严格理论仍不完整。

**开放问题总括：** (1) 如何在高维连续空间中得到既灵活又可训练的静态能量模型，并避免 MCMC 混合与配分函数估计的瓶颈？(2) score matching、去噪 score matching 与扩散目标之间是否存在统一的误差/样本复杂度理论，指导噪声尺度与目标加权？(3) 现代 Hopfield 与 Transformer 注意力的形式对应能否推广到完整架构（多头、投影、因果掩码、位置编码），并带来可证明的容量/检索收益？(4) 能量模型、扩散模型与流模型的似然、采样质量、覆盖与计算成本能否在同一框架下量化权衡？(5) 对离散/多模态数据，能量/score 模型如何与 token 化、自回归目标兼容？阅读这些方向时需区分教材级结论、同行评议结果与 2024–2026 年预印本的未定主张。

## 自测与面试追问

1. **推导题：从 Boltzmann 分布推导能量模型的最大似然梯度，并解释正相/负相；为什么“只压数据能量”不够？**  
   *答案要点*：$\ell=\mathbb E_{p_d}[E]+\log Z$，$\nabla\log Z=-\mathbb E_{p_\theta}[\nabla E]$（对 $Z=\int e^{-E}$ 求导），所以 $\nabla\ell=\mathbb E_{p_d}[\nabla E]-\mathbb E_{p_\theta}[\nabla E]$。正相降低数据能量，负相提高模型当前样本的能量，二者在 $p_\theta=p_d$ 平衡；去掉负相不再是 MLE 梯度，可能把能量/概率质量退化到训练点。需要有限 $Z$ 与可交换积分/求导条件。
2. **计算题：RBM $W=(1,-0.5)$、$b=c=0$，数据 $v=(1,0)$，求 $p(h=1|v)$、均值场重构 $v$ 的条件期望，并写出一个 CD-1 权重更新方向。**  
   *答案要点*：$p(h=1|v)=\sigma(1)\approx0.7311$；重构 $\mathbb E[v]\approx(0.6690,0.4105)$；$p(h=1|v_{\mathrm{recon}})=\sigma(0.6690-0.5\times0.4105)\approx0.6139$；正相 $(v_1h,v_2h)=(0.7311,0)$，负相 $(0.6690\times0.6139,0.4105\times0.6139)\approx(0.4107,0.2520)$，故 $\Delta W\approx\eta(0.3204,-0.2520)$（均值场近似；真实 CD 需采样）。说明 CD-1 有偏。
3. **推导/反例题：证明经典 Hopfield 异步翻转使能量不增，并给出同步更新不下降的反例；其存储容量为何是 $O(N)$？**  
   *答案要点*：$\Delta E=-(s_i'-s_i)(h_i-\theta_i)$，利用 $W$ 对称；翻转时两项同号，故 $\Delta E<0$，否则不变；有限状态收敛到局部极小点。同步反例 $N=2$、$W_{12}=W_{21}=1$、无偏置的 $(1,-1)\leftrightarrow(-1,1)$ 二周期，能量均为 1。随机模式串扰方差约 $P/N$，信号为 1，故 $P=O(N)$，临界约 $0.14N$；不是指数容量（指数容量属现代连续 Hopfield 在分离条件下的结果）。
4. **概念/推导题：写出并解释现代 Hopfield 的能量与更新规则，说明它与单头注意力的对应以及为什么不是“Transformer 等价”。**  
   *答案要点*：$E(\xi)=-\beta^{-1}\log\sum_i e^{\beta x_i^\top\xi}+\frac12\|\xi\|^2$，梯度为零给出 $\xi=X^\top\operatorname{softmax}(\beta X\xi)$；当 $q=\xi$、$K=V=X$、缩放为 $\beta$ 时与单头注意力输出同形，$\beta$ 控制检索硬度。边界：现代 Hopfield 是共享键值模式与固定点迭代；Transformer 有独立 $W_Q,W_K,W_V$、多头、掩码、位置编码、MLP 与残差，键值随输入动态变化，能量下降/容量结果不能直接套到完整架构。手算 $x_1=(1,0),x_2=(0,1),\beta=1$ 得权重 $(0.7311,0.2689)$、更新 $(0.7311,0.2689)$、能量从 $-0.8133$ 到 $-0.9163$。
5. **应用/比较题：EBM 的 MLE+MCMC、score matching/去噪 score matching 与扩散模型之间是什么关系？如果要在高维图像上训练显式 EBM，你会遇到哪些核心困难、会怎样诊断？**  
   *答案要点*：三者都围绕 $s=-\nabla E$：EBM 需负相约 $Z$；score matching 用分部积分避开 $Z$ 但需散度迹或去噪多尺度；扩散是预设有前向加噪的时间依赖 score/去噪目标与反向采样，ELBO 可给似然下界。高维显式 EBM 困难：配分函数不可解、MCMC 混合慢/离散化偏差、能量缩放与训练稳定性、评估似然难；诊断包括监控正负相能量差、MCMC 样本质量/混合（有效样本量、跨链差异）、能量尺度与梯度稳定性、与基准生成模型比较样本质量与覆盖，并区分训练偏差与采样偏差。

## 参考资料与覆盖检查

- Yann LeCun 等，*A Tutorial on Energy-Based Learning*（2006）：能量模型、损失、正负相与结构化预测的统一教程 [lecun-2006-ebm](source:lecun-2006-ebm)。
- John J. Hopfield，*Neural networks and physical systems with emergent collective computational abilities*（PNAS 1982）：能量函数、异步动力学与联想记忆 [hopfield-1982](source:hopfield-1982)。
- Geoffrey E. Hinton、Simon Osindero 与 Yee-Whye Teh，*A fast learning algorithm for deep belief nets*（Neural Computation 2006）：RBM、对比散度与分层训练 [hinton-2006-rbm](source:hinton-2006-rbm)。
- Hubert Ramsauer 等，*Hopfield Networks is All You Need*（ICLR 2021）：现代连续 Hopfield、指数容量与注意力等价关系 [ramsauer-2020-hopfield](source:ramsauer-2020-hopfield)。
- Yilun Du 与 Igor Mordatch，*Implicit Generation and Generalization in Energy-Based Models*（NeurIPS 2019）：Langevin MCMC 与隐式 EBM 训练 [du-2019-ebm](source:du-2019-ebm)。
- Yang Song 与 Stefano Ermon，*Generative Modeling by Estimating Gradients of the Data Distribution*（NeurIPS 2019）与 Jonathan Ho 等，*Denoising Diffusion Probabilistic Models*（NeurIPS 2020）：去噪 score matching/NCSN 与扩散模型背景 [song-2019-ncsn](source:song-2019-ncsn)、[ddpm-2020](source:ddpm-2020)；2024–2026 统一视角预印本 [unified-diffusion-view-2026](source:unified-diffusion-view-2026)、[mirafzali-2026-diffusion-survey](source:mirafzali-2026-diffusion-survey)。

**覆盖检查。** 本单元覆盖知识数据要点：① 能量函数、配分函数与 Boltzmann 分布——见“严格定义”与最大熵/梯度推导、手算 1；② 对比散度、受限 Boltzmann 机与训练困难——见“推导 3”、CD 伪代码与误区 2、3；③ Hopfield 网络、能量极小点与记忆容量——见“推导 4”、手算 3 与反例；④ 现代 Hopfield、注意力与能量视角——见“推导 5”、手算 4 与比较表；⑤ 与 score-based/diffusion 模型的统一与差异——见“推导 6”、比较表与误区 7、8。与相邻单元的边界：一般的 MCMC/采样算法（Metropolis–Hastings、Gibbs、混合与诊断）在 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc)；一般变分推断在 [变分推断](unit:fnd.ml.bayes.vi)；扩散的 ELBO、score SDE、采样器与条件引导在 [扩散模型与流匹配](topic:fnd.dl.diffusion) 及其单元 [前向与目标](unit:fnd.dl.diffusion.forward)、[分数匹配与 score SDE](unit:fnd.dl.diffusion.score)、[采样](unit:fnd.dl.diffusion.sampling)；精确似然与可逆流在 [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)；注意力计算细节在 [注意力机制](topic:core.arch.attention)。完成本单元后，建议用两态例子和 Hopfield 四神经元例子核对能量/梯度数字，再按主题页进入 EBM 与扩散主题的交界阅读。
