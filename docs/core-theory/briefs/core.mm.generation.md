# 写作简报 · 扩散、流匹配与生成模型

- 主题 ID：`core.mm.generation`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/generation.md`
- 单元目录：`src/content/handbook/core/mm/generation/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.generative, fnd.math.probability
- 相关主题：core.mm.video, core.mm.unified, fnd.math.calculus, core.mm.eval
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

扩散模型逐步去噪建模分布：DDPM 给出简化目标，LDM 移到潜空间并交叉注意力条件化，DiT 用 Transformer 取代 U-Net。流匹配与 Rectified Flow 改用连续速度场与更直轨迹，配合 CFG 与少步蒸馏，构成当前图像/视频生成主流配方。

## 本模块知识单元（按顺序写独立文件）

### 1. DDPM：前向加噪与反向去噪（`core.mm.generation.ddpm`）
- 文件：`src/content/handbook/core/mm/generation/ddpm.md`
- order：1
- 摘要：DDPM 定义固定的马尔可夫前向过程逐步向数据加入高斯噪声，训练神经网络预测噪声并逐步反向去噪。其简化损失是去噪得分匹配的加权形式，使高保真生成可由单次回归目标训练。
- 必须覆盖的要点：
  - 前向过程按预定义 β_t 将数据变为近标准高斯噪声，可闭式采样任意时刻
  - 反向过程学习预测噪声 ε_θ，损失为噪声预测的均方误差的简单加权
  - 采样需迭代 T 步，步数与噪声调度决定质量与速度
  - 与得分匹配/ SDE 视角等价，为后续采样器加速与连续时间模型奠基
- 绑定来源 ID：ddpm-2020

### 2. 潜空间扩散、条件注入与 CFG（`core.mm.generation.ldm`）
- 文件：`src/content/handbook/core/mm/generation/ldm.md`
- order：2
- 摘要：LDM 先用自编码器把图像压缩到低维潜空间再做扩散，降低高分辨率成本；文本条件经交叉注意力注入 U-Net，CFG 用条件与无条件预测之差放大提示遵循。
- 必须覆盖的要点：
  - 感知压缩与生成建模解耦：VAE 负责重建，扩散在潜空间拟合分布
  - 交叉注意力把文本/类别嵌入注入中间特征层，实现多模态条件控制
  - CFG 采样公式为 ε_uncond + s·(ε_cond − ε_uncond)，s 越大越贴合提示但多样性下降
  - 潜空间尺寸、VAE 重建质量与 CFG 强度共同影响细节与伪影
- 绑定来源 ID：ldm-2021、cfg-2022

### 3. DiT、扩展规律与 MMDiT（`core.mm.generation.dit`）
- 文件：`src/content/handbook/core/mm/generation/dit.md`
- order：3
- 摘要：DiT 用 Transformer 替代 U-Net，把潜图切块为 token 并用 adaLN-Zero 注入条件，是扩散模型展示 scaling law 的里程碑。
- 必须覆盖的要点：
  - 潜图 patch 化后加位置编码，Transformer 块通过 adaLN-Zero 进行条件化
  - 缩放模型与计算量（GFLOPs）与 FID 呈稳定幂律，验证扩散也有 scaling law
  - MMDiT 为图像与文本保留独立权重流并在注意力层交互，改善文本渲染
  - Transformer 主干便于与 LLM 架构统一，也便于多模态联合训练
- 绑定来源 ID：dit-2022、sd3-2024

### 4. 流匹配、Rectified Flow 与少步生成（`core.mm.generation.flow`）
- 文件：`src/content/handbook/core/mm/generation/flow.md`
- order：4
- 摘要：流匹配回归条件速度场，学习噪声到数据的连续流 ODE；Rectified Flow 迭代拉直轨迹减少步数，Consistency Models 蒸馏少步生成，共同推动高效推理。
- 必须覆盖的要点：
  - Flow Matching 训练目标为匹配条件概率路径的速度场 u_t(x|c)，采样解 ODE
  - Rectified Flow 回归直线路径 x1−x0，并通过 reflow 让轨迹更直、步数更少
  - Consistency Model 学习同一条轨迹上任意点到起点的映射，实现单步或几步采样
  - 实际系统在外推质量、多样性、CFG 兼容与训练稳定性间权衡
- 绑定来源 ID：flowmatching-2022、rectifiedflow-2022

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ddpm-2020` · paper · 2020 · Denoising Diffusion Probabilistic Models — Ho et al.；同行评议；扩散模型现代形式与简化噪声预测目标 https://arxiv.org/abs/2006.11239
- `dit-2022` · paper · 2022 · Scalable Diffusion Models with Transformers — Peebles & Xie；同行评议；用 Transformer 替代 U-Net 并展示扩展规律 https://arxiv.org/abs/2212.09748
- `flowmatching-2022` · paper · 2022 · Flow Matching for Generative Modeling — Lipman et al.；同行评议；基于连续流的生成建模范式 https://arxiv.org/abs/2210.02747

单元绑定来源：
- `cfg-2022` · paper · 2022 · Classifier-Free Diffusion Guidance — Ho & Salimans；研讨会论文；无分类器引导的联合条件/无条件训练 https://arxiv.org/abs/2207.12598
- `ddpm-2020` · paper · 2020 · Denoising Diffusion Probabilistic Models — Ho et al.；同行评议；扩散模型现代形式与简化噪声预测目标 https://arxiv.org/abs/2006.11239
- `dit-2022` · paper · 2022 · Scalable Diffusion Models with Transformers — Peebles & Xie；同行评议；用 Transformer 替代 U-Net 并展示扩展规律 https://arxiv.org/abs/2212.09748
- `flowmatching-2022` · paper · 2022 · Flow Matching for Generative Modeling — Lipman et al.；同行评议；基于连续流的生成建模范式 https://arxiv.org/abs/2210.02747
- `ldm-2021` · paper · 2021 · High-Resolution Image Synthesis with Latent Diffusion Models — Rombach et al.；同行评议；潜空间扩散与交叉注意力条件注入 https://arxiv.org/abs/2112.10752
- `rectifiedflow-2022` · paper · 2022 · Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow — Liu et al.；同行评议；拉直概率流 ODE 以少步生成 https://arxiv.org/abs/2209.03003
- `sd3-2024` · paper · 2024 · Scaling Rectified Flow Transformers for High-Resolution Image Synthesis — Esser et al.；同行评议；MMDiT 与 rectified flow 的规模化文本到图像 https://arxiv.org/abs/2403.03206

## 技术演进上下文

- 阶段「问题背景」：计算机视觉、语音与语言长期由独立模型与任务管线处理，图像分类、检测、ASR 与 TTS 各自为政；跨模态信息无法共享表示，理解与生成割裂，人工特征与专用解码器难以利用大规模图文与音频数据。（局限：模态间缺少统一接口，任务迁移成本高，也无法做开放指令式的跨模态推理与生成。）
- 阶段「理论基础」：表示学习与对比目标把不同模态映射到共同嵌入空间，扩散与流匹配提供从噪声生成复杂分布的连续过程，自回归语言模型则通过离散 token 统一序列建模；这些理论共同回答“如何对齐”和“如何生成”两个基本问题。（局限：对比表示偏向全局语义、生成目标偏向像素/波形保真，两者目标不一致，统一建模缺少成熟理论。）
- 阶段「早期方法」：ViT 将 Transformer 引入视觉，CLIP/ALIGN 用大规模图文对比学习实现零样本识别，DDPM 与潜空间扩散 LDM 奠定图像生成，Whisper 以弱监督统一语音识别，Flamingo 与 BLIP-2 探索把视觉接入语言模型。（局限：多为专用模型或两阶段拼接，视觉接口简陋，分辨率固定，长视频与实时音频尚未覆盖。）
- 阶段「技术突破」：LLaVA 用视觉指令微调开启开源 VLM 范式，SigLIP/动态分辨率与 Qwen2-VL 提升感知，DiT 与 Rectified Flow 推动图像/视频生成可扩展化，Chameleon/Emu3 探索统一离散 token，RT-2 把 VLM 迁移到机器人动作，GPT-4o 与 Gemini 走向原生多模态。（局限：突破分散在不同路线，统一模型的能力常此消彼长；机器人数据稀缺，实时全模态推理成本仍然很高。）
- 阶段「方法分化」：对齐上分为对比学习（CLIP/SigLIP）与生成式/描述式对齐；生成上分为扩散/流匹配与自回归离散 token；架构上分为以 LLaVA/Qwen-VL 为代表的理解中心 VLM，以及 Chameleon、Janus、Transfusion 等统一模型与模块化任意到任意系统。（局限：各路线评测口径不同，难直接比较；统一模型在理解与生成之间、模块化系统在误差传播上面临权衡。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 语音、视频与生成
- 具身智能算法工程师（`embodied`）：核心阶段 · 视觉语言行动模型
- 数学与 AI 基础理论（`foundations`）：进阶 · 强化学习与多模态基础

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
