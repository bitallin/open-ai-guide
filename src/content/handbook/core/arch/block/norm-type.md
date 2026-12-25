---
uid: core.arch.block.norm-type
kind: unit
title: LayerNorm、RMSNorm 与 QK-Norm
description: 从公式、雅可比、logits 上界与手算数值例辨析 LayerNorm、RMSNorm 和 QK-Norm 的归一化轴、开销、不变性与联合选型边界。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学完应能

深层 Transformer 训练中的许多故障首先表现为隐藏状态尺度漂移与注意力 logits 增大：同一 token 的隐藏向量在各特征上整体变大或均值偏移；每个注意力头的 query 与 key 范数随训练增长，使 $q^{\top}k/\sqrt{d_h}$ 变大、softmax 饱和、经过 softmax 的梯度变小，严重时出现 loss 尖峰。归一化是处理这类尺度问题最直接的部件，但它有多个归一化轴、多种统计量与多种放置位置。本单元聚焦**归一化类型**本身：LayerNorm、RMSNorm 与 QK-Norm。归一化放在子层之前还是之后（Post-LN/Pre-LN）、深层训练的 warmup 与 final LN 属于[Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)，残差主干结构属于[残差流与块结构](unit:core.arch.block.residual)，FFN 与门控激活属于[前馈网络、激活与 SwiGLU](unit:core.arch.block.ffn)。

学完应能：

1. 写出 LayerNorm 与 RMSNorm 的前向公式，说明归一化轴、统计量、可学习参数与不变性差异；
2. 推导 LayerNorm 的雅可比与反向传播、RMSNorm 的反向传播，并解释 $\epsilon$ 的数值作用；
3. 推导 QK-Norm 的 logits 上界，解释未归一化时 logits 为何随 $q,k$ 范数漂移，以及温度的初始化含义；
4. 手算给定向量与上游梯度下的 LN/RMSNorm 输出与梯度，以及二维 $Q/K$ 在 QK-Norm 前后的 logits；
5. 说明归一化类型、位置、初始化、残差缩放与 QK-Norm 温度为何要联合选择，并给出至少四条失效条件或反例。

## 先修直觉、符号与假设

先修：链式法则与反向传播见[神经网络与反向传播](topic:fnd.dl.neural)；$Q/K/V$ 的投影、分头与缩放点积见 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)。直觉上，对一个向量 $x$：只关心"方向"而不关心整体大小时，可把 $x$ 除以自身长度；若再减去均值，就同时去掉"整体抬高"的偏移；对注意力 logits 设一个与 $q,k$ 范数无关的上限，则像给点积装上限幅器。

直觉的适用边界：只有当归一化覆盖了所有会增长的尺度来源时，"只看方向"才成立。可学习的逐通道增益 $\gamma$、可学习温度、线性层偏置与低精度截断都可能绕过限幅；去掉均值也会改变表示内容（见反面例子），不能把"去均值"当成无害的等价变形。

符号与假设：

- 隐藏向量 $x\in\mathbb{R}^d$，$d$ 为模型宽度；LN/RMSNorm 对每个 token 的 $d$ 个特征独立归一化，不跨 batch、不跨序列。
- 注意力头维度为 $d_h$；第 $h$ 个头的查询、键记为 $q_h,k_h\in\mathbb{R}^{d_h}$，由输入投影得到并可能经过旋转位置编码。
- LayerNorm 有可学习缩放 $\gamma\in\mathbb{R}^d$ 与偏移 $\beta\in\mathbb{R}^d$；RMSNorm 通常只保留 $\gamma$，不设 $\beta$。两者常以 $\gamma=\mathbf 1$、$\beta=\mathbf 0$ 初始化。
- $\epsilon>0$ 是防止除零的小常数。推导先令 $\epsilon=0$ 得到干净结论，再单独说明 $\epsilon>0$ 的偏差；默认精确算术，涉及 fp16/bf16 时另行指出。
- 均值与方差均按总体矩计算（分母为 $d$），与主流实现一致；不同归约顺序只造成浮点差异，不改变定义。

## 定义与统一记号

对单个 token 向量 $x\in\mathbb{R}^d$，定义均值与有偏方差：

$$
\mu=\frac{1}{d}\sum_{i=1}^{d}x_i,\qquad \sigma^2=\frac{1}{d}\sum_{i=1}^{d}(x_i-\mu)^2.
$$

LayerNorm 定义为

$$
s=\sqrt{\sigma^2+\epsilon},\qquad \hat x_i=\frac{x_i-\mu}{s},\qquad y_i=\gamma_i\hat x_i+\beta_i.
$$

RMSNorm 去掉均值中心化与偏移项，只按均方根缩放：

$$
r=\sqrt{\frac{1}{d}\sum_{i=1}^{d}x_i^2+\epsilon},\qquad \hat x^{\mathrm{rms}}_i=\frac{x_i}{r},\qquad y^{\mathrm{rms}}_i=\gamma_i\hat x^{\mathrm{rms}}_i.
$$

注意 $\hat x^{\mathrm{rms}}$ 的均方（不是方差）在 $\epsilon=0$ 时恰为 1，而它的均值一般非零。$\epsilon$ 在 RMSNorm 中可放在根号内（本文约定），也可实现为 $\sqrt{\mathrm{mean}(x^2)}+\epsilon$；两者在 $\epsilon$ 很小时接近，但在极小输入下行为不同，比较实现时必须写明约定。

QK-Norm 不是块级层，而是对每个头、每个位置的 $q_h,k_h$ 分别归一化后再算缩放点积。令 $N_Q,N_K$ 是选定的归一化算子（L2 单位化、逐头 RMSNorm 或逐头 LayerNorm），则

$$
\tilde q_h=N_Q(q_h),\qquad \tilde k_h=N_K(k_h),\qquad \ell^{h}_{ij}=\frac{\tilde q_{h,i}^{\top}\tilde k_{h,j}}{\sqrt{d_h}}\quad\text{或}\quad \tau_h\,\tilde q_{h,i}^{\top}\tilde k_{h,j},
$$

其中 $\tau_h$ 可为每头可学习温度。两种缩放写法不可混用而不声明约定：后文严格区分"保留 $1/\sqrt{d_h}$ 的 RMS 变体"与"L2 单位化加温度"的写法，因为两者上界形式不同。

三类陈述的性质要分清：

- **定义**：以上前向公式与归一化轴的选择。
- **可证明的命题**：给定公式与精确算术，Jacobian、秩亏、尺度不变性与 Cauchy–Schwarz 上界成立。
- **经验观察**：RMSNorm 在若干任务上与 LN 效果可比、Llama 等模型采用 RMSNorm、QK-Norm 在多个训练配方中提升稳定性。这些结论依赖模型规模、数据与优化器，不是对所有训练都成立的定理。

## 推导：LayerNorm 的雅可比与反向传播

以下对单个 token 的 $x$ 求导，固定 $\gamma,\beta$（反向时再对它们求梯度）。设 $s=\sqrt{\sigma^2+\epsilon}>0$，$u_i=(x_i-\mu)/s$。每步只使用求和与链式法则：

1. 均值对输入的导数：$\partial \mu/\partial x_j=1/d$。
2. 中心化分量的导数：$\partial (x_i-\mu)/\partial x_j=\delta_{ij}-1/d$。
3. 方差导数：由 $\sum_k(x_k-\mu)=0$ 得
$$
\frac{\partial \sigma^2}{\partial x_j}=\frac{2}{d}\sum_{k=1}^{d}(x_k-\mu)\left(\delta_{kj}-\frac{1}{d}\right)=\frac{2}{d}(x_j-\mu).
$$
4. 缩放因子的导数：由 $s=(\sigma^2+\epsilon)^{1/2}$ 得
$$
\frac{\partial s^{-1}}{\partial x_j}=-\frac{1}{2}s^{-3}\frac{\partial \sigma^2}{\partial x_j}=-\frac{x_j-\mu}{d\,s^{3}}.
$$
5. 由乘积法则并代入 $\hat x_i=(x_i-\mu)/s$：
$$
J_{ij}=\frac{\partial \hat x_i}{\partial x_j}=\frac{1}{s}\left(\delta_{ij}-\frac{1}{d}\right)-\frac{x_i-\mu}{s}\cdot\frac{x_j-\mu}{d\,s^{3}}=\frac{1}{s}\left(\delta_{ij}-\frac{1}{d}-\frac{u_i u_j}{d}\right).
$$

写成矩阵形式：

$$
J=\frac{1}{s}\left(I-\frac{1}{d}\mathbf 1\mathbf 1^{\top}-\frac{1}{d}uu^{\top}\right).
$$

**检验与含义。** 在 $\epsilon=0$ 时 $u^{\top}u=d$ 且 $u^{\top}\mathbf 1=0$。于是 $J\mathbf 1=0$（加常数平移不改变 $\hat x$），$Jx=0$（正缩放不改变 $\hat x$）。该算子把 $\operatorname{span}\{\mathbf 1,u\}$ 映为零，在其余 $d-2$ 维正交补上等于 $\frac1s I$，故 $\operatorname{rank}(J)=d-2$：LayerNorm 恰好消去均值与方差两个自由度。若 $\epsilon>0$，沿 $u$ 的特征值为 $\epsilon/s^3$（小正数），沿 $\mathbf 1$ 仍为 0，秩变为 $d-1$；尺度不变性只是近似成立。

**反向传播。** 设上游梯度 $g=\partial L/\partial y\in\mathbb{R}^d$，$v=\gamma\odot g$。由 $y_i=\gamma_i\hat x_i+\beta_i$ 得

$$
\frac{\partial L}{\partial\gamma}=g\odot\hat x,\qquad \frac{\partial L}{\partial\beta}=g,\qquad \frac{\partial L}{\partial x}=J^{\top}v=\frac{1}{s}\left[v-\frac{\mathbf 1^{\top}v}{d}\mathbf 1-\frac{u^{\top}v}{d}u\right].
$$

分量形式为

$$
\frac{\partial L}{\partial x_i}=\frac{1}{s}\left(\gamma_i g_i-\frac{1}{d}\sum_{j}\gamma_j g_j-\frac{u_i}{d}\sum_{j}u_j\gamma_j g_j\right).
$$

这解释了为什么即使 $g$ 只在一个坐标非零，梯度也会扩散到其他坐标：均值项与方差项把梯度投影到与 $\mathbf 1$、$u$ 正交的子空间。

## 推导：RMSNorm 的前向性质与反向传播

RMSNorm 只处理径向尺度。设 $r=\sqrt{\frac{1}{d}\sum_k x_k^2+\epsilon}$，则 $\partial r/\partial x_j=x_j/(d r)$，于是

$$
J^{\mathrm{rms}}_{ij}=\frac{\partial \hat x^{\mathrm{rms}}_i}{\partial x_j}=\frac{\delta_{ij}}{r}-\frac{x_i x_j}{d\,r^{3}}=\frac{1}{r}\left(\delta_{ij}-\frac{\hat x^{\mathrm{rms}}_i\hat x^{\mathrm{rms}}_j}{d}\right),
$$

即

$$
J^{\mathrm{rms}}=\frac{1}{r}\left(I-\frac{1}{d}\hat x^{\mathrm{rms}}(\hat x^{\mathrm{rms}})^{\top}\right).
$$

若 $\epsilon=0$，则 $\|\hat x^{\mathrm{rms}}\|_2^2=d$，故 $J^{\mathrm{rms}}x=0$，对 $x$ 的正缩放不变；但与 LayerNorm 不同，$J^{\mathrm{rms}}\mathbf 1\neq 0$，RMSNorm 不消除均值方向，只消去径向一个自由度。$\epsilon=0$ 时秩为 $d-1$；$\epsilon>0$ 时沿 $\hat x^{\mathrm{rms}}$ 方向的特征值为 $\epsilon/r^3$。

反向传播令 $v=\gamma\odot g$，得到

$$
\frac{\partial L}{\partial x}=\frac{1}{r}\left[v-\frac{(\hat x^{\mathrm{rms}})^{\top}v}{d}\hat x^{\mathrm{rms}}\right],\qquad \frac{\partial L}{\partial x_i}=\frac{1}{r}\left(\gamma_i g_i-\frac{\hat x^{\mathrm{rms}}_i}{d}\sum_j \hat x^{\mathrm{rms}}_j\gamma_j g_j\right),
$$

以及 $\partial L/\partial\gamma_i=g_i\hat x^{\mathrm{rms}}_i$。由于 $x_i$ 与 $\hat x^{\mathrm{rms}}_i$ 同号，RMSNorm 不改变每个特征分量的符号，只缩放整体幅值；它不能消除全体特征共同的正偏移。

**$\epsilon$ 与数值稳定。** 若 $x=0$ 且 $\epsilon=0$，则 $r=0$，前向出现 $0/0$；$\epsilon>0$ 使分母至少为 $\sqrt{\epsilon}$。但 $\epsilon$ 不能随意取大：若信号均方远小于 $\epsilon$，归一化输出被压向 0，温度/增益的梯度也变小。fp16/bf16 中计算 $\sum x_i^2$ 可能上溢或下溢，工程上通常在 fp32 中累加平方和并做 rsqrt，再转回原精度。LayerNorm 同理，而且不能直接用 $\frac1d\sum x_i^2-\mu^2$ 计算方差：当 $\mu^2\gg\sigma^2$ 时会发生灾难性相消，应先减均值再平方求和。

## 推导：QK-Norm 的 logits 上界

先看未做 QK-Norm 的缩放点积：$\ell_{ij}^{h}=q_{h,i}^{\top}k_{h,j}/\sqrt{d_h}$。若某一阶段 query 与 key 的范数按同一比例 $c>0$ 增大（例如权重范数增长或学习率把 $W_Q,W_K$ 放大），则 $q\to cq$、$k\to ck$，logits 放大 $c^2$ 倍；$c=10$ 时 logits 变为 100 倍。softmax 的 Jacobian 为 $\partial p_i/\partial \ell_j=p_i(\delta_{ij}-p_j)$，当某个 logit 比其余大很多时 $p_i\to 1$、$p_i(1-p_i)\to 0$，经过 softmax 的梯度随之饱和。QK-Norm 把 $q,k$ 的幅值与方向解耦，只保留其方向（或经增益调整的方向）。

三种归一化算子的上界（记归一化后向量为 $\tilde q,\tilde k$，固定增益为 1 或并入温度）：

1. **L2 单位化**：$\|\tilde q\|_2=\|\tilde k\|_2=1$。由 Cauchy–Schwarz，
$$
\tilde q^{\top}\tilde k\le\|\tilde q\|_2\|\tilde k\|_2=1,\qquad\Rightarrow\qquad |\ell|\le|\tau|.
$$
若再除以 $\sqrt{d_h}$，上界为 $|\tau|/\sqrt{d_h}$；温度与缩放因子不能同时使用而不声明，否则会重复缩放。下界由把 $\tilde k$ 换成 $-\tilde k$ 同理得到。
2. **逐头 RMSNorm（每头 $d_h$ 维，增益 1）**：记 $S_q=\sum_{a=1}^{d_h}q_a^2$，则 $\|\tilde q\|_2^2=d_h S_q/(S_q+d_h\epsilon)\le d_h$。若保留常用 $1/\sqrt{d_h}$ 缩放，则
$$
|\ell|\le\frac{1}{\sqrt{d_h}}\|\tilde q\|_2\|\tilde k\|_2\le\sqrt{d_h};
$$
若用可学习温度 $\tau_h$ 替代 $1/\sqrt{d_h}$，上界为 $|\ell|\le|\tau_h|\sqrt{d_h}$。
3. **逐头 LayerNorm 或带可学习增益**：设 $\tilde q=\gamma_q\odot\hat q$（忽略 $\beta_q$）或 $\tilde q=\gamma_q\odot\hat q+\beta_q$，则 $\|\tilde q\|_2\le\|\gamma_q\|_\infty\sqrt{d_h}$（有偏置时再加 $\|\beta_q\|_2$）。保留 $1/\sqrt{d_h}$ 缩放并忽略偏置时，
$$
|\ell|\le\frac{\|\gamma_q\|_\infty\|\gamma_k\|_\infty}{\sqrt{d_h}}\sqrt{d_h}\sqrt{d_h}=\sqrt{d_h}\,\|\gamma_q\|_\infty\|\gamma_k\|_\infty,
$$
若再加温度则再乘 $|\tau_h|$。关键点：只有增益与温度不随训练无界增长时，上界才是与 $q,k$ 权重范数无关的常数；可学习 $\gamma$ 或 $\tau$ 仍能让 logits 增大，只是把增长从 $q,k$ 范数转移到了显式参数，通常更容易被权重衰减与初始化约束。

**温度初始化。** L2 单位化且去掉 $1/\sqrt{d_h}$ 时，随机单位向量的内积标准差约为 $1/\sqrt{d_h}$；若希望初始 logits 的尺度与基线 $1/\sqrt{d_h}$ 缩放相当（约 1 的量级），温度初值应约为 $\sqrt{d_h}$，而不是默认 $\tau=1$。若既保留 $1/\sqrt{d_h}$ 又令 $\tau=1$，则等价于每头再乘一个可学习标量，初始化尺度未变。温度过小让注意力接近均匀分布（表达受限），过大则重新引入饱和。不同实现（L2 还是 RMS、是否保留 $1/\sqrt{d_h}$、$\tau$ 是否每头独立）不能仅因"有 QK-Norm"就认为等价。

**与 RoPE 的顺序。** 不带逐通道增益时，L2 与 RMS 归一化只依赖总范数，与 RoPE 的正交旋转可交换：先旋转后归一化与先归一化后旋转给出相同的 $\tilde q^{\top}\tilde k$ 与上界。带逐通道 $\gamma$ 时二者不可交换，因为旋转会混合不同通道的增益。因此实现必须固定"投影→RoPE→QK-Norm"或"投影→QK-Norm→RoPE"的顺序并在报告中说明。归一化轴始终按（batch, head, token）对 head_dim 独立计算，不能跨 token 或跨头归约。

**梯度含义。** RMSNorm 对 q 的雅可比形如 $\frac1r(I-\hat q\hat q^{\top}/d_h)$，反向梯度被投影到与 $\hat q$ 正交的子空间；$\epsilon=0$ 时沿 q 径向的更新不会通过归一化后的 logits 获得梯度。因此 QK-Norm 抑制的是"径向权重增长→logits 增长"这条通路，而不是让所有方向的梯度消失。

## 伪代码、参数与复杂度

```text
# 单个 token 的前向；归约与 rsqrt 用 fp32
LN(x, gamma, beta, eps):
    mu   = mean(x)
    var  = mean((x - mu)^2)
    s    = sqrt(var + eps)
    xhat = (x - mu) / s
    return gamma * xhat + beta          # 反向需要 mu, s, xhat

RMSNorm(x, gamma, eps):
    r    = sqrt(mean(x^2) + eps)
    xhat = x / r
    return gamma * xhat                  # 反向需要 r, xhat

QKNormAndLogit(q_h, k_h, mode, tau_h, eps):
    if mode == "l2":
        qn = q_h / max(norm2(q_h), eps)
        kn = k_h / max(norm2(k_h), eps)
        return tau_h * dot(qn, kn)       # tau 已含温度约定
    else:  # "rms"，保留 1/sqrt(d_h)
        qn = q_h / sqrt(mean(q_h^2) + eps)
        kn = k_h / sqrt(mean(k_h^2) + eps)
        return dot(qn, kn) / sqrt(d_h)   # 若再乘 tau_h 需声明
```

复杂度：设序列长度 $S$。LN 每个 token 前向约 $7d$ 次标量运算（不含 sqrt/rsqrt 指令；一次求均值归约加一次方差归约），时间 $O(Sd)$，空间 $O(Sd)$（保存 $\hat x$ 或反向重算）。RMSNorm 每个 token 约 $4d$ 次标量运算，只需一趟平方和归约（比 LN 少一趟均值归约与减均值），时间 $O(Sd)$，参数从 LN 的 $2d$ 降为 $d$。QK-Norm 对每个 token、每个头归一化 q 与 k：有 $H$ 个 query 头、$H_{kv}$ 个 KV 头时每 token 处理 $H d_h+H_{kv}d_h$ 个标量，时间 $O(S(H d_h+H_{kv}d_h))$，空间同阶（或重算）；附加参数为增益 $H d_h+H_{kv}d_h$ 与至多 $H$ 个温度（共享时更少）。

具体量级：取 $d=4096$、32 层、每层 2 个块内归一化加 1 个 final norm（共 65 个），LN 参数为 $65\times 2\times 4096=532{,}480$，RMSNorm 为 $65\times 4096=266{,}240$，差 266,240。按每层投影约 $12d^2=201{,}326{,}592$ 参数、32 层约 $6.44\times10^9$ 估算，该差值只占约 0.004%，说明 RMSNorm 的参数节省是真实的，但对总参数预算影响很小；它的主要工程收益是少一趟归约、减少均值广播与内存访问。同样，每个 token 的归一化运算是 $O(d)$，比 $O(d^2)$ 的投影低阶；但它属于逐 token 的 memory-bound 操作，在长序列和大 batch 下仍受带宽与 kernel 启动开销限制，不能把"少一次归约"外推成"显著降低总训练 FLOPs"。

QK-Norm 的参数量：以 $d_{\mathrm{model}}=4096$、$H=32$、$d_h=128$、$H_{kv}=8$ 为例，每层增益参数为 $32\times128+8\times128=5120$，每头温度至多 32 个；同期 q/k 投影参数为 $4096\times4096+4096\times1024=20{,}971{,}520$，QK-Norm 增益约占 0.024%。计算上，每 token 每层归一化 5120 个元素，而注意力主体为 $O(S^2 H d_h)$，归一化仍是小项，但位于注意力内核的关键路径上，融合实现会明显影响其实际开销。

## 手算示例一：LN 与 RMSNorm 的数值和梯度

取 $x=[1,2,3,4]$，$d=4$，$\gamma$ 全 1、$\beta$ 全 0，先取 $\epsilon=0$（实现用 $\epsilon=10^{-5}$ 时结果仅改变 $10^{-6}$ 相对量级）。

LayerNorm 手算：

- 均值 $\mu=(1+2+3+4)/4=2.5$；
- 偏差 $x-\mu=[-1.5,-0.5,0.5,1.5]$，平方和 $=2.25+0.25+0.25+2.25=5$，故 $\sigma^2=5/4=1.25$，$s=\sqrt{1.25}\approx1.118034$；
- 输出 $\hat x=[-1.341641,-0.447214,0.447214,1.341641]$，均值 0、方差 1，$\|\hat x\|^2=4$。

RMSNorm 手算：

- 平方和 $=1+4+9+16=30$，均方 $=30/4=7.5$，$r=\sqrt{7.5}\approx2.738613$；
- 输出 $\hat x^{\mathrm{rms}}=[0.365148,0.730297,1.095445,1.460593]$，均方为 1，均值约 0.912871，方差约 0.166667，保留了正的均值分量。

**梯度算例。** 取上游梯度 $g=[1,0,0,0]$（只对第一个输出位置有梯度，便于核算），$v=\gamma\odot g=[1,0,0,0]$。对 LN，$u=\hat x$，$\mathbf 1^{\top}v=1$，$u^{\top}v=-1.341641$，$1/s\approx0.894427$，由反向公式：

- $i=1$：$0.894427(1-0.25-0.25\times1.8)=0.894427\times0.30=0.268328$；
- $i=2$：$0.894427(0-0.25-0.25\times0.6)=0.894427\times(-0.40)=-0.357771$；
- $i=3$：$0.894427(0-0.25+0.25\times0.6)=0.894427\times(-0.10)=-0.089443$；
- $i=4$：$0.894427(0-0.25+0.25\times1.8)=0.894427\times0.20=0.178885$，四者之和为 0。

对 RMSNorm，$1/r\approx0.365148$，$(\hat x^{\mathrm{rms}})^{\top}v=0.365148$，于是 $\frac{\partial L}{\partial x_i}=\frac{1}{r}\left(v_i-\frac{0.365148}{4}\hat x^{\mathrm{rms}}_i\right)$：

- $i=1$：$0.365148(1-0.091287\times0.365148)=0.365148\times0.966667=0.352977$；
- $i=2$：$0.365148(0-0.091287\times0.730297)=0.365148\times(-0.066667)=-0.024343$；
- $i=3$：$0.365148(0-0.091287\times1.095445)=0.365148\times(-0.10)=-0.036515$；
- $i=4$：$0.365148(0-0.091287\times1.460593)=0.365148\times(-0.133333)=-0.048686$，和为 0.243432，不为 0（RMSNorm 不平移不变）。

参数梯度也顺手可得：$\partial L/\partial\gamma_i=g_i\hat x_i$，故两种归一化下 $\partial L/\partial\gamma_1$ 分别为 $-1.341641$ 与 $0.365148$。汇总如下表：

| 量（$\gamma=1$、$\beta=0$、$\epsilon=0$、$g=[1,0,0,0]$） | LayerNorm | RMSNorm |
|---|---|---|
| 统计量 | $\mu=2.5$，$\sigma^2=1.25$ | 均方 $=7.5$ |
| 缩放系数 | $s\approx1.118034$ | $r\approx2.738613$ |
| 归一化输出 | $[-1.341641,-0.447214,0.447214,1.341641]$ | $[0.365148,0.730297,1.095445,1.460593]$ |
| 输出均值 / 方差 | $0$ / $1$ | 约 $0.912871$ / 约 $0.166667$ |
| 梯度 $\partial L/\partial x$ | $[0.268328,-0.357771,-0.089443,0.178885]$ | $[0.352977,-0.024343,-0.036515,-0.048686]$ |
| 梯度和 | $0$ | 约 $0.243432$ |

## 手算示例二：二维 QK-Norm 的 logits

取 $d_h=2$，$q=[3,0]$，$k=[1,2]$，逐头 RMSNorm（$\gamma=1$、$\epsilon=0$）并保留 $1/\sqrt{d_h}$ 缩放：

- 未归一化：$q^{\top}k=3\times1+0\times2=3$，$\ell=3/\sqrt2\approx2.121320$。
- q 的均方 $=(9+0)/2=4.5$，RMS $=\sqrt{4.5}\approx2.121320$，$\tilde q=[1.414214,0]$；k 的均方 $=(1+4)/2=2.5$，RMS $\approx1.581139$，$\tilde k=[0.632456,1.264911]$。
- 点积 $\tilde q^{\top}\tilde k=1.414214\times0.632456=0.894427$，除以 $\sqrt2$ 得 $\ell_{\mathrm{QK}}\approx0.632456$。
- 上界检查：$\|\tilde q\|=\|\tilde k\|=\sqrt2$，故 $\tilde q^{\top}\tilde k\le2$，$|\ell_{\mathrm{QK}}|\le\sqrt2\approx1.414214$，结果 0.632456 在界内。
- 把 q、k 同时放大 10 倍：$q'=[30,0]$、$k'=[10,20]$。未归一化时 $\ell'=300/\sqrt2\approx212.132$；RMSNorm 后 $\tilde q'=\tilde q$、$\tilde k'=\tilde k$，$\ell'_{\mathrm{QK}}$ 仍为 0.632456（$\epsilon>0$ 时只在浮点精度内成立）。
- 对照 L2 变体：$\bar q=[1,0]$，$\bar k=[1/\sqrt5,2/\sqrt5]\approx[0.447214,0.894427]$，点积 $0.447214$；若再乘温度 $\tau=10$ 且不除 $\sqrt{d_h}$，logit $=4.472136$，满足 $|\ell|\le10$。

## 对比、变体与联合选择

三者不在同一层次：LN 与 RMSNorm 是块内逐 token 的特征归一化，QK-Norm 是注意力内部的逐头 q/k 归一化，可以同时使用（如 Pre-RMSNorm 主干加每头 QK-Norm）。选择时必须把归一化类型与位置、初始化、残差缩放和温度放在一起考虑。

| 维度 | LayerNorm | RMSNorm | QK-Norm |
|---|---|---|---|
| 归一化对象与轴 | 每 token 的 $d$ 维隐藏向量 | 每 token 的 $d$ 维隐藏向量 | 每头每 token 的 $d_h$ 维 q、k 向量 |
| 统计量 | 均值 $\mu$ 与有偏方差 $\sigma^2$ | 均方根 RMS | L2 范数或逐头 RMS/LN |
| 可学习参数 | $\gamma,\beta$，共 $2d$ | $\gamma$，共 $d$（通常无 $\beta$） | 可选增益 $\gamma_q,\gamma_k$ 与每头温度 $\tau$ |
| 不变性（$\epsilon=0$） | 平移与正缩放不变；输出零均值、单位方差 | 正缩放不变；保留均值，输出均方为 1 | q、k 正缩放不变；固定增益/温度下 logits 有界 |
| 前向开销 | 约 $7d$ 标量运算/token，两趟归约 | 约 $4d$ 标量运算/token，一趟归约 | 每 token 约 $H d_h+H_{kv}d_h$ 个元素 |
| 主要风险 | 需与位置、warmup、初始化配合 | 均值方向与偏移不被移除 | 温度/增益可学则上界放宽；与 RoPE 顺序有关 |

**与位置、初始化、残差缩放的联合选择。**

- **类型 × 位置**：现代解码器以 Pre-Norm 为主（位置问题见[归一化位置](unit:core.arch.block.norm-placement)）。在 Pre-Norm 中把 LN 换成 RMSNorm 通常只需 $\gamma$ 初始化 1 并确认 final LN 仍在；但 RMSNorm 只保证均方为 1，均值分量保留且方差通常小于 1，直接替换会改变残差支路增量的尺度。Post-LN 与 DeepNorm 式设计常以 LN 输出方差为 1 来推导缩放常数，替换为 RMSNorm 后残差缩放系数、warmup 与输出投影初始化都需要重新校准。
- **类型 × 初始化**：$\gamma=1$、$\beta=0$ 是常用初值；块内投影与残差输出投影的初始化共同决定每层新增方差，应与归一化输出统计量匹配。QK-Norm 的温度与增益初值应使初始 logits 尺度接近无 QK-Norm 基线：若同时增大 $W_Q,W_K$ 的标准差与 $\tau$，两者可能互相抵消，使 QK-Norm 的初始化优势消失。
- **类型 × 残差缩放**：残差流逐层累加子层增量（结构见[残差流与块结构](unit:core.arch.block.residual)），Pre-Norm 只归一化子层输入，不归一化残差主干。采用 $1/\sqrt{2L}$ 类残差缩放或 DeepNorm 的 $\alpha$ 缩放时，应分别检查 LN 与 RMSNorm 下主干方差与均值漂移：RMSNorm 不消除均值，若各层子层输出带同号偏置，直流分量会随深度累积，可能需要 final LN 或 LayerNorm 类去均值处理。
- **QK-Norm × 温度/增益**：明确是否保留 $1/\sqrt{d_h}$、温度是否每头独立、是否使用可学习增益。训练中应监控温度与增益范数；若它们增长，logits 上界也增长，QK-Norm 只消除了 $q,k$ 径向增长这一条路径。
- **类型 × 数值精度**：$\epsilon$ 过小会导致除零，过大则压缩小方差信号；fp16/bf16 下应强制 fp32 归约并避免方差相消，否则 LN 与 RMSNorm 的数值差异会被精度误差掩盖。

| 联合选择维度 | 需要同时检查的量 | 常见失败模式 |
|---|---|---|
| 类型 × 位置 | final LN 是否存在、子层输入/残差主干的统计量 | 换成 RMSNorm 后残差增量或输出 logits 尺度漂移 |
| 类型 × 初始化 | $\gamma$ 初值、$W_Q/W_K$ 方差、残差输出投影缩放 | 初始 logits 过小或过大，warmup 失配 |
| QK-Norm × 温度 | 是否保留 $1/\sqrt{d_h}$、$\tau$ 初值、是否每头独立 | 重复缩放令注意力过平坦，或 $\tau$ 过大仍饱和 |
| 归一化 × 精度 | $\epsilon$、累加精度、是否重算统计量 | fp16 上溢/下溢、极小方差放大噪声 |

## 常见误区、反例与失效条件

1. **误区：RMSNorm 是 LayerNorm 的近似，省略均值中心化不影响表示。** 反例：$x=[1,2,3,4]$ 的 LN 输出为 $[-1.341641,-0.447214,0.447214,1.341641]$，RMSNorm 输出为 $[0.365148,0.730297,1.095445,1.460593]$，方向与均值都不同。更直接地，给 $x$ 加常数 $c\mathbf 1$，LN 在 $\epsilon=0$ 时输出完全不变，RMSNorm 输出随 $c$ 改变；$x=[1,1,1,1]$ 时 LN 在 $\epsilon>0$ 下输出全 0，而 RMSNorm 输出约为全 1。RMSNorm 保留并缩放均值方向的信息，它与 LN 的"效果可比"是特定任务与模型上的经验结果，不是数学等价。
2. **误区：QK-Norm 保证 logits 很小，softmax 永不饱和。** 反例：逐头 RMSNorm 配 $1/\sqrt{d_h}$ 的上界是 $\sqrt{d_h}$；取 $d_h=128$，上界 $\sqrt{128}\approx11.31$，任意两 logit 的间隔最多约 22.6，仍可让单个注意力权重接近 1：一个 logit 取 $+11.31$、其余 $n-1$ 个取 $-11.31$ 时，$n=4096$ 下最大权重约 $1/(1+4095e^{-22.6})\approx1-6\times10^{-7}$。此外温度或逐通道增益可学习且未受约束时，上界随其增长。QK-Norm 只消除"q、k 范数无界增长使 logits 乘 $c^2$"这一条通道，不是所有饱和路径。
3. **误区：RMSNorm 省参数就等于显著节省训练算力或对总参数有可见影响。** 反例：前文 32 层、$d=4096$ 的估算中，65 个归一化层的 LN 与 RMSNorm 参数差约 26.6 万，仅占 32 层块内投影参数约 64.4 亿的 0.004%；每 token 归一化运算也比 $O(d^2)$ 投影低阶。主要收益是少一趟归约与更简单的内存访问，而非渐近复杂度；在大 batch 下它仍可能是带宽受限的小 kernel。
4. **误区：去掉 $\beta$ 总是无害，或偏移可被后续线性层完全吸收。** 若后续线性层无偏置（如 Llama 式无偏置解码器）或归一化后直接接门控/路由，偏移仍可能承载校准信息；若输入有较大共模偏移，无中心化的 RMSNorm 让偏移进入缩放后的特征，增大动态范围，在低精度量化下降低有效位数。偏移是否可吸收是架构相关的近似，不是恒等变换。
5. **失效条件：数值极限。** $\epsilon$ 过小或为 0 时，常数向量或全零填充 token 使 LN 方差或 RMSNorm 均方为 0，出现 $0/0$ 或 NaN；fp16 中平方和可能上溢（元素在 $10^3$ 量级时平方和可达 $10^6$，超过 fp16 上限 65504）或在小值下下溢；LN 用 $\frac1d\sum x_i^2-\mu^2$ 直接算方差会在大均值小方差时灾难性相消。修复：取 $\epsilon$ 约 $10^{-5}$ 至 $10^{-6}$、fp32 归约与 rsqrt、先减均值再平方求和、必要时先升精度。
6. **失效条件：归一化轴选错。** 若误把 LN 做在 batch 或序列维上，token 之间会泄漏统计量，破坏因果语言建模对自回归条件的独立性，且统计量依赖序列长度；QK-Norm 必须按 head_dim 逐头计算，若跨头或跨 token 归一化，会混合不同头与位置的尺度，前述上界推导不再成立。

## 2024 年以来的前沿与开放问题

**归一化类型的产业收敛。** [LLaMA（2023）](source:llama-2023) 的技术报告（预印本）以 RMSNorm、SwiGLU 与 RoPE 构成无偏置解码器配方；[Llama 3（2024）](source:llama3-2024) 的技术报告（预印本）在 15T token 规模上继续报告 RMSNorm 配方；[Qwen3（2025）](source:qwen3-2025) 的技术报告（预印本）在稠密与 MoE 系列中继续以 RMSNorm 作为块内归一化。这些报告支持"RMSNorm 已成为主流默认"的工程观察，但均为技术报告而缺乏同行评议的受控对照，且与激活函数、位置编码、优化器和数据配方捆绑，不能据此断言 RMSNorm 在所有架构、初始化与数值精度下都优于 LayerNorm。

**QK-Norm 的重新采用。** [OLMo 2（2024）](source:olmo2-2024) 的技术报告（预印本）把 QK-Norm 列为改善训练稳定性的架构改动之一，并配合两阶段训练流程记录；[Qwen3（2025）](source:qwen3-2025) 等报告也公开了各自的归一化与稳定性细节（是否采用 QK-Norm、归一化轴与温度形式应以原报告配置为准）。这说明 QK-Norm 在更大规模训练中重新受到重视，但公开报告通常缺少只改 QK-Norm 的隔离消融，难以分离它对训练稳定性、吞吐与最终验证损失的独立贡献。

**输出侧替代路线。** [Gemma 2（2024）](source:gemma2-2024) 的技术报告（预印本）对注意力 logits 与最终 logits 使用 soft-capping（形如 $\ell\mapsto c\tanh(\ell/c)$ 的压缩）。它与 QK-Norm 的目标相关但机制不同：QK-Norm 从输入侧固定 q、k 的尺度，soft-capping 从输出侧对大幅值 logits 做非线性压缩。二者可以叠加，但叠加后的初始温度、梯度与数值范围需要重新校准，不能把"用了 logit 限幅"等同于"做了 QK-Norm"。

**开放问题。** (1) 在统一数据、初始化与规模下，L2、逐头 RMSNorm、逐头 LayerNorm 三种 QK-Norm 参数化以及 logit soft-capping 的对照仍稀缺；(2) 温度是否应每头独立、是否受权重衰减、其最优初值如何随 $d_h$ 与序列长度缩放，缺少跨模型规律；(3) RMSNorm 丢弃均值方向在分布外数据、低精度推理与 MoE 路由输入上的影响尚未系统刻画；(4) 限制 logits 幅值是否会牺牲长上下文检索所需的尖锐注意力与可解释性（注意力熵、归纳头行为），训练稳定性与注意力选择性之间可能有权衡；(5) 上述 2024–2025 年来源均为技术报告或预印本，评测受训练数据、解码设置与基准污染影响，需要独立复现与同行评议才能形成稳健结论。

## 自测题与参考答案

说明：以下为自测题，不是企业真题。

1. **概念**：在 $\epsilon=0$ 的理想情形下，LN 与 RMSNorm 各自对输入 $x$ 有什么不变性？它们的输出分别落在什么集合上？
   参考答案：LN 对加常数 $c\mathbf 1$ 与正缩放 $\alpha x$ 都不变，输出满足零均值与单位方差（即 $\mathbf 1^{\top}\hat x=0$、$\|\hat x\|^2=d$），位于 $d-2$ 维流形；RMSNorm 只对正缩放不变，输出满足 $\|\hat x^{\mathrm{rms}}\|^2=d$，均值一般非零，保留了均值方向。

2. **推导**：从 $\sigma^2$ 对 $x_j$ 的导数出发推出 LayerNorm 的雅可比 $J$，并验证 $\epsilon=0$ 时 $J\mathbf 1=0$、$Jx=0$ 以及 $\operatorname{rank}(J)=d-2$。
   参考答案：按"推导"节的五步；关键用 $\sum_k(x_k-\mu)=0$ 得 $\partial\sigma^2/\partial x_j=2(x_j-\mu)/d$，整理得 $J=\frac1s(I-\frac1d\mathbf 1\mathbf 1^{\top}-\frac1d uu^{\top})$。因 $\mathbf 1\perp u$ 且 $\|\mathbf 1\|^2=\|u\|^2=d$，该算子在 $\mathbf 1$ 与 $u$ 两个方向特征值为 0、在正交补上为 $1/s$，故秩 $d-2$。$\epsilon>0$ 时沿 $u$ 的特征值为 $\epsilon/s^3$（正），秩变为 $d-1$，平移不变性仍精确、尺度不变性只近似成立。

3. **计算**：对 $x=[2,4]$（$d=2$，$\gamma=1$，$\beta=0$，$\epsilon=0$）求 LN 与 RMSNorm 输出；若 $g=[1,1]$，两者的 $\partial L/\partial x$ 各是多少？为什么 LN 的梯度会退化为零？
   参考答案：LN 中 $\mu=3$、$\sigma^2=1$、$s=1$，输出 $[-1,1]$；由于 $\epsilon=0$ 且 $d=2$，$J$ 的秩为 $d-2=0$，任何输入扰动都只改变被消去的平移/尺度方向，故 $\partial L/\partial x=[0,0]$。RMSNorm 中均方 $=(4+16)/2=10$、$r=\sqrt{10}\approx3.162278$，输出约 $[0.632456,1.264911]$；由反向公式得梯度约 $[0.126491,-0.063246]$（其和约 0.063245，因为 RMSNorm 不平移不变）。

4. **计算**：二维 head 中 $q=[0,1]$、$k=[1,1]$，缩放点积为 $q^{\top}k/\sqrt{d_h}$。采用 L2 单位化加温度 $\tau=5$（不再除以 $\sqrt{d_h}$），求 QK-Norm 前后 logits、上界，以及把 q、k 同时放大 3 倍后的 logits。
   参考答案：未归一化时 $q^{\top}k=1$，$\ell=1/\sqrt2\approx0.707107$。L2 归一化后 $\tilde q=[0,1]$、$\tilde k=[0.707107,0.707107]$，点积 $0.707107$，logit $=5\times0.707107=3.535534$，满足 $|\ell|\le5$。放大 3 倍后未归一化 logit 为 $9/\sqrt2\approx6.3640$，QK-Norm 后仍为 $3.535534$，上界不变。

5. **设计**：你接手一个 Pre-LN + LayerNorm 的模型，想换成 RMSNorm 并加入 QK-Norm，做 1B 参数、100B token 的消融时应检查哪些设置？至少列出四个会导致"改完更差"的遗漏。
   参考答案：检查是否有 final LN，残差支路缩放/输出投影初始化是否按 LN 的零均值单位方差标定；$\gamma$ 初始化为 1 时 RMSNorm 方差小于 1 是否改变残差增量尺度；QK-Norm 的归一化轴是否为逐头 head_dim、是否保留 $1/\sqrt{d_h}$、温度初值是否维持初始 logits 尺度、增益/温度是否每头独立；QK-Norm 与 RoPE 的顺序及逐通道增益是否一致；$\epsilon$ 与 fp32 归约是否适配 bf16/fp16 训练；warmup、权重衰减与优化器设置是否沿用旧配方。评估应分看 loss 尖峰率、梯度范数、logits 方差、注意力熵与最终验证损失，不能只看短期训练是否平稳。

## 参考资料与覆盖边界

参考资料：

- [Layer Normalization（Ba et al., 2016）](source:ba-2016) — 预印本；LayerNorm 定义及其在递归网络中的应用。
- [Root Mean Square Layer Normalization（Zhang & Sennrich, 2019）](source:rmsnorm-2019) — NeurIPS 2019 同行评议；去掉均值中心化与偏置、RMSNorm 及计算节省论证。
- [Query-Key Normalization for Transformers（Henry et al., 2020）](source:qknorm-2020) — EMNLP Findings 2020 同行评议；对 Q/K 归一化以稳定 logits。
- [LLaMA（Touvron et al., 2023）](source:llama-2023) — 技术报告（预印本）；RMSNorm + SwiGLU + RoPE 无偏置解码器配方。
- [OLMo 2（OLMo Team, 2024）](source:olmo2-2024) — 技术报告（预印本）；QK-Norm 与稳定性训练实践。

**覆盖检查。** 本单元覆盖知识数据中 `core.arch.block.norm-type` 的四个要点：LayerNorm 的逐 token 特征归一化与可学习 $\gamma/\beta$（定义、雅可比、反向传播）；RMSNorm 去均值与去偏置、按均方根缩放、参数与计算更省及"效果可比"的证据边界；QK-Norm 对 Q/K 的逐头归一化、logits 上界、温度与初始化；归一化类型/位置/初始化/残差缩放的联合选择。与相邻内容的边界：Post-LN/Pre-LN 的深层梯度路径、warmup 与 DeepNorm 细节属于[Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)；残差恒等通路与块堆叠属于[残差流与块结构](unit:core.arch.block.residual)；FFN、激活函数与 SwiGLU 属于[前馈网络、激活与 SwiGLU](unit:core.arch.block.ffn)；注意力中 Q/K/V 的投影、分头与缩放点积完整定义属于[Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)。位置编码的旋转细节、长度外推与最终输出层校准不在本单元范围内；评估应以 loss 尖峰、logits 方差、注意力熵与验证损失等可观察量判断，不把个别技术报告的稳定性归因当作普适定理。
