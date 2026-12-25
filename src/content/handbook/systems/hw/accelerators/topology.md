---
uid: sys.hw.accelerators.topology
kind: unit
title: 集群拓扑与通信域
description: 以 Llama 3 的 24K H100 RoCE 集群与 MegaScale 万卡系统为例，拆解三层 Clos、pod/rack/rail 结构、超额订阅比，以及 TP/DP/PP/EP 的拓扑放置与通信域设计。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

把上万张 GPU 连起来并不等于得到一个万卡训练系统。Llama 3 的 405B 模型在最多 16K 张 H100 上预训练，集群本身有 24K 张 GPU；它的 RoCE 网络是三层 Clos：机架内 16 张 GPU 接一台 ToR 交换机，192 个机架组成一个 3,072 张 GPU、无超额订阅的 pod，8 个 pod 通过聚合交换机组成 24K 集群，聚合层却只有 1:7 的超额订阅（[Llama 3 技术报告](source:llama3-2024)）。为什么同一张网里，pod 内可以做到全带宽而对分（bisection），pod 之间却故意只给七分之一？为什么 405B 只用 16K 卡、还拿下了 41% 的 BF16 MFU？同一份并行配置，如果 rank 映射把 TP 组拆到不同机架，性能会掉多少？

拓扑（topology）回答的是“通信模式如何匹配物理连接”：哪些 GPU 在同一 NVLink 域、哪些在同一机架/pod、哪些必须跨过超额订阅层；TP、CP、PP、DP 与 EP 各自该放在哪一层；rank 编号、NCCL 通道数与网络超额订阅如何共同决定集合通信的有效带宽。本单元围绕四个问题展开：

1. 三层 Clos、pod、rack、rail 与多平面/多 rail 网络各自的结构是什么？超额订阅比如何定义、如何影响跨层带宽？
2. TP、DP、PP、EP、CP 的流量特征（数据量、频率、延迟敏感性、通信模式）分别是什么？应如何映射到拓扑？
3. Llama 3 的 24K H100 RoCE 集群与 MegaScale 的万卡以上集群怎样组织网络、放置作业、缓解拥塞与长尾？
4. 拓扑感知 rank 映射、NCCL 通道数与超额订阅如何定量影响 AllReduce/All-to-All 的实测带宽？

学完本单元，你应能：

1. 画出一个三层 Clos 集群的机架、pod、聚合层，并计算每层带宽、GPU 数与超额订阅比。
2. 推导 ring AllReduce 的每 GPU 通信字节数与时间，并解释为什么它几乎不随 GPU 数增长（在无超额订阅时），而超额订阅会让跨层流量按比例变慢。
3. 对给定模型与并行配置（如 Llama 3 405B 的 TP=8、PP=16、DP=128）计算组内/组间通信量，并给出 TP/CP/PP/DP/EP 的放置方案。
4. 解释 rail-optimized、multi-rail/multi-plane 的原理与前提，说明 rank 映射和 NIC 对齐为什么影响 ECMP 冲突与尾延迟。
5. 区分“集群规模”与“实际训练使用的 GPU 数”，识别把 24K 集群说成“用 24K 卡训练”、把超额订阅当成全网限速等误区。

## 先修与直觉

先修包括 [计算机网络](topic:fnd.eng.networks) 的拓扑与路由、[NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink) 的机内高带宽域、[InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma) 的机间协议，以及 [张量并行（TP）](unit:sys.train.parallel.tp)、[数据并行（DP/FSDP）](unit:sys.train.parallel.dp)、[流水线并行（PP）](unit:sys.train.parallel.pp) 与 [专家并行（EP）](unit:sys.train.parallel.ep) 的基本通信模式。集合通信算法见 [集合通信与重叠](unit:sys.train.communication.collectives)，作业调度与慢节点见 [作业调度与拓扑放置](unit:sys.train.cluster.scheduling)。

直觉上把集群想成一座城市：**NVLink 是楼内电梯**，连接同一节点（或 NVL72 机架）的 GPU；**ToR 是小区支路**；**pod 是城区主干道**，设计成不堵车（无超额订阅）；**聚合层是城际高速入口**，车多路少，按 1:7 收敛；**rail 是每条车道专供某一类车辆**：第 i 张网卡只上第 i 条 rail，避免所有车挤在一条路上。rank 映射就是给每张 GPU 分配“从哪个门出发、走哪条路”；TP 这种每层都要同步的“高频通勤”应留在楼内，DP 这种“每小时一次的大货车”可以走城际高速，PP 是少量点对点快递，EP 是突发的大量小包裹、最怕交叉口拥堵。

直觉有三个边界。第一，**无超额订阅只保证pod 内**，聚合层的 1:7 意味着跨 pod 流量最多只能用到边缘带宽的约 1/7；fraction 越高，慢得越多。第二，**端口带宽不等于有效带宽**：NCCL 通道、环顺序、哈希冲突、PFC/ECN 与慢节点都会打折，拓扑只是上界。第三，**集群大小不等于作业大小**：24K 集群不等于 405B 训练用了 24K 卡；本页所有配置都区分“集群规模”与“作业使用的 GPU 数”。

## 严格定义、符号与假设

**定义（Clos / fat-tree 网络）**：由多层交换机组成的层次化网络。三层 Clos 通常分为接入（leaf/ToR）、中间（spine/cluster）与顶层（superspine/aggregation）；若每层上下行带宽相等、任意两端之间都有等价路径，则称为无阻塞（non-blocking）或全对分（full bisection）。对经典的 k 端口 fat-tree，用三层 k 端口交换机能无阻塞连接 $k^3/4$ 台主机（例如 k=64 时为 65,536 台）。

**定义（pod、rack 与轨道/rail）**：rack 是一组共享 ToR 的服务器；pod 是由中间层交换机互连、保证全对分带宽的一组 rack；rail-optimized 指服务器内每张网卡按索引接到不同的 leaf/spine 轨道，同一索引的网卡组成一条 rail。这样 GPU 的 NIC 索引、rail 编号与 rank 组可以对齐，避免跨 rail 跳转。

**定义（超额订阅比）**：记某层的下行聚合带宽为 $D$、上行聚合带宽为 $U$，则超额订阅比为

$$
\sigma = \frac{D}{U}.
$$

$\sigma=1$ 即无超额订阅；$\sigma=7$ 意味着下行能送来 7 份流量，但上行只能同时送出 1 份。跨层流量的有效带宽至多为 $U=D/\sigma$；若一个集合通信有比例为 $f$ 的字节必须跨过该层，其相对无阻塞时的减速因子近似为

$$
\text{slowdown}(f,\sigma) \approx (1-f) + \sigma f = 1 + (\sigma-1) f .
$$

**定义（multi-rail 与 multi-plane）**：multi-rail 强调“每张网卡接不同的交换机/轨道，按 rail 划分”；multi-plane 强调“多个相互独立的并行网络平面，每个平面有自己的交换机与地址空间/路径”，用于分散流量与故障域。两个词常被混用；本页在 MegaScale 处按论文原文使用 multi-rail，并说明它与多平面思路的关系。

| Llama 3 集群层级（2024） | 规模与组成 | 连接方式 | 超额订阅 / 口径 |
| --- | --- | --- | --- |
| GPU 间互联 | 每 GPU 一条 400 Gb/s 链路（50 GB/s 单向） | RoCE（405B）；较小模型用 NVIDIA Quantum2 InfiniBand | 论文明确 400 Gbps interconnects between GPUs |
| 机架（rack） | 16 GPU（两台服务器 × 8 GPU） | 一台 Minipack2 ToR 交换机 | 机架内共享 ToR |
| pod | 192 个机架 = 3,072 GPU | Cluster Switches 组成三层 Clos 的中间层 | **full bisection，无超额订阅** |
| 集群 | 8 个 pod = 24,576 GPU（24K） | Aggregation Switches 连接同一数据中心建筑内 8 个 pod | **1:7 超额订阅**；405B 预训练最多使用 16K GPU |

上表来自 Llama 3 技术报告的网络与并行章节（[Llama 3 技术报告](source:llama3-2024)）；“24K”是集群总规模，405B 预训练的上限是 16K 卡，两者不能混用。

## 拓扑结构、超额订阅与并行放置机制

### 三层 Clos 的容量核算

先看 pod 内部。设每个 GPU 的网卡端口单向带宽为 $b$，一个 pod 有 $N_p$ 张 GPU，则 pod 边缘的聚合带宽为

$$
B_{\text{pod}} = N_p\,b .
$$

对 Llama 3 的 pod：$N_p=3{,}072$，$b=400\ \text{Gb/s}=50\ \text{GB/s}$，所以 $B_{\text{pod}}=3{,}072\times50=153{,}600\ \text{GB/s}=153.6$ TB/s（单向）。192 个机架每架 16 GPU，$192\times16=3{,}072$，与 pod 规模一致；每架边缘为 $16\times50=800$ GB/s 单向。要让 pod 内全对分，ToR 的上行与 192 架接入的中间层必须提供与下行匹配的带宽；这需要三层 Clos 的中间层按“上下行 1:1”配置交换机与链路。

再看集群层。24,576 张 GPU 的边缘总带宽为 $24{,}576\times50=1{,}228.8$ TB/s（单向）。聚合层把 8 个 pod 连起来，但只给 1:7 的超额订阅，因此从整个集群看，跨 pod 的同时可服务带宽约

$$
B_{\text{cross}} \approx \frac{B_{\text{edge}}}{\sigma}
= \frac{1{,}228.8}{7}
\approx175.5\ \text{TB/s}\ (\text{单向}).
$$

这不是说“集群只有 175.5 TB/s”，而是说**跨 pod 的流量**同时最多用这么多；pod 内仍然是 153.6 TB/s/ pod 的满带宽。这个设计把成本从“所有 pod 之间全对分”转移到“pod 内全对分 + 少量跨 pod 通道”，前提是并行策略与调度器能把大部分通信留在 pod 内、并把跨 pod 通信错开或重叠。

**通用 sizing。** 对 k 端口交换机的三层 fat-tree：若每台交换机 k 个端口、按标准 fat-tree 接线，可无阻塞连接 $k^3/4$ 台主机。$k=64$ 时 $64^3/4=65{,}536$ 台，足够覆盖 24K 集群；24,576 个 GPU 至少需要 $24{,}576/64=384$ 台 64 端口接入交换机（仅按端口数算，未计上联与冗余）。这也解释了为什么三层就够：单层或两层在 64 端口下覆盖不了数万端点，而三层 fat-tree 的代价是更多光模块、布线与延迟跳数；于是工程上常在三层中保留接入与中间层的无阻塞、在顶层接受超额订阅，换取成本与规模。

### 并行维度与流量特征

不同并行的通信模式差异很大，放置规则应来自流量而不是直觉。Llama 3 论文把并行维度顺序定为 **[TP, CP, PP, DP]**：越靠内的维度需要越高带宽与越低延迟，通常限制在同一服务器内；越靠外越能容忍延迟，DP（FSDP）放在最外层，因为它可以异步预取分片权重并重叠梯度求约。下面把常见维度展开：

| 并行维度 | 通信模式 | 每步数据量 | 频率与延迟敏感性 | 推荐放置 |
| --- | --- | --- | --- | --- |
| TP | 每层前/后向的 AllReduce（或 AllGather/ReduceScatter） | 大（与激活大小成正比） | 每层多次，极敏感 | 同一 NVLink 域（8 GPU 节点；NVL72 可到 72 GPU） |
| CP | 序列分片上的 AllGather/ReduceScatter（注意力） | 大（与序列长度成正比） | 每层，敏感 | 高带宽域内或同 pod；长上下文时跨节点需靠近 |
| PP | 相邻阶段的点对点 send/recv | 小（仅阶段边界激活） | 每微批一次，延迟敏感但量小 | 相邻阶段放在少跳的节点/pod；避免所有阶段边界跨超额订阅层 |
| DP（FSDP） | 梯度 AllReduce 或 ReduceScatter | 大（模型/分片梯度） | 每步一次，可预取并重叠 | 最外层，可跨节点/跨 pod；用拓扑感知分组减少跨 pod |
| EP | All-to-All（token 路由） | 中到大、突发、多对多 | 每层，极敏感于拥塞与尾延迟 | 同一非阻塞 pod 内，尽量 rail 对齐；跨 pod 需谨慎 |

**Llama 3 的 4D 配置**（论文 Table 4）：在 8,192 张 GPU 上取 TP=8、CP=1、PP=16、DP=64，序列长度 8,192，每 DP 组 batch 32，全局 batch 16M token，得到 430 TFLOPs/GPU、BF16 MFU 43%；在 16,384 张 GPU 上取 TP=8、CP=1、PP=16、DP=128，每 DP 组 batch 16，MFU 41%；长上下文 131,072 token 时取 TP=8、CP=16、PP=16、DP=8，MFU 38%。三组配置的 TP×CP×PP×DP 分别为 $8\times1\times16\times64=8{,}192$、$8\times1\times16\times128=16{,}384$、$8\times16\times16\times8=16{,}384$，与使用的 GPU 数一致。MFU 从 43% 降到 41% 的原因之一是全局 batch 固定时每 DP 组 batch 减小，计算/通信比下降——这说明拓扑与并行配置必须与 batch 预算一起看。

### 拓扑感知 rank 映射与 NCCL 通道

rank 映射看似只是编号，实际决定了集合通信的“邻居”关系。ring 算法的每个 rank 只与前后两个邻居通信；如果 rank 顺序把原本同节点的 GPU 拆到跨 pod 的位置，环的每一步都会经过超额订阅层，且最慢一跳决定整环速度。反向，若把同节点/同 pod 的 GPU 编成连续 rank，并让 ring 的相邻 rank 落在同一 NVLink 域或同一 rail，就能让大部分步骤走本地高速链路。

NCCL 会探测 GPU、NVLink、PCIe 与网卡拓扑，构建 ring/tree 通道；通道数决定并发度：通道太少，单通道无法打满多条 NVLink/多张网卡；通道太多，多个通道争用同一物理边或跨 pod 链路，反而加重拥塞。NCCL 的拓扑探测、通道选择与网络适配细节见 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)；本单元强调它如何与物理拓扑互动：

```text
输入: 集群拓扑 T（GPU、NVLink 域、机架、pod、rail、聚合层超额订阅比 σ）
      并行配置 (TP, CP, PP, DP, EP) 与每组 rank 数
输出: 全局 rank → 物理 GPU 的映射；跨层流量估计
1  把每个 TP 组放入同一 NVLink 域（同节点 8 卡；大 TP 用 NVL72 机架）
2  把 TP 组内 rank 连续编号；使 ring 的相邻 rank 落在同一 NVLink 域/同一 rail
3  在 TP 之外，把 CP 组放入同 pod 的高带宽节点；尽量不跨聚合层
4  将 PP 的相邻 stage 放在少跳节点/同 pod；优先同 pod 的机架顺序
5  将 EP 组放入同一 pod 的非阻塞域，并让 NIC 索引与 rail 编号对齐
6  将 DP（FSDP）组作为最外层；按 pod 分组，优先同 pod reduce-scatter
7  用拓扑感知调度把通信密集的作业放入同一组 ToR/pod
8  估计: intra_pod_bytes + σ × cross_pod_bytes；若超过预算则回到 1 调整
复杂度: 构造映射 O(G log G)；评估 O(E) 条物理/逻辑边
```

### Rail-optimized、multi-rail 与多平面

**rail-optimized** 的基本思想是让“每个 GPU 的第 i 张网卡只连到第 i 条 rail 的 leaf/spine”。在 8 卡服务器配 8 张网卡的常见设计里，GPU 0 的网卡接 rail 0，GPU 1 的网卡接 rail 1，依此类推。这样做的收益是：同一个 DP 组或 EP 组中的第 i 个 rank 使用第 i 条 rail，组内通信留在各自 rail 内，不需要跨 rail 再绕回；每条 rail 只需承担本 rail 的流量，ECMP 哈希冲突的机会减少。代价是**必须做 rank 映射对齐**：如果 rank i 被放到 NIC j≠i 的 GPU 上，原本设计为“rail 内”的流量会变成跨 rail 流量，需要经过主机或上层交换机，带宽下降且更难预测。rail-optimized 不是“自动负载均衡”，它把均衡问题前移到作业放置与 NIC 分配。

**multi-rail** 与 **multi-plane** 常被混用。MegaScale 论文的表述是 multi-rail：一台服务器有 8 张 200G 网卡，分别接到 8 台不同的 ToR 交换机；同一组 ToR 可以覆盖最多 64 台 GPU 服务器；训练调度会把数据密集的节点放在同一 ToR 下，减少交换机跳数与 ECMP 冲突（[Jiang et al., 2024](source:megascale)）。multi-plane 则更强调多个独立的网络平面（各自有交换机与路径），用于把流量与故障域分开。二者的共同目标是避免所有流量挤在同一组交换机/链路上，但术语、接线与故障模型不同，写架构文档时应明确采用哪一种。

## 手算示例：Clos 容量、超额订阅与 405B 配置

**算例 1：Llama 3 的 pod 与聚合层。** 24,576 张 GPU = 8 pod × 3,072 GPU；每个 pod 192 机架 × 16 GPU。每 GPU 400 Gb/s = 50 GB/s 单向，因此：

$$
B_{\text{pod}} = 3{,}072\times50 = 153.6\ \text{TB/s},\qquad
B_{\text{rack}} = 16\times50 = 0.8\ \text{TB/s}.
$$

24K 集群边缘总带宽 $24{,}576\times50=1{,}228.8$ TB/s（单向）；按 1:7 超额订阅，跨 pod 容量约 $1{,}228.8/7=175.5$ TB/s（单向）。若某个作业有 50% 的字节必须跨 pod（$f=0.5$），减速因子为 $1+(7-1)\times0.5=4$；若只有 10% 跨 pod（$f=0.1$），减速因子为 $1+6\times0.1=1.6$。这就是为什么 Llama 3 要让并行与调度拓扑感知、尽量减少跨 pod 通信。

**算例 2：405B 配置与 DP 梯度通信。** 405B 模型在 16,384 张 GPU 上取 TP=8、CP=1、PP=16、DP=128，验证 $8\times1\times16\times128=16{,}384$。对一张 GPU，它负责的模型分片（TP×PP 维度内）参数规模为

$$
\frac{405\times10^9}{8\times16}\approx3.164\times10^9\ \text{参数},
$$

以 bfloat16 存储梯度为 $3.164\times10^9\times2\approx6.33\ \text{GB}$。DP=128 的 FSDP reduce-scatter 每张 GPU 需发送

$$
\frac{N-1}{N}\times S = \frac{127}{128}\times6.33\ \text{GB}\approx6.28\ \text{GB},
$$

在 50 GB/s 单向带宽上约需 $6.28\times10^9/50\times10^9=125.6$ ms。作为对照，16M token 的全局 batch、405B 参数的一步训练量约为 $6\times405\times10^9\times16\times10^6=3.89\times10^{19}$ FLOPs；除以 16,384 张 GPU × 400 TFLOPs/GPU（论文 Table 4 的实测每 GPU 吞吐），一步约

$$
t_{\text{step}}\approx\frac{3.89\times10^{19}}{16{,}384\times400\times10^{12}}
\approx5.93\ \text{s}.
$$

也就是说，DP reduce-scatter 的理想通信时间约 126 ms，占总步长约 2%；它在实际系统中被切块并与反向计算重叠，因此 MFU 能达到 41%（而非被 126 ms 完全串行拖累）。若它在未分片的情况下做 AllReduce，字节数为 $2\times\frac{127}{128}\times6.33\approx12.56$ GB，时间约 251 ms；FSDP 的 reduce-scatter 正好把通信量减半。

**算例 3：ring AllReduce 随 GPU 数的缩放。** 设每 GPU 单向带宽 50 GB/s，消息 $S=1$ GB。ring AllReduce 每 GPU 的字节数为 $\frac{2(N-1)}{N}S$，时间 $T=\frac{2(N-1)}{N}\frac{S}{B}$：

- $N=8$：系数 $1.75$，$T=1.75\times1\ \text{GB}/50\ \text{GB/s}=35.0$ ms；
- $N=1{,}024$：系数 $1.998$，$T=1.998\times1\ \text{GB}/50\ \text{GB/s}=39.96$ ms。

在理想无阻塞网络中，ring 的每 GPU 时间几乎不随 $N$ 增长——这是“带宽受限”而非“延迟受限”的结论。但若跨 pod 比例为 $f$、超额订阅比 $\sigma=7$，跨 pod 部分变慢为 $\sigma$ 倍，时间近似乘以 $(1-f)+\sigma f$。若 $f=1$（所有流量跨 pod），1 GB 的 AllReduce 会从约 40 ms 变成约 280 ms；这也提醒我们，ring 的可扩展性前提是“拓扑上对称、每条边带宽相同”，而真实集群的分层超额订阅会打破这个前提。

**算例 4：三层 fat-tree 的规模。** $k=64$ 端口的 fat-tree 可无阻塞连接 $64^3/4=65{,}536$ 台主机，足以容纳 24,576 张 GPU；24,576 个 400G 端口至少需要 $24{,}576/64=384$ 台接入交换机。若把三层都做成无阻塞，需要更多交换机与光模块；Llama 3 选择 pod 内无阻塞、聚合层 1:7，是在成本与规模之间做取舍。

## 变体与对比

| 拓扑方案 | 结构 | 优点 | 代价与失效条件 | 适用场景 |
| --- | --- | --- | --- | --- |
| 三层 fat-tree / Clos（全对分） | 接入-中间-聚合三层，每层上下行 1:1 | 任意两端带宽可预测、无超额订阅；支持任意 all-to-all | 交换机与光模块数量随规模增长快、成本高；跨层跳数多 | 对 all-to-all 敏感的大规模训练、通用 HPC |
| 分层 Clos + 顶层超额订阅 | 接入/中间全对分，聚合层 1:7（Llama 3） | 大幅降低跨 pod 成本；pod 内性能可预测 | 跨 pod 流量受限，需并行与调度配合；跨 pod 比例高时急剧变慢 | 万卡 LLM 训练（pod 内主通信、跨 pod 少数） |
| rail-optimized | 每 GPU 第 i 张网卡接第 i 条 rail；同索引 rail 独立 leaf/spine | 组内通信留在 rail；减少跨 rail 与哈希冲突 | 必须 rank/NIC 对齐；rail 间流量不均时利用率下降；需要专门的调度与映射 | DP/EP 按 rank 索引分布的集群（如多家云厂商的 GPU 集群） |
| multi-rail / multi-plane | 每服务器多张网卡分接多台交换机；或独立并行网络平面 | 增加并发路径与故障域隔离；降低单交换机热点 | 接线与运维复杂；若路径/rank 不对齐，多路径收益有限；术语与实现不统一 | 万卡以上训练（MegaScale 的 8×200G multi-rail） |
| 光可重构拓扑（OCS） | 用光路交换动态重配 pod/环面连接 | 可绕行故障、按作业重组拓扑、提高利用率 | 重配粒度粗、与调度耦合；不是逐包路由（见 TPU 单元） | TPU pod 等专用加速器集群（TPUv4） |

## 常见误区、反例与失效条件

1. **误区：24K 集群就是用 24K 卡训练 405B。** Llama 3 的 RoCE 集群有 24K GPU，但 405B 预训练最多使用 16K 卡（论文脚注明确说明）；8K 与 16K 的 MFU 分别是 43% 与 41%。把集群规模当作业规模，会高估并行度、低估每卡 batch 与通信比。

2. **误区：超额订阅比 1:7 意味着整个集群带宽只有七分之一。** 超额订阅只作用于**跨聚合层的流量**：pod 内仍是 153.6 TB/s 的满带宽；只有跨 pod 的字节受影响（近似减速 $1+6f$）。如果作业把 TP/PP 放在 pod 内、只让少量 DP 流量跨 pod，整体损失可以很小；反之，若把 TP 跨 pod 放置，慢的就不只是 1/7，而是每层都被拖慢。

3. **误区：rail-optimized 一定比普通 fat-tree 快，或者买了 rail 交换机就自动均衡。** rail-optimized 的收益依赖 rank 映射与 NIC 索引对齐；如果 rank 放置与 rail 不一致，流量会跨 rail 绕行，反而比普通 fat-tree 更难预测。此外 ECMP 仍可能在单条 rail 内产生哈希冲突，需要多流、增强哈希或流片等手段。

4. **误区：ring AllReduce 的时间随 GPU 数线性增长。** 在带宽受限、无阻塞、每条边等带宽的假设下，ring 的每 GPU 字节数 $\frac{2(N-1)}{N}S$ 趋近 $2S$，几乎不随 $N$ 增长；真正让时间增长的是延迟、跨层超额订阅、链路不对称与慢节点。相反，如果网络是延迟受限（小消息），步数 $O(N)$ 才会主导。

5. **误区：TP 可以跨节点，只要 InfiniBand 够快。** NVLink 单向 450 GB/s（H100）与 400 Gb/s 网卡单向 50 GB/s 差 9 倍；TP 每层都要 AllReduce，跨节点会把每层通信时间放大约一个数量级。除非使用 NVL72 把 NVLink 域扩到机架，否则 TP 应留在节点内。

6. **误区：MegaScale 用“多平面”网络。** MegaScale 论文的术语是 multi-rail：每服务器 8 张 200G 网卡接到 8 台不同交换机；多平面（multi-plane）是相关但不同的概念。把二者混用会导致对故障域与接线方式的误解。

7. **其他失效条件：** rank 顺序与拓扑错位使 ring 跨慢链路；NCCL 通道数不足（打不满多网卡）或过多（争用同一链路）；慢节点/PFC 反压让整个集合操作等最慢者；pod 间超额订阅层成为 incast 热点；调度器把通信密集的作业拆到多个 pod；长上下文 CP 跨 pod 导致每层 all-gather 跨过 1:7 层。

## 2024 年后的前沿与开放问题

**Llama 3 的 24K H100 RoCE 集群（2024，技术报告/预印本）** 给出了工业界最完整的公开拓扑之一：24K 集群、三层 Clos、每 pod 3,072 GPU 且 pod 内无超额订阅、聚合层 1:7、每 GPU 400 Gb/s；405B 预训练最多用 16K GPU，采用 TP=8、CP=1/16、PP=16、DP=64/128/8 的 4D 并行，BF16 MFU 38–43%（[Llama 3 技术报告](source:llama3-2024)）。其工程要点包括：并行维度顺序按带宽/延迟需求排列（`[TP, CP, PP, DP]`），TP 在服务器内；模型并行与作业调度都感知拓扑，尽量减少跨 pod 通信；集合库在每对 GPU 间创建 16 条网络流并用增强 ECMP 分散到不同路径；spine 使用 deep-buffer 交换机吸收集合通信的瞬态拥塞，从而在没有传统 DCQCN 的情况下运行 24K 集群。这是单家生产系统的报告，不能直接当作所有 RoCE 集群的通用配置，但它证明了“拓扑—并行—调度—网络调优”必须联合设计。

**MegaScale（2024，NSDI 2025 同行评议）** 在超过 10,000 张 Ampere GPU 的生产集群上训练 175B 模型，12,288 GPU 达到 55.2% MFU（比 Megatron-LM 提升 1.34 倍），并报告 530B 模型在 20,480 GPU 上的弱扩展实验；MFU 随 GPU 数增加从 59.1% 降到 55.2%，原因是固定 batch 下计算/通信比下降（[Jiang et al., 2024](source:megascale)）。其网络与拓扑要点：数据中心网络基于 Broadcom Tomahawk 4（25.6 Tbps、64×400 Gbps 端口），三层 CLOS-like 拓扑连接超过 10,000 GPU，每层下行:上行 = 1:1（32 下行端口、32 上行端口）；ToR 把每个 400G 下行拆成两个 200G 下行，用 AOC 线缆连接；每台服务器 8 张 200G 网卡以 multi-rail 方式接到 8 台不同交换机，同一组 ToR 可覆盖最多 64 台 GPU 服务器；训练调度把数据密集的节点放在同一 ToR 下以减少跳数与 ECMP 冲突。拥塞控制上，默认 DCQCN 在大规模 all-to-all 下引发大量 PFC 与队头阻塞，MegaScale 采用结合 Swift RTT 测量与 DCQCN ECN 响应的混合算法，并调优 NCCL 重传超时与网卡 `adap_retrans`；通信组初始化从 $O(n^2)$ 全局屏障优化到 $O(n)$，在 2048 GPU 上低于 5 秒、在超过 10,000 GPU 上低于 30 秒。这些是“拓扑感知调度 + 协议调优”降低长尾与拥塞的具体做法。

**开放式问题**：① 在超大规模集群中，聚合层超额订阅应设多少？Llama 3 的 1:7 是一个数据点，但随着 MoE/EP 的 all-to-all 比例上升，1:7 是否仍然合适需要重新评估；② rail-optimized 与 multi-plane 的最佳组合、rank 映射能否由编译器/调度器自动生成，而不是靠人工配置；③ 光可重构拓扑（OCS）能否在 GPU 集群中复制 TPUv4 的收益，把故障绕行与作业重配自动化；④ 给定功率与成本约束，scale-up（NVL72）与 scale-out（800G/1.6T 以太网/UEC）的预算应如何分配；⑤ 拓扑感知的集合通信（含 NCCL 通道、SHARP/NVLS 在网归约）如何在多租户、异构硬件与故障频发的环境中保持可预测的尾延迟。上述问题需要公开的拓扑、基准与配置，而非只报告峰值。

## 自测与面试追问

以下 5 题用于自测，不是企业真题。

**1. 概念：三层 Clos 的 pod 与聚合层各解决什么问题？为什么 Llama 3 在聚合层接受 1:7 超额订阅？** pod 由 192 个机架、3,072 张 GPU 组成，中间层交换机提供全对分带宽，使 pod 内 all-to-all/AllReduce 可预测；聚合层只在 8 个 pod 之间提供带宽，主要承载跨 pod 的 DP/PP 等流量。1:7 大幅降低交换机与链路成本，前提是并行与调度把绝大部分通信留在 pod 内。

**2. 计算：pod 内 3,072 GPU、每 GPU 400 Gb/s，pod 边缘单向带宽多少？24K 集群聚合层跨 pod 带宽多少？** 400 Gb/s = 50 GB/s；pod 为 3,072×50 = 153.6 TB/s 单向；24K 集群边缘 24,576×50 = 1,228.8 TB/s，按 1:7 得跨 pod 约 175.5 TB/s 单向。若 50% 字节跨 pod，减速因子约 4。

**3. 计算：405B 模型 TP=8、PP=16、DP=128、bf16 梯度，每 GPU 的 DP reduce-scatter 通信量多少？在 400 Gb/s 上多久？** 每 GPU 的 TP×PP 分片参数 405B/128 = 3.164B，梯度 6.33 GB；reduce-scatter 每 GPU 发送 $(127/128)\times6.33\approx6.28$ GB；在 50 GB/s 下约 125.6 ms。若改用不分片的 AllReduce，则约 12.56 GB、251 ms。

**4. 诊断：一个 8K 卡作业的 AllReduce 比预期慢 3 倍，拓扑显示 pod 内无超额订阅，你会查什么？** 先看 rank 顺序是否让 ring 跨过 pod 或跨 rail；检查 TP/DP 组是否被放到了跨 pod 的位置（跨 pod 比例 $f$ 高）；检查 NCCL 通道数与网卡/rail 是否对齐、是否只用了部分网卡；看 ECMP 哈希冲突与 PFC/ECN 计数；查慢节点或链路降速；对比实际跨层流量与预算，而不是只看总端口带宽。

**5. 设计：一个 1T 参数 MoE 模型，EP 的 all-to-all 很大，你会如何选择/调整拓扑与放置？** 先估算 EP all-to-all 的每步字节数与 fan-out，判断它能否放在 pod 内非阻塞域（Llama 3 的 pod 是 3,072 GPU；NVL72 是 72 GPU）；优先把 EP 组放在同一 pod 并 rail 对齐，减少跨 pod 与哈希冲突；若 EP 组必须跨 pod，需评估 1:7 超额订阅带来的 $(1+6f)$ 减速，考虑增加跨 pod 容量、改用 multi-plane 或把部分专家复制/重排；同时把 TP 留在 NVLink 域、把 DP 放最外层，并用拓扑感知调度把通信密集作业放在同一 ToR/pod。

## 参考资料

- [The Llama 3 Herd of Models](source:llama3-2024)：技术报告（2024，预印本）；24K H100 RoCE 集群、三层 Clos、每 pod 3,072 GPU、聚合层 1:7 超额订阅、405B 预训练最多 16K GPU、4D 并行与 38–43% MFU。
- [MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs](source:megascale)：同行评议（NSDI 2025）；万卡以上 Ampere 集群的三层 CLOS-like 网络、Tomahawk 4 与 64×400G、8×200G multi-rail、64 服务器/Tor 组、拓扑感知调度、Swift+DCQCN 混合拥塞控制与 55.2% MFU。
- [NVIDIA NVLink 页面](source:nvlink-page)：官方文档（一手，2025）；NVLink 8/72 GPU 域与 8 卡/机架 scale-up 的边界，用于对比“节点内 TP”与“机架内 TP”。
- [Ultra Ethernet Consortium 官网](source:uec-spec)：开放标准（2025）；UEC 1.0/1.1 对多路径、快速拥塞反应与尾延迟的目标，是 scale-out 网络演进的参照。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① Llama 3 的 24K H100 RoCE 集群采用三层 Clos（每 pod 3,072 GPU、pod 内无超额订阅、聚合层 1:7），405B 预训练最多使用 16K 卡，并采用 `[TP, CP, PP, DP]` 顺序与拓扑感知的模型并行/调度/rank 划分；② TP 映射到节点内 NVLink 域、DP 跨节点、PP 按相邻阶段少跳放置、EP 按突发 all-to-all 放在非阻塞 pod 并 rail 对齐；③ 网络超额订阅比、拓扑感知 rank 映射与 NCCL 通道数如何共同影响集合通信带宽（公式、手算与伪代码）；④ MegaScale 的万卡以上系统用三层 CLOS-like、8×200G multi-rail、拓扑感知调度（数据密集节点同 ToR）与拥塞/重传调优降低长尾与拥塞。并注明 MegaScale 论文使用 multi-rail 一词，与 multi-plane 相关但不同，具体接线与配置以论文为准。

边界说明：NVLink/NVSwitch 的链路规格、域大小与 NCCL ring/tree 基本概念归 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)；RDMA verbs、GPUDirect RDMA、InfiniBand/RoCE 的 PFC/ECN 与 UEC/CXL 协议机制归 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)；TPU 的 ICI 环面与 OCS 归 [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu)；集合通信算法的完整推导、计算-通信重叠与压缩归 [集合通信与重叠](topic:sys.train.communication)；作业调度、慢卡放置与集群容错归 [集群调度、容错与检查点](topic:sys.train.cluster)；MFU 的完整定义与训练效率归 [吞吐、MFU 与成本](topic:sys.train.efficiency)；KV 传输与推理侧分布式拓扑归 [分布式推理与分离部署](topic:sys.inf.distributed)。本单元只从物理拓扑、超额订阅与并行放置的角度综合这些内容。
