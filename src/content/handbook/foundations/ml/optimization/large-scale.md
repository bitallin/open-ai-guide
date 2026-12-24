---
uid: fnd.ml.optimization.large-scale
kind: unit
title: 大规模优化器：二阶近似与 LLM 优化器
description: 比较 L-BFGS、高斯牛顿与 K-FAC、Shampoo、Adafactor、Lion、Muon 与 GaLore 近似了什么曲率或统计量，并给出内存、通信、复杂度与 2024–2026 证据边界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么大规模训练需要近似二阶信息

在 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 中，条件数 $\kappa$ 决定了梯度法需要多少步；在 [动量、自适应学习率与 Adam/AdamW](unit:fnd.ml.optimization.adaptive-methods) 中，Adam 用逐坐标历史二阶矩近似曲率，AdamW 把权重衰减解耦。但当参数量达到数十亿甚至万亿时，会同时遇到三个硬约束：

1. **内存**：完整 Hessian 或 Fisher 矩阵需要 $O(d^2)$ 存储，对 $d=10^9$ 根本不可行；即使 Adam 的 $m,v$ 状态也要 $2d$ 个标量，在混合精度与分布式优化器中占据大量显存与通信。
2. **计算与通信**：每步多一次 $O(d^2)$ 或 $O(d^3)$ 的矩阵运算不现实；二阶统计量还要跨设备聚合、同步并保持数值稳定。
3. **统计确定性**：LLM 预训练使用 mini-batch 随机梯度，曲率估计本身含噪、随训练阶段变化；精确二次模型只在局部小邻域有效，全局牛顿法会因噪声与负曲率而失效。

于是大规模优化器的核心问题变成：**在明确的资源预算下，用什么样的低秩、对角、块对角、Kronecker 或正交化结构去近似“预条件矩阵”，使得每步更新在数值上稳定、在统计上有效？** 这比记住优化器名字更重要。本单元结束时，你应能：

- 写出拟牛顿的割线条件、BFGS 更新与 L-BFGS 两循环算法，说明有限内存从何而来以及随机梯度下为何难用；
- 推导 Gauss-Newton/Fisher 预条件，解释 K-FAC 的 Kronecker 分解、独立假设与内存/计算代价；
- 说明 Shampoo 的行/列预条件、Adafactor 的因式分解二阶矩及两者的复杂度差异；
- 写出 Lion 与 Muon 的符号/正交化更新，区分它们近似的是动量方向、矩阵谱还是曲率，并说明其证据边界；
- 解释 GaLore 的低秩梯度投影如何降低优化器状态内存，以及它与 K-FAC、Shampoo 在“近似对象”上的本质区别；
- 在内存、通信、收敛、调参难度和证据强度之间做出有条件的取舍，避免把预印本结果当成普遍定律。

**与相邻主题的边界。** 本单元只讨论近似算法与数学原理；ZeRO/FSDP、张量/流水并行、通信重叠、激活检查点等系统实现属于系统工程与 [预训练优化](topic:core.pretrain.optim)；学习率预热、调度、批量与混合精度的训练配方属于 [深度学习训练实践](topic:fnd.dl.training) 与 [预训练优化](topic:core.pretrain.optim)；AdamW 本身的推导已在 [动量、自适应学习率与 Adam/AdamW](unit:fnd.ml.optimization.adaptive-methods) 完成，这里只把它作为基线和近似层次的一环。

先修是 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 的谱分解与截断 SVD、[矩阵微积分与自动微分](unit:fnd.math.linear.matrix-calculus) 的 Kronecker 积与 vec 恒等式，以及 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 的条件数视角。若想理解自然梯度的信息几何来源，可回看 [信息几何](unit:fnd.math.information.geometry)。

直觉上，不同优化器的差别可以看成**它们对“我应该用多大的矩阵去乘梯度”这件事的回答不同**：Adam 只给每个坐标一个标量缩放；K-FAC 认为一层内的参数曲率可以分解为“输入方向 × 输出梯度方向”的 Kronecker 积；Shampoo 对矩阵左右两侧分别做二阶矩预条件；Muon 不估计曲率，而是把动量矩阵“白化”为正交矩阵；GaLore 则承认梯度可能低秩，把 Adam 状态搬到低秩子空间。直觉的边界是：所有这些近似都在随机、非凸、有噪声的目标上使用，近似误差、状态估计偏差与数值误差会叠加，资源节省也未必转化为墙钟加速。

<figure class="theory-figure">
<svg viewBox="0 0 720 240" role="img" aria-labelledby="curv-title curv-desc" xmlns="http://www.w3.org/2000/svg">
<title id="curv-title">二阶预条件近似的层次</title>
<desc id="curv-desc">左侧为完整 Hessian 或 Fisher 的大矩阵；中间为逐层块对角近似；右侧为 K-FAC 的 Kronecker 因子 G 与 A，由两个小矩阵的 Kronecker 积近似一个层块；下方为 Adam 的对角缩放与 GD 的无预条件。</desc>
<defs><marker id="cv-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<text x="14" y="24" fill="#586779">内存与计算从 O(d²)–O(d³) 逐步降到 O(d)–O(r²)</text>
<g stroke="#8a6d3b" fill="#f7f3ec">
<rect x="16" y="42" width="180" height="150" rx="4"/><line x1="76" y1="42" x2="76" y2="192"/><line x1="136" y1="42" x2="136" y2="192"/><line x1="16" y1="102" x2="196" y2="102"/><line x1="16" y1="162" x2="196" y2="162"/>
</g>
<text x="106" y="218" text-anchor="middle">完整 Hessian/Fisher：O(d²) 内存</text>
<g stroke="#057465" fill="#eef4f1">
<rect x="262" y="42" width="180" height="150" rx="4"/><rect x="272" y="52" width="42" height="42"/><rect x="330" y="52" width="42" height="42"/><rect x="388" y="52" width="42" height="42"/><rect x="272" y="110" width="42" height="42"/><rect x="330" y="110" width="42" height="42"/><rect x="388" y="110" width="42" height="42"/>
</g>
<text x="352" y="218" text-anchor="middle">逐层块对角：每层仍可能 O(m²n²)</text>
<g stroke="#057465" fill="#eef4f1">
<rect x="530" y="42" width="62" height="62" rx="4"/><rect x="620" y="42" width="62" height="62" rx="4"/>
</g>
<text x="561" y="78" text-anchor="middle">G (m×m)</text><text x="651" y="78" text-anchor="middle">A (n×n)</text>
<text x="606" y="130" text-anchor="middle">F ≈ G ⊗ A</text>
<text x="606" y="150" text-anchor="middle">逆 = G⁻¹ ⊗ A⁻¹</text>
<text x="606" y="218" text-anchor="middle">K-FAC：O(m²+n²) 状态</text>
<path d="M208 118 H254" stroke="#586779" stroke-width="1.6" marker-end="url(#cv-arrow)"/>
<path d="M454 118 H520" stroke="#586779" stroke-width="1.6" marker-end="url(#cv-arrow)"/>
<text x="16" y="236" fill="#586779">再往下：Shampoo 行/列因子 · Adafactor 行/列和 · Adam 对角 · Lion 符号动量 · Muon 正交化 · GaLore 低秩子空间</text>
</g>
</svg>
<figcaption>

图 1：二阶预条件的近似层次。越靠左信息越完整但内存/计算越昂贵；越靠右越依赖结构假设（层间块对角、输入与输出梯度独立、梯度低秩等）。选择优化器本质上是在这些假设与资源之间做取舍。

</figcaption>
</figure>

## 符号、假设与近似层次

设参数向量 $\theta\in\mathbb R^d$，目标 $F(\theta)$（经验风险或期望风险），梯度 $g=\nabla F$，Hessian $H=\nabla^2F$。在 $\theta$ 附近做二阶展开：

$$
F(\theta+\Delta)\approx F(\theta)+g^\top\Delta+\frac12\Delta^\top H\Delta.
\tag{1}
$$

若 $H\succ0$ 且可逆，**Newton 步**为
$$
\Delta_{\text{N}}= -H^{-1}g,
\tag{2}
$$
它使二次模型取最小，并在局部二次收敛；若 $H$ 有负特征值或不定，需要修正（加阻尼、截断负曲率等）。**预条件梯度法**用正定矩阵 $P\approx H^{-1}$ 替代精确逆：
$$
\theta_{t+1}=\theta_t-\eta P_t g_t.
\tag{3}
$$
所有本单元的优化器都可写成或解释为式 (3) 的某种近似，或直接对梯度方向做非欧几里得投影（如 Muon 的谱范数几何）。

**Fisher 信息与自然梯度。** 对概率模型 $p_\theta(y\mid x)$ 与负对数似然损失 $\ell=-\log p_\theta(y\mid x)$，Fisher 信息矩阵定义为
$$
F(\theta)=\mathbb E_{x,y\sim p_\theta}\bigl[\nabla_\theta\ell\,\nabla_\theta\ell^\top\bigr]\succeq0.
\tag{4}
$$
在正则条件下，Fisher 等于对数似然的 Hessian 期望；它也是参数空间中的黎曼度量（信息几何）。**自然梯度**定义为 $F^{-1}g$，其优点是参数重参数化下的不变性（Amari 的开创性工作，[Amari，1998](source:amari-1998-ng)；综述见 [Martens，2020](source:martens-2020-natural-gradient)）。实践中用经验 Fisher 或广义 Gauss-Newton 代替期望，并加阻尼 $\lambda I$ 保证正定。

**Gauss-Newton。** 对最小二乘 $F(\theta)=\frac12\|r(\theta)\|_2^2$，设 $J=\partial r/\partial\theta$，则
$$
H=J^\top J+\sum_i r_i(\theta)\nabla^2r_i(\theta),\qquad
H_{\text{GN}}=J^\top J\succeq0.
\tag{5}
$$
高斯牛顿丢弃含残差二阶导数的项，用半正定、常有更好结构 $J^\top J$ 的矩阵作为近似；在残差小或模型近似线性时与 Hessian 接近。对分类/自回归模型的交叉熵损失，Fisher 与广义 Gauss-Newton 有相同形式。

**近似层次。** 从完整到最粗，可以用下表理解本单元各方法：

| 近似对象 | 预条件形式 | 代表方法 | 近似了什么假设 | 状态量级（单层 $m\times n$ 权重） |
| --- | --- | --- | --- | --- |
| 完整 Hessian $H$ | $H^{-1}g$ | Newton | 二阶可微、局部凸、$H\succ0$ | $O(m^2n^2)$ 以整个模型计 $O(d^2)$ |
| Fisher/广义 Gauss-Newton | $F^{-1}g$ | 自然梯度、K-FAC | 概率模型损失、Fisher 近似曲率 | $O(d^2)$（K-FAC 降到 Kronecker 因子） |
| 块对角按层 | 每层块 $F_\ell^{-1}$ | K-FAC 分块 | 层间近似独立 | 每层块 $O(m^2n^2)$（整个模型仍大） |
| Kronecker 因子 | $A^{-1}\otimes G^{-1}$ | K-FAC | 输入激活与输出梯度独立；层内块对角 | $O(m^2+n^2)$ |
| 行/列二阶矩 | $L^{-1/4}\otimes R^{-1/4}$ | Shampoo | 矩阵梯度的行、列方向可分解预条件；累积平方 | $O(m^2+n^2)$ |
| 行/列和因子 | $r_i c_j/\sum_k r_k$ | Adafactor | 二阶矩矩阵近似秩一（因子化） | $O(m+n)$ |
| 逐坐标对角 | $\operatorname{diag}(1/\sqrt{v})$ | AdaGrad/RMSProp/Adam | 坐标独立；历史二阶矩估计 | $O(mn)$（Adam 状态 $2mn$） |
| 一阶动量符号 | $\operatorname{sign}(c_t)$ | Lion | 只保留方向与历史平滑；丢弃幅值 | $O(mn)$ |
| 动量矩阵正交化 | $U V^\top$（极化因子） | Muon | 用谱范数几何处理矩阵更新；不估计 Hessian | $O(mn)$（仅动量） |
| 低秩子空间 | $P\tilde GQ^\top$，Adam 状态在 $r\times r$ | GaLore | 梯度矩阵近似低秩；周期投影 | $O(r^2)$ 状态 + 投影矩阵 $O(r(m+n))$ |

## 拟牛顿、BFGS 与 L-BFGS

### 1. 割线条件与 BFGS 更新

拟牛顿法不显式求 Hessian，而通过迭代中的梯度差与参数差构造近似。记
$$
s_k=\theta_{k+1}-\theta_k,\qquad y_k=g_{k+1}-g_k.
$$
若二次模型在两点间匹配梯度变化，则近似 Hessian $B_{k+1}$ 应满足**割线条件**
$$
B_{k+1}s_k=y_k.
\tag{6}
$$
BFGS 在“对 $B_k$ 做最小秩修正、保持对称正定”的要求下得到更新：
$$
B_{k+1}=B_k-\frac{B_ks_ks_k^\top B_k}{s_k^\top B_k s_k}
+\frac{y_ky_k^\top}{y_k^\top s_k}.
\tag{7}
$$
只要 $s_k^\top y_k>0$（曲率条件；在凸目标上自然成立，非凸时需线搜索保证），且 $B_k\succ0$，则 $B_{k+1}\succ0$。对式 (7) 用 Sherman–Morrison 公式可得到直接更新近似逆 $H_k=B_k^{-1}$ 的 BFGS 公式：
$$
H_{k+1}=\Bigl(I-\rho_k s_k y_k^\top\Bigr)H_k
\Bigl(I-\rho_k y_k s_k^\top\Bigr)+\rho_k s_k s_k^\top,
\qquad \rho_k=\frac{1}{y_k^\top s_k}.
\tag{8}
$$
该公式的推导直接来自 $B_{k+1}$ 的两秩更新与矩阵逆引理；每一步需要 $O(d^2)$ 存储与 $O(d^2)$ 运算（稠密情形），对 $d$ 很大不可行。

### 2. L-BFGS：有限历史与两循环递归

L-BFGS 不保存 $B_k$ 或 $H_k$，而保存最近 $m$ 对 $(s_i,y_i)$（$m$ 通常取 5–20）。它把 $H_k$ 初始化为 $\gamma_k I$（常取 $\gamma_k=(s_{k-1}^\top y_{k-1})/(y_{k-1}^\top y_{k-1})$），然后用两次循环计算 $H_kg_k$：

```text
输入: 当前梯度 g_k, 历史对 {(s_i, y_i)}_{i=k-m}^{k-1}, 历史长度 m, 初始缩放 γ_k > 0
集合 ρ_i ← 1/(y_i^T s_i)                      // 曲率条件需 y_i^T s_i > 0
q ← g_k
for i = k−1 down to k−m:                      // 第一次循环
    α_i ← ρ_i (s_i^T q)
    q ← q − α_i y_i
r ← γ_k q                                      // 用 H_0 = γ_k I
for i = k−m up to k−1:                        // 第二次循环
    β ← ρ_i (y_i^T r)
    r ← r + s_i (α_i − β)
返回 d_k = −r                                  // 近似 −H_k g_k
```

每步只需保存 $2m$ 个长度为 $d$ 的向量，时间 $O(md)$，内存 $O(md)$。若需要线搜索，还需多次函数/梯度求值（通常每步 1–2 次严格线搜索或 Wolfe 条件），总代价高于固定步长 SGD。BFGS/L-BFGS 在确定性、凸、中小规模问题上很有竞争力；在大批量随机训练中，mini-batch 噪声使 $s_k,y_k$ 的割线关系被噪声破坏，曲率条件 $s_k^\top y_k>0$ 可能不成立、线搜索代价高且不稳定，因此 LLM 预训练很少直接使用 L-BFGS。工程中 L-BFGS 更多出现在科学计算、全批量或大子集确定性优化、以及某些全参数微调实验里。随机拟牛顿的稳定化（如阻尼、批量选择、方差缩减）仍是研究话题。

## 高斯牛顿、自然梯度与 K-FAC

### 1. 从 Gauss-Newton 到 K-FAC 的推导

考虑一层线性变换 $W\in\mathbb R^{m\times n}$，输入激活 $a\in\mathbb R^n$，预激活 $s=Wa\in\mathbb R^m$，设损失对 $s$ 的梯度为 $\delta\in\mathbb R^m$。则对 $W$ 的梯度为秩一矩阵
$$
G_W=\frac{\partial \ell}{\partial W}=\delta a^\top.
$$
按列优先 vec：$\operatorname{vec}(G_W)=\operatorname{vec}(\delta a^\top)=a\otimes\delta$。广义 Gauss-Newton/Fisher 对该层权重梯度的协方差（在样本上取期望）为
$$
F_W=\mathbb E\bigl[\operatorname{vec}(G_W)\operatorname{vec}(G_W)^\top\bigr]
=\mathbb E\bigl[(a\otimes\delta)(a\otimes\delta)^\top\bigr].
\tag{9}
$$
K-FAC 的核心**独立假设**是 $a$ 与 $\delta$ 在给定层上近似独立（也忽略均值），于是
$$
F_W\approx \mathbb E[aa^\top]\otimes\mathbb E[\delta\delta^\top]=A\otimes G,
\tag{10}
$$
其中 $A=\mathbb E[aa^\top]\in\mathbb R^{n\times n}$ 是输入协方差，$G=\mathbb E[\delta\delta^\top]\in\mathbb R^{m\times m}$ 是输出梯度协方差。Kronecker 积满足 $(A\otimes G)^{-1}=A^{-1}\otimes G^{-1}$，并且
$$
(A^{-1}\otimes G^{-1})\operatorname{vec}(\delta a^\top)
=\operatorname{vec}(G^{-1}\delta a^\top A^{-1})
$$
（因为 $A,G$ 对称），所以该层的自然梯度步可在矩阵形式下写成
$$
\Delta W=-\eta\,G^{-1}\nabla_W\mathcal L\,A^{-1}
\quad\text{（实现中常加阻尼 }(A+\lambda I)^{-1},(G+\lambda I)^{-1}\text{）}.
\tag{11}
$$
这就是 K-FAC（Kronecker-factored Approximate Curvature）的更新（[Martens & Grosse，2015](source:martens-grosse-2015-kfac)）。K-FAC 在整网层面按层做块对角，并对每层使用式 (10)；实际实现用滑动平均估计 $A,G$、周期更新逆/特征分解，并加入阻尼与学习率调度。

**代价与假设。**
- 存储：每层存 $A$（$n\times n$）与 $G$（$m\times m$），而不是整个 $mn\times mn$ 块；对 Transformer 的大型矩阵，$m^2+n^2$ 仍可能很大，但远小于 $m^2n^2$。
- 计算：每步或每隔若干步求 $A^{-1},G^{-1}$（特征分解 $O(n^3+m^3)$），再用两次矩阵乘法得到预条件方向 $O(m^2n+mn^2)$；可以通过特征分解缓存与周期性刷新降低摊销成本。
- 假设：独立假设 $a\perp\delta$、层间块对角、损失对应的 Fisher/广义 Gauss-Newton、梯度均值为零等通常在真实网络与有限样本下不精确成立；阻尼与 EMA 是对近似误差的工程补偿。它也不是完整二阶方法，不保证每步下降或全局收敛。

**手算视角**见下文：给定 $A,G$ 与梯度矩阵，计算 $G^{-1}SA^{-1}$ 只需两个小矩阵逆与两次乘法，而完整 Fisher 需要 16 个元素的块逆。

## Shampoo、Adafactor 与矩阵预条件

### 1. Shampoo：左右行/列二阶矩

Shampoo 处理矩阵或张量参数（[Gupta 等，2018](source:shampoo-2018)）。对权重矩阵 $W\in\mathbb R^{m\times n}$，第 $t$ 步梯度为 $G_t\in\mathbb R^{m\times n}$，维护两个累积矩阵
$$
L_t=\epsilon I_m+\sum_{\tau=1}^{t}G_\tau G_\tau^\top\in\mathbb R^{m\times m},
\qquad
R_t=\epsilon I_n+\sum_{\tau=1}^{t}G_\tau^\top G_\tau\in\mathbb R^{n\times n}.
\tag{12}
$$
更新使用
$$
W_{t+1}=W_t-\eta\,L_t^{-1/4}G_tR_t^{-1/4}
\tag{13}
$$
（具体实现可调整幂次与刷新频率，关键是左右各乘一个$m\times m$、$n\times n$ 的逆幂矩阵）。为什么是 $1/4$ 次幂？对秩一梯度 $G=\delta a^\top$，有
$$
GG^\top=\|a\|^2\delta\delta^\top,\quad
G^\top G=\|\delta\|^2aa^\top,
$$
而完整二阶矩（按 vec）为 $(aa^\top)\otimes(\delta\delta^\top)$ 的缩放；它等于 $L_t^{1/2}\otimes R_t^{1/2}$ 的适当缩放。因此完整矩阵 AdaGrad 的 $H^{-1/2}$ 近似为 $L_t^{-1/4}\otimes R_t^{-1/4}$，对应式 (13)。这也说明 Shampoo 是“把矩阵每一侧当作向量做 AdaGrad 式预条件”，不是显式估计 Hessian。

**复杂度。** 存储 $L_t,R_t$ 需 $O(m^2+n^2)$；每步计算左右预条件（如果缓存逆平方根）需要 $O(m^2n+mn^2)$；周期性计算 $L^{-1/4},R^{-1/4}$ 需要特征分解 $O(m^3+n^3)$（可在 $T$ 步刷新一次摊销）。对高维张量，可对每个模式（mode）展开并施加相应的模式预条件矩阵。相比 Adam 的 $O(mn)$ 状态，Shampoo 在大层上内存与计算都显著增加；其优势是有时更少的迭代步数/更好的条件数处理，但**墙钟时间取决于具体形状、硬件与刷新频率**，并非无条件更快。原始论文报告了在卷积/循环网络上的加速与理论遗憾界；在大模型上，实际使需要与分布式切分、通信和数值稳定性共同设计（系统细节归 [预训练优化](topic:core.pretrain.optim)）。

### 2. Adafactor：因子化二阶矩

Adafactor 面向“Adam 状态内存 $2mn$ 太大”的问题（[Shazeer & Stern，2018](source:adafactor-2018)）。对矩阵参数 $W\in\mathbb R^{m\times n}$，Adam 需要完整 $v_{ij}$；Adafactor 假设二阶矩矩阵近似秩一，只存行和与列和向量：

设 $g_{ij}^{(t)}$ 为梯度，定义（带时间依赖衰减 $\beta_{2t}=1-t^{-c}$，$c\approx0.8$）
$$
r_i^{(t)}=\beta_{2t}r_i^{(t-1)}+(1-\beta_{2t})\sum_{j=1}^n g_{ij}^{(t)2},\qquad
c_j^{(t)}=\beta_{2t}c_j^{(t-1)}+(1-\beta_{2t})\sum_{i=1}^m g_{ij}^{(t)2},
$$
以及因子化估计
$$
\hat v_{ij}^{(t)}=\frac{r_i^{(t)}c_j^{(t)}}{\sum_{k=1}^m r_k^{(t)}},\qquad
\hat U_{ij}^{(t)}=\frac{g_{ij}^{(t)}}{\sqrt{\hat v_{ij}^{(t)}}}.
\tag{14}
$$
式 (14) 的构造对秩一矩阵 $G=ab^\top$ 是**精确**的：此时
$$
\sum_j g_{ij}^2=a_i^2\|b\|^2=:r_i,\qquad
\sum_i g_{ij}^2=b_j^2\|a\|^2=:c_j,
$$
于是 $r_ic_j/\sum_kr_k=a_i^2b_j^2=g_{ij}^2$。对一般满秩梯度，它是把二阶矩压成“行能量 × 列能量”的秩一近似。Adafactor 再用 $\hat U$ 的 RMS 做相对步长归一化并裁剪每步更新幅度，以保持与 Adam 相近的有效步长；可选使用一阶动量，但不是默认必须。原始论文没有完整 Adam 式的偏差修正，而用 $\beta_{2t}$ 的升温安排与相对步长控制早期行为。状态从 $O(mn)$ 降到 $O(m+n)$，每步主要代价是 $O(mn)$ 的梯度平方与行列归约，与参数同阶；对大矩阵非常有利。代价是：当梯度的行/列不独立或二阶矩矩阵不是近似秩一时，因子化估计会有偏，行为可能与 Adam 不同；学习率、$\epsilon$、裁剪与动量需要重新调参。

## Lion、Muon 与符号/正交化更新

### 1. Lion：只保留一阶动量的符号更新

Lion 由程序搜索发现，其更新（[Chen 等，2023](source:lion-2023)，ICML 2023）可写成
$$
c_t=\beta_1 m_{t-1}+(1-\beta_1)g_t,\qquad
\theta_t=\theta_{t-1}-\eta_t\bigl(\operatorname{sign}(c_t)+\lambda\theta_{t-1}\bigr),
$$
$$
m_t=\beta_2 m_{t-1}+(1-\beta_2)g_t.
\tag{15}
$$
注意两处动量系数不同：$\beta_1$（如 0.9）用于构造当前更新方向 $c_t$，$\beta_2$（如 0.99）用于更新状态 $m_t$。与 Adam 相比，Lion 只维护一个一阶动量状态 $m_t$（内存约为 Adam 的一半），不做逐坐标二阶矩归一化，也不做偏差修正；它把每步方向压缩为每个坐标的 $\pm1$，再通过解耦权重衰减 $\lambda\theta$ 控制收缩。符号函数使更新对梯度幅值不敏感，因此**学习率与权重衰减需要按比例重新标定**：论文建议 Lion 使用比 AdamW 更小的学习率与更大的权重衰减；直接沿用 AdamW 超参会表现不佳。

Lion 的直觉是：一阶动量已经提供了历史方向信息，逐坐标二阶矩并非必要；符号化使每个坐标每步走固定距离，类似于“归一化 SGD 动量”。代价是：它完全丢弃坐标间步长差异，可能在本需要小步的坐标上过冲；没有二阶矩来抑制噪声坐标；权重衰减与学习率的耦合需重新调参。论文在中等规模视觉与语言模型上报告了与 AdamW 竞争的结果，但截至写作时，在超大规模 LLM 预训练中是否系统性优于 AdamW 仍缺乏公开的公平对照，不能把“符号更新更省显存”直接等同于“收敛更快或更好”。

### 2. Muon：对动量矩阵做正交化

Muon 针对二维矩阵参数（如 Transformer 的隐藏层权重），对动量矩阵做近似正交化（[Liu 等，2025](source:liu-2025-muon)，arXiv 预印本，2025-02）。简化更新为：

$$
M_t=\beta M_{t-1}+G_t,\qquad
O_t=\operatorname{orth}(M_t),\qquad
W_{t+1}=(1-\eta_t\lambda)W_t-\eta_t\,\gamma\,O_t,
\tag{16}
$$
其中 $\operatorname{orth}(M)$ 是极分解的正交极因子：若 $M=U\Sigma V^\top$ 是 SVD，则 $\operatorname{orth}(M)=UV^\top$。它把所有非零奇异值变成 1，即“白化”动量矩阵的谱，使更新在谱范数意义下是等距的；$\gamma$ 是把 $O_t$ 的 RMS 缩放到与 AdamW 可比的手工尺度（例如 Liu 等工作中取约 0.2 的 update RMS），$\lambda$ 是解耦权重衰减。实际实现常用 Newton–Schulz 迭代就不必每次做完整 SVD，例如用五次多项式迭代
$$
X_{k+1}=aX_k+bX_k(X_k^\top X_k)+cX_k(X_k^\top X_k)^2
\tag{17}
$$
（系数如 $a=3.4445,b=-4.7750,c=2.0315$）从归一化动量 $X_0=M/\|M\|_F$ 迭代几步近似 $UV^\top$。每步对每个二维矩阵需若干次矩阵乘法，代价约 $O(m^2n+mn^2)$；一维参数、嵌入层与输出层通常仍用 AdamW。

**它近似的是什么？** Muon 不是二阶方法，不估计 Hessian 或 Fisher；它把动量矩阵的奇异值压平，相当于在矩阵参数的**谱范数几何**下做最速下降（对 $O_t$ 的谱范数为 1，而 Frobenius 范数为 $\sqrt r$）。这能缓解某些层中梯度奇异值极不均匀的问题，与 K-FAC/Shampoo 的曲率预条件在思路上不同：前者改变更新矩阵的谱形状，后者用历史二阶统计去缩放参数方向。**证据边界**：Liu 等报告 Muon 在 3B/16B MoE 模型（Moonlight，5.7T tokens）上相对 AdamW 达到约 2 倍计算效率，并强调了权重衰减与逐参数更新尺度对齐的重要性；该结果来自预印本、特定 MoE 架构、数据与训练配方，作者团队的实现细节（如动量形式、Newton–Schulz 系数、更新 RMS、学习率调度）影响很大。独立复现、跨模型家族与更大规模的外推仍在进行中；目前没有理论保证 Muon 在一般非凸随机问题上优于 AdamW。超参（$\beta$、$\eta$、$\lambda$、$\gamma$、迭代次数）与模型宽度/层的缩放关系仍是开放问题。

## GaLore：梯度低秩投影与内存优化

GaLore 的出发点是：大模型某一层（$m\times n$）的梯度矩阵在训练中常呈现低秩结构，因此可以把 Adam 的状态保存在一个低秩子空间中（[Zhao 等，2024](source:zhao-2024-galore)，ICML 2024 Oral）。算法要点：

1. 对梯度矩阵 $G_t\in\mathbb R^{m\times n}$ 每隔 $T$ 步做一次薄 SVD，取前 $r$ 个左右奇异向量 $P_t\in\mathbb R^{m\times r}$、$Q_t\in\mathbb R^{n\times r}$；
2. 把梯度投影到低秩子空间：$\tilde G_t=P_t^\top G_tQ_t\in\mathbb R^{r\times r}$；
3. 在 $\tilde G_t$ 上运行 Adam/AdamW（状态 $m_t,v_t\in\mathbb R^{r\times r}$，内存 $O(r^2)$，而非 $O(mn)$）；
4. 把低秩更新投回原空间：$W_{t+1}=W_t-\eta_t P_t\,\Delta_t\,Q_t^\top$，其中 $\Delta_t$ 为低秩空间中的 AdamW 更新（含权重衰减项可另行处理）；
5. 在投影之间保持原空间其余方向不变，直到下一次 SVD 更新投影。

**代价与限制。** 投影与反投影需要 $O(mnr)$ 或更低的矩阵乘法；每 $T$ 步一次薄 SVD/随机 SVD，代价取决于矩阵形状与 $r$；状态内存从 $O(mn)$ 降到 $O(r^2)$（加投影矩阵 $O(r(m+n))$）；但它只减少**优化器状态**内存，不减少激活、梯度本身或分布式通信的总量。低秩假设（梯度近似秩 $r$）、投影刷新频率 $T$、秩的选择与调度（如从小秩逐渐增大）、以及投影误差的累积都会影响收敛与最终质量；论文报告了在消费级 GPU 上预训练 7B 模型与微调更大模型的结果，但不同任务、模型与训练时长下的最优 $r,T$ 需要重调，理论上也没有保证低秩投影在所有训练阶段都无损。GaLore 可以与全参数训练、量化、分布式优化器状态分片组合，但组合后的内存与带宽瓶颈需要重新分析。

## 手算示例：BFGS、K-FAC、Adafactor 与 GaLore 的局部计算

### 1. BFGS 的一次秩二更新

取二次函数 $f(w)=\frac12w^\top Aw$，$A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$，起点 $w_0=(1,0)$，$B_0=I$。梯度 $g_0=Aw_0=(2,1)$。沿 $d_0=-g_0=(-2,-1)$ 做精确线搜索：
$$
\alpha_0=\frac{g_0^\top g_0}{g_0^\top Ag_0}=\frac{5}{14},\qquad
w_1=w_0+\alpha_0 d_0=\Bigl(\frac27,-\frac5{14}\Bigr).
$$
$g_1=Aw_1=(\frac3{14},-\frac37)$，于是
$$
s_0=w_1-w_0=\Bigl(-\frac57,-\frac5{14}\Bigr),\qquad
y_0=g_1-g_0=\Bigl(-\frac{25}{14},-\frac{10}{7}\Bigr).
$$
计算 $s_0^\top s_0=125/196$，$s_0^\top y_0=25/14$，以及
$$
\frac{s_0s_0^\top}{s_0^\top s_0}=\begin{pmatrix}4/5&2/5\\2/5&1/5\end{pmatrix},\qquad
\frac{y_0y_0^\top}{s_0^\top y_0}=\begin{pmatrix}25/14&10/7\\10/7&8/7\end{pmatrix}.
$$
由 BFGS 公式 (7)：
$$
B_1=I-\begin{pmatrix}4/5&2/5\\2/5&1/5\end{pmatrix}
+\begin{pmatrix}25/14&10/7\\10/7&8/7\end{pmatrix}
=\begin{pmatrix}139/70&36/35\\36/35&68/35\end{pmatrix}
\approx\begin{pmatrix}1.9857&1.0286\\1.0286&1.9429\end{pmatrix}.
$$
验证割线条件：$B_1s_0=(-25/14,-10/7)=y_0$；$\det B_1=14/5>0$、迹 $=55/14$，特征值约为 $2.993$ 与 $0.935$，与真实 $A$ 的特征值 $3,1$ 已很接近。由于是二维二次函数且使用精确线搜索，BFGS 在至多两步后应得到精确逆；本例展示了“用梯度差修正曲率”的机制。若 $B_0\neq I$ 或存在噪声，割线条件与正定性会被扰动，需要阻尼或线搜索。

### 2. K-FAC 的 Kronecker 逆

设某层输入协方差与输出梯度协方差为
$$
A=\begin{pmatrix}2&1\\1&1\end{pmatrix},\qquad
G=\begin{pmatrix}1&0\\0&3\end{pmatrix},\qquad
\nabla_W\mathcal L=S=\begin{pmatrix}1&2\\3&4\end{pmatrix}.
$$
则 $A^{-1}=\begin{pmatrix}1&-1\\-1&2\end{pmatrix}$，$G^{-1}=\operatorname{diag}(1,1/3)$。K-FAC 自然步方向（忽略学习率与阻尼）为
$$
G^{-1}SA^{-1}
=\begin{pmatrix}1&0\\0&1/3\end{pmatrix}
\begin{pmatrix}1&2\\3&4\end{pmatrix}
\begin{pmatrix}1&-1\\-1&2\end{pmatrix}
=\begin{pmatrix}-1&3\\-1/3&5/3\end{pmatrix}.
$$
若按完整 Kronecker 积 $G\otimes A=\begin{pmatrix}A&0\\0&3A\end{pmatrix}$（4×4）计算，需处理 16 个元素；K-FAC 仅存储 $A$ 与 $G$ 共 8 个元素并利用 $\otimes^{-1}=\otimes$ 的逆公式。作为对照，对角 Adam 只会用 $S$ 的元素级平方得到一个对角缩放，无法利用 $A$ 与 $G$ 的旋转/相关结构；若 $A$ 有强非对角元，对角近似的误差会很明显。

### 3. Adafactor 的秩一精确性与 GaLore 的投影

取秩一梯度
$$
G=\begin{pmatrix}1&2\\3&6\end{pmatrix}=\begin{pmatrix}1\\3\end{pmatrix}\begin{pmatrix}1&2\end{pmatrix}.
$$
逐元素平方后行和为 $r=(1+4,\,9+36)=(5,45)$，列和为 $c=(1+9,\,4+36)=(10,40)$，总和 $50$。由式 (14)，
$$
\frac{r_ic_j}{50}=\begin{pmatrix}1&4\\9&36\end{pmatrix}=G\circ G.
$$
因此对秩一梯度因子化二阶矩是精确的；对非秩一梯度，它只保留行列能量，会丢失行/列内部的差异。

对 GaLore，设某步投影后 $\tilde G_t=G_t$ 的左上角 $r=1$ 近似为主方向（例如梯度矩阵 $G_t=\begin{pmatrix}3&0\\0&1\end{pmatrix}$ 取 $P=Q=(1,0)^\top$）：投影梯度为标量 $3$，Adam 状态从 4 个元素降到 1 个；更新只沿 $P Q^\top$ 的秩一方向进行，另一方向暂时冻结到下次投影刷新。若真实有用信号落在被截断的子空间，或秩 $r$ 过小，则更新会有偏；这就是 §关于秩调度与任务依赖的工程权衡。

## 比较、权衡与适用条件

| 方法 | 近似的对象/更新 | 每层状态内存 | 每步主要代价 | 关键假设/限制 | 证据与定位 |
| --- | --- | --- | --- | --- | --- |
| Newton / 完整二阶 | $H^{-1}g$ | $O((mn)^2)$ | 解线性系统 $O((mn)^3)$ | $H\succ0$、局部二次、全批量 | 理论基准；大规模不可行 |
| L-BFGS | 有限历史割线更新 | $O(md)$（跨层） | $O(md)$ + 线搜索 | 确定性或大批量、曲率条件；噪声下不稳 | 中小规模/科学计算；LLM 预训练少用 |
| Gauss-Newton | $J^\top J$ | $O(d^2)$ 或按层 | 线性代数 | 残差小、最小二乘/概率模型 | 非线性最小二乘、二阶方法基础 |
| K-FAC | Fisher 的层块 $G\otimes A$ | $O(m^2+n^2)$ 每层 | 矩阵逆/乘法；周期刷新 | 独立假设、块对角、阻尼 | 中小网络与二阶研究；MM 训练昂贵 |
| Shampoo | 左右二阶矩 $L^{-1/4}GR^{-1/4}$ | $O(m^2+n^2)$ 每层 | $O(m^2n+mn^2)$ + 周期特征分解 | 行/列可分解、累积平方、刷新频率 | 同行评议 ICML 2018；大规模需系统协同 |
| Adafactor | 因子化二阶矩 $r_ic_j/\sum r$ | $O(m+n)$ 每层 | $O(mn)$ 归约与更新 | 二阶矩近似秩一；相对步长/裁剪需调参 | ICML 2018；低显存预训练/微调 |
| AdamW（基线） | 逐坐标二阶矩 + 解耦衰减 | $O(2mn)$ 每层 | $O(mn)$ | 忽略坐标相关性；超参成熟 | 当前 LLM 默认基线 |
| Lion | 一阶动量的符号 + 解耦衰减 | $O(mn)$ 每层 | $O(mn)$ | 丢弃幅值；需重调 lr/wd；中等规模证据 | ICML 2023；有潜力但非默认 |
| Muon | 动量矩阵的正交化（谱白化） | $O(mn)$ 每层 | Newton–Schulz 矩阵乘 + 前反向 | 仅二维隐藏矩阵；尺度匹配；理论/复现有限 | arXiv 预印本 2025；MoE 3B/16B 报告约 2 倍效率 |
| GaLore | 低秩投影空间内 AdamW | $O(r^2)$ 状态 + $O(r(m+n))$ 投影 | 周期 SVD + 低秩投影/反投影 | 梯度低秩、秩选择、刷新周期；不省激活内存 | ICML 2024 Oral；内存敏感训练 |

**为什么选择 A 而不是 B？** 如果目标是**显存极限下继续全参数训练**，优先考虑减状态的方法（Adafactor、Lion、GaLore），但要接受重新调参或低秩假设；如果目标是**减少迭代步数、处理病态条件数**，K-FAC/Shampoo 更直接利用曲率/二阶统计，但每步计算和内存高、需要工程优化；如果目标是**在既定优化器下获得稳定且可复现的基线**，AdamW 仍是默认起点。L-BFGS 在确定性全批量场景（如科学计算、某些微调）可能优于 SGD，但在随机、超大规模、需要高吞吐的预训练中通常不占优。Muon 代表“用矩阵几何代替曲率估计”的新方向；是否优于 AdamW 取决于规模、模型族与调参预算，目前不能仅凭单一预印本下结论。

## 常见误区、反例与失效边界

1. **“二阶方法迭代步数少，所以一定更快。”** 迭代步数只是总时间的一部分。K-FAC/Shampoo 每步需要矩阵分解/乘法与额外状态；在分布式训练中还要通信同步这些矩阵。随机梯度下二阶统计量本身有偏、方差大，阻尼与 EMA 会改变实际更新；有时一阶 AdamW 用更便宜的单步与成熟工程能达到更好的墙钟吞吐。评价必须看“固定计算预算/固定墙钟下的损失或下游质量”，而非只看迭代数。
2. **“K-FAC 是对 Fisher 的精确计算。”** 式 (10) 做了三重近似：用 Gauss-Newton/Fisher 近似 Hessian、按层块对角、假设 $a$ 与 $\delta$ 独立并把期望写成 Kronecker 积；还有 EMA、阻尼、逆矩阵刷新频率等实现近似。在注意力、归一化层、残差连接与有限样本下独立假设常不成立；它是有偏预条件，不是精确自然梯度，收敛保证也只存在于受限设定。
3. **“Adafactor 就是省内存版的 Adam。”** 它没有完整的 $v_{ij}$、默认不做 Adam 式偏差修正（采用 $\beta_{2t}$ 时间表）、使用相对步长与更新裁剪，可选但非必需的一阶动量；这些差异使它即使在大矩阵的秩一近似下也不完全等价于 Adam。若二阶矩矩阵各行/列高度相关或梯度非秩一，因子化误差会让某些坐标的缩放失真；需要重新调学习率与 $\epsilon$。
4. **“Lion 只是 Adam 加一个 sign。”** 式 (15) 中 $c_t$ 用 $\beta_1$ 而状态 $m_t$ 用 $\beta_2$，没有二阶矩分母、没有偏差修正、权重衰减解耦放在 sign 更新外；这些细节共同决定行为。论文明确显示需要重调超参（更小 lr、更大 wd）；在中等规模上声称的优势不能直接外推到任意架构或 token 规模。
5. **“Muon 是一种二阶方法/牛顿法。”** Muon 只对动量矩阵做正交化，完全不使用 Hessian/Fisher；它改变的是更新矩阵的奇异值谱（白化为 1），对应谱范数几何下的下降，而不是曲率缩放。它对一维参数、嵌入/输出层并不适用（通常仍用 AdamW）；更新尺度 $\gamma$、权重衰减、动量形式与 Newton–Schulz 迭代次数都是关键超参。引用其“2× 计算效率”时必须同时说明这是预印本、MoE 特定规模与作者配方下的报告，独立复现和跨模型族验证仍有限。
6. **“GaLore 的低秩假设总是成立，显存必然节省。”** 低秩是经验假设，不同层、不同训练阶段与不同任务的梯度谱衰减不同；截断秩 $r$ 过小会损失有效方向，投影刷新过疏会累积误差；每次 SVD 也有成本。GaLore 节省的是优化器状态，不是激活、梯度通信或所有内存；与其他低内存技术组合时需重新分析瓶颈。论文报告的规模与硬件设定不能自动外推，性能也依赖 rank schedule 等实现细节。
7. **“L-BFGS 在 mini-batch 上也能像确定性优化一样工作。”** 随机梯度使 $s_k^\top y_k$ 与割线关系被噪声污染；曲率条件可能不成立，线搜索在随机目标上需要多次采样且难以保证充分下降。许多“L-BFGS 在深度学习上失败”的报告其实源于批量太小、噪声太大或线搜索不当；在需要高吞吐的大规模预训练中，它通常既慢又不稳定，不能与 AdamW 的成熟生态直接比较。
8. **“优化器可以无代价互换，只改一个类名。”** 每个优化器的状态尺度、权重衰减定义（L2 是否进入二阶矩、是否解耦、是乘 lr 还是独立）、学习率与动量默认值、梯度裁剪与精度要求都不同。AdamW 的 $\lambda$ 与 Lion/Muon 的 $\lambda$ 不可直接等同；GaLore/Adafactor 的学习率与 $\epsilon$ 也需重标。换优化器时必须重做小规模超参搜索与稳定性验证。
9. **“更多显存节省一定意味着更好。”** 状态内存只是内存的一部分；若激活、KV 缓存、通信缓冲或序列长度受其他瓶颈限制，压缩优化器状态未必提升吞吐；低秩投影的额外 SVD 与矩阵乘法甚至可能让墙钟变慢。资源受限时应先 profile 内存与计算/通信热点的分布，而不是仅看优化器状态占比。

## 前沿与开放问题

- **正交化/谱几何优化器的理论与复现。** Muon 以 Newton–Schulz 正交化动量并在 3B/16B MoE（5.7T tokens）上报告约 2 倍计算效率（[Liu 等，2025](source:liu-2025-muon)，arXiv 预印本）。其非凸随机收敛理论、与谱/核范数几何的关系、对学习率/权重衰减/批量的缩放规律尚未建立；现有结果依赖特定架构（MoE 隐藏层）、参数更新 RMS 对齐与训练配方，独立复现和跨模型族（密集模型、不同激活/归一化/精度）验证仍是开放问题。原论文强调的权重衰减与逐参数更新尺度正是把“谱归一化更新”与 AdamW 有效步长对齐的关键，后续工作需给出可复现的对照协议。
- **低秩梯度投影的收敛与调度。** GaLore 作为 ICML 2024 Oral 工作，展示了在消费级 GPU 预训练 7B 模型与微调更大模型的可行性（[Zhao 等，2024](source:zhao-2024-galore)）。但何时梯度矩阵确实低秩、最优秩 $r$ 与刷新周期 $T$ 如何随训练阶段变化、低秩投影与 AdamW 的偏差如何影响最终泛化，仍缺少理论保证；与量化（FP8/INT8）、分布式状态分片、二阶方法和数据并行通信的组合也需系统实验。
- **二阶/Kronecker 预条件在 Transformer 规模上的再兴起。** K-FAC（[Martens & Grosse，2015](source:martens-grosse-2015-kfac)）与 Shampoo（[Gupta 等，2018](source:shampoo-2018)）原本在中小规模网络或特定并行设置中验证；Transformer 的注意力、MLP 层结构以及分布式存储（例如行/列因子切分）使它们重新受到关注。如何用低秩/块结构近似 $A,G$ 或 $L,R$ 以控制内存、如何处理跨设备通信与数值稳定性、以及相对 AdamW 的真实墙钟收益，是工程与理论共同的问题。相关近似家族的比较层次见 [Martens，2020](source:martens-2020-natural-gradient) 与 [Amari，1998](source:amari-1998-ng)。
- **符号/低状态方法在大规模上的证据。** Adafactor（[Shazeer & Stern，2018](source:adafactor-2018)）与 Lion（[Chen 等，2023](source:lion-2023)）分别通过因子化二阶矩与符号动量降低状态或计算；它们与 AdamW 的公平比较需要考虑相同调参预算、批量、精度和 token 数。是否能在万亿参数/十万亿 token 规模上稳定超越 AdamW，仍缺少公开、可复现的独立证据。
- **低精度与优化器状态数值。** 大规模预训练通常使用 BF16/FP8 计算与 FP32 主权重/优化器状态；二阶矩、正交化迭代与 Kronecker 逆在小特征值/大条件数下对舍入误差高度敏感。如何在保持更新几何（例如 Muon 的正交性、K-FAC 的 PSD 性）的同时降低状态精度，是 2024–2026 年的活跃工程与理论研究方向；与本模块的 [工程与系统主题](topic:core.pretrain.optim) 紧密相连，但系统方案不应混入本单元的原理比较。

## 自测与面试追问

1. **概念题**：写出 BFGS 的割线条件与更新公式；为什么 L-BFGS 可以把内存从 $O(d^2)$ 降到 $O(md)$？ 
   *要点*：割线条件 $B_{k+1}s_k=y_k$，$s_k=\theta_{k+1}-\theta_k$，$y_k=g_{k+1}-g_k$；BFGS 更新式 (7)（或逆更新 (8)）；只需保存最近 $m$ 对 $(s_i,y_i)$ 并用两循环递归计算 $H_kg_k$，不显式构造 $B_k$ 或 $H_k$；代价是每步 $O(md)$ 与线搜索，随机噪声下曲率条件 $s^\top y>0$ 可能失效。
2. **推导题**：对一层权重 $W\in\mathbb R^{m\times n}$，从梯度 $\operatorname{vec}(\delta a^\top)$ 出发推导 K-FAC 的 $F\approx A\otimes G$，并写出自然步 $G^{-1}\nabla_W A^{-1}$ 所用的假设；若 $A,G$ 是 $2\times2$，与完整 Fisher 相比节省多少状态？
   *要点*：$\operatorname{vec}(\delta a^\top)=a\otimes\delta$，取期望并用 $a,\delta$ 独立得 $\mathbb E[aa^\top]\otimes\mathbb E[\delta\delta^\top]=A\otimes G$；利用 $(A\otimes G)^{-1}=A^{-1}\otimes G^{-1}$ 得 $\operatorname{vec}(G^{-1}\nabla_WA^{-1})$。状态从 $m^2n^2=16$ 降到 $m^2+n^2=8$（2×2 时）；一般从 $m^2n^2$ 降到 $m^2+n^2$；仍需层内/层间假设与阻尼。
3. **计算题**：给定梯度 $G=\begin{pmatrix}2&4\\1&2\end{pmatrix}$，验证 Adafactor 的行列分解对 $G\circ G$ 是精确的；再取 $G=\begin{pmatrix}2&1\\1&2\end{pmatrix}$ 说明它为何只是近似。
   *提示*：前者是秩一矩阵 $ab^\top$，$a=(2,1),b=(1,2)$，行和 $r=(20,5)$、列和 $c=(5,20)$，总和 25，$r_ic_j/25$ 等于逐元素平方；后者不是秩一，行列和给不出精确的 $G\circ G$（计算行列和后代入比较即可），说明因子化会丢失行/列内部差异。
4. **面试追问**：Muon 与 Shampoo 都被用来处理矩阵层，它们的近似对象有何本质区别？为什么 Muon 不需要 Hessian？
   *要点*：Shampoo 累积左右二阶矩 $L=\sum GG^\top$、$R=\sum G^\top G$ 做预条件，近似全矩阵 AdaGrad/曲率缩放；Muon 对动量矩阵做极分解正交化，把奇异值白化为 1，是在谱范数几何下做最速下降，没有估计曲率/Hessian。Muon 只对二维隐藏矩阵使用，依赖尺度匹配、权重衰减与动量形式，缺少非凸理论；两者代价、状态与超参都不同。
5. **设计题**：你有 24GB 显存、希望全参数微调一个 7B 级矩阵模型，并希望在有限 token 预算下比较 AdamW、Adafactor、Lion 与 GaLore。请列出实验设计要点，说明如何区分“内存节省”与“统计效率/优化效率提升”。
   *要点*：固定模型、数据、token 数、调度与调参预算；分别记录峰值显存（优化器状态/激活/梯度分开）、每步时间与吞吐、达到相同损失/下游指标所需 token 或墙钟；对每个优化器做相同或成比例超参搜索（学习率、权重衰减、$\beta$、GaLore 的 $r,T$）；多种子与置信区间；检查稳定性（梯度范数、损失尖峰、数值溢出）；区分内存收益与收敛收益；注意系统实现差异（是否融合、是否分片）并报告可复现配置。仅看“能跑起来”或“损失更低”都不足以得出一般结论。
6. **边界题**：为什么在 LLM 预训练中，L-BFGS 通常不如 AdamW 常见？如果你在固定全批量的小规模问题上使用 L-BFGS，哪些假设/条件会让它表现更好？
   *要点*：LLM 随机梯度噪声破坏割线条件，线搜索昂贵且异质，优化器状态/通信与高吞吐工程不匹配；驱动因素还有非凸、长序列、混合精度与分布式。固定全批量、曲率条件良好、向量维度不大或子空间低维、凸/近凸问题时，L-BFGS 可有效利用二阶/准牛顿信息，迭代步数少；需注意曲率条件与线搜索数值稳定性。

## 参考资料与覆盖检查

- Vineet Gupta, Tomer Koren & Yoram Singer, *Shampoo: Preconditioned Stochastic Tensor Optimization*（ICML 2018）：左右二阶矩预条件、Kronecker 结构与理论/实验（[Gupta 等，2018](source:shampoo-2018)）。
- Noam Shazeer & Mitchell Stern, *Adafactor: Adaptive Learning Rates with Sublinear Memory Cost*（ICML 2018）：因子化二阶矩、相对步长与更新裁剪（[Shazeer & Stern，2018](source:adafactor-2018)）。
- Xiangning Chen et al., *Symbolic Discovery of Optimization Algorithms*（ICML 2023）：Lion 符号动量与单状态更新（[Chen 等，2023](source:lion-2023)）。
- James Martens & Roger Grosse, *Optimizing Neural Networks with Kronecker-factored Approximate Curvature*（ICML 2015）：K-FAC 的 Kronecker Fisher 近似与自然梯度（[Martens & Grosse，2015](source:martens-grosse-2015-kfac)）。
- Jingyuan Liu et al., *Muon is Scalable for LLM Training*（arXiv 预印本，2025-02）：Muon 的正交化更新、权重衰减、更新尺度对齐与 3B/16B MoE 实验（[Liu 等，2025](source:liu-2025-muon)）。
- Jiawei Zhao et al., *GaLore: Memory-Efficient LLM Training by Gradient Low-Rank Projection*（ICML 2024 Oral）：低秩投影降低优化器状态内存（[Zhao 等，2024](source:zhao-2024-galore)）。
- Shun-ichi Amari, *Natural Gradient Works Efficiently in Learning*（Neural Computation, 1998）；James Martens, *New Insights and Perspectives on the Natural Gradient Method*（JMLR, 2020）：自然梯度与 Fisher 的几何背景（[Amari，1998](source:amari-1998-ng)；[Martens，2020](source:martens-2020-natural-gradient)）。

**覆盖检查。** 本单元覆盖要点：① 拟牛顿、L-BFGS 与有限内存（割线条件、BFGS 更新、两循环伪代码、复杂度与随机设定限制）；② 高斯牛顿、K-FAC 与块对角近似（式 (5)、(9)–(11)、独立假设、手算 Kronecker 逆与复杂度）；③ Shampoo、Adafactor 与矩阵预条件（式 (12)–(14)、秩一推导、复杂度与手算）；④ Lion、Muon 等符号/正交化更新与证据边界（式 (15)–(17)、近似对象与预印本/会议证据限定）；⑤ 内存/通信/稳定性权衡及 2024–2026 预印本证据（比较表、误区与前沿，重点标注 Muon 2025 预印本与 GaLore ICML 2024 的适用范围）。与相邻单元的边界：AdamW 更新与偏差修正已在 [动量、自适应学习率与 Adam/AdamW](unit:fnd.ml.optimization.adaptive-methods) 推导；随机方差与批量尺度见 [随机梯度、方差与批量](unit:fnd.ml.optimization.sgd-variance)；非凸景观与隐式偏置见 [非凸优化、鞍点与隐式偏置](unit:fnd.ml.optimization.nonconvex-landscape)；系统并行/ZeRO/FSDP 与训练配方分别属于 [预训练优化](topic:core.pretrain.optim)、[系统工程](topic:sys.train.efficiency) 与 [深度学习训练实践](topic:fnd.dl.training)，本单元不重复实现细节。
