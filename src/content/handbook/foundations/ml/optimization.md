---
uid: fnd.ml.optimization
kind: topic
title: 优化理论
description: 从梯度下降与随机梯度到 AdamW、二阶预条件与 LLM 优化器，系统解释收敛率、梯度噪声、非凸景观与大规模训练的取舍和证据边界。
reviewed: "2026-12-23"
status: published
---

## 为什么需要优化理论

几乎所有监督学习训练都可以写成一个经验风险最小化问题：

$$
\min_{\theta\in\mathbb{R}^d}\ \hat R_n(\theta)=\frac1n\sum_{i=1}^n \ell\bigl(f_\theta(x_i),\,y_i\bigr).
$$

模型结构决定 $f_\theta$，数据决定损失曲面，而优化算法决定“从哪个初值、沿什么方向、用多大的步、在多长时间内”抵达哪个解。表面上看，调库里的 AdamW、余弦学习率和批量大小就够了；但一旦训练变慢、发散、对超参敏感，或换了规模与精度就失效，只有理解**光滑性、凸性、条件数、梯度方差、曲率近似和参数化**，才能判断问题出在目标函数、噪声、预条件还是实现。

优化理论在本模块回答四类问题：

- **能多快到达驻点或极小点？** 在 $L$-光滑、凸、强凸假设下，梯度下降分别给出 $O(1/T)$、$O(1/T^2)$（加速后）与线性收敛率，步数与条件数 $\kappa=L/m$ 直接相关。
- **随机梯度带来了什么？** mini-batch 梯度是无偏估计，但带来 $O(1/B)$ 的方差；步长衰减、批量放大和梯度噪声尺度共同决定“固定计算量下能走多远”。
- **动量、自适应方法和二阶预条件各自在近似什么？** 动量平滑历史方向，Adam 按坐标历史二阶矩缩放，AdamW 解耦权重衰减；K-FAC、Shampoo、Adafactor、Lion、Muon 与 GaLore 则分别近似 Fisher、行/列曲率、低秩二阶矩或矩阵正交化。
- **非凸与大规模设定下哪些结论还成立？** 深度网络损失非凸，梯度下降在确定性设定下只保证梯度范数变小；随机噪声可能帮助逃离严格鞍点，但“平坦极小泛化更好”“噪声一定有益”等说法依赖参数化、批量与实验设置，必须标明条件与争议。

本模块是「数学与人工智能基础」中连接数学工具与训练实践的主干：它向下依赖微积分与线性代数，向上服务经典模型、深度学习训练、预训练优化与 Scaling Laws 分析。读完后，你应当能对一个训练方案说出它假设了什么、代价在哪里、何时会失效，而不是只记住优化器的名字。

## 问题地图：确定性、随机性与曲率

优化理论可以沿三个正交维度拆解，五个单元分别覆盖其中的不同组合：

1. **目标性质**：凸与强凸给出全局收敛保证；非凸只给出驻点或二阶驻点，需要额外讨论鞍点、局部极小与退化平坦区域。
2. **信息来源**：全梯度、mini-batch 随机梯度、动量平滑后的梯度、对角/低秩/矩阵预条件后的更新，各自用不同统计量近似“最陡方向”。
3. **计算约束**：参数维度 $d$、批量大小 $B$、优化器状态内存、通信量、数值精度和并行拓扑，决定了理论上的迭代次数能否转化为墙钟时间。

<figure class="theory-figure">
<svg viewBox="0 0 760 210" role="img" aria-labelledby="opt-map-title opt-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="opt-map-title">优化理论的问题地图</title>
<desc id="opt-map-desc">从左到右依次为目标函数与梯度、确定性收敛率、随机方差与批量、自适应与预条件、非凸景观与隐式偏置、大规模资源约束，箭头表示逐步增加的现实复杂性。</desc>
<defs><marker id="om-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="55" width="118" height="72" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="73" y="82" text-anchor="middle">目标与梯度</text><text x="73" y="101" text-anchor="middle">光滑性 L · 曲率 m</text>
<rect x="158" y="55" width="118" height="72" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="217" y="82" text-anchor="middle">确定性收敛</text><text x="217" y="101" text-anchor="middle">GD · 加速 · 条件数</text>
<rect x="302" y="55" width="118" height="72" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="361" y="82" text-anchor="middle">随机方差</text><text x="361" y="101" text-anchor="middle">SGD · 批量 · 噪声</text>
<rect x="446" y="55" width="118" height="72" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="505" y="82" text-anchor="middle">自适应与预条件</text><text x="505" y="101" text-anchor="middle">动量 · AdamW · 二阶</text>
<rect x="590" y="55" width="150" height="72" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="665" y="82" text-anchor="middle">非凸与大规模</text><text x="665" y="101" text-anchor="middle">鞍点 · 隐式偏置 · 内存</text>
</g>
<g stroke="#586779" stroke-width="1.8" marker-end="url(#om-arrow)">
<line x1="134" y1="91" x2="154" y2="91"/><line x1="278" y1="91" x2="298" y2="91"/><line x1="422" y1="91" x2="442" y2="91"/><line x1="566" y1="91" x2="586" y2="91"/>
</g>
<text x="20" y="34" fill="#586779" font-family="sans-serif" font-size="12">理想化模型</text>
<text x="608" y="34" fill="#586779" font-family="sans-serif" font-size="12">真实训练约束</text>
<text x="20" y="176" fill="#586779" font-family="sans-serif" font-size="12">理论给出假设—速率—下界；工程决定在给定内存、通信与精度下选择哪种近似。</text>
</svg>
<figcaption>

图 1：优化理论的问题地图。五个单元沿“目标性质—信息估计—资源约束”展开，前者提供分析语言，后者检验假设何时不再成立。

</figcaption>
</figure>

## 知识树：五个单元如何分工

| 单元 | 核心问题 | 关键对象与结论 | 与相邻单元的分工 |
| --- | --- | --- | --- |
| [梯度下降、步长与收敛率](unit:fnd.ml.optimization.gd-convergence) | 确定性梯度法能多快收敛？ | $L$-光滑、$m$-强凸、条件数 $\kappa$；下降引理；$O(1/T)$、$O(1/T^2)$、$O(\rho^T)$；Nesterov 加速与一阶下界 | 建立全套确定性分析语言；随机方差留给下一个单元 |
| [随机梯度、方差与批量](unit:fnd.ml.optimization.sgd-variance) | 用带噪梯度替代全梯度，代价与收益是什么？ | 无偏性、噪声协方差 $\Sigma/B$、步长 $1/\sqrt t$ 与 $1/t$、临界批大小、线性缩放、噪声与泛化争论 | 聚焦“采样噪声与批量”；不重复 Adam 公式，也不承担泛化界证明 |
| [动量、自适应学习率与 Adam/AdamW](unit:fnd.ml.optimization.adaptive-methods) | 动量与逐坐标缩放如何工作？ | 指数滑动平均、重球与 Nesterov 动量、AdaGrad/RMSProp、Adam 偏差修正、AdamW 解耦权重衰减 | 聚焦算法与更新式推导；实践中的学习率调度配方归训练工程 |
| [非凸优化、鞍点与隐式偏置](unit:fnd.ml.optimization.nonconvex-landscape) | 非凸景观与参数化如何塑造解？ | 严格鞍点、退化临界点、噪声逃逸、平坦/尖锐极小争议、隐式偏置、懒惰训练 | 只保留优化层面的概念与争议；NTK 与泛化理论推导归深度学习理论 |
| [大规模优化器：二阶近似与 LLM 优化器](unit:fnd.ml.optimization.large-scale) | 无法构造 Hessian 时，怎样利用曲率与低秩结构？ | 拟牛顿/L-BFGS、Gauss-Newton、K-FAC、Shampoo、Adafactor、Lion、Muon、GaLore 的近似对象与代价 | 聚焦近似算法与证据边界；ZeRO/FSDP、流水并行等系统实现归系统工程 |

推荐阅读顺序是 **1 → 2 → 3 → 4 → 5**。前提是至少熟悉多元微积分的梯度、Hessian 与二阶泰勒展开，以及线性代数的特征值、正定性、条件数和 Frobenius 范数。若只关心 LLM 训练，可先读 1、2、3，再跳到 5；准备做理论或研究时，应在 4 与 [深度学习理论](topic:fnd.dl.theory) 之间交叉阅读。

## 在技术演进主线中的位置

在 [机器学习演进主线](story:fnd.ml) 中，优化理论贯穿三个阶段：

- **理论基础**：凸优化为 SVM、逻辑回归与正则化提供全局最优保证和求解算法；梯度下降与二阶方法回答“带 $L$-光滑与强凸假设的问题需要多少步”。
- **方法分化与当前主流**：数据规模上升后，全批量二阶方法在每步成本与内存上不可行，随机梯度、动量、AdaGrad/RMSProp/Adam 和 AdamW 成为深度与大规模预训练的主流；学习率调度、批量大小与权重衰减从“调参细节”上升为影响训练稳定性与计算效率的一等变量。
- **前沿探索**：非凸景观、隐式偏置、神经正切核与惰性训练试图解释“为什么过参数化网络能优化且泛化”；大规模优化器则在内存、通信与稳定性约束下重新引入低秩/块对角/正交化预条件。

值得注意的是，经典凸优化结论并没有过时：它们是诊断工具和反例来源，也界定了“何时不能指望严格理论保证”。在深度学习中，我们更多依赖局部假设、噪声模型和经验证据，因此每个结论都要连同假设一起读。

## 先修与跨方向关联

本主题的硬先修是 [微积分与最优化基础](topic:fnd.math.calculus) 与 [线性代数与矩阵分析](topic:fnd.math.linear)：

- 梯度、Hessian、泰勒展开与凸性判别见 [泰勒展开与凸性判别](unit:fnd.math.calculus.taylor-convex) 和 [偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain)；
- 谱解释、正定性、条件数与矩阵微积分见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 和 [矩阵微积分与自动微分](unit:fnd.math.linear.matrix-calculus)；
- 自然梯度与 Fisher 信息矩阵的几何解释另见 [信息几何](unit:fnd.math.information.geometry)。

跨主题关联包括：

- [经典机器学习模型](topic:fnd.ml.classical)：逻辑回归、线性 SVM 与核方法的求解依赖本主题的凸优化语言；
- [深度学习训练实践](topic:fnd.dl.training) 与 [预训练优化](topic:core.pretrain.optim)：负责学习率预热、调度、数值稳定与训练循环；本主题只推导原理，不重复配方；
- [深度学习理论](topic:fnd.dl.theory)：拥有 NTK、逼近、双下降与泛化的完整推导，本主题在非凸单元只做接口；
- [Scaling Laws](topic:core.pretrain.scaling)：把“给定计算预算下最优模型/数据规模”与优化效率联系起来；本主题讨论单步优化器的收敛与资源，不展开缩放律拟合。

## 学习路线、学习成果与检查方式

按单元顺序学习时，建议把每一节都落回可复算的问题。完成本模块后，你应能：

1. **收敛与噪声分析**：能写出下降引理、GD 的 $O(1/T)$ 与强凸线性收敛推导，解释条件数如何决定步长和迭代次数；能推导 mini-batch 方差、步长衰减与批量的关系，并指出线性缩放规则的失效条件。
2. **优化器机制与比较**：能逐步写出动量、AdaGrad、RMSProp、Adam、AdamW 的更新，解释偏差修正与权重衰减解耦的差别；能比较 L-BFGS、K-FAC、Shampoo、Adafactor、Lion、Muon 与 GaLore 的近似对象、内存、每步代价和证据边界。
3. **非凸分析与判断**：能区分驻点、严格鞍点、退化临界点与局部极小，能构造反例说明“梯度小即最优”“平坦必泛化更好”等说法的漏洞，并能说明隐式偏置与懒惰训练依赖哪些条件。
4. **诊断与迁移**：面对一个训练变慢或发散的案例，能把现象对应到条件数、噪声、步长、批量、二阶矩估计或数值精度，并设计验证实验，而不是只换优化器。

检查方式：每个单元末尾的自测题覆盖概念、推导、计算和设计四类；读完单元 1 后应能手算二次函数上的 GD 轨迹；读完单元 3 后应能手算两步 Adam/AdamW 更新；读完单元 5 后应能用一张表比较至少五种优化器的状态内存与近似假设。把每节的公式自己重推一遍，比只看结论更能发现假设在哪里被悄悄省略。

## 与相邻主题的边界

- **非凸景观与深度学习理论**：本模块的 [非凸优化、鞍点与隐式偏置](unit:fnd.ml.optimization.nonconvex-landscape) 讨论鞍点几何、噪声逃逸、尖锐/平坦极小争议与隐式偏置的优化视角；无限宽网络的 NTK 推导、逼近理论、双下降与 grokking 的完整机制归 [深度学习理论](topic:fnd.dl.theory) 的 [神经正切核](unit:fnd.dl.theory.ntk)、[损失景观](unit:fnd.dl.theory.landscape) 与 [泛化](unit:fnd.dl.theory.generalization)。
- **大规模优化器与训练工程**：本模块的 [大规模优化器](unit:fnd.ml.optimization.large-scale) 只解释近似数学与算法代价；ZeRO/FSDP、张量并行、通信重叠、激活检查点等系统实现归系统工程与 [预训练优化](topic:core.pretrain.optim)，学习率与批量配方归 [训练实践](topic:fnd.dl.training)。
- **学习理论与优化**：本模块只在 SGD 单元讨论噪声与泛化的经验争论，正式的泛化界、PAC-Bayes 与稳定性归 [学习理论与泛化](topic:fnd.ml.learning)。
- **数学基础与凸优化**：基本凸性、KKT 与对偶属于 [微积分与最优化基础](topic:fnd.math.calculus) 和凸优化教材的范畴；本主题从“迭代算法的收敛率与资源”切入，不重复凸集与对偶推导。

## 研究前沿与开放问题

2024 年以来的优化研究集中在三条线：

- **内存友好的预条件与正交化更新**：GaLore 把梯度投影到低秩子空间以降低优化器状态内存，论文报告在 7B 级预训练与更大模型微调上保持全参数学习（同行评议，ICML 2024 Oral，[Zhao 等，2024](source:zhao-2024-galore)）；Muon 对矩阵动量做 Newton–Schulz 正交化，并用权重衰减与逐参数更新尺度扩展到 3B/16B MoE 模型，作者报告约 2 倍计算效率（预印本，2025，[Liu 等，2025](source:liu-2025-muon)）。这些结果主要来自特定模型、优化器状态显存和训练配方，独立复现与公平比较仍在积累。
- **符号与低状态优化器**：Lion 通过符号动量只保留一阶动量状态，在中等规模视觉与语言任务上报告竞争结果（同行评议，ICML 2023，[Chen 等，2023](source:lion-2023)）；其在大规模预训练上的优势是否稳定，取决于学习率、权重衰减与批量联合缩放。
- **非凸动力学与训练阶段转变**：把 grokking 解释为从懒惰训练向丰富特征学习转变（ICLR 2024，[Kumar 等，2024](source:grokking-lazy-2024)），以及用逐层线性模型统一分析神经坍缩、涌现与懒惰/丰富区域（ICML 2025 Position，[Nam 等，2025](source:layerwise-linear-2025)），为“优化路径如何决定解”提供了新工具；这些结论仍在小模型与简化动力学上验证。

开放问题包括：自适应/正交化/低秩预条件方法在随机非凸设定下的收敛保证仍不完整；超参数随模型宽度与批量规模的迁移规律（如 MuP 类缩放）与不同优化器的交互需要更系统的理论与实验；优化器状态压缩、低精度数值与分布式通信之间的取舍缺少统一度量；优化动力学与泛化之间的因果关系仍难以在真实大模型上识别。阅读前沿结果时，应区分同行评议与预印本、区分“在特定计算预算下报告的优势”与普遍规律。

## 如何使用本模块

建议每次只读一个单元，并在阅读时维护一张三列表：**假设—结论—失效条件**。遇到新论文或新优化器时，先问四个问题：它近似的是梯度、曲率还是二阶矩？它的状态内存与每步算术复杂度是多少？它在哪些规模、批量、精度和模型家族上被验证？去掉任何一项假设后反例是什么？这四个问题能把“名词记忆”转化为可迁移的判断力，也是本模块五个单元共同的训练目标。
