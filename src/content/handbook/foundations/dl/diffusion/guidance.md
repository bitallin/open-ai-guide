---
uid: fnd.dl.diffusion.guidance
kind: unit
title: 条件生成、分类器 Guidance 与 CFG
description: 从条件 score 的贝叶斯分解推导分类器 guidance 与 classifier-free guidance，解释条件 dropout、交叉注意力注入及 guidance scale 的保真度—多样性权衡与评估误区。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

无条件扩散模型从高斯噪声生成“像数据”的样本，但实际应用需要**按条件生成**：给定类别标签生成动物、给定文本提示生成图像、给定掩码生成补全、给定姿态生成人物。条件生成要回答三个不同层面的问题：

1. **概率问题**：条件分布 $p(x\mid c)$ 的 score 与无条件 score 是什么关系？能否只用无条件模型加一个外部打分器实现条件控制？
2. **训练问题**：若同时训练条件与无条件模型，采样时如何组合？条件 dropout 为什么有效？引导强度如何改变目标分布？
3. **架构问题**：时间、类别、文本或几何条件如何注入网络（拼接、自适应归一化、交叉注意力、控制分支）？这些注入方式的表达能力与计算代价如何？

[Classifier-Free Diffusion Guidance](source:cfg-2022) 与 [Dhariwal & Nichol 的分类器引导](source:dhariwal-2021-diffusion) 是两条代表性路线：前者不需要单独训练分类器，靠条件/无条件模型的差构造“隐式分类器”；后者需要额外训练一个含噪分类器并对其求输入梯度。两者都以**牺牲多样性和可能越过数据流形**为代价换取条件一致性，因此正确理解 guidance 的 score 解释、训练目标与 scale 权衡，比记住采样公式更重要。

学完应能：

- 写出条件 score 的贝叶斯分解，区分 $p_t(c\mid x_t)$ 与干净样本上的分类器；
- 推导分类器 guidance 的噪声预测修正公式，说明为什么需要含噪分类器及输入梯度；
- 推导 classifier-free guidance 的训练目标（条件 dropout）与采样插值公式，解释它优化的是哪个分布；
- 描述交叉注意力等条件注入架构的形状、计算复杂度与边界；
- 用 precision/recall、条件一致性、FID 与多样性分析 guidance scale 的权衡，识别常见误区。

先修：[去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score) 中的条件 score 与噪声预测对应、[前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) 的 ELBO 与 $\varepsilon_\theta$ 参数化，以及 [贝叶斯条件化](unit:fnd.math.probability.bayes-conditioning) 中的条件概率与贝叶斯公式。交叉注意力的 Q/K/V 计算本身归 [注意力机制](topic:core.arch.attention)，本单元只解释条件注入的设计与代价。

## 先修与直觉

把条件 $c$ 想成“分类器打分”或“文本提示”。若已知一个能判断 $x_t$ 与 $c$ 匹配程度的分类器 $p(c\mid x_t)$，就可以在生成过程中沿 $\nabla_{x_t}\log p(c\mid x_t)$ 的方向推一把，让样本更像条件描述，这就是**分类器 guidance**。如果没有分类器，可以训练同一个扩散模型同时估计“带条件”和“不带条件”的噪声：两者的差 $\varepsilon_\theta(x_t,t,c)-\varepsilon_\theta(x_t,t,\varnothing)$ 正好对应条件 score 与无条件 score 的差，放大这个差再叠加到无条件预测上，就是 **classifier-free guidance**。

直觉上的权衡是“推力越大越像条件，但样本越不像真实数据”：放大分类器梯度会把样本推离数据流形，推向分类器高概率的极端区域，产生过饱和、重复模式或细节丢失；同时，条件约束收窄了可行区域，所以多样性下降。这个直觉适用于一般 guidance；边界是：条件可能是高维文本、结构化标签或连续控制，分类器可能不可靠，引导也可能与采样器离散化、蒸馏或时间调度交互，不能简单看作“越强越好”。

<figure class="theory-figure">
<svg viewBox="0 0 700 180" role="img" aria-labelledby="guide-cfg-title guide-cfg-desc" xmlns="http://www.w3.org/2000/svg">
<title id="guide-cfg-title">条件注入与 classifier-free guidance 的插值</title>
<desc id="guide-cfg-desc">左侧显示条件标签或文本经嵌入、AdaGN 或交叉注意力注入去噪网络；右侧显示从小引导到强引导，条件分数方向增强而样本分布方差收缩。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="140" y="22" text-anchor="middle" fill="#586779">条件注入路径</text>
<text x="510" y="22" text-anchor="middle" fill="#586779">CFG：条件与无条件 score 的插值</text>
<rect x="24" y="50" width="74" height="40" rx="7" fill="#e8f1f5" stroke="#057465"/><text x="61" y="75" text-anchor="middle">x_t, t</text>
<rect x="24" y="112" width="74" height="40" rx="7" fill="#f5efe5" stroke="#a06a1b"/><text x="61" y="137" text-anchor="middle">条件 c</text>
<rect x="136" y="70" width="88" height="64" rx="7" fill="#eef5f2" stroke="#9bb8ae"/><text x="180" y="97" text-anchor="middle">去噪网络</text><text x="180" y="117" text-anchor="middle">AdaGN / 交叉注意力</text>
<path d="M100 70 L134 88 M100 132 L134 114" stroke="#586779" stroke-width="1.5" marker-end="url(#guide-arrow)"/>
<path d="M226 102 H274" stroke="#586779" stroke-width="1.5" marker-end="url(#guide-arrow)"/>
<text x="252" y="94" text-anchor="middle" fill="#586779">ε_c, ε_u</text>
<rect x="276" y="78" width="96" height="48" rx="7" fill="#eef5f2" stroke="#057465"/><text x="324" y="99" text-anchor="middle">(1+w)ε_c</text><text x="324" y="117" text-anchor="middle">- w ε_u</text>
<line x1="400" y1="102" x2="656" y2="102" stroke="#8aa0b3" stroke-width="1.4" marker-end="url(#guide-arrow)"/>
<text x="410" y="90" text-anchor="middle" fill="#586779">w=0</text><text x="486" y="90" text-anchor="middle" fill="#586779">w=1</text><text x="575" y="90" text-anchor="middle" fill="#586779">w=3</text><text x="650" y="90" text-anchor="middle" fill="#586779">w 增大</text>
<path d="M424 124 C 430 106, 446 106, 452 124 C 458 138, 470 138, 476 124" fill="none" stroke="#057465" stroke-width="1.5"/>
<path d="M534 124 C 538 110, 550 110, 554 124 C 558 134, 568 134, 572 124" fill="none" stroke="#057465" stroke-width="1.5"/>
<path d="M626 124 C 628 114, 638 114, 640 124" fill="none" stroke="#057465" stroke-width="1.5"/>
<text x="540" y="156" text-anchor="middle" fill="#586779">条件一致性增强，分布方差/多样性收缩</text>
</g>
<defs><marker id="guide-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：条件通过嵌入、自适应归一化或交叉注意力进入网络；CFG 用条件与无条件噪声预测的差做插值。$w$ 增大时条件推力增强，但引导后的分布更集中、多样性下降。

</figcaption>
</figure>

## 定义、符号与假设

**条件扩散与条件 score。** 记条件变量 $c$（类别、文本、掩码等），数据联合分布 $q(x_0,c)$。前向加噪只作用于 $x$ 而不作用于 $c$：

$$
q(x_t\mid x_0,c)=\mathcal N\!\left(\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I\right).
$$

记条件边缘 $q_t(x_t\mid c)$ 与联合边缘 $q_t(x_t,c)$，则

$$
q_t(x_t\mid c)=\frac{q_t(x_t,c)}{q(c)}
=\frac{q_t(c\mid x_t)q_t(x_t)}{q(c)}.
$$

对 $x_t$ 取对数梯度（$q(c)$ 与 $x_t$ 无关）：

$$
\nabla_{x_t}\log q_t(x_t\mid c)
=\nabla_{x_t}\log q_t(x_t)
+\nabla_{x_t}\log q_t(c\mid x_t).
$$

这是条件 score 的**贝叶斯分解**。记 $s(x,t)=\nabla\log q_t(x)$、$s(x,t,c)=\nabla\log q_t(x\mid c)$，则

$$
s(x,t,c)=s(x,t)+\nabla_x\log q_t(c\mid x_t).
$$

关键点：这里的 $q_t(c\mid x_t)$ 是**含噪**条件似然（在噪声水平 $t$ 上，$x_t$ 由 $q(\cdot\mid c)$ 加噪得到），不是干净图像上的分类器 $p(c\mid x_0)$。

**分类器 guidance。** 设分类器 $p_\phi(c\mid x_t,t)$ 在含噪样本与时间步上训练，用交叉熵目标

$$
\mathcal L_{\mathrm{cls}}(\phi)
=-\mathbb E_{x_0,c,t,x_t\mid x_0}\big[\log p_\phi(c\mid x_t,t)\big].
$$

用其 score 修正条件 score，并引入引导强度 $s>0$：

$$
s_{\mathrm{guided}}(x_t,t,c)
=s(x_t,t)+s\,\nabla_{x_t}\log p_\phi(c\mid x_t,t).
$$

若分类器与数据条件分布匹配（$p_\phi(c\mid x_t,t)\approx q_t(c\mid x_t)$），$s=1$ 时目标近似真实条件分布 $q_t(x_t\mid c)$；$s>1$ 则强化条件似然。Dhariwal & Nichol 还使用分类器梯度缩放与归一化，以稳定不同时间步的梯度范数。用噪声预测表示：

$$
\varepsilon_{\mathrm{guided}}(x_t,t,c)
=\varepsilon_\theta(x_t,t)
-s\sqrt{1-\bar\alpha_t}\,\nabla_{x_t}\log p_\phi(c\mid x_t,t),
$$

因为 $s_\theta=-\varepsilon_\theta/\sqrt{1-\bar\alpha_t}$，而 $\nabla\log p$ 的转换会多出一个负号（见推导 1）。若用连续时间 SDE，则把 score 替换为 $s_\theta+s\nabla\log p_\phi$ 并保持 $g(t)$ 项。

**Classifier-free guidance（CFG）与条件 dropout。** 训练一个联合模型 $\varepsilon_\theta(x_t,t,c)$，其中 $c=\varnothing$ 表示空条件。训练时以概率 $p_{\mathrm{uncond}}$（Ho & Salimans 使用 $10\%$ 左右，具体随实验）把条件替换为 $\varnothing$，优化

$$
\mathcal L_{\mathrm{CFG}}(\theta)
=\mathbb E_{t,x_0,c,\varepsilon}\left[
\|\varepsilon-\varepsilon_\theta(x_t,t,\tilde c)\|^2
\right],
\qquad
\tilde c=\begin{cases}c,&1-p_{\mathrm{uncond}},\\
\varnothing,&p_{\mathrm{uncond}}.\end{cases}
$$

采样时，计算条件与无条件噪声预测，用引导强度 $w\ge0$（Ho & Salimans 的 $\tilde w$ 约定）构造

$$
\tilde\varepsilon_\theta(x_t,t,c)
=(1+w)\,\varepsilon_\theta(x_t,t,c)
-w\,\varepsilon_\theta(x_t,t,\varnothing)
=\varepsilon_\theta(x_t,t,\varnothing)
+(1+w)\big[\varepsilon_\theta(x_t,t,c)-\varepsilon_\theta(x_t,t,\varnothing)\big].
$$

注意两种常见记号：若把“scale”记作 $s_{\mathrm{cfg}}=1+w$，则公式常写成 $\varepsilon_\varnothing+s_{\mathrm{cfg}}(\varepsilon_c-\varepsilon_\varnothing)$；此时 $s_{\mathrm{cfg}}=1$ 等价于普通条件采样，$s_{\mathrm{cfg}}>1$ 强化条件，$w=0$ 是普通条件模型。本文明确使用 $w$，避免把 $w=0$ 误当作无条件。对应 score 形式为

$$
\tilde s(x_t,t,c)
=s(x_t,t)+(1+w)\,\nabla_x\log q_t(c\mid x_t).
$$

从贝叶斯分解看，CFG 用条件模型与无条件模型的 score 差估计 $\nabla\log q_t(c\mid x_t)$：

$$
\varepsilon_\theta(x_t,t,c)-\varepsilon_\theta(x_t,t,\varnothing)
\approx -\sqrt{1-\bar\alpha_t}\,\nabla_x\log q_t(c\mid x_t).
$$

因此 CFG 不需要显式分类器，但要求同一网络能同时学习条件与无条件 score；条件 dropout 的比例不能太小（学不到好的 $\varnothing$ 分支），也不能太大（条件分支数据变少、条件控制变弱）。

**引导后的分布。** 记 $p_s(x)$ 是 score $s(x)+s_{\mathrm{cond}}\nabla\log q_t(c\mid x)$（或 CFG 相应权重）对应的分布。若引导只在干净数据上用权重 $\gamma$ 作用于条件似然，则

$$
p_\gamma(x)\propto p(x)\,p(c\mid x)^{\gamma},
\qquad
\gamma=1\ \text{恢复条件分布},\quad
\gamma>1\ \text{锐化条件似然}.
$$

在 CFG 中 $\gamma=1+w$。注意 $p_\gamma$ 一般不等于 $p(x\mid c)^{\gamma}$（因为 $p(x)$ 的幂未改变），也不等于任意可解释的“条件温度”；它是一个人为倾斜的分布，质量可能集中在数据流形之外。

**条件注入架构（定义层）。** 设主干网络在时间步 $t$ 计算隐藏特征 $h$。常见方式：

- **相加/拼接**：$h\leftarrow h+\operatorname{Embed}(c,t)$，或把 $c$ 与 $x_t$ 在通道维拼接；计算便宜，但条件表达受限于嵌入维度。
- **自适应归一化（AdaGN/FiLM）**：从 $(c,t)$ 预测缩放与偏移 $(\gamma,\beta)$，对特征做 $h\leftarrow \gamma h+\beta$；常用于类别时间条件，计算量小，适合全局条件。
- **交叉注意力**：把 $h$ 投影为 query，把条件序列（文本 token 或图像描述 token）投影为 key/value，计算 $\operatorname{softmax}(QK^\top/\sqrt d)V$；能建模局部对齐与长条件序列，代价随条件长度 $m$ 与特征长度 $n$ 增长为 $\mathcal O(nm d)$（细节见 [注意力机制](topic:core.arch.attention)）。
- **控制分支/适配器**：在主干旁加一个受空间条件（边缘、深度、姿态）调制的分支再融合；保持主干冻结时可减少训练成本，但引入额外网络与延迟。

## 推导：从贝叶斯分解到 CFG 采样

### 1. 分类器 guidance 的噪声预测修正

由噪声预测与 score 的关系（见 [score 单元](unit:fnd.dl.diffusion.score)）：

$$
s_\theta(x_t,t)=-\frac{\varepsilon_\theta(x_t,t)}{\sqrt{1-\bar\alpha_t}}.
$$

条件 score 的贝叶斯分解给出

$$
s_{\mathrm{cond}}(x_t,t,c)
=s_\theta(x_t,t)+s\,\nabla_{x_t}\log p_\phi(c\mid x_t,t).
$$

等式两边同乘 $-\sqrt{1-\bar\alpha_t}$：

$$
-\sqrt{1-\bar\alpha_t}\,s_{\mathrm{cond}}
=\varepsilon_\theta(x_t,t)
-s\sqrt{1-\bar\alpha_t}\,\nabla_{x_t}\log p_\phi(c\mid x_t,t)
=:\varepsilon_{\mathrm{guided}}.
$$

左端正好是“引导后的噪声预测”定义，因为 $s_{\mathrm{cond}}=-\varepsilon_{\mathrm{guided}}/\sqrt{1-\bar\alpha_t}$。这就是分类器 guidance 的更新公式。推导用到三个假设：第一，噪声预测与 score 的等价在最优模型与正确缩放下成立；第二，分类器必须是在含噪 $x_t$、同一时间步 $t$ 上训练的 $p_\phi(c\mid x_t,t)$，而不是干净分类器 $p_\phi(c\mid x_0)$；第三，$\nabla_{x_t}\log p_\phi$ 必须对输入求梯度（而不是对参数求梯度），这要求采样时保留分类器的反向计算图，代价和显存显著增加。对干净分类器直接求 $\nabla_{x_t}$ 会因 $x_t$ 含噪程度低估或高估条件似然，且 $t$ 大时噪声主导，分类器更易失效。

若分类器没有在不同噪声水平上训练，高噪声时间步的条件似然估计会失真，guidance 可能退化甚至指错方向；Dhariwal & Nichol 的做法是在多个噪声水平上训练含噪分类器，再用于引导采样（[Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion)）。

### 2. CFG 的训练目标与条件 dropout 的统计含义

定义条件损失与无条件损失：

$$
\mathcal L_c(\theta)=\mathbb E_{t,x_0,c,\varepsilon}
\|\varepsilon-\varepsilon_\theta(x_t,t,c)\|^2,\qquad
\mathcal L_\varnothing(\theta)=\mathbb E_{t,x_0,\varepsilon}
\|\varepsilon-\varepsilon_\theta(x_t,t,\varnothing)\|^2.
$$

实际目标 $\mathcal L_{\mathrm{CFG}}=(1-p_{\mathrm{uncond}})\mathcal L_c+p_{\mathrm{uncond}}\mathcal L_\varnothing$（这里按条件样本比例加权；实际 minibatch 中直接随机替换条件）。训练完成后，若模型足够表达，$\varepsilon_\theta(x_t,t,c)\approx\mathbb E[\varepsilon\mid x_t,c]$，$\varepsilon_\theta(x_t,t,\varnothing)\approx\mathbb E[\varepsilon\mid x_t]$。于是

$$
\varepsilon_\theta(x_t,t,c)-\varepsilon_\theta(x_t,t,\varnothing)
\approx -\sqrt{1-\bar\alpha_t}\left(
\nabla\log q_t(x_t\mid c)-\nabla\log q_t(x_t)
\right)
=-\sqrt{1-\bar\alpha_t}\nabla\log q_t(c\mid x_t).
$$

代入引导采样公式即得到 CFG 的 score 解释。这也说明 CFG 的“隐式分类器”是 $q_t(c\mid x_t)\propto q_t(x_t\mid c)/q_t(x_t)$，其质量完全取决于条件模型与无条件模型的覆盖与校准；如果无条件模型训练不足或数据中条件分布有问题，差分会带偏差。$p_{\mathrm{uncond}}$ 的取舍是偏差—方差：较小则 $\varnothing$ 分支训练样本少，无条件 score 估计方差大；较大则条件分支欠拟合，条件一致性下降；经验上 $10\%$–$20\%$ 常作为起点，但需要按任务与数据量验证。

### 3. CFG 组合出的倾斜分布

对固定时间步 $t$，设条件模型 score 对应分布 $q_t(x\mid c)$，无条件模型对应 $q_t(x)$。CFG 的 score 是

$$
\tilde s_t(x)=\nabla\log q_t(x)+(1+w)
\big[\nabla\log q_t(x\mid c)-\nabla\log q_t(x)\big]
=(1+w)\nabla\log q_t(x\mid c)-w\nabla\log q_t(x).
$$

它对应的分布满足

$$
\tilde p_t(x)\propto
\frac{q_t(x\mid c)^{1+w}}{q_t(x)^w}.
$$

这是形式上的精确关系（假设可积且 score 可积），但注意分布随 $t$ 变化，且 $w>0$ 时可能把质量推向 $q_t(x)$ 低密度区；这不是“在所有 $t$ 上都有意义的简单重加权”。在干净数据端的简化情形（把 $q_t$ 换成 $p$）则为 $p(x)p(c\mid x)^{1+w}$，与上一节一致。$w$ 越大，条件似然项指数越高，样本越集中于条件高概率区，方差（多样性）随之下降；若条件分类器在某类上过自信，会生成过饱和的极端样本。推导的条件是 score 模型与数据分布在每个 $t$ 都可积、归一化；实际离散采样器只近似这一倾斜分布。

### 4. 条件注入的交叉注意力计算与条件顺序

给定图像特征 $H\in\mathbb R^{n\times d}$（$n$ 个空间位置或 patch，每个 $d$ 维），条件序列 $C\in\mathbb R^{m\times d_c}$（$m$ 个 token）。定义

$$
Q=HW_Q,\quad K=CW_K,\quad V=CW_V,\qquad
\operatorname{Attn}(H,C)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt d}\right)V.
$$

形状：$Q\in\mathbb R^{n\times d}$、$K^\top\in\mathbb R^{d\times m}$、输出 $\in\mathbb R^{n\times d_c}$；计算复杂度为 $\mathcal O(nm d)$ 的矩阵乘，显存为 $\mathcal O(nm)$ 的注意力矩阵（$n$ 很大时需分块或线性注意力近似）。交叉注意力让每个空间位置独立地从条件 token 中软选择信息；对文本条件，它允许不同区域关注不同词；对掩码/姿态等空间条件，常改用通道拼接或控制分支，因为局部对齐是结构化的。$QK^\top$ 的缩放与 softmax 细节属于 [注意力机制](topic:core.arch.attention) 与 [Transformer 块](topic:core.arch.block)，这里只强调条件注入的**形状、成本与表达力**取舍。

时间条件 $t$ 通常与条件 $c$ 一起通过嵌入网络注入（相加或 AdaGN）；若条件只在输入端拼接，网络需额外学习条件与时间交互，可能在高噪声时间步退化。实践中的失败条件是：条件长度 $m$ 超出训练时长度、注意力掩码错误、条件 dropout 时 $\varnothing$ 与填充 token 混淆，以及分类器 guidance 的梯度在 $t$ 很大时爆炸。

## 算法、机制与复杂度

**CFG 训练与采样。**

```text
训练:
输入: 数据 (x0, c), 条件 dropout 概率 p_uncond, 扩散损失 L
for 每次更新:
    x0, c ~ 数据
    t ~ Uniform{1..T};  ε ~ N(0,I)
    if rand() < p_uncond:
        c_used ← ∅                 // 用学习的空条件或固定 null 嵌入
    else:
        c_used ← c
    x_t ← √ᾱ_t x0 + √(1-ᾱ_t) ε
    损失 ← ||ε - ε_θ(x_t, t, c_used)||²
    更新 θ

采样:
x_T ~ N(0,I)
for t = T..1:
    ε_c ← ε_θ(x_t, t, c)
    ε_u ← ε_θ(x_t, t, ∅)
    ε̃ ← ε_u + (1+w)(ε_c - ε_u)     // w=0 时退化为普通条件模型
    用 ε̃ 计算 μ_θ 并采样 x_{t-1}
```

采样每步需要两次网络前向（条件与无条件），可以把两者拼成 batch 一次前向；显存随 batch 翻倍。若用分类器 guidance，则每步还需：

```text
分类器 guidance 采样:
for t = T..1:
    ε ← ε_θ(x_t, t)
    g ← ∇_{x_t} log p_φ(c | x_t, t)   // 保留计算图，反向一次
    ε_guided ← ε - s * √(1-ᾱ_t) * g
    用 ε_guided 采样 x_{t-1}
```

每步需要分类器反向传播（对输入求梯度），时间与显存显著高于 CFG；若分类器输入为高分辨率图像，代价接近甚至超过扩散主干。交叉注意力注入增加主干每层 $\mathcal O(nm d)$ 计算；全局条件拼接/AdaGN 增加 $\mathcal O(d^2)$ 的小 MLP 或逐元素操作。

**条件引导与蒸馏/求解器的交互。** 渐进蒸馏与一致性模型常把 guidance 后的噪声作为目标（即蒸馏时也使用 $\tilde\varepsilon$），否则学生只学到普通条件采样，推理时无法加 guidance；也可以把 $w$ 作为条件输入训练动态 guidance。高阶 ODE 求解器在引导后仍可工作，但引导后 score 场可能更陡峭、更不符合 Lipschitz 假设，步长需相应调整。

## 手算示例：一维高斯倾斜与 diffusion 数值

**例 1：CFG 的倾斜分布。** 令无条件 $p(x)=\mathcal N(0,1)$，条件似然为 $p(c\mid x)\propto\exp(-(x-\mu)^2/(2\tau^2))$，取 $\mu=2$、$\tau=1$。则未引导条件分布为

$$
p(x\mid c)\propto \exp\!\left(-\frac{x^2}{2}\right)\exp\!\left(-\frac{(x-2)^2}{2}\right)
=\mathcal N(1,1/2).
$$

CFG 权重 $w$ 对应 $p_w(x)\propto p(x)p(c\mid x)^{1+w}$，即

$$
p_w(x)\propto \exp\!\left(-\frac{x^2}{2}\right)
\exp\!\left(-\frac{(1+w)(x-2)^2}{2}\right).
$$

恰为高斯，精度 $1+(1+w)=2+w$，均值

$$
m_w=\frac{(1+w)\times2}{2+w}=\frac{2(1+w)}{2+w},
\qquad
\operatorname{Var}_w(x)=\frac{1}{2+w}.
$$

数值：

- $w=0$：$m_0=1$，方差 $0.5$，即真实条件分布；
- $w=1$：$m_1=4/3\approx1.333$，方差 $1/3\approx0.333$；
- $w=3$：$m_3=8/5=1.6$，方差 $1/5=0.2$。

可以看到引导把均值从 $1$ 推向条件似然中心 $2$，同时方差从 $0.5$ 缩到 $0.2$，定量展示了“更强条件一致性、更少多样性”。若 $\tau$ 很小或 $w$ 很大，均值可以越过 $2$，方差趋零，样本集中在条件似然峰值的极端处；在真实高维数据中这对应过饱和与模式坍塌。

**例 2：噪声预测中的 guidance 数值。** 取 $\bar\alpha_t=0.72$、$x_t=0.5$、$x_0=1$，则 $\sqrt{1-\bar\alpha_t}=0.5292$，无条件模型完美预测噪声 $\varepsilon_u=-0.6586$。设某含噪分类器在 $x_t=0.5$ 处给出 $\nabla_{x_t}\log p_\phi(c\mid x_t,t)=0.2384$。无引导条件修正为

$$
\varepsilon_{\mathrm{cond}}
=\varepsilon_u-0.5292\times0.2384
=-0.6586-0.1262=-0.7848.
$$

取 $w=1$ 的 CFG 等价于 $s=1+w=2$ 的分类器引导（隐式分类器），于是

$$
\varepsilon_{\mathrm{guided}}
=\varepsilon_u-2\times0.1262=-0.9110.
$$

或者用 CFG 公式：$\varepsilon_u+(1+w)(\varepsilon_{\mathrm{cond}}-\varepsilon_u)=-0.6586+2\times(-0.1262)=-0.9110$。若把 $\varepsilon_{\mathrm{guided}}$ 代入反向均值，采样会被推向更高分类器概率的方向，同时远离无条件分数最高的位置；这就是“条件推力”在噪声预测层面的具体数值表现。注意 $w=0$ 时公式给出 $\varepsilon_{\mathrm{cond}}$，不是 $\varepsilon_u$；若误把 $w=0$ 当作无条件，会得到错误的无条件采样。

## 变体、比较与权衡

| 方法 | 是否需要额外模型 | 采样额外成本 | 训练要求 | 引导强度含义 | 主要风险 |
| --- | --- | --- | --- | --- | --- |
| 分类器 guidance | 需训练含噪分类器 $p_\phi(c\mid x_t,t)$ | 每步分类器前向 + 对输入反向 | 分类器需覆盖多噪声水平与条件 | $s$ 乘分类器 score 梯度，$s=1$ 为 Bayes 修正 | 分类器误差放大、梯度计算贵、对高噪声时间步敏感 |
| Classifier-free guidance | 不需要分类器；同一扩散模型学条件与空条件 | 每步 2 次主干前向（可拼 batch） | 条件 dropout、联合训练 | $w$，条件强度 $s=1+w$；$w=0$ 为普通条件 | 条件分支/空分支容量竞争、多样性下降、过引导伪影 |
| 条件拼接/AdaGN | 小嵌入/调制 MLP | 少量逐元素/MLP | 端到端条件训练 | 无独立 guidance 参数（除非训练时条件 dropout） | 全局条件表达力有限；局部对齐弱 |
| 交叉注意力 | 文本/序列编码器 + 交叉注意力层 | 每层 $\mathcal O(nm d)$ | 配对条件数据、注意力掩码 | 可配合 CFG | 条件长度与空间分辨率带来平方成本；注意力误对齐 |
| 控制分支/适配器 | 额外控制网络 | 额外前向与融合 | 控制信号与图像配对 | 控制强度/scale | 训练数据与分布偏移；推理延迟 |

| 评估维度 | 指标示例 | 能说明什么 | 不能说明什么 |
| --- | --- | --- | --- |
| 样本保真度 | FID、KID、precision | 生成分布与真实分布的全局距离/精度 | 条件是否对齐；似然；模式覆盖完整性 |
| 条件一致性 | 分类器准确率、CLIP/文本相似度、人工评分 | 样本是否满足给定条件 | 条件之外的真实性；对未见条件泛化 |
| 多样性/覆盖 | recall、覆盖率、成对距离、去重率 | 条件给定下模式是否丰富 | 单个样本质量；条件一致性可能同时下降 |
| 似然/概率 | 条件 NLL、ELBO、概率流 ODE 似然 | 密度拟合与模型校准 | 与感知质量可能不一致；引导后似然难算 |
| 鲁棒性/公平性 | 子群体条件表现、敏感属性、对抗条件 | 条件偏差与失效模式 | 一般性分布外表现 |

**为什么选择 A 而非 B：** 当已有高质量条件分类器、希望复用无条件扩散模型时，可用分类器 guidance；当没有合适分类器、或条件是高维文本且可通过端到端训练获得时，CFG 更实用。CFG 的代价是每次采样两次前向与需要条件 dropout；分类器 guidance 的代价是分类器训练与每步输入梯度。对需要精细空间控制（边缘、深度、姿态）的任务，交叉注意力不足以提供像素级对齐，控制分支/适配器或通道拼接更合适；对类别条件，AdaGN 更省算力。没有一种注入方式在所有条件类型上最优。

## 成立条件、反例、误区与局限

1. **“CFG 需要单独训练一个分类器。”** 错。CFG 用同一个扩散模型的条件与无条件预测之差构造隐式分类器；它不使用外部分类器。反之，分类器 guidance 若要用，必须训练额外分类器，并注意它是在含噪 $x_t$ 上训练。
2. **“分类器可以在干净图像上训练后直接用于 guidance。”** 不成立。引导在第 $t$ 步需要的是 $p_t(c\mid x_t)$ 的梯度；$x_t$ 的噪声水平随 $t$ 变化，干净分类器在高噪声输入上可能失效或给出错误梯度。必须训练对噪声水平（或时间步）条件化的分类器，并在相应尺度上评估。
3. **“CFG 的 $w=0$ 是无条件采样。”** 取决于约定。按本文公式 $\tilde\varepsilon=(1+w)\varepsilon_c-w\varepsilon_u$，$w=0$ 得到 $\varepsilon_c$，即普通条件采样；无条件模型是 $\varepsilon_u$。若采用 $s=1+w$ 的写法，$s=1$ 对应普通条件，$s=0$ 才对应无条件，且 $s<1$ 是弱引导。实现或读论文时必须先确认公式约定。
4. **“guidance scale 越大，样本越好。”** 反例见高斯倾斜示例：$w$ 增大均值被推离数据典型区域、方差缩小，最终样本过饱和、多样性坍塌；在真实模型中还可能产生伪影、颜色过饱和、重复模式，并降低与真实分布的覆盖（recall 下降）。存在一个依赖任务与模型的中间最优 $w$；引导强度应与评估协议一起报告。
5. **“CFG 学到的条件分布就是 $p(x\mid c)$ 的精确形态。”** 不是。CFG 的 score 目标是 $p(x)p(c\mid x)^{1+w}$（近似），只在 $w=0$ 时对应普通条件模型；即使条件/无条件模型都完美，$w>0$ 也改变了目标分布。它不提供对条件后验的校准，也不保证似然。
6. **“条件注入只是架构细节，不影响 guidance 解释。”** 条件注入方式会改变模型能学到什么条件 score：交叉注意力可实现 token 级对齐，AdaGN 更适合全局条件；如果条件在训练时被 dropout、在推理时使用不同填充/空条件，隐式分类器可能失真。条件掩码、位置编码、文本长度外推都会成为失效源。
7. **“同时训练条件与无条件模型不会损失条件能力。”** 条件 dropout 会让条件分支与空分支竞争共享参数；$p_{\mathrm{uncond}}$ 太大时条件分支欠拟合，太小时空分支估计差。无条件分支也可能学到条件数据的平均分布而非真正的边缘 $p(x)$。需要用不同 dropout 比例与条件类型做消融，并检查条件准确率与多样性。
8. **“guidance 可以与蒸馏/少步采样自由组合。”** 蒸馏教师若未使用 guidance，学生未见过引导后的目标，推理时加 $w$ 可能产生偏移；反之把 guidance 蒸馏进学生需要训练时也施加同样引导，且会放大误差累积（见 [采样器单元](unit:fnd.dl.diffusion.sampling)）。高阶 ODE 求解器在引导后 score 更陡时也可能需要更小步长。
9. **“在条件生成里，FID 下降就证明 guidance 有效。”** FID 是全局分布指标，不直接衡量条件对齐；引导可能改善 FID 或 CLIP 分数但降低 recall/多样性。应同时报告条件指标、precision/recall、覆盖与人工评估；使用训练集当参考、样本量不足或有偏参考集会导致误导。
10. **“负提示只是数学上把某条件减去即可。”** 负提示/反向引导是扩展技巧，其效果依赖条件编码与分布假设；若直接对一个不可分的条件似然取负，可能把样本推离数据流形或产生不稳定，需要经验性调节与验证。它不是 CFG 推导的直接结论。

## 前沿与开放问题

- **CFG 的理论与改进。** [Ho & Salimans 2022](source:cfg-2022)（NeurIPS 2022 Workshop，研讨会论文）提出 classifier-free guidance；[Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion)（NeurIPS 2021，同行评议）系统使用分类器 guidance 并报告其在图像生成上的效果。之后的研究继续讨论 guidance 的目标分布、与似然/概率流 ODE 的关系，以及过引导导致的多样性下降。2024 年的 [Flow Matching Guide and Code](source:flow-matching-guide-2024)（arXiv 预印本）把条件引导放到更一般的概率路径/速度场框架中，说明 CFG 式的条件—无条件速度差在流匹配中也有对应；这些统一表述如何预测最优引导强度、如何避免模式覆盖下降，仍缺少普遍理论。
- **大规模条件生成的架构与配方。** [Stable Diffusion 3 / Esser et al. 2024](source:sd3-2024)（ICML 2024，同行评议）使用 MMDiT 与 rectified flow，在大规模文本到图像训练中系统报告了分辨率、条件注入、时间步采样与引导策略的影响。**注意**：这类大规模配方中的结论强依赖数据、模型规模、训练预算与评估集，不能直接当作“引导越大越好”或“某种架构普遍优于另一种”的定理。开放问题包括：条件交叉注意力与全局调制的最优组合、长文本/多条件/结构化条件的可控生成、引导与蒸馏的联合设计、以及生成记忆与版权风险下的条件数据治理。
- **条件生成的可控性、评测与几何统一。** 2026 年的 [Mirafzali & Marinescu 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 预印本](source:unified-diffusion-view-2026)（均为预印本）尝试从几何/测度论统一扩散、score 与流匹配，并讨论条件路径与引导。当前仍未解决：如何给出 guidance 强度与条件对齐、多样性、数据流形的定量关系；如何在离散/结构化条件（图、代码、表格）上定义可靠的含噪分类器或隐式分类器；如何评估条件生成的组合泛化、公平性与隐私/记忆风险。预印本结论需在标准协议下复现与审阅。

## 自测与面试追问

1. **概念题**：写出条件 score 的贝叶斯分解，并指出 $q_t(c\mid x_t)$ 与 $p(c\mid x_0)$ 的区别。  
   *要点*：$s(x,t,c)=s(x,t)+\nabla_x\log q_t(c\mid x_t)$，由 $q(x_t\mid c)=q(c\mid x_t)q(x_t)/q(c)$ 对数求梯度；前者是噪声水平 $t$ 下含噪样本的条件似然，后者是干净图像分类器，时间/噪声不同， guidance 要用前者。
2. **推导题**：从条件 score 分解推出分类器 guidance 的噪声预测公式，并说明若分类器在 $x_t$ 上训练不足会发生什么。  
   *要点*：用 $s_\theta=-\varepsilon_\theta/\sqrt{1-\bar\alpha_t}$，得 $\varepsilon_{\mathrm{guided}}=\varepsilon_\theta-s\sqrt{1-\bar\alpha_t}\nabla_{x_t}\log p_\phi(c\mid x_t,t)$；分类器误差会直接乘 $\sqrt{1-\bar\alpha_t}$ 进入采样漂移，高噪声时放大/误导。
3. **推导题**：写出 CFG 的采样公式与训练目标，证明其隐式分类器是 $q_t(c\mid x_t)$，并区分 $w$ 与 $s=1+w$。  
   *要点*：条件 dropout 训练 $\varepsilon_\theta(x_t,t,c)$ 与 $\varepsilon_\theta(x_t,t,\varnothing)$；采样 $\varepsilon_u+(1+w)(\varepsilon_c-\varepsilon_u)$；两模型噪声差近似 $-\sqrt{1-\bar\alpha_t}\nabla\log q_t(c\mid x_t)$；$w=0$ 为条件模型，$s=1+w$；$w>0$ 目标分布倾斜。
4. **计算题**：取 $p(x)=\mathcal N(0,1)$、$p(c\mid x)\propto\exp(-(x-2)^2/2)$，求 CFG 权重 $w=1$ 时的均值与方差；并算出 $\bar\alpha_t=0.72$、$\nabla\log p_\phi=0.2384$、$\varepsilon_u=-0.6586$ 时 $w=1$ 的引导噪声。  
   *提示*：$m_w=2(1+w)/(2+w)$、方差 $=1/(2+w)$，故 $w=1$ 均值 $4/3$、方差 $1/3$；噪声修正为 $-0.6586-2\times0.5292\times0.2384=-0.9110$。
5. **应用题**：给定类别条件、文本条件与空间深度条件，你会分别选择哪种条件注入方式？若观察到加 guidance 后 FID 下降但人工评分说多样性很差，如何诊断与调整？  
   *要点*：类别可用 AdaGN/嵌入相加或 CFG；文本用交叉注意力并配合 CFG；空间条件用通道拼接/控制分支。多样性下降要区分是 guidance 过强、条件 dropout 比例、采样器随机性 $\eta$、还是模式坍塌；用 precision/recall、条件覆盖、不同 $w$ 的扫描与生成样本人工检查，必要时降低 $w$、保留随机采样、增加条件覆盖或采用 guidance 蒸馏/少步组合，并核对评估协议。

## 参考资料与覆盖检查

- [Ho & Salimans 2022](source:cfg-2022)：Classifier-Free Diffusion Guidance，NeurIPS 2022 Workshop（研讨会论文）。
- [Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion)：分类器 guidance、架构改进与图像生成，NeurIPS 2021 同行评议。
- [Ho et al. 2020](source:ddpm-2020)：条件/无条件扩散与噪声预测的基础训练目标，NeurIPS 2020 同行评议。
- [Song et al. 2021](source:song-2021-sde)：连续时间 score SDE 中条件 score 与引导的统一表述，ICLR 2021 同行评议。
- [Esser et al. 2024](source:sd3-2024)：MMDiT 与 rectified flow 的大规模条件生成配方（ICML 2024，同行评议），用于比较架构与引导工程实践。

**覆盖检查。** 本单元对应知识数据要点：① 条件扩散与 score 的 Bayes 分解——见定义与推导 2；② 分类器 guidance 的梯度修正——见定义、推导 1、算法与手算示例；③ classifier-free guidance 与条件 dropout——见定义、推导 2、算法与手算示例；④ 交叉注意力与条件注入架构——见定义架构段、推导 4 与比较表；⑤ guidance scale、多样性—保真度权衡与评估——见手算示例、比较表、误区与自测。边界说明：前向链与 ELBO 归 [前向扩散](unit:fnd.dl.diffusion.forward)；score SDE 与概率流 ODE 归 [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score)；采样器、蒸馏与一致性模型归 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling)；流匹配的条件速度场引导与路径归 [流匹配、Rectified Flow 与概率路径](unit:fnd.dl.diffusion.flow)。注意力的 Q/K/V 基础推导归 [注意力机制](topic:core.arch.attention)，本单元不重复。
