# 写作简报 · 具身智能与端侧模型

- 主题 ID：`core.mm.embodied`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/embodied.md`
- 单元目录：`src/content/handbook/core/mm/embodied/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.vlm, core.rl.offline, core.arch.efficient
- 相关主题：sys.inf.edge, core.mm.video, agt.harness.tools, core.mm.eval
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

具身智能把多模态理解转成行动：VLA 以 VLM 为骨干输出动作 token 或连续轨迹（RT-1/RT-2、OpenVLA、Octo、π0），数据来自跨形态机器人集合；端侧分支关注手机/机器人本地小模型（Phi-3、MobileLLM、MiniCPM-V、SmolVLM）。

## 本模块知识单元（按顺序写独立文件）

### 1. 视觉-语言-动作模型范式（`core.mm.embodied.vla`）
- 文件：`src/content/handbook/core/mm/embodied/vla.md`
- order：1
- 摘要：VLA 将策略写成“图像 + 语言指令 → 动作”：RT-2 迁移 VLM 知识到动作 token，OpenVLA 是 7B 开源基线，Octo 用扩散动作头，π0 用流匹配专家。
- 必须覆盖的要点：
  - RT-1 用大规模真实数据训动作 token Transformer；RT-2 联合微调 VLM 并把动作离散为 token
  - OpenVLA 基于 Llama-2 与 DINOv2/SigLIP 双视觉塔，LoRA 微调后可复现并微调
  - Octo 是 Transformer 主干 + 扩散动作头，支持多机器人形态与语言条件
  - π0 用 VLM 骨干加流匹配动作专家，输出高频连续动作，适合灵巧操作
- 绑定来源 ID：rt2-2023、rt1-2022

### 2. 机器人数据、跨形态与泛化（`core.mm.embodied.data`）
- 文件：`src/content/handbook/core/mm/embodied/data.md`
- order：2
- 摘要：具身数据昂贵且多样。Open X-Embodiment 汇集多机构数据训练 RT-X；PaLM-E 将传感器嵌入语言模型；Gemini Robotics 结合基础模型与具身推理。
- 必须覆盖的要点：
  - Cross-embodiment 数据混合能提升正迁移，但不同动作空间与相机视角需标准化
  - Open X-Embodiment 覆盖单臂、双臂、移动操作，提供统一格式与 RT-X 基线
  - PaLM-E 把连续传感器状态编码为软 token，与图像、文本一起输入 LLM
  - 语言条件、少样本适应与长程任务分解是泛化的关键考点
- 绑定来源 ID：openx-2023、palm-e

### 3. 端侧与手机端多模态模型（`core.mm.embodied.edge`）
- 文件：`src/content/handbook/core/mm/embodied/edge.md`
- order：3
- 摘要：端侧模型受算力、内存与功耗约束，需要小参数与高效视觉编码。Phi-3 可本地部署，MobileLLM 优化亚十亿结构，MiniCPM-V、SmolVLM 可跑在手机或边缘。
- 必须覆盖的要点：
  - Phi-3-mini 约 3.8B 参数，经高质量数据课程与量化可在手机上运行
  - MobileLLM 强调深窄结构、权重共享与分组量化以适配移动芯片
  - MiniCPM-V 用压缩视觉 token、端侧量化与流式推理降低内存和延迟
  - SmolVLM 通过视觉 token 预算与数据配方优化小 VLM 的效率—精度前沿
- 绑定来源 ID：phi3-2024、minicpmv-2024

### 4. 实时控制、安全与评测挑战（`core.mm.embodied.challenges`）
- 文件：`src/content/handbook/core/mm/embodied/challenges.md`
- order：4
- 摘要：具身模型要在真实世界闭环运行：动作需高频、可执行且安全；长程任务要记忆与纠错；仿真到现实存在分布差异。现有基准在开放环境、人类安全与失败恢复上仍不充分。
- 必须覆盖的要点：
  - 实时性要求策略在毫秒到百毫秒级输出，VLM 推理延迟常成为瓶颈
  - 连续动作与离散 token 的取舍影响精度、平滑性与训练难度
  - 动作错误不可逆，需安全约束、置信度拒答与人工接管机制
  - 评测应从仿真基准走向真实机器人、跨任务与跨形态泛化测试
- 绑定来源 ID：pi0-2024、gemini-robotics-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `rt2-2023` · paper · 2023 · RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control — Brohan et al.；同行评议；将 VLM 与机器人轨迹联合微调为动作 token 策略 https://arxiv.org/abs/2307.15818
- `openvla` · paper · 2024 · OpenVLA: An Open-Source Vision-Language-Action Model — Moo Jin Kim, Karl Pertsch, Siddharth Karamcheti, et al.；同行评议；开源 VLA 模型与微调 https://arxiv.org/abs/2406.09246
- `pi0-2024` · paper · 2024 · π0: A Vision-Language-Action Flow Model for General Robot Control — Black et al.；预印本；VLM 主干 + 流匹配动作专家的通用机器人策略 https://arxiv.org/abs/2410.24164

单元绑定来源：
- `gemini-robotics-2025` · paper · 2025 · Gemini Robotics: Bringing AI into the Physical World — Gemini Robotics Team；技术报告/预印本；基于 Gemini 的机器人 VLA 与 embodied reasoning https://arxiv.org/abs/2503.20020
- `minicpmv-2024` · paper · 2024 · MiniCPM-V: A GPT-4V Level MLLM on Your Phone — Yao et al.；技术报告/预印本；手机端多模态模型的压缩与推理优化 https://arxiv.org/abs/2408.01800
- `openx-2023` · paper · 2023 · Open X-Embodiment: Robotic Learning Datasets and RT-X Models — Open X-Embodiment Collaboration；同行评议；跨机构、跨机器人形态的大规模数据集与 RT-X 模型 https://arxiv.org/abs/2310.08864
- `palm-e` · paper · 2023 · PaLM-E: An Embodied Multimodal Language Model — Danny Driess, Fei Xia, Mehdi S. M. Sajjadi, et al.；同行评议；具身多模态语言模型 https://arxiv.org/abs/2303.03378
- `phi3-2024` · paper · 2024 · Phi-3 Technical Report: A Highly Capable Language Model Locally on Your Phone — Abdin et al.；技术报告/预印本；3.8B 模型手机端部署与数据课程 https://arxiv.org/abs/2404.14219
- `pi0-2024` · paper · 2024 · π0: A Vision-Language-Action Flow Model for General Robot Control — Black et al.；预印本；VLM 主干 + 流匹配动作专家的通用机器人策略 https://arxiv.org/abs/2410.24164
- `rt1-2022` · paper · 2022 · RT-1: Robotics Transformer for Real-World Control at Scale — Brohan et al.；同行评议；大规模真实机器人数据训练的动作 token Transformer https://arxiv.org/abs/2212.06817
- `rt2-2023` · paper · 2023 · RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control — Brohan et al.；同行评议；将 VLM 与机器人轨迹联合微调为动作 token 策略 https://arxiv.org/abs/2307.15818

## 技术演进上下文

- 阶段「技术突破」：LLaVA 用视觉指令微调开启开源 VLM 范式，SigLIP/动态分辨率与 Qwen2-VL 提升感知，DiT 与 Rectified Flow 推动图像/视频生成可扩展化，Chameleon/Emu3 探索统一离散 token，RT-2 把 VLM 迁移到机器人动作，GPT-4o 与 Gemini 走向原生多模态。（局限：突破分散在不同路线，统一模型的能力常此消彼长；机器人数据稀缺，实时全模态推理成本仍然很高。）
- 阶段「当前主流」：当前主流是“强视觉编码器 + 指令微调 VLM”（Qwen-VL、InternVL、LLaVA 系列）与“DiT/流匹配 + 高质量数据”的图像视频生成栈（SD3、CogVideoX、HunyuanVideo），语音采用 Whisper 类 ASR 加语音 LLM，机器人采用 OpenVLA/π0，端侧部署 MiniCPM-V/SmolVLM 类小模型。（局限：多数系统仍按模态或任务分立，跨模态联合记忆与长时一致性不足，推理成本高且评测难对齐真实体验。）
- 阶段「开放问题」：开放问题聚焦：统一模型能否同时达到专用模型的理解与生成水平；视频生成是否真正学到物理与因果；VLA 在跨形态与长程任务上的数据效率与安全性；多模态幻觉、人口统计偏差与视觉提示注入如何可靠度量与缓解。（局限：基准快速饱和且存在污染，真实世界部署的数据与安全反馈仍稀缺，结论对模型版本高度敏感。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- 具身智能算法工程师（`embodied`）：核心阶段 · 视觉语言行动模型

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
