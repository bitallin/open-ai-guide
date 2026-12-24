---
uid: fnd.dl.theory.ntk
kind: unit
title: 无限宽极限、神经正切核与特征学习
description: 推导无限宽网络的初始化高斯过程、经验神经正切核与梯度流核回归，说明核回归泛化界与 μP 缩放，并划清惰性训练和丰富特征学习的适用边界。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

单元 1 告诉我们网络能表示什么，却没有回答“梯度下降到底在优化什么”。2018 年前后，Jacot、Gabriel 与 Hongler 发现：当网络宽度趋于无穷、参数化与学习率取合适尺度时，训练过程中的输出可以用一个固定的核——神经正切核（neural tangent kernel，NTK）——来刻画，梯度流近似成为核回归。这一结果第一次把深层非线性网络的可训练性变成可解析的线性问题，也给出了优化与泛化的明确公式。

但它也带来新的误解：如果一切都能写成核方法，深度学习岂不是“只是一层特征映射加核回归”？事实上，NTK 极限只是**惰性（lazy）训练区域**的精确描述：参数在初始化附近移动很小，隐藏特征几乎冻结，只有输出层线性组合发生变化。真实有限宽网络、较长训练、权重衰减或较大学习率下，网络会进入**丰富（rich）/特征学习区域**：隐藏表示本身改变，核随训练演化，模型学出与任务结构对齐的特征。特征学习是深度学习区别于固定核方法的核心，却也是目前理论最不完整的部分。

本单元要回答：

- 为什么无限宽随机网络在初始化时趋于高斯过程？其核与训练用的 NTK 是否同一个？
- 如何从参数定义、求导和链式法则推导经验 NTK，并说明它为何在宽度极限下集中到确定性核？
- 梯度流为什么变成核梯度流？核回归/最小范数插值的解与泛化界是什么？
- 惰性与丰富区域如何用尺度、参数化（含 μP）与可测量指标区分？NTK 何时能解释实验结果，何时失效？
- 2024 年以后，grokking 与惰性—丰富转变的研究给 NTK 边界带来哪些新证据与开放问题？

学完本单元，你应能：

- 写出经验 NTK 的定义，推导两层 ReLU 网络的显式核，并正确区分初始化核与训练核；
- 推导固定核下的梯度流 ODE 与核回归解，解释插值、岭正则与有限训练时间的关系；
- 用 RKHS 范数与核矩阵迹给出 NTK 视角的泛化界，并指出它何时空洞；
- 解释 NTK 参数化、标准初始化与 μP 的尺度差异，以及为何“过参数化”不等于“惰性”；
- 评价 NTK 对有限宽特征学习、双下降与 grokking 的解释力边界。

先修是 [表示能力、万能逼近与深度分离](unit:fnd.dl.theory.approximation)、[初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)、[支持向量机、间隔与核技巧](unit:fnd.ml.classical.svm-kernel)、[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [概率论与统计推断](topic:fnd.math.probability)。本单元不重复核方法的 SVM 推导，也不深入一般高斯过程的推断算法（见 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)）；无限宽只作为深度学习理论与核方法的接口。

## 先修与直觉

把宽网络看成很多近似独立的随机特征。一个两层网络

$$
f_m(x)=\frac{1}{\sqrt m}\sum_{j=1}^{m}v_j\,\phi(w_j^\top x+b_j)
$$

可以理解为：每个隐藏单元 $j$ 从初始化分布中随机抽一个方向 $w_j$ 与偏置 $b_j$，产生特征 $\phi_j(x)$，再由 $v_j$ 加权平均并乘 $1/\sqrt m$ 保持输出尺度。当 $m\to\infty$ 时：

- **初始化视角**：对任意有限组输入 $x_1,\dots,x_n$，$f_m(x_i)$ 是大量近似独立、零均值、方差 $1/m$ 的随机变量之和；由中心极限定理，$(f_m(x_1),\dots,f_m(x_n))$ 趋于联合高斯分布，其协方差由“两个输入经过同一随机特征的内积”给出。这就是无限宽网络的高斯过程（GP）极限。
- **训练视角**：如果训练时参数只移动很小一步，函数可以一阶 Taylor 展开为 $f_\theta(x)\approx f_{\theta_0}(x)+\langle \nabla_\theta f_{\theta_0}(x),\theta-\theta_0\rangle$。这是一个关于参数增量线性的模型，其“特征”是梯度向量 $\nabla_\theta f_{\theta_0}(x)$。两个输入的相关性由梯度内积决定，即经验 NTK。只要训练过程中梯度方向变化不大并集中在极限核上，训练就等价于用这个核做梯度流/核回归。

直觉的关键词是“**随机特征 → 高斯过程；一阶线性化 → 核回归**”。但要注意三个边界：其一，初始化 GP 的核是隐藏特征协方差，NTK 还包含参数导数/训练项，两者一般不同；其二，一阶线性化只在参数位移相对于初始化很小时成立，这正是惰性假设；其三，有限宽网络的特征会随训练改变，核不再是固定的，NTK 只能作为基线而非完整理论。

## 严格定义、符号与假设

### 网络、损失与经验神经正切核

设网络 $f_\theta:\mathbb R^d\to\mathbb R$ 由参数向量 $\theta\in\mathbb R^P$ 参数化（$P$ 可随宽度 $m$ 增长），训练集为 $(x_i,y_i)_{i=1}^n$，使用均方误差

$$
\widehat L(\theta)=\frac{1}{2n}\sum_{i=1}^{n}\bigl(f_\theta(x_i)-y_i\bigr)^2.
$$

**定义（经验神经正切核）。** 在参数 $\theta$ 处，定义核矩阵（或函数）

$$
\widehat\Theta(\theta)(x,x')
=\sum_{p=1}^{P}\frac{\partial f_\theta(x)}{\partial\theta_p}
\frac{\partial f_\theta(x')}{\partial\theta_p}
=\bigl\langle \nabla_\theta f_\theta(x),\nabla_\theta f_\theta(x')\bigr\rangle .
$$

对训练点 $x_i,x_j$，记 $\widehat K_{ij}=\widehat\Theta(\theta)(x_i,x_j)$；其矩阵形式为 $\widehat K=JJ^\top$，其中 $J\in\mathbb R^{n\times P}$ 的第 $i$ 行为 $\nabla_\theta f_\theta(x_i)^\top$。对任意参数化，$\widehat K$ 都是半正定矩阵（Gram 矩阵），因为对任意向量 $c$，$c^\top\widehat K c=\|\sum_i c_i\nabla_\theta f_\theta(x_i)\|_2^2\ge0$。

**定义（NTK 参数化）。** 对 $L$ 层全连接网络，取

$$
h^{(0)}(x)=x,\qquad
h^{(l)}(x)=\phi\!\left(\frac{1}{\sqrt{m_{l-1}}}W^{(l)}h^{(l-1)}(x)+b^{(l)}\right),
$$

$$
f_\theta(x)=\frac{1}{\sqrt{m_{L-1}}}w^{(L)\top}h^{(L-1)}(x)+b^{(L)},
$$

其中 $W^{(l)}\in\mathbb R^{m_l\times m_{l-1}}$ 的各元素与偏置独立从 $\mathcal N(0,1)$ 采样（或按具体约定选方差），宽度 $m_1,\dots,m_{L-1}$ 趋于无穷。每层除 $\sqrt{m}$ 是为了让预激活与输出的方差保持在 $O(1)$，使网络在宽度变化时处于同一函数尺度。不同论文可能采用无偏置、不同方差或层数编号约定；结论的定性结构不变，但常数会变化。

**定义（极限神经正切核与核递归）。** 在适当正则条件（激活 Lipschitz/分段光滑、输入在紧集、初始化独立同分布）下，宽度趋于无穷时 $\widehat\Theta(\theta_0)$ 在有限输入集上集中到确定性核 $\Theta$。Jacot 等给出的递归为（省略部分归一化常数）：

$$
\Sigma^{(0)}(x,x')=x^\top x'+1,
$$

$$
\Sigma^{(l)}(x,x')=\mathbb E_{w,b}\big[\phi(w^\top x+b)\phi(w^\top x'+b)\big],\qquad
\dot\Sigma^{(l)}(x,x')=\mathbb E_{w,b}\big[\phi'(w^\top x+b)\phi'(w^\top x'+b)\big],
$$

其中期望里的 $w^\top x+b$ 与 $w^\top x'+b$ 是联合高斯变量，协方差由上一层核 $\Sigma^{(l-1)}$ 决定。神经正切核满足

$$
\Theta^{(0)}(x,x')=\Sigma^{(0)}(x,x'),\qquad
\Theta^{(l)}(x,x')=\Theta^{(l-1)}(x,x')\dot\Sigma^{(l)}(x,x')+\Sigma^{(l)}(x,x').
$$

直观上，$\Sigma^{(l)}$ 描述第 $l$ 层特征的协方差，$\dot\Sigma^{(l)}$ 描述激活导数之间的相关；$\Theta$ 通过“上一层的 $\Theta$ 乘本层导数相关，再加本层特征协方差”累积所有层权重与偏置的梯度贡献。

**定义（初始化高斯过程）。** 对固定有限输入集 $x_1,\dots,x_n$，在宽度趋于无穷时，网络初始化输出 $(f_{\theta_0}(x_1),\dots,f_{\theta_0}(x_n))$ 收敛到均值为零、协方差矩阵为 $\Sigma^{(L-1)}$ 的高斯过程（对两层网络，协方差为 $\mathbb E_{w,b}[\phi(w^\top x+b)\phi(w^\top x'+b)]$）。注意这个初始化核是 $\Sigma$，不是训练用的 $\Theta$；两者在非线性网络中一般不同。

### 惰性、丰富与假设清单

**定义（惰性与丰富训练）。** 给定训练时间区间 $[0,T]$，定义相对参数位移与核漂移：

$$
\rho_\theta(T)=\sup_{0\le t\le T}\frac{\|\theta_t-\theta_0\|_2}{\|\theta_0\|_2},\qquad
\rho_K(T)=\sup_{0\le t\le T}\frac{\|\widehat\Theta(\theta_t)-\Theta\|_{\mathrm{op}}}{\|\Theta\|_{\mathrm{op}}}.
$$

若在网络宽度增大时 $\rho_\theta(T)\to0$ 且 $\rho_K(T)\to0$（函数可行变化为 $\Theta(1)$），称训练处于**惰性（lazy）区域**；若隐藏特征/核在训练中发生 $\Theta(1)$ 变化，且表示逐渐与任务结构对齐，称处于**丰富（rich）或特征学习区域**。这只是一个操作性描述；不同文献会基于模型缩放因子 $\alpha$、核漂移或参数化给出略有不同的严格定义。重要的一点是：过参数化本身不自动保证惰性；参数化、初始化尺度、学习率、训练时间与损失函数都会影响 $\rho_\theta,\rho_K$ 的极限行为（[Chizat 等，2019](source:chizat-2019-lazy)）。

**假设清单。** 使用 NTK 结论时至少检查以下条件：

1. **宽度与极限顺序**：宽度按适当方式趋于无穷；实际网络有限宽，有限宽修正通常为 $O(1/\sqrt m)$ 量级，不能无条件忽略。
2. **初始化**：参数独立、同分布、零均值、方差使各层激活 $O(1)$；输入在紧集且范数有界；激活满足光滑性/有界性条件（ReLU 为分段光滑，需在常用正则条件下处理）。
3. **训练**：目标为均方损失（或光滑损失）；学习率/训练时间尺度满足惰性条件；参数位移相对初始化小，函数的一阶 Taylor 误差可忽略。
4. **数据**：数据点互异且核矩阵在数据上正定/可逆（或使用岭正则/伪逆定义最小范数解）；样本量与核病态程度决定数值与泛化行为。

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="ntk-fig-title ntk-fig-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ntk-fig-title">初始化高斯过程核与训练神经正切核的分工</title>
<desc id="ntk-fig-desc">上方分支表示随机初始化：有限输入上的输出趋于零均值高斯过程，协方差核为 Sigma。下方分支表示训练：参数一阶线性化得到经验 NTK，宽度极限下集中到确定性核 Theta，惰性区对应核回归；若核随训练漂移或特征改变，则进入丰富特征学习区。</desc>
<defs><marker id="ntk-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="18" y="42" width="150" height="60" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="93" y="66" text-anchor="middle">随机初始化</text><text x="93" y="86" text-anchor="middle">宽度 m → 无穷</text>
<rect x="220" y="42" width="170" height="60" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="305" y="66" text-anchor="middle">初始化输出是 GP</text><text x="305" y="86" text-anchor="middle">核为 Sigma</text>
<rect x="440" y="42" width="150" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="515" y="66" text-anchor="middle">训练与一阶线性化</text><text x="515" y="86" text-anchor="middle">经验核 Theta</text>
<rect x="625" y="42" width="120" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="685" y="66" text-anchor="middle">极限核 Theta</text><text x="685" y="86" text-anchor="middle">核回归</text>
<rect x="220" y="140" width="170" height="60" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="305" y="164" text-anchor="middle">惰性区</text><text x="305" y="184" text-anchor="middle">参数位移与核漂移趋零</text>
<rect x="440" y="140" width="170" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="525" y="164" text-anchor="middle">丰富区</text><text x="525" y="184" text-anchor="middle">核漂移、特征学习</text>
<rect x="625" y="140" width="120" height="60" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="685" y="164" text-anchor="middle">非线性泛化</text><text x="685" y="184" text-anchor="middle">grokking 等</text>
</g>
<g stroke="#586779" stroke-width="1.7" marker-end="url(#ntk-arrow)">
<line x1="169" y1="72" x2="216" y2="72"/><line x1="391" y1="72" x2="436" y2="72"/><line x1="591" y1="72" x2="621" y2="72"/>
<line x1="494" y1="103" x2="330" y2="136"/><line x1="545" y1="103" x2="520" y2="136"/>
<line x1="611" y1="170" x2="621" y2="170"/>
</g>
<text x="20" y="128" fill="#586779" font-family="sans-serif" font-size="11">不同核，不同对象</text>
<text x="350" y="140" fill="#586779" font-family="sans-serif" font-size="11">宽度极限下训练行为分岔</text>
</svg>
<figcaption>

图 1：初始化高斯过程核 Sigma 与训练神经正切核 Theta 是两个不同对象。宽度极限只保证在惰性区域收敛为固定核回归；有限宽、权重衰减与长训练可使核演化并进入丰富特征学习。

</figcaption>
</figure>

## 推导：从高斯过程到核回归

### 1. 两层网络的显式 NTK 与极限

为看清公式来源，取两层网络

$$
f_m(x)=\frac{1}{\sqrt m}\sum_{j=1}^{m}v_j\,\phi(w_j^\top x+b_j),
$$

其中 $w_j\sim\mathcal N(0,I_d)$、$v_j\sim\mathcal N(0,1)$，偏置作为可训练参数（手算时取初值 $b_j=0$，见后）。记 $\phi_j(x)=\phi(w_j^\top x+b_j)$、$\phi_j'(x)=\phi'(w_j^\top x+b_j)$。对参数求偏导：

$$
\frac{\partial f_m(x)}{\partial v_j}=\frac{1}{\sqrt m}\phi_j(x),\qquad
\frac{\partial f_m(x)}{\partial w_{jk}}=\frac{1}{\sqrt m}v_j\phi_j'(x)x_k,
$$

$$
\frac{\partial f_m(x)}{\partial b_j}=\frac{1}{\sqrt m}v_j\phi_j'(x).
$$

把同一参数的偏导相乘并对所有参数求和，得到经验 NTK：

$$
\widehat\Theta_m(x,x')
=\frac{1}{m}\sum_{j=1}^{m}\phi_j(x)\phi_j(x')
+\frac{1}{m}\sum_{j=1}^{m}v_j^2\phi_j'(x)\phi_j'(x')\bigl(x^\top x'+1\bigr).
$$

当 $m\to\infty$ 时，各隐藏单元独立同分布，$v_j$ 独立且 $\mathbb E[v_j^2]=1$，由大数定律：

$$
\Theta(x,x')
=\mathbb E_{w,b}\big[\phi(w^\top x+b)\phi(w^\top x'+b)\big]
+\mathbb E_{w,b}\big[\phi'(w^\top x+b)\phi'(w^\top x'+b)\big]\bigl(x^\top x'+1\bigr).
$$

这正是递归公式中 $\Theta^{(1)}=\Sigma^{(1)}+\Sigma^{(0)}\dot\Sigma^{(1)}$ 的两层形式：第一项是输出权重 $v$ 的贡献，第二项是隐藏权重 $w$ 与偏置 $b$ 的贡献。第一项只依赖特征协方差，第二项包含输入内积与偏置，因此**一般不等于初始化协方差 $\Sigma$**。这是后面手算中 $\Sigma(1,1)=1/2$ 而 $\Theta(1,1)=3/2$ 的原因。

### 2. 初始化为何趋于高斯过程

固定有限个输入 $x_1,\dots,x_n$，考虑 $f_m(x_i)=\sum_{j=1}^m \xi_{j,i}/\sqrt m$，其中 $\xi_{j,i}=v_j\phi(w_j^\top x_i+b_j)$ 在 $j$ 之间独立同分布，均值为零。对任意线性组合 $\sum_i a_i f_m(x_i)$，它是 $m$ 个独立零均值随机变量的和，方差为

$$
\sum_{i,i'}a_i a_{i'}\frac{1}{m}\sum_j\mathbb E[\xi_{j,i}\xi_{j,i'}]
\xrightarrow{m\to\infty}
\sum_{i,i'}a_i a_{i'}\mathbb E_{w,b}\big[\phi(w^\top x_i+b)\phi(w^\top x_{i'}+b)\big].
$$

由多元中心极限定理，$(f_m(x_1),\dots,f_m(x_n))$ 收敛到零均值高斯向量，协方差矩阵元素为

$$
\Sigma(x_i,x_{i'})=\mathbb E_{w,b}\big[\phi(w^\top x_i+b)\phi(w^\top x_{i'}+b)\big].
$$

对多层网络，可以用归纳：若第 $l-1$ 层的预激活/特征联合高斯，经过线性变换与逐元素激活 $\phi$ 后，固定输入集上的特征向量仍然是 $m$ 个近似独立单元的平均，中心极限定理给出下一层的协方差递归 $\Sigma^{(l)}$；最终输出协方差为 $\Sigma^{(L-1)}$。因此“无限宽初始化 = 高斯过程”是 CLT + 独立同分布初始化的结果，而不是 NTK 训练结论。训练动力学使用的是 NTK $\Theta$，它是初始化协方差加梯度相关项，不要混淆。

### 3. 梯度流线性化与核回归

使用全批量梯度流（连续时间极限，学习率 $\eta\to0$ 且重新缩放时间）：

$$
\dot\theta_t=-\nabla_{\theta}\widehat L(\theta_t)
=-\frac{1}{n}\sum_{i=1}^{n}\bigl(f_{\theta_t}(x_i)-y_i\bigr)\nabla_\theta f_{\theta_t}(x_i).
$$

记残差 $r_i(t)=f_{\theta_t}(x_i)-y_i$。对任意测试点 $x$，

$$
\frac{d}{dt}f_{\theta_t}(x)
=\bigl\langle \nabla_\theta f_{\theta_t}(x),\dot\theta_t\bigr\rangle
=-\frac{1}{n}\sum_{i=1}^{n}\widehat\Theta_t(x,x_i)\,r_i(t).
$$

若在训练区间内核近似固定为 $\Theta$（惰性极限；宽度趋于无穷使经验核集中到确定性极限），则

$$
\dot r(t)=-\frac{1}{n}K r(t),\qquad K_{ij}=\Theta(x_i,x_j),
$$

其解为 $r(t)=e^{-tK/n}r(0)$，于是

$$
f_t(x)=f_0(x)+\Theta(x,X)K^{-1}\bigl(I-e^{-tK/n}\bigr)\bigl(Y-f_0(X)\bigr),
$$

这里 $f_0(x)=f_{\theta_0}(x)$，$\Theta(x,X)$ 是行向量 $(\Theta(x,x_i))_i$。推导：对 $\dot f(x)=-(1/n)\Theta(x,X)r(t)$ 从 $0$ 到 $t$ 积分，并利用 $\int_0^t e^{-sK/n}ds=nK^{-1}(I-e^{-tK/n})$。

若核矩阵 $K$ 正定，则 $t\to\infty$ 时 $e^{-tK/n}\to0$，得到极限预测器

$$
f_\infty(x)=f_0(x)+\Theta(x,X)K^{-1}\bigl(Y-f_0(X)\bigr).
$$

当初始化输出 $f_0\equiv0$（或把初始化贡献看作先验中心）时，$f_\infty(x)=\Theta(x,X)K^{-1}Y$，这是无噪声核回归/最小范数 RKHS 插值解。若在损失中加入岭正则 $\lambda\|\theta-\theta_0\|^2$ 或限制训练时间，则得到带谱滤波的版本：有限时间 $t$ 对应因子 $1-e^{-t\lambda_j/n}$，不是与 $\lambda$ 完全等价的标量岭惩罚，但在早期停止与正则化之间提供了连接。**这说明 NTK 解不是“任意最小范数参数解”，而是在核 RKHS 中按核特征值分配复杂度的插值解。**

### 4. 核回归的泛化界与它的空洞风险

把预测器写成 RKHS 元素。定义核 $\Theta$ 的 RKHS $\mathcal H_\Theta$，满足再生性质 $f(x)=\langle f,\Theta(\cdot,x)\rangle_{\mathcal H_\Theta}$；核回归解 $f_\star=\sum_i\alpha_i\Theta(\cdot,x_i)$ 属于 $\mathcal H_\Theta$。若 $\|f_\star\|_{\mathcal H_\Theta}\le B$，对 RKHS 球 $\mathcal F_B=\{f\in\mathcal H_\Theta:\|f\|_{\mathcal H_\Theta}\le B\}$ 的经验 Rademacher 复杂度为

$$
\widehat{\mathcal R}_n(\mathcal F_B)
=\frac{B}{n}\mathbb E_{\xi}\left\|\sum_{i=1}^{n}\xi_i\Theta(\cdot,x_i)\right\|_{\mathcal H_\Theta}
\le \frac{B}{n}\sqrt{\sum_{i=1}^{n}\Theta(x_i,x_i)}
=\frac{B\sqrt{\operatorname{tr}K}}{n},
$$

其中 $\xi_i$ 是独立 Rademacher 符号，最后一步用了 $\mathbb E[\xi_i\xi_j]=\delta_{ij}$。在损失有界（例如取值于 $[0,1]$ 或经过 Lipschitz 变换）且使用标准集中不等式时，以至少 $1-\delta$ 的概率有

$$
R(f)\le \widehat R_n(f)+\frac{2B\sqrt{\operatorname{tr}K}}{n}
+\sqrt{\frac{\log(1/\delta)}{2n}}.
$$

这个界的意义与局限都很清楚：它把泛化归约到**目标在 RKHS 中的范数 $B$** 与**核矩阵的迹/谱**；当 $B$ 很大、$\operatorname{tr}K$ 很大或 $n$ 很小时界会空洞。对于深度网络任务，真实目标函数往往不是某个固定 RKHS 中低范数元素——网络通过特征学习改变表示，使有效核与任务对齐；反之，核插值即使训练误差为零，也可能在谱条件下才有非平凡泛化（良性过拟合的核版本）。因此看到“NTK 有泛化界”不等于“深度网络泛化已由 NTK 解释”。

### 5. 惰性 vs 丰富：尺度、μP 与特征更新

在标准初始化 $f(x)=\sum_{j=1}^m a_j\phi(w_j^\top x)$、$a_j\sim\mathcal N(0,1/m)$、$w_j\sim\mathcal N(0,I_d)$ 下，考察一步梯度：

$$
\frac{\partial \widehat L}{\partial w_j}=a_j\cdot O(1)=O(m^{-1/2}),\qquad
\frac{\partial \widehat L}{\partial a_j}=O(1).
$$

因此隐层权重每步位移为 $O(\eta m^{-1/2})$，而初始 $w_j=O(1)$（固定输入维数 $d$），相对位移 $O(\eta m^{-1/2})\to0$：固定训练步数/时间下，隐藏特征几乎不动，网络落入惰性区。另一方面，输出层梯度为 $O(1)$，若用相同学习率更新 $a_j$，输出改变量为 $\sum_j\Delta a_j\phi_j=O(m\eta)$，会随宽度发散；因此要保持输出尺度稳定，输出层学习率必须按 $1/m$ 量级缩放（具体常数依参数化约定）。这就是为什么“宽度变大”本身会改变有效的逐层学习率尺度。

**Chizat 等的尺度观点。** 过参数化模型在初始化附近是否线性化，取决于模型尺度、初始化与学习率的联合缩放。Chizat、Oyallon 与 Bach 用尺度因子 $\alpha$ 把模型写成输出尺度可调的形式，证明当 $\alpha\to\infty$（在合适训练时间/损失缩放下）训练在固定时间内参数的相对位移趋于零、一阶线性化误差可忽略，即使模型是非线性的；这被称为惰性训练（[Chizat 等，2019](source:chizat-2019-lazy)）。因此“宽网络一定惰性”不准确：惰性是**尺度条件**，不是单纯宽度或参数量的结果。Chizat 等的数值实验还显示，在视觉任务上把 CNN 训练到惰性区会使性能退化、难以超过线性方法；这说明惰性极限是分析工具，不是理想训练目标。

**μP（Maximal Update Parameterization）的动机。** NTK 参数化通过 $1/\sqrt{m}$ 缩放与统一学习率使宽度极限退化为固定核，隐藏特征冻结；μP 则按层设置初始化方差与学习率尺度，使每一层的特征更新在宽度趋于无穷时仍保持非零的 $O(1)$ 量级，从而保留特征学习，同时让最优学习率等超参数可以跨宽度迁移。不同论文与实现库对“fan-in 归一化、输出层是否单独缩放、Adam 与 SGD 的差异”有不同约定，具体指数必须按原始定义核对；共同点是：**要让无限宽极限不退化为惰性核，必须显式重标定逐层尺度**。这也解释了为什么实践中把模型加宽时，直接沿用原学习率/初始化常常得到不同的训练行为。

**有限宽的经验偏离。** 在有限宽、有限训练时间下，经验核会随训练变化。权重衰减、长训练、大学习率以及任务的结构性特征会推动核漂移与特征出现；grokking 研究正是利用这一点把“延迟泛化”解释为从惰性到丰富的过渡。少数理论工作保证过参数化下的优化收敛（[Allen-Zhu 等，2019](source:allen-zhu-2019-convergence)），但其宽度条件通常为样本数、深度与精度的多项式（阶数可能很高），不能直接说明实际模型处于 NTK 区或具有相同的泛化机制；它们主要回答“优化上能否达到零训练损失”，而非“特征是否被学习”。

## 算法、机制与复杂度：计算 NTK、解核回归与监测漂移

### 经验 NTK 与核回归流程

```text
输入: 网络 fθ, 数据 (X,Y), 正则 λ≥0, 选定参数点 θ0
1. 对每个训练点 x_i, 用反向模式自动微分计算梯度 g_i = ∇θ fθ(x_i)
2. 构造 K ∈ R^{n×n}: K_ij = <g_i, g_j>; K ← (K + K^T)/2
   // 也可用 JVP/VJP 批量计算 J J^T, 避免存储全部梯度
3. 解线性系统 (K + λI) α = Y
   // 正定核用 Cholesky; 病态时先做特征分解并对小特征值截断/加抖动
4. 预测: 对测试点 x*, 计算 Θ(x*,X) 与 f(x*) = Σ_i α_i Θ(x*,x_i)
5. 若分析训练动力学, 每 k 步重新计算 K_t 与 ||θ_t-θ0||/||θ0||, 记录漂移
输出: 预测与核诊断量 (谱、条件数、漂移)
```

**复杂度。** 计算 $n$ 个梯度为 $O(nP)$（反向传播一次约 $O(P)$；$P$ 为参数量），存储 $J$ 需 $O(nP)$，矩阵乘得到 $K$ 需 $O(n^2P)$；若使用无限宽极限核的递归/闭式公式，对 $n$ 个输入逐层计算 $n\times n$ 核矩阵，复杂度通常与宽度无关而由 $n^2$ 与层数/输入维数决定（依激活与实现）。解 $(K+\lambda I)\alpha=Y$ 需 $O(n^3)$ 时间、$O(n^2)$ 空间；大 $n$ 时可用共轭梯度（每步 $O(n^2)$）或 Nyström/随机特征近似，但近似误差依赖核谱衰减。**数值注意**：K 理论上半正定，浮点误差可能产生小负特征值，应显式对称化并加抖动；核在插值阈值附近或输入点相似时病态，条件数升高；ReLU 在折点不可导，实践用次梯度/平滑激活或对梯度取稳定约定；双精度或稳定 Cholesky 优于直接求逆。

**机制与诊断表。** 用三个可测量量区分区域：参数相对位移 $\rho_\theta$、核漂移 $\rho_K$、特征/梯度方向变化。若 $K_t$ 基本不变而测试误差随时间单调改善/收敛，接近 NTK 核回归；若 $K_t$ 显著变化且任务准确率在训练后段跃升，属于特征学习/丰富动力学；若宽度增大时 $\rho_K$ 反而减小但训练准确率不变，需检查是否只是核插值而非任务结构学习。

## 手算示例：两层 ReLU 网络的 NTK 与核回归

考虑简化两层网络，取输入维数 $d=1$、激活 $\phi(t)=\operatorname{ReLU}(t)$、$b_j=0$（偏置仍是可训练参数，初值为零），$w_j,v_j$ 独立 $\mathcal N(0,1)$，输入限制为正数 $x,x'>0$：

$$
f_m(x)=\frac{1}{\sqrt m}\sum_{j=1}^{m}v_j\operatorname{ReLU}(w_j x),\qquad
\phi_j(x)=\operatorname{ReLU}(w_jx).
$$

计算期望（利用 $w\sim\mathcal N(0,1)$ 与 $w x>0\iff w>0$）：

$$
\Sigma(x,x')=\mathbb E_{w}\big[\operatorname{ReLU}(wx)\operatorname{ReLU}(wx')\big]
=xx'\,\mathbb E[w_+^2]=\frac{xx'}{2},
$$

$$
\dot\Sigma(x,x')=\mathbb E_{w}\big[\mathbf{1}\{wx>0\}\mathbf{1}\{wx'>0\}\big]
=\mathbb P(w>0)=\frac{1}{2}.
$$

由两层 NTK 公式（含输入/偏置基项 $\Sigma^{(0)}(x,x')=xx'+1$）：

$$
\Theta(x,x')=\Sigma(x,x')+(xx'+1)\dot\Sigma(x,x')
=\frac{xx'}{2}+\frac{xx'+1}{2}
=xx'+\frac12.
$$

**对比初始化核与 NTK。** 在 $x=x'=1$ 处，初始化 GP 方差为 $\Sigma(1,1)=1/2$，而训练核 $\Theta(1,1)=1+1/2=3/2$。二者相差 3 倍，明确说明初始输出分布与训练动力学由不同核控制；若误把 $\Sigma$ 当成 NTK 会得到完全不同的插值解。

取两个训练点 $x_1=1,x_2=2$，标签 $Y=(1,0)^\top$。核矩阵为

$$
K=\begin{pmatrix}\Theta(1,1)&\Theta(1,2)\\\Theta(2,1)&\Theta(2,2)\end{pmatrix}
=\begin{pmatrix}1.5&2.5\\2.5&4.5\end{pmatrix}.
$$

其行列式 $\det K=1.5\cdot4.5-2.5^2=6.75-6.25=0.5>0$，特征值为

$$
\lambda_\pm=\frac{6\pm\sqrt{36-2}}{2}=\frac{6\pm\sqrt{34}}{2}\approx5.9155,\ 0.0845,
$$

条件数约 $70$。这说明虽正定，但最小特征方向很慢；无正则核回归在有限时间会先拟合大特征方向，小特征方向需要更长时间才收敛。

求逆：

$$
K^{-1}=\frac{1}{0.5}\begin{pmatrix}4.5&-2.5\\-2.5&1.5\end{pmatrix}
=\begin{pmatrix}9&-5\\-5&3\end{pmatrix},
\qquad
\alpha=K^{-1}Y=\begin{pmatrix}9\\-5\end{pmatrix}.
$$

插值预测为

$$
f(x)=9\,\Theta(x,1)-5\,\Theta(x,2)
=9\left(x+\frac12\right)-5\left(2x+\frac12\right)
=2-x.
$$

检查：$f(1)=1$、$f(2)=0$ 恰好拟合训练标签；测试点 $x=3$ 给出 $f(3)=-1$。由于正半轴上 $\Theta(x,x_i)=xx_i+1/2$ 是 $x$ 的线性函数，核在数据张成的函数空间里做的是线性外推；这说明 NTK 核本身带有强归纳偏置，其外推行为由核选择决定，不是“任意函数都能自动学好”。

若加入岭正则 $\lambda=1$：解 $(K+I)\alpha=Y$，有

$$
K+I=\begin{pmatrix}2.5&2.5\\2.5&5.5\end{pmatrix},\quad
\det=7.5,\quad
\alpha=\frac{1}{7.5}\begin{pmatrix}5.5\\-2.5\end{pmatrix}
=\begin{pmatrix}0.7333\\-0.3333\end{pmatrix},
$$

预测变为 $f(x)=0.0667x+0.2$：$f(1)\approx0.267$、$f(2)\approx0.333$、$f(3)=0.4$。正则解不再插值训练标签，而是收缩系数并给出更平滑预测；对比说明 λ（或早停/谱滤波）决定偏差—方差权衡。核回归的“零训练误差”只有在 $\lambda=0$ 且 $K$ 可逆时成立，且有噪声时零训练误差不一定带来低测试风险。

## 对比、变体与权衡

| 对象 | 定义/核 | 随机性 | 在训练中的角色 | 宽度趋于无穷的行为 |
| --- | --- | --- | --- | --- |
| 初始化输出高斯过程 | $\Sigma(x,x')=\mathbb E[\phi(w^\top x+b)\phi(w^\top x'+b)]$ | 对随机初始化产生随机函数 | 刻画初始预测分布、先验 | 有限维分布趋于零均值 GP |
| 经验 NTK | $\widehat\Theta(\theta)(x,x')=\langle\nabla_\theta f_\theta(x),\nabla_\theta f_\theta(x')\rangle$ | 依赖有限宽初始化/当前参数，是随机核 | 一阶线性化训练动力学 | 有限宽随机，宽度增大集中到 $\Theta$ |
| 极限 NTK | $\Theta$（递归公式） | 确定性核 | 核回归、RKHS、泛化界 | 宽度→∞ 的固定核；只对惰性区域精确 |
| 特征学习/丰富动力学 | 核随训练演化 $\widehat\Theta_t$ | 数据、初始化、优化器共同决定 | 任务特征形成、grokking 等 | 极限可能仍丰富（取决于参数化/尺度） |

| 维度 | 惰性（lazy/NTK）区域 | 丰富/特征学习区域 |
| --- | --- | --- |
| 参数位移 | 相对初值 $\rho_\theta\to0$（宽度极限） | 隐藏特征发生 $O(1)$ 变化 |
| 核漂移 | $\rho_K\to0$，经验核≈固定 $\Theta$ | $\rho_K$ 非零，核随训练改变 |
| 函数演化 | 初始化附近一阶线性化，近似核回归 | 二阶/高阶项重要，表示对齐数据 |
| 典型条件 | 宽度大、合适参数化与学习率、短训练/平方损失等 | 有限宽、较大学习率、权重衰减、长训练、任务结构强 |
| 优点 | 可解析：闭式解、RKHS 泛化界、优化保证 | 能超越固定核，学出任务特定特征，解释性能提升 |
| 局限 | 无法解释特征学习、grokking 的延迟泛化、某些尺度外推 | 缺少统一严格理论，依赖任务与优化细节，难以保证 |
| 诊断 | 监测 $\rho_\theta,\rho_K$，比较核回归基线 | 观察核/特征对齐、任务进展度量、消融权重衰减等 |

| 参数化/尺度 | 初始化与学习率典型特征 | 宽度极限下隐藏特征 | 超参数迁移与实践含义 |
| --- | --- | --- | --- |
| NTK 参数化 | 逐层显式 $1/\sqrt{m}$，权重 $O(1)$ 方差；统一缩放 | 固定/冻结为极限核（固定时间内） | 是分析极限，不是实际最佳训练配方；直接套用会限制特征学习 |
| 标准初始化 + 全局 lr | fan-in 缩放；所有层同一 lr | 依赖深度/学习率/训练时间，固定步数下可能近似惰性 | 扩宽模型时常需重新调 lr/初始化；不能假设行为自动不变 |
| μP | 逐层调整初始化与 lr（尤其输出层单独缩放） | 目标为保持每层特征更新 $O(1)$，保留丰富性 | 支撑最优 lr 跨宽度迁移的经验与理论；具体指数随约定/优化器变化 |

## 误区、反例与边界

1. **“无限宽网络的初始化核就是 NTK。”** 错误。初始化输出协方差是 $\Sigma$，经验/极限 NTK 是包含导数项的 $\Theta$；上面两层 ReLU 例子中 $\Sigma(1,1)=1/2$ 而 $\Theta(1,1)=3/2$。只有特殊线性模型等情形二者才可能重合。
2. **“只要宽度大、参数多，训练一定惰性。”** 错误。惰性依赖尺度条件：同一函数族在 NTK 参数化、标准初始化 + 不同学习率、μP 下，宽度极限的动力学不同；Chizat 等表明需要联合控制模型尺度、初始化与学习率。有限宽网络在权重衰减或长训练下也会出现显著特征学习。
3. **“NTK 对有限宽网络是精确的。”** 近似，不是恒等。经验核依赖初始化与参数位置，有限宽有 $O(1/\sqrt m)$ 级随机偏差和随训练的核漂移；对某些任务/宽度，核演化会改变泛化顺序，不能用固定核回归替代真实训练。
4. **“NTK 的泛化界证明了深度网络为什么泛化。”** 界是条件性的：它依赖目标在 RKHS 中的范数 $B$ 与 $\operatorname{tr}K$；目标不在该低范数球或 $B$ 很大时界空洞。深度网络通常靠特征学习得到低复杂度表示，NTK 核回归甚至可能明显弱于训练后的网络；需区分“有界”与“非空洞/有解释力”。
5. **“核回归训练零误差，所以核方法已经解决泛化。”** 错误。无噪声插值在核矩阵病态/谱条件不佳时会放大标签噪声；良性过拟合需要协方差/核谱条件，且在高维/大数据上核方法计算与调参成本高。详见 [过参数化、双下降、良性过拟合与 Grokking](unit:fnd.dl.theory.generalization)。
6. **“隐藏特征完全不动才是惰性。”** 表述过强。惰性通常指参数相对位移和核漂移在前沿极限下消失；输出层权重可以大幅调整，函数输出变化 $O(1)$，特征方向/核函数近似固定。不同定义下“冻结”的对象不同，必须说明是参数、特征还是核。
7. **“NTK 能解释 grokking，因此 grokking 只是核方法。”** 相反，纯固定核训练通常不会出现先记忆后延迟泛化、测试准确率在训练后期跃升的 grokking；Kumar 等把 grokking 解释为从惰性到丰富的过渡，NTK 只描述初始/惰性阶段（[Kumar 等，2024](source:grokking-lazy-2024)）。核漂移与机制解释仍在争论。
8. **“μP 是保证所有架构最优超参的定理。”** 不准确。μP 是一类尺度参数化及相应的无限宽分析，具体效果依赖网络结构（残差、归一化、注意力）、优化器（SGD/Adam）、调度与实现约定；跨深度/架构外推和与权重衰减的耦合仍是开放问题。

## 前沿与开放问题

- **Grokking 作为懒惰到丰富动力学的转变。** Kumar、Bordelon、Gershman 与 Pehlevan（ICLR 2024，同行评议）在受控回归与算法任务上把 grokking 解释为网络从近 NTK 的惰性阶段过渡到特征学习阶段：初期训练集被记住但测试不泛化，后期表示学到任务结构后才泛化（[Kumar 等，2024](source:grokking-lazy-2024)）。开放问题包括：该过渡在真实大规模模型/自然数据上的可观测性、是否依赖特定任务结构、权重衰减与数据重复的因果作用如何分离。该工作连接了本单元与 [过参数化、双下降、良性过拟合与 Grokking](unit:fnd.dl.theory.generalization)。
- **逐层线性模型统一解释动力学。** Nam 等（ICML 2025 Position Track，同行评议）主张先求解逐层线性模型，以统一分析神经坍缩、能力涌现、懒惰/丰富区域与 grokking（[Nam 等，2025](source:layerwise-linear-2025)）。它为“有限宽特征学习为何偏离 NTK”提供可解析的中间模型；局限性在于对真实非线性、注意力与残差结构的保真度，以及从线性模型导出的干预是否能预测真实训练，仍需系统检验。
- **模加法中的 Fourier 特征与 grokking 动力学。** He 等 2026 年预印本在模加法任务中研究 Fourier 特征、彩票子网络与 grokking 动力学（[He 等，2026](source:modular-grokking-2026)，arXiv 预印本，2026）。这类机制研究提供了“核演化后学到任务特征”的具体案例，但任务范围窄、结果尚未经过长期同行评议与独立复现，不能直接外推到一般架构与数据。
- **有限宽修正与特征学习理论。** 开放问题包括：如何定量刻画有限宽核漂移与泛化误差的关系？注意力/归一化/残差结构如何改变 NTK 的有效核与特征学习？能否建立覆盖惰性、丰富与二者混合区域的统一泛化理论？与 [架构理论](topic:core.arch.theory) 的 Transformer 表达力和长度泛化、[优化理论](topic:fnd.ml.optimization) 的优化器动力学交叉研究仍是活跃方向。

## 自测与面试追问

1. **推导题**：写出两层网络的 $\widehat\Theta_m(x,x')$，说明向下取极限时为什么得到确定性核 $\Theta$，并指出初始化 GP 的协方差与 $\Theta$ 的差别。  
   *答案要点*：分别对 $v_j$ 与 $(w_j,b_j)$ 求导，得到特征外积项与导数外积项之和；由独立同分布与大数定律得期望；GP 协方差是 $\mathbb E[\phi\phi']=\Sigma$，NTK 还包含 $\mathbb E[\phi'\phi'](x^\top x'+1)$，一般 $\Theta\ne\Sigma$。还要说明需要宽度极限、有限输入、激活正则等条件。

2. **概念/计算题**：在正半轴上两层 ReLU 网络（$w,v\sim\mathcal N(0,1)$、初始偏置为零但可训练）中，计算 $\Sigma(1,1)$ 与 $\Theta(1,1)$，并解释为什么两者不同。  
   *答案要点*：$\Sigma(1,1)=\mathbb E[w_+^2]=1/2$；$\dot\Sigma=1/2$；$\Theta(1,1)=\Sigma+(1^2+1)\dot\Sigma=1/2+1=3/2$。差异来自偏置/隐藏权重的导数项：训练可以改变特征映射，初始化只是随机特征输出。

3. **推导题**：在惰性极限下，写出梯度流 ODE、解以及无限时间极限预测器；说明 $f_0\ne0$ 和岭正则/早停如何改变结果。  
   *答案要点*：$\dot r=-(K/n)r$，$r=e^{-tK/n}r(0)$；积分得 $f_t=f_0+\Theta(x,X)K^{-1}(I-e^{-tK/n})(Y-f_0(X))$；若 $K$ 正定且 $t\to\infty$，$f_\infty=f_0+\Theta(x,X)K^{-1}(Y-f_0(X))$；若 $f_0=0$ 则是标准核插值。有限时间相当于特征值滤波 $1-e^{-t\lambda_j/n}$；岭正则给 $(K+n\lambda I)^{-1}$ 型平滑，但二者不完全等价。

4. **概念/应用题**：为什么“宽度变大”有时看起来像“学习率变小”？用两层网络尺度推导解释，并说明 μP 想解决什么。  
   *答案要点*：标准初始化下隐层梯度 $O(m^{-1/2})$、初始权重 $O(1)$，固定步数内相对更新 $O(m^{-1/2})$，隐藏特征趋于冻结；输出层梯度 $O(1)$，若 lr 不缩放输出变化 $\sum_j\Delta a_j\phi_j=O(m\eta)$，需按 $1/m$ 缩放输出层 lr。NTK 参数化使宽度极限成为固定核；μP 通过逐层初始化/学习率缩放让每层特征更新保持非零 $O(1)$，同时保留超参数跨宽度迁移。注意具体缩放因子依约定不同。

5. **诊断题**：你在模算术任务上看到训练准确率 100% 而测试准确率长期随机，继续训练后测试突然到 99%。请设计实验区分“固定 NTK 核回归”与“惰性→丰富转变”，并列出至少两个混杂因素。  
   *答案要点*：监测训练过程中的经验核漂移 $\rho_K$、参数相对位移、特征/权重范数与 Fourier 进展度量；用 NTK 核回归作为基线（固定核）预测曲线；消融权重衰减、数据比例、训练步数、seed 与模型宽度；若核漂移大且测试跃升与表示进展同步，支持丰富特征学习；若实验仅改变权重衰减导致跃升时间变化，需区分其既是加速器还是原因。混杂因素包括数据重复/epoch 数、标签噪声、学习率调度、优化器、模型宽度与初始化。可引用 Kumar 等 2024 作为框架，并说明结论仍非普遍定理。

## 参考资料与覆盖检查

- Arthur Jacot, Franck Gabriel & Clément Hongler, *Neural Tangent Kernel: Convergence and Generalization in Neural Networks*（NeurIPS 2018，同行评议）：无限宽极限、NTK 递归与核回归分析（[Jacot 等，2018](source:jacot-2018-ntk)）。
- Lenaic Chizat, Edouard Oyallon & Francis Bach, *On Lazy Training in Differentiable Programming*（arXiv 2018；NeurIPS）：惰性训练的尺度条件与线性化误差（[Chizat 等，2019](source:chizat-2019-lazy)）。
- Zeyuan Allen-Zhu, Yuanzhi Li & Zhao Song, *A Convergence Theory for Deep Learning via Over-Parameterization*（ICML 2019，同行评议）：过参数化深度网络梯度下降收敛到零训练损失的宽度条件（[Allen-Zhu 等，2019](source:allen-zhu-2019-convergence)）。
- Tanishq Kumar, Blake Bordelon, Samuel J. Gershman & Cengiz Pehlevan, *Grokking as the Transition from Lazy to Rich Training Dynamics*（ICLR 2024，同行评议）：grokking 的懒惰—丰富动力学解释（[Kumar 等，2024](source:grokking-lazy-2024)）。
- Yoonsoo Nam 等, *Position: Solve Layerwise Linear Models First to Understand Neural Dynamical Phenomena*（ICML 2025 Position Track，同行评议）：逐层线性模型与动力学现象的统一视角（[Nam 等，2025](source:layerwise-linear-2025)）。

**覆盖检查。** 本单元对应知识数据要点：① 无限宽极限与高斯过程等价——见“严格定义”的高斯过程定义与推导 2 的中心极限定理论证；② 神经正切核定义与梯度流——见经验 NTK 定义、推导 1 的显式核、推导 3 的梯度流 ODE 与核回归解；③ 核回归视角、泛化界与 μP 缩放——见推导 3–5、RKHS Rademacher 界与参数化比较表；④ 惰性 vs 丰富训练区域——见操作定义、尺度推导、Chizat 来源与比较表；⑤ NTK 适用边界、特征学习与争议——见误区 1–8、Kumar 2024 与 Nam 2025 的前沿讨论。边界：单元 1 负责表达存在性/深度分离；单元 3 负责损失景观、隐式偏置与优化动力学；单元 4 负责双下降、良性过拟合与 grokking 的完整泛化现象；核方法基础归 [支持向量机、间隔与核技巧](unit:fnd.ml.classical.svm-kernel)，GP 后验计算归 [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp)，优化算法收敛归 [优化理论](topic:fnd.ml.optimization)。
