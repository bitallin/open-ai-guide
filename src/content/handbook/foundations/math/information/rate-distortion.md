---
uid: fnd.math.information.rate-distortion
kind: unit
title: 率失真、数据处理与模型压缩
description: 定义率失真函数 R(D) 并推导高斯与二元信源的闭式解，在马尔可夫链条件下证明数据处理不等式，说明互信息上界、信息瓶颈、压缩与泛化的启发式联系及困惑度底数换算。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么研究率失真：压缩极限与信息瓶颈

单元 1 讨论的是无损编码：要求解码后完全还原原符号，最小平均码长是熵 $H(X)$。但现实中的压缩、表示学习与模型压缩几乎都是**有损**的：JPEG 不要求逐像素还原，图像描述模型只保留与任务相关的语义，量化模型权重时允许一定输出误差，语言模型评估也关心“每个 token 用多少比特、允许多大预测误差”。于是问题变成：

> 如果允许平均失真不超过 $D$，最少需要多少码率 $R$？

回答这个问题的工具是**率失真函数** $R(D)$。它把“压缩率”与“保真度”放在同一条凸曲线上：想要更小失真就要更高码率，想要更低码率就必须容忍更大失真。它也是“信息瓶颈”的来源：把 $X$ 压缩为表示 $\hat X$，同时尽量保留与下游目标 $Y$ 相关的信息。数据处理不等式（DPI）则说明信息经过任何处理都不会增加，因此 $I(X;\hat X)\le I(X;Y)$ 之类的不等式限定了压缩表示能保留多少关于原变量的信息。

这些结论经常被用来解释“压缩即泛化”“最小描述长度偏好简单模型”“降低互信息可以提升泛化”。这些说法有一定道理，但**必须分清定理、渐近结论与启发式类比**：率失真定理是渐近的、针对已知源分布与失真度量的编码结论；PAC-Bayes 界中的 KL 与“压缩”有形式联系，但在深度网络上常常很松；把 $R(D)$ 直接套到神经网络表示上需要额外假设，不能当成普适定律。

本单元结束后，你应能：

- 定义率失真函数 $R(D)$，解释率失真曲线的单调性、凸性、$D_{\max}$ 与无损端点，并写出高斯与二元信源的闭式 $R(D)$；
- 陈述率失真定理的渐近条件，并用互信息上界与单字母化完成逆向证明的思路；
- 在 Markov 链 $X\to Y\to Z$ 条件下证明 $I(X;Z)\le I(X;Y)$，并说明去掉 Markov 条件为何失效；
- 区分率失真、信息瓶颈、变分自编码器、量化/剪枝与 PAC-Bayes 界，说明“压缩—泛化”联系何时是启发式、何时有定理支持；
- 正确进行 perplexity、bits-per-token、nats-per-token 与 bits-per-byte 的换算，并解释跨 tokenizer 比较的限制。

先修：[熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) 的熵与交叉熵、[KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 的互信息与 KL、[常见概率分布](unit:fnd.math.probability.distributions) 中的二元与高斯分布。信息瓶颈与表示学习的更多内容见 [分布式表示与流形假设](unit:fnd.ml.representation.distributed-manifold) 与 [对比学习与 InfoNCE](unit:fnd.ml.representation.contrastive-infonce)；PAC-Bayes 的完整推导见 [PAC-Bayes](unit:fnd.ml.learning.pac-bayes)。

## 定义、符号与假设

设信源 $X$ 取值于信源字母表 $\mathcal X$，概率分布为 $p(x)$；重建（或表示）$\hat X$ 取值于 $\hat{\mathcal X}$。给定非负失真函数 $d:\mathcal X\times\hat{\mathcal X}\to[0,\infty)$，最常用的是：

- **汉明失真**（离散）：$d(x,\hat x)=\mathbf 1[x\ne\hat x]$；
- **平方误差失真**（连续）：$d(x,\hat x)=(x-\hat x)^2$。

任何随机映射（测试信道）$q(\hat x\mid x)$ 与信源 $p(x)$ 产生联合分布 $p(x)q(\hat x\mid x)$。在此联合分布下，平均失真与互信息分别为

$$
D(q)=\sum_{x,\hat x}p(x)q(\hat x\mid x)d(x,\hat x),
\qquad
I(q)=I(X;\hat X)=\sum_{x,\hat x}p(x)q(\hat x\mid x)\log_b\frac{q(\hat x\mid x)}{q(\hat x)},
$$

其中 $q(\hat x)=\sum_x p(x)q(\hat x\mid x)$。连续情形把求和换成积分。

**定义（率失真函数）。** 对数底数为 $b$（$b=2$ 时单位为比特/符号，$b=e$ 时为奈特/符号）时，

$$
R_b(D)=\inf_{q(\hat x\mid x):\ D(q)\le D} I_b(q)
=\inf_{q(\hat x\mid x):\ \mathbb{E}[d(X,\hat X)]\le D} I_b(X;\hat X).
$$

**约定与基本性质。**

1. **非增**：$D$ 越大，可行测试信道集合越大，故 $R(D)$ 单调不增。
2. **凸性**：$R(D)$ 关于 $D$ 是凸函数。直观上，若 $q_1$ 在失真 $D_1$ 达到 $R(D_1)$、$q_2$ 在 $D_2$ 达到 $R(D_2)$，则随机选择两个测试信道（时间共享）可实现 $(D_1+D_2)/2$ 的失真与平均码率，因此曲线在连接两点的弦下方，即凸。
3. **$D_{\max}$ 与零码率端点**：当 $D\ge D_{\max}=\min_{\hat x\in\hat{\mathcal X}}\mathbb{E}_p[d(X,\hat x)]$ 时，可以用与 $X$ 无关的常数重建，此时 $I(X;\hat X)=0$，故 $R(D)=0$。对二元信源与汉明失真，$D_{\max}=\min\{p,1-p\}$；对 $\mathcal N(0,\sigma^2)$ 与平方误差，$D_{\max}=\sigma^2$。
4. **无损端点**：对离散信源且失真满足 $d(x,\hat x)=0\iff x=\hat x$，$R(0)=H_b(X)$（零失真要求几乎处处还原，最优测试信道是恒等映射，联合互信息为 $H(X)$）。对连续信源，逐点零失真通常需要无穷码率（除非源离散）；$R(D)\to\infty$ 当 $D\to0$（对具有连续密度的源）。
5. **下界与上界**：任何测试信道都满足 $I(X;\hat X)\le H(X)$ 与 $I(X;\hat X)\le H(\hat X)$；后者在 $\hat{\mathcal X}$ 有限时给出 $I\le\log_b|\hat{\mathcal X}|$。若存在确定性映射 $\hat x=g(x)$ 满足 $\mathbb{E}[d(X,g(X))]\le D$，则 $R(D)\le H_b(g(X))$（因为确定映射下 $I(X;\hat X)=H(\hat X)$）。若 $q(\hat x\mid x)$ 是加噪信道，DPI 进一步给出 $I(X;\hat X)\le I(X;Y)$ 对任何上游处理 $Y$ 成立。

**信息瓶颈（定义）。** 给定联合分布 $p(x,y)$，信息瓶颈目标为

$$
\min_{q(\hat x\mid x)}\ \big\{I(X;\hat X)-\beta\, I(\hat X;Y)\big\},
$$

或等价地最大化 $I(\hat X;Y)-\beta I(X;\hat X)$，$\beta>0$ 控制压缩与相关性之间的权衡。它把率失真中的“失真 $d$”换成“与目标 $Y$ 的互信息”：压缩 $X$ 到瓶颈表示 $\hat X$，同时保留关于 $Y$ 的信息。它是率失真思想的推广，但并非 $R(D)$ 的直接特例（没有显式的单字母失真函数约束，目标是 $-I(\hat X;Y)$ 而不是 $\mathbb E[d]$）。

**假设说明。** 后面的率达到定理默认：$X_1,\dots,X_n$ 独立同分布（或平稳遍历信源），失真对每个符号可加 $d(x^n,\hat x^n)=\frac1n\sum_i d(x_i,\hat x_i)$，编码器/解码器允许使用随机性与块编码，$n\to\infty$。这些是渐近保证；有限块长、非平稳源、有记忆源或感知失真不在该简约定理内，需要额外处理。

| 对象 | 定义/公式 | 单位/条件 | 典型用途 |
| --- | --- | --- | --- |
| 测试信道 | $q(\hat x\mid x)$ | 可为确定或随机 | 连接信源与重建 |
| 平均失真 | $D=\mathbb{E}[d(X,\hat X)]$ | $\ge0$；汉明或平方误差 | 保真度约束 |
| 率失真函数 | $R(D)=\inf_{D(q)\le D}I(X;\hat X)$ | 比特/符号或奈特/符号 | 有损压缩极限 |
| 二元信源 | $R(D)=H_b(p)-H_b(D)$（$0\le D\le\min(p,1-p)$） | 汉明失真，比特 | 离散源基准 |
| 高斯信源 | $R(D)=\frac12\log_2(\sigma^2/D)$（$0<D\le\sigma^2$） | 平方误差，比特 | 连续源基准 |
| 信息瓶颈 | $\min I(X;\hat X)-\beta I(\hat X;Y)$ | $\beta>0$ | 表示学习、解释 |
| 困惑度 | $\mathrm{PP}=\exp(\hat H_{\mathrm{nat}})=2^{\hat H_{\mathrm{bits}}}$ | 每 token | 语言模型评估 |
| bits-per-token | $\log_2 \mathrm{PP}$ | 比特/token | 跨模型比较（同 tokenizer） |
| bits-per-byte | $(\text{bits/token})/(\text{bytes/token})$ | 比特/字节 | 跨 tokenizer 比较 |

## 推导：率失真下界、DPI 与率失真定理

### 1. 高斯信源的率失真函数

设 $X\sim\mathcal N(0,\sigma^2)$，失真 $d(x,\hat x)=(x-\hat x)^2$，要求 $\mathbb E[(X-\hat X)^2]\le D$。

**下界。** 对任意联合分布，$I(X;\hat X)=h(X)-h(X\mid\hat X)$。给定 $\hat X$，条件方差记为 $V(\hat X)=\operatorname{Var}(X\mid\hat X=\hat x)$。由最大熵性质（方差固定时高斯熵最大），

$$
h(X\mid\hat X)\le\frac12\ln\big(2\pi e\,\operatorname{Var}(X\mid\hat X)\big).
$$

又因条件均值 $\mathbb E[X\mid\hat X]$ 最小化均方误差，

$$
\operatorname{Var}(X\mid\hat X)=\mathbb E\big[(X-\mathbb E[X\mid\hat X])^2\mid\hat X\big]
\le\mathbb E\big[(X-\hat X)^2\mid\hat X\big].
$$

取期望并利用 $\ln$ 的凹性（Jensen），

$$
\mathbb E[\operatorname{Var}(X\mid\hat X)]
\le\mathbb E[(X-\hat X)^2]\le D
\Rightarrow
h(X\mid\hat X)\le\frac12\ln(2\pi e D).
$$

因此

$$
I(X;\hat X)
\ge\frac12\ln(2\pi e\sigma^2)-\frac12\ln(2\pi e D)
=\frac12\ln\frac{\sigma^2}{D}.
$$

换成比特即 $\frac12\log_2(\sigma^2/D)$，在 $0<D\le\sigma^2$ 成立。

**可达性。** 取高斯测试信道 $\hat X=aX+W$，其中 $a=1-D/\sigma^2$，$W\sim\mathcal N(0,\sigma_W^2)$ 与 $X$ 独立，$\sigma_W^2=D(1-D/\sigma^2)$。则

$$
\mathbb E[(X-\hat X)^2]=(1-a)^2\sigma^2+\sigma_W^2
=\frac{D^2}{\sigma^2}+D\left(1-\frac{D}{\sigma^2}\right)=D,
$$

且 $\operatorname{Var}(\hat X)=a^2\sigma^2+\sigma_W^2=\sigma^2-D$、$\operatorname{Cov}(X,\hat X)=a\sigma^2=\sigma^2-D$。因为联合高斯，条件方差为

$$
\operatorname{Var}(X\mid\hat X)=\sigma^2-\frac{(\sigma^2-D)^2}{\sigma^2-D}=D,
$$

于是

$$
I(X;\hat X)=\frac12\ln\frac{\sigma^2}{D}.
$$

所以高斯率失真函数为

$$
R(D)=\frac12\log_2\frac{\sigma^2}{D},\quad 0<D\le\sigma^2;\qquad R(D)=0,\quad D\ge\sigma^2.
$$

当 $D\ge\sigma^2$ 时取 $\hat X=0$ 常数，失真 $\sigma^2\le D$ 且互信息为 0，达到下界。注意这个闭式只对平方误差与高斯源成立；换失真或源分布，曲线不同。

### 2. 二元信源的率失真函数

设 $X\sim\mathrm{Bernoulli}(p)$，失真为汉明失真（错误概率）。标准结果为

$$
R(D)=H_2(p)-H_2(D),\quad 0\le D\le\min\{p,1-p\};\qquad R(D)=0,\quad D\ge\min\{p,1-p\},
$$

单位为比特/符号。检查端点：$D=0$ 时 $R(0)=H_2(p)$（无损）；$D=\min\{p,1-p\}$ 时 $R=0$（用常数猜测，错误率为少数类概率）。当 $p=1/2$ 时简化为 $R(D)=1-H_2(D)$（$0\le D\le1/2$）。此时可用翻转概率为 $D$ 的二元对称信道（BSC）作为测试信道：$X$ 经 BSC($D$) 得 $\hat X$，输出仍均匀，$H_2(\hat X)=1$，$H_2(\hat X\mid X)=H_2(D)$，故 $I=1-H_2(D)$，且错误率正好为 $D$。对一般 $p$，最优测试信道不是对称的，但上述公式仍是标准结论；可通过最小化 $I(X;\hat X)$ 在错误率约束下得到，且它满足凸性与端点条件。

### 3. 数据处理不等式与 Markov 条件

**定理（互信息 DPI）。** 若 $X\to Y\to Z$ 构成 Markov 链，即

$$
p(x,y,z)=p(x)p(y\mid x)p(z\mid y),
$$

则

$$
I(X;Z)\le I(X;Y).
$$

**证明。** Markov 性给出 $X\perp Z\mid Y$，即 $I(X;Z\mid Y)=0$。由互信息的链式法则，

$$
I(X;Y,Z)=I(X;Y)+I(X;Z\mid Y)=I(X;Y),
$$

同时按另一种顺序展开，

$$
I(X;Y,Z)=I(X;Z)+I(X;Y\mid Z).
$$

两式相减得

$$
I(X;Z)=I(X;Y)-I(X;Y\mid Z)\le I(X;Y),
$$

最后一步用了条件互信息非负。等号成立当且仅当 $I(X;Y\mid Z)=0$，即 $X\perp Y\mid Z$：$Z$ 保留了 $Y$ 中关于 $X$ 的全部信息，是 $Y$ 关于 $X$ 的充分统计量。若 $Z=g(Y)$ 是确定性函数，则 $X\to Y\to g(Y)$ 仍为 Markov 链，所以 $I(X;g(Y))\le I(X;Y)$；若 $Z$ 是 $Y$ 经过随机通道，同样成立。

**为什么要强调 Markov 条件。** 若允许 $Z$ 直接读取 $X$ 的额外信息，上述链式法则中的 $I(X;Z\mid Y)$ 不再为 0，且链的顺序不再是 $X\to Y\to Z$，结论可以完全失效。反例：取 $Y$ 独立于 $X$，取 $Z=X$。此时 $I(X;Y)=0$，但 $I(X;Z)=H(X)>0$。在率失真中，如果编码器把原信号 $X$ 的旁路信息直接送给解码器，自然能突破 $I(X;\hat X)\le I(X;Y)$；这不是 DPI 的反例，而是不满足 Markov 结构。

**DPI 的 KL/f-散度版本。** 对 Markov 核 $W(z\mid y)$，令 $P_Z=P W$、$Q_Z=Q W$，则 $D_{\mathrm{KL}}(P_Z\|Q_Z)\le D_{\mathrm{KL}}(P\|Q)$，对 $f$-散度也有相同方向。证明与单元 2 相同：共享通道在联合 KL 中抵消，按 $Z$ 展开得到非负条件 KL。它是“信息加工不会增加可区分性”的一般表述，也是互信息 DPI 的来源（取 $P=p_{XY}$、$Q=p_Xp_Y$ 并令 $Z$ 由 $Y$ 经通道产生）。

### 4. 率失真定理的逆向证明思路

**定理（Shannon 率失真定理，渐近形式）。** 设信源 $X_1,X_2,\dots$ 独立同分布，失真为单字母可加、有界（或满足使期望有限的正则条件），$R_b(D)$ 为上述率失真函数。则：

- **可达性**：对任意 $\varepsilon>0$，当块长 $n$ 足够大时存在码率不超过 $R_b(D)+\varepsilon$、平均失真不超过 $D+\varepsilon$ 的块编码；
- **逆定理**：任何码率为 $R$、平均失真不超过 $D$ 的块编码，在 $n\to\infty$ 的极限下必须满足 $R\ge R_b(D)$。

**逆定理证明要点（互信息上界 + 单字母化）。** 设编码器为 $M=f_n(X^n)$，$M$ 取至多 $2^{nR_b}$ 个值，解码器输出 $\hat X^n=g_n(M)$。则

$$
I(X^n;\hat X^n)\le I(X^n;M)\le H(M)\le nR_b.
$$

另一方面，对 i.i.d. 源，

$$
\begin{aligned}
I(X^n;\hat X^n)
&=H(X^n)-H(X^n\mid \hat X^n)\\
&=\sum_{i=1}^n H(X_i)-\sum_{i=1}^n H(X_i\mid X_{1:i-1},\hat X^n)\\
&\ge\sum_{i=1}^n H(X_i)-\sum_{i=1}^n H(X_i\mid \hat X_i)
=\sum_{i=1}^n I(X_i;\hat X_i),
\end{aligned}
$$

其中不等式来自“条件更多，熵更小”：$H(X_i\mid X_{1:i-1},\hat X^n)\le H(X_i\mid \hat X_i)$。令 $D_i=\mathbb E[d(X_i,\hat X_i)]$。由 $R(D)$ 的定义，每个 $i$ 对应的测试信道满足 $I(X_i;\hat X_i)\ge R(D_i)$。因为平均失真 $\frac1n\sum_i D_i\le D$，且 $R$ 非增、凸，所以

$$
nR_b\ge\sum_{i=1}^n R(D_i)\ge n R\!\left(\frac1n\sum_i D_i\right)\ge nR(D),
$$

从而 $R_b\ge R(D)$。这里用到了 i.i.d. 使每个 $X_i$ 边缘相同，以及块失真为单字母失真的平均。对平稳遍历源需要更细的单字母化；对非平稳或有记忆源，不能直接套用该证明。

可达性用随机码本与联合典型性证明：从测试信道 $q(\hat x\mid x)$ 采样大量重建码字，用联合典型集覆盖源序列，所需码字数约为 $2^{nI(X;\hat X)}$，从而用率 $R(D)+\varepsilon$ 达到失真 $D+\varepsilon$。完整证明见 MacKay 教材；本单元只要求理解“测试信道—互信息—随机覆盖”的机制及渐近条件。

## 算法流程：Blahut–Arimoto 计算离散率失真曲线

对有限离散信源与失真矩阵 $d(x,\hat x)$，可以通过 Blahut–Arimoto 型迭代，在给定斜率参数 $s>0$ 下求 $I(X;\hat X)+sD$ 的极小点，扫过 $s$ 得到 $R(D)$ 曲线上的点。

```text
输入: 信源 p_x (n 维), 失真矩阵 d[x][xhat] (n×m), 斜率 s > 0
输出: 一个 (D, I) 点
1. 初始化 q_xhat (m 维) 为正概率分布（如均匀）
2. repeat:
3.     for each x, xhat:
4.         q_cond[x][xhat] ← q_xhat[xhat] * exp(-s * d[x][xhat])
5.         归一化 q_cond[x][:] 使其对 xhat 求和为 1
6.     for each xhat:
7.         q_xhat[xhat] ← Σ_x p_x[x] * q_cond[x][xhat]
8. until q_cond 与 q_xhat 收敛（变化量 < tol）
9. D ← Σ_{x,xhat} p_x[x] q_cond[x][xhat] d[x][xhat]
10. I ← Σ_{x,xhat} p_x[x] q_cond[x][xhat] ln(q_cond[x][xhat] / q_xhat[xhat])
11. return (D, I)
```

每次迭代计算 $n\times m$ 的测试信道并更新 $m$ 维边缘，时间 $O(nm)$、空间 $O(nm)$；收敛速度通常为线性或超线性（取决于失真与初始化），实际需要设最大迭代次数与容忍度。对 $s$ 从小到大扫描：$s$ 越大，越重视失真，得到更小的 $D$ 与更大的 $I$；若需要给定 $D$ 对应的 $R(D)$，可在 $s$ 上二分或对得到的 $(D,I)$ 点取凸包插值。$s\to0^+$ 时 $I\to0$、$D\to D_{\max}$；$s\to\infty$ 时趋于无损端点（离散源）。连续信源需先离散化或采用参数化测试信道；高维失真矩阵会迅速变得不可行，常用近似量化或神经网络参数化。

若只计算评估指标而非最优曲线，换算非常简单：给定训练/验证集总负对数似然 $\mathcal L_{\mathrm{nat}}$ 与 token 总数 $N$，

$$
\hat H_{\mathrm{nat}}=\frac{\mathcal L_{\mathrm{nat}}}{N},\quad
\hat H_{\mathrm{bits}}=\frac{\hat H_{\mathrm{nat}}}{\ln2},\quad
\mathrm{PP}=e^{\hat H_{\mathrm{nat}}}=2^{\hat H_{\mathrm{bits}}},
$$

复杂度 $O(1)$（在有现成统计量时），注意使用与 logits 相同的对数底数并核对 tokenizer 的 token 计数。

## 手算示例：高斯、二元、DPI 与困惑度

### 例 1：高斯率失真曲线

设 $X\sim\mathcal N(0,4)$，平方误差失真。

- $D=1$：$R=\frac12\log_2(4/1)=\frac12\times2=1$ 比特/样本；
- $D=0.25$：$R=\frac12\log_2(4/0.25)=\frac12\log_2 16=2$ 比特/样本；
- $D=0.5$：$R=\frac12\log_2 8=1.5$ 比特/样本；
- $D=4$：$R=0$；取 $\hat X=0$ 常数即可，失真为 $\sigma^2=4$。

可以看到，失真从 $1$ 降到 $0.25$（缩小 4 倍）需要码率从 $1$ 比特升到 $2$ 比特（增加 1 比特）；曲线在 $D\to0$ 时斜率趋于 $-\infty$，说明逐点高保真压缩的边际成本越来越高。若用自然对数，上述 $D=1$ 的值为 $\frac12\ln4=\ln2\approx0.6931$ 奈特，换算回比特仍是 $1$。

### 例 2：二元信源的率失真

设 $X\sim\mathrm{Bernoulli}(0.5)$，汉明失真。则 $R(D)=1-H_2(D)$，$0\le D\le0.5$。取 $D=0.1$：

$$
H_2(0.1)\approx0.4690,\qquad
R(0.1)=1-0.4690=0.5310\ \text{比特/符号}.
$$

测试信道就是翻转概率 $0.1$ 的 BSC：输出均匀，$I(X;\hat X)=1-H_2(0.1)=0.5310$，失真为 $0.1$。若 $D=0.25$，则 $R=1-H_2(0.25)=1-0.8113=0.1887$ 比特/符号；若 $D=0.5$，$R=0$。

再取 $X\sim\mathrm{Bernoulli}(0.3)$、$D=0.1$（$0.1\le\min(0.3,0.7)=0.3$）：

$$
H_2(0.3)\approx0.8813,\quad H_2(0.1)\approx0.4690,\quad
R(0.1)=0.8813-0.4690=0.4123\ \text{比特/符号}.
$$

当 $D=0.3$ 时 $R=H_2(0.3)-H_2(0.3)=0$，此时最优策略是忽略观测、总猜 0，错误率恰为 $0.3$。注意 $D>0.3$ 后公式不再给出负码率，而是 $R(D)=0$（已无改进空间）。

### 例 3：DPI 链与信息损失

设 $X\sim\mathrm{Bernoulli}(0.5)$，$Y$ 是 $X$ 经过翻转概率 $0.1$ 的 BSC 输出，$Z$ 是 $Y$ 再经过翻转概率 $0.2$ 的 BSC 输出。由单元 2 的计算：

$$
I(X;Y)=1-H_2(0.1)\approx0.5310\ \text{比特}.
$$

等价翻转概率为 $0.1(1-0.2)+0.9\times0.2=0.26$，故

$$
I(X;Z)=1-H_2(0.26)\approx1-0.8267=0.1733\ \text{比特}\le0.5310\ \text{比特}.
$$

这里 $X\to Y\to Z$ 成立，DPI 给出信息不增；若 $Z$ 的定义同时直接依赖 $X$，例如 $Z=X$，则 $I(X;Z)=H_2(X)=1$ 比特，超过 $I(X;Y)$，说明 Markov 条件不可省。

### 例 4：困惑度、bits-per-token 与 bits-per-byte

设一个语言模型评估得到 $\hat H_{\mathrm{nat}}=3.4657$ 奈特/token。则

$$
\hat H_{\mathrm{bits}}=\frac{3.4657}{\ln2}\approx5.0000,\qquad
\mathrm{PP}=e^{3.4657}\approx32.0=2^5.
$$

反过来，若模型报告 $\mathrm{PP}=50$，则

$$
\hat H_{\mathrm{bits}}=\log_2 50\approx5.6439,\qquad
\hat H_{\mathrm{nat}}=\ln 50\approx3.9120.
$$

若测试集共有 $N=10000$ 个 token，$\hat H_{\mathrm{bits}}=5$ 对应总负对数似然 $\mathcal L_{\mathrm{nat}}=N\hat H_{\mathrm{nat}}=10000\times3.4657=34657.4$ 奈特；若错误地把 $5$ 当成奈特再乘以 $N$ 会得到 $50000$ 奈特，相差因子 $1/\ln2\approx1.4427$。再假设某分词器在该测试文本上平均每个 token 覆盖 $3$ 字节（这里仅作换算示例，实际值随语料与分词器而变），则

$$
\text{bits-per-byte}=\frac{5\ \text{bits/token}}{3\ \text{bytes/token}}\approx1.667\ \text{bits/byte}.
$$

用更大的词表把同一段文本切成更少 token，每 token 的 bits-per-token 会上升，但 bits-per-byte 可能更稳定；因此比较不同 tokenizer 时必须报告 bits-per-byte 或明确使用相同 tokenizer。一个 $|\mathcal V|=32768$ 的均匀模型给出 $\log_2 32768=15$ bits/token、PP$=32768$；训练到 PP$=32$ 相当于把每 token 平均编码长度从 $15$ 比特降到 $5$ 比特，节省 $10$ 比特/token。

## 变体、比较与权衡

### 率失真、信息瓶颈与压缩/泛化方法的对比

| 方法/框架 | 优化目标 | 压缩对象 | 假设/性质 | 与“泛化”的关系 |
| --- | --- | --- | --- | --- |
| 率失真 $R(D)$ | $\min I(X;\hat X)\text{ s.t. }\mathbb E[d]\le D$ | 源 $X$ 到重建 $\hat X$ | 渐近块编码、已知源分布与失真；$R(D)$ 单调凸 | 本身是编码定理，不直接给出学习泛化界 |
| 信息瓶颈 | $\min I(X;\hat X)-\beta I(\hat X;Y)$ | $X$ 到表示 $\hat X$，保留 $Y$ | $\beta$ 控制权衡；可用神经网络变分近似；无显式失真函数 | 启发式表述表示学习的“相关性—压缩”权衡，不是一般泛化定理 |
| 变分自编码器 | 最大化 $\mathbb E_q[\ln p(x\mid z)]-D_{\mathrm{KL}}(q(z\mid x)\Vert p(z))$ | 数据到隐变量 $z$ 的 KL 瓶颈 | 生成模型 + 变分近似；重构项替代失真 | $\beta$-VAE 的 KL 项与率失真类比，但目标不同，不能直接套 $R(D)$ |
| 量化/剪枝 | 最小化参数量或量化误差与任务损失的组合 | 模型权重/激活 | 显式比特预算或稀疏约束；离散优化/近似 | 是工程压缩，不保证信息论最优，也不自动提升泛化 |
| PAC-Bayes | $\mathbb E_Q[\hat R]+\sqrt{(\mathrm{KL}(Q\Vert P)+\ln(2n/\delta))/(2n)}$ 型界 | 后验 $Q$ 相对先验 $P$ 的复杂度 | i.i.d. 数据、有界损失/先验等条件；高概率界 | 有真正定理的“压缩—泛化”联系，但界常偏松，需选先验 |

为什么选择 A 而不是 B：

- **问“在给定失真下最小码率是多少”**：用率失真 $R(D)$，它是编码极限的精确刻画（渐近）。
- **问“表示该保留什么信息”**：用信息瓶颈；它允许任务目标 $Y$ 自定义，但需要选择 $\beta$ 与优化变分界，理论保证弱于率失真定理。
- **问“生成模型如何重建并压缩”**：用 VAE/ELBO；重构质量与 KL 的权衡与率失真共享直觉，但 ELBO 是变分下界，不保证得到最优 $R(D)$。
- **问“模型如何泛化”**：PAC-Bayes 提供带条件的定理；把训练目标解释为“压缩”只是启发式，不能仅凭低互信息或小 KL 断言泛化好。

### 单位与评估换算对比

| 指标 | 定义 | 换算关系 | 何时可比 |
| --- | --- | --- | --- |
| perplexity | $\mathrm{PP}=b^{\hat H_b}$ | $\mathrm{PP}=e^{\hat H_{\mathrm{nat}}}=2^{\hat H_{\mathrm{bits}}}$ | 相同 tokenizer、相同对数底数 |
| bits-per-token | $\hat H_{\mathrm{bits}}=\log_2\mathrm{PP}$ | $=\hat H_{\mathrm{nat}}/\ln2$ | 相同 tokenizer |
| nats-per-token | $\hat H_{\mathrm{nat}}=\ln\mathrm{PP}$ | $=\hat H_{\mathrm{bits}}\ln2$ | 相同 tokenizer |
| bits-per-byte | bits-per-token ÷ bytes-per-token | 需统计 token 字节覆盖 | 不同 tokenizer 间更公平 |
| 失真/码率 | $R(D)$ 比特/符号或奈特/符号 | 底数换算乘/除 $\ln2$ | 同一信源、失真度量、块长设定 |

## 成立条件、误区与反例

1. **“DPI 对任何 $X,Y,Z$ 都成立。”** 错误。互信息 DPI 需要 $X\to Y\to Z$（$Z$ 只通过 $Y$ 与 $X$ 发生关系，或 $Z=g(Y)$）。若 $Z$ 直接读取 $X$，例如 $Y$ 独立于 $X$ 而 $Z=X$，则 $I(X;Z)=H(X)>0=I(X;Y)$。在编码系统中，若解码器能直接拿到原始信号或旁路信息，$I(X;\hat X)\le I(X;Y)$ 不一定适用。
2. **“率失真定理说明任何长度 $n$ 的编码都能达到 $R(D)$。”** 错误。Shannon 率失真定理是渐近结果：需要块长 $n\to\infty$，码率 $R(D)+\varepsilon$、失真 $D+\varepsilon$。有限块长有额外开销（finite-blocklength overhead），且编解码复杂度可能很高；实际压缩器（JPEG、量化、神经网络压缩）常依赖结构假设，不是最优率失真码。
3. **“$R(D)$ 可以对所有失真与源直接套用高斯公式。”** 错误。高斯闭式依赖平方误差失真与高斯源；二元闭式依赖汉明失真；换成感知失真、$\ell_1$ 失真、非高斯重尾源或记忆源，曲线会改变。把高斯 $R(D)$ 用在图像感知质量或分类任务上，需要先定义对应失真函数，不能假定 MSE 是最优代理。
4. **“互信息越小压缩得越好，所以泛化一定越好。”** 这是混淆了不同目标。率失真中的 $I(X;\hat X)$ 小是在允许失真下的压缩；泛化关心的是模型输出与数据之间的过拟合信息或 PAC-Bayes 复杂度。降低表示对 $X$ 的互信息可能丢掉任务相关信息，导致欠拟合；PAC-Bayes 界中的 KL 小也不保证界紧。压缩与泛化之间存在有条件的理论联系，但把“低互信息 = 高泛化”当成普遍定律没有依据。
5. **“困惑度直接除以 token 数就能跨 tokenizer 比较。”** 错误。不同 tokenizer 把同一文本切成不同数量的 token，per-token 损失不可直接比较；应使用 bits-per-byte、字符级/字节级指标，或在同一 tokenizer 下比较。并且困惑度只反映平均交叉熵，不反映校准、下游能力或语义正确性；[分词与压缩研究](source:tokenization-compression-2024) 也指出压缩率与下游表现不能简单等同。
6. **“困惑度 $=2^H$ 对所有对数底数都成立。”** 错误。$\mathrm{PP}=2^{H_{\mathrm{bits}}}=e^{H_{\mathrm{nat}}}$；若把以奈特计的平均损失直接代入 $2^H$，会得到错误值。例如 $H=3$ 奈特对应 $\mathrm{PP}=e^3\approx20.09$，而 $2^3=8$ 是错的；$H=3$ 比特才对应 $\mathrm{PP}=8$。
7. **“$R(D)$ 在 $D$ 超过 $D_{\max}$ 后继续按公式下降为负码率。”** 错误。$R(D)$ 非负，$D\ge D_{\max}$ 时 $R(D)=0$。公式只在 $0<D\le D_{\max}$ 的有效区间成立；把高斯公式外推到 $D>\sigma^2$ 会得到负值，说明已超出适用域。
8. **“信息瓶颈等价于率失真，因此可以直接用 $R(D)$ 的结论。”** 不准确。信息瓶颈用 $-I(\hat X;Y)$ 代替显式失真约束，目标是拉格朗日形式，$\beta$ 与 $D$ 的对应依赖 $p(x,y)$ 与优化设定；它可以看成率失真思想在“相关性”目标上的推广，但不是 $R(D)$ 的特例，也没有与 $R(D)$ 相同的编码定理保证。

## 前沿与开放问题

- **PAC-Bayes、KL 与压缩界**：Alquier 的综述系统介绍了 PAC-Bayes 界、先验选择、数据依赖先验、紧致化与压缩视角（[Alquier, 2024](source:alquier-2024-pacbayes)，*Foundations and Trends in Machine Learning* 综述）。KL 作为“后验相对先验的复杂度”，与最小描述长度/率失真共享“用码长换泛化”的直觉；但界在深度网络上常常偏松，先验如何选、如何避免空洞界仍是开放问题。
- **LLM 裁判的紧致泛化证书**：Lamb、Torr 与 Rudner 针对大模型裁判给出更紧的 PAC-Bayes 界与压缩改进（[Lamb et al., 2026](source:lamb-2026-pacbayes-llm-judges)，arXiv 预印本）。这项工作把率失真/压缩式复杂度界带到 LLM 评估，但结果依赖具体设置，跨模型、跨任务、跨分布偏移的稳健性仍待复现与同行评审检验；如何让界既紧又可用是核心争议。
- **分词、压缩率与评估**：Schmidt 等人比较不同分词器的压缩率与下游任务表现，指出分词“不只是压缩”，更高压缩率并不自动意味着更好性能（[Schmidt et al., 2024](source:tokenization-compression-2024)，arXiv 预印本）。开放问题包括：bits-per-byte 等跨 tokenizer 指标的标准化、分词对模型容量与数据效率的因果影响、压缩率能否预测下游能力。
- **率失真理论向生成模型/感知压缩扩展**：经典 $R(D)$ 假设显式单字母失真，而图像/文本/多模态生成更关心感知与语义失真；如何定义任务对齐的失真、把率失真用于扩散/自回归生成器的表示与压缩分析、以及有限块长与计算约束下的率—失真—复杂度三角，仍是活跃方向。

## 自测与面试追问

1. **计算题**：$X\sim\mathcal N(0,9)$，平方误差失真。求 $D=1$、$D=2.25$ 时的 $R(D)$，以及 $D\ge$ 多少时 $R(D)=0$。  
   *答案要点*：$D=1$：$\frac12\log_2(9/1)=\frac12\log_2 9\approx1.585$ 比特/样本；$D=2.25$：$\frac12\log_2(9/2.25)=\frac12\log_2 4=1$ 比特/样本；$D\ge9$ 时取常数 $\hat X=0$，$R(D)=0$。

2. **计算题**：二元信源 $\mathrm{Bernoulli}(0.5)$、汉明失真，$D=0.25$ 与 $D=0.4$ 时 $R(D)$ 各是多少？若换成 $\mathrm{Bernoulli}(0.1)$ 呢？  
   *答案要点*：$p=0.5$：$R(0.25)=1-H_2(0.25)\approx1-0.8113=0.1887$ 比特；$R(0.4)=1-H_2(0.4)\approx1-0.9710=0.0290$ 比特。$p=0.1$：$D_{\max}=\min(0.1,0.9)=0.1$，故 $D=0.25,0.4$ 都超过 $D_{\max}$，$R(D)=0$。

3. **证明题**：写出 Markov 链 $X\to Y\to Z$ 的定义，证明 $I(X;Z)\le I(X;Y)$，并给出不满足 Markov 条件时 DPI 失效的反例。  
   *要点*：$p(x,y,z)=p(x)p(y|x)p(z|y)$；由 $I(X;Y,Z)=I(X;Y)+I(X;Z|Y)=I(X;Y)$（因 $X\perp Z|Y$）和 $=I(X;Z)+I(X;Y|Z)\ge I(X;Z)$。反例：$Y\perp X$，$Z=X$，则 $I(X;Z)=H(X)>0=I(X;Y)$。

4. **换算题**：某评估报告平均损失 $2.5$ nats/token，求 bits-per-token 与 perplexity；若另一个模型报告 perplexity $64$，求其 bits-per-token。若同一文本平均每 token 覆盖 $4$ 字节，bits-per-token $=3$ 对应多少 bits-per-byte？  
   *要点*：$2.5$ nats $=2.5/\ln2\approx3.6067$ bits/token，$\mathrm{PP}=e^{2.5}\approx12.182$；$\mathrm{PP}=64$ 对应 $\log_2 64=6$ bits/token（$\ln64\approx4.1589$ nats）；$3$ bits/token ÷ $4$ bytes/token $=0.75$ bits/byte。

5. **概念题**：为什么说“压缩能解释泛化”只是启发式，而不是普适定理？请指出至少两个条件。  
   *要点*：率失真定理是渐近编码结论，针对已知源与失真，不直接涉及有限样本学习；PAC-Bayes/互信息界虽把 KL/互信息与泛化联系起来，但需要 i.i.d.、有界损失、先验/后验选择等条件，且界可能很松；过度压缩会丢失任务信息，低互信息不保证低风险。

6. **面试追问**：如果一个 LLM 的 perplexity 比另一个低，能否直接说它更好？需要补充什么？  
   *要点*：不能直接说。先确认 tokenizer 是否相同、对数底数是否一致、测试集/预处理是否一致；跨 tokenizer 应比较 bits-per-byte 等；perplexity 只衡量平均预测分布，不衡量校准、事实性、指令遵循或下游任务能力。需在统一评估协议下报告多指标，并区分数值差异是否显著。

## 参考资料与覆盖检查

- David J. C. MacKay, *Information Theory, Inference, and Learning Algorithms*（2003）：率失真函数、Blahut–Arimoto、率失真定理与信源编码（[mackay-itila](source:mackay-itila)）。
- Solomon Kullback & Richard A. Leibler, *On Information and Sufficiency*（1951）：相对熵与充分统计量（[kullback-leibler-1951](source:kullback-leibler-1951)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（2016）：信息瓶颈、生成模型与表示学习中的信息论视角（[goodfellow-dl](source:goodfellow-dl)）。
- Pierre Alquier, *User-friendly introduction to PAC-Bayes bounds*（2024）：KL 复杂度、压缩与泛化界（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。
- Tom A. Lamb, Philip H. S. Torr & Tim G. J. Rudner, *Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges*（2026，arXiv 预印本）：LLM 评估中的紧致 PAC-Bayes 界（[lamb-2026-pacbayes-llm-judges](source:lamb-2026-pacbayes-llm-judges)）。
- Schmidt et al., *Tokenization Is More Than Compression*（2024，arXiv 预印本）：分词、压缩率与评估（[tokenization-compression-2024](source:tokenization-compression-2024)）。

**覆盖检查。** 本单元覆盖：① 率失真函数 $R(D)$ 与曲线含义——见定义、高斯/二元推导与例 1、2；② DPI $I(X;Z)\le I(X;Y)$ 及 Markov 链条件——见“推导 3”、例 3 与误区 1；③ 互信息上界、压缩视角与泛化界的启发式联系——见定义中的上界、比较表、误区 4 与前沿；④ 困惑度/bits-per-token 底数换算——见定义表、例 4 与误区 5、6。与相邻单元的边界：熵、编码与困惑度基础归 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)；KL/JS 与互信息的完整定义和更多散度对比归 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)；最大熵/softmax 归 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax)；Fisher 几何与自然梯度归 [信息几何、Fisher 信息与自然梯度](unit:fnd.math.information.geometry)；PAC-Bayes 的完整推导与评估实践见 [PAC-Bayes](unit:fnd.ml.learning.pac-bayes) 与 [校准与综合指标](unit:fnd.ml.statistics.metrics-calibration)。
