---
uid: core.rl.policy-gradient.gae
kind: unit
title: GAE 与偏差-方差权衡
description: 从 TD 误差的指数加权推导 GAE(γ,λ)，量化 λ 在自举偏差与采样方差之间的权衡，并掌握终止与截断自举、优势归一化及长序列 LLM 强化学习的实现边界。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

策略梯度把一次更新写成“对数概率梯度乘以优势”的期望：$\nabla_\theta J(\theta)=\mathbb{E}\big[\sum_t \nabla_\theta\log\pi_\theta(a_t\mid s_t)\,\hat A_t\big]$。算法能否稳定前进，很大程度上取决于权重 $\hat A_t$ 的质量。最直接的做法是用蒙特卡洛回报构造 $G_t-V(s_t)$：它不需要对未来的价值做自举，但要对一条随机轨迹的奖励求和，方差随回合长度与奖励随机性迅速增大，稀疏奖励下尤其严重。另一个极端是单步时序差分残差 $\delta_t^V=r_t+\gamma V(s_{t+1})-V(s_t)$：只依赖一步转移和一次自举，方差小、可在线计算，却把信用分配大量押在近似价值函数 $V$ 上；$V$ 一旦失准，更新方向会被系统性扭曲。

现实系统既不想承受蒙特卡洛回报的高方差，也不敢完全相信尚未训练好的 critic，于是需要一个可以连续调节的估计器。广义优势估计（generalized advantage estimation，GAE）给出的答案是对多步 TD 误差做几何加权：

$$
\hat A_t^{\mathrm{GAE}(\gamma,\lambda)}=\sum_{l=0}^{\infty}(\gamma\lambda)^l\delta_{t+l}^V .
$$

参数 $\lambda\in[0,1]$ 从“几乎只看一步 TD 残差”平滑移动到“看完整采样回报”，使实践者能按 critic 质量、采样预算和回合长度选择折中点。GAE 已成为 PPO 等 actor-critic 方法的常见配置，也是多数 LLM 强化学习人类反馈流程（RLHF）中默认的优势计算方式；在这些系统里 $\gamma$ 常取 $0.99$ 或 $1.0$，$\lambda$ 常取 $0.95$–$0.97$。本单元不重推策略梯度定理，而聚焦优势估计器本身：它如何定义、为何等价于多步估计的混合、$\lambda$ 究竟改变了什么，以及终止与截断处理为何会决定长序列训练是否稳定。

学完本单元，你应能：

- 写出 GAE 的级数定义、$k$ 步混合定义和反向递推，并说明三者等价的条件；
- 推出 $\lambda=0$、$\lambda=1$ 两个端点以及 $\gamma$、$\lambda$ 各自控制的量；
- 用偏差-方差分解解释 $\lambda$ 的取值，并估算有效信用分配时域 $1/(1-\gamma\lambda)$；
- 在含真实终止与时间上限截断的轨迹上写出正确的自举掩码和 $O(T)$ 算法；
- 分析优势标准化、裁剪和 critic 质量对长序列 LLM 策略梯度的影响。

## 先修与直觉

阅读本单元前，应掌握 [REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce) 中的对数导数技巧与基线结论，以及 [Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic) 中 actor 与 critic 的分工；数学上只需要 [微积分](topic:fnd.math.calculus) 中的级数与期望运算，强化学习背景可参考 [强化学习基础](topic:core.rl.foundations)。这些概念共同属于 [策略梯度与 Actor-Critic](topic:core.rl.policy-gradient) 主题。

不依赖公式的直觉是：把 $\delta_t^V$ 看成一次“单步惊讶”——实际拿到奖励 $r_t$，加上对下一状态价值的折扣估计，再减去当前状态的估计；若 $V$ 准确且数据来自当前策略，这种惊讶在条件平均下正好等于动作优势。GAE 则把从时刻 $t$ 开始的这一串惊讶按 $(\gamma\lambda)^l$ 逐项向后加权求和：越近的惊讶权重越大，越远的惊讶按几何速度衰减。$\lambda$ 小，估计几乎只信下一状态的价值估计，像“短视的局部修正”；$\lambda$ 大，允许更远的采样奖励参与，像“更相信实际走出来的未来”。

这个直觉有两个适用边界。第一，它假设 $V$ 至少大致可信；若 critic 系统性高估或低估状态，几何加权只会把这种误差按不同权重摊进优势。第二，它假设数据由当前策略采样；若轨迹来自旧策略，$\delta_t$ 的条件期望不再等于当前策略的优势，需要重要性采样或信任域裁剪修正（见 [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance)）。此外要牢记：$\gamma$ 定义带折扣的目标与回报，$\lambda$ 只是在给定 $\gamma$ 下改变优势估计器的平滑程度，二者不可混为一谈。

## 严格定义、符号与假设

考虑折扣马尔可夫决策过程：状态 $s_t$、动作 $a_t$、奖励 $r_t=r(s_t,a_t,s_{t+1})$、转移概率 $P(s_{t+1}\mid s_t,a_t)$、折扣因子 $\gamma\in[0,1]$，策略为 $\pi_\theta(a\mid s)$。固定策略 $\pi$ 时，定义真实状态价值、动作价值和优势：

$$
Q^{\pi,\gamma}(s,a)=\mathbb{E}_{\pi}\!\left[\sum_{l=0}^{\infty}\gamma^l r_{t+l}\,\middle|\,s_t=s,a_t=a\right],\qquad
V^{\pi,\gamma}(s)=\mathbb{E}_{a\sim\pi(\cdot\mid s)}\!\left[Q^{\pi,\gamma}(s,a)\right],
$$

$$
A^{\pi,\gamma}(s,a)=Q^{\pi,\gamma}(s,a)-V^{\pi,\gamma}(s).
$$

设 $V$ 是一个参数化 critic 给出的近似状态价值函数（严格写作 $V_\phi$ 时省略下标）。对一条轨迹，$G_t=\sum_{l=0}^{\infty}\gamma^l r_{t+l}$ 为从 $t$ 出发的折扣回报；无限和收敛要求 $\gamma<1$ 且有界奖励，或回合有限并在终止状态截断。定义 TD 残差与 $k$ 步优势估计：

$$
\delta_t^V=r_t+\gamma V(s_{t+1})-V(s_t),
$$

$$
A_t^{(k)}=\sum_{l=0}^{k-1}\gamma^l\delta_{t+l}^V .
$$

**定义 1（广义优势估计）** 给定 $\lambda\in[0,1]$，GAE 定义为

$$
\hat A_t^{\mathrm{GAE}(\gamma,\lambda)}=\sum_{l=0}^{\infty}(\gamma\lambda)^l\delta_{t+l}^V,
$$

在有限轨迹上求和截断至回合结束；若存在终止状态，则终止后的 $\delta$ 不再计入。

| 符号 | 含义 | 取值或备注 |
| --- | --- | --- |
| $s_t,a_t,r_t$ | $t$ 时刻状态、动作、奖励 | 奖励有界是实现有限方差假设的常用条件 |
| $\gamma$ | 折扣因子 | $[0,1]$；定义目标与回报，不只是估计器参数 |
| $\lambda$ | GAE 平滑参数 | $[0,1]$；只改变优势估计，不改变真实目标 |
| $V(s)$ | critic 的近似状态价值 | 可与真实 $V^{\pi,\gamma}(s)$ 有误差 |
| $V^{\pi,\gamma}(s)$ | 策略 $\pi$ 下的真实状态价值 | 比较偏差时的基准 |
| $Q^{\pi,\gamma}(s,a)$ | 策略 $\pi$ 下的真实动作价值 | 依赖动作 |
| $A^{\pi,\gamma}(s,a)$ | 真实优势 | $Q^{\pi,\gamma}-V^{\pi,\gamma}$ |
| $G_t$ | 从 $t$ 出发的折扣回报 | 蒙特卡洛目标 |
| $\delta_t^V$ | $t$ 时刻 TD 残差 | 单步自举误差 |
| $A_t^{(k)}$ | $k$ 步优势估计 | 截断回报减 $V(s_t)$ |
| $\hat A_t$ | GAE 输出的优势估计 | 常直接作为策略梯度权重 |
| $e(s)$ | 价值误差 $V(s)-V^{\pi,\gamma}(s)$ | 衡量 critic 偏差 |

成立条件需明确列出：轨迹由当前策略 $\pi_\theta$ 采样（或在离策略情形下另加校正）；$V$ 只依赖状态，不依赖当前动作，才能保证状态基线在策略梯度期望中抵消；奖励有界；无限和情形需 $\gamma\lambda<1$（或 $\gamma<1$）；时间上限截断不是吸收终止，必须与真实终止区分处理。下文会区分三类陈述：定义与代数恒等式对任意 $V$ 成立；无偏性与偏差界依赖 $V=V^{\pi,\gamma}$、同策略和截断假设；常见 $\lambda$ 取值属于工程经验规律，并非定理结论。

## 推导、证明与机制

### 从 k 步估计到指数加权

先展开 $k$ 步优势估计。把 $\delta_{t+l}^V$ 的定义代入并交换有限求和次序：

$$
\begin{aligned}
A_t^{(k)}
&=\sum_{l=0}^{k-1}\gamma^l\left(r_{t+l}+\gamma V(s_{t+l+1})-V(s_{t+l})\right)\\
&=\sum_{l=0}^{k-1}\gamma^l r_{t+l}+\sum_{j=1}^{k}\gamma^j V(s_{t+j})-\sum_{l=0}^{k-1}\gamma^l V(s_{t+l})\\
&=-V(s_t)+\sum_{l=0}^{k-1}\gamma^l r_{t+l}+\gamma^k V(s_{t+k}).
\end{aligned}
$$

中间两项在 $j=1,\dots,k-1$ 处逐项相消，只剩 $-V(s_t)$ 与末端的自举项 $\gamma^k V(s_{t+k})$。这就是“截断到 $k$ 步的回报减去当前基线并加上末端自举”。当 $k\to\infty$ 且 $\gamma<1$、$V$ 有界时，$\gamma^k V(s_{t+k})\to 0$，于是 $A_t^{(\infty)}=G_t-V(s_t)$，即蒙特卡洛优势。

接着证明 GAE 是 $k$ 步估计的几何混合。计算：

$$
\begin{aligned}
(1-\lambda)\sum_{k=1}^{\infty}\lambda^{k-1}A_t^{(k)}
&=(1-\lambda)\sum_{k=1}^{\infty}\lambda^{k-1}\sum_{l=0}^{k-1}\gamma^l\delta_{t+l}^V\\
&=\sum_{l=0}^{\infty}\gamma^l\delta_{t+l}^V(1-\lambda)\sum_{k=l+1}^{\infty}\lambda^{k-1}\\
&=\sum_{l=0}^{\infty}\gamma^l\delta_{t+l}^V\cdot(1-\lambda)\frac{\lambda^l}{1-\lambda}\\
&=\sum_{l=0}^{\infty}(\gamma\lambda)^l\delta_{t+l}^V=\hat A_t^{\mathrm{GAE}(\gamma,\lambda)}.
\end{aligned}
$$

第二个等号交换求和次序；第三个等号使用几何级数 $\sum_{m=0}^{\infty}\lambda^m=1/(1-\lambda)$（$\lambda<1$）。交换无限求和的合法性与绝对收敛有关：当 $\gamma\lambda<1$、$\delta$ 有界时绝对收敛；$\lambda=1$ 时式子应理解为有限轨迹上的极限。这一推导带来两个直接推论：

第一，**反向递推**：把级数按首项拆开，

$$
\hat A_t^{\mathrm{GAE}(\gamma,\lambda)}=\delta_t^V+\gamma\lambda\,\hat A_{t+1}^{\mathrm{GAE}(\gamma,\lambda)},
$$

边界为轨迹末端 $\hat A_T=0$（或终止后不再传播）。只要按时间倒序累加，就能在 $O(T)$ 时间算出全部时刻的优势，这正是主流实现采用的算法。

第二，**权重解释**：$(1-\lambda)\lambda^{k-1}$ 是 $k$ 步估计的权重，随 $k$ 指数衰减；等价地，原始 TD 残差 $\delta_{t+l}$ 的权重正比于 $(\gamma\lambda)^l$。因此 $\gamma$ 与 $\lambda$ 以乘积形式共同决定旧残差衰减多快，但二者的语义不同：前者还决定目标回报的折扣，后者只影响估计器。

### 两个端点与有效信用分配时域

令 $\lambda=0$，级数只剩首项：

$$
\hat A_t^{\mathrm{GAE}(\gamma,0)}=\delta_t^V=r_t+\gamma V(s_{t+1})-V(s_t),
$$

即单步 TD（TD(0) 风格）优势估计：方差最低，但完全依赖 $V$ 对下一状态价值的判断。令 $\lambda=1$，在 $\gamma<1$ 或有限终止回合下所有中间项望远镜相消：

$$
\hat A_t^{\mathrm{GAE}(\gamma,1)}=\sum_{l=0}^{\infty}\gamma^l\delta_{t+l}^V=G_t-V(s_t),
$$

即蒙特卡洛优势：不依赖对中间状态价值的自举，但必须沿完整轨迹求和，方差随有效长度增长。注意 $\lambda$ 与 $\gamma$ 不应混淆：$\gamma=0$ 时 $\delta_t^V=r_t-V(s_t)$，此时无论 $\lambda$ 取何值都只看即时奖励；而 $\lambda=0$ 时若 $\gamma>0$，仍然自举一步。

当 $\gamma\lambda<1$ 时，未归一化权重 $w_l=(\gamma\lambda)^l$ 的总和为 $1/(1-\gamma\lambda)$，归一化后的平均滞后为

$$
\frac{\sum_{l=0}^{\infty}l(\gamma\lambda)^l}{\sum_{l=0}^{\infty}(\gamma\lambda)^l}=\frac{\gamma\lambda}{1-\gamma\lambda},\qquad
H_{\mathrm{eff}}=\frac{1}{1-\gamma\lambda}.
$$

$H_{\mathrm{eff}}$ 衡量一份旧 TD 残差还能保留多大权重，可视为有效信用分配时域（含当前步的近似长度）。$\gamma$ 越接近 $1$、$\lambda$ 越大，时域越长。后文表格会量化常见取值：$\gamma=0.99$、$\lambda=0.95$ 时 $H_{\mathrm{eff}}\approx 16.8$ 步，$\lambda=0.97$ 时约 $25.2$ 步；若 $\gamma=1$，则 $H_{\mathrm{eff}}=1/(1-\lambda)$，$\lambda=0.95$ 对应 $20$ 步，$\lambda=0.97$ 对应约 $33.3$ 步。对上千 token 的 LLM 序列而言，这通常是很短的视野，意味着远离结尾的 token 主要靠 critic 自举而非直接接收末端奖励。

### 无偏条件、偏差来源与方差

先看理想情形 $V=V^{\pi,\gamma}$ 且数据同策略。单步残差的条件期望给出

$$
\mathbb{E}\!\left[\delta_t^{V^{\pi,\gamma}}\mid s_t=s,a_t=a\right]
=\mathbb{E}\!\left[r_t+\gamma V^{\pi,\gamma}(s_{t+1})\mid s,a\right]-V^{\pi,\gamma}(s)
=Q^{\pi,\gamma}(s,a)-V^{\pi,\gamma}(s)=A^{\pi,\gamma}(s,a).
$$

对 $l\ge 1$，在给定 $s_t,a_t$ 且后续按 $\pi$ 行动的条件下，$\delta_{t+l}^{V^{\pi,\gamma}}$ 的条件期望为零：对动作取期望后优势正负相消。于是对任意 $\lambda$，只要 $V$ 精确、同策略、无截断错误且无限和收敛，就有 $\mathbb{E}[\hat A_t^{\mathrm{GAE}}\mid s_t,a_t]=A^{\pi,\gamma}(s_t,a_t)$。这说明一个重要而常被忽略的事实：$\lambda<1$ 的偏差并非来自自举本身，而是来自 $V\ne V^{\pi,\gamma}$ 与时域/截断处理。

定量看近似误差。记 $e(s)=V(s)-V^{\pi,\gamma}(s)$。利用 $\delta_t^V=\delta_t^{V^{\pi,\gamma}}+\gamma e(s_{t+1})-e(s_t)$，在无限和 $\gamma\lambda<1$ 下可得条件期望偏差

$$
\mathbb{E}\!\left[\hat A_t^{\mathrm{GAE}}\mid s_t,a_t\right]-A^{\pi,\gamma}(s_t,a_t)
=-e(s_t)+(1-\lambda)\gamma\sum_{m=1}^{\infty}(\gamma\lambda)^{m-1}\mathbb{E}\!\left[e(s_{t+m})\mid s_t,a_t\right].
$$

当 $\lambda=1$ 时右端只剩 $-e(s_t)$；由于它只依赖状态，在策略梯度中对动作求期望后 $\sum_a\pi(a\mid s)\nabla\log\pi(a\mid s)=0$，状态基线误差不会系统性偏置梯度（前提是动作求和与求导可交换、基线不依赖动作）。当 $\lambda<1$ 时，未来状态的误差以正权重 $(1-\lambda)\gamma(\gamma\lambda)^{m-1}$ 进入，且与当前动作引起的未来状态分布相关，无法靠状态基线抵消，因而构成自举偏差。若一致地假设 $\lvert e(s)\rvert\le\varepsilon$，可得最坏情况界

$$
\left\lvert \text{bias}\right\rvert\le \varepsilon\left(1+\frac{\gamma(1-\lambda)}{1-\gamma\lambda}\right),
$$

它从 $\lambda=0$ 时的 $\varepsilon(1+\gamma)$ 降到 $\lambda=1$ 时的 $\varepsilon$。这解释了“$\lambda$ 越小越依赖 critic、偏差越大”的经验说法；但这是最坏情况界，真实误差还取决于价值误差的符号与相关性，不能当作精确预测公式。

再估计方差。作一个简化模型：设每步残差的随机部分 $\eta_t=\delta_t^V-\mathbb{E}[\delta_t^V\mid s_t,a_t]$ 方差同为 $\sigma^2$，且不同步的 $\eta_t$ 互不相关。则

$$
\operatorname{Var}\!\left(\hat A_t^{\mathrm{GAE}}\right)\approx \sigma^2\sum_{l=0}^{\infty}(\gamma\lambda)^{2l}=\frac{\sigma^2}{1-(\gamma\lambda)^2},
$$

该量随 $\lambda$ 单调增大，在 $\gamma\lambda\to 1$ 时发散。真实轨迹中相邻 TD 误差因共享同一 critic 与回报而相关，上式只能用于理解方差随 $\lambda$ 上升的单调趋势，不能用来精确估计绝对方差。把两者合起来，均方误差大致是

$$
\operatorname{MSE}(\lambda)=\operatorname{Bias}(\lambda)^2+\operatorname{Var}(\lambda),
$$

于是出现清楚的取舍：critic 越准（$e$ 越小），越可以选小 $\lambda$ 换取低方差；critic 越差或采样越稀疏，小 $\lambda$ 的偏差越危险，需要增大 $\lambda$ 把权重转给采样回报，但要承受更高方差并增加采样/批大小。实践中 $\gamma\approx0.99$ 或 $1$ 时 $\lambda\in[0.95,0.97]$ 正是这一取舍的常见经验折中，而非理论最优值。

### 终止与时间上限截断的自举

TD 残差和 GAE 都假设 $V(s_{t+1})$ 是下一状态的真实续接价值，因此轨迹边界必须按 MDP 语义处理，不能只看“这一条 rollout 是否结束”。设最后一步转移从 $s_{T-1}$ 到 $s_T$，奖励为 $r_{T-1}$：

- **真实吸收终止**：$s_T$ 是终止状态，按定义 $V(s_T)=0$，之后没有奖励。此时 $\delta_{T-1}=r_{T-1}+0-V(s_{T-1})$，且优势不再向后传播。把真实终止当作截断去自举 $V(s_T)$ 会凭空加入 $\gamma V(s_T)$ 的“幽灵未来价值”。
- **时间上限截断（time limit）**：过程被人工在 $T$ 步切断，$s_T$ 并非 MDP 的吸收状态，任务若继续仍有后续奖励。正确做法是仍用 critic 在 $s_T$ 的价值自举：$\delta_{T-1}=r_{T-1}+\gamma V(s_T)-V(s_{T-1})$，但在这条已存轨迹内不再向更后传播。若错误地把截断当成终止并令自举项为零，就相当于假设 $V(s_T)=0$，把最后一步目标系统性压低 $\gamma V(s_T)$；该误差再通过 $(\gamma\lambda)^l$ 反向传播到更早时刻，对长序列形成持续偏差。

在 LLM 生成中，文本以 EOS 正常结束属于真实终止；达到最大生成长度或请求被系统截断属于人工截断。后者是否应自举取决于任务 MDP 的定义：若截断后不会再有后续奖励，则从数据分布看它可能近似终止；若截断只是采样预算限制，模型继续生成仍可能获得奖励，则应保留对续接价值的自举。关键不是“done 标志怎么写”，而是 $V(s_T)$ 所代表的条件期望回报在数据生成机制下是否非零，以及掩码是否与 critic 的训练目标一致。工程实现应把“是否自举”和“是否继续反向传播优势”分开控制，避免一个布尔量承担两种语义。

## 算法、机制与复杂度

把递推式与前节掩码规则合在一起，得到标准的反向 GAE 计算。

```text
算法 GAE_BACKWARD
输入: 奖励 r[0..T-1], 价值 V[0..T], 真实终止标志 term[0..T-1],
      折扣 gamma, 平滑参数 lam
输出: 优势 A[0..T-1]

next_gae = 0
for t = T-1 downto 0:
    if term[t] == 1:              # s[t+1] 为吸收终止状态
        bootstrap = 0
        propagate = 0
    else:                          # 正常转移或时间上限截断
        bootstrap = V[t+1]
        propagate = 1
    delta = r[t] + gamma * bootstrap - V[t]
    gae = delta + gamma * lam * propagate * next_gae
    A[t] = gae
    next_gae = gae
return A
```

输入中的 $V[0..T-1]$ 是每个访问状态的价值，$V[T]$ 是在最后一个下一状态上计算的值：只有在非终止（含截断）时才被使用。`term` 只标记真实吸收终止；若批次里有填充或截断，应另设边界掩码，在每条序列末端重置 `next_gae=0` 并把截断位置的 `bootstrap` 设为 critic 对 $s_T$ 的预测。输出是每个时间步的优势，之后可直接送入策略梯度或 PPO 的替代目标。

**复杂度**：单条长度 $T$ 的轨迹需要 $O(T)$ 次标量运算，输出数组占 $O(T)$；若允许覆写输入数组，额外工作空间为 $O(1)$。一个含 $B$ 条轨迹、截断长度 $T$ 的批次为 $O(BT)$ 时间与 $O(BT)$ 输出。相比一次策略或价值网络前向传播，后端循环的代价通常很小；在向量化框架中可按时间步执行 $T$ 次向量运算，但掩码需逐时间步应用。该递推是一阶线性扫描，也可用并行前缀扫描加速，不过数值上与顺序反向累加等价，且必须保留每条序列的终止重置点。

**数值与实现注意事项**：$\gamma\lambda$ 应满足 $0\le\gamma\lambda\le1$；若 $\gamma=\lambda=1$，无限和不再收敛，必须依赖有限回合截断。长序列上应使用与奖励/价值相同的精度做累加，并在训练目标中视需要裁剪优势范数；对 $V$ 的估计应覆盖截断边界状态 $s_T$，否则“有掩码但无价值”仍然不可用。优势归一化、裁剪以及按长度加权属于 GAE 之后的独立后处理，下一节与 [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance) 讨论它们的取舍。

## 手算示例

考虑长度为 $3$ 的轨迹，$s_3$ 为吸收终止状态，折扣 $\gamma=0.9$。已知 $V(s_0)=2$、$V(s_1)=2$、$V(s_2)=1$、$V(s_3)=0$，奖励 $r_0=1$、$r_1=0$、$r_2=2$。先逐项计算 TD 残差：

- $\delta_0=1+0.9\times2-2=0.8$
- $\delta_1=0+0.9\times1-2=-1.1$
- $\delta_2=2+0.9\times0-1=1.0$

由 $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}$ 可算各时刻优势。$\lambda=0$ 直接取 $\delta_t$。$\lambda=0.5$ 时 $\gamma\lambda=0.45$：$\hat A_0=0.8+0.45\times(-1.1)+0.45^2\times1.0=0.8-0.495+0.2025=0.5075$，$\hat A_1=-1.1+0.45\times1.0=-0.65$，$\hat A_2=1.0$。$\lambda=0.9$ 时 $\gamma\lambda=0.81$：$\hat A_0=0.8+0.81\times(-1.1)+0.81^2\times1.0=0.8-0.891+0.6561=0.5651$，$\hat A_1=-1.1+0.81\times1.0=-0.29$，$\hat A_2=1.0$。$\lambda=1$ 时 $\gamma\lambda=0.9$：$\hat A_0=0.8+0.9\times(-1.1)+0.81\times1.0=0.62$，$\hat A_1=-1.1+0.9\times1.0=-0.2$，$\hat A_2=1.0$。作为核对，折扣回报 $G_0=1+0.9\times0+0.81\times2=2.62$，所以 $G_0-V(s_0)=0.62$；$G_1=1.8$，$G_1-V(s_1)=-0.2$，与 $\lambda=1$ 一致。

| $t$ | $r_t$ | $V(s_t)$ | $V(s_{t+1})$ | $\delta_t$ | $\lambda=0$ | $\lambda=0.5$ | $\lambda=0.9$ | $\lambda=1$ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 2 | 2 | 0.8000 | 0.8000 | 0.5075 | 0.5651 | 0.6200 |
| 1 | 0 | 2 | 1 | -1.1000 | -1.1000 | -0.6500 | -0.2900 | -0.2000 |
| 2 | 2 | 1 | 0 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 |

再用 $k$ 步混合形式验算 $\lambda=0.5$ 的 $\hat A_0$：$A_0^{(1)}=\delta_0=0.8$；$A_0^{(2)}=\delta_0+\gamma\delta_1=0.8-0.99=-0.19$；$A_0^{(3)}=\delta_0+\gamma\delta_1+\gamma^2\delta_2=0.62$，且因 $s_3$ 终止，$k\ge3$ 时 $A_0^{(k)}$ 都等于 $0.62$。几何权重为 $(1-\lambda)\lambda^{k-1}$，故 $k=1,2$ 的权重为 $0.5,0.25$，$k\ge3$ 的总权重为 $\sum_{k\ge3}0.5\times0.5^{k-1}=0.25$。于是 $\hat A_0=0.5\times0.8+0.25\times(-0.19)+0.25\times0.62=0.4-0.0475+0.155=0.5075$，与级数结果一致。

最后考察价值误差如何进入不同 $\lambda$ 的估计。假设中间状态价值估计偏高，把 $V(s_1)$ 从 $2$ 改为 $2.5$，奖励与 $V(s_0),V(s_2)$ 不变。则 $\delta_0$ 增加 $0.9\times0.5=0.45$ 变为 $1.25$，$\delta_1$ 减少 $0.5$ 变为 $-1.6$，$\delta_2$ 不变。对 $\hat A_0$：$\lambda=0$ 增加 $0.45$；$\lambda=0.5$ 增加 $0.45+0.45\times(-0.5)=0.225$；$\lambda=0.9$ 增加 $0.45+0.81\times(-0.5)=0.045$；$\lambda=1$ 增加 $0.45+0.9\times(-0.5)=0$。这直观展示了两点：小 $\lambda$ 强烈依赖中间状态的价值估计，大 $\lambda$ 中相邻残差的价值误差逐项相消；但 $\lambda=1$ 仍依赖 $V(s_0)$ 作为基线，只是状态基线在期望策略梯度中不产生偏差。

## 变体、比较与权衡

### 与蒙特卡洛、n 步和 TD(λ) 的关系

| 估计器 | 形式 | 偏差来源 | 方差特征 | 典型适用情形 |
| --- | --- | --- | --- | --- |
| 蒙特卡洛优势 | $G_t-V(s_t)$ | 无自举偏差；仅状态基线误差不影响梯度期望 | 随回合长度与奖励随机性增大，通常最高 | 回合短、critic 差或不可得、能完整采样 |
| 单步 TD 优势 | $\delta_t^V$ | 依赖 $V(s_{t+1})$，critic 误差直接进入 | 最低，可用截断轨迹在线更新 | critic 准确、需要低方差在线更新 |
| $n$ 步截断优势 | $\sum_{l=0}^{n-1}\gamma^l\delta_{t+l}^V$ | 取决于远端自举 $V(s_{t+n})$ | 随固定 $n$ 增大而增大 | 需要明确控制自举视野的折中 |
| GAE | $\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}^V$ | 由 $\lambda$ 连续调节，小 $\lambda$ 更依赖 critic | 随 $\lambda$ 平滑增大 | PPO 与多数 actor-critic、RLHF 默认 |
| TD(λ) 前向 λ-回报 | $(1-\lambda)\sum_{n\ge1}\lambda^{n-1}G_t^{(n)}$ | 对价值预测存在自举偏差 | 随 $\lambda$ 增大 | 价值函数预测、资格迹理论对照 |

GAE 与经典 TD(λ) 共享指数加权的思想，但估计对象不同：TD(λ) 的 λ-回报用于逼近状态价值 $V^\pi$，而 GAE 把同样的加权结构用于优势估计；在 [Sutton 与 Barto](source:sutton-barto-2018) 的教材框架下，可以把 $\delta_t$ 看作带自举的 Bellman 残差，GAE 是对这些残差的前向几何加权，其方向与资格迹的反向视角相呼应。与固定 $n$ 步相比，GAE 把所有步长按几何权重混合，避免在“自举太频繁”与“方差太大”之间做硬切换；因此它在 PPO 一类近端策略优化方法中被广泛采用，相关实现直觉可参考 [OpenAI Spinning Up](source:spinningup-2018)。

### 何时选小 λ 或大 λ

选择取决于三个量：critic 的准确度、可用样本量、任务时域与奖励密度。若 critic 拟合良好（例如价值损失稳定下降、预测与实际回报接近）且采样预算有限，小 $\lambda$（如 $0.90$–$0.95$）能降低梯度方差并加快迭代；若 critic 初期很差、奖励稀疏或延迟，较小 $\lambda$ 会把 critic 的错误直接放大为偏差，此时应把 $\lambda$ 推向 $0.95$–$0.99$，让更多真实采样回报进入估计，代价是需要更大批或更多并行回合来压住方差。若 $\gamma=1$ 且任务很长，$\lambda$ 接近 $1$ 会使有效时域达上百步，单条轨迹的随机性几乎直接主导梯度；反过来，若 $\lambda$ 很小，末端奖励在几十步外几乎失去权重，远端 token 只能依赖 critic 的预测。

| $\lambda$ | $\gamma=0.99$ 时 $\gamma\lambda$ | $\gamma=0.99$ 时 $1/(1-\gamma\lambda)$ | $\gamma=1$ 时 $1/(1-\lambda)$ |
| --- | --- | --- | --- |
| 0.90 | 0.8910 | 9.2 | 10.0 |
| 0.95 | 0.9405 | 16.8 | 20.0 |
| 0.97 | 0.9603 | 25.2 | 33.3 |
| 0.99 | 0.9801 | 50.3 | 100.0 |
| 1.00 | 0.9900 | 100.0 | 无限（受回合长度截断） |

因此“常见 $\lambda=0.95$–$0.97$”只给出了一个以几十步为量级的默认视野，并不保证适合长序列 LLM 任务。若采用 token 级 GAE 且 $\gamma=1$，末端奖励对 $100$ 步前的 token 权重只有 $0.95^{100}\approx0.006$；若希望远端 token 得到一致信号，工程上要么依赖训练良好的 token 级 critic 自举、要么在任务和奖励设计上引入过程奖励或采用序列级优势广播。两种做法对应不同的信用分配假设，必须与价值头训练目标保持一致。还应注意 $\gamma$ 的选择本身影响目标定义：LLM 生成中常取 $\gamma=1$ 以避免过度折扣长回答中的后续 token，但这会把更大的方差压力转移给 $\lambda$ 与 critic。

### 优势后处理：标准化、裁剪与相对权重

GAE 之后通常还会做批内标准化与裁剪：

$$
\tilde A_t=\operatorname{clip}\!\left(\frac{\hat A_t-\mu_{\mathrm{batch}}}{\sigma_{\mathrm{batch}}+\epsilon},-c,c\right).
$$

这类操作能稳定策略更新、缓解不同回合奖励尺度差异并防止个别大优势主导梯度，[Spinning Up](source:spinningup-2018) 的 PPO 教学实现也展示了这种工程惯例。但它们不是免费的：减去批均值会给不同提示（prompt）的优势加上共同平移，若一批里混合了简单与困难提示，原本都为负或都为正的组可能被重新拉到零点附近；除以批标准差会按批内离散度重缩放各提示的权重，低方差提示被放大、高方差提示被压缩；若标准差接近零，标准化会放大数值噪声；裁剪会丢弃罕见大优势并引入非线性偏差。更细的按提示分组标准化可以消除跨提示的均值耦合，但仍会在组内改变样本权重。换言之，标准化与裁剪改变了实际优化的加权目标，只是在多数任务上以可控偏差换取更好的优化条件；按序列长度或 token 数归一化还会引入长度偏置，这些系统性影响在 [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance) 中展开。对长序列或稀疏奖励任务，应同时监控原始优势分布、裁剪比例、各提示组的梯度范数和奖励方差，而不是把归一化当作无代价默认步骤。

## 成立条件、反例、误区与局限

1. **误区：$\lambda=0$ 是“无偏 TD(0)”。** 只有当 $V=V^{\pi,\gamma}$ 时，$\mathbb{E}[\delta_t\mid s_t,a_t]$ 才等于 $A^{\pi,\gamma}$；使用近似 critic 时 $\lambda=0$ 恰恰最依赖 $V(s_{t+1})$，偏差可能最大。反过来，$\lambda=1$ 对策略梯度无偏的结论依赖“$V$ 仅作为状态基线”以及正确终止/同策略采样，并不表示它的估计方差小。

2. **误区：$\lambda$ 是折扣因子，或“$\lambda$ 越小越稳定”。** $\gamma$ 决定回报与 MDP 目标，$\lambda$ 只决定 TD 残差的加权方式；$\lambda=0,\gamma=0.99$ 仍会折扣并自举，而 $\lambda=1,\gamma=0.99$ 仍是折扣蒙特卡洛。小 $\lambda$ 降低的是估计方差，但把更多权重交给 critic，critic 偏差会系统进入梯度；当 reward 被归一化或存在重尾时，小 $\lambda$ 未必“更稳定”。

3. **反例：把所有回合结束都设成终止掩码。** 设某环境在 $T=2$ 步达到时间上限，$V(s_2)=10$，$\gamma=0.9$，最后一步奖励为 $0$，且 $V(s_1)=0$。正确截断处理给 $\delta_1=0+9-0=9$；错误地把截断当终止则 $\delta_1=0$，误差为 $-9$，并通过 $\gamma\lambda$ 传播到 $\hat A_0$，系统性压低通向高价值状态的动作。反过来，把真实吸收终止当截断并自举一个未置零的 $V(s_T)$，会凭空注入 $\gamma V(s_T)$ 的虚假回报。正确实现必须区分“终止（不可自举）”与“截断（应自举）”。

4. **误区：优势批内标准化、裁剪没有代价。** 批内标准化改变不同提示之间的相对权重，可能让低方差或高奖励提示主导更新；裁剪虽能抑制离群梯度，却丢弃了罕见高优势样本的信息，在探索关键阶段可能削弱策略改进。若把归一化放在按长度的 token 均值之后，还会把长度差异转成权重差异，造成长回答偏置。这些操作引入的偏差应当作为设计变量评估，而不是视作等价变换。

5. **反例：离策略或陈旧数据直接套用 GAE。** GAE 的 TD 残差与优势条件期望是在当前策略 $\pi$ 下推导的。若用旧策略采样的轨迹算 $\delta_t^V$，却直接用当前策略梯度更新，则即使 $V$ 精确也得不到当前优势；需要重要性采样比或裁剪等离策略修正，而重要性比在长序列上连乘会迅速增大方差。GAE 本身既不提供信任域，也不解决分布偏移。

6. **局限：GAE 无法弥补错误 critic 与错误 MDP 建模。** 当 critic 对尾部状态、终止状态或不可观测信息产生系统性偏差时，所有 $\lambda$ 都可能残留偏差或高方差；GAE 的超参数也没有普适值。原论文 [Schulman 等，2015](source:gae-2015) 的实验集中在带特定网络结构和时间上限的连续控制任务，其超参数与实验结论不能直接外推为 LLM 长序列任务的最优配置。此外，reward 设计缺陷、回合截断方式和动作空间离散/连续差异都会改变偏差-方差曲线，需要针对具体任务重新校准。

## 前沿与开放问题

- **LLM 强化学习中的 critic-free 组相对优势。** 2024 年以来，面向可验证奖励的 LLM 强化学习大量采用组相对优势：对同一提示采样一组回答，以组内奖励均值作为基线、以组内标准差缩放权重，不训练显式 state-value critic，因而通常不直接使用 GAE。代表性工作如 GRPO（DeepSeekMath 技术报告，2024 年，预印本/技术报告）。它回避了 critic 拟合误差，却把方差来源转移到组内采样与奖励尺度，且每个提示需要多条采样；如何把组基线与 token 级 $\lambda$ 加权优势结合、如何在组内奖励全同或组很小时稳定归一化，仍是开放问题。这些工作多数以预印本或技术报告形式出现，不应把个别任务上的最佳结果当作普遍结论。

- **长思维链的信用分配与价值建模。** 在 $\gamma=1$、$\lambda=0.95$–$0.97$ 的 token 级设置下，有效时域只有几十步，而思维链可达数千 token；末端可验证奖励难以直接传播到早期推理步骤。过程奖励模型、回合/段级价值头、序列级优势广播都是活跃方向，但如何衡量偏差-方差、如何避免奖励塑形带来的捷径与长度偏置，仍缺少统一理论和可复现的对照协议。相关工程细节与 LLM 场景的专门讨论可参见 [大模型强化学习](topic:core.rl.llm-rl)。

- **异步分布式采样与截断自举。** 大规模 RL 系统常把生成与训练解耦，轨迹可能来自旧策略、被请求超时截断或跨多个片段拼接；此时自举掩码、跨片段价值衔接与离策略修正会同时影响偏差。对截断边界应使用哪个价值、是否允许把被截断片段与后续续写拼接，以及异步陈旧度如何与 $\lambda$ 的方差放大相互作用，仍是系统与算法交叉的开放问题。上述 2024 年以后的方向多来自预印本、技术报告与工程实践，结论依赖模型规模、数据分布和评估协议；本单元绑定的三份来源形成于 2015–2018 年，仅支持 GAE 的基础定义、推导与教学背景，不为其后的个别报告结论背书。

## 自测与面试追问

以下为自测题，用于检查理解，并非企业面试真题。

1. **概念题**：写出 $k$ 步优势 $A_t^{(k)}$ 与 GAE 的定义，并说明 $\lambda=0$、$\lambda=1$ 分别退化为什么。答案要点：$A_t^{(k)}=\sum_{l=0}^{k-1}\gamma^l\delta_{t+l}^V=-V(s_t)+\sum_{l=0}^{k-1}\gamma^l r_{t+l}+\gamma^kV(s_{t+k})$；$\lambda=0$ 为单步 TD 残差 $\delta_t^V$；$\lambda=1$ 在 $\gamma<1$ 或终止回合下望远镜相消为 $G_t-V(s_t)$；中间 $\lambda$ 是 $k$ 步估计的几何权重混合。

2. **计算题**：设 $\gamma=1$、$\lambda=0.5$，一条三步轨迹的 TD 残差为 $\delta_0=2,\delta_1=-1,\delta_2=4$，第三状态后终止。求 $\hat A_0,\hat A_1,\hat A_2$。答案要点：$\hat A_2=4$；$\hat A_1=-1+0.5\times4=1$；$\hat A_0=2+0.5\times1=2.5$。若改用 $k$ 步混合验算，权重为 $(1-\lambda)\lambda^{k-1}$ 且在终点截断，结果相同。

3. **机制题**：为什么时间上限截断得到的最后一步仍然要自举 $V(s_T)$，而真实终止状态不能自举？请给出误差传播方向。答案要点：真实终止是吸收状态，$V(s_T)=0$ 且无后续奖励；时间截断只是采样限制，真实过程仍可继续，$V(s_T)$ 可能非零。若截断误置零，最后一步残差少 $\gamma V(s_T)$，该误差经 $(\gamma\lambda)^l$ 向更早时刻传播，在长序列上累积成系统性负偏差；若真实终止却自举 $V(s_T)$ 则注入虚假续接价值。

4. **设计题**：某长序列 LLM 任务奖励只在回答末尾给出，critic 初期拟合很差，序列长达数千 token；你会如何设置 $\gamma,\lambda$ 并配套哪些机制？答案要点：先明确 token 级还是序列级信用分配；若采用 token 级 GAE 且 $\gamma=1$，$\lambda=0.95$ 的有效时域仅约 $20$ 步，末端奖励到不了远端，需要更强 critic、过程奖励或序列级优势广播；critic 差时不宜把 $\lambda$ 设得过小，可提高到 $0.97$–$0.99$ 但需增加采样与批大小、检查方差；同时监控价值损失、优势分布和裁剪比例，必要时用熵正则与奖励缩放，避免把少数大优势归一化放大。

5. **分析题**：按整批标准化优势与按提示分组标准化有何不同？是否会改变“哪些提示更重要”？答案要点：整批减均值给不同提示施加共享平移，容易把原本全正或全负的优势移到零点附近；整批除以标准差会按各组离散度重缩放权重；分组标准化消除跨提示均值耦合、组内等变，但组方差很小时会放大噪声。二者都会改变样本相对权重，不是等价变换；裁剪还引入额外偏差，需要结合提示难度分布和梯度统计评估。

## 参考资料与覆盖检查

- [High-Dimensional Continuous Control Using Generalized Advantage Estimation](source:gae-2015)：Schulman 等，2015，同行评议论文，arXiv:1506.02438；提出 GAE 定义、$k$ 步混合解释与连续控制实验，是本单元核心定义与偏差-方差讨论的原始来源。
- [OpenAI Spinning Up in Deep RL](source:spinningup-2018)：OpenAI，2018，教学文档；提供策略梯度、actor-critic、PPO 的直觉、伪代码与实现惯例，用于对照优势归一化与工程实践。
- [Reinforcement Learning: An Introduction (2nd Edition)](source:sutton-barto-2018)：Sutton 与 Barto，2018，经典教材；提供 MDP、折扣回报、TD 学习、TD(λ) 与偏差-方差权衡的权威表述。

**覆盖检查**：本单元覆盖了知识摘要要求的核心要点：GAE 的定义 $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}$ 与 $\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$；$\lambda$ 在 critic 依赖与采样回报依赖之间的偏差-方差权衡及常见取值 $0.95$–$0.97$；终止与时间截断时的自举处理及长序列偏差来源；优势批内标准化与裁剪的稳定作用及其改变不同提示相对权重的代价；并给出 $O(T)$ 反向算法、手算表、$k$ 步混合推导与数值验算。边界方面，REINFORCE、对数导数技巧与最优基线推导属于 [REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce)，critic 的训练目标、共享特征网络与 actor-critic 整体结构属于 [Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic)，更广泛的奖励塑形、熵正则、重要性采样、长度归一化等方差缩减手段属于 [方差缩减与重要性采样](unit:core.rl.policy-gradient.variance)；本单元聚焦 GAE 这一优势估计器的定义、实现与偏差-方差机制，不重复其他单元内容。


**2024 年以后的相关来源（项目来源库延伸条目，非简报绑定，用于前沿与边界对照）：**

- [The RLHF Book](source:rlhf-book-2024)：2024 年开放教材，讲解 LLM RLHF 中优势估计、critic 训练与策略梯度实现，可作为 GAE 在语言模型场景中的应用背景。
- [DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models](source:deepseekmath-2024)：2024 年技术报告，提出 GRPO 等面向 LLM 的组相对策略优化，常以组内统计替代显式 critic 与 GAE，用于对照 critic-free 路线。

## 版本

- reviewed: 2026-12-24
- 依据内容简报与绑定来源编写；手算示例与推导已逐项复核，表格数值已核算。2024 年以后的前沿讨论作为开放问题呈现，新增 2024+ 延伸来源均取自项目来源库。
