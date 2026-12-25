---
uid: core.mm.generation.ddpm
kind: unit
title: DDPM：前向加噪与反向去噪
description: 从变分下界与去噪得分匹配推导 DDPM 的闭式前向加噪、反向高斯转移和简化噪声预测损失，并用实例掌握训练、采样与失效边界。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

生成模型需要从数据分布 $q(x_0)$ 采样新样本。直接学习从噪声到数据的单步映射，在高维多峰分布上训练困难；自回归逐维生成又要承担顺序误差累积。DDPM 把生成拆成两步：先定义不依赖学习参数的马尔可夫加噪链，把数据逐步变成近似标准高斯噪声；再训练网络在每个时间步预测所加噪声，从纯噪声出发逐步反向去噪。这样，分布建模被转化为一组按时间步索引的回归问题，训练时每次只需采样一个时间步，不必展开 $T$ 步反向链。

本单元只讨论离散时间、向量输入的 DDPM 基础形式。学完应能：

1. 写出 $q(x_t\mid x_{t-1})$ 与闭式 $q(x_t\mid x_0)$，说明任意时刻为何可直接采样；
2. 从变分下界推导噪声预测均方误差，区分完整 VLB 与简化目标 $L_{\mathrm{simple}}$；
3. 独立完成两步标量扩散的手算，并解释闭式边缘与逐步递推的差别；
4. 说明 DDPM 与去噪得分匹配、连续时间 SDE 的联系以及训练、采样的复杂度；
5. 识别常见误区：反向不是前向的精确逆、$L_{\mathrm{simple}}$ 不等于似然下界、$T$ 不是越多越好。

## 先修与直觉

先修包括[生成模型基础](topic:fnd.dl.generative)（潜变量模型、变分下界）与[概率论](topic:fnd.math.probability)（高斯分布、条件分布、方差可加）。若对贝叶斯公式或配方法不熟悉，建议先复习这两部分。

直觉上，前向过程像一段固定编写的“逐步加噪动画”：第 $t$ 步向图像混入少量高斯噪声，到第 $T$ 步只剩近似纯噪声。反向过程训练一个网络，每一步只观察当前含噪样本 $x_t$ 与时间 $t$，估计混入的噪声，减掉一部分后得到更干净的 $x_{t-1}$。时间 $t$ 必须输入网络，因为相同的 $x_t$ 在不同噪声强度下对应的去噪量不同。

两个边界需要先记住。第一，前向映射是多对一的：许多 $(x_0,\epsilon)$ 可产生同一 $x_t$，所以反向一步不是逐点逆函数；真正的 $q(x_{t-1}\mid x_t)$ 依赖数据分布，无法直接计算，只有额外给定 $x_0$ 后 $q(x_{t-1}\mid x_t,x_0)$ 才是简单高斯。第二，平方误差下最优网络预测的是给定 $x_t$ 时噪声的条件期望，它是平均量而非某条真实轨迹的噪声。

## 严格定义、符号与假设

前向马尔可夫链由预设调度 $\beta_t\in(0,1)$ 定义：

$$
q(x_t\mid x_{t-1})=\mathcal N\!\left(x_t;\sqrt{1-\beta_t}\,x_{t-1},\beta_t I\right),\qquad
q(x_t\mid x_{t-1},x_0)=q(x_t\mid x_{t-1}).
$$

令 $\alpha_t=1-\beta_t$，$\bar\alpha_t=\prod_{s=1}^t\alpha_s$，$\bar\alpha_0=1$。反向过程以标准高斯为先验：

$$
p_\theta(x_{0:T})=p(x_T)\prod_{t=1}^{T}p_\theta(x_{t-1}\mid x_t),\qquad p(x_T)=\mathcal N(0,I),
$$

$$
p_\theta(x_{t-1}\mid x_t)=\mathcal N\!\left(x_{t-1};\mu_\theta(x_t,t),\Sigma_\theta(x_t,t)\right).
$$

原始 DDPM 取 $\Sigma_\theta=\sigma_t^2 I$，$\sigma_t^2$ 固定为 $\beta_t$ 或 $\tilde\beta_t$；后续工作也学习对角方差。符号约定见下表。

| 符号 | 含义 | 约定/说明 |
|---|---|---|
| $x_0,x_t\in\mathbb R^D$ | 干净样本与第 $t$ 步含噪样本 | 形状相同，数据通常缩放到 $[-1,1]$ 或标准化 |
| $\beta_t$ | 前向单步方差 | 预设超参数，$0<\beta_t<1$ |
| $\alpha_t,\bar\alpha_t$ | 单步保留系数与累积保留系数 | $\alpha_t=1-\beta_t$，$\bar\alpha_t=\prod_{s\le t}\alpha_s$ |
| $\epsilon$ | 标准高斯噪声 | 与 $x_0$ 同形状，$\epsilon\sim\mathcal N(0,I)$ |
| $\epsilon_\theta(x_t,t)$ | 噪声预测网络 | 输入 $x_t$ 与时间嵌入，输出同形状 |
| $\mu_\theta,\sigma_t^2$ | 反向高斯均值与方差 | 方差可固定或学习 |
| $T$ | 离散步数 | 原文 $T=1000$，是超参数而非理论常数 |
| $\theta$ | 网络可训练参数 | 前向过程无参数 |

建模假设需要分清层次：前向马尔可夫性与噪声分布是**定义**；闭式边缘、后验分布和 KL 分解是**可推导结论**；网络结构、$L_{\mathrm{simple}}$ 的重加权、具体 $\beta_t$ 调度与 $T$ 是**建模/经验选择**。另外假设 $x_0$ 来自连续数据分布、$\bar\alpha_T$ 足够小使 $q(x_T\mid x_0)$ 接近标准高斯；若不满足，采样起点 $x_T\sim\mathcal N(0,I)$ 与训练时的终端分布不匹配。

## 推导：从变分下界到噪声预测目标

### 1. 任意时刻的闭式边缘

把单步展开并用独立高斯相加：

$$
x_t=\sqrt{\alpha_t}x_{t-1}+\sqrt{\beta_t}\varepsilon_{t-1}
=\sqrt{\alpha_t\bar\alpha_{t-1}}x_0+\sqrt{\alpha_t(1-\bar\alpha_{t-1})}\tilde\varepsilon+\sqrt{\beta_t}\varepsilon_{t-1}.
$$

前两项噪声独立，方差相加为 $\alpha_t(1-\bar\alpha_{t-1})+\beta_t=1-\bar\alpha_t$，故

$$
q(x_t\mid x_0)=\mathcal N\!\left(x_t;\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I\right),\qquad
x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\epsilon.
\tag{1}
$$

式 (1) 的等号是“同分布”意义下的重参数化。借助它，训练时无需从 $1$ 逐步走到 $t$，一步即可采样任意 $x_t$。也让 $t$ 较大时 $\sqrt{\bar\alpha_t}\to0$，$x_t$ 接近标准高斯。

### 2. 后验分布与反向均值

对固定 $x_0$，由贝叶斯公式

$$
q(x_{t-1}\mid x_t,x_0)\propto q(x_t\mid x_{t-1})q(x_{t-1}\mid x_0).
$$

右侧是两个高斯密度的乘积，对 $x_{t-1}$ 配方后仍是高斯：

$$
q(x_{t-1}\mid x_t,x_0)=\mathcal N\!\left(x_{t-1};\tilde\mu_t(x_t,x_0),\tilde\beta_t I\right),
$$

$$
\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\beta_t,\qquad
\tilde\mu_t=\frac{\sqrt{\alpha_t}(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}x_t+\frac{\sqrt{\bar\alpha_{t-1}}\beta_t}{1-\bar\alpha_t}x_0.
\tag{2}
$$

代入式 (1) 用 $x_t$ 与 $\epsilon$ 消去 $x_0$，可得等价形式

$$
\tilde\mu_t=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\epsilon\right).
\tag{3}
$$

注意 $\tilde\beta_t$ 只依赖调度；但在采样时并不知道 $x_0$ 或 $\epsilon$，因此需要用网络近似它们。

### 3. 变分下界分解

由 Jensen 不等式，对任意 $q(x_{1:T}\mid x_0)$：

$$
\log p_\theta(x_0)\ge \mathbb E_{q(x_{1:T}\mid x_0)}\!\left[\log\frac{p_\theta(x_{0:T})}{q(x_{1:T}\mid x_0)}\right]=-L_{\mathrm{VLB}}.
$$

把前向链的马尔可夫性与贝叶斯公式代入并逐项整理，得

$$
L_{\mathrm{VLB}}=L_T+\sum_{t=2}^{T}L_{t-1}+L_0,
\quad
L_T=D_{\mathrm{KL}}\!\left(q(x_T\mid x_0)\|p(x_T)\right),
\quad
L_{t-1}=D_{\mathrm{KL}}\!\left(q(x_{t-1}\mid x_t,x_0)\|p_\theta(x_{t-1}\mid x_t)\right),
\quad
L_0=-\log p_\theta(x_0\mid x_1).
\tag{4}
$$

$L_T$ 与 $\theta$ 无关；固定方差时，两个高斯之间的 KL 只保留均值差：

$$
L_{t-1}=\frac{1}{2\sigma_t^2}\left\|\tilde\mu_t-\mu_\theta(x_t,t)\right\|^2+C,
\tag{5}
$$

其中 $C$ 不依赖 $\theta$。这一步成立的前提是 $\Sigma_\theta=\sigma_t^2I$ 与 $\theta$ 无关；若方差可学习，$C$ 也带参数。

### 4. 参数化为噪声预测

网络不直接输出 $\mu_\theta$，而是输出 $\epsilon_\theta$，并令

$$
\mu_\theta(x_t,t)=\frac{1}{\sqrt{\alpha_t}}\left(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\epsilon_\theta(x_t,t)\right).
\tag{6}
$$

将式 (3)、式 (6) 代入式 (5)，只剩噪声差：

$$
L_{t-1}=\frac{\beta_t^2}{2\alpha_t(1-\bar\alpha_t)\sigma_t^2}\left\|\epsilon-\epsilon_\theta(x_t,t)\right\|^2+C.
\tag{7}
$$

于是 VLB 是各时间步加权均方误差之和。DDPM 原文进一步去掉与 $t$ 有关的权重，对所有时间步等权：

$$
L_{\mathrm{simple}}(\theta)=\mathbb E_{t\sim\mathcal U\{1,\dots,T\},\,x_0\sim q(x_0),\,\epsilon\sim\mathcal N(0,I)}
\left[\left\|\epsilon-\epsilon_\theta\!\left(\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon,t\right)\right\|^2\right].
\tag{8}
$$

若取 $\sigma_t^2=\beta_t$，式 (7) 的权重为 $w_t=\beta_t/[2\alpha_t(1-\bar\alpha_t)]$。$L_{\mathrm{simple}}$ 把 $w_t$ 换成常数 $1$，相对 VLB 降低小 $t$ 项、提高高噪声项的权重。原文报告这种重加权在实践中给出更好的样本质量，但 $L_{\mathrm{simple}}$ 本身不是 VLB，也不能用来比较不同模型的似然。此外，严格 VLB 还含先验匹配项 $L_T$ 与末步项 $L_0$；简化目标只保留对所有 $t$ 的噪声回归。

### 5. 与得分匹配、SDE 的联系

由式 (1)，

$$
\nabla_{x_t}\log q(x_t\mid x_0)=-\frac{x_t-\sqrt{\bar\alpha_t}x_0}{1-\bar\alpha_t}=-\frac{\epsilon}{\sqrt{1-\bar\alpha_t}}.
\tag{9}
$$

利用去噪得分匹配恒等式 $\nabla_{x_t}\log q(x_t)=\mathbb E_{q(x_0\mid x_t)}[\nabla_{x_t}\log q(x_t\mid x_0)]$，可知噪声预测给出得分估计：

$$
\hat s_\theta(x_t,t)=-\frac{\epsilon_\theta(x_t,t)}{\sqrt{1-\bar\alpha_t}}\approx\nabla_{x_t}\log q(x_t).
\tag{10}
$$

因此式 (8) 是加权去噪得分匹配的一种形式。由 Tweedie 公式还可反推干净样本估计：

$$
\hat x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\epsilon_\theta(x_t,t)}{\sqrt{\bar\alpha_t}}.
\tag{11}
$$

在连续时间极限下，$x_t$ 可视为方差保持（VP）SDE 的离散采样：$dx=-\tfrac12\beta(t)x\,dt+\sqrt{\beta(t)}\,dw$。其反向 SDE 为

$$
dx=\left[-\tfrac12\beta(t)x-\beta(t)\nabla_x\log p_t(x)\right]dt+\sqrt{\beta(t)}\,d\bar w,
\tag{12}
$$

对应概率流 ODE 为 $dx=-\tfrac12\beta(t)[x+\nabla_x\log p_t(x)]dt$。因此 DDPM 的祖先采样是这个连续时间框架的离散化；这层等价解释不是 DDPM 原文内容，但为后续高阶采样器、少步生成与流模型提供了接口。

## 算法、机制与复杂度

训练只需对随机时间步做一次网络前向与反向传播，不展开 $T$ 步；采样则必须串行执行 $T$ 次网络调用。

```text
训练 DDPM
输入: 数据分布 q(x0), 预设 beta[1..T], 网络 eps_theta
输出: 参数 theta
repeat:
    x0 ~ q(x0)
    t ~ Uniform({1, ..., T})
    eps ~ N(0, I)
    x_t = sqrt(alpha_bar[t]) * x0 + sqrt(1 - alpha_bar[t]) * eps
    L = mean_squared_error(eps, eps_theta(x_t, t))
    用优化器更新 theta
until 达到训练预算或验证指标不再改善
```

```text
采样 DDPM
输入: eps_theta, beta[1..T], alpha_bar[1..T], 方差 sigma_t^2
输出: 样本 x0
x_T ~ N(0, I)
for t = T, T-1, ..., 1:
    eps_hat = eps_theta(x_t, t)
    mu = (x_t - beta[t] / sqrt(1 - alpha_bar[t]) * eps_hat) / sqrt(alpha[t])
    if t > 1:
        z ~ N(0, I)
        x_{t-1} = mu + sigma_t * z
    else:
        x_0 = mu
return x_0
```

机制要点：训练样本的 $x_t$ 来自式 (1)，一条训练样本对应一个随机 $t$ 和一个 $\epsilon$，损失在 $x_t$ 上评估；采样从 $x_T$ 开始，每一步用式 (6) 得到均值并加入方差为 $\sigma_t^2$ 的高斯扰动（$t=1$ 不加）。若 $\sigma_t^2=\tilde\beta_t$，$t=1$ 时 $\tilde\beta_1=0$，末步自然确定。常见实现还采用时间正弦嵌入、U-Net 残差块与自注意力、权重 EMA；这些属于架构与工程选择，不改变上述目标。

复杂度方面，设单样本网络前向加反向成本为 $C_{\mathrm{net}}$，参数量为 $|\theta|$，数据维度为 $D$，批大小为 $B$。一次训练迭代的时间为 $O(B C_{\mathrm{net}}+BD)$，显存/内存为 $O(BD+|\theta|)$，与 $T$ 无关；采样 $M$ 个样本需要 $T$ 次串行网络前向，时间为 $O(T M C_{\mathrm{net}})$（批内可并行），不缓存中间特征时额外内存为 $O(MD+|\theta|)$。当 $T=1000$ 时，采样延迟主要来自重复网络调用。数值上应使用预计算的 $\bar\alpha_t$ 或对数累积量，注意 $\beta_t$ 不要接近 $1$，并保持 $\sqrt{}$ 内非负；混合精度训练时对累加与开方保持足够精度。

## 手算示例：两步标量扩散

取 $D=1$、$T=2$、$\beta_1=\beta_2=0.2$，于是 $\alpha_1=\alpha_2=0.8$，$\bar\alpha_1=0.8$，$\bar\alpha_2=0.64$。令 $x_0=1$，式 (1) 取 $\epsilon=1$。

前向闭式：

$$
x_1=\sqrt{0.8}\cdot1+\sqrt{0.2}\cdot1\approx0.894427+0.447214=1.341641,
$$

$$
x_2=\sqrt{0.64}\cdot1+\sqrt{0.36}\cdot1=0.8+0.6=1.4.
$$

后验 $q(x_1\mid x_2,x_0)$ 的式 (2) 参数为

$$
\tilde\beta_2=\frac{1-0.8}{1-0.64}\cdot0.2=\frac{0.2}{0.36}\cdot0.2=\frac19\approx0.111111,
\qquad \tilde\sigma_2=\frac13\approx0.333333,
$$

$$
\tilde\mu_2=\frac{\sqrt{0.8}\cdot0.2}{0.36}\cdot1.4+\frac{\sqrt{0.8}\cdot0.2}{0.36}\cdot1
=0.496904\times(1.4+1)=1.192570.
$$

现在做反向。假设网络在 $t=2$ 精确预测 $\epsilon_\theta(x_2,2)=1$，由式 (6)：

$$
\mu_\theta=\frac{1}{\sqrt{0.8}}\left(1.4-\frac{0.2}{\sqrt{0.36}}\cdot1\right)
=\frac{1}{0.894427}\left(1.4-\frac13\right)\approx1.192570,
$$

与后验均值一致。若取后验方差 $\tilde\beta_2$ 且采样噪声 $z=0$，得 $x_1=1.192570$。在 $t=1$ 时，这个 $x_1$ 对应的累计噪声为

$$
\epsilon_1=\frac{x_1-\sqrt{\bar\alpha_1}x_0}{\sqrt{1-\bar\alpha_1}}
=\frac{1.192570-0.894427}{0.447214}=\frac23\approx0.666667.
$$

若网络同样给出精确值 $\epsilon_\theta(x_1,1)=2/3$，则

$$
\mu_\theta=\frac{1}{\sqrt{0.8}}\left(1.192570-\frac{0.2}{\sqrt{0.2}}\cdot\frac23\right)
=\frac{1}{0.894427}(1.192570-0.298143)=1.000000,
$$

末步不加噪，恰好还原 $x_0=1$。若在第 2 步使用 $\sigma_2^2=\beta_2=0.2$ 并取非零 $z$，则 $x_1=1.192570+0.447214z$，$t=1$ 的真实噪声值随之改变；这体现了反向后验采样与“精确逆”不同。

最后比较式 (7) 的 VLB 权重（取 $\sigma_t^2=\beta_t=0.2$）：

$$
w_1=\frac{0.2^2}{2\cdot0.8\cdot0.2\cdot0.2}=0.625,\qquad
w_2=\frac{0.2^2}{2\cdot0.8\cdot0.36\cdot0.2}\approx0.347222.
$$

VLB 给小噪声的 $t=1$ 更大权重；$L_{\mathrm{simple}}$ 令二者同为 $1$，相当于相对降低小 $t$ 项、提高高噪声项。

## 变体、比较与权衡

| 方案 | 训练/参数化 | 采样代价 | 主要权衡与适用场景 |
|---|---|---|---|
| DDPM 固定方差与 $\epsilon$ 预测 | 式 (8) 的等权噪声 MSE | $T$ 次网络前向 | 简单稳定，是理解扩散与得分匹配的基线；$T$ 大时采样慢，细节与调度强相关 |
| VLB 加权/学习方差（Improved DDPM 一类） | $L_{\mathrm{simple}}$ 与 VLB 混合，额外方差参数 | 近似不变 | 改善似然与训练稳定性，但多一组参数和权重调节；适合关心密度估计的任务 |
| $x_0$ 预测 | 直接回归干净样本，损失可带权重 | 与 $\epsilon$ 预测相同 | 低噪声时直观，高噪声时 $1/\sqrt{\bar\alpha_t}$ 放大误差；常需重加权或改参数化 |
| $v$ 预测 | $v=\sqrt{\bar\alpha_t}\epsilon-\sqrt{1-\bar\alpha_t}x_0$ | 与 $\epsilon$ 预测相同 | 数值尺度在不同 $t$ 间更均衡，适合大模型与大幅度噪声；需在采样时换回 $x_0$ 或 $\epsilon$ |
| 连续时间 SDE/ODE 视角 | 用得分网络与时变调度，离散化可选 | 可用高阶/自适应求解器 | 为加速与统一理论奠基；但需处理离散化误差与调度映射，非原文直接实现 |
| 流匹配/整流流（相邻单元） | 回归条件速度场，拉直轨迹 | 少步 ODE 采样 | 采样步数可显著减少，但目标、耦合与训练细节改变；见[流匹配与少步生成](unit:core.mm.generation.flow) |

为什么选择 A 而不是 B：若目标是验证基础算法、低维数据或可解释性，DDPM 的闭式推导与稳定 MSE 最直接；若追求高分辨率与文本条件，下一步应把扩散移到潜空间并注入交叉注意力，见[潜空间扩散与 CFG](unit:core.mm.generation.ldm)；若瓶颈是采样步数，则需从式 (12) 的 ODE/SDE 求解器或蒸馏/整流流路线改进，而不是简单把 $T$ 调小。

## 成立条件、反例、误区与局限

1. **“反向过程是前向过程的精确逆”**：错误。$q(x_{t-1}\mid x_t)$ 需要对 $x_0$ 积分，只有 $q(x_{t-1}\mid x_t,x_0)$ 可写成简单高斯。网络近似的是数据驱动的反向条件分布；给定同一个 $x_t$，不同 $x_0$ 都可能有贡献。
2. **“网络学到的噪声是唯一真值”**：错误。式 (8) 的总体最优解是 $\epsilon_\theta^*(x_t,t)=\mathbb E[\epsilon\mid x_t]$（在平方损失下）。它是条件均值，可能对应多条可能轨迹；反向采样需要按后验方差加入随机性，不能把均值当作单条真实路径。
3. **“$L_{\mathrm{simple}}$ 就是变分下界或似然”**：错误。式 (8) 去掉了式 (7) 的 $t$ 相关权重，也省略了 $L_T$、$L_0$ 与固定方差项；它是重加权训练目标。低 $L_{\mathrm{simple}}$ 不保证高似然，高似然也不等价于高样本质量。
4. **“$T=1000$ 是理论必需，步数越多质量必然越好”**：错误。$T$、$\beta_t$ 与网络的时间条件化是共同设计的；改 $T$ 而不重设调度会改变每个 $t$ 的噪声分布和训练覆盖。增加推理步数还会线性增加延迟；少步采样通常依赖更好的求解器、重训练或蒸馏。
5. **“前向噪声调度也是学出来的”**：错误。$\beta_t$ 是预设超参数；学习方差是学习反向 $p_\theta$ 的 $\Sigma_\theta$，不是学习前向 $\beta_t$。
6. **“$\bar\alpha_T$ 严格等于 0，$x_T$ 精确服从标准高斯”**：不严格成立。有限 $T$ 下 $q(x_T\mid x_0)=\mathcal N(\sqrt{\bar\alpha_T}x_0,(1-\bar\alpha_T)I)$，只是 $\bar\alpha_T$ 很小时接近先验。例如原文线性调度 $T=1000$ 时 $\bar\alpha_T$ 约为 $4\times10^{-5}$ 量级。若调度过弱，终端仍残留数据信号，采样起点不匹配；若噪声过强且时间条件化不足，早期结构信息会丢失。
7. **“数据无需预处理、任意缩放都可以”**：错误。前向终端近似零均值单位方差，若数据均值、尺度不匹配，$x_T\sim\mathcal N(0,I)$ 的假设与训练分布不一致；常见做法是缩放或标准化后再训练。

这些局限也解释了后续路线：高分辨率像素扩散的采样与显存代价推动[潜空间扩散](unit:core.mm.generation.ldm)；把 U-Net 换成 Transformer 并研究缩放规律见 [DiT、扩展规律与 MMDiT](unit:core.mm.generation.dit)；而更少步数的生成则转向[流匹配与整流流](unit:core.mm.generation.flow)。本单元不展开条件注入、CFG 或无分类器引导。

## 前沿与开放问题

2024 年后的代表工作是 **Scaling Rectified Flow Transformers for High-Resolution Image Synthesis**（Esser 等，2024，同行评议），即 SD3 的规模化研究 [sd3-2024](source:sd3-2024)。它不再以离散时间 DDPM 的 $\epsilon$ 均方误差为主目标，而采用 rectified flow 的速度回归，并把文本与图像分别送入 MMDiT 权重流；它延续了“从噪声沿连续路径生成”的谱系，同时改变了训练目标、主干与采样方式。需要严格区分：该工作报告的是其自身目标、数据与规模的缩放结果，不能直接当作 DDPM 噪声预测目标的 scaling law 证据；但它说明 DDPM 奠定的迭代去噪与线性噪声调度思想已与流匹配、Transformer 统一。阅读时应结合[多模态生成导论](topic:core.mm.generation)定位，并与[DiT 单元](unit:core.mm.generation.dit)的 scaling law 比较。

开放问题包括：第一，式 (7) 的 VLB 权重与式 (8) 的经验重加权为何在样本质量上差异显著，能否从理论上刻画权重、噪声调度与感知质量的对应；第二，似然（或 VLB）与 FID 等样本指标经常不一致，缺乏同时约束二者的训练目标；第三，少步采样在无蒸馏、跨数据分布时的质量与多样性权衡；第四，离散数据、不同分辨率与多模态联合分布下，前向高斯假设和终端先验如何适配；第五，扩散模型对训练集记忆与版权数据的统计边界仍缺少统一可检验的刻画。这些问题不能靠把 $T$ 或模型规模简单放大解决。

## 自测与面试追问

以下为自测题，不是企业真题；先口述再对照要点。

1. **概念**：为什么不能直接学习 $q(x_{t-1}\mid x_t)$，而要引入含 $x_0$ 的后验？  
   要点：$q(x_{t-1}\mid x_t)$ 需要对未知数据分布与所有 $x_0$ 积分；给定 $x_0$ 后前向转移与 $q(x_{t-1}\mid x_0)$ 都是高斯，后验有闭式，ELBO 将其变为可优化目标。
2. **推导**：从式 (1) 推出后验均值式 (2)，并说明 $L_{t-1}$ 如何变成噪声均方误差。  
   要点：贝叶斯公式对 $x_{t-1}$ 配方得高斯均值与方差；把 $\tilde\mu_t$ 与式 (6) 相减，利用式 (1) 消去 $x_0$，只剩 $\epsilon-\epsilon_\theta$，系数为式 (7)。
3. **计算**：在 $T=2$、$\beta_1=\beta_2=0.2$、$x_0=1$、$\epsilon=1$ 时，求 $x_2$、$\tilde\mu_2$ 与一步反向后的均值。  
   要点：$x_2=\sqrt{0.64}+\sqrt{0.36}=1.4$；$\tilde\mu_2=0.496904\times2.4\approx1.192570$；以 $\epsilon_\theta=1$ 代入式 (6) 得同一均值。
4. **目标函数**：解释 $L_{\mathrm{simple}}$ 为什么不等于 VLB，并说明时间步均匀采样的理由。  
   要点：VLB 的每一项带 $w_t$，简化目标改为等权并忽略部分边界项；均匀采样使每个噪声尺度都被平均训练，且单次迭代只需一个 $t$ 的网络计算，避免 $T$ 步展开。
5. **设计**：训练好的 DDPM 采样需要 1000 步，若要在几乎不损失质量的前提下降到 20 步，你会从哪些方向考虑？如何验证没有牺牲多样性？  
   要点：从式 (12) 的连续时间视角用更精确/自适应 ODE-SDE 求解器；重设噪声调度并重训练；轨迹蒸馏、一致性/少步蒸馏；跨步缓存或特征复用。验证需同时报告质量指标、多样性指标、提示/类别遵循与不同采样器步数曲线，并固定评测协议，不能只看单张样例。

## 参考资料与覆盖检查

- [Denoising Diffusion Probabilistic Models（Ho 等，2020）](source:ddpm-2020)：前向链、闭式后验、VLB 推导、$L_{\mathrm{simple}}$ 与采样算法。
- [High-Resolution Image Synthesis with Latent Diffusion Models（Rombach 等，2021）](source:ldm-2021)：潜空间压缩与条件交叉注意力，是下一单元的直接延伸。
- [Scalable Diffusion Models with Transformers（Peebles & Xie，2022）](source:dit-2022)：用 Transformer 替代 U-Net 并讨论扩散缩放规律。
- [Flow Matching for Generative Modeling（Lipman 等，2022）](source:flowmatching-2022)：连续流与速度场回归，用于划清 DDPM 与流匹配的边界。
- [Scaling Rectified Flow Transformers for High-Resolution Image Synthesis（Esser 等，2024）](source:sd3-2024)：2024 年代表工作，说明 rectified flow、MMDiT 与扩散谱系的演进。

覆盖检查：本单元覆盖了绑定要点中的前向调度与闭式采样（式 (1)）、反向噪声预测与简化损失（式 (6)–(8)）、迭代 $T$ 步的采样及步数/调度对质量与速度的影响（算法与复杂度、§8）、与得分匹配及 SDE 的等价视角（式 (9)–(12)），并在前沿部分引用了 2024 年来源。边界方面，本单元不讨论自编码器潜空间、交叉注意力条件注入与 CFG（归[潜空间扩散与 CFG](unit:core.mm.generation.ldm)），不讨论 Transformer 主干与缩放规律（归[DiT 与 MMDiT](unit:core.mm.generation.dit)），也不展开整流流、一致性模型与少步蒸馏（归[流匹配与少步生成](unit:core.mm.generation.flow)）。先修与导航见[生成模型基础](topic:fnd.dl.generative)、[概率论](topic:fnd.math.probability) 与[多模态生成导论](topic:core.mm.generation)。

## 版本

复核日期：2026-12-24；对应知识数据条目 `core.mm.generation.ddpm`（order 1），与简报绑定来源 `ddpm-2020` 对齐。若后续修改噪声调度、损失权重或手算数值，应同步更新公式编号、手算结果与覆盖检查。
