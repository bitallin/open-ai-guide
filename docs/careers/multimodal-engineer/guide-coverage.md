# 多模态算法工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-30
- 规模：10 篇 / 25 章 / 98 页；正文 199,445 个汉字（约 800 分钟）
- 平均每页：2035 个汉字
- 能力覆盖：57/57（按页面 atoms 与能力主题映射）
- 职业主题覆盖：100/100（100 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是多模态算法工程师 | `what-is-multimodal-engineer` | 2363 | 3 | 0 | 0 | 2 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 多模态算法工程师的一天 | `a-day-in-multimodal` | 1989 | 3 | 1 | 1 | 1 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从手工特征到原生全模态：技术演进主线 | `multimodal-history` | 2003 | 5 | 0 | 0 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：把多模态问题写成可计算的对象 | `multimodal-first-principles` | 1825 | 4 | 0 | 0 | 0 | 3 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 如何阅读这本书：课程地图与实践路径 | `how-to-read-this-book` | 1697 | 3 | 0 | 0 | 1 | 0 |
| 6 | 基础 · 必要的多模态语言 | 数学、统计与信息论 | 线性代数、几何与高维表示 | `linear-algebra-and-representation-geometry` | 2077 | 4 | 0 | 0 | 1 | 7 |
| 7 | 基础 · 必要的多模态语言 | 数学、统计与信息论 | 概率统计、不确定性与评估推断 | `probability-statistics-and-evaluation-inference` | 1729 | 3 | 0 | 0 | 2 | 5 |
| 8 | 基础 · 必要的多模态语言 | 数学、统计与信息论 | 信息论：对比目标与生成目标 | `information-theory-contrastive-and-generative` | 1904 | 3 | 0 | 0 | 1 | 7 |
| 9 | 基础 · 必要的多模态语言 | 优化、泛化与分布偏移 | 优化、训练动力学与数值稳定 | `optimization-training-dynamics-and-stability` | 2095 | 3 | 0 | 0 | 1 | 2 |
| 10 | 基础 · 必要的多模态语言 | 优化、泛化与分布偏移 | 泛化、分布偏移与鲁棒性 | `generalization-shift-and-robustness` | 2065 | 3 | 1 | 1 | 2 | 0 |
| 11 | 基础 · 必要的多模态语言 | 优化、泛化与分布偏移 | 测量、统计与实验基础 | `measurement-statistics-and-experiment-basics` | 2091 | 4 | 0 | 2 | 2 | 2 |
| 12 | 基础 · 必要的多模态语言 | 信号、架构与算力 | 图像、视频与音频信号基础 | `image-video-audio-signal-foundations` | 2045 | 3 | 0 | 0 | 2 | 2 |
| 13 | 基础 · 必要的多模态语言 | 信号、架构与算力 | 扩散与流匹配基础 | `diffusion-and-flow-foundations` | 1973 | 3 | 0 | 0 | 1 | 6 |
| 14 | 基础 · 必要的多模态语言 | 信号、架构与算力 | 算力、显存与并行基础 | `compute-memory-and-parallelism-foundations` | 1719 | 3 | 0 | 0 | 3 | 3 |
| 15 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 视觉主干、归纳偏置与自监督表征 | `vision-backbones-and-self-supervised-representation` | 2100 | 3 | 0 | 0 | 1 | 2 |
| 16 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 分辨率、位置编码与视觉 token 预算 | `resolution-position-encoding-and-token-budget` | 2098 | 3 | 0 | 0 | 1 | 2 |
| 17 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 视觉 token 压缩与多模态推理效率 | `visual-token-compression-and-efficiency` | 2094 | 3 | 0 | 0 | 1 | 1 |
| 18 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 语音与音频表征、神经编解码 | `speech-audio-representation-and-neural-codecs` | 2091 | 3 | 0 | 0 | 1 | 2 |
| 19 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 视频时空表征与时序建模 | `video-spatiotemporal-representation` | 2100 | 3 | 1 | 1 | 1 | 2 |
| 20 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 连接器与多模态融合架构 | `connectors-and-multimodal-fusion-architectures` | 2100 | 3 | 0 | 0 | 1 | 0 |
| 21 | 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器 | 模态鸿沟、表示对齐与共享/解耦编码 | `modality-gap-shared-and-disentangled-representations` | 2100 | 3 | 0 | 0 | 1 | 1 |
| 22 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 对比学习：CLIP、SigLIP 与 InfoNCE | `contrastive-alignment-clip-siglip-and-infonce` | 1948 | 3 | 0 | 0 | 2 | 7 |
| 23 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 生成式对齐：描述、captioning 与知识迁移 | `generative-alignment-captioning-and-description` | 2090 | 3 | 0 | 0 | 1 | 4 |
| 24 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 对齐数据的噪声、规模与组合性局限 | `alignment-data-noise-scale-and-compositionality` | 1960 | 3 | 0 | 0 | 1 | 2 |
| 25 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 多模态数据采集、过滤与去重 | `multimodal-data-collection-filtering-and-dedup` | 2018 | 4 | 0 | 0 | 1 | 1 |
| 26 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 合成描述、交错语料与数据配比 | `synthetic-captions-interleaved-data-and-mixture` | 1994 | 3 | 0 | 0 | 1 | 2 |
| 27 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 数据质量评估、数据归因与许可 | `data-quality-attribution-and-licensing` | 2094 | 4 | 0 | 0 | 1 | 1 |
| 28 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 多模态预训练目标与训练阶段 | `multimodal-pretraining-objectives-and-stages` | 1699 | 3 | 0 | 0 | 1 | 1 |
| 29 | 核心理论 · 模态表征、对齐与预训练 | 跨模态对齐与多模态预训练 | 多模态 Scaling、训练稳定性与模态失衡 | `multimodal-scaling-stability-and-modality-imbalance` | 1842 | 4 | 0 | 0 | 1 | 1 |
| 30 | 关键技术 · 视觉语言模型与多模态理解 | VLM 架构与训练配方 | VLM 架构、连接器与冻结策略 | `vlm-architecture-connectors-and-freezing` | 1599 | 3 | 1 | 1 | 2 | 0 |
| 31 | 关键技术 · 视觉语言模型与多模态理解 | VLM 架构与训练配方 | 视觉指令微调与多阶段训练 | `visual-instruction-tuning-and-training-stages` | 2100 | 3 | 0 | 0 | 4 | 2 |
| 32 | 关键技术 · 视觉语言模型与多模态理解 | 高分辨率、文档、视频与空间理解 | 高分辨率、OCR、文档与图表理解 | `high-resolution-ocr-documents-and-charts` | 2100 | 3 | 0 | 0 | 3 | 3 |
| 33 | 关键技术 · 视觉语言模型与多模态理解 | 高分辨率、文档、视频与空间理解 | 视频理解与长视频时序推理 | `video-understanding-and-long-video-reasoning` | 2100 | 3 | 0 | 0 | 2 | 1 |
| 34 | 关键技术 · 视觉语言模型与多模态理解 | 高分辨率、文档、视频与空间理解 | 空间、3D 与具身场景理解 | `spatial-3d-and-embodied-scene-understanding` | 2100 | 3 | 0 | 0 | 1 | 3 |
| 35 | 关键技术 · 视觉语言模型与多模态理解 | 高分辨率、文档、视频与空间理解 | 幻觉、定位与视觉忠实性 | `vlm-hallucination-and-visual-faithfulness` | 2105 | 3 | 0 | 0 | 1 | 3 |
| 36 | 关键技术 · 视觉语言模型与多模态理解 | 多模态推理与后训练 | 多模态思维链、视觉搜索与工具增强 | `multimodal-chain-of-thought-visual-search-and-tools` | 2092 | 4 | 1 | 1 | 1 | 3 |
| 37 | 关键技术 · 视觉语言模型与多模态理解 | 多模态推理与后训练 | 视觉推理 RL：奖励、GRPO 与 Blind 诊断 | `visual-reasoning-rlvr-rewards-and-blind-diagnostics` | 2100 | 4 | 0 | 0 | 2 | 4 |
| 38 | 关键技术 · 视觉语言模型与多模态理解 | 多模态推理与后训练 | VLM 的 RL 后训练与视觉 grounding | `vlm-rl-and-visual-grounding` | 1906 | 4 | 0 | 0 | 2 | 1 |
| 39 | 关键技术 · 视觉语言模型与多模态理解 | 多模态推理与后训练 | 多模态后训练的评估与能力回退 | `multimodal-posttraining-evaluation-and-regression` | 2099 | 3 | 0 | 0 | 2 | 1 |
| 40 | 关键技术 · 生成模型与统一多模态 | 图像生成基础 | 扩散、流匹配与 DiT 目标 | `diffusion-flow-matching-and-dit-objectives` | 2043 | 3 | 0 | 0 | 1 | 7 |
| 41 | 关键技术 · 生成模型与统一多模态 | 图像生成基础 | 条件控制、编辑与个性化 | `conditional-control-editing-and-personalization` | 2071 | 3 | 0 | 0 | 3 | 1 |
| 42 | 关键技术 · 生成模型与统一多模态 | 图像生成基础 | 自回归、离散 token 与混合生成 | `autoregressive-discrete-token-and-hybrid-generation` | 2093 | 3 | 0 | 0 | 2 | 1 |
| 43 | 关键技术 · 生成模型与统一多模态 | 视频、音频与世界模型 | 视频生成、长时程一致性与可控性 | `video-generation-long-horizon-and-controllability` | 2096 | 3 | 0 | 0 | 2 | 4 |
| 44 | 关键技术 · 生成模型与统一多模态 | 视频、音频与世界模型 | 语音与音频生成、全双工交互 | `speech-and-audio-generation-full-duplex` | 2099 | 3 | 0 | 0 | 3 | 1 |
| 45 | 关键技术 · 生成模型与统一多模态 | 视频、音频与世界模型 | 世界模型、交互式生成与 3D 模拟 | `world-models-interactive-generation-and-3d-simulation` | 2088 | 3 | 0 | 0 | 1 | 2 |
| 46 | 关键技术 · 生成模型与统一多模态 | 视频、音频与世界模型 | 音视频联合生成、同步与评估 | `audiovisual-generation-synchronization-and-evaluation` | 2099 | 3 | 0 | 0 | 3 | 2 |
| 47 | 关键技术 · 生成模型与统一多模态 | 统一模型与生成对齐 | 统一任意到任意模型 | `unified-any-to-any-models` | 2097 | 3 | 0 | 0 | 2 | 1 |
| 48 | 关键技术 · 生成模型与统一多模态 | 统一模型与生成对齐 | 生成模型的 RL/偏好微调与奖励 hack | `generation-model-rl-preference-and-reward-hacking` | 2095 | 4 | 0 | 0 | 2 | 3 |
| 49 | 关键技术 · 生成模型与统一多模态 | 统一模型与生成对齐 | 生成质量、人类偏好与裁判校准 | `generation-quality-human-preference-and-judge-calibration` | 1952 | 4 | 0 | 0 | 1 | 3 |
| 50 | 关键技术 · 生成模型与统一多模态 | 统一模型与生成对齐 | 生成多样性、可控性与安全 | `generation-diversity-controllability-and-safety` | 2099 | 4 | 0 | 0 | 3 | 1 |
| 51 | 评估与安全 · 多模态评估、幻觉与安全治理 | 能力与生成评估 | 能力基准、构念效度与评估统计 | `multimodal-benchmarks-construct-validity-and-statistics` | 2052 | 4 | 0 | 0 | 1 | 5 |
| 52 | 评估与安全 · 多模态评估、幻觉与安全治理 | 能力与生成评估 | 评估污染、泄漏与可复现评测 | `multimodal-eval-contamination-leakage-and-reproducibility` | 2005 | 4 | 0 | 4 | 2 | 1 |
| 53 | 评估与安全 · 多模态评估、幻觉与安全治理 | 能力与生成评估 | 人评、LLM 裁判与一致性 | `multimodal-judges-human-eval-and-agreement` | 1876 | 3 | 0 | 0 | 1 | 2 |
| 54 | 评估与安全 · 多模态评估、幻觉与安全治理 | 安全、偏差与治理 | 多模态安全、越狱与视觉提示注入 | `multimodal-safety-jailbreak-and-visual-prompt-injection` | 2083 | 3 | 0 | 0 | 1 | 0 |
| 55 | 评估与安全 · 多模态评估、幻觉与安全治理 | 安全、偏差与治理 | 多模态红队、威胁模型与自适应攻击 | `multimodal-red-teaming-and-threat-modeling` | 2087 | 3 | 0 | 0 | 1 | 2 |
| 56 | 评估与安全 · 多模态评估、幻觉与安全治理 | 安全、偏差与治理 | 偏差、公平、隐私与内容溯源 | `bias-fairness-privacy-and-provenance` | 2099 | 3 | 0 | 0 | 1 | 0 |
| 57 | 评估与安全 · 多模态评估、幻觉与安全治理 | 安全、偏差与治理 | 安全对齐、护栏与纵深防御 | `multimodal-safety-alignment-and-guardrails` | 2099 | 3 | 0 | 0 | 1 | 3 |
| 58 | 评估与安全 · 多模态评估、幻觉与安全治理 | 治理与内容安全 | 治理、模型卡/数据卡与发布门禁 | `multimodal-governance-model-cards-and-release` | 2100 | 4 | 0 | 0 | 3 | 1 |
| 59 | 评估与安全 · 多模态评估、幻觉与安全治理 | 治理与内容安全 | 垂直领域多模态与内容安全 | `vertical-domain-multimodal-and-content-safety` | 2096 | 3 | 0 | 0 | 2 | 2 |
| 60 | 评估与安全 · 多模态评估、幻觉与安全治理 | 治理与内容安全 | 内容溯源、水印与生成检测 | `content-provenance-watermarking-and-detection` | 1949 | 3 | 0 | 0 | 1 | 1 |
| 61 | 系统工程 · 数据、训练、服务与成本 | 数据与训练系统 | 多模态数据管线与质量过滤 | `multimodal-data-pipeline-engineering` | 1934 | 3 | 0 | 2 | 1 | 3 |
| 62 | 系统工程 · 数据、训练、服务与成本 | 数据与训练系统 | 合成数据与数据飞轮 | `synthetic-data-flywheel-and-data-selection` | 2099 | 3 | 0 | 0 | 2 | 2 |
| 63 | 系统工程 · 数据、训练、服务与成本 | 数据与训练系统 | 多模态分布式训练与显存 | `multimodal-distributed-training-and-memory` | 1660 | 4 | 0 | 0 | 2 | 3 |
| 64 | 系统工程 · 数据、训练、服务与成本 | 数据与训练系统 | 长上下文与变分辨率训练系统 | `multimodal-long-context-and-variable-resolution-training` | 2098 | 3 | 0 | 2 | 0 | 3 |
| 65 | 系统工程 · 数据、训练、服务与成本 | 推理与服务 | 视觉 token 压缩与推理加速 | `visual-token-budget-and-inference-efficiency` | 2100 | 4 | 0 | 2 | 2 | 1 |
| 66 | 系统工程 · 数据、训练、服务与成本 | 推理与服务 | 多模态服务：EPD、缓存、量化与 SLO | `multimodal-serving-epd-caching-and-quantization` | 2088 | 4 | 1 | 1 | 3 | 1 |
| 67 | 系统工程 · 数据、训练、服务与成本 | 推理与服务 | 投机解码、并行解码与扩散加速 | `speculative-and-parallel-decoding-for-multimodal` | 2099 | 3 | 0 | 0 | 2 | 2 |
| 68 | 系统工程 · 数据、训练、服务与成本 | 推理与服务 | 多模态端侧与边缘部署 | `edge-and-on-device-multimodal` | 2011 | 3 | 0 | 0 | 2 | 1 |
| 69 | 系统工程 · 数据、训练、服务与成本 | 可靠性与成本 | 服务 SLO、容量与成本 | `multimodal-serving-slos-and-capacity-planning` | 2096 | 3 | 0 | 0 | 2 | 2 |
| 70 | 系统工程 · 数据、训练、服务与成本 | 可靠性与成本 | 可观测性、故障分析与回滚 | `multimodal-observability-and-failure-analysis` | 2089 | 3 | 0 | 0 | 1 | 0 |
| 71 | 系统工程 · 数据、训练、服务与成本 | 可靠性与成本 | 多模态算力预算与成本建模 | `multimodal-compute-budget-and-cost-modeling` | 2094 | 3 | 0 | 0 | 2 | 1 |
| 72 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 具身与实时交互 | VLA 与机器人多模态 | `vla-and-robotic-multimodal` | 2098 | 3 | 1 | 1 | 1 | 2 |
| 73 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 具身与实时交互 | 生成式动作策略：扩散、ACT 与流匹配 | `generative-action-policies-diffusion-and-flow` | 2032 | 3 | 0 | 0 | 1 | 6 |
| 74 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 具身与实时交互 | Sim-to-Real、系统辨识与具身数据 | `sim2real-and-embodied-data` | 2099 | 3 | 0 | 0 | 1 | 3 |
| 75 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 具身与实时交互 | 实时语音与全双工交互 | `realtime-voice-and-full-duplex-agents` | 2099 | 3 | 0 | 0 | 2 | 1 |
| 76 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 多模态 Agent 与检索 | 多模态 Agent 与计算机使用 | `multimodal-agents-and-computer-use` | 2089 | 4 | 0 | 0 | 2 | 4 |
| 77 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 多模态 Agent 与检索 | 多模态检索、文档与 RAG | `multimodal-retrieval-document-and-rag` | 2100 | 4 | 0 | 0 | 3 | 3 |
| 78 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 多模态 Agent 与检索 | 多模态工具使用、规划与长时程 | `multimodal-tool-use-and-planning` | 2100 | 3 | 0 | 2 | 1 | 4 |
| 79 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 3D、空间与垂直领域 | 3D、空间智能与多视角 | `3d-spatial-intelligence-and-multiview` | 2100 | 3 | 0 | 0 | 1 | 5 |
| 80 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 3D、空间与垂直领域 | 垂直领域多模态：医疗、自动驾驶与教育 | `multimodal-vertical-domains-medical-automotive-and-education` | 2093 | 3 | 0 | 0 | 1 | 1 |
| 81 | 高级进阶 · 具身、交互、Agent 与领域扩展 | 3D、空间与垂直领域 | 具身与交互系统的评估与安全 | `multimodal-embodied-evaluation-and-safety` | 2100 | 3 | 0 | 0 | 2 | 2 |
| 82 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿地图：十个正在变化的问题 | `frontier-map` | 2099 | 3 | 0 | 0 | 2 | 1 |
| 83 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：原生全模态与统一理解/生成 | `frontier-native-omni-unified` | 2100 | 3 | 0 | 0 | 1 | 3 |
| 84 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：视觉推理 RL 与生成 RL | `frontier-visual-reasoning-rl` | 2085 | 4 | 0 | 0 | 2 | 5 |
| 85 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：长视频、音视频联合与世界模型 | `frontier-long-video-and-world-models` | 2100 | 3 | 0 | 0 | 3 | 1 |
| 86 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：多模态 Agent 与计算机使用 | `frontier-multimodal-agents-computer-use` | 2091 | 3 | 0 | 0 | 1 | 1 |
| 87 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿五：多模态数据配方、合成数据与自适应选择 | `frontier-data-recipe-synthetic` | 2090 | 3 | 0 | 2 | 2 | 1 |
| 88 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿六：视觉 token 压缩与 EPD 服务 | `frontier-visual-token-compression-epd` | 2093 | 3 | 0 | 0 | 1 | 2 |
| 89 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿七：多模态安全、视觉提示注入与自适应红队 | `frontier-multimodal-safety-injection` | 2097 | 3 | 0 | 0 | 2 | 1 |
| 90 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿八：实时语音与全双工交互 | `frontier-realtime-voice` | 2091 | 3 | 0 | 0 | 2 | 2 |
| 91 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿九与十：具身 VLA、空间智能与评估元科学 | `frontier-embodied-vla-and-eval-metascience` | 2098 | 6 | 0 | 0 | 1 | 1 |
| 92 | 面试与综合挑战 | 面试体系 | 多模态算法工程师面试地图与评分逻辑 | `interview-map` | 1766 | 3 | 0 | 0 | 2 | 0 |
| 93 | 面试与综合挑战 | 面试体系 | 基础与推导题：InfoNCE、token/KV、DDPM/CFG 与 GRPO | `interview-foundations-and-derivations` | 1965 | 4 | 0 | 0 | 2 | 8 |
| 94 | 面试与综合挑战 | 面试体系 | 原理与场景题：从 OCR 失败到污染审计 | `interview-principles-and-scenarios` | 2100 | 3 | 0 | 0 | 2 | 0 |
| 95 | 面试与综合挑战 | 面试体系 | 系统设计与追问：训练、服务、评测与安全治理 | `interview-system-design-and-followups` | 2099 | 3 | 0 | 0 | 5 | 0 |
| 96 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战：从文档诊断到视觉注入防御 | `capstone-challenges` | 1897 | 4 | 0 | 0 | 2 | 1 |
| 97 | 面试与综合挑战 | 综合挑战与成长 | 能力阶梯、作品集与职业成长 | `career-growth` | 1878 | 3 | 0 | 0 | 2 | 1 |
| 98 | 面试与综合挑战 | 综合挑战与成长 | 技术写作、模型卡与跨团队沟通 | `multimodal-writing-and-communication` | 2036 | 3 | 0 | 2 | 2 | 2 |

## 57 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| MME-C01 | 线性代数、几何与高维表示 | 数学、信号与优化基础 | 1 | `linear-algebra-and-representation-geometry` |
| MME-C02 | 概率统计、不确定性与评估推断 | 数学、信号与优化基础 | 5 | `probability-statistics-and-evaluation-inference` `measurement-statistics-and-experiment-basics` `multimodal-benchmarks-construct-validity-and-statistics` |
| MME-C03 | 信息论、对比目标与生成目标 | 数学、信号与优化基础 | 9 | `multimodal-history` `multimodal-first-principles` `information-theory-contrastive-and-generative` |
| MME-C04 | 优化、训练动力学与数值稳定 | 数学、信号与优化基础 | 3 | `optimization-training-dynamics-and-stability` `compute-memory-and-parallelism-foundations` `multimodal-scaling-stability-and-modality-imbalance` |
| MME-C05 | 泛化、分布偏移与鲁棒性 | 数学、信号与优化基础 | 1 | `generalization-shift-and-robustness` |
| MME-C06 | 图像、视频与音频信号基础 | 数学、信号与优化基础 | 5 | `image-video-audio-signal-foundations` `diffusion-and-flow-foundations` `compute-memory-and-parallelism-foundations` |
| MME-C07 | 视觉主干、归纳偏置与自监督表征 | 模态表征与编码器 | 12 | `multimodal-history` `how-to-read-this-book` `image-video-audio-signal-foundations` |
| MME-C08 | 分辨率、位置编码与视觉 token 预算 | 模态表征与编码器 | 12 | `multimodal-history` `how-to-read-this-book` `image-video-audio-signal-foundations` |
| MME-C09 | 视觉 token 压缩与多模态推理效率 | 模态表征与编码器 | 16 | `a-day-in-multimodal` `multimodal-history` `how-to-read-this-book` |
| MME-C10 | 语音/音频表征与神经编解码 | 模态表征与编码器 | 6 | `speech-audio-representation-and-neural-codecs` `autoregressive-discrete-token-and-hybrid-generation` `speech-and-audio-generation-full-duplex` |
| MME-C11 | 视频时空表征与时序建模 | 模态表征与编码器 | 9 | `resolution-position-encoding-and-token-budget` `video-spatiotemporal-representation` `connectors-and-multimodal-fusion-architectures` |
| MME-C12 | 连接器与多模态融合架构 | 模态表征与编码器 | 36 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C13 | 模态鸿沟、表示对齐与共享/解耦编码 | 模态表征与编码器 | 20 | `multimodal-history` `multimodal-first-principles` `linear-algebra-and-representation-geometry` |
| MME-C14 | 对比学习与 CLIP/SigLIP 目标 | 跨模态对齐与多模态预训练 | 9 | `multimodal-history` `multimodal-first-principles` `information-theory-contrastive-and-generative` |
| MME-C15 | 生成式/描述式对齐与 captioning | 跨模态对齐与多模态预训练 | 39 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C16 | 对齐数据的噪声、规模与组合性局限 | 跨模态对齐与多模态预训练 | 26 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C17 | 多模态数据采集、过滤与去重 | 跨模态对齐与多模态预训练 | 35 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C18 | 合成描述、交错语料与数据配比 | 跨模态对齐与多模态预训练 | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C19 | 数据质量评估、数据归因与许可 | 跨模态对齐与多模态预训练 | 39 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C20 | 多模态预训练目标与训练阶段 | 跨模态对齐与多模态预训练 | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C21 | 多模态 Scaling、训练稳定性与模态失衡 | 跨模态对齐与多模态预训练 | 35 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C22 | VLM 架构、连接器与冻结策略 | 视觉语言模型与多模态理解 | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C23 | 视觉指令微调与多阶段训练 | 视觉语言模型与多模态理解 | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C24 | 高分辨率、OCR、文档与图表理解 | 视觉语言模型与多模态理解 | 51 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C25 | 视频理解与长视频时序推理 | 视觉语言模型与多模态理解 | 40 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C26 | 空间、3D 与具身场景理解 | 视觉语言模型与多模态理解 | 40 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C27 | 多模态思维链、视觉搜索与工具增强 | 视觉语言模型与多模态理解 | 35 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C28 | VLM 的 RL 后训练与视觉 grounding | 视觉语言模型与多模态理解 | 13 | `multimodal-history` `modality-gap-shared-and-disentangled-representations` `visual-reasoning-rlvr-rewards-and-blind-diagnostics` |
| MME-C29 | 扩散、流匹配与 DiT 目标 | 生成模型与统一多模态 | 18 | `multimodal-history` `diffusion-and-flow-foundations` `diffusion-flow-matching-and-dit-objectives` |
| MME-C30 | 条件控制、编辑与个性化 | 生成模型与统一多模态 | 42 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C31 | 自回归、离散 token 与混合生成 | 生成模型与统一多模态 | 16 | `multimodal-history` `speech-audio-representation-and-neural-codecs` `modality-gap-shared-and-disentangled-representations` |
| MME-C32 | 视频生成、长时程一致性与可控性 | 生成模型与统一多模态 | 28 | `a-day-in-multimodal` `multimodal-history` `diffusion-and-flow-foundations` |
| MME-C33 | 语音与音频生成、全双工交互 | 生成模型与统一多模态 | 17 | `multimodal-history` `speech-audio-representation-and-neural-codecs` `modality-gap-shared-and-disentangled-representations` |
| MME-C34 | 世界模型、交互式生成与 3D 模拟 | 生成模型与统一多模态 | 14 | `video-spatiotemporal-representation` `video-understanding-and-long-video-reasoning` `spatial-3d-and-embodied-scene-understanding` |
| MME-C35 | 统一任意到任意模型 | 生成模型与统一多模态 | 48 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C36 | 生成模型的 RL/偏好微调 | 生成模型与统一多模态 | 23 | `multimodal-history` `diffusion-and-flow-foundations` `modality-gap-shared-and-disentangled-representations` |
| MME-C37 | 多模态能力基准与构念效度 | 多模态评估与安全 | 18 | `what-is-multimodal-engineer` `a-day-in-multimodal` `how-to-read-this-book` |
| MME-C38 | 幻觉、定位与视觉忠实性评估 | 多模态评估与安全 | 47 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C39 | 生成质量、人类偏好与裁判校准 | 多模态评估与安全 | 10 | `video-spatiotemporal-representation` `video-understanding-and-long-video-reasoning` `vlm-hallucination-and-visual-faithfulness` |
| MME-C40 | 多模态安全、越狱与视觉提示注入 | 多模态评估与安全 | 21 | `what-is-multimodal-engineer` `a-day-in-multimodal` `how-to-read-this-book` |
| MME-C41 | 偏差、公平、隐私与内容溯源 | 多模态评估与安全 | 21 | `what-is-multimodal-engineer` `a-day-in-multimodal` `how-to-read-this-book` |
| MME-C42 | 评估统计、污染与可复现评测 | 多模态评估与安全 | 6 | `how-to-read-this-book` `probability-statistics-and-evaluation-inference` `multimodal-benchmarks-construct-validity-and-statistics` |
| MME-C43 | 多模态数据管线与质量过滤 | 多模态数据与训练系统 | 36 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C44 | 合成数据与数据飞轮 | 多模态数据与训练系统 | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C45 | 多模态分布式训练与显存 | 多模态数据与训练系统 | 5 | `compute-memory-and-parallelism-foundations` `multimodal-distributed-training-and-memory` `multimodal-long-context-and-variable-resolution-training` |
| MME-C46 | 视觉 token 压缩与推理加速 | 多模态数据与训练系统 | 17 | `a-day-in-multimodal` `multimodal-history` `how-to-read-this-book` |
| MME-C47 | 多模态服务、EPD 与端侧部署 | 多模态数据与训练系统 | 11 | `a-day-in-multimodal` `visual-token-compression-and-efficiency` `video-generation-long-horizon-and-controllability` |
| MME-C48 | VLA 与机器人多模态 | 具身、交互与领域扩展 | 40 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C49 | 实时语音与全双工交互 | 具身、交互与领域扩展 | 7 | `speech-audio-representation-and-neural-codecs` `speech-and-audio-generation-full-duplex` `audiovisual-generation-synchronization-and-evaluation` |
| MME-C50 | 多模态 Agent 与计算机使用 | 具身、交互与领域扩展 | 37 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C51 | 多模态检索、文档与 RAG | 具身、交互与领域扩展 | 1 | `multimodal-retrieval-document-and-rag` |
| MME-C52 | 3D、空间智能与多视角 | 具身、交互与领域扩展 | 40 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| MME-C53 | 垂直领域多模态与内容安全 | 具身、交互与领域扩展 | 21 | `what-is-multimodal-engineer` `a-day-in-multimodal` `how-to-read-this-book` |
| MME-C54 | 多模态实验设计、消融与归因 | 工程判断、协作与前沿 | 4 | `what-is-multimodal-engineer` `multimodal-first-principles` `measurement-statistics-and-experiment-basics` |
| MME-C55 | 可复现性、版本与模型/数据卡 | 工程判断、协作与前沿 | 7 | `how-to-read-this-book` `data-quality-attribution-and-licensing` `multimodal-eval-contamination-leakage-and-reproducibility` |
| MME-C56 | 技术判断、路线选择与成本权衡 | 工程判断、协作与前沿 | 3 | `multimodal-distributed-training-and-memory` `multimodal-observability-and-failure-analysis` `multimodal-compute-budget-and-cost-modeling` |
| MME-C57 | 跨团队边界协作与安全治理 | 工程判断、协作与前沿 | 7 | `multimodal-red-teaming-and-threat-modeling` `bias-fairness-privacy-and-provenance` `multimodal-safety-alignment-and-guardrails` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | 原生全模态与统一理解/生成 | mainstream | 48 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| F2 | 视觉推理 RL 与生成 RL | mainstream | 13 | `multimodal-history` `modality-gap-shared-and-disentangled-representations` `visual-reasoning-rlvr-rewards-and-blind-diagnostics` |
| F3 | 长视频、音视频联合与世界模型 | pilot | 21 | `multimodal-history` `diffusion-and-flow-foundations` `video-spatiotemporal-representation` |
| F4 | 多模态 Agent 与计算机使用 | mainstream | 10 | `multimodal-safety-jailbreak-and-visual-prompt-injection` `multimodal-red-teaming-and-threat-modeling` `multimodal-safety-alignment-and-guardrails` |
| F5 | 多模态数据配方、合成数据与自适应选择 | mainstream | 34 | `what-is-multimodal-engineer` `a-day-in-multimodal` `multimodal-history` |
| F6 | 视觉 token 压缩与 EPD 服务 | pilot | 16 | `a-day-in-multimodal` `multimodal-history` `how-to-read-this-book` |
| F7 | 多模态安全、视觉提示注入与自适应红队 | pilot | 9 | `multimodal-safety-jailbreak-and-visual-prompt-injection` `multimodal-red-teaming-and-threat-modeling` `multimodal-safety-alignment-and-guardrails` |
| F8 | 实时语音与全双工交互 | pilot | 7 | `speech-audio-representation-and-neural-codecs` `speech-and-audio-generation-full-duplex` `audiovisual-generation-synchronization-and-evaluation` |
| F9 | 具身 VLA 与空间智能 | watch | 10 | `spatial-3d-and-embodied-scene-understanding` `world-models-interactive-generation-and-3d-simulation` `edge-and-on-device-multimodal` |
| F10 | 多模态评估元科学：构念、污染、裁判与长时程 | watch | 18 | `what-is-multimodal-engineer` `a-day-in-multimodal` `how-to-read-this-book` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role multimodal-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-multimodal.json`。
