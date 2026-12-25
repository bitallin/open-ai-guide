---
uid: sys.train.communication.collectives
kind: unit
title: "AllReduce、AllGather 与 ReduceScatter"
description: "把多卡同步还原为字节账本：推导 Ring、Tree 与递归倍增的步数和每卡通信量，建立 α-β 时间模型，手算 AllReduce 与 ZeRO/FSDP 每步流量，并界定 all-to-all 与层次化通信的适用条件。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 70B 稠密模型的 BF16 参数是 140 GB，梯度同步也是 140 GB。放到 64 张卡上做 Ring AllReduce，每卡要发送 $2\times 63/64\times 140\approx 275.6$ GB；若全部走单向 50 GB/s 的 400 Gb/s 网络且不重叠，仅同步就需约 5.51 s。真实训练会把同步拆进反向过程、留在 NVLink 域内或用层级算法把跨机流量压到八分之一，但无论哪种手段，第一步都是回答：**给定原语、卡数 $N$、消息字节 $M$ 与链路带宽，搬多少字节、走多少步、要多久？** 不知道这本账，就判断不了瓶颈是带宽还是延迟，也无法评估压缩与重叠的空间。

本单元把集合通信当作可计算的算法：Ring 为什么分 reduce-scatter 与 all-gather 两阶段、每卡为何是 $2(N-1)/N\cdot M$；Tree 为何延迟低但带宽效率受限；递归类算法如何用消息数换步数；ZeRO-2、ZeRO-3/FSDP 的每步通信量如何从同一套原语推出；all-to-all 为何对分带宽敏感。学完你应能：

1. 写出 AllReduce、AllGather、ReduceScatter 的每卡字节、步数与 $\alpha$-$\beta$ 时间公式，并推出 $\frac{2(N-1)}{N}M$ 下界；
2. 比较 Ring、Tree、递归倍增、递归减半—倍增与层次化算法的步数、字节和适用规模；
3. 把 70B 模型换算成 DDP、ZeRO-2、ZeRO-3/FSDP 的每步同步量，并说明压缩与重叠各自的边界；
4. 独立复算 8 卡 Ring 与 128 卡层次化示例，判断延迟受限还是带宽受限。

本单元只做算法与字节账本：重叠调度归 [计算-通信重叠](unit:sys.train.communication.overlap)，通信域、rank 映射与拓扑感知调度归 [通信域与拓扑感知调度](unit:sys.train.communication.topology)，算法/协议选择、NVLS/SHARP 与设备侧传输归 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)，进一步压缩字节见 [通信压缩与低精度同步](unit:sys.train.communication.compression)，MoE 路由细节归 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)。

## 先修与直觉

先修：[计算机网络](topic:fnd.eng.networks) 的带宽、延迟与对分带宽，[AI 计算与硬件基础](topic:sys.hw.accelerators) 的 NVLink/PCIe/IB 口径，以及 [并行策略](topic:sys.train.parallel) 中 DP/TP/PP/SP 各自同步什么；不熟悉时先看 [数据并行](unit:sys.train.parallel.dp)、[张量并行](unit:sys.train.parallel.tp) 与 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp)。

把每个 rank 想成一个人，每人有一份长 $M$ 的账单，最后每人都要拿到逐项总和。**Ring** 把账单切成 $N$ 段：第一圈每人把手里的一段传给下家、把上家传来的一段加到本地，转 $N-1$ 次后每人有一段包含全部 $N$ 人贡献的和（reduce-scatter）；第二圈再传 $N-1$ 次，所有人集齐 $N$ 段（all-gather）。**Tree** 两两配对、层层上报再下发，层数只有 $\log_2 N$，但靠近根的人负载更重。**递归倍增**第 $k$ 轮与相距 $2^k$ 的伙伴交换，掌握的信息每轮翻倍。

适用边界：假设所有链路同带宽、全双工无拥塞；真实集群节点内 NVLink 与机间网络差约一个数量级，每步开销 $\alpha$ 与包大小和协议有关，MoE all-to-all 的字节数由路由决定，这些边界由后续单元处理。

## 定义、符号与假设

设通信域有 $N$ 个 rank，每个 rank 输入等长缓冲区 $x_i$（$M$ 字节），$\bigoplus$ 为逐元素求和。原语语义与训练用途如下：

| 原语 | 语义 | 训练中的典型用途 |
| --- | --- | --- |
| AllReduce | 每 rank 输出 $\bigoplus_i x_i$ | DDP 梯度平均、ZeRO-1、TP 层内同步 |
| ReduceScatter | 每 rank 输出完整和的第 $i$ 段（$M/N$ 字节） | ZeRO-2/FSDP 梯度分片、TP 反向 |
| AllGather | 每 rank 收集全部 rank 的分片（$M$ 字节） | ZeRO-2/FSDP 参数聚合、序列并行前向 |
| All-to-All | 每 rank 向各对端发送不同分片并收齐 | MoE dispatch/combine、Ulysses 序列并行 |
| Reduce | 仅根 rank 得到完整和 | 指标汇总、调试；训练主路径较少用 |

| 符号 | 含义与口径 |
| --- | --- |
| $N$ | 通信域内 rank 数（环节点数） |
| $M$ | 单 rank 输入缓冲区字节数 |
| $B$ | 每 rank 单向有效带宽（B/s）；与双向 900 GB/s 规格比较前须折半 |
| $\beta$ | 传输每字节时间，$\beta=1/B$ |
| $\alpha$ | 每步固定延迟，含启动、flag 与传播开销 |
| $V$ | 每 rank 发送总字节，用于与链路带宽对照 |

**假设**：同构节点、全双工无拥塞；数据不可压缩且各段等长；每步时间近似 $\alpha+\beta m$ 且串行相加；忽略协议头、内存复制与网络队列。消息小到与协议头同阶、或存在慢链路/超额订阅时，公式只是下界，须回退到实测。

**带宽口径**：$\text{algbw}=M/T$，$\text{busbw}=\frac{2(N-1)}{N}\text{algbw}=V/T$；大 $N$ 时 busbw 约等于单向链路带宽 $B$，把 algbw 当链路带宽或拿双向规格与 $B$ 比较都会产生约 2 倍误差。

## 推导：Ring、Tree 与递归倍增的通信量与步数

### Ring：两阶段与线性步数

把每卡输入切成 $N$ 个 $M/N$ 的段。reduce-scatter 每步中，rank $r$ 把第 $(r-s)\bmod N$ 段发给 $r+1$，并从 $r-1$ 接收第 $(r-s-1)\bmod N$ 段累加；$N-1$ 步后每 rank 有一段完成全局归约。all-gather 再用 $N-1$ 步把完整段沿环传递。每卡发送量、总步数与时间为

$$
V_{\text{ring}}=\underbrace{\frac{N-1}{N}M}_{\text{reduce-scatter}}+\underbrace{\frac{N-1}{N}M}_{\text{all-gather}}=\frac{2(N-1)}{N}M,
$$

$$
T_{\text{ring}}=2(N-1)\left(\alpha+\beta\frac{M}{N}\right)=2(N-1)\alpha+\frac{2(N-1)}{N}\frac{M}{B}.
$$

发送与接收因全双工可并行，故带宽项按单向 $B$ 计。注意 $N=2$ 时 $V=M$，$N\gg1$ 才趋近 $2M$。去掉一个阶段就得到 AllGather/ReduceScatter：

$$
V_{\text{AG}}=V_{\text{RS}}=\frac{N-1}{N}M,\qquad
T_{\text{AG}}=T_{\text{RS}}=(N-1)\alpha+\frac{N-1}{N}\frac{M}{B}.
$$

**带宽下界**：reduce-scatter 中每 rank 只保留 $M/N$，但必须送出对另外 $(N-1)/N$ 的贡献，至少发送 $\frac{N-1}{N}M$；all-gather 中全网还要分发 $(N-1)M$ 字节，平均每 rank 至少再发 $\frac{N-1}{N}M$。相加得

$$
V_{\text{AR}}\ge\frac{2(N-1)}{N}M,
$$

Ring 恰好取等，故在等长分段、通用数据的带宽模型里是带宽最优的。延迟侧依赖深度下界为 $\Omega(\log_2 N)$ 步，Ring 的 $2(N-1)$ 步在 $N$ 很大时远高于它，这正是小消息场景给 Tree/递归算法留出的空间。

### Tree：用对数步换带宽效率

树形归约把“先汇总、再广播”组织成二叉树：叶节点向上归约，内部节点合并，根拿到结果后沿树下发。为避免单根瓶颈，NCCL 等实现采用两棵互补二叉树，让每个 rank 在一棵中做内部节点、另一棵中做叶节点。若每层数据量减半，步数为

$$
T_{\text{tree}}\approx 2\log_2 N\,\alpha+\gamma\frac{2(N-1)}{N}\beta M,\qquad \gamma\ge1.
$$

$\gamma$ 是带宽效率惩罚：理想等分时每卡字节也能做到 $\frac{2(N-1)}{N}M$，但树的上层链路要承担聚合流量、不能像环那样让所有链路同时满载，实际有效带宽通常低于 Ring。因此**小消息用 Tree 降 $\alpha$ 项，大消息用 Ring 提带宽**。

### 递归倍增与递归减半—倍增

朴素**递归倍增**在第 $k$ 轮与 $r\oplus 2^k$ 交换整份当前结果，$\log_2 N$ 轮后所有 rank 得到完整和：

$$
V_{\text{RD}}=M\log_2 N,\qquad T_{\text{RD}}=\log_2 N(\alpha+\beta M).
$$

它步数最少，但每卡字节随 $\log N$ 增长。**递归减半—倍增**（Rabenseifner 型）在 reduce-scatter 阶段每轮把消息减半，合计 $M(1-1/N)$，all-gather 阶段反向倍增；两阶段各 $\log_2 N$ 步，每卡仍为 $\frac{2(N-1)}{N}M$：

$$
T_{\text{RH-D}}=2\log_2 N\,\alpha+\frac{2(N-1)}{N}\frac{M}{B}.
$$

代价是每轮消息大小不齐、对 $N=2^k$ 最友好（其他 $N$ 需 Bruck 类构造），拓扑映射也更复杂。这解释了为何存在更低延迟的带宽最优算法，工程上仍大量使用 Ring：环的步长均匀、易与拓扑和通道映射。

### 层次化 AllReduce：节点内聚、节点间扩

设每节点 $n$ 卡、共 $K$ 节点，$N=nK$。节点内先 reduce-scatter 留下 $M/n$ 的局部和；各节点同索引 GPU 组成跨节点环对该分片做 AllReduce；最后节点内 all-gather 还原：

$$
V_{\text{hier}}=2\frac{n-1}{n}M+2\frac{K-1}{K}\frac{M}{n},
$$

$$
T_{\text{hier}}=\frac{2(n-1)}{n}\frac{M}{B_{\text{nv}}}+\frac{2(K-1)}{K}\frac{M}{nB_{\text{ib}}}+O\big((n+K)\alpha\big).
$$

跨节点字节被除以 $n$，这是“TP/CP 放 NVLink 域内、DP 放节点间”的量化依据；前提是 $B_{\text{nv}}\gg B_{\text{ib}}$ 且 rank 与 NIC 同索引对齐。

## 算法流程与复杂度

Ring AllReduce 的输入输出与主循环如下；每步只发 $M/N$，额外接收缓冲也是 $M/N$。

```text
输入: rank r ∈ [0,N), 本地缓冲区 x[0..M), 段数 N, 归约算子 ⊕
输出: 所有 rank 上的 y = x_0 ⊕ ... ⊕ x_{N-1}
1  c[0..N-1] ← 把 x 均分为 N 段, 每段 M/N 字节
2  for s = 0 .. N-2:                      # reduce-scatter
3      send_idx ← (r - s) mod N
4      recv_idx ← (r - s - 1) mod N
5      send(c[send_idx], to=(r+1) mod N)
6      c[recv_idx] ← c[recv_idx] ⊕ recv(from=(r-1) mod N)
7  for s = 0 .. N-2:                      # all-gather
8      c[recv_idx=(r-s) mod N] ← recv(from=(r-1) mod N)
9      send(c[(r+1-s) mod N], to=(r+1) mod N)
10 return c[0] || c[1] || ... || c[N-1]
```

**复杂度**：时间 $O(N+M/B)$，精确为上式；每卡发送 $O(M)$ 字节、额外内存 $O(M/N)$ 至 $O(M)$；主机侧启动 $N$ 个通信操作。若 $M/N$ 小于 cache line 或最小协议包，连续模型失效，应按延迟记账并考虑树形算法。

## 手算示例：8 卡 AllReduce 与 128 卡分层

**算例一：$N=8$、$M=1$ GiB、$B=50$ GB/s、$\alpha=10\ \mu$s。** $1$ GiB $=1{,}073{,}741{,}824$ B，

$$
V=\frac{2\times7}{8}\times1{,}073{,}741{,}824=1{,}879{,}048{,}192\ \text{B}\approx1.879\ \text{GB}.
$$

带宽项 $1.879/50=37.58$ ms，延迟项 $14\times10\ \mu$s $=0.14$ ms，总时间 $37.72$ ms（逐步核对：每步 $128$ MiB，单步 $2.694$ ms，$14$ 步）。algbw $=1.0737/0.03772\approx28.47$ GB/s，busbw $=1.75\times28.47\approx49.81$ GB/s，几乎等于 $B$。

消息缩到 $1$ MB：单步 $125$ kB、传输 $2.5\ \mu$s，$14$ 步 $175\ \mu$s，其中延迟项占 $140\ \mu$s（80%）。同一组参数下四种算法对比：

| 算法 | 每卡发送量 | 步数 | $T(1\text{ MB})$ | $T(1\text{ GiB})$ |
| --- | --- | ---: | ---: | ---: |
| Ring | $1.75M$ | 14 | $175\ \mu$s | 37.72 ms |
| Tree（理想，$\gamma=1$） | $1.75M$ | 6 | $95\ \mu$s | 37.64 ms |
| 递归减半—倍增 | $1.75M$ | 6 | $95\ \mu$s | 37.64 ms |
| 朴素递归倍增 | $3M$ | 3 | $90\ \mu$s | 64.45 ms |

小消息时延迟决定胜负；大消息时朴素递归倍增因 $3M$ 被甩开，树形在 $\gamma=1.5$ 时要 $60\ \mu$s $+1.5\times37.58$ ms $=56.4$ ms，反而不如 Ring。两者相等点

$$
M^*=\frac{N(N-1-\log_2 N)\alpha}{(\gamma-1)(N-1)\beta}
$$

代入 $N=8$、$\gamma=1.5$ 得 $M^*\approx4.57$ MB：小于它用 Tree，大于它用 Ring。

**算例二：128 卡、16 节点 × 8 卡分层。** $M=1$ GiB，NVLink 4 单向 $B_{\text{nv}}=450$ GB/s（由双向 900 GB/s 折半，见 [NVIDIA NVLink](source:nvlink-page)），机间 $B_{\text{ib}}=50$ GB/s。节点内合计 $1.75M=1.879$ GB，耗时 $4.18$ ms；跨节点同步 $M/8=128$ MiB，在 16 节点环上每卡发 $2\times15/16\times128$ MiB $=251.7$ MB，耗时 $5.03$ ms；合计约 $9.21$ ms。若把全部 $2\times127/128\times1$ GiB $=2.131$ GB 按 50 GB/s 走机间，需要 $42.61$ ms；分层缩短约 4.6 倍。

**算例三：70B 模型的 ZeRO/FSDP 账本。** $P=70\times10^9$，通信 BF16，$M=140$ GB，$N=64$。DDP 每卡 $2\times63/64\times140=275.6$ GB；ZeRO-2（梯度 RS + 参数 AG）约 $2M=280$ GB；ZeRO-3/FSDP（再多一次反向参数 AG）为 $3\times63/64\times140\approx413.4$ GB。全跨机 50 GB/s 时分别约 $5.51$ s 与 $8.27$ s；实际大部分 within-node 且逐层重叠，这个秒数不是步时间，但它解释了 FSDP 为何必须层级分片与重叠。

## 变体、比较与权衡

把原语放回训练循环，各并行维的每步每卡通信量如下（$b_g$ 为梯度字节，$P$ 为参数量，$N_{\text{dp}}$、$N_{\text{tp}}$ 为并行度，忽略 $(N-1)/N$ 时取约等）：

| 训练模式 | 每步原语 | 每卡通信量 | 代价与假设 |
| --- | --- | --- | --- |
| DDP | 梯度 AllReduce | $\frac{2(N_{\text{dp}}-1)}{N_{\text{dp}}}b_gP\approx2M$ | 完整复制参数与优化器状态 |
| ZeRO-2 | 梯度 RS + 参数 AG | $\approx2M$ | 梯度与优化器状态分片；可拆层重叠 |
| ZeRO-3 / FSDP | 前向参数 AG + 反向参数 AG + 梯度 RS | $\approx3M$ | 比 DDP 多 50% 字节，换显存 |
| 张量并行 TP | 每层前向 2 次、反向 2 次 AllReduce | 每次 $2bsh$，组内 | 每层同步、延迟敏感；留在 NVLink 域 |
| 流水线并行 PP | 相邻 stage 点对点收发激活 | 每次 $2bsh$ 量级 | 量小但在调度关键路径；气泡见重叠单元 |
| 专家并行 EP | dispatch/combine all-to-all | 随 $k$、容量因子与路由变化 | 对分带宽敏感；细节见 MoE 主题 |

**All-to-All 的瓶颈在对分带宽。** 均匀时每 rank 发送 $(N-1)/N\cdot M$，与 AllGather 相同；但把 $N$ 个 rank 平分为两半，跨对分字节数为 $(N/2)(N/2)(M/N)=NM/4$，故

$$
T_{\text{A2A}}\ge\frac{NM}{4B_{\text{bisect}}}.
$$

取 $N=8$、$M=1$ GiB、$B_{\text{bisect}}=200$ GB/s，下界约 $2.147$ GB$/200$ GB/s $=10.74$ ms。MoE 还叠加 top-$k$ 放大、容量因子、padding 与路由偏斜；Ulysses 序列并行按头维重排 $Q,K,V$。细节归 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm) 与 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp)。若要在这些字节上继续压缩（BF16 口径、量化/误差反馈、ZeRO++ 的 qwZ/hpZ/qgZ、4-bit TP 与 EP 激活压缩及盈亏平衡），见 [通信压缩与低精度同步](unit:sys.train.communication.compression)，本单元不重复。

## 常见误区、反例与失效条件

1. **误区：AllReduce 每卡一定发送 $2M$。** 精确值是 $\frac{2(N-1)}{N}M$；$N=2$ 时只有 $M$，$N=8$ 时 $1.75M$。用 $2M$ 手算小规模集群会高估。
2. **误区：busbw 可以超过物理链路带宽。** busbw 是每卡发送量/时间，须与单向链路同口径比较；把双向 900 GB/s 当单向，或把多卡聚合带宽当单卡带宽，都会造成 2 倍或更大的误判。
3. **误区：Tree 在所有消息上都比 Ring 快。** 它只在 $\alpha$ 项主导时占优；大消息下上层链路与负载不均使 $\gamma>1$，算例一中 1 GiB 时 Tree 比 Ring 慢约 50%。
4. **误区：递归倍增总是带宽最优。** 朴素递归倍增每卡 $M\log_2 N$，$N=8$、1 GiB 时比 Ring 多约 1.7 倍时间；只有递归减半—倍增达到 $\frac{2(N-1)}{N}M$ 下界。
5. **误区：All-to-All 只看总字节。** 均匀时对分下界为 $NM/4$ 字节；MoE 的路由偏斜、容量因子和 rail 映射会把局部链路推高数倍，这是“总字节没变但步时间变长”的常见原因。
6. **失效条件**：消息小于最小协议包或 $\alpha\gg\beta M$ 时，连续模型与步数直觉失效；链路非全双工、存在超额订阅或慢节点时，环被最慢一跳拖住，$T_{\text{ring}}$ 仅是下界；$N$ 非 2 的幂时递归类算法需按通用构造修正步数与字节。

## 2024 年后的前沿与开放问题

2024 年后，研究重心从“单次 AllReduce 的最优算法”转向“万卡规模的拓扑、协议与训练栈协同”。[NCCL 用户指南](source:nccl-docs)（官方文档，2025）给出 Ring/Tree/NVLS 算法、LL/LL128/Simple 协议与拓扑/IB 调优参数；[Llama 3 技术报告](source:llama3-2024)（技术报告，2024）披露 24K H100 的 RoCE 集群用 400 Gb/s 互联与三层 Clos 承载集合通信；[MegaScale](source:megascale)（同行评议，NSDI 2025）在 12,288 GPU 上报告 multi-rail 组网、慢节点定位与 55.2% MFU（绑定其模型、精度与配置）。[DeepEP](source:deepep-repo)（开源项目，2025）为 MoE 提供高吞吐/低延迟两套 all-to-all 内核；[DualPipe](source:dualpipe-repo)（开源项目，2025）用双向流水线把 all-to-all 与计算重叠；[FSDP 通信终局](source:fsdp-comm-2026)（预印本，2026）研究 Copy Engine、RDMA 与 NVSwitch 上的布局感知集合通信。

开放问题：① 算法/通道/协议的选择阈值在不同硬件与拓扑上如何自动校准，减少人工调参；② all-to-all 尾延迟的路由、专家放置与多路径联合优化仍缺统一基准；③ 低精度网内归约（SHARP/NVLS 对 FP8/FP16）的舍入一致性需与收敛一起验证；④ 压缩与重叠的联合优化见 [通信压缩与低精度同步](unit:sys.train.communication.compression)。

## 自测与面试追问

以下 4 题用于自测，并非企业真题。

**1. 概念：为什么 AllReduce 可以拆成 reduce-scatter 与 all-gather，每卡为什么是 $2(N-1)/N\cdot M$？** 每人先负责 $1/N$ 的输出，把别人的贡献汇总到本地（每卡至少送出 $M(1-1/N)$），再把完整段分发（全网还需 $(N-1)M$，平均每卡 $(N-1)/N\cdot M$）。Ring 用 $N-1$ 步完成每阶段，恰好达到这个下界。

**2. 推导：$N=8$、$M=1$ MiB、$B=50$ GB/s、$\alpha=10\ \mu$s，Ring 与理想 Tree 各多久？** Ring：$V=1.75\times1{,}048{,}576=1{,}835{,}008$ B，带宽 $36.7\ \mu$s，延迟 $140\ \mu$s，合计约 $176.7\ \mu$s。Tree：6 步、同样 $V$，带宽 $36.7\ \mu$s 加延迟 $60\ \mu$s，约 $96.7\ \mu$s；差别全在步数。

**3. 应用：70B 模型 64 卡 BF16，DDP 与 FSDP 每卡每步各同步多少？FSDP 更多为何值得？** $M=140$ GB。DDP 每卡 $2\times63/64\times140\approx275.6$ GB；FSDP 为 $3\times63/64\times140\approx413.4$ GB，多约 50%。代价换来参数分片：每卡参数从 140 GB 降到约 2.2 GB，使 70B 可训练；逐层同步还能与计算重叠，层级分片把大部分流量留在 NVLink 内。

**4. 设计：某步计算 400 ms、梯度 AllReduce 暴露 150 ms，网络是瓶颈。你依次考虑什么？** 先把同步放进更近的域（节点内聚合 + 跨节点环，跨机字节降约 $1/n$）；再按层分桶与反向重叠，把暴露时间压到最后一桶；仍暴露再考虑减少字节（量化/层级分片，见 [通信压缩与低精度同步](unit:sys.train.communication.compression)）；最后才换更快的网络。若分桶与层级后通信已被 400 ms 计算基本隐藏（$T_{\text{exp}}\approx0$），继续压缩只增加量化开销与收敛风险，不应做。

## 参考资料

- [Horovod](source:horovod)：预印本（2018）；Ring-AllReduce 在数据并行训练中的工程化。
- [NCCL 用户指南](source:nccl-docs)：官方文档（2025，一手）；集合原语、Ring/Tree/NVLS、协议与调优参数。
- [ZeRO](source:zero)：同行评议（SC 2020）；优化器状态、梯度与参数分片的通信量来源。
- [ZeRO++](source:zero-pp)：预印本（2023）；qwZ、hpZ、qgZ 三项跨节点通信优化。
- [Megatron-LM 大规模训练](source:megatron-scale)：同行评议（SC 2021）；TP/PP/DP 组合与每层 AllReduce 分析。
- [Llama 3 技术报告](source:llama3-2024)：技术报告（2024）；24K H100 RoCE 集群与集合通信网络工程。
- [MegaScale](source:megascale)：同行评议（NSDI 2025）；12,288 GPU 的 multi-rail、慢节点与 MFU 数据。

## 覆盖检查与边界

本单元覆盖“AllReduce、AllGather 与 ReduceScatter”的全部要点：Ring 的 reduce-scatter 与 all-gather 两阶段、每卡发送约 $2(N-1)/N$ 倍数据量的推导；Tree 用 $O(\log N)$ 步降低延迟、适合小消息或层次化拓扑的条件；$N$ 卡 Ring 的每卡公式，以及 ZeRO-3/FSDP 每步约 $3\times$ 模型字节、ZeRO-2 约 $2\times$ 的换算；All-to-All 每卡字节随路由与容量因子变化、用于 MoE token 路由与序列并行、并对对分带宽敏感。通信压缩与低精度同步（BF16 口径、量化/稀疏/误差反馈、ZeRO++、4-bit TP、EP 激活压缩及盈亏平衡）在 [通信压缩与低精度同步](unit:sys.train.communication.compression) 中展开，本单元只保留字节账本与指针。

边界：重叠与调度归 [计算-通信重叠](unit:sys.train.communication.overlap)；通信域、rank 映射与拓扑感知调度归 [通信域与拓扑感知调度](unit:sys.train.communication.topology)；算法/协议选择、NVLS/SHARP 与设备侧传输归 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)；压缩见 [通信压缩与低精度同步](unit:sys.train.communication.compression)。MoE 路由与 dispatch/combine 内核归 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)；SP/CP 细节归 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp)；物理链路规格归 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)、[InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma) 与 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)。
