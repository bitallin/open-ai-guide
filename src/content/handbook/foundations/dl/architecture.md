---
uid: fnd.dl.architecture
kind: topic
title: 深度网络架构与归一化
description: 从卷积与池化、归一化、正则化到残差块与序列/状态空间架构，系统比较归纳偏置、可训练性与设计取舍，并导航五个知识单元的学习路线、边界与研究前沿。
order: 2
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

一个深层网络为什么既需要“更强的表达力”，又常常需要“更少的自由度”？卷积通过局部连接和权值共享大幅减少参数，却可能限制全局建模；BatchNorm 允许更大学习率与更深网络，却在推理阶段依赖移动统计量、在小批量或变长序列上失效；Dropout 抑制过拟合，但在万亿 token 预训练中收益下降；ResNet 的残差连接让上百层网络可训练；注意力用全局内容路由换取并行性与长程依赖，却带来平方级成本；S4/Mamba 用线性状态空间把长序列训练降到线性时间，却受固定状态容量与检索能力限制。本模块回答的核心问题是：**不同架构与训练组件分别注入了什么归纳偏置，它们在什么数据规模、任务结构与计算预算下有效，何时失效，以及如何在模块化设计中组合？**

学完本模块，你应该能够：

- 根据输入分辨率、序列长度、数据规模与延迟约束，选择或组合卷积、池化、残差块、注意力块与序列架构；
- 推导卷积输出尺寸与参数/计算量、归一化梯度与统计轴、Dropout 期望与 L2 先验、残差恒等路径、线性注意力循环化与 SSM 长卷积等核心公式，并手算复算；
- 诊断训练不稳定与泛化问题：区分优化/初始化、归一化统计量、正则化强度、架构先验与数据分布问题，并给出可验证的修改方案；
- 批判性阅读架构论文：识别参数量/FLOPs、数据、增强、训练预算与评测协议的混淆，区分定义、定理、同行评议结论与预印本经验。

本主题的硬先修是 [神经网络与反向传播](topic:fnd.dl.neural)：至少掌握 [从感知机到多层感知机](unit:fnd.dl.neural.mlp)、[反向传播与计算图](unit:fnd.dl.neural.backprop) 与 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual)。若继续深入，还需要 [线性代数与矩阵分析](topic:fnd.math.linear)、[微积分与最优化基础](topic:fnd.math.calculus)、[机器学习与优化](topic:fnd.ml.optimization) 与 [概率分布](topic:fnd.math.probability) 的基础。

## 知识树与单元地图

本模块由五个彼此分工、按依赖递进的单元组成。它们共享“表示学习中的信息流”这条主线，但各自负责不同层级的机制与边界，避免把注意力数学细节、Transformer 系统工程或序列工程的实现重复写进基础主题。

<figure class="theory-figure">
<svg viewBox="0 0 760 290" role="img" aria-labelledby="archmap-title archmap-desc" xmlns="http://www.w3.org/2000/svg">
<title id="archmap-title">深度网络架构与归一化的知识树</title>
<desc id="archmap-desc">五个单元从左到右依次排列：卷积与池化提供空间归纳偏置；归一化稳定优化尺度并区分 BN/LN/RMSNorm；正则化通过 Dropout、权重衰减与数据增强控制过拟合；残差块与架构谱系比较 CNN/RNN/Transformer；序列架构与状态空间模型连接 S4/Mamba/混合架构。前三个单元是后两个的结构与训练基础，后两个单元共享架构比较视角。</desc>
<g stroke="#8aa0b3" stroke-width="1.5" fill="none">
<rect x="20" y="70" width="130" height="76" rx="10"/>
<rect x="175" y="70" width="130" height="76" rx="10"/>
<rect x="330" y="70" width="130" height="76" rx="10"/>
<rect x="485" y="70" width="120" height="76" rx="10"/>
<rect x="630" y="70" width="115" height="76" rx="10"/>
<path d="M150 108 H175" marker-end="url(#archmap-a)"/>
<path d="M305 108 H330" marker-end="url(#archmap-a)"/>
<path d="M460 108 H485" marker-end="url(#archmap-a)"/>
<path d="M605 108 H630" marker-end="url(#archmap-a)"/>
<path d="M240 146 C 240 200, 520 200, 540 146" stroke="#b45309" stroke-dasharray="5 4" marker-end="url(#archmap-a)"/>
<path d="M395 146 C 395 230, 690 230, 690 146" stroke="#057465" stroke-dasharray="5 4" marker-end="url(#archmap-a)"/>
</g>
<defs><marker id="archmap-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g fill="#152234" font-size="12" font-family="sans-serif">
<text x="35" y="98">1 卷积、池化</text><text x="35" y="118">与归纳偏置</text>
<text x="190" y="98">2 批/层归一化</text><text x="190" y="118">与 RMSNorm</text>
<text x="345" y="98">3 Dropout、权重</text><text x="345" y="118">衰减与数据增强</text>
<text x="498" y="98">4 残差块、注意力</text><text x="498" y="114">块与架构谱系</text>
<text x="642" y="98">5 序列架构、</text><text x="642" y="114">状态空间与混合</text>
<text x="330" y="195" fill="#b45309">泛化视角：训练结构 + 数据 / 正则</text>
<text x="500" y="252" fill="#057465">架构谱系视角：局部性 → 递推 → 全局 / 状态空间</text>
</g>
</svg>
<figcaption>

图 1：本模块五个单元的知识树。单元 1–3 分别回答空间结构、优化尺度与泛化控制；单元 4 在块级别比较 CNN/RNN/Transformer 的归纳偏置与设计空间；单元 5 沿序列谱系深入到 S4/Mamba/混合架构。单元 4 与单元 5 共享架构比较框架，但单元 5 只负责序列状态空间与对偶推导，工程实现另见高效序列建模主题。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 与其他主题的边界 |
| --- | --- | --- | --- | --- |
| 1 | [卷积、池化与归纳偏置](unit:fnd.dl.architecture.conv-pooling) | 局部连接与权值共享如何减少参数并注入平移等变？池化带来什么、损失什么？ | 卷积定义、输出尺寸公式、参数/MACs、平移等变推导、池化信息损失、CNN 历史与归纳偏置 | 注意力 Q/K/V 归 [注意力机制](topic:core.arch.attention)；不展开现代视觉 Transformer 系统 |
| 2 | [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization) | 归一化稳定了哪些尺度？BN/LN/RMSNorm 的统计轴与训练推理为何不同？ICS 解释为何受质疑？ | BN 梯度、移动平均、LN/GroupNorm/RMSNorm 对比、Pre-LN/Post-LN 梯度路径、优化景观再审视 | Transformer 块内归一化放置与 QK-Norm 见 [Transformer 块与归一化](topic:core.arch.block)；残差初始化见 [初始化、梯度流与残差连接](unit:fnd.dl.neural.init-residual) |
| 3 | [Dropout、权重衰减与数据增强](unit:fnd.dl.architecture.regularization) | 正则化如何限制对训练集的依赖？Dropout、L2、数据增强、标签平滑与早停如何取舍？ | 倒置 Dropout 期望/方差、集成与贝叶斯近似、L2 高斯先验、AdamW、标签平滑梯度、大模型经验 | 过参数化/双下降理论见 [深度学习理论](topic:fnd.dl.theory)；优化器与调度见 [深度学习训练实践](topic:fnd.dl.training) |
| 4 | [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention) | 残差为何让深层可训练？CNN/RNN/Transformer 在参数、并行性、数据与长度外推上如何比较？ | 残差梯度、瓶颈参数、复杂度与感受野、数据—先验匹配、混合设计空间 | 注意力计算见 [注意力机制](topic:core.arch.attention)；Transformer 块见 [Transformer 块与归一化](topic:core.arch.block)；序列混合细节见单元 5 与 [高效序列建模与长上下文架构](topic:core.arch.efficient) |
| 5 | [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence) | 从 RNN 到线性注意力、S4/Mamba/Mamba-2 与 Jamba，如何在并行性、状态与长程记忆之间取舍？ | 线性注意力循环化、并行扫描、ZOH 离散化、长卷积核、S4 HiPPO/DPLR、Mamba 选择性、SSD 对偶、长上下文评估 | RNN/LSTM 基础见 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)；SSM/混合工程见 [高效序列建模与长上下文架构](topic:core.arch.efficient)；位置外推见 [长上下文扩展与外推方法](unit:core.arch.position.extrapolation) |

为什么需要这五个单元而不是只讲“架构图”：没有卷积与池化，就无法理解视觉先验与参数效率；没有归一化与正则化，就无法解释为什么同一架构在小数据或小批量下失败；没有残差块与谱系比较，就会把注意力当成没有先验的万能替代；没有序列架构谱系，就难以理解 S4/Mamba 与 Transformer 在并行性、状态和长程记忆上的真实取舍。五个单元共同提供“结构—优化—泛化—计算”的统一分析框架。

## 在技术演进主线中的位置

本模块处于 [深度学习基础](branch:fnd.dl) 的“架构与可训练性”阶段，对应 [技术演进主线](story:fnd.dl) 中的关键转折：

- **早期方法**：LeNet 用权值共享卷积在手写数字识别上证明局部连接与参数共享的价值；AlexNet 结合 ReLU、Dropout、GPU 与 ImageNet 数据取得突破，CNN 成为视觉主流；LSTM/GRU 成为序列建模主力（[LeCun et al., 2015](source:lecun-2015)）。局限是模型规模与数据有限，深层的梯度消失/爆炸与过拟合仍难处理。
- **核心瓶颈**：层数加深后连乘雅可比导致梯度消失/爆炸，初始化与激活敏感；批统计漂移与优化不稳定限制学习率与深度；简单堆叠更多层甚至出现训练误差变差的退化问题。瓶颈从“表达能力”转向“可训练性”。
- **技术突破**：ReLU、Xavier/He 初始化、BatchNorm/LayerNorm、残差连接与 Adam/AdamW 协同作用，使上百层网络稳定训练；卷积、循环与注意力分别注入不同先验；残差提供恒等梯度通路，GPU 与混合精度放大规模。
- **方法分化**：架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，Transformer 强调全局内容路由；生成模型分化为自回归、VAE、GAN、流、能量模型与扩散。序列架构进一步分化为线性注意力、状态空间（S4/Mamba）、混合架构与长上下文系统方案。
- **开放问题**：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否严格刻画？注意力的全局路由与状态空间的固定状态如何统一/互补？长上下文评估能否超越困惑度、反映检索与状态跟踪？这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。

把本模块放回主线可以看到：归一化、残差与正则化不是彼此独立的“技巧列表”，而是围绕“深层优化—泛化—计算”三个约束共同演化的；卷积/循环/注意力/状态空间的兴衰也不是简单的替代关系，而是数据规模与硬件变化重新调整了归纳偏置的相对收益。

## 先修与跨领域关联

**硬先修与内部依赖。** 本主题要求先完成 [神经网络与反向传播](topic:fnd.dl.neural)（感知机/MLP、激活、反向传播、初始化与损失）。模块内部建议顺序：单元 1 与单元 2 可并行（空间结构与归一化互不依赖）；单元 3 依赖损失函数与反向传播；单元 4 综合单元 1–3（卷积块、Pre-LN、残差梯度）；单元 5 需要单元 4 的架构比较框架以及 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) 的 RNN 基础。序列单元对数学的要求更高，需要矩阵幂、特征分解、张量收缩与基本概率扰动分析。

| 关联主题/路径 | 关系 | 使用本模块的哪些内容 | 边界 |
| --- | --- | --- | --- |
| [神经网络与反向传播](topic:fnd.dl.neural) | 硬先修 | 反向传播、激活、初始化、损失与梯度流 | 不重复反向模式推导与基本 MLP 定义 |
| [线性代数与矩阵分析](topic:fnd.math.linear) | 数学基础 | 矩阵乘、SVD/特征分解、张量形状与排序 | 架构经验与复杂度归本模块 |
| [微积分与最优化基础](topic:fnd.math.calculus)、[机器学习与优化](topic:fnd.ml.optimization) | 数学/方法基础 | 梯度、链式法则、条件数、随机优化 | 优化器/收敛分析归优化主题，本模块只讨论与架构/归一化的交互 |
| [注意力机制](topic:core.arch.attention) | 软关联/后续 | 卷积/RNN/注意力对比、序列架构中的内容路由 | Q/K/V、多头、掩码、KV 压缩数学归该主题 |
| [Transformer 块与归一化](topic:core.arch.block) | 软关联/交叉 | Pre-LN/Post-LN、RMSNorm、QK-Norm、残差流 | 本模块讲一般机制与谱系，块内工程细节归该主题 |
| [高效序列建模与长上下文架构](topic:core.arch.efficient) | 软关联/交叉 | S4/Mamba/线性注意力/混合架构的谱系与对偶 | 内核优化、KV 缓存、部署与服务细节归该主题 |
| [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq) | 先修（序列单元） | RNN/LSTM/GRU 基础与 BPTT | 本模块序列单元不重复门控基础 |
| [视觉表征与编码](topic:core.mm.vision) | 软关联 | CNN/ViT 归纳偏置、动态分辨率与视觉 token | 多模态编码器与系统设计归该主题 |
| [深度学习理论](topic:fnd.dl.theory) | 软关联/后续 | NTK、双下降、良性过拟合、grokking | 理论机制与现象定义归该主题，本模块引用其结论 |
| [数学与 AI 基础理论](path:foundations) | 岗位路径 | 架构与归一化作为深度学习核心阶段的基础 | — |

**跨方向边界原则。** 卷积/归一化/正则化/注意力块/序列架构（含 SSM/Mamba）的唯一归属在本主题；注意力的数学细节（Q/K/V、缩放点积、多头、掩码、KV 压缩）归 `core.arch.attention`；Transformer 块的系统实现与归一化放置归 `core.arch.block`；S4/Mamba/线性注意力的 kernel 优化、KV 缓存、长上下文服务归 `core.arch.efficient`；视觉多模态编码器归 `core.mm.vision`。跨主题引用用 `topic:`/`unit:` 链接，不复述核心推导。

## 学习路线与学习成果

**路线 A：零基础系统学。** 按 order 1 → 5 顺序阅读：先用手算卷积/池化与输出尺寸建立空间直觉，再推导 BN/LN/RMSNorm 与 Pre-LN/Post-LN，随后理解 Dropout/L2/增强，进入残差块与 CNN/RNN/Transformer 比较，最后学习线性注意力、S4/Mamba 与混合架构。每个单元先读“为什么”和“定义”，独立推导一条核心公式并做手算示例，再做自测。

**路线 B：已有视觉/序列工程经验。** 可直接从单元 2 的归一化轴与训练/推理差异、单元 4 的残差梯度与架构比较切入，回补单元 1 的感受野/尺寸公式与单元 3 的正则化边界；若关注大模型预训练，重点掌握 RMSNorm、Pre-LN、AdamW、Dropout 下降现象与数据规模背景；若关注长上下文推理，直接进入单元 5 的线性注意力/SSM 复杂度与混合架构。

**路线 C：研究入门。** 在 A/B 基础上重点推导：BN 梯度与尺度不变性、优化景观证据的局限、残差恒等路径、注意力复杂度与数据—先验权衡、线性注意力循环化、ZOH 离散化与长卷积核、Mamba 选择性与 SSD 对偶；随后延伸到 [深度学习理论](topic:fnd.dl.theory)、[高效序列建模与长上下文架构](topic:core.arch.efficient) 与 [Transformer 理论与分析](topic:core.arch.theory)。

**可观察的学习成果。** 完成本模块后，你应能：

1. **计算与设计**：给定输入尺寸/卷积参数计算输出尺寸、参数量与 MACs；设计一个带瓶颈与投影的残差块，或估算注意力在给定序列长度下的计算/显存；能写出归一化层的统计轴与训练/推理流程。
2. **推导与解释**：独立推导卷积平移等变、BN 对输入的梯度、Dropout 期望/方差与 L2 高斯先验对应、残差梯度路径、线性注意力循环化与 SSM 长卷积；能指出每条推导的前提与失效条件。
3. **诊断与权衡**：面对训练不稳定/验证差/长上下文吞吐瓶颈，能区分初始化、梯度、归一化统计、正则化、架构先验与数据问题，提出可验证的修改并设计对照实验。
4. **批判阅读**：读架构论文时能检查参数量/FLOPs、数据/增强、训练预算、评测协议与预印本身份，不把单点基准结果或“更通用架构”当作普遍规律。

**检查方式。** 每完成一个单元运行 `node scripts/theory-report.mjs` 检查结构问题；独立复算手算示例；用小尺寸张量/梯度检查验证卷积、归一化与残差实现；对架构结论做同预算（参数量/FLOPs/数据/训练步数）对照，并记录随机种子与方差。

## 研究前沿与开放问题

本模块的前沿不是“又发明一个归一化层”或“注意力取代一切”，而是**架构先验、训练配方与数据规模的重新匹配**。以下是来源库中可核验的 2024–2025 代表工作（区分同行评议、预印本与技术报告）：

- **序列架构与混合模型。** 2024 年 ICML 同行评议工作 [Mamba-2](source:mamba2-2024) 以结构化状态空间对偶把 SSM 与带结构化掩码的线性注意力统一为结构化矩阵收缩，并为硬件高效分块算法提供依据；2024 年预印本 [Jamba](source:jamba-2024) 将 Transformer 层、Mamba 层与 MoE 按比例交错，报告 256K 上下文下的吞吐与质量结果。2024 年 ICML 工作 [The Illusion of State in State-Space Models](source:illusion-state-ssm-2024) 从形式语言/状态跟踪角度指出 SSM 表达力限制，提醒“固定状态”不是“无限记忆”。开放问题：注意力层的最优比例/放置、状态维度与检索能力、长上下文外推、混合层与 MoE 的交互，以及线性复杂度在真实硬件上的端到端收益，仍需同预算受控实验与理论刻画。
- **大规模解码器配方与数据规模。** 2024 年技术报告 [Llama 3](source:llama3-2024) 将预训练数据扩展到 15T token 量级并延续 RMSNorm、SwiGLU、RoPE 等配方；结合 [LLaMA, 2023](source:llama-2023) 等公开配方，可以看到归一化/残差/注意力的模块设计趋于稳定，而数据规模、数据质量与训练策略成为主要杠杆（Dropout 在预训练中常设为 0 或极低）。这是技术报告中的工程经验，不是“架构不再重要”或“Dropout 普遍无效”的证明；不同规模、模态与微调阶段仍需单独消融。
- **视觉编码、分词与模块化设计。** 2024 年技术报告 [Qwen2-VL](source:qwen2vl-2024) 探索动态分辨率视觉 Transformer，2025 年预印本 [SigLIP 2](source:siglip2-2025) 报告多语言视觉-语言编码器在定位与稠密特征上的进展；2024 年预印本 [Byte Latent Transformer](source:blt-2024) 用动态字节分块替代固定 token 化，把表示粒度本身作为架构变量。它们共同说明：卷积的局部先验与注意力的全局路由并非二选一，token/patch 化、分辨率策略与混合模块是新的设计空间。开放问题：局部先验与全局注意力在固定算力下的最优配比、跨模态/跨分辨率的公平评测、长上下文与动态分块的系统成本。
- **归一化/正则化的边界与争议。** 归一化收益的来源仍有争议：原始 BN 论文强调内部协变量偏移，后续工作指出优化景观平滑/重参数化更关键（[Ioffe & Szegedy, 2015](source:ioffe-2015)；[Ba et al., 2016](source:ba-2016)；[Santurkar et al., 2018](source:santurkar-2018-bn)）。大模型中 RMSNorm/Pre-LN 的工程成功（[LLaMA, 2023](source:llama-2023)）与 BN 在卷积网络中的成功背景不同，尚缺乏跨架构、跨批量、跨精度的统一选择准则；同样，Dropout 在预训练中的下降、数据增强/Mixup/CutMix 在多模态与 LLM 中的适用性、标签平滑对校准/蒸馏的影响仍需按任务验证。

**总体开放问题。** ① 在固定数据与计算预算下，如何量化局部先验、全局注意力与状态压缩的边际收益，并预测混合架构的最优配置？② 残差/归一化的可训练性机制能否被严格刻画（不仅是经验上的景观平滑）？③ 深度网络优化隐式偏置与显式正则（Dropout、权重衰减、数据增强、标签平滑）如何共同决定泛化，尤其在过参数化与大规模数据下？④ 长上下文评估如何同时覆盖检索/复制/状态跟踪、长度外推、吞吐/显存与形式化表达力，避免被单一困惑度误导？⑤ 低精度训练、硬件内核与架构复杂度如何协同设计，使理论上的线性复杂度转化为真实端到端收益？

阅读前沿材料时，请区分：成熟共识（教材/多篇独立复现，如卷积定义、BN 前向公式）、经验规律（写明模型/数据/规模条件，如“ViT 在大规模预训练后超过 CNN”）、前沿预印本（标注 arXiv 与日期，如 Jamba、BLT）与存在争议的问题（如 ICS 机制、SSM 检索边界、混合架构最优比例）。

## 单元阅读顺序与检查方式

推荐按知识单元 order 顺序阅读，并配合自测与手算检查：

1. [卷积、池化与归纳偏置](unit:fnd.dl.architecture.conv-pooling)（order 1）——卷积核/权值共享、尺寸公式、平移等变与池化信息损失；检查：手算 $4\times4$ 卷积与池化、参数/MACs 对比、解释等变与不变的区别。
2. [批归一化、层归一化与 RMSNorm](unit:fnd.dl.architecture.normalization)（order 2）——BN 梯度、训练/推理统计量、LN/GroupNorm/RMSNorm 对比、Pre-LN/Post-LN、ICS 局限；检查：手算 BN/LN/RMSNorm、推导 BN 梯度、说明批量 1 与小批量失败条件。
3. [Dropout、权重衰减与数据增强](unit:fnd.dl.architecture.regularization)（order 3）——倒置 Dropout、集成/贝叶斯近似、L2 与高斯先验、AdamW、标签平滑、Mixup/CutMix、早停与大模型经验；检查：手算 Dropout 缩放、L2 更新与标签平滑梯度、比较正则化适用边界。
4. [残差块、注意力块与架构谱系](unit:fnd.dl.architecture.blocks-attention)（order 4）——残差梯度、瓶颈参数、CNN/RNN/Transformer 归纳偏置与复杂度、混合设计空间；检查：推导残差梯度与瓶颈参数、同预算下比较架构、批判“注意力更通用”的说法。
5. [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)（order 5）——线性注意力循环化、并行扫描、SSM 离散化/长卷积、S4/Mamba/Mamba-2、Jamba 与长上下文评估；检查：手算线性注意力与 SSM 核、解释选择性与 SSD 对偶、给出长上下文评测方案。

**跳读与回看建议。** 面向视觉/小样本部署可先读单元 1、2、4 并回到单元 3 的正则化与增强；面向大模型预训练可重点读单元 2、3、4 的归一化/RMSNorm、Pre-LN、正则化趋势与架构配方，再进入单元 5；面向长上下文系统可先读单元 5 的复杂度与混合架构，再回看单元 4 的注意力复杂度与 [高效序列建模与长上下文架构](topic:core.arch.efficient)。所有单元完成后，用每单元末尾的“覆盖检查”核对要点，再用 `node scripts/theory-report.mjs` 验证结构无缺项；若发现图表或公式渲染异常，检查 KaTeX 语法与 `$` 配对。
