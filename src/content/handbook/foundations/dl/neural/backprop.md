---
uid: fnd.dl.neural.backprop
kind: unit
title: 反向传播与计算图
description: 在任意计算图上推导反向模式自动微分，明确 VJP 属于反向模式、JVP 属于前向模式，并给出基本算子与两层 MLP 的完整反向传播、复杂度与数值梯度检验。
order: 3
reviewed: "2026-12-23"
status: published
---

## 为什么需要反向传播：从数值微分到信用分配

设网络有 $P$ 个参数 $\theta=(\theta_1,\dots,\theta_P)$，损失是标量 $L(\theta)$。最直接的计算梯度方法是有限差分：对每个参数 $\theta_i$ 分别扰动一次，用

$$
\frac{\partial L}{\partial \theta_i}\approx\frac{L(\theta+\varepsilon e_i)-L(\theta-\varepsilon e_i)}{2\varepsilon}
$$

估计偏导。它需要 $2P$ 次前向计算；现代网络的 $P$ 常以百万、十亿计，且差分同时受截断误差与浮点舍入误差影响，既昂贵又不精确。反向传播（backpropagation）回答的是：**能否只做一次前向扫描、再配合一次反向扫描，就同时得到所有 $P$ 个参数的梯度？** 答案是可以——因为损失对参数的依赖是一个有向无环计算图，链式法则允许从输出往输入逆序累积“伴随变量”，并让所有下游路径共享中间梯度。

该思想在 1980 年代被系统化并用于学习隐藏层表示，[Rumelhart, Hinton & Williams 1986](source:rumelhart-1986) 的经典论文展示了如何通过反向传播误差来高效训练多层感知机；更早的自动微分文献可追溯到 1960–70 年代，完整脉络见 [Baydin 等 2018 综述](source:baydin-2018-autodiff)。反向传播本身只是梯度计算方法，不包含如何用梯度更新参数；优化器、学习率与随机梯度属于 [优化理论](topic:fnd.ml.optimization)，计算图的工程实现（autograd、hook、内存管理）属于 [PyTorch 与自动微分](topic:fnd.dl.pytorch)。

学完本单元，你应能：

- 把任意标量损失写成计算图，写出每个节点的伴随变量并解释逆拓扑序的复用机制；
- 明确区分**向量–Jacobian 积（VJP）**与 **Jacobian–向量积（JVP）**：反向模式计算 $J^\top v$，前向模式计算 $Jv$，并说明各自复杂度与适用场景；
- 推导线性层、逐元素激活、softmax+交叉熵、MSE 与残差相加的反向规则，完成两层 MLP 的批量反向传播；
- 用中心差分做梯度检验，分析截断误差、舍入误差与最优步长，并知道何时检验会失效；
- 识别“反向传播就是 Jacobian–向量积”“反向传播就是优化器”“有限差分可以替代反向传播”等常见错误。

先修：[偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain)、[矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)（VJP/JVP 的形状约定与本单元一致）、[从感知机到多层感知机](unit:fnd.dl.neural.mlp)（前向矩阵形式与 softmax/交叉熵）。激活函数的逐点导数见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)，梯度在深层为何消失/爆炸见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)。

## 先修与直觉：链式法则在计算图上复用

把一个复合函数拆成基本运算的序列：例如 $z=Wx+b$、$h=\phi(z)$、$\ell=\frac12(h-y)^2$。若只关心标量输出 $\ell$ 对某个中间变量 $v$ 的敏感度，记

$$
\bar v:=\frac{\partial \ell}{\partial v},
$$

其形状与 $v$ 相同。链式法则说：如果 $v$ 影响了下游节点 $u_1,\dots,u_k$，那么 $v$ 的总灵敏度等于所有下游路径贡献之和；计算图上每个节点只需保存**一个**标量输出 $\ell$ 对它的偏导，而不需要完整 Jacobian。反向扫描从 $\bar\ell=1$ 出发，按拓扑序的逆序依次把 $\bar v$ 经由局部 Jacobian 的转置“推”给父节点，并在同一父节点被多处使用时累加。

<figure class="theory-figure">
<svg viewBox="0 0 720 270" role="img" aria-labelledby="bp-title bp-desc" xmlns="http://www.w3.org/2000/svg">
<title id="bp-title">两层网络计算图的前向与反向扫描</title>
<desc id="bp-desc">上方从左到右是前向节点：输入 X 与参数 W1 产生 Z1，经激活产生 H，再与 W2 产生 Z2，最后与标签计算损失 L。下方从右到左是反向扫描：标量种子 1 给出 Z2 的伴随变量，再产生 W2、H、Z1、W1 和 X 的伴随变量；每个节点把所有下游路径的贡献相加。</desc>
<defs><marker id="bp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker><marker id="bp-arrow2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="18" y="34" width="72" height="38" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/><text x="40" y="58">X</text>
<rect x="18" y="104" width="72" height="38" rx="7" fill="#eef6f4" stroke="#057465"/><text x="36" y="128">W1,b1</text>
<rect x="132" y="68" width="68" height="40" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/><text x="152" y="93">Z1</text>
<rect x="238" y="68" width="68" height="40" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/><text x="258" y="93">H</text>
<rect x="344" y="104" width="78" height="38" rx="7" fill="#eef6f4" stroke="#057465"/><text x="358" y="128">W2,b2</text>
<rect x="350" y="34" width="68" height="40" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/><text x="370" y="59">Z2</text>
<rect x="470" y="68" width="68" height="40" rx="7" fill="#f6f8fb" stroke="#8aa0b3"/><text x="492" y="93">L</text>
<rect x="590" y="34" width="100" height="40" rx="7" fill="#fff7ea" stroke="#b57b22"/><text x="600" y="59" font-size="12">前向：存激活</text>
<rect x="590" y="104" width="100" height="44" rx="7" fill="#eef6f4" stroke="#057465"/><text x="600" y="123" font-size="12">反向：传伴随</text>
<text x="602" y="138" font-size="11" fill="#586779">逆拓扑序</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#bp-arrow)">
<path d="M90 53 H130"/><path d="M90 116 C108 116, 112 98, 130 92"/><path d="M200 88 H236"/>
<path d="M306 88 C324 88, 330 60, 348 56"/><path d="M418 56 H468"/>
<path d="M428 112 C444 112, 448 98, 468 94"/>
</g>
<g stroke="#057465" stroke-width="1.8" fill="none" marker-end="url(#bp-arrow2)">
<path d="M510 112 C520 148, 470 160, 420 132"/>
<path d="M470 118 C430 156, 350 160, 310 116"/>
<path d="M310 150 C300 178, 250 178, 240 116"/>
<path d="M238 150 C220 190, 150 188, 130 150"/>
<path d="M130 150 C112 186, 104 186, 90 150"/>
</g>
<g font-family="sans-serif" font-size="10" fill="#057465">
<text x="484" y="166">Z̄2</text><text x="398" y="178">H̄ = Z̄2 W2ᵀ</text><text x="266" y="190">Z̄1 = H̄ ⊙ φ′(Z1)</text><text x="142" y="198">W̄1 = Xᵀ Z̄1</text>
</g>
</svg>
<figcaption>

图 1：两层网络的前向与反向扫描。上方箭头按拓扑序计算并保存中间量（如 $H$、softmax 输出 $P$）；下方箭头在逆拓扑序累积伴随变量。每个参数节点一旦收到所有下游贡献，其伴随变量就是损失对该参数的梯度；多条路径在同一节点汇合时使用加法。

</figcaption>
</figure>

直觉的边界：图 1 省略了参数 $W_1,W_2$ 作为“叶子节点”接收梯度后不再继续向输入回传的细节，也省略了 softmax 等复合节点内部的局部 Jacobian。反向扫描并不要求所有操作都是初等函数——只要每个节点能实现“给定上游伴随向量，返回对父节点伴随向量的线性映射（VJP）”。边界还在于：计算图严格描述一次**具体执行轨迹**；数据相关的 `if` 分支、采样与原地修改会让图随运行时而变，需要框架正确记录或显式重参数化。

## 定义、符号与假设：计算图、伴随变量、VJP 与 JVP

**定义 1（计算图）。** 计算图是一个有向无环图 $\mathcal G=(V,E)$。每个节点 $v\in V$ 表示一个数组（标量、向量或矩阵），每条边 $u\to v$ 表示 $v$ 的值依赖 $u$。对每个非叶子节点 $v$，存在一个局部映射 $f_v$ 与父节点集合 $\operatorname{pa}(v)$ 使 $v=f_v(\operatorname{pa}(v))$；叶子节点是输入、参数或常数。拓扑序 $v_1,\dots,v_N$ 满足所有边指向更大的序号，输出为 $v_N=L\in\mathbb{R}$。

**定义 2（伴随变量）。** 对任意节点 $v$，定义

$$
\bar v:=\frac{\partial L}{\partial v},
$$

其形状与 $v$ 相同（采用分母/Jacobian 布局，见 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)）。若 $v$ 是多输出映射的一个分量，$\bar v$ 表示标量 $L$ 对 $v$ 各元素的偏导数组。

**定义 3（VJP 与 JVP）。** 设 $F:\mathbb{R}^n\to\mathbb{R}^m$ 在 $x$ 处可微，Jacobian $J=J_F(x)\in\mathbb{R}^{m\times n}$。

- **向量–Jacobian 积（VJP）**：给定 $v\in\mathbb{R}^m$，计算
  $$
  \operatorname{VJP}_F(x;v)=J^\top v\in\mathbb{R}^n.
  $$
  它把输出空间的伴随向量拉回输入空间；**反向模式自动微分**正是通过 VJP 从输出向输入传播。
- **Jacobian–向量积（JVP）**：给定 $u\in\mathbb{R}^n$，计算
  $$
  \operatorname{JVP}_F(x;u)=J u\in\mathbb{R}^m.
  $$
  它给出 $F$ 在方向 $u$ 上的一阶变化；**前向模式自动微分**通过 JVP 从输入向输出传播。

当输出是标量 $L=f(x)$（$m=1$，$J=(\nabla f)^\top\in\mathbb{R}^{1\times n}$）时，取 $v=1$ 的 VJP 就是 $J^\top\cdot1=\nabla f(x)\in\mathbb{R}^n$。若把反向扫描的种子设为 $\bar L=1$，伴随变量 $\bar x$ 正是输入梯度。注意术语方向：**反向模式 = VJP（$J^\top v$），前向模式 = JVP（$Jv$）**；把反向模式说成“Jacobian–向量积”是常见但方向错误的表述。

**假设与约定。** 下文默认：① 每个局部映射在所需点可微（分段可微操作如 ReLU/max 使用所选次梯度或分段导数）；② 计算图无环、执行一次具体前向轨迹；③ 参数与输入为实数数组，损失为标量；④ 批量采用行约定 $X\in\mathbb{R}^{B\times d}$、线性层为 $XW+b$。对概率模型，损失通常按批量取平均，因此梯度会带 $1/B$ 因子；若取求和则不带，这会与学习率/批量缩放交互，属于优化主题。若使用随机操作（Dropout、采样），可把随机种子视为额外输入，给定样本实现后对参数求条件梯度；不可微的离散采样没有唯一梯度，需要松弛或估计器。

| 符号 | 含义 | 典型形状 |
| --- | --- | --- |
| $X$ | 批量输入 | $B\times d_0$ |
| $W_l$ | 第 $l$ 层权重 | $d_{l-1}\times d_l$ |
| $Z_l,H_l$ | 预激活、激活 | $B\times d_l$ |
| $\bar v$ | 伴随变量 $\partial L/\partial v$ | 与 $v$ 相同 |
| $J$ | 局部映射的 Jacobian | 输出维 $\times$ 输入维 |
| $v$ | VJP 的输入向量（输出空间） | 与输出同维 |
| $u$ | JVP 的方向向量（输入空间） | 与输入同维 |

## 推导：伴随规则、基本算子与两层 MLP 反向传播

### 1. 一般伴随规则与逆拓扑序的正确性

设节点 $v=f_v(u_1,\dots,u_k)$ 的父节点为 $u_j$。由多元链式法则，对任意父节点 $u_j$ 的任一元素，

$$
\frac{\partial L}{\partial u_j}=\sum_{w\in\operatorname{ch}(u_j)}\frac{\partial L}{\partial w}\frac{\partial w}{\partial u_j}
=\sum_{w\in\operatorname{ch}(u_j)}J_{w,u_j}^\top \bar w,
$$

其中 $\operatorname{ch}(u_j)$ 是直接以 $u_j$ 为父节点的子节点集合，$J_{w,u_j}=\partial w/\partial u_j$ 是局部 Jacobian。写成算法步骤：先在所有子节点已经处理完后，对每个节点 $v$ 已知 $\bar v$，再对它每个父节点 $u$ 累加

$$
\bar u \mathrel{+}= J_{v,u}^\top \bar v.
$$

为什么逆拓扑序足够？对节点按拓扑序 $v_1,\dots,v_N$ 编号，从 $v_N=L$ 向前处理。处理 $v_i$ 时，所有以 $v_i$ 为父节点的子节点 $w$ 都有更大的编号，已经被处理并把自己的贡献加到了 $\bar v_i$，所以此时 $\bar v_i$ 等于 $L$ 对 $v_i$ 的完整偏导；归纳成立。若一个节点被多个下游使用（扇出），每次使用都累加，避免遗漏多路径贡献；若一个节点被多处共享（如权重共享/循环），应用同样规则，所有出现位置共享同一个参数节点并在反向累加。

### 2. 基本算子的反向规则

**线性层（单样本列向量）。** 设 $z=Wx+b$，$W\in\mathbb{R}^{d_{\text{out}}\times d_{\text{in}}}$，上游伴随 $\bar z\in\mathbb{R}^{d_{\text{out}}}$。展开 $z_i=\sum_jW_{ij}x_j+b_i$：

$$
\bar W_{ij}=\frac{\partial L}{\partial W_{ij}}=\sum_k\bar z_k\frac{\partial z_k}{\partial W_{ij}}=\bar z_i x_j
\;\Longrightarrow\;\bar W=\bar z x^\top,
$$

$$
\bar b=\bar z,\qquad \bar x_j=\sum_i\bar z_i W_{ij}\;\Longrightarrow\;\bar x=W^\top\bar z.
$$

**线性层（批量行约定）。** 设 $Z=XW+\mathbf 1_B b$，上游 $G=\bar Z\in\mathbb{R}^{B\times d_{\text{out}}}$。用微分与迹内积推导最稳妥：$dZ=dX\,W+X\,dW+\mathbf 1_B\,db$，且 $\langle G,dZ\rangle=\operatorname{tr}(G^\top dZ)$。于是

$$
\operatorname{tr}(G^\top dX\,W)=\operatorname{tr}(W G^\top dX)=\langle G W^\top,dX\rangle,
$$

$$
\operatorname{tr}(G^\top X\,dW)=\langle X^\top G,dW\rangle,\qquad
\operatorname{tr}(G^\top \mathbf 1_B\,db)=\operatorname{tr}(\mathbf 1_B^\top G\,db)=\langle \mathbf 1_B^\top G,db\rangle.
$$

所以

$$
\bar X=G W^\top,\qquad \bar W=X^\top G,\qquad \bar b=\mathbf 1_B^\top G,
$$

其中 $\bar b$ 是 $1\times d_{\text{out}}$ 行向量（批量上对样本求和）。检查维度：$(B\times d_{\text{out}})(d_{\text{out}}\times d_{\text{in}})=B\times d_{\text{in}}$；$(d_{\text{in}}\times B)(B\times d_{\text{out}})=d_{\text{in}}\times d_{\text{out}}$；$1_B^\top G$ 为 $1\times d_{\text{out}}$。若损失按批量平均，$G$ 已包含 $1/B$，公式不变。

**逐元素激活。** 若 $h=\phi(z)$ 且 $\bar h$ 已知，则 $\bar z=\bar h\odot\phi'(z)$（$\odot$ 为逐元素乘积）。导数不存在处使用次梯度/分段导数；对 ReLU 即 $\bar z=\bar h\odot\mathbf 1[z>0]$，对 GELU 即 $\bar z=\bar h\odot(\Phi(z)+z\varphi(z))$。

**softmax 与交叉熵。** 设 $z\in\mathbb{R}^K$，$p_k=e^{z_k}/\sum_m e^{z_m}$，标签 $y\in\Delta^{K-1}$（$\sum_k y_k=1$，one-hot 是其特例），$L=-\sum_k y_k\log p_k$。先求 softmax 的 Jacobian：

$$
\frac{\partial p_k}{\partial z_j}
=\frac{\delta_{kj}e^{z_k}S-e^{z_k}e^{z_j}}{S^2}
=p_k(\delta_{kj}-p_j),\qquad S=\sum_m e^{z_m}.
$$

再代入链式法则：

$$
\frac{\partial L}{\partial z_j}
=-\sum_k\frac{y_k}{p_k}\frac{\partial p_k}{\partial z_j}
=-\sum_k\frac{y_k}{p_k}p_k(\delta_{kj}-p_j)
=-y_j+p_j\sum_k y_k
=p_j-y_j.
$$

这个简洁结果说明：对 logits 的梯度就是“预测概率减目标分布”。批量平均时再除以 $B$：若 $P\in\mathbb{R}^{B\times K}$、$Y$ 为 one-hot，则 $G_2=\partial L/\partial Z=(P-Y)/B$。由于 softmax 具有平移不变性，若在 $z$ 上加常数 $c\mathbf 1$，$p$ 不变，因而 $p-y$ 的梯度也满足 $\sum_j(p_j-y_j)=0$。

**二分类 sigmoid 与二元交叉熵。** 设 $p=\sigma(z)$，$L=-[y\log p+(1-y)\log(1-p)]$，$y\in\{0,1\}$。由 $\sigma'=p(1-p)$，

$$
\frac{\partial L}{\partial z}
=-\left(\frac{y}{p}-\frac{1-y}{1-p}\right)p(1-p)
=-y(1-p)+(1-y)p=p-y.
$$

与 softmax 形式一致；它避免了写成 `log(softmax)` 导致的数值问题。

**均方误差与残差相加。** 若 $L=\frac12\|h-y\|_2^2$（或批量平均 $\frac{1}{2B}\sum_i\|h_i-y_i\|^2$），则 $\bar h=h-y$（批量平均时除以 $B$），$\bar h$ 再经上游线性/激活传回。若 $y_{\text{block}}=x+F(x)$，则对任意上游伴随 $\bar y_{\text{block}}$：

$$
\bar x=\bar y_{\text{block}}+\left(\frac{\partial F}{\partial x}\right)^\top\bar y_{\text{block}},\qquad
\bar\theta_F=\left(\frac{\partial F}{\partial\theta_F}\right)^\top\bar y_{\text{block}},
$$

即梯度沿恒等捷径与 $F$ 分支相加，这是残差连接在反向传播层面的核心机制（深层分析见单元 4）。

### 3. 两层 MLP 的完整批量反向传播

设定：$X\in\mathbb{R}^{B\times d_0}$，$W_1\in\mathbb{R}^{d_0\times d_1}$，$b_1\in\mathbb{R}^{1\times d_1}$，$W_2\in\mathbb{R}^{d_1\times K}$，$b_2\in\mathbb{R}^{1\times K}$，$\phi$ 为逐元素激活，多分类交叉熵。

**前向**（保存 $Z_1,H,Z_2,P$ 或至少 $H,P,Z_1$ 供反向）：

$$
Z_1=XW_1+\mathbf 1_B b_1,\quad
H=\phi(Z_1),\quad
Z_2=HW_2+\mathbf 1_B b_2,\quad
P=\operatorname{softmax}(Z_2),\quad
L=-\frac1B\sum_{i=1}^B\log P_{i,y_i}.
$$

**反向**（$Y\in\{0,1\}^{B\times K}$ 为 one-hot 标签矩阵）：

$$
G_2=\frac{\partial L}{\partial Z_2}=\frac{P-Y}{B},
$$

$$
\frac{\partial L}{\partial W_2}=H^\top G_2,\qquad
\frac{\partial L}{\partial b_2}=\mathbf 1_B^\top G_2,\qquad
\frac{\partial L}{\partial H}=G_2W_2^\top,
$$

$$
G_1=\frac{\partial L}{\partial Z_1}=\frac{\partial L}{\partial H}\odot\phi'(Z_1),\qquad
\frac{\partial L}{\partial W_1}=X^\top G_1,\qquad
\frac{\partial L}{\partial b_1}=\mathbf 1_B^\top G_1,
$$

若还需要输入梯度：$\partial L/\partial X=G_1W_1^\top$。每一步都是“上游伴随 + 局部 VJP + 必要时对批量维度求和/除以 $B$”。所有参数梯度整理成与参数同形的数组后，才交给优化器更新参数；更新规则（SGD、动量、AdamW 等）不在反向传播范围内。

### 4. 梯度检验：有限差分、截断误差与舍入误差

对参数 $\theta$ 的标量函数 $L$，中心差分为

$$
g_i^{(\varepsilon)}=\frac{L(\theta+\varepsilon e_i)-L(\theta-\varepsilon e_i)}{2\varepsilon}
=\frac{\partial L}{\partial\theta_i}
+\frac{\varepsilon^2}{6}\frac{\partial^3L}{\partial\theta_i^3}
+O(\varepsilon^4).
$$

**截断误差**为 $O(\varepsilon^2)$（假设三阶导有界）。**舍入误差**来自浮点表示与函数求值：两个相近值相减会发生相消，绝对误差量级约为 $u\,|L|$（$u$ 为机器 epsilon，double 约 $1.1\times10^{-16}$，float32 约 $6\times10^{-8}$），除以 $2\varepsilon$ 后误差约为 $u|L|/(2\varepsilon)$。总误差近似

$$
E(\varepsilon)\lesssim \frac{\varepsilon^2}{6}M+\frac{u|L|}{2\varepsilon},
$$

令两项平衡得 $\varepsilon\propto u^{1/3}$：double 约 $10^{-5}$（$u^{1/3}\approx5\times10^{-6}$），float32 约 $4\times10^{-3}$。实际实现常用 $\varepsilon=10^{-4}\sim10^{-5}$（double）或 $10^{-2}\sim10^{-3}$（float32），并用相对误差

$$
\frac{|g_i^{\text{ana}}-g_i^{(\varepsilon)}|}{\max(|g_i^{\text{ana}}|,|g_i^{(\varepsilon)}|,10^{-8})}
$$

判断是否在 $10^{-6}$（double）或 $10^{-3}$（float32）量级内。注意：① 若函数在某点不可微（ReLU 的预激活恰为 0、max 的并列值），差分与解析次梯度可能不一致，这是非光滑而非实现错误，应避开这些点或用平滑近似测试；② 参数很多时逐坐标检验代价 $O(P)$ 次前向，通常只在小子集、随机方向或小网络上做；③ 应同时检查损失尺度、批量平均因子与 log-sum-exp 稳定性；④ 复杂步长微分（利用复数的虚部）对解析函数精度高，但不适用于 ReLU/绝对值等非全纯操作，不能替代常规检查。

## 算法、复杂度与数值检验

```text
输入: 计算图节点拓扑序 v_1..v_N (v_N = L), 参数节点集合 Θ, 前向保存的中间量
# 前向（通常在构建图时已完成）
for i = 1..N-1: 按 v_i = f_i(parents) 计算并保存反向所需中间量
# 反向
初始化所有伴随 v̄_i ← 0;  v̄_N ← 1
for i = N, N-1, ..., 2:
    if v_i 是常量或无父节点: continue
    for 每个父节点 u of v_i:
        v̄_u ← v̄_u + VJP_{v_i,u}(v̄_i)   # 如线性层用 XᵀG 等规则
# 输出参数梯度
return { v̄_θ : θ ∈ Θ }
```

**复杂度。** 设前向计算量为 $C_F$（时间）与 $S_F$（需要保存的中间量）。反向对每个节点计算一次局部 VJP，时间通常为 $O(C_F)$ 的常数倍（常见实现约 2 倍左右，取决于算子）；空间除参数外需要缓存激活，$O(S_F)$（典型为 $B$ 乘以各层宽度与层数）。与逐参数数值微分的 $O(P C_F)$ 相比，反向传播把计算从“与参数量成正比”降到“与前向同阶”。当输出是向量而非标量时，要得到完整 Jacobian $J\in\mathbb{R}^{m\times n}$，反向模式需要 $m$ 次 VJP（每次一个输出伴随基向量），而前向模式需要 $n$ 次 JVP；当 $m=1$（标量损失）时一次 VJP 就给出所有 $n$ 个参数的梯度，这是深度学习训练的标准设置。

**内存—计算权衡。** 训练时保存所有层激活与反向重算（activation checkpointing/rematerialization）是一对经典取舍：设将网络分成 $k$ 段，只在段边界保存激活，反向进入某段时重新做一次该段前向，则空间从 $O(L)$ 降至 $O(L/k+k)$ 级、时间增加约一次额外前向；最优分段数约为 $\sqrt{L}$ 量级（在均匀层假设下）。这是工程与算法都可优化的方向，框架实现见 [PyTorch 与自动微分](topic:fnd.dl.pytorch) 与 [混合精度、梯度裁剪与数值稳定性](unit:fnd.dl.training.numeric-stability)。**数值稳定**方面：softmax 与交叉熵应使用 log-sum-exp 的融合实现，避免先算 $P$ 再取 $\log P$ 产生 $\log0$；对 padding 位置用 $-\infty$ 掩码时，需保证每行至少有一个有限元素，否则 log-sum-exp 变为 NaN；混合精度下梯度累加、归约与 softmax 常需更高精度，否则小梯度会被舍入吞噬（见 [Scaling Laws for Precision](source:precision-scaling-2024) 对低精度训练的研究背景）。

## 手算示例：两层网络反向传播与 VJP/JVP

### 例 1：标量两层 ReLU 网络的完整反向

设输入 $x=(1,-1)^\top$，参数

$$
W_1=\begin{pmatrix}1&2\\0&-1\end{pmatrix},\quad b_1=(0,0)^\top,\quad
W_2=(2,-1),\quad b_2=0.5,
$$

其中 $W_1$ 按列向量约定作用（$z_1=W_1x+b_1$，形状 $2\times1$）；为与本节批量行约定区分，这里手工按列向量书写，便于核对。激活为 ReLU，目标 $y=1$，损失 $L=\frac12(z_2-y)^2$。

**前向：**

$$
z_1=W_1x=\begin{pmatrix}1\cdot1+2\cdot(-1)\\0\cdot1+(-1)\cdot(-1)\end{pmatrix}=\begin{pmatrix}-1\\1\end{pmatrix},
\qquad
h=\operatorname{ReLU}(z_1)=\begin{pmatrix}0\\1\end{pmatrix},
$$

$$
z_2=W_2h+b_2=2\cdot0+(-1)\cdot1+0.5=-0.5,\qquad
L=\frac12(-0.5-1)^2=\frac12(2.25)=1.125.
$$

**反向**（$dL/dz_2=z_2-y=-1.5$）：

$$
\frac{\partial L}{\partial W_2}=\frac{\partial L}{\partial z_2}h^\top=-1.5\,(0,1)=(0,-1.5),\qquad
\frac{\partial L}{\partial b_2}=-1.5,
$$

$$
\frac{\partial L}{\partial h}=W_2^\top\frac{\partial L}{\partial z_2}=-1.5\begin{pmatrix}2\\-1\end{pmatrix}=\begin{pmatrix}-3\\1.5\end{pmatrix}.
$$

ReLU 掩码为 $\mathbf 1[z_1>0]=(0,1)$，故

$$
\frac{\partial L}{\partial z_1}=\begin{pmatrix}-3\\1.5\end{pmatrix}\odot\begin{pmatrix}0\\1\end{pmatrix}=\begin{pmatrix}0\\1.5\end{pmatrix},
\qquad
\frac{\partial L}{\partial W_1}=\frac{\partial L}{\partial z_1}x^\top
=\begin{pmatrix}0\\1.5\end{pmatrix}(1,-1)=\begin{pmatrix}0&0\\1.5&-1.5\end{pmatrix},
$$

$$
\frac{\partial L}{\partial b_1}=\begin{pmatrix}0\\1.5\end{pmatrix},\qquad
\frac{\partial L}{\partial x}=W_1^\top\frac{\partial L}{\partial z_1}
=\begin{pmatrix}1&0\\2&-1\end{pmatrix}\begin{pmatrix}0\\1.5\end{pmatrix}=\begin{pmatrix}0\\-1.5\end{pmatrix}.
$$

**数值检验：** 只扰动 $b_2$（保持其余不变）。$\varepsilon=0.01$ 时，$z_2=-0.49$，$L=\frac12(1.49)^2=1.11005$，前向差分 $(L(\varepsilon)-L(0))/\varepsilon=(1.11005-1.125)/0.01=-1.495$，与解析值 $-1.5$ 差 $0.005=O(\varepsilon)$；中心差分 $[L(0.01)-L(-0.01)]/(0.02)=[1.11005-1.14005]/0.02=-1.5$ 与解析值一致（二次函数的三阶导为零）。若扰动 $W_1$ 的第二行第一列（原值 0），它通过 $z_{1,2}$ 影响 $h_2$，解析梯度为 $1.5$；留作读者按同样步骤复核。

### 例 2：VJP 与 JVP 的数值区别

设 $F:\mathbb{R}^2\to\mathbb{R}^2$，$F(x)=(x_1^2+x_2^2,\;x_1x_2)^\top$，在 $x=(1,2)^\top$ 处

$$
J_F(x)=\begin{pmatrix}2x_1&2x_2\\x_2&x_1\end{pmatrix}
=\begin{pmatrix}2&4\\2&1\end{pmatrix}.
$$

给定输出侧向量 $v=(3,4)^\top$，**VJP** 为

$$
J^\top v=\begin{pmatrix}2&2\\4&1\end{pmatrix}\begin{pmatrix}3\\4\end{pmatrix}
=\begin{pmatrix}2\cdot3+2\cdot4\\4\cdot3+1\cdot4\end{pmatrix}
=\begin{pmatrix}14\\16\end{pmatrix}.
$$

给定输入侧方向 $u=(1,1)^\top$，**JVP** 为

$$
Ju=\begin{pmatrix}2&4\\2&1\end{pmatrix}\begin{pmatrix}1\\1\end{pmatrix}
=\begin{pmatrix}6\\3\end{pmatrix}.
$$

用方向导数检验 JVP：$F((1,2)+\varepsilon(1,1))-F(1,2)=(0.0602,0.0301)$（$\varepsilon=0.01$），除以 $\varepsilon$ 得 $(6.02,3.01)\approx(6,3)$，与 $Ju$ 一致。若 $L$ 是 $F$ 的一个标量函数且 $\bar F=v$，则反向模式组合得到 $\bar x=J^\top v$，而前向模式会得到输出侧方向 $Ju$——两者不能混用。

## 比较与权衡：前向/反向模式、微分方法与内存

| 维度 | 前向模式自动微分（JVP） | 反向模式自动微分（VJP） |
| --- | --- | --- |
| 计算对象 | $Jv\in\mathbb{R}^m$（输入切向量到输出） | $J^\top v\in\mathbb{R}^n$（输出伴随到输入） |
| 一次遍历成本 | 约一次 $F$ 的常数倍，通常无需保存全部中间量 | 约一次 $F$ 的常数倍，需保存反向所需激活 |
| 完整 Jacobian 代价 | $n$ 次 JVP（$n$ 为输入维） | $m$ 次 VJP（$m$ 为输出维） |
| 典型优势场景 | 输入维小于输出维；需要方向导数/雅可比列；前向敏感度分析 | 标量损失、参数远多于输出（深度学习训练）；反向敏感度/伴随 |
| 与深度学习关系 | 可计算 JVP/HVP 或方向正则；用于高阶/二阶工具 | 训练的标准梯度计算方式；反向传播即其特例 |
| 常见误解 | 把反向模式说成 JVP 或“Jacobian–向量积” | 认为反向模式永远比前向模式便宜（$m>n$ 时不一定） |

| 方法 | 精度/误差 | 时间与内存 | 控制流与非光滑 | 典型用途 |
| --- | --- | --- | --- | --- |
| 前向有限差分 | 截断 $O(\varepsilon)$（中心 $O(\varepsilon^2)$），舍入 $O(u/\varepsilon)$ | 每方向 2 次前向；$O(P)$ 次用于全梯度 | 直接调用函数，适合黑盒；非光滑处不稳定 | 小规模梯度检验、黑盒调试 |
| 符号微分 | 精确表达式但可能表达式爆炸 | 随表达式规模增长 | 分支/循环可能无法静态展开 | 小公式、代数推导 |
| 前向模式 AD | 机器精度（除舍入） | 每个输入方向一次 JVP | 支持运行时控制流；处理分支的已走路径 | 方向导数、低输入维问题 |
| 反向模式 AD | 机器精度（除舍入） | 一次反向扫描得到标量损失梯度；需缓存激活 | 同样随执行轨迹记录；非光滑用次梯度 | 神经网络训练、大规模参数优化 |

**内存策略对比。** 保存全部激活最简单、反向时间最短，但显存随深度与批量线性增长；周期性检查点/重计算把部分激活换成重算，降低峰值显存、增加约一次前向的时间；推理时无需缓存整个反向图，因此显存显著低于训练。选择取决于模型深度、批量、硬件带宽与是否使用融合/IO 感知内核（2024 年 arXiv 预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 以图示方式讨论 IO 感知的深度学习实现，其思想与反向重计算、分块内核相关，但具体算子优化属于系统主题）。

## 成立条件、反例与误区

1. **“反向传播计算的是 Jacobian–向量积。”** 错误，且是方向性错误。反向模式计算的是**向量–Jacobian 积（VJP）** $J^\top v$；前向模式计算 **Jacobian–向量积（JVP）** $Jv$。把两者互换会导致对自动微分模式、复杂度与高阶导的整套理解出错（[Baydin 等 2018](source:baydin-2018-autodiff) 对前向/反向模式有系统梳理）。
2. **“反向传播就是梯度下降/优化器。”** 混淆。反向传播只负责高效计算梯度；如何用梯度更新参数（学习率、动量、AdamW、权重衰减、批大小）是优化问题，见 [优化理论](topic:fnd.ml.optimization)。没有优化器的反向计算也可以用于敏感度分析、雅可比向量积与可解释性。
3. **“反向模式永远比前向模式快。”** 错误。对 $F:\mathbb{R}^n\to\mathbb{R}^m$，完整 Jacobian 用前向模式需要 $n$ 次 JVP，用反向模式需要 $m$ 次 VJP；当 $m\gg n$ 时前向模式更省。深度学习训练的优势来自 $m=1$（标量损失）且 $n$ 很大，而不是反向模式本身无条件更优。
4. **“自动微分就是数值微分或符号微分。”** 错误。数值微分用有限差分近似，受截断与舍入误差影响；符号微分操作表达式可能爆炸；自动微分在程序执行的具体运算序列上逐算子应用链式法则，精度达到机器精度，同时支持分支/循环等控制流，但需要记录计算图并可能产生内存开销（[Baydin 等 2018](source:baydin-2018-autodiff)）。
5. **“有限差分足够替代反向传播。”** 错误。逐参数差分需要 $O(P)$ 次前向，且最优误差仍受 $u^{2/3}$ 量级限制（中心差分），无法支撑大规模训练；它只适合作为小规模梯度检验，而且要在双精度、避开非光滑点、检查相对误差。
6. **“反向传播要求每一步可微；遇到 ReLU/max 就不能用。”** 不准确。分段可微操作在几乎处处有导数，工程中用次梯度/分段导数（如 ReLU 的掩码、max 路由到最大元素）即可工作；真正不可微的是 argmax、硬阈值采样等输出的离散选择，它们需要松弛、重参数化或梯度估计器。还要注意非光滑点处有限差分与次梯度可能不一致，这属于检查方法的局限。
7. **“反向传播只需要保存参数，不需要保存激活。”** 错误。线性层 $\bar W=X^\top G$ 与激活 $\bar z=\bar h\odot\phi'(z)$ 都需要前向中间量；若不保存就要重算。显存瓶颈常来自激活/softmax/中间张量而非参数本身，因此才有检查点、梯度累积与融合内核等工程手段（见训练与系统主题）。
8. **“梯度为零说明已到最优。”** 错误。可能是死亡 ReLU、sigmoid/tanh 饱和、上游梯度消失、参数未参与计算、原地操作覆盖了缓存导致梯度错误，或者处于鞍点/平坦区。诊断应逐层查看激活与梯度范数、做梯度检验并确认数据/标签；参见 [深度学习训练实践](topic:fnd.dl.training) 的调试顺序。
9. **“原地修改（in-place）总是安全的。”** 错误。反向需要某些前向值，若后续原地写入覆盖了它们，轻则框架报版本错误，重则静默得到错误梯度；`detach`/`no_grad` 会主动切断梯度链，需明确意图。类似地，如果某分支在反向时依赖运行期才确定的控制流，图只记录实际走过的分支，梯度不会传播到未执行分支。

**局限。** 反向传播假设标量目标、有限维实数参数和可执行的计算轨迹；对非光滑优化它提供的是所选次梯度而非唯一方向，对离散随机变量没有直接梯度；它也不解决病态条件、梯度消失/爆炸、鞍点与泛化问题。大规模反向的内存与通信成本、低精度下的梯度保真度、以及如何对复杂不可微系统（模拟器、离散搜索）做有效梯度估计，仍是工程与研究的开放问题。

## 前沿与开放问题

- **低精度梯度与数值保真度。** 2024 年 arXiv 预印本 [Scaling Laws for Precision](source:precision-scaling-2024) 研究低精度训练对训练与推理缩放的影响，指出精度与模型规模、训练 token 数存在耦合；反向传播在 FP16/BF16/FP8 下会累积舍入误差、缩小梯度或产生溢出，如何在保持吞吐的同时保存梯度信息（随机舍入、主权重、混合精度归约）仍是系统与理论交叉的开放问题；具体训练配方属于 [深度学习训练实践](topic:fnd.dl.training)。
- **IO 感知与反向内存管理。** 2024 年 arXiv 预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 用图示方法讨论 IO 感知的深度学习与注意力内核；反向传播的显存/带宽瓶颈催生了算子融合、选择性重计算与检查点调度。最优重计算调度的理论刻画、在异构硬件上的自动搜索，以及反向内核的可移植性仍是工程前沿（系统实现见 `sys` 领域）。
- **训练动力学中的梯度结构。** 2025 年 ICML Position Track 论文 [Nam 等](source:layerwise-linear-2025) 主张用逐层线性模型分析神经坍缩、涌现、懒惰/丰富机制与 grokking；2026 年 arXiv 预印本 [He 等](source:modular-grokking-2026) 研究模加法中的 Fourier 特征与 grokking 动力学。这些工作利用反向传播产生的训练轨迹研究“梯度下降到底学到什么表示”，但其结论多在受控任务上，如何与真实大规模网络的梯度/特征结构对应仍开放。
- **不可微与隐式层的微分。** 现代系统需要穿越离散控制、采样、优化器内循环或数值求解器求导（隐式微分、重参数化、直通估计器、随机梯度估计），反向模式 AD 只覆盖可微执行轨迹；何时估计器无偏、方差多大、何时会破坏优化稳定性，缺少一般性答案。该方向横跨自动微分、概率建模与系统，本单元只给出可微基础。

## 自测与面试追问

1. **概念题**：反向模式与前向模式分别计算 VJP 还是 JVP？写出一阶定义并说明为什么标量损失适合反向模式。  
   *答案要点*：反向模式计算 VJP $J^\top v$，前向模式计算 JVP $Jv$；对 $F:\mathbb{R}^n\to\mathbb{R}^m$ 的完整 Jacobian，反向需要 $m$ 次扫描、前向需要 $n$ 次；标量损失 $m=1$ 且参数维 $n$ 大，反向一次扫描给出全部参数梯度；注意这是本单元重点纠正的术语方向。本题为自测，不是企业真题。
2. **推导题**：对 $Z=XW+\mathbf 1b$、$L=-\frac1B\sum_i\log\operatorname{softmax}(Z)_{i,y_i}$，推导 $\partial L/\partial W$、$\partial L/\partial b$ 与 $\partial L/\partial X$ 及其形状。  
   *答案要点*：先得 $G=\partial L/\partial Z=(P-Y)/B$；再 $\partial L/\partial W=X^\top G$、$\partial L/\partial b=\mathbf 1^\top G$、$\partial L/\partial X=GW^\top$；形状分别为 $d_{\text{in}}\times K$、$1\times K$、$B\times d_{\text{in}}$，逐项检查批量维度。
3. **计算题**：对例 1 的网络，若把 $W_1$ 的第二行第一列从 0 增加到 $\varepsilon$，前向和损失如何变化？用已知梯度验证变化率。  
   *答案要点*：$z_{1,2}$ 变为 $1+\varepsilon$（仍为正），$h_2=1+\varepsilon$，$z_2=-1(1+\varepsilon)+0.5=-0.5-\varepsilon$，$L$ 增加约 $1.5\varepsilon$，故梯度为 $1.5$，与 $\partial L/\partial W_1=\begin{pmatrix}0&0\\1.5&-1.5\end{pmatrix}$ 的对应元素一致；一阶 Taylor $\Delta L\approx1.5\varepsilon$。
4. **设计与诊断题**：训练 50 层网络时反向传播显存不足，梯度检查又与解析梯度不一致，你会如何排查与优化？  
   *答案要点*：显存方面可用激活检查点/重算、减小批量/梯度累积、融合算子、精度与内存分析；梯度检查方面用 double、避开 ReLU 零点、检查批量平均因子与 log-sum-exp、随机抽参数/方向，确认没有原地修改或 detach 断链、数据/标签对齐；不要用全模型有限差分逐参数检查。
5. **应用题**：你需要对函数 $F:\mathbb{R}^{10000}\to\mathbb{R}^{10}$ 计算完整 Jacobian，应该选前向模式还是反向模式？若损失是 $F$ 的标量函数呢？  
   *答案要点*：完整 Jacobian 用前向模式需要 10000 次 JVP、反向模式需要 10 次 VJP，故反向模式更省；若只是标量损失 $L=\ell(F(x))$，反向模式一次 VJP（或两次组合）即可得到输入梯度，正是深度学习训练的情形。注意若 $F:\mathbb{R}^{10}\to\mathbb{R}^{10000}$ 且要完整 Jacobian，则前向模式 10 次 JVP 更省，体现取决于 $n$ 与 $m$ 的比较。

## 参考资料与覆盖检查

- David E. Rumelhart, Geoffrey E. Hinton & Ronald J. Williams, *Learning representations by back-propagating errors*（Nature, 1986，同行评议）：反向传播训练多层表示的经典论文（[rumelhart-1986](source:rumelhart-1986)）。
- Atılım Güneş Baydin et al., *Automatic differentiation in machine learning: a survey*（JMLR, 2018，同行评议综述）：前向/反向模式、VJP/JVP 与自动微分实现（[baydin-2018-autodiff](source:baydin-2018-autodiff)）。
- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：第 6 章反向传播算法、计算图与梯度检验（[goodfellow-dl](source:goodfellow-dl)）。
- Aston Zhang, Zachary C. Lipton, Mu Li & Alex J. Smola, *Dive into Deep Learning*（2023）：自动微分、反向传播实现与张量形状（[d2l](source:d2l)）。
- *FlashAttention on a Napkin: A Diagrammatic Approach to Deep Learning IO-Awareness*（2024，arXiv 预印本）：IO 感知与反向内存/重计算背景（[flash-attention-napkin-2024](source:flash-attention-napkin-2024)）。

**覆盖检查。** 本单元对应知识数据要点：① 链式法则在任意计算图上的逆序组织——见“定义 1/2”“推导 1”与伪代码；② 前向保存激活、反向累积伴随变量的过程——见“推导 1–3”、图 1 与例 1；③ 向量–Jacobian 积（VJP）避免显式计算完整 Jacobian，前向模式对应 JVP——见“定义 3”、推导与比较表，以及误区 1；④ 数值梯度检验、有限差分与舍入误差——见“推导 4”、例 1 数值检验与比较表。边界：激活的逐点导数见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)；深层梯度消失/爆炸与初始化/残差见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)；输出层、损失与校准见 [输出层、损失函数与概率校准](unit:fnd.dl.neural.loss-output)；优化器与大规模训练见 [优化理论](topic:fnd.ml.optimization) 与 [深度学习训练实践](topic:fnd.dl.training)。
