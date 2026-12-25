---
uid: sys.inf.distributed.inference-tp
kind: unit
title: "推理的 TP/PP/EP"
description: "从 decode 每层同步的通信代价出发，推导推理张量并行、流水线并行与专家并行的显存、延迟与带宽取舍，并给出可复算的 TPOT 与容量估算。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

单张 H200 的 141 GB HBM 放得下 70B 级 BF16 权重（约 140 GB，已几乎不留 KV 与激活空间），更放不下 671B 的 DeepSeek-V3（BF16 约 1.34 TB）；即便权重勉强放下，单卡小批量 decode 也吃不满 4.8 TB/s 带宽对应的并发。推理因此必须跨卡：张量并行（Tensor Parallelism, TP）在每一层切权重，流水线并行（Pipeline Parallelism, PP）按层切阶段，专家并行（Expert Parallelism, EP）把混合专家（Mixture-of-Experts, MoE）的专家放到不同卡。工程直觉常把“8 卡”当成“8 倍吞吐”或“8 倍低延迟”，但 decode 每步只有少量 token，每层一次集合通信的固定延迟会乘上层数进入每 token 延迟（TPOT）；把 TP 拉出 NVLink 域后，一条 400 Gb/s 链路上的 AllReduce 可能比计算本身还慢。

本单元回答三个问题：不同并行方式各切开了什么（权重、KV、层、专家），通信量与拓扑如何决定延迟，以及在给定显存、批量、上下文与 SLO 时如何组合。学完本单元，你应能：

1. 写出 TP/PP/EP 的权重与 KV 分片公式，解释为何 TP 的 KV 分片受 KV 头数约束。
2. 推导 Ring AllReduce 的通信量、每层同步延迟，以及 decode TPOT 的通信下界。
3. 计算 PP 的流水线气泡与层间通信量，解释为何 PP 降低吞吐成本却不一定降低单请求延迟。
4. 估算 MoE EP 的 all-to-all 字节数与热点专家的不均衡，说明 EPLB、冗余专家与 attention–expert 解耦的动机。
5. 识别“TP 度越高越快”“PP 等价于 TP”“EP 只是换一种 AllReduce”等误区，并给出失效条件。

## 先修与直觉

先修：读 [推理引擎架构](topic:sys.inf.engine) 了解一层 decode 的权重读取与 KV 读取；读 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [专用加速器与互联](topic:sys.hw.accelerators) 中的 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)、[InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)、[集群拓扑与通信域](unit:sys.hw.accelerators.topology)；KV 字节公式来自 [KV Cache 容量](unit:sys.inf.kv.capacity)；训练侧的并行术语见 [张量并行](unit:sys.train.parallel.tp)、[流水线并行](unit:sys.train.parallel.pp)、[专家并行](unit:sys.train.parallel.ep)，但训练可以靠大全局批量掩盖通信，推理 decode 的小批量会让同一通信结构暴露得多。

直觉图像：TP 像把一道菜谱的每条步骤拆给多个人同时做，但每完成一步必须全组碰头核对（AllReduce），人越多碰头次数与路上时间越可观；PP 像接力赛，每个人负责一段工序，单个订单要依次经过所有人，只有很多订单同时在不同人手里时流水线才满；EP 像分诊台，每个 token 按路由被送到少数专家窗口，窗口忙闲不均会造成排队，而窗口之间传递病历（hidden states）需要 all-to-all。直觉的边界：这些类比没有体现“权重是所有 token 共用的”与“KV 是随序列增长的”，也没有体现拓扑层级——机内 NVLink 与机间 IB 的带宽、延迟差一个量级，后面用公式与算例补上。

## 定义、符号与假设

**定义（张量并行 TP）**：把每层的线性权重按列或行切开到 $t$ 个 rank。Megatron 风格中，注意力按查询头切分：每个 rank 持有 $H_q/t$ 个查询头与对应的 $H_{kv}/t$ 个 KV 头，若 $H_{kv}<t$ 则 KV 头需复制；MLP 的升维矩阵按列切、降维矩阵按行切。每个 Transformer 层结束时做一次 AllReduce（或 sequence parallel 下的 ReduceScatter 与 AllGather），把各 rank 的部分和相加。

**定义（流水线并行 PP）**：把 $L$ 层分成 $p$ 个阶段，每个阶段持有 $L/p$ 层权重，激活沿阶段依次传递；对同一请求，第 $k$ 阶段必须等待第 $k-1$ 阶段的输出。训练或高并发推理时把一批请求切成 $m$ 个微批填满流水线；单请求 decode 若没有其他请求填充，阶段之间只能串行等待。

**定义（专家并行 EP）**：MoE 层有 $E$ 个路由专家（另加共享专家），每个 token 由门控选 top-$k$ 个专家；把 $E$ 个专家分布到 $e$ 个 rank，每个 rank 持有 $E/e$ 个专家。执行时先 all-to-all 把 token 的 hidden state 发到专家所在 rank（dispatch），专家做矩阵乘，再 all-to-all 把结果发回原 rank（combine）。注意力参数通常仍按 TP/DP 放置，因此 EP 度与 TP 度是两个独立维度。

| 符号 | 含义 | 本文算例 |
| --- | --- | --- |
| $P$ | 模型总参数量（含不含 Embedding 需注明） | 70B 稠密；671B MoE |
| $b$ | 权重量化字节每元素 | BF16 取 2 |
| $L$ | Transformer 层数 | 80；61 |
| $h$ | 隐藏维度 | 8192；7168 |
| $H_q,H_{kv},d_h$ | 查询头、KV 头、头维度 | 64、8、128 |
| $t,p,e$ | TP 度、PP 阶段数、EP 度 | 见算例 |
| $B,n$ | 每步批量（token 数或请求数）、上下文长度 | 32、4096 |
| $K_{\mathrm{tok}}$ | 每 token 全层 KV 字节 | 320 KiB（70B GQA） |
| $M$ | 单卡可用显存 | H200 141 GB |
| $\mathrm{BW}$ | 单向有效带宽 | 机内 NVLink 约 450 GB/s；IB 400G 端口约 50 GB/s |
| $\alpha$ | 一次集合通信的固定延迟 | 算例假设 $5\ \mu\mathrm{s}$ |

**硬件与口径假设**：算例取 H200 SXM 的公开规格：141 GB HBM3e、4.8 TB/s（[H200 产品页](source:h200-page)，官方文档，2026）；NVLink 4.0 每 GPU 双向 900 GB/s（折合单向约 450 GB/s，[NVLink 产品页](source:nvlink-page)，官方文档，2025）；400 Gb/s InfiniBand 端口理论单向 50 GB/s（[InfiniBand 产品页](source:infiniband-page)，官方文档，2025）。这些都是标称峰值，实际有效带宽常为 70–85%，延迟与消息大小、集合算法、拓扑和争用有关；RDMA 语义参考 [RDMA 编程指南](source:rdma-docs)，官方文档，2025。下文 400 TFLOP/s 的 BF16 有效算力是便于复算的**假设值**，不是厂商承诺。所有下界忽略激活读写、L2 命中、内核效率、CPU 发射与通信/计算重叠，只用于比较数量级。

## 机制推导：TP、PP 与 EP 的通信与显存

### TP：每层同步的延迟如何进入 TPOT

对稠密模型，TP 把权重切到 $t$ 张卡。若忽略 Embedding 与 LayerNorm：

$$
W_{\mathrm{gpu}} \approx \frac{P\,b}{t}.
$$

KV cache 则按 KV 头切分。设每 token 全层 KV 字节为 $K_{\mathrm{tok}}=L\cdot 2H_{kv}d_hb$，当 $t \le H_{kv}$ 时每卡每 token 为 $K_{\mathrm{tok}}/t$；当 $t>H_{kv}$ 时每个 rank 至少需要一份完整 KV 头（或按实现复制），分片因子只是 $H_{kv}$，于是

$$
K_{\mathrm{gpu,tok}} = \frac{K_{\mathrm{tok}}}{\min(t, H_{kv})}.
$$

这就是“TP 与 KV 分片结合决定上下文与并发”的定量含义：在固定显存 $M$ 下，扣除权重与预留后，可同时容纳的 token 数约为

$$
T_{\max} \approx \frac{M - W_{\mathrm{gpu}} - M_{\mathrm{reserve}}}{K_{\mathrm{gpu,tok}}},
$$

其中 $M$ 与 $W_{\mathrm{gpu}}$ 用同一字节单位。$t$ 从 4 提到 8 时 $W$ 减半、KV 也减半，容量上升；但通信随 $t$ 增长，见下式。

每层结束时一次 Ring AllReduce 的通信量（每个 rank 发送或接收的字节）为

$$
V_{\mathrm{AR}} = 2\frac{t-1}{t}S,\qquad S = B\cdot h\cdot b,
$$

其中 $S$ 是该层输出张量大小（$B$ 个 token、$h$ 维、$b$ 字节）。$t$ 越大，$(t-1)/t$ 越接近 1，每 rank 的通信量趋于 $2S$，并不会因卡多而下降；同时 $\alpha$ 是每次集合通信的固定延迟。一次 AllReduce 时间可用

$$
t_{\mathrm{AR}}(t,B) \approx \alpha + \frac{V_{\mathrm{AR}}}{\mathrm{BW}}
$$

近似；每层通常有 2 次（注意力输出与 MLP 输出各一次，具体随实现变化），全层合计

$$
T_{\mathrm{comm}} \approx 2L\left(\alpha + \frac{2(t-1)S}{t\,\mathrm{BW}}\right).
$$

decode 的 TPOT 因而可写成“单步访存时间 + 暴露的通信时间”：

$$
\mathrm{TPOT} \approx \frac{W_{\mathrm{gpu}} + K_{\mathrm{gpu,tok}}\,n\,B}{\mathrm{BW}_{\mathrm{HBM}}} + T_{\mathrm{comm}}.
$$

关键结论是：decode 中 $S = B h b$ 很小，$\alpha$ 项主导单次通信，而每层都要同步，$L$ 把延迟线性放大。Prefill 时 $B_{\mathrm{prefill}}$ 是成千上万 token，$S$ 很大，计算量 $2Pn$ 也大，通信相对被计算掩盖；decode 时 $S$ 只有几百 KB，计算只是权重读取，通信不透明地加到关键路径上。这就是“推理 TP 在 decode 对延迟敏感、需机内 NVLink”的定量原因。

再考虑拓扑。若 $t$ 超过单机 NVLink 域（Hopper 常见 8 卡；GB200 NVL72 把一个机柜放在同一 NVLink 域，代际差异很大），AllReduce 跨 IB：$\mathrm{BW}$ 从 450 GB/s 降到 50 GB/s 量级，$\alpha$ 也上升。令 $t=16$ 跨 2 台机器，$V_{\mathrm{AR}}$ 只从 $1.75S$ 增到 $1.875S$，但带宽降 9 倍，通信时间可能超过收益。由此得到经验法则：**TP 度优先贴满单机 NVLink 域，跨机优先用 PP 或 EP（它们的通信模式与带宽需求不同），而不是把 TP 拉到跨机**；是否值得跨机取决于模型大小、批量与 $n$，要代入上式而非凭直觉。

### PP：气泡、阶段延迟与并发填充

把 $L$ 层均分到 $p$ 个阶段，每阶段层数 $L/p$。对单请求，激活从阶段 0 流到阶段 $p-1$，第 $k$ 阶段必须等前一阶段输出，因此单 token 延迟为各阶段延迟之和：

$$
T_{\mathrm{token}}^{\mathrm{PP}} \approx \sum_{k=1}^{p} t_k \approx \frac{W_{\mathrm{gpu}} + K_{\mathrm{gpu,tok}}\,n}{\mathrm{BW}_{\mathrm{HBM}}} + T_{\mathrm{comm}}^{\mathrm{PP}},
$$

其中每卡权重为 $Pb/p$、每卡 KV 为 $K_{\mathrm{tok}}n/p$（PP 按层切分，KV 也随之切分）。与 TP 不同，PP 没有把同一层的矩阵乘分摊到多卡，因此**单请求每 token 的权重读并没有减少**：只是读的是不同层的权重、依次经过。PP 的收益在别处：它能把模型放到比单卡更大的总显存上，并且当有足够多并发请求时，各阶段可同时处理不同请求，使吞吐接近 $p$ 卡并行。

设把一批请求切成 $m$ 个微批，阶段数 $p$，每阶段处理一个微批的时间为 $\tau$。流水线排空与填充造成气泡，总时间与理想时间之比给出效率

$$
\text{效率} = \frac{m}{m+p-1},\qquad
\text{气泡占比} = \frac{p-1}{m+p-1}.
$$

$m=1$ 时效率 $1/p$（纯串行）；$m=8,p=4$ 时效率 $8/11\approx72.7\%$，气泡 27.3%；$m=32,p=4$ 时效率 $32/35\approx91.4\%$。对推理而言，$m$ 不是训练中的全局批量，而是“同时在流水线中的请求块数”：每个 decode 步都只有 $B$ 个 token，若 $B$ 小于 $p$，就填不满阶段；这是 PP 在低并发 decode 下效率低的原因（训练里可以把全局批做大，在线流量做不到）。实践中 PP 常与 TP 组合：单机 8 卡先做 TP=8（或 TP=4、PP=2），跨机再用 PP，把跨机通信限制在阶段边界的激活，而不是每层的 AllReduce。

PP 的边界通信量：阶段间传递的是激活 $B_m h b$ 字节（每微批每边界一次），比 TP 的每层 AllReduce 小且频率低（每阶段一次，而非每层一次），因此在低带宽 IB 上比跨机 TP 友好。代价是发送/接收前的同步、阶段负载可能不均（MoE 层与稠密层代价不同），以及需要调度器把多个请求分配到不同阶段。

### EP：all-to-all、字节量与热点专家

对 MoE 层，每个 token 被路由到 top-$k$ 个专家。设隐藏维度 $h$、字节 $b$，则每 token 每 MoE 层 dispatch 的理论字节为 $k h b$，combine 同样为 $k h b$，往返

$$
V_{\mathrm{EP,tok,layer}} \approx 2k\,h\,b .
$$

若模型有 $L_{\mathrm{MoE}}$ 个 MoE 层，则每 token 全程的专家通信字节约为 $2k h b L_{\mathrm{MoE}}$；批量 $B$ 时整个 EP 组的总字节乘以 $B$，分摊到 $e$ 个 rank 后每个 rank 接发的数据量约为

$$
V_{\mathrm{EP,rank}} \approx \frac{2k h b L_{\mathrm{MoE}} B}{e}.
$$

这是一个“字节不大但次数多”的通信：每次 all-to-all 的固定延迟与同步按层累积；若每个 MoE 层 dispatch 与 combine 合计延迟为 $\tau_{\mathrm{a2a}}$，则

$$
T_{\mathrm{EP}} \approx L_{\mathrm{MoE}}\,\tau_{\mathrm{a2a}} + \frac{V_{\mathrm{EP,rank}}}{\mathrm{BW}_{\mathrm{IB}}}.
$$

EP 的显存收益：专家权重近似是 $P_{\mathrm{exp}}b$，按 $e$ 切分后每卡 $P_{\mathrm{exp}}b/e$；与 TP 不同，EP 只切专家、不切注意力（注意力仍需 TP/DP）。因此“大 EP + 小 TP”成为超大 MoE 的常见形态。以 DeepSeek-V3 为例：671B 总参数、37B 激活，61 层，256 个路由专家 + 1 个共享专家、top-8（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）。BF16 权重约 1.34 TB，若 $e=128$，权重（以专家为主）平均每卡约 10.5 GB；FP8 时约 5.2 GB，给注意力与共享专家留出空间。对照地，TP 切注意力和稠密层，EP 切专家，二者组合才让 671B 进得了单机 8 卡乘多机的集群。

热点专家是 EP 特有的问题。top-$k$ 路由由输入决定，某个批内专家负载是随机变量，平均每个专家收到 $Bk/E$ 个 token；当 $E=256$、$k=8$、$B=1024$ 时平均每专家 32 个 token，若某专家因路由偏置或领域数据集中收到 3 倍（96 个 token），它所在 rank 的矩阵乘与排队将显著拖慢整个同步层，形成木桶效应。DeepSeek-V3 用无辅助损失（auxiliary-loss-free）的偏置调整做负载均衡，并配有 EPLB 做冗余专家与重排；EPLB 把热点专家复制到空闲 rank、按 GPU 与节点重排，[EPLB 仓库](source:eplb-repo)（开源项目，2025）与 [DeepEP](source:deepep-repo)（开源项目，2025）提供对应工具。注意专家并行、EPLB 与 attention–expert 解耦的系统机制在 [MoE 推理与专家并行](topic:sys.inf.moe) 详细展开，本单元只把它们放回 TP/PP 的对照里：EP 的瓶颈是 all-to-all 延迟、带宽与负载不均，不是单卡 FLOPs。

大规模 MoE 的另一个方向是 attention 与 expert 解耦。MegaScale-Infer（[MegaScale-Infer](source:megascale-infer)，预印本，2025）把 attention（含 KV cache）与 expert 放到不同资源池，各自独立扩缩，并用微批乒乓流水把 all-to-all 与专家矩阵乘重叠；它报告了相比共置基线的每 GPU 吞吐优势，但具体数字依赖模型、GPU 与配置，不能外推成通用结论。解耦的代价是 attention 池与 expert 池之间的激活传输、两边比例失配与更复杂的容错；这些属于 [MoE 推理与专家并行](topic:sys.inf.moe) 的议题，本单元引用它说明“EP 不只是把专家摊开，还包括拓扑与调度重排”。

## 算法、伪代码与复杂度

给定模型、GPU 数、显存与目标 TPOT，下面的容量规划骨架枚举 TP 与 PP 并做显存、延迟可行性检查；EP 度由 MoE 专家数与专家权重另行确定。

```text
输入: P, b, L, H_kv, d_h, h; G 张 GPU; 单卡显存 M;
      批量 B, 上下文 n, 有效带宽 BW_HBM, 链路 BW_link, 延迟 alpha,
      固定开销 t0, 目标 TPOT 上限 T_slo
输出: 可行的 (t, p) 列表（按预计 TPOT 升序）；无可行则报告瓶颈
1 结果 ← 空列表
2 for t in {1,2,4,8,16,...} 且 t ≤ G:
3     for p in 1..G/t 且 p 整除 G/t:
4         W_gpu ← P·b/(t·p)
5         kv_shard ← min(t, H_kv)
6         K_gpu_tok ← L·2·H_kv·d_h·b / (p·kv_shard)
7         KV_gpu ← K_gpu_tok · n · B
8         if W_gpu + KV_gpu + M_reserve > M: continue
9         S ← B·h·b
10        T_comm ← 2·(L/p)·(alpha + 2·(t-1)/t·S / BW_link(t))
11        T_step ← (W_gpu + KV_gpu)/BW_HBM + T_comm + t0
12        if p>1 且并发微批 m: T_step ← T_step + (p-1)/(m+p-1)·T_step
13        if T_step ≤ T_slo: 结果.append((t,p,T_step,显存占用))
14 return 按 T_step 排序的 结果；若为空，输出最接近的配置与瓶颈
```

复杂度：TP 候选 $O(\log G)$ 个（实际取 2 的幂），PP 候选枚举 $O(G)$ 次，每次 $O(1)$ 计算，总体 $O(G\log G)$ 或 $O(G)$，可忽略；真正的成本是 profiling 出 $\alpha$、有效带宽与 $t_0$（每种 $(t,B)$ 形状不同）。伪代码只表达“枚举—估算—剪枝”的结构，不包含 MoE 的 EP 维度；工程中还要把 EP 的 all-to-all 延迟、专家负载分布与 attention–expert 解耦池纳入。

## 手算示例：70B 稠密模型的 TP 度与拓扑

取 70B 稠密模型：$L=80$、$h=8192$、$H_q=64$、$H_{kv}=8$、$d_h=128$、BF16（$b=2$），权重 $Pb=140$ GB。由 $K_{\mathrm{tok}}=80\times2\times8\times128\times2=327{,}680$ B $=320$ KiB/token。取 $B=32$、$n=4096$、$Bn=131{,}072$ token；$S=Bhb=32\times8192\times2=524{,}288$ B $=512$ KiB。HBM 带宽 4.8 TB/s（满值下界），NVLink 450 GB/s、IB 50 GB/s，$\alpha=5\ \mu\mathrm{s}$，每层 2 次 AllReduce，共 160 次。

**算例一：TP 度与链路。**

| TP | 每卡权重 | KV 分片 | 每卡 KV（$Bn$ 总计） | 每卡每步字节 | 带宽下界 | 单次 AllReduce | 160 次合计 | 估算 TPOT |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2（机内） | 70 GB | 2 | 20.0 GiB = 21.5 GB | 91.5 GB | 19.1 ms | 6.1 µs | 0.98 ms | 约 20.0 ms |
| 4（机内） | 35 GB | 4 | 10.0 GiB = 10.7 GB | 45.7 GB | 9.53 ms | 6.8 µs | 1.08 ms | 约 10.6 ms |
| 8（机内） | 17.5 GB | 8 | 5.0 GiB = 5.37 GB | 22.9 GB | 4.77 ms | 7.0 µs | 1.13 ms | 约 5.9 ms |
| 16（跨 2 机） | 8.75 GB | 8（受 $H_{kv}$ 限） | 5.0 GiB = 5.37 GB | 14.1 GB | 2.94 ms | 24.7 µs | 3.95 ms | 约 6.9 ms |

核对：$V_{\mathrm{AR}}(t=8)=2\times7/8\times512\ \mathrm{KiB}=896\ \mathrm{KiB}=917{,}504$ B，除以 450 GB/s 得 2.04 µs；$t=16$ 时 $V_{\mathrm{AR}}=2\times15/16\times512=960$ KiB，除以 50 GB/s 得 19.7 µs（还要加跨机集合实现的额外延迟，算例从简）。TP=16 的每卡权重继续下降到 8.75 GB，但 KV 分片因子被 $H_{kv}=8$ 卡住，每卡 KV 不再下降（仍为 5 GiB），比 TP=8 的每卡每步总字节只从 22.9 GB 降到 14.1 GB（访存下界节省约 1.8 ms），通信却从 1.13 ms 涨到 3.95 ms，总时间反而变差；这就是“TP 不宜越过 NVLink 域”的数值例。若把 $\alpha$ 取 10 µs，TP=8 的 160 次通信变为 1.9 ms，TPOT 约 6.7 ms，结论不变但通信占比升到约 28%。

**算例二：PP 的并发依赖。** 若把 80 层切 $p=4$ 阶段，每阶段 20 层、35 GB 权重，单卡 H200 141 GB 可放下；每卡 KV 为全量的 1/4（TP=1 时全量 40 GiB 的 1/4 为 10 GiB，加权重 35 GB 可行）。单请求每 token 的权重读取是 140 GB 总量分 4 段依次读，每段 35 GB，合计仍为 140 GB；单请求 KV 合计也仍是 $K_{\mathrm{tok}}n$。因此单请求 TPOT 不会像 TP=8 的 5.9 ms 那样下降，反而每阶段带宽利用率更低、还要加阶段间通信，估算可到 30–40 ms（每阶段读 35 GB 权重约 7.3 ms，加 KV 与串行等待，按四阶段粗估已明显高于 TP=8；具体值依赖流水填充与内核效率）。若同时有 $m=32$ 个微批在流水线中，效率 $32/35\approx91\%$，总吞吐接近 4 卡线性；若 $m=1$，效率 25%，吞吐只有 1 卡的水平。这个对照说明：**PP 的收益以并发为前提，TP 的收益以延迟为目标**，两者不可互换。

**算例三：DeepSeek-V3 的 EP 字节与热点。** 取 $h=7168$、$k=8$、BF16（$b=2$）、MoE 层数 58（报告为 61 层、其中 3 层稠密，具体分层以报告为准）。每 token 每 MoE 层往返字节 $2\times8\times7168\times2=229{,}376$ B≈224 KiB；58 层合计约 12.7 MiB/token（$224\times58=12{,}992$ KiB，全组总流量按每 token 计）。$B=32$ 时总字节约 406 MiB，$e=128$ 时每 rank 平均约 3.2 MiB；若 400 Gb/s 端口有效 40 GB/s，带宽时间约 0.08 ms，可忽略；但每层两次 all-to-all 的固定延迟若各 8 µs，则 $58\times2\times8=0.93$ ms，已与每步有效计算同量级。若某专家收到 3 倍平均 token，热点 rank 的矩阵乘时间与排队会按 3 倍增长，其他 rank 在同步点等待；这就是 EPLB 需要用冗余与重排把各 rank token 数拉平的原因。注意这里没有计算 top-$k$ 路由、token 重排与通信库协议开销，实际延迟以 DeepEP 等实现与实测为准。

## 变体、对比与权衡

| 维度 | TP | PP | EP |
| --- | --- | --- | --- |
| 切分对象 | 每层权重（列、行）与 KV 头 | 按层切阶段 | MoE 专家 |
| 每卡权重 | $Pb/t$ | $Pb/p$ | 专家 $P_{\mathrm{exp}}b/e$，注意力另算 |
| 每卡 KV | $K_{\mathrm{tok}}/\min(t,H_{kv})$ | $K_{\mathrm{tok}}/p$ | 由注意力侧 TP/DP 决定 |
| 通信模式 | 每层 2 次 AllReduce 或 AllGather | 阶段边界传激活（每微批） | 每 MoE 层 2 次 all-to-all |
| 通信量随规模 | 每 rank 趋于 $2S$，与 $t$ 弱相关；延迟随 $t$ 增 | 与微批大小、阶段数成正比，边界少 | 与 $B,k,h,L_{\mathrm{MoE}}$ 成正比，次数多 |
| 对单请求 TPOT | 降低权重与 KV 时间，但加通信 | 通常不降低，阶段串行；需并发填充 | 加 all-to-all 延迟，热点放大 |
| 对吞吐 | 受通信与拓扑约束，机内可扩展 | 高并发时接近线性，气泡 $=(p-1)/(m+p-1)$ | 取决于专家负载均衡与 all-to-all |
| 拓扑要求 | 强依赖 NVLink | 可跨机（IB） | 依赖高带宽 IB/RDMA，通信库优化关键 |
| 主要失效 | 跨机 TP、$t>H_{kv}$ 仍加通信、小批量延迟地板 | 低并发气泡、阶段负载不均 | 热点专家、路由抖动、同步等待 |
| 典型组合 | 机内 8 卡内 TP | 跨机 PP，或大模型多阶段 | 超大 MoE + 小 TP（Wide-EP） |

选择顺序可概括为：先看权重与 KV 能否放进单机显存；放不下时在机内用 TP 铺满 NVLink 域，再跨机用 PP 或 EP；对 MoE，优先把专家放到 EP 上并按负载分布决定冗余与重排，注意力侧用较小 TP；若单请求延迟是硬约束（小批量 decode），避免跨机 TP 与无并发填充的 PP；若吞吐是主目标（批量大、请求多），PP 与 EP 的通信更容易被计算与批处理摊薄。

## 常见误区、反例与失效条件

1. **误区：TP 度越高，TPOT 越低。** 反例见算例一：TP 从 8 提到 16（跨机），每卡每步总字节从 22.9 GB 降到 14.1 GB，但单次 AllReduce 从 7.0 µs 升到 24.7 µs（带宽从 450 GB/s 掉到 50 GB/s），160 次通信从 1.13 ms 升到 3.95 ms；当通信增量大于访存节省时总时间反而上升。即便机内，当 $t>H_{kv}$ 时 KV 不再继续分片，而 AllReduce 消息不变、固定延迟与 rank 数增加，收益递减。TP=1 时无通信，适合小模型或对延迟极敏感的小批量。

2. **误区：PP 和 TP 一样降低单请求延迟。** PP 把层分到不同卡，单个 token 仍要顺序经过所有阶段，每阶段读自己的权重，单请求权重读取总量不变，阶段间还多出激活传输与同步。只有很多请求同时在流水线里时才接近卡数线性吞吐；如果请求率低、$m\approx p$ 都做不到，PP 反而让尾延迟更差。训练中“PP 可以靠全局批量填满”不能直接搬到在线推理。

3. **误区：decode 的 AllReduce 会像 prefill 一样被计算掩盖。** Prefill 每层一次矩阵乘的 FLOPs 为 $2P_{\mathrm{layer}}n$，$n$ 大、算术强度高，通信相对小；decode 的 $S=Bh b$ 只有几百 KB，计算是权重与 KV 读取，AllReduce 的 $\alpha$ 与每层同步直接进入 TPOT。把训练并行度照搬到推理，常得到“卡多了但更慢”的结果。

4. **误区：TP=8 时每卡 KV 一定是 1/8。** 若模型有 8 个 KV 头，TP=8 每 rank 一个 KV 头，确实是 1/8；若 $H_{kv}=4$、TP=8，每 rank 需要复制同一 KV 头或每 2 rank 共享，KV 只能按 4 分；MLA 的 KV 是共享潜在向量，按 TP 切分的方式又不同（可能复制或在潜在维切分），不能套用 GQA 公式。写容量模型时必须用 $\min(t,H_{kv})$ 或按实现注明。

5. **误区：EP 就是把专家分开，不需要考虑通信与负载。** EP 每层都有 dispatch 与 combine 两次 all-to-all，延迟按层累积；top-$k$ 路由的负载是随输入变化的随机变量，热点专家会让其他 rank 等待，甚至使整个批的尾延迟由单个 rank 决定；专家数 $E$、top-$k$、批量与路由分布共同决定不均衡程度。只按平均负载（每专家 $Bk/E$ 个 token）规划，会在峰值数据或领域偏移时出现严重长尾。

6. **误区：权重能放下就能跑满吞吐。** 除了权重，还要给 KV、激活、AllReduce 与通信缓冲、CUDA Graph 捕获、框架开销留空间；TP 的每卡权重与 KV 下降，但 AllReduce 缓冲随 $B$ 增长；PP 阶段层数不均（例如 MoE 与稠密层混排）会让最慢阶段成为瓶颈。容量规划要把这些项逐项计入，并用目标批量与上下文压测验证。

7. **误区：attention 与 expert 解耦后，任何负载都能线性扩展。** MegaScale-Infer 一类解耦方案需要在 attention 池与 expert 池之间传输激活，比例失配时一边空转一边排队；它需要微批流水来重叠通信与计算，且总吞吐受两池中最紧的环节与池间带宽限制。解耦是架构选择，不是免费的加速开关。

## 2024 年后的前沿与开放问题

- **MoE 推理与 attention–expert 解耦**：MegaScale-Infer（[MegaScale-Infer](source:megascale-infer)，预印本，2025）把 attention 与 expert 分池，独立扩缩并用乒乓微批隐藏 all-to-all；DeepSeek-V3 技术报告（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）公开了 671B/37B 激活、256 路由专家 + 1 共享、top-8、无辅助损失负载均衡与 MTP 等配置，成为 2025–2026 年 Wide-EP 部署的参考模型。相关开源通信库 [DeepEP](source:deepep-repo) 以低延迟与高吞吐两种模式实现 dispatch/combine，[EPLB](source:eplb-repo) 做冗余专家与分层重排（均为开源项目，2025）。
- **生产级 Wide-EP 与 PD 组合**：vLLM 团队报告了在 H200 上对 DeepSeek 使用 Wide-EP、Dual-Batch Overlap、EPLB 与 PD 分离达到约 2.2k tok/s/H200 的部署实践（[vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)，官方博客，2025）；SGLang 团队也报告了在 128 张 H200 上以 PD 分离 + 大规模 EP 部署 Kimi K2（[Kimi K2 部署博客](source:sglang-kimi-k2-ep-blog)，官方博客，2025）。这些是特定模型、精度、硬件与配置下的官方博客数字，不是普适吞吐承诺；其价值在于展示了“TP 限于机内、EP 跨机扩展、attention 与 expert 分工”的工程形态。边界与细节见 [MoE 推理与专家并行](topic:sys.inf.moe)。
- **跨域拓扑与通信库**：NVLink 域从 8 卡扩展到 NVL72 机柜级（[NVLink 产品页](source:nvlink-page)，官方文档，2025）改变了“TP 只能机内”的边界；但机柜内与机柜间、IB 与以太网的层级仍要求按拓扑放置 TP/EP 组。DeepEP 等库针对 NVLink 与 RDMA 分别优化；跨域 TP 是否能获益，仍取决于消息大小、延迟与并行度，没有一刀切答案。

开放问题：在数千卡 MoE 上，如何联合选择 TP、EP、PP 与 PD 的拓扑，使 all-to-all、KV 传输与权重读取三类流量互不阻塞？小批量 decode 下，AllReduce 与 all-to-all 的固定延迟能否通过层次化集合、NVSwitch 多播或增加批处理来摊销？EPLB 的冗余专家与专家迁移在运行时如何避免抖动与长尾？attention–expert 解耦后，两池比例如何随请求长度分布自适应？这些问题的答案强依赖模型结构、GPU 代际与互联；公开报告多来自特定部署，仍需可复现的基准与容量模型。

## 自测与面试追问

以下 5 题按概念、计算、设计递进，用于自测，不是企业真题。

**1. 概念：为什么推理 decode 对 TP 通信比 prefill 更敏感？** Prefill 的 $n$ 大，每层计算量 $2P_{\mathrm{layer}}n$ 与算术强度高，AllReduce 的字节 $S=B h b$ 与计算相比小、且可被大矩阵乘掩盖；decode 每步只有批量个 token，$S$ 只有几百 KB，计算主要是权重与 KV 读取，每层 AllReduce 的固定延迟 $\alpha$ 与同步无法被掩盖，$L$ 层累积后直接进入 TPOT。

**2. 计算：70B 稠密（$L=80,H_{kv}=8,d_h=128$，BF16）、$B=32,n=4096$、TP=8、NVLink 450 GB/s、$\alpha=5$ µs、每层 2 次 AllReduce，估算通信时间与带宽下界。** $K_{\mathrm{tok}}=80\times2\times8\times128\times2=320$ KiB，每卡 40 KiB/token；$Bn=131{,}072$ token，KV 为 5.0 GiB=5.37 GB；权重 17.5 GB；总字节 22.9 GB，带宽下界 4.77 ms；$S=32\times8192\times2=512$ KiB；$V_{\mathrm{AR}}=2\times7/8\times512=896$ KiB 折合 2.04 µs，加 5 µs 得 7.04 µs；160 次约 1.13 ms；TPOT 约 5.9 ms（满带宽下界，未算内核效率与重叠）。

**3. 计算：把上题 PP 改为 $p=4$、$m=8$ 微批，气泡与效率各是多少？单请求会更快吗？** 效率 $m/(m+p-1)=8/11\approx72.7\%$，气泡 $3/11\approx27.3\%$。单请求不会更快：每 token 仍顺序经过 4 个阶段，权重读取总量不变（每阶段 35 GB），还要加阶段间激活传输与同步；PP 只在有足够并发微批时提高总吞吐。

**4. 计算：DeepSeek-V3 类 MoE（$h=7168$、top-8、BF16、58 个 MoE 层），每 token 专家通信字节多少？$B=32,e=128$ 时每 rank 平均多少？平均每专家收到多少 token？** 每层往返 $2\times8\times7168\times2=229{,}376$ B≈224 KiB；58 层约 12.7 MiB/token；$B=32$ 全组约 406 MiB，除以 128 约 3.2 MiB/rank；$B=32$ 时总路由 token-expert 对为 256，平均每专家 1 个 token（$32\times8/256=1$），此时延迟而非带宽主导；若 $B=1024$ 平均每专家 32 个，热点 3 倍即 96 个。

**5. 设计：给定 4 台 8×H200 运行 671B MoE，如何选 TP/PP/EP？** 先算权重：BF16 约 1.34 TB，32 卡平均每卡约 42 GB（不计 KV 与复制），单靠 TP 跨机不可行；应把专家按 EP 放到多机（例如 $e$ 取 32 或 64，视专家数与每卡容量），机内注意力用 TP=8 或 TP=4，跨机用 EP 的 all-to-all；检查每卡显存等于专家权重、注意力权重、KV 与缓冲之和；估算每层 all-to-all 延迟与专家热点（依赖 EPLB 冗余），避免把 TP 拉到跨机；若单请求 TPOT 目标很紧，增加批量摊薄固定延迟，或采用 attention–expert 解耦；最后用真实请求长度分布压测验证。

## 参考资料

- [MegaScale-Infer](source:megascale-infer)：预印本（2025）；MoE 推理中 attention 与 expert 解耦、独立扩缩与微批流水。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)：技术报告（2024）；671B/37B 激活、256 路由专家 + 1 共享、top-8、无辅助损失负载均衡，用于 EP 容量与热点算例。
- [DeepEP](source:deepep-repo)：开源项目（2025）；专家并行 all-to-all 的 dispatch 与 combine 通信库。
- [EPLB](source:eplb-repo)：开源项目（2025）；冗余专家与专家并行负载均衡。
- [NVLink 产品页](source:nvlink-page)：官方文档（2025）；NVLink 代际带宽与 NVSwitch 域。
- [InfiniBand 产品页](source:infiniband-page)：官方文档（2025）；400 Gb/s 端口带宽口径。
- [vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)：官方博客（2025）；Wide-EP、Dual-Batch Overlap、EPLB 与 PD 组合的部署实践（特定配置）。
- [Kimi K2 部署博客](source:sglang-kimi-k2-ep-blog)：官方博客（2025）；128 张 H200 上的 PD 与大规模 EP 部署案例。
- [H200 产品页](source:h200-page)：官方文档（2026）；141 GB HBM3e 与 4.8 TB/s。
- [RDMA 编程指南](source:rdma-docs)：官方文档（2025）；RDMA 语义与实现参考。

## 覆盖检查与边界

本单元覆盖了知识数据中的四条要点：① TP 在 decode 每层同步、通信延迟进入 TPOT、需要机内 NVLink（用 Ring AllReduce 公式与 70B 算例量化）；② 多卡 KV 分片与权重分片共同决定上下文与并发（给出 $K_{\mathrm{gpu,tok}}$ 与 $T_{\max}$ 公式，以及 $t>H_{kv}$ 的复制边界）；③ EP 把专家分散到多卡，需要 all-to-all 并应对热点专家负载不均（DeepSeek-V3 配置、EP 字节、热点与 EPLB、冗余专家）；④ 明确把 MoE 的专家并行细节、EPLB 机制与 attention–expert 解耦留给 [MoE 推理与专家并行](topic:sys.inf.moe)，本单元只做 TP/PP/EP 的并行对照。边界：单实例引擎内的 TP/PP 执行、KV 管理与调度归 [推理引擎架构](topic:sys.inf.engine) 与 [连续批处理与内存管理](topic:sys.inf.batching)；训练侧并行与显存优化归 [大模型训练系统](branch:sys.train) 的 [并行策略](topic:sys.train.parallel)；PD 分离的池化与 KV 传输归 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) 与 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)；长上下文序列并行归 [长上下文并行与分块流水](unit:sys.inf.distributed.context)。本单元未展开路由器、弹性扩缩与具体引擎实现细节。
