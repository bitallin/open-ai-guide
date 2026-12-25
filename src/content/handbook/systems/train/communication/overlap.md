---
uid: sys.train.communication.overlap
kind: unit
title: "计算-通信重叠"
description: "推导梯度分桶的隐藏比例公式、1F1B 气泡与 TP 延迟敏感度，手算 DDP 重叠与 SM/带宽争用阈值，并说明 DualPipe、持久内核等 2024 年后调度路线的边界。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

上一单元算清了通信量，却还没回答步时间为什么没有按通信量等比例增加。以 DDP 为例：32 个梯度桶中每个桶 50 MB，8 卡 Ring AllReduce 的每桶通信约 1.9 ms，反向计算每桶却有 6 ms；通信全部排在反向之后要 60 ms，但按桶就绪即发、与后续反向并行后，暴露的只有最后一个桶的 1.9 ms。反过来，如果计算每桶只有 3 ms 而通信要 8 ms，通信队列会越积越多，重叠只能隐藏约 36%，步时间被通信主导。**重叠不是把通信时间“消掉”，而是把两条依赖链排成流水线，收益由每桶计算时间、通信时间、桶数与资源争用共同决定。**

本单元围绕四个问题展开：DDP 为什么按梯度桶启动 AllReduce，隐藏比例如何推导；FSDP 的参数 AllGather 与 ReduceScatter 如何预取；流水线并行的 1F1B 如何排布前后向与点对点收发，其气泡公式与 DualPipe 的差异；TP 的层内 AllReduce 为何延迟敏感，以及重叠占用 SM 与 HBM 带宽时为何可能越叠越慢。学完你应能：

1. 用就绪时间递推写出分桶重叠的总时间、暴露时间与隐藏比例公式；
2. 给定 $K$、$t_b$、$t_c$ 手算 DDP 重叠收益，并求可容忍的计算减速上限；
3. 推导 GPipe/1F1B 的气泡分数 $(p-1)/(m+p-1)$，说明 1F1B 省激活不省气泡、交错与 DualPipe 如何进一步减气泡；
4. 估算 TP 每层 AllReduce 的带宽项与延迟项，判断短序列为何延迟受限；
5. 列出重叠的代价（SM 占用、HBM 争用、内存峰值、慢卡同步），并给出“何时不该重叠”的判据。

本单元的边界：通信量的算法与本单元不重复，见 [集合通信字节账本](unit:sys.train.communication.collectives)；流水线的层划分、微批与权重陈旧细节见 [流水线并行（PP）](unit:sys.train.parallel.pp)；TP 的切分方式见 [张量并行（TP）](unit:sys.train.parallel.tp)；FSDP 的显存与分片见 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp)；MoE 的 dispatch/combine 与 DeepEP 内核见 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)。本单元只讲“怎么把通信塞进计算窗口”。

## 先修与直觉

先修包括 [并行策略](topic:sys.train.parallel) 中 DP/TP/PP 的通信模式、[AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives) 的 $\alpha$-$\beta$ 时间公式，以及 CUDA 流与事件的基本概念（计算与通信可在不同 stream 上并发执行，事件用于依赖同步）。

把反向传播想成一条传送带：它从最后一层开始逐层产出梯度；每个梯度桶像一件包裹，凑满一桶才能交给“通信传送带”。通信传送带一旦启动，就在另一条流上与计算传送带并行；计算传送带继续产出下一桶，通信传送带按先进先出把桶送走（AllReduce）。若通信带比计算带快，只有最后一件包裹要等计算带停下后才能送走；若通信带更慢，包裹排队，最终由通信带决定结束时间。**第一桶不能早于对应反向计算完成，最后一桶通信也不能早于全部计算完成**，这两处就是无法隐藏的“头尾暴露”。

流水线并行的直觉是“工厂流水线”：$p$ 个 stage 像 $p$ 道工序，$m$ 个微批像 $m$ 件产品。GPipe 先把全部微批送进流水线再统一做反向，气泡在开头和结尾；1F1B 在稳定期每完成一次前向就做一次最早微批的反向，在途激活从 $O(m)$ 降到 $O(p)$，但工序数不变、均匀 stage 下气泡分数不变；交错让每个 stage 负责 $v$ 个小段，相当于工序数乘 $v$，气泡缩小；DualPipe 从两端同时送入微批并交错前向与反向，进一步减少空档。

直觉的边界：假设所有桶等大、计算时间均匀、通信与计算使用独立资源、各 rank 同步到达。真实系统中慢卡会让桶就绪更晚、集合通信等最慢 rank；通信内核与计算共用 SM 与 HBM 带宽；桶太小时 $\alpha$ 与协议开销变大；FSDP 预取还受显存限制。

## 定义、符号与假设

| 符号 | 含义与口径 |
| --- | --- |
| $K$ | 梯度桶（或通信块）个数；DDP 中由 bucket_cap_mb 与参数顺序决定 |
| $t_b$ | 单桶的反向计算时间（含该桶全部参数梯度计算） |
| $t_c$ | 单桶的集合通信时间，由 $\alpha$-$\beta$ 公式给出 |
| $s$ | 重叠导致的计算减速因子（$s\ge1$）；$s=1$ 表示无争用 |
| $T_{\text{no}}$ | 不重叠时步时间：$K(t_b+t_c)$ |
| $T_{\text{ov}}$ | 分桶重叠后的总时间 |
| $h$ | 被隐藏的通信占全部通信的比例 |
| $p,m$ | 流水线 stage 数与微批数；$v$ 为交错段数 |
| $b,s_q,h$ | TP 的微批、序列长度、隐藏维，用于算激活字节 |

**定义（梯度桶，bucket）**：DDP 把参数按注册顺序分成若干桶（PyTorch 默认上限 25 MB，可用 `bucket_cap_mb` 调整），反向时按 autograd 的逆序产出梯度；一个桶内全部梯度就绪后，DDP 在通信流上异步发起一次 AllReduce，并在下一次反向开始前不等待它（除非需要复用缓冲或同步点）。这样一次 AllReduce 的“就绪时间”由该桶最晚完成的参数梯度决定，而不是由整步结束决定。梯度累积时可用 `no_sync()` 跳过前若干微批的同步。

**定义（就绪递推）**：把桶按反向产出顺序编号 $i=1,\ldots,K$。第 $i$ 桶在 $i t_b$ 时刻就绪（假设均匀），其通信耗时 $t_c$，通信流串行处理。令 $F_i$ 为第 $i$ 桶通信完成时刻，则

$$
F_0=0,\qquad F_i=\max(i\,t_b,\ F_{i-1})+t_c .
$$

**假设**：各桶均匀、每桶计算与通信可完全并行（不同 stream、不同资源）；忽略主机启动、事件记录与显存拷贝；忽略 DP 各 rank 的到达差异（同步集合通信的完成时间为最慢 rank）。这些假设在下面的手算中用于得到一阶公式，真实训练需用 profiler 校准 $t_b$、$t_c$ 与 $s$。

## 推导：分桶就绪、隐藏比例与气泡

### DDP 分桶的隐藏比例

解递推。若 $t_c\le t_b$，通信流每桶都能在下一桶就绪前完成：$F_i=i t_b+t_c$，总时间 $T_{\text{ov}}=K t_b+t_c$，只有最后一个桶的通信暴露。若 $t_c>t_b$，通信流从第一桶开始就落后：$F_i=t_b+i t_c$，总时间 $T_{\text{ov}}=t_b+K t_c$。合并为

$$
T_{\text{ov}}=\max\big(K t_b+t_c,\ t_b+K t_c\big),
\qquad
T_{\text{exp}}=\max\big(t_c,\ K t_c-(K-1)t_b\big).
$$

$T_{\text{exp}}=T_{\text{ov}}-K t_b$ 是暴露在计算之外的通信时间，于是隐藏比例

$$
h=\frac{K t_c-T_{\text{exp}}}{K t_c}
=\frac{K-1}{K}\min\left(1,\ \frac{t_b}{t_c}\right).
$$

结论有二：桶数越多，$\frac{K-1}{K}$ 越接近 1，头尾暴露的相对占比越小；即使桶数无限多，隐藏比例仍受 $t_b/t_c$ 限制。若通信比计算慢很多，重叠仍有用（从 $K(t_b+t_c)$ 降到 $t_b+K t_c$），但步时间由通信主导。

### 争用：重叠可能拖慢计算

通信内核会占用 SM、HBM 带宽与互连，令单桶计算从 $t_b$ 涨到 $s t_b$。代入递推得

$$
T_{\text{ov}}(s)=\max\big(K s t_b+t_c,\ s t_b+K t_c\big).
$$

当 $s t_b\ge t_c$ 时，$T_{\text{ov}}(s)=K s t_b+t_c$；与不重叠的 $T_{\text{no}}=K(t_b+t_c)$ 比较，重叠仍有净收益的条件是

$$
s<s_{\max}=1+\frac{K-1}{K}\cdot\frac{t_c}{t_b}.
$$

例如 $t_b/t_c=3$、$K=32$ 时 $s_{\max}\approx1.323$：计算最多被拖慢约 32%，重叠才不亏。$s$ 的两个来源：**SM 占用**——计算可用 $S$ 个 SM、通信内核常驻 $S_c$ 个时，理想线性缩放下的减速约 $S/(S-S_c)$；**HBM/互连争用**——通信读写梯度若与计算所需带宽之和超过 $B_{\text{HBM}}$，带宽受限的计算就会等内存。前者可用副本引擎、网卡 RDMA 或 NVSwitch 卸载来避免占用 SM（[FSDP 通信终局](source:fsdp-comm-2026)，预印本，2026），后者只能靠减少并发或压缩缓解。

### 流水线：气泡公式与 1F1B

把 $p$ 个 stage 的同步流水线按最慢 stage 计时，每个微批在前向与反向上各占 $t_f$、$t_b$ 的时间。GPipe 先做 $m$ 个前向再统一反向，总时间约 $(m+p-1)(t_f+t_b)$，气泡占比

$$
\beta_{\text{bubble}}=\frac{p-1}{m+p-1}.
$$

1F1B（one-forward-one-backward）在预热后每个微批交替做一次前向与一次最早微批的反向，使在途激活降到约 $p$ 个微批，但 stage 级吞吐与均匀假设下的气泡分数不变；它省的是显存，不是气泡。若把每个 stage 再切成 $v$ 个交错段（interleaved 1F1B），气泡分数变为

$$
\beta_{\text{interleaved}}=\frac{p-1}{v\,m+p-1},
$$

代价是更频繁的点对点通信与更多在途激活。取 $p=8$、$m=32$：$\beta=7/39\approx17.9\%$，$v=2$ 时降为 $7/71\approx9.9\%$。这些公式假设各 stage 计算时间相等且不计通信；实际中 stage 不均衡、重计算与点对点通信会改变分母（[Megatron-LM 大规模训练](source:megatron-scale)，同行评议，SC 2021）。

1F1B 的点对点收发可以重叠：每微批激活字节 $A=2bsh$（BF16），一次 send/recv 约 $\alpha+A/B_{\text{net}}$，stage 计算时间为 $t_{\text{stage}}$。若 $\alpha+A/B_{\text{net}}\le t_{\text{stage}}$ 且使用异步 send/recv 与独立流，点对点通信可被计算覆盖；否则拉长 stage。DualPipe 从流水线两端同时送入微批、把前向与反向 chunk 交错，使两个方向的计算与 all-to-all 互相填补气泡（[DualPipe](source:dualpipe-repo)，开源项目，2025；气泡收益绑定具体配置）。

### TP：层内 AllReduce 的延迟项

张量并行每层前向 2 次、反向 2 次 AllReduce，每次同步激活字节 $M_{\text{tp}}=2bsh$（BF16）。在 TP 组 $N_t$ 上按 Ring：

$$
t_{\text{tp}}=2(N_t-1)\alpha+\frac{2(N_t-1)}{N_t}\frac{2bsh}{B_{\text{nv}}}.
$$

短序列时 $\alpha$ 主导，长序列时带宽项才上来。取 $h=8192$、$N_t=8$、$\alpha=10\ \mu$s、$B_{\text{nv}}=450$ GB/s：$s=512$ 时 $M_{\text{tp}}=8.39$ MB，每卡每次发 $14.68$ MB，带宽项 $32.6\ \mu$s 加延迟 $140\ \mu$s 得 $172.6\ \mu$s，每层 4 次约 $0.69$ ms；该层 MLP 的 FLOPs $=16bsh^2\approx549.8$ GFLOP，按 500 TFLOPS 有效算力约 $1.10$ ms，通信占约 63%。$s=4096$ 时 $M_{\text{tp}}=67.1$ MB，每卡每次 $117.4$ MB，带宽项 $261\ \mu$s 加延迟共 $401\ \mu$s，每层 4 次约 $1.60$ ms；MLP 计算约 $8.80$ ms，通信占约 18%。**短序列延迟受限、长序列带宽受限**：前者要减少同步次数或降低 $\alpha$（融合、序列并行改写、NVLS/SHARP），后者要减少字节或把同步与 GEMM 错开。

## 调度流程与伪代码

DDP 风格的分桶重叠可写成下面的调度流程。输入是 $K$ 个桶及其就绪顺序；输出是梯度同步完成时间尽量早，且不因等待通信阻塞后续反向。

```text
输入: 桶 b_1..b_K（按反向产出顺序）, 每桶就绪事件 ready[i], 通信流 comm_stream
输出: 所有桶完成 AllReduce 的梯度
1  分配/复用桶缓冲; 记录 bucket_i 的完成事件
2  for i = K down to 1:                       # 反向阶段
3      计算第 i 桶各参数梯度, 写入 bucket_i
4      当 bucket_i 内全部参数梯度就绪:
5          record_event(ready_i)
6          on comm_stream: wait(ready_i)
7          launch async AllReduce(bucket_i)
8          record_event(done_i)
9      若在途桶数或缓冲超过阈值:
10         wait(最老的在途桶 done)          # 限制显存峰值，代价是提前阻塞
11 反向结束; wait(最后一个 done_K)            # 暴露的尾部通信
12 return 梯度
```

**复杂度与调度要点**：主机侧每桶一次事件记录与 launch，$O(K)$；通信总量与不重叠相同（各桶数据量之和不变），省下的是暴露时间而非字节。$K$ 太小则头尾占比大，$K$ 太大则每桶消息小、$\alpha$ 与协议开销分摊不足；工程上桶大小通常在数 MB 到几十 MB 之间，并按消息大小与链路带宽调整。对 FSDP，同样的思路用于参数 AllGather 的预取：在计算当前层时异步预取下一层的参数分片，反向时按层 ReduceScatter 梯度；但预取会提高显存峰值，需要限制在途 all-gather 数。

## 手算示例：DDP 重叠、争用与 TP 延迟

**算例一：32 桶 DDP。** 取 $K=32$、每桶 $M_b=50$ MB、8 卡 Ring、$B=50$ GB/s、$\alpha=10\ \mu$s。每桶每卡发送 $1.75\times50=87.5$ MB，带宽项 $87.5\times10^6/50\times10^9=1.75$ ms，加延迟 $0.14$ ms，$t_c\approx1.89$ ms。设每桶反向计算 $t_b=6$ ms。则

$$
h=\frac{31}{32}\min\left(1,\frac{6}{1.89}\right)\approx96.9\%,
$$

不重叠 $T_{\text{no}}=32\times(6+1.89)=252.5$ ms，重叠后 $T_{\text{ov}}=32\times6+1.89=193.9$ ms，加速约 $1.30\times$；暴露的通信只有最后的 $1.89$ ms。可容忍减速上限 $s_{\max}=1+\frac{31}{32}\times\frac{1.89}{6}\approx1.305$。若通信内核使计算慢 20%（$s=1.2$），$T_{\text{ov}}=32\times7.2+1.89=232.3$ ms，仍比不重叠快约 8.7%；若慢 40%（$s=1.4$），$T_{\text{ov}}=32\times8.4+1.89=270.7$ ms，反而比串行慢约 7.2%。三种情形汇总：

| 情形 | $s$ | 不重叠 $T_{\text{no}}$ | 重叠 $T_{\text{ov}}$ | 结论 |
| --- | ---: | ---: | ---: | --- |
| 无争用 | 1.0 | 252.5 ms | 193.9 ms | 重叠快 30% |
| 中等争用 | 1.2 | 252.5 ms | 232.3 ms | 仍快 8.7% |
| 严重争用 | 1.4 | 252.5 ms | 270.7 ms | 比串行慢 7.2%，应减少并发或串行 |

**算例二：通信比计算慢。** 若 $t_b=3$ ms、$t_c=8$ ms、$K=32$，则 $h=\frac{31}{32}\times\frac{3}{8}\approx36.3\%$。不重叠 $352$ ms，重叠后 $T_{\text{ov}}=3+32\times8=259$ ms（通信队列主导），暴露通信 $256$ ms、隐藏 $93$ ms。此时应优先减少字节或提高通信带宽（层级分片、量化、更多通道），而不是继续微调桶大小：即使 $h$ 提到 50%，步时间仍被 $K t_c$ 拉长。

**算例三：TP 的序列长度效应。** 由上一节数值：$s=512$ 时每层 4 次 AllReduce 约 $0.69$ ms，对 $1.10$ ms 的 MLP 计算占 63%，且其中 $4\times140\ \mu$s $=0.56$ ms 是纯延迟；$s=4096$ 时 4 次共 $1.60$ ms，对 $8.80$ ms 计算占 18%。这说明短序列 TP 的优化重点是降低 $\alpha$ 项（融合同步、NVLS/SHARP、减少同步次数），而非只压字节；长序列则应与 GEMM 错开，让通信落在权重梯度计算的窗口里。

## 变体、比较与权衡

| 机制 | 重叠的是什么 | 生效前提 | 代价与失效 |
| --- | --- | --- | --- |
| DDP 分桶 | 梯度 AllReduce 与后续反向 | 桶就绪时间早于通信完成；通信流独立 | 桶太大则头尾暴露，太小则 $\alpha$ 占比高 |
| FSDP 预取 | 参数 AllGather / 梯度 ReduceScatter 与前后向 | 显存够放下一层参数分片；预取深度可限 | 预取提高显存峰值，可能与激活争显存 |
| PP 1F1B 收发 | 相邻 stage 点对点激活与 stage 计算 | $t_{\text{p2p}}\le t_{\text{stage}}$；异步 send/recv | 不降低均匀假设下的气泡分数；stage 不均衡时恶化 |
| Interleaved / DualPipe | 更多交错块与双向流水，含 all-to-all | 调度正确、微批足够多 | 更频繁通信、在途激活与实现复杂度上升 |
| TP 异步/融合 | 层内 AllReduce 的一半与权重梯度 GEMM 错开 | 可切分同步、张量独立；框架支持异步 | 切分增加 $\alpha$ 次数；收益随序列变化 |
| 持久内核 / 设备侧通信 | 通信与计算在同一内核内细粒度交替 | 支持设备侧同步与 RDMA/NVLink 原子 | 占 SM、编程与调试难、可能降低计算吞吐 |
| 副本引擎 / RDMA 卸载 | 参数搬运不占计算 SM | 硬件/驱动支持；布局对齐 | 带宽与延迟受 DMA/PCIe 限制；需额外同步 |

**何时不重叠。** 若 $t_c\ll t_b$，重叠本来就能隐藏大部分通信，无需复杂调度；若 $t_c\gg t_b$ 且网络是瓶颈，应优先压缩流量或增加带宽；若计算本身是 HBM 带宽受限（例如小 batch 的逐元素算子、低算术强度 GEMM），通信争用 HBM 会让 $s$ 升高，需要先测 $s$ 再决定并发度。对集合通信而言，**同步语义与慢卡**也是隐藏不了的成本：AllReduce 要等最慢 rank，即使本 rank 的计算与通信重叠得很好，另一个 rank 的慢卡仍会把整步拉长；这与单卡内的 stream 重叠是两回事（慢卡治理见 [作业调度与拓扑放置](unit:sys.train.cluster.scheduling) 等集群主题）。

## 常见误区、反例与失效条件

1. **误区：通信异步发起就一定被隐藏。** 反例：第一桶要等对应反向层算完才就绪，最后一桶在计算结束后还要走完 $t_c$；二者之和至少 $t_c$（$t_c\le t_b$ 时）或 $t_b+K t_c-O(K t_b)$。隐藏比例公式里始终有 $(K-1)/K$ 与 $\min(1,t_b/t_c)$ 两个折扣。
2. **误区：桶越小，重叠越好。** 桶小把头尾占比摊薄，但每桶的 $\alpha$ 与协议开销、启动次数上升，消息太小时带宽利用率下降；桶太大则第一桶就绪晚、头尾暴露大。桶大小是“延迟启动”与“消息效率”的折中，不是单调关系。
3. **误区：1F1B 的气泡比 GPipe 小。** 均匀 stage 且不计通信时，两者的气泡分数都是 $(p-1)/(m+p-1)$；1F1B 的主要收益是把激活显存从 $O(m)$ 降到 $O(p)$。要缩气泡需增加微批、用交错段（$v$ 使分母变为 $vm+p-1$）或 DualPipe 类双向调度。
4. **误区：重叠后步时间等于 $\max(T_{\text{compute}},T_{\text{comm}})$。** 这只在无限分桶、无头尾、无争用时成立。有限桶数下是 $T_{\text{ov}}=\max(Kt_b+t_c,\ t_b+Kt_c)$；争用下还要乘 $s$。把目标写成 $\max$ 会低估尾部与启动开销。
5. **误区：TP 通信总是带宽受限。** 短序列时 $M_{\text{tp}}=2bsh$ 很小，$\alpha$ 项占主导；算例三中 $s=512$ 时 0.56 ms 是纯延迟，带宽项只有 0.13 ms。只按字节优化会做错方向。
6. **误区：DualPipe 只是“1F1B 加交错”。** DualPipe 是从流水线两端同时注入微批、将前向与反向 chunk 双向交错的调度，并用它来覆盖 MoE all-to-all；其收益依赖微批数与模型划分，不能简单等同于 interleaved 1F1B（细节见 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm) 与 [DualPipe](source:dualpipe-repo)）。
7. **失效条件**：当 DP 组内存在慢卡或网络长尾时，同步集合通信的完成时间由最慢 rank 决定，单卡重叠公式失效；当显存不足以容纳预取缓冲时，重叠会被迫退化为串行等待；当通信内核与计算共享 SM 且计算已满载时，$s$ 可能超过 $s_{\max}$，重叠反而变慢；当实现使用隐式同步（例如同一流或事件顺序反了），通信根本不会与计算并发。

## 2024 年后的前沿与开放问题

2024–2026 年的重叠研究从“把 AllReduce 挂到反向旁边”走向“联合调度混合并行中的多类通信”。[DModel](source:dmodel-2026)（预印本，2026）面向混合并行训练，把 DP/TP/PP 通信统一排进计算时间线；[DualPipe](source:dualpipe-repo)（开源项目，2025）在 DeepSeek-V3/R1 的双向流水线中把 all-to-all 与前向/反向交错，减少 MoE 通信暴露；[KOSMOS](source:kosmos-2026)（预印本，2026）提出自调度持久内核，让长期驻留的 GPU 内核根据就绪状态自行切换工作，避免每次集合通信重新 launch。[FSDP 通信终局](source:fsdp-comm-2026)（预印本，2026）把参数 AllGather 放到 Copy Engine、RDMA 与 NVSwitch 上执行，减少对计算 SM 的占用。[Llama 3](source:llama3-2024)（技术报告，2024）与 [MegaScale](source:megascale)（同行评议，NSDI 2025）指出有效吞吐取决于通信、慢节点与调度的协同，但重叠收益与模型、序列、并行配置强绑定，不是普适比例。

开放问题：① 重叠与显存的耦合，预取与更长流水线增加在途缓冲，如何自动选择预取深度与桶数；② SM/带宽争用的在线建模，能否用少量计数器预测 $s$ 并动态改走 Copy Engine；③ 异步流水线的正确性边界，更多流与 fence 下如何保证梯度顺序、确定性与故障恢复；④ 异构与慢卡下分桶重叠如何避免快卡被反复拖住；⑤ NVSHMEM/DeepEP 式设备侧通信能否兼顾低延迟与低 SM 占用（见传输单元）。

## 自测与面试追问

以下 4 题用于自测，并非企业真题。

**1. 概念：DDP 为什么能隐藏梯度 AllReduce，隐藏不了的是什么？** 参数被分成梯度桶，反向按层产出，桶就绪即异步发起 AllReduce，与后续反向并行；隐藏不了的是第一桶启动延迟（要等该桶算完）、最后一桶通信（计算已结束）以及慢 rank 同步。隐藏比例 $\frac{K-1}{K}\min(1,t_b/t_c)$。

**2. 推导：$K=32$、$t_b=4$ ms、$t_c=2$ ms 时，重叠后步时间、隐藏比例与 $s_{\max}$？** 不重叠 $32\times6=192$ ms；$t_c<t_b$，重叠后 $32\times4+2=130$ ms；隐藏比例 $31/32=96.9\%$。$s_{\max}=1+\frac{31}{32}\times\frac{2}{4}\approx1.484$；若 $s=1.5$，$T_{\text{ov}}=32\times6+2=194$ ms，已略慢于串行。

**3. 应用：$p=8$、$m=16$，GPipe/1F1B 气泡分数？加 $v=2$ 交错呢？** $7/23\approx30.4\%$；交错后 $7/(2\times16+8-1)=7/39\approx17.9\%$。1F1B 与 GPipe 分数相同，但在途激活约 $p$ 而非 $m$；交错把分母的 $m$ 换成 $vm$，代价是更多点对点通信。

**4. 设计：8 卡 TP、$h=8192$、$s=1024$、$\alpha=10\ \mu$s、450 GB/s，每层 2 次前向与 2 次反向 AllReduce，优先降低延迟还是带宽？** $M=2\times1024\times8192=16.8$ MB，每卡每次 $29.4$ MB，带宽项 $65.2\ \mu$s，延迟项 $140\ \mu$s，每次约 $205\ \mu$s，延迟占 68%。应优先降延迟：融合小同步、序列并行改写、NVSwitch 域内用 NVLS/SHARP；序列升到 8192 后带宽项变 $521\ \mu$s，再转向减少字节与错开 GEMM。

## 参考资料

- [Megatron-LM 大规模训练](source:megatron-scale)：同行评议（SC 2021）；TP/PP/DP 组合、气泡公式与通信开销分析。
- [NCCL 用户指南](source:nccl-docs)：官方文档（2025，一手）；通信流、通道、算法/协议与重叠相关的调优参数。
- [DModel](source:dmodel-2026)：预印本（2026）；混合并行基础模型的通信-计算重叠调度。
- [DualPipe](source:dualpipe-repo)：开源项目（2025）；双向流水线并行与通信重叠。
- [KOSMOS](source:kosmos-2026)：预印本（2026）；自调度持久内核实现通信-计算重叠。
- [FSDP 通信终局](source:fsdp-comm-2026)：预印本（2026）；Copy Engine、RDMA、NVSwitch 上的布局感知集合通信。
- [Llama 3 技术报告](source:llama3-2024)：技术报告（2024）；大规模训练中通信与流水线的工程实践。
- [MegaScale](source:megascale)：同行评议（NSDI 2025）；万卡训练的慢节点、通信与有效吞吐。

## 覆盖检查与边界

本单元覆盖“计算-通信重叠”的全部要点：DDP 将梯度按 bucket 分桶、桶就绪即启动 AllReduce 并与后续反向重叠，给出了就绪递推、隐藏比例与争用阈值；流水线并行中 1F1B 将发送/接收与计算排布、交错调度减少气泡，并说明 1F1B 省激活不省气泡、交错与 DualPipe 的差别；TP 的 AllReduce 延迟敏感，短序列由 $\alpha$ 主导，可通过融合、减少同步次数、异步错开与 NVLS/SHARP 优化；重叠会占用 SM 与内存带宽、拖慢计算，需要实测权衡并给出了 $s_{\max}$ 判据。DualPipe、DModel、KOSMOS、FSDP 通信终局等 2024–2026 路线在“前沿”中说明，并标注证据类型。

边界：通信量与 Ring/Tree 推导见 [AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives)；通信域、rank 映射与拓扑感知调度见 [通信域与拓扑感知调度](unit:sys.train.communication.topology)；算法/协议选择、NVLS/SHARP 的硬件前提与配置、IB/RoCE、GPUDirect、NVSHMEM 与持久内核的传输实现见 [NCCL 传输层、NVLS/SHARP 与 NVSHMEM](unit:sys.train.communication.transport)。流水线阶段划分与权重陈旧细节归 [流水线并行（PP）](unit:sys.train.parallel.pp)，TP 切分归 [张量并行（TP）](unit:sys.train.parallel.tp)，DP/FSDP 显存与分片归 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp)，MoE 的 DeepEP 与 all-to-all 归 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)。本单元不重复这些内容，只讨论如何把通信排进计算窗口并量化其收益与代价。
