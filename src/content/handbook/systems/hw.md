---
uid: sys.hw
kind: branch
title: AI 计算与硬件基础
description: 从 GPU 的 SM、存储层次、Tensor Core 与 Roofline，到 TPU、NVLink/InfiniBand 互联、内核与编译器、性能剖析与存储供给，建立把硬件标称峰值还原为有效算力的性能模型。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

同样是多层矩阵乘，同一个模型在 A100 与 H100 上的训练步时间可以相差数倍；同样标称 312 TFLOPS 的 GPU，一个注意力实现可能只跑到峰值的 15%，而 FlashAttention 能接近 60%。问题不在“算力不够”，而在 **硬件峰值如何经过存储层次、指令流水、内核实现、编译栈、互联与数据供给，转化为端到端有效算力**。本方向的核心问题就是为这条转化链建立可计算、可测量、可诊断的模型。

AI 计算系统有三条基本资源约束：**算力**（以精度相关的 FLOPS 计）、**显存容量与带宽**（HBM 的 GB 与 TB/s）、**互联带宽与延迟**（NVLink、PCIe、InfiniBand）。它们不是彼此独立的旋钮：提升批大小会增加显存与 KV 压力，切分并行会引入通信，融合内核会改变访存与寄存器占用，低精度会改变数值稳定性。Roofline 模型用算术强度把“算力墙”和“带宽墙”画在同一张图上，是理解这些权衡的起点；但 Roofline 只是上界，真实的 SM 占用率、指令发射、同步、分支分化与缓存行为仍需剖析工具验证。

学完本方向，读者应能：给定 GPU 规格与模型配置，估算一个算子的 FLOPs、HBM 流量与理论时间；判断它受算力限制还是带宽限制；解释 FlashAttention 为什么省的是 HBM 而不是 FLOPs；说明 TPU 与 GPU 在数据通路和编程模型上的差异；读懂 NCCL 与 Nsight 报告中的通信、内核与访存指标；并知道芯片标称数字在什么口径下成立。

## 知识树：八个模块的分工

本方向现有 8 个主题，按“计算模型 → 低精度数值 → 互联与专用硬件 → 内核实现 → 图与编译 → 自动化内核生成 → 测量 → 数据供给”组织：

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="hw-map-title hw-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="hw-map-title">硬件方向八个模块的依赖关系</title>
<desc id="hw-map-desc">第一行是 GPU 架构、低精度数值、加速器与互联、内核、编译器、自动内核生成六条主线；性能测量与存储供给在第二行作为横切支撑。</desc>
<defs><marker id="hw-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="24" width="108" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="18" y="48">1 GPU 架构</text><text x="18" y="68" font-size="10" fill="#586779">SM · 层次 · TC</text>
<rect x="132" y="24" width="108" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="142" y="48">2 低精度数值</text><text x="142" y="68" font-size="10" fill="#586779">FP8/FP4 · 缩放</text>
<rect x="256" y="24" width="110" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="266" y="48">3 加速器与互联</text><text x="266" y="68" font-size="10" fill="#586779">TPU · NVLink · RDMA</text>
<rect x="382" y="24" width="104" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="392" y="48">4 内核</text><text x="392" y="68" font-size="10" fill="#586779">CUDA · Triton · FA</text>
<rect x="502" y="24" width="104" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="512" y="48">5 编译器</text><text x="512" y="68" font-size="10" fill="#586779">XLA · Inductor · TVM</text>
<rect x="620" y="24" width="92" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="630" y="48">6 自动内核</text><text x="630" y="68" font-size="10" fill="#586779">Agent · 验证</text>
<rect x="130" y="150" width="170" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="142" y="174">7 性能剖析、基准与能耗</text><text x="142" y="194" font-size="10" fill="#586779">Nsight · MFU · MLPerf · PUE</text>
<rect x="420" y="150" width="170" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="432" y="174">8 存储层次与数据供给</text><text x="432" y="194" font-size="10" fill="#586779">分片 · 预取 · GDS/CXL</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#hw-map-arr)">
<path d="M116 56 H130"/><path d="M240 56 H254"/><path d="M366 56 H380"/><path d="M486 56 H500"/><path d="M606 56 H618"/>
<path d="M214 148 V96"/><path d="M504 148 V96"/>
</g>
</svg>
<figcaption>图 1：前六个模块沿“性能模型 → 数值 → 多卡 → 内核/编译/自动生成”展开，模块 7 与 8 横切所有实现路线。</figcaption>
</figure>

1. [GPU 架构与性能模型](topic:sys.hw.gpu)——SM 与 warp 执行、寄存器/共享内存/HBM 层次、Tensor Core 与数值格式、算术强度与 Roofline、Hopper/Blackwell 代际与异步执行。回答“GPU 为什么靠大量常驻线程隐藏延迟，一个算子何时受算力或带宽限制”。
2. [低精度数值格式与训练数值](topic:sys.hw.precision)——FP32/FP16/BF16/TF32/FP8/FP6/FP4、MX/NVFP4 块缩放、舍入与累加、FP8/FP4 训练配方、数值稳定性与精度感知缩放律。回答“低精度如何提升吞吐并改变误差与成本，何时值得、何时回退”。
3. [专用加速器与互联](topic:sys.hw.accelerators)——TPU 脉动阵列与片上缓冲、Trainium/Trillium/Ironwood 与 wafer-scale/LPU、NVLink/NVSwitch/NVL72、InfiniBand/RDMA/RoCE/Ultra Ethernet、集群拓扑与通信域。回答“多卡之间靠什么互联，为什么 TP 通常留在机内，万卡集群的网络如何组织”。
4. [GPU 编程与算子](topic:sys.hw.kernels)——CUDA 线程映射与合并访存、TMA/WGMMA/tcgen05 异步流水、Triton 块级 DSL、FlashAttention 的 IO 感知分块与在线 softmax、算子融合、decode 注意力内核。回答“如何把硬件参数兑现为实际内核吞吐，为什么写法不同的矩阵乘差几倍”。
5. [计算图与编译器](topic:sys.hw.compilers)——计算图捕获、IR 与 pass 管线、XLA/GSPMD 静态编译、torch.compile 与 Inductor、TVM 调度、Inductor/Triton 代码生成与自动调优。回答“高层框架程序如何降到设备代码，融合、布局、分片与动态形状在哪一层决策”。
6. [自动化内核生成与优化](topic:sys.hw.autokernel)——KernelBench/TritonBench/FlashInfer-Bench 基准、生成—编译—剖析—改写的 Agent 循环、正确性契约与形式化验证、Triton/NKI/CuTile/CuTe 跨硬件可移植性。回答“LLM/Agent 能否以及如何可靠地生成高性能内核”。
7. [性能剖析、基准与能耗](topic:sys.hw.measure)——Nsight Systems/Compute、Roofline 分析与 MFU、MLPerf 基准与可复现对比、能耗与成本、数据中心电力/散热/PUE 与 GPU 可靠性度量。回答“如何知道慢在哪里，如何用统一口径比较实现，如何报告效率才不误导”。
8. [存储层次与数据供给](topic:sys.hw.storage)——HBM/DRAM/NVMe/对象存储金字塔、数据加载与预取、分片流式格式、缓存、GPUDirect Storage/CXL 与分层 I/O。回答“当 GPU 在等数据时发生了什么，分片、预取与打包如何避免供给瓶颈”。

八个模块不是并列的硬件名词表：主题 1 建立单卡性能模型，主题 2 把精度与数值纳入性能模型，主题 3 扩展到多卡互联，主题 4–6 是兑现硬件峰值的三条路线（手写内核、编译器生成、Agent 生成与验证），主题 7 提供测量与归因方法，主题 8 补齐“吃进数据”的一面。同一知识点保持唯一归属：SM/HBM/Tensor Core/Roofline 在主题 1；格式/缩放/训练数值在主题 2；加速器与互联协议在主题 3；CUDA/Triton/FlashAttention/融合/decode 内核在主题 4；图捕获与编译 pass 在主题 5；内核基准/Agent/验证/跨硬件 DSL 在主题 6；profiler/基准/能耗/电力在主题 7；数据管线与分片/直通存储在主题 8。并行策略如何使用这些资源属于 [大模型训练系统](branch:sys.train)，KV cache 与推理引擎如何使用它们属于 [大模型推理系统](branch:sys.inf)，本方向不重复。

## 技术演进：从 SIMT 到万卡互联与 IO 感知内核

GPU 早期以图形渲染为核心，后凭借大量 SIMT 线程与高带宽显存，在深度学习的矩阵乘、卷积上远超 CPU 的标量核心；cuBLAS/cuDNN 等库把常用算子封装为高度优化的内核，但性能仍受 HBM 带宽、内核启动与数据布局约束。随着模型从 CNN 走向 Transformer，注意力计算规模随序列长度平方增长，存储 $n \times n$ 注意力矩阵导致显存与带宽瓶颈；FlashAttention（2022）用分块、在线 softmax 与重计算把显存从 $O(n^2)$ 降到 $O(n)$，把“IO 感知”变成内核设计的核心概念。FlashAttention-2 改善工作划分与并行度，FlashAttention-3（2024）面向 Hopper 的 TMA、异步 WGMMA 与 FP8 进一步逼近算力峰值，FlashAttention-4（2026）面向 Blackwell 的 Tensor Core 与 softmax 非对称扩展做流水协同设计；低精度也从 FP8 走向 MXFP8/NVFP4 等块缩放格式。

专用路线以 TPU 为代表：TPUv1（2017）面向推理用 256×256 脉动阵列与片上权重缓冲；TPUv2/v3 引入 bfloat16 与训练能力；TPUv4（2023）用光电路交换机（OCS）构建可重构 3D 环面并支持故障绕行。GPU 一侧则通过 NVLink/NVSwitch 把单节点 8 卡连成全互联高带宽域（H100 NVLink 4 约 900 GB/s 双向），节点间用 InfiniBand/RDMA 或 RoCE 组成 fat-tree、rail-optimized 或多平面网络（MegaScale 采用 multi-rail 组网）；Llama 3 的 24K H100 RoCE 三层 Clos 集群（405B 预训练至多 16K 卡）与 MegaScale 的万卡以上系统都表明，互联拓扑与故障处理已经和算力同等重要。

软件栈也在演进。早期靠手写 CUDA 与库函数；随后 TVM（2018）提出调度原语与自动调优，MLIR（2020）提供多级中间表示，XLA 把 JAX/TensorFlow 的整图做融合、布局与 GSPMD 分片传播；torch.compile（2023–）用 TorchDynamo 捕获字节码、AOTAutograd 联立前反向、TorchInductor 生成 Triton/C++ 内核，让 eager 代码也能享受图优化。Triton 以块级 DSL 把线程映射与共享内存分配交给编译器，降低了自定义融合内核的门槛；CUTLASS 与手写 CUDA 仍服务于极限性能场景。两条路线在性能上限与开发效率之间持续竞争，实际系统通常混用。

2024–2026 年的新变化集中在四处：**低精度与块缩放**（FP8、MXFP8/MXFP4、NVFP4 等格式及数值稳定性）、**存储与互联扩展**（HBM3e/HBM4、NVLink 5/6 与 NVL72、CXL、Ultra Ethernet、光互联）、**Agent/LLM 生成与验证内核**（KernelBench、KDA、CAKE、VeriTile 等）以及 **AI 系统自身的测量与可持续性**（MLPerf、MFU/goodput、功耗封顶与能耗口径）。完整脉络见 [AI 计算系统演进主线](story:sys.hw)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [操作系统](topic:fnd.eng.os)（进程/线程、虚拟内存、I/O 与调度）与 [神经网络与反向传播](topic:fnd.dl.neural)（矩阵乘、梯度、张量形状）；[计算机网络](topic:fnd.eng.networks) 支撑互联与集合通信；[Transformer 与注意力](topic:core.arch.attention) 提供内核优化的主要负载；[PyTorch 与自动微分](topic:fnd.dl.pytorch) 支撑图捕获与编译。主题页与单元页自动展示传递先修。跨方向关系如下：

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 与模型架构](topic:core.arch.attention) | 上游负载 | 注意力、MoE、位置编码的算法结构；本方向只讲其内核、访存与硬件映射 |
| [大模型训练系统](branch:sys.train) | 下游 | 并行、显存、通信、集群与效率；使用本方向的硬件参数与性能模型 |
| [大模型推理系统](branch:sys.inf) | 下游 | KV cache、批处理、引擎与服务；本方向给带宽、显存与内核基础 |
| [预训练优化与缩放](topic:core.pretrain.scaling) | 成本接口 | 缩放律给出 FLOPs 需求；本方向给出硬件兑现比例（MFU） |
| [操作系统与网络](topic:fnd.eng.os) | 先修 | 内存/IO/进程与网络协议；本方向聚焦 GPU 与 RDMA 语义 |

岗位路径上，本方向是 **AI Infra 工程师**（硬件、内核、编译、存储与性能剖析）、**推理优化工程师**（GPU roofline、注意力内核、量化与内存层次）的核心知识，也是预训练、多模态与 Agent Infra 岗位的先修。具体阶段、先修闭包与掌握标准由 [AI Infra 岗位路径](path:ai-infra) 与 [推理优化岗位路径](path:inference) 自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 GPU 架构与 Roofline → 2 加速器与互联 → 3 内核 → 4 编译器 → 5 测量 → 6 存储。每个模块至少完成一个手算：用 A100/H100 规格算一个 GEMM 或注意力算子的算术强度与理论时间；算一次 8 卡 NVLink 与跨节点 AllReduce 的带宽差；算一次 FlashAttention 的 HBM 流量；估一次 MFU 与数据供给吞吐。

**路线 B（有 GPU 使用经验）。** 从剖析与瓶颈切入：先学主题 5 的时间线与计数器，带着一个“为什么 kernel 只跑到峰值 20%”的问题回看主题 1 的存储层次与主题 3 的分块，再查主题 4 是否引入了图断裂或融合机会；最后看主题 2 与 6 判断问题是通信还是数据供给。

**路线 C（研究/ 系统审计）。** 精读主题 1、3、5 的推导与测量方法，选一个 2024+ 工作（FlashAttention-3、FlashInfer、Triton、torch.compile 或 TPUv4），核对它的硬件前提、精度口径、基线、benchmark 配置与失败案例；把“更快”拆成 FLOPs、带宽、缓存、编译与通信的具体变化。

可观察学习成果：① **建模**：能写出 $t=\max(\text{FLOPs}/P,\ \text{Bytes}/B)$ 的 Roofline 上界并判断瓶颈；② **计算**：能按 GPU 规格与模型配置手算显存、HBM 流量、MFU 与 KV/权重字节；③ **诊断**：能根据 Nsight 指标区分低占用、bank conflict、非合并访存、寄存器溢出与数据供给等待；④ **比较**：能比较 GPU/TPU、CUDA/Triton/编译器、NVLink/InfiniBand 的取舍；⑤ **证据**：能指出“标称 TFLOPS 就是实际算力”“FLOPs 少就一定快”“FP8 总能无损加速”等说法的条件与反例。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：8 主题 37 单元通过 `requires/related` 与单元 `order` 连成无环依赖；主题页给出单元分工，本页只做综合导航。
- **Technology Evolution**：九阶段主线覆盖 SIMT/GPU → TPU 专用路线 → 手写内核 → IO 感知 FlashAttention → 编译器/Roofline → 万卡互联与光重构 → 低精度/新硬件 → 测量与可持续 → 开放问题；并行路线包括通用 GPU vs 专用加速器、手写内核 vs 编译器生成、计算优化 vs 访存优化。
- **Prerequisite Graph**：硬先修来自 `domains/systems.json`（如 gpu 需 OS 与 neural，kernels 需 attention 与 gpu，accelerators 需 gpu 与 networks）；页面自动展示传递闭包与跨域依赖。
- **Learning Roadmap**：主题页给方向内拓扑顺序与岗位路径；`paths.json` 的 AI Infra 与推理优化路径标注核心/进阶阶段与掌握标准；本文给出 A/B/C 三条路线。
- **Learning Outcomes**：每个主题有 2–3 条“能力—标准”，单元“学完应能”和自测对齐；方向成果强调建模、计算、诊断、比较与证据分级，而非记住型号数字。
- **Research Frontier**：每个主题列出 2024+ 代表工作与开放问题；当前活跃前沿包括 Blockscaled FP8/FP4 与数值稳定、HBM/内存墙与 IO 感知内核、光互联/可重构拓扑、编译器生成内核与自动调优、能耗与碳排口径（[FlashAttention-3](source:flashattention-3)、[FlashInfer](source:flashinfer)、[AI Memory Wall](source:ai-memory-wall)、[TPUv4](source:tpu-v4)、[Llama 3](source:llama3-2024)）。**争议焦点**：厂商标称峰值与实际利用率的口径差异；新硬件（FP4、光互联、CXL）的真实收益与生态成本；编译器生成内核能否在稀疏/动态形状下稳定追上手写实现。

## 单元阅读顺序与检查方式

方向内建议顺序：GPU 架构 → 低精度数值 → 加速器与互联 → 内核 → 编译器 → 自动化内核生成 → 测量 → 存储。推理岗位可在掌握 GPU 与内核后跳到 [推理系统](branch:sys.inf) 的 KV 与引擎；训练岗位应完成加速器、内核与存储后再进入 [训练系统](branch:sys.train)；研究岗位应精读 Roofline、FlashAttention 与测量方法并选一个硬件/编译专题。

检查方式：① 每个主题的自测题与手算例独立完成，不查公式；② 给定 GPU 规格与一个算子，能写出 FLOPs、字节数、算术强度与理论时间，并说明离实测差距的来源；③ 用 Nsight 时间线与计数器解释一次 kernel 变慢，而不是只背“occupancy 太低”；④ 随机选一个单元，向下解释先修、向上说明所属主题与演进阶段；⑤ 给出反例（如把 K/V 两份漏算、把稀疏峰值当稠密峰值、把 GB/s 当 Gb/s），并写出正确口径。完成本方向后，读者应能把“硬件参数表”转换为真正可用的性能模型，并知道每一个数字的适用条件。
