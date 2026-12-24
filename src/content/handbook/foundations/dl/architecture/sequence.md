---
uid: fnd.dl.architecture.sequence
kind: unit
title: 序列架构、状态空间模型与混合架构
description: 梳理从 RNN、线性注意力、S4 到 Mamba、Mamba-2 与 Jamba 的序列架构谱系，推导循环化对偶、长卷积与并行扫描，并用复杂度表和手算示例说明并行训练、状态与长程记忆的取舍。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要序列架构谱系：并行性、状态与长程记忆

序列建模——语言、语音、时间序列、基因序列、代码——同时面对四个互相拉扯的要求：**训练要能并行**、**每步计算与内存要可扩展**、**长程依赖要能被记住**、**流式推理要有界状态**。循环网络（RNN/LSTM）用固定隐藏状态逐步读取序列，推理状态小、天然支持流式，但训练必须沿时间步串行，梯度经长时间连乘容易衰减或爆炸；Transformer 用全局自注意力让所有位置两两交互，训练可并行、长程访问直接，但注意力矩阵带来 $O(L^2)$ 的时间与内存成本，自回归推理还要维护随上下文增长的 KV 缓存。

状态空间模型（SSM）与线性注意力试图在两者之间找第三条路：用**线性递推状态**压缩历史，使训练时可以用卷积或并行扫描并行化、推理时保持固定状态；选择性状态空间（Mamba）进一步让状态的转移随输入变化，以内容相关的“记忆开关”弥补固定线性系统的表达不足；Mamba-2 又用结构化矩阵对偶把 SSM 与（带结构化掩码的）线性注意力统一到同一套矩阵收缩语言。与此同时，Jamba 等混合架构把少量全注意力层与大量 Mamba 层交错，希望同时获得精确检索能力与长上下文吞吐。

本单元只梳理**序列架构谱系与归纳偏置**，并推导理解这些架构所需的核心公式与复杂度：RNN/LSTM/GRU 的门控细节与 BPTT 属于 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) 及其中 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt)、[LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)；注意力的 Q/K/V、多头、掩码数学属于 [注意力机制](topic:core.arch.attention)；S4/Mamba/RWKV/RetNet 的 Kernel 优化、KV 缓存与长上下文工程实现属于 [状态空间模型、线性注意力与循环替代](unit:core.arch.efficient.ssm) 与 [混合架构与当前取舍](unit:core.arch.efficient.hybrid)。本单元不复述 LSTM 基础，也不展开工程内核实现。

学完本单元，你应该能够：

- 画出序列架构的谱系，解释训练并行性、状态大小、复杂度与长程记忆之间的关系；
- 从注意力公式推导线性注意力的核化与循环化对偶，并说明它和 softmax 注意力的区别；
- 推导连续时间 SSM 的零阶保持离散化、LTI 情形下的长卷积核，以及 S4 的结构化状态矩阵与 HiPPO 记忆设计；
- 解释选择性状态空间如何破坏时间不变性、为什么需要并行扫描与硬件感知 kernel，以及 Mamba-2 的 SSD 对偶；
- 用统一维度比较 RNN、注意力、S4、Mamba、Mamba-2 与混合架构，并认识长上下文评估的边界与形式化限制。

先修内容包括 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)（尤其是 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)）、[注意力机制](topic:core.arch.attention)（至少理解 $QK^\top$ 注意力与因果掩码）、[线性代数与矩阵分析](topic:fnd.math.linear) 中的矩阵幂、特征分解与张量收缩（见 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)），以及 [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization) 中与架构稳定性相关的内容。若对“RNN 为什么难并行”还不清楚，可先阅读 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt)。

## 先修与直觉：笔记本、全文检索与结构化账本

把处理序列想象成做读书笔记：

- **RNN/LSTM** 像一页随时更新的笔记本：每读一个词，就把旧笔记与新词压缩成新的摘要，只保留固定大小的状态。优点是内存恒定、可以边走边写；缺点是写满后早期细节被覆盖，且必须按顺序一页页写，难以同时处理所有词。
- **全局注意力（Transformer）** 像把整本书摊开做全文检索：每个当前位置用查询向量去匹配所有历史位置，按相似度加权读取原文。优点是任意距离的信息都能精确被取用、训练时可同时计算所有位置；缺点是每次检索要扫描全书，注意力矩阵随长度平方增长，推理时要保存所有历史位置的 KV。
- **线性注意力** 像把“相似度加权求和”重新组织成可累加的账本：把键和值的外积累加成一个固定大小的状态矩阵，查询时只需与这个状态相乘。它把全文检索变成固定容量摘要，计算随长度线性增长，但相似度核被换成可分解的特征映射，不再是 softmax。
- **状态空间模型（S4）** 像一个由微分方程控制的结构化账本：状态按精心设计的矩阵 $A$ 演化，历史信息按多项式/指数基函数投影到状态中；当参数不随时间变化时，整个输出等于输入与一个长卷积核的卷积，因此训练可用 FFT 并行。**选择性 SSM（Mamba）** 让账本的更新速率和读写权重取决于当前输入，像“遇到重要内容才用力记”，表达力更强，但破坏了时间不变性，必须用并行扫描而不是单一卷积核。
- **混合架构（Jamba 等）** 像同时保留少量全文检索页和大量摘要账本：用少量注意力层负责精确复制/检索，用大量状态空间层负责长上下文吞吐。

这些直觉的边界必须明确：固定状态不等于无限记忆；线性注意力不是 softmax 注意力的无损加速；S4 的“长卷积”只适用于线性时不变系统；并行扫描不是免费的，深度 $O(\log L)$ 仍需要 $O(L)$ 的工作量与高带宽；混合架构不是简单叠加就更好。下面的定义和推导会把每个直觉变成可检验的公式。

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="seq-title seq-desc" xmlns="http://www.w3.org/2000/svg">
<title id="seq-title">序列架构的三种信息流</title>
<desc id="seq-desc">左侧是循环网络沿时间链逐步传递隐藏状态；中间是注意力每个位置连接所有历史位置；右侧是状态空间模型用固定维度状态和结构化矩阵进行线性递推，同时可写成输入与长卷积核的卷积。</desc>
<g stroke="#8aa0b3" stroke-width="1.5" fill="none">
<circle cx="50" cy="90" r="11"/><circle cx="110" cy="90" r="11"/><circle cx="170" cy="90" r="11"/><circle cx="230" cy="90" r="11"/>
<path d="M61 90 H99" marker-end="url(#seq-a)"/><path d="M121 90 H159" marker-end="url(#seq-a)"/><path d="M181 90 H219" marker-end="url(#seq-a)"/>
<rect x="92" y="125" width="96" height="24" rx="4"/><text x="102" y="142" font-size="11" fill="#152234" font-family="sans-serif">h_t = f(h_{t-1}, x_t)</text>
<circle cx="340" cy="55" r="10"/><circle cx="410" cy="55" r="10"/><circle cx="480" cy="55" r="10"/><circle cx="550" cy="55" r="10"/>
<line x1="340" y1="65" x2="550" y2="55"/><line x1="410" y1="65" x2="550" y2="55"/><line x1="480" y1="65" x2="550" y2="55"/><line x1="550" y1="65" x2="340" y2="55"/>
<rect x="330" y="125" width="180" height="24" rx="4"/><text x="342" y="142" font-size="11" fill="#152234" font-family="sans-serif">softmax(QK^T / sqrt(d)) V</text>
<rect x="560" y="90" width="130" height="64" rx="8"/>
<text x="575" y="116" font-size="12" fill="#152234" font-family="sans-serif">x_t = A x_{t-1} + B u_t</text>
<text x="575" y="138" font-size="12" fill="#152234" font-family="sans-serif">y_t = C x_t + D u_t</text>
<path d="M580 160 H670" marker-end="url(#seq-a)"/>
</g>
<defs><marker id="seq-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="#152234" font-size="12" font-family="sans-serif">
<text x="30" y="30">RNN/LSTM：顺序状态压缩</text>
<text x="350" y="30">Attention：全局内容路由</text>
<text x="590" y="30">SSM：线性递推 / 长卷积</text>
<text x="80" y="210">训练串行 O(L d²)</text>
<text x="340" y="210">训练并行 O(L² d)</text>
<text x="580" y="210">训练扫描/FFT，推理定长状态</text>
</g>
</svg>
<figcaption>

图 1：三类序列信息流。循环网络把历史压入固定状态并顺序更新；注意力让每个位置与所有历史位置按内容相似度交互；状态空间模型用线性递推状态，在线性时不变情形下等价于输入与长卷积核的卷积。线性注意力、选择性与混合架构是在这些极端之间的谱系位置。

</figcaption>
</figure>

## 定义、符号与假设

设输入序列为 $u_1,\dots,u_L$，每步输入 $u_t\in\mathbb{R}^{d_{\text{in}}}$，输出 $y_t\in\mathbb{R}^{d_{\text{out}}}$，模型宽度为 $d$，序列长度为 $L$，状态维度为 $N$（状态空间模型）；注意力头的查询/键/值维度记为 $d_k=d_v=d/h$（$h$ 为头数）。

**循环网络。** 一般递推为

$$
h_t=f_\theta(h_{t-1},u_t),\qquad y_t=g_\theta(h_t),\qquad h_t\in\mathbb{R}^{d},
$$

参数 $\theta$ 在所有时间步共享；最简单的线性递归是 $h_t=A h_{t-1}+B u_t$。RNN 的梯度沿时间反向传播，雅可比连乘 $\prod_{k}\partial h_{t+1}/\partial h_k$ 导致长程梯度消失/爆炸；LSTM/GRU 用门控缓解，具体实现见 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)。

**缩放点积注意力与因果掩码。** 对输入序列 $X\in\mathbb R^{L\times d}$，投影得到 $Q,K,V\in\mathbb R^{L\times d_k}$（多头时对各头分别计算），

$$
\alpha_{ts}=\frac{\exp(q_t^\top k_s/\sqrt{d_k})}{\sum_{s'=1}^{L}\exp(q_t^\top k_{s'}/\sqrt{d_k})},\qquad
y_t=\sum_{s=1}^{L}\alpha_{ts}v_s.
$$

因果解码器要求 $s\le t$，令 $s>t$ 的 $\alpha_{ts}=0$（在 softmax 前把 logits 置为 $-\infty$）；训练时所有位置可并行计算，复杂度 $O(L^2 d)$ 时间、$O(L^2)$ 中间内存（IO 感知分块可降低显存占用但不改变 $L^2$ 乘加）。注意力的具体推导、多头与掩码见 [注意力机制](topic:core.arch.attention) 与 [自注意力、交叉注意力与掩码](unit:core.arch.attention.cross)。

**线性注意力。** 取特征映射 $\phi:\mathbb R^{d_k}\to\mathbb R^{d_\phi}$（通常逐元素非线性并保持正值），把 softmax 核替换为可分解核：

$$
\hat\alpha_{ts}=\frac{\phi(q_t)^\top\phi(k_s)}{\sum_{s'=1}^{t}\phi(q_t)^\top\phi(k_{s'})},\qquad
y_t=\frac{\sum_{s=1}^{t}\bigl(\phi(q_t)^\top\phi(k_s)\bigr)v_s}{\sum_{s=1}^{t}\phi(q_t)^\top\phi(k_s)}.
$$

定义状态矩阵 $S_t\in\mathbb R^{d_\phi\times d_v}$ 与归一化向量 $z_t\in\mathbb R^{d_\phi}$：

$$
S_t=\sum_{s=1}^{t}\phi(k_s)v_s^\top,\qquad
z_t=\sum_{s=1}^{t}\phi(k_s),\qquad
y_t=\frac{\phi(q_t)^\top S_t}{\phi(q_t)^\top z_t+\epsilon}.
$$

它们满足递推 $S_t=S_{t-1}+\phi(k_t)v_t^\top$、$z_t=z_{t-1}+\phi(k_t)$，这是“注意力—循环”对偶的核心（[Katharopoulos et al., 2020](source:linear-attn-2020)）。线性注意力用 $O(Ld_\phi d_v)$ 时间与 $O(d_\phi d_v)$ 推理状态替代 $O(L^2)$ 注意力矩阵，但改变了相似度核，通常需要比标准注意力更大的特征维度或特定特征映射来维持表达力。

**连续与离散状态空间模型。** 单通道（多通道时逐通道并行或带混合）连续时间线性系统为

$$
\frac{dx(t)}{dt}=A x(t)+B u(t),\qquad
y(t)=C x(t)+D u(t),
$$

其中 $x(t)\in\mathbb R^N$，$A\in\mathbb R^{N\times N}$，$B\in\mathbb R^{N\times 1}$，$C\in\mathbb R^{1\times N}$，$D\in\mathbb R$ 为直连通路。选择步长 $\Delta>0$ 并采用零阶保持（ZOH，假设区间内输入恒定），得到离散递推

$$
x_t=\bar A x_{t-1}+\bar B u_t,\qquad
y_t=C x_t+D u_t,
$$

$$
\bar A=\exp(\Delta A),\qquad
\bar B=\left(\int_0^\Delta e^{A\tau}d\tau\right)B
=A^{-1}\bigl(e^{\Delta A}-I\bigr)B
$$

（$A$ 可逆时；否则用级数 $\sum_{k\ge0}\frac{\Delta^{k+1}A^k}{(k+1)!}B$ 或数值近似）。当 $A$ 的特征值实部为负且 $\Delta>0$ 时，离散化后 $\bar A$ 的特征值在单位圆内，状态稳定衰减；若特征值接近 0 或正实部，记忆要么过快衰减要么爆炸。$D$ 是当前输入的直连项，不进入状态记忆；后文推导卷积核时先令 $D=0$ 或把 $D$ 作为延迟 0 的额外项。

**关键性质：线性时不变（LTI）与选择性。** 若 $\bar A,\bar B,C$ 不随 $t$ 或输入变化，称系统**线性时不变（LTI）**；此时从零初始状态出发，输出可写成输入与核 $K_i=C\bar A^i\bar B$ 的因果卷积（长卷积）。若 $\Delta_t,B_t,C_t$ 是输入 $u_t$ 的函数（如 Mamba 的选择机制），系统变成输入相关的时变递推：$x_t=\bar A_t x_{t-1}+\bar B_t u_t$，一般不能再写成单一卷积核，但仍是线性递归，可用并行扫描在训练时并行计算（[Gu & Dao, 2023](source:mamba-2023)）。

**S4 的结构化状态矩阵。** S4 用 HiPPO 初始化 $A$，并把 $A$ 参数化为对角加低秩（DPLR，diagonal plus low-rank）：

$$
A=\Lambda-PQ^\top,
$$

其中 $\Lambda$ 为对角矩阵，$P,Q$ 为低秩因子。这样的结构使 $(I-zA)^{-1}$ 可通过 Woodbury 公式与 Cauchy 核计算，从而在准线性时间内得到长卷积核并做 FFT 卷积（[Gu et al., 2021](source:s4-2021)）。HiPPO 的动机是让状态成为历史信号在多项式基下的最优投影：随着新输入到来，连续时间状态以 ODE 形式更新，使有限维状态尽量保留过去窗口的积分信息（[Gu et al., 2020](source:hippo-2020)）。

**Mamba-2 与 SSD。** 当每头采用标量衰减 $a_t$ 时，递推写成

$$
h_t=a_t h_{t-1}+B_t u_t,\qquad
y_t=C_t^\top h_t,
\qquad h_t,B_t,C_t\in\mathbb R^N,\ a_t\in\mathbb R,
$$

（这里为单通道/单头记号，多通道与多头类似）。展开得

$$
y_t=\sum_{s=1}^{t} C_t^\top\left(\prod_{k=s+1}^{t}a_k\right)B_s u_s
=\sum_{s=1}^{t} M_{ts}u_s,\qquad
M_{ts}=C_t^\top\left(\prod_{k=s+1}^{t}a_k\right)B_s\quad(s\le t).
$$

矩阵 $M$ 是下三角且具有“1-半可分（1-semiseparable）”结构：对角块以上的非对角块可由 $C_t^\top$ 与 $B_s$ 的外积经标量衰减连接。它同时对应两种算法：按递归/扫描求值只需 $O(L N)$（对每通道），按矩阵形式构造 $M$ 是 $O(L^2)$ 但可写成带衰减掩码的 $QK^\top$ 型矩阵乘；结构化状态空间对偶（SSD）用分块算法在块内走二次矩阵乘、块间传递状态，从而利用 Tensor Core 并保持线性复杂度（[Dao & Gu, 2024](source:mamba2-2024)）。

**混合架构。** 把注意力层与 SSM 层按比例交错，例如 Jamba 将少量 Transformer 层与大量 Mamba 层组合，并在部分层使用混合专家（MoE）FFN（[Lieber et al., 2024](source:jamba-2024)）。定义混合比例 $r=N_{\text{attn}}/N_{\text{ssm}}$、层放置策略（规则周期 vs 学习/启发式）与门控/归一化方式；这些是设计变量，不是单一公式。

**假设与区分。** 上述推导默认：输入按时间顺序排列、因果掩码在 $s\le t$ 上求和、初始状态 $x_0=0$（若需要可学习初态则额外加项）；“线性”指状态更新对 $x$ 和 $u$ 线性，模型仍可在前后接非线性投影/门控；“并行”指算法层面的可并行度，不保证硬件上免费。我们严格区分定义（上述公式）、定理/恒等式（长卷积展开、ZOH 公式、状态对偶）、论文报告的实验结论（速度、质量）与经验启发（架构选择）。

## 推导：线性注意力循环化、SSM 长卷积与状态空间对偶

### 1. 复杂度与并行性的来源

先看三种基本形态。对长度为 $L$、宽度为 $d$ 的序列：

- **注意力**：$QK^\top$ 是 $L\times L$ 矩阵乘，耗时 $O(L^2d)$；softmax 与加权求和为 $O(L^2d)$；训练可沿 $L$ 并行（矩阵乘），但内存与计算随 $L^2$ 增长。
- **循环网络**：每步需要 $d\times d$ 的矩阵-向量乘，$L$ 步共 $O(Ld^2)$；训练沿时间串行（除非把线性递推改写为扫描），推理只需 $O(d)$ 状态但长程记忆受固定状态容量限制。
- **线性递推/SSM**：若转移是线性的且规模为 $N$，每步 $O(dN)$，总 $O(LdN)$；训练可以用并行扫描或（LTI 时）FFT 卷积并行化；推理状态大小 $O(dN)$。

关键观察：**注意力的每 token 成本随 $L$ 增长（$O(Ld)$），循环/SSM 的每 token 成本与 $L$ 无关（$O(d^2)$ 或 $O(dN)$）**；代价是循环/SSM 把历史压进固定状态，而注意力保留所有历史位置（直到 KV 缓存被压缩或丢弃）。并行性的差别来自递推依赖：$x_t$ 依赖 $x_{t-1}$，但若递推是线性的，就能把“前缀和”重排成结合律运算，用并行扫描在 $O(\log L)$ 深度内完成。

### 2. 线性注意力的核化与循环化推导

从注意力出发，把 softmax 核 $\exp(q_t^\top k_s/\sqrt{d_k})$ 换成可分解核 $\phi(q_t)^\top\phi(k_s)$，并只对 $s\le t$ 求和（因果）。分子为

$$
\sum_{s=1}^{t}\bigl(\phi(q_t)^\top\phi(k_s)\bigr)v_s
=\sum_{s=1}^{t}\sum_{i=1}^{d_\phi}\phi(q_t)_i\phi(k_s)_i\,v_s
=\sum_{i=1}^{d_\phi}\phi(q_t)_i\left(\sum_{s=1}^{t}\phi(k_s)_i v_s^\top\right)
=\phi(q_t)^\top S_t,
$$

其中 $S_t=\sum_{s\le t}\phi(k_s)v_s^\top$。分母同理为 $\phi(q_t)^\top z_t$，$z_t=\sum_{s\le t}\phi(k_s)$。于是：

- **训练并行形式（对给定 $t$ 一次性求和）**：计算所有 $S_t$ 可用前缀和/扫描在 $O(Ld_\phi d_v)$ 内完成，无需 $L\times L$ 矩阵；若用矩阵形式 $S_t$ 的更新也是累加外积。
- **循环形式（逐 token 更新）**：$S_t=S_{t-1}+\phi(k_t)v_t^\top$，$z_t=z_{t-1}+\phi(k_t)$，$y_t=\phi(q_t)^\top S_t/(\phi(q_t)^\top z_t+\epsilon)$。增量解码时每步只需 $O(d_\phi d_v)$ 时间与固定状态内存，不再随历史长度增长。
- **代价**：特征映射 $\phi$ 决定了可表达的相似度核。若 $\phi$ 取恒等映射且不要求非负，权重可能出现负值；常用 $\phi(x)=\operatorname{elu}(x)+1$、ReLU 或随机傅里叶特征等，但有限维特征映射并不能精确复现 softmax 核（softmax 需要指数级/无限维近似），因此线性注意力是与 softmax 注意力不同的模型族，而不是无损加速（[Katharopoulos et al., 2020](source:linear-attn-2020)）。另外，softmax 对 logits 平移不变、数值上通过减最大值稳定；线性注意力的归一化 $\phi(q_t)^\top z_t$ 需保证为正且可能接近零，数值稳定与特征尺度需额外处理。

### 3. 并行扫描：把递推变成结合律前缀计算

考虑仿射线性递推 $h_t=A_t h_{t-1}+b_t$（$b_t=\bar B_t u_t$）。把它写成一个“变换对” $(A_t,b_t)$，先执行第 1 步再执行第 2 步的复合为

$$
(A_2,b_2)\circ(A_1,b_1)
=\bigl(A_2A_1,\;A_2 b_1+b_2\bigr).
$$

检查结合律：

$$
\bigl((A_3,b_3)\circ(A_2,b_2)\bigr)\circ(A_1,b_1)
=(A_3A_2,b_3+A_3b_2)\circ(A_1,b_1)
=(A_3A_2A_1,\;A_3A_2b_1+A_3b_2+b_3),
$$

而 $A_3\circ(A_2\circ A_1)$ 给出相同结果，因此可用 **Blelloch 并行前缀扫描**（或 Hillis–Steele）在深度 $O(\log L)$、总工作量 $O(L)$（对每个通道的状态维度为 $N$）内得到所有前缀状态 $h_1,\dots,h_L$。注意：

- 扫描要求转移是线性的且系数可组合；非线性激活不能放进扫描内部（只能放在 SSM 层之外，或使用门控/局部非线性）。
- 对 Mamba 的输入相关 $A_t$（由 Δ 控制），扫描仍然成立，因为 $A_t$ 是已知的、随 $t$ 变化的矩阵/标量；但组合时需要计算 $A_2A_1$（状态维 $N$ 的矩阵乘），代价是 $O(L N^3)$ 若 $A_t$ 是稠密矩阵。Mamba 把 $A$ 限制为对角/标量结构，使组合只需逐元素乘，恰好配合硬件友好。
- 并行扫描的“深度 $O(\log L)$”不等于免费：总工作量 $O(L)$ 与串行相同，常数可能更大，且内存访问模式、中间状态存储与重计算在 GPU 上决定实际速度；Mamba 的硬件感知 kernel 把状态保留在 SRAM、在反向时重计算中间量，避免物化每步的 $L\times N$ 状态表。

### 4. 连续 SSM 的离散化与长卷积

**ZOH 推导。** 在区间 $[t-1,t]$ 上假设输入恒为 $u_t$，解线性 ODE：

$$
x(t)=e^{\Delta A}x(t-1)+\int_0^\Delta e^{\tau A}B\,u_t\,d\tau
=\bar A x_{t-1}+\bar B u_t,
$$

其中 $\bar A=e^{\Delta A}$，$\bar B=\int_0^\Delta e^{\tau A}d\tau\,B$。若 $A$ 可逆，$\int_0^\Delta e^{\tau A}d\tau=A^{-1}(e^{\Delta A}-I)$，得前述公式；若 $A$ 不可逆，按泰勒级数 $\sum_{k=0}^{\infty}\frac{\Delta^{k+1}A^k}{(k+1)!}$ 计算。对对角矩阵 $A$，每个分量独立计算 $\bar A_{ii}=e^{\Delta\lambda_i}$、$\bar B_{ii}=(e^{\Delta\lambda_i}-1)/\lambda_i\cdot B_i$；这也是 Mamba 用对角 $A$ 使离散化廉价的原因（实际实现中常用与结构匹配的简化，如 $\bar B_t\approx\Delta_t B_t$，需以具体论文/代码为准）。

**长卷积展开。** 设 $x_0=0$，$D=0$，则

$$
x_1=\bar B u_1,\quad
x_2=\bar A\bar B u_1+\bar B u_2,\quad
x_t=\sum_{s=1}^{t}\bar A^{t-s}\bar B u_s,
$$

$$
y_t=C x_t=\sum_{s=1}^{t}\underbrace{\bigl(C\bar A^{t-s}\bar B\bigr)}_{K_{t-s}}u_s
=(K*u)_t,
$$

其中核 $K_i=C\bar A^i\bar B$（$i\ge0$）。因此 LTI SSM 的前向等价于因果卷积；若已有长度 $L$ 的核，可用 FFT 在 $O(L\log L)$ 内完成整段卷积（训练时），而生成核本身对一般稠密 $A$ 需要计算矩阵幂 $O(LN^2)$ 或递推 $O(LN^2)$；S4 的 DPLR 结构把核的计算降到准线性（[Gu et al., 2021](source:s4-2021)）。生成函数关系为

$$
\hat K(z)=\sum_{i\ge0}K_i z^i
=C\left(\sum_{i\ge0}(z\bar A)^i\right)\bar B
=C(I-z\bar A)^{-1}\bar B,
$$

（若含 $D$ 项则在 $i=0$ 加 $D$）。这个公式把“长卷积核”变成矩阵求逆（或特征值展开 $\sum_i \frac{C v_i w_i^\top B}{1-z\lambda_i}$），是结构化 SSM 能高效计算核的代数出发点：对角情形就是 $N$ 个标量分式之和，DPLR 情形用 Woodbury 与 Cauchy 矩阵求值。

**HiPPO 记忆。** 如果把 $A$ 随机初始化，长序列上 $\bar A^i$ 的特征值要么迅速衰减（忘记历史），要么数值爆炸；HiPPO 从“在线最优多项式投影”出发构造 $A,B$：状态 $x(t)$ 的 $N$ 个分量是最近历史 $u(\le t)$ 在一组正交多项式基下的系数，基与权重根据连续缩放窗口（如 LegS）选择，使有限状态尽量保留各时间尺度的积分信息。S4 用 HiPPO-LegS 初始化 $A$ 并学习参数，使模型在长程依赖任务（如 Path-X、Long Range Arena）上显著优于循环与通用注意力基线；这是“结构化记忆”而非“更大状态碰巧有效”的关键（[Gu et al., 2020](source:hippo-2020)；[Gu et al., 2021](source:s4-2021)）。

### 5. 选择性 SSM、Mamba 与并行扫描

S4 的 $A,B,C$ 与输入无关，是 LTI 系统；这意味着同一个卷积核适用于所有输入内容，模型无法根据当前 token 决定“记住什么、忽略什么”。Mamba（S6）令 $\Delta_t$, $B_t$, $C_t$ 由输入 $u_t$ 经线性投影和非线性得到（典型地 $\Delta_t=\operatorname{softplus}(\text{Linear}(u_t))$，$B_t,C_t=\text{Linear}(u_t)$），递推变为

$$
\bar A_t=\exp(\Delta_t A),\qquad
x_t=\bar A_t x_{t-1}+\bar B_t u_t,\qquad
y_t=C_t^\top x_t + D u_t,
$$

其中 $A$ 保持结构化（如对角/实数负），$\bar B_t$ 由 $\Delta_t,B_t$ 按离散化规则生成（常见简化 $\bar B_t=\Delta_t B_t$）。机制解释：

- **$\Delta_t$ 是记忆门的连续版**：$\Delta_t$ 大，$\bar A_t$ 衰减快、更多写入当前输入，模型偏向“重置/关注现在”；$\Delta_t$ 小，状态几乎保持，模型偏向“保留长期记忆”。
- **$B_t$ 控制写入、$C_t$ 控制读出**，二者都可随内容变化；这使模型能实现选择性复制、根据内容跳过无关 token、在需要时保留特定信息，弥补 LTI SSM 无法按内容路由的缺陷。
- **代价**：系数随时间/输入变化后，不存在一个全局卷积核 $K_i$，不能直接用 FFT；但递推仍是线性（对固定的 $A_t,B_t$），可以用并行扫描 $O(L N)$ 计算（$N$ 为状态维），前提是 $A_t$ 的结构使组合代价低（对角 $A$ 时逐元素）。此外，扫描的并行度与内存访问需要专门 kernel；Mamba 报告了线性时间训练与推理的硬件感知实现，并配合门控 MLP 组成 Mamba block（[Gu & Dao, 2023](source:mamba-2023)）。

### 6. Mamba-2 的 SSD 对偶

将选择性 SSM 限制为每头标量衰减 $a_t$（即 $A_t=a_t I$ 在头内各状态维共享），得到 2 节末尾的递推与矩阵 $M_{ts}=C_t^\top(\prod_{k=s+1}^{t}a_k)B_s$。它有两个等价视角：

1. **线性时间递归/扫描**：保持状态 $h_t\in\mathbb R^N$，每步更新 $O(N)$，总 $O(LN)$，推理状态 $O(N)$。
2. **二次矩阵形式（结构化注意力）**：$y=M u$，$M$ 是下三角矩阵，其元素为 $C_t^\top$ 与 $B_s$ 的乘积乘以衰减因子 $\prod a_k$。若把 $C_t$ 看作查询、$B_s$ 看作键、$u_s$ 看作值，这正是带因果掩码与衰减掩码的**线性注意力**（不是 softmax），而 $M$ 的 1-半可分结构允许把长序列分块：块内用矩阵乘（类似注意力）在 Tensor Core 上高效计算，块间只传递 $O(N)$ 状态。这样既保留线性复杂度，又比逐元素扫描更好地利用硬件（[Dao & Gu, 2024](source:mamba2-2024)）。

**重要限定：** “Transformers are SSMs”指的是在这个特定的结构化、标量衰减、线性注意形式下的**数学对偶与算法统一**，不是“所有 Transformer（含 softmax 注意力）与所有 SSM 完全相同”。softmax 是非线性归一化核，不能直接写成有限维线性状态递推；Mamba-2 的收益来自结构化矩阵与硬件算法，其表达力与 softmax 注意力仍有差异。论文报告了相比原始 Mamba 的显著加速（具体倍数依赖实现与硬件），但模型质量、长度外推与检索能力仍需独立比较。

### 7. 混合架构与长上下文评估边界

纯注意力在长上下文下每 token 的 $O(Ld)$ 注意力成本与 KV 缓存内存持续增长；纯 SSM 每 token 成本 $O(dN)$、状态恒定，但固定状态在精确复制、长距离检索、状态跟踪等任务上可能有信息瓶颈。混合架构把二者的层交错：例如 Jamba 以约 1:7 的 Transformer 层与 Mamba 层比例组合，并在部分层使用 MoE，报告在 256K 上下文上兼顾吞吐与质量（[Lieber et al., 2024](source:jamba-2024)）。设计问题包括：注意力层比例与位置（靠近输入/输出/均匀分布）、状态维度 $N$、门控与归一化、MoE 路由与混合层的交互；这些问题目前主要靠大规模消融，缺少统一理论。

长上下文评估不能只看语言建模困惑度（perplexity）。困惑度可能被局部模式或训练分布内插主导，无法区分“记住长距离内容”与“局部流畅”；需要至少覆盖：

- **检索/复制/归纳任务**：needle-in-a-haystack、长文档问答、复制随机序列、induction heads 类任务；固定状态模型在这些任务上可能明显弱于全注意力。
- **长度外推**：在训练长度之外测试，而不是只在同长度内测试；位置编码/训练长度/长度外推方法会强烈影响结果（见 [长上下文扩展与外推方法](unit:core.arch.position.extrapolation)）。
- **形式化/状态跟踪限制**：自然语言基准不足以暴露理论短板；Merrill 等人指出线性递推 SSM 在状态跟踪与形式语言任务上存在表达力限制，固定大小状态不等于可存储任意历史（[Merrill et al., 2024](source:illusion-state-ssm-2024)）；这类结论需区分模型类、精度与假设，但提醒我们不要把“状态恒定”误解为“无限记忆”。
- **系统指标**：吞吐、延迟、显存/状态占用、批处理效率、硬件利用率；训练成本（扫描/卷积/矩阵乘）与推理成本（KV 缓存 vs 固定状态）不同，需要分别报告。

## 算法、机制与复杂度

下面给出线性注意力、SSM 递推/扫描与混合层堆叠的伪代码级流程；实际工程实现（kernel 融合、分块、重计算）见交叉引用。

```text
# 线性注意力（因果）
输入: phi_q[L, d_phi], phi_k[L, d_phi], v[L, d_v]
S ← 0 (d_phi × d_v); z ← 0 (d_phi)
for t = 1..L:
    S ← S + outer(phi_k[t], v[t])
    z ← z + phi_k[t]
    y[t] ← (phi_q[t]^T S) / (phi_q[t]^T z + eps)
# 时间 O(L d_phi d_v)，状态 O(d_phi d_v)；可前缀扫描并行

# LTI SSM（训练可用卷积，推理用递推）
预计算 K[i] = C * A^i * B,  i = 0..L-1   # 或 S4 的结构化核算法
训练:  y = causal_convolution(u, K)         # FFT O(L log L)
推理:  x ← 0
for t = 1..L:
    x ← A * x + B * u[t]
    y[t] ← C * x + D * u[t]                 # 每步 O(N)，状态 O(N)

# 选择性 SSM（Mamba）递推与并行扫描
输入: u[L], 参数 A(diag), 输入相关 Δ_t, B_t, C_t
for t = 1..L:
    A_bar_t ← exp(Δ_t * A)                  # 对角/逐元素
    B_bar_t ← Δ_t * B_t                     # 常见简化
    x_t ← A_bar_t * x_{t-1} + B_bar_t * u[t]
    y[t] ← C_t^T * x_t + D * u[t]
# 训练时把 (A_bar_t, B_bar_t u_t) 作为结合律对做 parallel scan；
# 硬件感知 kernel 在 SRAM 中流式维护/重算状态，避免物化 L×N 大张量

# Mamba-2 / SSD 分块（概念）
把长度 L 分成大小 Q 的块:
  块内: 用带衰减掩码的矩阵乘计算块内输出（类似线性注意力）
  块间: 将每块末尾状态 O(N) 传给下一块（线性递归状态传递）
也可以直接切换到二次注意力式计算（短序列/特定结构）或线性递推式
```

**复杂度与内存对照。** 设 $L$ 为序列长度，$d$ 为模型宽度，$N$ 为 SSM 状态维，$d_\phi$ 为线性注意力特征维。注意力训练时间 $O(L^2 d)$、激活内存 $O(L^2)$（分块实现可降至 $O(L)$ 但计算仍 $O(L^2d)$）；RNN $O(Ld^2)$ 时间但串行，推理状态 $O(d)$；线性注意力 $O(L d_\phi d)$ 时间、训练可用前缀和并行，推理状态 $O(d_\phi d)$；S4 的核计算约准线性加 FFT $O(L\log L)$（依赖 $N$ 与结构化算法细节），推理 $O(N)$ 每步；Mamba 训练 $O(L d N)$（扫描）并行，推理 $O(dN)$ 每步；Mamba-2 用分块矩阵乘在相同渐近量级下提高硬件效率；Jamba 混合的总成本介于注意力层与 Mamba 层之间，取决于比例与上下文长度。**报告复杂度时必须同时说明 $L,d,N,d_\phi$ 的量级与常数/硬件**：例如线性注意力 $O(L d_\phi d)$ 在 $d_\phi\approx d$ 时是 $O(Ld^2)$，但不一定比 $L=1024$ 的 FlashAttention 更快；$L$ 很大时 $L^2$ 项才占主导。

## 手算示例：线性注意力、2 维 SSM、ZOH 与 SSD 矩阵

**例 1：线性注意力与显式注意力的等价计算。** 取 $L=3$，特征映射取恒等 $\phi(x)=x$，键 $k_1=[1,0]$、$k_2=[0,1]$、$k_3=[1,1]$，值 $v_1=[2,0]$、$v_2=[0,4]$、$v_3=[1,1]$，查询 $q_3=[1,1]$。先算状态（$S_t=\sum_{s\le t}k_s v_s^\top$）：

$$
S_1=\begin{pmatrix}2&0\\0&0\end{pmatrix},\quad
S_2=S_1+\begin{pmatrix}0&0\\0&4\end{pmatrix}
=\begin{pmatrix}2&0\\0&4\end{pmatrix},
$$

$$
S_3=S_2+k_3v_3^\top
=\begin{pmatrix}2&0\\0&4\end{pmatrix}
+\begin{pmatrix}1&1\\1&1\end{pmatrix}
=\begin{pmatrix}3&1\\1&5\end{pmatrix}.
$$

归一化向量 $z_3=k_1+k_2+k_3=[2,2]$。对 $q_3$：

$$
q_3^\top S_3=[1,1]\begin{pmatrix}3&1\\1&5\end{pmatrix}=[4,6],\qquad
q_3^\top z_3=[1,1]\begin{pmatrix}2\\2\end{pmatrix}=4,
$$

故 $y_3=[4,6]/4=[1,1.5]$。直接按注意力权重验证：$q_3^\top k_1=1$、$q_3^\top k_2=1$、$q_3^\top k_3=2$，权重（未归一化）为 $[1,1,2]$，归一化后为 $[0.25,0.25,0.5]$，加权值

$$
0.25[2,0]+0.25[0,4]+0.5[1,1]=[0.5,0]+[0,1]+[0.5,0.5]=[1,1.5],
$$

与循环形式完全一致；但线性注意力把 $L\times L$ 权重矩阵省成了 $2\times2$ 状态，解码第 4 个 token 时只需增量更新 $S$。

**例 2：2 维对角 SSM 的递推与长卷积。** 取 $N=2$，$A=\operatorname{diag}(0.5,0.25)$，$B=[1,1]^\top$，$C=[1,1]$，$D=0$，$x_0=[0,0]^\top$，输入 $u_1=1,u_2=2,u_3=0$。

递推：

$$
x_1=A x_0+B\cdot1=[1,1]^\top,\qquad y_1=Cx_1=2;
$$

$$
x_2=A x_1+B\cdot2=[0.5+2,\,0.25+2]^\top=[2.5,2.25]^\top,\qquad y_2=4.75;
$$

$$
x_3=A x_2+B\cdot0=[0.5\times2.5,\,0.25\times2.25]^\top=[1.25,0.5625]^\top,\qquad y_3=1.8125.
$$

卷积核：$K_0=CB=1+1=2$，$K_1=CAB=0.5+0.25=0.75$，$K_2=CA^2B=0.25+0.0625=0.3125$。于是

$$
y_1=K_0u_1=2,\quad
y_2=K_0u_2+K_1u_1=4+0.75=4.75,\quad
y_3=K_0u_3+K_1u_2+K_2u_1=0+1.5+0.3125=1.8125,
$$

与递推一致。生成函数 $C(I-zA)^{-1}B=\frac{1}{1-0.5z}+\frac{1}{1-0.25z}=2+0.75z+0.3125z^2+\cdots$，系数正是 $K_i$；若 $A$ 是对角矩阵，核就是 $N$ 个几何级数的和，计算只需 $O(N+L)$（对角情形）；DPLR 的 S4 则用低秩结构把逆矩阵运算压缩，避免 $N$ 很大时的 $O(N^3)$ 分解。

**例 3：ZOH 离散化。** 标量 $A=-1$、$B=1$、$C=1$、$D=0$，步长 $\Delta=0.5$。由公式

$$
\bar A=e^{-\Delta}=e^{-0.5}\approx0.60653,\qquad
\bar B=\frac{e^{-0.5}-1}{-1}\cdot1=1-e^{-0.5}\approx0.39347.
$$

取恒定输入 $u_t=1$：$x_1=0.39347$，$x_2=0.60653\times0.39347+0.39347=0.23865+0.39347=0.63212$。这恰好是连续解 $x(t)=1-e^{-t}$ 在 $t=0.5$ 与 $t=1$ 的值：$1-e^{-0.5}=0.39347$、$1-e^{-1}=0.63212$。可见 ZOH 在区间内输入恒定时是精确离散化，不是近似；若输入变化快，则需缩小步长或用更细的输入相关 $\Delta_t$。

**例 4：SSD 的 1-半可分矩阵。** 取 $L=3$、标量 $C_t=B_t=1$、常数衰减 $a_t=0.5$、$u=[1,2,3]$。按 $M_{ts}=C_t(\prod_{k=s+1}^t a_k)B_s$（$s\le t$）得

$$
M=\begin{pmatrix}
1&0&0\\
0.5&1&0\\
0.25&0.5&1
\end{pmatrix},\qquad
y=Mu=\begin{pmatrix}1\\0.5\times1+2\\0.25\times1+0.5\times2+3\end{pmatrix}
=\begin{pmatrix}1\\2.5\\4.25\end{pmatrix}.
$$

用递推 $h_t=0.5h_{t-1}+u_t$ 验证：$h_1=1$，$h_2=0.5+2=2.5$，$h_3=1.25+3=4.25$，一致。矩阵形式看起来像“带指数衰减的因果线性注意力”，每行只依赖 $C_t$ 与所有过去 $B_s u_s$ 的加权和；当衰减 $a_t$ 随内容变化时，衰减因子乘积也随位置变化，但同样可写成结构化掩码。这个例子也直观展示了为什么 Mamba-2 可以把 SSM 映射到矩阵乘（块内二次）与状态递推（块间线性）两种算法。

## 变体、比较与权衡

| 架构 | 状态与记忆 | 训练并行性 | 训练时间/复杂度 | 推理状态/每 token 成本 | 精确检索/复制 | 主要优势 | 主要边界 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RNN/LSTM/GRU | 固定隐藏状态 $h_t\in\mathbb R^d$ | 低（时间串行） | $O(Ld^2)$ | $O(d)$ 状态，$O(d^2)$ 计算 | 弱（状态瓶颈） | 流式、低延迟、变长、状态小 | 梯度消失/爆炸、难并行、长程记忆有限 |
| 全局注意力（Transformer） | 保留所有历史 KV | 高（$L^2$ 并行） | $O(L^2d + Ld^2)$，内存 $O(L^2)$ | KV 缓存 $O(Ld)$，每 token $O(Ld)$ | 强（直接访问历史） | 长程依赖、内容路由、可扩展预训练 | $L^2$ 计算/显存、长上下文推理成本、位置外推依赖设计 |
| 线性注意力 | 固定状态 $S_t\in\mathbb R^{d_\phi\times d_v}$ | 高（前缀扫描/并行） | $O(L d_\phi d)$ | 状态 $O(d_\phi d)$，每 token $O(d_\phi d)$ | 中/弱（受特征映射与状态容量限制） | 线性时间、增量解码状态固定 | 非 softmax 核、特征映射表达力/数值问题、长程检索弱于全注意力 |
| S4（LTI SSM） | 固定状态 $x_t\in\mathbb R^N$，长卷积核 | 高（结构化核 + FFT） | 约 $O(L\log L + N\log N)$ 级（具体依赖实现） | 状态 $O(N)$，递推 $O(N)$ | 中（结构化记忆，非显式检索） | 长程建模、稳定初始化（HiPPO）、并行训练 | 参数时不变、难以按内容路由；状态容量有限；工程复杂 |
| Mamba（选择性 SSM） | 固定状态 $x_t\in\mathbb R^N$，输入相关转移 | 高（并行扫描 + 硬件 kernel） | $O(L d N)$（扫描） | 状态 $O(dN)$，每 token $O(dN)$ | 中/弱（可选择性记住，但仍压缩） | 内容相关选择、线性时间、长上下文吞吐 | 无全局卷积核、扫描/内核实现复杂、检索/状态跟踪弱于注意力 |
| Mamba-2（SSD） | 标量衰减结构化 SSM，与线性注意力对偶 | 高（分块矩阵乘 + 状态传递） | $O(L N)$ 级，硬件友好；具体常数依实现 | 状态 $O(N)$，每 token $O(N)$ | 中 | Tensor Core 友好、统一视角、训练速度快 | 结构限制（标量衰减/头结构）、与 softmax 注意力不等价；质量需按任务验证 |
| 混合（Jamba 等） | 少量全注意力 KV + 大量 SSM 状态 | 高（按层类型） | 介于两者之间，取决于比例 $r$ | KV 随 $L$ 增长 + 固定状态，取决于比例 | 较强（注意力层负责精确访问） | 兼顾长上下文吞吐与检索质量 | 设计/工程复杂、比例与放置需调、MoE 交互；结论依赖规模 |

再具体比较 SSM 家族：

| 模型/变体 | 时间不变性 | 系数是否输入相关 | 训练算法 | 状态结构 | 代表工作 | 关键限制 |
| --- | --- | --- | --- | --- | --- | --- |
| S4 | 是（LTI） | 否（固定参数） | 结构化长卷积核 + FFT | HiPPO 初始化 + DPLR | [S4](source:s4-2021) | 无法按内容选择记忆；核计算实现复杂；状态容量有限 |
| Mamba/S6 | 否（时变） | 是（$\Delta_t,B_t,C_t$） | 并行扫描 + 硬件感知 kernel | 对角 $A$，输入相关门控 | [Mamba](source:mamba-2023) | 无全局卷积核；依赖定制 kernel；精确检索仍弱于注意力 |
| Mamba-2/SSD | 否（时变） | 是（标量衰减/输入相关） | 分块矩阵乘（块内二次、块间状态）+ 线性递推 | 标量/对角衰减、结构化矩阵 | [Mamba-2](source:mamba2-2024) | 头/衰减结构受限；非 softmax 等价；需要与任务匹配 |
| Jamba（混合） | 层类型混合 | 混合 | Transformer 层 + Mamba 层 + MoE | 注意力 KV + SSM 状态 | [Jamba](source:jamba-2024) | 比例、放置、MoE 路由与长上下文外推仍开放；预印本结论待复现 |

选择建议（按任务）：需要任意位置精确复制/检索、复杂状态跟踪或强长程组合推理时，保留全局注意力或混合架构中的注意力层；长上下文吞吐受限、流式生成且任务以局部/平滑记忆为主时，SSM/线性递归有成本优势；超长序列、对状态跟踪要求可控时，S4/Mamba 类模型需配合检索评估与混合层；小序列/中等长度下，标准注意力通常仍是强基线且工程成熟。**复杂度优势只有在 $L$ 足够大、状态维 $N$ 与硬件实现匹配时才转化为实际延迟优势**；不能只用渐近符号比较。

## 成立条件、反例、误区与局限

1. **“SSM 有固定状态，所以可以无限上下文。”** 固定状态意味着记忆容量有限：状态维度 $N$ 与数值精度限制了可区分的过去信息；LTI 核的衰减/爆炸、选择性门控的遗忘、有限精度累加都会造成信息丢失。长上下文不代表任意距离的精确回忆；需要检索/复制/状态跟踪任务检验，而非只看“能接收多长输入”。Merrill 等人对 SSM 状态跟踪与形式语言表达力的分析也提醒：状态存在不等于状态可被任意利用（[illusion-state-ssm-2024](source:illusion-state-ssm-2024)）。
2. **“线性注意力就是 softmax 注意力的线性加速。”** 线性注意力把 $\exp(q^\top k)$ 核替换为 $\phi(q)^\top\phi(k)$，改变了模型族；有限维特征映射一般不能精确表示 softmax 核，归一化与数值性质也不同（softmax 减最大值稳定、线性注意力依赖 $\phi(q)^\top z$ 非零）。它可能用更大的 $d_\phi$ 或特定核逼近，但不是“同一个模型更快”。
3. **“S4 的长卷积对所有 SSM 都适用。”** 长卷积要求 LTI（系数不随位置/输入变化）。Mamba 的选择机制让 $\Delta_t,B_t,C_t$ 随输入变化，一般不存在单一卷积核；训练需并行扫描或专门分块算法。把 S4 的 FFT kernel 直接套到选择性 SSM 会得到错误结果（例 4 的衰减矩阵若随 $t$ 变化就不能写成单一卷积）。
4. **“并行扫描是免费的并行。”** 扫描把递推深度降到 $O(\log L)$，但总工作量仍 $O(L)$，且需要结合律、额外乘法/加法、状态存储与高内存带宽；对非线性/稠密转移，组合代价可能是 $O(N^3)$。Mamba 的硬件感知 kernel 通过 SRAM 驻留与重计算解决访存瓶颈；没有合适 kernel 时“线性复杂度”可能在 GPU 上比预想的慢，尤其在中等 $L$ 时反而不如高度优化的 FlashAttention。
5. **“Mamba 已经全面击败 Transformer。”** 这是把特定任务/规模/实现下的结果外推为普遍结论。Mamba 在长序列语言建模、音频、基因组等任务上展示了线性复杂度的优势（[mamba-2023](source:mamba-2023)），但精确检索、复制、状态跟踪和某些推理任务上，全注意力与混合架构仍有优势；Jamba 等工作正是通过混合注意力层来补足（[jamba-2024](source:jamba-2024)）。同时，预印本结论依赖实现、数据与评测协议，需与同参数/同计算预算的强 Transformer 基线比较。
6. **“Mamba-2/SSD 证明注意力与 SSM 完全等价。”** SSD 的统一是在特定结构化假设下（每头标量衰减、特定头结构、线性注意形式）把 SSM 与带结构化掩码的线性注意力写成同一类矩阵；它不包含 softmax 注意力的非线性核，也不意味着任意 Transformer/SSM 的参数一一对应。两种模型在参数化、表达力、检索能力与最优训练配置上仍不同。
7. **“RNN 已经过时。”** RNN/LSTM 的流式状态与低内存仍有场景价值；线性递归、状态空间、门控线性递归都继承了“固定状态递推”的思想。现代差异在并行化、初始化与门控设计，而不是“递推”本身被淘汰。反过来也不能把 LSTM 与 SSM 混为一谈：门控循环是非线性递推，通常没有长卷积/结构化对偶。
8. **“状态维度 $N$ 越大越好。”** 状态越大，线性复杂度中的常数、参数、推理状态与显存都线性增长，且训练稳定性/初始化更敏感；S4 的成功很大程度来自 HiPPO 初始化与结构化计算，而非单纯增大 $N$。需要按任务长程记忆需求与预算做消融。
9. **“混合架构一定优于纯架构。”** 混合比例与放置、注意力层的位置、MoE 路由、训练数据与规模都会改变结论；混合增加系统复杂度与工程成本，且可能引入训练不稳定性。Jamba 是预印本，其配置和结果不能直接外推到所有场景；需在同预算下比较纯注意力、纯 SSM、不同混合比例的消融。
10. **“长上下文模型只要困惑度低就好。”** 困惑度无法充分测量长距离检索、复制、归纳、状态跟踪与长度外推；还需要任务级评测、可控长度外推测试、吞吐/延迟/显存以及理论表达力分析。评估集还可能被污染或与训练分布重合，需报告协议与消融。
11. **“SSM 的线性递推就是数学上的线性模型，所以表达力弱。”** 状态转移对状态和输入线性，但输入/输出投影、门控、多层堆叠与激活带来强非线性；SSM 的表达力限制需要具体分析（状态维度、精度、层数、选择性），不能一句“线性”概括。与此同时，线性递推的可组合性正是并行化的来源，表达力与并行性之间存在结构性张力。
12. **“S4/Mamba 与 Transformer 的复杂度比较只看 $O(L)$ vs $O(L^2)$。”** 还要看状态维度 $N$、宽度 $d$、特征维 $d_\phi$、常数、内存访问、批大小与硬件 kernel；在 $L$ 不大时 $O(L^2)$ 的注意力可能因矩阵乘效率更高而更快；在超长 $L$ 下 SSM 的状态与 kernel 实现决定实际吞吐。复杂度表必须标注假设与实现。

## 前沿与开放问题（2024 以后）

2023–2024 年是状态空间与混合架构从“长序列替代方案”走向“与注意力统一/混合”的转折点。以下是来源库中可核验的代表工作（区分同行评议与预印本）：

- **结构化状态空间对偶（Mamba-2）。** [Dao & Gu, 2024](source:mamba2-2024)（ICML 2024，同行评议）提出 SSD：在每头标量衰减的结构化 SSM 下，把 SSM 递推与带结构化掩码的线性注意力统一为同一类 1-半可分矩阵，并给出利用 Tensor Core 的分块算法；论文报告相对原始 Mamba 的显著加速并保持有竞争力的质量。开放问题：该对偶能否推广到更一般的注意力核/状态结构？在相同参数与计算预算下，SSD 与 softmax Transformer 的缩放律、长上下文检索与长度外推差异如何？分块大小、状态维 $N$ 与硬件如何联合优化？
- **混合 Transformer–Mamba–MoE（Jamba）。** [Lieber et al., 2024](source:jamba-2024)（arXiv 预印本，预印本结论）将 Transformer 层与 Mamba 层按比例交错并在部分层使用 MoE，报告了长上下文（256K）下的吞吐与质量结果。开放问题：注意力层的最优比例与放置位置是什么？混合层与 MoE 路由是否相互影响？长上下文外推、精确检索与状态跟踪的边界在哪里？这些都需要在统一协议下做消融与可复现实验。
- **状态空间模型表达力的形式化限制。** [Merrill, Petty & Sabharwal, 2024](source:illusion-state-ssm-2024)（ICML 2024，同行评议）分析 SSM 在状态跟踪与形式语言任务上的表达力限制，指出“固定状态”不等于可进行任意状态计算，这对把线性递推当作通用长程记忆的叙事构成重要校正。开放问题：选择性/输入相关 SSM 与混合架构能否突破这些限制、在何种假设下（精度、层数、状态维）？理论表达力与实际自然语言任务性能之间的差距如何刻画？
- **字节级动态分块与无固定分词器架构。** [BLT, 2024](source:blt-2024)（arXiv 预印本）提出用动态字节 patch 替代固定 token 化，把“序列长度与表示粒度”本身作为架构设计变量；这会影响长上下文成本、局部先验与分词偏差。开放问题：动态分块与 SSM/注意力混合的最优组合、训练稳定性、跨语言/代码的泛化仍待验证；预印本结果需要复现与跨任务评估。

**总体开放问题。** ① 在固定参数/算力/数据预算下，注意力、线性注意力与 SSM 的缩放律和最优混合比例能否预测？② 固定状态模型的可证明长程记忆/检索能力边界是什么，如何设计既有线性复杂度又能做精确 retrieval 的状态结构？③ 输入相关选择（Mamba）与结构化对偶（SSD）能否统一到更一般的框架，并把 softmax 注意力的优势（稳定归一化、尖锐检索）纳入其中？④ 长上下文评估如何兼顾自然语言困惑度、检索/复制/状态跟踪、长度外推与系统吞吐，避免“只对基准调优”？⑤ 硬件感知 kernel（扫描、分块、FFT、FlashAttention）与算法复杂度如何协同设计，使线性复杂度在真实 GPU/加速器上转化为端到端收益？这些问题跨越算法、理论和系统，目前仍以经验结果为主，尚无统一结论。

## 自测与面试追问

以下为自测题，附答案要点，不是企业真题。

1. **复杂度与并行性题：** 对长度 $L$、宽度 $d$ 的序列，分别写出 softmax 注意力、标准 RNN 与线性递归（状态维 $N$）的训练时间复杂度、推理每 token 复杂度与训练并行性。为什么注意力的每 token 成本随 $L$ 增长，而 RNN/SSM 不随 $L$ 增长？  
   *要点：* 注意力 $O(L^2d)$ 训练（矩阵并行），每 token $O(Ld)$ 且 KV 缓存 $O(Ld)$；RNN $O(Ld^2)$ 串行，每 token $O(d^2)$、状态 $O(d)$；线性递归 $O(LdN)$（可并行扫描），每 token $O(dN)$、状态 $O(dN)$。注意力保留所有历史位置并做两两相似度，因此每 token 需访问 $L$ 个位置；RNN/SSM 把历史压进固定状态，每步只读取状态。
2. **推导题：** 从因果注意力公式出发，把 softmax 核替换为 $\phi(q)^\top\phi(k)$，推导线性注意力的 $S_t,z_t$ 递推与输出表达式；指出它与 softmax 注意力的两个本质差异。  
   *要点：* 分子 $\sum_{s\le t}(\phi(q_t)^\top\phi(k_s))v_s=\phi(q_t)^\top S_t$，$S_t=S_{t-1}+\phi(k_t)v_t^\top$；分母 $\phi(q_t)^\top z_t$，$z_t=z_{t-1}+\phi(k_t)$；输出为比值。差异：① 核不同，有限维 $\phi$ 一般不能精确复现 softmax；② 归一化/数值性质不同（softmax 平移不变、减最大值稳定；线性注意力分母可能接近零，需 $\epsilon$/特征设计）。
3. **推导题：** 设 LTI SSM $x_t=\bar A x_{t-1}+\bar B u_t,\ y_t=Cx_t$，$x_0=0$。推导 $y_t=\sum_{s\le t}K_{t-s}u_s$ 中的 $K_i$，并说明为什么 Mamba 的选择性版本不能直接用同一个卷积核。给出标量 $A=0.5,B=1,C=2,u_1=1,u_2=2$ 时的 $y_1,y_2$ 校验。  
   *要点：* 递推展开得 $x_t=\sum_{s\le t}\bar A^{t-s}\bar B u_s$，$K_i=C\bar A^i\bar B$。选择性 SSM 的 $\bar A_t,\bar B_t,C_t$ 随输入/时间变化，系统时变，输出不再能写成固定核与输入的卷积，只能逐步递推/扫描。标量例子：$K_0=CB=2$，$K_1=CAB=1$；$x_1=1,y_1=2$；$x_2=0.5\times1+2=2.5,y_2=5$；卷积校验 $K_0u_2+K_1u_1=4+1=5$。
4. **应用题：** 哪些任务更倾向选全注意力/混合架构，哪些更倾向纯 SSM/线性递归？请给出一个长上下文评估方案，至少包含检索、复制、外推与系统指标四个维度。  
   *要点：* 精确检索/复制/归纳/复杂状态跟踪、长程组合推理倾向保留全注意力或混合中的注意力层；长上下文流式吞吐、局部/平滑依赖、成本受限可倾向 SSM/线性递归，但要验证长程记忆与检索。评估：needle-in-haystack/长文档 QA（检索）、随机序列复制/induction（复制）、训练长度外的长度外推与困惑度曲线（外推）、吞吐/延迟/显存/批处理（系统指标），并控制训练数据、模型规模、计算预算与评测污染，报告方差/多次运行。
5. **批判/设计题：** 有人说“Mamba-2 把 Transformer 变成 SSM，所以我们可以把所有注意力层换成 Mamba-2，效果只升不降”。请从数学对偶的适用范围、表达力/检索能力和实验设计三方面反驳或限定。  
   *要点：* SSD 对偶只针对特定结构化 SSM（标量衰减/头结构）与线性注意形式，不包含 softmax 的非线性核，不能推出所有 Transformer/SSM 等价；固定状态在精确复制/检索/状态跟踪上可能弱于全注意力，且线性复杂度受 $N$、硬件 kernel 与 $L$ 区间影响；实验需同参数/同算力/同数据比较、长上下文与检索任务、长度外推、吞吐/显存、多次运行与方差；Jamba 等混合结果表明注意力层仍有价值，不能“只升不降”。

## 参考资料与覆盖检查

- Albert Gu, Tri Dao, Stefano Ermon, Atri Rudra, Christopher Ré. *HiPPO: Recurrent Memory with Optimal Polynomial Projections*. NeurIPS 2020. 最优多项式投影记忆与 S4 状态矩阵初始化基础（[hippo-2020](source:hippo-2020)）。
- Albert Gu, Karan Goel, Christopher Ré. *Efficiently Modeling Long Sequences with Structured State Spaces*. ICLR 2022. S4 结构化状态空间、DPLR 与长卷积核算法（[s4-2021](source:s4-2021)）。
- Albert Gu, Tri Dao. *Mamba: Linear-Time Sequence Modeling with Selective State Spaces*. arXiv 预印本, 2023. 选择性状态空间、输入相关参数与硬件感知并行扫描（[mamba-2023](source:mamba-2023)）。
- Tri Dao, Albert Gu. *Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality*. ICML 2024. Mamba-2 与结构化状态空间对偶/分块算法（[mamba2-2024](source:mamba2-2024)）。
- Opher Lieber et al. *Jamba: A Hybrid Transformer-Mamba Language Model*. arXiv 预印本, 2024. Transformer/Mamba/MoE 混合架构与长上下文实验（[jamba-2024](source:jamba-2024)）。线性注意力对偶与 SSM 状态跟踪限制另见 [Katharopoulos et al., 2020](source:linear-attn-2020) 与 [Merrill et al., 2024](source:illusion-state-ssm-2024)。

**覆盖检查。** 本单元对应知识数据五项要点：① 序列建模的并行性、状态与复杂度谱系——见开篇、图 1、“推导 1”、复杂度表与“变体、比较与权衡”；② 线性注意力、核化与循环化对偶——见“定义”、“推导 2”、手算例 1 与比较表；③ S4 的结构化状态空间与长卷积——见“定义”、“推导 4”、手算例 2、3；④ 选择性状态空间、Mamba 与硬件感知扫描——见“推导 3、5”、手算例 4 与前沿；⑤ 混合架构（Jamba/Transformer-Mamba）与长上下文评估边界——见“推导 7”、比较表、误区 5、9、10 与前沿。边界说明：本单元只梳理架构谱系、核心递推/对偶推导与归纳偏置；RNN/LSTM/GRU 门控与 BPTT 见 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) 及 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt)、[LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)；注意力 Q/K/V 与多头数学见 [注意力机制](topic:core.arch.attention)；S4/Mamba/线性注意力的 kernel 优化、KV 缓存、部署与长上下文工程见 [高效序列建模与长上下文架构](topic:core.arch.efficient) 的 [状态空间模型、线性注意力与循环替代](unit:core.arch.efficient.ssm)、[混合架构与当前取舍](unit:core.arch.efficient.hybrid) 与 [面向解码的 KV 缓存优化](unit:core.arch.efficient.kv)；位置编码与长度外推见 [长上下文扩展与外推方法](unit:core.arch.position.extrapolation)。归一化与残差块基础见 [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization) 与 [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)。
