---
uid: fnd.ml.representation.contrastive-infonce
kind: unit
title: 对比学习、InfoNCE 与负样本
description: 从 InfoNCE 的概率与梯度出发，推导互信息下界和温度作用，并比较 SimCLR 的批内负样本与 MoCo 的动量队列机制。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

假设我们有一批没有标签的图像或文本。如何让模型知道两张经过裁剪、翻转、调色的同一图像应该表示相近，而另一张无关图像应该表示不同？**对比学习**（contrastive learning）的回答是把表示学习变成实例级判别：对每个样本构造正样本（同一输入的两个增强视图），再从数据中取若干负样本，训练模型在候选集合中识别出正样本。这个想法不需要标签，只需要一个数据增强分布和足够多样的负样本，因此在计算机视觉、检索、语音与多模态对齐中迅速成为自监督预训练的主流目标之一。

然而，“拉近正样本、推远负样本”这句话隐藏了许多关键选择：正样本如何定义？负样本从哪里来？为什么用 softmax 交叉熵而不是某个距离损失？温度 $\tau$ 改变了什么？为什么 SimCLR 需要大批量而 MoCo 用队列就能接近它的效果？InfoNCE 与互信息到底是什么关系，互信息高是否代表表示好？这些问题决定了对比学习能否稳定训练、能否在小批量或检索场景下工作，也决定了我们如何解释实验结果。

本单元结束时，你应能：

1. 写出正/负样本对构造方式与 InfoNCE 损失的严格定义，区分单正样本与多正样本情形；
2. 从 KL 非负性推导 InfoNCE 的互信息下界，并说明该下界的假设与松紧条件；
3. 推导 InfoNCE 对相似度和 logits 的梯度，解释 $p-y$ 形式、温度缩放与困难负样本权重；
4. 解释 SimCLR 的数据增强组合、投影头与大批量设计，以及 MoCo 的队列和动量编码器如何解耦负样本数量与 batch size；
5. 识别假负样本、投影头误用、温度与负样本数量调参等常见陷阱，并说明何时对比目标不适合当前任务。

先修要求：本单元直接建立在 [分布式假设、流形假设与表示动机](unit:fnd.ml.representation.distributed-manifold) 的平滑先验与表示定义之上；数学工具需要 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 中的 KL 与互信息定义，以及 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax) 中的 softmax 与温度性质。若对条件期望不熟，可先复习 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning)。

## 先修检查与直觉

把每个表示向量归一化到单位球面 $S^{d-1}$ 上。锚点 $z$ 与正样本 $z^+$ 应该有较大的内积，与负样本 $z_1^-,\dots,z_K^-$ 应该有较小的内积。InfoNCE 把余弦相似度除以温度 $\tau$ 后做 softmax，再对正样本位置取负对数似然：

$$
\ell = -\log\frac{\exp(z^\top z^+/\tau)}{\exp(z^\top z^+/\tau)+\sum_{i=1}^{K}\exp(z^\top z_i^-/\tau)}.
$$

这看起来就是把“$K+1$ 类分类”中的交叉熵搬到了表示空间：模型要在一堆候选里选中正样本，正样本的 logit 是 $z^\top z^+/\tau$，负样本的 logit 是 $z^\top z_i^-/\tau$。**直觉上**，训练会把正样本拉向锚点、把负样本推离锚点；温度 $\tau$ 决定分布的“尖锐程度”，小温度让损失更关注当前最难区分的负样本，大温度则把梯度分散到更多负样本上。

这个直觉有三个重要边界。第一，正样本对来自数据增强，**增强定义了哪些变化应被忽略**；若增强过强（例如把不同类别变成相同视图），正样本会把语义信息抹掉。第二，负样本来自当前数据集，**同属一个语义类别的样本可能被当成负样本**，称为假负样本（false negative）。第三，互信息下界只说明“候选识别越好，互信息下界越高”，它不保证互信息高必然对应下游有用的语义表示。下面的定义与推导会逐一精确化这些边界。

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="rep-u2-title rep-u2-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rep-u2-title">对比学习的几何与批量相似度矩阵</title>
<desc id="rep-u2-desc">左图在单位圆上画出锚点、正样本与两个负样本：绿色箭头拉近正样本，橙色箭头推远负样本；右图是二倍批量视图的相似度矩阵，对角线附近的正样本对为绿色，其余视图为负样本，矩阵规模随批量平方增长。</desc>
<defs>
<marker id="rep-u2-pull" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker>
<marker id="rep-u2-push" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#a1552f"/></marker>
</defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="16" y="18" width="330" height="200" rx="8" fill="#f7f9fb" stroke="#c8d3dd"/>
<text x="181" y="38" text-anchor="middle" font-size="13">单位球面上的正负样本</text>
<circle cx="180" cy="128" r="72" fill="none" stroke="#b9c6d2" stroke-width="1.5"/>
<line x1="180" y1="128" x2="243" y2="92" stroke="#3b5b7a" stroke-width="2"/>
<circle cx="243" cy="92" r="5" fill="#3b5b7a"/>
<text x="252" y="86" fill="#3b5b7a">锚点 z</text>
<line x1="180" y1="128" x2="226" y2="77" stroke="#057465" stroke-width="2"/>
<circle cx="226" cy="77" r="5" fill="#057465"/>
<text x="205" y="64" fill="#057465">正样本 z⁺</text>
<line x1="180" y1="128" x2="112" y2="90" stroke="#a1552f" stroke-width="1.5" stroke-dasharray="4 3"/>
<circle cx="112" cy="90" r="5" fill="#a1552f"/>
<text x="54" y="82" fill="#a1552f">负样本 z₁⁻</text>
<line x1="180" y1="128" x2="150" y2="194" stroke="#a1552f" stroke-width="1.5" stroke-dasharray="4 3"/>
<circle cx="150" cy="194" r="5" fill="#a1552f"/>
<text x="108" y="212" fill="#a1552f">负样本 z₂⁻</text>
<path d="M205 105 Q 218 92, 232 88" fill="none" stroke="#057465" stroke-width="1.8" marker-end="url(#rep-u2-pull)"/>
<path d="M160 116 Q 130 98, 118 96" fill="none" stroke="#a1552f" stroke-width="1.8" marker-end="url(#rep-u2-push)"/>
<path d="M166 142 Q 152 170, 146 184" fill="none" stroke="#a1552f" stroke-width="1.8" marker-end="url(#rep-u2-push)"/>
<text x="181" y="236" text-anchor="middle" fill="#586779">InfoNCE：候选集合上对正样本做 softmax</text>
<rect x="370" y="18" width="374" height="200" rx="8" fill="#f7f9fb" stroke="#c8d3dd"/>
<text x="557" y="38" text-anchor="middle" font-size="13">批内相似度矩阵（2B × 2B）</text>
<g stroke="#d5dde5" stroke-width="1">
<rect x="434" y="54" width="58" height="58" fill="#e4efe9" stroke="#057465" stroke-width="1.5"/>
<rect x="492" y="54" width="58" height="58" fill="#f3ede6"/>
<rect x="550" y="54" width="58" height="58" fill="#e4efe9" stroke="#057465" stroke-width="1.5"/>
<rect x="608" y="54" width="58" height="58" fill="#f3ede6"/>
<rect x="434" y="112" width="58" height="58" fill="#f3ede6"/>
<rect x="492" y="112" width="58" height="58" fill="#e4efe9" stroke="#057465" stroke-width="1.5"/>
<rect x="550" y="112" width="58" height="58" fill="#f3ede6"/>
<rect x="608" y="112" width="58" height="58" fill="#e4efe9" stroke="#057465" stroke-width="1.5"/>
</g>
<text x="463" y="89" text-anchor="middle" fill="#057465" font-size="11">正</text>
<text x="521" y="89" text-anchor="middle" fill="#8a6a2f" font-size="11">负</text>
<text x="579" y="89" text-anchor="middle" fill="#057465" font-size="11">正</text>
<text x="637" y="89" text-anchor="middle" fill="#8a6a2f" font-size="11">负</text>
<text x="463" y="147" text-anchor="middle" fill="#8a6a2f" font-size="11">负</text>
<text x="521" y="147" text-anchor="middle" fill="#057465" font-size="11">正</text>
<text x="579" y="147" text-anchor="middle" fill="#8a6a2f" font-size="11">负</text>
<text x="637" y="147" text-anchor="middle" fill="#057465" font-size="11">正</text>
<text x="557" y="196" text-anchor="middle" fill="#586779">批量翻倍则候选数翻倍，矩阵规模按 B² 增长</text>
<text x="557" y="214" text-anchor="middle" fill="#586779">SimCLR：同批其他视图为负；MoCo：历史队列为负</text>
</g>
</svg>
<figcaption>

图 1：左：对比学习在单位球面上拉近正样本、推远负样本；右：SimCLR 的批内对比把所有其他视图当作候选负样本，负样本数量随批量增长，但相似度矩阵与显存代价按 $B^2$ 增长。MoCo 用队列提供候选，避免把负样本数量与当前批量绑定。

</figcaption>
</figure>

## 严格定义、符号与假设

**定义（增强与正样本对）。** 设输入空间 $\mathcal{X}$，数据分布 $p_{\text{data}}$。数据增强是随机变换族 $\mathcal{T}$，对同一输入 $x\sim p_{\text{data}}$ 独立采样 $x_1=t_1(x)$、$x_2=t_2(x)$，$t_1,t_2\sim\mathcal{T}$。正样本对分布记为 $p_{\text{pos}}(x,x^+)=\mathbb{E}_{x\sim p_{\text{data}},t,t'\sim\mathcal{T}}[\delta(x,t(x))\delta(x^+,t'(x))]$。关键在于：**正样本对共享同一个底层实例 $x$**，对比学习默认实例级语义在增强下不变。

**定义（编码器、投影头与归一化）。** 编码器 $f_\theta:\mathcal{X}\to\mathbb{R}^{h}$ 输出表示 $h$；投影头 $g_\phi:\mathbb{R}^{h}\to\mathbb{R}^{d'}$ 是通常带一层非线性隐层的 MLP；最终对比向量

$$
z=\frac{g_\phi(f_\theta(x))}{\|g_\phi(f_\theta(x))\|_2}.
$$

下游评估通常使用 $h=f_\theta(x)$ 或 $f_\theta$ 中间层，而不是投影输出 $z$。SimCLR 的经验观察是：在投影头输出上做对比训练效果更好，但用投影前的 $h$ 做线性评估更好（[Chen et al., 2020](source:chen-2020-simclr)）。因此“训练头”和“表示”要分开思考，不能默认 $z$ 就是最终表示。

**定义（InfoNCE 损失）。** 给定锚点 $z$、正样本 $z^+$ 与 $K$ 个负样本 $\{z_i^-\}_{i=1}^K$，取相似度 $s(u,v)=u^\top v$（在单位球面上等于余弦相似度），温度 $\tau>0$，定义单方向 InfoNCE：

$$
\ell_{\mathrm{InfoNCE}}(z,z^+;\{z_i^-\})
=-\log\frac{\exp(s(z,z^+)/\tau)}
{\exp(s(z,z^+)/\tau)+\sum_{i=1}^{K}\exp(s(z,z_i^-)/\tau)}.
$$

对两个方向对称化（用 $z^+$ 作锚点再算一次）得到常见的对称损失。设负样本独立同分布于 $p_{\text{data}}$ 的增强视图，则上式是在 $K+1$ 个候选中识别正样本的交叉熵。**假设**：负样本与正样本来自不同实例；相似度有界（归一化后 $s\in[-1,1]$）；温度固定或按调度变化。若同一实例的多个语义等价视图都可能出现在候选中，假设被破坏。

**定义（SimCLR 的 NT-Xent 损失）。** 对一个含 $B$ 个原始样本的 batch，每个样本生成两个视图，得到 $2B$ 个表示 $z_1,\dots,z_{2B}$。令 $j(i)$ 为与视图 $i$ 来自同一原始样本的另一个视图（例如 $j(i)=i+B$ 或 $i-B$）。SimCLR 对每个锚点排除自身，在所有 $2B-1$ 个其他视图上做 softmax：

$$
\mathcal{L}_{\mathrm{NT\text{-}Xent}}
=-\frac{1}{2B}\sum_{i=1}^{2B}
\log\frac{\exp(s(z_i,z_{j(i)})/\tau)}
{\sum_{k=1}^{2B}\mathbf{1}_{k\ne i}\exp(s(z_i,z_k)/\tau)}.
$$

这里正样本有 1 个，负样本有 $2B-2$ 个；同一原始样本的另一个视图不出现在负样本集合中（它被单独放在分子）。注意该损失是**实例判别**：同一批里的其他样本即使语义相同，也全部作为负样本。

**定义（MoCo 的队列与动量编码器）。** MoCo 维护一个大小为 $K$ 的键队列 $Q=\{k_1,\dots,k_K\}$ 和一个动量更新的键编码器 $f_{k}$。对当前 batch 的查询 $x_q$ 与正样本键 $x_k^+$：

$$
q=f_q(x_q),\qquad k^+=f_k(x_k^+),\qquad
\mathcal{L}_q=-\log\frac{\exp(q^\top k^+/\tau)}
{\exp(q^\top k^+/\tau)+\sum_{i=1}^{K}\exp(q^\top k_i/\tau)},
$$

键编码器参数按 $\theta_k\leftarrow m\theta_k+(1-m)\theta_q$ 更新，$m\in[0,1)$ 是动量系数，原文取 $m=0.999$、队列 $K=65536$（[He et al., 2020](source:he-2020-moco)）。当前 batch 的新键入队，最旧的键出队；队列中的键不回传梯度。**假设**：队列足够长以近似从数据分布采样；动量更新使跨时间步的键表示保持在同一坐标系；若队列过短或动量过小，负样本表示陈旧且与当前查询分布错位。

**温度与负样本数量的形式角色。** 记 logits 为 $a_j=s_j/\tau$，其中 $j=0$ 为正样本。温度 $\tau$ 同时缩放正负 logits，因此只改变 softmax 的尖锐程度，不改变相似度排序；梯度对相似度的缩放是 $1/\tau$，这是温度影响优化动力学的直接来源。负样本数量 $K$ 决定候选集合大小与 softmax 分母的估计方差；在 InfoNCE 与互信息的关系中，$K$ 还通过 $\log K$ 进入下界。

## 推导与机制

### 1. InfoNCE 的 softmax 梯度与几何解释

令 $a_j=s_j/\tau$（$j=0$ 为正样本，$j=1,\dots,K$ 为负样本），$p_j=e^{a_j}/\sum_{l=0}^{K}e^{a_l}$，则 $\ell=-\log p_0=\log\sum_l e^{a_l}-a_0$。对任意 $j$ 求导：

$$
\frac{\partial \ell}{\partial a_j}=p_j-\mathbf{1}_{j=0},
\qquad
\frac{\partial \ell}{\partial s_j}=\frac{1}{\tau}\left(p_j-\mathbf{1}_{j=0}\right).
$$

因此梯度只通过概率分布 $p$ 起作用：正样本相似度上升时，$-\frac{1}{\tau}(1-p_0)<0$，损失下降；每个负样本相似度上升时，梯度为 $+\frac{1}{\tau}p_j>0$，损失上升。**越“难”的负样本（与锚点相似度越高）占据越大的 $p_j$，得到越大的排斥梯度**；容易的负样本 $p_j\approx0$，梯度几乎为零。$1/\tau$ 整体放大梯度，这就是小温度更敏感、也更容易受噪声负样本影响的原因。

若 $z$ 与候选都归一化，且把候选视为固定向量，对锚点 $z$ 的梯度是

$$
\frac{\partial\ell}{\partial z}
=\frac{1}{\tau}\left(\sum_{j=0}^{K}p_j z_j-z_+\right)
=\frac{1}{\tau}\left(\sum_{j=1}^{K}p_j z_j-(1-p_0)z_+\right),
\qquad z_+=z_0.
$$

在球面约束下应把该梯度投影到切空间 $g-(g^\top z)z$ 后再做梯度下降。这个表达式清楚显示：锚点被拉向正样本与负样本的加权差；若负样本与正样本方向接近，权重会集中在这些负样本上，锚点可能为了分离它们而牺牲与正样本的绝对相似度。这也解释了为什么假负样本会扭曲几何：它们把本应靠近的同类样本用力推开。

### 2. InfoNCE 与互信息下界

固定锚点 $x$，令总候选数为 $K$（与定义中“$K$ 个负样本”的记号相差 1；下文手算按总候选数计算）：从联合分布采样 $y_1\sim p(y\mid x)$ 作为正样本，从边缘分布 $p(y)$ 独立采 $K-1$ 个负样本 $y_2,\dots,y_K$。考虑候选集合 $\mathcal{Y}_K=\{y_1,\dots,y_K\}$ 上的候选变量 $Y$（候选索引），并假设边缘在该集合上均匀 $p(y)=1/K$（常见推导设定；非均匀时把 $\log K$ 换成 $\mathbb{E}[-\log p(Y)]$）。任意 critic 给出归一化分布

$$
q(y\mid x)=\frac{\exp(s(x,y)/\tau)}{\sum_{y'\in\mathcal{Y}_K}\exp(s(x,y')/\tau)}.
$$

InfoNCE 正是 $L=-\mathbb{E}[\log q(y_1\mid x)]$。用 KL 非负性：

$$
\mathrm{KL}\big(p(\cdot\mid x)\,\|\,q(\cdot\mid x)\big)
=\mathbb{E}_{p}\left[\log p(Y\mid x)-\log q(Y\mid x)\right]\ge0.
$$

于是

$$
\mathbb{E}[\log p(Y\mid x)]\ge \mathbb{E}[\log q(Y\mid x)]=-L.
$$

而互信息满足

$$
I(X;Y)=\mathbb{E}\left[\log\frac{p(Y\mid X)}{p(Y)}\right]
=\mathbb{E}[\log p(Y\mid X)]+\log K
\ge \log K-L.
$$

即

$$
I(X;Y)\ \ge\ \log K-L_{\mathrm{InfoNCE}}.
$$

这个推导要求：$p(y)=1/K$ 在候选集合上成立、正负样本按上述分布独立采样、critic 输出在候选集合上归一化。若 $q$ 能逼近 $p(y\mid x)/p(y)$，KL 项趋于零，下界趋紧；若 $q$（例如线性内积 critic）表达力不足，下界可以很松。特别地，**下界不是表示质量的保证**：把增强中的随机噪声编码得更好可以提高互信息估计，却不一定提升下游语义；反之，忽略任务无关变化（如旋转）的表示可能互信息较低但更有用。互信息只是“候选可区分性”的度量，不能替代对不变性与任务充分性的设计。

### 3. 温度、负样本数量与批量大小如何改变优化

由梯度公式，温度 $\tau$ 改变的是 logits 的尺度和梯度的 $1/\tau$ 因子，同时改变 $p_j$ 的集中程度。极端地：

- $\tau\to0^+$：若正样本 logit 不是严格最大，$p_0\to0$，损失趋于无穷；若正样本最大，$p_0\to1$，损失趋于零。梯度几乎只落在与正样本最接近的负样本上，训练对假负样本与噪声极其敏感，且饱和导致不稳定。
- $\tau$ 较大：softmax 接近均匀，$p_j\approx1/(K+1)$，所有负样本都获得相近的排斥梯度，正样本的梯度被稀释，表示趋向均匀但判别性弱；损失下降慢。

负样本数量 $K$ 增加时，softmax 分母有更多项，$p_0$ 通常下降；若新负样本大部分是容易负样本，它们贡献很小但增加方差与计算。互信息下界随 $\log K$ 增长，但这是**下界上限的增长**，不等于实际学到的互信息一定增长；同时 $K$ 增大使假负样本概率上升，候选集合内语义冲突变多。SimCLR 用 batch 内所有其他视图作负样本，负样本数随 batch 线性增长但相似度矩阵代价按 $B^2$ 增长；MoCo 用队列把 $K$ 与 batch 解耦，代价是键表示有滞后，需动量编码器维持一致性。批量大小还通过批归一化、梯度方差、优化步数与学习率共同影响结果，所以“把 batch 调大就更好”只是一个在特定配置下的经验趋势，不是目标函数的单调性质。

### 4. 为什么投影头有用、为什么它又可能误导

SimCLR 在编码器 $f$ 后加非线性投影头 $g$，并在损失下降阶段用 $g(f(x))$，下游用 $f(x)$。从优化角度，投影头允许编码器输出保留与任务相关工作更多的信息，而把对比目标所需的“实例判别”变换交给 $g$；从几何角度，$g$ 可以把一部分与增强相关但下游有用的信息从对比空间中分离，使 $f$ 不必为了满足实例判别而丢弃它们。SimCLR 的实验比较了恒等头、线性头和非线性 MLP 头，报告非线性投影头配合下游用 $h$ 的效果最好（[Chen et al., 2020](source:chen-2020-simclr)）。这是**经验证据**：它依赖数据、架构与下游任务，并非“任意非线性头必然更好”。在做评估时若把 $z$ 当最终表示，可能系统性低估编码器 $h$ 的质量，或把投影头训练的便利误认为表示本身更好。

## 算法流程与复杂度

### SimCLR 风格的批内对比训练

```text
输入: 数据批 X = {x_1..x_B}, 增强族 T, 编码器 f_θ, 投影头 g_φ, 温度 τ
输出: 更新后的参数 θ, φ 与损失
1. 对每个 x_i 独立采两个增强视图 x_i^(1), x_i^(2) ~ T(·|x_i)
2. 拼接 2B 个视图: X̃ = [x_1^(1),...,x_B^(1), x_1^(2),...,x_B^(2)]
3. 前向: H = f_θ(X̃)  (2B×h);  Z = normalize(g_φ(H))  (2B×d')
4. 相似度矩阵 S = Z Z^T / τ                      # 2B×2B，O(B² d')
5. 对每个 i: j = i+B (i≤B) 或 i-B (i>B);
      mask 自身 i; 对第 i 行做 logsumexp，得分 loss_i = -log exp(S[i,j]) / Σ_{k≠i} exp(S[i,k])
6. L = mean_i loss_i; 反向传播更新 θ, φ
```

### MoCo 风格的队列对比训练

```text
输入: 查询批 X, 查询编码器 f_q, 键编码器 f_k (动量), 队列 Q ∈ R^{K×d}, 动量 m
输出: 更新后的 f_q, f_k, 队列
1. 对 X 做两个增强视图: x_q, x_k^+; q = normalize(f_q(x_q)), k⁺ = normalize(f_k(x_k^+))  # k 不回传梯度
2. logits = q · k⁺ / τ;  neg_logits = q · Q^T / τ   # K 个历史键
3. L = -log softmax([logits, neg_logits])[0]; 反向传播只更新 f_q
4. θ_k ← m θ_k + (1-m) θ_q
5. 将当前 k 推入队列，弹出最旧的 K 个之外的元素；保持队列长度 K
```

| 方法 | 正样本构造 | 负样本来源 | batch 依赖 | 一致性/新鲜度机制 | 主要复杂度 |
| --- | --- | --- | --- | --- | --- |
| SimCLR | 同一样本两种增强 | 同 batch 的 $2B-2$ 个其他视图 | 强：负样本数与 $B$ 一起增长 | 同一编码器同步更新，无滞后 | 前向 $O(B\,C_f)$；相似度 $O(B^2 d)$ 时间、$O(B^2)$ 内存 |
| MoCo | 同一样本两种增强 | 队列中的 $K$ 个历史键 | 解耦：可用小 batch 维持大 $K$ | 动量键编码器 + 先进先出队列 | 查询前向与 $O(Kd)$ 相似度；键编码前向无梯度；队列 $O(Kd)$ 内存 |
| ANCE / 稠密检索 | query 与其正文档（或反完形填空） | 异步索引中近邻文档、困难负样本 | 中：依赖索引与刷新周期 | 定期刷新 ANN 索引 | 构造索引 $O(Nd)$ 级，训练需 ANN 检索与刷新 |
| 有监督对比 | 同标签样本视为正 | 不同标签样本为负 | 取决于 batch 类别组成 | 多正样本加权；需标签 | 同 SimCLR 的 $O(B^2 d)$，但正样本分布依赖类别与采样 |

以数值说明规模：SimCLR 原文使用 $B=4096$ 的 batch，即 $2B=8192$ 个视图，批内相似度矩阵有 $8192^2\approx6.7\times10^7$ 项；仅 fp32 logits 就约 $256$ MiB，反向传播还需保存中间量。MoCo 取 $K=65536$、$d'=128$ 时，队列存储为 $65536\times128\times4=32$ MiB，远小于把同数量负样本放入一个可反传 batch 的代价；代价是每步多一次键编码器前向与队列维护，且队列中最旧的键年龄约为 $K/B$ 步、平均年龄约为 $K/(2B)$ 步。

## 手算示例

### 示例 1：一个锚点、一个正样本、两个负样本

取归一化向量：

$$
z=(1,0),\quad z^+=(0.8,0.6),\quad z_1^-=(0.6,0.8),\quad z_2^-=(0,1),
$$

则相似度为 $s_+ = 0.8$、$s_1^- = 0.6$、$s_2^- = 0.0$。先取 $\tau=0.5$，logits 为 $1.6,1.2,0$：

$$
e^{1.6}\approx4.9530,\quad e^{1.2}\approx3.3201,\quad e^0=1,
$$

分母为 $9.2731$，所以 $p_+ = 4.9530/9.2731\approx0.5341$，损失

$$
\ell=-\log(0.5341)\approx0.6271.
$$

对相似度的梯度为 $\partial\ell/\partial s_j = (p_j-\mathbf{1}_{j=+})/\tau$：

$$
\frac{\partial\ell}{\partial s_+}\approx-0.9317,\quad
\frac{\partial\ell}{\partial s_1^-}\approx0.7161,\quad
\frac{\partial\ell}{\partial s_2^-}\approx0.2157.
$$

负样本 1 与正样本接近（$0.6$ vs $0.8$），其排斥梯度约为负样本 2 的 $3.3$ 倍。

再取 $\tau=0.1$，logits 为 $8,6,0$：

$$
e^8\approx2980.96,\quad e^6\approx403.43,\quad e^0=1,
$$

分母 $3385.39$，$p_+\approx0.8805$，$\ell\approx0.1272$，正样本梯度 $-1.1946$、负样本梯度 $1.1917$ 与 $0.0030$。结果汇总：

| 温度 $\tau$ | logits $(s_+/\tau,s_1^-/\tau,s_2^-/\tau)$ | $p_+$ | InfoNCE 损失 | $\partial\ell/\partial s_+$ | $\partial\ell/\partial s_1^-$ | $\partial\ell/\partial s_2^-$ |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 0.5 | $(1.6,1.2,0)$ | 0.5341 | 0.6271 | $-0.9317$ | 0.7161 | 0.2157 |
| 0.1 | $(8,6,0)$ | 0.8805 | 0.1272 | $-1.1946$ | 1.1917 | 0.0030 |

温度降低使正样本概率更接近 1、损失更小（因为在此例中正样本已是最相似候选），同时梯度整体放大约 $1/\tau$，并把几乎全部排斥力集中到唯一接近正样本的困难负样本上。若正样本不是最相似候选，小温度会使损失迅速增大并产生饱和/不稳定，这说明温度必须与任务难度和假负样本比例一起调。

### 示例 2：互信息下界

继续取 $\tau=0.5$ 的例，$K=2$ 个负样本、总候选数 $K+1=3$。若候选边缘均匀，则

$$
I(X;Y)\ge \log 3-\ell =1.0986-0.6271\approx0.4715\ \text{nat}.
$$

在 $\tau=0.1$ 时下界为 $1.0986-0.1272\approx0.9714\ \text{nat}$。注意总候选数仍是 3，所以下界不可能超过 $\log3$；如果把负样本数增加到 $K=19$（总候选 20），即使损失不变，仅 $\log K$ 常数项也会变化。这个数字不是“真实互信息”，而是一个依赖候选集大小、critic 与温度的变分下界；不能用它直接比较不同负样本数或不同数据集的表示质量。

### 示例 3：为什么投影头输出不等于下游表示

设编码器输出 $h=(h_{\text{sem}},h_{\text{nuis}})$，其中 $h_{\text{sem}}$ 对下游分类有用，$h_{\text{nuis}}$ 是增强不变的实例噪声但下游无关。若投影头 $g$ 把 $h$ 压成只保留 $h_{\text{nuis}}$ 的一维 $z$，对比损失在“实例判别”上可能很低（因为同一实例的噪声一致、不同实例噪声不同），但把 $z$ 用于下游分类会丢失 $h_{\text{sem}}$。反之，用 $h$ 做线性探测能保留语义。这个构造不是 SimCLR 的定理，而是说明**对比目标的实例判别最优解不一定等于下游语义最优解**；投影头提供了解耦两者自由度的机制，但实际保留/丢弃什么信息取决于数据与增强。

## 对比、变体与权衡

| 设计维度 | 小温度 / 少负样本 | 大温度 / 多负样本 | 选择依据 |
| --- | --- | --- | --- |
| 损失尖锐度 | 尖锐，接近 hard max | 平滑，梯度分散 | 任务边界清晰、噪声低时可用小温度；噪声大或假负样本多时需较大温度 |
| 梯度尺度 | 约 $1/\tau$ 放大，易不稳定 | 梯度较温和 | 需与学习率、优化器、混合精度共同调节 |
| 困难负样本权重 | 极高，受假负样本影响大 | 较均匀 | 检索/细粒度任务需要困难负样本但需去噪；可用 ANCE 式挖掘与去偏 |
| 候选集合覆盖 | 方差大，$K$ 小下界低 | 覆盖更好但计算与内存增大 | 用队列/分块/跨 batch 维持候选多样性，监控队列年龄 |
| 代表性实现 | 小批量、MoCo 队列、分类任务 | SimCLR 大批量、图文对比 | 受显存、数据模态、是否需要解耦负样本数限制 |

| 方法 | 核心思想 | 优点 | 代价与失效条件 |
| --- | --- | --- | --- |
| SimCLR | 同实例两种增强，批内其他视图作负样本，非线性投影头 | 结构简单、无额外队列、强增强组合与大批量下表现强 | 依赖大批量（如 4096）与长训练；相似度矩阵 $O(B^2)$；假负样本随 batch 增多 |
| MoCo | 动量键编码器 + 大小 $K$ 队列，查询与键不同参数 | 负样本数与 batch 解耦；小批量可用 | 队列滞后；动量与温度敏感；队列内存 $O(Kd)$；键分布漂移 |
| ANCE / 稠密检索对比 | 用异步 ANN 索引挖掘困难负样本 | 面向检索、负样本更“难” | 索引与训练耦合、刷新成本高；假负样本与索引偏差 |
| 成对 sigmoid（CLIP/SigLIP 路线） | 对每个图文对独立做二分类，不跨候选归一化 | 避免全局 softmax 的大 batch 依赖；易并行 | 平衡正负比例与温度偏置需调节；缺少候选间竞争；见 [跨模态对齐](topic:core.mm.alignment) |

为什么选 A 而不是 B：如果显存充足且数据增强定义清晰、目标任务接近实例判别，SimCLR 式的简单大批量方案实现成本最低；如果 batch 受限（小批量、多模态、检索索引），MoCo 式队列或负样本采样更合适，但要接受滞后与额外编码器。对于图文/跨模态匹配，sigmoid 成对目标在大规模噪声数据上更能解耦批量大小，但其理论性质与 InfoNCE 不同，应参考 [对比学习与跨模态对齐](topic:core.mm.alignment) 中的专用讨论。

## 成立条件、反例、误区与局限

1. **“InfoNCE 就是互信息，损失小就表示互信息大。”** 下界 $I\ge\log K-L$ 依赖候选集均匀、正负样本按分布采样、critic 归一化等假设；$K$ 有限时存在 $\log K$ 上限与变分间隙。互信息本身也不衡量语义有用性：增强噪声、高频纹理都可能提高可区分性。把损失值跨不同 $K$、不同 batch 直接比较没有意义。
2. **“SimCLR 成功只因强增强和超大 batch。”** 强增强组合（尤其是 random crop 与 color distortion 的组合）、非线性投影头、长训练、温度与优化器共同作用；“只做 crop”可能让模型学会利用颜色直方图等捷径，而颜色失真迫使模型关注形状与结构。大批量提供更多负样本，但也带来假负样本、显存与批归一化统计变化；它不是充分条件。
3. **“负样本越多越好。”** 负样本增加会改变 softmax 分母、提高假负样本概率、增加显存与通信；对非常容易的负样本，梯度 $p_j/\tau$ 接近零，收益递减。队列中过旧的键与当前表示不一致，若动量过小或队列过长，会引入偏差。困难负样本（ANCE）能提升检索，但需要去偏与刷新机制。
4. **“投影头输出就是最佳下游表示。”** SimCLR 明确报告投影前表示 $h$ 在线性评估上优于投影输出 $z$；投影头是为了让对比目标更好优化，不是语义信息的保证。直接把 $z$ 用于所有下游任务可能损失信息，反之在对比训练中使用恒等头也可能降低质量。
5. **“温度越低越好。”** 小温度放大梯度、聚焦困难负样本，但在正样本不是最相似、存在假负样本或标签噪声时会放大错误信号并导致数值不稳定；$\tau\to0$ 的极限损失是硬 max，不可导且饱和。温度与学习率、batch、负样本数耦合。
6. **“正样本一定语义相同。”** 增强若过强（如极端裁剪到无意义纹理、随机换色覆盖关键线索、跨模态配对噪声），正样本分布会偏离真实语义；对比学习学到的是**增强定义下的不变量**，而不是“客观语义”。这一点在多模态噪声配对（如 ALIGN 的噪声 alt-text）与医学影像中尤其重要。
7. **“对比损失下降就代表没有坍缩。”** 常数表示或所有表示落在同一方向时，所有相似度相等，InfoNCE 损失为 $\log(K+1)$（归一时），并非零但可能被误读；需要结合对齐、均匀性、有效秩与下游探测诊断（见 [对齐-均匀性、坍塌与无负样本方法](unit:fnd.ml.representation.alignment-collapse)）。
8. **“对比学习天然适合所有模态。”** 图像有成熟的增强族，文本的增强（同义替换、回译、裁剪）与语音的增强会改变语义；正样本定义需要领域知识。检索与多模态中的正样本常常是弱标签或噪声对，假负样本与配对噪声会主导学习。

## 前沿与开放问题

- **sigmoid 成对对比与多语言视觉编码**：SigLIP 2 延续成对 sigmoid 对比路线，报告了多语言语义理解、定位与稠密特征的改进（[Tschannen et al., 2025](source:siglip2-2025)，arXiv 预印本）。它提示 softmax 归一化并非唯一选择：成对二分类避免跨候选归一化，从而缓解超大 batch 依赖；但在候选竞争、负样本采样与校准上的性质与 InfoNCE 不同，具体增益仍受数据配比、模型规模与评测集影响。
- **非对比式潜在预测**：V-JEPA 2 以视频自监督的潜在预测学习表示，不使用显式负样本，并把表示用于理解、预测与规划（[Assran et al., 2025](source:vjepa2-2025)，arXiv 预印本）。这条路线把问题从“如何选负样本”转为“如何防止预测目标坍塌”，其跨域迁移、规划可靠性与评测仍是开放问题。
- **检索嵌入中的上下文与负样本**：Late Chunking 先对长文档编码再做池化形成块嵌入，说明分块与上下文会改变检索表示的语义（[Günther et al., 2024](source:late-chunking-2024)，arXiv 预印本）。在长文档检索中，正负样本、分块策略与假负样本的定义都依赖上下文，如何做无偏对比训练仍无定论。
- **开放问题**：负样本分布的偏差与去偏、超大候选集下的高效训练、hard negative 的可靠挖掘、跨模态噪声配对下的正样本修正、sigmoid 与 softmax 目标的理论关系、以及如何把对比表示的质量与下游因果效用对应起来，都是当前研究热点。

## 自测与面试追问

1. **推导题**：写出 InfoNCE 对相似度 $s_j$ 的梯度，并解释为什么困难负样本得到更大的排斥力，以及温度 $\tau$ 的作用。  
   *要点*：$p_j=e^{s_j/\tau}/\sum_l e^{s_l/\tau}$，$\partial\ell/\partial s_j=(p_j-\mathbf{1}_{j=+})/\tau$；$p_j$ 随 $s_j$ 增大，故困难负样本 $p_j$ 大；$1/\tau$ 缩放整体梯度并改变 $p_j$ 的集中程度。
2. **推导题**：在什么假设下可以证明 $I(X;Y)\ge\log K-L_{\mathrm{InfoNCE}}$？如果负样本不是从边缘分布采样，会怎样？  
   *要点*：候选集合上有 $K$ 个候选、边缘均匀、正样本来自 $p(y|x)$、负样本独立来自 $p(y)$、critic 在候选上归一化；用 KL 非负性得到 $E\log p(Y|x)\ge-E\log q(Y|x)$。若负样本分布不同，下界变为基于该采样分布的变分界，不能直接解释为真实互信息下界。
3. **计算题**：锚点与正样本相似度 $0.6$，与两个负样本相似度分别为 $0.4$ 和 $-0.2$，$\tau=0.5$。计算损失、正样本概率与三个梯度。  
   *要点*：logits 为 $1.2,0.8,-0.4$；$e^{1.2}\approx3.3201,e^{0.8}\approx2.2255,e^{-0.4}\approx0.6703$，分母 $6.2159$；$p_+\approx0.5341$，$\ell\approx0.627$（该例 logits 恰好是正文示例整体平移 $-0.4$，所以 softmax 概率与损失相同）；梯度为 $(p_j-\mathbf{1}_{j=+})/0.5$；对比困难负样本 $0.4$ 的梯度显著大于毫不相关的 $-0.2$。
4. **设计题**：显存只允许 batch size 128，但检索任务需要大量负样本。你会选择 SimCLR、MoCo 还是 ANCE 式索引？说明权衡。  
   *要点*：小 batch 下 SimCLR 的批内负样本仅约 254 个，可能不足且相似度矩阵小但仍受限；MoCo 用队列将负样本数提到数万，需动量编码器维持一致性；检索场景可用 ANCE 异步索引挖掘困难负样本，但要注意假负样本、索引刷新成本与训练-服务分布一致性。可组合：MoCo 队列作为基础、受控比例困难负样本。
5. **概念题**：SimCLR 的投影头为什么对下游评估重要？如果直接把投影输出用于线性探测，可能得到什么错误结论？  
   *要点*：投影头是为对比目标优化的非线性变换，投影前表示 $h$ 通常保留更多下游有用信息；直接用 $z$ 评估可能低估编码器 $h$ 的质量，或把投影头对实例判别的有利性误解为语义表示更好。SimCLR 报告的“$h$ 优于 $z$”是经验观察，需在自己的数据上验证。
6. **面试追问**：为什么 InfoNCE 的损失值不能跨不同负样本数直接比较？  
   *要点*：损失含 $\log(K+1)$ 基线，$K$ 变化改变 softmax 分母与随机负样本难度；互信息下界还依赖 $\log K$ 与候选分布。应固定候选构造与温度后比较，或报告对齐/均匀性、下游探测等不依赖 $K$ 的指标。

## 参考资料与覆盖检查

- Ting Chen, Simon Kornblith, Mohammad Norouzi, Geoffrey Hinton, *A Simple Framework for Contrastive Learning of Visual Representations*（ICML 2020）：SimCLR、NT-Xent、增强组合与投影头（[chen-2020-simclr](source:chen-2020-simclr)）。
- Kaiming He, Haoqi Fan, Yuxin Wu, Saining Xie, Ross Girshick, *Momentum Contrast for Unsupervised Visual Representation Learning*（CVPR 2020）：MoCo、队列与动量编码器（[he-2020-moco](source:he-2020-moco)）。
- Ashish Jaiswal, Ashwin Ramesh Babu, Mohammad Zaki Zadeh, Debapriya Banerjee, Fillia Makedon, *A Survey on Contrastive Self-supervised Learning*（2021）：对比自监督方法分类（[jaiswal-2021-ssl-survey](source:jaiswal-2021-ssl-survey)）。
- Xiong et al., *Approximate Nearest Neighbor Negative Contrastive Learning for Dense Text Retrieval*（ICLR 2021）：ANCE 困难负样本与异步索引（[ance-2020](source:ance-2020)）。
- Izacard et al., *Unsupervised Dense Information Retrieval with Contrastive Learning*（TMLR 2022）：Contriever 与无监督稠密检索（[contriever-2021](source:contriever-2021)）。
- Jia et al., *Scaling Up Visual and Vision-Language Representation Learning With Noisy Text Supervision*（ICML 2021）：ALIGN 噪声图文对与规模化对比学习（[align-2021](source:align-2021)）。
- Tschannen et al., *SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features*（arXiv 预印本, 2025）：sigmoid 成对对比与多语言稠密特征（[siglip2-2025](source:siglip2-2025)）。
- Mido Assran et al., *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*（arXiv 预印本, 2025）：非对比式潜在预测（[vjepa2-2025](source:vjepa2-2025)）。
- Günther et al., *Late Chunking: Contextual Chunk Embeddings Using Long-Context Embedding Models*（arXiv 预印本, 2024）：长文档上下文与块嵌入（[late-chunking-2024](source:late-chunking-2024)）。

**覆盖检查。** 本单元覆盖知识要点：① 正/负样本对构造与 InfoNCE 损失——见“定义”“推导 1–2”和手算示例 1–2；② SimCLR 的数据增强组合与投影头——见“定义”“推导 4”和对比表；③ MoCo 的动量编码器与队列机制——见“定义”“算法流程与复杂度”和对比表；④ 温度系数、负样本数量与批量大小影响——见“推导 3”、手算示例 1 和对比表。与相邻单元的边界：word2vec、Skip-gram 负采样、高频词下采样与 PMI 词表示属于 [词表示与分布语义](topic:fnd.nlp.words)（特别是 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)）；对齐-均匀性分解、坍塌与无负样本方法归 [对齐-均匀性、坍塌与无负样本方法](unit:fnd.ml.representation.alignment-collapse)；图文对比与 CLIP/ALIGN/SigLIP 的系统设计归 [对比学习与跨模态对齐](topic:core.mm.alignment)。本单元只讨论 InfoNCE 的一般目标、负样本机制与实现权衡。
