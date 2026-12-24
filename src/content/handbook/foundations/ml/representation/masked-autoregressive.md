---
uid: fnd.ml.representation.masked-autoregressive
kind: unit
title: 生成式自监督、掩码与自回归目标
description: 比较自编码、去噪自编码、掩码语言模型、span corruption、ELECTRA 与自回归目标的概率结构，推导教师强制与预训练-微调差距。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

前面两单元主要讨论判别式自监督：用增强视图构造正负样本，在球面上学习表示。另一条同样重要、甚至更早成熟的路线是**生成式自监督**：不构造负样本，而是让模型从被破坏或部分可见的数据中恢复信息。最直接的形式是自编码器（autoencoder）：把输入压到低维瓶颈再重构；更稳健的形式是去噪自编码器：先破坏输入，再要求模型恢复原始内容。到了 Transformer 时代，这条路线分化出两种主流目标：

- **掩码式**：随机遮住一部分输入（如词元、图像块），用上下文恢复被遮住的内容。BERT 的掩码语言模型（masked language modeling, MLM）利用左右双向上下文；T5 的 span corruption 用编码器-解码器预测被替换的连续片段；ELECTRA 用替换 token 检测（replaced token detection, RTD）把生成式任务转成判别式任务。
- **自回归式**：按链式法则把序列概率分解为下一 token 的条件概率乘积，$p_\theta(x_{1:T})=\prod_t p_\theta(x_t\mid x_{<t})$。GPT 系列用大规模自回归预训练获得生成能力与上下文学习能力，并成为现代大模型基座的主流目标。

这两类目标都能从无标签数据中学习表示，却在**概率语义、信息访问、生成能力与表示性质**上有本质差异。MLM 是双向的，适合理解与表示学习，但它并不是一个归一化的序列概率模型；自回归目标是精确的似然分解，能直接采样与计算困惑度，但每个位置只能看左侧上下文；自编码目标可以学到压缩表示，却存在恒等解、低层细节主导与“重构好不等于下游好”的问题。此外，**预训练目标与判别式微调之间存在结构性差距**：预训练优化的是 token 级去噪或似然，下游可能是分类、检索、推理或对话；预训练损失下降不保证下游性能同比例提升。

本单元结束时，你应能：

1. 写出自编码、去噪自编码、MLM、span corruption、RTD、因果自回归与 prefix LM 的目标函数、成立条件与差别；
2. 推导线性自编码器与 PCA 的关系，以及去噪自编码器在平方损失下的最优解是条件期望；
3. 推导 MLM 的伪似然/条件独立假设与真实联合分布之间的 KL 差距，说明它为什么不是序列似然模型；
4. 推导自回归链式法则与交叉熵、困惑度的关系，解释教师强制、并行训练与曝光偏差；
5. 分析预训练目标与下游判别式微调之间的差距，并针对分类、检索、生成任务选择合适的目标；
6. 识别“15% 掩码比例普适”“MLM 能直接生成”“重构越准表示越好”等常见误区。

先修包括 [分布式假设、流形假设与表示动机](unit:fnd.ml.representation.distributed-manifold) 的表示与压缩视角、[对比学习、InfoNCE 与负样本](unit:fnd.ml.representation.contrastive-infonce) 的自监督框架，以及 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding) 中的交叉熵、KL 与困惑度。语言模型结构可参考 [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive) 和 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)；本单元不重复 Transformer 架构细节，只关注目标函数与表示含义。

## 先修检查与直觉

**自编码器的直觉**是“信息瓶颈”：如果编码器把输入压缩到低维 $z$，解码器必须从 $z$ 恢复输入，模型就被迫保留最重要的信息。**去噪自编码器的直觉**是“必须理解结构才能补全”：如果输入的一个维度被随机遮掉，仅靠记忆像素无法恢复，模型要利用其他维度的相关性；当噪声足够强时，恒等映射不再是最优解。**MLM 的直觉**是“完形填空”：看到“猫坐在___上”，模型同时利用左右文脉预测“垫子”或“地板”；因此需要双向注意力。**自回归的直觉**是“逐词续写”：给定前缀预测下一个 token，概率乘积恰好给出整句概率，所以能计算似然、能采样；但生成第 $t$ 个 token 时看不到未来。

这些直觉有几个边界。自编码器没有瓶颈或噪声约束时，直接学恒等映射就能让损失为零，表示毫无用处；MLM 的完形填空依赖把多个被遮位置**独立**预测的近似，无法表达被遮 token 之间的相关性，也不是联合概率；自回归虽然给出精确似然，但训练时总看到真实前缀（教师强制），推理时看到自己生成的前缀，存在分布偏差；而且“似然高”不必然意味着“表示适合分类”或“生成事实正确”。下面的定义会把这些直觉精确化。

<figure class="theory-figure">
<svg viewBox="0 0 760 255" role="img" aria-labelledby="rep-u4-title rep-u4-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rep-u4-title">掩码语言模型、自回归模型与自编码器的信息流对比</title>
<desc id="rep-u4-desc">左图掩码语言模型：五个词元中第三个被遮住，左右两侧词元都有箭头指向它，只对掩码位置计算损失。中图自回归模型：每个词元只接收左侧词元的箭头，所有位置计算损失，训练可并行、推理逐 token。右图自编码器和去噪自编码器：输入经编码器压缩到瓶颈再解码重构，输入可先加噪。</desc>
<defs>
<marker id="rep-u4-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
<marker id="rep-u4-noise" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#a1552f"/></marker>
</defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="16" width="238" height="222" rx="8" fill="#f7f9fb" stroke="#c8d3dd"/>
<text x="133" y="36" text-anchor="middle" font-size="13">掩码语言模型（双向）</text>
<g>
<rect x="30" y="66" width="34" height="30" rx="4" fill="#eef5f1" stroke="#057465"/><text x="47" y="86" text-anchor="middle">w₁</text>
<rect x="72" y="66" width="34" height="30" rx="4" fill="#eef5f1" stroke="#057465"/><text x="89" y="86" text-anchor="middle">w₂</text>
<rect x="114" y="66" width="40" height="30" rx="4" fill="#f3ede6" stroke="#a1552f"/><text x="134" y="86" text-anchor="middle" font-size="11">[MASK]</text>
<rect x="162" y="66" width="34" height="30" rx="4" fill="#eef5f1" stroke="#057465"/><text x="179" y="86" text-anchor="middle">w₄</text>
<rect x="204" y="66" width="34" height="30" rx="4" fill="#eef5f1" stroke="#057465"/><text x="221" y="86" text-anchor="middle">w₅</text>
</g>
<path d="M64 96 Q 85 132, 118 100" fill="none" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<path d="M106 96 Q 122 128, 128 100" fill="none" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<path d="M170 96 Q 155 128, 142 100" fill="none" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<path d="M212 96 Q 190 132, 152 100" fill="none" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<text x="133" y="158" text-anchor="middle" fill="#586779">预测 w₃，左侧与右侧都可见</text>
<text x="133" y="178" text-anchor="middle" fill="#586779">损失只算在被遮位置</text>
<text x="133" y="198" text-anchor="middle" fill="#586779">15% 选中 · 80/10/10 替换</text>
<text x="133" y="218" text-anchor="middle" fill="#586779">无联合归一化，不能直接采样</text>
<rect x="266" y="16" width="238" height="222" rx="8" fill="#f7f9fb" stroke="#c8d3dd"/>
<text x="385" y="36" text-anchor="middle" font-size="13">自回归（因果）</text>
<g>
<rect x="282" y="66" width="34" height="30" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="299" y="86" text-anchor="middle">w₁</text>
<rect x="324" y="66" width="34" height="30" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="341" y="86" text-anchor="middle">w₂</text>
<rect x="366" y="66" width="34" height="30" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="383" y="86" text-anchor="middle">w₃</text>
<rect x="408" y="66" width="34" height="30" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="425" y="86" text-anchor="middle">w₄</text>
<rect x="450" y="66" width="34" height="30" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="467" y="86" text-anchor="middle">w₅</text>
</g>
<g stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)">
<line x1="316" y1="82" x2="324" y2="82"/><line x1="358" y1="82" x2="366" y2="82"/>
<line x1="400" y1="82" x2="408" y2="82"/><line x1="442" y1="82" x2="450" y2="82"/>
<line x1="299" y1="96" x2="383" y2="103"/>
<line x1="341" y1="96" x2="383" y2="103"/>
</g>
<text x="385" y="158" text-anchor="middle" fill="#586779">p(x)=∏ p(xₜ | x&lt;ₜ)</text>
<text x="385" y="178" text-anchor="middle" fill="#586779">所有位置参加下一 token 损失</text>
<text x="385" y="198" text-anchor="middle" fill="#586779">训练用真实前缀（教师强制）</text>
<text x="385" y="218" text-anchor="middle" fill="#586779">精确似然、可直接采样</text>
<rect x="518" y="16" width="228" height="222" rx="8" fill="#f7f9fb" stroke="#c8d3dd"/>
<text x="632" y="36" text-anchor="middle" font-size="13">自编码 / 去噪自编码</text>
<rect x="532" y="66" width="44" height="38" rx="4" fill="#eef5f1" stroke="#057465"/><text x="554" y="89" text-anchor="middle">x</text>
<path d="M576 85 H 606" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<rect x="608" y="66" width="52" height="38" rx="4" fill="#eef5f1" stroke="#057465"/><text x="634" y="89" text-anchor="middle" font-size="11">编码器</text>
<path d="M660 85 H 684" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<rect x="686" y="74" width="26" height="22" rx="4" fill="#f3ede6" stroke="#a1552f"/><text x="699" y="89" text-anchor="middle" font-size="10">z</text>
<text x="632" y="136" text-anchor="middle" fill="#586779">z 的瓶颈维度或噪声约束</text>
<text x="632" y="156" text-anchor="middle" fill="#586779">防止恒等映射</text>
<path d="M686 132 H 660" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<rect x="608" y="114" width="52" height="38" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="634" y="137" text-anchor="middle" font-size="11">解码器</text>
<path d="M608 133 H 578" stroke="#586779" stroke-width="1.4" marker-end="url(#rep-u4-arrow)"/>
<rect x="532" y="114" width="44" height="38" rx="4" fill="#eef3f8" stroke="#3b5b7a"/><text x="554" y="137" text-anchor="middle">x̂</text>
<path d="M554 104 V 112" stroke="#a1552f" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#rep-u4-noise)"/>
<text x="544" y="126" fill="#a1552f" font-size="10">加噪 x̃</text>
<text x="632" y="186" text-anchor="middle" fill="#586779">mse 下的最优重构 = 条件期望</text>
<text x="632" y="206" text-anchor="middle" fill="#586779">重构目标偏重低层细节</text>
<text x="632" y="226" text-anchor="middle" fill="#586779">表示质量需下游探测</text>
</g>
</svg>
<figcaption>

图 1：三种生成式自监督目标的信息流。左：掩码语言模型同时利用左右上下文，只对被遮 token 计损失；中：自回归模型每个位置只看左侧，所有位置计下一 token 损失，似然精确但推理需串行生成；右：自编码器通过瓶颈或噪声约束避免恒等映射，重构质量与表示质量不能等同。

</figcaption>
</figure>

## 严格定义、符号与假设

**定义（自编码器）。** 设输入 $x\in\mathcal{X}$，编码器 $f_\theta:\mathcal{X}\to\mathbb{R}^r$，解码器 $g_\phi:\mathbb{R}^r\to\mathcal{X}$。最小化重构风险

$$
\mathcal{L}_{\mathrm{AE}}(\theta,\phi)
=\mathbb{E}_{x\sim p_{\text{data}}}\left[\ell\big(x,g_\phi(f_\theta(x))\big)\right],
$$

其中 $\ell$ 可为平方误差（连续数据）或交叉熵（离散 token）。若 $r\ge \dim(\mathcal{X})$ 且模型足够灵活，恒等映射 $g_\phi\circ f_\theta=\mathrm{id}$ 是零损失解；因此自编码器必须通过瓶颈 $r\ll D$、稀疏/噪声正则、参数共享或架构限制排除恒等解。**假设**：数据的低层重构误差足以学习有意义的结构；该假设在图像像素、文本 token 等场景可能成立，也可能鼓励记忆高频噪声。

**定义（去噪自编码器）。** 给定破坏过程 $C(\tilde x\mid x)$（如随机遮盖、加高斯噪声、替换 token），去噪目标为

$$
\mathcal{L}_{\mathrm{DAE}}(\theta,\phi)
=\mathbb{E}_{x\sim p_{\text{data}},\,\tilde x\sim C(\cdot\mid x)}
\left[\ell\big(x,g_\phi(f_\theta(\tilde x))\big)\right].
$$

与 AE 不同，DAE 的输入和目标是不同变量，因此即使在瓶颈维度较大时也不一定学到恒等映射；但若噪声太弱，最优解仍接近恒等；若噪声过强，后验 $p(x\mid\tilde x)$ 不确定性大，模型可能只学到均值或退化。**假设**：破坏过程保留足够信息使 $x$ 可从 $\tilde x$ 部分推断，同时消除捷径。

**定义（掩码语言模型）。** 给定 token 序列 $x=(x_1,\dots,x_T)$，随机选择掩码位置集合 $M\subset\{1,\dots,T\}$，构造损坏序列 $\tilde x$：若 $t\in M$，以一定概率替换为特殊 token [MASK] 或随机 token 或保持原 token；若 $t\notin M$，保持 $x_t$。BERT 式的 MLM 目标为

$$
\mathcal{L}_{\mathrm{MLM}}(\theta)
=\mathbb{E}_{x,M}\left[-\sum_{t\in M}\log p_\theta(x_t\mid \tilde x)\right],
$$

其中编码器对整个 $\tilde x$ 做双向自注意力，$p_\theta(x_t\mid\tilde x)$ 通常由该位置隐状态经 softmax 得到。BERT 原文的替换规则是：先选 15% 的 token 作为候选；其中 80% 替换为 [MASK]，10% 替换为随机 token，10% 保持不变（[Devlin et al., 2018](source:bert-2018)）。目标只对 $M$ 中的位置求和，且每个位置独立地从同一个损坏上下文预测。**假设**：被遮 token 之间近似条件独立；随机替换/保持机制缓解训练与下游（没有 [MASK]）的分布差异。这些假设均不是严格联合概率建模。

**定义（span corruption）。** T5 在输入序列中随机选择若干连续片段（span），用 sentinel token 替换，形成编码器输入 $\tilde x$；解码器以 teacher forcing 方式生成被替换的片段（含 sentinel 标记），损失只计算目标片段中的 token（[Raffel et al., 2019](source:t5-2019)）。与 BERT MLM 不同，T5 对一段连续 token 做联合预测，且使用编码器-解码器结构，因此可以用于生成任务；但被破坏片段的选择与联合目标仍不是对原始序列精确似然的分解。

**定义（ELECTRA 的替换 token 检测）。** ELECTRA 训练一个小型生成器 $G$ 按 MLM 目标生成替换 token，再训练判别器 $D$ 对每个位置做二分类：判断该 token 是否被生成器替换过。损失为

$$
\mathcal{L}_{\mathrm{RTD}}(\theta_D)
=\mathbb{E}_{x,\tilde x}\left[-\sum_{t=1}^{T}
\left(y_t\log D(\tilde x)_t+(1-y_t)\log(1-D(\tilde x)_t)\right)\right],
$$

其中 $y_t=1$ 表示位置 $t$ 被替换。判别器看到的是生成器输出与原始 token 混合的序列，且**每个位置都提供二分类监督**（而 MLM 只对约 15% 位置提供词表分类监督），因此样本效率更高（[Clark et al., 2020](source:electra-2020)）。代价是多一个生成器、训练目标耦合，且判别器本身不能直接生成文本。

**定义（因果自回归语言模型与教师强制）。** 对序列 $x=(x_1,\dots,x_T)$，自回归模型参数化

$$
p_\theta(x_{1:T})=\prod_{t=1}^{T}p_\theta(x_t\mid x_{<t}),
$$

其中 $x_{<t}=(x_1,\dots,x_{t-1})$，模型通过因果注意力掩码保证位置 $t$ 只看到 $1,\dots,t-1$。训练目标为平均负对数似然（交叉熵）：

$$
\mathcal{L}_{\mathrm{AR}}(\theta)
=-\frac1T\sum_{t=1}^{T}\log p_\theta(x_t\mid x_{<t}^{\text{data}}).
$$

**教师强制**（teacher forcing）指训练时条件于真实前缀 $x_{<t}^{\text{data}}$，因此所有位置的目标可以在一次前向中并行计算（配合因果掩码）。推理（采样）时，条件变为模型自己生成的前缀 $\hat x_{<t}$：$\hat x_t\sim p_\theta(\cdot\mid\hat x_{<t})$，逐步串行生成。训练与推理条件分布不同，称为**曝光偏差**（exposure bias）或训练-推理错配。

**定义（prefix LM）。** prefix LM 对序列前 $T_p$ 个 token（prefix）使用双向注意力，对后续 continuation 使用因果注意力；目标是在给定 prefix 的条件下建模 continuation：

$$
\mathcal{L}_{\mathrm{prefix}}
=-\sum_{t=T_p+1}^{T}\log p_\theta(x_t\mid x_{\le T_p},x_{T_p+1:t-1}).
$$

它介于编码器式双向理解与解码器式自回归生成之间，常见于统一理解与生成的架构探索；具体实现与训练目标因模型而异。

**符号与假设表。**

| 符号 | 含义 | 假设/说明 |
| --- | --- | --- |
| $x_{1:T}$ | 长度为 $T$ 的 token 序列 | 离散词表 $\mathcal{V}$；连续数据用向量表示 |
| $M,\tilde x$ | 掩码位置集合、损坏序列 | MLM 随机采样；BERT 采用 15% 候选与 80/10/10 替换 |
| $p_\theta(x_t\mid \tilde x)$ | 双向编码器在位置 $t$ 的预测 | 在 $\mathcal{V}$ 上 softmax；不同掩码位置条件独立假设 |
| $\theta,\phi$ | 编码器/解码器或模型参数 | 不同目标共享架构思想但不共享概率解释 |
| $p_\theta(x_t\mid x_{<t})$ | 因果下一 token 分布 | 由因果掩码保证；训练用真实前缀，推理用生成前缀 |
| $\mathrm{KL},H,\mathrm{PP}$ | KL 散度、熵、困惑度 | 自然对数；$\mathrm{PP}=e^{\frac1T\sum_t-\log p(x_t\mid x_{<t})}$ |

## 推导与机制

### 1. 线性自编码器为什么等价于 PCA

先看无偏置线性自编码器。设中心化数据矩阵 $X\in\mathbb{R}^{n\times D}$，编码器 $W\in\mathbb{R}^{D\times r}$，解码器 $V\in\mathbb{R}^{r\times D}$，重构 $\hat X=XWV$。目标为

$$
\min_{W,V}\ \frac1n\|X-XWV\|_F^2.
$$

乘积 $WV$ 的秩至多为 $r$，因此 $\hat X$ 属于秩不超过 $r$ 的矩阵集合。由 Eckart–Young 定理（见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)），固定秩 $r$ 下 Frobenius 最优近似是截断 SVD：

$$
X_r=U_r\Sigma_r V_r^\top,\qquad
\|X-X_r\|_F^2=\sum_{i>r}\sigma_i^2,
$$

其中 $\sigma_1\ge\sigma_2\ge\cdots$ 为 $X$ 的奇异值。取 $W$ 的列空间为前 $r$ 个右奇异向量、$V$ 的对应行适当缩放即可达到该下界。若进一步约束 $W^\top W=I_r$ 并绑定 $V=W^\top$（tied 权重、正交编码），则

$$
\|X-XWW^\top\|_F^2
=\|X\|_F^2-\operatorname{tr}(W^\top X^\top XW).
$$

最大化 $\operatorname{tr}(W^\top X^\top X W)$ 在 $W^\top W=I_r$ 下等价于取 $X^\top X$ 最大的 $r$ 个特征向量（Ky Fan 定理），即主成分子空间。因此：

- 线性瓶颈自编码器的最优重构子空间就是 PCA 子空间，重构误差由被丢弃的奇异值平方和决定；
- 如果没有瓶颈（$r\ge\operatorname{rank}(X)$），模型可以学恒等映射，损失为零但没有压缩；
- 非线性自编码器不再有全局 PCA 保证，但“压缩—重构”的机制仍提供表示学习动机；其优化是非凸的，可能学到与任务无关的低层变化。

### 2. 去噪自编码器的最优解是条件期望

固定损坏输入 $\tilde x$，对平方损失 $\mathbb{E}[\|x-r(\tilde x)\|_2^2]$ 关于重构函数 $r(\tilde x)$ 逐点求导：

$$
\nabla_{r(\tilde x)}\mathbb{E}\left[\|x-r(\tilde x)\|^2\mid\tilde x\right]
=2\left(r(\tilde x)-\mathbb{E}[x\mid\tilde x]\right)=0,
$$

因此最优重构为

$$
r^*(\tilde x)=\mathbb{E}[x\mid\tilde x].
$$

这就是去噪自编码器学习数据条件结构的数学解释：模型不是记忆噪声，而是估计给定损坏输入下原始数据的条件均值。以二值向量为例，若遮掉 $x_2$ 只保留 $x_1$，最优输出每个坐标的概率 $p(x_{2j}=1\mid x_1)$；如果两个坐标相关，条件均值会随 $x_1$ 变化，模型就必须学习这种依赖才能降低均方误差。注意该结论依赖损失与噪声模型：对交叉熵损失，最优解是对应条件分布的 softmax 参数；对过强噪声，条件后验接近边缘分布，模型退化为常数预测，无法学到语义。

### 3. MLM 是伪似然，不是序列似然

考虑两个被遮 token 的简单情形：上下文为 $a$，被遮变量为 $(B,C)$。真实条件分布为 $p(B,C\mid a)$。BERT 式 MLM 用同一个上下文分别预测：

$$
q(B,C\mid a)=p_\theta(B\mid \tilde x)\,p_\theta(C\mid \tilde x),
$$

即假设给定损坏上下文后 $B\perp C$。它的损失是交叉熵

$$
-\mathbb{E}_{p(B,C\mid a)}\left[\log q(B,C\mid a)\right]
=H(B,C\mid a)+\mathrm{KL}\left(p(B,C\mid a)\,\|\,q(B,C\mid a)\right).
$$

当真实条件中存在相关性时，KL 项严格为正，最优的独立分解无法表示联合分布。例如设 $B=C$ 几乎必然成立，且边缘各为 $1/2$；真实联合为 $(0,0)$ 与 $(1,1)$ 各 $1/2$，独立乘积为四个等概率 $1/4$。此时

$$
\mathrm{KL}=\frac12\log\frac{0.5}{0.25}+\frac12\log\frac{0.5}{0.25}=\log2\approx0.693,
$$

交叉熵比真实条件熵多出 $\log2$。即使模型完美预测每个边缘，也无法知道两个位置倾向于同时为 0 或同时为 1；如果采样时独立地从两个边缘抽 token，会生成 $(0,1)$、$(1,0)$ 这类真实分布中不存在的组合。

更一般地，MLM 不是对 $p(x_{1:T})$ 的归一化似然：它只对随机掩码集合 $M$ 上的条件分布做独立因子近似，没有对所有可能的掩码/被遮值求和归一化，也没有定义 $p_\theta(x)$。因此 MLM 的损失值不能直接与自回归困惑度比较，也不能直接用于计算句子概率或似然比；它更像是一个**去噪伪似然目标**。BERT 的“双向”让每个被遮位置能同时看左右上下文，这对表示学习很有价值，但代价正是失去自回归的链式分解与精确似然。span corruption 让解码器联合生成整段 span（在 span 内部按自回归分解），缓解了同一段内的独立性假设，但并未恢复对原始序列的精确似然。

### 4. 自回归链式法则、困惑度与教师强制

对任意联合分布 $p(x_{1:T})$，条件概率的链式法则给出恒等式

$$
p(x_{1:T})=p(x_1)\prod_{t=2}^{T}p(x_t\mid x_{<t}),
$$

不需要马尔可夫假设或独立性假设；只要模型能表示每个条件分布 $p_\theta(x_t\mid x_{<t})$，乘积就是归一化的序列概率。训练损失是负对数似然：

$$
\mathbb{E}_{x\sim p_{\text{data}}}[-\log p_\theta(x)]
=H(p_{\text{data}})+\mathrm{KL}(p_{\text{data}}\,\|\,p_\theta),
$$

因此最小化自回归交叉熵等价于最小化前向 KL（在模型类可表示时）与真实熵常数之和。平均每 token 负对数似然 $\bar\ell=\frac1T\sum_t-\log p_\theta(x_t\mid x_{<t})$ 的指数称为困惑度

$$
\mathrm{PP}=\exp(\bar\ell),
$$

可解释为“模型每步平均在多宽的候选分布上犹豫”；$\bar\ell$ 以 nats 计，换成 bits 需除以 $\ln2$。

**教师强制的分布偏差**可以这样看：训练时最小化的是

$$
\mathcal{L}_{\text{train}}(\theta)
=\mathbb{E}_{x\sim p_{\text{data}}}\left[-\sum_t\log p_\theta(x_t\mid x_{<t}^{\text{data}})\right],
$$

而推理时第 $t$ 步的输入前缀可能来自模型自身的条件分布 $p_\theta(\hat x_{<t})$，不再是数据分布。一旦早期 token 出错，后续前缀离开训练分布，后续条件分布可能没有在训练中见过充分样本，误差可能累积。对于短序列、大模型和强数据覆盖，单步错误可被上下文纠正；对于长序列生成、低资源领域或需要精确约束的任务，曝光偏差会影响忠实度与稳定性。常见缓解包括：

- **计划采样**（scheduled sampling）：训练中按概率使用模型预测替换真实前缀，逐步暴露推理条件；但会引入有偏目标和训练不稳定；
- **强化学习/偏好优化后训练**：直接优化序列级奖励或人类偏好，而不是只优化 token 级似然；
- **迭代/扩散式解码**：并行生成或迭代去噪，减少严格从左到右的错误传播，但改变概率分解与训练目标；
- **数据与规模**：更大规模、更多样数据与更强模型通常缓解若干错误，但不消除原理性前缀分布偏移。

注意教师强制也带来一个巨大优势：训练时所有位置可以并行计算（利用因果掩码一次前向得到整段 logits），而推理若不用缓存则每步重算前缀，通常用 KV cache 将注意力开销降低到与已生成长度线性相关。这是“训练并行、推理串行”的典型来源。

### 5. T5、ELECTRA 与 prefix LM 的机制差异

**T5 span corruption** 把随机连续片段替换为 sentinel token，解码器联合预测每个片段中的多个 token。相比 BERT 的逐 token 独立 MLM：

- 编码器输入更短（被替换片段压缩成一个 sentinel），计算更省；
- 解码器在片段内部按自回归顺序生成，保留片段内 token 相关性；
- 因为目标包含变长片段与 sentinel，模型天然适合文本到文本的生成与迁移任务（[Raffel et al., 2019](source:t5-2019)）。

但仍需注意：T5 的损坏过程是随机采样的，训练目标是对“给定损坏输入预测被选片段”的条件似然，而不是原始序列的精确似然；不同 span 选择对应不同条件任务。它也不是“比 MLM 更好”的普适结论，而是编码器-解码器结构与生成式迁移的取舍。

**ELECTRA 的 RTD** 把生成器产生的 token 替换结果交给判别器，判别器对**每个位置**预测是否被替换。与 MLM 只在 15% 位置做 $|\mathcal{V}|$ 类分类相比，RTD 在每个位置做二分类，监督密度约高一个数量级，且判别器学习的是局部替换检测信号；生成器与判别器共享输入表示或分别训练，整体计算成本需要权衡。ELECTRA 的表示适合做判别式下游任务，但它不直接给出生成模型；若需要生成，需要额外生成器或改用其他目标（[Clark et al., 2020](source:electra-2020)）。

**Prefix LM** 的核心是通过注意力掩码把双向理解区与因果生成区拼接：prefix 内 token 可相互看见（适合把任务描述、检索文档或图像 token 作为条件），continuation 只能看 prefix 与左侧 continuation。它试图在同一个模型中同时获得双向编码与自回归生成的好处；代价是掩码设计、位置编码与训练数据格式需要配套，且 prefix 与 continuation 的边界是人为设定的。prefix LM 并非本单元定义的独立概率模型，而是条件生成目标与注意力模式的一种组合；理解它有助于分析“为什么 encoder-decoder、decoder-only 与 prefix 结构在不同任务上各有取舍”，但具体实现与效果依赖模型规模、数据与训练配方。

### 6. 生成式预训练与判别式微调的差距

预训练目标与下游任务之间存在多个层次的错配：

- **预测对象错配**：MLM 预测单个被遮 token，AR 预测下一 token；下游任务可能是句子分类、检索排序、问答或长文本生成。表示中编码的局部共现统计未必线性可解码为句子级标签，序列似然也未必奖励任务所需的判别特征。
- **上下文访问错配**：MLM 使用双向上下文，可能更适合需要全局理解的分类与抽取；AR 每个位置只看左侧，但在生成时天然匹配因果结构。下游若要求看全文再打分，AR 表示需要额外池化、双向编码器或双向微调；若要求续写，MLM 不能直接归一化采样。
- **训练/推理分布错配**：教师强制训练与自回归采样错配；MLM 的 [MASK] 只在预训练出现，下游没有 [MASK]，80/10/10 替换只能部分缓解；T5 的 sentinel 与任务格式在下游需要统一。
- **数据分布错配**：预训练语料与下游领域不同，表示可能编码领域捷径、频率偏差或评测污染；预训练损失下降不保证目标分布上的条件关系正确。
- **优化与容量错配**：微调会改变表示，既可能修复预训练缺陷，也可能覆盖有用信息并导致灾难性遗忘；线性探测/特征提取则受限于线性可分性与层选择。

这些错配并不意味着预训练无用——大规模预训练表示确实带来了显著迁移收益，尤其是 GPT-3 展示了自回归预训练后的上下文学习与少样本能力（[Brown et al., 2020](source:gpt3-2020)）；BERT 展示了双向掩码表示在各类理解任务微调上的强迁移（[Devlin et al., 2018](source:bert-2018)）。但它们解释了为什么**预训练损失与下游性能不是单调对应**，也解释了为什么 decoder-only 自回归在规模化后成为主流：它把精确似然、可采样生成与大规模并行训练统一在一个目标里，并在足够规模下通过上下文学习适应多种任务；这不等于自回归目标在理论上对所有表示学习任务都最优。若需要严格的双向表示或编码器-解码器生成，其他目标仍有其价值。

## 算法流程与复杂度

### 掩码语言模型训练

```text
输入: 未标注 token 序列批 X (B×T), 词表 V, 编码器 f_θ, 掩码率 p=0.15
输出: 更新后的 θ 与掩码损失
1. 对每条序列均匀选位置 M ⊂ {1..T}, |M| ≈ pT
2. 对 t ∈ M:
     以 0.8 概率替换为 [MASK]，0.1 为随机 token，0.1 保持不变
   其余位置保持原 token，得到 x̃
3. H = f_θ(x̃, bidirectional_attention_mask)    # 双向自注意力 O(T² d)
4. logits = W H + b; loss = mean_{t∈M} CE(logits_t, x_t)  # 只算被遮位置
5. 反向传播; 注意下游没有 [MASK]，需评估表示而非只看训练损失
```

### 因果自回归训练与推理

```text
训练:
输入: 序列批 X (B×T), 因果 Transformer f_θ, 词表 V
1. 输入右移: [BOS, x_1, ..., x_{T-1}]; 目标 [x_1, ..., x_T]
2. 构造因果掩码 M_{ij}=0 (j≤i), -∞ (j>i)
3. logits = f_θ(inputs, M); loss = mean_{t} CE(logits_t, target_t)  # 所有位置并行
4. 反向传播

采样（推理）:
1. 给定 prefix p_0; 前向得到 logits_T, 采样 x_{T+1} ~ softmax(logits_T)
2. 将 x_{T+1} 追加到 prefix; 使用 KV cache 只计算新 token 的注意力
3. 重复直到 EOS 或最大长度; 注意采样温度/top-k/beam 会改变输出分布
```

Transformer 每层的自注意力在训练时对长度 $T$ 的序列需要 $O(T^2 d)$ 计算（$d$ 为隐藏维度；不含 $O(Td^2)$ 的投影/MLP），MLM 与 AR 的渐近量级相同；但 AR 训练对所有位置计损失（约 $T$ 个 token），MLM 通常只对约 15% 的掩码位置计损失；RTD 对所有位置做二分类，生成器与判别器两套前向增加常数因子；T5 编码器输入因 span 压缩而变短、解码器只处理被破坏片段。推理时 AR 必须串行生成 $T$ 步，KV cache 让每步注意力只对新查询与历史键值计算，总代价仍与生成长度二次相关（长序列），而单步解码成为延迟瓶颈；MLM 不能直接从左到右采样，若用迭代掩码解码则需多轮前向。

| 目标 | 上下文 | 监督位置/密度 | 概率模型 | 生成能力 | 典型用途与代价 |
| --- | --- | --- | --- | --- | --- |
| 自编码器 AE | 全输入（编码器） | 全重构 | 非生成式（重构） | 否 | 降维、表示；无瓶颈时易恒等 |
| 去噪自编码器 DAE | 损坏输入 | 全重构 | 条件重构/得分视角 | 弱/否 | 鲁棒表示；噪声太弱退化、太强丢信息 |
| MLM（BERT） | 双向 | 约 15%（词表分类） | 伪似然/独立因子 | 间接（迭代） | 理解表示、微调；无精确似然 |
| Span corruption（T5） | 编码器双向 + 解码器因果 | 被破坏片段（约 15%） | 片段条件似然 | 强（text-to-text） | 统一任务、生成；采样/目标非精确联合 |
| RTD（ELECTRA） | 判别器双向 | 100%（二分类） | 判别式（替换检测） | 否 | 高效编码表示；需生成器、不直接生成 |
| 因果自回归（GPT） | 左侧（因果） | 100%（词表分类） | 精确链式似然 | 强（直接采样） | 生成、上下文学习；推理串行、曝光偏差 |
| Prefix LM | prefix 双向 + 续写因果 | continuation | 条件序列似然 | 强 | 条件生成与理解；掩码/数据格式需设计 |

为什么选 A 而不是 B：如果目标是训练通用编码器用于分类、抽取、检索，双向 MLM 或较小的 RTD 判别器通常能以较低推理成本提供强表示；如果目标是开放式生成、少样本上下文学习、统一多任务接口，自回归（或编码器-解码器/prefix 条件生成）更自然；如果目标是压缩、去噪或表示几何分析，自编码/去噪目标更直接；如果希望减少对 15% 掩码的偏置，T5 span corruption 与 RTD 提供不同的监督密度与生成能力。没有脱离任务与规模的“最佳目标”。

## 手算示例

### 示例 1：自回归似然与困惑度

取长度 $T=3$ 的序列 $A,B,C$，模型给出

$$
p(A)=0.5,\qquad p(B\mid A)=0.4,\qquad p(C\mid AB)=0.25.
$$

由链式法则：

$$
p(A,B,C)=0.5\times0.4\times0.25=0.05.
$$

总负对数似然为 $-\log(0.05)\approx2.9957$ nats，平均每 token $\bar\ell=2.9957/3\approx0.9986$ nats；困惑度

$$
\mathrm{PP}=e^{0.9986}\approx2.714,
$$

换成 bits 为 $\bar\ell/\ln2\approx1.4406$ bits/token。如果模型在同一序列上把 $p(C\mid AB)$ 从 $0.25$ 提高到 $0.5$，联合概率变为 $0.1$，平均 NLL 降为 $-\log0.1/3\approx0.7675$，困惑度降为 $2.155$。这说明 AR 损失是严格的似然目标，数值可以与概率、编码长度直接对应；但“困惑度降低”只说明模型更好拟合数据分布，不保证下游任务更好。

### 示例 2：去噪自编码器的条件期望

取二值向量 $(x_1,x_2)$ 的分布：

| $x_1$ | $x_2$ | 概率 |
| ---: | ---: | ---: |
| 0 | 0 | 0.4 |
| 0 | 1 | 0.1 |
| 1 | 0 | 0.1 |
| 1 | 1 | 0.4 |

若损坏过程遮掉 $x_2$（用占位符代替），只保留 $x_1$，则最优去噪器的输出为条件概率：

$$
p(x_2=1\mid x_1=0)=\frac{0.1}{0.4+0.1}=0.2,\qquad
p(x_2=1\mid x_1=1)=\frac{0.4}{0.1+0.4}=0.8.
$$

平方损失下的最优重构 MSE 是条件方差期望：

$$
\mathbb{E}\left[\operatorname{Var}(x_2\mid x_1)\right]
=\tfrac12\cdot(0.2\cdot0.8)+\tfrac12\cdot(0.8\cdot0.2)=0.16.
$$

若忽略 $x_1$ 只预测边缘均值 $p(x_2=1)=0.5$，MSE 为 $\operatorname{Var}(x_2)=0.25$。去噪目标把误差从 $0.25$ 降到 $0.16$（降低 $36\%$），说明模型必须利用 $x_1$ 与 $x_2$ 的相关性；如果两变量独立，条件均值恒为 $0.5$，去噪器学不到额外结构，重构误差仍为 $0.25$。这解释了“噪声强度”的作用：若遮掉太多导致 $x_1,x_2$ 几乎独立，去噪目标退化为边缘预测；若噪声太弱，模型可能只需复制输入。

### 示例 3：BERT 的 15% 掩码与 80/10/10 替换

BERT 先随机选择 15% 的 token 作为候选，再对被选 token 按 80%/10%/10% 替换。以 $T=512$ 为例，期望候选数为 $0.15\times512=76.8$，其中：

$$
80\%:\ 61.44\ \text{个 [MASK]},\qquad
10\%:\ 7.68\ \text{个随机 token},\qquad
10\%:\ 7.68\ \text{个保持不变}.
$$

若 $T=100$，期望候选数为 15，其中 12 个 [MASK]、1.5 个随机 token、1.5 个保持不变。注意这些是期望值，实际每条序列是随机采样。80/10/10 的设计动机是：若 100% 都用 [MASK]，下游微调时输入没有 [MASK]，造成分布差异，且模型可能只在看到 [MASK] 时依赖上下文；保留 10% 随机 token 与 10% 原 token 迫使模型不能仅凭“是否被遮”判断，而要对每个被选位置利用上下文。掩码比例本身是超参数：比例过低导致每个 batch 的有效监督少、训练慢；过高则上下文被破坏，模型可能退化为语言模型式的局部填补或无法获得足够信息。

### 示例 4：MLM 独立因子近似与联合相关性

设上下文为 $a$，两个被遮 token 为 $B,C$。取真实条件分布 $p(B=C\mid a)=1$、边缘各为 $1/2$，即 $(0,0)$ 与 $(1,1)$ 各占 $1/2$。真实的 $B$ 与 $C$ 完全相关，联合熵 $H(B,C\mid a)=\log2\approx0.6931$；而 MLM 的独立分解最优时只需分别预测 $p(B=1\mid a)=0.5$、$p(C=1\mid a)=0.5$，交叉熵为 $2\log2\approx1.3863$，比真实条件熵多出 $\log2\approx0.6931$，正好等于互信息 $I(B;C\mid a)$。如果模型独立采样 $B,C$，会有一半概率生成 $(0,1)$ 或 $(1,0)$，而在真实分布中这些组合概率为零。这说明 MLM 的目标不能表示被遮 token 间的强相关性；span corruption 在解码器中对整段做序列生成可以在段内恢复相关性，但对不同损坏位置/片段之间仍非完整联合建模。

## 对比、变体与权衡

| 维度 | MLM（BERT） | Span corruption（T5） | RTD（ELECTRA） | 因果自回归（GPT） |
| --- | --- | --- | --- | --- |
| 信息访问 | 双向 | 编码器双向 + 解码器因果 | 判别器双向 | 仅左侧 |
| 预测粒度 | 单 token 独立预测 | 连续 span 联合生成 | 每位置二分类 | 下一 token |
| 监督密度 | 约 15% token | 约 15% 被破坏 token | 100% token | 100% token |
| 概率解释 | 伪似然/条件独立近似 | 片段条件似然 | 判别式目标 | 精确序列似然 |
| 直接生成 | 否（可迭代近似） | 是（编码器-解码器） | 否 | 是 |
| 典型优势 | 理解表示、微调强、双向上下文 | 文本到文本统一、生成迁移 | 训练效率高、判别表示 | 生成、上下文学习、规模扩展 |
| 典型局限 | 无联合归一化、[MASK] 分布差异 | 目标非原始序列似然、结构更复杂 | 需生成器、无生成能力 | 曝光偏差、推理串行、单侧上下文 |

| 下游适配方式 | 做法 | 优点 | 局限/与表示的关系 |
| --- | --- | --- | --- |
| 特征提取/线性探测 | 冻结编码器，取各层表示训练线性头 | 便宜、隔离表示与优化 | 只测线性可解码性；层选择敏感 |
| 微调 | 端到端更新预训练参数 | 可适配任务、修复表示缺陷 | 受学习率/轮数影响；可能遗忘预训练知识；高成本 |
| 提示/零样本 | 将任务写成自然语言提示或用原型分类 | 无梯度、通用性 | 对提示、模板、解码策略敏感；依赖模型规模与训练数据 |
| 上下文学习 | 在 prompt 中给示例，不更新参数 | 适应多样任务、少样本 | 长上下文成本、示例顺序/格式敏感；知识可能来自预训练记忆 |

这些适配方式与预训练目标的匹配程度不同：MLM 的 [MASK] 在下游消失，线性探测/微调通常需要额外的池化或任务头；T5 的 sentinel/文本到文本格式可以直接复用；AR 的生成格式适合提示与上下文学习；RTD 需要分类/判别头。**没有一种适配方式能“公平地”单独证明表示质量**，因此比较模型时应同时报告多种协议、相同调参预算、多个种子与明确的数据划分。

## 成立条件、反例、误区与局限

1. **“MLM 学到的是完整序列概率。”** 反例见示例 4：两个被遮 token 完全相关时，独立分解的交叉熵比真实条件熵多出 $\log2$；MLM 只定义随机掩码条件上的伪似然，无法直接给出 $p(x)$、不能归一化采样，也不能与 AR 困惑度直接比较。把 MLM 损失低解释为“语言建模更好”是概念混淆。
2. **“15% 掩码比例是普适最优。”** 15% 是 BERT 在特定数据/模型/预算下的工程选择；掩码比例影响监督密度、上下文保留与计算效率。图像/视频等模态冗余度高时常用更高掩码率，文本任务也因目标（token-level vs span-level）不同而变化；比例过低训练信号少，过高上下文不足或退化为局部填补。没有跨模态、跨规模的普适常数。
3. **“自编码器总能学到有意义表示。”** 无瓶颈/弱正则时最优解是恒等映射，损失为零但表示无压缩；去噪噪声太弱仍接近恒等，太强则后验接近边缘、模型只学均值。重构目标可能偏向高频细节、局部纹理或表面形式，而不是下游语义；“重构 MSE 下降”不保证线性探测上升（见误区 7、8）。
4. **“重构越准确表示越好。”** 反例：一个容量足够的 AE 可以重构原始输入但只保留低层像素/词形信息；一个瓶颈 AE 可能重构误差较大却保留类别结构。重构误差衡量输入重建，不衡量任务充分性、不变性或可迁移性；必须用线性探测、kNN、微调、下游生成等协议评估。对文本，重建 token 可能需要记忆长尾词形，反而浪费容量。
5. **“教师强制只是实现细节，训练和推理一样。”** 训练条件于真实前缀，推理条件于模型前缀，存在曝光偏差；误差可能沿序列传播。反例：在长序列、低资源或需要严格复现事实的任务中，teacher-forced likelihood 很高的模型仍可能在自由生成中漂移或重复。计划采样、RL/偏好后训练、迭代解码可以缓解，但分别引入偏差、奖励错配与计算成本；这不是说 AR 目标有缺陷，而是说“训练目标（似然）与推理目标（序列效用）”不同。
6. **“MLM 不能生成，所以不如自回归。”** MLM 可以做迭代掩码解码、填充中间（FIM）或作为扩散/能量模型的初始化；T5/prefix LM 直接支持条件生成；BERT 式模型加生成头也能做条件文本生成。自回归在开放式生成与规模化上下文学习上成为主流，是数据、目标、推理接口与计算效率共同作用的结果，不是“MLM 在所有生成任务上必然差”的定理。反过来，AR 也不是理解任务的万能解：单侧上下文可能限制某些需要全局双向信息的表示， encoder-decoder/prefix/双向编码器仍有价值。
7. **“预训练损失下降 = 下游性能提升。”** 目标错配、领域错配、[MASK]/sentinel 格式差异、提示与解码策略、评估泄漏与污染都会让二者脱节。反例：一个模型在预训练语料上 NLL 更低，可能只是更好记忆高频模式或训练域特例，在跨域分类/检索上不如另一个模型；一个线性探测分数更高的表示，在微调或生成上可能更低。需要下游任务、多协议与统计不确定性评估。
8. **“ELECTRA 只是更小的 BERT。”** RTD 的监督密度（每位置二分类）、生成器-判别器结构与训练目标都不同；它不是简单缩小 MLM，也不是生成模型。其优势在特定预算下是经验结果，需要与 MLM/AR 在相同规模、数据和评测协议下比较。
9. **“span corruption 解决了联合建模问题。”** T5 在片段内联合生成提高了一致性，但损坏片段的选择随机、不同片段/位置之间仍条件独立于同一编码器表示，整体也不是对原始序列的精确联合似然；生成质量与似然并非同一件事。
10. **“因果掩码只影响结构，不影响表示。”** 因果掩码直接限制了位置 $t$ 能看到的信息：需要右侧上下文的任务（如完形填空、全局分类）在纯预训练表示上可能需要额外双向化或任务头；但大规模 AR 模型通过多层堆叠、上下文学习与微调仍能获得强性能，架构/目标/规模需一起看。

## 前沿与开放问题

- **统一离散 token 的下一 token 预测**：Emu3 用统一离散 token 表示文本、图像与视频，并以“下一 token 预测”统一多模态训练，主张 next-token prediction 足够覆盖多种模态（[Wang et al., 2024](source:emu3-2024)，arXiv 预印本）。这挑战了“生成目标只适用于文本”的边界，但也引出视觉 tokenizer 的表示损失、图像生成保真度、跨模态 token 分布差异与计算成本等开放问题；预印本结果尚需独立复现与长期验证。
- **无固定分词器的字节级/动态分块建模**：Byte Latent Transformer 用动态字节分块替代固定 tokenizer，探索“表示单元由模型动态决定”的路线（[Pagnoni et al., 2024](source:blt-2024)，arXiv 预印本）。它提示分词本身是表示学习的一部分：固定词表会限制跨语言、代码与形态丰富语言，而动态分块又增加架构与训练难度。与 [分词算法](branch:core.token) 和 [子词表示](unit:fnd.nlp.words.subword) 的边界在于：本单元关注目标与表示，分词器设计属于 token 主题。
- **混合模态早期融合与统一词表**：Chameleon 采用混合模态早期融合与统一离散 token 词表（[Chameleon Team, 2024](source:chameleon-2024)，arXiv 预印本），把文本与图像放进同一自回归目标；其代价是训练需处理不同模态的熵/难度差异与词表规模扩展。如何选择统一 token 表、掩码目标与生成目标，仍是开放设计问题。
- **开放问题**：掩码/自回归/span/RTD 目标在相同规模与数据下的公平比较仍未收敛；下一 token 预测是否足以学习世界模型与多模态推理仍有争议；序列似然与事实性、推理能力、长上下文一致性之间的鸿沟；曝光偏差与并行解码（扩散语言模型、非自回归生成）的理论与工程边界；分词/动态分块对表示质量与跨语言公平性的因果影响；以及如何定义可跨目标、跨模态比较的“表示质量”指标。当前证据表明 decoder-only 自回归在大规模上占主导，但这受数据、算力、推理接口与工程生态共同塑造，不能上升为“所有自监督表示都应收敛到 AR”的定理。

## 自测与面试追问

1. **推导/计算题**：给定 $p(x_1)=0.25$、$p(x_2\mid x_1)=0.8$、$p(x_3\mid x_{1:2})=0.5$，求序列概率、总 NLL、平均 NLL、困惑度与每 token bits。  
   *要点*：联合概率 $=0.25\times0.8\times0.5=0.1$；总 NLL $=-\ln0.1\approx2.3026$；平均 $0.7675$ nats；PP $=e^{0.7675}\approx2.155$；bits $=0.7675/\ln2\approx1.107$。说明 AR 精确分解与困惑度定义。
2. **推导题**：写出去噪自编码器在平方损失下的最优重构，并说明噪声强度的两个极端会怎样。  
   *要点*：固定 $\tilde x$，对 $r(\tilde x)$ 求导得 $r^*(\tilde x)=\mathbb E[x\mid\tilde x]$；噪声太弱则 $\tilde x\approx x$，最优解接近恒等，学不到结构；噪声太强则后验接近边缘，模型退化为常数/边缘预测，丢失语义。
3. **概念/计算题**：为什么 MLM 不是归一化的序列概率模型？用两个被遮 token 完全相关的例子说明独立分解的损失差距。  
   *要点*：MLM 对随机掩码条件上的每个被遮位置独立 softmax，不定义 $p(x_{1:T})$、未对 $x_M$ 联合归一化。取 $B=C$ 且边缘 0.5，真实联合熵 $\ln2$，独立分解交叉熵 $2\ln2$，差距 $\ln2$；独立采样会产生真实分布中零概率的组合。
4. **设计题**：分类任务、开放域对话生成、检索嵌入、长文档抽取四类任务，你会分别优先选择哪种目标/适配方式？说明理由与风险。  
   *要点*：分类/抽取可用双向 MLM/encoder 表示加线性探测或微调，注意 [MASK] 差异与领域偏移；开放对话可用自回归预训练 + 指令/偏好后训练，注意曝光偏差与奖励错配；检索可用对比目标（见单元 2）或弱监督 encoder，注意假负样本、分块上下文与 MTEB 类多任务评测；长文档需要长上下文/分块策略与双向或 prefix 结构，注意位置外推与信息丢失。没有唯一答案，需说明数据、算力与生成需求。
5. **概念题**：解释 teacher forcing、并行训练与曝光偏差之间的关系；为什么 AR 模型训练可以并行但推理仍需串行？  
   *要点*：teacher forcing 用真实前缀作为条件，因果掩码让每个位置 $t$ 的预测只依赖 $x_{<t}$，所以一次前向能计算所有位置的 logits；推理时 $x_{<t}$ 是模型自己生成的，必须逐步采样，且早期错误改变后续条件分布导致曝光偏差；KV cache 降低重复计算但不改变串行性。
6. **比较题**：BERT MLM、T5 span corruption、ELECTRA RTD、GPT 自回归分别在监督密度、上下文方向、概率解释与生成能力上有什么不同？为什么不能简单说“哪个更好”？  
   *要点*：见对比表。MLM 双向、约 15% 位置词表分类、伪似然、无直接生成；T5 编码器双向+解码器因果、片段联合、适合 text-to-text；RTD 判别器双向、100% 二分类、效率高但不生成；AR 因果、100% 位置、精确链式似然、可直接采样但串行/曝光偏差。优劣依赖任务、数据、规模、算力与评估协议。

## 参考资料与覆盖检查

- Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova, *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*（NAACL 2019）：MLM、15% 掩码与 80/10/10 替换（[bert-2018](source:bert-2018)）。
- Tom Brown et al., *Language Models are Few-Shot Learners*（NeurIPS 2020）：175B 自回归预训练、上下文学习与少样本能力（[gpt3-2020](source:gpt3-2020)）。
- Colin Raffel et al., *Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer*（JMLR 2020）：T5、span corruption 与 text-to-text 框架（[t5-2019](source:t5-2019)）。
- Kevin Clark, Minh-Thang Luong, Quoc V. Le, Christopher D. Manning, *ELECTRA: Pre-training Text Encoders as Discriminators Rather Than Generators*（ICLR 2020）：替换 token 检测与生成器-判别器（[electra-2020](source:electra-2020)）。
- Ian Goodfellow, Yoshua Bengio, Aaron Courville, *Deep Learning*（MIT Press, 2016）：自编码器、去噪自编码器与生成模型背景（[goodfellow-dl](source:goodfellow-dl)）。
- Wang et al., *Emu3: Next-Token Prediction is All You Need*（arXiv 预印本, 2024）：统一离散 token 的下一 token 预测（[emu3-2024](source:emu3-2024)）。
- Pagnoni et al., *Byte Latent Transformer: Patches Scale Better Than Tokens*（arXiv 预印本, 2024）：字节动态分块与无固定分词器建模（[blt-2024](source:blt-2024)）。
- Chameleon Team, *Chameleon: Mixed-Modal Early-Fusion Foundation Models*（arXiv 预印本, 2024）：统一离散词表的混合模态早期融合（[chameleon-2024](source:chameleon-2024)）。

**覆盖检查。** 本单元覆盖知识要点：① 自编码、去噪自编码与重建目标——见“定义”“推导 1–2”和示例 2；② 掩码语言模型的掩码比例与双向性——见“定义”“推导 3”、示例 3–4 与误区 1–2；③ 自回归下一 token 预测与教师强制——见“定义”“推导 4”、示例 1 与误区 5；④ 生成式预训练目标与判别式微调之间的差距——见“推导 6”、对比表与误区 7。同时补充了 T5 span corruption、ELECTRA RTD 与 prefix LM 的机制对比，回应调研笔记中“以 MLM 为中心、缺现代主线”的问题。与相邻单元的边界：word2vec、负采样、PMI 与词表示归 [词表示与分布语义](topic:fnd.nlp.words)；对比学习与 InfoNCE 归 [对比学习、InfoNCE 与负样本](unit:fnd.ml.representation.contrastive-infonce)；坍塌、对齐-均匀性与评估协议归 [对齐-均匀性、坍塌与无负样本方法](unit:fnd.ml.representation.alignment-collapse)；分布假设与流形动机归 [分布式假设、流形假设与表示动机](unit:fnd.ml.representation.distributed-manifold)；预训练目标工程与语言模型架构细节见 [预训练理论基础与目标](topic:core.pretrain.objective) 与 [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive)。
