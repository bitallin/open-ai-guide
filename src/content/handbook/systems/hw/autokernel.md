---
uid: sys.hw.autokernel
kind: topic
title: 自动化内核生成与优化
description: 梳理 2025–2026 年 LLM/Agent 与编译器协同生成 GPU/加速器内核的评测、反馈回路、正确性验证与跨硬件可移植性，建立“生成速度—正确性—可移植性能”的取舍地图。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

手写 CUDA/Triton 内核曾是性能优化的终点：读规格、算 roofline、调块大小与流水。2025–2026 年出现另一条路径：让 LLM 或 agent 读参考、生成候选、编译运行、拿到 profiler 与测试反馈再改写；编译器与验证工具把候选约束在可编译、可证明、可部署的范围内。KernelBench、TritonBench、FlashInfer-Bench 建立评测，KDA、CAKE、KernelOPT、DRTriton 探索 agent 与 RL，VeriTile、Revolta 研究验证。

核心不是“模型会不会写 CUDA”，而是三个目标的张力：**生成速度**、**正确性保障**与**可移植性能**。只追求加速比会产出“快而错”的内核；只追求形式化会失去生成效率；只追求可移植会停在抽象层、达不到硬件上限。

学完本模块，你应能：

1. 解释生成内核基准的任务定义、指标与偏差，独立评判“加速 N 倍”的声明。
2. 画出 agent 回路，比较搜索、持续学习与 RL 路线的成本与风险。
3. 设计数值、边界、确定性与多 ISA 契约，并把验证嵌入 CI 与 agent 门控。
4. 比较 Triton、NKI、CUDA Tile、CuTe 与 ThunderKittens 的抽象层和性能边界，做出迁移决策。

## 知识树：四个单元的分工

四个单元不是四篇综述，而是一条闭环：**先测量，再生成，再验证，最后迁移**。单元 1 定义“什么算成功”，单元 2 生产候选，单元 3 拒绝错误候选并把反馈送回单元 2，单元 4 把通过验证的实现带到不同硬件。每个单元都可以独立阅读，但顺序阅读时后面的单元默认前面的概念已经建立。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [内核生成基准与评价](unit:sys.hw.autokernel.bench) | 任务如何定义？正确性、加速比、成本与失败率怎样报告？ | 任务契约、pass@k/几何平均、摊销、roofline 检验与偏差 |
| 2 | [Agent 循环、反馈与强化学习](unit:sys.hw.autokernel.agent) | 编译器与 profiler 反馈如何驱动改写？搜索与训练怎样选？ | 反馈接口、搜索/RL/持续学习、autotune 边界、奖励黑客 |
| 3 | [正确性契约与形式化验证](unit:sys.hw.autokernel.verify) | 浮点容差、边界形状、确定性与多 ISA 语义如何验证？ | 数值/边界契约、验证谱系、Revolta/VeriTile、CI 与 agent 门控 |
| 4 | [跨硬件 DSL 与可移植性](unit:sys.hw.autokernel.crosshw) | 块级/布局级抽象如何跨加速器迁移？为何同代码性能不同？ | Triton/NKI/CUDA Tile/CuTe/ThunderKittens 抽象层、布局与特化、迁移决策 |

<figure class="theory-figure">
<svg viewBox="0 0 720 140" role="img" aria-labelledby="ak-t ak-d" xmlns="http://www.w3.org/2000/svg">
<title id="ak-t">四个单元与反馈</title>
<desc id="ak-d">基准、Agent、验证、跨硬件四单元从左到右排列，验证失败回到 Agent。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="20" width="158" height="48" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="49">1 基准与评价</text>
<rect x="188" y="20" width="160" height="48" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="200" y="49">2 Agent 与 RL</text>
<rect x="368" y="20" width="158" height="48" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="380" y="49">3 正确性与验证</text>
<rect x="546" y="20" width="164" height="48" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="558" y="49">4 跨硬件 DSL</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none">
<path d="M168 44 H184"/><path d="M348 44 H364"/><path d="M526 44 H542"/>
<path d="M447 68 V112 H268 V70"/>
</g>
<text x="14" y="132" font-family="sans-serif" font-size="12" fill="#586779">验证失败拒绝候选并送回最小反例。</text>
</svg>
<figcaption>图 1：四个单元构成“测量—生成—验证—移植”闭环，失败信息回流到下一轮生成。</figcaption>
</figure>

边界：本主题不重讲 CUDA/Triton 的线程映射、分块与 decode 内核写法（见 [GPU 编程与算子](topic:sys.hw.kernels)），也不重讲 IR、Inductor 与 TVM 调度（见 [计算图与编译器](topic:sys.hw.compilers)）。剖析、MFU 与 MLPerf 归 [性能剖析、基准与能耗](topic:sys.hw.measure)，低精度数值归 [低精度数值格式与训练数值](topic:sys.hw.precision)，推理引擎调度与 KV 归 [推理引擎架构](topic:sys.inf.engine)。

## 在技术演进主线中的位置

内核优化经历了三个阶段：手写 CUDA/cuBLAS/CUTLASS 直接控制线程、共享内存与 Tensor Core 指令，性能上限最高但开发慢；编译器与 DSL（TVM/XLA/torch.compile/Inductor、Triton）用图、IR 与块级 Python 自动生成常见算子，但搜索空间通常由模板与调度参数定义。

第三阶段是 2025–2026 年的 LLM/Agent 生成：模型读参考、写候选，利用编译器报错、测试与 profiler 反馈迭代。KernelBench（预印本，2025）、TritonBench（预印本，2025）与 FlashInfer-Bench（预印本，2026）建立评测，KDA、CAKE、KernelOPT、DRTriton 探索 agent 与 RL，VeriTile、Revolta 研究验证。完整脉络见 [AI 计算与硬件基础演进主线](story:sys.hw)。

## 先修、关联与岗位路线

硬先修是 [GPU 编程与算子](topic:sys.hw.kernels) 与 [计算图与编译器](topic:sys.hw.compilers)：需要理解 CUDA/Triton 内核如何写（可从 [Triton 块级编程](unit:sys.hw.kernels.triton) 开始）、编译器如何做 layout/流水与自动调优，以及 GPU 的 Roofline 与 Tensor Core（[GPU 架构与性能模型](topic:sys.hw.gpu)）。关联：[低精度数值格式与训练数值](topic:sys.hw.precision)、[性能剖析、基准与能耗](topic:sys.hw.measure) 与 [推理引擎架构](topic:sys.inf.engine)。

岗位路径上，本主题是 **AI Infra 工程师**（“算子、编译与存储”）与**推理优化工程师**（“编译、量化与显存”）的关键知识，见 [AI Infra 工程师](path:ai-infra) 与 [推理优化工程师](path:inference)；训练与推理方向分别进入 [大模型训练系统](branch:sys.train) 与 [大模型推理系统](branch:sys.inf)。

## 学习路线与学习成果

**学习路线**：首次系统学习按 1→2→3→4，每单元完成手算与自测；有内核经验者可从单元 2 的 agent 回路切入，疑问“分数为何不可信”回单元 1，“为何快而错”回单元 3，“换硬件为何变慢”看单元 4；研究入门沿 [内核生成基准与评价](unit:sys.hw.autokernel.bench)、[正确性契约与形式化验证](unit:sys.hw.autokernel.verify) 与 [跨硬件 DSL 与可移植性](unit:sys.hw.autokernel.crosshw) 阅读代表工作。

可观察的学习成果：① 能拆解基准声明，指出通过率、聚合、基线、硬件/精度与成本中的缺失；② 能设计含验证门控、反馈压缩与预算控制的 agent 流程；③ 能写数值/边界/确定性/多 ISA 契约并选择测试与证明手段；④ 能针对给定硬件给出“可移植 DSL + 热点特化 + 回退”的迁移方案并估算 roofline 与成本。

## 研究前沿与开放问题

前沿集中在四条线：评测闭环（[KernelBench](source:kernelbench-2025)、[TritonBench](source:tritonbench-2025)、[FlashInfer-Bench](source:flashinfer-bench-2026)，预印本）、agent 与 RL（[KDA](source:kda-2026)、[CAKE](source:cake-2026)，预印本）、正确性验证（[VeriTile](source:veritile-2026)、[Revolta](source:revolta-2026)，预印本）与跨硬件抽象（[CUDA Tile 评测](source:cuda-tile-2026)，预印本）。这些工作的数字依赖模型、GPU、精度、基线、形状与验证器，应条件化阅读。

开放问题：① 如何建立抗测试集泄露、抗奖励黑客的可复现基准，并把搜索成本纳入报告？② 如何让形式化验证覆盖真实规模、动态形状与多 ISA 语义？③ agent、RL、持续学习与经典 autotune 如何分工？④ 可移植 DSL 能否在不牺牲易用性的前提下暴露 TMA/TMEM/warp 专用化？⑤ 稀疏、动态形状、长上下文与多卡通信内核能否稳定由 agent 生成并验证？

## 单元阅读顺序与检查方式

1. [内核生成基准与评价](unit:sys.hw.autokernel.bench)（order 1）——任务定义、pass@k/几何平均/摊销、偏差与复现清单。
2. [Agent 循环、反馈与强化学习](unit:sys.hw.autokernel.agent)（order 2）——反馈回路、搜索/RL、autotune 边界与奖励黑客防护。
3. [正确性契约与形式化验证](unit:sys.hw.autokernel.verify)（order 3）——数值与边界契约、验证谱系、CI/agent 门控与覆盖率。
4. [跨硬件 DSL 与可移植性](unit:sys.hw.autokernel.crosshw)（order 4）——五类 DSL 抽象层、布局/指令/后端差异与迁移决策。

检查方式不是“看完四页”，而是能回答三个诊断问题：这个加速比在什么基线与成本口径下成立？这个候选为什么可信（哪些已证明、哪些只测过）？同一份代码换到另一块加速器会慢在哪里？