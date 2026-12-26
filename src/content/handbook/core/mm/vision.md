---
uid: core.mm.vision
kind: topic
title: 视觉表征与编码
description: 从 ViT 切块与 Transformer 主干出发，理解动态分辨率、寄存器 token 与视觉 token 预算，掌握视觉编码器如何变成下游 VLM 可消费的 token 序列。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

多模态模型的第一道关卡是“图像如何进入语言模型”。图像是连续、二维、分辨率可变的像素阵列，而 Transformer 与 LLM 期望一维 token 序列。视觉编码器要决定：把图像切成多大、多密的 patch；用怎样的位置编码保留二维结构；如何处理不同纵横比与高分辨率细节；以及最终保留多少 token 交给 LLM。固定低分辨率会丢失小字和局部关系，盲目提高分辨率会让 token 数与注意力成本平方增长；不同接口（MLP 投影、Q-Former、交叉注意力）又决定视觉信息以什么粒度进入语言模型。

本模块建立视觉表征的基本认知：ViT 的切块、位置嵌入与全局注意力怎样工作；NaViT/Qwen2-VL/InternVL 怎样支持动态分辨率与任意纵横比；寄存器 token 如何缓解高范数背景伪影；视觉 token 预算、接口设计与编码器冻结/解冻如何影响多模态性能与推理成本。学完应能计算给定图像尺寸与 patch 大小下的 token 数与注意力复杂度，能比较原生分辨率、动态切块与重采样接口的取舍，能诊断小字识别、细粒度定位与长视频/多图场景中的 token 瓶颈。

本模块只讲**视觉编码与 token 化**；视觉-语言对齐的目标与对比学习在 [对比学习与跨模态对齐](topic:core.mm.alignment)，VLM 架构与指令微调在 [视觉语言模型架构与训练](topic:core.mm.vlm)，生成式多模态在 [生成模型：扩散与流](topic:core.mm.generation)，多模态评估在 [多模态评估](topic:core.mm.eval)。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [ViT：图像切块与 Transformer 主干](unit:core.mm.vision.vit) | 如何把图像变成序列并编码？ | patch 展平线性投影、CLS/池化、位置嵌入、全局注意力、归纳偏置与规模前提 |
| 2 | [动态分辨率与任意纵横比](unit:core.mm.vision.resolution) | 固定输入为何限制细节？ | NaViT 序列打包、Qwen2-VL 原生分辨率与 M-RoPE、InternVL 动态切块与 token 预算 |
| 3 | [寄存器 token 与视觉伪影](unit:core.mm.vision.registers) | 高范数异常 token 从哪来？ | 寄存器 token 吸收全局信息、改善注意力与局部特征、对稠密预测和 VLM 的影响 |
| 4 | [视觉 token 预算与编码器接口](unit:core.mm.vision.tokens) | 视觉特征怎样接入 LLM？ | MLP 投影、Q-Former/重采样器、交叉注意力、token 压缩与冻结/解冻权衡 |
| 5 | [视觉 token 压缩与多模态推理效率](unit:core.mm.vision.compress) | 如何在不丢关键信息的前提下降低视觉 token 成本？ | 成本模型、重采样/裁剪/合并、嵌套表示、动态分辨率与编码器解耦、分层评估 |

五单元从“标准 ViT 主干 → 变分辨率 → 伪影与表示质量 → 接口与预算 → 压缩与效率”展开。它们共同回答一个工程核心问题：在给定视觉编码器与 LLM 的预算下，**哪些信息被保留、哪些被压缩、哪些根本进不了语言模型**。

## 在技术演进主线中的位置

2020 年 [ViT](source:vit-2020) 证明纯 Transformer 在大规模预训练下可超越卷积网络，并确立 patch token 范式。2023 年 [Registers](source:registers-2023) 发现无寄存器时背景 token 会出现高范数异常，提出用小数量寄存器 token 吸收全局信息；[NaViT](source:navit-2023) 把不同尺寸图像打包成变长序列训练。2024 年 [Qwen2-VL](source:qwen2vl-2024) 用原生分辨率与 M-RoPE 支持任意尺寸图像/视频，[InternVL](source:internvl-2023) 采用动态高分辨率切块；同时 Q-Former、重采样器等接口把 token 压缩与 LLM 适配结合。多模态数据与模型规模迅速扩大，但高分辨率小字、文档理解、细粒度计数与长视频仍是明显短板，相关任务见 [视觉语言模型架构](topic:core.mm.vlm) 与 [多模态评估](topic:core.mm.eval)。

## 先修、关联与岗位路线

先修是 [Transformer 架构与注意力机制](topic:core.arch.attention) 与 [视觉基础：卷积、感受野与表征](topic:fnd.dl.architecture)；需要理解自注意力复杂度、位置编码、softmax 与归一化。若对对比学习目标不熟，可并行读 [对比学习与跨模态对齐](topic:core.mm.alignment)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 架构与注意力机制](topic:core.arch.attention) | 先修 | 自注意力、位置编码与复杂度；本模块将其作用于图像 patch |
| [对比学习与跨模态对齐](topic:core.mm.alignment) | 相邻 | CLIP/ALIGN/SigLIP 如何训练视觉—文本共享表示 |
| [视觉语言模型架构与训练](topic:core.mm.vlm) | 下游 | 编码器输出怎样与 LLM 拼接、微调与指令跟随 |
| [多模态评估](topic:core.mm.eval) | 评测 | 分辨率/细节能力如何测量，幻觉与偏差如何诊断 |
| [效率与推理加速](topic:core.arch.efficient) | 成本 | 注意力与 KV cache 优化；本模块讨论视觉 token 与编码器开销 |

岗位路径上，本主题是多模态算法工程师、视觉/文档理解研究员、推理部署岗位的基础；评估与数据岗位也需理解 token 预算对基准分数的影响。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4→5 阅读。手算一张 $336\times336$ 图像在 patch=14 下的 token 数，以及加入 CLS/寄存器后的序列长度；比较固定 224 输入与动态高分辨率在同样 token 预算下保留的细节；推导注意力随 token 数变化的复杂度；为一个 VLM 估算视觉 token 在总上下文与 KV cache 中的占比。

**路线 B（已有 VLM 经验）。** 从一次失败案例切入：小字/表格识别差→单元 2 与 4；背景伪影或注意力异常→单元 3；长视频/多图溢出→单元 4 预算与压缩；训练不稳定或视觉特征丢失→单元 1/4 的冻结与接口设计。逐项检查输入分辨率、patch 大小、位置编码、token 合并与语言模型上下文限制。

**路线 C（研究入门）。** 精读单元 2–4 论文，比较“提高分辨率”“增加编码器容量”“改进接口压缩”三条路线的收益与成本；结合 [多模态前沿](topic:core.mm.unified) 与 [具身多模态](topic:core.mm.embodied) 思考高分辨率、多帧与实时性约束。

可观察学习成果：① 能推导 ViT 的 patch 化、线性投影与注意力计算，并解释缺失卷积归纳偏置时为何依赖规模；② 能比较 NaViT 打包、Qwen2-VL 原生分辨率与 InternVL 切块的序列构造、位置编码与代价；③ 能解释寄存器 token 的作用、证据边界与对稠密任务的影响；④ 能计算视觉 token 预算、KV cache 与压缩比，并选择 MLP/Q-Former/交叉注意力接口；⑤ 能诊断 VLM 感知瓶颈并设计受控对照实验；⑥ 能建立视觉 token 成本模型，比较重采样、裁剪合并、嵌套表示与编码器解耦，并设计按任务分层的压缩评估。

## 研究前沿与开放问题

- **原生分辨率与 2D/3D 位置编码。** 任意纵横比、动态 patch 与视频时空位置编码如何统一，怎样避免长序列注意力爆炸同时保留局部细节，仍缺稳定范式。
- **视觉 token 压缩与信息保真。** token 重采样、合并、查询压缩与交叉注意力可降低 LLM 上下文成本，但压缩会损失哪些信息、如何自适应分配预算（文本多图/文档/视频），缺少可解释保证与统一评测。
- **表示伪影与可解释性。** 寄存器 token 缓解高范数伪影，但大规模编码器中的异常特征、全局与局部信息分离、可解释探针能否用于诊断 VLM 幻觉，仍在探索。
- **编码器训练策略。** 冻结、部分解冻、全量联合训练与多阶段对齐各有利弊；如何避免视觉能力遗忘、语言能力退化并控制训练成本，是大规模多模态训练的核心工程问题。

开放问题：① 动态分辨率与视频场景下，最优的 patch 划分与 token 分配是什么？② 压缩到极少视觉 token 时如何保持文字/细节推理？③ 编码器与 LLM 的表示空间如何对齐而不牺牲细粒度信息？④ 如何设计单变量对照，区分编码器、接口与语言模型的贡献？这些问题连接 [VLM 架构](topic:core.mm.vlm)、[多模态生成](topic:core.mm.generation)、[统一多模态模型](topic:core.mm.unified) 与 [多模态评估](topic:core.mm.eval)。

## 单元阅读顺序与检查方式

1. [ViT：图像切块与 Transformer 主干](unit:core.mm.vision.vit)（order 1）——手算 patch 序列长度、位置嵌入与注意力矩阵规模。
2. [动态分辨率与任意纵横比](unit:core.mm.vision.resolution)（order 2）——比较 NaViT/Qwen2-VL/InternVL 的输入构造与位置编码。
3. [寄存器 token 与视觉伪影](unit:core.mm.vision.registers)（order 3）——复述异常 token 现象、寄存器机制与证据边界。
4. [视觉 token 预算与编码器接口](unit:core.mm.vision.tokens)（order 4）——为一个多图文档任务计算 token 预算并选择接口。
5. [视觉 token 压缩与多模态推理效率](unit:core.mm.vision.compress)（order 5）——手算 KV/注意力成本，比较压缩族并设计分层评估。

完成标准：能为一个给定分辨率、patch 大小与 LLM 上下文限制的多图任务写出视觉 token 账本，并解释每个设计选择（是否动态分辨率、是否加寄存器、是否压缩、编码器是否冻结）的收益与风险；能在小例中计算注意力/投影参数量。如果只会说“分辨率越高越好”或“token 越少越省”，而不能量化细节损失与成本，回到单元 2–5 重学。
