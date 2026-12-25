---
uid: sys.hw.kernels
kind: topic
title: GPU 编程与算子
description: 从 CUDA 线程与访存组织、Triton 块级 DSL，到 FlashAttention 的 IO 感知分块、算子融合与 decode 专用内核，建立把 GPU 硬件峰值转化为有效算子吞吐的整体地图与选择标准。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一个矩阵乘或注意力在同一块 GPU 上可以相差数倍：线程映射决定访存是否合并，分块决定数据复用，在线 softmax 决定是否物化 $n\times n$ 矩阵，paged KV 与图捕获决定 decode 能否贴近带宽下界。本模块回答“峰值如何变成有效吞吐”，学完应能：① 估算 HBM 流量、算术强度、共享内存与 occupancy；② 读写 CUDA/Triton 分块内核与 FlashAttention 伪代码；③ 判断融合、低精度、split-KV、CUDA Graph 的收益与失效条件；④ 针对 prefill、训练与 decode 选择内核与 KV 布局。

## 知识树与单元分工

五个单元分执行基础（1–2）与负载内核（3–5）：1 讲线程与访存，2 讲块级编译，3 讲 IO 感知注意力，4 讲 GEMM 与逐元素边界，5 讲 decode 的 KV 与内核。

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda) | 线程映射、合并访存、共享内存分块、TMA 与 occupancy | 线程/warp/异步流水；不讲 Triton 与注意力算法 |
| 2 | [Triton 块级编程](unit:sys.hw.kernels.triton) | `program_id`、`tl.dot`、编译器流水与 autotune | TTIR→TTGIR→LLVM、layout；复杂依赖回退 CUDA/CUTLASS |
| 3 | [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) | 在线 softmax、重计算、FA-2/3/4 的硬件针对性 | HBM 流量与 IO 复杂度；不讲 decode |
| 4 | [算子融合与推理内核](unit:sys.hw.kernels.fusion) | 垂直/水平/epilogue、RMSNorm/SwiGLU/RoPE、数值 | 字节收益与舍入顺序；decode 内核归单元 5 |
| 5 | [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode) | paged KV、split-KV、GQA/MLA、FP8/FP4、CUDA Graph | prefill/decode Roofline 与 KV；不重复 FA 训练算法 |

<figure class="theory-figure">
<svg viewBox="0 0 700 180" role="img" aria-labelledby="kernels-map-title kernels-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="kernels-map-title">五个单元的关系</title>
<desc id="kernels-map-desc">上排为 CUDA 执行与访存、Triton 块级编程、FlashAttention 与算子融合；下排的 Decode 注意力与生成内核复用上排基础。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="20" width="156" height="54" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="44">1 CUDA 执行与访存</text>
<rect x="184" y="20" width="146" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="194" y="44">2 Triton 块级编程</text>
<rect x="350" y="20" width="164" height="54" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="360" y="44">3 FlashAttention</text>
<rect x="534" y="20" width="158" height="54" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="544" y="44">4 算子融合</text>
<rect x="246" y="120" width="208" height="48" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="258" y="142">5 Decode 注意力与生成</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none">
<path d="M164 47 H182"/><path d="M330 47 H348"/><path d="M514 47 H532"/>
<path d="M86 74 V144 H244"/><path d="M432 74 V118"/>
</g>
</svg>
<figcaption>图 1：单元 1–2 建立执行与编译基础，单元 3–4 讨论注意力与融合，单元 5 处理 decode 的 KV 布局与低精度内核。</figcaption>
</figure>

边界：线程/TMA/cluster 与 Triton 流水分属单元 1、2；在线 softmax/重计算与 paged KV/decode 分属单元 3、5；KV 管理见 [KV 缓存与推理系统](topic:sys.inf.kv)，图级融合见 [计算图与编译器](topic:sys.hw.compilers)。

## 在技术演进主线中的位置

早期手写 CUDA/cuBLAS 用共享内存分块与双缓冲逼近峰值；长序列让注意力的 $n\times n$ 矩阵成为显存与流量瓶颈，FlashAttention 用分块、在线 softmax 与重计算把 IO 感知变成算法原则（[FlashAttention](source:flash-2022)，同行评议，NeurIPS 2022）。FA-3 面向 Hopper 加入 TMA、异步 WGMMA、warp specialization 与 FP8（[FlashAttention-3](source:flashattention-3)，预印本，2024），FA-4 针对 Blackwell 非对称扩展做算法—内核流水协同（[FlashAttention-4](source:fa4-2026)，预印本，2026）。Triton 把 layout、共享内存与流水交给编译器（[Triton 文档](source:triton-docs)，官方文档，2025）；推理侧 FlashInfer 把可组合 KV、JIT 模板与调度做成引擎组件（[FlashInfer](source:flashinfer)，同行评议，MLSys 2025），4-bit KV 与 FP4 把字节、指令与数值的权衡推到前台（[Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)，预印本，2026）。完整脉络见 [AI 计算系统演进主线](story:sys.hw)。

## 先修、关联与岗位路线

硬先修：[GPU 架构与性能模型](topic:sys.hw.gpu)（SM/warp、存储层次、Tensor Core、Roofline）、[注意力机制](topic:core.arch.attention)（softmax、掩码、MHA/GQA/MLA）与 [操作系统](topic:fnd.eng.os)。分工：[低精度数值格式与训练数值](topic:sys.hw.precision) 讲格式与训练数值，本模块讲内核代价；[KV 缓存与推理系统](topic:sys.inf.kv) 讲分配与调度，本模块讲 decode 读取；[性能剖析、基准与能耗](topic:sys.hw.measure) 提供剖析与基准；[计算图与编译器](topic:sys.hw.compilers) 讲图级融合与 pass。岗位：**AI Infra 工程师**与**推理优化工程师**的核心知识，见 [AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference)；训练方向进入 [大模型训练系统](branch:sys.train)，推理方向进入 [大模型推理系统](branch:sys.inf)。

## 学习路线与学习成果

路线 A：按 1→2→3→4→5 阅读，每单元至少手算两次（合并访存/occupancy；Triton 配置；注意力流量；融合字节；KV/split/指令预算）。路线 B：从瓶颈切入——长序列训练慢看单元 3，decode TPOT 高看单元 5，算子开发慢看单元 2/4。路线 C：选一篇 2024+ 工作核对硬件前提、精度、基线、shape 与失败案例，把加速比拆成流量、算力、并行、指令与发射的变化。成果：能写分块内核并算字节、FLOPs 与 occupancy；能证在线 softmax、解释 FA-2/3/4；能对融合、split、低精度与图捕获给出收益和失效条件；能识别“FLOPs 少就快”“4-bit KV 一定更快”等反例。

## 研究前沿与开放问题

前沿：FA-3/FA-4 把异步单元、非对称扩展与算法流水协同起来（[FlashAttention-3](source:flashattention-3)；[FlashAttention-4](source:fa4-2026)）；FlashInfer 统一可组合 KV、JIT 模板与调度（[FlashInfer](source:flashinfer)），LIMINAL 建模 decode 上限（[LIMINAL](source:liminal-2025)，预印本，2025）；Hopper 上 4-bit KV 受每字节约 7 条指令的预算约束（[Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)），Blackwell FP4 注意力受 softmax 转换与片上依赖限制（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）；Agent 生成与验证内核（见 [自动化内核生成与优化](topic:sys.hw.autokernel)）并行发展。开放问题：自动选择 tile、layout、流水、split 与图捕获；非对称硬件下的算法—内核协同；4-bit/FP4 的容量收益与数值契约；长上下文的稀疏/线性/状态空间混合；内核与连续批处理、PD 分离的联合设计。

## 单元阅读顺序与检查方式

1. [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)：写出线程映射，复算合并访存与 occupancy，区分 `cp.async`/TMA、cluster 与 persistent kernel。
2. [Triton 块级编程](unit:sys.hw.kernels.triton)：写带掩码的 `tl.load`/`tl.store` 与 `tl.dot`，解释 TTIR→TTGIR→LLVM 与 layout，判断何时回退 CUDA。
3. [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)：推导 HBM 流量、证明在线 softmax、完成两块手算，说明重计算与 FA-2/3/4。
4. [算子融合与推理内核](unit:sys.hw.kernels.fusion)：算垂直/水平/epilogue 字节收益，说明 RMSNorm、SwiGLU、RoPE、采样与量化的约束和数值验证。
5. [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)：算 KV 与权重下界、decode 算术强度，说明 split-KV、GQA/MLA、FP8/FP4 指令预算与 CUDA Graph 接口。

检查：理论下界与实际时间差在哪？优化省的是字节、算力、并行还是启动，何时反噬？2024+ 结果的硬件、精度与基线是什么？
