# 写作简报 · 视频理解与生成

- 主题 ID：`core.mm.video`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/video.md`
- 单元目录：`src/content/handbook/core/mm/video/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.vision, core.mm.generation
- 相关主题：core.mm.unified, core.mm.audio, core.mm.eval, sys.inf.serving
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

视频多出时间维：理解侧从 VideoMAE 到长视频 LLM；生成侧有 3D 时空扩散（VDM、CogVideoX）与离散 token 自回归（VideoGPT），Sora 提出时空 patch 扩散 Transformer，VBench 做分解评估。

## 本模块知识单元（按顺序写独立文件）

### 1. 视频表征与长视频理解（`core.mm.video.understand`）
- 文件：`src/content/handbook/core/mm/video/understand.md`
- order：1
- 摘要：视频理解需要同时捕捉空间外观与时间动态。VideoMAE 用极高掩码率做自监督预训练，迫使模型学习运动线索；现代视频 LLM 则通过均匀抽帧、时空位置编码与长上下文处理分钟级视频。
- 必须覆盖的要点：
  - VideoMAE 对 90% 以上时空管状 patch 做掩码并重建，体现视频的高时间冗余
  - 视频分类常用稀疏采样与管状卷积/时空注意力，帧数决定运动建模能力
  - 视频 LLM 需把帧序列压成视觉 token，常用动态帧采样与 token 合并控制上下文
  - 长视频问答受限于 KV cache 与时间定位，需分层记忆或检索式抽帧
- 绑定来源 ID：videomae-2022、gemini15-2024

### 2. 时空扩散与潜空间视频生成（`core.mm.video.diffusion`）
- 文件：`src/content/handbook/core/mm/video/diffusion.md`
- order：2
- 摘要：视频扩散把 2D 去噪扩展到时间维：早期 VDM 用时空因子化 3D U-Net；CogVideoX 等转向潜空间 Transformer、3D VAE 与大规模训练，支持长视频。
- 必须覆盖的要点：
  - 3D U-Net 将空间注意力与时间注意力分离以降低计算复杂度
  - 潜空间视频扩散用 3D VAE 压缩帧间冗余，在压缩潜表示上做去噪
  - CogVideoX 使用 3D 因果 VAE 与专家 Transformer；HunyuanVideo 系统化数据与训练管线
  - 长视频需分段生成、拼接与一致性约束，显存随帧数线性或平方增长
- 绑定来源 ID：vdm-2022、cogvideox-2024

### 3. 自回归离散 token 与 Sora 路线（`core.mm.video.ar`）
- 文件：`src/content/handbook/core/mm/video/ar.md`
- order：3
- 摘要：另一条路线把视频离散为 token：VideoGPT 用 VQ-VAE 加自回归 Transformer；Sora 把视频视为时空 patch 做扩散生成。
- 必须覆盖的要点：
  - VideoGPT 用 VQ-VAE 将视频压缩为离散码本，再由 GPT 自回归预测
  - Sora 将视频与图像统一为时空 patch，训练扩散 Transformer 处理不同时长与分辨率
  - 自回归方法天然与 LLM 统一词表契合，但长序列误差累积且时序一致性弱
  - “世界模拟器”主张需以物理一致性、因果与长时推演实验检验，存在争议
- 绑定来源 ID：videogpt-2021、sora-2024

### 4. 视频生成评估与一致性（`core.mm.video.eval`）
- 文件：`src/content/handbook/core/mm/video/eval.md`
- order：4
- 摘要：视频质量难以用单一指标衡量。VBench 将评估分解为画质、主体一致性、运动合理性、物理与常识等维度，采用分项提示与自动打分；但自动指标与人类观感仍有差距，物理与因果评估尤其薄弱。
- 必须覆盖的要点：
  - 评估维度包括感知质量、时序一致性、运动幅度、对象关系与美学
  - 自动 VLM 打分可扩展但存在位置偏差、提示偏差与自我偏好
  - 生成模型会过拟合基准提示分布，需隐藏测试集与人工盲评
  - 视频评估应同时报告失败案例：静止画面、闪烁、物理违背与主体漂移
- 绑定来源 ID：vbench-2023、sora-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vdm-2022` · paper · 2022 · Video Diffusion Models — Ho et al.；同行评议；时空因子化 3D U-Net 视频扩散 https://arxiv.org/abs/2204.03458
- `sora-2024` · report · 2024 · Video generation models as world simulators — OpenAI；工程报告（一手）；时空 patch 与扩散 Transformer 生成可变时长视频 https://openai.com/index/video-generation-models-as-world-simulators/
- `vbench-2023` · paper · 2023 · VBench: Comprehensive Benchmark Suite for Video Generative Models — Huang et al.；同行评议；16 维度分解式视频生成评估 https://arxiv.org/abs/2311.17982

单元绑定来源：
- `cogvideox-2024` · paper · 2024 · CogVideoX: Text-to-Video Diffusion Models with An Expert Transformer — Yang et al.；预印本；3D 变分自编码器与专家 Transformer 文生视频 https://arxiv.org/abs/2408.06072
- `gemini15-2024` · paper · 2024 · Gemini 1.5: Unlocking multimodal understanding across millions of tokens of context — Gemini Team；技术报告/预印本；百万级 token 上下文与长视频理解 https://arxiv.org/abs/2403.05530
- `sora-2024` · report · 2024 · Video generation models as world simulators — OpenAI；工程报告（一手）；时空 patch 与扩散 Transformer 生成可变时长视频 https://openai.com/index/video-generation-models-as-world-simulators/
- `vbench-2023` · paper · 2023 · VBench: Comprehensive Benchmark Suite for Video Generative Models — Huang et al.；同行评议；16 维度分解式视频生成评估 https://arxiv.org/abs/2311.17982
- `vdm-2022` · paper · 2022 · Video Diffusion Models — Ho et al.；同行评议；时空因子化 3D U-Net 视频扩散 https://arxiv.org/abs/2204.03458
- `videogpt-2021` · paper · 2021 · VideoGPT: Video Generation using VQ-VAE and Transformers — Yan et al.；预印本；VQ-VAE 离散视频 token 与自回归生成 https://arxiv.org/abs/2104.10157
- `videomae-2022` · paper · 2022 · VideoMAE: Masked Autoencoders are Data-Efficient Learners for Self-Supervised Video Pre-Training — Tong et al.；同行评议；高比例掩码的视频自监督预训练 https://arxiv.org/abs/2203.12602

## 技术演进上下文

- 阶段「核心瓶颈」：VLM 受限于视觉 token 接口与分辨率，高分辨率与长视频使 token 数爆炸；对比编码缺乏细粒度语义，模型依赖语言先验产生幻觉；理解与生成的表示目标冲突，多模态评估又缺少覆盖组合推理、幻觉与安全的可靠基准。（局限：token 成本、表示冲突、数据偏差与评测失真相互叠加，单靠增大模型或分辨率难以解决。）
- 阶段「当前主流」：当前主流是“强视觉编码器 + 指令微调 VLM”（Qwen-VL、InternVL、LLaVA 系列）与“DiT/流匹配 + 高质量数据”的图像视频生成栈（SD3、CogVideoX、HunyuanVideo），语音采用 Whisper 类 ASR 加语音 LLM，机器人采用 OpenVLA/π0，端侧部署 MiniCPM-V/SmolVLM 类小模型。（局限：多数系统仍按模态或任务分立，跨模态联合记忆与长时一致性不足，推理成本高且评测难对齐真实体验。）
- 阶段「前沿探索」：2025–2026 前沿包括：混合自回归/扩散的统一任意到任意模型（Transfusion、Janus、Qwen2.5-Omni）、可交互全双工语音（Moshi）、长视频与世界模型、多模态推理强化学习、VLA 基础模型（Gemini Robotics）以及面向幻觉、偏差与安全的新评估。（局限：统一多模态的训练数据与算力门槛极高，世界模型主张与多模态推理能力仍缺严格证据，安全防护落后于能力扩展。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 语音、视频与生成
- 具身智能算法工程师（`embodied`）：核心阶段 · 视觉语言行动模型

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
