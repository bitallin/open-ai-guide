---
uid: core.posttrain.dpo.derivation
kind: unit
title: 从 KL 正则 RLHF 到 DPO 的闭式推导
description: 从 KL 正则 RLHF 目标推导 DPO 的隐式奖励与闭式损失，辨析离线假设、梯度重加权、算法代价与失效边界。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

RLHF 先用偏好数据训练奖励模型 $r$，再用 PPO 在线优化策略并约束其与参考策略的 KL 距离。它有效，却需要奖励模型、价值网络、在线 rollout 和较高的显存；过度优化奖励还会导致真实偏好先升后降。核心问题是：能否省去显式奖励模型与在线采样，直接用偏好对训练语言模型？

DPO 的出发点是 KL 正则目标下最优策略与奖励的闭式关系：把奖励写成策略与参考策略对数概率比的函数，再代入 Bradley–Terry 偏好模型，只依赖提示 $x$ 的配分函数在两条回答的偏好差中约去，于是偏好损失只含策略与参考模型的对数概率。

学完本单元，你应能：
1. 用拉格朗日乘子推出最优策略闭式解，并写清每一步前提；
2. 反解隐式奖励，解释配分函数为何能在偏好差中约去；
3. 写出 DPO 损失与梯度，说明梯度如何对偏好对误差重加权；
4. 判断离线偏好数据在什么条件下与 KL 正则 RLHF 等价，并指出失效场景；
5. 比较 DPO 与 PPO/RLHF 的计算、存储与能力差异，作出方法选择。

## 先修与直觉

先修是 [KL 正则 RLHF](topic:core.posttrain.rlhf) 与 [概率分布与 KL 散度](topic:fnd.math.probability)。你需要熟悉条件概率、softmax、对数概率与 Bradley–Terry 模型；不需要先深入 PPO 的裁剪细节。

直觉图像是一场拔河：奖励想把概率质量推向高奖励回答，KL 项把策略拉向参考策略 $\pi_0$（即 $\pi_{\mathrm{ref}}$）。平衡点是
$$
\pi^*(y\mid x)\propto \pi_0(y\mid x)\exp\!\big(r(x,y)/\beta\big).
$$
令 $s_\theta(x,y)=\log\frac{\pi_\theta(y\mid x)}{\pi_0(y\mid x)}$。由最优性条件可反解出 $r=\beta s_*+\text{仅依赖 }x\text{ 的常数}$；Bradley–Terry 只比较同一提示下两条回答的奖励差，因此常数消失。适用边界是：奖励定义在完整回答上、KL 定义在回答分布上、偏好服从同一潜奖励诱导的 Bradley–Terry 模型、离线数据分布与目标一致；违反时闭式替换只是拟合数据，不保证恢复目标策略。

## 严格定义、符号与假设

| 符号 | 含义 | 说明 |
| --- | --- | --- |
| $x\sim\mathcal{D}$ | 提示 | 偏好对共享同一 $x$ |
| $y$ | 完整回答 | token 序列 |
| $\pi_\theta$ | 待训练策略 | 语言模型 |
| $\pi_0$ | 冻结参考策略 | 通常为 SFT 模型 |
| $r(x,y)$ | 奖励 | 标量，仅依赖完整回答 |
| $\beta>0$ | KL 系数 | 越大越贴近 $\pi_0$ |
| $Z(x)$ | 配分函数 | 只依赖提示 $x$ |
| $\sigma(u)$ | $1/(1+e^{-u})$ | sigmoid |
| $s_\theta$ | $\log(\pi_\theta/\pi_0)$ | 对数概率比 |
| $\hat r_\theta$ | $\beta s_\theta$ | 隐式奖励 |

**定义 1（KL 正则 RLHF 目标）** 对每个提示 $x$，策略优化的目标是
$$
\max_\pi\ \mathbb{E}_{x\sim\mathcal{D},\,y\sim\pi(\cdot\mid x)}[r(x,y)]-\beta\,\mathrm{KL}\big(\pi(\cdot\mid x)\,\|\,\pi_0(\cdot\mid x)\big),
$$
其中 $\mathrm{KL}=\sum_y \pi(y\mid x)\log\frac{\pi(y\mid x)}{\pi_0(y\mid x)}$（连续情形换为积分）。

**定义 2（Bradley–Terry 偏好模型）** 给定奖励 $r$，同一提示下回答 $y_w$ 优于 $y_l$ 的概率为
$$
P(y_w\succ y_l\mid x)=\sigma\big(r(x,y_w)-r(x,y_l)\big).
$$

**假设 A1–A5**：A1，响应空间有限或级数收敛，且 $\pi_0(y\mid x)>0$ 于相关支撑，保证对数与 $Z$ 有定义；A2，奖励在完整回答上给出，KL 与偏好均按完整回答计算；A3，偏好对来自同一提示，标签由同一潜奖励 $r^*$ 按 Bradley–Terry 生成，无平局、位置偏置或不可传递；A4，离线偏好数据来自由该 KL 正则目标定义的偏好分布，即存在与数据生成一致的 $r^*$ 及其 KL 正则最优策略 $\pi^*$；A5，策略类可实现 $\pi^*$ 且优化足够充分，有限样本与函数逼近下只能得到近似解。A4 是推导与等价性成立的关键，不是工程细节。

## 推导、证明与机制

**第一步：最优策略。** 固定 $x$ 后，目标按 $y$ 分解为 $J_x(\pi)=\sum_y \pi(y)[r(x,y)-\beta\log\frac{\pi(y\mid x)}{\pi_0(y\mid x)}]$，约束 $\sum_y\pi(y)=1$。设乘子 $\lambda$，对 $\pi(y\mid x)$ 求偏导并置零：
$$
r(x,y)-\beta\log\frac{\pi(y\mid x)}{\pi_0(y\mid x)}-\beta-\lambda=0.
$$
因此 $\log\frac{\pi(y\mid x)}{\pi_0(y\mid x)}=\frac{r(x,y)}{\beta}-1-\frac{\lambda}{\beta}$，归一化得到
$$
\pi^*(y\mid x)=\frac{1}{Z(x)}\pi_0(y\mid x)\exp\!\big(r(x,y)/\beta\big),\quad Z(x)=\sum_y\pi_0(y\mid x)\exp\!\big(r(x,y)/\beta\big).
$$
$-J_x$ 在单纯形上严格凸，故该内点解唯一且为全局最优。

**第二步：隐式奖励。** 由上式取对数并反解：
$$
r(x,y)=\beta\log\frac{\pi^*(y\mid x)}{\pi_0(y\mid x)}+\beta\log Z(x).
$$
$\beta\log Z(x)$ 只依赖 $x$，与 $y$ 无关。记 $\hat r_\theta(x,y)=\beta\log\frac{\pi_\theta(y\mid x)}{\pi_0(y\mid x)}$。注意自洽性：对任意归一化策略 $\pi_\theta$，
$$
\sum_y \pi_0(y\mid x)\exp\!\big(\hat r_\theta(x,y)/\beta\big)=\sum_y\pi_\theta(y\mid x)=1,
$$
所以 $\hat r_\theta$ 对应的配分函数恒为 $1$，而 $\pi_\theta$ 正是 $\hat r_\theta$ 的 KL 正则最优策略。这就是“语言模型本身是隐式奖励模型”的严格含义。

**第三步：配分函数在偏好差中约去。** 将隐式奖励代入 Bradley–Terry：
$$
r(x,y_w)-r(x,y_l)=\beta\Big[\log\frac{\pi^*(y_w\mid x)}{\pi_0(y_w\mid x)}-\log\frac{\pi^*(y_l\mid x)}{\pi_0(y_l\mid x)}\Big]+\beta\log Z(x)-\beta\log Z(x).
$$
两项 $x$ 常数精确抵消。用可训练策略 $\pi_\theta$ 替换 $\pi^*$，得到模型预测的偏好概率
$$
P_\theta(y_w\succ y_l\mid x)=\sigma\!\Big(\beta\log\frac{\pi_\theta(y_w\mid x)}{\pi_0(y_w\mid x)}-\beta\log\frac{\pi_\theta(y_l\mid x)}{\pi_0(y_l\mid x)}\Big).
$$

**第四步：DPO 损失。** 对偏好数据集取负对数似然：
$$
\mathcal{L}_{\mathrm{DPO}}(\theta)=-\mathbb{E}_{(x,y_w,y_l)\sim\mathcal{D}}\Big[\log\sigma\big(\hat r_\theta(x,y_w)-\hat r_\theta(x,y_l)\big)\Big],
$$
展开即
$$
\mathcal{L}_{\mathrm{DPO}}(\theta)=-\mathbb{E}\left[\log\sigma\left(\beta\log\frac{\pi_\theta(y_w\mid x)}{\pi_0(y_w\mid x)}-\beta\log\frac{\pi_\theta(y_l\mid x)}{\pi_0(y_l\mid x)}\right)\right].
$$

**定理 1（等价性）** 在 A1–A5 下，若偏好数据覆盖充分且策略类可实现 $\pi^*$，则总体 DPO 最小化等价于以 $r^*$ 为潜奖励的 Bradley–Terry 负对数似然最小化；任一总体最优解满足 $\hat r_{\theta^*}(x,y)-r^*(x,y)$ 只依赖 $x$，由归一化可知该常数为 $-\beta\log Z^*(x)$。于是 $\pi_{\theta^*}=\pi^*$。证明由第三步替换与 Bradley–Terry 极大似然的可识别性直接得到：目标只识别奖励差。若偏好比较图不连通（例如某回答从不与任何回答成对），跨连通分量的奖励差不可识别；引理的归一化只固定每条提示的常数，不提供缺失比较的信息。

**第五步：梯度与重加权。** 令 $z=\hat r_\theta(x,y_w)-\hat r_\theta(x,y_l)$，利用 $\frac{d}{dz}[-\log\sigma(z)]=-\sigma(-z)$，且 $\pi_0$ 不接收梯度：
$$
\nabla_\theta\mathcal{L}_{\mathrm{DPO}}=-\beta\,\mathbb{E}\Big[\sigma\big(\hat r_\theta(x,y_l)-\hat r_\theta(x,y_w)\big)\big(\nabla_\theta\log\pi_\theta(y_w\mid x)-\nabla_\theta\log\pi_\theta(y_l\mid x)\big)\Big].
$$
权重是当前模型“把偏好方向判反”的 Bradley–Terry 概率。模型已强烈偏向 $y_w$ 时 $z\gg0$，权重趋近 $0$；模型错判或不确定时权重较大。因此梯度直接对偏好对做对比式重加权：提高 $y_w$ 相对 $\pi_0$ 的对数概率比，降低 $y_l$ 的相对比。初始化 $\pi_\theta=\pi_0$ 时 $z=0$，损失为 $\ln2\approx0.6931$，权重为 $0.5$。

## 算法机制与复杂度

输入是偏好数据 $\mathcal{D}=\{(x,y_w,y_l)\}$、冻结参考策略 $\pi_0$ 与初始参数 $\theta$（通常从 $\pi_0$ 初始化）；输出是训练后的 $\pi_\theta$。序列对数概率按 $\log\pi(y\mid x)=\sum_t\log\pi(y_t\mid x,y_{<t})$ 求和，$\pi_0$ 项可离线预计算。

```text
输入: D={(x, y_w, y_l)}, 冻结参考 pi_0, 初始参数 theta
输出: 训练后的策略 pi_theta

1  对 D 预计算: l_ref_w = log pi_0(y_w 给定 x), l_ref_l = log pi_0(y_l 给定 x)
2  repeat:
3      采样小批量 B
4      for (x, y_w, y_l) in B:
5          l_w = sum_t log pi_theta(y_w,t 给定 x 与前缀)
6          l_l = sum_t log pi_theta(y_l,t 给定 x 与前缀)
7          r_w = beta * (l_w - l_ref_w)
8          r_l = beta * (l_l - l_ref_l)
9          z = r_w - r_l
10         loss = -log sigma(z) = softplus(-z)
11         记录 1[z > 0], 长度, 绝对对数概率与相对 pi_0 的 KL
12     theta <- theta - eta * grad_theta mean(loss)
13     按验证集胜率, KL, 长度漂移早停或调整 beta
```

每步需要对 $y_w$ 与 $y_l$ 各做一次策略前向与反向。设批量对数为 $N$、最大总序列长为 $L$、隐藏维为 $d$、层数为 $M$，标准 Transformer 的单步训练开销约为 $\mathcal{O}(NM(L^2d+Ld^2))$，参考对数概率预计算另需一次不反向的前向；若参考模型不常驻，线上只需策略参数、优化器状态与缓存参考对数概率，空间为 $\mathcal{O}(P+N(L^2+Ld))$ 加 $\mathcal{O}(|\mathcal{D}|)$ 缓存，省去了奖励模型、价值网络与在线解码。数值实现用 log-softmax、logsumexp 与 softplus 稳定计算 $-\log\sigma(z)$，绝不需要计算 $Z(x)$；需对 padding 做 mask，避免把填充 token 计入对数概率。失效条件包括：$\pi_0$ 与数据动态变化时预计算失效、加到极长序列上的求和放大长度偏置、以及批量过小导致梯度噪声。

## 手算示例

取固定提示 $x$、三个候选回答、$\beta=1$，$\pi_0=(0.4,0.2,0.4)$，奖励 $r=(\ln2,0,-\ln2)$。先算
$$
Z=0.4\cdot2+0.2\cdot1+0.4\cdot0.5=0.8+0.2+0.2=1.2,
$$
于是 $\pi^*=(0.8/1.2,0.2/1.2,0.2/1.2)=(2/3,1/6,1/6)$。

| 回答 | $\pi_0$ | $r$ | $\pi_0 e^{r/\beta}$ | $\pi^*$ | $\log(\pi^*/\pi_0)$ | 加 $\log Z$ |
| --- | --- | --- | --- | --- | --- | --- |
| $y_1$ | 0.4 | 0.6931 | 0.8 | 0.6667 | 0.5108 | 0.6931 |
| $y_2$ | 0.2 | 0 | 0.2 | 0.1667 | -0.1823 | 0 |
| $y_3$ | 0.4 | -0.6931 | 0.2 | 0.1667 | -0.8755 | -0.6931 |

其中 $\log Z=\log1.2=0.1823$，最后一列等于 $r$，验证了 $r=\beta\log(\pi^*/\pi_0)+\beta\log Z$。例如 $y_1,y_2$ 的奖励差为 $\ln2=0.6931$，Bradley–Terry 偏好概率为 $\sigma(\ln2)=2/3$；$\log(\pi^*/\pi_0)$ 的差为 $0.5108-(-0.1823)=0.6931$，常数自动抵消。再检验目标值：$\mathbb{E}_{\pi^*}[r]=\frac{1}{2}\ln2\approx0.3466$，$\mathrm{KL}(\pi^*\|\pi_0)\approx0.1643$，二者相减得 $\ln1.2\approx0.1823=\beta\log Z$，与最优值恒等式一致。

现在取一个训练中的策略 $\pi_\theta=(0.6,0.2,0.2)$，设偏好对为 $y_w=y_1$、$y_l=y_2$。有
$$
\log\frac{\pi_\theta(y_1)}{\pi_0(y_1)}=\log\frac{0.6}{0.4}=\log1.5=0.4055,\qquad \log\frac{\pi_\theta(y_2)}{\pi_0(y_2)}=\log\frac{0.2}{0.2}=0.
$$
故 $z=0.4055$，$\sigma(z)=1.5/(1+1.5)=0.6$，损失 $\mathcal{L}=-\log0.6=0.5108$，梯度权重 $\sigma(-z)=0.4$。若把 $\pi_\theta$ 看成三个候选上的 softmax、logits 为 $s$，该样本对 logits 的梯度为 $(-0.4,+0.4,0)$：梯度下降抬高 $y_1$ 的 logit、压低 $y_2$ 的 logit，$y_3$ 不受该样本的直接作用。若初始化 $\pi_\theta=\pi_0$，则 $z=0$、损失 $\ln2$、权重 $0.5$、logits 梯度为 $(-0.5,+0.5,0)$。这些数可直接用计算器复算。

## 变体、比较与权衡

| 维度 | PPO/在线 RLHF | 离线 DPO | 在线/迭代 DPO |
| --- | --- | --- | --- |
| 显式奖励模型 | 需要 | 不需要，策略即隐式奖励 | 通常不需要，可用反馈裁判 |
| 在线采样 | 需要 rollout | 不需要 | 需要当前策略采样 |
| 额外网络 | 奖励模型与价值网络 | 仅冻结 $\pi_0$ | $\pi_0$ 与标注/裁判 |
| 单步成本 | 多模型前反向加解码 | 策略对两条回答前反向 | 采样解码加训练 |
| 探索与分布外能力 | 强，可持续探索 | 弱，受离线数据覆盖限制 | 中等，取决于采样与标注质量 |
| 主要风险 | 奖励作弊、不稳定、昂贵 | 分布偏移、长度偏置、过拟合 | 反馈偏差与成本上升 |

选择逻辑：若只有离线偏好对、算力有限、需要稳定易复现的训练管线，且目标行为落在参考策略覆盖范围内，优先 DPO；若任务有可验证奖励、需要在线探索或复杂多轮交互、需要复用并扩展奖励建模能力，优先 PPO/RLVR 或在线方法；介于两者之间可用迭代/在线 DPO。IPO 用恒等映射与正则做偏好回归，KTO 面向非成对二元反馈，ORPO 去掉参考模型，SimPO 采用长度归一化隐式奖励与 margin；这些细节见 [损失变体：IPO、KTO、ORPO 与 SimPO](unit:core.posttrain.dpo.family)。在线与自博弈路线见 [在线、迭代与自博弈变体](unit:core.posttrain.dpo.variants)，$\beta$、参考模型更新与似然位移的实践取舍见 [训练细节、偏置与取舍](unit:core.posttrain.dpo.practice)。

## 成立条件、反例、误区与局限

1. **误区“DPO 不建模奖励”。** 错。$\hat r_\theta=\beta\log(\pi_\theta/\pi_0)$ 就是奖励模型，DPO 损失就是它的 Bradley–Terry 负对数似然，只是用策略参数化奖励。反例：给奖励加仅依赖 $x$ 的常数 $c(x)$，所有偏好差不变、DPO 损失不变，因此绝对奖励不可识别；若回答对比较图分为两个互不比较的连通块，块间奖励差也完全不可识别。
2. **误区“任意离线偏好数据都等价于 RLHF”。** 错。A4 要求数据来自与该 KL 正则目标一致的偏好分布。反例：标注者系统性偏好更长回答，或数据只覆盖参考策略低概率区域时，DPO 会把长度偏置或局部比较写入 $\pi_\theta$，不保证恢复真实质量最优策略；离线分布偏移正是纯 DPO 缺少探索的直接后果。
3. **误区“丢掉配分函数会带来偏差”。** 同一提示 $x$ 的偏好差中 $Z(x)$ 严格相消，且归一化策略的隐式奖励满足 $Z_\theta=1$，无偏；但若把不同提示的两条回答放进同一个 Bradley–Terry 差，$Z(x_1)$ 与 $Z(x_2)$ 不再相消。反例：$\pi_0(y_w\mid x)=0$ 时对数比为负无穷，损失无定义或爆炸，说明 A1 的支撑假设不能省略。
4. **误区“DPO 损失越低，对齐越好”。** 错。损失只是离线 Bradley–Terry 拟合指标；它可随隐式奖励差拉大而趋于零，但被选与未被选回答的绝对对数概率可能同时下降（似然位移，经验观察），长度也可能漂移。反例：若只看 loss，可能漏掉胜率停滞或能力回退；必须同时监控 held-out 胜率、KL、长度与绝对对数概率。
5. **误区“$\beta$ 只是无关紧要的缩放”。** 错。$\beta$ 决定奖励与 KL 的权衡及梯度尺度：$\beta\to\infty$ 时 $\pi^*\to\pi_0$，几乎不学习；$\beta\to0$ 时过度拟合偏好差、输出多样性下降甚至发散。它需按模型规模、数据量与评测协议重调。
6. **结构性局限。** DPO 没有显式探索，无法像可扩展奖励模型那样持续吸收新反馈并做拒绝采样或搜索；有限样本、函数逼近与参考策略漂移都会让等价性只剩近似。若需要探索和可扩展奖励建模，必须回到在线 RL 或混合方案。

## 前沿与开放问题

- [Wu et al., 2024](source:spo-2024)（同行评议）：把偏好对齐表述为两人零和偏好博弈并用自博弈逼近对称均衡，理论上避免对 Bradley–Terry 常数假设的依赖；其规模稳定性与相对 DPO 的一致优势仍待更多独立复现。
- [Meng et al., 2024](source:simpo-2024)（同行评议）：用长度归一化的平均对数似然作为无参考隐式奖励，并加入目标 margin，针对 DPO 的参考模型依赖与长度偏置；归一化本身是否引入新偏置、跨长度评测是否公平仍是开放问题。
- [Guo et al., 2024](source:online-ai-feedback-2024)（预印本）：从当前策略采样并由 AI 即时给出反馈，缓解离线数据与当前策略的分布漂移；预印本结论需独立复现，AI 裁判偏差、反馈成本与奖励黑客风险仍待检验。
- [Azar et al., 2023](source:ipo-2023)（同行评议）给出更一般的偏好优化视角，用恒等映射偏好回归与正则缓解确定性偏好下 DPO 的过拟合与过度自信。

开放问题包括：有限样本与函数逼近下 DPO 与 KL 正则 RLHF 的定量差距；非传递、上下文相关偏好下 Bradley–Terry 假设的替代模型；参考策略更新频率与在线采样成本之间的最优折中；长度与似然位移的统一诊断指标；以及何时 DPO 家族在真实任务上确实优于在线 PPO/RLVR，而非仅由预算与评测协议差异造成。

## 自测与面试追问

以下是自测题，不是企业面试真题；先独立作答再看要点。

1. **概念题：DPO 为什么不需要显式奖励模型？** 要点：KL 正则最优策略满足闭合指数族形式，反解出奖励为 $\beta\log(\pi^*/\pi_0)+\beta\log Z(x)$；用 $\pi_\theta$ 参数化后，BT 差消去 $Z$，损失只含策略与参考对数概率。
2. **推导题：写出最优策略的拉格朗日推导，并指出 $Z$ 约去的两个条件。** 要点：逐提示优化、乘子求导、归一化；条件是同提示比较与 $Z$ 仅依赖 $x$；同时检查严格凹性与正支撑。
3. **计算题：$\pi_0=(0.5,0.5)$、$\pi_\theta=(0.7,0.3)$、$\beta=1$，$y_w=y_1,y_l=y_2$，求 $z$、损失与梯度权重。** 要点：$\log(0.7/0.5)=\log1.4$，$\log(0.3/0.5)=\log0.6$，$z=\log(7/3)\approx0.8473$，$\sigma(z)=0.7$，损失 $-\log0.7\approx0.3567$，权重 $\sigma(-z)=0.3$。
4. **设计题：训练数据来自与当前策略差异很大的旧模型，且标注偏好长回答，直接跑 DPO 会怎样？如何处理？** 要点：偏离 A4 与 BT 假设，可能学到长度偏置、过拟合离线分布、真实胜率下降；方案包括数据去偏/重采样、在线或迭代采样、更新参考策略、长度归一化与更强评估监控。
5. **诊断题：DPO 损失持续下降但人工评测胜率不变，可能原因是什么？** 要点：离线 BT 损失与在线胜率目标不一致；检查似然位移、长度漂移、训练/评测提示分布差异、$\beta$ 过小、参考策略选择与数据标注噪声；不要只盯 loss。

## 参考资料与覆盖检查

- [Rafailov et al., 2023](source:dpo-2023)：DPO 原始论文与隐式奖励推导，同行评议。
- [Azar et al., 2023](source:ipo-2023)：偏好优化一般理论框架与 IPO，同行评议。
- [Wu et al., 2024](source:spo-2024)：自博弈偏好优化，同行评议。
- [Meng et al., 2024](source:simpo-2024)：SimPO 无参考长度归一化隐式奖励，同行评议。
- [Guo et al., 2024](source:online-ai-feedback-2024)：在线 AI 反馈对齐，预印本。

**覆盖检查**：本页覆盖该单元全部要点：最优性条件给出隐式奖励及仅依赖 $x$ 的配分函数、配分函数在偏好差中约去、DPO 损失与梯度对偏好对的重加权、离线偏好数据来自 KL 正则目标定义的偏好分布这一关键假设，以及无需显式奖励模型和在线采样带来的低成本与失去在线探索、可扩展奖励建模能力。相邻边界：本页只推基本闭式关系；IPO、KTO、ORPO、SimPO 的损失细节归单元 2，在线/迭代/自博弈算法归单元 3，$\beta$ 调节、参考模型更新、似然位移、长度与数据质量归单元 4；PPO/RLHF 与奖励模型分别见对应主题页。版本：frontmatter 的 `reviewed` 为 2026-12-24，表示本页在当日复核。
