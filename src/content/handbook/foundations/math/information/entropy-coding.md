---
uid: fnd.math.information.entropy-coding
kind: unit
title: 熵、联合熵与编码长度
description: 从前缀码与平均码长出发定义离散熵，推导联合熵、条件熵与链式法则，区分微分熵的可负性，并把交叉熵、NLL 与困惑度统一到编码视角。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要熵：从编码长度到交叉熵损失

假设要传输一个由 500 个汉字组成的消息：高频字占大半篇幅，低频字偶发。若每字用固定 9 比特编码，平均长度是 9 比特；若给高频字短码、低频字长码，平均长度可能降到 6 比特以下。**已知分布下平均每个符号最少需要多少比特？** 答案就是熵。

语言模型也如此：模型对下一个 token 输出 $q_\theta(y\mid x)$，训练最小化负对数似然

$$
\mathcal{L}(\theta)=-\frac1N\sum_{t=1}^N\log q_\theta(x_t\mid x_{<t}),
$$

这正是用 $q_\theta$ 编码真实文本的平均码长；模型完美时等于数据分布的熵。困惑度则把平均长度换回“等价的均匀猜测数目”。本单元结束时，你应能：

- 写出离散熵、联合熵、条件熵与微分熵定义，说明比特/奈特换算及微分熵为何可以为负；
- 推导 $H(X,Y)=H(X)+H(Y\mid X)$，并对应自回归语言模型的分解；
- 证明二元/$D$ 元前缀码的 Kraft 不等式与 Shannon 编码下界 $H_b(X)\le L<H_b(X)+1$；
- 区分交叉熵、熵与 KL，正确换算 $2^{H_{\mathrm{bits}}}$ 与 $\exp(H_{\mathrm{nat}})$。

先修：会计算离散期望与条件概率即可，可回查 [常见概率分布](unit:fnd.math.probability.distributions) 与 [条件概率与贝叶斯推断](unit:fnd.math.probability.bayes-conditioning)。

## 定义、符号与假设

设 $X$ 取值于有限字母表 $\mathcal X$，概率 $p(x)>0$。对数底数 $b$ 决定单位：$b=2$ 为**比特**，$b=e$ 为**奈特**。

**定义（离散熵）。**

$$
H_b(X)=-\sum_{x}p(x)\log_b p(x)=\mathbb E_p[-\log_b p(X)],
$$

约定 $0\log_b0=0$。$-\log_b p(x)$ 是符号 $x$ 的理想码长，熵是按真实分布加权的平均码长。

**定义（联合熵与条件熵）。**

$$
H_b(X,Y)=-\sum_{x,y}p(x,y)\log_b p(x,y),\qquad
H_b(Y\mid X)=-\sum_{x,y}p(x,y)\log_b p(y\mid x)=\sum_x p(x)H_b(Y\mid X=x).
$$

条件熵是知道 $X$ 后对 $Y$ 仍剩下的平均不确定性；离散情形下它非负且 $H_b(Y\mid X)\le H_b(Y)$。它不是“$H(X,Y)-H(X)$ 再取绝对值”，而是按联合分布加权求和。

**定义（微分熵）。** 对连续密度 $f(x)$，

$$
h_b(X)=-\int f(x)\log_b f(x)\,dx.
$$

它来自连续极限中离散熵减去网格精度项，因此：(1) **可以为负**，例如 $X\sim\mathrm{Uniform}[0,a]$ 时 $h_b(X)=\log_b a$，$a=1/2,b=2$ 时 $h_2=-1$ 比特；(2) **依赖尺度**，$h_b(aX)=h_b(X)+\log_b|a|$；(3) **平移不变**。所以微分熵不是“平均比特数”，而是相对参考尺度的熵；连续情形保持参数化不变的是 KL 或微分熵之差。

**定义（交叉熵）。**

$$
H_b(p,q)=-\sum_x p(x)\log_b q(x)=\mathbb E_p[-\log_b q(X)]
=H_b(p)+D_{\mathrm{KL},b}(p\|q).
$$

由于 KL 非负，交叉熵以熵为下界，当且仅当 $q=p$ 取等。它表示“真实来源是 $p$，却用 $q$ 设计的编码方案”的平均码长。

**定义（困惑度）。** 若平均负对数似然以自然对数计为 $\hat H_{\mathrm{nat}}=-\frac1N\sum_t\ln q(x_t\mid x_{<t})$，则

$$
\mathrm{PP}=\exp(\hat H_{\mathrm{nat}})=2^{\hat H_{\mathrm{bits}}},
\qquad \hat H_{\mathrm{bits}}=\frac{\hat H_{\mathrm{nat}}}{\ln2}.
$$

一般用底数 $b$ 计算平均交叉熵 $\hat H_b$ 时，$\mathrm{PP}=b^{\hat H_b}$。**只有 $\hat H$ 以比特计时写 $\mathrm{PP}=2^{\hat H}$ 才正确；以奈特计时必须写 $\exp(\hat H_{\mathrm{nat}})$。**

| 对象 | 定义 | 单位/范围 | 关键条件 |
| --- | --- | --- | --- |
| 离散熵 | $-\sum_x p(x)\log_b p(x)$ | 比特/奈特，$0\le H_b\le\log_b\vert \mathcal X\vert $ | 有限字母表，$\sum p=1$ |
| 联合熵 | $-\sum_{x,y}p(x,y)\log_b p(x,y)$ | 非负 | 联合分布 |
| 条件熵 | $-\sum_{x,y}p(x,y)\log_b p(y\mid x)$ | 非负，$\le H(Y)$ | 离散情形 |
| 微分熵 | $-\int f\log_b f$ | 可正可负，依赖单位 | 密度存在、积分收敛 |
| 交叉熵 | $-\sum_x p(x)\log_b q(x)$ | $\ge H_b(p)$，可无限 | $p\ll q$ 时有限 |
| 困惑度 | $\exp(\hat H_{\mathrm{nat}})=2^{\hat H_{\mathrm{bits}}}$ | $\ge1$ | 依赖对数底数与 token 化 |

## 推导：链式法则、Kraft 不等式与编码下界

### 1. 熵的链式法则

由 $p(x,y)=p(x)p(y\mid x)$，取负对数并取期望：

$$
\begin{aligned}
H_b(X,Y)
&=-\sum_{x,y}p(x,y)\log_b p(x)-\sum_{x,y}p(x,y)\log_b p(y\mid x)\\
&=H_b(X)+\sum_x p(x)\Big[-\sum_y p(y\mid x)\log_b p(y\mid x)\Big]\\
&=H_b(X)+H_b(Y\mid X).
\end{aligned}
$$

交换 $X,Y$ 得 $H_b(X)+H_b(Y\mid X)=H_b(Y)+H_b(X\mid Y)$。反复用于序列：

$$
H_b(X_1,\dots,X_T)=\sum_{t=1}^T H_b(X_t\mid X_{<t}),
$$

这正是自回归分解 $p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$ 的信息论对应：序列总熵等于逐 token 条件熵之和，平均 NLL 就是逐 token 交叉熵平均。i.i.d. 时每项等于 $H_b(X_1)$；有强依赖时后项条件熵显著小于边际熵。

### 2. 前缀码与 Kraft 不等式

前缀码没有任何码字是另一码字的前缀，因此解码时读到完整码字即可判定符号结束。前缀码对应 $D$ 叉树的叶子，码字 $i$ 长度为 $l_i$。

**Kraft 不等式。** 任何二元前缀码满足 $\sum_i 2^{-l_i}\le1$；$D$ 元时为 $\sum_i D^{-l_i}\le1$。

*证明思路。* 把码字 $i$ 对应到 $[0,1)$ 中长度 $2^{-l_i}$ 的子区间：每走一位按分支缩放区间。前缀关系保证这些区间两两不交，否则一个码字会成为另一个的前缀；所有区间都在 $[0,1)$ 内，长度之和不超过 1。反过来，满足 Kraft 不等式的整数长度可在 $D$ 叉树上分配码字，构造出前缀码（Kraft–McMillan）。

### 3. Shannon 编码下界

设 $p_i$ 为符号概率，码长 $l_i$ 为整数。任取 $D$ 元前缀码，令

$$
q_i=\frac{D^{-l_i}}{K},\qquad K=\sum_j D^{-l_j}\le1.
$$

则 $q$ 为概率分布，且

$$
\begin{aligned}
D_{\mathrm{KL}}(p\|q)
&=\sum_i p_i\log_D\frac{p_i}{q_i}
=\sum_i p_i\log_D p_i+\sum_i p_i l_i+\log_D K\\
&=-H_D(p)+L+\log_D K\ge0,
\end{aligned}
$$

其中 $L=\sum_i p_i l_i$，故

$$
L\ge H_D(p)-\log_D K\ge H_D(p).
$$

这是**信源编码下界**：任何前缀码平均码长不小于熵。分布越集中熵越小，可压缩空间越大；均匀分布 $H_D=\log_D m$，平均码长不可能低于 $\log_D m$。

**Shannon 编码达到 $H_D+1$ 以内。** 取 $l_i=\lceil\log_D(1/p_i)\rceil$。则 $D^{-l_i}\le p_i$，故 $\sum_i D^{-l_i}\le1$，满足 Kraft 不等式；又 $l_i<\log_D(1/p_i)+1$，加权求和得

$$
H_D(p)\le L<H_D(p)+1.
$$

Huffman 码直接构造最优前缀码，平均长度也在 $[H_D,H_D+1)$ 内，但码长必须为整数，因此无法突破这个 1 比特内的间隙。

### 4. 交叉熵作为 NLL 损失

对真实分布 $p$ 与模型 $q_\theta$，

$$
H_b(p,q_\theta)=H_b(p)+D_{\mathrm{KL},b}(p\|q_\theta)\ge H_b(p).
$$

$H_b(p)$ 与 $\theta$ 无关，所以最小化交叉熵等价于最小化 KL，也等价于最大化似然。对经验分布 $\hat p(x)=\frac1N\sum_t\mathbf 1[x_t=x]$，

$$
H_b(\hat p,q_\theta)=-\frac1N\sum_{t=1}^N\log_b q_\theta(x_t),
$$

即负对数似然（NLL）。于是“交叉熵损失”“负对数似然”“最小描述长度（MDL）”在离散情形是同一个量的不同说法：下界是数据经验熵，剩余部分就是模型与数据的 KL。

## 算法流程：Huffman 编码与算术编码

Huffman 编码根据已知分布构造最优前缀码：每次合并概率最小的两个节点。

```text
输入: 符号概率 p_1,...,p_m > 0
输出: 前缀码码长 l_i 与码字 c_i
1. 为每个符号建立叶子节点，权重 p_i，放入最小堆
2. while 堆中节点数 > 1:
3.     取出权重最小的两个节点 u, v
4.     创建父节点 w，权重 w(u)+w(v)，左右孩子 u, v
5.     将 w 放回堆
6. 从根到叶子回溯，左分支记 0、右分支记 1，得到 c_i 与 l_i
7. 返回 {c_i, l_i}
```

用二叉堆的时间复杂度为 $O(m\log m)$，空间 $O(m)$；符号已排序时用两个队列可做到 $O(m)$。Huffman 在所有前缀码中平均码长最小，但码长为整数，当某符号概率接近 1 时熵接近 0，Huffman 仍需至少 1 比特，相对开销大。

实际压缩常用**算术编码**：把整个消息映射到 $[0,1)$ 的区间，长度约为 $-\sum_t\log_b p(x_t)$，无需逐符号取整，大块数据上能逼近熵；代价是实现更复杂、须处理有限精度与进位。大模型评估通常不解码，只需交叉熵估计平均码长。

| 编码/算法 | 输入 | 平均码长 | 时间复杂度 | 适用与限制 |
| --- | --- | --- | --- | --- |
| 定长编码 | 字母表大小 $m$ | $\lceil\log_2 m\rceil$ | $O(N)$ | 不知道分布；低效 |
| Huffman | 已知离散分布 $p$ | $[H_2,H_2+1)$ | $O(m\log m)$ | 符号独立；整数码长 |
| Shannon 编码 | 已知离散分布 $p$ | $[H_2,H_2+1)$ | $O(m)$ | 构造简单；接近最优 |
| 算术/区间编码 | 已知模型 $q$ | 约 $H_2(\hat p,q)$ | 线性于序列长度 | 近熵；实现较复杂 |
| 块 Huffman | 块分布 | $L_n/n\to H_2$ | 随块长指数增长 | 渐近最优；延迟/码表大 |

## 手算示例：二元信源、联合分布与困惑度

**例 1：四符号分布与 Huffman。** 设 $p=(0.5,0.25,0.125,0.125)$。则

$$
H_2(p)=0.5\cdot1+0.25\cdot2+2\times0.125\cdot3=1.75\ \text{比特}.
$$

Huffman 依次合并两个 $0.125$ 得 $0.25$，与原有 $0.25$ 合并得 $0.5$，再与 $0.5$ 合并；码长可取 $(1,2,3,3)$，平均码长 $L=0.5\cdot1+0.25\cdot2+0.125\cdot3+0.125\cdot3=1.75$ 比特，恰等于熵（概率都是 $2$ 的负整数次幂，Kraft 取等）。

**例 2：二元信源与交叉熵。** 设 $p=(0.9,0.1)$，则

$$
H_2(p)=-0.9\log_2 0.9-0.1\log_2 0.1\approx0.1368+0.3322=0.4690\ \text{比特}.
$$

两符号前缀码只能长度 $(1,1)$，$L=1$ 比特，与熵差约 $0.531$ 比特，验证 $L-H_2<1$。若用均匀 $q=(0.5,0.5)$ 编码，则 $H_2(p,q)=1$ 比特，差值 $1-0.4690=0.5310$ 比特正是 $\mathrm{KL}_2(p\|q)$。

**例 3：联合熵、条件熵与互信息。** 设 $(X,Y)$ 取 $(0,0),(0,1),(1,0),(1,1)$ 的概率为 $(0.4,0.1,0.2,0.3)$。边缘 $p_X=(0.5,0.5)$、$p_Y=(0.6,0.4)$，故

$$
H_2(X)=1,\qquad H_2(Y)=-0.6\log_2 0.6-0.4\log_2 0.4\approx0.9710\ \text{比特},
$$

$$
\begin{aligned}
H_2(X,Y)&=-0.4\log_2 0.4-0.1\log_2 0.1-0.2\log_2 0.2-0.3\log_2 0.3\\
&\approx0.5288+0.3322+0.4644+0.5211=1.8464\ \text{比特}.
\end{aligned}
$$

由链式法则 $H_2(Y\mid X)=H_2(X,Y)-H_2(X)=0.8464$ 比特，互信息 $I(X;Y)=H_2(Y)-H_2(Y\mid X)\approx0.1245$ 比特（单元 2 会从 KL 重新解释）。

**例 4：微分熵可以为负。** 设 $X\sim\mathrm{Uniform}[0,1/2]$，密度 $f=2$，则

$$
h_2(X)=-\int_0^{1/2}2\log_2 2\,dx=-1\ \text{比特}.
$$

若把单位改为“毫”，$X'=1000X\sim\mathrm{Uniform}[0,500]$，则 $h_2(X')=-1+\log_2 1000\approx8.966$ 比特。同一随机变量只因尺度不同得到不同结果，说明微分熵不是平均编码长度。

**例 5：困惑度换算。** 词表 $|\mathcal V|=32000$ 的均匀模型每 token 概率 $1/32000$，交叉熵为

$$
\log_2 32000\approx14.9658\ \text{比特},\qquad \ln 32000\approx10.3735\ \text{奈特},
$$

困惑度 $\mathrm{PP}=2^{14.9658}=\exp(10.3735)=32000$。若模型平均交叉熵降到 $5$ 比特/token，则 $\mathrm{PP}=2^5=32$，$\hat H_{\mathrm{nat}}=5\ln2\approx3.4657$ 奈特，$\exp(3.4657)\approx32$。若错误地把 $5$ 当奈特代入 $\exp(5)$ 得约 $148.4$，就是混用了底数。

## 变体、比较与权衡

| 方案/指标 | 优化目标 | 与熵的关系 | 何时使用 |
| --- | --- | --- | --- |
| Shannon/Huffman | 最小平均码长 | $[H_D,H_D+1)$ | 已知分布、离散符号压缩 |
| 算术编码 | 逼近 $-\sum\log q(x_t)$ | 近似 $H_D(\hat p,q)$ | 实际压缩、无损编码 |
| 交叉熵损失 | 最小化 NLL | $H(p)+\mathrm{KL}(p\Vert q)$ | 分类与语言模型训练 |
| 困惑度 | 等价均匀词表规模 | $2^{H_{\mathrm{bits}}}=e^{H_{\mathrm{nat}}}$ | 语言模型评估（同 token 化） |
| bits-per-byte | 每字节平均比特 | bits-per-token 除以 bytes-per-token | 跨 tokenizer 比较 |

bits-per-byte 需要 tokenizer 在语料上的平均字节覆盖率；不同 tokenizer 的 token 粒度不同，**直接用 perplexity 比较不同 tokenizer 不公平**，[分词与压缩评估](source:tokenization-compression-2024) 也强调了这一点。

## 成立条件、误区与反例

1. **“微分熵算出负数说明公式错。”** 离散熵非负，但微分熵是相对量，可为负；编码长度应看离散熵或交叉熵/KL。
2. **“困惑度就是 $2^H$，不管底数。”** 只有 $H$ 以比特计时成立；以奈特计时为 $e^{H_{\mathrm{nat}}}$。$H=5$ 作为比特对应 PP$=32$，作为奈特对应 PP$\approx148.4$。
3. **“Huffman 最优就一定达到熵。”** 它是在整数码长、符号独立、前缀码限定下最优；码长整数可能带来近 1 比特差距，块编码/算术编码可进一步逼近熵。
4. **“条件熵等于 $H(Y)-H(X)$。”** 正确是 $H(Y\mid X)=H(X,Y)-H(X)$；$H(Y)-H(X)$ 可能为负。
5. **“熵只取决于字母表大小。”** 熵取决于分布：均匀分布给 $\log_2|\mathcal X|$，确定性分布给 0；$(0.5,0.5)$ 与 $(0.9,0.1)$ 的二元熵分别是 1 与 $0.469$ 比特。
6. **“块编码不用付码表开销。”** 渐近可达性依赖块长增长，码表/模型描述长度必须计入；忽略模型开销会夸大压缩效果（MDL 要处理这一问题）。
7. **“交叉熵越小模型越好。”** 交叉熵受数据熵与 tokenizer 影响；训练分布交叉熵低不代表分布外、校准或下游能力好。评估要区分平均编码长度、bits-per-byte 与下游指标。

## 前沿与开放问题

- **语义熵检测幻觉**：Farquhar 等人在语义等价类上聚合多次回答并计算语义熵，以不确定性识别大模型幻觉（[Farquhar et al., 2024](source:farquhar-2024-semantic-entropy)，*Nature*，同行评议）。语义聚类误差、开放生成与多语言等价判定、采样与聚类开销仍是开放问题。
- **分词压缩率与能力**：*Tokenization Is More Than Compression* 比较不同分词器的压缩率与下游表现，发现压缩率不能完全解释性能（[Schmidt et al., 2024](source:tokenization-compression-2024)，arXiv 预印本）。如何定义跨 tokenizer 可比指标（bits-per-byte、每字符熵）、压缩率与模型容量/训练效率的因果关系仍无定论。
- **熵估计与不确定性**：连续/高维输出、生成模型与自回归大模型的熵估计受采样噪声与模型误差影响；如何结合 token 级熵、语义熵与校准误差是开放方向，可参考 [不确定性量化综述](source:uncertainty-uq-2026)（2026，arXiv 预印本，具体比较需谨慎解读）。

## 自测与面试追问

1. **概念题**：$X\sim\mathrm{Bernoulli}(0.25)$，求 $H_2(X)$。  
   *要点*：$-0.25\log_2 0.25-0.75\log_2 0.75\approx0.5+0.3113=0.8113$ 比特；自然对数下约 $0.5623$ 奈特。

2. **推导题**：从 $p(x,y)=p(x)p(y\mid x)$ 证明 $H(X,Y)=H(X)+H(Y\mid X)$，并对应自回归语言模型。  
   *要点*：取负对数、按联合分布求期望、拆分对数乘积；自回归分解把联合 NLL 拆成逐 token 条件交叉熵之和。

3. **计算题**：$p=(0.8,0.2)$，求熵、二元前缀码平均码长、与均匀 $q$ 的交叉熵。  
   *要点*：$H_2\approx0.2575+0.4644=0.7219$ 比特；前缀码 $(1,1)$，$L=1$ 比特，差 $0.2781$；$H_2(p,q)=1$，KL 为 $0.2781$ 比特。

4. **换算题**：模型报告 perplexity $=50$，求 bits-per-token 与 nats-per-token；平均损失 $3$ nats/token 对应的困惑度是多少？  
   *要点*：$\log_2 50\approx5.6439$ 比特/token，$\ln50\approx3.9120$ 奈特/token；$3$ nats 对应 $\mathrm{PP}=e^3\approx20.09=2^{3/\ln2}\approx2^{4.3281}$。

5. **概念题**：为什么 $\mathrm{Uniform}[0,1/2]$ 的微分熵为负，不矛盾于“熵是平均编码长度”？  
   *提示*：连续极限减去了网格精度项 $\log(1/\Delta)$；离散化后 $H(X_\Delta)\approx h(X)+\log(1/\Delta)$ 仍非负；编码解释属于离散熵或交叉熵/KL。

6. **面试追问**：为什么分类训练用交叉熵而不是均方误差？  
   *要点*：交叉熵是离散分布负对数似然，与最大似然、编码长度一致；softmax + 交叉熵的梯度为 $p-y$，不会因饱和区额外梯度因子而难以学习，且损失关于 logits 凸（细节见 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax)）。均方误差作用在 softmax 概率上引入额外饱和项，且不适合作为分类评分规则。

## 参考资料与覆盖检查

- David J. C. MacKay, *Information Theory, Inference, and Learning Algorithms*（2003）：熵、前缀码、Shannon 编码、交叉熵与语言模型（[mackay-itila](source:mackay-itila)）。
- Solomon Kullback & Richard A. Leibler, *On Information and Sufficiency*（1951）：KL 与信息量（[kullback-leibler-1951](source:kullback-leibler-1951)）。
- Ian Goodfellow et al., *Deep Learning*（2016）：交叉熵、KL 与最大似然（[goodfellow-dl](source:goodfellow-dl)）。
- Sebastian Farquhar et al., *Detecting hallucinations in large language models using semantic entropy*（Nature, 2024）：语义熵与 LLM 不确定性（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。
- Schmidt et al., *Tokenization Is More Than Compression*（2024，arXiv 预印本）：分词、压缩率与评估（[tokenization-compression-2024](source:tokenization-compression-2024)）。

**覆盖检查。** 本单元覆盖：① $H(X)=-\sum p\log p$、比特/奈特与微分熵可负——见定义与例 4；② 联合熵、条件熵与链式法则——见“推导 1”与例 3；③ 前缀码、Kraft 不等式与二元/$D$ 元 Shannon 编码下界——见“推导 2、3”与算法流程；④ 交叉熵作为平均编码长度与 NLL——见“推导 4”与例 2；⑤ 困惑度底数——见定义、例 5 与误区 2。KL/JS/DPI 留给 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)；最大熵与 softmax 留给 [最大熵原理与指数族](unit:fnd.math.information.maxent-softmax)；率失真与 bits-per-token 压缩视角留给 [率失真、数据处理与模型压缩](unit:fnd.math.information.rate-distortion)。
