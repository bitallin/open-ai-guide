---
uid: core.rl.policy-gradient.variance
kind: unit
title: 方差缩减与重要性采样
description: 系统讲解策略梯度高方差的来源与基线、优势归一化、熵正则和重要性采样等缩减手段，并分析它们在大模型强化学习中的偏差、长度偏置与稳定性权衡。
order: 4
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

策略梯度用得分函数乘优势估计 $\nabla_\theta J(\theta)=\mathbb E_{\tau\sim p_\theta}[\sum_{t=0}^{T-1} A_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)]$。它无偏但方差大：回报随机性、动作采样、长时域累积；离策略时还要乘重要性比值，其二阶矩随步数指数增长。若方差盖过信号，更新近似随机游走。难点在于降方差手段大多改变目标或引入超参，因此要理解“改了什么、保留什么、代价是什么”。

学完应能：
- 写出基线、优势归一化、奖励白化、熵正则与重要性采样修正，判断是否无偏；
- 证明状态基线不改变期望并导出最优基线；
- 用二阶矩与 $\chi^2$ 散度解释离策略比值连乘的方差爆炸；
- 识别序列与 token 归一化造成的长度偏置；
- 针对熵坍塌或尺度失配设计方差缩减组合并说明代价。

## 先修与直觉

先修：[REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce)、[Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic)、[GAE 与偏差-方差权衡](unit:core.rl.policy-gradient.gae) 与 [微积分基础](topic:fnd.math.calculus)；所属主题见 [策略梯度](topic:core.rl.policy-gradient)。

直觉如“带噪声的民意调查”：样本是在某状态抽取的动作，得分说明改参数能否提高该动作概率，回报说明该动作有多好。基线像先减去当地平均，只比较动作的相对好坏；重要性采样像用另一套抽样方案估计原方案均值，需按概率比加权。边界：基线只能依赖状态；概率比只在行为策略覆盖目标策略时有效，小分母会放大极端权重。

高方差来源四类：环境与奖励随机性；动作采样与得分范数；时域累积；批内提示、长度、奖励尺度差异。后文方法都可映射到这些来源。

## 严格定义、符号与假设

MDP 状态空间 $\mathcal S$、动作空间 $\mathcal A$、转移 $P(s'\mid s,a)$、奖励 $r(s,a)$、折扣 $\gamma\in[0,1]$，策略 $\pi_\theta(a\mid s)$ 对数可微，轨迹概率 $p_\theta(\tau)=\prod_{t=0}^{T-1}\pi_\theta(a_t\mid s_t)P(s_{t+1}\mid s_t,a_t)$，回报 $G_t=\sum_{k=t}^{T-1}\gamma^{k-t}r_k$，得分 $g_t=\nabla_\theta\log\pi_\theta(a_t\mid s_t)$。

定义 1（估计量）：$\hat g_b=\sum_t(G_t-b(s_t))g_t$；若 $b$ 由 critic $V_\phi$ 给出则停止梯度，视为常数。定义 2（批内归一化）：$\tilde A_i=(A_i-\bar A)/(s_A+\epsilon)$，奖励白化 $\tilde r=(r-\mu_r)/(\sigma_r+\epsilon)$。定义 3（熵与熵正则）：$H(\pi_\theta(\cdot\mid s))=-\sum_a\pi_\theta(a\mid s)\log\pi_\theta(a\mid s)$，目标 $J_\beta=J+\beta\mathbb E_s[H]$。定义 4（重要性采样）：覆盖条件要求 $\pi_\theta(a\mid s)>0\Rightarrow\mu(a\mid s)>0$，逐步比值 $\rho_t=\pi_\theta(a_t\mid s_t)/\mu(a_t\mid s_t)$，轨迹比值 $\rho=\prod_t\rho_t$。

假设与区分：基线零期望是定理（$b$ 不依赖动作）；优势归一化改善优化是经验规律，非无偏定理；PPO 裁剪目标不是 $J$ 的无偏估计；熵正则改变最优策略。还需样本独立、$G_t,g_t$ 二阶矩有限、critic 偏差可控。覆盖不足、批次不独立或重尾奖励下，方差结论需重审。

## 推导：从得分函数到方差缩减

### 基线与最优基线

由 $\sum_a\pi_\theta(a\mid s)=1$ 的归一性，得分期望为零：$\mathbb E_{a\sim\pi_\theta}[\nabla_\theta\log\pi_\theta(a\mid s)]=\nabla_\theta\sum_a\pi_\theta(a\mid s)=0$。对只依赖状态的 $b(s)$：

$$
\mathbb E_{a\sim\pi}[b(s)\nabla_\theta\log\pi_\theta(a\mid s)]
=b(s)\nabla_\theta\sum_a\pi_\theta(a\mid s)=0.
$$

故减去 $b(s)g_t$ 不改期望，只移除状态可预测的回报部分。最小化 $\mathbb E[\lVert(G_t-b)g_t\rVert^2]$ 得

$$
b^*(s)=\frac{\mathbb E_a[G_t\lVert g_t\rVert^2]}{\mathbb E_a[\lVert g_t\rVert^2]}\approx V^{\pi_\theta}(s),
$$

近似成立需同状态各动作得分范数近似相等。基线吸收状态可预测的噪声，但不降低动作相关的回报随机性。

### 优势、奖励白化与批内归一化

优势 $A_t=G_t-V_\phi(s_t)$ 满足 $\operatorname{Var}(G_t-V_t)=\operatorname{Var}(G_t)+\operatorname{Var}(V_t)-2\operatorname{Cov}(G_t,V_t)$；$V$ 准确时协方差大、方差降，但 critic 偏差会污染梯度。

批内标准化 $\tilde A_i=(A_i-\bar A)/(s_A+\epsilon)$ 不是严格状态基线：$\bar A$ 混合不同状态与提示，依赖批次组成，会改变样本相对权重；小方差组被放大，合并不同奖励尺度任务时需监控批组成。奖励白化同样改变尺度，且会改变熵项、KL 项相对奖励项的有效系数；裁剪高奖励会删除稀疏任务中唯一正信号。实现需同时记录原始奖励、缩放后优势、均值与标准差。

组采样时组均值可作基线，如 $\hat A_i=R_i-\frac1K\sum_j R_j$；归一化包含自身样本时样本相关，RLOO 改用留一基线 $\hat b_i=\frac1{K-1}\sum_{j\ne i}R_j$。

### 折扣、多轨迹平均与熵正则

折扣缩短有效时域、降方差，但改变优化目标（折扣回报不等价于总回报，偏好短视），LLM RL 常用 $\gamma\approx1$，不能只靠折扣降方差。$N$ 条独立轨迹平均保持无偏，方差按 $1/N$ 降，成本线性增加。

熵梯度：

$$
\nabla_\theta H=-\sum_a\pi_\theta(\log\pi_\theta+1)\nabla_\theta\log\pi_\theta
=-\sum_a\pi_\theta\log\pi_\theta\nabla_\theta\log\pi_\theta,
$$

因 $\sum_a\pi_\theta\nabla_\theta\log\pi_\theta=0$。softmax logits 下 $\nabla_z H=-\pi\odot(\log\pi+H(\pi)\mathbf1)$。单状态 bandit 最大化 $\mathbb E_\pi[r]+\beta H$ 得 $\pi_\beta^*(a)\propto\exp(r(a)/\beta)$：$\beta$ 越大越均匀，故熵正则防熵坍塌但使最优策略有偏，$\beta$ 不衰减会保留次优随机性。

### 重要性采样与指数级方差

覆盖下 $\mathbb E_{\pi_\theta}[f(\tau)]=\mathbb E_\mu[\rho(\tau)f(\tau)]$。无偏来自分子分母逐项相消，二阶矩不消：

$$
\mathbb E_{a\sim\mu_t}[\rho_t^2]=\sum_a\frac{\pi_t(a\mid s)^2}{\mu_t(a\mid s)}=1+\chi^2(\pi_t\|\mu_t)\ge1,
$$

$$
\mathbb E_\mu[\rho(\tau)^2]=\prod_{t=0}^{T-1}\left(1+\chi^2_t\right).
$$

每步非零失配使二阶矩随 $T$ 指数增长：$\chi^2=0.01$ 时 $1.01^{100}\approx2.7$，$\chi^2=0.1$ 时 $1.1^{100}\approx1.38\times10^4$。逐决策比值或截断 $\bar\rho_t=\min(\rho_t,c)$ 可压二阶矩但有偏。PPO 裁剪

$$
L^{\mathrm{clip}}=\mathbb E[\min(\rho_tA_t,\operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)A_t)]
$$

在 $A_t>0,\rho_t>1+\epsilon$（或 $A_t<0,\rho_t<1-\epsilon$）时截断梯度，是悲观替代目标而非无偏估计；TRPO 用 $\mathrm{KL}(\pi_\theta\|\pi_{\mathrm{old}})\le\delta$ 限制分布移动。二者以偏差换稳定，需监控比值分布与 KL。

## 算法与复杂度

输入 $B$ 条轨迹、行为策略 $\mu$、价值 $V_\phi$、超参 $(\gamma,\lambda,\epsilon,\beta_H,\beta_{KL})$；输出更新后的 $\theta$。

```text
1. 计算每条轨迹的回报 G_t 与 GAE 优势 A_t
2. 若开启批内归一化: A_t <- (A_t - mean_batch)/(std_batch + 1e-8)
3. 对每个动作/token:
4.   rho_t <- exp(log pi_theta(a_t|s_t) - log mu(a_t|s_t))
5.   L_clip <- min(rho_t*A_t, clip(rho_t, 1-eps, 1+eps)*A_t)
6. 按 mask 与归约方式聚合 L_clip 得 L_pg
7. L <- -L_pg - beta_H*H_bar(pi_theta) + beta_KL*KL(pi_theta||pi_ref)
8. 反向传播, 梯度裁剪, 更新 theta
```

设总 token 数 $M=\sum_iT_i$，参数维数 $d$。前向反向 $O(M d^2)$ 为主导（按实际架构记），比值、裁剪、归一化、归约均 $O(M)$，存储 log 概率、优势与 mask 为 $O(M)$；轨迹比值应在对数域累加以防下溢。降方差计算开销远小于前向反向，真正代价是更大批量、批统计依赖与偏差；梯度裁剪 $O(d)$，防止尖峰但不改期望方向。

## 手算示例

**例 1 基线方差**。单状态两动作，$p=0.5$，奖励 $(1,0)$，logit 参数。真实梯度 $p(1-p)=0.25$，得分 $g(a_1)=0.5$、$g(a_2)=-0.5$。样本值 $g(a)(r(a)-b)$：

| 基线 $b$ | $a_1$ 样本值 | $a_2$ 样本值 | 均值 | 方差 |
|---|---|---|---|---|
| 0 | 0.5 | 0 | 0.25 | 0.0625 |
| 0.2 | 0.4 | 0.1 | 0.25 | 0.0225 |
| 0.5 | 0.25 | 0.25 | 0.25 | 0 |

$b^*=\mathbb E[Gg^2]/\mathbb E[g^2]=0.125/0.25=0.5=V(s)$，方差为零；仅单状态且两动作时成立，多状态下 $V$ 不准或得分范数不等时 $b^*\ne V$。

**例 2 重要性采样方差与裁剪**。$\mu=(0.5,0.5)$，$\pi=(0.8,0.2)$，$f=(1,0)$；$\rho=(1.6,0.4)$。重要性采样估计以概率 $0.5$ 取 $1.6$ 或 $0$，均值 $0.8$，二阶矩 $0.5\times2.56=1.28$，方差 $1.28-0.64=0.64$；目标策略直接采样方差 $0.8-0.64=0.16$，放大 4 倍。单步 $\mathbb E_\mu[\rho^2]=0.5(2.56+0.16)=1.36$，10 步为 $1.36^{10}\approx21.7$。上裁到 1.2 后估计值 1.2 或 0，均值 $0.6$（偏差 $-0.2$），二阶矩 $0.72$，方差 $0.36$：以偏差换方差。

**例 3 长度归一化**。两条序列 $T_1=2,T_2=8$，各 token 损失均为 1。逐序列平均 $L_{\mathrm{seq}}=\frac1B\sum_i\frac1{T_i}\sum_t\ell_{i,t}$：序列 1 每 token 权重 $1/4=0.25$、总权重 0.5；序列 2 每 token $1/16=0.0625$、总权重 0.5。逐 token 平均 $L_{\mathrm{tok}}=\frac1{\sum_iT_i}\sum_{i,t}\ell_{i,t}$：每 token 权重 $1/10=0.1$，序列 1 总权重 0.2，序列 2 总权重 0.8。二者总权重相差 4 倍；若长序列含重复低质内容，权重选择会形成长度偏置。

## 变体、比较与权衡

| 方法 | 机制 | 偏差性质 | 关键超参 | 适用与风险 |
|---|---|---|---|---|
| 状态基线 | 减状态可预测回报 | 保持无偏 | 基线质量 | 通用；动作相关基线有偏 |
| 批内优势归一化 | 拉均值与尺度 | 改目标与权重 | 批大小、$\epsilon$ | 混合任务；批次敏感 |
| 奖励白化与裁剪 | 缩放或截断奖励 | 改奖励度量 | 裁剪界 | 稳尺度；改熵与 KL 有效系数 |
| 折扣 $\gamma$ | 缩短有效时域 | 改优化目标 | $\gamma$ | 控制任务；LLM RL 常近 1 |
| 多轨迹平均 | 独立样本取平均 | 保持无偏 | 批大小 | 通用；样本成本线性增 |
| 熵正则 | 奖励随机性 | 改最优策略 | $\beta$、目标熵 | 防熵坍塌；过大会阻止收敛 |
| 重要性采样 | 离策略修正 | 覆盖下无偏 | 行为策略、阈值 | 比值二阶矩指数增长 |
| PPO 裁剪与 TRPO KL | 限制比值或分布移动 | 有偏、可控 | $\epsilon$ 或 KL 界 | 截断有效更新；需监控 |

| 归约方式 | 定义 | 每条序列总权重 | 长序列相对权重 | 典型问题 |
|---|---|---|---|---|
| 逐序列平均 | $\frac1B\sum_i\frac1{T_i}\sum_t\ell_{i,t}$ | 每条 $1/B$ | 每 token 与 $T_i$ 成反比 | 长序列被稀释 |
| 逐 token 平均 | $\frac1{\sum_iT_i}\sum_{i,t}\ell_{i,t}$ | 正比于 $T_i$ | 长序列总权重更大 | 短序列占比小、长度偏置 |
| 直接求和 | $\sum_{i,t}\ell_{i,t}$ | 正比于 $T_i$ | 长序列主导 | 梯度尺度随长度增长 |
| 截断序列 | 截断到固定 $T_{\max}$ | 受 $T_{\max}$ 限制 | 超长部分丢失 | 信息损失依赖截断策略 |

选择原则：尺度差异大用白化或归一化但监控批组成偏差；离策略失配优先裁剪或 KL 约束；策略过早确定用熵正则并设置目标熵；长度权重不均先比较梯度范数再选归约。组合使用需防交叉放大：白化改变熵与 KL 有效系数，归一化改变裁剪样本比例，所有尺度变化应显式记录。

## 成立条件、反例、误区与局限

1. **“基线总无偏”**：仅对状态依赖基线成立。动作相关 $b(s,a)$ 的 $\mathbb E[b(s,a)\nabla\log\pi]\ne0$，会改变梯度方向；批均值也依赖批内状态与动作，只能视作近似基线。
2. **“批归一化只是缩放”**：它混合不同状态与提示，改变相对权重；小方差提示被放大、大方差提示被压缩，改变批次组成即改变目标，虽常改善条件数但不是无偏性结论。
3. **“重要性采样无偏所以任意离策略数据可用”**：$\mu=0$ 而 $\pi>0$ 时比值无定义；$\mu$ 很小时权重巨大，方差可能无穷大。覆盖只保证一阶矩，二阶矩需 $\chi^2$ 受控；裁剪或截断以偏差换有限方差，失配大时截断梯度可能不足以纠偏。
4. **“熵越大越稳”**：bandit 中最优策略变为 $\exp(r/\beta)$，$\beta$ 过大会牺牲回报并长期保留随机性；熵坍塌缓解不等于目标无偏。
5. **“折扣只是降方差”**：折扣改变最优策略，可能偏好短视；在 LLM 序列任务中 $\gamma$ 应与目标定义一致。
6. **“方差缩减能制造信号”**：组内奖励全相同则优势近零，除以标准差仍无方向（$\epsilon$ 只防除零）；需探索、奖励整形或动态采样，而非继续调基线。
7. **重尾与有限样本**：强随机奖励或极小行为概率会产生离群比值，样本方差估计不可靠；需对数域计算、裁剪、比值与梯度范数监控，并把 critic 偏差与降方差效果一起评估。

## 前沿与开放问题

2024 年以后该方向在大模型 RL 中重新活跃，以下均为预印本或技术报告，结论依赖数据、模型与实现，不是普遍规律：

- GRPO（DeepSeekMath，2024，arXiv:2402.03300）：组内相对优势替代 critic，组均值作基线并按组标准差归一化，减少价值网络开销；也把批内归一化的偏差问题推到中心。
- RLOO（arXiv:2402.14740，2024 预印本）：用留一基线降低自身相关，比较不同 REINFORCE 基线设计，强调采样数量与基线交互。
- Dr. GRPO（arXiv:2503.20783，2025 预印本）：质疑 GRPO 长度归一化与标准差归一化引入偏差，提出移除相关归一化的变体；结论基于特定推理训练设置，普遍性有争议。
- DAPO（arXiv:2503.14476，2025 预印本）：组合 Clip-Higher、动态采样、token 级策略梯度损失与超长奖励整形，针对熵坍塌、零优势组与长度偏置；收益是多技术共同作用，不能单独归因于归约方式。

开放问题：长序列函数逼近下裁剪重要性采样与 KL 约束的偏差—方差定量准则；组基线与标准差归一化在有限组、非独立样本下的修正；动态采样与自适应熵是否改变任务分布；长度与 token 归约同奖励结构、优势标准化的交互；以及按长度、难度分层的梯度范数与比值分布等诊断指标。

## 自测与面试追问

以下为自测，不是企业真题。先思考再对照提示。

1. 为什么状态基线不改变期望？提示：$\sum_a\pi\nabla\log\pi=\nabla\sum_a\pi=0$，且基线不能依赖动作。
2. 单状态两动作，$p=0.6$，奖励 $(1,0)$，求无基线与 $b=0.6$ 的方差。提示：真实梯度 $0.24$；无基线样本值 $0.4,0$，方差 $0.6\times0.16-0.24^2=0.0384$；$b=0.6$ 两样本均为 $0.24$，方差 0。
3. 写 $T$ 步重要性采样二阶矩并说明覆盖为何不够。提示：$\prod_t(1+\chi^2_t)$，方差贡献为其减 1，随 $T$ 指数增长；覆盖只保证一阶矩。
4. 长回答熵快速下降、组内奖励相同的提示增多、长度上升，优先查什么？提示：零优势组比例与动态采样、归一化与归约权重、熵系数与裁剪界、KL 监控，区分无信号与信号被稀释。
5. 基线、批归一化、重要性采样裁剪各改变什么？何时接受偏差？提示：基线不改期望但限状态依赖；归一化改相对权重与尺度；裁剪以偏差换方差，需监控比值与 KL，不可当作无偏估计的噪声。

## 参考资料与覆盖检查

- [Reinforcement Learning: An Introduction (2nd Edition)](source:sutton-barto-2018)：策略梯度、基线与蒙特卡洛估计的教材表述。
- [High-Dimensional Continuous Control Using Generalized Advantage Estimation](source:gae-2015)：GAE 原论文，多步优势的偏差—方差插值与离策略讨论。
- [OpenAI Spinning Up in Deep RL](source:spinningup-2018)：策略梯度、PPO 裁剪目标与实现指南。

覆盖检查：已覆盖四条要点——基线、奖励白化与优势归一化的尺度效应与目标改变；熵正则 $\beta H$ 防熵坍塌；重要性采样修正与 PPO 裁剪、TRPO KL 控比值方差；序列与 token 归一化的长度偏置。正文含基线最优性推导、重要性采样二阶矩推导、手算三例、伪代码与复杂度、三张表、误区与前沿预印本。边界：策略梯度定理与 REINFORCE 见 [REINFORCE 与策略梯度定理](unit:core.rl.policy-gradient.reinforce)；critic 自举偏差见 [Actor-Critic 与优势函数](unit:core.rl.policy-gradient.actor-critic)；GAE 递推见 [GAE 与偏差-方差权衡](unit:core.rl.policy-gradient.gae)。本页不重复完整 PPO 与 TRPO 证明。


**2024 年以后的相关来源（项目来源库延伸条目，非简报绑定，用于前沿与边界对照）：**

- [The RLHF Book](source:rlhf-book-2024)：2024 年开放教材，综述 RLHF 中策略梯度方差、基线、优势归一化与 KL 控制等工程实践。
- [DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models](source:deepseekmath-2024)：2024 年技术报告，给出 GRPO 等组相对优势估计与归一化设计，可作为方差控制替代路线的近期对照。

## 版本

- 复核日期：`2026-12-24`。
- 来源依据：`sources.json` 中 `sutton-barto-2018`、`gae-2015`、`spinningup-2018`；2024–2025 年 arXiv 工作按预印本处理，应核最新版本与实验设置。
- 本页为独立单元，不复用相邻单元正文。
