---
uid: fnd.math.probability.estimation
kind: unit
title: 极大似然、MAP 与估计性质
description: 从对数似然与得分函数出发推导极大似然与 MAP，证明 Fisher 信息、Cramér–Rao 下界与渐近正态性，并解释 L2/L1 正则的先验尺度条件与 M-估计的稳健边界。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

模型给定后，下一步是用有限样本估计参数：逻辑回归的权重、正态分布的均值与方差、类别分布的类别概率，都是观测数据的函数。**样本估计出去总会有误差：它是否无偏？方差多大？样本增多时会不会收敛？有没有一个下界说明“任何估计器都不可能更准”？为什么在损失里加 $\lambda\|\theta\|_2^2$ 或 $\lambda\|\theta\|_1$ 能解释成先验？** 这些问题无法由单次训练结果回答，必须依靠估计理论；它同时解释了经验风险最小化、正则化与稳健损失的统计来源。

本单元结束时，你应能：写出对数似然、得分与 Fisher 信息并推导 MLE；证明偏差–方差分解、Cramér–Rao 下界与渐近正态性；推导高斯/Laplace 先验对应的 L2/L1 正则及尺度条件；定义 M-估计与影响函数并解释稳健性权衡；辨认“无偏一定更好”“MAP 就是后验均值”等误解。

先修是 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 的指数族与期望方差、[条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 的后验分解，以及 [微积分与最优化基础](topic:fnd.math.calculus) 的梯度、Hessian 与凸性；假设检验与置信区间归 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 先修与直觉

把估计想成“用样本拟合一条与真实参数相关的随机曲线”：偏差描述曲线平均偏离真值多少，方差描述曲线在不同样本间抖得多厉害，MSE 是两者平方之和。MLE 选择使已观测数据最“不意外”的参数；当我们把参数也赋予先验时，MAP 选择后验概率密度最大的点，等价于在负对数似然上加一个惩罚项。Fisher 信息衡量似然对参数变化的敏感度：似然在真值附近越尖，参数越容易被数据区分，估计方差的下界越小。

边界在于：结论依赖正则条件（支撑不依赖参数、可微且可交换积分与求导、$I$ 非零、可识别）。边界参数、支撑边界（均匀分布上界）、重尾或误设时，渐近正态与 Cramér–Rao 下界可能失效。

## 定义、符号与假设

设 $X_1,\dots,X_n$ 独立同分布，来自 $\{p(x\mid\theta):\theta\in\Theta\subseteq\mathbb{R}^d\}$，真实参数 $\theta_0$。统计量 $\hat\theta=\hat\theta(X_1,\dots,X_n)$ 的平方误差风险分解为

$$
\mathbb{E}_{\theta_0}\big[\|\hat\theta-\theta_0\|_2^2\big]
=\|\mathbb{E}_{\theta_0}[\hat\theta]-\theta_0\|_2^2
+\mathbb{E}_{\theta_0}\big[\|\hat\theta-\mathbb{E}_{\theta_0}[\hat\theta]\|_2^2\big],
$$

即偏差平方加方差；标量情形即 $\operatorname{MSE}=\operatorname{Var}+\operatorname{Bias}^2$，交叉项因 $(\hat\theta-\mathbb{E}\hat\theta)$ 均值为零而消失。

**似然、对数似然与得分。** 似然 $L(\theta)=\prod_i p(x_i\mid\theta)$，对数似然 $\ell_n(\theta)=\sum_i \log p(x_i\mid\theta)$；单样本得分 $s(x;\theta)=\nabla_\theta \log p(x\mid\theta)$，总得分 $S_n(\theta)=\sum_i s(x_i;\theta)$。

**Fisher 信息。** 单样本期望 Fisher 信息矩阵为

$$
I(\theta)=\mathbb{E}_{\theta}\big[s(X;\theta)s(X;\theta)^\top\big]
=-\mathbb{E}_{\theta}\big[\nabla_\theta^2\log p(X\mid\theta)\big],
$$

第二个等号在可交换求导与积分时成立；$n$ 个独立样本信息为 $nI(\theta)$。观测 Fisher 信息 $ -\nabla^2\ell_n(\hat\theta)$ 不取期望，数值上更易得。

**估计量的性质。** 无偏指 $\mathbb{E}_{\theta_0}[\hat\theta]=\theta_0$；一致（弱）指 $\hat\theta_n\xrightarrow{p}\theta_0$；渐近正态指 $\sqrt{n}(\hat\theta_n-\theta_0)\xrightarrow{d}N(0,V)$。若 $V=I(\theta_0)^{-1}$，称渐近有效（达到渐近 Cramér–Rao 下界）。**MLE** $\hat\theta_{\text{MLE}}=\arg\max_\theta\ell_n(\theta)$，内点可微时满足 $S_n(\hat\theta_{\text{MLE}})=0$。

**MAP 与损失视角。** 给定先验 $p(\theta)$，后验最大点

$$
\hat\theta_{\text{MAP}}=\arg\max_\theta\big[\ell_n(\theta)+\log p(\theta)\big]
=\arg\min_\theta\Big[-\ell_n(\theta)-\log p(\theta)\Big].
$$

**M-估计**更一般地为

$$
\hat\theta_M=\arg\min_\theta \frac1n\sum_{i=1}^n \rho(X_i,\theta),
$$

其中 $\rho$ 可为 $-\log p$、Huber、分位数损失等；MLE 是 $\rho=-\log p$ 的特例，MAP 是加正则项的经验 M-估计。

**正则条件。** 参数空间开、$\theta_0$ 内点；支撑与 $\theta$ 无关；$\log p$ 两次可微；积分与求导可交换；$I(\theta_0)$ 有限正定；可识别。违反时 MLE 的存在性、一致性与渐近正态性需单独证明。

## 推导：Fisher 信息、Cramér–Rao 与渐近正态

### 1. 得分均值为零，Fisher 信息是得分方差

由密度归一化 $\int p(x\mid\theta)\,dx=1$，对 $\theta$ 求导（正则条件允许交换）：

$$
0=\nabla_\theta\int p(x\mid\theta)dx=\int \nabla_\theta p(x\mid\theta)dx
=\int p(x\mid\theta)\nabla_\theta\log p(x\mid\theta)dx,
$$

即 $\mathbb{E}_\theta[s(X;\theta)]=0$。再对 $\theta$ 求一次导：

$$
0=\nabla_\theta\int p(x\mid\theta)s(x;\theta)dx
=\int p\Big(s\,s^\top+\nabla_\theta s\Big)dx
=\mathbb{E}_\theta[s(X;\theta)s(X;\theta)^\top]+\mathbb{E}_\theta[\nabla_\theta^2\log p(X\mid\theta)],
$$

故 $I(\theta)=\mathbb{E}[ss^\top]=-\mathbb{E}[\nabla^2\log p(X\mid\theta)]$。

### 2. Cramér–Rao 下界

设 $T(X_1,\dots,X_n)$ 是标量无偏估计量，$\mathbb{E}_\theta[T]=\theta$。对 $\theta$ 求导：

$$
1=\frac{\partial}{\partial\theta}\int T\,p_\theta(x)dx
=\int T\,\nabla_\theta \log p_\theta(x)\,p_\theta(x)dx
=\mathbb{E}_\theta[T\,S_n(\theta)]
$$

（对 $n$ 个样本，$S_n=\sum_i s_i$）。因为 $\mathbb{E}[S_n]=0$，有 $\operatorname{Cov}(T,S_n)=\mathbb{E}[TS_n]=1$。由 Cauchy–Schwarz：

$$
1^2=\operatorname{Cov}(T,S_n)^2\le \operatorname{Var}(T)\operatorname{Var}(S_n)
=\operatorname{Var}(T)\cdot nI(\theta),
$$

因此

$$
\operatorname{Var}_\theta(T)\ge\frac{1}{nI(\theta)} .
$$

等号当且仅当 $S_n$ 是 $T-\theta$ 的线性函数（如 Bernoulli 样本比例）；矩阵形式为 $\operatorname{Cov}(\hat\theta)\succeq\frac1n I(\theta)^{-1}$。下界要求无偏、支撑正则且可交换求导；$U[0,\theta]$ 的 MLE 是样本最大值，以 $1/n$ 而非 $1/\sqrt n$ 收敛，正因为支撑依赖参数。

### 3. MLE 的渐近正态性

设 $\hat\theta$ 为内点 MLE，得分方程 $S_n(\hat\theta)=0$。在 $\theta_0$ 处做一阶 Taylor 展开（每个分量）：

$$
0=S_n(\hat\theta)
=S_n(\theta_0)+\nabla_\theta S_n(\theta_0)(\hat\theta-\theta_0)+O_p(\|\hat\theta-\theta_0\|^2).
$$

于是

$$
\sqrt{n}(\hat\theta-\theta_0)
=-\Big[\frac1n\nabla_\theta S_n(\theta_0)\Big]^{-1}\frac1{\sqrt n}S_n(\theta_0)+o_p(1).
$$

由大数定律 $\frac1n\nabla_\theta S_n(\theta_0)\xrightarrow{p}-I(\theta_0)$，由中心极限定理 $\frac1{\sqrt n}S_n(\theta_0)\xrightarrow{d}N(0,I(\theta_0))$；由 Slutsky 定理

$$
\sqrt{n}(\hat\theta-\theta_0)\xrightarrow{d}
N\!\big(0,\ I(\theta_0)^{-1}\big).
$$

MLE 的有限样本偏差一般为 $O(1/n)$，渐近无偏不等于无偏。

### 4. MAP 与 L2/L1 正则：尺度条件

设线性观测 $y=X\theta+\varepsilon$，$\varepsilon\sim N(0,\sigma^2 I_n)$（$\sigma^2$ 已知），则 $\ell(\theta)=-\frac{1}{2\sigma^2}\|y-X\theta\|_2^2+\text{const}$。

**高斯先验（L2/岭回归）。** 取 $\theta_j\sim N(0,\tau^2)$ 独立，则 $-\log p(\theta)=\frac{1}{2\tau^2}\|\theta\|_2^2+\text{const}$，乘以 $2\sigma^2$ 得 $\hat\theta_{\text{MAP}}=\arg\min_\theta[\frac12\|y-X\theta\|_2^2+\frac{\sigma^2}{2\tau^2}\|\theta\|_2^2]$。因此 $\frac12\|y-X\theta\|^2+\frac{\lambda}{2}\|\theta\|^2$ 对应 $\lambda=\sigma^2/\tau^2$。**尺度条件**：$\sigma^2,\tau^2$ 要同单位；$\sigma^2$ 未知或目标取平均时 $\lambda$ 随之缩放。先验协方差为 $\Sigma_0$ 时得广义岭回归；非高斯似然或正则不覆盖截距时等价不成立。

**Laplace 先验（L1/Lasso）。** 取 $p(\theta_j)=\frac{1}{2b}e^{-|\theta_j|/b}$，则 $-\log p(\theta)=\frac1b\|\theta\|_1+\text{const}$；把 $\frac{1}{2\sigma^2}\|y-X\theta\|_2^2+\frac1b\|\theta\|_1$ 乘以 $2\sigma^2$，得目标 $\frac12\|y-X\theta\|^2+\frac{\sigma^2}{b}\|\theta\|_1$，故 $\lambda=\sigma^2/b$。Laplace 在 0 处有尖峰，MAP 可给出精确零系数；但 **MAP 稀疏不等于后验分布支持稀疏**。Lasso 在相关特征与高维下选择可能不一致，本单元只讨论代数对应。

### 5. M-估计与影响函数

对 $\hat\theta_M=\arg\min_\theta \frac1n\sum_i \rho(X_i,\theta)$，记 $\psi=\nabla_\theta\rho$，一阶条件 $\frac1n\sum_i\psi(X_i,\hat\theta)=0$；在伪真值 $\theta_0$ 附近展开得 $\hat\theta_M-\theta_0\approx-[\mathbb{E}\nabla_\theta\psi]^{-1}\frac1n\sum_i\psi(X_i,\theta_0)$。定义**影响函数** $\operatorname{IF}(x;\theta_0)=-[\mathbb{E}\nabla_\theta\psi]^{-1}\psi(x,\theta_0)$，描述单个观测 $x$ 对估计量的近似影响，渐近协方差为 $\frac1n\mathbb{E}[\operatorname{IF}\operatorname{IF}^\top]$。$\rho=-\log p$ 时 $\psi=-s$，恢复 Fisher 信息；离群点使 $\psi$ 无界则估计不稳健，Huber 令 $|\psi|\le\delta$，以少量效率换取有界影响。

## 算法流程与复杂度

以牛顿法求 MLE 为例；参数多时显式 Hessian 代价高，可用随机梯度、L-BFGS、IRLS 或采样近似。凸对数似然（如指数族）通常有唯一解。

```text
输入: 样本 D, 初值 θ_0, 容差 ε
for t = 0, 1, ..., T_max:
  1. 计算梯度 g_t = ∇ℓ(θ_t) = Σ_i s(x_i; θ_t)
  2. 计算 Hessian H_t = ∇²ℓ(θ_t) = -Σ_i I_obs(x_i; θ_t)
  3. 若 ||g_t|| < ε: 停止
  4. 解 H_t d_t = -g_t（加阻尼 H_t - μI 若不定）
  5. 回溯线搜索选步长 η_t，使 ℓ(θ_t + η_t d_t) 上升
  6. θ_{t+1} ← θ_t + η_t d_t
返回 θ̂ = θ_T；标准误近似 sqrt(diag(-H_T^{-1}))
```

单次迭代复杂度 $O(n d^2+d^3)$（Hessian 与解方程），只算梯度为 $O(nd)$，子采样/拟牛顿可降为每次 $O(bd)$。凸对数似然且可识别时牛顿法局部二次收敛；非凹或边界解（$p=0$、方差非负）需重参数化（logit/log）、投影或罚函数；Hessian 奇异时标准误不能由 $-H^{-1}$ 稳定得到，应检查共线性或用广义逆/正则化。MAP 只需在梯度与 Hessian 上加先验项的导数与曲率。

## 手算示例

### 例 1：Bernoulli 的 MLE、Fisher 信息与 MAP

观测 $n=10$ 次伯努利试验，成功 $s=7$ 次。对数似然

$$
\ell(p)=s\log p+(n-s)\log(1-p),
\qquad
\ell'(p)=\frac{s}{p}-\frac{n-s}{1-p}.
$$

令 $\ell'(p)=0$ 得 $\hat p_{\text{MLE}}=s/n=0.7$。单样本 Fisher 信息

$$
I(p)=\frac{1}{p(1-p)}
$$

在 $p=0.7$ 处 $I=1/0.21\approx4.7619$。Cramér–Rao 下界 $p(1-p)/n=0.021$，样本比例方差恰为 $0.021$，达到下界；渐近标准误约 $0.1449$，Wald 95% 区间约 $[0.416,0.984]$。

若先验 $p\sim\operatorname{Beta}(2,3)$，后验 $\operatorname{Beta}(9,6)$，MAP 为后验众数

$$
\hat p_{\text{MAP}}=\frac{9-1}{15-2}=\frac{8}{13}\approx0.6154,
$$

后验均值 $9/15=0.6$；MLE 只看数据，MAP/后验均值被先验向 0.4 收缩，$n$ 增大时二者都趋于 0.7。

### 例 2：L2 与 L1 的数值收缩

取一维数据 $y=(1,3)$，模型 $y_i=\theta+\varepsilon_i$，$\varepsilon_i\sim N(0,1)$。无正则 MLE 为 $\hat\theta_{\text{MLE}}=2$。

- **L2（高斯先验 $N(0,1)$）**：最小化 $\frac12[(1-\theta)^2+(3-\theta)^2]+\frac12\theta^2$，导数为 $(\theta-1)+(\theta-3)+\theta=3\theta-4$，得 $\hat\theta_{\text{MAP}}=4/3\approx1.333$。
- **L1（Laplace 先验，$b=1$）**：最小化 $\frac12[(1-\theta)^2+(3-\theta)^2]+|\theta|$。若 $\theta>0$，导数为 $2\theta-4+1=0$，得 $\theta=1.5>0$，故 $\hat\theta_{\text{L1}}=1.5$。

两者都把估计从 2 拉向 0，L1 收缩更小；若数据全低于阈值，L1 可把系数压到 0，L2 只会变小。结论依赖 $\sigma^2=1$ 与损失写法，噪声方差或目标缩放会改变 $\lambda$。

### 例 3：偏差–方差权衡的具体数值

设 $S\sim\operatorname{Binomial}(n,p)$，$n=10$，考虑无偏估计 $\hat p=S/10$ 与拉普拉斯平滑估计 $\tilde p=(S+1)/12$。

- 在 $p=0.5$ 处：$\mathbb{E}[\hat p]=0.5$，$\operatorname{Var}(\hat p)=p(1-p)/n=0.025$，故 $\operatorname{MSE}(\hat p)=0.025$。对 $\tilde p$，偏差 $(1-2p)/12=0$，方差 $np(1-p)/(n+2)^2=2.5/144\approx0.01736$，MSE 更低。
- 在 $p=0.9$ 处：$\operatorname{MSE}(\hat p)=0.09/10=0.009$；$\tilde p$ 的偏差 $(1-1.8)/12=-0.0667$，方差 $10\times0.09/144=0.00625$，MSE $=0.00444+0.00625=0.01069>0.009$，反而更差。

可见“有偏优于无偏”并非普遍规律，而依赖收缩方向与真实参数：平滑估计在 $p$ 接近 0.5 时获益，在接近边界时因偏差受罚。

### 例 4：一个稳健 M-估计的直觉

对位置参数，最小二乘估计是样本均值 $\bar y$，影响函数无界，一个极端值可任意拉偏估计。Huber 损失令 $\psi(y-\theta)=\operatorname{clip}(y-\theta,-\delta,\delta)$，对应 M-估计满足 $\frac1n\sum_i\psi(y_i-\hat\theta)=0$；超过 $\delta$ 的点影响被截断，估计有界稳健。例如 $(0,1,2,3,100)$ 的均值是 21.2，而 Huber($\delta=1.5$) 把离群点 100 的贡献限制为 1.5，估计被拉向多数点，体现稳健性与效率的交换。

## 变体、比较与权衡

**MLE、MAP 与稳健 M-估计对比。**

| 方法 | 目标 | 先验/正则 | 主要优势 | 主要代价与失效 |
| --- | --- | --- | --- | --- |
| MLE | $\max_\theta \ell_n(\theta)$ | 无 | 渐近有效、变换不变、简单 | 小样本可能过拟合、无稀疏性、非稳健、边界可能无解 |
| MAP | $\max_\theta[\ell_n+\log p(\theta)]$ | 显式先验 | 可编码结构与尺度、对应正则 | 依赖先验与尺度、后验众数不具变换不变性、不保证稀疏后验 |
| M-估计（如 Huber） | $\min_\theta\frac1n\sum\rho(X_i,\theta)$ | 可选择稳健损失 | 有界影响、对离群点稳健 | 效率损失、凸性/尺度参数选择、渐近方差需 sandwich 校正 |
| 惩罚 MLE（Lasso 等） | $\ell_n(\theta)-\lambda R(\theta)$ | 罚项 | 高维稀疏、可预测 | 偏差、选择不一致、$\lambda$ 依赖尺度与噪声 |

**估计量性质对照。**

| 性质 | 定义 | 依赖条件 | 常见误区 |
| --- | --- | --- | --- |
| 无偏 | $\mathbb{E}[\hat\theta]=\theta_0$ | 对有限样本取期望 | 无偏不一定 MSE 最小；有偏可更优 |
| 一致 | $\hat\theta_n\xrightarrow{p}\theta_0$ | 可识别、紧性/连续性或大数定律 | 一致不保证有限样本无偏；误设时收敛到伪真值 |
| 渐近正态 | $\sqrt n(\hat\theta-\theta_0)\xrightarrow{d}N(0,V)$ | 内点、正则、$I$ 正定；独立样本 | 非 iid/重尾/边界需不同渐近 |
| 渐近有效 | $V=I(\theta_0)^{-1}$ | 无偏或局部渐近无偏正则估计 | 达到 CR 下界不保证有限样本最优 |
| 稳健 | 影响函数有界/高崩溃点 | 损失有界导数、数据分布假设弱 | 稳健不等于无偏；代价是效率与调参 |

## 误区、反例与局限

1. **“无偏估计一定更好。”** MSE 含偏差平方与方差。例 3 的 $\tilde p$ 在 $p=0.5$ 时 MSE 小于无偏估计，在 $p=0.9$ 时反过来；James–Stein 现象表明 $d\ge3$ 时有偏收缩可在总平方误差上一致更优，但坐标并不无偏。
2. **“MLE 总是无偏。”** Bernoulli 的 $\hat p=s/n$ 无偏，但正态方差 MLE $\frac1n\sum(x_i-\bar x)^2$ 期望为 $\frac{n-1}{n}\sigma^2$，$U[0,\theta]$ 的 MLE $\max_i X_i$ 期望为 $\frac{n}{n+1}\theta$；变换不变性也不意味着无偏保持。
3. **“Fisher 信息与参数化无关。”** 若 $\phi=g(\theta)$ 可逆可微，则 $I(\phi)=I(\theta)(d\theta/d\phi)^2$（矩阵形式为 Jacobian 合同变换）。CR 下界协变一致，但数值依赖参数化；MLE 变换不变，MAP 则不是。
4. **“Cramér–Rao 下界对所有估计量成立且总能达到。”** CR 只适用于正则模型下的无偏（或渐近无偏）估计；有偏估计可降低方差而突破下界，$U[0,\theta]$ 支撑依赖参数，CR 不适用。
5. **“MAP 就是后验均值。”** MAP 是后验密度最大点、依赖参数化；后验均值最小化平方误差。
6. **“加 L2 就是高斯先验，加 L1 就是 Laplace 先验，与尺度无关。”** 仅当似然为高斯、噪声方差与先验尺度按比例设定、罚项覆盖同样参数时成立；平均目标或未标准化会改变 $\lambda$ 含义；非高斯似然下 L2 不再对应高斯先验。
7. **“模型误设时 MLE 仍收敛到真参数。”** 真实分布不在参数族内时，MLE 收敛到最小化 $\mathrm{KL}(p_{\text{true}}\|p_\theta)$ 的伪真值；“无偏”与 CR 解释失效，方差应用 sandwich 公式（Huber–White）修正。

## 前沿与开放问题

- **大模型评估中的有限样本误差棒。** 2024 年预印本讨论为语言模型评测加入统计误差棒，涵盖二项/多项比例、配对比较与重采样方差估计（[Miller 2024](source:errorbars-2024)，预印本）。
- **一般范数与分布下的良性过拟合。** 过参数化插值解的测试误差极限随输出范式与数据分布变化；2026 年预印本研究一般范数与分布下的良性过拟合（[Barzilai–Shamir 2026](source:benign-overfit-general-2026)，预印本），但结论对模型结构与正则化高度敏感。
- **高维 M-估计与正则化推断**。当 $d$ 与 $n$ 同阶或更大，惩罚导致非标准渐近（近似正态、去偏 Lasso、后选择推断），CR 下界与 $-H^{-1}$ 标准误不再直接适用；工具属于 [高维概率与随机矩阵](topic:fnd.math.highdim) 与 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 自测与面试追问

1. **概念题**：写出 MSE 的偏差–方差分解，并解释“有偏估计可能更好”的条件。  
   *要点*：$\operatorname{MSE}=\operatorname{Var}+\operatorname{Bias}^2$；当降低的方差超过引入的偏差平方时更好，取决于真实参数与估计器，如例 3 在 $p=0.5$ 与 $p=0.9$ 结论相反。
2. **推导题**：证明单样本得分均值为零，并证明无偏估计的 Cramér–Rao 下界 $\operatorname{Var}(T)\ge1/(nI(\theta))$。  
   *提示*：对 $\int p=1$ 求导；对 $\mathbb{E}[T]=\theta$ 求导得到 $\operatorname{Cov}(T,S_n)=1$，再用 Cauchy–Schwarz 与 $\operatorname{Var}(S_n)=nI$。
3. **计算题**：观测 10 次 Bernoulli 成功 7 次，先验 Beta(2,3)。求 MLE、MAP 与后验预测成功概率，并比较先验作用。  
   *答案*：MLE $0.7$；后验 Beta(9,6)，MAP $(9-1)/(15-2)=8/13\approx0.6154$；后验预测均值 $9/15=0.6$；先验把估计向 0.4 收缩，样本量越大影响越小。
4. **设计题**：$y=(1,3)$、噪声方差 1，加高斯先验 $N(0,1)$ 与 Laplace 先验（$b=1$）时 MAP 分别是多少？尺度条件是什么？  
   *要点*：MLE $2$；L2 得 $4/3$，L1 得 $1.5$；若目标取平均或 $\sigma^2$ 改变，$\lambda$ 按 $\sigma^2/(n\tau^2)$ 或 $\sigma^2/b$ 缩放。

## 参考资料与覆盖检查

- Christopher M. Bishop, *Pattern Recognition and Machine Learning*（2006）：MLE、MAP、偏差方差与正则化（[bishop-prml](source:bishop-prml)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: An Introduction*（2022）：指数族 MLE、Fisher 信息、渐近推断与 M-估计（[murphy-pml1](source:murphy-pml1)）。
- Evan Miller, *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations*（2024）：预印本，评测误差棒与有限样本方差（[errorbars-2024](source:errorbars-2024)）。
- Daniel Barzilai, Ohad Shamir, *Benign Overfitting for General Norms and Distributions*（2026）：预印本，一般范数与分布下的过参数化估计（[benign-overfit-general-2026](source:benign-overfit-general-2026)）。

**覆盖检查。** 已覆盖：① 对数似然、得分与 MLE；② 偏差–方差、一致性与渐近正态；③ MAP 与 L2/L1 尺度；④ Fisher 信息、CR 下界与有效估计；⑤ M-估计、影响函数与稳健边界（依次见定义、推导 1–5、例 1–4 与误区）。边界：检验与评估见 [模型评估与统计推断](topic:fnd.ml.statistics)，共轭更新见 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning)，极限定理见 [大数定律、中心极限定理与集中不等式](unit:fnd.math.probability.concentration)。
