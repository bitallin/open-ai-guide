---
uid: sys.hw.storage.hierarchy
kind: unit
title: "存储层次与带宽/容量权衡"
description: "从寄存器、HBM、CPU DRAM、NVMe 到对象存储，量化容量—带宽—延迟与 offload 收益，推导 PCIe、NVMe 与 CXL 成为新瓶颈的条件。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

训练一个 70B 参数的稠密模型，若权重、梯度和 Adam 状态都按混合精度常规口径保存，每参数约 16 字节，总状态约 $1.12$ TB；而 8 张 H100 的 HBM 合计只有 $640$ GB。容量差距迫使系统把一部分状态放到 CPU DRAM 或 NVMe，用“低层大容量”换“高层小容量”。但这一交换并不免费：H100 的 HBM 标称带宽为 3.35 TB/s，PCIe 5.0 x16 单向仅约 63 GB/s，相差约 53 倍；单块 NVMe 顺序读约 7 GB/s，相差约 480 倍。若搬运不能与计算重叠，GPU 会从“算不动”变成“等数据”。

[AI and Memory Wall](source:ai-memory-wall)（2024，同行评议，IEEE Micro）用多代硬件统计指出：峰值算力约每两年增长 3.0 倍，而 DRAM 带宽约增长 1.6 倍、互连带宽约增长 1.4 倍，带宽与算力的剪刀差使越来越多负载落在访存受限一侧。本单元回答一个工程问题：在给定模型、集群与链路条件下，哪些状态应放在 HBM，哪些应下沉到 DRAM、NVMe 或对象存储；下沉后靠什么条件才能不被 PCIe 或 NVMe 反噬。

学完本单元，你应能：

1. 画出从寄存器、HBM、CPU DRAM、PCIe、NVMe、并行文件系统到对象存储的层次表，说清容量、带宽、延迟的量级与口径（GB 与 GiB、单向与双向、标称与可达）。
2. 写出并复算训练状态字节数、HBM 容量缺口，以及 HBM 与 PCIe、NVMe 的带宽比。
3. 推导 offload 的“计算—搬运重叠”条件，得到按步 token 数与按微批 token 数两种 batch 阈值，并解释两者为何差一个量级。
4. 说明 ZeRO-Infinity 一类层级显存系统把优化器状态、参数与梯度放在哪一层、靠什么预取，以及 CXL、GPUDirect Storage 与统一内存分别扩展了哪一段。
5. 完成 70B 模型的手算：状态大小、PCIe/NVMe 优化器流量、步时间与阈值，并识别峰值带宽、容量、单位与“CXL 等于 HBM”等常见误区。

## 先修、直觉与边界

先修是 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)：需要知道 GPU 内各级存储的容量、带宽、延迟与作用域；也需要 [操作系统](topic:fnd.eng.os) 的页缓存、虚拟内存、DMA 与文件系统概念，才能理解 CPU DRAM 与 NVMe 为什么有“页”和“块”的粒度。

把整套存储想成一个分级仓库：**寄存器与共享内存是工位和工具台**，离计算最近、容量最小；**HBM 是车间仓库**，带宽极高但只能放几十到几百 GB；**CPU DRAM 是园区仓库**，容量可达 TB 级，但通往车间的路（PCIe）只有 HBM 带宽的几十分之一；**NVMe 是城外冷库**，容量数十 TB，路更窄、往返更慢；**对象存储是跨城物流**，容量近乎无限、持久性最好，但按请求计费且首字节延迟高。offload 的本质是：把不常住车间的东西放到园区或城外，并提前用卡车（DMA 引擎）把下一批料运到，别让工位停工。

直觉有三个边界。第一，**容量与带宽是两种约束**：HBM 放不下不代表放到 DRAM 就“够用”，DRAM 经 PCIe 供数的速度可能低于消费速度；反之，容量够也不代表带宽够。第二，**搬运能否被隐藏取决于计算时间**：同一份参数，大 batch 时每字节支撑的 FLOPs 多，搬运占比小；小 batch 时每字节支撑的 FLOPs 少，PCIe 立刻成为瓶颈。第三，**层次之间不是简单的替换关系**：CXL 内存、统一内存、GPUDirect Storage 改变的是路径或容量扩展方式，不会把低层带宽变成 HBM 带宽。

本单元只讨论层次结构、放置原则、容量与带宽条件；检查点的打包、暂存、原子提交与恢复模型在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)，数据加载管线、并行文件系统与分片流式读取在 [数据加载管线与预取](unit:sys.hw.storage.dataloading) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)，GPUDirect Storage 的 cuFile API、CXL 与 KV/权重分层细节在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。训练侧的优化器状态构成见 [混合精度与优化器状态](unit:sys.train.memory.mixed) 与 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)，数据和故障策略分别归 [数据预处理与加载系统](topic:sys.train.data) 与 [集群调度、容错与检查点](topic:sys.train.cluster)；本单元不重复这些内容。

## 定义、符号与假设

**定义（存储层次）。** 按与计算单元的远近、容量与带宽，把存储分为寄存器/共享内存、HBM、CPU DRAM、NVMe/SSD、并行或网络文件系统、对象存储等层级。每个层级有三个基本量：容量 $C$（Byte）、持续带宽 $B$（Byte/s）与访问延迟 $L$（s）。传输 $M$ 字节的简化时间为

$$
T \approx \frac{M}{B_{\text{sustained}}} + L,
$$

其中 $L$ 在大块流式传输中可被摊薄，在随机小块访问中主导。**注意口径**：厂商的 GB 是十进制 $10^9$ B，GiB 是 $2^{30}=1.0737\times10^9$ B；链路速率常用 bit/s，除以 8 才是 Byte/s；PCIe 与 NVLink 常同时给单向与双向数字，HBM 标称带宽通常是整卡读写合计的峰值。

**符号。** 记参数数为 $N$，每参数字节数为 $b_w$（权重）、$b_g$（梯度）、$b_o$（优化器状态）；链路持续带宽为 $B_{\text{link}}$，集群有效算力为 $P_{\text{eff}}$（FLOP/s），每步 token 数为 $B_t$（为避免与带宽符号混淆，下文也写作 $B_{\text{tok}}$）；算术强度 $I$ 的单位是 FLOP/Byte；计算时间与搬运时间为 $T_{\text{comp}}$、$T_{\text{io}}$。

**层次与规格假设。** 下表给出的是 2024–2026 年代际的典型量级，不是所有配置的保证值；厂商数字来自 [H200 产品页](source:h200-page)、[DGX B200 系统页](source:dgx-b200-page)、[GPUDirect Storage 文档](source:gpudirect-storage-docs) 与 [CXL 规范官网](source:cxl-consortium)，并为便于估算采用 H100 SXM 80 GB（3.35 TB/s、BF16 稠密 989.4 TFLOPS）作为参照（[Hopper Tuning Guide](source:hopper-tuning-guide)，2026，官方文档；[Hopper 微基准](source:hopper-bench-2024)，2024，预印本）。

| 层级 | 典型容量 | 带宽量级 | 延迟量级 | 管理与用途 |
| --- | --- | --- | --- | --- |
| 寄存器 / 共享内存 | 每 SM 约 256 KB / 228 KB | 每 SM 数百 GB/s（共享内存约 128 B/cycle，约 0.23 TB/s）；全 GPU 聚合约数十 TB/s | 1–30 周期 | 编译器或 kernel 显式管理，存热 tile |
| HBM | 40–80 GB（H100）；141 GB（H200）；约 180 GB（DGX B200 折算） | 2.0–3.35 TB/s（H100/A100）；4.8 TB/s（H200）；约 8 TB/s（B200） | 数百 ns 量级 | GPU 显存，放权重、梯度、激活、KV |
| CPU DRAM | 每节点数百 GB–TB | 每节点数百 GB/s（多通道 DDR5） | 约 80–150 ns，跨 NUMA 更高 | 放优化器状态、参数分片、页缓存、KV |
| PCIe 5.0 x16 | — | 约 63 GB/s 单向；约 126 GB/s 双向 | 约 µs 量级 | GPU–CPU/NIC/NVMe 的通用通路 |
| NVMe SSD | 每盘 1–8 TB | 单盘约 3.5–7 GB/s（PCIe 4.0）；约 7–14 GB/s（PCIe 5.0）；多盘聚合到数十 GB/s | 数十至数百 µs；随机 4K 受 IOPS 限制 | 本地暂存、检查点、冷 KV/权重 |
| CXL 内存 | 通过扩展卡/池化设备扩展至 TB 级 | 每链路数十 GB/s 量级 | 高于本地 DRAM，远低于 NVMe | 内存扩展与池化，容量层而非 HBM 替代 |
| 并行文件系统 | PB 级 | 聚合可达数百 GB/s–TB/s，受网络与元数据限制 | ms 级；元数据操作更慢 | 多节点共享数据集、模型与检查点 |
| 对象存储 | 近乎无限 | 高聚合吞吐，按对象/请求 | 首字节数十至数百 ms | 持久检查点、冷数据、数据湖 |

容量数字里最容易混淆的是：8×H100 的 80 GB 是厂商 GB，合计 $640$ GB 约为 $596$ GiB；70B 的 16 B/参数状态是 $1.12$ TB，约为 $1{,}043$ GiB。做容量规划时要么统一用十进制，要么统一用二进制，并始终写清“是否含梯度、优化器是否 FP32”。

## 推导：容量墙、带宽比与 offload 条件

### 1. 状态字节数与容量缺口

对 BF16 权重 + BF16 梯度 + FP32 Adam（一阶矩 $m$、二阶矩 $v$ 与 FP32 主权重各 4 字节）的常规混合精度训练，有

$$
S_{\text{state}} = N\,(b_w + b_g + b_o), \qquad b_o = 4 + 4 + 4 = 12,
$$

所以每参数 $2+2+12=16$ 字节；只算权重与优化器（不含梯度）则为 14 字节。70B 模型代入：

$$
S_{\text{state}} = 70\times10^9 \times 16 = 1.12\times10^{12}\ \text{B} = 1.12\ \text{TB} \approx 1{,}043\ \text{GiB}.
$$

8 张 H100 的 HBM 合计 $8\times80\times10^9 = 640$ GB $\approx 596$ GiB，缺口 $480$ GB；即使把全部状态平均切到 8 卡，每卡也要 $140$ GB，仍超过单卡 80 GB。若只把 840 GB 的优化器状态下沉，HBM 里留权重 140 GB + 梯度 140 GB = 280 GB，剩余约 360 GB 可放激活与通信缓冲，8 卡就能工作。这个简单的账解释了为什么“先把优化器状态卸载到 CPU/NVMe”是层级显存最直接的收益点。

### 2. HBM 与下层链路的带宽比

以 H100 SXM 为例，

$$
\frac{B_{\text{HBM}}}{B_{\text{PCIe}}} = \frac{3.35\times10^{12}}{63\times10^9} \approx 53,\qquad
\frac{B_{\text{HBM}}}{B_{\text{NVMe}}} = \frac{3.35\times10^{12}}{7\times10^9} \approx 479.
$$

即容量从 80 GB 扩到 TB 级，单链路带宽却下降约 1.7–2.7 个数量级。原因不在“接口没做好”，而是物理与协议代价：HBM 用多栈、宽总线、短距离并行接口；PCIe 是串行 lane，带事务层、数据链路层与流控；NVMe 还要经过控制器、闪存转换层（FTL）与队列调度。对 H200（4.8 TB/s）与 DGX B200（每卡约 8 TB/s），带宽比进一步扩大到约 76 倍与 127 倍（对 63 GB/s），容量墙的“相对代价”更高。

### 3. 优化器状态 offload 的重叠条件

设每步处理 $B_{\text{tok}}$ 个 token，稠密 Transformer 的每步计算量近似为 $6N B_{\text{tok}}$ FLOPs（前向 2、反向 4，忽略注意力二次项与重计算）。有效算力 $P_{\text{eff}} = \text{MFU}\times P_{\text{peak}}$，于是

$$
T_{\text{comp}} = \frac{6N B_{\text{tok}}}{P_{\text{eff}}}.
$$

优化器状态每步要读一次、写一次，每参数共 $2b_o = 24$ 字节，搬运时间

$$
T_{\text{io,opt}} = \frac{24N}{B_{\text{link}}}.
$$

若想把这段搬运完全藏在计算后面（理想双缓冲），需要 $T_{\text{io,opt}} \le T_{\text{comp}}$，即

$$
\frac{24N}{B_{\text{link}}} \le \frac{6N B_{\text{tok}}}{P_{\text{eff}}}
\quad\Longrightarrow\quad
B_{\text{tok}} \ge \frac{4P_{\text{eff}}}{B_{\text{link}}}.
$$

取 8×H100 的 BF16 稠密峰值 $8\times989.4=7{,}915$ TFLOPS、MFU 70%，则 $P_{\text{eff}}\approx 5.54\times10^{15}$ FLOP/s：

- PCIe 5.0 x16（63 GB/s）：$B_{\text{tok}}\ge 4\times5.54\times10^{15}/(63\times10^9)\approx 3.52\times10^5$ tokens；
- 4 块 NVMe 聚合（28 GB/s）：约 $7.92\times10^5$ tokens；
- 单块 NVMe（7 GB/s）：约 $3.17\times10^6$ tokens。

因此，如果每步有效 token 数在 100 万到 200 万量级，把优化器状态分片并放在 4 块 NVMe 或 PCIe 后，理论上可以与计算重叠；只有一块 NVMe 时，200 万 token 仍不够，必须提高 batch、增加盘数或减少每步搬运（如分片、低精度状态）。

### 4. 参数流式读取的重叠条件

如果连参数也要在每个微批（microbatch）前从 CPU/NVMe 搬到 HBM，情况更严。参数按 BF16 每参数 2 字节、每次搬运后在当前微批上做前向与反向，每参数每 token 仍是 6 FLOPs，于是

$$
I = \frac{6 B_{\text{tok}}}{b_w} = \frac{6B_{\text{tok}}}{2} = 3B_{\text{tok}}\ \text{FLOP/Byte},
\qquad
I^* = \frac{P_{\text{eff}}}{B_{\text{link}}}.
$$

令 $I\ge I^*$ 得

$$
B_{\text{tok}} \ge \frac{P_{\text{eff}}}{3B_{\text{link}}}.
$$

仍取 $P_{\text{eff}}\approx5.54\times10^{15}$ FLOP/s：PCIe 5.0 需要约 $2.93\times10^4$ tokens/微批，单块 NVMe 需要约 $2.64\times10^5$ tokens/微批。常见微批只有 4K–16K tokens，因此**参数每微批流式读取通常被 PCIe/NVMe 拖住**；而优化器状态每步只搬一次，阈值按整步 token 数计，通常宽裕得多。这就是“优先卸载优化器状态、把参数尽量留在 HBM 或做张量并行”的定量理由。

### 5. 重叠效率与 stall

若理想地把搬运与计算重叠，步时间为

$$
T_{\text{step}} = \max(T_{\text{comp}}, T_{\text{io}}),
\qquad
\eta_{\text{ovl}} = \min\!\left(1, \frac{T_{\text{comp}}}{T_{\text{io}}}\right),
$$

其中 $\eta_{\text{ovl}}$ 是搬运被完全隐藏的比例；不重叠、串行执行时 $T_{\text{step}} = T_{\text{comp}} + T_{\text{io}}$，stall 为 $T_{\text{io}}$。实际还要考虑：DMA 引擎并发数、HBM 与 PCIe 争用、NCCL 集合通信与 H2D/D2H 共用 PCIe、碎片化的小块传输带来的固定延迟。双缓冲需要的缓冲空间为 $2M_{\text{chunk}}$（当前块 + 预取块），块太大会挤占 HBM，块太小则每次传输的固定开销与延迟占比升高。

## 机制与算法：层级放置、预取与卸载

层级显存系统（以 ZeRO-Infinity 为代表）把状态切成 shard，按访问频率与生命周期放在 GPU、CPU、NVMe 三层；前向/反向按层推进，提前用异步 DMA 把下一层需要的分片搬到 GPU，同时在后台把反向产生的梯度/更新写回。其核心不是“空间换时间”，而是“用可预测的顺序访问换重叠机会”：层顺序已知，所以可以提前预取；优化器状态按参数分片，所以可以在多个 GPU 与多条 NVMe 上并行搬运。

```text
输入: 模型层序列 L1..Ln, 各层参数/梯度/优化器 shard 及大小,
      HBM 容量 C_hbm, CPU DRAM 与 NVMe 容量, 带宽 B_pcie/B_nvme,
      预取深度 d (层或 chunk 数)
1 按 16 B/参数（或实际精度）统计 S_state，并切成固定大小 chunk
2 常驻 HBM: 当前层权重、当前微批激活、梯度缓冲、当前层需要的 shard
3 把优化器状态 (m, v, FP32 master) 按 shard 放到 CPU DRAM 或 NVMe
4 for 每个训练步:
5   for 每层 Li in 前向顺序:
6      if 需要的参数 shard 不在 HBM:
7          发起异步预取 Li+d 的 shard 到双缓冲; 必要时淘汰 Li-d
8      在 Li 上计算; 记录 T_comp[i]
9   for 每层 Li in 反向顺序:
10     反向计算; 产生梯度; 若需要则把梯度分片写回 CPU/NVMe
11  optimizer step:
12     按分片读取 m, v, master; 在 GPU 或 CPU 上更新后写回
13     把更新后的参数/状态写入持久层或检查点暂存 (见单元 4)
14 每步统计 T_io 与 T_comp; 若 T_io > T_comp，报告 PCIe/NVMe 瓶颈
```

输入输出与复杂度：输入是状态分片与执行顺序，输出是每步更新后的状态；每步搬运字节数为 $O(S_{\text{state}})$，GPU 显存占用 $O(C_{\text{hbm}})$，CPU/NVMe 占用 $O(S_{\text{state}})$；元数据与调度复杂度与 chunk 数成线性。失效条件包括：同步 DMA 导致无重叠；chunk 过小使每次传输延迟与命令开销占主导；NVMe 队列深度不足导致 IOPS 无法打满；CPU 侧优化器更新算力不足；多卡同时预取造成 PCIe 或内存带宽拥塞；页缓存污染或 NUMA 远端访问。

不同对象的放置策略并不相同：

| 对象 | 访问频率 | 优先层级 | 收益条件 | 主要代价 |
| --- | --- | --- | --- | --- |
| 优化器状态（m、v、FP32 master，约 12 B/参数） | 每步读写一次 | CPU DRAM 或 NVMe 分片 | 整步 token 数超过 $4P_{\text{eff}}/B_{\text{link}}$ 且能重叠 | PCIe/NVMe 流量、CPU 内存、恢复/状态一致性 |
| 参数（BF16，2 B/参数） | 每层每微批 | 优先 HBM；容量不足时按层流式 | 微批 token 数超过 $P_{\text{eff}}/(3B_{\text{link}})$ | 微批通常太小，PCIe/NVMe 成为瓶颈 |
| 梯度（BF16，2 B/参数） | 反向产生、优化器消费 | HBM；必要时异步写回 | 与反向计算重叠、按分片写 | 写放大、与优化器读争用链路 |
| 激活 | 每层产生/消费 | HBM；优先重计算而非卸载 | 激活远大于显存、算力有余 | 重算 FLOPs；卸载则 PCIe 流量大 |
| 检查点 | 分钟到小时级 | 本地 NVMe 暂存 + 对象存储 | 本地写停顿短、后台上传 | 暂存空间、上传带宽、一致性（见单元 4） |
| 推理 KV cache | 每 token 读、跨请求复用 | 热 KV 在 HBM；冷 KV 在 DRAM/SSD | 命中率与复用足够高 | 每 token 读取带宽；一致性（见单元 5） |

## 手算示例：70B 模型的容量、搬运与 batch 阈值

**第一步：状态与容量。** 取 $N=70\times10^9$，BF16 权重与梯度、FP32 Adam：$S_{\text{state}}=70\times10^9\times16=1.12\times10^{12}$ B $=1.12$ TB。若不含梯度，$S=70\times10^9\times14=9.8\times10^{11}$ B $=980$ GB（约 912 GiB）。8×H100 80 GB 合计 640 GB：全状态放不下；只把 840 GB 优化器状态放到 CPU/NVMe，HBM 留 280 GB 权重与梯度，剩余 360 GB 给激活与缓冲。

**第二步：每步搬运时间。** 优化器状态读+写共 $24\times70\times10^9=1.68\times10^{12}$ B。按 PCIe 5.0 x16 63 GB/s：$1.68\times10^{12}/(63\times10^9)=26.7$ s；4 块 NVMe 聚合 28 GB/s：60.0 s；单块 NVMe 7 GB/s：240.0 s。

**第三步：步计算时间。** 取每步 200 万 tokens、70% MFU。FLOPs $=6\times70\times10^9\times2\times10^6=8.4\times10^{17}$；$P_{\text{eff}}=0.7\times8\times989.4\times10^{12}=5.54\times10^{15}$ FLOP/s；$T_{\text{comp}}=8.4\times10^{17}/5.54\times10^{15}=151.6$ s。对照搬运时间：PCIe 的 26.7 s（占 17.6%）和 4 盘 NVMe 的 60.0 s（占 39.6%）都能在重叠后隐藏；单盘 NVMe 的 240 s 超过 151.6 s，会拖慢约 58%。若每步只有 100 万 tokens，$T_{\text{comp}}\approx75.8$ s，4 盘 NVMe 的 60 s 已接近边界，单盘则彻底不可行。

**第四步：阈值校验。** 用 $B_{\text{tok}}\ge4P_{\text{eff}}/B_{\text{link}}$：PCIe 63 GB/s 得 $3.52\times10^5$ tokens；4 盘 28 GB/s 得 $7.92\times10^5$；单盘 7 GB/s 得 $3.17\times10^6$。200 万 tokens 满足前两者、不满足单盘，与上面的时间比较一致。若按参数每微批流式读取，阈值降到 $P_{\text{eff}}/(3B_{\text{link}})$：PCIe 约 2.93 万 tokens/微批，单盘 NVMe 约 26.4 万 tokens/微批；8K tokens 的微批即使走 PCIe 也只能跑到约 $I=2.4\times10^4$ FLOP/B，低于 $P_{\text{eff}}/63\text{GB/s}=8.8\times10^4$ FLOP/B，参数流式读取会受限。

**第五步：单位核对。** 1.12 TB 是 $1.12\times10^{12}$ B，除以 $1.0737\times10^9$ 得 1,043 GiB；640 GB 是 596 GiB。若把 80 GB 当 80 GiB，会高估 HBM 约 7.4%；若把 PCIe 双向 126 GB/s 当单向带宽，会把搬运时间低估一半。

## 变体、比较与权衡

| 方案 | 机制 | 容量扩展 | 相对 HBM 的带宽 | 适用条件 | 主要代价 |
| --- | --- | --- | --- | --- | --- |
| CPU 卸载（如 ZeRO-Offload 思路） | 优化器状态放 CPU DRAM，经 PCIe 搬运 | 每节点数百 GB–TB | 约低 50–100 倍 | 系统有足够 CPU 内存与 PCIe 余量，batch 较大 | PCIe 争用、CPU 更新算力、NUMA |
| NVMe 分层（ZeRO-Infinity） | 状态分片到 CPU 与多块 NVMe，按层预取 | 每节点数十 TB | 约低 400–500 倍/盘 | 单卡/少卡放大模型，能隐藏长延迟 | 盘数、队列深度、故障与恢复、预取缓冲 |
| CXL 内存扩展/池化 | 通过 CXL 把 DRAM 挂到主机或池化设备 | TB 级，可跨主机共享 | 每链路数十 GB/s，延迟高于本地 DRAM | 容量瓶颈、需要共享内存池 | 硬件/OS 支持、延迟与一致性、隔离 |
| GPUDirect Storage | GPU 与 NVMe/文件系统直接 DMA，绕过主机 bounce buffer | 不增加容量 | 取决于存储与 PCIe 拓扑，非 HBM 替代 | 大块顺序 I/O、模型加载、检查点、KV offload | 需 GDS 兼容 FS/驱动，回退路径与对齐约束 |
| Grace Hopper 统一内存 | 集成 CPU-GPU 页表，系统内存可被 GPU 寻址 | 系统内存容量 | 低于 HBM，高于 PCIe 拷贝 | 简化编程、容量扩展、不追求极限带宽 | 首次触碰、页迁移、超卖抖动 |
| 对象存储 | 远端持久对象，HTTP/S3 语义 | 近乎无限 | 延迟高、聚合高 | 检查点归档、冷数据、数据集 | 请求延迟/费用、非 POSIX、无随机小写 |

这些方案不是互斥的：生产系统常见组合是“HBM 放权重与激活 + CPU DRAM 放优化器状态 + 本地 NVMe 做检查点暂存 + 对象存储做持久归档 + GDS 打通 GPU–NVMe”。选择顺序应先看**工作集的访问频率**，再看**每步可重叠的计算时间**，最后看**链路与存储层的持续带宽与延迟**；任何一步缺失，都会把瓶颈推到下一层。

## 常见误区、反例与失效条件

1. **误区：容量放得下，offload 就一定划算。** 反例：单盘 NVMe 每次优化器更新搬 1.68 TB，需 240 s，而 200 万 token 的步计算只有 151.6 s；此时 GPU 每步等约 88 s，offload 把显存墙换成了 NVMe 墙。必须同时算 $T_{\text{io}}$ 与 $T_{\text{comp}}$。
2. **误区：HBM 标称峰值 3.35 TB/s 就是实际可达带宽。** 标称是理想流式峰值，真实算子受非合并访问、读写比例、地址分布与刷新影响；PCIe 的 63 GB/s 是单向峰值，实际拷贝还受 DMA 引擎、页大小与协议开销影响。做容量规划应按标称的 70%–90% 估算，并用手算/实测校准。
3. **误区：batch 越大越能隐藏搬运，所以 offload 永远可行。** 大 batch 还受显存、收敛与步数影响；而且参数流式读取按**微批**而不是整步 token 数计算阈值。优化器状态按整步计算，参数按微批计算，两者阈值可差一个数量级。
4. **误区：CPU DRAM 是“便宜的大号 HBM”。** 节点内多通道 DDR5 带宽与 HBM 相差约一个数量级，跨 NUMA 访问更慢；若不 pin 内存或没有异步拷贝，H2D 走页缓存拷贝会占用 CPU 与内存带宽；多卡同时搬运会共享 PCIe 根端口与内存控制器。
5. **误区：CXL 内存可以当 HBM 用。** CXL 扩展的是容量与共享池，链路带宽与延迟都远不及 HBM；把每 token 都要读的热权重放到 CXL，会把带宽瓶颈转移到 CXL 链路。CXL 更适合放容量大、访问可预测的状态（如冷优化器分片、KV 池），并配合预取。
6. **误区：统一内存意味着零拷贝、零代价。** Grace Hopper 的统一页表让系统内存可被 GPU 寻址，但首次触碰、页表初始化、页大小与迁移策略都会影响性能；超额订阅时页错误与迁移会让带宽下降。对热数据仍应优先放 HBM。
7. **误区：GB 与 GiB、bit 与 Byte、单向与双向可以混用。** 例如把 1.12 TB 状态说成 1.12 TiB（会高估约 10%），把 8 Gb/s 链路当 8 GB/s（高估 8 倍），把 PCIe 双向 126 GB/s 当单向（低估 2 倍）。所有容量与带宽结论都应带单位与口径。

**其他失效条件：** NVMe 队列深度不足或 IO 粒度小于 4 KiB 时 IOPS 与带宽都下降；多租户共享 NVMe 时噪声邻居与尾延迟；页缓存污染挤掉数据集缓存；chunk 过小导致每次 DMA 的固定延迟占主导；chunk 过大导致双缓冲放不进 HBM；CPU 侧优化器更新（如 Adam）算力不足；检查点写入与训练读数据争用同一链路；故障时未持久化的卸载状态丢失（见 [缓存、打包与预取调度](unit:sys.hw.storage.caching)）。

## 前沿与开放问题

**内存墙的趋势量化。** [AI and Memory Wall](source:ai-memory-wall)（2024，同行评议，IEEE Micro）给出了算力、DRAM 与互连带宽的长期增长率差异，并说明 decoder 类负载的瓶颈正从 FLOPs 转向权重与 KV 搬运；这为“层级存储不是权宜之计”提供了依据。该文是趋势分析，具体倍数不能直接套到某张卡上。

**CXL 内存扩展与池化。** [CXL Consortium](source:cxl-consortium)（2026，标准/规范官网）定义的内存扩展、池化与一致性互联，试图把“每节点私有 DRAM”变成可分配的内存池；但 CXL 链路的带宽与延迟仍高于本地 DRAM，生产环境中的多租户隔离、故障域与 QoS 仍在探索。它更可能成为容量层，而不是 HBM 的直接替代。

**统一内存与近存方案。** [Grace Hopper 系统内存研究](source:grace-hopper-2024)（2024，ICPP 2024 会议论文）测量了集成 CPU-GPU 页表、硬件级系统内存寻址与缓存一致 NVLink-C2C 下的内存管理：首次触碰策略、页表项初始化、页大小与页迁移都会影响性能，系统分配内存在多数用例中以很小的移植代价获得收益。但该研究也表明统一内存不是“免费扩容”，超额订阅与迁移仍需策略。

**GPU 直通与分层 KV。** [GPUDirect Storage 文档](source:gpudirect-storage-docs)（2026，官方文档）描述了 GPU 与存储之间的 DMA 直通路径、兼容性回退与动态路由；[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本）量化了长上下文下权重与 KV 的带宽交叉点（如 Llama-3-70B BF16 权重 140 GB、128K 序列 KV 约 42 GB）；[LoomKV](source:loomkv-2026)（2026，预印本）把无损 KV 压缩与 SSD 层级结合，报告在特定引擎与负载下的容量与 goodput 收益。这些工作说明“把冷状态放到下层”正从优化器扩展到 KV，但收益依赖命中率、压缩率与链路，不能外推为通用加速比。

**开放问题：** ① 自动分层与预取策略如何根据实时带宽、队列与命中率自适应，而不是靠静态规则？② CXL 池化在万卡训练中的延迟、故障隔离与配额如何设计？③ HBM4/更高堆叠与 CXL 内存的容量/带宽组合是否能改变“容量换带宽”的基本权衡？④ 优化器状态、激活与 KV 的低精度/压缩表示如何影响 offload 流量与收敛？⑤ 多租户共享 NVMe/网络时，如何做 I/O QoS 与公平性？⑥ 卸载在故障恢复与 goodput 上的端到端收益如何度量（与 [集群调度、容错与检查点](topic:sys.train.cluster) 衔接）？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：为什么不能简单地把全部训练状态放到 CPU DRAM？** 容量上可以，但 CPU DRAM 经 PCIe 的带宽比 HBM 低约 50–100 倍；HBM 访问延迟数百 ns，而 PCIe + DRAM 路径更高。若每步搬运时间超过计算时间，GPU 就会空转。只有当访问频率低（如每步一次的优化器状态）或 batch 足够大、搬运能与计算重叠时，卸载才划算。

**2. 计算：70B 模型 BF16 权重 + BF16 梯度 + FP32 Adam，状态多大？8×H100 80 GB 能否放下？若只卸载优化器状态呢？** 每参数 16 字节，$70\times10^9\times16=1.12\times10^{12}$ B $=1.12$ TB（1,043 GiB）。8×80 GB 只有 640 GB，放不下；平均分到 8 卡也需 140 GB/卡。只把 840 GB 优化器状态下沉，HBM 留 280 GB 权重与梯度，剩余约 360 GB 给激活与缓冲，才可能容纳。

**3. 计算：H100 8 卡、BF16 峰值 989.4 TFLOPS/卡、MFU 70%、每步 200 万 tokens，优化器状态若放 4 块 NVMe（聚合 28 GB/s）能否被隐藏？** 计算 $6\times70\times10^9\times2\times10^6=8.4\times10^{17}$ FLOPs；$P_{\text{eff}}=0.7\times8\times989.4\times10^{12}=5.54\times10^{15}$ FLOP/s；$T_{\text{comp}}=151.6$ s。优化器流量 $24\times70\times10^9=1.68\times10^{12}$ B；$T_{\text{io}}=1.68\times10^{12}/(28\times10^9)=60$ s。$60<151.6$，理想重叠下可隐藏；但 4 盘已占约 40% 链路时间，需留出梯度/激活/检查点余量。单盘 7 GB/s 时 $T_{\text{io}}=240$ s，不可隐藏。

**4. 计算与设计：为什么“参数流式读取”和“优化器状态卸载”的 batch 阈值不同？如果微批只有 8K tokens，应该把什么放在 HBM？** 优化器状态每步读+写一次，阈值按整步 tokens：$B_{\text{tok}}\ge4P_{\text{eff}}/B_{\text{link}}$；参数在每个微批都要重新读取，阈值按微批 tokens：$B_{\text{tok}}\ge P_{\text{eff}}/(3B_{\text{link}})$。8K 微批的算术强度只有 $3\times8{,}000=2.4\times10^4$ FLOP/B，低于 H100/PCIe 的约 $8.8\times10^4$ FLOP/B，参数流式会被 PCIe 限制。应把权重留在 HBM（或用张量并行分片），优先卸载每步只访问一次的优化器状态，并把微批做大以摊薄搬运。

**5. 诊断：训练日志显示 GPU 利用率每步周期性掉到 60%，同时优化器阶段 PCIe 带宽打满、NVMe 利用率只有 30%。最可能的原因和验证步骤？** 优化器状态在 PCIe 路径上，且搬运可能未与计算重叠或 PCIe 被集合通信/拷贝争用；NVMe 未饱和说明瓶颈不在盘。验证：用时间线对齐 optimizer step、D2H/H2D、NCCL 与 PCIe 计数器；核算 $T_{\text{io}}$ 是否超过 $T_{\text{comp}}$；检查是否同步拷贝、是否双缓冲、是否所有卡同时预取。若确认 PCIe 瓶颈，可尝试把优化器状态放到多块 NVMe 的层级路径、增大 batch、分片到更多 GPU、使用低精度优化器状态或减少每步状态搬运。

## 参考资料

- [AI and Memory Wall](source:ai-memory-wall)：同行评议（IEEE Micro，2024）；算力—DRAM—互连带宽增长差与内存墙。
- [ZeRO-Infinity](source:zero-infinity)：同行评议（SC 2021）；GPU/CPU/NVMe 层级显存、分片与预取。
- [CXL Consortium](source:cxl-consortium)：标准/规范官网（2026）；内存扩展、池化与一致性互联。
- [NVIDIA GPUDirect Storage Overview Guide](source:gpudirect-storage-docs)：官方文档（2026）；GPU–存储 DMA 直通、兼容性与动态路由。
- [NVIDIA H200 Tensor Core GPU](source:h200-page)：官方产品页（2026）；141 GB HBM3e、4.8 TB/s。
- [NVIDIA DGX B200](source:dgx-b200-page)：官方系统页（2026）；8×B200、1,440 GB HBM3e、64 TB/s。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026，arXiv:2609.30854）；长上下文 KV 与权重的带宽交叉。
- [LoomKV](source:loomkv-2026)：预印本（2026）；KV 压缩与 SSD 分层。
- [Grace Hopper 系统内存研究](source:grace-hopper-2024)：会议论文（ICPP 2024）；统一页表、系统内存与迁移。

## 覆盖检查与边界

本单元覆盖 `sys.hw.storage.hierarchy` 的 4 个要点：① HBM 带宽高但容量有限（H100 80 GB/3.35 TB/s、H200 141 GB/4.8 TB/s、B200 约 180 GB/约 8 TB/s），CPU DRAM 容量大但经 PCIe/CXL 带宽低约一个数量级（带宽比推导）；② 单盘 NVMe 顺序读约 7 GB/s、多盘聚合可达数十 GB/s，随机小块受 IOPS 限制，CXL 内存池与 GPUDirect Storage 扩展容量与直通路径（层次表与方案对比）；③ ZeRO-Infinity 将优化器状态与参数卸载到 CPU/NVMe，突破单卡显存墙（机制、伪代码与 70B 手算）；④ offload 收益取决于计算与搬运重叠，否则 PCIe 成为新瓶颈（重叠条件、两种 batch 阈值、误区与反例）。

边界划分：本单元讲存储层级、容量/带宽/延迟与 offload 放置原则，不展开检查点的打包、暂存、原子提交与恢复模型（见 [缓存、打包与预取调度](unit:sys.hw.storage.caching)），不展开数据加载 worker、并行文件系统与分片流式读取（见 [数据加载管线与预取](unit:sys.hw.storage.dataloading) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)），也不展开 cuFile API、失败回退、CXL 一致性与 KV/权重分层的具体机制（见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)）。GPU 内部寄存器/共享内存/HBM 的算子级分析归 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；优化器状态与混合精度构成归 [混合精度与优化器状态](unit:sys.train.memory.mixed) 和 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)；故障政策、检查点间隔与 goodput 归 [集群调度、容错与检查点](topic:sys.train.cluster)；数据清洗、配比与 token packing 归 [数据预处理与加载系统](topic:sys.train.data)；推理 KV 的淘汰与分层策略归 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)。
