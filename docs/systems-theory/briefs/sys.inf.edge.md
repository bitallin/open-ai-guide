# 写作简报 · 端侧与边缘推理

- 主题 ID：`sys.inf.edge`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/edge.md`
- 单元目录：`src/content/handbook/systems/inf/edge/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.quant, sys.inf.kv, sys.hw.storage
- 相关主题：sys.inf.spec, app.product.api, core.mm.embodied
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

端侧推理在手机、PC、车载与边缘服务器上运行，受显存、功耗、散热与网络波动约束；通过量化、蒸馏、小模型与 offload 降低资源需求，并使用 llama.cpp、MLC 等运行时在异构设备上部署。

## 本模块知识单元（按顺序写独立文件）

### 1. 资源约束与模型压缩（`sys.inf.edge.constraints`）
- 文件：`src/content/handbook/systems/inf/edge/constraints.md`
- order：1
- 摘要：端侧内存通常只有数 GB，带宽与功耗受限；4-bit 权重量化、KV 量化、剪枝/蒸馏与小模型是主要手段，需在质量、内存与延迟间取舍。
- 必须覆盖的要点：
  - 仅权重：7B × 4 bit ≈ 3.5 GB，加缩放/元数据与运行时约 4 GB；还需 KV、激活与框架开销，端侧上下文与并发会显著增加总内存
  - 端侧 decode 权重读取是瓶颈，量化直接提升 token/s
  - 散热与电池限制持续功耗，峰值算力不可持续
  - NPU/GPU/CPU 异构执行需算子覆盖与回退路径
- 绑定来源 ID：awq、llama-cpp-repo、qwen3-2025、powerinfer2-2024

### 2. Offload 与内存层级（`sys.inf.edge.offload`）
- 文件：`src/content/handbook/systems/inf/edge/offload.md`
- order：2
- 摘要：当模型大于设备内存时，FlexGen 等把权重与 KV cache 放到 CPU/SSD，并按计算图调度 IO 与计算重叠；以吞吐换显存，适合离线批处理而非低延迟交互。
- 必须覆盖的要点：
  - 将权重、KV cache 分层存放于 GPU/CPU/SSD，按层预取
  - FlexGen 用线性规划搜索批大小、token 块与 GPU 驻留比例
  - FlexGen 的取舍适合高吞吐离线任务；现代专家/层 offload 与统一内存（PowerInfer、LLM in a flash、MoE-Infinity）可在消费级设备做交互式推理，取决于命中率与预取
  - 移动端可用统一内存（如 Apple Silicon）减少显式拷贝
- 绑定来源 ID：flexgen、llm-in-a-flash-2023、powerinfer-2023、llama-cpp-repo

### 3. 端侧运行时与硬件适配（`sys.inf.edge.runtime`）
- 文件：`src/content/handbook/systems/inf/edge/runtime.md`
- order：3
- 摘要：llama.cpp 用 GGUF 格式与 CPU/GPU 混合后端支持多种量化；移动与浏览器侧有 MLC-LLM、WebGPU 与 ONNX Runtime 等路径，重点在算子覆盖、内存管理与低开销调度。
- 必须覆盖的要点：
  - GGUF 打包权重与量化参数，llama.cpp 支持 CPU SIMD、Metal、CUDA 等后端
  - ggml 等轻量计算图避免重框架开销，启动快、依赖少
  - 端侧多使用小批量或单流，continuous batching 收益有限
  - 模型更新与 LoRA 热插拔需考虑存储与签名校验
  - 除 llama.cpp 外，MLC-LLM（TVM 多后端）、WebLLM（WebGPU）、ExecuTorch 与 ONNX Runtime GenAI 覆盖移动/浏览器/边缘 NPU；需关注算子覆盖与回退
- 绑定来源 ID：llama-cpp-repo、mlc-llm-repo、webllm-2024、executorch-docs、onnxruntime-genai-docs

### 4. 端云协同与隐私（`sys.inf.edge.cloud`）
- 文件：`src/content/handbook/systems/inf/edge/cloud.md`
- order：4
- 摘要：端云协同把简单请求留在端侧、复杂请求上云，或由云端验证端侧草稿；可减少带宽与隐私暴露，但引入网络延迟、离线可用性与数据同步问题。
- 必须覆盖的要点：
  - 按任务难度与隐私级别路由到端侧小模型或云端大模型
  - 投机解码可由云模型验证端侧草稿，平衡延迟与质量
  - 端侧保留原始数据、云端只收脱敏特征，降低隐私风险
  - 弱网与离线场景需本地缓存与降级策略
- 绑定来源 ID：speculative-decoding、flexgen、llama-cpp-repo、serverlessllm

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `flexgen` · paper · 2023 · FlexGen: High-Throughput Generative Inference of Large Language Models with a Single GPU — Sheng et al.；同行评议（ICML 2023）；单卡 offload 与吞吐导向调度 https://arxiv.org/abs/2303.06865
- `awq` · paper · 2023 · AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration — Lin et al.；同行评议（MLSys 2024 最佳论文）；激活感知通道缩放权重量化 https://arxiv.org/abs/2306.00978
- `llama-cpp-repo` · project · 2025 · llama.cpp repository — ggml-org；开源项目（一手）；GGUF 量化与端侧运行时 https://github.com/ggml-org/llama.cpp
- `webllm-2024` · paper · 2024 · WebLLM: A High-Performance In-Browser LLM Inference Engine — Charlie F. Ruan, Yucheng Qin, Akaash R. Parthasarathy et al.；浏览器内 WebGPU 推理引擎 https://arxiv.org/abs/2412.15803
- `mlc-llm-repo` · project · 2025 · mlc-ai/mlc-llm repository — MLC AI；基于 TVM 的多后端端侧 LLM 引擎（链接检查超时或失败，未完成自动核验） https://github.com/mlc-ai/mlc-llm
- `powerinfer-2023` · paper · 2023 · PowerInfer: Fast Large Language Model Serving with a Consumer-grade GPU — Yixin Song, Zeyu Mi, Haotong Xie et al.；消费级 GPU 上的稀疏激活推理 https://arxiv.org/abs/2312.12456

单元绑定来源：
- `awq` · paper · 2023 · AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration — Lin et al.；同行评议（MLSys 2024 最佳论文）；激活感知通道缩放权重量化 https://arxiv.org/abs/2306.00978
- `executorch-docs` · docs · 2025 · ExecuTorch documentation — PyTorch；PyTorch 端侧推理运行时 https://pytorch.org/executorch/stable/
- `flexgen` · paper · 2023 · FlexGen: High-Throughput Generative Inference of Large Language Models with a Single GPU — Sheng et al.；同行评议（ICML 2023）；单卡 offload 与吞吐导向调度 https://arxiv.org/abs/2303.06865
- `llama-cpp-repo` · project · 2025 · llama.cpp repository — ggml-org；开源项目（一手）；GGUF 量化与端侧运行时 https://github.com/ggml-org/llama.cpp
- `llm-in-a-flash-2023` · paper · 2023 · LLM in a flash: Efficient Large Language Model Inference with Limited Memory — Keivan Alizadeh, Iman Mirzadeh, Dmitry Belenko et al.；闪存/SSD 权重流式加载 https://arxiv.org/abs/2312.11514
- `mlc-llm-repo` · project · 2025 · mlc-ai/mlc-llm repository — MLC AI；基于 TVM 的多后端端侧 LLM 引擎（链接检查超时或失败，未完成自动核验） https://github.com/mlc-ai/mlc-llm
- `onnxruntime-genai-docs` · docs · 2025 · ONNX Runtime GenAI documentation — Microsoft；ONNX Runtime 生成式 AI 推理 API https://onnxruntime.ai/docs/genai/
- `powerinfer-2023` · paper · 2023 · PowerInfer: Fast Large Language Model Serving with a Consumer-grade GPU — Yixin Song, Zeyu Mi, Haotong Xie et al.；消费级 GPU 上的稀疏激活推理 https://arxiv.org/abs/2312.12456
- `powerinfer2-2024` · paper · 2024 · PowerInfer-2: Fast Large Language Model Inference on a Smartphone — Zhenliang Xue, Yixin Song, Zeyu Mi et al.；智能手机上的 MoE 推理 https://arxiv.org/abs/2406.06282
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388
- `serverlessllm` · paper · 2024 · ServerlessLLM: Low-Latency Serverless Inference for Large Language Models — Fu et al.；同行评议（OSDI 2024）；分层存储加载与模型冷启动优化 https://arxiv.org/abs/2401.14351
- `speculative-decoding` · paper · 2022 · Fast Inference from Transformers via Speculative Decoding — Leviathan et al.；同行评议（ICML 2023 Oral）；投机解码与接受率分析 https://arxiv.org/abs/2211.17192
- `webllm-2024` · paper · 2024 · WebLLM: A High-Performance In-Browser LLM Inference Engine — Charlie F. Ruan, Yucheng Qin, Akaash R. Parthasarathy et al.；浏览器内 WebGPU 推理引擎 https://arxiv.org/abs/2412.15803

## 技术演进上下文

- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- Agent Infra 工程师（`agent-infra`）：前沿 · 长时沙箱与隔离前沿
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
