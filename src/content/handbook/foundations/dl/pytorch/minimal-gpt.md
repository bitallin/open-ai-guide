---
uid: fnd.dl.pytorch.minimal-gpt
kind: unit
title: 从最小实现理解训练到生成
description: 把张量、自动微分、优化器和采样串成一个最小 GPT：从 token 嵌入、因果掩码注意力、交叉熵与梯度累积，到手写温度/top-k 采样与 KV 缓存的内存和计算分析。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

前四个单元分别讨论了张量布局、动态计算图、模块与优化器状态、混合精度与执行性能。真实系统的难点常常不在单个组件，而在它们如何在一个完整模型里咬合：训练时为什么能并行处理整段序列却不会看到未来词？`logits[:, :-1]` 与 `targets[:, 1:]` 的错位一格如果不注意会带来什么？梯度累积为什么能模拟大 batch，所谓“等价”在哪些情况下不成立？为什么推理时不能每一步都把整段上下文重算一遍，KV 缓存到底缓存了什么、形状是什么、显存怎么算？温度、top-k 与 top-p 如何改变同一个 logits 分布，它们与“模型概率”是什么关系？

最小 GPT 实现（如 nanoGPT 与 CS336 的从零实现路线）的价值正是**去掉了大量封装，把这些机制与形状暴露出来**：一个 `Embedding` 加位置编码把整数 token 变成向量；一个带因果掩码的缩放点积注意力让每个位置只读取自身与过去；残差与归一化让深层堆叠可训练；线性输出头与交叉熵把隐藏状态变成下一 token 的分布；反向传播、梯度累积与 AdamW 完成参数更新；自回归采样用温度/top-k 调整分布，用 KV 缓存避免重复计算。本单元不重新推导注意力机制的一般原理（见 [注意力机制](topic:core.arch.attention) 与 [Transformer 块](topic:core.arch.block)），而是从“可运行的张量与状态”角度把这些部件连起来。学完本单元，你应能

- 写出从 token 索引到嵌入、位置编码、注意力块与输出 logits 的完整形状流，说明权重绑定与参数量；
- 推导因果掩码如何实现自回归分解的并行训练，以及 softmax、交叉熵对 logits 的梯度；
- 证明微批等长划分时梯度累积与全批平均损失的等价性，指出不等长、BatchNorm、Dropout 与 AMP 下的差异；
- 准确推导温度、top-k 与 top-p 采样的公式、极限行为与数值实现细节；
- 设计 KV 缓存的形状与更新流程，计算其显存占用与计算复杂度，并解释其与训练期掩码注意力的区别。

本单元是主题的综合实践，先修包括 [张量、广播与设备管理](unit:fnd.dl.pytorch.tensors)、[计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)、[nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim) 与 [混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile)。模型结构的数学推导见 [注意力机制](topic:core.arch.attention)、[Transformer 块与归一化](topic:core.arch.block) 与 [位置编码与外推](topic:core.arch.position)；自回归建模的一般理论见 [自回归模型](unit:fnd.dl.generative.autoregressive) 与 [预训练目标](topic:core.pretrain.objective)。KV 缓存的系统优化见 [KV 缓存](unit:core.arch.efficient.kv) 与 [FlashAttention](unit:core.arch.efficient.flash)；本单元只负责最小实现中的语义与形状。

## 先修与直觉

先修直觉：自回归语言模型把序列概率分解为

$$
p(x_{1:T})=\prod_{t=1}^{T}p(x_t\mid x_{<t}),
$$

训练时用真实前缀预测下一个 token（教师强制），因此所有位置的目标可以并行计算；但为了不泄露未来，位置 $t$ 的注意力只能看到 $j\le t$。推理时从提示开始逐个采样新 token，每步只新增一个位置；若把过去所有位置的 Key/Value 缓存下来，新 token 只需计算自己的 Query 并与缓存的 Key 做点积，从而避免重复计算整段前缀。这个直觉的边界是：缓存的是每一层的 K/V 投影结果，不是 token 文本或隐藏状态；缓存使推理从“每步重算整段”变成“每步增量计算”，但显存随层数、头数、头维、序列长度与批大小线性增长；缓存与训练期并行前缀计算是两种不同的执行模式，掩码、位置编号与数值语义必须分别处理。

<figure class="theory-figure">
<svg viewBox="0 0 780 330" role="img" aria-labelledby="gpt-flow-title gpt-flow-desc" xmlns="http://www.w3.org/2000/svg">
<title id="gpt-flow-title">最小 GPT 的数据流与因果注意力形状</title>
<desc id="gpt-flow-desc">输入 token 索引 (B,T) 经过嵌入与位置编码得到 (B,T,d)，进入若干 Pre-LN Transformer 块：LayerNorm、Q/K/V 投影与分头、缩放点积、因果掩码、softmax、合并与输出投影、残差；再经 MLP、残差与最终 LayerNorm，输出 logits (B,T,V) 计算下一 token 交叉熵。右下角示意 T×T 因果矩阵，只保留下三角与对角线。</desc>
<defs><marker id="gpt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="16" y="30" width="120" height="40" rx="6" fill="#eef4f2" stroke="#057465"/>
<text x="76" y="47" text-anchor="middle">token ids (B,T)</text><text x="76" y="62" text-anchor="middle">int64</text>
<rect x="168" y="30" width="150" height="40" rx="6" fill="#eef4f2" stroke="#057465"/>
<text x="243" y="47" text-anchor="middle">Embedding + Pos</text><text x="243" y="62" text-anchor="middle">(B,T,d)</text>
<rect x="350" y="16" width="250" height="150" rx="8" fill="#f6f1e7" stroke="#8a6a2f"/>
<text x="475" y="34" text-anchor="middle">Transformer Block（Pre-LN）</text>
<text x="475" y="54" text-anchor="middle">LN → Q,K,V → 分头 (B,H,T,dh)</text>
<text x="475" y="72" text-anchor="middle">S = QKᵀ/√dh → 因果掩码 → softmax</text>
<text x="475" y="90" text-anchor="middle">O = P V → 合并 → W_O</text>
<text x="475" y="108" text-anchor="middle">x ← x + Attn(LN(x))</text>
<text x="475" y="126" text-anchor="middle">x ← x + MLP(LN(x))</text>
<text x="475" y="146" text-anchor="middle">（堆叠 L 层）</text>
<rect x="628" y="30" width="136" height="40" rx="6" fill="#fbebe7" stroke="#b04a3b"/>
<text x="696" y="47" text-anchor="middle">LN_f → 线性头</text><text x="696" y="62" text-anchor="middle">logits (B,T,V)</text>
<text x="696" y="98" text-anchor="middle" fill="#b04a3b">训练：对齐错位一格</text>
<text x="696" y="114" text-anchor="middle" fill="#b04a3b">交叉熵（logits，非概率）</text>
<text x="696" y="136" text-anchor="middle" fill="#b04a3b">推理：取最后位置</text>
<text x="696" y="152" text-anchor="middle" fill="#b04a3b">温度/top-k → 采样</text>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#gpt-arrow)">
<path d="M136 50 H164"/><path d="M318 50 H346"/><path d="M600 50 H624"/>
</g>
<text x="26" y="210" font-size="12">因果掩码矩阵 M（行 = query 位置 i，列 = key 位置 j）</text>
<g stroke="#8aa0b3">
<rect x="26" y="222" width="34" height="28" fill="#cfeadf"/><rect x="60" y="222" width="34" height="28" fill="#f3f4f5"/>
<rect x="94" y="222" width="34" height="28" fill="#f3f4f5"/><rect x="128" y="222" width="34" height="28" fill="#f3f4f5"/>
<rect x="26" y="250" width="34" height="28" fill="#cfeadf"/><rect x="60" y="250" width="34" height="28" fill="#cfeadf"/>
<rect x="94" y="250" width="34" height="28" fill="#f3f4f5"/><rect x="128" y="250" width="34" height="28" fill="#f3f4f5"/>
<rect x="26" y="278" width="34" height="28" fill="#cfeadf"/><rect x="60" y="278" width="34" height="28" fill="#cfeadf"/>
<rect x="94" y="278" width="34" height="28" fill="#cfeadf"/><rect x="128" y="278" width="34" height="28" fill="#f3f4f5"/>
</g>
<text x="47" y="264" text-anchor="middle" font-size="10">0</text><text x="81" y="264" text-anchor="middle" font-size="10">1</text><text x="115" y="264" text-anchor="middle" font-size="10">2</text>
<text x="184" y="244" font-size="12">绿色：可见 j ≤ i；灰色：置为 −∞ 后不可见</text>
<text x="184" y="270" font-size="12">推理缓存：K,V 形状 (B,H,T_past,dh)</text>
<text x="184" y="292" font-size="12">每步只算 q_t，对缓存 K 做点积，再追加 k_t, v_t</text>
</g>
</svg>
<figcaption>

图 1：最小 GPT 的形状流。训练时整段序列并行通过因果注意力；生成时每步只取最后位置的 logits，并把每层新算出的 K/V 追加到缓存中。

</figcaption>
</figure>

## 严格定义、符号与假设

**符号表。** $V$ 为词表大小，$T$ 为上下文长度，$B$ 为批大小，$d$ 为模型宽度，$L$ 为层数，$H$ 为头数，$d_h=d/H$ 为每头维度，$4d$ 为常见 MLP 中间维度。输入 token 索引矩阵 $X\in\{0,\dots,V-1\}^{B\times T}$；嵌入矩阵 $E\in\mathbb{R}^{V\times d}$；位置嵌入 $P\in\mathbb{R}^{T_{\max}\times d}$；第 $\ell$ 层隐藏状态 $H^{(\ell)}\in\mathbb{R}^{B\times T\times d}$；查询/键/值投影矩阵 $W_Q,W_K,W_V,W_O\in\mathbb{R}^{d\times d}$。

**定义（输入表示）。** 对每个位置 $t=1,\dots,T$，词嵌入取 $E$ 的第 $x_t$ 行，加上位置嵌入（或旋转位置编码、正弦编码），得到

$$
H^{(0)}_{b,t,:}=E[X_{b,t}]+P[t,:].
$$

可学习绝对位置编码只定义到 $T_{\max}$；超过该长度需截断、外推或换用相对/旋转编码。若做权重绑定，输出头不另设矩阵 $W_{\text{out}}$，而令 logits 为

$$
Z_{b,t}=H^{(L)}_{b,t}E^\top\in\mathbb{R}^{V},
\qquad
p(x_{t+1}=v\mid x_{\le t})=\frac{\exp(Z_{b,t,v})}{\sum_{u=1}^{V}\exp(Z_{b,t,u})},
$$

即用嵌入矩阵转置作输出层，参数量比独立输出头少 $Vd$ 个（但梯度同时从嵌入查表与输出投影两条路径汇入 $E$）。

**定义（缩放点积注意力与因果掩码）。** 对单头（多头按头并行并拼接），把输入投影并重塑：

$$
Q=H W_Q,\ K=H W_K,\ V_{\text{val}}=H W_V\in\mathbb{R}^{B\times T\times d},
$$

按头切成 $H$ 组后形状为 $(B,H,T,d_h)$。未经掩码的注意力分数与权重为

$$
S=\frac{QK^\top}{\sqrt{d_h}}\in\mathbb{R}^{B\times H\times T\times T},\qquad
P_{\text{attn}}=\operatorname{softmax}_{\text{last}}(S+M).
$$

因果掩码 $M\in\mathbb{R}^{T\times T}$ 定义为

$$
M_{ij}=\begin{cases}0,& j\le i,\\ -\infty,& j>i,\end{cases}
$$

实际实现使用足够大的负值或 `masked_fill` 置为 $-\infty$；softmax 对每行独立，被掩码位置概率为 0。注意力输出为 $(P_{\text{attn}}V_{\text{val}})$ 合并头并乘 $W_O$。PyTorch 中 `torch.softmax`/`scaled_dot_product_attention` 的数学语义一致；后者可能选择融合内核，形状约定需按文档核对。

**定义（下一 token 交叉熵损失）。** 给定 logits $Z\in\mathbb{R}^{B\times T\times V}$ 与目标序列 $Y\in\{0,\dots,V-1\}^{B\times T}$，预测位置 $t$ 的目标是下一 token：通常取 $Z_{b,t}$ 去预测 $Y_{b,t}=X_{b,t+1}$，等价于用 `Z[:, :-1, :]` 与 `X[:, 1:]` 对齐。设有效位置集合为 $\mathcal M$（忽略填充标记，如 `ignore_index=-100`），损失为

$$
\mathcal L=-\frac{1}{|\mathcal M|}\sum_{(b,t)\in\mathcal M}\log
\frac{\exp(Z_{b,t,Y_{b,t}})}{\sum_{v=1}^{V}\exp(Z_{b,t,v})}
=\frac{1}{|\mathcal M|}\sum_{(b,t)\in\mathcal M}
\left(-Z_{b,t,Y_{b,t}}+\log\sum_{v=1}^{V}e^{Z_{b,t,v}}\right).
$$

**定义（自回归采样与温度、top-k、top-p）。** 给定当前前缀，模型输出最后一个位置上的 logits $z\in\mathbb{R}^V$。温度 $\tau>0$ 下分布为

$$
p_v(\tau)=\frac{e^{z_v/\tau}}{\sum_{u=1}^V e^{z_u/\tau}}.
$$

Top-$k$ 采样保留 $z$ 中最大的 $k$ 个分量集合 $\mathcal K_k$，令其余概率为 0 并重新归一化 $q_v=p_v/\sum_{u\in\mathcal K_k}p_u$（$v\in\mathcal K_k$）；top-$p$（nucleus）选择最小的使累计概率 $\ge p$ 的集合 $\mathcal S$ 后重归一化。随后从（或 $\tau$ 变换后的）分布中抽取一个 token 作为下一步输入；重复直到达到长度上限或采样到结束符。

**定义（KV 缓存）。** 在自回归解码的第 $t$ 步，对第 $\ell$ 层缓存截至上一步的键和值：

$$
K^{(\ell)}_{\le t}=[k^{(\ell)}_1,\dots,k^{(\ell)}_t]\in\mathbb{R}^{B\times H\times t\times d_h},\qquad
V^{(\ell)}_{\le t}=[v^{(\ell)}_1,\dots,v^{(\ell)}_t]\in\mathbb{R}^{B\times H\times t\times d_h}.
$$

当前 token 经嵌入、逐层计算得到 $q_t,k_t,v_t$；把 $k_t,v_t$ 追加到缓存（或不存当前再拼），当前注意力只对 $K_{\le t}$ 做点积：$s_t=q_t K_{\le t}^\top/\sqrt{d_h}\in\mathbb{R}^{B\times H\times 1\times t}$，$P_t=\operatorname{softmax}(s_t)$，$o_t=P_tV_{\le t}$。缓存发生在每一层，层间不共享。

**假设与约定。** ① 忽略 Dropout、偏置项、GELU 的精确形式与层归一化细节（分别见 [Transformer 块](topic:core.arch.block)、[归一化](unit:fnd.dl.architecture.normalization)）；② 默认位置编码为可学习绝对编码用于形状演示，RoPE 等变体只改变位置作用方式，不改变因果性与缓存的基本结构；③ 默认使用多头注意力且各头维度相同；④ 默认损失对有效 token 取平均，`ignore_index` 不参与梯度与分母；⑤ 默认硬件与数值设置固定，采样随机性由显式随机源控制。

## 推导与机制

### 1. 因果掩码如何把自回归分解变成并行训练

自回归分解 $p(x_{1:T})=\prod_{t=1}^T p(x_t\mid x_{<t})$ 要求每个位置的预测只依赖前缀。若直接把整段 $H$ 一次性送入无掩码注意力，位置 $t$ 的输出会混入 $j>t$ 的 Key/Value，相当于训练时“偷看答案”，训练 loss 可降到很低但生成时前缀中不存在未来 token，性能崩塌。因果掩码把 $S_{ij}$ 在 $j>i$ 处置为 $-\infty$，softmax 每行归一化后 $P_{ij}=0$（$j>i$），于是第 $i$ 个位置的输出只加权 $j\le i$ 的值。由于每行独立归一化，一行中所有合法位置至少包含对角线 $j=i$，不会出现整行 $-\infty$ 导致 `NaN`。

于是整段序列可以一次矩阵乘并行计算所有位置的注意力与损失，互不泄露：对位置 $i$ 的预测分布只依赖 $x_{\le i}$，损失按位置求和即训练目标。这与因果卷积/RWKV 等结构在并行训练上的动机一致，但注意力的实现是“全局分数矩阵 + 三角掩码”，计算与中间存储为 $O(T^2)$（每头），长序列下会成为显存与带宽瓶颈（IO 优化见前沿与 [FlashAttention](unit:core.arch.efficient.flash)）。

### 2. 交叉熵对 logits 的梯度与 softmax 的数值稳定

对单个位置，记 $p_v=e^{z_v}/Z$，$Z=\sum_u e^{z_u}$，目标为 $y$。损失 $\ell=-z_y+\log Z$。对任意分量 $v$：

$$
\frac{\partial \ell}{\partial z_v}
=-\mathbf 1[v=y]+\frac{1}{Z}\frac{\partial Z}{\partial z_v}
=-\mathbf 1[v=y]+\frac{e^{z_v}}{Z}
=p_v-\mathbf 1[v=y].
$$

这给出简洁的“预测概率减 one-hot”梯度，对批量取平均时再乘 $1/|\mathcal M|$。实现上，`torch.nn.functional.cross_entropy` 直接接受 logits（内部做 `log_softmax` 与 NLL），**不要先手动 softmax 再传入**：否则相当于对概率取对数做双重归一化，梯度与损失都不再是交叉熵。数值稳定来自

$$
\log\sum_v e^{z_v}=\max_v z_v+\log\sum_v e^{z_v-\max_v z_v},
$$

先减去最大值避免上溢；该项在 softmax 与 log-softmax 中都会使用。由于 softmax 对整体平移不变（$p(z+c\mathbf 1)=p(z)$），训练时 logits 的绝对偏置不影响分布，但权重衰减与数值范围仍会受影响。

### 3. 梯度累积：等价条件与偏差来源

把全局批（由 $K$ 个微批组成，每个微批 $b$ 个样本）的逐 token 损失记为 $\ell_i$。设第 $k$ 个微批有 $m_k$ 个有效位置（等长时 $m_k=b$），完整有效位置数为 $M=\sum_{k=1}^{K}m_k$。全批平均损失与微批平均损失满足

$$
\mathcal L_{\text{full}}
=\frac{1}{M}\sum_{k=1}^{K}\sum_{i\in \mathcal M_k}\ell_i
=\sum_{k=1}^{K}\frac{m_k}{M}\,\mathcal L_k,
\qquad
\mathcal L_k=\frac{1}{m_k}\sum_{i\in \mathcal M_k}\ell_i.
$$

若每个微批 $m_k=b$ 相等，则 $m_k/M=1/K$，于是 $\mathcal L_{\text{full}}=\frac1K\sum_k\mathcal L_k$；对两边求梯度并在同一组参数上累加，得到

$$
\nabla_\theta\mathcal L_{\text{full}}
=\frac1K\sum_{k=1}^{K}\nabla_\theta\mathcal L_k.
$$

这与“对每个微批先算损失、除以 $K$ 再 `backward()`，反传 $K$ 次后只 `optimizer.step()` 一次且中间不 `zero_grad()`”完全一致（线性性）。若**不**除以 $K$，有效梯度放大 $K$ 倍，等效学习率变大；若微批有效 token 数不等，直接平均各微批均值会给出错误权重。例如四个 token 位置的损失为 $[0.5,1.0,1.5,2.0]$，全批均值为 $1.25$。若分成前 3 个与最后 1 个两个微批，微批均值分别为 $(0.5+1.0+1.5)/3=1.0$ 与 $2.0$：简单等权平均得到 $1.5$，偏离正确值 $0.25$；按有效 token 数加权得到 $\frac34\cdot1.0+\frac14\cdot2.0=1.25$，才与全批一致。采用 `drop_last` 丢弃不完整批，或按有效 token 数加权，可以消除偏差；但也改变了实际使用的样本集合，应在日志中明确。

此外，“等价”只对**梯度**成立：BatchNorm 在微批上统计与全批不同（GPT 用 LayerNorm 则无此问题）；Dropout 的随机掩码按调用采样，微批与全批的随机序列不同；优化器内部的 `step` 次数、偏差修正、学习率调度按优化器步计，而梯度累积减少优化器步数（若要保持与原大 batch 相同的步数，需按比例调整调度）；混合精度 scaler 的溢出检查按优化器步发生。工程上调用 `loss = loss / K` 时还要考虑最后一个不完整批：可 `drop_last=True`、按有效 token 加权重，或接受轻微偏差并在日志中记录。

### 4. 权重绑定的参数与梯度

不绑定输出头时，模型有嵌入 $E\in\mathbb{R}^{V\times d}$ 与输出头 $W_{\text{out}}\in\mathbb{R}^{V\times d}$ 两份参数；绑定令 $W_{\text{out}}=E$（在 PyTorch 中共享同一个 `Parameter`，或 `nn.Linear(d,V,bias=False).weight = embedding.weight`）。参数量減少 $Vd$。对 $V=50257,d=768$，节省 $50257\times768=38{,}597{,}376$ 个参数，超过 GPT-2 small 总参数（约 124M）的 30%。梯度方面，嵌入路径的梯度为 $\partial\mathcal L/\partial E$（查表位置），输出路径为 $\partial\mathcal L/\partial Z \, H$，两条路径之和写入同一 `Parameter.grad`；优化器必须看到这一共享参数一次（`parameters()` 去重）。初始化时不能对两份独立初始化再“复制”，否则不是同一个参数对象；某些实现还会对嵌入/输出做缩放或不同初始化策略，这属于经验配方，不改变绑定语义。若使用张量并行/分片，输出头与嵌入的共享关系会增加通信与状态管理复杂度（见 `sys.train`）。

### 5. 温度、top-k 与 top-p 的分布性质

对正温度 $\tau>0$，$p_v(\tau)\propto e^{z_v/\tau}$：

- **$\tau=1$** 给出模型原始分布；**$\tau\to0^+$** 时，若有唯一最大 logit $z_{\max}$，则 $p_{v^*}(\tau)\to1$（贪心解码），其余趋于 0；若有并列最大，则概率在并列集合上均匀分配；**$\tau\to\infty$** 时所有 $p_v\to1/V$（均匀分布）。
- **排序不变性**：$\tau>0$ 时 $z_u>z_v\Rightarrow e^{z_u/\tau}>e^{z_v/\tau}$，所以温度的单调正变换不改变 token 排序与 argmax；它改变的是相对概率与熵。更低的 $\tau$ 更集中、更确定；更高的 $\tau$ 更平坦、更多样，但可能生成不连贯文本。
- **Top-k**：先按 logits 取前 $k$，只保留它们的（温度调整后的）概率并重归一化。因为正温度不改变排序，先 top-k 再调温度与先调温度再 top-k 保留的集合相同；但若 $k$ 固定，温度仍改变集合内各 token 的比例。$k=1$ 等价贪心。Top-k 的缺点是固定 $k$ 在不同上下文下可能保留过多“尾部”或砍掉合理候选。
- **Top-p（nucleus）**：按概率降序累加，取最小的集合 $\mathcal S$ 使 $\sum_{v\in\mathcal S}p_v\ge p$，再在 $\mathcal S$ 内重归一化。集合大小随分布尖锐程度自适应（尖锐时集合小，平坦时集合大），排序在 $\tau>0$ 下不变，但累计概率与阈值确定的集合边界依赖温度；通常先做温度缩放再 top-p。实现中需精确处理“最后一个 token 使累计超过阈值”的包含规则。
- **数值细节**：logits 很大或很小时直接 `exp` 可能上溢/下溢；先减最大 logit 再除温度，或直接对 `z / tau` 做 log-softmax。`tau` 必须大于 0；采样用显式 `Generator`/种子以便复现。采样是逐位置的随机选择，每一步重新应用温度/截断；它不是对整段序列重新排序，也不保证采到的 token 是全局最优。

### 6. KV 缓存的增量计算与复杂度

训练时可以一次并行处理整段 $(B,T)$；生成时第 $t$ 步只新增一个 token。**不用缓存**：每步把已有 $t$ 个 token 重新送入模型，计算所有层的 $QK^\top$（$t\times t$ 矩阵）、softmax 与 $PV$，注意力计算 $O(t^2 d)$ 且投影 $O(t d^2)$，生成 $T$ 步总成本 $O(T^3 d+T^2 d^2)$（按每层计）。**使用缓存**：第 $t$ 步只需计算当前 token 的 $q_t,k_t,v_t$：

$$
s_t=\frac{q_t K_{\le t}^\top}{\sqrt{d_h}}\in\mathbb{R}^{B\times H\times 1\times t},\qquad
o_t=\operatorname{softmax}(s_t)\,V_{\le t}\in\mathbb{R}^{B\times H\times 1\times d_h},
$$

然后把 $k_t,v_t$ 追加到缓存。每步注意力 $O(t d)$（跨头求和）、投影 $O(d^2)$（Q/K/V/输出与 MLP 常数因子），生成 $T$ 步总成本 $O(T^2 d+T d^2)$（每层），相比无缓存显著降低。**缓存的代价是显存**：每层保存 $K,V$ 各 $B\times H\times T\times d_h$ 个元素，若每元素 $b_{\text{bytes}}$ 字节，则总缓存为

$$
\text{Mem}_{\text{KV}}=2\cdot L\cdot B\cdot H\cdot T\cdot d_h\cdot b_{\text{bytes}}.
$$

以 GPT-2 small 级别配置 $L=12,H=12,d_h=64$、单序列 $T=1024$、$B=1$、FP16（2 字节）为例：

$$
\text{Mem}_{\text{KV}}=2\times12\times1\times12\times1024\times64\times2
=37{,}748{,}736\ \text{bytes}\approx36\ \text{MiB}.
$$

若批大小 $B=32$，约 $1{,}125$ MiB $=1.125$ GiB；若把上下文扩到 $T=4096$ 并同时增大 batch，缓存会线性膨胀，而每步注意力的读取也线性增长。注意这里 $T$ 是**已缓存长度**，生成时从 0 逐步增长；预填充（prefill）阶段对提示词并行计算一次并填满缓存，之后解码阶段逐 token 追加。训练时通常不维护 KV 缓存（整段并行用因果掩码），推理时应使用 `model.eval()` 与 `torch.no_grad()`/`inference_mode()`，否则每步都会建计算图并持有引用导致显存泄漏。

**缓存更新的正确性要点。** 每个位置使用正确的位置编号（可学习/可复用位置编码要按当前绝对位置索引；RoPE 要按位置旋转）；每层的 $k_t,v_t$ 只能在计算完该层输入后追加，且下一层使用当前层输出继续计算；缓存中不应包含未来位置；若批内有 padding，需要为每个样本记录有效长度并用注意力掩码屏蔽 padding 的 Key，否则会污染注意力。现代实现常见的 GQA/MQA 通过减少 K/V 的头数进一步压缩缓存（见 [注意力机制](topic:core.arch.attention) 与 [KV 缓存](unit:core.arch.efficient.kv)），但不改变“缓存 K/V、每步增量”的基本语义。

## 算法流程与复杂度

最小 GPT 的训练步、采样循环与缓存更新可写成如下伪代码（省略具体线性层与归一化实现）：

```text
配置: V, T_max, d, L, H, dh=d/H, M=4d
参数: E(V,d), P(T_max,d), 每层 {LN1, W_Q,W_K,W_V,W_O, LN2, MLP(d→M→d)}, LN_f
前向(x_ids: (B,T)):
    x ← E[x_ids] + P[:T]                      # (B,T,d)
    for ℓ in 1..L:
        a ← LN1(x)
        Q,K,V ← a @ W_Q, a @ W_K, a @ W_V      # (B,T,d) → 分头 (B,H,T,dh)
        S ← Q @ Kᵀ / sqrt(dh)                  # (B,H,T,T)
        S ← S.masked_fill(causal_mask, -inf)   # j > i 不可见
        P_attn ← softmax(S, dim=-1)
        O ← P_attn @ V                         # (B,H,T,dh) → 合并 (B,T,d)
        x ← x + O @ W_O                        # 残差
        x ← x + MLP(LN2(x))                    # Pre-LN 残差
    Z ← LN_f(x) @ Eᵀ                            # 绑定头，logits (B,T,V)
    return Z

训练步(batch x_ids: (B,T), K_grad):
    optimizer.zero_grad(set_to_none=True)
    for k in 1..K_grad:
        x = x_ids[k]; logits = model(x[:, :-1])
        loss = cross_entropy(logits.flatten(0,1), x[:, 1:].flatten(), ignore_index=-100)
        (loss / K_grad).backward()              # 梯度累积；等长时等价全批
    clip_grad_norm_(params, max_norm)           # AMP 时先 unscale
    optimizer.step(); scheduler / scaler.update()

采样(prompt_ids, max_new, tau, top_k):
    model.eval()
    K_cache, V_cache ← 空（每层）
    with no_grad():
        预填充：一次性计算 prompt 得到每层 K/V 并写入缓存，取最后位置 logits z
        for step in range(max_new):
            z ← z / tau
            if top_k: 保留前 k 个，其余置 -inf
            p ← softmax(z); next_id ← 从 p 采样
            if next_id == EOS: break
            计算当前 token 的 q_t,k_t,v_t；把 k_t,v_t 追加到每层缓存
            s ← q_t @ K_cacheᵀ / sqrt(dh)       # (B,H,1,t_past)
            o ← softmax(s) @ V_cache            # 只读取已缓存历史
            继续层间计算得到新 z
```

**复杂度摘要（每层，忽略常数）。** 训练一次前向处理 $B\times T$：注意力分数 $O(B T^2 d)$、投影与 MLP $O(B T d^2)$，反向约同阶的常数倍，激活显存随 $B\cdot L\cdot T\cdot d$ 增长（注意力矩阵若显式物化还含 $B\cdot H\cdot T^2$）。带缓存的生成：每步注意力 $O(T d)$、投影与 MLP $O(d^2)$，生成 $T$ 步累计 $O(T^2 d+T d^2)$，缓存显存按上式随 $L,B,H,T,d_h$ 线性增长。不带缓存重算每步则注意力 $O(t^2 d)$，总计 $O(T^3 d+T^2 d^2)$。预填充阶段对提示长度 $T_p$ 的一次并行计算与训练前向相同阶。

| 组件/机制 | 形状 | 参数量（约） | 训练与推理差异 |
| --- | --- | --- | --- |
| Token 嵌入 $E$ | $(V,d)$ | $Vd$ | 训练时查表并接收嵌入路径梯度；若绑定，还接收输出路径梯度 |
| 位置编码 $P$（可学习） | $(T_{\max},d)$ | $T_{\max}d$ | 只在 $t<T_{\max}$ 可用，不能外推；RoPE 等改为作用于 Q/K |
| 每层 Q/K/V/O 投影 | 四个 $(d,d)$ | $4d^2$ | 训练并行计算所有位置；推理每步只投影当前 token 并缓存 K/V |
| 每层 MLP | $(d,4d),(4d,d)$ | $8d^2$ | 逐位置独立；推理同样可复用当前 token 计算 |
| 注意力分数/权重 | $(B,H,T,T)$（训练） | 0 | 训练显式物化 $O(B H T^2)$；推理缓存下只需 $(B,H,1,t)$ |
| 输出头（未绑定） | $(V,d)$ | $Vd$ | 绑定后与 $E$ 共享参数；logits 需转 FP32 算损失更稳 |
| KV 缓存（每层） | $2\times(B,H,T_{\text{past}},d_h)$ | 0（运行时状态） | 仅推理需要，显存随序列长度/批线性增长，不进入 `state_dict`（需要时单独保存） |

| 采样策略 | 公式/操作 | 特点 | 何时使用/注意 |
| --- | --- | --- | --- |
| 贪心 | $\arg\max_v z_v$ | 确定性、常重复/退化 | 验证集/需要稳定输出；无多样性 |
| 温度 $\tau$ | $p_v\propto e^{z_v/\tau}$ | $\tau<1$ 更尖锐，$\tau>1$ 更平坦；不改变 argmax | 调节多样性；$\tau\to0$ 退化为贪心，注意数值下限 |
| Top-$k$ | 保留最大 $k$ 个 logits 后重归一化 | 限制尾部采样，固定候选数 | 常用 $k\approx50$；上下文分布变化时固定 $k$ 不一定合适 |
| Top-$p$ | 保留累计概率 $\ge p$ 的最小集合 | 候选集随分布自适应；依赖温度后的概率 | 文本生成常用 $p\approx0.9$；注意包含边界与重归一化 |
| 重复惩罚/其他 | 对已出现 token 的 logit 做修正 | 减少重复，但会改变模型分布 | 非最大似然采样；需评估副作用（如对代码/事实性任务） |

## 手算示例

**例 1（因果注意力的小规模手算）。** 取 $V=4$、$d=2$、$H=1$、$d_h=2$、$T=3$，忽略位置编码与偏置，令

$$
E=\begin{pmatrix}1&0\\0&1\\-1&0\\0&-1\end{pmatrix},\qquad
W_Q=W_K=W_V=I,\qquad
\{x_1,x_2,x_3\}=\{0,1,2\}.
$$

则输入隐藏状态 $H=X=\begin{pmatrix}1&0\\0&1\\-1&0\end{pmatrix}$，缩放因子 $1/\sqrt2\approx0.7071$。分数矩阵为

$$
S=\frac{XX^\top}{\sqrt2}=
\begin{pmatrix}0.7071&0&-0.7071\\0&0.7071&0\\-0.7071&0&0.7071\end{pmatrix}.
$$

加因果掩码（$j>i$ 置 $-\infty$）后逐行 softmax：

- 行 0 只有 $[0.7071]$，概率 $[1]$。
- 行 1 有 $[0,0.7071]$，$e^0=1$、$e^{0.7071}=2.0281$，归一化得 $[0.3302,0.6698]$。
- 行 2 有 $[-0.7071,0,0.7071]$，指数 $[0.4931,1,2.0281]$，和为 $3.5212$，概率 $[0.1400,0.2840,0.5760]$。

于是输出 $O=PV$（$V=X$）为

$$
O=\begin{pmatrix}
1&0\\
0.3302&0.6698\\
-0.4359&0.2840
\end{pmatrix},
$$

其中行 2 $=0.1400(1,0)+0.2840(0,1)+0.5760(-1,0)=(0.1400-0.5760,0.2840)=(-0.4359,0.2840)$。检查：位置 2 的输出的第一、二维确实只由位置 0、1、2 加权，没有使用任何未来位置；若去掉掩码，行 0 会看到位置 2 的 $(-1,0)$，分数 $-0.7071$ 使概率分配含未来信息，训练时就会“偷看”。

**例 2（交叉熵与梯度）。** 假设模型在最后位置（例如预测 token 1 的 logits）输出 $z=(-0.43595,0.283995,0.43595,-0.283995)$（上例 $O_2$ 与绑定词表 $E^\top$ 的乘积）。先算 softmax：

$$
e^z=(0.64665,1.32843,1.54643,0.75277),\quad \sum=4.27427,
$$
$$
p=(0.15129,0.31080,0.36180,0.17612).
$$

若目标 token 为 $1$，交叉熵损失为

$$
\ell=-\log p_1=-\log(0.31080)\approx1.16862.
$$

对 logits 的梯度为 $p-e_y$：

$$
\frac{\partial\ell}{\partial z}=(0.15129,\ -0.68920,\ 0.36180,\ 0.17612).
$$

若这是一个长度为 $T=3$ 的序列，并且我们对三个位置的平均交叉熵训练，则每个位置的 logits 梯度还要除以 $3$（忽略填充位置时按有效位置数平均）；若使用梯度累积 $K$ 个微批，再除以 $K$（见下）。注意手动 softmax 后调用 `cross_entropy` 会把它当作 log 概率再次归一化，得到错误数值。

**例 3（温度与 top-k 概率）。** 设某步 logits 为 $z=(1,0,-1,0)$。$\tau=1$ 时：

$$
e^z=(2.7183,1,0.3679,1),\quad \sum=5.0862,\quad p=(0.5344,0.1966,0.0723,0.1966).
$$

取 $\tau=0.5$ 时 $z/\tau=(2,0,-2,0)$：

$$
p_{0.5}=(0.7758,0.1050,0.0142,0.1050),
$$

低概率尾部从 0.0723 降到 0.0142，分布更集中在最大 logit，但 argmax 仍是第 0 个 token。对 $\tau=1$ 的结果应用 top-$k=2$：保留前两个 token 概率 $(0.5344,0.1966)$，重归一化后为

$$
(0.5344/0.7310,\ 0.1966/0.7310)=(0.7311,0.2689),
$$

其余为 0；对 $\tau=0.5$ 做同样的 top-$k=2$ 得 $(0.8808,0.1192)$，说明温度在 top-k 集合内继续改变比例。若改用 top-$p=0.8$（在 $\tau=1$ 下）：按概率降序为 $(0.5344,0.1966,0.1966,0.0723)$，累计依次为 $0.5344,0.7310,0.9276$，前三个 token 的累计已超过 0.8，保留集合（token 0、1、3）大小为 3 并重归一化为 $(0.5344/0.9276,\ 0.1966/0.9276,\ 0.1966/0.9276)\approx(0.576,0.212,0.212)$。注意“包含使累计首次超过 $p$ 的那个 token”的具体约定会影响结果。

**例 4（梯度累积与末尾微批）。** 设四个 token 位置的损失为 $[0.5,1.0,1.5,2.0]$，全批平均 $=(0.5+1.0+1.5+2.0)/4=1.25$。若微批为前 3 个与最后 1 个：微批均值分别为 $(0.5+1.0+1.5)/3=1.0$ 与 $2.0$。若简单等权平均两微批得 $(1.0+2.0)/2=1.5\neq1.25$，偏差 $0.25$；按有效位置数加权 $\frac34\cdot1.0+\frac14\cdot2.0=1.25$，正确。若用 `drop_last=True` 丢弃最后一个不足批，则全批只包含前 3 个，均值 1.0，这与“全批 4 个”不是同一目标，需在训练日志中明确有效样本数。对使用 LayerNorm 的 GPT 模型，微批划分不改变每个 token 的归一化统计，因此按数量加权的梯度累积与全批梯度一致；若模型含 BatchNorm，则微批统计不同，等价性不成立。

**例 5（KV 缓存显存与计算）。** 取 $L=12$、$H=12$、$d_h=64$、$T=1024$、$B=1$、FP16。每层每头每个位置 $K,V$ 各 $d_h=64$ 个元素，单序列缓存元素数为 $2\times12\times12\times1024\times64=18{,}874{,}368$（层数、头数、长度、头维相乘），字节数乘 2 得 $37{,}748{,}736\ \text{B}\approx36.0\ \text{MiB}$。$B=32$ 时 $1{,}152\ \text{MiB}=1.125\ \text{GiB}$。若上下文增至 $T=4096$，$B=1$ 时为 $144\ \text{MiB}$，$B=32$ 时 $4.5\ \text{GiB}$——这还未计激活与模型权重。若采用 GQA 让 8 个查询头共享 1 组 K/V 头（即 $H_{KV}=2$ 而非 12），缓存可降为约原来的 $1/6$；若使用 MQA（$H_{KV}=1$），降为 $1/12$。计算上，缓存下单步只算 $1\times t$ 的注意力分数而非重算 $t\times t$，长序列生成的节省随 $t$ 增长而显著。

## 变体与对比

**位置编码变体。** 可学习绝对位置编码实现最简单、参数量 $T_{\max}d$、无法外推；正弦位置编码无需参数但位置关系由固定频率表达；RoPE 在每层对 Q/K 按位置旋转，使点积依赖相对位置，便于长度外推（见 [RoFormer](source:rope-2021) 与 [位置编码与外推](topic:core.arch.position)）；ALiBi 通过线性偏置惩罚远距离注意力（见 [ALiBi](source:alibi-2021)）。在最小 GPT 中切换位置编码只改变嵌入相加或 Q/K 变换，不改变因果掩码、损失与 KV 缓存的基本形状，但会改变位置索引与长度外推行为。

**注意力/生成变体。** 训练时可使用显式 $T\times T$ 分数矩阵（易读、内存 $O(T^2)$）或融合 IO 感知内核（不必物化分数，显存与带宽更低；见 [FlashAttention](unit:core.arch.efficient.flash) 与 [FlashAttention-3](source:flashattention-3)）。推理时可用 KV 缓存、分页/分块管理缓存（避免长序列碎片）、GQA/MQA 压缩头数、或滑动窗口/稀疏注意力；这些变体共享自回归语义，但缓存布局、掩码与复杂度不同。训练时的并行因果注意力与推理时的增量缓存注意力在数学上对应同一分布，但数值顺序与舍入可能不同，部署前后需验证输出一致性。

**优化器与训练配方变体。** GPT 常用 AdamW（$\beta_1=0.9,\beta_2=0.95$ 或 0.999），对权重矩阵与偏置/归一化参数分组设置权重衰减，配合全局梯度裁剪、线性预热与余弦/反 sqrt 学习率（学习率配方见 [学习率、预热与调度](unit:fnd.dl.training.lr-warmup)）；梯度累积用于模拟大 batch，但优化器步数、调度器与 scaler 更新都按优化器步而非微步发生。若使用权重绑定，优化器参数列表要避免重复（`named_parameters` 去重）；若冻结部分层，需同时从优化器参数组移除或让其 `.grad=None`，否则仍有遍历开销。初始化方差、残差缩放等见 [初始化与残差](unit:fnd.dl.neural.init-residual) 与 [Transformer 块](topic:core.arch.block)。

| 设计选择 | 训练阶段 | 推理阶段 | 代价与注意 |
| --- | --- | --- | --- |
| 全序列一次前向 + 因果掩码 | 所有位置并行，算 $T\times T$ 分数 | 也可用于 prompt 预填充 | 显存 $O(T^2)$；不能泄露未来，对角线必须保留 |
| 逐步增量前向 + KV 缓存 | 通常不用（训练靠并行） | 每步只算当前 token，追加 K/V | 缓存显存线性增长；位置编号/填充掩码易错 |
| 显式物化注意力权重 | 易检查、易教学/调试 | 每步 $1\times t$ 权重可物化 | 长序列带宽/显存差；融合内核可减少中间矩阵 |
| 可学习绝对位置编码 | 简单，参数 $T_{\max}d$ | 同样受 $T_{\max}$ 限制 | 不能直接外推；长上下文需扩展/替换 |
| RoPE / 相对位置 | Q/K 旋转或加偏置 | 位置按当前绝对索引处理 | 缓存需正确记录位置偏移；长度外推仍需验证 |
| 权重绑定（embedding/lm_head） | 省 $Vd$ 参数，梯度两路汇总 | 同样共享，可减少内存占用 | 共享参数对象需正确注册；输出缩放/初始化需匹配 |
| 梯度累积 | 等效更大 batch（条件见上） | 不适用 | 末尾批与有效 token 加权；BN/随机性/调度器差异 |
| 贪心/温度/top-k/top-p | 不用于训练目标（训练用完整 softmax） | 控制多样性与确定性 | 采样改变分布与可复现性；不能替代模型概率评估 |

## 误区、反例与边界

1. **“训练时注意力可以不加因果掩码，只要标签右移一格就行。”** 错。标签右移只保证监督目标正确，不阻止位置 $t$ 的表示看到 $t+1$ 及以后的输入 token；无掩码注意力会让训练预测利用未来信息，训练 loss 虚低而生成崩溃。掩码必须在 softmax 之前施加（对分数加负无穷/大负数），且保证每行至少有一个可见位置（通常包含对角线）。
2. **“掩码方向是屏蔽 $j\ge i$”或“掩码加在 softmax 之后。”** 错。自回归允许位置 $i$ 看到自身与过去，应屏蔽 $j>i$（严格未来）；若屏蔽 $j\ge i$，位置 $i$ 看不到自己，损失与形状可能仍能跑但语义错误。若在 softmax 之后把未来位置乘 0，某些实现可以做到等价，但需要重新归一化，否则行概率和小于 1；常规做法是在 logits 上加 $-\infty$ 后统一 softmax。
3. **“`cross_entropy` 可以直接接收概率或先手动 softmax。”** 该函数接收 **logits** 并在内部计算 `log_softmax`；若先做 softmax 再传入，相当于对概率再取 log-softmax，损失不再等于负对数似然，梯度也被扭曲。若你已用 softmax 得到概率，应使用 NLL 类损失或直接保留 log-probabilities；最省事是始终保留 logits 直到损失与采样。
4. **“logits 与标签按位置一一对应即可，不需要 shift。”** 自回归目标是用前 $t$ 个 token 预测第 $t+1$ 个，需把 logits 的第 $t$ 位与标签第 $t+1$ 位对齐（常见 `logits[:, :-1]` 与 `x[:, 1:]`）；若不 shift，模型学会复制当前 token（在位置 $t$ 预测 $x_t$），训练 loss 可以下降但下一步生成无意义。还要处理序列首/尾丢弃与 padding 的 `ignore_index`，并确认 `logits.flatten` 的维度顺序与标签一致（通常是 $(B\cdot T,V)$ 与 $(B\cdot T)$）。
5. **“温度越高越有创造力，温度只改变排名。”** 温度改变分布的形状与相对概率，**不改变 argmax 与排序**（$\tau>0$）；因此它不能把原本第二的选择变成第一（那由 top-k/top-p 或对 logits 的干预决定）。$\tau\to0$ 才趋向贪心，$\tau$ 过大接近均匀随机；“创造性”是分布更平坦的结果，可能伴随事实性下降。$\tau=0$ 直接除零，实现需特殊处理或设极小正数。
6. **“Top-k 与 top-p 只是实现细节，和温度等价。”** 不等价。温度是全局幂变换，保留整个词表；top-k 截断固定数量候选；top-p 按累计质量选择动态候选集。固定 $k$ 在尖锐分布下可能保留过多低概率词，在平坦分布下可能砍掉合理词；top-p 的集合大小随概率自适应，但依赖温度缩放后的排序/概率与边界约定。
7. **“梯度累积除以 K 就与全 batch 完全等价。”** 仅当所有微批有效 token 数相等（或按 token 数加权）、损失定义一致，且模型不含跨样本批统计（如 BatchNorm），并且不考虑 Dropout 随机序列、优化器步数/调度器/AMP scaler 更新这些“按优化器步计”的状态时，梯度层面才等价。末尾不足批不处理会产生偏差；显存方面梯度累积不会把单微批的激活峰值降到比单微批更低，它只改变有效 batch 与梯度噪声。
8. **“权重绑定就是把输出权重初始化为与嵌入相同。”** 需要共享同一个 `Parameter` 对象（或同一存储并同步更新），并确保优化器只注册一次、保存/加载时两处一致；仅复制数值不是绑定，训练后会分叉。绑定还会使嵌入梯度包含输出路径贡献，改变有效学习动态；初始化缩放（如 $\sqrt d$）需一致。
9. **“KV 缓存缓存的是上一层的输出隐藏状态。”** 缓存的是每层的 Key 与 Value 投影结果（每头、每层分别保存）；当前 Query 与缓存 Key 点积、对缓存 Value 加权得到当前输出。隐藏状态/Query 只对应当前位置，无需为历史位置保留 Query；但若模型结构改变（如新增层、改变头数），缓存必须重建。缓存不跨层共享，也不包含位置编码后的 token 本身（RoPE 需按位置重算/应用）。
10. **“有 KV 缓存后生成复杂度与序列长度无关。”** 缓存把每步注意力从 $O(t^2 d)$ 降到 $O(t d)$，但随长度线性增长；生成 $T$ 步总计仍有 $O(T^2 d)$ 注意力与 $O(T d^2)$ 投影，且缓存显存随 $T$ 线性增长。长上下文下缓存可能比模型权重更大，成为“内存墙”（见 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)）；MQA/GQA/量化/分页等只能缓解，不能消除线性趋势。
11. **“生成时只加 `no_grad` 就够了，不用 `eval()`。”** 两者都必要：`model.eval()` 关闭 Dropout 并固定 BatchNorm（GPT 只用 LayerNorm，但仍可能有自定义 dropout）；`no_grad`/`inference_mode` 避免为每一步建反传图导致显存增长。另外，采样循环若把生成的 token 张量以带梯度形式保留在列表中，也可能持有计算图；应使用 `torch.no_grad()` 并在需要时 `.detach()`/转 CPU。
12. **“评估困惑度就是训练 loss，随便选一个 batch 即可。”** 训练 loss 可能受 Dropout（train 模式）、数据增强、梯度累积/权重、填充与 mask 口径影响；评估需固定 `eval()`、关闭 Dropout、按有效 token 正确聚合，并在验证集上一致地计算交叉熵与困惑度 $\exp(\mathcal L)$。不同分词器/词表下的每 token 损失不可直接比较，长度与评测协议需一致。
13. **“AdamW + 梯度裁剪 + 大 batch 后超参不用改。”** 梯度累积/批次改变会改变梯度噪声尺度、有效步数与调度器时刻；梯度裁剪阈值若在未反缩放的 AMP 梯度上施加会错位；权重衰减对偏置/归一化是否关闭是经验策略。训练配方需结合验证集、损失曲线与梯度范数重新校准，不能只靠组件名“标准配置”。

## 前沿与开放问题

最小 GPT 已能把训练与生成的主干讲清，但工业与前沿工作持续改变其中若干部件的实现：

- **从零实现作为教学与验证标准。** 斯坦福 CS336 课程（2025）覆盖从分词、Transformer、训练目标到缩放律、数据与评测的全栈实现（[CS336](source:cs336)）；Karpathy 的 [nanoGPT](source:karpathy-nanogpt)（2023）以可读代码给出 GPT 训练与采样的最小骨架。这类资源强调：理解一个 LLM 需要能手写/调试形状、损失、优化器与采样，而不仅是调用高层 API；开放问题包括如何让从零实现既保持教学透明又覆盖现代架构（RoPE、GQA、RMSNorm、混合精度与编译）而不陷入工程细节。
- **注意力内核与低精度训练。** [FlashAttention-3](source:flashattention-3)（Shah 等，2024，预印本）利用异步指令与 FP8 低精度加速注意力，说明“训练时一次并行整段”的注意力也可以通过 IO 感知分块避免物化 $T\times T$ 矩阵；[FlashAttention on a Napkin](source:flash-attention-napkin-2024)（2024）提供 IO 复杂度的图示分析。开放问题：低精度注意力在长上下文训练中的数值稳定性、块大小与硬件特性适配、以及与梯度检查点/激活重计算的组合收益。
- **KV 缓存与长上下文推理的内存墙。** [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本 SoK）从算术强度、Roofline 与五类压缩/分页/分层方法梳理长上下文 KV 缓存问题；它与 [KV 缓存单元](unit:core.arch.efficient.kv) 呼应：缓存使生成计算线性化，但显存与带宽成为新瓶颈。开放问题：跨层/跨头共享与压缩对生成质量的影响、分页与异构存储调度、长上下文与批处理的权衡、以及如何在训练时考虑推理期缓存成本。
- **可复现性与评测边界。** [PyTorch 复现性文档](source:pytorch-randomness)（2024）列出随机源与确定性设置；[CS336](source:cs336) 强调数据、分词与评测协议的可复现。LLM 的训练与采样同时受初始化、数据顺序、Dropout、混合精度与内核数值影响，逐位复现与统计可复现在大规模下都非自动达成。开放问题：在模型、硬件与并行策略变化时如何定义可比较的训练/生成结果，如何报告评测协议与不确定性。

## 自测与面试追问

以下为自测，不是企业真题。

1. **概念/形状题**：写出输入 token ids $(B,T)$ 到 logits $(B,T,V)$ 的张量形状流（含嵌入、Q/K/V 分头、注意力分数、输出合并、MLP 与绑定输出头），并说明哪些张量可缓存用于推理。  
   *要点*：ids $(B,T)$ → 嵌入 $(B,T,d)$ → LN → Q/K/V $(B,T,d)$ → 分头 $(B,H,T,d_h)$ → 分数/权重 $(B,H,T,T)$ → 合并 $(B,T,d)$ → 输出投影 $(B,T,d)$ → 残差 → MLP → $(B,T,d)$ → LN → logits $(B,T,V)$。推理缓存每层的 K、V，形状 $(B,H,t,d_h)$；Q/隐藏状态只需当前 token。
2. **推导题**：证明 softmax 交叉熵对 logits 的梯度是 $p-e_y$，并解释为什么 `cross_entropy` 接收 logits 而非概率。  
   *要点*：$\ell=-z_y+\log\sum_v e^{z_v}$；对 $z_i$ 求导得 $e^{z_i}/Z-\mathbf 1[i=y]=p_i-\mathbf 1[i=y]$。`cross_entropy` 内部使用 log-sum-exp 数值稳定计算并直接求梯度；若先 softmax 再传入会对概率再取 log-softmax，损失与梯度都错。
3. **计算/推导题**：设 $K=4$ 个微批，每批有效 token 数分别为 $[8,8,8,4]$，各微批平均损失分别为 $[1.0,1.2,0.8,1.6]$。全批平均损失是多少？若代码简单对四个微批均值取平均会得到什么？应如何修？  
   *要点*：全批均值按 token 加权：$(8\cdot1.0+8\cdot1.2+8\cdot0.8+4\cdot1.6)/28=(8+9.6+6.4+6.4)/28=30.4/28\approx1.0857$；简单平均 $(1.0+1.2+0.8+1.6)/4=1.15$，偏高。应按有效 token 数加权（每微批的损失按 $m_k/M$ 加权，或每个 token 损失直接累加后除以 $M$），或 `drop_last` 确保等长并明确目标。
4. **应用题**：某 32 层、32 头、$d_h=128$ 的模型以 batch 8、FP16 解码，上下文长度 8192，只计 KV 缓存，需要多少显存？若上下文到 32768 呢？如何减少？  
   *要点*：$2\times L\times B\times H\times T\times d_h\times2$ 字节。$T=8192$: $2\cdot32\cdot8\cdot32\cdot8192\cdot128\cdot2$ 字节。先算：$2\cdot32=64$; $\cdot8=512$; $\cdot32=16384$; $\cdot8192=134,217,728$; $\cdot128=17,179,869,184$; $\cdot2=34,359,738,368$ B = 32 GiB. For $T=32768$: 128 GiB. 可用 GQA/MQA 减少 K/V 头数、KV 量化/压缩、分页/分层存储、减小 batch 或上下文、滑动窗口/稀疏注意力等；这些会引入质量或实现复杂度权衡。
5. **诊断题**：有人报告“训练 loss 降到很低但生成总是重复提示词或语法崩溃”，并称已用因果掩码和温度 0.8。请列出至少四个可能原因与检查方法。  
   *要点*：① 损失对齐/掩码错：检查 `logits[:, :-1]` 与 `x[:, 1:]`、因果掩码方向与是否在 softmax 前、是否错误地屏蔽了对角线；② 位置编码/长度错误（可学习位置超界、推理位置编号错误、RoPE 位置偏移）；③ 训练/推理不一致：推理忘了 `model.eval()`、Dropout 未关、缓存用了训练掩码或未屏蔽 padding、cache 追加顺序错；④ 数据问题：分词/解码不匹配、大量 padding 未 ignore、EOS 处理、重复样本导致模式坍塌；⑤ 采样配置：温度/top-k 只影响多样性，不应导致语法崩溃，但极端温度或 top-p 配置需排查；⑥ 权重绑定/加载错误（保存加载了不同层/未加载 tied 权重）。检查方法包括小批量过拟合、对比无缓存逐步前向与缓存前向的 logits 差异、检查生成样本与目标分布、打印形状/掩码。
6. **面试追问**：为什么训练不需要 KV 缓存而推理需要？如果训练时也用缓存逐步喂 token 会怎样？  
   *要点*：训练用教师强制一次拿到整段真实序列，可用因果掩码并行计算所有位置，$O(T^2)$ 注意力但高 GPU 利用率；训练目标是所有位置的平均损失。推理只有前缀、需逐 token 生成，若每步重算整段则 $O(T^3)$ 累计成本高；缓存把已算的 K/V 保存下来变成 $O(T^2)$ 总注意力成本。训练若逐步喂 token 且启用缓存，会变成串行、失去并行性、梯度累积路径复杂且显存随序列步增长，通常不采用；注意梯度穿越缓存（BPTT 式）与只推理不反传的语义不同。

## 参考资料与覆盖检查

- Karpathy, *nanoGPT*：最小可读的 GPT 训练与采样实现（[karpathy-nanogpt](source:karpathy-nanogpt)）。
- Stanford CS336 Teaching Team, *CS336: Language Modeling from Scratch*（2025）：分词、Transformer、训练、数据与评测的实现课程（[cs336](source:cs336)）。
- Vaswani et al., *Attention Is All You Need*（NeurIPS 2017，[vaswani-2017](source:vaswani-2017)）与 Su et al., *RoFormer*（2021，[rope-2021](source:rope-2021)）：注意力与旋转位置编码背景；注意力推导本单元不重复，见 [注意力机制](topic:core.arch.attention)。
- PyTorch 团队，*Learn the Basics*：张量、模型、优化器与训练循环（[pytorch-tutorial](source:pytorch-tutorial)）。
- Paszke et al., *PyTorch*（NeurIPS 2019）：动态图与命令式执行（[paszke-2019-pytorch](source:paszke-2019-pytorch)）。
- Shah et al., *FlashAttention-3*（2024，预印本）：IO 感知与低精度注意力内核（[flashattention-3](source:flashattention-3)）。
- Singh, *The KV Cache Is the New Memory Wall*（2026，预印本 SoK）：长上下文 KV 缓存的带宽、分页与压缩综述（[kv-cache-memory-wall-2026](source:kv-cache-memory-wall-2026)）。

**覆盖检查。** 本单元对应知识要点：① 从 token 索引到嵌入与位置编码——见“严格定义”“推导 1/4”“手算例 1”与位置编码截面；② 因果掩码、softmax 注意力与残差结构——见“推导 1”“手算例 1”、图 1 与误区 1–2（注意力一般推导归核心主题）；③ 交叉熵损失、梯度累积与 AdamW——见“推导 2–3”“手算例 2、4”、优化器变体与误区 3–4、7（AdamW 更新公式在单元 3）；④ 自回归采样中的温度/top-k 与 KV 缓存——见“推导 5–6”“手算例 3、5”、采样对比表与误区 5–6、9–10。与 [注意力机制](topic:core.arch.attention) 的边界是：核心主题推导缩放点积与多头注意力的机制、变体与复杂度；本单元只计算其在最小 GPT 中的形状、掩码、损失、缓存与采样集成。与 [Transformer 块与归一化](topic:core.arch.block) 的边界是：Pre-LN/Post-LN、LayerNorm/RMSNorm 的放置与理论归核心主题；本单元只把它们作为可训练堆叠的一部分。KV 缓存的压缩、分页与内核优化见 [KV 缓存](unit:core.arch.efficient.kv) 与 [FlashAttention](unit:core.arch.efficient.flash)；训练配方的扩展见 [训练实践](topic:fnd.dl.training)。
