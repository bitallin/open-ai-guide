---
uid: sys.hw.accelerators.nvlink
kind: unit
title: NVLink 与 NVSwitch
description: 从 NVLink 3–6 的每 GPU 带宽与 NVSwitch 全互联出发，推导链路、聚合带宽与张量并行通信时间，解释 NCCL 的 ring/tree 拓扑选择以及 NVL72 机架级 scale-up 域的边界。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

把一张 80 GB 的模型卡放进 8 卡服务器，如果张量并行（tensor parallelism, TP）的激活同步走 PCIe 或 400 Gb/s 以太网，一层 8192×8192 的 bfloat16 激活 AllReduce 要搬约 235 MB，按每方向 50 GB/s 计算需要约 4.7 ms；即使这一层矩阵乘只需亚毫秒，通信也会成为主项。NVIDIA 的 NVLink 把同一节点内 GPU 间的双向带宽做到 900 GB/s（Hopper，NVLink 4），再用 NVSwitch 让 8 张卡任意两两以全带宽通信；Blackwell 的 NVLink 5 与 NVL72 又把单域从 8 卡扩展到 72 卡、聚合带宽推到 130 TB/s（[NVIDIA NVLink 页面](source:nvlink-page)；[Blackwell 架构页](source:blackwell-blog)）。问题由此而来：**为什么 TP 通常留在机内？NVSwitch 到底改变了什么？NVL72 是否意味着“机内”和“机间”的边界消失了？**

本单元回答：

1. NVLink 每一代的带宽、链路数与域大小如何定义，哪些数字是双向、哪些是单向、哪些是聚合？
2. NVSwitch 如何用交换芯片把点对点链路变成单节点全互联；8 卡全互联与 72 卡 NVL72 的带宽如何核算？
3. 同样一条 AllReduce，在 NVLink 域、PCIe 与 InfiniBand/RoCE 上的时间差多少，为什么差约一个数量级？
4. NCCL 如何根据拓扑选择 P2P/NVLink/网络路径，并构建 ring/tree 通道？通道数为什么影响实测带宽？
5. 哪些场景下扩大 scale-up 域（8→72→多机架）有收益，哪些场景会带来新的失败域、功耗与调度问题？

学完本单元，你应能：

1. 说清 NVLink 3/4/5/6 的 600/900/1,800/3,000 GB/s（双向/GPU）、链路数与 8/72 GPU 域，并指出 6 代是 preliminary 规格。
2. 由每 GPU 带宽推导每方向带宽、每链路带宽与聚合带宽（7.2/130/216 TB/s），区分“每 GPU 可用”与“整域聚合”。
3. 推导 NVSwitch 全互联相对于网格（mesh）的必要性，并解释 NVL72 如何把 scale-up 域扩到 72 卡。
4. 用 ring AllReduce 公式计算 TP=8 的通信时间，并与 PCIe、400 Gb/s InfiniBand/RoCE 比较。
5. 说明 NCCL 通道、算法与拓扑选择的基本流程，识别“双向当单向”“聚合当单卡”等口径错误。

## 先修与直觉

先修包括 [GPU 架构与性能模型](topic:sys.hw.gpu) 中的 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 与 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)、[计算机网络](topic:fnd.eng.networks) 的带宽/延迟/拓扑概念，以及 [张量并行（TP）](unit:sys.train.parallel.tp) 中“每层需要 AllReduce”的基本事实。集合通信的完整算法体系见 [集合通信与重叠](topic:sys.train.communication)，本单元只讨论它们对 NVLink/NVSwitch 拓扑的依赖。

直觉上，NVLink 像把 8 个仓库之间的双车道乡道（PCIe）换成多车道高速：每张 GPU 有多条独立的双向车道直连邻居。但没有立交桥时，8 个仓库两两直达需要每个仓库修 7 条路，而且每条路只能给一个目的地；NVSwitch 是立交桥枢纽，每张 GPU 把所有车道接到枢纽，任意两仓库之间都能按需建立全带宽通路。NVL72 则把高速网从一栋楼（8 卡服务器）延伸到整个机架（72 卡），并在多机架间用交换托盘继续拼接。

直觉有两个边界。第一，**高带宽不等于低延迟，也不等于零开销**：NVLink 域内仍有链路协议、同步、NCCL 通道与拥塞，AllReduce 仍需搬数据；带宽只能让通信更快，不能让它消失。第二，**scale-up 域不是无限的**：铜缆与背板距离、交换托盘的功耗与散热、机架功率与故障域都限制了域的规模；NVL72 之外仍要用 InfiniBand/RoCE 做 scale-out，两者的带宽差约一个数量级（本页算例给出 9 倍）。

## 严格定义、符号与假设

**定义（NVLink）**：NVIDIA GPU 之间的高带宽点对点串行互联，每条链路双向传输；一张 GPU 把若干条链路聚合为“每 GPU 带宽”。NVIDIA 规格页的“NVLink Bandwidth per GPU”是**双向总带宽**，即上行 + 下行之和；本单元把单向带宽记为 $B_{\text{dir}}$，满足 $B_{\text{dir}}=B_{\text{GPU}}/2$。

**定义（NVSwitch）**：位于服务器或机架中的交换芯片，把多张 GPU 的 NVLink 端口汇聚成一个非阻塞的 all-to-all 域；任意 GPU 对可直接以 NVLink 带宽通信。第三代 NVSwitch（Hopper）在节点内提供 64 个第四代 NVLink 端口，并支持多播与 SHARP 在网归约（[Hopper 架构博客](source:hopper-blog)）。

**定义（scale-up 域与 scale-out 网络）**：scale-up 域是可由 NVLink 直接做 GPU 到 GPU 通信的集合（8 卡节点或 NVL72 机架）；scale-out 网络是用 InfiniBand/RoCE 等跨节点扩展的网络，端点带宽由网卡端口决定。二者不是同一层的替代品。

| 代际（架构） | 每 GPU 带宽（双向） | 最大链路数/GPU | GPU 域 | 典型聚合带宽 | 官方口径与状态 |
| --- | ---: | ---: | --- | --- | --- |
| NVLink 3（Ampere A100） | 600 GB/s | 12 | 8 | 无 NVSwitch 聚合口径 | 由 Hopper 博客“NVLink 4 是上代 1.5 倍”反推；历史代际，待核验单链路细节 |
| NVLink 4（Hopper H100） | 900 GB/s | 18 | 8 | 7.2 TB/s（8 GPU） | [NVIDIA NVLink 页面](source:nvlink-page)；NVIDIA 称 7 倍于 PCIe Gen5 |
| NVLink 5（Blackwell） | 1,800 GB/s | 18 | 8 或 72 | 130 TB/s（NVL72） | [NVIDIA NVLink 页面](source:nvlink-page)；[Blackwell 架构页](source:blackwell-blog) |
| NVLink 6（Vera Rubin） | 3,000 GB/s | 36 | 8 或 72 | 216 TB/s（NVL72） | [NVIDIA NVLink 页面](source:nvlink-page)；**preliminary**，页面注明规格可能变化 |

**假设与口径**：表中的“每 GPU 带宽”均为双向；每链路单向带宽由 $B_{\text{GPU}}/(2L)$ 折算，不是官方单链路规格（例如 NVLink 4：$900/(2\times18)=25$ GB/s；NVLink 5：$1{,}800/(2\times18)=50$ GB/s；NVLink 6：$3{,}000/(2\times36)\approx41.7$ GB/s）。表中的“聚合带宽”是域内所有 GPU 的每 GPU 带宽之和，不是 bisection（对分）带宽，也不是单张 GPU 可用的带宽：$8\times900=7.2$ TB/s，$72\times1{,}800=129.6\approx130$ TB/s，$72\times3{,}000=216$ TB/s。所有公式都忽略协议头、编码、流控与拥塞，算的是理想上界；实测 NCCL bus bandwidth 会低于标称值。

## 链路推导、NVSwitch 全互联与 NVL72 机制

### 每 GPU 带宽的分解与聚合

设一张 GPU 有 $L$ 条 NVLink，每条链路单向带宽为 $r$，则

$$
B_{\text{GPU}} = 2\,L\,r,\qquad B_{\text{dir}} = L\,r = \frac{B_{\text{GPU}}}{2}.
$$

代入官方数字可核对代际一致性：NVLink 4 为 $2\times18\times25=900$ GB/s；NVLink 5 为 $2\times18\times50=1{,}800$ GB/s；NVLink 6 为 $2\times36\times41.7\approx3{,}000$ GB/s。注意 NVLink 6 的链路数从 18 增到 36，而每链路带宽略低于 NVLink 5 折算值，说明它的提升部分来自更多链路而非单纯提高单链路速率（单链路速率由页面总带宽折算，精确值待 NVIDIA 完整规格）。

若一个域有 $M$ 张 GPU，且每张 GPU 都把全部带宽投入这个域，则域的总聚合带宽为

$$
B_{\text{agg}} = M\,B_{\text{GPU}}.
$$

对 8 卡 NVLink 4：$B_{\text{agg}}=8\times900=7.2$ TB/s。对 NVL72（NVLink 5）：$72\times1{,}800=129.6$ TB/s，官方取整为 130 TB/s；对 Vera Rubin NVL72（NVLink 6，preliminary）：$72\times3{,}000=216$ TB/s。这解释了官方数字的来源，也说明**聚合带宽不能被任何一张 GPU 独自使用**：每张 GPU 的入口仍被 $B_{\text{GPU}}$ 限制。

### 为什么需要 NVSwitch：从 mesh 到全互联

没有 NVSwitch 时，8 张 GPU 要两两直连，每张 GPU 需要 $N-1=7$ 条链路，每条链路只能服务一个对端。若每链路单向 25 GB/s，则每张 GPU 对全部对端的单向带宽为 $7\times25=175$ GB/s，仅为 NVLink 4 单向能力 450 GB/s 的约 39%。更一般地，全网格的对连线总数随 GPU 数呈 $O(N^2)$ 增长：8 卡共需 28 条对连线，而每张 GPU 只有 7 条对连线可用，18 条链路中其余 11 条无法用于增加对同一对端的带宽。

NVSwitch 把每张 GPU 的全部 $L$ 条链路接到交换芯片：一个 8 卡节点通常由多颗 NVSwitch 组成交换层，每颗第三代 NVSwitch 在节点内提供 64 个第四代 NVLink 端口、总交换吞吐 13.6 Tbit/s（上一代 7.2 Tbit/s），并支持 SHARP 在网归约（[Hopper 架构博客](source:hopper-blog)）。由于交换层非阻塞，任意 GPU 对都可以使用接近单 GPU 带宽的通路，同时 8 张 GPU 的聚合流量可达 $7.2$ TB/s。形象地说，NVSwitch 把“每对 GPU 之间修一条专线”换成“所有 GPU 接入同一个立交枢纽”，用交换端口数换取了全对全的公平带宽。

NVL72 把这个思想扩展到机架：72 张 Blackwell GPU 通过 NVSwitch 托盘连成一个非阻塞的 all-to-all 域，聚合带宽 130 TB/s；NVIDIA 在 Blackwell 页面还称 NVLink 可扩展到 576 张 GPU（[Blackwell 架构页](source:blackwell-blog)）。Vera Rubin 代的 NVLink 6 继续 72 GPU 域、216 TB/s，并加入控制面容错、部分机架运行与交换托盘热插拔等运维特性（[NVIDIA NVLink 页面](source:nvlink-page)，preliminary）。这些特性说明 scale-up 域扩大后，**故障域与可维护性**成为与带宽同等重要的设计约束：一个交换托盘失效可能影响多张 GPU，因此需要控制面冗余与在线更换。

### 域内通信：ring/tree、通道与 bus bandwidth

对一个大小为 $S$ 字节的缓冲区，$N$ 张 GPU 的 ring AllReduce 分两个阶段：ReduceScatter 与 AllGather，每阶段沿环传递 $N-1$ 步，每步传输 $S/N$ 字节。在每 GPU 单向带宽为 $B_{\text{dir}}$、忽略延迟与启动开销时，

$$
T_{\text{ar}}(N,S)=\frac{2(N-1)}{N}\cdot\frac{S}{B_{\text{dir}}},
\qquad
T_{\text{ag}}(N,S)=\frac{N-1}{N}\cdot\frac{S}{B_{\text{dir}}} .
$$

对应的“算法带宽”与 NCCL 常报的 bus bandwidth 为

$$
\text{busbw}_{\text{ring}} = \frac{2(N-1)}{N}\cdot\frac{S}{T_{\text{ar}}} = B_{\text{dir}} .
$$

当 $N=8$ 时，AllReduce 的系数是 $2\times7/8=1.75$，即每张 GPU 要搬 $1.75S$ 的单向字节；当 $N$ 很大时系数趋近 2。ring 的优点是每条链路在稳态下都被充分利用、带宽利用率高，适合大消息；缺点是步数与延迟随 $N$ 线性增长。tree（二叉树/链式）把归约的步数降到 $O(\log N)$，小消息延迟更低，但在带宽受限时根节点或上层链路会成为瓶颈。NCCL 会依据消息大小、GPU 数与拓扑构建 ring 与 tree 两类通道，并允许同时存在多个通道以聚合带宽。

```text
输入: 拓扑图 G（GPU、NVLink/NVSwitch、PCIe、NIC-IB/RoCE 的边与容量）
      集合操作 op（AllReduce/AllGather/ReduceScatter）、消息大小 S、N 个 rank
输出: 选定的算法（ring 或 tree）、通道集合、每条通道的 rank 顺序
1  探测/读取拓扑：得到 GPU 邻接、NVLink 域、PCIe 树、网卡与交换机连接
2  在节点内识别 NVSwitch 全互联子域；跨节点边按 NIC 与 rail 标注
3  if S 小（延迟主导）: 选择 tree 或 NVLS/SHARP 在网归约
4  else（带宽主导）: 选择 ring；沿 G 构造访问代价最小的 Hamiltonian 环
5  按 S 与目标并发切分 chunk；为每条通道分配独立子环（多通道）
6  检查每条物理边上的总流量是否超过容量；必要时减少通道数或改变环序
7  执行：逐 chunk 流水；监控 gpu 时间与 net 时间
8  报告 busbw = 算法规定的字节数 / 最大 rank 耗时（NCCL 口径）
复杂度: ring 步骤 2(N−1)，每步 S/N 字节；tree 延迟 O(log N) 步；
        通道数为 K 时每通道带宽约 B_dir/K，总带宽受物理边容量限制
```

NCCL 的实测 bus bandwidth 取决于三件事：**通道数**（更多通道可利用多条 NVLink，但通道间争用同一物理链路时会互相挤占）、**算法与消息大小**（小消息用 tree 降延迟，大消息用 ring 提带宽）、**拓扑顺序**（环的相邻 rank 若跨了慢链路或跨节点，整条环被最慢一跳拖慢）。通信库因此需要读取系统拓扑（如 `nvidia-smi topo -m` 或 NCCL 的拓扑 XML），把同节点、同 NVSwitch 域的 GPU 排在一起，把跨节点流量交给网络；NCCL 的内部传输层（NVLS、SHARP、多 NIC、InfiniBand/RoCE 适配）见 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)。

### NVLink 域与机间网络：约一个数量级

以 H100 为例：NVLink 4 单向 450 GB/s；Llama 3 的集群使用 400 Gb/s 的 GPU 间互联（[Llama 3 技术报告](source:llama3-2024)），400 Gb/s = 50 GB/s 单向。于是

$$
\frac{450\ \text{GB/s}}{50\ \text{GB/s}} = 9 .
$$

若一台 8 GPU 服务器配 8 张 400G 网卡，平均每张 GPU 对应一个 50 GB/s 的网口；若只配 4 张网卡，则平均每 GPU 25 GB/s，比例扩大到 18 倍。即使 NVL72 把 72 张 GPU 的聚合单向带宽做到 $72\times900=64.8$ TB/s（NVLink 5），对应的 72 个 400G 网口只有 $72\times50=3.6$ TB/s，相差 18 倍；换成 800G 网口也仍相差 9 倍。因此：

- 通信密集、对延迟敏感、需要逐层同步的 TP 通常放在 NVLink 域内；若 TP 跨出域，单层 AllReduce 的通信时间会立刻增加约一个数量级。
- 数据并行（DP）的梯度 AllReduce 消息大、频率低，可以跨节点并与反向计算重叠；PP 的激活传输是点对点、量小；EP 的 All-to-All 突发且对拥塞敏感，需要仔细放置。
- NVL72 把“机内”的边界从 8 卡扩展到 72 卡，使 TP=8 之外更大的 TP、EP 或混合并行可以留在机架内；但它没有消除 scale-out 网络，也没有改变机间带宽的物理量级。

## 手算示例：链路、TP AllReduce 与 NVL72 聚合

**算例 1：NVLink 4 的方向与链路带宽。** 每 GPU 双向 900 GB/s、18 条链路，则单向带宽 $B_{\text{dir}}=900/2=450$ GB/s，每条链路单向 $450/18=25$ GB/s（双向 50 GB/s）。与 PCIe 5.0 x16（双向 128 GB/s、单向 64 GB/s）比：$900/128\approx7.0$ 倍，与 NVIDIA 宣称“7 倍 PCIe Gen5”一致；单向比 $450/64\approx7.0$ 倍。与 400 Gb/s InfiniBand/RoCE（50 GB/s 单向）比：$450/50=9$ 倍。

**算例 2：TP=8 的单层 AllReduce。** 取 batch=1、序列长度 8192、隐藏维 8192、bfloat16 的激活，单层需要同步的张量为

$$
S = 8192\times8192\times2\ \text{字节} = 134{,}217{,}728\ \text{字节} = 128\ \text{MiB}.
$$

8 卡 ring AllReduce 的算法字节数为 $\frac{2\times7}{8}\times134{,}217{,}728 = 234{,}881{,}024$ 字节（224 MiB）。在 450 GB/s 单向 NVLink 4 上：

$$
T_{\text{ar}} = \frac{234{,}881{,}024}{450\times10^9}
\approx5.22\times10^{-4}\ \text{s} = 0.522\ \text{ms}.
$$

同样的 AllReduce 走 50 GB/s 的 400G 机间网络（且无重叠）需要 $234{,}881{,}024/50\times10^9\approx4.70$ ms，是 NVLink 的 9 倍。实际训练中 405B 模型有 126 层，每层多次通信，可见 TP 若跨节点，累计通信时间会远超单层；即便与计算重叠，也需要至少同等长度的计算窗口才能盖住。上述时间仍忽略 ring 启动延迟、NCCL 协议开销与链路争用，实测会更高。

**算例 3：NVL72 聚合与 per-GPU 限制。** NVLink 5 的每 GPU 双向 1,800 GB/s，则 NVL72 聚合为 $72\times1{,}800=129{,}600$ GB/s $=129.6$ TB/s，官方取整 130 TB/s；单向聚合为 64.8 TB/s。NVLink 6 每 GPU 双向 3,000 GB/s、36 条链路，NVL72 聚合 $72\times3{,}000=216$ TB/s。假设某个 72 卡作业做一对全部（all-to-all）通信，每张 GPU 仍然最多以 1,800 GB/s（双向）进出，不可能因为聚合是 130 TB/s 就让单卡得到更多；聚合数字只说明整个域的交换能力总和。

## 变体与对比

### NVLink 4/5/6 代际对照

| 项目 | NVLink 4（Hopper） | NVLink 5（Blackwell） | NVLink 6（Vera Rubin，preliminary） |
| --- | --- | --- | --- |
| 每 GPU 带宽（双向） | 900 GB/s | 1,800 GB/s | 3,000 GB/s |
| 单向换算 | 450 GB/s | 900 GB/s | 1,500 GB/s |
| 最大链路数/GPU | 18 | 18 | 36 |
| 每链路单向折算 | 25 GB/s | 50 GB/s | 约 41.7 GB/s |
| GPU 域 | 8 | 8 或 72 | 8 或 72 |
| 域聚合（双向） | 7.2 TB/s（8 卡） | 130 TB/s（NVL72） | 216 TB/s（NVL72） |
| 交换/运维特性 | 第三代 NVSwitch：64 端口、13.6 Tbit/s、SHARP | NVL72 全对全；SHARP FP8（厂商称 4 倍带宽效率） | NVLink 6 Switch 支持部分机架、热插拔交换托盘、控制面容错 |
| 官方来源 | [NVLink 页面](source:nvlink-page)；[Hopper 博客](source:hopper-blog) | [NVLink 页面](source:nvlink-page)；[Blackwell 页面](source:blackwell-blog) | [NVLink 页面](source:nvlink-page)（preliminary） |

### NVLink、PCIe 与机间网络的分工

| 互联 | 典型带宽（每 GPU/端口） | 典型域 | 主要用途 | 代价与限制 |
| --- | --- | --- | --- | --- |
| PCIe 5.0 x16 | 双向 128 GB/s（单向 64 GB/s） | 单主机 | GPU↔CPU、网卡、NVMe、外设 | 共享总线，GPU 间 all-to-all 需绕 CPU/交换，带宽低 |
| NVLink 4 | 双向 900 GB/s/GPU | 8 GPU 节点 | 节点内 TP/EP/AllReduce | 铜缆距离短，受节点与交换芯片端口限制 |
| NVLink 5 | 双向 1,800 GB/s/GPU | 72 GPU 机架（NVL72） | 机架内 TP/EP、MoE All-to-All | 机架功率与液冷、交换托盘成本、故障域扩大 |
| NVLink 6 | 双向 3,000 GB/s/GPU（preliminary） | 72 GPU 机架 | 下一代机架级 scale-up | 规格可能变化；以官方最终规格为准 |
| 400 Gb/s InfiniBand/RoCE | 单向 50 GB/s/端口 | 多机集群 | DP 梯度、PP 激活、EP 跨机、存储 | 带宽约为 NVLink 的 1/9（单向），需拥塞控制与拓扑设计 |
| 800 Gb/s InfiniBand/RoCE | 单向 100 GB/s/端口 | 多机集群 | 下一代 scale-out | 仍低于 NVLink，且依赖网卡与交换机代际 |

注：800 Gb/s 端口属于下一代 scale-out 概述，具体产品与端口速率以网络厂商最新规格为准。

## 常见误区、反例与失效条件

1. **误区：900 GB/s 是单向带宽。** NVIDIA 的“NVLink Bandwidth per GPU”是双向总带宽；NVLink 4 单向是 450 GB/s，NVLink 5 是 900 GB/s 单向。用 900 与 400 Gb/s（50 GB/s 单向）比较会得到 18 倍的错误结论，正确比较是 9 倍。反之，把 ring AllReduce 公式里的 $B$ 写成单向或双向都会让结果差 2 倍。

2. **误区：NVL72 的 130 TB/s 是单卡可用带宽或 bisection 带宽。** 它是 $72\times1{,}800$ GB/s 的聚合和；单卡仍被 1,800 GB/s 限制，bisection 还取决于交换层的非阻塞能力。把聚合带宽代入单卡通信时间会低估一个数量级以上。

3. **误区：NVSwitch 让 8 卡内的 AllReduce“免费”，或者 NVLink 可以替代 InfiniBand。** NVSwitch 提供的是全带宽通路，不是零延迟；ring AllReduce 仍需 $1.75S$ 字节的搬运与同步。NVLink 域停在机架级（8→72 卡，多机架 576 卡仍依赖专用交换托盘），跨机群带宽低约一个数量级且需要分组交换，因此 scale-out 网络不可省。

4. **误区：NVLink 域越大越好，TP/EP 应尽量占满 72 卡。** 域扩大带来更高的建设成本、机架功率/散热压力与更大的故障域（一个交换托盘可能影响多张 GPU）；EP 的 All-to-All 流量会与 TP 争用同一组链路。是否把 TP 或 EP 放到 NVL72 取决于模型规模、每卡显存、通信频率与 SLO，不能只看峰值带宽。

5. **误区：NCCL 的 ring 永远比 tree 快，或通道越多越好。** 小消息受延迟主导，tree 或 NVSwitch 在网归约可能更优；大消息受带宽主导，ring 更合适。通道数增加会提高并发，但若多个通道映射到同一物理链路会互相争用，NCCL 需要按拓扑与消息大小调优；跨慢链路的一跳会拖慢整条环。

6. **其他失效条件：** PCIe 代际或 CPU 根复合体成为 GDR/PCIe 路径瓶颈；NVLink 链路误码、降速或交换机固件问题会让整域通信退化（NVIDIA 在 NVLink 6 页面加入控制面容错与热插拔即针对此）；NVLink 6 的 3,000 GB/s 与 216 TB/s 是 preliminary 规格，产品交付前不能当作确定值；大 batch 或长序列下 all-to-all 的 incast 会触发尾延迟，即使总带宽充足。

## 2024 年后的前沿与开放问题

**Blackwell NVL72 与 SHARP FP8（2026，官方架构页）**。Blackwell 把 NVLink 域扩展到 72 GPU、聚合 130 TB/s，并称 NVLink 可扩展到 576 GPU；NVLink Switch 支持 SHARP FP8，官方称带来 4 倍带宽效率（[NVIDIA Blackwell 架构页](source:blackwell-blog)）。这里的 576 卡是厂商“可扩展”口径，包含多机架通过 NVLink Switch 拼接，实际部署的 GPU 数、机架间拓扑、功耗与软件支持需要独立的集群报告；4 倍带宽效率是相对 SHARP 基线的厂商声明，精度与数值影响仍需第三方验证。

**NVLink 6 与 Vera Rubin NVL72（2025/2026，官方页面，preliminary）**。NVLink 页面给出第六代 3,000 GB/s/GPU、36 条链路、216 TB/s（NVL72），并新增部分机架运行、交换托盘热插拔与控制面容错（[NVIDIA NVLink 页面](source:nvlink-page)）。页面同时标注“Preliminary specifications; may be subject to change”，因此这些数字只能作为路线图参考。开放问题是：36 条链路的交换芯片端口密度、机架功耗与散热如何实现；72 GPU 单域对 MoE 专家并行的收益是否真的超过机间网络；多机架 576 GPU 域的延迟与失败域如何管理。

**从 Hopper 到 Blackwell 的域扩展（2022→2026，官方资料）**。Hopper 代 NVLink Switch System 已提出最多 256 GPU 的连接目标（[Hopper 架构博客](source:hopper-blog)），Blackwell 则把商用 NVL72 作为机架级产品。可以看到一个清晰趋势：scale-up 域从 8 卡节点走向 72 卡机架，再尝试多机架拼域；与此同时，NVLink 的每 GPU 带宽从 600 到 3,000 GB/s（约 5 倍），但机间 400/800 Gb/s 以太网/InfiniBand 的端口带宽只从 50 到 100 GB/s（2 倍），**scale-up 与 scale-out 的带宽鸿沟还在扩大**。这引出一个开放问题：是否应把更多并行维度（如 EP、CP）放进 scale-up 域，还是把预算投向更快的 scale-out 网络？答案依模型（MoE 的 all-to-all 比例）、集群规模与成本而定，目前缺少跨厂商的公开对比。

**与其他互联的关系**：NVLink 与 CXL、UEC、InfiniBand 不在同一层——CXL 主要用于内存扩展/池化，UEC 与 InfiniBand 用于多机分组交换网络，详见 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)。NVLink 的域内拓扑与 rank 放置如何配合集群调度，见 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)。

## 自测与面试追问

以下 5 题用于自测，不是企业真题。

**1. 概念：NVSwitch 解决了什么？为什么 8 卡 mesh 不够？** 8 卡两两直连需要每卡 7 条链路，而 NVLink 4 每卡只有 18 条链路，且每条链路只能连一个对端；mesh 下每卡对全部对端的单向带宽只有 175 GB/s（7×25），低于 450 GB/s。NVSwitch 把全部链路接到交换层，提供非阻塞 all-to-all，任意 GPU 对都可用满 NVLink 带宽。

**2. 计算：NVLink 4 的每方向、每链路带宽？与 PCIe 5.0 x16、400 Gb/s 网络各差多少？** 每方向 450 GB/s；18 条链路时每条链路单向 25 GB/s。PCIe 5.0 x16 双向 128 GB/s、单向 64 GB/s，NVLink 4 约为其 7 倍；400 Gb/s = 50 GB/s 单向，NVLink 4 单向约为其 9 倍。

**3. 计算：128 MiB 的 bfloat16 激活在 8 卡 NVLink 4 上做 ring AllReduce 要多久？** $2(N-1)/N=1.75$，算法字节数 $1.75\times128\ \text{MiB}=224\ \text{MiB}$；在 450 GB/s 下约 $0.522$ ms。走 50 GB/s 机间网络约 4.70 ms，差 9 倍。

**4. 诊断：NCCL AllReduce 在 8×H100 上报告 busbw 只有 300 GB/s，可能是什么原因？** 峰值单向是 450 GB/s，300 GB/s 说明约有 33% 损失。先检查环的 rank 顺序是否跨了 PCIe/网络慢链路，再看通道数与消息大小是否匹配（小消息用 tree、大消息用 ring），确认是否与别的通信/计算争用 NVLink，检查 NVSwitch 拓扑与驱动版本，最后核对 busbw 的算法字节数口径（可能没有按 $2(N-1)/N$ 归一化）。

**5. 设计：一个 400B MoE 模型，专家并行 All-to-All 很重，应不应该把 EP 放到 NVL72？** 优先把高频、突发、对尾延迟敏感的 EP 通信放在高带宽低延迟域，NVL72 可以把 EP 从跨节点网络搬进机架，降低 all-to-all 的跳数与拥塞；但要核算：每卡 NVLink 带宽是否被 TP 与 EP 同时占满、单机架故障域与液冷/功率预算、专家放置是否导致机架内热点、以及跨机架通信是否仍占主导。若 EP 组跨越多个机架，就要重新评估是否不如用 rail-optimized 的 scale-out 网络（见 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)）。

## 参考资料

- [NVIDIA NVLink 页面](source:nvlink-page)：官方产品文档（一手，2025/2026 页面）；第四/五/六代每 GPU 带宽、链路数、GPU 域、7.2/130/216 TB/s 聚合带宽与 preliminary 声明。
- [NVIDIA Hopper Architecture In-Depth](source:hopper-blog)：工程博客（一手，2022）；第四代 NVLink 900 GB/s、7 倍 PCIe Gen5、1.5 倍上代 NVLink、第三代 NVSwitch 64 端口与 13.6 Tbit/s、SHARP。
- [NVIDIA Blackwell Architecture](source:blackwell-blog)：官方架构页（2026）；NVL72 的 130 TB/s、72 GPU 域、可扩展到 576 GPU、SHARP FP8 的 4 倍带宽效率声明。
- [Llama 3 技术报告](source:llama3-2024)：技术报告（2024，预印本）；集群使用 400 Gb/s GPU 间互联，可与本单元的 NVLink/机间带宽对比互证。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① NVLink 3/4/5/6 的 600/900/1,800/3,000 GB/s 双向/GPU 与 18/18/36 链路、8/72 域，6 代标注 preliminary；② NVSwitch 的单节点 8 卡全互联、任意 GPU 对直接以 NVLink 带宽通信；③ 机内 NVLink 域与机间 InfiniBand/RoCE 域相差约一个数量级（算例给出单向 9 倍）及 TP 留在机内的原因；④ 通信库按拓扑选择 NVLink/P2P 或网络路径、NCCL ring/tree 通道的构建流程；⑤ NVSwitch 把 8 卡全互联扩展到 NVL72 单域（聚合 130 TB/s，6 代 216 TB/s preliminary），并讨论失败域与多机架扩展。

边界说明：集群拓扑、rail-optimized、超额订阅、rank 映射与多平面设计归 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)；InfiniBand/RoCE/RDMA verbs、GPUDirect RDMA、UEC 与 CXL 归 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)；TPU 的 ICI 环面与 OCS 归 [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu)；NCCL 的传输层与 NVLS/SHARP 细节归 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)；环/树集合通信的完整推导与重叠策略归 [集合通信与重叠](topic:sys.train.communication)。本单元不重复这些内容，只从 NVLink/NVSwitch 的链路、交换与域规格出发做推导。
