---
uid: fnd.ml.learning.rademacher-stability
kind: unit
title: Rademacher 复杂度与算法稳定性
description: 用独立 Rademacher 符号刻画经验过程复杂度并推导数据依赖泛化界，同时从单样本扰动定义算法稳定性，说明有界损失、Lipschitz 与随机化条件的必要性。
order: 3
reviewed: "2026-12-23"
status: published
---

## 为什么需要数据依赖复杂度与算法稳定性

VC 维与增长函数给的是**分布无关的最坏情形界**：它只看假设类能打散多少点，不看数据落在哪里，也不看损失是 0-1 还是间隔损失。这个界在小容量类上清晰，但在深度网络上往往空洞：一个宽度为 $W$、深度为 $L$ 的 ReLU 网络可以有远大于样本量的 VC 上界，而实际训练却常常泛化。更精细的办法有两条：

第一条是 **Rademacher 复杂度**。它不问“假设类最多能实现多少种标签”，而问“在这个具体样本 $S$ 上，假设类与独立的随机符号 $\sigma_i\in\{-1,+1\}$ 的最大相关有多大”。随机符号可以理解为“把标签随机打乱后的噪声方向”；如果假设类对任意随机符号都能高度相关，它就有能力拟合噪声，泛化界需要更大的复杂度项。经验 Rademacher 复杂度依赖数据，因此能反映任务的实际几何与间隔；它也是经验过程理论与核方法/间隔理论的核心工具。

第二条是 **算法稳定性**。它换一个视角：不问假设类整体有多大，而问“把训练集里的一个样本换掉，算法输出的假设及其损失会改变多少”。如果一个算法（例如强正则化的 ERM 或衰减步长的 SGD）对单样本扰动不敏感，那么训练风险与真实风险之间的差距就被这种稳定性控制。稳定性可以解释正则化为什么有效，也能给出分布无关与算法特定的界；但它需要损失有界或可截断、需要稳定性在期望/高概率意义下成立，对随机化算法还要额外处理内部随机性。

学完本单元，你应能：

- 写出经验/期望 Rademacher 复杂度，解释它作为经验过程复杂度的含义，并推导对称化引理与高概率泛化界；
- 用 Massart 引理、Sauer 引理与 Lipschitz 压缩比较 Rademacher 复杂度与 VC 维/增长函数，说明尺度差异；
- 写出均匀稳定性的定义，推导有界损失下的稳定性界，并说明它与假设类界的区别；
- 指出稳定性界对损失有界、强凸/正则化、随机化算法的要求，以及数据依赖界在深度网络上的松散来源；
- 判断给定场景应使用假设类界、Rademacher 界还是稳定性界，并能举出界失效的反例。

先修是 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac) 的 VC 界与增长函数、[大数定律、中心极限定理与集中不等式](unit:fnd.math.probability.concentration) 的 Hoeffding/McDiarmid，以及 [优化理论](topic:fnd.ml.optimization) 中强凸与正则化的基本概念。本单元不证明随机梯度算法的收敛率，也不展开 PAC-Bayes（见第五单元）。

## 定义、符号与先验直觉

### 先修检查与直觉

先看一个刻画复杂度的具体场景。给定样本 $S=(z_1,\dots,z_n)$ 和函数类 $\mathcal F$，把每个函数 $f$ 在样本上的取值写成向量 $(f(z_1),\dots,f(z_n))$。现在抛 $n$ 枚公平硬币得到 $\sigma_i\in\{-1,+1\}$，计算

$$
\sup_{f\in\mathcal F}\frac1n\sum_{i=1}^n\sigma_i f(z_i).
$$

如果 $\mathcal F$ 只有少数几个函数，无论 $\sigma$ 怎么取，这个最大相关都不大；如果 $\mathcal F$ 能实现所有 $2^n$ 种标签（打散），那么对任意 $\sigma$ 都能找到一个 $f$ 使每项同号，最大值可达 $1/2$（当 $f\in\{0,1\}$ 时）甚至更高（当 $f$ 取值范围更大时）。所以这个量的期望度量的是**函数类与随机噪声方向的相关能力**，也就是经验过程 $\sup_f|\frac1n\sum_i(f(z_i)-\mathbb E f)|$ 的复杂度。它不是简单问“能不能拟合随机标签”，而是用随机符号作为测试探针，给出可分析的复杂度上界；与 VC 维的关系是：VC 维大通常使复杂度大，但 Rademacher 复杂度可以依赖样本、取值尺度与 Lipschitz 常数，因而更细。

稳定性的直觉是“换一个样本，模型会变多少”。设训练集 $S$ 与 $S'$ 只差一个样本。若算法是正则化很强的线性模型，一个样本的影响被 $1/(n+\lambda)$ 稀释；若是无正则的插值模型，一个样本可能让整个预测面翻转。若对任意测试点 $z$，两个模型的损失差都不超过 $\beta$，那么用留一法/McDiarmid 可以把训练风险与真实风险联系起来。这个直觉的边界很明确：损失有界才能让“损失差”有统一尺度；如果损失无界（例如重尾数据上的平方损失），换一个极端标签可能让损失差任意大，$\beta$ 就可能是无穷。

### 基本设定与符号

默认数据 $Z=(X,Y)\sim\mathcal D$ 在 $\mathcal Z=\mathcal X\times\mathcal Y$ 上独立同分布，$S=(z_1,\dots,z_n)\sim\mathcal D^n$。给定损失 $\ell:\mathcal Y\times\mathcal Y\to[0,1]$（或刻意缩放到 $[0,M]$ 后归一化）；对假设 $h\in\mathcal H$，损失函数 $f_h(z)=\ell(h(x),y)$，当强调损失类时记

$$
\mathcal L\circ\mathcal H=\{z\mapsto\ell(h(x),y):h\in\mathcal H\}.
$$

**定义（Rademacher 变量）。** $\sigma_1,\dots,\sigma_n$ 独立同分布，取值为 $\pm1$ 且 $\Pr(\sigma_i=+1)=\Pr(\sigma_i=-1)=1/2$，与样本 $S$ 独立。

**定义（经验与期望 Rademacher 复杂度）。** 对函数类 $\mathcal F\subseteq[0,1]^{\mathcal Z}$（或更一般的有界实值类），在样本 $S=(z_1,\dots,z_n)$ 上的经验 Rademacher 复杂度为

$$
\hat{\mathfrak R}_S(\mathcal F)
=\mathbb E_\sigma\left[\sup_{f\in\mathcal F}\frac1n\sum_{i=1}^n\sigma_i f(z_i)\right],
$$

期望（总体）Rademacher 复杂度为

$$
\mathfrak R_n(\mathcal F)=\mathbb E_{S\sim\mathcal D^n}\bigl[\hat{\mathfrak R}_S(\mathcal F)\bigr].
$$

若取 $\mathcal F=\mathcal L\circ\mathcal H$，则称损失类的 Rademacher 复杂度；它控制 $\sup_{h\in\mathcal H}|R(h)-\hat R_S(h)|$ 的预期大小。若 $\mathcal F$ 是有界实值类但取值范围不在 $[0,1]$，只需把尺度常数带入（例如 $[0,M]$ 或 $[-1,1]$），下面统一用 $[0,1]$ 并注明尺度。

**定义（均匀稳定性）。** 对学习算法 $A$（可作用于不同样本量的训练集），若存在 $\beta\ge0$，使得对任意 $n$、任意两个只相差一个样本且大小相同的训练集 $S,S'\in\mathcal Z^n$（替换），以及任意 $S\in\mathcal Z^n$ 与其删除一个样本后的 $S^{(-i)}\in\mathcal Z^{n-1}$，对任意测试样本 $z\in\mathcal Z$，都有

$$
\bigl|\ell(A(S),z)-\ell(A(S'),z)\bigr|\le\beta,\qquad
\bigl|\ell(A(S),z)-\ell(A(S^{(-i)}),z)\bigr|\le\beta,
$$

则称 $A$ 是 $\beta$-均匀稳定的（uniformly stable）。注意替换可以是任意标签替换，且对所有 $i$ 与所有 $z$ 同时成立；这是一个比“平均敏感度”更强的最坏情形条件。

**定义（期望稳定性与随机化算法的稳定性）。** 若 $A$ 依赖内部随机性 $r$（如随机初始化、SGD 的采样顺序），一种保守做法是固定 $r$，要求对每个 $r$ 都满足上面的均匀稳定性，但这往往过强且不现实。另一种是定义**期望稳定性**：对 $S,S'$ 只差一个样本、任意 $z$，

$$
\sup_z\left|\mathbb E_r\bigl[\ell(A_r(S),z)\bigr]-\mathbb E_r\bigl[\ell(A_r(S'),z)\bigr]\right|\le\beta,
$$

并要求随机化经验风险也以期望形式定义。若要做高概率界，还要控制内部随机性带来的集中；否则仅靠确定性 McDiarmid 不够（详见误区与第五单元的 PAC-Bayes/随机预测器框架）。下文稳定性定理先对确定性算法给出，再说明随机化的补充条件。

| 符号 | 含义 | 依赖 | 备注 |
| --- | --- | --- | --- |
| $\hat{\mathfrak R}_S(\mathcal F)$ | 样本上对随机符号的最大相关 | 数据 $S$、$\mathcal F$ | 直接强调“经验过程”含义 |
| $\mathfrak R_n(\mathcal F)$ | 对 $S$ 再取期望 | 分布 $\mathcal D$、$\mathcal F$ | 总体版本 |
| $\mathcal L\circ\mathcal H$ | 损失类 | 损失与假设类 | 0-1、间隔、交叉熵均可放入 |
| $\beta$ | 单样本替换的最大损失变化 | 算法 $A$、损失、分布（通常不直接依赖 $\mathcal D$） | 需损失有界/可截断 |
| $R(h),\hat R_S(h)$ | 期望/经验风险 | 同第一、二单元 | 本单元不再重复定义 |

判断一个量属于“定义”、“定理”还是“经验规律”同样重要：Rademacher 复杂度与均匀稳定性是定义；对称化引理、Massart 引理、稳定性 McDiarmid 界是定理；经验上“Rademacher 界比 VC 界紧”或“稳定性界对深网常空洞”是经验/分析结论，不是定义。

## 推导：对称化、Rademacher 界与稳定性界

### 1. 对称化引理

设 $\mathcal F\subseteq[0,1]^{\mathcal Z}$，$S=(z_1,\dots,z_n)\sim\mathcal D^n$，$S'=(z'_1,\dots,z'_n)$ 为独立同分布 ghost 样本。定义

$$
\Phi(S)=\sup_{f\in\mathcal F}\left(\mathbb E_{Z}[f(Z)]-\frac1n\sum_{i=1}^n f(z_i)\right).
$$

**引理（对称化）。** 在 $\mathcal F$ 有界可测、样本 iid 下，

$$
\mathbb E_S[\Phi(S)]
\le \mathbb E_{S,S'}\left[\sup_{f\in\mathcal F}\frac1n\sum_{i=1}^n\bigl(f(z'_i)-f(z_i)\bigr)\right]
\le 2\,\mathbb E_{S,\sigma}\left[\sup_{f\in\mathcal F}\frac1n\sum_{i=1}^n\sigma_i f(z_i)\right]
=2\,\mathfrak R_n(\mathcal F).
$$

**证明。** 第一不等式：对固定 $f$，$\mathbb E_{S'}[f(z'_i)]=\mathbb E_Z[f(Z)]$；因此对每个 $S$，先对 $S'$ 取期望有 $\mathbb E_{S'}[\frac1n\sum_i f(z'_i)]=\mathbb E_Z f(Z)$。于是

$$
\Phi(S)=\sup_f\left(\mathbb E_{S'}\left[\frac1n\sum_i f(z'_i)\right]-\frac1n\sum_i f(z_i)\right)
\le \mathbb E_{S'}\left[\sup_f\frac1n\sum_i\bigl(f(z'_i)-f(z_i)\bigr)\right],
$$

其中交换 $\sup$ 与 $\mathbb E_{S'}$ 得到不等式（上确界的期望不小于期望的上确界）。对 $S$ 再取期望即得第一不等式。

第二不等式：因为 $S$ 与 $S'$ 独立同分布，联合分布在对调任意一对 $(z_i,z'_i)$ 后不变。于是可引入独立均匀随机符号 $\sigma_i\in\{-1,+1\}$：对于固定的一对样本 $(z_i,z'_i)$，以 $1/2$ 概率取 $f(z'_i)-f(z_i)$、以 $1/2$ 概率取其对调 $f(z_i)-f(z'_i)=\sigma_i(f(z'_i)-f(z_i))$，期望不变。因此第一不等式右边等于

$$
\mathbb E_{S,S',\sigma}\sup_f\frac1n\sum_i\sigma_i\bigl(f(z'_i)-f(z_i)\bigr)
\le \mathbb E_{S,S',\sigma}\sup_f\frac1n\sum_i\sigma_i f(z'_i)
+\mathbb E_{S,S',\sigma}\sup_f\frac1n\sum_i(-\sigma_i)f(z_i).
$$

第一项对 $S'$ 取期望为 $\mathbb E_{S',\sigma}\sup_f\frac1n\sum_i\sigma_i f(z'_i)=\mathbb E_{S',\sigma}\cdots$（$S$ 无关），即 $\mathfrak R_n(\mathcal F)$ 的期望版本；第二项因为 $-\sigma$ 与 $\sigma$ 同分布、$S$ 与 $S'$ 同分布，也等于 $\mathfrak R_n(\mathcal F)$。两项相加得到 $2\mathfrak R_n(\mathcal F)$。$\square$

对称化把“真实期望与经验平均之差”这个未知量，转换成两个经验样本上的差和随机符号下的最大相关；后两者只依赖样本与 $\mathcal F$，可以进一步用组合/集中工具界。证明中只用到了 iid、同分布和实值有界（保证期望存在），没有使用任何分布先验。

### 2. 高概率 Rademacher 泛化界

**定理（经验 Rademacher 界）。** 设 $\mathcal F\subseteq[0,1]^{\mathcal Z}$，$S\sim\mathcal D^n$ 独立同分布。对任意 $\delta\in(0,1)$，以至少 $1-\delta$ 的概率，对所有 $f\in\mathcal F$ 同时有

$$
\mathbb E_Z[f(Z)]\le \frac1n\sum_{i=1}^n f(z_i)+2\hat{\mathfrak R}_S(\mathcal F)+3\sqrt{\frac{\log(2/\delta)}{2n}}.
$$

等价地，若使用总体 Rademacher 复杂度，则以至少 $1-\delta$ 的概率对所有 $f$：

$$
\mathbb E_Z[f(Z)]\le \frac1n\sum_{i=1}^n f(z_i)+2\mathfrak R_n(\mathcal F)+\sqrt{\frac{\log(1/\delta)}{2n}}.
$$

**证明（经验版本）。** 记 $\Phi(S)$ 如上，$\Psi(S)=\mathbb E_\sigma[\sup_f\frac1n\sum_i\sigma_i f(z_i)]=\hat{\mathfrak R}_S(\mathcal F)$。由上节第一不等式，$\Phi(S)\le \mathbb E_{S'}[\sup_f \frac1n\sum_i(f(z'_i)-f(z_i))]$；对固定 $S$ 这是关于 $S'$ 的期望，且由随机符号表示已得 $\mathbb E_S\Phi(S)\le2\mathbb E_S\Psi(S)$。

1. **$\Phi$ 的集中。** 改变 $S$ 中一个点 $z_j$：$\frac1n\sum_i f(z_i)$ 改变至多 $1/n$（因为 $f\in[0,1]$），而上确界关于每项 Lipschitz 常数 1，故 $\Phi$ 的 bounded difference 至多 $1/n$。McDiarmid 不等式给出

$$
\Pr\bigl(\Phi(S)-\mathbb E\Phi(S)\ge t\bigr)\le \exp(-2nt^2).
$$

取 $t_1=\sqrt{\log(2/\delta)/(2n)}$，则以概率至少 $1-\delta/2$，$\Phi(S)\le\mathbb E\Phi(S)+t_1\le2\mathbb E\Psi(S)+t_1$。

2. **$\Psi$ 的经验集中。** 改变 $z_j$ 时，$\sup_f\frac1n\sum_i\sigma_i f(z_i)$ 对固定 $\sigma$ 改变至多 $1/n$（$f\in[0,1]$），取 $\mathbb E_\sigma$ 后仍至多 $1/n$。再次用 McDiarmid，以概率至少 $1-\delta/2$，

$$
\Psi(S)\le\mathbb E\Psi(S)+t_2,\qquad t_2=\sqrt{\frac{\log(2/\delta)}{2n}}.
$$

3. **合并。** 在两事件交集上，由 $\Psi(S)\ge\mathbb E\Psi(S)-t_2$（即 $\mathbb E\Psi(S)\le\Psi(S)+t_2$）与 $\Phi(S)\le2\mathbb E\Psi(S)+t_1$ 得

$$
\Phi(S)\le2\Psi(S)+2t_2+t_1=2\hat{\mathfrak R}_S(\mathcal F)+3\sqrt{\frac{\log(2/\delta)}{2n}}.
$$

这正是定理中的经验版本（常数 3 来自上述两步集中；不同证明可通过更细的对称/浓度得到更小常数）。总体版本：由 $\mathbb E\Phi\le2\mathfrak R_n(\mathcal F)$ 与 $\Phi$ 的 McDiarmid 直接得 $\Phi\le2\mathfrak R_n+\sqrt{\log(1/\delta)/(2n)}$，概率至少 $1-\delta$。$\square$

**注意符号方向：** 上述证明给出的是上界方向 $\mathbb E f-\hat{\mathbb E}f$；对 $|\cdot|$ 或反向 $\hat{\mathbb E}f-\mathbb E f\ge t$，把 $f$ 换成 $-f$？但 $-f\notin[0,1]$；更简单的做法是将 $f$ 平移/或对 $f$ 类做同样论证（$\mathbb E f-\hat E f\ge t$ 等价于 $\hat E(-f)-\mathbb E(-f)\ge t$，而 $-f\in[-1,0]$ 仍有界，尺度为 1 的 bounded difference；Massart/对称化亦可用）。因此 $|\mathbb E_Z f-\frac1n\sum_i f(z_i)|$ 也可被同量级界控制（常数可能不同）。对 ERM 的估计误差，我们只需上界方向（因为比较 $\hat h$ 与 $h^*$ 时都需小心，最终会乘 2）；如果把损失类取为 $\mathcal L\circ\mathcal H$，定理给出对几乎所有 $h$ 的 $R(h)\le\hat R_S(h)+2\hat{\mathfrak R}_S(\mathcal L\circ\mathcal H)+3\sqrt{\log(2/\delta)/(2n)}$，再结合第一单元的 ERM oracle inequality 得

$$
R(\hat h_S)-R^*_{\mathcal H}\le 2\sup_{h\in\mathcal H}\bigl|R(h)-\hat R_S(h)\bigr|
\lesssim 4\hat{\mathfrak R}_S(\mathcal L\circ\mathcal H)+6\sqrt{\frac{\log(2/\delta)}{2n}},
$$

其中 $\lesssim$ 表示忽略绝对值的反向一致界可能带来的常数；核心是**估计误差由损失类的经验 Rademacher 复杂度加上 $O(\sqrt{\log(1/\delta)/n})$ 项控制**。若使用总体版本，把 $\hat{\mathfrak R}_S$ 换成 $\mathfrak R_n$ 并把尾部项换成 $\sqrt{\log(1/\delta)/(2n)}$，同样成立。

### 3. Lipschitz 压缩、Massart 引理与与 VC 的关系

**引理（Lipschitz 压缩的 Rademacher 形式）。** 设 $\phi:\mathbb R\to\mathbb R$ 是 $L$-Lipschitz，且 $\phi(0)=0$（或常数调整不影响比较，但需要界限），$\mathcal H\subseteq\mathbb R^{\mathcal Z}$ 有界。则

$$
\hat{\mathfrak R}_S(\phi\circ\mathcal H)\le L\,\hat{\mathfrak R}_S(\mathcal H),\qquad
\mathfrak R_n(\phi\circ\mathcal H)\le L\,\mathfrak R_n(\mathcal H).
$$

这是 Talagrand 压缩引理的 Rademacher 版本（常用凸性/分段线性逼近证明；这里不展开完整证明）。它说明：若损失是预测间隔的 $L$-Lipschitz 函数（如 hinge、logistic、$\gamma$-margin 截断损失），则可以把损失类的复杂度压回假设类的复杂度乘以 $L$。**但 0-1 损失不是 Lipschitz**：在 0 处跳变，差 1 的输入变化可导致损失变化 1，无法用 $L\hat{\mathfrak R}_S(\mathcal H)$ 控制；对 0-1 损失要直接用损失类、有限类 Massart 或增长函数/Sauer 引理。实际中常使用带间隔的替代损失或 $L$-Lipschitz 的 margin loss，再通过 $\gamma$ 界与 0-1 关联。

**引理（Massart 有限类界）。** 若 $\mathcal F$ 在样本 $S$ 上的不同取值向量至多有 $M$ 个，且对每个 $f$ 有 $\frac1n\sum_i f(z_i)^2\le R^2$（例如 $f\in[0,1]$ 时 $R\le1$），则

$$
\hat{\mathfrak R}_S(\mathcal F)\le \frac{R\sqrt{2\log M}}{\sqrt n}\le\sqrt{\frac{2\log M}{n}}\quad(f\in[0,1]).
$$

**证明要点。** 令 $v_f=(f(z_1),\dots,f(z_n))\in\mathbb R^n$，$\|v_f\|_2\le R\sqrt n$。Massart 引理给出对任意 $M$ 个向量，

$$
\mathbb E_\sigma\left[\max_{f}\frac1n\langle\sigma,v_f\rangle\right]\le\frac{\sqrt{2\log M}\max_f\|v_f\|_2}{n}\le R\sqrt{\frac{2\log M}{n}}.
$$

（可通过对 $M$ 归纳或用高斯/ Rademacher 对称化证明。）$\square$

把它与 VC 理论连接：对二元假设类 $\mathcal H$ 与 0-1 损失，给定样本 $S$，损失向量由假设在 $S$ 上的标签向量决定，至多有 $\Pi_{\mathcal H}(n)$ 种；Massart 给出 $\hat{\mathfrak R}_S(\mathcal L\circ\mathcal H)\le\sqrt{2\log\Pi_{\mathcal H}(n)/n}$，再由 Sauer 引理 $\log\Pi_{\mathcal H}(n)\le d\log(en/d)$，得到 $O(\sqrt{d\log(n/d)/n})$ 的复杂度项。与第二单元直接由 VC 界得到的 $B_n$ 相比，这里的对称化常数可能更大（如 $2\sqrt{2}$ 因子），但对数依赖相同；更细的 VC 证明可通过双样本/组合论证去掉部分常数。**尺度差异**在于：VC 界写的是 $d$ 与样本量，常带 $1/\varepsilon^2$ 型样本复杂度；Rademacher 界写的是损失类在数据上的最大相关（与损失尺度、Lipschitz 常数成正比），当数据有间隔或函数值范围小时可以显著小于 $1$，从而给出更紧的数值界；但若损失是有界 0-1（尺度 1），其复杂度项最大量级为常数，仍受 $O(\sqrt{\log\Pi/n})$ 控制。

**上界工具的比较**（同一 $\mathcal F$ 可用多种上界；选择更紧且可计算的）：

| 工具 | 假设 | 给出的 $\hat{\mathfrak R}_S(\mathcal F)$ 上界 | 优点/代价 |
| --- | --- | --- | --- |
| 有限类 Massart | 样本上不同向量数 $M$ | $\sqrt{2\log M/n}$ | 简单、可计算；$M$ 可能极大 |
| VC/Sauer（0-1 损失类） | 二元类 VC 维 $d$ | $\sqrt{2d\log(en/d)/n}$ | 分布无关、只用 $d,n$；常数松、$d$ 大时空洞 |
| Lipschitz 压缩 | $\ell$ 为 $L$-Lipschitz | $L\hat{\mathfrak R}_S(\mathcal H)$ | 把损失类转回假设类；对 0-1 不适用 |
| 矩阵/谱范数界（深层网络） | 每层权重谱范数、激活 Lipschitz 等 | $\propto\prod_t\Vert W_t\Vert _2/\sqrt n$ | 可分析深度网络；乘积常指数大，界很松 |
| 核/间隔界 | 核矩阵、间隔 $\gamma$ | $O(\sqrt{\mathrm{tr}(K)/n}/\gamma)$ 等 | 适合核方法与 margin；需选择核与间隔 |

### 4. 均匀稳定性界

**定理（均匀稳定性泛化界）。** 设算法 $A$ 是 $\beta$-均匀稳定的，损失 $\ell\in[0,1]$。对任意 $\delta\in(0,1)$，以至少 $1-\delta$ 的概率（对 $S\sim\mathcal D^n$），

$$
R(A(S))\le \hat R_S(A(S))+2\beta+(2n\beta+1)\sqrt{\frac{\log(1/\delta)}{2n}}.
$$

若只关心期望风险，则有更简洁的

$$
\mathbb E_S\bigl[R(A(S))\bigr]
\le \mathbb E_S\bigl[\hat R_S(A(S))\bigr]+2\beta.
$$

**证明。** 记 $\Phi(S)=R(A(S))-\hat R_S(A(S))$。

**（i）期望界。** 引入独立测试样本 $z'$ 与 ghost 样本，或用留一法。对每个 $i$，记 $S^{(-i)}$ 为删去第 $i$ 个样本的训练集。由 $z'_i$ 与 $S$ 独立且 $A(S)$ 只依赖 $S$，

$$
\begin{aligned}
\mathbb E_S[R(A(S))]
&=\mathbb E_{S,z'}\bigl[\ell(A(S),z')\bigr]
=\frac1n\sum_{i=1}^n\mathbb E_{S,z'_i}\bigl[\ell(A(S),z'_i)\bigr]\\
&\le\frac1n\sum_{i=1}^n\mathbb E_{S,z'_i}\bigl[\ell(A(S^{(-i)}),z'_i)\bigr]+\beta
&&\text{(stability)}\\
&=\frac1n\sum_{i=1}^n\mathbb E_{S^{(-i)}}\bigl[R(A(S^{(-i)}))\bigr]+\beta\\
&=\frac1n\sum_{i=1}^n\mathbb E_{S,z_i}\bigl[\ell(A(S^{(-i)}),z_i)\bigr]+\beta
&&\text{(independence)}\\
&\le\frac1n\sum_{i=1}^n\mathbb E_{S,z_i}\bigl[\ell(A(S),z_i)\bigr]+2\beta
&&\text{(stability)}\\
&=\mathbb E_S\bigl[\hat R_S(A(S))\bigr]+2\beta.
\end{aligned}
$$

注意这里 $S$ 与 $S^{(-i)}$ 只差一个样本，且比较的是同一个测试点 $z_i$，故两次都可用 $\beta$；这与交换 $S$ 和 $S^{(-i)}$ 无关，因为稳定性定义对有序对对称。

**（ii）高概率界。** 先看 bounded difference。若 $S,S'$ 只在第 $i$ 个样本不同，则

$$
\begin{aligned}
|\Phi(S)-\Phi(S')|
&\le |R(A(S))-R(A(S'))|+|\hat R_S(A(S))-\hat R_{S'}(A(S'))|\\
&\le\beta+\left[\frac1n\sum_{j\ne i}\beta+\frac1n\cdot1\right]
=2\beta+\frac{1-\beta}{n}\le2\beta+\frac1n.
\end{aligned}
$$

第二行第一项来自稳定性（真实风险是测试点损失期望，对每个 $z$ 差不超过 $\beta$）；第二项中，$j\ne i$ 的 $n-1$ 个样本相同但假设由 $A(S)$ 换为 $A(S')$，每个差至多 $\beta$，而第 $i$ 个样本本身改变了，但损失均落在 $[0,1]$，差至多 $1$。由 McDiarmid 不等式，对 $t>0$，

$$
\Pr\bigl(\Phi(S)-\mathbb E\Phi(S)\ge t\bigr)
\le\exp\left(-\frac{2t^2}{n(2\beta+1/n)^2}\right).
$$

取 $t=(2\beta+1/n)\sqrt{\frac{n\log(1/\delta)}{2}}$，化简得 $t=(2n\beta+1)\sqrt{\frac{\log(1/\delta)}{2n}}$。结合（i）的 $\mathbb E\Phi(S)\le2\beta$，得到概率至少 $1-\delta$ 的界。$\square$

**关键条件。**（a）损失必须在 $[0,1]$（或 $[0,M]$，界按 $M$ 缩放）；若损失无界，$\beta$ 可能为无穷，McDiarmid 的有界差分也不成立。（b）$\beta$ 是**对任意测试点 $z$** 的上界，证明中比较真实风险时对 $z$ 取期望，仍要求 worst-case；若只控制平均损失差，需要相应的平均稳定性理论，常数/证明会更复杂。这里不展开。（c）算法必须满足均匀稳定性；正则化 ERM 或强凸 SGD 可满足，普通 ERM 未必（尤其插值 ERM 在噪声数据上可能很不稳定）。（d）对随机化算法，$A(S)$ 是随机的；若按固定随机种子耦合 $S,S'$，需要对每个种子稳定性；若用期望稳定性，还需把 $\ell$ 替换为 $\bar\ell(S,z)=\mathbb E_r\ell(A_r(S),z)$ 并控制随机经验风险的波动，否则 McDiarmid 的有界差分可能多出随机项。第五单元的 PAC-Bayes 正是处理随机化预测器的自然工具之一。

**例子：固定输出算法。** 若 $A(S)=h_0$ 完全忽略数据，则 $\beta=0$。稳定性界变为

$$
R(h_0)\le\hat R_S(h_0)+\sqrt{\frac{\log(1/\delta)}{2n}},
$$

这正是固定假设的 Hoeffding 界；它的“假设类”甚至可以是所有函数（VC 无穷），但算法只输出一个固定函数。这说明稳定性界是**算法特定**的，能处理 VC 界无法给出有限值的情形；但它依赖于事先知道 $\beta$ 与损失有界。

**正则化如何带来稳定性。** 对强凸正则化 ERM，例如

$$
\hat h_S\in\arg\min_{h\in\mathcal H}\left\{\frac1n\sum_{i=1}^n\ell(h,z_i)+\lambda\Omega(h)\right\},
$$

若 $\Omega$ 为 $\lambda$-强凸、损失为 $L$-Lipschitz（或平方损失有界），则目标函数对单样本替换的变化被 $1/n$ 与强凸性放大常数控制，可证 $O(L^2/(\lambda n))$ 量级的均匀稳定性（常数依归一化与函数空间而异；本单元不给出一般证明，下面在单参数岭回归上直接算）。这解释了为什么权重衰减、早停、小学习率/衰减步长等隐式正则能让算法更稳定；但 $n$ 较小时 $\beta$ 可能不小，界仍可能松。

## 算法、复杂度与界的计算

```text
// 有限函数类的经验 Rademacher 复杂度（Monte Carlo）
输入: 有限函数类 F = {f_1,...,f_M}, 样本 S (n 个), 试验次数 T, 置信参数 γ
估计值 ← 0
for t = 1..T:
    采样 σ_i ~ Uniform({-1,+1}), i=1..n
    score_m ← (1/n) Σ_i σ_i f_m(z_i)  for all m=1..M
    ̂R_t ← max_m score_m
返回 ̂R_MC = (1/T) Σ_t ̂R_t
// 若要作为“数值上界”使用，需加置信修正或选用确定性的上界工具；
// 直接报告 ̂R_MC 只是估计，不自动对 sup 的最优值给高概率保证。
```

**复杂度。** 有限类 $M$、样本 $n$、试验 $T$：时间 $O(TMn)$（计算每个函数在样本上的值再与符号内积；$\sigma$ 采样 $O(Tn)$），空间 $O(Mn)$ 若要存全部取值，可优化为 $O(M+n)$ 按样本流式但需重复计算。若 $\mathcal F$ 无限（如神经网络），精确计算 $\hat{\mathfrak R}_S$ 需要解 $\sup_f$，通常是困难优化问题；实践中用 Massart/VC/Lipschitz/谱范数/核矩阵上界、或在小模型上蒙特卡洛估计。Monte Carlo 误差的标准差约 $O(1/\sqrt T)$，但真正的偏差来自选的 $\mathcal F$ 与上界工具，而不是采样噪声。**稳定性界的计算**：需要证明或估计 $\beta$（例如由强凸参数、Lipschitz 常数、步长衰减得到），再代入

$$
B_{\mathrm{stab}}=2\beta+(2n\beta+1)\sqrt{\frac{\log(1/\delta)}{2n}}
$$

计算数值；若 $\beta\ge1/2$，界往往直接大于 $1$ 而空洞。检查 $\beta$ 的最简便方法是看“损失有界性”与“单样本替换下参数/预测的显式敏感性”；对深度网络，逐层 Lipschitz 乘积通常给出极大的 $\beta$，因此需要更细的算法或随机化分析。

**图 1** 概括两条路径：左侧以损失类与随机符号定义 Rademacher 复杂度，经对称化得到依赖数据的界；右侧以单样本替换定义稳定性，经 McDiarmid 得到算法界。两者都依赖有界损失与 iid；随机化算法是两条路径的共同难点。

<figure class="theory-figure">
<svg viewBox="0 0 680 230" role="img" aria-labelledby="rs-title rs-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rs-title">Rademacher 复杂度与算法稳定性的两条泛化界路径</title>
<desc id="rs-desc">左框为假设类界：用随机符号定义经验 Rademacher 复杂度，经对称化控制 sup 泛化差距；右框为算法界：用单样本替换的损失变化定义稳定性，经 McDiarmid 得到界；中间框说明两者都要求有界损失与独立样本，随机化算法需要额外处理。</desc>
<rect x="18" y="35" width="196" height="130" rx="10" fill="#eef5f3" stroke="#057465" stroke-width="2"/>
<text x="116" y="60" text-anchor="middle" fill="#057465" font-size="14" font-family="sans-serif">假设类 / 数据依赖界</text>
<text x="116" y="84" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">R̂_S(F) = E_σ sup (1/n) Σ σ_i f(z_i)</text>
<text x="116" y="105" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">对称化：EΦ ≤ 2 R_n(F)</text>
<text x="116" y="126" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">控制 sup_h |R(h) − R̂_S(h)|</text>
<text x="116" y="147" text-anchor="middle" fill="#586779" font-size="11" font-family="sans-serif">要求 F⊂[0,1]、iid、有界损失</text>
<rect x="242" y="35" width="196" height="130" rx="10" fill="#f7f1e6" stroke="#b45309" stroke-width="2"/>
<text x="340" y="60" text-anchor="middle" fill="#b45309" font-size="14" font-family="sans-serif">算法界</text>
<text x="340" y="84" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">|ℓ(A(S),z) − ℓ(A(S′),z)| ≤ β</text>
<text x="340" y="105" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">单样本替换的均匀稳定性</text>
<text x="340" y="126" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">McDiarmid 控制 R(A(S)) − R̂_S</text>
<text x="340" y="147" text-anchor="middle" fill="#586779" font-size="11" font-family="sans-serif">要求损失有界、β 可证；随机化需额外处理</text>
<rect x="466" y="35" width="196" height="130" rx="10" fill="#eef1f7" stroke="#586779" stroke-width="2"/>
<text x="564" y="60" text-anchor="middle" fill="#152234" font-size="14" font-family="sans-serif">共同基础与边界</text>
<text x="564" y="85" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">iid 样本、损失有界/可截断</text>
<text x="564" y="107" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">ERM 估计误差 ≤ 2Δ(S)</text>
<text x="564" y="129" text-anchor="middle" fill="#152234" font-size="12" font-family="sans-serif">随机化 → 期望稳定性 / PAC-Bayes</text>
<text x="564" y="151" text-anchor="middle" fill="#586779" font-size="11" font-family="sans-serif">界常松：上界工具与深度网络</text>
<path d="M214 100 H238" stroke="#586779" stroke-width="2" marker-end="url(#rs-arrow)"/>
<path d="M438 100 H462" stroke="#586779" stroke-width="2" marker-end="url(#rs-arrow)"/>
<defs><marker id="rs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：两条泛化界路径。Rademacher 复杂度是假设类/损失类的经验过程量；稳定性是算法对单样本扰动的敏感度。两者都要求有界损失与 iid 样本；随机化算法需要期望稳定性或 PAC-Bayes 等额外工具。

</figcaption>
</figure>

## 手算示例：Rademacher 复杂度与岭回归稳定性

### 示例一：两个互补分类器的经验 Rademacher 复杂度

取 $n=4$ 的样本 $S$，函数类 $\mathcal F=\{f_1,f_2\}$，它们在样本上的取值为

$$
f_1=(0,1,1,0),\qquad f_2=(1,0,0,1).
$$

显然 $f_2=1-f_1$。对任意随机符号 $\sigma=(\sigma_1,\dots,\sigma_4)$，记 $A=\sigma_2+\sigma_3$、$B=\sigma_1+\sigma_4$，则

$$
\frac14\sum_{i=1}^4\sigma_i f_1(z_i)=\frac14 A,
\qquad
\frac14\sum_{i=1}^4\sigma_i f_2(z_i)=\frac14 B.
$$

$A,B$ 相互独立，各自以 $1/4$ 的概率取 $\pm2$、以 $1/2$ 的概率取 $0$。因此 $\sup_{f\in\mathcal F}\frac14\sum_i\sigma_i f(z_i)=\frac14\max(A,B)$。$\max(A,B)$ 以 $7/16$ 的概率为 $2$、以 $1/2$ 的概率为 $0$、以 $1/16$ 的概率为 $-2$，故

$$
\mathbb E_\sigma\max(A,B)=2\cdot\frac7{16}+0\cdot\frac12-2\cdot\frac1{16}=\frac34.
$$

于是

$$
\hat{\mathfrak R}_S(\mathcal F)=\frac14\cdot\frac34=\frac3{16}=0.1875.
$$

Massart 界给出 $\sqrt{2\log 2/4}=\sqrt{0.3466}\approx0.5887$，比精确值 $3/16=0.1875$ 大三倍多；这符合“上界工具松但可计算”的经验。若把 $f_1,f_2$ 本身换成 0-1 损失类（例如两个假设在标签上的损失），同样的计算给出损失类复杂度；注意这里 $\mathcal F$ 取值是 $0/1$，所以尺度为 $\{0,1\}$。

### 示例二：岭回归的均匀稳定性与数值界

考虑一维岭回归（常数模型）：

$$
\hat\theta_S=\arg\min_{\theta\in\mathbb R}\left\{\frac12\sum_{i=1}^n(y_i-\theta)^2+\frac\lambda2\theta^2\right\},
\qquad y_i\in[0,1],\ \lambda>0.
$$

求导得 $\sum_{i=1}^n(\theta-y_i)+\lambda\theta=0$，故

$$
\hat\theta_S=\frac{\sum_{i=1}^ny_i}{n+\lambda}.
$$

若把第 $i$ 个标签 $y_i$ 换成 $y'_i\in[0,1]$，则

$$
|\hat\theta_S-\hat\theta_{S'}|
=\frac{|y_i-y'_i|}{n+\lambda}
\le\frac{1}{n+\lambda}.
$$

因为 $y,\hat\theta_S,\hat\theta_{S'}\in[0,1]$，对任意测试点 $z=(x,y)$，

$$
\begin{aligned}
\bigl|(y-\hat\theta_S)^2-(y-\hat\theta_{S'})^2\bigr|
&=|\hat\theta_S-\hat\theta_{S'}|\cdot|(y-\hat\theta_S)+(y-\hat\theta_{S'})|\\
&\le\frac{1}{n+\lambda}\cdot2
=\frac{2}{n+\lambda}.
\end{aligned}
$$

因此该算法是 $\beta=\frac{2}{n+\lambda}$-均匀稳定的（取 $\beta$ 为上界 2/(n+λ)；对 $[0,1]$ 平方损失，损失值也在 $[0,1]$，满足定理假设）。

取 $n=100,\lambda=1$，则 $\beta\le2/101\approx0.0198$。期望界给出

$$
\mathbb E_S[R(\hat\theta_S)]\le\mathbb E_S[\hat R_S(\hat\theta_S)]+2\beta
\le\mathbb E_S[\hat R_S(\hat\theta_S)]+0.0396.
$$

高概率界取 $\delta=0.05$：

$$
2\beta+(2n\beta+1)\sqrt{\frac{\log(1/\delta)}{2n}}
\approx0.0396+\left(\frac{400}{101}+1\right)\sqrt{\frac{2.9957}{200}}
\approx0.0396+4.9604\times0.1224
\approx0.6467.
$$

这个界小于 $1$（非空洞），但明显偏松：$n=100$ 时 $R$ 至多 $1$，0.6467 的上界给出的信息有限；并且其中 $2n\beta\approx3.96$ 使主导项看起来约为 $5\sqrt{\log(1/\delta)/(2n)}$，没有体现出期望界中 $2\beta\approx0.04$ 的 $1/n$ 优势。取 $n=10000,\lambda=1$：$\beta=2/10001\approx0.0002$，$2n\beta\approx4$，$\sqrt{\log20/20000}\approx0.01224$，$2n\beta+1\approx5$，界约为 $0.0004+5\times0.01224\approx0.0616$。收敛率仍约为 $O(1/\sqrt n)$（受高概率界的 $2n\beta$ 项与 McDiarmid 控制影响），而期望界给出 $O(1/n)$ 的 $2\beta$ 项。这提示我们：**稳定性在期望上可以很紧，但转成统一高概率界时要付出额外代价**；若要更好的高概率界，需要更细的平均稳定性/方差分析或 PAC-Bayes。

| 量（$n=100,\lambda=1$） | 数值 | 说明 |
| --- | ---: | --- |
| $\hat\theta_S$ 的样本扰动 $\vert \Delta\theta\vert $ | $\le1/101\approx0.0099$ | 单样本标签变化 $\le1$ |
| 均匀稳定性参数 $\beta$ | $\le2/101\approx0.0198$ | 对任意 $z$ 的损失差上界 |
| 期望界附加项 $2\beta$ | $\approx0.0396$ | 只依赖稳定性 |
| 高概率界附加项（$\delta=0.05$） | $\approx0.6467$ | 含 $(2n\beta+1)\sqrt{\log(1/\delta)/(2n)}$ |
| 同设置 $n=10000$ 的 $2\beta$ | $\approx0.0004$ | 期望界按 $1/n$ 缩小 |
| 同设置 $n=10000$ 的高概率附加项 | $\approx0.0616$ | 仍约按 $1/\sqrt n$ 缩小 |

上表的对比也说明：**不要把稳定性参数 $\beta$ 的小等同于高概率界的小**；$(2n\beta+1)$ 因子和 $\sqrt{\log(1/\delta)/n}$ 尾部必须一起看。若损失无界（例如不限制 $y_i$ 的平方损失），上述 $\beta$ 不存在有限的 worst-case 上界：换一个 $y_i$ 可让 $|\hat\theta|$ 变化并让测试损失差任意大；此时需要截断损失、假设标签有界，或使用不同的矩/尾部分析。

## 变体、比较与权衡：三类界与稳定性家族

### 1. 假设类界、Rademacher 界与稳定性界

| 维度 | VC/PAC 界 | Rademacher 界 | 稳定性界 |
| --- | --- | --- | --- |
| 复杂度对象 | VC 维 $d$ / 增长函数 | 损失类的 $\hat{\mathfrak R}_S$ 或 $\mathfrak R_n$ | 算法参数 $\beta$ |
| 是否依赖数据分布 | 否（分布无关最坏情形） | 是（经验版本依赖 $S$，总体版本依赖 $\mathcal D$） | 通常由算法与损失决定；常不显式依赖 $\mathcal D$ |
| 主要假设 | iid、二元/0-1、可测、$\mathcal H$ 有限 VC | iid、$\mathcal F\subseteq[0,1]$（或有界/Lipschitz） | iid、损失 $[0,1]$、$\beta$-均匀稳定；随机化需额外处理 |
| 适用对象 | ERM over $\mathcal H$，分布无关保证 | 任意假设类/损失类、核/间隔/神经网络分析 | 正则化 ERM、SGD、固定输出算法等具体算法 |
| 对随机化预测器 | 不直接处理；需先固定随机性 | 可将随机化纳入 $\mathcal F$ 但需重新定义损失/风险 | 需要期望稳定性/随机经验风险控制，常不充分 |
| 典型空洞原因 | $d$ 大或 $d\approx n$；常数/对数大 | 上界工具（VC/谱范数/乘积）松；$\mathcal F$ 极大；估计 sup 困难 | $\beta$ 不衰减/难证；损失无界；高概率项 $2n\beta$ 大 |
| 典型成功案例 | 阈值、区间、有限类、小 VC 类 | 核方法间隔界、带范数约束线性类、有限类 | 强凸正则化、固定输出、小步长/早停的稳定算法 |

**为什么需要同时存在？** 假设类界告诉你“换个更小的 $\mathcal H$”；Rademacher 界告诉你“当前数据上的实际复杂度，可用间隔/核/范数刻画”；稳定性界告诉你“这个算法本身是否鲁棒，哪怕假设类很大”。在深度网络中，假设类界往往因 $d$ 巨大而空洞；Rademacher 的数据依赖版本有希望利用数据/间隔，但逐层谱范数上界仍可能指数级；稳定性对 SGD 的理论界依赖步长/批大小/非凸性，通常也难以紧致。因此实际研究常把三者与 PAC-Bayes 结合，而不是寻找单一万能界。

### 2. 稳定性家族与 Rademacher 上界工具

| 稳定性/复杂度概念 | 定义（简写） | 强度/代价 | 适用 |
| --- | --- | --- | --- |
| 均匀稳定性（uniform） | 对任意 $S,S'$ 差一、任意 $z$，损失差 $\le\beta$ | 最强，界最干净；难验证 | 正则化 ERM、固定算法、有界损失 |
| 平均/留一稳定性（average/LOO） | 对 $S,z$ 平均的损失差（或分布上的期望）$\le\beta$ | 较弱，常数更复杂；常需方差/Bernstein | SGD、随机算法、更紧的期望界 |
| 假设稳定性 | 对输出假设的差（如 $\Vert A(S)-A(S')\Vert $）有界 | 依赖参数化/范数 | 线性/核/凸模型 |
| 随机化稳定性 | 对内部随机种子取期望后的稳定性 | 需控制随机性波动；不能直接套确定性 McDiarmid | 随机化算法；与 PAC-Bayes 互补 |
| 经验过程（Rademacher） | $\hat{\mathfrak R}_S(\mathcal L\circ\mathcal H)$ | 依赖数据/损失尺度；上界工具松 | 核、间隔、神经网络、有限类 |

更细的稳定性理论（平均稳定性、方差界、Bernstein 型稳定性）能在某些算法上给出比统一 McDiarmid 更好的高概率界；但它们需要更强的可积性/方差条件，且常数依具体设定变化。本文只要求掌握均匀稳定性的定义、有界损失条件与期望/高概率推导的主线。

## 成立条件、反例与常见误区

1. **“Rademacher 复杂度就是假设类拟合随机标签的能力。”** 不准确。严格地说，它是函数类与独立随机符号的最大相关（经验过程复杂度度量）；大复杂度**可能**意味着更容易拟合噪声，但它的定义中没有“训练标签”，也不等于“把标签随机打乱后训练能成功”。例如固定函数类的 Rademacher 复杂度为 0，而它仍可能无法泛化；相反一个复杂类可能在小样本/好间隔下经验 Rademacher 很小。请使用“随机符号下的最大相关/经验过程复杂度”这一准确表述。
2. **“Lipschitz 压缩可用于 0-1 损失得到 $L\hat{\mathfrak R}_S(\mathcal H)$。”** 错误。0-1 损失在预测为 0 的跳变处 Lipschitz 常数为无穷/不连续，不能直接套 Talagrand 压缩。对 0-1 必须使用损失类本身的 Rademacher 复杂度、有限类 Massart 或 VC/Sauer；若想用压缩，需换成 Hinge/Logistic/margin 等 Lipschitz 替代损失，并处理替代损失与 0-1 风险的差异。
3. **“稳定性界对任意有界损失都成立，所以不需要损失有界。”** 前半句需要在损失有界（如 $[0,1]$）下才成立；若损失无界，$\beta$ 的定义中的上确界可能是无穷，且 McDiarmid 不适用。对平方损失、重尾标签，需要截断、假设有界输出/标签、或使用基于矩的界；不能直接套定理。
4. **“稳定性是假设类的性质。”** 错误。稳定性是**算法**的性质：同一假设类上，普通 ERM 可能高度不稳定（插值噪声时），强凸正则化 ERM 则可能稳定；固定输出算法 $\beta=0$ 的假设类可以是所有函数（VC 无穷）。因此稳定性界可以解释“算法为何泛化”，而不要求假设类容量有限；代价是必须验证算法条件。
5. **“随机化算法直接套用确定性稳定性定理即可。”** 不够。若算法内部有随机性 $r$，通常考虑两个层次：固定 $r$ 的稳定性（可能过强且无法保证），或对 $r$ 取期望的稳定性；后者在 McDiarmid 中还需控制随机经验风险 $\hat R_S(A_r(S))$ 的波动（否则有界差分多出随机项，高概率事件不再只关于 $S$）。PAC-Bayes 通过 Gibbs 风险与后验 KL 自然处理“先采样 $h$ 再预测”的随机化预测器，见第五单元；不要把均匀稳定性定理不加说明地用于随机网络。
6. **“经验 Rademacher 的 Monte Carlo 估计可以直接当作上界。”** 不严谨。Monte Carlo 给出 $\hat{\mathfrak R}_S$ 的无偏/近似估计（对固定 $S$ 的 $\sigma$ 期望），有 $O(1/\sqrt T)$ 采样误差；若要用它构造高概率界，必须加置信修正或使用确定性的上界工具（Massart、VC、谱范数）。而且估计的是固定样本 $S$ 的经验值，不包含 $S$ 的抽样变异性。
7. **“Rademacher 界总比 VC 界紧。”** 不一定。对称化后的上界常数可能更大；有限类上用 Massart 得到的界与 VC 界同阶，而 VC 界有时常数更小。Rademacher 的优势在于数据依赖、可处理间隔/核/实值损失；劣势是计算 $\sup_f$ 或上界可能很松。选择取决于可计算性、损失形式与目标。
8. **“深度网络的 Rademacher 界非空洞，说明理论解释了泛化。”** 经验上多数逐层谱范数/VC 界在真实规模下空洞或极大；即使数值上小于 $1$，也可能是靠极松的假设/小规模实验。要区分“给出一个有效上界”与“解释实际泛化机制”，后者还需要数据几何、优化隐式偏置与算法动力学（见 [深度学习理论](topic:fnd.dl.theory)）。

## 前沿与开放问题

以下工作来自 sources.json 已收录来源，均标注状态；它们扩展了经典 Rademacher/稳定性的 iid 与确定性框架，但结论仍需按设定使用：

- **依赖数据与遍历过程的矩阵浓度**：Peng、Xin 与 Zhang 研究鞅与遍历马尔可夫链的矩阵矩/浓度不等式，并讨论在统计学习中的应用（[Peng et al., 2025](source:peng-matrix-concentration-2025)，arXiv 预印本）。经典对称化与 McDiarmid 依赖 iid 样本；时间序列、强化学习轨迹与马尔可夫采样破坏独立性，需要鞅/混合过程的浓度工具。该工作给出矩阵版本的工具，但预印本结论、常数与在深度模型/长程依赖下的适用性仍需复现检验。
- **锐度感知与 LLM 推理的稳定性/泛化**：*Flat-RLVR* 将锐度感知优化用于带可验证奖励的强化学习，试图缓解训练中分布锐化对推理能力的影响（[Kim et al., 2026](source:flat-rlvr-2026)，预印本/前沿）。这与“平坦极小/稳定性有利于泛化”的直觉相关，但当前证据主要是特定 RLVR 设置与经验结果，尚不能等同于均匀稳定性的严格界；锐度、稳定性与 LLM 能力保持之间的因果关系仍是开放问题。
- **随机化预测器的数据依赖界**：Alquier 的 PAC-Bayes 综述系统整理 KL 复杂度、先验选择与紧致化（[Alquier, 2024](source:alquier-2024-pacbayes)，*Foundations and Trends in Machine Learning* 综述），是稳定性之外处理随机化算法/网络的主要框架；它把复杂度从最坏情形 $\sup$ 换成后验相对先验的 KL，但需要先验选择与有界损失等条件。详见 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)。
- **开放问题**：对非凸 SGD/Adam 等实际训练算法，能否给出既非空洞又计算可验证的稳定性参数？对随机化/批采样算法，如何统一期望稳定性与高概率界的尾部因子（如本文 $(2n\beta+1)$ 项）？在非 iid、分布偏移与自适应数据下，Rademacher 对称化与稳定性界如何修改？深度网络的经验 Rademacher 复杂度与真实泛化误差之间是否存在可测的因果联系，还是仅相关？这些问题尚无定论，也是 [优化理论](topic:fnd.ml.optimization) 与 [深度学习理论](topic:fnd.dl.theory) 的交叉前沿。

## 自测与面试追问

1. **推导题**：写出对称化引理中从 $\mathbb E_S\Phi(S)$ 到 $2\mathfrak R_n(\mathcal F)$ 的每一步，并指出哪一步使用了 $S,S'$ 独立同分布、哪一步使用了 $f$ 有界。  
   *要点*：用 $S'$ ghost 把 $R(f)$ 换成 $\hat R_{S'}(f)$；用 $S,S'$ 对称性引入随机符号 $\sigma$；拆成 $f(z'_i)$ 与 $-f(z_i)$ 两项，各由 $-\sigma$ 同分布得到 $\mathfrak R_n$；有界性保证期望/交换与后续 McDiarmid 的 bounded difference。
2. **计算题**：给定样本上两个互补函数 $f_1=(1,0,1,0)$、$f_2=(0,1,0,1)$（$n=4$），计算 $\hat{\mathfrak R}_S(\{f_1,f_2\})$，并与 Massart 界比较。  
   *要点*：记 $A=\sigma_1+\sigma_3$、$B=\sigma_2+\sigma_4$，二者独立且各自以 $1/4$ 的概率取 $\pm2$、以 $1/2$ 的概率取 $0$；$\hat{\mathfrak R}=\frac14\mathbb E\max(A,B)=\frac14\cdot\frac34=\frac3{16}=0.1875$；Massart 界 $\sqrt{2\log2/4}\approx0.589$，界松约三倍。
3. **条件题**：为什么稳定性界需要损失有界？如果损失是平方损失且 labels 无界（例如高斯尾），均匀稳定性参数 $\beta$ 会怎样？若要用稳定性分析这类问题应如何修改？  
   *要点*：McDiarmid bounded difference 中比较两个模型的测试损失需 $\sup_z|\ell(A(S),z)-\ell(A(S'),z)|\le\beta$；无界/重尾时对任意样本替换与测试 $z$，差可无界，$\beta=\infty$。可截断损失到 $[0,M]$（牺牲部分目标）、假设标签/预测有界、使用有限矩/方差界或稳健损失；期望稳定性/平均稳定性也可能需要额外矩条件或 Bernstein 型集中。
4. **设计题**：一个模型训练误差 $0.02$，测试误差 $0.12$，假设类 VC 维上界给出的界大于 $1$。你会用 Rademacher 界和稳定性界分别获得什么信息？各需要什么条件？  
   *要点*：VC 界空洞说明 $d$ 大或 $n$ 小，不代表模型坏。Rademacher：计算/估计损失类的 $\hat{\mathfrak R}_S$（有限类、间隔界、核/范数、MC），需损失有界/Lipschitz 条件，可给出依赖数据的复杂度项；若估计 sup 困难或上界大，仍可能空洞。稳定性：需要证明 $\beta$-均匀稳定性（正则化强度、损失有界、步长），估计 $2\beta+(2n\beta+1)\sqrt{\log(1/\delta)/(2n)}$；若 $\beta$ 小且损失有界，可能得到非空洞界；若 β 难控或损失无界，则应考虑平均稳定性/PAC-Bayes 或更多数据。还需排除分布偏移与数据泄漏（见 [模型评估与统计推断](topic:fnd.ml.statistics)）。
5. **概念题**：一个算法完全忽略训练集，总是输出固定函数 $h_0$。它的 VC 维、稳定性参数 $\beta$、Rademacher 界分别是什么？这说明了假设类界与算法界的什么区别？  
   *要点*：假设类可取所有函数，VC 维无穷；但算法输出固定 $h_0$，单样本替换无影响，$\beta=0$；损失类的 Rademacher 复杂度也为 0（单函数类）；稳定性界退化为固定假设的 Hoeffding 界 $R(h_0)\le\hat R_S(h_0)+\sqrt{\log(1/\delta)/(2n)}$。假设类界刻画“可能输出的所有函数”的容量，算法界刻画“这个算法实际输出的函数”的敏感度；两者互补。

## 参考资料与覆盖检查

- Mehryar Mohri, Afshin Rostamizadeh & Ameet Talwalkar, *Foundations of Machine Learning*（2nd ed., MIT Press, 2018）：Rademacher 复杂度、对称化、稳定性与泛化界（[mohri-fml](source:mohri-fml)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：容量、正则化与泛化差距的教材背景（[goodfellow-dl](source:goodfellow-dl)）。
- Behnam Neyshabur et al., *Exploring Generalization in Deep Learning*（NeurIPS 2017）：深度网络的范数/容量上界与隐式正则（[neyshabur-2017-generalization](source:neyshabur-2017-generalization)）。
- Yang Peng, Yuchen Xin & Zhihua Zhang, *Matrix Moment and Concentration Inequalities for Martingales and Ergodic Markov Chains with Applications in Statistical Learning*（arXiv 预印本, 2025）：依赖数据的矩阵浓度工具（[peng-matrix-concentration-2025](source:peng-matrix-concentration-2025)）。
- Pierre Alquier, *User-friendly introduction to PAC-Bayes bounds*（*Foundations and Trends in Machine Learning*, 2024）：随机化预测器的数据依赖界与 KL 复杂度（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。

**覆盖检查。** 本单元对应知识数据要点：① Rademacher 复杂度的定义、对称化引理与经验过程解释——见“定义”与“对称化引理”的完整推导；② 与 VC 维、增长函数的比较及尺度差异——见“Lipschitz 压缩、Massart 引理与 VC 关系”及表格；③ 假设类界与算法稳定性界的区别与所需假设——见稳定性定义、定理与对比表；④ 稳定性界要求有界/替代损失，随机化算法需额外处理——见定理后的关键条件、误区 3/5 与示例二；⑤ 数据依赖界对深度网络应用时的松散之处——见上界工具表、误区 8 与前沿开放问题。边界：本单元只讲 Rademacher 复杂度与算法稳定性；VC/PAC 基础在 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac)，随机化预测器的 PAC-Bayes 在 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)，深度网络的 NTK、隐式偏置与泛化机制在 [深度学习理论](topic:fnd.dl.theory)，优化算法收敛性在 [优化理论](topic:fnd.ml.optimization)。
