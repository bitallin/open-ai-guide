---
uid: fnd.ml.bayes.bnn
kind: unit
title: 贝叶斯神经网络、不确定性分解与校准
description: "把权重后验带到深度网络：推导拉普拉斯近似、Bayes by Backprop 与重参数化 ELBO，解释 MC Dropout、深度集成的贝叶斯近似语义，并将认知/偶然不确定性、校准与 OOD 检测与决策边界对齐。"
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

一个用交叉熵训练的标准神经网络，在训练集上准确率很高，但在一个明显不属于训练分布的手写数字或医学影像上，它也常会给出 99% 的自信预测。**问题不是网络“算错了”，而是它只输出一个点估计，没有表达“这个预测有多可靠、数据是否足够、噪声是否本来就大”。** 在医疗诊断、自动驾驶、科学预测与大语言模型生成中，错误的高置信比“已知自己不知道”更危险。贝叶斯神经网络（Bayesian neural network, BNN）试图把 [贝叶斯推断](unit:fnd.ml.bayes.foundations) 的后验思想带入深度网络：给权重 $W$ 一个先验，用数据得到后验 $p(W\mid D)$，对新输入 $x_*$ 计算

$$
p(y_*\mid x_*,D)=\int p(y_*\mid x_*,W)\,p(W\mid D)\,dW .
$$

这个积分对拥有百万甚至十亿权重的网络完全无法解析计算，于是出现几条近似路线：**拉普拉斯近似**在 MAP 附近用高斯近似后验；**Bayes by Backprop** 用变分推断与重参数化学习权重分布；**MC Dropout** 在测试时保留 Dropout 并做多次随机前向；**深度集成**训练多个独立网络并平均预测。它们的目标不只是提高准确率，而是获得可分解、可校准、用于 OOD 检测与选择性预测的不确定性。

学完本单元，你应能：

1. 写出 BNN 的后验、后验预测积分及其不可解性，说明它与 [变分推断](unit:fnd.ml.bayes.vi)、[高斯过程](unit:fnd.ml.bayes.gp) 的联系；
2. 推导拉普拉斯近似的高斯后验、GGN/Fisher 近似与预测方差，说明 $(K^{-1}+W)$ 式思想在权重空间的对应；
3. 推导 Bayes by Backprop 的 ELBO 与重参数化梯度、局部重参数化技巧，以及 MC Dropout 与深度集成的近似语义；
4. 推导回归与分类的认知/偶然不确定性分解，解释其可识别性局限；
5. 定义校准（ECE、Brier、NLL）、OOD 检测指标与选择性预测，评价不同后验近似方法的边界与争议。

## 先修与直觉

先修包括：

- [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations)：先验、后验、后验预测与模型比较；
- [变分推断、ELBO 与黑盒变分](unit:fnd.ml.bayes.vi)：ELBO、平均场、重参数化梯度与 mode-seeking；
- [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)：函数空间后验、核与拉普拉斯近似（GP 分类）；
- [神经网络与反向传播](topic:fnd.dl.neural) 与 [输出层、损失函数与概率校准](unit:fnd.dl.neural.loss-output)：网络结构、交叉熵、softmax 与校准基础；
- [模型评估与统计推断](topic:fnd.ml.statistics)：Brier、ECE、可靠性图与验证集评估的指标基础；
- [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)：Laplace 的 Hessian 与 GGN 近似推导。

**直觉一：权重后验 → 预测分布 → 两类不确定性。** 在函数空间里，后验 $p(W\mid D)$ 对应“很多可能的函数”。对某个输入 $x_*$，不同权重给出不同预测；这些预测之间的分歧反映**认知不确定性（epistemic uncertainty）**：数据不足或模型没见过类似样本。另一方面，即便给定真实权重，观测本身也可能带噪声（标签错误、传感器噪声、图像模糊），这部分是**偶然不确定性（aleatoric uncertainty）**：同一输入下结果的固有随机性，增加同类数据也不会消失。预测总方差可近似写为

$$
\underbrace{\operatorname{Var}(y_*\mid x_*,D)}_{\text{总不确定性}}
=\underbrace{\mathbb E_{W\sim q}[\sigma^2(x_*,W)]}_{\text{偶然：观测噪声}}
+\underbrace{\operatorname{Var}_{W\sim q}[\mu(x_*,W)]}_{\text{认知：模型分歧}},
$$

其中 $q(W)$ 是后验或其近似。分类没有“方差”，但可以类似地用熵分解：总预测熵 = 期望样本熵（偶然）+ 互信息 $I(y;W\mid x_*,D)$（认知）。

**直觉二：不同近似方法是在不同位置做“高斯/采样”。** 拉普拉斯在权重 MAP 附近把后验近似成高斯；Bayes by Backprop 显式选择一个变分分布 $q_\phi(W)$（常为平均场高斯）并最大化 ELBO；MC Dropout 把训练时的 Dropout 随机性带进测试时，用多个 mask 子网络近似后验样本；深度集成则用多个不同初始化的网络作为“函数后验粒子”。它们都不是精确后验；共享的实用原则是：**用多个合理的模型/权重解释数据，分歧大的地方应更不确定**。

**直觉三：校准与不确定性不是一回事。** 一个模型说“有 80% 把握”时，如果在所有说 80% 的样本中确实约 80% 正确，则它（在该数据分布上）校准良好；但它可能“既校准又无用”——例如对所有样本都报先验概率，ECE 可以很低却没有区分能力。不确定性质量还要求**锐度（sharpness）**、OOD 敏感性、认知/偶然区分与对决策风险的正确排序。温度缩放可以改善分布内校准，却不产生认知不确定性，也不保证 OOD 检测。

**直觉的边界。** 第一，认知/偶然分解依赖模型与近似后验的假设，真实数据中二者并不自动可识别；模型可能把“没见过”归为“噪声很大”。第二，MC Dropout 与深度集成常被称作“贝叶斯近似”，但其先验、变分族与后验语义有额外假设；深度集成往往在 OOD 与校准上很强，却不等于从精确后验抽样。第三，后验近似质量很难直接度量：高维权重空间没有真值参照，ELBO 高不保证校准好。第四，MC dropout 只在测试时开启 dropout 才能给出多样性，且采样数、dropout rate 与网络结构都会影响结果。第五，在分布偏移下，BNN 可能对 OOD 输入仍自信；检测需要额外验证。

<figure class="theory-figure">
<svg viewBox="0 0 700 280" role="img" aria-labelledby="bnn-fig-title bnn-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="bnn-fig-title">认知不确定性与偶然不确定性的区间示意</title>
<desc id="bnn-fig-desc">横轴为输入，纵轴为输出；训练数据区域附近内层浅色带表示近似恒定的偶然噪声，外层带在远离数据处显著变宽表示认知不确定性；右侧分布外区域的预测均值回到较平缓状态而总不确定性扩大。</desc>
<line x1="45" y1="235" x2="660" y2="235" stroke="#586779" stroke-width="1.4"/>
<line x1="45" y1="30" x2="45" y2="235" stroke="#586779" stroke-width="1.4"/>
<line x1="45" y1="140" x2="660" y2="140" stroke="#8aa0b3" stroke-width="1" stroke-dasharray="5 4"/>
<path d="M65,185 C120,170 160,158 210,148 C260,138 290,112 330,112 C370,112 400,135 440,152 C490,172 550,184 660,205 L660,225 C550,205 490,200 440,182 C400,165 370,140 330,138 C290,138 260,163 210,176 C160,187 120,199 65,212 Z" fill="#b0553c" opacity="0.13"/>
<path d="M65,166 C120,152 160,143 210,133 C260,123 290,99 330,99 C370,99 400,123 440,141 C490,162 550,174 660,194 L660,216 C550,196 490,181 440,163 C400,145 370,124 330,124 C290,124 260,149 210,161 C160,167 120,181 65,190 Z" fill="#057465" opacity="0.18"/>
<path d="M65,176 C120,161 160,150 210,140 C260,130 290,106 330,106 C370,106 400,129 440,146 C490,167 550,179 660,199" fill="none" stroke="#152234" stroke-width="2.4"/>
<circle cx="170" cy="153" r="4.5" fill="#152234"/>
<circle cx="280" cy="120" r="4.5" fill="#152234"/>
<circle cx="380" cy="119" r="4.5" fill="#152234"/>
<text x="350" y="22" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">预测不确定性分解（示意）</text>
<text x="175" y="254" font-size="11" fill="#586779" font-family="sans-serif">训练数据覆盖区域</text>
<text x="565" y="254" font-size="11" fill="#586779" font-family="sans-serif">远离数据 / OOD</text>
<text x="470" y="132" font-size="11" fill="#b0553c" font-family="sans-serif">总不确定性 = 偶然 + 认知</text>
<text x="360" y="102" font-size="11" fill="#057465" font-family="sans-serif">偶然（噪声）</text>
<text x="80" y="48" font-size="11" fill="#586779" font-family="sans-serif">y</text>
</svg>
<figcaption>

图 1：认知不确定性与偶然不确定性的概念示意（非精确计算）。内层带对应观测噪声，即使增加同分布数据也基本不变；外层带随数据覆盖减少而变宽，体现模型参数后验的分歧。实际估计依赖具体模型（异方差似然、BNN、集成、MC Dropout）与数据；若模型把不确定性错误归因，内层/外层的形状也会失真。

</figcaption>
</figure>

## 定义、符号与假设

**BNN 的基本定义。** 设数据 $D=\{(x_i,y_i)\}_{i=1}^n$，网络 $f_W$ 由权重 $W$ 参数化。给定权重先验 $p(W)$（常见为各层权重的独立高斯）与似然 $p(y\mid x,W)$（回归高斯或分类 softmax/Bernoulli），后验与预测为

$$
p(W\mid D)=\frac{p(D\mid W)p(W)}{p(D)},\qquad
p(y_*\mid x_*,D)=\int p(y_*\mid x_*,W)\,p(W\mid D)\,dW .
$$

分母 $p(D)=\int p(D\mid W)p(W)dW$ 与积分在权重维度 $d$ 极大时通常不可解析计算。与 [高斯过程](unit:fnd.ml.bayes.gp) 的函数空间视角不同，BNN 在权重空间做贝叶斯推断；两者在特定线性/无限宽极限下可对应（见推导 1）。

**拉普拉斯近似（Laplace approximation）。** 令 $\hat W=\arg\max_W \log p(W\mid D)$ 为 MAP（或后验模式），并定义负对数后验 Hessian

$$
H=-\nabla_W^2\log p(W\mid D)\big|_{W=\hat W}.
$$

若 $\hat W$ 在内部且 $H\succ0$，在 $\hat W$ 处二阶泰勒展开并归一化得到

$$
q_{\mathrm{Laplace}}(W)=N\bigl(\hat W,\,H^{-1}\bigr),
\qquad
H=\nabla_W^2\big[-\log p(W)\big]+\sum_{i=1}^n\nabla_W^2\big[-\log p(y_i\mid x_i,W)\big].
$$

高维中完整 Hessian 不可行，常用对角近似、Kronecker 分解（K-FAC）、分层分块或**最后一层拉普拉斯**：固定特征提取器，只对最后一层权重做拉普拉斯近似，此时维度较小且 Hessian 可精确计算。对非高斯似然，数据 Hessian 可用广义 Gauss–Newton（GGN）近似：

$$
H_{\mathrm{data}}\approx\sum_{i=1}^n J_i^\top \Lambda_i J_i,
$$

其中 $J_i=\partial f(x_i,W)/\partial W|_{W=\hat W}$（输出/logit 对权重的 Jacobian），$\Lambda_i$ 是损失对输出的二阶导数矩阵（回归平方损失为 $I/\sigma^2$，分类交叉熵为 $\operatorname{diag}(p_i)-p_ip_i^\top$ 等）。GGN 忽略网络输出对权重的二阶导项，保持半正定、可用矩阵-向量积与随机估计。拉普拉斯后验预测可通过线性化输出或从 $N(\hat W,H^{-1})$ 抽样做 MC 平均得到；证据可用拉普拉斯近似 $\log p(D)\approx \log p(D,\hat W)+\frac d2\log2\pi-\frac12\log|H|$（先验需正常归一化）来估计，但同样是局部近似。

**Bayes by Backprop 与变分 BNN。** 选择变分分布 $q_\phi(W)$（常为平均场高斯 $q_\phi(W)=\prod_{k=1}^d N(\mu_k,\sigma_k^2)$、尺度混合高斯或结构化近似），最大化 ELBO：

$$
\mathcal L(\phi)
=\mathbb E_{q_\phi(W)}\big[\log p(D\mid W)\big]
-\mathrm{KL}\bigl(q_\phi(W)\|p(W)\bigr).
$$

权重先验常取 $p(W)=\prod_k N(0,1)$（或按层尺度、尺度混合先验）；对平均场高斯与标准正态先验，KL 有闭式

$$
\mathrm{KL}\bigl(q_\phi\|p\bigr)
=\frac12\sum_{k=1}^d\left(\mu_k^2+\sigma_k^2-\log\sigma_k^2-1\right).
$$

训练目标通常写成小批量重缩放似然 $\frac{N}{B}\sum_{i\in S}\mathbb E_q[\log p(y_i\mid x_i,W)]-\mathrm{KL}(q\|p)$；对分类 $p(y_i\mid x_i,W)$ 为 softmax 概率，对回归为高斯密度（异方差时可让网络输出均值与方差）。训练后用 $q_\phi$ 的样本做后验预测平均。**局部重参数化**对全连接层把权重噪声转化为每个样本、每个激活的噪声，降低梯度方差。

**MC Dropout。** 在训练时以概率 $p$ 随机置零隐单元（Dropout）属于正则化；**测试时也保持 Dropout 开启**，对同一输入做 $T$ 次独立随机前向，得到预测集合 $\{p_t(y\mid x_*)\}_{t=1}^T$ 或回归输出 $\{(\mu_t,\sigma_t^2)\}$，用其平均与离散程度近似后验预测：

$$
\bar p(y\mid x_*)=\frac1T\sum_{t=1}^T p_t(y\mid x_*),
$$

回归时不只平均均值，还要把各样本的输出方差纳入总不确定性：

$$
\bar\mu=\frac1T\sum_t\mu_t,\qquad
\widehat{\operatorname{Var}}(y\mid x_*)
=\frac1T\sum_t \hat\sigma_t^2+\frac1T\sum_t(\mu_t-\bar\mu)^2.
$$

MC Dropout 的贝叶斯解释来自“Dropout 训练目标近似于某个变分分布下的 KL + 数据项”：mask 采样对应从近似权重后验抽样，dropout rate 与权重衰减共同决定先验尺度；但这个对应是近似的，受网络结构、dropout 位置、正则化、训练轮数与采样数 $T$ 影响。

**深度集成（deep ensembles）。** 训练 $M$ 个独立网络 $\{W_m\}_{m=1}^M$（不同随机初始化、数据顺序/增强/小批量噪声），预测为混合分布

$$
p_{\mathrm{ens}}(y\mid x_*)=\frac1M\sum_{m=1}^M p(y\mid x_*,W_m).
$$

它没有显式的权重先验或贝叶斯归一化常数，但不同网络的函数分歧可作为认知不确定性的近似；其方差/熵分解公式与把 $q$ 取为等权经验分布的 BNN 相同。经验上深度集成在分布内校准、分布偏移与 OOD 检测上通常很强，但代价是 $M$ 倍训练与推理，且其与贝叶斯后验的理论关系仍有争议。

**不确定性分解的正式定义。** 对回归，给定近似后验 $q(W)$ 与异方差高斯似然 $p(y\mid x,W)=N(\mu_W(x),\sigma_W^2(x))$，有

$$
\mathbb E_{q}[y\mid x]=\mathbb E_q[\mu_W(x)],\qquad
\operatorname{Var}_q(y\mid x)
=\mathbb E_q[\sigma_W^2(x)]+\operatorname{Var}_q[\mu_W(x)].
$$

第一项为**偶然（aleatoric）不确定性**，第二项为**认知（epistemic）不确定性**。对分类，令 $\bar p(y\mid x)=\mathbb E_q[p(y\mid x,W)]$（softmax 概率），定义

$$
H(\bar p)=-\sum_c \bar p_c\log\bar p_c
\quad\text{（总不确定性）},
$$

$$
\mathbb E_q[H(p_W)]\quad\text{（偶然/数据不确定性）},
\qquad
I(y;W\mid x,D)=H(\bar p)-\mathbb E_q[H(p_W)]
\quad\text{（认知/模型不确定性）}.
$$

这些恒等式成立只需 $q$ 是某个概率分布与似然正确；但**它们不保证认知/偶然的分离在统计上可识别**：有限数据下，模型可能将“没见过的区域”归为高 aleatoric，或将数据噪声归为高 epistemic；异方差网络（Kendall–Gal 等）通过同时输出 $\mu$ 与 $\sigma^2$ 学习 aleatoric，但需要重复/足够噪声数据与正确模型设定，OOD 时也可能失败。

**校准的定义。** 对分类器，给定预测概率 $\hat p_i$ 与真实标签 $y_i$，将预测按置信度分成 $M$ 个区间 $B_m$，令 $\operatorname{acc}(B_m)$ 为区间内准确率、$\operatorname{conf}(B_m)$ 为平均置信度，定义**期望校准误差**

$$
\mathrm{ECE}=\sum_{m=1}^M\frac{|B_m|}{n}\big|\operatorname{acc}(B_m)-\operatorname{conf}(B_m)\big|.
$$

校准好指 $\operatorname{acc}(B_m)\approx\operatorname{conf}(B_m)$；**Brier 分数** $\frac1n\sum_i\sum_c(\hat p_{ic}-\mathbb 1[y_i=c])^2$ 与**负对数似然（NLL）** 是 proper scoring rules，同时反映校准与锐度。**温度缩放**在验证集上优化标量 $T>0$，用 $\operatorname{softmax}(z/T)$ 调整置信度，通常能改善分布内 ECE 与 NLL，但不改变模型排序、不产生认知不确定性，也不保证 OOD 或分布偏移下的校准。对回归，校准可通过覆盖概率、预测区间与分位数校准检查。

**OOD 检测与选择性预测。** 给定输入 $x$，常用分数包括预测熵 $H(\bar p)$、互信息 $I(y;W\mid x,D)$、预测方差、最大 softmax 概率、energy score $E(x)=-T\log\sum_c e^{z_c/T}$ 或特征距离；评估用 AUROC、AUPR、FPR@95TPR 等（具体定义与评估协议见 [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective)）。**选择性预测**在不确定性高时拒绝预测（弃权），以覆盖率-风险曲线评估，而非只看平均准确率；保形预测（conformal prediction）可在交换性假设下提供边际覆盖保证，但与 BNN 后验是不同框架。认知不确定性理想上应在 OOD 上升高、随数据增加下降，但这依赖模型与近似质量，不能假定总是成立。

**假设清单。** BNN 近似都依赖：先验选择（尺度与结构影响后验与不确定性）；似然正确（异方差模型对噪声结构假设）；近似后验族与优化（平均场忽略权重相关、拉普拉斯局部高斯、MC Dropout 的 Bernoulli 近似）；数据 i.i.d./交换性（校准与覆盖依赖训练/测试同分布）；OOD 定义与阈值；评估所用的验证集代表性。若数据分布偏移或标签噪声大，上述保证会削弱。

## 推导：后验预测、变分 BNN、拉普拉斯与不确定性分解

### 1. BNN 后验预测与不可解性

由贝叶斯公式，$p(W\mid D)=p(D\mid W)p(W)/p(D)$，其中 $p(D\mid W)=\prod_i p(y_i\mid x_i,W)$（给定 $W$ 样本条件独立）；预测积分

$$
p(y_*\mid x_*,D)=\int p(y_*\mid x_*,W)\frac{p(D\mid W)p(W)}{p(D)}dW.
$$

对 $d$ 个权重的网络，$p(D)=\int p(D\mid W)p(W)dW$ 与 $p(y_*\mid x_*,D)$ 都涉及 $d$ 维积分，通常没有闭式；即使 MCMC，对百万维权重采样也极昂贵且难以诊断。**与 GP 的联系**：若只对最后一层线性权重做贝叶斯推断，固定特征 $\phi(x)$，先验 $w\sim N(0,\Sigma_w)$，则 $f(x)=w^\top\phi(x)$ 的分布是均值为 0、核为 $k(x,x')=\phi(x)^\top\Sigma_w\phi(x')$ 的 GP，预测正是 GP 回归的闭式结果；这说明“最后一层贝叶斯”与 GP 对应，但深层特征提取器固定时如此，端到端 BNN 不等同于在输入空间选一个固定核。无限宽网络的贝叶斯极限也会收敛到某个 GP（核取决于结构），但有限宽网络学习特征、后验未必高斯；这与 [无限宽极限、神经正切核与特征学习](unit:fnd.dl.theory.ntk) 中的 NTK 是不同的极限概念。

### 2. 拉普拉斯近似推导

在 $\hat W=\arg\max_W \log p(W\mid D)$ 处，设 $H=-\nabla_W^2\log p(W\mid D)|_{\hat W}\succ0$。二阶泰勒展开：

$$
\log p(W\mid D)
\approx \log p(\hat W\mid D)
-\frac12(W-\hat W)^\top H(W-\hat W)
$$

（一阶项因 MAP 梯度为零而消失）。两边取指数：

$$
p(W\mid D)\approx p(\hat W\mid D)
\exp\!\left(-\frac12(W-\hat W)^\top H(W-\hat W)\right).
$$

与多元高斯 $N(\mu,\Sigma)$ 的核 $\exp(-\frac12(W-\mu)^\top\Sigma^{-1}(W-\mu))$ 比较，得 $\mu=\hat W$、$\Sigma=H^{-1}$；归一化给出 $q_{\mathrm{Laplace}}(W)=N(\hat W,H^{-1})$。其中

$$
H=-\nabla_W^2\log p(W\mid D)|_{\hat W}
=-\nabla_W^2\log p(W)|_{\hat W}
+\sum_{i=1}^n\nabla_W^2\big[-\log p(y_i\mid x_i,W)\big]_{\hat W}.
$$

对平方损失 $-\log p(y_i\mid x_i,W)=\frac{1}{2\sigma^2}(y_i-\mu_W(x_i))^2+\text{const}$，Hessian 为 $\frac1{\sigma^2}\big[\nabla_W\mu\,\nabla_W\mu^\top+(y_i-\mu_W)\nabla_W^2\mu\big]$；GGN 丢弃第二项得 $\frac1{\sigma^2}J_iJ_i^\top$。对多分类交叉熵，输出对 logits 的 Hessian 为 $\operatorname{diag}(p)-pp^\top$，GGN 近似为 $J_i^\top(\operatorname{diag}(p_i)-p_ip_i^\top)J_i$。GGN 半正定且不需要二阶网络导数，适合大规模；完整 Hessian 计算 $O(d^3)$ 存储 $O(d^2)$，对角近似 $O(d)$ 但忽略权重相关，K-FAC/分块折中。最后一层拉普拉斯（LLLA）只对最后一层 $d_{\mathrm{last}}$ 维权重计算 Hessian，其他层固定；实践中能处理许多大模型并改善不确定性，但若特征提取器本身不适配新分布，仍无法检测 OOD；其方差也不包含被固定层的不确定性。

**预测。** 回归若输出为 $\mu_W(x_*)$，近似后验下预测均值 $\mathbb E_q[\mu_W(x_*)]$ 与方差 $\operatorname{Var}_q[\mu_W(x_*)]$；线性化 $\mu_W(x_*)\approx \mu_{\hat W}(x_*)+g_*^\top(W-\hat W)$，其中 $g_*=\nabla_W\mu_W(x_*)|_{\hat W}$，则认知方差近似 $g_*^\top H^{-1}g_*$，再加观测噪声（若似然中估计）。分类可对 logits 做线性化得到高斯分布 $N(\mu_*,\sigma_*^2)$，再用 $\sigma(\mu_*/\sqrt{1+\pi\sigma_*^2/8})$ 或 MC 积分得到概率；也可直接从 $N(\hat W,H^{-1})$ 抽 $S$ 组权重做前向平均。拉普拉斯预测的准确性取决于 MAP 是否代表后验、后验是否近似高斯、Hessian 近似质量与是否忽略多峰；证据近似 $\log p(D)\approx\log p(D,\hat W)+\frac d2\log2\pi-\frac12\log|H|$（其中 $p(D,\hat W)$ 是包含先验的联合密度）也只是局部估计。

### 3. Bayes by Backprop 的 ELBO 与梯度

取 $q_\phi(W)$ 为平均场高斯：$q_\phi(W)=\prod_k N(\mu_k,\sigma_k^2)$，先验 $p(W)=\prod_k N(0,1)$。ELBO：

$$
\begin{aligned}
\mathcal L(\phi)
&=\mathbb E_{q_\phi}\big[\log p(D\mid W)\big]
-\mathrm{KL}\bigl(q_\phi(W)\|p(W)\bigr).
\end{aligned}
$$

**KL 闭式。** 对单变量高斯与 $N(0,1)$：

$$
\mathrm{KL}\bigl(N(\mu,\sigma^2)\|N(0,1)\bigr)
=\int N(w;\mu,\sigma^2)\left[-\log\sigma-\frac{(w-\mu)^2}{2\sigma^2}+\log\sigma_0+\frac{w^2}{2}\right]dw
$$

取 $\sigma_0=1$ 并利用 $\mathbb E[(w-\mu)^2]=\sigma^2$、$\mathbb E[w^2]=\mu^2+\sigma^2$，得

$$
\mathrm{KL}=\frac12\big(\mu^2+\sigma^2-\log\sigma^2-1\big).
$$

对 $d$ 个权重相加即得上式。若先验为 $N(0,\tau^2)$，把 $\log\sigma^2$ 与 $\mu^2,\sigma^2$ 除以 $\tau^2$ 并加常数即可。

**重参数化梯度。** 令 $W=\mu+\sigma\odot\varepsilon$，$\varepsilon\sim N(0,I)$。将 ELBO 对 $\mu_k,\sigma_k$ 求导（先验为标准正态）：

$$
\nabla_{\mu_k}\mathcal L
=\mathbb E_{\varepsilon}\big[\nabla_{W_k}\log p(D\mid W)\big]-\mu_k,
$$

$$
\nabla_{\sigma_k}\mathcal L
=\mathbb E_{\varepsilon}\big[\varepsilon_k\nabla_{W_k}\log p(D\mid W)\big]
-\left(\sigma_k-\frac1{\sigma_k}\right).
$$

推导：数据项中 $\partial W_k/\partial\mu_k=1$、$\partial W_k/\partial\sigma_k=\varepsilon_k$；KL 对 $\mu_k$ 导数为 $\mu_k$，对 $\sigma_k$ 导数为 $\frac12(2\sigma_k-2/\sigma_k)=\sigma_k-1/\sigma_k$。实际用小批量 $S$ 缩放似然：$\log p(D\mid W)\approx\frac{N}{|S|}\sum_{i\in S}\log p(y_i\mid x_i,W)$；用 $M$ 个 Monte Carlo 样本 $\varepsilon^{(1)},\dots,\varepsilon^{(M)}$ 估计期望，得无偏梯度，配合 Adam/随机优化更新 $\phi$。**局部重参数化技巧**：对全连接层 $a_i=\sum_j W_{ij}h_j+b_i$，若 $W_{ij}\sim N(\mu_{ij},\sigma_{ij}^2)$ 独立，则给定 $h$ 时 $a_i$ 服从均值 $\sum_j\mu_{ij}h_j+b_i$、方差 $\sum_j\sigma_{ij}^2h_j^2$ 的高斯；可只抽一次激活噪声而非对每个权重抽样，减少方差与随机数开销（Blundell 等的 Bayes by Backprop 讨论该技巧）。这比得分函数方差低，适合连续高斯权重的变分 BNN。变分族的局限：平均场忽略权重后验相关性，后验预测方差可能低估；mode-seeking 可能集中在单一模式；训练 ELBO 高不保证函数空间不确定性准确。

### 4. MC Dropout 与深度集成的近似语义

**MC Dropout。** 训练时，Dropout 随机 mask $m_l\in\{0,1\}^{d_l}$（元素独立 Bernoulli，保留概率 $1-p_l$）作用在激活上；测试时保留 Dropout，对同一输入采样 $T$ 个 mask，得到 $T$ 个随机子网络输出。近似后验预测为这些输出的经验分布：分类平均 softmax 概率 $\bar p=\frac1T\sum_t p_t$，回归平均 $\mu_t$ 与方差（总方差 = 平均偶然方差 + 均值方差）。其贝叶斯解释：Dropout 训练目标可视为在权重上引入特定近似后验（以 mask 的 Bernoulli 分布近似权重后验）、用单样本 MC 估计 ELBO；dropout rate 与权重衰减共同对应先验分布尺度。但这一等价依赖模型结构与变分族，测试时 Dropout 开启只是提供了“子网络集合”，不是精确后验样本；预测校准可能差，需对 $T$、dropout rate 与深度做验证。优点：几乎零额外训练成本、易实现；缺点：不确定性可能被低估、对超参数敏感、对循环/注意力等结构需专门设计、推理成本随 $T$ 线性增加。

**深度集成。** 训练 $M$ 个独立初始化（可不同数据顺序/增强）的模型，预测分布为等权混合。与 MC Dropout 的共享基础网络不同，集成成员是独立训练的完整网络，分歧来自非凸优化的多解与数据重采样；经验上能提供比单模型更可靠的不确定性、校准与 OOD 检测，但计算/存储成本 $M$ 倍。它不是从某个显式后验抽样，也不保证覆盖所有后验模式；理论上可看作多峰后验的近似粒子或“函数空间中的温度化后验”，但该解释在模型结构、优化与数据条件下仍需谨慎；集成大小 $M$ 通常取 5–10 为实用折中，更多成员收益递减。集成与 MC Dropout 都可套用相同的不确定性分解公式，只是 $q(W)$ 取经验混合。

### 5. 认知/偶然不确定性的分解推导

**回归：全方差公式。** 设 $p(y\mid x,W)=N(\mu_W(x),\sigma_W^2(x))$，$W\sim q(W)$。条件期望 $\mathbb E[y\mid x,W]=\mu_W(x)$，条件方差 $\operatorname{Var}(y\mid x,W)=\sigma_W^2(x)$。对总分布 $p(y\mid x)=\int p(y\mid x,W)q(W)dW$，由全方差公式

$$
\operatorname{Var}(y\mid x)
=\mathbb E_{W\sim q}\big[\operatorname{Var}(y\mid x,W)\big]
+\operatorname{Var}_{W\sim q}\big(\mathbb E[y\mid x,W]\big)
=\underbrace{\mathbb E_q[\sigma_W^2(x)]}_{\text{偶然}}
+\underbrace{\operatorname{Var}_q[\mu_W(x)]}_{\text{认知}}.
$$

推导：$\operatorname{Var}(y)=\mathbb E[(y-\mu)^2]$，令 $\mu=\mathbb E_W[\mu_W]$，展开 $(y-\mu_W)+(\mu_W-\mu)$ 平方，交叉项条件期望为零，即得。若误把这两项相加或只取均值方差，会错误估计风险；若模型异方差但仅在训练集学习 $\sigma_W^2$，在 OOD 区域它可能高估/低估偶然噪声，导致认知/偶然混淆。

**分类：熵分解与互信息。** 设 $p_W(y\mid x)$ 为给定权重时的类别分布，$\bar p(y\mid x)=\mathbb E_{W\sim q}[p_W(y\mid x)]$。总熵

$$
H(\bar p)=-\sum_y \bar p(y)\log\bar p(y).
$$

期望条件熵（偶然不确定性）$\mathbb E_q[H(p_W)]$。互信息

$$
I(y;W\mid x,D)
=\mathbb E_{W\sim q}\left[\mathrm{KL}\bigl(p_W(y\mid x)\,\|\,\bar p(y\mid x)\bigr)\right]
=H(\bar p)-\mathbb E_q[H(p_W)]\ge0.
$$

推导：由 KL 定义并交换期望：

$$
\begin{aligned}
\mathbb E_q[\mathrm{KL}(p_W\|\bar p)]
&=\mathbb E_q\sum_y p_W(y)\big[\log p_W(y)-\log\bar p(y)\big]\\
&=\mathbb E_q\sum_y p_W(y)\log p_W(y)-\sum_y\bar p(y)\log\bar p(y)\\
&=-H(\bar p)+\mathbb E_q[H(p_W)]
\end{aligned}
$$

注意第一项为 $\mathbb E_q\sum_y p_W\log p_W=- \mathbb E_q[H(p_W)]$，第二项为 $\sum_y \bar p\log\bar p=-H(\bar p)$，两者相减得 $H(\bar p)-\mathbb E_q[H(p_W)]=I$。这就是认知不确定性（模型间预测分布的差异）的互信息度量。实际用样本集合近似：$H(\bar p)$ 用平均概率计算，$E_q H$ 用每个成员熵平均，差为非负但有限样本可能轻微负值，需注意数值。与回归平方分解不同，分类的熵分解是对整个预测分布而言；若多个模型给出相同低熵预测但都错误，互信息为 0，认知不确定性检测不到这种“共同偏差”。

**混合分布的方差。** 若 $p(y|x)=\sum_m w_m p_m(y|x)$ 为等权集成（$w_m=1/M$），则同样的全方差公式成立（把 $q$ 视为离散分布）；分类平均值 $\bar p=\frac1M\sum_m p_m$。因此分解公式对集成与 MC Dropout 都适用，但解释为“经验分布上的不确定性”而不是精确后验。

### 6. 校准、温度缩放与 OOD 的边界

**为什么神经网络会过度自信？** 交叉熵训练只优化平均对数损失，不直接约束“置信度—准确率一致性”；过参数化、标签噪声、缺乏正则、分布偏移与 OOD 输入都可能让 logits 很尖锐；softmax 概率本身不是校准概率。**温度缩放**用验证集最大化 NLL（或最小化 ECE）选择 $T$：$p_T(y=\cdot|x)=\operatorname{softmax}(z/T)$；它只重标定已训练模型、保留 argmax 排序，因此不改变分类精度，也不提供认知不确定性；对 OOD 数据，温度可改变熵/softmax 分数但**不能保证**检测能力提升（有时会降低）。更丰富的校准可用置信度惩罚、mixup 标签平滑、集成/贝叶斯平均、保形预测等。

**ECE 的局限。** ECE 依赖分箱数量与边界、样本量；对高置信少数样本不敏感（按样本数加权）；不是 proper scoring rule（最小化 ECE 不一定得到正确概率）；一个不对任何样本区分的常数预测器在类别均衡时可 ECE≈0 但毫无信息。应同时报告 Brier、NLL、可靠性图、覆盖率/风险与准确率；在分布偏移下报告目标域指标。**Brier/NLL** 同时奖励校准与锐度；但 NLL 对过度自信重罚、对欠自信相对宽松；评估应区分分布内与 OOD。

**OOD 检测的分数与评估。** 常用分数：最大 softmax 概率（越低越 OOD）、预测熵（越高越 OOD）、互信息（认知）、energy score、Mahalanobis/特征距离、集成分歧；评估用 AUROC/AUPR、FPR@95TPR、检测延迟/选择性风险等（详见 [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective)）。**关键边界**：OOD 输入可能落在模型高置信区域（例如模型对背景/纹理走捷径、或 OOD 与 ID 在特征空间重叠），此时熵/MI 不升高；aleatoric 高不代表 OOD，epistemic 高不一定被正确估计；多个分数集成、验证集选择阈值、考虑近 OOD/远 OOD 与对抗样本更可靠。选择性预测要报告覆盖率与条件风险，不能只报“拒答率”或平均准确率。

**后验近似质量与评估。** 在没有精确后验参照时，可从四方面评估 BNN 近似：（1）**预测性能**：测试 NLL、Brier、准确率/回归 RMSE；（2）**校准**：ECE、可靠性图、区间覆盖率；（3）**OOD 与决策**：AUROC/FPR95、选择性预测风险-覆盖曲线、对不确定性的排序；（4）**计算与可复现性**：训练/推理成本、超参数敏感性、多种子方差。也可在小模型上用 MCMC 精确采样作对照，检查近似后验的方差/均值偏差。**后验坍塌/过度自信**在 BNN 中可表现为平均场方差收缩、集成分歧不足、拉普拉斯低估尾部、MC Dropout 采样数太少；但“ELBO 高”不能替代这些外部评估。

## 算法、机制与复杂度

**Bayes by Backprop 训练伪代码。**

```text
输入: 网络 f_W，数据 D（N 个样本），先验 p(W)=∏N(0,1)，变分族 q(μ,σ)
初始化 μ, σ（或按层尺度初始化）
for step = 1 to T_train:
    抽取小批量 S，|S|=B
    抽取 M 个噪声样本 ε^(m) ~ N(0,I)
    for m = 1..M:
        W^(m) = μ + σ ⊙ ε^(m)
        ℓ^(m) = (N/B) Σ_{i∈S} log p(y_i | x_i, W^(m))
    data_term = (1/M) Σ_m ℓ^(m)
    kl = ½ Σ_k (μ_k² + σ_k² - log σ_k² - 1)
    loss = - (data_term - kl)            // 等价于最小化 -ELBO（加负号）
    反向传播（重参数化；可用局部重参数化）更新 μ, σ
输出: 近似后验参数 μ, σ；预测时抽 W 或对激活用高斯近似
```

**MC Dropout 预测伪代码。**

```text
输入: 训练好的网络（保留 Dropout 层），测试输入 x*，采样数 T
设 p_t, μ_t, σ_t² 为空列表
for t = 1 to T:
    保持 Dropout 开启，随机 mask 前向传播 x*
    收集输出：分类 p_t = softmax(logits_t)；回归 (μ_t, σ_t²)（异方差输出时）
分类:
    p_bar = (1/T) Σ_t p_t
    总熵 H(p_bar)；偶然 = (1/T) Σ_t H(p_t)；认知 = H(p_bar) - 偶然
回归:
    μ_bar = (1/T) Σ_t μ_t
    总方差 = (1/T) Σ_t σ_t² + (1/T) Σ_t (μ_t - μ_bar)²
输出: 预测分布摘要、认知/偶然分量、OOD 分数（熵/MI/方差）
```

**拉普拉斯（最后一层）流程。**

```text
输入: 已训练网络，训练数据 D，权重先验 N(0, τ²)
1. 固定特征提取器，取最后一层参数 w（维度 d_last）
2. 求 MAP w_hat（可加先验正则）或使用 SGD 解
3. 计算负对数后验 Hessian H = I/τ² + Σ_i J_iᵀ Λ_i J_i（GGN）
   - 分类：Λ_i = diag(p_i) - p_i p_iᵀ；回归：Λ_i = I/σ²
   - 可加阻尼/对角近似/K-FAC 降低内存
4. 后验近似 N(w_hat, H⁻¹)；预测时抽 w 或线性化：
   logit_* ≈ f(x*, w_hat) + J_* (w - w_hat)
   预测概率用 probit/logistic 近似或 MC 平均
输出: 预测均值/方差、不确定性分数；报告是否仅最后一层/GGN 近似
```

**方法复杂度与质量对比。**

| 方法 | 后验表示 | 训练额外成本 | 推理额外成本 | 不确定性质量 | 主要局限 |
| --- | --- | --- | --- | --- | --- |
| 精确 BNN / MCMC | 权重后验样本 | 极高（高维采样、多链） | 高（保留样本） | 理论上最可信（模型内） | 百万维权重难混合，难诊断；大模型不可行 |
| 全权重拉普拉斯 | MAP 处高斯 | 高：Hessian/求逆 $O(d^3)$、存储 $O(d^2)$ | 低到中（线性化/抽样） | 中；局部高斯，忽略多峰/权重相关（近似时） | 维度灾难；Hessian 病态；MAP 质量决定 |
| 最后一层拉普拉斯 | 最后一层高斯 | 低到中：$d_{\text{last}}$ 维 Hessian | 低到中 | 中；通常改善校准/OOD 但忽略特征层不确定性 | 特征提取器错配/偏移时不确定；需选层与先验尺度 |
| Bayes by Backprop / 变分 BNN | 平均场/结构化高斯 | 中：参数 ×2 或混合 | 中：每个测试样本抽样 | 中；ELBO 可训练但可能低估方差 | 平均场 mode-seeking、权重相关缺失、优化与先验敏感 |
| MC Dropout | 子网络经验分布 | 几乎为零（已有正则模型） | 中：$T$ 次前向 | 不稳定；依赖 dropout rate/结构与训练 | 近似语义弱、可能过度自信、需保留 Dropout |
| 深度集成 | 多模型经验混合 | 高：$M$ 倍训练 | 高：$M$ 次前向 | 经验上强（校准/OOD 常好） | 成本高、非显式贝叶斯后验、理论解释有争议 |
| GP（最后一层/核） | 函数空间高斯 | 需核/特征与 $O(n^3)$ 或近似 | 低到中 | 回归闭式、分类近似 | 高维核/规模限制；与深度网络特征学习不同 |

**不确定性类型、估计与评估。**

| 类型 | 来源 | 是否随数据增加减少 | 典型估计（BNN/集成） | 评估与误区 |
| --- | --- | --- | --- | --- |
| 认知（epistemic） | 模型/参数不确定、数据覆盖不足 | 理想模型中减少；有限数据/偏移下仍存在 | 预测均值方差、互信息、集成分歧、后验抽样分散 | 应用 OOD/主动学习/拒答评估；可能被误归为偶然或共同偏差漏检 |
| 偶然（aleatoric） | 数据噪声、标签错误、固有随机性 | 同分布数据增加不减少（可学习噪声结构） | 异方差似然输出 $\sigma^2(x)$、期望条件熵 | 需重复数据/合适似然；模型可误学；不代表 OOD |
| 总不确定性 | 二者之和（或总熵） | 不确定 | 预测分布方差/熵 | 单独看总不确定性无法区分可减少与不可减少部分，不能直接做决策 |

| 评估指标 | 衡量什么 | 需要什么 | 局限 |
| --- | --- | --- | --- |
| NLL | 预测分布的对数评分（校准+锐度） | 概率/密度输出 | 重罚过度自信；对欠自信相对宽松；尺度/异常值敏感 |
| Brier | 分类概率的平方误差 | 概率输出 | 多分类扩展；同样混合校准与锐度，不能单独解释认知 |
| ECE | 置信度与准确率的平均偏差 | 分箱、验证集 | 依赖分箱与样本量；非 proper scoring；常数预测可能低 ECE |
| AUROC / FPR@95 | OOD 分数区分 ID 与 OOD 的能力 | ID/OOD 验证集与阈值 | 依赖 OOD 数据集选择；近 OOD/偏移类型变化大；不直接等于部署风险 |
| 覆盖率-风险曲线 | 选择性预测/不确定度排序 | 拒答阈值与风险定义 | 需定义损失与覆盖率；阈值在部署时需重新校准 |
| 后验预测/可靠性图 | 模型生成数据与校准形状 | 采样/后验或验证集 | 可视化诊断而非单一保证；可能掩盖子群问题 |

## 手算示例

### 例 1：一维逻辑回归的拉普拉斯近似与精确对照

设权重先验 $w\sim N(0,1)$（精度 1），观测 $x=1,y=1$，似然 $p(y=1\mid w)=\sigma(w)$。后验对数（忽略常数）

$$
\log p(w\mid y)=-\frac12 w^2+\log\sigma(w).
$$

**MAP。** 对 $w$ 求导：

$$
\frac{d}{dw}\log p(w\mid y)=-w+\big(1-\sigma(w)\big)=0
\quad\Longrightarrow\quad
w+\sigma(w)=1.
$$

数值求解：$w=0.4$ 时 $0.4+0.59869=0.99869$；$w=0.401$ 时 $\sigma(0.401)\approx0.59894$，和为 $0.99994$；$w\approx0.40106$ 时和为 1。故 $\hat w\approx0.4011$，$\pi=\sigma(\hat w)\approx0.5989$。

**Hessian 与方差。** 负对数后验二阶导：

$$
H=-\frac{d^2}{dw^2}\log p(w\mid y)
=1+\pi(1-\pi)
=1+0.5989\times0.4011
\approx1+0.2402=1.2402.
$$

拉普拉斯近似 $q(w)=N(0.4011,\,1/1.2402)=N(0.4011,0.8063)$，标准差约 $0.898$。注意这里先验 $N(0,1)$ 的“精度 1”直接加到 Hessian；数据一项是 $\pi(1-\pi)=0.2402$。

**预测。** 对新输入 $x_*=1$，正类概率为 $\int\sigma(w)N(w\mid0.4011,0.8063)dw$。用 logistic 项高斯近似的闭式公式

$$
\sigma\!\left(\frac{\mu}{\sqrt{1+\pi v/8}}\right)
=\sigma\!\left(\frac{0.4011}{\sqrt{1+\pi\cdot0.8063/8}}\right)
=\sigma\!\left(\frac{0.4011}{\sqrt{1.3167}}\right)
\approx\sigma(0.3497)\approx0.5865,
$$

直接数值积分该高斯近似积分为约 $0.5847$–$0.5865$。作为对照，对真实后验 $p(w\mid y)\propto\sigma(w)e^{-w^2/2}$ 做数值积分：后验均值约 $0.4132$、方差约 $0.8292$、真实预测概率约 $0.5868$。这个例子中拉普拉斯后验均值略低、方差略小，但预测概率接近；当数据更少、$|w|$ 更大、先验尺度更不合适或模型多峰时偏差会放大。若用图中的 Bayesian logistic 全数据 $n$ 个样本，Hessian 变为 $1+\sum_i\pi_i(1-\pi_i)x_i^2$，随着样本增加局部高斯更合理（但在完全可分时 $\pi(1-\pi)\to0$，MAP 会发散，需要先验正则）。

### 例 2：回归与分类的不确定性分解数值

**回归。** 假设在测试输入 $x_*$ 处，一个由 3 个成员组成的近似后验 $q$ 给出预测均值 $\mu_1=1,\mu_2=2,\mu_3=3$，每个成员的偶然方差都为 $\sigma_m^2=0.5$。等权混合下：

$$
\bar\mu=\frac{1+2+3}{3}=2,
\qquad
\operatorname{Var}_q[\mu_W]=\frac{(1-2)^2+(2-2)^2+(3-2)^2}{3}=\frac23\approx0.667,
$$

$$
\mathbb E_q[\sigma_W^2]=0.5,
\qquad
\text{总方差}=0.5+\frac23=\frac76\approx1.167.
$$

因此偶然方差占 $0.5/1.167\approx42.9\%$，认知方差占 $0.667/1.167\approx57.1\%$。注意这里的方差不等于模型间均值的样本方差（用 $M-1$ 会得到 1），而是混合分布的方差；若把两个分量混淆会影响对“减少数据能否降低不确定性”的判断。

**分类。** 假设两个后验样本（或两个集成成员）对某输入的正类概率分别为 $p_1=0.95,p_2=0.60$，等权混合的预测为 $\bar p=0.775$。用自然对数计算熵：

$$
H(0.95)=-0.95\ln0.95-0.05\ln0.05\approx0.1985,
$$

$$
H(0.60)=-0.6\ln0.6-0.4\ln0.4\approx0.6730,
\qquad
\mathbb E_q[H(p_W)]=\frac{0.1985+0.6730}{2}\approx0.4358.
$$

总熵

$$
H(0.775)=-0.775\ln0.775-0.225\ln0.225\approx0.5332,
$$

故认知不确定性（互信息）为

$$
I(y;W\mid x,D)=H(\bar p)-\mathbb E_q[H(p_W)]
\approx0.5332-0.4358=0.0974\ \text{奈特}.
$$

约 18% 的预测熵来自模型间不一致、约 82% 来自单模型内部的类别不确定性。这个分解揭示：如果两个模型都给出 $p=0.99$ 但一起错了，互信息为 0，BNN/集成无法通过分歧发现“共同错误”；因此还需要 OOD 检测、校准与外部验证。

### 例 3：小型 ECE 计算与温度缩放动机

设验证集 100 个样本，按置信度分为两箱：箱 A 有 60 个样本、平均置信度 0.90、实际准确率 0.80；箱 B 有 40 个样本、平均置信度 0.60、实际准确率 0.65。则

$$
\mathrm{ECE}=\frac{60}{100}|0.80-0.90|+\frac{40}{100}|0.65-0.60|
=0.6\times0.10+0.4\times0.05
=0.06+0.02=0.08.
$$

箱 A 明显过度自信（0.90 vs 0.80），箱 B 略欠自信（0.60 vs 0.65）；温度缩放 $T>1$ 会 soften softmax、压低过高的置信，但 $T$ 通常用 NLL 在验证集选择，且只改变概率尺度，不改变哪些样本被分对。若换一个分箱（如 10 箱）或换验证集，ECE 会变化；应同时报告可靠性图、NLL/Brier 与样本量。此例还提醒：平均 ECE 低不代表每个子群都校准，部署时可按类别/难度/域分层检查。

## 比较与权衡

**何时用哪种后验近似？**

| 场景 | 推荐路线 | 理由与注意 |
| --- | --- | --- |
| 小模型、需严格后验参照 | MCMC/精确 BNN 或 GP | 采样可渐近精确；诊断与成本高；用于基准与校准验证 |
| 中等规模网络、训练预算有限 | MC Dropout | 几乎零训练开销；保留 Dropout、增加 $T$、检查校准；不确定质量弱于集成 |
| 需较强 OOD/校准、可承担 $M$ 倍成本 | 深度集成 | 经验上强；成员独立初始化；报告 $M$、数据/增强多样性与成本 |
| 已有预训练大模型、需低成本不确定性 | 最后一层拉普拉斯 / 低秩/对角 Laplace、MC Dropout、集成最后层 | 最后一层 Hessian 可行；但固定特征层可能限制 OOD 检测；尺度/先验需调 |
| 需要端到端权重不确定性/生成式推断 | Bayes by Backprop / 变分 BNN、结构化/流 | ELBO 可训练；注意平均场低估方差、mode-seeking 与优化；训练成本 ×2 或更多 |
| 函数空间小样本回归/分类 | GP（精确或稀疏） | 闭式不确定性、核可解释；$n$ 大需稀疏；高维核限制；见 [高斯过程](unit:fnd.ml.bayes.gp) |
| 高风险决策（医疗/自动驾驶） | 多种方法组合 + 校准 + OOD + 选择性预测 + 人工复核 | 单一不确定性分数不够；报告覆盖/风险、分布偏移测试与失败模式；符合法规与统计保证（如保形预测）需额外验证 |

**后验近似质量争议。** 学术界与工程界的一个核心分歧是：这些近似能否称为“贝叶斯后验”，以及哪种在真实大模型上提供更好的不确定性。深度集成在实践中常常优于 MC Dropout 与简单 VI，但它并非从显式后验抽样；平均场 VI 在理论上给出 ELBO 下界，却可能因 mode-seeking 低估方差；拉普拉斯有局部高斯误差但计算可控；MCMC 渐近正确却在大模型上不可行。更有甚者，“模型后验近似好”不等于“预测校准好/OOD 检测好”，因为这两者还受数据分布、特征表示与评估协议影响。论文报告应明确近似、先验、数据划分、指标与基线，避免把特定数据集上的结果外推为普遍规律；2026 年预印本综述对方法与度量的比较也强调这种不一致（[Gillis–Trappenberg，2026](source:uncertainty-uq-2026)，预印本）。

**与频率派/非贝叶斯不确定性的关系。** BNN 的后验是模型内、条件于先验与似然的；频率派置信区间、保形预测的覆盖保证、自助法、PAC-Bayes 泛化界回答的是不同问题。保形预测在交换性条件下给出边际覆盖，不依赖先验/后验；PAC-Bayes 用先验/后验 KL 给随机化预测器的泛化界（见 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)），不是“计算贝叶斯后验”。深度集成/MC Dropout 可被视为工程不确定性近似；在需要统计保证时，应明确使用的是哪一种框架，不能把 BNN 的方差当作频率派置信保证。

## 误区、反例与边界

1. **“BNN 一定校准，且能检测所有 OOD。”** 反例：用错误先验/似然或粗糙近似（平均场、少量 MC Dropout 样本）训练的 BNN，可能在分布内 ECE 很差；OOD 输入若与训练数据在特征空间重叠或模型走了捷径，预测熵与互信息不升高，模型仍高置信。后验近似质量、特征表示与 OOD 定义都会影响结果；必须用独立 OOD 集、校准集与选择性预测评估，不能凭“贝叶斯”标签假定可靠。
2. **“MC Dropout 就是精确贝叶斯后验。”** 它只是与特定变分近似/先验尺度相关的近似；dropout rate、位置、训练轮数、测试时是否保留 Dropout、采样数 $T$ 都影响预测分布。很多时候 MC Dropout 的方差被低估、校准不如深度集成；它也不是精确后验样本，不能把其方差当严格后验区间。
3. **“深度集成是贝叶斯后验样本。”** 集成成员是独立优化得到的函数，不是从同一后验的 MCMC 样本；它们的分歧反映优化多解、初值与数据扰动。集成在 OOD/校准上常强，但理论解释仍在争论，不能因为“看起来像后验”就声称有精确贝叶斯保证。若需要显式贝叶斯语义，应使用带先验与似然的 BNN/GP，并说明近似。
4. **“认知与偶然不确定性可以被数据完美区分。”** 在有限数据与未知噪声结构下二者不可识别：异方差网络可能把“未见区域”解释为高偶然噪声，或把标签噪声当成认知分歧；如果模型共同偏差（所有成员都错），互信息为 0，认知估计不到。重复测量、合理似然、领域知识与多种 OOD/校准测试有助于判断，但不能保证分离；决策时应使用总风险与外部验证，而不是只看分解比例。
5. **“温度缩放解决了不确定性。”** 温度缩放只在验证集上重标定分布内概率，改善 ECE/NLL，不产生认知不确定性、不改变模型排序，也不能保证 OOD 检测或分布偏移下的校准。它可能让某些 OOD 分数变化但并非普遍提升；需要与 BNN/集成/选择性预测/保形方法等区分，并报告校准后的目标域表现。
6. **“ECE 低就说明不确定性质量好。”** ECE 依赖分箱、样本量与边际分布；一个对所有样本输出先验概率的常数预测器在均衡数据上可以 ECE 很低却不具判别力；ECE 不是 proper scoring rule。应结合 Brier/NLL、可靠性图、准确率/召回、子群校准、OOD 与覆盖率-风险，避免只优化单一指标。
7. **“拉普拉斯近似只需对角 Hessian 就够了。”** 对角近似忽略权重相关，可能严重误估函数方差；完整 Hessian 高维不可行，需 GGN/K-FAC/分块/最后一层近似。最后一层拉普拉斯固定特征提取器，若特征本身在新输入上失效，检测不到 OOD；此外后验多峰、MAP 处病态、先验尺度不当都会让高斯近似失真。选择近似时应报告是哪种 Hessian/Fisher 近似与哪些层。
8. **“ELBO 更高，BNN 的不确定性就更好。”** ELBO 是 $\log p(D)$ 的下界，受变分族限制与间隙影响；平均场 VI 可能在较高 ELBO 下仍低估方差、过度自信；mode-seeking 还会漏掉后验众数。ELBO 优化质量、权重相关性、先验与校准应分开评估；不要把训练 ELBO 当作预测校准的替代指标。
9. **“语义熵就是 BNN 的权重后验不确定性。”** Farquhar 等的语义熵通过多次生成、按语义等价类聚合后计算熵来检测幻觉（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)，*Nature* 同行评议）；它不在权重空间做后验，也不等同于认知/偶然分解。语义等价判定器的误差、采样覆盖、长文本/多语言与校准问题仍开放；应把它视为输出层面的不确定性方法，与 BNN/MC Dropout/集成不同层次。
10. **“BNN/集成一定在小数据或安全关键场景优于频率派模型。”** 成本、先验选择、优化与近似质量会决定胜负；小数据下先验若错，BNN 可能自信地错误；集成/BNN 也可能比校准良好的简单模型更差。不同论文的数据集、基线、调参预算与指标不一致，不能把某些基准结果当作普遍规律；应以目标域验证、统计误差与决策损失为准（上述 2026 综述强调方法与度量不一致）。
11. **“BNN 能直接扩展到 LLM 全参数后验。”** 对数十亿参数做全 Hessian、MCMC 或全权重变分不可行；常见做法是最后一层/低秩拉普拉斯、MC Dropout、集成、LoRA 子空间或输出采样（语义熵），它们各有近似假设与局限，不是“完整精确的贝叶斯 LLM”。部署前应明确近似的范围、成本与校准效果。
12. **“有了不确定性分数就能做选择性预测/拒答。”** 选择性预测需要定义风险、阈值与覆盖率评估；OOD 检测与拒答不同（OOD 检测关注分布外，拒答可在分布内低置信时弃权），阈值需独立校准集；仅看 AUC 或平均熵不够。相关评估流程见 [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective)；保形预测与 BNN 后验是不同框架，不能混称。

## 前沿与开放问题

- **LLM 幻觉与语义不确定性。** 2024 年 *Nature* 的语义熵工作通过采样多个回答、按语义等价类分组后计算熵，检测大语言模型的幻觉（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)，同行评议）。它不是权重后验或 BNN 近似，而是输出语义层面的不确定性；优势是不需要梯度/权重访问，适合黑盒模型，但语义等价判定器误差、采样预算、长文本与多模态覆盖、校准与统计保证仍是开放问题。如何把输出语义不确定性与权重认知不确定性结合，是当前活跃方向。
- **可信深度学习的不确定性方法与度量。** 2026 年预印本综述系统整理可信深度学习中的不确定性量化方法与评估度量（[Gillis–Trappenberg，2026](source:uncertainty-uq-2026)，预印本），比较贝叶斯、集成、拉普拉斯、MC Dropout 等并指出校准、OOD、选择性预测与计算成本之间没有单一最优。开放问题包括：如何在高维权重空间定义可验证的后验质量？如何在不同数据分布、模型规模与任务下报告可比较的不确定性？如何避免平均场/拉普拉斯/Dropout 的系统性过度自信？
- **可扩展近似后验与基础模型。** 最后一层拉普拉斯、K-FAC/低秩近似、子空间变分、深度集成与输出采样在 LLM 上各有取舍；全权重 MCMC/变分仍不可行。未来需要同时满足可扩展性、校准、OOD 检测与决策可用性的方法，并明确其先验/似然/近似假设；与 [高斯过程](unit:fnd.ml.bayes.gp) 的函数空间核方法、[变分推断](unit:fnd.ml.bayes.vi) 的分布族扩展以及 [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective) 的统计评估有交叉。
- **决策理论下的不确定性与认证。** 不确定性分数只有与损失函数、拒绝选项、风险阈值和分布偏移测试结合才有意义；保形预测提供交换性下的覆盖保证但不提供认知分解，PAC-Bayes 提供泛化认证但不是后验计算（见 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)）。如何把贝叶斯近似不确定性、保形覆盖与频率派认证在统一决策框架下比较，是可信 AI 的开放问题。

## 自测与面试追问

1. **概念/推导题**：写出 BNN 的后验预测积分，说明为什么难以精确计算；拉普拉斯近似与 Bayes by Backprop 各自在什么位置做近似？  
   *要点*：$p(y_*\mid x_*,D)=\int p(y_*\mid x_*,W)p(W\mid D)dW$；$p(W\mid D)=p(D\mid W)p(W)/p(D)$，高维积分不可解。拉普拉斯在 MAP 处二阶泰勒得到 $N(\hat W,H^{-1})$；Bayes by Backprop 选变分族 $q_\phi(W)$ 最大化 ELBO 并用重参数化梯度优化；二者分别近似后验/预测与优化下界。
2. **推导/计算题**：给定 3 个模型预测均值 $(1,2,3)$、每个偶然方差 $0.5$，等权混合的总方差、认知与偶然分量各是多少？分类两模型概率 $(0.95,0.6)$ 的熵分解如何算？  
   *要点*：回归 $\bar\mu=2$，认知 $=\frac13(1+0+1)=0.667$，偶然 $=0.5$，总 $=1.167$，认知占约 57.1%、偶然 42.9%；分类 $\bar p=0.775$，$H(\bar p)\approx0.5332$，期望熵 $\approx0.4358$，互信息 $\approx0.0974$ 奈特。
3. **比较题**：MC Dropout、Bayes by Backprop、拉普拉斯、深度集成分别有哪些假设与局限？为什么深度集成的贝叶斯解释有争议？  
   *要点*：MC Dropout 近似的 dropout 变分/先验，需测试时保留、对 $T$/rate/结构敏感，可能低估；Bayes by Backprop 平均场/结构化变分 + 重参数化，ELBO 训练成本 ×2、mode-seeking/低估方差；拉普拉斯局部高斯、Hessian/GGN 近似（完整/对角/最后一层），多峰/病态失真；深度集成独立初始化训练 $M$ 个模型，经验强但 $M$ 倍成本，成员不是后验样本，理论关系有争议；不同方法评估应看校准、OOD、覆盖与成本。
4. **校准题**：上面例 3 的两箱 ECE 是多少？为什么 ECE 低不说明模型好？温度缩放能解决什么、不能解决什么？  
   *要点*：ECE $=0.6\times0.1+0.4\times0.05=0.08$；ECE 依赖分箱/样本量、不是 proper scoring，常数预测器可低 ECE 但无判别；温度缩放只在验证集重标定分布内概率，改善 ECE/NLL，不改变排序、不产生认知不确定性，也不保证 OOD/偏移校准。
5. **设计题**：为一个医疗影像或 LLM 问答系统设计不确定性方案：如何选择近似方法、如何验证认知/偶然分解、如何做 OOD 与拒答？  
   *要点*：根据成本选集成/最后一层拉普拉斯/MC Dropout/变分 BNN（或输出采样如语义熵）；用独立校准集与测试集报告 NLL/Brier/ECE/可靠性图、OOD AUROC/FPR95、覆盖率-风险曲线；检查子群/域偏移；认知/偶然分解需谨慎解释，必要时用重复数据/异方差似然与领域知识；设置拒答阈值需独立验证与人工复核；明确模型/近似/先验假设，不用单一指标决策。

## 参考资料与覆盖检查

- Charles Blundell, Julien Cornebise, Koray Kavukcuoglu, Daan Wierstra, *Weight Uncertainty in Neural Networks*（ICML，2015）：Bayes by Backprop、权重后验变分与局部重参数化（[blundell-2015-bayes-by-backprop](source:blundell-2015-bayes-by-backprop)）。
- Yarin Gal, Zoubin Ghahramani, *Dropout as a Bayesian Approximation: Representing Model Uncertainty in Deep Learning*（ICML，2016）：Dropout 的贝叶斯近似与模型不确定性（[gal-2016-dropout-bayes](source:gal-2016-dropout-bayes)）。
- Alex Kendall, Yarin Gal, *What Uncertainties Do We Need in Bayesian Deep Learning for Computer Vision?*（NeurIPS，2017）：认知/偶然不确定性分解与异方差似然（[kendall-gal-2017](source:kendall-gal-2017)）。
- Sebastian Farquhar, Jannik Kossen, Lorenz Kuhn, Yarin Gal, *Detecting hallucinations in large language models using semantic entropy*（*Nature*，2024，同行评议）：语义熵与 LLM 幻觉检测（[farquhar-2024-semantic-entropy](source:farquhar-2024-semantic-entropy)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026，arXiv 预印本）：不确定性量化方法与度量综述（[uncertainty-uq-2026](source:uncertainty-uq-2026)）。
- Christopher M. Bishop, *Pattern Recognition and Machine Learning*（2006）：贝叶斯模型、拉普拉斯近似与预测分布基础（[bishop-prml](source:bishop-prml)）。
- Kevin P. Murphy, *Probabilistic Machine Learning: Advanced Topics*（2023）：贝叶斯深度学习、变分近似与推断（[murphy-pml2](source:murphy-pml2)）。

**覆盖检查。** 本单元覆盖知识数据中的五个要点：① 贝叶斯神经网络与后验权重分布——见“定义”“推导 1”与图 1；② 拉普拉斯近似、Bayes by Backprop 与变分 BNN——见“推导 2、3”、伪代码与例 1；③ MC Dropout、深度集成及其贝叶斯解释——见“推导 4”、算法伪代码与误区 2、3；④ 认知/偶然不确定性分解与校准——见“推导 5、6”、例 2、例 3 与评估表；⑤ OOD 检测、后验近似质量与证据边界——见“推导 6”、误区 1、7–12 与前沿。边界：变分推断的 ELBO/CAVI 与 mode-seeking 一般理论见 [变分推断、ELBO 与黑盒变分](unit:fnd.ml.bayes.vi)；GP 的函数空间后验与核见 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)；OOD 检测/选择性预测/保形预测的协议见 [OOD 检测、选择性预测与覆盖保证](unit:fnd.ml.shift.ood-selective)；校准指标基础见 [模型评估与统计推断](topic:fnd.ml.statistics)；神经网络结构与训练基础见 [神经网络与反向传播](topic:fnd.dl.neural)；生成式不确定性与 VAE/扩散见 [生成模型基础](topic:fnd.dl.generative)。本单元负责 BNN/不确定性方法本身，不复制这些主题的正文。
