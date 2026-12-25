---
uid: core.arch.theory.collapse
kind: unit
title: 秩塌缩与深层退化
description: 解释纯注意力为何随深度发生双指数秩塌缩，推导收缩机制，并辨析残差、MLP、多头与归一化的作用边界。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

把多个标准自注意力层堆叠起来，直觉上应当获得更强的逐层组合能力：浅层描述局部共现，深层整合长距离语义。然而一个违反直觉的现象是：如果去掉残差连接、去掉逐位置 MLP，只留下纯粹的注意力反复作用，那么随着层数增加，不同 token 的表示会越来越接近，最后几乎所有 token 都塌缩到同一向量附近，注意力行也趋于一致，梯度的有效秩同样下降。深度不但没有带来更丰富的表示，反而使表示“退化”为近似秩一的对象。这一现象在 [Attention is Not All You Need](source:attention-rank-2021) 中被系统分析，并给出“秩随深度双指数丢失”（rank loss doubly exponential with depth）的理论刻画。

理解这一点有直接的工程价值。现代 Transformer 的模块并不只有注意力：残差流保留了跨层的恒等信息通路，逐位置 MLP 提供了每个 token 独立的非线性变换，LayerNorm 或 RMSNorm 控制尺度，多头机制在单层内提供多个投影子空间。很多工程稳定性设计，例如更精细的归一化、QK 尺度控制与 logit 限幅，也可以放在“抑制深层退化与数值病态”的背景下理解。如果没有秩塌缩这一分析框架，读者容易把“注意力是全部所需”误解为“只要有注意力层，堆深就会更强”，也容易把注意力熵、头多样性或梯度显著图当成表示健康度的直接证据。

需要先划定本单元的定位：它讨论的是**表示几何与深层退化机制**，而不是“Transformer 能否表示某个函数”的纯表达力问题。后者属于相邻单元 [表达力与计算模型](unit:core.arch.theory.expressivity)。本单元主结论基于简化、无残差的纯注意力模型，分析的是典型收缩机制与条件性定理；把它外推到带有残差、MLP、归一化、门控与混合 SSM 的真实架构时必须逐项核对假设。

学完本单元，你应能：

1. 用中心化矩阵、token 均匀度、稳定秩与有效秩等指标精确定义“秩塌缩”，并说明它们与“所有 token 相同”的关系。
2. 完整推导单头纯注意力在强假设下的二次收缩引理，并据此展开得到双指数衰减；说清每一步用到哪个前提。
3. 从恒等路径、路径分解和逐位置非线性三个角度解释残差连接与 MLP 为何是打破秩塌缩的关键，同时说明多头与归一化作用的性质与局限。
4. 区分注意力熵、头多样性、梯度/显著图与因果解释，能够设计包含表示指标、干预与多 seed 对照的诊断实验。
5. 识别常见反例与适用边界，包括无归一化时的尺度退化、归一化后的对称不动点、精确秩与数值有效秩的差异，以及对真实大模型外推时的争议。

## 先修与直觉

阅读本单元前，需要熟悉 [注意力机制](topic:core.arch.attention) 中的 Q/K/V 投影、缩放点积与行 softmax 定义，掌握 [线性代数基础](topic:fnd.math.linear) 中的矩阵秩、奇异值、Frobenius 范数与谱范数，并了解 [Transformer 架构与模块](topic:core.arch.block) 中残差连接、MLP 与归一化的位置。本单元隶属于 [Transformer 理论与分析](topic:core.arch.theory)；与 [表达力与计算模型](unit:core.arch.theory.expressivity) 的“是否存在权重实现某算法”不同，这里关注的是“在无恒等通路时，堆叠后的表示会不会自己塌掉”。

不依赖公式的直觉可以分成两层。第一层是**加权平均的平滑效应**：注意力输出是 value 向量的凸组合，权重非负且归一。把 token 表示想象成平面上一组点，注意力让每个点向其他点“看齐”，本质上是在做随数据变化的平均；平均会把点云的直径缩小。第二层是**注意力权重对表示的反馈**：当点云已经比较紧凑时，各 token 的 query 与 key 也更接近，缩放点积得到的 logits 行与行之间差异变小，softmax 权重矩阵的各行也更相似；于是下一次输出的凸组合更接近同一个平均方向。第一层贡献一次“小”，第二层再贡献一次“小”，二者相乘使每层偏差大致按平方收缩，即 $\varepsilon_{\ell+1}\sim C\varepsilon_\ell^2$。把平方递推展开，误差随深度按 $2^\ell$ 的指数衰减，这就是“双指数”而非普通几何级数 $\rho^\ell$ 的来源。

另一个有用的图像是**路径分解**：带残差的 Transformer 层同时包含“注意力读写路径”和“恒等路径”，多层展开后表示是许多路径贡献之和，其中一条路径自始至终只走恒等连接，把初始表示直接带到深层；纯注意力则只有注意力路径，每一层都必须经过一次行随机混合。恒等路径让初始的 token 差异和梯度有一条不被平均的通道，MLP 则在每个位置上对 token 单独做非线性再写入，使表示能够重新“长”出新的方向。

上述直觉的边界也很重要。第一，收缩速率依赖 logits 的幅度和 token 尺度；若注意力极尖，权重接近置换矩阵，混合几乎不发生，单层可以暂时保持秩。第二，纯注意力中 token 也可能整体缩向零，尤其当 token 均值为零时；此时“所有 token 相同”表现为共同归零，而不是稳定到某个非零均值向量。第三，若加入逐行归一化，尺度会被重新拉回，对称构造甚至可能形成保持秩的非塌缩不动点。第四，真实的残差网络里，注意力分支只是一部分更新，残差流本身可以承受较大的更新而不实现精确平均。因此直觉用于理解机制，不能替代条件明确的定理。

## 严格定义、符号与假设

设序列长度为 $n$，每个 token 的表示维度为 $d$，第 $\ell$ 层的表示矩阵记为 $X^{(\ell)}\in\mathbb{R}^{n\times d}$，其第 $i$ 行为 $x_i^{(\ell)T}$。为简洁起见，先写单头注意力；多头情形在下一节扩展。行向量与列向量按上下文区分，$x_i\in\mathbb{R}^d$ 表示第 $i$ 个 token 的列向量表示。

定义 token 均值、中心化矩阵与最大偏移量：
$$
\bar{x}=\frac{1}{n}\sum_{i=1}^{n}x_i,\qquad X_c=X-\mathbf{1}\bar{x}^T,\qquad \varepsilon(X)=\max_{1\le i\le n}\lVert x_i-\bar{x}\rVert_2.
$$
其中 $\mathbf{1}\in\mathbb{R}^n$ 是全一行向量。称 $X$ 是**token 均匀**的，是指 $\varepsilon(X)=0$，即所有行相同，此时 $X=\mathbf{1}\bar{x}^T$，其秩至多为 1（若 $\bar{x}=0$ 则秩为 0）。常把 $\lVert X_c\rVert_F^2$ 称为中心化能量或 Dirichlet 能量；它衡量 token 集合相对其均值的离散程度，与 $\varepsilon$ 只差 $\sqrt n$ 因子：
$$
\lVert X_c\rVert_F^2=\sum_{i=1}^{n}\lVert x_i-\bar{x}\rVert_2^2\le n\,\varepsilon(X)^2.
$$

**秩与有效秩。** 记 $X$ 的非零奇异值为 $\sigma_1\ge\sigma_2\ge\cdots\ge 0$。常用三个量来刻画秩退化：一是普通秩 $\operatorname{rank}(X)$；二是稳定秩
$$
r_{\mathrm{stable}}(X)=\frac{\lVert X\rVert_F^2}{\sigma_1^2}=\frac{\sum_k\sigma_k^2}{\sigma_1^2}\in[1,\min(n,d)],
$$
它在所有非零奇异值相等时达到最大值，在秩为 1 时达到最小值 1；三是有效秩
$$
r_{\mathrm{eff}}(X)=\exp\!\Big(-\sum_{k}p_k\ln p_k\Big),\qquad p_k=\frac{\sigma_k^2}{\sum_j\sigma_j^2}.
$$
三者的区别必须说清：普通秩是整数，对微小数值扰动不连续；稳定秩和有效秩是连续谱指标，更能反映“数值上接近秩一”。若 token 均匀且均值非零，则 $X=\mathbf{1}\bar{x}^T$，$\sigma_1=\lVert \mathbf{1}\bar{x}^T\rVert_F=\sqrt n\lVert\bar{x}\rVert_2>0$，$\sigma_2=0$，稳定秩与有效秩都等于 1。若均值也趋近零，所有奇异值一起衰减，此时稳定秩未必能区分“整体尺度变小”与“方向塌缩”，必须配合归一化后的比值或 $\varepsilon/\lVert X\rVert_F$ 使用。

**纯注意力堆叠。** 单头纯注意力层定义为
$$
Z=\operatorname{Attn}(X)=A(X)\,X W_V W_O,\qquad A(X)=\operatorname{softmax}\Big(\frac{QK^T}{\sqrt{d_h}}\Big),
$$
其中 $Q=XW_Q$，$K=XW_K$，softmax 按行作用，$W_Q,W_K\in\mathbb{R}^{d\times d_h}$，$W_V\in\mathbb{R}^{d\times d_v}$，$W_O\in\mathbb{R}^{d_v\times d}$（这里为书写简洁把 $W_VW_O$ 合并理解为 value 输出映射）。多头注意力则为
$$
\operatorname{Attn}(X)=\operatorname{Concat}\big(A_1XW_{V,1},\dots,A_HXW_{V,H}\big)W_O.
$$
本单元所谓“纯注意力堆叠”是指 $X^{(\ell+1)}=\operatorname{Attn}^{(\ell)}(X^{(\ell)})$，**不含残差连接、不含逐位置 MLP**；主定理的简化分析中也不含 LayerNorm/RMSNorm。若加入残差与 MLP，则写成
$$
X^{(\ell+1)}=X^{(\ell)}+\operatorname{Attn}^{(\ell)}(\tilde X^{(\ell)})+\operatorname{MLP}^{(\ell)}(\tilde X^{(\ell)}),\qquad \tilde X^{(\ell)}=\operatorname{Norm}(X^{(\ell)}),
$$
具体归一化位置（Pre-LN、Post-LN）与结构细节会在讨论适用边界时区分。

**关键假设。** 为了让推导可控，本页的简化引理使用以下假设，并在命题中逐条引用：

- **A1（有界 token）**：存在 $R>0$，使所有 $i$ 有 $\lVert x_i\rVert_2\le R$。这保证 key 与 value 的幅度有界，避免尺度自由发散。
- **A2（有界权重）**：$\lVert W_Q\rVert_2$、$\lVert W_K\rVert_2$ 以及 value/output 算子范数有界；本页简化推导先取 $W_V=W_O=I$，一般有界情形只改变常数。
- **A3（无残差/无 MLP/无归一化的纯堆叠）**：每层只做一次行 softmax 混合和 value 投影，层间没有恒等旁路，也没有逐位置非线性；矩阵乘法与 softmax 在精确算术下进行。
- **A4（非退化/全注意力设定）**：先忽略因果 mask 与 padding 对行支持的差异，假设每一行对整个序列做 softmax；若存在 mask，各层各行支持集不同，差异项不能简单相消，需要把 mask 造成的额外项单独计入。
- **A5（隐含的小偏移条件）**：为得到干净的“一旦进入收缩区间就双指数下降”的结论，需要 $C\varepsilon_0<1$ 或从某层起 $C\varepsilon_{\ell}<1$。这是充分条件，不是必要条件；常数估计通常偏松，实际实验可在不满足该条件时也观察到明显收缩。

这些假设把“定义”“引理/定理”和“经验规律”分开：$\varepsilon$、稳定秩、有效秩和注意力矩阵是定义；下一节的二次收缩引理是本页在 A1–A5 下证明的简化命题；[Attention is Not All You Need](source:attention-rank-2021) 的双指数秩丢失结论是同行评议论文在其设定下证明的定理；而“真实大模型也会因同一机制退化”目前只能作为需要实验检验的机制假说，不能当成无条件定理。

**表 1　符号、定义与默认假设**

| 符号 | 含义 | 维度/取值 | 备注 |
|---|---|---|---|
| $X^{(\ell)}$ | 第 $\ell$ 层 token 矩阵 | $n\times d$ | 每行一个 token |
| $\bar{x}$ | token 均值 | $d$ | $\bar{x}=\frac1n\sum_i x_i$ |
| $X_c$ | 中心化矩阵 | $n\times d$ | $X=\mathbf{1}\bar{x}^T+X_c$ |
| $\varepsilon(X)$ | 最大 token 偏移 | $\ge 0$ | 等于 0 即 token 均匀 |
| $A(X)$ | 行 softmax 注意力矩阵 | $n\times n$ | 每行非负且和为 1 |
| $\sigma_k$ | 奇异值 | 非负递减 | $\sigma_1\ge\sigma_2\ge\cdots$ |
| $r_{\mathrm{stable}}$ | 稳定秩 | $[1,\min(n,d)]$ | $\lVert X\rVert_F^2/\sigma_1^2$ |
| $r_{\mathrm{eff}}$ | 有效秩 | $[1,\min(n,d)]$ | 奇异值平方分布的熵指数 |
| $C$ | 单层收缩常数 | 正实数 | 由 $n,R,W_Q,W_K,d$ 决定 |

## 推导、证明与机制

### 简化引理：单层二次收缩

为了让机制完全透明，先考虑单头、$W_V=W_O=I$、无归一化与残差的纯注意力层，注意力 logits 为
$$
s_{ij}=\frac{q_i^Tk_j}{\sqrt d},\qquad q_i=W_Q^Tx_i,\quad k_j=W_K^Tx_j,
$$
输出为 $z_i=\sum_{j=1}^n a_{ij}x_j$，其中 $a_{ij}=\frac{e^{s_{ij}}}{\sum_{j'}e^{s_{ij'}}}$。记
$$
K_0=\frac{R\lVert W_Q\rVert_2\lVert W_K\rVert_2}{\sqrt d},\qquad C=nK_0=\frac{nR\lVert W_Q\rVert_2\lVert W_K\rVert_2}{\sqrt d}.
$$

**引理 1（二次收缩）.** 在假设 A1、A2、A4 下，对任意两个 token 位置 $i,i'$ 以及任意 key 位置 $j$，有
$$
\lvert a_{ij}-a_{i'j}\rvert\le K_0\,\varepsilon(X).
$$
进而，输出 $Z=\operatorname{Attn}(X)$ 满足
$$
\lVert z_i-z_{i'}\rVert_2\le C\,\varepsilon(X)^2,\qquad \varepsilon(Z)\le C\,\varepsilon(X)^2.
$$

**证明.** 逐步核对每个不等式所依赖的前提。

**第一步：logit 行间差异。** 由 $q_i-q_{i'}=W_Q^T(x_i-x_{i'})$ 与 A2，
$$
\lVert q_i-q_{i'}\rVert_2\le \lVert W_Q\rVert_2\,\lVert x_i-x_{i'}\rVert_2\le 2\lVert W_Q\rVert_2\,\varepsilon(X),
$$
其中最后一个不等式用了三角不等式与 $\varepsilon$ 的定义。由 A1，$\lVert k_j\rVert_2\le \lVert W_K\rVert_2 R$。因此对固定的 $j$，
$$
\lvert s_{ij}-s_{i'j}\rvert=\frac{\lvert (q_i-q_{i'})^Tk_j\rvert}{\sqrt d}\le \frac{2R\lVert W_Q\rVert_2\lVert W_K\rVert_2}{\sqrt d}\,\varepsilon(X)=2K_0\varepsilon(X).
$$
这一步没有对 $j$ 做平均，因此对所有 $j$ 一致成立，故
$$
\lVert s_i-s_{i'}\rVert_\infty=\max_j\lvert s_{ij}-s_{i'j}\rvert\le 2K_0\varepsilon(X).
$$

**第二步：softmax 的利普希茨界。** 固定坐标 $j$，把 $a_{ij}$ 看作 logits 行 $s_i\in\mathbb{R}^n$ 的函数。softmax 第 $j$ 个分量对第 $k$ 个 logit 的偏导为 $a_j(\delta_{jk}-a_k)$，其绝对值之和为
$$
\sum_{k=1}^n\lvert a_j(\delta_{jk}-a_k)\rvert=2a_j(1-a_j)\le \frac12.
$$
于是该函数对 $\lVert\cdot\rVert_\infty$ 的利普希茨常数为 $1/2$（沿连接 $s_i$ 与 $s_{i'}$ 的线段积分中值定理）。结合第一步，
$$
\lvert a_{ij}-a_{i'j}\rvert\le \frac12\lVert s_i-s_{i'}\rVert_\infty\le K_0\varepsilon(X).
$$

**第三步：利用行和为 1 消去均值。** 因为 $\sum_j a_{ij}=1=\sum_j a_{i'j}$，有
$$
z_i-z_{i'}=\sum_{j=1}^n(a_{ij}-a_{i'j})x_j=\sum_{j=1}^n(a_{ij}-a_{i'j})(x_j-\bar{x}).
$$
第二个等号是把 $\bar{x}\sum_j(a_{ij}-a_{i'j})=\bar{x}\cdot 0$ 减掉；这一步是后面得到“平方”而非“线性”的关键：权重差本身已正比于 $\varepsilon$，而被加权的向量偏离均值也正比于 $\varepsilon$，两个小量相乘。取范数并逐项估计：
$$
\lVert z_i-z_{i'}\rVert_2\le \sum_{j=1}^n\lvert a_{ij}-a_{i'j}\rvert\,\lVert x_j-\bar{x}\rVert_2\le \sum_{j=1}^n K_0\varepsilon(X)\cdot\varepsilon(X)=nK_0\varepsilon(X)^2=C\varepsilon(X)^2.
$$

**第四步：从两两差异到相对均值的偏移。** 输出均值为 $\bar{z}=\frac1n\sum_{i'}z_{i'}$，于是
$$
z_i-\bar{z}=\frac1n\sum_{i'=1}^n(z_i-z_{i'}),
$$
故 $\lVert z_i-\bar{z}\rVert_2\le \frac1n\sum_{i'}C\varepsilon(X)^2=C\varepsilon(X)^2$。对所有 $i$ 取最大即得 $\varepsilon(Z)\le C\varepsilon(X)^2$。证毕。

**说明。** 若 $W_V,W_O$ 不是恒等映射，令 $M=W_VW_O$，则把最后一步替换为 $\lVert M\rVert_2$ 乘在右侧，收缩常数变为 $nK_0\lVert M\rVert_2$；若多头拼接，则对每个头分别应用，再以 $\lVert W_O\rVert_2$ 约束拼接后的范数。因果 mask 使每个 query 行只看到前缀，行支持集不同；此时第三步仍可对两行共同支持集内的项相消，但被 mask 掉的项与各行支持集差异会引入额外 $O(\varepsilon)$ 项，不能无条件套用上述常数；这也是主定理需要另行处理 mask 的原因。

### 从二次收缩到双指数衰减

把引理 1 逐层迭代。记 $\varepsilon_\ell=\varepsilon(X^{(\ell)})$。若在第 $\ell$ 层常数 $C$ 相同，且 $\varepsilon_{\ell+1}\le C\varepsilon_\ell^2$，令 $u_\ell=C\varepsilon_\ell$，则
$$
u_{\ell+1}=C\varepsilon_{\ell+1}\le C^2\varepsilon_\ell^2=u_\ell^2.
$$
反复平方得
$$
u_\ell\le u_0^{2^\ell}=(C\varepsilon_0)^{2^\ell},\qquad\text{即}\qquad \varepsilon_\ell\le \frac{1}{C}(C\varepsilon_0)^{2^\ell}.
$$
当 $C\varepsilon_0<1$ 时，$\varepsilon_\ell$ 以 $2^\ell$ 为指数衰减，即**双指数衰减**；更一般地，若从某一层 $\ell_0$ 起有 $C\varepsilon_{\ell_0}<1$，则对 $k\ge 0$ 有
$$
\varepsilon_{\ell_0+k}\le \frac{1}{C}(C\varepsilon_{\ell_0})^{2^k}.
$$
例如误差以 $0.5$ 的常数收缩时，普通几何衰减是 $(0.5)^\ell$，而要达到 $10^{-6}$ 需要约 20 层；二次收缩在同样常数下 $\ell=3$ 时就已到 $10^{-6}$ 量级，层数越多优势越剧烈。常数 $C$ 依赖 token 范数上界 $R$、序列长度 $n$ 与 $Q/K$ 权重范数；在随机初始化或训练中这些量变化时，收缩强度也随之变化。当 $C\varepsilon_0\ge 1$ 时，上式给出的上界可能大于 1 而显得平凡，但这不表示机制消失：只要后续某层 $\varepsilon$ 降到 $1/C$ 以下，双指数收缩就会接管；此外实际观察值往往远小于最坏情形常数界。

### 秩塌缩与“所有 token 趋同”的关系

把 $X=\mathbf{1}\bar{x}^T+X_c$ 代入奇异值。秩一矩阵 $\mathbf{1}\bar{x}^T$ 的第二个奇异值为零；由 Weyl 不等式，
$$
\sigma_2(X)\le \sigma_1(X_c)\le \lVert X_c\rVert_F\le \sqrt n\,\varepsilon(X).
$$
因此 $\varepsilon_\ell$ 的双指数衰减直接给出 $\sigma_2(X^{(\ell)})$ 的双指数衰减上界。若 $\sigma_1(X^{(\ell)})$ 保持有下界 $\sigma_{\min}>0$，则
$$
r_{\mathrm{stable}}(X^{(\ell)})=1+\frac{\sum_{k\ge 2}\sigma_k^2}{\sigma_1^2}\le 1+\frac{(n-1)\sigma_2^2}{\sigma_1^2}\longrightarrow 1,
$$
有效秩也在归一化奇异值分布集中到第一个分量时趋于 1。反过来，若均值 $\bar{x}^{(\ell)}\to 0$，则 $\sigma_1$ 也会衰减，整个矩阵趋于零矩阵；此时稳定秩的比值可能并不趋于 1，但 token 仍然不可区分，理解时应看 $\varepsilon_\ell$ 或相对量 $\varepsilon_\ell/\lVert X^{(\ell)}\rVert_F$。这说明“秩塌缩”在文献中常混合两种强度不同的现象：**谱秩/有效秩塌缩**（非主奇异值相对主角被压小）与**token 均匀化**（所有行收敛到同一个向量）。本页强调后者更强、更直接；仅有 $\operatorname{rank}(X)=1$ 并不必然意味着 token 完全相同，因为形如 $x_i=c_i v$ 的矩阵行之间可以相差非零标量，仍是秩一。

在 [Attention is Not All You Need](source:attention-rank-2021) 的一般分析中，作者用路径分解把纯注意力的输出展开为沿层传播的若干注意力路径之和，并结合有界性条件证明纯注意力网络的秩随深度双指数下降，token 表示趋于一致。本页引理 1 是抓住核心反馈环的透明特例，而不是对原定理全部技术条件的替代；原论文的结论为同行评议（ICML 2021），但其适用范围仍受其模型设定限制。

### 残差连接、MLP、多头与归一化的机制

**残差连接：保留恒等路径。** 加入残差后，$X^{(\ell+1)}=X^{(\ell)}+\operatorname{Attn}(X^{(\ell)})$。把多层展开，每一项对应选择“走注意力分支”还是“走恒等分支”的路径序列；纯注意力只保留每一步都走注意力分支的那一条路径，而残差让所有 $2^L$ 条混合路径都出现在和中，其中至少有一条全程恒等的路径直接携带 $X^{(0)}$。若把注意力更新写成 $U^{(\ell)}=\operatorname{Attn}(X^{(\ell)})$，则
$$
X_c^{(L)}=X_c^{(0)}+\sum_{\ell=0}^{L-1}U_c^{(\ell)}.
$$
即使每一步注意力分支都发生某种平均，中心化信息也不会被多层连乘归零，而是累加保留。若注意力分支本身是带下界的信号扰动，残差输出中心化范数满足 $\lVert X_c^{(L)}\rVert\ge \lVert X_c^{(0)}\rVert-\sum_\ell\lVert U_c^{(\ell)}\rVert$，深度增加时不会自动指数收缩。对梯度而言，$\partial X^{(\ell+1)}/\partial X^{(\ell)}=I+J_{\mathrm{attn}}^{(\ell)}$，恒等项给反向传播一条奇异值接近 1 的通路，缓解纯注意力中 Jacobian 连乘的低秩与病态问题。残差的代价是残差流范数随层数增长，需要归一化控制尺度；若某层注意力更新幅度远大于残差流本身，仍可能把信息冲淡，因此“有残差”不等于只看残差就够。

**逐位置 MLP：注入位置独立的非线性特征。** MLP 对每个 token 单独作用：$u_i=\operatorname{MLP}(x_i)$，再通过残差写入。它与注意力的关键差别是不跨 token 平均，因此不会直接把不同 token 拉向同一个加权平均；同时 ReLU/GELU/SwiGLU 等非线性与偏置项可以让原本只沿一维排列的 token 产生多维特征。例如，设所有 token 位于一条直线上 $x_i=a_i v$，单线性映射仍只能产生标量倍的方向；但若隐层为
$$
h_i=\phi(W_1x_i+b_1)=\phi(a_iW_1v+b_1)\in\mathbb{R}^{m},
$$
只要 $a_i$ 取值不同且 $W_1v,b_1$ 选择得一般，非线性后的 $h_i$ 在 $\mathbb{R}^m$ 中可张成多于一个方向，后续线性投影可把秩恢复到 $\min(n,m)$ 级别。这解释了为什么 MLP 与残差必须配合：如果 token 表示已在纯注意力中几乎相同，那么逐位置 MLP 对几乎相同的输入施加同一个函数，输出在利普希茨意义下仍然几乎相同，无法从相同输入中“无中生有”恢复 token 差异；残差先保留差异，MLP 再把差异非线性展宽。反过来，只有残差没有 MLP，网络可以维持秩但缺少逐位置特征变换容量，难以支持复杂 token 级映射。两者共同构成现代块打破秩塌缩的结构基础，也是 [Attention is Not All You Need](source:attention-rank-2021) 强调的主要结论。

**多头注意力：单层内的多子空间并行混合。** 多头把输入投影到 $H$ 个 $d_h$ 维子空间，各自计算 $A_hXW_{V,h}$ 后拼接再输出投影。单层内，若不同头学到不同的注意模式与 value 子空间，拼接结果可覆盖比单头更多的方向，提高单层表达与混合的丰富度。但需要保持清醒：每个头仍然做行随机凸组合，若没有恒等路径，多头也仍是“混合的乘积”，其输出秩受各头输出秩与输出投影共同约束；若各头高度冗余或 value 投影对齐，拼接并不能自动扩张秩。多头更多是提升单层容量与模式多样性，而不是替代残差与 MLP 提供跨层恒等通路。

**归一化：尺度控制与条件数改善。** LayerNorm/RMSNorm 将 token 或特征尺度拉回可控范围，防止残差流无界增长、softmax logits 因尺度漂移而过尖或过平，从而改善梯度条件数。但归一化本身不是“反塌缩定理”：在逐行归一化下，方向结构仍可能退化，甚至存在对称不动点（见下一节反例）；而且归一化改变了“秩”的度量，使分析必须在尺度受控的归一化表示上进行。工程前沿中的 QK-Norm、logit soft-capping 等设计主要缓解注意力的数值与稳定性问题，对秩保持是否有独立收益仍需要规模化的消融验证，不能直接等同于残差与 MLP 的理论地位。

## 算法、机制流程与复杂度

下面给出一个用于前向探测和消融实验的伪代码。它并不训练模型，而是在给定 token 矩阵与层配置的前提下，逐层记录中心化能量、最大偏移、谱指标、注意力熵与头输出冗余。实际检查时应把“测量”和“因果干预”分开：前者只说明表示是否退化，后者才帮助判断退化由哪个模块导致。

```text
Algorithm CollapseProbe(X, layers, options)
Input:
  X              token matrix, shape (B, n, d), B batches
  layers         list of L blocks; each block has H attention heads,
                 optional residual flag, optional MLP flag, norm type/position
  options        float precision, mask, probe_vectors, eps = 1e-12
Output:
  metrics[1..L]: eps_l, rel_energy_l, sigma_ratio_l, stable_rank_l,
                 effective_rank_l, mean_entropy_l, head_redundancy_l

for l = 1 to L do
    X_in <- X
    if block[l].norm_before_attention:
        Xn <- Norm(X_in)
    else:
        Xn <- X_in

    for h = 1 to H do
        Q_h <- Xn W_Q[h]; K_h <- Xn W_K[h]; V_h <- Xn W_V[h]
        S_h <- Q_h K_h^T / sqrt(d_h)
        if mask is causal:
            S_h <- S_h + causal_mask
        A_h <- row_softmax(S_h)
        O_h <- A_h V_h                  // shape (B, n, d_h)
    O <- concat_h(O_h) W_O              // shape (B, n, d)

    if block[l].residual:
        X <- X_in + O
    else:
        X <- O
    if block[l].mlp:
        if block[l].norm_before_mlp:
            X <- X + MLP(Norm(X))
        else:
            X <- X + MLP(X)

    // representation metrics, computed per batch then averaged
    xbar <- mean over tokens of X
    Xc <- X - broadcast(xbar to all tokens)
    eps_l <- max_i ||X[i] - xbar||_2
    rel_energy_l <- ||Xc||_F / (||X||_F + eps)
    sigma <- top singular values of X (SVD; or Lanczos for top 2)
    sigma_ratio_l <- sigma_2 / (sigma_1 + eps)
    stable_rank_l <- ||X||_F^2 / (sigma_1^2 + eps)
    p_k <- sigma_k^2 / (sum_j sigma_j^2 + eps)
    effective_rank_l <- exp(-sum_k p_k log(p_k + eps))
    mean_entropy_l <- average over B,h,i of
                      (-sum_j A_h[i,j] log(A_h[i,j] + eps)) / log(n)
    head_redundancy_l <- mean_{h < h'} cosine(flatten(O_h), flatten(O_h'))

    store metrics[l]
    // optional causal probes:
    if options.jvp_probes:
        run random JVP/VJP probes at layer l and record input-output
        gradient norm / singular value estimates
return metrics
```

**输入输出与流程。** 输入是 token 表示和带开关的模型层配置，输出是每层的表示几何指标与注意力统计量。流程遵循“归一化（可选）→ 多头注意力读写 → 残差/覆盖 → MLP 写入（可选）→ 指标计算 → 可选梯度探针”。通过把 `residual`、`mlp`、`norm` 逐项开关并保持宽度、深度、参数初始化与数据一致，可以把纯注意力、仅残差、仅 MLP、残差加 MLP 以及归一化变体放到同一实验框架下比较；通过记录每层指标而不是只看最后一层，可以观察塌缩是何时、以何种速率发生的。

**复杂度。** 设序列长度 $n$、模型宽度 $d$、头数 $H$、每头维度 $d_h=d/H$、MLP 隐层宽度 $d_{\mathrm{ff}}$。每层注意力打分与加权的时间复杂度为 $O(n^2d)$（按空间投影合并各头计算），MLP 为 $O(ndd_{\mathrm{ff}})$，层内归一化为 $O(nd)$。若对每层做完整 SVD 计算 $n\times d$ 矩阵的全部奇异值，复杂度为 $O(nd\min(n,d))$；若只需前两个奇异值，用截断方法在中小规模下可做到约 $O(nd)$ 每次迭代、依赖所需精度与迭代次数。头输出相似度计算量为 $O(H^2nd_h)$，注意力熵为 $O(Hn^2)$。因此单层总时间约为
$$
O\big(n^2d+ndd_{\mathrm{ff}}+nd\min(n,d)+Hn^2\big),
$$
整体再乘层数 $L$。显存方面，不保留各头矩阵时一层的主体为 $O(nd+n^2)$（若存所有 $A_h$ 则为 $O(Hn^2)$）；反向传播保存激活时随 $L$ 线性增长。若每个层做一次 JVP/VJP 梯度探针，成本与一次前向或反向同阶。

**数值与失效条件。** 第一，在小规模玩具模型上应使用 float64，并记录 $\varepsilon_\ell$ 的对数或相对量；半精度下小的奇异值和 $\varepsilon$ 会下溢或被舍入噪声掩盖，使“秩塌缩”看起来比实际更早或更晚。第二，注意力熵要除以 $\max(\ln n,1)$ 并在 mask 与 padding 上取有效位置；不同序列长度的熵不可直接横比。第三，SVD 阈值 $\tau$ 的选择会影响普通秩数值；应优先报告 $\sigma_2/\sigma_1$、稳定秩与有效秩等连续量。第四，以上伪代码只做测量，无法单凭曲线证明因果；要配合开关模块、随机重初始化、激活替代、跨 seed 与跨模型复验。

## 手算示例

用一个三 token、二维表示的单层纯注意力例子完整核算收缩与谱退化。为让手算简洁，取 $W_Q=W_K=W_V=W_O=I$，并把缩放因子吸收到 logits 中，令 $s_{ij}=x_i^Tx_j$（改变温度只改变收缩常数，不改变机制）。设初始 token 矩阵
$$
X=\begin{pmatrix}1 & 0\\ 0 & 1\\ 1 & 1\end{pmatrix},\qquad x_1=(1,0),\ x_2=(0,1),\ x_3=(1,1).
$$

**第一步：计算初始统计量。** token 均值为
$$
\bar{x}=\frac{x_1+x_2+x_3}{3}=\Big(\frac23,\frac23\Big)\approx(0.6667,0.6667).
$$
三个中心化偏移为
$$
x_1-\bar{x}=(0.3333,-0.6667),\quad x_2-\bar{x}=(-0.6667,0.3333),\quad x_3-\bar{x}=(0.3333,0.3333),
$$
其欧氏范数分别为 $\sqrt{5}/3\approx0.7454$、$\sqrt{5}/3\approx0.7454$、$\sqrt{2}/3\approx0.4714$，所以
$$
\varepsilon_0=\max_i\lVert x_i-\bar{x}\rVert_2\approx0.7454.
$$

**第二步：计算 logits 与注意力权重。** 两两点积给出对称矩阵
$$
S=XX^T=\begin{pmatrix}1 & 0 & 1\\ 0 & 1 & 1\\ 1 & 1 & 2\end{pmatrix}.
$$
逐行做 softmax。令 $e\approx2.71828$，$e^2\approx7.38906$。对第一行 logits $(1,0,1)$，softmax 分母为 $2e+1\approx6.43656$，权重为
$$
\Big(\frac{e}{2e+1},\frac{1}{2e+1},\frac{e}{2e+1}\Big)\approx(0.4223,0.1554,0.4223).
$$
第二行 logits $(0,1,1)$ 的分母同为 $2e+1$，权重为 $(0.1554,0.4223,0.4223)$。第三行 logits $(1,1,2)$ 的分母为 $2e+e^2\approx12.82562$，权重为
$$
\Big(\frac{e}{2e+e^2},\frac{e}{2e+e^2},\frac{e^2}{2e+e^2}\Big)\approx(0.2119,0.2119,0.5761).
$$
于是
$$
A\approx\begin{pmatrix}0.4223 & 0.1554 & 0.4223\\ 0.1554 & 0.4223 & 0.4223\\ 0.2119 & 0.2119 & 0.5761\end{pmatrix}.
$$

**第三步：计算输出并检查收缩。** 输出 $Z=AX$，逐行计算：
$$
z_1=0.4223x_1+0.1554x_2+0.4223x_3\approx(0.8446,0.5777),
$$
$$
z_2=0.1554x_1+0.4223x_2+0.4223x_3\approx(0.5777,0.8446),
$$
$$
z_3=0.2119x_1+0.2119x_2+0.5761x_3\approx(0.7880,0.7880).
$$
输出均值为 $\bar{z}\approx(0.7368,0.7368)$，三个中心化偏移为
$$
z_1-\bar{z}\approx(0.1078,-0.1591),\quad z_2-\bar{z}\approx(-0.1591,0.1078),\quad z_3-\bar{z}\approx(0.0513,0.0513).
$$
对应范数约为 $0.1922$、$0.1922$、$0.0725$，因此
$$
\varepsilon_1=\max_i\lVert z_i-\bar{z}\rVert_2\approx0.1922.
$$
从 $\varepsilon_0=0.7454$ 到 $\varepsilon_1=0.1922$，单层已下降约 74%；注意 $\varepsilon_0^2\approx0.5556$，观察到的有效系数 $\varepsilon_1/\varepsilon_0^2\approx0.346$。本页引理给出的常数界为 $C=nR\lVert W_Q\rVert\lVert W_K\rVert=3\sqrt2\approx4.243$（这里无 $1/\sqrt d$ 缩放；$R=\max_i\lVert x_i\rVert=\sqrt2$）。检验：$C\varepsilon_1\approx4.243\times0.1922\approx0.815<1$，所以从第 1 层起已进入可保证二次衰减的区间，引理预测下一步 $\varepsilon_2\le C\varepsilon_1^2\approx4.243\times0.03695\approx0.157$；该最坏情形上界偏松，但说明收缩趋势会继续加速。

**第四步：检查谱指标。** 对 $X$ 计算 $X^TX=\begin{pmatrix}2&1\\1&2\end{pmatrix}$，特征值为 $3$ 与 $1$，故奇异值为 $\sigma_1=\sqrt3\approx1.732$、$\sigma_2=1$，第三个奇异值为 0。此时
$$
r_{\mathrm{stable}}(X)=\frac{\lVert X\rVert_F^2}{\sigma_1^2}=\frac{4}{3}\approx1.333,
$$
有效秩为 $\exp(-0.75\ln0.75-0.25\ln0.25)\approx1.754$。对输出 $Z$ 计算 $Z^TZ$，得到近似
$$
Z^TZ\approx\begin{pmatrix}1.6682 & 1.5969\\ 1.5969 & 1.6682\end{pmatrix},
$$
其特征值为 $3.2655$ 与 $0.0709$，所以 $\sigma_1(Z)\approx1.807$、$\sigma_2(Z)\approx0.266$。于是
$$
r_{\mathrm{stable}}(Z)\approx\frac{3.3363}{3.2655}\approx1.022,\qquad r_{\mathrm{eff}}(Z)\approx1.108,
$$
而 $\sigma_2/\sigma_1$ 从 $1/\sqrt3\approx0.577$ 降到约 $0.266/1.807\approx0.147$。这组数字给出一个重要提醒：输出矩阵的 Frobenius 范数并没有塌掉（$\lVert Z\rVert_F\approx1.827$ 相对 $\lVert X\rVert_F=2$ 变化不大），甚至最大奇异值略有上升，但第二个奇异值被显著压小，稳定秩和有效秩都快速逼近 1。若只观察向量范数或损失值，容易忽略这种方向性的秩塌缩；必须看相对谱指标或中心化能量。

## 变体、比较与权衡

**表 2　结构组件对秩塌缩的作用、代价与失效条件**

| 组件/机制 | 对表示的机制作用 | 对秩塌缩的效应 | 代价与失效条件 |
|---|---|---|---|
| 纯注意力堆叠（无残差、无 MLP） | 逐层行随机混合，logits 由 token 双线性生成 | 典型条件下 $\varepsilon$ 双指数收缩，有效秩趋于 1 | 强依赖有界性与非退化假设；尖注意力可暂时保持秩；整体可能缩向零 |
| 残差连接 | 增加恒等路径，保留 $X_c$ 与梯度直通 | 打破单一注意力路径主导，维持稳定秩与梯度条件 | 残差流范数随深度增长，需要归一化；注意力更新过大时仍可淹没旧信息 |
| 逐位置 MLP | 对每个 token 独立做非线性特征变换并写回 | 可把低维曲线映射成多方向特征，恢复或扩张秩 | 无残差时若 token 已趋同则无法恢复差异；参数量与计算量随 $d_{\mathrm{ff}}$ 增加 |
| 多头注意力 | 单层内多个投影子空间并行混合 | 提高单层模式与输出方向容量，缓解单头瓶颈 | 头可能功能冗余；无残差时仍受混合收缩约束；注意力代价随 $n^2$ 增长 |
| LayerNorm / RMSNorm | 控制尺度与条件数，稳定 logits 与梯度 | 防止尺度塌缩或爆炸，间接改善方向保持 | 不提供跨层恒等通路；归一化改变秩度量，存在对称不动点与统计口径问题 |
| QK-Norm / logit 限幅（工程前沿） | 限制注意力 logits 幅度与尖峰 | 主要改善数值稳定与训练稳定性 | 对秩塌缩无直接理论保证；规模验证有限，多为预印本或技术报告；可能影响精确检索/复制 |

**为什么选 A 而不是 B。** 从机制上看，残差解决“信息与梯度如何跨层传播”的问题，MLP 解决“每个位置如何做非线性特征变换并增加新方向”的问题，两者分工不同，因此现代 Transformer 块通常同时保留。只用归一化或多头无法替代恒等路径：归一化更多是尺度与优化条件工具，多头更多是单层容量工具；若堆叠很深且注意力分支持续占主导，仍然可能出现表示趋同或梯度病态。反过来，只加残差而不加 MLP，虽然保住了初始差异与梯度通道，但每层更新仍以线性混合与受控的 value 投影为主，单 token 的非线性容量不足；只加 MLP 而不加残差则无法保证深层信息不被最新一层注意力覆盖，且在表示已经均匀时逐位置 MLP 也无法把相同输入变成不同输出。

**宽度与深度的权衡。** 增大宽度 $d$、头数 $H$ 或 MLP 隐层 $d_{\mathrm{ff}}$ 可以增加单层可容纳的方向数与参数容量，但计算与显存成本大致线性或超线性上升；增加深度则带来更多路径组合，却同时放大纯注意力收缩的层数因子。残差的工程价值在于把“深层可训练性”的成本从依赖无穷宽或特殊初始化，转为用恒等连接和归一化控制信号；MLP 则负责提供逐位置的非线性容量。因此，讨论“深层退化”时不应只看单一架构组件，而应比较固定算力、固定参数量下的组合消融，而不是把不同宽度、不同训练步数的结果混在一起。

**表 3　注意力熵、头多样性、梯度显著图与因果指标的辨析**

| 指标 | 测量对象 | 能说明什么 | 不能推出或失效情形 |
|---|---|---|---|
| 注意力熵 $\bar H$ | 单层各行 softmax 分布的集中程度 | 权重是否尖锐或均匀，可作为分布形状的摘要 | 不等价于秩塌缩或头的重要性；尖注意力可能是复制、位置捷径或大 logits；均匀注意力在有残差时可仅注入共同偏移；受 mask、序列长度与尺度影响 |
| 头多样性（模式/输出相似度） | 不同头的注意力图或输出子空间差异 | 描述头之间的表示冗余程度 | 模式不同不等于功能不同；不同头可输出高度相关或可被剪枝；需同时测量输出子空间与消融影响 |
| 梯度/显著图/梯度秩 | 损失对输入、激活或权重的局部敏感度 | 反映局部训练信号与优化条件数线索 | 不等于因果贡献；softmax 饱和、残差旁路、归一化与头间备份都可造成显著图失真；低秩梯度不等于无信息 |
| 表示秩/中心化能量/稳定秩 | token 表示的几何与谱分布 | 直接度量本单元讨论的秩塌缩与 token 趋同 | 低秩本身不必然有害（任务可能只需少数方向）；对尺度与层位置敏感；需和任务性能、干预一起看 |
| 消融/激活修补/路径干预 | 干预某组件或激活后的性能变化 | 更接近“该组件对当前任务是否因果必要” | 成本高、覆盖任务与数据有限；结论可能依赖具体样本、seed 与模型版本，需多模型复验 |

注意力熵、头多样性与梯度可解释性之所以不等价，根本原因是它们描述的是不同对象：**注意力熵**描述单层权重矩阵 $A$ 的行分布形状，**头多样性**描述多个 $A_h$ 或输出 $O_h$ 之间的冗余关系，**梯度/显著图**描述损失对参数的局部导数，而**秩**描述 token 表示矩阵 $X$ 的奇异值结构。它们之间可以有统计相关，但没有逻辑上的等价关系。低熵注意力完全可能是对单个锚点 token 的尖锐关注：若所有 query 都关注同一 token，注意力矩阵秩为 1，但若残差保留原始 token 表示，输出 $X+\operatorname{Attn}(X)$ 仍可保持满秩；反过来，高熵注意力（接近均匀）在没有残差时会把所有 token 混成均值，秩确实塌缩，但在残差网络中均匀注意力分支只相当于给每个 token 加同一个偏移，未必破坏秩。头多样性也是同理：两个头的注意力图差异很大，但如果它们的 value 投影把差异映射到同一个任务方向，输出可能高度冗余；而两个注意力图相似的头可能在数值细节上贡献不同，需要以输出子空间和消融效果为准。

在方法学上，[In-context Learning and Induction Heads](source:induction-heads-2022) 一类工作提醒我们：观察注意力模式与模型能力的时间相关只是线索，真正的机制主张需要通过消融、激活修补、路径干预和多模型复验来支持；同时该来源是预印本/工程报告，不能把其特定设置下的结论直接当作所有训练规模下的普遍定律。对本单元而言，诊断秩塌缩同样不能只看注意力熵或某张梯度热力图，而应同时报告中心化能量、谱比例、任务表现和干预结果。

## 成立条件、反例、误区与局限

**误区一：“注意力熵越低，头越健康、表示秩越稳。”** 反例很直接：若注意力矩阵是置换矩阵（每个 token 只关注一个位置），其每行都是 one-hot，熵达到最小值 0，但输出 $AX$ 只是把各 token 的行重新排列，秩可以完全保持；相反，若所有行都是均匀分布 $(1/n,\dots,1/n)$，熵达到最大值，若没有残差则输出是每个 token 都相同的均值向量，秩塌缩到 1。可见熵与秩的关系方向依赖具体机制，不能用“熵低就是好”。真实模型中还存在尖锐关注位置偏置、标点或高范数 token 的捷径头；这种低熵注意力未必贡献语义，甚至可能在长上下文偏移时失效。熵只应作为描述性统计量，与表示谱指标和任务因果实验配合使用。

**误区二：“头越多、注意力模式越不同，表示秩就越高、越不会塌缩。”** 多头的拼接输出是 $H$ 个分支的拼接再线性投影，其秩受各分支输出秩与投影秩共同限制。若每个头在纯注意力设定下都趋于行均匀，那么拼接起来的 $H$ 个分支仍然把不同 token 映射到相同的平均向量，输出秩至多为 1；即使各头模式不同，也可能只是同一组信息的不同冗余表示，头剪枝后性能不变。另一方面，没有残差时多头仍缺少恒等路径，不能从结构上保证跨层信息保持。因此“多头可提升容量”与“多头保证反塌缩”是两个不同强度的命题，前者是架构设计的合理直觉，后者需要条件化理论或消融证据。

**误区三：“某个头的注意力权重大，或某个输入梯度大，就说明它是该能力的因果机制。”** 注意力权重只衡量信息流向的混合系数，不衡量被混合的 value 是否携带任务相关信息；一个头可能把权重集中到某 token，但其输出投影到与任务无关的子空间。梯度更局部：softmax 饱和时 logits 即使改变模型行为，也可能产生接近零的梯度；残差旁路与归一化会重新分配敏感度；多个头之间存在备份（一个头被消融后另一个补偿），使单头显著图低估整体因果作用。Op 级的梯度秩低也不能自动解释为“模型没学到东西”：梯度低秩可能来自损失函数的局部几何、batch 统计或初始化尺度。判断因果贡献应做激活修补、组件消融、路径干预与随机对照，并说明结论适用的任务和模型范围。

**反例四：不要把“双指数秩塌缩”理解为“任何纯注意力在有限层必然精确塌到秩一非零向量”。** 首先，普通秩是离散量，而 $\varepsilon$ 与奇异值是连续的；所谓双指数衰减是对偏差与谱量的渐近/上界陈述，不是说某层之后精确秩突然变成 1。其次，若输入 token 均值为零且没有归一化，纯注意力可能先让 token 整体尺度持续缩小，最终趋近零矩阵（秩 0 的极限），而在每一个有限层，如果我们只看精确秩，它可能仍保持大于 1；此时应观察 $\varepsilon_\ell$ 或归一化后的谱比例。再次，如果按常规定义把逐行归一化纳入注意力块，结论不能按字面无条件推广：取三维空间中的三个零均值、单位方差且两两内积相等的 token
$$
u_1=\frac{(2,-1,-1)}{\sqrt2},\quad u_2=\frac{(-1,2,-1)}{\sqrt2},\quad u_3=\frac{(-1,-1,2)}{\sqrt2},
$$
它们满足 $\sum_i u_i=0$、$\lVert u_i\rVert^2=3$、$u_i^Tu_j=-3/2$（$i\ne j$）。在恒等 $Q/K/V$ 投影且缩放为 $1/\sqrt3$ 时，每行 logits 的排列相同，只是自身位置与其余位置的权重不同；设自身权重为 $a$、其余为 $b$，则输出为 $au_i+b\sum_{j\ne i}u_j=(a-b)u_i$，因为 $\sum_{j\ne i}u_j=-u_i$。逐行 LayerNorm 再把 $(a-b)u_i$ 映射回 $u_i$（每个 $u_i$ 已零均值、单位方差且 $a-b>0$），于是残差-free 的注意力加归一化存在一个保持秩 2 的不动点。这个构造不是说原论文的定理有误，而是强调：定理的精确条件、归一化位置、权重与输入假设决定了结论能否直接外推；面对具体架构必须逐项核对。

**误区五：“表达力结论说明深层注意力一定能训练出复杂算法，不会退化。”** 表达力回答的是“是否存在一组权重在给定深度、头数和位置编码下实现某类函数或算法”，例如 RASP 风格的注意力程序刻画了特定计算模型的能力；它不保证优化过程能找到这些权重，也不保证中间层表示保持满秩或梯度稳定。存在可实现的权重与几乎所有随机初始化都容易陷入退化表示是两回事。本单元讨论的秩塌缩属于表示几何与可训练性层面，与 [表达力与计算模型](unit:core.arch.theory.expressivity) 中的正结果是正交的：前者说明无残差纯堆叠为何在深层变成近似平均器，后者说明有足够结构与时序控制时可以表达算法。把两者混为一谈，会得出“既然 Transformer 图灵完备/可模拟电路，就不需要担心深层退化”的错误结论。

**局限与需要谨慎外推之处。** 第一，主结论来自简化模型：单头/多头纯注意力、无残差、无 MLP、通常也无归一化的设定；真实模型有残差流、Pre-LN/RMSNorm、门控 MLP、RoPE/位置编码、因果 mask、MoE、GQA/MLA，甚至混合 SSM。每一种组件都可能改变收缩常数、引入额外路径或改变秩的度量方式。第二，实验验证多在小规模、可控设置的模型或视觉 Transformer 变体上完成，难以直接按比例外推到十亿级以上、多阶段训练的大语言模型；规模变化会同时改变初始化、学习率、归一化位置与数据分布。第三，低秩不一定坏：许多任务的有效解本就位于低维子空间，模型也可以利用低秩表示与低秩梯度；把“秩低”直接等同于“能力差”会忽略任务需求、参数效率与优化稳定性之间的权衡。第四，中心化能量、稳定秩与有效秩各有尺度偏差；在有 LayerNorm 的模型中，范数被归一化后谱指标才具有跨层可比性。第五，因果解释仍需干预实验；本页的机制分析给出的是可检验假说和诊断工具，而不是对所有深层不稳定性唯一原因的总结。综合而言，该分析基于简化无残差模型，其结论必须谨慎外推到实际架构，并始终与缩放实验和可复现消融相互校验。

## 前沿与开放问题

本页核验并绑定的原始来源截至 2023 年：核心理论来自同行评议的 [Attention is Not All You Need](source:attention-rank-2021)（ICML 2021）；表达力对照来自同行评议的 [Thinking Like Transformers](source:rasp-2021)（ICML 2021）；头机制与因果验证的方法学参考来自预印本/工程报告 [In-context Learning and Induction Heads](source:induction-heads-2022)，引用时需注意其未经期刊同行评议的性质。2024 年以后，围绕深度可训练性、残差流几何、归一化与注意力稳定性的研究继续大量出现，其中不少以预印本、会议论文或厂商技术报告发布，版本与结论更新很快；本页不虚构未核验的具体条目与来源 ID，而是按问题归纳当前争议与开放方向。结合技术演进背景，近年前沿架构探索中的 QK-Norm、logit soft-capping、混合 SSM 与注意力、MLA 与多 token 预测等，也在工程上部分回应了深层稳定性与注意力尖峰问题，但多数新架构仅在有限规模验证，理论分析与大规模训练现实仍有距离。

开放问题一：**在真实残差架构中什么才算“秩塌缩”？** LayerNorm/RMSNorm、QK-Norm、GQA/MLA 等改变了尺度与注意力几何；Frobenius 范数、中心化能量、稳定秩、有效秩与 token 余弦相似度可能给出不同排序。需要尺度不变、归一化位置无关、能跨层和跨模型比较的诊断定义，并区分“整体尺度衰减”“方向谱集中”与“token 均匀化”。

开放问题二：**残差流范数增长与归一化的交互。** 残差让信息与梯度跨层传递，但残差流范数会随深度增大；Pre-LN/Post-LN、RMSNorm 以及高范数异常 token 都会改变 softmax 的温度与有效秩。为何某些模型出现极端 logits 尖峰或大量高范数 token，以及这些现象与表示秩、长上下文检索能力之间是因果还是伴随关系，仍缺少统一解释。

开放问题三：**深度、宽度、头数与参数效率的算力约束最优分配。** 本单元的机制表明，在没有恒等路径时增加深度会放大收缩；有残差与 MLP 时，深度又带来路径组合和表示 refinement。但固定训练和推理算力下，应该把预算更多给层数、宽度、MLP 扩展、头数还是混合 SSM，尚缺少统一基准与理论指导。多头与稀疏化（MoE）能否在秩保持和计算效率之间取得更好折中，也是有待规模验证的问题。

开放问题四：**低秩表示与关键能力的关系。** 复制、检索、上下文学习与算法推理是否需要高秩，取决于任务和读取方式。残差网络中的归纳头、复制头等依赖跨层头组合，而 [In-context Learning and Induction Heads](source:induction-heads-2022) 仅提供了预印本层面的机制线索；在不同规模、不同数据与不同架构下，秩塌缩究竟是能力瓶颈、训练早期现象，还是可被残差流和归一化规避的次要问题，仍存在争议，需要跨模型、跨 seed 的因果干预与缩放实验。

开放问题五：**解释性指标与因果机制的桥接。** 注意力熵、头输出相似度、梯度显著图和有效秩都是廉价的观察量，但它们与任务因果贡献之间没有必然对应。如何把表示几何指标与激活修补、路径消融、电路分析结合成可复现的证据链，如何在多头冗余与混合架构（注意力+SSM）中定义可解释的因果单元，仍是开放的方法论问题。理论上，也仍缺少在包含残差、归一化、MLP 的实际架构下，对表示秩给出非平凡下界或稳定训练保证的完整刻画；现有结果多依赖简化假设，与大规模训练现实之间仍有距离。

## 自测与面试追问

以下题目用于自测概念、推导与实验设计，**不是企业面试真题**，也不代表任何公司的面试题库。

**题 1（概念与机制）.** 为什么说纯注意力的秩塌缩是“双指数”而不是普通的指数衰减？请用 token 偏移量与注意力权重的关系解释。

*答案要点*：注意力输出是行随机权重对 value 的凸组合；当 token 相对均值的偏移为 $\varepsilon$ 时，query/key 的差异也为 $O(\varepsilon)$，导致不同 query 的 logits 差异与 softmax 行差异为 $O(\varepsilon)$；同时被加权的 value 相对均值的偏移也是 $O(\varepsilon)$。两者相乘使输出偏移为 $O(\varepsilon^2)$，即每层平方一次，展开后指数为 $2^\ell$。普通指数衰减对应固定的线性收缩矩阵，而这里的收缩强度随表示趋近而增强。

**题 2（推导与手算）.** 设某纯注意力层满足递推 $\varepsilon_{\ell+1}\le 2\varepsilon_\ell^2$，且 $\varepsilon_0=0.1$。分别计算 $\varepsilon_1,\varepsilon_2,\varepsilon_3$，并与线性递推 $\varepsilon_{\ell+1}=0.5\varepsilon_\ell$ 降到 $10^{-4}$ 以下所需层数作对比。

*答案要点*：二次递推下 $\varepsilon_1\le2\times0.01=0.02$，$\varepsilon_2\le2\times(0.02)^2=8\times10^{-4}$，$\varepsilon_3\le2\times(8\times10^{-4})^2=1.28\times10^{-6}$，三层已跨过 $10^{-4}$。线性递推为 $0.1\times0.5^\ell$，需要 $0.5^\ell\le10^{-3}$，即 $\ell\ge\lceil\log_2 1000\rceil=10$ 层。可见平方收缩在进入 $2\varepsilon<1$ 的区间后优势急剧扩大；若初始 $\varepsilon_0$ 使 $2\varepsilon_0\ge1$，则需从满足条件的层开始套用收缩界。

**题 3（机制与架构设计）.** 分别考虑“只有残差、没有 MLP”和“只有 MLP、没有残差”的深堆叠，它们各自能解决什么、不能解决什么？为什么现代 Transformer 块通常两者都要？

*答案要点*：只有残差：恒等路径保持初始 token 差异与梯度，避免纯注意力的多层连乘平均；但缺少逐位置非线性变换，单 token 特征容量有限，注意力分支仍可能输出较大的同向更新。只有 MLP：逐位置非线性可以生成多方向特征、扩张秩，但注意力层仍然每隔一层把 token 混合并覆盖；一旦表示已经趋同，逐位置 MLP 对几乎相同的输入施加相同函数，几乎无法恢复 token 间差异，而且没有恒等路径保证深层梯度与初始信息。两者结合：残差保留差异与梯度通道，MLP 在保留的差异上做非线性展开并写回，注意力负责跨 token 路由，从而实现深层的表达与稳定训练。多头与归一化可进一步改善单层容量和尺度条件，但不替代这一基本分工。

**题 4（诊断与辨析）.** 你在第 20 层观察到注意力熵明显下降、几个头的注意力图很相似。能否据此判断模型发生了秩塌缩？还需要测量或检查哪些量？请给出至少三种替代解释。

*答案要点*：不能。注意力熵只描述 $A$ 的行分布形状，头图相似也只说明模式冗余；它们都不是 token 表示矩阵 $X$ 的谱指标。需要补充：逐层中心化能量 $\varepsilon_\ell/\lVert X\rVert_F$、$\sigma_2/\sigma_1$、稳定秩/有效秩、token 余弦相似度、残差流范数与 logits 尺度、因果消融（去掉残差/MLP 对照）、不同 seed 与不同 batch 的稳定性检查。替代解释包括：(a) 尖注意力是位置偏置或单 token 捷径，但残差保持表示秩；(b) logits 因尺度或 QK 权重增大而变尖，并非表示趋同；(c) 头图相似但输出 value 方向不同、功能并不冗余；(d) 熵下降发生在局部层，但 MLP 与残差在下一层重新扩张了谱。

**题 5（研究设计与外推边界）.** 设计一个 toy 实验验证深度导致的秩塌缩及残差/MLP 的缓解作用。怎样控制位置编码、归一化、初始化、精度与参数量，才能避免结论被混杂因素解释？

*答案要点*：固定 $n,d$、头数、初始化分布与训练数据，依次比较：纯注意力堆叠、仅加残差、仅加 MLP、残差+MLP、再加 Pre-LN/RMSNorm，以及不同深度 $L$ 的对照。为避免尺度因素与精确秩混淆，使用 float64，记录对数 $\varepsilon_\ell$、相对中心化能量、$\sigma_2/\sigma_1$、稳定秩与有效秩，而不仅看普通秩或注意力熵。固定总参数量或报告参数量，比较深度变化时同步报告宽度；固定位置编码类型（无位置、可学习、正弦）和 mask 设置；每个配置跑多个 seed 并报告方差；加入随机重初始化和激活修补以检验因果；在小规模结论外推到大模型前，明确架构差异（QK-Norm、门控 MLP、MoE、混合注意力），避免把 toy 设定下的常数和速率当成真实模型的普遍规律。

## 参考资料与覆盖检查

参考资料（与题目简报绑定且可在来源库核验的条目）：

1. [Attention is Not All You Need: Pure Attention Loses Rank Doubly Exponentially with Depth](source:attention-rank-2021) — Dong et al.，ICML 2021，同行评议论文；本单元秩塌缩主定理与路径分析的核心来源。
2. [In-context Learning and Induction Heads](source:induction-heads-2022) — Olsson et al.，2022，预印本/工程报告；用于说明头机制、残差流背景及“相关性需因果验证”的方法学边界，引用时不应把其特定规模下的观察当作普遍定律。
3. [Thinking Like Transformers](source:rasp-2021) — Weiss et al.，ICML 2021，同行评议论文；用于对照表达力与可训练性/表示几何的区别，不提供秩塌缩定理本身。

**覆盖检查。** 本单元逐项覆盖知识数据中的要点：第一，纯注意力反复矩阵乘与双线性 logits 反馈使 token 表示趋同、输出秩随深度衰减，在“严格定义、符号与假设”中区分了秩与 token 均匀化，在“推导、证明与机制”中给出完整的单层二次收缩证明并展开为双指数界（并说明简报中“随层数指数衰减”的更精确表述是双指数），在“手算示例”中以 3 token 例子核算 $\varepsilon$ 与奇异值变化。第二，残差连接保留恒等路径、MLP 提供逐位置非线性并打破秩塌缩，在机制小节、表 2 与反例/设计题中从路径分解、Jacobian 恒等项和逐位置非线性扩张秩三个角度解释，并说明两者为何需要配合。第三，注意力熵、头多样性与梯度可解释性并不等价，在表 3、“误区一至三”与自测题 4 中系统辨析，并结合预印本来源强调因果干预与多模型复验。第四，该分析基于简化无残差模型、结论需谨慎外推到实际架构，在假设 A1–A5、反例四、局限段与开放问题中明确列出归一化不动点、尺度退化、精确秩与有效秩差异、mask 与残差/MoE/混合架构等边界。

**与相邻单元的边界。** [表达力与计算模型](unit:core.arch.theory.expressivity) 讨论 RASP、电路类与形式语言视角下“哪些函数/算法可被特定深度的 Transformer 表示”，回答存在性问题；本单元讨论纯注意力堆叠在没有恒等路径时的表示几何收缩、token 趋同与深层可训练性，回答动力学与结构必要性问题。两者相互补充：表达力结论不保证可训练或不塌缩，秩塌缩分析也不否定构造性表达力结果。[归纳头、上下文学习与机理电路](unit:core.arch.theory.circuits) 聚焦真实残差 Transformer 中可观测的头组合、复制与上下文学习电路，回答“哪些具体机制在训练后出现”；本单元则解释残差流为何是这类跨层机制的必要基础，以及不能把注意力权重/熵直接当成因果解释。[长度泛化、捷径与知识存储](unit:core.arch.theory.generalization) 讨论训练分布、长度外推与知识提取的条件，与本单元共享“简化模型结论需实验校验”的方法论，但关注对象是泛化边界而非层深导致的谱退化。


**2024 年以后的相关来源（项目来源库延伸条目，非简报绑定，用于前沿与边界对照）：**

- [Position: Solve Layerwise Linear Models First to Understand Neural Dynamical Phenomena (Neural Collapse, Emergence, Lazy/Rich Regime, and Grokking)](source:layerwise-linear-2025)：ICML 2025 position 论文，主张先用逐层线性模型分析神经塌缩、涌现、懒惰/丰富机制与 grokking，可作为深层退化与秩塌缩机制讨论的 2025 年理论对照；其立场性结论需结合具体架构与实验核验。
- [A Primer on the Inner Workings of Transformer-based Language Models](source:mech-primer-2024)：2024 年综述，系统梳理 Transformer 内部机制、电路与可解释性方法，可为秩塌缩与深层表示退化的机制分析提供背景。

## 版本与复核说明

本页依据主题简报与上述绑定来源编写，复核日期为 2026-12-24（见 frontmatter 的 `reviewed` 字段）。文中对 2024 年以后的前沿方向仅作问题层面的归纳，未编造具体论文、年份或来源 ID；若后续补充 2024 年后的来源，应重新核对预印本/同行评议状态、模型规模、训练配置与复现条件。
