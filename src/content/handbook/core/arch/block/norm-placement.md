---
uid: core.arch.block.norm-placement
kind: unit
title: Post-LN、Pre-LN 与归一化稳定性
description: 从残差路径与 LayerNorm 雅可比出发，比较 Post-LN、Pre-LN 与 DeepNorm 的梯度传播、初始化条件与深层训练失败模式，并给出可复算的数值诊断。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学懂目标

Transformer 块可以写成“归一化、子层、残差”三个组件的不同组合。原始 Transformer 使用 **Post-LN**：先把子层输出与残差相加，再对和做 LayerNorm；后续大规模模型广泛采用 **Pre-LN**：先对子层输入做 LayerNorm，再与未归一化的残差相加，最后在堆叠末尾做一次最终归一化。两者的前向计算只差符号顺序，训练深层网络时的梯度行为却可能差出数量级。

矛盾来自两个相反需求。第一，子层输入需要归一化，否则注意力 logits 与 FFN 激活会随训练尺度漂移，优化变得敏感。第二，深层网络需要一条近似恒等的梯度通路，否则连乘的雅可比会让早期层梯度消失或爆炸。Post-LN 把归一化直接放在恒等通路上，归一化的均值中心化与方差缩放可能改变梯度尺度；Pre-LN 把归一化移到子层分支，主干保留干净的恒等路径，但它使最后的隐藏状态尺度随深度累积，通常需要额外 final LN。理解这一取舍，才能读懂“为什么早期深层 Transformer 要仔细 warmup”“为什么 GPT-3 之后 Pre-LN 成为默认”“DeepNorm 到底改了什么”。

学完本单元，你应能：

- 写出 Post-LN、Pre-LN 与 DeepNorm 的前向更新公式，标出每种结构的恒等路径位置；
- 推导 LayerNorm 的雅可比矩阵及其谱范数，解释小方差或均值耦合如何放大/压缩梯度；
- 用残差展开说明 Pre-LN 为什么提供不经过归一化的梯度路径，以及它为什么需要 final LN；
- 用一个小数值例子比较有无残差、Post-LN 与 Pre-LN 的梯度尺度，并诊断梯度尖峰、深层 loss 不降与 warmup 依赖；
- 说明 DeepNorm 的残差缩放与初始化如何改变 Post-LN 的更新界，识别“Pre-LN 总是更稳”“Post-LN 不能训练深层模型”等过度概括。

先修：[神经网络与反向传播](topic:fnd.dl.neural)（链式法则、初始化、残差梯度）、[注意力机制](topic:core.arch.attention)（子层 $F$ 的输入输出形状）与 [残差流与块结构](unit:core.arch.block.residual)。本单元只讨论归一化的**位置与训练动力学**；LayerNorm/RMSNorm 的逐元素公式及 QK-Norm 见 [LayerNorm、RMSNorm 与 QK-Norm](unit:core.arch.block.norm-type)，优化器与学习率日程见 [预训练优化](topic:core.pretrain.optim)。

## 先修直觉：把块看成带旁路的函数

把第 $\ell$ 个 Transformer 块压缩成一个抽象映射 $F_\ell(\cdot;\theta_\ell)$。它可以是“多头注意力 + 输出投影”，也可以是“FFN”；实际模型由两者交替组成，但对归一化位置的讨论可以逐个残差块独立进行。

没有归一化时，残差块就是

$$
x_{\ell+1}=x_\ell+F_\ell(x_\ell).
$$

展开两层得到

$$
x_2=x_0+F_1(x_0)+F_2\big(x_0+F_1(x_0)\big).
$$

这一简单展开包含两个关键信息：第一，最终表示是**各层增量之和**，不是各层输出的连乘；第二，求导时存在直接来自 $x_0$ 的恒等项，也存在所有“经过一两个子层”的路径。即使 $F_1,F_2$ 的雅可比很小，恒等项仍能把梯度送回输入；反过来，若子层雅可比很大，和式也可能累积出较大梯度。所谓“残差缓解梯度消失”说的就是恒等路径，而不是“残差自动保证训练稳定”。

归一化被插入后，这个和式中的某些项会经过非线性缩放。位置不同，经过归一化的对象不同：Post-LN 归一化整个 $x_\ell+F_\ell(x_\ell)$，Pre-LN 只归一化送入 $F_\ell$ 的副本。直觉上，前者像每层都把主干信号“重新校准”一次，后者像给每个分支装一个稳定器而让主干原样流过。要判断哪种更好，必须看归一化映射的导数。

## 严格定义、符号与假设

设 $d$ 为隐藏维度，$\gamma,\beta\in\mathbb{R}^d$ 为可学习的缩放与偏移，$\varepsilon>0$ 为防止除零的小常数。对一个向量 $x\in\mathbb{R}^d$，**LayerNorm** 定义为

$$
\mu(x)=\frac1d\sum_{j=1}^d x_j,\qquad
\sigma^2(x)=\frac1d\sum_{j=1}^d (x_j-\mu(x))^2,
$$

$$
\operatorname{LN}(x)=\gamma\odot\frac{x-\mu(x)\mathbf 1}{\sqrt{\sigma^2(x)+\varepsilon}}+\beta.
$$

为使推导干净，下文取 $\gamma=\mathbf 1,\beta=\mathbf 0$，并把 $\varepsilon$ 视为不改变定性结论的常数；含 $\gamma$ 时梯度只是逐维乘 $\gamma_j$，但真正的模型允许不同通道有不同增益，这会影响实际谱界。记 $z=(x-\mu\mathbf 1)/\sigma$ 为标准化后的向量，其中 $\sigma=\sqrt{\sigma^2+\varepsilon}$，于是 $\|z\|_2^2\le d$（忽略 $\varepsilon$ 时等式成立）。

**定义（Post-LN 块）。** 对子层 $F_\ell$，更新为

$$
x_{\ell+1}=\operatorname{LN}\!\big(x_\ell+F_\ell(x_\ell)\big).
$$

原始 Transformer 的每个子层都采用这种形式；残差与子层输出先相加，再一起归一化。

**定义（Pre-LN 块）。** 更新为

$$
x_{\ell+1}=x_\ell+F_\ell\!\big(\operatorname{LN}(x_\ell)\big),
$$

并在 $L$ 层堆叠后使用最终归一化 $h_L=\operatorname{LN}(x_L)$。注意有些实现把 $\operatorname{LN}$ 放在注意力与 FFN 两个子层之前，公式中的 $F_\ell$ 应理解为“一个归一化后的子层”，每个子层各有一个残差加法。

**定义（DeepNorm 块）。** DeepNet 将 Post-LN 写成带缩放的残差：

$$
x_{\ell+1}=\operatorname{LN}\!\big(\alpha x_\ell+G_\ell(x_\ell)\big),
$$

其中 $\alpha>1$ 放大残差主干，子层 $G_\ell$ 的输出投影用 $\beta<1$ 初始化。论文对编码器给出的一个典型设置是 $N$ 层时 $\alpha=(2N)^{1/4}$、$\beta=(8N)^{-1/4}$；其目标是让残差状态的主导项保持适中，同时把初始子层更新压小。

**假设。** 下文讨论的是初始化附近或训练早期的一阶梯度传播；真实训练还受数据分布、学习率、权重衰减、归一化层可学习 $\gamma$ 以及优化器状态影响。任何“某结构必然稳定/必然失败”的结论都需要额外条件，不能只由单个公式推出。

## 推导：LayerNorm 的雅可比与残差梯度

### 1. LayerNorm 的局部雅可比

忽略 $\varepsilon$ 与仿射参数，令 $P=\partial z/\partial x$。对 $z=(x-\mu\mathbf 1)/\sigma$ 求导。先看均值项：

$$
\frac{\partial \mu}{\partial x}=\frac1d\mathbf 1^\top.
$$

再看标准差。因为 $\sigma^2=\frac1d\sum_j(x_j-\mu)^2$，有

$$
\frac{\partial \sigma^2}{\partial x}=\frac2d(x-\mu\mathbf 1)=\frac{2\sigma}{d}z,
\qquad
\frac{\partial \sigma}{\partial x}=\frac1d z^\top.
$$

因此对 $z=\sigma^{-1}(x-\mu\mathbf 1)$ 使用商法则：

$$
\frac{\partial z}{\partial x}
=\frac1\sigma\left(I-\frac1d\mathbf 1\mathbf 1^\top\right)
-\frac1{\sigma^2}(x-\mu\mathbf 1)\frac{\partial\sigma}{\partial x}.
$$

代入 $x-\mu\mathbf 1=\sigma z$ 与 $\partial\sigma/\partial x=(1/d)z^\top$，得到

$$
P=\frac{\partial\operatorname{LN}(x)}{\partial x}
=\frac1\sigma\left(I-\frac1d\mathbf 1\mathbf 1^\top-\frac1d z z^\top\right).
$$

若保留仿射 $\gamma\odot$，左边再左乘 $\operatorname{diag}(\gamma)$；若 $\beta$ 存在，它对雅可比是常数平移，导数为零。

**这个矩阵的结构。** 括号内第一项是投影到与 $\mathbf 1$ 正交的子空间；第二项在该子空间内再减去 $z$ 方向的分量。由于 $z^\top\mathbf 1=0$ 且 $z^\top z=d$（忽略 $\varepsilon$），$z/\sqrt d$ 是单位向量，投影 $I-\frac1dzz^\top$ 把该方向压成 0。因此在理想情况（$z^\top z=d$）下，$P$ 在 $\mathbf 1$ 与 $z$ 两个方向上的特征值为 0，在剩下的 $d-2$ 个正交方向上特征值为 $1/\sigma$。即

$$
P=\frac1\sigma Q,\qquad Q^2=Q,\quad Q\mathbf 1=0,\quad Qz=0,
$$

其中 $Q$ 是秩 $d-2$ 的正交投影（严格说当 $\varepsilon>0$ 时 $z^\top z<d$，$Q$ 是带小修正的近似投影，但谱上界仍为 $1/\sigma$）。

**结论与条件。** $\|P\|_2\approx 1/\sigma$。当输入各维方差 $\sigma^2\approx1$ 时，$\|P\|_2\approx1$，LayerNorm 局部“既不放大也不缩小”扰动；当 $\sigma$ 远小于 1 时，$\|P\|_2$ 可以任意大；当 $\sigma$ 远大于 1 时，LayerNorm 会压缩扰动。这个结论依赖于对 $\sigma$ 的显式归一化；$\gamma$ 的形状若各维差异大，实际谱范数可被 $\|\gamma\|_\infty$ 放大。

### 2. Post-LN 的梯度路径为什么可能爆炸

对 Post-LN 单块 $y=\operatorname{LN}(x+F(x))$ 求导：

$$
\frac{\partial y}{\partial x}
=P(x+F(x))\left(I+\frac{\partial F}{\partial x}\right).
$$

连续 $L$ 层时，输入端的雅可比是这些因子的乘积：

$$
\frac{\partial x_L}{\partial x_0}
=\prod_{\ell=0}^{L-1}P_\ell\left(I+J_{F_\ell}\right).
$$

与纯残差不同，每个恒等因子 $I$ 都被一个 $P_\ell$ 夹住。乘积中任何一层出现小方差（$\sigma_\ell\ll1$），$P_\ell$ 的谱范数就可达 $1/\sigma_\ell$，并与其他层的因子相乘。即使每一层的 $\|P_\ell(I+J_\ell)\|<1$（例如 $0.8$），$L=100$ 层的乘积上界也会按 $0.8^{100}\approx2\times10^{-10}$ 衰减；反之若某层放大到 $1.2$，$1.2^{100}\approx8.3\times10^7$。这说明**指数敏感性**来自逐层乘子的尺度，而不是某个单独的“坏公式”。

需要谨慎的是：谱范数是上界，矩阵乘积的实际范数还取决于 $P_\ell$ 与 $I+J_\ell$ 的主方向是否对齐；$P_\ell$ 也不是随机独立矩阵。Xiong 等对初始化下 Post-LN 的梯度做了更精细的分析，指出靠近输出层的梯度较大、深层训练对 warmup 敏感；不能把上述初等估计当作严格收敛定理。

### 3. Pre-LN 为什么保留恒等通路

对 Pre-LN 块 $y=x+F(\operatorname{LN}(x))$ 求导：

$$
\frac{\partial y}{\partial x}
=I+\frac{\partial F}{\partial x}P(x).
$$

堆叠 $L$ 层时，

$$
\frac{\partial x_L}{\partial x_0}
=\prod_{\ell=0}^{L-1}\left(I+J_{F_\ell}P_\ell\right).
$$

展开这个乘积，常数项是 $I$，其余项包含若干 $J_F P$ 的乘积。与 Post-LN 的乘积“每个因子都乘了 $P_\ell$”不同，Pre-LN 的常数项不经过归一化；当子层变化较小时，$\prod(I+\Delta_\ell)=I+\sum_\ell\Delta_\ell+\sum_{\ell<m}\Delta_\ell\Delta_m+\cdots$，梯度至少有一条恒等路径回到输入。这意味着早期层不会因为 $L$ 大而被连乘的 $\|P_\ell\|$ 直接压成零；但若 $\Delta_\ell$ 本身很大，乘积中也有高次项，仍可能造成梯度爆炸或方差增长。

**为什么 Pre-LN 需要 final LN。** 因为主干不归一化，每层的残差增量相加，$x_L$ 的均值和方差随深度漂移；若不归一化就送入输出 softmax 或下一阶段，logits 的尺度会依赖 $L$ 与训练状态。Pre-LN 因此在最后加一个 $\operatorname{LN}$，把最终隐藏状态重新放回标准尺度。较新的实现还可能在 pre-norm 之外加入额外 norm、QK-Norm 或 logit soft-capping，这些改动针对稳定的不同环节，不能互相替代。

### 4. DeepNorm：放大主干、缩小分支

DeepNorm 的出发点是：Post-LN 的乘积问题可以通过把残差写成 $\alpha x_\ell+G_\ell(x_\ell)$ 来缓解。令 $G_\ell$ 的输出（含输出投影）按 $\beta$ 初始化，则初始化附近

$$
G_\ell(x)\approx \beta\,\tilde G_\ell(x),
$$

其中 $\tilde G_\ell$ 是单位尺度的函数。取 $\alpha>1$ 后，残差主干 $\alpha x_\ell$ 每层增长；若按 $\alpha^L$ 增长，数值会爆炸，因此 $\alpha$ 的指数必须与初始化尺度、归一化的输入方差和层数 $L$ 联合选取，而不能无界地增大。DeepNorm 的证明把每层更新相对残差主干的相对变化界成与 $L$ 相关的常数，从而控制 Post-LN 最深层的梯度/更新尺度；这属于对特定初始化与架构的阶估计，不是对所有训练设置的保证。

| 结构 | 前向更新 | 恒等路径 | 最终归一化 | 典型问题 |
| --- | --- | --- | --- | --- |
| Post-LN | $\operatorname{LN}(x+F(x))$ | 被 $P$ 夹住 | 每子层后 | 深层梯度尺度敏感，常需 warmup |
| Pre-LN | $x+F(\operatorname{LN}(x))$ | $I$ 直接保留 | 建议在末尾加 | 深层最终方差/尺度漂移，需 final LN |
| DeepNorm | $\operatorname{LN}(\alpha x+G(x))$ | 经 $\alpha$ 缩放的正向残差 | 每子层后 | 需特定 $\alpha,\beta$ 与初始化，超参依赖强 |
| RMSNorm 变体 | 同位置，仅去均值 | 与对应位置相同 | 取决于设计 | 计算更省，但归一化位置问题不自动消失 |

## 算法、机制与复杂度

下面给出同一层在两种放置下的前向伪代码，突出归一化发生的位置；实际 Transformer 对注意力与 FFN 各调用一次。

```text
输入: x (n×d), 子层 F, 参数 γ,β, eps, 模式 mode ∈ {post, pre}
若 mode = post:
    u ← x + F(x)                  # 先混合再归一化
    μ ← mean(u, dim=-1); σ² ← mean((u-μ)², dim=-1)
    x_next ← γ ⊙ (u-μ)/sqrt(σ²+eps) + β
否则:
    z ← LN(x; γ,β,eps)            # 只归一化子层输入
    x_next ← x + F(z)              # 恒等路径不归一化
返回 x_next
```

**时间与空间复杂度。** 每次 LayerNorm 需要 $O(nd)$ 计算均值、方差与仿射变换，存储 $O(nd)$ 激活；反向传播还要保存归一化前后张量或重算，复杂度同阶。与注意力的 $O(n^2d)$ 和 FFN 的 $O(nd^2)$ 相比，单次归一化计算很小；但在大模型中，归一化 kernel 的访存、精度（FP16/BF16 下均值与方差累积）以及每层调用次数会影响吞吐与数值稳定性。Pre-LN 每个子层多一次对输入的归一化，Post-LN 也是每子层一次，二者在计算量上同阶，区别不在 FLOPs 而在梯度路径和运行时尺度。

**实现注意点。** 在 batch 与序列维上，LayerNorm 应该对最后一维 $d$ 归一化，不能把 batch 或 token 混入统计量；padding 不影响逐 token 的均值和方差，但若使用序列级统计量或 RMSNorm 的全局变体，必须显式屏蔽 padding。混合精度下建议用 FP32 累积方差和 $1/\sigma$，否则 $x^2$ 在 FP16 中容易溢出。加载预训练权重时，Pre-LN 与 Post-LN 的参数集合虽同名，前向图不同，不能直接互换而不重训或至少做校准。

## 手算示例：LayerNorm 雅可比与残差尺度

### 例 1：四维向量的 LayerNorm 导数

取 $d=4$、$x=(2,2,0,0)^\top$。均值 $\mu=1$，中心化向量为 $(1,1,-1,-1)$，方差

$$
\sigma^2=\frac14(1^2+1^2+(-1)^2+(-1)^2)=1,\qquad \sigma=1.
$$

忽略 $\varepsilon$，标准化输出 $z=(1,1,-1,-1)$，其范数平方为 4。由公式

$$
P=\frac1\sigma\left(I-\frac14\mathbf 1\mathbf 1^\top-\frac14 z z^\top\right).
$$

由于 $z^\top z=4$，$zz^\top/4$ 是向 $z$ 方向投影；$\mathbf 1\mathbf 1^\top/4$ 是向均值方向投影，且两者正交。因此 $P$ 在均值方向和 $z$ 方向均为零，在剩下两个与该二者正交的方向上为 $1$。例如向量 $v=(1,-1,0,0)$ 与 $\mathbf 1$ 正交，也与 $z=(1,1,-1,-1)$ 正交，满足

$$
Pv=\frac14\left(v-\frac14\mathbf 1(\mathbf 1^\top v)-\frac14z(z^\top v)\right)=v.
$$

这说明在 $\sigma=1$ 时，垂直于均值与标准化方向的扰动会被原样保留，其他方向被投影掉；此时谱范数为 1。

现在把输入改为 $x'=(1.1,1.1,0.9,0.9)$，即中心化向量变为 $(0.1,0.1,-0.1,-0.1)$，均值仍为 1，但标准差变为 $\sigma'=0.1$，标准化输出仍是 $z=(1,1,-1,-1)$，因此

$$
P'=\frac1{0.1}\left(I-\frac14\mathbf 1\mathbf 1^\top-\frac14zz^\top\right)=10P.
$$

对同一正交扰动 $v$，$P'v=10v$；也就是说，输入空间中的小方差方向被放大 10 倍。这直接解释了为什么初始化时若残差主干的方差很小、归一化层又放在梯度路径上（Post-LN），微小扰动会经过 $1/\sigma$ 放大；反之若方差很大，梯度会被压缩。实际模型还有 $\gamma$、$\varepsilon$ 与层间混合，但这个 $1/\sigma$ 项是最基本的放大机制。

### 例 2：有/无残差的两层标量网络

为看清“恒等路径”，先不考虑归一化，取每层 $F_\ell(x)=w_\ell x$，$w_1=w_2=0.1$，输入 $x_0=1$。无残差时

$$
x_2=w_2w_1x_0=0.01x_0,
\qquad
\frac{\partial x_2}{\partial x_0}=0.01.
$$

若堆叠 100 层，梯度为 $0.1^{100}=10^{-100}$，信号在反向传播中消失。带残差时，每层

$$
x_{\ell+1}=(1+w_\ell)x_\ell=1.1x_\ell,
$$

两层后 $x_2=1.21x_0$，对输入的导数为

$$
\frac{\partial x_2}{\partial x_0}=(1+w_1)(1+w_2)=1.21,
$$

其中展开为 $1+w_1+w_2+w_1w_2$：常数 1 就是两条恒等路径，$w_1+w_2$ 是单层路径，$w_1w_2$ 是双层交互路径。100 层时 $(1.1)^{100}\approx13{,}781$，不会像 $0.1^{100}$ 那样消失；但若 $w=0.5$，$(1.5)^{100}$ 约为 $4.1\times10^{17}$，说明残差同样会把大雅可比放大成爆炸。稳定性取决于 $1+w$ 的谱与归一化的位置，而不是“有残差就万事大吉”。

### 例 3：Pre-LN 的两层前向

取 $L=2$，忽略 $F$ 中的非线性，令每层 $F_\ell(u)=\delta u$，$\delta=0.1$，输入 $x_0$ 经归一化后每次输出尺度近似固定的 $z$。Pre-LN 前向为

$$
x_1=x_0+\delta\,\operatorname{LN}(x_0),\qquad
x_2=x_1+\delta\,\operatorname{LN}(x_1)=x_0+\delta\operatorname{LN}(x_0)+\delta\operatorname{LN}(x_1).
$$

最终隐藏状态是 $x_0$ 加上两个大小约 $\delta$ 的归一化增量；若 $L$ 很大且每层增量方向相近，$\|x_L\|$ 可随 $L$ 增长。后端的 final LN 会把它重新标准化，避免 logits 幅度依赖深度。这个例子也说明 Pre-LN 并非“没有方差问题”：它把问题从反向的连乘因子转移到了正向的最终尺度，因此 final LN 是实现的一部分，而不是可有可无的装饰。

## 变体、比较与设计权衡

| 诊断信号 | 更可能的结构原因 | 证据与下一步 |
| --- | --- | --- |
| 训练初期前几层梯度很大，需长 warmup | Post-LN 的 $1/\sigma$ 放大与深层因子乘积 | 检查各层 $\lVert\nabla x_\ell\rVert$、$\sigma_\ell$；尝试 Pre-LN、DeepNorm 或更小初始化 |
| 深层 loss 下降慢、梯度随深度快速衰减 | 连乘因子均值小于 1、饱和激活或归一化压缩 | 比较 Pre-LN、残差缩放、激活函数与初始化；不要只调学习率 |
| 训练后期 loss 尖峰、logits 过大 | Pre-LN 最终尺度漂移、小方差导致 $P$ 大 | 加 final LN/QK-Norm、检查梯度范数与权重范数、使用 warmup/梯度裁剪 |
| 改变归一化位置后初期收敛变快但后期不稳 | 恒等路径改善早期传播，却改变后期尺度和有效学习率 | 分别记录 pre/post 结构的梯度、激活方差与参数更新范数 |

Pre-LN 的吸引力在于把归一化放到子层分支，主干保留恒等映射，训练早期梯度更可用；代价是主干方差随深度变化，必须处理最终归一化。Post-LN 的吸引力在于每个子层输出都被重新标准化，理论上每层输入分布更一致；代价是归一化进入梯度主干，深层训练对初始化、warmup 和深度更敏感。DeepNorm 试图保留 Post-LN 的归一化结构，同时用 $\alpha,\beta$ 的缩放与初始化把更新界压住，适合希望保持 Post-LN 语义或已有大型 Post-LN 代码库的场景；它不是无代价的，$\alpha,\beta$ 依赖层数且需要与权重初始化、优化器联动。

## 常见误区、反例与失效条件

1. **“Pre-LN 总是比 Post-LN 更稳定。”** Pre-LN 改善的是初始化附近的梯度/优化条件，但没有消除大方差、过大学习率、坏数据或输出尺度漂移。若去掉 final LN，Pre-LN 在很深层可能产生越来越大的 logits，导致 softmax 饱和或采样不稳定；在极深或特殊任务上，Post-LN + DeepNorm/更好的初始化仍可能更好。
2. **“Post-LN 不能训练深层模型。”** 原始 Post-LN 确实在很深时对 warmup 敏感，但这不是数学上的不可能性。DeepNet 用残差缩放与初始化报告了千层 Transformer 的训练；结果依赖具体初始化、$N$、优化器与数据，不能外推成“任意 Post-LN 都能训练”。
3. **“残差连接本身保证梯度不消失。”** 若子层 $F$ 的雅可比非常大，或归一化层放在残差之后且 $\sigma$ 很小，梯度仍可能爆炸；反过来若 $\gamma$ 学得很小或经过大量压缩，恒等项的贡献也会被其他项抵消。残差只是提供一条候选路径，不是对参数更新的无条件下界。
4. **“归一化只看前向，和反向无关。”** LayerNorm 的雅可比是 $P$，其谱范数随 $1/\sigma$ 变化且包含投影；只检查前向激活的均值/方差为 1，并不能证明反向梯度尺度健康。应同时记录激活方差、梯度范数与更新范数。
5. **“Pre-LN 意味着不需要 warmup。”** 实际大模型训练仍常用 warmup，因为 Adam 的二阶动量、权重初始化、数据顺序与深层尺度都会造成早期不稳；Pre-LN 降低的是归一化位置带来的特定问题，不替代完整训练配方。
6. **“LayerNorm 放在哪里只是代码风格。”** 位置改变前向图与反向雅可比，进而改变可训练深度、学习率敏感性与最终输出尺度；迁移预训练权重时也不能只换一行代码而不检查兼容性。

## 研究前沿与开放问题

归一化位置是架构设计中的成熟组件，但“深层 Transformer 为什么稳定/为什么不稳定”仍没有统一答案。下面只列可追溯到来源的工作与边界：

- **Post-LN/Pre-LN 的理论与经验对照。** [Xiong et al.（2020，ICML）](source:preln-2022) 对 Post-LN 的梯度尺度给出分析，并展示 Pre-LN 在深层训练中的优势；这是本单元推导的主要来源，但分析依赖简化初始化和特定层结构，实际训练中的 $\gamma$、数据与优化器会改变常数。
- **DeepNorm 的千层扩展。** [Wang et al.（2022）](source:deepnet-2022) 通过 $\alpha$ 残差缩放与 $\beta$ 初始化报告千层 Transformer 的训练；该工作属于预印本/技术报告，证明的是其设定下的阶界，不能直接当作任意架构的收敛定理。
- **现代大模型的稳定性组合。** [OLMo 2（2024）](source:olmo2-2024) 等技术报告把两阶段训练、归一化位置/类型、QK-Norm 与优化器组合成稳定配方，[Qwen3（2025）](source:qwen3-2025) 等报告也公开了归一化与训练细节；这些是技术报告/预印本，结论受模型规模、数据与硬件影响。2025 年的 [Muon 规模化研究](source:liu-2025-muon) 进一步表明优化器、权重衰减与逐参数更新尺度会与深层稳定性相互作用，作者报告约 2 倍计算效率但需要独立复现。
- **开放问题。** ① 能否给出不依赖特定初始化、覆盖真实优化器的深层 Transformer 稳定训练充要条件？② Pre-LN 的最终尺度漂移与训练后的表示质量、校准和长度泛化有何因果关系？③ 在 FP8/BF16、专家并行与大规模宽度变化下，归一化位置与数值误差如何共同决定“稳定边界”？④ 自动搜索每层归一化类型/位置/缩放是否能在不同规模间迁移，还是只会过拟合小规模实验？

## 自测、推导与面试追问

**题 1（概念）。** 写出 Post-LN 与 Pre-LN 单个子层的公式，标出恒等路径分别在哪一步被归一化。

> 参考要点：Post-LN 为 $y=\operatorname{LN}(x+F(x))$，恒等项 $x$ 先与 $F(x)$ 相加，再经过 $\operatorname{LN}$；Pre-LN 为 $y=x+F(\operatorname{LN}(x))$，$x$ 直接进入输出，只有 $F$ 的输入归一化。实际模型每层有注意力与 FFN 两个子层。

**题 2（推导）。** 从 $z=(x-\mu\mathbf1)/\sigma$ 出发，推导 $\partial z/\partial x$，并说明当 $\sigma=0.1$、维度 $d=4$ 且 $z^\top z=4$ 时谱范数是多少。

> 参考要点：用 $\partial\mu/\partial x=\mathbf1^\top/d$ 与 $\partial\sigma/\partial x=z^\top/d$，得到 $P=\frac1\sigma(I-\frac1d\mathbf1\mathbf1^\top-\frac1d zz^\top)$。$\sigma=0.1$ 时，在正交于 $\mathbf1,z$ 的子空间上特征值为 $1/0.1=10$，故谱范数为 10（当 $d>2$ 时该子空间非空；$d=4$ 时为 10）。

**题 3（计算）。** 在无归一化的两层标量残差网络 $x_{\ell+1}=x_\ell+w_\ell x_\ell$ 中，取 $w_1=w_2=0.2$，$x_0=1$，求 $x_2$ 以及 $\partial x_2/\partial x_0$；若每层改为 $w_\ell=0.2$ 但去掉残差，结果如何？

> 参考要点：残差：$x_2=(1.2)^2=1.44$，导数为 $(1.2)^2=1.44$，展开为 $1+0.2+0.2+0.04$。无残差：$x_2=0.2^2=0.04$，导数为 $0.04$。可见残差保留了恒等路径，但也会把大于 1 的因子叠乘；它不保证稳定。

**题 4（诊断）。** 一个 48 层 Pre-LN 模型在训练后期损失下降，但 logits 的方差从 2 增至 150，采样温度需要不断调低。最可能的机制是什么？给出两个检查与一个修复。

> 参考要点：Pre-LN 主干每层加上归一化子层增量，最终未归一化的隐藏状态尺度随深度/训练增长；若没有 final LN 或 final LN 参数漂移，logits 会变大并让 softmax 饱和。检查最后隐藏层的逐维方差、logits 方差以及 final LN 是否启用/是否加载正确；修复包括在输出前加 final LN、检查 $\gamma$ 初始化与权重衰减、使用 logit soft-capping 或 QK-Norm，并在小规模上对比温度校准。

**题 5（面试追问）。** DeepNorm 的 $\alpha=(2N)^{1/4}$、$\beta=(8N)^{-1/4}$ 是否意味着层数越多 $\alpha$ 越大越好？请从初始化尺度和优化角度解释。

> 参考要点：不是。$\alpha$ 增大主干权重，$\beta$ 缩小分支初值，两者必须与 $N$、归一化输入尺度和初始化方差共同满足阶界；$\alpha$ 过大可让主干尺度爆炸且梯度病态，$\beta$ 过小会让子层初始更新趋近零、学习变慢。该公式是特定 DeepNorm 分析/架构下的配置，不能脱离条件单独使用。

## 参考资料与覆盖检查

- [Xiong et al., 2020: On Layer Normalization in the Transformer Architecture](source:preln-2022) — Post-LN 与 Pre-LN 的梯度分析和实验；ICML 2020。
- [Ba, Kiros & Hinton, 2016: Layer Normalization](source:ba-2016) — LayerNorm 定义与动机；预印本。
- [Wang et al., 2022: DeepNet](source:deepnet-2022) — DeepNorm 的残差缩放与初始化；预印本/技术报告。
- [OLMo 2, 2024](source:olmo2-2024) — 两阶段预训练与稳定性实践的技术报告；预印本。
- [Liu et al., 2025: Muon is Scalable for LLM Training](source:liu-2025-muon) — 优化器与深层训练稳定性的前沿讨论；预印本，需独立复现。
- [Qwen3 Technical Report, 2025](source:qwen3-2025) — 现代开放模型架构与训练细节；技术报告。

**覆盖检查。** 本单元覆盖了 Norm Placement 的四个要点：Post-LN 的深层梯度敏感与 warmup、Pre-LN 的恒等通路与更快收敛、Pre-LN 最终输出尺度偏大与 final LN、DeepNorm 通过 $\alpha$ 缩放与初始化扩展到极深层。具体 LayerNorm/RMSNorm 的公式、QK-Norm 与参数化放在 [LayerNorm、RMSNorm 与 QK-Norm](unit:core.arch.block.norm-type)；SwiGLU/FFN 结构放在 [前馈网络、激活与 SwiGLU](unit:core.arch.block.ffn)，避免重复。评分时重点检查推导条件、数值例与失效边界，而不是仅记住“Pre-LN 更好”。
