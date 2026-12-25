---
uid: core.arch.diffusion.objective
kind: unit
title: 训练目标、参数化与似然界
description: "从离散 ELBO 的 KL 分解出发，推导掩码扩散的连续时间 NELBO 与 Rao-Blackwell 化目标，统一 D3PM 转移核并解释 SEDD 比率估计、时间加权和方差控制。"
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

固定掩码率的掩码语言模型（MLM）按固定概率 $r_0$ 独立地把 token 替换为 $[\mathrm{MASK}]$，只在掩码位置计算交叉熵。它足以学出很强的双向表示，却不能直接当作序列概率 $p(x_0)$ 的似然下界，也不能保证模型在“几乎所有 token 都被掩码”的输入上仍然有效。扩散语言模型要求在从 $r=0$ 到 $r=1$ 的整段噪声区间上学习恢复分布，因此必须额外回答两个 MLM 中不存在的问题：不同噪声水平如何加权，以及怎样把去噪器的输出组装成合法的变分下界。

离散扩散对这两个问题有精确答案，但答案依赖前向核。对吸收掩码核，连续时间 ELBO 是被掩码 token 的交叉熵乘以 $-\alpha_t'/(1-\alpha_t)$ 再对时间积分；当 $\alpha_t=1-t$ 时，这个权重表现为常见的 $1/t$。省略它不是改变损失尺度，而是把目标换成另一个放大高噪声水平的目标。对一般离散转移核，D3PM 用转移矩阵把均匀、吸收与离散化高斯核放进同一个 KL 分解；SEDD 则直接学习概率比率而不是归一化分布，并用 score entropy 刻画比率回归与方差。

本单元承接 [离散扩散、掩码过程与训练目标](unit:core.arch.diffusion.masking) 的前向过程与边缘分布，是 [扩散语言模型与并行解码主题](topic:core.arch.diffusion) 的第 2 单元；采样、重掩码与块扩散解码留给 [并行解码、重掩码与块扩散](unit:core.arch.diffusion.parallel)。

学完应能：

- 区分固定掩码率 MLM 与多噪声级扩散目标，写出一般日程下的时间权重并说明它为何不能当作常数缩放；
- 从离散时间 ELBO 的 KL 分解出发，对吸收掩码核取连续时间极限，推导 MDLM 的连续时间 NELBO 与 Rao-Blackwell 化形式，解释“无需显式似然网络”的确切含义；
- 用转移矩阵写出 D3PM 的均匀、吸收与离散化高斯核，比较它们在端点行为、后验计算和适用场景上的差异；
- 写出 SEDD 的 score entropy 与 denoising 比率目标，解释方差来源和控制方式；
- 在给定训练损失时判断它是否为似然界，并区分训练目标数值与样本质量。

## 先修与直觉

读者需要掌握类别交叉熵与 KL 散度、Jensen 不等式、有限状态 Markov 链和矩阵乘法。掩码过程的边缘分布 $q_t(x_t\mid x_0)$ 与时间离散化 KL 分解已在 [离散扩散、掩码过程与训练目标](unit:core.arch.diffusion.masking) 中建立。本单元不依赖连续 DDPM 的高斯重参数化：所有状态都是离散类别，所有积分都是有限状态空间上的求和与对时间的积分，所谓“离散化高斯核”只是把高斯形状的概率质量分箱到词表，不是连续高斯闭式。

把噪声水平想成旋钮 $r\in[0,1]$：$r=0$ 是干净文本，$r=1$ 是所有位置都为 $[\mathrm{MASK}]$。固定掩码率 MLM 只在 $r=r_0$ 处测量模型一次；掩码扩散要求模型沿整条轨迹都有良好的条件恢复分布。ELBO 是一份按噪声水平加权的成绩单：每个时刻的条件负对数似然乘上该时刻在变分分解中出现的权重，再积分起来。

为什么权重随 $r$ 变化？原因是样本量。在噪声水平 $r$ 下，一个 token 被掩码的概率是 $r$；若把该水平下所有被掩码 token 的损失直接相加，水平 $r$ 的条目数正比于 $r$，高噪声会自然占更多条目。ELBO 要求的是对转移速率的积分，而不是对被掩码 token 直方图的统计，所以要把每个被掩码位置的损失除以 $r$（一般日程下除以 $1-\alpha_t$ 并乘 $-\alpha_t'$），把分布拉回均匀的噪声刻度。

直觉的边界有两点。其一，“除以 $r$”来自“各位置独立地转移到吸收掩码态、且 $r=1$ 退化为全掩码”的前向过程；换用 D3PM 的均匀核或高斯核时，终点不是全掩码，终点先验与后验必须重新核算，不能把掩码交叉熵直接搬过去。其二，即使权重完全正确，被优化的是理想连续时间反向过程的似然界，它不度量有限步采样器生成样本的好坏；后者还依赖采样步数、重掩码策略与是否使用双向上下文。

## 定义、符号与假设

设词表 $\mathcal V$ 的大小为 $K$，序列长度为 $L$，干净序列 $x_0=(x_0^1,\dots,x_0^L)\in\mathcal V^L$；掩码 token 记为 $\mathtt m$（书写中也可写作 $[\mathrm{MASK}]$）。在连续时间 $t\in[0,1]$ 上，记前向边缘的保留率为 $\alpha_t$，满足 $\alpha_0=1$、$\alpha_1=0$ 且严格递减；记掩码率或噪声水平 $r_t=1-\alpha_t$。吸收掩码核为

$$
q(x_t^i\mid x_0^i)=\alpha_t\delta_{x_t^i,x_0^i}+(1-\alpha_t)\delta_{x_t^i,\mathtt m},\qquad q(x_t\mid x_0)=\prod_{i=1}^L q(x_t^i\mid x_0^i).
$$

这里 $\delta$ 是 Kronecker 记号。给定 $x_0$，不同位置独立地以概率 $r_t$ 被掩码，且一旦为掩码就永远保持掩码：对 $t\ge s$ 有 $q(x_t^i=\mathtt m\mid x_s^i=\mathtt m)=1$。当 $\alpha_t$ 可微且 $r_t>0$ 时，单个未掩码 token 跳向掩码的瞬时失效率为 $\lambda_t=-\alpha_t'/\alpha_t$，变分目标中自然出现的权重为

$$
w_t=-\frac{\alpha_t'}{1-\alpha_t}=\frac{-\alpha_t'}{r_t}.
$$

常用线性日程 $\alpha_t=1-t$，此时 $r_t=t$、$w_t=1/t$、$-\alpha_t'=1$。下标 $t_k$ 用于离散时间情形，$0=t_0<t_1<\dots<t_N=1$。

去噪网络 $f_\theta$ 接收任意掩码序列 $x_t$ 并输出各位置的词表 logits；对掩码位置定义类别分布 $p_\theta(x_0^i\mid x_t)=\mathrm{softmax}(f_\theta(x_t)^i)_{x_0^i}$。对 $x_t$ 中已经未被掩码的位置，反向核按恒等复制处理，不产生损失；模型在位置之间通过注意力共享上下文，但在给定 $x_t$ 时各位置输出条件独立。整个模型只学习干净 token 的预测分布，不额外学习归一化的 $p_\theta(x_t)$。

在 D3PM 的离散时间写法中，令 $Q_k\in\mathbb R^{S\times S}$ 为第 $k$ 步的行随机转移矩阵（$S$ 是状态数），采用行向量约定：$q(x_{t_k}\mid x_{t_{k-1}})=e_{x_{t_{k-1}}}^\top Q_k$，累积矩阵 $\bar Q_k=Q_1Q_2\cdots Q_k$，于是 $q(x_{t_k}\mid x_0)=e_{x_0}^\top \bar Q_k$。统一写法是 $Q_k=\alpha_k I+(1-\alpha_k)Q^{(0)}$，其中 $Q^{(0)}$ 是基础核。三类常用基础核如下。

- 均匀核：状态空间为 $\mathcal V$，$Q^{(\mathrm{unif})}_{ij}=1/K$；$\bar Q_k=\bar\alpha_k I+(1-\bar\alpha_k)\mathbf 1\mathbf 1^\top/K$，其中 $\bar\alpha_k=\prod_{s\le k}\alpha_s$。平稳分布为均匀分布。
- 吸收掩码核：状态空间为 $\mathcal V\cup\{\mathtt m\}$，对 $i\in\mathcal V$ 有 $Q^{(\mathrm{abs})}_{i,\mathtt m}=1$，且 $Q^{(\mathrm{abs})}_{\mathtt m,\mathtt m}=1$，其余为 0；由 $Q_k=\alpha_k I+(1-\alpha_k)Q^{(\mathrm{abs})}$ 得 $q(x_t^i=\mathtt m\mid x_0^i)=1-\bar\alpha_t$，掩码态吸收。这里 $\bar\alpha_t$ 正是上面的 $\alpha_t$。
- 离散化高斯核：给每个词表项赋标量位置 $\mu_i$，令

$$
Q^{(G)}_{ij}=\frac{\exp\left(-(\mu_j-\sqrt{1-\beta}\,\mu_i)^2/(2\beta)\right)}{\sum_{\ell=1}^K\exp\left(-(\mu_\ell-\sqrt{1-\beta}\,\mu_i)^2/(2\beta)\right)},
$$

再按步组合或直接作为 $Q_k$。这是把一维高斯转移质量分箱到离散词表后得到的类别核，不是连续 DDPM 的高斯闭式；它通常没有闭式 $\bar Q_k$，平稳分布一般也不均匀，需要逐矩阵乘积或结构化近似。

对 SEDD，记 $p_t(x)$ 为某位置上的边缘分布（上下文省略），对 $y\neq x$ 定义具体分数/比率

$$
s_t(x)_y=\frac{p_t(y)}{p_t(x)}.
$$

前向连续时间过程的非对角速率为 $Q_t(x,y)$；下文写具体公式时假设 $Q_t$ 在非对角处对称（均匀核满足），非对称核把 $Q_t(x,y)$ 换成时间反演方向对应的速率即可。模型输出记为 $\hat s_\theta(x)_y$。

以下假设贯穿本单元：(A1) $\mathcal V$ 有限，$L$ 固定；所有量在实数上精确计算，数值实现另论。(A2) 前向过程是 Markov 的，且在给定 $x_0$ 时各位置独立；网络可依赖全部上下文，但前向的掩码指示独立。(A3) $\alpha_t$ 在 $[0,1]$ 上连续可微、严格递减，$\alpha_0=1$、$\alpha_1=0$；离散情形 $1=\alpha_0>\alpha_{t_1}>\dots>\alpha_{t_N}=0$。(A4) 模型对每个掩码位置给出 $\mathcal V$ 上的满支撑分布（例如通过 softmax），以免 KL 出现无穷大。(A5) 对吸收核，时间 $1$ 的端点先验取确定性的全掩码分布；对均匀核或高斯核，端点先验不是全掩码，必须显式指定或学习。KL 分解与 ELBO 不等式是上述假设下的定理；权重 $w_t$ 是推导结果；目标好坏与样本质量的关系是经验问题，不是这些假设的推论。

## 推导：从掩码 ELBO 到比率估计

### 离散 ELBO 与吸收核的逐位置 KL

取离散网格 $0=t_0<t_1<\dots<t_N=1$。在吸收掩码核且 $\alpha_{t_N}=0$ 时，$q(x_{t_N}\mid x_0)$ 与先验 $p(x_{t_N})$ 都是确定性的全掩码分布，终端 KL 为零。对任意反向模型 $p_\theta(x_0\mid x_{t_1})$ 与 $p_\theta(x_{t_{k-1}}\mid x_{t_k})$，标准变分分解给出

$$
\log p_\theta(x_0)\ge \mathbb E_{q(x_{t_{1:N-1}}\mid x_0)}\left[\log p_\theta(x_0\mid x_{t_1})-\sum_{k=2}^{N}\mathrm{KL}\left(q(x_{t_{k-1}}\mid x_{t_k},x_0)\,\Vert\,p_\theta(x_{t_{k-1}}\mid x_{t_k})\right)\right].
$$

等号在模型反向核等于真实后验时成立。推导从 $\log p_\theta(x_0)=\log\mathbb E_q[p_\theta(x_0,x_{t_{1:N}})/q(x_{t_{1:N}}\mid x_0)]$ 出发，对括号内的对数用 Jensen 不等式，再按 Markov 链分解联合分布并整理成逐时间步的条件 KL。

固定时间步 $k$ 与位置 $i$。若 $x_{t_k}^i\neq\mathtt m$，前向过程不能从非掩码态变成另一个非掩码词，因此 $x_{t_{k-1}}^i=x_{t_k}^i=x_0^i$ 是确定的，让模型直接复制该位置，KL 为零。若 $x_{t_k}^i=\mathtt m$，由 Bayes 公式，前一步刚从 $x_0^i$ 跳到掩码的概率为

$$
q(x_{t_{k-1}}^i=x_0^i\mid x_{t_k}^i=\mathtt m,x_0)=\frac{\alpha_{t_{k-1}}\left(1-\alpha_{t_k}/\alpha_{t_{k-1}}\right)}{1-\alpha_{t_k}}=\frac{\alpha_{t_{k-1}}-\alpha_{t_k}}{1-\alpha_{t_k}}\equiv a_k,
$$

而前一步已经是掩码的概率为 $1-a_k=(1-\alpha_{t_{k-1}})/(1-\alpha_{t_k})$。分子是“在 $t_{k-1}$ 仍未掩码、且在两步之间被掩码”的联合概率，分母是 $t_k$ 为掩码的概率。

采用 $x_0$-参数化：对一个掩码位置，模型先用 $p_\theta(\tilde x_0\mid x_{t_k})$ 猜测干净 token，再与真实后验核混合，

$$
p_\theta(x_{t_{k-1}}^i\mid x_{t_k})=\sum_{\tilde x_0\in\mathcal V}q(x_{t_{k-1}}^i\mid x_{t_k}^i=\mathtt m,\tilde x_0)\,p_\theta(\tilde x_0\mid x_{t_k}).
$$

于是每个候选 $\tilde x_0\in\mathcal V$ 获得概率 $a_k p_\theta(\tilde x_0\mid x_{t_k})$，掩码态获得 $1-a_k$。与真实后验比较，该位置的 KL 为

$$
\mathrm{KL}_{\text{pos}}=a_k\log\frac{a_k}{a_k p_\theta(x_0^i\mid x_{t_k})}+(1-a_k)\log\frac{1-a_k}{1-a_k}=a_k\left(-\log p_\theta(x_0^i\mid x_{t_k})\right).
$$

对前向分布取期望时，位置 $i$ 在 $t_k$ 为掩码的概率是 $1-\alpha_{t_k}$，所以第 $k\ge2$ 步的贡献为

$$
(1-\alpha_{t_k})\,a_k\left(-\log p_\theta(x_0^i\mid x_{t_k}^i=\mathtt m,x_{t_k}^{-i})\right)=(\alpha_{t_{k-1}}-\alpha_{t_k})\left(-\log p_\theta(x_0^i\mid x_{t_k}^i=\mathtt m,x_{t_k}^{-i})\right).
$$

第一项重构损失 $\log p_\theta(x_0\mid x_{t_1})$ 只在 $t_1$ 被掩码的位置计入，系数是 $1-\alpha_{t_1}=\alpha_{t_0}-\alpha_{t_1}$，与上式形式一致。令 $q_t^{-i}$ 表示除位置 $i$ 外其余位置在时刻 $t$ 的掩码分布，则离散 NELBO 为

$$
\mathcal L_N=\sum_{k=1}^{N}(\alpha_{t_{k-1}}-\alpha_{t_k})\sum_{i=1}^{L}\mathbb E_{q_{t_k}(x_{t_k}^{-i}\mid x_0)}\left[-\log p_\theta(x_0^i\mid x_{t_k}^i=\mathtt m,x_{t_k}^{-i})\right].
$$

### 连续时间极限、时间加权与固定掩码率

令网格最大步长趋于零。由于 $\alpha_{t_{k-1}}-\alpha_{t_k}\approx-\alpha_{t_k}'(t_k-t_{k-1})$，上式成为 $[0,1]$ 上的 Riemann 和；把 $t\sim\mathcal U[0,1]$ 写成期望并取极限，得到 MDLM 的连续时间 NELBO：

$$
\mathcal L_{\mathrm{NELBO}}=\mathbb E_{t\sim\mathcal U[0,1]}\sum_{i=1}^{L}\mathbb E_{q_t(x_t^{-i}\mid x_0)}\left[(-\alpha_t')\left(-\log p_\theta(x_0^i\mid x_t^i=\mathtt m,x_t^{-i})\right)\right].
$$

这个形式已对目标位置的掩码指示做了条件化。等价地，显式保留所有掩码位置可写成带权平均：利用 $\Pr(x_t^i=\mathtt m)=1-\alpha_t$，有

$$
\mathcal L_{\mathrm{NELBO}}=\mathbb E_{t\sim\mathcal U[0,1]}\mathbb E_{q_t(x_t\mid x_0)}\left[\frac{-\alpha_t'}{1-\alpha_t}\sum_{i:\,x_t^i=\mathtt m}\left(-\log p_\theta(x_0^i\mid x_t)\right)\right].
$$

检查归一化：对任意 token，它被掩码的概率是 $1-\alpha_t$，乘以权重后得到 $-\alpha_t'$，而 $\int_0^1-\alpha_t'dt=\alpha_0-\alpha_1=1$。因此每个 token 的期望总权重恰好为 1，这就是正确加权的精确含义。取负号后，对由反向核定义的理想生成分布有 $\mathcal L_{\mathrm{NELBO}}\ge -\log p_\theta(x_0)$。

在线性日程 $\alpha_t=1-t$ 下，权重退化为 $1/t$：

$$
\mathcal L_{\mathrm{NELBO}}=\mathbb E_{t\sim\mathcal U[0,1]}\mathbb E_{q_t(x_t\mid x_0)}\left[\frac{1}{t}\sum_{i:\,x_t^i=\mathtt m}\left(-\log p_\theta(x_0^i\mid x_t)\right)\right].
$$

做变量替换 $r=1-\alpha_t$，则 $dr=-\alpha_t'dt$；在不显式依赖 $t$ 的去噪器下，目标可写成按掩码率 $r$ 的均匀积分：

$$
\mathcal L_{\mathrm{NELBO}}=\int_0^1\mathbb E_{m\sim\mathrm{Bern}(r)}\left[\frac{1}{r}\sum_{i:\,m_i=1}\left(-\log p_\theta(x_0^i\mid x_t)\right)\right]dr,
$$

其中 $x_t$ 表示以概率 $r$ 独立掩码得到的序列（线性日程下 $r=t$）。这与固定掩码率 MLM 的关系就清楚了：固定 $r_0$ 的 MLM 目标只取 $r=r_0$ 这一点的期望，扩散 NELBO 对所有 $r\in[0,1]$ 积分；固定率目标一般缺少终点 KL 项与噪声级积分，不能当作 $p(x_0)$ 的 ELBO。更具体地，若某位置的平均交叉熵关于 $r$ 是 $c_0+c_1r+c_2r^2$，NELBO 取 $c_0+c_1/2+c_2/3$，固定 $r=1/2$ 只取 $c_0+c_1/2+c_2/4$，相差 $c_2/12$。

若省去 $1/r$ 权重，把批次内所有掩码位置的损失直接求和再对 $r$ 均匀平均，发生的是密度变化而不是尺度变化：令 $g(r)$ 为带权被积函数，则不带权被积函数为

$$
\mathbb E_{m\sim\mathrm{Bern}(r)}\left[\sum_{i:\,m_i=1}\ell_i\right]=r\,g(r).
$$

积分后每个噪声水平获得相对权重 $r$，高噪声被放大，低噪声被压低。权重 $1/r$ 不是为了让损失数值好看，而是为了让积分测度成为 $dr$；丢掉它会改变优化目标的相对权重，因而改变最优解。

方差也值得单独指出。带 $1/r$ 的朴素估计量对单个位置的形式是 $\frac{1}{r}\mathbf 1_{m_i=1}\ell_i$；其二阶矩含 $\mathbb E[\mathbf 1_{m_i=1}]=r$，于是 $r\to0$ 的贡献正比于 $\int_0^1\mathbb E[\ell_i^2]\,\frac{dr}{r}$，在连续时间下对数发散。均值有限而方差发散，有限 batch 中表现为偶发巨大梯度。下面的 Rao-Blackwell 形式会把目标位置的掩码指示解析积掉，从而去掉这个因子。

### Rao-Blackwell 化与无需显式似然网络

把带权形式中的掩码指示拆成目标位置 $i$ 与其余位置 $m_{-i}$。固定 $m_{-i}$ 后，对 $m_i\sim\mathrm{Bern}(r_t)$ 取条件期望：

$$
\mathbb E_{m_i}\left[\frac{-\alpha_t'}{r_t}m_i\,\ell_i(m_i,m_{-i})\right]=(-\alpha_t')\,\ell_i(m_i=1,m_{-i}).
$$

这里 $\ell_i(m_i,m_{-i})=-\log p_\theta(x_0^i\mid x_t)$，在 $m_i=1$ 时输入位置 $i$ 是掩码；$m_i=0$ 的项为零。把目标位置是否被掩码的随机性解析积分掉后，得到 Rao-Blackwell 化目标

$$
\mathcal L_{\mathrm{RB}}=\mathbb E_{t\sim\mathcal U[0,1]}\sum_{i=1}^{L}\mathbb E_{q_t(x_t^{-i}\mid x_0)}\left[(-\alpha_t')\left(-\log p_\theta(x_0^i\mid x_t^i=\mathtt m,x_t^{-i})\right)\right].
$$

它与 $\mathcal L_{\mathrm{NELBO}}$ 期望相同，但对目标位置的掩码指示取了条件期望，方差不会更大（Rao-Blackwell 定理）。它不再含 $1/r_t$ 因子：实现时可固定一个或若干目标位置为掩码，其余位置按概率 $r_t$ 独立掩码；若每次只选一个目标位置，按 $L(-\alpha_t')$ 加权，期望仍等于整个序列的 NELBO。线性日程下 $-\alpha_t'=1$，单目标权重就是 $L$。

“无需显式似然网络”也在这里得到解释：整个目标只调用 $p_\theta(x_0^i\mid x_t)$ 在掩码位置的预测，反向核由真实后验核与这个预测分布混合解析地构造；没有额外训练 $p_\theta(x_t)$、噪声预测器或单独的似然校准网络。与连续高斯扩散不同，这里没有连续高斯转移密度需要网络输出均值和方差；类别分布的 KL 在 $x_0$-参数化下直接化为掩码位置交叉熵。需要强调，这说的是“构造 ELBO 不需要额外网络”，不是 NELBO 等于精确负对数似然：它是理想连续时间反向过程的变分上界，实际有限步采样器对应的分布仍需另行分析。

### D3PM 的一般转移核与 SEDD 的比率目标

D3PM 的离散 ELBO 对任意 $Q_k$ 仍成立，只是后验 $q(x_{t_{k-1}}\mid x_t,x_0)$ 由 Bayes 公式 $q(x_{t_{k-1}}\mid x_t,x_0)\propto q(x_t\mid x_{t_{k-1}})q(x_{t_{k-1}}\mid x_0)$ 计算，模型用 $\sum_{\tilde x_0}q(x_{t_{k-1}}\mid x_t,\tilde x_0)p_\theta(\tilde x_0\mid x_t)$ 或直接输出后验类别分布。对均匀核，后验关于 $x_{t-1}=x_0$、$x_{t-1}=x_t$ 与“其他 token”只有三类值，KL 可在 $O(K)$ 内算完；对稠密或离散化高斯核，后验可能涉及所有词表对，朴素计算为 $O(K^2)$。吸收核的特别之处是后验只有“回到 $x_0$”与“保持掩码”两种可能，这正是上一节 KL 化简为交叉熵的原因。实际实现常对 $p_\theta(x_0\mid x_t)$ 额外加交叉熵辅助项来稳定优化；这属于参数化与优化选择，不改变 ELBO 的合法性。

吸收核的比率在非掩码 token 之间常为 0 或 1，不适合作直接的比率回归；SEDD 因此主要在均匀核等满支撑核上定义并学习“具体分数”。以下取非对角对称的 $Q_t$，对 $y\neq x_t$ 定义

$$
s_t(x_t)_y=\frac{p_t(y)}{p_t(x_t)}.
$$

时间反演过程从当前 $x_t$ 跳到 $y$ 的速率为 $Q_t(x_t,y)s_t(x_t)_y$，要学的是这些正比率。对固定 $x_t$，真实比率 $s$ 与估计 $\hat s$ 的 score entropy 取逐项广义 KL 的形式：

$$
H_{x_t}(s,\hat s)=\sum_{y\neq x_t}Q_t(x_t,y)\left[s_t(x_t)_y\log\frac{s_t(x_t)_y}{\hat s_\theta(x_t)_y}-s_t(x_t)_y+\hat s_\theta(x_t)_y\right]\ge0,
$$

等号当且仅当所有 $y\neq x_t$ 上 $\hat s_\theta(x_t)_y=s_t(x_t)_y$。对 $\theta$ 而言，只有 $-\sum_y Q_t(x_t,y)s_y\log\hat s_y+\sum_y Q_t(x_t,y)\hat s_y$ 依赖参数。对 $x_t$ 取边缘期望后，直接计算需要未知的 $p_t$；但利用 Bayes 与后验期望恒等式

$$
\mathbb E_{x_0\mid x_t}\left[\frac{q_t(y\mid x_0)}{q_t(x_t\mid x_0)}\right]=\frac{\sum_{x_0}p_0(x_0)q_t(y\mid x_0)}{p_t(x_t)}=\frac{p_t(y)}{p_t(x_t)}=s_t(x_t)_y,
$$

可把模型相关部分写成只涉及前向抽样 $(x_0,x_t)$ 的形式：

$$
\mathcal L_{\mathrm{DSE}}(\theta)=\mathbb E_{t}\mathbb E_{x_0\sim p_0}\mathbb E_{x_t\sim q_t(\cdot\mid x_0)}\left[\sum_{y\neq x_t}Q_t(x_t,y)\left(\hat s_\theta(x_t)_y-\frac{q_t(y\mid x_0)}{q_t(x_t\mid x_0)}\log\hat s_\theta(x_t)_y\right)\right].
$$

这就是 denoising score entropy 的模型相关部分，它对 $\theta$ 的梯度无偏。常数项含 $s\log s$，不能直接用边缘样本写出；用条件比率 $R=q_t(y\mid x_0)/q_t(x_t\mid x_0)$ 的 $R\log R$ 期望替代时，由 $u\mapsto u\log u$ 的凸性与 Jensen 不等式得到原 score entropy 的一个上界，且间隙只依赖数据与前向过程、不依赖 $\theta$。因此优化该代理目标的不动点仍是真实比率，但损失数值含有不可约间隙，不能把 $\mathcal L_{\mathrm{DSE}}$ 直接当成归一化的负对数似然。

方差来源与控制手段可从此式读出。第一，分母 $q_t(x_t\mid x_0)$ 要求前向条件密度在所用 $t$ 上为正；均匀核对 $0<t<1$ 满支撑，比率是 $(1-\alpha_t)/(K\alpha_t)$、$K\alpha_t/(1-\alpha_t)$ 与 $1$ 等少量取值，计算便宜；吸收核则出现大量零比率与无穷斜率，不适合朴素比率回归。第二，时间端点附近这些比率会取极端值，且不同 $t$ 的 $Q_t$ 尺度不同，所以实现中需要对时间采样分布做重要性重加权或截断，避免少数样本贡献巨幅梯度。第三，模型通常输出词表 logits 并用 $\hat s_\theta(x)_y=\exp(f_\theta(x)_y-f_\theta(x)_x)$ 之类的对数比率参数化，保证正性、对角比率为 1，并在对数域计算；但这只解决数值稳定性，不消除时间端点与核支撑带来的统计方差。SEDD 的贡献在于把“学习归一化分布”换成“学习相对比率”，并由前向速率加权控制每项量级；它并不声称 score entropy 恒等于似然。

## 算法、参数化与复杂度

把推导落到训练循环，核心是采样 $t$、构造 $x_t$、计算权重并在掩码位置取交叉熵。以下伪代码给出单目标 Rao-Blackwell 版本；它也说明参数与权重各自出现的位置。

```text
算法 1  掩码扩散的 Rao-Blackwell 训练步（单条序列）
输入: 干净序列 x0 ∈ V^L, 去噪网络 f_θ, 日程 α_t, 长度 L
输出: 对 L_NELBO 的无偏梯度估计

1  t ~ Uniform(0, 1)
2  r ← 1 − α_t                  # 掩码率 r_t
3  i ~ Uniform({1, ..., L})     # 目标位置
4  for j = 1..L:
5      if j == i: x_t[j] ← [MASK]
6      else: x_t[j] ← [MASK] with prob r, else x0[j]
7  ℓ ← −log softmax(f_θ(x_t)[i])[x0[i]]
8  w ← L · (−α'_t)              # 线性日程 α_t = 1−t 时 w = L
9  return w · ℓ
```

第 8 行的 $-\alpha_t'$ 必须为正；使用线性日程时它等于 1，权重就是序列长度 $L$。另一种等价实现是一次采样整张掩码，并计算 $-\alpha_t'/r_t$ 乘以每个掩码位置的损失；期望相同，但没有对目标位置做 Rao-Blackwell 化，在 $r_t$ 很小时方差更大。实践中也会把多个目标位置放在同一前向里以摊薄计算。

参数化方面，三类方法只训练一个网络，但输出语义不同。MDLM/D3PM 训练 $p_\theta(x_0\mid x_t)$：网络在掩码位置输出 $K$ 维 logits，未掩码位置直接复制或屏蔽其损失；模型可以接收时间特征（如通过自适应归一化注入）或不显式接收 $t$，但反向核的推导始终以 $t$ 为条件。D3PM 还可直接输出后验 $p_\theta(x_{t-1}\mid x_t)$，或保持 $x_0$-参数化并用真实后验核混合；后者在结构化核上往往更省计算。SEDD 训练比率 $\hat s_\theta(x_t)_y$，常用 logits 差值参数化 $\hat s_\theta(x_t)_y=\exp(f_\theta(x_t)_y-f_\theta(x_t)_{x_t})$；它不要求 $\sum_y\hat s(x_t)_y=1$，因为目标是相对比率。三类实现都用 log-softmax/logsumexp 计算 $\log\hat s$ 与交叉熵，并在 $t=0,1$ 端点做数值截断，或依赖 RB 形式避开 $r_t=0$。

复杂度按训练一步估计（不含采样）。设批大小为 $B$、序列长度 $L$、隐藏维 $d$、词表大小 $K$。

- MDLM 与 SEDD：每个样本一次双向 Transformer 前向与反向。标准全注意力下时间为 $O(BL^2d+BLdK)$（注意力加输出头），空间为 $O(BL^2+BLd)$；时间积分的采样次数固定为常数，与离散时间步数无关。SEDD 额外对词表 $K$ 求和，已包含在 $O(BLK)$ 中；均匀核的条件比率可 $O(K)$ 逐位置计算。
- D3PM：需要为 $T$ 个离散时间步准备 $Q_k$ 与 $\bar Q_k$。稠密矩阵实现下，预计算 $\bar Q_k$ 为 $O(TK^3)$ 时间与 $O(TK^2)$ 空间；利用均匀/吸收核的结构可降到解析形式或 $O(TK)$。计算一个时间步的后验 KL，吸收/均匀闭式情形约 $O(BLK)$，稠密后验可达 $O(BLK^2)$；若每个样本只采样一个 $t$ 计算该项，前向次数与 MDLM 同阶，但预计算和存储不可忽略。
- 内存与数值：MDLM/SEDD 的主要内存是注意力矩阵；D3PM 的额外内存是转移矩阵与后验。三者都应使用稳定的对数域计算；MDLM 的 $1/r_t$ 形式在 $r_t\to0$ 时需要 RB 化或显式截断，SEDD 在 $t\to0,1$ 时需要控制比率与 $Q_t$ 的尺度。

## 手算示例

考虑一个完全自定的小例子，用于核对权重与 Rao-Blackwell 化的数值，而不是报告任何论文结果。令 $\mathcal V=\{\mathrm A,\mathrm B\}$、$L=2$、$x_0=(\mathrm A,\mathrm B)$，使用线性日程 $\alpha_t=1-t$，因此 $r_t=t$、$-\alpha_t'=1$、$w_t=1/t$。构造一个忽略时间、只看当前掩码上下文的去噪器：

- 位置 1 的真实 token 为 A；若位置 2 未掩码，$p_\theta(\mathrm A\mid\mathtt m,\mathrm B)=0.8$；若位置 2 被掩码，$p_\theta(\mathrm A\mid\mathtt m,\mathtt m)=0.6$。
- 位置 2 的真实 token 为 B；若位置 1 未掩码，$p_\theta(\mathrm B\mid\mathrm A,\mathtt m)=0.9$；若位置 1 被掩码，$p_\theta(\mathrm B\mid\mathtt m,\mathtt m)=0.7$。

记自然对数交叉熵：$\ell_1^u=-\ln0.8=0.22314$、$\ell_1^m=-\ln0.6=0.51083$、$\ell_2^u=-\ln0.9=0.10536$、$\ell_2^m=-\ln0.7=0.35667$。在 RB 形式中，对每个目标位置，另一个位置以概率 $r$ 被掩码，因此单条序列的 NELBO 被积函数为

$$
g(r)=(1-r)(\ell_1^u+\ell_2^u)+r(\ell_1^m+\ell_2^m)=0.32850+0.53900\,r,
$$

其中 $r=t$。对 $r$ 从 0 到 1 积分得 $\mathcal L_{\mathrm{NELBO}}=0.32850+0.26950=0.59800$ nats，即每个 token $0.29900$ nats。若不除以 $r$，同一掩码率下的被积函数变为

$$
h(r)=\mathbb E_m\left[\sum_{i:m_i=1}\ell_i\right]=r\,g(r)=0.32850\,r+0.53900\,r^2,
$$

其积分为 $0.16425+0.17967=0.34392$ nats。两个值不可直接比较，因为它们对应不同目标；关键在于内部权重不同：$g$ 的积分给出 $0.5(\ell^u+\ell^m)$，低噪声与高噪声上下文各占一半，而 $h$ 的积分给出 $\frac16\ell^u+\frac13\ell^m$，比例为 1:2。

| 掩码率 $r$（线性日程下 $r=t$） | 保留率 $\alpha_t$ | NELBO 被积函数 $g(r)$ | 去掉 $1/r$ 后的 $h(r)$ |
|---|---|---|---|
| 0.25 | 0.75 | 0.46325 | 0.11581 |
| 0.50 | 0.50 | 0.59800 | 0.29900 |
| 0.75 | 0.25 | 0.73275 | 0.54956 |
| 积分（0 到 1） | — | 0.59800 | 0.34392 |

逐行复核：$r=0.25$ 时 $g=0.32850+0.13475=0.46325$，且 $h=0.25\times0.46325=0.11581$，倍数正是 $1/r=4$；$r=0.50$ 时 $g=0.59800$、$h=0.29900$。表中 $g$ 的积分也等于 $0.5\times(0.32850+0.86750)=0.59800$。

这个 $L=2$ 的构造有一个容易忽略的巧合：因为只有一位上下文，损失关于掩码指示是线性的，固定 $r_0=0.5$ 的 MLM 期望损失（按 token 平均）恰好也是 $0.29900$ nats，与 NELBO 相同。一般地，$L$ 个位置时损失关于掩码指示是多线性多项式，期望是 $r$ 的至多 $L-1$ 次多项式；只要 $L\ge3$，更高次项会使积分与单点取值不同。若某位置的期望交叉熵写成 $c_0+c_1r+c_2r^2$，NELBO 积分是 $c_0+c_1/2+c_2/3$，固定 $r=1/2$ 是 $c_0+c_1/2+c_2/4$，差 $c_2/12$；这个例子既验证表中积分，也给出固定率 MLM 与扩散目标差异的最小代数形式。

最后给出一个权重直觉：在 $r=0.25$ 处，若某目标位置被掩码且模型给出 $p=0.8$，带权形式的贡献是 $(1/r)(-\ln0.8)=4\times0.22314=0.89257$；在 $r=0.75$ 处同样 $p=0.8$ 的贡献约为 $1.333\times0.22314=0.29752$。低噪声处单个被掩码 token 的权重大，但出现概率小；两者乘积 $r\times(1/r)$ 保持为常数 1，这正是权重归一化的体现。

## 变体与比较

下表先按目标与似然性质比较四类常见做法，再按 D3PM 的三类核比较前向设计。表中不重复推导，只列决策相关的差异。

| 方法 | 噪声级与时间 | 训练目标 | 似然性质 | 主要计算与数值关注点 |
|---|---|---|---|---|
| 固定掩码率 MLM | 单一 $r_0$ | 掩码位置交叉熵均值 | 一般不是 $p(x_0)$ 的 ELBO | 无 $1/r$ 权重；不覆盖全噪声区间；适合表示学习或条件预测 |
| D3PM | 离散 $T$ 步，一般 $Q_k$ | 重构加逐级 KL | 离散 ELBO | 需计算后验；稠密核 $O(K^2)$ 或更贵；可加辅助交叉熵 |
| MDLM | 连续 $t$，吸收掩码 | 加权掩码交叉熵（连续 NELBO） | ELBO（理想连续时间反向过程） | $1/r_t$ 方差，RB 化去除；实现需处理时间端点 |
| SEDD | 连续 $t$，CTMC，均匀核为主 | score entropy / 比率回归 | 比率目标；损失本身不是归一化 NLL 上界 | 时间端点比率极端；需时间重加权/截断；对核支撑敏感 |

| 前向核 | 状态空间与转移 | 端点与平稳行为 | 后验与训练特点 | 适用与局限 |
|---|---|---|---|---|
| 均匀 | $\mathcal V$；$Q^{(\mathrm{unif})}_{ij}=1/K$，$Q_k=\alpha_k I+(1-\alpha_k)Q^{(\mathrm{unif})}$ | 平稳分布均匀；$t=1$ 不退化到全掩码 | 后验只有三类值，KL 可闭式；需处理或学习终点先验 | 满支撑，适合 SEDD 比率估计；高噪声时上下文信息几乎消失，终点先验非确定 |
| 吸收/掩码 | $\mathcal V\cup\{\mathtt m\}$；实 token 以概率 1 转 $\mathtt m$，$\mathtt m$ 吸收 | $t=1$ 为全掩码；平稳分布退化为 $\mathtt m$ | 后验仅“回到 $x_0$”或“保持掩码”，KL 化为交叉熵；无显式似然网络 | 语言建模常用，端点干净、与 MLM 联系直接；固定率训练与多级采样会失配，需权重与时间处理 |
| 离散化高斯 | $\mathcal V$；$Q^{(G)}_{ij}\propto\exp\left(-(\mu_j-\sqrt{1-\beta}\mu_i)^2/(2\beta)\right)$ | 一般无闭式累积矩阵；平稳分布一般不均匀 | 后验稠密，需矩阵累积或近似；$x_0$-参数化代价高 | 适合有序或数值化 token；文本词表缺乏天然顺序，且离散化与参数敏感 |

选择哪种目标取决于前向核与下游需求，而不是哪个损失“理论上更高级”。吸收掩码核把终点定为全掩码，使端点先验无需学习、后验稀疏，这正是 MDLM 能把 ELBO 化成掩码交叉熵并扩展到较大规模的结构原因，[LLaDA](source:llada-2025)（预印本）报告了约 8B 参数规模的从零训练；[D3PM](source:d3pm-2021)（ICML 2021，同行评议）的价值在于把均匀、吸收与离散化高斯核放进同一个转移矩阵和离散 ELBO 框架，并说明 $x_0$-参数化为何能把 KL 变成可训练的分类损失。SEDD（[Lou、Meng、Ermon, 2024](source:sedd-2024)，ICML 2024 Oral，同行评议）选择满支撑比率路径，换取尺度不变的目标与统一的连续时间建模，但时间端点与核支撑带来的方差需要额外处理。

训练目标还可以与块结构结合：[块扩散](source:bd3lm-2025)（ICLR 2025 Oral，同行评议）把序列分成块，块间保留因果结构、块内使用类似掩码扩散的 NELBO，目标随之变成块条件目标的组合；这既不是纯 MLM 也不是单一全局掩码目标，块大小与块内日程会同时改变目标与采样延迟。最后，目标比较必须固定评估口径：NELBO、score entropy 与固定率 MLM 的数值没有共同归一化常数，不能直接比较大小；即使同一目标，不同时间采样分布与估计器也会改变训练方差和收敛点。衡量方法优劣应同时报告目标、参数化、日程、采样步数与算力预算。

## 误区、反例与失效条件

**误区一：固定掩码率 MLM 只是扩散目标的一个等价缩放。** 固定率是 $r$ 上的一点，NELBO 是积分；$c_2/12$ 项说明即使只差一个二次项也不等价。更直接地，固定率目标没有终点全掩码先验项，也没有跨噪声水平的一致性约束，训练出的模型在全掩码头输入上可能完全未定义或分布外，无法直接用于从全掩码开始的逐步去噪。

**误区二：时间权重可以通过全局常数吸收。** 带权目标与不带权目标的被积函数分别是 $g(r)$ 与 $r\,g(r)$，积分后每个噪声水平的相对权重从均匀变成正比于 $r$。若只把整个损失乘以一个常数，最优解不变；而改变每个 $r$ 的相对权重会改变最优解，两者不能混为一谈。Rao-Blackwell 化去掉 $1/r$ 也不是把权重乘以常数，而是对目标位置的条件期望做了精确求和。

**误区三：NELBO 更低就说明生成质量更好。** 至少有三层原因。(i) NELBO 用前向过程采样的 $x_t\sim q_t(\cdot\mid x_0)$ 做 teacher forcing，而生成时模型把自己的反向样本继续喂给自己，存在训练—推理分布偏移，误差会沿反向轨迹累积。(ii) NELBO 对应理想连续时间反向过程；有限步离散化、步数预算、重掩码策略与温度都不在目标中，实际采样分布与理想分布不同。(iii) 不同目标及其估计器没有共同的归一化常数，score entropy、辅助交叉熵与 NELBO 的数值不能直接横向比较。一个直接现象是：同一训练好的模型只改变采样步数或重掩码策略，训练目标完全不变，生成结果却可能显著变化；因此应同时报告似然指标与生成任务指标，并在相同算力与步数下比较。

**误区四：任意 D3PM 核都能直接套用 MDLM 的掩码交叉熵。** MDLM 的推导依赖 $q(x_1\mid x_0)=\delta_{\mathtt m^L}$ 与掩码吸收性：终点先验是确定的全掩码，后验只有“回到 $x_0$”或“保持掩码”两种，KL 才化为掩码交叉熵。均匀核在 $t=1$ 不退化到全掩码，需要处理终端 KL 或学习端点先验；离散化高斯核的后验是稠密的。若硬把全掩码先验套在均匀核上，实际定义的是另一个生成过程。

**误区五：SEDD 的比率估计等价于归一化概率或精确似然。** 比率 $p_t(y)/p_t(x)$ 只确定相对分布；把所有 $\hat s$ 同乘一个常数，比率相关目标不变，但归一化分布变了。score entropy 是比率之间的广义 KL，denoising 代理还含有与 $\theta$ 无关的 Jensen 间隙；要报告序列似然，还需要额外的归一化、积分或校准步骤。因此不能把 $\mathcal L_{\mathrm{DSE}}$ 的数值直接当作 NLL 与 NELBO 比较，也不能声称“比率拟合好”自动等于“概率分布校准好”。

**失效条件与边界：**

- 日程不满足 $\alpha_0=1$、$\alpha_1=0$ 或非单调时，权重与端点分解不再成立；$r_t=0$ 处带权损失未定义，程序必须先截断或改用 RB 形式，截断会引入偏差。
- 模型在真实 token 上概率为零（输出层或标签处理错误）会让交叉熵与 KL 无穷大；必须使用满支撑 softmax 并避免 $\log0$。
- SEDD 的比率在 $q_t(x_t\mid x_0)=0$ 或时间端点处无定义；吸收核的大量零转移使朴素比率损失退化；非对称核按错误方向加权会得到错误目标。
- D3PM 稠密核的累积矩阵与后验在高 $K$ 下代价高，且 $\bar Q_k$ 的数值误差会随步数累积；结构化核或解析形式是可行性条件，不只是工程偏好。
- 上述目标都是对理想连续时间反向过程的界；有限步采样、块因果结构、KV/状态复用改变的是实际生成分布；跨论文比较还要注意数据、模型规模与评测协议不同。

## 前沿与开放问题

2024 年以来的目标研究大致沿三条路线推进，以下明确标注发表状态，避免把预印本或技术报告的单次结果当作普遍规律。

- 简化目标与规模化。MDLM（[Sahoo 等, 2024](source:mdlm-2024)，NeurIPS 2024，同行评议）把吸收掩码扩散的 NELBO 化为加权掩码交叉熵并给出 Rao-Blackwell 化形式，同时报告了无需显式似然网络即可训练的结果。LLaDA（[Nie 等, 2025](source:llada-2025)，预印本）将掩码扩散从零训练扩展到约 8B 参数规模，说明该目标在较大模型与数据规模上可行；但预印本阶段的评测口径、算力对齐与可复现性仍在讨论。
- 比率估计与方差。SEDD（[Lou、Meng、Ermon, 2024](source:sedd-2024)，ICML 2024 Oral，同行评议）提出 score entropy 与 denoising 比率目标，使离散扩散可以围绕数据分布的比率学习并导出似然估计；开放问题包括相同算力下比率目标与掩码交叉熵谁更优、时间端点方差的系统控制，以及 Jensen 间隙对似然评估的影响。
- 块结构与并行目标。块扩散（[Arriola 等, 2025](source:bd3lm-2025)，ICLR 2025 Oral，同行评议）把块间自回归与块内扩散结合，并重新推导块条件目标；Mercury（[Inception Labs 等, 2025](source:mercury-2025)，技术报告/预印本）面向低延迟并行去噪，展示扩散式目标的系统潜力。开放问题包括块大小、块内日程与块间因果条件如何联合设计，以及训练目标如何与采样器协同。

更一般的开放问题集中在三点：(i) 能否为有限步采样器构造直接可优化的变分目标，而不是只优化理想连续时间过程的上界；(ii) 如何在时间日程、核选择与估计器之间做方差—偏差—算力的联合分配，得到比 Rao-Blackwell 或时间重加权更紧的界；(iii) 在固定训练与推理算力下，系统比较掩码、均匀与比率等目标族的似然、生成质量与缩放行为。本单元只覆盖目标与界；并行采样器、重掩码与块扩散算法见 [并行解码、重掩码与块扩散](unit:core.arch.diffusion.parallel)，规模化与服务系统见 [规模化、系统与开放问题](unit:core.arch.diffusion.scaling)。

## 自测与面试追问

以下 5 题用于自测，覆盖概念、推导计算、核与比率、实验判断；不是企业真题。

1. **概念。** 为什么固定掩码率 MLM 目标一般不是 $p(x_0)$ 的似然下界？掩码扩散目标补上了什么？  
   **答案要点：** MLM 只在单一 $r_0$ 上计算条件交叉熵，相当于用随机掩码做去噪，不包含对 $x_0$ 的完整生成分解；单步 ELBO 还需要终端先验 KL 项，多步则需要各时间步的 KL 求和。掩码扩散通过 $0\to1$ 的多噪声级分解，把所有时间步的重构/KL 汇总并加上终端全掩码先验（吸收核下终端 KL 为零），得到 $-\log p_\theta(x_0)$ 的上界；连续时间下权重为 $-\alpha_t'/(1-\alpha_t)$。只说“加了噪声”不够，必须指出积分与权重归一化。

2. **推导与计算。** 对吸收掩码核，写出 $q(x_{t_{k-1}}=x_0\mid x_{t_k}=\mathtt m,x_0)$；在 $x_0$-参数化下说明为何 KL 化为 $a_k(-\log p_\theta(x_0\mid x_{t_k}))$。若 $\alpha_t=1-t$ 且某位置的平均 CE 关于 $r$ 可写为 $c_0+c_1r+c_2r^2$，比较 NELBO 与固定 $r=1/2$ 的 MLM。  
   **答案要点：** $a_k=(\alpha_{t_{k-1}}-\alpha_{t_k})/(1-\alpha_{t_k})$，$1-a_k=(1-\alpha_{t_{k-1}})/(1-\alpha_{t_k})$。$x_0$-参数化下，模型给每个候选 token $\tilde x_0$ 概率 $a_kp_\theta(\tilde x_0\mid x_{t_k})$、给掩码态 $1-a_k$；与真实后验相除后掩码态项抵消，只剩 $a_k\log(a_k/(a_kp_\theta(x_0\mid x_{t_k})))=a_k(-\log p_\theta)$。乘以位置被掩码的概率 $1-\alpha_{t_k}$ 得 $(\alpha_{t_{k-1}}-\alpha_{t_k})(-\log p_\theta)$。连续极限下 NELBO 对 $r$ 均匀积分：$c_0+c_1/2+c_2/3$；固定 $r=1/2$ 为 $c_0+c_1/2+c_2/4$；差 $c_2/12$。

3. **方差与 Rao-Blackwell。** Rao-Blackwell 化消掉了哪个随机变量？为什么它能去掉 $1/r$ 权重？带权形式在什么时候方差出问题？  
   **答案要点：** 消掉目标位置自身的掩码指示 $m_i$，对 $m_i\sim\mathrm{Bern}(r)$ 取条件期望：$(1/r)\mathbb E[m_i\ell_i]=\ell_i(m_i=1,m_{-i})$。因此 RB 形式中目标位置固定为掩码，权重变为 $-\alpha_t'$，不再有 $1/r$；$r\to0$ 时带权估计量的二阶矩含 $\int_0^1\mathbb E[\ell_i^2]\,dr/r$（因为 $\mathbb E[m_i]=r$），对数发散，有限样本中会出现偶发大权重；RB 形式在损失有界时二阶矩有限。其余上下文位置仍需按 $r$ 采样，并非所有随机性都消失。

4. **核与比率。** 为什么 MDLM 选吸收掩码核，而 SEDD 的朴素比率目标更适合均匀核？吸收核的比率会出现什么问题？  
   **答案要点：** 吸收核在 $t=1$ 退化到确定的均匀全掩码先验，后验只有“回到 $x_0$”与“保持掩码”两种，KL 化成掩码位置交叉熵，适合似然界与语言建模；均匀核终点仍有随机性，需要学习或设计端点先验，但非对角转移对所有 $y\neq x$ 都有正概率，条件比率 $q_t(y\mid x_0)/q_t(x_t\mid x_0)$ 在 $0<t<1$ 有定义且取值简单，适合 score entropy/比率回归。吸收核下对非掩码 token 的 $y$，前向条件概率大量为 0，或导致比率为 0/无穷，时间端点也退化，朴素比率损失无法稳定定义，因此需要换核或修改目标。

5. **实验判断。** 某团队报告新扩散模型的 NELBO 比基线低 0.1 nat/token，但少样本生成准确率更差。给出两种解释并设计一个判别实验。  
   **答案要点：** (i) NELBO 用前向 $q_t(\cdot\mid x_0)$ 的掩码序列做 teacher forcing，而采样器从模型自身反向样本逐步生成，存在训练—推理分布偏移；(ii) NELBO 对应理想连续时间反向过程，实际有限步采样、重掩码与步数预算造成的误差不进入目标，或两条路线使用不同日程导致噪声水平权重不可比。判别实验：固定数据、模型规模与算力，在相同采样器与步数扫描下同时测 NELBO 与生成指标；也可固定模型只改变采样步数或重掩码策略，若 NELBO 不变而生成显著变化，则差距来自采样器或目标—采样器失配；同时报告不同日程下的加权噪声级损失以定位问题区间。不同目标的绝对值不能直接比较，需用相同归一化与评估协议。

## 参考资料与覆盖检查

权威来源（均来自知识数据已登记来源，并标注类型）：

1. [Structured Denoising Diffusion Models in Discrete State-Spaces（Austin 等, 2021）](source:d3pm-2021) — ICML 2021，同行评议；离散转移矩阵、均匀/吸收/离散高斯核与离散 ELBO。
2. [Simple and Effective Masked Diffusion Language Models（Sahoo 等, 2024）](source:mdlm-2024) — NeurIPS 2024，同行评议；掩码扩散的连续时间 NELBO、简化目标与 Rao-Blackwell 化。
3. [Discrete Diffusion Modeling by Estimating the Ratios of the Data Distribution（Lou、Meng、Ermon, 2024）](source:sedd-2024) — ICML 2024 Oral，同行评议；score entropy 与比率估计。
4. [Large Language Diffusion Models（Nie 等, 2025）](source:llada-2025) — 2025 预印本；掩码扩散从零训练至约 8B 量级的规模化实验。
5. [Block Diffusion: Interpolating Between Autoregressive and Diffusion Language Models（Arriola 等, 2025）](source:bd3lm-2025) — ICLR 2025 Oral，同行评议；块扩散目标与自回归/扩散插值。

覆盖检查：本单元覆盖的知识数据要点为——(1) 固定掩码率 MLM 与多噪声级扩散目标的区别，以及 $w_t=-\alpha_t'/(1-\alpha_t)$ 的时间加权必要性（含去掉权重的反例与方差分析）；(2) MDLM 连续时间 NELBO、Rao-Blackwell 化与无需显式似然网络的结构；(3) D3PM 转移矩阵对均匀、吸收与离散化高斯核的统一表示及后验/KL 比较；(4) SEDD 的 score entropy/比率估计、条件比率恒等式与方差控制；(5) 训练目标、似然界与样本质量之间的区别。

边界与相邻单元：单元 1 侧重前向掩码过程、任意时刻边缘分布与时间离散化的一般 KL 分解，本单元从该分解出发，着重连续时间极限、目标权重、参数化和比率估计；采样器、重掩码、块扩散解码与推理吞吐属于 [并行解码、重掩码与块扩散](unit:core.arch.diffusion.parallel)；模型/数据/去噪步数缩放与服务系统属于 [规模化、系统与开放问题](unit:core.arch.diffusion.scaling)。本单元不推导连续 DDPM 的高斯闭式，也不把预印本或技术报告的单次最佳结果写成普遍规律。
