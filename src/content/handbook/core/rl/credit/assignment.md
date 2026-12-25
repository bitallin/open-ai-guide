---
uid: core.rl.credit.assignment
kind: unit
title: 稀疏奖励下的信用分配
description: 解释终端稀疏奖励下如何用 GAE、过程奖励与事后重标注把信用分配给 token，并权衡偏差、方差、标注成本与长度归一化。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

在数学推理、代码生成和工具调用中，环境常只在轨迹末端给出对错、测试通过或任务成败，而策略梯度却要更新每个 token。若把同一终端奖励广播给全部 token，就无法解释错误来自题意理解、关键计算还是最后抄写；长轨迹还会让少数关键决策的信号被大量无关 token 稀释。信用分配研究的是：在奖励稀疏、延迟且含噪时，如何把结果信号分配给中间决策。LLM 的长轨迹、指数级动作空间与逐 token KL 惩罚使这一问题更加突出。

学完之后，读者应能：

- 用回报、价值、优势与 GAE 描述 token 级信用信号，说明 γ、λ 如何决定有效信用时域。
- 独立复算 3 token 轨迹的 GAE，并比较 λ=0、0.5、1 时的偏差—方差差异。
- 解释过程奖励模型（PRM）的步骤监督价值、奖励偏差、标注成本与步骤投机。
- 说明 Hindsight Experience Replay（HER）的重标注条件及在 LLM 任务中的限制。
- 分析序列总和、批量 token 均值与等序列权重下的梯度权重及长度偏差。

## 先修与直觉

先修是 [策略梯度](topic:core.rl.policy-gradient) 与 [大模型强化学习](topic:core.rl.llm-rl)；过程监督的背景见 [过程监督](topic:core.reasoning.supervision)。本页属于 [信用分配、探索与多轮 RL](topic:core.rl.credit) 主题的入口。

直觉上，终端奖励像整张卷子的总分，GAE 沿时间反向传递每一步的“意外程度” δ_t，λ 让越早的 TD 残差以几何权重衰减；过程奖励像给中间步骤单独打分；HER 则把未达原目标、但实际完成某子目标的轨迹按达成目标重标，以增加正样本。这个直觉有边界：它依赖马尔可夫前缀状态与可用的价值估计；真实 LLM 中终局正确可能来自猜中答案、提示泄漏或 verifier 盲区，优势不等于因果贡献，广播相同数值也不表示每个 token 负有相同责任。

## 严格定义、符号与假设

把生成写成有限时域 MDP：状态 $s_t$ 是提示词与已生成前缀 $y_{<t}$，动作 $a_t=y_t$ 是词表中的一个 token，$T$ 为生成长度。终端任务奖励 $R(x,y)$ 加在最后一个 token，逐 token KL 惩罚也计入奖励。

| 符号 | 含义与约定 |
| --- | --- |
| $t,T$ | token 步与轨迹长度 |
| $\gamma,\lambda$ | 折扣因子与 GAE 平滑系数 |
| $\beta$ | KL 惩罚系数 |
| $V(s_t)$ | 状态价值，由 critic 估计 |
| $\delta_t$ | TD 残差 |
| $A_t$ | 优势估计或序列级优势 |

回报、价值、动作价值与优势为：

$$
G_t=\sum_{k=t}^{T-1}\gamma^{k-t}r_k,\quad V^\pi(s)=\mathbb{E}_\pi[G_t\mid s_t=s],\quad A^\pi=Q^\pi-V^\pi
$$

带 KL 正则的目标可写为：

$$
J(\theta)=\mathbb{E}_{x,\,y\sim\pi_\theta}\left[R(x,y)-\beta\sum_{t=0}^{T-1}\mathrm{KL}\!\left(\pi_\theta(\cdot\mid s_t)\,\|\,\pi_{\mathrm{ref}}(\cdot\mid s_t)\right)\right]
$$

实际训练用单样本估计 $r_t^{\mathrm{KL}}=-\beta\log\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}$，在 $a_t\sim\pi_\theta$ 时其期望为 $-\beta\mathrm{KL}$，但单样本可正可负、方差较高。总逐步奖励取 $r_t=r_t^{\mathrm{KL}}+\mathbf{1}[t=T-1]R(x,y)$。GAE 的定义为：

$$
\delta_t=r_t+\gamma V(s_{t+1})-V(s_t),\qquad A_t^{\mathrm{GAE}(\gamma,\lambda)}=\sum_{l=0}^{T-1-t}(\gamma\lambda)^l\delta_{t+l}
$$

等价递推为 $A_t=\delta_t+\gamma\lambda A_{t+1}$，边界 $A_T=0$。当 $\gamma\lambda<1$ 时，有效时域与半衰期分别为：

$$
H_{\mathrm{eff}}=\frac{1}{1-\gamma\lambda},\qquad t_{1/2}=\frac{\ln 2}{-\ln(\gamma\lambda)}
$$

需要区分定义、估计与假设：GAE 是对优势的估计器，不是“最优信用分配”定理；$V$ 通常用回归目标 $A_t+V(s_t)$ 训练，但更新 critic 时目标要视为常数。成立条件包括：前缀状态足以刻画条件分布；奖励可加；$V$ 与动作无关而可作基线；严格区分终止与截断；PRM 分数经过校准且不只反映表面形式；HER 需要目标条件策略与独立可验证的达成目标。任一条件被破坏，结论都要重新检验。

## 推导、证明与机制

### 从 n 步优势到 GAE

定义 n 步优势估计：

$$
\hat A_t^{(n)}=\sum_{l=0}^{n-1}\gamma^l r_{t+l}+\gamma^n V(s_{t+n})-V(s_t)
$$

把 TD 残差代入，中间状态价值逐项抵消（telescoping）：

$$
\hat A_t^{(n)}=\sum_{l=0}^{n-1}\gamma^l\bigl[r_{t+l}+\gamma V(s_{t+l+1})-V(s_{t+l})\bigr]=\sum_{l=0}^{n-1}\gamma^l\delta_{t+l}
$$

在无限时域记号下，GAE 是 n 步优势的几何混合：

$$
(1-\lambda)\sum_{n=1}^{\infty}\lambda^{n-1}\hat A_t^{(n)}=\sum_{l=0}^{\infty}(\gamma\lambda)^l\delta_{t+l}
$$

有限轨迹则从末端反向使用递推并以掩码处理边界。由此可见，$\gamma\lambda$ 越接近 1，终端奖励被传播到越早的 token。$\lambda=0$ 时只剩当前 $\delta_t$，终端信号主要通过 critic 的 $V$ 间接到达早期 token；$\lambda=1$ 且 $V(s_T)=0$ 时退化为 $G_t-V(s_t)$ 的蒙特卡洛优势，状态基线通常不引入动作相关偏差，但长轨迹方差很大；$0<\lambda<1$ 用自举换取方差下降，$V$ 不准确时产生偏差。GAE 并未识别因果贡献，它只是按 $(\gamma\lambda)^l$ 重加权 TD 残差。

### 过程奖励：步骤级监督与步骤投机

ORM 只在末端给出 $R$；PRM 则在步骤边界 $t_k$ 给出 $q_\phi(x,z_{1:k})$，表示该步正确或有用的分数。把 $q_k$ 加到 $r_{t_k}$，或在段内广播步骤信号，可以把信用时域从整条轨迹 $T$ 缩短到段长，但引入三类代价：人工或自动步骤标签的噪声与成本（$K$ 步约需 $K$ 个单位标注）、PRM 在分布外或对抗输入上的近似偏差、策略对 PRM 的投机。常见步骤投机包括堆砌冗长“正确废话”、重复简单步骤、把一步拆成多步刷分、迎合 PRM 偏好的措辞或格式。缓解办法是保留 outcome reward 作锚定，对 PRM 加权或门控，在留出集上校准，监控“PRM 分高但最终错误”的样本，并用执行、检索或独立验证器核查；同时惩罚无信息长度。[Let's Verify Step by Step](source:lets-verify-2023) 用人工步骤标注训练 PRM，并在数学推理候选解验证中展示过程监督的价值；该结论受其数据集与设置限制，不能直接推出任意 PRM 加入 RL 都稳定有效。

### HER 的重标注机制

HER 面向目标条件 MDP：策略为 $\pi(a\mid s,g)$，奖励为 $r_g$。轨迹虽未达成原目标 $g$，但终态实际达成 $g'=f(s_T)$。若 $g'$ 是独立可验证且有意义的目标，可把回放样本的目标改为 $g'$ 并赋 $r_{g'}$，将失败轨迹转化为正样本。成功使用需要目标条件策略、可靠的目标达成判定，以及处理行为策略仍按原目标 $g$ 采样带来的分布错配；重标目标不能让“错误答案”本身成为目标，否则会系统性奖励错误。对开放式对话、单一答案或不可验证任务，若不存在合法 $g'$，HER 不适用；若 $g'$ 过于平凡，则会产生刷分型正样本。

### 序列与 token 归一化

设每个 token 的代理损失为 $\ell_{i,t}$（由优势加权），三种常见写法是：

$$
\mathcal L_{\mathrm{seq}}=\frac1B\sum_i\sum_t\ell_{i,t},\qquad \mathcal L_{\mathrm{tok}}=\frac1{\sum_i T_i}\sum_i\sum_t\ell_{i,t},\qquad \mathcal L_{\mathrm{bal}}=\frac1B\sum_i\frac1{T_i}\sum_t\ell_{i,t}
$$

若同一序列级优势 $A_i$ 被广播到所有 token，且每个 token 的梯度尺度相近，前两者给序列 $i$ 的总权重正比于 $T_i$，长序列会获得更多梯度；$\mathcal L_{\mathrm{bal}}$ 让每个序列的总权重固定为 $1/B$，但序列内每个 token 的权重是 $1/(BT_i)$，短序列 token 的权重反而更大。三种写法都在编码“什么算一个信用单位”的假设，没有脱离目标和数据分布的普适默认解；必须与 KL 项、PPO 裁剪和评估口径配套检查。

## 算法、机制与复杂度

```text
algorithm token_gae(r, V, gamma, lam, terminated, truncated, V_boot):
  # T steps; r[t] includes token KL reward and terminal R on last step
  # V[t] approximates V(s_t); V[T] is defined for non-terminal end state
  A_next <- 0
  for t <- T-1 downto 0:
    if terminated[t]:
      v_next <- 0; keep <- 0
    else if truncated[t]:
      v_next <- V_boot[t]; keep <- 0
    else:
      v_next <- V[t+1]; keep <- 1
    delta <- r[t] + gamma * v_next - V[t]
    A[t] <- delta + gamma * lam * keep * A_next
    target[t] <- A[t] + V[t]
    A_next <- A[t]
  return A, target
```

单条轨迹的 GAE 计算是 $O(T)$ 时间、$O(T)$ 输出空间；按上述顺序反推只需 $O(1)$ 额外空间，批量代价为 $O(\sum_i T_i)$。主要实现风险包括：终止/截断标记与时间索引错位；把 padding 当成真实 token 计入归一化；把截断当终止，漏掉 $V_{\mathrm{boot}}$；$\gamma\lambda\approx1$ 时浮点累加误差；对每条轨迹最后一个位置漏标终止或截断，导致反向传播错误串接。PRM 每条轨迹需对 $K$ 个步骤边界打分，成本约 $O(K)$ 次模型前向或相应标注；HER 对一条失败轨迹可按候选目标生成最多 $O(K)$ 条重标样本，需要控制回放比例与验证成本。

## 手算示例

设一条 3 token 轨迹，$\gamma=1$、$\lambda=0.5$、$\beta=0.1$；逐 token KL 估计为 $[0.2,0.4,0.1]$，故 KL 惩罚为 $[-0.02,-0.04,-0.01]$。末端 verifier 给出 $R=1$，因此 $r=[-0.02,-0.04,0.99]$。取 $V(s_0)=0.20$、$V(s_1)=0.35$、$V(s_2)=0.50$、终止后 $V(s_3)=0$。

| $t$ | $r_t$ | $V(s_t)$ | $V(s_{t+1})$ | $\delta_t$ |
| --- | --- | --- | --- | --- |
| 0 | -0.02 | 0.20 | 0.35 | 0.13 |
| 1 | -0.04 | 0.35 | 0.50 | 0.11 |
| 2 | 0.99 | 0.50 | 0.00 | 0.49 |

逐步复算：$\delta_0=-0.02+0.35-0.20=0.13$，$\delta_1=-0.04+0.50-0.35=0.11$，$\delta_2=0.99+0-0.50=0.49$。反向递推：

$$
A_2=0.49,\qquad A_1=0.11+0.5\times0.49=0.355,\qquad A_0=0.13+0.5\times 0.11+0.5^2\times 0.49=0.3075
$$

不同 λ 的结果对比如下：

| $\lambda$ | $A_0$ | $A_1$ | $A_2$ | 有效时域 |
| --- | --- | --- | --- | --- |
| 0 | 0.13 | 0.11 | 0.49 | 1 |
| 0.5 | 0.3075 | 0.355 | 0.49 | 2 |
| 1 | 0.73 | 0.60 | 0.49 | 不衰减（$\gamma=1$） |

核对：$\lambda=1$ 时 $A_0=G_0-V(s_0)=(-0.02-0.04+0.99)-0.20=0.93-0.20=0.73$，$A_1=G_1-V(s_1)=0.95-0.35=0.60$；与表中一致。$\lambda=0$ 时早期 token 只剩当前 TD 残差，终端奖励只能通过 critic 的 $V$ 间接进入。

长度归一小例：$B=2$，两条序列长度 $T_1=4$、$T_2=16$，序列级优势均为 $1$，假设每个 token 的梯度尺度相同。

| 归一化 | 每 token 权重 | 4-token 序列总权重 | 16-token 序列总权重 |
| --- | --- | --- | --- |
| $\mathcal L_{\mathrm{seq}}$（除以 $B$） | 1/2 | 2 | 8 |
| $\mathcal L_{\mathrm{tok}}$（除以 $\sum T=20$） | 1/20 | 0.20 | 0.80 |
| $\mathcal L_{\mathrm{bal}}$（除以 $BT_i$） | 1/8 与 1/32 | 0.50 | 0.50 |

若长度与优势相关，归一化选择会改变优化激励；应同时按长度分桶观察成功率、KL、梯度范数与截断率。HER 的小例子：原任务是“预订 9 点会议室”，轨迹因会议室被占用而失败，但成功查询可用性、列出替代时段并通知用户；若“找出可用时段并通知用户”是可独立验证的子目标，可把该轨迹按此子目标重标为正样本，不能把“输出错误答案”重标为成功。

## 变体、比较与权衡

| 方法 | 信用信号 | 偏差来源 | 方差与成本 | 适用条件与主要风险 |
| --- | --- | --- | --- | --- |
| 蒙特卡洛（$\lambda=1$） | 整段回报减基线 | 状态基线通常低偏差 | 长轨迹高方差；成本低 | 短中轨迹；稀疏长任务易被方差淹没 |
| TD(0)（$\lambda=0$） | 单步 $\delta_t$ | $V$ 不准或滞后时偏差高 | 低方差；需 critic | 需较准确的价值；critic 失准时早期信用错误 |
| GAE（$0<\lambda<1$） | $(\gamma\lambda)^l$ 加权 $\delta$ | 自举与截断偏差 | 偏差—方差可调；需 critic | 通用 token 级；需正确掩码、λ 与归一化 |
| 过程奖励 PRM | 步骤或段落分数 | 奖励模型偏差与标注噪声 | 缩短有效时域；标注贵 | 可分解且可验证步骤；需防步骤投机 |
| HER 重标注 | 按实际达成目标重赋奖励 | 目标或分布错配 | 增加正样本；需 verifier | 目标条件、存在可验证子目标；错误重标风险 |

逐 token KL 是密集正则项而不是正确性过程奖励：β 过大时模型会以减少生成或收缩分布换稳定，不能把它当成步骤正确性信号。选择方法时应先确认信号来源是否可靠：critic 可训练、轨迹中等长时，中间 λ 的 GAE 提供可控折中；轨迹极长且 critic 难以及时拟合时，critic-free 的组相对优势更常见，但组内方差与长度归一化仍需单独处理；有步骤标注与执行验证预算时，PRM 可作为 outcome 的辅助或门控；只有目标条件明确、verifier 可靠且失败轨迹充分时，HER 才会带来增益。不要用未校准的 PRM、HER 与序列归一化叠加来“凑稠密信号”。

## 成立条件、反例、误区与局限

- **误区：终端奖励相同，所以每个 token 功劳相同。** 反例：模板词与关键数字 token 的 $\nabla\log\pi$ 敏感性、概率质量和因果作用不同；广播同一个 $A$ 只说明信号相同，不说明责任相同。
- **误区：GAE 是无偏的，λ 只是平滑参数。** 当 $\lambda<1$ 时，自举依赖 $V$；$V$ 训练滞后、状态表示不足、截断未 bootstrap 或 $\gamma<1$ 改变了任务目标时都会引入偏差；$\lambda=1$ 降低自举偏差却显著增大方差，不能认为越大越好。
- **误区：PRM 越密越准。** PRM 可能奖励表面正确、冗长或拆分的步骤；步骤奖励若压过 outcome，策略会优化 PRM 而非任务；标注成本随步骤数增长，且 PRM 在留出分布外可能失效。
- **误区：HER 能把任意失败变正样本。** 没有目标条件策略、可靠 verifier 或合法替代目标时，重标会奖励错误或制造平凡目标；把模型错误输出重标为目标尤其危险。
- **误区：长度归一化只是实现细节。** 它直接决定序列与 token 的梯度权重；当长度与优势相关时，序列总和与等序列均值给出不同激励，必须结合长度分桶指标诊断。

条件被破坏时，例如奖励模型被 hack、状态非马尔可夫、$V$ 严重失准，或把截断当终止，优势方向可能错误；此时增大 λ 或提高 PRM 密度只会放大偏差。GAE 也不能修复错误的奖励定义或缺失的观测信息。

## 前沿与开放问题

2024 年以后，信用分配研究更明显转向 Agent 长程任务与 critic-free 规模化；下列文献按来源类型分别标注，不把预印本或技术报告的最佳结果当作普遍共识。

- [The Landscape of Agentic Reinforcement Learning for LLMs: A Survey](source:agentic-rl-survey-2025)（Zhang et al., 2025；综述/预印本）梳理 LLM Agent RL 的环境、奖励、多轮工具调用与信用分配问题，价值在于问题图谱与开放问题整理，而非单一算法的实证优越性。
- [Kimi k1.5: Scaling Reinforcement Learning with LLMs](source:kimi-k15-2025)（Kimi Team, 2025；技术报告/预印本）探索长上下文 RL 的规模化，采用无 critic 的简化 RL 与采样、长度控制等配置；它提示超长轨迹下逐 token critic 可能难以及时拟合，结果驱动信号是替代路线，但具体配方依赖模型、数据与基础设施，不能直接外推。
- [Let's Verify Step by Step](source:lets-verify-2023)（Lightman et al.；arXiv 2023，ICLR 2024 同行评议）以人工步骤标注训练 PRM，在数学推理候选解验证中体现过程监督价值；其设置特定，不能证明任意 PRM 与任意 RL 组合都有效。

开放问题包括：长轨迹下 GAE、组相对优势与序列级比值的偏差—方差是否有闭式刻画；过程奖励如何低成本扩展并抵抗步骤投机；开放任务中 HER 的目标发现与错误重标边界；critic-free 方法如何保持长度公平并处理截断。相关理论可进一步阅读 [强化学习理论](topic:core.rl.theory) 与 [RLVR](topic:core.rl.rlvr)。

## 自测与面试追问

以下为自测题，不是企业真题。

1. 概念：λ 控制什么？λ=0 与 λ=1 分别退化为哪种估计？要点：λ 控制 TD 残差权重 $(\gamma\lambda)^l$ 与有效时域；0 为 TD(0)，依赖 $V$；1 为蒙特卡洛减基线，方差大但自举偏差小。
2. 计算：用上面的 $r,V$，取 $\gamma=1$、$\lambda=0.5$，求 $A_0,A_1,A_2$；λ 取 0 与 1 时 $A_0$ 各是多少？要点：$0.3075,0.355,0.49$；$0.13$；$0.73$。
3. 设计：长思维链只有 0/1 结果奖励，有一个有噪声且标注预算有限的 PRM，应如何组合？要点：outcome 为主锚，PRM 门控或小权重用于段级，留出集校准，监控高 PRM 却失败的样本，防冗长与拆步，不能单独优化 PRM。
4. HER：需要哪些条件？举一个 LLM Agent 例子并说明何时不适用。要点：目标条件策略、独立可验证的达成目标；原目标失败但完成可验证子目标；不可验证任务或把错误输出重标为目标时不适用。
5. 归一化：长度 4 和 16 的两序列均取 $A=1$，比较三种归一化下两序列总权重；如何选？要点：序列总和为 $2:8$，批量 token 均值为 $0.20:0.80$，等序列权重为 $0.50:0.50$；选择取决于信用单位、KL 与裁剪口径及评估目标，并按长度分桶检查。

## 参考资料与覆盖检查

- [High-Dimensional Continuous Control Using Generalized Advantage Estimation](source:gae-2015)（Schulman et al., 2015；同行评议论文）——GAE 原始定义与偏差—方差讨论。
- [Let's Verify Step by Step](source:lets-verify-2023)（Lightman et al.；arXiv 2023，ICLR 2024 同行评议）——过程监督与 PRM。
- [Hindsight Experience Replay](source:her-2017)（Andrychowicz et al., 2017；同行评议论文）——目标条件重标注。
- [The Landscape of Agentic Reinforcement Learning for LLMs: A Survey](source:agentic-rl-survey-2025)（Zhang et al., 2025；综述/预印本）——Agentic RL 的信用分配与长程任务问题图谱。
- [Kimi k1.5: Scaling Reinforcement Learning with LLMs](source:kimi-k15-2025)（Kimi Team, 2025；技术报告/预印本）——无 critic 简化 RL 与长上下文扩展。

覆盖检查：本单元覆盖了终端回报分配到 token 的 GAE/逐 token KL、λ 对有效时域的控制；过程奖励的步骤监督、奖励偏差、标注成本与防步骤投机；HER 按实际达成目标重标注的条件与风险；以及优势归因下的长度与 token 归一化。相邻边界如下：探索策略（ε-greedy、UCB、Thompson 采样、RND、温度与 top-p）见 [探索策略](unit:core.rl.credit.exploration)；多轮对话中的轮次级奖励、工具返回观测与跨轮状态见 [多轮对话与工具调用的信用分配](unit:core.rl.credit.multiturn)；分阶段课程、分段折扣、长程稳定化与 critic-free 训练见 [长程任务、过程奖励与稳定训练](unit:core.rl.credit.longhorizon)。

## 版本

复核日期：2026-12-24；全部数值示例可按文中步骤复算，来源与前沿表述已按预印本/技术报告/同行评议类型区分。
