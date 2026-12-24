---
uid: fnd.nlp.seq2seq.rnn-bptt
kind: unit
title: RNN 递归计算与时间反向传播
description: 从变长序列的递推建模出发，推导 RNN 沿时间展开的 BPTT、连乘 Jacobian 的梯度消失与爆炸机制、截断策略与梯度裁剪，并用标量算例复算梯度与并行性瓶颈。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要循环网络与时间反向传播

统计语言模型用长度为 $n-1$ 的固定窗口预测下一个词，窗口外的信息被直接丢弃；词性标注和命名实体识别虽然输入长度可变，但传统 HMM/CRF 依赖手工特征模板与局部窗口，难以端到端学习跨词的分布式表示。循环神经网络（recurrent neural network, RNN）换了一种假设：**用同一个参数化函数在时间上反复更新一个隐状态**，每一步读取当前输入并把历史信息压缩进隐状态。这样，模型不必为每个位置学习独立参数，序列可以任意长，参数统计量在所有时间步共享。

这一优雅结构立即带来两个核心问题。其一是**如何训练**：参数在时间上共享，损失在多个时间步产生，原始循环计算图含环；沿时间展开后得到深达 $T$ 层、权重共享的前馈有向无环图。反向传播算法在这里变成沿时间反向传播（backpropagation through time, BPTT），梯度是许多 Jacobian 的连乘积。其二是**这种连乘是否稳定**：每一步的 Jacobian 都要乘上一个共享的循环权重矩阵与激活导数，$T$ 很大时乘积可能指数趋近于零（梯度消失）或指数增长（梯度爆炸），前者使模型学不到长距离依赖，后者使训练数值发散。与此同时，逐步递推意味着第 $t$ 步必须等第 $t-1$ 步算完，序列维度上的并行性受限。

本单元要回答的正是这三件事：RNN 的前向递推如何定义；BPTT 的梯度如何一步步推导；梯度消失/爆炸的数学条件、缓解手段及其边界；以及循环结构的计算与并行瓶颈究竟位于何处。学完本单元，你应能：

- 写出单层 RNN 的前向递推、参数共享方式与序列损失，说明其假设；
- 推导 BPTT 的梯度递推、参数梯度与连乘 Jacobian 结构，指出每一步使用的链式法则；
- 用范数界与谱半径解释梯度消失与爆炸，区分线性与非线性、正规与非正规矩阵的情形；
- 解释截断 BPTT、梯度裁剪、正交初始化各自改变了什么，以及它们不能解决什么；
- 分析前向/反向的计算复杂度、显存与序列并行性，并诊断长程依赖失败的常见原因。

先修见 [反向传播与计算图](unit:fnd.dl.neural.backprop)、[初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual) 与 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)；所需的矩阵微积分见 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)。本页属于 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)，门控结构见 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)，输出层与训练目标背后的语言模型视角见 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)。

## 先修、直觉与适用边界

**先修检查。** 你应当熟悉：链式法则与计算图上的反向传播；矩阵乘法的维度关系；Jacobian 的定义与向量–Jacobian 乘积；标量对向量的梯度形状；范数与特征值的基本概念；以及语言模型的条件概率分解。如果对“$\partial h_t/\partial h_{t-1}$ 是一个矩阵，而反向传播要乘它的转置”不熟，先复习 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus) 与 [反向传播与计算图](unit:fnd.dl.neural.backprop)。

**直觉图像。** 把 RNN 想成一台每读一个词就更新一次摘要的机器：$h_{t-1}$ 是上一刻的摘要，$x_t$ 是新读到的词，$h_t$ 是更新后的摘要。参数在所有时间步相同，所以“如何更新摘要”是一套固定规则，学习样本越多，这套规则被约束得越好。把时间轴摊开，RNN 就变成一个权重共享的深层前馈网络：层数等于步数，每一层使用同一组权重。BPTT 只是在这个展开图上做普通反向传播，没有任何新的求导法则；复杂性全部来自层与层之间的权重共享和连乘。

这个直觉有两个边界。第一，**“摘要”是向量，不是无损存储**：隐状态的维度固定，每一步都可能覆盖或混合旧信息；循环结构原则上可以保留任意历史，但有限维度与优化难度共同决定实际能记住多远。第二，**“展开后是深层网络”不等于“训练等同于深前馈网络”**：权重共享使同一矩阵被反复相乘，梯度方向的稳定性由该矩阵的谱性质与激活饱和程度共同决定，这正是梯度消失/爆炸的根源。

**适用边界。** RNN 适合顺序、变长、局部相关且长度中等的序列建模，例如字符级语言模型、小型序列标注、流式状态更新。它对“任意长距离的精确复制/检索”并不擅长：没有门控或注意力时，隐状态必须通过训练把历史信息编码进固定维度，长程依赖的梯度又难以传播。也不能把“BPTT 梯度消失”理解为“RNN 在逻辑上不能表示长程依赖”——它是一个可学习方法性问题，不是表达能力的不可能性定理。

<figure class="theory-figure">
<svg viewBox="0 0 720 230" role="img" aria-labelledby="rnn-unroll-title rnn-unroll-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rnn-unroll-title">循环网络沿时间展开为权重共享的链</title>
<desc id="rnn-unroll-desc">三个相同参数函数的隐状态单元 h1、h2、h3 依次相连，初始状态 h0 从左侧进入；每个时间步从下方读入 x1、x2、x3，从上方产生输出 y1、y2、y3；底部标注时间步间共享同一组参数 W_h、W_x、b_h。</desc>
<defs><marker id="rnn-unroll-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" fill="#152234">
<text x="18" y="112" font-size="15">h₀</text>
<rect x="80" y="80" width="110" height="52" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="250" y="80" width="110" height="52" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<rect x="420" y="80" width="110" height="52" rx="7" fill="#eef4f8" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="135" y="112" text-anchor="middle" font-size="15">h₁ = φ(a₁)</text>
<text x="305" y="112" text-anchor="middle" font-size="15">h₂ = φ(a₂)</text>
<text x="475" y="112" text-anchor="middle" font-size="15">h₃ = φ(a₃)</text>
<path d="M40 106 H78" stroke="#586779" stroke-width="2" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M190 106 H248" stroke="#586779" stroke-width="2" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M360 106 H418" stroke="#586779" stroke-width="2" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M545 106 H575" stroke="#586779" stroke-width="2" marker-end="url(#rnn-unroll-arrow)"/>
<text x="596" y="112" font-size="15">h₃</text>
<text x="135" y="40" text-anchor="middle" font-size="13">ŷ₁</text>
<text x="305" y="40" text-anchor="middle" font-size="13">ŷ₂</text>
<text x="475" y="40" text-anchor="middle" font-size="13">ŷ₃</text>
<path d="M135 76 V50" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M305 76 V50" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M475 76 V50" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<text x="135" y="175" text-anchor="middle" font-size="13">x₁</text>
<text x="305" y="175" text-anchor="middle" font-size="13">x₂</text>
<text x="475" y="175" text-anchor="middle" font-size="13">x₃</text>
<path d="M135 150 V136" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M305 150 V136" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<path d="M475 150 V136" stroke="#586779" stroke-width="1.5" marker-end="url(#rnn-unroll-arrow)"/>
<text x="360" y="210" text-anchor="middle" font-size="13" fill="#057465">所有时间步共享同一组参数 θ = (W_h, W_x, b_h)；损失 L = Σ_t ℓ_t</text>
</g>
</svg>
<figcaption>

图 1：沿时间展开后，RNN 是一个权重共享的深层前馈图。BPTT 就是在该图上反向传播；连乘 Jacobian 来自沿横向链条反复应用同一 $W_h$ 与激活导数。

</figcaption>
</figure>

## 定义、符号与假设

**定义（单层 Elman RNN）。** 给定输入序列 $x_1,\dots,x_T$，其中 $x_t\in\mathbb{R}^{d_x}$，初始隐状态 $h_0\in\mathbb{R}^{d_h}$（通常取零向量或可学习参数），定义

$$
a_t = W_h h_{t-1} + W_x x_t + b_h,\qquad
h_t = \phi(a_t),\qquad t=1,\dots,T,
$$

其中 $W_h\in\mathbb{R}^{d_h\times d_h}$、$W_x\in\mathbb{R}^{d_h\times d_x}$、$b_h\in\mathbb{R}^{d_h}$ 与时间 $t$ 无关，$\phi$ 是逐元素非线性（常用 $\tanh$）。若任务需要每一步输出，再定义

$$
\hat{p}_t = \operatorname{softmax}(W_y h_t + b_y)\in\mathbb{R}^{V},
$$

其中 $W_y\in\mathbb{R}^{V\times d_h}$、$b_y\in\mathbb{R}^{V}$；$V$ 是输出词表大小，$\hat{p}_t$ 的第 $v$ 个分量是 $p_\theta(y_t=v\mid x_{\le t})$ 的记法。对语言模型，$x_t$ 通常取前一词的嵌入，$y_t=x_{t+1}$；对序列标注，$y_t$ 是第 $t$ 个位置的标签。输出头是任务相关部件，本单元的梯度推导先把它抽象为损失 $\ell_t(h_t)$。

**定义（参数共享与序列损失）。** 对长度为 $T$ 的样本，记第 $t$ 步损失为 $\ell_t=\ell(\hat{p}_t,y_t)$，序列损失可取

$$
L(\theta) = \sum_{t=1}^{T}\ell_t
\quad\text{或}\quad
L(\theta)=\frac{1}{T}\sum_{t=1}^{T}\ell_t .
$$

两种归约的梯度只差一个与 $T$ 相关的尺度；本文为求导方便使用求和形式，实际训练中按 token 平均或按句平均会改变长短序列的相对权重，需要在实现中明确并保持验证集一致。

**假设。** 推导默认：（1）隐状态是一阶马尔可夫充分统计量，即给定 $h_{t-1}$ 与 $x_t$，$y_t$ 与更早的输入条件独立；（2）$\phi$ 可微，且逐元素作用于向量；（3）序列长度 $T$ 固定于一次前馈/反向，变长批量通过填充与掩码处理；（4）不同样本之间不共享隐状态；（5）前向递推使用时间齐次参数。若使用 $h_t$ 依赖 $h_{t-1}$ 的截断方式（如 TBPTT），则“时间齐次”仍在，但**求导图被切断**，这一点在算法一节单独说明。

**区分三类陈述。** 前向递推与 BPTT 的梯度公式是定义与定理（在可微性假设下成立）；梯度范数界与谱半径判据是线性递推下的严格结论，对非线性 $\tanh$ 只能给出条件性/局部结论；长句上 BLEU 或困惑度下降是经验观察，不能直接等同于“梯度消失”的证明。

## 推导：BPTT 与连乘 Jacobian

### 1. 展开计算图与梯度递推

把 $h_0\to h_1\to\cdots\to h_T$ 沿时间展开，每个 $h_t$ 既是前一层的输出，又通过输出头产生损失 $\ell_t$。定义对激活前量的梯度

$$
\delta_t := \frac{\partial L}{\partial a_t}\in\mathbb{R}^{d_h},\qquad
g_t := \frac{\partial \ell_t}{\partial h_t}\in\mathbb{R}^{d_h}.
$$

$h_t=\phi(a_t)$ 且 $\phi$ 逐元素，故 $\partial h_t/\partial a_t=\operatorname{diag}(\phi'(a_t))$，其中 $\phi'(a_t)$ 表示逐元素导数排成的向量。对 $t<T$，$h_t$ 影响 $a_{t+1}=W_h h_t+W_x x_{t+1}+b_h$，从而影响未来所有损失；由链式法则，

$$
\frac{\partial L}{\partial h_t}
= g_t + \left(\frac{\partial a_{t+1}}{\partial h_t}\right)^{\!\top}\frac{\partial L}{\partial a_{t+1}}
= g_t + W_h^\top \delta_{t+1}.
$$

两边左乘 $\operatorname{diag}(\phi'(a_t))$ 得递推

$$
\delta_t = \operatorname{diag}(\phi'(a_t))\bigl(g_t + W_h^\top \delta_{t+1}\bigr),
\qquad \delta_{T+1}=0.
$$

这是 BPTT 的核心：从 $t=T$ 向 $t=1$ 扫描，每一步把未来梯度经 $W_h^\top$ 回传，再乘当前激活导数。它不是对某个新目标的近似，而是在展开图上精确执行反向模式自动微分。

### 2. 参数梯度

由于 $a_t=W_h h_{t-1}+W_x x_t+b_h$ 对 $W_h,W_x,b_h$ 线性，且参数在所有时间步共享，梯度必须累加所有时间步的贡献：

$$
\frac{\partial L}{\partial W_h}=\sum_{t=1}^{T}\delta_t h_{t-1}^\top,\qquad
\frac{\partial L}{\partial W_x}=\sum_{t=1}^{T}\delta_t x_t^\top,\qquad
\frac{\partial L}{\partial b_h}=\sum_{t=1}^{T}\delta_t .
$$

这里 $\delta_t h_{t-1}^\top\in\mathbb{R}^{d_h\times d_h}$ 是外积。若输出头存在，则 $g_t=W_y^\top(\hat{p}_t-y_t)$（softmax 与交叉熵组合的梯度），并且 $\partial L/\partial W_y=\sum_t (\hat{p}_t-y_t)h_t^\top$；把这些项代入即可。

### 3. 连乘 Jacobian 与梯度消失/爆炸

从 $h_t$ 到 $h_{T}$ 的雅可比矩阵为

$$
\frac{\partial h_T}{\partial h_t}
=J_T J_{T-1}\cdots J_{t+1},
\qquad
J_k:=\frac{\partial h_k}{\partial h_{k-1}}
=\operatorname{diag}\!\bigl(\phi'(a_k)\bigr)W_h .
$$

于是来自未来第 $T$ 步损失的梯度包含乘积 $(J_T\cdots J_{t+1})^\top g_T$。**梯度能否跨越 $T-t$ 步，取决于这个矩阵乘积的范数。** 记 $\gamma_\phi=\sup_z|\phi'(z)|$。对 $\tanh$ 有 $\gamma_\phi=1$，对 sigmoid 有 $\gamma_\phi=1/4$。由于 $\|\operatorname{diag}(\phi'(a_k))\|_2\le\gamma_\phi$，

$$
\left\|\frac{\partial h_T}{\partial h_t}\right\|_2
\le\prod_{k=t+1}^{T}\|J_k\|_2
\le\bigl(\gamma_\phi\|W_h\|_2\bigr)^{T-t}.
$$

由此得到一个**充分条件**：若 $\gamma_\phi\|W_h\|_2<1$（对 $\tanh$ 即 $\|W_h\|_2<1$），则长程 Jacobian 的范数按几何速率指数衰减，梯度消失。注意这只是上界充分条件，不是必要条件：$\|W_h\|>1$ 时可能因 $\tanh$ 饱和（$\phi'$ 很小）而仍然衰减；非正规矩阵也可能在 $\|W_h\|>1$ 的情况下出现复杂瞬态。

**线性情形下的精确判据。** 若激活退化为恒等映射 $\phi(z)=z$，则 $J_k=W_h$，$h_T=W_h^{T-t}h_t$。由矩阵幂的谱理论，$\rho(W_h):=\max_i|\lambda_i(W_h)|$ 是渐近增长率：Gelfand 公式给出 $\lim_{n\to\infty}\|W_h^n\|_2^{1/n}=\rho(W_h)$。因此 $\rho(W_h)<1$ 时所有方向渐近衰减，$\rho(W_h)>1$ 时至少存在一个方向按指数增长，$\rho(W_h)=1$ 时可能出现多项式增长（非正规矩阵或 Jordan 块）。若 $W_h=Q\Lambda Q^{-1}$ 可对角化，则 $J_T\cdots J_{t+1}=Q\Lambda^{T-t}Q^{-1}$，每个特征方向上的梯度分量按 $|\lambda_i|^{T-t}$ 缩放，这是“谱半径决定长程记忆”的最清晰情形。

**非线性与瞬态增长。** $\tanh$ 的有界导数避免了无界 Jacobian 的逐元素增长，但它同时带来饱和：当 $|a_k|$ 较大时 $\phi'(a_k)\approx0$，单步因子可以接近零。因此 $\rho(W_h)>1$ 并不必然导致爆炸，若神经元迅速饱和，乘积可能反而消失。反过来，非正规矩阵即使在 $\rho(W_h)\le1$ 时也可产生瞬态增长。例如

$$
W_h=\begin{pmatrix}1&10\\0&1\end{pmatrix},\qquad
W_h^k=\begin{pmatrix}1&10k\\0&1\end{pmatrix},
$$

谱半径为 $1$，但 $W_h^{10}$ 的非对角元为 $100$，范数远大于 $1$。这说明“只看特征值”在多维循环网络中会漏掉短程但不小的放大效应。

### 4. 梯度裁剪

设参数梯度为 $g$（把所有参数梯度展平为一个长度 $P$ 的向量）。全局范数裁剪定义为

$$
g\leftarrow
\begin{cases}
g, & \|g\|_2\le\tau,\\[2pt]
\dfrac{\tau}{\|g\|_2}\,g, & \|g\|_2>\tau,
\end{cases}
$$

其中 $\tau>0$ 是阈值。它把更新方向保留、把步长限制在上界 $\tau$，从而避免单个极端批次把参数推到饱和区或造成数值溢出。逐元素裁剪 $g_i\leftarrow\operatorname{clip}(g_i,-\tau,\tau)$ 是另一种做法，但它会改变梯度方向且对尺度敏感；全局范数裁剪通常更符合“限制整体步长”的意图。裁剪**不改变梯度消失**：若真实梯度已经指数变小，裁剪不会把它放大；它也**不提供无偏估计**，只是优化稳定化手段。过小的 $\tau$ 会使有效学习率骤降，需要与学习率、批次大小和梯度范数监控一起调节。

## 算法、流程与复杂度

### 前向与截断 BPTT 的流程

```text
输入: 序列 x_1..x_T, 初态 h_0, 参数 θ=(W_h,W_x,b_h,W_y,b_y),
      截断窗口长度 k (k=T 表示完整 BPTT), 裁剪阈值 τ
1. 前向遍历 t=1..T:
     a_t ← W_h h_{t-1} + W_x x_t + b_h
     h_t ← φ(a_t)
     p̂_t ← softmax(W_y h_t + b_y); 累计 ℓ_t
2. 将序列划成窗口 [s,e] (长度 k); 对每个窗口从后向前:
     δ ← 0
     for t = e down to s:
       δ ← diag(φ'(a_t)) · (∂ℓ_t/∂h_t + W_h^T δ)
       g_W_h += δ h_{t-1}^T; g_W_x += δ x_t^T; g_b_h += δ
     # 窗口起点 s 的梯度不再回传到 h_{s-1}; 前向的 h_s 仍来自真实 h_{s-1}
3. 汇总所有窗口梯度 g; 若 ||g||_2 > τ: g ← τ g / ||g||_2
4. 用优化器(如 SGD/Adam)更新 θ
输出: 总损失 L 与裁剪后的梯度 g
```

窗口循环里有一个容易忽略的细节：**前向隐状态在窗口之间照常传递**，所以 $h_s$ 的确携带更早的信息；被切断的是反向梯度，$h_{s-1}$ 在计算图中被视为常数。这使 TBPTT 能学习“隐状态如何把短期信息送进未来”，但无法通过梯度直接学习“超过窗口长度的依赖”。

### 复杂度与并行性

记单层隐维度 $d_h$、输入维度 $d_x$、输出词表（或类别数）$V$。单步前向的主要代价是 $W_h h_{t-1}$ 的 $O(d_h^2)$、$W_x x_t$ 的 $O(d_h d_x)$、输出头 $O(d_h V)$（若需要逐 token 分布）；反向传播同阶。因此完整序列训练的时间复杂度为

$$
\mathcal{O}\!\Bigl(T\bigl(d_h d_x+d_h^2+d_h V\bigr)\Bigr),
$$

若只输出一次（如序列分类），去掉 $T d_h V$ 项。全量 BPTT 需要保存所有时间步的隐状态与必要门/激活，显存为 $\mathcal{O}(T d_h)$（加输入与输出激活）；截断窗口 $k$ 只需保留窗口内的激活，反向显存降为 $\mathcal{O}(k d_h)$，但每步总计算仍与序列长度成正比。梯度检查点（activation checkpointing）可在保持完整 BPTT 梯度的前提下把显存从 $\mathcal{O}(T d_h)$ 降到约 $\mathcal{O}(\sqrt{T}d_h)$，代价是额外的重计算时间。

**并行性瓶颈。** 单样本前向必须依次完成 $T$ 次递推：$h_t$ 依赖 $h_{t-1}$，无法像前馈网络的不同层那样并行；计算图关键路径长度为 $T$。可并行的维度只有批量（不同句子）和隐维度（矩阵乘法内部），以及把 $W_x x_t$ 对全部 $t$ 预先算成一个矩阵乘法。反向同样受限于时间步的依赖。因此在小批量、短隐状态或强延迟约束的部署中，GPU 利用率往往受限于时间维；这也是后续注意力/Transformer 与并行扫描类循环模型要解决的核心系统问题（见 [加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment) 与 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)）。

| 方法 | 反向传播跨度 | 每次更新计算 | 激活显存 | 梯度性质 | 适用情形 |
| --- | --- | --- | --- | --- | --- |
| 完整 BPTT | 整个序列 $T$ | $\mathcal{O}(T(\cdots))$ | $\mathcal{O}(T d_h)$ | 对原序列目标是精确梯度 | 短序列、离线训练、需要长程学习 |
| 截断 BPTT（窗口 $k$） | 最近 $k$ 步 | $\mathcal{O}(k(\cdots))$ 每窗口 | $\mathcal{O}(k d_h)$ | 有偏，忽略超过 $k$ 的梯度路径 | 长流、在线/分块训练、显存受限 |
| 完整 BPTT + 梯度检查点 | $T$ | 额外的分段重计算 | 约 $\mathcal{O}(\sqrt{T}d_h)$ | 精确（忽略数值误差） | 需要长程梯度但显存不足 |
| 沿时间前向的实时方法 | 无界但前向递推 | 每步额外前向模式计算 | 低 | 与完整 BPTT 等价但常数高 | 在线学习、无法存历史激活的场景 |

上表最后一行指 RTRL（real-time recurrent learning）类方法：它前向传播“参数对状态的敏感度”而不用存储历史激活，但每步计算随参数量快速增长，实际中远不如 BPTT 常用。BPTT 与它并非两种损失，而是同一梯度的不同计算方式（反向模式与前向模式）。

**初始化与实现要点。** 正交初始化 $W_h$ 使奇异值接近 1，缓解随机初始化使谱半径偏离 1（过大或过小）的问题，但它只控制初始 Jacobian 的范数，不能抵消 $\phi'<1$ 带来的衰减或训练后的漂移。零初始化 $h_0$ 在多数任务上是合理默认；在变长批处理中必须用掩码保证填充位置不贡献损失与梯度。若输出词表很大，$d_h V$ 的 softmax 与梯度会成为主要开销，这也是字符级模型（词表小）与词级模型（词表大）在训练成本上的显著差异。

## 手算示例：标量 RNN 的梯度乘积

### 例 1：消失的梯度乘积

取标量 RNN $h_t=\tanh(w h_{t-1})$（无输入，$h_0=1$）与 $w=0.5$。此时 $J_t=w(1-h_t^2)$。逐步计算：

| $t$ | $h_t=\tanh(0.5h_{t-1})$ | $\phi'(a_t)=1-h_t^2$ | 因子 $J_t=0.5(1-h_t^2)$ |
| ---: | ---: | ---: | ---: |
| 1 | 0.46212 | 0.78645 | 0.39322 |
| 2 | 0.22703 | 0.94846 | 0.47423 |
| 3 | 0.11303 | 0.98722 | 0.49361 |
| 4 | 0.05646 | 0.99681 | 0.49841 |

于是 $\partial h_4/\partial h_0=J_1J_2J_3J_4=0.39322\times0.47423\times0.49361\times0.49841\approx0.0459$；继续乘到第 10 步得

$$
\frac{\partial h_{10}}{\partial h_0}=\prod_{t=1}^{10}0.5(1-h_t^2)\approx 7.16\times10^{-4}.
$$

初始单位扰动经过 10 步只剩下约 $0.07\%$。这就是梯度消失的最小可算实例：**每一步因子都小于 1，连乘使远端梯度指数衰减。** 注意这里的因子小于 1 既来自 $w=0.5$，也来自 $\tanh$ 的导数 $1-h_t^2<1$。

### 例 2：瞬态增长与饱和

同一标量形式改取 $w=2$、$h_0=0.1$，得到：

| $t$ | $h_t$ | $J_t=2(1-h_t^2)$ |
| ---: | ---: | ---: |
| 1 | 0.1974 | 1.9221 |
| 2 | 0.3754 | 1.7181 |
| 3 | 0.6357 | 1.1918 |
| 4 | 0.8542 | 0.5408 |

前三步乘积为 $1.9221\times1.7181\times1.1918\approx3.94>1$，梯度的确被放大；但到第 4 步 $h_t$ 接近 $\tanh$ 的饱和区，因子掉到 $0.5408$，随后继续衰减。这说明两点：**$\tanh$ 的饱和会阻止标量情形无限爆炸**；但**在 saturation 之前存在瞬态放大**。若把激活换成线性，$J_t=w=2$，10 步乘积是 $2^{10}=1024$，这才是矩阵/线性递推中“谱半径大于 1 导致爆炸”的原型。

### 例 3：带输入的标量损失与参数梯度

取 $w=0.5$、$h_0=0$、$x_1=0.5$、$x_2=0$、$t=2$ 时目标为 $y_2=1$，损失 $L=\tfrac12(h_2-1)^2$。前向：

$$
h_1=\tanh(0.5\cdot0+0.5)=\tanh(0.5)=0.46212,\qquad
h_2=\tanh(0.5\cdot0.46212+0)=\tanh(0.23106)=0.22703.
$$

反向：

- $\partial L/\partial h_2=h_2-1=-0.77297$；
- $\partial h_2/\partial a_2=1-h_2^2=0.94846$；
- $a_2=w h_1+x_2$，且 $\partial h_1/\partial w=0$（因为 $h_0=0$），故 $\partial a_2/\partial w=h_1=0.46212$；
- 因此

$$
\frac{\partial L}{\partial w}
=\frac{\partial L}{\partial h_2}\frac{\partial h_2}{\partial a_2}\frac{\partial a_2}{\partial w}
=(-0.77297)(0.94846)(0.46212)\approx-0.3388 .
$$

若 $h_0\ne0$，$\partial a_2/\partial w$ 还要加上 $w\frac{\partial h_1}{\partial w}=w(1-h_1^2)h_0$，这一项正是 BPTT 递推里经由 $h_1$ 的路径。通过这个例子可以核对：参数梯度是“当前步局部梯度 × 沿时间回传的链”，而不是把各步孤立地相加。

## 对比与变体：梯度问题为何出现、何种手段改变什么

| 现象/手段 | 数学来源 | 改变了什么 | 不能解决什么 |
| --- | --- | --- | --- |
| 梯度消失 | $\prod \phi'(a_k)W_h$ 或 $\phi'$ 饱和使因子 $<1$ | — | 长程依赖难以通过梯度学习；远端信息可能仍被前向隐状态携带 |
| 梯度爆炸 | 线性递推 $\rho(W_h)>1$；非正规矩阵瞬态增长；深层乘积 | — | 训练发散、参数饱和；需裁剪/归一化/更好初始化 |
| 梯度裁剪 | 将更新限制在范数球内 | 数值稳定，避免单步爆炸 | 不放大消失的梯度，不改变模型表达能力 |
| 截断 BPTT | 只反向 $k$ 步，切断起点梯度 | 显存/计算可控，支持长流 | 引入偏差；超过 $k$ 的依赖无梯度信号 |
| 正交初始化 | $W_h$ 奇异值为 1，控制初始乘积范数 | 缓解初始化导致的爆炸/消失 | 不抵消激活导数衰减，不保证训练后谱性质 |
| 门控单元（单元 2） | 引入加性状态路径，如 $c_t=f_t\odot c_{t-1}+\cdots$ | 让直接梯度路径近似恒等，更易优化 | 门饱和、输出门与长乘积仍可衰减；非万能 |
| 泄漏/短路连接 | 如 $h_t=(1-\alpha)h_{t-1}+\alpha\phi(\cdot)$ | 提供线性捷径 | 会混合新旧信息，容量与稳定性仍需权衡 |

**为什么不能只靠“换激活函数”？** 若把 $\tanh$ 换成 ReLU，$\phi'$ 在正区间恒为 1，确实能避免一部分饱和导致的衰减；但负区间导数为 0、以及 $W_h$ 的谱性质仍会导致梯度消失/爆炸，ReLU RNN 也可能因状态无界而数值不稳定。这也是门控与残差结构出现的原因，但它们是“改变状态更新”，不只是换一个逐元素函数。

**为什么不能只靠“把序列截短”？** 截断训练窗口可以控制显存与局部梯度，但任务若要求在远处复制 token、保持话题或解析长句结构，模型必须在窗口之外传递信息。此时需要门控、注意力或检索等机制提供额外路径，本单元只负责说明截断的代价与边界。

## 成立条件、误区与反例

1. **误区：“梯度消失意味着 RNN 不能记住长距离信息。”** 这是把“优化困难”说成“表示不可能”。前向隐状态确实可以携带很久之前的信息（尤其当权重/输入使其处于记忆状态），缺少的是让远端误差有效传到早期参数的梯度。另一方面，若依赖长度远超容量，即使梯度不消失，有限隐维度也可能无法无损表示——这是容量问题，与梯度问题是两回事。
2. **误区：“$\|W_h\|_2<1$ 是梯度消失的充要条件，$\rho(W_h)>1$ 必然爆炸。”** 范数界只是充分条件；非线性饱和可使大权重也衰减。谱半径判据对线性递推严格成立，对 $\tanh$ 网络只给出局部直觉。非正规矩阵在 $\rho\le1$ 时也能出现瞬态增长（上面的 $W_h=\begin{pmatrix}1&10\\0&1\end{pmatrix}$ 就是反例），而 $\rho>1$ 的方向可能被饱和打断。
3. **误区：“截断 BPTT 与完整 BPTT 只是速度不同。”** 截断改变了优化目标：它优化的是被截断计算图上的代理梯度，丢弃超过窗口的路径，因而是有偏的。隐藏状态在窗口间前向传递并不能把梯度带过窗口边界；若任务依赖长度大于 $k$，模型可能学不到相应信号。
4. **误区：“梯度裁剪同时解决爆炸和消失。”** 裁剪只做尺度上限约束，方向不变、不会放大；它甚至可能因阈值过小使有效步长不足。诊断时应分别监控不同层的梯度范数、激活饱和比例与损失曲线，而不是只看是否加了裁剪。
5. **误区：“RNN 一定比 Transformer 慢/差。”** 在训练阶段，时间维的顺序依赖确实限制了并行；但单步推理的状态更新为 $\mathcal{O}(1)$（固定维度），状态显存为 $\mathcal{O}(d_h)$、不随序列长度线性增长（线性增长的典型是 Transformer 的 KV 缓存），小批量/流式场景有优势。复杂度比较要区分训练并行、推理延迟、内存占用与硬件实现，不能只比较“是否有循环”这一标签。
6. **反例：“梯度逐元素都不大，所以整体安全。”** 参数梯度是 $\sum_t\delta_t h_{t-1}^\top$，不同步可能同号累加；即使每步激活导数小，矩阵乘积的瞬态放大也可能导致整体范数大。基于全局范数的监控与裁剪比逐元素检查更可靠。
7. **边界：“BPTT 等于普通反向传播吗？”** 在给定展开计算图上是的；但若实现里重置隐状态、截断梯度、共享参数的梯度累加写错，得到的就不是正确 BPTT。常见实现错误包括忘记对 $h_0$ 或参数累加、在填充位置仍计入损失、窗口边界把前向隐状态也错误地 detach 掉（前向必须保留，反向才切断）。

## 前沿与开放问题

本单元的 BPTT 与连乘 Jacobian 问题在 2024 年后并没有“过时”，而是以线性递归/状态空间模型和并行扫描的形式重新出现。以下工作均来自给定来源表，注意区分同行评议与预印本：

- **Mamba-2 / 结构化状态空间对偶**：Mamba-2 在 ICML 2024 提出将选择性状态空间与注意力统一的结构化状态空间对偶（SSD），用并行扫描与分块矩阵算法实现线性时间的序列建模（[Dao & Gu, 2024](source:mamba2-2024)，ICML 2024，同行评议）。它不再只依赖逐个时间步的朴素递归实现，而是利用结构化矩阵形式并行计算并完成反向；但“状态如何跨时间传递、梯度如何稳定”的问题仍与 BPTT 的核心关切相通。
- **线性注意力**：更早的线性注意力工作把 softmax 核分解为特征映射，把注意力写成可递推的线性状态更新（[Katharopoulos et al., 2020](source:linear-attn-2020)，ICML 2020，同行评议）。它说明“循环状态 + 并行训练”并非不可兼得；在 2024 后的序列架构讨论中仍是重要背景。
- **状态跟踪的表达力边界**：Merrill 等证明状态空间模型在状态跟踪任务上存在与 Transformer 类似的限制（[Merrill et al., 2024](source:illusion-state-ssm-2024)，ICML 2024，同行评议）。这提醒我们：把 RNN 的递归推广为线性 SSM，并不会自动获得“无限精确记忆”；可表达性、可学习性与长度泛化是三个不同问题。
- **混合架构的工程路线**：Jamba 等将 Transformer 与 Mamba 层交错，目标是在长上下文下降低推理成本并保持质量（[Lieber et al., 2024](source:jamba-2024)，arXiv 预印本）。这是工程折中而非对“循环 vs 注意力”的终局答案，具体任务的收益仍依赖数据与实现。

开放问题包括：（1）在长序列上，非线性 RNN 的优化困难究竟主要来自梯度消失、初始化/条件数，还是状态容量与数据分布？（2）线性递归/SSM 能否在需要精确检索与复制（associative recall）的任务上匹配注意力，理论条件是什么？（3）并行扫描与分块算法如何与门控/选择性机制结合，才能同时获得稳定性与表达能力？（4）如何诊断模型“记住了位置”与“学会了依赖”之间的差别？这些问题没有单一实验定论，阅读论文时应检查任务、长度外推设置、基线是否使用注意力以及评估协议。

## 自测与面试追问

以下为自测题（非企业真题），用于检查概念、推导与设计能力；先独立作答再对照要点。

1. **概念题：参数共享为什么让 RNN 能处理变长序列？它与“每步一个独立参数”相比有什么统计优势与限制？**  
   要点：同一函数 $h_t=\phi(W_h h_{t-1}+W_x x_t+b)$ 可作用于任意长度 $T$；共享参数减少参数量，使同一转移规律在不同位置被更多样本约束，具有时间平移归纳偏置。限制是时间齐次假设可能不成立（位置相关的行为、非平稳分布），且固定维度隐状态是信息瓶颈；变长批处理需要掩码。

2. **推导题：写出 $\delta_t=\partial L/\partial a_t$ 的 BPTT 递推，并说明 $\partial L/\partial W_h$ 为什么是各步外积之和。**  
   要点：$\delta_t=\operatorname{diag}(\phi'(a_t))(g_t+W_h^\top\delta_{t+1})$，$\delta_{T+1}=0$；因为 $a_t=W_h h_{t-1}+\cdots$ 对 $W_h$ 的偏导是 $h_{t-1}$ 的线性映射，而同一 $W_h$ 被所有 $t$ 使用，链式法则求和得到 $\sum_t\delta_t h_{t-1}^\top$。

3. **计算题：对 $h_t=\tanh(0.5h_{t-1})$、$h_0=1$，计算 $J_1$ 与 $\partial h_2/\partial h_0$，并解释为什么继续增加步数会快速趋零。**  
   要点：$h_1=\tanh(0.5)=0.46212$，$J_1=0.5(1-0.46212^2)=0.39322$；$h_2=0.22703$，$J_2=0.47423$，乘积 $0.39322\times0.47423\approx0.1865$。随着 $h_t\to0$，$J_t\to0.5$，连乘每步约乘 $0.5$，所以指数衰减；若 $h_t$ 初始较大，$\tanh$ 饱和还会使早期因子更小。

4. **诊断题：训练一个字符级语言模型时，短序列损失下降正常，但模型无法复现 50 步之前的括号配对/引号匹配。列出至少三个可能原因与对应检查。**  
   要点：可能是梯度消失（门控/初始化、梯度范数随距离、截断窗口是否小于 50）、隐状态容量或训练数据不足、模型更偏向局部统计（检查注意/门控消融）；也可能是评估方式只在长序列测试上出现分布偏移、填充掩码或位置处理错误。对应实验：关闭截断做小规模完整 BPTT、监控各时间步梯度范数、增大隐维度、加入门控/注意力或专用记忆结构。

5. **设计题：你需要在 100 万 token 的日志流上在线更新模型，显存只能保留当前窗口。你会如何设置截断 BPTT，并说明它与完整 BPTT 的目标差异与可能后果？**  
   要点：选择窗口 $k$（如数百步），前向保留隐状态跨窗口传递，反向在每个窗口起点切断；可用重叠窗口与梯度累积减少拼接偏差。它最小化的是截断代理目标，超过 $k$ 的梯度路径缺失；后果是长程依赖学得慢或学不到，需监控长窗口基线并在必要时使用门控/注意力/稀疏检索、或定期做更长窗口校准。

## 参考资料与覆盖检查

- [The Unreasonable Effectiveness of Recurrent Neural Networks](source:karpathy-rnn)（Karpathy, 2015，工程博客）：字符级 RNN 的定性实验与生成样例，帮助建立直觉；属于一手工程博客而非受控研究，不能用来支持精确的“记忆长度”结论。
- [Speech and Language Processing (3rd ed. draft)](source:slp3)（Jurafsky & Martin，2026 草案，教材）：RNN、BPTT、LSTM/GRU 与 seq2seq 的教材讲述，适合核对符号与基本结论。
- [Recurrent Neural Network Based Language Model](source:mikolov-2010-rnnlm)（Mikolov et al., 2010，Interspeech，同行评议）：RNN 语言模型的原始工作，说明隐状态语言模型的应用背景。
- [Transformers are SSMs](source:mamba2-2024)（Dao & Gu, 2024，ICML，同行评议）：结构化状态空间对偶与并行序列建模，反映循环/状态更新问题在当代架构中的延续。
- [The Illusion of State in State-Space Models](source:illusion-state-ssm-2024)（Merrill et al., 2024，ICML，同行评议）：状态空间模型状态跟踪的表达力限制，提醒“状态更大/更结构化”不等于解决所有长程问题。

**覆盖检查。** 本单元对应知识要点：① 隐状态递推 $h_t=f(h_{t-1},x_t)$ 与参数共享——见“定义、符号与假设”与“推导 1–2”；② 沿时间展开的 BPTT 与截断策略——见“推导 3”“算法、流程与复杂度”与手算示例；③ 梯度消失/爆炸、梯度裁剪与长程依赖——见“推导 3–4”“成立条件、误区与反例”；④ 循环结构逐步计算带来的并行瓶颈——见“复杂度与并行性”及前沿讨论。与相邻单元的边界：本单元只讨论基础递归与 BPTT，不展开门控单元（[LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)）、不定义编码器—解码器（[编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder)）、不推导注意力（[加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment)）；通用反向传播与计算图见 [反向传播与计算图](unit:fnd.dl.neural.backprop)，RNN 语言模型的困惑度与训练目标见 [神经语言模型：NPLM 与 RNN LM](unit:fnd.nlp.lm.neural)，SSM 与混合架构见 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)。本页复核日期为 2026-12-23。
