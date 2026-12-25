---
uid: core.token.algorithms.unigram
kind: unit
title: Unigram 语言模型分词与子词正则
description: 从 Unigram 语言模型的分词概率出发，推导 EM 词概率估计、似然损失剪枝与 Viterbi 解码，并说明子词正则如何利用切分歧义提升鲁棒性。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

BPE 与 WordPiece 的词表由确定性合并得到，给定文本后编码器通常只给出唯一或近乎唯一的切分。这便于缓存与复现，却丢掉了“同一字符串可以怎样切分”的信息。例如 `unhappiness` 可切成 `un` 与 `happiness`，也可切成 `unhappi` 与 `ness`；若训练语料只出现前一种，测试时的另一种切分或拼写噪声会让下游模型失配。

Unigram 语言模型分词把切分视为隐变量：先准备较大的候选词表，为每个 token 估计概率，让字符串概率等于所有合法切分路径概率之和；训练时用 EM 从未标注文本估计概率，再按“删除后语料似然损失最小”剪枝到目标词表；推理时用 Viterbi 求最优切分；训练下游模型时按后验概率采样切分，即子词正则。它既是词表构建方法，也是描述分词歧义的概率模型。

学完应能：
1. 写出模型定义，区分单条切分概率、字符串边缘概率与后验概率，并用前向-后向计算。
2. 推导 EM 的 E 步与 M 步，解释期望计数与归一化，完成小规模手算。
3. 说明似然损失剪枝、Viterbi 解码以及时间与空间复杂度。
4. 区分剪枝与子词正则的用途，识别 OOV、不可逆规范化与词表偏置等失效条件。

## 先修与直觉

先修包括 [词与词形基础](topic:fnd.nlp.words) 与 [语言模型基础](topic:fnd.nlp.lm)；本页属于 [分词算法](topic:core.token.algorithms)，并与 [BPE 单元](unit:core.token.algorithms.bpe)、[WordPiece 单元](unit:core.token.algorithms.wordpiece)、[SentencePiece 单元](unit:core.token.algorithms.sentencepiece) 对照。整体地图见 [方向：Tokenization 与表示学习](branch:core.token)。

把字符串的字符位置 $0$ 到 $L$ 想成站点，每个词表 token 是一座从位置 $i$ 跳到 $j$ 的桥，权重为 $p(v)$。从 $0$ 到 $L$ 的路径就是合法切分，路径权重为经过桥的权重之积。因此：字符串概率是所有路径权重之和，由前向算法累加；最可能切分是权重最大的路径，由 Viterbi 把求和换成取最大；EM 像软计数，让每条边按后验份额领取期望计数再更新权重；子词正则则每次训练随机抽一条合理路径。

直觉边界：桥权重是一元 token 概率，不共享上下文；模型只在“给定字符串内的切分”上条件归一化，不对所有字符串做全局归一化。它描述分词歧义与词表压缩，不能替代句子的语言模型。

## 定义、符号与假设

设 $\mathcal{V}$ 为有限非空 token 集合，每个 token 是非空字符串（字符或字节序列）。输入 $x=x_1\cdots x_L$，长度 $L\ge 1$。若 $z=(z_1,\dots,z_m)$ 满足 $z_i\in\mathcal{V}$ 且依次拼接等于 $x$，称 $z$ 为合法切分，全部此类序列组成 $\mathcal{S}(x)$。Unigram 语言模型假设：给定 $z$，各 token 独立，token $v$ 的概率 $p(v)>0$ 且 $\sum_{v\in\mathcal{V}}p(v)=1$。于是

$$
P_\theta(z)=\prod_{i=1}^{m}p_\theta(z_i),
\qquad
P_\theta(x)=\sum_{z\in\mathcal{S}(x)}\prod_{i=1}^{m(z)}p_\theta(z_i).
$$

对固定 $x$，条件后验分布为

$$
P_\theta(z\mid x)=\frac{P_\theta(z)}{P_\theta(x)}
=\frac{\prod_{i=1}^{m}p_\theta(z_i)}
{\sum_{z'\in\mathcal{S}(x)}\prod_{j=1}^{m'}p_\theta(z'_j)}.
$$

注意 $P(x)$ 是把所有切分路径相加的边缘似然分数，不是对所有可能字符串归一化的概率分布：若词表含单字符 token 且长度不受限，对所有字符串求和会发散。因此不能直接把不同长度字符串的 $P(x)$ 当作句子概率比较，只能在固定 $x$ 的切分集合上谈论归一化后验。

建模假设与边界：
- A1 有限非空：$\mathcal{V}$ 有限、token 非空，否则会出现无穷多切分；工程上常限制最大 token 长度 $K$。
- A2 一元独立：token 概率相乘，不考虑相邻 token 依赖与词序上下文；这是“Unigram”名称的来源，也是表达力上限。
- A3 覆盖性：每个待编码字符串至少有一条合法切分；若字符或片段不在词表中则 $P(x)=0$，需靠扩大词表、UNK 或字符/字节回退处理。
- A4 隐变量：训练只观测 $x$，切分 $z$ 不可见；语料目标对句子求和。
- A5 正概率与平滑：EM 可能把某些 $p(v)$ 推到 0 边界，数值上需平滑或概率下限，前向/后向应在对数域计算以防下溢。

定义、定理与经验结论需区分：模型分解是定义；EM 单调性是满足条件时的定理；子词正则能否提升下游指标是依赖任务与数据的经验结论。

| 符号 | 含义 | 约定 |
|---|---|---|
| $x$ | 输入字符串，长度 $L$ | 位置编号为 $0$ 到 $L$ |
| $\mathcal{V}$ | 词表 | 有限，token 非空 |
| $p(v)$ | token 概率 | $p(v)>0$，$\sum_{v\in\mathcal{V}}p(v)=1$ |
| $\mathcal{S}(x)$ | 合法切分集合 | 每个切分拼接后等于 $x$ |
| $z$ | 一条切分 | $z=(z_1,\dots,z_m)$ |
| $\alpha,\beta$ | 前向、后向累积分数 | 分别从起点与终点递推 |
| $q_n(z)$ | 第 $n$ 句切分的后验 | 用于 EM 的 E 步与期望计数 |

## 推导：无监督分词概率、EM 与 Viterbi

### 边缘似然与前向-后向

语料 $\mathcal{D}=\{x^{(1)},\dots,x^{(N)}\}$ 的对数边缘似然为

$$
\mathcal{L}(\theta)=\sum_{n=1}^{N}\log P_\theta(x^{(n)})
=\sum_{n=1}^{N}\log\sum_{z\in\mathcal{S}(x^{(n)})}\prod_{i=1}^{m(z)}p_\theta(z_i),
\qquad \sum_{v\in\mathcal{V}}p_\theta(v)=1.
$$

若词表含所有子串，长度 $L$ 的串有 $2^{L-1}$ 种切分，枚举不可行。但合法切分在位置格上有向无环，可用动态规划求和。前向变量 $\alpha[j]$ 表示从位置 $0$ 到 $j$ 的路径权重和：

$$
\alpha[0]=1,\qquad
\alpha[j]=\sum_{i<j:\;x_{i+1:j}\in\mathcal{V}}\alpha[i]\,p_\theta(x_{i+1:j}),\quad j=1,\dots,L.
$$

后向变量 $\beta[i]$ 表示从 $i$ 到 $L$ 的后缀路径权重和：

$$
\beta[L]=1,\qquad
\beta[i]=\sum_{j>i:\;x_{i+1:j}\in\mathcal{V}}p_\theta(x_{i+1:j})\,\beta[j],\quad i=L-1,\dots,0.
$$

二者满足 $Z=P_\theta(x)=\alpha[L]=\beta[0]$。边 $i\to j$（token $x_{i+1:j}$）的后验使用率为

$$
\gamma(i,j)=\frac{\alpha[i]\,p_\theta(x_{i+1:j})\,\beta[j]}{\alpha[L]}.
$$

这把 E 步化为 $O(LK)$ 的局部计算：每条边乘以前向后向再除以全句归一化因子。

### EM 推导

对任意在 $\mathcal{S}(x)$ 上正分布的 $Q$，由 Jensen 不等式：

$$
\log P_\theta(x)
=\log\sum_{z}Q(z)\frac{P_\theta(z)}{Q(z)}
\ge \sum_{z}Q(z)\log\frac{P_\theta(z)}{Q(z)}.
$$

当 $Q(z)=P_\theta(z\mid x)$ 时取等号，得到边缘似然下界。EM 在当前参数 $\theta_{\text{old}}$ 下做 E 步，取 $q_n(z)=P_{\theta_{\text{old}}}(z\mid x^{(n)})$，构造

$$
Q(\theta;\theta_{\text{old}})
=\sum_{n=1}^{N}\sum_{z\in\mathcal{S}(x^{(n)})}q_n(z)\log P_\theta(z).
$$

M 步在 $\sum_{v\in\mathcal{V}}p(v)=1$ 下最大化它。设 $c_v(z)$ 为 $z$ 中 $v$ 的出现次数。拉格朗日函数对 $p(v)$ 求导并令其为零，得 $p(v)=\frac{1}{\lambda}\sum_{n,z}q_n(z)c_v(z)$；对所有 $v$ 求和可知 $\lambda$ 等于期望总 token 数，于是

$$
p_{\text{new}}(v)=
\frac{\sum_{n=1}^{N}\sum_{z\in\mathcal{S}(x^{(n)})}q_n(z)\,c_v(z)}
{\sum_{n=1}^{N}\sum_{z\in\mathcal{S}(x^{(n)})}q_n(z)\,\lvert z\rvert}.
$$

每一步下界更新且 E 步在当前参数处取等号，故 $\mathcal{L}(\theta_{\text{new}})\ge\mathcal{L}(\theta_{\text{old}})$（精确计算且概率为正条件下）。这保证单调收敛到局部平稳点，不保证全局最优。若 E 步只保留 Viterbi 单条路径，则是硬 EM 近似，优化的是另一目标。

### Viterbi、剪枝与采样

最优切分由最大积动态规划求得：

$$
V[0]=1,\qquad
V[j]=\max_{i<j:\;x_{i+1:j}\in\mathcal{V}}\left(V[i]\,p(x_{i+1:j})\right),\quad j=1,\dots,L,
$$

并记录前驱以回溯。对数域中把乘法换成加法、取 max 换成取 max 的对数，可避免下溢。Viterbi 求 $\arg\max_z P(z\mid x)$，前向算法求 $\sum_z P(z\mid x)$；路径众多时最大路径概率可能远小于总概率，二者不可混用。

删除 token $v$ 的似然损失定义为

$$
\Delta(v)=\mathcal{L}(\mathcal{V})-\mathcal{L}(\mathcal{V}\setminus\{v\})
=\sum_{n=1}^{N}\left(\log Z_n(\mathcal{V})-\log Z_n(\mathcal{V}\setminus\{v\})\right),
$$

其中 $Z_n(\mathcal{V}\setminus\{v\})$ 是删除 $v$ 并将剩余 token 概率重新归一化后第 $n$ 句的分母。若某句因此没有合法切分，则 $\Delta(v)=+\infty$，不能删除。剪枝从较大的种子词表出发，按 $\Delta(v)$ 从小到大删除，直至目标大小，再在新词表上重跑 EM，因为删除会改变相对概率与后验。精确计算每个候选的 $\Delta$ 需重算受影响句子的前向；工程实现常用局部重算、期望计数或低频预筛近似，但近似可能误删低频而不可替代的 token。

用后向变量 $\beta$ 可精确采样子词正则所需的切分：在位置 $i$，选择下一 token 结束于 $j$ 的条件概率为

$$
\Pr(z_i=x_{i+1:j}\mid \text{当前位于 } i)
=\frac{p(x_{i+1:j})\,\beta[j]}{\beta[i]},
$$

采样后令 $i\leftarrow j$ 直至 $L$，所得路径分布恰为 $P(z\mid x)$。训练下游模型时，子词正则目标可写为

$$
\mathcal{L}_{\text{SReg}}(\phi)
=\mathbb{E}_{z\sim P_\theta(z\mid x)}
\left[-\log P_\phi(y\mid z)\right],
$$

其中 $\theta$ 为固定分词器，$\phi$ 为下游模型参数。也可枚举前 $k$ 条 Viterbi 路径做 n-best 采样或集成，其多样性受 $k$ 限制但计算更可控。Kudo 在机器翻译上的实验报告了多切分训练的鲁棒性收益；这是特定模型与数据下的经验结论，不能直接外推为所有任务和规模都受益。

## 算法、伪代码与复杂度

训练输入为语料 $\mathcal{C}$、种子词表 $\mathcal{V}_0$、目标大小 $M$、最大 token 长度 $K$ 与 EM 迭代数 $T$；输出为剪枝后的词表与概率。

```text
Unigram-Train(C, V0, M, K, T)
输入: 语料 C; 种子词表 V0; 目标词表大小 M; 最大 token 长度 K; 每轮 EM 迭代数 T
输出: 词表 V 与概率 p
1  V <- V0; p <- Uniform(V) 或频率估计并加平滑
2  while true do
3      p <- EM(C, V, p, T)              # E 步: 前向-后向; M 步: 期望计数归一化
4      if |V| <= M then break
5      for each v in V do
6          Delta[v] <- L(V) - L(V \ {v})  # 删除后重归一化并前向重算; 失覆盖记 +inf
7      end for
8      V <- 从 V 中删除 Delta 最小的 |V| - M 个 token (保护特殊 token 与覆盖)
9  end while
10 p <- EM(C, V, p, T)
11 return (V, p)

Viterbi-Encode(x, V, p)
1  best[0] <- 1; 其余 best[j] 初始化为 0
2  for j = 1..L do
3      best[j] <- max_{i < j, x[i+1..j] in V} best[i] * p(x[i+1..j])
4      back[j] <- argmax 对应的 i
5  end for
6  从 back[L] 回溯得到最优切分 z*; return z*
```

设单句长度 $L$、最大 token 长度 $K$、词表大小 $\lvert\mathcal{V}\rvert$、语料字符总量 $T$、位置格边数 $E\le LK$。每条边可用前缀树或哈希表判定，故：
- 单句前向、后向、Viterbi 与采样均为 $O(E)=O(LK)$ 时间，分数与回溯数组为 $O(L)$ 空间；若保存所有边后验用于 M 步，则为 $O(E)$ 临时存储。若不做最大长度限制、朴素枚举所有 $i<j$，则为 $O(L^2)$。
- 一轮 EM 在整个语料上为 $O(TK)$ 时间（$K$ 视作常数即 $O(T)$），M 步需 $O(\lvert\mathcal{V}\rvert)$ 计数数组并累加 $O(E)$ 期望计数。
- 种子候选抽取最坏可产生 $O(TK)$ 个长度不超过 $K$ 的子串，需去重与计数；剪枝每轮若对全部候选精确重算全语料前向，最坏为 $O(\lvert\mathcal{V}\rvert\cdot TK)$，实际用局部重算或批量近似降低常数。
- 推理只用 Viterbi 时为 $O(LK)$ 时间、$O(L)$ 空间，不含词表存储；n-best 或多次采样按倍数增加。SentencePiece 提供经过工程优化的训练与切分实现；课程材料 [Stanford CS336](source:cs336) 可作为实现与基准的补充入口。

## 手算示例

设候选词表 $\mathcal{V}=\{a,ab,bc,c\}$，字符串 $x=abc$（三个字符），合法切分只有 $z_1=(ab)(c)$ 与 $z_2=(a)(bc)$。为演示计算，初始概率为教学假设，并非从语料估计：$p(a)=0.20$、$p(ab)=0.30$、$p(bc)=0.10$、$p(c)=0.40$，四者之和为 1。两条路径概率为

$$
P(z_1)=0.30\times 0.40=0.12,\qquad
P(z_2)=0.20\times 0.10=0.02,
$$

$$
P(x)=P(z_1)+P(z_2)=0.12+0.02=0.14.
$$

后验为 $q(z_1)=0.12/0.14=6/7\approx0.8571$，$q(z_2)=0.02/0.14=1/7\approx0.1429$。Viterbi 比较 0.12 与 0.02，选择 $z_1$；取自然对数后得分约 $-2.120$ 与 $-3.912$，仍选 $z_1$。

前向递推：$\alpha[0]=1$，$\alpha[1]=p(a)=0.20$，$\alpha[2]=p(ab)=0.30$，
$$
\alpha[3]=\alpha[1]p(bc)+\alpha[2]p(c)=0.20\times0.10+0.30\times0.40=0.14.
$$
后向递推：$\beta[3]=1$，$\beta[2]=p(c)=0.40$，$\beta[1]=p(bc)=0.10$，
$$
\beta[0]=p(a)\beta[1]+p(ab)\beta[2]=0.20\times0.10+0.30\times0.40=0.14.
$$
故 $Z=\alpha[3]=\beta[0]=0.14$。边后验如下表：

| 边 $(i\to j)$ | token | $\alpha[i]\cdot p(\text{token})\cdot\beta[j]$ | 后验 $\gamma$ |
|---|---|---|---|
| $0\to2$ | $ab$ | $1\times0.30\times0.40=0.12$ | $6/7$ |
| $2\to3$ | $c$ | $0.30\times0.40\times1=0.12$ | $6/7$ |
| $0\to1$ | $a$ | $1\times0.20\times0.10=0.02$ | $1/7$ |
| $1\to3$ | $bc$ | $0.20\times0.10\times1=0.02$ | $1/7$ |

一次 EM 更新：以上表后验作为期望计数，$c(ab)=6/7$、$c(c)=6/7$、$c(a)=1/7$、$c(bc)=1/7$，总和为 2（每条切分有两个 token）。由 M 步公式：

$$
p'(ab)=p'(c)=\frac{6/7}{2}=\frac{3}{7}\approx0.4286,\qquad
p'(a)=p'(bc)=\frac{1/7}{2}=\frac{1}{14}\approx0.0714.
$$

验算和为 $3/7+3/7+1/14+1/14=1$。新模型下

$$
P'(x)=\left(\frac{3}{7}\right)^2+\left(\frac{1}{14}\right)^2
=\frac{9}{49}+\frac{1}{196}
=\frac{37}{196}\approx0.1888>0.14,
$$

似然上升，与 EM 单调性一致。此例只含一句玩具语料，未计词表外 token、平滑与其他句子；真实训练中期望计数跨语料累加并按所有 token 归一化，还要检查是否有概率趋零的 token。

## 变体与比较

子词正则的常见形式包括：从完整分布精确采样、枚举 n-best 后按概率采样或集成、以及 BPE-dropout 一类在合并过程随机丢弃候选的近似。精确采样多样性最好但每句需前向-后向；n-best 更可控，集成推理会按条数增加计算；BPE-dropout 是合并式方法的类比，不提供归一化的切分概率。表 2 对照推理与训练中常用算法：

| 算法 | 核心运算 | 输出 | 主要用途 | 时间复杂度 |
|---|---|---|---|---|
| 前向算法 | sum-product | $P_\theta(x)=\alpha[L]$ | 语料似然、EM 归一化 | $O(LK)$ |
| 后向算法 | 反向 sum-product | $\beta[i]$ | 采样、边后验 | $O(LK)$ |
| 前向-后向 | 两侧组合 | 边后验 $\gamma(i,j)$ | EM 期望计数 | $O(LK)$ |
| Viterbi | max-product 或 max-sum | 最优切分 $z^\star$ | 推理编码、n-best 起点 | $O(LK)$ |
| 前向采样 | 依 $\beta$ 比例抽样 | 随机切分 $z\sim P(z\mid x)$ | 子词正则训练、增强 | $O(LK)$ |

| 方法 | 目标与准则 | 推理与解码 | 未登录与边界处理 |
|---|---|---|---|
| Unigram LM | 最大化语料边缘似然；EM 估概率，按似然损失剪枝 | Viterbi 最优切分，可后验采样 | 依赖候选覆盖；常配字符或字节回退、UNK |
| BPE | 自底向上反复合并最高频相邻对 | 按合并顺序贪心应用 | 字符或字节底座；byte-level BPE 覆盖任意字节串 |
| WordPiece | 以语言模型似然增益选择合并对 | 最长匹配或贪心子词，BERT 用 `##` 标词内续接 | 字符底座仍有 UNK 与碎片化 |
| SentencePiece | 训练与切分框架，支持 Unigram 与 BPE 两种模式 | 同一框架直接处理原始文本并可逆还原 | 以 `▁` 表示空格，纳入 Unicode 规范化与字节回退 |

选择依据：BPE 合并准则局部、实现直接、推理常用贪心，byte-level 版本对任意 Unicode 都有覆盖，适合作为通用基线；WordPiece 把合并评分换成似然增益并配合 `##`，随 BERT 普及；Unigram 的优点是全局边缘似然给出归一化切分分布，能比较删除某 token 的影响、支持后验采样，代价是格上动态规划与 EM 训练更复杂。SentencePiece 不是第四种独立概率模型，而是把 Unigram 与 BPE 统一在直接处理原始文本的训练/切分框架中。词表大小的权衡是共同的：词表增大缩短序列、提高常见片段密度，但增加嵌入与输出层参数、稀疏尾部 token 及训练不足风险；词表过小则序列变长、语义单元碎化。Unigram 的剪枝把这一权衡显式化为“目标大小下的似然损失最小化”。

## 误区、反例与失效条件

1. 误区：Viterbi 路径概率就是 $P(x)$。反例：长字符串存在大量近似路径时，最大路径概率可能只是总和的很小一部分；EM 的 E 步必须用前向求和计算全部后验，只用 Viterbi 路径属于硬 EM 近似，目标不同。
2. 误区：Unigram 分词就是“先按频率排序再最大匹配”。反例：这里 token 概率通过隐变量后验与 EM 竞争字符区间，候选 token 的取舍取决于能否以更高边际似然覆盖语料；最大匹配既忽略替代切分，也没有归一化概率。“Unigram”指切分内 token 条件独立，不表示切分唯一或只做词典查找。
3. 误区：剪枝只需删低频 token。反例：若某 token 是某些字符串的唯一覆盖方式，删除会使 $Z_n$ 变为 0、损失为 $+\infty$，即使它很低频也必须保留；反之高频 token 可能因存在替代切分而损失很小。原始子串频次、EM 期望计数与删除后的似然损失不是同一量。
4. 误区：EM 单调就意味着全局最优且训练越久越好。反例：EM 只能保证在固定词表、精确步骤下训练似然不降，可能停在局部平稳点；初始化、平滑、种子词表与剪枝策略都会改变结果，小语料上还可能过拟合，验证集似然或下游指标可能下降。
5. 误区：子词正则总能提升所有任务，或只是任意加噪。反例：它采样的是模型定义的概率分布而非乱码；Kudo 的收益来自特定机器翻译设置，采样强度、语言、数据量、下游模型与推理方式都会影响结果。训练噪声过大可能拖慢收敛；训练用采样、推理用 Viterbi 或 n-best 集成也需要在相同算力下对照评测。
6. 误区：$P(x)$ 是可以跨长度比较的句子概率。反例：$P(x)$ 是所有切分路径的未归一化边际分数，对所有长度字符串求和发散；它没有定义长度先验，跨长度比较没有概率意义。

失效条件：
- OOV 与无覆盖：字符或片段不在词表中时 $P(x)=0$、对数无定义；前向乘积下溢需对数域与 log-sum-exp，字节回退/UNK 会改变模型语义与评测口径。
- Unicode 与空白：规范化（如兼容等价统一）可能改变原始字符，空格与无空格语言需要显式处理，否则切分不可逆或中文、日文边界系统性偏移。
- 领域与脚本偏移：从源语料剪枝会删掉低资源脚本或领域术语的 token；共享词表可能偏向高频语言，需按语言/脚本做覆盖率检查。
- 过大 $K$ 或过长输入：位置格边数与歧义增大，训练和剪枝成本上升；$K$ 过小则切分过碎、序列过长，下游计算增加。
- 初始化与稀疏：未平滑时 EM 可趋向 0 概率边界，种子质量与剪枝近似会带来偏差；近似剪枝不再保证 EM 的单调性，需以独立验证集复核。

## 前沿与开放问题

2024 年可直接核验的代表工作是 Schmidt 等发表于 EMNLP 2024 的同行评议论文 [Tokenization Is More Than Compression](source:tokenization-compression-2024)：它比较不同分词器及压缩率，指出压缩率或 token 数并不直接决定下游任务性能，分词器与模型、数据、评测协议之间存在交互。因此“压缩得更好”不能替代下游验证；该结论也受其模型与实验设置约束，不能反过来说压缩率完全不重要。

开放问题包括：
- 规模与词表：词表大小与模型、数据规模强耦合，Unigram 在数万级或更大目标词表下的 EM 成本、尾部 token 概率与嵌入/输出层代价如何平衡，仍缺统一结论。
- 子词正则的规模效应：公开证据多来自机器翻译或较小规模实验；在 LLM 预训练、多语言、代码与数学语料上，采样强度、与模型联合训练是否值得，需要报告模型规模、数据与基线的可复现实验。
- 评测协议：压缩率、fertility、似然等内在指标与下游能力的关系并不等价（见上引 2024 工作）；多语言覆盖、长尾脚本与推理吞吐需要在控制算力与数据的条件下联合评估。
- 可逆性与系统：多语言共享词表、Unicode 规范化、空格处理与字节回退如何保持可逆；概率分词在训练与推理（单路径、n-best、集成）之间的系统成本与和缓存/批处理的兼容性。
- 新分词范式的边界：绕过固定词表、按字节动态分块等探索挑战了“先分词再建模”的假设，但其训练/推理成本、成熟度与评测方法仍在发展中。

2024 年后该方向大量新结果以预印本或技术报告出现，规模、基线与评测协议差异很大；本页只引用可核验的同行评议来源，阅读新报告时应先确认这些条件，不把单篇最佳结果当作普遍规律。

## 自测与面试追问

以下为自测题，不是企业真题；先独立作答，再看要点。

1. 概念：写出 $P(z)$、$P(x)$ 与 $P(z\mid x)$，并说明为什么 EM 的 E 步不能只用 Viterbi 最优路径替代。
要点：$P(z)=\prod_i p(z_i)$，$P(x)=\sum_{z\in\mathcal{S}(x)}P(z)$，后验为路径概率除以 $Z$；Viterbi 只给最大路径，E 步需要所有切分的后验加权，前向-后向同时给出 $Z$ 与边后验；Viterbi-only 是硬 EM 近似，当路径众多时单路径概率可远小于总概率。

2. 计算：在词表 $\{a,ab,bc,c\}$ 与 $x=abc$ 下，设 $p(a)=0.25$、$p(ab)=0.35$、$p(bc)=0.15$、$p(c)=0.25$。求两条切分概率、$P(x)$、后验、Viterbi 选择及一次 EM 更新。
要点：$z_1=(ab)(c)$ 概率 $0.35\times0.25=0.0875$，$z_2=(a)(bc)$ 概率 $0.25\times0.15=0.0375$，$P(x)=0.125$；后验为 $0.7$ 与 $0.3$，Viterbi 选 $z_1$；期望计数为 $0.7,0.7,0.3,0.3$，总和 2，新概率 $p'(ab)=p'(c)=0.35$、$p'(a)=p'(bc)=0.15$；新 $P(x)=0.35^2+0.15^2=0.145>0.125$。

3. 推导：前向-后向与 Viterbi 各维护什么变量？为什么词表包含所有子串时不能枚举切分，复杂度如何？
要点：前向/后向是 sum-product 累积 $\alpha$ 与 $\beta$，Viterbi 是 max-product 存分数与前驱；全部子串产生 $2^{L-1}$ 条路径，呈指数；位置格有 $E\le LK$ 条边，动态规划时间 $O(LK)$、分数空间 $O(L)$（保存边后验则 $O(LK)$）；对数域可防下溢。

4. 应用：训练时启用子词正则、推理时用 Viterbi 最优切分，为什么仍可能有效？何时会失效？如何验证？
要点：训练让下游模型见过同一字符串的多种合法切分，减少对固定边界的过拟合；推理确定性路径与部署一致，因此仍能受益。但当任务或数据更适合一致切分、采样噪声过强、训练/推理协议不匹配时可能变差；应与同算力的 Viterbi 基线、n-best 集成对照，监控收敛、OOV 与验证集/下游指标，调节采样强度。

5. 综合：用 Unigram 构建中文、日文或多语言共享词表时，哪些假设最易被破坏？给出检查清单。
要点：A3 覆盖性与空格处理（无空格语言需像 SentencePiece 的 `▁` 那样显式建模）、Unicode 规范化及可逆性、各脚本/语言覆盖率与剪枝偏移、字节回退或 UNK 策略、EM 平滑与对数域数值稳定、局部最优和近似剪枝；评测不能只看压缩率，还要看下游与算力匹配的对照。

## 参考资料与覆盖检查

- [Kudo 2018, Subword Regularization](source:subword-reg-2018)：ACL 2018 同行评议；提出 Unigram 语言模型分词、EM 估计、剪枝与子词正则，并报告机器翻译实验。
- [Kudo & Richardson 2018, SentencePiece](source:sentencepiece-2018)：EMNLP 2018 同行评议；语言无关、可逆的子词训练与切分框架，支持 Unigram 与 BPE，以 `▁` 表示空格并集成规范化与字节回退。
- [Sennrich et al. 2015, BPE](source:bpe-2015)：2015 预印本，ACL 2016 同行评议；合并式 BPE 的奠基工作，作为本单元对照。
- [Devlin et al. 2018, BERT](source:bert-2018)：2018 预印本，NAACL 2019 同行评议；WordPiece 分词、`##` 与特殊 token 约定，用于方法比较。
- [Schmidt et al. 2024, Tokenization Is More Than Compression](source:tokenization-compression-2024)：EMNLP 2024 同行评议；讨论压缩率与下游性能的非等价性。

覆盖检查：本单元覆盖了 Unigram 对合法切分序列的一元概率建模、字符串边缘概率与前向-后向、EM 估计词概率、大候选词表的似然损失剪枝、Viterbi 推理、多种切分上的概率采样（子词正则）、SentencePiece 对 Unigram 与 BPE 的支持、歧义切分与正则化的关系，以及手算三字符字符串的切分概率、Viterbi 选择与一次 EM 更新、复杂度和失效条件。边界上，BPE 的合并机制与 byte-level 细节见 [BPE 单元](unit:core.token.algorithms.bpe)，WordPiece 的似然增益合并与 BERT 约定见 [WordPiece 单元](unit:core.token.algorithms.wordpiece)，原始文本可逆处理、`▁` 与规范化细节见 [SentencePiece 单元](unit:core.token.algorithms.sentencepiece)，字符/字节级与无分词器方案见 [字符、字节与无分词器](unit:core.token.algorithms.boundary)；本页只聚焦 Unigram 概率模型、EM、剪枝、Viterbi 与子词正则。
