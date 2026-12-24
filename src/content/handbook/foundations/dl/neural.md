---
uid: fnd.dl.neural
kind: topic
title: 神经网络与反向传播
description: 从感知机、激活函数到反向传播、初始化与残差、输出损失与概率校准，解释深度网络为何可训练、何时失败，并导航五个知识单元的学习路线、边界与前沿。
order: 1
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

深度学习的训练循环可以拆成三个彼此依赖的问题：**模型把输入映射成什么函数、标量损失如何把预测变成优化目标、梯度如何高效且稳定地传回每个参数。** 单层线性模型只能画出线性决策边界，连异或（XOR）都无法表示；加入隐藏层和非线性后，多层感知机原则上可以逼近复杂函数，但“能表示”并不等于“能学会”：几十层的连乘雅可比会让信号与梯度消失或爆炸，初始化的尺度、激活函数的饱和区、残差连接的恒等路径都会改变优化结果。与此同时，输出层与损失函数决定了模型究竟在优化哪一种概率假设与误差度量，softmax 输出的置信度也并不自动等于校准后的概率。

本主题沿着“函数类 → 局部梯度形态 → 梯度计算 → 深层可训练性 → 目标与校准”的主线组织五个知识单元。学完本模块，你应能：

- 写出感知机、多层感知机与前向传播的矩阵形式，证明 XOR 的线性不可分性，并准确陈述万能逼近定理的假设与代价；
- 推导 sigmoid、tanh、ReLU、GELU、SiLU 等激活函数的导数与饱和/死亡行为，解释它们如何与初始化、深度联动；
- 在任意计算图上组织反向传播，区分反向模式的 VJP 与前向模式的 JVP，并用有限差分检验梯度实现；
- 从方差传播与连乘 Jacobian 推导 Xavier/He 初始化和梯度消失/爆炸条件，解释残差块为什么提供恒等梯度通路；
- 为回归、二分类、多分类与不平衡任务选择输出层与损失，推导 softmax 稳定性、交叉熵梯度与温度缩放校准。

**唯一归属与边界。** 本主题拥有感知机/MLP、激活函数、反向传播与计算图、初始化与残差连接、输出层/损失/校准的核心正文；优化器、学习率调度、批量与混合精度训练细节分别归 [优化理论](topic:fnd.ml.optimization) 与 [深度学习训练实践](topic:fnd.dl.training)；BatchNorm/LayerNorm/RMSNorm 的结构与放置归 [深度网络架构与归一化](topic:fnd.dl.architecture) 与 [Transformer 块](topic:core.arch.block)；PyTorch 自动微分 API 归 [PyTorch 与自动微分](topic:fnd.dl.pytorch)；万能逼近的深度分离、NTK 与泛化理论归 [深度学习理论](topic:fnd.dl.theory)。本页只做导航与综合，不重复单元推导。

## 知识树与单元分工

五个单元按“先定义函数与目标、再解释梯度如何产生与传播、最后处理深层优化与输出概率”的顺序排列，共享同一套符号约定（批量矩阵记 $X\in\mathbb{R}^{B\times d_0}$，权重记 $W_l\in\mathbb{R}^{d_{l-1}\times d_l}$，损失为标量 $L$）。

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [从感知机到多层感知机](unit:fnd.dl.neural.mlp) | 为什么单层不够？多层如何复合？前向怎么批量计算？ | 感知机与 XOR 证明、隐藏层特征重表示、矩阵化前向与复杂度、万能逼近假设与宽度代价、输出与损失总览 |
| 2 | [激活函数与梯度特性](unit:fnd.dl.neural.activations) | 非线性从哪来？饱和、稀疏与死亡如何影响梯度？ | sigmoid/tanh 导数与饱和、ReLU/Leaky/PReLU、GELU/SiLU 概率门控、激活与初始化联动 |
| 3 | [反向传播与计算图](unit:fnd.dl.neural.backprop) | 如何高效计算所有参数梯度？VJP 与 JVP 有何区别？ | 计算图逆拓扑扫描、伴随变量累积、VJP/JVP 复杂度、softmax/线性层反向、数值梯度检验 |
| 4 | [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual) | 深层网络为何梯度消失或爆炸？如何恢复可训练性？ | Xavier/He 方差保持推导、连乘 Jacobian 分析、残差恒等路径与梯度展开、归一化/残差协同 |
| 5 | [输出层、损失函数与概率校准](unit:fnd.dl.neural.loss-output) | 模型在优化什么目标？预测概率何时可信？ | 回归/分类输出层、log-sum-exp 稳定计算、交叉熵/MSE/Huber、类别不平衡、标签平滑/focal loss、校准与温度缩放 |

<figure class="theory-figure">
<svg viewBox="0 0 680 250" role="img" aria-labelledby="neural-map-title neural-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="neural-map-title">神经网络与反向传播五单元学习地图</title>
<desc id="neural-map-desc">从左到右依次是单元一多层感知机、单元二激活函数、单元三反向传播、单元四初始化与残差、单元五输出层与损失。单元一提供函数与目标，单元二与单元三共同支撑梯度传播，单元四解决深层可训练性，单元五完成概率输出与校准；优化器与训练实践位于模块边界之外。</desc>
<defs><marker id="nm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="14" y="58" width="108" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="28" y="84">1 多层感知机</text><text x="28" y="104" font-size="11" fill="#586779">函数类 · 前向</text>
<rect x="146" y="58" width="108" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="160" y="84">2 激活函数</text><text x="160" y="104" font-size="11" fill="#586779">非线性 · 梯度形态</text>
<rect x="278" y="58" width="108" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="292" y="84">3 反向传播</text><text x="292" y="104" font-size="11" fill="#586779">计算图 · VJP</text>
<rect x="410" y="58" width="118" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="422" y="84">4 初始化与残差</text><text x="422" y="104" font-size="11" fill="#586779">方差 · 梯度流</text>
<rect x="552" y="58" width="114" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="566" y="84">5 输出与损失</text><text x="566" y="104" font-size="11" fill="#586779">目标 · 校准</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#nm-arrow)">
<path d="M122 89 H144"/><path d="M254 89 H276"/><path d="M386 89 H408"/><path d="M528 89 H550"/>
</g>
<rect x="146" y="160" width="240" height="50" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.2"/>
<text x="160" y="181" font-family="sans-serif" font-size="12" fill="#152234">单元 2 与单元 3 在训练循环中耦合：</text>
<text x="160" y="198" font-family="sans-serif" font-size="11" fill="#586779">激活导数既是前向设计也是反向 VJP 的一部分</text>
<rect x="410" y="160" width="256" height="50" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1" stroke-dasharray="4 3"/>
<text x="424" y="181" font-family="sans-serif" font-size="12" fill="#152234">边界：优化器与大规模训练见 fnd.ml.optimization / fnd.dl.training</text>
<text x="424" y="198" font-family="sans-serif" font-size="11" fill="#586779">归一化结构见架构主题；注意力块见 core.arch.block</text>
</svg>
<figcaption>

图 1：五个单元的分工与依赖。单元 1 建立函数与目标，单元 2、3 解释梯度形态与计算，单元 4 处理深层信号传播，单元 5 回到概率输出、损失与校准；优化器和训练工程不在本模块重复展开。

</figcaption>
</figure>

为何需要这五个单元而不是只讲“反向传播公式”：没有单元 1 的函数类与矩阵化前向，就无法定义隐藏层和批量维度；没有单元 2 的局部导数，反向传播只是抽象链式法则；单元 3 给出通用计算图算法，但梯度在深层是否可训取决于单元 4 的初始化与残差；单元 5 则回答优化目标本身是否与任务、噪声假设和概率语义一致。避免的重复是：单元 1 只对输出层与损失做总览，详细推导与校准放在单元 5；单元 4 只从梯度流讲归一化的作用，具体归一化公式与放置交给架构主题。

## 在技术演进主线中的位置

本模块位于技术演进主线的“学习算法与可训练性”阶段（参见 [深度学习演进主线](story:fnd.dl)），其前后关系可以概括为：

- **问题背景**：感知机用可学习权重实现线性分类，但 Minsky 与 Papert 的 XOR 分析暴露了单层模型的表达极限。研究者转向多层非线性网络，却缺少为隐藏层分配“信用”的有效算法；这直接引出本主题的核心问题：如何计算隐藏层参数的梯度。
- **理论基础**：反向传播在一般计算图上逆序应用链式法则，使一次反向扫描得到所有参数梯度（[Rumelhart, Hinton & Williams 1986](source:rumelhart-1986)）；万能逼近定理说明足够宽的浅层网络可以逼近紧集上的连续函数，但它只保证存在性，不保证可学习性。梯度下降、激活、损失与初始化的设计由此获得数学语言。
- **核心瓶颈**：层数加深后，连乘 Jacobian 使梯度消失或爆炸，激活饱和与尺度漂移让初始化非常敏感；简单堆叠更深网络甚至出现训练误差反而变差的退化。可训练性而不仅是表达能力成为主要障碍。
- **技术突破**：ReLU 与 PReLU、Xavier/He 初始化、BatchNorm/LayerNorm、残差连接与自适应优化器协同工作，使上百层网络稳定训练；[He 等 2016](source:he-2016-resnet) 的残差块 $y=x+F(x)$ 提供恒等路径，是深层优化的关键结构。优化器的算法细节与大规模训练配方分别由 [优化理论](topic:fnd.ml.optimization) 与 [深度学习训练实践](topic:fnd.dl.training) 承担。
- **当前主流与开放问题**：Transformer 与大规模预训练把残差、归一化与自适应优化变成默认组件，但“为什么深网络能被优化”“特征学习如何发生”“预测概率为何常常过度自信”仍没有统一答案。2025–2026 年的层线性模型、模加法机制与不确定性量化工作正是这些问题的延续（见下节）。

## 先修与跨领域关联

硬先修来自知识数据的依赖关系：[微积分与最优化基础](topic:fnd.math.calculus)（偏导、链式法则与方向导数）、[线性代数与矩阵分析](topic:fnd.math.linear)（矩阵乘法、范数与 Jacobian 布局）、[优化理论](topic:fnd.ml.optimization)（梯度下降与随机梯度）。其中链式法则见 [偏导、梯度与链式法则](unit:fnd.math.calculus.gradient-chain)，矩阵求导与 VJP/JVP 形状约定见 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)；本主题不重复这些先修推导。

| 关联主题/路径 | 关系 | 与本模块的分工 |
| --- | --- | --- |
| [深度网络架构与归一化](topic:fnd.dl.architecture) | 后续主题（requires 本主题） | 卷积/池化、BN/LN/RMSNorm、Dropout 与架构谱系；本模块只讲归一化对梯度流的作用而不讲其完整结构 |
| [PyTorch 与自动微分](topic:fnd.dl.pytorch) | 软关联 | 动态计算图与 autograd API、hook、检查点实现；数学原理在单元 3 |
| [Transformer 块](topic:core.arch.block) | 软关联 | 残差流、Pre-LN/Post-LN 放置与 FFN/SwiGLU；本模块的残差单元只讲一般梯度路径 |
| [深度学习理论](topic:fnd.dl.theory) | 后续主题 | 万能逼近与深度分离、NTK、损失景观与泛化；本模块只给出可训练性所需的直觉与条件 |
| [数学与 AI 基础理论](path:foundations) | 岗位路径 | 本主题是预训练、后训练、推理与算法研究等路径的先修知识 |
| [概率分布](unit:fnd.math.probability.distributions) 与 [散度与信息论](unit:fnd.math.information.divergences) | 单元 5 的推荐工具 | 最大似然、交叉熵与 KL 分解；概率课程负责一般理论，本模块负责其在输出层的实现 |

## 学习路线与学习成果

**路线 A（系统学习）**：按单元 1→5 顺序阅读，每个单元先读“为什么”和“定义”，独立完成一条推导并复算手算示例，再完成自测题。单元 2 与单元 3 可在掌握单元 1 后并行阅读。

**路线 B（有工程经验、快速补齐）**：从单元 3 的反向传播与单元 4 的初始化/残差切入，遇到激活导数回看单元 2，最后用单元 5 核对损失实现与校准；配合 [深度学习训练实践](topic:fnd.dl.training) 的诊断顺序。

**路线 C（研究入门）**：在完成 A 后，重点精读单元 3 的 VJP/JVP、单元 4 的方差传播与残差展开，并延伸到 [深度学习理论](topic:fnd.dl.theory) 的近似、NTK 与泛化单元；阅读前沿论文时区分教材级结论与预印本单组结果。

可观察的学习成果：① **推导能力**：不查笔记推导 XOR 不可分、两层网络反向传播、softmax+交叉熵梯度 $p-y$、Xavier/He 方差保持条件与残差梯度展开；② **计算与实现**：能用矩阵形式手算批量前向，构造小网络反向传播并用中心差分检查梯度，写出稳定的 log-sum-exp；③ **诊断能力**：根据各层激活/梯度范数区分初始化不当、激活饱和、死亡 ReLU、梯度爆炸与损失/标签问题；④ **边界判断**：说明万能逼近不蕴含可学习性、softmax 输出不等于校准概率、残差并非无条件消除梯度消失。

## 研究前沿与开放问题

本主题的成熟部分（反向传播、激活与初始化）已进入教材（[Goodfellow, Bengio & Courville 2016](source:goodfellow-dl)；[Bishop & Bishop 2024](source:bishop-dl)），但“表示能力—优化动力学—概率校准”之间的落差仍是活跃研究方向。以下仅引用来源库中已核验的 2024 年以后工作，并标注证据性质：

- **层线性模型与神经动力学。** [Nam 等 2025](source:layerwise-linear-2025)（ICML 2025 Position Track，同行评议）主张先用逐层线性模型分析神经坍缩、能力涌现、懒惰/丰富训练机制与 grokking，为非线性网络提供可解析的最小模型；其开放问题是逐层线性近似对真实深网/注意力架构的保真度，以及能否转化为可预测的训练干预。与单元 4 的初始化尺度和单元 3 的梯度动力学直接相关，但系统级机制讨论留在 [深度学习理论](topic:fnd.dl.theory)。
- **模加法中的特征出现与 grokking。** [He 等 2026](source:modular-grokking-2026)（arXiv 预印本，2026）研究模加法任务中的 Fourier 特征、lottery ticket 与 grokking 动力学；这为“网络在训练中从记忆转向可泛化特征”的机制提供受控案例，但属于单组预印本，复现范围与跨任务普适性仍待检验。它提醒我们：单元 1 的函数可表示性与实际梯度下降找到的特征之间有显著差距。
- **形式语言能力与表达力评测。** [2026 预印本](source:formal-lang-bench-2026)（arXiv 2026）对神经网络在形式语言类别上的能力做基准评测，把“万能逼近/图灵完备式表达”与“有限数据、有限精度下能否学会”区分开来；开放问题是评测任务、训练预算与架构归纳偏置对结论的影响。
- **深度模型的不确定性量化。** [2026 预印本](source:uncertainty-uq-2026)（arXiv 2026）系统整理可信深度学习的不确定性量化方法与度量；与单元 5 的校准直接相关。开放问题包括分布偏移、长尾类别与生成式输出下的校准、以及校准指标本身的有限样本偏差。

总体开放问题：① 深度网络优化的隐式偏置如何决定学到的特征与泛化？② 残差、归一化与初始化能否给出严格且非渐近的可训练性条件？③ 预测校准能否在分布偏移与大模型规模下可靠评估和修正？这些问题需要可解释的中间指标与跨架构受控实验，目前不少结论仍以经验规律或单组预印本为主，阅读时应与同行评议的教材结论区分。

## 单元阅读顺序与检查方式

1. [从感知机到多层感知机](unit:fnd.dl.neural.mlp)（order 1）——完成 XOR 不可分证明，手算 2-2-1 网络与一次批量前向，陈述万能逼近的连续/紧域假设。
2. [激活函数与梯度特性](unit:fnd.dl.neural.activations)（order 2）——推导 sigmoid/tanh 导数，手算 GELU/SiLU 值与导数，解释死亡 ReLU 与 He 初始化的关系。
3. [反向传播与计算图](unit:fnd.dl.neural.backprop)（order 3）——说明反向模式是 VJP、前向模式是 JVP；手算两层网络反向并用中心差分验证；分析内存与检查点。
4. [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)（order 4）——推导 Xavier/He 方差条件与残差梯度展开；解释何时初始化理论失效、残差为何不能保证一切。
5. [输出层、损失函数与概率校准](unit:fnd.dl.neural.loss-output)（order 5）——推导 softmax/log-sum-exp 与交叉熵梯度，计算温度缩放，比较 MSE/Huber/focal loss 与校准指标。

检查方式：每单元完成后运行 `node scripts/theory-report.mjs` 核对结构与链接；独立复算全部手算示例；用极小张量实现前向/反向并与有限差分对比。若某单元未通过，先回到“先修与直觉”检查矩阵形状与链式法则，而不是继续阅读后续单元。
