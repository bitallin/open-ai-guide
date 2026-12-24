---
uid: fnd.nlp.lm.neural
kind: unit
title: 神经语言模型：NPLM 与 RNN LM
description: 以 NPLM 和 RNN LM 为主线，推导嵌入共享、直接 softmax、BPTT/截断 BPTT、dropout 与大词表训练，并手算前向与梯度数值例子。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

n-gram 模型把所有希望都押在“相同历史精确重复”上：如果训练中没出现过 “the cat sat on the”，就无法利用 “the dog sat on the” 或 “a cat sat on a” 来估计它的概率。神经语言模型（neural language model）用两件事改变这一点：**分布式表示**——把离散词映射成低维连续向量，让语义/句法相似的词在参数空间中共享统计强度；**参数共享的神经网络**——用一组全局参数（嵌入表、隐藏层、循环状态）计算所有上下文的条件概率，而不是为每个 n-gram 单独存一个计数。历史上，Bengio 等 (2003) 的 NPLM 首次把词嵌入与共享隐藏层用于语言建模，Mikolov 等 (2010) 的 RNN LM 引入循环隐状态，Zaremba 等 (2014) 与 Jozefowicz 等 (2016) 分别推进了 LSTM 正则与大规模训练极限（对应文献见下文与参考资料）。

本单元限定在 **NPLM（Neural Probabilistic Language Model）与 RNN LM（recurrent neural network language model）** 这条前 Transformer 主线。它们既是对 n-gram 的数据稀疏与参数爆炸的直接回应，也为静态词向量、上下文表示与现代自回归语言模型铺路。NPLM 仍使用固定窗口上下文，但通过共享嵌入与隐藏层大幅减少参数；RNN LM 进一步用隐状态压缩任意长的历史，支持变长上下文，却面临顺序计算、长程依赖、梯度不稳定与大词表 softmax 成本的限制。上下文预训练目标、Transformer 架构与表示学习机制不在这里重复展开：相关细节分别见 [自回归语言建模](unit:core.pretrain.objective.ar)、[表示学习与线性表示](topic:core.token.repr) 与 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec)。

学完本单元，你应能：

- 写出 NPLM 的输入窗口拼接、嵌入表、共享隐藏层与直接 softmax 公式，解释它相对 n-gram 的参数共享如何缓解数据稀疏，但仍保留哪些 Markov 式窗口假设；
- 写出 RNN LM 的隐状态递推、条件输出分布与逐 token 目标，解释“无限上下文”直觉的边界；
- 推导 BPTT 的梯度递推，并说明梯度消失/爆炸、截断 BPTT 的偏差与计算代价；
- 解释 LSTM dropout（非循环连接、跨时间共享 mask）、大词表输出层、梯度裁剪等正则与规模问题；
- 掌握困惑度与数据稀疏缓解、与 n-gram 的偏差–方差对比，并知道 NPLM/RNN LM 如何过渡到静态词向量与上下文表示；
- 手算一个小型 NPLM 的前向、负对数似然与反向梯度，以及一个 RNN LM 的两步前向与困惑度。

## 先修、直觉与适用边界

先修包括 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle) 与 [平滑方法：Add-k、Good-Turing 与 Kneser-Ney](unit:fnd.nlp.lm.smoothing)（条件概率、困惑度、稀疏性），[深度学习基础](topic:fnd.dl.neural) 中的 [从感知机到多层感知机](unit:fnd.dl.neural.mlp)、[激活函数与梯度特性](unit:fnd.dl.neural.activations) 与 [反向传播与计算图](unit:fnd.dl.neural.backprop)，以及 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) 中的 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) 与 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)。概率与信息论记号的完整定义在 [概率论与统计推断](topic:fnd.math.probability) 和 [信息论与熵](topic:fnd.math.information) 中。

**直觉图像：从“查表”到“函数近似”。** 把 n-gram 想成一本巨大的查表字典：每个历史对应一页，页上记录下一词的概率。没被写到的历史就只能退回或平滑。NPLM 则把每个词先翻译成一个小的向量，再把最近几个词的向量拼起来送入共享的隐藏层，输出下一个词的分布。相似词的向量相近，所以 “cat” 与 “dog” 的上下文在隐藏层中会产生相近的表示，模型自动把“从 cat 学到的模式”外推一部分给 dog。RNN LM 把“最近几个词”换成“一个随时间更新的隐状态向量”：每读入一个词，就用门/非线性函数把旧状态与新词混合，得到新状态，再由状态预测下一个词。于是上下文长度不再由固定的窗口参数决定，而由隐状态容量与训练过程决定。

这个直觉有两道边界。第一，**分布式表示不是魔法**：NPLM 仍然只看固定窗口内的词，长距离依赖和训练中完全没有相似统计的词仍可能学不好；RNN 的隐状态是有限维、确定性的压缩，理论上可以携带长历史，但梯度传播与优化常常让它在长距离上“忘记”。第二，**“参数少”不等于“模型小”**：NPLM 的输出层与词表大小 $V$ 成正比、RNN 每步要做 $V$ 路 softmax，大词表下输出层往往是主要计算与显存瓶颈；相似性也只能在训练分布内泛化，分布外文本、新词与低频词仍需子词、`<UNK>` 或其他兜底。

<figure class="theory-figure">
<svg viewBox="0 0 720 270" role="img" aria-labelledby="nlm-title nlm-desc" xmlns="http://www.w3.org/2000/svg">
<title id="nlm-title">NPLM 与 RNN LM 的结构对比</title>
<desc id="nlm-desc">左图为 NPLM：固定窗口内若干词的嵌入向量拼接后送入共享隐藏层，经 softmax 输出下一个词分布；右图为 RNN LM：词嵌入与上一时刻隐状态递推得到新隐状态，再经 softmax 输出下一词，时间展开后共享同一组参数。</desc>
<defs><marker id="nlm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="none" stroke="#586779" stroke-width="1.5" marker-end="url(#nlm-arrow)">
<rect x="20" y="40" width="76" height="34" rx="5" fill="#eef2f7"/>
<rect x="20" y="84" width="76" height="34" rx="5" fill="#eef2f7"/>
<rect x="20" y="128" width="76" height="34" rx="5" fill="#eef2f7"/>
<rect x="130" y="72" width="92" height="58" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="256" y="72" width="112" height="58" rx="6" fill="#f2ece2" stroke="#9a6b2f"/>
<line x1="96" y1="57" x2="126" y2="90"/>
<line x1="96" y1="101" x2="126" y2="101"/>
<line x1="96" y1="145" x2="126" y2="112"/>
<line x1="222" y1="101" x2="252" y2="101"/>
<rect x="430" y="40" width="70" height="34" rx="5" fill="#eef2f7"/>
<rect x="530" y="84" width="92" height="42" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="530" y="150" width="92" height="42" rx="6" fill="#eaf2f0" stroke="#057465"/>
<rect x="650" y="84" width="54" height="42" rx="6" fill="#f2ece2" stroke="#9a6b2f"/>
<rect x="650" y="150" width="54" height="42" rx="6" fill="#f2ece2" stroke="#9a6b2f"/>
<line x1="500" y1="57" x2="526" y2="100"/>
<line x1="530" y1="105" x2="500" y2="112"/>
<line x1="622" y1="105" x2="646" y2="105"/>
<line x1="576" y1="126" x2="576" y2="146"/>
<line x1="622" y1="171" x2="646" y2="171"/>
<path d="M500 126 C 500 190, 520 171, 526 171" stroke="#3f5f9e" stroke-dasharray="4 3"/>
</g>
<g font-family="sans-serif" font-size="12" fill="#152234" text-anchor="middle">
<text x="58" y="61">w(t-2)</text>
<text x="58" y="105">w(t-1)</text>
<text x="58" y="149">w(t)</text>
<text x="176" y="96">嵌入拼接</text>
<text x="176" y="112">&amp; 共享隐藏层</text>
<text x="312" y="96">直接 softmax</text>
<text x="312" y="112">p(next | window)</text>
<text x="465" y="61">输入词</text>
<text x="576" y="110">隐状态 h(t)</text>
<text x="576" y="176">隐状态 h(t+1)</text>
<text x="677" y="110">softmax</text>
<text x="677" y="176">softmax</text>
<text x="204" y="24">NPLM：固定窗口</text>
<text x="560" y="24">RNN LM：按时间展开（共享参数）</text>
<text x="430" y="246">h(t+1) = tanh(W_h h(t) + W_x E[w(t)] + b_h)</text>
</g>
</svg>
<figcaption>

图 1：NPLM 把窗口内多个词的嵌入拼接后过共享隐藏层与直接 softmax；RNN LM 用隐状态递推取代固定窗口，同一组参数沿时间复用，输入当前词并预测下一词。

</figcaption>
</figure>

## 定义、符号与网络结构

**词表与记号。** 设词表大小为 $V$，token 序列为 $w_1,\dots,w_T$，训练时通常把句子边界符 `<s>` 与 `</s>` 加入词表。$E\in\mathbb R^{V\times d}$ 是词嵌入矩阵，$E[w]\in\mathbb R^d$ 是词 $w$ 的向量。语言模型的目标是最大化训练语料的对数似然：

$$
\mathcal L(\theta)=\sum_{t}\ln p_\theta(w_t\mid w_{<t}),
$$

其中 $\theta$ 包含嵌入与网络参数；训练完成后用困惑度 $\mathrm{PPL}=\exp\bigl(-\frac{1}{T}\sum_t\ln p_\theta(w_t\mid w_{<t})\bigr)$ 在独立数据上评估（口径见 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle) 与 [损失、困惑度与跨分词器比较](unit:core.pretrain.eval.loss)）。

**NPLM（Bengio et al., 2003）。** 设上下文窗口大小为 $m$，在预测位置 $t$ 取前 $m$ 个词 $c_t=(w_{t-m},\dots,w_{t-1})$（不足时补 `<s>` 或特殊符号）。将它们的嵌入拼接为

$$
x_t=\bigl[E[w_{t-m}];\dots;E[w_{t-1}]\bigr]\in\mathbb R^{md}.
$$

共享隐藏层用双曲正切激活：

$$
z_t=H x_t + b_h,\qquad h_t=\tanh(z_t)\in\mathbb R^{h},
$$

输出层给出词表上每个词的未归一化分数（logits）：

$$
y_t = W x_t + U h_t + b_o \in\mathbb R^{V},
\qquad
p_\theta(w_t=j\mid c_t)=\operatorname{softmax}(y_t)_j
=\frac{\exp(y_{t,j})}{\sum_{v=1}^{V}\exp(y_{t,v})}.
$$

这里 $H\in\mathbb R^{h\times md}$ 是隐藏权重，$U\in\mathbb R^{V\times h}$ 是隐藏到输出的权重；$W\in\mathbb R^{V\times md}$ 是 Bengio 原模型中的可选“直接连接/快捷连接”（从输入窗口直接到输出，本单元手算示例为简洁省略 $W$），$b_h\in\mathbb R^h$、$b_o\in\mathbb R^V$ 是偏置。**关键点**：所有上下文位置共享同一个嵌入表 $E$，所有上下文共享同一个 $H,U$；模型并不为每个具体 n-gram 存独立参数，而是用连续向量与共享权重计算条件分布。输出层是**直接的、精确的全词表 softmax**（不是层次 softmax 或负采样；这两者是 word2vec 的不同训练目标/参数化，详见 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 与 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)）。

**参数计数与“降维”直觉。** 若把 $m$ 个上下文词的窗口看作 $n$-gram（$n=m+1$）：
- 嵌入表 $E$：$Vd$ 个参数（若输入词与输出层共享嵌入矩阵则可减少，但标准 NPLM 输入嵌入与输出 $U$ 分开）；
- 隐藏层：$h(md+1)$；
- 输出层：$V(h+1)$（含 $U$ 与 $b_o$；若含 $W$ 再加 $V(md+1)$）。

总参数量约为 $Vd+h(md+1)+V(h+1)$，关于 $m$ **线性**增长，而不是 n-gram 的 $V^n$ 指数增长。取 $V=50{,}000$、$d=100$、$m=4$、$h=200$：$Vd=5{,}000{,}000$，$h(md+1)=200\times401=80{,}200$，$V(h+1)=50{,}000\times201=10{,}050{,}000$，总参数约 $15{,}130{,}200$（约 1513 万），而显式 5-gram（上下文 4 词）参数空间为 $V^5=3.125\times10^{23}$。这就是“用分布式表示缓解维数灾难”的具体含义：**参数共享 + 连续相似性**让模型不必为每个 n-gram 独立分配参数。但它仍然是固定窗口 $m$ 的模型，在上下文长度与 $n$-gram 近似上并没有自动突破 Markov 式窗口限制；真正的“变长上下文”来自 RNN。

**RNN LM（Mikolov et al., 2010）。** RNN LM 用隐状态递推表示任意长度历史。按“读入当前词、预测下一词”的写法，设在时刻 $t$ 读入词 $w_t$（其嵌入为 $e_t=E[w_t]$），上一时刻隐状态为 $h_{t-1}\in\mathbb R^{d_h}$：

$$
h_t=\tanh\bigl(W_h h_{t-1}+W_x e_t+b_h\bigr),
$$

$$
p_\theta(w_{t+1}=j\mid w_{1:t})=\operatorname{softmax}(U h_t + b_o)_j,
$$

其中 $W_h\in\mathbb R^{d_h\times d_h}$ 是循环权重，$W_x\in\mathbb R^{d_h\times d}$ 是输入权重，$U\in\mathbb R^{V\times d_h}$；初始状态 $h_0$ 可设为零或可学习向量，也可在每个句子开头重置。序列概率为 $\prod_t p_\theta(w_{t+1}\mid h_t)$；若用“$w_{t-1}$ 预测 $w_t$”的等价记号，只需把下标平移并令 $h_t=f(h_{t-1},E[w_{t-1}])$。Mikolov 等人的原始 RNN LM 还用隐层状态在时间上的递推来捕捉比 n-gram 更长的上下文，并讨论了输出层计算成本与训练并行性（RNN 沿时间是顺序的）。与简单 RNN 相比，LSTM/GRU 用门控结构缓解长程梯度问题；LSTM/GRU 的门控机制细节属于 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)，本单元只关注其作为语言模型编码器的训练与正则问题。

**假设与适用范围。** NPLM 的条件概率显式依赖最近 $m$ 个词，因此等价于一个**可学习的、共享参数的 $m$ 阶窗口语言模型**；它没有假设词之间线性可加，但仍有固定窗口的 Markov 式截断。RNN LM 假设未来词在给定当前隐状态后与更早历史条件独立（$p(w_{t+1}\mid w_{1:t})=p(w_{t+1}\mid h_t)$），而 $h_t$ 是历史的确定性压缩；这去掉了固定窗口，但隐状态维数有限、梯度传播有限，不能保证记住任意远的信息。两个模型都以完整词表 softmax 定义分布，需要明确 `<s>`/`</s>`、词表与 OOV 处理；若输出层使用替代目标或不同参数化（如重要采样、负采样、层次 softmax），训练目标/归一化口径与精确 softmax 不同，评估 PPL 时需注意归一化（这些替代目标属于词向量单元与后续效率讨论，不在本单元展开）。

## 推导：条件似然、BPTT 与偏差–方差

### 1. NPLM 的极大似然、梯度与“共享”如何起作用

给定窗口 $x_t$ 与目标词 $w_t$，单 token 负对数似然为

$$
\ell_t(\theta)=-\ln p_\theta(w_t\mid c_t)
=-y_{t,w_t}+\ln\sum_{v=1}^{V}e^{y_{t,v}}.
$$

定义 softmax 输出 $p_t=\operatorname{softmax}(y_t)$ 与误差向量 $g_t=p_t-e_{w_t}\in\mathbb R^V$（$e_{w_t}$ 是目标词的 one-hot）。对输出层参数求梯度：

$$
\frac{\partial\ell_t}{\partial U}=g_t h_t^\top,\qquad
\frac{\partial\ell_t}{\partial b_o}=g_t,\qquad
\frac{\partial\ell_t}{\partial h_t}=U^\top g_t,
$$

再通过 $h_t=\tanh(z_t)$ 反传到隐藏层：$\delta_t=(U^\top g_t)\odot(1-h_t^2)$（$\odot$ 逐元素乘），

$$
\frac{\partial\ell_t}{\partial H}=\delta_t x_t^\top,\qquad
\frac{\partial\ell_t}{\partial b_h}=\delta_t,\qquad
\frac{\partial\ell_t}{\partial x_t}=H^\top\delta_t.
$$

最后把 $x_t$ 按位置切片回各词的嵌入行：若 $x_t=[E[w_{t-m}];\dots;E[w_{t-1}]]$，则第 $r$ 个窗口位置的嵌入梯度是 $\partial\ell_t/\partial x_t$ 对应切片的拷贝；同一个词在窗口或不同样本中出现多次时梯度累加。**共享**的数学后果是：一个词的嵌入由它在所有上下文中的预测误差共同更新；如果 “cat” 和 “dog” 在语料中出现在相似窗口里，它们的嵌入会向相似方向移动，从而使相似上下文的输出分布互相影响——这就是“从统计强度共享中缓解稀疏”的机制。注意似然是关于网络参数非凸的（含 tanh 与多输出 softmax 的联合），训练靠 SGD/Adam 等局部优化，而非 HMM 的闭式计数。

### 2. RNN LM 的 BPTT 与梯度消失/爆炸

按 $h_t=\tanh(W_h h_{t-1}+W_x e_t+b_h)$、$y_t=Uh_t+b_o$、$p_t=\operatorname{softmax}(y_t)$，时刻 $t$ 的损失为 $L_t=-\ln p_t(w_{t+1})$，总损失 $L=\sum_{t=1}^{T-1}L_t$。记 $g_t=p_t-e_{w_{t+1}}\in\mathbb R^V$。输出层梯度与 NPLM 相同：

$$
\frac{\partial L_t}{\partial U}=g_t h_t^\top,\quad
\frac{\partial L_t}{\partial b_o}=g_t,\quad
\frac{\partial L_t}{\partial h_t}\Big|_{\text{direct}}=U^\top g_t.
$$

隐状态的影响会跨时间传播：$h_t$ 同时影响当前输出与下一隐状态 $h_{t+1}$，因此总梯度满足递推

$$
\frac{\partial L}{\partial h_t}
=U^\top g_t
+\left(\frac{\partial h_{t+1}}{\partial h_t}\right)^\top
\frac{\partial L}{\partial h_{t+1}},
\qquad
\frac{\partial h_{t+1}}{\partial h_t}
=\operatorname{diag}(1-h_{t+1}^2)\,W_h
$$

（$1-h_{t+1}^2$ 逐元素平方来自 tanh 导数）。展开这个递推，来自未来第 $t+k$ 步损失对 $h_t$ 的贡献包含乘积

$$
\left(\prod_{u=1}^{k}\operatorname{diag}(1-h_{t+u}^2)W_h\right)^{\!\top}
\frac{\partial L_{t+k}}{\partial h_{t+k}}.
$$

当 $W_h$ 的谱范数与 tanh 导数 $<1$ 时，长 $k$ 的乘积指数衰减，**梯度消失**：远处 token 的误差几乎不影响当前参数，模型学不到长依赖；当乘积范数 $>1$ 时可能指数增长，**梯度爆炸**：训练不稳定、loss 发散。LSTM/GRU 用门控与加法细胞状态缓解（并非保证）这个问题，这也是 RNN LM 从简单 RNN 升级到 LSTM 的主要原因。工程上常用**梯度裁剪**（如按全局范数裁剪到阈值 1–5）、合适的学习率/衰减、正交或小尺度初始化来稳定训练。

**截断 BPTT（truncated BPTT）。** 为控制内存与计算，常在每 $K$ 步截断反传：前向仍然（可选地）维护连续隐状态，但反向时把 $\partial L/\partial h_{t-K}$ 截断为零，只反传最近 $K$ 步。它把每段的时间复杂度从 $\mathcal O(T)$ 反传降到 $\mathcal O(K)$ 每步、内存从 $\mathcal O(T)$ 降到 $\mathcal O(K)$，代价是**忽略超过 $K$ 步的梯度贡献**（引入偏差，长依赖只能通过隐状态前向携带而不能被直接优化）。$K$ 通常取数十步（例如 20–50），并在连续语料上以固定步长切块训练；与完整 BPTT 相比，截断可能使模型更依赖短程线索，长程 NLL 改善有限。

### 3. 与 n-gram 的偏差–方差对比

把语言模型的误差粗略分为偏差（模型族表达真实分布的能力不足）与估计方差（有限数据下参数拟合噪声）。n-gram 的矛盾是：$n$ 小 → 强 Markov 截断、偏差大，但每个上下文样本多、方差小；$n$ 大 → 偏差小，但上下文种类 $V^{n-1}$ 爆炸、每格样本稀少、方差大且零概率频发。NPLM 在固定窗口长度上与 n-gram 有相近的“窗口截断偏差”，但通过嵌入与共享隐藏层降低了有效参数数量并让相似上下文共享统计强度，从而在相同数据下降低估计方差，对未见组合给出更平滑（非零）概率；代价是优化成本、超参数与模型容量选择，且固定窗口不能利用窗口外更远的历史。RNN LM 通过隐状态在原理上减少了窗口截断偏差（不再显式限制 $m$），但引入了优化/有限状态压缩带来的方差与不稳定性：梯度消失/爆炸、长程记忆受限、截断 BPTT 的偏差以及训练时间顺序性。因此，“RNN 比 n-gram 偏差小、方差大”只能作为定性直觉，不能推出任何数据规模下 RNN 的泛化误差必然更低；实际取决于数据量、正则、序列长度分布与优化是否成功。

## 算法、机制与训练稳定性

下面给出 NPLM 与 RNN LM 的训练流程，以及大词表/正则的关键考量。

```text
# NPLM 单步训练（一个上下文窗口）
输入: 窗口词 c = [w_{t-m},...,w_{t-1}], 目标 w_t, 参数 E,H,b_h,U,b_o
x = concat(E[c_1], ..., E[c_m])        # md 维
h = tanh(H x + b_h)                     # 共享隐藏层
y = U h + b_o                           # 若原版有直接连接，加 W x
p = softmax(y)                          # O(V) 精确全词表 softmax
g = p - one_hot(w_t)
ℓ = -log p[w_t]
ΔU = g h^T; Δb_o = g
δ_h = (U^T g) ⊙ (1 - h^2)
ΔH = δ_h x^T; Δb_h = δ_h; Δx = H^T δ_h
对窗口每个位置把 Δx 的对应切片加回 E[word] 的梯度
用 SGD/Adam 更新 θ，可加 L2/权重衰减与梯度裁剪

# RNN LM 一步（截断 BPTT，窗口长度 K）
h[0] = h_init（或上个截断段保留的值，但 detach 计算图）
for t = 1..K:
    e_t = E[w_t]
    h[t] = tanh(W_h h[t-1] + W_x e_t + b_h)   # LSTM 时换成门控递推
    y_t = U h[t] + b_o; p_t = softmax(y_t)
    ℓ += -log p_t[w_{t+1}]
反向从 t=K 到 1 递推 δ_h[t] = U^T g_t + (W_h^T δ_h[t+1]) ⊙ (1 - h[t+1]^2)
（t=K+1 的梯度视为 0，即截断）
累积参数梯度并更新；把 h[K] 作为下一段初始状态（detach）
```

**正则化与规模。** ① **Dropout on LSTM**：Zaremba et al. (2014) 发现不能像前馈网络那样在整个循环连接上直接加标准 dropout（会损伤记忆）；有效做法是只在**非循环连接**（词嵌入输入、隐层到输出等）上施加 dropout，并常用跨时间步共享的 dropout mask（同一 mask 在每个时间步作用，即 variational dropout 的想法）。该工作在大规模语言模型上验证了适当的 dropout 与学习率衰减能显著降低验证困惑度，说明正则化对 RNN LM 至关重要（[zaremba-2014-rnn-reg](source:zaremba-2014-rnn-reg)）。② **训练稳定性**：简单 RNN 的 BPTT 易梯度爆炸，需全局梯度裁剪、合理初始化、较小的学习率与学习率衰减；LSTM 的细胞状态与门控缓解梯度消失，但门饱和、长序列截断与输出层成本仍然存在。③ **大词表输出层**：精确 softmax 的每个位置要计算 $V$ 个 logits 与归一化，时间为 $\mathcal O(Vd_h)$、输出层参数 $\mathcal O(Vd_h)$，当 $V$ 达 $10^5$–$10^6$ 时成为主要瓶颈。解决办法包括共享/绑定输入输出嵌入、投影层（低秩输出）、层次 softmax、负采样/重要性采样、自适应 softmax（按频率分簇）与字符/子词输入等；不同方法的目标与偏差不同，不能简单互换并声称等价于精确 softmax。Jozefowicz et al. (2016) 在大规模基准上系统考察了 RNN/LSTM LM 的规模、输出层替代目标、输入表示与模型集成等极限，报告了当时显著的困惑度改进，同时暴露大词表计算与长程结构建模的限制（[jozefowicz-2016-limits](source:jozefowicz-2016-limits)）。④ **训练/推理一致性**：语言模型训练用 teacher forcing（用真实历史 $w_{<t}$ 作为输入），推理时用模型自己采样/贪心生成的历史；误差会逐步累积（暴露偏差），且 RNN 的顺序计算使训练不能像 Transformer 那样沿时间并行（除非使用 chunk/并行扫描等工程技巧）。

## 手算示例：NPLM 前向与反向、RNN LM 两步前向

### 示例一：小型 NPLM 的前向、NLL 与梯度

取词表 $V=3$（词 $a,b,c$），嵌入维度 $d=2$，窗口大小 $m=2$，隐藏维度 $h=2$。上下文为 $(w_{t-2},w_{t-1})=(a,b)$，目标词为 $c$。嵌入矩阵为

$$
E=\begin{pmatrix}
0.2&-0.1\\
0.1&0.3\\
0.0&0.2
\end{pmatrix}
\quad(\text{行分别为 }a,b,c),
$$

拼接输入 $x=[E[a];E[b]]=[0.2,-0.1,0.1,0.3]^\top$。隐藏权重与偏置（省略直接连接 $W$）：

$$
H=\begin{pmatrix}0.5&0.1&-0.2&0.3\\0.0&0.4&0.2&-0.1\end{pmatrix},\quad
b_h=\begin{pmatrix}0.1\\-0.2\end{pmatrix},
$$

输出权重与偏置：

$$
U=\begin{pmatrix}0.6&0.2\\-0.3&0.5\\0.8&-0.4\end{pmatrix},\quad
b_o=\begin{pmatrix}0\\0.1\\0\end{pmatrix}.
$$

**前向。** $Hx=(0.16,-0.05)^\top$，加偏置 $z=(0.26,-0.25)^\top$；$h=\tanh(z)\approx(0.2543,-0.2449)^\top$。输出 logits：

$$
y=Uh+b_o\approx(0.1036,\ -0.0987,\ 0.3014)^\top.
$$

（例如 $y_a=0.6\times0.2543+0.2\times(-0.2449)+0\approx0.1036$。）softmax：

$$
p\approx(0.3294,\ 0.2691,\ 0.4015),\qquad
\ell=-\ln p_c\approx-\ln0.4015\approx0.9126\ \text{nats}.
$$

如果这一 token 单独计算，其指数化的损失为 $e^{0.9126}\approx2.4907$（单 token PPL，仅供演示；真实 PPL 要对整个测试集平均 NLL 后指数化）。

**反向。** 误差向量 $g=p-e_c\approx(0.3294,0.2691,-0.5985)^\top$。输出层梯度：$\partial\ell/\partial U=g h^\top$，例如目标行 $c$ 的梯度为

$$
g_c\,h^\top=-0.5985\times(0.2543,-0.2449)\approx(-0.1522,\ 0.1466),
$$

即 $U_{c,\cdot}$ 在 SGD 中会沿 $+0.1522,-0.1466$ 方向（减学习率乘梯度）更新，降低对 $c$ 的负对数似然。隐藏层梯度：$U^\top g\approx(-0.3619,\ 0.4398)^\top$，乘 tanh 导数 $1-h^2\approx(0.9353,0.9400)$ 得 $\delta\approx(-0.3385,0.4135)^\top$；于是 $\partial\ell/\partial H=\delta x^\top$，$\partial\ell/\partial x=H^\top\delta\approx(-0.1692,0.1315,0.1504,-0.1429)^\top$。把 $\partial\ell/\partial x$ 的前两维加回 $E[a]$、后两维加回 $E[b]$：同一个嵌入行会在所有出现位置共享并累加梯度；目标词 $c$ 的嵌入在本步没有作为输入出现，因此本步不直接收到梯度（除非输入输出权重绑定或 $c$ 出现在其他窗口）。若用学习率 $\eta$，按 $U\leftarrow U-\eta\,\partial\ell/\partial U$ 等更新即可完成一步 SGD。这个手算展示了：NPLM 的“共享”不是抽象口号，而是同一行嵌入在每一步被反向传播的梯度累加。

### 示例二：小型 RNN LM 的两步前向与困惑度

取词表 $\{a,b,c\}$，输入用 one-hot 表示（等价于嵌入表就是单位阵，$d=3$），隐藏维度 $d_h=2$，$h_0=(0,0)$。参数为

$$
W_x=\begin{pmatrix}0.4&-0.1&0.2\\0.1&0.3&-0.2\end{pmatrix},\quad
W_h=\begin{pmatrix}0.5&0.2\\-0.1&0.4\end{pmatrix},\quad
b_h=\begin{pmatrix}0\\0.1\end{pmatrix},
$$

$$
U=\begin{pmatrix}0.6&0.1\\-0.4&0.5\\0.3&-0.2\end{pmatrix},\quad b_o=(0,0,0).
$$

序列为 $a\to b\to c$（读入 $a$ 预测 $b$，读入 $b$ 预测 $c$）。

**第一步（输入 $a$）。** $W_x a=(0.4,0.1)^\top$，$W_h h_0=0$，加偏置得 $z_1=(0.4,0.2)^\top$，$h_1=\tanh(z_1)\approx(0.3799,0.1974)^\top$。输出 logits $Uh_1\approx(0.2477,-0.0533,0.0745)^\top$，softmax 得 $p(\cdot\mid a)\approx(0.3874,0.2867,0.3258)$。目标 $b$ 的损失 $-\ln0.2867\approx1.2492$。

**第二步（输入 $b$ 与 $h_1$）。** $W_x b=(-0.1,0.3)^\top$，$W_h h_1\approx(0.2294,0.0410)^\top$，加偏置得 $z_2\approx(0.1294,0.4410)^\top$，$h_2\approx(0.1287,0.4144)^\top$。输出 logits $Uh_2\approx(0.1187,0.1557,-0.0443)^\top$，softmax 得 $p(\cdot\mid a,b)\approx(0.3463,0.3594,0.2943)$。目标 $c$ 的损失 $-\ln0.2943\approx1.2233$。

两步总 NLL $=2.4725$，平均交叉熵 $=1.2362$ nats/token，困惑度 $=e^{1.2362}\approx3.4427$。注意第二步的输出分布已经通过 $h_2$ 利用了 $a$ 的信息（尽管输入当前只有 $b$）；若把序列延长，隐状态继续递推，这就是 RNN 相对固定窗口的信息压缩机制。数值核对时可把每一步的 $p$ 相加检查为 1，并用有限差分验证某个参数（如 $W_h$ 的一个元素）的 BPTT 梯度。

## 对比与权衡：n-gram、NPLM、RNN/LSTM LM 与后续预训练

| 模型 | 上下文 | 参数与共享 | 数据稀疏处理 | 训练/计算特点 | 主要优势与局限 |
| --- | --- | --- | --- | --- | --- |
| n-gram + 平滑 | 固定 $n-1$ 词 | 每个 n-gram 独立计数；参数 $\mathcal O(V^n)$ | 折扣/插值/回退，仍受未见组合影响 | 计数闭式、查询快、可解释 | 简单强基线；长程依赖与语义泛化差 |
| NPLM | 固定窗口 $m$ | 嵌入表 $Vd$、共享隐藏层 $h(md+1)$、输出层 $V(h+1)$；关于 $m$ 线性 | 分布式表示让相似上下文共享统计强度；固定窗口仍限制泛化 | 随 context 长度线性；每步输出 $O(Vh)$ softmax；非凸 SGD | 极大缓解参数爆炸；可学习词向量；窗口截断、全词表输出贵 |
| RNN LM（简单 RNN/LSTM） | 隐状态压缩的变长历史 | 权重沿时间共享，参数量与 $T$ 无关（除词表） | 隐状态持续携带信息；梯度与状态容量限制长程学习 | 沿时间顺序训练，BPTT/截断 BPTT；每步 $O(Vd_h)$ 输出 | 无固定窗口；可处理变长上下文；梯度消失/爆炸、顺序计算、大词表输出瓶颈 |
| 现代 Transformer/预训练 LM | 自注意力覆盖长上下文 | 多头自注意力与前馈层，规模巨大 | 大规模数据 + 子词 + 参数化表示；仍需处理长尾与 OOD | 训练沿序列可并行（但注意力 $O(T^2)$）；自回归解码顺序 | 表达与规模优势强；上下文窗口、计算与数据质量成为新约束（细节见 `core.pretrain` 与 `core.arch`） |

**与 n-gram 的关系。** NPLM 与 n-gram 都可以看成“给定局部上下文预测下一词”的条件模型，但 NPLM 用分布式参数共享替代离散查表，并直接优化负对数似然；它在训练集上不再有“未见 n-gram 零概率”的离散硬边界（只要嵌入与权重使输出非零），但**不意味着数据稀疏消失**：罕见词的嵌入可能训练不足，组合泛化只在相似表示能覆盖的范围有效；模型仍需要 `<UNK>`/子词、正则与足够数据。RNN LM 相比 NPLM 去掉了固定窗口，但隐状态是确定性、有限维压缩，BPTT 的梯度问题与截断使“理论上的无限上下文”在实践中常退化为有效短/中程记忆；Transformer 用注意力显式访问历史 token，缓解了 RNN 的顺序瓶颈与部分长程问题，但引入了新的计算/记忆成本，这属于后续主题。

**向静态词向量与上下文表示的过渡（桥接）。** NPLM 的嵌入矩阵 $E$ 是“词到向量的查找表”，其训练目标是语言建模；这直接启发了静态词向量工作：word2vec 用 Skip-gram/CBOW 简化训练目标并引入层次 softmax 或负采样，把词向量学习从完整 LM 中抽离出来（见 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 与 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)）。静态词向量（包括 GloVe 等）每个词只有一个向量，无法区分多义词在不同上下文的含义；RNN LM 的隐状态 $h_t$ 虽然依赖上下文，但在 NPLM/RNN LM 时代主要作为预测下一词的状态，而不是作为通用上下文表示接口。后来的预训练模型把“语言模型目标”与“上下文表示”结合，产生了 ELMo/BERT/GPT 等路线；其目标细节、掩码/自回归选择与 Transformer 架构不在本单元重复，分别指向 [GloVe、全局共现与上下文表示的过渡](unit:fnd.nlp.words.glove-contextual)、[表示学习与分布语义](unit:core.token.repr.distributional) 与 [自回归语言建模](unit:core.pretrain.objective.ar)。本单元需要记住的桥接结论是：**NPLM 给出了“嵌入 + 神经网络条件概率”的范式，RNN LM 给出了“共享状态处理变长历史”的范式；现代预训练是这两条思路在更大模型、注意力和大规模数据上的延续，而不是从零出现。**

## 成立条件、反例与常见误区

1. **“神经语言模型彻底消除了数据稀疏。”** 反例：NPLM 仍只依赖窗口 $m$ 个词；如果某个罕见词只出现几次，其嵌入更新很少，模型对它的估计仍很差；测试时出现未登录词或与训练分布差异大的领域，仍需要 `<UNK>`、子词、字符特征或回退。参数共享只是把稀疏性从“离散格子”转移到“嵌入与函数空间”，并没有凭空创造数据；数据稀疏在输入/输出层依然存在。
2. **“RNN LM 能记住任意长的上下文。”** 反例：隐状态维度固定、每步经过 tanh/门控压缩；BPTT 的连乘 Jacobian 会消失或爆炸，截断 BPTT 还显式丢弃超过 $K$ 步的梯度。即使理论感受野无限，训练信号与状态容量限制了长程记忆；实际生成中很早就出现遗忘或重复。判断长程能力要看具体任务、长度外推实验与探针，而不是只看模型是否“循环”。
3. **“截断 BPTT 等价于完整 BPTT。”** 反例：截断把 $\partial L/\partial h_{t-K}$ 设为零，丢掉了未来超过 $K$ 步的梯度项，是有偏估计；它能降低内存/计算并让模型通过隐状态前向保留一定信息，但不会优化远距离依赖的梯度。$K$ 太小时长程 NLL 与生成质量变差；$K$ 太大则训练成本/显存上升。
4. **“Dropout 可以直接加在 RNN 每一步的隐状态上，和普通 dropout 一样。”** 反例：在循环连接上独立地逐时间步随机置零会破坏状态携带的历史，使长期记忆噪声化；Zaremba et al. (2014) 的有效方案是只在非循环连接（输入嵌入、隐层到输出等）加 dropout，并常在同一序列的时间步共享 dropout mask。不同类型的 recurrent dropout（如 Variational RNN）有不同假设，不能混同；语言模型实验也表明 dropout 位置/共享方式对结果敏感。
5. **“NPLM 的隐藏层/嵌入参数少，所以训练和推理一定便宜。”** 反例：NPLM 的输出层参数量 $V(h+1)$ 与词表 $V$ 成正比，每个 token 要在 $V$ 维上做 softmax；当 $V=10^5$、$h=200$ 时，单步输出层就是约两千万参数、$O(Vh)$ 计算，往往比隐藏层大得多。RNN LM 还要沿时间顺序计算；参数少不等于 FLOPs 少或可并行。
6. **“训练时用 teacher forcing，推理时也等价。”** 反例：训练时每个位置输入真实前缀，推理时输入的是模型自己生成的前缀；一旦前面预测错了，后续条件分布会偏离训练分布（暴露偏差），错误会累积，尤其在长文本生成上。语言模型的条件概率定义是自回归的，但训练与自由运行的分布差异需要在评估/解码策略中考虑。
7. **“NPLM/RNN LM 的困惑度可以与 n-gram 或其他分词器的困惑度直接比较，越低越强。”** 反例：困惑度依赖词表、分词、`<UNK>` 与句子边界约定；词级模型和子词/字符模型的 bits/token 不可比，应使用 bits-per-byte 或统一重分词。模型规模、训练数据、正则与是否使用近似 softmax 也会改变可比较性。现代口径见 [损失、困惑度与跨分词器比较](unit:core.pretrain.eval.loss)。
8. **“嵌入向量相似就必然对应语义相似，神经 LM 自动解决词义。”** 反例：嵌入几何由训练目标、数据规模、共现模式与优化共同决定；相似度可能被高频搭配、领域偏差或句法位置主导；静态嵌入对多义词只能给一个平均向量。NPLM 的嵌入首先是为预测下一词服务的副产物，其语义性质是经验观察而非模型保证；上下文表示与词义消歧需要单独评估。

## 前沿与开放问题

本单元的 NPLM/RNN LM 是前 Transformer 主线，但 2024 年后的研究仍在重新审视其中三个核心问题：n-gram 式局部统计、语言模型评估/估计口径，以及循环/状态压缩的表达边界。

- **神经语言模型与上下文 n-gram 定律。** ICML 2025 同行评议工作 [Varre et al., 2025](source:incontext-ngram-2025) 研究 Transformer 在 in-context n-gram 预测上的损失景观，给出子 n-gram 构型成为驻点的充分条件并构造近驻点解，解释训练平台期/阶段式学习。这与 NPLM/RNN LM 的经典问题相连：模型学到的是局部 n-gram 统计还是更长程结构？在简化模型上得到的驻点结构能否外推到真实规模、归纳头与自然语言，仍是开放问题；对本单元而言，它提示“n-gram 近似”并没有被神经网络抛弃，而是可作为分析神经 LM 记忆与泛化的探针。
- **语言模型 surprisal 与 unigram 频率的估计一致性。** 2026 年预印本 [Hopton et al., 2026](source:unigram-surprisal-2026) 指出，从神经语言模型取 contextual surprisal、而从独立语料计数取 unigram surprisal 的做法会破坏概率关系；作者在同一语言模型下用蒙特卡洛/边缘化统一估计，并报告预测贡献变化。该工作强调神经 LM 概率与频率计数的口径一致性，对 RNN/Transformer LM 的困惑度与心理语言学评估都有启示；但它尚为预印本，估计器偏差/方差、跨模型与跨语言稳健性需要复现与争议检验。
- **循环/状态空间模型的表达力与状态跟踪。** ICML 2024 同行评议工作 [Merrill et al., 2024](source:illusion-state-ssm-2024) 证明状态空间模型（SSM）在状态跟踪与形式语言任务上的表达力限制与 Transformer 类似，否定“带隐状态的循环/SSM 模型天然更强状态跟踪”的直觉。RNN LM 的隐状态递推与 SSM 的连续状态更新在结构上同属压缩历史；该结果提醒我们，仅凭循环结构不能宣称获得无界记忆，实际能力取决于状态转移的精度、深度与训练。开放问题包括：概率隐状态模型、连续状态模型与注意力模型在长程依赖、低资源学习与可解释性上的可证差异，以及状态压缩何时足够、何时必须显式检索/外置记忆；形式语言类上的实证边界可参见 [形式语言与自动机](topic:fnd.nlp.formal)。

## 自测与面试追问

以下为自测题与答案要点，不是企业真题。

1. **概念题**：写出 NPLM 的条件概率公式与参数规模，并解释它如何缓解 n-gram 的维数灾难、为什么没有完全消除窗口假设。  
   *答案要点*：$x=[E[w_{t-m}];\dots;E[w_{t-1}]]$，$h=\tanh(Hx+b_h)$，$p(w_t=j\mid c_t)=\operatorname{softmax}(Uh+Wx+b_o)_j$；参数约 $Vd+h(md+1)+V(h+1)$（加直接连接再算），关于窗口 $m$ 线性而非 $V^{m+1}$；嵌入共享让相似上下文共享统计强度，降低估计方差；但条件仍只看最近 $m$ 个词，长程依赖与 OOV/低频词仍受限。
2. **推导/计算题**：在本文 NPLM 小例子中，给定 $p=(0.3294,0.2691,0.4015)$、目标 $c$、$h=(0.2543,-0.2449)$，写出 $U$ 的目标行梯度与 $\partial\ell/\partial h$，并说明后续如何更新嵌入。  
   *答案要点*：$g=p-e_c=(0.3294,0.2691,-0.5985)$；目标行梯度 $g_c h^\top\approx(-0.1522,0.1466)$；$\partial\ell/\partial h=U^\top g\approx(-0.3619,0.4398)$，乘 $1-h^2$ 得 $\delta\approx(-0.3385,0.4135)$；$\partial\ell/\partial x=H^\top\delta\approx(-0.1692,0.1315,0.1504,-0.1429)$，把前两维加回 $E[a]$、后两维加回 $E[b]$（同一行跨位置累加）。
3. **推导/辨析题**：写出 RNN LM 的 BPTT 中 $\partial L/\partial h_t$ 的递推，解释梯度消失/爆炸与截断 BPTT 的偏差。  
   *答案要点*：$\partial L/\partial h_t=U^\top g_t+(\operatorname{diag}(1-h_{t+1}^2)W_h)^\top\partial L/\partial h_{t+1}$；展开为连乘 Jacobian，谱范数 <1 指数衰减（消失）、>1 可能指数增长（爆炸）；截断 BPTT 令 $h_{t-K}$ 的后续梯度为 0，只反传最近 $K$ 步，降低内存/时间但有偏，长程依赖优化受影响；用梯度裁剪、学习率控制与 LSTM 门控缓解。
4. **应用/设计题**：若要为一个 $V=50{,}000$、训练 token 约 $10^8$ 的任务选择 NPLM、RNN LM 或 n-gram，你会怎么考虑？大词表 softmax 如何处理？  
   *答案要点*：先按数据规模/任务需求：n-gram 计数快、可解释，作为强基线；NPLM/RNN LM 在需要分布式泛化与长上下文时更好，但需 GPU、调参与足够数据，并注意 $10^8$ token 下 RNN 顺序训练成本。大词表 softmax 需共享/绑定嵌入、投影层、层次 softmax、负采样/重要性采样、自适应 softmax 或子词/字符输入，并在评估时明确它们与精确 softmax 的差异与归一化口径；也可以训练小模型/混合基线比较。评估用相同分词/词表下的验证/测试 PPL 与下游指标。
5. **辨析题**：为什么说“NPLM 或 RNN LM 的困惑度比另一个低就更好”不成立？需要核对哪些条件？  
   *答案要点*：需同一测试语料/分词/词表、相同 `<UNK>` 与句首尾约定、相同上下文可用性与输出归一化（精确 softmax vs 近似/未归一化）、相同平均口径（per-token NLL 后指数化，而非平均每句 PPL 或只算部分 token）、模型容量/参数/训练数据/正则/是否早停一致；PPL 也不测量生成质量、长程能力或下游任务表现。跨分词器应改用 bits-per-byte；低 PPL 可能来自对测试集过拟合或超参选择泄漏。

## 参考资料与覆盖检查

- Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin, *A Neural Probabilistic Language Model*（JMLR, 2003）：NPLM、分布式词表示、共享隐藏层与直接 softmax（[bengio-2003](source:bengio-2003)）。
- Tomáš Mikolov, Martin Karafiát, Lukáš Burget, Jan Černocký, Sanjeev Khudanpur, *Recurrent neural network based language model*（Interspeech 2010）：RNN LM 原始工作（[mikolov-2010-rnnlm](source:mikolov-2010-rnnlm)）。
- Wojciech Zaremba, Ilya Sutskever, Oriol Vinyals, *Recurrent Neural Network Regularization*（arXiv 预印本, 2014）：LSTM 的 dropout 正则与语言模型实验（[zaremba-2014-rnn-reg](source:zaremba-2014-rnn-reg)）。
- Rafał Jozefowicz et al., *Exploring the Limits of Language Modeling*（arXiv 预印本, 2016）：大规模 RNN/LSTM LM 的词表、输出层、长程结构极限（[jozefowicz-2016-limits](source:jozefowicz-2016-limits)）。
- Aditya Varre, Gizem Yüce, Nicolas Flammarion, *Learning In-context n-grams with Transformers: Sub-n-grams Are Near-stationary Points*（ICML 2025，同行评议）：Transformer 上下文 n-gram 损失景观（[incontext-ngram-2025](source:incontext-ngram-2025)）。
- Zachary Hopton et al., *Revisiting the Estimation of Unigram Surprisal in Computational Psycholinguistics*（arXiv 预印本, 2026）：unigram/contextual surprisal 统一估计（[unigram-surprisal-2026](source:unigram-surprisal-2026)）。
- William Merrill, Jackson Petty, Ashish Sabharwal, *The Illusion of State in State-Space Models*（ICML 2024，同行评议）：状态空间模型的状态跟踪与表达力限制（[illusion-state-ssm-2024](source:illusion-state-ssm-2024)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① NPLM 的嵌入表、共享隐藏层、窗口拼接与直接 softmax——见“定义、符号与网络结构”、推导 1 与手算示例一；② RNN LM 的隐状态递推、输出分布与 BPTT/截断 BPTT——见定义、推导 2、算法伪代码与手算示例二；③ 正则与规模：LSTM dropout、大词表输出层与训练稳定性——见“正则化与规模”与对比表；④ 困惑度与数据稀疏缓解、与 n-gram 的偏差–方差对比——见推导 3、对比表与误区 1–5、7；⑤ 向静态词向量与上下文表示过渡——见“向静态词向量与上下文表示的过渡（桥接）”。边界上，n-gram 计数与困惑度定义归 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle) 与 [平滑方法：Add-k、Good-Turing 与 Kneser-Ney](unit:fnd.nlp.lm.smoothing)，RNN/LSTM 的机制与反向传播细节归 [RNN 递归计算与时间反向传播](unit:fnd.nlp.seq2seq.rnn-bptt) 与 [LSTM、GRU 与门控机制](unit:fnd.nlp.seq2seq.lstm-gru)，word2vec 的层次 softmax/负采样归 [Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 与 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling)，上下文表示与预训练目标归 [表示学习与分布语义](unit:core.token.repr.distributional) 与 [自回归语言建模](unit:core.pretrain.objective.ar)。
