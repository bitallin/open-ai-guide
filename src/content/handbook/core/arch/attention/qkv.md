---
uid: core.arch.attention.qkv
kind: unit
title: "Q/K/V 与缩放点积注意力"
description: "从线性投影、缩放方差推导、softmax 权重到因果掩码，完整建立缩放点积注意力的计算、复杂度与失效边界直觉。"
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

循环网络把历史压进固定长度隐藏状态，序列越长越易覆盖早期信息。注意力让每个位置直接按相关度聚合任意位置的内容，把信息路径变成层内两点直连；由此产生两个问题：相关度如何定义和归一化；自回归模型如何禁止偷看未来。

最直接的内积打分 $q^\top k$ 随维度增长而方差变大，softmax 权重迅速成为尖峰，梯度趋近零；若先 softmax 再清零未来权重，行和也不再为 1。本单元回答：为何缩放因子是 $1/\sqrt{d_k}$，因果掩码应放在 softmax 哪一步。

学完本单元，你应能：

1. 写出 $Q=XW_Q$、$K=XW_K$、$V=XW_V$ 与缩放点积注意力公式，核对每一步矩阵维度。
2. 在独立同分布、零均值、单位方差假设下推导点积方差 $d_k$，说明缩放如何稳定方差并避免 softmax 饱和。
3. 从约束优化推导 softmax，写出其雅可比，解释温度与分布尖锐度的关系。
4. 用伪代码实现单头注意力，算出 $O(n^2d+n d^2)$ 时间与 $O(n^2+nd)$ 显存，并完成 $2\times2$ 手算。
5. 说明因果掩码必须前置的原因，识别常见误区与失效条件。

## 先修与直觉

需先了解 [神经网络基础](topic:fnd.dl.neural) 的线性层与矩阵乘法、[Seq2Seq](topic:fnd.nlp.seq2seq) 的编码器—解码器对齐，以及期望、方差与独立性；可先浏览 [注意力机制](topic:core.arch.attention) 主题页。

直觉上，注意力是“软查表”：查询 $q_i$ 表示位置 $i$“想找什么”，键 $k_j$ 表示位置 $j$“能被怎样检索”，内积衡量匹配度；softmax 把匹配度变成和为 1 的权重，输出是值向量 $v_j$ 的加权平均。它没有离散键值内存，每个位置都会得到正权重。

直觉有两个边界。第一，$Q,K,V$ 并非独立输入，而是同一 $X$ 经三个可学习投影得到，三者是功能角色而非数据来源。第二，注意力对 token 顺序等变：没有位置编码和因果掩码时，打乱输入只会打乱输出，无法区分“猫追狗”和“狗追猫”。

## 严格定义、符号与假设

设输入 $X\in\mathbb{R}^{n\times d_{\text{model}}}$，$n$ 为 token 数。定义可学习权重

$$
W_Q,W_K\in\mathbb{R}^{d_{\text{model}}\times d_k},\quad
W_V\in\mathbb{R}^{d_{\text{model}}\times d_v},
$$

并令 $Q=XW_Q$、$K=XW_K$、$V=XW_V$，其中 $Q,K\in\mathbb{R}^{n\times d_k}$，$V\in\mathbb{R}^{n\times d_v}$；$q_i,k_j\in\mathbb{R}^{d_k}$ 为 $Q,K$ 第 $i$、$j$ 行，$v_j\in\mathbb{R}^{d_v}$ 为 $V$ 第 $j$ 行。

**定义（缩放点积注意力）**：单头、无掩码时，

$$
S=QK^\top,\qquad
A=\operatorname{softmax}\!\left(\frac{S}{\sqrt{d_k}}\right),\qquad
O=AV,
$$

其中 $S_{ij}=q_i^\top k_j=\sum_{l=1}^{d_k}Q_{il}K_{jl}$；softmax **按行**进行，$A_{ij}=\exp(S_{ij}/\sqrt{d_k})/\sum_{m=1}^{n}\exp(S_{im}/\sqrt{d_k})$，且 $O_i=\sum_{j=1}^{n}A_{ij}v_j\in\mathbb{R}^{d_v}$。因此 $A_{ij}\ge0$、$\sum_j A_{ij}=1$，每个输出是值向量集合的凸组合。

**定义（因果掩码）**：令 $M_{ij}=0$（$j\le i$）、$M_{ij}=-\infty$（$j>i$），则 $A^{\text{causal}}=\operatorname{softmax}(S/\sqrt{d_k}+M)$。因 $\exp(-\infty)=0$，位置 $i$ 只能把权重分给前缀 $j\le i$；工程实现常用足够小的有限负数或布尔掩码排除未来位置。

**假设与结论层级**：公式是定义；方差结论依赖独立、零均值、同方差等假设；“$1/\sqrt{d_k}$ 最优”不是定理，而是方差启发式与原始 Transformer 经验（[Vaswani et al., 2017](source:vaswani-2017)）的工程选择，训练后这些假设常不严格成立。

## 缩放点积的方差推导

设 $q,k$ 独立，各坐标满足 $\mathbb{E}[q_l]=\mathbb{E}[k_l]=0$、$\operatorname{Var}(q_l)=\sigma_q^2$、$\operatorname{Var}(k_l)=\sigma_k^2$，且不同坐标的乘积不相关。记 $s=q^\top k=\sum_{l=1}^{d_k}q_lk_l$。

由独立、零均值与不同坐标乘积不相关：

$$
\mathbb{E}[s]=\sum_{l=1}^{d_k}\mathbb{E}[q_l]\mathbb{E}[k_l]=0,\qquad
\operatorname{Var}(s)=\sum_{l=1}^{d_k}\operatorname{Var}(q_lk_l).
$$

对单项展开：

$$
\begin{aligned}
\operatorname{Var}(q_lk_l)
&=\mathbb{E}[q_l^2k_l^2]-\bigl(\mathbb{E}[q_lk_l]\bigr)^2 \\
&=\mathbb{E}[q_l^2]\mathbb{E}[k_l^2]=\sigma_q^2\sigma_k^2.
\end{aligned}
$$

因此

$$
\operatorname{Var}(s)=d_k\,\sigma_q^2\sigma_k^2,\qquad
\operatorname{Var}\!\left(\frac{s}{\sqrt{d_k}}\right)=\sigma_q^2\sigma_k^2.
$$

取单位方差时，原始点积标准差为 $\sqrt{d_k}$，缩放后为 1。常数 $c$ 的方差为 $c^2d_k\sigma_q^2\sigma_k^2$：$c=1$ 随维度变尖锐；$c=1/d_k$ 使 softmax 趋近均匀；只有 $c\propto1/\sqrt{d_k}$ 使方差与 $d_k$ 无关。标准实现取 $c=1/\sqrt{d_k}$。

**饱和与梯度**。两 logit 差为 $\Delta$ 时，较大权重为 $\sigma(\Delta)=1/(1+e^{-\Delta})$。若原始得分差为一个标准差 $\sqrt{d_k}$，缩放后差为 1、权重 $\sigma(1)\approx0.7311$；不缩放时 $d_k=64,128,512$ 对应 $\Delta=8,11.31,22.63$，$\sigma(\Delta)$ 分别约为 $0.9997,0.99999,1.0000$，权重迅速饱和。softmax 的雅可比为

$$
\frac{\partial a_j}{\partial s_k}=a_j(\delta_{jk}-a_k).
$$

当某行 $a_{\max}\to1$ 时，对角项 $a_{\max}(1-a_{\max})\to0$，非对角项 $-a_{\max}a_k\to0$，整行梯度消失。从温度看，$\operatorname{softmax}(S/\sqrt{d_k})$ 等价于对原始打分使用温度 $\tau=\sqrt{d_k}$；不缩放相当于固定 $\tau=1$ 而 logit 尺度随 $\sqrt{d_k}$ 增长，相对温度不断降低。

该结论依赖理想假设；训练后偏置、异常值与 LayerNorm 都使 logit 方差偏离 1。缩放是良好默认，但不是“永不溢出”的保证，实际还需行最大值平移或额外归一化。

## Softmax 权重推导与性质

给定缩放后的行打分 $\tilde s_1,\dots,\tilde s_n$，在单纯形 $\{a\ge0:\sum_j a_j=1\}$ 上最大化 $F(a)=\sum_j a_j\tilde s_j-\sum_j a_j\log a_j$（约定 $0\log0=0$），即“得分 + 熵”。构造拉格朗日函数

$$
\mathcal{L}=\sum_j a_j\tilde s_j-\sum_j a_j\log a_j+\lambda\left(1-\sum_j a_j\right).
$$

令 $\partial\mathcal{L}/\partial a_j=\tilde s_j-\log a_j-1-\lambda=0$，得 $a_j=e^{\tilde s_j}e^{-1-\lambda}$。由 $\sum_j a_j=1$ 得 $e^{-1-\lambda}=1/\sum_m e^{\tilde s_m}$，于是

$$
a_j=\frac{e^{\tilde s_j}}{\sum_{m=1}^{n}e^{\tilde s_m}}.
$$

熵项 $-\sum_j a_j\log a_j$ 严格凹、线性项仿射，故该驻点为唯一全局最优。若把熵项乘以温度 $\tau>0$，同理得 $a_j\propto\exp(\tilde s_j/\tau)$：$\tau\to0$ 趋近硬 argmax，$\tau\to\infty$ 趋近均匀分布。标准注意力取 $\tau=1$、$\tilde s_j=S_{ij}/\sqrt{d_k}$，与前文一致。

softmax 性质：每行非负且和为 1；平移不变 $\operatorname{softmax}(s+c\mathbf{1})=\operatorname{softmax}(s)$，故可先减行最大值 $m_i=\max_j\tilde s_{ij}$ 防上溢；逐行独立；重排键只同样重排权重。权重是归一化相似度，不是校准概率，也不保证稀疏。

**数值注意**：减去行最大值后 $A_{ij}=\exp(\tilde s_{ij}-m_i)/\sum_m\exp(\tilde s_{im}-m_i)$，结果不变且最大指数不超过 1。整行被屏蔽为 $-\infty$ 时出现 $0/0=\mathrm{NaN}$；因果掩码下位置 $i\ge1$ 至少看到自己，其他组合须保证每行有有效键。

## 算法、伪代码与复杂度

输入 $X$、$W_Q,W_K,W_V$ 及因果标志；输出 $O$ 与权重 $A$（可选）。

```text
输入: X[n × d_model], W_Q[d_model × d_k], W_K[d_model × d_k],
      W_V[d_model × d_v], causal: bool
1  Q ← X W_Q; K ← X W_K; V ← X W_V
2  S ← (Q K^T) / sqrt(d_k)
3  if causal:
4      for i in 1..n, j in i+1..n: S[i,j] ← -infinity
5  for i in 1..n:
6      m ← max_j S[i,j]
7      Z ← sum_j exp(S[i,j] - m)
8      for j in 1..n: A[i,j] ← exp(S[i,j] - m) / Z
9  O ← A V
10 return O, A
```

第 4 行在 softmax 前屏蔽；第 6–7 行利用平移不变性，不改变结果。

| 步骤 | 时间 | 显存/中间量 |
| --- | ---: | --- |
| 线性投影 $Q,K,V$ | $O(n d_{\text{model}}(d_k+2d_v))$ | $O(n(d_k+d_v))$ |
| 打分 $QK^\top$ 与逐行 softmax | $O(n^2(d_k+1))$ | 分数矩阵 $O(n^2)$，可原地复用 |
| 输出 $AV$ | $O(n^2d_v)$ | 输出 $O(nd_v)$，保留 $A$ 另计 $O(n^2)$ |

合并得时间 $O(n d_{\text{model}}(d_k+2d_v)+n^2(d_k+d_v))$、显存 $O(nd_{\text{model}}+n(d_k+d_v)+n^2)$；当 $d_k=d_v=d$ 且与 $d_{\text{model}}$ 同阶时为 $O(n^2d+nd^2)$ 与 $O(n^2+nd)$。$n\gg d$ 时 $n^2$ 项主导；分块与在线 softmax 可降低显存峰值，但精确 softmax 仍须处理 $n^2$ 对交互。自回归解码可缓存历史 $K,V$，每步只需 $O(nd_k)$，但缓存随上下文线性增长（[KV 压缩路线](unit:core.arch.attention.variants)）；多头分配见 [多头注意力](unit:core.arch.attention.multihead)。

## 手算示例：2×2 完整复算

取 $n=2$、$d_k=d_v=2$，设 $Q=K=I_2$，$V=\mathrm{diag}(2,3)$，即 $q_1=k_1=(1,0)$、$q_2=k_2=(0,1)$、$v_1=(2,0)$、$v_2=(0,3)$。

**1. 打分与缩放**：$S=QK^\top=I_2$，

$$
\tilde S=\frac{S}{\sqrt2}\approx\begin{pmatrix}0.707107&0\\0&0.707107\end{pmatrix}.
$$

**2. 逐行 softmax**：第一行 $e^{0.707107}\approx2.028115$，$e^0=1$，分母 $Z_1\approx3.028115$，故 $A_{11}\approx2.028115/3.028115\approx0.669762$、$A_{12}\approx1/3.028115\approx0.330238$，行和为 1。第二行对称，得

$$
A\approx\begin{pmatrix}0.669762&0.330238\\0.330238&0.669762\end{pmatrix}.
$$

**3. 加权聚合**：

$$
\begin{aligned}
O_1&=0.669762(2,0)+0.330238(0,3)=(1.339524,\ 0.990714),\\
O_2&=0.330238(2,0)+0.669762(0,3)=(0.660476,\ 2.009286).
\end{aligned}
$$

核对：$2\times0.669762=1.339524$，$3\times0.330238=0.990714$。

**4. 因果掩码重算**：掩掉 $j>i$ 后，第一行只有 $j=1$ 有效，权重 $(1,0)$；第二行仍为 $(0.330238,0.669762)$。于是

$$
A^{\text{causal}}\approx\begin{pmatrix}1&0\\0.330238&0.669762\end{pmatrix},
$$

输出第一行为 $(2,0)$，第二行不变，仍为 $(0.660476,2.009286)$。

若先做未掩码 softmax 再把未来权重清零，第一行得 $(1.339524,0)$，行和仅 0.669762，不再是凸组合；重归一化也不等价于前置掩码，因为被屏蔽位置已进入分母。故掩码必须在 softmax 前。

## 变体与设计选择对照

| 方案 | 单对打分 | 参数与计算 | 优点 | 代价或风险 |
| --- | --- | --- | --- | --- |
| 缩放点积 | $q^\top k/\sqrt{d_k}$ | 无额外参数；$O(d_k)$，可合并为 $QK^\top$ | 双线性、适合 GPU 大步 GEMM；方差稳定 | 依赖各维尺度相近，对异常值敏感 |
| 未缩放点积 | $q^\top k$ | 少一次除法，其余同上 | 公式最简，排序不变 | 方差随 $d_k$ 增长，softmax 饱和、梯度变小 |
| 加性注意力 | $v^\top\tanh(W_qq+W_kk)$ | 额外 $W_q,W_k,v$，逐对非线性 | 可表达非线性匹配，小维度灵活 | 难并入一次大矩阵乘，$n^2$ 对上开销高 |

点积形式便于写成矩阵乘，加性注意力更灵活但牺牲吞吐，因此主流 Transformer 选缩放点积。缩放是单调正因子，不改变同一行内 $\arg\max_j S_{ij}$；它改变的是权重尖锐度、梯度与多位置竞争方式，不是“保持排序”。余弦相似度用归一化去掉模长，可控制得分范围，但丢弃模长信息且近零范数梯度不稳，仍需另设温度，故未成为主流默认。

## 常见误区、反例与失效条件

1. **误区：缩放只为防溢出。** 防溢出主要靠减去行最大值；缩放改变的是 logit 方差与相对温度。即使缩放，异常大 logit 仍可能溢出；只平移不缩放则无法解决饱和与梯度消失。

2. **误区：权重高就代表该位置因果贡献大。** 权重只是头内值向量的混合系数。若 $v_j$ 范数小、被 $W_O$ 抑制或在残差流中被抵消，权重很大也可能影响很小；权重较低但携带关键特征的值也可能主导。同一行权重相互竞争，不是独立贡献分数。因果性需屏蔽/替换干预、梯度路径分析或多层消融，热力图只提供假设。

3. **误区：可以先 softmax 再清零未来权重。** 上面的手算给出反例：行和变为 $0.669762$，尺度错误；重归一化也与前置掩码不等价，因为被屏蔽位置已进入分母。正确做法是先把未来打分置为 $-\infty$ 再 softmax。双向、因果、前缀、padding 与序列打包等掩码组合见 [自注意力、交叉注意力与掩码](unit:core.arch.attention.cross)。

4. **误区：$Q,K,V$ 必须来自三份不同输入，或者查询就是当前 token 的原向量。** 自注意力中三者同源，只是投影不同；同一位置既是自己的查询，也是其他位置的键和值。训练后 $Q$ 与 $K$ 也不必在同一语义子空间。交叉注意力让 $Q$ 与 $K,V$ 来自不同序列，那是输入来源变化，并非缩放点积的必要条件。

5. **误区：方差推导说明任何模型除以 $\sqrt{d_k}$ 后 logit 方差都恰好为 1，不缩放只是等价重参数化。** 推导依赖独立、零均值、同方差等假设；训练后的偏置、相关坐标、低秩投影和异常值都会破坏它。且 softmax 不具尺度不变性，缩放前后对应不同有效温度，不能靠平移还原。工程上可加入可学习缩放或查询键归一化。

**其他失效条件**：整行被屏蔽会产生 $0/0=\mathrm{NaN}$；低精度指数项易溢出；$n$ 很大时保存 $A$ 的 $O(n^2)$ 显存可能耗尽；大量相同键会被均分权重；无位置编码且无掩码时注意力对置换等变；每行是凸组合，单层输出落在值向量凸包内。

## 2024 年后的前沿与开放问题

公式自 2017 年沿用至今，近年进展主要针对计算与缓存瓶颈。DeepSeek-V2（[DeepSeek-V2 技术报告](source:deepseek-v2)，arXiv:2405.04434，2024 年行业技术报告，非同行评议）提出多头潜在注意力 MLA：保留缩放点积与因果 softmax，把键和值联合压缩到低维潜在表示，推理时还原各头键值，以降低 KV 缓存显存与解码访存。它优化解码缓存而非 $QK^\top$ 的 $n^2$ 计算；数字依赖模型规模、配方与实现，不能外推为“任意场景无损”。较早的 [GQA](source:gqa-2023)（EMNLP 2023，同行评议）以分组共享键值头折中质量与缓存，[MQA](source:mqa-2019)（2019 预印本）是起点，详见 [KV 压缩路线](unit:core.arch.attention.variants)。

开放问题（非定论）：固定 $1/\sqrt{d_k}$ 是否应按头维度、层深、输入范数或可学习温度调整；如何降低 $n^2$ 计算与显存，并让分块、稀疏或线性化方案在真实检索中保持精确 softmax 质量；权重不等于因果贡献时如何稳健归因；缩放与位置编码、掩码、低精度训练如何相互作用。

## 自测与面试追问

以下 4 题按概念、计算、掩码到设计递进，用于自测，并非企业真题。

**1. 概念：为什么取 $1/\sqrt{d_k}$，而不是 1 或 $1/d_k$？** 独立零均值单位方差下点积方差为 $d_k$，除以 $\sqrt{d_k}$ 后为 1；除以 1 使高维 logit 饱和、雅可比趋近 0；除以 $d_k$ 使方差降到 $1/d_k$、softmax 趋近均匀。这是带假设的启发式，不是对所有训练分布的定理。

**2. 计算：$q=(1,0)$，$k_1=(1,0)$、$k_2=(0,1)$，$v_1=(1,1)$、$v_2=(2,0)$，$d_k=2$，无掩码，求输出。** 缩放打分为 $0.707107$ 与 $0$，指数 $2.028115$ 与 1，分母 $3.028115$，权重 $(0.669762,0.330238)$。故

$$
O=0.669762(1,1)+0.330238(2,0)=(1.330238,\ 0.669762).
$$

核对：$0.669762+2\times0.330238=1.330238$，第二维为 $0.669762$。

**3. 掩码：为什么因果掩码必须在 softmax 前？整行被屏蔽会怎样？** 只有先把未来打分置为 $-\infty$，对应项才为 0 且不进入分母，剩余位置自动重归一化；先 softmax 再清零破坏行和为 1，重归一化也不等价。整行无效出现 $0/0$ 得 NaN，须保证每行有有效键。

**4. 计算与设计：$n=2048$、单头 $d_k=d_v=d_{\text{model}}=64$。估算 $QK^\top$、$AV$ 乘加量与注意力矩阵显存，并判断“权重 0.9 即贡献最大”是否成立。** $n^2d=2048^2\times64=268{,}435{,}456$，两项合计约 $5.37\times10^8$；三次投影合计约 $2.52\times10^7$，小一个数量级，$n>d$ 时二次项主导。注意力矩阵约 $4.19\times10^6$ 个元素，fp32 约 16 MiB、bf16 约 8 MiB。权重 0.9 不能断言贡献最大：还取决于值向量幅度、输出投影、多头混合与后续层抵消，需干预或梯度路径分析。

## 参考资料

- [Vaswani et al., 2017](source:vaswani-2017)：同行评议（NeurIPS 2017），Transformer 原始论文；缩放点积、缩放动机、因果掩码与复杂度。
- [Devlin et al., 2018](source:bert-2018)：同行评议（NAACL 2019）；双向编码器不用因果掩码的对照。
- [Shazeer, 2019](source:mqa-2019)：预印本（arXiv:1911.02150）；多查询注意力，KV 压缩起点。
- [Ainslie et al., 2023](source:gqa-2023)：同行评议（EMNLP 2023）；分组查询注意力的缓存与质量折中。
- [DeepSeek-AI, 2024](source:deepseek-v2)：技术报告（arXiv:2405.04434）；MLA 低秩 KV 压缩，缩放点积在推理优化中的延续。

## 覆盖边界

本单元覆盖第 1 个单元全部要点：$Q=XW_Q$、$K=XW_K$、$V=XW_V$ 及同一序列的三种角色；$1/\sqrt{d_k}$ 方差推导与饱和解释；$A=\operatorname{softmax}(QK^\top/\sqrt{d_k})$、输出 $AV$ 与 $O(n^2d)$ 复杂度；因果掩码将未来打分置负无穷并置于 softmax 前。边界：多头拆分、拼接与输出投影归 [多头注意力](unit:core.arch.attention.multihead)；Q/K/V 异源与双向/因果/前缀/padding 掩码归 [自注意力、交叉注意力与掩码](unit:core.arch.attention.cross)；MQA/GQA/MLA 缓存结构归 [KV 压缩路线](unit:core.arch.attention.variants)。未展开位置编码、dropout、层归一化、训练稳定性与 GPU kernel。
