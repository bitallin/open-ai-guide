---
uid: core.rl.llm-rl.pg
kind: unit
title: 策略梯度实现：PPO、critic 与优势
description: 从 token 级策略梯度出发，推导 PPO 裁剪目标、GAE 优势与 critic 训练，并手算优势传播与 off-policy 偏差来源。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

把生成写成 MDP（见[把生成过程写成 MDP/bandit](unit:core.rl.llm-rl.mdp)）并写出 KL 正则目标（见[KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)）之后，核心工程问题是：怎样把目标变成可在大模型上稳定运行的参数更新？语言模型的动作空间是数万到数十万词的词表，轨迹长达数千 token，奖励模型通常只在序列末尾给标量，而采样一条回答就要跑一次大模型前向。若直接用 REINFORCE，同一回答的所有 token 乘同一个终端回报，方差大、信用分配粗；若一步更新过大，旧策略数据迅速失效，KL 也会失控。PPO、critic 与 GAE 的组合回答三个问题：终端奖励如何分摊到每个 token，更新幅度如何受控，旧 rollout 如何安全复用。

学完本单元应能：

- 写出 token 级 PPO 裁剪目标、critic 价值损失与带 KL 惩罚的 RLHF 目标，解释掩码、归一化与裁剪范围处理什么。
- 从对数导数技巧推导策略梯度，说明基线为何不引入偏差，以及 GAE 如何在偏差与方差间插值。
- 追踪序列级 RM 奖励经 KL 惩罚、reward-to-go、GAE 与优势归一化变成逐 token 更新权重的全过程，并完成手算。
- 解释 critic 的预测目标、共享主干与初始化选择，说明 value 拟合误差与 $\lambda$ 对长序列信用分配的影响。
- 识别旧策略采样、温度以及推理/训练引擎不一致造成的 off-policy 偏差，并提出监控与缓解措施。

## 先修与直觉

本单元建立在[策略梯度基础](topic:core.rl.policy-gradient)、[强化学习基础](topic:core.rl.foundations)与[RLHF 与偏好学习](topic:core.posttrain.rlhf)之上，前两者提供似然比与基线语言，后者说明偏好奖励为何需要 KL 约束。

有用的直觉是“长作文批改”：actor 是写作文的学生，RM 是只打总分的阅卷老师，参考策略 $\pi_{\mathrm{ref}}$ 是学生原来的文风，KL 惩罚按“每句偏离原风格多少”扣分；critic 是随堂助教，在每个句首预测最终总分；优势 $\hat A_t$ 表示“从这句话往后看，预期最终结果比助教当前预测好多少”；PPO 裁剪则像“每轮修改对每个词的倾向不能偏离上一版太远”。终端总分先由助教分摊到各句，策略梯度再按“超预期程度”放大或缩小对应 token 的对数概率。

适用边界：$\pi_{\mathrm{ref}}$ 是参考风格而非正确答案，RL 会主动寻找 RM 的盲区；critic 与 RM 都是学出来的，都会出错；PPO 裁剪约束的是相对旧策略 $\pi_{\mathrm{old}}$ 的一步，不是相对 $\pi_{\mathrm{ref}}$ 的长期漂移；长序列中优势与长度、KL 与归一化相互耦合。因此直觉在 critic 准确、奖励密集、近似 on-policy 时最可靠；在稀疏终端奖励、critic 失准、异步陈旧数据或 reward hacking 下会失效。

## 严格定义、符号与假设

**定义 1（token MDP 与策略）** 固定提示 $x$，状态 $s_t=(x,y_{<t})$，动作 $a_t\in\mathcal V$ 为第 $t$ 个响应 token，转移为确定性拼接 $s_{t+1}=f(s_t,a_t)$，响应长 $T$，终止状态 $s_{T+1}$ 对应 EOS 或被截断。策略 $\pi_\theta(a_t\mid s_t)$ 是语言模型在位置 $t$ 的下一 token 分布；$\pi_{\mathrm{ref}}$ 是固定的参考策略（通常是 SFT 模型），$\pi_{\mathrm{old}}$ 是本轮 rollout 时的策略快照。$|\mathcal V|$ 很大但固定，状态空间随长度指数增长且只能沿采样轨迹访问；按位置看，每个状态上的决策是巨大词表上的分类分布。

**定义 2（KL 正则目标的 token 奖励化）** 终端奖励 $r_\phi(x,y)$ 由 RM 或 verifier 在序列结束给出。将 KL 正则展开为逐 token 对数比之和，可定义 $r_t=-\beta\log\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}$（$t<T$），$r_T=r_\phi(x,y)-\beta\log\frac{\pi_\theta(a_T\mid s_T)}{\pi_{\mathrm{ref}}(a_T\mid s_T)}$。需要区分：原始目标是 $J(\theta)=\mathbb E_{x,y\sim\pi_\theta}[r_\phi(x,y)-\beta\mathrm{KL}(\pi_\theta(\cdot\mid x)\|\pi_{\mathrm{ref}}(\cdot\mid x))]$；把 $r_t$ 塞进回报是策略梯度估计视角，rollout 时常以 $\pi_{\mathrm{old}}$ 的记录值并停止梯度计算。

**定义 3（token 比率与 PPO 裁剪目标）** 定义 $\rho_t(\theta)=\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{old}}(a_t\mid s_t)}=\exp(\log\pi_\theta(a_t\mid s_t)-\log\pi_{\mathrm{old}}(a_t\mid s_t))$。对每个 token 定义裁剪代理项 $\ell_t(\theta)=\min(\rho_t(\theta)\hat A_t,\mathrm{clip}(\rho_t(\theta),1-\epsilon,1+\epsilon)\hat A_t)$。令 $m_t=1$ 表示响应 token、$m_t=0$ 表示提示词或填充，则 token 级 actor 损失为 $L_{\mathrm{actor}}(\theta)=-\frac{1}{\sum_t m_t}\sum_t m_t\ell_t(\theta)$。训练目标是最大化 $L^{\mathrm{CLIP}}$（即最小化 $L_{\mathrm{actor}}$）。完整损失通常写为 $L(\theta,\psi)=L_{\mathrm{actor}}(\theta)+c_vL_V(\psi)-c_HH(\pi_\theta)$；也有实现先把 KL 并入奖励再统一裁剪，两者梯度并不完全相同。

**定义 4（GAE 优势）** 给定 critic $V_\psi(s)$ 与 token 奖励 $r_t$，TD 误差为 $\delta_t=r_t+\gamma V_\psi(s_{t+1})-V_\psi(s_t)$，广义优势估计为 $\hat A_t^{\mathrm{GAE}(\gamma,\lambda)}=\sum_{l=0}^{T-t}(\gamma\lambda)^l\delta_{t+l}$，等价递推为 $\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$，终端 $\hat A_T=\delta_T$。LLM RLHF 常取 $\gamma=1$、$V_\psi(s_{T+1})=0$，使 EOS 处奖励在各 token 间不被位置折扣系统性缩水；但长度偏置仍会通过 KL、归一化与 critic 进入。

**定义 5（critic 价值目标与损失）** critic 预测从状态 $s_t$ 出发的回报，逐 token 记为 $V_\psi(s_t)$。以 GAE 为优势时常用价值目标 $\hat G_t=\hat A_t+V_{\psi_{\mathrm{old}}}(s_t)$（目标停止梯度），或直接用蒙特卡洛回报 $G_t=\sum_{k=t}^T\gamma^{k-t}r_k$；价值损失 $L_V(\psi)=\frac{1}{\sum_t m_t}\sum_t m_t(V_\psi(s_t)-\hat G_t)^2$（亦可 Huber 或带价值裁剪）。价值目标只在响应 token 上定义，提示与填充位置被掩码。

| 符号 | 含义 | 约定/条件 |
|---|---|---|
| $x,y,a_t$ | 提示、响应、第 $t$ 个 token | 词表 $\mathcal V$ 有限但巨大 |
| $\pi_\theta,\pi_{\mathrm{old}},\pi_{\mathrm{ref}}$ | 当前策略、采样快照、参考策略 | $\pi_{\mathrm{ref}}$ 固定；$\pi_{\mathrm{old}}$ 每轮冻结 |
| $\rho_t$ | token 概率比 $\pi_\theta/\pi_{\mathrm{old}}$ | 需 $\pi_{\mathrm{old}}>0$ 于采样支持 |
| $m_t$ | 响应 token 掩码 | 提示/填充为 0 |
| $r_\phi,r_t$ | RM 终端奖励、token 奖励 | 终端评分加逐 token KL 惩罚 |
| $\beta$ | KL 惩罚系数 | 控制对 $\pi_{\mathrm{ref}}$ 的信任强度 |
| $\gamma,\lambda$ | 折扣与 GAE 参数 | 常取 $\gamma=1$，$\lambda\in[0,1]$ |
| $\delta_t,\hat A_t$ | TD 误差、优势估计 | 由 critic 与奖励递推 |
| $V_\psi$ | critic 价值函数 | 共享主干或独立模型 |
| $\epsilon$ | PPO 裁剪范围 | 常见 0.1–0.3，任务与实现相关 |
| $K,c_v,c_H$ | 每批更新轮数、价值权重、熵权重 | 经验超参 |

**假设**：奖励可加且轨迹在 EOS 或截断处结束；不计位置折扣时 $\gamma=1$；行为策略 $\pi_{\mathrm{old}}$ 与目标策略支持兼容；优势与比率在更新前固定；critic 误差与数据分布偏移在实现中受控。基线无偏性、GAE 的 $\lambda=1$ 恒等式属于可证明结论；clip 范围、归一化、共享主干、初始化属于经验工程选择，不是普适定理。

## 推导、证明或机制

### 从轨迹回报到 token 级策略梯度

设 $\tau=(s_1,a_1,\dots,s_T,a_T)$，确定性转移给出 $P_\theta(\tau)=\prod_{t=1}^T\pi_\theta(a_t\mid s_t)$（提示固定）。用对数导数技巧 $\nabla_\theta P_\theta=P_\theta\nabla_\theta\log P_\theta$ 得 $\nabla_\theta J=\int\nabla_\theta P_\theta(\tau)G(\tau)\,d\tau=\mathbb E_{\pi_\theta}[\nabla_\theta\log P_\theta(\tau)G(\tau)]$。由于 $\nabla_\theta\log P_\theta=\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)$，且 $t$ 之后的动作不影响 $t$ 之前的奖励，应用 reward-to-go 得 $\nabla_\theta J=\mathbb E_{\pi_\theta}[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)G_t]$，其中 $G_t=\sum_{k=t}^T\gamma^{k-t}r_k$。对任意只依赖状态 $s_t$ 而不依赖 $a_t$ 的基线 $b(s_t)$，有 $\mathbb E_{a_t\sim\pi_\theta}[\nabla_\theta\log\pi_\theta(a_t\mid s_t)b(s_t)]=b(s_t)\nabla_\theta\sum_a\pi_\theta(a\mid s_t)=0$，故减去基线不改变梯度期望，只影响方差；最优基线近似 $\mathbb E[G_t\mid s_t]$，而 critic 正是它的可学习估计。

在 LLM 中，$\nabla_\theta\log\pi_\theta(a_t\mid s_t)=\nabla_\theta z_{a_t}-\sum_{v}\pi_\theta(v\mid s_t)\nabla_\theta z_v$，其中 $z$ 是词表 logits。实际梯度表现为按优势加权调整被采样 token 的对数概率，但归一化项让更新同时作用于整个词表的 logits；因此“只改选中 token”只是直觉，不是完整梯度。

关于 KL 项：若把 $-\beta\log(\pi_\theta/\pi_{\mathrm{ref}})$ 作为停梯度奖励再回传，在样本来自 $\pi_\theta$ 且无重要性裁剪时，其策略梯度与对 KL 求导一致（$\mathbb E_{\pi_\theta}[\nabla\log\pi_\theta]=0$，常数项期望为零）。但实现中常用 $\pi_{\mathrm{old}}$ 的记录对数概率、k1/k2/k3 等采样估计（见[KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)）、裁剪与优势归一化，因此它是对原目标的近似。k1 可逐样本为负，若当作奖励可能诱使策略钻空子；k3 $=(r-1)-\log r$（$r=\pi_{\mathrm{ref}}/\pi_\theta$）逐点非负且无偏，但方差与实现细节仍需监控。

### GAE 的递推、偏差与方差

由 $\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$，当 $\lambda=0$ 时 $\hat A_t=\delta_t$，是单步 TD 优势，方差低但强依赖 critic 与 bootstrap；当 $\lambda=1$ 且 $\gamma=1$ 时，$\sum_{l=0}^{T-t}\delta_{t+l}=\sum_{l=0}^{T-t}(r_{t+l}+V(s_{t+l+1})-V(s_{t+l}))$，逐项相消并用 $V(s_{T+1})=0$ 得 $\hat A_t^{(\lambda=1)}=G_t-V(s_t)$，即蒙特卡洛回报减基线，方差高但对 critic 偏差的敏感度低。中间 $\lambda$ 以指数权重 $(\gamma\lambda)^l$ 混合各步 TD 误差：有效传播长度约为 $1/(1-\lambda)$，对长序列尤其关键。

终端 RM 奖励注入 GAE 有两条通道：早期 token 的 $\delta_{t+l}$ 包含 $V(s_{t+l+1})$，而 critic 本应把未来终端奖励编码进价值；同时终端奖励所在时刻的 $\delta_T$ 通过 $(\gamma\lambda)^{T-t}$ 的权重反传。若 critic 准确，$\lambda<1$ 可用较低方差传播长程信用；若 critic 欠拟合或严重高估/低估未来回报，则 $\delta_t$ 的 bootstrap 偏差沿轨迹传播，$\lambda$ 越小越依赖错误的 critic，早期 token 可能只得到 KL 惩罚而几乎收不到 RM 奖励。这就是“value 拟合误差与 GAE 的 $\lambda$ 直接影响信用分配”的机制。当 $\gamma<1$ 时，越早的 token 被 $(\gamma)^{k-t}$ 折扣得越多，长序列总回报缩小且对长度产生偏置；因此 $i$ 类实现偏好 $\gamma=1$。

### 从重要性采样到 PPO 裁剪

PPO 希望在 $\pi_{\mathrm{old}}$ 采到的数据上估计 $\pi_\theta$ 的目标。若 $\pi_{\mathrm{old}}(a\mid s)>0$ 覆盖 $\pi_\theta$ 的支持，则重要性采样恒等式给出 $\mathbb E_{a\sim\pi_\theta}[f(a)]=\mathbb E_{a\sim\pi_{\mathrm{old}}}[\frac{\pi_\theta(a\mid s)}{\pi_{\mathrm{old}}(a\mid s)}f(a)]$。序列级的概率比是 $\prod_t\rho_t$，在长序列上方差极大；把策略对数概率按 token 分解并对每个 token 使用 $\rho_t$ 与逐 token 优势 $\hat A_t$，得到近似代理目标 $L^{\mathrm{CPI}}(\theta)=\mathbb E_t[\rho_t(\theta)\hat A_t]$。PPO 的裁剪目标 $\min(\rho_t\hat A_t,\mathrm{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)$ 是对 $L^{\mathrm{CPI}}$ 的悲观下界式修改：最大化时只会截断“朝改进方向走得过远”的项（$\hat A_t>0$ 且 $\rho_t>1+\epsilon$，或 $\hat A_t<0$ 且 $\rho_t<1-\epsilon$），而对朝变差方向的项保留梯度。于是裁剪区间外的改进项梯度为零，区间内的项照常回传；它把每步变化限制成软约束，避免一次更新把旧策略的采样分布彻底甩开。

必须区分两个参照：PPO 裁剪锚定 $\pi_{\mathrm{old}}$（限制一步更新幅度），KL 惩罚锚定 $\pi_{\mathrm{ref}}$（限制长期偏离参考模型）。没有 KL，策略可在一轮轮小步更新中不断远离 $\pi_{\mathrm{ref}}$ 去钻 RM 空子；没有裁剪，即使 KL 最终有罚，单步也可能因比率过大破坏优化或让旧数据失效。PPO 裁剪本身只是启发式软约束（原文以实验为主），没有严格单调改进定理；在 token 级、多 epoch、minibatch 与固定优势估计下更是近似。

### critic、归一化与奖励白化

critic 通常与 actor 共享 Transformer 主干、在顶部加标量价值头，以节省显存并共享表示；也可使用独立 value 模型以解耦优化，代价是额外前向/反向与参数显存。共享时 critic 梯度也会更新主干，价值损失权重 $c_v$ 过大可能干扰策略表示；独立时显存近翻倍、但调参更清晰。初始化可从零开始，也可把 RM 的标量头与主干复制到 critic（RM 已学习“序列质量”的标量表示），前者无偏但早期预测接近 0、方差大，后者加速早期但 RM 目标（排序/偏好）与逐 token 回报目标并不一致，会带来先验偏差。

价值目标的常见形式是 $\hat G_t=\hat A_t+V_{\psi_{\mathrm{old}}}(s_t)$（停梯度）；当 $\lambda=1$ 时它等于 MC 回报，$\lambda=0$ 时退化为 $r_t+\gamma V(s_{t+1})$。若 $\lambda$ 小且 critic 严重失准，优势可被 bootstrap 偏差主导；可监控解释方差 $\mathrm{EV}=1-\mathrm{Var}(G-\hat V)/\mathrm{Var}(G)$、价值损失、clip fraction 与每 token KL。价值裁剪（把新价值限制在旧价值附近）在部分实现中用于稳定训练，但不是必需，且会引入偏差。

优势归一化通常按 batch 计算 $\tilde A_t=(A_t-\mu_A)/(\sigma_A+10^{-8})$，它对优势的仿射变换近似不变，能稳定与学习率、奖励尺度相关的梯度范数；但小批量 $\sigma_A$ 估计噪声大，稀疏奖励下可能放大单个异常 token，且会抹平“是否真正优于平均”的绝对信息。reward whitening 在 GAE 前对 RM 分数或回报做 $(r-\mu_r)/(\sigma_r+10^{-8})$（或使用 running stats），会改变奖励与 KL 的相对尺度：若先加 KL 再白化整个 token 奖励，β 的有效强度被隐式重标，因此应记录归一化前后尺度、对 RM 分数单独白化并显式重标 β，或采用带目标 KL 的自适应 β（如 InstructGPT 报告采用逐 token KL 惩罚并动态调系数）以避免两套尺度互相抵消。clip range $\epsilon$ 过小导致更新保守、clip fraction 与样本浪费上升；过大则比率与策略移动过快、旧数据与 critic 迅速失配；应结合吞吐、KL 与稳定性监控调整，而非套用普适常数。

### rollout、温度与引擎不一致

PPO 默认 rollout 来自 $\pi_{\mathrm{old}}$，但生成时常用温度、top-k/top-p、重复惩罚、停止串与长度上限。若采样分布为 $\pi_{\mathrm{old}}^{(T)}(a\mid s)\propto\exp(z_a/T)$，则行为策略不等于原始温度 1 的 $\pi_{\mathrm{old}}$；标准实现若仍用未调温 log 概率计算 $\rho_t$，或只记录过滤后的采样 log 概率而不校正截断，比率就不是真正的 $\pi_\theta/b$ 重要性比。截断还会把某些 token 的行为概率变为 0，使重要性采样支持条件被破坏，比率修正失效，只能靠裁剪近似。把温度、top-p 等生成参数纳入行为策略日志，或在更新前用训练引擎对每条轨迹重新计算 $\log\pi_{\mathrm{old}}$，能减小一部分不一致，但无法完全消除行为分布与旧策略目标的差异。

另一来源是推理引擎与训练引擎不同步：vLLM 等推理引擎与 FSDP/张量并行的训练器可能使用不同精度（bf16/fp32）、不同融合算子、不同 KV cache 与并行切分，导致同一模型计算的 log 概率有数值差；异步流水线中 rollout worker 也可能持有落后若干版本的权重。若 fast rollout 策略与 stats 中的 $\pi_{\mathrm{old}}$ 不一致，$\rho_t$ 在第一步更新时就不等于 1，PPO 的裁剪与优势归因都建立在错位的比率上，形成 off-policy 偏差。工程缓解包括：统一模板、分词器与模型版本；在训练侧重算 old logprobs 并监控第一步比率均值与方差；限制异步版本差（staleness）；监控有效样本量 $\mathrm{ESS}=(\sum w)^2/\sum w^2$（用近似 token 比率）、clip fraction、序列长度与 KL；把过期数据丢弃或降权；以及用类似 verl/HybridFlow 的编排把 rollout 与训练资源解耦但保持版本可追踪。

## 算法/机制与复杂度

```text
输入: 提示分布 D, 初始策略 π_θ, 参考策略 π_ref, 奖励模型 r_φ
初始化: 参考模型冻结; critic V_ψ 共享主干或独立; 记录 π_old 版本
超参: β, γ=1, λ, ε, K(epochs), B(rollouts), 批大小
循环:
  1. 用 π_old 对 x~D 采样 y, 记录行为 logp, mask 与序列长度
  2. 终端 RM 分 r_φ(x,y) + 逐 token KL 奖励 -β(logp_old - logp_ref)
  3. 计算 V_ψ(s_t); δ_t = r_t + γV(s_{t+1}) - V(s_t)
  4. 逆序计算 A_t = δ_t + γλA_{t+1}; 目标 G_t = A_t + V(s_t) 停止梯度
  5. 对响应 token 做优势归一化(可选 reward whitening)
  6. 重复 K 个 epoch:
       重新前向 π_θ 得 logp_new 与 V_ψ
       ρ_t = exp(logp_new - logp_old)
       L_actor = -sum_t m_t min(ρ_t A_t, clip(ρ_t,1-ε,1+ε) A_t) / sum_t m_t
       L_value = sum_t m_t (V_ψ(s_t) - G_t)^2 / sum_t m_t
       L = L_actor + c_v L_value - c_H H(π_θ)
       反传、梯度裁剪并更新 θ, ψ
  7. 记录 KL、clip fraction、价值解释方差、长度与回报; 更新 π_old 快照
输出: 训练后的策略 π_θ
```

伪代码中第 2 步与第 6 步是两种实现语义：把 KL 放进奖励并经过裁剪，与把解析 KL 直接加到损失，梯度与稳定性都不同；需要固定约定并在实验中说明。

| 阶段 | 主要计算 | 时间量级 | 内存瓶颈 | 备注 |
|---|---|---|---|---|
| Rollout 采样 | B 条长度 T 自回归生成 | 每 token 前向；总时间与 B、T、上下文长度成正比 | KV cache 随 B、T、层数与头维增长 | 通常是主算力与长尾瓶颈 |
| Critic 前向 | 每 token 一个标量头 | 与 actor 同阶（共享时边际很小） | 共享主干省一份参数；独立模型近翻倍 | 逐 token 价值增加少量输出 |
| Actor 前向+反向 | K 轮、B×T token | 约前向的常数倍，朴素约 3 倍 | 激活随微批大小、T、d、层数增长 | 重计算、序列 packing 降显存 |
| Logits 与 log-softmax | 词表投影与归一化 | 每 token $O(dV)$，总计 $O(BTdV)$ | 全词表 logits 可占 $O(BTV)$ 显存 | 融合 logsumexp 可降显存，熵需全分布 |
| GAE 与优势处理 | 逐 token 递推与统计 | $O(BT)$ | $O(BT)$ | 数值应在 fp32 计算 |

其中 $d$ 为隐藏维、$V=|\mathcal V|$、模型层数为 $L_{\mathrm{cfg}}$。注意词表头是显著的 $O(dV)$ 成本，critic 头仅为 $O(d)$；但如果独立 critic 是整模型，显存与计算接近 2 倍 actor。KL 采用 k1 时需 log softmax，k3 还需对参考 logp 求比；长序列下建议以 fp32 累积损失、逐 token 掩码、按有效 token 数归一化，并对奖励、优势和比率分别做数值范围检查。梯度裁剪、学习率 warmup、微批划分都会改变 token 级归一化的梯度尺度，属于必须与吞吐、稳定性一起调的系统超参。

## 手算示例

取长度 $T=3$ 的响应，$\beta=0.1$，$\gamma=1$，$\lambda=0.8$。设三处 rollout 对数比为 $d_t=\log\frac{\pi_{\mathrm{old}}(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}=(0.20,-0.10,0.40)$，则 $r_t=-\beta d_t$ 对 $t<3$，第 3 步再加 RM 终端分 $r_\phi=1.0$。于是 $r_1=-0.02$，$r_2=+0.01$，$r_3=0.96$。critic 预测 $V(s_1)=0.40$，$V(s_2)=0.70$，$V(s_3)=0.80$，$V(s_4)=0$。TD 误差 $\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$ 依次为 $\delta_1=-0.02+0.70-0.40=0.28$，$\delta_2=0.01+0.80-0.70=0.11$，$\delta_3=0.96+0-0.80=0.16$。

| $t$ | $d_t$ | $r_t$ | $V(s_t)$ | $\delta_t$ | $\hat A_t$（$\lambda=0.8$） |
|---|---|---|---|---|---|
| 1 | 0.20 | -0.02 | 0.40 | 0.28 | $0.28+0.8(0.238)=0.4704$ |
| 2 | -0.10 | 0.01 | 0.70 | 0.11 | $0.11+0.8(0.16)=0.2380$ |
| 3 | 0.40 | 0.96 | 0.80 | 0.16 | 0.1600 |

对照：$\lambda=0$ 时优势为 $(0.28,0.11,0.16)$；$\lambda=1$ 时由 telescoping 得 $G_t-V(s_t)$，其中 $G_1=0.95,G_2=0.97,G_3=0.96$，故优势为 $(0.55,0.27,0.16)$，与逐项相加 $\delta_1+\delta_2+\delta_3=0.55$ 一致。因为 critic 在第 3 步已预测到 $V(s_3)=0.80$，终端奖励 1.0 对后期 token 的“超预期”贡献反而较小；这说明优势量纲是“超过 critic 预测的部分”，不是原始奖励大小。

按 batch 做优势归一化：均值 $\mu_A=(0.4704+0.2380+0.16)/3=0.28947$；离差为 $(0.18093,-0.05147,-0.12947)$，平方和为 $0.052147$，总体方差 $0.017382$，标准差 $\sigma_A=0.13184$。归一化优势为 $(1.3723,-0.3904,-0.9820)$。这一步也显示批内统计会让原本正的 $\hat A_3=0.16$ 变为负值：归一化保留的是相对排名，而非绝对好坏。

再做一次裁剪检查，取 $\epsilon=0.2$，并假设一次更新后（用归一化优势）有对数比变化 $(+0.20,-0.30,+0.05)$，则 $\rho_t=(e^{0.20},e^{-0.30},e^{0.05})=(1.2214,0.7408,1.0513)$。逐 token 计算 $\min(\rho_t\hat A_t,\mathrm{clip}(\rho_t,0.8,1.2)\hat A_t)$：

- $t=1$：$\hat A_1=1.3723>0$，$\rho_1>1.2$，未裁剪项 $1.2214\times1.3723=1.6762$，裁剪项 $1.2\times1.3723=1.6468$，取 $1.6468$（截断上涨）。
- $t=2$：$\hat A_2=-0.3904<0$，$\rho_2<0.8$，未裁剪项 $0.7408\times(-0.3904)=-0.2892$，裁剪项 $0.8\times(-0.3904)=-0.3123$，取 $-0.3123$（截断概率下降带来的“改进”）。
- $t=3$：$\rho_3=1.0513\in[0.8,1.2]$，两项同为 $1.0513\times(-0.9820)=-1.0323$，未触发裁剪。

平均目标为 $(1.6468-0.3123-1.0323)/3=0.1007$，actor 损失约 $-0.1007$。若价值目标取 $\hat G_t=\hat A_t+V(s_t)$，则三 token 的目标为 $(0.8704,0.9380,0.9600)$；与 MC 回报 $(0.95,0.97,0.96)$ 的差异来自中间 $\lambda$ 的 bootstrap，正是 critic 误差进入训练的地方。

## 变体、比较与权衡

| 方案 | 参照对象与机制 | 优点 | 代价/风险 | 选择场景 |
|---|---|---|---|---|
| PPO-Clip | 相对 $\pi_{\mathrm{old}}$ 裁剪 token 比率，抑制单步过远 | 简单、可复用 rollout、无需解 KL 二阶信息 | 软约束无单调保证；多 epoch 与 token 级近似 | 通用 RLHF 基线 |
| PPO-Penalty | 在目标中加 $\mathrm{KL}(\pi_\theta \Vert \pi_{\mathrm{old}})$ 并用自适应系数 | 有明确惩罚项、适合自动调系数 | 需调系数与二阶/采样估计，KL 过强会拖慢 | 原文讨论的另一变体；现代 RLHF 常与裁剪配合 |
| KL 到参考模型 | 以 $\pi_{\mathrm{ref}}$ 为锚的逐 token 奖励或解析 KL | 防止长期漂移与 reward hacking | β 过小仍漂移，过大学不动 | 偏好对齐几乎必备，与裁剪互补 |
| GAE ($\lambda$ 中高) | 用 critic bootstrap 混合多步 TD 误差 | 方差低于 MC，传播长程信用 | 依赖 critic 准确性；value 误差被放大 | 长序列 RLHF 常用（如 $\lambda\approx0.95$，经验值） |
| GAE ($\lambda=1$ 或 MC) | 回报减 baseline，无 bootstrap | 对 critic 系统偏差不敏感 | 高方差，长序列更严重 | critic 很差或短序列调试对照 |
| 共享 critic vs 独立 critic | 前者共享主干加标量头，后者单独建模 | 共享省显存算力，独立少优化干扰 | 共享有梯度冲突，独立显存近翻倍 | 显存紧选共享，奖励/价值目标复杂选独立 |
| critic-free 组相对（GRPO 类） | 同一提示多采样，以组内回报标准化替代 GAE 与 critic | 省 critic 显存与训练，适合可验证奖励 | 组内方差大、主观奖励不稳、依赖多样采样 | 可验证奖励与多采样可扩展场景（见[可验证奖励强化学习](topic:core.rl.rlvr)） |
| token 级 vs 序列级归一化 | 前者按总响应 token 平均，后者先每条response平均再批平均 | token 级梯度平稳、实现直接 | token 级给长回答更大权重；序列级等权提示 | 需按长度分布与评估目标选择，不能只看 loss |

为什么选 A 而不是 B：在偏好对齐的 RLHF 中，通常先以 PPO-Clip + KL 到 $\pi_{\mathrm{ref}}$ 为基础，因为仅用裁剪无法约束跨轮相对参考模型的漂移，仅用 KL 又无法控制单步更新与旧数据失配；只有当可验证奖励、组采样成本低且 critic 成为显存瓶颈时，GRPO 类去 critic 方案才更有吸引力。critic 选择上，如果价值预测质量差，增大 $\lambda$ 会放大批评者误差，此时应降低 $\lambda$ 或先改进 critic；反过来若 critic 解释方差高、序列很长，中等 $\lambda$ 比纯 MC 明显更稳。这些是受控条件下的权衡，不是跨模型规模的固定规律。

## 成立条件、反例、误区与局限

1. **误区：PPO 裁剪等价于严格信赖域，保证策略单调改进。** 裁剪只限制相对上一快照的逐 token 比率，且优化在 minibatch 上多次推进、优势固定；序列分布整体变化、token 间相关性以及 token 级近似的累积，都不受单个比率区间约束。反例：每轮都把每个 token 比率推到接近 $1+\epsilon$ 并刷新 $\pi_{\mathrm{old}}$，clip fraction 很低但策略相对 $\pi_{\mathrm{ref}}$ 的 KL 可连续增长；必须用 KL、长度与 held-out RM 检查，而非只看 clip。
2. **误区：RM 分数不断升高就说明策略变好，critic 会学到真实价值。** RM 是学习出的近似，只在偏好数据分布内可靠；策略会利用其盲区（更长、重复、格式模板、迎合风格），KL 只限制偏离参考，不纠正 RM 偏差。critic 拟合的是当前策略的期望回报，策略一更新其目标就漂移，off-policy 下更明显；解释方差下降或价值损失升高通常早于崩溃。
3. **误区：GAE 的 $\lambda$ 只是“平滑系数”，对结果影响不大。** 反例：若 critic 初始化接近 0 且未训练好，取 $\lambda=0$ 时 $\hat A_t\approx r_t$，早期 token 只有 KL 惩罚而没有终端 RM 信号，梯度几乎无法把终局奖励分配给前文；取 $\lambda=1$ 则同一终端奖励以全回报形式传回所有 token，无偏但高方差。中间 $\lambda$ 是在有偏 bootstrap 与高方差 MC 之间权衡。
4. **误区：只要训练器里 ratio 在 $[1-\epsilon,1+\epsilon]$ 就没有 off-policy 问题。** 反例：rollout 使用温度 0.7 或 top-p 截断，行为分布不是 $\pi_{\mathrm{old}}$；推理引擎 fp16 与训练器 bf16 的 logp 有差异；异步 worker 使用旧版本权重。此时比率接近 1 可能只是记录概率与训练概率碰巧接近，或支持被截断破坏；必须对照行为分布、版本差、ESS 与第一步比率统计。
5. **误区：优势归一化和 reward whitening 只带来好处。** 归一化在小批量、奖励稀疏或同质时会让 $\sigma_A$ 接近 0 并放大噪声，还会改变正负阈值；对含 KL 的总奖励做 whitening 会无意放大或缩小 β 的有效强度，使 KL 约束与奖励目标失衡。应分离 RM 与 KL 尺度、使用 running statistics 并记录统计量。
6. **误区：把 KL 项加到奖励里与把 KL 项直接加到 loss 里完全等价。** 当 KL 作为奖励进入 GAE 后，它会与 RM 奖励一起被裁剪并由 critic 预测；直接加到 loss 时它不经过比率裁剪，梯度路径不同；在近似 on-policy 下两者可接近，但离策略、critic 失准或 β 较大时会明显偏离。长度与截断问题同样不可忽略：超过最大长度的轨迹若截断且未获得有效终端奖励，会产生无信号或错误信用；训练/评测的长度分布差异会让 token 级归一化偏向长回答。

## 前沿与开放问题

2024 年以后，围绕 PPO/critic 的改进主要集中在系统可扩展性、去 critic 化与长轨迹信用分配。其一，verl/HybridFlow（2024，预印本，arXiv:2409.19256）[HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024) 提出混合控制器编排，将 rollout、actor、critic 与奖励计算映射到不同并行资源，缓解采样与训练互相等待及资源空闲；它仍是系统论文，异步 pipelining 下的 staleness、比率偏差、故障恢复与可复现性仍是开放工程问题。其二，[The RLHF Book](source:rlhf-book-2024)（2024，开源教材，Web 版持续更新，非同行评议）系统整理了 PPO 在 LLM 后训练中的实现细节与失败模式，说明同一目标在不同实现中（KL 位置、价值初始化、归一化、温度）可产生不同稳定性；它不是普适规律的证明来源。其三，GRPO 类 critic-free 方法以组内相对优势替代 GAE 与 critic，在可验证奖励任务中降低了显存与工程复杂度，但组大小、采样多样性与主观奖励下是否优于带 critic 的 PPO 仍有争议，相关线索见[可验证奖励强化学习](topic:core.rl.rlvr)。此外，[A Survey of Reinforcement Learning from Human Feedback](source:rlhf-survey-2023)（2023，综述/预印本）梳理了 KL 正则、奖励建模与策略优化的组件取舍，可作为术语与边界的参照；[Training language models to follow instructions with human feedback](source:instructgpt-2022)（2022，同行评议）展示了 RM+PPO+逐 token KL 的大规模实践，但其模型、数据与评估结论不能直接外推为任意规模与环境的最优配置。

开放问题包括：维度巨大的词表动作空间下，token 级比率裁剪与序列级信赖域的差距如何量化；critic 共享主干何时利大于弊、如何在不翻倍显存的前提下得到低偏差价值估计；稀疏/长程多轮 Agent RL 中，GAE 的折扣、turn-level 优势与工具反馈如何统一；异步 rollout 与推理/训练数值不一致下的 off-policy 修正和可复现性；以及 RM 不可靠、可被 reward hacking 时，KL、集成 RM、长度控制与评估协议如何组合。厂商技术报告中的最佳结果往往绑定数据、算力与实现，应视为经验报告而非普遍定理。

## 自测与面试追问

以下为自测与模拟面试追问，不是企业真题；先独立作答再看要点。

1. **概念：KL 惩罚与 PPO 裁剪都在限制变化，为什么两者都需要？** 要点：KL 锚定固定参考 $\pi_{\mathrm{ref}}$，约束长期偏离与 reward hacking；裁剪锚定快速刷新的 $\pi_{\mathrm{old}}$，约束单步更新与旧数据失配。只有裁剪仍可跨轮漂移，只有 KL 无法控制单步剧烈更新。
2. **计算：$T=2$，$\gamma=1$，$\lambda=0.5$，$r=(-0.01,0.99)$，$V(s_1)=0.4$，$V(s_2)=0.8$，$V(s_3)=0$，求 GAE 优势。** 要点：$\delta_1=-0.01+0.8-0.4=0.39$，$\delta_2=0.99-0.8=0.19$；$\hat A_2=0.19$，$\hat A_1=0.39+0.5\times0.19=0.485$。若 $\lambda=1$ 则 $\hat A_1=0.58$，验证 $G_1-V_1=0.98-0.4$。
3. **推导：说明基线为何不改变策略梯度期望，以及 critic 有偏时会发生什么。** 要点：$\mathbb E_{a\sim\pi_\theta}[\nabla\log\pi_\theta(a\mid s)b(s)]=b(s)\nabla_\theta 1=0$，故只影响方差；$\lambda=1$ 的 MC 优势中 critic 偏差只作为状态基线平移，期望梯度不变但方差受影响；$\lambda<1$ 时 bootstrap 使 critic 偏差进入 TD 误差并沿轨迹传播，形成有偏优势。
4. **设计：rollout 用温度 0.7 采样，训练器却用温度 1 的 logp 计算比率，会出现什么？如何改？** 要点：行为策略是调温分布，不是记录所用的 $\pi_{\mathrm{old}}$，比率不是有效重要性权重；top-p 截断还会破坏支持。应记录实际行为 logp、统一温度/过滤约定、在训练侧重算 old logp、监控第一步比率与 ESS，并让生成参数进入实验记录。
5. **诊断：训练中出现 RM 分上升、回答变长、KL 缓慢上升、价值解释方差下降、clip fraction 激增，你会检查什么？** 要点：优先怀疑 reward hacking/长度偏置与 critic 退化，再查 off-policy 与数值。检查 held-out RM 与人工评估、长度分布和 KL 每 token 曲线、value loss/解释方差、old 与 train 引擎 logp 差、版本 staleness、比率分布与 ESS、β 与是否对总奖励白化、$\epsilon$/学习率/minibatch 大小及是否截断丢奖励。必要时降低 β 目标的奖励权重、加 RM 集成或长度惩罚、刷新 old 快照、收紧异步 staleness。

## 参考资料与覆盖检查

- [Training language models to follow instructions with human feedback（Ouyang et al., 2022）](source:instructgpt-2022)：同行评议论文，RM+PPO+逐 token KL 的大规模 RLHF 实践与自适应 KL 控制。
- [Proximal Policy Optimization Algorithms（Schulman et al., 2017）](source:ppo-2017)：预印本（arXiv:1707.06347），提出 PPO-Clip 与 PPO-Penalty 及裁剪代理目标。
- [The RLHF Book（Lambert, 2024）](source:rlhf-book-2024)：开源教材，梳理 PPO、critic、KL 与实现细节，属于持续更新的教学来源。
- [A Survey of Reinforcement Learning from Human Feedback（Kaufmann et al., 2023）](source:rlhf-survey-2023)：综述/预印本（arXiv:2312.14925），整理 RLHF 目标、奖励建模与优化方法。
- [HybridFlow: A Flexible and Efficient RLHF Framework（Sheng et al., 2024）](source:verl-2024)：预印本（arXiv:2409.19256），面向 rollout/训练资源编排的 RLHF 系统框架。

覆盖检查：本单元对应知识数据的四条要点均已覆盖——（1）token 级 PPO 裁剪目标与按响应 token 数归一化；（2）critic 逐 token 回报预测、value 拟合误差与 GAE 的 $\lambda$ 对长序列信用分配的影响；（3）RM 序列级终端奖励通过 reward-to-go/GAE 传播到每个 token 的更新权重；（4）rollout 使用旧策略、温度采样及训练/采样引擎不同步导致的 off-policy 偏差。主题摘要中的 GAE、critic 初始化、优势归一化、reward whitening、clip range 与词表动作空间下的对数概率调整也已在前文说明。边界上与[把生成过程写成 MDP/bandit](unit:core.rl.llm-rl.mdp)（状态/动作/bandit 建模）、[KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)（目标函数、KL 估计器与闭式最优策略）、[LLM RL 的特有困难](unit:core.rl.llm-rl.challenges)（奖励 hacking、稀疏奖励、吞吐与异步系统）以及离线成对优化 `core.posttrain.dpo`、critic-free 的 `core.rl.rlvr` 划清边界；本单元专注“如何用 PPO、critic 与优势把梯度更新落地并算对”。

版本：frontmatter 的 `reviewed` 为 `2026-12-24`，与本次复核日期一致；正文只引用绑定来源中已存在的 ID，并对预印本、开源教材与同行评议论文作了性质标注。
