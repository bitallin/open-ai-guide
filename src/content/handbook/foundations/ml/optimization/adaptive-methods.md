---
uid: fnd.ml.optimization.adaptive-methods
kind: unit
title: 动量、自适应学习率与 Adam/AdamW
description: 推导动量指数滑动平均、重球与 Nesterov 加速、AdaGrad/RMSProp 的逐坐标缩放，以及 Adam 的偏差修正与 AdamW 解耦权重衰减的更新差别和失效条件。
order: 3
reviewed: "2026-12-23"
status: published
---

## 为什么需要动量与自适应学习率

在 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 中，条件数 $\kappa=L/m$ 决定了梯度下降需要多少步；在 [随机梯度、方差与批量](unit:fnd.ml.optimization.sgd-variance) 中，噪声又迫使步长不能太大。真实训练还面临第三种困难：不同坐标的梯度尺度相差几个数量级。嵌入表、LayerNorm 参数、注意力投影与输出层可能拥有不同的梯度方差与曲率，用同一个标量学习率更新时，小梯度坐标几乎不动，大梯度坐标容易震荡。

两类互补的思想试图解决这个问题：

- **动量（momentum）** 把历史梯度做指数滑动平均，使方向一致的坐标累积速度、来回震荡的方向相互抵消。它不改变坐标尺度，但改变了迭代的动力学，使条件数 $\kappa$ 在二次问题上的影响从 $\kappa$ 降到 $\sqrt{\kappa}$。
- **自适应学习率（adaptive learning rate）** 为每个坐标维护梯度平方的历史统计，用其平方根缩放该坐标的步长。AdaGrad 累积全部历史，RMSProp 改用指数滑动平均，Adam 同时维护一阶矩与二阶矩并做偏差修正；AdamW 则把权重衰减从梯度中解耦。

这些方法在 LLM 预训练中几乎成为默认配置，但它们并非常常比调好参的 SGD 更好，也不是无条件收敛。学完本单元，你应能：

- 写出动量、重球与 Nesterov 动量的更新式，在二次函数上推导动量如何把收缩因子从 $(\kappa-1)/(\kappa+1)$ 降到 $(\sqrt\kappa-1)/(\sqrt\kappa+1)$；
- 解释 AdaGrad 与 RMSProp 的逐坐标缩放、尺度不变性及其对稀疏/病态坐标的利弊；
- 推导 Adam 的一阶/二阶矩与偏差修正，解释为什么第一步更新几乎等于 $\eta\operatorname{sign}(g_1)$；
- 区分 Adam 中的 L2 正则与 AdamW 的解耦权重衰减，并能手算两种更新的差异；
- 识别 Adam 不收敛反例、AMSGrad、$\epsilon$ 位置、动量失效与对角自适应无法处理坐标相关性的边界。

先修是 [随机梯度、方差与批量](unit:fnd.ml.optimization.sgd-variance) 的无偏性与方差公式、[梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 的二次函数谱分析，以及 [矩阵微积分与自动微分](unit:fnd.math.linear.matrix-calculus) 中逐元素运算的记号。若记不清 Frobenius 范数与特征分解，可回看 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)。

直觉上，动量像在陡谷中滚动的球：沿谷底方向速度不断累积，垂直谷壁的来回运动被摩擦抵消；自适应学习率像给每个坐标装了独立油门，梯度一直很大的坐标自动收小油门，梯度较小的坐标保持较大油门。直觉的边界是：动量假设“历史方向对未来有参考价值”，在非平稳、噪声大或曲率突变时可能踩过最优；自适应假设“历史平方梯度能代表当前曲率或尺度”，但坐标相关时对角缩放无能为力，且历史统计本身会被噪声和梯度尖峰污染。

<figure class="theory-figure">
<svg viewBox="0 0 700 230" role="img" aria-labelledby="adam-title adam-desc" xmlns="http://www.w3.org/2000/svg">
<title id="adam-title">AdamW 的数据流</title>
<desc id="adam-desc">梯度 g 分成两路：一路经一阶矩 m 与偏差修正得到分子；另一路平方后经二阶矩 v 与偏差修正开平方得到分母；二者相除得到自适应方向，再与解耦权重衰减 λθ 相加，乘以学习率 η 后更新参数。</desc>
<defs><marker id="ad-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="95" width="70" height="36" rx="6" fill="#eef4f1" stroke="#057465"/><text x="49" y="118" text-anchor="middle">g_t</text>
<rect x="116" y="40" width="128" height="42" rx="6" fill="#f7f3ec" stroke="#8a6d3b"/><text x="180" y="58" text-anchor="middle">m_t = β₁m + (1−β₁)g</text><text x="180" y="74" text-anchor="middle">除以 1−β₁ᵗ</text>
<rect x="116" y="140" width="128" height="42" rx="6" fill="#f7f3ec" stroke="#8a6d3b"/><text x="180" y="158" text-anchor="middle">v_t = β₂v + (1−β₂)g²</text><text x="180" y="174" text-anchor="middle">除以 1−β₂ᵗ 后开平方</text>
<rect x="278" y="90" width="84" height="44" rx="6" fill="#eef4f1" stroke="#057465"/><text x="320" y="108" text-anchor="middle">m̂ / (√v̂ + ε)</text><text x="320" y="124" text-anchor="middle">逐坐标</text>
<rect x="398" y="90" width="104" height="44" rx="6" fill="#eef4f1" stroke="#057465"/><text x="450" y="108" text-anchor="middle">+ λ θ_{t−1}</text><text x="450" y="124" text-anchor="middle">解耦权重衰减</text>
<rect x="540" y="90" width="136" height="44" rx="6" fill="#f7f3ec" stroke="#8a6d3b"/><text x="608" y="108" text-anchor="middle">θ_t = θ_{t−1} − η_t ( · )</text><text x="608" y="124" text-anchor="middle">每坐标 O(1)</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#ad-arrow)">
<path d="M84 105 C 98 80, 100 68, 112 62"/><path d="M84 121 C 98 145, 100 155, 112 160"/>
<path d="M244 62 C 262 68, 266 82, 278 98"/><path d="M244 162 C 262 154, 266 138, 278 124"/>
<path d="M362 112 H394"/><path d="M502 112 H536"/>
</g>
<text x="14" y="24" fill="#586779" font-family="sans-serif" font-size="12">Adam 由 Adam 的一阶矩（动量）+ 二阶矩（逐坐标缩放）组成；AdamW 把 λθ 放在自适应分母之外。</text>
</svg>
<figcaption>

图 1：Adam 与 AdamW 的信息流。梯度 $g_t$ 更新两个指数滑动平均；偏差修正除以 $1-\beta^t$ 修正零初始化造成的低估；自适应方向与解耦权重衰减相加后再乘学习率。

</figcaption>
</figure>

## 符号、定义与算法约定

设参数 $\theta\in\mathbb R^d$，第 $t$ 步全局梯度为 $g_t=\nabla\hat R(\theta_{t-1})$ 或其 mini-batch 估计。所有向量运算（平方、开方、除法）默认**逐元素**进行，记 $\odot$ 为 Hadamard 积。超参包括学习率 $\eta$（可随 $t$ 变化，写作 $\eta_t$）、动量系数 $\beta_1\in[0,1)$、二阶矩衰减系数 $\beta_2\in[0,1)$、数值稳定常数 $\epsilon>0$、权重衰减系数 $\lambda\ge0$。

**定义 1（指数滑动平均，EMA）。** 给定序列 $x_t$ 与 $\beta\in[0,1)$，令 $s_0=0$ 并递推
$$
s_t=\beta s_{t-1}+(1-\beta)x_t.
$$
展开得 $s_t=(1-\beta)\sum_{i=1}^t\beta^{t-i}x_i$，权重之和为 $1-\beta^t$。若 $x_t\equiv x$ 为常数，则 $s_t=(1-\beta^t)x$，因此早期数值偏小；用 $\tilde s_t=s_t/(1-\beta^t)$ 修正后，$\tilde s_t=x$。EMA 的记忆长度约 $1/(1-\beta)$ 步：$\beta=0.9$ 约 10 步，$\beta=0.999$ 约 1000 步。若梯度是随机变量且 $\mathbb E[x_t]=\mu$ 平稳，则 $\mathbb E[s_t]=(1-\beta^t)\mu$，但 $s_t$ 的方差会因历史相关而变化。

**定义 2（逐坐标预条件）。** 若更新写成
$$
\theta_t=\theta_{t-1}-\eta_t D_t^{-1}g_t,
$$
其中 $D_t$ 是对角正定矩阵（例如 $D_t=\operatorname{diag}(\sqrt{v_t})$），称为对角预条件。Adam、AdaGrad 与 RMSProp 都属于对角预条件的一阶方法；它们不会旋转坐标，因此不能改变梯度协方差的非对角结构。

注意三种常见的记号约定：有的实现把 EMA 写成 $v_t=\beta v_{t-1}+(1-\beta)x_t$（无偏权重归一化），有的写成 $v_t=\beta v_{t-1}+x_t$（不归一化，后续需除以 $1-\beta^t$ 或接受尺度差异）。本单元统一使用带 $(1-\beta)$ 的 EMA 定义，而在 Adam 中显式写出偏差修正；两者只差一个与 $\beta$ 有关的常数因子，但若混淆会导致实际学习率相差数倍。

## 推导：动量与 Nesterov 加速

### 1. 重球法的更新与二次函数分析

重球法（heavy-ball）在 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 的梯度下降上加入惯性项：
$$
\theta_t=\theta_{t-1}-\eta g_t+\beta(\theta_{t-1}-\theta_{t-2}),
$$
也可以写成速度形式
$$
v_t=\beta v_{t-1}+g_t,\qquad \theta_t=\theta_{t-1}-\eta v_t.
\tag{1}
$$
式 (1) 中 $v_t=\sum_{i=1}^t\beta^{t-i}g_i$ 是未归一化的梯度 EMA（少了 $(1-\beta)$ 因子），其有效步长随 $\beta$ 不同而变；若改用归一化 EMA，只需把 $\eta$ 除以 $(1-\beta)$。动量法每步只多一次向量更新，额外内存 $O(d)$，计算代价 $O(d)$。

在二次函数 $f(\theta)=\frac12\theta^\top A\theta$ 上，对 $A$ 的每个特征方向 $\lambda$ 独立分析。设该坐标的序列为 $z_t$，则
$$
z_t=z_{t-1}-\eta\lambda z_{t-1}+\beta(z_{t-1}-z_{t-2})
\;\Longrightarrow\;
z_t=(1+\beta-\eta\lambda)z_{t-1}-\beta z_{t-2}.
\tag{2}
$$
特征方程为 $r^2-(1+\beta-\eta\lambda)r+\beta=0$。令 $a=\sqrt L$、$b=\sqrt m$、$\sqrt\kappa=a/b$，选择
$$
\beta=\Bigl(\frac{\sqrt\kappa-1}{\sqrt\kappa+1}\Bigr)^2,\qquad
\eta=\frac{4}{(\sqrt L+\sqrt m)^2}.
\tag{3}
$$
代入式 (2)：

- 当 $\lambda=L$ 时，$1+\beta-\eta L=-2\frac{a-b}{a+b}=-2\rho$，特征方程化为 $(r+\rho)^2=0$；
- 当 $\lambda=m$ 时，$1+\beta-\eta m=2\rho$，特征方程化为 $(r-\rho)^2=0$；
- 对 $\lambda\in(m,L)$，$1+\beta-\eta\lambda$ 落在端点之间，由二次方程根与系数关系，两根乘积为 $\beta=\rho^2$，模长不超过 $\rho$（一般为共轭复根）。

其中
$$
\rho=\frac{\sqrt\kappa-1}{\sqrt\kappa+1}<1.
\tag{4}
$$
因此所有特征方向每步至少收缩 $\rho$，而普通梯度下降的最优常数步长收缩因子是 $(\kappa-1)/(\kappa+1)$。**动量的作用是使对 $\kappa$ 的依赖从线性降到平方根**：$\kappa=100$ 时，GD 因子约 $0.98$，动量因子约 $0.82$。这与 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) 中 Nesterov 加速得到的 $O(\sqrt\kappa\log(1/\varepsilon))$ 迭代复杂度是同一个代数来源，但这里针对的是二次函数的重球法，不能自动推广到一般非二次函数。

**例子。** 取 $\kappa=9$（$L=9,m=1$）：$\sqrt\kappa=3$，$\rho=(3-1)/(3+1)=1/2$，$\beta=(1/2)^2=1/4$，$\eta=4/(3+1)^2=1/4$。对 $\lambda=1$ 与 $\lambda=9$，式 (2) 的根分别为 $r=0.5$（重根）与 $r=-0.5$（重根），每步收缩 $0.5$；对比普通 GD 的最优因子 $(\kappa-1)/(\kappa+1)=0.8$。代价是：若 $L,m$ 未知或估计不准，失配的 $\beta,\eta$ 可能使复根模长变大、出现振荡甚至发散。

### 2. Nesterov 动量与形式差异

Nesterov 加速在“预测点”处评估梯度，而不是在当前点使用历史速度。一种常见形式为
$$
y_t=\theta_t+\beta_t(\theta_t-\theta_{t-1}),\qquad
\theta_{t+1}=y_t-\eta\nabla f(y_t),
\tag{5}
$$
其中 $\beta_t$ 可取 $(t-1)/(t+2)$（即 [梯度下降单元](unit:fnd.ml.optimization.gd-convergence) 中的 $k/(k+3)$ 变体），在凸光滑问题上给出 $O(1/T^2)$。深度学习框架常实现常数动量的“Nesterov 更新”：
$$
b_t=\beta b_{t-1}+g_t,\qquad
\theta_t=\theta_{t-1}-\eta(g_t+\beta b_t),
\tag{6}
$$
它与 $y$ 外推形式在确定性光滑设定下相近，但在随机梯度下并不相同；不要在实现之间混用超参而不重新调参。

对于非凸目标，重球/Nesterov 不再有上述全局收敛保证，但它们在“一致方向累积、震荡方向抵消”上的作用仍成立。随机梯度下，动量相当于对梯度噪声多做一次低通滤波：$\beta$ 越大，方向越平滑，但也引入更长的滞后；若曲率或梯度分布随时间快速变化，历史梯度可能过时，导致超调或震荡。

## 推导：逐坐标自适应与权重衰减

### 1. AdaGrad：累计平方与稀疏坐标

AdaGrad（Adaptive Gradient）维护逐坐标累计平方
$$
G_t=\sum_{i=1}^t g_i\odot g_i,\qquad
\theta_t=\theta_{t-1}-\eta\,\frac{g_t}{\sqrt{G_t}+\epsilon}.
\tag{7}
$$
其经典在线凸分析在梯度有界、目标凸的条件下给出 $O(\sqrt T)$ 遗憾上界；直观上，对于稀疏出现的特征（大多数步 $g_i=0$），$G_i$ 增长慢，步长保持较大；频繁出现的大梯度坐标步长迅速减小。问题在于 $G_t$ 单调增长且无遗忘：训练后期即使梯度很小，分母仍很大，有效学习率趋于零，非凸深度网络常提前“学不动”。此外，坐标尺度差异被平方根压缩，Adam 论文也将其视为早期自适应方法的基础（[Kingma & Ba, 2015](source:kingma-2015-adam)）。

### 2. RMSProp：指数遗忘

RMSProp 把累计平方换为 EMA：
$$
v_t=\beta_2 v_{t-1}+(1-\beta_2)g_t\odot g_t,\qquad
\theta_t=\theta_{t-1}-\eta\,\frac{g_t}{\sqrt{v_t}+\epsilon}.
\tag{8}
$$
若梯度平稳，$v_t\to\mathbb E[g_t^2]$，分母反映坐标的 RMS 尺度；当某个坐标梯度突然变小，$v_t$ 会按 $\beta_2$ 衰减，允许该坐标重新获得较大步长。与 AdaGrad 相比，RMSProp 更适合非平稳与非凸训练，但零初始化导致早期 $v_t$ 偏小；如果把 $\epsilon$ 放在平方根外（$\sqrt{v_t}+\epsilon$）且 $\epsilon$ 很小，第一步的步长会很大，这正是 Adam 需要偏差修正的原因之一。若把 $\epsilon$ 放在平方根内（$\sqrt{v_t+\epsilon}$），它在小梯度时也会影响尺度，两种位置并不等价。

**尺度不变性。** 假设 $\epsilon=0$ 且忽略历史变化，把某个坐标的梯度整体乘以常数 $c>0$，则 $v_t$ 乘 $c^2$、$\sqrt{v_t}$ 乘 $c$，更新 $g/\sqrt v$ 不变。因此自适应方法对**单坐标均匀缩放**是（近似）不变的：这解释了它为何对特征尺度、层间梯度量级差异更稳健。但代价是梯度幅值信息被除以自身，步长主要取决于**历史相对变化**而非绝对大小；当需要“梯度很小就应停步”时，这种归一化反而不利。

### 3. Adam：一阶矩、二阶矩与偏差修正

Adam 同时维护梯度的一阶矩（动量）和平方梯度二阶矩（自适应缩放）：
$$
m_t=\beta_1 m_{t-1}+(1-\beta_1)g_t,\qquad
v_t=\beta_2 v_{t-1}+(1-\beta_2)g_t\odot g_t,
\tag{9}
$$
$$
\hat m_t=\frac{m_t}{1-\beta_1^t},\qquad
\hat v_t=\frac{v_t}{1-\beta_2^t},
\qquad
\theta_t=\theta_{t-1}-\eta_t\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}.
\tag{10}
$$
**为什么需要偏差修正。** 由定义 1，
$$
m_t=(1-\beta_1)\sum_{i=1}^t\beta_1^{t-i}g_i,\qquad
v_t=(1-\beta_2)\sum_{i=1}^t\beta_2^{t-i}g_i^2.
$$
若 $\mathbb E[g_i]=g$、$\mathbb E[g_i^2]=q$ 在同一位置近似不变，则
$$
\mathbb E[m_t]=(1-\beta_1)\sum_{i=1}^t\beta_1^{t-i}g=(1-\beta_1^t)g.
$$
同理 $\mathbb E[v_t]=(1-\beta_2^t)q$。除以 $1-\beta_1^t$、$1-\beta_2^t$ 后分别得到无偏的 $g$ 与 $q$ 的估计。由于 $\beta_2$ 通常接近 $0.999$，$1-\beta_2^t$ 在前几百步都很小：$t=1$ 时 $1-\beta_2=0.001$，若不修正，分母会被压小数百倍，步长异常巨大。例如 $\beta_1=0.9$、$\beta_2=0.999$、$g_1\ne0$：未修正时
$$
\frac{m_1}{\sqrt{v_1}}=\frac{0.1g_1}{\sqrt{0.001g_1^2}}\approx3.162\,\operatorname{sign}(g_1),
$$
修正后则恰为 $\operatorname{sign}(g_1)$。也就是说，若不做偏差修正，第一步的有效步长约是 $3.16\eta$ 而非 $\eta$；这在 warmup 与梯度裁剪之前足以导致发散。

**第一步的精确行为。** 由式 (10)，
$$
\frac{\hat m_1}{\sqrt{\hat v_1}+\epsilon}
=\frac{g_1}{\sqrt{g_1^2}+\epsilon}
=\operatorname{sign}(g_1)\cdot\frac{|g_1|}{|g_1|+\epsilon}.
\tag{11}
$$
当 $\epsilon\ll|g_1|$ 时，第一步对每个非零坐标的更新绝对值都约等于 $\eta$，与梯度大小无关。这既是 Adam 能迅速穿过小梯度平原的原因，也提醒我们：当某些坐标的真实梯度非常小、本应保持不动时，Adam 仍会以约 $\eta$ 的幅度推动它们；$\epsilon$ 的位置与取值因此不是“可以随便填”的常数，而是决定极小梯度坐标行为的参数。

**收敛性与反例。** Kingma 与 Ba 在在线凸设定、梯度有界等假设下给出了 Adam 的遗憾分析（[Kingma & Ba, 2015](source:kingma-2015-adam)）；后续研究（Reddi 等，2018）指出，原始 Adam 的逐坐标有效步长 $\eta_t/\sqrt{v_t}$ 不一定单调递减，当历史梯度很小时 $v_t$ 衰减可使有效步长重新上升，从而在某些凸问题上构造出不收敛或震荡的反例。AMSGrad 通过维护
$$
\tilde v_t=\max(\tilde v_{t-1},\,\hat v_t),\qquad
\theta_t=\theta_{t-1}-\eta_t\frac{\hat m_t}{\sqrt{\tilde v_t}+\epsilon}
\tag{12}
$$
使偏差修正后的分母不被最新下降的 $\hat v_t$ 拉低，从设计上修复该类反例；代价是额外记录 $\tilde v_t$（与 $v_t$ 同尺寸）并改变了实际步长。需要明确的是：AMSGrad 解决的是特定反例，并不给出任意非凸、随机、大规模设定下的全局收敛证明；Adam 在 LLM 训练中的成功主要是经验与工程证据。

**状态与复杂度。** Adam 每步对每个参数做常数次逐元素运算，时间 $O(d)$；状态为 $m_t,v_t$ 共 $2d$ 个标量，另有参数本身与可能的梯度缓冲。相对 SGD 的 $O(d)$ 状态多一倍，在万亿参数训练中这是显存与分布式通信的主要来源之一；这也是 Adafactor、GaLore、Lion、Muon 等降低状态或改变状态结构的工作的出发点（见 [大规模优化器：二阶近似与 LLM 优化器](unit:fnd.ml.optimization.large-scale)）。

### 4. AdamW：L2 正则与解耦权重衰减

**L2 正则下的 Adam。** 若在损失中加入 $\frac\lambda2\|\theta\|^2$，则梯度变为 $g_t+\lambda\theta_{t-1}$，再代入 Adam 的 (9)–(10)：
$$
m_t=\beta_1m_{t-1}+(1-\beta_1)(g_t+\lambda\theta_{t-1}),\qquad
v_t=\beta_2v_{t-1}+(1-\beta_2)(g_t+\lambda\theta_{t-1})^2,
\tag{13}
$$
$$
\theta_t=\theta_{t-1}-\eta_t\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}.
\tag{14}
$$
这里 $\lambda\theta$ 同时进入分子与分母，并被逐坐标历史梯度尺度归一化。结果有两层问题：（i）**权重衰减的有效强度依赖梯度历史**：某个坐标过去梯度大，则 $\lambda\theta$ 在分母中被压小，衰减相对变弱；反之梯度小的坐标可能被相对放大。（ii）当真实梯度 $g_t$ 接近零时，若 $\lambda\theta$ 主导 $m_t,v_t$，则 $\hat m_t/\sqrt{\hat v_t}\to\operatorname{sign}(\theta)$，更新幅度约 $\eta$，而不是与 $\theta$ 成比例的 $\eta\lambda\theta$；这意味着 L2 在自适应分母下可能产生与“按权重比例收缩”完全不同的动力学。

**解耦权重衰减（AdamW）。** Loshchilov 与 Hutter 提出把权重衰减移出梯度统计：
$$
m_t=\beta_1m_{t-1}+(1-\beta_1)g_t,\qquad
v_t=\beta_2v_{t-1}+(1-\beta_2)g_t^2,
$$
$$
\theta_t=\theta_{t-1}-\eta_t\Bigl(\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}+\lambda\theta_{t-1}\Bigr)
=(1-\eta_t\lambda)\theta_{t-1}-\eta_t\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}.
\tag{15}
$$
此处 $m_t,v_t$ 只由原始梯度更新，权重衰减项 $\eta_t\lambda\theta_{t-1}$ 不经过 $1/\sqrt{\hat v}$ 缩放，因此每个坐标按相同比例 $(1-\eta_t\lambda)$ 收缩；即使某坐标历史梯度很小，也不会被自适应分母改变衰减强度。注意“解耦”指与**自适应梯度统计**解耦，而不是与学习率解耦：式 (15) 中权重衰减仍乘 $\eta_t$，所以当 $\eta_t$ 按 warmup/余弦衰减变化时，实际每步衰减率也随之变化；若希望每步固定比例衰减，需要单独设置与 $\eta_t$ 无关的衰减率或在调度上做补偿。Loshchilov 与 Hutter 在图像分类与语言建模实验中报告，在相同调参预算下 AdamW 比带 L2 的 Adam 泛化更好，且对学习率与权重衰减的联合选择更稳定（[Loshchilov & Hutter, 2017](source:adamw-2017)，ICLR 2019）。

**与 SGD 的关系。** 对普通 SGD，L2 梯度更新为
$$
\theta_t=\theta_{t-1}-\eta(g_t+\lambda\theta_{t-1})=(1-\eta\lambda)\theta_{t-1}-\eta g_t,
$$
与解耦权重衰减 (15) 去掉自适应项后的形式完全一致；也就是说，SGD 下（学习率固定时）L2 与权重衰减等价。差异只在引入自适应分母后出现。下面这张表概括了四种组合：

| 方法 | 梯度/权重衰减进入方式 | 每步更新（简化） | 每坐标有效收缩 | 特点 |
| --- | --- | --- | --- | --- |
| SGD + L2 | $g_t+\lambda\theta_{t-1}$ | $\theta-\eta(g+\lambda\theta)$ | $(1-\eta\lambda)$ | 与 SGD 权重衰减等价；衰减随 lr 调度 |
| Adam + L2 | $g_t+\lambda\theta_{t-1}$ 进入 $m,v$ | $\theta-\eta\frac{\hat m^{L2}}{\sqrt{\hat v^{L2}}+\epsilon}$ | 依赖梯度历史，可能被归一化放大/压缩 | 正则强度与自适应尺度耦合 |
| AdamW | 原始 $g_t$ 进入 $m,v$，$\lambda\theta$ 解耦 | $(1-\eta\lambda)\theta-\eta\frac{\hat m}{\sqrt{\hat v}+\epsilon}$ | $(1-\eta\lambda)$ | 每坐标衰减一致；仍随 lr 调度变化 |
| Lion（对比） | 符号动量 + 解耦衰减 | $\theta-\eta(\operatorname{sign}(c_t)+\lambda\theta)$ | $(1-\eta\lambda)$ | 只有一阶动量状态，见大规模优化器单元 |

### 5. AdamW 算法模板与复杂度

```text
输入: 初始参数 θ0, 学习率调度 η_t (t=1..T), β1, β2, λ, ε
状态: m0 ← 0, v0 ← 0                      // 均与参数同形状
for t = 1, ..., T:
    g_t ← ∇ℓ(θ_{t−1})                      // mini-batch 梯度（可先做裁剪）
    m_t ← β1 m_{t−1} + (1−β1) g_t
    v_t ← β2 v_{t−1} + (1−β2) g_t ⊙ g_t
    m̂_t ← m_t / (1−β1^t)
    v̂_t ← v_t / (1−β2^t)
    θ_t ← θ_{t−1} − η_t ( m̂_t / (√v̂_t + ε) + λ θ_{t−1} )
返回 θ_T
```

单步需要 $O(d)$ 次逐元素运算与一次反向传播，状态内存为 $O(2d)$；若采用分布式数据并行，优化器状态还要参与分片、聚合与检查点存储。与原版 Adam 相比，唯一改变的算法行是最后一行把 $\lambda\theta_{t-1}$ 放在自适应分母之外；若使用 L2，则应在计算梯度前把 $\lambda\theta_{t-1}$ 加入 $g_t$，之后所有 $m_t,v_t$ 都随之变化。实现时常见的一个坑是：某些框架的 `weight_decay` 同时作用于偏置、LayerNorm 与嵌入，而另一些实现会排除这些参数；这不是数学定理的要求，而是经验选择，会影响有效正则与调参结果，需在报告中明确说明。

## 手算示例：三步 Adam 与 AdamW

取一维参数 $\theta_0=1$，梯度序列 $g_1=1$、$g_2=2$、$g_3=0$，超参 $\beta_1=0.9$、$\beta_2=0.999$、$\eta=0.1$、$\epsilon=10^{-8}$。先算不权重衰减的 Adam：

- **$t=1$**：$m_1=0.1$，$v_1=0.001$；$1-\beta_1=0.1$，$1-\beta_2=0.001$，故 $\hat m_1=1$、$\hat v_1=1$，自适应比 $=1/(1+10^{-8})\approx1$，更新 $0.1$，$\theta_1=0.9$。
- **$t=2$**：$m_2=0.9\cdot0.1+0.1\cdot2=0.29$；$v_2=0.999\cdot0.001+0.001\cdot4=0.004999$；$1-\beta_1^2=0.19$，$1-\beta_2^2=0.001999$，所以 $\hat m_2=0.29/0.19=1.5263$，$\hat v_2=0.004999/0.001999=2.5008$，$\sqrt{\hat v_2}=1.5814$，比值 $0.9652$；更新 $0.09652$，$\theta_2=0.80348$。
- **$t=3$**：$g_3=0$，$m_3=0.9\cdot0.29=0.261$，$v_3=0.999\cdot0.004999=0.004994$；$1-\beta_1^3=0.271$，$1-\beta_2^3=0.002997$，$\hat m_3=0.9631$，$\hat v_3=1.6663$，$\sqrt{\hat v_3}=1.2909$，比值 $0.7461$；更新 $0.07461$，$\theta_3=0.72887$。注意 $g_3=0$ 时动量项仍在推动参数，这是“惯性”的代价，也是为什么某些任务需要学习率衰减或自适应停止。

再算 AdamW，取 $\lambda=0.1$：

- $t=1$：自适应比仍为 $1$，但更新为 $-\eta(1+\lambda\theta_0)=-0.1(1+0.1)=-0.11$，故 $\theta_1=0.89$。
- $t=2$：$m_2,v_2$ 与上相同（由原始梯度算出），比值 $0.9652$；$\lambda\theta_1=0.089$，更新 $=-0.1(0.9652+0.089)=-0.10542$，$\theta_2=0.78458$。
- $t=3$：比值 $0.7461$，$\lambda\theta_2=0.07846$，更新 $=-0.1(0.7461+0.07846)=-0.08246$，$\theta_3=0.70213$。

| $t$ | $g_t$ | $m_t$ | $v_t$ | $\sqrt{\hat v_t}$ | 自适应比 $\hat m_t/\sqrt{\hat v_t}$ | $\theta_t$（Adam） | $\theta_t$（AdamW，$\lambda=0.1$） |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 0.1000 | 0.001000 | 1.0000 | 1.0000 | 0.90000 | 0.89000 |
| 2 | 2 | 0.2900 | 0.004999 | 1.5814 | 0.9652 | 0.80348 | 0.78458 |
| 3 | 0 | 0.2610 | 0.004994 | 1.2909 | 0.7461 | 0.72887 | 0.70213 |

作为对照，如果同样 $\lambda=0.1$ 用 Adam+L2：第一步把梯度改为 $1+0.1=1.1$，但偏差修正后 $\hat m_1/\sqrt{\hat v_1}=1.1/1.1=1$，更新仍为 $0.1$，$\theta_1=0.9$——与 Adam 相同而非 AdamW 的 $0.89$；这正是因为 L2 项被分母一并归一化。第二步 L2 梯度为 $2+0.1\cdot0.9=2.09$，重新计算得到 $\theta_2\approx0.80295$，更接近 Adam 而非 AdamW。这个数值例子说明：**把 $\lambda$ 从 Adam 的损失系数直接搬到 AdamW 的 `weight_decay` 并不会得到相同轨迹**，两者必须分别调参。

另外，若去掉偏差修正，$t=1$ 的比值为 $0.1/\sqrt{0.001}\approx3.162$，第一步就会把 $\theta_1$ 推到 $1-0.316=0.684$，比正确版本多动三倍；在 $\beta_2=0.999$ 的大模型默认设置下，这种偏差在最初数十步都很显著，正是 warmup 与偏差修正共同稳定早期训练的原因。

## 变体比较与适用条件

| 方法 | 每步状态内存 | 更新方向的核心 | 典型超参 | 优势 | 主要失效/限制 |
| --- | --- | --- | --- | --- | --- |
| SGD | $O(d)$ | $-g_t$ | $\eta$ | 简单、理论清晰、隐式偏置可分析 | 对条件数与尺度敏感，依赖手调 lr/权重衰减 |
| SGD + 动量/重球 | $O(d)$ | $-v_t$，$v$ 为梯度 EMA | $\eta,\beta\approx0.9$ | 加速一致方向、抑制震荡；二次上把 $\kappa$ 变 $\sqrt\kappa$ | 对噪声/非平稳敏感；大 $\beta$ 滞后 |
| Nesterov 动量 | $O(d)$ | 预测点梯度 + 惯性 | $\eta,\beta$ | 凸光滑确定性下有加速保证 | 随机/非凸保证弱；实现形式多易混淆 |
| AdaGrad | $O(d)$ | $-g_t/(\sqrt{\sum g^2}+\epsilon)$ | $\eta$ | 稀疏特征、坐标尺度自适应 | 累计分母导致 lr 过早衰减；非凸不理想 |
| RMSProp | $O(d)$ | $-g_t/(\sqrt{v_t}+\epsilon)$ | $\eta,\beta_2\approx0.9$ | 指数遗忘适配非平稳 | 无偏差修正时早期步长偏大；噪声下 $v$ 有偏 |
| Adam | $2d$ | $-\hat m_t/(\sqrt{\hat v_t}+\epsilon)$ | $\eta,\beta_1=0.9,\beta_2=0.999$ | 动量 + 逐坐标缩放，调参相对稳健 | 状态多一倍；收敛理论有反例；L2 耦合问题 |
| AdamW | $2d$ | 同 Adam + 解耦 $\lambda\theta$ | $\eta,\lambda,\beta_1,\beta_2$ | 正则与自适应解耦，泛化与稳定性通常更好 | 仍需调度/调参；衰减随 lr 变化；对角近似 |
| AMSGrad | $3d$（$m,v,\tilde v$） | 用 $\max$ 二阶矩替换 $v$ | 同 Adam | 修复特定不收敛反例 | 额外状态；不解决非凸/对角相关性问题 |
| Lion（前瞻） | $d$（仅一阶动量） | $\operatorname{sign}(\beta_1m+(1-\beta_1)g)$ | $\eta$ 更小、$\lambda$ 更大 | 状态减半、符号更新稳定 | 需重调超参；证据规模有限，详见大规模单元 |

## 常见误区、反例与失效边界

1. **“Adam/AdamW 是万能优化器，几乎不会不收敛。”** Adam 在随机非凸目标上没有一般收敛保证，原始分析依赖在线凸与有界梯度等条件；后续反例说明二阶矩 EMA 可导致有效步长回升。AMSGrad 与权重衰减、梯度裁剪、学习率调度是修补手段，不是普适证明。在 LLM 训练中，AdamW 对学习率、$\beta_2$、$\epsilon$ 与数值精度仍很敏感。
2. **“AdamW 只是把 Adam 的 L2 系数换个名字。”** 式 (13)–(15) 已表明二者不同：L2 项进入 $m_t,v_t$ 并被动归一化，而 AdamW 的 $\lambda\theta$ 在分母外。手算示例中第一步 Adam+L2 仍更新 $0.1$，AdamW 更新 $0.11$；第二步二者轨迹也不同。把 CIFAR 上调好的 L2 系数直接填到 AdamW 或反之，会改变有效正则强度并需要重调。
3. **“偏差修正是可有可无的小修正。”** 在前 $1/(1-\beta_2)\approx1000$ 步，$1-\beta_2^t$ 都不等于 1；第一步不修正的比值相对修正后放大的倍数为 $(1-\beta_1)/\sqrt{1-\beta_2}$，对 $0.9,0.999$ 是约 $3.16$ 倍（取决于 $\beta_1,\beta_2$）。更重要的是，不同坐标的 $\hat v_t$ 在早期都接近零，若没有修正，步长会由 $\epsilon$ 与初始梯度大小控制，几乎与曲率无关，极不稳定。
4. **“自适应学习率消除了对全局学习率调度的需要。”** 自适应只调整坐标间相对尺度；全局步长 $\eta_t$ 仍决定绝对速度与噪声底。LLM 训练普遍需要线性 warmup 与余弦/反平方根衰减；没有 warmup 时，早期 $\hat v_t$ 估计不足、梯度方差大，AdamW 容易发散。调度配方属于 [深度学习训练实践](topic:fnd.dl.training) 与 [预训练优化](topic:core.pretrain.optim)，但原理上离不开本单元的状态估计。
5. **“对角线自适应可以处理任意病态问题。”** 对角预条件只缩放坐标轴，不旋转坐标系。考虑二次函数 $f(\theta)=\frac12\theta^\top A\theta$，$A$ 的特征向量与坐标轴成 45°，即使 $A$ 的两个对角元相同，梯度在坐标上的方差也可能看起来“均衡”，但非对角耦合仍使轨迹震荡；Adam 无法利用 $g_1g_2$ 的相关性。K-FAC、Shampoo 与 Muon 等方法正是通过矩阵/张量结构或旋转正交化来突破这一限制（见 [大规模优化器](unit:fnd.ml.optimization.large-scale)）。
6. **“动量越大加速越明显。”** 式 (3) 的最优 $\beta$ 依赖 $\kappa$ 和二次性假设；在随机非凸问题中，大的 $\beta$ 会放大旧梯度的滞后与噪声，导致过冲或震荡。实践中 $\beta_1=0.9$ 是经验默认而非定理；对某些稀疏/大批量任务，$\beta_1=0.95$ 或更小都可能更合适，必须结合梯度范数、学习率与预热验证。
7. **“AdamW 的解耦意味着权重衰减与学习率无关。”** 式 (15) 显示更新里是 $\eta_t\lambda\theta$：若使用余弦衰减，训练后期的衰减系数 $(1-\eta_t\lambda)$ 会随学习率趋于零而趋近 1，实际正则越来越弱；如果希望恒定比例衰减，需要额外实现与调度解耦。另一方面，$\eta_t$ 变化还会同时改变梯度项与衰减项的平衡，因此“解耦”只是针对自适应分母的解耦，不是完全正交的模块。
8. **“$\epsilon$ 越小越好。”** $\epsilon$ 在 $\sqrt{\hat v_t}+\epsilon$ 中为极小梯度提供步长上界。当某坐标梯度长期为零时，$m_t,v_t$ 都趋于零，若 $\epsilon$ 取得过小，比值仍然可能是 $0/0$ 数值不稳定或由舍入决定；若 $\epsilon$ 过大，则会压扁小梯度坐标的有效步长。位置也很关键：$\sqrt{\hat v_t}+\epsilon$ 与 $\sqrt{\hat v_t+\epsilon}$ 在梯度小时给出不同步长。混合精度训练下还涉及 $\epsilon$ 与 FP16 动态范围、状态精度（FP32 状态）的配合。
9. **“AdaGrad 只在稀疏问题中有意义，现代深度网络不再使用。”** AdaGrad 的逐坐标自适应思想仍是 Adam 的基础；在推荐、嵌入与某些在线学习任务里，累计平方的“快速衰减”反而是想要的。真正需要批判的是把它无条件用于长期非平稳训练，而不是否定其思想。

## 前沿与开放问题

- **AdamW 是否仍是默认最优？** 2023 年 Lion 通过符号动量只保留一阶动量状态，在中等规模视觉与语言模型上报告与 AdamW 竞争或更好的结果，但需要重新调学习率（更小）与权重衰减（更大）（[Chen 等，2023](source:lion-2023)）。2024–2025 年的 Muon 则把动量矩阵正交化，并在 3B/16B MoE 训练上报告计算效率提升（[Liu 等，2025](source:liu-2025-muon)，预印本）。这些方法挑战的是 AdamW 的“对角二阶矩”假设，但公平比较需要匹配调参预算、批量、精度与总 token 数；现有证据多来自特定团队与规模，尚不能得出“AdamW 应被取代”的结论。
- **状态内存与精度的耦合。** AdamW 的 $m,v$ 使优化器状态成为大模型显存的重要部分；GaLore 将 Adam 状态放在低秩子空间以降低内存（[Zhao 等，2024](source:zhao-2024-galore)），Adafactor 用行/列因子分解二阶矩（[Shazeer & Stern，2018](source:adafactor-2018)），Lion 仅存一阶动量。这些方法在相同超参下是否保持收敛与稳定性、低精度（BF16/FP8）下的误差如何累积，仍是开放问题；具体近似对象与代价见 [大规模优化器](unit:fnd.ml.optimization.large-scale)。
- **自适应方法的收敛理论缺口。** 对非凸随机设定，Adam、AdamW、RMSProp 的收敛率通常只能在额外假设（有界梯度、有界二阶矩、学习率足够小、噪声结构化）下给出；Lion、Muon 等符号/正交化更新的理论更少。理解“自适应分母如何与梯度噪声、权重衰减、调度耦合”是当前理论与实验之间的主要鸿沟。
- **权重衰减、学习率与模型宽度的联合缩放。** 在 μP 等参数化下，学习率可能需随宽度调整；AdamW 的解耦权重衰减是否应随宽度/批量/学习率缩放，尚无统一共识。不同实验室报告的“$\lambda=0.1$ 最优”往往绑定具体模型、token 数与调度；从理论上看，式 (15) 中 $\eta_t\lambda$ 的乘积才是每步收缩因子，这是未来统一配方的自然坐标。

## 自测与面试追问

1. **概念题**：为什么动量可以把二次函数上的条件数依赖从 $\kappa$ 降到 $\sqrt\kappa$？请写出重球法在特征坐标上的递推和最优 $\beta,\eta$。  
   *要点*：特征递推 $z_t=(1+\beta-\eta\lambda)z_{t-1}-\beta z_{t-2}$；取 $\beta=((\sqrt\kappa-1)/(\sqrt\kappa+1))^2$、$\eta=4/(\sqrt L+\sqrt m)^2$，特征根模长均为 $(\sqrt\kappa-1)/(\sqrt\kappa+1)$；对比 GD 最优根因子 $(\kappa-1)/(\kappa+1)$。前提是二次函数，非二次/随机时只是近似。
2. **推导题**：写出 Adam 的偏差修正公式，并说明为什么 $t=1$ 时 $\hat m_1/\sqrt{\hat v_1}\approx\operatorname{sign}(g_1)$。如果去掉偏差修正，第一步的有效步长会放大多少倍？  
   *要点*：$\hat m_t=m_t/(1-\beta_1^t)$、$\hat v_t=v_t/(1-\beta_2^t)$；由 $m_1=(1-\beta_1)g_1$、$v_1=(1-\beta_2)g_1^2$，修正后比值恰为 $g_1/|g_1|$。不修正比值为 $(1-\beta_1)/\sqrt{1-\beta_2}$；对 $0.9,0.999$ 约 $3.16$ 倍，一般 $\beta_2$ 越接近 1 偏差越大。
3. **计算题**：对一维梯度 $g_1=1,g_2=2,g_3=0$、$\beta_1=0.9,\beta_2=0.999,\eta=0.1,\lambda=0.1,\theta_0=1$，复算 Adam 与 AdamW 的第一步与第二步参数，并比较 Adam+L2。  
   *提示*：参考手算示例：Adam $\theta_1=0.9$、$\theta_2\approx0.8035$；AdamW $\theta_1=0.89$、$\theta_2\approx0.7846$；Adam+L2 的 $\theta_1=0.9$、$\theta_2\approx0.803$。关键是 L2 进入 $m,v$ 而 AdamW 的衰减不进入。
4. **面试追问**：为什么 Adam 在早期必须做 warmup，而 SGD 有时可以不 warmup？  
   *要点*：Adam 的 $v_t$ 从零开始，早期估计不可靠，第一/前几十步的步长由 $\hat m/\sqrt{\hat v}$ 与 $\epsilon$、梯度大小共同决定，容易出现约 $\eta$ 量级的大步；大模型学习率较大时更易发散。Warmup 逐步放大 $\eta_t$ 给 $v_t$ 估计时间去积累；SGD 没有这一自适应分母，早期步长由梯度大小和 $\eta$ 决定，通常更温和但也可能因初始化尺度不佳而需要 warmup（与归一化、残差结构相关）。
5. **设计题**：你在训练中发现某层梯度的元素级方差差异很大、坐标之间相关性强，且显存不足以存两份 Adam（$m,v$）状态。请比较三条路线（减小状态、利用矩阵结构、换更新规则），给出优缺点与验证方式。  
   *要点*：减小状态可用 Adafactor 的行/列分解或 Lion 单状态；利用矩阵结构可用 K-FAC/Shampoo/Muon（正交化或 Kronecker 预条件），代价是矩阵运算与分布式通信；换更新规则如 GaLore 低秩投影。验证方式包括固定 token 数与调参预算的对照、监控梯度范数/更新 RMS/损失尖峰、检查低精度状态与通信开销、在多个种子与下游评估上比较；要区分“内存下降”与“统计效率提升”。
6. **边界题**：Adam 的自适应分母能否修复 $f(x,y)=\frac12(x-y)^2+\epsilon(x+y)^2$ 这种坐标耦合？请构造或解释一个例子。  
   *提示*：$A$ 的特征向量是 $(1,-1)$ 与 $(1,1)$，梯度在两坐标强相关；对角 $v_t$ 只看每个坐标的平方历史，无法区分两个旋转后的特征方向。对角预条件后的迭代矩阵 $I-\eta D^{-1}A$ 仍可能有较大条件数，故需要非对角/矩阵预条件（K-FAC、Shampoo、Muon 等）。

## 参考资料与覆盖检查

- Diederik P. Kingma & Jimmy Ba, *Adam: A Method for Stochastic Optimization*（ICLR 2015）：Adam 的一阶/二阶矩、偏差修正与 AdaGrad/RMSProp 的统一描述（[Kingma & Ba, 2015](source:kingma-2015-adam)）。
- Ilya Loshchilov & Frank Hutter, *Decoupled Weight Decay Regularization*（ICLR 2019；arXiv 2017）：AdamW 与 L2 的差别（[Loshchilov & Hutter, 2017](source:adamw-2017)）。
- Ilya Loshchilov & Frank Hutter, *SGDR: Stochastic Gradient Descent with Warm Restarts*（ICLR 2017）：余弦学习率调度与热重启的原始实践之一（[Loshchilov & Hutter, 2017](source:loshchilov-2017-sgdr)）。
- Xiangning Chen et al., *Symbolic Discovery of Optimization Algorithms*（ICML 2023）：Lion 符号动量与一阶状态优化器（[Chen 等，2023](source:lion-2023)）。
- Jingyuan Liu et al., *Muon is Scalable for LLM Training*（arXiv 预印本，2025）：正交化动量更新在大规模训练中的证据与边界（[Liu 等，2025](source:liu-2025-muon)）。

**覆盖检查。** 本单元覆盖要点：① 动量法的指数滑动平均与 Nesterov 变体（开头“动量与 Nesterov 加速”一节及式 (1)–(6)）；② RMSProp 与 AdaGrad 的逐坐标缩放（“逐坐标自适应”一节及式 (7)–(8)）；③ Adam 的一阶/二阶矩估计与偏差修正（式 (9)–(12)、手算示例）；④ L2 正则与解耦权重衰减在 AdamW 中的差异（式 (13)–(15)、手算示例与误区 2、7）。与相邻单元的边界：条件数与确定性收敛分析在 [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence)；随机方差与批量温度在 [随机梯度、方差与批量](unit:fnd.ml.optimization.sgd-variance)；K-FAC/Shampoo/Muon/GaLore 等大规模近似在 [大规模优化器](unit:fnd.ml.optimization.large-scale)；具体学习率预热/调度配方、混合精度与训练循环见 [深度学习训练实践](topic:fnd.dl.training)。本单元不重复非凸景观与隐式偏置讨论（见 [非凸优化、鞍点与隐式偏置](unit:fnd.ml.optimization.nonconvex-landscape)）。
