---
uid: fnd.math.linear.eigen-svd
kind: unit
title: 特征值、SVD 与低秩近似
description: 从不变子空间出发理解特征分解与奇异值分解，推导 Eckart–Young 定理、条件数与 PCA 的关系，并用一个可以手算的 2×2 例子检查全部结论。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要特征值与奇异值

假设一个线性层把 768 维向量乘上矩阵 $A\in\mathbb{R}^{m\times n}$。我们通常想追问三件事：这个变换把哪些方向拉长、压扁或旋转？如果把矩阵压缩成更少的参数，最少要保留多少信息？输入有一点测量误差时，输出会放大多少？

特征值回答“哪些方向在变换下保持不变”，奇异值回答“任意矩阵在正交意义下究竟拉伸了多少”。两者合起来给出矩阵的**谱**（spectrum）：它既是最小二乘、主成分分析（PCA）与低秩压缩的数学来源，也是分析注意力矩阵秩行为、梯度传播和数值稳定性的共同语言。本单元结束时，你应能

- 从定义推导对称矩阵的谱定理与任意矩阵的 SVD；
- 证明截断 SVD 是 Frobenius 范数与谱范数下的最优秩-$k$ 近似（Eckart–Young 定理）；
- 解释条件数、数值秩与病态系统，并说明 PCA 为什么等价于中心化数据的低秩近似；
- 辨认“特征值等于奇异值”“SVD 唯一”“小奇异值一定不重要”等常见误解。

先修：[线性代数与矩阵分析](topic:fnd.math.linear) 中的向量空间、内积、范数与正交投影。若对“对称矩阵可正交对角化”还不熟，建议先回到 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)。

## 从几何直觉到严格定义

把矩阵看成线性映射 $A:\mathbb{R}^n\to\mathbb{R}^m$。对单位球面 $S^{n-1}$ 做变换，像集 $A(S^{n-1})$ 是一个椭球（可能退化）；椭球的主轴方向就是左奇异向量，半轴长度就是奇异值。下图给出一个二维例子：输入圆经过 $A$ 后被旋转并沿两个正交方向分别拉伸。**正交变换不改变长度，所有“形变”都可以归结为旋转后的坐标伸缩。**

<figure class="theory-figure">
<svg viewBox="0 0 640 220" role="img" aria-labelledby="svd-title svd-desc" xmlns="http://www.w3.org/2000/svg">
<title id="svd-title">奇异值分解的几何含义</title>
<desc id="svd-desc">左图是单位圆，右图是经过矩阵变换后的椭圆，椭圆两条主轴长度分别为两个奇异值，方向为左右奇异向量。</desc>
<g fill="none" stroke="#8aa0b3" stroke-width="1.5">
<circle cx="110" cy="110" r="70"/>
<line x1="30" y1="110" x2="190" y2="110"/>
<line x1="110" y1="30" x2="110" y2="190"/>
<path d="M415 110 C 415 45, 520 35, 535 110 C 550 185, 445 175, 415 110 Z" stroke="#057465" stroke-width="2.5"/>
<line x1="340" y1="110" x2="590" y2="110"/>
<line x1="450" y1="30" x2="450" y2="190"/>
<line x1="415" y1="110" x2="535" y2="110" stroke="#057465" stroke-width="2"/>
<line x1="450" y1="110" x2="450" y2="42" stroke="#057465" stroke-width="2"/>
</g>
<g fill="#152234" font-size="14" font-family="sans-serif">
<text x="82" y="205">单位圆 ||x||=1</text>
<text x="420" y="205">A(S) 的主轴：σ₁ ≥ σ₂</text>
<text x="548" y="104">σ₁u₁</text>
<text x="458" y="36">σ₂u₂</text>
</g>
<path d="M230 110 H300" stroke="#586779" stroke-width="2" marker-end="url(#arrow)"/>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<text x="238" y="98" fill="#586779" font-size="13" font-family="sans-serif">A</text>
</svg>
<figcaption>

图 1：任何实矩阵都把单位球映成椭球（或退化的椭球）。奇异值是半轴长度，左奇异向量是输出空间中的主轴方向。

</figcaption>
</figure>

**定义（特征值与特征向量）。** 对 $A\in\mathbb{R}^{n\times n}$，若存在非零 $v\in\mathbb{C}^n$ 与 $\lambda\in\mathbb{C}$ 使

$$
Av=\lambda v,
$$

则称 $\lambda$ 为特征值、$v$ 为对应特征向量。特征值是特征多项式 $p_A(\lambda)=\det(\lambda I-A)=0$ 的根，重数按代数重数计。

**定义（正交对角化）。** 若存在正交矩阵 $Q$（$Q^\top Q=I$）与对角矩阵 $\Lambda$ 使 $A=Q\Lambda Q^\top$，称 $A$ 可正交对角化。**谱定理**指出：实矩阵可正交对角化当且仅当它是对称矩阵；此时所有特征值为实数。

**定义（奇异值分解）。** 任意 $A\in\mathbb{R}^{m\times n}$ 可写成

$$
A=U\Sigma V^\top,\qquad
U\in\mathbb{R}^{m\times r},\ V\in\mathbb{R}^{n\times r},\ \Sigma=\operatorname{diag}(\sigma_1,\dots,\sigma_r),
$$

其中 $U^\top U=I_r$、$V^\top V=I_r$，且 $\sigma_1\ge\cdots\ge\sigma_r>0$，$r=\operatorname{rank}(A)$。若补全 $U,V$ 为正交方阵，则在 $\Sigma$ 的对角线补零得到完整形式。奇异值总是非负实数，且 $\sigma_i=\sqrt{\lambda_i(A^\top A)}$。

**假设与记号。** 下文默认真实矩阵、欧氏内积与诱导的谱范数 $\|A\|_2=\sup_{\|x\|_2=1}\|Ax\|_2$；Frobenius 范数 $\|A\|_F=\sqrt{\sum_{ij}A_{ij}^2}$。特征分解存在性依赖代数闭包：实矩阵可能在 $\mathbb{R}$ 上没有足够的特征向量，但 SVD 不需要特征向量实性。

## 推导：从 Gram 矩阵到 SVD

### 1. 对称矩阵为什么可以正交对角化

设 $A=A^\top$。先看 Rayleigh 商

$$
R_A(x)=\frac{x^\top A x}{x^\top x},\qquad x\ne 0.
$$

它在单位球面上连续，故达到最大值 $\lambda_1$，对应单位向量 $v_1$。对任意与 $v_1$ 正交的 $w$，考虑 $x(t)=v_1\cos t+w\sin t$。由 $R_A(x(t))$ 在 $t=0$ 处取最大值，求导得

$$
0=\left.\frac{d}{dt}R_A(x(t))\right|_{t=0}=2w^\top A v_1,
$$

故 $Av_1=\lambda_1 v_1$（因为对正交补中的所有 $w$ 成立）。在 $v_1^\perp$ 上限制 $A$，它仍是 $(n-1)$ 维对称算子；对维数归纳，得到一组标准正交特征向量 $v_1,\dots,v_n$ 与实特征值 $\lambda_1\ge\cdots\ge\lambda_n$。令 $Q=[v_1,\dots,v_n]$，则 $Q^\top A Q=\operatorname{diag}(\lambda_1,\dots,\lambda_n)$。这一步也给出 $A$ 的最大特征值等于 $\max_{\|x\|=1}x^\top Ax$，最小特征值等于 $\min_{\|x\|=1}x^\top Ax$。

### 2. 从 Gram 矩阵构造 SVD

$A^\top A$ 是对称半正定矩阵：$x^\top A^\top A x=\|Ax\|_2^2\ge 0$。由谱定理，存在标准正交 $v_1,\dots,v_n$ 与 $\lambda_1\ge\cdots\ge\lambda_n\ge0$ 使 $A^\top A v_i=\lambda_i v_i$。令 $\sigma_i=\sqrt{\lambda_i}$，只保留 $\sigma_i>0$ 的前 $r$ 个，并定义

$$
u_i=\frac{1}{\sigma_i}Av_i,\qquad i=1,\dots,r.
$$

则

$$
u_i^\top u_j=\frac{1}{\sigma_i\sigma_j}v_i^\top A^\top A v_j
=\frac{\lambda_j}{\sigma_i\sigma_j}v_i^\top v_j=\delta_{ij},
$$

所以 $u_1,\dots,u_r$ 标准正交。对任意 $x=\sum_i c_iv_i$，

$$
Ax=\sum_{i=1}^r c_i\sigma_i u_i=U\Sigma V^\top x,
$$

其中 $V=[v_1,\dots,v_r]$。由于 $\{v_i\}$ 张成行空间，而 $A$ 在 $v_{r+1},\dots,v_n$ 上为零，等式对所有 $x$ 成立，得到 $A=U\Sigma V^\top$。这个构造同时说明：**SVD 的右奇异向量是 $A^\top A$ 的特征向量，左奇异向量由 $u_i=Av_i/\sigma_i$ 得到；当 $m<n$ 或秩亏时，通过补全正交基得到完整形式。**

### 3. Eckart–Young：为什么截断 SVD 是最优低秩近似

对 $1\le k\le r$，定义截断 SVD

$$
A_k=\sum_{i=1}^k\sigma_i u_i v_i^\top.
$$

显然 $\operatorname{rank}(A_k)\le k$。对任意秩不超过 $k$ 的矩阵 $B$，考察子空间 $W=\operatorname{span}\{v_{k+1},\dots,v_n\}$，其维数为 $n-k$。因为 $\operatorname{rank}(B)\le k$，存在非零 $w\in W$ 使 $Bw=0$（线性映射零空间维数至少 $n-k$）。于是

$$
\|A-B\|_2\ge\frac{\|(A-B)w\|_2}{\|w\|_2}
=\frac{\|Aw\|_2}{\|w\|_2}.
$$

而 $w=\sum_{i>k}c_iv_i$，所以

$$
\|Aw\|_2^2=\sum_{i>k}\sigma_i^2 c_i^2\ge \sigma_{k+1}^2\sum_{i>k}c_i^2=\sigma_{k+1}^2\|w\|_2^2,
$$

从而 $\|A-B\|_2\ge\sigma_{k+1}$。另一方面，$A-A_k=\sum_{i>k}\sigma_i u_i v_i^\top$ 的谱范数恰为 $\sigma_{k+1}$，故

$$
\min_{\operatorname{rank}(B)\le k}\|A-B\|_2=\sigma_{k+1}.
$$

同样的论证在 Frobenius 范数下给出 $\min_{\operatorname{rank}(B)\le k}\|A-B\|_F^2=\sum_{i>k}\sigma_i^2$。这就是**Eckart–Young 定理**：截断 SVD 在两种常用范数下同时最优。注意它是固定秩下的全局最优，不意味着任何数据上都应选择该秩——真实数据的噪声、样本量和下游目标决定 $k$。

### 4. 条件数：小奇异值为何会放大误差

设 $A$ 可逆，定义 2-范数条件数

$$
\kappa_2(A)=\|A\|_2\|A^{-1}\|_2=\frac{\sigma_1}{\sigma_n}.
$$

若 $Ax=b$ 且右端扰动为 $\delta b$，则 $A(x+\delta x)=b+\delta b$，故

$$
\frac{\|\delta x\|_2}{\|x\|_2}\le\kappa_2(A)\frac{\|\delta b\|_2}{\|b\|_2}.
$$

对矩阵扰动 $\delta A$ 且 $\kappa_2(A)\|\delta A\|_2/\|A\|_2<1$，有

$$
\frac{\|\delta x\|_2}{\|x\|_2}\le
\frac{\kappa_2(A)}{1-\kappa_2(A)\|\delta A\|_2/\|A\|_2}
\left(\frac{\|\delta A\|_2}{\|A\|_2}+\frac{\|\delta b\|_2}{\|b\|_2}\right).
$$

推导要点是把 $A+\delta A$ 的逆写成 $(I+A^{-1}\delta A)^{-1}A^{-1}$，再用 Neumann 级数 $\|(I+E)^{-1}\|\le1/(1-\|E\|)$。当最小奇异值接近零时，$\kappa$ 可以任意大，输入或舍入误差被显著放大；这与“矩阵接近奇异”是同一件事。数值秩通常以 $\sigma_i>\tau\sigma_1$（例如 $\tau=10^{-6}$ 或与机器精度相关）判定，而不是仅看理论秩。

## 算法、变体与比较：怎么算，代价多大

### 幂迭代与谱信息

若 $A$ 对称且 $|\lambda_1|>|\lambda_2|$，从随机单位向量 $q_0$ 出发重复

$$
q_{t+1}=\frac{Aq_t}{\|Aq_t\|_2}
$$

会收敛到主特征向量；误差按 $|\lambda_2/\lambda_1|$ 衰减。对一般矩阵，对 $A^\top A$ 做幂迭代得到主右奇异向量，再算 $u=Av/\|Av\|$。实际库使用 QR 算法、分治法或 Lanczos/Arnoldi 迭代；Lanczos 只需矩阵-向量乘，适合稀疏或只需前 $k$ 个奇异值的情形。

### 随机化 SVD 的流程

当 $m,n$ 很大且只需前 $k$ 个奇异值时，随机化算法先用高斯随机矩阵 $\Omega\in\mathbb{R}^{n\times(k+p)}$ 采样列空间，再做小规模分解：

```text
输入: A (m×n), 目标秩 k, 过采样 p
1. Ω ~ N(0,1)^(n×(k+p)); Y ← AΩ
2. 对 Y 做 QR: Q ← orth(Y)                  // Q 是 m×(k+p)
3. B ← Q^T A; 对 B 做 SVD: B = Û Σ V^T       // 只需分解小矩阵
4. U ← QÛ; 返回 U[:, :k], Σ[:k], V[:, :k]
```

在随机矩阵谱衰减足够快时，取 $p\approx 10$ 且 $k+p$ 远小于 $\min(m,n)$ 即可得到高精度近似；该流程的复杂度约 $O(mn(k+p)+(m+n)(k+p)^2)$（$k\ll\min(m,n)$ 时约为 $O(mnk+(m+n)k^2)$），而完整稠密 SVD 通常为 $O(mn\min(m,n))$。若谱衰减慢，需要增加 $k+p$ 或采用子空间迭代。

| 方法 | 适用对象 | 主要代价 | 关键性质 |
| --- | --- | --- | --- |
| 特征分解 $A=Q\Lambda Q^{-1}$ | 方阵、可对角化 | $O(n^3)$ | 特征值可为复、可能病态；非对称矩阵需条件数 |
| 对称特征分解 $A=Q\Lambda Q^\top$ | 对称矩阵 | $O(n^3)$ | 实特征值、正交基、数值稳定 |
| 完整 SVD | 任意矩阵 | $O(mn\min(m,n))$ | 全局最优低秩近似、条件数 |
| 截断/随机化 SVD | 只需前 $k$ 个 | 近似 $O(mnk+(m+n)k^2)$（$k\ll\min(m,n)$） | 依赖谱衰减与过采样；可流式/分块 |
| QR 分解 | 最小二乘、正交化 | $O(mn^2)$ | 不显式构造正规方程，稳定性优于 $A^\top A$ |

## 手算示例：一个 2×2 对称矩阵

取

$$
A=\begin{pmatrix}3&1\\1&3\end{pmatrix}.
$$

**特征分解。** 特征多项式 $\det(A-\lambda I)=(3-\lambda)^2-1=(\lambda-4)(\lambda-2)$，故 $\lambda_1=4,\lambda_2=2$。解 $(A-4I)v=0$ 得 $v_1\propto(1,1)$；解 $(A-2I)v=0$ 得 $v_2\propto(1,-1)$。归一化得

$$
Q=\frac{1}{\sqrt2}\begin{pmatrix}1&1\\1&-1\end{pmatrix},\qquad
\Lambda=\begin{pmatrix}4&0\\0&2\end{pmatrix},\qquad
A=Q\Lambda Q^\top.
$$

**SVD。** 因为 $A$ 对称半正定，奇异值就是特征值：$\sigma_1=4,\sigma_2=2$，可取 $U=V=Q$。直接验证 $A^\top A=A^2=Q\Lambda^2Q^\top$，特征值为 $16,4$，开方得 $4,2$。

**秩-1 近似。** 由 Eckart–Young，

$$
A_1=\sigma_1u_1v_1^\top
=4\cdot\frac12\begin{pmatrix}1&1\\1&1\end{pmatrix}
=\begin{pmatrix}2&2\\2&2\end{pmatrix}.
$$

误差 $A-A_1=\begin{pmatrix}1&-1\\-1&1\end{pmatrix}$ 的奇异值为 $2,0$，谱范数为 $2=\sigma_2$，Frobenius 范数为 $\sqrt2=\sqrt{\sigma_2^2}$，与定理一致。若把 $A$ 视为某二维特征的协方差矩阵（至少需要 3 个样本才能满秩），第一主成分解释了 $4/(4+2)=2/3$ 的方差；初始总能量 $\|A\|_F^2=20$，秩-1 近似保留 $16/20=80\%$，丢掉 $20\%$。

**条件数。** $\kappa_2(A)=4/2=2$。若把矩阵换成 $A_\varepsilon=\begin{pmatrix}3&1\\1&1/3+\varepsilon\end{pmatrix}$，当 $\varepsilon\to0^+$ 时两列趋于成比例、最小特征值趋于 $0$，$\kappa$ 发散；这也解释了为什么在共线性数据上求逆会不稳定。

## PCA、注意力矩阵与低秩结构

**PCA 是中心化数据的 SVD。** 设 $X\in\mathbb{R}^{n\times d}$ 的每列均值为零，协方差 $C=\frac{1}{n-1}X^\top X$。对 $X$ 做 SVD：$X=U\Sigma V^\top$，则 $C=V\frac{\Sigma^2}{n-1}V^\top$。主成分方向是 $V$ 的列，第 $i$ 个主成分的方差为 $\sigma_i^2/(n-1)$，前 $k$ 个主成分的重构误差是 $\sum_{i>k}\sigma_i^2/(n-1)$。所以 PCA 既“最大化投影方差”，也“最小化秩-$k$ 重构误差”，二者由同一个谱分解统一。实践中应先中心化，是否标准化取决于量纲；不缩放会让数值大的特征支配第一主成分。

**注意力的低秩倾向。** 单头注意力权重 $P=\operatorname{softmax}(QK^\top/\sqrt{d})$ 的每一行非负且和为 1，因而是行随机矩阵，最大奇异值至少为 1（Perron 向量），而其余奇异值刻画了行之间的差异。当多头输出近似常数或权重矩阵趋于秩一时，表示会“秩坍塌”；在没有残差与 MLP 的纯注意力堆叠中，行间差异可能随深度指数衰减（[Dong et al., 2021](source:attention-rank-2021)）。另一方面，LoRA 等工作显式假设微调增量是低秩矩阵 $\Delta W=BA$（[Hu et al., 2021](source:lora-2021)），用截断子空间替代全参数更新。两类现象都提醒我们：奇异值谱不仅是数学对象，也是理解模型容量与失效模式的诊断量。但要注意，**秩低不等于无用**——注意力矩阵的秩与其计算功能之间没有简单的单调关系，需结合具体任务分析。

## 误区、反例与边界

1. **“特征值就是奇异值。”** 只有对称半正定矩阵才成立。例如 $A=\begin{pmatrix}0&1\\0&0\end{pmatrix}$ 的特征值全为 0，但奇异值是 1 和 0。非对称矩阵的复特征值、非正交特征向量与大的瞬态增长都不能由奇异值直接推出。
2. **“所有矩阵都能特征分解。”** $A=\begin{pmatrix}0&1\\0&0\end{pmatrix}$ 只有一个线性无关的特征向量，不可对角化；它仍有完整的 SVD。若 $A$ 可逆且可对角化，$A=Q\Lambda Q^{-1}$ 中的 $Q$ 也未必正交；特征向量条件数大时，特征值对扰动极敏感。
3. **“SVD 是唯一的。”** 奇异值唯一，但当奇异值相等时对应奇异子空间可旋转；单独的特征向量至多差一个符号。算法输出的符号不稳定并不表示分解错误。
4. **“奇异值小就可以丢掉。”** 截断误差的界由 $\sigma_{k+1}$ 给出，但若后续任务关心的是小奇异值方向上的细粒度差异（如长尾类别、异常检测），丢掉它们可能恰好删除关键信号。低秩近似的目标函数必须与下游任务对齐。
5. **“条件数只看行列式。”** $\det(A)$ 小可能来自整体缩放，也可能来自一个极小的奇异值；条件数直接衡量各向异性，并且对矩阵逆的扰动分析更重要。
6. **“PCA 不需要中心化/缩放。”** 未中心化时第一主成分会被均值方向主导；量纲不同且不标准化时，方差大的特征会主导投影，解释应谨慎。

## 前沿与开放问题

- **随机化与流式线性代数**：随机化 SVD、草图（sketching）与子空间嵌入把大规模矩阵分解的成本从立方降到近线性，是推荐、检索与神经网络训练的基础工具；其误差界依赖谱衰减，实际数据常呈重尾，稳健变体仍是研究热点。
- **谱视角理解深度学习**：神经网络的权重与激活协方差谱、注意力矩阵的秩演化、以及 LoRA 等低秩适配器都依赖奇异值分析；2026 年的代数谱曲线工作把随机矩阵谱方法用于深度学习理论（[Free Decompression, 2026](source:free-decompression-2026)，NeurIPS 2026），LoRA 方向则出现把自然梯度与低秩初始化合并的闭式构造（[NG-LoRA, 2026](source:ng-lora-2026)，KDD 2027 接收）；如何把谱量与实际泛化或能力变化建立因果关系，仍缺乏定论。
- **非凸与张量分解**：矩阵 SVD 的最优性来自 Eckart–Young，而 CP/Tucker 张量分解一般没有同样简洁的全局最优保证；Transformer 中的高阶张量运算（多头、批量）如何利用谱理论分析仍是开放方向。
- **数值与低精度**：在 FP16/BF16 与量化训练中，条件数、奇异值动态范围与舍入误差的相互作用直接影响稳定性和可复现性；需要面向实际硬件的误差分析，而不仅是精确算术下的定理。

## 自测与面试追问

1. **概念题**：为什么对称矩阵的特征值一定是实数，而一般实矩阵可能只有复特征值？请用 Rayleigh 商或反例回答。  
   *提示*：对称矩阵的 Rayleigh 商为实数；旋转矩阵 $\begin{pmatrix}0&-1\\1&0\end{pmatrix}$ 的特征值为 $\pm i$。
2. **推导题**：证明对任意秩不超过 $k$ 的矩阵 $B$，$\|A-B\|_2\ge\sigma_{k+1}$，并说明等号何时成立。  
   *提示*：取 $B$ 的零空间中与 $v_{k+1},\dots,v_n$ 张成子空间相交的非零向量；$A_k$ 达到等号。
3. **应用题**：数据矩阵 $X$ 的奇异值为 $[10,5,1,0.1]$，若用秩-2 近似，Frobenius 重构误差是多少？若任务只关心最小奇异值方向上的异常，这个近似是否合适？  
   *提示*：误差平方和为 $1^2+0.1^2$，即 $\sqrt{1.01}$；秩-2 丢弃了最小方向，异常检测需评估该方向是否承载信号。
4. **面试追问**：为什么最小二乘通常用 QR 或 SVD 而不是直接解 $A^\top A\hat x=A^\top b$？  
   *要点*：构造正规方程会使条件数平方 $\kappa(A^\top A)=\kappa(A)^2$；QR 直接作用于 $A$，SVD 还能识别数值秩与最小范数解。
5. **设计题**：在 LoRA 中，为什么可以把权重更新限制为 $BA$ 的乘积而不直接训练全矩阵？这依赖什么假设，何时会失效？  
   *要点*：低秩增量假设、任务适配的自由度低于预训练参数、可训练参数量下降；若任务需要改变全空间的高秩方向或秩下界估计错误，低秩假设会限制性能。

## 参考资料与覆盖检查

- Gilbert Strang, *Introduction to Linear Algebra*（5th ed., 2016）：特征值、正交对角化与 SVD 的几何讲解（[strang-la](source:strang-la)）。
- Lloyd N. Trefethen & David Bau, *Numerical Linear Algebra*（SIAM, 1997）：QR、SVD、条件数与随机化算法的数值视角（[trefethen-bau](source:trefethen-bau)）。
- Roman Vershynin, *High-Dimensional Probability*（2018）：经验协方差与谱分布的进一步阅读（[vershynin-hdp](source:vershynin-hdp)）。
- Dong et al., *Attention is Not All You Need*（ICML 2021）：注意力秩坍塌现象（[attention-rank-2021](source:attention-rank-2021)）。
- Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models*（ICLR 2022）：低秩适配假设（[lora-2021](source:lora-2021)）。

**覆盖检查。** 本单元对应要点：① 对称矩阵正交对角化与谱定理——见“推导 1”；② SVD 形式与左右奇异向量——见“定义”与“推导 2”；③ Eckart–Young 定理与最优低秩近似——见“推导 3”和手算示例；④ 条件数、数值秩与病态系统——见“推导 4”与误区 2、4。请同时完成 [线性代数与矩阵分析](topic:fnd.math.linear) 模块中的其余单元，并用 [高维概率与随机矩阵](topic:fnd.math.highdim) 中的经验谱分布继续延伸。
