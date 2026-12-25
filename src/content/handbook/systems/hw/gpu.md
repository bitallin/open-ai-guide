---
uid: sys.hw.gpu
kind: topic
title: "GPU 架构与性能模型"
description: "从 SM 与 warp 执行、寄存器/共享内存/HBM 层次、Tensor Core 与 Roofline，到 Hopper/Blackwell 异步代际，建立把 GPU 标称峰值还原为有效吞吐的性能模型。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一块 H100，矩阵乘能跑到 75% 峰值，decode 只有 5%；把 occupancy 提到 100%，速度有时反而变慢。它们分别对应执行模型、存储层次、矩阵单元与性能上界四层机制。本模块回答：**硬件规格表上的 TFLOPS、TB/s 与 GB 如何转化为算子的时间下界与可达上界？**

学完本模块，你应能：① 给定 GPU 与精度口径，写出算子的 FLOPs、HBM 字节与算术强度并判断瓶颈；② 手算 occupancy、分支分化、访存合并、bank 冲突与 decode 的带宽下界；③ 区分 Ampere、Hopper、Blackwell 的 TMA、cluster、WGMMA、tcgen05/TMEM 与 HBM3e/双 die 特性，正确读取 dense/sparse 口径。

## 知识树：五个单元的分工

五个单元按“怎么调度 → 数据放哪 → 怎么计算 → 上界在哪 → 新硬件怎么变”展开，前三个是基础模型，第四个是分析语言，第五个把模型推进到 Hopper/Blackwell。

| 序 | 知识单元 | 核心问题与产出（边界见各单元末） |
| --- | --- | --- |
| 1 | [SM 与线程执行模型](unit:sys.hw.gpu.sm) | SIMT、warp 调度、occupancy 与配额、分支分化、合并访存、波次尾部 |
| 2 | [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) | 寄存器文件、bank 冲突、HBM 分代规格、在途字节、分块复用与 $I=T/b$ |
| 3 | [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) | warp 级 MMA、WGMMA/tcgen05 简介、FP16–FP4 与块缩放、layout、2:4 稀疏 |
| 4 | [Roofline 与算术强度](unit:sys.hw.gpu.roofline) | $I=\text{FLOPs}/\text{Bytes}$、拐点、decode 与 attention 手算、瓶颈分类 |
| 5 | [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations) | TMA/mbarrier、cluster/DSMEM、WGMMA/tcgen05/TMEM/2-CTA、HBM3e/双 die、口径 |

<figure class="theory-figure">
<svg viewBox="0 0 700 200" role="img" aria-labelledby="gpu-map-title gpu-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="gpu-map-title">GPU 主题五个单元的关系</title>
<desc id="gpu-map-desc">上方从左到右为 SM 与线程执行、存储层次、Tensor Core、Roofline 四个单元，依次相连；下方第五个单元 Hopper 与 Blackwell 代际横跨全链。</desc>
<defs><marker id="gpu-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="34" width="156" height="60" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="60">1 SM 与线程执行</text><text x="22" y="80" font-size="11" fill="#586779">warp · occupancy</text>
<rect x="186" y="34" width="170" height="60" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="198" y="60">2 寄存器/共享内存/HBM</text><text x="198" y="80" font-size="11" fill="#586779">层次 · bank · 分块</text>
<rect x="376" y="34" width="150" height="60" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="388" y="60">3 Tensor Core</text><text x="388" y="80" font-size="11" fill="#586779">MMA · 精度 · 稀疏</text>
<rect x="546" y="34" width="144" height="60" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="558" y="60">4 Roofline</text><text x="558" y="80" font-size="11" fill="#586779">算术强度 · 拐点</text>
<rect x="110" y="135" width="480" height="52" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="124" y="158">5 Hopper / Blackwell 代际与异步执行</text><text x="124" y="176" font-size="11" fill="#586779">TMA · cluster · WGMMA/tcgen05 · TMEM · HBM3e</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#gpu-arr)">
<path d="M168 64 H184"/><path d="M358 64 H374"/><path d="M528 64 H544"/><path d="M350 96 V133"/><path d="M196 96 V133"/>
</g>
</svg>
<figcaption>
图 1：1→2→3→4 是“调度—存储—计算—上界”的建模链；5 横跨全链，说明 Hopper/Blackwell 的异步特性同时改写数据搬运、执行模型与吞吐口径。
</figcaption>
</figure>

## 在技术演进主线中的位置

GPU 从图形渲染的 SIMT 线程与高带宽显存起步，CUDA、cuBLAS 与共享内存分块把它变成可编程性能机器，Roofline（2009）给出用算术强度判断瓶颈的语言。Transformer 与长序列让注意力流量成为瓶颈，FlashAttention 用分块、在线 softmax 与重计算把 HBM 流量降到 $O(nd)$。2024–2026 年的主线是**异步化与低精度**：Hopper 的 TMA、thread block cluster、WGMMA 与 FP8，Blackwell 的 `tcgen05`、TMEM、2-CTA MMA、块缩放 FP4/FP6/FP8 与 HBM3e/双 die，把吞吐继续推高，也把编程复杂度和数值稳定性推向前台。完整脉络见 [AI 计算系统演进主线](story:sys.hw)，多卡见 [专用加速器与互联](topic:sys.hw.accelerators)。

## 先修、关联与岗位路线

硬先修是 [操作系统](topic:fnd.eng.os)（线程、调度、虚拟内存与 I/O）与 [神经网络与反向传播](topic:fnd.dl.architecture)（矩阵乘与张量形状）；[Transformer 与注意力](topic:core.arch.attention) 是性能分析的主要负载。低精度格式见 [低精度数值格式与训练数值](topic:sys.hw.precision)，内核与 FlashAttention 见 [GPU 编程与算子](topic:sys.hw.kernels)，Nsight/MFU/基准见 [性能剖析、基准与能耗](topic:sys.hw.measure)，推理侧 KV 见 [KV Cache 与自回归解码](topic:sys.inf.kv)。本主题是 AI Infra 与推理优化工程师的核心知识，也是预训练、多模态岗位的先修，岗位阶段见 [AI Infra 岗位路径](path:ai-infra) 与 [推理优化岗位路径](path:inference)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：1→2→3→4→5 顺序阅读，逐单元完成手算——occupancy、访存合并、GEMM 分块流量、A100/H100 每周期吞吐、decode 与 prefill 的 Roofline、TMA 流水深度。**路线 B（有 GPU 经验）**：从“为什么只有 30% MFU”切入，用单元 4 判断瓶颈，回单元 2 算字节，再用单元 1 查调度/合并，最后看单元 5 的异步流水。**路线 C（研究/审计）**：精读单元 1、2、5 与 [Hopper 微基准](source:hopper-bench-2024)，把一篇 2024+ 工作的“更快”拆成 FLOPs、字节、流水与通信的变化。

可观察成果：① 能写出 $P \le \min(P_{\text{peak}}, B_{\text{peak}} I)$ 并计算 A100/H100 拐点；② 能手算 occupancy、bank 冲突、HBM 流量、decode 每 token 下界与注意力物化/融合流量；③ 能区分三代硬件的指令、存储与封装差异，并说明“标称 TFLOPS 即有效算力”“稀疏峰值是免费 2 倍”等说法的条件。

## 研究前沿与开放问题

前沿集中在三处：**Hopper/Blackwell 异步执行与低精度**（TMA、WGMMA、tcgen05/TMEM、2-CTA 与块缩放 FP4/FP6/FP8 改写内核结构，但 FP4 稳定性、TMEM 分配与双 die 放置仍缺统一结论）；**内存墙与 decode 带宽**（[AI and Memory Wall](source:ai-memory-wall) 2024 同行评议 IEEE Micro 指出算力增速快于带宽，decode 算术强度极低，推动 KV/权重量化与分层 offload）；**真实可达吞吐的度量**（[Hopper 微基准](source:hopper-bench-2024) 用实测校准厂商峰值）。代表工作还有 [Blackwell 架构页](source:blackwell-blog)、[PTX ISA](source:ptx-isa)。

开放问题：① 低精度块缩放与稀疏组合能否在保持精度下带来端到端收益？② tile、cluster、流水与 warp specialization 组合爆炸时，编译器/自动调优能否替代手写？③ 双 die/HBM4 下内存局部性与放置如何进入编程模型？

## 单元阅读顺序与检查方式

1. [SM 与线程执行模型](unit:sys.hw.gpu.sm)——独立算出 occupancy、分化损失、合并效率与尾部效应。
2. [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)——推导 $I=T/b$、bank 冲突与在途字节。
3. [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)——由峰值反推每周期吞吐，解释形状、layout、精度与稀疏约束。
4. [Roofline 与算术强度](unit:sys.hw.gpu.roofline)——算拐点、decode 与 prefill attention 瓶颈，列出模型局限。
5. [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)——解释 TMA/mbarrier、cluster、WGMMA/tcgen05/TMEM 与 HBM3e/双 die 口径。

**检查方式**：① 自测与手算例独立完成；② 给定 GPU、精度与算子，写出 FLOPs、字节、算术强度与时间下界；③ 为“把稀疏峰值当稠密”“把带宽当算力”各举一个反例。
