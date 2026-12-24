---
uid: fnd.ml.classical.svm-kernel
kind: unit
title: 支持向量机、间隔与核技巧
description: 从最大间隔分类面出发推导硬间隔与软间隔 SVM 的原始/对偶问题、KKT 条件与稀疏支持向量解，用 RKHS 和表示定理解释多项式核与 RBF 核，并核算核矩阵与大规模近似的计算代价。
order: 2
reviewed: "2026-12-23"
status: published
---

## 为什么需要最大间隔与核方法：问题动机与学习目标

假设数据在某个特征空间中线性可分。把所有能分开两类的超平面画出来，会发现它们组成一个连续族：有的贴近某一类样本，稍微扰动样本就会分错；有的离两类都尽可能远，看起来更「稳」。感知机或线性回归只要找到**一个**分开的超平面就停止，但泛化能力取决于选了哪一个。支持向量机（support vector machine, SVM）的核心主张是：应该选**几何间隔最大**的那个超平面；当数据有噪声时，允许少量样本进入间隔内部，但按距离收取惩罚。更关键的是，把间隔最大化写成拉格朗日对偶后，目标只依赖样本之间的内积，于是可以用核函数在高维甚至无限维特征空间中隐式计算，而不必显式构造特征。

SVM 连接了三条主线：凸优化（二次规划与 KKT）、统计学习理论（VC 维与间隔界）以及核方法（RKHS 与表示定理）。Cortes 与 Vapnik 在 1995 年的论文中系统提出软间隔 SVM（[Cortes & Vapnik, 1995](source:vapnik-1995)）；此后核技巧成为统计学习理论的标志性成果，并在文本分类、生物信息与中小规模结构化数据上长期是强基线。学完本单元，你应能：

- 用间隔的几何定义写出硬间隔与软间隔原始问题，并推导它们对应的拉格朗日对偶；
- 写出 KKT 条件，说明为什么只有支持向量有非零对偶系数，以及 $C$ 如何控制间隔与违反量；
- 区分线性核、多项式核与 RBF 核，解释核矩阵半正定条件、RKHS 与表示定理；
- 核算核矩阵的 $\mathcal O(n^2)$ 存储与 $\mathcal O(n^2)$–$\mathcal O(n^3)$ 训练代价，说明 Nyström、随机傅里叶特征等大规模近似的适用条件；
- 辨认「核必须是正定」「SVM 输出天然是校准概率」「间隔界保证实际泛化」「高维核永远更好」等误区。

先修包括：[线性代数与矩阵分析](topic:fnd.math.linear) 中的内积、范数与对偶空间（见 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)）；[拉格朗日乘子、KKT 与对偶](unit:fnd.math.calculus.constrained) 的约束优化框架；[优化理论](topic:fnd.ml.optimization) 中的凸二次优化；以及 [学习理论与泛化](topic:fnd.ml.learning) 中的 VC 维与容量控制（见 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac)）。高斯过程的核视角与后验预测归 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)，无限宽网络的核极限归 [无限宽极限、神经正切核与特征学习](unit:fnd.dl.theory.ntk)；NLP 中的文本分类应用归 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass)，本单元只讲一般理论。

## 先修与直觉：最宽的街道与相似度

先不看对偶。想象两类点分布在二维平面上，分类超平面是一条直线；把直线向两侧平移直到碰到最近的样本，两条平行线之间的距离就是**几何间隔**。最大间隔分类面就是让这条「街道」最宽的直线；落在街道边界上的样本叫作**支持向量**，因为只要移动它们就会改变最优直线，而其他样本移动一点不影响结果。

软间隔的直觉是：现实数据有噪声，不可能把街道修得既宽又让所有点都在正确一侧。于是对每个越界样本引入松弛量 $\xi_i$，它表示该点越过自己一侧边界的距离；目标在「街道宽度」与「越界总惩罚」之间权衡，权重是 $C$。$C$ 大时接近硬间隔、容易过拟合噪声；$C$ 小时允许更多越界、间隔更宽、偏差更大。

核技巧的直觉是：如果原始空间里两类纠缠在一起，就先把点映射到更高维空间（例如加入二次项），在那里线性分开；但我们不需要真的算出新坐标，只需要知道任意两点在新空间的内积，这个内积就是核函数 $K(x,z)$。RBF 核 $K(x,z)=\exp(-\|x-z\|^2/(2\sigma^2))$ 可以理解为「相似度随距离指数衰减」；$\sigma$ 小则每个样本只影响很近的区域，模型更灵活也更容易过拟合。

直觉的边界：间隔最大不等于测试误差一定最小，因为间隔是在训练样本上度量的，真实泛化还取决于特征映射与数据分布；「支持向量少」也不等于「模型简单」——在噪声大的软间隔问题中可能有大量支持向量；核函数也不是随便一个相似度都能用，它必须对应某个内积（核矩阵半正定）。

<figure class="theory-figure">
<svg viewBox="0 0 680 240" role="img" aria-labelledby="svm-title svm-desc" xmlns="http://www.w3.org/2000/svg">
<title id="svm-title">最大间隔分类面与支持向量</title>
<desc id="svm-desc">左图两条虚线为间隔边界，中间实线为决策面，虚线上的三个点为支持向量；右图为软间隔，一个负类点进入间隔内部并带有松弛量。</desc>
<g stroke="#8aa0b3" stroke-width="1.2" fill="none">
<line x1="30" y1="210" x2="320" y2="210"/>
<line x1="50" y1="25" x2="50" y2="210"/>
<line x1="70" y1="170" x2="290" y2="55" stroke="#057465" stroke-width="2.4"/>
<line x1="55" y1="155" x2="275" y2="40" stroke-dasharray="5 4" stroke="#586779"/>
<line x1="90" y1="190" x2="310" y2="75" stroke-dasharray="5 4" stroke="#586779"/>
<circle cx="95" cy="70" r="5" fill="#152234"/>
<circle cx="130" cy="45" r="5" fill="#152234"/>
<circle cx="160" cy="85" r="5" fill="#152234"/>
<circle cx="245" cy="165" r="5" fill="#a24b2a"/>
<circle cx="270" cy="135" r="5" fill="#a24b2a"/>
<circle cx="285" cy="180" r="5" fill="#a24b2a"/>
<line x1="390" y1="210" x2="660" y2="210"/>
<line x1="410" y1="25" x2="410" y2="210"/>
<line x1="435" y1="170" x2="640" y2="65" stroke="#057465" stroke-width="2.4"/>
<line x1="417" y1="155" x2="622" y2="50" stroke-dasharray="5 4" stroke="#586779"/>
<line x1="453" y1="185" x2="658" y2="80" stroke-dasharray="5 4" stroke="#586779"/>
<circle cx="460" cy="70" r="5" fill="#152234"/>
<circle cx="500" cy="95" r="5" fill="#152234"/>
<circle cx="545" cy="120" r="5" fill="#a24b2a"/>
<line x1="545" y1="120" x2="545" y2="150" stroke="#a24b2a" stroke-dasharray="3 3"/>
<text x="70" y="232" fill="#152234" font-size="13" font-family="sans-serif">硬间隔：街道宽度 2/||w||，三个支持向量</text>
<text x="430" y="232" fill="#152234" font-size="13" font-family="sans-serif">软间隔：越界点付出 ξ 的代价</text>
<text x="552" y="158" fill="#a24b2a" font-size="12" font-family="sans-serif">ξ&gt;0</text>
</g>
</svg>
<figcaption>

图 1：SVM 最大化两条间隔边界之间的几何距离；支持向量位于边界上。软间隔允许部分样本进入间隔内部或越过决策面，并用松弛变量记录违反量。

</figcaption>
</figure>

## 严格定义、符号与假设

设二分类训练集 $\mathcal D=\{(x_i,y_i)\}_{i=1}^n$，其中 $x_i\in\mathcal X$，标签 $y_i\in\{-1,+1\}$。选定特征映射 $\phi:\mathcal X\to\mathcal H$（可以是有限维欧氏空间或希尔伯特空间），线性分类器为

$$
f(x)=w^\top\phi(x)+b,\qquad \operatorname{sign}(f(x))\in\{-1,+1\}.
$$

**定义（函数间隔与几何间隔）。** 样本 $i$ 的函数间隔为 $\hat\gamma_i=y_if(x_i)$；几何间隔为样本到决策面 $f(x)=0$ 的有符号距离

$$
\gamma_i=\frac{y_i f(x_i)}{\|w\|_\mathcal H}.
$$

分类器的间隔是训练样本几何间隔的最小值 $\gamma=\min_i\gamma_i$。注意 $f$ 与 $(w,b)$ 同时缩放不改变决策面，但函数间隔和 $\|w\|$ 会同比例变化；固定函数间隔有助于把几何间隔最大化转化为凸问题。

**定义（硬间隔原始问题）。** 若存在 $\|w\|<\infty$ 与 $b$ 使 $y_i(w^\top\phi(x_i)+b)>0$ 对所有 $i$ 成立，称数据线性可分。此时把函数间隔缩放为 1 不失一般性，硬间隔 SVM 求解

$$
\min_{w,b}\;\frac12\|w\|_\mathcal H^2
\quad\text{s.t.}\quad y_i\bigl(w^\top\phi(x_i)+b\bigr)\ge1,\quad i=1,\dots,n.
$$

由约束得 $\gamma_i\ge1/\|w\|$，故最小化 $\frac12\|w\|^2$ 等价于最大化几何间隔 $1/\|w\|$。

**定义（软间隔原始问题）。** 对一般数据引入松弛变量 $\xi_i\ge0$：

$$
\min_{w,b,\xi}\;\frac12\|w\|_\mathcal H^2+C\sum_{i=1}^n\xi_i
\quad\text{s.t.}\quad y_i\bigl(w^\top\phi(x_i)+b\bigr)\ge1-\xi_i,\quad \xi_i\ge0,\quad i=1,\dots,n,
$$

其中 $C>0$ 是惩罚系数。消去 $\xi_i=\max(0,1-y_if(x_i))$ 后等价于

$$
\min_{w,b}\;\frac12\|w\|_\mathcal H^2+C\sum_{i=1}^n\max\bigl(0,1-y_i f(x_i)\bigr),
$$

即 L2 正则化的**合页损失**（hinge loss）经验风险最小化。合页损失是 0-1 损失的凸上界：$\mathbf 1\{yf(x)\le0\}\le\max(0,1-yf(x))$，这是把分类问题凸化的关键。

**定义（核与核矩阵）。** 函数 $K:\mathcal X\times\mathcal X\to\mathbb{R}$ 若对任意有限样本集 $\{x_1,\dots,x_m\}$，核矩阵 $K_{ij}=K(x_i,x_j)$ 都是对称半正定，则称 $K$ 为半正定核（Mercer 核）。当 $K(x,z)=\langle\phi(x),\phi(z)\rangle_\mathcal H$ 对某个希尔伯特空间 $\mathcal H$ 成立时，称 $\phi$ 为特征映射、$\mathcal H$ 为特征空间。常见核包括线性核 $K(x,z)=x^\top z$、多项式核 $K(x,z)=(c+x^\top z)^d$（$c\ge0$，$d\in\mathbb{N}$）、RBF 核 $K(x,z)=\exp(-\|x-z\|^2/(2\sigma^2))$。

**假设与边界。** 硬间隔问题需数据线性可分；若不可分，硬间隔无可行解。软间隔对任意标签与有限数据都有可行解，且是一个凸二次规划；Slater 条件可满足（取 $w=0,b=0,\xi_i>1$ 的内部点），所以强对偶成立。核矩阵的定义要求 $K$ 对称且半正定；仅做「相似度」用的函数若不满足半正定，对偶问题可能非凸。SVM 原生输出实值打分而非校准概率；若需要概率，要额外做 Platt 缩放或交叉验证，并单独检查校准（见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)）。

## 推导一：硬间隔的对偶、KKT 与支持向量

引入拉格朗日乘子 $\alpha_i\ge0$，写出

$$
\mathcal L(w,b,\alpha)
=\frac12\|w\|^2-\sum_{i=1}^n\alpha_i\bigl[y_i(w^\top\phi(x_i)+b)-1\bigr]
=\frac12\|w\|^2-\sum_i\alpha_i y_i w^\top\phi(x_i)-\sum_i\alpha_i y_i b+\sum_i\alpha_i.
$$

先对 $w,b$ 取极小。函数对 $w$ 求导令零，得到

$$
w=\sum_{i=1}^n\alpha_i y_i\phi(x_i),
$$

对 $b$ 求导令零得到等式约束

$$
\sum_{i=1}^n\alpha_i y_i=0.
$$

把 $w$ 的表达式代回 $\mathcal L$，利用 $\|w\|^2=\sum_{i,j}\alpha_i\alpha_j y_i y_j\langle\phi(x_i),\phi(x_j)\rangle$：

$$
\mathcal L=\frac12\sum_{i,j}\alpha_i\alpha_j y_i y_jK_{ij}-\sum_{i,j}\alpha_i\alpha_j y_i y_jK_{ij}+\sum_i\alpha_i
=\sum_i\alpha_i-\frac12\sum_{i,j}\alpha_i\alpha_j y_i y_jK_{ij}.
$$

于是硬间隔对偶问题为

$$
\max_{\alpha\in\mathbb{R}^n}\;\sum_{i=1}^n\alpha_i-\frac12\sum_{i,j=1}^n\alpha_i\alpha_j y_i y_jK_{ij}
\quad\text{s.t.}\quad \alpha_i\ge0,\;\sum_{i=1}^n\alpha_i y_i=0.
$$

这是凹二次规划（等价于最小化一个半正定二次型）。由于原始问题是凸的且满足 Slater 条件（可分时取缩放使约束严格成立），原始与对偶最优值相同，强对偶成立。最优解满足 KKT 条件：

$$
\alpha_i\ge0,\qquad y_i f(x_i)\ge1,\qquad \alpha_i\bigl[y_i f(x_i)-1\bigr]=0 .
$$

互补松弛说明：若 $y_i f(x_i)>1$（样本严格位于自己一侧间隔之外），则 $\alpha_i=0$；只有 $y_i f(x_i)=1$ 的样本允许 $\alpha_i>0$。这些 $\alpha_i>0$ 的样本就是**支持向量**。于是最优权重只由支持向量决定：

$$
w^*=\sum_{i\in SV}\alpha_i^*y_i\phi(x_i),\qquad
f(x)=\sum_{i\in SV}\alpha_i^*y_iK(x_i,x)+b^* .
$$

给定任一满足 $0<\alpha_i^*<C$（硬间隔即 $\alpha_i^*>0$）的支持向量，可由 $y_i f(x_i)=1$ 求

$$
b^*=y_i-\sum_{j\in SV}\alpha_j^* y_j K(x_j,x_i).
$$

**为什么「稀疏」是自然结果。** 对偶变量 $\alpha$ 有 $n$ 个，但大多数样本不落在间隔边界上，互补松弛迫使它们 $\alpha_i=0$；只有边界样本（以及软间隔中的越界样本）有非零系数。这并非人为剪枝，而是 KKT 条件与最大间隔几何共同导致的。注意支持向量的数量并不受维度直接限制，在软间隔与高噪声数据中可能接近 $n$。

**核化。** 上面的所有式子只出现 $\langle\phi(x_i),\phi(x_j)\rangle$，因此只需把 $K_{ij}$ 换成任意半正定核矩阵即可隐式使用高维特征映射。对偶问题规模为 $n$ 个变量，但当 $n$ 很大时核矩阵 $O(n^2)$ 存储成为瓶颈。

## 推导二：软间隔对偶、盒约束与惩罚参数 C 的作用

软间隔原始问题有不等式约束 $y_i(w^\top\phi(x_i)+b)\ge1-\xi_i$、$\xi_i\ge0$。引入乘子 $\alpha_i\ge0$ 与 $\mu_i\ge0$：

$$
\mathcal L=\frac12\|w\|^2+C\sum_i\xi_i-\sum_i\alpha_i\bigl[y_i(w^\top\phi(x_i)+b)-1+\xi_i\bigr]-\sum_i\mu_i\xi_i .
$$

对 $w,b,\xi$ 求导令零：

$$
w=\sum_i\alpha_i y_i\phi(x_i),\qquad
\sum_i\alpha_i y_i=0,\qquad
C-\alpha_i-\mu_i=0 .
$$

由 $\mu_i\ge0$ 得 $0\le\alpha_i\le C$；代回后 $\xi_i$ 项全部消去，对偶问题为

$$
\max_{\alpha}\;\sum_{i=1}^n\alpha_i-\frac12\sum_{i,j}\alpha_i\alpha_j y_i y_jK_{ij}
\quad\text{s.t.}\quad 0\le\alpha_i\le C,\quad\sum_{i=1}^n\alpha_i y_i=0 .
$$

与硬间隔相比，只多了上界 $\alpha_i\le C$（盒约束）。完整 KKT 条件为

$$
y_i f(x_i)\ge1-\xi_i,\quad \xi_i\ge0,\quad \alpha_i\ge0,\quad \mu_i\ge0,
$$
$$
\alpha_i\bigl[y_i f(x_i)-1+\xi_i\bigr]=0,\quad \mu_i\xi_i=0,\quad C-\alpha_i-\mu_i=0 .
$$

由此可以分类讨论：

- $\alpha_i=0$：则 $\mu_i=C>0$，由 $\mu_i\xi_i=0$ 得 $\xi_i=0$，且允许 $y_i f(x_i)\ge1$；样本在间隔外或被正确分类。
- $0<\alpha_i<C$：则 $\mu_i=C-\alpha_i>0$，故 $\xi_i=0$，且 $y_i f(x_i)=1$；样本恰好位于间隔边界，是「自由支持向量」。
- $\alpha_i=C$：则 $\mu_i=0$，$\xi_i\ge0$；若 $\xi_i=0$ 则样本在边界上，若 $\xi_i>0$ 则样本违反间隔（落入间隔内部或越过决策面），称为越界支持向量。

$b$ 的确定方式与硬间隔相同：取任一自由支持向量 $0<\alpha_i<C$，用 $b=y_i-\sum_j\alpha_j y_jK(x_j,x_i)$；若没有自由支持向量（例如 $C$ 很小时的退化情形），KKT 条件只给出 $b$ 的一个区间，可取区间中点或通过原始问题求解器返回的对偶信息确定。$C$ 的几何意义可以从原始目标读出：增大 $C$ 使越界代价更贵，模型倾向于减小违反量，间隔可能变窄；减小 $C$ 允许更多违反，间隔变宽、模型更简单但偏差更大。当 $C\to\infty$ 且数据可分时，软间隔退化为硬间隔。

**对偶目标与原始目标的关系。** 在对偶最优解处，原始目标值为

$$
\frac12\|w^*\|^2+C\sum_i\xi_i^*=\sum_i\alpha_i^*-\frac12\sum_{i,j}\alpha_i^*\alpha_j^*y_i y_jK_{ij},
$$

与对偶值相等；后者只依赖 $\alpha$ 与核矩阵，便于用 SMO 或坐标下降求解。预测时

$$
f(x)=\sum_{i\in SV}\alpha_i y_iK(x_i,x)+b,
$$

每条查询需要与所有支持向量计算核函数，复杂度 $\mathcal O(|SV|\cdot d_{\mathrm{kernel}})$；若使用线性核并保存 $w$，预测降为 $\mathcal O(d)$。

## 推导三：核函数、RKHS 与表示定理

### 从显式特征映射到核技巧

多项式核 $K(x,z)=(c+x^\top z)^2$（取 $c=1,d=2$）展开为

$$
(1+x^\top z)^2=1+2\sum_j x_jz_j+\sum_jx_j^2z_j^2+2\sum_{j<k}x_jx_kz_jz_k
=\phi(x)^\top\phi(z),
$$

其中显式特征映射可以取

$$
\phi(x)=\bigl(1,\sqrt2 x_1,\dots,\sqrt2 x_d,x_1^2,\dots,x_d^2,\sqrt2 x_1x_2,\dots,\sqrt2 x_{d-1}x_d\bigr)^\top .
$$

原始输入是 $d$ 维，映射后维度约 $1+2d+d(d-1)/2$；当 $d=100$ 时约 5151 维，但计算核只需一次内积加平方。更一般地，多项式核 $(c+x^\top z)^d$ 在 $c>0$ 时的隐式特征空间包含所有次数不超过 $d$ 的单项式（$c=0$ 时只含 $d$ 次齐次项），系数由二项式展开决定。RBF 核对应无限维特征空间：利用

$$
\|x-z\|^2=\|x\|^2+\|z\|^2-2x^\top z,
$$

$$
\exp\Bigl(-\frac{\|x-z\|^2}{2\sigma^2}\Bigr)
=\exp\Bigl(-\frac{\|x\|^2}{2\sigma^2}\Bigr)\exp\Bigl(-\frac{\|z\|^2}{2\sigma^2}\Bigr)\exp\Bigl(\frac{x^\top z}{\sigma^2}\Bigr),
$$

把 $\exp(x^\top z/\sigma^2)$ 按 $(x^\top z)^k$ 展开，系数全为正；每个 $(x^\top z)^k$ 都是半正定核（它对应张量特征映射），因此 RBF 核是半正定的。它无法用有限维特征向量表示（对 $\mathbb{R}^d$ 上的标准 RBF 核，特征空间是无限维的）。

### 核矩阵半正定条件

若 $K(x,z)=\langle\phi(x),\phi(z)\rangle_\mathcal H$，则对任意 $c_1,\dots,c_m$ 与点 $x_1,\dots,x_m$，

$$
\sum_{i,j}c_ic_jK(x_i,x_j)=\Bigl\|\sum_i c_i\phi(x_i)\Bigr\|_\mathcal H^2\ge0,
$$

所以核矩阵必半正定。反过来，由 Mercer 定理（在连续紧支撑等正则条件下），半正定核可以分解为特征函数展开 $K(x,z)=\sum_k\lambda_k\psi_k(x)\psi_k(z)$，$\lambda_k\ge0$，给出一个特征映射。有限样本情形只需核矩阵半正定即可保证对偶规划是凸的。反例：$K(x,z)=\langle x,z\rangle$ 的负定版本或 $K(x,z)=\exp(\|x-z\|^2/(2\sigma^2))$（去掉负号）不是半正定核，直接代入对偶目标可能出现无界或非凸问题。

### 再生核希尔伯特空间与表示定理

给定半正定核 $K$，构造 $\mathcal H_K$ 为函数空间，内积满足**再生性质**

$$
\langle f,K(x,\cdot)\rangle_{\mathcal H_K}=f(x),\qquad f\in\mathcal H_K,
$$

并令 $\|f\|_{\mathcal H_K}$ 为相应范数；核函数 $K(x,\cdot)$ 自身就是 $\mathcal H_K$ 中的点。核岭回归、核逻辑回归、SVM 等都可以写成

$$
\min_{f\in\mathcal H_K}\;\frac12\|f\|_{\mathcal H_K}^2+\sum_{i=1}^n L\bigl(y_i,f(x_i)\bigr)
$$

的**正则化经验风险最小化**（SVM 中 $L$ 是合页损失）。**表示定理**指出：若 $L$ 是任意函数（不必凸，也不必可微），最小化上式的最优解可以取为训练样本处核函数的有限线性组合

$$
f^*(x)=\sum_{i=1}^n\alpha_iK(x_i,x).
$$

证明要点：把 $\mathcal H_K$ 分解为 $\mathcal V=\operatorname{span}\{K(x_1,\cdot),\dots,K(x_n,\cdot)\}$ 与其正交补 $\mathcal V^\perp$。任意 $f\in\mathcal H_K$ 写成 $f=f_\parallel+f_\perp$，其中 $f_\perp\perp\mathcal V$。由再生性质，对每个 $i$ 有

$$
f_\perp(x_i)=\langle f_\perp,K(x_i,\cdot)\rangle=0,
$$

所以加入 $f_\perp$ 不改变任何训练损失；但由勾股定理 $\|f\|^2=\|f_\parallel\|^2+\|f_\perp\|^2$，取 $f_\perp=0$ 只会降低（或保持）正则项。因此最优解可限制在 $\mathcal V$ 中，即由至多 $n$ 个核函数线性组合表示。这个定理说明核方法的「维数灾难」被转化为「样本数规模」：无需在无限维特征空间显式搜索，只需在 $n\times n$ 的核矩阵上求解。代价是训练复杂度通常随 $n$ 增长，详见下一节。

## 推导四：间隔界、合页损失与泛化

设特征向量满足 $\|\phi(x)\|_\mathcal H\le R$（对 RBF 核取 $K(x,x)=1$，故 $R=1$）。对几何间隔至少 $\gamma$ 且无偏置（或增广后受控偏置）的线性分类器，经典结果给出 VC 维上界

$$
\operatorname{VCdim}\le\Bigl\lfloor\frac{R^2}{\gamma^2}\Bigr\rfloor+1
$$

（具体常数与是否含偏置有关，此处只保留主项）。把它代入 VC 泛化界，以至少 $1-\delta$ 的概率有

$$
R(f)\le \widehat R_{\mathrm{emp}}(f)+\mathcal O\left(\sqrt{\frac{R^2/\gamma^2+\log(1/\delta)}{n}}\right).
$$

这说明：**在特征空间范数有界时，大间隔可以降低假设空间容量，而且这个容量界不显式依赖特征空间维数**。这是硬间隔 SVM 获得良好泛化保证的理论动机。边界也很明确：该界只对硬间隔分类器直接适用；软间隔需要结合合页损失与 Rademacher 复杂度另外分析；特征范数 $R$ 可能随核参数增大（例如多项式核的特征范数增长很快），因此「高维核」并不自动使界变小；在实际数据上界往往很松，不能据此断言某个核一定更好。合页损失提供了另一条联系：因为 0-1 损失被合页损失上界，经验合页风险越小，训练 0-1 错误率的上界越低，但它不是概率校准的似然。

## 算法、实现流程与复杂度

求解 SVM 的标准做法是解对偶二次规划；通用 QP 求解器、SMO（sequential minimal optimization）与对偶坐标下降都可使用。对线性核的大规模问题，直接优化原始/对偶形式的线性 SVM（如 LIBLINEAR 风格）通常比核 SVM 更高效。下面给出 SMO 一对变量的更新骨架：

```text
算法: SMO 的一步（维护 Σ α_i y_i = 0）
输入: 核矩阵 K, 标签 y∈{−1,+1}ⁿ, 惩罚 C, 当前 α, b, 容差 ε
1. 选择违反 KKT 的点对 (i, j)（例如最大步长或启发式）
2. E_i ← f(x_i) − y_i,  E_j ← f(x_j) − y_j
3. η ← K_ii + K_jj − 2 K_ij
   若 η ≤ 0: 跳过该对（或做边界检查）
4. 计算 α_j 的可行区间 [L, H]:
   若 y_i ≠ y_j: L = max(0, α_j − α_i), H = min(C, C + α_j − α_i)
   否则:        L = max(0, α_i + α_j − C), H = min(C, α_i + α_j)
5. α_j_new ← clip(α_j + y_j (E_i − E_j) / η, L, H)
6. α_i_new ← α_i + y_i y_j (α_j − α_j_new)
7. 更新 b（若 α_i 或 α_j 落在 (0,C) 内用对应点，否则用两侧界）
8. 更新误差缓存；重复直到所有 KKT 违反量小于 ε
```

复杂度与工程注意事项：

| 操作 | 时间复杂度 | 空间复杂度 | 适用与注意事项 |
| --- | --- | --- | --- |
| 构造核矩阵（$n$ 样本，单次核代价 $d_K$） | $\mathcal O(n^2 d_K)$ | $\mathcal O(n^2)$ | 准确核 SVM 的第一步；$n=10^5$ 时存储不可行 |
| 通用对偶 QP 求解 | 最坏 $\mathcal O(n^3)$ | $\mathcal O(n^2)$ | 中小规模；凸 QP，需注意尺度与数值容差 |
| SMO 单次迭代 | $\mathcal O(n)$（查核矩阵)/$\mathcal O(n d_K)$（现算核） | $\mathcal O(n)$ 额外 + 核矩阵 | 实际迭代次数依赖数据与 $C$；易于增量更新 |
| 线性 SVM 坐标下降 | 每轮 $\mathcal O(n d)$ | $\mathcal O(n d)$（或稀疏 $\mathcal O(nnz)$） | 高维稀疏特征首选；无核矩阵瓶颈 |
| 预测（核） | $\mathcal O(\vert SV\vert  d_K)$ | $\mathcal O(\vert SV\vert )$ | $\vert SV\vert $ 可能接近 $n$；批量可矩阵化 |
| 预测（线性核存 $w$） | $\mathcal O(d)$ | $\mathcal O(d)$ | 线性核下 $w=\sum\alpha_i y_i x_i$ |
| Nyström 近似 | $\mathcal O(nm^2+m^3)$ 构建，之后线性 | $\mathcal O(nm)$ | 取 $m\ll n$ 个地标点；质量依赖核谱衰减 |
| 随机傅里叶特征 | $\mathcal O(nD)$ 生成特征，线性训练 | $\mathcal O(nD)$ | 仅对平移不变核；$D$ 个随机频率近似核，误差随 $D$ 下降 |

**大规模核近似。** Nyström 方法从训练集随机选 $m$ 个地标点，构造低秩核近似 $K\approx K_{nm}K_{mm}^{-1}K_{mn}$，再把 $\tilde\phi(x)=K_{mm}^{-1/2}k_m(x)$ 当作 $m$ 维特征，随后可用线性 SVM 训练，总成本显著低于 $O(n^3)$。随机傅里叶特征针对平移不变核 $K(x-z)$：由 Bochner 定理，$K$ 是某个概率分布 $p(\omega)$ 的特征函数；采样 $\omega_1,\dots,\omega_D\sim p$、$b_1,\dots,b_D\sim\mathrm{Unif}[0,2\pi]$，令

$$
z(x)=\sqrt{\frac2D}\bigl(\cos(\omega_1^\top x+b_1),\dots,\cos(\omega_D^\top x+b_D)\bigr),
$$

则 $\mathbb{E}[z(x)^\top z(y)]=K(x-y)$，且近似误差通常随 $1/\sqrt D$ 下降（依赖核的光滑性）。这两类方法把「精确核 SVM」变成「近似核 + 线性模型」，代价是近似误差、随机性与额外的特征维数，且对非平移不变核（如某些多项式核）不直接适用。支持向量回归（SVR）用 $\varepsilon$-不敏感损失把同一对偶框架推广到回归，核心仍是核矩阵与对偶稀疏性。

## 变体、比较与设计权衡

下表从「决策规则、输出、稀疏性、计算代价、典型场景」比较相关方法：

| 方法 | 核心目标 | 输出类型 | 解的结构 | 训练代价 | 适用场景与边界 |
| --- | --- | --- | --- | --- | --- |
| 硬间隔 SVM | $\frac12\lVert w\rVert^2$，约束 $y_if_i\ge1$ | 硬分类 | 稀疏（仅边界点 $\alpha_i>0$） | 核矩阵 $\mathcal O(n^2)$，QP 至 $\mathcal O(n^3)$ | 严格可分、低噪声；不可分时无解 |
| 软间隔 SVM | $\frac12\lVert w\rVert^2+C\sum\xi_i$ | 硬分类/打分 | 稀疏；越界点也可为非零 | 同上；$C$ 控制间隔–违反权衡 | 含噪分类、文本/生物信息基线；概率需后处理 |
| 核岭回归 | $\frac12\lVert f\rVert_\mathcal H^2+\sum(y_i-f_i)^2$ | 回归 | 一般所有 $\alpha_i\ne0$（不稀疏） | $(K+\lambda I)^{-1}y$，$\mathcal O(n^3)$ | 回归、小样本非线性；无稀疏性 |
| 高斯过程回归 | 贝叶斯边际似然，核协方差 | 预测均值与方差 | 非参数；核矩阵同样 $\mathcal O(n^2)$ | $\mathcal O(n^3)$ | 需要不确定性；详细见 [高斯过程](unit:fnd.ml.bayes.gp) |
| 逻辑回归 | 交叉熵 $+\frac{\lambda}{2}\lVert w\rVert^2$ | 概率 | 稠密（无 L1 时） | 梯度 $\mathcal O(np)$/步，IRLS $\mathcal O(np^2+p^3)$ | 需概率、样本量大；线性边界或需基函数 |
| 线性 SVM（原始求解） | 合页损失 $+\frac{\lambda}{2}\lVert w\rVert^2$ | 打分 | $w$ 稠密或稀疏特征下稀疏 | 每轮 $\mathcal O(nnz)$ | 高维稀疏文本、在线/大规模 |
| 核近似 + 线性模型 | 近似后合页/逻辑损失 | 同线性模型 | 取决于线性求解器 | 近线性于 $n$ 与 $m$/$D$ | 中大规模核方法；依赖近似质量 |
| SVR | $\frac12\lVert w\rVert^2+C\sum\ell_\varepsilon$ | 连续回归 | 稀疏支持向量 | 同为 QP/核矩阵 | 非线性回归、需控制异常值；无概率输出 |

常用核的选择：

| 核 | 表达式 | 超参数 | 关键性质 | 典型使用与注意 |
| --- | --- | --- | --- | --- |
| 线性核 | $x^\top z$ | 无/正则 $C$ | 特征维度线性，直接可解释 $w$ | 高维稀疏文本、样本多时优先；非线性弱 |
| 多项式核 | $(c+x^\top z)^d$ | $c>0$, $d$, $C$ | 显式特征含所有 $\le d$ 次单项式（$c=0$ 时仅 $d$ 次） | 需特征交互；高 $d$ 特征范数与数值溢出，需缩放 |
| RBF/高斯核 | $\exp(-\lVert x-z\rVert^2/(2\sigma^2))$ | $\sigma$（或 $\gamma=1/(2\sigma^2)$）, $C$ | 无限维特征、平移不变、通用逼近 | 中小规模非线性数据；须标准化特征；$\gamma$ 大过拟合 |
| Laplacian 核 | $\exp(-\lVert x-z\rVert_1/\sigma)$ | $\sigma$, $C$ | 非光滑、对异常值较稳；对应 RKHS 比 RBF 粗 | 图像/空间数据；对尺度敏感 |
| Sigmoid 核 | $\tanh(\kappa x^\top z+c)$ | $\kappa,c$ | **并非对所有参数半正定** | 不能想当然用于对偶 QP；除非参数区间满足条件 |
| 字符串/序列核 | 子串计数等 | 窗口、长度 | 离散对象上的内积 | NLP/生物序列；需设计特征/有偏 |

## 手算示例：三个可复算的小例子

### 示例一：二维硬间隔 SVM 的对偶验证

取三个点：正类 $x_1=(1,1),x_2=(1,-1)$（$y_1=y_2=+1$），负类 $x_3=(-1,0)$（$y_3=-1$）。由对称性设 $w=(w_1,0)$。约束为

$$
w_1+b\ge1\quad(\text{两个正类}),\qquad w_1-b\ge1\quad(\text{负类}).
$$

两式相加得 $2w_1\ge2$，最小化 $\frac12\|w\|^2$ 取 $w_1=1$，进而 $b=0$；此时 $w=(1,0)$，三个点都满足 $y_if(x_i)=1$，几何间隔 $1/\|w\|=1$，三个点都是支持向量。验证对偶解：由 $w=\sum_i\alpha_i y_i x_i$ 的第 2 分量得 $\alpha_1-\alpha_2=0$，故 $\alpha_1=\alpha_2$；等式约束 $\alpha_1+\alpha_2-\alpha_3=0$ 给出 $\alpha_3=2\alpha_1$；第 1 分量 $\alpha_1+\alpha_2+\alpha_3=1$ 给出 $4\alpha_1=1$，即

$$
\alpha_1=\alpha_2=\frac14,\qquad \alpha_3=\frac12,\qquad \sum_i\alpha_i=1.
$$

对偶目标值为

$$
\sum_i\alpha_i-\frac12\|w\|^2=1-\frac12=\frac12,
$$

与原始目标 $\frac12\|w\|^2=\frac12$ 相等；决策函数 $f(x)=x_1$，分类边界为 $x_1=0$。若把负类点换成 $x_3=(0.5,0)$（见示例二），线性可分但间隔变小，对偶与原始仍一致。

### 示例二：一维软间隔 SVM 的 C 转折

设一维特征，正类点在 $x=1$（$y=+1$），负类点在 $x=0.5$（$y=-1$），模型 $f(x)=wx+b$。原始问题

$$
\min_{w,b,\xi\ge0}\;\frac12w^2+C(\xi_1+\xi_2)
\quad\text{s.t.}\quad w+b\ge1-\xi_1,\quad -(0.5w+b)\ge1-\xi_2 .
$$

忽略第一个违反（正类点可以落在边界上），令 $w+b=1$，则 $b=1-w$，第二个约束给出 $-(0.5w+1-w)=-1+0.5w\ge1-\xi_2$，即 $\xi_2\ge2-0.5w$。目标化为

$$
\frac12w^2+C(2-0.5w),
$$

对 $w$ 求导得 $w=C/2$。只要 $C\le8$，就有 $w=C/2\le4$、$\xi_2=2-C/4\ge0$。例如 $C=2$ 时

$$
w=1,\quad b=0,\quad \xi_1=0,\quad \xi_2=1.5,\quad
\text{目标}=\frac12\cdot1^2+2\cdot1.5=3.5 .
$$

对偶验证：$\alpha_1=\alpha_2=C=2$，则 $w=\alpha_1\cdot1-\alpha_2\cdot0.5=2-1=1$，$\sum\alpha_i y_i=2-2=0$；对偶值

$$
4-\frac12\bigl(4\cdot1+4\cdot0.25+2\cdot2\cdot2\cdot(-1)\cdot0.5\bigr)
=4-\frac12(4+1-4)=3.5,
$$

与原始一致。当 $C=8$ 时 $w=4,b=-3$，两约束都取等号且 $\xi_2=0$，目标为 $8$；当 $C>8$ 时硬间隔解 $(w,b)=(4,-3)$ 已经可行，软间隔退化为硬间隔，目标恒为 $8$。这说明 $C$ 达到某个转折点后继续增大不再改变解。

### 示例三：多项式核的隐式计算

取 $d=2$、$c=1$、$x=(1,2)^\top$、$z=(2,1)^\top$。直接计算

$$
K(x,z)=(1+x^\top z)^2=(1+1\cdot2+2\cdot1)^2=5^2=25.
$$

显式特征映射取 $\phi(x)=(1,\sqrt2x_1,\sqrt2x_2,x_1^2,\sqrt2x_1x_2,x_2^2)$，则

$$
\phi(x)=(1,\sqrt2,2\sqrt2,1,2\sqrt2,4),\qquad
\phi(z)=(1,2\sqrt2,\sqrt2,4,2\sqrt2,1).
$$

逐项相乘求和：$1+4+4+4+8+4=25$，与核函数一致。这说明核技巧只需一次内积与平方，不必在 6 维（或更高维）特征空间里显式存储坐标。

## 成立条件、反例与常见误区

1. **误区：「核函数只要对称、能算相似度就行。」** 对偶 QP 的凸性依赖核矩阵半正定。反例：$K(x,z)=\exp(\|x-z\|^2/(2\sigma^2))$ 或某些 Sigmoid 核参数下核矩阵不是半正定，直接优化对偶可能得到非凸问题或无界解。核矩阵对所有有限样本集半正定是必要条件，也是构造有效 RKHS 的入口。
2. **误区：「间隔最大化保证测试误差不会比别的分类器差。」** 间隔界是容量上界，依赖特征范数 $R$ 与训练分布；在特征映射不合适、标签噪声大、分布偏移时，SVM 仍可能过拟合或表现不佳。且软间隔的界不同于硬间隔，不能直接把 $\operatorname{VCdim}\le R^2/\gamma^2+1$ 套到任意核上。
3. **误区：「支持向量越多，模型越差/越复杂。」** 支持向量数量与间隔违反量、正则化、数据几何和 $C$ 有关；在噪声大或 $C$ 很大时，可能大量样本 $\alpha_i=C$。复杂度更多由核矩阵规模与支持向量比例共同决定；$|SV|$ 可作为诊断，但不是直接的泛化度量。
4. **误区：「SVM 的输出就是概率。」** $f(x)$ 是有符号距离，未经校准的数值不能解释为概率。Platt 缩放用逻辑函数拟合打分到概率，需交叉验证避免过拟合；当类别不平衡或分布偏移时，校准与决策阈值要重估。需要原生概率可考虑逻辑回归或贝叶斯方法。
5. **误区：「核 SVM 一定能处理大规模数据，只是慢一点。」** 精确核方法的核矩阵存储 $\mathcal O(n^2)$、训练最坏 $\mathcal O(n^3)$；当 $n$ 达到百万级时不可行。Nyström、随机傅里叶特征与线性 SVM 是近似或替代路线，但近似误差依赖核谱/平滑性，且随机特征对非平移不变核不直接适用。
6. **误区：「RBF 核是通用逼近器，所以总比线性核好。」** 通用逼近是总体极限性质，依赖合适的超参数（$\sigma$ 或 $\gamma$）与足够数据；高维/小样本下 RBF 可能因距离集中而退化（所有点距离近似相等），线性核或树模型反而更好。特征未标准化时 RBF 距离会被大尺度特征主导。
7. **误区：「$C$ 越大分类越准。」** $C$ 增大使训练违反更少，但可能过拟合噪声，间隔变窄；$C$ 过小则欠拟合、大量越界。应结合交叉验证、类别权重与校准曲线选择；对不平衡数据，可对不同类使用不同 $C$ 或样本权重。
8. **边界：多分类与结构化输出。** 标准 SVM 是二分类；多分类可用一对多（OVA，训练 $K$ 个）或一对一（OVO，训练 $K(K-1)/2$ 个），代价与类别不平衡处理各不相同。结构化 SVM 可推广到序列/树但需要定制损失与解码；序列标注中的 HMM/CRF 与本单元的关系见 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)。
9. **边界：缺失值与类别特征。** SVM 要求数值特征与有限核值；缺失值需插补或设计专门的核/字符串核，类别特征需编码，编码方式会改变几何与核距离。

## 前沿与开放问题

SVM 与核方法的核心数学已成熟，2024 年后的活跃方向集中在**大模型时代经典基线的重新评估、分布偏移下的核/间隔方法、以及大规模核近似与神经核理论**：

- **经典方法在文本分类中的再比较。** OOM@GermEval 2026 共享任务论文（KONVENS 2026 同行评议）在同一德语攻击性语言检测任务上比较经典机器学习、现代编码器 ModernGBERT 与少样本 LLM（[Fröhlich et al., 2026](source:nlp-textclass-llm-2026)）。这类工作把 SVM/线性模型重新放回「小数据、低算力、可解释」场景的候选集；争议在于调参预算、评价指标（宏平均 F1 与校准）、标注噪声与少样本 LLM 的方差，证据尚不足以推出「经典方法普遍优于/劣于微调模型」的结论。
- **分布偏移下的核方法与重要性加权。** 2026 年分布偏移统一综述把经典协变量/标签偏移与基础模型偏移放在同一框架中，讨论重要性加权、RKHS 分布鲁棒优化与无标签性能估计（[Khan & Syed, 2026](source:khan-2026-shift-survey)，arXiv 预印本）。核方法在支持重叠不足时权重方差爆炸；如何在偏移下保持间隔/校准并给出可检验保证仍是开放问题，相关分类见 [分布偏移的类型、假设与可识别性](unit:fnd.ml.shift.taxonomy)。
- **神经核视角的延续。** 无限宽网络的训练极限对应核回归，神经正切核（NTK）把「核方法」带回深度学习理论（[Jacot et al., 2018](source:jacot-2018-ntk)，NeurIPS 2018，非 2024+ 前沿，但为理解现代核视角的关键背景）。有限宽网络能学习特征而 NTK 极限近似固定核，这一差距的定量刻画、以及核方法能否解释大模型微调中的低秩/特征学习，仍是开放问题，详见 [无限宽极限、神经正切核与特征学习](unit:fnd.dl.theory.ntk)。需要区分「核方法作为算法」与「核视角作为理论工具」，不要混为一谈。
- **大规模核近似与核选择。** Nyström、随机特征、稀疏核与低秩分解在中等规模仍被广泛使用，但在高维、重尾谱、非平移不变核与极端类别不平衡下，近似误差界与实际表现之间的差距、自动核选择/多核学习的可扩展性仍是开放问题。高斯过程与核贝叶斯的边界和核函数选择详见 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)。

## 自测与面试追问

1. **概念题**：为什么最大间隔分类面等价于最小化 $\frac12\|w\|^2$？硬间隔与软间隔在几何上分别对应什么？  
   *要点*：在归一化 $y_if_i\ge1$ 后，几何间隔为 $1/\|w\|$，最大化它即最小化 $\|w\|^2$。硬间隔要求所有点在自己一侧边界之外；软间隔允许点越过边界或决策面，用 $\xi_i$ 记录违反量并按 $C$ 收费。
2. **推导题**：写出软间隔 SVM 的拉格朗日函数，推导对偶目标与约束 $0\le\alpha_i\le C$，并解释哪些样本对应 $\alpha_i=0$、$0<\alpha_i<C$、$\alpha_i=C$。  
   *要点*：见「推导二」；互补松弛给出 $\alpha_i=0$ 在间隔外、$0<\alpha_i<C$ 在边界上（$\xi_i=0$ 且 $y_if_i=1$）、$\alpha_i=C$ 可能在边界或违反间隔；$b$ 可由任一自由支持向量算出。对偶目标与硬间隔相同，仅多盒约束；软间隔 Slater 条件保证强对偶。
3. **计算题**：在示例一的二维数据上，若把负类点改为 $x_3=(0.5,0)$ 且使用线性核，求硬间隔解、支持向量与几何间隔；再说明 $C=2$ 的软间隔解。  
   *要点*：由对称性设 $w=(w_1,0)$，约束为 $w_1+b\ge1$（两个正类）与 $-(0.5w_1+b)\ge1$（负类）；两式相加得 $1.5w_1\ge2$，故最小化 $\|w\|$ 取 $w_1=4$、$b=-3$，三个点都取等号，全是支持向量，几何间隔 $1/4$。取 $C=2$ 时允许负类点越界，解变为 $w=(1,0)$、$b=0$、$\xi_1=\xi_2=0$、$\xi_3=1.5$，目标值 $\frac12+2\cdot1.5=3.5$；$C\ge8$ 后退化为硬间隔解。
4. **应用题**：你有一个 10 万条文本、词表 50 万的稀疏多分类任务，想在一天内完成训练与推理。你会选线性核 SVM、RBF 核 SVM 还是核近似方法？说明理由与监控指标。  
   *要点*：精确核 SVM 的 $O(n^2)$ 核矩阵和 $O(n)$ 次核查询预测不可行；高维稀疏线性 SVM 或逻辑回归每轮 $O(nnz)$ 更合适，可用 L2/特征选择；若坚持核方法用 Nyström/随机特征但需验证近似误差；监控宏 F1/各类召回、校准、延迟与支持向量分布，并注意类别不平衡。
5. **设计题**：业务方要求 SVM 输出「可解释的概率风险」，并处理特征缺失与分布偏移。请指出至少三处需要改造的地方，并说明每一步的验证方式。  
   *要点*：SVM 原输出是几何打分，需 Platt/交叉验证校准并报告校准曲线（ECE/Brier，见 [指标、校准与分布偏移](unit:fnd.ml.statistics.metrics-calibration)）；缺失值要插补/专用核，插补会改变核距离；分布偏移下间隔与 $C$ 不再最优，需重加权/DRO 或重新训练，并做子群与漂移监控（见 [分布偏移类型](unit:fnd.ml.shift.taxonomy)）；可解释性需区分支持向量归因、特征级重要性与因果结论，不能把系数/距离直接当因果效应。

## 参考资料与覆盖检查

- Cortes & Vapnik, *Support-vector networks*（Machine Learning, 1995）：软间隔 SVM 的原始论文（[vapnik-1995](source:vapnik-1995)，同行评议）。
- Hastie, Tibshirani & Friedman, *The Elements of Statistical Learning*（2nd ed., 2009）：第 12 章 SVM、间隔与核方法（[esl](source:esl)）。
- Rasmussen & Williams, *Gaussian Processes for Machine Learning*（2006）：核函数的贝叶斯视角与高斯过程边界（[rasmussen-williams-2006-gpml](source:rasmussen-williams-2006-gpml)）。
- Jacot, Gabriel & Hongler, *Neural Tangent Kernel*（NeurIPS 2018）：无限宽网络与核极限（[jacot-2018-ntk](source:jacot-2018-ntk)）。
- Fröhlich et al., *OOM@GermEval 2026*（KONVENS 2026）：经典 ML 与神经模型/LLM 的文本分类比较（[nlp-textclass-llm-2026](source:nlp-textclass-llm-2026)）。
- Khan & Syed, *A Unified View of Distribution Shift in Machine Learning*（2026）：分布偏移综述（[khan-2026-shift-survey](source:khan-2026-shift-survey)，arXiv 预印本）。

**覆盖检查。** 本单元对应要点：① 硬间隔/软间隔最大化与支持向量——见「严格定义」「推导一/二」「示例一/二」；② 拉格朗日对偶、KKT 条件与稀疏解——见「推导一/二」与 KKT 分类讨论；③ 多项式、RBF 核与 RKHS 解释——见「推导三」「示例三」与内核表；④ 核矩阵规模、核选择与 $O(n^2)$–$O(n^3)$ 代价——见「算法、实现流程与复杂度」与大规模近似。与相邻单元的边界：NLP 中的文本分类实验与特征工程归 [文本特征、主题模型与经典分类](topic:fnd.nlp.textclass)；高斯过程的后验推断归 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)；神经正切核与无限宽极限归 [无限宽极限、神经正切核与特征学习](unit:fnd.dl.theory.ntk)；序列标注中的 HMM/CRF 归 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)。版本复核日期为 2026-12-23。
