---
uid: core.rl.foundations.bellman
kind: unit
title: Bellman 方程与最优性
description: 从回报分步展开推导 Bellman 期望方程与最优方程，证明最优算子的压缩性，并用手算示例讲清值函数、贪心策略与优势函数。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

监督学习假设样本独立同分布，当前输出只影响当前损失；序列决策则不同，当前动作会改变下一状态，奖励可能延迟很久，早期选择的影响沿轨迹放大。直接最大化整条轨迹的回报会带来信用分配问题：到底该把最终奖励归功于哪一步？Bellman 的关键洞察是把长程目标写成一阶递归：状态价值等于立即奖励加折扣后的下一状态价值。这样，全局优化被转化为状态之间的一组局部一致性方程。

该思想贯穿强化学习与 LLM 后训练。把生成视为逐 token 决策时，序列级奖励通常只在结尾出现，训练需要价值估计、优势函数或相对基线来评价中间动作；GAE 就是多步 Bellman 误差的加权和。即使算法不显式训练 critic，“动作相对平均好多少”仍是核心量。因此必须理解 Bellman 方程的推导、成立条件与失效模式。

学完本单元应能：

1. 从 $G_t$ 的分步展开推出 $v_\pi$ 与 $q_\pi$ 的期望方程，说明 Markov 性、塔式期望和有界性各用在哪里。
2. 区分期望方程与最优方程，写出状态值、动作值及矩阵形式，解释 $\max$ 与期望为什么不能交换。
3. 证明 Bellman 算子为 $\gamma$-压缩，由 Banach 不动点定理得到唯一不动点、几何收敛率和残差停止准则。
4. 说明 $v^*$、$q^*$ 与贪心策略 $\pi^*$ 的关系，掌握优势 $A^\pi(s,a)=q^\pi(s,a)-v^\pi(s)$ 的零均值性质及其与 TD 误差、GAE 的联系。
5. 识别模型未知、非 Markov、$\gamma=1$、函数逼近与稀疏奖励下的失效条件。

## 先修、直觉与适用边界

先修是 [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp) 与 [概率论基础](topic:fnd.math.probability)；算法实现分别见 [值迭代与策略迭代](unit:core.rl.foundations.dp) 和 [蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td)，优势函数进入策略更新的方式见 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient)。

直觉图像是“剩余得分表”：在带折扣的有向图上，一个节点的价值等于从该节点继续走还能拿到的总分。若已知所有后继节点价值，当前价值只依赖立即得分以及下一步会去哪些节点。确定性最短路 $d(s)=\min_a\{c(s,a)+d(s')\}$ 是它的特例；随机情形多了对转移的期望，折扣则使长期收益逐渐衰减。

适用边界有三点。第一，默认当前状态已包含决定未来的全部信息；不满足 Markov 性时需用信念状态或历史表示。第二，默认转移与奖励模型 $P(s',r\mid s,a)$ 已知且精确，否则只能采样估计（下一单元）。第三，默认精确表格值函数；函数逼近会破坏压缩论证。本单元讨论的方程是定义或恒等式，压缩性与贪心最优性是依赖假设的定理，而非普遍经验规律。

## 严格定义、符号与假设

MDP 记为 $(S,A,P,R,\gamma)$。本文用联合分布写法 $P(s',r\mid s,a)=\Pr(S_{t+1}=s',R_{t+1}=r\mid S_t=s,A_t=a)$，它等价于简报中的 $P(r,s'|s,a)$；令 $r(s,a)=\sum_{s',r}rP(s',r\mid s,a)$。折扣回报、状态值与动作值定义为

$$
G_t=\sum_{k=0}^{\infty}\gamma^k R_{t+k+1},\qquad v_\pi(s)=\mathbb{E}_\pi[G_t\mid S_t=s],\qquad q_\pi(s,a)=\mathbb{E}_\pi[G_t\mid S_t=s,A_t=a].
$$

假设：状态与动作有限；奖励有界 $|R|\le R_{\max}$；$\gamma\in[0,1)$；策略 $\pi(a\mid s)$ 为平稳 Markov 策略；转移与奖励满足时间齐次 Markov 性。令 $\|f\|_\infty=\max_s|f(s)|$ 表示上确界范数。

| 符号 | 含义 | 关键关系 |
| --- | --- | --- |
| $P(s',r\mid s,a)$ | 转移与奖励的联合分布 | 必须保留联合信息，奖励可能与 $s'$ 相关 |
| $v_\pi, q_\pi$ | 策略 $\pi$ 的状态值、动作值 | $v_\pi(s)=\sum_a\pi(a\mid s)q_\pi(s,a)$ |
| $v^*, q^*$ | 最优状态值、动作值 | $v^*(s)=\max_a q^*(s,a)$ |
| $T_\pi$ | 策略评估 Bellman 算子 | 固定点 $v_\pi$，压缩系数 $\gamma$ |
| $T$ | Bellman 最优算子 | 固定点 $v^*$，压缩系数 $\gamma$ |
| $A^\pi(s,a)$ | 优势函数 | $A^\pi=q_\pi-v_\pi$，$\pi$ 下期望为零 |

定义与定理需分清：回报与值是定义；Bellman 期望方程是由定义和假设推出的恒等式；压缩性、唯一固定点与贪心最优性是在上述有限、有界、$\gamma<1$ 条件下成立的定理。

## 推导与证明

### 从回报展开到期望方程

先检查期望有界，保证后续级数可交换、可拆分：

$$
\mathbb{E}[|G_t|\mid S_t=s]\le\sum_{k=0}^{\infty}\gamma^kR_{\max}=\frac{R_{\max}}{1-\gamma}<\infty.
$$

由 $G_t=R_{t+1}+\gamma G_{t+1}$ 及条件期望的线性性：

$$
\begin{aligned}
v_\pi(s)
&=\mathbb{E}_\pi[G_t\mid S_t=s]\\
&=\mathbb{E}_\pi[R_{t+1}\mid S_t=s]+\gamma\mathbb{E}_\pi[G_{t+1}\mid S_t=s]\\
&=\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)\,r\\
&\quad+\gamma\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)\,\mathbb{E}_\pi[G_{t+1}\mid S_t=s,A_t=a,S_{t+1}=s',R_{t+1}=r]\\
&=\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma v_\pi(s')\right].
\end{aligned}
$$

第二步把对首步奖励与后续回报的期望拆开；第三步按动作分布和转移分布展开 $\mathbb{E}_\pi[\cdot\mid S_t=s]$；第四步使用 Markov 性：给定 $S_{t+1}=s'$ 后，$G_{t+1}$ 的条件分布不再依赖 $S_t,A_t,R_{t+1}$，且策略平稳，故条件期望恰为 $v_\pi(s')$。注意这里**没有 $\max$**，而是在动作上按 $\pi$ 加权平均。

同理，固定首动作后：

$$
q_\pi(s,a)=\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma\sum_{a'}\pi(a'\mid s')q_\pi(s',a')\right].
$$

两边同乘 $\pi(a\mid s)$ 并对 $a$ 求和，即得 $v_\pi(s)=\sum_a\pi(a\mid s)q_\pi(s,a)$，与定义相容。将前向转移压缩到状态空间，记 $P_\pi(s,s')=\sum_a\pi(a\mid s)\sum_rP(s',r\mid s,a)$、$r_\pi(s)=\sum_a\pi(a\mid s)r(s,a)$，则

$$
v_\pi=r_\pi+\gamma P_\pi v_\pi,\qquad (I-\gamma P_\pi)v_\pi=r_\pi.
$$

因为 $\|P_\pi\|_\infty=1$ 且 $\gamma<1$，有 $\rho(\gamma P_\pi)\le\gamma<1$，矩阵可逆且

$$
(I-\gamma P_\pi)^{-1}=\sum_{k=0}^{\infty}\gamma^kP_\pi^k,\qquad \|(I-\gamma P_\pi)^{-1}\|_\infty\le\frac{1}{1-\gamma}.
$$

这一展开说明策略评估是把多步奖励按 $\gamma^k$ 累加；也预示 $\gamma\to1$ 时数值条件会变差。

### 最优 Bellman 算子与压缩性

定义两个算子，作用于任意有界函数 $f:S\to\mathbb{R}$：

$$
(T_\pi f)(s)=\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma f(s')\right],
$$

$$
(Tf)(s)=\max_{a}\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma f(s')\right].
$$

**引理（压缩性）**。在有限动作集和 $\gamma\in[0,1)$ 下，$T_\pi$ 与 $T$ 都是 $\gamma$-压缩：对任意有界 $f,g$，

$$
\|T_\pi f-T_\pi g\|_\infty\le\gamma\|f-g\|_\infty,\qquad \|Tf-Tg\|_\infty\le\gamma\|f-g\|_\infty.
$$

证明：先看 $T_\pi$。对每个 $s$，

$$
\begin{aligned}
|(T_\pi f)(s)-(T_\pi g)(s)|
&\le\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)\,\gamma|f(s')-g(s')|\\
&\le\gamma\|f-g\|_\infty\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)
=\gamma\|f-g\|_\infty.
\end{aligned}
$$

对 $T$，记 $Q_f(s,a)=\sum_{s',r}P(s',r\mid s,a)[r+\gamma f(s')]$。利用不等式 $|\max_a x_a-\max_a y_a|\le\max_a|x_a-y_a|$，有

$$
|(Tf)(s)-(Tg)(s)|\le\max_a|Q_f(s,a)-Q_g(s,a)|\le\gamma\|f-g\|_\infty.
$$

对 $s$ 取最大即得结论。

**定理（不动点与收敛）**。有界函数空间在 $\|\cdot\|_\infty$ 下完备，$T_\pi$ 与 $T$ 都保持有界性（$\|Tf\|_\infty\le R_{\max}+\gamma\|f\|_\infty$），且为 $\gamma$-压缩，$\gamma<1$。由 Banach 不动点定理，二者各存在唯一不动点 $v_\pi$ 与 $v^*$，并且从任意初值 $v_0$ 出发的迭代 $v_{k+1}=T v_k$ 或 $v_{k+1}=T_\pi v_k$ 都满足

$$
\|v_k-v^*\|_\infty\le\gamma^k\|v_0-v^*\|_\infty.
$$

$v_\pi$ 是 $T_\pi$ 的不动点由上一节期望方程立即得到；唯一性保证它就是策略值。最优方程的不动点 $v^*$ 具有形式

$$
v^*(s)=\max_a\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma v^*(s')\right],
$$

以及动作值形式

$$
q^*(s,a)=\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma\max_{a'}q^*(s',a')\right],\qquad v^*(s)=\max_a q^*(s,a).
$$

### 为什么 v* 确实是最优值

设 $v^*$ 是 $T$ 的唯一不动点。对任意策略 $\pi$，逐点有 $T_\pi v^*\le Tv^*=v^*$。由于 $T_\pi$ 单调（$f\le g\Rightarrow T_\pi f\le T_\pi g$），归纳得 $T_\pi^k v^*\le v^*$。令 $k\to\infty$，左侧收敛到 $T_\pi$ 的唯一不动点 $v_\pi$，故 $v_\pi\le v^*$。

再定义贪心策略 $\pi^*(s)\in\arg\max_a Q_{v^*}(s,a)$。它在每个状态取到一个最大化动作，于是 $T_{\pi^*}v^*=Tv^*=v^*$；由 $T_{\pi^*}$ 固定点唯一性，$v_{\pi^*}=v^*$。因此 $v^*$ 就是所有策略中的最大状态值，且存在确定性平稳最优策略 $\pi^*(s)=\arg\max_a q^*(s,a)$。从任意 $(s,a)$ 出发先执行 $a$，随后按 $\pi^*$ 行动，得到

$$
q^*(s,a)=\sum_{s',r}P(s',r\mid s,a)\left[r+\gamma v^*(s')\right]\le v^*(s),
$$

且最优动作处取等号。这里 $\max$ 在动作选择处、期望在随机转移处：一般 $\max_a\mathbb{E}[\cdot]\ne\mathbb{E}[\max_a\cdot]$，因为后者允许在随机结果揭晓后再选动作，属于不同信息结构。

### 误差界与停止准则

若初始误差未知但有界，因 $\|v^*\|_\infty\le R_{\max}/(1-\gamma)$，取 $v_0=0$ 得

$$
\|v_k-v^*\|_\infty\le\frac{\gamma^kR_{\max}}{1-\gamma}.
$$

实际计算常用可在每步观察的 Bellman 残差判断停止。记 $r_k=\|Tv_k-v_k\|_\infty$，由压缩性：

$$
\|v^*-v_k\|_\infty\le\|Tv^*-Tv_k\|_\infty+\|Tv_k-v_k\|_\infty\le\gamma\|v^*-v_k\|_\infty+r_k,
$$

整理得 $\|v^*-v_k\|_\infty\le r_k/(1-\gamma)$。因此当残差 $r_k\le\varepsilon(1-\gamma)$ 时，可保证值误差不超过 $\varepsilon$。达到该精度所需迭代数约为

$$
k=O\!\left(\frac{\log(1/\varepsilon)}{\log(1/\gamma)}\right);
$$

$\gamma$ 接近 $1$ 时 $\log(1/\gamma)\approx1-\gamma$，迭代次数与 $1/(1-\gamma)$ 同阶增长。若奖励非负，$v_0=0$ 时 $T^k0$ 单调不减收敛到 $v^*$；一般有符号奖励不保证单调。

## 算法机制、优势函数与复杂度

已知模型时的基本机制是 Bellman 备份：对每个状态（或状态-动作对）用一步期望与最大化刷新旧值。下面给出值迭代的形式化描述，策略迭代与广义策略迭代的对比见下一单元。

```text
input: S, A, Prob(s_next, r given s, a), gamma in [0, 1), epsilon > 0
output: V approximating v*, greedy policy pi

initialize V(s) = 0 for all s in S
repeat
    for each s in S:
        for each a in A:
            Q(s, a) = sum over (s_next, r) of Prob(s_next, r given s, a) times (r + gamma times V(s_next))
        V_new(s) = max over a of Q(s, a)
    residual = max over s of abs(V_new(s) - V(s))
    V = V_new
until residual <= epsilon times (1 - gamma)
for each s in S:
    pi(s) = argmax over a of sum over (s_next, r) of Prob(s_next, r given s, a) times (r + gamma times V(s_next))
return V, pi
```

输入是完整模型与精度，输出是近似最优值及贪心策略；若只需值函数可省略最后一步。每轮对所有状态-动作枚举后继，时间复杂度 $O(|S||A||S'|)$，稠密转移时 $|S'|=|S|$，即 $O(|S|^2|A|)$；存储转移表 $O(|S|^2|A|)$，存 $V$ 需 $O(|S|)$。若直接解策略评估线性方程，时间为 $O(|S|^3)$、空间为 $O(|S|^2)$，但得到精确 $v_\pi$。迭代策略评估每轮同样 $O(|S||A||S'|)$。

实现时还需注意：第一，必须保留状态-动作转移的期望，不能用单样本替换，否则变成下一单元的 TD 估计，性质改变；第二，同步更新便于分析，原地异步更新在适当条件下也可收敛，但残差检查要用实际执行的备份定义；第三，存在多个并列最大动作时应固定一致的 tie-breaking 规则；第四，$|S|$ 大时“对所有状态扫描”不可行，且模型误差会直接进入固定点；第五，$\gamma\to1$ 或奖励量级大时注意浮点误差和条件数。

**优势函数**是连接 Bellman 方程与策略梯度的核心桥梁。定义为

$$
A^\pi(s,a)=q_\pi(s,a)-v_\pi(s),
$$

由 $v_\pi(s)=\sum_a\pi(a\mid s)q_\pi(s,a)$ 立即得到 $\sum_a\pi(a\mid s)A^\pi(s,a)=0$：在当前策略下，优势按动作概率加权平均为零，表示某动作比策略平均水平好多少。对最优值有 $q^*(s,a)\le v^*(s)=\max_{a'}q^*(s,a')$，故 $A^*(s,a)\le0$，且最优动作处 $A^*(s,a)=0$。

在策略 $\pi$ 下，一步 TD 误差 $\delta_t=R_{t+1}+\gamma V(S_{t+1})-V(S_t)$ 满足

$$
\mathbb{E}_\pi[\delta_t\mid S_t=s,A_t=a]=r(s,a)+\gamma\mathbb{E}[v_\pi(S_{t+1})\mid s,a]-v_\pi(s)=q_\pi(s,a)-v_\pi(s)=A^\pi(s,a).
$$

所以精确 $v_\pi$ 下的 TD 误差是优势的无偏估计；$V$ 由函数逼近或自举产生时会有偏差。广义优势估计沿轨迹加权多步 TD 误差：

$$
A^{\mathrm{GAE}(\gamma,\lambda)}_t=\sum_{l=0}^{\infty}(\gamma\lambda)^l\delta_{t+l},
$$

$\lambda=0$ 退化为一步 TD 误差（低方差、有偏），$\lambda=1$ 趋近蒙特卡洛回报减基线（无偏、高方差）。λ 在两者间插值，这也是下一单元偏差-方差权衡的具体形式。

## 手算示例

考虑两状态两动作 MDP，$\gamma=0.9$。所有转移确定，故 $P(s'\mid s,a)=1$ 且奖励固定：

| 状态 $s$ | 动作 $a$ | 奖励 $r$ | 下一状态 $s'$ |
| --- | --- | --- | --- |
| $s_0$ | $a_0$ | 1 | $s_0$ |
| $s_0$ | $a_1$ | 0 | $s_1$ |
| $s_1$ | $a_0$ | 2 | $s_1$ |
| $s_1$ | $a_1$ | 0 | $s_0$ |

先评估策略 $\pi_0$：$s_0$ 选 $a_0$，$s_1$ 选 $a_1$。方程为 $v(s_0)=1+0.9v(s_0)$ 与 $v(s_1)=0+0.9v(s_0)$，解得 $v_{\pi_0}=(10,9)$。计算动作值与优势：

- $s_0$：$q(s_0,a_0)=1+0.9\times10=10$，$q(s_0,a_1)=0+0.9\times9=8.1$，优势为 $(0,-1.9)$。
- $s_1$：$q(s_1,a_0)=2+0.9\times9=10.1$，$q(s_1,a_1)=0+0.9\times10=9$，优势为 $(1.1,0)$。

贪心改进后得到 $\pi_1$：$s_0$ 保持 $a_0$，$s_1$ 改选 $a_0$。评估 $\pi_1$：$v(s_0)=1+0.9v(s_0)\Rightarrow10$，$v(s_1)=2+0.9v(s_1)\Rightarrow20$，价值从 $(10,9)$ 改善为 $(10,20)$。此时 $s_0$ 处 $q(s_0,a_1)=0.9\times20=18>10$，再贪心得到 $\pi_2=(a_1,a_0)$，评估得 $v(s_0)=0.9\times20=18$、$v(s_1)=20$。验证最优优势：$s_0$ 的 $q^*=(17.2,18)$、$A^*=(-0.8,0)$；$s_1$ 的 $q^*=(20,16.2)$、$A^*=(0,-3.8)$，全部非正且最优动作处为零。注意 $s_0$ 的立即奖励 $1$ 高于 $a_1$ 的 $0$，但因为 $a_1$ 通向更高价值的 $s_1$，延迟收益使最优动作反而奖励更低，这否定了“只比立即奖励”的直觉。

再看值迭代，初始 $V_0=(0,0)$，按 $T$ 同步更新（表中分量为 $(V(s_0),V(s_1))$）：

| 迭代 $k$ | $V_k(s_0)$ | $V_k(s_1)$ |
| --- | --- | --- |
| 0 | 0 | 0 |
| 1 | 1 | 2 |
| 2 | 1.9 | 3.8 |
| 3 | 3.42 | 5.42 |
| 4 | 4.878 | 6.878 |
| 5 | 6.1902 | 8.1902 |

以 $k=2$ 为例：$s_0$ 处 $a_0$ 给出 $1+0.9\times1=1.9$，$a_1$ 给出 $0.9\times2=1.8$，取 $1.9$；$s_1$ 处 $a_0$ 给出 $2+0.9\times2=3.8$，$a_1$ 给出 $0.9\times1=0.9$，取 $3.8$。到 $k=5$ 时，值误差为 $|18-6.1902|=|20-8.1902|=11.8098$，而理论界 $\gamma^5\|V_0-V^*\|_\infty=0.59049\times20=11.8098$ 恰好取等；残差 $\|TV_5-V_5\|_\infty=|9.37118-8.1902|=1.18098$，除以 $1-\gamma=0.1$ 同样给出 $11.8098$。这个例子还说明：对 $V_5$ 做贪心已得到最优策略 $\pi_2$，尽管值离收敛还很远；策略正确性与值精度是两个不同问题。

## 变体、比较与权衡

| 对象 | 算子 | 固定点 | 压缩系数 | 典型用途与说明 |
| --- | --- | --- | --- | --- |
| 策略评估 | $(T_\pi f)(s)=\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)[r+\gamma f(s')]$ | $v_\pi$ | $\gamma$ | 评估固定策略；线性方程与迭代法均可用 |
| 最优状态值 | $(Tf)(s)=\max_a\sum_{s',r}P(s',r\mid s,a)[r+\gamma f(s')]$ | $v^*$ | $\gamma$ | 值迭代、规划；每步做 $\max$ |
| 最优动作值 | $(T_Q Q)(s,a)=\sum_{s',r}P(s',r\mid s,a)[r+\gamma\max_{a'}Q(s',a')]$ | $q^*$ | $\gamma$ | Q 值迭代；为无模型 Q 学习提供目标形式 |
| 熵正则松弛 | $(T_\tau f)(s)=\tau\log\sum_a\exp\left(\frac{1}{\tau}\sum_{s',r}P(s',r\mid s,a)[r+\gamma f(s')]\right)$ | 软最优值 | $\gamma$ | 鼓励随机性，是 KL/熵正则策略优化的理想化形式 |

上表说明为何有“先评估后改进”与“直接取最大”两条路线：策略评估固定 $\pi$，把 Bellman 期望方程当线性系统解；值迭代把 $\max$ 内建到算子中，直接求最优不动点。若模型未知，只能用采样近似期望：蒙特卡洛用完整回报替代递归目标，TD 用一步自举近似 $v_\pi$，二者都不能再宣称每步是精确 Bellman 备份。若状态空间巨大或连续，则用参数化函数拟合 $v_\theta$ 或 $q_\theta$，Bellman 方程只作为训练目标（如均方 Bellman 误差），此时投影与采样破坏了 $\|\cdot\|_\infty$ 上的全局压缩性，需额外分析。

另外，非折扣情形要换目标：有限时域用 $v_k(s)=\max_a\sum_{s',r}P(s',r\mid s,a)[r+\gamma v_{k-1}(s')]$，从终端条件反向递推，步数 $k$ 有限故无需 $\gamma<1$；proper 的随机最短路也可在吸收态边界下定义；平均奖励准则需改用相对值方程 $\rho+h(s)=\max_a\sum_{s',r}P(s',r\mid s,a)[r+h(s')]$，其收缩性需在 span 半范数或不可约性假设下讨论，且 $h$ 只确定到常数。强化学习算法选择可概括为：小规模有限已知模型选精确动态规划；模型未知但有样本选 MC/TD；规模大且需泛化选函数逼近并警惕偏差与稳定性；LLM 这类确定性 token 转移、稀疏终局奖励的场景，常以有限时域、$\gamma=1$ 的序列决策来建模，再用近似 critic 或组内相对基线估计优势。

## 成立条件、反例、误区与局限

1. **误区：$\max$ 与期望可交换。** 一般 $\max_a\sum_{s',r}P(s',r\mid s,a)[r+\gamma f(s')]$ 不等于 $\sum P\max_a$。若交换，等价于先观察随机结果再选动作，信息结构不同。Bellman 最优方程中 $\max$ 位于动作外层，期望位于转移内层，不能随意调换。

2. **误区：对任意值函数贪心就是最优。** 若随手取 $f=0$，可能选中立即奖励高但长期差的动作。仅当 $f=v^*$ 时贪心策略由不动点论证保证最优；从一般策略出发，需先精确评估得到 $q_\pi$，再由策略改进定理逐步提升，而且单步改进未必一步到达全局最优（手算示例中 $\pi_0\to\pi_1\to\pi_2$）。

3. **误区：Bellman 残差小就代表值误差小，不需要 $(1-\gamma)^{-1}$。** 截断因子在 $\gamma$ 接近 $1$ 时可达几十到上百倍；本单元示例残差 $1.18098$ 对应误差 $11.8098$。在函数逼近中更糟：仅在采样状态上小的残差不能控制全状态误差，投影 Bellman 算子不一定是压缩映射，on-policy 与 off-policy 混合可能发散（经典“致命三角”现象）。

4. **误区：$T$ 在 $\gamma=1$ 也总是压缩并唯一收敛。** 取单状态、唯一动作、奖励恒为 $0$ 的自环：$(Tf)(s)=f(s)$，任意常数函数都是固定点，唯一性与几何收敛都不成立；若奖励为正，无穷回报发散。无折扣必须靠有限时域、吸收终止、proper 条件或平均奖励/相对值框架补足。

5. **误区：Bellman 方程本身解决学习与探索。** 它假定模型已知且做精确期望，不包含采样、探索或数据分布；这些问题分别由下一单元的蒙特卡洛、TD 与探索策略处理。即使值估计准确，策略训练仍面临探索不足与奖励设计问题，奖励只是代理目标。

6. **误区：忽略 Markov 性或把奖励与下一状态分开。** 若当前状态遗漏历史信息，两个轨迹在同一观察状态下对未来的条件分布不同，$v_\pi(s)$ 无法压缩历史，Bellman 递推失效；需用信念状态（POMDP）或历史特征。另若奖励依赖 $s'$，只建模 $P(s'\mid s,a)$ 与独立奖励均值 $r(s,a)$ 会丢失相关性，导致 $q$ 估计偏差，应保留联合 $P(s',r\mid s,a)$。

7. **误区：优势一定非负。** 对任意策略 $\pi$，$A^\pi$ 按 $\pi(a\mid s)$ 加权平均为零，完全可能为负；对最优策略反而是 $A^*(s,a)\le0$，只有最优动作取零。若符号写反或基线不一致，策略梯度方向会完全相反。

## 前沿与开放问题

需要说明来源边界：本单元参考来源包括 2018 年教材、2018 年教学文档、2024 年课程材料与同行评议基础文献，`sources.json` 未绑定 2024 年之后的论文条目。为遵守“不编造论文、年份与来源”的要求，这里只列出可从 [Stanford CS234 (2024)](source:cs234-2024) 与 [Sutton 和 Barto (2018)](source:sutton-barto-2018) 的框架自然延伸的开放问题，不虚构具体文献。

1. **近似 Bellman 备份的误差证书。** 在深度值函数或 LLM token 级 MDP 中，$|S|$ 随长度指数增长、$|A|$ 是词表规模，精确 $T$ 无法计算；采样备份引入方差，函数逼近破坏压缩性。如何给出可验证的 Bellman 残差界、控制高估偏差、在离线数据覆盖不足时定义悲观备份，仍是核心开放问题。

2. **稀疏终局奖励下的优势估计。** LLM 对齐常只有序列结束奖励，折扣取 $1$ 且时域有限，优势依赖价值估计或组内相对基线。GAE 的 $\lambda$ 如何随长度、策略偏移和奖励尺度选择？无 critic 方法是否仍有可证明的方差缩减？这些问题需在分布偏移和截断长度下分析，当前仍缺少统一保证。相关值函数与策略梯度背景可参考 [Spinning Up in Deep RL](source:spinningup-2018)。

3. **非标准目标下的算子性质。** 熵/KL 正则对应软 Bellman 算子（上表），其压缩性依赖有限动作与有界奖励；风险敏感、分布式、约束 MDP 与多智能体情形下，是否存在唯一固定点、如何定义相对值、逼近误差如何传播，仍有大量理论与算法问题。特别是把多轮工具调用或长思维链建模为 MDP 时，状态表示与终止条件的设计本身仍是一个开放建模问题。

## 自测与面试追问

以下为自测题与答案要点，不是企业真题。

1. **写出 $v_\pi$ 的 Bellman 期望方程，并指出推导中哪些步骤用了 Markov 性。** 要点：$v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}P(s',r\mid s,a)[r+\gamma v_\pi(s')]$；把首步奖励展开用条件期望线性性；将 $G_{t+1}$ 条件期望化为 $v_\pi(s')$ 用了 Markov 性与时间齐次平稳策略；级数可拆依赖 $|R|\le R_{\max},\gamma<1$。

2. **对上面的两状态例子，策略 $\pi_0=(a_0,a_1)$ 的 $v,q,A$ 是什么？一次贪心改进得到什么？** 要点：$v=(10,9)$；$s_0$ 的 $q=(10,8.1)$、$A=(0,-1.9)$；$s_1$ 的 $q=(10.1,9)$、$A=(1.1,0)$；改进后 $\pi_1=(a_0,a_0)$，值为 $(10,20)$，继续改进才到 $\pi_2=(a_1,a_0)$ 与 $v^*=(18,20)$。

3. **证明 $T$ 是 $\gamma$-压缩，并说明值迭代从 $V_0=0$ 两步后的误差上界。** 要点：用 $|\max x_a-\max y_a|\le\max|x_a-y_a|$ 与转移概率归一；得 $\|Tf-Tg\|_\infty\le\gamma\|f-g\|_\infty$。示例中 $V_2=(1.9,3.8)$，$\|V_2-V^*\|_\infty=16.2\le\gamma^2\|V_0-V^*\|_\infty=0.81\times20=16.2$，恰好取等。

4. **优势函数为什么适合做策略梯度的权重？它与 TD 误差的关系是什么？** 要点：$A^\pi$ 度量动作相对策略平均的优劣，$\sum_a\pi(a\mid s)A^\pi(s,a)=0$ 使基线不改变梯度期望；精确 $v_\pi$ 下 $\mathbb{E}_\pi[\delta_t\mid s,a]=A^\pi(s,a)$；GAE 对多步 $\delta$ 加权，$\lambda$ 控制偏差-方差。注意对最优策略 $A^*\le0$，与“优势总是正的”相反。

5. **实现残差停止准则时，为什么阈值是 $\varepsilon(1-\gamma)$？$\gamma$ 从 $0.99$ 改为 $0.999$ 会怎样？** 要点：由 $\|v^*-v_k\|_\infty\le\|Tv_k-v_k\|_\infty/(1-\gamma)$；阈值 $\varepsilon(1-\gamma)$ 保证误差不超过 $\varepsilon$。$\gamma$ 增大使收敛率 $\gamma^k$ 变慢、所需迭代约按 $1/(1-\gamma)$ 增长，线性方程条件数上界也从 $100$ 增至 $1000$，且策略更重视长期后果，最优策略本身可能改变。

## 参考资料与覆盖检查

- [Sutton 和 Barto (2018)《Reinforcement Learning: An Introduction》第 2 版](source:sutton-barto-2018)：MDP、Bellman 期望/最优方程、动态规划与压缩视角的权威教材表述。
- [Stanford CS234 (2024) Reinforcement Learning 课程](source:cs234-2024)：值函数、Bellman 备份、策略评估与策略梯度的课程讲义。
- [OpenAI Spinning Up in Deep RL (2018)](source:spinningup-2018)：值函数、优势函数与深度强化学习算法的教学背景。

覆盖检查：本单元覆盖简报全部要点——$v_\pi$ 的分步展开（“推导与证明”首节）、$T$ 的 $\gamma$-压缩与 Banach 不动点唯一性（同节引理与定理）、$q^*$ 与 $v^*$ 及贪心策略关系（最优性小节）、优势 $A(s,a)=Q(s,a)-V(s)$ 及其与策略梯度/GAE 的联系（算法机制小节）。边界划分：MDP 定义、POMDP 与奖励塑形在 [MDP、回报与马尔可夫性](unit:core.rl.foundations.mdp)；值迭代/策略迭代的详细算法比较与广义策略迭代在 [值迭代与策略迭代](unit:core.rl.foundations.dp)；蒙特卡洛、TD(0)、TD(λ) 与探索在 [蒙特卡洛、TD 与探索基础](unit:core.rl.foundations.mc-td)；策略梯度、PPO 与 LLM 对齐应用在 [策略梯度与 LLM 对齐](topic:core.rl.policy-gradient) 与 [大模型强化学习](topic:core.rl.llm-rl)。版本：frontmatter 的 `reviewed` 为实际复核日期 2026-12-24，本页公式、示例数值与来源均已按该日期版本核对。
