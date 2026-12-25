---
uid: core.mm.generation
kind: topic
title: 扩散、流匹配与生成模型
description: 从 DDPM 前向加噪与反向去噪，到 LDM 潜空间扩散、DiT/MMDiT 与流匹配/Rectified Flow 少步生成，系统梳理生成目标、条件注入、CFG、采样与成本。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

生成模型要从噪声或简单分布出发，生成符合数据分布且满足文本/图像条件的样本。扩散模型把生成拆成很多步小幅去噪：训练目标是预测每一步的噪声或速度，采样则是逐步积分。它稳定、可控、易条件化，但采样步数多、计算贵；因此出现了潜空间扩散（先压缩到低维 latent 再扩散）、Transformer 主干（DiT/MMDiT）、流匹配与 Rectified Flow（学习更直的速度场、支持少步采样），以及少步蒸馏/一致性方法。核心问题包括：目标函数如何从变分下界推导到简化噪声回归；条件（文本、类别、控制图）如何注入；分类器自由引导（CFG）为什么提高对齐但降低多样性；模型规模、patch 化与数据如何影响生成质量与训练成本。

本模块让读者掌握四类核心机制：DDPM 的前向闭式与反向噪声预测；LDM 的 VAE 压缩、交叉注意力条件与 CFG；DiT 的 patch 化、adaLN-Zero 与 MMDiT；流匹配与 Rectified Flow 的插值路径、速度回归与少步采样。学完应能推导训练/采样公式与手算小例，比较扩散与流匹配、U-Net 与 DiT、像素空间与潜空间的代价，解释 CFG、采样器、步数与引导强度的取舍，并诊断伪影、模式缺失与条件忽略。

本模块只讲**图像/视频生成的基础目标与架构**；图像/视频的具体系统在 [视频理解与生成](topic:core.mm.video)，统一多模态与自回归/扩散混合在 [统一多模态与任意到任意](topic:core.mm.unified)，视觉编码与 VLM 在 [视觉表征与编码](topic:core.mm.vision) 与 [视觉语言模型](topic:core.mm.vlm)，多模态评估在 [多模态评估](topic:core.mm.eval)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [DDPM：前向加噪与反向去噪](unit:core.mm.generation.ddpm) | 扩散目标如何推导？ | 前向闭式、变分下界到噪声预测损失、反向均值/方差、SDE/得分视角、采样步骤 |
| 2 | [潜空间扩散、条件注入与 CFG](unit:core.mm.generation.ldm) | 如何降成本并加条件？ | VAE 压缩、交叉注意力/时间步嵌入、无分类器引导、条件尺度与多样性 |
| 3 | [DiT、扩展规律与 MMDiT](unit:core.mm.generation.dit) | Transformer 如何取代 U-Net？ | patch 化、adaLN-Zero、DiT 规模缩放、MMDiT 多模态 token 与条件融合 |
| 4 | [流匹配、Rectified Flow 与少步生成](unit:core.mm.generation.flow) | 能否用更直路径少步采样？ | 线性/最优传输插值、速度场目标、CFG 与引导、少步蒸馏与误差累积 |

四单元按“噪声预测目标 → 潜空间与条件 → Transformer 架构 → 连续流与少步”递进。主线是**目标—路径—采样器**：先学扩散如何学习去噪分布，再看如何压缩与条件化，最后看连续时间速度场如何用更直的路径换取少步生成；所有比较都应控制数据、参数、训练算力与采样步数。

## 在技术演进主线中的位置

2020 年 [DDPM](source:ddpm-2020) 给出简化的噪声预测目标与高质量图像生成；2021 年 [LDM](source:ldm-2021) 将扩散移入 VAE 潜空间并用交叉注意力引入文本/类别条件，大幅降低计算；2022 年 [DiT](source:dit-2022) 用 patch 化 Transformer 替代 U-Net 并展示清晰的规模缩放；2022 年流匹配/[Rectified Flow](source:flowmatching-2022) 提出连续速度场与更直路径，推动少步采样；2024 年 [SD3](source:sd3-2024) 等把 MMDiT 与 Rectified Flow 结合，成为文生图主流配方；视频侧 Sora/CogVideoX 把潜空间扩散扩展到时空。完整脉络见 [多模态演进主线](story:core.mm)。

## 先修、关联与岗位路线

先修是 [深度学习基础：生成模型](topic:fnd.dl.diffusion)、[概率与统计基础](topic:fnd.math.probability)、[Transformer 架构与注意力机制](topic:core.arch.attention) 与 [视觉表征与编码](topic:core.mm.vision)；需要理解高斯分布、KL/变分界、交叉熵、马尔可夫链与自注意力。若对 VLM 条件融合不熟，可并行读 [视觉语言模型](topic:core.mm.vlm)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [深度学习基础：生成模型](topic:fnd.dl.diffusion) | 先修 | 生成建模、VAE/GAN/扩散直觉；本模块深入公式与架构 |
| [视觉表征与编码](topic:core.mm.vision) | 先修 | VAE/图像 patch 与 token 预算；本模块用于潜空间与 DiT patch 化 |
| [视觉语言模型](topic:core.mm.vlm) | 交叉 | 文本编码器、交叉注意力与条件融合 |
| [视频理解与生成](topic:core.mm.video) | 应用 | 时空扩散、3D VAE 与一致性；本模块提供 2D 生成基础 |
| [统一多模态模型](topic:core.mm.unified) | 前沿 | AR+扩散混合、统一编码与生成 |

岗位路径上，本主题是图像/视频生成算法、多模态基础模型与推理加速岗位的核心；评估与安全岗位需理解采样/引导对质量与专利/风格风险的影响。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4 阅读。手推 DDPM 前向均值/方差与简化噪声损失；手算一步反向均值；计算潜空间压缩前后 token/显存；推导 CFG 的分数组合并解释引导系数 $w$ 如何增强条件；比较流匹配线性插值与扩散噪声路径的采样步数。

**路线 B（已有生成经验）。** 从现象切入：生成模糊/细节差→单元 1/2（VAE 压缩与步数）；条件不跟随→单元 2 CFG/数据；高分辨率训练不稳→单元 3 patch/adaLN；采样慢→单元 4 流匹配/少步蒸馏。检查目标、噪声日程、条件注入、引导与采样器。

**路线 C（研究入门）。** 对照 [DDPM](source:ddpm-2020)、[LDM](source:ldm-2021)、[DiT](source:dit-2022)、[SD3](source:sd3-2024) 与流匹配指南，梳理噪声/速度参数化、架构、数据与评估协议；设计控制参数量、训练步数、分辨率与采样步数的消融。

可观察学习成果：① 能推导 DDPM 前向闭式、反向均值与简化损失，解释噪声日程与采样方差；② 能说明 LDM 的 VAE 压缩、交叉注意力与 CFG 机制及代价；③ 能比较 DiT/MMDiT 与 U-Net 的 patch 化、条件注入和缩放行为；④ 能推导流匹配速度回归、Rectified Flow 路径与少步采样误差；⑤ 能按数据/算力/延迟/质量选择扩散或流匹配配方并设计评估。

## 研究前沿与开放问题

- **少步与一步生成。** 蒸馏、一致性模型、Rectified Flow reflow 与对抗/流匹配混合可大幅减少采样步数；但多样性、模式覆盖、训练复杂性与条件跟随的权衡仍缺统一评测。
- **Transformer 架构与缩放。** DiT/MMDiT 展示了清晰缩放，但长序列注意力、patch 大小、文本编码器与多模态条件融合仍有大量设计空间；缩放律是否跨数据/分辨率成立需验证。
- **数据、版权与评估。** 生成质量高度依赖数据清洗、文本描述与美学筛选；版权/许可、隐私、风格模仿与 benchmark 过拟合、自动指标与人类偏好差距都是关键争议。
- **可控生成与安全。** 空间条件、编辑、角色一致性与安全过滤需要额外控制信号与检测；对抗提示、深度伪造与水印/溯源仍不成熟。

开放问题：① 流匹配与扩散在相同算力/数据下何时有本质优势？② 少步生成如何保持模式覆盖与多样性？③ Transformer 与卷积/注意力混合架构的最优折中是什么？④ 如何建立抗污染、可复现、跨分辨率与跨文化的生成评估？这些问题连接 [视频生成](topic:core.mm.video)、[统一多模态](topic:core.mm.unified)、[生成式评估](topic:core.mm.eval) 与 [VLM](topic:core.mm.vlm)。

## 单元阅读顺序与检查方式

1. [DDPM：前向加噪与反向去噪](unit:core.mm.generation.ddpm)（order 1）——手推损失与一步采样。
2. [潜空间扩散、条件注入与 CFG](unit:core.mm.generation.ldm)（order 2）——计算潜空间成本并推导 CFG。
3. [DiT、扩展规律与 MMDiT](unit:core.mm.generation.dit)（order 3）——设计 patch/条件注入并分析缩放。
4. [流匹配、Rectified Flow 与少步生成](unit:core.mm.generation.flow)（order 4）——手算插值速度与少步误差。

完成标准：为给定分辨率/数据/延迟目标写一份生成模型方案（VAE 压缩率、主干、目标/路径、条件注入、CFG、采样步数与评估），并能解释至少三个会导致“自动分数高但样品质差/多样性差”的机制。若只会说“用扩散模型”，回到单元 1–4 重学。
