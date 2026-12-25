---
uid: core.rl.offline.value
kind: unit
title: 保守值方法：BCQ、CQL、IQL 与 AWAC
description: 从分布偏移与外推误差出发，推导 BCQ、CQL、IQL 与 AWAC 的保守值目标、训练机制和手算示例，并说明适用条件、常见误区与评测方法。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

离线强化学习（offline RL）只能从固定数据集 $\mathcal D$ 中学习策略，训练期间不能向环境发出新的动作查询。朴素值方法直接对数据做贝尔曼备份，并在目标状态上取 $\max_{a'}\hat Q(s',a')$；一旦某个数据外（out-of-distribution，OOD）动作被函数逼近器错误地赋予高值，它就会被 $\arg\max$ 选中，其误差又通过自举写入前驱状态的值函数。数据只能约束出现过的状态—动作对，不能约束模型在支撑集外的行为，因此“把 TD 损失降到很低”并不意味着策略变好了。

本单元属于主题 [离线 RL 与模仿学习](topic:core.rl.offline)，研究四类直接对值函数施加保守性约束的方法：BCQ 用生成模型限制候选动作；CQL 在 Bellman 误差之外增加动作分布正则项，压低 OOD 动作的 $Q$ 值；IQL 用 expectile 回归估计 $V(s)$，从备份中移除对 OOD 动作的 $\max$ 查询；AWAC 用优势加权行为克隆提取策略，并衔接在线微调。读完本单元应能：

- 解释 OOD 外推误差如何通过贝尔曼备份放大，并定位它在算法中的入口；
- 写出 CQL、IQL 与 AWAC 的目标函数，说明各项作用与成立前提；
- 在给定小规模数据上计算 CQL 梯度、IQL 的 expectile 值和 AWAC 优势权重；
- 根据数据覆盖、奖励密度与在线微调需求，比较 BCQ、CQL、IQL 与 AWAC 的代价和失效模式；
- 设计同时包含离线值估计验证和在线微调检查的实验方案。

本单元只讨论“值函数如何保守”。分布偏移的定义、离线策略评估（OPE）与 FQE 的一般困难见 [离线 RL 问题设定](unit:core.rl.offline.problem)；不学习值函数的模仿学习见 [模仿学习：BC、DAgger 与 GAIL](unit:core.rl.offline.imitation)；把离线 RL 改写为序列建模或偏好优化的工作见 [序列建模与偏好优化视角](unit:core.rl.offline.sequence)。

## 先修与直觉

需要先掌握 [强化学习基础](topic:core.rl.foundations) 中的 MDP、折扣回报、$Q$ 函数与贝尔曼方程，以及 [策略梯度](topic:core.rl.policy-gradient) 中的策略参数化和优势函数；了解 [强化学习理论](topic:core.rl.theory) 中“函数逼近 + 自举 + 离策略”的不稳定性会有帮助。若还不熟悉“数据由行为策略收集、评估策略不与环境交互”这两个约束，应先读 [离线 RL 问题设定](unit:core.rl.offline.problem)。

不依赖公式的直觉是：把 $Q(s,a)$ 想成一张只测量了少量位置的地形图。数据点是实测高度，函数逼近器根据平滑性、网络结构或共享特征在空白处补出高度。“取最大”相当于问地图上海拔最高处在哪里，但模型会跑到从未测量过的空白区域，把补出来的假高峰当成真实山峰。四类方法从不同位置介入：

- **BCQ**：只在地图中已采样或靠近已采样的候选点中选最高点；
- **CQL**：把空白区域的地形整体压低，使它们不再成为最大项；
- **IQL**：不问空白区域有多高，只根据实测点估计一个偏保守的高分位值；
- **AWAC**：先估计值，再用优势给实测好动作更大权重，适合离线后继续在线交互。

这个直觉有边界：保守不自动等于安全。压得太低会把数据中的好动作一起压掉；若数据没有覆盖关键状态或好动作，任何值正则化都无法从空白数据中猜出正确的最优值。

## 严格定义、符号与假设

考虑折扣 MDP $\mathcal M=(\mathcal S,\mathcal A,P,r,\gamma,\rho_0)$，其中 $P(\cdot\mid s,a)$ 是转移核，$r(s,a)$ 是有界奖励，$\gamma\in[0,1)$，$\rho_0$ 是初始分布。数据集由行为策略 $\mu$ 预先收集：

$$
\mathcal D=\{(s_i,a_i,r_i,s'_i,d_i)\}_{i=1}^N,\qquad (s_i,a_i)\sim\mu,\ s'_i\sim P(\cdot\mid s,a),\ d_i\in\{0,1\},
$$

其中 $d_i=1$ 表示终止；训练中只能访问 $\mathcal D$。对策略 $\pi$，定义

$$
V^\pi(s)=\mathbb E_{a\sim\pi(\cdot\mid s)}[Q^\pi(s,a)],\qquad A^\pi(s,a)=Q^\pi(s,a)-V^\pi(s).
$$

固定策略与最优策略的贝尔曼算子分别为

$$
\mathcal B^\pi Q(s,a)=r(s,a)+\gamma\,\mathbb E_{s'\sim P(\cdot\mid s,a),\,a'\sim\pi(\cdot\mid s')}\big[Q(s',a')\big],
$$

$$
\mathcal B^*Q(s,a)=r(s,a)+\gamma\,\mathbb E_{s'\sim P(\cdot\mid s,a)}\Big[\max_{a'\in\mathcal A}Q(s',a')\Big].
$$

由数据构造的经验最优备份通常写成

$$
\hat{\mathcal B}^{*}\hat Q(s,a)=r+\gamma\max_{a'\in\mathcal A}\hat Q(s',a').
$$

关键点是 $a'$ 遍历整个动作空间，而非数据中出现过的动作：数据未覆盖某动作，只意味着目标函数没有直接约束它，并不意味着它的真实值低或估计可靠。

后文依赖以下条件，它们是假设而不是自动成立的事实：

1. **覆盖条件**：行为分布 $\mu$ 对目标策略或最优策略访问的状态—动作有足够支撑；若某动作在数据中概率为零，off-policy 方法无法从数据识别其真实值。
2. **有界与平滑条件**：奖励、$Q$ 值有界，函数逼近器在邻近状态和动作间具有泛化性。它让网络能插值，也正是 OOD 外推误差的来源。
3. **优化与采样条件**：优化器能找到目标的可接受极小值，批量样本能代表期望；有限样本与动作采样会引入额外偏差方差。
4. **结论类型区分**：算子定义是数学定义；误差传播不等式是在给定模型与函数类下的推导；CQL 的保守性理论分析需要额外的覆盖与集中条件；IQL 的 expectile 是带偏差的近似统计量；多数控制任务与 LLM 上的性能比较属于经验观察，依赖数据、实现和评测协议。

## 推导与机制：OOD 误差如何进入贝尔曼备份

### 误差放大的基本链条

先考虑模型拟合准确、只有函数逼近误差的情形。对任意 $f,g:\mathcal A\to\mathbb R$，

$$
\left|\max_{a'}f(a')-\max_{a'}g(a')\right|\le\max_{a'}|f(a')-g(a')|.
$$

因此在给定模型下，

$$
\big\|\hat{\mathcal B}^{*}\hat Q-\mathcal B^*Q^*\big\|_\infty\le \epsilon_{\mathrm{model}}+\gamma\,\|\hat Q-Q^*\|_\infty.
$$

右边是整个状态—动作空间上的上确界，而数据只约束支撑集；支撑集外可以让 $\|\hat Q-Q^*\|_\infty$ 任意大。即使数据上的 TD 损失很小，$\max$ 仍可能选中这些未约束的错误值。

更具体地，设从 $s_0$ 执行动作后到达 $s_1$，某 OOD 动作 $a_{\mathrm{OOD}}$ 被高估了 $\delta>0$，即 $\hat Q(s_1,a_{\mathrm{OOD}})=Q^*(s_1,a_{\mathrm{OOD}})+\delta$。若它成为最大项，则

$$
\hat Q_{\mathrm{backup}}(s_0,a_0)=r_0+\gamma\max_{a'}\hat Q(s_1,a')=r_0+\gamma\hat Q(s_1,a_{\mathrm{OOD}}),
$$

与使用真实最优值的备份相比，多出

$$
\gamma\left(\hat Q(s_1,a_{\mathrm{OOD}})-\max_{a'}Q^*(s_1,a')\right)
$$

的误差（忽略其他逼近误差）。该误差会继续回传到更早的状态；若 OOD 动作在多个状态上被反复选中，误差还会多次注入。训练后的策略访问这些被高估的状态—动作后，又会把状态分布推向数据覆盖之外，形成新的分布偏移。

### BCQ：用生成模型限制候选动作

BCQ（Off-Policy Deep Reinforcement Learning without Exploration）学习行为生成模型 $G_\omega(a\mid s)$，采样少量候选动作并在候选集上取最大：

$$
\mathcal C(s)=\{a_i+\xi_\phi(s,a_i):a_i\sim G_\omega(\cdot\mid s),\ i=1,\dots,N\},\qquad |\xi_\phi(s,a)|\le\Phi_{\max},
$$

$$
\pi(s)=\arg\max_{a\in\mathcal C(s)}Q_\theta(s,a).
$$

连续动作常用条件 VAE 作为 $G_\omega$，扰动网络 $\xi_\phi$ 限制候选动作偏离采样点的幅度；离散动作可用条件 GMM 或在数据动作上建模。Q 的贝尔曼目标同样只在 $s'$ 的候选集中选动作，从而避免对任意 OOD 动作直接取 $\max$。代价是生成器误差会进入训练：模型可能漏掉稀有但高回报的数据模态，$\Phi_{\max}$ 过大时扰动仍可能越出支撑，$N$ 太小会漏好动作、太大则增加计算并重新引入不可靠候选。BCQ 也不阻止多步之后状态分布本身的偏移。

### CQL：在贝尔曼误差外压低数据外动作

CQL（Conservative Q-Learning）不训练显式生成器，而是在 Q 学习目标中加入 log-sum-exp 正则。离散动作下：

$$
\begin{aligned}
\mathcal L_{\mathrm{CQL}}(Q)=&\ \frac12\mathbb E_{(s,a,r,s')\sim\mathcal D}\left[\left(Q_\theta(s,a)-\hat{\mathcal B}^{\mathrm{tgt}}\hat Q(s,a)\right)^2\right]\\
&+\alpha\,\mathbb E_{s\sim\mathcal D}\left[\log\sum_{a\in\mathcal A}e^{Q_\theta(s,a)}-\mathbb E_{a\sim\hat\pi_\beta(\cdot\mid s)}Q_\theta(s,a)\right],
\end{aligned}
$$

其中 $\hat\pi_\beta$ 是数据动作的经验分布，$\hat{\mathcal B}^{\mathrm{tgt}}$ 是目标备份：离散 Q-learning 常取 $\max_{a'}\hat Q(s',a')$，连续 actor-critic 常取当前或目标策略下的期望。

固定状态 $s$，正则项对 $Q_\theta(s,a)$ 的偏导为

$$
\frac{\partial}{\partial Q_\theta(s,a)}\left[\log\sum_{a'}e^{Q_\theta(s,a')}-\sum_{a'}\hat\pi_\beta(a'\mid s)Q_\theta(s,a')\right]
=\operatorname{softmax}_{a'}Q_\theta(s,a')-\hat\pi_\beta(a\mid s).
$$

在梯度下降中，数据中出现很少但 Q 值很高的动作会获得正的 softmax 概率，因而受到向下的更新；数据中常见而被低估的动作则被向上推。它调节的是动作间的**相对值**：给所有 $Q(s,a)$ 加同一常数不改变该项，绝对尺度由 TD 项锚定。离散精确形式下，因为

$$
\log\sum_a e^{Q(s,a)}\ge\max_a Q(s,a)\ge\mathbb E_{a\sim\hat\pi_\beta}Q(s,a),
$$

罚项非负；它不是把绝对值统一压低，而是在“数据动作不低、OOD 动作不高”之间塑形。$\alpha$ 过小则退化为普通离线 Q 学习，$\alpha$ 过大会压平数据动作、导致过度悲观和策略退化。

连续动作下 log-sum-exp 不可枚举，常用动作采样估计，或采用 CQL(H) 形式的线性替代（用采样分布下的 $Q$ 均值替代 log-sum-exp）。采样近似会引入偏差，覆盖不到的采样区域不受直接约束，因此理论上的覆盖条件不能忽略。实现时使用数值稳定写法 $m+\log\sum_a e^{Q(s,a)-m}$，其中 $m=\max_a Q(s,a)$。原论文在数据覆盖与函数逼近假设下分析保守性，但这不等于任意数据、任意采样实现都有逐点下界。

### IQL：用 expectile 回归避免查询数据外动作

IQL（Implicit Q-Learning）取消在备份中对所有动作取 $\max$。它先在数据动作上用非对称平方损失——expectile 损失——拟合状态值 $V$：

$$
\ell_\tau(u)=|\tau-\mathbf{1}[u<0]|\,u^2,\qquad \tau\in(0.5,1),
$$

$$
\mathcal L_V(\psi)=\mathbb E_{(s,a)\sim\mathcal D}\Big[\ell_\tau\big(\hat Q_{\bar\theta}(s,a)-V_\psi(s)\big)\Big],
$$

其中 $\bar\theta$ 表示 stop-gradient 的目标 Q 网络。对固定状态，令 $(x)_+=\max(x,0)$，对 $V$ 求导并令其为零，可得最优 $V$ 满足的一阶条件：

$$
\tau\,\mathbb E\big[(Q-V)_+\big]=(1-\tau)\,\mathbb E\big[(V-Q)_+\big].
$$

因为 $\tau>0.5$，高于 $V$ 的动作值受到更大惩罚，$V$ 会向动作值分布的上侧移动。$\tau=0.5$ 时退化为均值；$\tau\to1$ 时接近数据动作值上确界；有限 $\tau$ 是“接近最大值”与“抵抗高值噪声”之间的折中。它既不是分位数回归（pinball 损失），也不等于精确的 $\max$。

得到 $V_\psi$ 后，Q 的损失完全不用 $\max$：

$$
\mathcal L_Q(\theta)=\mathbb E_{(s,a,r,s',d)\sim\mathcal D}\left[\left(Q_\theta(s,a)-\big(r+\gamma(1-d)V_\psi(s')\big)\right)^2\right].
$$

这样，OOD 动作的 Q 值不进入贝尔曼备份；策略提取也只使用数据中的 $(s,a)$ 样本，采用优势加权回归（AWR）：

$$
\mathcal L_\pi(\phi)=-\mathbb E_{(s,a)\sim\mathcal D}\left[w_{\mathrm{IQL}}(s,a)\log\pi_\phi(a\mid s)\right],\qquad
w_{\mathrm{IQL}}(s,a)=\exp\!\big(\beta(\hat Q_{\bar\theta}(s,a)-V_\psi(s))\big),
$$

权重侧通常 stop-gradient，并在实现中裁剪或归一化。若 $\beta=0$，权重恒为 1，目标就是行为克隆；$\beta>0$ 时，数据中相对同状态更优的动作被更大权重推动。

IQL 的边界同样清楚：$V$ 是带偏差的上侧统计量，有限 $\tau$ 不等于最优值，若高 Q 点主要是估计噪声，expectile 会放大它们；若数据中根本没有好动作，优势加权无法创造好动作；策略网络在训练后仍可能对未见状态或动作分布输出外推，函数逼近器的泛化误差没有消失。IQL 避免的是训练目标中的 OOD 动作查询，而不是所有分布偏移。

### AWAC：用优势加权衔接离线与在线

AWAC 与 IQL 共享优势加权策略提取形式，但更强调先离线学习再在线微调。对固定状态 $s$，考虑带 KL 约束的策略改进：

$$
\max_\pi\ \mathbb E_{a\sim\pi(\cdot\mid s)}\big[A^{\hat Q}(s,a)\big]-\lambda\,\mathrm{KL}\big(\pi(\cdot\mid s)\,\|\,\hat\pi_\beta(\cdot\mid s)\big),\qquad \lambda>0.
$$

将其按动作展开并对 $\pi$ 求带归一化约束的变分，得到

$$
\pi^*(a\mid s)=\frac{1}{Z(s)}\,\hat\pi_\beta(a\mid s)\exp\!\left(\frac{A^{\hat Q}(s,a)}{\lambda}\right),
$$

其中 $Z(s)=\sum_{a'}\hat\pi_\beta(a'\mid s)\exp(A^{\hat Q}(s,a')/\lambda)$ 只依赖状态。在数据集上拟合该分布，忽略按状态归一化的常数，得到优势加权行为克隆目标：

$$
\mathcal L_{\mathrm{AWAC}}(\phi)=-\mathbb E_{(s,a)\sim\mathcal D}\left[\exp\!\left(\frac{A^{\hat Q}(s,a)}{\lambda}\right)\log\pi_\phi(a\mid s)\right].
$$

这里的 $A^{\hat Q}$ 可由 critic 的 $Q(s,a)-V(s)$ 或等价优势估计给出；$\lambda$ 越小权重越尖锐，越接近硬选择高优势样本，$\lambda$ 越大越接近普通行为克隆。实现中通常对指数权重做减最大值、裁剪或按状态归一化，否则 critic 误差会被指数放大。

AWAC 的 critic 以 TD 目标训练：离线阶段从 $\mathcal D$ 采样，在线阶段把与环境交互的新转移加入 replay buffer 继续更新 critic，并重新计算优势权重。不同实现会用当前策略采样动作、软价值目标或目标网络构造 TD 目标，细节会影响数值行为；核心机制是让新数据逐步修正值估计，同时用优势权重把策略推向数据中已验证的好动作，因此它适合离线预训练后的在线微调。但 critic 目标可能查询策略采样动作，若在线数据稀少、策略探索到不可靠区域，Q 仍可能被高估并经权重放大；AWAC 没有硬安全保证。

## 算法流程与复杂度

下面给出 IQL 的单步批量更新示意。CQL、BCQ 与 AWAC 共享相同循环骨架，只是 Q 目标、保守项或动作采样不同；把 CQL 正则加入 Q 更新即得 CQL 风格训练，把 BCQ 候选集用于目标即得 BCQ 风格训练，把优势权重和在线 replay 结合即得 AWAC 流程。

```text
算法：IQL 离线训练（单步更新示意）
输入: 数据集 D, 折扣 γ, expectile τ∈(0.5,1), 温度 β>0,
      批大小 B, 目标网络同步间隔 K
初始化: Qθ, Qθ', Vψ, Vψ', 策略 πφ
for step = 1..T:
  采样 B 条转移 {(s,a,r,s',d)} ~ D
  L_Q = mean((Qθ(s,a) - (r + γ(1-d) Vψ'(s')))^2)
  更新 θ
  L_V = mean(ℓ_τ(Qθ'(s,a) - Vψ(s)))        # Q 侧 stop-grad
  更新 ψ
  A = Qθ'(s,a) - Vψ'(s)                      # 两侧 stop-grad
  w = clip(exp(β A), w_min, w_max)
  L_π = -mean(w * log πφ(a|s))
  更新 φ
  每 K 步: 同步目标网络 θ'←θ, ψ'←ψ
输出: πφ, Qθ, Vψ
```

其中 $\ell_\tau(u)=|\tau-\mathbf{1}[u<0]|u^2$；终止标记 $d=1$ 时 bootstrap 项为零。下表按批大小 $B$、离散动作数 $\lvert\mathcal A\rvert$、每状态动作采样数 $M$、BCQ 候选数 $N$、AWAC 策略采样数 $K$ 比较每次更新的相对开销（一次网络前向/反向视为常数因子）：

| 方法 | 每次更新额外计算 | 主要网络与超参 | 空间复杂度 |
| --- | --- | --- | --- |
| BCQ | 生成模型训练；Q 目标在 $N$ 个候选上前向与选择，约 $O(BN)$ | 生成器（VAE/GMM）、扰动网络、Q 网络；$N,\Phi_{\max}$ | $O(\lvert\mathcal D\rvert)$ 加网络参数 |
| CQL | 离散 $O(B\lvert\mathcal A\rvert)$ 求 log-sum-exp；连续对每状态采样 $M$ 动作，约 $O(BM)$ 次 Q 前向 | Q 网络（常配 actor）；$\alpha,M$、采样分布 | $O(\lvert\mathcal D\rvert)$ 加网络参数 |
| IQL | $O(B)$ 次 Q、V 与策略更新；目标中无动作采样 | Q、V、策略网络及目标网络；$\tau,\beta$ | $O(\lvert\mathcal D\rvert)$ 加网络参数 |
| AWAC | critic 更新加策略加权更新；目标若采样 $K$ 动作则约 $O(BK)$ | Q、策略网络及目标网络；$\lambda$ 或 $\beta$ | 离线数据；在线需 replay buffer |

IQL 每步额外动作开销最小，但多一个 $V$ 网络和 expectile 回归；BCQ 与 CQL 的关键计算开关分别是 $N$ 和 $M$，增大它们可降低近似误差但提高成本；AWAC 的在线阶段还需要 replay 管理和 critic 采样。

## 手算示例：同一数据集下的四种视角

考虑两状态、三动作的简化 MDP，$\gamma=0.9$。状态 $s_0$ 的数据只有动作 $a_0$，到达 $s_1$；在 $s_1$，数据包含动作 $a_0$ 与 $a_1$，均一步终止；动作 $a_2$ 从未出现。数据集为：

| 转移 | $s$ | $a$ | $r$ | $s'$ | $d$ |
| --- | --- | --- | --- | --- | --- |
| $e_1$ | $s_0$ | $a_0$ | 0 | $s_1$ | 0 |
| $e_2$ | $s_1$ | $a_0$ | 1 | 终止 | 1 |
| $e_3$ | $s_1$ | $a_1$ | 3 | 终止 | 1 |

设真实环境中 $Q^*(s_1,a_2)=0$，且 $s_1$ 之后动作即结束，于是

$$
Q^*(s_1,a_0)=1,\quad Q^*(s_1,a_1)=3,\quad V^*(s_1)=\max\{1,3,0\}=3,
$$

$$
Q^*(s_0,a_0)=0+\gamma V^*(s_1)=0.9\times3=2.7.
$$

假设 Q 网络在未出现动作上估计为 $\hat Q(s_1,a_2)=5$，而两个数据动作已经学对：$\hat Q(s_1,a_0)=1$、$\hat Q(s_1,a_1)=3$。

**朴素贝尔曼备份。** 在 $s_0$ 的目标中对整个动作空间取最大：

$$
\hat Q(s_0,a_0)=0+\gamma\max\{\hat Q(s_1,a_0),\hat Q(s_1,a_1),\hat Q(s_1,a_2)\}
=0.9\times\max(1,3,5)=4.5.
$$

它比真实值 $2.7$ 高估 $1.8$，相对误差 $1.8/2.7\approx66.7\%$，并且因为 $(s_1,a_2)$ 不在数据中，普通回归不会直接修正这个 $5$。

**CQL 的单步作用。** 在 $s_1$ 上，数据动作频率为 $\hat\pi_\beta(a_0\mid s_1)=\hat\pi_\beta(a_1\mid s_1)=0.5$、$\hat\pi_\beta(a_2\mid s_1)=0$。取 $\alpha=1$，只看 log-sum-exp 正则项：

$$
\begin{aligned}
L_{\mathrm{pen}}(s_1)
&=\log(e^{1}+e^{3}+e^{5})-\Big(0.5\times1+0.5\times3\Big)\\
&=5+\log(1+e^{-2}+e^{-4})-2\approx5.1429-2=3.1429.
\end{aligned}
$$

对 $Q(s_1,a_2)$ 的梯度是它的 softmax 概率：

$$
\operatorname{softmax}_{a_2}=\frac{e^5}{e^1+e^3+e^5}\approx\frac{148.4132}{171.2170}\approx0.8668.
$$

取学习率 $\eta=0.1$ 做一次梯度下降，则

$$
Q(s_1,a_2)\leftarrow5-0.1\times0.8668\approx4.9133,
$$

下一步 $s_0$ 的贝尔曼目标变为 $0.9\times\max(1,3,4.9133)\approx4.4220$。单步仍高估，需要继续优化；若 $\alpha$ 增大，该动作被压得更快，但过大会同时压坏数据动作。若采用 BCQ，生成器只围绕数据动作 $a_0,a_1$ 生成少量候选，目标中不会直接查询 $a_2$ 的 $5$，因此避免了这次外推。

**IQL 的 expectile 与备份。** 在 $s_1$ 的数据动作值 $Q(s_1,a_0)=1$、$Q(s_1,a_1)=3$ 上取 $\tau=0.75$。设 $V\in(1,3)$，一阶条件为

$$
0.75(3-V)=0.25(V-1).
$$

展开得 $2.25-0.75V=0.25V-0.25$，所以 $V=2.5$。验证：左边 $0.75\times0.5=0.375$，右边 $0.25\times1.5=0.375$。该状态真实最优值为 $3$，均值为 $2$，expectile 落在二者之间。用 $V_\psi(s_1)=2.5$ 作为目标值（完全不查询 $Q(s_1,a_2)=5$）：

$$
\hat Q(s_0,a_0)=0+0.9\times2.5=2.25.
$$

这比真实值 $2.7$ **低** $0.45$（约 $16.7\%$），是有限 $\tau$ 未达到 $\max$ 导致的保守偏差；若 $\tau\to1$，$V\to3$；若 $\tau\to0.5$，$V\to2$，会更加保守。这个例子说明 IQL 用可控的向下偏差替换了不可控的 OOD 向上偏差。

**AWAC 的优势权重。** 仍取 $V(s_1)=2.5$，数据动作 $a_0,a_1$ 的优势分别为 $1-2.5=-1.5$ 和 $3-2.5=0.5$。取 $\lambda=1$（指数中为 $A/\lambda$），未归一化权重为

$$
w_0=e^{-1.5}\approx0.2231,\qquad w_1=e^{0.5}\approx1.6487.
$$

归一化后

$$
\frac{0.2231}{0.2231+1.6487}\approx0.119,\qquad
\frac{1.6487}{0.2231+1.6487}\approx0.881.
$$

由于这里对应不同动作，优势加权会明显提高 $a_1$ 在 $s_1$ 上的对数概率、压低 $a_0$。若 $\lambda$ 很小（或 $\beta$ 很大，例如 $A/\lambda$ 取 3 倍），高优势样本权重占比会超过 $99.7\%$，此时噪声或 Q 误差会主导梯度，因此实际实现需要裁剪、减最大值或归一化权重。

## 变体、比较与权衡

| 方法 | 核心保守机制 | 目标中的 OOD 动作查询 | 主要代价与超参 | 更适合的场景 | 典型失效模式 |
| --- | --- | --- | --- | --- | --- |
| BCQ | 生成模型采样候选并限制扰动来限制动作支撑 | 候选内仍查询 $Q$，但扰动和生成误差可能越出支撑 | 生成器训练、候选数 $N$、扰动上界 $\Phi_{\max}$ | 行为策略多模态、希望显式限制动作支撑 | 生成器漏模态；$N$ 太小漏好动作；$\Phi_{\max}$ 过大重新外推 |
| CQL | 在 TD 损失外加 log-sum-exp/线性正则，压低相对数据分布过高的 $Q$ | 备份仍可对全体动作取 $\max$，但高估项被惩罚 | 正则系数 $\alpha$、采样数 $M$、采样分布 | 通用离线 Q-learning 或 actor-critic，改动框架较少 | $\alpha$ 过大过度悲观；$\alpha$ 过小无效；采样近似有偏 |
| IQL | 在数据动作上做 expectile 回归估计 $V$，Q 目标只用 $V(s')$，策略用 AWR | 备份和策略权重不查询新动作；仅数据动作被监督 | expectile $\tau$、温度 $\beta$、额外 $V$ 网络 | 数据质量参差、希望稳定离线训练并做离线到在线 | $\tau$ 过大放大高值噪声；数据缺少好动作；无探索能力 |
| AWAC | TD critic 加优势指数加权行为克隆，支持在线继续更新 | critic 目标可能采样策略动作，线上策略可能采到 OOD | 温度 $\lambda$、critic 目标设计、replay buffer | 已有离线数据、计划继续在线交互的微调流程 | 权重爆炸或 Q 误差放大；在线初期策略采样不可靠 |

选择应从数据与评测条件出发：若动作维度低、行为多峰且能训练稳定生成模型，BCQ 的显式支撑约束更直观；若已有成熟的离策略 Q-learning 实现、数据覆盖较广且能承担动作采样，CQL 往往改动较小；若数据较脏、希望避开 $\max$ 查询并稳定提取策略，IQL 更简洁；若明确有离线预训练到在线微调流程，AWAC 更贴合，但需要严格监控在线初期 Q 值。无论选哪种，都应与行为克隆基线比较；在高质量示范、窄覆盖任务中，BC 可能已经很强，离线 RL 的收益并非自动成立（这一点在 [序列建模与偏好优化视角](unit:core.rl.offline.sequence) 中也有讨论）。

离线阶段不能只看训练集 TD 损失：应在独立数据集或模拟器上检查回报和稳定性，关注数据动作与采样 OOD 动作的 $Q$ 差、策略熵、优势权重有效样本数；若允许在线微调，则使用小流量、低学习率、保留离线正则与回退到行为策略的安全阀，同时比较离线估计与在线回报。FQE、OPE 与评估协议细节属于 [离线 RL 问题设定](unit:core.rl.offline.problem)。

## 成立条件、反例、误区与局限

1. **“保守越强越安全、性能越好。”** 反例：CQL 的 $\alpha$ 过大时数据动作的 $Q$ 也被压平，策略退化甚至接近均匀分布；IQL 的 $\tau$ 接近 1 时 $V$ 被少数高值噪声拉高；AWAC 的 $\lambda$ 过小时权重退化到极少数样本。保守性以偏差换方差，若偏差超过数据能支撑的信息，性能会低于行为克隆。

2. **“CQL 给每个 OOD 动作一个严格可信的上界或下界。”** log-sum-exp 离散精确形式只调节动作间相对值，整体平移 $Q$ 不改变该项；连续实现用采样近似，覆盖不到的采样区域不受直接约束。CQL 的理论保证依赖覆盖与函数逼近条件，且不同线性变体目标不同；把 CQL 当成自动给任意 OOD 动作赋可靠值会忽略 $\alpha$、采样分布和批量的敏感性。

3. **“IQL 完全消除了分布偏移。”** IQL 的训练目标不查询新动作，但 $V_\psi(s')$ 仍由函数逼近器在数据状态上估计，部署到未见状态仍会外推；数据只有低质量动作时，IQL 无法恢复缺失的高回报动作。有限 $\tau$ 的 expectile 是上侧统计量，高估噪声会获得更大权重，因此它只是减少了一类特定 OOD 查询误差。

4. **“expectile 就是分位数，或者就是最大值。”** 分位数回归使用 pinball 损失，expectile 使用非对称平方损失；以数据动作值 $\{1,3,5\}$ 为例，$\tau=0.75$ 的 expectile 为 $3.8$，而常见线性插值的 75% 分位数是 $4.0$。另一方面，有限 $\tau$ 的 expectile 小于数据上确界，只有在 $\tau\to1$ 时才接近最大值，且会放大噪声。

5. **“BCQ 的生成模型保证候选动作都在精确数据支撑内。”** VAE、GMM 只是近似行为分布，会漏模态或生成低密度动作；扰动项本身允许有界越界，$N$ 有限时候选集也可能漏掉好动作。因此 BCQ 的支撑约束是带超参的近似工程约束，不是严格集合约束。

6. **“AWAC 只是把低回报样本硬过滤掉。”** AWAC 使用连续的指数优势权重，并通过 $V(s)$ 做状态内中心化；温度 $\lambda$ 控制从软加权到接近硬加权的平滑过渡。在线阶段 critic 随新数据更新，权重分布也会变化，不能把离线阶段的重要性权重当作固定不变；指数权重会放大 Q 噪声和异常样本。

7. **“离线 RL 只要用了保守值方法就一定优于 BC。”** 数据覆盖不足时，任何值回归或生成模型都无法识别未出现动作的真实值；示范质量高、覆盖窄或奖励稀疏时，行为克隆是强基线，误调 $\alpha,\tau,\lambda$ 还会使方法退化。比较应在相同数据、相近容量、多个随机种子下报告离线评估与（若允许）在线微调结果，并明确数据覆盖与评估协议；不能把单个数据集上的最好回报写成普遍规律。

最根本的局限仍是覆盖：若目标策略所需的状态—动作没有支撑，所有方法只能依赖先验或归纳偏置，保守性可能表现为不可检出的偏差。行为分布估计错误会让 CQL 的数据基准、BCQ 的生成器和 IQL/AWAC 的数据权重一起偏斜。最后，长程任务中即便单步动作都在支撑内，复合误差仍会使访问状态偏离数据；局部值保守不能替代覆盖扩展、模型约束或在线交互。

## 前沿与开放问题

本模块绑定的原始来源集中在 2018–2021 年，另有 2020 年综述系统梳理离线 RL 的问题与开放方向。按“不编造论文、年份或来源”的要求，本页不虚构 2024 年后论文的标题、编号或性能数字；在本模块可核验来源中没有 2024 年后的原始条目，因此以下只列出已有来源指向的开放问题，并标注其证据性质：

1. **保守强度如何随局部覆盖自适应。** [CQL](source:cql-2020) 使用固定 $\alpha$ 对全状态施加正则，[IQL](source:iql-2021) 使用固定 $\tau$ 拟合 expectile；两者都未显式区分“状态附近数据充足”和“几乎没有数据”的状态。在局部覆盖差异大的数据上，固定超参可能在某些状态过度保守、另一些状态仍不足。如何结合不确定性、密度估计或分层验证调节保守性，是 [离线 RL 综述](source:offline-rl-tutorial-2020) 指出的开放方向。

2. **离线到在线的衔接与评估协议。** AWAC 风格的优势加权与 IQL 类方法常用于先离线后在线，但离线 Q 的校准、在线阶段保留多少离线正则、何时放宽约束，缺少统一规则；不同论文的数据、交互预算和评估环境不同，容易造成结论不可比。实践上需固定在线步数、探索噪声、replay 比例与评估频率，同时报告离线值估计与在线回报。

3. **值保守与序列建模、偏好优化的边界。** [Decision Transformer](source:decision-transformer-2021) 把离线 RL 改写为 return-to-go 条件下的序列建模，不显式做贝尔曼 $\max$；[DPO](source:dpo-2023) 把离线成对偏好数据直接用于策略优化，不需要环境交互和显式奖励模型。在相同数据与算力预算下，值保守、序列建模和偏好优化各自的优势边界仍缺乏统一比较：序列方法受目标回报可达性影响，偏好优化假设静态成对偏好，值方法受覆盖与 Bellman 误差影响。不能把某一视角的最佳结果写成对另一视角的普遍优越。

4. **LLM 规模动作空间中的保守值学习。** 当动作是词表 token 或整段文本时，$\log\sum_a e^{Q}$ 与 $\max_a Q$ 无法精确计算；IQL 的 expectile 也需要足够动作样本，而 LLM 离线日志通常只含少量文本动作或偏好对，状态—动作覆盖极稀疏。将离线值方法推广到 token 级或序列级、如何处理长程信用分配，以及如何与偏好优化结合，仍是开放问题。本文不对未经核验的 2024 年后具体工作、编号或指标作断言；若后续在 `sources.json` 增加相关条目，应按标题、作者、年份、发表状态与实验条件核对后再引用。

## 自测与面试追问

以下题目用于自测与模拟面试追问，**不是企业真题**；建议先独立作答，再看要点。

**概念题 1：为什么离线 Q-learning 在训练 TD 损失很低时仍可能学到差策略？**  
要点：贝尔曼目标中的 $\max$ 遍历整个动作空间，数据只约束支撑集；OOD 动作的高估可经自举回传，策略访问 OOD 状态后又扩大偏移。可结合“训练集 TD 误差小但离线评估回报低”的现象说明。

**推导题 2：写出离散 CQL 正则项对某个 $Q(s,a)$ 的梯度，并解释为什么减去数据动作期望能防止所有 $Q$ 一起坍塌。**  
要点：梯度为 $\operatorname{softmax}_{a'}Q(s,a')-\hat\pi_\beta(a\mid s)$。对所有 $Q$ 加常数不影响该项，因此它调节相对值；减去数据动作期望使数据动作能保持较高值，而低概率动作若过高会受到向下更新；TD 项提供绝对尺度。可补充连续采样近似、$\alpha$ 过大导致过度悲观。

**计算题 3：在 $s_1$ 的数据动作值为 $Q(s_1,a_0)=1$、$Q(s_1,a_1)=3$，取 $\tau=0.75$ 求 IQL 的 $V$；已知 $s_0$ 有数据转移（$r=0$、$s'=s_1$、$\gamma=0.9$），且未出现动作 $\hat Q(s_1,a_2)=5$。比较朴素备份与 IQL 的 $Q(s_0,a_0)$（真实值为 $2.7$）。**  
要点：由 $0.75(3-V)=0.25(V-1)$ 得 $V=2.5$；IQL 得 $Q(s_0,a_0)=0.9\times2.5=2.25$，比真实值低 $0.45$；朴素备份为 $0.9\times\max(1,3,5)=4.5$，比真实值高 $1.8$。解释 IQL 偏差来自有限 $\tau$ 未达到 $\max$，以及 $\tau\to1$ 或 $\tau\to0.5$ 的变化。

**计算题 4：两条数据动作的优势为 $-1.5$ 和 $0.5$，取 $\lambda=1$ 写出 AWAC 的未归一化与归一化权重；若 $\lambda$ 更小会发生什么？为什么需要裁剪？**  
要点：$e^{-1.5}\approx0.2231$、$e^{0.5}\approx1.6487$，归一化约 $0.119$、$0.881$；更小 $\lambda$ 使权重更尖锐，若指数放大 3 倍则高优势样本占比超过 $99.7\%$，少数样本或 Q 误差主导梯度，且可能数值溢出。实现需减最大值、归一化或裁剪并调节温度。

**设计题 5：你有一批离线日志（状态、动作、奖励、下一状态），希望训练策略并在有限在线流量中微调。请比较 CQL、IQL、AWAC 与行为克隆，并给出离线与在线验证方案。**  
要点：先检查数据覆盖与动作空间，建立 BC 强基线并确认日志中是否存在高回报动作。若已有离策略 Q-learning 设施且动作空间可采样，可用 CQL 并调 $\alpha$、动作采样数，同时监控过度悲观；若希望避免 $\max$ 查询、稳定利用数据，可用 IQL 并校准 $\tau$、$\beta$；若明确有在线微调阶段，AWAC 的优势加权加 critic 更新更自然，但需控制探索与 Q 误差。离线阶段在独立验证集、模拟器或 FQE 上评估，并检查策略熵、数据/OOD 动作的 Q 差和权重有效样本数；在线阶段采用小流量、低学习率、保留离线正则与回退行为策略，同时报告离线估计、在线回报和不确定性。对 LLM 或超大动作空间，需说明离散 log-sum-exp 的不可行，并参考序列建模与偏好优化单元。

## 参考资料与覆盖检查

- [Offline Reinforcement Learning: Tutorial, Review, and Perspectives on Open Problems](source:offline-rl-tutorial-2020)（Levine 等，2020 综述）：离线 RL 问题设定、分布偏移、方法分类与开放问题。
- [Off-Policy Deep Reinforcement Learning without Exploration](source:bcq-2018)（Fujimoto 等，2018）：BCQ 原始论文，用行为生成模型和候选扰动限制动作支撑。
- [Conservative Q-Learning for Offline Reinforcement Learning](source:cql-2020)（Kumar 等，2020，NeurIPS 2020 同行评议论文）：CQL 原始论文，提出 log-sum-exp 保守正则、连续动作处理与理论条件。
- [Offline Reinforcement Learning with Implicit Q-Learning](source:iql-2021)（Kostrikov 等，2021）：IQL 原始论文，提出 expectile 回归估计 $V$ 与优势加权行为克隆。
- [Decision Transformer: Reinforcement Learning via Sequence Modeling](source:decision-transformer-2021)（Chen 等，2021）：把离线 RL 改写为序列建模的代表工作，用于对照值保守路线与序列路线的边界。

本单元覆盖了知识要点：CQL 在 Bellman 误差外加入 log-sum-exp 项下压 OOD 动作值；IQL 用 expectile 回归估计 $V(s)$、计算优势并做优势加权行为克隆，不直接对 OOD 动作取 $\max$；AWAC 以优势指数权重加权最大似然，使高优势动作获得更高梯度；BCQ 用生成候选与有界扰动限制动作支撑；并比较了数据覆盖、保守程度、超参敏感度、离线评估与在线微调上的权衡。知识数据未绑定 AWAC 的独立来源，因此这里按方法机制说明而未虚构原始论文引用；若需复现其实验细节，应补充并核验原始出处。

边界划分：分布偏移形式化、行为策略与目标策略不一致及 OPE/FQE 见 [离线 RL 问题设定](unit:core.rl.offline.problem)；BC、DAgger、GAIL 与逆强化学习见 [模仿学习](unit:core.rl.offline.imitation)；Decision Transformer、DPO 等序列建模与偏好优化路线见 [序列建模与偏好优化视角](unit:core.rl.offline.sequence)。本页不重复这些单元的完整推导，只讨论值函数层的保守机制。

## 版本

- 复核日期：2026-12-24；状态：published。


**2024 年以后的相关来源（项目来源库延伸条目，用于前沿与边界对照）：**

- [Stanford CS234: Reinforcement Learning](source:cs234-2024)：斯坦福 CS234 强化学习课程（2024），提供值函数逼近、策略评估与稳定性问题的教学背景，可用于对照离线值方法的保守性设计。
