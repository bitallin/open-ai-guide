---
uid: core.arch.block
kind: topic
title: Transformer 块与归一化
description: 从残差流、Pre-LN/Post-LN、LayerNorm/RMSNorm/QK-Norm 到 SwiGLU 前馈网络，解释 Transformer 块为何可堆叠、深层训练为何失稳，以及各组件如何协同。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

单个注意力层只负责在位置之间搬运信息。要让 Transformer 真正成为可堆叠的序列模型，还必须回答三个结构问题：每层的输出如何与前一层状态组合？子层输入的尺度如何保持可控？位置间的信息如何经过逐位置的加工？Transformer 块的回答是把**注意力子层**与**前馈网络子层**交替放在残差流上，并在连接处放置归一化。

这条设计看似只是几个公式的拼装，却决定了模型能否变深。残差给梯度一条近恒等通路，但归一化放在加法前还是加法后会改变乘积结构；LayerNorm 与 RMSNorm 的差异不只是省几个加法，还会改变均值信息的保留与计算成本；SwiGLU 用门控提升表达能力，却同时改变参数量与中间维度；QK-Norm 则把注意力 logits 的尺度从训练状态中解耦。学完本模块，你应能写出一个完整 Transformer 块的前向式，推导各子组件的梯度或参数代价，并诊断“深层 loss 不降”“训练后期 logits 爆炸”“同参数量下宽度/深度如何取舍”等具体问题。

本模块的唯一归属是**块内组合、归一化与逐位置 FFN**。注意力的 Q/K/V、softmax 与 KV 压缩在 [注意力机制](topic:core.arch.attention)；位置编码在 [位置编码与外推](topic:core.arch.position)；MoE 用专家替换 FFN 的结构在 [混合专家模型](topic:core.arch.moe)；优化器、学习率与混合精度训练配方在 [预训练优化](topic:core.pretrain.optim)。本模块不重复注意力内部计算，也不把工业训练配方当作块结构定理。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [残差流与块结构](unit:core.arch.block.residual) | 注意力与 FFN 如何通过加法组合？参数量与计算量主要花在哪里？ | Pre/Post-LN 结构对比、残差展开与梯度、参数/FLOPs 估算、残差流与探针/logit lens 的关系 |
| 2 | [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement) | 归一化放在残差前还是后？深层为何对初始化与 warmup 敏感？ | LayerNorm 雅可比、Post-LN/Pre-LN 梯度乘积、DeepNorm 缩放与初始化、失效诊断 |
| 3 | [LayerNorm、RMSNorm 与 QK-Norm](unit:core.arch.block.norm-type) | 归一化计算什么统计量？如何控制 logits 尺度与数值稳定？ | LN 与 RMSNorm 公式/导数/成本对比、QK-Norm 与温度、eps 与混合精度注意点 |
| 4 | [前馈网络、激活与 SwiGLU](unit:core.arch.block.ffn) | FFN 为什么占大量参数？门控如何改变容量与效率？ | 两层 FFN、ReLU/GELU/SiLU、GLU/SwiGLU、8/3 中间维推导、参数量与 FLOPs |

四个单元的关系是“骨架—稳定性—归一化算子—加工子层”。单元 1 建立块的结构和成本估算；单元 2 与 3 从不同层次处理归一化：前者问**放在哪里**、后者问**算什么**；单元 4 打开 FFN 黑箱。建议按顺序阅读：跳过单元 1 的参数核算，单元 4 的 8/3 倍推导会失去参照；跳过单元 3 的雅可比，单元 2 的深层梯度讨论只能停留在口号。

## 在技术演进主线中的位置

原始 Transformer 块由多头注意力、逐位置 FFN、残差连接与 Post-LN 组成。Post-LN 在每个子层相加之后归一化，使各层输入尺度一致，但深层网络的梯度路径被归一化雅可比反复夹住，训练对初始化与 warmup 敏感。Xiong 等（2020）系统分析后推广 Pre-LN：把归一化移到子层输入，主干保留未归一化的残差；随后 GPT-3 及 Llama 系模型普遍采用 Pre-RMSNorm、SwiGLU 与无偏置线性层。Pre-LN 改善了深层优化，却让最终隐藏状态的尺度随深度增长，因此需要 final LayerNorm/RMSNorm，部分模型还加入 QK-Norm、logit soft-capping 等尺度控制。

归一化类型也在变化：LayerNorm 同时减去均值并除以标准差，含缩放与偏移；RMSNorm 仅按均方根缩放，去掉了均值中心化与偏移，在大模型中效果可比且实现更省。FFN 从 ReLU/GELU 两层网络发展到 GLU/SwiGLU 门控变体，为保持参数量，中间维度从约 $4d$ 调到约 $\frac83d$。这些组件并非独立“最佳实践”：Pre-LN 的稳定性改变了对初始化的要求，SwiGLU 改变参数量与显存，QK-Norm 改变 logits 尺度，DeepNorm 则重新调整 Post-LN 的缩放。完整演化见 [Transformer 与模型架构主线](story:core.arch)。

## 先修、关联与岗位路线

硬先修是 [神经网络与反向传播](topic:fnd.dl.neural) 与 [注意力机制](topic:core.arch.attention)。需要掌握链式法则、矩阵维度、softmax 与残差梯度；如果对 LayerNorm 的导数或残差展开不熟，可在进入单元 2 前先看 [残差流与块结构](unit:core.arch.block.residual) 与 [神经网络基础](topic:fnd.dl.neural)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [注意力机制](topic:core.arch.attention) | 先修 | Q/K/V、缩放点积、掩码与 KV 压缩；本模块只把注意力视为子层 $F$ |
| [位置编码与外推](topic:core.arch.position) | 软关联 | 位置如何加到嵌入或 Q/K；块结构只处理残差与归一化 |
| [混合专家模型](topic:core.arch.moe) | 扩展 | 用稀疏专家替换 FFN 的同时改变参数、激活与通信，路由不属于普通块 |
| [预训练优化](topic:core.pretrain.optim) | 训练关联 | 学习率、权重衰减、梯度裁剪、混合精度如何与归一化/初始化交互 |
| [模型家族与结构设计](topic:core.arch.families) | 后续 | Llama、Qwen、Gemma 等如何在块级配方上组合这些组件并做消融 |

岗位路径上，本模块是预训练工程师、后训练工程师、推理优化工程师、算法研究员与 AI Infra 的基础知识。读 [Llama 式解码器配方](unit:core.arch.families.llama-recipe) 时可回查 RMSNorm、SwiGLU 与无偏置设计；读 [layer-norm 相关论文](story:core.arch) 时应区分“结构定义”“训练动力学分析”和“单模型报告”。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4：先写出不带归一化的残差块并展开三层前向，估算参数；再加入 Post-LN/Pre-LN，手算 LayerNorm 雅可比；然后比较 LayerNorm 与 RMSNorm 的数值输出；最后推导 SwiGLU 的 8/3 倍中间维。每读一个变体，都问“它改变了哪条梯度路径或哪部分参数”。

**路线 B（有 Transformer 使用经验）。** 可从单元 2 的深层不稳定切入，遇到 LayerNorm 雅可比回看单元 3，遇到 FFN 参数估算回看单元 1 与 4；同时对照 [预训练优化](topic:core.pretrain.optim) 的优化器与混合精度章节，区分结构问题与训练配方问题。

**路线 C（研究入门）。** 在完成 A 后重点精读单元 2 的归一化雅可比、单元 3 的 QK-Norm 与数值稳定、单元 4 的门控容量，并查找 2024 年以后关于深层稳定性与归一化位置的预印本/技术报告。设计实验时至少控制宽度/深度、学习率、初始化与训练 token，避免把“加了一个 norm 后小模型 loss 下降”直接归因于结构。

可观察成果：① 能写出 Pre-LN、Post-LN、DeepNorm 与 SwiGLU 的前向式并说明每项维度；② 能推导 LayerNorm 雅可比、残差梯度与注意力/FFN 参数主项；③ 能用数值例计算 LayerNorm/RMSNorm 输出、QK-Norm 前后 logits 与 SwiGLU 参数；④ 能根据梯度范数、激活方差和 logits 尺度诊断深层训练问题；⑤ 能解释“Pre-LN 总是更稳”“RMSNorm 只是近似 LayerNorm”“SwiGLU 中间维仍是 4d”等说法为何不准确。

## 研究前沿与开放问题

块结构的经典公式早已进入教材，但深层稳定性仍是开放问题。第一，**归一化位置与训练动力学的统一解释**：Pre-LN 保留恒等路径，但最终尺度漂移；Post-LN 每层归一化，但梯度路径被归一化雅可比调制；DeepNorm 通过残差缩放与初始化扩展深度。哪些结论能脱离特定初始化、优化器与数据分布而成立，目前仍缺少完整理论。第二，**现代稳定化工具箱的组合效应**：final norm、QK-Norm、logit soft-capping、无偏置线性层、权重衰减、Muon 等优化器改动相互作用，现有模型报告多为单模型/技术报告证据；[Qwen3（2025）](source:qwen3-2025)、[Llama 3（2024）](source:llama3-2024) 与 [OLMo 2（2024）](source:olmo2-2024) 公开了部分细节，但无法直接当成跨模型因果结论。第三，**数值精度与可扩展性**：FP8/BF16 训练中，LayerNorm 的方差累积、$1/\sigma$ 的放大、softmax 饱和与归一化位置如何共同限制稳定宽度/深度，需要面向硬件的误差分析。第四，**归一化的替代与统一**：RMSNorm、无参数归一化、QK-Norm、logit 软截断都在处理“尺度可控”，但它们控制的是残差流、Q/K 或输出 logits 的不同位置；能否用统一原则选择组合仍不明确。

开放问题包括：① 在给定量化精度与并行切分下，如何为超深模型选择归一化位置与初始化，使梯度与激活尺度同时受控？② Pre-LN 主干方差随深度的漂移如何影响表示几何、校准与长度泛化？③ SwiGLU 的容量提升与门控计算成本是否存在可预测的缩放律，不同激活函数在固定 FLOPs 下如何公平比较？④ QK-Norm 是否改变了注意力头的功能分工与可解释性，还是只抑制了异常值？⑤ 自动搜索每个块的归一化类型/位置/缩放能否在不同规模间迁移？这些问题在 [预训练优化](topic:core.pretrain.optim)、[模型家族与结构设计](topic:core.arch.families) 与 [Transformer 理论](topic:core.arch.theory) 中继续展开。

## 单元阅读顺序与检查方式

1. [残差流与块结构](unit:core.arch.block.residual)（order 1）——写出块结构、推导残差梯度展开，估算参数量与 FLOPs。
2. [Post-LN、Pre-LN 与归一化稳定性](unit:core.arch.block.norm-placement)（order 2）——手算 LayerNorm 雅可比，比较 Post/Pre 路径，说明 DeepNorm 的缩放条件。
3. [LayerNorm、RMSNorm 与 QK-Norm](unit:core.arch.block.norm-type)（order 3）——计算同一向量的 LN/RMSNorm 输出与梯度，解释 QK-Norm 对 logits 上界的作用。
4. [前馈网络、激活与 SwiGLU](unit:core.arch.block.ffn)（order 4）——比较 FFN 参数量，推导 8/3 倍中间维，手算一个 SwiGLU 输出。

检查方式：每个单元都独立完成手算例与自测题；若无法解释“为什么残差不能保证不爆炸”“为什么 Pre-LN 需要 final LN”“为什么 RMSNorm 去掉均值仍然有效”，应回到对应推导，而不是只记依赖。最后用一张图把注意力/FFN 子层、残差、归一化与参数预算连起来，确认能把结构公式转成训练与推理成本判断。
