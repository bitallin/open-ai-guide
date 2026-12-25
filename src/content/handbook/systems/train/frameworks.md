---
uid: sys.train.frameworks
kind: topic
title: "训练框架"
description: "把 Megatron-Core、DeepSpeed/ZeRO、FSDP2/DTensor、JAX/GSPMD 与 TorchTitan 的配置映射到并行切分、显存分片、通信与检查点，并给出按模型、集群与团队选型及诊断的方法。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一 70B 模型、512 卡换框架或调配置，步时间可能差近一倍：TP 跨出 NVLink 会让每层 AllReduce 走 IB，FSDP 的 `dp_shard` 跨节点会让参数 AllGather 按微批走慢链路。并行、显存与通信原理见 [并行策略](topic:sys.train.parallel)、[显存管理与重计算](topic:sys.train.memory)、[集合通信与重叠](topic:sys.train.communication)；本模块回答这些原理如何落到配置、进程组、参数分片与检查点，以及如何在吞吐、易用性、可调试性与可移植性之间取舍。学完应能：① 把框架配置映射到并行维、显存分片与通信原语；② 手算每卡显存、每步通信与气泡；③ 按模型、硬件、团队与检查点需求选型；④ 诊断 OOM、通信暴露、重编译与恢复问题。

## 知识树：五个单元的分工

五个单元按“手工组合 → 配置化分片 → 原生分片 → 编译式 SPMD → 4D 组合”展开；前四者覆盖四条路线，第五单元做 4D 组合对照。

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [Megatron-LM / Megatron-Core](unit:sys.train.frameworks.megatron) | TP/SP/PP、1F1B/interleaved 流水线、分布式优化器、进程组与 4D 配置 | 不展开 FSDP2/DTensor、DCP 与通用原理 |
| 2 | [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed) | ZeRO 1/2/3 显存/通信、Offload/Infinity、stage 3 AllGather 与分桶、MoE/Ulysses/Chat | 不展开 FSDP 实现与 MoE 路由/CP 算法 |
| 3 | [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp) | FSDP1 分片策略、FSDP2 per-parameter DTensor、AMP/重计算、DCP | 不展开 4D 组合与 TorchTitan；不重讲 ZeRO stage/offload |
| 4 | [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax) | jit/shard_map、GSPMD 分片传播、XLA 编译、静态形状与 Pathways | 不展开 PyTorch 4D；不深讲 HLO pass |
| 5 | [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan) | FSDP2/DTensor 与 TP/PP/CP/HSDP 的 mesh/placement/通信组、配置、手工 vs 编译式 | 不重讲 1–4 单元基础；聚焦组合与选型 |

<figure class="theory-figure">
<svg viewBox="0 0 700 112" role="img" aria-labelledby="fw-map-title fw-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="fw-map-title">训练框架五个单元</title>
<desc id="fw-map-desc">五个单元：Megatron 手工并行、DeepSpeed ZeRO、FSDP 原生分片、JAX 编译式 SPMD、TorchTitan 4D 组合；共享并行、显存、通信与检查点底座。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="14" width="128" height="40" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="18" y="39">1 Megatron</text>
<rect x="146" y="14" width="128" height="40" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="156" y="39">2 DeepSpeed</text>
<rect x="284" y="14" width="128" height="40" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="294" y="39">3 FSDP/FSDP2</text>
<rect x="422" y="14" width="128" height="40" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/><text x="432" y="39">4 JAX/GSPMD</text>
<rect x="560" y="14" width="132" height="40" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="570" y="39">5 TorchTitan</text>
<text x="12" y="82" font-size="11" fill="#586779">共享底座：并行切分与通信 · 显存与重计算 · 检查点与可复现性</text>
</g>
</svg>
<figcaption>图 1：五个单元覆盖手工并行、配置化 ZeRO、原生分片、编译式 SPMD 与 4D 组合五条框架路线。</figcaption>
</figure>

## 在技术演进主线中的位置

早期数据并行以 Horovod/AllReduce 为基线；Megatron-LM 在 2019 年用 TP 切层内矩阵（[Megatron-LM](source:megatron-lm)，预印本，2019），ZeRO 把优化器状态、梯度与参数逐级分片（[ZeRO](source:zero)，同行评议，SC 2020）。随后 Megatron-SC 系统化 3D 并行与 1F1B（[Megatron-SC](source:megatron-scale)，同行评议，SC 2021），FSDP 把分片包装进原生 autograd/AMP（[PyTorch FSDP](source:fsdp)，同行评议，VLDB 2023），JAX 走 GSPMD/Pathways 的编译与调度路线（[GSPMD](source:gspmd)，预印本，2021；[Pathways](source:pathways)，同行评议，MLSys 2022）。2024 年后，FSDP2 的 per-parameter DTensor 与 TorchTitan 组合 4D（[TorchTitan](source:torchtitan-2024)，预印本，2024；[FSDP2 教程](source:fsdp2-tutorial)，官方教程，2025）。见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修：[并行策略](topic:sys.train.parallel)、[显存管理与重计算](topic:sys.train.memory)、[集合通信与重叠](topic:sys.train.communication)；需能写并行维切分/通信量、16 字节/参数与集合通信每卡字节。关联：[计算图与编译器](topic:sys.hw.compilers) 讲 XLA/`torch.compile`；[集群调度、容错与检查点](topic:sys.train.cluster) 讲调度/故障/检查点；[混合专家训练系统](topic:sys.train.moe) 与 [长上下文训练系统](topic:sys.train.longctx) 展开 EP/CP；[低精度数值格式与训练数值](topic:sys.hw.precision) 讲 FP8/FP4。岗位：预训练工程师与 AI Infra 工程师核心，强化学习/数据岗位进阶，见 [预训练岗位](path:pretraining)、[AI Infra 岗位](path:ai-infra)、[强化学习岗位](path:rl)、[数据岗位](path:data)；方向入口 [大模型训练系统](branch:sys.train)。

## 学习路线与学习成果

路线 A：按 1→2→3→4→5 阅读，每单元手算一次（TP/SP、ZeRO 三级、FSDP HSDP、JAX 2D mesh、TorchTitan 4D）。路线 B（PyTorch 背景）：3→5，遇 TP/PP 回 1，遇 ZeRO/offload 回 2，最后读 4。路线 C（系统/编译器背景）：先 4 与 [计算图与编译器](topic:sys.hw.compilers)，再 1、5，并用 [集合通信与重叠](topic:sys.train.communication)、[集群容错](topic:sys.train.cluster) 补通信/可靠性。成果：能映射配置到并行/显存/通信；能手算 13B/70B 的状态、激活、TP 与 FSDP/ZeRO 通信、气泡与 offload；能按模型、集群与团队选型并诊断 OOM、通信暴露、重编译、mesh 错配与恢复。

## 研究前沿与开放问题

三条线：① PyTorch 原生 4D——FSDP2 per-parameter DTensor 与 TorchTitan 组合 FSDP2/TP/PP/CP、Float8、选择性重计算、DCP、`torch.compile`（[TorchTitan](source:torchtitan-2024)，预印本，2024；[FSDP2 教程](source:fsdp2-tutorial)，官方教程，2025）。② 手工 4D vs 编译式自动分片——Megatron-Core（[Megatron-LM 仓库](source:megatron-lm-repo)，开源项目，2025）、GSPMD、Alpa、Pathways 各有取舍，生产常混合。③ 工业规模与低精度——[Llama 3](source:llama3-2024)（技术报告，2024）、[DeepSeek-V3](source:deepseek-v3-2024)（技术报告，2024）的配置/数字绑定硬件；[广义张量并行](source:generalized-tp-2026)（预印本，2026）仍待复现。开放问题：自动并行/mesh/微批联合优化；手工、DTensor 与编译式的统一抽象；多维度通信全局调度；跨并行度检查点与可复现性。

## 单元阅读顺序与检查方式

1. [Megatron-LM / Megatron-Core](unit:sys.train.frameworks.megatron)（order 1）——TP/SP/PP、1F1B 气泡、分布式优化器与 70B 手算。
2. [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed)（order 2）——ZeRO 三级、stage 3 AllGather、offload。
3. [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp)（order 3）——FSDP1/2、HSDP、DCP、13B/70B 账本。
4. [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax)（order 4）——jit/shard_map/GSPMD、编译摊销、Pathways。
5. [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan)（order 5）——4D mesh/placement/通信组、配置、手工 vs 编译式。

检查：先做单元自测，再独立复算手算；对任一配置能答“切什么、通信组是谁、哪条通信暴露、峰值显存在哪”。先确认硬件/精度/配置，再看 profiler 与 NCCL；引用 2024+ 工作标注证据类型与版本。
