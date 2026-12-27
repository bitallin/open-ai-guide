---
uid: core.mm
kind: branch
title: 多模态与生成模型
description: 从视觉/音频编码与跨模态对齐，到 VLM、语音、视频、扩散/流匹配生成、统一任意到任意模型、具身智能与多模态评估，理解多模态表示、生成架构、训练数据与安全边界。
reviewed: "2026-12-24"
status: published
---

## 这个方向回答什么问题

多模态大模型要同时处理图像、文本、语音、视频与动作，并可能生成其中多种模态。它面临三组核心张力：**对齐方式**（CLIP 式对比学习把图文映射到共享空间，但偏重词袋匹配、组合/否定/关系弱；生成式/指令式对齐更灵活但需大规模数据）；**统一架构**（扩散/流匹配连续生成 vs 自回归离散 token，早期融合 vs 解耦编码器 vs 模块化拼接）；**理解与生成、能力与成本**（视觉/音频 token 数推高上下文与推理成本；高分辨率、长视频、实时语音对延迟/显存提出新约束；评估受幻觉、偏差与基准污染影响）。此外，具身智能把多模态理解转为动作（VLA），要求跨形态数据、实时控制与安全。

本方向要求读者建立多模态系统思维：能把一个多模态模型拆成编码器、连接器/对齐器、语言/生成骨干、解码器与训练数据/目标；解释 ViT/任意分辨率/register token、CLIP/SigLIP、Flamingo/Q-Former/LLaVA、Whisper/音频 codec/实时语音、视频时空建模、DDPM/LDM/DiT/流匹配、统一 token/混合架构、VLA/端侧模型与评估安全；估算视觉/音频/视频 token 与显存/延迟成本；识别幻觉、偏差、基准饱和与安全风险。学完后，你应能比较不同路线（对比 vs 生成、扩散 vs AR、统一 vs 模块化）的假设与代价，并为给定任务设计数据/架构/评估方案。

## 知识树：十一个主题的分工

本方向现有 11 个主题、45 个知识单元：

1. [视觉表征与编码](topic:core.mm.vision)——ViT、任意分辨率/纵横比（NaViT/Qwen2-VL）、register token、视觉 token 数量/语义/成本；理解视觉编码是 VLM 感知上限。
2. [对比学习与跨模态对齐](topic:core.mm.alignment)——InfoNCE/CLIP、ALIGN 噪声数据规模化、SigLIP sigmoid、对比目标的组合/否定/细粒度关系局限。
3. [视觉语言模型](topic:core.mm.vlm)——Flamingo 门控交叉注意力、BLIP-2 Q-Former、LLaVA 投影+指令微调、Qwen-VL 高分辨率/定位、Gemini/GPT-4o 原生多模态。
4. [语音与音频模型](topic:core.mm.audio)——Whisper 弱监督 ASR、AudioLM/VALL-E/Voicebox 离散 token 生成、音频 LLM、Moshi/GPT-4o 实时全双工、语义/声学表示与时延。
5. [视频理解与生成](topic:core.mm.video)——VideoMAE/长视频 LLM、3D 时空扩散（VDM/CogVideoX）、离散 token 自回归、Sora 时空 patch 扩散 Transformer、VBench 分解评估。
6. [扩散、流匹配与生成模型](topic:core.mm.generation)——DDPM、LDM 潜空间+交叉注意力、DiT、Rectified Flow/流匹配、CFG、少步蒸馏；连续生成主配方。
7. [统一多模态与任意到任意](topic:core.mm.unified)——离散 token 早期融合（Chameleon/Emu3）、解耦视觉编码（Janus）、AR+扩散混合（Show-o/Transfusion）、模块化任意到任意（NExT-GPT/Unified-IO 2）。
8. [3D 视觉、几何重建与空间场景](topic:core.mm.3d)——相机模型/多视图几何/手眼与时空标定、IMU 预积分与 VIO/SLAM、占用/TSDF 地图、NeRF/3DGS/开放词汇 3D 与仿真就绪资产。
9. [具身智能与端侧模型](topic:core.mm.embodied)——VLA/RT-1/RT-2/OpenVLA/Octo/π0、生成式动作（扩散/ACT/流匹配）、机器人数据与跨形态、灵巧操作/触觉、腿足全身控制、端侧小模型（Phi-3/MobileLLM/MiniCPM-V/SmolVLM）与实时闭环挑战。
10. [机器人物理控制、世界模型与安全](topic:core.mm.robot)——潜空间/视频世界模型与 MPC/MPPI 规划、Sim-to-Real（系统辨识/域随机化/数字孪生）、CBF/运行时授权/人机协作与安全案例。
11. [多模态评估、偏差与安全](topic:core.mm.eval)——MMBench/MMMU 综合、POPE 物体幻觉、HallusionBench 语言幻觉/视觉错觉、Gender Shades 偏差、MM-SafetyBench 图像诱导有害输出；基准饱和/污染/裁判偏差。

十一个主题按“视觉编码 → 对齐 → VLM → 语音/视频 → 生成 → 统一模型 → 3D 场景 → 具身/端侧 → 物理控制/安全 → 评估安全”排列。唯一归属：视觉编码/token 在 1，对比对齐/CLIP 在 2，VLM 架构/指令微调在 3，语音/音频在 4，视频理解/生成在 5，图像扩散/流匹配在 6，统一模型融合策略在 7，3D 几何/SLAM/场景表示在 8，VLA/动作策略/接触/运动/端侧部署在 9，世界模型/Sim-to-Real/物理安全在 10，评估/幻觉/偏差/安全在 11；扩散/流匹配数学的连续理论在 [生成模型基础](topic:fnd.dl.diffusion)，语言离散扩散在 [扩散语言模型](topic:core.arch.diffusion)，注意力/Transformer 组件在 [Transformer 与模型架构](topic:core.arch.attention)。

## 技术演进：从对比对齐到原生多模态与生成统一

2017 年 ViT 把图像切 patch 用 Transformer 编码，确立视觉 backbone；2020–2021 年 CLIP/ALIGN 以大规模图文对比学习（InfoNCE/sigmoid）建立共享嵌入与零样本能力，成为 VLM 的视觉塔基础；Flamingo 用门控交叉注意力处理交错图文，BLIP-2 用 Q-Former 压缩视觉 token，LLaVA 用投影层+视觉指令微调开启开源 VLM 范式；Qwen2-VL 等支持任意分辨率/动态 token、定位与多图/视频；Gemini 1.5/GPT-4o 走向原生多模态输入输出。

语音侧从专用 ASR（Whisper）走向离散音频 token 生成（AudioLM/VALL-E/Voicebox）与音频语言模型，再到实时全双工对话（Moshi/GPT-4o）；视频侧从 VideoMAE/视频 LLM 到 3D 时空扩散（VDM/CogVideoX）、离散 token 自回归与 Sora 的时空 patch 扩散 Transformer。生成侧 DDPM 简化扩散目标，LDM 移到潜空间并用交叉注意力条件化，DiT 用 Transformer 替代 U-Net；Rectified Flow/流匹配用更直的速度场路径与蒸馏实现少步生成，成为图像/视频生成主流。统一模型探索离散 token 早期融合（Chameleon/Emu3）、解耦编码（Janus）、AR+扩散混合（Show-o/Transfusion）与模块化任意到任意（NExT-GPT/Unified-IO 2）；具身侧 RT-1/RT-2/OpenVLA/Octo/π0 把 VLM 变成 VLA 输出动作，端侧小模型推动本地多模态。完整脉络见 [多模态与生成模型演进主线](story:core.mm)。

## 先修图、跨方向关联与岗位路线

硬先修：[Transformer 与模型架构](topic:core.arch.attention)、[Tokenization 与表示](topic:core.token.embedding)、[神经网络与反向传播](topic:fnd.dl.neural)、[生成模型基础](topic:fnd.dl.diffusion) 与概率/线性代数；语音/视频/具身部分还需信号处理/控制/强化学习基础（见 [强化学习基础](topic:core.rl.foundations) 与 [VLA/Agent](topic:core.rl.agentic)）。

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 与架构](topic:core.arch.attention) / [位置编码](topic:core.arch.position) | 先修 | 自/交叉注意力、位置/分辨率处理；视觉/音频/视频 token 进入 Transformer |
| [生成模型基础](topic:fnd.dl.diffusion) | 数学先修 | 扩散/流匹配/ELBO/score；本方向讲图像/视频/统一模型与多模态条件 |
| [预训练与数据](topic:core.pretrain.sources) | 数据 | 图文/视频/音频/机器人数据清洗、配比、许可与去重；多模态对齐/生成依赖数据规模/质量 |
| [语言扩散](topic:core.arch.diffusion) | 对比 | 离散扩散用于文本；本方向连续扩散/流匹配用于图像/视频/音频，AR+扩散混合见主题 7 |
| [强化学习与 Agent](topic:core.rl.agentic) | 具身/交互 | VLA/机器人策略/多轮工具；本方向讲 VLM 骨干、跨形态数据与端侧约束 |
| [评估与安全](topic:ev.eval.theory) | 评估 | 基准/裁判/红队；本方向处理多模态幻觉、偏差、图像诱导安全与基准污染 |
| [系统与推理](topic:sys.inf.kv) | 系统 | 视觉/音频 token 显存、长视频 KV、实时语音时延与端侧推理 |

岗位路径上，本方向是**多模态算法工程师**、**大模型算法研究员**、**具身智能/机器人算法工程师**、**AI 应用/Agent 工程师**与**评估/安全工程师**的核心或先修；预训练/数据/推理岗位需理解多模态 token/数据/系统约束。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5→6→7→8→9 阅读。为一张高分辨率图手算 patch 数/视觉 token/注意力和显存；推导 InfoNCE/CLIP 与 sigmoid 对齐；比较 Flamingo/Q-Former/LLaVA 的连接器；写出 DDPM/流匹配损失与条件化方式；比较统一模型的离散/连续/混合路线；为多模态幻觉/偏差设计评估。每步记录 token 数、参数/算力、数据规模与评估。

**路线 B（已有模型/应用经验）。** 从一次多模态项目故障切入：图像细节/OCR 差→1/3，检索/对齐弱→2，幻觉/空间/计数→3/9，语音时延/音质→4，视频长程/时空一致性→5，生成质量/可控/少步→6，统一模型冲突→7，机器人泛化/端侧延迟→8，基准/安全→9；对照 [生成模型基础](topic:fnd.dl.diffusion) 与 [Transformer](topic:core.arch.attention) 补先修。

**路线 C（研究入门）。** 精读 ViT/CLIP/SigLIP/Flamingo/BLIP-2/LLaVA/Qwen2-VL、Whisper/AudioLM/Moshi、VideoMAE/Sora/CogVideoX、DDPM/LDM/DiT/流匹配、Chameleon/Transfusion/Janus、RT-2/OpenVLA/π0、POPE/HallusionBench/MM-SafetyBench 等，记录数据/规模/架构/训练/评测与失效；设计可复现多模态实验，报告数据许可/污染/幻觉/偏差/安全。

可观察学习成果：① 能解释 ViT/动态分辨率/register token、CLIP/InfoNCE/SigLIP 的机制与局限；② 能比较 Flamingo/Q-Former/LLaVA/原生多模态与语音/视频模型架构；③ 能推导 DDPM/LDM/DiT/流匹配目标与条件生成、CFG/少步蒸馏；④ 能比较统一模型离散/连续/混合/模块化路线的表示冲突/生成质量/成本；⑤ 能分析 VLA/端侧模型的数据/泛化/延迟约束与多模态评估/幻觉/偏差/安全；⑥ 能反驳“CLIP 理解组合关系”“更多视觉 token 总是更好”“扩散与 AR 只是实现细节”“统一模型一定优于模块化”“多模态基准分数高就安全”等绝对化说法。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：9 主题 36 单元通过 `requires/related` 与 unit `order` 连接；主题页给单元分工，本页做方向综合与路线。
- **Technology Evolution**：一条主线 ViT/CLIP → VLM(Flamingo/BLIP-2/LLaVA) → 语音/视频 → 扩散/流匹配(LDM/DiT/Flow) → 统一模型/原生多模态 → 具身/端侧/评估；并行路线包括对比对齐 vs 生成对齐、连续扩散 vs 离散 AR、统一早期融合 vs 模块化拼接、理解中心 vs 原生全模态。
- **Prerequisite Graph**：数据硬先修（vision 需 arch/neural，alignment 需 vision/embedding，vlm 需 vision/alignment/llm，audio 需 signal/序列建模，video 需 vision/generation，generation 需 fnd.dl.diffusion/neural，unified 需 generation/vlm，embodied 需 vlm/RL，eval 需 vlm/video/audio）；页面自动展示传递闭包。
- **Learning Roadmap**：主题页顺序、`paths.json` 多模态/具身/应用/评估岗位阶段与 A/B/C 路线互链；每主题配手算/设计产出。
- **Learning Outcomes**：每主题 2–3 条“能力—可观察标准”，单元自测对齐；方向成果覆盖编码/对齐/架构/生成/统一/具身/评估，而非只记模型名。
- **Research Frontier**：2024+ 热点包括任意分辨率/动态视觉 token、原生多模态与实时语音/全双工、长视频理解/生成（时空 patch/扩散 Transformer）、流匹配/少步蒸馏、统一任意到任意模型（离散/连续/混合）、VLA/机器人基础模型与端侧小模型、多模态幻觉/偏差/安全/基准污染。**争议焦点**：对比对齐是否足以支撑组合/细粒度推理；扩散/流匹配与 AR 离散生成在统一模型中的冲突与最优融合；视觉/音频 token 成本与长上下文/长视频的缩放；统一模型是否牺牲单模态能力；VLA 数据/仿真到真实迁移与安全；多模态基准饱和/泄漏与 LLM judge 偏差。详见主题页、`docs/core-theory/research/core.mm.md` 与 [调研记录](source:qwen2vl-2024)。

## 单元阅读顺序与检查方式

方向内建议 1→9 主题顺序；若专注生成，完成 1/2/6/5/7 并与 [生成模型基础](topic:fnd.dl.diffusion) 互链；若专注 VLM/Agent，完成 1/2/3/8/9 与 [工具增强推理](topic:core.reasoning.tools) 互链；若专注语音/视频，完成 1/4/5/6；若专注评估/安全，完成 3/5/9 与 [评估安全](topic:ev.safe.mech) 互链。

检查方式：① 每主题独立完成自测与手算；② 为给定多模态任务设计数据/架构/训练/评估/安全方案，并给出 token/显存/延迟估算；③ 随机选一单元，说明先修、所属主题、演进阶段与相邻边界；④ 给出反例/失效（如 CLIP 组合失败、高分辨率视觉 token 爆炸、扩散生成不忠实/版权、统一模型模态干扰、VQA 基准泄漏、图像注入越狱），写出诊断与修正；⑤ 对照 `coverage.md`/QA 记录确认能识别真实缺口与证据等级。完成后，读者应能把“多模态模型”拆成编码/对齐/连接/生成/数据/评估的可检验设计，而不是只记住产品名或堆叠模态。
