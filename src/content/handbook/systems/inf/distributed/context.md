---
uid: sys.inf.distributed.context
kind: unit
title: "长上下文并行与分块流水"
description: "从长上下文的 KV 体积与注意力算力增长出发，推导 Ring/Ulysses/USP 上下文并行的通信与加速上限、分块流水的气泡与动态 chunk，以及长上下文 PD 的传输代价与容量规划。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

当上下文从 8K 增长到 128K、1M，瓶颈会发生质变。以 70B 级 GQA（80 层、8 个 KV 头、头维 128、BF16）为例，每 token KV 为 320 KiB，128K 上下文单请求 40 GiB，1M 上下文 320 GiB；以 Llama 3 405B（126 层、8 个 KV 头、头维 128、BF16）为例，1M 上下文的 KV 约 504 GiB。注意力的计算量随序列长度二次增长：因果注意力每层约 $2n^2d_{\mathrm{model}}$ FLOP，而线性层每 token 约 $2P$ FLOP；当

$$
n > \frac{P}{L\,d_{\mathrm{model}}}
$$

时，注意力的总算力开始超过线性层。对 70B（$L=80$、$d_{\mathrm{model}}=8192$）这个交叉点约为 10.7 万 token；128K 时注意力已与 MLP 同量级，1M 时注意力是 MLP 的近 10 倍。于是单卡既放不下 KV，也算不完 prefill；decode 每步还要把上百 GiB 的 KV 读一遍，TPOT 被带宽钉死。

长上下文推理因此需要三类互补手段：**上下文并行（Context Parallelism, CP）**把序列维切到多卡、协同完成注意力；**分块流水（chunked pipeline）**把超长提示切成块，像微批一样流过流水线阶段，压低启动延迟与激活峰值；**稀疏注意力、KV 量化与分层 offload**减少实际需要计算/读取/搬运的 KV。这些手段又与 PD 分离耦合：长上下文的 KV 传输可达几十到几百 GiB，prefill 池与 decode 池的并行度、KV 布局与缓存位置需要一起设计。本单元回答：CP 到底切什么、通信量多大、何时划算；分块流水如何计算气泡与 chunk 大小；长上下文 PD 的传输与容量如何规划。

学完本单元，你应能：

1. 推导注意力的二次算力与 KV 线性体积，计算注意力/线性层的交叉上下文。
2. 比较 Ring、Ulysses、USP 与 CP 推理变体的分片方式、通信量、约束与适用拓扑。
3. 推导 CP 的通信下界与加速上限，手算 128K/1M 上下文在 NVLink 与 IB 下的通信占比。
4. 计算分块流水的气泡、启动延迟与激活/ KV 内存，解释动态 chunk 为什么随前缀变短。
5. 分析长上下文 PD 的 KV 传输与稀疏注意力、KV 量化/offload 的联合设计，并识别常见误区。

## 先修与直觉

先修：读 [注意力机制](topic:core.arch.attention) 中的 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv) 与 [MHA→MQA→GQA→MLA 的 KV 压缩路线](unit:core.arch.attention.variants)；读 [KV Cache 容量](unit:sys.inf.kv.capacity) 与 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)（特别是 [分层 KV 缓存与 Offload](unit:sys.inf.kvcache.tiered)）；读 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp) 的 PP 气泡与 TP 通信公式；读 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) 与 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer) 的传输/缓存分析；训练侧的序列并行与上下文并行见 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp)；Ring Attention 依赖 IO 感知的分块注意力，可参考 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) 的在线 softmax 与重计算。

直觉图像：一场 100 页开卷考试。**Ring/CP 按页分给多个考生**：每人只拿自己负责的页，但要回答自己页上的题，必须轮流把别页的笔记传过来（KV 块在环上传递），边传边算（通信与计算重叠）；**Ulysses 按科目分人**：每个考生负责若干科目（注意力头），先通过交换把各页的题目按科目汇总（all-to-all），然后独立做完所有页，最后把结果换回原页；**分块流水 PP**把 100 页拆成 10 页一叠，前一个考生做完一叠就传给下一个，自己马上开始下一叠，于是启动等待只与第一叠厚度有关，而不是整本 100 页。直觉边界：现实里“笔记”是 KV，大小随上下文线性增长，且每个考生对同一层都要全部笔记，所以通信量不是“传一次目录”，而是随 $n$ 线性增长；CP 的考生要各自带一份完整教材（权重复制），并不省权重显存。

## 定义、符号与假设

**定义（上下文并行 CP）**：把输入序列的 token 维切分到 $C$ 个 rank，每个 rank 负责 $n/C$ 个 token 的查询与 KV（按 token 切，或按注意力头切后再交换）。对标准因果注意力，token 级切分时每个 rank 的查询需要所有 token 的 KV，因此需要跨 rank 交换 KV（Ring）或交换 Q/K/V 以按头计算（Ulysses）。CP 通常与 TP 正交：TP 切每层权重与头、CP 切 token；CP 不减少权重显存，只减少每卡的 KV/激活与 token 级计算。

**定义（Ring Attention）**：$C$ 个 rank 各持一段连续（或分块）的 KV 与对应的 Q；把 KV 块沿环依次传给下一个 rank，每收到一块就用在线 softmax 与本地 Q 计算部分注意力并合并，通信与块计算重叠；$C-1$ 步后每个 rank 得到完整注意力的输出（精确，无近似）。对 decode 或“常驻 KV 的 prefill”，可改为传递 Q（pass-Q），KV 留在各 rank，以降低每步通信。

**定义（Ulysses 与 USP）**：Ulysses 把注意力头维切到 $C$ 个 rank（每个 rank 持 $H_q/C$ 个头），用 all-to-all 把 token 维与头维转置：先收集所有 token 的 Q/K/V 到对应头的 rank，每个 rank 对完整序列做自己头的注意力，再 all-to-all 回到 token 维。USP 把 Ulysses（头并行、all-to-all）与 Ring（序列并行、P2P 环）组合成统一的序列并行，按头数与网络拓扑在 2D 网格上混合使用。

**定义（分块流水并行 CPP）**：传统 PP 把模型按层切成 $p$ 个阶段；当 batch=1 且提示超长时，单个长提示会让阶段 $0$ 算完整段序列后其他阶段才启动，气泡巨大。分块流水把提示切成 $m$ 个 chunk（每块 $c$ 个 token），让 chunk 像微批一样依次流过阶段：阶段 0 算完第 1 块传给阶段 1 后，立即开始第 2 块；启动延迟只与首块大小相关，激活峰值也按块而非整段序列计。KV 仍需按层保留在对应阶段（总量不变）。

**定义（弹性序列并行 ESP）**：不把 CP 度固定为某个常数，而是按请求长度与阶段（prefill/decode）动态调整参与序列并行的 GPU 数；长请求用更大 CP、短请求用更小 CP 或单卡，请求长度变化时迁移/重分片 KV（LoongServe 的 ESP）。

| 符号 | 含义 | 本文算例 |
| --- | --- | --- |
| $n$ | 上下文长度 | 8K、128K、1M |
| $C$ | CP 度（序列并行组大小） | 4、8、128 |
| $p,m,c$ | PP 阶段数、chunk 数、chunk 大小 | 4、11、12K |
| $P,L,d_{\mathrm{model}}$ | 参数量、层数、隐藏维度 | 70B、80、8192 |
| $H_q,H_{kv},d_h$ | 查询头、KV 头、头维度 | 64、8、128；Llama 405B 为 128、8、128 |
| $K_{\mathrm{tok}}$ | 每 token 全层 KV 字节 | 320 KiB（70B GQA）；504 KiB（405B） |
| $b$ | KV 元素字节 | BF16 取 2 |
| $\mathrm{BW}$ | 单向链路有效带宽 | NVLink 约 450 GB/s；400G IB 端口约 50 GB/s |
| $P_{\mathrm{eff}}$ | 每 GPU 有效算力 | 假设 400 TFLOP/s |

**硬件与口径假设**：H200 规格取 141 GB HBM3e、4.8 TB/s（[H200 产品页](source:h200-page)，官方文档，2026）；NVLink 4.0 每 GPU 双向 900 GB/s、折合单向约 450 GB/s（[NVLink 产品页](source:nvlink-page)，官方文档，2025）；400 Gb/s InfiniBand 端口理论单向 50 GB/s（[InfiniBand 产品页](source:infiniband-page)，官方文档，2025）。400 TFLOP/s 有效算力是**假设值**，用于演示算式；所有下界忽略内核效率、L2、激活、协议开销与通信/计算重叠的理想化程度。文中的论文数字（如 1M token / 128 H100 / 77 s）来自 [Context Parallelism for Scalable Million-Token Inference](source:context-parallel-2024)（预印本，2024）自报设置，属于特定模型、GPU 与互联配置，不是普适基准。

## 机制推导：CP、分块流水与长上下文 PD

### 为什么长上下文需要 CP：KV 线性、注意力二次

每 token 全层 KV 字节仍为

$$
K_{\mathrm{tok}} = L\cdot 2H_{kv}d_hb,
$$

总 KV 为 $V_{\mathrm{KV}}=nK_{\mathrm{tok}}$，随 $n$ 线性增长。Prefill 的算力由线性层与注意力两部分构成（忽略常数与因果掩码的精确一半）：

$$
F_{\mathrm{pre}}(n) \approx 2Pn + 2L\,n^2d_{\mathrm{model}},
$$

其中第一项是逐个 token 的线性层（含投影与 MLP），第二项是因果注意力的 $QK^\top$ 与 $PV$（每层约 $2n^2d_{\mathrm{model}}$）。两者的交叉点

$$
n^\star = \frac{P}{L\,d_{\mathrm{model}}}.
$$

70B 稠密模型（$P=70\times10^9$，$L=80$，$d_{\mathrm{model}}=8192$）得 $n^\star=70\times10^9/(80\times8192)\approx1.07\times10^5$，即约 107K token；在 128K 时注意力约是线性层的 $128/107\approx1.2$ 倍，在 1M 时约 9.8 倍。对 MoE 模型，第一项应使用每 token 激活参数量（如 DeepSeek-V3 的 37B），交叉点会落在约 85K token（$37\times10^9/(61\times7168)$）；具体值随模型与稀疏模式变化。这个交叉点解释了为什么长上下文 prefill 的瓶颈会从“权重矩阵乘”转向“注意力”：**注意力是唯一随 $n^2$ 增长、且每个查询都要访问全部历史 KV 的部分**，因此也成为 CP 的主要对象。

同时，CP 切分 token 后，线性层（逐 token 运算）与注意力的计算都会按 $C$ 分摊：每个 rank 的线性计算约 $2Pn/C$，注意力约 $2Ln^2d_{\mathrm{model}}/C$；但每个 rank 仍持有完整权重（$P$ 不随 $C$ 分片），并需要访问全部 KV（或通过交换获得等价信息）。因此 CP 的收益是“计算与 KV 显存按 $C$ 分摊”，代价是“权重复制 + 注意力跨 rank 通信”。

### Ring 与 Ulysses：两种切分、两种通信

**Ring（传 KV）。** 设每 rank 初始持有 $n/C$ 个 token 的 Q、K、V。在每一步，rank 把自己的 KV 块发给下一个 rank，并从上一个 rank 接收一个 KV 块，然后用本地 Q 与新 KV 块计算部分注意力并更新在线 softmax 统计量；$C-1$ 步后每个 rank 见过了全部 KV。全层每 rank 接收（也约等于发送）的 KV 字节为

$$
V_{\mathrm{ring}}(C,n) = \frac{C-1}{C}\,n\,K_{\mathrm{tok}}.
$$

推导：总 KV 字节是 $nK_{\mathrm{tok}}$（K 与 V 两份已在 $K_{\mathrm{tok}}$ 中），每 rank 初始持有 $1/C$，需接收其余 $(C-1)/C$；这也可从“每步接收 $nK_{\mathrm{tok}}/C$、共 $C-1$ 步”得到。注意它与 $C$ 的关系：$C=2$ 时是总量的一半，$C=8$ 时是 $7/8$，$C\to\infty$ 时趋于总量——**增加 CP 并不会让每卡要接收的 KV 变少，反而趋近完整 KV 总量**；这正是 CP 加速会饱和的根源。对每层、每 rank，$C-1$ 步的固定延迟约 $(C-1)\alpha_{\mathrm{hop}}$，与消息大小无关；带宽时间约 $V_{\mathrm{ring}}/\mathrm{BW}$。若用因果掩码，不同 rank 的计算量天然不均（前面的 rank 要处理更长的历史），需要 zigzag/交错分配 token 或按块负载均衡来抵消；Ring Attention 的原始工作把块计算与 KV 通信重叠，从而在不增加额外通信/计算的情况下扩展到设备数倍的序列（[Ring Attention](source:ring-attention)，同行评议，ICLR 2024）。

**Ulysses（传 Q/K/V 做 all-to-all）。** 把注意力头分到 $C$ 个 rank，每 rank 负责 $H_q/C$ 个头（要求 $C$ 整除头数，或 $C\le H_q$）。每个 rank 初始持有 $n/C$ 个 token 的全部头；all-to-all 后，每个 rank 持有全部 $n$ 个 token 的 $H_q/C$ 个头，于是可在完整序列上本地做注意力（不需要环传 KV），最后再 all-to-all 回 token 分布。每 rank 每层收发的数据约为

$$
V_{\mathrm{ulysses}}(C,n) \approx \frac{C-1}{C}\,n\,(H_q + 2H_{kv})\,d_h\,b
$$

（Q、K、V 一起交换；GQA 下 KV 更小，Q 占大头），量级同样随 $n$ 线性，但只需一次（或常数次）all-to-all，固定延迟通常比 $C-1$ 步 Ring 少；代价是头数约束与 all-to-all 在低带宽/多节点下的实现复杂度，且在 all-to-all 时需一次性容纳更多 token 的 Q/K/V。USP（[USP](source:usp-2024)，预印本，2024）把两者统一：按头数、序列长度与网络拓扑选择“头并行 + token 并行”的 2D 组合，例如机内高带宽用 Ulysses、跨机用 Ring，或反之；论文比较了序列并行与数据/张量/ZeRO/流水并行的通信与内存，并在 2 节点 8×A800、Llama3-8B、208K 序列上报告 47% MFU（训练设置，非推理，数值依赖拓扑）。

**推理 CP 的两种数据流：pass-KV 与 pass-Q。** 对 prefill，每个 rank 持有自己的 Q 块、交换 KV 块（pass-KV）；对 decode 或“KV 常驻”的长上下文 prefill，可以把 KV 留在各 rank、只传 Q（pass-Q），每个 rank 对本地 KV 分片计算部分注意力，再汇总部分输出与在线 softmax 统计量。Context Parallelism for Scalable Million-Token Inference（[Context Parallelism](source:context-parallel-2024)，预印本，2024）实现并比较了这两种无损精确 ring attention 变体，覆盖完整 prefill、常驻 KV 的 prefill 与 decode；其报告在 128 张 H100（16 节点）上对 Llama3 405B 达到 1M 上下文 prefill 约 77 s（93% 并行效率、63% FLOPS 利用率）、128K prefill 约 3.8 s，并称在 RDMA 与 TCP 互联的 H100 集群上长 prefill 的可扩展性相近（其特定设置）。这说明当 $n$ 足够大、计算量足够大时，通信可通过重叠被隐藏；但需要足够的聚合带宽与调度，不能简单外推到任意拓扑或小 $n$。

### CP 的加速上限与拓扑约束

把单卡时间与 $C$ 卡时间写成（假设通信与计算可部分重叠，最坏不重叠）：

$$
T(C) \approx \frac{F_{\mathrm{pre}}(n)}{C\,P_{\mathrm{eff}}} + \max\!\left(0,\frac{V_{\mathrm{ring}}(C,n)}{\mathrm{BW}} - W_{\mathrm{overlap}}\right) + (C-1)\alpha_{\mathrm{hop}}.
$$

理想重叠时，第二项为 0，$T\propto1/C$；但通信量 $V_{\mathrm{ring}}\to nK_{\mathrm{tok}}$ 不随 $C$ 下降，因此即使完全重叠，$C$ 增大后计算的 $1/C$ 下降而通信的固定底噪不变。若把通信也按关键路径计入，$C\to\infty$ 时

$$
T(C)\to \frac{nK_{\mathrm{tok}}}{\mathrm{BW}},\qquad
S_{\max}=\frac{T(1)}{T(\infty)}\approx\frac{F_{\mathrm{pre}}(n)}{nK_{\mathrm{tok}}P_{\mathrm{eff}}/\mathrm{BW}}.
$$

对手算的 70B、128K：$F_{\mathrm{pre}}=2Pn+2Ln^2d_{\mathrm{model}}\approx1.835\times10^{16}+2.252\times10^{16}=4.087\times10^{16}$ FLOP；$T(1)=102.2$ s（400 TFLOP/s 假设）。$nK_{\mathrm{tok}}=131{,}072\times327{,}680=4.295\times10^{10}$ B $=40$ GiB。NVLink 450 GB/s 时通信底噪 $0.0954$ s → $S_{\max}\approx1070$；IB 50 GB/s 时 $0.859$ s → $S_{\max}\approx119$。这意味着：在单 400G 端口/卡的 IB 上，CP 度再大也不能超过约 119× 的 128K prefill 加速（相对 1 卡），且 $C=128$ 时计算 0.80 s 与通信 0.85 s 同量级，实际加速约 62×；在 NVLink 内 $C=128$ 理论可达约 114×。这解释了“CP 度受拓扑约束”：机内高带宽适合大 CP，跨机大 CP 收益很快遇到通信底噪；工程上常把 CP 与 TP/PP 组合（机内 TP、跨机 PP 或小 CP），而不是把 CP 拉到跨机很大。

再算 8K：$F_{\mathrm{pre}}=2\times70\times10^9\times8192+2\times80\times8192^2\times8192\approx1.146\times10^{15}+8.80\times10^{13}=1.234\times10^{15}$；$T(1)=3.09$ s；$nK_{\mathrm{tok}}=2.684\times10^9$ B $=2.5$ GiB；NVLink 通信底噪 6.0 ms、IB 53.7 ms；$C=8$ 时计算 0.386 s，通信 5.2 ms（NVLink）/47 ms（IB），加速约 7.9×/7.2×。可见 8K 时 CP 依然有收益（线性层计算占比大），但通信底噪相对 $T(1)$ 仅占 0.2%（NVLink）到 1.7%（IB）；随着 $n$ 增大，绝对通信时间按 $n$ 线性放大，在 $C$ 被摊薄到与通信同量级时就会饱和（例如 128K 在 $C=128$ 时，计算 0.80 s 与 IB 通信 0.86 s 已同量级）。关键结论是：**CP 的通信量随上下文线性增长，计算在长上下文里二次增长；所以长上下文下 CP 仍可扩展，但当 $C$ 大到计算被摊薄到与通信同量级时，继续加 CP 就不划算**；并且跨机带宽低一个数量级会把这个饱和点提前约 9 倍。

批大小与请求形态同样约束 CP 度。Prefill 通常是一条长请求（batch=1）、计算量随 $n$ 增长，CP 的收益来自把这份大计算摊到多卡；decode 每步只有 $B$ 个 token，CP 的跨 rank 同步与 pass-Q 通信（或部分 softmax 统计量汇总）按步发生，$B$ 小时固定延迟占比高，$B$ 大时随批摊薄。因此 decode 侧 CP 度要与批量、上下文长度和 TPOT SLO 一起规划：batch 小、SLO 紧时优先 TP/容量方案，batch 大或 KV 放不下时才增加 CP；对多请求混合负载，可用弹性 SP 按请求长度分配 CP。

### 分块流水：启动延迟、气泡与内存

对单条超长提示、batch=1，普通 PP 的第 0 阶段要把整段 $n$ 个 token 算完才开始把激活传给下一阶段，其他 $p-1$ 个阶段在启动时闲置：启动延迟约 $(p-1)$ 倍阶段整段时间，气泡占比为 $(p-1)/p$。分块流水把序列切成 $m$ 块、每块 $c$ 个 token，把块当微批送入流水线。设每阶段处理一块的时间为 $\tau_c$，则完成 $m$ 块的总时间约 $(m+p-1)\tau_c$，理想流水时间为 $m\tau_c$，所以

$$
\text{气泡占比}=\frac{p-1}{m+p-1},\qquad
\text{效率}=\frac{m}{m+p-1},\qquad
\text{启动延迟}\propto c \ (\text{首块大小}).
$$

例如 $n=128\text{K}$、$p=4$、固定 $c=12\text{K}$ 时 $m=\lceil128/12\rceil=11$，气泡 $3/14\approx21.4\%$，效率 78.6%；若 $c=4\text{K}$，$m=32$，气泡 $3/35\approx8.6\%$，效率 91.4%。启动延迟从“整段 128K 的 1/4 层时间”降到“首块 12K 的层时间”，约为原来的 $12/128\approx9.4\%$。但 chunk 不能无限小：每块有固定的调度、P2P 握手、内核启动与元数据处理开销，块太小会让这些固定成本占比上升；此外，注意力的耗时随前缀长度 $L$ 增长而非线性（因果注意力对第 $j$ 块的键长是 $L+\Delta L$），固定 $c$ 会让后面的块更慢，造成阶段错位与额外气泡——实际气泡会大于理论 $(p-1)/(p-1+m)$。SGLang 的 2026 年博客（[SGLang 分块流水博客](source:sglang-chunked-pipeline-blog)，官方博客，2026）给出了动态分块（Dynamic Chunking）：对累计运行时建模为序列长度的二次函数，求下一块 $\Delta L$ 使

$$
\mathrm{Runtime}(L+\Delta L)-\mathrm{Runtime}(L)=\mathrm{Runtime}(c_0),
$$

即让每块执行时间与首块对齐，并向下对齐到页大小与 64 的倍数以兼容 KV 页与内核。该博客报告在 H20 集群上 DeepSeek-V3.1 的 PP4×TP8 相对 TP8 在 12K chunked prefill 下 prefill 吞吐 3.31×、优于 TP32 的 2.54× 约 30.5%，同时保持约 82.8% 强扩展效率并报告最高 67.9% 的 TTFT 降低（特定配置与模型）。这些数字说明了机制：**分块 PP 把超长 prefill 从“启动等待整段”变成“首块启动 + 流水”**，并且跨节点时其通信量（阶段边界激活）远小于 TP 的每层 AllReduce，因此在大规模跨机长上下文上更有优势。

内存方面，分块流水主要压低**激活峰值**：单块前向的激活约为 $c\times h\times b$ 量级，而不是 $n\times h\times b$；但 KV cache 的总量仍是 $nK_{\mathrm{tok}}$（每个阶段只存它负责层的 KV，按 $p$ 分摊），不会因分块而减少。因此长上下文仍然需要 KV 的容量方案：CP 分片、KV 量化（如 FP8/NVFP4）、稀疏保留或分层 offload；分块流水解决的是“激活峰值与流水气泡”，不是“KV 总量”。这也是长上下文系统通常要同时启用 chunked prefill/CP、KV 量化和 offload 的原因。

### 长上下文 PD 分离：更大的 KV 与更长的传输

长上下文 PD 分离面临三个叠加问题：

1. **KV 体积**：70B GQA 128K 单请求 40 GiB、1M 为 320 GiB；405B 128K 约 63 GiB、1M 约 504 GiB。传输时间 $t_{\mathrm{xfer}}\approx V_{\mathrm{KV}}/\mathrm{BW}+\alpha$：70B 128K 在单 400G 端口（50 GB/s）下约 859 ms，在 8 端口（400 GB/s）下约 107 ms；405B 128K 在 50 GB/s 下约 1.35 s。与 prefill 计算对比：405B 128K prefill 论文报告 3.8 s（多卡），若传输 1.35 s 且不能重叠，则传输占 TTFT 的 26% 左右；用 400 GB/s 多端口则降到约 4%。70B 128K 的 prefill 在 8 卡假设下约 12.8 s，单端口传输 0.86 s 约 6.7%，但若 prefill 被缓存命中缩短或采用稀疏注意力加速，传输占比就会上升。
2. **并行度与布局**：prefill 侧的 CP/TP 度与 decode 侧的 CP/TP 度可能不同。若 prefill 用 CP=8、decode 用 CP=4/TP=8，KV 的头/ token 分片布局不同，传输前后要重排（resharding）；分块传输与 pass-Q/pass-KV 的选择也会影响 decode 侧是“接收 KV shard”还是“复制 Q 到 KV 所在 rank”。布局重排不是零成本，可能抵消并行度自由选择的收益。
3. **decode 侧的 KV 读取与容量**：长上下文 decode 每步要读 $nK_{\mathrm{tok}}$（按 TP/CP 分片），1M 的 70B GQA KV 为 320 GiB，即使 TP=8 每卡 40 GiB，加上权重 17.5 GB 与激活已接近 141 GB 上限；decode 可能需要 CP（按 token 切 KV、pass-Q 传小查询）或 KV 量化/offload。CP decode 的每步通信很小（传 Q 或部分注意力统计量，O($B\cdot d_{\mathrm{model}}$) 而非 KV），但每步都要同步，延迟敏感；batch 小时更明显，batch 大时摊薄。

因此，长上下文 PD 需要与稀疏注意力、KV 量化/offload **联合设计**，而不是分别优化：

- **稀疏注意力**（如 MInference 的长上下文 prefill 动态稀疏、NSA 的原生稀疏注意力）减少 prefill 的注意力 FLOPs 与 KV 读取，缩短 TTFT；但 prefill 变快后，KV 传输在 TTFT 中的占比上升，且稀疏模式可能改变 KV 的实际访问量与保留策略（[MInference](source:minference-2024)，预印本，2024；[NSA](source:nsa-2025)，预印本，2025）。
- **KV 量化**（FP8/FP4）把 $K_{\mathrm{tok}}$ 与传输字节按比例降低（FP8 约 2×、4-bit 约 4×，但需 scale 与精度验证），直接缩短传输与 decode KV 读取；对长上下文 PD，量化可能是比“加网卡”更便宜的容量/带宽手段，但精度与内核支持依模型/硬件而异（[SGLang NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026；[KV 内存墙综述](source:kv-cache-memory-wall-2026)，预印本，2026）。
- **分层 offload**（HiCache/LMCache 类）把长上下文 KV 放到 DRAM/SSD，在需要时预取；它能突破 HBM 容量，但回填带宽与尾延迟要进入 TTFT/TPOT 预算，且长上下文请求的 KV 换入换出可能非常重（[SGLang HiCache 博客](source:sglang-hicache-blog)，官方博客，2025）。
- **PD 池的容量规划**：prefill 池按 CP/TP 度、prefill 算力与 TTFT SLO 定容；decode 池按 KV 容量、带宽与 TPOT SLO 定容；两池的 CP/TP 度、KV 布局与传输带宽联合优化。长上下文下 decode 池的 KV 容量可能先于算力成为瓶颈，需用 CP/量化/offload 或更少并发来满足 TPOT。

### 弹性序列并行：LoongServe 的启示

固定 CP 度在真实服务里常浪费：请求长度分布很宽（4K、32K、128K 混合），同一请求在 prefill 与 decode 阶段对并行度的需求也不同（prefill 要算力、decode 要 KV 容量与带宽）。若所有请求都用 CP=8，短请求会占用 8 卡但每卡只分到很少 token，利用率低；若只用 CP=1，长请求放不下或太慢。LoongServe（[LoongServe](source:loongserve-2024)，预印本，2024）提出弹性序列并行（ESP）：按请求与阶段动态调整并行度，减少 KV 迁移开销、将部分 decode 通信与计算重叠，并减少跨实例的 KV 碎片；论文在多种真实数据集上报告最高相对 chunked prefill 3.85×、相对 PD 分离 5.81× 的最大吞吐提升（其特定设置）。其思想与“按请求长度选 CP 度”的容量规划一致：把 CP 度当成可弹性分配的调度资源，而不是实例启动时的静态配置；代价是重分片/迁移 KV、拓扑约束与调度器复杂度。工程上是否采用，取决于长度分布的方差、KV 迁移成本与实例管理开销。

## 算法、伪代码与复杂度

下面给出 Ring Attention（pass-KV）的单层伪代码，展示块计算与 KV 通信如何用在线 softmax 合并；它对应 prefill/CP 的核心循环。输入为每 rank 本地 Q 与初始 KV 块，输出为完整注意力输出。

```text
输入: 本 rank 的 Q_r[n/C × H_q × d_h], K_r, V_r（同形，GQA 时 H_kv 更小）,
      CP 度 C, rank id, 链路 BW；块大小 b_tok（可整除 n/C）
输出: O_r（本 rank 查询对全序列的注意力输出，精确）
1 初始化 m[·] ← -inf, l[·] ← 0, acc[·] ← 0（FP32，按查询位置）
2 for step = 0 .. C-1:
3     src ← (rank - step) mod C; dst ← (rank + step + 1) mod C
4     若 step > 0: 接收来自 src 的 KV 块 (K_blk, V_blk)  # 与上一轮计算重叠
5     对本地 Q_r 的每个查询块:
6         用在线 softmax 合并 (K_blk, V_blk)：
7           s ← Q_r K_blk^T / sqrt(d_h)（因果掩码按全局位置）
8           m_new ← max(m, rowmax(s)); α ← exp(m - m_new)
9           l ← α·l + rowsum(exp(s - m_new))
10          acc ← α·acc + exp(s - m_new) V_blk
11          m ← m_new
12     若 step < C-1: 异步发送本 rank 当前 KV 块给 dst（与计算重叠）
13 return acc / l
```

说明：第 4、12 行的接收/发送与第 5–11 行的块计算重叠是 Ring Attention 的关键；若不做因果掩码，各 rank 计算量相同；做因果掩码时，需按全局位置屏蔽未来块，并通过交错（如 zigzag）分配 token 来均衡不同 rank 的键长度。复杂度：每 rank 计算 $O(n^2 H_q d_h / C)$（单层，因果约一半），接收 KV 字节 $V_{\mathrm{ring}}=(C-1)/C\cdot nK_{\mathrm{tok}}$（全层）；若无法重叠，通信时间为 $V_{\mathrm{ring}}/\mathrm{BW}+(C-1)\alpha_{\mathrm{hop}}$。Ulysses 的伪代码结构是“all-to-all → 本地全序列注意力 → all-to-all”，其计算量相同、通信量按 Q/K/V 与头数计算；USP 则在 2D 网格上组合两者。分块流水的调度器需要维护 chunk 队列、各阶段进度与动态 chunk 大小（按二次运行时间模型求解并向下对齐），其决策复杂度每块 $O(1)$，但状态机与异步 P2P 的实现复杂度高于普通 PP。

## 手算示例：CP 通信、分块气泡与长上下文 PD

**算例一：KV 体积与注意力占比。** 70B GQA（$L=80,H_{kv}=8,d_h=128$，BF16）$K_{\mathrm{tok}}=327{,}680$ B $=320$ KiB；8K：2.5 GiB；128K：40 GiB；1M：320 GiB。注意力/线性层算力交叉 $n^\star=70\times10^9/(80\times8192)\approx107\text{K}$；128K 时 $F_{\mathrm{attn}}/F_{\mathrm{lin}}\approx128/107\approx1.2$，1M 时约 9.8。405B 模型（126 层、8 KV 头、128 维）$K_{\mathrm{tok}}=516{,}096$ B≈504 KiB：128K 约 63 GiB，1M 约 504 GiB。可见长上下文首先撞上的是**容量与传输**，其次是**二次注意力算力**。

**算例二：128K、70B、CP=8 的通信与加速。** $F_{\mathrm{pre}}\approx1.835\times10^{16}+2.252\times10^{16}=4.087\times10^{16}$ FLOP；单卡 $T(1)=4.087\times10^{16}/(4\times10^{14})=102.2$ s；$C=8$ 时计算 $102.2/8=12.77$ s。全层每 rank 接收 $V_{\mathrm{ring}}=\frac{7}{8}\times131{,}072\times327{,}680=3.758\times10^{10}$ B $=35$ GiB；每层约 $35/80=448$ MiB。NVLink 450 GB/s：全层 83.5 ms（每层 1.04 ms）；IB 50 GB/s：全层 752 ms（每层 9.4 ms）。每 rank 每层计算 $12.77/80=159.6$ ms，故通信占比 NVLink 约 0.65%、IB 约 5.9%，重叠良好时加速约 7.95×/7.56×。$C=128$ 时：计算 0.80 s；通信底噪 NVLink $40\ \mathrm{GiB}/450\ \mathrm{GB/s}=0.095$ s → 总约 0.89 s，加速约 114×；IB $40\ \mathrm{GiB}/50\ \mathrm{GB/s}=0.859$ s → 总约 1.66 s，加速约 62×。这说明 **CP 加速上限由链路带宽与 KV 总量决定**：IB 上 128K 的极限约 $102.2/0.859\approx119\times$，到 $C=128$ 已接近饱和；NVLink 域内则还有较大空间（极限约 1070×）。若把 $n$ 换成 1M：$F_{\mathrm{pre}}$ 中注意力项约 $2\times80\times(1.0486\times10^6)^2\times8192=1.44\times10^{18}$，线性项 $1.47\times10^{17}$，总约 $1.59\times10^{18}$ FLOP；$T(1)\approx3975$ s；KV 320 GiB，通信底噪 NVLink $0.763$ s、IB $6.87$ s——相对 3975 s 极小，因此超大 $n$ 时 CP 仍可扩展，但 decode 的 KV 读取（320 GiB/步）与容量成为独立瓶颈。注意这些是理想下界，未计注意力内核效率、因果负载不均与通信库开销。

**算例三：分块流水气泡与 chunk 大小。** 取 $n=128\text{K}$、$p=4$：固定 $c=12\text{K}$ → $m=11$，气泡 $3/14=21.4\%$，效率 78.6%，启动等待约为整段单阶段时间的 $12/128=9.4\%$；$c=4\text{K}$ → $m=32$，气泡 $3/35=8.6\%$，效率 91.4%，启动等待约 3.1%。若 chunk 固定，后段块因注意力键更长而变慢，实际气泡大于理论值；动态分块按 $\mathrm{Runtime}(L+\Delta L)-\mathrm{Runtime}(L)=\mathrm{Runtime}(c_0)$ 逐步缩小 $\Delta L$（首块 12K 在深前缀时可缩到更小），以对齐各阶段节拍，并向下对齐到页大小与 64 的倍数。SGLang 博客报告 PP4×TP8 在 H20、DeepSeek-V3.1、首块 12K 下相对 TP8 的 prefill 吞吐 3.31×、TTFT 降低最高 67.9%、强扩展效率 82.8%（特定配置）；这些是官方博客的实测，不是普适常数。KV 内存不因分块减少：128K 的 70B GQA KV 仍是 40 GiB，需 CP/量化/offload。

**算例四：长上下文 PD 的传输占比。** 70B GQA 128K：$V=40$ GiB；单 400G 端口 50 GB/s → 859 ms，8 端口 400 GB/s → 107 ms；若 prefill 在 8 卡上约 12.8 s，则占比约 6.7%/0.8%。405B 128K：$V=63$ GiB；50 GB/s → 1.35 s，400 GB/s → 0.17 s；论文报告 128K prefill 约 3.8 s（多卡），单端口传输占约 35%，多端口约 4.4%。若稀疏注意力把 prefill 从 3.8 s 降到 1 s，单端口 1.35 s 的传输就会超过计算，成为 TTFT 主项；此时应使用多端口/CP 分片传输、FP8 KV（传输减半）、缓存池避免重复传输，或把 decode 调度到 KV 已所在位置（见 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)）。这就是“长上下文 PD 需与稀疏注意力、KV offload 联合设计”的数量体现。

**算例五：弹性 SP 的动机。** 8 张 GPU、三个请求长度 128K、8K、4K。若固定 CP=4 形成两个 4 卡组：128K 请求用一组 4 卡（每卡 32K token），8K 与 4K 请求共用另一组 4 卡（每卡 2K/1K token），第二组算力严重闲置；若固定 CP=1，128K 请求单卡放不下 KV 与激活（单卡 128K 的 KV 为 40 GiB 加权重 140 GB，超 141 GB），且 prefill 极慢。弹性 SP 让 128K 请求按 8 卡（或 4 卡）切分、短请求按 1–2 卡处理（或与其他短请求合批），在满足长请求 SLO 的同时把闲置卡释放给其他请求；代价是 KV 重分片/迁移与调度复杂性。LoongServe 报告其 ESP 在多种数据集上最高相对 chunked prefill 3.85×、相对 PD 5.81× 的最大吞吐（特定设置），说明按请求长度弹性分配并行度是长上下文服务的重要方向。

## 变体、对比与权衡

| 方案 | 切分对象 | 每 rank 每层通信（理想） | 约束 | 优点 | 失效/代价 |
| --- | --- | --- | --- | --- | --- |
| Ring（pass-KV） | token 序列 | $\frac{C-1}{C} nK_{\mathrm{tok}}$ bytes（全层） | 每 rank 至少一块 token；因果需负载均衡 | 精确、无头数约束、可扩到很大 $C$ | $C-1$ 步 P2P；跨机带宽低时通信底噪大；因果不均 |
| Ring（pass-Q，decode/常驻 KV） | token 序列，KV 固定分片 | 每步传 Q/部分统计量，约 $O(B d_{\mathrm{model}})$ | 需要 KV 常驻/可重复访问 | decode 每步通信小；长上下文容量分摊 | 每步同步，batch 小时延迟明显；实现复杂 |
| Ulysses | 注意力头 | $\frac{C-1}{C} n(H_q+2H_{kv})d_hb$ | $C$ 整除/≤ $H_q$；all-to-all 拓扑 | 一次 all-to-all、延迟步骤少；每头完整序列 | 头数受限；all-to-all 在多节点低带宽下慢；QKV 瞬时内存大 |
| USP 混合 | 头 + token 2D | 由 Ulysses/Ring 组合 | 需要拓扑感知的 2D 网格 | 适配头数与 NVLink/IB 层级、更稳健 | 实现与调参复杂；收益依拓扑/模型 |
| 分块流水 PP（CPP） | 按层分阶段 + 序列分块 | 阶段边界传激活（每块 $c\times h\times b$） | $p$ 阶段、chunk 大小；跨机可 | 启动延迟与首块成正比；通信少；适合跨机 | 气泡 $(p-1)/(p-1+m)$；固定 chunk 因注意力增长失配；KV 总量不减 |
| 弹性 SP（LoongServe） | 按请求/阶段动态 CP | 随动态 CP 变化 + KV 重分片 | 调度器、KV 迁移与拓扑 | 按长度分配资源、减少碎片 | 迁移/重分片成本；调度复杂；实现门槛高 |

| 长上下文手段 | 主要缓解 | 对 TTFT 的作用 | 对 TPOT/容量 | 代价 |
| --- | --- | --- | --- | --- |
| CP（prefill） | 每卡注意力/线性计算与 KV | 降低 TTFT（约按 $C$ 分摊，受通信底噪限制） | 不直接改善 decode（除 pass-Q 容量分摊） | 权重复制、跨卡通信、吞吐/负载均衡 |
| 分块流水 PP | 启动气泡、激活峰值 | 降低启动等待（首块） | 不减少 KV 总量 | 调度/异步 P2P 复杂、chunk 调优 |
| 稀疏注意力 | 注意力 FLOPs 与 KV 读取 | 显著降低长 prefill 时间 | 可能减少有效 KV 读取 | 精度/召回与内核支持；sparse 实现效率 |
| KV 量化（FP8/FP4） | KV 容量与带宽/传输 | 降低传输与 KV 写入 | 提高可并发/可容纳上下文 | 精度、scale、内核支持与硬件代际 |
| KV 分层 offload | HBM 容量 | 冷数据回填可能增加延迟 | 扩展长上下文容量 | 回填带宽/尾延迟；HBM 被缓存挤占 |
| 长上下文 PD 分离 | 计算/带宽隔离 | TTFT 含 KV 传输，需重叠/多端口/缓存 | decode 池按 KV 容量/带宽定容 | 传输可达数十至数百 GB；布局重排与编排 |

选择建议：长上下文 prefill 延迟主导时，优先 CP（机内或按拓扑混合 USP）+ 分块流水 + 稀疏注意力；decode 的 KV 容量/带宽主导时，优先 KV 量化、CP/TP 分片与分层 offload；跨节点大模型优先分块 PP（阶段边界通信少）而非大 TP；长上下文 PD 需同时规划 KV 传输（多端口/重叠/缓存）与 decode 容量，不要只优化 prefill 算力；长度分布方差大时考虑弹性 SP。

## 常见误区、反例与失效条件

1. **误区：CP 像 TP 一样减少每卡权重显存。** CP 切 token，权重在每个 CP rank 复制一份（除非同时用 TP/EP/PP）；它减少的是每卡 KV/激活与 token 级计算。若权重本身单卡放不下，必须叠加 TP/PP/EP；反之若只是 KV 放不下，CP 或 KV 分片/offload 才直接。把 CP 当 TP 用会得到“显存仍不够”的反例。

2. **误区：CP 度越大，加速越接近线性。** 每 rank 接收的 KV 趋于 $nK_{\mathrm{tok}}$ 而非下降；通信底噪给出加速上限 $S_{\max}\approx F_{\mathrm{pre}}\mathrm{BW}/(nK_{\mathrm{tok}}P_{\mathrm{eff}})$。128K、70B 在 50 GB/s 单端口上约 119×，$C=128$ 时计算 0.80 s 与通信 0.86 s 同量级，加速只有约 62×；在 NVLink 450 GB/s 上极限约 1070×。此外每 rank 至少要有足够 token/块，Ulysses 还要求 $C\le H_q$；$n$ 小、batch 小或 $C$ 过大时，固定同步/启动开销无法摊薄，加速反而下降（decode 的 CP 每步都要同步，更依赖 batch 摊薄）。

3. **误区：Ring Attention 的通信量是 $O(n^2)$。** 注意力的计算是 $O(n^2)$，但 KV 通信量是每个 rank 接收 $(C-1)/C\cdot nK_{\mathrm{tok}}$，对 $n$ 是线性的；只是它也随 $C$ 增大而趋近总量。把通信与计算都写成 $n^2$ 会高估 CP 代价；但把通信说成常数或 $O(n/C)$ 又会低估——它不随 $C$ 缩小。

4. **误区：分块流水能减少 KV 内存。** 分块流水减少的是整段前向的激活峰值（按 chunk 而非 $n$），KV 总量仍是 $nK_{\mathrm{tok}}$（按层存于各阶段，合计仍为全长）；1M 上下文的 KV 仍可达数百 GiB。它也不消除 decode 的 KV 读取。长上下文的容量问题必须由 CP/量化/offload 或更大 TP 解决。

5. **误区：chunk 越小越好，或用固定 chunk 就能达到理论气泡。** 小 chunk 降低启动延迟，但增加每块的调度/P2P/内核固定开销与元数据压力；固定 chunk 下，后段块因因果注意力键更长而更慢，阶段间会错位，实际气泡大于 $(p-1)/(p-1+m)$。SGLang 的动态 chunk 依据“每块运行时间与首块对齐”求解并向下对齐到页/64 的倍数，说明 chunk 需要随前缀长度动态调整。对小 $n$ 或 batch 大时，分块/流水收益也可能被固定开销抵消。

6. **误区：PD 分离后 CP 让 KV 传输变便宜。** CP 只改变 KV 在各卡的分片，不减少总传输字节；prefill CP=8 到 decode CP=4/TP=8 还可能需要布局重排；pass-Q 只传 Q 是在 decode 侧 KV 已常驻/分片的前提下，不适用于“把 KV 从 prefill 搬到 decode”的首次传输。长上下文 PD 的传输仍按 $nK_{\mathrm{tok}}$ 计，1M 70B 为 320 GiB，单端口需数秒；必须用多端口/重叠/缓存位置/量化联合设计。

7. **误区：长上下文只需要“更大 CP/更多卡”，稀疏与 offload 可以后置。** 长上下文的成本结构是“KV 容量 + 传输 + 二次注意力 + decode KV 读取”的合取：CP 解决算力分摊，但不减少总 KV；稀疏注意力降低计算但可能让传输占比上升；offload 扩容量但回填可能拖慢 TTFT/TPOT；量化省字节约但引入误差与内核约束。只加 CP 会在 decode 容量/带宽或 PD 传输处撞墙；只做稀疏会在大 $n$ 或小 batch 下遇到稀疏实现/内存瓶颈。需要按 SLO 联合配置。

## 2024 年后的前沿与开放问题

- **精确上下文并行与百万 token 推理**：Ring Attention（[Ring Attention](source:ring-attention)，同行评议，ICLR 2024）以块计算与 KV 通信重叠实现设备数倍的序列；USP（[USP](source:usp-2024)，预印本，2024）统一 Ulysses 与 Ring 并给出与数据/张量/ZeRO/流水并行的通信/内存比较；Context Parallelism for Scalable Million-Token Inference（[Context Parallelism](source:context-parallel-2024)，预印本，2024）给出 pass-KV/pass-Q 两种无损精确变体，报告在 128×H100、16 节点上 Llama3 405B 1M prefill 约 77 s（93% 并行效率、63% FLOPS 利用率）、128K 约 3.8 s（其特定设置）。这些工作说明 CP 已可支撑百万 token 级 prefill，但报告的数字强依赖模型、并行配置、互联与实现。
- **弹性序列并行与服务化**：LoongServe（[LoongServe](source:loongserve-2024)，预印本，2024）把 CP 度做成按请求/阶段弹性调整的 ESP，报告相对 chunked prefill 最高 3.85×、相对 PD 5.81× 的最大吞吐（特定数据集与设置），并讨论 KV 迁移、安装通信重叠与碎片治理。它把“序列并行”从训练/静态推理技巧推进到服务调度问题。
- **分块流水与动态 chunk**：SGLang 的 2026 年博客（[SGLang 分块流水博客](source:sglang-chunked-pipeline-blog)，官方博客，2026）实现 CPP、异步 P2P 与动态 chunk，报告 PP4×TP8 相对 TP8 的 3.31× prefill 吞吐、最高 67.9% TTFT 降低与 82.8% 强扩展效率（H20、DeepSeek-V3.1、首块 12K 的特定配置），并与 PD 分离、HiCache 兼容。它代表“长上下文 PP 重新成为跨机扩展主角”的工程趋势。
- **与稀疏注意力、KV 量化/offload 的联合设计**：MInference（[MInference](source:minference-2024)，预印本，2024；长上下文 prefill 动态稀疏）与 NSA（[NSA](source:nsa-2025)，预印本，2025；原生可训练稀疏注意力）从算法侧降低注意力成本；SGLang 的 NVFP4 KV（[SGLang NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）、HiCache（[SGLang HiCache 博客](source:sglang-hicache-blog)，官方博客，2025）与综述（[KV 内存墙](source:kv-cache-memory-wall-2026)，预印本，2026）从系统侧扩展容量与带宽。长上下文 PD 文档（[SGLang PD 文档](source:sglang-pd-doc)，官方文档，2025）与 PD 复用/缓存中心方案共同表明：prefill 算力、KV 传输、decode 容量需要统一容量规划。

开放问题：CP、分块 PP、TP/EP 与 PD 的联合配置如何在给定拓扑、SLO 与成本下自动求解，而不是靠试错？动态 chunk 的运行时模型如何在真实 GPU 上低开销校准并处理异构阶段？decode 侧 CP（pass-Q）与 KV 量化/offload 的组合在长上下文与高并发下的延迟/容量边界是什么？稀疏注意力（MInference/NSA 等）与 CP 的交互：稀疏模式是否减少跨 rank 通信，还是反而造成负载不均？长上下文 PD 的 KV 传输能否与 prefill 分块、decode 预取、缓存池完全重叠？推理模型/Agent 的多轮长会话如何利用前缀复用与弹性 SP 降低单轮成本？这些问题需要真实负载 trace、可复现实验与端到端 SLO 评估；现有公开结果多来自特定模型（Llama3 405B、DeepSeek-V3.1、Qwen3 等）、GPU（H100/H20）与并行配置。

## 自测与面试追问

以下 5 题从概念到设计递进，用于自测，不是企业真题。

**1. 概念：CP 与 TP 都切模型并行，二者切的东西与代价有什么不同？** TP 切每层权重与注意力头（及 KV 头），每卡权重/KV 都下降，但每层要 AllReduce/AllGather，延迟直接进入 decode TPOT；CP 切 token 维，每卡权重复制（不省权重），KV/激活与 token 级计算按 CP 分摊，需要注意力的跨卡 KV 交换（Ring 传 KV 或 Ulysses all-to-all），通信量随上下文线性、在 decode 每步同步。二者正交，可组合（机内 TP + 机内/跨机 CP）。

**2. 计算：70B（$L=80,d_{\mathrm{model}}=8192$）注意力的二次项在什么上下文长度开始超过线性层？128K 时约多少倍？** 交叉点 $n^\star=P/(L d_{\mathrm{model}})=70\times10^9/(80\times8192)\approx1.07\times10^5$ token；128K 时约为 $128/107\approx1.2$ 倍；1M 时约 9.8 倍。MoE 应使用激活参数量（如 37B 对应约 85K）。

**3. 计算：128K、70B、GQA 8 KV 头、头维 128、BF16、CP=8，每 rank 全层接收多少 KV？在 NVLink 450 GB/s 与 IB 50 GB/s 下通信时间、相对每 rank 计算（$F_{\mathrm{pre}}=4.087\times10^{16}$、$P_{\mathrm{eff}}=400$ TFLOP/s）的占比与估算加速？** $K_{\mathrm{tok}}=320$ KiB，$nK_{\mathrm{tok}}=40$ GiB；$V_{\mathrm{ring}}=\frac{7}{8}\times40=35$ GiB/rank；NVLink 83.5 ms、IB 752 ms；每 rank 计算 $4.087\times10^{16}/(8\times4\times10^{14})=12.77$ s，占比约 0.65%（NVLink）/5.9%（IB），若重叠好加速约 7.95×/7.56×。若 $C=128$：计算 0.80 s，通信底噪 0.095 s/0.859 s → 加速约 114×/62×。

**4. 计算：128K、PP=4、chunk=12K 与 chunk=4K 的气泡与效率各是多少？为什么固定 chunk 实际气泡更大？** $c=12\text{K}$ → $m=11$，气泡 $3/14=21.4\%$、效率 78.6%；$c=4\text{K}$ → $m=32$，气泡 $3/35=8.6\%$、效率 91.4%。固定 chunk 下后段块因因果注意力键长增加而变慢，阶段间执行时间不对齐，实际气泡大于理论值；动态 chunk 用二次运行时间模型求 $\Delta L$ 使每块时间对齐首块，并向下对齐页/64。

**5. 设计：一家公司要在 H200 集群上提供 1M 上下文推理，SLO 是 TTFT ≤ 30 s、TPOT ≤ 50 ms（P90）。你会如何组合 CP、PP、KV 量化/offload 与 PD？** 先算 KV：70B GQA 1M 为 320 GiB（MLA/量化可降至几十 GiB 级），decode 单请求需 TP/CP 分片 + FP8/FP4 KV + offload 才能放下并控制 KV 读取；prefill 用 CP（机内/混合 USP）与分块流水（PP 跨机、动态 chunk）把 TTFT 压到 30 s 内，必要时用稀疏注意力；PD 分离时 prefill 池按 CP/TP 与 TTFT 定容、decode 池按 KV 容量/带宽与 TPOT 定容；KV 传输 320 GiB 在单 400G 端口不可行，需要多端口/CP 分片传输/量化减半/缓存池与重叠；两池的 CP/TP 布局要兼容，避免重排；用真实长度分布压测 TTFT/TPOT P90/P99、goodput 与成本，确认稀疏/量化对质量的影响。

## 参考资料

- [Ring Attention](source:ring-attention)：同行评议（ICLR 2024；预印本 2023）；块计算与 KV 通信重叠的序列并行。
- [USP](source:usp-2024)：预印本（2024）；Ulysses 与 Ring 统一的序列并行与通信/内存比较。
- [Context Parallelism for Scalable Million-Token Inference](source:context-parallel-2024)：预印本（2024）；pass-KV/pass-Q 变体与百万 token 级 prefill 的 128×H100 报告。
- [LoongServe](source:loongserve-2024)：预印本（2024）；弹性序列并行（ESP）与长上下文服务调度。
- [SGLang 分块流水博客](source:sglang-chunked-pipeline-blog)：官方博客（2026）；CPP、异步 P2P 与动态 chunk 的实现与基准。
- [SGLang PD 文档](source:sglang-pd-doc)：官方文档（2025）；PD 分离与长上下文部署配置。
- [MInference](source:minference-2024)：预印本（2024；NeurIPS 2024 Spotlight）；长上下文 prefill 动态稀疏注意力。
- [NSA](source:nsa-2025)：预印本（2025）；硬件对齐的可训练稀疏注意力。
- [SGLang NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)：官方博客（2026）；长上下文与 Agent 推理的低精度 KV。
- [SGLang HiCache 博客](source:sglang-hicache-blog)：官方博客（2025）；分层 KV 缓存与 offload。
- [KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026）；长上下文 KV 容量/带宽与系统方法综述。
- [NVLink 产品页](source:nvlink-page)、[InfiniBand 产品页](source:infiniband-page)、[H200 产品页](source:h200-page)：官方文档（2025–2026）；通信带宽与 HBM 算例口径。

## 覆盖检查与边界

本单元覆盖了知识数据中的五条要点：① 序列并行按 token/head 分片 KV，attention 需跨卡交换（all-gather/ring）——Ring、Ulysses、USP 的分片单元、通信公式与 pass-KV/pass-Q；② prefill CP 降低 TTFT，但通信量与上下文长度成正比——$V_{\mathrm{ring}}$ 公式、$n=128\text{K}/1\text{M}$ 算例与加速上限；③ chunked pipeline PP 把长上下文分块跨阶段流水、平滑显存峰值——气泡/效率/启动公式、动态 chunk 与激活 vs KV 内存区分；④ 长上下文 PD 分离需传输更大 KV，需与稀疏注意力、KV offload 联合设计——70B/405B 的 128K/1M 传输算例、MInference/NSA/量化/HiCache 的协同；⑤ CP 度受 NVLink/IB 拓扑与批大小约束，需要容量规划——通信底噪、$C\le H_q$、每 rank 至少一块 token、拓扑对比与弹性 SP（LoongServe）。边界：TP/PP/EP 的一般通信与气泡属于 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp)；PD 两池容量配比与 goodput 属于 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 传输协议、缓存池与一致性属于 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)；单机分层 KV 策略与生命周期属于 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；注意力内核与 FlashAttention 的 IO 分块属于 [GPU 编程与算子](topic:sys.hw.kernels)；训练侧序列/上下文并行属于 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp)；推理模型/Agent 的长会话负载属于 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)。本单元不展开具体内核、通信库实现与模型质量评测。
