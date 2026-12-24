# 写作简报 · 语音与音频模型

- 主题 ID：`core.mm.audio`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/audio.md`
- 单元目录：`src/content/handbook/core/mm/audio/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.architecture, core.arch.block
- 相关主题：core.mm.unified, core.mm.video, core.mm.vlm, sys.inf.edge
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

音频模型从专用识别（Whisper 弱监督 ASR）走向离散 token 生成（AudioLM、VALL-E、Voicebox、CosyVoice），再到音频语言模型与实时全双工对话（Qwen-Audio、Moshi、GPT-4o）；关键问题是语义与声学表示、时延与轮次控制。

## 本模块知识单元（按顺序写独立文件）

### 1. Whisper 与大规模弱监督语音识别（`core.mm.audio.asr`）
- 文件：`src/content/handbook/core/mm/audio/asr.md`
- order：1
- 摘要：Whisper 用 68 万小时弱监督音频-文本训练编码器-解码器，把多语言转写、翻译与语言识别统一为多任务 token 预测，在噪声与跨域场景稳健，成为开源 ASR 基座。
- 必须覆盖的要点：
  - 输入为 30 秒对数梅尔谱，编码器下采样后由解码器自回归输出任务与文本 token
  - 用特殊 token 指定语种、转写/翻译、时间戳与无语音段，统一多任务
  - 弱监督数据规模巨大但标签噪声高，模型靠规模与多任务迁移获得鲁棒性
  - 长音频需滑窗拼接，时间戳与说话人分离需额外模块
- 绑定来源 ID：whisper-2022

### 2. 神经音频编解码与语音生成（`core.mm.audio.codec`）
- 文件：`src/content/handbook/core/mm/audio/codec.md`
- order：2
- 摘要：音频生成关键在表示：AudioLM 用语义与声学 token 分层续写；VALL-E 做零样本克隆；Voicebox、CosyVoice 用流匹配与语义 token 改进 TTS。
- 必须覆盖的要点：
  - 神经音频编解码器（如 SoundStream/EnCodec）将波形压缩为多码本离散 token
  - AudioLM 先生成粗粒度语义 token，再用声学 token 补细节，保证长期结构
  - VALL-E 以文本与 3 秒提示音频为条件自回归预测语音 token，实现零样本克隆
  - Voicebox 用流匹配非自回归生成并支持填隙编辑；CosyVoice 采用监督语义 token 提升稳定性
- 绑定来源 ID：audiolm-2022、valle-2023

### 3. 音频语言模型与统一理解（`core.mm.audio.llm`）
- 文件：`src/content/handbook/core/mm/audio/llm.md`
- order：3
- 摘要：Qwen-Audio 将音频编码器与 LLM 联合训练，覆盖识别、情感、音乐与环境声；AudioPaLM 把文本与离散音频 token 放进同一自回归模型，统一“听懂”和“说出”。
- 必须覆盖的要点：
  - 音频编码器输出经重采样/投影后作为 soft prompt 接入 LLM
  - 多任务音频指令数据覆盖语音、音乐、环境音与多轮对话，提升通用音频理解
  - AudioPaLM 用共享词表拼接文本与语音 token，可做语音翻译与语音对话
  - 音频 token 序列长、码率与上下文成本高，需要压缩与分层表示
- 绑定来源 ID：qwenaudio-2023、audiopalm-2023

### 4. 流式、全双工与实时语音对话（`core.mm.audio.realtime`）
- 文件：`src/content/handbook/core/mm/audio/realtime.md`
- order：4
- 摘要：实时语音要求低延迟、可打断与同时听说。Moshi 用 MoT 并行建模文本与语音双流实现全双工；Qwen2.5-Omni 与 GPT-4o 用端到端多模态模型做流式输出。
- 必须覆盖的要点：
  - 全双工意味着模型在听用户说话时同时生成语音，需要建模轮次与重叠语音
  - Moshi 用语义-声学双流与“内心独白”文本前缀提升语音生成质量与时延
  - 流式 TTS 依赖增量解码与轻量声码器，首包延迟是核心体验指标
  - 评估需同时看 ASR 质量、语音自然度、打断响应与对话连贯性
- 绑定来源 ID：moshi-2024、qwen25omni-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `whisper-2022` · paper · 2022 · Robust Speech Recognition via Large-Scale Weak Supervision — Radford et al.；同行评议；68 万小时弱监督多任务语音识别 https://arxiv.org/abs/2212.04356
- `valle-2023` · paper · 2023 · Neural Codec Language Models are Zero-Shot Text to Speech Synthesizers — Wang et al.；预印本；神经音频编解码器 + 自回归 TTS 与零样本克隆 https://arxiv.org/abs/2301.02111
- `moshi-2024` · paper · 2024 · Moshi: a speech-text foundation model for real-time dialogue — Défossez et al.；技术报告/预印本；全双工语音对话、语义-声学双流与流式合成 https://arxiv.org/abs/2410.00037

单元绑定来源：
- `audiolm-2022` · paper · 2022 · AudioLM: a Language Modeling Approach to Audio Generation — Borsos et al.；同行评议；语义与声学 token 分层建模音频生成 https://arxiv.org/abs/2209.03143
- `audiopalm-2023` · paper · 2023 · AudioPaLM: A Large Language Model That Can Speak and Listen — Rubenstein et al.；预印本；文本与离散音频 token 统一的自回归模型 https://arxiv.org/abs/2306.12925
- `moshi-2024` · paper · 2024 · Moshi: a speech-text foundation model for real-time dialogue — Défossez et al.；技术报告/预印本；全双工语音对话、语义-声学双流与流式合成 https://arxiv.org/abs/2410.00037
- `qwen25omni-2025` · paper · 2025 · Qwen2.5-Omni Technical Report — Qwen Team；技术报告/预印本；文本、图像、音频、视频任意输入与流式语音输出 https://arxiv.org/abs/2503.20215
- `qwenaudio-2023` · paper · 2023 · Qwen-Audio: Advancing Universal Audio Understanding via Unified Large-Scale Audio-Language Models — Chu et al.；技术报告/预印本；统一音频编码与多任务音频语言模型 https://arxiv.org/abs/2311.07919
- `valle-2023` · paper · 2023 · Neural Codec Language Models are Zero-Shot Text to Speech Synthesizers — Wang et al.；预印本；神经音频编解码器 + 自回归 TTS 与零样本克隆 https://arxiv.org/abs/2301.02111
- `whisper-2022` · paper · 2022 · Robust Speech Recognition via Large-Scale Weak Supervision — Radford et al.；同行评议；68 万小时弱监督多任务语音识别 https://arxiv.org/abs/2212.04356

## 技术演进上下文

- 阶段「问题背景」：计算机视觉、语音与语言长期由独立模型与任务管线处理，图像分类、检测、ASR 与 TTS 各自为政；跨模态信息无法共享表示，理解与生成割裂，人工特征与专用解码器难以利用大规模图文与音频数据。（局限：模态间缺少统一接口，任务迁移成本高，也无法做开放指令式的跨模态推理与生成。）
- 阶段「早期方法」：ViT 将 Transformer 引入视觉，CLIP/ALIGN 用大规模图文对比学习实现零样本识别，DDPM 与潜空间扩散 LDM 奠定图像生成，Whisper 以弱监督统一语音识别，Flamingo 与 BLIP-2 探索把视觉接入语言模型。（局限：多为专用模型或两阶段拼接，视觉接口简陋，分辨率固定，长视频与实时音频尚未覆盖。）
- 阶段「当前主流」：当前主流是“强视觉编码器 + 指令微调 VLM”（Qwen-VL、InternVL、LLaVA 系列）与“DiT/流匹配 + 高质量数据”的图像视频生成栈（SD3、CogVideoX、HunyuanVideo），语音采用 Whisper 类 ASR 加语音 LLM，机器人采用 OpenVLA/π0，端侧部署 MiniCPM-V/SmolVLM 类小模型。（局限：多数系统仍按模态或任务分立，跨模态联合记忆与长时一致性不足，推理成本高且评测难对齐真实体验。）
- 阶段「前沿探索」：2025–2026 前沿包括：混合自回归/扩散的统一任意到任意模型（Transfusion、Janus、Qwen2.5-Omni）、可交互全双工语音（Moshi）、长视频与世界模型、多模态推理强化学习、VLA 基础模型（Gemini Robotics）以及面向幻觉、偏差与安全的新评估。（局限：统一多模态的训练数据与算力门槛极高，世界模型主张与多模态推理能力仍缺严格证据，安全防护落后于能力扩展。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：进阶 · 多模态与领域数据
- 大模型后训练工程师（`posttraining`）：进阶 · 多模态与领域后训练
- 多模态算法工程师（`multimodal`）：核心阶段 · 语音、视频与生成
- 具身智能算法工程师（`embodied`）：前沿 · 安全与仿真到现实

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
