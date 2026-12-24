# 写作简报 · 视觉语言模型

- 主题 ID：`core.mm.vlm`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/vlm.md`
- 单元目录：`src/content/handbook/core/mm/vlm/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.vision, core.mm.alignment, core.arch.block
- 相关主题：core.mm.unified, core.mm.eval, core.reasoning.cot, core.posttrain.sft
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

视觉语言模型把图像编码器接到语言模型：Flamingo 用门控交叉注意力处理交错图文，BLIP-2 用 Q-Former，LLaVA 以投影加视觉指令微调开启开源范式；Qwen-VL 强化高分辨率与定位，Gemini 1.5 与 GPT-4o 转向原生多模态。

## 本模块知识单元（按顺序写独立文件）

### 1. 连接视觉与语言的架构谱系（`core.mm.vlm.arch`）
- 文件：`src/content/handbook/core/mm/vlm/arch.md`
- order：1
- 摘要：VLM 接口决定视觉信息如何进入 LLM：Flamingo 用 Resampler 与门控交叉注意力，BLIP-2 用 Q-Former，LLaVA 将投影 token 拼入文本。
- 必须覆盖的要点：
  - 拼接式（LLaVA）简单高效，但视觉 token 占用上下文，细节受投影质量限制
  - 重采样/查询式（BLIP-2 Q-Former、Flamingo Resampler）可压缩 token 但引入信息瓶颈
  - 交叉注意力式（Flamingo）可处理交错图文与多图 few-shot，架构改动较大
  - 冻结或解冻视觉塔/LLM 的选择决定训练成本、对齐深度与灾难性遗忘风险
- 绑定来源 ID：flamingo、blip2-2023

### 2. 视觉指令微调与开源基线（`core.mm.vlm.instruct`）
- 文件：`src/content/handbook/core/mm/vlm/instruct.md`
- order：2
- 摘要：LLaVA 用 GPT-4 将图像描述转为多轮问答与复杂指令；LLaVA-1.5 证明 MLP 投影加学术数据即成强基线，InstructBLIP 用指令感知 Q-Former。
- 必须覆盖的要点：
  - 指令数据覆盖对话、细节描述、复杂推理与 OCR，质量比数量更关键
  - 两阶段训练：先对齐投影层，再做视觉指令微调，减少破坏预训练能力
  - LLaVA-1.5 简化投影为 MLP，并加入 VQA、OCR、定位等学术数据
  - InstructBLIP 把指令同时送入 Q-Former 与 LLM，提升零样本任务迁移
- 绑定来源 ID：llava-2023、llava15-2023

### 3. 高分辨率、原生多模态与任意输入（`core.mm.vlm.frontier`）
- 文件：`src/content/handbook/core/mm/vlm/frontier.md`
- order：3
- 摘要：新一代模型走向原生多模态与长上下文：Qwen-VL/Qwen2-VL 强化定位与动态分辨率，Gemini 1.5 支持百万 token 长视频，GPT-4o 统一多模态实时交互。
- 必须覆盖的要点：
  - Qwen2-VL 用原生分辨率、M-RoPE 与动态切块提升文档、视频与定位精度
  - Gemini 1.5 将长上下文用于数百页文档与长视频，挑战视觉 token 压缩与记忆
  - GPT-4o 为端到端多模态模型，语音延迟接近实时，但训练细节未完全公开
  - GPT-4V 系统卡总结了早期能力边界：细粒度感知、空间关系与幻觉仍是弱点
- 绑定来源 ID：qwenvl-2023、gemini15-2024

### 4. 数据配方、对齐与幻觉权衡（`core.mm.vlm.challenges`）
- 文件：`src/content/handbook/core/mm/vlm/challenges.md`
- order：4
- 摘要：VLM 能力由视觉塔、连接器、LLM 与数据配方共同决定：高分辨率提升感知却放大 token 成本，指令数据提升对话却可能诱发语言先验与物体幻觉，冻结策略需系统消融。
- 必须覆盖的要点：
  - 视觉编码器是否解冻、在何阶段解冻，影响细粒度任务与通用能力的平衡
  - OCR、定位、图表与视频数据配比决定“感知”与“推理”短板
  - 语言先验会让模型忽略图像、按文本常见共现作答，产生物体幻觉
  - 报告 VLM 需注明分辨率、token 数、数据来源与评测污染控制
- 绑定来源 ID：mllm-survey-2023、gpt4v-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `llava-2023` · paper · 2023 · Visual Instruction Tuning — Liu et al.；同行评议；用 GPT-4 生成多模态指令数据训练 LLaVA https://arxiv.org/abs/2304.08485
- `qwen2vl-2024` · paper · 2024 · Qwen2-VL: Enhancing Vision-Language Model's Perception of the World at Any Resolution — Wang et al.；技术报告/预印本；原生动态分辨率与 M-RoPE https://arxiv.org/abs/2409.12191
- `gpt4o-2024` · report · 2024 · GPT-4o System Card — OpenAI；技术报告/系统卡；原生任意模态输入输出与实时语音（部分细节未公开） https://arxiv.org/abs/2410.21276

单元绑定来源：
- `blip2-2023` · paper · 2023 · BLIP-2: Bootstrapping Language-Image Pre-training with Frozen Image Encoders and Large Language Models — Li et al.；同行评议；Q-Former 连接冻结视觉编码器与冻结 LLM https://arxiv.org/abs/2301.12597
- `flamingo` · paper · 2022 · Flamingo: a Visual Language Model for Few-Shot Learning — Jean-Baptiste Alayrac, Jeff Donahue, Pauline Luc, et al.；同行评议；少样本多模态模型架构 https://arxiv.org/abs/2204.14198
- `gemini15-2024` · paper · 2024 · Gemini 1.5: Unlocking multimodal understanding across millions of tokens of context — Gemini Team；技术报告/预印本；百万级 token 上下文与长视频理解 https://arxiv.org/abs/2403.05530
- `gpt4v-2023` · report · 2023 · GPT-4V(ision) System Card — OpenAI；工程报告（一手）；GPT-4V 能力、局限与早期安全评估 https://openai.com/index/gpt-4v-system-card/
- `llava-2023` · paper · 2023 · Visual Instruction Tuning — Liu et al.；同行评议；用 GPT-4 生成多模态指令数据训练 LLaVA https://arxiv.org/abs/2304.08485
- `llava15-2023` · paper · 2023 · Improved Baselines with Visual Instruction Tuning — Liu et al.；同行评议；MLP 投影 + 学术任务数据提升 LLaVA 基线 https://arxiv.org/abs/2310.03744
- `mllm-survey-2023` · survey · 2023 · A Survey on Multimodal Large Language Models — Yin et al.；综述；MLLM 架构、训练目标与评估的全景整理 https://arxiv.org/abs/2306.13549
- `qwenvl-2023` · paper · 2023 · Qwen-VL: A Versatile Vision-Language Model for Understanding, Localization, Text Reading, and Beyond — Bai et al.；技术报告/预印本；支持定位与文字识别的多模态模型 https://arxiv.org/abs/2308.12966

## 技术演进上下文

- 阶段「早期方法」：ViT 将 Transformer 引入视觉，CLIP/ALIGN 用大规模图文对比学习实现零样本识别，DDPM 与潜空间扩散 LDM 奠定图像生成，Whisper 以弱监督统一语音识别，Flamingo 与 BLIP-2 探索把视觉接入语言模型。（局限：多为专用模型或两阶段拼接，视觉接口简陋，分辨率固定，长视频与实时音频尚未覆盖。）
- 阶段「核心瓶颈」：VLM 受限于视觉 token 接口与分辨率，高分辨率与长视频使 token 数爆炸；对比编码缺乏细粒度语义，模型依赖语言先验产生幻觉；理解与生成的表示目标冲突，多模态评估又缺少覆盖组合推理、幻觉与安全的可靠基准。（局限：token 成本、表示冲突、数据偏差与评测失真相互叠加，单靠增大模型或分辨率难以解决。）
- 阶段「技术突破」：LLaVA 用视觉指令微调开启开源 VLM 范式，SigLIP/动态分辨率与 Qwen2-VL 提升感知，DiT 与 Rectified Flow 推动图像/视频生成可扩展化，Chameleon/Emu3 探索统一离散 token，RT-2 把 VLM 迁移到机器人动作，GPT-4o 与 Gemini 走向原生多模态。（局限：突破分散在不同路线，统一模型的能力常此消彼长；机器人数据稀缺，实时全模态推理成本仍然很高。）
- 阶段「方法分化」：对齐上分为对比学习（CLIP/SigLIP）与生成式/描述式对齐；生成上分为扩散/流匹配与自回归离散 token；架构上分为以 LLaVA/Qwen-VL 为代表的理解中心 VLM，以及 Chameleon、Janus、Transfusion 等统一模型与模块化任意到任意系统。（局限：各路线评测口径不同，难直接比较；统一模型在理解与生成之间、模块化系统在误差传播上面临权衡。）
- 阶段「当前主流」：当前主流是“强视觉编码器 + 指令微调 VLM”（Qwen-VL、InternVL、LLaVA 系列）与“DiT/流匹配 + 高质量数据”的图像视频生成栈（SD3、CogVideoX、HunyuanVideo），语音采用 Whisper 类 ASR 加语音 LLM，机器人采用 OpenVLA/π0，端侧部署 MiniCPM-V/SmolVLM 类小模型。（局限：多数系统仍按模态或任务分立，跨模态联合记忆与长时一致性不足，推理成本高且评测难对齐真实体验。）
- 阶段「开放问题」：开放问题聚焦：统一模型能否同时达到专用模型的理解与生成水平；视频生成是否真正学到物理与因果；VLA 在跨形态与长程任务上的数据效率与安全性；多模态幻觉、人口统计偏差与视觉提示注入如何可靠度量与缓解。（局限：基准快速饱和且存在污染，真实世界部署的数据与安全反馈仍稀缺，结论对模型版本高度敏感。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：进阶 · 多模态与领域后训练
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉语言模型与指令微调
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 视觉语言行动模型

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
