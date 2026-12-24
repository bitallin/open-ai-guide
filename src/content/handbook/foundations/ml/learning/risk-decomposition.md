---
uid: fnd.ml.learning.risk-decomposition
kind: unit
title: 经验风险、泛化误差与偏差-方差
description: 把学习写成期望风险最小化，严格区分泛化差距、近似误差与估计误差，并推导平方损失下的偏差-方差分解及其在 0-1 损失下失效的原因。
order: 1
reviewed: "2026-12-23"
status: published
---

## 为什么需要风险分解：从训练误差到泛化误差

一个模型在训练集上的错误率可以降到 $0$，在测试集上却完全不可用；反过来，一个训练集上仍有噪音的模型，测试误差却可能接近理论下限。这说明“训练误差”本身不是目标：学习算法只能观测有限样本，而部署评估发生在整个数据分布上。我们需要用几个不同的量把这件事说清楚：**真实目标是什么**（期望风险）、**算法实际优化的是什么**（经验风险）、**两者相差多少**（泛化差距），以及**差距和模型类、样本量、噪声之间的关系**。

最容易被混为一谈的是两种分解。一种是**近似误差 + 估计误差**：前者问假设类 $\mathcal H$ 本身能不能逼近最优函数，后者问从有限样本中选出假设的随机误差；它对任意损失都成立，是学习理论中最稳健的分解。另一种是**偏差-方差分解**：它只在平方损失、加性零均值噪声与特定评估点下成立，且其中的“噪声项”不可约。很多误区来自把两者当成同一个东西，或者把平方损失下的直觉直接套到 0-1 损失上。

学完本单元，你应能：

- 写清期望风险、经验风险、泛化差距、Bayes 风险、超额风险与 ERM 的定义，并在给定模型上指出每个量；
- 从 ERM 的最优性出发推导近似误差与估计误差的分解，说明均匀收敛为什么控制估计误差；
- 在平方损失与零均值加性噪声下完整推导偏差-方差分解，并解释噪声项为什么不可约；
- 给出 0-1 损失下不存在平方损失式加性偏差-方差分解的理由与数值反例；
- 读懂训练/测试误差曲线，区分欠拟合、合适容量与过拟合，并知道过参数化时代的例外（见 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization)）。

先修是 [概率论与统计推断](topic:fnd.math.probability) 中的期望、条件期望与方差，特别是 [随机变量、分布与矩](unit:fnd.math.probability.distributions) 与 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)。本单元不展开均匀收敛的完整证明（留给 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac)），也不讨论交叉验证与置信区间（留给 [模型评估与统计推断](topic:fnd.ml.statistics)）。

## 先修、符号与严格定义

### 先修检查与直觉

把训练过程想成在“拟合能力”和“采样波动”之间拔河。给定一个假设类 $\mathcal H$：如果它非常简单（例如所有样本都预测常数），无论抽到哪一批训练数据，选出的模型都差不多，但它可能连真实规律都表达不了；如果它非常复杂（例如所有函数），它可以把当前这批样本连同标签噪声一起记住，但换一批样本时，学到的选择会剧烈变化。前者的系统误差大，后者对训练集随机性敏感。

直觉上，随着模型类变大：训练误差会单调下降，测试误差先降后升，在中间达到最低。这个直觉在平方损失、固定分布、训练样本独立同分布且使用 ERM 的经典设定下可以形式化；但它有两个重要边界。第一，偏差-方差本身依赖平方损失，不能直接迁移到分类错误率；第二，**测试误差不是模型容量的单峰函数**——在过参数化区域，模型继续变大时测试误差可能再次下降（双下降，见第四单元）。因此下面的定义与推导会明确写出损失形式与随机性来源。

### 基本设定与符号

设输入空间 $\mathcal X$、输出空间 $\mathcal Y$，数据分布 $\mathcal D$ 定义在 $\mathcal X\times\mathcal Y$ 上。训练样本 $S=\{(x_i,y_i)\}_{i=1}^n$ 是从 $\mathcal D$ 独立同分布抽取的 $n$ 个样本，记作 $S\sim\mathcal D^n$。损失函数 $\ell:\mathcal Y\times\mathcal Y\to\mathbb R$ 衡量预测与真实标签的差异；分类中常用 0-1 损失 $\ell(\hat y,y)=\mathbf{1}\{\hat y\ne y\}$。假设空间 $\mathcal H$ 是允许学出的函数 $h:\mathcal X\to\mathcal Y$ 的集合。

**定义（期望风险与经验风险）。** 对 $h\in\mathcal H$，

$$
R(h)=\mathbb E_{(X,Y)\sim\mathcal D}\bigl[\ell(h(X),Y)\bigr],\qquad
\hat R_S(h)=\frac1n\sum_{i=1}^n\ell\bigl(h(x_i),y_i\bigr).
$$

$R(h)$ 是总体风险，$\hat R_S(h)$ 是训练集上的经验风险。对分类 0-1 损失，两者都在 $[0,1]$ 内；对平方损失 $\ell(\hat y,y)=(\hat y-y)^2$，两者可能无界，需要有限二阶矩或取有界损失变体。

**定义（泛化差距）。** 对给定假设 $h$ 与样本 $S$，泛化差距常定义为

$$
\mathrm{gen}(h,S)=R(h)-\hat R_S(h),
$$

有时取绝对值 $|\mathrm{gen}(h,S)|$ 或对假设类取上确界 $\sup_{h\in\mathcal H}|\mathrm{gen}(h,S)|$。注意 $R(h)-\hat R_S(h)$ 可以为负：某些偶然抽样下测试风险低于训练风险，因此“带符号的差距”不等于误差上界；研究界常约定 $|\mathrm{gen}|$ 或只讨论上界方向。

**定义（Bayes 风险与噪声）。** 在所有可测函数中能达到的最小风险称为 Bayes 风险：

$$
R^*=\inf_{h:\,\mathcal X\to\mathcal Y} R(h).
$$

若下确界由某个 $h^*$ 达到，则 $R(h^*)=R^*$。对平方损失且 $Y=f(X)+\varepsilon$、$\mathbb E[\varepsilon\mid X]=0$，由条件期望的最优性（$h^*(x)=\mathbb E[Y\mid X=x]=f(x)$）可得

$$
R^*=\mathbb E\bigl[\operatorname{Var}(Y\mid X)\bigr]=\mathbb E[\sigma^2(X)],
$$

其中 $\sigma^2(x)=\operatorname{Var}(Y\mid X=x)$。这一项来自数据本身的随机性，任何只观测到 $X$ 的预测器都无法消除，故称为**不可约噪声**。

**定义（假设类最优风险与 ERM）。** 在给定假设类 $\mathcal H$ 内，记

$$
R^*_{\mathcal H}=\inf_{h\in\mathcal H}R(h),\qquad
h^*_{\mathcal H}\in\arg\min_{h\in\mathcal H}R(h)
$$

（若最小值存在）。经验风险最小化器（ERM）为

$$
\hat h_S\in\arg\min_{h\in\mathcal H}\hat R_S(h).
$$

允许近似求解时，若 $\hat h_S$ 满足 $\hat R_S(\hat h_S)\le\inf_{h\in\mathcal H}\hat R_S(h)+\eta$，称其为 $\eta$-近似 ERM。超额风险通常指 $R(h)-R^*$ 或 $R(h)-R^*_{\mathcal H}$；两者参照的基准不同，必须区分。

| 符号 | 含义 | 随机性来源 | 常见作用 |
| --- | --- | --- | --- |
| $R^*$ | 全可测函数中的最小风险 | 数据噪声 $Y\mid X$ | 理论下界、不可约噪声 |
| $R^*_{\mathcal H}$ | 假设类 $\mathcal H$ 内的最小风险 | 无（给定 $\mathcal H,\mathcal D$） | 近似误差基准 |
| $R(h)$ | 假设 $h$ 的期望风险 | 测试点 $(X,Y)$ | 部署目标 |
| $\hat R_S(h)$ | 假设 $h$ 的经验风险 | 训练样本 $S$ | 实际优化目标 |
| $R(\hat h_S)-R^*_{\mathcal H}$ | ERM 的估计误差 | 训练样本 $S$ | 样本复杂度分析 |
| $R^*_{\mathcal H}-R^*$ | 近似误差 | 无 | 模型类选择 |

定义与定理的区分必须明确：$R(h)$、$\hat R_S(h)$、$R^*$ 是定义；下面的分解与不等式是定理，需要假设；训练/测试误差曲线的形状与“容量越大越容易过拟合”是经验规律，存在反例与例外。

## 推导：近似误差、估计误差与偏差-方差分解

### 1. 超额风险分解：近似误差与估计误差

先考虑 $\mathcal H$ 内存在 $h^*_{\mathcal H}$ 且 ERM 能取得最小值的情形。对任意 $h\in\mathcal H$，写

$$
R(h)-R^*=\underbrace{\bigl(R^*_{\mathcal H}-R^*\bigr)}_{\text{近似误差}}+\underbrace{\bigl(R(h)-R^*_{\mathcal H}\bigr)}_{\text{估计误差}}.
$$

第一项只依赖假设类 $\mathcal H$ 与数据分布 $\mathcal D$，不依赖训练样本 $S$，也不依赖算法：它衡量 $\mathcal H$ 的表达能力与 Bayes 最优函数之间的差距。第二项依赖算法在有限样本上的选择。对 ERM 的输出 $\hat h_S$，令

$$
\Delta(S)=\sup_{h\in\mathcal H}\bigl|R(h)-\hat R_S(h)\bigr|
$$

为假设类在样本 $S$ 上的最大泛化偏差。由 ERM 的定义与 $\hat h_S,h^*_{\mathcal H}\in\mathcal H$：

$$
\begin{aligned}
R(\hat h_S)-R^*_{\mathcal H}
&=\bigl[R(\hat h_S)-\hat R_S(\hat h_S)\bigr]+\bigl[\hat R_S(\hat h_S)-\hat R_S(h^*_{\mathcal H})\bigr]
+\bigl[\hat R_S(h^*_{\mathcal H})-R(h^*_{\mathcal H})\bigr]\\
&\le \Delta(S)+0+\Delta(S)=2\Delta(S).
\end{aligned}
$$

这里第二步使用了 ERM 的最优性 $\hat R_S(\hat h_S)\le\hat R_S(h^*_{\mathcal H})$；若只得到 $\eta$-近似 ERM，则中间项不超过 $\eta$，右边变为 $2\Delta(S)+\eta$。这就是 ERM 的**oracle inequality**（估计误差不等式）：估计误差被样本上的均匀收敛量 $\Delta(S)$ 控制。若进一步知道 $R^*_{\mathcal H}$ 存在且 ERM 精确，则

$$
R(\hat h_S)-R^*\le \bigl(R^*_{\mathcal H}-R^*\bigr)+2\Delta(S).
$$

这条分解对任意有界或可积损失都成立，不依赖平方损失，是 PAC 学习与 VC 界的主线（第二单元将给出 $\Delta(S)$ 的高概率上界）。但它有一个重要特征：$\Delta(S)$ 可能随 $\mathcal H$ 的容量增大而增大，而 $R^*_{\mathcal H}-R^*$ 随容量增大而减小，两者形成权衡；这就是结构风险最小化与模型选择的理论起点。

### 2. 平方损失下的偏差-方差分解

现在加上额外的结构假设。设

$$
Y=f(X)+\varepsilon,\qquad \mathbb E[\varepsilon\mid X]=0,\qquad \operatorname{Var}(\varepsilon\mid X)=\sigma^2(X),
$$

$f$ 是真实条件均值 $f(x)=\mathbb E[Y\mid X=x]$；训练集 $S$ 与测试点 $(X,Y)$ 独立；$\hat f_S$ 是由 $S$ 训练得到的预测器。在固定测试输入 $x$ 处考察平方损失。先对测试噪声 $Y$ 取条件期望：

$$
\begin{aligned}
\mathbb E_{Y\mid X=x}\bigl[(Y-\hat f_S(x))^2\bigr]
&=\mathbb E\bigl[\bigl(\varepsilon+f(x)-\hat f_S(x)\bigr)^2\mid X=x,S\bigr]\\
&=\sigma^2(x)+\bigl(f(x)-\hat f_S(x)\bigr)^2,
\end{aligned}
$$

交叉项 $\mathbb E[\varepsilon\mid X=x,S]=0$ 消失了，这是因为测试噪声与训练集独立且条件均值为零。第二步再对训练集随机性取期望。令 $\bar f(x)=\mathbb E_S[\hat f_S(x)]$，则

$$
\begin{aligned}
\mathbb E_S\bigl[(f(x)-\hat f_S(x))^2\bigr]
&=\mathbb E_S\bigl[\bigl(f(x)-\bar f(x)+\bar f(x)-\hat f_S(x)\bigr)^2\bigr]\\
&=\bigl(f(x)-\bar f(x)\bigr)^2
+2\bigl(f(x)-\bar f(x)\bigr)\underbrace{\mathbb E_S[\bar f(x)-\hat f_S(x)]}_{=0}\\
&\quad+\mathbb E_S\bigl[(\bar f(x)-\hat f_S(x))^2\bigr]\\
&=\operatorname{Bias}^2\bigl(\hat f_S(x)\bigr)+\operatorname{Var}_S\bigl(\hat f_S(x)\bigr),
\end{aligned}
$$

其中

$$
\operatorname{Bias}\bigl(\hat f_S(x)\bigr)=\mathbb E_S[\hat f_S(x)]-f(x),\qquad
\operatorname{Var}_S\bigl(\hat f_S(x)\bigr)=\mathbb E_S\bigl[(\hat f_S(x)-\mathbb E_S\hat f_S(x))^2\bigr].
$$

合并并对测试输入 $X$ 取期望，得到平方损失的偏差-方差分解：

$$
\mathbb E_{S,(X,Y)}\bigl[(Y-\hat f_S(X))^2\bigr]
=\underbrace{\mathbb E_X[\sigma^2(X)]}_{\text{不可约噪声}}
+\underbrace{\mathbb E_X\bigl[\operatorname{Bias}^2(\hat f_S(X))\bigr]}_{\text{偏差平方}}
+\underbrace{\mathbb E_X\bigl[\operatorname{Var}_S(\hat f_S(X))\bigr]}_{\text{方差}}.
$$

**这里每一步用到的前提必须记清：**（i）损失是平方损失，才能展开成交叉项；（ii）测试噪声条件均值为零且与训练集独立，交叉项 $\mathbb E[\varepsilon(f(x)-\hat f_S(x))]=0$；（iii）先固定 $x$，再对训练集的随机性取期望，“偏差”是相对于真实条件均值 $f(x)$ 定义的。若评价的是随机测试点而非固定 $x$，连续情形还需保证 $\mathbb E[\cdot]$ 交换次序可积；若 $\hat f_S(x)$ 对每个 $x$ 的期望不存在，分解也无定义。

注意该分解是对**期望风险** $\mathbb E_S[R(\hat f_S)]$ 的分解，不是对某一次训练得到的 $\hat f_S$ 的分解。对某一次固定训练集，偏差与方差都无法从单个 $\hat f_S$ 直接读出；实践中的偏差-方差诊断通常通过多次重采样或 bootstrap 近似，见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)。

### 3. 偏差-方差与近似-估计误差的关系

两个分解的“偏差”词根相同，但含义不同。近似误差 $R^*_{\mathcal H}-R^*$ 由 Bayes 最优函数与假设类决定，是 $\mathcal H$ 的系统性限制；偏差-方差中的 $\operatorname{Bias}(\hat f_S(x))=\mathbb E_S[\hat f_S(x)]-f(x)$ 是“平均学习结果”与真实回归函数的差距。若把 $\bar f=\mathbb E_S\hat f_S$ 视为一个估计器，则

$$
\mathbb E_S\bigl[(f(x)-\hat f_S(x))^2\bigr]
=\bigl(\bar f(x)-f(x)\bigr)^2+\operatorname{Var}_S(\hat f_S(x)).
$$

对平方损失，若 $f^*_{\mathcal H}$ 是 $\mathcal H$ 内风险最小的函数，还可以把 $\bar f-f$ 拆成

$$
\bar f(x)-f(x)=\bigl(\bar f(x)-f^*_{\mathcal H}(x)\bigr)+\bigl(f^*_{\mathcal H}(x)-f(x)\bigr),
$$

其中第二项是假设类的近似误差（函数层面的差），第一项是有限样本与正则化带来的估计偏差。因此可以说：**偏差平方同时包含近似部分与估计偏差部分，而方差是训练集随机性带来的波动**；近似-估计分解则把“假设类限制”与“有限样本误差”干净地分开，且不要求平方损失。本单元后续在涉及“容量”时，会明确使用哪一个分解。

一个常见澄清是：偏差-方差分解中的噪声项 $\mathbb E[\sigma^2(X)]$ 不可约，但这不代表测试风险不能低于训练风险——训练集上的噪声实现可能恰好低于平均噪声；同样，训练误差为零也不代表估计误差为零，因为方差和过拟合可能仍然很大。

### 4. 0-1 损失下为什么没有平方损失式的加性分解

分类问题中损失是 0-1 损失，目标是错误率而不是平方误差。设固定 $x$，真实条件概率 $\eta(x)=\Pr(Y=1\mid X=x)$。考虑一个随机的分类器，它在输入 $x$ 处以概率 $p(x)$ 预测 $1$、以概率 $1-p(x)$ 预测 $0$；这里的随机性可以来自训练集（或算法自身的随机化）。在给定 $p$ 时，条件错误率为

$$
\begin{aligned}
\Pr(\hat Y\ne Y\mid X=x,p)
&=\eta(x)\Pr(\hat Y=0\mid X=x,p)+(1-\eta(x))\Pr(\hat Y=1\mid X=x,p)\\
&=\eta(x)(1-p(x))+(1-\eta(x))p(x)\\
&=\eta(x)+(1-2\eta(x))p(x).
\end{aligned}
$$

这个表达式关于 $p(x)$ **是线性的**。若 $p(x)$ 是随机的（例如来自不同训练集），对 $p$ 取期望只让它变成

$$
\mathbb E_p[\text{条件错误率}]=\eta(x)+(1-2\eta(x))\mathbb E[p(x)],
$$

而 $\operatorname{Var}_p(p(x))$ 根本不出现。事实上，对 0-1 损失，随机化预测器的最优策略总是把 $p(x)$ 推到 $0$ 或 $1$（因为线性函数在区间端点取最小值），随机化不会降低 Bayes 风险。这与平方损失中“预测值偏离 $\eta$ 的平方 + 方差”的结构、以及交叉熵下“熵 + KL”的结构都不同。

数值例子：取 $\eta=0.3$。硬分类器 A 恒预测 $0$，0-1 错误率为 $0.3$；随机化硬分类器 B 以 $p=0.5$ 随机预测 $1$，期望 0-1 错误率为 $0.3\cdot0.5+0.7\cdot0.5=0.5$；C 以 $p=0.9$ 随机预测 $1$，错误率为 $0.3\cdot0.1+0.7\cdot0.9=0.66$。对二值标签与二值预测，$(Y-\hat Y)^2=\mathbf 1\{Y\ne\hat Y\}$，故这些随机化硬分类器的平方损失期望同样分别是 $0.3,0.5,0.66$，并无额外“方差项”。若换成一个输出软概率 $q$ 的预测器，其平方损失为 $\eta(1-q)^2+(1-\eta)q^2$：取 $q=0.5$ 时为 $0.25$，取 $q=0$（对应 A 的硬预测）时为 $0.3$。这里 $q=0.5$ 是连续概率输出而非随机硬标签；若把它再阈值化为硬标签，0-1 风险由阈值决定。两种损失的预测对象不同，不能用平方损失的偏差-方差公式推出 0-1 分类错误率的分解。

严格地说，0-1 损失并非绝对没有“偏差/方差”概念：文献中可以通过把随机变量取不同定义得到带额外项的分解（例如按多数票/方差定义），但这些分解依赖定义，通常含有非负性不保证的交叉项或额外常数，**不存在像平方损失那样对所有估计器都成立的“偏差平方 + 方差 + 噪声”三项非负加和**。本单元不采用这些非标准定义，避免与平方损失公式混淆。交叉熵等严格适当损失则有基于 Bregman 散度的分解，其“偏差”与“方差”与平方损失形式不同，见 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences)。

## 算法流程、复杂度与泛化差距估计

ERM 本身是一个“统计原则”，不是单一算法。下面的流程把训练、验证与最终测试分开，避免用同一批数据既选模型又估计风险：

```text
输入: 训练集 S (n 条), 假设类 H, 损失 ℓ, 验证集 S_val, 测试集 S_test
1. 对每个候选 h ∈ H:
     ̂R_S(h) ← (1/n) Σ_i ℓ(h(x_i), y_i)
2. ĥ_S ← argmin_{h∈H} ̂R_S(h)          // 精确或近似求解 ERM
3. 记录 train_err ← ̂R_S(ĥ_S)
4. 在 S_val 上计算 val_err ← ̂R_{S_val}(ĥ_S)  // 用于模型选择/调参
5. 在 S_test 上只做一次最终评估 test_err ← ̂R_{S_test}(ĥ_S)
输出: ĥ_S, train_err, val_err, test_err, gap_est = test_err - train_err
```

**时间复杂度（计算视角）**：若 $\mathcal H$ 有限且可枚举，第 1 步耗时 $O(n|\mathcal H|)$ 次损失计算，空间 $O(|\mathcal H|)$；若 $\mathcal H$ 是参数化模型，则 ERM 通常由梯度法迭代 $T$ 步，每步前向/反向约 $O(n\cdot\text{cost}(h))$，总时间 $O(Tn\cdot\text{cost}(h))$，空间为模型大小加批量。**统计复杂度（样本视角）**：精确 ERM 的估计误差由 $2\Delta(S)$ 控制（见上节）；后续单元将给出 $\Delta(S)$ 随 $n$、$\mathcal H$ 的容量与置信度 $\delta$ 的缩放。两者不能互相替代：计算上容易求解不意味着样本量足够，样本复杂度好也不意味着优化能收敛到 ERM。

**验证估计的性质。** 在独立同分布验证集 $S_{\mathrm{val}}$ 上，$\hat R_{S_{\mathrm{val}}}(\hat h_S)$ 是 $R(\hat h_S)$ 的条件无偏估计（条件于 $\hat h_S$），其抽样标准差约为 $\sqrt{\operatorname{Var}(\ell)/n_{\mathrm{val}}}$；但若用验证集反复调参、早停或选模型，验证误差会被乐观偏置，需要用嵌套交叉验证或留出最终测试集。交叉验证、置信区间与多重比较的细节属于 [模型评估与统计推断](topic:fnd.ml.statistics)，本单元只强调：**泛化差距的估计是统计估计问题，不是把测试集当成真实风险**。

## 手算示例：常数模型下的偏差、方差与泛化差距

构造一个可以手算到底的分布，把上面的每个量算出来。设输入 $X$ 在 $\{0,1\}$ 上均匀分布，真实函数为 $f(0)=0,f(1)=1$，观测标签

$$
Y=f(X)+\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1),\quad \varepsilon\perp X.
$$

损失为平方损失。因此 Bayes 最优预测器是 $f(x)$，Bayes 风险为噪声方差：

$$
R^*=\mathbb E[\sigma^2(X)]=1.
$$

**（1）假设类与近似误差。** 取常数模型类 $\mathcal H_{\mathrm{const}}=\{h_c(x)=c: c\in\mathbb R\}$。对任意 $c$，

$$
R(c)=\mathbb E\bigl[(Y-c)^2\bigr]=\operatorname{Var}(Y)+(\mathbb E[Y]-c)^2.
$$

因为 $\mathbb E[f(X)]=0.5$，$\operatorname{Var}(f(X))=\mathbb E[f(X)^2]-0.5^2=0.5-0.25=0.25$，所以

$$
\operatorname{Var}(Y)=\operatorname{Var}(f(X))+\operatorname{Var}(\varepsilon)=0.25+1=1.25.
$$

于是

$$
R(c)=1.25+(0.5-c)^2,
$$

在 $c^*=0.5$ 处最小，$R^*_{\mathcal H_{\mathrm{const}}}=1.25$。近似误差为

$$
R^*_{\mathcal H_{\mathrm{const}}}-R^*=1.25-1=0.25.
$$

**（2）ERM 的偏差与方差。** 对 $n=2$ 的训练集 $S$，经验风险最小化给出样本均值 $\hat c_S=\frac12(Y_1+Y_2)$。由于 $Y_i$ 独立同分布，$\mathbb E[\hat c_S]=0.5$，故偏差 $\operatorname{Bias}(\hat c_S)=0.5-0.5=0$；但方差为

$$
\operatorname{Var}(\hat c_S)=\frac{\operatorname{Var}(Y)}{2}=\frac{1.25}{2}=0.625.
$$

独立测试点 $(X,Y)$ 上的期望风险为

$$
\begin{aligned}
\mathbb E_S[R(\hat c_S)]
&=\mathbb E_S\bigl[\operatorname{Var}(Y)+(\mathbb E[Y]-\hat c_S)^2\bigr]\\
&=1.25+\operatorname{Var}(\hat c_S)=1.25+0.625=1.875.
\end{aligned}
$$

用偏差-方差分解核对。注意偏差的参考是真实函数 $f(x)$，而不是 $\mathbb E[Y]=0.5$：常数模型对所有 $x$ 输出同一个随机变量 $\hat c_S$，且 $\mathbb E_S[\hat c_S]=0.5$，故对 $x=0$ 有 $\operatorname{Bias}=\mathbb E_S[\hat c_S]-f(0)=0.5$，对 $x=1$ 有 $\operatorname{Bias}=0.5-1=-0.5$，平方在 $X$ 上平均为 $0.25$。因此

$$
\underbrace{\mathbb E_X[\sigma^2(X)]}_{1}
+\underbrace{\mathbb E_X[\operatorname{Bias}^2(\hat c_S)]}_{0.25}
+\underbrace{\mathbb E_X[\operatorname{Var}_S(\hat c_S)]}_{0.625}
=1+0.25+0.625=1.875,
$$

与直接计算一致。这说明：**偏差-方差中的偏差衡量相对于真实函数 $f(x)$ 的偏离，它同时吸收了假设类近似误差（0.25）与估计偏差（此处为 0）**；而近似误差是相对于 $f$ 的“最优类内风险”定义的 $0.25$。在这个例子中两者数值相同，但概念与参考对象不同。

**（3）一次具体抽样的泛化差距。** 设某次训练抽到 $y_1=0.2,y_2=1.6$。则

$$
\hat c_S=\frac{0.2+1.6}{2}=0.9,
$$

经验风险为

$$
\hat R_S(\hat c_S)=\frac{(0.2-0.9)^2+(1.6-0.9)^2}{2}=\frac{0.49+0.49}{2}=0.49,
$$

而该假设的真实风险为

$$
R(0.9)=1.25+(0.5-0.9)^2=1.25+0.16=1.41.
$$

因此这次抽样的泛化差距为 $R(0.9)-\hat R_S(0.9)=1.41-0.49=0.92$。注意 $\hat R_S$ 的 0.49 远低于 Bayes 风险 1，这是因为它是在同一批带噪样本上评估的；真实风险 1.41 高于 $R^*_{\mathcal H_{\mathrm{const}}}=1.25$，差额 $0.16=(\hat c_S-0.5)^2$ 是这次抽样中常数估计相对类内最优 $c^*=0.5$ 的平方估计误差（统计偏差本身为零，这里不是偏差平方），而 $R^*_{\mathcal H_{\mathrm{const}}}-R^*=0.25$ 是模型类近似误差。

| 量 | 数值 | 说明 |
| --- | ---: | --- |
| Bayes 风险 $R^*$ | 1.000 | 噪声方差，不可约 |
| 常数类最优风险 $R^*_{\mathcal H_{\mathrm{const}}}$ | 1.250 | $c^*=0.5$ |
| 近似误差 $R^*_{\mathcal H_{\mathrm{const}}}-R^*$ | 0.250 | 假设类系统限制 |
| 偏差平方（对 $f$ 平均） | 0.250 | 来自 $c^*=0.5$ 与 $f(0),f(1)$ 的差 |
| ERM 方差 $\operatorname{Var}_S(\hat c_S)$ | 0.625 | $n=2$ 时样本均值波动 |
| 期望风险 $\mathbb E_S[R(\hat c_S)]$ | 1.875 | $1+0.25+0.625$ |
| 估计误差 $\mathbb E_S[R(\hat c_S)]-R^*_{\mathcal H}$ | 0.625 | 与方差一致（此例偏差为 0 相对类内最优） |
| 某次样本 $\hat c_S=0.9$ | 0.900 | 由 $y=(0.2,1.6)$ 得到 |
| 该样本经验风险 | 0.490 | 训练误差低 |
| 该假设真实风险 | 1.410 | 泛化差距 $0.920$ |

这个例子还说明，即使假设类只有一维参数，有限样本的估计误差也可以很大（$n=2$ 时方差 0.625）；把 $n$ 增大到 $n$ 时，$\operatorname{Var}(\hat c_S)=1.25/n$，估计误差按 $O(1/n)$ 下降，而近似误差 0.25 不随 $n$ 变化。两者对样本量的不同响应，正是区分“模型不够好”和“数据不够多”的依据。

## 变体与比较：容量、样本量与损失函数

### 1. 三种分解/风险概念的对比

| 概念 | 定义/形式 | 成立条件 | 回答的问题 | 常见误用 |
| --- | --- | --- | --- | --- |
| 泛化差距 | $R(h)-\hat R_S(h)$ 或绝对值 | 只需风险有定义 | 这一个假设在这一个样本上差多少 | 把它当成非负、或当成估计误差 |
| 近似-估计分解 | $(R^*_{\mathcal H}-R^*)+(R(\hat h_S)-R^*_{\mathcal H})$ | 任意可积损失；ERM 最优性 | 假设类限制 vs 有限样本/算法误差 | 把近似误差叫方差、把估计误差叫偏差 |
| 偏差-方差分解 | 噪声 + 偏差平方 + 方差 | 平方损失、零均值加性噪声、固定测试点、训练/测试独立 | 期望平方风险由哪些随机性与系统性部分构成 | 套到 0-1/交叉熵；忘记是对 $\mathbb E_S$ 而非单次训练 |
| 期望风险 vs 经验风险 | $R(h)$ vs $\hat R_S(h)$ | 任意损失 | 部署目标 vs 可计算代理 | 认为 ERM 直接最小化 $R(h)$ |

### 2. 容量、样本量与偏差-方差

在平方损失、固定 $\mathcal H$ 参数化族（例如多项式次数或网络宽度）并假设 ERM 近似最优的经典情形下，随模型容量增加：

- **近似误差/偏差**通常下降：更大的类能更好逼近 $f$；
- **估计方差**通常上升：更大的类对训练集噪声更敏感；
- **训练误差**通常下降（甚至到零）；
- **测试误差**先降后升，在偏差平方与方差之和最小处达到最低。

当容量固定、样本量 $n$ 增加时，估计方差通常按 $O(1/n)$ 或 $O(\operatorname{capacity}/n)$ 下降，近似误差不变；因此同一模型从“欠拟合”变为“合适”或“过拟合程度减轻”。但要注意：这里的“通常”是经验规律/在特定模型类下的定理，不是对所有学习算法的普遍定理；特别地，第四单元的双下降表明测试误差关于容量并非总是单峰，而关于样本量也可能在插值阈值附近先升后降。

| 状态 | 训练误差 | 测试误差 | 典型原因 | 可行动作 |
| --- | --- | --- | --- | --- |
| 欠拟合 | 高 | 高 | 假设类太简单、特征不足、优化不充分 | 增大容量、改特征、减少过强正则、检查优化 |
| 合适 | 较低 | 低且接近验证 | 容量与样本量匹配 | 保持；用独立验证/测试监控 |
| 过拟合（经典） | 很低 | 高、泛化差距大 | 容量大、样本少、噪声被记住 | 增加数据、正则化、早停、简化模型 |
| 过参数化插值（现代） | 近零 | 可能再次下降 | 最小范数/隐式偏置、数据几何 | 见第四单元；不能只按训练误差判断 |

图 1 给出经典设定下训练误差、测试误差与模型容量的关系；它对应的是“测试误差单峰”的经典图像，而不是所有现代模型的完整图景。

<figure class="theory-figure">
<svg viewBox="0 0 640 260" role="img" aria-labelledby="rd-title rd-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rd-title">训练误差与测试误差随模型容量的变化</title>
<desc id="rd-desc">横轴为模型容量，纵轴为误差。训练误差随容量下降，测试误差先下降后上升呈 U 形；最低点左侧标注欠拟合，右侧标注过拟合，垂直虚线标出合适容量。</desc>
<line x1="70" y1="220" x2="590" y2="220" stroke="#586779" stroke-width="1.5"/>
<line x1="70" y1="220" x2="70" y2="30" stroke="#586779" stroke-width="1.5"/>
<path d="M90 95 C 170 130, 270 165, 350 165 C 430 165, 500 118, 580 55" fill="none" stroke="#b45309" stroke-width="2.5"/>
<path d="M90 135 C 180 155, 300 188, 580 208" fill="none" stroke="#057465" stroke-width="2.5"/>
<line x1="350" y1="165" x2="350" y2="220" stroke="#586779" stroke-width="1.5" stroke-dasharray="5 5"/>
<text x="470" y="48" fill="#b45309" font-size="14" font-family="sans-serif">测试误差</text>
<text x="455" y="196" fill="#057465" font-size="14" font-family="sans-serif">训练误差</text>
<text x="24" y="40" fill="#152234" font-size="13" font-family="sans-serif">误差</text>
<text x="500" y="244" fill="#152234" font-size="13" font-family="sans-serif">模型容量 / 复杂度</text>
<text x="120" y="244" fill="#152234" font-size="13" font-family="sans-serif">欠拟合</text>
<text x="312" y="244" fill="#152234" font-size="13" font-family="sans-serif">合适容量</text>
<text x="510" y="244" fill="#152234" font-size="13" font-family="sans-serif">过拟合</text>
</svg>
<figcaption>

图 1：经典设定下的训练/测试误差曲线。测试误差的最低点对应偏差平方与估计方差之和的最小处；过参数化区域可能打破这种单峰形状，见第四单元的双下降。

</figcaption>
</figure>

## 成立条件、反例与常见误区

1. **“偏差和方差是同一个分解里的两个量，所以可以直接套到任何损失。”** 错误。平方损失的偏差-方差分解依赖二次展开与噪声零均值；0-1 损失的条件错误率关于预测概率是线性的，方差项不出现。交叉熵、Hinge 等损失的分解也不同（前者对应 Bregman 散度，后者无直接分解）。应按损失选择分解或使用不依赖损失形式的近似-估计分解。
2. **“偏差就是近似误差。”** 错误。偏差 $\mathbb E_S[\hat f_S(x)]-f(x)$ 包含近似误差与估计偏差两部分；近似误差 $R^*_{\mathcal H}-R^*$ 是假设类层面的确定量。在有限样本正则化下，即使 $\mathcal H$ 包含 $f$，偏差也可能因收缩/正则而不为零；反过来，$R^*_{\mathcal H}-R^*$ 不随样本量变化。
3. **“训练误差为零就不可能泛化。”** 错误。零训练误差只说明经验风险为零，不代表方差大、真实风险高；在过参数化模型中，插值解可能具有小的范数或良好的归纳偏置而泛化（见第四单元与 [深度学习理论](topic:fnd.dl.theory) 的良性过拟合、双下降讨论）。相反，随机标签实验中的零训练误差确实伴随随机测试误差，但原因在于标签与输入无关。
4. **“训练误差低于测试误差才叫泛化差距；测试误差更低说明没泛化问题。”** 错误。带符号的 $R(h)-\hat R_S(h)$ 可以为负；测试风险低于训练风险可能只是抽样波动，也可能来自训练集比测试集更难。需要看绝对差距的分布、置信区间与独立测试集，而不能凭一次结果下结论。
5. **“噪声项不可约，所以提高模型容量、增加数据都没用。”** 错误。不可约噪声是对给定 $X$ 预测 $Y$ 的下界，不是对风险的完整刻画；近似误差与方差都可以通过更好的假设类、更多样本、正则化或算法改进来降低。只有 Bayes 风险本身无法被任何仅使用 $X$ 的预测器突破。
6. **“偏差-方差分解适用于单次训练的模型。”** 错误。分解是对训练集随机性取期望后的等式；对单个 $\hat f_S$，偏差与方差都是不可观测的反事实量。用 bootstrap 或重复训练估计它们时，还需要考虑估计噪声与数据重叠，见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)。
7. **“测试误差一定随模型容量先降后升。”** 不是普遍定理，而是经典设定下的典型经验规律；随机标签、双下降、早停、显式正则化与优化器隐式偏置都会改变曲线形状。图 1 应作为基准图像，不应硬套到所有现代网络。

## 前沿与开放问题

本单元的定义与分解是成熟内容，但“用何种风险分解解释现代模型”仍是活跃问题。以下工作均来自 sources.json 中已收录的来源，并区分同行评议与预印本：

- **延迟泛化与训练/测试差距的动态变化**：*Grokking as the Transition from Lazy to Rich Training Dynamics* 把 grokking 解释为从懒惰（lazy）到丰富（rich）训练动力学的转变（[Kumar et al., 2024](source:grokking-lazy-2024)，ICLR 2024，同行评议）。在 grokking 现象中，训练误差早已很低，测试误差却可能长时间停在随机水平后才突然下降；这提醒我们，静态的“训练误差—测试误差”曲线无法完整描述泛化差距，风险分解必须与优化动力学和数据几何结合。机制分析属于 [深度学习理论](topic:fnd.dl.theory) 的 [过参数化、双下降、良性过拟合与 Grokking](unit:fnd.dl.theory.generalization)，本单元只把它作为“风险分解的时间维度”引入。
- **良性过拟合的一般化**：*Benign Overfitting for General Norms and Distributions* 研究一般范数与分布条件下的良性过拟合（[Barzilai & Shamir, 2026](source:benign-overfit-general-2026)，arXiv 预印本）。它说明在插值区域，估计误差/方差可以通过数据几何与范数约束得到控制，经典偏差-方差对“更多参数必然更大方差”的预期需要修正。该结果是 2026 年预印本，尚未经过长期同行评议与独立复现，不能写成已确立的普遍规律；具体线性模型条件见第四单元。
- **开放问题**：如何在非平稳数据、自适应算法与深度特征学习下定义可观测、可估计的“有效偏差”和“有效方差”？偏差-方差分解能否推广到交叉熵/排序损失等 LLM 常用目标，并指导数据配比与模型选择？这些问题目前没有统一答案；一个可操作的方向是结合重采样诊断、保留集估计与可解释的方差分解，而不是把经典公式机械外推。

## 自测与面试追问

以下是自测题，不是企业真题；建议先遮住答案独立推导，再对照正文。

1. **概念题**：为什么平方损失偏差-方差分解中的噪声项不可约？如果模型知道 $f(x)$ 的精确形式，这一项会消失吗？  
   *要点*：该项是 $\mathbb E[\operatorname{Var}(Y\mid X)]$，来自给定 $X$ 后 $Y$ 的随机性；即使知道 $f(x)=\mathbb E[Y\mid X=x]$，平方损失下仍只能预测条件均值，不能预测每次抽样的 $\varepsilon$，故 $R^*=\mathbb E[\sigma^2(X)]$ 不消失。若 $Y$ 是确定性函数（无噪声），该项为零。
2. **推导题**：设 $\hat h_S$ 是假设类 $\mathcal H$ 上的精确 ERM，$h^*_{\mathcal H}\in\arg\min_{\mathcal H}R$。证明 $R(\hat h_S)-R^*_{\mathcal H}\le 2\sup_{h\in\mathcal H}|R(h)-\hat R_S(h)|$，并说明每一步用到的条件。  
   *要点*：加一项减一项 $\hat R_S$；ERM 最优性给出 $\hat R_S(\hat h_S)-\hat R_S(h^*_{\mathcal H})\le0$；两端各自用 $\sup|R-\hat R|$ 控制；需要 $h^*_{\mathcal H},\hat h_S\in\mathcal H$ 与 ERM 精确定义（近似 ERM 加 $\eta$）。
3. **计算题**：固定 $x$，$\eta=\Pr(Y=1\mid X=x)=0.2$。分类器 A 恒预测 $0$；分类器 B 以概率 $p=0.8$ 预测 $1$。分别计算 0-1 风险与平方损失风险（把标签视为 $0/1$ 数值），并指出偏差-方差分解是否能描述 0-1 风险。  
   *要点*：若 B 是以概率 $p=0.8$ 预测 $1$ 的随机化硬分类器，A 与 B 的 0-1 风险分别为 $0.2$ 与 $0.2\cdot0.2+0.8\cdot0.8=0.68$，平方损失期望同样为 $0.2$ 与 $0.68$（二值下 $(Y-\hat Y)^2=\mathbf 1\{Y\ne\hat Y\}$）。若 B 是输出软概率 $q=0.8$ 的概率预测器，则其平方风险为 $0.2(1-0.8)^2+0.8(0.8)^2=0.52$，但 0-1 风险需先指定阈值（如阈值 0.5 时预测 1，风险 0.2）。两种解释不能混用；对随机化硬分类器，0-1 风险关于 $p$ 线性（$=\eta+(1-2\eta)p$），不含方差项，故不能用平方损失偏差-方差公式解释 0-1 风险。
4. **应用题**：训练误差 $0.01$，测试误差 $0.15$，验证误差 $0.14$，且增加训练样本后测试误差缓慢下降。你如何用本单元的分解判断是近似误差还是估计误差主导？应采取什么动作？  
   *要点*：若训练误差低、训练-测试差距大且随 $n$ 下降，指向估计误差/方差主导；若训练与测试都高且增加样本无改善，指向近似误差/欠拟合。前者可增加数据、正则化、早停或简化模型；后者可增大假设类、改特征或减少过强正则。还要排除数据泄漏、分布偏移与验证集调参偏置，并注意双下降区域训练误差不能作为唯一判断。
5. **设计题**：为什么在分类任务中不能通过随机化分类器来“降低方差”从而降低 0-1 风险？如果一定要使用随机化预测器，风险应该怎样定义、与确定性分类器是什么关系？  
   *要点*：0-1 风险关于预测概率线性，随机化不会低于端点解；随机化可以作为 PAC-Bayes 等分析工具（见第五单元），但 Gibbs 风险是随机化预测器的期望风险，多数票/确定性化后的风险通常需要另做不等式（如多数票风险不超过 2 倍 Gibbs 风险的条件），不能等同于平方损失中的方差降低。

## 参考资料与覆盖检查

- Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*（MIT Press, 2016）：第 5 章系统讨论容量、欠拟合/过拟合与偏差-方差（[goodfellow-dl](source:goodfellow-dl)）。
- Mehryar Mohri, Afshin Rostamizadeh & Ameet Talwalkar, *Foundations of Machine Learning*（2nd ed., MIT Press, 2018）：经验风险最小化、泛化差距与 ERM 的估计误差分析（[mohri-fml](source:mohri-fml)）。
- Christopher M. Bishop & Hugh Bishop, *Deep Learning: Foundations and Concepts*（Springer, 2024）：现代概率视角下的风险、损失与模型评估（[bishop-dl](source:bishop-dl)）。
- Tanishq Kumar et al., *Grokking as the Transition from Lazy to Rich Training Dynamics*（ICLR 2024）：训练/测试差距的动态变化（[grokking-lazy-2024](source:grokking-lazy-2024)）。
- Daniel Barzilai & Ohad Shamir, *Benign Overfitting for General Norms and Distributions*（arXiv 预印本, 2026）：插值区域的过拟合与估计误差（[benign-overfit-general-2026](source:benign-overfit-general-2026)）。

**覆盖检查。** 本单元对应知识数据要点：① 期望风险、经验风险与泛化差距的定义——见“基本设定与符号”和 ERM 伪代码；② 偏差-方差分解的平方损失前提与噪声项不可约——见“推导 2”与手算示例；③ 近似误差（偏差）与估计误差的区分——见“推导 1”“推导 3”与对比表；④ 0-1 损失等非平方损失下不存在加性偏差-方差分解——见“推导 4”与自测第 3 题；⑤ 训练误差与测试误差曲线下的欠拟合/过拟合——见“变体与比较”及图 1。边界：本单元只建立风险语言与分解；均匀收敛与 VC 界在 [假设空间容量、VC 维与 PAC 学习](unit:fnd.ml.learning.vc-pac)，数据依赖界与稳定性在 [Rademacher 复杂度与算法稳定性](unit:fnd.ml.learning.rademacher-stability)，过参数化/双下降现象在 [过参数化、双下降与隐式正则](unit:fnd.ml.learning.overparameterization)，评估统计与交叉验证在 [模型评估与统计推断](topic:fnd.ml.statistics)。
