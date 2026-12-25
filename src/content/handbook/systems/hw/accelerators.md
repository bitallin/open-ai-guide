---
uid: sys.hw.accelerators
kind: topic
title: 专用加速器与互联
description: 从 TPU 脉动阵列与专用加速器谱系出发，延伸到 NVLink/NVSwitch、InfiniBand/RoCE/RDMA、UEC/CXL 与集群拓扑，建立“单芯片数据通路—scale-up 域—scale-out 网络—并行放置”的完整互联认知。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

大模型的训练与推理早已不是单芯片问题。一个 405B 模型的单层激活就占上百 MB，张量并行每层都要同步；把这一层通信放到机间 400 Gb/s 网络上，时间会从亚毫秒级涨到数毫秒。专用加速器还要回答另一个问题：如果 GPU 已经可编程，Google 为什么在 2015 年就部署了没有缓存、没有乱序执行的 TPU，而且在推理上快 15–30 倍？两个问题指向同一件事——**硬件的数据通路与互联方式，决定了算力能否兑现为有效吞吐**。

本模块沿“单芯片数据流 → 节点内 GPU 全互联 → 多机 RDMA 与无损网络 → 万卡集群拓扑与并行放置”组织四个单元：解释 TPU 与 GPU 的取舍，说清 NVLink/NVSwitch 与 InfiniBand/RoCE 的分工，读懂 Llama 3 与 MegaScale 的网络设计，并判断并行策略应如何落到物理拓扑上。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu) | 脉动阵列、UB、bf16、OCS 与 SparseCore 如何工作？ | TPUv4–v7 与 Trainium/LPU/wafer-scale/SN40L |
| 2 | [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink) | 900 GB/s 如何分解？NVSwitch 与 NVL72 改变什么？ | 3–6 代规格与 AllReduce 手算、NCCL 通道 |
| 3 | [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma) | QP 单边读写、GPUDirect 与 PFC/ECN 如何工作？ | RDMA 语义、PCIe 瓶颈、UEC/CXL、GDR 与 GDS |
| 4 | [集群拓扑与通信域](unit:sys.hw.accelerators.topology) | 三层 Clos、pod 与 1:7 超额订阅如何核算？ | Llama 3 与 MegaScale 拓扑、TP/DP/PP/EP 放置 |

<figure class="theory-figure">
<svg viewBox="0 0 760 100" role="img" aria-labelledby="am-t am-d" xmlns="http://www.w3.org/2000/svg">
<title id="am-t">四个互联层次单元</title>
<desc id="am-d">四单元按单芯片、节点/机架、节点间网络、集群拓扑排列。</desc>
<rect x="10" y="20" width="168" height="44" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="22" y="47" font-size="13">1 脉动阵列</text>
<rect x="200" y="20" width="168" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="212" y="47" font-size="13">2 NVLink/Switch</text>
<rect x="390" y="20" width="168" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="402" y="47" font-size="13">3 IB/RoCE/RDMA</text>
<rect x="580" y="20" width="170" height="44" rx="6" fill="#fff7ea" stroke="#b57b22"/>
<text x="592" y="47" font-size="13">4 拓扑与通信域</text>
<path d="M178 42 H198 M368 42 H388 M558 42 H578" stroke="#586779" stroke-width="1.6"/>
</svg>
<figcaption>

图 1：四个单元按“单芯片—节点/机架—节点间网络—集群拓扑”组织。

</figcaption>
</figure>

## 技术演进：从脉动阵列到机架级互联

**单芯片专用化（2015–2023）。** TPUv1 用 256×256 脉动阵列、28 MiB 软件管理片上存储与确定性执行，推理比同期 GPU/CPU 快 15–30 倍（[Jouppi et al., 2017](source:tpu-original)，同行评议）；TPUv2 起用 bfloat16 训练，TPUv4 加入 OCS 与 SparseCore（[Jouppi et al., 2023](source:tpu-v4)，同行评议）。

**scale-up 与 scale-out（2016–2026）。** NVLink 从 A100 的 600 GB/s 到 H100 的 900、Blackwell 的 1,800（NVL72 聚合 130 TB/s）与 Vera Rubin 的 3,000（preliminary）；NVL72 把单域扩到 72 卡。专用路线分化到 Ironwood（192 GB HBM、7.37 TB/s，[Google Ironwood](source:ironwood-blog)）与 Trainium3（144 GB HBM3e、4.9 TB/s、MXFP8，[AWS Trainium 页面](source:trainium-page)）。机间网络从 InfiniBand 的信用流控/SHARP 到 RoCEv2 的 PFC/ECN；Llama 3 在 24K H100 上以 400 Gb/s RoCE 建三层 Clos（pod 内无超额订阅、聚合层 1:7），405B 用 16K 卡（[Llama 3 技术报告](source:llama3-2024)）；MegaScale 以 multi-rail 与 Swift+DCQCN 在 12,288 GPU 达 55.2% MFU（[Jiang et al., 2024](source:megascale)，NSDI 2025 同行评议）；UEC 1.0/1.1 探索开放以太网（[UEC 官网](source:uec-spec)）。

## 先修、跨领域关联与岗位路线

硬先修是 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [计算机网络](topic:fnd.eng.networks)；[张量并行（TP）](unit:sys.train.parallel.tp) 与 [数据并行（DP/FSDP）](unit:sys.train.parallel.dp) 提供通信模式，[XLA 与静态编译](unit:sys.hw.compilers.xla) 帮助理解 TPU 约束。

下游分工：[集合通信与重叠](topic:sys.train.communication) 讲 NCCL 与算法，[分布式推理与分离部署](topic:sys.inf.distributed) 讲 KV 传输与推理并行，[存储层次与数据供给](topic:sys.hw.storage) 讲 GPUDirect Storage/CXL，[性能剖析、基准与能耗](topic:sys.hw.measure) 讲 MFU 归因。本主题是 AI Infra 与推理优化岗位的先修与核心知识；阶段由 [AI Infra 岗位路径](path:ai-infra) 与 [推理优化岗位路径](path:inference) 关联。

## 学习路线与学习成果

**路线 A（系统入门）。** 按 1→2→3→4 阅读：算 92 TOPS 与 bf16 ulp；算 NVLink 4 每方向带宽与 8 卡 AllReduce；算 400 Gb/s 的 1 GiB 传输与 PCIe 瓶颈；算 Llama 3 pod 的 153.6 TB/s 与 1:7 跨界减速。

**路线 B（已有 GPU 经验）。** 从瓶颈切入：NCCL busbw 低时先判断 NVLink 拓扑、通道数还是跨 pod 超额订阅；跨节点延迟高时再查 RDMA/GPUDirect 与 PFC/ECN；最后检查 TP/CP/PP/DP/EP 的放置。

**路线 C（研究/审计）。** 精读 TPUv4、Llama 3 与 MegaScale，核对前提、口径与 benchmark。

学习成果：① **专用加速器比较**——说明 TPU 脉动阵列、统一缓冲与 SparseCore 的数据通路，比较其与 GPU 在编程模型、精度、编译与生态上的取舍；② **互联与拓扑分析**——区分 NVLink/NVSwitch、InfiniBand/RDMA 与 RoCE 的带宽、延迟与协议，计算节点内/间通信量对并行放置的约束；③ **集群通信域设计**——解释 rail-optimized 与 multi-rail 如何匹配 TP/DP/PP/EP，并指出超额订阅与拥塞风险。

## 研究前沿与开放问题

**scale-up 域**：Blackwell NVL72 以 130 TB/s 聚合带宽连成 72 GPU 单域，并称 NVLink 可扩到 576 GPU（[NVIDIA Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）；NVLink 6 给出 3,000 GB/s/GPU、216 TB/s（preliminary）。**scale-out 路线**：Llama 3 的 24K RoCE 用 16 条流/E-ECMP、deep-buffer spine 与拓扑感知调度，在没有传统 DCQCN 时运行（[Llama 3 技术报告](source:llama3-2024)）；MegaScale 改用 Swift+DCQCN 混合拥塞控制（[Jiang et al., 2024](source:megascale)）；UEC 1.0/1.1 用开放以太网全栈回应多路径与尾延迟（[UEC 官网](source:uec-spec)，开放标准，2025）。**加速器分化**：Ironwood 以 192 GB HBM、7.37 TB/s 面向推理（[Google Ironwood](source:ironwood-blog)）；Trainium3/4 走向 MXFP8/MXFP4（[AWS Trainium 页面](source:trainium-page)）；SN40L 用三层存储与组合专家（[Prabhakar et al., 2024](source:sambanova-sn40l-2024)）；综述以内存墙视角比较这些路线（[Patel & Singh, 2026](source:ai-hw-survey-2026)，预印本）。

开放问题：① MoE 与长上下文下 scale-up 与 scale-out 的带宽预算如何分配？② 1:7 超额订阅是否适合 all-to-all 占比更高的模型？③ PFC/ECN/深缓冲与 UEC 多路径路线孰更可扩展？④ OCS 光重配能否推广到 GPU 集群？⑤ 专用加速器与 GPU 的 TCO 与生态边界何在？现有证据多来自厂商配置或单家生产报告，缺少跨厂商、固定精度的公开对比。

## 单元阅读顺序与检查方式

1. [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu)（order 1）——92 TOPS 与 bf16 ulp、权重驻留数据流、3D 环面与 OCS/SparseCore。
2. [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)（order 2）——3/4/5/6 代带宽分解、8 卡 TP AllReduce、NVL72 聚合。
3. [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)（order 3）——RDMA 单边写与 GDR 路径、400G/BDP/PCIe 瓶颈、GDR 与 GDS 区分。
4. [集群拓扑与通信域](unit:sys.hw.accelerators.topology)（order 4）——Llama 3 三层 Clos 与 1:7 聚合、405B 的 DP 通信、TP/CP/PP/DP/EP 放置。

检查：① 自测与手算独立完成；② 规格先问“双向/单向、每 GPU/聚合、是否 preliminary”；③ 给定模型与并行配置估算 TP/DP 通信量并判断放置层级；④ 用 Llama 3 或 MegaScale 的设计说明“为什么不是另一个”；⑤ 举出三个反例：24K 集群≠24K 卡作业、1:7≠全网限速、NVLink≠通用 InfiniBand。
