---
uid: core.pretrain.objective.ar
kind: unit
title: 自回归语言建模
description: 从链式分解推导自回归语言建模的负对数似然、困惑度口径、因果掩码并行训练与 KV 缓存成本，辨析暴露偏差与规模经验。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

给定一段文本，如何用参数化分布为它赋概率，并从无标注语料中训练这个分布？自回归语言建模的回答是：按从左到右的顺序，把整段文本的概率写成每一步“给定前缀预测下一个 token”的条件概率乘积。GPT 系列、LLaMA 与 Qwen 等解码器基座都采用这一目标 [GPT-3](source:gpt3-2020) [LLaMA 3](source:llama3-2024) [Qwen3](source:qwen3-2025)。它连接三件事：信息论中的交叉熵与困惑度、Transformer 中保证不看未来的因果掩码，以及训练可沿时间维并行而推理须逐 token 的工程结构。

需要明确：它不是“定理保证最优”的目标，而是建模选择。其优势是与生成过程一致、每个 token 都提供监督、训练可并行；代价是训练与推理输入分布不一致、长序列的二次注意力成本与逐 token 解码延迟。理解这些取舍比记公式更重要。

学完本单元，应能：

- 写出链式分解并解释条件分布如何由 logits 加 softmax 参数化，说明为何这不是“token 独立”假设。
- 从最大似然推导负对数似然与交叉熵的等价关系，并手算 NLL、PPL 与 bits-per-byte。
- 解释因果掩码、教师强制（teacher forcing）与训练并行图，区分训练与推理的依赖结构。
- 估计 KV 缓存的时间与空间复杂度，解释逐 token 生成成本与上下文限制。
- 识别暴露偏差、误差累积、困惑度跨分词器不可比等误区，判断何时转向掩码语言模型、span corruption 或 FIM。

## 先修与直觉

先修包括：语言模型的条件概率定义与 tokenization 基础 [语言模型基础](topic:fnd.nlp.lm)，熵、交叉熵与 KL 散度 [信息论基础](topic:fnd.math.information)，以及神经网络前向、反向传播与 Transformer 结构直觉 [深度学习基础](topic:fnd.dl.neural)。

直觉图像：生成一句话像“每读一个词猜下一个词”。模型读完前缀 $x_{<t}$ 后，在词表上输出概率分布，真实的下一个 token 获得其中某个概率；整句概率就是每一步真实 token 概率的连乘。训练时老师把正确历史前缀直接递到每一步，因此所有位置的“预测—对答案”可同时进行；推理时没有老师，模型只能把自己刚生成的 token 喂回下一步，形成严格串行的链。

直觉有两个边界。第一，连乘来自概率论链式法则，每一步条件分布依赖完整前缀，并非把各位置当成互不相关的独立事件；只有每一步忽略历史的模型才退化为独立假设。第二，“每一步概率高”不等于“整段文本真实或有用”：概率衡量的是训练分布与模型容量下的似然，不直接等于事实正确性、指令遵循或安全性。

## 定义、符号与假设

**定义（token 序列与模型）。** 设词表 $V$ 有限，$\mathrm{card}(V)$ 为其大小；输入是 token 序列 $x_{1:T}=(x_1,\dots,x_T)$，其中 $x_t\in V$，可含起始符 $\langle\mathrm{bos}\rangle$ 与结束符 $\langle\mathrm{eos}\rangle$。记前缀 $x_{<t}=(x_1,\dots,x_{t-1})$，模型用参数 $\theta$ 定义条件分布 $p_\theta(x_t\mid x_{<t})$。典型实现先由 Transformer 与线性头给出 logits $z_{t,v}$，再在词表维度归一化：

$$
p_\theta(x_t=v\mid x_{<t})=\frac{\exp(z_{t,v})}{\sum_{u\in V}\exp(z_{t,u})},\qquad v\in V.
$$

**定义（自回归分解）。** 序列概率定义为各步条件概率之积：

$$
p_\theta(x_{1:T})=\prod_{t=1}^{T}p_\theta(x_t\mid x_{<t}).
$$

“自回归”指第 $t$ 步的预测分布只以 $t$ 之前的 token 为条件，而把该步预测出的 token 作为后续步骤的输入。

**假设与约定。** 后续推导依赖：（1）词表有限固定，待预测 token 都在 $V$ 中；（2）训练数据以 token 序列给出，训练与评测使用同一分词器；（3）模型对真实 token 给出正概率，否则对数发散；（4）训练采用教师强制，第 $t$ 步输入是数据中的真实前缀 $x_{<t}$，不是模型自生成的 $\hat x_{<t}$；（5）实际模型上下文窗口有限，条件 $x_{<t}$ 常被截断为最近 $L_{\max}$ 个 token，完整链式分解只在窗口内成立；（6）语料来自未知分布 $P$，是否独立同分布是分析假设而非事实。

需区分三类陈述：链式法则是概率论恒等式；负对数似然与交叉熵的等价是代数恒等式；规模与零样本能力的关联是经验观察，不是定理。

## 推导：链式分解、交叉熵与困惑度

### 从联合概率到乘积

对任意联合分布，反复使用 $p(a,b)=p(a)p(b\mid a)$，可得

$$
p(x_1,\dots,x_T)=p(x_1)\prod_{t=2}^{T}p(x_t\mid x_{<t})=\prod_{t=1}^{T}p(x_t\mid x_{<t}),
$$

其中 $p(x_1\mid x_{<1})=p(x_1)$，或写成以 $\langle\mathrm{bos}\rangle$ 为条件。推导只用概率乘法恒等式，没有引入独立性。若条件中混入 $x_t$ 或未来 token，乘积就不再等于左侧联合分布，训练也会泄漏答案。

### 最大似然与负对数似然

给定 $M$ 段序列组成的语料 $\mathcal{D}=\{x^{(i)}_{1:T_i}\}_{i=1}^M$，对数似然为

$$
\log p_\theta(\mathcal{D})=\sum_{i=1}^{M}\sum_{t=1}^{T_i}\log p_\theta\!\left(x^{(i)}_t\mid x^{(i)}_{<t}\right).
$$

令语料总 token 数 $N=\sum_i T_i$，最大似然等价于最小化按 token 平均的负对数似然：

$$
\mathcal{L}(\theta)=-\frac{1}{N}\sum_{i=1}^{M}\sum_{t=1}^{T_i}\log p_\theta\!\left(x^{(i)}_t\mid x^{(i)}_{<t}\right).
$$

除以常数 $N$ 不改变最优解，却让损失与序列长度、批大小解耦。实践中把序列打包到固定长度窗口，并按有效 token 掩码求平均；padding 不计入 $N$。

### 交叉熵等价于负对数似然

固定位置 $t$，把真实下一个 token 写成 one-hot 目标 $y_{t,v}=\mathbf{1}[v=x_t]$，模型分布 $q_{t,v}=p_\theta(v\mid x_{<t})$。多分类交叉熵为

$$
\ell_t=-\sum_{v\in V}y_{t,v}\log q_{t,v}=-\log p_\theta(x_t\mid x_{<t}),
$$

求和只在真实 token 处非零。对所有位置取平均即得 $\mathcal{L}$。因此“最小化交叉熵”“最小化负对数似然”“最大化似然”在给定数据与参数化下是同一优化问题的不同写法。

从分布视角看，真实分布 $P$、模型 $Q$ 的交叉熵满足

$$
H(P,Q)=\mathbb{E}_{X\sim P}\!\left[-\log Q(X)\right]=H(P)+D_{\mathrm{KL}}(P\parallel Q).
$$

$H(P)$ 与 $\theta$ 无关，所以最小化 $H(P,Q)$ 等价于最小化 KL 散度，也等价于最小化总体 NLL。成立条件是 $P$ 固定、$Q$ 对 $P$ 的支撑给出正概率；若模型把真实 token 概率压到 0，对数损失发散。经验平均 NLL 只是总体交叉熵的样本估计，语料重复与分布偏移会影响代表性。softmax 加交叉熵的梯度还很简洁：

$$
\frac{\partial \ell_t}{\partial z_{t,v}}=p_\theta(v\mid x_{<t})-\mathbf{1}[v=x_t],
$$

它只依赖“预测概率减真实标签”，便于与 Transformer 反向传播对接。

### 困惑度

困惑度（perplexity，PPL）是平均 NLL 的指数：

$$
\mathrm{PPL}=\exp(\mathcal{L})=\exp\!\left(\frac{1}{N}\sum_{t=1}^{N}-\ln p_\theta(x_t\mid x_{<t})\right)=\left(\prod_{t=1}^{N}p_\theta(x_t\mid x_{<t})\right)^{-1/N}.
$$

因此 PPL 是各步正确 token 条件概率的几何平均的倒数：概率越集中到正确 token，PPL 越低。若模型在词表上均匀猜测，$p=1/\mathrm{card}(V)$，PPL 等于 $\mathrm{card}(V)$；若每步以概率 1 命中，PPL 为 1。以 2 为底可写成

$$
\mathrm{PPL}=2^{\mathcal{L}_{\text{bits}}},\qquad \mathcal{L}_{\text{bits}}=\frac{1}{N}\sum_{t=1}^{N}-\log_2 p_\theta(x_t\mid x_{<t}),
$$

其中 $\mathcal{L}_{\text{bits}}$ 是平均每 token 比特数。PPL 是平均 NLL 的单调变换，在同一分词器、同一评测文本与同一上下文长度下排序一致。

### 跨分词器比较与 bits-per-byte

PPL 以 token 为单位，而不同分词器切出的 token 粒度不同：词表越大，通常每个 token 覆盖字符越多，每 token 预测难度越高，PPL 数值可被“抬高”；词表越小则相反。因此跨词表、跨分词器、跨语言的 PPL 不能直接比较。公平的压缩指标是 bits-per-byte（BPB），用同一段原始文本的字节数 $B$ 归一化总对数损失：

$$
\mathrm{BPB}=\frac{\sum_{t=1}^{N}-\log_2 p_\theta(x_t\mid x_{<t})}{B}=\frac{N\log_2\mathrm{PPL}}{B}.
$$

推导：总比特数 $=N\cdot\frac1N\sum_t-\log_2 p_t=N\log_2\mathrm{PPL}$，再除以同一段文本的字节数。比较不同分词器时，必须在同一批原始文本上计算各自 BPB。

数值反例：同一段 100 字节文本，分词器 A 切成 25 个 token，模型 PPL 为 16（每 token 4 比特），则 $\mathrm{BPB}=25\times4/100=1.0$；分词器 B 切成 50 个 token，PPL 为 4（每 token 2 比特），$\mathrm{BPB}=50\times2/100=1.0$。两者压缩能力相同，PPL 却相差 4 倍。均匀模型在 3 万词表上的 PPL 下界为 30000，在 10 万词表上为 100000，直接比较数字没有意义。

## 算法、伪代码与复杂度

### 因果掩码与一次前向

Transformer 解码器把每个位置表示为 $h_i$，自注意力为

$$
\mathrm{Attn}(X)=\mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}+M\right)V,\qquad Q=XW_Q,\ K=XW_K,\ V=XW_V,
$$

其中因果掩码

$$
M_{ij}=\begin{cases}0,&j\le i,\\-\infty,&j>i.\end{cases}
$$

$-\infty$ 经 softmax 后权重为 0，位置 $i$ 只能聚合 $j\le i$ 的信息。因此第 $t$ 个位置的 logits 只依赖 $x_{\le t}$，用它预测 $x_{t+1}$ 不泄漏答案。把输入右移一位（输入 $x_{1:T-1}$、标签 $x_{2:T}$），一次前向即可同时得到所有位置的条件分布。实现中还须屏蔽 padding，否则 padding 会参与注意力与损失平均。

### 教师强制与并行图

训练时的条件输入是数据中的真实前缀，称为教师强制。每个位置的标签由数据预先给定，位置之间不存在“先算第 $t$ 步才能算第 $t+1$ 步”的串行依赖：

$$
\ell_1(x_1)\ \parallel\ \ell_2(x_{1:2})\ \parallel\ \cdots\ \parallel\ \ell_T(x_{1:T}),
$$

所有位置在同一层中并行计算；因果掩码只限制可见范围，不把时间维串行化。训练可在 batch 维与序列长度维同时展开，代价是注意力在序列长度上的二次计算量。若不使用真实前缀而把模型自己采样的 token 作为下一步输入，时间维依赖恢复为串行，且梯度不能直接穿过采样；这正是训练与推理的结构差异。推理只能从提示出发逐个采样：

$$
\hat x_t\sim p_\theta(\cdot\mid \hat x_{<t}),\qquad t=P+1,\dots,P+T_{\text{out}},
$$

生成链 $\hat x_1\to\hat x_2\to\cdots$ 严格串行，这是延迟的根源。

### KV 缓存

朴素实现每生成一个 token 都把整个前缀重跑一遍 Transformer，重复计算大量已算过的键和值。KV 缓存保存每层每头的历史键值：

$$
K_{1:t}^{(\ell)}=\big[K_{1:t-1}^{(\ell)};\,x_tW_K^{(\ell)}\big],\qquad V_{1:t}^{(\ell)}=\big[V_{1:t-1}^{(\ell)};\,x_tW_V^{(\ell)}\big].
$$

第 $t$ 步只为最新 token 计算 $q_t,k_t,v_t$，让 $q_t$ 与缓存中的 $K_{1:t}$ 做注意力，再把 $k_t,v_t$ 追加进缓存。缓存不改变模型分布，只消除重复计算。对多头注意力（MHA），每层约存 $2\times T\times d_{\mathrm{model}}$ 个数，$L$ 层合计 $O(LTd_{\mathrm{model}})$，乘以批大小与数值字节数；分组查询注意力（GQA）等结构可减小 KV 宽度，但线性增长趋势不变。

### 伪代码

```text
算法 1: 因果语言模型的训练前向与带 KV 缓存的逐 token 解码
输入: token 序列 x[1..T], 词表 Vocab, 参数 θ, 提示长度 P, 最大生成长度 T_out
# ---- 训练: 一次前向计算所有位置 ----
x_in = x[1..T-1]           # 右移输入
y    = x[2..T]             # 标签
H = Embedding(x_in)
for layer l = 1..L:
    Q, K, V = H W_Q[l], H W_K[l], H W_V[l]
    S = Q K^T / sqrt(d_k) + Mask    # Mask[i,j]=0 if j<=i else -inf
    H = LayerNorm(H + softmax(S) V)
    H = LayerNorm(H + FFN[l](H))
logits = H W_vocab                  # 形状 (T-1) x |Vocab|
loss = mean_{t=1..T-1} CrossEntropy(logits[t], y[t])
loss.backward(); update(θ)

# ---- 推理: 预填充提示, 然后逐 token 生成 ----
用提示 x[1..P] 前向一次, 得到每层 K_cache[l], V_cache[l] 与当前隐状态
x_prev = x[P]
for t = P+1 .. P+T_out:
    h = Embedding(x_prev)
    for layer l = 1..L:
        q, k, v = h W_Q[l], h W_K[l], h W_V[l]
        append k, v to K_cache[l], V_cache[l]
        a = softmax(q K_cache[l]^T / sqrt(d_k))
        h = LayerNorm(h + a V_cache[l])
        h = LayerNorm(h + FFN[l](h))
    p = softmax(h W_vocab)
    x_t ~ Categorical(p)       # 或 argmax / 温度采样 / top-p
    x_prev = x_t
```

### 复杂度

设隐藏维为 $d$、层数为 $L$、提示长度 $P$、生成 $T_{\text{out}}$ 个新 token。单层训练或预填充的注意力计算为 $O(T^2d)$，投影与前馈网络为 $O(Td^2)$，一次前向为 $O(L(T^2d+Td^2))$。训练沿时间维并行，串行深度由层数决定而与 $T$ 无关，但总计算量随 $T^2$ 增长。

推理若不用缓存，第 $t$ 步重算长度 $t$ 的前缀，总时间为 $O(L(T^3d+T^2d^2))$。使用 KV 缓存后，预填充仍为 $O(L(P^2d+Pd^2))$；之后每步只算一个新 token：查询与缓存做注意力 $O(td)$，投影与 FFN 为 $O(d^2)$，$T_{\text{out}}$ 步合计 $O(L(T_{\text{out}}(P+T_{\text{out}})d+T_{\text{out}}d^2))$。每生成一个 token 还要从内存读取权重与整个 KV 缓存，长上下文下访存常比算术更关键；缓存空间为 $O(LTd_{\text{KV}})$。这也是 GQA、分页注意力与上下文压缩直接影响服务成本的原因。

## 手算示例

设词表 $V=\{\text{我},\text{爱},\text{学}\}$，共 3 个 token。考虑序列 $x_{1:3}=(\text{我},\text{爱},\text{学})$，起始符为 $\langle\mathrm{bos}\rangle$。模型在三个位置给出合法条件分布：位置 1 的 $p(\text{我}\mid\langle\mathrm{bos}\rangle)=0.50$，其余 $p(\text{爱})=0.30$、$p(\text{学})=0.20$；位置 2 的 $p(\text{爱}\mid\text{我})=0.25$，其余 $p(\text{我})=0.45$、$p(\text{学})=0.30$；位置 3 的 $p(\text{学}\mid\text{我},\text{爱})=0.80$，其余 $p(\text{我})=0.10$、$p(\text{爱})=0.10$。每行概率之和均为 1。三个真实路径概率正是题目给定的三个位置概率，序列概率为

$$
p_\theta(x_{1:3})=0.50\times0.25\times0.80=0.10.
$$

| 位置 $t$ | 真实 token | 条件概率 $p_t$ | $-\ln p_t$（nats） | $-\log_2 p_t$（bits） |
| --- | --- | --- | --- | --- |
| 1 | 我 | 0.50 | 0.6931 | 1.0000 |
| 2 | 爱 | 0.25 | 1.3863 | 2.0000 |
| 3 | 学 | 0.80 | 0.2231 | 0.3219 |
| 合计 | — | 0.10（乘积） | 2.3026 | 3.3219 |
| 平均 | — | — | 0.7675 | 1.1073 |

于是平均 NLL 为 0.7675 nats/token，困惑度为

$$
\mathrm{PPL}=\exp(0.7675)=2.1544=\left(\frac{1}{0.10}\right)^{1/3}.
$$

用比特表示：平均每 token $1.1073$ 比特，$\mathrm{PPL}=2^{1.1073}\approx2.1544$，总比特数为 $3.3219$。若每个汉字按 UTF-8 占 3 字节，该序列共 $B=9$ 字节，则

$$
\mathrm{BPB}=\frac{3.3219}{9}=0.3691\ \text{bits/byte}.
$$

对照：若模型对 3 个 token 均匀猜测，则每步 $p=1/3$，PPL 为 3，平均 NLL 为 $\ln3\approx1.0986$ nats/token；上述模型 PPL 2.1544 低于均匀模型 3。注意位置 2 的 0.25 低于均匀的 1/3，只被位置 1 与位置 3 弥补；这说明平均 PPL 尚可时仍可能存在明显差的局部位置。

## 变体、比较与权衡

自回归目标不是唯一选择。把它与掩码语言模型（MLM）、编码器-解码器的 span corruption、填充中间（FIM）并置，可看清损失位置、可见方向与推理接口的差异。

| 目标 | 预测位置与可见上下文 | 损失比例 | 是否直接自回归生成 | 代表与边界 |
| --- | --- | --- | --- | --- |
| 因果自回归 LM | 所有位置，只看左侧前缀 | 全部 token | 是，天然逐 token 续写 | GPT 系、LLaMA、Qwen；双向理解需额外机制 |
| 掩码语言模型 MLM | 被掩盖位置，左右双向 | 约 15% 的 token | 否，训练与生成接口不一致 | [BERT](source:bert-2018)；详见 [掩码与去噪目标](unit:core.pretrain.objective.masked) |
| span corruption | 被替换的连续片段，编码器双向、解码器条件生成 | 仅被遮盖片段 | 条件生成，依赖编码器-解码器 | [T5](source:t5-2019)；适合固定输入输出任务 |
| FIM | 中间片段，前缀与后缀作为上下文并加哨兵 | 中间区域 | 是，通过重排数据改造自回归目标 | 代码补全；详见 [FIM 与多 token 预测](unit:core.pretrain.objective.fim) |

**为什么许多通用基座选因果自回归。** 一个目标同时提供表示学习与生成接口，提示和上下文学习无需改动架构；每个 token 都贡献损失，监督密度高；教师强制允许沿时间维并行。代价是每个位置看不到未来，某些理解任务需要双向信息，模型靠多层注意力与大规模语料近似弥补；推理严格串行且长上下文成本高。MLM 的双向上下文与较低损失比例有吸引力，但 mask 符号只在预训练出现、下游推理不出现，且不能直接开放续写 [BERT](source:bert-2018)。encoder-decoder 加 span corruption 把输入输出分离，适合翻译、摘要等条件生成 [T5](source:t5-2019)。大规模比较显示 decoder-only 因果目标在零样本/少样本与通用生成上扩展性更好，但这依赖架构、数据和评测口径，不能简单说某目标普遍优越，详见 [目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison) 与 [缩放律](topic:core.pretrain.scaling)。

**规模与零样本能力。** GPT-3（175B 参数，2020，NeurIPS）展示：不更新参数，仅凭提示中的任务描述与少量示例，模型就能完成零样本与少样本任务；在论文报告的许多任务上，规模越大，零样本与少样本指标总体越好，小模型则接近随机或需要微调 [GPT-3](source:gpt3-2020)。但这不是“规模一到就自动获得一切”：论文自身也显示任务间差异很大，部分任务随规模提升不明显甚至不单调，结果受提示格式、示例选择、解码参数与评测指标影响。上下文学习发生在推理时的上下文窗口内，不改变权重，不等于有监督微调。更稳妥的理解是：自回归预训练提供了“条件续写”这一通用接口，规模、数据多样性与训练充分程度共同决定它在具体任务上好不好用；把零样本能力神秘化为“涌现的魔法”会掩盖数据与评测依赖。

**现代 decoder-only 家族。** LLaMA 3 与 Qwen3 的技术报告都把因果语言建模作为预训练核心，并在分词、数据配比、注意力与上下文长度上持续演进 [LLaMA 3](source:llama3-2024) [Qwen3](source:qwen3-2025)。配方细节超出本单元范围，这里只把它们作为“因果目标可扩展到现代基座”的证据。

## 误区、反例与失效条件

1. **误区：链式分解等价于 token 独立。** 若独立，则 $p(\text{学}\mid\text{我},\text{爱})$ 必须等于 $p(\text{学})$；手算例中前者 0.80、位置 1 时后者 0.20，明显不同。链式法则只是把联合分布按条件概率精确拆开；真正做独立性假设的是 $p(x_{1:T})=\prod_t p(x_t)$ 的朴素模型。条件是每个条件分布归一化且只依赖前缀。

2. **误区：PPL 可在任意模型、分词器和语言之间直接比较。** 反例：PPL 16 与 PPL 4 的两个模型可以有相同 BPB 1.0；均匀模型在 3 万与 10 万词表上的 PPL 分别是 30000 与 100000，但这不是前者更好。正确比较需同一分词器、同一评测文本、同一上下文窗口、同一预处理与损失掩码，或改用 BPB；即使 BPB 相同，也只说明压缩/似然相同，不代表下游能力、事实性或安全性相同。

3. **误区：有因果掩码就只能在训练时逐 token 串行。** 反例：训练输入是移位后的完整真实序列，标签已知，掩码只阻止位置 $t$ 看见 $t$ 之后的信息，不阻止不同位置同时计算，因此一次前向得到全部损失；真正串行的是推理采样。分配错误有两种常见后果：掩码方向写反会泄漏未来标签，训练损失异常低但生成很差；忘记屏蔽 padding 会让 padding 参与注意力与损失平均，PPL 失真。检查方法是验证位置 $t$ 的 logits 对输入 $x_{t+1:T}$ 不敏感。

4. **误区：教师强制训练得好，推理就一定不累积误差。** 暴露偏差指训练时条件输入来自数据分布 $P(x_{<t})$，推理时条件输入来自模型分布或采样分布 $p_\theta(\hat x_{<t})$，二者不一致。若模型只在真实前缀上学习过，一个 token 偏离训练流形，后续条件就是分布外的，错误可能被放大。打个比方：若每一步“保持在正确前缀上”的概率为 0.95，连续 20 步都不偏离的概率约为 $0.95^{20}\approx0.358$；这不是严格的误差公式（错误可被后续修正，且步间相关），但说明单步不差与整段稳定可以差很远。也要注意：并非所有生成错误都由暴露偏差造成，容量不足、数据缺失、采样温度过高、上下文截断都可能单独导致跑偏；把一切归因于 exposure bias 会误判修复方向。

5. **误区：PPL 更低就代表更会遵循指令或更安全。** PPL 只在评测文本分布上衡量似然。模型可能因记忆训练文本、输出高频套话或过度保守而获得低 PPL，却在推理、事实核验、指令遵循上更差。失效条件包括：评测集与训练集重叠（数据污染）、评测领域与部署领域不同、只测短文本不测长上下文。应结合下游任务、自动与人工评测及污染检查，见 [预训练评测](topic:core.pretrain.eval)。

6. **失效条件：上下文截断与分词器不匹配。** 真实模型只条件于长度 $L_{\max}$ 的窗口，$p_\theta(x_t\mid x_{<t})$ 被实现为 $p_\theta(x_t\mid x_{t-L_{\max}:t-1})$。关键信息在窗口外时，完整历史假设被破坏，长文一致性下降；若微调或推理使用与预训练不同的分词器或特殊 token，条件分布落在训练未见输入上，PPL 会异常升高甚至输出不可用。此外，序列概率连乘在浮点下容易下溢，工程上必须在对数域求和或按 token 平均，不能先算概率乘积再取对数。

## 前沿与开放问题

- [LLaMA 3 技术报告](source:llama3-2024)（Meta，2024，技术报告/预印本，未经同行评议）：采用 decoder-only 因果语言建模并在大规模 token 语料上训练，说明纯自回归目标仍能支撑现代通用基座；但训练数据、算力与评测细节难以完全独立复现，结论应视为特定配方下的经验。
- [Qwen3 技术报告](source:qwen3-2025)（2025，技术报告/预印本，未经同行评议）：延续 decoder-only 因果预训练，并结合混合推理模式与 MoE 等设计，显示自回归目标与更大规模数据、后训练结合仍是工业主线；模型规模、数据配比与蒸馏流程对结论影响大，不能把单一榜单结果当成目标函数优越性的证明。

开放问题包括：（1）目标与能力的映射：NLL 只约束条件分布，缺少从预训练损失到推理、长上下文、工具使用与指令遵循的定量理论；关于“涌现”是否部分源于评测指标选择与阈值设定，学界仍有争论 [缩放律](topic:core.pretrain.scaling)。（2）超越单步 next-token：多 token 预测、潜变量或层级目标、FIM 与检索增强目标，如何在不显著增加推理成本的前提下提供更丰富监督仍开放，详见 [FIM 与多 token 预测](unit:core.pretrain.objective.fim)。（3）暴露偏差与推理稳定性：scheduled sampling、序列级强化学习、拒绝采样与验证器引导解码各有代价，缺少统一判据。（4）长上下文与缓存：KV 缓存线性增长与注意力二次成本使长上下文推理昂贵；GQA、稀疏/线性注意力与状态空间模型以改变架构为代价，其与因果目标的兼容性和训练稳定性仍在比较中。（5）评测口径：PPL/BPB 与下游任务脱节、数据污染、提示敏感等问题要求报告同一文本、分词器、上下文长度与损失掩码，社区标准仍不统一。

## 自测与面试追问

以下为自测与面试追问（非企业真题）。建议先口述，再对照要点；数值题写出中间步骤。

1. **概念：** 为什么 $p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$ 不是独立性假设？成立需要什么条件？
   要点：概率链式法则，对任何联合分布成立；参数化只要求条件分布归一化并只依赖前缀；独立模型是 $p(x_t\mid x_{<t})=p(x_t)$ 的特例；若条件包含未来 token，乘积不等于原联合分布且会泄漏答案。

2. **计算：** 三个位置真实 token 的条件概率依次为 0.5、0.25、0.8，求平均 NLL、PPL、平均每 token 比特数；若三个 token 各占 3 个 UTF-8 字节，求 BPB。词表大小为 3 的均匀模型 PPL 是多少？
   要点：乘积 0.1，总 NLL 2.3026 nats，平均 0.7675 nats/token；PPL $=10^{1/3}\approx2.154$；总比特 3.3219，平均 1.1073 bits/token；BPB $=3.3219/9\approx0.3691$；均匀模型 PPL 为 3（平均 NLL $\ln3\approx1.0986$）。位置 2 的 0.25 低于均匀的 1/3，但平均仍优于均匀。

3. **机制与复杂度：** 教师强制为何能让训练沿时间维并行？因果掩码起什么作用？带 KV 缓存的解码复杂度是多少？
   要点：训练用右移真实序列作输入，标签已知；掩码保证位置 $i$ 只看到 $\le i$，既不泄漏未来，也允许不同位置同时计算；训练一次前向 $O(L(T^2d+Td^2))$；推理预填充 $O(L(P^2d+Pd^2))$，之后每步 $O(td+d^2)$，合计 $O(L(T_{\text{out}}(P+T_{\text{out}})d+T_{\text{out}}d^2))$，无缓存则为 $O(L(T^3d+T^2d^2))$；KV 缓存空间 $O(LTd_{\text{KV}})$。

4. **评测：** 两个模型报告的 PPL 分别为 16 和 4，能说后者更好吗？如何公平比较？
   要点：不能直接比较；需确认分词器、评测文本、上下文长度与损失掩码一致；跨分词器转 BPB（同一原始字节数对比）；反例中 $25\times4=50\times2=100$ 比特/100 字节 $=1.0$ BPB，压缩相同；PPL/BPB 也不代表下游能力。

5. **设计与诊断：** 模型训练 NLL 很低，但生成长文时逐渐偏离主题并重复。列出至少三个可能原因与对应检查或改进。
   要点：暴露偏差/分布外前缀（检查是否只在教师强制前缀上表现好；可用 scheduled sampling、数据增强、序列级微调或强化学习，各有代价）；上下文窗口截断（检查关键信息是否落入窗口，需长上下文训练或检索）；解码参数（温度、top-p/top-k、重复惩罚）；数据重复与记忆（检查训练/评测重叠与重复率）；容量或目标不匹配（困惑度低但任务需要规划）。要区分误差累积与模型根本没学会。

## 参考资料与覆盖检查

- [Language Models are Few-Shot Learners](source:gpt3-2020)：Brown 等，2020，NeurIPS 同行评议；175B 自回归预训练与零样本/少样本上下文学习。
- [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](source:bert-2018)：Devlin 等，2018 预印本，NAACL 2019 同行评议；掩码语言模型与双向编码器。
- [Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](source:t5-2019)：Raffel 等，2019 预印本，JMLR 2020 同行评议；encoder-decoder 与 span corruption。
- [The Llama 3 Herd of Models](source:llama3-2024)：Meta，2024，技术报告/预印本，未经同行评议；现代 decoder-only 因果预训练。
- [Qwen3 Technical Report](source:qwen3-2025)：Qwen 团队，2025，技术报告/预印本，未经同行评议；现代 decoder-only 基座。
- [CS336: Language Modeling from Scratch](source:cs336)：Stanford 课程材料，2024；自回归建模、训练与推理优化的教学视角。

**覆盖检查。** 本单元覆盖：链式分解与因果条件；交叉熵、NLL 与最大似然的等价及 softmax 梯度；困惑度定义、按 token 归一化、均匀模型下界与 BPB 换算；因果掩码、教师强制并行图、训练/推理复杂度与 KV 缓存；训练/推理输入分布不一致、暴露偏差与误差累积；三位置概率手算 NLL/PPL/BPB；GPT-3 零样本能力与规模的经验关联及非神秘化说明；现代 decoder-only 家族链接。

**边界划分。** 掩码语言模型、span corruption 与 ELECTRA 等去噪目标由 [掩码语言模型与去噪目标](unit:core.pretrain.objective.masked) 展开；架构与目标的大规模比较、encoder-decoder 与 decoder-only 收敛及 UL2 由 [目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison) 讨论；FIM 与多 token 预测的细节由 [填充中间与多 token 预测](unit:core.pretrain.objective.fim) 承担；分词粒度与词表选择见 [分词算法](topic:core.token.algorithms)；预训练阶段路线见 [预训练路径](path:pretraining)。
