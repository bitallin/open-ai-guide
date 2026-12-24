# 写作简报 · 数值计算与性能基础

- 主题 ID：`fnd.eng.hpc`
- 所属方向：`fnd.eng` · 编程与计算基础
- 主题页文件：`src/content/handbook/foundations/eng/hpc.md`
- 单元目录：`src/content/handbook/foundations/eng/hpc/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os, fnd.eng.algorithms, fnd.math.linear
- 相关主题：fnd.dl.training, fnd.dl.pytorch, fnd.eng.python, sys.hw.gpu, sys.hw.measure, sys.hw.kernels
- 方向调研笔记：`docs/theory/research/fnd.eng.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

模型的训练与推理最终落在浮点运算、内存层次与并行硬件上。本主题解释 IEEE 754 浮点与误差分析、数据布局与缓存友好性、BLAS/LAPACK 与向量化、Roofline 与并行性能建模，帮助定位数值不稳定与算力/带宽瓶颈；GPU 硬件与内核实现细节见系统领域。

## 本模块知识单元（按顺序写独立文件）

### 1. IEEE 754、舍入误差、条件数与数值稳定性（`fnd.eng.hpc.floating`）
- 文件：`src/content/handbook/foundations/eng/hpc/floating.md`
- order：1
- 摘要：IEEE 754 定义二进制浮点的符号位、指数与尾数，规定舍入模式与特殊值；浮点运算不满足结合律，灾难性抵消、溢出/下溢与累积误差会在长训练中放大，需要条件数、误差传播与稳定算法设计的分析。
- 必须覆盖的要点：
  - binary32/binary64 格式、精度与动态范围；次正规数、NaN/Inf
  - 舍入误差、单位舍入、ulp 与误差的 forward/backward 分析
  - 灾难性抵消、稳定性与条件数
  - 非结合性、归约顺序、并行误差与数值可复现性
  - FP16/BF16/TF32/FP8 与混合精度、随机舍入与饱和语义
- 绑定来源 ID：goldberg-1991-float、ieee754-2019、higham-2002、samepath-2026

### 2. 内存层次、数据布局与缓存友好性（`fnd.eng.hpc.memory`）
- 文件：`src/content/handbook/foundations/eng/hpc/memory.md`
- order：2
- 摘要：现代 CPU/GPU 的性能由数据移动而非算力主导。缓存行、局部性、行/列主序、分块（tiling）与 AoS/SoA 布局决定有效带宽；理解访存模型与带宽上界，才能解释为何转置、融合与批处理如此关键。
- 必须覆盖的要点：
  - 寄存器、缓存、DRAM 与带宽/延迟层次
  - 空间/时间局部性、缓存行、伪共享与预取
  - 行/列主序、stride/padding、AoS/SoA 与转置代价
  - 分块、融合、数据复用与算术强度初步
  - 缓存受限 vs 带宽受限；NUMA 与访问代价
- 绑定来源 ID：drepper-cpumem、csapp、roofline-2009、hennessy-patterson-2017、mit-6172

### 3. 向量化、BLAS/LAPACK 与并行分解（`fnd.eng.hpc.blas`）
- 文件：`src/content/handbook/foundations/eng/hpc/blas.md`
- order：3
- 摘要：向量化、SIMD/多线程与缓存分块共同决定稠密线性代数性能；BLAS 分层（Level 1/2/3）与 LAPACK 把矩阵乘、分解与求解标准化，算术强度随分块提升；数据并行、任务并行与通信-计算重叠是扩展的关键。
- 必须覆盖的要点：
  - SIMD/向量化与循环优化
  - BLAS Level 1/2/3、访存模式与算术强度
  - 矩阵乘分块、打包、微内核与 Goto/BLIS 方法
  - LAPACK 的 LU/QR/Cholesky/SVD、复杂度与稳定性
  - 线程级/块级并行分解与通信开销
- 绑定来源 ID：goto-vandegeijn-2008、roofline-2009、trefethen-bau、demmel-1997、blas-standard-2002、lapack-users-guide-1999

### 4. Roofline、算术强度与并行性能建模（`fnd.eng.hpc.perf-model`）
- 文件：`src/content/handbook/foundations/eng/hpc/perf-model.md`
- order：4
- 摘要：Roofline 模型以峰值算力和带宽上界估计 kernel 可达性能，算术强度决定受限于记忆还是计算；多级 Roofline 把缓存/HBM/网络纳入分析，Amdahl/Gustafson 与强/弱扩展刻画并行加速极限，GEMM、注意力与 decode 是典型计算/访存/通信受限案例。
- 必须覆盖的要点：
  - Roofline 公式、脊点（ridge point）与算术强度
  - 多级 Roofline：缓存、DRAM/HBM 与网络/通信
  - Amdahl/Gustafson、强/弱扩展与加速比上界
  - GPU 最小必要执行模型（SIMT、内存层次）作为案例
  - GEMM/attention/decode 的计算/访存/通信受限分析
- 绑定来源 ID：cuda-guide、roofline-2009、flash-attention-napkin-2024、pmpp-4e、kv-cache-memory-wall-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `goldberg-1991-float` · paper · 1991 · What every computer scientist should know about floating-point arithmetic — David Goldberg；IEEE 754 浮点与舍入误差经典综述 https://doi.org/10.1145/103162.103163
- `goto-vandegeijn-2008` · paper · 2008 · Anatomy of high-performance matrix multiplication — Kazushige Goto, Robert van de Geijn；BLAS 矩阵乘法与缓存分块 https://doi.org/10.1145/1353445.1353446
- `roofline-2009` · paper · 2009 · Roofline: An Insightful Visual Performance Model for Multicore Architectures — Williams, Waterman, Patterson；经典论文；ACM 站点对 curl 返回 403，未标记 verified；模型本身为同行评议经典 https://dl.acm.org/doi/10.1145/1498765.1498785
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html

单元绑定来源：
- `blas-standard-2002` · standard · 2002 · An Updated Set of Basic Linear Algebra Subprograms (BLAS) — L. Susan Blackford et al.；BLAS 标准与接口规范；Level 1-3 语义与扩展精度；Netlib 200 https://www.netlib.org/blas/blast-forum/
- `csapp` · book · 2015 · Computer Systems: A Programmer's Perspective (3rd ed.) — Randal E. Bryant, David R. O'Hallaron；教材；程序表示、缓存层次、链接与并发 https://csapp.cs.cmu.edu/
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `demmel-1997` · book · 1997 · Applied Numerical Linear Algebra — James W. Demmel；应用数值线性代数教材 https://doi.org/10.1137/1.9781611971446
- `drepper-cpumem` · report · 2007 · What Every Programmer Should Know About Memory — Ulrich Drepper；技术报告；缓存行、预取、NUMA 与内存带宽 https://people.freebsd.org/~lstewart/articles/cpumemory.pdf
- `flash-attention-napkin-2024` · paper · 2024 · FlashAttention on a Napkin: A Diagrammatic Approach to Deep Learning IO-Awareness — Vincent Abbott, Gioele Zardini；IO 感知的深度学习与 FlashAttention 图示分析 https://arxiv.org/abs/2412.03317v2
- `goldberg-1991-float` · paper · 1991 · What every computer scientist should know about floating-point arithmetic — David Goldberg；IEEE 754 浮点与舍入误差经典综述 https://doi.org/10.1145/103162.103163
- `goto-vandegeijn-2008` · paper · 2008 · Anatomy of high-performance matrix multiplication — Kazushige Goto, Robert van de Geijn；BLAS 矩阵乘法与缓存分块 https://doi.org/10.1145/1353445.1353446
- `hennessy-patterson-2017` · book · 2017 · Computer Architecture: A Quantitative Approach (6th ed.) — John L. Hennessy, David A. Patterson；教材；存储层次、数据级并行与性能模型；第 6 版 2017-11-23（200） https://shop.elsevier.com/books/computer-architecture/hennessy/978-0-12-811905-1
- `higham-2002` · book · 2002 · Accuracy and Stability of Numerical Algorithms (2nd ed.) — Nicholas J. Higham；数值算法的精度与稳定性经典教材 https://doi.org/10.1137/1.9780898718027
- `ieee754-2019` · standard · 2019 · IEEE Standard for Floating-Point Arithmetic (IEEE 754-2019) — IEEE；浮点算术国际标准 https://doi.org/10.1109/IEEESTD.2019.8766229
- `kv-cache-memory-wall-2026` · paper · 2026 · The KV Cache Is the New Memory Wall — Tejinder Singh；预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854 https://arxiv.org/abs/2609.30854
- `lapack-users-guide-1999` · book · 1999 · LAPACK Users' Guide (3rd ed.) — E. Anderson et al.；教材/手册；LAPACK 分解、求解、错误处理与性能约定；Netlib 200 https://www.netlib.org/lapack/lug/
- `mit-6172` · course · 2018 · MIT 6.172: Performance Engineering of Software Systems — MIT OCW；经典课程；缓存、并行与性能工程方法 https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/
- `pmpp-4e` · book · 2022 · Programming Massively Parallel Processors: A Hands-on Approach (4th ed.) — David B. Kirk, Wen-mei W. Hwu；教材；GPU 执行模型、内存层次、并行模式与性能优化；第 4 版 2022-05-28（200） https://shop.elsevier.com/books/programming-massively-parallel-processors/hwu/978-0-323-91231-0
- `roofline-2009` · paper · 2009 · Roofline: An Insightful Visual Performance Model for Multicore Architectures — Williams, Waterman, Patterson；经典论文；ACM 站点对 curl 返回 403，未标记 verified；模型本身为同行评议经典 https://dl.acm.org/doi/10.1145/1498765.1498785
- `samepath-2026` · paper · 2026 · SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors — Yifei Wang et al.；预印本（2026-12-07）；BF16 跨 NVIDIA/AMD GPU 的逐位确定性推理与全栈固定算子顺序；arXiv 2612.11575 https://arxiv.org/abs/2612.11575
- `trefethen-bau` · book · 1997 · Numerical Linear Algebra — Lloyd N. Trefethen, David Bau III；教材；QR、SVD、条件数与数值稳定性 https://people.maths.ox.ac.uk/trefethen/text.html

## 技术演进上下文

- 阶段「理论基础」：复杂度分析、虚拟内存、并发同步与分布式一致性为系统设计提供理论工具。CAP、复制与共识刻画多副本系统的取舍，事务与隔离级别定义数据库的正确性边界。（局限：这些理论常依赖抽象模型，真实硬件、网络与故障模式使其假设失效。）
- 阶段「核心瓶颈」：Python 循环与 GIL 拖慢计算，浮点舍入、内存带宽与显存容量限制模型规模；实验脚本随手改写、随机种子与数据版本缺失导致结果不可复现，调试成本随系统复杂性飙升。（局限：性能瓶颈从算法扩展到内存、I/O 与工程流程，复现性受到威胁。）
- 阶段「技术突破」：NumPy 向量化、自动微分框架（如 PyTorch）与 GPU 加速让张量计算和反向传播自动完成；混合精度与数据并行进一步扩展吞吐，Jupyter/实验管理工具改变研究流程。（局限：框架抽象隐藏了性能细节，显存、数值稳定性与调试难度成为新成本。）
- 阶段「当前主流」：PyTorch、容器化环境、分布式文件存储与实验追踪成为事实标准；数据库/缓存提供状态，HTTP API 暴露服务，CI 与测试保障代码质量。工程实践强调可复现清单与成本核算。（局限：基础设施运维成本高，多租户隔离、安全与数据治理仍常被低估。）
- 阶段「前沿探索」：编译化（torch.compile/MLIR）、低精度/量化、GPU 通信与分布式一致性的融合成为前沿；IO 感知算法、Roofline 性能建模与容器隔离/Agent 沙箱进入模型栈。（局限：编译与低精度优化可能牺牲数值正确性，隔离与性能之间的张力仍未解决。）
- 阶段「开放问题」：开放问题包括：如何实现跨硬件可移植的高性能编译？如何在长周期实验中保证端到端可复现与审计？如何在共享基础设施上兼顾隔离、性能与成本？（局限：现有基准多聚焦单点性能，缺少覆盖正确性、复现性与运维成本的综合度量。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。
