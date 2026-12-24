---
uid: fnd.math.linear.least-squares-pca
kind: unit
title: 最小二乘、PCA 与注意力矩阵
description: 从正交投影统一最小二乘与 PCA，推导 QR、SVD、伪逆、岭回归与白化的稳定解法，并区分注意力权重的行随机结构与经验性的低秩现象。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么最小二乘与 PCA 是同一个投影问题

线性回归在超定方程 $Aw\approx b$ 中找残差最小的解；主成分分析（PCA）找低维子空间使中心化数据的投影重构误差最小。二者都是**正交投影**：最小二乘把 $b$ 投影到 $A$ 的列空间，PCA 把中心化数据投影到方差最大的 $k$ 维子空间；同一个 SVD 因此同时给出最小范数最小二乘解、PCA 主轴、白化变换与低秩近似。

直接解正规方程在共线或病态数据上会放大误差；PCA 若忘记中心化、不处理量纲或选错主成分数，会把均值方向或大方差特征当成主要结构。注意力权重每行由 softmax 归一化，具有行随机结构；但“注意力低秩”是依赖架构与训练状态的经验现象。学完本单元，你应能

- 推导正规方程，用 QR、SVD 与伪逆稳定求解最小二乘，解释为何避免构造 $A^\top A$；
- 推导岭回归的 SVD 形式，说明 $\lambda$、奇异值截断与白化如何改善病态；
- 把 PCA 推导为中心化协方差矩阵的谱分解，计算主成分方差与重构误差；
- 区分注意力矩阵的行随机结构与经验性的低秩倾向，给出反例与适用条件。

先修见 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)、[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)；注意机制见 [注意力机制](topic:core.arch.attention)，形状演算见 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)。

## 先修与直觉：列空间投影与低秩重构

对 $A\in\mathbb{R}^{m\times n}$，最小二乘要找 $Aw$ 使 $b-Aw$ 最短；正交投影定理要求残差与 $\operatorname{col}(A)$ 正交，即 $A^\top(b-Aw)=0$。若列满秩，投影唯一并满足正规方程 $A^\top Aw=A^\top b$；若秩亏，解不唯一，SVD 选 $\ell_2$ 范数最小者。

PCA 从另一面看同一几何：中心化数据 $X_c\in\mathbb{R}^{N\times d}$ 沿单位方向 $v$ 投影方差最大时，前 $k$ 个正交方向张成的子空间也最小化 rank-$k$ 重构误差。边界：最小二乘是线性模型与平方损失，不等同于所有噪声下的最大似然；PCA 只捕捉线性二阶统计量，对离群点与量纲敏感，“最佳重构”不等于“最利于下游分类”。

## 定义、符号与假设

**最小二乘与伪逆。** 给定 $A\in\mathbb{R}^{m\times n}$（通常 $m\ge n$）与 $b\in\mathbb{R}^m$，目标 $L(w)=\frac12\|Aw-b\|_2^2$。列满秩时解唯一，秩亏时取最小 $\ell_2$ 范数解。由 SVD $A=U\Sigma V^\top$ 定义伪逆

$$
A^\dagger=V\Sigma^\dagger U^\top,\qquad
\Sigma^\dagger=\operatorname{diag}\Big(\frac1{\sigma_1},\dots,\frac1{\sigma_r},0,\dots,0\Big),
$$

仅对正奇异值取倒数；最小范数最小二乘解为 $w^\dagger=A^\dagger b$。

**岭回归。** 对 $\lambda>0$，$L_\lambda(w)=\frac12\|Aw-b\|_2^2+\frac{\lambda}{2}\|w\|_2^2$，强凸性保证唯一解 $w_\lambda=(A^\top A+\lambda I)^{-1}A^\top b$；$\lambda$ 即权重衰减强度（损失按样本平均时需相应缩放）。

**PCA 与白化。** 设 $X\in\mathbb{R}^{N\times d}$，均值 $\mu$、中心化 $X_c=X-\mathbf{1}\mu^\top$，样本协方差（无偏）为

$$
\Sigma=\frac1{N-1}X_c^\top X_c\in\mathbb{R}^{d\times d}.
$$

若 $\Sigma=V\Lambda V^\top$，$\lambda_1\ge\cdots\ge\lambda_d\ge0$，前 $k$ 个主方向为 $V$ 的前 $k$ 列，方差为 $\lambda_1,\dots,\lambda_k$。白化变换 $z=W^\top(x-\mu)$ 使 $\operatorname{Cov}(z)=I$：PCA 白化取 $W=V_k\Lambda_k^{-1/2}$，ZCA 白化取对称的 $W=V\Lambda^{-1/2}V^\top$。

**注意力矩阵。** 对单头缩放点积注意力，$Q,K\in\mathbb{R}^{L\times d_k}$、$V\in\mathbb{R}^{L\times d_v}$，

$$
S=\frac{QK^\top}{\sqrt{d_k}},\qquad
P=\operatorname{softmax}(S)\ \text{按行},\qquad
P_{ij}=\frac{e^{S_{ij}}}{\sum_{j'=1}^Le^{S_{ij'}}},\qquad O=PV.
$$

由定义 $P_{ij}>0$、每行和为 $1$，故 $P$ 行随机，$P\mathbf{1}=\mathbf{1}$，特征值 $1$ 对应右特征向量 $\mathbf{1}$；但 $P$ 的秩与奇异值取决于 $S$ 的谱结构和 softmax 的非线性，不能仅由行随机性推出。默认最小二乘 $m\ge n$ 或使用伪逆；PCA 已中心化且 $N>1$，协方差奇异需截断或正则化；注意力讨论单头权重矩阵本身，实际架构还受残差、MLP 与多头影响。

## 推导：正规方程、QR/SVD 与岭回归

**正规方程。** 展开 $L(w)=\frac12(w^\top A^\top Aw-2b^\top Aw+b^\top b)$，由二次型梯度得 $\nabla_wL=A^\top Aw-A^\top b$，令其为零：

$$
A^\top Aw=A^\top b\qquad\Longleftrightarrow\qquad A^\top(b-Aw)=0.
$$

残差 $r=b-Aw$ 与 $\operatorname{col}(A)$ 正交，即 $Aw=P_{\operatorname{col}(A)}b$；列满秩时 $A^\top A\succ0$，解唯一。秩亏时 $A^\top A$ 只有半正定，正规方程有无穷多解，但都给出同一投影，需用最小范数等准则选解。

**病态与 QR。** 显式构造 $A^\top A$ 会把条件数平方：$\kappa_2(A^\top A)=\sigma_1^2/\sigma_r^2=\kappa_2(A)^2$。若 $\kappa_2(A)=10^4$，则 $A^\top A$ 条件数为 $10^8$，双精度下可能损失约 $8$ 位有效数字。QR 分解 $A=QR$（$Q$ 正交、$R$ 上三角）给出

$$
\|Aw-b\|_2^2=\|Rw-Q^\top b\|_2^2+\|(I-QQ^\top)b\|_2^2,
$$

第二项与 $w$ 无关，只需回代解 $Rw=Q^\top b$。Householder QR 不构造 $A^\top A$，误差依赖 $\kappa_2(A)$ 而非其平方，代价约 $2mn^2-\frac23n^3$ 次浮点运算（$m\ge n$）。

**SVD 与截断。** 写 $\beta_i=u_i^\top b$，则

$$
w^\dagger=\sum_{i=1}^r\frac{\beta_i}{\sigma_i}v_i=A^\dagger b.
$$

零奇异值方向被丢弃；小奇异值方向会把观测噪声放大 $1/\sigma_i$ 倍，实际按数值秩阈值 $\sigma_i>\tau\sigma_1$ 截断（$\tau$ 如 $10^{-6}$，依赖机器精度与噪声）。截断 SVD 等价于在秩-$k$ 子空间内做最小二乘并取最小范数解。

**岭回归的 SVD 形式。** 对 $A=U\Sigma V^\top$，$A^\top A+\lambda I=V(\Sigma^\top\Sigma+\lambda I)V^\top$，故

$$
w_\lambda=V(\Sigma^\top\Sigma+\lambda I)^{-1}\Sigma^\top U^\top b
=\sum_{i=1}^r\frac{\sigma_i}{\sigma_i^2+\lambda}\,\beta_i\,v_i.
$$

相比最小二乘系数 $\beta_i/\sigma_i$，每个方向乘上滤波因子 $\sigma_i^2/(\sigma_i^2+\lambda)\in(0,1)$：大奇异值几乎不变，小奇异值被强烈收缩。条件数从 $\sigma_1^2/\sigma_{\min}^2$ 改善为 $(\sigma_1^2+\lambda)/(\sigma_{\min}^2+\lambda)$，即使 $A$ 秩亏也可解；代价是偏差，且含 $\lambda I$ 的岭回归依赖坐标缩放。另一种做法是截断 SVD（硬阈值），它直接把小奇异方向置零，偏差更“硬”；岭回归是连续软收缩。$\lambda$ 应由交叉验证或噪声水平选择。

**白化与病态。** 若 $\Sigma$ 正定，取 $z=\Lambda^{-1/2}V^\top(x-\mu)$，则 $\operatorname{Cov}(z)=\Lambda^{-1/2}V^\top\Sigma V\Lambda^{-1/2}=I$。PCA 白化旋转到主成分坐标后按标准差缩放；ZCA 白化用对称的 $V\Lambda^{-1/2}V^\top$，在常见白化变换中使变换后数据与原始中心化向量的均方距离最小、尽量保留原坐标方向。两者都要求 $\lambda_i>0$；零或近零特征值必须截断或加 $\epsilon I$，否则 $1/\sqrt{\lambda_i}$ 放大噪声。白化可用于 Mahalanobis 距离与预处理，但会放大低方差噪声方向，并不总利于下游任务。

## 推导：PCA 的谱分解与重构误差

**最大投影方差。** 对单位向量 $v$，中心化数据投影的样本方差为

$$
\frac1{N-1}\|X_cv\|_2^2=v^\top\Sigma v.
$$

在 $\|v\|_2=1$ 下最大化 Rayleigh 商，由谱定理最优 $v=v_1$（最大特征值 $\lambda_1$ 对应单位特征向量），最大值为 $\lambda_1$；在 $v\perp v_1$ 约束下继续得到 $\lambda_2,v_2$，依次得到正交主方向。因此前 $k$ 个主成分由 $\Sigma$ 的前 $k$ 个特征向量张成。

**与 SVD 的关系。** 对 $X_c$ 做 SVD：$X_c=U\Sigma_XV^\top$，$\Sigma_X=\operatorname{diag}(s_1,\dots,s_r)$。则

$$
\Sigma=\frac1{N-1}X_c^\top X_c=V\frac{\Sigma_X^2}{N-1}V^\top,\qquad
\lambda_i=\frac{s_i^2}{N-1}.
$$

主成分得分为 $X_cv_i=s_iu_i$；前 $k$ 个主成分解释的总方差比例为

$$
\rho_k=\frac{\sum_{i=1}^k\lambda_i}{\sum_{i=1}^d\lambda_i}
=\frac{\sum_{i=1}^k s_i^2}{\sum_{i=1}^r s_i^2}.
$$

秩-$k$ PCA 近似为 $X_c^{(k)}=X_cV_kV_k^\top=U_k\Sigma_kV_k^\top$。由 Eckart–Young 定理，

$$
\|X_c-X_c^{(k)}\|_F^2=\sum_{i=k+1}^r s_i^2=(N-1)\sum_{i=k+1}^r\lambda_i.
$$

因此“最大化投影方差”“最小化秩-$k$ 重构误差”“截断 SVD”是同一谱分解的三种说法，但都限制在线性子空间并以平方误差衡量。未中心化时第一主方向会被均值主导；特征量纲不同时大方差特征会支配主方向，故是否标准化（等价于对相关矩阵做 PCA）须与目标一致。主成分个数可用累计解释方差（如 $90\%/95\%$）、Kaiser 准则（$\lambda_i>平均$）、碎石图拐点或下游验证指标选择；这些是启发式，不保证保留的成分对分类最有判别力。$N\le d$ 时协方差至多秩 $N-1$，最多只有 $N-1$ 个非零主成分。

## 算法流程与复杂度

```text
输入: A (m×n, m≥n), b (m), 岭参数 λ≥0, 数值秩阈值 τ
输出: 最小二乘/岭解 w 及诊断信息
1. 若 λ=0:
2.     计算 Householder QR: A = QR；回代解 R w = Q^T b
3. 若需秩诊断或 A 近似秩亏:
4.     计算 SVD: A = UΣV^T
5.     保留 σ_i > τσ_1，w ← Σ_i (u_i^T b / σ_i) v_i
6. 若 λ>0:
7.     解 (A^T A + λI) w = A^T b，或对 [A; sqrt(λ)I] 做 QR，
       或在 SVD 下 w ← Σ_i [σ_i/(σ_i^2+λ)] (u_i^T b) v_i
8. 可选返回残差、条件数估计与有效秩
9. PCA: 对中心化 X_c 做 SVD X_c = U S V^T；
   主方向 V 前 k 列，得分 U_k S_k，重构误差平方 Σ_{i>k} s_i^2
```

复杂度：QR 约 $O(mn^2)$；完整 SVD $O(mn\min(m,n))$（$m\ge n$ 时 $O(mn^2)$）；显式构造 $A^\top A$ 需 $O(mn^2)$ 再分解 $O(n^3)$ 且条件数平方；岭回归用增广 QR 约 $O(mn^2)$，用 Cholesky 则先付 $O(mn^2)$ 与条件数平方代价。PCA 用 SVD 对 $N\times d$ 数据约 $O(Nd^2)$；只需前 $k$ 个成分时可用随机化 SVD，谱衰减较快时约 $O(Ndk+(N+d)k^2)$。注意力计算 $QK^\top$ 与 $PV$ 的时间为 $O(L^2d_k+L^2d_v)$/头、显存 $O(L^2)$/头。

失效条件：近似共线时 QR/SVD 稳定但解方差大；阈值 $\tau$ 过小保留噪声、过大丢信号；PCA 对量纲与离群点敏感；注意力显式存储 $P$ 受显存带宽限制，softmax 未减最大值可能溢出；岭回归 $\lambda$ 需验证选择，$\lambda\to\infty$ 会欠拟合。

## 手算示例：回归、岭回归、PCA 与注意力

**例 1：最小二乘与岭回归。** 用直线 $y=a+bx$ 拟合 $(0,1),(1,2),(2,4)$：

$$
A=\begin{pmatrix}1&0\\1&1\\1&2\end{pmatrix},\quad
b=\begin{pmatrix}1\\2\\4\end{pmatrix},\quad
A^\top A=\begin{pmatrix}3&3\\3&5\end{pmatrix},\quad
A^\top b=\begin{pmatrix}7\\10\end{pmatrix}.
$$

正规方程 $3a+3b=7$、$3a+5b=10$，解得 $b=1.5$、$a=5/6\approx0.833$。残差 $r=(1/6,-1/3,1/6)^\top$，$\|r\|_2^2=1/6$，且 $A^\top r=0$。$A^\top A$ 条件数约 $8.55$，而 $A$ 的奇异值约 $2.676,0.915$、条件数约 $2.92$，验证 $\kappa(A^\top A)=\kappa(A)^2$。

取 $\lambda=1$，则 $A^\top A+I=\begin{pmatrix}4&3\\3&6\end{pmatrix}$，行列式 $24-9=15$，解得

$$
a=\frac{7\cdot6-3\cdot10}{15}=0.8,\qquad
b=\frac{4\cdot10-3\cdot7}{15}=\frac{19}{15}\approx1.267.
$$

斜率被收缩，残差平方和升为约 $0.489$（最小二乘为 $0.167$），这是偏差换稳定性的代价。

**例 2：PCA。** 取 4 个二维样本 $(1,2),(2,1),(3,4),(4,3)$，均值 $(2.5,2.5)$，中心化得

$$
X_c=\begin{pmatrix}-1.5&-0.5\\-0.5&-1.5\\0.5&1.5\\1.5&0.5\end{pmatrix},\quad
X_c^\top X_c=\begin{pmatrix}5&3\\3&5\end{pmatrix},\quad
\Sigma=\frac13\begin{pmatrix}5&3\\3&5\end{pmatrix}.
$$

$\Sigma$ 特征值为 $8/3$ 与 $2/3$，对应单位特征向量 $v_1=(1,1)^\top/\sqrt2$、$v_2=(1,-1)^\top/\sqrt2$；第一主成分解释 $(8/3)/(10/3)=80\%$ 的总方差。$X_c$ 的奇异值 $s_1=2\sqrt2$、$s_2=\sqrt2$（平方 $8,2$）；得分 $X_cv_1=(-\sqrt2,-\sqrt2,\sqrt2,\sqrt2)$，秩-1 重构

$$
X_c^{(1)}=X_cv_1v_1^\top=\begin{pmatrix}-1&-1\\-1&-1\\1&1\\1&1\end{pmatrix},
$$

误差平方 $\|X_c-X_c^{(1)}\|_F^2=s_2^2=2$，占总平方和 $10$ 的 $20\%$。若两特征量纲不同，标准化前后的主方向可能完全不同。

**例 3：注意力的行随机与秩。** 取 $L=2,d_k=1$，$Q=(\ln3,0)^\top$、$K=(1,0)$，则 logits

$$
S=QK^\top=\begin{pmatrix}\ln3&0\\0&0\end{pmatrix}
$$

只有 $(1,1)$ 元素非零，秩为 $1$。按行 softmax 得

$$
P=\begin{pmatrix}3/4&1/4\\1/2&1/2\end{pmatrix}.
$$

每行和为 $1$、元素为正，故 $P$ 行随机；但 $\det P=\frac38-\frac18=\frac14\ne0$，所以 $\operatorname{rank}(P)=2$。这说明 logits 秩为 $1$ 时 softmax 仍可产生满秩矩阵：softmax 是逐元素非线性加行归一化，不是线性变换。若 $V=I_2$，输出 $O=PV=P$，每行是 $V$ 行的凸组合。另在无残差、无 MLP 的纯注意力堆叠中，秩可能随深度快速衰减（[Dong et al. 2021](source:attention-rank-2021)），但残差、MLP、多头与训练动态都会改变该行为；因此“注意力天然低秩”只是特定模型/数据上的经验观察，不是行随机性的推论。

## 变体、比较与权衡

| 求解方式 | 做法 | 时间复杂度 | 稳定性与诊断 | 适用场景 |
| --- | --- | --- | --- | --- |
| 正规方程 + Cholesky | 构造 $A^\top A$ 后分解 | $O(mn^2+n^3)$ | 条件数平方；需列满秩 | 小规模良态、一次求解 |
| Householder QR | $A=QR$，回代 | $O(mn^2)$ | 不平方条件数；无显式秩诊断 | 满秩最小二乘的稳健默认 |
| SVD/伪逆 | 截断小奇异值 | $O(mn\min(m,n))$ | 可判秩、最小范数解、条件数；较贵 | 秩亏、病态、需诊断或压缩 |
| 岭回归 | 解 $(A^\top A+\lambda I)w=A^\top b$ | $O(mn^2+n^3)$ | $\lambda>0$ 保证可逆；有偏 | 共线、高压特征、需正则化 |
| 迭代/随机化法 | 矩阵–向量乘或随机投影 | 依赖条件数/谱衰减 | 近似、需预条件或过采样 | 超大稀疏或只需前 $k$ 个成分 |

| PCA 选择 | 做法 | 主方向含义 | 代价与注意 |
| --- | --- | --- | --- |
| 协方差 PCA | 仅中心化 | 原始特征方差最大方向 | 量纲大方差特征主导；单位为原始尺度 |
| 相关矩阵 PCA | 先标准化再中心化 | 各特征等权重的最大相关方向 | 消量纲，但可能放大低方差噪声 |
| 截断 SVD | 对 $X_c$ 取前 $k$ 个奇异值 | 与协方差 PCA 相同 | 只需前 $k$ 个时可更快；需选 $k$ |
| 白化（PCA/ZCA） | 按 $\Lambda^{-1/2}$ 缩放 | 去相关、单位方差 | 放大零/小方差方向噪声；需正则化 |

选择原则：数值稳健默认 QR；需秩诊断、最小范数解或低秩近似时用 SVD；病态或共线用岭回归/截断 SVD/二者结合；大数据只取前 $k$ 个方向时考虑随机化 SVD，并验证谱衰减假设。PCA 前先明确是否中心化、标准化与主成分数依据，不用“解释方差高”直接推出下游任务好。

## 成立条件、反例与误区

1. **“正规方程总是稳定，直接求逆即可。”** 构造 $A^\top A$ 使条件数平方；例 1 的 $2.92$ 已变为 $8.55$，若 $\kappa(A)=10^4$ 则 $\kappa(A^\top A)=10^8$，双精度损失约 8 位。共线时显式求逆把舍入噪声放大成巨大系数；应使用 QR/SVD 并检查条件数与数值秩。
2. **“伪逆可以无条件反转任何矩阵。”** 伪逆只在正奇异值方向取倒数；接近零的 $\sigma_i$ 会放大噪声 $1/\sigma_i$。秩亏时 $A^\dagger b$ 是最小 $\ell_2$ 范数最小二乘解，不是唯一“真实参数”；截断 SVD 与岭回归都是对病态的显式处理，但都引入偏差。
3. **“岭回归总能降低测试误差。”** 岭回归用收缩换方差；若信号位于小奇异值方向或 $\lambda$ 过大，会欠拟合；$\lambda$ 需验证/交叉验证并与特征缩放一起考虑。良态大数据上收益可能很小，重尾噪声下平方损失本身也未必合适。
4. **“PCA 就是直接对原始数据做 SVD，不用关心中心和缩放。”** 未中心化时第一主方向被均值主导；未标准化时量纲大方差特征支配主方向。PCA 只捕捉线性二阶结构，不能发现非线性流形；离群点会拉动协方差；特征值退化时主成分子空间不唯一。
5. **“解释方差最高的主成分最适合下游任务。”** PCA 是无监督的，最大方差方向可能是 nuisance 变化，而与标签相关的判别方向方差可能很小；应比较投影前后的下游验证指标，或用有监督降维。重构误差小不等于分类准确率高。
6. **“注意力行随机，所以必然低秩（或奇异值都等于 1）。”** 行随机只保证 $P\mathbf{1}=\mathbf{1}$、谱半径 $1$，不保证其余奇异值为零；$P=\begin{pmatrix}3/4&1/4\\1/2&1/2\end{pmatrix}$ 行随机却满秩（$\det=1/4$），$L\times L$ 单位阵也满秩。logits 秩不超过 $d_k$，但逐元素 softmax 可提高秩（例 3）；“低秩倾向”依赖架构、深度、残差/MLP 与训练数据，不能由行随机或 logits 秩推出。白化也非总有益：它需协方差正定或加正则，会放大低方差噪声方向，高维小样本时直接白化不稳定。

## 前沿与开放问题

- **低秩结构在大模型训练中的再利用。** 2024 年同行评议工作 [GaLore](source:zhao-2024-galore)（ICML 2024 Oral）利用训练梯度的低秩结构做投影以节省优化器显存；它说明低秩近似不仅是静态 PCA/SVD 工具，也可作为训练动力学的结构化假设。开放问题包括梯度何时真的低秩、秩调度与收敛保证、与自适应优化器的交互、跨层/跨规模的鲁棒性；不能把低秩投影当作普遍无损压缩。
- **一般范数与过参数化最小二乘的良性过拟合。** 高维线性回归中最小范数插值器可能训练误差为零而测试误差很小，其行为依赖范数几何与数据分布。2026 年 arXiv 预印本 [Barzilai & Shamir 2026](source:benign-overfit-general-2026) 将分析推广到一般范数与分布，具体阈值与高维外推仍待复核；进一步见 [高维概率与随机矩阵](topic:fnd.math.highdim) 的样本协方差与随机矩阵视角。
- **注意力矩阵的秩与功能。** 纯注意力在无残差/MLP 时可能随深度秩坍塌（[Dong et al. 2021](source:attention-rank-2021)），但实际 Transformer 含残差、MLP、多头与归一化，注意力谱结构与任务性能的因果关系仍无统一定论。随机化最小二乘与草图化（[Woodruff 2014](source:woodruff-sketching)）是另一条大规模计算路线，其误差界同样依赖谱衰减与采样假设。

## 自测与面试追问

1. **推导题：** 从 $L(w)=\frac12\|Aw-b\|_2^2$ 推导正规方程，并解释残差为何与 $\operatorname{col}(A)$ 正交。  
   *要点：* $\nabla L=A^\top(Aw-b)=0$ 得 $A^\top Aw=A^\top b$，等价于 $A^\top r=0$；若 $A$ 列满秩，$A^\top A\succ0$，解唯一。
2. **比较题：** 为什么最小二乘通常用 QR 或 SVD 而非显式解正规方程？何时 SVD 比 QR 更合适？  
   *要点：* 构造 $A^\top A$ 使条件数平方 $\kappa(A)^2$；QR 不平方条件数且 $O(mn^2)$；SVD 额外给出奇异值、数值秩、伪逆与最小范数解，适合秩亏、病态或需要截断/诊断的情形，代价更高。
3. **计算题：** 拟合 $(0,1),(1,2),(2,4)$，求最小二乘与 $\lambda=1$ 岭回归解；若中心化数据 $X_c^\top X_c=\begin{pmatrix}5&3\\3&5\end{pmatrix}$，求第一主成分解释方差比例与秩-1 重构误差。  
   *要点：* 最小二乘 $(5/6,1.5)$；岭回归 $(0.8,19/15)$；PCA 协方差特征值 $8/3,2/3$，第一主成分解释 $80\%$；奇异值平方 $8,2$，秩-1 重构误差平方 $2$，占总 $10$ 的 $20\%$。
4. **分析题：** 有人声称“softmax 行和为 1，所以注意力矩阵必然低秩，可无损压缩”。请评估并给出反例或条件。  
   *要点：* 行随机只给出 $P\mathbf{1}=\mathbf{1}$ 与谱半径 $1$，不保证低秩；$2\times2$ 的 $P=\begin{pmatrix}3/4&1/4\\1/2&1/2\end{pmatrix}$ 满秩，单位阵也满秩。logits 秩 $\le d_k$ 不能推出 softmax 后秩不增（例 3）；低秩倾向需限定架构（如无残差/MLP 的纯注意力）、数据与训练状态，不可据此无损压缩，须实测谱与下游误差。

## 参考资料与覆盖检查

- Gilbert Strang, *Introduction to Linear Algebra*（5th ed., 2016）（[strang-la](source:strang-la)）。
- Lloyd N. Trefethen & David Bau, *Numerical Linear Algebra*（SIAM, 1997）（[trefethen-bau](source:trefethen-bau)）。
- Ashish Vaswani et al., *Attention Is All You Need*（NeurIPS, 2017）（[vaswani-2017](source:vaswani-2017)）。
- Dong et al., *Attention is Not All You Need*（ICML, 2021）（[attention-rank-2021](source:attention-rank-2021)）。
- Jiawei Zhao et al., *GaLore*（ICML 2024 Oral）（[zhao-2024-galore](source:zhao-2024-galore)）；Daniel Barzilai & Ohad Shamir, *Benign Overfitting for General Norms and Distributions*（2026，arXiv 预印本）（[benign-overfit-general-2026](source:benign-overfit-general-2026)）；David P. Woodruff, *Sketching as a Tool for Numerical Linear Algebra*（2014，综述）（[woodruff-sketching](source:woodruff-sketching)）。

**覆盖检查。** 要点① 正规方程与 QR/SVD/伪逆见推导与例 1；② 岭回归、白化与奇异值截断见推导与例 1；③ PCA 谱分解见推导与例 2；④ 缩放、主成分个数与重构误差权衡见推导末段、比较表与误区 4–5；⑤ 注意力行随机与经验性低秩倾向见定义、例 3、误区 6 与前沿，“低秩”明确标为依赖架构与训练状态的经验现象。边界：SVD 与条件数归 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)，范数与半正定归 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)，注意力形状归 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)，机制与架构归 [注意力机制](topic:core.arch.attention)。
