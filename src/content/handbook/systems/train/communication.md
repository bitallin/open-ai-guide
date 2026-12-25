---
uid: sys.train.communication
kind: topic
title: "集合通信与重叠"
description: "把分布式训练的同步拆成字节账本、重叠调度、通信域与拓扑、压缩与传输五层：回答搬多少、怎么隐藏、谁和谁通信、如何压小、怎样送达，并给出按拓扑与硬件选择方案的判断框架。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

分布式训练的性能往往由“算完以后多久能同步完”决定。70B 模型的 BF16 梯度是 140 GB；64 卡上 DDP 每卡每步同步约 275.6 GB，FSDP 约 413.4 GB；若全走单向 50 GB/s 的 400 Gb/s 网络且完全暴露，仅同步就需 5.51 s 与 8.27 s。真实训练靠 NVLink、层级算法、重叠与压缩隐藏一部分，但**手段互相制约**：压缩增加计算，重叠争用 SM 与带宽，拓扑决定跨机字节。本模块把集合通信拆成五层，覆盖字节账、暴露时间、放置与传输方案。

学完本模块，你应能：

1. 推导 Ring/Tree/递归/all-to-all 的每卡通信量、步数与 $\alpha$-$\beta$ 时间，换算 ZeRO/FSDP 同步量；
2. 用分桶递推、隐藏比例与气泡公式估算重叠收益，识别 SM/HBM 争用与慢卡同步等失效条件；
3. 写出配置的通信域与 rank 映射，解释拓扑探测、通道、rail 对齐与作业放置如何影响尾延迟；
4. 区分 BF16 默认口径与额外压缩，评估量化/误差反馈、ZeRO++、4-bit TP 与 EP 激活压缩；
5. 解释 P2P/SHM/NET、`NCCL_ALGO`/`NCCL_PROTO`、NVLS/SHARP 条件、GPUDirect、NVSHMEM 与持久内核的取舍。

本模块不替代 [并行策略](topic:sys.train.parallel) 与 [AI 计算与硬件基础](topic:sys.hw.accelerators)：只处理“切完之后如何同步”；岗位路径见 [大模型训练系统](branch:sys.train)。

## 知识树：五个单元的分工

五个单元按“字节 → 隐藏 → 谁和谁 → 压小 → 送达”排列，既能顺序学习，也能在排查时按层定位：

| 顺序 | 知识单元 | 核心产出 | 边界 |
| --- | --- | --- | --- |
| 1 | [AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives) | Ring/Tree/递归步数与每卡字节、$\alpha$-$\beta$ 模型、ZeRO/FSDP 的 $2M$/$3M$、All-to-All 对分下界 | 不讲重叠、拓扑与传输 |
| 2 | [计算-通信重叠](unit:sys.train.communication.overlap) | 分桶递推、隐藏比例、$s_{\max}$、1F1B 气泡、TP 延迟、DualPipe | 不重复字节与 all-to-all |
| 3 | [通信域与拓扑感知调度](unit:sys.train.communication.topology) | 通信域、rank 映射、慢边与 rail 失衡、NCCL_TOPO_FILE、放置与尾延迟 | 讲谁和谁、放在哪；不展开协议开关 |
| 4 | [通信压缩与低精度同步](unit:sys.train.communication.compression) | BF16 口径、量化/EF、ZeRO++ qwZ/hpZ/qgZ、4-bit TP、EP 激活压缩 | 只讨论减少字节 |
| 5 | [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport) | P2P/SHM/NET、IB/RoCE、GPUDirect、NCCL_ALGO/PROTO、NVLS/SHARP、NVSHMEM | 讲如何送达；不重复通信域与压缩 |

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="comm-map-title comm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="comm-map-title">集合通信与重叠五个单元的分工</title>
<desc id="comm-map-desc">五个单元依次是字节账本、重叠、拓扑、压缩与传输层，共同决定一步训练时间。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="16" width="128" height="58" fill="#eef6f4" stroke="#057465"/>
<text x="18" y="40">1 字节账本</text><text x="18" y="58">Ring · all-to-all</text>
<rect x="150" y="16" width="128" height="58" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="160" y="40">2 重叠</text><text x="160" y="58">分桶 · 1F1B · 争用</text>
<rect x="292" y="16" width="128" height="58" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="302" y="40">3 拓扑</text><text x="302" y="58">rank · rail · 慢卡</text>
<rect x="434" y="16" width="128" height="58" fill="#fff7ea" stroke="#b57b22"/>
<text x="444" y="40">4 压缩</text><text x="444" y="58">量化 · EF · ZeRO++</text>
<rect x="576" y="16" width="136" height="58" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="586" y="40">5 传输层</text><text x="586" y="58">P2P · IB/RoCE · NVSHMEM</text>
</g>
<g stroke="#586779" stroke-width="2" fill="none">
<path d="M136 45 H150"/><path d="M278 45 H292"/><path d="M420 45 H434"/><path d="M562 45 H576"/>
</g>
</svg>
<figcaption>图 1：五个单元分别回答搬多少、怎么隐藏、谁和谁通信、能否更小与如何送达，并共同决定一步训练的实际时间。</figcaption>
</figure>

## 演进位置：从 Ring-AllReduce 到网内集合与设备侧通信

Horovod 把 Ring-AllReduce 工程化（[Horovod](source:horovod)，预印本，2018）；Megatron-SC 系统化 TP/PP/DP 组合、气泡与通信开销（[Megatron-LM 大规模训练](source:megatron-scale)，同行评议，SC 2021）；ZeRO/ZeRO++ 把分片、层级分片与量化通信推向万亿参数（[ZeRO](source:zero)，同行评议，SC 2020；[ZeRO++](source:zero-pp)，预印本，2023）。2024 年起万卡集群把拓扑、拥塞与慢卡推到台前：Llama 3 的 24K H100 RoCE 集群用 400 Gb/s、三层 Clos、每对 GPU 多流与 E-ECMP（[Llama 3 技术报告](source:llama3-2024)，技术报告，2024）；MegaScale 在 12,288 GPU 上报告 multi-rail、慢节点与 55.2% MFU（[MegaScale](source:megascale)，同行评议，NSDI 2025）。2025 年的 [DeepEP](source:deepep-repo) 与 [DualPipe](source:dualpipe-repo)（开源项目）把 all-to-all 与双向流水线重叠做成可用库；2026 年的 [FSDP 通信终局](source:fsdp-comm-2026)（预印本）、[KOSMOS](source:kosmos-2026)（预印本）与 4-bit TP/EP 激活压缩继续压缩通信。完整脉络见 [大模型训练系统演进主线](story:sys.train)。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→5 阅读，手算例：Ring 8 卡、DDP 96.9%、1024 卡 rank 映射、413.4 GB、302 kB 交叉点。**路线 B（排查导向）**：按 [通信域与拓扑感知调度](unit:sys.train.communication.topology) 查放置与慢卡，按 [计算-通信重叠](unit:sys.train.communication.overlap) 看暴露时间，按 [AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives) 核字节，最后在 [通信压缩与低精度同步](unit:sys.train.communication.compression) 与 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport) 中选手段。

学完应能写出每卡字节、暴露时间与瓶颈，诊断步时间抖动并做定量取舍。

## 研究前沿与开放问题

前沿集中在四条线：**网内集合与超节点**——NVLS/NVSwitch SHARP、InfiniBand SHARP 与 NVL72 把归约放进交换层，需硬件/插件/版本条件与低精度验证；**设备侧通信与持久内核**——NVSHMEM、DeepEP、KOSMOS 让 GPU 自己发起和调度通信，减少主机 launch 与 SM 占用；**布局感知与卸载**——[FSDP 通信终局](source:fsdp-comm-2026)（预印本，2026）把 AllGather 放到 Copy Engine、RDMA 与 NVSwitch；**压缩与低精度**——ZeRO++ 的层级分片/量化演化到 4-bit TP 与 EP 激活压缩，误差与时间到收敛仍需验证。

开放问题：① 万卡异构/多租户集群中，通信域、rank 映射与调度能否自动生成；② 压缩、重叠与层级分片如何联合优化，避免压缩节省被量化开销抵消；③ 网内归约（SHARP/NVLS）对 FP16/FP8 的舍入一致性；④ 设备侧通信的同步/栅栏语义、死锁与故障恢复。

## 单元阅读顺序与检查方式

按 1→2→3→4→5 阅读：用 [AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives) 建立字节账本，用 [计算-通信重叠](unit:sys.train.communication.overlap) 判断暴露与争用，用 [通信域与拓扑感知调度](unit:sys.train.communication.topology) 检查放置与尾延迟，用 [通信压缩与低精度同步](unit:sys.train.communication.compression) 评估减少字节的收益与风险，最后用 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport) 落到算法/协议参数、网内归约与设备侧通信。

**检查方式**：① 复算手算例（37.72 ms、96.9%、413.4 GB、302 kB 等）；② 给定“70B、64 张 80 GB GPU、8 节点 × 8 卡、BF16、400 Gb/s”，写并行度、rank 映射、每卡字节与两条优化路径；③ 对“BF16 已经是压缩”“异步就一定隐藏”“NVLS/SHARP 自动生效”给出反例。先修与关联主题见 [并行训练](topic:sys.train.parallel)、[训练框架](topic:sys.train.frameworks)、[作业调度与拓扑放置](unit:sys.train.cluster.scheduling) 与 [分布式推理系统](topic:sys.inf.distributed)。
