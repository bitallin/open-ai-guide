---
uid: sys.train.communication.transport
kind: unit
title: "NCCL 传输层、NVLS/SHARP 与 NVSHMEM"
description: "把算法落到字节通道：讲清 NCCL 的 P2P/SHM/NET 传输、算法/协议与 NVLS/SHARP 开关、IB 与 RoCE 拥塞控制、GPUDirect、NVSHMEM 单边通信与持久内核，并手算 IB/RoCE 与 NVLS 的时延带宽。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

算法决定“每个 rank 发多少字节、分多少步”，实现层决定这些字节怎样离开 GPU：走节点内 P2P，还是经 PCIe 到网卡；用 InfiniBand 的信用流控，还是 RoCEv2 的 PFC/ECN；由主机为每个集合启动一次 NCCL 内核，还是由 GPU 自己在持久内核里用 NVSHMEM 单边写过去。同一份 Ring 字节公式，落到不同传输与算法选择上实测可能差一个数量级：8 卡 NVSwitch 域内，NVLS 让交换层直接归约并多播，每卡每方向流量从 Ring 的 $\frac{2(N-1)}{N}M$ 降到接近 $M$；跨节点时不开 GPUDirect 会在主机内存多绕一次 PCIe；小消息时主机 launch 与网络固定延迟决定一切。

本单元回答：NCCL 怎样为每一跳选择 P2P、SHM 或 NET，以及 `NCCL_ALGO`、`NCCL_PROTO`、`NCCL_TOPO_FILE` 如何限制候选；NVLS（NVSwitch SHARP 多播）与 InfiniBand SHARP 需要什么硬件、插件与版本前提；IB 与 RoCEv2 的流控、拥塞控制、ECMP 哈希与多 QP 如何决定时延/带宽交叉点；GPUDirect、NVSHMEM、DeepEP 与持久内核怎样与 NCCL 互补、又付出什么 SM 与内存代价。学完你应能：

1. 说明一跳的传输选择与 `NCCL_P2P_*`、`NCCL_SHM_*`、`NCCL_IB_*`、`NCCL_NET_GDR_LEVEL` 的作用，区分传输、协议与算法；
2. 推导 Ring/Tree 切换规模与 NVLS 相对 Ring 的收益，列出 NVLS/SHARP 的硬件与插件前提；
3. 解释 IB/RoCEv2 的流控、拥塞控制、多 QP/多轨差异，手算 400G IB 与 800G RoCE 的交叉点；
4. 推导 GPUDirect 的 PCIe 瓶颈与额外拷贝代价；
5. 说明 NVSHMEM 的对称堆、put/get、quiet/fence 与 signal/wait 语义，比较它与 NCCL 的启动开销与编程复杂度，判断持久内核/设备侧通信何时值得。

## 先修与直觉

先修：[集合通信原语与字节](unit:sys.train.communication.collectives) 的 $\alpha$-$\beta$ 模型，[通信域与拓扑](unit:sys.train.communication.topology) 的通信域/通道与 rank 映射，[压缩与低精度同步](unit:sys.train.communication.compression) 的压缩边界，[计算-通信重叠](unit:sys.train.communication.overlap) 的 SM/带宽争用，以及 [RDMA 与 InfiniBand](unit:sys.hw.accelerators.rdma) 中 QP、MR、单边读写与 PFC/ECN 的定义。

把集合通信想成“跨城运货”：算法是货运计划，传输是选择“哪扇门、哪条路”。节点内走 P2P（NVLink/PCIe 直接 DMA）或 SHM（共享内存）；跨节点走 NET（网卡上的 IB/RoCE verbs）。网卡离 GPU 足够近时，数据经 GPUDirect RDMA 从显存直达网卡，否则先经主机内存中转。NCCL 按消息大小与拓扑在 Ring、Tree、NVLS、CollNet 等算法和 LL、LL128、Simple 等协议间选择，传输层负责每一跳的搬运与 flag。NVLS 让 NVSwitch 在域内做“求和 + 多播”；SHARP 把求和放进 InfiniBand 交换机；NVSHMEM 把各 GPU 显存映射成全局地址空间，GPU 线程可直接对远端地址 `put/get` 并发信号，不需要主机为每条消息启动内核。

边界：P2P 不一定比 SHM 快；GPUDirect 受 PCIe 带宽与同域约束；NVLS/SHARP 依赖硬件、插件与版本，不可用时回退 Ring/Tree；设备侧通信省去启动开销，却把同步、内存一致性与 SM 占用交给程序员。**算法、协议、传输三者常被混淆**：`NCCL_ALGO` 选聚合模式，`NCCL_PROTO` 选收发协议，P2P/SHM/NET 才是搬运路径；NVLS 是算法/网内路径，不是“传输协议”。

## 定义、符号与假设

| 术语 | 含义与边界 |
| --- | --- |
| P2P / SHM / NET | NCCL 三类基础传输：节点内 GPU 直连、节点内共享内存、跨节点网络（IB/RoCE verbs 或回退 TCP） |
| 算法/协议 | Ring、Tree、NVLS、CollNet（SHARP）等聚合模式；LL、LL128、Simple 三种协议；由 `NCCL_ALGO`/`NCCL_PROTO` 限制候选 |
| NVLS / SHARP | NVLS 是 NVSwitch 域内用 SHARP 单元归约与多播的集合算法路径；SHARP 是 IB 交换机内聚合，NCCL 经 CollNet 使用，需交换机、库/daemon 与插件 |
| GPUDirect RDMA | 网卡经 PCIe 直接读写 GPU HBM；`NCCL_NET_GDR_LEVEL` 控制可用距离 |
| NVSHMEM | 分区全局地址空间的 GPU 发起单边通信库：对称堆、put/get、quiet/fence、signal/wait |
| 持久内核 | 长期驻留 GPU、在内部轮询通信并由计算填充的内核，避免每消息 launch |

| 符号 | 含义与口径 |
| --- | --- |
| $M,N,\gamma$ | 消息字节、通信域 rank 数、树形相对 Ring 的带宽惩罚（$M^*$ 为切换规模） |
| $B_{\text{line}},B_{\text{eff}}$ | 单向线速与有效带宽；$B_{\text{eff}}=\eta B_{\text{line}}$；400 Gb/s $=50$ GB/s，800 Gb/s $=100$ GB/s |
| $\alpha,\beta$ | 每步固定延迟与每字节时间（$\beta=1/B$），示例假设 |
| $t_{\text{launch}},\alpha_{\text{dev}}$ | 主机每调用启动/同步开销、设备侧发起一次 put/signal 的开销 |
| $B_{\text{PCIe}}$ | PCIe 单向带宽（PCIe 4.0 x16 约 32 GB/s，5.0 x16 约 64 GB/s，示例规格） |

**协议口径**：LL 面向极小消息，每数据单元附内联 flag（有效载荷约一半）；LL128 每 128 字节带 16 字节 flag（约 87.5%）；Simple 用较大 FIFO，协议开销最低，适合大消息。NVLS 需要支持 SHARP 的 NVSwitch（Hopper 第三代起，见 [NVIDIA Hopper 架构博客](source:hopper-blog)）与较新的 NCCL；SHARP 需要支持 SHARP 的 IB 交换机、主机端 SHARP 服务/库与 NCCL 的 SHARP/CollNet 插件。下文延迟与效率（IB 2 µs/$\eta=0.95$、RoCE 5 µs/$\eta=0.90$、NVLink 450 GB/s）均为示例假设，须用 `nccl-tests`、perftest 或 profiler 校准。

## 机制推导：传输路径、IB/RoCE 与 GPUDirect

**1. 一跳如何选传输。** NCCL 为每条通道的每对相邻 rank 建连接：同节点且 P2P 可用时优先 P2P（NVLink/PCIe DMA），否则 SHM；跨节点走 NET（IB/RoCE verbs）。NET 为每对 rank 建一个或多个 QP，由主机 proxy 线程推进；GPU 与网卡满足条件时启用 GPUDirect（GDR），否则经主机 pinned 缓冲中转。`NCCL_P2P_DISABLE`、`NCCL_SHM_DISABLE`、`NCCL_IB_DISABLE` 用于排障但会强制走更慢路径；`NCCL_P2P_LEVEL`、`NCCL_NET_GDR_LEVEL` 控制可用距离；`NCCL_IB_HCA`、`NCCL_IB_GID_INDEX`、`NCCL_SOCKET_IFNAME` 选网卡、RoCE GID 与控制面接口。

**2. 算法与协议选择。** NCCL 按消息大小、拓扑与硬件在候选中选择。设 Ring 与 Tree 每卡字节相同、Tree 用 $2\log_2 N$ 步而 Ring 用 $2(N-1)$ 步；若 Tree 有效带宽比 Ring 差惩罚因子 $\gamma>1$，则

$$
T_{\text{ring}}=2(N-1)\alpha+\frac{2(N-1)}{N}\beta M,\qquad
T_{\text{tree}}\approx2\log_2 N\,\alpha+\gamma\frac{2(N-1)}{N}\beta M,
$$

令二者相等得切换规模

$$
M^*=\frac{N\big(N-1-\log_2 N\big)\alpha}{(\gamma-1)(N-1)\beta}.
$$

$N=8$、$\alpha=10\ \mu$s、$B=50$ GB/s、$\gamma=1.5$ 时 $M^*\approx4.57$ MB；$N=64$ 时约 $57.9$ MB。小消息用 Tree（常配 LL/LL128），大消息用 Ring（常配 Simple）；阈值随版本、硬件与拓扑变化，以 `NCCL_DEBUG=INFO` 与实测为准。`NCCL_ALGO`、`NCCL_PROTO` 只限制候选，硬件不满足或启发式认为不划算时回退；`NCCL_TOPO_FILE` 用于覆盖探测拓扑（见 [通信域与拓扑感知调度](unit:sys.train.communication.topology)）。

**3. NVLS：交换层归约与多播。** NVLS 让每个 GPU 把数据送到 NVSwitch 交换层一次，由 SHARP 单元归约后多播回所有 GPU；以 AllReduce 为例，每卡每方向字节从 Ring 的 $\frac{2(N-1)}{N}M$ 降为接近 $M$：

$$
T_{\text{NVLS}}\approx2\alpha_{\text{nvls}}+\beta M,\qquad
\frac{T_{\text{ring}}}{T_{\text{NVLS}}}\longrightarrow\frac{2(N-1)}{N}\quad(M\text{ 很大时}).
$$

$N=8$ 时带宽项最多省 1.75 倍，大 $N$ 接近 2 倍；NVLS 只需一两步而非 $2(N-1)$ 步，并把归约从计算 SM 卸到交换层。`NCCL_NVLS_ENABLE` 一类开关控制该路径；默认值与支持的集合随版本变化，硬件不满足或消息不划算时回退 Ring/Tree。

**4. SHARP：把归约放进 IB 网络。** SHARP 在 InfiniBand 交换机中设聚合节点，数据沿聚合树上传、交换机内求和再向下广播；端点每卡送出一次、收到结果一次，核心流量更少。它需要支持 SHARP 的交换机、SHARP 服务/库与 NCCL 插件（CollNet 路径，常用 `NCCL_COLLNET_ENABLE` 开关），因此**不是装好 NCCL 就默认走 SHARP**；低精度归约的舍入与支持类型需按版本和硬件验证。NVLS/SHARP 都不消除端点慢卡，同步集合通信仍由最慢 rank 决定（见 [通信域与拓扑感知调度](unit:sys.train.communication.topology)）。

**5. IB 与 RoCEv2。** IB 在链路层用基于信用的流控，发送方拿到接收方缓冲信用才发，正常不因接收缓冲溢出丢包；交换机支持自适应路由、虚拟通道、QoS 与 SHARP。RoCEv2 把 RDMA 承载在 UDP/IP 以太网上：以太网默认可丢包，需要 PFC 做无损（暂停帧背压）或 ECN + DCQCN/延迟型拥塞控制（如 Swift）；ECMP 按五元组哈希选路，多 QP 可能撞到同一路径。工程应对包括：每对 GPU 建多条流（Llama 3 报告 16 条/对，配合 E-ECMP 与深缓冲 spine，[Llama 3](source:llama3-2024)，技术报告，2024）、multi-rail/多平面与自适应路由（[MegaScale 万卡实践](source:megascale)，同行评议，NSDI 2025）、以及面向 AI 的 [UEC 规范](source:uec-spec)（标准，2025）。IB 的信用流控只保证链路不丢包，不消除多对一 incast 的排队与慢节点（细节见 [RDMA 与 InfiniBand](unit:sys.hw.accelerators.rdma)）。

**6. GPUDirect RDMA 与 PCIe 约束。** 无 GPUDirect 时路径为 GPU HBM → PCIe → 主机内存 → PCIe → 网卡；开启后为 GPU HBM → PCIe → 网卡。无 GPUDirect 的额外拷贝时间约

$$
T_{\text{noGDR}}\approx T_{\text{GDR}}+\frac{2M}{B_{\text{PCIe}}},
$$

GPUDirect 路径本身受 $\min(B_{\text{line}},B_{\text{PCIe}})$ 限制。PCIe 4.0 x16（32 GB/s）配 400G 网卡（50 GB/s）时，启用 GPUDirect 仍被 PCIe 限在 32 GB/s，不启用时两次额外拷贝使有效吞吐上限约 16 GB/s；需 PCIe 5.0 x16（64 GB/s）或更宽链路才让 400G 接近线速。GPUDirect 还要求 GPU 与网卡同 PCIe 交换域、ACS 允许 P2P、加载 `nvidia-peermem`/dmabuf，并用 `NCCL_NET_GDR_LEVEL` 允许相应距离；否则退回主机缓冲。

**7. NVSHMEM：GPU 发起的单边通信。** NVSHMEM 给每个处理单元（PE，通常为 GPU）一个对称堆地址空间：各 PE 以相同大小分配并交换基址（`nvshmem_malloc`），之后可对远端地址执行单边 `put/get`（如 `nvshmem_putmem_nbi`），不需要对端 CPU/GPU 线程配合。可见性由内存序与显式同步保证：put 后调用 `nvshmem_fence`/`nvshmem_quiet` 确保排序/完成，再发 signal；消费方 wait 到信号后读取。NVSHMEM 支持 NVLink 与 RDMA 后端。与 NCCL 的对比：NCCL 由主机发起每个集合、内置 Ring/Tree/NVLS 算法、集合语义强；NVSHMEM 可由 GPU 线程直接发起，适合在持久内核中把通信与计算交错，但只给原语，集合调度由程序员/库实现，需显式 fence/quiet 与信号计数，易出现数据竞争、缓冲复用错误与死锁，对称堆还需一致分配与注册/固定内存。

启动开销：主机发起每消息 $t_{\text{launch}}+\alpha_{\text{net}}+M/B_{\text{eff}}$，设备侧发起 $\alpha_{\text{dev}}+\alpha_{\text{net}}+M/B_{\text{eff}}$。小消息时 $t_{\text{launch}}$（数微秒到数十微秒，因系统而异）占主导，设备侧才显必要；大消息时带宽项主导。因此 NVSHMEM 的优势是小消息、不规则模式、需与计算深度交叠的场景（MoE dispatch/combine、细粒度 all-to-all）；大块规则集合仍常由 NCCL 的 Ring/NVLS/SHARP 完成。

**8. DeepEP、持久内核与 SM 争用。** DeepEP 面向专家并行提供高吞吐与低延迟两套 all-to-all 内核：前者优化大块传输，后者用设备侧细粒度通信降低延迟并支持与计算重叠；它使用 NVLink 与 RDMA 路径（[DeepEP 仓库](source:deepep-repo)，开源项目，2025）。KOSMOS 提出自调度持久内核，在长期驻留的内核中轮询计算与通信就绪状态并按需切换（[KOSMOS](source:kosmos-2026)，预印本，2026）；FSDP 通信终局把参数 AllGather 交给 Copy Engine、RDMA 与 NVSwitch，减少对计算 SM 的占用（[FSDP 通信终局](source:fsdp-comm-2026)，预印本，2026）。代价是 SM 与带宽占用：若计算可用 $S$ 个 SM、通信常驻 $S_c$ 个，理想线性缩放下减速约

$$
\frac{S}{S-S_c},
$$

例如 132 个 SM 中用 16 个做通信，减速约 $132/116\approx1.14$；通信的 HBM 流量若与计算竞争会进一步拉长计算（见 [计算-通信重叠](unit:sys.train.communication.overlap)）。用 Copy Engine 或网卡卸载可避免占 SM，但引入额外同步与延迟。

## 流程与复杂度

NVSHMEM 风格的单边 all-to-all/邻居交换如下，展示对称堆、put、quiet、signal 与 wait 的配合：

```text
输入: PE 数 P, 本 PE 发送分片 send[dst], 对称堆基址表 base[0..P)
输出: 所有 PE 收到应得数据; 本 PE 的 recv 就绪
1  在对称堆分配 recv[0..P) 与 send[0..P); 交换 base 与偏移
2  for dst in 0..P-1, dst != self:
3      nvshmem_putmem_nbi(recv_self_from_pe[dst], send[dst], len[dst], dst)
4  nvshmem_quiet()                       # 保证本地 put 对目标可见
5  for dst in 0..P-1, dst != self:
6      nvshmemx_signal_op(peer_signal[dst], 1, ADD, dst)
7  nvshmem_wait_until(local_signal == P-1)   # 等待所有对端
8  nvshmem_fence()
9  使用 recv; 完成后按需复用缓冲
```

**复杂度**：每 PE 发起 $O(P)$ 次 put 与 $O(P)$ 次 signal，数据量 $O(M)$，内存 $O(M)$ 对称堆；每轮一次同步。与 NCCL 集合相比省掉主机启动与全局算法调度，但把同步计数、缓冲复用与“所有 PE 按约定顺序调用”的责任交给调用者；某个 PE 延迟到达会拉长等待，因此设备侧通信也需与负载均衡、慢卡治理配合。

## 手算示例：IB 与 RoCE 交叉、NVLS 与 PCIe

**算例一：400G IB 与 800G RoCE 的时延/带宽交叉。** 400 Gb/s 单向 50 GB/s。设 400G IB $\alpha=2\ \mu$s、$\eta=0.95$（$B=47.5$ GB/s）；400G RoCE $\alpha=5\ \mu$s、$\eta=0.90$（45 GB/s）；800G RoCE 线速 100 GB/s、$\eta=0.90$（90 GB/s）、$\alpha=5\ \mu$s。$T(M)=\alpha+M/B_{\text{eff}}$。

$M=4$ KiB：IB $2+4096/47.5\times10^9=2.086\ \mu$s；400G RoCE $5.091\ \mu$s；800G RoCE $5.046\ \mu$s，IB 快约 $2.42\times$。$M=64$ MiB $=67{,}108{,}864$ B：IB $1.415$ ms；400G RoCE $1.496$ ms（慢约 5.8%）；800G RoCE $0.751$ ms（快 $1.88\times$）。

交叉点：$M^*=(\alpha_{\text{800R}}-\alpha_{\text{IB}})/(1/B_{\text{IB}}-1/B_{\text{800R}})=3\times10^{-6}/(2.105\times10^{-11}-1.111\times10^{-11})\approx302$ kB。小于它 400G IB 更快，大于它 800G RoCE 更快（按示例参数）；真实选择还要叠加拥塞、运维与成本。

**算例二：8 卡 NVSwitch 域内 Ring 与 NVLS。** $M=128$ MiB $=134{,}217{,}728$ B，NVLink 4 单向 $B=450$ GB/s，$\alpha_{\text{ring}}=10\ \mu$s、$\alpha_{\text{nvls}}=5\ \mu$s。Ring 每卡每方向 $1.75M=234.9$ MB，带宽 $0.522$ ms 加延迟 $0.14$ ms，共 $0.662$ ms；NVLS 每方向 $M=134.2$ MB，带宽 $0.298$ ms 加两步延迟 $0.01$ ms，共 $0.308$ ms，比值约 $2.15\times$。缩到 $1$ MB：Ring $143.9\ \mu$s、NVLS $12.2\ \mu$s（约 $11.8\times$），说明小消息上步数与固定延迟比字节更重要；真实 NCCL 是否启用 NVLS 仍取决于实现与启发式。

**算例三：GPUDirect 的 PCIe 账。** $M=1$ GiB，PCIe 4.0 x16 单向 32 GB/s：仅 PCIe 搬运需 $1.074/32=33.55$ ms，高于 400G 线速的 $21.47$ ms；启用 GPUDirect 后瓶颈在 PCIe，换 PCIe 5.0 x16 才让网络成为主项；未启用且多两次 PCIe 拷贝则额外约 $67.1$ ms。

## 变体、比较与权衡

| 传输/路径 | 机制 | 启动/延迟 | 带宽上限 | 前提与代价 |
| --- | --- | --- | --- | --- |
| P2P | GPU 间直接 DMA（NVLink/PCIe） | 低 | NVLink 或 PCIe | 同节点、P2P 可用；PCIe 拓扑差时可能慢于 SHM |
| SHM | 经主机共享内存中转 | 中 | 主机内存/PCIe | 同节点、P2P 不可用或禁用时 |
| TCP socket | 主机内核协议栈 | 高（数十 µs 级） | 低（CPU/内核瓶颈） | `NCCL_IB_DISABLE=1` 回退；仅兜底 |
| IB verbs | RC QP + 信用流控 + 自适应路由 | 低（约 2 µs 级示例） | 线速 $\eta$ | 专用 IB 网络、HCA；SHARP 另需插件 |
| RoCEv2 | RDMA over UDP/IP 以太网 | 中（约 5 µs 级示例） | 线速 $\eta$ | 无损以太网或拥塞控制、ECMP/多 QP 调优 |
| GPUDirect RDMA | GPU HBM ↔ PCIe ↔ NIC | 省主机往返 | $\min(B_{\text{line}},B_{\text{PCIe}})$ | 同 PCIe 域、ACS/peermem、`NCCL_NET_GDR_LEVEL` |
| NVSHMEM | 对称堆 + put/get + signal/wait | 设备侧低（无每消息 launch） | 取决于 NVLink/RDMA | 显式同步/栅栏、对称堆、调试难 |
| 持久内核 | 内核内轮询与调度通信 | 低启动、细粒度重叠 | 受 SM/带宽争用 | 占 SM、同步与正确性难、需硬件/驱动支持 |

| 参数/开关 | 作用 | 使用注意 |
| --- | --- | --- |
| `NCCL_ALGO` | 限制算法候选（Ring、Tree、NVLS、CollNet） | 只是限制；硬件不满足回退；强制不适合的算法可能更慢 |
| `NCCL_PROTO` | 限制协议候选（LL、LL128、Simple） | 小消息 LL/LL128、大消息 Simple 是常见起点 |
| `NCCL_TOPO_FILE` / `NCCL_TOPO_DUMP_FILE` | 覆盖/导出探测拓扑 | 容器/虚拟化误探测时用；写错会让环跨慢链路 |
| `NCCL_DEBUG` / `NCCL_DEBUG_SUBSYS` | 输出算法、通道、拓扑与网络初始化日志 | `NCCL_DEBUG=INFO` 配合 `INIT`/`GRAPH`/`NET` 定位 |
| `NCCL_P2P_DISABLE`、`NCCL_SHM_DISABLE`、`NCCL_IB_DISABLE` | 禁用 P2P/SHM/IB（IB 回退 TCP） | 仅隔离诊断；TCP 延迟与 CPU 开销高 |
| `NCCL_IB_HCA`、`NCCL_IB_GID_INDEX`、`NCCL_IB_QPS_PER_CONNECTION`、`NCCL_IB_SPLIT_DATA_ON_QPS` | 选 HCA/GID、增加或拆分 QP | 多轨映射必须一致；多 QP 让 ECMP 哈希到更多路径 |
| `NCCL_IB_ADAPTIVE_ROUTING`、`NCCL_NET_GDR_LEVEL`、`NCCL_SOCKET_IFNAME` | 自适应路由、GPUDirect 距离、控制面网卡 | 需网卡/交换机/版本支持；GDR 距离过大会引入慢 PCIe 路径 |

**如何选**：节点内优先 P2P，跨节点优先 IB/RoCE 并尽量启用 GPUDirect；小消息与低延迟敏感选 IB，大消息且以太网运维成熟、可多流/深缓冲/拥塞控制时选 RoCE（800G RoCE 在足够大消息上可能反超 400G IB）；同域大消息优先 NVLS（若支持），跨机大消息用 Ring，小消息用 Tree；规则大块集合用 NCCL，小消息/不规则/需设备侧深度重叠考虑 NVSHMEM/DeepEP，先确认 SM 与带宽预算。

## 常见误区、反例与失效条件

1. **误区：把 NVLS/SHARP 当作“传输层”，或把 `NCCL_ALGO` 当成传输开关。** 传输层是 P2P/SHM/NET、GPUDirect 与 QP；`NCCL_ALGO` 选聚合算法，`NCCL_PROTO` 选协议；NVLS/SHARP 是算法/网内归约路径，仍依赖 NVLink/NVSwitch 或 IB verbs 搬运字节。
2. **误区：装了 NCCL 就自动有 NVLS 与 SHARP。** NVLS 需支持 SHARP 的 NVSwitch 与相应版本；SHARP 需 IB 交换机、SHARP 服务/库与 NCCL 插件并通过 CollNet 开关启用；缺任一项会回退，以 `NCCL_DEBUG=INFO` 为准。`NCCL_ALGO` 只限制候选，不能强行启用不支持的路径。
3. **误区：400 Gb/s 网卡能跑 400 GB/s，或双向 800G 当单向用。** 400 Gb/s $=50$ GB/s 单向；800 Gb/s $=100$ GB/s 单向；厂商标称“双向”须除以 2 才能与 $B$ 比较。
4. **误区：IB 不丢包所以不需要拥塞控制，或 RoCE 与 IB 只差线速。** 信用流控只保证链路层不因缓冲溢出丢包；多对一 incast 仍会排队、反压与队头阻塞；RoCE 还要处理 PFC/ECN、ECMP 哈希、多 QP、深缓冲与多轨；Llama 3 的实践依赖流拆分、E-ECMP 与深缓冲 spine。
5. **误区：开了 GPUDirect 就一定能跑满网卡。** GPUDirect 只省主机中转，PCIe 4.0 x16 的 32 GB/s 仍低于 400G 的 50 GB/s；还需同 PCIe 域、ACS/peermem 等条件，否则会退回主机缓冲。
6. **误区：NVSHMEM/持久内核总比 NCCL 快。** 小消息、低延迟、与计算深度交织时省去 launch 可能更好；大块规则传输 NCCL 的 Ring/NVLS/SHARP 更成熟，NVSHMEM 还需自实现同步并占 SM。
7. **误区：Tree 总是延迟最优、NVLS 总是全面胜出。** Tree 在 $\alpha$ 主导时占优，大消息因 $\gamma>1$ 让位 Ring；NVLS 受 NVSwitch/版本约束，且不消除慢卡：同步集合通信仍由最慢 rank 决定（1024 卡、$p=10^{-3}$ 时约 64% 的步至少一张慢卡；见 [通信域与拓扑感知调度](unit:sys.train.communication.topology)）。
8. **失效条件**：容器/虚拟化中 NIC 或 PCIe 拓扑不可见、GPU 与 NIC 不同 PCIe 域、ACS 阻止 P2P 会退回主机路径；PFC 配置不当出现暂停帧风暴/headroom 不足丢包；ECMP 哈希碰撞与 QP 过少把流量挤到少数路径；NVSHMEM 缺少 quiet/fence 或信号计数不匹配会读到旧数据或死锁；持久内核占满 SM 时计算吞吐下降；NVLS/SHARP 的 FP16/FP8 归约可能有舍入差异。

## 2024 年后的前沿与开放问题

[NVIDIA NCCL 用户指南](source:nccl-docs)（官方文档，2025）持续更新算法、协议、拓扑与 NVLS/CollNet/IB 参数；[NVIDIA NVSHMEM](source:nvshmem-docs)（官方文档，2025）提供 GPU 发起单边通信与对称堆资料，是 DeepEP 类低延迟通信的基础。[DeepEP 仓库](source:deepep-repo)（开源项目，2025）给出面向专家并行的高低延迟两套 all-to-all 内核；[KOSMOS](source:kosmos-2026)（预印本，2026）用自调度持久内核把通信与计算放进同一内核；[FSDP 通信终局](source:fsdp-comm-2026)（预印本，2026）在 Copy Engine、RDMA 与 NVSwitch 上做布局感知集合通信。网络侧，[Llama 3](source:llama3-2024)（技术报告，2024）的 24K H100 RoCE 实践（400 Gb/s、三层 Clos、16 流/E-ECMP、深缓冲 spine）与 [MegaScale](source:megascale)（同行评议，NSDI 2025）的 12,288 GPU multi-rail 工程代表超大规模以太网路线的能力边界；[UEC](source:uec-spec)（标准，2025）提供开放以太网规范；[PRISM 网络恢复工作](source:prism-2026)（IEEE CLOUD 2026）研究训练网络故障恢复。

开放问题：① 设备侧通信的可编程性与安全——fence/信号抽象、死锁与故障恢复；② GPUDirect 之后的瓶颈——PCIe/NUMA/CXL 能否跟上 800G/1.6T；③ 以太网 vs InfiniBand——UEC 多路径与拥塞控制能否达到 IB 低尾延迟；④ 算法/协议/传输联合调优——`NCCL_ALGO`/`NCCL_PROTO`、多 QP/多轨与调度能否联合决策；⑤ 超节点边界——NVL72 域内 P2P/GPUDirect 与跨域 RDMA；⑥ 可观测性——从 NET/GDR 日志、QP 计数器到逐包时延定位尾延迟；⑦ 低精度网内归约的舍入一致性。

## 自测与面试追问

以下 4 题用于自测，并非企业真题。

**1. 概念：P2P、SHM、NET、GPUDirect、NVSHMEM、NVLS 各在哪一层？** P2P/SHM/NET 是 NCCL **传输路径**；GPUDirect RDMA 是 NET 路径中网卡直访 GPU HBM 的优化；NVSHMEM 是 GPU 发起的单边通信库；NVLS 是 NVSwitch 域内的**集合算法/网内归约路径**，SHARP 是 IB 上的对应能力；`NCCL_ALGO`/`NCCL_PROTO` 选算法与协议。

**2. 推导：400G IB（2 µs、η=0.95）与 800G RoCE（5 µs、η=0.9）在 4 KiB 与 64 MiB 谁快？交叉点？** 4 KiB：IB $2.086\ \mu$s，RoCE $5.046\ \mu$s，IB 快约 $2.42\times$。64 MiB：IB $1.415$ ms，RoCE $0.751$ ms，RoCE 快 $1.88\times$。交叉点 $M^*\approx302$ kB：小于它 IB 更快，大于它 800G RoCE 更快（按示例参数）。

**3. 应用：大消息 AllReduce 日志显示回退到 Tree，可能原因？** 查 NVLS/SHARP 可用性（NVSwitch 型号、NCCL 版本、`NCCL_NVLS_ENABLE`/`NCCL_COLLNET_ENABLE`、SHARP 插件与 daemon）；看 `NCCL_ALGO` 是否排除 Ring/NVLS；看拓扑探测或 `NCCL_TOPO_FILE` 是否有误；看消息大小/通道数是否触发 Tree 启发式。用 `NCCL_DEBUG=INFO` 的 INIT/GRAPH 日志与 `NCCL_TOPO_DUMP_FILE` 核对。

**4. 设计：MoE all-to-all 每层需低延迟且要与计算重叠，如何在 NCCL 与 NVSHMEM/DeepEP 间选？** 先估每层 token 数、单 token 字节与可重叠窗口：消息大且模式固定时 NCCL/NVLS 或 DeepEP 高吞吐内核即可；每层小消息多、需与专家 GEMM 细粒度交织且能容忍对称堆与显式同步时，考虑 NVSHMEM/DeepEP 低延迟模式，并核算持久内核占用的 SM 与 HBM 带宽（$S/(S-S_c)$）。保留 NCCL 作为大消息/回退方案，在目标集群实测 p99 与 step time。

## 参考资料

- [NVIDIA NCCL 用户指南](source:nccl-docs)：官方文档（2025，一手）；算法、协议、传输、拓扑与 `NCCL_ALGO`/`NCCL_PROTO`/`NCCL_IB_*`/`NCCL_NET_GDR_LEVEL`。
- [NVSHMEM](source:nvshmem-docs)：官方文档（2025，一手）；对称堆、单边通信、GPU 发起通信与信号/栅栏接口。
- [NVIDIA InfiniBand Networking](source:infiniband-page)：官方产品文档（2025，一手）；IB 的 QoS、拥塞控制、自适应路由与 SHARP。
- [NVIDIA RDMA Aware Programming Guide](source:rdma-docs)：官方文档（2025，一手）；verbs、QP/MR、GPUDirect RDMA 与 RoCE。
- [Llama 3](source:llama3-2024)：技术报告（2024）；24K H100 RoCE、400 Gb/s、16 流/E-ECMP、深缓冲 spine 与无 DCQCN 实践。
- [MegaScale](source:megascale)：同行评议（NSDI 2025）；12,288 GPU 的 multi-rail、拥塞控制、慢节点与 MFU。
- [DeepEP 仓库](source:deepep-repo)：开源项目（2025）；专家并行高低延迟 all-to-all 内核与 NVLink/RDMA 路径。
- [KOSMOS](source:kosmos-2026)：预印本（2026）；自调度持久内核实现通信-计算重叠。
- [FSDP 通信终局](source:fsdp-comm-2026)：预印本（2026）；Copy Engine、RDMA 与 NVSwitch 上的布局感知集合通信。
- [UEC Specification](source:uec-spec)：标准（2025）；面向 AI/HPC 的开放以太网规范。

## 覆盖检查与边界

本单元覆盖“NCCL 传输层、NVLS/SHARP 与 NVSHMEM”的要点：NCCL 的 ring/tree/NVLS 算法与 `NCCL_ALGO`、`NCCL_PROTO`、`NCCL_TOPO_FILE` 等拓扑覆盖参数` 等参数（给出 Ring/Tree 切换阈值与协议口径，拓扑探测/rank 映射归 [通信域与拓扑感知调度](unit:sys.train.communication.topology)）；NVLS multicast 与 SHARP 需硬件/插件支持、并非自动启用（NVSwitch 型号、NCCL 版本、`NCCL_NVLS_ENABLE`、`NCCL_COLLNET_ENABLE`、SHARP 插件/daemon、回退与日志）；NVSHMEM 的 GPU 发起单边通信与低延迟 all-to-all（对称堆、put/get、quiet/fence、signal/wait，与 NCCL 的对比与适用条件）；rail-optimized/multi-rail、多 QP、ECMP 哈希、拥塞控制（传输参数与流控角度）；持久内核/设备侧通信与计算重叠对 SM 与带宽的争用（KOSMOS、FSDP 通信终局、$S/(S-S_c)$）。DeepEP 的 dispatch/combine 字节与负载均衡细节归 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)，本单元只从传输路径角度讨论。

边界：通信域、rank 映射与拓扑感知调度归 [通信域与拓扑感知调度](unit:sys.train.communication.topology)；Ring/Tree 字节与 ZeRO/FSDP 流量归 [集合通信原语](unit:sys.train.communication.collectives)；压缩归 [压缩与低精度同步](unit:sys.train.communication.compression)；重叠与 1F1B 归 [计算-通信重叠](unit:sys.train.communication.overlap)；RDMA verbs、QP/MR、GPUDirect 路径与 PFC/ECN 基础归 [RDMA 与 InfiniBand](unit:sys.hw.accelerators.rdma)；Clos、超额订阅与 rail 物理设计归 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)；NVLink/NVSwitch 规格归 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)。本单元只讲训练通信栈怎样把字节送出去，以及算法/协议参数、网内归约与设备侧通信的收益与代价。
