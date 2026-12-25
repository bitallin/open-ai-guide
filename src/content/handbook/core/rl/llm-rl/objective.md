---
uid: core.rl.llm-rl.objective
kind: unit
order: 2
title: KL 正则目标与奖励塑形
description: 从 KL 正则化目标出发，推导闭式最优策略与逐 token 奖励塑形，并比较 k1/k2/k3 估计器以及长度、格式与多奖励项对有效目标的影响。
reviewed: "2026-12-24"
status: published
---

在 RLHF 中，奖励模型通常只给整段回答一个终端标量。若直接最大化这个分数，策略会放大奖励模型的盲区：堆砌讨好措辞、重复、钻长度与格式空子，甚至把概率质量移到参考策略几乎不覆盖的文本上。KL 正则目标用参考策略 $\pi_{\mathrm{ref}}$ 作为信任锚，把“获得多少奖励”和“偏离参考策略多远”放进同一个标量目标；逐 token 展开后，全局惩罚又成为每个解码步都能计算的稠密信号。本单元讨论该目标的精确形式、闭式解、采样估计器与工程塑形。

## 问题动机与学习目标

RLHF 的奖励是稀疏的：整段回答直到 EOS 才由奖励模型 $r_\phi(x,y)$ 打一个分，中间 token 没有环境奖励。只用终端标量做策略梯度，长序列上的信用分配方差很大；完全不加约束地最大化 $r_\phi$，策略又会向奖励模型的高分区域漂移。奖励模型只是用有限偏好数据训练出的近似，这种漂移会变成奖励 hacking。KL 正则同时处理两点：把策略约束在参考策略附近，减少分布外文本和奖励模型误判；把 KL 写成逐 token 对数比之和并乘以 $\beta$，作为稠密惩罚加入每步回报。

学完本单元，应能做到：

- 写出序列级 KL 正则目标，说明奖励项、KL 项、参考策略与 $\beta$ 的含义和假设。
- 推导 KL 的逐 token 对数比展开与闭式最优策略 $\pi^*(y\mid x)\propto\pi_{\mathrm{ref}}(y\mid x)\exp(r(x,y)/\beta)$。
- 区分 k1/k2/k3 估计器的无偏性、非负性、方差与数值风险，解释“负 KL”样本为何出现。
- 设计并诊断逐 token KL 奖励塑形，识别离策略采样、stop-gradient 与长度归一化对有效目标的改变。
- 分析格式奖励、多奖励模型加权和长度归一化对最优策略的影响，并连接到 DPO 的隐式奖励。

## 先修与直觉

先修内容包括 [把生成过程写成 MDP/bandit](unit:core.rl.llm-rl.mdp) 的状态—动作—终端奖励结构、[策略梯度](topic:core.rl.policy-gradient) 的得分函数估计，以及 [RLHF 概览](topic:core.posttrain.rlhf) 中奖励模型和偏好数据的角色。后续单元 [策略梯度实现：PPO、critic 与优势](unit:core.rl.llm-rl.pg) 使用本单元的塑形回报；相关主题 [直接偏好优化](topic:core.posttrain.dpo) 与 [可验证奖励强化学习](topic:core.rl.rlvr) 分别从偏好对和规则奖励扩展这里的结论。

直觉上，奖励是收益，KL 是偏离参考策略要交的“税”。$\beta$ 是税率：$\beta$ 很大时，偏离带来的收益被高额税负抵消，最优策略几乎退回 $\pi_{\mathrm{ref}}$；$\beta$ 很小时，策略敢于追逐奖励模型的高分，也更容易钻空子。逐 token 形式相当于每写一个 token 就按当前概率与参考概率之比交一次税；闭式解则把参考概率乘以奖励的指数权重 $\exp(r/\beta)$ 再归一化，因此 $\beta$ 相当于奖励温度的倒数。

这个直觉有边界。第一，KL 是软惩罚而非硬约束，任意有限 $\beta$ 下最优策略通常仍有非零 KL。第二，单样本逐 token 对数比可以为负，只有它在策略分布下的期望才对应非负 KL。第三，序列 KL 由前缀分布和条件策略共同决定，不能把贪心前缀下的条件 KL 直接相加来替代轨迹期望。第四，直觉假设奖励准确，实际 $r_\phi$ 只是近似，KL 只能减缓而无法消除奖励 hacking。

## 严格定义、符号与假设

固定提示 $x\sim\mathcal{D}$，回答 $y=(y_1,\dots,y_T)$，其中 $y_t\in\mathcal{V}$，EOS 后停止；前缀 $s_t=(x,y_{<t})$。自回归策略为 $\pi_\theta(y\mid x)=\prod_{t=1}^{T}\pi_\theta(y_t\mid s_t)$，参考策略 $\pi_{\mathrm{ref}}$ 固定且不更新。序列级 KL 正则目标定义为

$$
J(\pi_\theta)=\mathbb{E}_{x\sim\mathcal{D}}\left[\mathbb{E}_{y\sim\pi_\theta(\cdot\mid x)}\left[r_\phi(x,y)-\beta\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}\right]\right].
$$

| 符号 | 含义与约定 |
| --- | --- |
| $x,y,s_t$ | 提示、完整回答、第 $t$ 步之前的已生成前缀 |
| $\pi_\theta,\pi_{\mathrm{ref}}$ | 当前策略与固定的参考策略，均在 $\mathcal{V}$ 上归一化 |
| $r_\phi(x,y)$ | 奖励模型或规则给出的序列级标量，终端释放 |
| $\beta>0$ | KL 正则强度，权衡奖励收益与策略漂移 |
| $T$ | 回答长度，含 EOS；超长截断视为终止 |

成立假设：词表有限；在策略支撑上 $\pi_{\mathrm{ref}}>0$，否则对数比无定义；奖励有界且期望有限；提示分布固定；训练样本来自当前策略（on-policy）。若采样温度、旧策略或异步生成器改变了采样分布，无偏性结论需要重新检查。

## 推导、证明或机制

### 逐 token 展开与稠密惩罚

由自回归乘积形式，对数比可写成对数比之和，再对 $y\sim\pi$ 取期望：

$$
\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}=\sum_{t=1}^{T}\log\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\mathrm{ref}}(y_t\mid s_t)}.
$$

利用条件期望的塔式性质，对第 $t$ 项先在给定前缀 $s_t$ 下对下一 token 求期望，再对 $s_t\sim\pi$ 求期望，得到

$$
\mathrm{KL}\big(\pi(\cdot\mid x)\Vert\pi_{\mathrm{ref}}(\cdot\mid x)\big)=\sum_{t=1}^{T}\mathbb{E}_{s_t\sim\pi}\Big[\mathrm{KL}\big(\pi(\cdot\mid s_t)\Vert\pi_{\mathrm{ref}}(\cdot\mid s_t)\big)\Big].
$$

把第 $t$ 步局部奖励定义为

$$
r_t^{\mathrm{shaped}}=r_\phi(x,y)\mathbf{1}[t=T]-\beta\log\frac{\pi(y_t\mid s_t)}{\pi_{\mathrm{ref}}(y_t\mid s_t)},
$$

则轨迹总回报为 $r_\phi(x,y)-\beta\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$，其期望正好是 $J(\pi)$。这一步说明 KL 惩罚可以作为奖励侧塑形：终端奖励只在最后一步释放，而 KL 项在每一步都提供稠密信号。要注意，这里的塑形不是保持最优策略不变的势函数塑形，它本身就在改变目标，使策略偏向参考分布。

### 闭式最优策略

暂时固定 $x$，记 $p(y)=\pi(y\mid x)$、$p_{\mathrm{ref}}(y)=\pi_{\mathrm{ref}}(y\mid x)$、$r(y)=r_\phi(x,y)$。考虑带归一化约束的拉格朗日函数

$$
\mathcal{L}(p,\lambda)=\sum_y p(y)\Big[r(y)-\beta\log\frac{p(y)}{p_{\mathrm{ref}}(y)}\Big]+\lambda\Big(1-\sum_y p(y)\Big).
$$

对 $p(y)$ 求偏导并令其为零，得到 $r(y)-\beta[\log(p(y)/p_{\mathrm{ref}}(y))+1]-\lambda=0$，即 $p(y)\propto p_{\mathrm{ref}}(y)\exp(r(y)/\beta)$。归一化后

$$
\pi^*(y\mid x)=\frac{1}{Z(x)}\pi_{\mathrm{ref}}(y\mid x)\exp\frac{r_\phi(x,y)}{\beta},\quad Z(x)=\sum_y\pi_{\mathrm{ref}}(y\mid x)\exp\frac{r_\phi(x,y)}{\beta}.
$$

代回目标，利用 $\mathrm{KL}(\pi^*\Vert\pi_{\mathrm{ref}})=\mathbb{E}_{\pi^*}[r_\phi]/\beta-\log Z(x)$，可得最优值 $J(\pi^*)=\beta\log Z(x)$。当策略写成 token 级 MDP 时，对应的软贝尔曼形式为 $\pi^*(a\mid s)\propto\pi_{\mathrm{ref}}(a\mid s)\exp(Q^*(s,a)/\beta)$，其中 $Q^*(s,a)=r(s,a)+\mathbb{E}_{s'\sim P}V^*(s')$、$V^*(s)=\beta\log\sum_a\pi_{\mathrm{ref}}(a\mid s)\exp(Q^*(s,a)/\beta)$。由于 token 拼接是确定性转移且奖励只在终止时释放，序列级闭式解是最精确的表述，不可把终端 $r$ 误当成每个 token 的 $Q^*$。

### 隐式奖励与 DPO 接口

把闭式解取对数：$\beta\log\frac{\pi^*(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}=r_\phi(x,y)-\beta\log Z(x)$。定义隐式奖励 $\hat r(x,y)=\beta\log\frac{\pi^*(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$，它与真实奖励只差一个只依赖 $x$ 的常数 $\beta\log Z(x)$。因此对同一提示的两个回答 $y_w,y_l$，配分函数相消：

$$
r_\phi(x,y_w)-r_\phi(x,y_l)=\beta\log\frac{\pi^*(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}-\beta\log\frac{\pi^*(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}.
$$

这正是 DPO 从偏好对直接参数化策略的起点：偏好只约束奖励差，$Z(x)$ 不需要显式计算。但该关系成立的前提是 $\pi^*$ 确实为真实奖励下的无约束最优策略；奖励模型误差、策略容量与有限数据都会破坏这一前提。

### 梯度与 stop-gradient

对 $J$ 求策略梯度，KL 项会贡献 $-\beta\mathbb{E}[\log(\pi/\pi_{\mathrm{ref}})\nabla_\theta\log\pi(y\mid x)]$。在 PPO/GRPO 中把塑形后的 $r_t^{\mathrm{shaped}}$ 当作奖励、再由优势估计和得分函数反传，正好产生这一项；因此构造奖励时应对 $\log\pi$ 做 stop-gradient。若额外把逐样本的 $\log(\pi/\pi_{\mathrm{ref}})$ 当成可微损失直接反传，on-policy 下 $\mathbb{E}[\nabla\log\pi]=0$，其梯度并不等于 KL 期望的梯度，容易与奖励侧项重复或引入偏差。

## 算法/机制与复杂度

```text
输入: prompts, 当前策略 πθ, 参考策略 πref, 奖励模型 rφ, 系数 β, 估计器选择
for each prompt x in batch:
    y ~ πθ(·|x)                         # 可带 temperature; 记录 logp_old
    for t = 1..T:
        s_t = (x, y_<t)
        d[t] = log πθ(y_t|s_t) - log πref(y_t|s_t)   # 计算后 detach
        if 估计器 == k1:  kl[t] = d[t]
        elif 估计器 == k2: kl[t] = 0.5 * d[t]^2
        else:             kl[t] = exp(-d[t]) - 1 + d[t]
        r_shaped[t] = -β * kl[t]
    r_shaped[T] += rφ(x, y)             # 此处可叠加格式/多 RM/长度处理
    A = GAE(r_shaped, V) 或组内标准化优势
    用 PPO/GRPO 裁剪目标更新 πθ，使用 A 与 old/new logp 比值
```

对一条长度 $T$ 的回答，只取被采样 token 的对数概率时，塑形与估计耗时 $O(T)$；网络前向和自回归生成是主要成本。若要在每一步计算全词表精确 KL，则需同时取得 $\pi$ 与 $\pi_{\mathrm{ref}}$ 在 $|V|$ 个 token 上的分布，时间 $O(T|V|)$，显存也可到 $O(T|V|)$，通常只在需要精确监控或计算可微 KL 时这样做。k3 需要计算 $\exp(-d)$，当 $d$ 很负时指数会溢出，工程上应把 $d$ clamp 在安全区间、用 float32 计算对数概率差，或在溢出风险高时退回 k1/k2 并记录告警。reward whitening、长度归一化与格式奖励应在构造 $r_\phi$ 的有效值阶段完成，并保证与策略梯度中的 stop-gradient 约定一致。

## 手算示例

先看单步词表分布。取 $\mathcal{V}=\{A,B,C\}$，参考分布 $\pi_{\mathrm{ref}}=(0.50,0.30,0.20)$，当前分布 $\pi=(0.60,0.25,0.15)$，记 $d_t=\log\frac{\pi(y_t\mid s_t)}{\pi_{\mathrm{ref}}(y_t\mid s_t)}$。k1、k2、k3 分别定义为 $d_t$、$\frac{1}{2}d_t^2$、$\exp(-d_t)-1+d_t$。

| token | $\pi$ | $\pi_{\mathrm{ref}}$ | $d_t$ | k1 | k2 | k3 |
| --- | --- | --- | --- | --- | --- | --- |
| A | 0.60 | 0.50 | 0.1823 | 0.1823 | 0.0166 | 0.0157 |
| B | 0.25 | 0.30 | -0.1823 | -0.1823 | 0.0166 | 0.0177 |
| C | 0.15 | 0.20 | -0.2877 | -0.2877 | 0.0414 | 0.0457 |

按 $\pi$ 加权：真实 $\mathrm{KL}=0.6(0.1823)+0.25(-0.1823)+0.15(-0.2877)=0.0207$；$\mathbb{E}[k2]=0.0203$，略低于真实 KL；$\mathbb{E}[k3]=0.0207$，与 KL 一致（差异来自四舍五入）。注意 B、C 两个 token 的 k1 样本为负，但期望 KL 为正，这说明负值来自采样噪声而不是“负散度”。

再看一条两步轨迹。设第一步采样 A，$d_1=0.1823$；在已生成 A 的前缀下，$\pi(\cdot\mid x,A)=(0.10,0.60,0.30)$、$\pi_{\mathrm{ref}}(\cdot\mid x,A)=(0.20,0.50,0.30)$，第二步采样 B，$d_2=\ln(0.60/0.50)=0.1823$。序列对数比为 $0.1823+0.1823=0.3646$。取 $\beta=0.5$、终端奖励 $r_\phi=1$，则 $r_1^{\mathrm{shaped}}=-0.5\times0.1823=-0.0912$，$r_2^{\mathrm{shaped}}=1-0.0912=0.9088$，总回报 $0.8177=1-0.5\times0.3646$。终端奖励通过回报和优势传播回两个 token，但第一步只承担 KL 税。

最后看闭式解。设只有两个回答 $y_1,y_2$，$\pi_{\mathrm{ref}}=(0.5,0.5)$，$r=(1,0)$，$\beta=1$。则 $Z=0.5e+0.5=1.8591$，$\pi^*=(0.5e/Z,0.5/Z)=(0.7311,0.2689)$；$\mathrm{KL}=\,0.7311\ln(0.7311/0.5)+0.2689\ln(0.2689/0.5)=0.1110$，目标值 $0.7311-0.1110=0.6201=\ln 1.8591$。隐式奖励 $\beta\log(\pi^*/\pi_{\mathrm{ref}})=(0.3798,-0.6201)$，加上 $\beta\log Z=0.6201$ 后恢复为 $(1,0)$。

## 变体、比较与权衡

| 估计器 | 定义 | 期望与符号性质 | 方差/偏差与适用场景 |
| --- | --- | --- | --- |
| k1 | $d_t=\log(\pi/\pi_{\mathrm{ref}})$ | $y\sim\pi$ 时无偏；单样本可负 | 方差较大，逐 token 惩罚可正可负；常需基线、优势归一化或截断 |
| k2 | $\frac{1}{2}d_t^2$ | 恒非负；一般有偏，不满足 $\mathbb{E}[k2]=\mathrm{KL}$ | 方差较小、实现简单；适合只关心稳定非负惩罚的工程 |
| k3 | $\exp(-d_t)-1+d_t$ | 恒非负；$y\sim\pi$ 时无偏 | 方差较低但有指数溢出风险；需处理极端 $d_t$ 与数值精度 |

表中“无偏”均指在 on-policy 采样、参考策略支撑覆盖采样分布且用精确对数概率时对条件 KL 的期望；若样本来自旧策略或带温度的采样分布，k1/k3 都不再天然无偏地估计当前策略的 KL。

| 奖励塑形变体 | 实际进入目标的有效序列奖励 | 对最优策略/有效 $\beta$ 的影响 | 风险与使用条件 |
| --- | --- | --- | --- |
| 长度归一化 | $r_{\mathrm{eff}}=r_\phi/L$ 或 $r_\phi\cdot f(L)$ | $\pi^*\propto\pi_{\mathrm{ref}}\exp(r_{\mathrm{eff}}/\beta)$，长回答的奖励权重和 KL 相对强度随长度变化 | 可能引入反向长度偏置；必须与评估长度分布、长度消融一起验证 |
| 格式/规则奖励 | $r_{\mathrm{eff}}=r_\phi+c\cdot\mathrm{format}+$ 可能的逐 token 奖励 | 格式权重由 $c/\beta$ 决定；若按 token 计奖，非终端奖励会改变各步 $Q^*$ | $c$ 过大会压制内容、诱发格式刷分；应设上限并单独评估内容与格式 |
| 多奖励模型加权 | $r_{\mathrm{eff}}=\sum_i w_i r_i(x,y)$ | 只有加权和进入目标；不同 RM 的尺度与权重直接改变 $\beta$ 的相对作用 | 高权重 RM 的盲区会被集中利用；需校正尺度、剪裁、逐 RM 评测与冲突监控 |
| token 求和 vs 平均 | 求和对应 $-\beta\sum_t d_t$；按 token 平均对应 $-\frac{\beta}{T}\sum_t d_t$ | 平均版本使长序列整段 KL 系数变为 $\beta/T$，等效正则随长度衰减 | 必须先确认实现按 token 还是按序列归一化，否则 $\beta$ 含义漂移 |
| 奖励白化/自适应 $\beta$ | $r'=(r-\mu)/\sigma$，或按 KL 目标动态调 $\beta$ | 奖励尺度或正则强度随 batch/训练变化，有效目标非平稳 | 需记录 $\beta_t$ 与 KL 统计；目标阈值不等于严格约束，可能边界振荡 |

选择建议：若目标是严格报告 KL 预算并做理论对照，应明确使用序列级 KL、on-policy 采样和单一尺度奖励，并只用 k1/k3 做无偏对照；若工程上优先稳定，可在记录偏差的同时使用非负的 k3 或 k2。$\beta$ 不能脱离奖励尺度、归一化方式和平均粒度单独讨论：同一数值 $\beta$ 在奖励白化、长度归一化和 token 平均后会代表完全不同的有效正则强度。

## 成立条件、反例、误区与局限

1. 误区：KL 正则等价于硬约束。反例：只要有限 $\beta$，对任意高奖励回答 $\pi^*$ 都给它正概率质量，即使 $\pi_{\mathrm{ref}}$ 对该回答概率很小；KL 仍可远大于任何预设阈值。若需要硬约束，应额外用对偶上升或自适应控制器，但这会改变目标并带来非平稳性。
2. 误区：k2 是无偏 KL，或 k3 的单样本值等于 $d_t$。表中 $d_t=0.1823$ 时 k2 仅 0.0166、k3 仅 0.0157；k2 的期望一般有偏，k3 只在期望意义下等于条件 KL。若用 k2 声称“精确 KL 正则”，理论目标与实际优化的目标并不相同。
3. 误区：把负的 k1 样本截成 0 没有影响。$d_t<0$ 是正常采样结果；$\max(d_t,0)$ 会系统性抬高惩罚的期望，改变最优策略并可能压制探索。需要非负惩罚时应明确选择 k2/k3 并接受其偏差或数值条件，而不是随意截断。
4. 误区：逐 token KL 标签可直接当可微损失反传。on-policy 样本上 $\mathbb{E}[\nabla_\theta\log\pi]=0$，直接对采样 $\log(\pi/\pi_{\mathrm{ref}})$ 求梯度得不到 KL 期望的梯度；正确做法是把它放进奖励并 stop-gradient，由策略梯度产生 $-\beta\mathbb{E}[\log(\pi/\pi_{\mathrm{ref}})\nabla\log\pi]$，或使用全词表可微 KL。
5. 误区：离策略与温度只影响方差、不影响目标。若 rollout 用温度 $\tau$ 或旧策略采样，而 KL 与奖励按当前 $\pi$ 计算，样本分布不再等于 $\pi$，k1/k3 无偏性与策略梯度的重要性权重都被破坏，PPO 的多轮复用会引入额外偏差。
6. 误区：长度归一化、格式奖励与多 RM 加权只是“工程细节”。反例：这些项直接改变 $r_{\mathrm{eff}}$，从而把闭式解变为 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r_{\mathrm{eff}}/\beta)$；格式奖励可能让模型优先满足标签格式，长度归一化可能诱发更短回答，多 RM 加权会让策略集中攻击权重最高的 RM 的盲区。
7. 局限：$Z(x)$ 是对所有回答的指数和，随长度指数增长，通常不可精确计算；闭式解只能提供关系与隐式奖励接口，实际训练仍依赖近似采样、PPO/GRPO 和奖励模型。目标中的 KL 是提示分布上的期望，既没有逐提示保证，也不能消除奖励模型误差、长序列信用分配和高方差。

## 前沿与开放问题

2024 年可核验的绑定来源中，[The RLHF Book（Lambert，2024）](source:rlhf-book-2024) 是开放式教材（Web 版持续更新，非同行评议），系统整理了 KL 控制、奖励塑形与实现变体，适合对照工程惯例但不能当作实验定论；[HybridFlow/verl（Sheng 等，2024）](source:verl-2024) 是预印本（arXiv:2409.19256），提出混合控制器编程模型来组织 rollout、奖励与训练，其贡献主要是系统吞吐与可扩展性，并不证明某种 KL 估计器在统计上更优。更早的 InstructGPT [Ouyang 等，2022](source:instructgpt-2022) 是同行评议论文，奠定了 KL 惩罚 RLHF 的实践基线。

开放问题包括：其一，on-policy 之外（异步 rollout、部分轨迹、温度采样）仍有低偏差且数值稳定的逐 token KL 估计器吗；其二，长度归一化奖励与逐 token KL 的耦合如何设计，才能同时避免长度偏置和有效 $\beta$ 随长度漂移；其三，多奖励模型加权在只有偏好对、没有统一尺度时如何校准，是否需要不确定性感知的奖励聚合；其四，学习得到的奖励模型下，KL 正则对奖励 hacking 的界是否可量化；其五，序列级与 token 级 KL 约束在高维词表上如何兼顾训练吞吐和统计效率。以上均为当前研究与工程中仍在争论的问题。

## 自测与面试追问

以下为自测题，不是企业真题。

1. 为什么 RLHF 不直接最大化奖励模型分数？KL 项在目标中承担什么作用？提示：奖励模型是有限数据学习出的近似，最大化会走向其盲区；KL 限制策略向参考策略外的漂移，并提供逐 token 的稠密惩罚。
2. 写出闭式最优策略并推导 $J(\pi^*)$；为什么 DPO 不需要计算 $Z(x)$？提示：拉格朗日乘子归一化得到 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r/\beta)$；$Z(x)$ 只依赖 $x$，成对奖励差中相消。
3. 给定 $\pi=(0.6,0.25,0.15)$、$\pi_{\mathrm{ref}}=(0.5,0.3,0.2)$，逐个计算 $d_t$、k1、k2、k3 的期望，并解释哪一个会有负样本、哪一个有偏。提示：$d=(0.1823,-0.1823,-0.2877)$；k1 可负但期望为 KL，k3 非负且期望为 KL，k2 非负但期望约 0.0203 与 KL 0.0207 有偏。
4. 训练中把奖励模型分数按长度归一化，同时加上格式奖励和两个 RM 的加权和，你如何分析有效目标与 $\beta$ 的变化？提示：写出 $r_{\mathrm{eff}}$，代入 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r_{\mathrm{eff}}/\beta)$，逐项检查是否引入长度偏置、格式刷分与高权重 RM 盲区，并设计消融和逐 RM 评测。
5. 某次训练中 token KL 出现负值、策略奖励上升但人工胜率下降，你按什么顺序排查？提示：先确认 k1 负样本是正常采样噪声、检查估计器与日志；再查采样温度/旧策略导致的 off-policy 偏差、长度与格式奖励是否改变有效目标；最后查奖励模型盲区、$\beta$ 和白化尺度，并做逐 RM 与长度分层评测。

## 参考资料与覆盖检查

- [Ouyang et al., 2022, Training language models to follow instructions with human feedback](source:instructgpt-2022)：同行评议论文，RLHF 中 KL 惩罚实践的基线。
- [Kaufmann et al., 2023, A Survey of Reinforcement Learning from Human Feedback](source:rlhf-survey-2023)：综述/预印本，系统梳理 RLHF 组件与方法。
- [Lambert, 2024, The RLHF Book](source:rlhf-book-2024)：开源教材，Web 版持续更新，整理训练与工程变体。
- [Schulman et al., 2017, Proximal Policy Optimization Algorithms](source:ppo-2017)：预印本，PPO 裁剪目标，后续单元会展开其实现细节。
- [Sheng et al., 2024, HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本，RLHF 训练框架与 rollout/训练组织。

覆盖检查：本单元覆盖知识数据中 `core.rl.llm-rl.objective` 的全部要点——KL 的逐 token 对数比展开与 $\beta$ 奖励塑形，k1/k2/k3 的正性、偏差、方差与负 KL 样本处理，闭式最优策略 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r/\beta)$ 及其与 DPO 隐式奖励的关系，以及长度归一化、格式奖励、多 RM 加权对有效目标的改变。边界上，MDP/bandit 建模和稀疏终端奖励的来源归 `unit:core.rl.llm-rl.mdp`；PPO 裁剪、critic 与 GAE 的完整算法归 `unit:core.rl.llm-rl.pg`；长序列、RM 盲区与吞吐等系统困难归 `unit:core.rl.llm-rl.challenges`；DPO 成对损失的完整推导归 `topic:core.posttrain.dpo`，本单元只提供 KL 正则目标到隐式奖励的接口。
