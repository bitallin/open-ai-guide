---
uid: sys.hw.storage.gds
kind: unit
title: "GPUDirect Storage、CXL 与分层 I/O"
description: "解释 GPUDirect Storage 的 DMA 直通路径、cuFile API、兼容回退与实测边界，并把 CXL 内存、Grace Hopper 统一内存和 KV/权重分层 offload 接入同一套存储层级分析。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

没有直通路径时，一次从 NVMe 或网络文件系统到 GPU 的读取要走：存储 → CPU 系统内存（bounce buffer）→ PCIe → GPU HBM；写检查点时反过来。数据在主机内存里多停一次，CPU 要参与发起与搬运，PCIe 与内存带宽被占用，延迟增加。对已经高度 GPU 化的流水线——模型权重加载、检查点读写、数据分片预取、KV cache 的盘上分层——“GPU 算完再等 CPU 搬数据”会抵消计算优化的收益。

NVIDIA GPUDirect Storage（GDS）用 DMA 在 GPU 内存与存储之间建立直通路径，绕过主机 bounce buffer，并通过 `cuFile` API 暴露给应用；[GPUDirect Storage 概览](source:gpudirect-storage-docs)（2026，官方文档）把它描述为“显式、直接、异步、可批处理”的存储访问方式。与此同时，CXL 内存扩展/池化、Grace Hopper 统一页表、以及把 KV/权重下沉到 DRAM/SSD 的分层方案，都在回答同一个问题：**当 HBM 装不下时，如何在不牺牲太多带宽的前提下扩展容量层，并让数据搬运与计算重叠？**

学完本单元，你应能：

1. 画出 GPUDirect Storage 的 DMA 路径、cuFile API 调用序列与兼容回退路径，说清它与普通 `read()+cudaMemcpy`、`O_DIRECT`、pinned memory 的区别。
2. 推导 GDS 相对“存储→主机→GPU”路径的带宽/延迟收益条件，解释为什么收益依赖于拓扑与重叠，而不是普适 2 倍。
3. 说明训练检查点“本地 NVMe 暂存 + 异步上传对象存储”的 I/O 路径，以及 GDS 在其中的作用与不改变的部分。
4. 比较 CXL 内存扩展/池化、Grace Hopper 统一内存、NVMe/SSD 分层在容量、带宽、延迟与一致性上的差异，并用 KV/权重的数字说明它们的适用边界。
5. 识别常见误区：GDS 不是文件系统、不会加速元数据、不自动生效；CXL 不是 HBM；统一内存不是零代价；KV offload 不必然降低每 token 延迟。

## 先修、直觉与边界

先修是 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 中的容量/带宽/延迟层次与 offload 重叠条件，[操作系统](topic:fnd.eng.os) 中的 DMA、页缓存、`O_DIRECT`、文件描述符与内存映射，以及 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 中的 GPU 显存与 PCIe 拷贝。若对 GPUDirect 家族不熟，可区分 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma) 中的 GPUDirect RDMA（NIC↔GPU）与本单元的 GDS（存储↔GPU）。

把存储和 GPU 想成两个仓库：旧路径是“货车先把货卸到中转站（CPU 内存），再从站台装上 GPU 的传送带”；GDS 是“货车直接开到 GPU 的卸货口”。直通的好处是少一次装卸、少占站台（CPU 内存与 CPU 核）；但前提是货车（NVMe 控制器或存储 NIC）与卸货口（GPU）在 PCIe 拓扑上能直接对话，且货物尺寸/地址对齐、文件系统与驱动支持直通；否则系统会悄悄退回到中转站。CXL 则像在园区里加建一座可共享的仓库：容量可扩展、可以池化给多台机器，但离工位比 HBM 远、单条路也窄；统一内存像把园区仓库的地址直接纳入工位的地图，访问方便，但真正搬货仍受路宽与缺页/迁移影响。

三个边界。第一，**GDS 是数据路径优化，不是文件系统**：目录查找、`open/stat`、权限、配额、元数据更新仍走 CPU/文件系统控制路径；海量小文件的元数据瓶颈不会因 GDS 消失。第二，**直通不保证更快**：如果存储链路本身是瓶颈，或者旧路径的两段拷贝已经并行/被计算隐藏，GDS 的吞吐收益可能接近零，收益主要体现在 CPU 占用、延迟与小/中块传输。第三，**分层不是免费的容量**：把权重或 KV 放到 CXL/NVMe/SSD 后，每 token 或每步要读的字节没有变，只是链路由 HBM 变成 PCIe/CXL/NVMe；必须先算清楚这条链路的带宽与访问频率。

本单元讲 GDS 路径、cuFile API、兼容回退、CXL/Grace Hopper 与 KV/权重分层的 I/O 机制。存储层次与 offload 条件在 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；检查点打包、暂存、manifest 与恢复时间在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)；数据加载 worker、预取与分片流式读取在 [数据加载管线与预取](unit:sys.hw.storage.dataloading) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；KV 缓存管理与淘汰策略在 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)，端侧 offload 在 [Offload 与内存层级](unit:sys.inf.edge.offload)；集群故障与检查点政策归 [集群调度、容错与检查点](topic:sys.train.cluster)。本单元不重复这些内容。

## 定义、符号与假设

**定义（GPUDirect Storage 与 cuFile）。** GDS 是一组让 GPU 内存与本地/分布式存储之间进行 DMA 传输的机制：GPU 缓冲区由 `cudaMalloc`/`cuMemAlloc`/`cuMemCreate` 分配（主机缓冲区由 `cudaHostAlloc`/`cudaMallocHost` 分配）；应用通过 `libcufile.so` 的 `cuFile` API 显式发起读/写；文件系统/存储驱动在 CPU 侧建立控制路径，数据路径由 GPU 与存储设备之间的 DMA 完成。cuFile 的核心调用包括 `cuFileHandleRegister`（文件句柄注册）、`cuFileRead`/`cuFileWrite`（同步读写）、流式异步接口 `cuFileReadAsync`/`cuFileWriteAsync` 与 `cuFileStreamRegister`、以及批量接口 `cuFileBatchIOSetUp`/`Submit`/`GetStatus`/`Cancel`/`Destroy`。`cuFile` 还提供兼容模式：当直通条件不满足时，把 I/O 映射到经过主机内存的回退路径。

**相关概念区分。** ① `read()`/`pread()` + `cudaMemcpy`：POSIX 读先进入 CPU 系统内存，再由 CUDA 拷贝到 GPU；② `O_DIRECT`：让文件读写绕过内核页缓存，直接在用户缓冲区与存储之间传输，GDS 直通依赖它（CUDA 12.2 之后对页对齐缓冲也支持非 `O_DIRECT`）；③ pinned memory：页锁定的主机内存，用于异步 H2D/D2H 拷贝，避免额外暂存；④ GPUDirect RDMA：NIC 与 GPU 之间的直通，用于网络通信，不是存储设备与 GPU 之间的 GDS。

**符号。** 设传输字节数 $S$，存储到主机/GPU 的有效带宽 $B_s$，主机到 GPU 的有效带宽 $B_g$（或直通端到端带宽 $B_{\text{p2p}}$），固定启动/提交延迟 $L_0$；每次 I/O 的提交开销 $t_{\text{sub}}$，批大小（一次提交包含的 I/O 数）$k$；HBM 带宽 $B_{\text{HBM}}$；KV 字节数 $S_{\text{kv}}$；上下文长度 $T$；每 token 的 KV 字节数 $c_{\text{kv}}$；链路带宽 $B_{\text{link}}$。

**兼容条件假设（依据 2026 年 GDS 文档）：** ① 直通需要文件系统驱动与内核模块支持（`nvidia-fs.ko`；CUDA 12.8 起本地 NVMe 与 NVIDIA DOCA SNAP 的 NVMe 挂载不再需要该模块）；② 文件/缓冲区偏移与大小需满足对齐（通常按 cufile 块大小，典型 4 KiB），否则回退；③ 请求过小、超过 GPU BAR1 aperture、需要中间 staging（例如跨 NVMe 路由）、使用可迁移内存（`cudaMallocManaged`）或系统分配内存（在 Grace Hopper 等 UVM 系统）时，可能走内部 bounce buffer；④ 不支持的文件系统、容器内缺少驱动或 `cufile.json` 配置不匹配时走兼容路径。以上条件与回退行为来自 [GPUDirect Storage 概览](source:gpudirect-storage-docs)（2026，官方文档），实际版本行为应以安装的 GDS/CUDA 版本文档为准。

**数据路径对照：**

| 路径 | 数据经过 | CPU/内存参与 | 吞吐条件 | 延迟与适用 |
| --- | --- | --- | --- | --- |
| POSIX `read()` + `cudaMemcpy` | 存储 → CPU DRAM（bounce buffer）→ GPU HBM | 高：系统调用、页缓存/拷贝、CPU 核 | 受两段链路与 CPU 拷贝限制；可重叠但占内存带宽 | 简单通用；大块顺序 I/O 与小/中块延迟都不优 |
| GDS 直通（cuFile + `O_DIRECT` 对齐） | 存储设备/NIC → GPU HBM（DMA） | 低：仅控制路径与提交 | 受存储链路与 PCIe 拓扑限制；需并发与对齐 | 大块顺序、GPU 常驻流水线、权重/检查点/KV offload |
| GDS 动态路由（网络 FS） | 存储 NIC → 同 PCIe 树的 GPU → NVLink/PCIe 到目标 GPU（或系统内存 staging） | 低到中：库选择路径 | 依赖 NIC 与 GPU 的 PCIe 拓扑；默认关闭，需配置 | GPU 与存储 NIC 不共享根端口时避免跨根端口 P2P |
| 兼容/回退路径 | 存储 → CPU 内存 → GPU（内部 bounce buffer） | 高（与旧路径类似） | 仍可用，性能通常与 CPU 路径相当或略好 | 未对齐、未启用 GDS、特殊内存/小请求、超 BAR1 等 |

## 推导：直通路径、带宽收益与回退边界

### 1. 旧路径与 GDS 的时间模型

设一次传输 $S$ 字节，旧路径由“存储→主机”和“主机→GPU”两段组成，带宽分别为 $B_s$、$B_g$。若两段串行（中间要等整块落地），

$$
T_{\text{legacy}}^{\text{serial}} = \frac{S}{B_s} + \frac{S}{B_g};
$$

若两段完全流水（一边读一边拷贝），

$$
T_{\text{legacy}}^{\text{pipe}} = \max\!\left(\frac{S}{B_s}, \frac{S}{B_g}\right).
$$

GDS 直通端到端带宽为 $B_{\text{p2p}} = \min(B_s, B_{\text{link}})$（$B_{\text{link}}$ 是现有 PCIe/NIC 路径上限；若数据不经过主机内存但经过 PCIe 根端口，仍受该链路限制），

$$
T_{\text{gds}} = \frac{S}{B_{\text{p2p}}} + L_{\text{setup}}.
$$

串行旧路径相对 GDS 的加速比为

$$
\frac{T_{\text{legacy}}^{\text{serial}}}{T_{\text{gds}}}
\approx \frac{1/B_s + 1/B_g}{1/B_{\text{p2p}}}
= 1 + \frac{B_s}{B_g}\quad (B_{\text{p2p}}=B_s).
$$

所以当 $B_s \approx B_g$ 时理论上接近 2 倍；当 $B_g \gg B_s$（GPU 侧 PCIe 很快、存储很慢）时加速比接近 1；当旧路径两段已经并行时，路径加速比也接近 1（瓶颈是较慢的一段）。这就是官方文档中“在某些通过 PCIe switch 或 NIC 的直通路径上，峰值带宽可达到经过 CPU 路径的 2 倍以上”的条件性来源：它依赖拓扑与是否串行，而不是所有平台都成立。对**小传输**，$L_{\text{setup}}$ 与固定提交开销占比大，少一次拷贝与少一次 CPU 介入能明显降低延迟；对**大块顺序传输**，吞吐收益取决于谁才是瓶颈。

### 2. 对齐、请求大小与回退概率

GDS 直通要求文件偏移、GPU 地址与请求大小对齐到 `cufile` 块大小（通常 4 KiB），且请求不能超过 GPU BAR1 aperture、不能依赖中间 staging。若模型/检查点按 tensor 逐个小块写入，或不同 tensor 的偏移未按 4 KiB 对齐，则会退化为兼容路径。设一次检查点写入包含 $N_{\text{io}}$ 个 I/O 请求、其中未对齐/过小/需 staging 的比例为 $f$，则有效直通带宽近似为

$$
B_{\text{eff}} \approx (1-f)\,B_{\text{p2p}} + f\,B_{\text{fallback}},
$$

若 $B_{\text{fallback}}\ll B_{\text{p2p}}$ 且 $f$ 不可忽略，整体收益会被回退吃掉。工程上应把检查点/权重按大块、4 KiB 对齐的连续布局写出，合并小 tensor，使用批量 API 减少提交次数，并用 `gdscheck -p`、日志与计数器确认实际走了直通还是回退。注意 `cuFileBatchIOSetUp/Submit` 这类批量 API 主要摊销每次提交的固定开销，不会改变单次 DMA 的对齐约束。

### 3. 并发与饱和

GDS 文档明确指出：GDS 本身不提升并发，系统级带宽来自多条链路、多个设备的并发传输；要打满一条 x16 PCIe 链路，通常需要多块 4×4 NVMe 并发。若应用每个线程只发一个同步 4 KiB 读，或只有单队列深度，会看到远低于链路的带宽。异步流式接口（在 CUDA stream 上排队）与批量接口让提交、数据搬运与 GPU 计算形成流水：读下一块的 DMA、当前块的计算、上一块的结果写回可以重叠；这要求缓冲区至少双缓冲，并用事件/流依赖保证顺序。

### 4. 检查点路径：本地 NVMe 暂存 + 异步上传

训练检查点要同时满足“停顿短”和“持久”：直接写对象存储可能停顿 98 s 量级（见 [缓存、打包与预取调度](unit:sys.hw.storage.caching)）；直接写远端并行文件系统也要数秒到数十秒。分层做法是：

1. **GPU→本地 NVMe 暂存**：若用 GDS，`cuFileWriteAsync` 从 GPU 张量直接写 NVMe（对齐大块），避免 GPU→CPU pinned→NVMe 的两次拷贝；若用普通路径，则先 D2H 到 pinned buffer 再写本地盘。无论哪条路径，暂存停顿主要由本地 NVMe 聚合带宽与元数据决定；980 GB 检查点、每节点 15.3 GB 与 4 盘聚合 28 GB/s 的 0.55 s 推导见 [缓存、打包与预取调度](unit:sys.hw.storage.caching) 的检查点算例。
2. **本地 NVMe → 对象存储后台上传**：由后台线程/进程读本地文件并 multipart 上传；训练继续。上传带宽决定“持久提交延迟”，通常远大于暂存停顿（同一算例中 980 GB 在 10 GB/s 下约 98 s，推导见 [缓存、打包与预取调度](unit:sys.hw.storage.caching)）。
3. **manifest 与校验**：所有 shard 上传完成、校验和与步数写入 manifest 后，原子更新 `latest`；本地暂存只是缓存，不能在远端提交前删除旧检查点。

GDS 在这里减少的是**主机内存流量、CPU 拷贝与延迟**，不改变对象存储上传的带宽上限，也不改变“快照时间 vs 持久提交时间”的差别。若本地 NVMe 与 GPU 的 PCIe 拓扑不匹配，动态路由可能经另一块 GPU 或系统内存 staging，收益会打折。

### 5. CXL 内存：容量层而不是 HBM 替代

CXL（Compute Express Link）在 PCIe 物理层之上提供设备内存访问（CXL.mem）、缓存一致性与 I/O 语义；[CXL Consortium](source:cxl-consortium)（2026，标准/规范官网）覆盖内存扩展、池化与一致性互联。对训练/推理系统的含义是：

- **容量扩展**：GPU 节点可挂 CXL 内存扩展卡，或从内存池分配容量，突破每节点 DRAM 上限；可用于优化器状态、冷 KV、数据集缓存等。
- **带宽与延迟**：CXL 访问要经过 CXL 控制器、PCIe 物理层与 fabric，延迟高于本地 DRAM、远低于 NVMe；每条链路带宽为数十 GB/s 量级，远低于 HBM 的 TB/s。它不能替代 HBM 的热权重带宽。
- **池化与共享**：内存不再完全绑定单机，可动态分配/共享，但带来多租户隔离、故障域、QoS 与一致性协议开销；哪些状态可以跨机共享、缓存行粒度如何影响性能，需要按工作负载验证。

把每 token 都要读的权重放到 CXL，会立即把瓶颈从 HBM 转到 CXL 链路；CXL 更适合访问频率较低、容量大、可预取的状态（如冷优化器分片、可复用的 KV 前缀、数据集页缓存）。这与 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 的 offload 条件一致：访问频率 × 每字节价值决定了它该放哪一层。

### 6. Grace Hopper 统一内存与系统内存

[Grace Hopper 系统内存研究](source:grace-hopper-2024)（2024，ICPP 2024 会议论文）描述了集成 CPU-GPU 系统页表、硬件级系统内存寻址与缓存一致的 NVLink-C2C 互连：GPU 可以直接寻址系统分配内存，CPU 与 GPU 共享统一地址空间，从而减少显式拷贝。研究测量了首次触碰（first-touch）策略、页表项初始化、页大小与页迁移对性能的影响，并指出系统分配内存在多数用例中以较小的移植代价获得收益，但页迁移与超额订阅仍需调优。

对存储层次的含义：统一内存把“主机 DRAM 层”的编程模型变得更简单，却没有把 DRAM 的带宽变成 HBM 带宽。热数据仍应留在 HBM；系统内存适合放容量大、访问可预测、可迁移的状态；若工作集超过 HBM 且访问随机，缺页与迁移会把性能拖入抖动。GDS 文档还特别说明，在 Grace Hopper 等 UVM 系统上，GDS 的 P2P 模式不支持 `cudaMallocManaged` 或系统分配内存，会走内部 bounce buffer——即“统一内存”和“直通存储”并不是同一条路径，组合时要确认数据实际在哪、走哪条路。

### 7. KV 与权重的分层 offload

[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本，SoK）给出的 Llama-3-70B、128K 序列约 42 GB KV 的例子中，每 token 若需读整条 KV，三条链路的每 token 时间下界（HBM 约 12.5 ms、主机 DRAM 经 PCIe 5.0 约 0.67 s、单块 NVMe 约 6 s）已在 [缓存、打包与预取调度](unit:sys.hw.storage.caching) 的三层命中率算例中推导，本单元不重复。补充 GDS 相关口径：若用 [LoomKV](source:loomkv-2026)（2026，预印本）报告的 0.71× BF16 无损压缩把 KV 降到约 29.8 GB，经 PCIe 5.0 仍约 0.47 s/token。

这解释了为什么“把 KV 放到 SSD”不能直接降低长上下文活跃序列的每 token 延迟：**只要该 token 需要读取全部 KV，链路就是物理下界**。分层 KV 的价值在于**容量与复用**：多轮对话/Agent 请求可复用前缀，冷 KV 放 DRAM/SSD，命中时只读所需页；LoomKV 报告在 AgentX 负载下，压缩后的 tier 相当于 1.4× 原始 tier 容量，goodput 提升 2.7–3.6×、平均 TTFT 降低 1.9–3.1×（特定引擎/负载，不能当通用值）。[SGLang HiCache](source:sglang-hicache-blog)（2025，技术博客）也走“GPU–主机–存储”的多级 KV 缓存路线。权重侧类似：[LLM in a Flash](source:llm-in-a-flash-2023)（2023，同行评议，ACL 2024）把权重放闪存、按需调入 DRAM，通过窗口化与行列打包减少读取，报告在特定设置下可运行约 2× DRAM 大小的模型并获得数倍到数十倍于朴素加载的加速；其收益来自访问局部性与大块连续读，不是“SSD 比 DRAM 快”。

## 机制与伪代码：cuFile、检查点与分层 KV 预取

```text
输入: GPU 缓冲区 gpu_buf, 文件 fd (O_DIRECT), 偏移/大小 (4 KiB 对齐),
      CUDA stream S, 可选 batch 大小 k, 事件依赖
1 fd <- open(path, O_RDONLY | O_DIRECT)
2 desc <- {type=OPAQUE_FD, handle.fd=fd}
3 cuFileHandleRegister(&fh, &desc)
4 gpu_buf <- cudaMalloc(size)  # 或 cuMemCreate/cuMemMap
5 若使用流式异步:
6     注册 stream; 对每个对齐 chunk i:
7         cuFileReadAsync(&fh, gpu_buf[i], len_i, off_i, stream=S)
8     在 S 上排入计算 kernel; 依赖保证读完成后才执行
9 若使用批量接口: cuFileBatchIOSetUp(k); Submit(); GetStatus() 轮询完成
10 若返回不支持/未对齐/无驱动:
11     改用 pread -> pinned host_buf -> cudaMemcpyAsync(H2D, stream=S)
12 检查点: cuFileWriteAsync 从 GPU 直接写本地 NVMe shard;
    完成后后台 multipart 上传对象存储; 所有 shard 完成后写 manifest/latest
13 分层 KV: KV 页放 DRAM/SSD; 命中时 cuFileReadAsync 或 H2D 预取到 GPU;
    记录命中率/预取深度; 淘汰前确认没有进行中的读/写
```

**复杂度与资源。** 每次 I/O 的时间为 $S_i/B + L_{\text{setup}} + t_{\text{sub}}$；批量提交把 $k$ 次 I/O 的 $t_{\text{sub}}$ 摊销，但仍需 $k$ 个对齐请求。直通需要 GPU 内存可注册/映射、NVMe 或网络存储支持 GDS、足够的队列深度与并发；回退路径需要 pinned host buffer，且要管理双缓冲与同步。CXL 内存与统一内存需要页表/迁移策略；KV 分层需要页表、淘汰、预取与一致性。

**失败与回退的处理。** 应用不应假设“调用 cuFile 就一定直通”。应在初始化时检查：`cudaDriverGetVersion`/GDS 版本；`gdscheck -p` 或驱动/日志；文件系统挂载是否启用 GDS；`cufile.json` 中动态路由与网卡地址；对齐与请求大小；是否使用了 `cudaMallocManaged`/系统内存；是否超过 BAR1。运行时应统计直通/回退计数与吞吐，回退路径要有正确性保障（仍能完成 I/O）但性能可能回到普通路径。

## 手算示例：GDS 收益边界、检查点路径与 KV 带宽

**1. 串行旧路径 vs GDS：16 GB 模型分片。** 设 $S=16$ GB，存储链路 $B_s=6$ GB/s（NVMe 有效），主机→GPU $B_g=25$ GB/s（PCIe 4.0 x16 有效）。串行旧路径：$16/6+16/25=2.667+0.640=3.307$ s；GDS 直通（假设端到端受存储限制，$B_{\text{p2p}}=6$ GB/s）：$16/6=2.667$ s；加速比 $3.307/2.667\approx1.24$。若两段存储与 GPU 链路相等（$B_s=B_g=25$ GB/s）且串行：旧路径 $0.64+0.64=1.28$ s，GDS $0.64$ s，加速比 2.0；若旧路径完全流水，$T_{\text{legacy}}=\max(0.64,0.64)=0.64$ s，与 GDS 相同。结论：GDS 的吞吐收益来自“省掉串行的一段”或“主机内存/CPU 成为瓶颈”；当存储是慢链路且旧路径已流水时，收益主要是 CPU 占用和延迟。

**2. 小传输的延迟收益。** 对 4 KiB 小块，传输时间在 6 GB/s 下只有约 0.68 µs，延迟由每次提交、文件系统/驱动与 DMA 启动决定；旧路径多一次“内核读→主机内存→CUDA 拷贝”的 CPU 与同步开销，GDS 用一次 `cuFileReadAsync` 在流上排队，少一次往返与拷贝。具体节省取决于驱动/内核版本，不能用吞吐公式推算；应以小 IO 基准实测。

**3. 对齐回退。** 若检查点的一个 tensor 偏移为 `4096×100+512`，大小 1 MB，则不满足 4 KiB 对齐；该 I/O 会走回退（或内部 staging），带宽可能降到普通路径水平。若 1,000 个 tensor 中有 200 个这样未对齐，$f=0.2$；即使直通带宽是回退的 2 倍，有效带宽仅为回退带宽的 $0.8\times2+0.2\times1=1.8$ 倍，或有效时间改善约 $1/(0.8/2+0.2)\approx1.67$ 倍。正确做法是按 4 KiB 对齐打包/填充，合并为连续大块，避免“为了省 padding 而失去直通”。

**4. 检查点路径中的 GDS。** 每节点 8 卡、4 块 NVMe（28 GB/s 聚合），单节点暂存 15.3 GB：本地写时间 $15.3/28\approx0.55$ s。不用 GDS 时，GPU→pinned host 拷贝每卡 1.914 GB/63 GB/s≈30 ms，8 卡并行约 30 ms；随后主机写 NVMe 约 0.55 s（受 NVMe 限制），多出的主机内存写+读流量约 30.6 GB/节点，按 300 GB/s 内存带宽约 0.1 s，不一定是瓶颈，但占 CPU 与内存带宽。GDS 直接 GPU→NVMe 可省掉这次往返，停顿仍由 NVMe 的 0.55 s 主导；后台 980 GB 上传对象存储仍需 $980/10=98$ s，GDS 不会缩短这 98 s。若直接写网络文件系统且聚合 100 GB/s，GDS 可把 980 GB 的写时间做到约 9.8 s，但是否比“本地暂存 0.55 s + 后台 98 s”更适合，要看训练可容忍的停顿与上传并发。

**5. KV 每 token 的链路下界。** 用 42 GB（128K token、Llama-3-70B BF16 KV）：
- HBM 3.35 TB/s：$42\times10^9/3.35\times10^{12}=12.5$ ms/token；
- PCIe 5.0 63 GB/s：$42\times10^9/63\times10^9=0.667$ s/token；
- 单 NVMe 7 GB/s：$42\times10^9/7\times10^9=6.0$ s/token；
- LoomKV 0.71× 压缩（29.8 GB）经 PCIe：$29.8/63=0.473$ s/token，经 NVMe：4.26 s/token。

因此，长上下文活跃序列的 KV 必须尽量留在 HBM；DRAM/SSD 层用于**前缀复用、多轮请求与冷序列**，命中率与预取决定收益。若把“每 token 都读全量 KV”的负载放到 SSD 层，延迟会被链路下界锁死，压缩也救不了数量级。

**6. CXL 容量层。** 70B BF16 权重 140 GB，单卡 HBM 80 GB，若把 60 GB 溢出到 CXL 内存（假设每条 CXL 链路有效 50 GB/s）。若每 token 都要读全部权重，仅 CXL 部分就要 $60/50=1.2$ s/token（还没算 HBM 部分），而全部权重在 HBM 的带宽下界约 $140/3.35\text{ TB/s}=41.8$ ms/token。因此 CXL 不能承载每 token 必读的热权重；它适合放容量大、访问不频繁的状态（如优化器分片、冷 KV 前缀、可预取的缓存），并依赖预取把访问变成大块顺序读。

## 变体、比较与权衡

**存储/KV 层级对照：**

| 层级 | 容量 | 带宽（量级） | 延迟 | 在 GDS/offload 中的角色 | 限制 |
| --- | --- | --- | --- | --- | --- |
| HBM | 80–180 GB/GPU | 3.35–8 TB/s | 数百 ns | 热权重、激活、活跃 KV | 容量最贵、最稀缺 |
| CPU DRAM | 每节点数百 GB–TB | 数百 GB/s/节点 | 约 80–150 ns | 优化器状态、冷 KV、页缓存 | 经 PCIe/CXL 带宽低、NUMA |
| CXL 内存 | TB 级/池化 | 每链路数十 GB/s | 高于本地 DRAM | 容量扩展、池化、冷状态 | 非 HBM 替代、需一致性/隔离 |
| 本地 NVMe | 每节点数十 TB | 单盘数 GB/s，多盘数十 GB/s | 数十–数百 µs | 检查点暂存、冷 KV/权重、GDS 目标 | 节点故障不可用、写寿命/队列 |
| 网络/并行 FS | PB 级 | 聚合数百 GB/s–TB/s | ms 级；元数据更慢 | 共享数据集、模型、检查点；GDS 支持 Lustre/WekaFS/NFS | 元数据/网络/配额、拓扑依赖 |
| 对象存储 | 近乎无限 | 高聚合、按请求 | 首字节数十–数百 ms | 持久检查点、冷数据、分片语料 | 无 POSIX、请求费用、延迟高 |

**GDS/内存/统一内存方案对照：**

| 方案 | 解决的问题 | 不解决的问题 | 前提/代价 |
| --- | --- | --- | --- |
| GDS 直通（cuFile） | 存储→GPU 少一次主机拷贝；降 CPU 与延迟 | 元数据、解码、对象上传、存储本身带宽 | GDS 兼容 FS/驱动、对齐、BAR1、拓扑；回退需监控 |
| GDS 动态路由 | 网络 FS 中避免跨根端口 P2P，利用同树 GPU/NVLink | 不提升存储 NIC 带宽；配置复杂 | `rdma_dynamic_routing`、网卡地址表、需 gdscheck 验证 |
| `O_DIRECT` | 绕过页缓存，避免缓存污染与额外拷贝 | 不保证直通；未对齐/小块可能更慢 | 对齐与文件系统支持；重复读失去页缓存收益 |
| pinned memory + 异步拷贝 | 无 GDS 时的异步 H2D/D2H、避免暂存拷贝 | 不加速磁盘；占用不可换出内存 | 需双缓冲、内存预算 |
| CXL 内存扩展/池化 | 容量与共享内存池 | 不提供 HBM 带宽/延迟；不是免费共享 | CXL 硬件/OS、隔离与 QoS |
| Grace Hopper 统一内存 | 统一地址空间、减少显式拷贝、系统内存可寻址 | 不把 DRAM 变成 HBM；缺页/迁移开销 | 页策略、超额订阅、GDS 对 managed memory 的回退 |
| 分层 KV（DRAM/SSD） | 容量、前缀复用、多轮/Agent 缓存 | 活跃长上下文的每 token 链路下界 | 命中率、预取、淘汰、一致性；压缩需校验 |

## 常见误区、反例与失效条件

1. **误区：GDS 一定比普通路径快 2 倍。** 反例：存储是 6 GB/s 的 NVMe、主机→GPU 是 25 GB/s，且旧路径两段已流水，则旧路径已是 6 GB/s，GDS 吞吐不变；只有当旧路径串行、主机内存/CPU 成为瓶颈，或小传输的延迟占主导时，收益才明显。官方“2 倍”表述有“某些平台/拓扑”的前提。
2. **误区：用了 cuFile 就自动直通。** 未对齐的偏移/大小、超过 BAR1、请求过小、使用 `cudaMallocManaged` 或系统分配内存、缺少 `nvidia-fs.ko`、文件系统未启用 GDS、容器透传问题、`cufile.json` 配置错误等都会走兼容/回退路径。必须用 `gdscheck -p`、日志与直通/回退计数器确认；正确性不受影响，性能可能回到普通路径。
3. **误区：GDS 能加速文件元数据和小文件。** GDS 只优化数据路径；`open`、`stat`、目录遍历、权限、配额仍由 CPU/文件系统完成。海量小文件仍受 MDT/元数据服务限制；应使用大分片、manifest 与预取（见 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)）。
4. **误区：CXL 内存是“更大的 HBM”。** CXL 的延迟高于本地 DRAM、链路带宽为数十 GB/s 量级，远低于 HBM 的 TB/s；把每 token 都读的权重放上去会把瓶颈转移到 CXL。它适合容量层和可预取的冷状态。
5. **误区：Grace Hopper 统一内存意味着零拷贝、零缺页。** 统一页表与 NVLink-C2C 减少了显式拷贝，但首次触碰、页表初始化、页大小与迁移仍影响性能；超额订阅会引发页错误与迁移抖动。GDS 在 UVM 系统上对 managed/system memory 还可能走 bounce buffer。
6. **误区：KV/权重放到 SSD 就一定降低延迟。** 只有命中率高、访问可复用（前缀缓存、多轮请求）时，分层才降低平均延迟/TTFT；对每 token 读取全量 KV 的活跃长上下文，PCIe/NVMe 链路下界远高于 HBM，压缩也难改数量级。要区分“容量/复用收益”与“单 token 带宽收益”。
7. **误区：`O_DIRECT` 总是更快。** `O_DIRECT` 绕过页缓存，适合大块顺序流式与 GDS 直通；对反复读同一小块的数据，页缓存反而更快；未对齐的小块 `O_DIRECT` 可能更慢或失败。`pin_memory` 也只影响 H2D 异步拷贝，不加速存储读。
8. **误区：GDS 与 GPUDirect RDMA 是一回事。** GPUDirect RDMA 是 NIC↔GPU 的网络路径（用于跨节点通信与存储网络），GDS 是存储设备/文件系统↔GPU 的路径；两者可能在同一系统里共存，但 API、驱动栈、兼容条件与瓶颈不同。另有 GPUDirect P2P（GPU↔GPU）也不是 GDS。
9. **误区：忽略多租户隔离与尾延迟。** 共享 NVMe、网络 FS、CXL 内存池或对象存储时，一个租户的大块写入/预取可能占满链路，其他租户的延迟升高；GDS 绕过 CPU 后，CPU 侧的 cgroup/网络限速可能管不到存储 I/O，需要存储/QoS/配额与监控配套。

**失效条件：** 文件/缓冲区未按块对齐；请求超过 BAR1；使用可迁移/系统分配内存；缺少或版本不匹配的 `nvidia-fs.ko`；GDS 未启用的文件系统/挂载；容器未透传设备；动态路由未配置网卡地址或跨根端口 P2P 退化；KV 页在读取中被淘汰/覆盖导致不一致；CXL/统一内存超额订阅导致抖动；对象存储上传成为持久提交瓶颈；多租户争用导致尾延迟。

## 前沿与开放问题

**GDS 的工程化与动态路由。** [GPUDirect Storage 概览](source:gpudirect-storage-docs)（2026，官方文档）记录了 GDS 的演进：显式/直接/异步/批量 API、`O_DIRECT` 要求与 CUDA 12.2 之后的非 `O_DIRECT` 支持、CUDA 12.8 起本地 NVMe/DOCA SNAP 不再需要 `nvidia-fs.ko`、以及面向 Lustre、WekaFS、NFS 等网络文件系统的动态路由（默认关闭，需配置 `rdma_dynamic_routing` 与网卡地址）。工程问题从“能否直通”转向“在复杂 PCIe/NVLink 拓扑与多租户下如何稳定达到接近链路的带宽与尾延迟”。

**CXL 内存扩展与池化。** [CXL Consortium](source:cxl-consortium)（2026，标准/规范官网）推动的内存扩展、池化与一致性互联，目标是让内存像资源池一样分配；但延迟、带宽、故障隔离、QoS 与操作系统/虚拟化支持仍在成熟。对 LLM 系统，CXL 可能成为优化器状态、KV 池与数据集缓存的容量层，但是否值得取决于访问模式与预取。

**统一内存与近存。** [Grace Hopper 系统内存研究](source:grace-hopper-2024)（2024，ICPP 2024 会议论文）给出了统一页表、硬件寻址、缓存一致 NVLink-C2C 的早期量化，指出系统分配内存对多数应用有收益但页策略仍需调优。后续问题包括：更大容量下的页迁移、GPU 页错误处理、与 GDS 的协同、以及多租户隔离。

**KV/权重分层与压缩。** [KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本）把长上下文 KV 的带宽/容量问题系统化，区分量化、驱逐、分页、前缀缓存与异构分层五类方法；[LoomKV](source:loomkv-2026)（2026，预印本）用无损压缩把 BF16 KV 压到 0.71× 并接入 GPU–DRAM–SSD 分层，报告特定负载下 goodput 与 TTFT 改善；[SGLang HiCache](source:sglang-hicache-blog)（2025，技术博客）与 [CacheGen](source:cachegen-2024)（2023，同行评议，SIGCOMM 2024）分别探索多级 KV 缓存与 KV 压缩/流式传输。权重侧 [LLM in a Flash](source:llm-in-a-flash-2023)（2023，同行评议，ACL 2024）用闪存窗口化与行列打包缓解 DRAM 容量限制。它们的共同开放问题：压缩/分层的一致性与正确性、预取与命中率、跨请求共享的隔离、以及在不同 GPU/引擎/负载下的可复现对比。

**开放问题：** ① 如何在真实拓扑下自动选择 GDS 直通、动态路由、主机 staging 与 `O_DIRECT`/页缓存路径，并给出可验证的尾延迟保证？② CXL 内存池在训练/推理中应放什么状态，如何与 HBM/DRAM 形成自动分层？③ 统一内存与 GDS 的地址空间/迁移策略如何协同，避免“看似统一、实则拷贝”？④ KV 压缩/分层在长上下文、多租户与 Agent 负载下的命中率、精度与一致性如何保证？⑤ 多租户共享 NVMe/网络/CXL 的 QoS、隔离与公平性；⑥ 存储侧计算（在存储/DPU 上做校验、解压、过滤）能否减少主机与 GPU 的数据量？⑦ 能耗与成本：每字节搬运的能耗与带宽增长不匹配，分层/压缩的收益应如何计入 TCO？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：GDS 的直通路径与 `read()+cudaMemcpy` 有什么区别？为什么说它不一定带来 2 倍加速？** GDS 用 cuFile 让存储设备/NIC 与 GPU 内存直接 DMA，绕过 CPU 内存的 bounce buffer，减少一次拷贝、CPU 介入与延迟；旧路径要把数据先读进主机内存再拷贝到 GPU。若旧路径两段串行且存储与 GPU 链路带宽相近，GDS 理论上接近 2 倍；若存储链路是瓶颈或旧路径已并行流水，吞吐收益接近 1；小传输的延迟与 CPU 节省可能更明显。收益依赖拓扑、对齐、文件系统和驱动。

**2. 计算：$S=16$ GB，存储 6 GB/s、主机→GPU 25 GB/s。串行旧路径与 GDS 各需多久？若旧路径两段完全流水呢？** 串行旧路径 $16/6+16/25=2.667+0.640=3.307$ s；GDS 直通受存储限制 $16/6=2.667$ s，加速比约 1.24。若两段流水，旧路径 $\max(2.667,0.640)=2.667$ s，与 GDS 吞吐相同；此时 GDS 的收益在 CPU 占用、延迟与避免内存流量，而非吞吐。

**3. 计算：128K token 的 70B BF16 GQA KV cache 约 42 GB，分别在 HBM 3.35 TB/s、PCIe 5.0 63 GB/s、NVMe 7 GB/s 下每 token 读取的带宽下界是多少？LoomKV 0.71× 压缩后呢？** HBM：$42/3350\approx0.0125$ s=12.5 ms；PCIe：$42/63=0.667$ s；NVMe：$42/7=6.0$ s；压缩后 29.8 GB：PCIe 0.473 s、NVMe 4.26 s、HBM 8.9 ms。因此活跃长上下文 KV 不能在 SSD 上逐 token 流式读取，分层应服务于前缀复用/冷序列/容量；压缩能省容量并等比例降带宽，但不改变数量级。

**4. 设计：一个训练任务要写 980 GB 检查点，集群 64 节点、每节点 8 卡、4 块 NVMe（28 GB/s/节点）、对象存储 10 GB/s。请设计 I/O 路径，并说明 GDS、`O_DIRECT`、pinned memory 与 manifest 各起什么作用。** 优先分层：GPU 张量按 4 KiB 对齐、合并大块；用 GDS `cuFileWriteAsync`（或普通路径的 D2H 到 pinned buffer 再写）把每节点约 15.3 GB 写到本地 NVMe，约 0.55 s，训练停顿约 0.6–1 s；后台从本地 NVMe 读并按 [缓存、打包与预取调度](unit:sys.hw.storage.caching) 的分片/manifest 上传对象存储（980 GB/10 GB/s=98 s）；所有 shard 上传完、校验和与全局步写入 manifest 后原子更新 `latest`，保留最近 K 个。`O_DIRECT` 用于绕开页缓存、满足直通对齐；pinned memory 在无 GDS 时保证 D2H 异步且不被换出；GDS 省掉主机往返但不会缩短 98 s 的上传；manifest 提供多对象检查点的原子提交与可校验恢复。

**5. 诊断：`cuFileRead` 在 16 GB 权重加载上只跑到约 5 GB/s，而 NVMe 单盘 7 GB/s、GPU PCIe 63 GB/s；`gdscheck -p` 显示配置正常。可能的原因与验证？** 先确认是否真的直通：日志/计数器/回退比例；检查偏移与大小是否 4 KiB 对齐、是否超过 BAR1、是否用了 `cudaMallocManaged`/系统内存；检查并发是否足够（GDS 不提升并发，需多流/多线程/多盘才能打满 x16）；检查 PCIe 拓扑（NVMe 与 GPU 是否同根端口/交换机、是否跨根端口 P2P、是否需要动态路由）；检查文件系统是否启用 GDS、是否是网络 FS 且网卡与 GPU 不共享 PCIe 树；检查请求大小是否太小、是否批量提交摊销开销；用 `cuFile` 的直通/回退统计与 NVMe 利用率、PCIe 计数器定位。若是单盘 7 GB/s、旧路径也受存储限制，5 GB/s 可能只是接近盘的实际有效带宽；若是回退或对齐问题，则修复对齐/打包或路径配置。

## 参考资料

- [NVIDIA GPUDirect Storage Overview Guide](source:gpudirect-storage-docs)：官方文档（2026）；直通路径、cuFile API、`O_DIRECT`、兼容回退、动态路由与 cuFile 配置。
- [CXL Consortium](source:cxl-consortium)：标准/规范官网（2026）；内存扩展、池化与一致性互联。
- [Grace Hopper 系统内存研究](source:grace-hopper-2024)：会议论文（ICPP 2024）；统一页表、系统内存寻址与迁移。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026，arXiv:2609.30854）；权重与 KV 带宽、五类方法。
- [LoomKV](source:loomkv-2026)：预印本（2026）；无损 KV 压缩与 GPU–DRAM–SSD 分层。
- [SGLang HiCache](source:sglang-hicache-blog)：技术博客（2025）；多级 KV 缓存与存储后端。
- [LLM in a Flash](source:llm-in-a-flash-2023)：同行评议（ACL 2024）；闪存/SSD 权重流式加载。
- [CacheGen](source:cachegen-2024)：同行评议（SIGCOMM 2024）；KV 压缩与流式传输。
- [ZeRO-Infinity](source:zero-infinity)：同行评议（SC 2021）；GPU/CPU/NVMe 层级显存与预取。

## 覆盖检查与边界

本单元覆盖 `sys.hw.storage.gds` 的 5 个要点：① GDS 的 DMA 路径、兼容文件系统/驱动与回退条件，以及与 `read()+H2D` 的带宽/CPU 占用对比（路径表、时间模型与手算）；② 训练检查点“本地 NVMe 暂存 + 异步上传对象存储”的 I/O 路径与 GDS 的作用边界（机制与 70B 算例）；③ CXL 内存扩展/池化与 Grace Hopper 统一页表的容量/带宽/延迟特征（推导与对照表）；④ KV/权重到 DRAM/SSD 的分层 offload：预取、命中率、一致性（KV 公式、每 token 链路下界、LoomKV/LLM in a Flash/HiCache/CacheGen 的定位）；⑤ 与 `O_DIRECT`、pin memory、异步拷贝的配合及多租户隔离（机制、误区与问答）。

边界划分：存储层次、容量/带宽/延迟与 offload 条件在 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；检查点的打包、暂存、manifest、原子提交与恢复模型在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)；并行文件系统架构、分片流式与数据加载 worker 调度在 [数据加载管线与预取](unit:sys.hw.storage.dataloading) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)。KV 缓存管理、淘汰策略与调度归 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)，端侧 offload 归 [Offload 与内存层级](unit:sys.inf.edge.offload)；集群调度、故障、检查点政策与弹性归 [集群调度、容错与检查点](topic:sys.train.cluster)；数据清洗/配比/packing 归 [数据预处理与加载系统](topic:sys.train.data)；GPU 内部存储层次归 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；NIC↔GPU 的网络直通归 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)。
