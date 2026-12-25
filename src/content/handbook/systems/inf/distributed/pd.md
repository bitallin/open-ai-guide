---
uid: sys.inf.distributed.pd
kind: unit
title: "Prefill-Decode 分离"
description: "从 prefill 与 decode 的资源画像差异出发，推导两池容量配比、goodput 目标与 KV 传输代价，并比较 DistServe、Splitwise、PD-Mux 与主流引擎的分离实现。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

在同一个引擎实例里，prefill 处理整段提示、并行度高、计算密集；decode 逐 token 生成、每步只读权重与历史 KV、访存密集。二者共享同一批 GPU 时会发生两种干扰：一个长提示的 prefill 会在一段时间内占满计算与显存带宽，导致正在 decode 的请求的 token 间隔（TBT/TPOT）突然拉长；反过来，decode 的 KV 占用与批处理策略又限制了 prefill 可用的显存与批量。更根本的是，两阶段的最优并行度、批策略与 SLO 不同：prefill 追首 token 延迟（TTFT），decode 追每 token 延迟（TPOT），把它们绑在同一组 GPU 上，就只能用一套 TP 度、一套显存预算与一套调度参数。

Prefill-Decode 分离（PD disaggregation / phase splitting）把两个阶段放到独立资源池：prefill 池按算力与 TTFT SLO 扩缩，decode 池按 KV 带宽与 TPOT SLO 扩缩；分离后可以为两阶段选不同 TP 度、批策略与副本数，代价是必须把 KV cache 从 prefill 节点传到 decode 节点，并多出两池之间的调度、排队与故障处理。本单元要回答：什么负载值得分离、两池比例怎么算、goodput 为什么比总吞吐更贴近业务、以及 PD-Mux 这类“分离与共置之间”的方案在什么条件下更优。

学完本单元，你应能：

1. 用公式说明 prefill 的算力上限与 decode 的带宽上限，并解释为何两阶段对 TP 度、批大小的偏好不同。
2. 推导 KV 传输时间、prefill 池与 decode 池的容量公式，并把它们写进 goodput 目标。
3. 给定模型、到达率、长度分布与 SLO，手算两池 GPU 配比与利用率。
4. 比较共置、完全分离与 PD-Mux 的隔离性、传输代价、粒度浪费与适用负载。
5. 说明 vLLM、SGLang、TensorRT-LLM 的 PD 实现形态与 KV 连接器，并识别“分离一定更好”“吞吐高就是好”等误区。

## 先修与直觉

先修：读 [KV Cache 与自回归解码](topic:sys.inf.kv) 中的 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode) 与 [KV Cache 容量](unit:sys.inf.kv.capacity)，理解两阶段的算术强度与 KV 字节；读 [连续批处理与内存管理](topic:sys.inf.batching) 中的 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)，理解共置时 prefill 如何与 decode 混批；读 [服务指标、调度与容量](topic:sys.inf.serving) 中的 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)，因为分离的优化目标正是 SLO 约束下的 goodput；读 [GPU 架构与性能模型](topic:sys.hw.gpu) 理解 FLOPs 与 HBM 带宽两种上限，以及 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp) 中的 TP 延迟公式。

直觉图像：prefill 像“读完整本材料后立刻回答第一句”，decode 像“每写一个字都要把已写的全部内容和参考书翻一遍”。在共置厨房里，一位客人点了一百道菜的备餐（长 prefill）会占住灶台，让其他桌的“每道菜上菜间隔”被拉长；分离就是把“批量备餐”和“逐道出菜”放在两个厨房，各自按自己的节奏与灶台数量配置，但备好的半成品（KV cache）要从备餐厨房运到出菜厨房。运输时间若不能藏在备餐或出菜过程中，就会抵消分离的收益。

直觉的边界：prefill 与 decode 并非“一个纯算力、一个纯带宽”的绝对二分——长上下文 prefill 的注意力也有二次计算与 KV 写入，短提示 prefill 可能受启动与内存限制；decode 在极大 batch 或长上下文下也会变成算力/容量受限。分离也不是所有场景都更好：低流量时两池各有最小实例粒度，容易一边空闲；PD-Mux 用同一块 GPU 的 SM 分区做时分复用，试图在“隔离”与“利用率”之间取中间点。

## 定义、符号与假设

**定义（Prefill 与 Decode）**：对长度为 $L_{\mathrm{in}}$ 的提示，prefill 一次前向计算所有输入 token 的 KV 并产出首 token 的 logits；decode 以自回归方式逐 token 生成，第 $j$ 步读取全部历史 KV（长度 $L_{\mathrm{in}}+(j-1)$）并产出下一个 token，直到达到输出长度 $L_{\mathrm{out}}$ 或停止条件。连续批处理下，多请求可共享同一 decode 步。

**定义（Prefill-Decode 分离）**：把 prefill 与 decode 放在不同的服务实例或资源池中，prefill 实例完成提示处理后，将生成的 KV cache（以及请求元数据）通过网络或缓存层交给 decode 实例；两池可独立定容、独立扩缩、独立选择 TP 度与调度参数。

**定义（Goodput）**：在给定 SLO（如每请求 TTFT ≤ $T_{\mathrm{TTFT}}$ 且 TPOT ≤ $T_{\mathrm{TPOT}}$，并要求至少 $A$ 比例请求满足，$A$ 常取 90% 或 95%）下，单位时间满足 SLO 的最大请求数或最大请求率：

$$
G = \max\{\lambda : \Pr(\mathrm{TTFT}\le T_{\mathrm{TTFT}} \land \mathrm{TPOT}\le T_{\mathrm{TPOT}})\ge A\}.
$$

吞吐（throughput）只统计完成率，不管是否满足 SLO；同一硬件上，一个高吞吐配置可能因为大批量或长队列而让大量请求 TPOT 超时，其 goodput 反而低。

| 符号 | 含义 | 本文算例 |
| --- | --- | --- |
| $P$ | 模型参数量 | 70B |
| $b$ | 权重每元素字节 | BF16 取 2 |
| $\bar L_{\mathrm{in}},\bar L_{\mathrm{out}}$ | 平均输入、输出 token 数 | 2048、512 |
| $\lambda$ | 请求到达率（req/s） | 40 req/s |
| $K_{\mathrm{tok}}$ | 每 token 全层 KV 字节 | 320 KiB（70B GQA，8 KV 头） |
| $T_{\mathrm{TTFT}},T_{\mathrm{TPOT}}$ | 首 token、每 token 延迟上限 | 1.0 s、25 ms |
| $P_{\mathrm{eff}}$ | 每 GPU 预填充有效算力 | 假设 400 TFLOP/s |
| $\mathrm{BW}_{\mathrm{HBM}},\mathrm{BW}_{\mathrm{eff}}$ | HBM 峰值、有效带宽 | 4.8 TB/s、70% 取 3.36 TB/s |
| $\mathrm{BW}_{\mathrm{xfer}}$ | KV 传输有效带宽 | 单 400G 端口 50 GB/s、满值 |
| $n_{\mathrm{avg}}$ | decode 时的平均上下文长度 | $\bar L_{\mathrm{in}}+\bar L_{\mathrm{out}}/2$ |
| $N_p,N_d$ | prefill、decode 池 GPU 数 | 见手算 |

**硬件与口径假设**：带宽与显存取 H200 公开规格（141 GB HBM3e、4.8 TB/s，[H200 产品页](source:h200-page)，官方文档，2026）；400 Gb/s 端口理论单向 50 GB/s（[InfiniBand 产品页](source:infiniband-page)，官方文档，2025）；NVLink 单向约 450 GB/s（[NVLink 产品页](source:nvlink-page)，官方文档，2025）。400 TFLOP/s 的有效算力是便于复算的**假设值**，不是厂商峰值。所有算例忽略内核效率、激活、网络争用与排队细节；排队影响在文中单独说明，精确配置需 profiling 或解析/仿真模型（如 [PD 分离解析配置](source:provisioning-disagg-2026)，预印本，2026 的讨论范围）。

## 机制推导：从资源画像到两池容量与 goodput

### 两阶段的资源画像

Prefill 的每请求计算量（忽略注意力的二次项，在 $L_{\mathrm{in}}$ 远小于 $d_{\mathrm{model}}$ 或短提示时近似成立）约为

$$
F_{\mathrm{pre}} \approx 2P\,\bar L_{\mathrm{in}},
$$

单请求在 $t$ 卡 TP 下的纯计算时间约为 $2P\bar L_{\mathrm{in}}/(t\,P_{\mathrm{eff}})$。$P_{\mathrm{eff}}$ 取决于批大小与内核效率：prefill 可以把多条提示拼成大批，矩阵大、GPU 利用率高；但它仍然受 $T_{\mathrm{TTFT}}$ 约束——批太大或队列太长会让首 token 延迟超标。Prefill 的容量（每实例 req/s）大致为

$$
C_p \approx \frac{t_p\,P_{\mathrm{eff}}}{2P\,\bar L_{\mathrm{in}}}.
$$

Decode 每步（每实例并行处理 $B$ 条序列）需要读取权重与 KV：

$$
V_{\mathrm{dec}}(B,n) \approx \frac{P\,b}{t_d} + \frac{B\,n\,K_{\mathrm{tok}}}{\min(t_d,H_{kv})},
$$

其中 $t_d$ 是 decode 的 TP 度。在典型小批量下这是 HBM 带宽受限，步长时间

$$
t_{\mathrm{step}} \approx \frac{V_{\mathrm{dec}}(B,n)}{\mathrm{BW}_{\mathrm{eff}}},
$$

于是单实例的 token 吞吐约为 $B/t_{\mathrm{step}}$。由 $t_{\mathrm{step}}\le T_{\mathrm{TPOT}}$（忽略通信与排队）可得满足 TPOT 的最大批：

$$
B_{\max} \approx \frac{\left(T_{\mathrm{TPOT}}\,\mathrm{BW}_{\mathrm{eff}}-P\,b/t_d\right)\min(t_d,H_{kv})}{n_{\mathrm{avg}}\,K_{\mathrm{tok}}},
$$

当 $t_d\le H_{kv}$ 时化为 $(T_{\mathrm{TPOT}}\mathrm{BW}_{\mathrm{eff}}t_d - Pb)/(n_{\mathrm{avg}}K_{\mathrm{tok}})$。该式体现两个约束：**TPOT 越紧，能同时驻留的序列越少**；**KV 越省（GQA/MLA、更低精度、更短上下文），同 TPOT 下能放下的批越大**。同时必须满足显存约束 $B\,n_{\mathrm{avg}}K_{\mathrm{tok}}/t_d + Pb/t_d \le M$，两者取小。

为什么两阶段偏好不同 TP 度？Prefill 的每卡计算时间按 $1/t_p$ 下降，但 TP 通信只在每层发生少数几次（且被大矩阵计算掩盖），因此 prefill 常用中等 TP（如 2、4）以降低通信占比并保持较大矩阵；decode 每步通信延迟直接进 TPOT，且 KV 需要分片来容纳长上下文/高并发，因此 decode 更偏向较大 TP（如 8）——只要不跨 NVLink 域。若强行共置，同一个 TP 度必须同时服务两种偏好：TP 太大让 prefill 的每层 AllReduce 相对更贵、矩阵更小；TP 太小让 decode 的 KV 放不下或权重读取时间过长。分离把这两个决策解耦。

### 共置时的干扰与分离的收益来源

共置并不必然差：在低负载下，prefill 与 decode 共享 GPU 可以填补空闲，减少实例粒度浪费。但在高负载、混合长度时，共置的干扰有三类：

1. **计算/带宽抢占。** 一个 $L_{\mathrm{in}}$ 很长的 prefill 若整块执行，会占用 GPU 数百毫秒到数秒；期间 decode 步无法按时执行，TBT 从毫秒级跳到数百毫秒。Chunked prefill 把 prefill 切成小块与 decode 混批，能缓解但不能消除干扰，而且引入了 chunk 调度与 token 预算的取舍（见 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)）。
2. **KV 与批量预算争用。** 共置时 prefill 的瞬时激活与 KV 写入、decode 的历史 KV 共享 HBM；为保 decode 的 TPOT，调度器可能不得不限制 prefill 批量或频繁抢占，导致 TTFT 尾延迟。
3. **并行度与调度参数冲突。** 同一个 TP 度、同一个 `max_num_seqs`、同一套 chunk 大小要同时优化 TTFT 与 TPOT；而两个目标的最优值往往不同。

分离的收益来自：两池各自按瓶颈定容与扩缩；各自选择 TP/批策略；prefill 的长请求不再直接阻塞 decode 的每一步；以及 decode 池可以专注做连续批处理与 KV 管理。代价是：KV 必须从 prefill 传到 decode（经 RDMA 或缓存层，见 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)）；两池各自都有排队与最小实例粒度；两池比例随负载与长度分布变化，需要扩缩容与路由配合（见 [路由、弹性与多实例调度](unit:sys.inf.distributed.routing)）；还多了一次跨池的失败域与重试语义。

### Goodput：为什么不能只看吞吐

设某配置的吞吐为 $X$（req/s），其中满足 TTFT 与 TPOT SLO 的比例为 $A(X)$，则 goodput 为

$$
G(X) = X\cdot A(X).
$$

$X$ 增大时，批大小、队列长度与每步工作量都上升，TPOT 与 TTFT 的尾部分位数恶化，$A(X)$ 下降；因此 $G(X)$ 通常在某个中等 $X$ 处取最大值，而不是在吞吐最大的点。举例来说，一个共置配置为了追求吞吐把大批 prefill 与 decode 混在一起，$X$ 可能很高，但 P90 TPOT 超过 SLO，$A$ 降到 50%，goodput 只有 $0.5X$；分离配置可能 $X$ 略低，但 $A=95\%$，goodput 反而更高。DistServe（[DistServe](source:distserve)，同行评议，OSDI 2024）正是把 goodput 作为优化目标：它在给定 GPU 预算下为 prefill 与 decode 分别选择放置与并行度（placement & parallelism），而不是只最大化总吞吐或只优化平均延迟。

DistServe 的设计要点可概括为：① 阶段分离部署，prefill 与 decode 使用不同 GPU 实例；② 以每请求的 TTFT/TPOT SLO 与 SLO 达标率为约束，定义 goodput；③ 通过 profiling/解析模型估计各候选并行度与放置下的延迟，再搜索满足 goodput 目标的配置；④ prefill 与 decode 之间传输 KV cache。其论文报告了在其评测设置下相对共置基线数倍的 goodput 提升与更紧的 SLO 达成；这些数字依赖模型（论文以 OPT 等模型为主）、GPU 与负载，不能当作通用倍数。

Splitwise（[Splitwise](source:splitwise-2023)，预印本，2023）独立提出 phase splitting：把 prefill 与 decode 放到不同机器/资源池，并讨论不同“机器类型”的异构配比（prefill 偏计算、decode 偏显存与带宽）以及 KV 传输；它强调分离后可以按两阶段的不同成本与功耗特性选择硬件，而不仅是在同类 GPU 上切分。其收益同样依赖负载与硬件组合；工程上要核算传输、机房网络与闲置成本。

### KV 传输如何进入 TTFT 与 goodput

设一条请求的 KV 字节为

$$
V_{\mathrm{KV}} = L_{\mathrm{in}}\cdot K_{\mathrm{tok}},
$$

经带宽 $\mathrm{BW}_{\mathrm{xfer}}$ 传输的纯传输时间为 $t_{\mathrm{xfer}} \approx V_{\mathrm{KV}}/\mathrm{BW}_{\mathrm{xfer}} + \alpha_{\mathrm{xfer}}$。若 prefill 完成前无法开始 decode，则 TTFT 至少包含 $t_{\mathrm{prefill}} + t_{\mathrm{xfer}}$；一旦 $t_{\mathrm{xfer}}$ 大于 TTFT 余量，分离就不可行，除非：

- **传输与 prefill 分块重叠**：prefill 按 chunk 计算，每算完一个 chunk 就把该 chunk 的 KV 发走，最后一块的传输与下一块计算重叠；总暴露时间约等于最后一块的传输时间。条件是单块传输时间不超过单块 prefill 计算时间（见下节伪代码与条件）。
- **缓存层/池化**：若 KV 已在前缀缓存中或 decode 侧可共享，则无需重复传整段；但这又引入缓存亲和路由与一致性（见 kv-transfer 单元）。
- **更高带宽或更近的拓扑**：机内 NVLink 远快于机间 IB；跨机需要多网卡并行、GPUDirect RDMA、NIXL 等传输库（[RDMA 编程指南](source:rdma-docs)，官方文档，2025）。

对手算而言，一条 2048 token 的 70B GQA 请求 $V_{\mathrm{KV}}=2048\times327{,}680\ \mathrm{B}=640\ \mathrm{MiB}$；单 400G 端口满值 50 GB/s 时约 13.4 ms，8 端口 400 GB/s 时约 1.7 ms。相对 prefill 的 180 ms 很小；但若 prefill 因前缀命中降到 20 ms，13 ms 的传输就占 TTFT 的 40% 左右，这解释了为什么“缓存命中越高，KV 传输与缓存位置越成为瓶颈”。

## 算法、伪代码与复杂度

下面的骨架把“容量配比 + TP 选择 + 粗粒度 goodput”写成一个搜索：给定 GPU 预算与 SLO，枚举两池的 TP 度与实例数，估算每池容量、瓶颈请求率与达标率，返回 goodput 最大的配置。真实系统（如 DistServe）会用 profiling 校准延迟模型，并考虑连续批处理、chunked prefill 与细粒度队列，这里只保留可手算的骨架。

```text
输入: λ, L_in_avg, L_out_avg, T_TTFT, T_TPOT, 目标达标率 A,
      GPU 总数 G, 模型参数 P、字节 b、K_tok、H_kv,
      每 GPU 有效算力 P_eff、有效 HBM 带宽 BW_eff、传输带宽 BW_xfer,
      允许的 TP 集合 S_TP, 预留余量 r
输出: (TP_p, N_p, TP_d, N_d) 与估算 goodput
1 best ← (0, 空)
2 for TP_p in S_TP, TP_d in S_TP:
3     C_p ← TP_p·P_eff / (2·P·L_in_avg)          # 每 prefill 实例 req/s
4     B_max ← floor((T_TPOT·BW_eff − P·b/TP_d)·min(TP_d,H_kv) / (n_avg·K_tok))
5     if B_max ≤ 0: continue
6     C_d ← B_max / T_TPOT                       # 每 decode 实例 token/s
7     for N_p, N_d ≥ 1 且 N_p·TP_p + N_d·TP_d ≤ G:
8         λ_p ← N_p·C_p                          # 只由 prefill 决定的请求率上限
9         λ_d ← N_d·C_d / L_out_avg              # 只由 decode 决定的请求率上限
10        λ_max ← min(λ_p, λ_d)
11        T_pre ← 2·P·L_in_avg/(TP_p·P_eff)      # 单请求 prefill 时间（无排队）
12        t_x ← L_in_avg·K_tok / BW_xfer
13        if T_pre + t_x > T_TTFT: 调整余量/跳过
14        util_p ← λ_max/λ_p; util_d ← λ_max/λ_d
15        用排队/延迟模型估算 TTFT、TPOT 分位数与 A_hat
16        goodput ← λ_max · A_hat
17        if goodput > best: best ← (配置, goodput, util_p, util_d)
18 return best（若为空则报告最紧的约束：TTFT、TPOT、显存或传输）
```

复杂度：对 TP 候选 $O(\lvert S_{TP}\rvert^2)$ 与实例数枚举 $O(G^2/(TP_p TP_d))$，总体 $O(\lvert S\rvert^2 G^2)$；在 $G$ 为几十到几百、TP 集合为几项时是可忽略的搜索。真正昂贵的是测量 $P_{\mathrm{eff}}$、$\mathrm{BW}_{\mathrm{eff}}$、SLO 分位数与排队曲线（每个模型、GPU、批量与长度分布都要 profiling）。若只做量级估算，可直接用上面的闭式公式。伪代码也提示了环节边界：第 15 步的 $A_{\mathrm{hat}}$ 决定 goodput，而不是第 10 步的 $\lambda_{\max}$。

## 手算示例：70B 模型的双池配比与 goodput

**假设**：70B 稠密模型、BF16（权重 140 GB）、80 层、8 个 KV 头、头维 128，故 $K_{\mathrm{tok}}=320$ KiB/token；H200 141 GB、4.8 TB/s，decode 有效带宽取 70% 即 3.36 TB/s；prefill 有效算力假设 400 TFLOP/s/GPU；$\lambda=40$ req/s，$\bar L_{\mathrm{in}}=2048$、$\bar L_{\mathrm{out}}=512$，$n_{\mathrm{avg}}=2048+256=2304$；TTFT SLO 1.0 s、TPOT SLO 25 ms、目标达标率 95%；KV 传输按 8 个 400 Gb/s 端口满值 400 GB/s 估算。以下数字是**示意算例**，不是论文或厂商实测。

**1. Prefill 池。** 每请求计算量 $2P\bar L_{\mathrm{in}}=2\times70\times10^9\times2048=2.867\times10^{14}$ FLOP。取 TP=4 实例，纯计算时间

$$
t_{\mathrm{pre}} = \frac{2.867\times10^{14}}{4\times400\times10^{12}} \approx 0.179\ \mathrm{s},
$$

每实例容量 $C_p\approx 1/0.179=5.59$ req/s。到达率 40 req/s 所需平均实例数 $40/5.59=7.16$；为 TTFT 排队与突发留约 30% 余量（目标利用率约 70%），取 $N_p=10$ 个 TP=4 实例，共 40 卡，平均利用率 $7.16/10=71.6\%$。单请求 TTFT 约 $t_{\mathrm{pre}}+t_{\mathrm{xfer}}+W_q$：$t_{\mathrm{xfer}}=640\ \mathrm{MiB}/400\ \mathrm{GB/s}\approx1.7$ ms，若队列等待约 0.1–0.2 s，则 TTFT 约 0.3–0.4 s，低于 1.0 s。

**2. Decode 池。** 取 TP=8 实例，每卡权重 $140/8=17.5$ GB，每 token 每卡 KV $320/8=40$ KiB。由 TPOT 上限 25 ms 求最大批：

$$
B_{\max}=\frac{0.025\times3.36\times10^{12}\times8-140\times10^{9}}{2304\times327{,}680}
\approx \frac{5.32\times10^{11}}{7.556\times10^{8}}
\approx 704.
$$

显存核对：$704\times2304\times40\ \mathrm{KiB}=61.9$ GiB（约 66.5 GB），加权重 17.5 GB 约 84.0 GB（78.2 GiB），小于 141 GB；因此本例 SLO 而非容量先约束。每实例在 SLO 边界上的 token 吞吐 $C_d=704/0.025=28{,}160$ token/s；总输出需求 $\lambda\bar L_{\mathrm{out}}=40\times512=20{,}480$ token/s。理论只需 0.73 个实例；但一个实例时，实际步长由并发决定：设单实例每步批 $B$、上下文平均 $n_{\mathrm{avg}}$，有 $t_{\mathrm{step}}=(17.5\ \mathrm{GB}+B n_{\mathrm{avg}}\cdot40\ \mathrm{KiB})/3.36\ \mathrm{TB/s}$，且 $B\approx\lambda L_{\mathrm{out}}t_{\mathrm{step}}$（Little 定律：在途序列数≈到达率×平均停留时间）。代入 $\lambda=40$ 解得 $t_{\mathrm{step}}\approx12.3$ ms、$B\approx251$，TPOT 12.3 ms < 25 ms、KV 加权重约 40 GB；但利用率已达 SLO 能力的 73%，P90 排队与抖动易超标，也没有故障冗余。取 $N_d=2$ 个 TP=8 实例（共 16 卡）：每实例到达 20 req/s，解得 $t_{\mathrm{step}}\approx7.3$ ms、$B\approx75$，TPOT 约 7–9 ms，SLO 能力利用率 $20{,}480/(2\times28{,}160)=36\%$，为尾延迟与突发留出空间。

**3. 配比与 goodput。** 两池共 40+16=56 卡，prefill:decode 卡数比 2.5:1。瓶颈在 prefill 侧：$N_p C_p=10\times5.59=55.9$ req/s；decode 侧 SLO 容量为 $2\times28{,}160/512=110$ req/s。若在 $\lambda=40$ 下两池分别用时 72% 与 36% 的能力，假设 95% 请求满足 SLO，则 goodput 约 $40\times0.95=38$ req/s。为说明 goodput 与吞吐的差别，构造一个**示意**共置对照：同样 56 卡若共置追求吞吐达到 44 req/s，但长 prefill 阻塞 decode 使只有 60% 请求满足 TPOT SLO，则 goodput 仅 $44\times0.6=26.4$ req/s；分离方案虽“原始吞吐”的数字未必更高，但满足 SLO 的请求率明显更高。这个对比不是论文实测，而是强调 $G=X\cdot A(X)$ 的优化含义。

**4. 若 TPOT 收紧到 10 ms。** 重新算 $B_{\max}$：

$$
B_{\max}=\frac{0.010\times3.36\times10^{12}\times8-140\times10^{9}}{2304\times327{,}680}
\approx \frac{1.288\times10^{11}}{7.556\times10^{8}}\approx 170.
$$

每实例 SLO 容量 $170/0.010=17{,}000$ token/s；总需求 20,480 → 至少 2 个实例（$2\times17{,}000=34{,}000$，利用率 60%）。**TPOT 从 25 ms 收紧到 10 ms，decode 池需求从 0.73 个实例升到 1.2 个，取整后从 1–2 个变为 2 个**；可见 SLO 的毫秒级变化会通过 $B_{\max}$ 改变池规模，这是容量规划必须按分位数而非均值做的重要原因。

**5. 若前缀缓存命中 90%。** 平均 prefill 计算只剩 205 token，$t_{\mathrm{pre}}$ 从 179 ms 降到约 18 ms；此时 1.7 ms 的 KV 传输仍小，但若只用单 400G 端口（13.4 ms），传输占 TTFT 的比例升到约 40%，且在 prefill 池变轻后，decode 池可能不再是瓶颈。这时值得把 KV 传输与 prefill 分块重叠（见下）、把缓存放到 decode 侧或做路由感知的缓存放置，否则“分离省下的 prefill 时间”会被传输吃掉。

## 变体、对比与权衡

| 维度 | 共置（colocated） | 完全分离（PD disaggregation） | PD-Mux（GreenContext 时分/空分复用） |
| --- | --- | --- | --- |
| 资源池 | 同一实例/同一组 GPU 混跑两阶段 | 预填充池与解码池独立 GPU | 同一 GPU 上两个进程按 SM 配额并存 |
| KV 传输 | 显存内，无需网络 | 经 RDMA/IB 或缓存层；长上下文可达 GB 级 | 同一 GPU 显存内共享或本地拷贝，无跨节点传输 |
| 隔离性 | 差：长 prefill 会拉长 decode TBT | 强：两池互相不抢占 | 中：SM 隔离但共享 HBM 带宽与容量 |
| 并行度/批策略 | 一套 TP 度与调度参数迁就两阶段 | 两阶段各自选择 TP、批量与调度 | 两阶段可分别配置，但 SM 配额需动态调整 |
| 粒度与利用率 | 低流量时利用率高 | 低流量时两池各有最小实例，易闲置 | 低到中流量时利用率较好；高流量可动态加 SM |
| 复杂度 | 最低 | 高：两池调度、传输、路由、故障处理 | 中高：依赖 GreenContext/SM 分区与引擎支持 |
| 适用场景 | 低流量、短提示、SLO 宽松 | 中高流量、长提示或长输出、TTFT 与 TPOT 需分离优化 | 负载波动大、KV 传输昂贵或池粒度浪费明显 |

SGLang 的 PD-Mux（[PD-Multiplexing](source:sglang-pdmux-blog)，官方博客，2025）用 CUDA GreenContext 在单个 GPU 上划分 SM 资源，让 prefill 与 decode 作为独立执行上下文并存，并按负载动态调整两者的 SM 份额；与完全分离相比，它避免了跨节点 KV 传输和“两池最小实例”的粒度浪费，代价是两阶段仍共享 HBM 带宽与容量，在两者都接近饱和时不如完全分离的隔离性好。是否选择 PD-Mux 取决于传输成本、HBM 带宽竞争与流量形态，不能一概而论。

**主流引擎的 PD 实现形态**（文档均为 2025 年版本，接口与支持范围随版本变化）：

| 引擎 | 分离方式 | KV 传输与连接器 | 备注 |
| --- | --- | --- | --- |
| vLLM | 分别启动 prefill 与 decode 实例，前置代理转发（[vLLM 分离文档](source:vllm-disagg-doc)，官方文档，2025） | `kv_connector` 机制，可接 NIXL、LMCache 等连接器（具体支持以文档版本为准） | 文档标注为 experimental；需显式配置两实例与 KV 传输 |
| SGLang | 预填充/解码服务角色与 disaggregation 模式（[SGLang PD 文档](source:sglang-pd-doc)，官方文档，2025） | 传输后端可切换（如 Mooncake、NIXL 等，随版本） | 与 SGLang 路由器配合做 PD 感知调度 |
| TensorRT-LLM | disaggregated serving + orchestrator 编排（[TensorRT-LLM 分离文档](source:trtllm-disagg-doc)，官方文档，2025） | KV 传输连接器（NIXL、Mooncake 等，具体版本为准） | 与 NVIDIA 栈内运行时和调度器集成 |

三者都把“KV 从哪里来、到哪里去、用什么协议、谁负责路由与失败重试”做成单独一层；这也说明 PD 分离不是一个开关，而是引擎、传输库与路由层的协同（路由细节见 [路由、弹性与多实例调度](unit:sys.inf.distributed.routing)）。

## 常见误区、反例与失效条件

1. **误区：PD 分离一定比共置好。** 低流量（例如每秒几条请求）时，两池的最小实例粒度（通常每个实例至少 1–8 卡）造成严重闲置；短提示、短输出场景 prefill 很短，共置的干扰本来就小，分离还要额外传 KV；如果集群网络只有 50 GB/s 级单端口，长上下文 KV 传输时间会抵消收益。PD-Mux 与共置在低中流量下往往更划算。正确做法是用 goodput 与总成本（GPU 数、传输、复杂度）比较，而不是默认分离。

2. **误区：把总吞吐当优化目标。** 设配置 A 吞吐 44 req/s、60% 满足 SLO，配置 B 吞吐 38 req/s、95% 满足 SLO；则 goodput 分别是 26.4 与 36.1 req/s，B 更好。只看吞吐会选 A，用户体验与 SLO 合约却更差。DistServe 之所以以 goodput 为定义，就是要避免这个陷阱；报告吞吐时必须同时给 SLO 达标率、长度分布与分位数。

3. **误区：分离后两池可以独立按平均负载规划，不需要协调。** 两池由同一条请求流耦合：prefill 的突发会抬高 decode 的 KV 到达；decode 拥堵会反压 prefill 输出；KV 传输或缓存命中率变化会改变两边的有效负载。若 prefill 池按平均算、decode 池按峰值算但两者没有共享的准入与路由，瓶颈会在一侧排队而另一侧空闲。按 [PD 分离解析配置](source:provisioning-disagg-2026)（预印本，2026）一类模型，应联合优化两池 GPU 配比与 SLO 达成，而不是分别独立估算后相加。

4. **误区：KV 传输时间可以忽略，因为它只是“拷贝”。** 2048 token 的 70B GQA KV 是 640 MiB；单 400G 端口 50 GB/s 需 13.4 ms，若 prefill 因前缀命中降到 20 ms，传输就是 TTFT 的主要部分。到了 128K 上下文，KV 约为 $128{,}000\times327{,}680\ \mathrm{B}\approx40$ GiB，即使 400 GB/s 也要约 0.1 s；网络争用、多对多传输与连接建立还会增加延迟。传输必须与 prefill 分块、缓存层或流水重叠，或者通过路由把请求发到已有 KV 的位置。

5. **误区：分离后 prefill 与 decode 的 TP 度可以随意取，越大越好。** 两池各自的最优 TP 仍受 TPOT/TTFT、NVLink 域与显存约束：prefill TP 太大时每层 AllReduce 相对权重、矩阵变小，且跨机后带宽骤降；decode TP 太大同样受 AllReduce 延迟与 KV 头数限制。分离只是让两池可以选不同的 TP 度，不是取消 TP 本身的物理约束（推导见 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp)）。

6. **误区：只要两池都有空余显存，decode 就能接更多请求。** decode 的批大小同时受 TPOT（带宽）与显存约束：由 $B_{\max}$ 公式，TPOT 收紧或上下文变长会使可驻留批急剧下降；把 SLO 从 25 ms 收到 10 ms 时，本例单实例可驻留批从约 704 降到 170。规划 decode 池必须用 $B_{\max}=\min(B_{\text{带宽}},B_{\text{显存}})$ 与目标分位数，而不是“显存放得下多少就开多少”。

7. **误区：chunked prefill 能完全消除共置干扰，所以不需要 PD 分离。** Chunked prefill 把长 prefill 切成块并在 decode 步之间穿插，能显著降低 TBT 尖峰，但每步的 token 预算仍要在 prefill 与 decode 之间分配；在 prefill 占比高或 SLO 很紧时，它只能减少干扰，不能像独立池那样分别按 TTFT/TPOT 扩缩，也无法让两阶段使用不同 TP 度。两者是互补而非替代关系。

## 2024 年后的前沿与开放问题

- **以 goodput 为目标的 PD 分离**：DistServe（[DistServe](source:distserve)，同行评议，OSDI 2024）系统化地提出 prefill/decode 分离、按 goodput 优化放置与并行，并在论文设置下报告相对共置的显著收益；Splitwise（[Splitwise](source:splitwise-2023)，预印本，2023）同期提出 phase splitting 与异构资源池，强调按阶段选择硬件与 KV 传输。两者把“把两阶段分开”从工程技巧变成可建模的调度问题；但最佳配置强依赖模型、GPU、长度分布与 SLO。
- **生产引擎与连接器标准化**：vLLM、SGLang、TensorRT-LLM 在 2025 年的文档中都把 PD 分离列为正式或实验特性，并抽象出 KV connector 与传输后端（NIXL、Mooncake 等）（[vLLM 分离文档](source:vllm-disagg-doc)、[SGLang PD 文档](source:sglang-pd-doc)、[TensorRT-LLM 分离文档](source:trtllm-disagg-doc)，均为官方文档，2025）。趋势是把“KV 搬运”做成可插拔层，与路由、缓存池及引擎解耦。
- **分离与复用的折中**：PD-Mux（[PD-Multiplexing](source:sglang-pdmux-blog)，官方博客，2025）用 GreenContext 在同一 GPU 上做 SM 分区与动态调整，试图避免完全分离的传输与粒度浪费；它代表了 2025 年后“不要非此即彼”的方向。它与 CXL/机柜级 NVLink 域、KV 池化（见 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)）一起，正在改变“传输一定跨节点”的成本假设。
- **解析模型与真实负载**：2026 年的 [PD 分离解析配置](source:provisioning-disagg-2026)（预印本）尝试用解析模型求最优 GPU 配比；[BurstGPT](source:burstgpt-2024)（预印本，2024）提供真实负载 trace，说明到达突发、长度分布与多轮/工具调用会显著影响 PD 两池的联合规划。公开结果多来自特定 trace 与模型，仍缺少跨厂商、跨硬件的统一基准。

开放问题：在流量与长度分布快速变化时，如何在线调整 prefill:decode 比与 TP 度，同时避免两池反复扩缩抖动？PD-Mux 的 SM 配额应按请求长度、SLO 还是队列长度动态分配？KV 传输与缓存命中如何联合调度，使“命中带来的 TTFT 降低”不被“必须从远端取 KV”抵消？长上下文与多模态（encoder–prefill–decode）场景下，PD 的两阶段模型是否应扩展为多阶段流水（见 [多模态与扩散推理服务](topic:sys.inf.multimodal)）？这些问题需要真实生产 trace 与可复现实验，不能仅凭单篇预印本或厂商博客下结论。

## 自测与面试追问

以下 5 题由概念到设计递进，用于自测，不是企业真题。

**1. 概念：为什么 prefill 与 decode 的 TP 度偏好可能不同？** Prefill 是计算密集、可凑大批，TP 通信被大矩阵掩盖，偏好中等 TP 以保持矩阵规模并减少通信；decode 每步只读权重与 KV、通信延迟直接进入 TPOT，且 KV 需要按头分片来容纳长上下文与高并发，通常需要较大 TP（但不跨 NVLink 域）。共置时只能用一套 TP 度，分离把两个决策解耦。

**2. 计算：70B BF16、$\bar L_{\mathrm{in}}=2048$、每 GPU 有效算力 400 TFLOP/s、TP=4，单请求 prefill 时间与单实例容量是多少？要 40 req/s、留 30% 余量需多少卡？** $F=2\times70\times10^9\times2048=2.867\times10^{14}$ FLOP；$t=2.867\times10^{14}/(4\times400\times10^{12})=0.179$ s；$C_p=5.59$ req/s；$40/5.59=7.16$ 个实例，除以 0.7 得 10.2 → 取 10 个 TP=4 实例 = 40 卡。

**3. 计算：70B GQA（$K_{\mathrm{tok}}=320$ KiB）、TP=8、BW_eff=3.36 TB/s、TPOT SLO 25 ms、$n_{\mathrm{avg}}=2304$，求 $B_{\max}$ 与每实例 SLO 容量。** $B_{\max}=(0.025\times3.36\times10^{12}\times8-140\times10^9)/(2304\times327{,}680)\approx5.32\times10^{11}/7.556\times10^{8}\approx704$；容量 $=704/0.025=28{,}160$ token/s。若 TPOT 收紧到 10 ms，则 $B_{\max}\approx(2.688\times10^{11}-1.4\times10^{11})/7.556\times10^{8}\approx170$，容量约 17,000 token/s。

**4. 计算与对比：配置 A 吞吐 44 req/s、60% 达标；配置 B 吞吐 38 req/s、95% 达标。goodput 各是多少？应该选哪个？** $G_A=44\times0.6=26.4$，$G_B=38\times0.95=36.1$ req/s；按 goodput 选 B。吞吐只数完成量，goodput 才对应 SLO 下的有效服务量。

**5. 设计：一家公司有 56 张 H200，现有共置服务在长提示流量下 P90 TPOT 经常超标，但总吞吐不低。你会怎么诊断与改造？** 先测 TTFT/TPOT 分位数、到达与长度分布、prefill 占比与共置干扰（长 prefill 期间的 TBT 尖峰）；用 $F_{\mathrm{pre}}$ 与 $B_{\max}$ 估算 prefill 与 decode 的 GPU 需求与配比；若长提示占比高且 SLO 紧，尝试 PD 分离（prefill 池偏算力与 TTFT、decode 池偏带宽与 TPOT），配置 KV connector 与传输带宽，检查 $t_{\mathrm{xfer}}$ 是否被 prefill 重叠或缓存吸收；若流量低或传输昂贵，评估 PD-Mux；同时分离后需要 per-pool 扩缩、路由感知与缓存一致性；最后以 goodput、P90/P99 与成本验证，而不是只看总吞吐。

## 参考资料

- [DistServe](source:distserve)：同行评议（OSDI 2024）；PD 分离、goodput 定义与放置/并行优化。
- [Splitwise](source:splitwise-2023)：预印本（2023）；phase splitting、异构资源池与 KV 传输的早期系统工作。
- [SGLang PD 文档](source:sglang-pd-doc)：官方文档（2025）；SGLang 的 prefill/decode 服务角色、传输后端与配置。
- [vLLM 分离文档](source:vllm-disagg-doc)：官方文档（2025）；vLLM disaggregated prefill 的实例与 KV connector 配置（实验特性）。
- [TensorRT-LLM 分离文档](source:trtllm-disagg-doc)：官方文档（2025）；TensorRT-LLM disaggregated serving 与 orchestrator。
- [PD-Multiplexing](source:sglang-pdmux-blog)：官方博客（2025）；GreenContext 下同卡 PD 复用与动态 SM 配额。
- [PD 分离解析配置](source:provisioning-disagg-2026)：预印本（2026）；PD 分离的解析建模与 GPU 配比。
- [BurstGPT](source:burstgpt-2024)：预印本（2024）；真实 LLM 负载 trace，用于校准到达与长度分布。
- [H200 产品页](source:h200-page)：官方文档（2026）；141 GB HBM3e 与 4.8 TB/s，算例口径。

## 覆盖检查与边界

本单元覆盖了知识数据中的四条要点：① prefill 池按算力与 TTFT SLO 扩缩、decode 池按带宽与 TPOT SLO 扩缩（给出 $C_p$、$B_{\max}$、$t_{\mathrm{step}}$ 公式与 70B 手算）；② 分离后两阶段可选择不同 TP 度与批策略、避免相互抢占（资源画像、共置干扰与独立配置）；③ KV cache 需从 prefill 传到 decode，可经 RDMA 或缓存层（$V_{\mathrm{KV}}$、$t_{\mathrm{xfer}}$、分块重叠与缓存命中分析）；④ DistServe 以 goodput 衡量满足 SLO 的最大请求率并优于只看吞吐（goodput 定义、$G=X\cdot A(X)$、示意对照）；并补充了 Splitwise、vLLM/SGLang/TensorRT-LLM 文档、PD-Mux 与解析配置来源。边界：KV 传输协议、缓存池分层与一致性归 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)；两池的路由、弹性扩缩与多实例调度归 [路由、弹性与多实例调度](unit:sys.inf.distributed.routing)；连续批处理、chunked prefill 与抢占属于 [连续批处理与内存管理](topic:sys.inf.batching)；TTFT/TPOT/SLO 的统计口径与排队论属于 [服务指标、调度与容量](topic:sys.inf.serving)；TP/PP/EP 本身的通信代价属于 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp)；长上下文下的序列并行与分块流水属于 [长上下文并行与分块流水](unit:sys.inf.distributed.context)。本单元不展开具体引擎的代号、版本接口细节与调度器实现。
