---
uid: core.pretrain.optim.optimizers
kind: unit
title: Adam、AdamW 与低显存优化器
description: 从一阶与二阶动量出发推导 Adam 与解耦权重衰减的 AdamW，并分析因子化二阶矩的 Adafactor 与层自适应 LAMB 的显存、收敛条件和大批量适用边界。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

大语言模型预训练要在数十亿至数千亿参数上最小化下一 token 的负对数似然。优化器决定每一步参数更新的方向与幅度，其影响同时体现在优化质量、训练稳定性与显存/带宽开销三处。以 AdamW 为例，$N$ 个参数需要保存一阶动量 $m$ 与二阶动量 $v$，若都以 fp32 存储，优化器状态为 $2N\times 4$ 字节。对 7B 模型，仅这两项就是约 56 GB；再加上 fp32 主权重与梯度，参数相关内存已接近百 GB，长序列激活还要另行占用。另一方面，当 batch size 从数千扩到数万时，梯度噪声减小、学习率需要放大，逐坐标自适应的 Adam 更新在部分层上可能相对权重范数过大，导致训练不稳定。这就产生了本单元要回答的三个递进问题：

1. Adam 为什么用一阶动量与二阶动量，偏差校正解决了什么？
2. AdamW 的“解耦权重衰减”与 Adam 中的 L2 正则究竟差在哪里？
3. 在显存受限或 batch 极大的预训练里，Adafactor 与 LAMB 分别如何修改 Adam 的状态与步长，代价和边界是什么？

学完本单元，你应能：

- 默写 Adam 的更新式，并用指数加权展开证明偏差校正因子 $1-\beta^t$ 的来源；
- 写出 AdamW 的解耦更新式，指出它和 L2-Adam 在坐标级衰减幅度上的差异，并能手算一步；
- 说明 Adafactor 如何用行、列统计得到因子化二阶矩，计算其状态显存与近似误差来源；
- 解释 LAMB 的层信任比如何把每层相对更新幅度约束在 $\alpha_t$ 附近，并说明其大批量证据的适用规模；
- 根据模型规模、硬件显存与批大小选择优化器，识别“步长恒等于学习率”“Adafactor 无损省显存”等常见误区。

## 先修与直觉

本单元默认你已掌握[优化基础](topic:fnd.ml.optimization)中的梯度下降、动量与正则化，以及[深度学习训练](topic:fnd.dl.training)中的反向传播、mini-batch 训练与混合精度。预训练视角可对照[预训练与数据方向](branch:core.pretrain)和[训练优化主题](topic:core.pretrain.optim)；相邻的[学习率调度](unit:core.pretrain.optim.schedules)、[批大小与临界批大小](unit:core.pretrain.optim.batch-lr)、[稳定性](unit:core.pretrain.optim.stability)与[混合精度](unit:core.pretrain.optim.precision)会从不同侧面补充本单元。

**直觉图像。** 把梯度下降想成在崎岖地形中下山：普通 SGD 对所有坐标使用同一个步长倍率，遇到某些方向梯度极大、某些方向梯度极小，要么大方向震荡、要么小方向走不动。Adam 像给每个坐标配一个“自动档”：一阶动量记录最近的下降方向是否一致，二阶动量记录该坐标最近梯度的典型幅度，二者相除后把不同坐标的步长拉到相近的 $\alpha$ 量级。偏差校正是因为动量从零初始化，早期平均值被 $1-\beta^t$ 压小；除以这个因子后，第一步的估计就回到当前梯度本身。

AdamW 的直觉是把“沿目标函数下降”和“把权重往零拉”看作两件事：前者由自适应梯度决定，后者每步固定收缩 $(1-\alpha\lambda)$，不再经过二阶动量的缩放。Adafactor 的直觉是：二阶统计量是一个巨大矩阵，但若每行、每列的整体尺度能解释大部分方差，就用行向量与列向量的外积代替完整矩阵，代价是丢失行列内部的精细差异。LAMB 的直觉是：对每一层，先算出 Adam 方向，再把该层更新向量缩放到其权重范数的固定比例，使“这一步把这一层改动了多少”与层间梯度大小无关。

**适用边界。** 这些直觉不能替代条件：Adam 的坐标自适应不等于二阶优化，它忽略参数间的非对角曲率；偏差校正只在“梯度分布近似平稳”的推导假定下给出无偏解释；Adafactor 的秩一因子化只在二阶矩矩阵近似可分行列尺度时准确；LAMB 的信任比只控制层范数比例，并不能把任意大 batch 变成无条件稳定。

## 严格定义、符号与假设

设预训练目标为

$$
\min_{\theta\in\mathbb R^N}\mathcal L(\theta)=\mathbb E_{x\sim\mathcal D}\big[\ell(x;\theta)\big],
$$

在第 $t$ 步，从训练集（或数据流）取小批量 $B_t$，计算随机梯度

$$
g_t=\frac{1}{|B_t|}\sum_{x\in B_t}\nabla_\theta \ell(x;\theta_{t-1}).
$$

| 符号 | 含义与形状 |
| --- | --- |
| $\theta_t\in\mathbb R^N$ | 第 $t$ 步后的参数；混合精度下另有 fp32 主权重副本 |
| $g_t\in\mathbb R^N$ | 当前步梯度，可来自 bf16/fp16 计算但在 fp32 中累计 |
| $\alpha$ 或 $\alpha_t$ | 学习率（标量，可随步数调度） |
| $\beta_1,\beta_2\in[0,1)$ | 一阶、二阶指数滑动平均的衰减系数 |
| $m_t,v_t\in\mathbb R^N$ | 一阶、二阶矩估计，初值 $m_0=v_0=0$ |
| $\hat m_t,\hat v_t$ | 偏差校正后的一阶、二阶估计 |
| $\epsilon$ | 防止除零的数值稳定项；其位置影响小梯度行为 |
| $\lambda\ge 0$ | 权重衰减系数（weight decay） |
| $\odot$ | 逐元素乘法；$\sqrt{\cdot}$ 为逐元素开方 |
| $G_t\in\mathbb R^{m\times n}$ | 矩阵参数的梯度；$R_t\in\mathbb R^m$、$C_t\in\mathbb R^n$ 为 Adafactor 的行、列因子 |
| $U_t,\hat U_t$ | Adafactor 的未裁剪、裁剪后更新方向 |
| $r_t$ | LAMB 中每层的信任比（trust ratio） |

**假设与约定。**（1）目标函数可微，随机梯度满足 $\mathbb E[g_t\mid\theta_{t-1}]=\nabla\mathcal L(\theta_{t-1})$；真实数据常相关、混合精度有舍入，因此这只是理想化。（2）$\beta_1,\beta_2$ 视为固定超参数；偏差校正等式是纯代数，而其“无偏”解释依赖梯度二阶矩近似平稳。（3）Adam 与 LAMB 是逐坐标对角预条件方法，不建模参数间非对角 Hessian；LAMB 还需要按层组织参数。（4）Adafactor 对二维矩阵参数使用因子统计，一维参数需单独处理；混合精度训练中优化器状态与主权重通常保留 fp32。（5）收敛理论通常还需 $L$-光滑、梯度噪声有界等条件；本单元不把非凸随机优化的充分条件当作 Transformer 上的充分保证。定义、代数恒等式、经验规律与开放问题在正文中分别标明。

## 推导、证明与机制

### Adam：偏差校正的一阶与二阶矩

Adam 维护两个指数滑动平均：

$$
m_t=\beta_1 m_{t-1}+(1-\beta_1)g_t,\qquad v_t=\beta_2 v_{t-1}+(1-\beta_2)(g_t\odot g_t).
$$

把递推展开，得到

$$
m_t=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{t-i}g_i,
$$

其权重之和为 $1-\beta_1^t$。若假定在局部窗口中 $\mathbb E[g_i]=g$ 近似不变，则

$$
\mathbb E[m_t]=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{t-i}g=(1-\beta_1^t)g.
$$

因此早期 $m_t$ 系统性地小于 $g$，偏差校正定义为

$$
\hat m_t=\frac{m_t}{1-\beta_1^t},\qquad \hat v_t=\frac{v_t}{1-\beta_2^t},
$$

于是 $\mathbb E[\hat m_t]=g$，二阶矩同理满足 $\mathbb E[\hat v_t]\approx\mathbb E[g\odot g]$。第一步有 $m_1=(1-\beta_1)g_1$、$v_1=(1-\beta_2)(g_1\odot g_1)$，校正后 $\hat m_1=g_1$、$\hat v_1=g_1\odot g_1$。Adam 的更新为

$$
\theta_t=\theta_{t-1}-\alpha_t\,\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}.
$$

逐坐标写成第 $j$ 维：$\Delta\theta_{t,j}=-\alpha_t\hat m_{t,j}/(\sqrt{\hat v_{t,j}}+\epsilon)$。若某坐标梯度方向一致且 $|\hat m_{t,j}|\approx\sqrt{\hat v_{t,j}}$，步长接近 $\alpha_t$；若梯度正负交替，$\hat m_{t,j}$ 被抵消而 $\hat v_{t,j}$ 保持较大，步长自动缩小。这正是“每坐标自适应”的机制来源。

还要纠正一个常见直觉：步长并不总恰好等于 $\alpha_t$。当 $\beta_1\le\beta_2$ 且忽略 $\epsilon$ 时，由 Cauchy–Schwarz 不等式，

$$
\frac{|\hat m_{t,j}|}{\sqrt{\hat v_{t,j}}}\le\sqrt{\frac{1-\beta_1}{1-\beta_2}\cdot\frac{1-\beta_2^t}{1-\beta_1^t}}.
$$

当 $t\to\infty$，上界趋于 $\sqrt{(1-\beta_1)/(1-\beta_2)}$。对 $\beta_1=0.9,\beta_2=0.95$ 约为 $1.41$，对 $\beta_2=0.999$ 约为 $10$；因此连续同向梯度时更新幅度可以显著超过 $\alpha_t$。第一步校正后则近似为 $\alpha_t\,\mathrm{sign}(g_1)$，呈符号下降特征，解释了大学习率下早期 i 易于震荡，也解释了为什么[学习率调度](unit:core.pretrain.optim.schedules)普遍需要 warmup。$\epsilon$ 放在根号外时，在 $\hat v$ 很小时会压低步长，位置不同会改变小梯度坐标的行为。

### AdamW：解耦权重衰减

先看把 L2 正则加入目标的做法。最小化 $\mathcal L(\theta)+\frac{\lambda}{2}\|\theta\|_2^2$ 会在梯度中加 $\lambda\theta_{t-1}$，即

$$
g_t^{\mathrm{L2}}=g_t+\lambda\theta_{t-1}.
$$

若直接把这个梯度送入 Adam 的 $m_t,v_t$，权重衰减项会与任务梯度一起被二阶矩归一化：梯度历史大的坐标 $\sqrt{\hat v_{t,j}}$ 大，同样的 $\lambda\theta_j$ 被压得更小；梯度历史小的坐标反而受到相对更强的收缩。衰减强度因此依赖坐标的梯度统计，不是均匀的权重收缩。

AdamW 把任务梯度用于矩估计，而把收缩单独作用在参数上：

$$
\theta_t=(1-\alpha_t\lambda)\theta_{t-1}-\alpha_t\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}.
$$

等价地，先做自适应步 $\theta'=\theta_{t-1}-\alpha_t\hat m_t/(\sqrt{\hat v_t}+\epsilon)$，再收缩 $\theta_t=(1-\alpha_t\lambda)\theta'$（当 $\lambda$ 小时二者差高阶项 $O(\alpha_t^2\lambda)$）。此时每个坐标的相对收缩都是 $(1-\alpha_t\lambda)$，与 $\hat v_t$ 无关；权重衰减成为真正与梯度更新解耦的正则。原文与后续复现表明，在多种视觉与语言任务上解耦权重衰减比耦合 L2 获得更好的泛化与正则效果（[Loshchilov & Hutter，2019](source:adamw-2017)），但这是经验结论，依赖 $\alpha_t$、$\lambda$、batch 与训练时长，不是“必然更好”的定理。另一个直接后果是：衰减强度乘以 $\alpha_t$，因此学习率衰减到接近零时，权重衰减也同步减弱；$\lambda$ 与学习率日程不能独立调参。

### Adafactor：因子化二阶矩

Adam 的显存大头之一是每个参数一个 $v$ 值。对矩阵参数 $W\in\mathbb R^{m\times n}$、梯度 $G_t\in\mathbb R^{m\times n}$，Adafactor 不再保存 $m\times n$ 个二阶矩，而是用行、列两个向量近似。先计算带数值下限的平方梯度 $Q_t=G_t\odot G_t+\epsilon_1$，再取

$$
r_{t,i}=\frac1n\sum_{j=1}^{n}Q_{t,ij},\qquad c_{t,j}=\frac1m\sum_{i=1}^{m}Q_{t,ij},
$$

并维护指数平均

$$
R_t=\beta_2 R_{t-1}+(1-\beta_2)r_t,\qquad C_t=\beta_2 C_{t-1}+(1-\beta_2)c_t.
$$

用外积构造近似的完整二阶矩矩阵：

$$
\hat V_{t,ij}=\frac{R_{t,i}C_{t,j}}{\bar R_t},\qquad \bar R_t=\frac1m\sum_{k=1}^{m}R_{t,k}.
$$

若 $R_i\approx v$、$C_j\approx v$，则 $R_iC_j/\bar R_t\approx v$，与完整二阶矩同阶。它的秩为 1；当 $Q_{ij}$ 可写成 $a_i b_j$ 时精确，否则会丢失行内/列内的独立波动。例如 $Q=\begin{pmatrix}4&1\\1&4\end{pmatrix}$ 的行均值与列均值都为 $(2.5,2.5)$，近似矩阵全为 $2.5$，对角线上的 $4$ 与 $1$ 都被抹平；而 $Q=\begin{pmatrix}4&2\\2&1\end{pmatrix}$ 行均值为 $(3,1.5)$、列均值为 $(3,1.5)$，除以 $\bar R=2.25$ 后精确还原原矩阵。随后 Adafactor 使用

$$
U_t=\frac{G_t}{\sqrt{\hat V_t}+\epsilon_2},\qquad \hat U_t=\frac{U_t}{\max\big(1,\mathrm{RMS}(U_t)/d\big)},\qquad W_t=W_{t-1}-\alpha_t\hat U_t,
$$

其中 RMS 为均方根，$d$ 为更新裁剪阈值（常取 1），$\alpha_t$ 常取相对步长（如随 $t^{-1/2}$ 衰减并配合下限/预热），一阶动量默认省略或可选。实务实现可能还加入参数 RMS 缩放、更新裁剪与 eps 处理，具体实现细节需以源码为准；这些设计共同补偿因子化近似与无动量带来的优化偏差。

显存上，每个 $m\times n$ 矩阵从 $mn$ 个状态降为 $m+n$ 个，方阵 $d\times d$ 的压缩比为 $(m+n)/(mn)=2/d$；嵌入矩阵 $V\times d$ 则从 $Vd$ 降为 $V+d$。但一维参数（LayerNorm 缩放、偏置）若仍需完整二阶矩，会额外占用 $O(d)$，通常相对总量很小。Adafactor 的能量收益主要来自优化器状态；它不减少激活显存，长上下文训练仍可能被激活主导。

### LAMB：层自适应更新幅度

LAMB 沿用 Adam 的一、二阶矩与偏差校正，再为每个层 $\ell$ 引入信任比。设

$$
u_t=\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}+\lambda\theta_{t-1},\qquad r_t=\frac{\|\theta_{t-1}\|_2}{\|u_t\|_2},
$$

则

$$
\theta_t=\theta_{t-1}-\alpha_t\,r_t\,u_t.
$$

于是对该层有 $\|\Delta\theta_{t,\ell}\|_2=\alpha_t\|\theta_{t-1,\ell}\|_2$（忽略数值截断），即每层的相对更新长度近似为常数 $\alpha_t$，与该层梯度范数、二阶矩尺度无关。大模型的不同层、不同张量权重量级差异很大，这种层归一化让每层都以相同比例被改动，避免“某些层一步走得太远”。LAMB 对 $u_t$ 的范数常加 $\epsilon$ 或上下限截断，防止 $\|u_t\|\to 0$ 时 $r_t$ 爆炸；也有实现把 $\lambda\theta$ 放在信任比之外，或采用 LARS 风格的原始梯度版本，这些细节会改变大 batch 行为。原文在 BERT 预训练上报告了数万级 batch（最高到 64K 量级）在给定步数下达到可比精度（[You et al.，2020](source:lamb-2019)）；这是特定模型、数据与超参数的证据，不等于任意大规模语言模型 batch 都能无损放大。

## 算法、机制与复杂度

**AdamW 单步伪代码（混合精度下 $\theta$ 指 fp32 主权重）。**

```text
输入: θ ∈ R^N (fp32 主权重), g_t, m_{t-1}, v_{t-1}, α_t, β1, β2, ε, λ
输出: θ_t, m_t, v_t
m_t ← β1 ⊙ m_{t-1} + (1 - β1) ⊙ g_t
v_t ← β2 ⊙ v_{t-1} + (1 - β2) ⊙ (g_t ⊙ g_t)
m̂_t ← m_t / (1 - β1^t);  v̂_t ← v_t / (1 - β2^t)
u_t ← m̂_t / (sqrt(v̂_t) + ε)
θ_t ← θ_{t-1} - α_t ⊙ (u_t + λ ⊙ θ_{t-1})
返回 θ_t, m_t, v_t
```

**Adafactor 对单个矩阵参数的伪代码（因子化、无一阶动量版本）。**

```text
输入: W ∈ R^{m×n}, G ∈ R^{m×n}, R_prev ∈ R^m, C_prev ∈ R^n,
      β2, ε1, ε2, d, α_t
输出: W_t, R_t, C_t
Q ← G ⊙ G + ε1
r ← mean_j Q[:, j]          # m 维行均值
c ← mean_i Q[i, :]          # n 维列均值
R_t ← β2 ⊙ R_prev + (1 - β2) ⊙ r
C_t ← β2 ⊙ C_prev + (1 - β2) ⊙ c
V̂ ← (R_t ⊗ C_t) / mean(R_t) # 广播成 m×n
U ← G / (sqrt(V̂) + ε2)
s ← RMS(U)
U ← U / max(1, s / d)
W_t ← W_{t-1} - α_t ⊙ U
返回 W_t, R_t, C_t
```

**复杂度。** 记参数总量为 $N$。Adam/AdamW 每步时间 $O(N)$，优化器状态为 $m,v$ 共 $2N$ 个标量；混合精度通常另存 $N$ 个 fp32 主权重与梯度。Adafactor 每步仍为 $O(N)$ 逐元素运算加行、列归约，状态为 $\sum_{\text{矩阵}}(m_i+n_i)$ 个因子，方阵层近似 $O(N/d)$，一维参数另行计算。LAMB 每步 $O(N)$ 再加每层两次范数归约，状态与 Adam 同为 $2N$ 左右，不带来显存节省。分布式训练中，数据并行需要梯度 all-reduce；ZeRO/FSDP 可把状态分片，但 Adafactor 的因子更小、通信/带宽更省，而 LAMB 的信任比依赖完整分层范数，分片时通常仍可对每层局部或聚合后计算。数值实现应使用 fp32 累计 $\hat m,\hat v$，注意 $\epsilon$ 位置、$\beta_2$ 过大导致对突变响应变慢，以及低精度下小学习率更新被舍入掉的问题。

## 手算示例

取 $\beta_1=0.9$、$\beta_2=0.99$、$\alpha=0.1$、$\epsilon=10^{-8}$，初始 $\theta_0=(1.0,1.0)$，前两步梯度为 $g_1=(2.0,1.0)$、$g_2=(0.0,2.0)$。所有运算逐坐标进行。

**第 1 步：**

$$
m_1=0.1\,g_1=(0.2,0.1),\qquad v_1=0.01\,(g_1\odot g_1)=(0.04,0.01).
$$

偏差校正：$1-0.9^1=0.1$，$1-0.99^1=0.01$，故

$$
\hat m_1=(2.0,1.0),\quad \hat v_1=(4.0,1.0),\quad \sqrt{\hat v_1}=(2.0,1.0).
$$

于是 $u_1\approx(1.0,1.0)$，$\Delta\theta_1=-0.1\,u_1=(-0.1,-0.1)$，$\theta_1=(0.9,0.9)$。第一步恰好出现“每坐标幅度约等于 $\alpha$”的符号下降。

**第 2 步：**

$$
m_2=0.9(0.2,0.1)+0.1(0.0,2.0)=(0.18,0.29),
$$
$$
v_2=0.99(0.04,0.01)+0.01(0.0,4.0)=(0.0396,0.0499).
$$

此时 $1-0.9^2=0.19$，$1-0.99^2=0.0199$，所以

$$
\hat m_2=(0.947368,1.526316),\qquad \hat v_2=(1.989950,2.507538),
$$
$$
\sqrt{\hat v_2}=(1.410656,1.583521),\qquad u_2=(0.671580,0.963902).
$$

更新 $\Delta\theta_2=-0.1\,u_2=(-0.067158,-0.096390)$，得到

$$
\theta_2=(0.832842,0.803610).
$$

可以看到：坐标 1 的当前梯度为 0，$\hat m$ 因历史下降而减小，步长缩到 $0.067$；坐标 2 当前梯度为 2，二阶动量还未追上新梯度，步长接近 $\alpha$。这就是同一学习率下不同坐标步长不同的数值体现。

**AdamW 的权重衰减。** 在同一第 2 步、相同 $\theta_1$ 与矩估计下取 $\lambda=0.1$，则衰减项为 $\alpha\lambda\theta_1=0.01(0.9,0.9)=(0.009,0.009)$，更新变为

$$
\theta_2^{\mathrm{AdamW}}=(0.9-0.067158-0.009,\;0.9-0.096390-0.009)=(0.823842,0.794610).
$$

每个坐标都被乘上 $1-0.01=0.99$ 再走自适应步；如果改成 L2-Adam，$\lambda\theta_1$ 会进入 $g_2$，进一步改变 $m_2,v_2$，其衰减量再除以 $\sqrt{\hat v_{2,j}}$，不再是与坐标无关的固定收缩。

**Adafactor 因子化一步。** 若某 $2\times2$ 矩阵的平方梯度为 $Q=\begin{pmatrix}4&1\\1&4\end{pmatrix}$，行均值 $r=(2.5,2.5)$，列均值 $c=(2.5,2.5)$，$\bar R=2.5$，则 $\hat V$ 的四个元素均为 $2.5$；真实值为 $4,1,1,4$。若梯度模式是 $Q=\begin{pmatrix}4&2\\2&1\end{pmatrix}$ 则可精确还原。这既展示了近似误差，也说明为什么行/列尺度差异大时 Adafactor 往往有效，而行内模式复杂时可能退化。

## 变体、比较与权衡

| 优化器 | 优化器状态（除主权重/梯度） | 核心更新特征 | 典型用途与代价 |
| --- | --- | --- | --- |
| SGD + 动量 | 约 $N$ 个动量 | 全局标量步长，无逐坐标缩放 | 显存/计算最省；Transformer 预训练对 lr 极敏感，通常不作默认 |
| Adam | $m,v$ 共 $2N$ | 偏差校正 + 对角自适应 + L2 耦合 | 自适应基准；$\lambda$ 会受 $\hat v$ 缩放影响 |
| AdamW | $m,v$ 共 $2N$ | 对角自适应 + 解耦权重衰减 | 当前 Transformer 预训练默认选择；仍受显存与大批量稳定性约束 |
| Adafactor | 矩阵因子约 $\sum(m+n)$，无默认 $m$ | 秩一行列二阶矩 + 更新裁剪/相对步长 | 显存受限时最直接；需重调 lr、相对步长、裁剪与 eps，质量依规模而定 |
| LAMB | $m,v$ 共 $2N$ + 每层标量 | Adam 方向 × 层信任比 | 超大批量（数万级）训练；不省显存，信任比需裁剪且 LLM 规模证据有限 |

**Muon 与矩阵正交化路线。** 与逐坐标自适应不同，Muon 对矩阵参数的动量做正交化（常用 Newton–Schulz 迭代近似极分解），使更新方向在不同奇异方向上更均衡，再配合权重衰减与按参数尺度调整的更新幅度。Li 等（2025）报告在计算最优设定下相较 AdamW 约有 2 倍计算效率，并在 Moonlight 3B/16B MoE、5.7T token 上验证可扩展性；这些结果来自特定模型、数据与超参配方，尚不能推出 Muon 在所有架构/规模上更优（见 [Muon is Scalable for LLM Training](source:liu-2025-muon)）。工程上通常仍需对 embedding、输出头、归一化等非矩阵参数保留 AdamW 类更新，并重新扫描学习率、weight decay 与更新尺度；矩阵正交化的每步开销、并行实现与数值稳定性也必须计入端到端成本。是否采用应以相同预算下的时间到目标损失、稳定性与总成本对照，而不是只看“每 token 更快”。

在方案选择上：绝大多数基座预训练以 **AdamW** 为起点，因为其矩估计、偏差校正与裁剪/调度配合成熟，[DeepSeek-V3 技术报告](source:deepseek-v3-2024)在 671B 总参数 MoE 上也报告采用 AdamW 并给出 $\beta_1=0.9,\beta_2=0.95$、weight decay $0.1$ 等配置（属于该报告的具体设置，不是普适最优）。当优化器状态显存成为硬瓶颈、且团队能在目标数据上复现损失时，再考虑 **Adafactor**；论文在 T5 等模型上展示了低显存优势，但秩一假设与无动量意味着不能假定与 AdamW 完全等价。只有在 batch 极大、需要按层约束相对改动时，**LAMB** 的信任比才直接针对问题，但其证据多来自 BERT 级任务，现代超大批量 LLM 也常通过 warmup、梯度裁剪与μP/调度配合 AdamW 解决。

| 显存项目（$N=10^{10}$，约 $d=4096$ 的方阵层，fp32 每元素 4 字节） | 元素数量级 | 显存 |
| --- | --- | --- |
| fp32 主权重 | $10^{10}$ | 40 GB |
| 梯度（按 fp32 计） | $10^{10}$ | 40 GB |
| Adam 一阶动量 $m$ | $10^{10}$ | 40 GB |
| Adam 二阶动量 $v$ | $10^{10}$ | 40 GB |
| Adafactor 行+列因子 $R,C$ | 约 $2N/d\approx4.88\times10^6$ | 约 0.02 GB |

因此在相同主权重与 fp32 梯度口径下，AdamW 的优化器状态约 80 GB、总参数相关内存约 160 GB；Adafactor 状态约 0.02 GB（一维参数另计），总参数相关内存约 80.02 GB。实际系统可用 bf16 存部分张量、用 ZeRO/FSDP 分片、CPU offload，或把动量也低精度化，所以表中数字用于比较数量级而非复现具体框架；激活、通信缓冲和临时工作区另算。

## 成立条件、反例、误区与局限

1. **误区：“Adam 每步更新幅度一定等于 $\alpha$。”** 偏差校正只保证平稳假设下估计的期望正确，不保证 $\hat m/\sqrt{\hat v}$ 的绝对值恒为 1。上面的 Cauchy–Schwarz 上界表明它可达 $\sqrt{(1-\beta_1)/(1-\beta_2)}$ 倍；连续同向梯度、$\beta_2$ 很大时，实际步长可明显超过 $\alpha$，这也是早期需要 warmup 与梯度裁剪的原因之一。反过来，小梯度加上 $\epsilon$ 会让实际步长远小于 $\alpha$。
2. **误区：“AdamW 的 weight decay 就是 Adam 加 L2 正则。”** 两者在数值上不同：L2 项进入 $m,v$ 并被自适应分母缩放，强梯度坐标被弱收缩；AdamW 是独立的 $(1-\alpha\lambda)$ 收缩，并且当学习率变小时衰减同步变小。把 Adam 中的 L2 系数直接迁移到 AdamW 的 $\lambda$ 往往会得到不同有效正则强度。
3. **误区：“Adafactor 只是把 Adam 状态压小，优化行为不变。”** 因子化 $\hat V_{ij}=R_iC_j/\bar R$ 强制秩一结构，无法表示行内差异（如 $Q=\begin{pmatrix}4&1\\1&4\end{pmatrix}$ 被拉平为 2.5）；默认不使用一阶动量、采用相对步长与更新裁剪也改变了轨迹。其在 T5 等规模上的结果不能自动外推到任意百亿/千亿参数 LLM；小内存场景还要单独验证长程损失与稳定性。
4. **误区：“LAMB 的层信任比保证任意大 batch 都无损失。”** 信任比只约束每层更新范数相对权重范数的比例；当 $\|u_t\|$ 很小或权重范数异常时比值可能病态，需要截断；层间共享学习率、全局权重衰减、$\beta_2$ 与 warmup 仍影响稳定性。论文的 64K 级结果属于 BERT 预训练的具体设置，不能推出任意模型、序列长度和训练时长下都成立。
5. **误区：“$\beta_2$ 越接近 1 越平滑越好 / 低精度保存优化器状态无所谓。”** $\beta_2$ 越大，二阶矩对最近梯度突变的响应越慢，遇到异常 batch 时可能来不及压低步长；许多 LLM 预训练改用 $\beta_2=0.95$ 或 $0.98$ 而不是 $0.999$。低精度保存 $m,v$ 还会遇到舍入、非规格化数与 $\alpha$ 很小时的更新丢失；混合精度细节见[混合精度单元](unit:core.pretrain.optim.precision)，其与损失缩放/缩放因子共同决定可用性。

**失效条件总结。** 当梯度分布强非平稳、异常 batch 频繁、权重衰减与调度强耦合、或参数矩阵二阶矩明显非可分时，上述近似方法的保证会削弱。对角自适应在病态曲率方向上可能收敛慢；Adafactor 的秩一近似在行/列统计不能解释方差时误差大；LAMB 的层范数假设在层内参数尺度极不均匀（如 embedding 与 LayerNorm 混在同一组）时尤其需要分组与裁剪。工程上应监控梯度范数、更新范数、权重范数、各层 trust ratio、loss spike 与优化器状态溢出，而不是只看最终 loss。

## 前沿与开放问题

- **AdamW 仍是前沿 LLM 的默认基线。** [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（2024，技术报告/预印本）在 671B 总参数、37B 激活的 MoE 预训练中报告使用 AdamW（含 $\beta_1=0.9,\beta_2=0.95$、weight decay $0.1$、梯度裁剪等配置）并结合 FP8 训练。这是特定模型与基础设施的证据，说明“AdamW + 稳定性工程”仍是大规模训练的现实基线，而非证明其他优化器无效。
- **精度与优化器状态的前沿。** [Scaling Laws for Precision](source:precision-scaling-2024)（2024，预印本）指出低精度训练与推理会偏离全精度缩放律，模型尺寸与数据量的最优配比会改变。这引出开放问题：把 $m,v$ 或主权重压到 bf16/fp8 时，如何保持小学习率下的更新精度、如何设计块级缩放与误差反馈；目前不同硬件和实现的报告仍不充分。
- **调度与优化器的耦合。** [Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations](source:beyond-horizon-2024)（2024，预印本）显示在固定算力下，常数学习率加末端冷却可延长训练并改变最优模型尺寸与训练时长配比。若学习率长期保持常数，AdamW 的 $\lambda$ 有效作用、$\beta_2$ 对长期梯度统计的响应以及 batch size 选择都要重新校准；这属于[学习率调度单元](unit:core.pretrain.optim.schedules)与本单元的交叉开放问题。
- **宽度迁移与层自适应。** [μP](source:mup-2022)（2022，同行评议）通过宽度相关的参数化让最优超参数可跨宽度零样本迁移，常与 AdamW 配合；但 μP 不是优化器替代品，层自适应 LAMB 与 μP、极大 batch 的组合理论仍缺统一结论。开放式问题包括：能否设计既省显存又保留一阶动量与稳定性的因子化/低秩预条件器；如何给 weight decay、$\beta_2$、$\epsilon$ 建立随宽度与 batch 的缩放规则；如何从优化器状态角度解释并预防 loss spike。

## 自测与面试追问

以下为自测题，用于检查理解，不是企业真题。

1. **概念：为什么 Adam 需要偏差校正？** 答：从零初始化开始，$m_t$ 是权重和为 $1-\beta_1^t$ 的加权平均，早期被压小；除以 $1-\beta_1^t$ 后在平稳梯度假定下得到无偏尺度，第一步 $\hat m_1=g_1$、$\hat v_1=g_1^2$，否则早期更新尺度依赖 $\beta$ 且随 $t$ 漂移。
2. **推导：写出 Adam 的逐坐标步长上界，并说明 $\beta_1=0.9,\beta_2=0.999$ 的含义。** 答：忽略 $\epsilon$，利用 Cauchy–Schwarz 可得 $|\hat m_j|/\sqrt{\hat v_j}\le\sqrt{(1-\beta_1)(1-\beta_2^t)/[(1-\beta_2)(1-\beta_1^t)]}$，长期上界为 $\sqrt{0.1/0.001}\approx10$。说明步长可以远超 $\alpha$，并非“永远等于学习率”；这也促使 warmup、裁剪与较小的 $\beta_2$。
3. **计算：若 $\theta_1=(0.9,0.9)$，第 2 步梯度 $g_2=(0,2)$、$\beta_1=0.9,\beta_2=0.99$、$\alpha=0.1$、$\lambda=0.1$，AdamW 的 $\theta_2$ 是多少？** 答：按上例 $m_2=(0.18,0.29)$、$v_2=(0.0396,0.0499)$，校正后 $u_2\approx(0.6716,0.9639)$，再乘衰减 $0.99$ 并减去 $0.1u_2$，得 $(0.8238,0.7946)$。若误把 $\lambda\theta$ 塞进梯度再走 Adam，结果会不同。
4. **设计：7B 模型在 80 GB 单卡上训练，AdamW 优化器状态 fp32 占约 56 GB，还有什么办法？各有什么风险？** 答：先确认是真正的单卡还是可多卡；可用 ZeRO/FSDP 分片状态、把梯度/部分状态用 bf16 并保留 fp32 主权重、或改 Adafactor 降低状态。风险分别是通信与实现复杂度、低精度状态影响小步更新与稳定性、Adafactor 需重调相对步长/裁剪并验证与 AdamW 的质量差；同时要单独估算激活显存，优化器不是唯一瓶颈。
5. **分析：为什么 LAMB 能支持更大 batch，却不能简单说它“消除大 batch 的优化困难”？** 答：LAMB 让每层相对更新范数为 $\alpha_t$，减少层间梯度尺度差异导致的不稳定，因此允许更高学习率与更大 batch；但大 batch 还改变梯度噪声、有效学习率、warmup 与泛化，信任比本身有数值病态与分组问题，且现有大规模证据主要来自 BERT 级训练。更大 batch 的理论与经验边界应结合[临界批大小](unit:core.pretrain.optim.batch-lr)理解。

## 参考资料与覆盖检查

- [Kingma 与 Ba（2015），Adam 优化器原始论文](source:kingma-2015-adam)：同行评议会议论文，一阶/二阶矩与偏差校正的原始定义。
- [Loshchilov 与 Hutter（2019），Decoupled Weight Decay Regularization](source:adamw-2017)：ICLR 2019，AdamW 与解耦权重衰减的系统对比。
- [Shazeer 与 Stern（2018），Adafactor](source:adafactor-2018)：ICML 2018，行/列因子化二阶矩与低显存自适应更新。
- [You 等（2020），LAMB](source:lamb-2019)：ICLR 2020，层信任比与超大批量 BERT 训练。
- [Yang 等（2022），Tensor Programs V](source:mup-2022)：NeurIPS 2022，μP 超参数迁移，作为与 AdamW 组合的相关背景。
- [Li 等（2025），Muon is Scalable for LLM Training](source:liu-2025-muon)：预印本，矩阵正交化更新、权重衰减/更新尺度调整与 MoE 规模化证据；需独立复现与跨架构验证。

**覆盖检查。** 本单元对应知识数据 `core.pretrain.optim.optimizers` 的全部要点：Adam 用偏差校正的一阶、二阶矩为每个参数分配自适应步长；AdamW 将权重衰减从梯度更新中解耦并改善泛化与正则；Adafactor 用行/列统计因子化二阶矩、显存显著低于 Adam；LAMB 按层归一化更新幅度、支持数万级批量。与相邻单元边界清晰：[调度单元](unit:core.pretrain.optim.schedules)负责 warmup、cosine 与 WSD 的具体日程及预算效应，[批大小与学习率单元](unit:core.pretrain.optim.batch-lr)负责临界批大小、线性缩放与学习率衰减/批大小等价性，[稳定性单元](unit:core.pretrain.optim.stability)负责梯度裁剪、Pre-LN/RMSNorm/QK-Norm、logit soft-capping、μP 与 loss spike 处置，[精度单元](unit:core.pretrain.optim.precision)负责 bf16/fp16/fp8、缩放因子与主权重细节；本单元只在优化器更新与状态显存范围内引用这些结论，并在手算中核对符号与数值。frontmatter 的 `reviewed` 为 2026-12-24，表示按当前规范完成复核；若未来来源或实现细节更新，应重新核对数值与超参数。
