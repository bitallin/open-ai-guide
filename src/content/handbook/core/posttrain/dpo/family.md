---
uid: core.posttrain.dpo.family
kind: unit
title: 损失变体：IPO、KTO、ORPO 与 SimPO
description: 对比 IPO、KTO、ORPO 与 SimPO 的损失构造、梯度、适用数据与失效模式，帮助读者选择并诊断偏好优化变体。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

DPO 以参考模型对数概率比定义隐式奖励，省去显式奖励模型与在线采样，却留下四个缺口：可分偏好使 log-sigmoid 边际趋于无穷；整段对数概率求和带来长度偏置；真实反馈常是单条好评/差评且正负失衡；DPO 与 IPO 还需保存参考模型。IPO、KTO、ORPO、SimPO 分别用有限目标回归、前景效用、odds-ratio 单阶段目标、长度归一化加目标边际修补这些缺口。

学完应能：
1. 写出 IPO 平方损失、有限目标及其二次梯度风险。
2. 写出 KTO 效用、KL 基线 $z_0$ 与类别失衡权重。
3. 推导 ORPO 的 SFT 加 odds-ratio 单阶段目标。
4. 写出 SimPO 平均对数似然与边际 $\gamma$，并与 DPO 比较。
5. 根据数据、算力与风险选型，用似然、长度、胜率和 KL 诊断异常。

## 先修与直觉

先修：[KL 正则化 RLHF](topic:core.posttrain.rlhf)、[概率论基础](topic:fnd.math.probability)、[DPO 闭式推导](unit:core.posttrain.dpo.derivation)。已知 $r_\theta(x,y)=\beta\log\frac{\pi_\theta(y|x)}{\pi_{\mathrm{ref}}(y|x)}$，本单元不重推配分函数约去。

直觉：DPO 问“chosen 胜过 rejected 的概率能有多大”，确定偏好下答案趋于无穷；IPO 改问“奖励差离固定靶心有多远”。KTO 不配对，只看单条回答高于还是低于参考点，并给亏损更大权重。ORPO 用当前策略的 odds 打分，把 SFT 与偏好项合为一步，不需参考模型。SimPO 先取每个回答的平均对数似然，再要求 chosen 至少高出边际 $\gamma$。这些只是损失层修补，不改变离线分布；在线与迭代见 [在线、迭代与自博弈变体](unit:core.posttrain.dpo.variants)，工程细节见 [训练细节、偏置与取舍](unit:core.posttrain.dpo.practice)。

## 定义、符号与假设

记 $y=(y_1,\dots,y_{\lvert y\rvert})$，$\log\pi_\theta(y|x)=\sum_t\log\pi_\theta(y_t|x,y_{<t})$，只累加回答 token；$\sigma(z)=1/(1+e^{-z})$，$\beta>0$，$D=\{(x,y_w,y_l)\}$，非成对样本按标签分为 $D_+$ 与 $D_-$。

| 符号 | 含义 |
| --- | --- |
| $\pi_\theta,\pi_{\mathrm{ref}}$ | 策略与冻结参考策略 |
| $\rho_\theta(x,y)$ | $\beta\log(\pi_\theta(y\lvert x)/\pi_{\mathrm{ref}}(y\lvert x))$ |
| $\Delta_\theta$ | $\log\frac{\pi_\theta(y_w\lvert x)\pi_{\mathrm{ref}}(y_l\lvert x)}{\pi_\theta(y_l\lvert x)\pi_{\mathrm{ref}}(y_w\lvert x)}$ |
| $z_0,\gamma,\lambda$ | KTO 基线、SimPO 边际、ORPO 权重 |
| $\lvert y\rvert,c,\tau$ | 回答长度、IPO 目标、正则温度 |

假设：(A) 回答概率由策略归一化；(B) DPO 闭式关系要求偏好分布与 KL 正则最优策略一致，派生变体只部分放宽；(C) $z_0$、权重、$\gamma$、$c$ 是算法设计或经验超参，不是自动识别出的真实偏好。噪声标签、按长度标注、提示分布漂移都会破坏假设。

## 推导与机制：IPO、KTO、ORPO 与 SimPO

### IPO：有限目标回归

DPO 的 $-\log\sigma(\beta\Delta_\theta)$ 在可分数据上令 $\Delta_\theta\to+\infty$，梯度 $\sigma(-\beta\Delta_\theta)\to0$ 但损失仍下降，边际无界导致过度自信。IPO 把 $\Delta_\theta$ 回归到有限目标：

$$
\mathcal{L}_{\mathrm{IPO}}=\mathbb{E}_{D}\big[(\Delta_\theta-c)^2\big],\qquad c=\frac{1}{2\tau},
$$

其中 $c$ 为原论文对称构造下的记号，部分实现写作 $1/(2\beta)$，须与 DPO 的 $\beta$ 区分。梯度为

$$
\nabla_\theta\mathcal{L}_{\mathrm{IPO}}=2(\Delta_\theta-c)\nabla_\theta\Delta_\theta.
$$

当 $\Delta_\theta<c$ 时更新推高边际，超过 $c$ 后拉回，平衡点有限，因而抑制确定性偏好下的过自信。代价是残差大时梯度线性增长，翻转标签或异常难例可致梯度爆炸，需裁剪、降低学习率并合理设定 $c/\tau$；错误的偏好映射会压缩或放大奖励尺度。

### KTO：参考点与前景效用

令 $\rho_\theta=\beta\log(\pi_\theta/\pi_{\mathrm{ref}})$，$z_0\approx\mathbb{E}_{x,y}[\rho_\theta(x,y)]$ 为策略—参考 KL 基线（批统计估计、截断非负、stop-gradient），$s_\theta=\rho_\theta-z_0$：

$$
\mathcal{L}_{\mathrm{KTO}}=\lambda_w\mathbb{E}_{D_+}[1-\sigma(s_\theta)]+\lambda_l\mathbb{E}_{D_-}[1-\sigma(-s_\theta)].
$$

好评希望 $s_\theta$ 大，差评希望其小。$\sigma$ 在参考点两侧分别凹、凸，形成边际递减的 S 形效用；$\lambda_w,\lambda_l$ 分别加权盈利与损失，通常 $\lambda_l>\lambda_w$ 体现损失厌恶，并按 $n_+,n_-$ 给少数类更大单样本权重。KTO 无需成对数据，适合点赞/点踩等二元反馈；但标签粒度低，噪声与 $z_0$ 偏置会被权重放大，失衡时需分层监控。

### ORPO：SFT 与 odds-ratio 单阶段

令 $o_\theta(y|x)=\pi_\theta(y|x)/(1-\pi_\theta(y|x))$：

$$
\mathcal{L}_{\mathrm{OR}}=-\log\sigma\!\left(\log\frac{o_\theta(y_w|x)}{o_\theta(y_l|x)}\right),\qquad
\mathcal{L}_{\mathrm{ORPO}}=\mathbb{E}_{D}\!\left[-\frac{1}{\lvert y_w\rvert}\sum_t\log\pi_\theta(y_{w,t}|x,y_{w,<t})+\lambda\mathcal{L}_{\mathrm{OR}}\right].
$$

第一项是 chosen 的监督负对数似然锚点，第二项在 NLL 基础上叠加（权重相乘）odds-ratio 惩罚，等价于压低负样本对数 odds、抬升正样本。ORPO 不减参考对数概率，直接用策略自身 odds，因此单阶段且省一份参考模型。风险是 SFT 与偏好梯度竞争：$\lambda$ 过大会急压 rejected、损伤流畅性与多样性，过小则偏好不足；长序列概率很小时 odds 近似 $p$，长度偏置未根除。

### SimPO：平均似然与边际

$$
r_{\mathrm{SimPO}}(x,y)=\frac{\beta}{\lvert y\rvert}\log\pi_\theta(y|x),\qquad
z=r_{\mathrm{SimPO}}(x,y_w)-r_{\mathrm{SimPO}}(x,y_l)-\gamma,\qquad
\mathcal{L}_{\mathrm{SimPO}}=-\mathbb{E}_{D}\log\sigma(z).
$$

$$
\nabla_\theta\mathcal{L}_{\mathrm{SimPO}}=\sigma(-z)\big[\nabla_\theta r_{\mathrm{SimPO}}(x,y_l)-\nabla_\theta r_{\mathrm{SimPO}}(x,y_w)\big].
$$

更新抬高 chosen 的平均对数似然、压低 rejected 的平均对数似然；除以 $\lvert y\rvert$ 消除总长度累加的一阶效应，边际 $\gamma$ 使得分差超过 $\gamma$ 才近零损失，降低微小噪声影响。无参考模型更简单，但缺少显式 KL 锚点，长训或 $\gamma$ 过大可能过自信、重复或偏好短回答，通常依赖良好 SFT 初始化与早停。

## 算法、伪代码与复杂度

输入：数据 $D$、策略 $\pi_\theta$、可选参考 $\pi_{\mathrm{ref}}$、$\beta$ 与变体超参；输出：更新后的 $\theta$。实现应在 log 空间计算 odds 并防下溢。

```text
input: D, pi_theta, optional pi_ref, beta, variant params
output: updated theta
for batch in D:
    compute lp_policy for each answer
    compute lp_ref if variant in {DPO, IPO, KTO}
    if DPO:
        delta = (lp_w - lp_ref_w) - (lp_l - lp_ref_l)
        loss = softplus(-beta * delta)
    if IPO:
        delta = (lp_w - lp_ref_w) - (lp_l - lp_ref_l)
        loss = (delta - target_c)^2
    if KTO:
        z0 = stopgrad(estimate_kl_baseline(batch))
        s = beta * lp_policy - z0
        loss = weight * (1 - sigmoid(s if label_good else -s))
    if ORPO:
        sft = mean_neg_logp_chosen
        log_odds = lp_policy - log1p(-exp(lp_policy))
        loss = sft - lambda * logsigmoid(log_odds_w - log_odds_l)
    if SimPO:
        rw = beta * lp_w / len_w
        rl = beta * lp_l / len_l
        loss = softplus(-(rw - rl - gamma))
    backprop(loss); clip_grad_norm(); optimizer.step()
```

复杂度：批大小 $B$、回答长度 $T$、隐层宽度 $d$ 时，策略前向加反向约 $O(BT(Td+d^2))$ 时间，激活与参数占用 $O(BTd+d^2)$。DPO、IPO、KTO 每步多一次参考前向（无反向，约增一份前向时间）；ORPO、SimPO 无参考模型但策略需全位置 logits。静态数据可预缓存参考 token 对数概率，省时省显存但占 $O(NT)$ 存储，参考更新或数据刷新后失效。

## 手算示例

**长度口径差异**：取 $\beta_{\mathrm{DPO}}=0.1$、$\beta_{\mathrm{SimPO}}=2$、$\gamma=0.25$。策略总对数概率：chosen（长 8）$-2.4$，rejected（长 2）$-1.2$；参考：chosen $-1.6$，rejected $-0.8$。DPO 相对对数比为 $-0.8$ 与 $-0.4$，$\Delta=-0.4$，$L_{\mathrm{DPO}}=\log(1+e^{0.04})\approx0.713$。SimPO 平均对数概率 $-0.3$ 与 $-0.6$，$r_w=-0.6$，$r_l=-1.2$，$z=0.35$，$L_{\mathrm{SimPO}}=\log(1+e^{-0.35})\approx0.533$。同一对数据上 chosen 单位 token 似然更高，但整段相对参考的总下降更大，两个目标方向相反。

**IPO 回归与梯度**：取 $\tau=0.5$、$c=1$，样本 $\Delta=4$ 时 IPO 损失 $(4-1)^2=9$，梯度 $2(4-1)=6$，把边际拉回；DPO 取 $\beta=1$ 时损失 $\log(1+e^{-4})\approx0.018$，梯度 $-\sigma(-4)\approx-0.018$，仍推高边际。异常样本 $\Delta=-6$ 时 IPO 损失 49、梯度 $-14$，需梯度裁剪。

**KTO 加权**：$z_0=0.2$、$\beta=1$；好评 $\rho=0.8$ 得 $s=0.6$，损失 $1-\sigma(0.6)\approx0.354$；差评 $\rho=-0.5$ 得 $s=-0.7$，若 $\lambda_l=2$，损失 $2\sigma(-0.7)\approx0.664$。

## 变体、比较与权衡

| 方法 | 核心目标 | 参考模型 | 数据 | 关键超参 | 修复点 | 主要风险 |
| --- | --- | --- | --- | --- | --- | --- |
| DPO | $-\log\sigma(\beta\Delta)$ | 需要 | 成对 | $\beta$ | 离线简单；闭式目标 | 边际无界；长度偏置 |
| IPO | $(\Delta-c)^2$ | 需要 | 成对 | $c,\tau$ | 有限目标；防过自信 | 二次梯度；目标敏感 |
| KTO | 非对称效用加权 | 需要 | 单条二元标签 | $\lambda_w,\lambda_l,z_0$ | 非成对；可类别加权 | 标签噪声；基线偏置 |
| ORPO | SFT NLL + odds 比 | 不需要 | 成对 | $\lambda$ | 单阶段；省参考模型 | SFT 梯度冲突；长度 |
| SimPO | 平均 logp + 边际 | 不需要 | 成对 | $\beta,\gamma$ | 长度归一化；稳定边际 | 偏短；无参考漂移 |

| 现象 | 机制 | 监控 | 处理 |
| --- | --- | --- | --- |
| 过自信/logit 增大 | 可分偏好令边际发散 | 留出准确率、logit 分布 | IPO、早停、标签平滑 |
| 长度膨胀 | 总 logp 随长度累加 | 平均长度、长度分桶胜率 | SimPO、长度正则 |
| 似然位移 | rejected 降幅大于 chosen | 两者绝对 logp、KL | 同时看胜率与似然 |
| 类别失衡 | 差评稀疏、权重失衡 | 分组损失、少数类召回 | 重采样、KTO 权重 |
| 参考分布漂移 | 离线数据落后当前策略 | 参考/策略 KL、OOD 胜率 | 迭代 DPO、在线刷新 |

选择：成对数据质量高、算力足且需要参考约束时 DPO 是强基线，确定性偏好引起过自信时比较 IPO；单条点赞/点踩且失衡时用 KTO；算力受限且已做 SFT 时比较 ORPO 与 SimPO，前者直接联合 SFT 与偏好，后者更侧重长度公平与目标边际。需要在线探索与分布外稳健时，离线变体不能替代在线 RLHF。

## 成立条件、反例、误区与局限

- **损失降不等于对齐好**：DPO 可同时压低 chosen 与 rejected 的绝对对数似然，只要 rejected 降得更多 loss 仍下降（似然位移）。需同看绝对 logp、长度与胜率。
- **IPO 并非无梯度爆炸风险**：有限目标避免边际无限，但二次梯度随残差增长；翻转标签或错误 $c/\tau$ 会产生大步长。
- **KTO 省配对不等于省标注偏差**：二元标签无法表达“两个都好但一个更好”；不对称权重会放大噪声坏样本，$z_0$ 误差会移动阈值。
- **无参考模型仍有对齐税**：ORPO/SimPO 长训可能漂移到高置信、重复或简短表达，或牺牲能力；依赖 SFT 初始化、$\gamma$/$\lambda$ 调节与完整留出评估。
- **长度归一化非万能**：SimPO 平均似然可能偏爱短而泛的回答，ORPO 的 odds 对长序列近似退化为概率；应按长度分桶评测。
- **假设破坏**：所有变体仍离线；提示分布漂移、有用性与安全等多目标冲突、或标注由长度/风格驱动时，标量隐式奖励无法识别真实偏好。Bradley–Terry、前景效用与 odds 映射都是建模假设，不是人类偏好定律；跨论文比较还混杂基座、数据与算力。

## 前沿与开放问题

2024 年代表工作：KTO [KTO（Ethayarajh 等，2024）](source:kto-2024)（同行评议）把前景理论用于非成对反馈；ORPO [ORPO（Hong 等，2024）](source:orpo-2024)（同行评议）以 SFT 加 odds-ratio 实现单阶段无参考对齐；SimPO [SimPO（Meng 等，2024）](source:simpo-2024)（同行评议）使用长度归一化奖励与目标边际。开放问题包括：无参考目标在长训与 OOD 提示上的稳定性边界；安全、代码与多轮场景中长度和置信度能否同时受控；权重、$\gamma$ 与 $z_0$ 是否有校准理论；与迭代或在线采样结合时裁判偏差是否被放大。各工作报告的基座、数据与预算不同，最佳胜率不应直接当作普适规律。

## 自测与面试追问

以下为自测，不是企业真题。

1. **概念**：确定性偏好下 DPO 边际为何增长，IPO 如何抑制？答：可分数据令 $-\log\sigma$ 持续下降，$\Delta\to\infty$；IPO 用 $(\Delta-c)^2$ 给出有限平衡点，但二次梯度需裁剪。
2. **计算**：SimPO 的 $z=0.35$ 时损失多少？若 $\gamma$ 增大使 $z=-0.15$ 呢？答：约 $0.533$ 与 $\log(1+e^{0.15})\approx0.835$；边际过大会持续施压。
3. **应用**：10:1 好评/差评单条反馈如何用 KTO？答：估计 $z_0$、给少数类更高权重、分层验证，并监控差评召回、长度与 KL。
4. **设计**：只有一份 GPU 且已完成 SFT，ORPO 与 SimPO 怎么选？答：需要 SFT 锚点与单阶段联合优化选 ORPO；成对数据干净且更看重长度公平选 SimPO；比较留出胜率、长度、能力回退与稳定性。
5. **诊断**：DPO loss 降、评测变长且 chosen 绝对 logp 降，怎么办？答：似然位移叠加长度偏置；降学习率/调 $\beta$、早停、换 SimPO 或长度归一化，并用迭代采样补分布外数据。

## 参考资料与覆盖检查

- [Rafailov 等，2023：Direct Preference Optimization](source:dpo-2023)（同行评议）
- [Azar 等，2023：A General Theoretical Paradigm to Understand Learning from Human Preferences（IPO）](source:ipo-2023)（同行评议）
- [Ethayarajh 等，2024：KTO](source:kto-2024)（同行评议）
- [Hong 等，2024：ORPO](source:orpo-2024)（同行评议）
- [Meng 等，2024：SimPO](source:simpo-2024)（同行评议）

覆盖检查：本单元覆盖 IPO 有限目标回归与确定性偏好过自信、KTO 非成对前景效用与失衡加权、ORPO 的 SFT 加 odds-ratio 单阶段无参考、SimPO 的长度归一化与边际 $\gamma$。与第 1 单元 DPO 闭式推导、第 3 单元在线/迭代、第 4 单元训练细节划清边界；仅讨论损失层机制，不推广单一基准结果。

版本：2026-12-24 复核。
