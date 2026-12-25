# 写作简报 · 推理引擎架构

- 主题 ID：`sys.inf.engine`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/engine.md`
- 单元目录：`src/content/handbook/systems/inf/engine/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.kv, sys.inf.batching
- 相关主题：sys.hw.kernels, sys.hw.compilers, sys.inf.distributed, sys.inf.serving
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理引擎把模型加载、图执行、KV 管理、批调度、采样与流式输出组合成服务运行时；vLLM、SGLang、TensorRT-LLM 在易用性、前端语言、编译优化与硬件适配上各有取舍，核心是让内核、调度与内存高效协同。

## 本模块知识单元（按顺序写独立文件）

### 1. 引擎分层与请求生命周期（`sys.inf.engine.arch`）
- 文件：`src/content/handbook/systems/inf/engine/arch.md`
- order：1
- 摘要：典型引擎包含前端 API（OpenAI 兼容）、tokenizer、调度器、模型执行器、KV 管理器、采样器与流式输出；请求经历准入、排队、prefill、decode、停止与后处理。
- 必须覆盖的要点：
  - OpenAI 兼容 API 与流式 SSE 降低应用迁移成本
  - 调度器决定每步 batch 组成，执行器调用模型与内核，KV 管理器追踪块
  - 采样支持 temperature/top-p/top-k、重复惩罚与结构化约束
  - 引擎需暴露队列、吞吐、缓存命中等指标供容量规划与告警
- 绑定来源 ID：vllm-docs、sglang、vllm-anatomy-blog

### 2. 执行后端与内核优化（`sys.inf.engine.runtime`）
- 文件：`src/content/handbook/systems/inf/engine/runtime.md`
- order：2
- 摘要：引擎通过自定义注意力内核、CUDA Graph、算子融合与量化内核降低开销；TensorRT-LLM 依赖编译期优化与手工内核，vLLM/SGLang 偏向灵活运行时与社区内核集成。
- 必须覆盖的要点：
  - CUDA Graph 捕获 decode 图减少内核启动开销，适合稳态批处理
  - 注意力后端可替换（FlashAttention、FlashInfer、PagedAttention kernel）
  - TensorRT-LLM 早期以 TensorRT 编译引擎为主，现已提供 PyTorch 后端与 in-flight batching，并支持 CUDA Graph/量化内核；vLLM/SGLang 也使用 torch.compile/CUDA Graph 与可插拔注意力后端（FlashAttention/FlashInfer/FlashMLA）
  - 引擎需权衡编译时间与硬件绑定，以及开箱易用性与模型覆盖速度
- 绑定来源 ID：tensorrt-llm-repo、flashinfer、vllm-v1-blog、vllm-cuda-graph-doc

### 3. SGLang 与结构化程序执行（`sys.inf.engine.sglang`）
- 文件：`src/content/handbook/systems/inf/engine/sglang.md`
- order：3
- 摘要：SGLang 的前端提供 gen/select/并行分支等原语表达 LLM 程序，后端用 RadixAttention 复用前缀 KV，并支持约束解码与高并发调度，面向 Agent 与多轮结构化工作负载。
- 必须覆盖的要点：
  - 前端 DSL 支持分支、并行与循环，把多次模型调用编译成执行计划
  - RadixAttention 用基数树缓存前缀 KV，自动在请求间共享
  - 支持 JSON schema 与正则约束解码，减少无效生成与后处理
  - 面向高并发多轮场景，缓存命中与调度是关键收益来源
- 绑定来源 ID：sglang、sglang-docs、sglang-v04-blog

### 4. 模块化与硬件适配（`sys.inf.engine.ecosystem`）
- 文件：`src/content/handbook/systems/inf/engine/ecosystem.md`
- order：4
- 摘要：引擎通过插件化模型、并行后端与量化格式覆盖多硬件；vLLM 提供 PagedAttention、continuous batching 与多种并行/量化支持，并暴露调度配置供研究，生态还包括分布式 KV、LoRA 与推理服务框架。
- 必须覆盖的要点：
  - vLLM 支持 TP/PP/EP、多种量化与 prefix caching，社区模型覆盖广
  - LoRA 适配器可动态挂载，多租户共享基座权重
  - 插件化后端接入不同 GPU 或加速器，减少重复实现注意力内核
  - 引擎之外还有推理路由层与服务网格，需统一指标与限流
- 绑定来源 ID：vllm-docs、sglang-docs、vllm-lora-doc、dynamo-docs

### 5. 注意力内核、图捕获与编译（`sys.inf.engine.kernels`）
- 文件：`src/content/handbook/systems/inf/engine/kernels.md`
- order：5
- 摘要：推理性能取决于内核与图执行：FlashAttention-2/3、FlashInfer、FlashMLA、PagedAttention kernel 分别优化长序列、推理服务、MLA 与分页访问；CUDA Graph/torch.compile 降低启动与调度开销，引擎需在可插拔内核与编译优化间平衡。
- 必须覆盖的要点：
  - IO 感知分块与 decode 专用内核如何减少 HBM 读写与启动开销
  - FlashInfer 的可定制 prefill/decode 内核与 MLA/稀疏注意力专用内核（FlashMLA、DeepGEMM）
  - CUDA Graph/piecewise graph 捕获静态 decode 图，降低 Python 与启动开销
  - torch.compile 与引擎集成对动态形状与重编译的约束
  - 内核需支持分页 KV、变长序列与连续批处理，且依赖 GPU 架构与精度
- 绑定来源 ID：flash-2022、flashattention-3、flashinfer、flashmla-repo、deepgemm-repo、vllm-v1-blog、vllm-cuda-graph-doc、vllm-deepseek32-blog

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `tensorrt-llm-repo` · project · 2025 · NVIDIA TensorRT-LLM repository — NVIDIA；开源项目与文档（一手） https://github.com/NVIDIA/TensorRT-LLM
- `vllm-v1-blog` · blog · 2025 · vLLM V1: A Major Upgrade to vLLM's Core Architecture — vLLM Team；V1 调度器、zero-overhead prefix caching、piecewise CUDA Graph https://blog.vllm.ai/2025/01/27/v1-alpha-release.html
- `sglang-v04-blog` · blog · 2024 · SGLang v0.4: Zero-Overhead Batch Scheduler, Cache-Aware Load Balancer, Faster Structured Outputs — SGLang Team；零开销调度与缓存感知负载均衡 https://lmsys.org/blog/2024-12-04-sglang-v0-4/
- `flashinfer` · paper · 2025 · FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving — Ye et al.；同行评议（MLSys 2025）；可定制的推理注意力内核与 KV 调度 https://arxiv.org/abs/2501.01005
- `trtllm-quant-doc` · docs · 2025 · Quantization - TensorRT LLM — NVIDIA；TensorRT-LLM 量化支持 https://nvidia.github.io/TensorRT-LLM/features/quantization.html

单元绑定来源：
- `deepgemm-repo` · project · 2025 · deepseek-ai/DeepGEMM repository — DeepSeek-AI；FP8 GEMM 内核库（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepGEMM
- `dynamo-docs` · docs · 2025 · NVIDIA Dynamo documentation — NVIDIA；推理服务编排与分布式运行时 https://docs.nvidia.com/dynamo/latest/
- `flash-2022` · paper · 2022 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness — Dao et al.；同行评议（NeurIPS 2022）；IO 感知精确注意力，训练与长上下文加速的基础工作 https://arxiv.org/abs/2205.14135
- `flashattention-3` · paper · 2024 · FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision — Shah et al.；预印本；面向 Hopper 的异步指令与 FP8 低精度设计 https://arxiv.org/abs/2407.08608
- `flashinfer` · paper · 2025 · FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving — Ye et al.；同行评议（MLSys 2025）；可定制的推理注意力内核与 KV 调度 https://arxiv.org/abs/2501.01005
- `flashmla-repo` · project · 2025 · deepseek-ai/FlashMLA repository — DeepSeek-AI；MLA 专用注意力内核（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/FlashMLA
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `sglang-docs` · docs · 2025 · SGLang documentation — SGLang Team；官方文档（一手） https://docs.sglang.ai/
- `sglang-v04-blog` · blog · 2024 · SGLang v0.4: Zero-Overhead Batch Scheduler, Cache-Aware Load Balancer, Faster Structured Outputs — SGLang Team；零开销调度与缓存感知负载均衡 https://lmsys.org/blog/2024-12-04-sglang-v0-4/
- `tensorrt-llm-repo` · project · 2025 · NVIDIA TensorRT-LLM repository — NVIDIA；开源项目与文档（一手） https://github.com/NVIDIA/TensorRT-LLM
- `vllm-anatomy-blog` · blog · 2025 · Inside vLLM: Anatomy of a High-Throughput LLM Inference System — vLLM Team；引擎内部架构长文 https://blog.vllm.ai/2025/09/05/anatomy-of-vllm.html
- `vllm-cuda-graph-doc` · docs · 2025 · CUDA Graphs - vLLM — vLLM Team；CUDA Graph 设计 https://docs.vllm.ai/en/latest/design/cuda_graphs.html
- `vllm-deepseek32-blog` · blog · 2025 · DeepSeek-V3.2-Exp in vLLM: Fine-Grained Sparse Attention in Action — vLLM Team；细粒度稀疏注意力（DSA）服务 https://blog.vllm.ai/2025/09/29/deepseek-v3-2.html
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `vllm-lora-doc` · docs · 2025 · LoRA Adapters - vLLM — vLLM Team；多 LoRA 服务 https://docs.vllm.ai/en/latest/features/lora.html
- `vllm-v1-blog` · blog · 2025 · vLLM V1: A Major Upgrade to vLLM's Core Architecture — vLLM Team；V1 调度器、zero-overhead prefix caching、piecewise CUDA Graph https://blog.vllm.ai/2025/01/27/v1-alpha-release.html

## 技术演进上下文

- 阶段「早期方法」：早期服务采用静态批处理与请求级调度，长请求阻塞短请求、padding 浪费严重；Orca 提出迭代级调度与选择性批处理，首次把生成请求按迭代动态组批，并用独立调度器协调多卡。（局限：KV cache 仍按最大长度预留，显存碎片率高达六成以上，限制了并发数与长上下文支持。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：先修知识
- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · KV Cache、批处理与引擎
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 在线系统与记忆
- Agent Infra 工程师（`agent-infra`）：先修知识

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
