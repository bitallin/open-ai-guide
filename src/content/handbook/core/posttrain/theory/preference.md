---
uid: core.posttrain.theory.preference
kind: unit
title: 偏好学习理论与可辨识性
description: 从 Bradley–Terry 表示、KL 正则 RLHF 的闭式最优策略与 DPO 隐式奖励出发，厘清偏好数据能识别什么、不能识别什么，以及异质价值下的边界与开放问题。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

RLHF 与 DPO 已成为后训练的标准组件，但它们共享一个常被略过的前提：人类对两个回答的偏好可以由某个潜在标量奖励 $r(x,y)$ 的相对大小解释。只要这个前提成立，成对比较就能转化为分类损失，KL 正则 RLHF 的最优策略也有闭式解；一旦偏好成环、依赖上下文、标注者价值彼此冲突，或者训练数据无法覆盖部署分布，“奖励”究竟表示什么、能否从数据中唯一识别，就不再是细节而是核心问题。

本单元不讨论如何标注偏好，也不展开具体工程实现，而是追问偏好学习的数学骨架：哪些量可以从成对比较中识别，哪些量只能识别到提示依赖的常数甚至完全不可识别；KL 正则与 DPO 的等价在什么条件下成立；异质价值为何不能被单一标量奖励无损聚合。现实中，奖励模型分数被用于跨提示比较、早停和数据筛选，或把 DPO 描述成“不需要奖励模型的 RLHF”，这些用法都隐含了超出假设的强结论。

学完本单元，应能：
- 从 Bradley–Terry 模型写出偏好似然，并解释其可辨识性与局限；
- 推导 KL 正则最优策略，说明奖励平移不变性与绝对校准为何无意义；
- 推导 DPO 的隐式奖励与损失，说明它与 KL-RLHF 的等价条件和差异；
- 解释偏好异质、不可传递与 Arrow 式聚合困难，并设计最低限度的检验与缓解；
- 判断文献中“偏好学习等价于贝叶斯推断或逆强化学习”等表述的适用边界。

## 先修与直觉

阅读前应掌握 [RLHF 与人类反馈强化学习](topic:core.posttrain.rlhf) 中的三阶段流程，以及 [机器学习基础](topic:fnd.ml.learning) 中的概率模型、逻辑回归与 KL 散度；若关注安全视角，可先浏览 [安全对齐](topic:ev.safe.alignment)。

最朴素的直觉是“打分”：对同一提示 $x$ 生成两个候选 $y_w$（被选）与 $y_l$（被拒），似乎存在一个隐变量 $r(x,y)$，其差值越大，人越偏好 $y_w$。Bradley–Terry 把这一直觉写成 logistic 概率；KL 正则 RLHF 则把奖励看作对参考策略 $\pi_{\mathrm{ref}}$ 的指数倾斜，$\beta$ 控制倾斜幅度；DPO 进一步把策略比值的对数当作隐式奖励，从而绕开显式奖励模型。

这个直觉的边界必须说清：标量 $r$ 存在只保证“同一提示内”的相对排序可解释，不保证不同提示之间的分数可比；它假设偏好可传递、可由固定函数评估且噪声服从 logistic；KL 正则只是优化层面的信任区域，不是对人类价值的概率信仰；多名标注者的偏好也无法自动等同于一个社会效用函数。直觉能帮助记住公式形态，但不能代替对假设的核验。

## 严格定义、符号与假设

设提示 $x\sim\mathcal{D}$，回答 $y\in\mathcal{Y}(x)$ 为所有可能回答或 token 序列。一条偏好数据为三元组 $(x,y_w,y_l)$，表示给定 $x$ 时 $y_w$ 优于 $y_l$。数据集 $\mathcal{D}_{\mathrm{pref}}=\{(x_i,y_{w,i},y_{l,i})\}_{i=1}^{N}$。本单元主要讨论以下对象。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $x$ | 提示 | 从任务提示分布采样 |
| $y_w,y_l$ | 胜出与落败回答 | 同一提示下比较 |
| $r(x,y)$ | 潜在标量奖励 | 仅在同一提示内解释差值 |
| $\pi_{\mathrm{ref}}$ | 参考策略 | 通常为 SFT 模型 |
| $\pi_\theta$ | 待优化策略 | 参数为 $\theta$ |
| $\beta>0$ | KL 系数与温度 | 越大越接近参考策略 |
| $Z(x)$ | 配分函数 | $\sum_y\pi_{\mathrm{ref}}(y\mid x)e^{r(x,y)/\beta}$ |

Bradley–Terry 表示假设为 $P(y_w\succ y_l\mid x)=\sigma(r(x,y_w)-r(x,y_l))$，其中 $\sigma(z)=1/(1+e^{-z})$。等价地可写成指数形式 $e^{r_w}/(e^{r_w}+e^{r_l})$。该模型通常配合以下假设：A1 存在单一标量效用；A2 给定提示后比较只通过奖励差实现，与位置、长度等干扰无关；A3 无平局，或平局已单独处理；A4 标注噪声近似 logistic 且各样本条件独立；A5 偏好数据覆盖部署策略可能采样到的回答支持集。

KL 正则目标（最大化）为 $J(\pi)=\mathbb{E}_{x\sim\mathcal{D}}[\mathbb{E}_{y\sim\pi(\cdot\mid x)}r(x,y)-\beta\,\mathrm{KL}(\pi(\cdot\mid x)\Vert\pi_{\mathrm{ref}}(\cdot\mid x))]$，其中 $\mathrm{KL}(\pi\Vert\pi_{\mathrm{ref}})=\sum_y\pi(y\mid x)\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$。注意这是以 $\pi_{\mathrm{ref}}$ 为参考的逆向 KL 项，不能简单解释为精确后验采样。

定义与假设必须区分：BT 是人为选择的似然模型，不是从偏好公理推出的定理；KL 正则最优策略是给定目标后的数学结论；偏好成环与标注者分歧则是经验观察，需通过数据诊断而不是公式自动消解。

## 推导、证明与机制

### Bradley–Terry 似然与梯度

给定奖励函数 $r$，成对偏好的负对数似然为 $\ell(r)=-\sum_{(x,y_w,y_l)}\log\sigma(\Delta r)$，其中 $\Delta r=r(x,y_w)-r(x,y_l)$。也可写为 $\ell=\sum\log(1+e^{-\Delta r})$。对 $\Delta r$ 求导得 $\frac{\partial\ell}{\partial\Delta r}=-\sigma(-\Delta r)$，因此 $\frac{\partial\ell}{\partial r(x,y_w)}=-\sigma(-\Delta r)$，$\frac{\partial\ell}{\partial r(x,y_l)}=+\sigma(-\Delta r)$。最小化时，若模型已经偏向 $y_w$ 即 $\Delta r$ 较大，梯度趋于零；反之则同时抬高 $y_w$ 并压低 $y_l$。这个推导只用了 logistic 求导，但对奖励参数共享方式、配对采样分布和噪声假设都很敏感。

### KL 正则最优策略的闭式解

对固定 $x$，最大化 $\sum_y\pi(y\mid x)r(x,y)-\beta\sum_y\pi(y\mid x)\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$，并约束 $\sum_y\pi(y\mid x)=1$。构造拉格朗日函数并对 $\pi(y\mid x)$ 求导置零，得 $r(x,y)-\beta(\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}+1)-\lambda=0$。整理得 $\pi(y\mid x)\propto\pi_{\mathrm{ref}}(y\mid x)\exp(r(x,y)/\beta)$，归一化后 $\pi_r^*(y\mid x)=\frac{1}{Z(x)}\pi_{\mathrm{ref}}(y\mid x)\exp(\frac{r(x,y)}{\beta})$，其中 $Z(x)=\sum_y\pi_{\mathrm{ref}}(y\mid x)\exp(\frac{r(x,y)}{\beta})$；对应的最优目标值为 $\beta\log Z(x)$。$\beta$ 越大，指数项越平缓，策略越接近参考策略；$\beta$ 越小，策略越集中于高奖励回答，也越容易利用奖励模型误差。

若把奖励换成 $r'(x,y)=r(x,y)+c(x)$，则 $Z'(x)=e^{c(x)/\beta}Z(x)$，分子分母同乘 $e^{c(x)/\beta}$，策略完全不变；BT 差值中 $c(x)-c(x)=0$ 同样不变。因此奖励的绝对数值不可辨识，只有同一提示内的差值有意义。若把奖励缩放为 $a\,r$（$a>0$）同时把 $\beta$ 缩放为 $a\beta$，策略仍不变；但在固定 $\beta$ 的 BT 似然中，缩放会改变 sigmoid 斜率，因此奖励“强度”是否可辨识取决于 $\beta$ 是否已知或可学习。

### 从 RLHF 到 DPO 的隐式奖励

由最优策略表达式反解奖励：$\log\pi_r^*(y\mid x)=\log\pi_{\mathrm{ref}}(y\mid x)+r(x,y)/\beta-\log Z(x)$，故 $r(x,y)=\beta\log\frac{\pi_r^*(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}+\beta\log Z(x)$。用参数化策略 $\pi_\theta$ 表示最优策略，并定义隐式奖励 $\hat r_\theta(x,y)=\beta\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$。将其代入 BT 差值时，与提示有关的 $\beta\log Z(x)$ 在 $y_w,y_l$ 之间相消，得到 $\hat r_\theta(x,y_w)-\hat r_\theta(x,y_l)=\beta[\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}-\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}]$。于是 DPO 损失为 $\mathcal{L}_{\mathrm{DPO}}(\theta)=-\mathbb{E}_{(x,y_w,y_l)}\log\sigma(\hat r_\theta(x,y_w)-\hat r_\theta(x,y_l))$。记括号内为 $\Delta_\theta$，直接求导得 $\frac{\partial\mathcal{L}}{\partial\log\pi_\theta(y_w\mid x)}=-\beta\sigma(-\Delta_\theta)$，$\frac{\partial\mathcal{L}}{\partial\log\pi_\theta(y_l\mid x)}=+\beta\sigma(-\Delta_\theta)$。它与 BT 奖励回归形状相似，但优化变量是策略本身：分类错误越大，越提高胜出回答的对数概率并压低落败回答的对数概率；参考项只提供固定锚点。

注意 $Z(x)$ 并未被计算，只是因成对相减而消失。这既是 DPO 无需显式奖励模型的原因，也是它无法给出可跨提示比较的绝对奖励的原因。

### 等价条件、贝叶斯解释与失效

DPO 与 KL 正则 RLHF 等价至少需要三条：偏好确由 BT 模型生成；$\pi_\theta$ 能达到最优策略族；偏好数据覆盖策略与参考策略的支持集。离线的 DPO 没有显式采样与探索，若数据集中在参考策略附近，它对分布外回答的相对概率约束很弱，容易出现分布偏移以及长度或格式偏置。把 RLHF 视为对人类奖励的后验推断时，可写成 $p(r\mid\mathcal{D}_{\mathrm{pref}})\propto p(r)\prod_i\sigma(r(x_i,y_{w,i})-r(x_i,y_{l,i}))$，但 KL 正则 RLHF 中的 $\beta$ 并非从该后验校准出的不确定性，神经网络奖励模型也不是精确贝叶斯模型。所谓“RLHF 类似逆强化学习或贝叶斯推断”应理解为有用的类比，而非保证最优解就是真实人类偏好，且奖励模型自身可被策略利用，导致 reward hacking。

### 偏好聚合与异质性

多位标注者各有所好时，常把成对比较混合后用单一 $r$ 拟合，这隐含“存在一个可代表群体的标量效用”的强假设。设 $A,B,C$ 三个方案，三位标注者分别给出 $A\succ B\succ C$、$B\succ C\succ A$、$C\succ A\succ B$，则两两多数投票得到 $A\succ B$、$B\succ C$、$C\succ A$，形成 Condorcet 循环。任何标量效用同时满足这三个不等式都会导致 $r_A>r_B>r_C>r_A$ 的矛盾，多数票本身也不满足传递性。更一般地，Arrow 不可能定理说明在无约束域、Pareto 原则、无关方案独立性、非独裁等公理下，不存在能对所有偏好剖面给出传递社会排序的制度。因此异质价值不能被单一奖励无损聚合；工程上需要显式区分按人建模、混合模型或潜在分组、报告分歧，或由规范层决定如何权衡。群体规模变大不会自动消除问题，只会掩盖问题。

## 算法、机制与复杂度

DPO 的典型训练流程如下。输入偏好数据、参考模型、待训策略、$\beta$ 与优化器，输出更新后的策略参数；伪代码突出四次对数概率计算与一次反向传播。

```text
输入: D = {(x, y_w, y_l)}, 参考模型 pi_ref, 策略 pi_theta, beta > 0, 学习率 eta, batch 大小 B
循环直到收敛:
  sample batch {(x, y_w, y_l)} from D
  logp_w   = log pi_theta(y_w | x)
  logp_l   = log pi_theta(y_l | x)
  logref_w = log pi_ref(y_w | x)
  logref_l = log pi_ref(y_l | x)
  delta    = beta * ((logp_w - logref_w) - (logp_l - logref_l))
  loss     = softplus(-delta)      # 等价于 -log sigmoid(delta)，数值更稳定
  g        = backward(loss, 参数 theta)
  theta    = theta - eta * g
返回 theta
```

设回答 token 长度为 $L$、模型规模记为 $M$，一次前向约为 $O(LM)$。每个样本需对 $y_w,y_l$ 各做一次策略前向，反向只经过策略两次，另需两次参考模型前向（通常可缓存或使用低精度参考），故每批约为 $O(BLM)$ 量级，显存随序列长度和模型参数量增长。DPO 的关键优势是不需要显式奖励模型、不需要在线采样，训练较稳定；代价是离线数据固定，无法主动探索未覆盖区域，且对参考模型选择与 $\beta$ 敏感。

作为对照，KL 正则 RLHF 通常用 PPO 类算法：奖励模型对采样回答打分，训练循环中自回归采样，需要额外的前向、顺序解码和奖励打分开销，并同时维护策略、参考策略、奖励模型与价值网络，工程和调参复杂度更高；但它能在在线分布上探索，缓解部分离线偏移，前提是奖励模型足够可靠。二者都不是免费午餐：DPO 把显式奖励模型换成了隐式奖励与固定数据，RLHF 把数据覆盖问题换成了奖励模型和优化稳定性问题。

## 手算示例

### 示例一：BT 概率、平移不变性与温度

考虑三个回答 $A,B,C$，奖励分别为 $r(A)=2,r(B)=1,r(C)=0$。由 BT 有 $P(A\succ B)=\sigma(1)\approx0.7311$，$P(B\succ C)\approx0.7311$，$P(A\succ C)=\sigma(2)\approx0.8808$。若观察到 $A\succ B$ 且 $B\succ C$，独立假设下似然为 $0.7311^2\approx0.5345$，负对数似然为 $2\log(1+e^{-1})\approx0.6265$。现在给所有奖励加同一提示常数 $c(x)=10$，得到 $(12,11,10)$，所有差值不变，概率与损失完全不变；这说明奖励均值或绝对大小不可由 BT 数据识别。若在固定 $\beta$ 下把奖励放大 2 倍，则 $P(A\succ B)=\sigma(2)\approx0.8808$，说明奖励尺度若不被 $\beta$ 吸收就会改变数据似然，因此尺度可辨识性依赖 $\beta$ 是否已知。再看最优策略：设 $\beta=1$，只有两个回答且奖励为 2 和 0，则 $\pi^*(A)=\frac{e^2}{e^2+1}=\frac{7.389}{8.389}\approx0.8808$；若 $\beta=0.5$，则 $\pi^*(A)=\frac{e^{4}}{e^{4}+1}\approx0.9820$，显示 $\beta$ 越小策略越尖锐。

### 示例二：DPO 损失与梯度

固定提示 $x$，取 $\beta=1$，某时刻策略与参考模型的对数概率为 $\log\pi_\theta(y_w\mid x)=-2.0$，$\log\pi_\theta(y_l\mid x)=-3.0$，$\log\pi_{\mathrm{ref}}(y_w\mid x)=-2.5$，$\log\pi_{\mathrm{ref}}(y_l\mid x)=-2.0$。先算两项对数比值：$a_w=\log\pi_\theta(y_w\mid x)-\log\pi_{\mathrm{ref}}(y_w\mid x)=0.5$，$a_l=(-3.0)-(-2.0)=-1.0$。于是 $\Delta_\theta=\beta(a_w-a_l)=1.5$，隐式奖励 $\hat r_\theta(x,y_w)=0.5$、$\hat r_\theta(x,y_l)=-1.0$；两者同时加上提示常数不影响损失。DPO 损失为 $\log(1+e^{-1.5})\approx\log(1.2231)\approx0.2014$，等价于 $-\log\sigma(1.5)$。梯度为 $\frac{\partial\mathcal{L}}{\partial\log\pi_\theta(y_w\mid x)}=-\beta\sigma(-1.5)\approx-0.1824$，$\frac{\partial\mathcal{L}}{\partial\log\pi_\theta(y_l\mid x)}=+\beta\sigma(-1.5)\approx+0.1824$：梯度下降会提高 $y_w$ 的对数概率、降低 $y_l$ 的对数概率。若把 $\beta$ 改为 0.1，则 $\Delta_\theta=0.15$，损失变为 $\log(1+e^{-0.15})\approx0.6209$，梯度因子变为 $-0.1\cdot\sigma(-0.15)\approx-0.0463$，可见 $\beta$ 同时缩放有效间隔与梯度强度。若参考模型对某个回答的概率接近零，隐式奖励与比值会剧烈波动，这正是支持集假设被破坏时的数值风险。

## 变体、比较与权衡

| 偏好表示 | 数据形式 | 核心假设 | 可识别内容 | 主要失效模式 |
| --- | --- | --- | --- | --- |
| Bradley–Terry | 成对比较 | 单一标量效用、logistic 噪声、可传递 | 同一提示内奖励差与排序概率 | 循环偏好、平局、上下文与顺序效应、异质标注 |
| Plackett–Luce | 多候选完整排序 | 按指数效用依次抽样、IIA | 多候选相对效用尺度 | 长排序违反 IIA、标注成本高、位置偏差 |
| 绝对评分回归 | 单条回答打分 | 标注者共用数值尺度、间距可比 | 绝对分与跨提示差 | 尺度漂移、中心趋势、锚点不同 |
| 混合或分组 BT | 比较加标注者或群体标识 | 存在潜在群体且群体内满足 BT | 群体参数与混合权重 | 群体数误设、小群体样本不足、可解释性下降 |

选择哪种表示取决于要回答的问题：若只关心同一提示内两个回答的偏好概率，BT 最省数据；若要比较不同提示或对候选排序，就需要额外假设或受控数据。Plackett–Luce 把成对比较推广到排序，但独立性假设更强。绝对评分看似信息更多，实则跨标注者的尺度对齐通常不可验证。混合模型能部分容纳异质性，却引入潜在变量，带来样本复杂度和可解释性代价。

| 方法或变体 | 奖励来源 | 数据与在线性 | 主要代价 | 适用场景与选择理由 |
| --- | --- | --- | --- | --- |
| KL 正则 RLHF（奖励模型加 PPO） | 显式学习 $r_\phi$ | 在线采样并调用奖励模型 | 解码、奖励模型与价值网络显存、调参成本高 | 需要探索、可承担在线成本且奖励模型覆盖较宽 |
| DPO | $\beta\log(\pi_\theta/\pi_{\mathrm{ref}})$ 隐式奖励 | 离线固定成对数据 | 无显式奖励模型，但依赖参考模型与数据覆盖 | 预算有限、偏好数据质量与覆盖良好、迭代离线训练 |
| RLAIF 或宪法式 AI 风格 | AI 反馈或书面规范生成偏好 | 可用离线 AI 反馈减少人工 | 继承裁判模型偏差与规范解释不一致 | 人工昂贵、需要可审计规范入口 |
| 在线混合或迭代 DPO | 在策略采样上更新偏好数据 | 半在线或迭代 | 采样与标注成本、稳定性挑战 | 分布偏移明显且可持续获取新反馈 |

RLAIF 与宪法式 AI 的规范层问题见 [规范、宪法与治理张力](unit:core.posttrain.theory.normative)；本表只从偏好学习视角比较。选择建议：若目标是在固定离线数据上快速得到偏好对齐策略，DPO 更简单；若奖励模型可靠、需要探索或跨任务复用奖励信号，KL 正则 RLHF 更灵活；若标注成本是瓶颈，可引入 AI 反馈，但必须把裁判模型的偏差与规范漏洞当作新假设来检验。

## 成立条件、反例、误区与局限

1. **误区：奖励模型给出绝对效用。** 反例来自平移不变性：$r'(x,y)=r(x,y)+c(x)$ 对所有提示内差值、BT 概率与最优策略均无影响，配分函数 $Z(x)$ 随 $c$ 调整。因此把不同提示的奖励模型分数直接比较、按固定阈值过滤数据或把奖励分数当置信度，都缺少理论依据。绝对校准需要跨提示比较或显式效用标注等额外观测及锚定假设，不能从同提示偏好中自动得到。
2. **误区：Bradley–Terry 总能表示人类偏好。** 当偏好成环、存在大量平局、比较受呈现顺序或长度与措辞影响、噪声非 logistic 或奖励随上下文变化时，BT 模型是误设的。后果不只是噪声变大，而是拟合出的 $r$ 可能系统性偏向表面特征，例如更长回答或特定格式。
3. **误区：DPO 不使用奖励，所以绕过了奖励假设。** DPO 的隐式奖励 $\beta\log(\pi_\theta/\pi_{\mathrm{ref}})$ 仍继承 BT 假设、参考模型选择和 $\beta$ 设定，只是把配分函数藏进成对差分。离线 DPO 看不到当前策略高概率但数据中未出现的回答，缺少探索，易在分布外区域产生不可控的相对概率；若 $\pi_{\mathrm{ref}}$ 在部分回答上接近零，对数比值还会数值放大。
4. **误区：KL 正则等价于可靠贝叶斯后验或安全保证。** KL 项是优化中的信任区域与正则化，限制策略偏离参考模型以缓解奖励模型外推误差；它不能修正错误规范、不校准奖励模型不确定性，也不能阻止模型在参考分布附近利用奖励漏洞。RLHF 开放问题综述指出人类监督有噪声、可被策略利用且向新场景泛化缺乏保证，风险还包括奖励 hacking、副作用和可扩展监督失效 [casper-2023](source:casper-2023)；更早的 Concrete Problems 已系统化这些风险 [concrete-problems](source:concrete-problems)。
5. **误区：平均更多标注者就能解决价值异质。** 取均值隐含基数人际效用比较和特定加权方式；多数票可能成环，小群体或少数群体利益会被稀释，Arrow 式不可能性说明不存在满足全部民主公理的完美聚合制度。更诚实的做法是分别建模群体偏好、报告分歧与覆盖不足，并在规范层明确冲突如何裁决，而非把规范性选择伪装成统计估计。
6. **误区：基准上的偏好准确率等于真实对齐。** 偏好分类准确率只检验模型在特定分布上的成对排序拟合；它对长度偏置、策略利用、分布偏移和长尾失败不敏感。若验证集与训练集同源，或指标只看被选回答概率，模型可能学会表面相关而非意图满足。

## 前沿与开放问题

先说明来源边界：本单元绑定的可核验文献集中在 2016 至 2023 年，包括 RLHF 综述与开放问题梳理（预印本或综述，2023）[rlhf-survey-2023](source:rlhf-survey-2023)、[casper-2023](source:casper-2023)，以及 DPO 原始论文（同行评议，2023）[dpo-2023](source:dpo-2023)。写作简报的演进脉络提到的 2024 年以后方向——例如让模型在回答前显式推理安全规范的 deliberative alignment、把 debate 与弱到强泛化继续推向超越监督者的可扩展监督、自博弈与合成偏好数据、以及推理强化学习与偏好优化在同一后训练流水线中协同——本单元没有绑定其原始论文 ID，因此只作为开放方向列出，不编造标题、年份或编号。

代表性基础工作及其定位如下：（1）AI safety via debate 提出用对抗辩论与裁判逼近可验证答案，属于 2018 年预印本 [debate-2018](source:debate-2018)；（2）弱到强泛化用弱监督者标签训练强模型，属于 2023 年工作 [weak-to-strong-2023](source:weak-to-strong-2023)；（3）可扩展监督实证基准显示现有方法在有辅助信息时提升有限、距离实用仍远，属于 2022 年预印本 [scalable-oversight-2022](source:scalable-oversight-2022)。这些工作共同支撑“监督信号弱于模型能力时对齐仍开放”的判断，但不能据此断言 2024 年后已出现通用解法。

开放问题至少有四条。第一，偏好异质且不可传递时，怎样定义可操作的对齐目标：学习多个群体奖励、只约束局部比较分布，还是显式引入规范层裁决？第二，能否设计可验证指标同时约束奖励 hacking、长度偏置与过度拒答，并在部署分布上形成可证伪闭环，而非只报告偏好准确率？第三，多阶段后训练出现的能力回退如何分解为数据组成、算法选择与优化噪声，是参考模型漂移、KL 约束还是偏好数据覆盖不足导致？第四，弱到强、debate 与递归分解在监督者确实弱于被监督模型时是否仍有可靠增益？现有结果多在小规模、特定规范或合成任务上验证，面临欺骗性对齐、规范解释不一致与监督失效风险。最后，前沿结果应区分训练目标、数据与算力规模、评估协议和实现细节；预印本或厂商技术报告的最好结果不宜写成普遍规律。

## 自测与面试追问

以下为自测题，不是企业真题；建议先口述再核对要点。

1. **概念题：为什么说 RLHF 中的奖励只在相对意义下可辨识？** 要点：BT 只用 $r(x,y_w)-r(x,y_l)$；加 $c(x)$ 后概率不变；最优策略分子分母同乘 $e^{c(x)/\beta}$，$\pi_r^*$ 不变而 $Z(x)$ 改变；DPO 中 $\beta\log Z(x)$ 在成对相减时消去。因此绝对奖励、跨提示排序与固定阈值校准都没有依据。
2. **推导题：从 KL 正则目标推出最优策略，并说明 $\beta$ 的作用。** 要点：用拉格朗日乘子法或逐点标准化，得到 $\pi_r^*(y\mid x)\propto\pi_{\mathrm{ref}}(y\mid x)e^{r(x,y)/\beta}$；$\beta$ 越大越接近参考策略，越小越追求高奖励；$\beta$ 还影响 BT 尺度可辨识性的解释，不能同时当作贝叶斯后验的精确温度。
3. **计算题：取 $\beta=0.5$，$\log\pi_\theta(y_w\mid x)=-1$，$\log\pi_\theta(y_l\mid x)=-2$，$\log\pi_{\mathrm{ref}}(y_w\mid x)=-1.5$，$\log\pi_{\mathrm{ref}}(y_l\mid x)=-1$，求 DPO 损失与梯度因子。** 要点：对数比值分别为 $0.5$ 与 $-1.0$，$\Delta_\theta=0.5\times1.5=0.75$；损失 $\log(1+e^{-0.75})\approx0.3869$；$\frac{\partial\mathcal{L}}{\partial\log\pi_\theta(y_w\mid x)}=-0.5\sigma(-0.75)\approx-0.1604$，对落败项为 $+0.1604$。
4. **分析题：三位标注者给出 $A\succ B\succ C$、$B\succ C\succ A$、$C\succ A\succ B$，这对单一 BT 奖励模型意味着什么？** 要点：多数投票形成 $A\succ B\succ C\succ A$ 的循环，任何标量 $r$ 都无法同时满足三个严格不等式；BT 拟合只能给出最小化损失的妥协解，不能代表群体一致偏好。缓解包括分群建模、报告分歧、允许平局或部分序、引入规范裁决。
5. **设计题：离线 DPO 在部署时出现明显长度偏置和分布外退化，如何诊断与改进？** 要点：先检查数据中长度与胜负的相关性、覆盖范围和参考模型匹配度；再做分层评估与反事实长度控制；可考虑长度均衡或加权、加入负样本或正则、迭代收集在线偏好、混合 RLHF，至少做支持集外检测。这些是对假设的补丁，不保证消除根本问题，应报告适用条件与失败案例。

## 参考资料与覆盖检查

参考资料均来自本主题绑定来源，年份与状态以简报为准：
- [Kaufmann et al., 2023, A Survey of Reinforcement Learning from Human Feedback](source:rlhf-survey-2023)：综述或预印本，系统梳理 RLHF 组件、目标与近似。
- [Rafailov et al., 2023, Direct Preference Optimization](source:dpo-2023)：同行评议，给出 DPO 损失及其与 KL 正则 RLHF 的关系。
- [Casper et al., 2023, Open Problems and Fundamental Limitations of RLHF](source:casper-2023)：综述，总结人类监督噪声、策略利用与泛化局限。
- [Amodei et al., 2016, Concrete Problems in AI Safety](source:concrete-problems)：预印本，给出奖励 hacking、副作用、可扩展监督与安全探索的问题分类。
- [Bowman et al., 2022, Measuring Progress on Scalable Oversight](source:scalable-oversight-2022)：预印本，提供可扩展监督的实证基准，用来说明监督弱于模型时的困难。

覆盖检查：本单元覆盖知识数据中的四个要点——（1）最优策略与奖励只差提示依赖常数，奖励仅在相对意义下可辨识，绝对校准无意义（第 4、6 节）；（2）Bradley–Terry 假设偏好来自加性标量效用，循环偏好、平局与标注者差异使其仅为近似（第 3、4、8 节）；（3）RLHF 可视为对潜在奖励的后验近似推断，KL 正则是信任区域或正则化而非精确后验（第 4、8 节）；（4）异质价值无法由单一奖励无损聚合，存在 Arrow 式不可能性与群体价值处理需求（第 4、8 节）。正文还推导了 DPO 隐式奖励、给出算法复杂度与手算示例，并说明其与在线 RLHF 在数据覆盖和探索上的取舍。

边界说明：对齐问题的层次与外部对齐、内部对齐分类由 [对齐问题的层次：外部对齐与内部对齐](unit:core.posttrain.theory.problem) 负责；监督者弱于被监督模型时，debate、弱到强泛化与递归分解的机制及实证由 [可扩展监督：debate、弱到强与递归分解](unit:core.posttrain.theory.oversight) 展开；HHH、宪法式 AI 与治理争议由 [规范、宪法与治理张力](unit:core.posttrain.theory.normative) 讨论。本单元只聚焦偏好表示、可辨识性、优化等价及其统计与规范边界；需要工程实现背景时回到 [RLHF 与人类反馈强化学习](topic:core.posttrain.rlhf)，需要 DPO 实践细节时参考 [DPO](topic:core.posttrain.dpo)。


**2024 年以后的相关来源（项目来源库延伸条目，非简报绑定，用于前沿与边界对照）：**

- [The RLHF Book](source:rlhf-book-2024)：2024 年开放教材，系统整理偏好建模、奖励模型与 RLHF/偏好优化理论，可补充本节可辨识性讨论的教材视角。
- [KTO: Model Alignment as Prospect Theoretic Optimization](source:kto-2024)：ICML 2024 论文，提出基于前景理论、仅使用二元反馈的偏好优化目标，用于对照 BT 成对比较与 DPO 类目标的假设差异。

## 版本

- 复核日期：2026-12-24。
- 复核内容：对照本主题写作简报与绑定来源的年份、状态标注，核对 BT 与 DPO 公式、数值示例及复杂度描述；核心推导未使用未绑定来源；2024+ 延伸条目另取自项目来源库并以 `source:` 链接列出。后续若更新来源清单或绑定文献，应同步修订第 9 节的来源边界说明。
