# 写作简报 · GPU 架构与性能模型

- 主题 ID：`sys.hw.gpu`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/gpu.md`
- 单元目录：`src/content/handbook/systems/hw/gpu/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os, fnd.dl.architecture
- 相关主题：sys.hw.measure, sys.hw.kernels, sys.train.efficiency, sys.inf.kv
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从流式多处理器、寄存器文件、共享内存到 HBM，GPU 靠大量常驻线程隐藏访存延迟；Tensor Core 提供低精度矩阵乘吞吐。理解算术强度与 Roofline 模型，才能判断算子受算力还是带宽限制，并解释融合、分块与重计算的收益来源。

## 本模块知识单元（按顺序写独立文件）

### 1. SM 与线程执行模型（`sys.hw.gpu.sm`）
- 文件：`src/content/handbook/systems/hw/gpu/sm.md`
- order：1
- 摘要：GPU 以流式多处理器（SM）为调度单元，线程以 32 线程的 warp 方式执行、按 block 分配到 SM；warp 调度器在就绪 warp 间切换以隐藏长延迟，分支分化与资源占用决定实际吞吐。
- 必须覆盖的要点：
  - SIMT 执行：同一 warp 的 32 条线程共享指令流，分支分化会串行化不同路径
  - 大量常驻 warp（occupancy）用于隐藏 HBM 长延迟，但受寄存器与共享内存配额限制
  - grid/block/warp/thread 的层级映射决定负载均衡与尾部效应
  - 访存合并（coalescing）决定事务利用率，延迟隐藏不能替代带宽效率
  - NVIDIA warp 为 32 线程，AMD wavefront 为 64；Hopper 起 thread block cluster 可把多个 block 协同调度到同一 GPC
- 绑定来源 ID：cuda-guide、hopper-bench-2024、hopper-blog、cs149-2025

### 2. 寄存器、共享内存与 HBM 层次（`sys.hw.gpu.memory`）
- 文件：`src/content/handbook/systems/hw/gpu/memory.md`
- order：2
- 摘要：GPU 存储层次由线程私有寄存器、block 共享的共享内存/L1、L2 与 HBM 组成；容量与带宽逐级递减、延迟逐级递增，算子必须通过分块与数据复用把访问留在片上，否则会撞上内存墙。
- 必须覆盖的要点：
  - 每个 SM 的寄存器文件（约 64K 个 32bit 寄存器）是线程私有最快的存储，用量决定可驻留 warp 数
  - 共享内存由 block 内线程共享，可显式分块复用，需避免 bank conflict
  - HBM 容量大但延迟数百周期；带宽按代际分别为 A100 约 1.5–2.0 TB/s、H100 SXM 3.35 TB/s、H200 4.8 TB/s、B200 约 8 TB/s/GPU（厂商规格口径，配置不同会变化）
  - 从 HBM 搬运到片上的字节数与计算量之比即算术强度，决定是否受内存墙约束
- 绑定来源 ID：cuda-guide、ai-memory-wall

### 3. Tensor Core 与矩阵单元（`sys.hw.gpu.tensorcore`）
- 文件：`src/content/handbook/systems/hw/gpu/tensorcore.md`
- order：3
- 摘要：Tensor Core 在 warp 级 MMA 指令内完成小矩阵乘累加，吞吐远高于标量 CUDA Core；它原生支持 FP16/BF16/TF32/FP8 等低精度输入与 FP32 累加，但矩阵形状、数据布局与精度约束必须被内核显式匹配。
- 必须覆盖的要点：
  - 单条 warp 级 MMA 指令完成小矩阵乘累加，吞吐远高于 CUDA Core 的标量 FMA
  - 支持 FP16/BF16/TF32/FP8 及 FP6/FP4（含 MXFP8/MXFP6/MXFP4/NVFP4 块缩放）输入与 FP32 累加；Hopper WGMMA 与 Blackwell 5 代 Tensor Core 的 tcgen05/TMEM 带来异步与 2-CTA 编程模型
  - 矩阵分块形状（如 16x8x16、64x256x16 等）约束必须通过 tiling 与 layout 契合硬件
  - 结构化稀疏是额外吞吐来源，但要求权重满足特定稀疏模式
- 绑定来源 ID：hopper-blog、flashattention-3、blackwell-blog、cuda-guide

### 4. Roofline 与算术强度（`sys.hw.gpu.roofline`）
- 文件：`src/content/handbook/systems/hw/gpu/roofline.md`
- order：4
- 摘要：Roofline 把算子性能上界写成 min(峰值算力, 带宽 × 算术强度)，算术强度是每字节 HBM 流量对应的浮点运算数；它解释了为什么 attention 与 decode 常受带宽限制，而大矩阵乘可以跑满算力。
- 必须覆盖的要点：
  - 算术强度 I = FLOPs / Bytes；拐点（ridge point）= 峰值算力 / 峰值带宽
  - I 低于拐点时受内存带宽限制（memory-bound），高于拐点时受算力限制（compute-bound）
  - decode 每生成一个 token 需读取全部权重与 KV cache，算术强度低，常受带宽限制
  - Roofline 是上界模型，还需考虑 occupancy、指令发射、同步与通信开销
- 绑定来源 ID：roofline-2009、ai-memory-wall

### 5. Hopper/Blackwell 代际与异步执行（`sys.hw.gpu.generations`）
- 文件：`src/content/handbook/systems/hw/gpu/generations.md`
- order：5
- 摘要：从 Hopper 到 Blackwell/Blackwell Ultra，SM 增加 TMA、thread block cluster、warpgroup MMA（WGMMA）、warp specialization 与 Tensor Memory（TMEM）；Blackwell 的 5 代 Tensor Core（tcgen05）支持 2-CTA MMA 与块缩放 FP4/FP6/FP8，并配合 HBM3e 与双 die 封装。
- 必须覆盖的要点：
  - TMA 把多维张量搬运从线程指令解耦为异步引擎，配合 mbarrier 形成多级流水
  - thread block cluster 与 distributed shared memory 让多个 SM 协同共享数据
  - WGMMA/tcgen05 的异步、warpgroup/单线程发射模型与 2-CTA 协同；TMEM 与寄存器/共享内存的分工
  - 代际吞吐口径（dense/sparse、FP16/FP8/FP4）必须注明，不能跨精度横比
  - HBM3e/双 die 封装对容量与带宽的影响，以及新的并行/放置约束
- 绑定来源 ID：hopper-bench-2024、blackwell-blog、blackwell-tuning-guide、hopper-tuning-guide、ptx-isa、tma-characterization-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `ai-memory-wall` · survey · 2024 · AI and Memory Wall — Gholami et al.；同行评议（IEEE Micro）；内存墙与带宽受限分析 https://arxiv.org/abs/2403.14123
- `hopper-blog` · blog · 2022 · NVIDIA Hopper Architecture In-Depth — NVIDIA Technical Blog；工程博客（一手） https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- `blackwell-blog` · blog · 2026 · NVIDIA Blackwell Architecture — NVIDIA；官方架构页：Blackwell/Blackwell Ultra、FP4、Transformer Engine、GB200 NVL72 https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- `hopper-bench-2024` · paper · 2024 · Benchmarking and Dissecting the Nvidia Hopper GPU Architecture — Weile Luo, Ruibo Fan, Zeyu Li et al.；Hopper 微基准与架构剖析（SM/Tensor Core/TMA/存储层次实测） https://arxiv.org/abs/2402.13499
- `cs149-2025` · course · 2025 · Stanford CS149: Parallel Computing — Stanford；并行计算课程：GPU 架构、CUDA、DNN 加速与数据中心 https://cs149.stanford.edu/

单元绑定来源：
- `ai-memory-wall` · survey · 2024 · AI and Memory Wall — Gholami et al.；同行评议（IEEE Micro）；内存墙与带宽受限分析 https://arxiv.org/abs/2403.14123
- `blackwell-blog` · blog · 2026 · NVIDIA Blackwell Architecture — NVIDIA；官方架构页：Blackwell/Blackwell Ultra、FP4、Transformer Engine、GB200 NVL72 https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- `blackwell-tuning-guide` · docs · 2026 · NVIDIA Blackwell Tuning Guide — NVIDIA；官方调优指南（v13.5）：Blackwell 内核与内存优化 https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html
- `cs149-2025` · course · 2025 · Stanford CS149: Parallel Computing — Stanford；并行计算课程：GPU 架构、CUDA、DNN 加速与数据中心 https://cs149.stanford.edu/
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `flashattention-3` · paper · 2024 · FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision — Shah et al.；预印本；面向 Hopper 的异步指令与 FP8 低精度设计 https://arxiv.org/abs/2407.08608
- `hopper-bench-2024` · paper · 2024 · Benchmarking and Dissecting the Nvidia Hopper GPU Architecture — Weile Luo, Ruibo Fan, Zeyu Li et al.；Hopper 微基准与架构剖析（SM/Tensor Core/TMA/存储层次实测） https://arxiv.org/abs/2402.13499
- `hopper-blog` · blog · 2022 · NVIDIA Hopper Architecture In-Depth — NVIDIA Technical Blog；工程博客（一手） https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- `hopper-tuning-guide` · docs · 2026 · NVIDIA Hopper Tuning Guide — NVIDIA；官方调优指南（v13.5）：TMA、thread block cluster、HBM3 与 L2 https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html
- `ptx-isa` · docs · 2026 · NVIDIA PTX ISA — NVIDIA；PTX ISA 9.5：tcgen05、Tensor Memory、mxf8f6f4/mxf4/mxf4nvf4 指令 https://docs.nvidia.com/cuda/parallel-thread-execution/index.html
- `roofline-2009` · paper · 2009 · Roofline: An Insightful Visual Performance Model for Multicore Architectures — Williams, Waterman, Patterson；经典论文；ACM 站点对 curl 返回 403，未标记 verified；模型本身为同行评议经典 https://dl.acm.org/doi/10.1145/1498765.1498785
- `tma-characterization-2026` · paper · 2026 · When and Why to Use TMA: A Workload-Grounded Characterization of Tensor Memory Acceleration on NVIDIA Hopper GPUs — Christin David Bose, Cesar Avalos, Junrui Pan et al.；TMA 何时有收益：面向工作负载的 Hopper 张量内存加速刻画 https://arxiv.org/abs/2610.34907

## 技术演进上下文

- 阶段「问题背景」：深度学习以大规模矩阵乘与注意力为主，CPU 的标量核心和通用内存层次难以提供足够吞吐；研究者把 GPU 用于训练，并需要解释为何不同算子在相同硬件上性能相差数倍，性能建模与专用硬件由此进入视野。（局限：早期讨论停留在单卡峰值算力，忽视了显存容量、带宽与多卡通信对实际任务的约束。）
- 阶段「理论基础」：SIMT 执行模型、寄存器与共享内存层次以及 Roofline 模型构成理论基础：算术强度决定算子受算力还是带宽限制，访存合并与 occupancy 决定延迟隐藏程度；集合通信与拓扑分析则给出多卡扩展的上界。（局限：Roofline 只是上界近似，难以刻画同步、指令发射、分支分化与网络拥塞等真实开销。）
- 阶段「早期方法」：CUDA 编程模型与 cuBLAS/cuDNN 让开发者直接编排线程与共享内存；Google 的 TPUv1 用脉动阵列验证推理专用路线；手写 GEMM 与卷积内核成为性能优化的主要手段，性能剖析依赖计时与计数器。（局限：手写内核门槛高、可移植性差，且早期 GPU 缺少低精度矩阵单元与大容量高带宽显存。）
- 阶段「技术突破」：FlashAttention 用分块与重计算减少 HBM 读写，Tensor Core 与 BF16/FP8 提升矩阵吞吐，NVLink/NVSwitch 与 InfiniBand/RDMA 把强通信留在高带宽域；这些工作把系统从算力受限推进到互联与访存协同优化。（局限：低精度与重计算引入数值稳定性和额外计算代价，拓扑感知编程也提高了软件栈复杂度。）
- 阶段「当前主流」：当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。（局限：主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型数据工程师（`data`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 多模态算法工程师（`multimodal`）：进阶 · 多模态训练与推理系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：核心阶段 · Transformer 推理与硬件基础
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：进阶 · 端侧与训练工程

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
