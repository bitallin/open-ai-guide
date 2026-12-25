---
uid: sys.hw.compilers
kind: topic
title: "计算图与编译器"
description: "从图捕获、IR 与 pass 到 XLA、torch.compile/Inductor、TVM 与 Triton 代码生成，建立编译器如何把框架程序映射为设备代码的整体地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一个 Transformer，用 eager PyTorch、`torch.compile` 局部图或 JAX 整图编译，性能可差数倍；同一 Triton 内核换 GPU 或 autotune 配置也明显不同。差异来自四个选择：**在哪里捕获**（字节码、整图追踪、导出）、**用什么 IR**（算子图、张量/循环 IR、GPU 布局 IR）、**何时优化**（静态 pass、运行前调优、运行时守卫与重编译）、**谁决定调度**（启发式、搜索、手写模板或 Agent）。本模块回答图如何捕获与断裂、pass 如何改写，以及 XLA、torch.compile/Inductor、TVM 与 Triton 各把优化放在哪一层。

本模块只讲“编译器如何把框架张量程序映射为设备代码”。手写内核属于 [GPU 编程与算子](topic:sys.hw.kernels)，Agent 内核生成与验证属于 [自动化内核生成与优化](topic:sys.hw.autokernel)，训练并行与推理调度属于 [大模型训练系统](branch:sys.train) 与 [大模型推理系统](branch:sys.inf)。学完应能比较四条编译栈的抽象层与代码生成路径。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 分工与产出 |
| --- | --- | --- |
| 1 | [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir) | 图捕获/断裂、MLIR/StableHLO/TIR、常见 pass、融合与内存规划手算 |
| 2 | [XLA 与静态编译](unit:sys.hw.compilers.xla) | HLO 整图优化、GSPMD 分片、AllReduce/分片手算、Pallas/PJRT/持久化缓存 |
| 3 | [torch.compile 与 Inductor](unit:sys.hw.compilers.torch) | Dynamo/AOTAutograd/Inductor、守卫重编译、激活重计算、CUDA Graph 约束 |
| 4 | [TVM、调度与异构后端](unit:sys.hw.compilers.tvm) | Relax/TIR、调度原语、MetaSchedule、GEMM 分块手算、端侧/BYOC |
| 5 | [Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen) | lowerings、TTIR/TTGIR/LLVM、autotune/缓存、TCL/Autocomp 与 Agent 边界 |

<figure class="theory-figure">
<svg viewBox="0 0 720 90" role="img" aria-labelledby="cmp-map-title cmp-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cmp-map-title">五个单元关系</title>
<desc id="cmp-map-desc">从左到右：1 IR 与 pass；2 XLA 整图编译；3 torch.compile；4 TVM 调度；5 代码生成与调优。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="20" width="130" height="46" rx="6" fill="#eef6f4"/>
<text x="18" y="48">1 IR 与 pass</text>
<rect x="150" y="20" width="130" height="46" rx="6" fill="#f6f8fb"/>
<text x="160" y="48">2 XLA 静态编译</text>
<rect x="292" y="20" width="130" height="46" rx="6" fill="#f6f8fb"/>
<text x="302" y="48">3 torch.compile</text>
<rect x="434" y="20" width="130" height="46" rx="6" fill="#f6f8fb"/>
<text x="444" y="48">4 TVM 调度</text>
<rect x="576" y="20" width="136" height="46" rx="6" fill="#fff7ea"/>
<text x="586" y="48">5 代码生成与调优</text>
</g>
</svg>
<figcaption>

图 1：五个单元从通用 IR 与 pass，经 XLA、torch.compile 与 TVM 三条路线，落到 Inductor/Triton 代码生成、缓存与自动调优。

</figcaption>
</figure>

单元 1 提供共同语言；单元 2–4 代表整图静态、框架内 JIT 与显式调度三条路线；单元 5 深入代码生成、缓存与自动调优。各单元边界不重叠。

## 在技术演进主线中的位置

2018 年 TVM 在 OSDI 提出“图级优化 + 算子级调度 + 自动调优”；2020 年 MLIR 把多级 dialect 与可复用 pass 做成基础设施；2021 年 GSPMD 推广注解驱动的自动并行。XLA 成为 JAX/TPU 的静态编译主干，PyTorch 在 2023 年前后以 TorchDynamo、AOTAutograd 与 TorchInductor 把“eager 语义 + 局部图捕获 + Triton 内核生成”做成默认路径；MetaSchedule/TCL/Autocomp 把搜索推进到学习模型与 LLM 驱动。

在 [AI 计算系统演进主线](story:sys.hw) 中，本主题处于“方法分化”与“当前主流”之间。理解这些选择需掌握 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [专用加速器与互联](topic:sys.hw.accelerators)，用 [GPU 编程与算子](topic:sys.hw.kernels) 作基线，并用 [性能剖析、基准与能耗](topic:sys.hw.measure) 验证声称。

## 先修、关联与岗位路线

硬先修是 [PyTorch 与自动微分](topic:fnd.dl.pytorch) 与 [操作系统](topic:fnd.eng.os)。XLA 路线可对照 [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax)，TVM 路线可对照 [Triton 块级编程](unit:sys.hw.kernels.triton)。

| 关联主题 | 关系 | 分工 |
| --- | --- | --- |
| [GPU 编程与算子](topic:sys.hw.kernels) | 基线与实现 | 手写 CUDA/Triton；本模块讲编译器如何生成与调度内核 |
| [自动化内核生成与优化](topic:sys.hw.autokernel) | 互补路线 | Agent 生成—编译—剖析—验证；本模块讲静态 pass 与 Agent 边界 |

岗位路径上，本主题是 **AI Infra 工程师**与 **推理优化工程师**的核心知识，由 [AI Infra 岗位路径](path:ai-infra) 与 [推理优化岗位路径](path:inference) 自动关联。推理岗位重点在单元 3 与 5，训练平台岗位还要掌握单元 2 与 4。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5 阅读：单元 1 手算融合访存与内存规划；单元 2 手算 AllReduce 与编译盈亏平衡；单元 3 手算守卫重编译与激活重计算；单元 4 手算 GEMM 分块与搜索预算；单元 5 手算 autotune 回本与编译缓存。

**路线 B（已有 PyTorch/GPU 经验）。** 从单元 3 的图断裂与重编译问题切入，带着 `torch.compile` 日志回看单元 1 的 IR/守卫与单元 5 的 Triton 流水线；若目标是推理服务，再把单元 2 的缓存与 CUDA Graph 和 [推理引擎架构](topic:sys.inf.engine) 对齐。

**路线 C（研究/系统审计）。** 横切五个单元：动态形状与图断裂、自动分片、代码生成与自动调优、编译时间与可复现性；选一篇 2024+ 工作按“硬件前提—IR/编译路径—调度/搜索—测量配置—失败案例”审读。

学习成果：① 解释图捕获/断裂、MLIR dialect、pass 与四条编译栈分工；② 计算融合访存、直播峰值、AllReduce、GEMM 分块、autotune 回本与重编译成本；③ 比较 XLA、Inductor、TVM、Triton 的捕获粒度、动态形状、自动并行与硬件覆盖；④ 诊断图断裂、guard 重编译、缓存未命中与 CUDA Graph 失败；⑤ 区分官方文档、预印本与同行评议的外推边界。

## 研究前沿与开放问题

2024 年后的进展集中在四方向。**动态形状与编译缓存**：Dynamo 的符号形状与重编译、JAX/XLA 的持久化缓存、Inductor 的 FX 图缓存都在“编译次数 vs 运行时性能”间折中（[torch.compile documentation](source:pytorch-compiler-docs)，2026，官方文档；[JAX documentation: Autograd and XLA](source:jax-docs)，2025，官方文档）。**整图分片与自动并行**：GSPMD（[GSPMD](source:gspmd)，2021，预印本）仍代表 TP/PP/SP 的统一。**代码生成与自动调优**：Triton 注意力内核剖析（[The Anatomy of a Triton Attention Kernel](source:anatomy-triton-attention-2025)，2025，预印本，arXiv:2511.11581）报告 autotune 与系统集成可把通用内核从 19.7% 提到 105.9% 的 SOTA 水平；TCL（[TCL](source:tcl-2026)，2026，预印本，arXiv:2604.12891）用采样与跨硬件蒸馏降低调优成本；CUDA Tile 评测（[Evaluating CUDA Tile for AI Workloads on Hopper and Blackwell GPUs](source:cuda-tile-2026)，2026，预印本，arXiv:2604.23466）显示 tile 抽象的收益高度依赖架构；Autocomp（[Autocomp](source:autocomp-2025)，2025，预印本，arXiv:2505.18574）用 LLM 与硬件反馈搜索优化加速器代码。

开放问题：如何让符号化 IR 的融合/布局接近静态内核而避免每个新形状重编译；如何让自动分片在 MoE、长序列与多硬件上既高效又可解释；如何让代价模型跨硬件迁移并结合 LLM/Agent 探索与验证；如何兼容 CUDA Graph 的固定地址/形状约束；如何统一度量编译时间、缓存失效与运行时性能。

## 单元阅读顺序与检查方式

1. [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)——图捕获、图断裂、MLIR 与 pass。
2. [XLA 与静态编译](unit:sys.hw.compilers.xla)——HLO、GSPMD、Pallas/PJRT/缓存。
3. [torch.compile 与 Inductor](unit:sys.hw.compilers.torch)——Dynamo/AOTAutograd/Inductor 与 CUDA Graph。
4. [TVM、调度与异构后端](unit:sys.hw.compilers.tvm)——Relax/TIR、调度原语与 MetaSchedule。
5. [Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen)——lowering、Triton 流水线、autotune 与缓存。

自测应能回答：`torch.compile` 变慢是图断裂、重编译、autotune 还是 CUDA Graph 失败？JAX/TPU 训练瓶颈是 AllReduce、气泡还是重编译？自动生成内核该改 pass、扩大 autotune，还是引入手写 kernel/Agent 搜索？