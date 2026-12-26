---
uid: core.pretrain.mixture.attribution
kind: unit
title: 数据归因、影响函数与配比反事实
description: 从影响函数、TracIn、Datamodels 与混合规律出发，推导训练样本与配比对预测和损失的贡献估计，并界定其在 LLM 中的近似条件、成本与失效边界。
order: 5
reviewed: "2026-12-26"
status: published
---

## 问题动机与学习目标

[领域权重与混合规律](unit:core.pretrain.mixture.weights)回答的是“某组配比在验证集上平均损失是多少”，却回答不了研究中最常见的一类因果问题：验证集上某个能力的提升，究竟来自哪一批文档、哪个领域或哪种数据来源？如果配比从 20% 代码调高到 35% 后数学分数上涨，涨幅里有多少是代码带来的迁移，有多少只是总 token 数、重复度或随机种子变化？在预训练中，这类问题无法用“删掉一个领域重训一次”逐项回答：模型规模下单次训练成本高，而且组合空间随领域数量指数增长。数据归因（data attribution）就是为样本、批次与领域估计这种反事实贡献的一套方法，它把“数据影响模型”的直觉变成可计算、可检验、带误差条的估计量。

学完本单元，应能：

- 用影响函数推导“去掉一个训练样本后损失变化”的一阶近似，写出经验 Fisher 矩阵与阻尼条件；
- 区分影响函数、TracIn、Datamodels、混合规律拟合与直接重训反事实五类工具，说明各自估计的目标、数据假设与成本；
- 判断影响估计在非凸深层网络、长序列与大规模语料上的失效条件（Hessian 奇异、近似局部性、领域共线与分布漂移）；
- 设计数据归因实验：如何留出探针集、如何报告置信区间、如何避免把相关性误读为因果。

前置知识是 [数据选择与重要性重采样](unit:core.pretrain.mixture.selection) 与基础统计推断；若对 Scaling 预测感兴趣，可对照 [数据混合规律与退火调度](unit:core.pretrain.mixture.annealing)。本单元的定位是：它不替代受控训练实验，而是帮助研究者在昂贵的确认性实验之前，用低成本估计缩小候选假设集合。

## 定义、符号与假设

设训练集为 $D=\{z_i\}_{i=1}^{n}$，其中每个样本 $z_i=(x_i,y_i)$，模型参数 $\theta\in\mathbb{R}^{p}$ 通过最小化经验风险得到：

$$\hat{\theta}=\arg\min_{\theta}\ \hat{L}(D;\theta)=\arg\min_{\theta}\ \frac{1}{n}\sum_{i=1}^{n}\ell(z_i;\theta)+\frac{\lambda}{2}\lVert\theta\rVert^{2}.$$

给定测试点 $z_{\text{test}}$，数据归因的目标是估计删除样本 $i$ 后测试损失的变化 $\Delta_i(z_{\text{test}})=\ell(z_{\text{test}};\hat{\theta}_{-i})-\ell(z_{\text{test}};\hat{\theta})$。这里 $\hat{\theta}_{-i}$ 是在去掉 $z_i$ 的数据上重新训练得到的参数。直接计算需要 $n$ 次重训；对于十亿级参数、万亿级 token 的预训练模型，这不可行。

需要明确的假设有三层。第一，**局部二次近似假设**：在 $\hat{\theta}$ 附近，经验风险可展开为二次型，参数更新很小。第二，**可微与凸化假设**：损失对参数二阶可微，且 $\hat{L}$ 在 $\hat{\theta}$ 处正定（加 $\lambda$ 正则后通常成立）。第三，**样本可交换假设**：删除单个样本只通过目标函数变化影响参数，不改变数据分布的其他部分。LLM 预训练显然不满足严格的局部性，因此后文所有估计都应被理解为“一阶局部代理”，需要抽样重训或领域级实验做外部验证。

记目标函数的梯度 $g(z)=\nabla_\theta \ell(z;\hat{\theta})$，Hessian $H=\nabla^2_\theta \hat{L}(D;\hat{\theta})\in\mathbb{R}^{p\times p}$。在深度学习中 $p$ 可达 $10^{11}$，精确的 Hessian 无法存储，这是算法设计的核心约束。

## 推导：影响函数、TracIn 与 Datamodels

**（一）影响函数。** 删除样本 $i$ 等价于对样本 $i$ 施加权重扰动 $\epsilon=1/n$。令 $\hat{\theta}_\epsilon=\arg\min_\theta \hat{L}(D;\theta)-\epsilon\,\ell(z_i;\theta)$。由一阶最优条件 $\nabla\hat{L}(D;\hat{\theta}_\epsilon)-\epsilon\nabla\ell(z_i;\hat{\theta}_\epsilon)=0$，对 $\epsilon$ 在 $0$ 处求导：

$$\frac{d\hat{\theta}_\epsilon}{d\epsilon}\Big|_{\epsilon=0}=-H^{-1}\nabla\ell(z_i;\hat{\theta}).$$

于是测试损失的导数为

$$\frac{d}{d\epsilon}\ell(z_{\text{test}};\hat{\theta}_\epsilon)\Big|_{\epsilon=0}=-\nabla\ell(z_{\text{test}};\hat{\theta})^{\top} H^{-1}\nabla\ell(z_i;\hat{\theta}).$$

取 $\epsilon=1/n$，得到 **influence function** 的经验形式：

$$\mathcal{I}(z_i,z_{\text{test}})=-\frac{1}{n}\,\nabla\ell(z_{\text{test}};\hat{\theta})^{\top} H^{-1}\nabla\ell(z_i;\hat{\theta}).$$

该式由 [Understanding Black-box Predictions via Influence Functions](source:influence-functions-2017)（ICML 2017，同行评议）提出。直观上，影响是两个梯度在 $H^{-1}$ 度量下的内积：与测试样本梯度同向、且位于损失平坦方向（Hessian 小特征值方向）的训练样本影响大；位于陡峭方向（$H$ 特征值大）的样本影响被缩小。符号可正可负：去掉一个“有害”样本会让测试损失下降。实际使用阻尼 $H+\mu I$（$\mu>0$）保证数值稳定。

**（二）TracIn 与训练轨迹。** 影响函数的“最终参数处线性化”对深度学习并不稳健。TracIn 用整条训练轨迹上的梯度内积替代：

$$\text{TracIn}(z_i,z_{\text{test}})=\sum_{t}\eta_t\,\nabla\ell(z_{\text{test}};\theta_t)^{\top}\nabla\ell(z_i;\theta_t),$$

其中 $\theta_t$ 是第 $t$ 步参数，$\eta_t$ 是学习率。当只保留一个检查点时，TracIn 退化为简单的梯度内积（first-order TracIn），无需 Hessian 逆，但只能解释“沿路径的相似性”，不保证与删除反事实一致。

**（三）Datamodels。** 另一条路线是把每个训练样本是否被包含写成二元指示向量 $s\in\{0,1\}^n$，把测试点损失 $\ell(z_{\text{test}};\theta_s)$ 当作 $s$ 的函数。Datamodels 用大量子集训练拟合一个线性代理：

$$\hat{\ell}(z_{\text{test}};s)=\beta_0(z_{\text{test}})+\sum_{i=1}^{n}\beta_i(z_{\text{test}})\,s_i,$$

其中 $\beta_i$ 可解释为“加入样本 $i$ 的平均边际效应”。其数据需求是成百上千次子集训练，成本远高于影响函数，但估计的是真实的“包含/不包含”反事实。原始工作 [Datamodels: Predicting Predictions from Training Data](source:datamodels-2022)（ICML 2022，同行评议）在 CIFAR-10 等中小规模数据上验证了该方法；直接迁移到 LLM 预训练不现实，但“用小型代理实验学习归因”的思想是可用的。

**（四）配比反事实与混合规律。** 当分析单位是“领域/数据源”而非单样本时，设领域向量 $r=(r_1,\dots,r_K)$（第 $k$ 域占比），验证损失记为 $L(r)$。Data Mixing Laws 提出的拟合形式（详见 [Data Mixing Laws](source:mixing-laws-2024)，预印本 2024）把损失拆成各域指数项之和：

$$L(r)=\sum_{k=1}^{K}\left(c_k + a_k\, e^{b_k r_k}\right),$$

其中 $c_k,a_k,b_k$ 用少量小规模配比实验拟合；在质量近似下，也可以对单域损失做对数线性近似 $\log L_k(r)\approx \log c_k + a_k r_k$。有了拟合的 $L(r)$，就可以做**配比反事实**：在不重训大模型的前提下估计把代码占比从 $r_k$ 改成 $r'_k$ 后验证损失的预测变化，并以理解为“代理模型外推”，而不是真实因果效应。DoReMi 的 excess loss 权重更新，以及 [RegMix](source:regmix-2024) 用轻量代理模型 + 回归预测最优配比，都属于这一层。

**（五）从样本影响到领域影响。** 领域级影响可以写成样本影响的聚合，但聚合时要注意三种依赖：领域内部的冗余与重复（见 [去重](topic:core.pretrain.dedup)）、跨领域语义重叠、以及验证集本身与训练集的泄漏。一个实用的诊断是把样本影响按领域求和并与混合规律的边际效应交叉对照；若两者符号不一致，提示样本级近似或领域拟合至少有一个不成立。

## 算法、估计器与复杂度

**Hessian 逆向量积（HVP）是影响函数的核心计算。** 计算 $\mathcal{I}$ 只需 $v=H^{-1}\nabla\ell(z_i;\hat{\theta})$，而不是显式求逆。常用方法：

- **共轭梯度（CG）**：在无阻尼 $H$ 上解 $Hv=g$，通常 $20$–$50$ 次迭代；不保证正定，需加阻尼。
- **LiSSA**：用截断的 Neumann 级数展开 $H^{-1}g\approx \sum_{j=0}^{J}\gamma (I-\gamma H)^j g$，每次迭代需一次 HVP。深度网络中用高斯–牛顿乘子 $G$ 代替 $H$，更稳定。
- **Hessian 对角/块近似**：只保留对角或按层的块，速度快但精度差，适合粗筛。

**复杂度对比**：单样本影响函数的计算约为 $O(J\cdot\text{cost(HVP)})$，若只算 $m$ 个测试点与 $n$ 个训练样本两两影响，则是 $O(n\cdot m\cdot J)$ 量级的 HVP，预训练规模下不可全量执行；TracIn 成本是 $O(T)$ 次前向/反向（$T$ 为检查点数）加梯度内积；Datamodels 需要 $O(S)$ 次完整训练，$S$ 常为 $10^3$ 量级；混合规律拟合需要 $O(E)$ 组小规模训练，$E$ 通常为数十到数百。

**用于 LLM 的现代做法。** 直接对十亿参数模型做精确归因不现实，[Studying Large Language Model Generalization with Influence Functions](source:llm-influence-2023)（预印本 2023）在数百亿参数级模型上采用分层策略：用随机投影与查询集采样近似，只在选定层与 token 位置计算 HVP（如 EK-FAC 近似），并结合分布式系统。工程上常见三层漏斗：

1. **第一层（低成本）**：梯度相似度/嵌入近邻检索，筛出候选样本集合；
2. **第二层（中成本）**：对候选集做 EK-FAC 或 LiSSA 近似影响估计，得到带噪的影响排名；
3. **第三层（确认）**：只对少量领域假设做受控重训实验或混合规律拟合，验证方向与量级。

伪代码如下：

```python
def influence_estimate(model, train_batches, test_batch, damping=1e-2, steps=30):
    g_test = grad_loss(model, test_batch)              # 测试点梯度
    v = solve_cg(lambda u: hvp(model, u) + damping * u, g_test, steps)
    scores = {}
    for batch in train_batches:
        for x, y in batch:
            g_i = grad_loss(model, (x, y))             # 单样本梯度
            scores[x.id] = -g_i.dot(v) / len(dataset)  # 一阶影响近似
    return scores
```

如果涉及领域级反事实，则把逐样本得分按领域聚合，再用混合规律拟合的外推结果做一致性检查。

## 手算示例

**例 1：一维线性回归的精确影响。** 设 $f(x)=ax+b$，平方损失，仅看参数 $a$，数据点为 $x_1=1,y_1=2$，$x_2=2,y_2=3$，加正则 $\lambda=0.1$。则 $\hat{a}\approx\frac{\sum x_i y_i}{\sum x_i^2+\lambda}=\frac{8}{5.1}\approx1.569$，Hessian 标量 $H\approx5.1$。测试点 $x_t=3,y_t=5$，其梯度 $g_t=2(x_t\hat{a}-y_t)x_t=2(4.707-5)\times3\approx-1.758$。样本 1 的梯度 $g_1=2(x_1\hat{a}-y_1)x_1=2(1.569-2)\approx-0.862$。于是影响 $\mathcal{I}_1=-\frac{1}{2}\cdot\frac{(-1.758)(-0.862)}{5.1}\approx-0.149$。说明加入样本 1 让测试损失下降约 0.149；去掉它测试损失上升。样本 2 的梯度 $g_2=2(2\hat{a}-3)\times2=2(0.138)\times2=0.552$，影响 $\mathcal{I}_2\approx -0.5\times(-1.758)(0.552)/5.1\approx0.095$，为正：加入样本 2 反而抬高了测试损失。这个反直觉结果正体现了影响函数并非“越相似越正”，而是梯度内积的符号问题。

**例 2：配比反事实的算术。** 假设三领域（代码、网页、数学）拟合得到 $L(r)=c+a_1 e^{b_1 r_1}+a_2 e^{b_2 r_2}+a_3 e^{b_3 r_3}$，简化为一阶导数近似：代码占比每提升 1 个百分点，验证损失下降约 $0.002$；当前 $r_1=0.20$，若调到 $r'_1=0.30$，按对数线性预测 $\Delta L\approx -0.002\times10=-0.02$。映射到具体基准时，需要再用基线的换算关系（如 BPB 与准确率）转换，且应报告外推区间，不要把 $-0.02$ 当作点估计承诺。

**例 3：为什么单样本影响不能相加成领域影响。** 若领域内有 100 个样本，每个单独影响为 $-0.001$，简单相加得到 $-0.1$；但由于样本高度冗余，同时删除全部样本的真实影响可能只有 $-0.02$。冗余使“单独影响之和”成为上界或下界不确定，必须用留一领域/分组实验或 datamodels 思路校准。

## 变体、比较与权衡

| 方法 | 估计目标 | 需要重训 | 主要假设 | 适用粒度 | 典型成本 |
|---|---|---|---|---|---|
| 影响函数 | 删除/扰动的局部效应 | 否 | 局部二次、可微 | 单样本 | 中（HVP×样本数） |
| TracIn | 训练轨迹上的贡献 | 否 | 沿轨迹线性化 | 单样本/检查点 | 低–中 |
| Datamodels | 包含/不包含的平均效应 | 是（子集训练） | 线性代理 | 单样本 | 高 |
| 混合规律拟合 | 配比→验证损失 | 少量小规模训练 | 函数形式正确 | 领域 | 中 |
| DoReMi/RegMix | 优化配比 | 是（代理模型） | 代理可迁移 | 领域 | 中–高 |
| 留一领域重训 | 真实反事实 | 是 | 无（但变量多） | 领域 | 很高 |

**影响函数 vs TracIn**：前者在最终参数处做二阶校正，更接近删除效应但依赖 Hessian 近似质量；后者只用梯度内积，成本低但容易把“常见梯度方向”误认为重要样本。**影响函数 vs Datamodels**：Datamodels 无需凸性、估计的是真实包含效应，但训练次数随样本数增长；影响函数单次计算即可给出所有样本的影响，但越偏离局部性失效越严重。**样本级 vs 领域级**：研究结论通常以领域/配比为单位，单样本归因适合诊断异常数据与泄漏，不能直接当作领域因果效应。

对 LLM 研究，推荐的组合是：“小模型上的 datamodels/留一领域实验校准 → 大模型上的影响函数或 TracIn 做诊断筛选 → 混合规律做外推预测 → 最终由一次中等规模确认实验定论”。这也与 [混合规律与配比优化](topic:core.pretrain.mixture) 的整体方法论一致。

## 误区、反例与失效边界

- **把一阶影响当作精确反事实。** 影响函数是删除效应的二阶近似，当被删样本与模型参数强耦合（例如重复样本、长尾知识）时误差很大；在深层网络中，有限差分验证只能说明局部一致性，不能保证跨分布。
- **忽略 Hessian 病态与数值不稳定。** 预训练损失面的曲率跨多个数量级，$H^{-1}$ 会放大噪声方向。必须使用阻尼、随机投影或结构化近似（EK-FAC），并检查共轭梯度残差。
- **把梯度相似误读为“数据重要”。** 梯度内积高的样本可能是格式模板或高频套话，而非承载知识；TracIn 得分容易受 token 长度、标签分布影响，需要按长度/领域分层。
- **领域共线性导致配比归因不可识别。** 若代码与数学在语料中高度共现，混合规律的拟合会给出不稳定的系数，外推到未观测配比时误差会放大；要用因子设计或正交化采样缓解。
- **泄漏与评估污染。** 测试集样本出现在训练语料中时，影响函数会给出异常高的正向影响；归因分析必须先做污染检测（见 [去重](topic:core.pretrain.dedup) 与 [评估科学](topic:ev.res.repro)）。
- **把归因结论当成因果结论。** 影响函数是观测到模型对数据的敏感度，不等于“改变数据生成过程会带来同样变化”；要区分“训练集内的贡献”与“分布外泛化”。
- **忽略算力与 token 预算变化。** 删除数据会改变有效训练 token 数、优化器步数与学习率日程；归一化方式不同，删除效应的符号都可能变化。

## 前沿与开放问题

2023 年以来，LLM 数据归因从“能否算”转向“算得准不准、能否指导数据决策”。预印本 [Studying Large Language Model Generalization with Influence Functions](source:llm-influence-2023) 把影响函数扩展到百亿级参数并揭示长尾记忆与泛化模式；[Data Mixing Laws](source:mixing-laws-2024) 与 [RegMix](source:regmix-2024) 将配比预测形式化，[data-mixing-survey-2026](source:data-mixing-survey-2026) 系统整理了 2024–2026 的配比方法谱系。开放问题包括：

1. **非凸条件下的归因理论**：影响函数在多大扰动范围内仍能预测真实的删除效应？是否有可检验的误差界？
2. **规模化归因的成本**：能否在不做 $O(n)$ 次 HVP 的前提下，用随机特征、数据草图或学习型代理一次性预测数据影响？
3. **领域级反事实的可识别性**：在领域共线、质量与多样性耦合的现实语料中，哪些配比反事实是可识别的？如何设计最少实验数？
4. **归因与数据价值的因果桥接**：如何把“对某基准的贡献”转换成“对目标能力的贡献”，避免只优化可测基准？
5. **责任与合规**：数据归因能否用于版权溯源、退出权（right to be forgotten）与污染审计？法律与技术要求差距仍大。

这些问题都需要与 [评估统计](topic:ev.eval.stats) 中的不确定性报告、[混合规律](unit:core.pretrain.mixture.weights) 的外推边界一起思考。

## 自测与面试追问

**问 1：影响函数为什么需要 Hessian 逆？只用梯度内积会怎样？**
答：一阶最优条件的变化量由 $H^{-1}\nabla\ell(z_i)$ 决定；忽略 $H^{-1}$ 相当于假设各方向曲率相同。若某方向曲率很大，实际参数移动小，但梯度内积会高估影响；若曲率很小（平坦方向），会低估。在 LLM 中曲率各向异性极强，Hessian 逆是影响函数与 TracIn 的本质差别。

**问 2：Datamodels 和影响函数的核心区别是什么？各自适合什么场景？**
答：Datamodels 需要多次子集训练，直接估计“包含/不包含”的平均效应，不依赖凸性与局部性，适合中小规模、需要真实反事实的场景；影响函数无需重训，通过 HVP 在最终参数处近似删除效应，适合大规模模型上的诊断筛选，但误差依赖局部近似质量。

**问 3：如果混合规律拟合显示提高代码比例能降验证损失，能否直接下结论说“代码提升了推理能力”？**
答：不能。第一，验证损失是平均指标，可能由格式/语言建模改善驱动；第二，拟合是函数形式外推，未观测配比区间的误差未知；第三，代码与数学/逻辑语料可能共线；第四，需要在下游基准与留出领域上做确认实验，并用不确定性区间报告效应量。

**问 4：在 70B 模型上做数据归因，你会怎么设计一个成本可接受的流程？**
答：先用嵌入近邻与梯度相似度做粗筛；再用 EK-FAC/LiSSA 阻尼近似做中等成本的影响估计；用 1–7B 小模型做 datamodels 或留一领域校准，并把小模型结论外推到大模型前检查尺度稳定性；最后只对少数领域假设做中等规模确认训练与混合规律拟合。

**问 5：影响函数估计出某些样本影响为负，是否意味着这些样本是“坏数据”？**
答：不一定。负影响表示在当前参数与测试点下，去掉它会降低测试损失；可能因为它与其他样本重复、已在别处被覆盖，或它与测试集存在分布冲突。需要结合重复检测、泛化评估与多测试点平均来判断。

## 参考资料与覆盖检查

- [Understanding Black-box Predictions via Influence Functions](source:influence-functions-2017)（ICML 2017，同行评议）：影响函数的经典推导与经验验证。
- [Datamodels: Predicting Predictions from Training Data](source:datamodels-2022)（ICML 2022，同行评议）：子集训练的线性代理归因。
- [Studying Large Language Model Generalization with Influence Functions](source:llm-influence-2023)（预印本 2023）：LLM 规模化影响函数实践。
- [Data Mixing Laws](source:mixing-laws-2024)（预印本 2024）：配比预测与反事实外推。
- [RegMix](source:regmix-2024)（预印本 2024）：用代理模型预测最优配比。
- [Data Mixing Survey 2026](source:data-mixing-survey-2026)（预印本 2026）：配比方法谱系与展望。

本单元覆盖：数据归因的定义与假设、影响函数/TracIn/Datamodels 的推导、HVP 估计器与复杂度、配比反事实手算示例、五类方法对比表、非凸与共线性等失效边界，以及 2024–2026 的前沿问题。关联主题：[数据选择、配比与课程](topic:core.pretrain.mixture)、[预训练评估与缩放](topic:ev.res.scaling)、[研究可复现性](topic:ev.res.repro)。
