# 写作简报 · 多模态与扩散推理服务

- 主题 ID：`sys.inf.multimodal`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/multimodal.md`
- 单元目录：`src/content/handbook/systems/inf/multimodal/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.engine, sys.inf.kv
- 相关主题：core.mm.vision, core.arch.diffusion, sys.hw.accelerators, sys.inf.distributed
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

多模态与生成模型推理不再以文本 decode 为中心：视觉/音频 encoder 计算集中在请求初始化，扩散模型按去噪步迭代且可并行/缓存，全模态模型含流式与双工输出。主题覆盖 encoder–prefill–decode 分离（EPD）、扩散并行与步缓存、全模态调度与多模态 SLO，强调与文本 LLM 服务不同的瓶颈与指标。

## 本模块知识单元（按顺序写独立文件）

### 1. 多模态编码器与 EPD 分离（`sys.inf.multimodal.encoder`）
- 文件：`src/content/handbook/systems/inf/multimodal/encoder.md`
- order：1
- 摘要：视觉/音频 encoder 的请求初始化计算与文本 prefill/decode 特征不同；vLLM encoder disaggregation 与 SGLang EPD 用独立资源池、流水与 encoder 输出缓存降低干扰并提升吞吐。
- 必须覆盖的要点：
  - Encoder/Prefill/Decode 三阶段的算力、显存与延迟特征差异
  - ViT 动态分辨率、批处理与 encoder 输出缓存对成本的影响
  - vLLM encoder disaggregation 与 SGLang EPD 的资源池/流水设计
  - 多模态请求与纯文本请求混部时的干扰与隔离
  - EPD 的传输开销与拓扑放置（图像特征/KV）
- 绑定来源 ID：vllm-epd-blog、sglang-epd-doc、sglang-hetero-epd-blog、sglang-vlm-performance-tuning-doc、vllm-omni-blog

### 2. 扩散/视频生成推理的并行与缓存（`sys.inf.multimodal.diffusion`）
- 文件：`src/content/handbook/systems/inf/multimodal/diffusion.md`
- order：2
- 摘要：扩散模型按去噪步串行迭代，每步是完整网络前向；DistriFusion 等并行、DeepCache/TeaCache 等跨步缓存与步蒸馏减少步数或提高每步效率，指标是首帧/每张/每秒帧延迟与显存。
- 必须覆盖的要点：
  - 去噪循环的串行依赖与每步计算特征，批处理与多请求调度
  - 并行采样/分布式扩散（DistriFusion 等）的通信与延迟权衡
  - 跨步缓存（DeepCache、TeaCache）与步蒸馏的加速机制及质量代价
  - 视频扩散的时序冗余、帧间批处理与实时性指标
  - 扩散推理服务与 LLM decode 服务的本质差异（迭代步 vs token）
- 绑定来源 ID：distrifusion-2024、parallel-sampling-diffusion-2023、deepcache-2023、teacache-2024、sglang-diffusion-blog、vllm-omni-diffusion-cache-blog

### 3. 全模态与流式服务（`sys.inf.multimodal.omni`）
- 文件：`src/content/handbook/systems/inf/multimodal/omni.md`
- order：3
- 摘要：文本、图像、音频、视频任意输入与流式/双工输出需要统一 tokenizer/调度与音视频编解码；vLLM-Omni 等统一引擎的难点在阶段依赖、背压与实时性。
- 必须覆盖的要点：
  - 全模态输入/输出的 token 化与模态编码器组织
  - 流式/双工输出的阶段依赖、背压与取消
  - vLLM-Omni/SGLang 全模态引擎的组件与调度
  - 实时性指标（首包/首帧/每秒帧/中断延迟）与容量规划
  - 多模态会话缓存与阶段级 SLO 的监控
- 绑定来源 ID：vllm-omni-blog、qwen25omni-2025、sglang-diffusion-blog、sglang-epd-doc、sglang-hetero-epd-blog

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vllm-omni-blog` · blog · 2025 · Announcing vLLM-Omni: Easy, Fast, and Cheap Omni-Modality Model Serving — vLLM Team；全模态服务引擎 https://blog.vllm.ai/2025/11/30/vllm-omni.html
- `vllm-epd-blog` · blog · 2025 · Encoder Disaggregation for Scalable Multimodal Model Serving — vLLM Team；多模态 encoder 分离与缓存 https://blog.vllm.ai/2025/12/15/vllm-epd.html
- `sglang-epd-doc` · docs · 2026 · EPD Disaggregation - SGLang — SGLang Team；VLM 的 Encoder-Prefill-Decode 分离 https://docs.sglang.io/docs/advanced_features/epd_disaggregation
- `sglang-diffusion-blog` · blog · 2025 · SGLang Diffusion: Accelerating Video and Image Generation — SGLang Team；扩散模型推理加速 https://lmsys.org/blog/2025-11-07-sglang-diffusion/
- `distrifusion-2024` · paper · 2024 · DistriFusion: Distributed Parallel Inference for High-Resolution Diffusion Models — Muyang Li, Tianle Cai, Jiaxin Cao et al.；高分辨率扩散的分布式并行推理 https://arxiv.org/abs/2402.19481
- `teacache-2024` · paper · 2024 · Timestep Embedding Tells: It's Time to Cache for Video Diffusion Model — Feng Liu, Shiwei Zhang, Xiaofeng Wang et al.；视频扩散的时序步缓存 https://arxiv.org/abs/2411.19108
- `parallel-sampling-diffusion-2023` · paper · 2023 · Parallel Sampling of Diffusion Models — Andy Shih, Suneel Belkhale, Stefano Ermon et al.；扩散模型去噪的并行采样 https://arxiv.org/abs/2305.16317
- `deepcache-2023` · paper · 2023 · DeepCache: Accelerating Diffusion Models for Free — Xinyin Ma, Gongfan Fang, Xinchao Wang；扩散模型跨步缓存 https://arxiv.org/abs/2312.00858
- `qwen25omni-2025` · paper · 2025 · Qwen2.5-Omni Technical Report — Qwen Team；技术报告/预印本；文本、图像、音频、视频任意输入与流式语音输出 https://arxiv.org/abs/2503.20215

单元绑定来源：
- `deepcache-2023` · paper · 2023 · DeepCache: Accelerating Diffusion Models for Free — Xinyin Ma, Gongfan Fang, Xinchao Wang；扩散模型跨步缓存 https://arxiv.org/abs/2312.00858
- `distrifusion-2024` · paper · 2024 · DistriFusion: Distributed Parallel Inference for High-Resolution Diffusion Models — Muyang Li, Tianle Cai, Jiaxin Cao et al.；高分辨率扩散的分布式并行推理 https://arxiv.org/abs/2402.19481
- `parallel-sampling-diffusion-2023` · paper · 2023 · Parallel Sampling of Diffusion Models — Andy Shih, Suneel Belkhale, Stefano Ermon et al.；扩散模型去噪的并行采样 https://arxiv.org/abs/2305.16317
- `qwen25omni-2025` · paper · 2025 · Qwen2.5-Omni Technical Report — Qwen Team；技术报告/预印本；文本、图像、音频、视频任意输入与流式语音输出 https://arxiv.org/abs/2503.20215
- `sglang-diffusion-blog` · blog · 2025 · SGLang Diffusion: Accelerating Video and Image Generation — SGLang Team；扩散模型推理加速 https://lmsys.org/blog/2025-11-07-sglang-diffusion/
- `sglang-epd-doc` · docs · 2026 · EPD Disaggregation - SGLang — SGLang Team；VLM 的 Encoder-Prefill-Decode 分离 https://docs.sglang.io/docs/advanced_features/epd_disaggregation
- `sglang-hetero-epd-blog` · blog · 2026 · Heterogeneous CPU + GPU EPD Disaggregation to Boost VLM Serving — SGLang Team；异构 EPD 分离 https://lmsys.org/blog/2026-06-01-hetero-epd/
- `sglang-vlm-performance-tuning-doc` · docs · 2026 · VLM Serving & Performance Tuning - SGLang — SGLang Team；VLM 服务与性能调优 https://docs.sglang.io/docs/advanced_features/vlm_performance_tuning
- `teacache-2024` · paper · 2024 · Timestep Embedding Tells: It's Time to Cache for Video Diffusion Model — Feng Liu, Shiwei Zhang, Xiaofeng Wang et al.；视频扩散的时序步缓存 https://arxiv.org/abs/2411.19108
- `vllm-epd-blog` · blog · 2025 · Encoder Disaggregation for Scalable Multimodal Model Serving — vLLM Team；多模态 encoder 分离与缓存 https://blog.vllm.ai/2025/12/15/vllm-epd.html
- `vllm-omni-blog` · blog · 2025 · Announcing vLLM-Omni: Easy, Fast, and Cheap Omni-Modality Model Serving — vLLM Team；全模态服务引擎 https://blog.vllm.ai/2025/11/30/vllm-omni.html
- `vllm-omni-diffusion-cache-blog` · blog · 2025 · vLLM-Omni Diffusion Cache Acceleration — vLLM-Omni Team；扩散缓存加速实践 https://blog.vllm.ai/2025/12/19/vllm-omni-diffusion-cache-acceleration.html

## 技术演进上下文

- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
