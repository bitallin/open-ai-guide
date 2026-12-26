---
uid: core.rl.theory.generalization
kind: unit
title: RL 泛化、多样性与能力边界
description: 从 KL 正则目标的闭式解出发，推导 RLVR 为何主要在基座支持集内重加权、pass@1 与 pass@k 分离的来源、熵坍缩与多样性保持目标，以及奖励失配下的分布外泛化边界。
order: 7
reviewed: "2026-12-26"
status: published
---

## 问题动机与学习目标

[RL 扩展律与计算预算分配](unit:core.rl.theory.scaling) 讨论了 RL 训练需要多少算力、收益如何递减；[LLM RL 的开放理论问题](unit:core.rl.theory.open) 列出了“RL 是扩展能力还是重加权基座分布”的悬念。本单元把这个问题推进为可推导的机制：为什么大量 RLVR 实验会出现 **pass@1 提升、pass@k 不升甚至下降**？为什么同质化（homogenization）与多样性下降常常伴随奖励上升？为什么在某个训练集上有效的可验证奖励，换到分布外任务或换一种评分方式后收益锐减？这些现象需要从 KL 正则目标、策略支持集与模式寻求（mode-seeking）更新中寻找机制解释。研究岗位需要能够用这些机制解释实验、设计保多样性的目标，并判断某一 RL 配方是真正扩展了能力，还是只把基座模型已有的正确模式放大。

学完本单元，应能：

- 从 KL 正则化目标推导最优策略的闭式解，说明 RL 只在参考策略支持集内重加权响应；
- 解释 GRPO 等组相对方法的梯度结构，分析熵坍缩、模式坍缩与长度偏置如何导致多样性下降；
- 分析 pass@1 与 pass@k 在重加权、模式坍缩与口径差异下的变化，说明为什么“基座 + 足够多采样”可以追平仅做重加权的 RL；
- 区分能力扩展（capability expansion）与 elicitation，评估奖励失配、虚假奖励与分布外迁移的失效边界；
- 设计保多样性的目标（KL/熵/信息投影正则、数据多样性、拒绝采样策略）并给出可证伪的诊断指标。

本单元承接 [奖励失配与优化边界](unit:core.rl.theory.mismatch) 与 [训练稳定性](unit:core.rl.theory.stability)，并与 [RLVR 与可验证奖励](topic:core.rl.rlvr) 的算法细节互补：后者讲怎么做，本单元讲为什么有效、边界在哪里。前置是 [策略梯度](topic:core.rl.policy-gradient) 与基础信息论。

## 定义、符号与假设

固定提示 $x$，参考策略 $\pi_{\text{ref}}(y\mid x)$ 通常是 SFT 模型，可训练策略 $\pi_\theta(y\mid x)$ 是自回归语言模型。RLVR（可验证奖励强化学习）的奖励 $r(x,y)\in\{0,1\}$ 由规则验证器给出（答案匹配、单测通过、格式合法等）。标准目标是在期望奖励与参考策略偏离之间权衡：

$$J(\theta)=\mathbb{E}_{x\sim\mathcal{D},\,y\sim\pi_\theta(\cdot\mid x)}\bigl[r(x,y)\bigr]-\beta\,\mathrm{KL}\bigl(\pi_\theta(\cdot\mid x)\,\|\,\pi_{\text{ref}}(\cdot\mid x)\bigr)+\alpha\,\mathcal{H}\bigl(\pi_\theta(\cdot\mid x)\bigr),$$

其中 $\beta\ge0$ 控制偏离强度，$\mathcal{H}$ 是熵，$\alpha\ge0$ 时鼓励多样性（多数基础配方取 $\alpha=0$）。研究文献中也常用反向 KL $\mathrm{KL}(\pi_{\text{ref}}\|\pi_\theta)$ 或对奖励做中心化/标准化，目标函数变体会改变更新形态，需在阅读时核对。

几个关键概念：

- **支持集（support）**：$\mathrm{supp}(\pi_{\text{ref}})=\{y:\pi_{\text{ref}}(y\mid x)>0\}$。对离散序列空间，实际支持集是采样可达的集合。任何形如 $\pi_\theta(y)\propto\pi_{\text{ref}}(y)\exp(r/\beta)$ 的有限 KL 最优解都不会把概率放到参考策略为 0 的 $y$ 上。
- **能力（capacity）**：用 $k$ 次采样的覆盖率 $\text{pass@}k$ 或最大可达奖励来刻画；**elicitation** 指不改变支持集、只把概率质量向高奖励区域集中。
- **RL 泛化**：在训练分布内提升后，模型在未见题目、不同语言、不同任务形式与对抗分布上的表现变化；需与“训练题过拟合”“验证集泄漏”区分。
- **模式坍缩与熵坍缩**：策略分布收缩到少数高奖励响应，熵 $\mathcal{H}(\pi_\theta)$ 持续下降；极端时同提示下所有采样都相同。
- **虚假奖励（spurious reward）**：奖励与正确答案无关但仍与训练集标签相关（例如答案格式、随机标签巧合、长度偏好），策略会学到捷径而非推理本身。

核心假设：（i）奖励优化发生在离散且巨大的响应空间，期望梯度由采样估计；（ii）$\pi_{\text{ref}}$ 对正确答案已有一定概率——如果基座从未采样到任何正确解，仅靠重加权无法创造它；（iii）KL 系数、熵系数与采样温度在训练中固定；这些假设在长时程训练中会漂移，需要在分析中显式检查。

## 推导：KL 正则最优解、覆盖上界与模式寻求

**（一）闭式解：RL 是软最优重加权。** 先看无熵项的简化目标
$$\max_{\pi}\ \mathbb{E}_{y\sim\pi}[r(x,y)]-\beta\,\mathrm{KL}(\pi\|\pi_{\text{ref}}).$$
用拉格朗日乘子处理归一化约束 $\sum_y\pi(y)=1$，对 $\pi(y)$ 求导得
$$r(x,y)-\beta\Bigl(\log\frac{\pi(y)}{\pi_{\text{ref}}(y)}+1\Bigr)+\lambda=0,$$
解得
$$\pi^*(y\mid x)=\frac{1}{Z(x)}\,\pi_{\text{ref}}(y\mid x)\exp\!\left(\frac{r(x,y)}{\beta}\right),\qquad Z(x)=\sum_{y'}\pi_{\text{ref}}(y'\mid x)\exp\!\left(\frac{r(x,y')}{\beta}\right).$$
这就是 KL 正则 RL 的 Gibbs 形式：奖励只改变“相对权重”，不改变支持集。当 $\beta\to0^+$ 时，只要存在 $r=1$ 的 $y$ 且 $\pi_{\text{ref}}(y)>0$，$\pi^*$ 收敛到奖励 1 响应上的条件分布；当 $\beta$ 较大时，策略更接近参考策略。定义 $\Delta=R_{\max}-R_{\min}$，可以证明 $\beta$ 较小时 KL 的上界约为 $(e^{\Delta/\beta})$ 级别，因此实践中常将 KL 作为硬预算或裁剪。熵项加入后，目标函数为
$$\max_{\pi}\ \mathbb{E}_{\pi}[r]+\alpha\,\mathcal{H}(\pi)-\beta\,\mathrm{KL}(\pi\|\pi_{\text{ref}})
=\max_{\pi}\ \mathbb{E}_{\pi}\bigl[r+\beta\log\pi_{\text{ref}}-(\alpha+\beta)\log\pi\bigr].$$
同样的变分推导给出
$$\pi^*(y\mid x)=\frac{1}{Z(x)}\,\pi_{\text{ref}}(y\mid x)^{\frac{\beta}{\alpha+\beta}}\exp\!\left(\frac{r(x,y)}{\alpha+\beta}\right).$$
当 $\alpha>0$ 时，参考分布的指数 $\frac{\beta}{\alpha+\beta}<1$ 被平滑、奖励温度由 $\beta$ 升至 $\alpha+\beta$，低概率尾部相对被抬高，因此熵正则能够减缓坍缩，代价是更慢地集中到高奖励响应。

**（二）梯度与组相对更新。** 对 $J$ 求梯度（省略熵项），利用对数导数技巧：
$$\nabla_\theta J=\mathbb{E}_{x}\mathbb{E}_{y\sim\pi_\theta(\cdot\mid x)}\Bigl[\bigl(r(x,y)-\beta\log\tfrac{\pi_\theta(y\mid x)}{\pi_{\text{ref}}(y\mid x)}-b(x)\bigr)\nabla_\theta\log\pi_\theta(y\mid x)\Bigr],$$
其中 $b(x)$ 是任意只依赖 $x$ 的基线，不改变期望。GRPO 用同一提示的一组 $G$ 个采样奖励的均值与标准差构造相对优势 $\tilde A_i=(r_i-\bar r)/\mathrm{std}(r)$，去掉价值网络。注意两个结构性问题：其一，若组内奖励全同，优势全为 0，梯度消失；其二，标准化让“样本量小的组”产生较大的梯度方差，且当组内奖励差异来自虚假特征时，优势会把更新推向捷径。Dr. GRPO 等工作指出长度归一化与标准差归一化会引入偏置，建议做无偏修正（见 [策略梯度估计](unit:core.rl.theory.estimator)）。

**（三）pass@1 与 pass@k：何时分离。** 对固定策略、独立同分布采样，覆盖率 $C(k)=1-(1-p)^k$ 是总正确概率 $p$ 的单调递增函数；因此同一策略（同一采样温度与解码规则）下，pass@1 与 pass@k 必然同向变化。**pass@1 升而 pass@k 不升，只可能来自三类原因**：（a）$p$ 在比较的题目上并没有真正提高——例如 RL 在训练分布上提高 $p$，但在分布外题目上把一些原可解的模式压低了；（b）采样不再是独立同分布——RL 后策略熵降低、解码更确定，$k$ 次采样高度相关，或去重/温度/长度截断改变了有效样本数；（c）评测口径不同——例如 pass@1 报贪心解码，pass@k 报高温采样，或 $n,k$ 设置不一致。把 Gibbs 重加权看成“只移动概率质量”的理论时，要记住它给出的是**每个提示上的最优解**；真实 RL 用函数逼近与有限采样更新，可能把低概率正确模式“遗忘”，也会改变不同提示之间的分布。

这解释了 [Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?](source:rl-capacity-2025)（预印本 2025）的方法论价值：它用大 $k$ 的 pass@k 探测“基座已有的解”，发现 RLVR 显著提升 pass@1，但基座在足够采样下能追平甚至在一些设置中超过 RL 模型的覆盖率；这说明 RL 的收益中有很大一部分是重加权/elicitation，而非扩张支持集。引用该结论时必须同时对照采样温度、$k$ 与评测分布，否则 $p$ 与采样口径的变化会被误读成定律。

**（四）为什么 RLVR 可能是“隐形牵引绳”。** [The Invisible Leash](source:rlvr-invisible-leash-2025)（预印本 2025）认为 RLVR 的收益主要来自把基座已有的正确解重新加权，模型难以跳出基座分布去发现全新解法；其证据包括训练中基座覆盖率与 RL 收益的相关性、分布外性能下降等。理论上可用“支持集不变 + 有限 KL 预算”解释：任何有限的 KL 惩罚都限制了策略把概率分配到参考分布极低概率区域的能力。当参考模型根本没有某类正确解（$\pi_{\text{ref}}$ 在该区域趋近 0）时，$\pi^*$ 在该区域也趋近 0。这与 [绝对零](source:absolute-zero-2025) 等试图让模型自我提出新任务、扩展训练分布的工作形成对照：要突破牵引绳，必须改变数据/环境分布或引入外部新信息，而不是只调 RL 目标。

**（五）模式寻求与多样性保持。** KL($\pi\|\pi_{\text{ref}}$) 是**模式寻求**的：若 $\pi_{\text{ref}}$ 在某正确模式上有质量而 $\pi$ 把所有质量移走，KL 会惩罚；但更重要的是在多个同样高奖励的模式间，KL 正则 + 梯度更新会因随机种子、初始采样集中而把概率质量堆到少数模式上，形成“富者愈富”。比较两种 KL 方向：
$$\mathrm{KL}(\pi_\theta\|\pi_{\text{ref}})\ \text{（mass-covering 的反向？）}\quad\text{vs}\quad \mathrm{KL}(\pi_{\text{ref}}\|\pi_\theta).$$
对策略做模式寻求更新时，$\mathrm{KL}(\pi_\theta\|\pi_{\text{ref}})$ 允许 $\pi_\theta$ 忽略 $\pi_{\text{ref}}$ 的若干低奖模式；而 $\mathrm{KL}(\pi_{\text{ref}}\|\pi_\theta)$ 会惩罚“参考有质量而当前为 0”的区域，更接近覆盖式（mass-covering），可以保留多样性但会拖慢向高奖励模式的集中。实践中 [Diversity-Preserving RLVR via Information Projection](source:diversity-rlvr-2026)（预印本 2026）用信息投影/散度约束在奖励与多样性之间做权衡，[Homogenization Without Repetition](source:homogenization-2026)（预印本 2026）则指出即使输出文本不重复，模型仍可能在语义层同质化：评测多样性不能只看重复率，还要看语义聚类与熵。

**（六）奖励失配与虚假奖励的泛化代价。** 设真实目标为 $r^*$，训练奖励 $r=r^*+\delta$，其中 $\delta$ 是虚假成分（格式、长度、标签噪声）。把闭式解代入可得 $\pi^*\propto\pi_{\text{ref}}\exp((r^*+\delta)/\beta)$：策略会把 $\delta$ 的相关特征放大，在训练分布内收益为正，但在 $\delta$ 与 $r^*$ 不相关的测试分布上，$\delta$ 带来的概率质量变成纯损失。设训练分布中 $\mathbb{E}[\delta\mid r^*=1]=\mu>0$，测试分布中 $\mathbb{E}[\delta]=0$，则策略在测试集上的期望真实奖励相对最优偏离约 $O(\mu/\beta)$。这就是 [Spurious Rewards](source:spurious-rewards-2025)（预印本 2025）观察到即使在 RLVR 中用随机奖励或错误奖励也能提升某些数学基准的原因之一：提升来自与正确答案相关的训练集捷径/正则化效应，而不是奖励本身可靠。类似地，[Intuitor](source:intuitor-2025)（预印本 2025）展示不用外部验证器、仅用模型自身置信度（self-certainty）也能作为学习信号，提示“泛化”必须相对“信号来源是否可靠”来评估。

**（七）泛化误差的统计视角。** 对有限评测集 $\mathcal{D}_{\text{eval}}$，训练/测试差异至少有两个来源：一是采样误差，评测集大小 $n$ 带来的标准误 $\sqrt{\hat p(1-\hat p)/n}$；二是分布偏移，设训练与测试的共同支撑部与漂移部，模型在漂移部的表现无法由训练集上界约束。若把“能力”视为响应分布上的函数族 $\mathcal{F}$，均匀收敛给出泛化间隙上界 $O(\sqrt{\log|\mathcal{F}|/n})$，但 LLM 的假设空间与分布偏移都不满足经典条件，因此经验上应报告多分布、多采样、多次训练的方差与区间，而不是单一均值。

## 机制与算法：多样性保持、熵控制与能力迁移

**1. 诊断指标。** 研究 RL 泛化时应至少记录：pass@1、pass@k（$k$ 取多个量级，如 1/8/64/256）、输出熵 $\mathcal{H}(\pi_\theta(\cdot\mid x))$ 与语义熵（按嵌入聚类）、响应间自 BLEU/编辑距离、策略对参考模型的 KL、训练奖励与真实奖励的分解、以及分布外任务集上的同口径指标。**只报告 pass@1 的训练曲线不足以支持“能力提升”结论。**

**2. 保多样性的目标与算法。** 常见手段包括：熵正则（$\alpha>0$）；KL 方向选择（覆盖式正则）；组内多样性奖励（对语义重复的样本降权）；数据侧扩大提示与解答的多样性（如 [Absolute Zero](source:absolute-zero-2025) 的自我提出任务、[One-Shot RLVR](source:one-shot-rlvr-2025) 展示单样本训练的信号依赖）；以及 [Diversity-Preserving RLVR via Information Projection](source:diversity-rlvr-2026) 式对 KL 约束做信息投影。算法上，信息投影步可写为
$$\pi_{t+1}=\arg\min_{\pi}\ \mathrm{KL}\bigl(\pi\,\|\,\pi_{\text{RL},t+1}\bigr)\quad\text{s.t.}\quad \mathrm{KL}\bigl(\pi\,\|\,\pi_{\text{ref}}\bigr)\le \epsilon,$$
它把奖励更新后的策略再“拉回”参考分布附近，以控制分布漂移；这类似 [约束 RL](unit:core.rl.theory.cmdp) 中的信任域思想，但约束对象是参考模型而非环境安全。

**多样性诊断与信息投影的伪代码：**

```python
def rl_diversity_audit(policy, ref_policy, prompts, k=64, temp=1.0):
    report = {}
    for x in prompts:
        samples = [policy.sample(x, temperature=temp) for _ in range(k)]
        correct = [verifier(x, y) for y in samples]
        report[x.id] = {
            "pass_at_1": mean(correct),
            "pass_at_k_est": 1 - mean([1 - mean(correct)] ** k),   # 独立性近似上界
            "entropy": token_entropy(policy, x),
            "kl_to_ref": mean([logprob(policy, x, y) - logprob(ref_policy, x, y) for y in samples]),
            "semantic_modes": count_semantic_clusters(samples),
        }
    return report

def info_projection_step(policy_rl, ref_policy, prompts, eps=0.05):
    # 以 KL(pi || pi_rl) 为目标、KL(pi || pi_ref) <= eps 为约束做一步投影
    return mirror_descent(policy_rl, ref_policy, prompts, kl_budget=eps)
```

**3. 能力迁移的判别设计。** 要区分“学会了推理方法”与“记住了训练题”，可采用：同分布新题（随机划分的未见题）、模板扰动（改变数字/变量/语言）、跨任务迁移（数学训练→代码/逻辑）、长度外推（更长思维链）、以及对抗分布（加入无关干扰）。若某 RL 配方在模板扰动或跨任务上收益接近零，而在同分布新题上显著提升，则更可能是分布内重加权而非通用能力扩展。对应到 [能力上限与开放问题](unit:core.rl.theory.open)，应当把“支持集是否扩张”作为可证伪命题，而不是先验假设。

**4. 奖励设计与验证。** 为避免虚假奖励，可做奖励消融：随机奖励、打乱标签奖励、仅长度奖励、去掉格式奖励等；观察性能是否仍提升。若随机奖励也带来增益，必须进一步检查增益是否来自优化正则化、训练数据暴露的记忆或评测污染。参考 [奖励失配与优化边界](unit:core.rl.theory.mismatch) 中的 reward hacking 定义。

## 示例：手算 pass@1/pass@k 分离与熵坍缩

**例 1：pass@1 升而 pass@k 降的算术条件。** 若采样独立同分布，$k$ 次采样覆盖率只取决于合计正确概率 $p$。设比较分布上有两组题：

- 题组 A（训练分布内）：基座 $p=0.2$，RL 后 $p'=0.5$。基座 $\text{pass@}10=1-0.8^{10}=0.893$，RL 后 $1-0.5^{10}=0.9990$，两者都升。
- 题组 B（分布外，原可解模式被抑制）：基座正确解 $A=0.05$、$B=0.30$，错误 $0.65$，则 $p=0.35$；RL 后 $A=0.45$、$B=0.001$、错误 $0.549$，$p'=0.451$，仍升；若 $B$ 被压到 $0$、$A=0.20$、错误 $0.80$，则 $p'=0.20<p$，$\text{pass@}1$ 从 $0.35$ 降到 $0.20$，$\text{pass@}10$ 从 $1-0.65^{10}=0.987$ 降到 $1-0.8^{10}=0.893$，两者都降。
- 因此，**在同一个分布内，不可能出现“合计正确概率上升、pass@k 却下降”**。文献中报告的“pass@1 升、pass@k 不升/下降”必然混入了口径变化：基座与 RL 的采样温度或去重不同、pass@1 使用贪心而 pass@k 使用采样、或者在不同题目子集上汇总。研究设计上，应固定解码配置、同时报告多 $k$ 与分布外分层结果，才能把 elicitation 与能力扩张分开。

**例 2：KL 正则下的熵收缩。** 简化二响应情形，$r=(1,0)$，$\pi_{\text{ref}}=(0.5,0.5)$，$\beta=1$。则 $Z=0.5e+0.5=1.859$，$\pi^*=(0.5e/1.859,\,0.5/1.859)=(0.731,0.269)$，熵 $\mathcal{H}=-(0.731\ln0.731+0.269\ln0.269)\approx0.583$，低于参考熵 $\ln2=0.693$。KL 为 $0.731\ln(0.731/0.5)+0.269\ln(0.269/0.5)\approx0.731\times0.380-0.269\times0.620\approx0.111$。当 $\beta=0.2$ 时，$e^{5}=148.4$，$\pi^*\approx(0.9933,0.0067)$，熵降到约 $0.036$，KL 约 $2.72$。可见较小的 $\beta$ 会以 KL 为代价迅速把多样性压到少数响应上。

**例 3：虚假奖励的泛化账本。** 训练集中 80% 的正确答案以“<answer> 标签包裹”呈现，而错误答案从不带标签；验证器若对标签给分，等价于 $r=r^*+0.5\cdot\mathbb{1}[\text{标签}]$。RL 后策略学会先输出标签；在同分布测试中标签仍与正确率高相关，准确率上升；但在标签随机化的测试集中，标签不再指示正确性，策略却仍优先输出带标签的错误模式。若 30% 的测试题因此被带偏，测试集上真实准确率可下降约 0.3 倍标签依赖率——这提醒我们“奖励消融 + 标签打乱”测试应成为流程的固定项。

## 对比、变体与权衡

| 视角 / 方法 | 核心假设 | 对“能力扩展”的预测 | 主要代价 / 风险 | 关键诊断 |
|---|---|---|---|---|
| KL 正则 RLVR（标准 GRPO/DAPO） | 基座支持集足够 | 多为重加权；分布外可能退化 | 熵坍缩、同质化、奖励黑客 | pass@1 与 pass@k、熵、KL |
| 熵/多样性正则 | 多样性促进探索 | 可能减缓坍缩、保留多种解法 | 收敛慢、奖励上限降低 | 语义熵、覆盖率、训练奖励 |
| 信息投影 / 覆盖式 KL | 约束分布漂移 | 保多样性，仍需支持集内有解 | 约束强度难调、计算开销 | KL 预算、分布外表现 |
| 自奖励（Intuitor 类） | 模型内部置信度可靠 | 信号来自模型自身，泛化依赖校准 | 可能强化错误自信 | 与外部验证器一致性 |
| 自我提出任务（Absolute Zero） | 可自生成新题并验证 | 可扩展训练分布 | 任务空间受限、验证器成本 | 新题多样性、真实提升 |
| 更大 $k$ 的基座采样 | 支持集覆盖 | 基座即可达到高覆盖 | 推理成本高 | 覆盖率—成本曲线 |

**能力扩展的判定标准**：若 RL 后模型在 $k$ 很大时覆盖率显著超过同基座、且在提示扰动/跨任务上保持优势，则可谈论能力扩展；若仅在 $k$ 小（如 $k=1$）时超过基座，而在大 $k$ 时被基座追平，则更符合 elicitation。**边界**：即使大 $k$ 追平，RL 仍可通过降低达到同等准确率所需的 $k$ 带来巨大经济价值——这属于 inference efficiency 收益，不应被贬为“只是重加权”，也不应被夸为“能力扩展”。

## 误区、反例与局限

- **“pass@1 提升 = 模型更强”**：pass@1 提升可能仅来自把概率集中到基座已有的正确答案上；必须报告 pass@k、多温度与分布外测试。
- **“大 $k$ 下基座追平，所以 RL 无用”**：错误的反向推论。RL 让 $k=1$ 更好，降低了推理成本；价值取决于部署预算。
- **把相关性当因果**：基座 pass@k 高的题 RL 收益也高，可能只是这些题本身容易；需要控制题目难度（分层或配对）与训练数据重叠。
- **忽视“同质化不等于重复”**：[Homogenization Without Repetition](source:homogenization-2026) 显示去重文本后语义仍高度一致；只测重复率会漏判多样性损失。
- **把随机奖励提升当作“RLVR 万能”**：虚假奖励提升依赖训练集捷径与正则化效应，无法迁移到奖励独立于标签的分布。
- **忽略长度与格式混杂**：奖励若含格式分、长度惩罚或 stop token 偏差，策略会优先满足这些易学成分；必须做奖励消融。
- **把 pass@k 跨模型直接比较**：不同模型的采样温度、top-p、最大长度与去重规则不同；覆盖率估计也依赖 $n$ 与估计量（无偏 vs 朴素频率）。
- **理论与实践的鸿沟**：闭式解假设无限采样与精确 KL，真实训练用有限 batch、裁剪与异步采样；上述推导用于建立机制直觉与可证伪预测，不应当作定量定理使用。

## 前沿与开放问题

2025–2026 年，围绕 RLVR 泛化与能力边界的研究快速积累：[RL 能力上限](source:rl-capacity-2025) 提出用 pass@k 检验能力扩展，[不可见牵引绳](source:rlvr-invisible-leash-2025) 论证 RLVR 难以逃出基座分布，[Spurious Rewards](source:spurious-rewards-2025) 与 [Intuitor](source:intuitor-2025) 分别从奖励可靠性与自奖励角度挑战“必须有可验证外部奖励”的假设，[Diversity-Preserving RLVR](source:diversity-rlvr-2026) 与 [Homogenization Without Repetition](source:homogenization-2026) 从目标和度量两侧处理多样性。开放问题包括：

1. **支持集扩张的判据与理论**：什么条件下（数据、任务提出、工具反馈、多轮环境）RL 能把策略推到参考分布之外？能否给出可计算的、可证伪的判据？
2. **RL 泛化的定量定律**：训练分布内收益与分布外衰减之间是否存在可拟合的关系？是否像 scaling law 一样可外推？
3. **多样性—准确性 Pareto 前沿**：给定 KL 预算，最优策略能同时达到多高的 pass@1 与覆盖率？信息投影是否是 Pareto 最优？
4. **奖励可靠性与泛化的函数关系**：验证器噪声、虚假奖励比例与泛化衰减之间是否有闭式或半经验规律？
5. **长时程与多轮 RL 的泛化**：当奖励来自环境而非规则验证器，能力边界与多样性机制是否仍适用？工具使用与搜索是否会扩张支持集？
6. **评测方法论**：如何在有限评测集与污染风险下，可靠估计 pass@k、语义熵与分布外性能？这需要与 [评估统计](topic:ev.eval.stats) 和 [研究可复现性](topic:ev.res.repro) 协同。

## 自测与面试追问

**问 1：从 KL 正则目标推导最优策略，并说明为什么 RLVR 很难创造基座没有的解。**
答：目标 $\max_\pi \mathbb{E}_\pi[r]-\beta\mathrm{KL}(\pi\|\pi_{\text{ref}})$ 的解是 $\pi^*(y)=\pi_{\text{ref}}(y)\exp(r(y)/\beta)/Z$。最优策略在每个响应上的概率都与参考策略成正比；如果参考策略中某响应概率为 0（或极低），该响应在最优策略中仍为 0（或极低），因此有限 KL 预算下 RL 只能重新分配已有支持集内的概率质量，难以凭空产生全新解法。

**问 2：pass@1 上升而 pass@k 下降，可能由哪些机制造成？如何验证？**
答：在固定策略、独立同分布采样下，pass@k 是合计正确概率 $p$ 的单调函数，因此不能与 pass@1 反向变化。分离只能来自三类原因：分布外题目上 $p$ 下降（原可解模式被抑制/遗忘）、采样不再 i.i.d.（温度、去重、长度截断使样本相关，或解码更确定）、评测口径不同（贪心 vs 采样、$n,k$ 不一致）。验证时应固定解码配置，扫描多个 $k$，按分布内/外分层报告覆盖率，并记录熵与语义多样性。

**问 3：为什么随机奖励或错误奖励有时也能提升数学基准？研究者应如何排除？**
答：训练集中捷径特征（格式、长度、答案分布）与正确性相关，RL 会放大这些特征；此外优化本身可能起到正则化或课程作用。排除方法：奖励消融（随机、打乱、仅长度）、控制标签分布、构造虚假特征独立/反相关的测试集、检查训练-测试重叠与污染、以及做跨分布迁移测试。

**问 4：如何设计一个实验来区分“能力扩展”与“elicitation”？**
答：需要四组证据：同分布未见题上的 pass@1 与 pass@k；基座与 RL 模型的大 $k$ 覆盖率比较；模板扰动/跨任务/长度外推的分布外测试；训练数据与评测集重叠审计。若 RL 模型在提示扰动与跨任务上保持优势且大 $k$ 覆盖率超过基座，则更支持能力扩展；若只在小 $k$ 占优而大 $k$ 被追平，则更符合 elicitation。还要报告采样配置与统计区间。

**问 5：保多样性正则如何影响最优解？有没有代价？**
答：加入熵正则 $\alpha\mathcal{H}(\pi)$ 或覆盖式 KL 会抬高对参考分布尾部的权重，避免策略把全部质量集中到单一高奖模式；代价是最优解偏离纯奖励最大化，训练奖励上限可能降低、收敛变慢，且 $\alpha$ 或约束半径需要按任务调节。若多样性约束过强，会限制策略向高奖励模式集中的速度；可在验证集上按“准确性—覆盖率 Pareto”选参。

## 参考资料与覆盖检查

- [Does RL Really Incentivize Reasoning Capacity Beyond the Base Model?](source:rl-capacity-2025)（预印本 2025）：pass@k 视角下的能力上限检验。
- [The Invisible Leash](source:rlvr-invisible-leash-2025)（预印本 2025）：RLVR 的原分布约束与分布外边界。
- [Spurious Rewards](source:spurious-rewards-2025)（预印本 2025）：虚假/随机奖励的收益与机制。
- [Intuitor](source:intuitor-2025)（预印本 2025）：无外部奖励的自奖励学习。
- [Diversity-Preserving RLVR via Information Projection](source:diversity-rlvr-2026)（预印本 2026）：信息投影约束下的多样性保持。
- [Homogenization Without Repetition](source:homogenization-2026)（预印本 2026）：语义同质化度量与机理。
- [DeepSeek-R1](source:deepseek-r1-2025)（预印本 2025）：大规模 RLVR 配方与现象。
- [Absolute Zero](source:absolute-zero-2025)（预印本 2025）：自我提出任务扩展训练分布。
- [One-Shot RLVR](source:one-shot-rlvr-2025)（预印本 2025）：极少样本下 RLVR 的行为。

本单元覆盖：KL 正则闭式解与支持集论证、GRPO 梯度结构、pass@1/pass@k 分离机制、模式寻求与信息投影、奖励失配泛化账本、泛化误差的统计视角、三个手算示例、六类方法对比、能力扩展判别标准与失效边界，以及六个前沿问题。关联主题：[RL 理论](topic:core.rl.theory)、[RLVR](topic:core.rl.rlvr)、[奖励失配](unit:core.rl.theory.mismatch)、[评估统计](topic:ev.eval.stats)。
