---
uid: fnd.nlp.seq2seq.attention-alignment
kind: unit
title: 加性/乘性注意力与软对齐
description: 从编码器—解码器的定长瓶颈出发推导 Bahdanau 加性注意力与 Luong 乘性/点积注意力的动态上下文、对齐矩阵与复杂度，比较软硬对齐，并说明 Transformer 如何把查询—键匹配一般化为缩放点积注意力。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么需要注意力与软对齐

编码器—解码器把整个源句压成一个定长向量 $c$，解码器每一步都从同一个 $c$ 生成目标词。句子变长时，这个向量既要记住词汇、语序，又要记住指代与修饰关系，解码器却无法针对当前要生成的词回看源句的具体位置。Bahdanau 等观察到固定上下文模型在长句上表现退化，提出让解码器每一步对**所有编码器隐状态**做加权求和，权重由当前解码状态与每个编码器状态的匹配程度决定（[Bahdanau et al., 2015](source:bahdanau-2015-attention)）。这个加权和就是动态上下文向量 $c_t$：它不再是整句的单一摘要，而是“针对第 $t$ 个目标位置查询出来的源句摘要”。

这一机制同时带回了一样统计机器翻译中已有的东西：**对齐**。在短语翻译里，对齐是显式的、离散的位置对应，由统计模型或启发式规则估计（[Koehn, 2010](source:koehn-smt)）；在神经注意力中，对齐变成每一行和为 1 的权重矩阵。权重可以被反向传播学习，也可以画成热图观察，因此称为**软对齐**（soft alignment）。Luong 等进一步系统比较了乘性、点积、加性打分与全局/局部注意力，并把它嵌入端到端训练与解码（[Luong et al., 2015](source:luong-2015-attention)）。后来 Transformer 去掉循环，把“查询—键匹配”一般化为 Q/K/V 缩放点积注意力（[Vaswani et al., 2017](source:vaswani-2017)），成为现代大模型的骨架。

本单元要讲清楚：注意力权重如何从打分函数与 softmax 得到；加性、乘性、点积与缩放点积的区别与代价；软对齐与硬对齐的差异；为什么注意力的计算结构不同于 RNN 的逐步访问，复杂度与并行性究竟怎么算；对齐热图能说明什么、不能说明什么；以及 Transformer 如何把 Bahdanau/Luong 的查询—键匹配推广为 Q/K/V。Transformer 的内部块、多头、掩码和位置编码属于其他主题，本单元只建立接口与边界。学完本单元，你应能：

- 写出 Bahdanau 加性注意力与 Luong 乘性/点积注意力的完整公式，说明符号、形状与假设；
- 推导 softmax 归一化、上下文向量对编码器状态的梯度，以及缩放点积的方差论证；
- 计算小规模注意力权重、上下文向量与对齐熵，解释软/硬对齐的差别；
- 对比 RNN 注意力的每步 $\mathcal{O}(T)$ 与 Transformer 自注意力的 $\mathcal{O}(T^2)$ 总量、顺序深度、内存与并行性；
- 说明 Transformer 的 Q/K/V 注意力如何一般化查询—键匹配，并划清与 Transformer 内部块/SSM 的边界；
- 辨认“注意力权重等于解释”“注意力等于词对齐”“Transformer 只是注意力”等误区。

先修见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder)、[RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) 与 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)；softmax 与交叉熵见 [最大熵与 softmax](unit:fnd.math.information.maxent-softmax)，向量内积见 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)。本页属于 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)，Transformer 的查询—键—值与多头细节见 [注意力机制](topic:core.arch.attention) 与 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)，状态空间模型见 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)。

## 先修、直觉与适用边界

**先修检查。** 你应熟悉：编码器—解码器的条件分布与教师强制（上一单元）；softmax 的定义与数值稳定实现；矩阵乘法的维度；导数的链式法则。若对“为什么注意力权重是行和为 1、为什么上下文是编码器状态的凸组合”还不清楚，从下面的定义可以重新建立。

**直觉图像。** 解码器在准备生成第 $t$ 个词时提出一个**查询**（query）：当前解码状态 $s_{t-1}$ 概括了“我已经写了什么、接下来需要什么信息”。编码器的每个位置 $j$ 提供一个**键**（key）和**值**（value）：键描述“我这里有什么”，值是该位置实际携带的表示。查询与每个键比较得到相似度分数 $e_{tj}$，经 softmax 转成归一化权重 $\alpha_{tj}$，再对值加权求和得到上下文 $c_t$。直观上，模型学会把注意力集中到当前相关的源位置：生成动词时看源句的动词，生成数字时看数字。**软对齐**就是这些权重的矩阵；因为它对所有位置加权求和而不是只选一个，所以对输入是可微的。

**直觉的边界。** （1）注意力权重是相对于同一步所有位置的归一化分配，不是绝对重要性；某个位置权重高，也可能是因为其他位置分数更低。（2）注意力不是显式的词对齐：源/目标长度不一定相同、可以多对多、顺序也未必单调；softmax 不包含“未对齐/null”符号。（3）注意力高权重不等于因果解释：已有研究报告注意力分布可在不改变预测的情况下被大幅扰动，或与语言学对齐不完全一致（[Jain & Wallace, 2019](source:attention-not-explanation-2019)；[Clark et al., 2019](source:bert-attention-2019)）。（4）注意力没有让 RNN 变成并行解码器：解码器状态 $s_{t-1}$ 仍来自上一步，生成仍是顺序的；它改变的是对编码器信息的访问方式。（5）上下文向量仍是固定维度 $d_h$ 的向量，注意力只是让内容随 $t$ 变化；它缓解瓶颈，不是无限记忆。

**适用边界。** 注意力最直接适用于条件生成（翻译、摘要、对话、语音识别）和需要“查询—记忆”接口的任务（阅读理解、记忆网络、检索增强思想）。当源序列极长时，全局注意力每步都要扫全部位置；局部注意力、稀疏注意力或线性注意力等变体会改变代价，但也改变可见范围与训练动态。若任务没有变长外部记忆、且逐位置对齐已知（如普通序列标注），注意力未必必要。

<figure class="theory-figure">
<svg viewBox="0 0 720 245" role="img" aria-labelledby="attn-title attn-desc" xmlns="http://www.w3.org/2000/svg">
<title id="attn-title">解码状态对编码器状态打分、softmax 加权并汇聚为动态上下文</title>
<desc id="attn-desc">左下为解码器状态 s_{t-1}，上方是三个编码器状态 h1、h2、h3；两者进入中间的打分与 softmax 模块得到权重 alpha_tj，再对三个 h 加权求和生成下方的动态上下文 c_t。图中标注每个解码步使用不同的权重分布，且权重行和为 1。</desc>
<defs><marker id="attn-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" fill="#152234">
<rect x="325" y="24" width="92" height="38" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="440" y="24" width="92" height="38" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="555" y="24" width="92" height="38" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="371" y="49" text-anchor="middle" font-size="14">h₁</text>
<text x="486" y="49" text-anchor="middle" font-size="14">h₂</text>
<text x="601" y="49" text-anchor="middle" font-size="14">h₃</text>
<rect x="25" y="92" width="125" height="50" rx="7" fill="#e3f1ec" stroke="#057465" stroke-width="1.5"/>
<text x="87" y="122" text-anchor="middle" font-size="14">s_{t-1}</text>
<rect x="275" y="92" width="250" height="52" rx="7" fill="#fff4e5" stroke="#c47b1a" stroke-width="1.5"/>
<text x="400" y="113" text-anchor="middle" font-size="13">e_tj = score(s_{t-1}, h_j)</text>
<text x="400" y="132" text-anchor="middle" font-size="13">α_tj = softmax_j(e_tj)</text>
<rect x="275" y="182" width="250" height="42" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="400" y="208" text-anchor="middle" font-size="14">c_t = Σ_j α_tj h_j（动态上下文）</text>
<path d="M152 117 H273" stroke="#586779" stroke-width="2" marker-end="url(#attn-arrow)"/>
<path d="M371 64 V90" stroke="#586779" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#attn-arrow)"/>
<path d="M486 64 V90" stroke="#586779" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#attn-arrow)"/>
<path d="M601 64 V90" stroke="#586779" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#attn-arrow)"/>
<path d="M400 146 V180" stroke="#c47b1a" stroke-width="2" marker-end="url(#attn-arrow)"/>
<text x="400" y="168" text-anchor="middle" font-size="11" fill="#c47b1a">α_t（每行和为 1）</text>
<text x="360" y="240" text-anchor="middle" font-size="12" fill="#057465">同一组 h_j，不同解码步得到不同权重：访问动态化；权重不是因果解释</text>
</g>
</svg>
<figcaption>

图 1：注意力的“查询—键—值”直觉。解码状态 $s_{t-1}$ 与每个编码器状态 $h_j$ 打分，softmax 归一化得到 $\alpha_{tj}$，再对 $h_j$ 加权求和得到动态上下文 $c_t$。Transformer 将这里的查询—键匹配一般化为可学习的 Q/K/V 缩放点积注意力。

</figcaption>
</figure>

## 定义、符号与假设

记编码器（可为双向 RNN/LSTM/GRU）在源位置 $j=1,\dots,T_x$ 的隐状态为 $h_j\in\mathbb{R}^{d_h}$；双向情形 $h_j=[\overrightarrow{h}_j;\overleftarrow{h}_j]$，维度为 $2d_h$（下文统一记 $d_h$）。记解码器在生成第 $t$ 个词前的状态为 $s_{t-1}\in\mathbb{R}^{d_s}$（Bahdanau 使用前一步状态打分；Luong 使用当前顶层状态 $h_t$）。记目标词 $y_t$、源句 $x$。

**定义（Bahdanau 加性注意力）。** 对每个源位置 $j$ 计算未归一化分数，经 softmax 得权重，再加权求和：

$$
e_{tj}=v_a^\top\tanh\bigl(W_a s_{t-1}+U_a h_j\bigr),\qquad
\alpha_{tj}=\frac{\exp(e_{tj})}{\sum_{k=1}^{T_x}\exp(e_{tk})},\qquad
c_t=\sum_{j=1}^{T_x}\alpha_{tj}h_j,
$$

其中 $W_a\in\mathbb{R}^{d_a\times d_s}$、$U_a\in\mathbb{R}^{d_a\times d_h}$、$v_a\in\mathbb{R}^{d_a}$。常用 $d_a=d_h$（或 $d_s$）。随后解码状态与输出为

$$
s_t=f_{\text{dec}}\bigl(s_{t-1},y_{t-1},c_t\bigr),\qquad
p_\theta(y_t\mid y_{<t},x)=\operatorname{softmax}\bigl(W_o[s_t;c_t]+b_o\bigr).
$$

Bahdanau 的原始解码器是带注意力的 RNN 解码器：$c_t$ 由 $s_{t-1}$ 对所有 $h_j$ 打分得到，$s_t$ 再以 $c_t$ 为输入更新。变体也有用 $s_t$ 打分的“先更新后注意”，实现中要固定约定。

**定义（Luong 全局注意力的乘性/点积打分）。** Luong 等使用解码器当前顶层状态 $h_t$ 与编码器状态 $\bar h_s$，定义三种打分：

$$
\operatorname{score}(h_t,\bar h_s)=
\begin{cases}
h_t^\top\bar h_s, & \text{dot（点积）},\\
h_t^\top W_a\bar h_s, & \text{general（一般双线性）},\\
v_a^\top\tanh\bigl(W_a[h_t;\bar h_s]\bigr), & \text{concat（拼接）},
\end{cases}
$$

其中 $W_a$ 的形状依分数形式而定（general 时为 $d_h\times d_h$；concat 时为 $d_a\times(d_h+d_h)$）。权重与上下文为 $\alpha_{t,s}=\operatorname{softmax}_s(\operatorname{score}(h_t,\bar h_s))$、$c_t=\sum_s\alpha_{t,s}\bar h_s$，之后通过

$$
\tilde h_t=\tanh\bigl(W_c[c_t;h_t]+b_c\bigr),\qquad
p_\theta(y_t\mid y_{<t},x)=\operatorname{softmax}\bigl(W_s\tilde h_t+b_s\bigr)
$$

产生输出。Luong 还提出**输入喂养（input feeding）**：把上一步的注意力上下文 $c_{t-1}$ 与已生成词一起输入解码器，使解码器知道之前的对齐决定；以及**局部注意力**（local attention）：每步只在一个窗口内计算权重（见下）。注意 dot/general 与 Bahdanau 的 concat 打分本质都是“查询—键匹配”，区别在于是否先做非线性投影、是否需要学参数。

**定义（软对齐、对齐矩阵与硬对齐）。** 把所有源位置与解码步的权重排成矩阵 $A\in\mathbb{R}^{T_y\times T_x}$，$A_{tj}=\alpha_{tj}$。每一行满足 $\sum_j A_{tj}=1$、$A_{tj}\ge0$；各列之和不要求为 1（同一源位置可被多步关注，也可能被忽略）。把每步的权重向量视为源位置上的分布，称为**软对齐**（soft alignment），对应上下文 $c_t=\sum_j\alpha_{tj}h_j$。**硬对齐**（hard alignment）每步只选择一个位置：

$$
\hat j_t=\arg\max_{j}\alpha_{tj},\qquad c_t=h_{\hat j_t},
$$

它把对齐当成离散潜变量，输出不可对 $\alpha$ 直接求导（通常需要 REINFORCE、直通估计或 Gumbel 技巧训练）。对齐的集中程度可用香农熵衡量：

$$
H(\alpha_t)=-\sum_{j=1}^{T_x}\alpha_{tj}\log\alpha_{tj}\in[0,\log T_x],
$$

熵越低越集中，越高越弥散（数值示例见手算部分）。

**定义（缩放点积注意力，Transformer 的一般化）。** 给定查询矩阵 $Q\in\mathbb{R}^{T_q\times d_k}$、键矩阵 $K\in\mathbb{R}^{T_k\times d_k}$、值矩阵 $V\in\mathbb{R}^{T_k\times d_v}$：

$$
\operatorname{Attention}(Q,K,V)
=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V,
$$

其中 softmax 按每一行归一化。与 Bahdanau/Luong 的对应是：行的索引对应查询（解码器步或自注意力位置），列的索引对应键/值（另一序列或同一序列位置）；$q_t^\top k_j/\sqrt{d_k}$ 取代手写的加性/双线性打分；$V$ 的行提供被加权的内容。**Transformer 把查询—键匹配一般化为可学习投影的 Q/K/V 缩放点积注意力**，但映射方向不是“Bahdanau 的公式改名”：Transformer 还移除了循环、加入自注意力/多头/位置编码/残差/层归一化，这些属于 [注意力机制](topic:core.arch.attention) 与 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)。

**假设。** （1）编码器状态 $h_1,\dots,h_{T_x}$ 已全部计算并可访问（双向编码器要求完整输入）；（2）每步源位置集合固定，权重在全部有效位置（排除填充）上归一化；（3）打分函数参数可学习且对 $\alpha$ 可微（软对齐）；（4）解码器以自回归方式顺序产生 $s_t$；（5）无显式对齐监督时，$\alpha$ 是隐变量，只由生成损失间接训练。

## 推导：归一化、梯度与缩放

### 1. Softmax 的归一化与 Jacobian

对分数向量 $e_t=(e_{t1},\dots,e_{tT_x})$，$\alpha_{tj}=\exp(e_{tj})/\sum_k\exp(e_{tk})$ 显然满足 $\alpha_{tj}>0$、$\sum_j\alpha_{tj}=1$，且对任意常数平移 $e_{tj}\leftarrow e_{tj}+c$ 不变（这是数值稳定实现中“减去最大值”的依据）。

对分数求导：

$$
\frac{\partial\alpha_{ti}}{\partial e_{tj}}
=\alpha_{ti}\bigl(\delta_{ij}-\alpha_{tj}\bigr),
$$

其中 $\delta_{ij}$ 是 Kronecker delta。因此同一行内分数之间通过 $- \alpha_{ti}\alpha_{tj}$ 竞争：提高某个位置的分数会分走其他位置的权重；对角项为正，保证“提高自己的分数提高自己的权重”。这也是 softmax 在强分数下会趋于 one-hot（饱和）、在分数接近时趋于均匀（弥散）的原因。

### 2. 上下文向量及其梯度

由 $c_t=\sum_j\alpha_{tj}h_j$：

$$
\frac{\partial c_t}{\partial h_j}=\alpha_{tj}I,\qquad
\frac{\partial c_t}{\partial\alpha_{tj}}=h_j .
$$

对编码器状态 $h_j$ 的梯度直接乘 $\alpha_{tj}$：注意力权重大的位置得到更强梯度；权重小的位置梯度弱（但不是严格为零，除非下溢）。结合 softmax Jacobian，上下文对分数的梯度为

$$
\frac{\partial c_t}{\partial e_{tk}}
=\sum_j h_j\frac{\partial\alpha_{tj}}{\partial e_{tk}}
=\alpha_{tk}\bigl(h_k-c_t\bigr).
$$

这个式子很直观：**提高位置 $k$ 的分数、进而提高其权重，会让上下文朝 $h_k$ 移动，移动方向是 $h_k-c_t$（残差方向）**。对加性打分 $e_{tj}=v_a^\top\tanh(W_a s_{t-1}+U_a h_j)$，其梯度经由 $W_a,U_a,v_a$ 流到编码器状态与解码器状态：令 $z_{tj}=\tanh(W_a s_{t-1}+U_a h_j)$，则

$$
\frac{\partial e_{tj}}{\partial v_a}=z_{tj},\qquad
\frac{\partial e_{tj}}{\partial h_j}=U_a^\top\operatorname{diag}(1-z_{tj}^2)\,v_a .
$$

注意 $\tanh$ 饱和时 $\operatorname{diag}(1-z^2)$ 会压小这个梯度；在实际训练中，$U_a h_j$ 可以对所有 $j$ 预计算一次，避免每步重复大矩阵乘。

### 3. 动态上下文为何缓解定长瓶颈

定长编码器把全部信息压进 $c$；注意力则让第 $t$ 步的上下文是编码器状态的凸组合：

$$
c_t\in\operatorname{conv}\{h_1,\dots,h_{T_x}\}.
$$

虽然 $c_t$ 仍是 $d_h$ 维向量，但它的内容随 $t$ 和 $s_{t-1}$ 变化：解码器可以根据当前生成位置选择性地“读”源序列的不同部分。它带来的收益体现在三方面：（1）**访问**：每步能直接取得任意源位置的表示，减少了单向量必须承载全部细节的压力；（2）**梯度**：编码器每个状态通过与 $\alpha_{tj}$ 相关的路径得到直接的梯度信号，不再只经过末态 $h_{T_x}$；（3）**可观测性**：$\alpha_{tj}$ 形成对齐矩阵，可作为诊断/可视化工具（但不是因果解释）。

需要强调其边界：$c_t$ 的维度仍然固定，注意力只是把“读什么”变成动态选择；编码器本身若没有足够的上下文表示、或注意力权重弥散/错位，性能仍会受限。把注意力画成热图看到“对角线对齐”并不能证明模型内部推理机制就是人类对齐，也不能证明那些位置是因果必要的（见误区部分）。

### 4. 缩放点积的方差推导

设查询向量 $q\in\mathbb{R}^{d_k}$、键向量 $k\in\mathbb{R}^{d_k}$ 的各分量独立同分布，均值 $\mathbb{E}[q_i]=\mathbb{E}[k_i]=0$、方差 $\operatorname{Var}(q_i)=\operatorname{Var}(k_i)=1$。则

$$
\mathbb{E}[q^\top k]=\sum_{i=1}^{d_k}\mathbb{E}[q_i]\mathbb{E}[k_i]=0,
$$

且

$$
\mathbb{E}\bigl[(q^\top k)^2\bigr]
=\sum_{i=1}^{d_k}\sum_{j=1}^{d_k}\mathbb{E}[q_iq_j]\mathbb{E}[k_ik_j]
=\sum_{i=1}^{d_k}\mathbb{E}[q_i^2]\mathbb{E}[k_i^2]
=\sum_{i=1}^{d_k}1\cdot1=d_k,
$$

其中用了分量独立与零均值。因此 $\operatorname{Var}(q^\top k)=d_k$，其标准差为 $\sqrt{d_k}$。当 $d_k$ 很大时，未缩放的 logits 幅度随 $\sqrt{d_k}$ 增长，softmax 容易饱和（方差大导致极端值）或数值范围大，梯度变小；除以 $\sqrt{d_k}$ 使缩放后点积的方差回到 $1$。这是**启发式方差论证**：真实 Q/K 是学出来的、分量未必独立同分布，实际分布可能偏离；但它解释了为什么缩放因子是 $\sqrt{d_k}$ 而不是 $d_k$ 或常数，也提醒不同头维度/投影后初始化会影响饱和程度。

### 5. 硬对齐与软对齐的梯度

软对齐中 $c_t=\sum_j\alpha_{tj}h_j$ 对 $\alpha$ 可微，生成损失可直接通过 $c_t$ 训练打分函数；代价是上下文可能混合多个位置的表示（弥散时不够精确）。硬对齐中 $\hat j_t=\arg\max_j\alpha_{tj}$ 是分段常数函数，几乎处处梯度为零，且选择不可微；常见训练方式有：

- **REINFORCE / 策略梯度**：把位置选择视为离散动作，用奖励（如似然/指标）加 baseline 估计梯度，方差较大；
- **直通估计（straight-through）**：前向用硬选择，反向用软 softmax 的梯度近似；
- **Gumbel-Softmax 松弛**：用带温度的采样近似离散选择，再退火。

硬对齐的优点是上下文只来自一个位置、更“尖锐”，在某些离散潜变量模型或可解释性场景有吸引力；缺点是训练不稳定、需要对离散潜变量建模。**不能简单说硬对齐一定更准**：软对齐在翻译/摘要中通常更易训练且效果强；硬对齐也可能选错位置且无法通过软梯度纠错。

## 算法、流程与复杂度

### RNN 注意力解码一步的伪代码

```text
输入: 编码器状态 H = [h_1;...;h_Tx] (形状 Tx×dh), 解码状态 s_{t-1}, 查询 q_t（Bahdanau 取 s_{t-1}；Luong dot/general 取 h_t）,
      打分参数 (W_a, U_a, v_a) 或 (W_a 等), 上一步词 y_{t-1}
1. 若为加性: z_j ← tanh(W_a q_t + U_a h_j)   for j=1..Tx
   e_j ← v_a^T z_j                               # 可用并行矩阵化
   若为点积: e_j ← q_t^T h_j
   若为一般: e_j ← q_t^T W_a h_j
2. 掩码: 对填充位置令 e_j ← -∞                  # 保证 softmax 权重为 0
3. α ← softmax(e)                                # 向量长度 Tx, 行和为 1
4. c_t ← Σ_j α_j h_j                             # 形状 dh
5. s_t ← f_dec(s_{t-1}, y_{t-1}, c_t)
6. 计算输出分布 p(y_t|·)=softmax(W_o [s_t; c_t] + b_o)
输出: α (Tx), c_t (dh), s_t, p(y_t|·)

# 缩放点积注意力（一个头）
输入: Q (Tq×dk), K (Tk×dk), V (Tk×dv)
1. S ← Q K^T / sqrt(dk)          # 形状 Tq×Tk
2. A ← row_softmax(S + mask)      # 每行归一化
3. O ← A V                        # 形状 Tq×dv
输出: O, A
```

### 复杂度与并行性

设源长度 $T_x$、目标长度 $T_y$、隐维/模型维度 $d$、局部注意力窗口 $w$、Transformer 序列长度 $T$、每头维度 $d_k$。

- **全局点积/乘性注意力（RNN 解码器）**：每一步对所有 $T_x$ 个编码器状态算分数（点积 $\mathcal{O}(T_xd)$，一般双线性若无预投影为 $\mathcal{O}(T_xd^2)$，可把 $W_a h_j$ 预计算一次为 $\mathcal{O}(T_xd^2)$）、softmax $\mathcal{O}(T_x)$、上下文加权和 $\mathcal{O}(T_xd)$；解码器 RNN 一步 $\mathcal{O}(d^2)$。总计 $\mathcal{O}(T_y(T_xd+d^2))$；推理时空间 $\mathcal{O}(T_xd)$ 存编码器状态，每步注意力权重 $\mathcal{O}(T_x)$ 可即算即用；训练反向传播需保存每步权重与上下文，额外内存为 $\mathcal{O}(T_yT_x+T_yd)$（重算可换取更低内存）。**关键：$T_y$ 步仍是顺序的**（$s_t$ 依赖 $s_{t-1}$）。
- **加性注意力**：预计算 $U_a h_j$ 后每步 $\mathcal{O}(T_x(d_a+d))$，总 $\mathcal{O}(T_yT_x(d_a+d))$；若 $d_a\sim d$，与点积同阶但常数更大（tanh 逐元素、$v^\top$ 投影），且 $U_a h_j$ 的预计算占用 $\mathcal{O}(T_xd_ad)$ 时间与 $\mathcal{O}(T_xd_a)$ 内存；若计入每步查询投影与解码器 RNN，还需加上 $\mathcal{O}(T_y(d_ad_s+d^2))$ 项。
- **局部注意力（Luong）**：每步只对窗口 $[p_t-D,p_t+D]$（大小 $w=2D+1$）计算权重，打分/上下文代价 $\mathcal{O}(wd)$ 每步、总 $\mathcal{O}(T_ywd)$，仍是顺序解码；需要确定对齐中心 $p_t$（可按位置/单调规则设定，或通过学习预测，例如 $p_t=T_x\sigma(v_p^\top\tanh(W_p h_t))$），并可在窗口内乘 Gaussian 权重或以硬窗口方式归一化。窗口减小会漏掉远处依赖，且中心预测错误会直接导致错位。
- **Transformer 自注意力（一层、单头）**：$QK^\top$ 计算 $\mathcal{O}(T^2d_k)$，softmax $\mathcal{O}(T^2)$，$AV$ 为 $\mathcal{O}(T^2d_v)$，总计 $\mathcal{O}(T^2(d_k+d_v))$；多头 $H$ 常保持 $Hd_k=d$，开销按 $d$ 计为 $\mathcal{O}(T^2d)$；投影 $\mathcal{O}(Td^2)$ 可能在小 $T$ 时占主导。空间需存 $T\times T$ 的分数/权重矩阵（每头 $\mathcal{O}(T^2)$），或使用分块重算降低显存（FlashAttention 类算法精确计算注意力但减少 HBM 读写，显存降到 $\mathcal{O}(T)$ 级别，计算仍为 $\mathcal{O}(T^2)$，见 [Dao et al., 2022](source:flash-2022)，NeurIPS 2022，同行评议）。
- **Transformer 编码器—解码器一层**：编码器自注意力 $\mathcal{O}(T_x^2d)$、解码器带因果掩码的自注意力 $\mathcal{O}(T_y^2d)$、交叉注意力 $\mathcal{O}(T_xT_yd)$（$Q$ 来自解码器 $T_y$ 行、$K/V$ 来自编码器 $T_x$ 列），合计 $\mathcal{O}((T_x^2+T_y^2+T_xT_y)d)$。所有位置的注意力在同一层内可以并行计算，训练时不需要逐步等 $s_{t-1}$（但解码器自注意力需因果掩码保证不看未来）；推断时仍逐 token 生成，可用 KV 缓存使每步对历史的注意力为 $\mathcal{O}(Td)$，但时间维仍串行。

**对“RNN 每步 $\mathcal{O}(T)$ 与 Transformer 总 $\mathcal{O}(T^2)$”的精确表述。** 当 $T_x=T_y=T$ 时，RNN 全局注意力每步 $\mathcal{O}(T)$、共 $T$ 步，**总工作量也是 $\mathcal{O}(T^2)$**，并非渐近上比 Transformer 少一个数量级；Transformer 的一层自注意力同样在长度 $T$ 上做 $T^2$ 对匹配，总工作量 $\mathcal{O}(T^2d)$。真正的差别在于：

1. **并行深度**：RNN 每一步必须等上一步，时间维深度 $\mathcal{O}(T)$；Transformer 在训练时把 $T$ 个查询位置并行，层内深度为常数（跨层为层数），GPU 利用率高。
2. **每步/总量结构**：RNN 的 $\mathcal{O}(T)$ 是“每个解码步对编码器的一次访问”，Transformer 的 $\mathcal{O}(T^2)$ 是“长度为 $T$ 的序列自注意力的一层总量”；交叉注意力则是 $T_xT_y$，与 RNN 注意力的总访问次数同阶。
3. **内存**：RNN 注意力只需存 $T_x$ 个状态和每步权重；Transformer 朴素实现要存 $T^2$ 的注意力矩阵（每头），长序列内存压力大（FlashAttention 变体针对性优化）。
4. **递归开销**：RNN 除注意力外还有循环矩阵乘与顺序状态更新；Transformer 仍有投影/FFN 计算（详细块结构见 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)）。
5. **推理**：Transformer 解码有 KV 缓存后每步对历史 $\mathcal{O}(T)$，但每步仍需生成；RNN 每步状态固定 $\mathcal{O}(1)$ 大小（不含注意力），长上下文时内存有优势。

因此，**“Transformer 比 RNN 快”不是来自更低的渐近复杂度，而是来自硬件并行、较短的跨位置路径与训练批量化；代价是二次内存/计算和更长上下文下的成本。** 准确比较必须说明是训练还是推理、是否计入注意力矩阵/缓存、序列长度与头数。

| 方法 | 每步访问/打分 | 总计算（近似） | 顺序深度 | 额外内存 | 典型适用 |
| --- | --- | --- | --- | --- | --- |
| RNN 全局点积注意力 | $\mathcal{O}(T_xd)$ | $\mathcal{O}(T_y(T_xd+d^2))$ | $\mathcal{O}(T_y)$ | 推理 $\mathcal{O}(T_xd)$；训练 $\mathcal{O}(T_yT_x)$ | 中等长度、需要流式/小批量 |
| RNN 加性注意力 | $\mathcal{O}(T_x(d_a+d))$ | 同阶，常数更大 | $\mathcal{O}(T_y)$ | 预计算 $\mathcal{O}(T_xd_a)$ | 源表示与查询维度不同、需非线性匹配 |
| RNN 局部注意力（窗口 $w$） | $\mathcal{O}(wd)$ | $\mathcal{O}(T_ywd)$ | $\mathcal{O}(T_y)$ | $\mathcal{O}(T_xd)$ | 长源句、可接受窗口/对齐中心误差 |
| Transformer 自注意力（一层单头） | 全对全 $\mathcal{O}(T^2)$ 总 | $\mathcal{O}(T^2(d_k+d_v))$ | 层内 $\mathcal{O}(1)$ | 朴素 $\mathcal{O}(T^2)$/头 | 训练并行、长程交互、硬件充足 |
| Transformer 交叉注意力（一层单头） | $T_y\times T_x$ | $\mathcal{O}(T_xT_yd)$ | 层内 $\mathcal{O}(1)$ | $\mathcal{O}(T_xT_y)$ | 编码器—解码器结构、机器翻译等 |

## 手算示例：注意力权重、上下文与对齐矩阵

### 例 1：点积注意力

下面按 Bahdanau 风格取查询 $q_t=s_{t-1}$；Luong 的 dot/general 打分在解码步使用当前顶层状态 $h_t$ 作为查询。取 $T_x=3$、$d_h=2$，编码器状态

$$
h_1=\begin{pmatrix}1\\0\end{pmatrix},\quad
h_2=\begin{pmatrix}0\\1\end{pmatrix},\quad
h_3=\begin{pmatrix}1\\1\end{pmatrix},\quad
s_{t-1}=\begin{pmatrix}1\\0\end{pmatrix}.
$$

点积分数 $e_j=s^\top h_j$ 为 $[1,0,1]$。指数值与归一化：

| $j$ | $h_j$ | $e_j$ | $e^{e_j}$ | $\alpha_j$ | $\alpha_j h_j$ |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | $(1,0)$ | 1 | 2.7183 | 0.4223 | $(0.4223,0)$ |
| 2 | $(0,1)$ | 0 | 1.0000 | 0.1554 | $(0,0.1554)$ |
| 3 | $(1,1)$ | 1 | 2.7183 | 0.4223 | $(0.4223,0.4223)$ |
| 合计 | — | — | 6.4366 | 1.0000 | $(0.8446,0.5777)$ |

所以 $c_t=(0.8446,0.5777)$。权重向位置 1、3 倾斜且二者并列，位置 2 权重最小；上下文是三个状态的凸组合。熵为

$$
H(\alpha_t)=-\sum_j\alpha_j\log\alpha_j
\approx-(2\cdot0.4223\ln0.4223+0.1554\ln0.1554)
\approx1.0174\ \text{nats},
$$

而最大值 $\ln 3\approx1.0986$，归一化熵约 $0.926$，说明分布较弥散（因为有并列高分）。

### 例 2：加性注意力（tanh 压缩分数差）

仍用上述 $h_j$，取 $s_{t-1}=(1,0)$，并设

$$
W_a=\begin{pmatrix}1&0\\0&0.5\end{pmatrix},\quad U_a=I_2,\quad v_a=\begin{pmatrix}1\\0\end{pmatrix},
$$

于是 $W_a s_{t-1}=(1,0)$，$W_a s_{t-1}+U_a h_j=(1+h_{j1},h_{j2})$，且 $e_j=v_a^\top\tanh(\cdot)=\tanh(1+h_{j1})$。因此

$$
e=[\tanh 2,\ \tanh 1,\ \tanh 2]=[0.9640,\ 0.7616,\ 0.9640].
$$

指数值 $[2.6222,2.1417,2.6222]$，和 $7.3862$，权重

$$
\alpha=[0.3550,\ 0.2900,\ 0.3550],\qquad
c_t=0.3550(1,0)+0.2900(0,1)+0.3550(1,1)=(0.7100,0.6450).
$$

熵 $H\approx1.0943$（归一化 $0.996$），比点积例子更弥散。原因是 $\tanh$ 对较大的输入饱和，把 $e_1=e_3=0.9640$ 与 $e_2=0.7616$ 的差距压小了；点积例子分数差为 1，而加性经过 $\tanh$ 后差只有约 $0.2024$。这说明**打分函数的非线性与参数尺度会显著影响注意力锐度**；若在加性分数前放大 $v_a$ 或使用可学习的温度，可以改变这一行为。

### 例 3：两行对齐矩阵与逐列非归一化

假设第 1 行权重为上例点积结果 $\alpha_1=[0.4223,0.1554,0.4223]$；第 2 行的分数为 $[0,1,2]$，则

$$
e^0=1,\quad e^1=2.7183,\quad e^2=7.3891,\quad \text{和}=11.1073,
$$

$$
\alpha_2=[0.0900,\ 0.2447,\ 0.6652].
$$

对齐矩阵为

| 解码步 | 源位置 1 | 源位置 2 | 源位置 3 | 行和 |
| --- | ---: | ---: | ---: | ---: |
| $t=1$ | 0.4223 | 0.1554 | 0.4223 | 1 |
| $t=2$ | 0.0900 | 0.2447 | 0.6652 | 1 |
| 列和 | 0.5123 | 0.4001 | 1.0876 | 2 |

可见**行和为 1，但列和不为 1**：第 3 个源位置被两步合计关注 1.0876（可以超过 1，因为同一位置可在多个解码步被重复关注），位置 2 只得到 0.4001。这正是注意力矩阵与“置换矩阵/双随机对齐”的区别：它允许一对多、多对一与重复访问。第 2 行熵 $H\approx0.8324$，比第 1 行更集中。

### 例 4：软对齐 vs 硬对齐

在例 1 中，第 1 行硬对齐取 $\hat j=\arg\max_j\alpha_{1j}$；位置 1 与 3 并列，若 tie-break 选位置 1，则 $c_t=h_1=(1,0)$；若选位置 3，则 $c_t=h_3=(1,1)$。软对齐给出 $(0.8446,0.5777)$，介于两者之间。硬对齐的结果不连续、不可对权重求导，且并列时结果依赖实现细节；软对齐输出连续、可训练，但会混合多个位置。这个例子也说明了为什么“权重最大位置”在并列/弥散时不一定稳定可解释。

### 例 5：缩放因子为何取键维度的平方根

按上面的独立同分布假设，若 $d_k=64$，则未缩放点积的标准差约为 $\sqrt{64}=8$，logits 可能落在 $\pm 16$ 甚至更大，softmax 会高度饱和到接近 one-hot；除以 $\sqrt{64}=8$ 后标准差回到约 1，logits 的典型范围更适合稳定 softmax。若 $d_k=1$，缩放因子为 1，不需要额外缩小。注意真实训练中 Q/K 的统计并不严格满足假设，头维度、初始化与层归一化都会影响实际方差，这个推导给出的是设计动机与尺度直觉，而不是精确保证。

## 对比与变体：打分函数、全局/局部与注意力谱系

| 打分函数 | 公式 | 可学习参数 | 每步打分代价（预计算后） | 特点与适用 |
| --- | --- | --- | --- | --- |
| 加性（Bahdanau concat） | $v_a^\top\tanh(W_a s+U_a h_j)$ | $W_a,U_a,v_a$ | $\mathcal{O}(T_x(d_a+d_h))$ | 查询/键维度可不同；非线性表达强；常数较大 |
| 点积（Luong dot） | $s^\top h_j$ | 无评分参数 | $\mathcal{O}(T_xd)$ | 最快；要求同维；无额外匹配参数 |
| 一般双线性（Luong general） | $s^\top W_a h_j$ | $W_a$ | 预计算 $W_a h_j$ 后 $\mathcal{O}(T_xd)$ | 可学习跨维匹配；预计算占 $\mathcal{O}(T_xd^2)$ |
| 拼接加性（Luong concat） | $v_a^\top\tanh(W_a[s;h_j])$ | $W_a,v_a$ | 同加性 | 与 Bahdanau 形式相近；参数更多 |
| 缩放点积（Transformer） | $q^\top k/\sqrt{d_k}$ 后按行 softmax | 投影 $W_Q,W_K,W_V$ | 投影 $\mathcal{O}(Td^2)$，整体 $\mathcal{O}(T^2d_k)$ | 可并行、头维度可控、需缩放稳定 |

**全局 vs 局部注意力（Luong）。**

| 类型 | 每步可见范围 | 复杂度 | 优点 | 限制 |
| --- | --- | --- | --- | --- |
| 全局注意力 | 全部 $T_x$ 个位置 | $\mathcal{O}(T_yT_xd)$ | 简单、无窗口超参、可见长程 | 长源句每步代价高；易受无关位置干扰 |
| 局部注意力（窗口 $w$） | 预测位置附近的 $w$ 个位置 | $\mathcal{O}(T_ywd)$ | 降低代价、鼓励局部对齐 | 需预测对齐中心；可能漏掉非局部依赖；中心误差会传播 |
| 局部-Gaussian 中心 | 窗口内按高斯权重加权 | 同局部 | 连续可微、中心预测可联合训练 | 需调窗口/方差；仍限制可见范围 |
| 局部硬窗口 | 窗口内归一化/硬截断 | 同局部，常数更低 | 更尖锐、可见范围明确 | 训练目标/中心误差敏感；硬截断本身不改变可见范围外的梯度缺失 |

注意局部注意力与 Transformer 的稀疏/滑动窗口注意力不是同一机制：局部注意力是 RNN 解码器中人为限制每次看源句的一段，而稀疏注意力通常指在自注意力矩阵上限制连接模式（相关架构见 [注意力机制](topic:core.arch.attention)）。上表只为对比 RNN 注意力的全局/局部变体。

**软对齐 vs 硬对齐。**

| 维度 | 软对齐 | 硬对齐 |
| --- | --- | --- |
| 上下文 | $c_t=\sum_j\alpha_{tj}h_j$（凸组合） | $c_t=h_{\hat j_t}$（单点） |
| 可微性 | 对 $\alpha$ 与打分参数可微 | 离散 argmax，几乎处处不可微 |
| 训练 | 端到端反向传播 | REINFORCE/直通/Gumbel 等，方差较大 |
| 表达 | 可混合多个位置；弥散时模糊 | 尖锐、单点；可能错选且难纠错 |
| 解释性 | 权重矩阵可画热图但不等同因果解释 | 选择结果更像对齐，但仍可能错位 |
| 常见场景 | 翻译、摘要、视觉注意力等主流 NMT | 离散潜变量/结构化对齐研究、少监督场景 |

**从 RNN 注意力到 Transformer 注意力的谱系。**

| 维度 | Bahdanau/Luong RNN 注意力 | Transformer 自注意力/交叉注意力 |
| --- | --- | --- |
| 查询来源 | 解码器当前/上一步隐状态（顺序） | 所有位置（自注意力）或解码器全部位置（交叉注意力），可并行 |
| 键/值 | 编码器隐状态（同一向量兼任） | 通过 $W_K,W_V$ 分别投影；可由同一序列或编码器 |
| 打分 | 加性 MLP 或点积/双线性 | 缩放点积 $q^\top k/\sqrt{d_k}$，多头拼接 |
| 位置信息 | 由 RNN 顺序隐式提供 | 需要显式位置编码/掩码（见架构单元） |
| 训练并行 | 解码时间步串行 | 训练时位置维并行，推断仍自回归 |
| 复杂度 | 总 $\mathcal{O}(T_yT_xd)$ 访问，顺序深度 $\mathcal{O}(T_y)$ | 自注意力层 $\mathcal{O}(T^2d)$，层内并行，内存 $\mathcal{O}(T^2)$/头（朴素） |
| 结构组件 | 作为 RNN 解码器的附加模块 | 注意力 + FFN + 残差 + 层归一化 + 位置编码 + 多头（见其他单元） |

**为什么选择 A 而不是 B？** 小到中等规模、需要流式或低延迟、源序列较短的 RNN 系统，加性注意力（维度不同/匹配需要非线性）或点积/一般注意力（同维、速度优先）都可行；局部注意力适合源句很长且对齐近似单调的任务，但会牺牲全局可见性。当训练需要大规模并行、数据量大、长程交互复杂时，Transformer 的自注意力更合适，但要付出二次内存/计算与位置建模的代价；状态空间/线性注意力路线则尝试在保持并行训练的同时降低长序列成本（见前沿）。

## 成立条件、误区与反例

1. **误区：“注意力权重就是模型解释/因果重要性。”** 注意力是每行归一化的相对分数，模型可以构造不同的权重分布而保持相近预测；对抗性注意力实验表明某些预测下注意力可被大幅扰动（[Jain & Wallace, 2019](source:attention-not-explanation-2019)，NAACL 2019）。BERT 的注意力图可显示句法/共指模式，但不能单向推出因果机制（[Clark et al., 2019](source:bert-attention-2019)，BlackboxNLP 2019）。正确用法是把 $\alpha$ 当作诊断信号之一，并结合上下文向量、消融、对抗/反事实检验与指标分析。

2. **误区：“软对齐等价于统计机器翻译的词对齐。”** SMT 对齐通常有显式约束与对齐工具，且源/目标短语一一/多对多关系由对齐模型定义（[koehn-smt](source:koehn-smt)）；注意力矩阵行和为 1、列和自由，无 null 对齐，允许非单调和重复关注；它由生成似然间接学习，可能把语法功能词分散到多个位置。两者相关但不等价，不应把注意力热图直接当作“翻译词典”。

3. **误区：“注意力完全解决了长程依赖与固定瓶颈。”** 注意力让解码器每步访问所有编码器状态，但（a）编码器自身仍是 RNN/顺序模型，状态容量与梯度路径仍受限；（b）softmax 可能弥散，或分数饱和导致梯度消失；（c）上下文 $c_t$ 仍是固定维度向量；（d）在每个解码步都要扫全部源位置，长序列代价高。后续 Transformer 解决了部分并行性问题，但引入了二次复杂度与长上下文的内存瓶颈。正确表述是“注意力缓解了定长上下文瓶颈并改变了访问与梯度结构”，不是“消灭了长程问题”。

4. **误区：“Transformer 的自注意力比 RNN 注意力的总复杂度和，所以总是更快。”** 如复杂性一节所示，等长时 RNN 全局注意力总访问也是 $\mathcal{O}(T^2)$，Transformer 自注意力一层也是 $\mathcal{O}(T^2d)$；差距来自并行深度、硬件利用与每步/总量分解。Transformer 朴素实现还要存 $T^2$ 注意力矩阵，长序列可能比 RNN 状态 $\mathcal{O}(Td)$ 更耗内存；推理时 Transformer 还需 KV 缓存。比较必须给出场景（训练/推理、长度、批量、是否融合/重算、是否计入 FFN/投影）。

5. **误区：“缩放点积的 $\sqrt{d_k}$ 是可有可无的常数。”** 方差推导显示未缩放点积的 logits 标准差随 $\sqrt{d_k}$ 增长，大 $d_k$ 下 softmax 易饱和、梯度变小、数值范围变大。即使实际 Q/K 分布不满足 i.i.d. 假设、缩放不是万能保证，它仍是稳定训练的重要默认；去掉缩放通常在较大头维度下变差。

6. **误区：“注意力矩阵对角线越清晰，翻译/生成就一定越好。”** 合理的对齐可能是多对多、非单调或分散的（例如语序差异大的语言对，或需要组合多个词义）；高熵不必然是坏，低熵也不必然是准确对齐。注意力更尖锐可能来自分数尺度更大（如未缩放/温度变化）而不是模型学到了更好的对齐。应结合多任务指标、长度分层与错误分析。

7. **误区：“Transformer 就是 Bahdanau 注意力的改名。”** Transformer 把查询—键匹配一般化为可学习的 Q/K/V 缩放点积注意力，并同时采用自注意力、多头、位置编码、残差、层归一化与前馈块；Bahdanau 注意力是“RNN 解码器 + 对编码器状态的加性打分”。说“Transformer 把查询—键匹配一般化”是准确的；说“只是把加性换成点积”会忽略架构与训练机制的差别（内部块见 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)）。

8. **误区：“硬对齐一定比软对齐准确/可解释。”** 硬对齐确实只选一个位置、更接近离散对齐，但训练依赖高方差策略梯度或近似梯度；一旦选错，离散选择会让梯度更稀疏。软对齐是平滑期望，通常更易优化；它在弥散时混合位置，但不代表必然更差。选择应基于任务、监督与训练稳定性。

9. **边界：“注意力可以替代 RNN/卷积/位置编码。”** 自注意力本身是置换等变的：没有位置编码/因果掩码，纯自注意力无法区分词序；没有逐位置 FFN/非线性/残差，表达能力也受限。Transformer 的块结构是多个组件协同的结果，不能把整个模型归约为“注意力”（详见架构单元）。

## 前沿与开放问题

注意力与状态空间/线性递归在 2024 年后形成新的对偶关系，但注意力的对齐、复杂度与可解释性问题仍在：

- **状态空间对偶与线性时间注意力**：Mamba-2（ICML 2024）提出结构化状态空间对偶（SSD），把注意力与状态空间模型统一在同一数学框架下，并给出线性时间的块并行算法（[Dao & Gu, 2024](source:mamba2-2024)，ICML 2024，同行评议）。它从另一方向回应本单元的复杂度问题：不是让所有 $T^2$ 对都显式计算，而是用结构化状态形式实现可并行的长序列建模；代价是状态容量与表达形式受到结构约束。更早的线性注意力（[Katharopoulos et al., 2020](source:linear-attn-2020)，ICML 2020，同行评议）用核特征映射把 softmax 注意力变成可递推的线性状态，提供了“线性注意力 vs 标准注意力”的直接对照。
- **长上下文混合架构**：Jamba 将 Transformer 注意力层与 Mamba 层交错（[Lieber et al., 2024](source:jamba-2024)，arXiv 预印本），目标是在长上下文下平衡质量与内存/吞吐。这类工作说明实际系统的选择往往不是纯注意力或纯状态空间，而是层级的混合；预印本的规模、基准与训练细节仍需复现验证。
- **状态跟踪与表达力边界**：Merrill 等证明状态空间模型在状态跟踪任务上存在与 Transformer 类似的限制（[Merrill et al., 2024](source:illusion-state-ssm-2024)，ICML 2024，同行评议）。对本单元的含义是：把“每步查询全部位置”换成“递推状态”不会自动获得更强的跟踪能力；注意力的优势更多在于直接访问与训练并行，但理论与经验上的能力边界仍需具体刻画。
- **高效精确注意力**：FlashAttention 通过 IO 感知的分块/重算在精确计算 softmax 注意力的同时降低 GPU 显存访问，使长序列训练更可行（[Dao et al., 2022](source:flash-2022)，NeurIPS 2022，同行评议）；后续 2024 年的 FlashAttention-3（[Shah et al., 2024](source:flashattention-3)，arXiv 预印本）面向更低精度与异步硬件继续优化。它们不改变注意力的 $\mathcal{O}(T^2)$ 数学计算量，而是改变实际内存/带宽瓶颈；随附的预印本结论需结合硬件与实现评估。
- **对齐与可解释性**：注意力能否作为忠实解释仍受质疑（[attention-not-explanation-2019](source:attention-not-explanation-2019)）。现代大模型中，注意力头、检索/复制与对齐热图的关系更复杂；如何定义可验证的对齐、如何区分“权重高”与“模型实际使用”仍是开放问题。

开放问题包括：（1）线性注意力/SSM 在需要精确检索、复制和结构化对齐的任务上能否达到标准注意力的能力，理论上差在哪里？（2）如何设计既能并行、又有线性内存/时间的注意力变体而不牺牲长程检索精度？（3）注意力权重与模型因果机制之间是否存在可操作的定义与检验？（4）跨语言/长句对齐的注意力剖面如何评估，如何区分“对齐好”与“分数尺度/熵效应”？（5）混合架构中注意力层应放在哪、放多少层，是否存在可预测的缩放规律？这些问题仍在演化，阅读前沿时应标注预印本/同行评议、检查长度外推与基线，并区分数学可表达性与训练可学性。

## 自测与面试追问

以下为自测题（非企业真题），建议先独立推导再对照要点。

1. **概念/定义题：写出 Bahdanau 加性注意力与 Luong 点积注意力的公式；说明两者在查询状态、打分函数与输出投影上的主要差别。**  
   要点：Bahdanau 用 $s_{t-1}$ 与 $h_j$ 经 $v_a^\top\tanh(W_a s_{t-1}+U_a h_j)$ 打分，softmax 后 $c_t=\sum\alpha h_j$，再更新 $s_t$ 并用 $[s_t;c_t]$ 输出；Luong 用当前 $h_t$ 与 $\bar h_s$，打分可为 dot $h_t^\top\bar h_s$、general $h_t^\top W_a\bar h_s$ 或 concat 加性，得到 $c_t$ 后经过 $\tilde h_t=\tanh(W_c[c_t;h_t])$ 输出；此外 Luong 有全局/局部与 input feeding。加性有非线性与更多参数，点积更快但需同维，缩放点积用于稳定大方差。

2. **推导/计算题：给定 $h_1=(1,0)$、$h_2=(0,1)$、$h_3=(1,1)$、查询 $s=(1,0)$，用点积打分求 $\alpha$、上下文 $c$ 与熵；若把分数整体乘以 2 再做 softmax，权重会如何变化？**  
   要点：分数 $[1,0,1]$，$\alpha=[0.4223,0.1554,0.4223]$，$c=(0.8446,0.5777)$，$H\approx1.017$；分数乘 2 后为 $[2,0,2]$，指数值 $[7.3891,1,7.3891]$，和 $15.7781$，归一化 $\alpha\approx[0.4683,0.0634,0.4683]$，上下文约 $(0.9366,0.5317)$，熵降到约 $0.885$。相对排序不变（位置 1、3 仍并列），但分布更尖锐；这说明温度/分数缩放会改变注意力锐度，却不改变相对得分顺序。缩放分数本身不会改变单调性，但会改变 softmax 的饱和程度。

3. **推导题：证明当 $q,k$ 各分量独立零均值单位方差时 $\operatorname{Var}(q^\top k)=d_k$，并解释缩放点积中 $\sqrt{d_k}$ 的作用与这个证明的局限。**  
   要点：两两交叉项因零均值/独立消失，只剩对角 $\sum_i E[q_i^2]E[k_i^2]=d_k$；因此标准差 $\sqrt{d_k}$，除以 $\sqrt{d_k}$ 使 logits 方差回到 1，避免 softmax 饱和；局限是真实 Q/K 未必 iid、零均值/单位方差，且后续投影/归一化会改变尺度，故这是设计动机不是精确保证。

4. **比较/复杂度题：有人说“Transformer 自注意力是 $\mathcal{O}(T^2)$，RNN 注意力每步 $\mathcal{O}(T)$，所以 Transformer 更慢”。请精确纠正并比较两者的工作量、顺序深度与内存。**  
   要点：等长 $T$ 时 RNN 注意力每步 $O(T)$、共 $T$ 步，总工作量也是 $O(T^2)$（按特征维为 $O(T^2d)$）；Transformer 一层自注意力同样 $O(T^2d)$，但所有查询位置可并行（层内深度常数），训练吞吐高；RNN 解码顺序深度 $O(T)$，每步状态和内存 $O(Td)$；Transformer 朴素存 $O(T^2)$ 注意力矩阵/头，长序列内存大（FlashAttention 类可降显存但不改 $O(T^2)$ 计算）；推理时 Transformer 有 KV 缓存、每步仍对历史 $O(T)$，RNN 每步状态固定但需要逐步递归。结论依赖场景，不能只看渐近阶。

5. **诊断/设计题：一个翻译模型在短句上对齐热图大致对角线，但长句上出现重复、漏译和注意力弥散。你会检查什么、尝试哪些改动？注意哪些“解释”陷阱？**  
   要点：检查长句的编码器表示/梯度（RNN 长程问题）、注意力熵与分数尺度（是否饱和/弥散）、位置/长度分布、beam 重复惩罚与长度归一化、copy/coverage 需求；可尝试局部/全局注意力、覆盖率惩罚、双向编码器、增大隐状态、子词/词表、训练长度分桶与数据增强。提醒：注意力热图不是因果解释（[attention-not-explanation-2019](source:attention-not-explanation-2019)），对角线不等于翻译正确；需要看消融、错误分析、长度分层指标与人工评估；不要只调 softmax 温度来“让图好看”。

## 参考资料与覆盖检查

- [Neural Machine Translation by Jointly Learning to Align and Translate](source:bahdanau-2015-attention)（Bahdanau et al., 2015，ICLR，同行评议）：加性注意力、软对齐与动态上下文；本单元加性公式与长句瓶颈讨论的原始依据。
- [Effective Approaches to Attention-based Neural Machine Translation](source:luong-2015-attention)（Luong et al., 2015，EMNLP，同行评议）：全局/局部注意力、点积/一般/拼接打分与输入喂养；本单元打分函数对比的依据。
- [Attention Is All You Need](source:vaswani-2017)（Vaswani et al., 2017，NeurIPS，同行评议）：缩放点积注意力与 Q/K/V 一般化；Transformer 的内部块、多头与位置编码细节请转向 [注意力机制](topic:core.arch.attention) 与 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)。
- [Attention is not Explanation](source:attention-not-explanation-2019)（Jain & Wallace, 2019，NAACL，同行评议）与 [What Does BERT Look At?](source:bert-attention-2019)（Clark et al., 2019，BlackboxNLP，同行评议）：注意力权重与解释/语言模式关系的证据与警告。
- [Transformers are SSMs](source:mamba2-2024)（Dao & Gu, 2024，ICML，同行评议）：注意力与状态空间的结构化对偶，用于前沿衔接；相关背景包括 [Linear Attention](source:linear-attn-2020)（Katharopoulos et al., 2020，ICML，同行评议）与 [Mamba](source:mamba-2023)（Gu & Dao, 2023，arXiv 预印本）；混合架构见 [Jamba](source:jamba-2024)（Lieber et al., 2024，arXiv 预印本）；状态跟踪边界见 [The Illusion of State in State-Space Models](source:illusion-state-ssm-2024)（Merrill et al., 2024，ICML，同行评议）。

**覆盖检查。** 本单元对应知识要点：① 编码器状态加权和与动态上下文向量——见“定义”“推导 2–3”与手算例 1–2；② Bahdanau 加性注意力与 Luong 乘性/点积——见“定义”“对比与变体”与手算例 1–2、5；③ 对齐矩阵、软对齐与硬对齐——见“定义”“推导 5”与手算例 3–4；④ RNN 每步 $\mathcal{O}(T)$ vs Transformer 总 $\mathcal{O}(T^2)$ 与并行性——见“复杂度与并行性”与对比表；⑤ Transformer 把查询—键匹配一般化为 Q/K/V 缩放点积注意力——见“定义（缩放点积注意力）”“推导 4”与谱系表。边界说明：Transformer 内部块、多头、掩码与位置编码见 [注意力机制](topic:core.arch.attention)、[Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv) 与 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)；状态空间模型归 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)；BLEU/ROUGE 与生成评估见 [机器翻译、摘要与生成指标](unit:fnd.nlp.tasks.mt-summarization)；编码器—解码器的基础见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder)。本页复核日期为 2026-12-23。
