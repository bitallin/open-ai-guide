---
uid: fnd.nlp.words.glove-contextual
kind: unit
title: GloVe、全局共现与上下文表示的过渡
description: 从共现概率比值推导 GloVe 的加权最小二乘目标，比较静态向量的多义局限，并厘清 ELMo/BERT 上下文表示的过渡与边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

单元 1 的计数式方法显式使用全局共现矩阵，单元 2–3 的 word2vec 用局部窗口的预测任务；GloVe 试图把两者结合起来：**既利用整个语料的全局共现统计，又通过类似低秩回归的训练得到词向量**。它的出发点是“共现概率的比值”而不是单个概率或原始计数：如果“solid”在“ice”周围出现的概率远高于在“steam”周围出现的概率，而“gas”相反，“water”和“fashion”对两者差不多，那么这些比值就刻画了词与词之间的语义区别。GloVe 把这个直觉写成对数双线性模型，并用加权最小二乘拟合对数共现计数。

但无论 GloVe、word2vec 还是 fastText，只要为每个词型学习一个固定向量，它们都是**静态词向量**：一个词在不同句子中的多个意思被平均进同一个向量。银行（river bank / financial bank）、苹果（fruit / company）、record（名词 / 动词）等词在上下文中意义不同，静态向量无法条件化于当前句子。2018 年前后，ELMo 与 BERT 让表示随上下文动态生成：每个 token 的向量是整句话的函数。本单元在讲清 GloVe 之后，只做一件事：解释静态向量为什么不够、上下文表示如何出现，以及这条边界在哪里；ELMo/BERT 的完整预训练目标与架构细节属于其他主题。

学完本单元，你应能：

- 从共现概率比值出发，推导出对数双线性形式以及偏置项的作用与限制；
- 写出 GloVe 的加权最小二乘目标，解释权重函数 $f(X_{ij})$、截断 $x_{\max}$ 与 $\alpha=3/4$ 的作用及其经验性质；
- 计算小共现表的比值、加权损失与一个参数梯度，理解优化与复杂度；
- 解释静态词向量在多义、词性、短语/否定与语料偏差方面的结构性局限；
- 说明 ELMo、BERT 如何从“词型查表”转向“token 级上下文编码”，并准确划清与 [token 表示](topic:core.token.repr) 和 [预训练目标](topic:core.pretrain.objective) 的边界；
- 区分 GloVe 目标、PMI/SVD 与 SGNS 的关系，不把它们说成同一件事。

先修：[分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的共现计数与 PMI、[Skip-gram、CBOW 与层次 Softmax](unit:fnd.nlp.words.word2vec) 与 [负采样](unit:fnd.nlp.words.negative-sampling) 的预测目标，以及 [线性代数与矩阵分析](topic:fnd.math.linear) 中的低秩分解与最小二乘。若需要复习正则化与概率视角，可参考 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)。

## 先修与直觉：共现比值编码了什么

回到单元 1 的记号：$X_{ij}$ 是词 $i$ 与上下文词 $j$ 的共现次数，$X_i=\sum_j X_{ij}$，$P_{ij}=X_{ij}/X_i$ 是在词 $i$ 的上下文中看到 $j$ 的条件概率。直觉例子来自 GloVe 原始论文的 ice/steam 情境（这里用计数表复现其结构）：

| 上下文 $k$ | $P_{k\mid\text{ice}}$ | $P_{k\mid\text{steam}}$ | 比值 $P_{k\mid\text{ice}}/P_{k\mid\text{steam}}$ |
| --- | --- | --- | --- |
| solid | 100/220 ≈ 0.4545 | 10/220 ≈ 0.0455 | 10 |
| gas | 10/220 ≈ 0.0455 | 100/220 ≈ 0.4545 | 0.1 |
| water | 100/220 ≈ 0.4545 | 100/220 ≈ 0.4545 | 1 |
| fashion | 10/220 ≈ 0.0455 | 10/220 ≈ 0.0455 | 1 |

比值的含义是：solid 与 ice 的共现相对 steam 强 10 倍，gas 相反，而 water/fashion 对 ice 和 steam 基本一视同仁。相比原始概率，比值消去了两个词的绝对频率差异（ice 和 steam 各自的总上下文计数相同，但即使不同，比值也更关注“上下文区别”）；相比简单的点积相似度，比值同时利用了正负对比信息。

GloVe 的建模直觉是：如果给每个词 $i$ 一个向量 $w_i$、每个上下文词 $k$ 一个向量 $\tilde w_k$，那么“词 $i$ 相对于词 $j$ 在上下文 $k$ 上的优势”可以用向量差 $(w_i-w_j)$ 与 $\tilde w_k$ 的内积来表示，再取指数把加法变成乘法，从而拟合概率比值：

$$
\exp\bigl((w_i-w_j)^\top\tilde w_k\bigr)
\approx \frac{P_{ik}}{P_{jk}}.
$$

直觉的适用边界：比值是描述性的统计量，不一定对应人类语义；当 $X_i$ 很小、分母概率接近零或上下文稀疏时，比值极不稳定；共现窗口、语料偏差、多义词和句法结构都会影响统计；此外 GloVe 最终仍为每个词型学一个向量，不能随句子改变。理解这些边界，才能看清它和上下文表示的分工。

## 严格定义、符号与假设

设共现矩阵 $X\in\mathbb R^{V\times C}$，其中 $X_{ij}$ 为词 $i$ 与上下文 $j$ 的共现计数（可以按距离加权或截断窗口，具体计数约定应显式报告）。记行和 $X_i=\sum_j X_{ij}$、列和 $X_j^{\text{col}}=\sum_i X_{ij}$（若上下文词表与词表相同且计数对称，二者可视为同一组；为简洁，下面在需要区分时写清楚），总计数 $X_{\text{tot}}=\sum_{ij}X_{ij}$。条件概率为

$$
P_{ij}=\frac{X_{ij}}{X_i}.
$$

**定义（GloVe 模型）。** 学习词向量 $w_i\in\mathbb R^d$、上下文向量 $\tilde w_j\in\mathbb R^d$ 以及标量偏置 $b_i,\tilde b_j\in\mathbb R$，定义预测

$$
\widehat y_{ij}=w_i^\top\tilde w_j+b_i+\tilde b_j,
$$

目标是对非零共现项拟合 $\log X_{ij}$。权重函数取

$$
f(x)=\min\left(\left(\frac{x}{x_{\max}}\right)^\alpha,1\right),\qquad x\ge0,
$$

其中 $x_{\max}>0$、$\alpha\ge0$ 是超参数。定义**加权最小二乘目标**：

$$
\mathcal J_{\text{GloVe}}
=\sum_{i,j:\,X_{ij}>0} f(X_{ij})
\Bigl(w_i^\top\tilde w_j+b_i+\tilde b_j-\log X_{ij}\Bigr)^2.
$$

原始工作报告 $\alpha=3/4$、$x_{\max}=100$ 在其实验中表现较好（[Pennington et al. 2014](source:glove-2014)）；这些是经验配置，不是从概率模型推导出的常数。$X_{ij}=0$ 时 $\log 0$ 无定义，因此求和只遍历非零项（等价于约定 $f(0)=0$）。

**假设与性质。** GloVe 是一个**加权最小二乘回归模型**，不是归一化的概率生成模型，也不最大化某个观测共现的似然；它的“概率比值”是建模动机，最终优化的是对数计数误差。模型假设：（1）全局共现统计能承载语义规律；（2）对数计数近似由低秩双线性项加偏置解释；（3）权重函数能平衡高频项的稳定性与低频项的噪声。若 $X$ 对称且采用对称计数，模型在交换 $w_i$ 与 $\tilde w_i$ 时近似对称；常见做法是把 $w_i+\tilde w_i$ 作为最终词向量（或只取一组），但论文/实现需要分别说明。

| 符号 | 含义 | 说明 |
| --- | --- | --- |
| $X_{ij}$ | 词 $i$ 与上下文 $j$ 的共现计数 | 非零项参与训练；可稀疏存储 |
| $X_i$ | 行和（词 $i$ 的上下文总数） | $P_{ij}=X_{ij}/X_i$ 的分母 |
| $P_{ij}$ | 条件共现概率 | 比值 $P_{ik}/P_{jk}$ 的建模对象 |
| $w_i,\tilde w_j$ | 词/上下文向量 | $\mathbb R^d$；词与上下文参数独立 |
| $b_i,\tilde b_j$ | 偏置 | 吸收行/列频率效应与绝对计数水平 |
| $f(x),\alpha,x_{\max}$ | 权重函数与超参数 | 论文经验值 $\alpha=3/4,x_{\max}=100$ |
| $\widehat y_{ij}$ | 模型对 $\log X_{ij}$ 的预测 | 偏差平方乘权重求和 |

## 推导：从共现比值到加权最小二乘

### 1. 比值关系导出对数双线性形式

假设对任意 $i,j,k$ 都存在某个函数 $F$ 使得

$$
F(w_i,w_j,\tilde w_k)=\frac{P_{ik}}{P_{jk}}.
$$

我们希望 $F$ 只依赖词向量之差 $w_i-w_j$ 与上下文向量 $\tilde w_k$，且把“向量差的内积”通过指数映射为比值。取

$$
F(w_i,w_j,\tilde w_k)=\exp\bigl((w_i-w_j)^\top\tilde w_k\bigr),
$$

则

$$
\frac{P_{ik}}{P_{jk}}
=\frac{\exp(w_i^\top\tilde w_k)}{\exp(w_j^\top\tilde w_k)}
=\exp\bigl((w_i-w_j)^\top\tilde w_k\bigr).
$$

取自然对数得到

$$
\log P_{ik}-\log P_{jk}
=(w_i-w_j)^\top\tilde w_k
=w_i^\top\tilde w_k-w_j^\top\tilde w_k.
$$

把 $j$ 固定、$i$ 变化，可以看出对每个上下文 $k$，量 $\log P_{ik}-w_i^\top\tilde w_k$ 与 $i$ 无关，记为 $c_k$；因此

$$
\log P_{ik}=w_i^\top\tilde w_k+c_k.
$$

利用 $P_{ik}=X_{ik}/X_i$，两边加 $\log X_i$ 得

$$
\log X_{ik}=w_i^\top\tilde w_k+\log X_i+c_k.
$$

行特定项 $\log X_i$ 可以由词偏置 $b_i$ 吸收，上下文特定项 $c_k$ 由 $\tilde b_k$ 吸收，于是得到模型

$$
\log X_{ik}\approx w_i^\top\tilde w_k+b_i+\tilde b_k.
$$

需要强调三点：

1. 这是**函数形式的动机推导**。若真实共现计数严格满足比值关系且比值只由上述内积决定，模型可以精确成立；现实数据有噪声、零计数、有限维度和窗口选择，故只能近似。
2. 偏置项不是装饰。对 $P_{ik}$ 取对数产生 $-\log X_i$，它依赖行而不依赖上下文；把行频率效应吸收到 $b_i$ 后，模型才可能同时拟合绝对计数水平与比值。训练中 $b_i,\tilde b_k$ 是自由参数，不会自动等于 $\log X_i$ 或 $c_k$；因此比值关系在拟合后只是近似成立，而不是硬约束。
3. 比值关系本身对 $w_i,w_j$ 的加性常数不敏感：给所有 $w_i$ 加同一向量、调整偏置，可能得到等价拟合；加上对称性和正则/初始化，才确定一个具体解。这也是为什么最终词向量的“含义”要以相对几何（余弦、近邻、线性关系）而非单个坐标来解释。

### 2. 为什么不是直接解方程，而是加权最小二乘

如果所有 $X_{ij}$ 都很大且精确满足模型，可以尝试直接解 $\log X_{ij}=w_i^\top\tilde w_j+b_i+\tilde b_j$。但真实矩阵有两个问题：

- **零与稀疏**：$X_{ij}=0$ 时 $\log X_{ij}$ 不存在；直接拟合会把大量未观测对当作强信号，或者需要额外的平滑/采样。
- **噪声异方差**：小计数的对数波动很大（例如 $X=1$ 与 $X=2$ 的 $\log$ 差约 0.69，但 $X=100$ 与 $X=101$ 几乎无差），高频计数相对稳定；如果对所有非零项等权最小二乘，少数高频项和大量稀有项的相对影响失衡。

权重函数 $f(X_{ij})=\min((X_{ij}/x_{\max})^\alpha,1)$ 的设计意图是：

- 对极小计数，$f(x)\approx(x/x_{\max})^\alpha$ 随 $x$ 下降，降低稀有对的噪声影响；
- 对极大计数，$f(x)$ 截断到 1，避免极高频对完全支配目标（高频词仍有较大权重，但不无限增长）；
- $f(0)=0$ 与“只对非零项求和”一致。

论文报告 $\alpha=3/4$、$x_{\max}=100$ 时效果较好，这是基于实验的选择；没有理论保证它对所有语料/任务最优。权重函数改变了目标的最优解与几何，调参时应把它当作模型的一部分，而不是固定的“预处理”。

### 3. 梯度与优化

记残差 $r_{ij}=\widehat y_{ij}-\log X_{ij}=w_i^\top\tilde w_j+b_i+\tilde b_j-\log X_{ij}$。对 $J=\sum_{X_{ij}>0}f(X_{ij})r_{ij}^2$ 求偏导：

$$
\begin{aligned}
\frac{\partial J}{\partial w_i}
&=2\sum_{j:\,X_{ij}>0}f(X_{ij})\,r_{ij}\,\tilde w_j,\\
\frac{\partial J}{\partial \tilde w_j}
&=2\sum_{i:\,X_{ij}>0}f(X_{ij})\,r_{ij}\,w_i,\\
\frac{\partial J}{\partial b_i}
&=2\sum_{j:\,X_{ij}>0}f(X_{ij})\,r_{ij},\\
\frac{\partial J}{\partial \tilde b_j}
&=2\sum_{i:\,X_{ij}>0}f(X_{ij})\,r_{ij}.
\end{aligned}
$$

由于 $X$ 通常稀疏，每个词只出现在部分上下文中，实际更新沿非零项进行。目标关于参数非凸（双线性项），存在局部极小与尺度对称性（例如把 $w_i$ 乘 $c$、$\tilde w_j$ 乘 $1/c$ 可能保持部分内积但影响偏置），初始化和优化影响解。原始 GloVe 使用 AdaGrad 对每个参数单独调整学习率，并可在共现矩阵非零项上做并行/异步更新（实现选项，需注意数据竞争与可复现性）（[Pennington et al. 2014](source:glove-2014)）；这与 word2vec 的在线采样 SGD 不同：GloVe 先构造全局计数矩阵，再反复遍历其非零项。

### 4. 与 PMI、SVD 及 SGNS 的关系

对非零计数，令联合概率 $P(i,j)=X_{ij}/X_{\text{tot}}$、边缘 $P(i)=X_i/X_{\text{tot}}$、$P(j)=X_j^{\text{col}}/X_{\text{tot}}$（注意这里用联合概率，区别于上文的条件概率 $P_{ij}=X_{ij}/X_i$），则 PMI 可写成

$$
\operatorname{PMI}(i,j)
=\log\frac{P(i,j)}{P(i)P(j)}
=\log X_{ij}-\log X_i-\log X_j^{\text{col}}+\log X_{\text{tot}}.
$$

GloVe 直接拟合 $\log X_{ij}$，用行/列偏置与权重处理频率和噪声；若忽略权重、偏置和截断，对 $\log X$ 做低秩分解与 PPMI+SVD 在目标上相关但不相同：PPMI 先做中心化式（减边缘、截断负值），再用 Frobenius 误差做 SVD；GloVe 用对数计数加偏置与 $f(X_{ij})$ 权重，且不截断负值（因为右端是 $\log X$，可以小于偏置预测）。Levy 与 Goldberg 的系统比较表明，超参数、加权和处理方式对“计数式 vs 预测式谁更好”有很大影响（[Levy & Goldberg 2015](source:levy-goldberg-2015)）；因此不能简单说“GloVe = PMI+SVD”或“GloVe 必然优于 SGNS”。三者都是利用共现统计的低维表示，但损失、加权和优化方式不同。

## 算法流程与复杂度

```text
输入: 分词语料 D, 词表 V, 上下文窗口 m, 可选距离权重,
      最小计数 min_count, 维度 d, 权重指数 α, 截断 x_max,
      学习率 η, epoch 数, 正则/初始化设置
1. 扫描 D 统计共现矩阵 X (稀疏存储); 按 min_count 剪枝并只保留 X_ij > 0
2. 初始化 W, W_tilde ∈ R^{V×d} (小随机数); b, b_tilde ∈ R^V
   初始化 AdaGrad 累积量 G_W, G_Wtilde, G_b, G_btilde = 0
3. for epoch = 1..epochs:
     对 X 的每个非零项 (i,j) (可打乱/分块/并行):
       y_hat = w_i · tilde_w_j + b_i + b_tilde_j
       r = y_hat - log X_ij
       f = min((X_ij / x_max)^α, 1)
       g = f * r
       计算梯度:
         grad_w = 2 g tilde_w_j; grad_tilde = 2 g w_i
         grad_b = 2 g; grad_btilde = 2 g
       AdaGrad 更新每个参数 θ:
         G_θ += grad_θ^2
         θ -= η * grad_θ / (sqrt(G_θ) + eps)
4. 输出最终词向量:
   若 X 对称: W_final = W + W_tilde (常见选择; 也可只用 W)
   否则按实现选择 W 或拼接/平均; 需要行归一化时再做 L2 归一化
```

**复杂度。** 计数阶段对每个 token 扫描最多 $2m$ 个偏移，时间为 $\mathcal O(Nm)$；稀疏共现矩阵内存为 $\mathcal O(\operatorname{nnz}(X))$。训练每个 epoch 遍历非零项，每项做一次 $d$ 维内积及参数更新，时间为 $\mathcal O(\operatorname{nnz}(X)d)$；若稠密存储则是 $\mathcal O(V^2d)$，因此在百万词表上通常不可接受，需要稀疏计数、剪枝或分块。参数与优化器状态为 $\mathcal O(Vd)$（输入/上下文两套向量与 AdaGrad 累积量）。与 word2vec 的在线训练相比，GloVe 的优势是显式利用全局统计、每个 epoch 可复用矩阵；代价是必须先构造并存储（可能很大的）计数矩阵，且对超参数 $x_{\max}$、$\alpha$ 与剪枝敏感。

## 手算示例：共现比值、向量拟合与加权损失

### 1. 计算比值与对数比值

沿用开头的计数：词 $i\in\{\text{ice},\text{steam}\}$，上下文 $k\in\{\text{solid},\text{gas},\text{water},\text{fashion}\}$，每行总计 220：

$$
X=\begin{array}{c|cccc}
 & \text{solid} & \text{gas} & \text{water} & \text{fashion}\\\hline
\text{ice}   & 100 & 10 & 100 & 10\\
\text{steam} & 10 & 100 & 100 & 10
\end{array}
$$

由 $P_{k\mid i}=X_{ik}/220$，得到比值：

- solid：$(100/220)/(10/220)=10$，$\ln 10\approx2.3026$；
- gas：$(10/220)/(100/220)=0.1$，$\ln0.1\approx-2.3026$；
- water：$(100/220)/(100/220)=1$，$\ln1=0$；
- fashion：$(10/220)/(10/220)=1$，$\ln1=0$。

取二维向量进行演示：令 $w_{\text{ice}}=(1,0)$、$w_{\text{steam}}=(0,1)$，则 $w_{\text{ice}}-w_{\text{steam}}=(1,-1)$。取

$$
\tilde w_{\text{solid}}=\binom{2.3026}{0},\quad
\tilde w_{\text{gas}}=\binom{0}{2.3026},\quad
\tilde w_{\text{water}}=\binom{1}{1},\quad
\tilde w_{\text{fashion}}=\binom{1}{1}.
$$

则 $(w_{\text{ice}}-w_{\text{steam}})^\top\tilde w_k$ 分别为 $2.3026,-2.3026,0,0$，正好等于四个对数比值。注意这里 water 与 fashion 的上下文向量可以相同（都正交于 $(1,-1)$），说明**比值只约束了与词差方向相关的分量**；绝对概率水平、其他词的相对关系以及偏置还需要更多数据和绝对计数来约束。实际 GloVe 用所有非零项与偏置联合拟合，不会只有这一个约束。

### 2. 加权损失与权重函数

取 $x_{\max}=100$、$\alpha=3/4$。计算几个权重：

$$
f(1)=\left(\frac{1}{100}\right)^{3/4}=10^{-1.5}\approx0.03162,\quad
f(10)=\left(\frac{10}{100}\right)^{3/4}=10^{-0.75}\approx0.17783,
$$

$$
f(100)=\min(1,1)=1,\qquad
f(1000)=\min\bigl(10^{3/4},1\bigr)=1.
$$

设某模型对若干对的预测 $\widehat y_{ij}$ 如下（仅为演示，不代表同一组真实参数）：

| $X_{ij}$ | $\log X_{ij}$ | 假设 $\widehat y_{ij}$ | 残差 $r$ | $f(X_{ij})$ | 加权损失 $f r^2$ |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 0.5 | 0.5 | 0.03162 | 0.03162 × 0.25 ≈ 0.0079 |
| 10 | 2.3026 | 2.0 | -0.3026 | 0.17783 | 0.17783 × 0.0916 ≈ 0.0163 |
| 100 | 4.6052 | 4.0 | -0.6052 | 1 | 0.3662 |
| 1000 | 6.9078 | 6.5 | -0.4078 | 1 | 0.1663 |

可以看到：尽管 $X=1$ 的残差（0.5）与 $X=100$ 的残差（-0.6052）量级相近，权重使其损失贡献从 0.25 降到约 0.0079；而 $X=100$ 的高频对贡献最大。这就是权重函数“压低稀有对噪声、保留高频稳定性”的作用，也说明损失尺度不是对数似然，不能直接与概率模型的负对数似然比较。

### 3. 一个参数梯度与一步更新

对 $(i,j)=(\text{ice},\text{solid})$，$X=100$、$\log X=4.6052$，假设当前 $\widehat y=4.0$、$f=1$，且上下文向量 $\tilde w_{\text{solid}}=(1,0)$。残差 $r=4.0-4.6052=-0.6052$，于是

$$
\frac{\partial J}{\partial w_{\text{ice}}}
=2 f r\,\tilde w_{\text{solid}}
=2\times(-0.6052)\binom{1}{0}
=\binom{-1.2104}{0}.
$$

若使用普通 SGD、学习率 $\eta=0.01$，则 $w_{\text{ice}}$ 的第一坐标沿负梯度方向增加 $0.0121$（因为梯度为负，梯度下降是减去负值）。若保持其他量不变，预测值从 4.0 增至约 4.0121，残差变为 $-0.5931$，该项损失从 $0.6052^2\approx0.3663$ 降到 $0.5931^2\approx0.3518$，验证了更新方向。真实 GloVe 对所有非零项同时更新并使用 AdaGrad，步长与各参数历史梯度有关。

**PMI 对照（可选检查）。** 若把上面的两行四列当作完整计数矩阵，总计数为 $440$，列和分别为 $110,110,200,20$。对 (ice, solid)，

$$
\operatorname{PMI}(\text{ice},\text{solid})
=\ln\frac{100/440}{(220/440)(110/440)}
=\ln\frac{100\times440}{220\times110}
=\ln\frac{20}{11}\approx0.5978.
$$

GloVe 拟合的是 $\log X_{ij}$（并带偏置），不是直接拟合 PMI；这个数值差异提醒我们不要混用两种目标。不过两者共享“用共现统计构造低维表示”的核心思想。

## 静态向量的局限与上下文表示的过渡

### 1. 静态词向量能做什么、不能做什么

GloVe、word2vec、fastText（在没有上下文编码器时）都为每个**词型**（word type）学习一个固定向量。这个向量是语料中所有出现上下文的加权平均压缩。它适合：

- 作为神经网络的输入嵌入层，提供共享的词汇语义初始化；
- 计算词级相似度、近邻、聚类与词义扩展；
- 在检索、推荐、低资源与需要快速查表的场景作为轻量基线；
- 为上下文模型提供底层的 token 嵌入（现代模型通常仍有静态嵌入表作为第一层）。

但静态向量有三个结构性局限：

1. **多义与同形异义**：bank 可以指河岸或银行，apple 可以指水果或公司，bat 可以指球棒或蝙蝠。静态向量只有一个位置，无法根据句子选择义项；语料中某义项频率更高时，该义项的上下文会主导向量，其他义项被稀释或混入。
2. **词性与句法角色**：record 作名词与动词、book 作名词与动词、run 的多种用法；静态向量没有句法上下文条件，无法区分同一个词形在不同句法位置的功能。窗口统计会把不同词性的上下文混合。
3. **组合、否定与指代**：“not good”与“good”共享大量词级上下文，静态向量没有位置或组合结构来翻转极性；“river bank”与“bank loan”需要相邻词和句法关系；静态词表也无法直接表示短语或跨词指代。

此外，静态向量会放大语料中的社会偏见：职业、性别、国籍等共现模式会进入几何结构；去偏方法可以缓解但不能保证消除。这些局限不是“训练不够久”能解决的，而是**表示单位是词型而非词例**造成的。

### 2. 上下文表示如何出现

**ELMo（2018）。** Peters 等人提出深度上下文词表示：先在大规模文本上训练双向语言模型（biLM），再对给定句子中的每个 token 抽取各层前向/后向隐状态，并按下游任务学习层组合权重。对第 $k$ 个 token，

$$
\mathbf{ELMo}_k^{\text{task}}
=\gamma^{\text{task}}\sum_{j=0}^{L}s_j^{\text{task}}\,\mathbf{h}_{k,j}^{LM},
$$

其中 $\mathbf{h}_{k,j}^{LM}$ 是第 $j$ 层的双向表示（通常拼接前向与后向状态），$s_j^{\text{task}}$ 是 softmax 归一化的层权重，$\gamma^{\text{task}}$ 是任务相关的缩放标量（[Peters et al. 2018](source:peters-2018-elmo)）。关键变化是：**同一个词在不同句子中会得到不同的向量**，因为隐状态是整个句子的函数；不同层还可以承载不同的句法/语义信息，由任务权重选择。ELMo 的预训练细节（biLM 结构、字符输入、训练目标）由 [token 表示](topic:core.token.repr) 等主题展开。

**BERT 与 Transformer 上下文编码。** Devlin 等人提出的 BERT 使用 Transformer 编码器与掩码语言模型（MLM）预训练，使每个位置的表示同时依赖左右上下文；输入通常经过 WordPiece 等子词分词（[Devlin et al. 2019](source:bert-2018)）。本单元不推导 MLM 目标或 Transformer 结构：相关内容分别在 [预训练目标](topic:core.pretrain.objective)（如 [掩码语言模型](unit:core.pretrain.objective.masked)）与 [注意力机制](topic:core.arch.attention)；分词算法见 [分词算法](topic:core.token.algorithms)。这里只需理解边界：**上下文表示把“词向量查表”变成“对句子做前向编码，每个 token 产生一个上下文化向量”**；下游任务可以用这些 token 向量做分类、标注、抽取或池化，而不再只有一个静态词型向量。

**静态与上下文的对照。**

| 维度 | 静态词向量（word2vec / GloVe / fastText） | 上下文表示（ELMo / BERT 类编码器） |
| --- | --- | --- |
| 表示单位 | 词型（word type）一个向量 | 每个 token 出现（token occurrence）一个向量 |
| 上下文作用 | 只在训练时通过窗口统计/预测影响向量；使用时无上下文 | 使用时对整句/长文编码，向量依赖周围 token |
| 多义性 | 一个词型混合所有义项，不能按句子选择 | 不同句子可产生不同向量；但仍不保证完全消歧 |
| 计算与存储 | 查表 $\mathcal O(d)$，存储 $V\times d$ | 前向编码 $\mathcal O(T^2d+Td^2)$（Transformer）等，随长度/模型增大 |
| 词表与 OOV | 未见词无向量，需子词/字符扩展（单元 5） | 仍需分词/子词或字节建模；表示依赖训练过的编码器 |
| 可解释性 | 向量/最近邻可直接分析 | 层、头、上下文交互复杂，需要探测与归因 |
| 典型用途 | 快速检索、特征、低资源基线、嵌入层输入 | 下游 NLP、问答、抽取、生成与检索重排 |
| 主要风险 | 多义、词性歧义、偏见固化 | 上下文窗口/分块、计算成本、偏差与“看似理解”的评估错觉 |

需要特别指出：**上下文表示并没有让静态向量消失**。现代上下文模型内部的第一层通常仍是 token 嵌入表（可看作静态词型/子词向量），上下文化发生在编码器层；因此 word2vec/GloVe/fastText 的几何、频率偏差和评估问题仍会传递进大模型。反过来，静态向量也不能通过简单“把 ELMo/BERT 各 token 向量平均”就变成动态表示：对多义词平均仍会混合义项，且上下文编码器对不同句子的输出需要按出现位置使用。

### 3. 边界：上下文表示属于哪些主题

本单元只讨论“静态向量为什么不够、ELMo/BERT 如何改变表示单位”的过渡。以下内容有明确归属，避免重复：

- ELMo 的 biLM 目标、层结构、字符卷积输入与具体下游实验 → [token 表示](topic:core.token.repr)（尤其 [分布语义与上下文表示](unit:core.token.repr.distributional) 与 [表示的局限](unit:core.token.repr.limitations)）；
- BERT 的 MLM/下一句预测目标、Transformer 架构、微调与提示 → [预训练目标](topic:core.pretrain.objective) 与 [注意力机制](topic:core.arch.attention)；
- 通用分布式表示理论、流形与叠加 → [机器学习中的表示](topic:fnd.ml.representation)；
- 词表示/子词与分词算法的边界 → [子词单元](unit:fnd.nlp.words.subword)、[分词算法](topic:core.token.algorithms)。

## 变体、比较与权衡

| 方法 | 使用的统计/信号 | 目标或损失 | 上下文依赖 | OOV 处理 | 优点 | 局限 |
| --- | --- | --- | --- | --- | --- | --- |
| PPMI+SVD | 全局共现 $C$、PMI | 对 PPMI 矩阵做 Frobenius 低秩近似 | 无（静态） | 未见词无行 | 可解释、无需梯度；强基线 | 稀疏、平滑/移位敏感；低秩重构可能负值 |
| SGNS | 局部窗口共现的正/负样本 | 二元 logistic 判别 | 无（静态） | 无 | 可流式、扩展性好；shifted PMI 视角 | 噪声/超参数敏感；无归一化概率 |
| GloVe | 全局共现 $X$ | 对数计数的加权最小二乘 | 无（静态） | 无 | 显式全局统计；训练可并行 | 需存矩阵；权重经验化；静态多义 |
| fastText | 字符 n-gram + 共现 | 子词 SGNS | 无（静态） | 字符 n-gram 可组合表示未见词 | 缓解 OOV/形态；多语言友好 | 哈希碰撞；顺序/形态不可解释；详见单元 5 |
| ELMo | 双向 LSTM 语言模型 | 任务加权层组合（预训练目标见 core） | 强（句子级） | 依赖字符/词表；细节见 core | 词例级表示、层可组合 | 计算/存储贵；上下文窗口；表示解释难 |
| BERT 类编码器 | Transformer 掩码/自监督预训练 | 预训练目标 + 微调/探测 | 强（整句/长文） | 子词 WordPiece 等（见 core.token） | 强大下游迁移；双向上下文 | 计算昂贵；偏差/评估复杂；不保证真语义 |

静态方法内部也不是同一件事：GloVe 用全局计数拟合对数计数，SGNS 用采样对做判别，PPMI+SVD 对变换后的共现矩阵做平方误差分解；它们的差异在损失函数、加权、中心化与优化方式，而不只是“计数 vs 预测”的标签。上下文模型也不是对静态方法的简单替代：它们通常共享静态嵌入层，并在更大规模、更长上下文和更复杂目标上训练。

## 成立条件、反例、误区与局限

1. **“GloVe 是概率生成模型，最大化共现似然。”** 错误。GloVe 优化的是加权最小二乘回归 $\sum f(X_{ij})(\widehat y_{ij}-\log X_{ij})^2$，没有对 $X_{ij}$ 的概率归一化，也没有观测似然项；把损失说成负对数似然或困惑度会误导模型比较。
2. **“共现比值公式意味着偏置可以精确吸收频率。”** 偏置是自由学习的，不是强制等于 $\log X_i$ 或上下文常数；比值关系是函数形式的动机，拟合误差、有限维度、稀疏/零计数与权重都会让比值只近似成立。$X_{ij}=0$ 的项不在目标中；直接拿小计数比值做解释会非常不稳定。
3. **“权重函数和 $\alpha=3/4,x_{\max}=100$ 来自理论最优。”** 否。它们是 Pennington 等人在实验中选择的经验配置；不同语料、语言、词频尺度与任务可能需要不同 $x_{\max},\alpha$，甚至其他权重。权重函数会改变向量的最优解与频率偏差，应视为模型设计而非中性预处理。
4. **“GloVe 与 PMI+SVD/SGNS 等价，或某一种一定更好。”** 三者目标不同：GloVe 拟合对数计数并带偏置/权重；PPMI+SVD 对截断后的 PMI 做 SVD；SGNS 是采样判别目标。Levy 与 Goldberg 表明超参数、上下文平滑、移位与加权会显著改变比较结果（[Levy & Goldberg 2015](source:levy-goldberg-2015)）；必须控制词表、预处理、评估协议再谈优劣。
5. **“静态词向量只是维度不够，调大维度就能表示多义。”** 多义不是维度不足，而是**一个词型只有一个向量**的结构限制；增大维度能容纳更多上下文模式，但不会根据当前句子选择义项。反例：bank 的河岸义与金融义在句子中需要不同向量；静态向量只能给出某个折中/主导义项，或把两个义项都编码进同一向量的混合方向。需要上下文依赖表示（以及合适的评估/探针）才能按词例变化。
6. **“上下文表示已经完全解决歧义与语义问题。”** 不成立。上下文模型能按句子改变向量，但仍可能混合义项、受分词与训练目标影响、继承语料偏见；上下文窗口/分块方式（如长文切分与池化）会改变表示；而且“向量不同”不等于“语义正确”。需要用词义消歧、探测任务、下游评估与偏差审计验证。上下文表示的成本也远高于查表。
7. **“静态向量已经过时，上下文模型不需要它。”** 错误。上下文模型内部通常保留静态 token 嵌入层；检索、低资源、快速基线与特征工程仍大量使用静态向量；fastText 的子词思想也进入现代模型。更准确的表述是分工：静态向量适合高效词型表示与底层嵌入，上下文表示适合需要句子/文档语境的任务。
8. **“ELMo/BERT 只是把 GloVe 目标换成了神经网络。”** 错误。ELMo 使用双向语言模型并做任务相关的层加权组合，BERT 使用掩码语言模型与 Transformer 自注意力；它们的目标函数、表示单位、训练数据与推理成本都不同。本单元只讲过渡，具体目标与架构请分别见 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)。

## 前沿与开放问题

静态向量的数学已经相对稳定，但“上下文如何编码、如何池化、如何评估”仍在快速发展。以下为核验来源中的 2024 年以后代表工作，均注明证据性质：

- **长上下文嵌入的分块与池化。** 2024 年预印本 [Günther et al. 2024](source:late-chunking-2024)（Late Chunking）提出先用长上下文嵌入模型编码完整文本，再对分块做池化，以保留跨块上下文。它针对的是检索中的文档分块表示：传统“先分块再编码”会丢失跨块依赖，而“先编码再池化”可能改善分块向量。该工作为预印本，具体任务、模型与池化细节应以原文为准；它与本单元的关系是：上下文表示的池化/分块选择，和静态词向量的窗口选择一样，都是表示定义的一部分。
- **检索系统中的上下文前缀。** 2024 年 Anthropic 的工程博客 [Anthropic 2024](source:anthropic-contextual-retrieval) 介绍 Contextual Retrieval：在分块前生成上下文前缀，并比较 BM25 与向量检索的混合方案。这是工程博客而非同行评议论文，不能当作普适结论；但它具体展示了“上下文信息放在哪里（编码前还是编码后）”对检索表示的影响，与静态词向量/上下文表示的边界直接相关。
- **可解释特征与多义叠加。** 2024 年工程博客 [Templeton et al. 2024](source:monosemanticity-2024) 报告用稀疏字典学习从 Claude 3 Sonnet 激活中提取可解释特征，讨论多义方向与叠加。需要注意其研究对象是 Transformer 激活而非词向量，且方法学存在争议；但它延续了“方向和特征是否对应清晰语义”的开放问题，说明静态向量的多义局限在上下文模型中以另一种形式出现。

开放问题包括：静态词向量在检索/低资源/可解释场景中应与上下文表示如何分工；上下文表示的最优上下文长度、层选择与池化策略是什么；如何区分“上下文化带来的真实语义改善”与“记住更大规模语料”；如何评估多语言/形态丰富语言下的上下文表示；以及如何让上下文表示既高效又可审计。进一步阅读可进入 [token 表示](topic:core.token.repr)、[预训练目标](topic:core.pretrain.objective) 与 [机器学习中的表示](topic:fnd.ml.representation)。

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="static-ctx-title static-ctx-desc" xmlns="http://www.w3.org/2000/svg">
<title id="static-ctx-title">静态词向量与上下文表示的对比</title>
<desc id="static-ctx-desc">左侧显示静态词向量：词表查表，每个词型（如 bank、apple）只有一个固定向量，两个不同句子共享同一个向量。右侧显示上下文编码器：句子经过编码器，每个 token 位置产生依赖上下文的向量，同一个词 bank 在河岸和银行两个句子中可得到不同表示。下方标注静态向量仍可作为编码器输入嵌入层。</desc>
<defs><marker id="s-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="20" y="25" width="280" height="180" rx="10" fill="#eef6f4" stroke="#057465"/>
<text x="160" y="47" text-anchor="middle" font-size="14">静态词向量：词型 → 一个向量</text>
<rect x="45" y="70" width="95" height="38" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="92" y="94" text-anchor="middle">bank → e_bank</text>
<rect x="45" y="125" width="95" height="38" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="92" y="149" text-anchor="middle">apple → e_apple</text>
<text x="160" y="110" text-anchor="middle">两个句子共享同一向量</text>
<text x="160" y="132" text-anchor="middle">多义词被平均/混合</text>
<text x="160" y="154" text-anchor="middle">查表 O(d)，静态</text>
<rect x="340" y="25" width="360" height="180" rx="10" fill="#f4eef8" stroke="#7b5ea7"/>
<text x="520" y="47" text-anchor="middle" font-size="14">上下文编码器：句子 → 每个 token 一个向量</text>
<text x="360" y="80">句子1: the bank by the river</text>
<text x="360" y="104">句子2: a bank loan approved</text>
<rect x="360" y="120" width="315" height="62" rx="6" fill="#ffffff" stroke="#8aa0b3"/>
<text x="517" y="141" text-anchor="middle">编码器（ELMo / BERT 类）→ h₁(t), h₂(t), …</text>
<text x="517" y="162" text-anchor="middle">同一词型 bank 在不同句子可得到不同向量</text>
<text x="517" y="180" text-anchor="middle">依赖上下文窗口，前向计算更贵</text>
<text x="160" y="230" text-anchor="middle">静态向量仍常作为上下文模型的输入嵌入层</text>
</g>
</svg>
<figcaption>

图 1：从静态词向量到上下文表示。左图是一个词型对应一个查找向量；右图是编码器对每个 token 位置产生依赖上下文的表示。二者不是简单替代关系：现代编码器通常仍保留静态 token 嵌入作为输入层。

</figcaption>
</figure>

## 自测与面试追问

1. **计算题**：在正文的 ice/steam 计数表中，计算 solid、gas、water、fashion 四个上下文对 ice/steam 的概率比值；哪个上下文最能把 ice 与 steam 区分开？  
   *答案要点*：solid 为 10，gas 为 0.1，water 与 fashion 均为 1；solid/gas 最能区分，water/fashion 对两者无区分；比值的稳定性依赖计数规模。
2. **推导题**：从比值关系 $\exp((w_i-w_j)^\top\tilde w_k)=P_{ik}/P_{jk}$ 出发，说明为什么可以写成 $\log X_{ik}\approx w_i^\top\tilde w_k+b_i+\tilde b_k$，偏置分别吸收什么，以及该推导的近似条件。  
   *答案要点*：取对数得 $\log P_{ik}=w_i^\top\tilde w_k+c_k$；用 $\log X_{ik}=\log P_{ik}+\log X_i$ 得行项 $\log X_i$ 与上下文项 $c_k$；用 $b_i,\tilde b_k$ 吸收；成立需比值关系对所有 $i,j,k$ 近似成立、忽略有限维度/稀疏/噪声/权重，偏置自由学习因而只是近似。
3. **计算题**：$x_{\max}=100,\alpha=3/4$ 时，$X=1$ 与 $X=100$ 的权重分别是多少？若同一残差 $r=0.5$，两者对损失的贡献相差多少倍？  
   *答案要点*：$f(1)=10^{-1.5}\approx0.03162$，$f(100)=1$；贡献分别为 $0.03162\times0.25\approx0.0079$ 与 $0.25$，相差约 $1/0.03162\approx31.6$ 倍。
4. **概念题**：为什么静态词向量无法彻底处理多义？ELMo/BERT 做了什么改变，又留下了哪些问题？  
   *答案要点*：静态向量是词型级查表，一个词只有一个向量，多个义项/词性被混合；ELMo 用双向 LM 各层隐状态加权、BERT 用 Transformer 编码器，使每个 token 的向量依赖句子上下文；但仍可能混义、受分词/窗口/训练目标与偏见影响，计算更贵、解释更难，“向量不同”不等于“语义正确”。
5. **设计/边界题**：你需要为一个低成本关键词扩展系统选词表示，同时公司又要做句子级问答与实体消歧。如何选用静态向量与上下文表示？请说明边界与迁移风险。  
   *答案要点*：关键词扩展可用 fastText/GloVe/word2vec 等静态向量查表与近邻，成本低、可解释，注意多义与偏差；句子级问答/消歧可用 ELMo/BERT 类上下文编码器，注意计算、分块/窗口、子词与评估；静态向量可作为上下文模型输入嵌入层，但平均上下文向量不能当作高质量静态词义；两者共享数据与偏见风险，需分别评估并保留基线。

## 参考资料与覆盖检查

- Pennington, Socher & Manning, *GloVe: Global Vectors for Word Representation*（EMNLP 2014）——共现概率比值、对数双线性模型、加权最小二乘与 $\alpha=3/4,x_{\max}=100$（[glove-2014](source:glove-2014)）。
- Peters et al., *Deep contextualized word representations*（NAACL 2018）——ELMo 深层上下文词表示与任务相关层加权（[peters-2018-elmo](source:peters-2018-elmo)）。
- Devlin et al., *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*（NAACL 2019）——上下文 Transformer 表示与掩码预训练背景，本单元只作过渡（[bert-2018](source:bert-2018)）。
- Levy & Goldberg, *Improving Distributional Similarity with Lessons Learned from Word Embeddings*（TACL 2015）——计数式与预测式/PMI 方法的系统比较与超参数分析（[levy-goldberg-2015](source:levy-goldberg-2015)）。
- Günther et al., *Late Chunking: Contextual Chunk Embeddings Using Long-Context Embedding Models*（arXiv 2024，预印本）——长上下文嵌入的分块与池化（[late-chunking-2024](source:late-chunking-2024)）。

**覆盖检查。** 本单元覆盖知识数据的五个要点：① 共现概率比值及其对数线性建模——见“先修与直觉”“推导 1”与手算比值表；② 加权最小二乘目标与高频词权重截断——见“严格定义”“推导 2–3”、权重表与手算损失；③ 静态向量的多义、词性歧义局限——见“静态向量的局限”第 1 小节与误区第 5 条；④ ELMo 等上下文表示的出现与静态/动态边界——见“上下文表示如何出现”、对照表、SVG 图与边界说明；⑤ 上下文预训练目标细节见 [token 表示](topic:core.token.repr) 与 [预训练目标](topic:core.pretrain.objective)——已在“边界”与误区第 8 条明确交接。与 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi) 的边界是 PMI/PPMI/SVD；与 [负采样](unit:fnd.nlp.words.negative-sampling) 的边界是 NEG/NCE 与 shifted PMI；与 [子词](unit:fnd.nlp.words.subword) 的边界是 OOV/形态表示；本单元只讲 GloVe 与静态→上下文过渡。复核日期 2026-12-23。
