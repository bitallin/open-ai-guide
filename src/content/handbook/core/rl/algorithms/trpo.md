---
uid: core.rl.algorithms.trpo
kind: unit
title: TRPO：信任域与单调改进
description: 从策略性能下界推导 TRPO 的信任域目标，讲清共轭梯度、Fisher 向量积与回溯线搜索的完整算法及复杂度，并说明它为何被 PPO 的一阶裁剪简化所取代。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

普通策略梯度（REINFORCE）用 $\nabla_\theta \eta(\theta)=\mathbb{E}[\nabla_\theta\log\pi_\theta(a|s)A^\pi(s,a)]$ 更新参数，但步长极难设定。步长过小，训练缓慢；步长过大，参数空间中一个看似不大的移动，可能让动作分布发生剧烈变化，新策略进入旧优势估计完全不适用的区域，性能骤降且难以恢复。问题的根源在于：策略梯度的局部线性近似只在小范围内可信，而参数欧氏距离并不能衡量策略行为改变了多少。

TRPO（Trust Region Policy Optimization）的回答是：把“每一步能改多少”从参数步长改为策略分布之间的距离，用 KL 散度定义信任域，并从一个可证明的性能下界出发，在信任域内最大化优势的替代目标。它的理论保证了（在精确期望与精确求解条件下）策略性能单调不降，实践中用共轭梯度与线搜索近似求解。学完本单元，你应能：

- 写出 TRPO 的替代目标、平均 KL 约束，并解释每个符号与假设；
- 从性能差分恒等式推导 TRPO 使用的对数单调改进下界；
- 推导自然梯度方向 $F^{-1}g$，说明 Fisher 矩阵为何比欧氏梯度更符合策略几何；
- 描述共轭梯度、Fisher 向量积和回溯线搜索的完整流程，并估算时间与空间复杂度；
- 说明 TRPO 在什么条件下有效、为何迁到大模型代价高昂，以及它如何演化为 PPO 的一阶裁剪目标。

## 先修与直觉

学习本单元前，应掌握[策略梯度](topic:core.rl.policy-gradient)中的目标函数、优势函数与重要性采样，以及[神经网络](topic:fnd.dl.neural)的反向传播与自动微分。上一单元[值函数近似与 DQN](unit:core.rl.algorithms.dqn)处理的是离散动作值函数；本单元进入 on-policy 策略优化，下一单元 [PPO](unit:core.rl.algorithms.ppo)会把这里的二阶机制简化为一阶裁剪。

直觉上，把优化想象成在弯曲山坡上找路。欧氏梯度只根据“脚下最陡方向”迈固定长度，但山坡曲率在不同方向差异很大，同样长度的步子可能一步跨过山脊。KL 约束相当于规定“这一步之后，你的行走习惯（动作分布）最多改变多少”，Fisher 矩阵则描述策略对参数变化的局部敏感度：参数方向若会让分布剧变，就应少走一点；若分布变化很小，就可多走一点。于是信任域在分布空间里是均匀的，在参数空间里却是被 Fisher 矩阵拉伸的椭球。

这一直觉有明确边界：Fisher 度量和 KL 二次模型都只是局部近似，只在较小 KL 范围内可靠；下界中的常数依赖最大优势与折扣因子。此外，实际算法用平均 KL 和采样估计替换理论中的最大 KL 与精确期望，因此“单调”是理论性质，工程实现只是近似单调。

## 严格定义、符号与假设

考虑折扣马尔可夫决策过程 $(\mathcal{S},\mathcal{A},P,r,\gamma,\rho_0)$。策略 $\pi_\theta(a|s)$ 是可微的随机策略，$\gamma\in(0,1)$。定义折扣回报 $\eta(\theta)=\mathbb{E}_{\tau\sim\pi_\theta}[\sum_{t=0}^{\infty}\gamma^t r(s_t,a_t)]$。状态访问分布有两种约定：归一化的 $\rho_\theta^{\mathrm{norm}}(s)=(1-\gamma)\sum_{t=0}^{\infty}\gamma^t P(s_t=s)$，以及本单元采用的非归一化形式

$$
\rho_\theta(s)=\sum_{t=0}^{\infty}\gamma^t P(s_t=s\mid\pi_\theta),\qquad \sum_s \rho_\theta(s)=\frac{1}{1-\gamma}.
$$

优势函数定义为 $A_\theta(s,a)=Q_\theta(s,a)-V_\theta(s)$，其中 $V_\theta(s)=\mathbb{E}_\pi[\sum_{t=0}^\infty\gamma^t r(s_t,a_t)\mid s_0=s]$，$Q_\theta(s,a)=r(s,a)+\gamma\sum_{s'}P(s'|s,a)V_\theta(s')$。它满足 $\sum_a\pi_\theta(a|s)A_\theta(s,a)=0$。

令 $\pi_{\theta_{\mathrm{old}}}$ 为采样时的旧策略。TRPO 的替代目标与平均 KL 散度为

$$
L_\theta(\theta')=\eta(\theta)+\sum_s \rho_\theta(s)\sum_a \pi_{\theta'}(a|s)A_\theta(s,a),
$$

$$
\bar D_{KL}(\theta,\theta')=\mathbb{E}_{s\sim \rho_\theta^{\mathrm{norm}}}\left[D_{KL}\!\left(\pi_\theta(\cdot|s)\,\|\,\pi_{\theta'}(\cdot|s)\right)\right],
$$

其中 $D_{KL}(p\|q)=\sum_a p(a)\log\frac{p(a)}{q(a)}$。当 $\theta'=\theta$ 时 $L_\theta(\theta)=\eta(\theta)$。TRPO 求解的问题可写作

$$
\max_{\theta'}\ \mathbb{E}_{s,a\sim\pi_{\theta_{\mathrm{old}}}}\!\left[\frac{\pi_{\theta'}(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}A_{\theta_{\mathrm{old}}}(s,a)\right]\quad \text{s.t.}\quad \bar D_{KL}(\theta_{\mathrm{old}},\theta')\le\delta,
$$

其中 $\delta$ 是信任域半径。该目标的理论依据需要如下假设：策略概率为正且对数可微；期望与折扣回报有限；理论上按最大 KL 与真实优势推导，而工程实现用采样估计与平均 KL 代替。

| 符号 | 含义 | 备注 |
| --- | --- | --- |
| $\theta,\theta'$ | 旧策略与新策略参数 | 维度记为 $P$ |
| $\eta(\theta)$ | 折扣期望回报 | 优化最终目标 |
| $\rho_\theta(s)$ | 未归一化状态访问 | 总和为 $1/(1-\gamma)$ |
| $A_\theta(s,a)$ | 优势函数 | $\lvert A\rvert\le\epsilon$ |
| $L_\theta(\theta')$ | 一阶替代目标 | $L_\theta(\theta)=\eta(\theta)$ |
| $\bar D_{KL}$ | 状态平均 KL 散度 | 实践中由样本估计 |
| $\delta$ | 信任域半径 | 常见取值约 $0.01$ |
| $F$ | Fisher 信息矩阵 | $P\times P$ 半正定 |
| $g$ | 策略梯度 | $\nabla_\theta L_\theta(\theta)$ |

## 单调改进下界推导

先证明性能差分恒等式。设两策略 $\pi$ 与 $\pi'$，从 $s_0\sim\rho_0$ 出发。对 $\tau\sim\pi'$ 的轨迹，利用 $A_\pi(s,a)=r(s,a)+\gamma\mathbb{E}_{s'\sim P}[V_\pi(s')]-V_\pi(s)$ 得

$$
\begin{aligned}
\mathbb{E}_{\tau\sim\pi'}\!\left[\sum_{t=0}^{\infty}\gamma^t A_\pi(s_t,a_t)\right]
&=\mathbb{E}_{\pi'}\!\left[\sum_{t=0}^{\infty}\gamma^t\big(r(s_t,a_t)+\gamma V_\pi(s_{t+1})-V_\pi(s_t)\big)\right]\\
&=\eta(\pi')-V_\pi(s_0)\\
&=\eta(\pi')-\eta(\pi),
\end{aligned}
$$

这里用了望远镜求和 $\mathbb{E}_{\pi'}[\sum_{t=0}^\infty\gamma^t(V_\pi(s_t)-\gamma V_\pi(s_{t+1}))]=V_\pi(s_0)$，并要求 $V_\pi$ 有界以令无穷远处极限为零。按状态访问汇总得到

$$
\eta(\pi')-\eta(\pi)=\sum_s \rho_{\pi'}(s)\sum_a \pi'(a|s)A_\pi(s,a).
$$

把右侧拆成替代目标增量与状态分布偏差：

$$
\eta(\pi')-\eta(\pi)-\big(L_\pi(\pi')-\eta(\pi)\big)=\sum_s\big(\rho_{\pi'}(s)-\rho_\pi(s)\big)\underbrace{\sum_a\pi'(a|s)A_\pi(s,a)}_{=:\bar A_\pi(s,\pi')}.
$$

因为 $|A_\pi(s,a)|\le\epsilon$，所以 $|\bar A_\pi(s,\pi')|\le\epsilon$。另一方面，两个策略产生相同动作时可用相同随机种子耦合，单步动作不匹配的概率不超过 $\delta_{TV}=\max_s D_{TV}(\pi(\cdot|s),\pi'(\cdot|s))$，到第 $t$ 步累计不匹配概率不超过 $t\delta_{TV}$。于是状态访问分布之差满足

$$
\sum_s|\rho_{\pi'}(s)-\rho_\pi(s)|\le\sum_{t=0}^{\infty}\gamma^t\cdot 2t\,\delta_{TV}=\frac{2\gamma}{(1-\gamma)^2}\delta_{TV}.
$$

结合 Pinsker 不等式 $D_{TV}(p,q)\le\sqrt{\frac12 D_{KL}(p\|q)}\le\sqrt{D_{KL}(p\|q)}$，得到 TRPO 的核心下界（Schulman 等，2015）：

$$
\eta(\pi')\ge L_\pi(\pi')-C\max_s\sqrt{D_{KL}\big(\pi(\cdot|s)\|\pi'(\cdot|s)\big)},\qquad C=\frac{2\epsilon\gamma}{(1-\gamma)^2}.
$$

令 $M_\pi(\pi')$ 为右端。若精确最大化 $M_\pi(\pi')$ 得到 $\pi_{\mathrm{new}}$，则

$$
\eta(\pi_{\mathrm{new}})\ge M_\pi(\pi_{\mathrm{new}})\ge M_\pi(\pi)=\eta(\pi),
$$

最后一个等号使用 $L_\pi(\pi)=\eta(\pi)$ 与 $D_{KL}(\pi\|\pi)=0$。这就是“近似策略迭代的单调改进”含义。需要强调：这里的 $\max_s$ 是逐状态最大 KL，工程中用平均 KL $\bar D_{KL}$ 约束是更宽松的替代，不自动继承严格保证；而若使用每步固定的硬约束 $\delta$，只有在更新确实优化了替代目标且 $\delta$ 足够小时，才能推出不超过 $C\sqrt\delta$ 的潜在回退。实际中把 $\delta$ 取得较小并配合线搜索，使单调性成为强经验倾向而非无条件定理。

## 算法机制、复杂度与伪代码

在旧策略处对替代目标与 KL 约束做局部展开。记 $g=\nabla_{\theta'}L_{\theta}(\theta')|_{\theta'=\theta}$。对策略梯度有

$$
g=\mathbb{E}_{s\sim\rho_\theta,a\sim\pi_\theta}\big[\nabla_\theta\log\pi_\theta(a|s)A_\theta(s,a)\big].
$$

KL 在 $\theta'=\theta$ 处的梯度为零，Hessian 恰为 Fisher 信息矩阵（状态分布由旧策略固定）：

$$
F=\mathbb{E}_{s\sim\rho_\theta}\mathbb{E}_{a\sim\pi_\theta}\big[\nabla_\theta\log\pi_\theta(a|s)\nabla_\theta\log\pi_\theta(a|s)^\top\big].
$$

因此在 $\theta'=\theta+\Delta$ 处有 $L_\theta(\theta')\approx L_\theta(\theta)+g^\top\Delta$，$\bar D_{KL}(\theta,\theta')\approx\frac12\Delta^\top F\Delta$。求解线性化问题 $\max_\Delta g^\top\Delta$ s.t. $\frac12\Delta^\top F\Delta\le\delta$，拉格朗日乘子给出

$$
\Delta^*=\sqrt{\frac{2\delta}{g^\top F^{-1}g}}\,F^{-1}g.
$$

这就是自然梯度步；它等价于把欧氏梯度用 $F^{-1}$ 预条件，使参数移动在 Fisher 度量下各向同性。直接构造 $F$ 需 $O(P^2)$ 内存，求逆需 $O(P^3)$ 时间，对亿级参数不可行。TRPO 的实用机制分三层：

1. **用共轭梯度（CG）解 $Fx=g$**：只需 Fisher 向量积而非显式 $F$。利用 KL 的 Hessian-vector product 恒等式
$$
Fv=\nabla_\theta\Big[\big(\nabla_\theta\bar D_{KL}(\theta_{\mathrm{old}},\theta)\big)^\top v\Big]\Big|_{\theta=\theta_{\mathrm{old}}},
$$
   即对“KL 梯度与向量 $v$ 的内积”再求一次梯度。一次 Fvp 约等于一次前向加两次反向的开销，CG 通常迭代 $K$ 次（实际常取 10 到 20 次，或直到残差足够小）。近似解 $x\approx F^{-1}g$ 只需保存若干长度为 $P$ 的向量，内存 $O(P)$。
2. **缩放步长**：令 $\Delta=\sqrt{\frac{2\delta}{x^\top F x}}\,x$，使二次 KL 模型正好等于 $\delta$。若 CG 精确，$x^\top Fx=g^\top F^{-1}g$，与解析步一致；近似时用 $x^\top Fx$ 自行校准。
3. **回溯线搜索**：完整自然步可能因二阶近似误差让真实 KL 略超 $\delta$，或替代目标未提升。按 $\theta_j=\theta_{\mathrm{old}}+\alpha^j\Delta$ 生成候选（$\alpha\in(0,1)$，常取 $0.5$ 或 $0.8$），选择首个同时满足“替代目标增量大于零”且“实测 KL 不超过阈值”的候选；若全部失败则保持旧参数。每步需要重新采样 on-policy 数据并估计优势（常见用 GAE），旧策略在整次更新中冻结。

```text
输入: 旧参数 θ_old, 信任域半径 δ, CG 最大迭代数 K, 回溯系数 α, 采样器
输出: 新参数 θ_new
1. 用 π_θold 采样轨迹, 估计优势 A(s,a), 固定旧策略
2. 计算策略梯度 g 与替代目标 L(θ)
3. 定义 KL(θ) 与 Fisher 向量积 Fvp(v)
4. 用共轭梯度解 F x ≈ g, 得到近似自然方向 x
5. 计算 s = sqrt(2δ / (x^T Fvp(x))), 令 Δ = s x
6. for j = 0, 1, 2, ...:
7.     θ_cand = θ_old + α^j Δ
8.     计算 L(θ_cand) 与实测 KL(θ_old, θ_cand)
9.     if L(θ_cand) > L(θ_old) 且 KL <= δ:
10.        θ_new = θ_cand; 接受更新; break
11. if 没有候选被接受: θ_new = θ_old
12. return θ_new
```

复杂度方面，设参数量为 $P$、每轮采样量 $B$、轨迹长度 $T$、CG 迭代数为 $K$、线搜索评估次数为 $J$。采样与优势估计约 $O(BT)$；梯度与一次 Fvp 的开销与反向传播同阶，记单次约 $C_{\mathrm{grad}}$；总时间约为 $O(BT\cdot C_{\mathrm{step}} + K C_{\mathrm{grad}} + J C_{\mathrm{eval}})$，即每轮至少花费 $K$ 次反向传播量级，明显高于普通策略梯度的一阶更新；额外空间为 $O(P)$ 量级（CG 向量与参数），避免了 $O(P^2)$ 的 Fisher 矩阵存储。还需注意 on-policy 采样无法像 off-policy 算法那样大量复用旧数据，样本效率与二阶开销共同构成主要瓶颈。

## 手算示例：二参数策略的一步信任域更新

考虑单状态三动作的上下文赌博机，动作分布为 softmax：$\pi_\theta(a)=\mathrm{softmax}([\theta_1,\theta_2,0])_a$。设旧参数 $\theta_{\mathrm{old}}=(0,0)$，故 $\pi_{\mathrm{old}}=(1/3,1/3,1/3)$。优势估计取 $A=(2,-1,-1)$，其旧策略期望为零，符合优势的中心化要求。

第一步算梯度。对 $i\in\{1,2\}$，$\partial_{\theta_i}\log\pi_\theta(a)=\mathbf{1}[a=i]-\pi_\theta(i)$。在 $\theta_{\mathrm{old}}$ 处：

- 对动作 1：$\nabla\log\pi(1)=(2/3,-1/3)$；
- 对动作 2：$(-1/3,2/3)$；
- 对动作 3：$(-1/3,-1/3)$。

于是 $g=(1/3)[2(2/3,-1/3)+(-1)(-1/3,2/3)+(-1)(-1/3,-1/3)]=(2/3,-1/3)$。

第二步算 Fisher 矩阵。三项 softmax 的 Fisher 子块为 $F=\mathrm{diag}(\pi_1,\pi_2)-\pi_{1:2}\pi_{1:2}^\top$，代入均匀分布得

$$
F=\begin{pmatrix}2/9 & -1/9\\ -1/9 & 2/9\end{pmatrix},\qquad F^{-1}=\begin{pmatrix}6 & 3\\ 3 & 6\end{pmatrix}.
$$

第三步算自然梯度：$x=F^{-1}g=(6\cdot\frac23+3\cdot(-\frac13),3\cdot\frac23+6\cdot(-\frac13))^\top=(3,0)$。注意欧氏梯度会同时降低 $\theta_2$，而自然梯度只增大 $\theta_1$，因为动作 2 与 3 的优势同为 $-1$，不应相对彼此移动；Fisher 预条件自动消去了这一无效方向。

第四步按信任域缩放。取 $\delta=0.01$，$g^\top F^{-1}g=g^\top x=(2/3)\cdot3=2$，故

$$
\Delta=\sqrt{\frac{2\times0.01}{2}}\,x=(3,0)\times0.1=(0.3,0).
$$

二次模型预测 $\frac12\Delta^\top F\Delta=\frac12(0.3)^2\cdot\frac29=0.01$，线性预测替代目标增益 $g^\top\Delta=(2/3)(0.3)=0.2$。现在做实际检查：新策略 $\theta=(0.3,0)$ 时 $\pi_1=\frac{e^{0.3}}{2+e^{0.3}}\approx0.40296$，$\pi_2=\pi_3\approx0.29852$。精确 KL 为

$$
\frac13\log\frac{1/3}{0.40296}+\frac23\log\frac{1/3}{0.29852}\approx0.01031,
$$

略大于 $\delta$。替代目标的精确增量为 $2\pi_1-\pi_2-\pi_3=2(\pi_1-\pi_2)\approx0.20888>0$。若严格按 KL 阈值，全步长被拒绝；回溯到 $\alpha=0.8$，即 $\theta=(0.24,0)$，有 $\pi_1\approx0.38861$，$\pi_2=\pi_3\approx0.30569$，精确 KL 约 $0.00656\le0.01$，替代目标增量约 $0.16584>0$，更新被接受。下表汇总：

| 步长 $\alpha$ | $\theta_1=0.3\alpha$ | 二次模型 KL | 精确 KL | 替代目标增量 | 阈值判定 |
| --- | --- | --- | --- | --- | --- |
| 1.0 | 0.3000 | 0.0100 | 0.01031 | 0.20888 | KL 略超，拒绝 |
| 0.8 | 0.2400 | 0.0064 | 0.00656 | 0.16584 | 接受 |
| 0 | 0 | 0 | 0 | 0 | 备份，无改进 |

这个例子也说明为何需要线搜索：二阶模型在 $\delta=0.01$ 附近已经低估真实 KL 约 $3\%$，在大模型与更大步长下误差会更明显。

## 变体、比较与权衡

TRPO 本身有几种实现组织方式。最直接的是精确自然梯度：显式算 Fisher 并求解；在经典控制的小型 MLP 上可行，但参数量一大就不可接受。实用的 CG-TRPO 用共轭梯度与 Hessian-vector product，把方向求解变成多次一阶运算；它仍然是 on-policy，采样后通常只做一次信任域更新。另一条路线是把 KL 约束改为自适应惩罚，例如 $L(\theta)-\lambda \bar D_{KL}(\theta)$，按实际 KL 调整 $\lambda$；这更接近一阶优化，但 $\lambda$ 难调且不同任务敏感。还可使用最大 KL 检查、额外裁剪、乐观或悲观目标等工程技巧，它们都只改变近似求解方式，不改变信任域的核心思想。

| 方法 | 约束或机制 | 每步主要代价 | 关键超参 | 典型适用情形 |
| --- | --- | --- | --- | --- |
| 普通策略梯度 | 参数空间固定步长 | 一次策略梯度 | 学习率 | 教学、极简基准 |
| 精确自然梯度 | $F^{-1}g$ 与 KL 约束 | $O(P^3)$ 解线性系统，$O(P^2)$ 存储 | $\delta$ | 小参数模型研究 |
| CG-TRPO | CG 解 $Fx=g$，回溯线搜索 | 每轮约 $K$ 次反向传播量级 | $\delta$、CG 步数、回溯系数 | 中等规模连续控制与模拟器 |
| TRPO 的 KL 惩罚变体 | 惩罚项替代硬约束 | 一阶为主，另做多次评估 | 惩罚系数及其调节 | 想避开二阶运算但接受调参 |
| PPO | 比值裁剪，支持多 epoch 小批量 | 数次一阶更新 | 裁剪范围 $\varepsilon$、epoch 数 | 通用基准、大模型 RLHF |

从表中可看出，TRPO 的收益主要来自方向正确和步长受控，而不是来自某种神秘的二阶加速。对于连续控制任务，若单轮并行环境足够多，TRPO 的稳定性能换来可靠训练；但当模型参数量与推理成本大幅上升，CG 的多次反向传播、每个候选的 KL 与替代目标评估，以及分布式 HVP 的通信，都会让 TRPO 的相对收益下降。PPO 正是抓住了这一点：用 $\min(r_t(\theta)A_t,\mathrm{clip}(r_t(\theta),1-\varepsilon,1+\varepsilon)A_t)$ 在数据重用时被动阻止过大的策略移动，只需求一阶梯度，因此[下一单元](unit:core.rl.algorithms.ppo)将它作为大模型与通用工程的默认基线；[off-policy 连续控制方法](unit:core.rl.algorithms.offpolicy-cont)则用回放与最大熵处理样本效率，与本单元形成互补取舍。

## 成立条件、反例、误区与局限

第一，**理论下界依赖最大 KL 与精确优势**。证明中的 $\max_s D_{KL}$ 必须控制所有状态的分布变化，而实际算法只约束旧策略访问状态上的平均 KL，且采样状态覆盖不全会漏掉低概率但高影响的状态。此时可能出现平均 KL 很小、个别状态分布却变化巨大，下界失去解释力，训练仍可能突然退化。工程上常加大批量或监控最大 KL，但这只是缓解。

第二，**固定 $\delta$ 不是对所有模型都安全的绝对保证**。常数 $C=2\epsilon\gamma/(1-\gamma)^2$ 随优势尺度和折扣因子爆炸：$\gamma\to1$ 时 $1/(1-\gamma)^2$ 极大，使理论允许的步长非常保守；若优势未归一化或奖励尺度变化，$C$ 也随之变化。因此现实中的 $\delta$ 必须与奖励尺度、折扣和模型规模一起调，不能当成跨任务通用安全阀。用未归一化优势或过大奖励时，小 KL 仍可能在采样估计下导致策略崩溃。

第三，**Fisher 近似只在局部有效**。$D_{KL}$ 的二阶展开在 $\Delta$ 较大时低估精确 KL；手算示例已经看到约 $3\%$ 的偏差，参数多、非线性强时偏差更大。此外，截断 CG、阻尼不足或梯度估计噪声会让 $x$ 偏离真正的 $F^{-1}g$，若 $F$ 接近奇异（动作概率饱和或策略过确定性），线性系统病态，步长可能过小或无意义。此时需加阻尼、增大 CG 迭代、减小 $\delta$ 或暂停更新。

第四，**常见误区是把 TRPO 等同于“总能单调改进”**。单调性来自精确求解理论惩罚下界的理想算法；硬约束、平均 KL、采样估计、函数逼近与有限线搜索都破坏了严格条件。更合理的表述是：“TRPO 通过限制分布变化降低了灾难性更新概率，使训练在实践中比无约束策略梯度稳定”，而不是“任意实现都能保证每步不下降”。

第五，**不适用于所有动作空间与高吞吐需求**。动作空间连续且低维时，TRPO 的 KL、Fisher 与价值网络配合良好；高维离散词表或巨大动作空间下，Fisher 矩阵的维度是参数量而非动作数，二阶运算与全参数 CG 随模型规模急剧变贵。稀疏奖励、长程信用分配问题也不是信任域能独自解决的：它只控制单步策略移动，不改变优势估计偏差和探索不足。多智能体或非平稳环境中，旧策略分布随时间漂移，也会削弱替代目标的“旧状态分布下评估”的前提。

## 前沿与开放问题

TRPO 奠定了“用分布距离限制策略更新”的范式，2024 年以后的相关研究与实践主要集中在三条开放线索。其一是**把信任域思想一阶化并与大模型后训练结合**：PPO 的裁剪目标及其变体（例如去掉 critic、用组内相对优势代替价值网络的做法）已成为大语言模型对齐与可验证奖励训练的主流工程路线，但它们是否在不同任务、数据规模与算力条件下稳定优于带价值网络的 PPO，仍有明显争议；这些工作多以预印本或技术报告呈现，且本页绑定的可核验来源截至 2022 年的原论文与实现调研，因此不在这里为未绑定文献编造引用。其二，**KL 估计与约束的粒度问题**：大模型的动作空间是词表，轨迹是 token 序列，TRPO 原始理论针对状态上的动作分布；在 LLM 中需要选择 token 级还是序列级 KL、用什么估计量、如何避免负 KL 估计与方差放大，这些问题尚无统一答案。其三，**二阶近端方法的可扩展性**：在参数高效微调、低秩子空间或分布式优化中，能否用廉价近似 Fisher 或子空间 CG 恢复 TRPO 的信任域优势，同时避免全局 HVP 的通信瓶颈，是理论上有吸引力但工程证据仍有限的方向。相比直接追问“TRPO 在 2024 年后还常不常用”，更有价值的问题是：当动作空间、轨迹长度与采样成本变化时，何种分布距离约束能以可接受的代价提供类似的稳定性保证。

需要提醒读者：上述开放问题属于研究判断；[TRPO 原论文](source:trpo-2015)与[PPO 原论文](source:ppo-2017)是理解信任域与一阶裁剪关系的权威起点，[PPO 实现细节调研](source:ppo-details-2022)展示了工程实现对这些思想的巨大修正，但不构成对所有现代变体的普遍结论。

## 自测与面试追问

以下为自测题，不是企业面试真题；建议先独立回答再对照要点。

1. **概念题**：TRPO 为什么用 KL 散度而不是参数欧氏范数约束策略变化？  
   要点：KL 衡量动作分布变化，与策略参数化局部几何解耦；欧氏距离对 softmax 饱和、缩放和不同层学习率敏感，同样的参数步长可能对应差异巨大的分布变化。

2. **推导题**：从性能差分恒等式出发，写出 TRPO 下界中 $C=2\epsilon\gamma/(1-\gamma)^2$ 的来源。  
   要点：用望远镜求和得到 $\eta(\pi')-\eta(\pi)=\sum_s\rho_{\pi'}(s)\sum_a\pi'(a|s)A_\pi(s,a)$；把状态分布换成旧策略分布产生偏差，优势有界 $\epsilon$，耦合给出状态访问差 $\le 2\gamma\delta_{TV}/(1-\gamma)^2$；再用 Pinsker 不等式将 TV 换成 KL 平方根。

3. **计算题**：在 Softmax 三动作、旧策略均匀、优势 $(2,-1,-1)$ 的例子里，若 $\delta=0.04$ 而不是 $0.01$，全步长的 $\Delta$ 与替代目标线性增量是多少？  
   要点：$F^{-1}g=(3,0)$，$g^\top F^{-1}g=2$，$\Delta=\sqrt{2\times0.04/2}(3,0)=(0.6,0)$；线性增量为 $(2/3)\times0.6=0.4$。进一步可指出此时二次 KL 预测为 $0.04$，但精确 KL 会明显超过 $0.04$，更依赖线搜索或更小 $\delta$。

4. **机制题**：为什么 TRPO 用共轭梯度而不是直接计算 $F^{-1}g$？CG 的每次迭代额外做了什么？  
   要点：$F$ 是 $P\times P$，显式构造与求逆分别为 $O(P^2)$ 与 $O(P^3)$；CG 只需 $v\mapsto Fv$，而 $Fv$ 可由 KL 的 Hessian-vector product 借助两次反向传播得到；每步 CG 增加约一次 HVP 的计算与长度为 $P$ 的向量运算，空间从 $O(P^2)$ 降到 $O(P)$，但总时间约为 $K$ 次梯度反向量级。

5. **设计题**：在一个参数量为 7B 的语言模型策略上，若你仍想保留 TRPO 的信任域思想，你会检查哪些近似与成本？  
   要点：明确 token 级还是序列级分布及 KL 方向（旧先于新或相反）、KL 与优势估计的方差、是否冻结旧策略与采样策略；评估全局 HVP 与 CG 的通信和显存，考虑低秩或分块近似、子空间投影或改用 PPO 一阶裁剪；设置 KL 监控与回溯、奖励与优势归一化，并注意平均 KL 对小样本状态的盲区。

## 参考资料与覆盖检查

**2024 年以后的相关来源（项目来源库延伸条目，非简报绑定，用于前沿与边界对照）：**

- [The RLHF Book](source:rlhf-book-2024)：2024 年开放教材，讨论 TRPO/PPO 系列策略优化与 LLM RLHF 中的信任域控制，可作为从经典 TRPO 到 LLM 的衔接。


- [Trust Region Policy Optimization（Schulman 等，2015）](source:trpo-2015)：TRPO 原始论文，给出性能下界、信任域目标、CG 与线搜索算法。
- [Proximal Policy Optimization Algorithms（Schulman 等，2017）](source:ppo-2017)：将信任域思想简化为一阶裁剪目标的原始论文。
- [The 37 Implementation Details of Proximal Policy Optimization（Huang 等，2022）](source:ppo-details-2022)：系统核对 PPO 实现细节，说明近端策略优化对工程细节的敏感性。

本单元覆盖的要点与边界：从平均 KL 约束下最大化优势替代目标出发，完整推导了单调改进下界、自然梯度与 Fisher 预条件；说明了用 Fisher 向量积的 CG 求解与回溯线搜索满足 KL 约束的算法、复杂度；讨论了固定 $\delta$ 与二阶代价的局限；并解释了 PPO 用一阶裁剪替代 KL 约束与二阶机制的关系。与上一单元[值函数近似与 DQN](unit:core.rl.algorithms.dqn)相比，本单元聚焦 on-policy 策略空间信任域而非离散动作 Q 学习；与[PPO 单元](unit:core.rl.algorithms.ppo)相比，本单元保留理论下界与二阶求解细节，不展开裁剪比值、多 epoch 小批量与 LLM 实现细节；与[连续控制单元](unit:core.rl.algorithms.offpolicy-cont)相比，本单元不讨论经验回放、双 Q 或最大熵目标，仅明确 on-policy 与 off-policy 在样本效率与稳定性上的分工。
