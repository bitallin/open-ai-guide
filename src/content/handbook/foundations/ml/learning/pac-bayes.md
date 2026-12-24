---
uid: fnd.ml.learning.pac-bayes
kind: unit
title: PAC-Bayes、压缩界与最小描述长度
description: 从变化测度推导 PAC-Bayes 界，解释先验—后验 KL 复杂度、Gibbs 风险与压缩/前缀码界，并梳理最小描述长度与 Kolmogorov 复杂度的联系、局限和深度网络应用条件。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要 PAC-Bayes、压缩界与最小描述长度

前四个单元从不同角度给出泛化界：VC 维用假设类的组合容量，Rademacher 复杂度用损失类与随机符号的经验过程，稳定性用算法对单样本扰动的敏感度。它们共同的限制是**最坏情形且通常是假设类/算法的均匀界**：对深度网络，假设类 VC 维巨大、Rademacher 的解析上界常指数级、稳定性参数难以紧致。于是研究者转向两条与“信息/编码”相关的路线。

第一条是 **PAC-Bayes**。它不再要求假设类小，而是允许一个随机化预测器：先固定一个**先验分布** $P$（在看到数据之前选定），训练后得到任意**后验分布** $Q$（可以依赖训练数据），预测时从 $Q$ 采样一个假设 $h$ 再输出 $h(x)$。PAC-Bayes 界把 $Q$ 的总体 Gibbs 风险与经验 Gibbs 风险之差，控制为 $\sqrt{(D_{\mathrm{KL}}(Q\|P)+\log(\cdot))/(2n)}$ 量级。这里 $D_{\mathrm{KL}}(Q\|P)$ 度量“数据与优化把先验 $P$ 推离了多远”；如果 $Q$ 把质量放在先验认为不可能的假设上，KL 大，界就松；如果 $Q$ 很接近 $P$，KL 小，但经验风险可能高，二者形成权衡。PAC-Bayes 的美妙之处在于：界对所有 $Q$ **同时**成立，所以可以直接用数据优化 $Q$（甚至把界本身作为训练目标），而不需要预先固定单个假设。

第二条是 **压缩界、最小描述长度（MDL）与 Kolmogorov 复杂度**。它们从“描述一个模型/假设需要多少比特”解释泛化：如果学习算法能用一个较短的编码（或由少量训练样本压缩重构）指定假设，那么可能被该编码选中的有效假设就不多，泛化就有希望。MDL 用两段码长 $L(h)+L(S\mid h)$ 平衡模型复杂度与拟合；Kolmogorov 复杂度 $K(h)$ 则用“输出 $h$ 的最短程序长度”给出理想化的不可计算版本。它们与 PAC-Bayes 的联系很直接：若先验 $P(h)$ 来自前缀码，则 $D_{\mathrm{KL}}(\delta_h\|P)\le |\mathrm{code}(h)|\ln2$，PAC-Bayes 立即变成 Occam/压缩界。

必须提前澄清三个边界：第一，PAC-Bayes **不是贝叶斯后验推断**，$Q$ 不需要等于 $P(h\mid S)$，它是一个频率派高概率泛化证书，且只处理随机化预测器的 Gibbs 风险；后验计算与不确定性建模属于 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。第二，标准 PAC-Bayes 定理要求损失有界（如 $[0,1]$）、先验 $P$ 独立于数据，数据依赖先验需要额外处理；第三，压缩界/MDL/Kolmogorov 复杂度提供的是理解框架，不是自动可用的紧界：参数文件的大小可能巨大、Kolmogorov 复杂度不可计算、MDL 需要选择编码与模型族。

学完本单元，你应能：

- 写出 PAC-Bayes 定理与先验/后验 KL 复杂度、Gibbs 风险的定义，并用变化测度 + Hoeffding 推导平方根界（并说明 $\log$ 因子与常数为何因证明而异）；
- 说明随机化预测器与 Gibbs 风险、多数票风险之间的关系（0-1 损失下多数票风险 $\le2$ 倍 Gibbs 风险的条件）；
- 从前缀码推导压缩/Occam 界，区分参数压缩与样本压缩，并说明 MDL 两段码与 Kolmogorov 复杂度的联系、计算差别与不可计算性；
- 讨论界紧致性、先验选择、数据依赖先验的风险与补救，以及 PAC-Bayes 与 VC/Rademacher/稳定性界的适用差异；
- 判断 PAC-Bayes 界何时非空洞、何时退化，能解释深度网络与 LLM 裁判上的应用条件与未解决问题。

先修是 [经验风险、泛化误差与偏差-方差](unit:fnd.ml.learning.risk-decomposition) 的风险记号、[KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 的 KL 定义与非负性、[假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac) 的均匀收敛思路，以及 [Rademacher 复杂度与算法稳定性](unit:fnd.ml.learning.rademacher-stability) 中有界损失与集中不等式的使用。熵与编码基础见 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)，率失真与压缩视角见 [率失真、数据处理与模型压缩](unit:fnd.math.information.rate-distortion)。本单元不重复后验计算、MCMC 或变分推断，也不推导 NTK/grokking。

## 定义、假设与直觉

### 基本设定

设数据空间 $\mathcal Z=\mathcal X\times\mathcal Y$，样本 $S=(z_1,\dots,z_n)\sim\mathcal D^n$ 独立同分布。损失 $\ell(h,z)=\ell(h(x),y)$ 取值为 $[0,1]$（若损失在 $[0,M]$，先除以 $M$，界按 $M$ 缩放）。假设空间 $\mathcal H$ 可以是任意可测空间（有限、可数、连续参数空间等），$P$ 是 $\mathcal H$ 上的概率分布（先验），$Q$ 是 $\mathcal H$ 上的概率分布（后验/随机化预测器），要求 $Q\ll P$，否则 $D_{\mathrm{KL}}(Q\|P)=+\infty$。先验 $P$ 必须在看到 $S$ 之前固定，且不依赖 $S$（这是标准定理的条件；数据依赖先验的讨论见后文）。

**定义（Gibbs 风险与经验 Gibbs 风险）。** 对分布 $Q$，随机抽取 $h\sim Q$ 后预测的期望风险称为 Gibbs 风险：

$$
R_G(Q)=\mathbb E_{h\sim Q}\bigl[R(h)\bigr]
=\mathbb E_{h\sim Q}\,\mathbb E_{z\sim\mathcal D}\bigl[\ell(h,z)\bigr],
$$

经验版本为

$$
\hat R_G(S,Q)=\mathbb E_{h\sim Q}\bigl[\hat R_S(h)\bigr]
=\mathbb E_{h\sim Q}\left[\frac1n\sum_{i=1}^n\ell(h,z_i)\right].
$$

对有限 $\mathcal H$，若 $Q$ 是分布向量，则 Gibbs 风险是各假设风险的加权平均；对参数空间（如神经网络权重向量 $w\in\mathbb R^d$）上的分布，$R_G(Q)$ 是在权重后验上平均的损失。注意 $R_G$ 是“先采样一个模型，再用它预测所有测试点”的风险，还是“在每个输入独立重新采样模型”的期望？在定义中 $\mathbb E_h\mathbb E_z\ell(h,z)$ 与采样顺序无关；Gibbs 分类器通常理解为每次预测独立采样 $h\sim Q$（或在测试期对给定样本多次采样取平均），而下文的多数票关系需要独立采样。对风险定义本身，两种理解给出同一期望。

**定义（KL 复杂度）。** 先验 $P$ 与后验 $Q$ 之间的 KL 散度（自然对数）为

$$
D_{\mathrm{KL}}(Q\|P)=\mathbb E_{h\sim Q}\left[\log\frac{dQ}{dP}(h)\right],
$$

当 $Q$ 不绝对连续于 $P$ 时取 $+\infty$。在离散情形为 $\sum_h Q(h)\log\frac{Q(h)}{P(h)}$；连续情形用密度比。对数底数只需全篇一致（自然对数则单位为奈特；$\log$ 在界中与 $\ln$ 无本质区别，换底只改常数）。KL 非负、不对称、不满足三角不等式，见 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)。

**定义（前缀码、压缩与描述长度）。** 一个二元码 $c:\mathcal H\to\{0,1\}^*$ 若没有任何码字是另一个码字的前缀，称为前缀码。Kraft 不等式给出

$$
\sum_{h\in\mathcal H}2^{-|c(h)|}\le1.
$$

若 $L(h)=|c(h)|$ 是假设 $h$ 的编码比特数，可以定义先验 $P(h)\propto2^{-L(h)}$（归一化后）；于是 $-\log_2 P(h)\le L(h)$，自然对数下 $-\ln P(h)\le L(h)\ln2$。类似地，MDL 的两段描述长度是 $L(h)+L(S\mid h)$，其中 $L(S\mid h)$ 是在模型 $h$ 下编码数据的长度；Kolmogorov 复杂度用通用前缀机 $U$ 定义为 $K_U(h)=\min\{|p|:U(p)=h\}$。这些定义的适用条件与关系在推导一节展开。

| 符号 | 含义 | 关键条件 |
| --- | --- | --- |
| $P$ | 先验分布 | 独立于训练数据 $S$ |
| $Q$ | 后验/随机化预测器分布 | 可依赖 $S$；需 $Q\ll P$ 或接受 KL$=\infty$ |
| $R_G(Q)$ | Gibbs 风险 | $\ell\in[0,1]$（本单元默认） |
| $\hat R_G(S,Q)$ | 经验 Gibbs 风险 | 同一样本 $S$ 上对 $h\sim Q$ 平均 |
| $D_{\mathrm{KL}}(Q\Vert P)$ | 复杂度项 | 有限当且仅当 $Q\ll P$；不要求 $Q$ 是贝叶斯后验 |
| $(S,S')$ / $\delta$ | 样本与置信度 | $S$ iid；界以概率至少 $1-\delta$ 成立 |

<figure class="theory-figure">
<svg viewBox="0 0 700 265" role="img" aria-labelledby="pb-title pb-desc" xmlns="http://www.w3.org/2000/svg">
<title id="pb-title">PAC-Bayes 与压缩界的关系</title>
<desc id="pb-desc">流程图：独立于数据的先验 P 与可依赖数据的后验 Q 之间的 KL 散度作为复杂度，与经验 Gibbs 风险共同给出 PAC-Bayes 界。下方三个框给出前缀码压缩界、MDL 两部分码与不可计算的 Kolmogorov 复杂度作为相关视角。</desc>
<rect x="18" y="28" width="150" height="96" rx="9" fill="#eef5f3" stroke="#057465" stroke-width="2"/>
<text x="93" y="52" text-anchor="middle" fill="#057465" font-size="14" font-family="sans-serif">先验 P</text>
<text x="93" y="76" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">训练前固定</text>
<text x="93" y="96" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">独立于数据 S</text>
<path d="M170 76 H204" stroke="#586779" stroke-width="2" marker-end="url(#pb-arrow)"/>
<text x="187" y="66" text-anchor="middle" fill="#586779" font-size="10" font-family="sans-serif">数据/优化</text>
<rect x="206" y="28" width="160" height="96" rx="9" fill="#f7f1e6" stroke="#b45309" stroke-width="2"/>
<text x="286" y="52" text-anchor="middle" fill="#b45309" font-size="14" font-family="sans-serif">后验 Q</text>
<text x="286" y="76" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">可依赖 S 的分布</text>
<text x="286" y="96" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">随机化预测器</text>
<path d="M368 76 H402" stroke="#586779" stroke-width="2" marker-end="url(#pb-arrow)"/>
<rect x="404" y="20" width="278" height="112" rx="9" fill="#eef1f7" stroke="#586779" stroke-width="2"/>
<text x="543" y="44" text-anchor="middle" fill="#152234" font-size="14" font-family="sans-serif">PAC-Bayes 证书</text>
<text x="543" y="67" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">复杂度：KL(Q ‖ P)</text>
<text x="543" y="88" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">R_G(Q) ≤ R̂_G(S,Q) + sqrt((KL + log(2n/δ))/(2n))</text>
<text x="543" y="110" text-anchor="middle" fill="#586779" font-size="10" font-family="sans-serif">要求 ℓ∈[0,1]、P 独立于 S；界对所有 Q 同时成立</text>
<rect x="18" y="154" width="210" height="92" rx="9" fill="#f7f1e6" stroke="#b45309" stroke-width="2"/>
<text x="123" y="178" text-anchor="middle" fill="#b45309" font-size="13" font-family="sans-serif">前缀码 / 压缩界</text>
<text x="123" y="201" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">L 比特码 → KL ≤ L ln2</text>
<text x="123" y="221" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">Occam：短编码 ↔ 小复杂度</text>
<rect x="245" y="154" width="210" height="92" rx="9" fill="#eef5f3" stroke="#057465" stroke-width="2"/>
<text x="350" y="178" text-anchor="middle" fill="#057465" font-size="13" font-family="sans-serif">MDL 两部分码</text>
<text x="350" y="201" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">L(h) + L(S | h)</text>
<text x="350" y="221" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">模型选择原则，非自动概率界</text>
<rect x="472" y="154" width="210" height="92" rx="9" fill="#eef1f7" stroke="#586779" stroke-width="2"/>
<text x="577" y="178" text-anchor="middle" fill="#152234" font-size="13" font-family="sans-serif">Kolmogorov 复杂度</text>
<text x="577" y="201" text-anchor="middle" fill="#152234" font-size="11" font-family="sans-serif">最短程序长度 K_U(h)</text>
<text x="577" y="221" text-anchor="middle" fill="#586779" font-size="11" font-family="sans-serif">加性常数不变；不可计算</text>
<defs><marker id="pb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：PAC-Bayes 用先验—后验 KL 度量复杂度，以 Gibbs 风险与界控制随机化预测器；前缀码把 KL 变成码长 $L\ln2$，MDL 用两段码做模型选择，Kolmogorov 复杂度提供不可计算的理想化描述长度视角。

</figcaption>
</figure>

### 先修检查与直觉

把先验 $P$ 想成“训练前对所有假设的初始信任/编码预算”，后验 $Q$ 是“训练后算法在假设上的分布”。如果 $Q$ 只把质量放在 $P$ 也很看重的少数假设上，$D_{\mathrm{KL}}(Q\|P)$ 就小；如果把大量质量移到 $P$ 认为极不可能的假设上，KL 大，泛化界要加更大的惩罚。有限类上的直觉最直接：$\mathcal H$ 有 $M$ 个假设，$P$ 取均匀分布，$Q=\delta_{\hat h}$ 是确定假设，则 $D_{\mathrm{KL}}(\delta_{\hat h}\|P)=\log M$；PAC-Bayes 界大致是 $\hat R+O(\sqrt{(\log M+\log(1/\delta))/n})$，与有限类的 union bound 一致。如果 $Q$ 在 $k$ 个假设上均匀，则 $D_{\mathrm{KL}}(Q\|P)=\log(M/k)$，复杂度项降低 $\log k$，但 Gibbs 风险变成 $k$ 个假设风险的平均——这就是“随机化换复杂度”的权衡。

编码直觉：若 $\hat h$ 能用 $L$ 比特的前缀码指定，则先把先验质量 $2^{-L}$ 放在它上面，KL 至多 $L\ln2$；$L$ 小，复杂度项小。这就是“短描述→好泛化”的 Occam 直觉。它的边界是：模型编码长度如果与数据/任务无关地巨大，界就空洞；而“可逆压缩真实模型”并不自动证明泛化，关键在编码方案是否完整且先验独立于数据；此外把训练数据本身压进模型（过拟合）并不违反这个原理——它只是让经验风险为零，但若描述长度也很大，界仍会惩罚复杂度。

## 推导：变化测度、PAC-Bayes 界与压缩界

### 1. 关键工具：Hoeffding 磨率与 Donsker–Varadhan 变分式

设 $S=(z_1,\dots,z_n)$ iid，损失 $\ell(h,z)\in[0,1]$。对固定 $h$，令 $X_i=\ell(h,z_i)$，则 $\mathbb E[X_i]=R(h)$，$\hat R_S(h)=\frac1n\sum_i X_i$。由 Hoeffding 引理（有界随机变量 $X\in[0,1]$ 的磨率函数），对任意 $\lambda\in\mathbb R$，

$$
\mathbb E_S\left[e^{\lambda(R(h)-\hat R_S(h))}\right]\le e^{\lambda^2/(8n)}.
$$

（对 $X_i$ 应用 $\mathbb E[e^{\lambda(\mu-X)/n}]\le e^{\lambda^2/(8n^2)}$ 并相乘；若损失在 $[0,M]$，指数为 $\lambda^2M^2/(8n)$。）

第二个工具是 KL 的变分表示（Donsker–Varadhan）：对 $\mathcal H$ 上的分布 $P,Q$（$Q\ll P$）及任意可测函数 $g$，

$$
D_{\mathrm{KL}}(Q\|P)
=\sup_{g}\left\{\mathbb E_{h\sim Q}[g(h)]-\log\mathbb E_{h\sim P}\bigl[e^{g(h)}\bigr]\right\},
$$

因此对任意 $g$，

$$
\mathbb E_{h\sim Q}[g(h)]
\le D_{\mathrm{KL}}(Q\|P)+\log\mathbb E_{h\sim P}\bigl[e^{g(h)}\bigr].
$$

推导要点：对任意 $g$，由 Jensen 不等式 $\log\mathbb E_P[e^g]=\log\mathbb E_Q\bigl[e^g\,\frac{dP}{dQ}\bigr]\ge\mathbb E_Q[g]+\mathbb E_Q\bigl[\log\frac{dP}{dQ}\bigr]=\mathbb E_Q[g]-D_{\mathrm{KL}}(Q\|P)$，移项即得 $\mathbb E_Q[g]-\log\mathbb E_P[e^g]\le D_{\mathrm{KL}}(Q\|P)$；取 $g=\log(dQ/dP)$ 时取等号。这一步不需要 $Q$ 是贝叶斯后验，只需要 $Q\ll P$。

### 2. PAC-Bayes 定理：从变化测度到平方根界

**定理（PAC-Bayes，固定温度/参数形式）。** 设 $\ell\in[0,1]$，$S\sim\mathcal D^n$ iid，先验 $P$ 独立于 $S$。对任意固定的 $\lambda>0$、任意 $\delta\in(0,1)$，以至少 $1-\delta$ 的概率，对所有分布 $Q$（$Q\ll P$；允许依赖 $S$）同时有

$$
R_G(Q)\le \hat R_G(S,Q)+\frac{D_{\mathrm{KL}}(Q\|P)+\log(1/\delta)}{\lambda}+\frac{\lambda}{8n}.
$$

**证明。** 固定 $\lambda>0$。对每个 $h$，Hoeffding 磨率给出 $\mathbb E_S[e^{\lambda(R(h)-\hat R_S(h))}]\le e^{\lambda^2/(8n)}$。两边对 $h\sim P$ 取期望（$P$ 独立于 $S$，由 Fubini 可交换期望）：

$$
\mathbb E_S\left[\mathbb E_{h\sim P}e^{\lambda(R(h)-\hat R_S(h))}\right]
=\mathbb E_{h\sim P}\mathbb E_S e^{\lambda(R(h)-\hat R_S(h))}
\le e^{\lambda^2/(8n)}.
$$

记 $Z(S)=\mathbb E_{h\sim P}e^{\lambda(R(h)-\hat R_S(h))}\ge0$。由 Markov 不等式，对 $t>0$，

$$
\Pr\bigl(Z(S)\ge \mathbb E_S[Z(S)]/\delta\bigr)\le\delta.
$$

因此在概率至少 $1-\delta$ 的事件 $\mathcal E$ 上，

$$
\log Z(S)\le \frac{\lambda^2}{8n}+\log\frac1\delta.
$$

现在取任意 $Q$（在 $\mathcal E$ 上，$Q$ 可以是 $S$ 的函数；对每个固定 $S$ 的 $Q$，下面不等式成立），在 Donsker–Varadhan 不等式中取 $g(h)=\lambda(R(h)-\hat R_S(h))$：

$$
\begin{aligned}
\lambda\bigl(R_G(Q)-\hat R_G(S,Q)\bigr)
&=\mathbb E_{h\sim Q}\bigl[\lambda(R(h)-\hat R_S(h))\bigr]\\
&\le D_{\mathrm{KL}}(Q\|P)+\log\mathbb E_{h\sim P}e^{g(h)}
=D_{\mathrm{KL}}(Q\|P)+\log Z(S)\\
&\le D_{\mathrm{KL}}(Q\|P)+\frac{\lambda^2}{8n}+\log\frac1\delta.
\end{aligned}
$$

两边除以 $\lambda>0$ 即得

$$
R_G(Q)\le\hat R_G(S,Q)+\frac{D_{\mathrm{KL}}(Q\|P)+\log(1/\delta)}{\lambda}+\frac{\lambda}{8n}.
$$

事件 $\mathcal E$ 只依赖 $S,P,\lambda$，不依赖 $Q$，因此对事件上的**所有** $Q$ 同时成立。$\square$

**从固定 $\lambda$ 到平方根界。** 对单个固定的 $Q$（不依赖 $S$，或先固定 $Q$ 再选 $\lambda$），令 $A=D_{\mathrm{KL}}(Q\|P)+\log(1/\delta)$，对 $\lambda$ 最小化 $A/\lambda+\lambda/(8n)$：导数 $-A/\lambda^2+1/(8n)=0$，得 $\lambda_*=\sqrt{8nA}$，最小值为

$$
\sqrt{\frac{D_{\mathrm{KL}}(Q\|P)+\log(1/\delta)}{2n}}.
$$

但对**数据依赖的 $Q$** 要同时对所有 $Q$ 得到这一形式，$\lambda$ 不能随 $Q$ 事后任意选择而不付出代价；标准做法是对 $\lambda$ 在相关范围内离散化并做覆盖/并集界，或在期望过程中用更细的 PAC-Bayes-kl 分析，最终多出对数因子。一个常用的、对所有 $Q$ 同时成立的 McAllester 型形式为：以至少 $1-\delta$ 的概率，对所有 $Q$，

$$
R_G(Q)\le \hat R_G(S,Q)+\sqrt{\frac{D_{\mathrm{KL}}(Q\|P)+\log(2n/\delta)}{2n}}.
$$

不同文献中 $\log$ 项写成 $\log(2n/\delta)$、$\log(2\sqrt n/\delta)$ 或 $\log(1/\delta)$（对应不同的 λ 处理/集中不等式），常数也略有差异；本文后续数值示例统一使用上面带 $\log(2n/\delta)$ 的形式，读者应按所用版本核对常数。关键是：**复杂度项是 $\sqrt{(KL+\log/\text{常数})/n}$；当 $KL$ 相对 $n$ 收敛得足够快（例如 $KL=O(\log n)$ 或模型被压缩到短编码）时界非空洞；若 $KL$ 与 $n$ 同阶且常数不够小（例如 $KL\gtrsim2n$，再考虑对数项与经验风险），界可能超过 $1$，此时该先验/后验组合下的界没有信息；$KL=\Theta(n)$ 是否空洞取决于具体常数。**

**PAC-Bayes-kl 形式（更贴近 0/1 边界）。** 对 0-1 损失（一般 $[0,1]$ 损失），可以证明更强的 $kl$ 版本：以至少 $1-\delta$ 的概率，对所有 $Q$，

$$
\operatorname{kl}\bigl(\hat R_G(S,Q)\,\big\|\,R_G(Q)\bigr)
\le \frac{D_{\mathrm{KL}}(Q\|P)+\log(2\sqrt n/\delta)}{n},
$$

其中 $\operatorname{kl}(a\|b)=a\log\frac ab+(1-a)\log\frac{1-a}{1-b}$ 为二元 KL（$a,b\in[0,1]$，$0\log0=0$）。由 Pinsker 不等式 $\operatorname{kl}(a\|b)\ge2(a-b)^2$，可推出平方根型上界

$$
|R_G(Q)-\hat R_G(S,Q)|
\le\sqrt{\frac{D_{\mathrm{KL}}(Q\|P)+\log(2\sqrt n/\delta)}{2n}}.
$$

$kl$ 界在 $\hat R_G$ 接近 0 或 1 时比 Pinsker 紧，是 PAC-Bayes 文献中的常用改进；常数与对数项同样随版本变化，详见 [Alquier, 2024](source:alquier-2024-pacbayes) 的综述。上面的变化测度证明给出了平方根界的核心机制，$kl$ 版本需要更细的集中不等式（如 Maurer 的经验 Bernstein/二元 KL 界），本单元不展开其完整证明。

### 3. Gibbs 风险与多数票：随机化预测器如何变成确定性预测器

PAC-Bayes 直接控制的是 $R_G(Q)$，而部署时常常需要一个确定性分类器。对二分类 0-1 损失，给定 $Q$，可以独立采样 $m$ 个假设 $h_1,\dots,h_m\sim Q$，对输入 $x$ 取多数票。记多数票分类器为 $h_{\mathrm{maj}}$。对固定 $(x,y)$，令 $p_{x,y}=\Pr_{h\sim Q}[h(x)\ne y]$。若 $K$ 是 $m$ 个独立采样假设中预测错误的个数，则 $K\sim\operatorname{Bin}(m,p_{x,y})$；当 $m$ 为奇数时，多数票预测错误蕴含 $K\ge(m+1)/2>m/2$。由 Markov 不等式，

$$
\Pr[h_{\mathrm{maj}}(x)\ne y]
=\Pr[K\ge m/2]
\le\frac{\mathbb E[K]}{m/2}
=\frac{mp_{x,y}}{m/2}
=2p_{x,y}.
$$

对 $(x,y)\sim\mathcal D$ 取期望得到

$$
R(h_{\mathrm{maj}})\le2\,R_G(Q).
$$

因此若 PAC-Bayes 给出 $R_G(Q)\le B$，则 $m$ 个独立样本的多数票分类器风险至多 $2B$（当 $R_G(Q)<1/2$ 时，多数票风险还会随 $m$ 指数下降；因子 2 是一般性的简单界）。这里需要独立同分布地从 $Q$ 采样假设；如果部署时只取一个样本 $h\sim Q$，其期望风险是 $R_G(Q)$；如果取后验均值/最大后验点估计，则不能直接用此不等式，需另行分析。对 $0/1$ 之外的损失没有通用的多数票因子，PAC-Bayes 仍控制 Gibbs 风险。

### 4. 压缩界：前缀码、Occam 与样本压缩

**命题（前缀码压缩界）。** 设码 $c:\mathcal H\to\{0,1\}^*$ 为前缀码，$L(h)=|c(h)|$，定义先验 $P(h)$ 与 $2^{-L(h)}$ 成比例（归一化后，Kraft 保证归一化常数使 $P$ 合法）。若算法输出确定假设 $\hat h_S$（即 $Q=\delta_{\hat h_S}$），则在该先验下

$$
D_{\mathrm{KL}}(Q\|P)=\log\frac1{P(\hat h_S)}\le L(\hat h_S)\ln2,
$$

从而 PAC-Bayes 定理给出（以概率至少 $1-\delta$）

$$
R(\hat h_S)\le \hat R_S(\hat h_S)
+\sqrt{\frac{L(\hat h_S)\ln2+\log(2n/\delta)}{2n}}
$$

（若使用 $\log(1/\delta)$ 版本则把 $\log(2n/\delta)$ 换为 $\log(1/\delta)$；常数/对数项依版本而异）。证明只需把 $Q=\delta_{\hat h_S}$ 代入 Gibbs 界：$R_G(Q)=R(\hat h_S)$，$\hat R_G(S,Q)=\hat R_S(\hat h_S)$，$D_{\mathrm{KL}}=-\log P(\hat h_S)\le L\ln2$。这就是 **Occam/压缩界**：假设的编码越短，复杂度项越小；若 $L\ll n$，界非空洞。

**前缀码条件的意义。** 若不加前缀/无歧义可译码的条件，编码可能歧义，不能定义概率先验；Kraft 不等式保证码字长度满足 $\sum2^{-L}\le1$，使 $2^{-L}$ 可以作为次概率分布并归一化为 $P$。实际中可编码的内容包括网络架构、量化后的权重、超参数、训练算法甚至随机种子；必须对解码器如何从码字恢复假设有明确约定。若编码只描述权重而忽略架构/精度，或精度依赖数据，说明长度可能被低估。

**样本压缩方案。** 另一类压缩界不直接编码参数，而是要求学习算法只依赖训练集的一个小子集：若输出假设可以由至多 $k$ 个训练样本（连同其标签）通过固定重构规则得到，称为（样本）压缩方案。直观上，可能被 $k$ 个训练样本选择的假设数量受 $\binom{n}{k}$ 等组合数控制，因此复杂度项约为 $O(\sqrt{(k\log n+\log(1/\delta))/n})$（具体形式依赖压缩方案定义、重构函数与损失；经典的 Littlestone–Warmuth/Floyd–Warmuth 压缩界给出类似速率）。它与“模型文件压缩”不同：参数压缩编码的是假设本身，样本压缩编码的是训练样本的索引/子集与重构规则；两者都以“短描述限制有效假设数”为核心。压缩方案要真正给出保证，必须满足可解码、重构算法固定、压缩集是训练样本子集等定义，不能把整个训练集或测试信息偷偷编码进去。

### 5. 最小描述长度与 Kolmogorov 复杂度

**MDL 两段码。** 对概率模型 $p(z\mid h)$，用 $-\log p(S\mid h)$ 作为在模型 $h$ 下编码数据的比特数（忽略整数取整），$L(h)$ 编码模型，则两段码总长度为

$$
L_{\mathrm{MDL}}(h,S)=L(h)-\log p(S\mid h).
$$

MDL 原则选择使总码长最小的 $h$。它等价于在负对数似然上加权模型复杂度惩罚；对含 $d$ 个自由参数、光滑模型，最优码长近似 $\frac d2\log n$（与 BIC 惩罚同阶），但 MDL 更一般：可以编码非参数模型、离散结构或算法本身。对 0-1 分类，若用均匀错误概率编码标签，数据部分码长约为 $n\,h_2(\hat R)$（$h_2$ 为二元熵），而不是 $n\hat R$；PAC-Bayes 界使用的是线性经验风险 $\hat R$ 与平方根项。两者都在做“拟合 vs 描述长度”的权衡，但编码方式不同，数值不可直接逐项比较。MDL 不是一个自动的高概率泛化界；要得到泛化保证，需要把码长归一到 PAC-Bayes/压缩界，或使用贝叶斯模型平均/归一化最大似然等理论（后者假设数据由模型类生成或需要可归一化条件）。MDL 的优点是计算上可定义、可解释、可做模型选择；代价是编码选择本身也是建模决策。详见 [MacKay, 2003](source:mackay-itila) 与 [率失真、数据处理与模型压缩](unit:fnd.math.information.rate-distortion)。

**Kolmogorov 复杂度。** 固定一个通用前缀机 $U$，定义

$$
K_U(h)=\min\bigl\{|p|:\ U(p)=h\bigr\},
$$

即输出 $h$ 的最短程序长度（比特）。基本性质：

- **不变性**：对任意两个通用前缀机 $U,U'$，存在常数 $c_{U,U'}$ 使对所有 $h$，$|K_U(h)-K_{U'}(h)|\le c_{U,U'}$。因此 $K$ 在加性常数意义下与语言/机器无关。
- **不可计算性**：不存在算法能对任意 $h$ 精确计算 $K(h)$（否则可解停机问题）；$K$ 只能近似/上界。
- **不可压缩串存在**：对每个长度 $\ell$，存在串 $h$（如长度 $\ell$ 的比特串）使 $K(h)\ge\ell-O(1)$（计数论证：长度 $<\ell$ 的程序少于 $2^\ell$ 个串）。
- **与学习的关系**：若假设有短程序（可被短程序生成），则描述复杂度低；但训练出的网络权重通常是高精度实数向量，编码长度可能很大，然而很多任务上仍泛化，说明“权重的原始 Kolmogorov 复杂度”不是解释泛化的充分量；需要描述训练算法、数据生成/架构/量化精度，或转向 PAC-Bayes/压缩/数据几何等更能反映有效复杂度的度量。Kolmogorov 复杂度也给出算法概率/所罗门诺夫归纳的理想化 Bayesian 先验（$2^{-K(h)}$ 的不可计算混合）：前缀码条件使其可作为次概率分布归一化，但因为 $K$ 不可计算，归一化常数与权重都无法实际计算，不能直接作为数值证书或训练先验。它是“Occam 原理”的极限形式，而非工程可用的界。

**压缩界、MDL 与 PAC-Bayes 的统一视角。** 三者都把一个假设/模型与“短编码”联系起来：前缀码先验使 PAC-Bayes 的 KL 项等于码长；MDL 通过两段码直接优化模型选择；Kolmogorov 复杂度把最短描述理想化到不可计算。它们的共同边界是：复杂度必须相对于**编码/先验选择**和**精度/解码规则**定义；改变编码可以大幅改变“描述长度”，而泛化由学习算法实际选择的假设与数据分布共同决定，不能只凭一个任意压缩文件声称泛化。

## 算法流程、复杂度与界的计算

```text
// 计算/优化 PAC-Bayes 界（随机化预测器）
输入: 样本 S (n 条), 先验 P, 后验族 Q_θ, 损失 ℓ∈[0,1], 置信度 δ, 采样数 M
for 每个候选 θ:
    # 1) 估计经验 Gibbs 风险：独立采样 h_j ~ Q_θ
    ̂R_G(θ) ← (1/(M n)) Σ_{j=1}^M Σ_{i=1}^n ℓ(h_j, z_i)
    # 2) 计算 KL（高斯/对角协方差闭式，或通用 MC 估计）
    KL(θ) ← KL(Q_θ ‖ P)
    # 3) 代入界（可用 log(2n/δ) 或 kl 形式）；若 >1 则视为空洞
    U(θ) ← min(1, ̂R_G(θ) + sqrt((KL(θ) + log(2n/δ)) / (2n)))
选择 θ* = argmin_θ U(θ)（或直接用训练目标 ̂R_G + λ KL 优化 Q）
返回: Q_{θ*}, 证书 U(θ*), 诊断: KL, ̂R_G, MC 标准误
注意: ̂R_G 为蒙特卡洛估计时，需对采样误差加置信修正或使用更大 M；
      Q_θ 在数据上优化本身不破坏‘对所有 Q 同时成立’的界，
      但用同一数据选择先验/架构/超参数必须另行计入或使用独立数据。
```

**复杂度。** 若 $Q_\theta$ 是 $d$ 维对角高斯，计算 KL 与采样 $h\sim Q_\theta$ 各 $O(d)$，每个样本前向计算成本记为 $C(h)$，则每个候选 $\theta$ 估计 Gibbs 风险时间 $O(M(nC(h)+d))$，空间 $O(d+n)$ 加模型参数。优化 $Q$ 可用梯度法（对随机采样 $h$ 的损失求梯度，即“PAC-Bayes 训练”/噪声正则化），迭代 $T$ 步总成本 $O(T\cdot\text{采样/前向})$。对有限类 $\mathcal H$，若 $M$ 较小，可精确枚举 $Q$；对无限类/大模型，需要蒙特卡洛采样、闭式近似或变分族。若使用 $kl$ 界需要解 $\operatorname{kl}(\hat R\|R)=c$ 的数值方程（凸函数，二分/牛顿法均可），计算量很小（$O(\log(1/\epsilon))$ 次函数评估）。**估计误差**：$M$ 个样本的平均风险标准误约 $O(1/\sqrt M)$；若要保证 `U(θ)` 是严格证书，需把采样/优化误差计入（例如为每个候选增加 Hoeffding 置信项，并考虑候选选择的多重性）；许多论文报告的是“用 Monte Carlo 估计的 Gibbs 风险代入界”，实际非空洞性需核对是否为正证书。

**压缩/MDL/描述的算法流程。** 选择编码方案（模型类、量化精度、前缀码），计算 $L(h)$ 与 $L(S\mid h)$；对所有候选模型比较总码长。复杂度主要来自枚举/优化候选模型与编码；连续模型需离散化，精度影响 $L(h)$ 与 $L(S\mid h)$，存在“精度—码长—拟合”的权衡。Kolmogorov 复杂度无法计算，只能用作理论分析或上界（给出一个生成程序即 $K$ 的上界）。

## 手算示例：有限类、混合后验、高斯 KL 与压缩界

以下统一使用带 $\log(2n/\delta)$ 的 McAllester 型平方根界

$$
B(Q)=\hat R_G(S,Q)+\sqrt{\frac{D_{\mathrm{KL}}(Q\|P)+\log(2n/\delta)}{2n}},
$$

并把超过 $1$ 的界视为空洞（或截断到 1）。

### 示例一：有限类上的确定后验与混合后验

设 $\mathcal H$ 有 $M=1024$ 个假设，$P$ 为均匀先验，$n=1000$，$\delta=0.05$，且最优单个假设的经验风险（平方损失/0-1 下均假设）为 $0.1$。

- **确定后验 $Q=\delta_{\hat h}$**：$D_{\mathrm{KL}}(Q\|P)=\ln M=\ln1024=6.9315$。$2n/\delta=2000/0.05=40000$，$\ln(40000)=10.5966$。所以

$$
\sqrt{\frac{6.9315+10.5966}{2\cdot1000}}
=\sqrt{\frac{17.5281}{2000}}
=\sqrt{0.008764}
\approx0.0936,
$$

界为 $B\approx0.1+0.0936=0.1936$。对照有限类 union bound：$\sqrt{(\ln M+\ln(1/\delta))/(2n)}=\sqrt{(6.9315+2.9957)/2000}\approx0.07045$，比这个版本的 PAC-Bayes 界紧；这是因为后者对任意先验/后验的通用分析多了 $\log n$ 因子。但对一般分布 $Q$ 或连续先验，union bound 无法直接使用。

- **混合后验 $Q$ 在 $512$ 个假设上均匀**（假设其 Gibbs 经验风险仍为 $0.1$，实际通常会更高，需要权衡）：$D_{\mathrm{KL}}(Q\|P)=\ln(1024/512)=\ln2=0.6931$。于是

$$
\sqrt{\frac{0.6931+10.5966}{2000}}
=\sqrt{0.0056449}
\approx0.0751,
$$

界为 $0.1751$，比确定后验的 $0.1936$ 小约 $0.0185$。这是“用随机化换 KL 复杂度”的示例：若混合后验中 $512$ 个假设的平均风险几乎不变（这在假设彼此接近时可能），界会更紧；若混合引入更差的假设使经验 Gibbs 风险升到 $0.12$，则总界变为 $0.1951$，反而更差。优化 $Q$ 就是在 Gibbs 风险与 KL 之间权衡。

### 示例二：高斯先验与后验的 KL 及维度效应

取先验 $P=\mathcal N(0,I_d)$，后验 $Q=\mathcal N(\mu,\operatorname{diag}(\sigma_1^2,\dots,\sigma_d^2))$。KL 有闭式：

$$
D_{\mathrm{KL}}(Q\|P)
=\frac12\sum_{j=1}^d\left(\mu_j^2+\sigma_j^2-1-\ln\sigma_j^2\right).
$$

单维取 $\mu=1,\sigma^2=0.25$：$\mu^2+\sigma^2-1-\ln\sigma^2=1+0.25-1-\ln0.25=0.25+1.3863=1.6363$，所以

$$
D_{\mathrm{KL}}=\frac12\cdot1.6363=0.8181\ \text{（自然对数单位）}.
$$

若 $d=2$ 且两维相同，$KL=1.6363$；取 $n=1000,\delta=0.05$，复杂度项

$$
\sqrt{\frac{1.6363+10.5966}{2000}}
=\sqrt{0.0061164}
\approx0.0782,
$$

若经验 Gibbs 风险为 $0.1$，界约 $0.1782$。若把单维 KL 复制到 $d=10^6$ 个独立维度，由于单维 KL 已是 $0.8181$，$d=10^6$ 时 $KL=0.8181\times10^6\approx8.181\times10^5$；复杂度项

$$
\sqrt{\frac{8.181\times10^5+10.5966}{2000}}
\approx\sqrt{409.08}
\approx20.2>1,
$$

界完全空洞。这说明：**KL 随被后验显著移动的有效维度增长**；仅靠“参数多”本身不决定界是否空洞，关键是后验相对先验移动了多少维、移动多大（例如稀疏/低秩/参数高效微调、量化/压缩或接近先验的后验可减小有效 KL）。这也解释了为什么深度网络需要精心设计先验/后验族（如小方差/初始化附近的分布）或压缩，才能使 PAC-Bayes 界非空洞。

### 示例三：前缀码压缩界

设某模型可用 $L=100$ 比特的前缀码描述，$n=10000$，$\delta=0.01$，经验风险 $\hat R=0.05$。先验 $P(h)\propto2^{-L}$ 给出 $KL\le L\ln2=100\times0.6931=69.31$。$\log(2n/\delta)=\log(2\times10^4/0.01)=\log(2\times10^6)\approx14.5087$。于是

$$
\sqrt{\frac{69.31+14.5087}{2\times10000}}
=\sqrt{\frac{83.82}{20000}}
=\sqrt{0.004191}
\approx0.0647,
$$

界为 $0.05+0.0647\approx0.1147$（若用 $\log(1/\delta)$ 版本略小，约 $0.05+0.0608=0.1108$）。若模型需要 $L=10000$ 比特，则 $KL=6931.5$，复杂度项 $\sqrt{(6931.5+14.5)/20000}\approx\sqrt{0.3473}\approx0.589$，即使经验风险为 $0.05$ 界也约为 $0.639$，仍小于 $1$ 但很松；若 $L$ 更大或 $n$ 更小，界会迅速超过 $1$。这体现压缩界的关键：**描述长度相对样本量要小**；比特数是相对于所选编码/精度而言，不能把神经网络权重的浮点存储大小直接等同于最短描述长度（反向地，也不能因为文件压缩得好就自动证明泛化，需先验/编码合法且独立于测试数据）。

| 示例 | $n$ | $\delta$ | $KL$ | 复杂度项 $\sqrt{(KL+\log(2n/\delta))/(2n)}$ | 经验风险 | 界 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 有限类确定后验 | 1000 | 0.05 | 6.931 | 0.0936 | 0.100 | 0.1936 |
| 混合后验（512 均匀） | 1000 | 0.05 | 0.693 | 0.0751 | 0.100 | 0.1751 |
| 高斯 $d=2$ | 1000 | 0.05 | 1.636 | 0.0782 | 0.100 | 0.1782 |
| 高斯 $d=10^6$ | 1000 | 0.05 | $8.18\times10^5$ | 20.23 | 0.100 | 空洞 |
| 100 比特压缩码 | 10000 | 0.01 | 69.31 | 0.0647 | 0.050 | 0.1147 |

## 变体、比较与权衡

### 1. PAC-Bayes、VC、Rademacher、稳定性与压缩/MDL 的对比

| 方法/界 | 复杂度项 | 依赖数据/算法 | 随机化预测器 | 关键假设 | 计算可行性 | 典型紧致性/失效 |
| --- | --- | --- | --- | --- | --- | --- |
| VC/PAC | $\sqrt{d\log(n/d)/n}$ | 假设类 $d$，分布无关 | 否（先固定假设） | iid、二元/有界损失、可测 | 需估计 $d$，深网界大 | 深网/大 $d$ 常空洞 |
| Rademacher | $2\hat{\mathfrak R}_S(\mathcal L\circ\mathcal H)+O(\sqrt{\log(1/\delta)/n})$ | 损失类数据依赖 | 可将分布包入但非直接 | iid、有界/Lipschitz 损失 | 精确 sup 难；上界常松 | 依赖上界工具；深网可能空洞 |
| 稳定性 | $2\beta+(2n\beta+1)\sqrt{\log(1/\delta)/(2n)}$ | 算法稳定性 | 需期望稳定性/额外处理 | 有界损失、$\beta$-均匀稳定 | 需证明 $\beta$，难紧 | 深网/SGD 难证，可能很松 |
| PAC-Bayes | $\sqrt{(KL(Q\Vert P)+\log)/(2n)}$ | 先验固定，后验依赖数据 | 是（Gibbs 风险） | iid、$\ell\in[0,1]$、$P$ 独立于数据 | 需选先验/后验，MC 估计 | 先验差/大 KL 时空洞；界常松 |
| 前缀码/压缩界 | $\sqrt{(L\ln2+\log)/(2n)}$ | 编码/压缩方案 | 否（确定后验 $Q=\delta_{\hat h}$） | 合法前缀码、独立先验、有界损失 | 需构造合法编码 | 编码长于 $n$ 时空洞；编码选择需规范 |
| MDL | $L(h)+L(S\mid h)$ | 编码/模型选择 | 否（模型选择原则） | 选定编码与概率模型 | 可做模型选择/优化 | 非自动泛化证书；编码选择影响结论 |
| Kolmogorov 复杂度 | $K_U(h)$ | 理想最短程序 | 否 | 通用机/前缀码 | 不可计算 | 仅概念/上界；不能直接数值化 |

**为什么还需要 PAC-Bayes？** 它在以下场景有优势：（i）预测器本质随机或我们想用模型平均/噪声正则化；（ii）可以通过优化后验/先验 KL 直接优化界，不需先证明算法稳定性；（iii）先验可以编码架构/预训练知识，使复杂度与有效自由度而非原始参数数相关。代价是：需要选先验、界依赖 $\log$ 因子、对无界损失不直接适用、在深度网络上仍可能空洞。

### 2. PAC-Bayes 界的形式谱系

| 形式 | 表达式（示意） | 适用/优点 | 注意 |
| --- | --- | --- | --- |
| 固定 λ 形式 | $R_G\le\hat R_G+\frac{KL+\log(1/\delta)}{\lambda}+\frac{\lambda}{8n}$ | 推导干净；λ 固定时对所有 $Q$ 成立 | 对数据依赖 $Q$ 需离散化/选择 λ；非 √ 形式 |
| 平方根界（McAllester 型） | $R_G\le\hat R_G+\sqrt{\frac{KL+\log(2n/\delta)}{2n}}$ | 常用、易计算 | 常数/对数项依版本；界 >1 时空洞 |
| PAC-Bayes-kl | $\operatorname{kl}(\hat R_G\Vert R_G)\le\frac{KL+\log(2\sqrt n/\delta)}{n}$ | 贴近 0/1 边界更紧 | 需解凸方程；证明不展开 |
| 压缩/前缀码 | $R\le\hat R+\sqrt{\frac{L\ln2+\log(2n/\delta)}{2n}}$ | 明确的信息论/Occam 解释 | 编码须合法且独立于数据 |
| Gibbs vs 多数票 | $R(h_{\mathrm{maj}})\le2R_G(Q)$ | 把随机化界转为确定性分类器界 | 需独立采样/二分类 0-1；因子 2 |
| 数据依赖先验 | 需额外校正/数据划分 | 可利用预训练/无标签数据 | 不能直接用标准定理；$KL$ 可能被人为压低 |

## 成立条件、反例与常见误区

1. **“PAC-Bayes 就是贝叶斯后验推断，$Q$ 必须是后验 $P(h\mid S)$。”** 错误。PAC-Bayes 是频率派高概率界：$P$ 是先验参考分布，$Q$ 是任意分布，最优 $Q$ 不一定是贝叶斯后验；证明只用 KL 变分与 Hoeffding/McDiarmid，不需要似然归一化或后验存在性。贝叶斯后验推断与不确定性建模属于 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，二者共享 KL 但目标不同。
2. **“先验可以在看过数据后随意选择，因为界对所有 Q 成立。”** 错误。固定 λ 推导中使用了 $P$ 独立于 $S$ 才能把 $\mathbb E_S$ 与 $\mathbb E_{h\sim P}$ 交换并用 Hoeffding（若 $P$ 依赖 $S$，无法直接这样做）。数据依赖先验（如用同一数据选架构、预训练/超参数、后验中心）必须用独立数据划分、把先验选择纳入 KL/码长、或使用带校正的定理；否则界可能乐观失效。相反，**在数据上优化 $Q$** 是允许的，因为定理事件对事件上的所有 $Q$ 同时成立；但要区分“优化 $Q$”与“用同一数据选择先验/多次尝试后只报告最好界”。
3. **“PAC-Bayes 界直接给出确定性模型的风险。”** 不准确。界控制的是 Gibbs 风险 $R_G(Q)$（对 $h\sim Q$ 平均的随机预测器）。对二分类 0-1，$m$ 个独立样本的多数票风险 $\le2R_G(Q)$；但单个 $h\sim Q$ 的风险只期望等于 $R_G$，最大后验/均值预测器并无直接保证；需要额外转换或直接对确定性分布（$Q=\delta_h$）用压缩/PAC-Bayes。
4. **“损失可以任意无界，PAC-Bayes 照样成立。”** 错误。标准界的 $[0,1]$ 有界假设用于 Hoeffding 磨率与 Markov 控制；无界损失（如无界标签的平方损失、某些交叉熵实现）需要截断、次高斯/有界差假设或 Bernstein/方差型界。直接把无界交叉熵代入 $\sqrt{(KL+\log)/(2n)}$ 可能无数学依据；LLM 评估研究通常选择 Brier/0-1 等有界损失，正是这个原因（见 [Lamb et al., 2026](source:lamb-2026-pacbayes-llm-judges) 的设定）。
5. **“KL 越小模型越好/界越紧。”** 不一定。KL 小可能因为 $Q\approx P$，但此时经验 Gibbs 风险可能高；界是 Gibbs 风险与 KL 的权衡，优化 $Q$ 可能在两者间取舍。另外 KL 依赖先验与参数化：不同先验下同一个 $Q$ 的 KL 可差很多，界紧致不代表模型本身好；KL 也可因先验选择不当而任意大，使界空洞。
6. **“压缩文件小就自动证明泛化；Kolmogorov 复杂度可以算出来做证书。”** 错误。压缩界要求编码是合法前缀码、解码规则固定、先验独立于数据且包含编码信息（架构/精度/超参数）；仅把权重文件 gzip 可能忽略解码器/精度且依赖数据选择。Kolmogorov 复杂度不可计算，只能给出短程序的上界；高精度随机权重可能 Kolmogorov 复杂度很高但仍泛化，说明“参数的 KC”不是充分度量。MDL 是模型选择原则，不自动是有限样本高概率界。
7. **“Dziugaite & Roy 证明了 PAC-Bayes 解释深度网络泛化。”** 更准确的说法是：他们通过优化高斯后验/先验，在参数远多于样本的深度随机网络上报告了**非空洞**的 PAC-Bayes 界（[Dziugaite & Roy, 2017](source:dziugaite-roy-2017-pacbayes)，UAI 2017），证明了界可以不只是空洞；但界在数值上仍远松于实际测试误差，且依赖有界损失、特定网络/数据集与后验优化，不能直接外推到所有深度网络或 LLM。它说明 PAC-Bayes 是研究工具，不是完整解释。
8. **“PAC-Bayes 优化后界最小，就等价于测试误差最小。”** 错误。界是测试风险的保守上界，优化界可能在经验风险与 KL 之间取不同点，可能选择随机化/更保守的预测器；界紧致时才有指导意义。实际模型选择仍需独立验证/测试数据（见 [模型评估与统计推断](topic:fnd.ml.statistics)）；在分布偏移下，PAC-Bayes 保证只对训练分布成立（见 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)）。
9. **“数据依赖先验没有任何价值。”** 不是。利用与训练集独立的预训练数据、架构知识或留出集构造先验可以显著降低 KL 且保持合法性；关键是把数据划分/选择过程正确纳入分析。现代深度 PAC-Bayes 常用预训练/无标签数据或参数高效微调来设计先验/后验，但这需要明确独立性假设与选择代价。

## 前沿与开放问题

以下工作来自 sources.json 已收录来源，标注类型与状态；具体数值和结论应按原文设定理解：

- **PAC-Bayes 的友好教程与紧致化**：Alquier 的 *User-friendly introduction to PAC-Bayes bounds* 系统介绍 PAC-Bayes 定理、KL 复杂度、先验选择、数据依赖先验、压缩/紧致界与常见陷阱（[Alquier, 2024](source:alquier-2024-pacbayes)，*Foundations and Trends in Machine Learning* 综述；arXiv 2021）。它强调简单证明与界的适用条件；但如何在高维/大模型上选到好先验、如何解释非空洞界与真实泛化的差距仍是开放问题。
- **LLM 裁判的紧 PAC-Bayes 证书**：Lamb、Torr 与 Rudner 将 PAC-Bayes 压缩界改进用于大语言模型裁判的安全分类风险认证，报告在参数高效微调（PEFT）等设置下得到非空洞甚至紧致的证书，并覆盖 Brier 等有界损失（[Lamb et al., 2026](source:lamb-2026-pacbayes-llm-judges)，arXiv 预印本，2026-11）。该工作把 PAC-Bayes 从经典小模型推向 LLM 评估场景，但属于预印本，需独立复现与同行评审；其设定依赖有界损失、裁判分布与 PEFT 结构，跨模型/跨任务/分布偏移下的稳健性、先验选择、非独立提示/样本与计算成本仍是挑战。
- **开放问题**：能否在万亿参数规模上得到既紧又计算可行的非空洞 PAC-Bayes/压缩界？如何处理无界损失（如生成式对数似然、长度归一化）与自适应/数据依赖先验的选择偏差？在分布偏移、提示分布变化与多任务评估下，PAC-Bayes 证书如何转化为子群/OOD 保证？压缩/量化、稀疏化与 PAC-Bayes 先验如何产生真正非空洞的界而非仅仅“理论上可能”？这些问题尚无统一答案；阅读新结果时应检查损失有界性、先验独立性、采样/优化误差与数据规模。

## 自测与面试追问

1. **推导题**：从 Hoeffding 磨率和 Donsker–Varadhan 变分式推导 PAC-Bayes 固定 $\lambda$ 形式；说明先验 $P$ 独立于 $S$、损失 $[0,1]$ 与“所有 $Q$ 同时成立”各在何处使用。  
   *要点*：Hoeffding 给出对固定 $h$ 的 $\mathbb E_S e^{\lambda(R-\hat R)}\le e^{\lambda^2/(8n)}$；$P$ 独立才能把 $\mathbb E_S\mathbb E_P$ 交换；对 $Z(S)$ 用 Markov 得到 $\log Z\le\lambda^2/(8n)+\log(1/\delta)$ 的统一事件（不依赖 $Q$）；对任意 $Q$ 用 Donsker–Varadhan $E_Q[g]\le KL(Q\|P)+\log E_P[e^g]$ 得界；最后除以 $\lambda$。固定 $Q$ 时可优化 $\lambda$ 得平方根；对所有 $Q$ 同时的平方根形式需要额外离散化/对数因子。
2. **计算题**：有限类 $M=1024$ 均匀先验，$n=1000$，$\delta=0.05$，经验风险 $0.1$。分别计算确定后验 $Q=\delta_{\hat h}$ 与在 512 个假设上均匀的后验（假设 Gibbs 风险仍为 $0.1$）的 PAC-Bayes 界（使用 $\log(2n/\delta)$ 形式），并解释差别。  
   *要点*：确定后验 KL$=\ln1024=6.931$，复杂度项 $\sqrt{(6.931+10.5966)/2000}\approx0.0936$，界 $0.1936$；混合后验 KL$=\ln2=0.693$，复杂度项 $0.0751$，界 $0.1751$；随机化降低 KL 项，但若混合使 Gibbs 风险增大则会抵消，需权衡。
3. **计算/判断题**：先验 $\mathcal N(0,I_d)$，后验 $\mathcal N(\mu,\operatorname{diag}(\sigma_i^2))$。当 $\mu=1,\sigma^2=0.25$ 时单维 KL 是多少？$d=10^6$、$n=1000$、$\delta=0.05$ 时 PAC-Bayes 复杂度项是多少？说明“参数多”与“界空洞”的关系。  
   *要点*：单维 $KL=\frac12(1+0.25-1-\ln0.25)=0.8181$；$d=10^6$ 时 $KL\approx8.18\times10^5$，复杂度项 $\approx20.2>1$，界空洞；关键是被后验移动的有效维度与幅度（有效 KL），而非单纯参数个数；小 KL/稀疏/PEFT/压缩可降低有效复杂度，但需合法先验与方差选择。
4. **设计题**：你有一个预训练模型和少量标注数据，想用 PAC-Bayes 给一个模型选择/评估证书。先验、后验、损失、数据划分应如何设计？哪些做法会破坏证书？  
   *要点*：先验 $P$ 必须不依赖用于界的数据；可用与标注数据独立的预训练/无标签数据或固定初始化构造先验，或把数据划分为先验选择集与评估集；后验 $Q$ 可在评估数据上优化（界对所有 $Q$ 同时成立），但若用同一批数据选先验/架构/超参数/多次尝试后报告最优，需计入选择代价或使用独立验证；损失需有界（如 Brier、0-1 或截断交叉熵）或使用相应无界损失定理；采样估计 Gibbs 风险要加置信/足够样本；不要用测试数据做先验/调参；保证 iid/分布假设，否则只对训练分布有效。
5. **概念题**：比较 PAC-Bayes、前缀码压缩界、MDL 与 Kolmogorov 复杂度：它们共享什么直觉，各自需要什么，为何 Kolmogorov 复杂度不能直接当数值界？  
   *要点*：共享“短描述/少有效假设→泛化”的 Occam 直觉；PAC-Bayes 用先验—后验 KL 与 Gibbs 风险，前缀码把 KL 变成码长 $L\ln2$，二者给出有限样本高概率界；MDL 用两段码长做模型选择，是原则而非自动高概率界，需概率模型/编码选择；Kolmogorov 复杂度理想化为不可计算的最短程序长度，只定义到加性常数、不可计算、不能处理高精度权重/训练算法整体，且权重本身 KC 可能很大但仍泛化，因此只能作概念/上界而非工程证书。

## 参考资料与覆盖检查

- Mehryar Mohri, Afshin Rostamizadeh & Ameet Talwalkar, *Foundations of Machine Learning*（2nd ed., MIT Press, 2018）：PAC-Bayes 界、随机化预测器与 KL 复杂度（[mohri-fml](source:mohri-fml)）。
- David A. McAllester, *Some PAC-Bayesian Theorems*（Machine Learning, 1999）：PAC-Bayes 原始论文与模型平均界（[mcallester-1999-pacbayes](source:mcallester-1999-pacbayes)）。
- Gintare Karolina Dziugaite & Daniel M. Roy, *Computing Nonvacuous Generalization Bounds for Deep (Stochastic) Neural Networks with Many More Parameters than Training Data*（UAI 2017）：深度随机网络的非空洞 PAC-Bayes 界（[dziugaite-roy-2017-pacbayes](source:dziugaite-roy-2017-pacbayes)）。
- Pierre Alquier, *User-friendly introduction to PAC-Bayes bounds*（*Foundations and Trends in Machine Learning*, 2024）：PAC-Bayes 综述、先验选择与紧致化（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。
- David J. C. MacKay, *Information Theory, Inference, and Learning Algorithms*（Cambridge University Press, 2003）：MDL、编码与信息论学习视角（[mackay-itila](source:mackay-itila)）。

**覆盖检查。** 本单元对应知识数据要点：① PAC-Bayes 定理与先验/后验 KL 复杂度——见定义、变化测度完整推导与数值示例；② 随机化预测器与 Gibbs 风险——见 Gibbs 定义、多数票推导与误区 3；③ 压缩界、最小描述长度与 Kolmogorov 复杂度——见前缀码压缩界、样本压缩、MDL 两段码与 KC 性质；④ 界紧致性、先验选择与数据依赖界——见 PAC-Bayes 变体、先验选择条件、误区 2/5/7 与前沿；⑤ 与 VC/Rademacher 界及深度网络应用的比较——见对比表、Dziugaite & Roy 与 Lamb 等讨论。边界：本单元只讲 PAC-Bayes/压缩/MDL 泛化证书；贝叶斯后验计算与不确定性建模属于 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，KL/熵/率失真的基础属于 [信息论与熵](topic:fnd.math.information)，VC/PAC 与 Rademacher/稳定性分别在 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac) 与 [Rademacher 复杂度与算法稳定性](unit:fnd.ml.learning.rademacher-stability)，过参数化现象在 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization)。
