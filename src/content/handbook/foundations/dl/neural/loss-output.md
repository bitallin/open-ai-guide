---
uid: fnd.dl.neural.loss-output
kind: unit
title: 输出层、损失函数与概率校准
description: 比较回归与分类输出层，推导 softmax/log-sum-exp、交叉熵与最大似然、MSE/Huber 的噪声假设、类别不平衡与标签平滑/focal loss，并系统说明 logits 校准与温度缩放。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要输出层、损失函数与概率校准

网络隐藏层输出的是一组表示 $h$，但训练循环需要一个**标量目标**告诉优化器什么是“好”的预测。输出层决定如何把 $h$ 变成数值预测或类别分布，损失函数决定这个预测与标签之间的惩罚形式；两者共同定义了模型真正优化的统计量。选择不当会出现典型故障：多分类用 MSE 配 sigmoid 饱和输出，梯度在自信地犯错时消失；回归用 MSE 而数据含有重尾离群点，少数样本主导梯度；类别极度不平衡时始终预测多数类就有 90% 准确率，交叉熵却仍可能把概率推向错误先验；交叉熵较低（甚至训练准确率很高）的现代深度网络可能给出严重过度自信的概率，使预测的 0.95 在现实中只有 0.7 的正确率。

输出层、损失与校准因此必须一起讨论：输出层的激活形式决定数值范围和概率语义；损失函数决定梯度形态与隐含的噪声/似然假设；校准度衡量“预测概率是否与经验正确率一致”，决定概率能否用于风险决策、拒答或不确定性估计。本单元把 [从感知机到多层感知机](unit:fnd.dl.neural.mlp) 中的输出/损失总览展开为完整推导，梯度计算的一般机制见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，优化器与训练调度不在本单元范围。

学完本单元，你应能：

- 为回归、二分类、多分类和多标签任务选择输出激活与损失，并说明其概率/噪声假设；
- 推导 softmax 的平移不变性、log-sum-exp 的数值稳定形式、交叉熵与最大似然的关系，以及 softmax/BCE 对 logits 的梯度 $p-y$；
- 推导 MSE 与高斯似然、MAE 与拉普拉斯似然、Huber 的稳健性差异，并说明“MSE + sigmoid”在饱和时的梯度问题；
- 解释并计算类别加权、logit adjustment、标签平滑与 focal loss 的作用、参数与副作用；
- 定义并计算 ECE、Brier 分数与 NLL，说明温度缩放能修复什么、不能修复什么，以及评估校准所需的独立数据条件。

先修：[从感知机到多层感知机](unit:fnd.dl.neural.mlp) 的前向与输出层总览、[反向传播与计算图](unit:fnd.dl.neural.backprop) 的链式法则与梯度推导；概率工具建议回顾 [概率分布](unit:fnd.math.probability.distributions) 中的伯努利/分类分布与高斯分布，以及 [散度与信息论](unit:fnd.math.information.divergences) 中的交叉熵与 KL 分解。激活函数的逐点性质见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)。

## 先修与直觉：把预测写成分布

把输出层想成“把表示 $h$ 翻译成某个分布的参数”。回归预测条件均值 $\mu$（高斯负对数似然给出 MSE；若允许学方差则还能表达异方差不确定性）；二分类预测伯努利参数 $p$（负对数似然就是二元交叉熵）；多分类预测分类分布 $p\in\Delta^{K-1}$（负对数似然就是交叉熵）；多标签则对每个标签独立预测伯努利参数。**损失函数不是随意的评分规则，而是所选概率模型（或稳健误差模型）的负对数似然或其代理**；理解这一点，才能解释为什么某些损失在饱和区没有梯度、为什么它们对离群点敏感或稳健。

校准的直觉是“说 0.8 就应该大约 80% 正确”。可靠性图把预测按置信度分箱，横轴是平均置信度、纵轴是箱内实际准确率；完美校准应当落在对角线上，而现代深度网络常在对角线下方（高置信度但准确率偏低，即过度自信）。

<figure class="theory-figure">
<svg viewBox="0 0 680 250" role="img" aria-labelledby="cal-title cal-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cal-title">可靠性图与温度缩放示意</title>
<desc id="cal-desc">横轴是预测置信度，纵轴是实际准确率。对角虚线表示完美校准。深蓝色曲线位于对角线下方，表示模型在 0.9 置信度时实际准确率只有约 0.7，属于过度自信；橙色虚线经温度缩放后更接近对角线，但并未改变分类决策。</desc>
<defs><marker id="cal-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g stroke="#a8b6c4" stroke-width="1.2" fill="none">
<line x1="70" y1="205" x2="300" y2="205"/><line x1="70" y1="205" x2="70" y2="40"/>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" stroke-dasharray="5 4">
<line x1="70" y1="205" x2="270" y2="45"/>
</g>
<g stroke="#2b6cb0" stroke-width="2.2" fill="none">
<polyline points="70,205 120,172 170,142 220,120 270,108"/>
</g>
<g stroke="#b7791f" stroke-width="2.2" fill="none" stroke-dasharray="6 4">
<polyline points="70,205 120,174 170,140 220,104 270,70"/>
</g>
<g fill="#2b6cb0"><circle cx="220" cy="120" r="4"/></g>
<g font-family="sans-serif" font-size="11" fill="#152234">
<text x="270" y="226">预测置信度 p̂</text><text x="18" y="48">准确率</text>
<text x="176" y="40">完美校准</text>
<text x="214" y="142" fill="#2b6cb0">过度自信</text>
<text x="214" y="90" fill="#b7791f">温度缩放后</text>
<text x="310" y="86" font-size="12">诊断：先分箱统计</text>
<text x="310" y="106" font-size="12">(acc, conf)，再比较</text>
<text x="310" y="126" font-size="12">ECE/Brier/NLL；</text>
<text x="310" y="146" font-size="12">T&gt;1 把 softmax 软化，</text>
<text x="310" y="166" font-size="12">但不改变 argmax</text>
</g>
<g font-family="sans-serif" font-size="10" fill="#586779">
<text x="65" y="220">0</text><text x="258" y="220">1</text><text x="52" y="46">1</text><text x="52" y="208">0</text>
</g>
</svg>
<figcaption>

图 1：可靠性图的读法。对角虚线是完美校准；深蓝实线整体在对角线下方，表示模型置信度高于实际准确率（过度自信）。温度缩放用 $T>1$ 把 logits 除以较大温度，使概率更柔和，可改善过度自信但保持 argmax 与分类准确率不变；它不能修复模型学错的东西或分布偏移。

</figcaption>
</figure>

直觉的边界：校准是**条件于预测置信度与数据分布**的统计性质；训练集、验证集、测试集及部署分布可能不同，一个模型在 A 数据上校准良好不代表在 B 分布上好。softmax 归一化和“概率”只是形式上的概率，不保证频数一致；同时，准确率与校准是两个维度：一个模型可以准确但过度自信，也可以校准但判别力弱。

## 定义、符号与假设：输出层、损失与校准

**定义 1（回归输出与损失）。** 回归输出层通常取恒等映射 $\hat y=W_Lh+b_L\in\mathbb{R}^K$。给定目标 $y\in\mathbb{R}^K$、残差 $r=\hat y-y$：

$$
L_{\text{MSE}}=\frac{1}{B}\sum_{i=1}^{B}\|\hat y_i-y_i\|_2^2,\qquad
L_{\text{MAE}}=\frac{1}{B}\sum_{i=1}^{B}\|\hat y_i-y_i\|_1,
$$

$$
L_{\delta}^{\text{Huber}}(r)=
\begin{cases}
\frac12\|r\|_2^2, & \|r\|_2\le\delta,\\
\delta\bigl(\|r\|_2-\frac12\delta\bigr), & \|r\|_2>\delta.
\end{cases}
$$

Huber 在 $\|r\|=\delta$ 处函数值与一阶导数连续（$C^1$），小残差像 MSE、大残差像 MAE，因此对离群点比 MSE 稳健。若假设异方差高斯 $y=\hat y+\epsilon,\ \epsilon\sim\mathcal N(0,\operatorname{diag}(\sigma_1^2,\dots,\sigma_K^2))$，可让网络同时输出均值 $\mu_i$ 与对数方差 $s_i=\log\sigma_i^2$，对应高斯负对数似然
$$
L_{\text{Gauss}}=\frac{1}{B}\sum_{i=1}^{B}\sum_{k=1}^{K}\left[\frac{(y_{ik}-\mu_{ik})^2}{2\sigma_{ik}^2}+\frac12\log\sigma_{ik}^2\right]+C.
$$

**定义 2（分类输出与损失）。** 设 $K$ 类，输出 logits $z\in\mathbb{R}^K$。

- **二分类**：$p=\sigma(z_1)$，标签 $y\in\{0,1\}$，
  $$
  L_{\text{BCE}}=-y\log p-(1-y)\log(1-p)=\log(1+e^{z_1})-y z_1.
  $$
  最后一步恒等式在 $z_1$ 任意实数下成立（数值稳定实现用 softplus）。
- **多分类**：softmax $p_k=e^{z_k}/\sum_j e^{z_j}$，标签 $y\in\Delta^{K-1}$（one-hot 特例），
  $$
  L_{\text{CE}}=-\sum_{k=1}^{K}y_k\log p_k=\operatorname{LSE}(z)-\sum_{k=1}^{K}y_kz_k,
  \quad \operatorname{LSE}(z)=\log\sum_{k=1}^{K}e^{z_k}.
  $$
  两种写法相等因为 $\log p_k=z_k-\operatorname{LSE}(z)$。
- **多标签**：对 $K$ 个独立二分类头使用 sigmoid 与各标签 BCE 之和/平均；若标签相关，独立伯努利假设只是近似，可用结构化输出或能量模型等。

**定义 3（标签平滑与 focal loss）。** 对多分类标签 $y$ 与 $K$ 类、平滑系数 $\varepsilon\in[0,1)$，标签平滑目标为

$$
y_k^{\text{LS}}=(1-\varepsilon)y_k+\frac{\varepsilon}{K},
\qquad
L_{\text{LS}}=-\sum_{k=1}^{K}y_k^{\text{LS}}\log p_k.
$$

对二分类（或按正确类概率定义），令 $p_t=p$（$y=1$）或 $p_t=1-p$（$y=0$），focal loss 为

$$
L_{\text{focal}}=-(1-p_t)^{\gamma}\log p_t\quad(\gamma\ge0),
$$

常见实现再加入类别权重 $\alpha_t$（$L=-\alpha_t(1-p_t)^\gamma\log p_t$）；$\gamma=0$ 且 $\alpha_t=1$ 时退化为 BCE。多分类 one-hot 情形常用 $-\sum_k y_k(1-p_k)^\gamma\log p_k$ 或只对正确类写为 $-(1-p_{y})^\gamma\log p_{y}$。

**定义 4（校准与评估指标）。** 对二分类预测 $\hat p\in[0,1]$ 与标签 $Y\in\{0,1\}$，完美校准指对每个 $p\in[0,1]$，

$$
\mathbb P(Y=1\mid \hat p=p)=p.
$$

把预测按置信度分成 $M$ 个互斥区间 $B_1,\dots,B_M$，记 $|B_m|$ 为箱内样本数、$\operatorname{acc}(B_m)$ 为箱内准确率、$\operatorname{conf}(B_m)$ 为箱内平均置信度。则期望校准误差与最大校准误差为

$$
\operatorname{ECE}=\sum_{m=1}^{M}\frac{|B_m|}{N}\bigl|\operatorname{acc}(B_m)-\operatorname{conf}(B_m)\bigr|,
\qquad
\operatorname{MCE}=\max_m\bigl|\operatorname{acc}(B_m)-\operatorname{conf}(B_m)\bigr|.
$$

Brier 分数与负对数似然为

$$
\operatorname{Brier}=\frac1N\sum_{i=1}^{N}(\hat p_i-y_i)^2,\qquad
\operatorname{NLL}=-\frac1N\sum_{i=1}^{N}\bigl[y_i\log\hat p_i+(1-y_i)\log(1-\hat p_i)\bigr].
$$

NLL 与 Brier 是 proper scoring rules（在真实概率处取得最优期望），ECE 依赖分箱、样本量且不是 proper scoring rule；多分类 ECE 常按最大类置信度定义（top-label ECE），也有类别级/分组校准的变体。

**定义 5（温度缩放）。** 给定训练好的模型 logits $z$，引入标量温度 $T>0$：

$$
p_k(T)=\frac{e^{z_k/T}}{\sum_{j=1}^{K}e^{z_j/T}}=\operatorname{softmax}\!\left(\frac{z}{T}\right)_k.
$$

$T>1$ 使分布更平缓（最大概率下降、熵增大），$0<T<1$ 使分布更尖锐；对任意 $T>0$，$\arg\max_k p_k(T)=\arg\max_k z_k$，因此分类决策不变。$T$ 通常在独立校准集上通过最小化 NLL 拟合；对 $\beta=1/T>0$ 最小化
$$
L(\beta)=\operatorname{LSE}(\beta z)-y^\top(\beta z)
$$
的目标在 $\beta$ 上是凸函数（log-sum-exp 的凸性减去线性项），可用一维优化或数值优化求解，但最终仍须在未见测试集上评估。

**假设与注意。** 以上所有损失默认样本独立、标签编码正确、logits 有限（无 NaN/Inf），优化按批量平均（梯度带 $1/B$；加权损失需重新归一化或明确尺度）。校准评估假设校准集与测试集来自同一分布且独立于训练；若发生分布偏移、标签噪声或样本选择偏差，校准结论不能直接外推。类别权重、焦点参数与温度都需要在验证/校准集上选择，不能看测试集调参。

## 推导：softmax 稳定性、最大似然、梯度与损失比较

### 1. 平移不变性、log-sum-exp 与数值稳定

对任意常数 $c\in\mathbb{R}$，

$$
\operatorname{softmax}(z+c\mathbf 1)_k
=\frac{e^{z_k+c}}{\sum_j e^{z_j+c}}
=\frac{e^c e^{z_k}}{e^c\sum_j e^{z_j}}
=\operatorname{softmax}(z)_k.
$$

因此 softmax 只依赖 logits 的相对差异；把 $c=z_{\max}=\max_j z_j$ 代入得稳定计算：

$$
\operatorname{LSE}(z)=\log\sum_k e^{z_k}
=z_{\max}+\log\sum_k e^{z_k-z_{\max}},
\qquad
\log p_k=z_k-z_{\max}-\log\sum_j e^{z_j-z_{\max}}.
$$

因为 $z_k-z_{\max}\le0$，每一项的指数都在 $(0,1]$，不会上溢；若某些 $z_k$ 远小于 $z_{\max}$，其指数下溢到 0 对应真实概率接近 0，但只要 $\log p_k$ 用上述公式直接计算（而不是先算 $p_k$ 再取 $\log$），就不会出现 $\log0$ 的无穷大。交叉熵的融合写法

$$
L_{\text{CE}}=\operatorname{LSE}(z)-z_y\quad(\text{one-hot})
$$

与先算 softmax 再取 log 在数学上等价，但前者的梯度也可以直接由 $p-y$ 给出且前向更稳定。对多分类批量平均，损失为 $\frac1B\sum_i L_{\text{CE}}(z_i,y_i)$；对带 padding 的序列分类，若用 $-\infty$ 屏蔽无效位置，需保证每行至少一个有限 logit，否则 LSE 为 NaN。在混合精度下，logit 的 exp 与 log-sum-exp 的归约常应使用 fp32 或融合算子（数值实现细节见 [混合精度、梯度裁剪与数值稳定性](unit:fnd.dl.training.numeric-stability)）。

### 2. 交叉熵是最大似然：从分布到梯度

设给定输入 $x$ 的模型输出分类分布 $p_\theta(y\mid x)=\operatorname{softmax}(z(x;\theta))$。对 $N$ 个独立样本，负对数似然为

$$
\mathcal L(\theta)=-\frac1N\sum_{i=1}^{N}\log p_\theta(y_i\mid x_i),
$$

这正是（样本平均的）交叉熵损失。对一般标签分布 $y$，有分解

$$
H(y,p)=-\sum_k y_k\log p_k
=H(y)+\operatorname{KL}(y\Vert p),
\qquad
H(y)=-\sum_k y_k\log y_k.
$$

由于 $H(y)$ 与模型参数无关，最小化交叉熵等价于最小化 $\operatorname{KL}(y\Vert p)$；对 one-hot 标签 $y=e_c$，交叉熵等于 $-\log p_c$，KL 等于 $-\log p_c$（因为 $H(y)=0$）。这解释了为什么交叉熵是分类任务自然的似然目标，也解释了它对“自信地犯错”的惩罚无上界：若 $y_c=1$ 而 $p_c\to0$，$L=-\log p_c\to+\infty$。

对 softmax 与交叉熵求梯度（在 [反向传播与计算图](unit:fnd.dl.neural.backprop) 已推导，这里写出来服务输出层设计）。设 $S=\sum_m e^{z_m}$，则

$$
\frac{\partial p_k}{\partial z_j}
=\frac{\delta_{kj}e^{z_k}S-e^{z_k}e^{z_j}}{S^2}
=p_k(\delta_{kj}-p_j).
$$

于是对 $L=-\sum_k y_k\log p_k$（$\sum_k y_k=1$）：

$$
\frac{\partial L}{\partial z_j}
=-\sum_k\frac{y_k}{p_k}p_k(\delta_{kj}-p_j)
=-y_j+p_j\sum_k y_k
=p_j-y_j.
$$

批量平均时在 $G=(P-Y)/B$ 中体现；二分类 BCE 对 logit 的梯度同理为 $p-y$。这个梯度形式还给出一个有用性质：当预测完全正确时 $p_j-y_j\to0$，当自信犯错时 $|p_j-y_j|\to1$，不会像 sigmoid+MSE 那样在饱和区消失。

### 3. MSE 与高斯似然、Huber 与稳健误差

设 $y=\hat y+\epsilon$，$\epsilon\sim\mathcal N(0,\sigma^2 I)$（同方差、各维独立），则负对数似然为

$$
-\log p(y\mid \hat y,\sigma^2)
=\frac{1}{2\sigma^2}\|y-\hat y\|_2^2+\frac{K}{2}\log(2\pi\sigma^2).
$$

当 $\sigma^2$ 固定时，最小化 NLL 等价于最小化 $\|\hat y-y\|_2^2$，即 MSE；方差越小，相同平方误差的惩罚越重。若 $\sigma^2$ 未知且可学习（异方差模型），NLL 中的 $\frac12\log\sigma^2$ 会阻止模型把 $\sigma$ 无限放大以缩小第一项；这给出同时预测均值与不确定性的概率输出层，而普通 MSE 不能表达输入依赖的噪声方差。若误差服从拉普拉斯分布（重尾），NLL 与 $\|y-\hat y\|_1$ 成正比，得到 MAE；Huber 则在残差较小时使用平方、较大时切换为线性，相当于在“高斯核”与“拉普拉斯核”/稳健损失之间折中，其导数为

$$
\nabla_{\hat y} L_\delta^{\text{Huber}}(r)=
\begin{cases}
r, & \|r\|\le\delta,\\
\delta\frac{r}{\|r\|}, & \|r\|>\delta,
\end{cases}
$$

梯度范数在 $r$ 很大时被限制在 $\delta$，因此单个离群样本不会像 MSE 那样产生 $O(\|r\|)$ 的梯度。

**MSE 直接用于分类的梯度问题。** 设二分类 $p=\sigma(z)$，用 MSE $L=\frac12(p-y)^2$。则

$$
\frac{\partial L}{\partial z}=(p-y)\,p(1-p).
$$

正确类 $y=1$ 而模型自信地给出 $p\approx0$ 时，误差 $(p-y)\approx-1$ 很大，但因子 $p(1-p)\approx p\approx0$ 使梯度趋近于 0，优化几乎得不到信号；对 $y=0,p\approx1$ 同理。交叉熵的梯度是 $p-y\approx-1$ 或 $1$，在自信犯错时梯度大；这是分类任务优先使用交叉熵而非 MSE 的核心优化原因之一（并非 MSE 绝对不能用，例如某些范围有界或需要容忍标签噪声的回归式分类任务会采用 MSE，但需要明确其概率语义与梯度性质）。

### 4. 标签平滑与 focal loss 的机制

**标签平滑。** 记 $y^{\text{LS}}=(1-\varepsilon)y+\varepsilon/K$，则
$$
L_{\text{LS}}=-\sum_k y_k^{\text{LS}}\log p_k,
\qquad
\frac{\partial L_{\text{LS}}}{\partial z_j}=p_j-y_j^{\text{LS}}.
$$
由于目标在所有类别上都分配了 $\varepsilon/K>0$ 的概率质量，模型不能把正确类概率推到 1 而没有代价：若 $p_y\to1$，其他类的 $\log p_k\to-\infty$，平滑损失反而增大；因此有限的 $\varepsilon$ 会限制最优 logits 的极端程度，使输出更柔和。经验上标签平滑常被报告能缓解过度自信、改善部分校准指标和泛化，但它改变了训练目标（不再是原始 one-hot 的最大似然），在需要精确概率、蒸馏、标签可能高度重叠或某些多标签设定中可能适得其反；它也不是校准的理论保证。

**Focal loss。** 令 $p_t$ 为正确类的预测概率（二分类 $p_t=p$ 若 $y=1$，否则 $1-p$；多分类 one-hot 取 $p_{y}$），则

$$
L_{\text{focal}}=-(1-p_t)^\gamma\log p_t.
$$

- 当样本容易（$p_t\to1$）时，调制因子 $(1-p_t)^\gamma\to0$，其损失被进一步压低；
- 当样本困难（$p_t$ 小）时，调制因子接近 1，损失与交叉熵接近。
- $\gamma=0$ 退化为交叉熵；$\gamma>0$ 是**对易分样本降权、对难分样本保持权重**的平滑重加权，不是简单按类别计数重加权。
- 加入 $\alpha_t$ 可同时做类别平衡；$\alpha$ 与 $\gamma$ 需在验证集选择。focal loss 最初用于密集检测中的极端前景/背景不平衡；它不保证对任何不平衡或标签噪声任务都优于加权交叉熵，且会改变输出概率的校准（训练时强调难例可能使概率分布更尖锐/需要重新校准）。

### 5. 类别不平衡：重加权、先验修正与阈值

设训练集中类别 $c$ 的经验先验 $\pi_c=N_c/N$。标准交叉熵的贝叶斯最优解趋近训练先验下的后验 $p_{\text{train}}(c\mid x)$；当 $\pi_c$ 极不均衡时，模型容易偏向多数类，准确率看似很高但对少数类召回差，且概率反映的是训练先验而非均衡先验。

**加权交叉熵。** 令类别权重 $w_c>0$，损失为

$$
L_w=-\sum_k w_k y_k\log p_k.
$$

对 one-hot 标签 $y=e_c$，对 logit $z_j$ 的梯度为

$$
\frac{\partial L_w}{\partial z_j}=w_c(p_j-\delta_{jc}),
$$

即把该样本的梯度整体按 $w_c$ 缩放。取 $w_c\propto1/N_c$（等价于每个类别总权重相同）可抵消类别频率差异；还有“有效样本数”等更复杂的加权，但本质仍是改变不同类别的损失贡献。归一化方式（按批量均值是否包含 $w$）会影响梯度尺度，从而与学习率/优化器交互。

**Logit adjustment（先验修正）。** 假设希望得到均衡先验 $1/K$ 下的后验，而训练分布满足 $p_{\text{train}}(c\mid x)\propto p_{\text{bal}}(c\mid x)\pi_c$，则

$$
\log p_{\text{bal}}(c\mid x)
=\log p_{\text{train}}(c\mid x)-\log\pi_c+C.
$$

因此可在推理时对 logits 做校正 $\tilde z_c=z_c-\log\pi_c$（或在训练损失中对 logits 加 $\tau\log\pi_c$ 以抵消训练先验，$\tau$ 控制强度）；[Menon 等 2021](source:menon-2020-logit-adjust) 的 logit adjustment 系统化了这一思想。注意它改变的是决策边界/先验，不能替代足够的少数类特征信息；在测试先验与训练先验不同的部署场景，应使用部署先验重新调整。

**阈值移动与评估。** 即使概率固定，改变二分类阈值 $t$ 也会改变混淆矩阵；在成本敏感场景应直接最小化期望成本，而不是默认阈值 0.5。评估时应同时看准确率、平衡准确率、各类精确率/召回率、PR-AUC/F1 与校准；只看总体准确率会掩盖少数类失败。长尾视觉识别的系统综述见 [Yang 等 2022](source:yang-2022-longtail-survey)。

### 6. 温度缩放与校准评估的数学性质

温度缩放 $p(T)=\operatorname{softmax}(z/T)$ 具有如下性质：

1. **保持排序**：$p_k(T)=e^{z_k/T}/\sum_j e^{z_j/T}$，指数函数单调，故 $T>0$ 时 $\arg\max_k p_k(T)=\arg\max_k z_k$，分类准确率不变；它只改变概率的“尖锐程度”。
2. **软化为 $T>1$、锐化为 $0<T<1$**：当 $T\to\infty$，softmax 趋于均匀分布 $1/K$（最大熵）；当 $T\to0^+$，softmax 趋于 one-hot 的 argmax 分布。overconfident 模型通常选 $T>1$ 以降低最大置信度。
3. **校准集拟合**：在独立校准集 $\{(x_i,y_i)\}$ 上最小化 NLL：
   $$
   \hat T=\arg\min_{T>0}-\frac1N\sum_{i=1}^{N}\log\operatorname{softmax}(z_i/T)_{y_i}.
   $$
   令 $\beta=1/T$，目标 $L(\beta)=\frac1N\sum_i[\operatorname{LSE}(\beta z_i)-\beta z_{i,y_i}]$ 对 $\beta$ 是凸的（LSE 凸 + 线性项），因此一维搜索稳定；得到 $\hat T$ 后只在独立测试集上报告校准指标，避免把测试集用于调参。
4. **能力边界**：温度缩放是**全局单参数**变换，假设过度自信主要来自 logits 的整体尺度；若不同类别、不同输入区域或不同分布的 miscalibration 方向不同，单一 $T$ 不足以修复。它不能改变 argmax/准确率，不能弥补模型没有学到的信息，也不能保证分布外样本仍校准；对多分类常用 top-label ECE 评估，但 ECE 的分箱、样本量和高维类别会带来偏差与方差，应同时报告 NLL/Brier（proper scoring rules）与可靠性图，并说明分箱设置。

## 算法、机制与复杂度：稳定损失与校准流程

```text
# 1) 稳定的多分类交叉熵（支持类别权重 w_k）
输入: logits Z (B×K), 标签 y (B) 或分布 Y (B×K), 可选类别权重 w (K)
for i = 1..B:
    m_i ← max_k Z[i,k]
    lse_i ← m_i + log Σ_k exp(Z[i,k] - m_i)
    logp[i,k] ← Z[i,k] - lse_i          // 对数值，不显式取 log
loss_i ← - Σ_k Y[i,k] · w_k · logp[i,k]  # one-hot 时仅取 y_i 项
loss ← (1/B) Σ_i loss_i                  # 若按权重和归一化需明确约定
P ← exp(logp)                            # 反向需要时
G ← (W ⊙ P - W ⊙ Y) / B                  # 简化为 (P-Y)/B（等权时）
return loss, G

# 2) 二元交叉熵的稳定形式（logit z, 标签 y∈{0,1}）
loss = max(z,0) - z·y + log(1 + exp(-|z|))   # 等价于 softplus(z)-y z
p = σ(z);  ∂loss/∂z = p - y

# 3) 温度缩放校准
输入: 校准集 logits {z_i}, 标签 {y_i}; 冻结模型
β* ← argmin_{β>0} (1/N) Σ_i [LSE(β z_i) - β z_{i,y_i}]   # 凸的一维问题
T* ← 1/β*
输出 p_i(T*) = softmax(z_i / T*)；在独立测试集报告 ECE/Brier/NLL 与可靠性图
```

**复杂度。** 交叉熵前向与反向为 $O(BK)$ 时间与 $O(BK)$ 存储（融合 log-softmax 时可避免额外中间概率矩阵的峰值，但反向通常仍需 $P$ 或重算）；回归损失为 $O(BK)$；focal/标签平滑在同一 $O(BK)$ 内增加逐元素运算。温度缩放只需对校准集做一次前向并优化一个标量 $\beta$，成本可忽略，但要求额外保留独立的校准数据与推理时的统一缩放；若按类别/分组温度，则需要估计 $C$ 组参数（成本随分组数增长，过拟合风险上升，分组需预注册并有足够样本）。

**数值与工程注意。** ① 多分类/二分类优先使用库中带 logits 的稳定实现（如 fused log-softmax/softplus），不要把 `log(softmax(z))` 拆开；② 对 padding/mask 的 $-\infty$ 要检查每行是否全被屏蔽；③ 混合精度训练中 logits 与 loss 归约建议 fp32，损失缩放与梯度裁剪属于训练实践；④ 标签 $y$ 的范围与编码必须与损失一致（0/1 vs -1/+1，one-hot vs 类别索引）；⑤ 加权损失、label smoothing 与 focal loss 都会改变梯度尺度，应重新检查学习率与校准；⑥ 评估校准必须用未参与训练和调参的数据，并报告样本量与分箱方式。

## 手算示例：softmax、交叉熵、梯度、温度与校准

### 例 1：三分类的 softmax、交叉熵与梯度

取 logits $z=(2,1,0)$、真实类别 $y=0$（one-hot $(1,0,0)$）。先算 $\max z=2$：

$$
e^{2-2}=1,\quad e^{1-2}=0.3679,\quad e^{0-2}=0.1353,\quad
S=1+0.3679+0.1353=1.5032,
$$

$$
\operatorname{LSE}(z)=2+\log(1.5032)=2+0.4076=2.4076,
$$

$$
p=\frac1{1.5032}(1,0.3679,0.1353)=(0.6652,0.2447,0.0900).
$$

交叉熵 $L=-\log p_0=2.4076-2=0.4076$。梯度（对本样本）为

$$
\frac{\partial L}{\partial z}=p-y=(-0.3348,0.2447,0.0900),
$$

三分量之和为 0（与 softmax 平移不变性一致）。若批量 $B=1$，这就是权重梯度上游的 $G$；若批量有 $B$ 个样本，需要逐样本计算后求和再除以 $B$。

### 例 2：温度缩放

对同一组 logits $z=(2,1,0)$：

- $T=2$：$z/T=(1,0.5,0)$，$e^1=2.7183$、$e^{0.5}=1.6487$、$e^0=1$，和为 $5.3670$，概率 $p(2)=(0.5065,0.3072,0.1863)$；最大概率从 $0.6652$ 降到 $0.5065$，argmax 仍为第 0 类。
- $T=0.5$：$z/T=(4,2,0)$，$e^4=54.598$、$e^2=7.389$、$1$，和为 $62.987$，概率 $p(0.5)=(0.8668,0.1173,0.0159)$；最大概率升到 $0.8668$，分布更尖锐。
- 若校准集统计显示该模型在置信度约 $0.67$ 时实际准确率约 $0.5$，则 $T>1$（如 $T=2$）把置信度拉低到约 $0.51$，更接近实际；但温度需要在校准集上通过 NLL 拟合，并用独立测试集验证。

### 例 3：MSE、MAE 与 Huber 对离群点的反应

设残差样本为 $r=(1,-1,2,10)$，取 $\delta=1$：

| 样本残差 $r$ | MSE 贡献 $\frac12 r^2$ | MAE 贡献 $\lvert r\rvert$ | Huber 贡献 |
| --- | --- | --- | --- |
| 1 | 0.5 | 1 | 0.5 |
| -1 | 0.5 | 1 | 0.5 |
| 2 | 2 | 2 | 1.5 |
| 10 | 50 | 10 | 9.5 |
| 平均 | $53/4=13.25$ | $14/4=3.5$ | $12/4=3$ |

（这里 MSE 用 $\frac12r^2$ 计；若用 $r^2$ 则平均为 26.5。）单个 $r=10$ 的样本在 MSE 下贡献 50，占总损失 $94\%$；在 MAE 下只占 $10/14\approx71\%$，Huber 下为 $9.5/12\approx79\%$ 但总尺度更小。Huber 的梯度对大残差是截断的 $\delta=1$，因此比 MSE 更不易被离群点拉偏；代价是 $\delta$ 需要选择且对接近高斯的干净数据不如 MSE 有效。

### 例 4：标签平滑与 focal loss

**标签平滑。** 设 $K=3$、$\varepsilon=0.1$、真实类别 $y=0$，则 $y^{\text{LS}}=(0.9+0.0333,\ 0.0333,\ 0.0333)=(0.9333,0.0333,0.0333)$。若模型给出 $p=(0.8,0.1,0.1)$：

- 硬标签 CE：$-\log0.8=0.2231$；
- 平滑 CE：$-(0.9333\log0.8+0.0333\log0.1+0.0333\log0.1)$
  $=0.9333\times0.2231+0.0667\times2.3026\approx0.2083+0.1535=0.3618$。
平滑后损失变大（因为模型在非目标类上仍给了概率，但平滑目标要求它保留至少 $\varepsilon/K$ 的分布）；若模型过度自信 $p\approx(0.99,0.005,0.005)$，平滑损失会大于硬标签 CE，从而抑制把 logits 推向无穷。

**Focal loss。** 二分类 $y=1$、$\gamma=2$：

- $p=0.9$（易分样本）：$L_{\text{focal}}=-(0.1)^2\log0.9=0.01\times0.1054=0.00105$，而 CE 为 $0.1054$，被压低约 100 倍；
- $p=0.2$（难分样本）：$L_{\text{focal}}=-(0.8)^2\log0.2=0.64\times1.6094=1.030$，CE 为 $1.6094$，只被压低到 0.64 倍。
这展示了对易分样本降权、对难分样本保留大部分梯度的效果；$\gamma$ 越大，难易差异越被放大，但也可能对噪声标签/困难样本过度敏感。

### 例 5：类别不平衡的准确率、权重与先验修正

设二分类测试集有 900 个负类、100 个正类。若模型把所有样本都判为负类，则准确率 $900/1000=0.9$，但正类召回率为 0，Positive Predictive Value 无定义；这说明准确率在不平衡场景会掩盖失败。若用逆频率类别权重，令正类 $w_+=1/100=0.01$、负类 $w_-=1/900\approx0.00111$（整体缩放不影响梯度方向），则两类总权重相等（$100w_+=1=900w_-$），损失不再由多数类主导。若用 logit adjustment 做先验修正，训练先验 $\pi_+ =0.1$、$\pi_-=0.9$，对正类的 logit 调整量为 $-\log0.1=2.3026$，对负类为 $-\log0.9=0.1053$，两者差为 $\log(0.9/0.1)=\log9\approx2.1972$：即正类 logit 相对提高约 2.197，等价于把决策先验从 9:1 拉回 1:1。是否采用还取决于部署时的真实先验、误分类成本与校准要求。

### 例 6：一个极小的 ECE 计算

假设有 100 个样本，按置信度分箱：箱 1 中 60 个样本平均置信度 0.9、实际准确率 0.8；箱 2 中 40 个样本平均置信度 0.6、实际准确率 0.6。则

$$
\operatorname{ECE}=\frac{60}{100}|0.8-0.9|+\frac{40}{100}|0.6-0.6|
=0.6\times0.1+0=0.06.
$$

若换一种分箱方式或减少样本，ECE 数值会变化；因此比较模型时应固定分箱并同时看 NLL 与 Brier（例如箱 1 若模型预测更接近 0.8，NLL 会改善但对 ECE 的影响依赖分箱）。这个小例也说明：ECE 只衡量“平均置信度—准确率”差距，不直接衡量模型区分能力或每个箱内部的排序质量。

## 比较与权衡：输出层、损失与不平衡/校准手段

| 任务/输出 | 输出层激活 | 常用损失 | 概率或噪声假设 | 主要风险 |
| --- | --- | --- | --- | --- |
| 回归（同方差高斯） | 恒等映射 | MSE | $y=\hat y+\epsilon$，$\epsilon\sim\mathcal N(0,\sigma^2)$ | 对离群点敏感；不表达异方差不确定性 |
| 回归（重尾/稳健） | 恒等映射 | MAE / Huber | 拉普拉斯（MAE）或小残差平方/大残差线性（Huber） | MAE 在 0 点不可微、收敛可能慢；Huber 需调 $\delta$ |
| 回归（异方差） | 均值 + 对数方差（如 $2\log\sigma$） | 高斯 NLL | 每样本/维度方差 $\sigma_i(x)$ | 数值不稳定、方差塌缩/爆炸；需约束 |
| 二分类 | sigmoid | BCE | 伯努利似然 | 概率不自动校准；阈值需按成本选择 |
| 多分类（互斥） | softmax（logits） | CE | 分类分布/最大似然 | 过度自信；类别不平衡；log-sum-exp 稳定性 |
| 多标签 | 每标签 sigmoid | 各标签 BCE | 各标签独立伯努利（近似） | 标签相关性被忽略；阈值与校准需按标签 |
| 类别不平衡 | 同任务输出 | 加权 CE / focal loss / logit adjustment | 修改先验或样本权重 | 改变校准与梯度尺度；需重新评估/校准 |

| 损失/方法 | 对易分/多数样本 | 对难分/少数/离群样本 | 概率语义 | 关键超参 | 适用与边界 |
| --- | --- | --- | --- | --- | --- |
| CE/BCE | 随 $p_t\to1$ 梯度趋 0 | 自信错误时梯度大 | 最大似然（分类） | 无 | 分类默认基线；校准需后处理 |
| MSE | 平方惩罚 | 离群点梯度大 | 高斯同方差 | 无 | 回归常用；分类 + sigmoid 有饱和梯度问题 |
| MAE/Huber | 线性/Huber 小残差平方 | Huber/MAE 对大残差梯度截断 | 拉普拉斯/稳健 | Huber $\delta$ | 离群点稳健；MAE 0 点不可微 |
| 加权 CE | 按类别 $w_c$ 缩放 | 提升少数类权重 | 修改先验的似然 | 权重方案 | 直接改变损失；可能损害校准与多数类性能 |
| Logit adjustment | 不改网络输出 | 推理/训练中对 logits 按先验平移到正确边界 | 先验修正 | 先验估计、强度 $\tau$ | 适合已知先验变化；不能补充信息 |
| 标签平滑 | 抑制过置信 | 对目标类过度自信施加有限最优 logits | 非原始 one-hot 似然 | $\varepsilon$ | 经验上改善部分校准；可能不适合精确概率/蒸馏 |
| Focal loss | 显著降权 $(1-p_t)^\gamma$ | 保权/聚焦难例 | 非标准似然 | $\gamma,\alpha$ | 极端不平衡/难例；改变校准与噪声敏感性 |
| 温度缩放（后处理） | — | — | 保持 argmax，只调尺度 | $T>0$ | 需独立校准集；不能修复错误、分组差异或分布偏移 |

| 校准指标 | 定义/性质 | 优点 | 局限 |
| --- | --- | --- | --- |
| ECE/MCE | 分箱后的置信度—准确率差 | 直观、可画可靠性图 | 依赖分箱与样本量，非 proper score，高维多分类需定义 top-label/类别级 |
| Brier 分数 | 预测概率与 0/1 标签的平方误差 | proper scoring rule，有界、易解释 | 对高置信错误敏感；多分类需多类扩展 |
| NLL | 负对数似然 | proper、严格局部 proper，直接对应概率模型训练 | 无上界、对小概率错误极敏感；数值上依赖稳定 log-softmax |
| 准确率/Rank 指标 | 只看 argmax 排序 | 决策直观、与阈值无关 | 完全不反映置信度校准，不平衡时易误导 |

## 成立条件、反例与误区

1. **“softmax 输出就是概率，因而一定校准。”** 错误。softmax 只保证非负且和为 1；校准要求 $\mathbb P(Y=1\mid \hat p=p)=p$。现代深度网络在训练分布上常显著过度自信，且分布偏移、类别不平衡、标签噪声与模型规模都会破坏校准。必须在独立数据上评估并可能校准；温度缩放只处理全局尺度问题。
2. **“交叉熵和 MSE 只是两种损失，分类用哪个都行。”** 不准确。交叉熵对应分类分布的最大似然，梯度 $p-y$ 在自信错误时大；MSE + sigmoid 的梯度含 $p(1-p)$，在 $p\approx0$ 或 $1$ 的错误预测上会趋零，优化明显困难，且 MSE 不直接给出分类概率语义。MSE 在分类中并非绝对不可用（例如需要容忍部分标签噪声的特定任务），但需明确代价与替代方案。
3. **“训练交叉熵越低，模型校准越好。”** 错误。NLL 可因提高正确样本置信度而下降，但若错误样本也被高置信度预测，校准与 Brier 可能变差；NLL 与校准相关但不相同。准确率、NLL、Brier、ECE 必须分开报告；高准确率模型完全可以过度自信。
4. **“类别不平衡只需给少数类加权即可解决。”** 不准确。重加权改变的是损失/决策倾向，不等于模型学到了少数类特征；权重过大会放大噪声标签与梯度方差，破坏校准，并可能牺牲多数类性能。应结合评估指标（PR-AUC、每类召回、平衡准确率）、先验修正（logit adjustment）、阈值移动、数据重采样/增强等，并按部署先验重新评估；logit adjustment 也不能补足缺失信息（[Menon 等 2021](source:menon-2020-logit-adjust)）。
5. **“标签平滑总是改善校准/泛化；focal loss 总比交叉熵好。”** 经验性结论，需看任务与设置。标签平滑会改变目标分布、限制 logits 幅度，在某些分类/检测基准上改善校准或泛化，但可能损害需要精确概率、蒸馏或类别高度交叠的场景；focal loss 降低易分样本权重，可能在噪声标签或过度难例上产生不稳定性，且它并非标准似然，校准需重新验证。应报告实验条件与消融，不能无条件断言。
6. **“温度缩放能修复模型的不确定性，所以可以用来修复分布偏移或错误预测。”** 错误。温度缩放只对 logits 做全局标量缩放，保持 argmax 与准确率不变；它依赖校准集与测试同分布的假设，不能修复模型学错的特征、标签噪声、类别级/分组级失准或分布外偏移，也不能把无法区分的数据变得可分。
7. **“ECE 是校准的严格指标，越小越好，可以只看它。”** 不准确。ECE 依赖分箱方式、分箱数和样本量，是估计量而非 proper scoring rule；在有限样本、长尾多分类或类别不平衡下可能给出误导性大小。应同时报告 NLL/Brier（proper scores）、可靠性图与分箱设置，并对类别/子群分别诊断。
8. **“MSE 总是对应高斯噪声假设，因此只要用 MSE 就假设了高斯。”** 需要区分建模假设与优化目标。MSE 可以只被当作平方误差目标使用；只是当把它解释为最大似然时，它对应固定方差高斯噪声。若噪声重尾，MAE/Huber 更合适；若方差随输入变化，需显式建模 $\sigma(x)$；若仅把 MSE 用作点预测损失而不声明概率模型，就应避免宣称其不确定性或概率校准性质。
9. **“log-sum-exp 只有 logits 特别大时才会溢出；小 logits 随便算。”** 不准确。低精度（fp16）下即使中等 logits，$e^{z}$ 也可能溢出或下溢；先算 softmax 再取 log 会在概率下溢时得到 $\log 0$；稳定实现应始终减去逐样本最大值、使用融合 log-softmax/softplus，并对混合精度关键归约提升精度。
10. **“类别概率和准确率是一回事。”** 错误。准确率取决于 argmax（阈值/排序），概率还取决于置信度；模型可以预测正确但接近均匀（低置信），也可以高置信地错误；分类决策、风险评分、拒答与校准评估需要不同指标与阈值。

**边界与失效条件。** 本单元的校准方法假设有独立同分布的带标签校准集；若没有标签或成本敏感，需要其他不确定性估计（集成、贝叶斯近似、conformal prediction 等，超出本单元）。最大似然/交叉熵在标签噪声大时可能过拟合噪声；稳健损失与标签平滑只是缓解而非消除。多标签独立性、类别条件分布、长尾类别与多模态生成概率的校准都更复杂；本单元的概率语义以分类/回归为主，生成模型的不确定性与语义熵属于前沿与应用主题。

## 前沿与开放问题

- **可信深度学习的不确定性量化。** 2026 年 arXiv 预印本 [Uncertainty quantification for trustworthy deep learning: Methods and measures](source:uncertainty-uq-2026) 系统梳理深度模型的不确定性量化方法与评估度量，涵盖校准、分布偏移与选择性预测等方向；开放问题包括：校准指标在有限样本/高维输出下的可靠估计、分布外检测与校准的联合保证、以及深度集成/贝叶斯近似等方法在规模与成本上的可行边界（该文为预印本综述，具体结论需结合原文核验）。
- **大语言模型中的语义不确定性。** 2024 年同行评议工作 [Farquhar 等](source:farquhar-2024-semantic-entropy) 用语义熵量化语言模型输出的不确定性并用于检测幻觉；它提示 token 级概率（softmax/NLL）与“语义级”置信度可能不一致。开放问题：如何为生成式、开放式输出定义校准良好的概率；语义聚类与熵估计的稳定性；在对话/工具调用等分布偏移场景下如何评估拒答与校准。
- **长尾、先验偏移与稳健损失。** [Menon 等](source:menon-2020-logit-adjust) 的 logit adjustment 与 [Yang 等 2022 长尾视觉综述](source:yang-2022-longtail-survey) 总结了类别不平衡下的决策边界修正；2024 年以后，focal loss、标签平滑与先验校正的组合在真实长尾、噪声标签与基础模型预训练/微调中的适用性仍在被检验。开放问题：如何在测试先验未知或持续变化时保持校准；重加权/重采样与校准的相互影响；不同损失对少数类亚群是否一致。
- **损失设计与低精度/大规模训练的交互。** 现代训练常在低精度下计算 logits、softmax 与损失，并可能使用标签平滑、z-loss（约束 logits 范数）等技巧稳定训练；这类正则/损失选择是否保持校准、如何与混合精度缩放交互，仍缺乏统一理论。2024 年 arXiv 预印本 [Scaling Laws for Precision](source:precision-scaling-2024) 讨论精度与规模/训练数据的耦合，但具体到损失与校准的因果影响需进一步实验。训练工程细节见 [深度学习训练实践](topic:fnd.dl.training)，本单元不重复其配方。

## 自测与面试追问

1. **推导题**：从 $\operatorname{softmax}$ 定义推导 $\partial L/\partial z_j=p_j-y_j$（$L=-\sum_k y_k\log p_k$），并说明批量平均与权重项的因子应放在哪里。  
   *答案要点*：先求 $\partial p_k/\partial z_j=p_k(\delta_{kj}-p_j)$，再链式相乘化简；批量平均在 $G$ 中除以 $B$，类别权重 $w$ 只作用于对应样本/类别并注意是否重新归一化。本题为自测，不是企业真题。
2. **计算题**：logits $z=(2,1,0)$、真实类 0，求稳定 softmax、交叉熵、梯度以及 $T=2$ 时的概率；说明温度缩放是否改变分类结果。  
   *答案要点*：$p=(0.6652,0.2447,0.0900)$，LSE $=2.4076$，CE $=0.4076$，梯度 $=(-0.3348,0.2447,0.0900)$；$T=2$ 时 $p=(0.5065,0.3072,0.1863)$；argmax 不变，因此准确率不变，只是置信度更柔和。
3. **概念/应用题**：为什么分类任务通常用交叉熵而不是 MSE？请用 sigmoid + MSE 的梯度公式说明，并指出一个 MSE 仍可能被使用的场景。  
   *答案要点*：MSE 对 logit 的梯度是 $(p-y)p(1-p)$，当 $y=1,p\to0$ 时 $p(1-p)\to0$，自信错误几乎无梯度；CE 梯度是 $p-y\approx-1$；但 MSE 可用于非概率回归、某些有界输出或需要平滑目标/容忍部分标签噪声的场景，应明确概率语义与校准风险。
4. **设计/诊断题**：一个二分类模型准确率 95%，但 ECE 约 0.12 且高置信度样本常出错；数据为 9:1 不平衡。你会如何诊断、改进并评估？  
   *答案要点*：先画可靠性图并按类别/置信度分箱，报告 Brier/NLL 与每类召回/PR-AUC；评估是否过度自信（可用独立校准集温度缩放，报告缩放前后 NLL/Brier/ECE）；检查不平衡先验与阈值，考虑 logit adjustment/加权 CE 并做消融；注意校准集独立且测试分布一致，温度缩放不提高准确率；不要只看准确率或只在测试集上调参。
5. **概念题**：标签平滑与 focal loss 各自改变了什么？它们能否被当作“校准方法”使用？  
   *答案要点*：标签平滑把 one-hot 目标换成 $(1-\varepsilon)y+\varepsilon/K$，限制模型把正确类概率推向 1；focal loss 以 $(1-p_t)^\gamma$ 降低易分样本权重，聚焦难例并常配 $\alpha_t$；二者是训练目标/重加权方法，经验上可能影响校准但不是保证校准的理论方法，使用后仍须在独立数据上重新评估校准，且可能影响精确概率、蒸馏与噪声标签表现。

## 参考资料与覆盖检查

- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：第 6 章输出单元、softmax、交叉熵、MSE 与概率视角（[goodfellow-dl](source:goodfellow-dl)）。
- Christopher M. Bishop & Hugh Bishop, *Deep Learning: Foundations and Concepts*（Springer, 2024）：概率输出、损失与不确定性视角（[bishop-dl](source:bishop-dl)）。
- Aston Zhang, Zachary C. Lipton, Mu Li & Alex J. Smola, *Dive into Deep Learning*（2023）：损失函数实现、softmax 稳定性与分类评估（[d2l](source:d2l)）。
- Aditya Krishna Menon, Sadeep Jayasumana, Ankit Singh Rawat, Himanshu Jain, Andreas Veit & Sanjiv Kumar, *Long-tail learning via logit adjustment*（ICLR 2021，同行评议）：先验修正与 logit adjustment（[menon-2020-logit-adjust](source:menon-2020-logit-adjust)）。
- *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026，arXiv 预印本）：不确定性量化方法与校准评估的综述（[uncertainty-uq-2026](source:uncertainty-uq-2026)）。

**覆盖检查。** 本单元对应知识数据要点：① 回归/分类输出层与激活选择——见“定义 1–2”与比较表；② softmax、log-sum-exp 与数值稳定性——见“推导 1”、例 1、例 2 与伪代码；③ 交叉熵、最大似然与前向梯度 $p-y$——见“推导 2”、例 1 与自测 1；④ MSE、Huber 与不同噪声假设——见“推导 3”、例 3 与比较表；⑤ 类别不平衡、标签平滑、focal loss 与校准——见“推导 4–6”、例 4–6、图 1 与比较表/误区。边界：输出层与损失的总览在 [从感知机到多层感知机](unit:fnd.dl.neural.mlp)，softmax/BCE 的通用反向推导见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，激活函数的局部导数见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)，深层梯度消失、初始化与残差见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)；优化器与大规模训练配方分别归 [优化理论](topic:fnd.ml.optimization) 与 [深度学习训练实践](topic:fnd.dl.training)，本单元不重复。
