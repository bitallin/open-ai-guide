---
uid: sys.hw.accelerators.rdma
kind: unit
title: InfiniBand、RoCE 与 RDMA
description: 从 RDMA verbs 与队列对的用户态单边读写出发，解释 GPUDirect RDMA 如何让网卡直访 GPU HBM，并比较 InfiniBand、RoCEv2 的无损网络机制、UEC 与 CXL 的定位与边界。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

训练一个千亿参数模型时，单层张量并行的 AllReduce 可能只占几百微秒，而跨节点梯度同步、流水线激活传输与专家并行的 All-to-All 会在每步反复发生。若这些通信走普通 TCP/IP，发送方要把数据从 GPU 显存拷到主机内存、经过内核协议栈交给网卡，接收方再反向拷贝一遍；每次系统调用、上下文切换与内存拷贝都增加延迟并占用 CPU。RDMA（remote direct memory access）允许网卡在获得远端内存密钥后直接读写对端内存，**绕过内核与主机内存**；GPUDirect RDMA 再把“对端内存”换成 GPU 的 HBM，让 InfiniBand/RoCE 网卡直接访问显存。于是关键问题变成：如何在一个会丢包、会拥塞、由多厂商设备组成的网络上，以微秒级延迟和数百 Gb/s 的端口带宽安全完成这种直接内存访问？

本单元回答：RDMA 的 verbs、队列对（queue pair, QP）、完成队列（completion queue, CQ）与内存注册（memory region, MR）如何工作；单边读写与双边 send/recv 的语义差别；GPUDirect RDMA 的硬件路径与 PCIe/网卡约束；InfiniBand 为什么天然无损并支持自适应路由与 SHARP；RoCEv2 为什么依赖 PFC/ECN；UEC 1.0/1.1 与 CXL 解决什么问题；GPUDirect RDMA 与 GPUDirect Storage 的区别，以及如何对 400G/800G 端口做定量估算。

学完本单元，你应能：

1. 画出 RDMA 单边写与双边发送的流程，说明 CPU、网卡、内存各自的角色与复杂度。
2. 解释 GPUDirect RDMA 的 PCIe 直通路径，并用 $\min(B_{\text{NIC}},B_{\text{PCIe}})$ 判断瓶颈。
3. 比较 InfiniBand 与 RoCEv2 在流控、路由与拥塞控制上的机制差异，说明 PFC/ECN 的必要性、代价与失效模式。
4. 区分 GPUDirect RDMA（NIC↔GPU HBM）、GPUDirect Storage（存储↔GPU HBM）与 CXL（内存扩展/池化），不把它们混为“都是 GPUDirect”。
5. 根据端口速率与消息大小计算 400G/800G 的传输时间、BDP 与 PFC headroom，并识别 bit/Byte、单向/双向的口径错误。

## 先修与直觉

先修包括 [计算机网络](topic:fnd.eng.networks) 的 TCP/IP、以太网交换与拥塞控制基础，[GPU 架构与性能模型](topic:sys.hw.gpu) 中的 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)，以及 [集合通信与重叠](topic:sys.train.communication) 中 AllReduce/AllToAll 的流量形态。NCCL 如何使用这些能力见 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)，本单元聚焦 RDMA 语义与网络协议本身。

直觉上，普通网络像寄快递：寄件人把包裹交到驿站（内核 socket 缓冲），驿站登记、分拣、转手，收件方的驿站再通知收件人来取；两端的 CPU 都要参与。RDMA 像双方仓库间装了直达传送带：网卡凭“远端地址 + 内存密钥（rkey）”把货直接放进对方货架，接收方 CPU 不需要签收。GPUDirect RDMA 把对方货架从主机内存换成 GPU 显存——传送带从网卡穿过 PCIe 直达 HBM，省掉了“GPU 显存 → 主机内存 → 网卡”的两次搬运。

RoCE 可以理解为“把传送带修在以太网公路上”：它复用便宜成熟的以太网交换机与运维体系，但以太网默认会丢包、会拥塞；要让传送带可靠，必须通过 PFC（priority flow control）与 ECN（explicit congestion notification）把网络配置成近似无损。InfiniBand 则是一条专用高速路，链路层用信用流控保证不丢包，交换机支持自适应路由与在网归约。

边界：RDMA 的“零拷贝、绕过内核”只描述数据路径，连接建立、内存注册、rkey 交换、完成轮询仍要 CPU；GPUDirect 需要驱动支持、内存注册与正确的 PCIe 拓扑；RoCE 的“无损”不是“不拥塞”，PFC 会把丢包换成暂停，可能带来队头阻塞甚至 PFC 风暴；UEC 与 CXL 也不是 RDMA 的简单替代，它们的目标层次不同。

## 严格定义、符号与假设

**定义（RDMA verbs）**：应用通过 verbs 接口向网卡提交工作请求（work request）。核心对象有：保护域（protection domain, PD）、内存区域（memory region, MR，注册后得到本地 lkey 与远端 rkey）、队列对（QP，含发送队列 SQ 与接收队列 RQ）与完成队列（CQ）。QP 的典型状态迁移为 RESET → INIT → RTR → RTS（可靠连接 RC 模式）。

**定义（单边与双边操作）**：单边操作由本端网卡直接读写远端内存，远端不感知（RDMA READ/WRITE）；双边操作需要远端预先在 RQ 上发布接收缓冲（SEND/RECV）。两者都需要 rkey 授权与内存注册，区别在于远端 CPU 是否参与数据路径与控制可见性。

| 操作 | 类型 | 远端是否需预发接收缓冲 | 远端 CPU 是否参与数据路径 | 典型用途 |
| --- | --- | --- | --- | --- |
| SEND / RECV | 双边 | 是，远端要发布 RECV | 否（但需事先发布缓冲） | 控制消息、小消息、需要远端确认到达 |
| RDMA WRITE | 单边 | 否（需 rkey 与地址） | 否 | 大块数据传输、写远端缓冲区 |
| RDMA READ | 单边 | 否（需 rkey 与地址） | 否 | 拉取远端数据、参数/权重读取 |
| ATOMICS | 单边 | 否 | 否（由网卡原子执行） | 计数器、锁、同步原语 |

**定义（GPUDirect RDMA）**：网卡与 GPU 显存之间的 PCIe peer-to-peer DMA。网卡直接读写 GPU 的 BAR 映射内存（通常经由 `nvidia-peermem` 或 dmabuf 机制注册），无需把数据先拷到主机内存。它要求 GPU 与网卡在 PCIe 拓扑上支持 P2P（同一 PCIe 交换机或根复合体内，具体能力依平台），并由 verbs 的内存注册流程授权。

**定义（InfiniBand、RoCEv2 与 UEC）**：InfiniBand 是独立网络架构，链路层采用基于信用的流控，支持自适应路由、虚拟通道、QoS 与 SHARP 在网归约；RoCEv2 把 RDMA 传输承载在 UDP/IP 之上的可路由以太网上；UEC（Ultra Ethernet Consortium）是由 Linux Foundation 下属 JDF 管理的开放以太网全栈规范，当前版本 1.0/1.1，目标是可扩展、高带宽密度、多路径与低尾延迟（[UEC 官网](source:uec-spec)）。

**定义（CXL）**：Compute Express Link 是基于 PCIe 物理层的缓存一致性互联，包含 CXL.io、CXL.cache 与 CXL.mem（主机以 load/store 访问设备内存，用于内存扩展与池化）。CXL 2.0 起支持交换与内存池化；CXL Consortium 页面（2026）显示 CXL 4.0 已发布，带宽从 64 GT/s 提升到 128 GT/s，新增 bundled ports 并增强内存 RAS（[CXL Consortium](source:cxl-consortium)）。CXL 不是网络 RDMA 的替代，它解决容量与一致性，而非多机卡间通信。

**单位与假设**：$400\ \text{Gb/s}=400\times10^9/8=50$ GB/s（单向）；$800\ \text{Gb/s}=100$ GB/s（单向）。以下计算默认大消息、无协议开销、无拥塞；PCIe 速率取编码前理论值：4.0 x16 为 32 GB/s、5.0 x16 为 64 GB/s、6.0 x16 为 128 GB/s（均单向），实际受编码与 FLIT 开销影响略低。IB/RoCE 端口速率与可用性以厂商最新规格为准（[InfiniBand 产品页](source:infiniband-page) 列出 Quantum-2 与 Quantum-X800 两代平台）。

## 数据路径、GPUDirect 与拥塞控制机制

### RDMA 数据路径与复杂度

普通 socket 发送一次大块数据，要经历应用 `send()` → 内核拷贝到 socket 缓冲 → TCP/IP 分段、校验与重传管理 → 网卡 DMA → 网络 → 对端网卡 DMA → 内核协议栈 → 拷贝到应用缓冲 → 唤醒进程；每一步都有内存拷贝、系统调用或中断。RDMA 的关键动作是预先注册内存并建立 QP：应用把虚拟内存注册为 MR，网卡锁定页面并返回 lkey/rkey；随后把含地址、长度、rkey 的工作请求写入发送队列，按门铃通知网卡；网卡 DMA 读取本地数据并发往对端；对端网卡按 rkey 把数据直接写入目标内存（或读出），本端在 CQ 上看到完成项。数据路径不经过内核协议栈与主机内存拷贝，延迟可做到微秒级（常见 1–2 µs，依厂商、消息大小与配置），吞吐接近端口线速。

但“零 CPU”是误解：连接建立、MR 注册（页锁定与地址转换表）、rkey 分发、CQ 轮询都消耗 CPU；单边操作虽不需要远端 CPU 响应，但远端必须事先授权内存，访问完成后远端只有查 CQ 或看内存变化才知道数据到了。小消息时 CPU 提交与完成处理的开销可能超过网络本身，消息聚合与多队列并行很关键。

```text
输入: 本地 GPU 缓冲 src[L]、远端 GPU 缓冲 dst[L]、远端 rkey、
      已建立的 QP（RC）、CQ
输出: 远端 GPU 显存被写入；本端 CQ 收到完成项
1  注册 MR：reg_mr(src, dst) 得到本地 lkey 与远端 rkey
   （GPU 内存需经 nvidia-peermem/dmabuf 注册为可被网卡 DMA）
2  通过控制通道把 rkey 与远端地址交给本端；对端同样注册 MR
3  建 QP：RESET → INIT → RTR → RTS；设置 MTU、重试次数、超时
4  在 GPU 流上完成 src 数据生产；记录事件/同步，确保数据可见
5  post_send(QP, RDMA_WRITE, sge=src, length=L, remote_addr, rkey)
6  轮询 CQ，检查 wc.status == SUCCESS；失败则按重试/错误处理
7  通知等待方（事件/标志/门铃）；需要读回时用 RDMA_READ
复杂度: 数据路径 CPU 仅提交与轮询；传输时间约 L / min(B_NIC, B_PCIe) + 往返延迟
        内存注册为 O(页数) 的一次性开销；小消息受提交/完成延迟主导
```

### GPUDirect RDMA：路径、瓶颈与前提

没有 GPUDirect RDMA 时，跨机发送显存数据通常要：GPU HBM →（PCIe/cudaMemcpy）→ 主机 pinned 缓冲 →（PCIe DMA）→ 网卡 → 网络。数据两次经过 PCIe 根复合体与主机内存，占用 CPU 与内存带宽。启用 GPUDirect RDMA 后，网卡直接通过 PCIe P2P 读写 GPU HBM：GPU HBM ↔ PCIe ↔ 网卡 → 网络。数据只过一次 PCIe，主机内存与 CPU 不再参与数据搬运，延迟与 CPU 占用显著下降。

这条路径的吞吐由串联环节的最小值决定：

$$
B_{\text{GDR}} = \min\bigl(B_{\text{NIC}},\ B_{\text{PCIe}},\ B_{\text{P2P-switch}}\bigr).
$$

其中 $B_{\text{NIC}}$ 是网卡端口单向带宽，$B_{\text{PCIe}}$ 是 GPU 与网卡之间 PCIe 链路的单向带宽，$B_{\text{P2P-switch}}$ 取决于二者是否在同一 PCIe 交换机下以及交换结构是否支持 P2P。另有三个前提：第一，GPU 内存必须通过支持 P2P 的驱动机制（如 `nvidia-peermem` 或 dmabuf）注册给网卡；第二，GPU 与网卡要位于允许 P2P 的 PCIe 拓扑（跨 NUMA 或跨根复合体的 P2P 可能不可用或绕路）；第三，GPU 侧写入与网卡读取之间需要正确的流/事件同步，否则会出现数据可见性问题。满足这些前提时，一个 400G 网卡能否跑满线速，往往取决于它所在的 PCIe 链路是 Gen4 还是 Gen5；800G 网卡则通常需要 PCIe Gen5/6 与足够的链路宽度。

### InfiniBand：信用流控、自适应路由与在网计算

InfiniBand 在链路层使用基于信用的流控：发送方只有收到接收方信用（表示缓冲区有空位）才发送数据单元，因此正常情况下不会因缓冲溢出而丢包，这是它与以太网“默认丢包、靠上层重传”最根本的区别。IB 还提供虚拟通道与 QoS，让流量类别隔离；交换机支持自适应路由，按拥塞与链路状态在多条路径间分散流量。NVIDIA 的 InfiniBand 产品页强调 QoS、拥塞控制、自适应路由、自愈网络与 SHARP（Scalable Hierarchical Aggregation and Reduction Protocol）在网计算，并支持胖树、超立方体与多维环面等拓扑（[NVIDIA InfiniBand 页面](source:infiniband-page)）。

SHARP 把集合通信的归约卸载到交换机：数据在交换机内聚合后再向上层转发，减少网络字节数与集合操作完成时间。对 AllReduce，在网归约可以把“送到根、归约、广播”变成树形与交换机的组合，降低链路负载与尾延迟；代价是交换机需支持相应指令、通信库要用 SHARP，并且对精度（如 FP8 归约）与数值一致性要额外验证。

但“链路不丢包”不等于“不会拥塞”：信用流控会把压力向上游反压，造成队头阻塞与吞吐下降；多对一 incast 仍需要拥塞控制、自适应路由与合理拓扑。IB 的 400G（Quantum-2 代）与 800G（Quantum-X800 代）端口速率与代际以 NVIDIA 最新规格为准。

### RoCEv2：在以太网上实现无损 RDMA

RoCEv2 把 RDMA 报文封装在 UDP/IP 中，可像普通 IP 流量一样在以太网上路由，因此能复用大规模以太网交换机生态，部署成本通常低于专用 InfiniBand。但它继承了以太网“交换机缓冲满则丢包”的行为，而 RDMA 的可靠连接（RC）在丢包后需要重传（通常为回退 N 帧式重传），一次丢包会造成毫秒级停顿与尾延迟抖动；在集合通信的同步屏障下，一条慢流会拖慢整个作业。因此 RoCEv2 部署的核心是把以太网配置成**无损**或近似无损：

- **PFC（priority flow control）**：按优先级类别发送 PAUSE 帧。交换机某优先级队列的占用超过阈值时向上一跳发送暂停，要求其停止发送该优先级流量，直到缓冲释放。PFC 需要预留 headroom 吸收“暂停帧到达前已在路上的数据”，否则仍可能丢包。
- **ECN 与 DCQCN**：队列超过阈值时交换机给报文打 ECN 标记；网卡收到标记后降速（DCQCN 是常见的 RoCE 拥塞控制算法）。ECN 让发送方在缓冲真正溢出前降速，减少 PFC 触发与丢包。
- **流量均衡**：传统 ECMP 基于五元组哈希，多个大流可能哈希到同一路径，造成“哈希冲突/极化”；训练中的 fat flow 尤其容易冲突。缓解手段包括多流拆分、增强哈希（纳入更多报文头字段）、流片或多平面网络。

PFC 的风险同样明显：暂停可能传播到不该停的流（队头阻塞），多跳网络中暂停帧若形成环路或误配会引发 PFC 风暴甚至死锁；共享缓冲、headroom 与阈值需按端口速率和拓扑调优。RoCEv2 的“无损”是**经过正确配置后的性质**，不是插上网卡就自动获得。

### Ultra Ethernet（UEC）与 CXL：补充与边界

UEC 1.0/1.1 的目标是在以太网上构建面向 AI/HPC 的开放全栈：更高带宽密度、多路径、对拥塞的快速反应，以及以尾延迟为核心的可扩展性，同时保持与既有 API 的兼容（[UEC 官网](source:uec-spec)）。与 RoCEv2 依赖 PFC/ECN 相比，UEC 试图在传输层与拥塞控制层引入更适合 AI 流量的机制，但 1.0/1.1 是规范与生态的起点，产品性能、与现有 RoCE 部署的互通及独立基准仍需时间验证。

CXL 解决另一个维度的问题：内存容量与一致性。CXL.mem 让主机用 load/store 访问 CXL 设备内存，用于扩展与池化；CXL.cache 让设备一致性缓存主机内存；CXL.io 负责发现与配置。CXL 延迟高于本地 DDR/HBM，带宽也低于 HBM，因此适合放 KV 缓存、优化器状态或冷数据，而不是替代 GPU 显存。CXL 与 RDMA 的边界是：RDMA 是“网络上的远端内存访问”，CXL 是“同一内存域内的设备内存扩展”，它不传输多机 GPU 梯度。CXL 的内存分层与 KV/权重 offload 细节见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。

## 手算示例：线速、BDP、PFC headroom 与 PCIe 瓶颈

**算例 1：400 Gb/s 与 800 Gb/s 的字节带宽。** $400\ \text{Gb/s}=400\times10^9/8=50\times10^9\ \text{B/s}=50$ GB/s（单向）；$800\ \text{Gb/s}=100$ GB/s（单向）。对 1 GiB（$2^{30}=1{,}073{,}741{,}824$ 字节）消息，

$$
t_{400}=\frac{1{,}073{,}741{,}824}{50\times10^9}\approx2.15\times10^{-2}\ \text{s}=21.5\ \text{ms},
\qquad
t_{800}\approx10.7\ \text{ms}.
$$

若效率为 80%，则分别约 26.8 ms 与 13.4 ms。注意这里是单向；若有人把 400G 说成“400 GB/s”，结果会小 8 倍。

**算例 2：带宽时延积（BDP）与 PFC headroom。** 设一个流的往返时延 RTT 为 2 µs，则 50 GB/s 端口上必须“在途”的数据量为

$$
B_{\text{in-flight}} = B\times\text{RTT} = 50\times10^9\times2\times10^{-6}=100{,}000\ \text{B}=100\ \text{kB}.
$$

800G 端口在同样 RTT 下为 200 kB。若 PFC 从“队列越限”到“暂停帧到达上一跳”需要约 1 µs，则 400G 端口必须预留的 headroom 至少为

$$
H = B\times t_{\text{react}} = 50\times10^9\times1\times10^{-6}=50\ \text{kB}
$$

每个端口、每个需要无损的优先级。这解释了为什么无损 RoCE 对交换机缓冲、PFC 阈值与拓扑跳数敏感：缓冲不够或阈值设错，暂停到达前就已经丢包。

**算例 3：GPUDirect 的 PCIe 瓶颈。** PCIe 4.0 x16 单向理论 32 GB/s，PCIe 5.0 x16 单向 64 GB/s，PCIe 6.0 x16 单向 128 GB/s。对 400G（50 GB/s）网卡：

$$
B_{\text{GDR}} = \min(50,\ 32)=32\ \text{GB/s}\quad(\text{PCIe 4.0}),
\qquad
\min(50,\ 64)=50\ \text{GB/s}\quad(\text{PCIe 5.0}).
$$

对 800G（100 GB/s）网卡，PCIe 5.0 只有 64 GB/s，$B_{\text{GDR}}=64$ GB/s，跑不满线速；需要 PCIe 6.0（128 GB/s）才可能接近 100 GB/s。这说明“网卡支持 800G”不等于“GPU 直通能跑到 800G”，必须核对 PCIe 代际、lane 数与 P2P 拓扑。

**算例 4：小消息受延迟主导。** 1 KiB 消息在 50 GB/s 端口上的串行化时间只有 $1024/50\times10^9\approx20.5$ ns；若一次 RDMA 往返延迟约 2 µs，串行化可以忽略，瓶颈是提交、网络往返与完成处理。连续 8 个 1 KiB 消息串行约 16 µs，此时更该用消息聚合或减少同步次数，而不是继续加带宽。

## 变体与对比

### InfiniBand、RoCEv2 与 Ultra Ethernet

| 维度 | InfiniBand | RoCEv2 | Ultra Ethernet（UEC 1.0/1.1） |
| --- | --- | --- | --- |
| 底层网络 | 专用 IB 交换与网卡 | 以太网 + UDP/IP（可路由） | 以太网开放全栈规范 |
| 可靠性/流控 | 链路层信用流控，正常不丢包；QoS 与虚拟通道 | 依赖 PFC 实现无损；ECN + DCQCN 降速；否则丢包重传 | 目标为多路径、快速拥塞反应与低尾延迟；细节以 1.0/1.1 规范为准 |
| 路由与负载均衡 | 自适应路由，多路径分散 | ECMP 哈希容易冲突；E-ECMP、多流、多平面缓解 | 多路径是设计目标之一 |
| 在网计算 | SHARP 归约（交换机聚合） | 通常依赖端点或特定交换机能力 | 规范范围以 UEC 文档为准 |
| 部署与成本 | 专用生态，成本较高；大规模 HPC/AI 常用 | 复用以太网生态，成本较低；需专业调优 | 开放生态，标准较新，产品与互通待成熟 |
| 证据与来源 | [NVIDIA InfiniBand 页面](source:infiniband-page)（2025） | [Llama 3 技术报告](source:llama3-2024)（2024）等生产报告 | [UEC 官网](source:uec-spec)（2025） |

### GPUDirect RDMA、GPUDirect Storage 与 CXL

| 机制 | 端点 | 数据路径 | 典型用途 | 常见混淆 |
| --- | --- | --- | --- | --- |
| GPUDirect RDMA | 网卡 ↔ GPU HBM | NIC 经 PCIe P2P 读写显存 | 多机梯度、激活、参数交换 | 不是存储；不代表 CPU 完全不参与 |
| GPUDirect Storage | NVMe/并行文件系统 ↔ GPU HBM | 存储控制器/文件系统经 PCIe DMA 直通显存 | 检查点读写、大权重加载、数据加载 | 不是网络 RDMA；需要文件系统与驱动支持 |
| CXL.mem | 主机 ↔ CXL 设备内存 | 主机 load/store 访问设备内存 | 内存扩展、池化、KV/优化器容量层 | 不是网络；延迟高于 HBM/DDR，带宽有限 |

### RDMA 传输模式与连接

RC（可靠连接）提供按序可靠交付与重传，是集合通信最常用的模式；UD（不可靠数据报）无连接、开销低但可能丢包，适合控制/发现；DC（动态连接）在保持连接语义的同时允许更灵活的端点迁移。选择哪种模式取决于延迟、可靠性与扩展性要求，本单元不展开逐模式报文格式，重点在 RC 与单边操作。UEC 与 RoCE 的具体传输层实现在各自规范中定义，不要默认它们与 IB RC 完全等价。

## 常见误区、反例与失效条件

1. **误区：RDMA 等于零 CPU、零开销。** 单边读写的数据路径不经远端 CPU，但连接建立、内存注册（页锁定）、rkey 交换、工作请求提交与 CQ 轮询都要 CPU；小消息时这些开销甚至超过网络本身。GPUDirect 也一样，需要注册与同步；把“零拷贝”当成“零成本”会低估小消息延迟与 CPU 占用。

2. **误区：GPUDirect RDMA 就是 GPUDirect Storage，或者 GPUDirect 可以读任意显存。** GDR 的端点是网卡与 GPU HBM，GDS 的端点是存储与 GPU HBM；两者都走 PCIe P2P，但驱动、文件系统与使用场景不同。GPUDirect 也需要 MR 注册与 rkey 授权，不是绕过一切权限的“任意读写”。

3. **误区：RoCEv2 配了 PFC 就无损、性能等同 InfiniBand。** PFC 只是把丢包变成暂停，暂停会引发队头阻塞、PFC 风暴与死锁；ECN/DCQCN 阈值、共享缓冲与 headroom 需按拓扑调优；ECMP 哈希冲突会让大流挤在同一路径；无损只在配置正确、流量可控时成立。Llama 3 的实践用 deep-buffer 交换机与 E-ECMP 优化，在没有传统 DCQCN 的情况下运行 24K GPU 集群（[Llama 3 技术报告](source:llama3-2024)），说明“标准 RoCE 配置”并非唯一解，也说明工程调优量很大。

4. **误区：InfiniBand 链路不丢包，所以不需要拥塞控制。** 信用流控只保证链路层不因缓冲溢出丢包；多对一 incast 仍会让队列堆积、反压上游、造成队头阻塞与吞吐下降；自适应路由与拥塞控制仍然重要。SHARP 能减少流量，但不能消除热点与慢节点。

5. **误区：400G 端口就是 400 GB/s，或者“双向 800G”可以按 800 GB/s 单向用。** 400 Gb/s = 50 GB/s，800 Gb/s = 100 GB/s，都是单向线速（bit 与 Byte 差 8 倍）；厂商标称的“双向”数字需除以 2 才能与 ring AllReduce 公式中的单向带宽比较。

6. **误区：UEC 已经可以替代 InfiniBand，CXL 可以替代 HBM 做显存扩展。** UEC 1.0/1.1 是开放规范的新起点，产品、互通与独立性能数据仍在积累；CXL 延迟高于 HBM、带宽低于 HBM，适合容量层而非热数据主存。把路线图当现状、把规范当实测，是系统设计中最常见的证据错误。

7. **其他失效条件：** PCIe P2P 拓扑不支持或跨 NUMA 根复合体使 GDR 退回主机内存路径；GPU 内存未正确注册或缺少同步导致数据损坏；PFC 配置不一致导致丢包或风暴；重传超时（RTO）在链路抖动时触发长尾（MegaScale 通过调优 RTO 与 NIC `adap_retrans` 缓解）；CXL 内存池化在多租户下有一致性与隔离问题（见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)）。

## 2024 年后的前沿与开放问题

**Llama 3 的 24K RoCE 实践（2024，技术报告/预印本）**。Llama 3 405B 在 24K H100 集群上使用 RoCE（Arista 7800 与 Minipack2 OCP 交换机），GPU 间互联 400 Gb/s；网络为三层 Clos，pod 内 3,072 GPU 无超额订阅，聚合层 1:7 超额订阅；405B 预训练最多使用 16K GPU。为在大规模下减少哈希冲突，集合通信库在每对 GPU 之间创建 16 条网络流而非一条，并用以 RoCE 头额外字段做哈希的增强 ECMP（E-ECMP）把多条流分散到不同路径；同时用 spine 的 deep-buffer 交换机吸收集合通信的瞬态拥塞，最终在没有采用传统 DCQCN 的情况下运行 24K 集群（[Llama 3 技术报告](source:llama3-2024)）。这提供了一个重要但有限的生产证据：RoCE 可以支撑万卡级训练，但依赖流拆分、哈希优化、深缓冲与拓扑感知调度，不能简单归因于“RoCE 协议本身”。

**MegaScale 的拥塞控制与重传调优（2024，NSDI 2025 同行评议）**。MegaScale 在超过 10,000 张 Ampere GPU 的生产集群上报告：默认 DCQCN 在大规模 all-to-all 下会引发大量 PFC 与队头阻塞，因此他们设计了结合 Swift 的 RTT 精确测量与 DCQCN 的 ECN 快速响应的拥塞控制算法，并调优 NCCL 重传超时与网卡 `adap_retrans` 以应对链路抖动（[Jiang et al., 2024](source:megascale)）。系统在 12,288 GPU 上训练 175B 模型达到 55.2% MFU。网络侧的具体配置（每服务器 8 张 200G 网卡、multi-rail 接入、三层 Clos 与 ECMP 冲突缓解）属于拓扑与调度范畴，见 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)。

**UEC 1.0/1.1（2025，开放标准）**。UEC 官网当前提供 1.1 规范，1.0 规范及其白皮书、合规与生态工作同步推进；目标是“像超级计算机互联一样高性能、像以太网一样普适、像云一样可扩展”，重点在带宽密度、多路径、快速拥塞反应与尾延迟（[UEC 官网](source:uec-spec)）。开放问题：UEC 能否在真实万卡训练中替代或补充 RoCE 的 PFC/ECN 体系；不同厂商实现的互通与性能一致性；多租户与异构网卡下的尾延迟保证。

**CXL 4.0 与 KV 缓存（2026，标准官网）**。CXL Consortium 页面显示 CXL 4.0 规范已发布：带宽从 64 GT/s 提升到 128 GT/s，新增 bundled ports 并增强内存 RAS；页面还展示了“用 CXL 共享内存与 Dynamo 做 KV 缓存扩展”的演讲主题（[CXL Consortium](source:cxl-consortium)）。开放问题：CXL 内存池化在 KV 缓存与优化器状态上的命中率、带宽与延迟收益；多主机共享 CXL 内存的一致性、隔离与故障处理；分层软件栈是否足够成熟。

综合来看，2024–2026 年的互联前沿有三条开放问题：① **有损与无损的路线之争**——UEC 试图用多路径与更现代的拥塞控制处理以太网丢包，RoCE 生产实践则走向深缓冲、流拆分与定制拥塞控制，哪种路线在 800G/1.6T 与多租户下更可扩展尚无定论；② **在网计算的精度与可编程性**——SHARP 在 IB 上用于集合通信，NVSwitch 上加入 SHARP FP8，但低精度归约的一致性、误差与调试成本需要验证；③ **CXL 作为容量层的位置**——它能否在 KV 缓存、优化器状态与冷权重上形成可复现收益，取决于命中率、带宽与软件支持，而非单次演示。

## 自测与面试追问

以下 5 题用于自测，不是企业真题。

**1. 概念：RDMA WRITE 与 SEND/RECV 有什么区别？为什么前者叫单边？** WRITE 由本端网卡按 rkey 直接写远端内存，远端不需要预发接收缓冲、CPU 不参与数据路径，故称单边；SEND/RECV 需要远端在 RQ 发布接收缓冲，接收完成后远端通过 CQ 感知，属于双边。两者都需要 MR 注册与 rkey 授权。

**2. 计算：400 Gb/s 是多少 GB/s？传 1 GiB 要多久？800G 呢？** 400 Gb/s = 50 GB/s，1 GiB ≈ 1.074×10^9 字节，理想时间约 21.5 ms；800 Gb/s = 100 GB/s，约 10.7 ms。效率 80% 时分别约 26.8 ms 与 13.4 ms。注意这是单向线速。

**3. 计算：400G 端口、RTT 2 µs 时的 BDP 是多少？PFC headroom 为什么需要它？** BDP = 50 GB/s × 2 µs = 100 kB，这是维持线速所需的在途数据量；若暂停帧反应时间约 1 µs，端口需预留约 50 kB 的 headroom，以容纳暂停生效前已在路上的数据。缓冲或阈值不足就会在 PFC 生效前丢包。

**4. 诊断：一个 RoCE 集群训练时周期性出现 10 倍尾延迟，PFC pause 计数器持续上升，你会检查什么？** 先确认是否有 incast 或哈希冲突把大流挤到同一路径（看 ECMP/流数/多路径配置）；检查 ECN 标记与 DCQCN 阈值、交换机共享缓冲与 headroom 是否合理（是否过早触发 PFC）；排查 PFC 暂停是否在多跳间传播造成队头阻塞或 PFC 风暴；检查慢节点/链路误码与重传；再考虑流拆分、增强哈希、deep-buffer 或调整拥塞控制参数。

**5. 设计：为什么 GPUDirect RDMA 在 PCIe 4.0 上跑不满 400G 网卡？如何改？** PCIe 4.0 x16 单向理论 32 GB/s，低于 400G 的 50 GB/s，所以瓶颈在 PCIe；换到 PCIe 5.0 x16（64 GB/s）或更宽链路可让 NIC 成为瓶颈。800G（100 GB/s）则需要 PCIe 6.0（128 GB/s）才可能接近线速。还要确认 GPU 与网卡处于支持 P2P 的 PCIe 拓扑，并正确注册显存。

## 参考资料

- [NVIDIA InfiniBand 页面](source:infiniband-page)：官方产品文档（一手，2025）；InfiniBand 的 QoS、拥塞控制、自适应路由、SHARP 在网计算、拓扑支持与 Quantum-2/Quantum-X800 平台。
- [NVIDIA RDMA Aware Programming Guide](source:rdma-docs)：官方文档（一手，2025）；verbs、QP、CQ、MR、单边/双边操作与编程模型。
- [Ultra Ethernet Consortium 官网](source:uec-spec)：开放标准（2025）；UEC 1.0/1.1 规范、目标与生态信息。
- [CXL Consortium 官网](source:cxl-consortium)：标准官网（2026）；CXL 4.0 规范（128 GT/s、bundled ports、RAS）与内存池化/共享应用。
- [Llama 3 技术报告](source:llama3-2024)：技术报告（2024，预印本）；24K H100 RoCE 集群、400 Gb/s、三层 Clos、deep-buffer spine、16 流/E-ECMP 与无 DCQCN 的实践。
- [MegaScale](source:megascale)：同行评议（NSDI 2025）；万卡级训练的网络调优、PFC/DCQCN 问题与 Swift+DCQCN 混合拥塞控制、重传调优、55.2% MFU。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① RDMA 通过 verbs/QP 实现用户态单边读写并直接访问远端内存，含 MR/rkey、CQ、单边与双边流程及复杂度；② GPUDirect RDMA 允许 InfiniBand/RoCE 网卡直接访问 GPU HBM，减少主机内存中转与延迟，并给出 PCIe 瓶颈推导与前提；③ InfiniBand 的信用流控、自适应路由、拥塞控制、SHARP 在网计算与 400G/800G 平台；④ RoCEv2 的低成本与 PFC/ECN/DCQCN 无损网络需求、丢包重传抖动与哈希冲突；⑤ UEC 1.0/1.1 的开放以太网路线、CXL 的内存扩展/池化定位，以及 GPUDirect RDMA（NIC↔GPU HBM）与 GPUDirect Storage（存储↔GPU HBM）的区分。

边界说明：集群拓扑、rail-optimized、多平面、超额订阅与 rank 映射归 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)；NVLink 与 NVSwitch 的链路规格、域与 NCCL ring/tree 通道归 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)；TPU 的 ICI 与 OCS 归 [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu)；GPUDirect Storage 的 DMA 路径、CXL 内存分层、KV/优化器 offload 与存储层次归 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds) 与 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；NCCL 传输层与 NVLS/SHARP 的实现细节归 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)；AllReduce 与 AllToAll 算法推导归 [集合通信与重叠](topic:sys.train.communication)。本单元不重复这些内容，只保留 RDMA 语义、GPUDirect 路径与协议机制本身。
