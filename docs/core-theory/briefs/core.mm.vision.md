# 写作简报 · 视觉表征与编码

- 主题 ID：`core.mm.vision`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/vision.md`
- 单元目录：`src/content/handbook/core/mm/vision/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.block, fnd.dl.architecture
- 相关主题：core.mm.alignment, core.mm.vlm, sys.inf.serving, core.arch.efficient
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

视觉编码器把图像变为下游模型的 token 序列。ViT 确立 patch 化 Transformer 主干，NaViT 与 Qwen2-VL 走向任意分辨率与纵横比，寄存器 token 缓解高范数伪影；分辨率、token 数量与特征语义共同决定 VLM 的感知上限与推理成本。

## 本模块知识单元（按顺序写独立文件）

### 1. ViT：图像切块与 Transformer 主干（`core.mm.vision.vit`）
- 文件：`src/content/handbook/core/mm/vision/vit.md`
- order：1
- 摘要：ViT 将图像切成固定大小 patch，线性投影后加位置嵌入，直接送入 Transformer 编码器。它用大规模预训练弥补缺乏卷积归纳偏置的代价，成为现代视觉编码器的事实标准。
- 必须覆盖的要点：
  - 图像被切为 16×16 patch，展平并线性映射为 token 序列，再拼接分类 token
  - 缺少局部性与平移等变性先验，需要 JFT 等超大规模数据或有监督预训练
  - 计算复杂度随 patch 数平方增长，分辨率提高会迅速推高 token 数与显存
  - 输出可取自 CLS token（全局）或 patch token 序列（稠密定位与多模态输入）
- 绑定来源 ID：vit-2020

### 2. 动态分辨率与任意纵横比（`core.mm.vision.resolution`）
- 文件：`src/content/handbook/core/mm/vision/resolution.md`
- order：2
- 摘要：固定低分辨率会丢失小字与细节。NaViT 以序列打包支持混合分辨率，Qwen2-VL 用原生分辨率与 M-RoPE 处理任意尺寸，InternVL 采用动态高分辨率切块。
- 必须覆盖的要点：
  - NaViT 把多张不同尺寸图像的 patch 序列打包进同一批，避免 resize 与 padding
  - Qwen2-VL 保留原生分辨率视觉 token，并用多模态旋转位置编码（M-RoPE）建模时空位置
  - 动态切块会把大图拆成多个子图，显著增加视觉 token 数量与推理开销
  - 分辨率策略需与下游任务（OCR、细粒度定位、长文档）匹配，并控制 token 预算
- 绑定来源 ID：navit-2023、qwen2vl-2024

### 3. 寄存器 token 与视觉伪影（`core.mm.vision.registers`）
- 文件：`src/content/handbook/core/mm/vision/registers.md`
- order：3
- 摘要：Registers 发现 ViT 会把部分背景 patch 变成高范数异常 token 并损伤局部特征；加入不参与输出的寄存器 token 可吸收全局信息、改善稠密预测。
- 必须覆盖的要点：
  - 在有监督与自监督 ViT 中都观察到少数高范数“伪影”token，集中在低信息背景
  - 伪影 token 会干扰注意力分配，导致分割、深度等稠密任务出现异常高值
  - 方法是在输入序列追加可学习的 register token，训练后吸收全局聚合职责
  - 该现象提示视觉 token 存在冗余与分配不均，对 token 压缩与可解释性有影响
- 绑定来源 ID：registers-2023

### 4. 视觉 token 预算与编码器接口（`core.mm.vision.tokens`）
- 文件：`src/content/handbook/core/mm/vision/tokens.md`
- order：4
- 摘要：视觉编码器输出需接入 LLM：接口有 MLP 投影、Q-Former/重采样与交叉注意力。token 随分辨率与帧数膨胀，压缩、对齐与调度决定多模态成本与效果。
- 必须覆盖的要点：
  - MLP 投影保留全部 token，简单但对齐弱；重采样器压缩 token 但可能丢细节
  - 单张高分辨率图可达数千 token，长视频更会挤占上下文和 KV cache
  - token 合并、裁剪与动态路由可降本，但会牺牲 OCR 或小目标识别
  - 编码器冻结/解冻与特征层选择影响语义丰富度和对齐稳定性
- 绑定来源 ID：qwen2vl-2024、internvl-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vit-2020` · paper · 2020 · An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale — Dosovitskiy et al.；同行评议；ViT 将图像切 patch 后用 Transformer 编码 https://arxiv.org/abs/2010.11929
- `qwen2vl-2024` · paper · 2024 · Qwen2-VL: Enhancing Vision-Language Model's Perception of the World at Any Resolution — Wang et al.；技术报告/预印本；原生动态分辨率与 M-RoPE https://arxiv.org/abs/2409.12191
- `registers-2023` · paper · 2023 · Vision Transformers Need Registers — Darcet et al.；同行评议；发现高范数伪影 token 并引入寄存器 token https://arxiv.org/abs/2309.16588

单元绑定来源：
- `internvl-2023` · paper · 2023 · InternVL: Scaling up Vision Foundation Models and Aligning for Generic Visual-Linguistic Tasks — Chen et al.；同行评议；大规模视觉编码器与动态高分辨率分块 https://arxiv.org/abs/2312.14238
- `navit-2023` · paper · 2023 · Patch n' Pack: NaViT, a Vision Transformer for any Aspect Ratio and Resolution — Dehghani et al.；同行评议；序列打包与原生分辨率训练 https://arxiv.org/abs/2307.06304
- `qwen2vl-2024` · paper · 2024 · Qwen2-VL: Enhancing Vision-Language Model's Perception of the World at Any Resolution — Wang et al.；技术报告/预印本；原生动态分辨率与 M-RoPE https://arxiv.org/abs/2409.12191
- `registers-2023` · paper · 2023 · Vision Transformers Need Registers — Darcet et al.；同行评议；发现高范数伪影 token 并引入寄存器 token https://arxiv.org/abs/2309.16588
- `vit-2020` · paper · 2020 · An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale — Dosovitskiy et al.；同行评议；ViT 将图像切 patch 后用 Transformer 编码 https://arxiv.org/abs/2010.11929

## 技术演进上下文

- 阶段「问题背景」：计算机视觉、语音与语言长期由独立模型与任务管线处理，图像分类、检测、ASR 与 TTS 各自为政；跨模态信息无法共享表示，理解与生成割裂，人工特征与专用解码器难以利用大规模图文与音频数据。（局限：模态间缺少统一接口，任务迁移成本高，也无法做开放指令式的跨模态推理与生成。）
- 阶段「理论基础」：表示学习与对比目标把不同模态映射到共同嵌入空间，扩散与流匹配提供从噪声生成复杂分布的连续过程，自回归语言模型则通过离散 token 统一序列建模；这些理论共同回答“如何对齐”和“如何生成”两个基本问题。（局限：对比表示偏向全局语义、生成目标偏向像素/波形保真，两者目标不一致，统一建模缺少成熟理论。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：进阶 · 多模态与领域数据
- 大模型后训练工程师（`posttraining`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 感知、表征与交互基础
- 数学与 AI 基础理论（`foundations`）：进阶 · 强化学习与多模态基础

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
