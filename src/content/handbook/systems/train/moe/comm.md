---
uid: sys.train.moe.comm
kind: unit
title: "专家并行与 All-to-All 通信"
description: "从 dispatch/combine 两次 all-to-all 的字节量与延迟模型出发，讲清两级 NVLink/IB 路由、DeepEP 的高低延迟内核、容量因子放大与 DualPipe 重叠，并给出定位拥塞的指标。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

稠密 Transformer 每个 token 都过同一份 FFN，计算量固定；混合专家（MoE）把 FFN 换成 $E$ 个专家，每 token 只激活 $k$ 个，权重总量按专家数扩张而计算按激活参数走。专家并行（EP）把专家分片到不同 rank 后，本 rank 的 token 必须先去它选中的专家所在 GPU“办事”，再把结果送回来。于是每个 MoE 层在 expert GEMM 前后各有一次 all-to-all：**dispatch** 把 token 隐藏状态送到专家所在 rank，**combine** 把专家输出送回原 token 并按门控权重加权求和。与 AllReduce 每位对端交换固定字节数不同，all-to-all 每对 rank 的字节数由路由结果决定，且位于每层关键路径。

DeepSeek-V3 技术报告指出跨节点 EP 的计算通信比约为 $1:1$，因此专门设计了 DualPipe 与跨节点 all-to-all 内核隐藏通信；Expert Coupling 预印本（2026）报告，在每节点 8 张 MI300X、EP32 下 all-to-all 可占训练步时间的 45%（top-2）到 60%（top-6）。这些数字依赖硬件与配置，但说明不弄清字节来源、拓扑路径与重叠条件，就无法解释 MoE 训练的算力效率。

学完本单元，你应能：① 从 $T$、$k$、$d$、$b$、容量因子与去重推导 dispatch/combine 字节，区分有效字节、槽位与 padding 流量；② 画出两级 NVLink/IB 路径并解释节点受限路由；③ 说明 DeepEP 的 buffer、高低延迟模式与重叠条件；④ 用 DualPipe 气泡公式比较 1F1B、ZB1P 与 DualPipe；⑤ 用 NCCL 日志、nccl-tests、Nsight 与计数器定位拥塞与负载不均。

## 先修与直觉

先读 [并行策略](topic:sys.train.parallel) 中的 [专家并行（EP）](unit:sys.train.parallel.ep)、[集合通信与重叠](topic:sys.train.communication) 中的 [AllReduce、AllGather 与 ReduceScatter](unit:sys.train.communication.collectives)，以及 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)、[InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma) 的带宽口径；路由定义见 [混合专家模型（MoE）](topic:core.arch.moe) 的 [稀疏路由与门控](unit:core.arch.moe.routing)，此处不重复。

直觉上把 MoE 层想成分店办事大厅：token 带着 $d$ 维材料找窗口，dispatch 去程、combine 回程；每对 rank 交换不同大小的分片，路由偏斜直接变成链路与窗口排队；这与 AllReduce 每位对端交换等量数据不同。边界有三：同 token 的 $k$ 个专家若在同一节点，跨机 IB 只需一份、节点内经 NVLink 转发、combine 也先在节点内累加，“每 token $k$ 份”只是上界；实现会把 token 按目标专家/rank 连续重排并对齐成块，padding 与 buffer 预留使“分配字节”大于“有效字节”；反向还要再走通信，前向 dispatch/combine 各一次，反向对激活与权重梯度各再走一次，训练每层约四次 all-to-all，重算时更多。

## 定义、符号与假设

| 符号 | 含义 | 口径 |
| --- | --- | --- |
| $EP$、$T$、$N$ | 专家并行度、单层单次前向 token 总数、每 rank 平均 token 数 $N=T/EP$ | GPU 数、token、token |
| $E$、$k$ | 路由专家数（不含共享专家）、每 token 激活专家数 | top-$k$ |
| $d$、$d_{\mathrm{ff}}$、$b$ | 隐藏维度、专家中间维度、每元素字节数 | BF16 的 $b=2$，FP8 的 $b=1$ |
| $C$、$M$ | 容量因子、节点受限路由最大目标节点数 | $C\ge1$；DeepSeek-V3 取 $M=4$ |

**定义（dispatch/combine）**：设 token $t$ 的隐藏状态为 $x_t\in\mathbb{R}^{d}$，路由给出专家集合 $\mathcal{E}_t$（$|\mathcal{E}_t|=k$）与门控权重 $w_{t,e}$。dispatch 把 $x_t$ 副本送到 $\mathcal{E}_t$ 中每个专家所在 rank；各专家算 $y_{t,e}=f_e(x_t)$；combine 送回原 rank 并输出

$$
z_t=\sum_{e\in\mathcal{E}_t} w_{t,e}\,y_{t,e}.
$$

**定义（容量槽位与节点受限路由）**：每专家接收槽位数 $c=\left\lceil \frac{Tk}{E}C\right\rceil$，总槽位 $Ec\approx TkC$；top-1 路由把 $Tk$ 换成 $T$。节点受限路由让每 token 最多选 $M$ 个节点：对每节点取该节点专家亲和度最高的 $k/M$ 个分数求和作为节点分数，取前 $M$ 个节点，再在其中选 top-$k$。DeepSeek-V3 把 256 个路由专家放在 64 张 GPU、8 个节点上（每 GPU 4 个），每 token 最多去 4 个节点；其节点内 NVLink 约 160 GB/s、机间 IB 约 50 GB/s，比值约 3.2，因此平均每节点承接约 3.2 个专家而通信代价不变。

**假设**：字节公式是近似下界，假设路由均匀、各 rank 接收量相同，忽略元数据、对齐与协议头。算力示例取 H100/H800 级 BF16 稠密峰值 989 TFLOPS、FP8 稠密 1979 TFLOPS（厂商标称，口径见 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)），带宽取 DeepSeek-V3 报告的 160 GB/s NVLink、50 GB/s IB。无特别说明时流量与时间按**单次前向**计；训练时通信约再乘 2、专家计算约再乘 3。

## 通信量推导：两次 all-to-all 搬了多少字节

**单 token 上界与全组字节。** token 隐藏状态含 $d$ 个元素、每元素 $b$ 字节，被 $k$ 个不同 rank 的专家激活时 dispatch 发 $k$ 份、combine 收 $k$ 份，故

$$
V_{\text{token}} = 2kdb,\qquad
V_{\text{layer}} = 2Tkdb = 2\,(EP\cdot N)\,k\,d\,b .
$$

单 rank 发出 $Nkdb$，均衡时收到的期望也是 $Nkdb$（全局 $EP\cdot Nk$ 份均匀落到 $EP$ 个 rank），两方向合计约 $2Nkdb$。路由偏斜时热点 rank 接收量远高于均值，最慢 rank 决定整层时间。

**去重、本地命中与节点受限。** 设 $U_{\mathrm{rank}}(t)$ 为 token $t$ 所选专家分布的不同目标 rank 数，$U_{\mathrm{node}}(t)$ 为不同目标节点数，则

$$
V_{\text{token}}^{\text{net}} \approx 2\,d\,b\,\mathbb{E}\!\left[U_{\mathrm{rank}}(t)\right],\qquad
V_{\text{token}}^{\text{IB}} \approx 2\,d\,b\,\mathbb{E}\!\left[U_{\mathrm{node}}(t)\right],
$$

其中 $U_{\mathrm{rank}}\le\min(k,EP-1)$，$U_{\mathrm{node}}\le\min(k,M)$。同节点多个专家共享一份跨机流量，节点内由 NVLink 分发；combine 先在节点内累加同一 token 的部分和再经 IB 回传；专家恰在源 rank/节点时不过网。节点受限路由不是“少选专家”，而是把 $k$ 个专家的网络目的地压到不超过 $M$ 个节点；节点内带宽越高，每节点可承接专家越多，IB 流量越小。

**容量因子的两种放大。** $C$ 不改变成功路由的指派数，但放大两类资源：槽位与缓冲按 $c\approx(Tk/E)C$ 预留，总槽位约 $TkC$，计算、激活显存与工作区按 $C$ 放大，流量上界为 $2TkCdb$；padding 是否过网取决于实现——接收端本地补零时网络仍约 $2Tkdb$，把 padding 行放进发送缓冲统一 all-to-all 时多搬 $(C-1)$ 比例的零行。看到“吞吐随 $C$ 下降”必须分清是 GEMM 槽位变多还是网络多搬了零。若采用 token dropping（超过 $c$ 的指派被丢），成功指派数 $\sum_e\min(L_e,c)$ 小于 $Tk$，通信下降但来自丢弃 token，会引入选择偏差与有效 token 损失，详见 [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)。

**算术强度。** 单 token 单层专家前向计算（SwiGLU 三个矩阵，乘加按 2 FLOPs）为 $F_{\text{expert}}=6\,d\,d_{\mathrm{ff}}\,k$，前向网络字节为 $2kdb$，于是

$$
I = \frac{6\,d\,d_{\mathrm{ff}}\,k}{2kdb} = \frac{3\,d_{\mathrm{ff}}}{b}\ \text{FLOP/Byte},
$$

与 $k$、$d$ 无关。取 $d_{\mathrm{ff}}=2048$：BF16 时 $I=3072$，FP8 时 $I=6144$。与拐点 $P_{\text{peak}}/B$ 比较：BF16 下 IB 拐点 $989/50\approx19\,780$、NVLink 拐点 $989/160\approx6\,181$；FP8 下分别为 $39\,580$、$12\,369$。两种精度下 $I$ 都低于拐点（IB 缺口约 6.4 倍、NVLink 约 2 倍）；精度减半时算力峰值与字节同时变化，比值几乎不变。该结论依赖“全部副本过网、无去重、无本地命中、只比较专家 GEMM”的强假设；由此可知要接近算力上限必须依靠本地命中、节点去重、更大的 $d_{\mathrm{ff}}$ 与通信-计算重叠。

**延迟项。** 带宽之外还要加来回时间：$T_{\text{comm}} \approx V_{\text{ib}}/B_{\mathrm{ib}}+V_{\text{nv}}/B_{\mathrm{nv}}+2\alpha$，$\alpha$ 是小消息/同步延迟（RDMA 量级数微秒到数十微秒），再取所有 rank 最大值。每 rank 发送量只有几十到几百 KiB 时带宽项仅数微秒，$\alpha$ 与协议开销占主导；这正是 decode 需要低延迟内核、CUDA Graph 与小消息协议的原因，也是“带宽利用率低”不等于实现有问题的原因。

## 两级路由：NVLink 域与 InfiniBand

典型 8 卡节点内 GPU 通过 NVLink/NVSwitch 组成高带宽域，节点间通过 IB 或 RoCE 连接；每张 GPU/网卡通常接在一条 rail 上。两级路由把通信拆成“先按节点聚合跨机、再在节点内按 GPU 分发”：跨机段源节点把每个 token 发往目标节点，每目标节点只收一份（同 token 的多个专家同节点时只占一份 IB）；节点内段由接收 GPU 经 NVLink 转发到持有专家的 GPU；combine 反向先在节点内汇总累加部分和，再经 IB 回源节点并按 top-$k$ 权重求和。

DeepSeek-V3 报告的实现可作为参考：每 token 最多去 4 个节点；内核用 warp specialization 把 20 个 SM 分成 10 个通信通道——dispatch 处理 IB 发送、IB 到 NVLink 转发、NVLink 接收，combine 处理 NVLink 发送、NVLink 到 IB 转发与累加、IB 接收与累加，warp 数随负载动态调整。报告称 20 个 SM 足以同时打满 IB 与 NVLink，dispatch/combine 与计算流重叠，并用定制 PTX 与自动调优 chunk 大小降低对 L2 与其余 SM 的干扰。这是 H800 集群上的工程结果，换硬件需重估 SM 预算。代价是中间 GPU 落 buffer 再转发的延迟与显存、路由表与物理专家映射的一致性；两段不能重叠时会串行成两倍延迟。另一个失效模式是节点选择偏斜：节点受限路由只限制节点数 $M$，不保证各节点 token 数均衡，某节点承接大量热点专家流量时其入站 IB 与 NVLink 转发都会成为长尾。

## DeepEP：buffer、低延迟/高吞吐内核与重叠

**buffer 与接口。** DeepEP（DeepSeek-AI，2025 开源仓库，未同行评议）提供高吞吐与低延迟 EP all-to-all 内核，覆盖 dispatch/combine、FP8 dispatch 与冗余专家的 NVLink 权重/梯度交换；v2.x 把两类接口统一到 `EPBuffer` 并加入 grouped GEMM 布局、NCCL Gin 后端等能力，项目特性随版本演进。每个 EP 组共享对称分配的通信 buffer，关键参数有每 rank 最大 token 数 `num_max_tokens_per_rank`、专家对齐粒度 `expert_alignment`、SM 数 `num_sms`；所有 rank 必须对最大容量达成一致。dispatch 输出按目标专家分组并对齐的“展开布局” token、专家计数与路由句柄，可直接喂给 grouped GEMM（DeepGEMM 的 contiguous 布局用 `get_mk_alignment_for_contiguous_layout()`，与 DeepEP 的 `expert_alignment` 匹配，见 [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels)）；combine 按路由句柄聚合加权并还原顺序。FP8 dispatch 把激活与 scale 一起发送，combine 等关键路径仍保持 BF16。

| 维度 | 高吞吐模式 | 低延迟模式 |
| --- | --- | --- |
| 优化目标 | 大 batch 的总带宽与吞吐 | 小 batch 的单次端到端延迟 |
| 典型阶段 | 训练前向/反向、预填充 | 解码、小 token 数推理 |
| 传输路径 | NVLink 节点内 + RDMA 跨机转发 | 以 RDMA 直连为主、减少转发层级（当前版本保留 direct/hybrid 模式，以仓库为准） |
| buffer | 按最大 token 数预留，较大 | 小容量、固定形状，便于复用与 CUDA Graph |
| 同步与形状 | 常需 CPU 侧同步以获得精确计数 | 倾向 GPU 侧接收计数与异步执行 |
| 风险 | buffer 显存；容量猜小导致重排/丢弃 | 带宽利用率低、延迟主导、吞吐不足 |

**重叠、SM 预算与 DualPipe。** dispatch/combine 是 GPU kernel，需要占用 SM（仓库明确说明需要 SM，不支持零 SM 的纯 RDMA EP）；训练时可用 `previous_event` 等待前序工作，让通信与 attention/MLP 并发，代价是 SM、L2 与带宽争用。DeepSeek-V3 用 20 个 SM 做通信（10 个通道），其余做计算；2026 年 Olmo-core 预印本提醒重叠不总是净赚，某些配置下被重叠计算 kernel 的降速可能超过隐藏的通信时间，NCCL 官方说明见 [NCCL 用户指南](source:nccl-docs)。面对 $1:1$ 的计算通信比，DeepSeek-V3 的 DualPipe 把每个 chunk 拆成 attention、all-to-all dispatch、MLP、all-to-all combine；反向 chunk 再把 attention 与 MLP 各拆成“对输入的梯度”和“对权重的梯度”（类似 ZeroBubble）；然后重排一对前向/反向 chunk 的各段并调整通信/计算 SM 比例，使 all-to-all 与 PP 通信被计算覆盖。调度从流水线两端同时送入微批（双向），要求 PP 与微批数为偶数；报告称气泡与激活显存不随微批数增长。对比为（$F$ 前向 chunk 时间，$B$ 完整反向，$W$ 对权重反向，$F\&B$ 为一对重叠的前向/反向 chunk）：

| 方法 | 气泡 | 每设备参数 | 每设备激活 |
| --- | --- | --- | --- |
| 1F1B | $(PP-1)(F+B)$ | $1\times$ | $PP$ |
| ZB1P | $(PP-1)(F+B-2W)$ | $1\times$ | $PP$ |
| DualPipe | $\left(\frac{PP}{2}-1\right)(F\&B+B-3W)$ | $2\times$ | $PP+1$ |

代价是每设备参数 $2\times$、激活 $PP+1$（仓库的 DualPipeV 为 $PP/2$）。重叠不是免费的：只有被隐藏的通信时间大于额外参数/激活副本与 SM 预算的代价时，整体步时间才下降。

## 算法流程与伪代码

以下为一次前向的 EP dispatch/combine 流程，忽略反向、共享专家与内核细节；复杂度按单 rank 计。

```text
输入: X[N × d], topk_idx[N × k], topk_w[N × k], E, EP,
      节点映射, 容量因子 C, 对齐粒度 a
1  flat_idx ← reshape(topk_idx, [N·k])
2  统计每个目标专家/rank/节点的 token 数: counts
3  all_to_all 交换 counts (元数据, O(EP) 整数)
4  每专家槽位 c ← ceil(T·k/E · C); 超过 c 的指派记为丢弃
5  按 (目标节点, 目标 rank, 专家) 前缀和与重排本地 token
6  send_buf ← 打包 token 与元数据 (含 padding 到 a 的行)
7  for 每个目标节点 n:
8      若本 token 在 n 上有 ≥1 个专家: 经 IB 发送一份到 n 的接收 GPU
9      n 的接收 GPU 经 NVLink 转发到目标 GPU 的专家桶
10 各专家执行 grouped GEMM; 输出按专家连续存放
11 combine: 节点内先累加同一 token 部分和, 再经 IB 回传
12 源 rank 按 topk_w 加权求和, 还原 token 顺序
输出: Z[N × d]  (反向时 dispatch/combine 梯度路径各再走一次)
复杂度: 路由/计数 O(N·k + E); 重排 O(N·k); 搬运 O(N·k·d·b) 字节/方向;
        槽位与 GEMM 行数按 T·k·C 预留
```

第 3 行不可省：接收方必须先知道每个对端发多少才能分配 buffer 与偏移；第 5–6 行是 permutation，与网络发送融合时可省掉单独的全局重排；第 10–11 行要求 combine 顺序与路由句柄一致。`num_max_tokens_per_rank` 必须覆盖最坏 batch 与容量，动态形状变化大时 buffer 复用与 CUDA Graph 捕获会受限。

## 手算示例：字节、延迟与 DualPipe 气泡

**算例 A：字节与通信-计算比。** 取 $d=4096$、$d_{\mathrm{ff}}=1024$、$k=2$、BF16、$EP=8$、每 rank $N=1024$ token（全组 $T=8192$），假设均匀路由、无本地命中、无去重。

1. 单 token 前向 dispatch+combine：$2\times2\times4096\times2=32\,768$ B $=32$ KiB。
2. 每 rank 每方向：$1024\times2\times4096\times2=16\,777\,216$ B $=16$ MiB；两方向 $32$ MiB；全组每层 dispatch $128$ MiB、两方向 $256$ MiB（与 $2Tkdb$ 一致）。
3. 全走 IB（50 GB/s）：$32\times2^{20}/(50\times10^{9})\approx0.671$ ms；全在 NVLink（160 GB/s）约 $0.210$ ms。实际因去重/本地命中更低。
4. 专家前向计算：$6\times4096\times1024\times2\times1024=51.54$ GFLOP；按 989 TFLOPS 需 $0.0521$ ms。通信/计算比约 $12.9$（IB）或 $4.0$（NVLink）；若两个专家同节点使 IB 只走 1 份、或部分专家本地命中，字节相应下降。
5. 训练口径：通信约再乘 2、专家计算约再乘 3，通信/计算比约变为前向的 $2/3$；仍是通信密集型。

**算例 B：小 batch 的延迟主导。** 同上但 $N=8$：每 rank 每方向 $=8\times2\times4096\times2=131\,072$ B $=128$ KiB，50 GB/s 下仅 $2.62$ μs；若 $\alpha\approx10$ μs、两轮则延迟约 $20$ μs，远大于带宽项与计算项（$8/1024\times52.1\approx0.41$ μs），decode 需要低延迟内核与 CUDA Graph。

**算例 C：容量因子与流量。** $T=8192$、$k=2$、$E=64$、$C=1.25$：$\mu=Tk/E=256$，$c=\lceil256\times1.25\rceil=320$，总槽位 $20\,480$，比有效指派 $16\,384$ 多 $25\%$。若零 padding 行也随 dispatch 发送，每层 dispatch 由 $128$ MiB 增到 $160$ MiB、两方向由 $256$ 增到 $320$ MiB；若接收端本地补零，网络仍是 $256$ MiB 但 GEMM/激活按 $1.25\times$ 计。热点专家若收到 $L_e=768$ 个指派，容量 320 只能处理 320 个，丢弃比例 $1-320/768=58.3\%$。

**算例 D：DualPipe 气泡。** 取 $PP=16$，归一化 $F=B=1$、$W=0.5$、$F\&B=1$（理想重叠）：1F1B 气泡 $(16-1)\times2=30$；ZB1P 为 $(16-1)\times1=15$；DualPipe 为 $(16/2-1)\times(1+1-1.5)=3.5$。相对 1F1B 减少 $88.3\%$，相对 ZB1P 减少 $76.7\%$；若重叠不完美（$F\&B=1.2$），DualPipe 为 $7\times0.7=4.9$，仍远低于 1F1B。代价是参数 $2\times$、激活 $16\to17$（约 $+6.25\%$），且要求 $PP$ 与微批数为偶数。此例只算报告的“气泡项”，未计激活绝对大小、SM 占用与负载不均。

## 变体、比较与权衡

AllReduce、AllGather、ReduceScatter 的字节量固定、与内容无关（如 ring AllReduce 每方向约 $\frac{2(N-1)}{N}V$，$N$ 个 rank、张量 $V$ 字节）；All-to-All 每对 rank 的字节数可不等，取决于路由与专家分布，且小消息多、对拓扑与放置敏感，不能把 MoE 流量当“常数倍模型字节”。All-to-all 的拓扑敏感性来自：每对端消息大小不同，最慢链路决定时间；消息粒度小，协议/延迟占比高；目标节点与专家放置绑定，路由偏斜会变成链路热点。

EP all-to-all 实现对比：

| 实现/模式 | 传输路径 | 适用阶段 | 优势 | 代价与失效 |
| --- | --- | --- | --- | --- |
| 通用 NCCL alltoall | NCCL 自动选拓扑与通道 | 通用 | 成熟、兼容现有通信器 | 不融合置换与布局；小消息延迟受限 |
| DeepEP 高吞吐 | NVLink 节点内 + RDMA 跨机转发 | 训练、预填充 | 融合 dispatch/combine、FP8 dispatch、与 grouped GEMM 对齐 | buffer 较大；SM 争用；容量配置失误会 OOM |
| DeepEP 低延迟 | 以 RDMA 直连为主、减少转发 | 解码、小 token | 低延迟、利于 CUDA Graph | 吞吐低；不适合大 batch 训练 |
| 自定义融合内核 | 手工管理 NVLink/IB 与 warp 分工 | 特定集群大规模训练 | 按带宽比与拓扑裁剪 SM | 与网络/GPU/框架强绑定，工程成本高 |

选择顺序：先确认路由均衡与本地命中（偏斜时任何内核都救不了最慢 rank），再判断批量为延迟还是带宽主导，最后决定是否用自定义内核与节点受限路由。EP 度并非越大越好：总卡数固定时会挤占 DP（见 [MoE 训练配方、FP8 与吞吐](unit:sys.train.moe.training)）。

## 常见误区、反例与失效条件

1. **误区：all-to-all 字节固定，是模型大小的常数倍。** 字节取决于 $k$、$d$、$b$、成功指派数、去重与本地命中；同一模型在 batch、路由偏斜、节点受限路由改变后可差数倍；把它当“2 倍模型字节”会错估网络需求。
2. **误区：丢 token 减少通信所以系统更快。** 丢 token 降字节，但减少有效训练 token、引入选择偏差并让专家欠训练；容量因子的正确用法是控制丢弃率而非用丢弃换吞吐。DeepSeek-V3 在均衡策略下选择不丢 token。
3. **误区：NVLink 160 GB/s、IB 50 GB/s，所以 IB 可忽略。** 比值只在流量留在节点内时成立；DeepSeek-V3 的计算通信比约 $1:1$ 正说明大量指派跨机；节点受限路由不均衡节点负载或热点专家集中时，总字节不变但最慢节点时间上升。
4. **误区：重叠免费，把通信与计算 kernel 一起发就行。** 需要 SM 预算（DeepSeek-V3 用 20 个 SM）、buffer 与调度窗口，且争用 L2、NVLink/IB 与执行资源；Olmo-core 预印本（2026）报告某些配置下被重叠计算 kernel 变慢超过隐藏的通信时间。扩大 EP 也不能线性提升吞吐：每卡带宽不随 GPU 数增长，节点越多跨机比例与目标数越大，每对端消息越小；同时减少 DP 会削弱优化器状态分片。

### 如何用 NCCL、Nsight 与计数器定位拥塞和负载不均

- **先算账、看路由分布**：用 token 数、top-$k$、$d$、$b$ 与命中/去重估每 rank 应发字节，与实测 kernel 时间比；统计每专家、每 GPU、每节点接收 token 数的 max/mean、p99 与 CV。某 rank 接收数显著高于均值说明路由偏斜或专家放置；时间远大于 $V/B_{\mathrm{ib}}$ 时先查延迟、同步、拥塞或 SM 不足。
- **NCCL 与 Nsight**：`NCCL_DEBUG=INFO`、`NCCL_DEBUG_SUBSYS=COLL,INIT` 打印拓扑、算法/协议与通道；`NCCL_TOPO_DUMP_FILE`、`NCCL_GRAPH_DUMP_FILE` 导出拓扑与图；用 nccl-tests 的 `alltoall_perf` 测同规模 busBW，若基准正常而训练慢则瓶颈在路由/布局/与计算争用。检查 `NCCL_IB_HCA`、rail 映射与虚拟通道（DeepEP 文档建议用 InfiniBand Virtual Lanes 隔离 EP 流量）。Nsight Systems 量 dispatch/combine 时长、重叠比例、gap 与同步点；Nsight Compute 看通信 kernel 的 SM 占用、L2 命中与 stall，以及计算 kernel 是否因并发降速；注意 profiler 开销，短窗口采样并开关对照。
- **硬件计数器**：对比 NVLink 利用率、IB 端口收发字节、拥塞/错误计数与 GPU 时钟。IB 满而 NVLink 空闲说明问题在跨机（节点放置、$M$、rail 分布）；两者都低而步时间高说明延迟、同步、SM 预算或负载不均；个别 rank 慢时按慢卡/慢节点排查。

## 2024 年前沿与开放问题

**工业级系统报告。** [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告，arXiv 预印本，2024）公开 16 路 PP、64 路 EP（跨 8 节点）、ZeRO-1 DP 的训练系统，以及 DualPipe、跨节点自定义 all-to-all 内核、节点受限路由与 FP8 dispatch；报告称跨节点 EP 计算通信比约 $1:1$，通过重叠与 kernel 协同达到接近零的 all-to-all 暴露开销。这是 2048 张 H800、671B 总参/37B 激活模型的工程结果，不应外推为所有 MoE 配置的保证。

**开源库与 2026 预印本。** [DeepEP 仓库](source:deepep-repo)（开源项目，2025，未同行评议）把高吞吐/低延迟 dispatch/combine、FP8 dispatch、与 grouped GEMM 对齐的展开布局、冗余专家权重/梯度交换做成库；[DualPipe 仓库](source:dualpipe-repo)（开源项目，2025）提供双向流水线调度示例与 DualPipeV；[NCCL 用户指南](source:nccl-docs)（官方文档）是通用集合通信基线。[Expert Coupling](source:expert-coupling-2026)（预印本，2026）在 MI300X 上量化 all-to-all 可占训练步 45%–60%，并报告相关专家放置与 token 重排在 Megatron-LM、EP8–64、top-2/top-6 下把 all-to-all 时间降 $1.16$–$2.63\times$、端到端步时间最多改善 $1.41\times$，且不改变路由决策与专家参数；数字依赖硬件与配置，仍待独立复现。[KOSMOS](source:kosmos-2026)（预印本，2026）提出按消费者需求自调度的持久内核，在 TP+SP/EP 中动态切换通信与计算角色。开放问题：百万卡/异构网络下如何联合设计路由、放置与 all-to-all 算法；如何在不牺牲精度下压缩 dispatch 激活；如何让重叠的收益可预测；如何用暴露通信时间、有效字节与最慢 rank 等待等统一指标报告 MoE 通信效率，而非只报 busBW。

## 自测与面试追问

以下 4 题按概念、计算、设计与诊断递进，用于自测，并非企业真题。

**1. 概念：为什么 MoE 层需要两次 all-to-all？** dispatch 把 token 送到专家，专家算完后必须把输出送回原位置并加权求和，所以 combine 是独立数据流。训练反向还要把激活梯度送回专家、把专家梯度送回对应 token，因此每层前向+反向约四次；重算会增加前向通信。AllReduce 没有“内容决定目的地”的结构。

**2. 计算：$T=4096$，$E=32$，$k=2$，$d=7168$，BF16，$C=1.5$，求容量、总槽位、全组 dispatch 有效字节。** $\mu=Tk/E=256$，$c=\lceil256\times1.5\rceil=384$，总槽位 $12\,288$，有效指派 $8192$，槽位多 $50\%$。全组 dispatch $=Tkdb=8192\times7168\times2=117\,440\,512$ B $=112$ MiB；dispatch+combine $224$ MiB；padding 过网时约 $336$ MiB。

**3. 计算：上题每 rank $N=128$、$EP=32$，每 rank 每方向字节与 50 GB/s 下时间？** $128\times2\times7168\times2=3\,670\,016$ B $=3.5$ MiB；时间 $3.5\times2^{20}/(50\times10^{9})\approx73.4$ μs，两方向约 $147$ μs；若 $\alpha\approx10$ μs，延迟占比不可忽略。

**4. 诊断：步时间变长 30%，all-to-all kernel 时间明显增加，Nsight 显示 IB 利用率高、NVLink 低，各 rank 接收 token 数 CV 约 0.4。排查顺序？** 先看每专家/每节点接收数判断是路由偏斜还是跨机比例上升：偏斜则先调负载均衡与节点受限路由/放置；路由均匀但 IB 高则查专家放置是否把同组专家拆到多节点、rail 映射与 VL 隔离、padding 是否过网、是否慢节点/慢卡拖尾。未确认路由与放置前不要先改 kernel 或加卡。

## 参考资料

- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告（arXiv 预印本，2024）；EP64、跨节点 all-to-all 内核、DualPipe、FP8 dispatch 与节点受限路由。
- [DeepEP repository](source:deepep-repo)：开源项目（2025，未同行评议）；高吞吐/低延迟 dispatch/combine、`EPBuffer`、FP8 dispatch、展开布局。
- [DualPipe repository](source:dualpipe-repo)：开源项目（2025，未同行评议）；双向流水线调度与 DualPipeV。
- [Switch Transformers](source:switch-2021)：同行评议（JMLR 2022）；top-1 路由、容量因子与负载均衡损失。
- [DeepSpeed-MoE](source:deepspeed-moe)：同行评议（ICML 2022）；MoE 专家并行与容量因子。
- [Expert Coupling](source:expert-coupling-2026)：预印本（arXiv，2026）；all-to-all 占训练步 45%–60% 的测量与相关放置/token 重排。
- [NCCL User Guide](source:nccl-docs)：官方文档；集合通信、拓扑与调试环境变量。
- [KOSMOS](source:kosmos-2026)：预印本（arXiv，2026）；持久内核自调度与通信-计算重叠。

## 覆盖检查与边界

本单元覆盖 `sys.train.moe.comm` 的全部 5 条要点：dispatch/combine 的方向、字节与延迟模型及容量因子放大（含 padding 过网与本地补零两种口径）；节点内 NVLink 域与机间 IB 的层次路由（含节点受限路由与 20 SM/10 通道实现）；DeepEP 的 buffer、低延迟/高吞吐模式与重叠（含 DualPipe 气泡与 SM 预算）；token 丢弃与 padding 对有效计算/通信的影响；以及 NCCL 日志、nccl-tests、Nsight 与硬件计数器定位拥塞和负载不均。

边界：路由算法、门控函数、辅助损失/无辅助损失偏置的优化动机在 [混合专家模型（MoE）](topic:core.arch.moe) 与 [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)；本单元只讲容量因子对通信/buffer 的影响与负载均衡对最慢 rank 的反作用。专家内部 token 重排、grouped GEMM 与显存峰值在 [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels)；EP/TP/DP/PP 组合、FP8 配方与 MFU 口径在 [MoE 训练配方、FP8 与吞吐](unit:sys.train.moe.training)。推理侧专家并行、PD 分离与专家分页属于 [MoE 推理与专家并行](topic:sys.inf.moe)；本单元只讲训练及其共享的 dispatch/combine 机制，不重复其调度与服务指标。