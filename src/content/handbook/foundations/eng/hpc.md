---
uid: fnd.eng.hpc
kind: topic
title: 数值计算与性能基础
description: 从 IEEE 754 浮点、内存层次与 BLAS/LAPACK 到 Roofline 并行性能建模，说明训练与推理中的数值稳定性与算力/带宽瓶颈如何定位，并导航四个知识单元的学习路线与研究前沿。
order: 5
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

一个模型训练脚本能跑通，不代表它数值上可靠或性能上合理：loss 在第几万步变成 `NaN`，换几张卡重跑 logits 末位就变了；同一个矩阵乘在 CPU 上换了循环顺序差十倍；一个 7B 模型在长上下文 decode 时每秒只生成几十个 token，GPU 算力却大量闲置；把训练从 8 卡扩到 64 卡只快了 8 倍。这些问题表面分属“精度”“算子优化”“推理服务”“分布式扩展”，底层却共享同一套语言：**浮点算术在有限精度下如何产生与放大误差，数据如何在存储层次之间移动，稠密线性代数如何组织计算与通信，以及如何用算力/带宽上界判断瓶颈在哪。**

本模块位于 [计算机系统工程基础](branch:fnd.eng) 的末尾，承担“把数学运算落到真实机器上”的桥梁作用。它回答的总体问题是：**给定一个数值算法或核函数，它在有限精度下误差多大、需要移动多少数据、能达到什么性能上界，以及为什么？** 需要先说明命名边界：“高性能计算（HPC）”一词在中文语境中容易让人联想到集群、MPI 与超级计算；本主题保留知识 ID `fnd.eng.hpc` 以维持数据稳定，但实际范围是**单机数值基础 + 性能模型 + 加速器入门**，讲浮点、内存层次、BLAS/LAPACK、向量化与 Roofline/并行扩展；集群拓扑与集合通信系统实现归分布式训练主题，GPU 硬件与 CUDA/Triton 内核实现归系统领域。

学完本模块，你应能

- **解释数值现象**：从二进制位域、舍入模式、条件数与算法稳定性出发，判断溢出、下溢、灾难性抵消、非结合性与低精度格式风险；
- **定量分析访存**：用缓存行、局部性、行/列主序、AoS/SoA、分块与融合估算有效带宽与算术强度，解释何时受缓存、带宽或延迟限制；
- **读懂并评估线性代数实现**：说清 SIMD、BLAS Level 1/2/3、GEMM 分块/打包/微内核与 LAPACK 分解的复杂度、稳定性、适用条件；
- **建立性能上界**：用 Roofline、多级 Roofline、Amdahl/Gustafson 与强/弱扩展判断一个操作是计算、访存还是通信受限，并能提出可验证的优化假设。

本模块的先修是 [操作系统](topic:fnd.eng.os)、[算法与数据结构基础](topic:fnd.eng.algorithms) 与 [线性代数与矩阵分析](topic:fnd.math.linear)；它直接服务于 [深度学习训练](topic:fnd.dl.training)、[PyTorch 工程](topic:fnd.dl.pytorch) 与系统领域 [GPU 硬件](topic:sys.hw.gpu)、[GPU 内核](topic:sys.hw.kernels)、[性能测量](topic:sys.hw.measure)。

## 知识树与单元分工

本模块含四个知识单元，按“数值表示 → 数据移动 → 计算实现 → 性能上界”递进。它们共享同一组记法（浮点运算数 $W$、字节数 $Q$、算术强度 $I=W/Q$、精度 $p$ 与单位舍入 $u$），但各自承担不同层次的问题，不重复推导：

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 主要依赖 |
| --- | --- | --- | --- | --- |
| 1 | [IEEE 754、舍入误差、条件数与数值稳定性](unit:fnd.eng.hpc.floating) | 一个数在机器里怎么表示？一次运算误差多大，经问题放大多少？ | 位域与特殊值、$u$ 与误差界、条件数与稳定性、非结合性/归约顺序、FP16/BF16/TF32/FP8、随机舍入与饱和 | 线性代数条件数、算法复杂度 |
| 2 | [内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory) | 数据如何在寄存器、缓存与主存间移动？布局如何改变有效带宽？ | 存储层次与带宽/延迟、局部性与缓存行、行/列主序与 padding、AoS/SoA、分块/融合、伪共享、预取、NUMA | 操作系统内存、数组与 stride |
| 3 | [向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas) | 同样 $2n^3$ 次运算，为什么快慢差百倍？分解怎么稳定地算？ | SIMD/FMA、BLAS Level 1/2/3 与算术强度、GEMM 分块/打包/微内核、LU/Cholesky/QR/SVD 的复杂度与稳定性、1D/2D 通信量 | 单元 1、2，矩阵分解的数学 |
| 4 | [Roofline、算术强度与并行性能建模](unit:fnd.eng.hpc.perf-model) | 一个 kernel 的理论最快能到多少？为什么加卡不线性加速？ | Roofline 与脊点、多级/通信 Roofline、Amdahl/Gustafson、强/弱扩展、GPU 最小执行模型、GEMM/注意力/decode 案例 | 单元 2、3，矩阵乘与通信 |

<figure class="theory-figure">
<svg viewBox="0 0 680 240" role="img" aria-labelledby="hpc-title hpc-desc" xmlns="http://www.w3.org/2000/svg">
<title id="hpc-title">数值计算与性能基础的知识单元地图</title>
<desc id="hpc-desc">四个单元从左到右排列：浮点与误差给出精度和运算代价；内存层次给出数据移动；BLAS/LAPACK 给出高效实现；Roofline 与并行模型把前三者组合成性能上界。下方标注与系统领域 GPU 硬件、GPU 内核以及数学线性代数的边界。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="14" y="34" width="142" height="78" rx="8" fill="#cfe3dd" stroke="#057465" stroke-width="2"/>
<text x="28" y="58">1 · 浮点与误差</text><text x="28" y="78">IEEE 754、u、κ</text><text x="28" y="98">低精度与可复现</text>
<rect x="182" y="34" width="142" height="78" rx="8" fill="#dbe7f2" stroke="#3a6ea5" stroke-width="2"/>
<text x="196" y="58">2 · 内存层次</text><text x="196" y="78">缓存行、布局、分块</text><text x="196" y="98">带宽与延迟</text>
<rect x="350" y="34" width="142" height="78" rx="8" fill="#eee5cf" stroke="#8a6d1f" stroke-width="2"/>
<text x="364" y="58">3 · BLAS/LAPACK</text><text x="364" y="78">SIMD、GEMM 微内核</text><text x="364" y="98">分解复杂度与通信</text>
<rect x="518" y="34" width="148" height="78" rx="8" fill="#f2dcd6" stroke="#9a4a35" stroke-width="2"/>
<text x="532" y="58">4 · Roofline</text><text x="532" y="78">脊点、多级/网络</text><text x="532" y="98">Amdahl/扩展案例</text>
<path d="M156 73 H178" stroke="#586779" stroke-width="2" marker-end="url(#hpc-arrow)"/>
<path d="M324 73 H346" stroke="#586779" stroke-width="2" marker-end="url(#hpc-arrow)"/>
<path d="M492 73 H514" stroke="#586779" stroke-width="2" marker-end="url(#hpc-arrow)"/>
<defs><marker id="hpc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L10 0 z" fill="#586779"/></marker></defs>
<line x1="14" y1="146" x2="666" y2="146" stroke="#8aa0b3" dasharray="4 4"/>
<text x="20" y="170">输入：实数、矩阵、精度要求、硬件参数（峰值算力、各级带宽、缓存容量）</text>
<text x="20" y="194">产出：误差预算、访存流量估算、实现选择（BLAS/LAPACK/融合）、Roofline 上界与瓶颈诊断</text>
<text x="20" y="222">边界：GPU 硬件/内核与 CUDA/Triton 细节 → sys.hw.gpu / sys.hw.kernels；测量工具与 MFU → sys.hw.measure；集合通信实现 → sys.train</text>
</g>
</svg>
<figcaption>

图 1：四个单元构成“表示—移动—计算—上界”的闭环。单元 1 提供精度与数值稳定性语言，单元 2 提供数据移动模型，单元 3 把前两者实现为高性能线性代数内核，单元 4 将计算量、流量、并行度与通信组合成性能上界；箭头表示概念递进，不表示只有完成前一单元才能阅读后一单元。

</figcaption>
</figure>

分工上，**单元 1 拥有浮点误差与混合精度格式理论**，而不负责 AMP/loss scaling 的训练配方（归 [深度学习训练](topic:fnd.dl.training) 与 [PyTorch 工程](topic:fnd.dl.pytorch)）；**单元 2 拥有 CPU 缓存/DRAM 与数据布局**，虚拟内存页表、TLB、缺页与 NUMA 页策略归 [操作系统](topic:fnd.eng.os)，GPU HBM/共享内存硬件归 [GPU 硬件](topic:sys.hw.gpu)；**单元 3 拥有 BLAS/LAPACK 契约与单机数值实现原理**，矩阵分解的数学性质归 [线性代数](topic:fnd.math.linear)，CUDA/Triton 内核归 [GPU 内核](topic:sys.hw.kernels)；**单元 4 拥有 Roofline、算术强度与扩展模型**，不教 SM/warp/occupancy/Tensor Core/CUDA/Triton，也不定义 MFU/MLPerf 等测量口径（归 [性能测量](topic:sys.hw.measure)）。这条边界贯穿四个单元，避免把“性能”写成某一框架或某种 GPU 的操作教程。

## 在技术演进主线中的位置

在 [计算机系统工程基础演进主线](story:fnd.eng) 中，本模块对应“从数值基础到性能模型”的一节。把四个单元放回历史可以看到一条清晰线索：

- **早期数值计算**：IEEE 754（1985 年首版，2019 年修订）统一了浮点格式、舍入与特殊值，使数值软件可以跨机器推理误差；Goldberg 1991 年的综述和 Higham 的误差分析把这套硬件规则变成可教学的误差模型。当时性能优化主要靠减少运算次数与手写汇编，缓存尚未成为核心矛盾。局限是浮点误差与硬件性能知识长期分离，许多“精度不够”的问题被误诊为算法错误。
- **缓存与 BLAS 时代**：1980–90 年代处理器—内存速度差扩大，Drepper 等对缓存、预取与 NUMA 的系统总结让“数据布局”成为一等公民；BLAS（1979 起，2002 年更新标准）与 LAPACK（1992）把稠密线性代数标准化，Goto & van de Geijn 2008 年揭示 GEMM 的分块、打包与微内核结构，证明了把大部分运算转成 BLAS-3 可以接近峰值。阶段局限：这套方法针对单机密集矩阵，对稀疏、不规则与低精度负载外推困难。
- **性能模型与并行扩展**：Amdahl（1967）与 Gustafson（1988）很早给出加速极限；Roofline（2009）把算术强度、峰值算力与带宽画成一个可操作的上界，随后扩展到多级缓存、GPU 与网络/通信。与 GPU 通用计算的兴起结合后，“算力过剩、带宽不足”成为深度学习训练与推理的主导矛盾。
- **当前主流**：深度学习框架默认调用厂商 BLAS 与融合内核；混合精度（FP16/BF16/TF32/FP8）成为标准配置；训练效率用 Roofline 与通信模型诊断；推理阶段内存墙、KV 缓存与批处理策略成为核心问题。局限是厂商内核与自动调优隐藏了运算顺序，使逐位可复现性变难；低精度在提升吞吐的同时引入新的误差与溢出风险。
- **前沿探索**：IO 感知算子（分块注意力）、KV 缓存压缩/分页/分层、低精度缩放律、跨硬件确定性推理与编译化/自动调优共同演进；这些进展让性能模型从“单 kernel 屋顶”走向“多级存储 + 通信 + 数值语义”的综合分析，如何兼顾性能、正确性与可复现性仍是开放问题。

本模块也为 [深度学习训练](topic:fnd.dl.training)、[PyTorch 工程](topic:fnd.dl.pytorch) 与系统领域的 [GPU 硬件](topic:sys.hw.gpu)、[GPU 内核](topic:sys.hw.kernels)、[分布式训练](branch:sys.train) 提供共同语言：训练稳定性讨论需要浮点误差理论，算子优化需要数据布局与 BLAS-3，分布式扩展需要通信下界与 Roofline；这些主题各自再展开架构、框架与集群实现。

## 先修与跨领域关联

本主题的硬先修是 [操作系统](topic:fnd.eng.os)、[算法与数据结构基础](topic:fnd.eng.algorithms) 与 [线性代数与矩阵分析](topic:fnd.math.linear)。更具体地说，[虚拟内存与页表](unit:fnd.eng.os.virtual-memory) 解释地址空间、TLB 与页分配，但本模块拥有 CPU 缓存行、伪共享与数据布局；[渐进复杂度](unit:fnd.eng.algorithms.asymptotics) 提供大 O 语言，但实际性能还取决于常数、访存与向量化；[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 给出条件数与分解的数学定义，而本模块关注它们在有限精度与有限带宽下的算法实现。

| 关联领域/主题 | 关系 | 本模块提供什么 | 对方提供什么 |
| --- | --- | --- | --- |
| [操作系统](topic:fnd.eng.os)（[虚拟内存](unit:fnd.eng.os.virtual-memory)） | 硬先修 / 边界 | 缓存层次、数据布局、访存代价模型 | 页表、TLB、缺页、NUMA 页分配与进程调度 |
| [算法与数据结构基础](topic:fnd.eng.algorithms) | 硬先修 | 用访存模型解释常数因子与缓存友好结构 | 复杂度、数组/图/哈希等结构语言 |
| [线性代数与矩阵分析](topic:fnd.math.linear) | 硬先修 / 边界 | 数值稳定性、BLAS/LAPACK 实现与性能 | 向量空间、矩阵分解、条件数、最小二乘的数学定义 |
| [深度学习训练](topic:fnd.dl.training)（[数值稳定性](unit:fnd.dl.training.numeric-stability)） | 软关联 / 下游 | 浮点格式、误差传播、混合精度风险 | 损失缩放、梯度裁剪、训练稳定性配方 |
| [PyTorch 工程](topic:fnd.dl.pytorch)（[AMP 与编译](unit:fnd.dl.pytorch.amp-data-compile)） | 软关联 / 下游 | 低精度算术语义与可复现性约束 | 自动混合精度、计算图、编译与张量 API |
| [GPU 硬件](topic:sys.hw.gpu)（[内存层次](unit:sys.hw.gpu.memory)） | 跨域关联 / 边界 | GPU 最小执行模型、Roofline 与多级带宽分析 | SM/warp、HBM、共享内存、Tensor Core 微架构 |
| [GPU 内核](topic:sys.hw.kernels) | 跨域关联 / 边界 | 分块/融合动机、IO 感知分析、性能上界 | CUDA/Triton 实现、FlashAttention 内核与调度细节 |
| [性能测量](topic:sys.hw.measure) | 跨域关联 / 边界 | Roofline 上界与模型假设 | 计数器、微基准、MFU 定义与 MLPerf 口径 |
| [分布式训练](branch:sys.train) | 跨域关联 / 边界 | 通信量下界、强/弱扩展与通信 Roofline | 集合通信算法、拓扑、并行策略与框架实现 |

**表 1：相关主题与边界速查。**

| 本模块单元 | 拥有（负责讲清） | 不拥有（交叉引用） |
| --- | --- | --- |
| 浮点与误差 | IEEE 754 位域、舍入、条件数、稳定性、FP16/BF16/TF32/FP8 语义、随机舍入 | 矩阵谱理论 → [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)；AMP/loss scaling 配方 → [训练数值稳定性](unit:fnd.dl.training.numeric-stability) |
| 内存层次 | 寄存器/缓存/DRAM 带宽与延迟、缓存行、布局、分块、融合、伪共享、预取、NUMA 代价 | 页表/TLB/缺页/NUMA 策略 → [虚拟内存](unit:fnd.eng.os.virtual-memory)；GPU HBM/共享内存 → [GPU 内存层次](unit:sys.hw.gpu.memory) |
| BLAS/LAPACK | SIMD、BLAS 接口与算术强度、GEMM 分块/打包/微内核、LU/QR/Cholesky/SVD 的复杂度与稳定性、并行通信量 | 分解数学性质与最小二乘 → [线性代数](topic:fnd.math.linear)；CUDA/Triton 内核 → [GPU 内核](topic:sys.hw.kernels) |
| Roofline 与并行 | Roofline 公式/脊点、多级与通信 Roofline、Amdahl/Gustafson、强/弱扩展、GPU 最小执行模型、GEMM/注意力/decode 分析 | SM/warp/occupancy/Tensor Core → [GPU 硬件](topic:sys.hw.gpu)；工具/MFU → [性能测量](topic:sys.hw.measure)；集合通信实现 → [分布式训练](branch:sys.train) |

本主题也出现在 [数学与 AI 基础理论路径](path:foundations) 的“自然语言处理与计算系统”阶段，为后续模型训练、推理与系统优化提供数值与性能基础。

## 学习路线与学习成果

**路线 A：完整顺序学习（建议初学者）。** 按 order 1→4 阅读。每个单元先读“问题动机”和“严格定义”，独立推导一条核心结论（误差界、分块算术强度、LU 运算量、Roofline 时间下界），再手算例子并完成自测；遇到线性代数前置卡点，回看 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)。

**路线 B：已有系统/数值基础、面向算子与训练（加速路线）。** 先读单元 2 的分块与单元 3 的 BLAS Level 1–3/GEMM 微内核，直接进入单元 4 的 Roofline 与 GEMM/注意力/decode 案例；在遇到数值异常时回补单元 1 的条件数、误差界与低精度格式。这条路线适合已能读懂矩阵乘代码、想系统化“为什么快/为什么慢/为什么炸”的读者。

**路线 C：研究入门。** 完成 A/B 后，重点精读单元 1 的前向/后向误差与归约非结合性、单元 2 的多级复用与 IO 流量、单元 4 的多级/通信 Roofline 与扩展模型；对照 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 与 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 的 IO/带宽分析，再进入 [深度学习理论](topic:fnd.dl.theory)、[分布式训练](branch:sys.train) 与 GPU 内核主题。注意区分教材级结论、同行评议论文与预印本。

**可观察的学习成果（学完应能做到）：**

1. **误差诊断**：给定一个训练/推理中的数值异常（`NaN`、梯度下溢、末位不可复现），能区分是格式范围、舍入抵消、条件数放大、算法不稳定还是归约顺序/算子顺序差异，并写出对应的误差或条件数估算。
2. **访存估算**：给定矩阵规模、数据类型、布局与缓存/带宽参数，能估算缓存行利用率、分块工作集与算术强度，判断是缓存受限、带宽受限还是延迟受限，并解释 padding、AoS/SoA、融合的收益与代价。
3. **实现选择**：能为方阵求解、SPD 系统、最小二乘、秩亏问题分别选择 LU/Cholesky/QR/SVD，给出复杂度、稳定性与假设，并说明直接调用 BLAS/LAPACK 时的布局、`info`、残差与条件估计检查。
4. **性能建模**：能为一个 kernel 或一段并行程序写出 $W$、$Q$、$I$、脊点与时间下界，计算强/弱扩展加速比与通信量，指出瓶颈层级并提出可证伪的优化假设（例如“融合把 $I$ 从 20 提到 100，应越过脊点，预期时间上限下降 2.5 倍”）。

**检查方式。** 每单元完成后：(a) 合上笔记复述核心定义与一条完整推导；(b) 独立复算手算示例中的数字，核对量纲与数量级；(c) 用自测题检查边界条件与反例；(d) 对内容仓库运行 `node scripts/theory-report.mjs`，确认本主题四项 unit 与 topic 的结构检查无 `problems`。若条件允许，用小型微基准验证一个定性结论（如行/列序遍历差异、分块后带宽利用率变化），但测量结果只作为证据之一，结论仍需回到模型解释。

## 研究前沿与开放问题

本模块的基础理论（IEEE 754、缓存层次、BLAS/LAPACK、Roofline、Amdahl/Gustafson）早已成熟，稳定结论来自标准、教材与长期复现；活跃前沿集中在**低精度、IO 感知、长上下文内存墙与确定性**：

- **数值与低精度**：2024 年 arXiv 工作 [Scaling Laws for Precision](source:precision-scaling-2024)（后入选 ICLR 2025 Oral）把训练/推理比特精度纳入经验缩放框架，提出低精度会降低有效参数量；这类规律依赖模型族、优化器与数据，属于经验拟合，向 FP4、块缩放与不同架构的外推仍有争议。2026 年预印本 [SamePath](source:samepath-2026) 报告跨 NVIDIA/AMD GPU 的 BF16 逐位确定性推理，通过固定全栈运算顺序实现 bitwise 一致，但作者报告同代保留约 60–81%、跨厂商最高约 55% 的默认吞吐；FP8/量化覆盖、编译器可验证性与性能开销是开放问题。相关理论见 [IEEE 754、舍入误差、条件数与数值稳定性](unit:fnd.eng.hpc.floating)。
- **IO 感知与长上下文**：2024 年预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 用图示化 IO 分析说明分块注意力如何减少 HBM 流量；2024 年同行评议综述 [AI and Memory Wall](source:ai-memory-wall)（IEEE Micro）综合了算力—带宽剪刀差；2026 年 9 月预印本 SoK [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 把长上下文 decode 形式化为随上下文衰减的算术强度问题，区分权重与 KV 流量交叉点，并分类量化、token 驱逐、KV 分页、前缀缓存与异构分层五类方法。跨硬件/工作负载复核、质量—带宽统一基准、分页与带宽瓶颈的区分、agentic 长上下文与多租户场景仍是开放问题；工程实现见 [内存层次](unit:fnd.eng.hpc.memory) 与 [Roofline 性能模型](unit:fnd.eng.hpc.perf-model)，GPU 内核细节见 [GPU 内核与算子](topic:sys.hw.kernels)。
- **性能建模的边界**：Roofline（[Williams et al. 2009](source:roofline-2009)）与 CUDA 官方文档（[CUDA C++ Programming Guide](source:cuda-guide)）给出成熟骨架，但从单 kernel 屋顶走向“多级存储 + 通信 + 低精度 + 动态调度”的联合模型仍不完善；如何用硬件计数器校准参数、如何在自动调优/确定性/峰值性能间取舍、如何把测量外推到不同 batch/序列长度/拓扑并报告不确定性，是仍在演进的工程与理论问题（测量工具归 [性能测量](topic:sys.hw.measure)）。

总体而言，阅读本模块前沿时请区分三类证据：教材/标准/经典论文支撑的成熟结论（如 IEEE 754 格式与 Roofline 不等式）、有实验范围的经验规律（如低精度缩放律、特定 GPU 上的 FlashAttention 加速比）、以及尚待复现的预印本结论（如 2026 年确定性推理与 KV 缓存 SoK 的部分外推）。不要把预印本的最佳结果写成普遍规律，也不要把成熟模型当成能预测一切的公式。

## 单元阅读顺序与检查方式

推荐按以下顺序阅读四个知识单元：

1. [IEEE 754、舍入误差、条件数与数值稳定性](unit:fnd.eng.hpc.floating)（order 1）——位域、$u$、误差界、条件数、非结合性、低精度格式与随机舍入。**检查**：推导顺序求和误差界；手算 `binary32` 的 $1+2^{-24}$ 舍入与 1024 次求和；解释灾难性抵消与条件数为何不是算法“不稳定”；说明为何同一归约换线程数会改变末位。
2. [内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory)（order 2）——缓存行、局部性、布局、分块、融合、伪共享、预取与 NUMA。**检查**：估算跨步列访问的行利用率；推导分块 GEMM 的 $I_{\text{tile}}=b/s$ 与容量约束；解释 padding 如何消除冲突缺失；区分 AoS/SoA 的适用条件。
3. [向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas)（order 3）——SIMD、BLAS 三层、GEMM 分块/打包/微内核、LAPACK 分解、通信量。**检查**：推导 BLAS Level 1/2/3 算术强度；解释打包与 $MR\times NR$ 寄存器约束；比较 LU/Cholesky/QR/SVD 的假设、运算量与稳定性；计算 1D/2D 分布式 GEMM 的每节点通信字节。
4. [Roofline、算术强度与并行性能建模](unit:fnd.eng.hpc.perf-model)（order 4）——Roofline、脊点、多级/通信 Roofline、Amdahl/Gustafson、强/弱扩展、GPU 最小执行模型与工作负载案例。**检查**：从 $W$、$Q$ 算 $I$ 与时间下界；解释为何 DRAM 算术强度高仍可能受片上带宽限制；手算 decode 的 $I(T)$、$T^*$ 与带宽下界；对比 Amdahl 与 Gustafson 的假设。

**回看与跳读。** 单元 3 反复调用单元 2 的分块与单元 1 的误差模型；单元 4 的 GEMM/注意力/decode 分析依赖单元 2 的带宽模型与单元 3 的算术强度。若卡在“条件数是什么”，回到 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)；若卡在“页表与缓存的关系”，回到 [虚拟内存](unit:fnd.eng.os.virtual-memory)；若卡在“warp/占用率/内核怎么写”，进入 [GPU 硬件](topic:sys.hw.gpu) 与 [GPU 内核](topic:sys.hw.kernels)，本模块只保留判断瓶颈所需的最小模型。完成本模块后，可继续 [深度学习训练](topic:fnd.dl.training) 的数值稳定性、[PyTorch 工程](topic:fnd.dl.pytorch) 的 AMP/编译、[性能测量](topic:sys.hw.measure) 的计数器方法与 [分布式训练](branch:sys.train) 的集合通信与扩展策略。
