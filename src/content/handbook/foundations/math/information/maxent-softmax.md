---
uid: fnd.math.information.maxent-softmax
kind: unit
title: 最大熵原理与指数族
description: 从期望约束下的最大熵问题导出指数族与配分函数，说明 softmax 的条件指数族结构，推导交叉熵对 logits 的 p−y 梯度，并分析温度、标签平滑、熵正则与数值稳定实现。
order: 3
reviewed: "2026-12-23"
status: published
---

## 为什么最大熵导出 softmax

分类模型对 $K$ 个类别输出概率 $p=(p_1,\dots,p_K)$。假设只掌握某些训练统计量（如各特征的平均出现频率），除此之外不愿假设额外结构；在所有满足约束的分布中，最保守的选择是**熵最大**的那个：承认已知约束，对剩余自由度保留最大不确定性。

该原则给出指数族 $p_\theta(x)\propto\exp(\theta^\top\phi(x))$。把特征换成类别 one-hot、自然参数换成 logits 就得到 softmax：$p_i=e^{z_i}/\sum_j e^{z_j}$。训练时交叉熵 $L=-\sum_i y_i\log p_i$ 对 logits 的梯度简化为 $p-y$，解释了交叉熵为何是分类标准损失、logits 平移不变性、温度缩放为何只改概率不改预测、标签平滑与熵正则如何改变梯度。数值实现中直接算 $e^{z_i}$ 会溢出/下溢，log-sum-exp 把同一公式写成稳定形式，不改变数学结果。

学完本单元，你应能：

- 用拉格朗日乘子推导最大熵解为指数族，写出配分函数、充分统计量与凸对偶；
- 说明最大熵解存在、唯一的条件，以及约束迫使零概率或不可行时的行为；
- 说明 softmax 是条件指数族，推导 $\partial L/\partial z=p-y$ 及带温度、标签平滑、熵正则的梯度；
- 用 log-sum-exp 实现稳定 softmax 与交叉熵，分析温度、标签平滑与熵正则对熵、校准和梯度的影响，并辨认常见误区。

先修：[熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) 的熵与交叉熵、[KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 的 KL 与最大似然等价性；约束优化见 [约束优化](unit:fnd.math.calculus.constrained) 的拉格朗日乘子；概率见 [常见概率分布](unit:fnd.math.probability.distributions)。指数族对偶坐标将在 [信息几何、Fisher 信息与自然梯度](unit:fnd.math.information.geometry) 继续使用。

## 定义、符号与假设

设 $X$ 取值于有限集合 $\mathcal X=\{1,\dots,n\}$，$p=(p_1,\dots,p_n)$ 属于概率单纯形 $\Delta_{n-1}$。给定特征函数（充分统计量）$\phi:\mathcal X\to\mathbb R^K$ 与目标期望 $\mu\in\mathbb R^K$，约束集为

$$
\mathcal P_\mu=\left\{p\in\Delta_{n-1}:\ \sum_x p(x)\phi_k(x)=\mu_k,\ k=1,\dots,K\right\}.
$$

**定义（最大熵问题）。** 在 $\mathcal P_\mu$ 上最大化 $H(p)=-\sum_x p(x)\ln p(x)$（自然对数；换底数只差正常数倍，不改变最优解）。

**定义（指数族）。** 给定 $\phi$ 与自然参数 $\theta\in\Theta\subseteq\mathbb R^K$，

$$
p_\theta(x)=\exp\!\big(\theta^\top\phi(x)-A(\theta)\big),\qquad
A(\theta)=\ln\sum_{x\in\mathcal X}\exp\!\big(\theta^\top\phi(x)\big),
$$

$A$ 为对数配分函数，$\Theta=\{\theta:A(\theta)<\infty\}$。$A$ 凸；若 $\phi$ 各分量线性无关，则 $A$ 严格凸。

**定义（softmax 与条件指数族）。** 对固定输入 $x$，

$$
p_\theta(y=i\mid x)=\frac{\exp(z_i(x))}{\sum_{j=1}^K\exp(z_j(x))},\qquad z_i(x)=w_i^\top x+b_i.
$$

它是条件指数族：取 $y$ 的 one-hot 向量 $e_y\in\mathbb R^K$ 为充分统计量、$z(x)$ 为自然参数，则 $p(y\mid x)=\exp(z(x)^\top e_y-A(z(x)))$，$A(z)=\ln\sum_i e^{z_i}$。**softmax 对 logits 整体平移不变**：$z\mapsto z+c\mathbf1$ 不改变 $p$；通常固定 $z_K=0$ 或对 logits 加零和约束；相应地 Fisher 矩阵沿 $\mathbf1$ 方向奇异（见单元 5）。

**定义（交叉熵损失）。** 对目标分布 $y$（one-hot 或软标签，$\sum_i y_i=1$）与 $p=\operatorname{softmax}(z)$，

$$
L(y,z)=-\sum_i y_i\ln p_i=\operatorname{LSE}(z)-y^\top z,
\qquad \operatorname{LSE}(z)=\ln\sum_i e^{z_i}.
$$

**定义（温度、标签平滑与熵正则）。** 温度 $T>0$ 时 $p_i^{(T)}=\exp(z_i/T)/\sum_j\exp(z_j/T)$；$T\to0^+$ 趋于最大 logit 集合上的均匀分布（argmax 唯一时即 one-hot），$T\to\infty$ 趋于均匀。标签平滑系数 $\varepsilon\in[0,1)$ 把目标改为 $y_i^{\mathrm{LS}}=(1-\varepsilon)y_i+\varepsilon/K$。熵正则在目标中加入 $+\beta H(p)$（最大化熵，常用于强化学习/自训练）或 $-\beta H(p)$（最小化熵、鼓励尖锐），$\beta\ge0$ 控制强度；使用时必须写明符号。

| 对象 | 公式 | 条件 | 作用 |
| --- | --- | --- | --- |
| 最大熵 | $\max_{p\in\mathcal P_\mu}H(p)$ | 可行集非空；连续情形需支撑/矩条件 | 保留最大不确定性的分布 |
| 指数族 | $p_\theta\propto e^{\theta^\top\phi}$ | $A(\theta)<\infty$ | 最大熵解的形式 |
| 配分函数 | $A(\theta)=\ln\sum_x e^{\theta^\top\phi(x)}$ | 凸；$\nabla A=\mathbb E_{p_\theta}[\phi]$ | 归一化、矩生成 |
| softmax | $p_i=e^{z_i}/\sum_j e^{z_j}$ | logits 整体平移等价 | 多类条件指数族 |
| 交叉熵 | $L=\operatorname{LSE}(z)-y^\top z$ | $p_i>0$ | NLL 损失 |
| 温度 | $p_i^{(T)}\propto e^{z_i/T}$ | $T>0$ | 调概率置信度与熵，不改 argmax |
| 标签平滑 | $y^{\mathrm{LS}}=(1-\varepsilon)y+\varepsilon\mathbf1/K$ | $0\le\varepsilon<1$ | 抑制过度自信、软化目标 |
| 熵正则 | $+\beta H(p)$ 或 $-\beta H(p)$ | 符号约定 | 鼓励探索/多样性或确定性 |

## 推导：从拉格朗日乘子到指数族与 softmax 梯度

### 1. 最大熵解为什么是指数族

对 $i=1,\dots,n$ 最大化 $-\sum_i p_i\ln p_i$，约束为 $\sum_i p_i=1$、$\sum_i p_i\phi_k(i)=\mu_k$ 与 $p_i\ge0$。若存在全支撑可行点（严格可行/Slater 条件），KKT 条件在内部成立。拉格朗日函数为

$$
\mathcal L(p,\lambda_0,\lambda)
=-\sum_i p_i\ln p_i
+\lambda_0\left(\sum_i p_i-1\right)
+\sum_{k=1}^K\lambda_k\left(\sum_i p_i\phi_k(i)-\mu_k\right).
$$

令 $\partial\mathcal L/\partial p_i=-\ln p_i-1+\lambda_0+\sum_k\lambda_k\phi_k(i)=0$，得

$$
p_i=\exp\!\left(\lambda_0-1+\sum_k\lambda_k\phi_k(i)\right).
$$

令 $\theta_k=\lambda_k$，用归一化常数吸收 $\lambda_0-1$，即得 $p_\theta(i)=\exp(\theta^\top\phi(i)-A(\theta))$。约束 $\mathbb E_{p_\theta}[\phi]=\mu$ 决定 $\theta$，因为

$$
\frac{\partial A}{\partial\theta_k}=\mathbb E_{p_\theta}[\phi_k],\qquad
\frac{\partial^2 A}{\partial\theta_k\partial\theta_\ell}
=\operatorname{Cov}_{p_\theta}(\phi_k,\phi_\ell).
$$

若 $\phi$ 线性无关，协方差正定，$A$ 严格凸，方程 $\nabla A(\theta)=\mu$ 至多一个解；当 $\mu$ 位于 $\{\mathbb E_p[\phi]:p\in\Delta\}$ 的相对内部时，存在全支撑解与有限 $\theta$。此时最大熵值为

$$
H(p_\theta)=-\mathbb E_{p_\theta}[\ln p_\theta]=A(\theta)-\theta^\top\mu,
\qquad H_{\max}=\min_\theta\{A(\theta)-\theta^\top\mu\},
$$

最优点满足 $\nabla A(\theta)=\mu$。最大熵与最大似然（最小 NLL）在指数族中是对偶的：给定约束的熵最大化，等价于找到匹配期望的指数族分布，也等价于对样本均值做最大似然。

### 2. 存在性、唯一性与边界情形

**存在性。** 有限 $\mathcal X$ 时 $\Delta_{n-1}$ 紧凸，$H$ 连续（约定 $0\ln0=0$），$\mathcal P_\mu$ 闭凸；若 $\mathcal P_\mu\ne\emptyset$，连续函数在紧集上取到最大值，最大熵解存在。

**唯一性。** 熵在 $\Delta_{n-1}$ 上严格凹，故可行集非空时最大值点作为分布唯一（由 $\ln$ 严格凹或 KL 非负可得）。

**指数族表示的条件。** 若存在满足约束且全支撑的严格可行点（所有 $p_i>0$），最优解全支撑，可写成有限 $\theta$ 的指数族形式。若约束迫使某些 $p_i=0$（$\mu$ 在可行多面体边界），最优解支撑在某个面上，可在该支撑上写指数族，或把全空间 $\theta$ 取极限使对应特征权重趋于 $-\infty$。若 $\mathcal P_\mu=\emptyset$，无解。连续情形还依赖支撑与矩条件：在 $\mathbb R$ 上只给归一化与均值而不限制方差时微分熵无最大值；给定期望与方差时最大微分熵是高斯；在 $[a,b]$ 上给定期望时是截断指数分布；仅在有限支撑上给归一化则是均匀分布。

### 3. softmax 梯度与 Hessian

由 $L(y,z)=\operatorname{LSE}(z)-y^\top z$ 与 $\partial\operatorname{LSE}/\partial z_j=e^{z_j}/\sum_i e^{z_i}=p_j$，得

$$
\frac{\partial L}{\partial z_j}=p_j-y_j,
\qquad\text{即}\qquad \nabla_z L=p-y.
$$

对 one-hot 标签 $y=e_{y^\star}$，$L=-\ln p_{y^\star}$，梯度为 $p-e_{y^\star}$。三个推论：

1. **和为 0**：$\sum_j(p_j-y_j)=1-1=0$，与 softmax 整体平移不变性一致；沿 $\mathbf1$ 方向的梯度分量为零。
2. **有界**：$p_j-y_j\in[-1,1]$；即使某个 logit 很大、概率饱和，梯度也不会因额外因子 $p_j(1-p_j)$ 而迅速消失到二阶。
3. **对权重**：若 $z=Wx+b$，则 $\nabla_W L=(p-y)x^\top$、$\nabla_b L=p-y$（单样本；批量取平均）。实现中只需前向算 $p$，反向写 $p-y$。

Hessian 为

$$
\frac{\partial^2 L}{\partial z_j\partial z_k}
=p_j\delta_{jk}-p_jp_k,\qquad
\nabla_z^2L=\operatorname{diag}(p)-pp^\top.
$$

它是 one-hot 随机变量的协方差，半正定，零空间由 $\mathbf1$ 张成，其余特征值为正（$p_j>0$）。所以**交叉熵关于 logits 是凸函数**；对线性 logits $z=Wx+b$，损失关于 $W,b$ 也凸（log-sum-exp 复合仿射），但无强凸性，且多类 softmax 有类别平移冗余，需正则化或固定参考类。注意：对多层网络，损失关于网络权重不是凸的；“关于 logits 凸”只在最后一层 logits 坐标中成立。

### 4. 温度、标签平滑与熵正则的梯度

**温度。** 令 $p^{(T)}=\operatorname{softmax}(z/T)$，$L_T=-\sum_i y_i\ln p_i^{(T)}$，则

$$
\frac{\partial L_T}{\partial z_j}=\frac1T\left(p_j^{(T)}-y_j\right).
$$

温度不改变 argmax（$z_i/T>z_j/T\iff z_i>z_j$），但改变概率与熵。把 $p^{(T)}$ 看作指数族 $\beta=1/T$ 的分布，则（自然对数下）

$$
\frac{dH(p^{(T)})}{dT}=\frac{\operatorname{Var}_{p^{(T)}}(z)}{T^3}\ge0,
$$

熵随 $T$ 单调不减。$T$ 与 logits 尺度不可识别：同时缩放 $z$ 与 $T$ 使 $z/T$ 不变，分布不变。

**标签平滑。** 用 $\tilde y=(1-\varepsilon)y+\varepsilon\mathbf1/K$ 替代 $y$，则

$$
L^{\mathrm{LS}}=(1-\varepsilon)\Big(-\sum_i y_i\ln p_i\Big)+\varepsilon\cdot\frac1K\sum_i(-\ln p_i),
\qquad
\frac{\partial L^{\mathrm{LS}}}{\partial z_j}=p_j-(1-\varepsilon)y_j-\frac{\varepsilon}{K}.
$$

它等价于真实类别 one-hot 与均匀目标的凸组合；$\varepsilon>0$ 时目标最优 $p=\tilde y$（有限 logits 可达），抑制概率被推到 $1$。它不是 KL 到均匀分布的精确正则，也不保证所有分布偏移下改善校准；对知识蒸馏，平滑教师标签会丢失类间相似性，可能降低学生效果。

**熵正则。** 对 $H(p)=-\sum_i p_i\ln p_i$ 关于 logits 求导：

$$
\frac{\partial H}{\partial z_j}=-p_j\big(\ln p_j+H(p)\big),
$$

推导用 $\partial p_i/\partial z_j=p_i(\delta_{ij}-p_j)$ 与 $\sum_i p_i(\ln p_i+1)=-H+1$。若目标为最大化 $\mathbb E[r]+\beta H(p)$，对 logits 的梯度多出 $-\beta p_j(\ln p_j+H)$：当 $p_j$ 很小且 $\ln p_j+H<0$ 时该项为正，提升小概率动作的 logit，鼓励探索。若在监督损失中加 $+\beta H$，梯度变成 $p-y-\beta\partial H/\partial z$，拉平分布；过强会损害精度。熵正则与 KL 正则可通过 $H(p)=-\mathrm{KL}(p\|u)+\ln K$ 与均匀分布联系。

## 算法与数值实现：稳定 softmax 与复杂度

直接按定义计算 $e^{z_i}/\sum_j e^{z_j}$ 在 $z_i$ 很大时溢出，在 $z_i$ 很小时下溢为 0，进而 $\ln p_i=-\infty$。利用

$$
\operatorname{LSE}(z)=\ln\sum_i e^{z_i}
=m+\ln\sum_i e^{z_i-m},\qquad m=\max_i z_i,
$$

及 softmax 平移不变性 $\operatorname{softmax}(z)=\operatorname{softmax}(z-m\mathbf1)$，可稳定前向与反向。且 $\max_i z_i\le\operatorname{LSE}(z)\le\max_i z_i+\ln K$，减去最大值后指数项的和介于 $1$ 与 $K$ 之间。

```text
输入: logits z (K 维), 目标 y (K 维, sum y = 1), 温度 T > 0, 平滑 eps >= 0
输出: 损失 L, 梯度 g = dL/dz
1. m ← max_j (z_j / T)
2. s ← sum_j exp(z_j / T - m)              // s ∈ [1, K]
3. log_p ← z / T - m - ln(s)                // 稳定的 log-softmax
4. p ← exp(log_p)
5. y_ls ← (1 - eps) * y + eps / K
6. L ← -sum_i y_ls[i] * log_p[i]
7. g ← (p - y_ls) / T                       // 与 L 的温度一致
8. return L, g
```

单样本计算量 $O(K)$ 时间、$O(K)$ 空间；词表 $K=10^5$ 时每个 token 的 softmax 仍是 $O(K)$ 向量运算，与输出投影矩阵乘法同阶。只需损失和梯度时可融合在一个 kernel 中，避免显式存中间张量；贪心解码只需 argmax。混合精度下 log-sum-exp 至少用 FP32 累加，并对极端 logits 稳定化；logits 过大时即便数值稳定，梯度也可能在饱和边界接近 0/1，需检查学习率与权重范数。

对最大熵/指数族拟合，若用梯度法解对偶问题 $\min_\theta A(\theta)-\theta^\top\mu$，梯度是 $\mathbb E_{p_\theta}[\phi]-\mu$，Hessian 是 $\operatorname{Cov}_{p_\theta}(\phi)$；每步需计算归一化常数与协方差。小规模可显式构造，高维大规模用随机优化或迭代缩放。复杂度从每步 $O(nK)$ 到 $O(nK^2)$，取决于是否显式形成 Hessian；牛顿法解 $K\times K$ 系统需 $O(K^3)$。

## 手算示例：三类 softmax、温度与最大熵

**例 1：softmax 的概率、损失与梯度。** 取 $z=(2,1,0)$、目标 $y=(0,0,1)$。指数 $e^2\approx7.3891$、$e^1\approx2.7183$、$e^0=1$，和 $S\approx11.1073$，故

$$
p=\left(\frac{7.3891}{11.1073},\frac{2.7183}{11.1073},\frac{1}{11.1073}\right)
\approx(0.6652,0.2447,0.0900).
$$

损失 $L=-\ln p_3=\ln S\approx2.4076$ 奈特；梯度

$$
\nabla_zL=p-y\approx(0.6652,0.2447,0.0900-1)=(0.6652,0.2447,-0.9100),
$$

分量和为 0。若错误地对 $p$ 用均方误差，梯度还要乘 $p_i(1-p_i)$ 型因子，当 $p_3$ 接近 0 时校正信号被压小，这是分类偏好交叉熵的原因之一。

**例 2：温度对熵的影响。** 同一组 $z=(2,1,0)$：$T=0.5$ 时 $z/T=(4,2,0)$，$p\approx(0.8668,0.1173,0.0159)$，$H\approx0.4411$ 奈特；$T=1$ 时 $p\approx(0.6652,0.2447,0.0900)$，$H\approx0.8324$ 奈特；$T=2$ 时 $z/T=(1,0.5,0)$，$p\approx(0.5065,0.3072,0.1863)$，$H\approx1.0202$ 奈特。三者 argmax 都是第一类；温度降低使分布更尖锐、熵减小，温度升高使分布更平坦、熵增大。模型过度自信时可在验证集上学 $T>1$ 最小化 NLL 做后处理校准，不改变预测类别与准确率。

**例 3：标签平滑的损失与梯度。** 仍取 $z=(2,1,0)$、$y=(0,0,1)$、$K=3$、$\varepsilon=0.1$，目标 $\tilde y=(0.0333,0.0333,0.9333)$。损失 $L^{\mathrm{LS}}\approx0.0333(0.4075+1.4073)+0.9333\times2.4076\approx2.3076$ 奈特，梯度 $p-\tilde y\approx(0.6319,0.2114,-0.8433)$，仍和为 0。梯度并不更小；正确类仍被鼓励提高 logit，但目标不再是 1，且每个错误类获得小的负目标概率，防止概率被压到 0。

**例 4：最大熵的指数族解。** 设 $X\in\{0,1,2\}$，约束 $\mathbb E[X]=1.2$。可行集 $p_0+p_1+p_2=1$、$p_1+2p_2=1.2$、$p_i\ge0$，存在全支撑点。取 $\phi(x)=x$，最大熵解

$$
p_\theta(x)=\frac{e^{\theta x}}{1+e^\theta+e^{2\theta}}.
$$

令 $r=e^\theta$，均值条件为 $(r+2r^2)/(1+r+r^2)=1.2$。数值解 $\theta\approx0.3046$、$r\approx1.3561$，得 $p\approx(0.2384,0.3233,0.4384)$，$H(p)\approx1.5414$ 比特 $\approx1.0684$ 奈特。无约束均匀分布均值为 1、熵 $\log_2 3\approx1.5850$ 比特；均值约束 $1.2$ 使熵略降。若改为 $\mathbb E[X]=3$，可行集只有 $p_2=1$（边界），最大熵解为退化分布 $(0,0,1)$，不存在全支撑有限 $\theta$ 表示，只能看成 $\theta\to\infty$ 的极限，展示了“严格可行点”条件的作用。

## 变体、比较与权衡

| 方法 | 目标/修改 | 对熵的影响 | 梯度（对 $z$） | 优点 | 风险/限制 |
| --- | --- | --- | --- | --- | --- |
| 标准交叉熵 | $L=-\sum y_i\ln p_i$ | 由数据决定 | $p-y$ | 凸于 logits、与 NLL 一致 | logits 可无界、过自信 |
| 温度缩放 | $p^{(T)}\propto e^{z/T}$（后处理） | $T$ 增则熵增 | $(p^{(T)}-y)/T$ | 不改 argmax、可校准 | 单一 $T$ 不能修正类间差异；不提升准确率 |
| 标签平滑 | 目标 $(1-\varepsilon)y+\varepsilon/K$ | 通常提高预测熵/限制置信 | $p-\tilde y$ | 抑制过自信、可改善部分校准 | 不保证所有 OOD 改善；蒸馏丢类间信息 |
| 熵奖励（RL） | 目标 $+\beta H(p)$ | 提高熵、鼓励探索 | $p-y-\beta p(\ln p+H)$ | 防止策略过早坍塌 | 过强降低精度/回报；需调 $\beta$ |
| 熵惩罚（稀疏） | 目标 $-\beta H(p)$ | 降低熵、鼓励尖锐 | $p-y+\beta p(\ln p+H)$ | 促使决策确定 | 易过自信、模式坍塌 |
| 多标签 sigmoid | 每类独立 $\sigma(z_i)$ | 各自 Bernoulli | $\sigma(z_i)-y_i$ | 允许共现 | 不强制互斥；校准问题不自动消失 |

多类与多标签的区别是建模假设而非实现细节：softmax 强制类别互斥（概率和为 1），sigmoid 允许共现；温度缩放只对 softmax 概率后处理，不能把多标签 sigmoid 变成互斥分布，换成 sigmoid 也不自动解决校准。

## 成立条件、误区与反例

1. **“最大熵原理总能给出唯一指数族解。”** 不一定。存在性需可行集非空；唯一性来自熵的严格凹；若可行集为空则无解。全支撑指数族形式还需严格可行点；若约束迫使零概率（边界），解退化到面上，有限 $\theta$ 可能不成立。连续情形若只给归一化、不给支撑或矩约束，微分熵可无上界或上确界不取到；方差约束给高斯，有限区间支撑给截断分布。
2. **“softmax 输出天然校准。”** 错误。softmax 只保证合法类别分布，不保证与实际频率一致；深度网络（尤其大模型）常过度自信，需要温度缩放、标签平滑、集成或校准训练。温度缩放改善校准但不改变预测，也不保证分布偏移下仍校准。
3. **“温度越高预测会变，或温度越高越好。”** 对 $T>0$，温度只改变概率尖锐程度，argmax 与贪心预测不变，但采样分布、熵、置信度与 NLL 改变；$T$ 与 logits 尺度不可同时识别。
4. **“$p-y$ 梯度在任何损失/激活下都成立。”** 它成立于“softmax + 交叉熵（目标和为 1）”且无额外正则/温度时；带温度乘 $1/T$，标签平滑把 $y$ 换成 $\tilde y$，熵正则多出 $\beta$ 项，对权重还要乘输入转置。若对概率用均方误差，梯度是 $(p-y)\odot p\odot(1-p)$，饱和区显著变小。
5. **“标签平滑总能改善校准并提升泛化。”** 不一定。它改变目标分布，部分数据/架构上可改善校准与鲁棒性，但也可能降低正确类别置信度、损害知识蒸馏（类间相似性被平滑掉）、在分布偏移/类别不平衡下不稳定。它是正则化手段，不是校准保证。
6. **“log-sum-exp 只是数值 trick，朴素实现也会自动稳定。”** 数学上等价，但朴素实现会溢出/下溢：$e^{1000}$ 在 float32 为 inf，$\ln p_i$ 可能为 $-\infty$。必须实际减去最大值或使用库的 `log_softmax`；对 logits 硬裁剪会改变梯度与闭式性质，应优先用稳定公式。
7. **“指数族 $A(\theta)$ 处处有限可微。”** 对有限状态空间成立；对连续指数族，$A(\theta)$ 只在自然参数域 $\Theta=\{\theta:A(\theta)<\infty\}$ 内有限，边界处可能发散或导致均值不存在。
8. **“用 softmax 就等价于用了最大熵。”** softmax 是“以 one-hot 为充分统计量的条件指数族”；没有额外 logits 结构时，任何类别分布都可写成某个 $z$ 的 softmax。最大熵原理给出的是给定统计约束下的分布形式，不自动决定特征 $\phi$ 或网络参数化。

## 前沿与开放问题

- **语义不确定性而非仅 token 概率**：Farquhar 等人在 *Nature* 提出语义熵，将多次生成按语义等价类聚合后计算熵，用于检测大模型幻觉（[Farquhar et al., 2024](source:farquhar-2024-semantic-entropy)，同行评议）。softmax 的 token 级概率在长文本中可能高度自信却语义错误；语义熵把“概率—熵—校准”提升到意义层。开放问题包括语义聚类错误、跨语言/开放域等价判定、采样成本与与温度/标签平滑等模型内校准方法的结合。
- **可信深度学习的不确定性度量**：2026 年综述整理了分类/回归、生成模型与大模型中的不确定性量化方法与度量（[Gillis & Trappenberg, 2026](source:uncertainty-uq-2026)，arXiv 预印本）。温度缩放、集成、贝叶斯近似与保形预测各有假设，单一 softmax 置信度不能覆盖分布偏移与 OOD；模型规模增大后如何保持校准与可解释性仍开放。该文献为预印本，具体比较结论需结合复现与后续评审判读。
- **温度、标签平滑与蒸馏/采样**：工程中温度用于蒸馏、采样与安全过滤，标签平滑用于视觉/分类模型；但大语言模型上 token 级 softmax 校准、温度与 top-k/top-p 采样交互、标签平滑对指令微调/蒸馏的影响仍缺少统一理论。如何设计既保留类间结构又能校准的损失是持续研究方向。

## 自测与面试追问

1. **推导题**：设 $z=(1,0,-1)$、$y=(0,1,0)$，写出 $p$、损失 $L$、梯度 $\nabla_z L$ 与 Hessian 的形式。  
   *要点*：$e^1\approx2.7183,e^0=1,e^{-1}\approx0.3679$，和约 $4.0862$，$p\approx(0.6652,0.2447,0.0900)$（与 $z=(2,1,0)$ 平移等价）；$L=-\ln p_2\approx1.4076$ 奈特；梯度 $p-y\approx(0.6652,-0.7553,0.0900)$；Hessian $=\operatorname{diag}(p)-pp^\top$，半正定、零空间为 $\mathbf1$。

2. **概念题**：最大熵解为什么是指数族？说明解存在、唯一的条件，以及何时不能写成全支撑指数族。  
   *提示*：对 $p_i$ 求导得 $-\ln p_i-1+\lambda_0+\sum_k\lambda_k\phi_k(i)=0$，整理为 $\exp(\theta^\top\phi-A)$；有限状态下可行集非空紧凸 + 熵严格凹给出存在唯一；全支撑指数族需严格可行点/相对内点；边界约束导致零概率与 $\theta\to\infty$ 的极限。

3. **设计题**：分类器在验证集准确率很高但 NLL 很大、置信度极端。温度缩放、标签平滑（重训）或熵正则（重训）各改变什么、不改变什么？如何选择？  
   *要点*：温度缩放只改概率尺度，不改 argmax/准确率，在验证集拟合标量 $T$ 最小化 NLL，成本最低；标签平滑改变训练目标、需重训，可抑制过度自信并可能改变决策边界；熵正则改变训练目标、需调 $\beta$，过强会降精度。若只想修正评估概率先试温度缩放；若训练时就过度自信，可考虑标签平滑或校准正则，并用独立校准集评估 NLL/ECE。

4. **面试追问**：为什么交叉熵 + softmax 的梯度是 $p-y$，而不是像均方误差那样再乘导数项？是否意味着交叉熵永远更好？  
   *要点*：$L=\operatorname{LSE}(z)-y^\top z$ 对 $z$ 求导直接得 $p-y$；交叉熵是离散分布的负对数似然与 proper scoring rule，梯度在预测错误时有界，不因 $p\approx0$ 或 $1$ 产生额外二阶饱和。但标签噪声、开放集/OOD 或需要鲁棒性时，交叉熵可能过拟合噪声；需结合标签平滑、鲁棒损失/正则化或校准，“永远更好”不成立。

## 参考资料与覆盖检查

- David J. C. MacKay（2003）：最大熵、指数族、softmax 与交叉熵梯度（[mackay-itila](source:mackay-itila)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: An Introduction*（2022）：逻辑回归、softmax、指数族与校准（[murphy-pml1](source:murphy-pml1)）。
- Ian Goodfellow et al., *Deep Learning*（2016）：softmax 数值稳定与交叉熵（[goodfellow-dl](source:goodfellow-dl)）。
- Sebastian Farquhar et al.（Nature, 2024）：语义熵与不确定性（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。
- H. Martin Gillis & Thomas Trappenberg（2026，arXiv 预印本）：不确定性度量综述（[uncertainty-uq-2026](source:uncertainty-uq-2026)）。

**覆盖检查。** 本单元覆盖：① 最大熵原理导出指数族与配分函数——见“推导 1、2”与例 4；② softmax 作为多类条件指数族与 log-sum-exp——见定义、“推导 3”与算法流程；③ 交叉熵梯度 $p-y$ 与数值稳定性——见“推导 3、4”、例 1 与算法；④ 温度、标签平滑与熵正则——见“推导 4”、例 2、例 3 与比较表。相邻边界：熵/交叉熵编码解释与困惑度归 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)；KL/JS/互信息与 DPI 归 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)；指数族对偶坐标、Bregman 几何与自然梯度归 [信息几何、Fisher 信息与自然梯度](unit:fnd.math.information.geometry)；校准指标另见 [校准与综合指标](unit:fnd.ml.statistics.metrics-calibration)。
