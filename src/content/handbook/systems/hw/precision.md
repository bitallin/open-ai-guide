---
uid: sys.hw.precision
kind: topic
title: 低精度数值格式与训练数值
description: 从位分配、块缩放与硬件支持出发，串联 FP8/FP4 训练配方、误差传播与验证、精度感知缩放律与成本权衡，建立低精度“能不能用、怎么训、值不值得”的判断链。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

精度从 FP32 降到 BF16、FP8 或 FP4，落地要回答：**能不能用**——GPU、PTX、块大小与缩放是否原生支持，范围与分辨率是否够；**怎么训**——哪些张量降精度、缩放粒度、主权重/累加器保留什么、何时回退；**值不值得**——吞吐、显存、带宽、通信与能耗各省多少，长尾能力付多少代价。

本模块只讲**数值格式、硬件映射与训练数值**：FP32/FP16/BF16/TF32、FP8 E4M3/E5M2、FP6/FP4 E2M1、OCP MX/NVFP4 块缩放、舍入、累加、误差传播、训练配方与精度感知缩放律。GPTQ/AWQ/SmoothQuant、W4A8 与 KV cache 量化的算法细节属于 [量化与压缩](topic:sys.inf.quant)，本模块只在成本核算时把推理精度作为变量。

学完本模块，读者应能：① 判断格式是否原生可用；② 设计含缩放、主权重、累加与回退的配方；③ 用误差传播与契约判断安全性；④ 用有效参数量与成本模型论证取舍。

## 知识树：四个单元的分工

四个单元按“格式与硬件 → 训练配方 → 数值验证 → 缩放与成本”展开：前一个回答“有什么”，第二个回答“怎么用”，第三个回答“怎么信”，第四个回答“值不值”。

| 顺序 | 知识单元与回答的问题 | 主要产出与边界 |
| --- | --- | --- |
| 1 | [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)——位宽/指数/尾数、MX/NVFP4 块缩放、哪代 GPU/PTX 支持？ | 位分配、数值边界、块缩放开销、Tensor Core 代际与累加、舍入与溢出 |
| 2 | [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)——哪些 GEMM 降精度、缩放粒度、状态精度、何时回退？ | per-tensor/per-block/在线缩放、DeepSeek-V3 与 FP8-LM、FP4 路线、字节预算与回退 |
| 3 | [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)——误差如何传播、离群值与 Hadamard、随机舍入、loss 漏掉什么？ | 误差传播、Hadamard 与残差、随机舍入、长尾评测、验证契约 |
| 4 | [精度感知缩放律与成本权衡](unit:sys.hw.precision.scaling)——有效参数量、训练/推理精度搭配、吞吐/字节/通信/能耗？ | 有效参数量、临界数据量、Amdahl 与字节核算、成本前沿、报告规范 |

<figure class="theory-figure">
<svg viewBox="0 0 720 130" role="img" aria-labelledby="prec-map-title prec-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="prec-map-title">四个单元的关系</title>
<desc id="prec-map-desc">四个单元依次为格式与硬件、训练配方、数值验证、缩放与成本，箭头表示依赖。</desc>
<defs><marker id="pa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="8" y="34" width="150" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="65">1 格式与硬件</text>
<rect x="190" y="34" width="150" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="204" y="65">2 训练配方</text>
<rect x="372" y="34" width="150" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="386" y="65">3 数值验证</text>
<rect x="554" y="34" width="150" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="568" y="65">4 缩放与成本</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#pa)">
<path d="M160 60 H188"/><path d="M342 60 H370"/><path d="M524 60 H552"/>
</g>
</svg>
<figcaption>

图 1：四个单元按依赖顺序相连；前三个回答“能不能用、怎么信”，第四个回答“值不值得”。

</figcaption>
</figure>

为什么不是两个单元？只学格式会停在参数表，无法解释 DeepSeek-V3 为何分块、Hopper 上的 FP4 收益为何主要来自通信；只学缩放律则容易把“峰值 2×”当“成本减半”。

## 在技术演进主线中的位置

从 FP32 到 BF16/TF32 再到 FP8 与 FP4，主线不是“位宽越来越小”，而是**精度、范围、吞吐与数值稳定性的再平衡**。BF16 用与 FP32 相同的指数范围换 7 位尾数，成为训练默认；Hopper（2022）引入 FP8 E4M3/E5M2，FP8 稠密峰值约为 FP16 的 2 倍（[Hopper 架构博客](source:hopper-blog)，工程博客，2022），但需要缩放与 FP32 累加核对；Blackwell（2024–2026）增加 FP6/FP4、MX/NVFP4 块缩放与微张量缩放（[Blackwell 架构页](source:blackwell-blog)，2026）。

这条线与 [GPU 架构与性能模型](topic:sys.hw.gpu)、[GPU 编程与算子](topic:sys.hw.kernels) 及 [大模型训练系统](branch:sys.train) 共同推进；推理侧量化归 [量化与压缩](topic:sys.inf.quant)。完整脉络见 [AI 计算系统演进主线](story:sys.hw)。

## 先修、关联与岗位路线

硬先修是 [GPU 架构与性能模型](topic:sys.hw.gpu)（特别是 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 与存储层次）；[Transformer 与注意力](topic:core.arch.attention) 和 [神经网络与反向传播](topic:fnd.dl.neural) 基础有助于理解误差传播。

| 关联主题 | 分工 |
| --- | --- |
| [GPU 架构与性能模型](topic:sys.hw.gpu) | 先修：Tensor Core 指令、吞吐口径、累加与存储；本模块把精度纳入性能模型 |
| [GPU 编程与算子](topic:sys.hw.kernels) | 下游：FP8/FP4 GEMM、缩放融合、Hadamard 与 attention 内核实现 |
| [显存管理与重计算](topic:sys.train.memory) | 下游：混合精度状态、检查点与显存峰值；本模块给精度与字节模型 |
| [量化与压缩](topic:sys.inf.quant) | 并行/边界：PTQ、GPTQ/AWQ/SmoothQuant、KV 量化；本模块只做格式与训练数值 |

岗位路线：本主题是 **AI Infra 工程师**（算子、训练框架与低精度系统）和 **推理优化工程师**（量化、显存与推理精度）的核心知识；阶段与掌握标准由 [AI Infra 岗位路径](path:ai-infra) 与 [推理优化岗位路径](path:inference) 关联。若目标是推理，读完本模块后应进入 [量化与压缩](topic:sys.inf.quant) 的 PTQ 与 KV 量化单元，而不是把本模块当作推理优化全集。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按单元 1→2→3→4 阅读：先用表与公式手算 E4M3/E5M2/E2M1 的边界和 MXFP4 的每元素位数，再复算 7B 模型的 BF16/FP8 状态字节，接着推导一次 GEMM 与 attention 的误差传播，最后用有效参数量与 Amdahl 估算一次成本。每遇到“FP8/FP4”字样，先问格式、块大小、缩放类型、累加与硬件五个问题。

**路线 B（已有 GPU/训练经验）。** 从单元 2 的配方与回退切入，遇到格式或 PTX 细节回单元 1，遇到 loss 平稳但长尾退化回单元 3，遇到“到底省多少”回单元 4；同时对照 [量化与压缩](topic:sys.inf.quant) 区分训练与推理的精度问题。

**路线 C（研究/系统审计）。** 精读单元 3–4，选一篇 2024+ 工作核对模型、硬件、格式、块大小、基线、评测精度与失败案例，把“更快/更省”拆成算力、字节、通信、能耗与质量。

可观察成果：① 写出格式边界并判断原生支持；② 设计 FP8/FP4 配方并手算字节；③ 推导误差并写出验证契约；④ 用有效参数量与成本模型比较 BF16/FP8/FP4。

## 研究前沿与开放问题

前沿集中在“更低精度 + 更小块 + 更强验证”：精度感知缩放律（[Scaling Laws for Precision](source:precision-scaling-2024)，预印本，2024）与 DeepSeek-V3 的 671B FP8 工程证据（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，2024）回答“值不值得、如何落地”；Quartet、Hopper MXFP4 MoE、ResRound 与 HiFloat4 等 2025–2026 预印本推进原生 FP4、FP8 计算 + FP4 存储/通信与 RL 对齐；罕见事实研究指出 loss 会漏掉 FP4 对稀有知识习得的影响（[What the Loss Curve Misses](source:fp4-rare-facts-2026)，预印本，2026）；PTX ISA 9.5 与 Blackwell 微张量缩放定义硬件边界（[PTX ISA](source:ptx-isa)，官方文档，2026）。

开放问题：MXFP4、NVFP4 与自定义格式是否收敛；块大小与缩放类型的最优组合；原生 FP4 在长训练与长尾/RL 上的上限；浮点格式如何进入缩放律；随机舍入与跨硬件复现标准；如何用最小评测集验证“真的安全”。现有结论多依赖特定模型、GPU 与内核版本。

## 单元阅读顺序与检查方式

1. [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)（order 1）——复算边界与每元素位数，按 PTX 判断原生支持。
2. [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)（order 2）——解释缩放粒度、状态精度与 DeepSeek-V3/FP8-LM 差异，手算 7B 字节预算。
3. [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)（order 3）——推导误差，解释 Hadamard、随机舍入与长尾评测，写出验证契约。
4. [精度感知缩放律与成本权衡](unit:sys.hw.precision.scaling)（order 4）——写出有效参数量与临界数据量，核算吞吐/显存/通信/能耗。

完成标准是能独立完成各单元自测与手算例，并回答：FP4 训练的收益来自算力还是存储/通信？loss 平稳但事实召回下降时先查什么？BF16 换 FP8 后为什么可能只快 1.3 倍？回答不了时回到对应单元。
