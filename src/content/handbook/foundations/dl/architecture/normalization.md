---
uid: fnd.dl.architecture.normalization
kind: unit
title: 批归一化、层归一化与 RMSNorm
description: 推导 BatchNorm 的前向与梯度、训练推理统计量差异以及 LayerNorm/RMSNorm 的归一化轴，辨析内部协变量偏移解释的局限并给出 Pre-LN/Post-LN 稳定性取舍。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要归一化：深层网络的尺度漂移与优化矛盾

深层网络训练时有三个反复出现的现象：激活值随层数迅速放大或缩小；损失对学习率和初始化的选择极其敏感；同一套超参数换个深度或批量大小就难以复现。早期解释把这些现象归因于**内部协变量偏移（internal covariate shift, ICS）**：每一层参数的更新会改变它提供给下一层的输入分布，下一层不得不持续适应“移动的目标”。Batch Normalization（BN）的原始论文在层间插入标准化操作，用当前小批量的均值与方差把每个特征的分布拉回均值 0、方差 1，再学习缩放 $\gamma$ 与平移 $\beta$；实验显示 BN 允许更大的学习率、减少对初始化的依赖并显著加速训练（[Ioffe & Szegedy, 2015](source:ioffe-2015)）。

然而，“BN 通过消除 ICS 起作用”这一因果解释很快受到质疑。Santurkar 等人的对照实验发现：即使人为在 BN 之后注入噪声、重新引入显著的分布漂移，网络仍能快速训练；反之，仅仅观察或惩罚 ICS 并不能预测 BN 的收益。他们认为 BN 更重要的作用是**重参数化并平滑优化景观**——让损失函数对参数扰动更不敏感、梯度更可预测，从而允许更大的稳定步长（[Santurkar et al., 2018](source:santurkar-2018-bn)）。这一争论不是文字游戏：它决定了我们在小批量、变长序列、分布式训练与推理部署中应如何选择归一化层，以及何时不应期待归一化“自动解决”所有优化问题。

本单元结束时，你应该能够：

- 写出 BatchNorm、LayerNorm、GroupNorm/InstanceNorm 与 RMSNorm 的统计量集合与归一化公式，说明各自对哪些变换具有不变性；
- 推导 BN 对输入的梯度，解释为什么它对同一特征跨样本耦合，并完整跟踪训练阶段批量统计量与推理阶段移动平均的差异；
- 分析 Pre-LN 与 Post-LN 残差块的梯度路径差异，解释为什么 Pre-LN 更易稳定训练、代价是什么；
- 用自己的话复述 ICS 解释的局限与“优化景观平滑”证据，并识别 BN 在小批量、变长序列与推理分布偏移下的失败模式。

先修内容包括 [反向传播与计算图](unit:fnd.dl.neural.backprop)、[初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual) 与 [激活函数与梯度特性](unit:fnd.dl.neural.activations)；统计量部分可参考 [概率分布](topic:fnd.math.probability)。归一化与残差放在一起如何组成 Transformer 块，见 [Transformer 块与归一化](topic:core.arch.block) 及 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)；本单元负责一般机制与谱系比较，不重复 Transformer 块的具体实现。

## 先修与直觉：把每一层的输入拉回可控尺度

直觉上，如果某一层输入的每个特征都被缩放成“均值 0、标准差 1”，下一层权重的更新就不会因为某个特征尺度是另一个的 100 倍而被迫使用极小的学习率；仿射参数 $\gamma,\beta$ 又允许网络在需要时恢复尺度与偏移，因此看起来“既稳定又不损失表达力”。可以把归一化理解为在每层前面加一个自适应的坐标变换：它不改变特征之间的相对形状，只调节尺度与位置。

这个直觉需要立刻加上三条边界。第一，归一化不是“把信息删掉”：当 $\gamma\neq0$ 时变换在统计量已知的前提下是可逆的，但统计量本身依赖输入，尤其 BN 的统计量依赖同批其他样本，因此它确实改变了模型对输入的依赖方式。第二，**BN、LN、RMSNorm 的区别不在“除以标准差”这一步，而在统计量沿哪些维度求、统计量在训练与推理时是否相同**。第三，归一化并不保证泛化，也不必然改善所有任务：它可能抹去幅度信息、在小批量下引入噪声、在变长序列中把填充 token 混入统计量。下面的定义会把“轴”与“训练/推理”两件事讲清楚。

<figure class="theory-figure">
<svg viewBox="0 0 700 260" role="img" aria-labelledby="norm-title norm-desc" xmlns="http://www.w3.org/2000/svg">
<title id="norm-title">归一化层的统计轴</title>
<desc id="norm-desc">一个 3 行 4 列的激活矩阵，行表示样本或序列位置，列表示特征或通道。BatchNorm 沿列方向跨样本求统计量，LayerNorm 沿行方向对单个样本求统计量，RMSNorm 同样沿行但不减均值，GroupNorm 在通道分组内跨空间位置求统计量。</desc>
<g stroke="#8aa0b3" stroke-width="1" fill="none">
<rect x="70" y="55" width="240" height="150"/>
<line x1="70" y1="105" x2="310" y2="105"/><line x1="70" y1="155" x2="310" y2="155"/>
<line x1="130" y1="55" x2="130" y2="205"/><line x1="190" y1="55" x2="190" y2="205"/><line x1="250" y1="55" x2="250" y2="205"/>
<rect x="190" y="55" width="60" height="150" fill="#057465" fill-opacity="0.12" stroke="#057465" stroke-width="2"/>
<rect x="70" y="155" width="240" height="50" fill="#b45309" fill-opacity="0.14" stroke="#b45309" stroke-width="2"/>
</g>
<g fill="#152234" font-size="13" font-family="sans-serif">
<text x="86" y="87">x₁₁</text><text x="146" y="87">x₁₂</text><text x="206" y="87">x₁₃</text><text x="266" y="87">x₁₄</text>
<text x="86" y="137">x₂₁</text><text x="146" y="137">x₂₂</text><text x="206" y="137">x₂₃</text><text x="266" y="137">x₂₄</text>
<text x="86" y="187">x₃₁</text><text x="146" y="187">x₃₂</text><text x="206" y="187">x₃₃</text><text x="266" y="187">x₃₄</text>
<text x="390" y="70" fill="#057465">BatchNorm（训练）：按列跨样本（以及空间位置）</text>
<text x="390" y="110" fill="#b45309">LayerNorm：按行，对单个样本/位置的特征</text>
<text x="390" y="145">RMSNorm：同 LayerNorm 轴，但不减均值</text>
<text x="390" y="180">GroupNorm：按样本内通道分组（×空间）</text>
</g>
<text x="74" y="32" fill="#152234" font-size="13" font-family="sans-serif">激活矩阵：B=3 个样本，D=4 个特征</text>
</svg>
<figcaption>

图 1：归一化层的关键差异是统计量轴。BatchNorm 沿批量（及卷积空间）维统计每个通道；LayerNorm 对每个样本或序列位置在特征维统计；RMSNorm 用平方均值代替均值与标准差；GroupNorm 在样本内对通道分组统计。图中 3×4 仅为示意，实际矩阵尺寸由批量、序列长度与通道数决定。

</figcaption>
</figure>

## 定义、符号与假设

先给出统一的归一化算子。设某组标量集合为 $\mathcal{S}$，$x_i$ 是其中一个元素，定义

$$
\mu_{\mathcal S}=\frac{1}{|\mathcal S|}\sum_{i\in\mathcal S}x_i,\qquad
\sigma_{\mathcal S}^2=\frac{1}{|\mathcal S|}\sum_{i\in\mathcal S}(x_i-\mu_{\mathcal S})^2,
$$

$$
\hat x_i=\frac{x_i-\mu_{\mathcal S}}{\sqrt{\sigma_{\mathcal S}^2+\epsilon}},\qquad
y_i=\gamma\,\hat x_i+\beta,
$$

其中 $\epsilon>0$ 是防止除零的数值稳定项（常见 $10^{-5}$ 或 $10^{-6}$），$\gamma,\beta$ 是可学习的逐特征仿射参数（某些版本省略 $\beta$）。不同归一化层的差别在于如何为每个元素选择 $\mathcal S$，以及 $\gamma,\beta$ 如何共享。

**BatchNorm（BN）。** 对四维卷积激活 $X\in\mathbb{R}^{B\times C\times H\times W}$，训练时对每个通道 $c$ 选择

$$
\mathcal S_{c}=\{(b,h,w): b=1,\dots,B,\ h=1,\dots,H,\ w=1,\dots,W\},
$$

即均值与方差在批量与空间维上计算，共 $m=B\cdot H\cdot W$ 个元素；$\gamma_c,\beta_c$ 逐通道。对全连接激活 $X\in\mathbb{R}^{B\times D}$ 则 $\mathcal S_{d}=\{1,\dots,B\}$。BN 在训练时还维护移动平均 $\mu_{\text{run}},\sigma^2_{\text{run}}$；推理时**不再使用当前批量统计量**，而用移动平均做标准化，再乘 $\gamma$ 加 $\beta$。标准 BN 对归一化使用有偏方差 $1/m$，移动方差的更新在很多实现中采用无偏估计 $1/(m-1)$（当 $m>1$），两者在小批量时差异不可忽略。

**LayerNorm（LN）。** 对每个样本（或在序列模型中每个 token 位置）选择特征维：

$$
\mathcal S_{b}=\{1,\dots,D\}\quad\text{或}\quad \mathcal S_{b,t}=\{1,\dots,D\},
$$

即均值方差沿最后一维（通道/特征）计算，$\gamma,\beta$ 逐特征；LN 对每个样本独立，训练与推理完全一致，不依赖批量大小。对卷积特征图，LN 通常把 $(C,H,W)$ 一起作为每个样本的统计集合，等价于后文 GroupNorm 的 $G=1$。

**InstanceNorm、GroupNorm。** 对 $X\in\mathbb{R}^{B\times C\times H\times W}$，InstanceNorm 对每个样本的每个通道在空间维统计：$\mathcal S_{b,c}=\{(h,w)\}$，每个通道一套统计量。GroupNorm 把 $C$ 个通道分成 $G$ 组（$G\mid C$），对样本 $b$ 与组 $g$ 统计组内 $(C/G)\times H\times W$ 个元素：$\mathcal S_{b,g}=\{(c,h,w): c\in g\}$；当 $G=C$ 时退化为 InstanceNorm，当 $G=1$ 时退化为对 $(C,H,W)$ 的 LayerNorm（单个样本上）。GroupNorm 与批量无关，适合小批量检测与视频/医学图像。

**RMSNorm。** Root Mean Square Layer Normalization 只做缩放、不做均值中心化：

$$
\operatorname{RMS}(x)=\sqrt{\frac{1}{D}\sum_{j=1}^{D}x_j^2+\epsilon},\qquad
y_i=\gamma_i\,\frac{x_i}{\operatorname{RMS}(x)}.
$$

它通常没有偏置项 $\beta$，统计集合与 LN 相同（每个 token 的特征维）；当输入均值为零时 RMSNorm 与不带 $\beta$ 的 LN 只差 $\epsilon$ 与常数缩放。RMSNorm 计算更省（少一次均值归约与减法），并被 LLaMA 等大规模解码器广泛采用（[Zhang & Sennrich, 2019](source:rmsnorm-2019)；[Touvron et al., 2023](source:llama-2023)）。

**Pre-LN 与 Post-LN。** 对第 $l$ 个残差块，设子层为 $F_l$（注意力或前馈网络），则

$$
\text{Post-LN: } x_{l+1}=\operatorname{LN}\bigl(x_l+F_l(x_l)\bigr),
\qquad
\text{Pre-LN: } x_{l+1}=x_l+F_l\bigl(\operatorname{LN}(x_l)\bigr).
$$

原始 Transformer 使用 Post-LN；现代大语言模型（如 LLaMA 系列）普遍使用 Pre-LN（[Vaswani et al., 2017](source:vaswani-2017)；[Xiong et al., 2020](source:preln-2022)）。**这里只分析稳定性机制**，Transformer 块内具体放置位置与 QK-Norm 等工程细节归 [Transformer 块与归一化](topic:core.arch.block)，本单元不重复。

**假设与约定。** 展开公式时默认 $\epsilon$ 固定且不参与求导（实际求导中 $\epsilon$ 也会进入分母，但形式上的 $\sigma^2+\epsilon$ 统一处理即可），$\gamma$ 非零，批内样本独立同分布（或至少可交换）；对序列模型，LN 的统计集合按有效 token 计算，padding 位置应被掩码排除。除特别说明外，我们区分定义（公式）、定理（在明确假设下证明的恒等式/不等式）、经验现象（实验观察）与猜测。

## 推导：BN 梯度、尺度不变性与 Pre-LN 的恒等路径

### 1. BatchNorm 的梯度为何跨样本耦合

固定一个特征通道，记该通道在批量中的 $m$ 个值为 $x_1,\dots,x_m$，令 $s=\sqrt{\sigma^2+\epsilon}$，$\hat x_i=(x_i-\mu)/s$，$y_i=\gamma\hat x_i+\beta$。给定上游梯度 $g_i=\partial L/\partial y_i$，定义 $h_i=\gamma g_i=\partial L/\partial \hat x_i$。先求 $\hat x_i$ 对 $x_j$ 的偏导：

$$
\frac{\partial \hat x_i}{\partial x_j}
=\frac{1}{s}\left(\delta_{ij}-\frac{1}{m}-\frac{\hat x_i\hat x_j}{m}\right).
$$

推导如下：$\partial\mu/\partial x_j=1/m$；$\partial\sigma^2/\partial x_j=2(x_j-\mu)/m$；因此 $\partial s/\partial x_j=(x_j-\mu)/(m s)$；对 $\hat x_i=(x_i-\mu)s^{-1}$ 用乘积法则，得到

$$
\frac{\partial \hat x_i}{\partial x_j}
=\frac{\delta_{ij}}{s}-\frac{1}{ms}
-\frac{x_i-\mu}{s^2}\cdot\frac{x_j-\mu}{m s}
=\frac{1}{s}\left(\delta_{ij}-\frac{1}{m}-\frac{\hat x_i\hat x_j}{m}\right).
$$

对 $j$ 求和（链式法则）：

$$
\frac{\partial L}{\partial x_j}
=\sum_{i=1}^{m} h_i\frac{\partial \hat x_i}{\partial x_j}
=\frac{1}{s}\left(
h_j-\frac{1}{m}\sum_{i=1}^{m}h_i
-\frac{\hat x_j}{m}\sum_{i=1}^{m}h_i\hat x_i
\right).
$$

这就是 BN 反向传播的标准形式；对 $\gamma,\beta$ 的梯度是 $\partial L/\partial\gamma=\sum_i g_i\hat x_i$、$\partial L/\partial\beta=\sum_i g_i$。注意结果中出现两个**批量级汇总量**：平均梯度 $\bar h=\frac1m\sum h_i$ 与 $\overline{h\hat x}=\frac1m\sum h_i\hat x_i$。因此 $\partial L/\partial x_j$ 不仅取决于 $x_j$ 自己的上游梯度，还取决于同批所有样本的梯度；BN 把原本独立的样本在反向时耦合起来，这正是它与 LN 的本质区别之一。若用有偏方差 $1/m$ 且批量为 1（$m=1$），则 $\hat x_1=0$，$\partial L/\partial x_1$ 中也只剩零项，信号被完全抹掉；稀疏小批量或单样本推理时 BN 训练模式必然失效。

### 2. 尺度不变性与“有效学习率”

考虑线性层 $z=Wx$ 紧接 BN（带有仿射参数也可以，因为归一化在仿射之前）。忽略 $\epsilon$，对任意 $c>0$，把 $W$ 替换为 $cW$ 会让 $z$ 的批量均值与标准差都乘以 $c$，二者之比不变，因此 $\hat z$ 不变，损失 $L(cW)=L(W)$。对 $c$ 在 $c=1$ 处求导得

$$
\frac{d}{dc}L(cW)\Big|_{c=1}
=\left\langle \nabla_W L(W),\,W\right\rangle=0.
$$

所以在 BN 前一层，梯度总与参数向量的径向方向正交（$\epsilon=0$ 时严格成立；$\epsilon>0$ 时近似成立）。这一性质有两面性：

- 一方面，它能抑制参数尺度的指数级增长：权重无法仅靠梯度沿自身方向无限放大，损失对权重尺度不敏感，优化器可以使用更大的学习率。
- 另一方面，它改变了“权重衰减”和“有效学习率”的含义：若同时加 L2 正则化，正则项沿径向推动权重收缩，而梯度不沿径向变化，二者的相互作用不再是普通 L2；缩放权重本身也不再改变网络输出（至少在 BN 前）。这也提醒我们，不能用“权重范数大小”直接解释 BN 网络的容量。相关优化器与权重衰减细节见 [Dropout、权重衰减与数据增强](unit:fnd.dl.architecture.regularization)。

对 LN，尺度不变性发生在每个样本的特征向量上：若把某个 token 的特征整体乘以 $a>0$ 再加 $b\mathbf 1$，即 $x'=ax+b\mathbf 1$，则 LN 输出（忽略 $\epsilon$）不变；因此 $\langle\nabla_x L,\mathbf 1\rangle=0$ 且沿 $x$ 方向的分量被投影掉。但 LN 的仿射参数 $\gamma,\beta$ 会重新引入尺度和偏移；它并不对跨样本的每个特征单独做标准化，因而不能替代 BN 在卷积特征上的跨样本统计效果。

### 3. Pre-LN 与 Post-LN 的梯度路径

忽略子层内部的细节，记 $J_{F,l}=\partial F_l/\partial x$，$J_{\mathrm{LN},l}=\partial \operatorname{LN}_l/\partial x$。对残差块求雅可比：

$$
\text{Pre-LN: }\quad
\frac{\partial x_{l+1}}{\partial x_l}=I+J_{F,l}J_{\mathrm{LN},l},
$$

$$
\text{Post-LN: }\quad
\frac{\partial x_{l+1}}{\partial x_l}=J_{\mathrm{LN},l}\bigl(I+J_{F,l}\bigr).
$$

在 Pre-LN 中，第 $l$ 层输出的梯度包含恒等项 $I$：即使 $J_{F,l}$ 很小或消失，信息仍可沿残差主干无衰减地回传。把多层乘积展开，

$$
\frac{\partial L}{\partial x_l}
=\prod_{k=l}^{L-1}\bigl(I+J_{F,k}J_{\mathrm{LN},k}\bigr)^{\top}
\frac{\partial L}{\partial x_L},
$$

其中至少有一条“全选 $I$”的路径，其系数为 1；这解释了 Pre-LN 在深层中的可训练性优势，以及为什么它通常不需要精细的学习率 warmup 就能稳定。代价是：如果每个子层输出 $F_l(\mathrm{LN}(x_l))$ 的方差约为 $O(1)$ 且近似不相关，那么残差流 $x_{l+1}=x_l+\cdots$ 的方差会随层数近似线性增长；训练中残差主干的尺度可能越来越大，因此大模型通常在最后加一次最终 LN/RMSNorm 来归一化输出表示。权重衰减与分支输出的尺度也会影响这一增长。

在 Post-LN 中，每条回传路径都必须穿过归一化层的雅可比 $J_{\mathrm{LN},l}$。LN 的雅可比会投影掉均值方向并缩放 $1/s$，其尺度取决于输入的方差，因而梯度在深层中更容易受层数、初始化与学习率共同影响。Xiong 等人的分析指出，Post-LN 在初始化时靠近输出层的梯度较大、训练对学习率敏感，需要 warmup；Pre-LN 的梯度行为更稳定（[Xiong et al., 2020](source:preln-2022)）。但“Pre-LN 一定更好”并不成立：Post-LN 每块后都重新归一化，表示尺度受控；在引入残差缩放（如 DeepNorm）与仔细的初始化后，Post-LN 也能训练上千层（[Wang et al., 2022](source:deepnet-2022)）。因此更准确的表述是：**Pre-LN 提供了更直接的恒等梯度通路，换取了训练稳定性；Post-LN 的归一化位置不同，稳定化代价转移到了初始化、warmup 与残差缩放上。**

### 4. 内部协变量偏移解释的再审视

原始 BN 论文把 ICS 描述为“层输入分布随参数更新而变化”，并认为标准化可以减少下一层的适应负担。Santurkar 等人指出，这一叙述存在两个问题：其一，ICS 的定义没有可操作、可独立测量的形式，且“减少分布变化”与“改善训练”之间缺少因果链；其二，他们通过控制实验发现，在 BN 之后注入随机噪声可以重新增大 ICS，但网络仍然训练良好、收敛更快；不使用 BN 的网络即使显式控制 ICS，也未必获得同样的优化收益。他们进一步给出损失景观视角：BN 使损失对参数扰动的梯度更可预测、Lipschitz 常数更小，从而允许更大的步长和更稳定的优化（[Santurkar et al., 2018](source:santurkar-2018-bn)）。

这不意味着 BN 没有作用，而是说它的作用机制不能简化为“把每层输入分布固定住”。更稳妥的表述是：BN 通过可学习的重参数化改变了优化问题的几何性质（条件数、梯度可预测性、尺度不变性），同时带来批量噪声与统计量估计；其收益是这些因素共同作用的结果，具体分解仍依赖网络、批量大小与训练阶段。这个认识对工程判断有三点直接后果：

1. 不要因为“分布没漂移”就认为不需要归一化，也不要因为“分布漂移了”就断定训练一定会坏；
2. 调整优化器、学习率、初始化或使用其他归一化（LN/GroupNorm/权重归一化）可能在很大程度上复现 BN 的部分收益，但训练与推理一致性、批量效应和硬件成本仍需单独评估；
3. 评估归一化层时，应同时报告训练曲线、验证指标、批量大小、精度与推理吞吐，而不是只比较“是否归一化”的单一设置。

## 算法、机制与复杂度

### 训练/推理流程

下面的伪代码给出 BN 的完整训练与推理差异；LN 与 RMSNorm 直接将统计量改为每个样本的特征维，且不更新移动平均。

```text
输入: 小批量激活 X，仿射参数 gamma/beta，移动统计 mean_run/var_run
超参数: eps, momentum alpha, training flag

函数 bn_forward(X, training):
  if training:
    mu  <- mean(X, axes=[batch, spatial])       # 每通道一个标量
    var <- var(X, axes=[batch, spatial])        # 有偏方差 1/m
    # 更新移动统计（按实现可使用无偏方差）
    mean_run <- (1 - alpha) * mean_run + alpha * mu
    var_run  <- (1 - alpha) * var_run  + alpha * unbiased(var)
    x_hat <- (X - mu) / sqrt(var + eps)
  else:
    x_hat <- (X - mean_run) / sqrt(var_run + eps)
  return gamma * x_hat + beta

函数 ln_forward(X):   # 每个样本/token 独立
  mu  <- mean(X, axes=[feature])
  var <- var(X, axes=[feature])
  return gamma * (X - mu) / sqrt(var + eps) + beta

函数 rmsnorm_forward(X): # 每个样本/token 独立，无均值
  rms <- sqrt(mean(X^2, axes=[feature]) + eps)
  return gamma * X / rms
```

**复杂度与数值注意。** BN 每个元素需要常数次算术，额外统计量计算为 $O(BCHW)$，存储每个通道的移动均值/方差为 $O(C)$；LN/RMSNorm 为 $O(BLD)$（$L$ 为序列长度，$D$ 为特征维），不随序列长度增加额外状态；GroupNorm 为 $O(BCHW)$。BN 在卷积中按 $B\cdot H\cdot W$ 统计，若批量小但空间大，仍有一定样本量；在 Transformer 中若按 token 统计，每设备批量小且 padding 多，BN 的统计量会很嘈杂，而 LN/RMSNorm 不受影响。混合精度下，方差归约与除法容易在 FP16 中溢出/下溢，通常用 FP32 累加统计量并保持 $\epsilon$ 足够大；分布式训练中的 SyncBN 需要跨设备同步统计量，代价是通信。

**参数与推理行为。** BN 有 $2C$ 个仿射参数（若 affine=True），LN/RMSNorm 有 $2D$ 或 $D$ 个（RMSNorm 常仅 $\gamma$），无参数统计量；推理时 BN 可折叠进前一层卷积的权重与偏置（如果前一层的输出偏移能吸收进统计量），从而消除 BN 的运行时开销，但折叠后的网络若再微调或改变批量统计会重新引入差异。这个“训练图与推理图不同”是 BN 部署时最常见的 bug 来源。

### 归一化轴与参数共享的快速对照

对卷积特征图 $B\times C\times H\times W$，令统计集合沿不同轴：

- 空间per-channel：$\mathcal S$ 覆盖 $B,H,W$ 即 BN（$G$ 概念不适用）；每个通道的 $\gamma,\beta$ 相同。
- 样本 per-channel：$\mathcal S$ 覆盖 $H,W$ 即 InstanceNorm；每个通道一套统计。
- 样本 per-group：$\mathcal S$ 覆盖组内 $C/G,H,W$ 即 GroupNorm；组内共享统计、每个通道独立仿射。
- 样本 all-channel：$\mathcal S$ 覆盖 $C,H,W$ 即卷积型 LN（GroupNorm 的 $G=1$）。
- 序列 per-token：对 $B\times L\times D$ 的 $(\ell)$ 位置，$\mathcal S$ 覆盖 $D$ 即 Transformer 的 LN/RMSNorm。

这也解释了为什么“LN 对序列长度无关”：它的统计集合不含批量维与时间维，序列变长、padding 多少都不会改变某个有效 token 的统计量（前提是 padding 不参与计算）。BN 若强行用于序列，则统计集合同时含批量与时间/padding，长度变化和 padding mask 会改变统计量，导致训练/推理分布差异。

## 手算示例：3×3 激活矩阵上的 BN、LN 与 RMSNorm

取批量 $B=3$、特征维 $D=3$ 的激活矩阵

$$
X=\begin{pmatrix}
1&2&3\\
3&4&8\\
5&9&7
\end{pmatrix},
$$

先忽略 $\epsilon$（或在最后说明 $\epsilon$ 的影响），取 $\gamma=1,\beta=0$。

**BatchNorm（逐列）。**

- 第 1 列 $[1,3,5]$：均值 $\mu_1=3$，方差 $\sigma_1^2=\frac{(1-3)^2+(3-3)^2+(5-3)^2}{3}=\frac{8}{3}$，标准差 $\sqrt{8/3}\approx1.6330$。归一化结果为
  $$
  \left[\frac{-2}{1.6330},\,0,\,\frac{2}{1.6330}\right]\approx[-1.2247,\,0,\,1.2247].
  $$
- 第 2 列 $[2,4,9]$：均值 $5$，偏差 $[-3,-1,4]$，方差 $\frac{9+1+16}{3}=\frac{26}{3}\approx8.6667$，标准差 $2.9439$，归一化为
  $$
  [-1.0190,\,-0.3397,\,1.3587].
  $$
- 第 3 列 $[3,8,7]$：均值 $6$，偏差 $[-3,2,1]$，方差 $\frac{9+4+1}{3}=\frac{14}{3}\approx4.6667$，标准差 $2.1602$，归一化为
  $$
  [-1.3887,\,0.9258,\,0.4629].
  $$

因此 BN 输出为

$$
Y_{\text{BN}}\approx
\begin{pmatrix}
-1.2247&-1.0190&-1.3887\\
0&-0.3397&0.9258\\
1.2247&1.3587&0.4629
\end{pmatrix}.
$$

**LayerNorm（逐行，对每个样本的 3 个特征）。**

- 行 1 $[1,2,3]$：均值 $2$，方差 $\frac{(1)^2+0^2+(1)^2}{3}=\frac23$，标准差 $0.8165$，输出 $[-1.2247,0,1.2247]$。
- 行 2 $[3,4,8]$：均值 $5$，偏差 $[-2,-1,3]$，方差 $\frac{4+1+9}{3}=\frac{14}{3}$，标准差 $2.1602$，输出 $[-0.9258,-0.4629,1.3887]$。
- 行 3 $[5,9,7]$：均值 $7$，偏差 $[-2,2,0]$，方差 $\frac{4+4+0}{3}=\frac83$，标准差 $1.6330$，输出 $[-1.2247,1.2247,0]$。

即

$$
Y_{\text{LN}}\approx
\begin{pmatrix}
-1.2247&0&1.2247\\
-0.9258&-0.4629&1.3887\\
-1.2247&1.2247&0
\end{pmatrix}.
$$

注意 BN 与 LN 的输出不同：BN 让每一列的均值接近 0、方差接近 1；LN 让每一行的均值接近 0、方差接近 1。行 1 的 LN 输出恰好与第 1 列的 BN 输出相同，只是本例数字的巧合，不能推广。

**RMSNorm（逐行，不减均值）。** 对行 1 $[1,2,3]$：

$$
\operatorname{RMS}=\sqrt{\frac{1^2+2^2+3^2}{3}}=\sqrt{\frac{14}{3}}\approx2.1602,
\qquad
Y_{\text{RMS},1}\approx[0.4629,\,0.9258,\,1.3887].
$$

对行 2 $[3,4,8]$：平方和 $9+16+64=89$，均方 $89/3\approx29.6667$，RMS $\approx5.4467$，输出 $[0.5508,0.7344,1.4687]$。对行 3 $[5,9,7]$：平方和 $25+81+49=155$，均方 $51.6667$，RMS $\approx7.1870$，输出 $[0.6957,1.2522,0.9739]$。可以看到 RMSNorm 不改变符号、不强制零均值，且同一行内数值越大输出越大；它保留了均值/偏移的信息，这在某些特征中可能是信号，也可能带来不稳定。

**移动平均与推理一致性。** 假设训练前的运行统计为 $\mu_{\text{run}}=[2.5,4.5,5.5]$、$\sigma^2_{\text{run}}=[2,6,4]$，动量 $\alpha=0.1$，当前批次均值 $\mu=[3,5,6]$、有偏方差 $[8/3,26/3,14/3]$。更新后

$$
\mu_{\text{run}}\leftarrow0.9[2.5,4.5,5.5]+0.1[3,5,6]=[2.55,4.55,5.55],
$$

$$
\sigma^2_{\text{run}}\leftarrow0.9[2,6,4]+0.1[8/3,26/3,14/3]\approx[2.0667,6.2667,4.0667].
$$

推理时对样本 $[3,4,8]$ 使用运行统计，第一维输出 $(3-2.55)/\sqrt{2.0667}\approx0.3130$，而训练时用批量统计得到的是 $-0.9258$。差异来自统计量不同，而不是公式错误；如果忘记切换到 `eval()`、或运行统计因动量/未更新而偏离训练分布，预测就会出现系统性偏差。批量越小、训练后期批次之间波动越大，这种不一致越明显。

## 变体、比较与权衡

| 方法 | 统计集合（轴） | 训练/推理差异 | 批量依赖 | 典型场景 | 优点 | 主要失效模式 |
| --- | --- | --- | --- | --- | --- | --- |
| BatchNorm | 跨批量（卷积再加空间）逐通道 | 有：训练批量统计，推理移动平均 | 强依赖 | 大/中批量 CNN、图像分类 | 加速收敛、允许大学习率、可折叠进卷积 | 小批量统计噪声大、batch=1 失效、变长序列/padding 破坏统计、训练推理不一致 |
| LayerNorm | 单样本/单 token 的特征维 | 无 | 无 | RNN、Transformer、序列模型 | 与批量/长度无关、训练推理一致 | 逐样本统计可能抹去样本间幅度差异；卷积高层不一定最优；计算比 RMSNorm 多 |
| RMSNorm | 同 LN，但不减均值 | 无 | 无 | LLaMA 等 LLM、部分视觉主干 | 更省计算、实现简单、常与 Pre-LN 搭配 | 不做中心化；对均值偏移敏感；无偏置参数；不是 LN 的等价替代 |
| InstanceNorm | 单样本每通道空间维 | 无 | 无 | 风格迁移、图像生成 | 去除每通道对比度/亮度统计 | 丢弃风格信息；小空间分辨率统计不稳 |
| GroupNorm | 单样本通道分组 × 空间 | 无 | 无 | 小批量检测、分割、视频 | 批量无关、G 可控、batch=1 可用 | 分组假设（通道语义相近）不一定成立；G 增加会退化为 InstanceNorm 统计更噪 |
| Pre-LN 块 | 归一化在子层输入 | — | — | 深层 Transformer/LLM | 恒等梯度路径、稳定、易用大学习率 | 残差流方差随深度增长，常需最终归一化；细节见 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement) |
| Post-LN 块 | 归一化在残差相加之后 | — | — | 原始 Transformer、部分视觉任务 | 每块输出被归一化、表示尺度受控 | 对初始化/学习率敏感、需 warmup；深层需残差缩放（[DeepNet](source:deepnet-2022)） |

在“选 BN 还是 LN/RMSNorm”的问题上，答案取决于三个维度：**统计轴是否与采样方式匹配**（批量是否代表总体、样本是否独立同分布）、**序列长度/分辨率是否可变**（变长时 BN 统计量会被 padding 污染）、**训练与推理是否需要严格一致**（在线服务/流式推理偏好无批量依赖的 LN/GroupNorm/RMSNorm）。GroupNorm 在检测/分割的小批量场景常优于 BN，原因是它不需要跨样本统计；RMSNorm 在 LLM 中常替代 LN 是因为去均值带来的收益有限而实现更省，但这一结论依赖具体训练配方，不应外推为“所有网络都不需要中心化”。

## 成立条件、反例、误区与局限

1. **“BatchNorm 的作用就是消除内部协变量偏移。”** 这是原始论文的解释，但后续控制实验并不支持“减少 ICS 是收益的唯一或主要机制”：在 BN 后注入噪声仍可训练良好，而 BN 更直接的效果是重参数化与优化景观平滑（[Santurkar et al., 2018](source:santurkar-2018-bn)）。准确表述应为“BN 通过批量统计归一化改变优化几何，同时带来批次噪声”；ICS 的大小不是 BN 收益的可靠代理指标。用“分布漂移”来判断是否必须有 BN 是不可靠的。

2. **“BatchNorm 总是可用、总是更好。”** 反例一：批量只有 1 个样本且没有空间维时，均值等于输入、方差为 0，归一化输出恒为 0（或接近 0），信息被抹掉。反例二：序列任务的 padding 会改变每个通道的均值和方差，使同一 token 在不同批次组成下得到不同表示。反例三：训练与推理使用不同统计量；如果批量分布偏移（如医学图像跨设备、推荐系统跨时段）或运行统计未正确更新，推理精度会显著下降。此时 LN/GroupNorm/RMSNorm 更合适。

3. **“LayerNorm 就是逐样本的 BatchNorm。”** 两者统计轴不同：BN 对每个通道跨样本（及空间）求均值方差，因此对每个通道的平移/缩放不变，但依赖同批其他样本；LN 对单个样本的特征向量求均值方差，对整条样本的联合平移/缩放不变，不依赖批量。若把 LN 用在卷积特征图上，统计轴覆盖 $(C,H,W)$，这与 BN 的 $(B,H,W)$ 完全不同；Transformer 每个 token 共享 LN 参数但在 token 间独立统计，这也不是“逐样本 BN”。

4. **“RMSNorm 只是去掉 $\epsilon$ 的 LayerNorm。”** RMSNorm 去掉了**均值中心化**（以及常见偏置），只保留平方均值归一化，通常不包含 $\beta$；它节省均值归约和减法，但对输入的全局偏移敏感，不能恢复 LN 的零均值性质。若特征均值本身携带信息（例如全正激活的通道或带直流偏置的信号），无条件去均值可能损失信息；反之若均值偏移主要是 nuisance，去均值更有利。二者是否可互换取决于任务与配方的消融，而不是数学等价。

5. **“有了归一化就不需要初始化、warmup 或合适的优化器。”** 归一化只改善局部条件与尺度，不改变模型表达能力，也不保证梯度不爆炸；Post-LN Transformer 仍需要 warmup；BN 的尺度不变性还使权重衰减与学习率的交互变得不同于无 BN 网络；归一化后的仿射参数可以重新放大激活，深层残差流仍可能增长。实际训练应同时检查初始化方差、梯度范数、损失尖峰与验证表现（参考 [学习率、预热与调度](unit:fnd.dl.training.lr-warmup) 与 [混合精度、梯度裁剪与数值稳定性](unit:fnd.dl.training.numeric-stability)）。

6. **“Pre-LN 一定比 Post-LN 好。”** Pre-LN 的优势在于恒等路径带来的优化稳定性，尤其在深层、大学习率、无 warmup 时；但它的残差流方差随深度增长，可能影响表示尺度与后续层，通常需要最终归一化，且某些任务上 Post-LN 配合恰当初始化/残差缩放（DeepNorm）可取得更好结果。Post-LN 的“不稳定”也依赖初始化方案和归一化位置，不能一概而论。比较时必须固定初始化、优化器、学习率调度与深度。

7. **“移动平均方差和批量方差用哪个都行。”** 小批量时有偏（$1/m$）与无偏（$1/(m-1)$）差异很大；若训练用有偏方差归一化、移动更新用无偏方差，推理统计量会偏小/偏大；动量过小使运行统计滞后，过大则对早期噪声敏感。复现实验应检查实现细节、`eps` 与 `momentum`，并在 `eval()` 模式下验证。推理时 BN 的运行统计还可以通过重新校准（recalibration）适配新数据分布，但这不是免费午餐，需验证集支持。

8. **“归一化对任何分布的输入都稳定。”** 若输入包含极端异常值或整个批次方差接近 0，归一化会放大噪声（除以接近 $\epsilon$ 的小标准差）；在混合精度下方差累加的舍入误差也可能导致溢出。数值稳定需要 $\epsilon$、FP32 统计量、梯度裁剪与合理 batch size 共同保证。

## 前沿与开放问题（2024 以后）

归一化层本身的形式在过去几年相对稳定（LN/RMSNorm 成为大模型主流），研究焦点转向“归一化与残差、低精度、序列长度和大规模配方如何相互作用”。以下是来源库中可核验的 2024–2025 代表工作与边界：

- **RMSNorm/Pre-LN 成为大规模解码器默认配方。** 2024 年技术报告 [Llama 3](source:llama3-2024) 延续并放大了 LLaMA 系列配方（RMSNorm、SwiGLU、RoPE、无偏置解码器等；[LLaMA, 2023](source:llama-2023) 已系统采用），并将预训练数据扩展到 15T token 量级；2024 年 [DeepSeek-V3](source:deepseek-v3-2024) 等报告同样采用 RMSNorm 与 MLA 等结构。需要强调这些是技术报告/预印本中的工程配方，不是“RMSNorm 在理论上严格优于 LN”的证明；不同归一化在相同规模、相同数据与相同精度下的受控比较仍不足，且归一化与 QK-Norm、残差缩放、权重衰减的交互尚未完全理清。
- **超深 Transformer 与残差缩放。** [DeepNet](source:deepnet-2022)（2022 预印本）通过 DeepNorm（对残差分支做与深度相关的缩放，同时调整初始化）训练 1,000 层 Post-LN Transformer，表明“Post-LN 不稳定”并非不可修复；但该工作早于 2024，属于 Frontier 的前史。2024 年后更多工作把归一化稳定性与低精度训练、长上下文吞吐结合起来（例如 [Mamba-2](source:mamba2-2024) 等现代序列架构也使用归一化层稳定深度堆叠），但“何种归一化位置/类型在超深层、混合架构与低精度下最稳健”仍缺少统一理论。开放问题包括：LN 与 RMSNorm 的收益如何随宽度/深度/精度缩放？批量统计与单 token 统计在长上下文中的误差如何传播？QK-Norm 这类针对性归一化是否应替代块级归一化？这些问题需要跨架构、同预算的受控实验（详见 [Transformer 块与归一化](topic:core.arch.block) 与 [高效序列建模与长上下文架构](topic:core.arch.efficient)）。

**争议与未解决问题。** ICS 与优化景观之争目前更接近“景观/重参数化是主要机制，但具体哪些几何量起决定作用仍有分歧”；BN 在卷积网络中的成功与 LN/RMSNorm 在 Transformer 中的成功有不同统计轴与数据分布背景，不能简单归结为同一原因。工程上仍缺乏“给定模型/数据/硬件，如何自动选择归一化层与放置”的可靠准则，尤其在小批量、流式推理、低精度与变长序列场景。

## 自测与面试追问

以下为自测题，附答案要点，不是企业真题。

1. **概念题：** BatchNorm 与 LayerNorm 分别在哪些轴上求均值方差？各对什么变换具有（近似）不变性？为什么 Transformer 更常用 LN/RMSNorm 而不是 BN？  
   *要点：* BN 对每个通道跨批量（及空间）统计，对每个通道的平移/缩放不变，依赖批量；LN 对每个样本/ token 的特征维统计，对整条样本的联合平移/缩放不变，不依赖批量与长度；Transformer 的批量小、序列变长且含 padding，BN 统计量会被 padding 与不同长度污染且训练推理不一致，LN/RMSNorm 逐 token 计算更匹配。
2. **计算题：** 对向量 $x=[2,4,6,8]$ 分别计算 $\epsilon=0$、$\gamma=1,\beta=0$ 时的 LayerNorm 与 RMSNorm 输出；若把 $x$ 整体乘 10，输出如何变化？加 10 呢？  
   *要点：* LN：均值 5，方差 5，标准差 $\sqrt5\approx2.236$，输出 $[-1.3416,-0.4472,0.4472,1.3416]$；RMSNorm：$\operatorname{RMS}=\sqrt{(4+16+36+64)/4}=\sqrt{30}\approx5.477$，输出 $[0.3651,0.7303,1.0954,1.4606]$。乘 10 两者都不变（正缩放不变）；加 10 时 LN 不变（平移不变），RMSNorm 改变（不减均值）。
3. **推导题：** 写出 BN 对输入 $x_j$ 的梯度表达式，指出它为什么不是逐样本独立的；若批量大小 $m=1$ 会发生什么？  
   *要点：* 公式见“推导 1”：$\partial L/\partial x_j=\frac1s(h_j-\bar h-\hat x_j\overline{h\hat x})$，其中 $\bar h$、$\overline{h\hat x}$ 汇总了同批所有样本的梯度，因此跨样本耦合；$m=1$ 时 $\hat x=0$ 且方差 0，梯度中信号项消失（只剩零），BN 训练模式不可用。
4. **分析题：** 解释 Pre-LN 与 Post-LN 的梯度路径差异。为什么 Pre-LN 更稳定？它又带来什么新问题？  
   *要点：* Pre-LN 的雅可比为 $I+J_FJ_{\mathrm{LN}}$，含恒等项，梯度可沿残差主干直接回传，深层不易消失；Post-LN 为 $J_{\mathrm{LN}}(I+J_F)$，每条路径穿过 LN 雅可比，初始化时对深度/学习率敏感、常需 warmup。Pre-LN 的代价是残差流方差随深度增长、表示尺度可能漂移，常需最终归一化与调参；Post-LN 可通过初始化/DeepNorm 等稳定化。
5. **批判题：** 如果一位同事说“我们网络训练不稳定，是因为内部协变量偏移，所以加 BN 就解决问题”，你会如何检验并修正这个判断？请给出至少两个控制实验或诊断量。  
   *要点：* 先明确“不稳定”的表现（梯度范数、损失尖峰、激活方差、有效学习率）；做对照：BN vs LN/GroupNorm/RMSNorm、BN 后注入噪声、固定学习率/初始化、记录梯度 Lipschitz/可预测性（梯度与真实步长导致的损失变化关系）与 ICS 代理量；区分“批量统计噪声/训练推理不一致”与“优化景观平滑”两个机制；若小批量/变长序列则优先换用 LN/GroupNorm，并检查 `eval()`、移动平均与 $\epsilon$。

## 参考资料与覆盖检查

- Sergey Ioffe, Christian Szegedy. *Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift*. ICML 2015. 原始 BN 论文与训练/推理流程（[ioffe-2015](source:ioffe-2015)）。
- Jimmy Lei Ba, Jamie Ryan Kiros, Geoffrey E. Hinton. *Layer Normalization*. arXiv 预印本, 2016. LN 定义、RNN 应用与不变性讨论（[ba-2016](source:ba-2016)）。
- Shibani Santurkar, Dimitris Tsipras, Andrew Ilyas et al. *How Does Batch Normalization Help Optimization?* NeurIPS 2018. 对 ICS 解释的质疑与优化景观平滑证据（[santurkar-2018-bn](source:santurkar-2018-bn)）。
- Biao Zhang, Rico Sennrich. *Root Mean Square Layer Normalization*. NeurIPS 2019. RMSNorm 的定义、计算节省与实验（[rmsnorm-2019](source:rmsnorm-2019)）。
- Ruibin Xiong et al. *On Layer Normalization in the Transformer Architecture*. ICML 2020. Pre-LN/Post-LN 的初始化梯度分析与 warmup 讨论（[preln-2022](source:preln-2022)）。另见 [DeepNet](source:deepnet-2022) 对超深 Post-LN 的 DeepNorm 稳定化。

**覆盖检查。** 本单元对应知识数据五项要点：① BatchNorm 的批均值/方差与可学习缩放——见“定义”与“推导 1、2”；② 训练与推理阶段统计量不一致及移动平均——见“算法”与手算示例的运行统计更新；③ LayerNorm 对通道维归一化、GroupNorm/RMSNorm 与序列长度无关——见“定义”、图 1、手算示例与比较表；④ Pre-LN/Post-LN 的稳定性取舍与核心边界——见“推导 3”、比较表与误区 6；⑤ 归一化收益来源的再审视（ICS 局限与优化景观）——见“推导 4”与误区 1。边界说明：本单元讲一般归一化层的机制、梯度、统计轴与训练推理差异；Transformer 块中归一化的具体放置与 QK-Norm、RMSNorm 工程实现见 [Transformer 块与归一化](topic:core.arch.block) 的 [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement) 与 [LayerNorm、RMSNorm 与 QK-Norm](unit:core.arch.block.norm-type)；残差连接与初始化见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)；正则化与权重衰减见 [Dropout、权重衰减与数据增强](unit:fnd.dl.architecture.regularization)。
