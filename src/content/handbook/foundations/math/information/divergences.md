---
uid: fnd.math.information.divergences
kind: unit
title: KL 散度、JS 散度与互信息
description: 从编码额外代价推导 KL 散度的非负性、非对称性与链式法则，正确用混合分布定义 JS 散度，并在 Markov 链条件下证明数据处理不等式与互信息界。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要散度：从编码代价到分布差异

用 $q$ 编码真实分布 $p$，平均码长是交叉熵 $H(p,q)$，比真实熵多出的 $H(p,q)-H(p)$ 就是 KL 散度：**真实世界由 $p$ 生成、模型却相信 $q$ 时的额外编码代价。** 生成模型 $q$ 可能漏掉 $p$ 的某个模式，使 KL 为无穷，于是有有限对称的 JS 散度；互信息 $I(X;Y)=D_{\mathrm{KL}}(p(x,y)\|p(x)p(y))$ 度量共享信息；变分推断用 KL 衡量近似后验与真实后验；信息经变换只会减少，于是有数据处理不等式（DPI）。

关键细节：**JS 不是** $\frac12[D_{\mathrm{KL}}(p\|q)+D_{\mathrm{KL}}(q\|p)]$；DPI 的互信息版本需要 Markov 链 $X\to Y\to Z$；KL 非负但不是距离。学完本单元，你应能：

- 写出 KL 定义，证明非负性，推导 KL 链式法则，说明其不对称、非度量；
- 用混合分布 $M=(p+q)/2$ 定义 JS，说明对称性、有界性及其与“对称 KL 平均”的区别；
- 用熵差与联合/边缘 KL 定义互信息，并在 Markov 链条件下证明 DPI；
- 比较 KL、JS、$f$-散度、Rényi 与 Wasserstein 的假设、对称性与适用场景；
- 把 KL 用于 ELBO 与分布拟合，区分前向/反向 KL 的 mode-covering 与 mode-seeking。

先修：[熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) 的熵与交叉熵；概率部分见 [常见概率分布](unit:fnd.math.probability.distributions)。ELBO 完整推导见 [变分推断](unit:fnd.ml.bayes.vi)。

## 定义、符号与假设

默认在有限/可数空间求和，连续情形换为积分。底数 $b=2$ 为比特，$b=e$ 为奈特；KL 随底数缩放。

**定义（KL 散度）。** 若 $p\ll q$（$q(x)=0\Rightarrow p(x)=0$），

$$
D_{\mathrm{KL},b}(p\|q)=\sum_x p(x)\log_b\frac{p(x)}{q(x)},
\qquad D_{\mathrm{KL},b}(p\|q)=+\infty\ \text{当 }p\not\ll q.
$$

连续形式为 $\int p\log_b(p/q)dx$，约定 $0\log0=0$。性质：$D_{\mathrm{KL}}(p\|q)\ge0$，等号当且仅当 $p=q$；一般 $D_{\mathrm{KL}}(p\|q)\ne D_{\mathrm{KL}}(q\|p)$；不满足三角不等式，不是度量；满足链式法则；$(p,q)\mapsto D_{\mathrm{KL}}$ 凸。

**定义（互信息）。** $I_b(X;Y)=D_{\mathrm{KL},b}(p(x,y)\|p(x)p(y))=\sum_{x,y}p(x,y)\log_b\frac{p(x,y)}{p(x)p(y)}$。它对称、非负，$I(X;Y)=0\iff X\perp Y$；离散情形

$$
I_b(X;Y)=H_b(X)-H_b(X\mid Y)=H_b(Y)-H_b(Y\mid X)=H_b(X)+H_b(Y)-H_b(X,Y).
$$

连续情形用微分熵之差，互信息本身仍非负且对可逆变换不变。

**定义（JS 散度）。** 令混合分布 $M(x)=\frac12p(x)+\frac12q(x)$，

$$
\mathrm{JS}_b(p\|q)=\frac12D_{\mathrm{KL},b}(p\|M)+\frac12D_{\mathrm{KL},b}(q\|M).
$$

**必须强调：JS 用混合分布 $M$ 作为共同参考，不是两个方向 KL 的直接平均。** $\frac12[D_{\mathrm{KL}}(p\|q)+D_{\mathrm{KL}}(q\|p)]$ 是对称 KL/Jeffreys 散度；$p,q$ 支撑不交时它发散，而 JS 有限。

**定义（$f$-散度）。** $f:(0,\infty)\to\mathbb R$ 凸且 $f(1)=0$，

$$
D_f(p\|q)=\sum_x q(x)f\!\left(\frac{p(x)}{q(x)}\right)
\quad\left(\text{连续：}\int q(x)f(p/q)dx\right).
$$

| 散度 | $f(t)$ | 表达式 | 特点 |
| --- | --- | --- | --- |
| KL $(p\Vert q)$ | $t\log_b t$ | $\sum p\log_b(p/q)$ | 非对称，可无限 |
| 反向 KL $(q\Vert p)$ | $-\log_b t$ | $\sum q\log_b(q/p)$ | 非对称，可无限 |
| 全变差 TV | $\frac12\vert t-1\vert $ | $\frac12\sum\vert p-q\vert $ | 对称，$\in[0,1]$ |

$f$-散度非负（Jensen），在任意 Markov 核下不增（DPI）；除特殊 $f$ 外不对称。

**定义（Rényi 散度）。** 对 $\alpha>0,\alpha\ne1$，

$$
D_{\alpha,b}(p\|q)=\frac{1}{\alpha-1}\log_b\sum_x p(x)^\alpha q(x)^{1-\alpha},
\qquad \lim_{\alpha\to1}D_{\alpha,b}=D_{\mathrm{KL},b}.
$$

标准约定下关于 $\alpha>0$ 单调不减；$\alpha\ne1$ 时一般不满足链式法则，绝对连续性要求随 $\alpha$ 改变，常用于 Rényi 变分推断、隐私与统计速率分析。

**定义（Wasserstein 距离）。** 在度量空间 $(\mathcal X,d)$ 上，$W_p(p,q)=\left(\inf_{\gamma\in\Pi(p,q)}\mathbb E[d(X,Y)^p]\right)^{1/p}$，$p\ge1$，$\Pi(p,q)$ 为边缘是 $p,q$ 的耦合集合。$W_p$ 是真正度量，依赖底空间距离，不需要 $p\ll q$，支撑不交时仍可有限。

**假设。** DPI 默认为 Markov 链 $X\to Y\to Z$，即 $p(x,y,z)=p(x)p(y|x)p(z|y)$；JS 有界默认 $p,q$ 同空间且底数为 $b$；链式法则默认相应绝对连续性成立。

## 推导：非负性、链式法则、互信息与数据处理

### 1. KL 非负性与不对称性

用 $\ln t\le t-1$（$t>0$，等号仅 $t=1$）：

$$
-D_{\mathrm{KL}}(p\|q)
=\sum_x p(x)\ln\frac{q(x)}{p(x)}
\le\sum_x p(x)\left(\frac{q(x)}{p(x)}-1\right)
=\sum_x q(x)-\sum_x p(x)=0,
$$

故 $D_{\mathrm{KL}}(p\|q)\ge0$，等号当且仅当 $p=q$。取 $p=(0.5,0.5)$、$q=(0.75,0.25)$：

$$
D_{\mathrm{KL},2}(p\|q)\approx0.2075,\qquad
D_{\mathrm{KL},2}(q\|p)\approx0.1887\ \text{比特},
$$

两者不同；方向含义也不同：$D_{\mathrm{KL}}(p\|q)$ 惩罚“$p$ 有质量而 $q$ 没覆盖”的区域，$D_{\mathrm{KL}}(q\|p)$ 惩罚“$q$ 有质量而 $p$ 很小”的区域。三角不等式也会失败（例：$p=(0.9,0.1),q=(0.5,0.5),r=(0.1,0.9)$ 时 $D(p\|r)\approx2.5359>D(p\|q)+D(q\|r)\approx0.5310+0.7370$），故 KL 不是距离。JS 对称有界，原始 JS 也不满足三角不等式；取适当底数时 $\sqrt{\mathrm{JS}}$ 才是度量。

### 2. KL 链式法则

由 $p(x,y)=p(x)p(y\mid x)$、$q(x,y)=q(x)q(y\mid x)$，

$$
\log\frac{p(x,y)}{q(x,y)}
=\log\frac{p(x)}{q(x)}+\log\frac{p(y\mid x)}{q(y\mid x)}.
$$

按 $p(x,y)$ 求期望：

$$
\begin{aligned}
D_{\mathrm{KL}}(p(x,y)\|q(x,y))
&=D_{\mathrm{KL}}(p(x)\|q(x))
+\mathbb E_{p(x,y)}\log\frac{p(y\mid x)}{q(y\mid x)}\\
&=D_{\mathrm{KL}}(p(x)\|q(x))
+\mathbb E_{p(x)}\big[D_{\mathrm{KL}}(p(y\mid x)\|q(y\mid x))\big].
\end{aligned}
$$

递归到序列时，整段 KL 等于首 token KL 加逐 token 条件 KL 的期望和；自回归模型的序列 KL 因此分解为逐 token 条件 KL 的加权和，每一步条件分布相同则整段 KL 为零。

### 3. 互信息的等价形式与变分表示

由定义，

$$
\begin{aligned}
I(X;Y)
&=\sum_{x,y}p(x,y)\log\frac{p(y\mid x)}{p(y)}\\
&=\sum_{x,y}p(x,y)\log p(y\mid x)-\sum_y p(y)\log p(y)\\
&=H(Y)-H(Y\mid X).
\end{aligned}
$$

同理 $I(X;Y)=H(X)-H(X\mid Y)=H(X)+H(Y)-H(X,Y)$。由 KL 非负得 $H(Y)\ge H(Y\mid X)$、$H(X,Y)\le H(X)+H(Y)$；又 $I(X;Y)\le\min\{H(X),H(Y)\}$，若 $Y$ 取 $K$ 个值则 $I\le\log_b K$。

**变分表示（Donsker–Varadhan）。**

$$
D_{\mathrm{KL}}(p\|q)=\sup_f\big\{\mathbb E_p[f(X)]-\ln\mathbb E_q[e^{f(X)}]\big\}.
$$

对任意 $f$，由 Jensen 有 $\mathbb E_p[f]-\ln\mathbb E_q[e^f]\le\mathbb E_p[\ln(p/q)]=D_{\mathrm{KL}}(p\|q)$（因 $\mathbb E_q[e^f]=\mathbb E_p[(q/p)e^f]$），取 $f=\ln(p/q)$ 等号成立。该表示把分布差异转成可用样本估计的变分目标，是 MINE、InfoNCE 等估计器的出发点（偏差见 [对比学习与 InfoNCE](unit:fnd.ml.representation.contrastive-infonce)）。

### 4. JS 散度的性质

由定义 JS 对称、非负，等号当且仅当 $p=q$。又

$$
D_{\mathrm{KL}}(p\|M)
=\sum_x p(x)\log_b\frac{2p(x)}{p(x)+q(x)}
\le\sum_x p(x)\log_b2=\log_b2,
$$

同理 $D_{\mathrm{KL}}(q\|M)\le\log_b2$，故

$$
0\le\mathrm{JS}_b(p\|q)\le\log_b2.
$$

支撑不交时取上界：$p=(1,0),q=(0,1)$、$M=(0.5,0.5)$ 时 $\mathrm{JS}_2=\frac12\cdot1+\frac12\cdot1=1$ 比特 $=\log_2 2$，而 $D_{\mathrm{KL}}(p\|q)=D_{\mathrm{KL}}(q\|p)=+\infty$，对称 KL 平均也发散。**把 JS 写成 KL 平均会把有限量错算成无穷。** 另有 $\mathrm{JS}(p\|q)=H(M)-\frac12H(p)-\frac12H(q)$（支持同一有限集合、底数一致时），即混合后不确定性减少量。

### 5. 数据处理不等式（DPI）

**定理（互信息 DPI）。** 若 $X\to Y\to Z$ 为 Markov 链，即 $p(x,y,z)=p(x)p(y|x)p(z|y)$，则

$$
I(X;Z)\le I(X;Y).
$$

对任意函数 $g$，$Z=g(Y)$ 满足 $X\to Y\to g(Y)$，故 $I(X;g(Y))\le I(X;Y)$。

**证明。** Markov 性给出 $X\perp Z\mid Y$，故 $I(X;Z\mid Y)=0$。由链式法则，

$$
I(X;Y,Z)=I(X;Y)+I(X;Z\mid Y)=I(X;Y)
=I(X;Z)+I(X;Y\mid Z).
$$

于是 $I(X;Y)=I(X;Z)+I(X;Y\mid Z)\ge I(X;Z)$，因为 $I(X;Y\mid Z)\ge0$。等号成立当且仅当 $I(X;Y\mid Z)=0$，即 $X\perp Y\mid Z$：$Z$ 是 $Y$ 关于 $X$ 的充分统计量。

**KL 与 $f$-散度的 DPI。** 设 Markov 核 $W(z\mid y)$，$P_Z=PW$、$Q_Z=QW$。构造 $P_{YZ}=PW$、$Q_{YZ}=QW$，共享通道在联合 KL 中抵消，故 $D(P_{YZ}\|Q_{YZ})=D(P\|Q)$；按 $Z$ 链式展开得 $D(P_{YZ}\|Q_{YZ})=D(P_Z\|Q_Z)+\mathbb E_{P_Z}D(P_{Y\mid Z}\|Q_{Y\mid Z})\ge D(P_Z\|Q_Z)$，故 $D(P_Z\|Q_Z)\le D(P\|Q)$；$f$-散度同理 $D_f(P_Z\|Q_Z)\le D_f(P\|Q)$。**这些结论都需要 $Z$ 仅由 $Y$ 经通道产生**；若 $Z$ 还直接依赖 $X$ 可失效（见误区 2）。JS 也满足 Markov 核下的 DPI：把 $p,q$ 看作等概率混合的隐变量 $U$ 在通道输入 $Y$ 上的条件分布（$Y\mid U=0\sim p$、$Y\mid U=1\sim q$），则 $\mathrm{JS}(p\|q)=I(U;Y)$，对通道 $W$ 有 $\mathrm{JS}(pW\|qW)=I(U;Z)\le I(U;Y)=\mathrm{JS}(p\|q)$；但它的证明不能直接套用 $f$-散度的联合 KL 展开，因为混合分布 $M$ 依赖 $p,q$ 两者。

### 6. KL 在变分推断中的应用（ELBO）

设观测 $x$、潜变量 $z$，生成模型 $p_\theta(x,z)=p_\theta(x\mid z)p(z)$，近似后验 $q_\phi(z)$。由 Jensen 与 $\ln p_\theta(x)=\ln\int q_\phi(z)\frac{p_\theta(x,z)}{q_\phi(z)}dz$，

$$
\ln p_\theta(x)\ge\mathbb E_{q_\phi}[\ln p_\theta(x,z)-\ln q_\phi(z)]
=:\mathrm{ELBO}(\theta,\phi;x),
$$

且精确分解为 $\ln p_\theta(x)=\mathrm{ELBO}+D_{\mathrm{KL}}(q_\phi(z)\|p_\theta(z\mid x))$。最大化 ELBO 等价于“最大化重构对数似然 + 最小化近似后验到先验的 KL”，同时最小化未知的 $q_\phi$ 到真实后验的 KL（完整推导见 [变分推断](unit:fnd.ml.bayes.vi)）。KL 在这里既是**变分正则项** $D_{\mathrm{KL}}(q_\phi(z)\|p(z))$，也在训练整体中充当**拟合目标** $D_{\mathrm{KL}}(p_{\mathrm{data}}\|q_\theta)$。对 $p(z)=\mathcal N(0,1)$、$q_\phi(z)=\mathcal N(\mu,\sigma^2)$，

$$
D_{\mathrm{KL}}(q_\phi\|p)=\frac12\left(\mu^2+\sigma^2-1-2\ln\sigma\right)\ \text{奈特},
$$

例如 $\mu=0,\sigma=0.5$ 时为 $0.3181$ 奈特，$\mu=1,\sigma=1$ 时为 $0.5$ 奈特。

## 算法流程：经验 KL、JS 与变分下界的计算

实际问题通常只有经验分布 $\hat p$ 与带密度的模型 $q_\theta$。离散情形经验 KL 伪代码如下：

```text
输入: 经验分布 p_hat (K 维), 模型分布 q_hat (K 维), 平滑系数 eps > 0
输出: KL 估计值 (自然对数单位)
1. 归一化 p_hat 与 q_hat，检查 min(q_hat) >= 0
2. q_safe[i] ← max(q_hat[i], eps)          // 避免 log(0)
3. 重新归一化 q_safe
4. KL ← 0
5. for i = 1..K:
6.     if p_hat[i] > 0:
7.         KL ← KL + p_hat[i] * ln(p_hat[i] / q_safe[i])
8. return KL
```

时间复杂度 $O(K)$、空间 $O(K)$。数值注意：平滑只处理数值零，不能修复支撑缺失；若 $p,q$ 支撑不同，平滑后的值依赖 $\epsilon$，不能当真实 KL。若只有样本，需估计密度比，可用分类器或 Donsker–Varadhan 变分下界（MINE/InfoNCE），但通常有偏、高方差。JS 先算 $M=\frac12(p+q)$ 再算两项 KL 取平均；$M$ 在 $p,q$ 并集上为正，因此离散有限集合上 JS 总有限，无需平滑。

## 手算示例：KL、JS、互信息与 ELBO

**例 1：KL、对称 KL 平均与 JS。** 取 $p=(0.5,0.5)$、$q=(0.75,0.25)$，则 $D_{\mathrm{KL},2}(p\|q)\approx0.2075$、$D_{\mathrm{KL},2}(q\|p)\approx0.1887$ 比特，对称 KL 平均为 $0.1981$ 比特。JS 用 $M=(0.625,0.375)$：

$$
\begin{aligned}
D_{\mathrm{KL},2}(p\|M)&=0.5\log_2\frac{0.5}{0.625}+0.5\log_2\frac{0.5}{0.375}
\approx0.0466,\\
D_{\mathrm{KL},2}(q\|M)&=0.75\log_2\frac{0.75}{0.625}+0.25\log_2\frac{0.25}{0.375}
\approx0.0510.
\end{aligned}
$$

故 $\mathrm{JS}_2(p\|q)\approx0.0488$ 比特。用混合熵复核：$H_2(p)=1$、$H_2(q)\approx0.8113$、$H_2(M)\approx0.9544$，$0.9544-0.5-0.4056=0.0488$。JS 远小于对称 KL 平均，因 $M$ 同时包含两分布质量。

**例 2：二元对称信道的互信息与 DPI。** 设 $X\sim\mathrm{Bernoulli}(0.5)$，$Y$ 是翻转概率 $0.1$ 的 BSC 输出。则 $H_2(Y)=1$、$H_2(Y\mid X)=H_2(0.1)\approx0.4690$，故 $I(X;Y)=1-0.4690=0.5310$ 比特。再令 $Z$ 为 $Y$ 经翻转概率 $0.2$ 的 BSC 输出，等价翻转概率为 $0.1(1-0.2)+0.9\times0.2=0.26$，故 $I(X;Z)=1-H_2(0.26)\approx1-0.8267=0.1733$ 比特 $\le0.5310$ 比特，符合 DPI。若 $Z$ 直接复制 $X$，则 $I(X;Z)=1$ 比特，超过 $I(X;Y)$，说明 Markov 条件不可省。前向/反向 KL 的 mode 行为见误区与自测。

## 变体、比较与权衡

| 散度 | 对称? | 有界? | 需要 $p\ll q$? | 关键性质 | 典型使用 |
| --- | --- | --- | --- | --- | --- |
| KL$(p\Vert q)$ | 否 | 否，可 $\infty$ | 是 | 链式法则、变分表示、凸性 | 交叉熵训练、变分正则、PAC-Bayes |
| 反向 KL$(q\Vert p)$ | 否 | 否 | 反向需 $q\ll p$ | mode-seeking | 变分推断、策略约束 |
| JS | 是 | 是，$\le\log_b2$ | 否 | 对称、混合保证有限、$\sqrt{\mathrm{JS}}$ 为度量 | GAN 判别、分布比较、漂移检测 |
| $f$-散度 | 一般否 | 取决于 $f$ | 取决于 $f$ | DPI、凸性、统一表示 | 稳健估计、假设检验、变分界 |
| Rényi $D_\alpha$ | 否 | 可无限（如支撑不匹配） | 取决于 $\alpha$ | 单调于 $\alpha$，$\alpha\to1$ 为 KL | 稳定性/隐私/鲁棒性界 |
| Wasserstein $W_p$ | 是 | 否（依赖尺度） | 否 | 真度量、利用几何、支撑不交有限 | 生成模型（WGAN）、最优传输 |

为什么选择 A 而不是 B：

- **训练分类/语言模型用前向 KL（交叉熵）**：数据 $p$ 只有样本，$H(p,q)=H(p)+D_{\mathrm{KL}}(p\|q)$ 可直接写成 NLL，且惩罚模型漏掉数据模式；**变分推断用反向 KL**，对 $q$ 求期望易采样估计，适合简单族近似复杂后验，代价是 mode collapse。
- **需对称且对支撑不交稳健用 JS**：有限、对称、有界，适合任意分布比较；但饱和导致梯度弱，生成模型常用 Wasserstein 或非饱和损失。Wasserstein 依赖底空间距离，利用几何且支撑不交仍有限，但最优传输计算昂贵。
- **需统一推导 DPI/稳健性界用 $f$-散度或 Rényi**：有凸性与单调性，方便套用统计学习/隐私界。

## 成立条件、误区与反例

1. **“JS 是把 KL 对称化，即两个 KL 的平均。”** 错误。JS 用 $M=\frac12(p+q)$。$p=(1,0),q=(0,1)$ 时平均 KL$=+\infty$，JS$=1$ 比特；$p=(0.5,0.5),q=(0.75,0.25)$ 时 JS$\approx0.0488$，平均 KL$\approx0.1981$。
2. **“DPI 对所有 $X,Y,Z$ 都成立。”** 错误。需要 Markov 链 $X\to Y\to Z$（或 $Z=g(Y)$）。若 $Y\perp X$ 而 $Z=X$，则 $I(X;Z)=H(X)>0=I(X;Y)$。
3. **“KL 是距离，满足三角不等式。”** 错误。KL 不对称且三角不等式失败：上面的 $p,q,r$ 给出 $2.5359>0.5310+0.7370$。只有局部小扰动下 $\sqrt{2\mathrm{KL}}$ 近似度量（见 [信息几何](unit:fnd.math.information.geometry)）。
4. **“加平滑就能修复 KL 无穷。”** 平滑只避免数值 $\log0$，不改变支撑不匹配；$p\not\ll q$ 时真实 KL 为无穷，平滑后的有限值依赖 $\epsilon$，会掩盖模型未覆盖某些区域的问题；此时应报告 JS、Wasserstein 或覆盖率诊断。
5. **“互信息越大表示越好。”** 互信息不区分任务相关与无关信息；过大的 $I(X;Z)$ 可能保留噪声/身份信息，甚至损害泛化。$I(X;Y)=0$ 对有限熵变量等价于独立，但有限样本高维估计有偏。
6. **“Rényi/Wasserstein 与 KL 可随意互换。”** 错误。$D_\alpha$ 对 $\alpha\ne1$ 一般不满足链式法则；Wasserstein 依赖底空间距离，支撑不交时仍有限，但对尺度与度量选择敏感，且不对一般重参数化不变。

## 前沿与开放问题

- **Rényi 散度率下的马尔可夫链估计**：Bensimon、Kontorovich 与 Wolfer 在阶 $1/2$ 的 Rényi 散度率下研究有限状态马尔可夫链估计，给出不依赖混合时间的估计器，轨迹长度线性于转移参数个数（[Bensimon et al., 2026](source:bensimon-mixing-2026)，arXiv 预印本）。连续状态、稀疏结构、最优常数与对数因子仍开放。
- **KL 与 PAC-Bayes 界**：Alquier 的综述整理了 PAC-Bayes 界中的 KL 项、先验选择、数据依赖先验与紧致化（[Alquier, 2024](source:alquier-2024-pacbayes)，*Foundations and Trends in Machine Learning* 综述）。KL 作为“后验相对先验的复杂度”理论上优雅，但在大模型上界常偏松。
- **LLM 裁判的紧致 PAC-Bayes 证书**：Lamb、Torr 与 Rudner 将 PAC-Bayes 界用于大模型裁判，报告更紧的压缩界改进（[Lamb et al., 2026](source:lamb-2026-pacbayes-llm-judges)，arXiv 预印本）。跨模型、跨任务的稳定性仍需复现，体现 KL 型复杂度界在真实评估中的机会与局限。
- **高维互信息/散度估计**：在神经网络表示上准确估计 KL/JS/互信息仍困难；InfoNCE 有偏且依赖批大小与负样本，JS 在高维易因支撑分离饱和，Wasserstein 计算昂贵。如何在高维、有限样本、非平稳分布下选择散度并给出不确定性，仍是开放问题。

## 自测与面试追问

1. **计算题**：$p=(0.5,0.5)$、$q=(0.8,0.2)$，求 $D_{\mathrm{KL},2}(p\|q)$、$D_{\mathrm{KL},2}(q\|p)$ 与 $\mathrm{JS}_2(p\|q)$。  
   *要点*：$D(p\|q)\approx0.3219$ 比特；$D(q\|p)\approx0.2781$ 比特；$M=(0.65,0.35)$，JS$\approx0.0731$ 比特（用 $H(M)-\frac12H(p)-\frac12H(q)$ 复核：$H(M)\approx0.9341$、$H(q)\approx0.7219$）。

2. **证明题**：在 Markov 链 $X\to Y\to Z$ 下证明 $I(X;Z)\le I(X;Y)$，指出等号条件，并给出去掉 Markov 条件的反例。  
   *要点*：$I(X;Y,Z)=I(X;Y)=I(X;Z)+I(X;Y\mid Z)\ge I(X;Z)$；等号当且仅当 $X\perp Y\mid Z$。反例：$Y\perp X$，$Z=X$。

3. **应用题**：变分推断中真实后验多峰时，为什么反向 KL 容易只拟合一个峰？希望覆盖所有峰应改什么目标？  
   *要点*：反向 KL$(q\|p)$ 惩罚 $q$ 放到 $p$ 低密度区，故 $q$ 收缩到单个高密度峰（mode-seeking）；前向 KL$(p\|q)$ 在 $q$ 覆盖不到 $p$ 的区域惩罚无穷，倾向覆盖所有峰（mass-covering），可用前向 KL、混合族或 mass-covering 目标。

4. **面试追问**：KL 与 JS 在生成模型中各有什么问题？为什么 WGAN 用 Wasserstein？  
   *要点*：KL 非对称、支撑不交时无穷；JS 对称有界但支撑分离时饱和在 $\log2$，判别器梯度趋零；Wasserstein 支撑不交时仍有限且反映几何距离，梯度更平滑，但最优先输计算昂贵，需对偶/正则化与 Lipschitz 约束。

## 参考资料与覆盖检查

- Solomon Kullback & Richard A. Leibler（1951）：KL 散度（[kullback-leibler-1951](source:kullback-leibler-1951)）。
- David J. C. MacKay（2003）：相对熵、互信息、DPI（[mackay-itila](source:mackay-itila)）。
- Ian Goodfellow et al.（2016）：KL、JS 与互信息（[goodfellow-dl](source:goodfellow-dl)）。
- Pierre Alquier（2024）：KL 与 PAC-Bayes（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。
- Elia Bensimon et al.（2026，arXiv 预印本）：Rényi 散度率与马尔可夫链估计（[bensimon-mixing-2026](source:bensimon-mixing-2026)）。

**覆盖检查。** 本单元覆盖：① KL 定义、非对称、非负性与链式法则——见定义、“推导 1、2”与例 1；② 互信息与 DPI 的 Markov 条件——见“推导 3、5”与例 2；③ JS 用混合分布而非 KL 平均——见定义、“推导 4”、例 1 与误区 1；④ $f$-散度、Rényi 与 Wasserstein 对比——见定义与比较表；⑤ 变分表示与 KL 应用——见“推导 3、6”与例 1。相邻边界：熵与编码归 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)；最大熵与 softmax 归 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax)；率失真归 [率失真、数据处理与模型压缩](unit:fnd.math.information.rate-distortion)；Fisher 几何归 [信息几何、Fisher 信息与自然梯度](unit:fnd.math.information.geometry)。
