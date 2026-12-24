---
uid: fnd.nlp.seq2seq.lstm-gru
kind: unit
title: LSTM、GRU 与门控机制
description: 从长程梯度衰减出发推导 LSTM 的细胞状态与输入/遗忘/输出门、GRU 的更新/重置门与参数节省，分析门控提供的近似恒等梯度通路，并用可手算的门值与参数计数说明何时有效、何时仍会失效。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要门控递归网络

上一单元已经看到，朴素 RNN 的梯度沿时间传递时要连乘 $\operatorname{diag}(\phi'(a_k))W_h$。即使把 $W_h$ 初始化成正交矩阵，每一步仍会乘上 $\tanh$ 的导数（在饱和区接近 0），长序列上的梯度依然可能指数衰减。另一方面，自然语言中的依赖经常跨越几十甚至上百步：代词指代前文的实体、括号与引号需要配对、句子开头设定的时态或话题约束句末的用词。如果模型只能依靠“把历史均匀压进同一个隐状态、再用同一个循环矩阵更新”，学习这些依赖会非常困难。

长短期记忆网络（long short-term memory, LSTM）的核心想法是**把“记忆”从“读出”中分离出来**：维护一条细胞状态（cell state）$c_t$，它主要通过加法更新，旁边用几个取值为 $[0,1]$ 的门控制“写入多少、擦除多少、读出多少”。门控递归单元（gated recurrent unit, GRU）则把细胞状态与隐状态合并，用更新门和重置门实现类似的信息流控制，同时减少参数。两者共同构成门控递归网络（gated RNN），在 2014–2016 年的机器翻译、语音识别与字符级语言建模中成为标准序列模型，也是理解现代选择性状态空间模型“遗忘/更新”机制的起点。

本单元要回答：LSTM/GRU 的方程如何定义、与朴素 RNN 的本质差别在哪里；为什么加性细胞状态能提供近似恒等的梯度通路，以及这种说法在什么意义下成立；GRU 省了多少参数、代价是什么；字符级生成与大规模序列建模的经验观察告诉我们什么，又不能告诉我们什么。学完本单元，你应能：

- 写出 LSTM 与 GRU 的前向方程、张量形状与常见变体约定，说明各门的角色；
- 推导细胞状态在固定门值下的直接梯度路径，并区分直接路径与经由门的间接路径；
- 计算参数量、比较 LSTM 与 GRU 的容量/效率权衡；
- 解释门饱和、输出门与长期乘积为何仍会导致梯度衰减，举例说明“门控不是万能”；
- 用字符级生成与语言建模仿真的证据边界，判断何时该选门控 RNN、何时该转向注意力或其他结构。

先修见 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) 与 [反向传播与计算图](unit:fnd.dl.neural.backprop)；激活函数与梯度特性见 [激活函数与梯度特性](unit:fnd.dl.neural.activations)。本页属于 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)，RNN 语言模型的输出目标与困惑度见 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)，编码器—解码器如何组合这些单元见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder)。

## 先修、直觉与适用边界

**先修检查。** 你需要能写出朴素 RNN 的隐状态递推与 BPTT 的链式法则；知道 sigmoid 与 $\tanh$ 的导数范围；理解矩阵–向量乘法、逐元素乘（Hadamard 积）与广播；并且熟悉“门控”作为逐维缩放因子的含义。若对 $\sigma'(z)=\sigma(z)(1-\sigma(z))\le 1/4$ 或 $\tanh'(z)=1-\tanh^2(z)\le 1$ 还不熟，先回看 [激活函数与梯度特性](unit:fnd.dl.neural.activations)。

**直觉图像。** 把细胞状态想成一条传送带：旧记忆 $c_{t-1}$ 沿传送带向前走，遗忘门 $f_t$ 决定每个维度保留多少；输入门 $i_t$ 决定当前候选记忆 $\tilde{c}_t$ 写入多少；输出门 $o_t$ 决定从细胞状态中“读出”多少给隐状态 $h_t$。门是逐维的 sigmoid 阀门：接近 1 时打开、接近 0 时关闭，且可以按维度独立调节。与朴素 RNN“每次整体覆盖隐状态”相比，LSTM 可以让某些维度几乎不变地跨过很多步，而另一些维度快速更新。

GRU 的直觉更紧凑：它没有单独的 $c_t$，直接用 $h_t$ 当记忆；更新门 $z_t$ 在“保留旧状态”和“写入候选”之间做逐维插值，重置门 $r_t$ 决定计算候选时先读取多少旧状态。可以把它理解为“把遗忘门和输入门耦合起来，并去掉显式输出门”的简化设计。

**直觉的边界。** “传送带的梯度不消失”只在**门值接近 1 且沿途乘积保持接近 1**时近似成立；sigmoid 的导数最多 $1/4$，门本身由参数和输入产生，长时间保持门打开也需要学习。此外，细胞状态要影响输出必须经过 $h_t=o_t\odot\tanh(c_t)$，输出门与 $\tanh$ 都可能压缩梯度；反向传播经过产生门的参数时，仍会乘上 sigmoid 导数。因此门控是**缓解**而非消除梯度消失与爆炸。也不能把“门值”直接当作可解释的语义开关：训练后的分布式表示里，单个维度的门值通常没有稳定的语言学含义。

<figure class="theory-figure">
<svg viewBox="0 0 720 230" role="img" aria-labelledby="lstm-cell-title lstm-cell-desc" xmlns="http://www.w3.org/2000/svg">
<title id="lstm-cell-title">LSTM 细胞状态的加性传送带与门控读写</title>
<desc id="lstm-cell-desc">上方水平通路从 c_{t-1} 经过乘以遗忘门 f_t、加上输入门写入项 i_t 乘候选 c̃_t，到达 c_t，再经 tanh 与输出门 o_t 得到 h_t；下方标注门与候选由当前输入和上一隐状态经 sigmoid 或 tanh 生成。</desc>
<defs><marker id="lstm-cell-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" fill="#152234">
<text x="10" y="76" font-size="14">c_{t-1}</text>
<rect x="80" y="50" width="82" height="42" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="190" y="50" width="128" height="42" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="370" y="50" width="66" height="42" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="466" y="50" width="84" height="42" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="121" y="77" text-anchor="middle" font-size="14">× f_t</text>
<text x="254" y="77" text-anchor="middle" font-size="14">+ i_t · c̃_t</text>
<text x="403" y="77" text-anchor="middle" font-size="14">tanh</text>
<text x="508" y="77" text-anchor="middle" font-size="14">× o_t</text>
<text x="338" y="77" font-size="14">c_t</text>
<text x="585" y="77" font-size="14">h_t</text>
<path d="M58 71 H78" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<path d="M162 71 H188" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<path d="M318 71 H336" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<path d="M360 71 H368" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<path d="M436 71 H464" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<path d="M550 71 H582" stroke="#586779" stroke-width="2" marker-end="url(#lstm-cell-arrow)"/>
<rect x="160" y="132" width="260" height="38" rx="7" fill="#e3f1ec" stroke="#057465" stroke-width="1.5"/>
<text x="290" y="157" text-anchor="middle" font-size="13">[h_{t-1}; x_t] 经 sigmoid / tanh 生成门与候选</text>
<path d="M290 130 V94" stroke="#057465" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#lstm-cell-arrow)"/>
<text x="360" y="207" text-anchor="middle" font-size="13" fill="#057465">加性路径：c_t = f_t ⊙ c_{t-1} + i_t ⊙ c̃_t；遗忘门接近 1 时直接梯度近似保留</text>
</g>
</svg>
<figcaption>

图 1：LSTM 的细胞状态是水平加性通路，门控按维度缩放写入、保留与读出；GRU 用更新门 $z_t$ 在同一隐状态上做类似的插值，并省去独立细胞状态与输出门。

</figcaption>
</figure>

## 定义、符号与假设

记输入 $x_t\in\mathbb{R}^{d_x}$，上一隐状态 $h_{t-1}\in\mathbb{R}^{d_h}$，上一细胞状态 $c_{t-1}\in\mathbb{R}^{d_h}$。定义 sigmoid $\sigma(z)=1/(1+e^{-z})$、逐元素 $\tanh$ 与 Hadamard 积 $\odot$。所有门的参数矩阵都作用在拼接向量 $[h_{t-1};x_t]\in\mathbb{R}^{d_h+d_x}$ 上。

**定义（LSTM 的一步更新）。** 采用常见写法（不含 peephole 连接）：

$$
\begin{aligned}
f_t &= \sigma\bigl(W_f[h_{t-1};x_t]+b_f\bigr),\\
i_t &= \sigma\bigl(W_i[h_{t-1};x_t]+b_i\bigr),\\
\tilde{c}_t &= \tanh\bigl(W_c[h_{t-1};x_t]+b_c\bigr),\\
o_t &= \sigma\bigl(W_o[h_{t-1};x_t]+b_o\bigr),\\
c_t &= f_t\odot c_{t-1}+i_t\odot\tilde{c}_t,\\
h_t &= o_t\odot\tanh(c_t).
\end{aligned}
$$

其中 $W_f,W_i,W_c,W_o\in\mathbb{R}^{d_h\times(d_h+d_x)}$，$b_f,b_i,b_c,b_o\in\mathbb{R}^{d_h}$。初始状态通常取 $c_0=0$、$h_0=0$，也可作为可学习参数。如果任务需要输出分布，则再乘输出头 $p(y_t\mid\cdot)=\operatorname{softmax}(W_y h_t+b_y)$。

**定义（GRU 的一步更新）。** 采用“更新门 $z_t$ 控制候选写入比例”的常见约定：

$$
\begin{aligned}
z_t &= \sigma\bigl(W_z x_t+U_z h_{t-1}+b_z\bigr),\\
r_t &= \sigma\bigl(W_r x_t+U_r h_{t-1}+b_r\bigr),\\
\tilde{h}_t &= \tanh\bigl(W_h x_t+U_h(r_t\odot h_{t-1})+b_h\bigr),\\
h_t &= (1-z_t)\odot h_{t-1}+z_t\odot\tilde{h}_t .
\end{aligned}
$$

其中 $W_\star\in\mathbb{R}^{d_h\times d_x}$、$U_\star\in\mathbb{R}^{d_h\times d_h}$。**约定提醒**：Cho 等 2014 年的原始 GRU 写法把 $z$ 乘在旧状态上，即 $h_t=z_t\odot h_{t-1}+(1-z_t)\odot\tilde{h}_t$，与上式只是把 $z$ 重新命名为 $1-z$；实现和阅读代码时必须先确认“更新门乘在哪一项上”。有些实现还把候选中的 $r_t$ 作用在 $U_h h_{t-1}$ 之后而非之前（即 $U_h(r_t\odot h_{t-1})$ 与 $r_t\odot(U_h h_{t-1})$ 不同），这里采用 Cho 原文常见的“先重置再投影”形式，差异会影响容量但保持同一设计思路。

**常见变体与假设。** 本单元默认：（1）门与候选都由当前输入和上一隐状态计算，所有参数时间齐次；（2）不使用 peephole 连接 $c_{t-1}\to$ 门；若加入 peephole，门会多出对 $c_{t-1}$ 的线性依赖，参数和梯度路径都会改变；（3）$c_t$ 与 $h_t$ 同维 $d_h$；（4）多层堆叠时上一层的 $h_t$ 作为下一层输入，层间可加 dropout；（5）序列损失通过输出头累加。常见的“耦合输入/遗忘门”变体令 $i_t=1-f_t$，以减少一个门并强制“写入多少=擦除多少”；也有 layer-normalized LSTM 与带投影的 LSTM，它们改变的是归一化/投影，不改变加性细胞状态的基本结构。

**参数计数公式。** 忽略偏置时：

$$
\#\text{LSTM}=4d_h(d_h+d_x),\qquad
\#\text{GRU}=3d_h(d_h+d_x).
$$

若每个门/候选带偏置 $b\in\mathbb{R}^{d_h}$，则分别加上 $4d_h$ 与 $3d_h$，即

$$
\#\text{LSTM}=4d_h(d_h+d_x+1),\qquad
\#\text{GRU}=3d_h(d_h+d_x+1).
$$

对朴素 RNN，只有一组 $W_h,W_x,b_h$，参数为 $d_h(d_h+d_x+1)$。因此在大 $d_h$ 下，LSTM 约为朴素 RNN 的 4 倍、GRU 约为 3 倍、GRU 比 LSTM 少约 25%。实际还有输出头 $V d_h$，当词表 $V$ 很大时输出头可能远大于循环部分，不能只看门控单元的参数量。

## 推导：加性状态与梯度通路

### 1. 细胞状态的直接梯度路径

先假设门值 $f_t,i_t,o_t$ 在某一步附近被视为与 $c_{t-1}$ 无关的给定系数（例如只考虑直接路径，或对门做 stop-gradient 分析）。由 $c_t=f_t\odot c_{t-1}+i_t\odot\tilde{c}_t$，

$$
\frac{\partial c_t}{\partial c_{t-1}}=\operatorname{diag}(f_t).
$$

沿 $L$ 步连乘：

$$
\frac{\partial c_{t+L}}{\partial c_t}
=\prod_{k=t+1}^{t+L}\operatorname{diag}(f_k)
=\operatorname{diag}\!\left(\prod_{k=t+1}^{t+L}f_k\right).
$$

与朴素 RNN 的 $\prod_k \operatorname{diag}(\phi'(a_k))W_h$ 对比，**细胞状态的直接路径不再反复乘循环权重矩阵 $W_h$，而是逐维乘以门值 $f_k\in(0,1)$**。如果某个维度的遗忘门长期接近 1，该维度的直接梯度就近似保持为 1；如果门接近 0，该维度迅速遗忘。这就是“constant error carousel（常数误差传送带）”说法的数学含义：它说的是**在固定门值下直接路径的乘积结构**，而不是任意输入下都恒等于 1。

### 2. 完整 Jacobian 还包含间接项

在真实模型中，$f_t,i_t,o_t,\tilde{c}_t$ 都依赖 $h_{t-1}=\phi_{\text{out}}(c_{t-1})$，而 $c_{t-1}$ 又通过 $h_{t-1}$ 影响这些门；若忽略这一依赖，会漏掉路径。由链式法则，完整的 $\partial c_t/\partial c_{t-1}$ 为

$$
\frac{\partial c_t}{\partial c_{t-1}}
=\operatorname{diag}(f_t)
+\operatorname{diag}(c_{t-1})\frac{\partial f_t}{\partial c_{t-1}}
+\operatorname{diag}(\tilde{c}_t)\frac{\partial i_t}{\partial c_{t-1}}
+\operatorname{diag}(i_t)\frac{\partial \tilde{c}_t}{\partial c_{t-1}} .
$$

后三项经由 $h_{t-1}=o_{t-1}\odot\tanh(c_{t-1})$ 以及门的权重矩阵回传，含有 sigmoid/$\tanh$ 的导数。它们的范数可能很小（门饱和时 $z(1-z)\le1/4$），也可能与直接路径同号或反号。因此：

- **直接路径** $\operatorname{diag}(f_t)$ 是 LSTM 抑制消失的主要机制；
- **参数梯度**经过门时仍会乘上 $\sigma'(a_f)$ 等因子（最多 $1/4$），所以“让门学会保持打开”本身也需要非零梯度；
- 输出端 $h_t=o_t\odot\tanh(c_t)$ 的 Jacobian 为 $\operatorname{diag}(o_t)\operatorname{diag}(1-\tanh^2(c_t))$，当 $o_t$ 小或 $c_t$ 饱和时，从 $h_t$ 回传到 $c_t$ 的梯度会被压缩。

**数值对比。** 若每步遗忘门恒为 $f$，长度为 $L$ 的直接路径因子为 $f^L$：

| $f$ | $L=3$ | $L=50$ | $L=100$ |
| ---: | ---: | ---: | ---: |
| 0.5 | 0.125 | $8.88\times10^{-16}$ | $7.89\times10^{-31}$ |
| 0.9 | 0.729 | 0.00515 | $2.66\times10^{-5}$ |
| 0.99 | 0.9703 | 0.605 | 0.366 |

可见即使 $f=0.9$（直觉上“记得不错”），50 步后也只剩 $0.5\%$；要让百步路径保持显著，$f$ 必须非常接近 1（例如 0.99 仍需输出门和间接路径不添乱）。这解释了“LSTM 也只能缓解、不能根除”的定量依据。

### 3. GRU 的直接梯度路径

对 GRU 的更新 $h_t=(1-z_t)\odot h_{t-1}+z_t\odot\tilde{h}_t$，固定门值并暂时忽略候选 $\tilde{h}_t$ 对 $h_{t-1}$ 的依赖，得直接路径

$$
\frac{\partial h_t}{\partial h_{t-1}}=\operatorname{diag}(1-z_t),\qquad
\frac{\partial h_{t+L}}{\partial h_t}=\operatorname{diag}\!\left(\prod_{k=t+1}^{t+L}(1-z_k)\right).
$$

当更新门 $z_k$ 长期接近 0 时，GRU 近似复制旧隐状态，获得与 LSTM 细胞路径类似的恒等通路；当 $z_k$ 接近 1 时，旧状态被覆盖。候选路径还要加上：

$$
\frac{\partial h_t}{\partial h_{t-1}}\bigg|_{\text{candidate}}
=\operatorname{diag}(z_t)\operatorname{diag}\!\bigl(1-\tilde{h}_t^2\bigr)
\Bigl[U_h\operatorname{diag}(r_t)+U_h\operatorname{diag}(h_{t-1})\frac{\partial r_t}{\partial h_{t-1}}\Bigr],
$$

它同样受 $\tanh$ 饱和与 $U_h$ 的谱性质影响。与 LSTM 相比，GRU 少了一个独立细胞状态和一个输出门，旧状态与隐状态共享同一变量；好处是参数少、结构紧凑，代价是“记忆”与“读出”耦合，输出门无法像 LSTM 那样单独控制从 $c_t$ 到 $h_t$ 的通道。

### 4. 门为何不能保证梯度不消失

由 $\sigma'(z)=\sigma(z)(1-\sigma(z))$，任何 sigmoid 门的导数绝对值不超过 $1/4$；$\tanh'(z)\le1$。一个参数要影响远端，可能需要穿过多个门与候选；这些导数连乘仍可能很小。更关键的是**门值接近 1 与门对参数敏感是两回事**：当 $f_t\approx1$ 时，sigmoid 处于高度饱和区，$f_t(1-f_t)$ 很小，梯度对“控制遗忘”的参数几乎为零；细胞状态本身能保持，但模型很难通过梯度精细调节这个门。硬件/数值上，这也意味着训练后期门的饱和会造成梯度稀疏。正交初始化、遗忘门偏置初始化（例如令 $b_f$ 为正，使初始 $f\approx\sigma(b_f)$ 偏向保留）可以改善初始优化，但都是先验/工程选择，不是定理。

## 算法、流程与复杂度

### 一步更新的伪代码

```text
输入: x_t (d_x), h_{t-1} (d_h), c_{t-1} (d_h), 参数 W_f,W_i,W_c,W_o,b_*
1. u ← [h_{t-1}; x_t]                     # 拼接, 维度 d_h + d_x
2. f ← sigmoid(W_f u + b_f)              # 逐元素, 形状 d_h
3. i ← sigmoid(W_i u + b_i)
4. c̃ ← tanh(W_c u + b_c)
5. c_t ← f ⊙ c_{t-1} + i ⊙ c̃             # 唯一直接沿时间的加性路径
6. o ← sigmoid(W_o u + b_o)
7. h_t ← o ⊙ tanh(c_t)
8. 可选: 计算输出分布 p(y_t|·)=softmax(W_y h_t + b_y)
输出: (h_t, c_t, 可选的 p(y_t|·))

GRU 版本:
1. z ← sigmoid(W_z x_t + U_z h_{t-1} + b_z)
2. r ← sigmoid(W_r x_t + U_r h_{t-1} + b_r)
3. h̃ ← tanh(W_h x_t + U_h (r ⊙ h_{t-1}) + b_h)
4. h_t ← (1 - z) ⊙ h_{t-1} + z ⊙ h̃
输出: h_t
```

### 复杂度

单步计算量由若干矩阵乘法决定。LSTM 每步主要做四个 $d_h\times(d_h+d_x)$ 的矩阵乘，代价 $\mathcal{O}(d_h(d_h+d_x))$（加逐元素门操作 $\mathcal{O}(d_h)$）；GRU 做三组，代价约 $\mathcal{O}(3d_h(d_h+d_x))$。加上输出头 $W_y h_t$ 的 $\mathcal{O}(d_hV)$，输出 softmax 的 $\mathcal{O}(V)$。沿序列长度 $T$ 训练时，时间与激活显存分别为

$$
\mathcal{O}\!\left(T\bigl(d_h(d_h+d_x)+d_hV\bigr)\right),
\qquad
\text{激活显存 } \mathcal{O}(Td_h)\ \text{（LSTM 需存门与细胞状态，常数更大）}.
$$

与朴素 RNN 相同，时间步仍串行（$h_t$ 依赖 $h_{t-1}$），批量和隐维度可并行；LSTM 的门增加约 4 倍矩阵乘工作量、显存常数也更大，GRU 约 3 倍。实际库通常把四个（或三个）门矩阵拼成一个大矩阵乘，以减少 kernel 启动与内存访问，因此运行时间常低于“四次独立小矩阵乘”的朴素估计。

| 结构 | 状态变量 | 每步矩阵乘（忽略输出头） | 参数量（含偏置） | 直接梯度路径 | 典型权衡 |
| --- | --- | --- | --- | --- | --- |
| 朴素 RNN | $h_t$ | 1 组 | $d_h(d_h+d_x+1)$ | $\prod\operatorname{diag}(\tanh')W_h$ | 最简单、参数最少；长程衰减强 |
| LSTM | $h_t,c_t$ | 4 组 | $4d_h(d_h+d_x+1)$ | $\prod f_k$（加性细胞路径） | 表达与记忆控制更强；参数/显存约 4 倍 |
| GRU | $h_t$ | 3 组 | $3d_h(d_h+d_x+1)$ | $\prod(1-z_k)$（更新路径） | 较省参数、较快；无独立细胞与输出门 |

上表的“矩阵乘组数”不含输出投影与 peephole；若使用 peephole 连接，每个门多出与 $c_{t-1}$ 的对角/向量连接（按实现不同参数增加 $\mathcal{O}(d_h)$ 或更多）。如果采用耦合输入/遗忘门，LSTM 可降到 3 组门，参数量接近 GRU。

### 训练实现要点

- **截断 BPTT 与梯度裁剪**：门控 RNN 同样使用上一单元的策略。门/候选的激活函数容易饱和，裁剪阈值需要结合梯度范数监控；截断窗口长于想学的依赖才可能学到它。
- **Dropout 的位置**：对循环连接或细胞状态直接施加常规 dropout 会破坏记忆通路；常见做法是在层与层之间、输入/输出投影上施加 dropout。Zaremba 等系统比较了 LSTM 的 dropout 放置方式，发现合理放置能改善小规模语言建模（[Zaremba et al., 2014](source:zaremba-2014-rnn-reg)，arXiv 预印本；具体结论受模型与数据影响）。
- **遗忘门偏置初始化**：将 $b_f$ 初始化为正数（如 1 或更大）使初始 $f=\sigma(b_f)$ 偏向保留（$\sigma(1)=0.731$、$\sigma(2)=0.881$、$\sigma(3)=0.953$），在长依赖任务上常能改善早期梯度；它会让模型起初更“保守地遗忘”，若任务需要快速更新则可能拖慢学习，需作为超参数调节。
- **层归一化/梯度归一化**：在门和候选前加 layer norm 可稳定大深度/大学习率训练；但这属于训练技巧，不改变 LSTM 的基本梯度路径。
- **数值稳定**：sigmoid/tanh 饱和区导数小，float16 下需注意溢出与下溢；门控 RNN 通常用 float32 参数或混合精度配合 loss scaling。

## 手算示例：门控数值与参数计数

### 例 1：标量 LSTM 的细胞状态与直接梯度

取 $c_0=0$，三步都使用固定门值 $f_t=0.9$、$i_t=0.5$、$\tilde{c}_t=0.8$、$o_t=0.5$。则 $i_t\tilde{c}_t=0.4$，且

$$
c_1=0.9\cdot0+0.4=0.4,\quad
c_2=0.9\cdot0.4+0.4=0.76,\quad
c_3=0.9\cdot0.76+0.4=1.084.
$$

输出 $h_t=0.5\tanh(c_t)$：

| $t$ | $c_t$ | $i_t\tilde{c}_t$ | $f_t$ | $h_t=0.5\tanh(c_t)$ | 直接因子 $f_t$ |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.400 | 0.4 | 0.9 | 0.18997 | 0.9 |
| 2 | 0.760 | 0.4 | 0.9 | 0.32054 | 0.9 |
| 3 | 1.084 | 0.4 | 0.9 | 0.39734 | 0.9 |

直接路径因子 $\partial c_3/\partial c_0=f_1f_2f_3=0.9^3=0.729$。对比两条曲线：若 $f=0.5$，$0.5^3=0.125$；若 $f=0.99$，$0.99^3=0.9703$。可见同样三步，门值从 0.9 改到 0.99 只让因子从 0.729 升到 0.970，但换成 50 步时差距会变成 $0.00515$ 与 $0.605$（见上表）。**遗忘门的微小差异在长序列上被乘积放大。**

若 $c_0\ne0$，直接路径贡献 $0.9^3c_0$，间接路径还会经由每步 $h_t$ 影响下一时刻的门；这里固定门值的算例只展示了直接路径，不能把 $0.729$ 当作完整网络里“真实梯度”的全部。

### 例 2：sigmoid 门值与饱和

sigmoid 的几个取值：$\sigma(0)=0.5$、$\sigma(1)=0.7311$、$\sigma(2)=0.8808$、$\sigma(2.2)=0.9002$、$\sigma(3)=0.9526$；对应导数 $\sigma'(z)=\sigma(1-\sigma)$ 分别为 $0.25$、$0.1966$、$0.1050$、$0.0898$、$0.0452$。遗忘门偏置 $b_f=2$ 在零预激活均值附近使 $f\approx0.88$，这比 $b_f=0$ 的 $0.5$ 更偏向保留；但当 $f$ 达到 $0.9$ 时，其导数已降到约 $0.09$，说明**门越“打开”，调整它所需的梯度越小**。

### 例 3：标量 GRU 的更新与参数的节省

取 $h_{t-1}=0.5$、$z_t=0.7$、$\tilde{h}_t=0.2$，则

$$
h_t=(1-0.7)\cdot0.5+0.7\cdot0.2=0.15+0.14=0.29.
$$

直接路径因子为 $1-z_t=0.3$。若改成 $z_t=0.1$，则 $h_t=0.9\cdot0.5+0.1\cdot0.2=0.47$，直接路径因子为 $0.9$。所以“更新门越小，旧状态保留越多”；这与 LSTM 中“遗忘门越大，旧细胞保留越多”是同一思想的不同参数化。

**参数计数。** 取 $d_h=256$、$d_x=128$。单组门参数（含偏置）为

$$
d_h(d_h+d_x+1)=256\times(256+128+1)=256\times385=98\,560.
$$

于是

$$
\#\text{朴素 RNN}=98\,560,\quad
\#\text{LSTM}=4\times98\,560=394\,240,\quad
\#\text{GRU}=3\times98\,560=295\,680.
$$

GRU 比 LSTM 少 $98\,560$ 个参数，恰为 LSTM 的 $25\%$；两者都远大于朴素 RNN。若输出词表 $V=10\,000$，输出头 $W_y\in\mathbb{R}^{10\,000\times256}$ 就有 $2\,560\,000$ 个参数，远大于整个循环单元，说明在大词表模型中“省一个门”相对输出层的开销可能不是主导因素（除非使用大隐层或小词表如字符级模型）。

### 例 4：字符级生成的定性观察

Karpathy 的字符级 RNN 博客展示了在 Shakespeare、代码、LaTeX 等文本上训练的 RNN/LSTM 能生成风格相似、局部语法合理的文本（[Karpathy, 2015](source:karpathy-rnn)）。这些例子直观展示了循环网络可以学习字符级拼写、缩进、标点与局部结构；但它是**工程博客的定性演示**，没有控制变量、没有严格的长程依赖测量，也不能据此声称“LSTM 记住了整段上下文”。博客中同样能看到拼写错误、括号/引号不配对、段落结构漂移等失败，它们与门控饱和、固定隐状态容量、数据稀疏和训练长度不足都有关系。更受控的语言建模研究（如 [Zaremba et al., 2014](source:zaremba-2014-rnn-reg) 对 LSTM dropout 的系统实验，以及 [Jozefowicz et al., 2016](source:jozefowicz-2016-limits) 对大规模 RNN 语言模型极限的探索）表明：正则化、词表、模型规模与优化细节会显著改变困惑度，但架构层面的长程挑战仍然存在。

## 对比与变体：LSTM、GRU 与门控设计

| 维度 | LSTM | GRU | 说明 |
| --- | --- | --- | --- |
| 状态 | 独立细胞状态 $c_t$ 与隐状态 $h_t$ | 单一隐状态 $h_t$ | LSTM 把记忆与读出解耦；GRU 更紧凑 |
| 门 | 输入、遗忘、输出三个门（+ 候选） | 更新、重置两个门（+ 候选） | 常见统计下 LSTM 约 4 组矩阵、GRU 约 3 组 |
| 直接路径 | $\prod f_k$ | $\prod(1-z_k)$ | 都可近似恒等，但都依赖门长期接近 1/0 |
| 输出控制 | 输出门 $o_t$ 单独控制读出 | 无独立输出门 | LSTM 多一个自由度，参数也更多 |
| 参数量（$d_h,d_x$ 大） | 约 $4d_h(d_h+d_x)$ | 约 $3d_h(d_h+d_x)$ | GRU 约省 25%；输出头可能抵消差异 |
| 训练成本 | 较高 | 较低 | 实现融合矩阵乘可缩小差距 |
| 常见经验 | 长依赖、较复杂任务中常更强；可用 peephole/耦合门变体 | 在较小数据/较低延迟场景常与 LSTM 接近且更快 | “谁更好”依赖任务、数据规模、正则与实现，不能从参数量单独推断 |

**为什么选择 A 而不是 B？** 若延迟/显存受限、数据中等规模、需要快速迭代，GRU 是合理的默认基线；若任务有很强的长程记忆需求、希望把记忆与输出解耦、或已有 LSTM 生态（如某些语音/翻译流水线），LSTM 更常用。两者都属于门控 RNN，现代大规模训练中常被注意力/Transformer 取代，但在流式、小模型、低延迟或作为编码器—解码器的循环骨架时仍有价值（见 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)）。

**门控语义表。**

| 门/变量 | 接近 0 时 | 接近 1 时 | 机制含义 |
| --- | --- | --- | --- |
| $f_t$（遗忘） | 抹掉旧细胞状态 | 保留旧细胞状态 | LSTM 的记忆保持开关 |
| $i_t$（输入） | 不写入新候选 | 写入新候选 | LSTM 的更新幅度 |
| $o_t$（输出） | 隐状态几乎不泄露细胞内容 | 输出 $\tanh(c_t)$ | LSTM 的读出开关 |
| $z_t$（更新） | GRU 保留旧隐状态 | GRU 覆盖为候选 | 与 $f$ 角色类似但方向相反 |
| $r_t$（重置） | 候选不读旧状态 | 候选读取旧状态 | 控制候选计算时的历史上下文 |

注意这些“语义”是**逐维、数据依赖、联合学习**的：一个维度可以同时处于部分打开状态，维度的含义通常不可单独命名；上表是机制解释而非可解释性保证。

**变体谱系简述。** Peephole 让门看到 $c_{t-1}$，增加记忆到门的直接耦合；耦合输入/遗忘门强制 $i=1-f$，减少参数并避免“既忘又写”冲突；投影 LSTM 在输出处加低秩投影以缓解大隐维度的 $d_h^2$ 成本；GRU 的变体也研究 $r$ 与 $U_h$ 的作用顺序；此外还有带 layer norm 或 weight norm 的门控 RNN。它们改变局部表达力与优化，但都保留“加性状态 + 门控”的骨架。

## 成立条件、误区与反例

1. **误区：“LSTM 的细胞状态让梯度永不消失。”** 直接路径是 $\prod f_k$；只要沿途有若干 $f_k<1$，乘积仍指数衰减（表中 $0.9^{50}=0.005$）。输出门 $o_t$ 与 $\tanh$ 还可能压缩从 $h_t$ 到 $c_t$ 的梯度；产生门的参数梯度还要乘 $\sigma'\le1/4$。正确表述是“门控提供了一条**近似恒等、可学习的短路**，缓解长程训练困难”，不是无条件的恒等。
2. **误区：“GRU 参数少就一定更好/更差。”** 参数量不是性能的单调函数：数据少、正则强时小模型可能泛化更好；任务需要独立细胞与输出门时 LSTM 的额外自由度可能有用。二者差距在公开实验中常依赖任务、数据规模与实现细节；应通过验证集与消融实验选择，而不是只看参数量。
3. **误区：“GRU 就是去掉输出门的 LSTM。”** GRU 还合并了细胞与隐状态、用重置门改变候选对旧状态的读取、用更新门同时承担保留/写入的比例；这些改变共同作用，门数少并非唯一差别。把 GRU 的更新门直接等同于 LSTM 遗忘门会忽略重置门带来的候选路径差异。
4. **误区：“门值可以当作可解释的语义开关。”** 分布式表示中，门按维度协同工作，单个神经元/维度的开关模式在训练中可能交换或混合；不同随机种子可能得到不同的门分布。可解释性研究可以观察整体模式（如某些维度对长依赖保持），但不能把某一维的门值直接读成“这个维度记住主语”。
5. **误区：“LSTM/GRU 不会梯度爆炸。”** 加性细胞路径减少了通过 $W_h$ 的连乘，但候选、门、输出头与多层堆叠仍包含循环矩阵乘；当权重谱半径大或门饱和/Dropout 组合失当时，仍可能出现爆炸。LSTM 中梯度范数仍需监控与裁剪。
6. **误区：“字符级生成的样例证明模型理解了长程结构。”** 定性样例可能只反映局部统计（字符 n-gram、缩进、标点）；受控评估需要测量长距离依赖、泛化到更长序列、对照随机/无记忆基线。Karpathy 博客是启发式展示，不是“长程记忆”证据（[karpathy-rnn](source:karpathy-rnn)）。
7. **误区：“Dropout 随便加在 LSTM 哪里都一样。”** 对细胞状态或循环连接施加常规 dropout 会切断记忆路径；不同放置（输入/输出/层间、时间共享掩码与否）效果差异大，需要通过实验选择。Zaremba 等的实验正是针对这一点（[zaremba-2014-rnn-reg](source:zaremba-2014-rnn-reg)）。
8. **边界：“门控 RNN 与注意力可以互相替代。”** 门控 RNN 解决的是“状态如何持续更新”；注意力解决的是“解码器如何按需访问编码器所有位置”。在编码器—解码器里，两者可以叠加（注意力加在 LSTM 解码器上，见下一单元）；它们解决不同的瓶颈，不能简单二选一。

## 前沿与开放问题

门控思想在 2024 年后的状态空间模型与混合架构中重新出现，只是“门”从逐时间步的 sigmoid 插值变成了对状态转移/输入的参数化选择。以下均引用来源表中的工作，标注证据等级：

- **选择性状态空间与门控**：Mamba 用输入相关的选择机制让状态转移随 token 变化，Mamba-2 进一步在 ICML 2024 提出结构化的状态空间对偶，将循环状态与注意力矩阵形式统一并给出分块并行算法（[Dao & Gu, 2024](source:mamba2-2024)，ICML 2024，同行评议；Mamba 原文为 [Gu & Dao, 2023](source:mamba-2023)，arXiv 预印本）。可以把 LSTM 的遗忘门理解为“让状态按数据选择保留/更新”的早期形式，而 SSM 把这种选择与并行扫描/卷积形式结合。
- **混合层设计**：Jamba 在 2024 年提出交替堆叠 Transformer 与 Mamba 层的混合架构（[Lieber et al., 2024](source:jamba-2024)，arXiv 预印本）。它表明门控/状态更新单元并没有消失，而是作为长上下文架构的组件被重新评估；预印本的规模与基准结论需要进一步复现，不能当作定论。
- **状态跟踪限制**：Merrill 等证明状态空间模型在状态跟踪任务上存在表达力限制（[Merrill et al., 2024](source:illusion-state-ssm-2024)，ICML 2024，同行评议）。这同样适用于讨论“门控细胞能记住多少”：状态容量、读取方式和训练信号共同决定可学到的长期行为，不能仅凭“有门”就推断能力。
- **经验边界的历史证据**：Jozefowicz 等在大规模语言建模上系统探索 RNN/LSTM 及其变体的极限（[Jozefowicz et al., 2016](source:jozefowicz-2016-limits)，arXiv 预印本），显示结构、正则、词表与规模共同决定困惑度。它不是 2024 年后的新工作，但为“门控 RNN 在什么条件下够用”提供了经典经验参照。

开放问题包括：（1）门控 RNN 在长依赖任务上的失败，有多少来自梯度路径、有多少来自固定状态容量？（2）逐元素门控是否能被更结构化的低秩/稀疏门替代而不损失表达力？（3）状态空间模型的选择性机制与 LSTM 的门在表达能力、并行训练和长度泛化上的理论差异是什么？（4）如何设计既能并行训练又保留“可学习恒等路径”的循环单元？这些问题仍在演化，阅读新论文时应检查长度外推设置、基线是否包含强注意力、训练数据与计算预算是否可比。

## 自测与面试追问

以下为自测题（非企业真题），建议先写答案再对照要点。

1. **概念与定义题：写出 LSTM 的六个方程与 GRU 的四个方程，指出每个门的维度、作用，以及 Cho 2014 与“更新门控制候选”约定的差别。**  
   要点：LSTM 的 $f,i,o\in(0,1)^{d_h}$ 与候选 $\tilde c\in[-1,1]^{d_h}$，逐维门控；$c_t=f_t\odot c_{t-1}+i_t\odot\tilde c_t$，$h_t=o_t\odot\tanh(c_t)$。GRU 的 $z,r\in(0,1)^{d_h}$，$h_t=(1-z_t)h_{t-1}+z_t\tilde h_t$；原始 Cho 写法把 $z$ 放在旧状态项上，二者通过 $z\leftrightarrow1-z$ 等价重命名；候选是否在 $U_h$ 前乘 $r$ 也有实现差异。

2. **推导题：在固定门值下推导 $\partial c_{t+L}/\partial c_t$，并说明加入门的依赖后为什么“恒等路径”只是近似说法。**  
   要点：$\partial c_{t+L}/\partial c_t=\operatorname{diag}(\prod_{k=t+1}^{t+L}f_k)$；完整 Jacobian 还有 $\partial f/\partial c$、$\partial i/\partial c$、$\partial\tilde c/\partial c$ 经 $h$ 的间接项，以及输出门/tanh 的压缩；门值接近 1 时 sigmoid 饱和使调节门的梯度小。

3. **计算题：$d_h=256,d_x=128$（含偏置），分别计算朴素 RNN、LSTM、GRU 的循环部分参数量；若词表 $V=10\,000$，说明输出头为何可能主导。**  
   要点：单组 $256\times(384+1)=98\,560$；RNN $98\,560$、LSTM $394\,240$、GRU $295\,680$；输出头 $256\times10\,000=2\,560\,000$，远大于循环部分。若省略偏置则分别为 $98\,304$、$393\,216$、$294\,912$，比例仍约 1:4:3。

4. **计算/机制题：取 $f_t=0.9$、$i_t=0.5$、$\tilde c_t=0.8$、$o_t=0.5$、$c_0=0$，算 $c_1,c_2$ 与 $h_2$；若三步遗忘门都是 0.9，直接梯度因子是多少？若 $f=0.99$ 呢？**  
   要点：$c_1=0.4$，$c_2=0.76$，$h_2=0.5\tanh(0.76)\approx0.3205$；直接因子 $0.9^3=0.729$，若 $f=0.99$ 则 $0.99^3\approx0.9703$；强调这是固定门值的直接路径，不含间接项。

5. **诊断/设计题：你在字符级语言模型上用 LSTM，训练损失正常但生成时括号不配对、长句话题漂移。可能原因与改进方案是什么？**  
   要点：可能是梯度消失/截断过短/门饱和（监控梯度范数、遗忘门值分布、加长窗口）、状态容量不足（增大 $d_h$、堆叠层）、Dropout/正则不当、训练数据或解码策略问题；改进可尝试初始化遗忘门偏置、调整 dropout、增大模型、加入注意力或显式记忆/状态跟踪，并用长度分层的测试集评估而不是只看训练损失。

## 参考资料与覆盖检查

- [Understanding LSTM Networks](source:colah-lstm)（Christopher Olah, 2015，技术博客）：LSTM/GRU 门控结构的经典直观图解；用于建立直觉与核对常见约定，不作为定量实验结论来源。
- [Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation](source:cho-2014-gru)（Cho et al., 2014，EMNLP，同行评议）：GRU 与 RNN 编码器—解码器的原始工作，给出 GRU 方程与翻译/短语表示实验背景。
- [The Unreasonable Effectiveness of Recurrent Neural Networks](source:karpathy-rnn)（Karpathy, 2015，工程博客）：字符级生成与门控 RNN 的定性观察；证据等级为工程演示，不能替代受控长程评估。
- [Recurrent Neural Network Regularization](source:zaremba-2014-rnn-reg)（Zaremba et al., 2014，arXiv 预印本）：LSTM dropout 放置与语言建模实验，支撑“正则化位置重要”的经验结论。
- [Transformers are SSMs](source:mamba2-2024)（Dao & Gu, 2024，ICML，同行评议）：门控/选择性状态空间与注意力的当代统一视角，用于前沿衔接；Jamba（[Lieber et al., 2024](source:jamba-2024)，arXiv 预印本）与 [The Illusion of State in State-Space Models](source:illusion-state-ssm-2024)（ICML 2024）用于说明混合架构与表达力边界。

**来源缺口说明。** 本页绑定来源表收录的是 Olah 的综述博客与 Cho 等的 GRU 原始论文；LSTM 的原始论文（Hochreiter & Schmidhuber, 1997）与遗忘门工作（Gers 等, 2000）未在 `sources.json` 中单列。本页关于历史归属的句子仅作背景说明，所有定量推导（门方程、梯度路径、参数计数、手算数值）均可由本页定义直接复核，不依赖未列出的文献。2024 年后前沿只引用来源表中已有的论文，并标明同行评议/预印本身份。

**覆盖检查。** 本单元对应知识要点：① 细胞状态与三个门的加性更新——见“定义、符号与假设”“推导 1–2”与手算例 1；② GRU 的更新门、重置门与参数节省——见“定义”“推导 3”“对比与变体”与手算例 3；③ 门控如何提供近似恒等的梯度通路——见“推导 1–4”及成立条件；④ 字符级生成与序列建模的经验观察——见手算例 4 与经验边界讨论。与相邻单元的边界：BPTT、截断与裁剪见 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt)；编码器—解码器和注意力分别见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder) 与 [加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment)；语言模型训练目标见 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)；Transformer 块与 SSM 分别见 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention) 与 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)。本页复核日期为 2026-12-23。
