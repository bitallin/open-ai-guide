# 写作简报 · 计算图与编译器

- 主题 ID：`sys.hw.compilers`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/compilers.md`
- 单元目录：`src/content/handbook/systems/hw/compilers/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.pytorch, fnd.eng.os
- 相关主题：sys.hw.kernels, sys.train.frameworks, sys.inf.engine
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从计算图捕获、算子融合到代码生成，编译器把高层 PyTorch/JAX 程序映射到 GPU；TVM、MLIR、XLA 与 torch.compile/Inductor 代表不同抽象层次与优化路径，也决定动态形状、图断裂与编译开销的取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 计算图、IR 与 pass 管线（`sys.hw.compilers.ir`）
- 文件：`src/content/handbook/systems/hw/compilers/ir.md`
- order：1
- 摘要：编译器先把框架程序降到高层数据流图，再经多层 IR（如 MLIR dialect）执行常量折叠、布局传播、算子融合与分块，最终生成设备代码；分层 IR 让不同硬件共享优化基础设施。
- 必须覆盖的要点：
  - 计算图捕获张量运算与依赖，但 Python 控制流与数据依赖分支会导致图断裂
  - MLIR 用多级 dialect 表达算子、循环与硬件指令，支持渐进式降低
  - 常见 pass：常量折叠、死代码消除、算子融合、layout 转换与内存规划
  - 动态形状使静态优化受限，需要形状守卫、符号化或重新编译
- 绑定来源 ID：mlir、tvm、pytorch-compiler-docs、triton-docs

### 2. XLA 与静态编译（`sys.hw.compilers.xla`）
- 文件：`src/content/handbook/systems/hw/compilers/xla.md`
- order：2
- 摘要：XLA 面向 JAX/TensorFlow，把整个计算图做全程序优化（融合、分片推导、布局选择），并以 HLO 表示降到 TPU/GPU；其优势是全局视图与确定性，代价是编译时间与对动态性的约束。
- 必须覆盖的要点：
  - HLO 阶段完成代数化简、融合、内存分析与 SPMD 分片传播
  - GSPMD 在 XLA 上以注解驱动自动并行，统一 TP/PP/SP 分片
  - JIT 与形状特化带来性能收益，也带来重编译与缓存管理问题
  - 面向 TPU 的确定性静态调度易于复现，但灵活性低于 eager/动态图
  - XLA/OpenXLA 生态含 Pallas 内核 DSL、PJRT 运行时与持久化编译缓存；静态形状特化收益与重编译代价需一并评估
- 绑定来源 ID：jax-docs、gspmd

### 3. torch.compile 与 Inductor（`sys.hw.compilers.torch`）
- 文件：`src/content/handbook/systems/hw/compilers/torch.md`
- order：3
- 摘要：torch.compile 通过 TorchDynamo 捕获字节码生成 FX 图，经 AOTAutograd 处理反向，再由 TorchInductor 生成 Triton/C++ 内核；它兼顾 eager 语义与图优化，并用守卫处理动态形状。
- 必须覆盖的要点：
  - TorchDynamo 在字节码层捕获无副作用子图，图断裂处回退到 eager
  - AOTAutograd 提前追踪前向与反向，联合优化激活与重计算
  - TorchInductor 生成 Triton GPU 内核与 C++ CPU 内核，支持融合与布局选择
  - 动态形状通过 symbolic shapes 与 guard 机制处理；首次编译有开销，可用 mode="reduce-overhead" 捕获 CUDA Graph，但受固定地址与动态形状约束
- 绑定来源 ID：pytorch-compiler-docs

### 4. TVM、调度与异构后端（`sys.hw.compilers.tvm`）
- 文件：`src/content/handbook/systems/hw/compilers/tvm.md`
- order：4
- 摘要：TVM 把模型图降低到 TE/TIR 表示，用调度原语与自动调度搜索分块与并行策略，并支持向 CUDA、ROCm、Vulkan 与专用加速器生成代码，强调端到端异构部署与算子级优化。
- 必须覆盖的要点：
  - 早期 Relay/TE 与当前 TVM Unity/Relax+TIR 并存（版本需注明）；自动调度从 AutoTVM/Ansor 演进到 MetaSchedule
  - 调度原语（tile、parallel、vectorize、unroll）显式描述硬件映射
  - auto-scheduling 自动搜索 schedule 与超参数，降低逐硬件调优成本
  - 可与移动端、微控制器与加速器后端结合，服务端侧与异构部署
- 绑定来源 ID：tvm、autocomp-2025、tcl-2026

### 5. Inductor/Triton 代码生成与自动调优（`sys.hw.compilers.codegen`）
- 文件：`src/content/handbook/systems/hw/compilers/codegen.md`
- order：5
- 摘要：torch.compile/Inductor 与 Triton 编译器把高层算子降到 Triton/C++ 内核；理解 IR 下降（TTIR/TTGIR/LLVM）、layout/block size/num_warps/num_stages 搜索、编译缓存、CUDA Graph 捕获与自动调优，才能判断自动生成能否达到手写内核。
- 必须覆盖的要点：
  - Inductor 的 lowering、调度与 Triton/C++ 代码生成
  - Triton 编译流水线与 autotune 参数（BLOCK_SIZE、num_warps、num_stages）
  - 编译缓存、形状特化、guard 失败与重编译代价；CUDA Graph 捕获的固定地址与形状约束
  - 自动调优方法：TVM MetaSchedule、持续学习调优与跨硬件程序优化（TCL/Autocomp）
  - 与 Agent 生成内核的分工：静态编译器 pass 与反馈式搜索的边界
- 绑定来源 ID：pytorch-compiler-docs、triton-docs、anatomy-triton-attention-2025、autocomp-2025、tcl-2026、cuda-tile-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `tvm` · paper · 2018 · TVM: An Automated End-to-End Optimizing Compiler for Deep Learning — Chen et al.；同行评议（OSDI 2018）；图级与算子级联合优化 https://arxiv.org/abs/1802.04799
- `mlir` · paper · 2020 · MLIR: A Compiler Infrastructure for the End of Moore's Law — Lattner et al.；预印本；多级中间表示与可复用 pass 基础设施 https://arxiv.org/abs/2002.11054
- `pytorch-compiler-docs` · docs · 2025 · torch.compile documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/torch.compiler.html
- `triton-docs` · docs · 2025 · Triton language and compiler documentation — Triton Team；官方文档（一手） https://triton-lang.org/main/index.html
- `jax-docs` · docs · 2025 · JAX documentation: Autograd and XLA — JAX Team；官方文档（一手）；jit、shard_map 与 XLA 编译 https://docs.jax.dev/en/latest/
- `dlsyscourse` · course · 2025 · Deep Learning Systems — CMU；CMU 深度学习系统课程：自动微分、GPU 编程与系统实现 https://dlsyscourse.org/

单元绑定来源：
- `anatomy-triton-attention-2025` · paper · 2025 · The Anatomy of a Triton Attention Kernel — Burkhard Ringlein, Jan van Lunteren, Radu Stoica et al.；Triton 注意力内核的跨平台剖析 https://arxiv.org/abs/2511.11581
- `autocomp-2025` · paper · 2025 · Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators — Charles Hong, Sahil Bhatia, Alvin Cheung et al.；面向 Tensor 加速器的可移植自动代码优化 https://arxiv.org/abs/2505.18574
- `cuda-tile-2026` · paper · 2026 · Evaluating CUDA Tile for AI Workloads on Hopper and Blackwell GPUs — Divakar Kumar Yadav, Tian Zhao, Deepak Kumar；CUDA Tile 块级抽象在 Hopper/Blackwell 上的独立评测 https://arxiv.org/abs/2604.23466
- `gspmd` · paper · 2021 · GSPMD: General and Scalable Parallelization for ML Computation Graphs — Xu et al.；预印本；基于计算图分片注解的自动并行 https://arxiv.org/abs/2105.04663
- `jax-docs` · docs · 2025 · JAX documentation: Autograd and XLA — JAX Team；官方文档（一手）；jit、shard_map 与 XLA 编译 https://docs.jax.dev/en/latest/
- `mlir` · paper · 2020 · MLIR: A Compiler Infrastructure for the End of Moore's Law — Lattner et al.；预印本；多级中间表示与可复用 pass 基础设施 https://arxiv.org/abs/2002.11054
- `pytorch-compiler-docs` · docs · 2025 · torch.compile documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/torch.compiler.html
- `tcl-2026` · paper · 2026 · TCL: Enabling Fast and Efficient Cross-Hardware Tensor Program Optimization via Continual Learning — Chaoyao Shen, Linfeng Jiang, Yixian Shen et al.；跨硬件 tensor 程序优化的持续学习调优 https://arxiv.org/abs/2604.12891
- `triton-docs` · docs · 2025 · Triton language and compiler documentation — Triton Team；官方文档（一手） https://triton-lang.org/main/index.html
- `tvm` · paper · 2018 · TVM: An Automated End-to-End Optimizing Compiler for Deep Learning — Chen et al.；同行评议（OSDI 2018）；图级与算子级联合优化 https://arxiv.org/abs/1802.04799

## 技术演进上下文

- 阶段「方法分化」：路线分化为通用 GPU 加灵活编译栈（CUDA、Triton、torch.compile/Inductor）与专用加速器加静态编译（TPU/XLA）两类；训练偏好大矩阵吞吐与低精度，推理更关注带宽、KV 与延迟，优化目标进一步分离。（局限：两条路线在可编程性、模型覆盖速度与极限效率之间取舍，迁移成本高且生态割裂。）
- 阶段「当前主流」：当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。（局限：主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
