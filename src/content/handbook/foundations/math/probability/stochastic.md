---
uid: fnd.math.probability.stochastic
kind: unit
title: 随机过程、马尔可夫链与混合时间
description: 从过滤与马尔可夫性出发，推导转移矩阵、Chapman–Kolmogorov 方程、平稳分布、可逆性与混合时间，补充鞅、泊松过程、布朗运动与 SDE 接口，并说明 MCMC、序列模型与扩散模型中的应用边界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

语言 token 有上下文，MCMC 下一步依赖当前状态，扩散模型每步加噪建立在上一步之上。**当随机变量按时间排列、彼此相关时，“分布”升级为“过程”，“收敛”升级为“遗忘初始状态的速度”**：MCMC 目标分布正确但混合极慢时样本仍不可信；自回归模型假设的正是马尔可夫性；前向加噪偏离理想分布会让反向采样出错。

学完应能：

- 用过滤、适应过程与转移核定义马尔可夫性，写出转移矩阵并证明 Chapman–Kolmogorov 与平稳方程；
- 判断不可约、周期、可逆，求平稳分布与谱隙，用谱界或耦合估计混合时间；
- 定义鞅与停时，正确使用可选停止与 Azuma–Hoeffding，并识别条件失效的反例；
- 写出泊松过程、布朗运动与 OU 型 SDE 的关键性质与 Euler–Maruyama 误差阶，说明 MCMC、序列模型、扩散模型各自使用的结论。

先修是 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 的条件分布、[大数定律、中心极限定理与集中不等式](unit:fnd.math.probability.concentration) 的极限与 Hoeffding 界，以及 [线性代数与矩阵分析](topic:fnd.math.linear) 的谱分解；本单元是 [概率论与统计推断](topic:fnd.math.probability) 的最后一单元。

## 先修与直觉

把马尔可夫链想成状态图上的随机游走：下一步只依赖当前位置，转移矩阵每行是去向分布。若链不可约且非周期，初值被遗忘，行分布收敛到唯一平稳分布 $\pi$；收敛快慢由次特征值决定，谱隙越大混合越快，瓶颈会显著拖慢混合。鞅是“公平游戏”：已知当前信息，下一时刻期望等于当前值；可选停止在适当条件下保持这一性质。

边界：马尔可夫性只排除给定当前后与更早历史的依赖，不表示 $X_{t+1}$ 与 $X_t$ 独立；平稳分布存在不代表任意初值都收敛（周期链振荡）；可逆性便于分析但非收敛必要条件；长程记忆、隐藏状态与非时齐性超出基本马尔可夫假设。

## 定义、符号与假设

**过程、过滤与马尔可夫性。** 随机过程是随机变量族 $\{X_t:t\in T\}$；过滤 $\{\mathcal{F}_t\}$ 是递增信息 $\sigma$-代数族，$X_t$ 关于 $\mathcal{F}_t$ 可测称适应。过程满足**马尔可夫性**：对任意 $A\subseteq S$，

$$
\mathbb{P}(X_{t+1}\in A\mid\mathcal{F}_t)
=\mathbb{P}(X_{t+1}\in A\mid X_t)=:K(X_t,A)\quad\text{a.s.},
$$

$K$ 为转移核。有限状态 $S=\{1,\dots,n\}$ 下转移矩阵 $P$ 行随机（$P_{ij}\ge0,\sum_jP_{ij}=1$），初始分布 $\mu$ 的 $t$ 步分布为 $\mu P^t$。

**Chapman–Kolmogorov。** 记 $P^{(m)}_{ij}=\mathbb{P}(X_{t+m}=j\mid X_t=i)$，则

$$
P^{(m+n)}_{ij}=\sum_{k\in S}P^{(m)}_{ik}P^{(n)}_{kj}
\qquad\text{（矩阵形式 }P^{m+n}=P^mP^n\text{）},
$$

有限链**不可约**指对任意 $i,j$ 存在 $m\ge1$ 使 $P^m_{ij}>0$；状态周期 $d(i)=\gcd\{m\ge1:P^m_{ii}>0\}$，不可约链各状态周期相同，周期 1 称**非周期**（自环 $P_{ii}>0$ 为充分条件）。

**平稳与可逆。** 分布 $\pi$ 平稳指 $\pi P=\pi$（$\pi_j=\sum_i\pi_iP_{ij}$，归一化）；若满足**细致平衡** $\pi_iP_{ij}=\pi_jP_{ji}$，称链关于 $\pi$ 可逆（两边对 $i$ 求和并用行和为 1 即得平稳）；可逆便于谱分析与 MCMC 构造，但非平稳必要条件。

**混合时间与谱隙。** 全变差 $\|p-q\|_{\mathrm{TV}}=\frac12\sum_x|p(x)-q(x)|$；有限链 $t_{\mathrm{mix}}(\varepsilon)=\min\{t\ge0:\max_x\|P^t(x,\cdot)-\pi\|_{\mathrm{TV}}\le\varepsilon\}$。若链可逆，$D^{1/2}PD^{-1/2}$（$D=\operatorname{diag}(\pi)$）对称，$P$ 有实特征值 $1=\lambda_1\ge\lambda_2\ge\cdots\ge\lambda_n\ge-1$；**谱隙** $\gamma=1-\lambda_2$。令 $\lambda_*=\max\{|\lambda_2|,|\lambda_n|\}$，不可约可逆链非周期等价于 $\lambda_*<1$。

**鞅与停时。** 适应过程 $M_t$ 是鞅，若 $\mathbb{E}|M_t|<\infty$ 且 $\mathbb{E}[M_{t+1}\mid\mathcal{F}_t]=M_t$ a.s.。停时 $\tau$ 满足 $\{\tau\le t\}\in\mathcal{F}_t$。**可选停止**：若 $\tau$ 有界或 $M_{t\wedge\tau}$ 一致可积/有界，则 $\mathbb{E}[M_\tau]=\mathbb{E}[M_0]$。**Azuma–Hoeffding**：若 $|M_t-M_{t-1}|\le c_t$ a.s.，

$$
\mathbb{P}(|M_n-M_0|\ge t)\le2\exp\!\Big(-\frac{t^2}{2\sum_{i=1}^n c_i^2}\Big).
$$

**泊松过程与布朗运动。** 速率 $\lambda$ 的泊松过程 $N_t$：$N_0=0$，独立增量，$N_t-N_s\sim\operatorname{Poisson}(\lambda(t-s))$，到达间隔 iid $\operatorname{Exp}(\lambda)$，$\mathbb{E}N_t=\operatorname{Var}(N_t)=\lambda t$。标准布朗运动 $W_t$：$W_0=0$，连续路径，独立增量 $W_t-W_s\sim N(0,t-s)$，$\operatorname{Cov}(W_s,W_t)=\min(s,t)$；$[W]_t=t$，路径几乎必然处处不可微、总变差无穷。

**SDE 与 Euler–Maruyama。** Itô 型 SDE $dX_t=b(X_t,t)dt+\sigma(X_t,t)dW_t$，$b$ 为漂移、$\sigma$ 为扩散；Lipschitz 与线性增长系数下解唯一。步长 $\Delta t$、$\xi_k\stackrel{\text{iid}}{\sim}N(0,1)$ 的 Euler–Maruyama 格式为

$$
X_{k+1}=X_k+b(X_k,t_k)\Delta t+\sigma(X_k,t_k)\sqrt{\Delta t}\,\xi_k .
$$

## 推导：转移、混合、鞅与布朗运动

### 1. Chapman–Kolmogorov、平稳与收敛

由全概率公式与马尔可夫性，对 $m,n\ge0$：

$$
P^{m+n}_{ij}
=\sum_k\mathbb{P}(X_{t+m}=k\mid X_t=i)\mathbb{P}(X_{t+m+n}=j\mid X_{t+m}=k)
=\sum_kP^m_{ik}P^n_{kj}.
$$

有限不可约链的平稳分布唯一（$P^\top$ 特征值 1 的归一化左特征向量），且当链非周期时 $P^t\to\mathbf{1}\pi^\top$（按行）。若周期为 $d>1$，$P^{td}$ 在 $d$ 个循环类间振荡：两状态轮换 $P=\begin{pmatrix}0&1\\1&0\end{pmatrix}$ 的平稳分布为 $(1/2,1/2)$，但 $P^{2k}=I$，不收敛。

### 2. 可逆链的谱分解与混合时间上界

设 $\pi(x)>0$ 可逆，$D=\operatorname{diag}(\pi)$，$S=D^{1/2}PD^{-1/2}$ 对称且与 $P$ 相似，故 $P$ 有实特征值 $1=\lambda_1\ge\lambda_2\ge\cdots\ge\lambda_n\ge-1$ 与 $L^2(\pi)$ 标准正交特征函数 $\{f_i\}$（$f_1\equiv1$）。谱分解给出

$$
\frac{P^t(x,y)}{\pi(y)}-1=\sum_{i=2}^n\lambda_i^t f_i(x)f_i(y).
$$

对 $y$ 取 $L^2(\pi)$ 范数：由 $\sum_{i\ge2}f_i(x)^2=\frac1{\pi(x)}-1\le\frac1{\pi_{\min}}$，再用 TV 与 $L^2$ 的 Cauchy–Schwarz 得

$$
\|P^t(x,\cdot)-\pi\|_{\mathrm{TV}}
\le\frac12\Big\|\frac{P^t(x,\cdot)}{\pi(\cdot)}-1\Big\|_{L^2(\pi)}
\le\frac{\lambda_*^t}{2\sqrt{\pi_{\min}}},
\qquad
\lambda_*=\max\{|\lambda_2|,|\lambda_n|\}.
$$

因此 $t_{\mathrm{mix}}(\varepsilon)\le\lceil\log(1/(2\varepsilon\sqrt{\pi_{\min}}))/\log(1/\lambda_*)\rceil$（亦可放缩为分母 $1-\lambda_*$）。对懒链 $\frac12(I+P)$，特征值非负、$\lambda_*=\lambda_2$。谱隙小意味着存在难跨越的瓶颈；上界依赖可逆性、$\pi_{\min}$ 与 $\lambda_*$，非可逆链常用耦合或 Dobrushin 系数。

### 3. 耦合不等式

设 $(X_t,Y_t)$ 共享转移核，$\tau=\inf\{t:X_t=Y_t\}$，之后令二者相等。对任意 $A$，

$$
|P^t(x,A)-P^t(y,A)|
=|\mathbb{P}(X_t\in A)-\mathbb{P}(Y_t\in A)|
\le\mathbb{P}(\tau>t),
$$

故 $\|P^t(x,\cdot)-P^t(y,\cdot)\|_{\mathrm{TV}}\le\mathbb{P}(\tau>t)$；取 $Y_0\sim\pi$ 得对 $\pi$ 的界。耦合不要求可逆，直观且可构造几何尾界。

### 4. 鞅、可选停止与 Azuma–Hoeffding

$M_{t\wedge\tau}$ 仍是鞅，故 $\mathbb{E}[M_{t\wedge\tau}]=\mathbb{E}[M_0]$；若 $\tau$ 有界或 $M_{t\wedge\tau}$ 一致可积，令 $t\to\infty$ 得 $\mathbb{E}[M_\tau]=\mathbb{E}[M_0]$。反例：对称随机游走从 0 出发，$\tau=\inf\{t:S_t=1\}$，则 $S_\tau=1$ 而 $\mathbb{E}S_0=0$；因 $\tau$ 无界且停止过程不一致可积，可选停止不成立。

Azuma–Hoeffding 与 Hoeffding 引理同源：对鞅差 $\Delta_i$，由 $|\Delta_i|\le c_i$ 与条件矩母函数界 $\mathbb{E}[e^{\lambda\Delta_i}\mid\mathcal{F}_{i-1}]\le e^{\lambda^2c_i^2/2}$ 迭代得 $\mathbb{E}e^{\lambda(M_n-M_0)}\le e^{\lambda^2\sum c_i^2/2}$；用 Markov 并取 $\lambda=t/\sum c_i^2$ 得 $2\exp(-t^2/(2\sum c_i^2))$。它是 McDiarmid 有界差分的鞅版本；矩阵/相依版本见 [高维概率与随机矩阵](topic:fnd.math.highdim)。

### 5. 泊松、布朗运动与 Ornstein–Uhlenbeck

泊松过程增量独立且只依赖区间长度，是连续时间马尔可夫过程；$N_t$ 均值方差均为 $\lambda t$。布朗运动是随机游走缩放极限：$W_n(t)=S_{\lfloor nt\rfloor}/\sqrt n\Rightarrow W$（Donsker 定理），也是离散加噪逼近连续扩散的接口。其协方差 $\mathbb{E}W_sW_t=\min(s,t)$，二次变差 $\sum_i(W_{t_{i+1}}-W_{t_i})^2\to t$；所以 Itô 引理比普通链式法则多出 $\frac12f''\sigma^2dt$ 项（随机积分构造见 [Karatzas–Shreve](source:karatzas-shreve-1991)）。

OU 过程 $dX_t=-\theta X_tdt+\sigma dW_t$（$\theta>0$）用积分因子 $e^{\theta t}$：

$$
X_t=e^{-\theta t}X_0+\sigma\int_0^t e^{-\theta(t-s)}dW_s,
$$

由 Itô 等距，$\mathbb{E}[X_t\mid X_0]=e^{-\theta t}X_0$，

$$
\operatorname{Var}(X_t\mid X_0)
=\sigma^2\int_0^t e^{-2\theta(t-s)}ds
=\frac{\sigma^2}{2\theta}(1-e^{-2\theta t})
\to\frac{\sigma^2}{2\theta}.
$$

故唯一平稳分布为 $N(0,\sigma^2/(2\theta))$，指数遗忘速率 $e^{-2\theta t}$。扩散模型前向过程即 OU 型加噪，反向需估计 score；前向非渐近 TV 界仍是 2024 年的研究问题。

**Euler–Maruyama 误差。** Lipschitz 系数下强误差（同一布朗路径的均方误差）为 $O(\sqrt{\Delta t})$，弱误差（光滑测试函数的期望误差）为 $O(\Delta t)$；$\Delta t$ 过大可能爆破、破坏细致平衡或引入偏差。

## 算法流程与复杂度

有限链分析通常含“求平稳分布、检查不可约/非周期、估计混合”三步。下面的流程基于幂迭代，大状态空间用稀疏乘与谱方法。

```text
输入: 行随机矩阵 P (n×n), 初始状态 x0, 容差 ε, 最大步数 T_max
1. 估计平稳分布: 用幂迭代 v ← vP（或解 (Pᵀ-I)π=0, 1ᵀπ=1）
   直到 ||v - π||_TV ≤ 1e-10，得到 π（也可用 P^T 的 Perron 向量）
2. v ← e_{x0}（行向量）
3. for t = 1..T_max:
     v ← vP
     d_t ← 0.5 * ||v - π||_1
     if d_t ≤ ε: return t, d_t, π
4. return T_max, d_t, π（未达精度；检查可逆性与谱隙）
若可逆且已知谱隙 γ: 用 t_mix 上界
    t_bound = ceil(log(1/(2*ε*sqrt(min(π)))) / log(1/λ_*))
```

幂迭代每步对稠密 $P$ 为 $O(n^2)$、稀疏转移为 $O(|\mathcal{E}|)$（有向边数）；解线性方程稠密为 $O(n^3)$。可逆链可用对称化矩阵的 Lanczos 以 $O(|\mathcal E|k)$ 量级估计前 $k$ 个特征值，通常比逐次乘 $P$ 快。MCMC 转移核的构造、接受率调参与诊断见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes) 的 MCMC 单元；本单元只提供混合与平稳性判据。

## 手算示例

### 例 1：两状态链的平稳分布、可逆性、谱隙与混合

设雨天/晴天链

$$
P=\begin{pmatrix}0.8&0.2\\0.3&0.7\end{pmatrix}.
$$

**平稳分布**：解 $\pi P=\pi$，即 $\pi_1=0.8\pi_1+0.3\pi_2$，得 $0.2\pi_1=0.3\pi_2$，结合 $\pi_1+\pi_2=1$ 得 $\pi_1=0.6,\pi_2=0.4$。

**可逆性**：检查细致平衡 $\pi_1P_{12}=0.6\times0.2=0.12=\pi_2P_{21}=0.4\times0.3$，故链可逆。

**不可约、非周期**：$P_{12},P_{21}>0$ 故不可约；对角元 $P_{11},P_{22}>0$ 给自环，故非周期。

**谱隙**：迹 $1.5$，已知特征值 1，故 $\lambda_2=0.5$；谱隙 $\gamma=0.5$，$\lambda_*=0.5$。

**精确混合**：从状态 1 出发，$P^t(1,\cdot)$ 的第 1 分量为 $0.6+0.4\times0.5^t$，第 2 分量为 $0.4-0.4\times0.5^t$，故

$$
\|P^t(1,\cdot)-\pi\|_{\mathrm{TV}}=0.4\times0.5^t .
$$

$t=1$ 时 TV $=0.2$，$t=2$ 时 $P^2(1,\cdot)=(0.7,0.3)$、TV $=0.1$，故 $t_{\mathrm{mix}}(0.1)=2$。谱上界给出

$$
t_{\mathrm{mix}}(0.1)\le
\left\lceil\frac{\log(1/(2\times0.1\times\sqrt{0.4}))}{\log 2}\right\rceil
=\left\lceil\frac{\log(7.9057)}{0.6931}\right\rceil
=\lceil2.98\rceil=3,
$$

比精确值大 1。

### 例 2：可选停止与赌徒破产

简单对称随机游走 $S_t$ 从 $x=3$ 出发，每次 $\pm1$，在 $\{0,5\}$ 处停止，$\tau=\inf\{t:S_t\in\{0,5\}\}$。$S_t$ 是鞅，$\tau\le\infty$ 但在有限状态区间内几乎必然有限且 $S_{t\wedge\tau}$ 有界（$\in[0,5]$），故满足可选停止：

$$
3=S_0=\mathbb{E}[S_\tau]=5\cdot\mathbb{P}(S_\tau=5)+0\cdot\mathbb{P}(S_\tau=0),
$$

得 $\mathbb{P}(S_\tau=5)=3/5=0.6$。又 $S_t^2-t$ 是鞅：$9=\mathbb{E}[S_\tau^2-\tau]=0.6\times25-\mathbb{E}\tau$，故 $\mathbb{E}\tau=6$。

### 例 3：OU 过程的稳态与时序方差

取 $dX_t=-2X_t\,dt+1\,dW_t$（$\theta=2,\sigma=1$），从 $X_0=0$ 出发。稳态方差为 $\sigma^2/(2\theta)=1/4=0.25$；有限时刻

$$
\operatorname{Var}(X_t)=\frac14(1-e^{-4t}).
$$

当 $t=0.5$ 时 $e^{-2}\approx0.1353$，方差约 $0.2162$；$t=1$ 时约 $0.2454$，已接近稳态。若 $X_0=1$，条件均值 $e^{-2t}$ 在 $t=0.5$ 时为 $e^{-1}\approx0.3679$，说明 OU 以指数速率遗忘初值。

### 例 4：泊松过程小计算

设到达率 $\lambda=3$/小时。$N_2\sim\operatorname{Poisson}(6)$，$\mathbb{P}(N_2=0)=e^{-6}\approx0.00248$，$\mathbb{E}N_2=\operatorname{Var}(N_2)=6$，平均到达间隔 $1/3$ 小时。用步长 $\Delta t=0.1$ 的 Bernoulli 近似时每步到达概率约 0.3，但会漏掉一步内多次到达（$O((\lambda\Delta t)^2)$），这是离散化偏差。

## 变体、比较与权衡

**离散链、连续时间链与 SDE 对照。**

| 对象 | 状态/时间 | 核心对象 | 平稳/极限 | 关键工具 |
| --- | --- | --- | --- | --- |
| 有限马尔可夫链 | 离散状态、离散时间 | 转移矩阵 $P$ | $\pi P=\pi$，非周期不可约时 $P^t\to\mathbf1\pi^\top$ | 特征值、谱隙、耦合、细致平衡 |
| 连续时间马尔可夫链 | 离散状态、连续时间 | 生成矩阵/速率 $Q$ | $Q^\top\pi=0$ 或 $\pi Q=0$，指数衰减 | 嵌入链、Poisson 化、半群 |
| 扩散过程/SDE | 连续状态、连续时间 | 漂移 $b$、扩散 $\sigma$ | Fokker–Planck 方程、平稳密度 | Itô 积分、Euler–Maruyama、Lyapunov/混合 |
| 隐马尔可夫/序列模型 | 离散隐状态与观测 | 转移与发射概率 | 滤波/平滑递推 | 前向-后向、Viterbi（见序列模型主题） |

**谱方法与耦合的比较。** 谱方法给定量速率与“瓶颈”诊断，但需可逆性与特征值；耦合不需可逆、直观，但构造可能困难、界常不紧。Metropolis–Hastings 由细致平衡保证平稳，步长与提议分布决定谱隙。MCMC、序列与扩散模型的算法见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)、序列建模主题与 [扩散模型与流匹配](topic:fnd.dl.diffusion)。

## 误区、反例与局限

1. **“马尔可夫性意味着下一步与当前无关。”** 错。马尔可夫性只要求给定当前 $X_t$ 后，未来与更早历史条件独立；$X_{t+1}$ 与 $X_t$ 通常强相关。若 $X_{t+1}=X_t$，链是确定性的但仍是马尔可夫链。
2. **“有平稳分布就一定会收敛。”** 周期链 $P=\begin{pmatrix}0&1\\1&0\end{pmatrix}$ 平稳分布为 $(1/2,1/2)$，但 $P^{2k}=I$ 永不收敛；不可约但周期的链也不收敛。必须加上非周期（或考虑 Cesàro 平均 / 连续时间嵌入）。
3. **“不可约有限链一定有唯一平稳分布且混合快。”** 唯一性对，但混合时间可以任意大：把两个团簇用概率 $\varepsilon$ 的边连接，谱隙 $\sim\varepsilon$，需要 $\sim1/\varepsilon$ 步跨越瓶颈；链不可约非周期却混合极慢。混合时间也依赖 $\varepsilon$ 与初始状态（定义取最坏初值）。
4. **“Euler–Maruyama 误差是 $O(\Delta t)$，和 ODE 一样。”** 对 Lipschitz 系数，强误差为 $O(\sqrt{\Delta t})$，弱误差 $O(\Delta t)$；步长减半只把强误差降为约 0.707 倍。系数不满足 Lipschitz 或离散链发散时，连收敛性都成问题。
5. **“布朗运动可微、路径有有限变差。”** 布朗路径几乎必然处处不可微、总变差无穷，二次变差有限且等于 $t$；把它当作普通可微函数套链式法则会漏掉 Itô 修正项，Stratonovich 与 Itô 积分在扩散系数依赖状态时给出不同 SDE 解。
6. **“可选停止总能使用。”** 需要停时有界、一致可积或有界鞅等条件；第 4 节的反例中，对称随机游走若取 $\tau=\inf\{t:S_t=1\}$，则 $\mathbb{E}S_\tau=1\ne S_0=0$，因为 $\tau$ 无界且停止过程不一致可积。

## 前沿与开放问题

- **前向扩散过程的非渐近 TV 界。** Brešar 与 Mijatović 在最小数据假设（包括流形假设）下给出前向加噪过程误差的显式非渐近总变差界，比较 Ornstein–Uhlenbeck 与 kinetic Langevin 前向过程，并论证 OU 在前向扩散中“难以击败”（[Brešar–Mijatović 2024](source:bresar-mijatovic-2024)，同行评议录用）。
- **不依赖混合时间的马尔可夫链估计。** 经典方法常需样本量随混合时间/谱隙增长；Bensimon、Kontorovich 与 Wolfer 在 Rényi 散度率下研究单轨迹有限状态 Markov 链估计，给出不依赖混合时间、最小最大轨迹长度线性于转移参数个数的估计器（[Bensimon et al. 2026](source:bensimon-mixing-2026)，预印本）。
- **弱混合假设下的矩阵浓度。** 2025 年预印本建立矩阵局部鞅的谱范数不等式及几何遍历马尔可夫链的矩阵浓度界，假设弱于 $L^2$ 谱隙或 $\psi$-混合（[Peng et al. 2025](source:peng-matrix-concentration-2025)，预印本）；具体工具见 [高维概率与随机矩阵](topic:fnd.math.highdim)。

## 自测与面试追问

1. **概念题**：马尔可夫性、不可约、非周期、可逆各保证什么？  
   *要点*：马尔可夫性给条件独立；不可约给唯一平稳分布；非周期加不可约给 $P^t\to\pi$；可逆给实谱与谱隙，不保证混合快，也非收敛必要条件。
2. **推导题**：证明 Chapman–Kolmogorov 方程；对可逆不可约链说明为何 $t_{\mathrm{mix}}(\varepsilon)\le\log(1/(2\varepsilon\sqrt{\pi_{\min}}))/\log(1/\lambda_*)$。  
   *提示*：CK 对中间状态做全概率分解；谱分解把 $P^t(x,y)/\pi(y)-1$ 写成 $\sum_{i\ge2}\lambda_i^tf_i(x)f_i(y)$，再用 $L^2(\pi)$ 与 Cauchy–Schwarz 得 $\frac12\lambda_*^t/\sqrt{\pi_{\min}}$。
3. **计算题**：对 $P=\begin{pmatrix}0.8&0.2\\0.3&0.7\end{pmatrix}$，求平稳分布、谱隙与 $t_{\mathrm{mix}}(0.1)$。  
   *答案*：$\pi=(0.6,0.4)$，特征值 $1,0.5$，谱隙 $0.5$；$\|P^t(1,\cdot)-\pi\|_{\mathrm{TV}}=0.4\times0.5^t$，$t=2$ 时等于 0.1，故 $t_{\mathrm{mix}}(0.1)=2$；谱界给 3。
4. **计算题**：公平随机游走从 3 出发，在 0 和 5 停止，求先到 5 的概率与平均停止时间。  
   *要点*：可选停止 $S_t$：$3=5p$，$p=0.6$；使用 $S_t^2-t$：$9=0.6\times25-\mathbb{E}\tau$，$\mathbb{E}\tau=6$。
5. **设计题**：MCMC 满足细致平衡还不够吗？如何判断链实用？  
   *要点*：还需不可约、非周期与足够谱隙；用 $\hat R$、有效样本量、迹图诊断；样本相关时不能套 iid Hoeffding 误差棒。

## 参考资料与覆盖检查

- David A. Levin, Yuval Peres, Elizabeth L. Wilmer, *Markov Chains and Mixing Times*（2nd ed., 2017）：谱隙、混合时间、耦合与全变差界（[levin-mixing-2017](source:levin-mixing-2017)）。
- J. R. Norris, *Markov Chains*（1997）：离散时间链、常返、细致平衡与停时（[norris-markov-1997](source:norris-markov-1997)）。
- Ioannis Karatzas, Steven E. Shreve, *Brownian Motion and Stochastic Calculus*（2nd ed., 1991）：布朗运动、随机积分与 SDE（[karatzas-shreve-1991](source:karatzas-shreve-1991)）。
- Miha Brešar, Aleksandar Mijatović, *Non-asymptotic bounds for forward processes in denoising diffusions*（2024）：同行评议录用，前向扩散过程非渐近 TV 界（[bresar-mijatovic-2024](source:bresar-mijatovic-2024)）。
- Elia Bensimon, Aryeh Kontorovich, Geoffrey Wolfer, *Mixing-Agnostic Estimation of Markov Chains*（2026）：预印本，不依赖混合时间的链估计（[bensimon-mixing-2026](source:bensimon-mixing-2026)）。

**覆盖检查。** 已覆盖：① 过滤与马尔可夫性；② 转移矩阵、CK 方程与平稳分布；③ 不可约、周期、可逆、混合时间（定义、推导 2–3、例 1、对照表）；④ 泊松、布朗与 SDE 直觉（定义、推导 5、例 3–4）；⑤ MCMC、序列与扩散模型边界。MCMC 算法见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，扩散见 [扩散模型与流匹配](topic:fnd.dl.diffusion)，矩阵浓度见 [高维概率与随机矩阵](topic:fnd.math.highdim)。
