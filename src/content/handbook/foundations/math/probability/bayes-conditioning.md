---
uid: fnd.math.probability.bayes-conditioning
kind: unit
title: 条件概率、贝叶斯定理与推断
description: 从条件概率、乘法法则与全概率公式出发推导贝叶斯定理，系统写出 Beta、Dirichlet、正态与 Gamma 共轭对的超参数更新、边缘化与预测积分，并划清与贝叶斯计算主题的边界。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

一次医学筛查的灵敏度是 99%，你检测呈阳性，是否意味着患病概率 99%？答案取决于患病率：当患病率只有 1%、假阳性率 5% 时，阳性者真正患病的概率只有 $1/6$。同样，训练一个分类器时，参数本身并不“确定”；看到 10 次抛硬币有 7 次正面，我们应该把下一次正面概率报成 0.7，还是结合先验认为它更可能是 0.6？**条件概率与贝叶斯定理回答的正是“已知证据后，如何一致地更新对事件或参数的信念”**。它是隐变量模型、图模型、贝叶斯学习与不确定性量化的共同数学规则；后来出现的 MCMC、变分推断只是计算后验的算法工具，而非另一套概率规则。

本单元结束时，你应能：

- 由条件概率定义推出乘法法则、全概率公式与贝叶斯定理，并在“患病率—灵敏度—特异度”一类问题中正确使用；
- 写出先验、似然、边缘似然（证据）与后验的分解，理解每个因子的角色与量纲；
- 推导 Beta–Bernoulli、Dirichlet–类别、正态–正态、Gamma–泊松四类共轭先验的超参数更新；
- 用边缘化写出预测分布，并区分“联合分布积分”“后验预测积分”和“证据积分”；
- 识别基准率谬误、检察官谬误、把似然当参数概率等常见错误，并知道共轭只是计算便利。

先修是 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 中的联合/条件分布、独立与 Beta、Dirichlet、正态、Gamma 分布，以及 [微积分与最优化基础](topic:fnd.math.calculus) 中的积分与指数函数。本单元属于 [概率论与统计推断](topic:fnd.math.probability) 模块；若关心用采样或优化计算复杂后验，请转到 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。

## 先修与直觉

把条件概率想成“在筛选后的样本里重新归一化”：已知 $B$ 发生后，世界只剩 $B$ 内部，原来 $A$ 在 $B$ 里的质量除以 $B$ 的总质量就是 $\mathbb{P}(A\mid B)$。贝叶斯定理则是把同一个联合概率 $\mathbb{P}(A\cap B)$ 用两种顺序分解：先 $B$ 后 $A$，或先 $A$ 后 $B$。因此“后验 ∝ 似然 × 先验”不是额外公设，而是乘法法则的代数结果；分母是先验在各可能性下产生当前证据的平均概率，起归一化作用。

这个直觉的边界有三处：第一，公式需要 $\mathbb{P}(B)>0$，连续情形要用条件密度或正则条件分布；第二，先验不是“凭空捏造”，它显式表达建模者的初始信息，必须可检验、可做敏感性分析；第三，后验只反映当前模型内的不确定性——如果似然写错（如假设独立而同一样本相关），再精确的更新也会得出错误结论。

## 定义、符号与假设

**条件概率与三条基本规则。** 对事件 $A,B$ 且 $\mathbb{P}(B)>0$，定义

$$
\mathbb{P}(A\mid B)=\frac{\mathbb{P}(A\cap B)}{\mathbb{P}(B)}.
$$

由此立即得到：

1. **乘法法则**：$\mathbb{P}(A\cap B)=\mathbb{P}(A\mid B)\mathbb{P}(B)=\mathbb{P}(B\mid A)\mathbb{P}(A)$，链条式法则可推广到多个事件。
2. **全概率公式**：若 $\{B_1,\dots,B_m\}$ 是样本空间的一个划分（两两不交、并为全集）且 $\mathbb{P}(B_i)>0$，则

$$
\mathbb{P}(A)=\sum_{i=1}^m \mathbb{P}(A\mid B_i)\mathbb{P}(B_i),
$$

3. **贝叶斯定理**：在同一划分下，

$$
\mathbb{P}(B_j\mid A)=\frac{\mathbb{P}(A\mid B_j)\mathbb{P}(B_j)}{\sum_{i=1}^m \mathbb{P}(A\mid B_i)\mathbb{P}(B_i)},
\qquad \text{要求 }\mathbb{P}(A)>0.
$$

**参数视角的贝叶斯分解。** 设未知参数或隐变量 $\theta$ 有先验 $p(\theta)$，数据 $D$ 的条件分布为 $p(D\mid\theta)$。把 $\theta$ 视为随机变量、$D$ 视为已观测固定值：

$$
\underbrace{p(\theta\mid D)}_{\text{后验}}
=\frac{p(D\mid\theta)\,p(\theta)}{p(D)},
\qquad
\underbrace{p(D)}_{\text{证据/边缘似然}}=\int p(D\mid\theta)\,p(\theta)\,d\theta .
$$

其中 $p(D\mid\theta)$ 作为 $\theta$ 的函数称似然（likelihood），关于 $\theta$ 一般不归一化；若 $D=(x_1,\dots,x_n)$ 且给定 $\theta$ 条件独立，则 $p(D\mid\theta)=\prod_{i=1}^n p(x_i\mid\theta)$。新样本 $x_{\text{new}}$ 的预测分布为

$$
p(x_{\text{new}}\mid D)
=\int p(x_{\text{new}}\mid\theta)\,p(\theta\mid D)\,d\theta
=\frac{\int p(x_{\text{new}}\mid\theta)p(D\mid\theta)p(\theta)\,d\theta}{p(D)} .
$$

**边缘化与隐变量。** 若数据生成依赖隐变量 $z$，观测似然需对 $z$ 求和或积分：$p(D\mid\theta)=\sum_z p(D,z\mid\theta)$（连续时换积分）。边缘化积掉隐变量得到观测似然，预测积分则积掉参数得到新观测分布；二者都存在时需同时积分。

**独立与条件独立。** 独立指 $\mathbb{P}(A\cap B)=\mathbb{P}(A)\mathbb{P}(B)$；给定 $C$ 条件独立指 $\mathbb{P}(A\cap B\mid C)=\mathbb{P}(A\mid C)\mathbb{P}(B\mid C)$。两者互不蕴含，反例见后文。

**共轭先验。** 若先验 $p(\theta)$ 与似然相乘并归一化后，后验仍属于同一参数化分布族、只是超参数变化，则称该先验族为似然的共轭先验族。它只是代数封闭性，让后验有闭式更新，不表示先验“正确”。

**假设与边界。** 默认积分存在、先验正常（proper，积分为 1）；只讲概率规则、共轭更新与预测/边缘化积分，证据最大化、层次贝叶斯、变分推断与 MCMC 见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，估计性质见 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)。

## 推导：贝叶斯定理、共轭更新与预测积分

### 1. 贝叶斯定理与序贯更新

由 $\mathbb{P}(B_j\cap A)=\mathbb{P}(B_j\mid A)\mathbb{P}(A)=\mathbb{P}(A\mid B_j)\mathbb{P}(B_j)$ 并用全概率公式展开 $\mathbb{P}(A)$ 即得贝叶斯定理。参数版本同理：$p(\theta\mid D)p(D)=p(D\mid\theta)p(\theta)$，对 $\theta$ 积分得 $p(D)=\int p(D\mid\theta)p(\theta)d\theta$，代回即得。

序贯更新可由乘法法则直接证明：先 $D_1$ 后 $D_2$ 时 $p(\theta\mid D_1,D_2)=\frac{p(D_2\mid\theta,D_1)p(\theta\mid D_1)}{p(D_2\mid D_1)}\propto p(D_2\mid\theta,D_1)p(\theta\mid D_1)$。若给定 $\theta$ 下样本条件独立，则 $p(D_2\mid\theta,D_1)=p(D_2\mid\theta)$，序贯更新与一次性使用 $D_1\cup D_2$ 等价：后验可流式计算，样本顺序在条件独立似然下不影响结果（可交换性）。注意：**仅依赖已观测数据、不依赖 $\theta$ 的停止规则不改变后验**（给定观测序列后停止事件是确定性事件，似然原理）；但频率派的置信区间与显著性检验对可选停止敏感，若停止规则依赖参数或只报告显著结果，则必须把选择机制纳入模型。

### 2. Beta–Bernoulli 共轭

设 $\theta\sim\operatorname{Beta}(\alpha,\beta)$，密度为 $\frac{1}{B(\alpha,\beta)}\theta^{\alpha-1}(1-\theta)^{\beta-1}$；观测 $n$ 次独立伯努利试验成功 $s$ 次，似然为 $p(D\mid\theta)=\theta^{s}(1-\theta)^{n-s}$。相乘得

$$
p(\theta\mid D)
\propto \theta^{\alpha+s-1}(1-\theta)^{\beta+n-s-1},
$$

这正是 $\operatorname{Beta}(\alpha+s,\beta+n-s)$ 的核，因此

$$
\theta\mid D\sim\operatorname{Beta}(\alpha+s,\ \beta+n-s).
$$

对应证据为

$$
p(D)=\int_0^1 \theta^s(1-\theta)^{n-s}\frac{\theta^{\alpha-1}(1-\theta)^{\beta-1}}{B(\alpha,\beta)}d\theta
=\frac{B(\alpha+s,\beta+n-s)}{B(\alpha,\beta)} .
$$

后验预测分布可由积分直接得到：

$$
\mathbb{P}(x_{\text{new}}=1\mid D)
=\int_0^1 \theta\,p(\theta\mid D)\,d\theta
=\frac{\alpha+s}{\alpha+\beta+n}.
$$

先验可解释为“伪计数”：$\operatorname{Beta}(\alpha,\beta)$ 相当于额外看过 $\alpha-1$ 次成功与 $\beta-1$ 次失败；先验强度 $\alpha+\beta$ 越大，后验越被拉向先验均值 $\alpha/(\alpha+\beta)$。

### 3. Dirichlet–类别、正态–正态与 Gamma–泊松

**Dirichlet–类别。** 设一次类别观测 $x\in\{1,\dots,K\}$，$\theta\in\Delta^{K-1}$，先验 $\theta\sim\operatorname{Dirichlet}(\alpha)$，密度 $\propto\prod_k \theta_k^{\alpha_k-1}$。若第 $k$ 类出现 $N_k$ 次，似然为 $\prod_k\theta_k^{N_k}$，故 $\theta\mid D\sim\operatorname{Dirichlet}(\alpha+N)$，预测概率 $\mathbb{P}(x_{\text{new}}=k\mid D)=(\alpha_k+N_k)/(\alpha_0+n)$，其中 $\alpha_0=\sum_k\alpha_k$。这是 Beta–Bernoulli 的多类别推广；由于 $\sum_k\theta_k=1$，Dirichlet 协方差矩阵奇异。

**正态–正态（方差已知）。** 设 $x_i\mid\theta\sim N(\theta,\sigma^2)$ 独立，$\sigma^2$ 已知，先验 $\theta\sim N(\mu_0,\tau^2)$。记精度 $\lambda_0=\tau^{-2}$、$\lambda_n=\lambda_0+n/\sigma^2$。先验与似然相乘并对 $\theta$ 配方：

$$
p(\theta\mid D)\propto
\exp\!\Big[-\frac12\Big(\lambda_0(\theta-\mu_0)^2
+\frac{1}{\sigma^2}\sum_{i=1}^n(x_i-\theta)^2\Big)\Big]
\propto
\exp\!\Big[-\frac{\lambda_n}{2}(\theta-\mu_n)^2\Big],
$$

其中

$$
\mu_n=\frac{\lambda_0\mu_0+(n/\sigma^2)\bar x}{\lambda_0+n/\sigma^2},
\qquad
\frac{1}{\tau_n^2}=\frac{1}{\tau^2}+\frac{n}{\sigma^2},
\qquad
\theta\mid D\sim N(\mu_n,\tau_n^2).
$$

后验均值是先验均值与样本均值的精度加权平均；精度相加、方差减小。$n$ 越大先验权重越小；$\tau\to\infty$ 时后验退化为 $\bar x$ 与 $\sigma^2/n$。

**Gamma–泊松。** 设 $x_i\mid\theta\sim\operatorname{Poisson}(\theta)$ 独立，先验 $\theta\sim\operatorname{Gamma}(\alpha,\beta)$（率参数 $\beta$）。对 $S=\sum_i x_i$，似然 $\propto e^{-n\theta}\theta^S$，故 $\theta\mid D\sim\operatorname{Gamma}(\alpha+S,\beta+n)$。

新观测的预测分布是负二项分布：把 $\operatorname{Gamma}(\alpha+S,\beta+n)$ 后验代入 $\int e^{-\theta}\theta^k/k!\,p(\theta\mid D)d\theta$，得 $\mathbb{P}(x_{\text{new}}=k\mid D)=\frac{\Gamma(\alpha+S+k)}{k!\,\Gamma(\alpha+S)}\frac{(\beta+n)^{\alpha+S}}{(\beta+n+1)^{\alpha+S+k}}$。

## 算法流程与复杂度

共轭更新的计算代价极低：每来一个样本只需更新若干超参数。下面给出流式 Beta–Bernoulli 更新与预测的流程；Dirichlet 版本把标量计数换成向量计数即可。

```text
输入: 先验超参数 (α, β)，样本流 x_1, x_2, ...
初始化: α ← α_0, β ← β_0
对每个样本 x_i ∈ {0, 1}:
  1. 若 x_i = 1: α ← α + 1
     否则:       β ← β + 1
  2. 记录后验均值 α/(α+β)
  3. 对新样本预测: p ← α/(α+β)
  4. 如需更新证据: log p(D) 累加 log p(x_i | D_{i-1})
输出: 最终后验 Beta(α, β)、预测概率、对数证据
```

单步时间 $O(1)$、额外空间 $O(1)$，处理 $n$ 个样本总计 $O(n)$。一般数值积分在 $d$ 维参数上代价随 $d$ 指数增长（网格 $O(m^d)$），高维后验需 MCMC、变分推断或拉普拉斯近似，见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。实现时在对数空间用 $\log\sum\exp$ 归一并累加对数证据，避免下溢。

## 手算示例

### 例 1：医学筛查与基准率

设患病率 $\mathbb{P}(D)=0.01$，灵敏度 $\mathbb{P}(+\mid D)=0.99$，假阳性率 $\mathbb{P}(+\mid\neg D)=0.05$。则

$$
\mathbb{P}(+\mid D)\mathbb{P}(D)=0.99\times0.01=0.0099,
$$

$$
\mathbb{P}(+\mid\neg D)\mathbb{P}(\neg D)=0.05\times0.99=0.0495,
$$

$$
\mathbb{P}(D\mid +)=\frac{0.0099}{0.0099+0.0495}
=\frac{0.0099}{0.0594}=\frac16\approx0.1667.
$$

用赔率看：先验赔率 $1/99$，似然比 $0.99/0.05=19.8$，后验赔率 $0.2=1/5$，故后验概率 $1/6$。阳性把风险从 1% 提高到约 16.7%，但远不是 99%——忽略基准率就会犯“检察官谬误”。

### 例 2：Beta–Bernoulli 的完整更新

设先验 $\theta\sim\operatorname{Beta}(2,3)$，先验均值 $2/5=0.4$，先验强度 $5$。观测 $n=10$ 次，其中 $s=7$ 次成功。则后验

$$
\theta\mid D\sim\operatorname{Beta}(2+7,\ 3+3)=\operatorname{Beta}(9,6),
$$

后验均值 $9/15=0.6$，后验众数（$\alpha,\beta>1$）为 $(9-1)/(15-2)=8/13\approx0.6154$；只看数据的 MLE 是 $0.7$，先验把估计向 0.4 拉了一些。下一次成功概率的预测为

$$
\mathbb{P}(x_{\text{new}}=1\mid D)=\frac{9}{15}=0.6,
$$

而前 10 次数据下 $\operatorname{Beta}(2,3)$ 先验的证据为

$$
p(D)=\frac{B(9,6)}{B(2,3)}.
$$

数值校验：$B(2,3)=\frac{1!\,2!}{4!}=\frac1{12}$，$B(9,6)=\frac{8!\,5!}{14!}\approx5.55\times10^{-5}$，故固定顺序序列的 $p(D)=B(9,6)/B(2,3)\approx6.66\times10^{-4}$；若只记 7 次成功而忽略顺序，再乘 $\binom{10}{7}=120$ 得约 $0.080$。

### 例 3：正态–正态的精度加权

设先验 $\theta\sim N(2,1)$（$\mu_0=2,\tau^2=1$），观测 $n=4$ 个样本来自 $N(\theta,\sigma^2)$ 且 $\sigma^2=1$，样本均值 $\bar x=3$。先验精度 $\lambda_0=1$，数据精度 $n/\sigma^2=4$，故

$$
\lambda_n=1+4=5,\qquad
\mu_n=\frac{1\cdot2+4\cdot3}{5}=\frac{14}{5}=2.8,
\qquad
\tau_n^2=\frac15=0.2.
$$

后验 $N(2.8,0.2)$ 位于先验均值 2 与样本均值 3 之间，离数据更近（权重 $4:1$），标准差约 $0.447$。

### 例 4：Dirichlet–类别与 Gamma–泊松

- **Dirichlet–类别**：先验 $\operatorname{Dirichlet}(1,1,1)$，观测计数 $N=(2,1,0)$，$n=3$，后验 $\operatorname{Dirichlet}(3,2,1)$，$\alpha_0'=6$，预测概率为 $(1/2,1/3,1/6)$。
- **Gamma–泊松**：先验 $\operatorname{Gamma}(2,1)$，观测 $(0,2,1,1)$ 得 $S=4,n=4$，后验 $\operatorname{Gamma}(6,5)$，均值 $6/5=1.2$；新观测为 0 的预测概率为 $(5/6)^6\approx0.3349$。

## 变体、比较与权衡

**常见共轭对。**

| 似然/模型 | 共轭先验 | 后验超参数更新 | 预测分布/备注 |
| --- | --- | --- | --- |
| Bernoulli / Binomial，成功 $s$、试验 $n$ | $\operatorname{Beta}(\alpha,\beta)$ | $\operatorname{Beta}(\alpha+s,\beta+n-s)$ | Beta-binomial，预测 $(\alpha+s)/(\alpha+\beta+n)$ |
| Categorical，计数 $N_k$ | $\operatorname{Dirichlet}(\alpha)$ | $\operatorname{Dirichlet}(\alpha+N)$ | Dirichlet-multinomial，预测 $(\alpha_k+N_k)/(\alpha_0+n)$ |
| Normal，方差 $\sigma^2$ 已知，均值 $\theta$ | $N(\mu_0,\tau_0^2)$ | 精度 $\tau_n^{-2}=\tau_0^{-2}+n/\sigma^2$，均值精度加权 | 预测 $N(\mu_n,\sigma^2+\tau_n^2)$ |
| Poisson，计数和 $S$、样本数 $n$ | $\operatorname{Gamma}(\alpha,\beta)$（$\beta$ 为率） | $\operatorname{Gamma}(\alpha+S,\beta+n)$ | 负二项预测 |
| 指数族，充分统计量和 $S$ | $\propto e^{a^\top\eta-\tau A(\eta)}$ | $a+S,\ \tau+n$ | 统一规则；需满足最小参数化 |

**先验类型与代价。**

| 先验策略 | 例子 | 优点 | 风险/适用条件 |
| --- | --- | --- | --- |
| 共轭弱信息先验 | Beta(1,1)、Dirichlet(1,…,1) | 闭式更新、易解释伪计数 | 并非“无信息”；单形/参数组合可能仍偏向边界或均匀 |
| 信息先验 | Beta(8,2)、N(0,0.1²) | 小样本时可注入领域知识 | 先验弱识别时主导后验；需做敏感性分析 |
| 分层/数据依赖先验 | 超参数再由数据估计 | 自动适应尺度 | 超参数估计与后验不确定性纠缠，计算与理论更复杂（见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)） |
| 反常先验 | 平坦 $p(\theta)\propto1$ | 形式简单、可作为参考 | 积分不正则；后验可能不成立，需检查可积性 |

**贝叶斯与频率派的分工。** 贝叶斯把参数视为随机变量，用后验分布表达不确定性并输出后验均值/众数、可信区间与预测分布；频率派把参数视为固定常数，用重复抽样下估计量的分布、标准误与置信区间覆盖率评估不确定性。二者不是谁更真实，而是对“不确定性”的定义不同；频率派估计性质在 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation) 展开，评估中的误差棒与检验见 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 误区、反例与局限

1. **基准率谬误（忽略先验）**：只把灵敏度 99% 当作 $\mathbb{P}(D\mid +)$，忽略患病率与假阳性率；例 1 表明正确值为 $1/6$。稀有事件检测与检索命中率同样需同时看先验与似然比。
2. **检察官谬误（逆概率混淆）**：把 $\mathbb{P}(\text{证据}\mid\text{无罪})$ 当作 $\mathbb{P}(\text{无罪}\mid\text{证据})$。二者关系由贝叶斯定理和先验决定，不能互换。
3. **把似然当作参数的概率**：$p(D\mid\theta)$ 关于 $\theta$ 不是密度，积分一般不为 1；只有乘先验并归一化后才成为后验。MLE 不是“最可能的参数”，MAP 才是后验众数。
4. **把条件独立当作独立**：$X,Y$ 独立公平硬币、$Z=X\oplus Y$ 时，$X,Y$ 边缘独立但给定 $Z$ 后条件依赖；令 $X=Y=Z$（$Z$ 为硬币）时给定 $Z$ 条件独立但边缘完全相关。朴素贝叶斯的条件独立假设通常只是近似。
5. **共轭=正确**：共轭性只是让计算封闭。真实数据若有重尾、离群点或多峰后验，选择一个方便的 Beta/正态共轭先验可能给出误导性的窄后验；此时需要更灵活的似然（如 Student-t）或数值方法，并比较先验敏感性。
6. **反常先验的合法性问题**：$p(\theta)\propto1$ 在无界区间上积分无穷，不是概率分布；即使形式后验归一化，也可能因尺度变换而改变结论（例如方差参数用 $\sigma$ 还是 $\sigma^2$）。使用反常先验前必须检查后验是否正常、结论是否对该选择敏感。
7. **序贯更新与停止规则**：仅依赖已观测数据、不依赖 $\theta$ 的停止规则不改变似然，因此也不改变贝叶斯后验（似然原理）；但频率派的置信区间覆盖率与显著性检验对“持续偷看数据”的可选停止非常敏感，会夸大假阳性。若停止或纳入规则依赖参数、只报告显著结果，或数据生成机制本身被选择扭曲，才需要把选择机制显式写入模型；贝叶斯更新不替代实验设计与频率派误差控制。

## 前沿与开放问题

- **PAC-Bayes 与先验/后验的泛化控制**。PAC-Bayes 用 $\mathrm{KL}(Q\|P)$（$P$ 为先验、$Q$ 为后验或数据依赖的后验）给出泛化界，2024 年综述梳理了紧致界、数据依赖先验与矩方法（[Alquier 2024](source:alquier-2024-pacbayes)，期刊综述）。$Q$ 不必是严格贝叶斯后验，如何兼顾贝叶斯更新与非空洞界仍是开放问题。
- **大模型裁判的紧致贝叶斯证书**。2026 年预印本把 PAC-Bayes 界用于 LLM 裁判并通过压缩界得到更紧保证（[Lamb et al. 2026](source:lamb-2026-pacbayes-llm-judges)，预印本）；证据、层次模型与变分/MCMC 后验计算见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)。

## 自测与面试追问

1. **概念题**：写出贝叶斯定理的离散形式，并解释分母为什么是归一化常数。  
   *要点*：$\mathbb{P}(B_j\mid A)=\mathbb{P}(A\mid B_j)\mathbb{P}(B_j)/\sum_i\mathbb{P}(A\mid B_i)\mathbb{P}(B_i)$；分母即 $\mathbb{P}(A)$，使后验在划分上求和为 1。
2. **推导题**：证明 Beta–Bernoulli 后验为 $\operatorname{Beta}(\alpha+s,\beta+n-s)$，并写出后验预测概率。  
   *提示*：先验与似然相乘得 $\theta^{\alpha+s-1}(1-\theta)^{\beta+n-s-1}$；预测概率为 Beta 后验均值 $(\alpha+s)/(\alpha+\beta+n)$。
3. **计算题**：某病患病率 2%，检测灵敏度 95%、特异度 90%，求阳性后患病概率。  
   *提示*：$\frac{0.02\times0.95}{0.02\times0.95+0.98\times0.10}=\frac{0.019}{0.019+0.098}=\frac{0.019}{0.117}\approx0.1624$。
4. **应用/设计题**：在流式垃圾邮件过滤中，若用 Beta–Bernoulli 模型分别跟踪每个词的条件概率，会遇到哪些问题？如何处理？  
   *要点*：词表大时内存与平滑问题；零计数需先验平滑；词之间不独立使后验不可靠；分布随时间漂移需要遗忘因子/分段更新；预测可转为朴素贝叶斯 log 比值。
5. **追问**：为什么说“共轭先验方便但不是必须”？举一个不共轭但仍可推断的例子。  
   *要点*：共轭只保证闭式后验；如 Beta 先验配逻辑回归或正态先验配 Student-t 似然不共轭，但可用拉普拉斯近似、MCMC 或变分推断。

## 参考资料与覆盖检查

- Kevin P. Murphy, *Probabilistic Machine Learning: An Introduction*（2022）：条件概率、贝叶斯推断、共轭先验与预测分布（[murphy-pml1](source:murphy-pml1)）。
- Christopher M. Bishop, *Pattern Recognition and Machine Learning*（2006）：Beta–Bernoulli、Dirichlet、正态与 Gamma 共轭（[bishop-prml](source:bishop-prml)）。
- Pierre Alquier, *User-friendly introduction to PAC-Bayes bounds*（Foundations and Trends in Machine Learning, 2024）：PAC-Bayes、KL 与先验选择（[alquier-2024-pacbayes](source:alquier-2024-pacbayes)）。
- Tom A. Lamb, Philip H. S. Torr, Tim G. J. Rudner, *Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges*（2026）：预印本，LLM 裁判的紧致 PAC-Bayes 界（[lamb-2026-pacbayes-llm-judges](source:lamb-2026-pacbayes-llm-judges)）。

**覆盖检查。** 已覆盖：① 条件概率、全概率与乘法法则（定义、推导 1）；② 先验–似然–后验分解（定义、例 1）；③ 四类共轭先验与超参数更新（推导、共轭表、例 2–4）；④ 边缘化与预测积分（定义、Beta/Gamma 预测、证据）。边界：证据最大化、层次贝叶斯、变分/MCMC 见 [贝叶斯推断与概率建模](topic:fnd.ml.bayes)，估计性质见 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)。
