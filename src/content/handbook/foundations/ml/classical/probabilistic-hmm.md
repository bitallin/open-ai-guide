---
uid: fnd.ml.classical.probabilistic-hmm
kind: unit
title: 朴素贝叶斯、HMM 与序列模型
description: 从条件独立假设推导朴素贝叶斯的对数后验与平滑，从马尔可夫链与观测独立性推导 HMM 的前向–后向、Baum–Welch 与 Viterbi，并比较生成式与判别式序列模型（CRF/MEMM）的假设、代价与边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么需要生成式分类与序列模型：问题动机与学习目标

前面三个单元处理的是「输入向量到输出」的静态映射。但许多问题有两个额外结构：第一，输入是高维离散特征（词、类别、计数），联合分布 $P(x)$ 几乎无法直接估计，我们却只需要类别后验 $P(y\mid x)$；第二，数据是**序列**，输出之间有依赖，观测可能只通过隐状态间接产生。朴素贝叶斯（naive Bayes, NB）用极强但计算上极端方便的条件独立假设，从生成式联合分布 $P(x,y)=P(y)P(x\mid y)$ 推出分类器；隐马尔可夫模型（hidden Markov model, HMM）用「隐状态一阶马尔可夫链 + 观测只依赖当前状态」的生成过程描述序列；条件随机场（conditional random field, CRF）则转向判别式建模，直接在给定观测下对标签序列条件分布建模。

这三类模型构成了监督学习的一条重要思想对照：**生成式建模 $P(x,y)$ 还是判别式建模 $P(y\mid x)$？** 生成式模型假设更强、可解释性更好、能用无标注数据做 EM，但在假设错误时可能付出偏差；判别式模型直接优化条件似然，通常需要更多标注数据、计算更贵，却能在特征丰富时获得更低的渐近误差。HMM 的 Viterbi、前向–后向算法也是动态规划在概率图模型上的经典应用，今天仍用于语音、生物序列、通信与可解释序列标注。学完本单元，你应能：

- 推导朴素贝叶斯的对数后验、决策规则、MLE 计数与拉普拉斯/Add-$\alpha$ 平滑，说明条件独立假设的作用与失效方式；
- 写出 HMM 的联合分布与假设，推导前向、后向递归，理解 $\alpha,\beta,\gamma,\xi$ 的含义并用它们做参数学习（Baum–Welch）与边缘推断；
- 推导 Viterbi 递推，比较「联合最可能路径」与「逐位置后验最大」的差异，说明对数域与缩放的必要性；
- 写出线性链 CRF 的条件分布、配分函数与梯度，解释它如何通过全局归一化避免 MEMM 的标签偏置；
- 比较生成式与判别式的样本效率、渐近误差、特征能力、校准与推断代价，知道何时选 NB/HMM、何时选条件模型。

先修包括：[概率论与统计推断](topic:fnd.math.probability) 中的条件概率、贝叶斯定理与极大似然（见 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 与 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)）；[信息论与熵](topic:fnd.math.information) 中的交叉熵与 KL（见 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)）；[随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic) 中的马尔可夫链语言；以及 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp) 的递推与回溯。NLP 中的 HMM/Viterbi/CRF 标注应用归 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) 与 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)，文本分类中的朴素贝叶斯应用归 [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear)；本单元只讲一般理论、算法与边界，不重复应用细节。

## 先修与直觉：贝叶斯投票、隐状态链与动态规划

先建立三个图像。

**朴素贝叶斯的图像：独立证人投票。** 每个特征 $X_j$ 像一个证人，根据「看到的证据」给出对类别的对数似然比；假设证人在给定类别后彼此独立，于是把各证人的对数似然比相加，再加上类别先验，得到类别的对数后验。若两个证人其实高度相关（例如两个几乎同义的词），独立假设会把同一份证据重复计算，导致后验过度自信——但类别排序仍可能正确。

**HMM 的图像：沿着时间走的隐状态。** 每个时刻有一个看不见的状态 $z_t$（例如音素、词性、基因功能状态），状态按马尔可夫链从 $t-1$ 走到 $t$；每个时刻的观测 $x_t$ 由当前状态按发射分布产生。给定参数，序列似然需要对所有状态路径求和（前向算法），最可能路径用最大代替求和（Viterbi），每个时刻的状态后验由前向乘后向再归一化得到。

**CRF 的图像：全局打分的条件模型。** CRF 不假设观测由隐状态生成，而是对每个标签序列 $y$ 计算一个由特征函数加和的全局分数，再在所有可能标签序列上归一化。特征可以看整个观测序列、重叠的 $n$-gram、前后标签；因为归一化是全局的，局部某个状态不会仅凭自己有限的出边就把质量「锁死」，从而缓解 MEMM 的标签偏置。

这些直觉的边界：NB 的条件独立不是「特征真的独立」，而是建模假设，概率输出通常不校准；HMM 的一阶马尔可夫与观测条件独立假设在长程依赖/自协方差数据上会失效；CRF 的精确归一化只在链/树等低树宽图上可行，一般图上的精确推断是 #P-hard/NP-hard 的；Viterbi 给出联合最可能路径，不等于每个位置边缘后验最大的组合。

<figure class="theory-figure">
<svg viewBox="0 0 680 240" role="img" aria-labelledby="hmm-title hmm-desc" xmlns="http://www.w3.org/2000/svg">
<title id="hmm-title">HMM 的隐状态格与生成式/判别式对比</title>
<desc id="hmm-desc">左侧为三时刻、两隐状态的 HMM 格图，实线箭头表示状态转移，虚线箭头表示向观测的发射；右侧对比生成式 P(x,y) 与判别式 P(y|x) 的建模方向。</desc>
<defs><marker id="arrowH" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g stroke="#8aa0b3" stroke-width="1.3" fill="none">
<circle cx="70" cy="55" r="14" fill="#eef5f3" stroke="#057465"/>
<circle cx="70" cy="125" r="14" fill="#eef5f3" stroke="#057465"/>
<circle cx="190" cy="55" r="14" fill="#eef5f3" stroke="#057465"/>
<circle cx="190" cy="125" r="14" fill="#eef5f3" stroke="#057465"/>
<circle cx="310" cy="55" r="14" fill="#eef5f3" stroke="#057465"/>
<circle cx="310" cy="125" r="14" fill="#eef5f3" stroke="#057465"/>
<line x1="84" y1="55" x2="176" y2="55" marker-end="url(#arrowH)"/>
<line x1="84" y1="125" x2="176" y2="125" marker-end="url(#arrowH)"/>
<line x1="76" y1="67" x2="184" y2="117" marker-end="url(#arrowH)"/>
<line x1="76" y1="113" x2="184" y2="63" marker-end="url(#arrowH)"/>
<line x1="204" y1="55" x2="296" y2="55" marker-end="url(#arrowH)"/>
<line x1="204" y1="125" x2="296" y2="125" marker-end="url(#arrowH)"/>
<line x1="196" y1="67" x2="304" y2="117" marker-end="url(#arrowH)"/>
<line x1="196" y1="113" x2="304" y2="63" marker-end="url(#arrowH)"/>
<line x1="70" y1="139" x2="70" y2="175" stroke-dasharray="4 3" marker-end="url(#arrowH)"/>
<line x1="190" y1="139" x2="190" y2="175" stroke-dasharray="4 3" marker-end="url(#arrowH)"/>
<line x1="310" y1="139" x2="310" y2="175" stroke-dasharray="4 3" marker-end="url(#arrowH)"/>
<circle cx="70" cy="192" r="13" fill="#fbf1ec" stroke="#a24b2a"/>
<circle cx="190" cy="192" r="13" fill="#fbf1ec" stroke="#a24b2a"/>
<circle cx="310" cy="192" r="13" fill="#fbf1ec" stroke="#a24b2a"/>
<text x="64" y="60" fill="#057465" font-size="12" font-family="sans-serif">z₁</text>
<text x="64" y="130" fill="#057465" font-size="12" font-family="sans-serif">z₂</text>
<text x="184" y="60" fill="#057465" font-size="12" font-family="sans-serif">z₁</text>
<text x="184" y="130" fill="#057465" font-size="12" font-family="sans-serif">z₂</text>
<text x="304" y="60" fill="#057465" font-size="12" font-family="sans-serif">z₁</text>
<text x="304" y="130" fill="#057465" font-size="12" font-family="sans-serif">z₂</text>
<text x="64" y="197" fill="#a24b2a" font-size="12" font-family="sans-serif">x₁</text>
<text x="184" y="197" fill="#a24b2a" font-size="12" font-family="sans-serif">x₂</text>
<text x="304" y="197" fill="#a24b2a" font-size="12" font-family="sans-serif">x₃</text>
<text x="50" y="228" fill="#152234" font-size="12" font-family="sans-serif">实线：转移 A；虚线：发射 B</text>
<text x="390" y="48" fill="#152234" font-size="13" font-family="sans-serif">生成式：P(x,y)=P(y)P(x|y)</text>
<text x="390" y="78" fill="#586779" font-size="12" font-family="sans-serif">NB：类先验 × 各特征条件似然</text>
<text x="390" y="104" fill="#586779" font-size="12" font-family="sans-serif">HMM：π × 转移 × 发射，过所有路径求和</text>
<rect x="385" y="126" width="270" height="36" rx="6" fill="#fbf1ec" stroke="#a24b2a"/>
<text x="396" y="149" fill="#a24b2a" font-size="12" font-family="sans-serif">判别式：直接建模 P(y|x) 并归一化</text>
<text x="390" y="190" fill="#586779" font-size="12" font-family="sans-serif">逻辑回归、CRF：全局条件似然，特征可重叠</text>
<text x="390" y="214" fill="#586779" font-size="12" font-family="sans-serif">取舍：假设强度 vs 特征能力 vs 数据量</text>
</g>
</svg>
<figcaption>

图 1：左图是 HMM 的三时刻格图，前向–后向与 Viterbi 都在这个格上做动态规划；右图对比生成式联合建模与判别式条件建模的路线。

</figcaption>
</figure>

## 严格定义、符号与假设

### 朴素贝叶斯

设类别 $Y\in\{1,\dots,K\}$，特征向量 $X=(X_1,\dots,X_d)$。**朴素贝叶斯假设**：给定类别 $Y=c$，各特征条件独立，

$$
P(X_1=x_1,\dots,X_d=x_d\mid Y=c)=\prod_{j=1}^d P(X_j=x_j\mid Y=c).
$$

于是联合分布为

$$
P(x,y=c)=P(Y=c)\prod_{j=1}^d P(X_j=x_j\mid Y=c),
$$

后验为

$$
P(Y=c\mid x)=\frac{P(Y=c)\prod_{j=1}^d P(X_j=x_j\mid Y=c)}
{\sum_{c'=1}^K P(Y=c')\prod_{j=1}^d P(X_j=x_j\mid Y=c')}.
$$

分类器取 $\hat y(x)=\arg\max_c P(Y=c\mid x)$；由于分母与 $c$ 无关，等价于最大化对数得分

$$
s_c(x)=\log P(Y=c)+\sum_{j=1}^d\log P(X_j=x_j\mid Y=c).
$$

注意这是**生成式**模型：它定义了 $P(x,y)$，而不仅定义 $P(y\mid x)$。特征可以是 Bernoulli（二值是否出现）、Categorical/Multinomial（离散取值/词频计数）或高斯（连续特征，每类独立高斯或共享协方差）。

**参数估计与平滑。** 给定训练集 $\{(x_i,y_i)\}_{i=1}^n$，类别先验的 MLE 为 $\hat P(Y=c)=N_c/n$。对离散特征，设 $N_{cjv}$ 是类别 $c$ 中第 $j$ 个特征取第 $v$ 个值的计数，$V_j$ 为取值数，则 MLE 为 $\hat P(X_j=v\mid Y=c)=N_{cjv}/N_c$。若某取值在类别 $c$ 中从未出现，MLE 给零概率，测试时会让整个后验变成 0（零频问题）；使用 Add-$\alpha$（Laplace 平滑取 $\alpha=1$）：

$$
\hat P(Y=c)=\frac{N_c+\alpha_0}{n+\alpha_0K},\qquad
\hat P(X_j=v\mid Y=c)=\frac{N_{cjv}+\alpha}{N_c+\alpha V_j},
$$

其中 $\alpha_0,\alpha>0$ 为平滑强度；常用 $\alpha=1$（Laplace）或较小的 $0<\alpha<1$（Lidstone）。平滑相当于给每个计数加伪计数，等价于对称 Dirichlet 先验下的 MAP 估计；$\alpha$ 越大，先验支配越强、偏差越大、方差越小。对二值特征 $V_j=2$；多项式事件模型对词表 $V$ 个词，以类别 $c$ 的总词数 $N_c$ 为分母（见对比表）。连续特征可用高斯假设：

$$
P(X_j=x_j\mid Y=c)=\mathcal N(x_j;\mu_{cj},\sigma_{cj}^2),
$$

用类内样本均值/方差估计；采样方差小或维度高时需共享方差/正则化，且高斯假设对长尾/多峰特征可能失效。

### HMM

设隐状态序列 $Z=z_1\cdots z_T$，$z_t\in\{1,\dots,K\}$；观测序列 $X=x_1\cdots x_T$，$x_t\in\mathcal O$（离散观测取 $m$ 个符号；连续观测可用密度）。HMM 参数为 $\lambda=(\pi,A,B)$：初始分布 $\pi_i=P(z_1=i)$，转移矩阵 $A_{ij}=P(z_{t+1}=j\mid z_t=i)$，发射 $B_i(o)=P(x_t=o\mid z_t=i)$（离散）或 $b_i(x_t)=p(x_t\mid z_t=i)$（连续）。假设：

1. **一阶马尔可夫性**：$P(z_t\mid z_{1:t-1})=P(z_t\mid z_{t-1})$；
2. **观测条件独立于过去给定当前状态**：$P(x_t\mid z_{1:T},x_{1:t-1})=P(x_t\mid z_t)$；
3. **齐次性**：$A,B$ 不随时间变化（非齐次 HMM 可放宽）。

联合分布为

$$
P(x_{1:T},z_{1:T}\mid\lambda)
=\pi_{z_1}B_{z_1}(x_1)\prod_{t=2}^T A_{z_{t-1},z_t}B_{z_t}(x_t).
$$

行和约束 $\sum_j A_{ij}=1$、$\sum_o B_i(o)=1$。HMM 是**生成式**序列模型，定义观测与隐状态的联合分布；观测的边缘似然为 $P(x_{1:T}\mid\lambda)=\sum_{z_{1:T}}P(x_{1:T},z_{1:T}\mid\lambda)$，需对所有 $K^T$ 条路径求和，但可由动态规划在 $\mathcal O(TK^2)$ 内精确计算。

### 线性链 CRF

与 HMM 不同，CRF 直接定义条件分布。对观测序列 $x=x_{1:T}$ 与标签序列 $y=y_{1:T}$（$y_t\in\mathcal Y$，$|\mathcal Y|=K$），线性链 CRF 为

$$
P(y\mid x)=\frac{1}{Z(x)}\exp\Bigl(\sum_{t=1}^T\sum_{k=1}^M\lambda_k f_k(y_{t-1},y_t,x,t)\Bigr),
$$

其中边界标签 $y_0$ 可取特殊起始符号，特征函数 $f_k$ 可依赖 $y_{t-1},y_t$、任意观测位置 $x$（整条序列）与时间 $t$，$\lambda_k$ 为权重，配分函数

$$
Z(x)=\sum_{y'\in\mathcal Y^T}\exp\Bigl(\sum_{t=1}^T\sum_{k=1}^M\lambda_k f_k(y'_{t-1},y'_t,x,t)\Bigr).
$$

CRF 不要求观测由隐状态生成，也不要求观测在给定标签后独立；它只假设标签序列的条件分布具有因子分解形式（链上局部势的乘积）。与 HMM 相比，CRF 是**判别式**模型；与 MEMM（最大熵马尔可夫模型）相比，CRF 的分母 $Z(x)$ 是**全局**归一化，而不是每个时刻的局部归一化。

**假设与边界。** NB 的概率解释依赖「给定类别特征条件独立」与训练/测试同分布；HMM 的似然与推断依赖马尔可夫与观测独立假设，参数学习依赖 EM；CRF 的条件似然需要完整标注序列，推断假设链结构可用前向–后向。若图有环或高树宽，精确归一化与边缘推断的复杂度随树宽指数增长；这属于一般概率图模型推断，归 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)，本单元只讨论链/树可 tractable 的情形。

## 推导一：朴素贝叶斯的条件独立、对数后验与平滑

由贝叶斯定理与条件独立假设，

$$
P(Y=c\mid x)=\frac{P(Y=c)\prod_{j=1}^d P(X_j=x_j\mid Y=c)}{\sum_{c'}P(Y=c')\prod_{j=1}^d P(X_j=x_j\mid Y=c')}.
$$

取对数把乘法变成求和：

$$
\log P(Y=c\mid x)=\log P(Y=c)+\sum_{j=1}^d\log P(X_j=x_j\mid Y=c)-\log P(x).
$$

因为 $\log P(x)$ 与 $c$ 无关，决策规则为

$$
\hat y(x)=\arg\max_{c}\Bigl[\log P(Y=c)+\sum_{j=1}^d\log P(X_j=x_j\mid Y=c)\Bigr].
$$

当特征为 Bernoulli 指示变量时，对数后验关于指示变量是线性的：令 $x_j\in\{0,1\}$，则

$$
\log P(Y=1\mid x)-\log P(Y=0\mid x)
=\log\frac{P(Y=1)}{P(Y=0)}
+\sum_{j=1}^d x_j\log\frac{\theta_{1j}}{\theta_{0j}}
+\sum_{j=1}^d(1-x_j)\log\frac{1-\theta_{1j}}{1-\theta_{0j}},
$$

其中 $\theta_{cj}=P(X_j=1\mid Y=c)$。合并常数后

$$
\operatorname{logit}P(Y=1\mid x)
=\text{const}+\sum_{j=1}^d x_j\log\frac{\theta_{1j}(1-\theta_{0j})}{\theta_{0j}(1-\theta_{1j})}.
$$

所以 Bernoulli 朴素贝叶斯在原始特征上是**线性分类器**，但权重由生成式计数估计，而不是由条件似然直接优化；多项式事件模型以词频计数为特征，对数后验同样是计数特征的线性函数（加类别先验和归一化常数）。这说明「线性决策边界」并不意味着「判别式训练」；两者的权重目标和样本效率不同。

**MLE 推导。** 对单个类别 $c$，类内对数似然为 $\sum_{i:y_i=c}\sum_j\log P(X_j=x_{ij}\mid Y=c)$，在行和约束下用拉格朗日乘子或直接计数得 $\hat\theta_{cjv}=N_{cjv}/N_c$。若某取值未出现，$\hat\theta=0$，对数似然在测试遇到它时为 $-\infty$；Add-$\alpha$ 把估计改为

$$
\hat\theta_{cjv}=\frac{N_{cjv}+\alpha}{N_c+\alpha V_j},
$$

它可由 Dirichlet 先验 $\mathrm{Dir}(\alpha,\dots,\alpha)$ 下的 MAP 得到：最大化 $\sum_v N_{cjv}\log\theta_{cjv}+(\alpha-1)\sum_v\log\theta_{cjv}$ 得 $\theta_{cjv}=(N_{cjv}+\alpha-1)/(N_c+V_j(\alpha-1))$；取 $\alpha_{\text{add}}=\alpha-1$ 即 Add-$\alpha$。工程上通常取 $\alpha=1$ 或更小；对数域计算避免 $d$ 很大时的下溢：

$$
\log P(Y=c\mid x)=\operatorname{logsumexp}\text{归一化后的}\Bigl[\log P(Y=c)+\sum_j\log P(X_j=x_j\mid Y=c)\Bigr].
$$

**为什么条件独立失效时还能用。** 若两个特征完全重复，真实似然比只应计一次，但 NB 会把对数似然比相加两次，后验 sharper、更过度自信；只要重复不随类别系统变化，$\arg\max_c$ 仍可能正确。换句话说，NB 的**排序/分类**可能稳健，但**概率校准**不可信。特征相关、特征与类别无关但与其他特征相关、数据分布偏移时，后验偏差会更大；评估概率类输出需校准曲线与适当评分规则（见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)）。

## 推导二：HMM 的前向–后向算法与 Baum–Welch

### 前向算法：对路径求和

定义前向变量

$$
\alpha_t(j)=P(x_1,\dots,x_t,z_t=j\mid\lambda).
$$

初值：$\alpha_1(j)=\pi_jB_j(x_1)$。递推：$x_{1:t},z_t=j$ 可以按 $z_{t-1}=i$ 分解，利用马尔可夫性与观测条件独立性，

$$
\alpha_t(j)=\sum_{i=1}^K\alpha_{t-1}(i)A_{ij}B_j(x_t),\qquad t=2,\dots,T.
$$

最终观测序列似然为

$$
P(x_{1:T}\mid\lambda)=\sum_{j=1}^K\alpha_T(j).
$$

复杂度：每步 $t$ 对 $K^2$ 个 $(i,j)$ 求和，共 $\mathcal O(TK^2)$ 次乘法；若转移稀疏（每状态平均 $d_{\mathrm{out}}$ 条出边），可降为 $\mathcal O(TKd_{\mathrm{out}})$。数值上，概率随时间指数衰减，$T=1000$ 时几乎必然下溢；可在每个时刻乘缩放因子 $c_t$ 使 $\sum_j\hat\alpha_t(j)=1$，并累加 $\log c_t$，或全程在对数域用 `logsumexp`，保证稳定。

### 后向算法与状态/转移后验

定义后向变量

$$
\beta_t(i)=P(x_{t+1:T}\mid z_t=i,\lambda).
$$

边界 $\beta_T(i)=1$；递推

$$
\beta_t(i)=\sum_{j=1}^K A_{ij}B_j(x_{t+1})\beta_{t+1}(j),\qquad t=T-1,\dots,1.
$$

前向后向给出：

- 时刻 $t$ 处于状态 $i$ 的后验边缘

$$
\gamma_t(i)=P(z_t=i\mid x_{1:T},\lambda)=\frac{\alpha_t(i)\beta_t(i)}{P(x_{1:T}\mid\lambda)};
$$

- 时刻 $t\to t+1$ 的转移后验

$$
\xi_t(i,j)=P(z_t=i,z_{t+1}=j\mid x_{1:T},\lambda)
=\frac{\alpha_t(i)A_{ij}B_j(x_{t+1})\beta_{t+1}(j)}{P(x_{1:T}\mid\lambda)}.
$$

验证归一化：$\sum_i\gamma_t(i)=1$；$\sum_j\xi_t(i,j)=\gamma_t(i)$；$\sum_{i,j}\xi_t(i,j)=1$。这些量是 EM 的充分统计量期望。

### Baum–Welch：无监督参数学习

把隐状态路径 $z_{1:T}$ 看作缺失数据，用 EM 最大化观测对数似然 $\log P(x_{1:T}\mid\lambda)$。E 步用当前参数计算 $\gamma_t(i)$ 与 $\xi_t(i,j)$；M 步最大化完全数据期望对数似然，得到（多条序列需对序列求和）：

$$
\hat\pi_i=\gamma_1(i),\qquad
\hat A_{ij}=\frac{\sum_{t=1}^{T-1}\xi_t(i,j)}{\sum_{t=1}^{T-1}\gamma_t(i)},\qquad
\hat B_j(o_k)=\frac{\sum_{t:x_t=o_k}\gamma_t(j)}{\sum_{t=1}^T\gamma_t(j)}.
$$

对连续高斯发射，M 步更新

$$
\hat\mu_j=\frac{\sum_t\gamma_t(j)x_t}{\sum_t\gamma_t(j)},\qquad
\hat\Sigma_j=\frac{\sum_t\gamma_t(j)(x_t-\hat\mu_j)(x_t-\hat\mu_j)^\top}{\sum_t\gamma_t(j)}
$$

（可加协方差正则/共享协方差防止奇异）。EM 保证每轮观测对数似然不下降（Q 函数与 Jensen 不等式），但只保证收敛到局部最优/鞍点；HMM 似然非凸，还存在标签交换对称性（状态重命名不变），因此初始化、多起点、先验/正则与足够序列长度很重要；单个短序列做参数学习容易过拟合。

## 推导三：Viterbi 解码与序列标注

### 递推与回溯

前向算法对路径求和，Viterbi 把求和换成求最大值，求联合后验最大的状态路径：

$$
z^*=\arg\max_{z_{1:T}}P(z_{1:T}\mid x_{1:T},\lambda)
=\arg\max_{z_{1:T}}P(z_{1:T},x_{1:T}\mid\lambda).
$$

定义

$$
\delta_t(j)=\max_{z_{1:t-1}}P(z_{1:t-1},z_t=j,x_{1:t}\mid\lambda),
$$

初值 $\delta_1(j)=\pi_jB_j(x_1)$，递推

$$
\delta_t(j)=\max_{i}\bigl[\delta_{t-1}(i)A_{ij}\bigr]B_j(x_t),
\qquad
\psi_t(j)=\arg\max_i\bigl[\delta_{t-1}(i)A_{ij}\bigr].
$$

终止取 $z_T^*=\arg\max_j\delta_T(j)$，再沿 $\psi$ 回溯：$z_t^*=\psi_{t+1}(z_{t+1}^*)$，得到最优路径；最大联合概率为 $\max_j\delta_T(j)$。复杂度与乘法次数同前向算法：$\mathcal O(TK^2)$；存储回溯指针 $\psi\in\mathcal O(TK)$（若只需路径长度可优化到 $\mathcal O(K)$，但通常保留回溯表）。

数值上同样需缩放或对数域：在对数域中乘法变加法、`max` 变 `max`；缩放时记录每步缩放因子不影响 argmax，但欲比较路径概率要加回对数缩放因子。若存在多条等概率最优路径，Viterbi 返回其中一条；需要边缘概率时用前向–后向，而不是 Viterbi 的 δ。

### Viterbi 与逐位置后验解码的差异

逐位置后验解码取 $\hat z_t=\arg\max_i\gamma_t(i)$。它与 Viterbi 的目标不同：

- Viterbi 最大化整条路径的联合概率 $P(z_{1:T},x_{1:T})$；
- 逐位置后验最大化每个位置的边缘后验 $P(z_t=i\mid x)$。

两者可能给出不同序列：例如存在多条概率不同的路径，逐位置取最大可能拼出一条联合概率更低的路径。假设 $T=2,K=2$，路径概率为

$$
P(1,1)=0.40,\quad P(1,2)=0.20,\quad P(2,1)=0.05,\quad P(2,2)=0.35.
$$

Viterbi 比较四条路径，选 $(1,1)$（联合概率 $0.40$，最大）。但逐位置边缘后验为：$P(z_1=1)=0.60>0.40$、$P(z_2=2)=0.55>0.45$，逐位置解码会选 $(1,2)$，其联合概率只有 $0.20$。这个反例说明逐位置后验最大不保证联合最优；选择哪种解码取决于任务目标（序列整体约束 vs 逐位置错误率）。具体序列标注任务（词性、命名实体）的解码与特征见 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi)。

## 推导四：判别式转向——CRF、MEMM 与生成式/判别式取舍

### MEMM 的局部归一化与标签偏置

最大熵马尔可夫模型（MEMM）把条件分布分解为每个时刻的局部条件概率乘积：

$$
P(y_{1:T}\mid x_{1:T})=\prod_{t=1}^T P(y_t\mid y_{t-1},x_{1:T}),\qquad
P(y_t\mid y_{t-1},x)=\frac{\exp(\theta^\top f(y_{t-1},y_t,x))}{\sum_{y'}\exp(\theta^\top f(y_{t-1},y',x))}.
$$

它用丰富特征直接建模条件概率，但每个时刻的分母只对「当前时刻的标签」归一化，不考虑后续转移。后果是**标签偏置**（label bias）：若某状态 $y_{t-1}$ 只有很少可能的下一步标签，其局部归一化会把这些转移的概率集中、放大，模型可能偏好停留在/进入这样的状态，即使后续观测强烈反对；减少出边的状态反而获得更大质量。一个经典直觉是：局部条件概率的熵低，不代表它对未来观测有更多解释力；局部归一化在每一步都把总质量「用掉」，使模型难以把所有不确定性推迟到看到后续观测后再决策。HMM 也有类似的生成式偏差但来自生成观测模型；CRF 通过全局归一化直接刻画整条标签序列的竞争。

### 线性链 CRF 的配分函数、梯度与解码

将 CRF 写成链上局部势的乘积：

$$
P(y\mid x)=\frac{1}{Z(x)}\prod_{t=1}^T\Psi_t(y_{t-1},y_t,x),
\qquad
\Psi_t(i,j,x)=\exp\Bigl(\sum_{k}\lambda_k f_k(i,j,x,t)\Bigr).
$$

定义前向消息 $F_t(j)=\sum_{i}F_{t-1}(i)\Psi_t(i,j,x)$，初值 $F_0$ 对应起始标签，则 $Z(x)=\sum_j F_T(j)$；后向消息类似，可以在 $\mathcal O(TK^2)$ 内计算 $Z$ 与所有边缘 $\gamma_t,\xi_t$。对条件对数似然

$$
\ell(\lambda)=\sum_n\log P(y^{(n)}\mid x^{(n)})
=\sum_n\Bigl[\sum_{t,k}\lambda_k f_k(y_{t-1}^{(n)},y_t^{(n)},x^{(n)},t)-\log Z(x^{(n)})\Bigr],
$$

求梯度：

$$
\frac{\partial\ell}{\partial\lambda_k}
=\sum_n\Bigl[\sum_t f_k(y_{t-1}^{(n)},y_t^{(n)},x^{(n)},t)
-\mathbb{E}_{P(y\mid x^{(n)})}\Bigl(\sum_t f_k(y_{t-1},y_t,x^{(n)},t)\Bigr)\Bigr].
$$

第一项是训练标签的经验特征计数，第二项是模型分布下的期望特征计数，由前向–后向边缘在 $\mathcal O(TK^2)$ 内计算；因此梯度是「经验 − 期望」，对 $\lambda$ 加 L2 正则后可用 L-BFGS/SGD 优化。条件似然是凹的（负对数似然凸），因为 $\log Z(x)$ 是 log-sum-exp，局部最优即全局最优；但仍受标签偏置/特征设计的影响，且训练比 HMM 计数法贵。预测（Viterbi）用最大积版本：

$$
\hat y=\arg\max_{y}\prod_t\Psi_t(y_{t-1},y_t,x)
=\arg\max_y\Bigl[\sum_{t,k}\lambda_k f_k\Bigr],
$$

同样 $\mathcal O(TK^2)$；也可以计算边缘后验做期望风险最小的解码。若任务需要一般图（非链）上的 CRF，推断复杂度随树宽指数增长；链/树可 tractable，这是线性链 CRF 在早期序列标注中流行的原因之一。

### 生成式 vs 判别式：没有免费午餐

| 维度 | 生成式（NB / HMM） | 判别式（逻辑回归 / MEMM / CRF） |
| --- | --- | --- |
| 建模对象 | $P(x,y)=P(y)P(x\mid y)$ | 直接 $P(y\mid x)$ 或打分函数 |
| 假设 | NB 条件独立；HMM 马尔可夫 + 观测独立 | CRF 链因子分解；无需观测条件独立 |
| 参数学习 | 计数 MLE/MAP（闭式）；HMM 用 EM | 凸优化条件似然（NB 对偶/逻辑回归；CRF 用前向–后向梯度） |
| 样本效率 | 假设正确时小样本即可收敛到较低误差；假设错误时偏差大 | 通常需要更多标注数据；大量数据下渐近误差可能更低 |
| 特征能力 | 特征受生成假设限制（HMM 发射通常只看当前状态） | 可使用重叠、长程、观测全局特征；更容易注入领域知识 |
| 缺失/无标注数据 | 可边缘化缺失特征；可用 EM 利用无标注数据 | 通常需完整标签序列；半监督需额外设计 |
| 概率校准 | NB 常过度自信；HMM 似然受生成假设影响 | 条件似然为 proper scoring rule 提供良好条件，但模型误设/正则化仍可能失准 |
| 推断/学习代价 | HMM 前向–后向/EM $\mathcal O(TK^2)$ 每序列每轮 | CRF 梯度需前向–后向；优化多轮，通常比 HMM 计数慢 |
| 典型风险 | 假设违背导致系统性偏差；隐状态不可识别/局部最优 | 标签偏置（MEMM）、过拟合（特征多）、精确推断受图结构限制 |
| 典型用途 | 概率生成、缺失数据、快速基线、教学（文本 NB、HMM 语音/序列） | 特征丰富、标注充足的序列标注（NER、POS、组块）；CRF 仍是结构化预测基线 |

Nigam 与 McCallum 曾系统比较文本分类的 Bernoulli 与 Multinomial 事件模型（[McCallum & Nigam, 1998](source:mccallum-nigam-1998)），发现事件模型选择与词表大小、文档长度、训练集规模有关，不能一概而论；序列标注中一般 HMM 与 CRF 的定义与联系见 [Bishop, 2006](source:bishop-prml) 与 [Jurafsky & Martin, 2026](source:slp3)。生成式与判别式的经典理论结论是：在模型正确设定且样本有限时，生成式模型达到渐近误差所需样本更少；在样本量很大且真实分布不在生成族内时，判别式模型通常具有更低渐近误差。这是统计效率与模型偏差的权衡，不是「哪种永远更好」。

## 算法、实现流程与复杂度

```text
算法 1: HMM 前向–后向（对数域，单条序列）
输入: π (K), A (K×K), 发射 B_j(x_t), 观测 x_{1:T}
# 前向
for j = 1..K: logα[1][j] ← log π_j + log B_j(x_1)
for t = 2..T:
    for j = 1..K:
        logα[t][j] ← log B_j(x_t) + logsumexp_i(logα[t−1][i] + log A_ij)
logP ← logsumexp_j(logα[T][j])
# 后向
for i = 1..K: logβ[T][i] ← 0
for t = T−1..1:
    for i = 1..K:
        logβ[t][i] ← logsumexp_j(log A_ij + log B_j(x_{t+1}) + logβ[t+1][j])
# 后验与期望计数
logγ[t][i] ← logα[t][i] + logβ[t][i] − logP
logξ[t][i][j] ← logα[t][i] + log A_ij + log B_j(x_{t+1}) + logβ[t+1][j] − logP
返回 logP, γ, ξ
```

```text
算法 2: Viterbi 解码（对数域）
输入: π, A, B, 观测 x_{1:T}
for j = 1..K: logδ[1][j] ← log π_j + log B_j(x_1); ψ[1][j] ← 0
for t = 2..T:
    for j = 1..K:
        i* ← argmax_i(logδ[t−1][i] + log A_ij)
        logδ[t][j] ← logδ[t−1][i*] + log A_{i*j} + log B_j(x_t)
        ψ[t][j] ← i*
j* ← argmax_j logδ[T][j]
从 t = T 回溯到 1: z*_t ← ψ[t+1](z*_{t+1})（最后 z*_T = j*）
返回路径 z*_{1:T} 与最大联合概率 exp(logδ[T][j*])
```

```text
算法 3: Baum–Welch（一轮 EM，单序列）
E 步: 用当前 π,A,B 跑算法 1，得到 γ,ξ
M 步:
    π_i ← γ[1][i]
    A_ij ← Σ_{t=1}^{T−1} ξ[t][i][j] / Σ_{t=1}^{T−1} γ[t][i]   # 必要时加平滑/伪计数
    B_j(o) ← Σ_{t:x_t=o} γ[t][j] / Σ_{t=1}^T γ[t][j]          # 若为离散发射
    更新后重新归一化各行；若有连续发射，按 γ 加权更新均值/协方差
返回新参数，直到对数似然增量小于阈值或达到最大轮数
```

复杂度汇总：

| 算法/任务 | 时间复杂度 | 空间复杂度 | 数值与实现要点 |
| --- | --- | --- | --- |
| NB 训练（离散/词袋） | $\mathcal O(\sum_i \text{非零特征数})$ 到 $\mathcal O(nd)$ | $\mathcal O(KV)$ 计数表 | 平滑防零频；高维稀疏用稀疏计数；对数域预测 |
| NB 预测 | $\mathcal O(Kd)$（稀疏 $\mathcal O(K\cdot nnz)$） | $\mathcal O(K)$ | 若 $K$ 大用 top-k/hash；先验可平滑 |
| HMM 前向/后向（单序列） | $\mathcal O(TK^2)$（稀疏转移 $\mathcal O(TE)$） | $\mathcal O(TK)$（可降到 $\mathcal O(K)$ 存似然） | 必须缩放或对数域；避免 underflow |
| Viterbi 解码 | $\mathcal O(TK^2)$ | $\mathcal O(TK)$ 回溯表 | 对数域；并列路径需确定性 tie-break |
| Baum–Welch（EM） | 每轮每序列 $\mathcal O(TK^2)$ | $\mathcal O(TK)+ \mathcal O(K^2)$ | 非凸、局部最优、标签交换；多序列合并统计量 |
| 线性链 CRF 求 $Z$/边缘 | $\mathcal O(TK^2)$ | $\mathcal O(TK)$ | 前向–后向；数值稳定用 logsumexp |
| 线性链 CRF 梯度（每序列） | $\mathcal O(TK^2)$ 乘特征计数 | $\mathcal O(TK)$ | 经验特征 − 模型期望；可用 L-BFGS/SGD |
| CRF Viterbi 解码 | $\mathcal O(TK^2)$ | $\mathcal O(TK)$ | 最大积；每个位置的局部得分来自特征 |
| 一般图 PGM 精确推断 | 树宽 $w$ 时 $\mathcal O(K^{w+1})$ 指数 | 指数 | 链/树 tractable；一般图需近似/采样，见贝叶斯 PGM 单元 |

工程上还需注意：NB 的多项式模型对文档长度敏感，长文档对数似然累加项更多、后验更 sharp；Bernoulli 模型需要显式对未出现词建模，否则会忽略负证据。HMM 的状态数 $K$ 是模型选择问题，可用验证似然/BIC/交叉验证；发射概率若为离散词表需要平滑（与 n-gram 平滑思想一致，见 [平滑方法](unit:fnd.nlp.lm.smoothing)），连续发射需要方差下限/正则。CRF 的特征模板与正则强度决定容量，训练需避免特征爆炸和并行/批处理时的内存开销。一般概率图模型的变量消去、信念传播与因子图表示归 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)，这里不重复。

## 手算示例：朴素贝叶斯与 HMM 的一轮前后向与 Viterbi

### 示例一：带平滑的朴素贝叶斯与重复特征

训练集 4 个样本，两个二值特征，标签如下：

| 样本 | $X_1$ | $X_2$ | 类别 $Y$ |
| --- | --- | --- | --- |
| 1 | 1 | 1 | 1 |
| 2 | 1 | 0 | 1 |
| 3 | 0 | 1 | 0 |
| 4 | 0 | 0 | 0 |

两类先验 $\hat P(Y=1)=\hat P(Y=0)=1/2$。采用 Add-1 平滑，每个特征有 $V_j=2$ 个取值。对类别 1（$N_1=2$）：

$$
\hat P(X_1=1\mid Y=1)=\frac{2+1}{2+2}=\frac34,\quad
\hat P(X_1=0\mid Y=1)=\frac{0+1}{4}=\frac14,
$$

$$
\hat P(X_2=1\mid Y=1)=\frac{1+1}{4}=\frac12,\quad
\hat P(X_2=0\mid Y=1)=\frac{1+1}{4}=\frac12.
$$

对类别 0（$N_0=2$），对称地 $\hat P(X_1=1\mid Y=0)=1/4$、$\hat P(X_1=0\mid Y=0)=3/4$、$\hat P(X_2=1\mid Y=0)=1/2$、$\hat P(X_2=0\mid Y=0)=1/2$。测试样本 $x=(1,0)$：

$$
P(Y=1\mid x)\propto\frac12\cdot\frac34\cdot\frac12=\frac3{16},\qquad
P(Y=0\mid x)\propto\frac12\cdot\frac14\cdot\frac12=\frac1{16},
$$

归一化得 $P(Y=1\mid x)=3/4$、$P(Y=0\mid x)=1/4$，预测类别 1；对数似然比为 $\log3\approx1.0986$，与直接算的对数得分差一致。若不用平滑（$\alpha=0$），则 $\hat P(X_1=1\mid Y=0)=0$，测试样本在类别 0 下概率为 0，后验变成 1；这既消除零概率，也会掩盖不确定性。若把 $X_1$ 重复两次（三个特征 $(X_1,X_1,X_2)$），对数似然比变为 $2\log3$，后验 $P(Y=1\mid x)=9/10$；真实证据没有增加，但后验更自信，这正是 NB 概率过度自信的来源之一。

### 示例二：两状态 HMM 的前向–后向、gamma/xi 与 Viterbi

取 $K=2$ 状态、$T=2$、观测字母表 $\{A,B\}$，参数为

$$
\pi=\begin{pmatrix}0.6\\0.4\end{pmatrix},\qquad
A=\begin{pmatrix}0.7&0.3\\0.4&0.6\end{pmatrix},\qquad
B=\begin{pmatrix}0.9&0.1\\0.2&0.8\end{pmatrix},
$$

其中 $B$ 的第 1 列对应观测 $A$、第 2 列对应 $B$；观测序列为 $x_1=B,x_2=A$。

**前向。** $\alpha_1(1)=0.6\cdot0.1=0.06$，$\alpha_1(2)=0.4\cdot0.8=0.32$。

$$
\alpha_2(1)=B_1(A)\bigl[\alpha_1(1)A_{11}+\alpha_1(2)A_{21}\bigr]
=0.9(0.06\cdot0.7+0.32\cdot0.4)=0.9(0.042+0.128)=0.153,
$$

$$
\alpha_2(2)=B_2(A)\bigl[\alpha_1(1)A_{12}+\alpha_1(2)A_{22}\bigr]
=0.2(0.06\cdot0.3+0.32\cdot0.6)=0.2(0.018+0.192)=0.042.
$$

序列似然 $P(x_{1:2})=0.153+0.042=0.195$。

**后向。** $\beta_2(1)=\beta_2(2)=1$；

$$
\beta_1(1)=0.7\cdot0.9+0.3\cdot0.2=0.69,\qquad
\beta_1(2)=0.4\cdot0.9+0.6\cdot0.2=0.48.
$$

**后验。** $\gamma_t(i)=\alpha_t(i)\beta_t(i)/0.195$：

$$
\gamma_1=\left(\frac{0.06\cdot0.69}{0.195},\frac{0.32\cdot0.48}{0.195}\right)\approx(0.2123,0.7877),
$$

$$
\gamma_2=\left(\frac{0.153}{0.195},\frac{0.042}{0.195}\right)\approx(0.7846,0.2154).
$$

转移后验 $\xi_1(i,j)=\alpha_1(i)A_{ij}B_j(x_2)\beta_2(j)/0.195$：

| $(i,j)$ | 计算 | $\xi_1(i,j)$ |
| --- | --- | --- |
| $(1,1)$ | $0.06\cdot0.7\cdot0.9/0.195$ | $0.1938$ |
| $(1,2)$ | $0.06\cdot0.3\cdot0.2/0.195$ | $0.0185$ |
| $(2,1)$ | $0.32\cdot0.4\cdot0.9/0.195$ | $0.5908$ |
| $(2,2)$ | $0.32\cdot0.6\cdot0.2/0.195$ | $0.1969$ |

四者之和为 1，且 $\xi_1(1,1)+\xi_1(1,2)=\gamma_1(1)\approx0.2123$、$\xi_1(2,1)+\xi_1(2,2)=\gamma_1(2)\approx0.7877$，验证一致。

**一轮 Baum–Welch 更新（仅用这一条序列，未加伪计数）。** 初始分布 $\hat\pi=\gamma_1\approx(0.2123,0.7877)$。转移矩阵

$$
\hat A=\begin{pmatrix}
\dfrac{\xi_1(1,1)}{\gamma_1(1)} & \dfrac{\xi_1(1,2)}{\gamma_1(1)}\\[4pt]
\dfrac{\xi_1(2,1)}{\gamma_1(2)} & \dfrac{\xi_1(2,2)}{\gamma_1(2)}
\end{pmatrix}
\approx\begin{pmatrix}0.9130&0.0870\\0.7500&0.2500\end{pmatrix}.
$$

发射：状态 1 在 $t=1$ 观测到 $B$ 的期望计数为 $\gamma_1(1)\approx0.2123$，在 $t=2$ 观测到 $A$ 的期望计数为 $\gamma_2(1)\approx0.7846$，总计约 $0.9969$，故

$$
\hat B_1(A)\approx\frac{0.7846}{0.9969}\approx0.7870,\qquad
\hat B_1(B)\approx0.2130;
$$

状态 2 总计约 $1.0031$，$\hat B_2(A)\approx0.2147$、$\hat B_2(B)\approx0.7853$。这一步不是「正确答案」，只是展示 EM 如何用后验软计数更新参数；实际训练需多条序列、平滑与收敛判断。

**Viterbi。** 初值 $\delta_1=(0.06,0.32)$。第二步：

$$
\delta_2(1)=0.9\cdot\max(0.06\cdot0.7,\,0.32\cdot0.4)=0.9\cdot0.128=0.1152,\quad \psi_2(1)=2,
$$

$$
\delta_2(2)=0.2\cdot\max(0.06\cdot0.3,\,0.32\cdot0.6)=0.2\cdot0.192=0.0384,\quad \psi_2(2)=2.
$$

终态取 1（$0.1152>0.0384$），回溯得 $z_2^*=1$、$z_1^*=\psi_2(1)=2$，最优路径 $(2,1)$，联合概率 $0.1152$。作为对比，所有路径的概率之和为 $0.195$，其中路径 $(2,1)$ 占约 59%；逐位置后验 $\gamma$ 也都指向 $(2,1)$，本例中两者一致；但上面的说明已给出一般的反例条件。

## 变体与比较：事件模型、HMM/CRF 与一般概率图模型

| 朴素贝叶斯事件模型 | 似然假设 | 特征表示 | 优点 | 局限与典型场景 |
| --- | --- | --- | --- | --- |
| Bernoulli NB | 每个词是否出现，$P(X_j=1\mid c)$ | 二值指示向量 | 对短文本/小词表直接；显式建模缺失词 | 忽略词频与长度；长文档上负证据过多；文本分类需特征选择 |
| Multinomial NB | 词袋计数，$\prod_t P(w_t\mid c)$ | 词频/tf-idf 计数 | 训练/预测快、高维稀疏友好；文本分类强基线 | 忽略词序与位置；文档长度影响对数似然；需平滑 |
| Gaussian NB | 每类每特征高斯 | 连续特征 | 连续特征闭式估计；极快 | 单峰高斯假设；相关特征重复计数；方差估计不稳 |
| 多项式/Categorical NB | 每特征离散取值的类别分布 | 离散特征（词性、类别值） | 对离散特征自然 | 高基数取值稀疏需平滑；特征独立性假设强 |

| 模型 | 类型 | 观测生成/条件假设 | 归一化 | 训练/推断 | 典型成败场景 |
| --- | --- | --- | --- | --- | --- |
| NB | 生成式静态 | 给定类别特征条件独立 | 对类别求和 | 计数 O(nd)；预测 O(Kd) | 文本/高维离散基线；概率常过自信 |
| HMM | 生成式序列 | 一阶马尔可夫 + 观测仅依赖当前状态 | 对路径求和（全局） | 前向–后向/EM O(TK²) | 语音、生物序列、可解释标注；特征受限、假设强 |
| MEMM | 判别式序列 | 局部条件 $P(y_t\mid y_{t-1},x)$ | 每个时刻局部归一化 | 局部分类器/前向算法 | 特征丰富但易标签偏置；长程依赖弱 |
| 线性链 CRF | 判别式序列 | 链上条件因子分解，观测可全局使用 | 全局配分函数 $Z(x)$ | 前向–后向梯度 + 优化；解码 Viterbi | 序列标注强基线；训练慢、需完整标注 |
| 一般概率图模型 | 生成/判别皆可 | 图结构条件独立（d-分离） | 依模型而定 | 变量消去/信念传播随树宽指数；近似/采样 | 一般推断归 [贝叶斯 PGM](unit:fnd.ml.bayes.foundations)；因果图归 [因果图](unit:fnd.ml.causal.graphs) |

**边界说明。** 本单元覆盖 NB、HMM 与 CRF 的**一般定义、推导、推断与生成式/判别式对照**；以下内容分别归属相邻单元，避免重复：文本分类中的 TF-IDF、词袋、特征选择与朴素贝叶斯应用见 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass) 与 [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear)；NLP 中 HMM、Viterbi 与序列标注工程、CRF 与神经序列标注见 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) 与 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)；一般概率图模型的变量消去、置信传播、因子图与模型比较见 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)；马尔可夫链的混合时间与遍历理论见 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)；校准与指标见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)。

## 成立条件、反例与常见误区

1. **误区：「朴素贝叶斯的条件独立假设必须成立，否则分类一定失败。」** 假设几乎从不严格成立，但 NB 在许多高维离散分类（如文本）中仍有竞争力的分类准确率，因为它只需类别排序正确、由强偏差换取低方差。反例与限制：重复/高度相关特征会把同一证据多次累加，使后验概率过度自信；当相关性随类别变化或分布偏移时，排序也会失效。应把 NB 当强基线并校准概率，而不是相信其原始后验。
2. **误区：「朴素贝叶斯的概率输出可以直接用于风险决策。」** NB 的对数似然比相加在独立假设下正确，但真实特征相关时似然比被重复计算；校准曲线可能明显偏离对角线。需要概率时应用校准（Platt/保序/温度）并在验证集/偏移数据上检查 ECE、Brier 或对数损失（见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)）。
3. **误区：「零计数只是训练集太小，直接设零即可。」** 零计数会导致测试样本后验为 0 或 $-\infty$ 对数似然，且对模型选择/EM 造成不可恢复的零概率。必须用 Add-$\alpha$/Laplace 或先验平滑；平滑强度 $\alpha$ 需按验证集选择，平滑太强会抹平有信息的稀有特征。HMM 的离散发射概率同样需要平滑，否则未观测符号的序列似然为 0。
4. **误区：「HMM 的前向算法已经给出每个时刻的最优状态。」** 前向 $\alpha_t(j)$ 是 $P(x_{1:t},z_t=j)$ 的未归一化联合量，不是 $P(z_t=j\mid x_{1:T})$；后者需要前向×后向再归一化。Viterbi 的 $\delta_t(j)$ 是对路径取 max 的联合量，也不是边缘后验；逐时刻取 $\arg\max_j\gamma_t(j)$ 与 Viterbi 路径可能不同（见推导三的反例）。
5. **误区：「Viterbi 找到的路径在每个位置都是最可能的。」** Viterbi 最大化整条路径的联合概率；逐位置最可能由 $\gamma_t$ 决定，两者目标不同。任务若关心整条序列的联合一致性（如合法路径/全局约束），用 Viterbi；若关心每个位置的 0-1 错误率，逐位置后验最小错误率解码可能更合适（或做期望损失解码）。
6. **误区：「HMM 的 EM 一定收敛到全局最优，参数也有唯一意义。」** Baum–Welch 只保证观测似然单调不降并收敛到局部最优/驻点；状态标签可任意置换（label switching），初始分布/转移/发射存在不可识别或弱可识别；单个短序列或无平滑时容易过拟合。实践需多起点初始化、正则/伪计数、验证集早停与足够数据；连续发射的协方差需防止奇异。
7. **误区：「CRF 没有假设，所以一定优于 HMM；MEMM 与 CRF 只是写法不同。」** CRF 仍假设链上的条件因子分解与充分特征，且需要完整标签序列；训练需反复前向–后向，计算更贵，标注少或特征设计不当时会过拟合。MEMM 的局部归一化导致标签偏置，与 CRF 的全局归一化在概率语义上不同；反例：一个状态出边很少时，MEMM 可能给它不合理的概率质量，而 CRF 的 $Z(x)$ 让所有路径全局竞争。生成式 HMM 能用无标注序列做 EM、可计算边缘似然与生成样本；判别式 CRF 不能直接生成观测。选择取决于数据量、标注成本、特征与任务，而不是「判别式一定好」。
8. **误区：「HMM 只能用于离散观测/一阶模型；真实序列必须用深度学习。」** HMM 可扩展为高斯/混合发射、高阶马尔可夫、半马尔可夫、自回归观测与切换状态空间模型；一阶假设与观测独立假设是建模选择，违反时需要诊断（如残差自相关、状态数不足、发射分布误设）并扩展模型。深度序列模型（RNN/Transformer/CRF 神经版）在长程依赖与大规模数据上通常更强，但 HMM/CRF 在可解释性、低资源、结构化约束与小样本上仍有价值；神经序列标注的细节见 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)。
9. **边界：类别不平衡、分布偏移与标签偏移。** NB 的类别先验在测试分布变化时会使后验偏移；HMM 的发射/转移在领域偏移下失配；CRF 的条件分布也会受 $P(x)$ 偏移影响。生成式 NB 在标签偏移下可用先验调整，但需要目标域先验或估计；协变量偏移下重要性加权可能导致高方差。相关方法见 [分布偏移的类型、假设与可识别性](unit:fnd.ml.shift.taxonomy) 与 [重要性加权、协变量偏移与领域适应](unit:fnd.ml.shift.correction)。

## 前沿与开放问题

NB/HMM/CRF 的经典理论已成熟，2024 年后的研究更多出现在**理论保证、统计估计与经典方法在现代数据管道/基础模型时代的再评估**：

- **无混合时间假设的马尔可夫链估计。** HMM 的学习与推断误差界通常依赖隐藏马尔可夫链的混合时间；混合时间可能随状态数或转移结构急剧增大。2026 年预印本《Mixing-Agnostic Estimation of Markov Chains》研究不依赖混合时间的估计方法（[Bensimon et al., 2026](source:bensimon-mixing-2026)，arXiv 预印本）。它与 HMM 的关系是理论层面的：若能去掉混合时间依赖，可能改善慢混合隐藏链的样本复杂度分析；但该工作针对一般马尔可夫链估计，是否直接适用于 HMM 参数学习、发射矩阵估计与有限样本常数仍需验证，预印本阶段的结论不应写成定论。
- **马尔可夫相关数据的集中不等式。** 2025 年预印本《Matrix Moment and Concentration Inequalities for Martingales and Ergodic Markov Chains with Applications in Statistical Learning》给出鞅与遍历马尔可夫链的矩阵矩/浓度不等式（[Peng et al., 2025](source:peng-matrix-concentration-2025)，arXiv 预印本），为序列模型泛化与经验过程分析提供工具。开放问题包括常数是否紧、对非遍历/慢混合链的适用性、与 HMM 隐状态后验/EM 有限样本界的关系；这是概率与统计学习交叉的前沿，不是 HMM 特定算法。
- **经典文本分类基线的再评估。** 2026 年 KONVENS 接收的共享任务论文把经典机器学习、现代编码器与少样本 LLM 放在同一德语攻击性语言检测评测中比较（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)，同行评议）。对 NB/线性词袋基线而言，这提示「小数据、可解释、低算力」仍有现实价值；开放问题包括公平调参、概率校准、类别定义与标注噪声、跨语言/跨领域迁移以及少样本 LLM 的方差；不能据此推断 NB 在所有现代任务上都优于深度模型。文本专用结论见 [文本分类与经典分类](topic:fnd.nlp.textclass)。
- **分布偏移下的生成式与判别式模型。** 2026 年分布偏移综述把经典标签偏移/协变量偏移与基础模型偏移统一（[Khan & Syed, 2026](source:khan-2026-shift-survey)，arXiv 预印本）：生成式 NB 在标签偏移下可用先验校正，但条件似然/特征在协变量偏移下失配；CRF/HMM 的发射与转移也会偏移。如何在偏移下校准序列模型、结合少量目标域标注与无标注数据、并给出可检验保证，仍是开放问题。与 RAG/重排等应用的接口见 [检索重排](topic:app.rag.rerank) 与 [评估理论](topic:ev.eval.theory)，本单元不展开应用层。

## 自测与面试追问

1. **概念题**：朴素贝叶斯为什么能在条件独立假设明显不成立时仍取得不错的分类准确率？它的概率输出为什么常常不可靠？  
   *要点*：强假设降低方差、参数只需类别条件计数，高维离散分类中偏差–方差权衡有利；特征相关时同一证据被重复计算，对数似然比被放大，后验过度自信（重复特征例子：对数似然比从 $\log3$ 变 $2\log3$，后验从 0.75 变 0.9），但只要排序不反转，$\arg\max$ 仍可能正确。概率可靠需校准。
2. **推导题**：写出 HMM 的联合分布，推导前向递推 $\alpha_t(j)=\sum_i\alpha_{t-1}(i)A_{ij}B_j(x_t)$，并说明为什么直接枚举 $K^T$ 条路径不可行、前向–后向如何把代价降到 $\mathcal O(TK^2)$；后向变量与前向变量如何得到 $\gamma_t$ 与 $\xi_t$。  
   *要点*：利用一阶马尔可夫与观测条件独立按 $z_{t-1}$ 分解；枚举指数，动态规划每步共享 $K^2$ 转移；$\gamma_t(i)=\alpha_t(i)\beta_t(i)/P(x)$，$\xi_t(i,j)=\alpha_t(i)A_{ij}B_j(x_{t+1})\beta_{t+1}(j)/P(x)$；需 log 域/缩放防止下溢。$P(x)=\sum_i\alpha_T(i)$。
3. **计算题**：沿用示例二的参数与观测 $x_1=B,x_2=A$，若把发射参数改为 $B_2(A)=0.6$、$B_2(B)=0.4$（其余不变），重新计算 $P(x)$ 与 Viterbi 路径；并说明若改用逐位置后验最大，结果是否一致。  
   *要点*：先更新初值 $\alpha_1(1)=0.6\cdot0.1=0.06$、$\alpha_1(2)=0.4\cdot0.4=0.16$；再算 $\alpha_2(1)=0.9(0.06\cdot0.7+0.16\cdot0.4)=0.9\cdot0.106=0.0954$、$\alpha_2(2)=0.6(0.06\cdot0.3+0.16\cdot0.6)=0.6\cdot0.114=0.0684$，故 $P(x)=0.1638$。Viterbi 中 $\delta_1=(0.06,0.16)$，$\delta_2(1)=0.9\max(0.042,0.064)=0.0576$、$\delta_2(2)=0.6\max(0.018,0.096)=0.0576$，两条路径 $(2,1)$ 与 $(2,2)$ 并列，需要 tie-break；后验解码需用新参数重新算 $\beta$ 与 $\gamma$，不能沿用旧值。考察点是初值随发射参数联动、并列处理与数值稳定性。
4. **应用题**：你要做命名实体识别（NER），候选模型是 HMM、线性链 CRF 和 BiLSTM-CRF/Transformer。请从特征、假设、标注需求、训练与推断代价、可解释性五方面比较，并说明何时选择哪一个。  
   *要点*：HMM 生成式、假设强、计数/EM 快、可解释但特征仅当前状态/转移、难用重叠词形特征；CRF 判别式、全局归一化、可用前后缀/上下文/词形等丰富特征、需完整标注、前向–后向训练较慢但仍是强基线；神经 CRF 可端到端学表示但需大量数据/算力、可解释性弱、易受预训练与偏移影响；低资源可解释/概率生成选 HMM/CRF，大数据选神经；序列标注工程细节见 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) 与 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)。
5. **设计题**：垃圾邮件过滤从朴素贝叶斯切换到逻辑回归后，离线准确率上升但线上误杀率（把正常邮件判为垃圾）显著增加，且分布随时间变化。请给出诊断步骤与改进方案。  
   *要点*：先检查类别先验/阈值与代价矩阵（误杀代价高，不能只看准确率）；检查 NB 的平滑/事件模型与逻辑回归的正则/特征工程、校准曲线与阈值；按时间划分验证并监控特征/标签漂移与子群误杀；可用代价敏感学习、阈值调整、校准、重要性加权或定期重训；NB 与逻辑回归的取舍及文本应用见 [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear)、[指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration) 与 [分布偏移类型](unit:fnd.ml.shift.taxonomy)。

## 参考资料与覆盖检查

- Bishop, *Pattern Recognition and Machine Learning*（2006）：概率图模型、隐马尔可夫模型、条件随机场（[bishop-prml](source:bishop-prml)）。
- Jurafsky & Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：HMM、Viterbi 与序列标注、朴素贝叶斯文本分类（[slp3](source:slp3)）。
- McCallum & Nigam, *A Comparison of Event Models for Naive Bayes Text Classification*（1998）：Bernoulli 与 Multinomial 事件模型比较（[mccallum-nigam-1998](source:mccallum-nigam-1998)）。
- Bensimon et al., *Mixing-Agnostic Estimation of Markov Chains*（2026）：不依赖混合时间的马尔可夫链估计（[bensimon-mixing-2026](source:bensimon-mixing-2026)，arXiv 预印本）。
- Peng et al., *Matrix Moment and Concentration Inequalities for Martingales and Ergodic Markov Chains with Applications in Statistical Learning*（2025）：马尔可夫链/鞅的矩阵浓度不等式（[peng-matrix-concentration-2025](source:peng-matrix-concentration-2025)，arXiv 预印本）。
- Fröhlich et al., *OOM@GermEval 2026*（KONVENS 2026）：经典 ML、现代编码器与少样本 LLM 的文本分类比较（[nlp-textclass-llm-2026](source:nlp-textclass-llm-2026)，同行评议）。

**覆盖检查。** 本单元覆盖知识数据中的四个要点：① 朴素贝叶斯的条件独立假设与拉普拉斯平滑——见「严格定义」「推导一」「示例一」；② HMM 的转移/发射概率与前向–后向算法——见「严格定义」「推导二」「示例二」与复杂度表；③ Viterbi 解码与序列标注——见「推导三」「示例二」及与逐位置后验的解码对比；④ 生成式 $P(x,y)$ 与判别式 $P(y\mid x)$ 的取舍——见「推导四」与生成式/判别式对比表。与相邻单元的边界：NLP 序列标注与 CRF 应用归 [HMM、维特比与序列标注](unit:fnd.nlp.lm.hmm-viterbi) 与 [CRF 与神经序列标注](unit:fnd.nlp.lm.crf-neural-tagging)；文本分类中的 NB/TF-IDF 归 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass) 与 [朴素贝叶斯、逻辑回归与线性文本分类](unit:fnd.nlp.textclass.nb-linear)；一般概率图模型推断归 [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)；马尔可夫链混合理论归 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)；SVM/核方法归 [支持向量机、间隔与核技巧](unit:fnd.ml.classical.svm-kernel)；树与集成归 [决策树、随机森林与梯度提升](unit:fnd.ml.classical.trees-ensembles)。版本复核日期为 2026-12-23。
