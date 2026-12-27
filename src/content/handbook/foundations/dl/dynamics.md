---
uid: fnd.dl.dynamics
kind: topic
title: 学习动力学与特征学习
description: 用平均场、参数化/μP、核与丰富区、边缘稳定性与相变解释训练过程如何改变表示，并判断这些理论对宽度、学习率、grokking 与泛化的预测边界。
order: 9
reviewed: "2026-12-27"
status: published
---

## 模块问题与学习目标

静态地看一个神经网络，我们只能看到函数类与容量；真正决定它学到什么的是**训练动力学**：参数沿什么轨迹移动、表示何时从随机特征变成任务相关特征、为什么大学习率会带来振荡却有时泛化更好、为什么模型早已记住训练集却很久以后才“突然”泛化。这些问题无法只靠“参数量大所以过拟合”或“NTK 是核方法”回答。

本主题是 [深度学习基础](branch:fnd.dl) 下的动力学模块，先修 [神经网络与反向传播](topic:fnd.dl.neural)、[深度学习理论](topic:fnd.dl.theory) 与 [优化理论](topic:fnd.ml.optimization)。它与 `fnd.dl.theory` 的分工是：理论主题给出逼近、NTK、景观与泛化的总览；本主题聚焦**宽度/参数化/时间尺度下的动力学机制**，回答“训练如何移动特征、何时进入核区/丰富区、何时出现边缘稳定性与相变”。学完本模块，你应能

- 写出平均场极限的测度演化/Wasserstein 梯度流，并说明它何时描述特征学习；
- 用坐标检查解释标准参数化、NTK 参数化与 μP 的宽度缩放差异，判断学习率/超参数迁移条件；
- 区分惰性（lazy）与丰富（rich）训练，解释 NTK 结论的适用边界；
- 用 Hessian 谱、边缘稳定性、逐层线性模型与相变视角分析 grokking/涌现，并识别经验阈值与测量口径的争议。

## 知识单元与知识树

四个单元按“无限宽非线性极限 → 参数化与有限宽缩放 → 核/丰富区特征学习 → 时间方向上的稳定性与相变”组织：

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [平均场极限、Wasserstein 梯度流与特征演化](unit:fnd.dl.dynamics.mean-field) | 宽度→∞ 时神经元分布如何随训练演化？ | 经验测度、平均场风险、Wasserstein 梯度流、全局收敛与误差边界 |
| 2 | [参数化、宽度缩放与 μP/Tensor Programs](unit:fnd.dl.dynamics.parameterization) | 不同宽度缩放如何改变无限宽极限与超参数？ | 参数化、坐标检查、μP、超参数迁移与失效条件 |
| 3 | [惰性/丰富区、NTK 与特征学习](unit:fnd.dl.dynamics.feature-regime) | 参数几乎不动与显著移动分别意味着什么？ | NTK 梯度流、惰性条件、rich regime 判据、特征学习的证据 |
| 4 | [边缘稳定性、Grokking、涌现与相变](unit:fnd.dl.dynamics.phase-stability) | 训练后期与相变中发生了什么？ | Hessian 谱/$2\eta$、渐进锐化、grokking、逐层线性模型、涌现定义争议 |

单元 1 与 2 都讨论无限宽极限，但前者固定“神经元测度”演化而非逐参数追踪，后者关注如何选择初始化/学习率缩放使极限有特征学习；单元 3 用两者对照 NTK/丰富区；单元 4 从稳定性和时间尺度看训练后期。阅读顺序建议 1→2→3→4；若已有 NTK 基础，可从 2 切入，回单元 1 理解非线性测度极限。

## 在技术演进主线中的位置

深度学习理论的主线经历了“表达能力 → 优化景观 → 核极限 → 特征学习与有限宽度动力学”的迁移（参考 [深度学习演进主线](story:fnd.dl)）：

- **问题背景。** 万能逼近与深度分离回答“能表示什么”，但过参数化网络为何能被梯度法找到并泛化仍未解决。Jacot 等提出神经正切核（NTK），在无限宽/小学习率下把训练写成固定核的梯度流（[Jacot 等 2018](source:jacot-2018-ntk)），给出了可证明的收敛与泛化分析，但它的“参数几乎不动”假设与真实网络的特征学习形成张力。
- **核心瓶颈。** 同一宽度下，输出尺度、初始化与学习率会决定网络停留在惰性区还是进入特征学习区（[Chizat 等 2019](source:chizat-2019-lazy)、[Woodworth 等 2020](source:woodworth-2020-kernel)）。平均场把两层网络写成 Wasserstein 空间上的梯度流，给出真正的非线性特征演化（[Mei 等 2018](source:mei-2018-mean-field)）；Yang 与 Hu 用 Tensor Programs 显示标准参数化在无限宽下也会特征学习，并提出 μP 使超参数可跨宽度迁移（[Yang & Hu 2021](source:yang-hu-2021-feature)、[Yang 等 2022](source:mup-2022)）。这一阶段的核心问题是“哪种缩放/极限才对应现实中的大模型”。
- **当前主流。** 2024–2026 年研究把 Kronecker/逐层线性模型、μP 深层收敛、边缘稳定性与 grokking 放到同一动力学视角（[Kumar 等 2024](source:grokking-lazy-2024)、[Nam 等 2025](source:layerwise-linear-2025)、[Chen 等 2025](source:global-convergence-mup-2025)）。但真实 Transformer 的有限宽度、注意力、AdamW 与数据动力学仍远超现有可解模型；2026 年关于边缘稳定性起源与泛化的新预印本说明机制仍未定论（[Litman 2026](source:origin-edge-stability-2026)、[Tuci 等 2026](source:generalization-edge-stability-2026)）。

本主题与 [Scaling Laws](topic:core.pretrain.scaling) 相互支撑：scaling 是现象学幂律拟合，动力学要解释幂律/超参数迁移/相变背后的机制；它也为 [训练优化与稳定性](topic:core.pretrain.optim) 中的学习率、批量与稳定性提供理论语言。

## 先修与跨领域关联

学习前应掌握：链式法则/VJP、梯度下降与随机梯度下降、期望/方差、NTK 的基本定义。若 NTK 只在概念上听过，先读 [神经正切核与特征学习](unit:fnd.dl.theory.ntk)；若对测度/Wasserstein 距离不熟，单元 1 会给出最小定义与离散粒子直觉。

| 关联主题/路径 | 关系 | 使用本模块的哪些内容 |
| --- | --- | --- |
| [神经网络与反向传播](topic:fnd.dl.neural) | 硬先修 | 参数化、链式法则、初始化与梯度传播 |
| [深度学习理论](topic:fnd.dl.theory) | 硬先修 | NTK、景观/隐式偏置、双下降与 grokking 的总览 |
| [优化理论](topic:fnd.ml.optimization) | 硬先修 | 梯度流、学习率/步长、SGD 噪声、稳定性 |
| [高维概率与随机矩阵](topic:fnd.math.highdim) | 支撑 | 集中不等式、随机矩阵谱（Hessian/权重谱分析） |
| [Scaling Laws](topic:core.pretrain.scaling) | 应用 | 宽度/数据/计算缩放、超参数迁移与拟合边界 |
| [训练优化与稳定性](topic:core.pretrain.optim) | 应用 | 学习率、batch、warmup、梯度裁剪与 loss spike |
| [数学与 AI 基础理论路径](path:foundations) | 岗位路径 | 动力学/特征学习在基础理论岗位能力模型中的位置 |

边界：本主题不系统推导所有 mean-field 泛函不等式，也不把两层网络的平均场结论直接推广到 Transformer；不把 grokking 小任务机制直接当作大模型延迟泛化的解释。μP 的工程使用与失败诊断属于优化/预训练主题，本主题关注缩放假设与理论可检验预测。

## 学习路线与学习成果

**路线 A：先建立统一图像。** 阅读单元 3 的惰性/丰富区分与单元 1 的平均场直觉，再读单元 2 的 μP 坐标检查；重点回答“宽度变大时输出、梯度、更新各按什么幂次缩放”。手算一个两层线性/ReLU 网络的缩放，确认标准参数化与 μP 的差异。

**路线 B：优化/数值背景。** 从单元 2 和单元 4 入手：推导 NTK 梯度流与 μP 缩放，分析边缘稳定性的 $2/\eta$ 条件与二次模型上的渐进锐化；再回单元 1 理解 Wasserstein 梯度流与粒子系统，最后读逐层线性模型。

**路线 C：研究入门。** 选读 2024–2026 文献：grokking as lazy-to-rich transition、layerwise linear models、μP 深层收敛、edge of stability 起源/泛化。针对每篇论文写“模型假设—缩放极限—可检验预测—与真实训练的差距”，并设计一个能区分两种机制的小实验（例如改变宽度/学习率/训练时间，测量 Hessian 谱与特征对齐）。

可观察的学习成果：① **解释**：说明平均场、核极限、μP 各自的极限与假设，为什么它们对同一网络给出不同预测；② **推导**：推导 NTK 梯度流闭式解、μP 坐标检查、二次损失边缘稳定性条件或 Shapley 式边缘贡献不适用；③ **分析**：给定训练曲线/谱/特征指标，判断进入惰性还是丰富区、是否处于边缘稳定状态、grokking 是否可能；④ **判断**：评估一篇动力学论文的结论能否外推到有限宽度/Transformer/大规模训练。

检查方式：每个单元完成手算与自测；做一次“宽度—学习率”二维网格分析（可用已有小模型或数值模拟），记录损失、Hessian 最大特征值、参数位移与特征相似度；写一页结论边界审计。

## 研究前沿与开放问题

- **可证明的特征学习。** 从 NTK 到 μP 的转变，使“无限宽网络也能特征学习”有了严格框架；2025 年 [Chen 等 2025](source:global-convergence-mup-2025)（ICML 2025）证明 μP 下深层无限宽网络的全局收敛与丰富特征学习。开放问题：有限宽度/真实架构（注意力、归一化、残差）中的特征学习能否被可计算地预测？平均场/μP 与 2025 年逐层线性模型（[Nam 等 2025](source:layerwise-linear-2025)）如何统一？
- **边缘稳定性与泛化的因果方向。** 全批量 GD 的最大 Hessian 特征值贴近 $2/\eta$ 是稳健现象（[Cohen 等 2021](source:cohen-2021-edge)），但“更大学习率/更平坦/更混沌为何泛化更好”仍有争议。2026 年预印本分别从起源（[Litman 2026](source:origin-edge-stability-2026)）与泛化（[Tuci 等 2026](source:generalization-edge-stability-2026)）提出新解释，尚未形成共识；需区分全批量/小批量、损失函数、模型规模与数据。
- **Grokking 与相变。** 模加法等小任务上的 grokking 被解释为懒惰到丰富训练的动态转变（[Kumar 等 2024](source:grokking-lazy-2024)），伴随 Fourier 特征形成（[Nanda 等 2023](source:nanda-2023-grokking)、[2026 模加法工作](source:modular-grokking-2026)）；但小任务上的机制、权重衰减与训练时间尺度未必外推到大模型。开放问题：如何定义和测量“涌现/相变”，避免把阈值选择与指标不连续误读为本质不连续？

总体开放问题：如何建立既有理论保证又能处理真实 Transformer 有限宽度动力学的框架？训练时间、学习率与宽度是否存在可计算的“相图”？统计物理方法（[Ariosto 2025](source:stat-physics-dnn-2025)）能否给出可检验的有限宽度修正？阅读时区分可证明的极限结论、数值实验与启发式解释。

## 单元阅读顺序与检查方式

1. [平均场极限、Wasserstein 梯度流与特征演化](unit:fnd.dl.dynamics.mean-field)（order 1）——检查：写出平均场风险与粒子系统，手算两层线性化更新，说明均场近似误差来源。
2. [参数化、宽度缩放与 μP/Tensor Programs](unit:fnd.dl.dynamics.parameterization)（order 2）——检查：对两层网络做坐标检查，推导标准/NTK/μP 下的学习率缩放，解释超参数迁移的边界。
3. [惰性/丰富区、NTK 与特征学习](unit:fnd.dl.dynamics.feature-regime)（order 3）——检查：推出 NTK 梯度流闭式解，手算核/特征区参数位移，判断 NTK 结论何时失效。
4. [边缘稳定性、Grokking、涌现与相变](unit:fnd.dl.dynamics.phase-stability)（order 4）——检查：推导二次模型在 $\eta>2/L$ 的发散与 $2/\eta$ 边缘，分析 grokking 的延迟泛化证据，批判“涌现”定义。

**回看与跳读。** 单元 2–4 都依赖单元 1 的宽度缩放与单元 3 的核/丰富对照；若对“NTK 是固定核”不理解，回 [神经正切核与特征学习](unit:fnd.dl.theory.ntk) 与单元 3。只关注大模型训练的读者可先读单元 2、4，再用单元 1 补平均场直觉；做理论研究应完整掌握四个单元并延伸到 [随机矩阵](topic:fnd.math.highdim) 与 [泛化理论](topic:fnd.dl.theory)。
