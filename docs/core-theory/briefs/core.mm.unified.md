# 写作简报 · 统一多模态与任意到任意

- 主题 ID：`core.mm.unified`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/unified.md`
- 单元目录：`src/content/handbook/core/mm/unified/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.vlm, core.mm.generation, core.token.algorithms
- 相关主题：core.mm.audio, core.mm.video, core.mm.eval, core.arch.families
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

统一模型用一个网络理解与生成图像、文本、音频、视频与动作，路线有离散 token 早期融合（Chameleon、Emu3）、解耦视觉编码（Janus）、AR+扩散混合（Show-o、Transfusion）与模块化任意到任意（NExT-GPT、Unified-IO 2）。

## 本模块知识单元（按顺序写独立文件）

### 1. 离散 token 与早期融合（`core.mm.unified.discrete`）
- 文件：`src/content/handbook/core/mm/unified/discrete.md`
- order：1
- 摘要：Chameleon 将图像与文本编成统一离散词表做混合模态自回归；Emu3 主张下一 token 预测可覆盖文本、图像与视频；AnyGPT 用离散序列建模任意到任意。
- 必须覆盖的要点：
  - 图像经分词器转为离散码，文本与图像共享同一自回归目标与词表
  - 早期融合让跨模态注意力在浅层即可交互，减少独立塔之间的信息瓶颈
  - 视觉 tokenizer 的码本大小、压缩率与重建质量决定生成上限
  - 统一词表会造成模态间容量竞争，且图像 token 序列长、生成慢
- 绑定来源 ID：chameleon-2024、emu3-2024

### 2. 解耦编码与混合训练目标（`core.mm.unified.hybrid`）
- 文件：`src/content/handbook/core/mm/unified/hybrid.md`
- order：2
- 摘要：统一模型面临理解要语义、生成要高保真的表示冲突。Janus 解耦理解与生成的视觉编码器；Show-o 混合自回归与扩散；Transfusion 对文本用 AR、对图像用扩散损失。
- 必须覆盖的要点：
  - Janus 用 SigLIP 类编码做理解、VQ tokenizer 做生成，共享 LLM 但分离编码路径
  - Show-o 在单一 Transformer 中按模态切换 AR 与 mask 扩散式训练
  - Transfusion 在连续图像 patch 上加扩散头，保留离散文本的 AR 预测
  - 混合目标减少 tokenizer 语义损失的代价，但训练调度与损失平衡更复杂
- 绑定来源 ID：janus-2024、transfusion-2024

### 3. 模块化任意到任意与原生全模态（`core.mm.unified.anytoany`）
- 文件：`src/content/handbook/core/mm/unified/anytoany.md`
- order：3
- 摘要：NExT-GPT 用 LLM 连接编码器与扩散解码器做任意到任意；Unified-IO 2 自回归统一视觉、语言、音频与动作；GPT-4o 走向原生全模态。
- 必须覆盖的要点：
  - NExT-GPT 架构：模态编码器 → LLM 语义决策 → 模态解码器，可组合升级
  - Unified-IO 2 将定位、分割、深度、动作都转成 token，用统一目标训练
  - 原生全模态模型直接处理文本/图像/音频/视频输入并流式输出语音，延迟更低
  - 模块化系统灵活但误差跨阶段传播；原生系统集成度高但训练与数据门槛大
- 绑定来源 ID：nextgpt-2023、unifiedio2-2023

### 4. 统一架构的权衡与评测难题（`core.mm.unified.tensions`）
- 文件：`src/content/handbook/core/mm/unified/tensions.md`
- order：4
- 摘要：统一并不自动带来能力叠加：理解与生成争抢容量，模态数据量与质量不均，视觉 token 成本高。评测也尚未统一，需要同时衡量跨模态理解、生成保真、指令遵循与模态组合泛化。
- 必须覆盖的要点：
  - 多任务统一常导致单模态能力回退，需要在共享与专用参数间权衡
  - 图像/视频 token 数量远高于文本，统一上下文下的成本与延迟显著上升
  - 任意到任意评测缺乏覆盖多模态输入输出组合的标准基准
  - 早期融合、纯 AR、混合扩散各有取舍，尚无单一普遍最优路线
- 绑定来源 ID：chameleon-2024、lmr-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `chameleon-2024` · paper · 2024 · Chameleon: Mixed-Modal Early-Fusion Foundation Models — Chameleon Team；预印本；混合模态早期融合与统一离散 token 词表 https://arxiv.org/abs/2405.09818
- `emu3-2024` · paper · 2024 · Emu3: Next-Token Prediction is All You Need — Wang et al.；预印本；用统一离散 token 做文本、图像、视频的下一 token 预测 https://arxiv.org/abs/2409.18869
- `janus-2024` · paper · 2024 · Janus: Decoupling Visual Encoding for Unified Multimodal Understanding and Generation — Wu et al.；同行评议；理解与生成解耦视觉编码的统一模型 https://arxiv.org/abs/2410.13848

单元绑定来源：
- `chameleon-2024` · paper · 2024 · Chameleon: Mixed-Modal Early-Fusion Foundation Models — Chameleon Team；预印本；混合模态早期融合与统一离散 token 词表 https://arxiv.org/abs/2405.09818
- `emu3-2024` · paper · 2024 · Emu3: Next-Token Prediction is All You Need — Wang et al.；预印本；用统一离散 token 做文本、图像、视频的下一 token 预测 https://arxiv.org/abs/2409.18869
- `janus-2024` · paper · 2024 · Janus: Decoupling Visual Encoding for Unified Multimodal Understanding and Generation — Wu et al.；同行评议；理解与生成解耦视觉编码的统一模型 https://arxiv.org/abs/2410.13848
- `lmr-survey-2025` · survey · 2025 · Perception, Reason, Think, and Plan: A Survey on Large Multimodal Reasoning Models — Li et al.；综述；多模态推理模型的能力阶段与开放问题 https://arxiv.org/abs/2505.04921
- `nextgpt-2023` · paper · 2023 · NExT-GPT: Any-to-Any Multimodal LLM — Wu et al.；同行评议；LLM 连接多模态编码器与扩散解码器的任意到任意架构 https://arxiv.org/abs/2309.05519
- `transfusion-2024` · paper · 2024 · Transfusion: Predict the Next Token and Diffuse Images with One Multi-Modal Model — Zhou et al.；预印本；同一 Transformer 上语言用自回归、图像用扩散 https://arxiv.org/abs/2408.11039
- `unifiedio2-2023` · paper · 2023 · Unified-IO 2: Scaling Autoregressive Multimodal Models with Vision, Language, Audio, and Action — Lu et al.；同行评议；覆盖视觉、语言、音频与动作的统一自回归模型 https://arxiv.org/abs/2312.17172

## 技术演进上下文

- 阶段「核心瓶颈」：VLM 受限于视觉 token 接口与分辨率，高分辨率与长视频使 token 数爆炸；对比编码缺乏细粒度语义，模型依赖语言先验产生幻觉；理解与生成的表示目标冲突，多模态评估又缺少覆盖组合推理、幻觉与安全的可靠基准。（局限：token 成本、表示冲突、数据偏差与评测失真相互叠加，单靠增大模型或分辨率难以解决。）
- 阶段「技术突破」：LLaVA 用视觉指令微调开启开源 VLM 范式，SigLIP/动态分辨率与 Qwen2-VL 提升感知，DiT 与 Rectified Flow 推动图像/视频生成可扩展化，Chameleon/Emu3 探索统一离散 token，RT-2 把 VLM 迁移到机器人动作，GPT-4o 与 Gemini 走向原生多模态。（局限：突破分散在不同路线，统一模型的能力常此消彼长；机器人数据稀缺，实时全模态推理成本仍然很高。）
- 阶段「方法分化」：对齐上分为对比学习（CLIP/SigLIP）与生成式/描述式对齐；生成上分为扩散/流匹配与自回归离散 token；架构上分为以 LLaVA/Qwen-VL 为代表的理解中心 VLM，以及 Chameleon、Janus、Transfusion 等统一模型与模块化任意到任意系统。（局限：各路线评测口径不同，难直接比较；统一模型在理解与生成之间、模块化系统在误差传播上面临权衡。）
- 阶段「前沿探索」：2025–2026 前沿包括：混合自回归/扩散的统一任意到任意模型（Transfusion、Janus、Qwen2.5-Omni）、可交互全双工语音（Moshi）、长视频与世界模型、多模态推理强化学习、VLA 基础模型（Gemini Robotics）以及面向幻觉、偏差与安全的新评估。（局限：统一多模态的训练数据与算力门槛极高，世界模型主张与多模态推理能力仍缺严格证据，安全防护落后于能力扩展。）
- 阶段「开放问题」：开放问题聚焦：统一模型能否同时达到专用模型的理解与生成水平；视频生成是否真正学到物理与因果；VLA 在跨形态与长程任务上的数据效率与安全性；多模态幻觉、人口统计偏差与视觉提示注入如何可靠度量与缓解。（局限：基准快速饱和且存在污染，真实世界部署的数据与安全反馈仍稀缺，结论对模型版本高度敏感。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：前沿 · 开放研究议程
- 多模态算法工程师（`multimodal`）：核心阶段 · 语音、视频与生成
- 具身智能算法工程师（`embodied`）：前沿 · 具身基础模型与真实数据
- 数学与 AI 基础理论（`foundations`）：前沿 · 跨领域开放问题

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
