---
uid: fnd.math.information.geometry
kind: unit
title: 信息几何、Fisher 信息与自然梯度
description: 将概率分布族视为统计流形，用 Fisher–Rao 度量连接 KL 的局部二次展开，推导自然梯度的参数化不变性与镜像下降的 Bregman 几何，并说明其在策略梯度、变分推断与扩散模型中的应用。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要信息几何：从参数坐标到分布空间

在单元 3 中，softmax 分类器的 logits 有一个平移自由度：给所有 logits 加上同一个常数，概率分布完全不变。如果只把参数当作欧氏空间中的坐标做梯度下降，那么“朝哪个方向下降”就依赖你怎样参数化：用 logit $\theta$、用概率 $p$、或用对数几率，欧氏梯度给出的更新方向和步长都不同。可我们真正关心的是**概率分布** $p_\theta$ 的变化，而不是某组坐标的变化。

信息几何把分布族 $\{p_\theta\}$ 本身看作一个曲面（统计流形），并用 Fisher 信息矩阵作为这个曲面上的黎曼度量。KL 散度在参数小扰动下表现为

$$
D_{\mathrm{KL}}(p_\theta\|p_{\theta+d\theta})
=\frac12\,d\theta^\top G(\theta)\,d\theta+O(\|d\theta\|^3),
$$

其中 $G(\theta)$ 就是 Fisher 矩阵。于是“KL 小的方向”就是“在分布空间中距离近的方向”；在这个度量下最陡的下降方向不是欧氏梯度 $\nabla L$，而是**自然梯度** $\tilde\nabla L=G^{-1}\nabla L$。自然梯度在重参数化下按协变方式变换，因此沿着分布族的内在几何下降，而不是沿着某组坐标的欧氏几何下降。

更一般地，任何凸函数 $F$ 都通过 Bregman 散度 $B_F(x\|y)=F(x)-F(y)-\nabla F(y)^\top(x-y)$ 定义一种“非对称的距离”；在单纯形上取 $F$ 为负熵，Bregman 散度就是 KL 散度，由它导出的镜像下降（mirror descent）给出指数加权/乘法权重更新。指数族中，自然梯度与对偶势函数 $A^*$ 下的镜像下降在小步长极限下一致，因此信息几何、凸分析与优化算法被统一到一个框架中。

需要明确本单元与 [参数估计](unit:fnd.math.probability.estimation) 的边界：Fisher 信息作为极大似然估计方差下界、Cramér–Rao 界的推导已在概率单元完成，本单元不重复；这里关注的是 **Fisher 矩阵作为度量的几何结构**、由它导出的自然梯度与镜像下降，以及这些结构在策略梯度、变分推断与扩散模型中的作用。

学完本单元，你应能：

- 定义统计流形与 Fisher–Rao 度量，写出 Bernoulli、softmax、高斯与指数族的 Fisher 矩阵，并识别参数化奇异/冗余方向；
- 从 Taylor 展开推导 KL 的局部二次近似 $\mathrm{KL}\approx\frac12 d\theta^\top G d\theta$，说明为何它是局部度量而不是全局距离；
- 推导自然梯度的最陡下降性质与重参数化不变性，比较自然梯度、Gauss–Newton、K-FAC、Adam 与镜像下降的代价和适用条件；
- 用 Bregman 散度导出镜像下降与指数加权更新，说明指数族对偶坐标下它与自然梯度的关系；
- 说明 Fisher 几何在策略梯度/TRPO、变分推断与扩散模型 score 匹配中的联系，并辨认“自然梯度总是更好”“Fisher 总是正定”“镜像下降等于自然梯度”等误区。

先修：[KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 的 KL 与凸性；[最大熵原理与指数族](unit:fnd.math.information.maxent-softmax) 的指数族、配分函数 $A(\theta)$ 与对数配分函数；[参数估计](unit:fnd.math.probability.estimation) 中的 Fisher 信息背景；[约束优化](unit:fnd.math.calculus.constrained) 中的拉格朗日乘子。若对凸函数与 Bregman 散度不熟，可先复习 [泰勒展开与凸性](unit:fnd.math.calculus.taylor-convex)。

## 定义、符号与假设

设 $\Theta\subseteq\mathbb{R}^d$ 为开参数域，$\mathcal M=\{p_\theta:\theta\in\Theta\}$ 是一族定义在同一可测空间上的概率密度（或概率质量函数）。假设：
1. 对每个 $\theta$，$p_\theta(x)>0$ 在共同支撑上，且支撑不随 $\theta$ 改变（避免边界项）；
2. $\ell_\theta(x)=\ln p_\theta(x)$ 对 $\theta$ 可微，且可在积分号下求导（通常由控制收敛/可积导数保证）；
3. 参数化至少局部可识别：若 $p_\theta=p_{\theta'}$ 在 $\theta$ 的邻域内则 $\theta=\theta'$；若存在冗余参数，Fisher 矩阵奇异，需要在商空间或约束子空间上工作。

**定义（统计流形与切空间）。** 把 $\theta$ 看作流形 $\mathcal M$ 的局部坐标，$\partial_i=\partial/\partial\theta^i$ 对应的切向量 $\partial_i p_\theta$ 张成切空间 $T_\theta\mathcal M$（维数 $\le d$，可识别时为 $d$）。若参数化可识别且正则，$\mathcal M$ 是 $d$ 维光滑流形。

**定义（Fisher–Rao 度量）。** 在坐标 $\theta$ 下，Fisher 信息矩阵（度量张量）为

$$
g_{ij}(\theta)
=\mathbb{E}_{X\sim p_\theta}\big[\partial_i\ell_\theta(X)\,\partial_j\ell_\theta(X)\big]
=-\mathbb{E}_{p_\theta}\big[\partial_i\partial_j\ell_\theta(X)\big],
$$

其中第二个等式依赖正则性条件（支撑固定、可交换求导与积分）。线元为

$$
ds^2=\sum_{i,j}g_{ij}(\theta)\,d\theta^i\,d\theta^j=d\theta^\top G(\theta)\,d\theta.
$$

$g_{ij}$ 对称半正定；在可识别正则参数化下正定。Fisher–Rao 距离是两点间曲线长度的下确界：

$$
d_{\mathrm{FR}}(p_\theta,p_{\theta'})
=\inf_{\gamma:\gamma(0)=\theta,\gamma(1)=\theta'}\int_0^1\sqrt{\dot\gamma(t)^\top G(\gamma(t))\dot\gamma(t)}\,dt.
$$

注意它一般不等于 $\sqrt{2\,\mathrm{KL}(p_\theta\|p_{\theta'})}$；后者只是局部一阶近似，全局并不满足三角不等式（KL 不是距离）。Fisher–Rao 距离是真正的度量（在适当正则性与可识别条件下），但计算通常需要测地线，除少数族（如 Bernoulli/高斯）外没有闭式。

**定义（Bregman 散度）。** 设 $\mathcal X\subseteq\mathbb{R}^d$ 为凸集，$F:\mathcal X\to\mathbb{R}$ 为严格凸、可微函数。Bregman 散度定义为

$$
B_F(x\|y)=F(x)-F(y)-\nabla F(y)^\top(x-y).
$$

由凸性 $B_F(x\|y)\ge0$，且等号当且仅当 $x=y$；它一般不对称，也不满足三角不等式；对固定 $y$，$B_F(\cdot\|y)$ 关于 $x$ 是凸的。局部地，

$$
B_F(y+\delta\|y)=\frac12\delta^\top\nabla^2F(y)\delta+O(\|\delta\|^3),
$$

因此 $F$ 的 Hessian 定义了局部度量，而 Bregman 散度是其全局（非对称）推广。常见例子：$F(x)=\frac12\|x\|^2$ 给出 $\frac12\|x-y\|^2$；在单纯形上 $F(p)=\sum_i p_i\ln p_i$ 给出 $B_F(p\|q)=\sum_i p_i\ln(p_i/q_i)=\mathrm{KL}(p\|q)$；$F(x)=-\ln x$ 给出 Itakura–Saito 型散度 $x/y-\ln(x/y)-1$。

**定义（自然梯度）。** 给定损失 $L(\theta)$，其欧氏梯度为 $g=\nabla_\theta L$。在度量 $G(\theta)$ 下的黎曼梯度/自然梯度为

$$
\tilde\nabla_\theta L(\theta)=G(\theta)^{-1}\nabla_\theta L(\theta),
$$

更新为 $\theta_{t+1}=\theta_t-\eta\,G(\theta_t)^{-1}\nabla L(\theta_t)$（$G$ 奇异时用阻尼 $G+\lambda I$、伪逆或在约束子空间上求解）。

**定义（镜像下降）。** 在凸集 $\mathcal X$ 上，给定势函数 $F$ 与步长 $\eta>0$，镜像下降（近端形式）为

$$
x_{t+1}=\arg\min_{x\in\mathcal X}\left\{\eta\langle g_t,x\rangle+B_F(x\|x_t)\right\},
\qquad g_t\in\partial L(x_t),
$$

在线性损失 $L(x)=\langle g_t,x\rangle$ 时它是精确的；对一般凸 $L$ 可用 $g_t$ 作为次梯度。其镜像映射是 $\nabla F$，在镜像空间做梯度步再映射回来；因此得名。

| 分布族 / 参数化 | Fisher 矩阵 $G(\theta)$ | 备注 |
| --- | --- | --- |
| Bernoulli，logit $\theta=\ln\frac{p}{1-p}$ | $p(1-p)$ | 一维；$p=\sigma(\theta)$；双曲正割型度量 |
| 类别分布，logits $z\in\mathbb{R}^K$ | $\operatorname{diag}(p)-pp^\top$ | 秩 $K-1$，零空间为 $\mathbf 1$；softmax 平移冗余 |
| 类别分布，固定参考类 $z_K=0$ | 取上述矩阵的主子块（$K-1$ 维） | 在可识别坐标下正定 |
| 高斯 $\mathcal N(\mu,\sigma^2)$，参数 $(\mu,\sigma)$ | $\operatorname{diag}(1/\sigma^2,\,2/\sigma^2)$ | 对角阵；均值与标准差正交 |
| 高斯，参数 $(\mu,v)$，$v=\sigma^2$ | $\operatorname{diag}(1/v,\,1/(2v^2))$ | 由 $(\mu,\sigma)$ 坐标变换得到 |
| 指数族 $p_\theta\propto e^{\theta^\top T(x)}$ | $\nabla^2 A(\theta)=\operatorname{Cov}_\theta(T)$ | $A$ 为对数配分函数；均值坐标下为 $\nabla^2 A^*(\mu)$ |
| 指数族，均值坐标 $\mu=\nabla A(\theta)$ | $\operatorname{Cov}_\theta(T)^{-1}=\nabla^2 A^*(\mu)$ | $A^*$ 为 Legendre 对偶 |
| 非可识别参数化/过参数化网络 | 半正定、常奇异 | 零方向对应不改变分布的参数变化；需阻尼或约化 |

## 推导：KL 局部展开、自然梯度不变性与 Bregman 几何

### 1. KL 的局部二次展开为什么是 Fisher 度量

记 $\ell_\theta(x)=\ln p_\theta(x)$，对 $\theta$ 在 $d\theta$ 处做二阶 Taylor 展开（假设三阶余项可控）：

$$
\ell_{\theta+d\theta}(x)
=\ell_\theta(x)+d\theta^i\partial_i\ell_\theta(x)
+\frac12 d\theta^i d\theta^j\partial_i\partial_j\ell_\theta(x)
+O(\|d\theta\|^3),
$$

其中对 $i,j$ 使用求和约定。于是

$$
\begin{aligned}
D_{\mathrm{KL}}(p_\theta\|p_{\theta+d\theta})
&=\mathbb{E}_{p_\theta}\big[\ell_\theta(X)-\ell_{\theta+d\theta}(X)\big]\\
&=-d\theta^i\,\mathbb{E}_{p_\theta}[\partial_i\ell_\theta(X)]
-\frac12 d\theta^i d\theta^j\,\mathbb{E}_{p_\theta}[\partial_i\partial_j\ell_\theta(X)]
+O(\|d\theta\|^3).
\end{aligned}
$$

在正则条件下，对 $\int p_\theta(x)dx=1$ 关于 $\theta^i$ 求导得

$$
\mathbb{E}_{p_\theta}[\partial_i\ell_\theta(X)]=\partial_i\int p_\theta(x)dx=0,
$$

再求导得 $\mathbb{E}[\partial_i\partial_j\ell_\theta]+\mathbb{E}[\partial_i\ell_\theta\partial_j\ell_\theta]=0$，即

$$
\mathbb{E}_{p_\theta}[\partial_i\partial_j\ell_\theta(X)]
=-\mathbb{E}_{p_\theta}[\partial_i\ell_\theta(X)\partial_j\ell_\theta(X)]
=-g_{ij}(\theta).
$$

代回得到

$$
D_{\mathrm{KL}}(p_\theta\|p_{\theta+d\theta})
=\frac12 d\theta^\top G(\theta)d\theta+O(\|d\theta\|^3).
$$

对反向 KL $D_{\mathrm{KL}}(p_{\theta+d\theta}\|p_\theta)$，把展开点换到 $\theta+d\theta$，前二阶项相同，三阶项符号不同；因此两者在二阶意义下都给出同一个对称二次型，但全局不对称。这也说明为什么局部可以把 $\sqrt{2\mathrm{KL}}$ 当作距离（一阶近似 Fisher–Rao 距离），但全局不能把 KL 当度量。**条件很重要**：若分布支撑随 $\theta$ 变化（如均匀分布 $[0,\theta]$）、边界处密度不光滑、或参数化不识别，交换求导与积分可能失败，Fisher 矩阵奇异或公式不再成立。

### 2. 自然梯度是最陡下降方向

设我们要在当前 $\theta$ 附近选择一个位移 $\delta$，使损失的一阶下降尽量大，同时限制在度量 $G$ 下的步长不超过 $\epsilon$。优化问题为

$$
\min_{\delta}\ \nabla L(\theta)^\top\delta
\quad\text{s.t.}\quad
\frac12\delta^\top G\delta\le\frac{\epsilon^2}{2}.
$$

用拉格朗日乘子：$\nabla L+\lambda G\delta=0\Rightarrow \delta=-\lambda^{-1}G^{-1}\nabla L$。代入约束得 $\lambda^{-1}=\epsilon/\sqrt{\nabla L^\top G^{-1}\nabla L}$，因此最陡下降方向为

$$
\delta^\star\propto -G^{-1}\nabla L(\theta).
$$

与欧氏情形 $G=I$ 的 $-\nabla L$ 相比，自然梯度先用 $G^{-1}$ 重新加权：在 Fisher 度量大的方向（分布变化敏感的方向）缩小步长，在度量小的方向放大步长。若把步长写成 $-\eta G^{-1}\nabla L$，它等价于解

$$
\theta_{t+1}=\arg\min_{\theta'}\left\{\nabla L(\theta_t)^\top(\theta'-\theta_t)
+\frac{1}{2\eta}(\theta'-\theta_t)^\top G(\theta_t)(\theta'-\theta_t)\right\},
$$

这与“在 KL 球 $D_{\mathrm{KL}}(p_{\theta_t}\|p_{\theta'})\le\delta$ 内最小化线性化损失”在二阶近似下等价（因为 KL 的局部二次型就是 $\frac12\Delta^\top G\Delta$）。信赖域策略优化（TRPO）正是直接使用 KL 约束，而不是参数欧氏距离；具体策略梯度算法见 [TRPO](unit:core.rl.algorithms.trpo)。

### 3. 自然梯度的重参数化不变性

考虑一一光滑重参数化 $\phi\mapsto\theta(\phi)$，记 Jacobian $J^i_a=\partial\theta^i/\partial\phi^a$（矩阵 $J=\partial\theta/\partial\phi$）。度量张量的变换法则是

$$
G_\phi(\phi)=J^\top G_\theta(\theta(\phi))J,
\qquad (G_\phi)_{ab}=\sum_{i,j}J^i_a g_{ij}J^j_b.
$$

损失函数的梯度按链式法则变换为

$$
\nabla_\phi L=J^\top\nabla_\theta L.
$$

因此自然梯度在 $\phi$ 坐标下为

$$
G_\phi^{-1}\nabla_\phi L
=(J^\top G_\theta J)^{-1}J^\top\nabla_\theta L
=J^{-1}G_\theta^{-1}\nabla_\theta L.
$$

而参数位移的坐标变换是 $d\phi=J^{-1}d\theta$，所以自然梯度对应的**分布空间中的方向**在重参数化下保持不变。普通欧氏梯度不满足这个性质：在 $\theta$ 坐标下是 $-\nabla_\theta L$，在 $\phi$ 坐标下是 $-J^\top\nabla_\theta L$，两者对应的分布变化不同（除非 $J$ 是正交/常数缩放且与 $G$ 相容）。例如同一个 Bernoulli 族，用 logit $\theta$ 与用概率 $p$ 做欧氏梯度下降，得到的分布轨迹不同；用 Fisher 自然梯度，二者在连续时间极限下描述同一条分布轨迹（步长需按度量换算）。

**边界说明。** 上述不变性对**连续时间梯度流** $\dot\theta=-G^{-1}\nabla L$ 或无穷小步长成立；对离散大步长，重参数化后的显式欧拉步长因 $O(\eta^2)$ 项不完全相同，需要配合线搜索、信赖域或 KL 约束来控制。自然梯度也不等于“任意预条件矩阵的梯度下降”：只有在 $G$ 是 Fisher 度量（或与之成比例/良定义的近似）时才有上述分布几何解释。

### 4. Bregman 散度与镜像下降

对严格凸 $F$，由一阶凸性 $F(x)\ge F(y)+\nabla F(y)^\top(x-y)$，故 $B_F(x\|y)\ge0$。镜像下降更新

$$
x_{t+1}=\arg\min_{x\in\mathcal X}\big\{\eta\langle g_t,x\rangle+B_F(x\|x_t)\big\}
$$

的一阶最优条件（无约束时）为

$$
\eta g_t+\nabla F(x_{t+1})-\nabla F(x_t)=0
\quad\Longleftrightarrow\quad
\nabla F(x_{t+1})=\nabla F(x_t)-\eta g_t.
$$

也就是说，它在“镜像坐标” $z=\nabla F(x)$ 中做普通梯度下降，再通过 $(\nabla F)^{-1}$ 映回原空间；当约束集合 $\mathcal X$ 非平凡时，需要对 $\nabla F(x_t)-\eta g_t$ 做 Bregman 投影（等价于在约束下求解上式）。

**单纯形上的指数加权。** 取 $\mathcal X=\Delta_{K-1}$、$F(p)=\sum_{i=1}^K p_i\ln p_i$（$F$ 在相对内部严格凸，Hessian 为 $\operatorname{diag}(1/p_i)$），则

$$
B_F(p\|q)=\sum_i p_i\ln p_i-\sum_i q_i\ln q_i-\sum_i(\ln q_i+1)(p_i-q_i)
=\sum_i p_i\ln\frac{p_i}{q_i}=\mathrm{KL}(p\|q).
$$

在单纯形约束下引入归一化乘子 $\lambda$，对 $\eta g_{t,i}+\ln p_i-\ln q_i+1+\lambda=0$ 求解，得

$$
p_{t+1,i}=\frac{q_i\exp(-\eta g_{t,i})}{\sum_j q_j\exp(-\eta g_{t,j})},
\qquad q=p_t.
$$

这正是乘法权重/指数梯度（exponentiated gradient）更新。它自动保持非负与归一化，适合词表/策略等单纯形问题；计算量每步 $O(K)$，通常在对数空间用 log-sum-exp 实现以避免下溢。对凸 Lipschitz 损失与有界梯度，在适当步长下经典 regret 为 $O(\sqrt{T\log K}\,G)$ 量级（平均 regret $O(G\sqrt{\log K/T})$）；对非凸或重尾梯度没有同样的保证。更一般的 $\mathcal X$（如正定矩阵锥、$\ell_2$ 球）可选择不同的 $F$（如 $-\ln\det$、$\frac12\|x\|^2$）得到不同的镜像下降实例。

### 5. 指数族：自然梯度与镜像下降的对偶关系

对指数族 $p_\theta(x)=\exp(\theta^\top T(x)-A(\theta))$，均值参数 $\mu=\nabla A(\theta)=\mathbb{E}_{p_\theta}[T(X)]$，Fisher 度量为 $G_\theta=\nabla^2A(\theta)=\operatorname{Cov}_\theta(T)$。其 Legendre 对偶 $A^*(\mu)=\sup_\theta\{\theta^\top\mu-A(\theta)\}$ 满足 $\nabla A^*(\mu)=\theta$、$\nabla^2A^*(\mu)=G_\theta^{-1}$。对 $p_\theta,p_{\theta'}$ 计算 KL：

$$
\begin{aligned}
D_{\mathrm{KL}}(p_\theta\|p_{\theta'})
&=\mathbb{E}_{p_\theta}\big[(\theta-\theta')^\top T-A(\theta)+A(\theta')\big]\\
&=(\theta-\theta')^\top\mu-A(\theta)+A(\theta')\\
&=A(\theta')-A(\theta)-\mu^\top(\theta'-\theta)\\
&=B_A(\theta'\|\theta),
\end{aligned}
$$

同理可验证 $D_{\mathrm{KL}}(p_\theta\|p_{\theta'})=B_{A^*}(\mu\|\mu')$。因此指数族中 KL 本身就是配分函数的 Bregman 散度；在均值坐标 $\mu$ 下，若以 $F=A^*$ 做镜像下降，其一阶近似为

$$
\mu_{t+1}\approx\mu_t-\eta\,(\nabla^2A^*(\mu_t))^{-1}\nabla_\mu L(\mu_t),
$$

这正是均值坐标下的 Fisher 自然梯度。换句话说，**指数族的自然梯度是 Bregman 几何在 $F=A$（或对偶 $F=A^*$）下的镜像下降的连续时间/小步长版本**。镜像下降更一般：它不要求目标是统计似然，也不要求 $F$ 来自配分函数。

## 算法流程：自然梯度、K-FAC 与镜像下降

自然梯度在深度模型中不能总是显式构造 $d\times d$ 的 Fisher 矩阵（参数量可达 $10^8$–$10^{11}$）。实践有三种近似：对角/块对角近似、K-FAC/Kronecker 分解、以及矩阵自由共轭梯度（用 Fisher-向量积求解线性系统）。下面给出带阻尼与信赖域思想的通用流程：

```text
输入: 初始参数 θ_0, 损失 L(θ), 步数 T, 步长 η, 阻尼 λ > 0
输出: 参数序列 θ_T
for t = 0 .. T-1:
    g ← ∇_θ L(θ_t)                     // 小批量或全量梯度
    G ← FisherApprox(θ_t, batch)         // 精确/经验Fisher, 对角, 块对角或 K-FAC
    d ← solve((G + λ I) d = g)           // 共轭梯度或利用 Kronecker 因子求逆
    if KL(p_{θ_t} || p_{θ_t - η d}) > δ: // 可选信赖域
        用线搜索缩小 η
    θ_{t+1} ← θ_t - η d
return θ_T
```

**复杂度。** 显式构造 $G\in\mathbb{R}^{d\times d}$ 需要 $O(d^2)$ 内存与 $O(d^2)$ 的每样本外积计算；直接解线性系统 $O(d^3)$。用 Fisher-向量积（对每个参数块做 JVP/VJP，见 [矩阵微积分与自动微分](unit:fnd.math.linear.matrix-calculus)）配合共轭梯度，每步内存 $O(d)$、每次迭代需要 $O(d)$ 级向量计算与若干次乘积；K-FAC 对每层用激活协方差与梯度协方差的 Kronecker 积近似 Fisher，把每层求解降到较小矩阵的逆，显著降低代价但引入近似误差。经验 Fisher $\frac1n\sum_i\nabla\ell(x_i)\nabla\ell(x_i)^\top$ 只使用实际采样标签，计算便宜但在模型错配/小批量时与真实 Fisher（对 $y\sim p_\theta$ 取期望）有偏；Martens 的综述详细讨论了这些近似与对称性、分布外行为（[Martens, 2020](source:martens-2020-natural-gradient)）。

**镜像下降流程（单纯形示例）。**

```text
输入: 初始 p_0 ∈ Δ_{K-1}, 步长 η, 迭代数 T
for t = 0 .. T-1:
    计算梯度 g_t = ∇_p L(p_t)           // 或次梯度
    for i = 1..K:
        logit_i ← ln(max(p_t[i], eps)) - η * g_t[i]
    p_{t+1} ← softmax(logit)            // 等价于 p_i ∝ p_t[i] exp(-η g_t[i])
return p_T
```

每步 $O(K)$ 时间、$O(K)$ 空间，自动满足单纯形约束；数值上使用 log 空间与 log-sum-exp 稳定实现。与自然梯度相比，它不需要显式的 $K\times K$ Fisher 矩阵（对于单纯形指数族，Fisher 是 $\operatorname{diag}(p)-pp^\top$，也可显式求解，但镜像下降把更新写成更简单的指数加权）。当 $L$ 是非凸深度模型损失、决策变量是网络参数而非单纯形分布时，镜像下降并不直接适用；此时通常用自然梯度/K-FAC 或其对角近似。

| 方法 | 预条件/度量 | 参数化不变性 | 每步代价 | 主要风险与限制 |
| --- | --- | --- | --- | --- |
| 欧氏梯度下降 | $I$ | 否（依赖坐标） | $O(d)$ | 对坐标尺度敏感；不适合概率单纯形 |
| 自然梯度（精确 Fisher） | $G(\theta)$ | 连续时间/小步长下是 | 构造 $O(d^2)$，求解 $O(d^3)$ | 大规模不可行；奇异/阻尼；随机估计噪声 |
| Gauss–Newton | 期望 Hessian 的 GGN 近似 | 否（依赖参数化） | 需 JVP/VJP 与迭代求解 | 非凸时仅局部；与 Fisher 在指数族/对数损失下常一致 |
| K-FAC | 层间 Kronecker 因子近似 Fisher | 近似下部分保留 | 每层小矩阵求逆 | 块结构假设、批统计噪声、权重共享处理 |
| Adam/自适应 | 对角二阶矩（非 Fisher） | 否 | $O(d)$ | 不是 Fisher 度量；对不同参数/层有偏；但实用稳定 |
| 镜像下降/指数加权 | Bregman $B_F$（如 KL） | 取决于 $F$ 与域 | $O(K)$（单纯形） | 需选势函数；非凸/大模型不直接；步长与域约束 |

## 应用：策略梯度、变分推断与扩散模型

**策略梯度与 TRPO。** 在强化学习中，策略 $\pi_\theta(a\mid s)$ 是给定状态下的动作分布；对离散动作常用 softmax，对连续动作常用高斯。策略梯度定理给出 $\nabla_\theta J=\mathbb{E}[\nabla_\theta\ln\pi_\theta(a\mid s)\,A(s,a)]$，但普通梯度对参数尺度与动作噪声敏感。策略空间的 Fisher 矩阵为

$$
F(\theta)=\mathbb{E}_{s\sim d^{\pi_\theta}}\!\left[\mathbb{E}_{a\sim\pi_\theta(\cdot\mid s)}\big[\nabla_\theta\ln\pi_\theta(a\mid s)\nabla_\theta\ln\pi_\theta(a\mid s)^\top\big]\right],
$$

即每个状态的条件 Fisher 按状态分布加权。自然策略梯度取 $F(\theta)^{-1}\nabla_\theta J$，其更新等价于在二阶近似下最小化线性化目标并满足 $D_{\mathrm{KL}}(\pi_{\theta_{\mathrm{old}}}\|\pi_{\theta_{\mathrm{new}}})\le\delta$ 的信赖域；TRPO 直接用 KL 约束代替参数欧氏约束，PPO 则用裁剪近似类似约束。对离散 softmax 策略，每个状态的 Fisher 是 $\operatorname{diag}(\pi)-\pi\pi^\top$，同样存在动作概率平移冗余，需要固定参考动作或阻尼。具体推导与实现见 [TRPO](unit:core.rl.algorithms.trpo) 与 [策略梯度](unit:core.rl.policy-gradient.reinforce)。

**变分推断。** 在 [变分推断](unit:fnd.ml.bayes.vi) 中，优化目标是 $\mathrm{ELBO}(\phi)=\mathbb{E}_{q_\phi}[\ln p(x,z)]-\mathbb{E}_{q_\phi}[\ln q_\phi(z)]$。变分参数 $\phi$ 的几何不是任意的：$q_\phi$ 属于一个分布族，目标对分布 $q_\phi$ 的变化敏感度由 $q_\phi$ 的 Fisher 度量描述。随机变分推断（SVI）用自然梯度更新 $\phi$：对指数族变分分布，自然梯度常把更新化简为对期望参数的简单加性更新（例如高斯 $q$ 的均值与协方差更新），减少对步长的敏感性并加速收敛。变分目标中的 $D_{\mathrm{KL}}(q_\phi\|p)$ 与分布几何的局部结构也在 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 中讨论；注意变分推断优化的是 $q$ 的参数，而 Fisher 度量取决于 $q$ 的族与参数化，这与自然梯度在策略梯度中的使用是同一个原则。

**扩散模型与 score 几何。** 设 $p_t(x)$ 是扩散过程在时刻 $t$ 的边际分布，**score** 定义为 $s_t(x)=\nabla_x\ln p_t(x)$。对位置族 $p_\theta(x)=p_0(x-\theta)$，Fisher 信息为

$$
I(\theta)=\mathbb{E}_{p_\theta}\big[\|\nabla_\theta\ln p_\theta(X)\|^2\big]
=\mathbb{E}_{p_0}\big[\|\nabla_x\ln p_0(X-\theta)\|^2\big],
$$

即 score 的平方期望；去噪 score matching 训练网络 $\hat s_t(x;\theta)$ 逼近 $s_t(x)$，本质上是在估计这个与 Fisher 信息相关的量。扩散采样的概率流 ODE 沿着 $s_t(x)$ 定义的向量场把噪声输运到数据分布，因此 score 不仅用于密度估计，也定义了分布空间中的一条路径。需要说明：扩散模型的生成动力学常与 **Wasserstein/最优传输几何** 更自然地对应（如概率流、流匹配），Fisher–Rao 几何则更直接地出现在参数分布的局部曲率、score 估计与自然梯度式预条件中；两者是不同的几何工具，不能互相替代。进一步背景见 [概率机器学习：高级主题](source:murphy-pml2)。

## 手算示例：伯努利度量、自然梯度与镜像下降

### 例 1：伯努利族的 Fisher 度量与 KL 局部近似

令 $X\sim\mathrm{Bernoulli}(p)$，$p\in(0,1)$，参数取 logit $\theta=\ln\frac{p}{1-p}$，即 $p=\sigma(\theta)=\frac{1}{1+e^{-\theta}}$。对数似然为 $\ell_\theta(x)=x\ln p+(1-x)\ln(1-p)$。直接计算 score：

$$
\frac{\partial\ell}{\partial\theta}=x(1-p)+(1-x)(-p)=x-p.
$$

于是 Fisher 信息为

$$
g(\theta)=\mathbb{E}_p[(X-p)^2]=p(1-p)(1-p)^2+(1-p)p^2=p(1-p).
$$

取 $p=0.8$（$\theta=\ln4\approx1.3863$），有 $g=0.8\times0.2=0.16$。若 $d\theta=0.1$，则局部近似给出

$$
D_{\mathrm{KL}}(p_\theta\|p_{\theta+d\theta})
\approx\frac12 g\,d\theta^2=\frac12\times0.16\times0.01=0.0008\ \text{奈特}.
$$

精确计算：$\theta+d\theta\approx1.4863$，$p'\approx0.8155$，

$$
D_{\mathrm{KL}} = 0.8\ln\frac{0.8}{0.8155}+0.2\ln\frac{0.2}{0.1845}
\approx -0.01537+0.01618=0.000784\ \text{奈特},
$$

与近似 $0.0008$ 很接近（差异为三阶项）。再看 $p=0.5$（$\theta=0$）、$d\theta=0.1$：$p'=\sigma(0.1)\approx0.5250$，精确 KL $\approx0.001249$，近似 $\frac12\times0.25\times0.01=0.00125$，几乎相同。

**Fisher–Rao 距离的闭式。** 对 Bernoulli 族，线元为

$$
ds=\sqrt{g(\theta)}\,d\theta=\sqrt{p(1-p)}\,d\theta
=\frac{dp}{\sqrt{p(1-p)}},
$$

因为 $dp=p(1-p)d\theta$。积分得（取主值分支）

$$
d_{\mathrm{FR}}(p_1,p_2)
=\int_{p_1}^{p_2}\frac{dp}{\sqrt{p(1-p)}}
=2\big[\arcsin\sqrt{p_2}-\arcsin\sqrt{p_1}\big].
$$

从 $p_1=0.2$ 到 $p_2=0.8$：$\arcsin\sqrt{0.8}\approx1.10715$，$\arcsin\sqrt{0.2}\approx0.46365$，故 $d_{\mathrm{FR}}\approx2(0.64350)=1.28700$。作为对照，$\sqrt{2\,\mathrm{KL}(0.2\|0.8)}$ 只是局部近似，在这样大的位移下不相等；Fisher–Rao 距离在整个区间上是对称度量。

### 例 2：欧氏梯度与自然梯度的对比

考虑二分类似然，目标 $y=1$，当前 $p=0.5$（$\theta=0$），步长 $\eta=0.1$。损失 $L(p)=-\ln p$。

- **在 logit 坐标下**：$\partial L/\partial\theta=p-y=0.5-1=-0.5$；欧氏梯度步为 $\theta_{\mathrm{new}}=0-0.1(-0.5)=0.05$，对应 $p_{\mathrm{new}}=\sigma(0.05)\approx0.5125$。Fisher $g=p(1-p)=0.25$；自然梯度为 $(p-y)/g=-0.5/0.25=-2$，步后 $\theta_{\mathrm{new}}=0-0.1(-2)=0.2$，$p_{\mathrm{new}}\approx0.5498$。
- **在概率坐标下**：$\partial L/\partial p=-1/p=-2$；欧氏梯度步为 $p_{\mathrm{new}}=0.5-0.1(-2)=0.7$，变化很大。Fisher 度量在 $p$ 坐标下为 $g_{pp}=1/[p(1-p)]=4$；自然梯度为 $\partial L/\partial p / g_{pp}=-2/4=-0.5$，即 $p_{\mathrm{new}}=0.5-0.1(-0.5)=0.55$。

比较可见：在 $p$ 坐标下，自然梯度更新 $p_{\mathrm{new}}=0.55$ 与 logit 坐标下自然梯度 $\theta_{\mathrm{new}}=0.2$（$p\approx0.5498$）在一步离散化误差内一致；而两种坐标下的欧氏梯度分别给出 $0.7$ 与 $0.5125$，差别巨大。原因正是欧氏梯度依赖坐标，而自然梯度按 Fisher 度量缩放，趋向于参数化不变。

### 例 3：softmax 的 Fisher 矩阵与奇异方向

对 $K=3$ 的类别分布，取 $p=(0.5,0.3,0.2)$。由 $G=\operatorname{diag}(p)-pp^\top$：

$$
G=\begin{pmatrix}
0.25&-0.15&-0.10\\
-0.15&0.21&-0.06\\
-0.10&-0.06&0.16
\end{pmatrix}.
$$

每行元素之和为 $0$，所以 $G\mathbf 1=0$；这对应 softmax 的整体平移不变性。取子空间 $\{z:z_1+z_2+z_3=0\}$（或固定 $z_3=0$），矩阵在 2 维子空间上正定：例如取 $(z_1,z_2)$，$G$ 的主子块为 $\begin{pmatrix}0.25&-0.15\\-0.15&0.21\end{pmatrix}$，行列式 $0.25\times0.21-0.0225=0.0525-0.0225=0.03>0$。因此实现自然梯度时必须处理这个零方向：或固定参考类、或加阻尼 $\lambda I$、或使用伪逆；否则线性系统 $(G+\lambda I)d=g$ 在 $\lambda=0$ 时不可解。

### 例 4：镜像下降的单纯形更新

取 $K=3$ 的单纯形 $p=(0.5,0.3,0.2)$，线性损失梯度 $g=(1,0,-1)$，步长 $\eta=0.2$。镜像下降（势函数 $F(p)=\sum p_i\ln p_i$，即 KL Bregman）给出

$$
p'_{i}\propto p_i e^{-\eta g_i}
=(0.5e^{-0.2},\,0.3e^{0},\,0.2e^{0.2}).
$$

计算：$e^{-0.2}\approx0.8187$、$e^{0.2}\approx1.2214$，未归一化值为 $(0.4094,0.3,0.2443)$，和为 $0.9537$，故

$$
p'\approx(0.4293,0.3146,0.2562).
$$

因为 $g_1=1$ 最大，第一类概率下降（$0.5\to0.429$）；第三类梯度为 $-1$，概率上升（$0.2\to0.256$）；第二类梯度为 0 但受归一化影响略升（$0.3\to0.315$）。这个过程保持正性并自动归一化，无需投影。若用欧氏梯度下降 $p-\eta g$ 会得到 $(0.3,0.3,0.4)$ 并仍合法（因为步长小），但对更大步长可能越出单纯形；镜像下降通过指数化天然留在单纯形内。

## 变体、比较与权衡

### KL、Fisher–Rao 与 Wasserstein 的对比

| 对象 | 定义/构造 | 对称性 | 参数化/几何性质 | 适用与限制 |
| --- | --- | --- | --- | --- |
| KL 散度 | $\int p\ln(p/q)$ | 否 | 局部二次型为 Fisher；不满足三角不等式 | 变分推断、似然、局部几何；支撑不交可无穷 |
| Fisher–Rao 度量/距离 | $ds^2=d\theta^\top G(\theta)d\theta$；最短曲线长 | 距离对称 | 重参数化不变；局部匹配 KL；全局需测地线 | 统计流形、自然梯度、局部不确定性；计算常无闭式 |
| Wasserstein 距离 | 最优耦合 $\inf_\gamma \mathbb E[d(X,Y)^p]^{1/p}$ | 是 | 依赖底空间度量；非参数化不变（对一般重参数化） | 生成模型、最优传输、点云；高维计算贵，需底度量 |
| Bregman 散度 | $F(x)-F(y)-\nabla F(y)^\top(x-y)$ | 一般否 | 局部度量为 $\nabla^2F$；可非对称 | 镜像下降、指数族（KL 是特例）、凸优化；非距离 |

为什么选 A 而不是 B：

- **要在概率族上做局部二阶近似、定义“分布变化敏感度”**：用 Fisher–Rao；它把 KL 的局部二次型提升为整体度量，适合自然梯度和信息几何。
- **要对两个分布做全局对称比较**：KL 不满足三角不等式且不对称；若需要真度量可考虑 Fisher–Rao（同族/可识别）、Wasserstein（利用支撑几何）或 $\sqrt{\mathrm{JS}}$（有界对称度量）。
- **要在生成模型中保留空间/样本几何**：Wasserstein 往往更自然（例如两个支撑不交的分布仍有有限距离），但它不对任意重参数化不变，且依赖底空间距离的选择；Fisher–Rao 则对可逆重参数化不变，但可能把支撑不交的分布距离视为无穷。
- **要设计单纯形/约束上的优化算法**：Bregman/镜像下降比欧氏投影更自然；在指数族中 KL Bregman 与 Fisher 几何一致；但 Bregman 散度不是距离，具体选择 $F$ 决定算法性质。

### 优化器与近似方法的对比

| 方法 | 近似/度量 | 是否利用分布几何 | 内存/计算 | 何时适用 | 陷阱 |
| --- | --- | --- | --- | --- | --- |
| 欧氏 GD/SGD | $I$ | 否 | 最低 | 通用、参数尺度相近 | 坐标依赖；概率单纯形上步长难控 |
| 自然梯度精确 Fisher | $G=\mathbb E[\nabla\ell\nabla\ell^\top]$ | 是 | $O(d^2)$ 内存，$O(d^3)$ 求解 | 小规模模型、理论/凸情形 | 大模型不可行；奇异需阻尼 |
| Gauss–Newton | $J^\top HJ$ / GGN | 部分（对数损失下等价 Fisher） | 需 JVP/VJP 与迭代解 | 非线性最小二乘、近最优区域 | 非凸远处近似差；忽略残差二阶项 |
| K-FAC | 层内 Kronecker 近似 Fisher | 近似是 | 每层小矩阵求逆 | 大模型二阶预条件 | 块假设、批统计、权重共享/序列处理 |
| Adam/Adagrad | 对角二阶矩 | 否（只是自适应缩放） | $O(d)$ | 大模型实践默认 | 不是 Fisher；坐标依赖；可能不匹配几何 |
| 镜像下降/指数梯度 | Bregman $B_F$ | 对于指数族 + $F=A^*$ 是自然梯度极限 | $O(K)$ 每步（单纯形） | 单纯形、策略、在线学习 | 需选 $F$；非凸/大模型不直接适用 |

补充权衡：

- **精确 Fisher vs 经验 Fisher**：真实 Fisher $F(\theta)=\mathbb{E}_{x\sim p_\theta}[\nabla\ell\nabla\ell^\top]$ 对标签 $y$ 取期望，反映模型分布下的局部曲率；经验 Fisher 用训练样本的标签，计算简单但在模型错配、小批量或非平稳训练中可能偏离真实 Fisher，且其期望不等于真实 Fisher。K-FAC/Martens 综述对此有详细讨论。
- **自然梯度 vs Newton**：对指数族与对数损失（自然参数化），交叉熵损失的 Hessian 是 $\nabla^2A=\mathrm{Cov}(T)$，恰好等于 Fisher 矩阵；此时自然梯度与 Newton 方向一致。对一般深度网络，loss Hessian 还包含网络非线性带来的二阶项与可能的负曲率，Fisher 是期望 Hessian/广义 Gauss–Newton 近似，二者不同；在非凸/鞍点附近 Fisher 预条件不保证全局收敛。
- **步长与信赖域**：自然梯度步长 $\eta$ 对应 KL 变化约 $\frac12\eta^2 g^\top G^{-1}g$；不同参数化/模型规模下，固定 $\eta$ 的 KL 位移不同，因此常需要用 KL 约束/线搜索/自适应阻尼。
- **计算与数值**：$G$ 可能病态（条件数大）或奇异（softmax 平移、过参数化、对称层）；求解需阻尼 $\lambda I$、伪逆、Cholesky 或共轭梯度；随机估计 $G$ 引入噪声，K-FAC 的 Kronecker 因子需定期更新。

## 成立条件、误区与反例

1. **“自然梯度在任何坐标下都给出相同的离散更新。”** 只对连续时间梯度流或无穷小步长成立；离散大步长在重参数化后因二阶项不同而不完全一致。实际实现需要信赖域/线搜索/自适应步长；此外，若使用的是经验 Fisher、对角近似或 K-FAC 而非真实 Fisher 度量，参数化不变性也不再精确成立。
2. **“Fisher 矩阵总是正定的。”** 不是。softmax logits 的 Fisher $G=\operatorname{diag}(p)-pp^\top$ 沿 $\mathbf 1$ 方向为零（平移不变）；过参数化网络、冗余参数化、参数不可识别或参数位于边界（某些 $p_i=0$）都会使 Fisher 奇异。需要固定参考类、去掉冗余方向、添加阻尼 $\lambda I$ 或用伪逆；零方向并不表示“没有曲率”，而是目标分布不随该方向变化。
3. **“KL 是距离，所以 Fisher 度量就是它的全局 Hessian 积分。”** KL 不是距离（不对称、不满足三角不等式）；Fisher 只匹配 KL 的**局部二阶**行为，全局 Fisher–Rao 距离一般不等于 $\sqrt{2\mathrm{KL}}$。两个分布 KL 很大但 Fisher–Rao 距离可有限/小的情况取决于族与参数化；不要用局部二次近似做全局比较。
4. **“镜像下降就是自然梯度。”** 镜像下降是更一般的凸优化框架：任选严格凸势函数 $F$ 与域 $\mathcal X$ 都可用；自然梯度是统计流形上以 Fisher 为度量的梯度，且在指数族均值坐标下与 $F=A^*$ 的镜像下降在连续时间/小步长下一致。对非指数族模型、神经网络参数、非凸目标，二者不能直接等同；镜像下降通常也不直接处理网络参数（除非选择合适的 Bregman 与块结构）。
5. **“Bregman 散度是对称距离。”** 一般不是；例如 KL 是 $F(p)=\sum p_i\ln p_i$ 的 Bregman 散度，但 $D_{\mathrm{KL}}(p\|q)\ne D_{\mathrm{KL}}(q\|p)$，也不满足三角不等式。只有 $F=\frac12\|x\|^2$ 等特殊情形对称；不能把 Bregman 散度用于需要度量的全局最近邻/聚类而不检查。
6. **“Fisher 信息度量就是损失 Hessian，所以自然梯度等于 Newton 法。”** 仅在特定情形（指数族自然参数下的对数损失/交叉熵，或广义 Gauss–Newton 近似）一致；一般损失下 Hessian 包含残差与非线性二阶项，可能不定（鞍点/负曲率），而 Fisher 半正定。自然梯度不使用负曲率信息，不能在非凸优化中保证像 Newton 法那样利用鞍点结构。
7. **“信息几何只适用于指数族。”** 统计流形与 Fisher–Rao 度量对一般光滑参数分布族都有定义（只要正则条件成立）；指数族的特殊之处是配分函数与对偶坐标使 KL 恰好成为 Bregman 散度、自然梯度与镜像下降有简洁对应。非指数族（如混合模型、神经网络输出分布）几何仍存在，但可能不可识别、奇异或没有闭式。
8. **“自然梯度一定比 SGD/Adam 收敛快、泛化好。”** 每步代价高、Fisher 估计有噪声、近似误差、阻尼/步长敏感、模型非凸；实践上 Adam 常用对角预条件且非常稳健，自然梯度/K-FAC 在特定架构与调参下才有优势。Martens 的综述强调理论优势与实现折中并存；不能把“二阶/自然”当成普遍优越的保证。
9. **“微分熵/score 公式在所有分布上成立。”** 推导 Fisher 与 KL 展开时用了支撑固定、边界项消失、密度可微等正则条件。若分布支撑随参数变化（如均匀 $[0,\theta]$）、参数位于边界、或分布重尾导致积分不收敛，score 期望不为零、Fisher 公式失效，需要截断或重新参数化。

## 前沿与开放问题

信息几何与自然梯度在 2024–2026 年重新进入大模型训练与干预的前沿，以下工作均标注来源与状态：

- **NG-LoRA：自然梯度低秩适配的闭式初始化**：Wen 等人提出把 LoRA 适配器初始化写成秩约束下的自然梯度目标闭式解，在小校准集上用单次前向—反向估计 K-FAC 曲率，并按 Fisher 几何初始化再训练（[Wen et al., 2026](source:ng-lora-2026)，KDD 2027 录用，同行评议录用）。它把经典自然梯度/K-FAC 思想带入参数高效微调，但大规模分布式训练中的曲率估计、量化/低精度下的稳定性、与全量微调及其他 PEFT 方法的理论比较、泛化与鲁棒性仍是开放问题；结论应在独立复现与多任务评估后使用。
- **FishBack：把 softmax Fisher 几何拉回到隐藏层**：Wang 等人指出现有激活干预（activation steering）默认在欧氏空间操作，提出用 softmax 层的 Fisher 信息度量经 Jacobian 拉回到中间层，据此设计更稳定、副作用更小的 steering 干预（[Wang et al., 2026](source:fishback-2026)，arXiv 预印本）。其跨层、跨模型可扩展性、对复杂概念与非线性层的几何、以及安全/能力评估的因果验证仍待检验；这是预印本，不应把初步结果当成普遍规律。
- **理论与实践的连接**：经典信息几何（Amari–Nagaoka、Amari 的教材与自然梯度原始论文）提供了统计流形、对偶联络与 Fisher–Rao 度量的框架（[Amari & Nagaoka, 2000](source:amari-nagaoka-2000)；[Amari, 1998](source:amari-1998-ng)；[Amari, 2016](source:amari-2016-information-geometry)）；Martens 的综述系统讨论了自然梯度、K-FAC、Fisher 与二阶方法在深度学习中的关系与争议（[Martens, 2020](source:martens-2020-natural-gradient)）。当前开放问题包括：如何在 LLM 规模上以可接受成本估计/近似 Fisher（块结构、低秩、分布式）、如何处理过参数化与奇异几何、自然梯度与 Adam/Shampoo 等预条件器的统一理解、以及 Fisher 几何之外的最优传输/信息几何（如 Wasserstein 几何）在生成模型和策略优化中的角色。

## 自测与面试追问

1. **计算题**：对 Bernoulli 族取 logit 参数 $\theta$，在 $p=0.8$ 处求 Fisher 信息；若 $d\theta=0.1$，用 $D_{\mathrm{KL}}\approx\frac12 g\,d\theta^2$ 估算 KL，并与精确值比较。  
   *答案要点*：$g=p(1-p)=0.16$；近似 $0.5\times0.16\times0.01=0.0008$ 奈特。精确：$p'=\sigma(\theta+0.1)$，$\theta=\ln4$，$p'\approx0.8155$，$D_{\mathrm{KL}}=0.8\ln(0.8/0.8155)+0.2\ln(0.2/0.1845)\approx0.000784$ 奈特，与近似一致（差为高阶项）。

2. **推导题**：从 $p_{\theta+d\theta}$ 的 Taylor 展开推导 $D_{\mathrm{KL}}(p_\theta\|p_{\theta+d\theta})=\frac12 d\theta^\top G(\theta)d\theta+O(\|d\theta\|^3)$，并说明每一步使用的正则条件。  
   *提示*：展开 $\ell_{\theta+d\theta}=\ell_\theta+d\theta^i\partial_i\ell+\frac12 d\theta^id\theta^j\partial_i\partial_j\ell+O(\|d\theta\|^3)$；用 $\mathbb{E}[\partial_i\ell]=0$ 与 $\mathbb{E}[\partial_i\partial_j\ell]=-\mathbb{E}[\partial_i\ell\partial_j\ell]$；需要支撑固定、可在积分号下求导、三阶余项可控。

3. **证明题**：证明自然梯度在重参数化 $\theta=\theta(\phi)$ 下按 $J^{-1}$ 变换，并说明为什么离散大步长不一定保持该不变性。  
   *要点*：$G_\phi=J^\top G_\theta J$，$\nabla_\phi L=J^\top\nabla_\theta L$，故 $G_\phi^{-1}\nabla_\phi L=J^{-1}G_\theta^{-1}\nabla_\theta L$；连续时间/无穷小步长下轨迹不变，离散欧拉步有 $O(\eta^2)$ 误差，需要 KL 信赖域/线搜索。

4. **比较题**：自然梯度、Gauss–Newton、K-FAC 与 Adam 分别近似什么？在什么情况下自然梯度与 Newton 方向一致？  
   *要点*：自然梯度用 Fisher；Gauss–Newton 用 $J^\top HJ$/广义 GGN，对指数族对数损失与 Fisher 一致；K-FAC 用层内 Kronecker 因子近似 Fisher；Adam 用对角二阶矩，不是 Fisher。对指数族自然参数下的交叉熵，Hessian $=\nabla^2A=\mathrm{Cov}(T)=$ Fisher，故与 Newton 一致；一般深度网络只在近似意义下相关。

5. **应用题**：为什么 TRPO 使用 KL 约束而不是参数欧氏距离？为什么在单纯形上的指数梯度更新可以由镜像下降导出？  
   *要点*：策略是概率分布，KL 是分布变化的二阶 Fisher 度量；欧氏参数距离依赖参数化且在概率尺度上不等价。单纯形取 $F(p)=\sum p_i\ln p_i$ 时 Bregman 散度是 KL，镜像下降一阶条件给出 $p_{t+1,i}\propto p_{t,i}e^{-\eta g_i}$，自动保持非负归一化。

6. **面试追问**：为什么大模型中不能直接使用精确自然梯度？K-FAC、LoRA 初始化或激活干预如何利用 Fisher 几何？  
   *要点*：参数 $d$ 巨大，Fisher 显式 $O(d^2)$ 内存/$O(d^3)$ 求解不可行；Fisher 可能奇异、随机估计有噪声。K-FAC 用层内 Kronecker 近似降低求解；NG-LoRA 用秩约束自然梯度目标与 K-FAC 曲率做闭式初始化；FishBack 把 softmax Fisher 经 Jacobian 拉回到隐藏层做激活干预。代价是近似/估计误差、工程复杂度与跨任务泛化仍需验证。

## 参考资料与覆盖检查

- Shun-ichi Amari, *Natural Gradient Works Efficiently in Learning*（1998）：自然梯度与 Fisher 信息矩阵的原始工作（[amari-1998-ng](source:amari-1998-ng)）。
- Shun-ichi Amari & Hiroshi Nagaoka, *Methods of Information Geometry*（2000）：统计流形、Fisher–Rao 度量、对偶联络与信息投影（[amari-nagaoka-2000](source:amari-nagaoka-2000)）。
- Shun-ichi Amari, *Information Geometry and Its Applications*（2016）：信息几何、对偶坐标与自然梯度教材（[amari-2016-information-geometry](source:amari-2016-information-geometry)）。
- James Martens, *New Insights and Perspectives on the Natural Gradient Method*（2020，JMLR）：自然梯度、Fisher/K-FAC 与二阶方法综述（[martens-2020-natural-gradient](source:martens-2020-natural-gradient)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: Advanced Topics*（2023）：变分推断、扩散模型与几何视角（[murphy-pml2](source:murphy-pml2)）。
- Yan Wen et al., *NG-LoRA: Closed-Form Natural-Gradient Low-Rank Adaptation for Large Language Models*（2026，KDD 2027 录用）：自然梯度 LoRA 初始化（[ng-lora-2026](source:ng-lora-2026)）。
- Sihan Wang et al., *FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers*（2026，arXiv 预印本）：激活干预中的 Fisher 拉回几何（[fishback-2026](source:fishback-2026)）。
- David J. C. MacKay, *Information Theory, Inference, and Learning Algorithms*（2003）：KL、指数族与信息论背景（[mackay-itila](source:mackay-itila)）。

**覆盖检查。** 本单元覆盖：① 统计流形与 Fisher 信息矩阵——见定义、表格与例 1、3（Fisher 作为估计下界的推导见 [参数估计](unit:fnd.math.probability.estimation)，本单元不重复）；② KL 的局部二次展开与 Fisher 度量——见“推导 1”与例 1；③ 自然梯度、参数化不变性与计算代价——见“推导 2、3”、算法流程与比较表；④ Bregman 散度与指数族的镜像下降——见“推导 4、5”与例 4；⑤ 在策略梯度、变分推断与扩散模型中的应用——见下文展开与算法流程、前沿；⑥ 2024–2026 前沿（NG-LoRA、FishBack）——见前沿与开放问题。与相邻单元的边界：最大熵与指数族推导归 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax)；KL/JS/DPI 归 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)；Fisher 估计与 Cramér–Rao 归 [参数估计](unit:fnd.math.probability.estimation)；优化器实现细节归 [自适应优化方法](unit:fnd.ml.optimization.adaptive-methods)。策略优化见 [TRPO](unit:core.rl.algorithms.trpo) 与 [策略梯度](unit:core.rl.policy-gradient.reinforce)；变分推断见 [变分推断](unit:fnd.ml.bayes.vi)；扩散与生成建模的背景见 [概率机器学习：高级主题](source:murphy-pml2)。
