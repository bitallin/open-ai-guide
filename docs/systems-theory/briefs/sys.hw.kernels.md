# 写作简报 · GPU 编程与算子

- 主题 ID：`sys.hw.kernels`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/kernels.md`
- 单元目录：`src/content/handbook/systems/hw/kernels/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os, core.arch.attention, sys.hw.gpu
- 相关主题：sys.hw.compilers, sys.inf.kv, sys.hw.measure
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从 CUDA 线程层次到 Triton 块级 DSL，再到 FlashAttention 的 IO-aware 分块与重计算，算子实现决定硬件理论峰值能兑现多少；关注融合、在线 softmax、低精度、异步流水与推理专用注意力内核等具体技术。

## 本模块知识单元（按顺序写独立文件）

### 1. CUDA 执行模型与访存组织（`sys.hw.kernels.cuda`）
- 文件：`src/content/handbook/systems/hw/kernels/cuda.md`
- order：1
- 摘要：CUDA 程序把 kernel 启动为 grid/block/warp；性能核心在于线程映射、合并访存、共享内存分块与软件流水，让数据复用留在寄存器与共享内存中，并按硬件缓存行与内存事务对齐。
- 必须覆盖的要点：
  - kernel launch 的 grid/block 维度映射数据分块，block 内通过同步与共享内存协作
  - 合并访存使 warp 的 32 个请求落在连续 128B 扇区，提升事务效率
  - 共享内存分块配合双缓冲：Ampere 用 cp.async，Hopper 起 TMA 为独立异步引擎；还需 thread block cluster、warp specialization 与 persistent kernel 协同
  - occupancy 与寄存器溢出需要权衡：每线程寄存器过多会降低驻留 warp 数
  - 合并访存使 warp 请求落在连续 128B 扇区；结合 shared memory 分块与异步拷贝可隐藏 HBM 延迟
- 绑定来源 ID：cuda-guide、mit-6172、hopper-tuning-guide

### 2. Triton 块级编程（`sys.hw.kernels.triton`）
- 文件：`src/content/handbook/systems/hw/kernels/triton.md`
- order：2
- 摘要：Triton 用 Python DSL 在 block 粒度描述张量程序，编译器自动处理线程映射、共享内存分配与向量化，让研究者无需手写 CUDA 也能接近手写内核性能，并支持自动调优与自定义融合算子。
- 必须覆盖的要点：
  - 以 program_id 划分数据块，用 tl.load/store 与块级矩阵乘描述计算
  - 编译器负责 layout 转换、共享内存分配与 warp 级并行，减少样板代码
  - 通过 autotune 搜索 BLOCK_SIZE、num_warps、num_stages 等配置
  - 适合融合 kernel 与自定义算子，但复杂数据依赖仍可能需要 CUDA/CUTLASS
- 绑定来源 ID：triton-docs

### 3. FlashAttention 与 IO-aware 分块（`sys.hw.kernels.flash`）
- 文件：`src/content/handbook/systems/hw/kernels/flash.md`
- order：3
- 摘要：FlashAttention 不在 HBM 中物化 n×n 注意力矩阵，而是分块加载 Q/K/V 并在片上完成 online softmax 与重计算，把显存从 O(n²) 降到 O(n)，并大幅减少 HBM 读写。
- 必须覆盖的要点：
  - online softmax 维护运行最大值与归一化分母，分块累加注意力输出
  - 反向传播不保存注意力矩阵，而是按块重计算，用算力换 HBM 流量
  - FA-2 改进工作划分与并行度，减少非矩阵乘开销并提升 occupancy
  - FA-3 面向 Hopper 使用 TMA、异步 WGMMA 与 FP8 进一步逼近算力峰值；FA-4（2026）面向 Blackwell 做算法与内核流水协同设计
- 绑定来源 ID：flash-2022、flashattention-2、flashattention-3、fa4-2026

### 4. 算子融合与推理内核（`sys.hw.kernels.fusion`）
- 文件：`src/content/handbook/systems/hw/kernels/fusion.md`
- order：4
- 摘要：融合把逐元素操作、归一化或 GEMM epilogue 合并进同一 kernel，减少中间张量写回 HBM 与启动开销；在 Transformer 中体现为 RMSNorm+GEMM、SwiGLU、RoPE 与采样内核，推理侧还有针对 decode 的专用注意力内核。
- 必须覆盖的要点：
  - 垂直融合（elementwise 链）与水平融合（多输出共享读取）减少访存
  - GEMM epilogue 融合 bias、激活与量化，避免额外全局内存往返
  - 融合改变数值精度与舍入顺序，需要与数值稳定性一起验证
  - 本单元聚焦 elementwise、RMSNorm、SwiGLU、RoPE 与 GEMM epilogue 的融合；decode 注意力内核与 FlashInfer 见 sys.hw.kernels.decode 与推理系统
- 绑定来源 ID：flashattention-3、flashinfer

### 5. Decode 注意力、KV 布局与生成内核（`sys.hw.kernels.decode`）
- 文件：`src/content/handbook/systems/hw/kernels/decode.md`
- order：5
- 摘要：自回归 decode 每步只生成一个 token，注意力从 prefill 的 compute-bound 转为 KV 读取的 memory-bound：块表/paged KV 布局、split-KV 并行、GQA/MQA/MLA 的 head 布局、FP8/FP4 KV 与片上反量化，以及 CUDA Graph 下的启动与调度开销。
- 必须覆盖的要点：
  - prefill 与 decode 的 Roofline 位置差异，以及 KV 读取流量的估算
  - paged/block-sparse KV 布局与解码内核调度（FlashInfer 的可组合模板）
  - split-KV/长上下文负载均衡，以及 GQA/MLA 头布局对内核的影响
  - FP8/FP4 KV 在 Hopper/Blackwell 上的反量化与带宽权衡
  - 与 CUDA Graph、连续批处理的接口和内核启动开销
- 绑定来源 ID：flashinfer、flashattention-3、fa4-2026、liminal-2025、fp4-kv-hopper-2026、vllm-docs、fp4-fa4-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `flash-2022` · paper · 2022 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness — Dao et al.；同行评议（NeurIPS 2022）；IO 感知精确注意力，训练与长上下文加速的基础工作 https://arxiv.org/abs/2205.14135
- `triton-docs` · docs · 2025 · Triton language and compiler documentation — Triton Team；官方文档（一手） https://triton-lang.org/main/index.html
- `flashattention-3` · paper · 2024 · FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision — Shah et al.；预印本；面向 Hopper 的异步指令与 FP8 低精度设计 https://arxiv.org/abs/2407.08608
- `flashinfer` · paper · 2025 · FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving — Ye et al.；同行评议（MLSys 2025）；可定制的推理注意力内核与 KV 调度 https://arxiv.org/abs/2501.01005
- `fa4-2026` · paper · 2026 · FlashAttention-4: Algorithm and Kernel Pipelining Co-Design for Asymmetric Hardware Scaling — Ted Zadouri, Markus Hoehnerbach, Jay Shah et al.；FlashAttention-4：面向 Blackwell 的算法与内核流水协同设计 https://arxiv.org/abs/2603.05451

单元绑定来源：
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `fa4-2026` · paper · 2026 · FlashAttention-4: Algorithm and Kernel Pipelining Co-Design for Asymmetric Hardware Scaling — Ted Zadouri, Markus Hoehnerbach, Jay Shah et al.；FlashAttention-4：面向 Blackwell 的算法与内核流水协同设计 https://arxiv.org/abs/2603.05451
- `flash-2022` · paper · 2022 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness — Dao et al.；同行评议（NeurIPS 2022）；IO 感知精确注意力，训练与长上下文加速的基础工作 https://arxiv.org/abs/2205.14135
- `flashattention-2` · paper · 2023 · FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning — Dao；预印本；改进并行度与工作划分，减少非矩阵乘开销 https://arxiv.org/abs/2307.08691
- `flashattention-3` · paper · 2024 · FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision — Shah et al.；预印本；面向 Hopper 的异步指令与 FP8 低精度设计 https://arxiv.org/abs/2407.08608
- `flashinfer` · paper · 2025 · FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving — Ye et al.；同行评议（MLSys 2025）；可定制的推理注意力内核与 KV 调度 https://arxiv.org/abs/2501.01005
- `fp4-fa4-2026` · paper · 2026 · Hardware-Aware FP4 FlashAttention-4 — Robert Hu；硬件感知的 FP4 FlashAttention-4 https://arxiv.org/abs/2609.04105
- `fp4-kv-hopper-2026` · paper · 2026 · Faster than FP8 Without FP4 Hardware: 4-bit KV-Cache Decoding on Hopper GPUs — Jian Zhang；无 FP4 硬件时 Hopper 上的 4-bit KV decode https://arxiv.org/abs/2611.30027
- `hopper-tuning-guide` · docs · 2026 · NVIDIA Hopper Tuning Guide — NVIDIA；官方调优指南（v13.5）：TMA、thread block cluster、HBM3 与 L2 https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html
- `liminal-2025` · paper · 2025 · LIMINAL: Exploring The Frontiers of LLM Decode Performance — Michael Davies, Neal Crago, Karthikeyan Sankaralingam et al.；自回归 decode 的硬件瓶颈与性能上限建模 https://arxiv.org/abs/2507.14397
- `mit-6172` · course · 2018 · MIT 6.172: Performance Engineering of Software Systems — MIT OCW；经典课程；缓存、并行与性能工程方法 https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/
- `triton-docs` · docs · 2025 · Triton language and compiler documentation — Triton Team；官方文档（一手） https://triton-lang.org/main/index.html
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/

## 技术演进上下文

- 阶段「早期方法」：CUDA 编程模型与 cuBLAS/cuDNN 让开发者直接编排线程与共享内存；Google 的 TPUv1 用脉动阵列验证推理专用路线；手写 GEMM 与卷积内核成为性能优化的主要手段，性能剖析依赖计时与计数器。（局限：手写内核门槛高、可移植性差，且早期 GPU 缺少低精度矩阵单元与大容量高带宽显存。）
- 阶段「核心瓶颈」：模型规模与序列长度增长后，注意力 O(n²) 显存、HBM 带宽、内核启动开销与跨节点互联带宽依次成为瓶颈；数据加载与存储层次也会让 GPU 周期性空转，算力峰值与有效吞吐差距拉大。（局限：这些瓶颈分属内存、计算、通信与 I/O 不同层次，单点优化常把压力转移到下一层。）
- 阶段「技术突破」：FlashAttention 用分块与重计算减少 HBM 读写，Tensor Core 与 BF16/FP8 提升矩阵吞吐，NVLink/NVSwitch 与 InfiniBand/RDMA 把强通信留在高带宽域；这些工作把系统从算力受限推进到互联与访存协同优化。（局限：低精度与重计算引入数值稳定性和额外计算代价，拓扑感知编程也提高了软件栈复杂度。）
- 阶段「方法分化」：路线分化为通用 GPU 加灵活编译栈（CUDA、Triton、torch.compile/Inductor）与专用加速器加静态编译（TPU/XLA）两类；训练偏好大矩阵吞吐与低精度，推理更关注带宽、KV 与延迟，优化目标进一步分离。（局限：两条路线在可编程性、模型覆盖速度与极限效率之间取舍，迁移成本高且生态割裂。）
- 阶段「开放问题」：开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。（局限：这些问题跨越硬件、编译与测量方法，需要可复现基准与开放数据支撑，现有结论常依赖厂商配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：核心阶段 · 量化、投机解码与算子

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
