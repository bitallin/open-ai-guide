---
uid: sys.inf.distributed.kv-transfer
kind: unit
title: "KV 传输与缓存中心架构"
description: "推导 KV cache 的体积与传输时延，分析 RDMA、NVLink、NIXL 等传输路径与多级缓存池的命中、驱逐和一致性，并比较 Mooncake、LMCache、HiCache 等缓存中心方案。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

PD 分离把 prefill 与 decode 放到不同 GPU 池后，突然多出一条新的数据通路：一条请求的全部历史 KV 必须在 decode 开始前到达 decode 节点（或至少其前缀已在 decode 侧/共享缓存中）。以 70B 级 GQA 模型（80 层、8 个 KV 头、头维 128、BF16）为例，每 token 的 KV 是 $2\times80\times8\times128\times2=327{,}680$ B $=320$ KiB；32K 上下文单请求就是 10 GiB，128K 就是 40 GiB；并发 32 条 128K 请求合计约 1.25 TiB。单 400 Gb/s 端口满值 50 GB/s 时，传 40 GiB 需要约 0.86 s，即使 8 端口并行也要约 0.11 s。这个量级不再是可以“顺手拷贝”的元数据，而是一条与 prefill 计算、decode 解码以及 EP all-to-all 竞争网络与 HBM 带宽的独立流量。

因此，KV 传输问题不能只用“换个更快的网卡”解决。系统需要在三个层面协同：**传输路径**（Prefill 直传 Decode、经 RDMA/NVLink 或缓存池中转）、**缓存位置**（GPU HBM、主机 DRAM、本地 NVMe、远端内存池）与**调度策略**（哪些前缀复用、何时预取、何时驱逐、如何保证一致性）。Mooncake 等“KV cache 中心”架构把 KV 当作集群级资源来调度：prefill 与 decode 不再一一配对，而是围绕 KV 的位置与命中率来放置请求。本单元回答：KV 有多大、多久能传完、传输如何被计算隐藏、缓存命中与驱逐如何决定收益、以及协议与一致性在哪里会失效。

学完本单元，你应能：

1. 推导 MHA/GQA/MLA 的 KV 体积，并估算不同上下文与批量下的传送时间与所需带宽。
2. 写出传输与 prefill 分块的重叠条件，解释为什么“总带宽够”不等于“TTFT 不增加”。
3. 解释直传、缓存池与多级缓存（HBM/DRAM/SSD）的取舍，计算命中率带来的 prefill 节省。
4. 说明 RDMA、NVLink/NVSHMEM、NIXL 等传输路径的适用域，以及分页布局、TP 度不同时的重排问题。
5. 设计或诊断缓存驱逐与一致性策略，识别“传输可忽略”“缓存越大越好”“命中率只看 LRU”等误区。

## 先修与直觉

先修：读 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) 理解两池与 KV 交接点；读 [KV Cache 容量](unit:sys.inf.kv.capacity) 与 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging) 掌握 KV 字节、分页块表与引用计数；读 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache) 中的 [分层 KV 缓存与 Offload](unit:sys.inf.kvcache.tiered) 理解单机 HBM→DRAM→SSD 的层级策略；网络与拓扑读 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)、[NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink) 与 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)；前缀共享语义见 [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix)。

直觉图像：把 KV 想成一批体积巨大的冷链货物。GPU HBM 是每家门店的冷柜（最快但容量有限），主机 DRAM 是区域仓库，本地 SSD 是后仓，远端内存池是中心仓，RDMA/NVLink 是货车，路由器/调度器是货运调度。命中前缀相当于“这件货已经在你门店或附近仓库”，不用再从头生产（prefill）；但没有货车把它在需要之前送到，门店再大也白搭。直觉的边界：KV 不是普通可互换货物——它和模型版本、tokenizer、层数、KV 头数、分页布局、TP 切分绑定；它也不是“取回就能用”的只读文件，传输时要写入目标引擎的块表、处理并发写与引用计数，且 decode 每一步都在读取它。

## 定义、符号与假设

**定义（KV 字节）**：对使用 MHA/GQA 的 Transformer，每 token 全层 KV 字节为

$$
K_{\mathrm{tok}} = L\cdot 2\cdot H_{kv}\cdot d_h\cdot b_{kv},
$$

其中 $L$ 为层数，$H_{kv}$ 为 KV 头数，$d_h$ 为头维度，$b_{kv}$ 为 KV 元素字节数（BF16 为 2，FP8 为 1），系数 2 来自 K 与 V 两份。对 MLA（如 DeepSeek-V3），每 token 每层缓存压缩潜在向量（512 维）与解耦 RoPE 键（64 维），BF16 共 $(512+64)\times2=1{,}152$ B；61 层约 68.6 KiB/token（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）。

**定义（传输时间）**：把 $V_{\mathrm{KV}}$ 字节从源端送到目的端（扣除源端计算、编码与协议开销）的纯传输时间可写为

$$
t_{\mathrm{xfer}} \approx \alpha_{\mathrm{xfer}} + \frac{V_{\mathrm{KV}}}{\mathrm{BW}_{\mathrm{xfer}}},
$$

其中 $\alpha_{\mathrm{xfer}}$ 包含建连、握手、内存注册与完成通知的固定开销；$\mathrm{BW}_{\mathrm{xfer}}$ 是有效单向带宽（不是网卡标称的双向合计）。

**定义（KV 缓存中心）**：把多台 GPU 的空闲 HBM、主机 DRAM 与 SSD 组织成可按前缀寻址的共享 KV 池，由调度器根据请求前缀、缓存位置与负载决定在哪里 prefill、在哪里 decode、以及搬运哪些前缀块；prefill 与 decode 不必来自同一对实例，KV 可被多个请求复用。

| 符号 | 含义 | 本文算例 |
| --- | --- | --- |
| $L,H_{kv},d_h$ | 层数、KV 头数、头维度 | 80、8、128；MLA 61、512+64 |
| $b_{kv}$ | KV 每元素字节 | BF16 取 2 |
| $n$ | 序列长度（token） | 32K、128K |
| $K_{\mathrm{tok}}$ | 每 token 全层 KV 字节 | 320 KiB（70B GQA） |
| $V_{\mathrm{KV}}$ | 单请求 KV 总字节，$n K_{\mathrm{tok}}$ | 32K 为 10 GiB |
| $c$ | 分块流水中的 chunk 大小（token） | 2048、4096 |
| $\mathrm{BW}_{\mathrm{xfer}}$ | 有效传输带宽 | 50 GB/s（单 400G 端口）；400 GB/s（8 端口） |
| $h$ | 前缀缓存命中比例 | 0、0.7、0.9 |
| $\mathrm{BW}_{\mathrm{eff}}$ | 单 GPU 有效 HBM 带宽 | 取 3.36 TB/s（峰值 4.8 TB/s 的 70%） |
| $P_{\mathrm{eff}}$ | 单 GPU 预填充有效算力 | 假设 400 TFLOP/s |

**硬件与口径假设**：H200 规格取 141 GB HBM3e、4.8 TB/s（[H200 产品页](source:h200-page)，官方文档，2026）；NVLink 单向约 450 GB/s（[NVLink 产品页](source:nvlink-page)，官方文档，2025）；400 Gb/s 端口理论单向 50 GB/s（[InfiniBand 产品页](source:infiniband-page)，官方文档，2025）；RDMA 语义见 [RDMA 编程指南](source:rdma-docs)，官方文档，2025。400 TFLOP/s 有效算力是**假设值**；实际带宽与延迟取决于 PCIe/NVLink/IB 代际、GPUDirect RDMA 是否开启、消息大小、并发连接与拥塞。下文的时延估算忽略协议栈细节，用于比较数量级。

## 机制推导：从字节数到传输—缓存协同

### KV 体积：线性增长与 MLA 的结构性压缩

由 $K_{\mathrm{tok}}$ 公式，KV 体积对层数 $L$、KV 头数 $H_{kv}$、头维 $d_h$、上下文 $n$ 都线性增长，对并发序列数也线性增长。以 70B GQA 为例：

- $n=32{,}768$：$V=L_{\mathrm{in}}K_{\mathrm{tok}}=32{,}768\times327{,}680=10{,}737{,}418{,}240$ B $=10$ GiB。
- $n=131{,}072$：$V=40$ GiB。
- 32 条 128K 请求并发：$32\times40=1{,}280$ GiB $=1.25$ TiB（全集群总量；按 TP=8 分摊到 8 卡时，每卡每请求约 5 GiB，但 batch 32 时每卡 KV 约 160 GiB，已超过 141 GB 的 HBM，必须靠更大 TP/CP、减少并发或 offload）。

如果同样 61 层采用 GQA（8 KV 头、头维 128、BF16），每 token 为 $61\times2\times8\times128\times2=244$ KiB；MLA 的 68.6 KiB 约为其 $1/3.56$。同样 128K 上下文，GQA 61 层约 30.5 GiB，MLA 约 8.6 GiB（80 层 GQA 则是 40 GiB）。MLA 的压缩来自“缓存共享潜在向量而非每头 K/V”，它把每 token 体积降了一个量级中的一部分，却并不改变“随上下文线性增长”的本质。线性增长的直接后果是：**传输时间的下界 $V_{\mathrm{KV}}/\mathrm{BW}$ 也随上下文线性增长**；而 prefill 计算量约 $2Pn$，也是线性（长上下文时注意力二次项更占主导），于是“每 token 的传输/计算比”大致由模型结构、精度与链路带宽决定，而不是由上下文长度单独决定。

### 传输时间与重叠：什么时候会抵消分离收益

若 prefill 计算完整个提示后才开始传输，且传输时间不能与任何其他工作重叠，则这条请求的 TTFT 至少增加 $t_{\mathrm{xfer}}$。更一般地，若传输能与 prefill 分块或已有的 decode 工作重叠 $W_{\mathrm{overlap}}$，暴露延迟为

$$
t_{\mathrm{exp}} \approx \max(0,\, t_{\mathrm{xfer}} - W_{\mathrm{overlap}}) + \alpha_{\mathrm{xfer}}.
$$

Prefill 分块是最常用的重叠方式：把 $L_{\mathrm{in}}$ 切成 $m$ 块、每块 $c$ 个 token，算完一块就传它的 KV，同时算下一块。若忽略启动与对齐，条件为“每块的传输时间不超过每块的计算时间”：

$$
\frac{c\,K_{\mathrm{tok}}}{\mathrm{BW}_{\mathrm{xfer}}} \le \frac{2P\,c}{t_p P_{\mathrm{eff}}}
\quad\Longleftrightarrow\quad
\mathrm{BW}_{\mathrm{xfer}} \ge K_{\mathrm{tok}}\cdot\frac{t_p P_{\mathrm{eff}}}{2P}.
$$

有趣的是 $c$ 被约掉了：条件只取决于每 token 的 KV 与每 token 的 prefill 计算之比。代入 70B、BF16、TP=4、$P_{\mathrm{eff}}=400$ TFLOP/s：每 token prefill 时间 $2P/(t_p P_{\mathrm{eff}})=140\times10^9/(1.6\times10^{15})=87.5\ \mu\mathrm{s}$；每 token KV 327,680 B，故所需带宽下界约 $327{,}680/87.5\times10^{-6}\approx3.7$ GB/s。单 400G 端口 50 GB/s 远高于此，因此**只要 prefill 真的在满速计算，KV 传输可以完全藏在 prefill 分块之后**；暴露的主要是最后一块的传输时间 $cK_{\mathrm{tok}}/\mathrm{BW}$ 加固定延迟。$c$ 选小可降低尾暴露，但块太小会增加 prefill 启动/同步开销与调度碎片；典型实现按几百到几千 token 切块。

但这个条件在两种情况下会失效。第一，**prefill 被缓存命中大幅缩短**：若 $h=0.9$，只剩 10% token 需要计算，prefill 计算时间缩到 1/10，而如果 decode 仍需完整 KV（缓存只省了计算、没省传输），暴露的传输时间相对于 prefill 反而变大。第二，**链路过慢或拥塞**：若有效带宽只有 1 GB/s，所需时间 327 µs/token 超过 87.5 µs/token，传输无法被计算掩盖，TTFT 会由传输主导。这就是“传输延迟必须隐藏在计算或流水之中，否则抵消分离收益”的定量表述；它也解释了为什么缓存中心架构不只优化“算”，还要优化“搬”和“放”：让命中前缀留在 decode 侧或贴近 decode 的缓存层，只搬增量，才能同时省计算与省传输。

### 多级缓存：命中率、容量与访问延迟

设一段前缀被缓存后，命中 $h$ 比例的输入 token。若缓存直接省去这些 token 的 prefill（解码端或 prefill 端已有多级缓存副本），则有效 prefill 计算量为

$$
F_{\mathrm{pre}}^{\mathrm{eff}} = 2P\,(1-h)\,L_{\mathrm{in}},
$$

节省的 prefill 时间（TP=$t_p$）为

$$
\Delta t_{\mathrm{pre}} = h L_{\mathrm{in}}\cdot\frac{2P}{t_p P_{\mathrm{eff}}}.
$$

以 4K 前缀、70B、TP=4、$P_{\mathrm{eff}}=400$ TFLOP/s 为例：$\Delta t_{\mathrm{pre}}=4096\times87.5\ \mu\mathrm{s}=0.358$ s。若请求率 10 req/s、70% 请求共享该 4K 前缀且都能命中，则每秒节省 $0.7\times10\times0.358=2.51$ GPU·s/s，相当于约 2.5 张 GPU 的 prefill 工作量；而该前缀在 BF16 下只占 $4096\times327{,}680\ \mathrm{B}=1.34\times10^9$ B $\approx1.25$ GiB。这是缓存经济的核心：**一个热门前缀占用的容量可能换来多张 GPU 的 prefill 能力**。

但缓存容量、层级与访问延迟需要一起算。多级缓存（GPU HBM、主机 DRAM、NVMe SSD、远端池）通常按“越近越快越贵”组织：HBM 带宽 TB/s 级但容量只有几十到上百 GB；主机 DRAM 容量 0.5–2 TB、经 PCIe 5.0 或 NVLink-C2C 与 GPU 相连（PCIe 5.0 x16 理论单向约 64 GB/s）；本地 NVMe 容量数 TB、顺序读约数 GB/s；远端内存池经 RDMA 可达 50–400 GB/s 量级，但要加网络延迟。若命中分布为 $p_1,p_2,\dots$（各层），平均取回时间近似

$$
\mathbb{E}[t_{\mathrm{fetch}}] \approx \sum_i p_i \left(\alpha_i + \frac{V_{\mathrm{KV}}}{\mathrm{BW}_i}\right),
$$

其中每一层的 $\alpha_i$ 与 $\mathrm{BW}_i$ 差异很大。平均值会掩盖尾部：若 1% 的请求要回落到 SSD 或远端，而这些请求的 $\alpha_i$ 是毫秒级，P99 TTFT 会被它们主导。因此生产系统通常按 SLA 限制“可回落层”：热前缀常驻 HBM/DRAM，冷前缀只在可接受延迟时异步回填；同时用预取（在请求到达前把下一段 KV 从 DRAM 提到 HBM）来把取回时间藏进 decode 的其他步。

### Mooncake 与缓存中心：从“传 KV”到“围绕 KV 调度”

Mooncake（[Mooncake](source:mooncake)，预印本，2024）是 KV 中心架构的代表：它把 prefill 与 decode 分为独立资源池，并把 GPU 集群中闲置的 CPU DRAM 与 SSD 组织成分布式 KVCache 池；一个 KVCache 感知的调度器根据请求前缀命中与负载决定 prefill 实例，传输引擎负责在实例间搬运 KV，过载时使用提前拒绝（early rejection）来保住 SLO。其论文摘要强调以 KVCache 为中心的调度与池化能提升长上下文、高负载场景下的有效请求容量；具体收益依赖其真实部署 trace、模型与硬件配置，不能直接外推为任意集群的倍数。

Mooncake 的启发不在“多了一层存储”，而在于它把调度的目标函数从“把请求发给最闲的 GPU”改成“把请求发到 KV 已经在的地方或能最快拿到 KV 的地方”。这会带来三个系统性质：

1. **拓扑与放置耦合**：前缀命中决定了 prefill 应该放哪台机器、decode 应该放哪台机器；如果命中的前缀在 A 机的 DRAM、而 decode 在 B 机，要么把请求调度到 A 附近的 decode，要么搬 KV 到 B。
2. **缓存成为一等资源**：每个 rank 的 HBM 既要放权重与激活，又要放热 KV；DRAM/SSD 池的容量、带宽与淘汰策略直接影响命中率和 goodput，而不只是“省显存”。
3. **过载保护与准入**：缓存命中降低了单请求成本，但请求量仍可能超过传输/计算能力；提前拒绝、限流与请求优先级要和缓存调度放在同一层决策，否则热点前缀会把局部实例压垮。

HiCache 系列工作走的是另一条路径：先把单实例的 KV 分层（GPU HBM→主机内存→存储），用与 radix 前缀树对应的多级目录管理；[SGLang HiCache 博客](source:sglang-hicache-blog)（官方博客，2025）介绍这一分层缓存，2026 年的 [HiCache 分布式博客](source:sglang-hicache-distributed-blog)（官方博客，2026）进一步把它扩展到 CP、PP、投机解码、统一 KV 布局与 P/D 解码侧前缀复用等并行和分离场景，重点讨论跨 rank 缓存决策一致性、KV 页分片恢复与异步传输协调。具体支持矩阵与接口随版本变化，但方向清楚：让 KV 从“每个实例的私有缓存”变成“跨并行度与分离阶段可复用的分层资源”。LMCache（[LMCache](source:lmcache-repo)，开源项目，2025）则把 KV cache 做成引擎可插拔的缓存层，支持在 HBM、主机内存、磁盘与远端存储间存取并与 vLLM 等引擎的 KV connector 集成；其具体后端与配置以仓库为准。vLLM 在 2025 年的大规模 DeepSeek 部署博客中也把 PD 分离、Wide-EP、KV 传输与缓存感知调度作为一套组合拳（[vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)，官方博客，2025），并报告了特定配置下的 2.2k tok/s/H200。

### 传输路径：P2P、缓存池与协议

KV 传输有三类典型路径：

- **Prefill 直传 Decode（P2P）**：prefill 实例算完直接经 RDMA（InfiniBand/RoCE，配 GPUDirect RDMA 避免主机拷贝）或机内 NVLink 把 KV 写到 decode 实例的 HBM。路径短、无中间副本、延迟可控；但 prefill 与 decode 必须配对（同一模型、兼容的并行度），且 KV 无法被其他请求复用。
- **经缓存池中转**：prefill 把 KV 写入共享缓存池（DRAM/SSD/远端内存），decode 按需拉取；好处是解耦、可复用前缀、可在 prefill 与 decode 之间做缓冲以吸收突发；代价是多一次写/读、需要缓存目录、元数据与一致性协议，以及额外的内存带宽与存储成本。
- **混合与流式**：热前缀走缓存池/直传，冷块走直传；或 prefill 分块算、分块写池，decode 侧在块就绪时预取并开始组装块表。后者的重叠条件就是上面的分块不等式。

协议与库层面，NVLink/NVSwitch 适合机内或同一 NVLink 域（如 8 卡机、NVL72 机柜）的点对点与多播，带宽高但域受限；NVSHMEM 提供 GPU 发起的单向通信，适合同一通信域内的细粒度搬运与 all-to-all，跨机仍需 RDMA。RDMA（InfiniBand/RoCE）是跨机主力，带宽从 50 GB/s（400G 单口）到数百 GB/s（多口），延迟在微秒到十微秒级；TCP/以太网成本低但带宽与延迟较差，通常只用于控制面或非关键回退。NIXL（NVIDIA Inference Xfer Library）[NVIDIA Dynamo 文档](source:dynamo-docs)（官方文档，2025）把点对点传输做成抽象层，底层可接 RDMA、NVLink 或共享内存，被 vLLM、TensorRT-LLM 等用于 KV connector；[vLLM 分离文档](source:vllm-disagg-doc)与 [TensorRT-LLM 分离文档](source:trtllm-disagg-doc)（官方文档，2025）展示了这种“KV 连接器 + 传输后端”的分层。无论哪种协议，工程上都要处理：内存注册（registration/pinning）、块表映射、分页布局对齐、TP 度不同时的重排（例如 prefill TP=4、decode TP=8 时，KV 头的分片方式不同，需要按头或按块 repack）、多连接并发与流控，以及失败重试与幂等。

### 驱逐与一致性：命中率与 HBM 成本的拉锯

缓存驱逐策略决定“哪些 KV 留在哪一层”，也决定命中率与显存成本。常见策略包括 LRU（最近最少使用）、LFU/频率、按前缀树子树整体淘汰、按租户配额与优先级淘汰，以及考虑容量的贪心（淘汰单位字节收益最低的块）。关键约束是：

- **引用计数与固定（pin）**：正在 prefill/decode 的请求持有的块不能被驱逐或覆盖；块表、引用计数与 copy-on-write 机制和单机分页 KV 相同，但跨实例时还要处理远端锁或租约（lease）。
- **写入策略**：全量写回到 DRAM/SSD 会消耗 PCIe/网络与存储写入带宽，并污染缓存；选择性回写（只把高复用或高价值前缀写入下一层）通常更划算。
- **准入与扫描抵抗**：一次性的长文档、随机前缀会冲刷热前缀；需要频率过滤、概率准入或专门隔离一次性请求。
- **版本与一致性**：KV 与模型权重、tokenizer、位置编码、层数、KV 头布局、量化格式强绑定；模型更新后旧 KV 必须按命名空间失效。缓存键至少包含模型版本、tokenizer 版本与租户/权限域；多副本缓存目录还要处理“目录说命中、实际块缺失或版本过期”的情况（miss 回退并修复目录）。

一个简单的成本模型：缓存占用 $C$ 字节，能带来命中率 $h(C)$ 与节省的 prefill 时间；但占用 HBM 会挤占 decode 的 KV 工作集，降低可并发批 $B$。若 $B$ 降低使每步 token 吞吐下降，goodput 可能反而下降。因此优化目标不是最大化命中率 $h$，而是最大化“命中节省的 prefill 成本 + 传输节省”减去“缓存占用导致的容量/带宽损失”。在 HBM 紧张时应把冷前缀下沉到 DRAM/SSD、只在 HBM 留热前缀与 decode 工作集；在 HBM 充裕而网络慢时，可以多留前缀以减少跨机传输。

## 算法、伪代码与复杂度

下面的骨架描述一个带分块流水与缓存目录的 KV 搬运/复用流程。输入是请求、缓存目录与两级预算，输出是命中的前缀、从哪一层取哪些块、以及 prefill/传输计划。

```text
输入: 请求 token r[0..L-1], 模型版本 v, tokenizer 版本 tok, 租户 t,
      前缀树目录（节点含块列表、所在层、版本、引用计数）,
      HBM 预算 M_hbm, 下层预算 M_low, 块大小 P_blk,
      传输带宽 BW_xfer, chunk 大小 c
输出: 命中前缀 h、缺失区间、分层计划与预计暴露延迟
1 key ← (v, tok, t, r)
2 node ← 前缀树.find_longest_prefix(key)          # 返回命中 token 数 h 与块位置
3 if node 的块版本/完整性不符: h ← 回退到最近一致前缀
4 缺失区间 ← [h, L) ；其 KV 需 prefill 计算
5 if decode 侧或目标层已有命中块: 仅把缺失/新增块放入传输计划
6 else: 传输计划 ← 命中前缀块 + 缺失区间生成的块
7 计算/搬运按 c 切块流水:
8     对每个 chunk j:
9        计算缺失区间的 KV（prefill）→ 写入本地块表
10       若块满且 BW_xfer 满足分块条件: 异步发出该块传输
11       对流式中 decode: 按块序号把已就绪块挂到 decode 块表并预取
12 计算暴露上界: 若流水完全重叠 → 最后一块传输时间 + alpha；否则整段传输
13 pin 住请求引用的块；请求完成或超时后释放引用
14 若 HBM 使用 > M_hbm:
15     按 LRU/LFU/租户配额挑 refcount=0 的候选块
16     热块选择性写到 DRAM/SSD；冷块直接丢弃；更新目录与版本
17 return 命中 h、缺失区间、传输计划、暴露延迟估计与驱逐动作
```

复杂度：前缀查找在 radix 树上与命中长度相关（最坏 $O(L)$，按块哈希可用哈希表做到近似 $O(\text{blocks})$）；传输是 $O(V_{\mathrm{KV}}/\mathrm{BW}_{\mathrm{xfer}})$ 的带宽时间；每块登记、pin/unpin 与目录更新是 $O(1)$ 加锁开销（跨实例需加租约或两阶段提交）；驱逐在按 LRU/FIFO 维护时 $O(\log N)$，若需全局最优则更贵。工程中真正的复杂度来自并发：多请求共享块时的引用计数、远端预取与本地驱逐的竞争、失败后目录与实际块不一致的修复、以及多租户配额隔离。伪代码未包含这些故障路径，但覆盖检查与误区部分会讨论其失效条件。

## 手算示例：KV 体积、传输与缓存收益

**算例一：体积与容量。** 70B GQA（$L=80,H_{kv}=8,d_h=128$，BF16）：$K_{\mathrm{tok}}=327{,}680$ B $=320$ KiB。32K 上下文：$327{,}680\times32{,}768=10$ GiB；128K：40 GiB；batch 32、128K：$32\times40=1{,}280$ GiB（全集群 KV 总量）。DeepSeek-V3 MLA：每层 $(512+64)\times2=1{,}152$ B，61 层 $=70{,}272$ B $=68.625$ KiB/token；128K 上下文 $=70{,}272\times131{,}072=9.21\times10^9$ B $=8.58$ GiB，约为 80 层 GQA 40 GiB 的 $1/4.66$。这个对照说明模型结构（MLA/GQA）与精度对传输/缓存成本有与上下文同量级的影响：在相同 128K 下，MLA 把 40 GiB 的搬运量降到 8.6 GiB，但 32 并发仍是 275 GiB 的集群级数据。

**算例二：传输时间与重叠。** 32K、70B GQA、单请求 $V=10$ GiB。单 400G 端口满值 50 GB/s：$t=10\times2^{30}/(50\times10^9)=10.74\times10^9/50\times10^9=0.215$ s $=215$ ms；8 端口满值 400 GB/s：26.8 ms。Prefill 计算（TP=4、$P_{\mathrm{eff}}=400$ TFLOP/s）：$F=2\times70\times10^9\times32{,}768=4.587\times10^{15}$ FLOP，时间 $=4.587\times10^{15}/(1.6\times10^{15})=2.87$ s。若不重叠，215 ms 占 TTFT 的 7.5%；分块流水的条件：每 token KV/50 GB/s $=6.55$ µs，每 token prefill $=87.5$ µs，满足 $6.55\le87.5$，因此每块的传输可藏在下一块计算后，暴露的只是最后一块（若 $c=2048$：$2048\times327{,}680/50\times10^9=13.4$ ms，另加握手）。但若该前缀 90% 命中，prefill 计算降到 $2.87\times0.1=0.287$ s，而 decode 仍需完整 10 GiB（若缓存不省传输），215 ms 的传输就占“prefill+传输”的 43%；此时要么把前缀缓存在 decode 侧/共享池（只搬增量 1 GiB，约 21.5 ms），要么靠更短链路与更多端口。

**算例三：缓存容量与收益。** 4K 共享前缀，70B GQA 占 $4096\times327{,}680\ \mathrm{B}=1.25$ GiB。若 1 TiB 主机 DRAM 池全部用于 4K 前缀，约可放 $1024/1.25=819$ 个不同前缀；若放 32K 前缀（10 GiB），只能放约 102 个。命中一个 4K 前缀节省 prefill 时间 $4096\times87.5\ \mu\mathrm{s}=0.358$ s（TP=4）。当 $\lambda=10$ req/s、70% 请求共享该前缀且全部命中，节省 $0.7\times10\times0.358=2.51$ GPU·s/s（相当于 2.5 张 GPU 的 prefill 工作）；而缓存只需 1.25 GiB DRAM。若改为缓存 32K 前缀、命中率 20%，节省时间 $0.2\times10\times(32{,}768\times87.5\ \mu\mathrm{s})=0.2\times10\times2.87=5.74$ GPU·s/s，但每个前缀占 10 GiB、且需 215 ms 传输；是否值得取决于复用次数与传输能否藏住。

**算例四：命中率对 goodput 的非线性。** 假设某 prefill 池有 10 张等效 GPU、每请求需 1 个 GPU·s 的前缀计算，缓存命中率 $h$ 把需求降到 $(1-h)$。无命中时池容量 10 req/s（忽略排队）；命中率 50% 时容量约 20 req/s，90% 时约 100 req/s——但前提是**传输、decode 池与缓存查找/带宽能跟上**。如果传输或 decode 先饱和，继续提高 $h$ 的收益会被限制；这就是“缓存不是越大越好，而是要与带宽、decode 容量和 SLO 联立”的原因。

## 变体、对比与权衡

| 方案 | 路径 | 前缀复用 | 额外延迟/成本 | 适用场景 | 主要失效 |
| --- | --- | --- | --- | --- | --- |
| Prefill 直传 Decode | RDMA/NVLink 点对点 | 无（除非 decode 侧已有缓存） | 每请求一次传输；无中间存储 | 短上下文、低复用、低复杂度 | 长上下文传输大；prefill/decode 必须配对；无法复用 |
| 缓存池中转 | 写共享池/远端内存，decode 拉取 | 有，可按前缀共享 | 多一次读写；目录与一致性 | 前缀复用高、请求波动大、需要解耦 | 池带宽/容量不足；一致性/锁竞争；尾延迟回落 |
| 多级缓存（HBM→DRAM→SSD） | GPU 本地/主机/存储层级 | 有，按热度分层 | 下沉/回填带宽；驱动与页面管理 | 长上下文、多轮/Agent 会话、单机留热 KV | 冷数据回填拖慢；SSD 延迟；HBM 被缓存挤占 |
| 分布式缓存中心（Mooncake/HiCache 分布式） | 跨实例目录 + RDMA/存储池 | 有，跨实例共享 | 全局调度、租户隔离、网络与一致性 | 大规模 PD、多实例、热门系统提示 | 目录热点、网络拥塞、版本失效与租户泄露 |

| 传输路径 | 典型域 | 带宽量级 | 延迟量级 | 适用与限制 |
| --- | --- | --- | --- | --- |
| NVLink/NVSwitch | 机内/同一 NVLink 域 | 每 GPU 双向 900 GB/s（Hopper），新代际更高 | 微秒级或更低 | 机内 KV 直传、all-to-all；跨机不可用 |
| NVSHMEM（GPU 发起） | 同一通信域 | 取决于底层 NVLink/RDMA | 低 | 细粒度单向通信；跨域需 RDMA，生态与调试复杂 |
| RDMA（IB/RoCE + GPUDirect） | 跨机 | 50 GB/s 每 400G 端口，多口叠加 | 微秒到十微秒 + 协议 | 生产 PD 主力；需注册内存、流控与拥塞管理 |
| TCP/以太网 | 控制面或回退 | 10–100 Gb/s 级 | 毫秒级或更高 | 配置简单、成本低；不适合大 KV 的稳态搬运 |
| NIXL 等传输抽象 | 多底层（RDMA/NVLink/SHM） | 随底层 | 随底层 | 引擎解耦与可移植；需核对版本支持与性能上限 |

选择建议：若请求前缀复用低、上下文短，直传最简单；若存在系统提示、多轮对话、共享文档等高频前缀，或 prefill/decode 需要独立扩缩，缓存池/多级缓存收益明显；若跨机、长上下文且热前缀多，需要“分布式目录 + RDMA + HBM 留热”的组合，并为一致性、隔离和尾延迟付出工程成本。

## 常见误区、反例与失效条件

1. **误区：KV 传输只是“几百 MB 的拷贝”，可以忽略。** 70B GQA 的 32K 请求是 10 GiB，128K 是 40 GiB；单 400G 端口满值也要 215 ms/859 ms，8 端口 27 ms/107 ms。当 prefill 因缓存命中缩短到几十毫秒时，传输会成为 TTFT 的主要部分。忽略传输会导致 PD 分离的容量模型高估 goodput。

2. **误区：带宽够大就一定能藏住传输。** 分块重叠要求“每块传输 ≤ 每块计算”，等价于 $\mathrm{BW}_{\mathrm{xfer}} \ge K_{\mathrm{tok}} t_p P_{\mathrm{eff}}/(2P)$；若带宽低于此、或缓存命中使计算变短、或最后一块太大，暴露时间就出现。此外，链路是共享的：多个 prefill 同时传、与 EP all-to-all 或权重/激活通信争用，有效带宽远低于标称；平均带宽够不等于尾部不超标。

3. **误区：缓存命中率越高越好，缓存越大越好。** 缓存占用 HBM 会减少 decode 可用的 KV 工作集，可能降低并发批 $B$ 与 token 吞吐；冷前缀回填消耗 PCIe/网络与存储带宽；缓存目录、锁与租户隔离也有成本。应按 goodput 与 P99 TTFT 而不是单纯命中率评估，并给 HBM 留出 decode 工作集；冷数据下沉、热数据留近。

4. **误区：所有缓存层命中都可以按平均延迟估算。** 多级缓存的延迟分布高度偏斜：DRAM/SSD/远端回落的 1% 请求可能主导 P99。若把“平均取回时间”当作约束，会在长尾流量下违背 SLO。需要对每一层的命中率、带宽与尾延迟分别建模，并限制可回落层或做预取。

5. **误区：只要 token 前缀相同，KV 就可以跨实例复用。** KV 与模型版本、tokenizer、位置编码、层数、KV 头数与头维、量化格式、TP 切分布局都绑定；不同实例若 TP 度不同，KV 头的分片方式不同，需要重排或重新分块。模型更新后旧 KV 若不按命名空间失效，会产生错误输出；多租户共享前缀还可能带来提示泄露风险（见 [多租户隔离与配额](unit:sys.inf.reliability.tenant)）。缓存键与一致性协议必须把这些维度纳入。

6. **误区：驱逐用 LRU 就够了。** LRU 对一次性长文档或“扫描式”流量没有抵抗力，会把热前缀冲刷掉；前缀树以子树为单位共享，逐块淘汰可能破坏引用与共享；多租户下还需按配额/优先级公平淘汰。实际系统常用 LRU/LFU/优先级/准入组合，并 pin 住活跃请求的块；只测命中率不测尾延迟与公平性，会掩盖负载不均。

7. **误区：缓存池只是“省显存”，不影响计算。** Mooncake 类架构把调度目标改为围绕 KV 位置：命中的前缀决定 prefill 放哪、decode 放哪、传输走哪条路径；缓存目录与负载信息的准确性直接决定调度质量。若目录过期或缓存位置信息不准，调度器可能把请求发到“看似命中”的实例，引发回退、重算与额外传输，反而比不用缓存更慢。

## 2024 年后的前沿与开放问题

- **KV 中心与池化架构**：Mooncake（[Mooncake](source:mooncake)，预印本，2024）提出以 KVCache 为中心的 PD 分离、分布式 KVCache 池与调度器，把 GPU/CPU DRAM/SSD 纳入统一缓存资源；2026 年的 [MonoKV](source:monokv-2026)（预印本，2026）探索 SuperPOD 级统一 KV 池，[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（预印本，2026）把 KV 容量/带宽的系统方法做了综述。这些工作把 KV 从“显存里的中间状态”提升为集群级内存层级的一部分。
- **分布式缓存层与引擎集成**：LMCache（[LMCache](source:lmcache-repo)，开源项目，2025）提供引擎可插拔的 KV 缓存层，支持多级存储与跨实例共享；SGLang 的 HiCache 从单实例分层扩展到 CP/PP、P/D 与统一 KV 布局等并行/分离场景（[HiCache 博客](source:sglang-hicache-blog)，2025；[HiCache 分布式博客](source:sglang-hicache-distributed-blog)，2026）；vLLM 的大规模服务博客把 PD、Wide-EP、KV 传输与缓存感知调度作为组合（[vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)，官方博客，2025）。这些材料的共同趋势是：KV connector 与传输库（如 NIXL）标准化，缓存层不再绑死某个引擎。
- **传输库与编排层**：NVIDIA Dynamo 文档（[Dynamo 文档](source:dynamo-docs)，官方文档，2025）与 vLLM/TensorRT-LLM 的分离文档把 KV 传输抽象为可插拔连接器，底层走 RDMA、NVLink 或共享内存；[vLLM 分离文档](source:vllm-disagg-doc) 与 [TensorRT-LLM 分离文档](source:trtllm-disagg-doc)（官方文档，2025）提供了具体配置入口。工程竞争从“有没有 PD”转向“缓存命中、传输重叠、跨实例一致性与多租户隔离做得如何”。

开放问题：在 HBM、DRAM、SSD 与远端池之间，如何按命中率、尾延迟与 goodput 自动分层与预取，而不是靠静态阈值？跨实例共享 KV 如何做到既高命中又满足租户隔离与安全（缓存键、权限与侧信道）？前缀 KV 与模型权重/量化版本/并行布局升级如何无损迁移或快速失效？长上下文与稀疏注意力下，是否只应缓存被读取的 KV 子集，从而改变“KV 体积线性”的假设？KV 池与 PD-Mux、EP all-to-all、长上下文 CP 的带宽如何统一调度以避免互相挤占？这些问题需要真实生产 trace、可复现实验与端到端基准，公开结果仍多来自特定模型与集群。

## 自测与面试追问

以下 5 题由概念到设计递进，用于自测，不是企业真题。

**1. 概念：为什么说 PD 分离后 KV 传输会成为新瓶颈？举一个数量级。** Prefill 与 decode 分开后，请求历史 KV 必须跨节点/跨池到达 decode 端；70B GQA（80 层、8 KV 头、128 维、BF16）每 token 320 KiB，32K 为 10 GiB、128K 为 40 GiB；单 400G 端口满值 50 GB/s 下分别约 215 ms 与 859 ms。当 prefill 被缓存命中缩短、或并发很高时，传输与网络争用会直接进入 TTFT 与 goodput。

**2. 计算：32K、70B GQA、BF16、TP=4、$P_{\mathrm{eff}}=400$ TFLOP/s、$P=70$B，prefill 计算时间、每 token KV 传输时间（50 GB/s）与重叠条件？** $F=2\times70\times10^9\times32{,}768=4.587\times10^{15}$ FLOP；时间 $4.587\times10^{15}/(4\times400\times10^{12})=2.87$ s；每 token 传输 $327{,}680/50\times10^9=6.55\ \mu\mathrm{s}$，每 token prefill $2P/(4\times400\times10^{12})=87.5\ \mu\mathrm{s}$；$6.55\le87.5$，分块流水可隐藏传输，暴露主要是最后一块（$c=2048$ 时约 13.4 ms）与握手；所需带宽下界约 3.7 GB/s。若缓存命中 90%，prefill 降到 0.287 s，整段 215 ms 传输的占比会升到 43%。

**3. 计算：4K 共享前缀在 70B GQA（BF16）下占多少字节？命中节省多少 prefill 时间（TP=4）？若 10 req/s 中 70% 命中，相当于省多少 GPU？** $4096\times327{,}680=1.342\times10^9$ B $\approx1.25$ GiB；节省时间 $4096\times87.5\ \mu\mathrm{s}=0.358$ s；每秒节省 $0.7\times10\times0.358=2.51$ GPU·s/s，约 2.5 张 GPU 的 prefill 工作量，而缓存只占 1.25 GiB DRAM。

**4. 对比：直传、缓存池与多级缓存各自何时更合适？** 直传无中间副本、延迟可控，适合短上下文与低复用，但无法复用且要求 prefill/decode 配对；缓存池可按前缀共享、解耦两池并吸收突发，适合高复用与波动负载，但要付出一次写读、目录与一致性成本；多级缓存（HBM→DRAM→SSD/远端）适合长上下文/多轮会话，用容量换命中，但要处理回填带宽、尾延迟、驱逐与 HBM 被缓存挤占。选择应以 goodput、P99 与成本联立评估。

**5. 设计：一个 PD 分离集群在长上下文流量下 TTFT 高、解码池利用不足，你会怎么排查 KV 相关瓶颈？** 先量 KV 体积与传输时间（$V=nK_{\mathrm{tok}}$ 与 $t=V/\mathrm{BW}$），确认是否因最后一块/握手暴露；再看缓存命中率与命中分布（HBM/DRAM/SSD/远端）及 P99 回填；检查传输是否与 prefill 分块、decode 预取重叠，是否与 EP all-to-all/其他请求争用链路；检查是否因为前缀命中只省计算但不省传输（缓存位置与 decode 不在一侧），或因为 HBM 被前缀缓存挤占导致 decode 批下降；评估将热前缀放到 decode 侧/共享池、只搬增量、提高端口/多网卡、调整 chunk 大小与预取；最后用 goodput、TTFT/TPOT P90/P99 和 GPU 利用率验证，并核对目录一致性与版本失效。

## 参考资料

- [Mooncake](source:mooncake)：预印本（2024）；KVCache 中心的 PD 分离、多级缓存池与调度。
- [LMCache](source:lmcache-repo)：开源项目（2025）；引擎可插拔的 KV 缓存层与多级存储存取。
- [SGLang HiCache 分布式博客](source:sglang-hicache-distributed-blog)：官方博客（2026）；HiCache 扩展到多并行度与分布式服务。
- [SGLang HiCache 博客](source:sglang-hicache-blog)：官方博客（2025）；分层 KV 缓存的设计与开销。
- [vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)：官方博客（2025）；PD、Wide-EP 与 KV 传输/缓存感知的生产组合（特定配置报告 2.2k tok/s/H200）。
- [vLLM 分离文档](source:vllm-disagg-doc)：官方文档（2025）；KV connector 与分离部署配置。
- [TensorRT-LLM 分离文档](source:trtllm-disagg-doc)：官方文档（2025）；disaggregated serving 与 KV 传输连接器。
- [NVIDIA Dynamo 文档](source:dynamo-docs)：官方文档（2025）；推理编排与传输抽象。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)：技术报告（2024）；MLA 缓存维度，用于 KV 体积对照。
- [RDMA 编程指南](source:rdma-docs)：官方文档（2025）；RDMA 语义与内存注册。
- [KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026）；KV 容量/带宽的系统综述。
- [MonoKV](source:monokv-2026)：预印本（2026）；SuperPOD 统一 KV 池。
- [H200 产品页](source:h200-page)：官方文档（2026）；HBM 容量与带宽算例口径。

## 覆盖检查与边界

本单元覆盖了知识数据中的四条要点：① KV cache 体积随层数、KV 头数、头维与上下文线性增长，长上下文/多并发可达数 GB 至数十 GB，需高带宽 RDMA/NVSHMEM 传输与流水重叠（$K_{\mathrm{tok}}$ 公式、70B/MLA 算例、分块重叠条件与传输路径表）；② Mooncake 把 KV 作为 GPU/DRAM/SSD 多级缓存统一调度并复用历史前缀（Mooncake 架构、Hit 率与容量收益算例，并介绍 LMCache/HiCache 分布式）；③ 传输延迟必须隐藏在计算或流水之中，否则抵消分离收益（暴露时间公式与缓存命中后的反例）；④ 缓存驱逐与一致性策略决定命中率与显存成本（pin/引用计数、选择性回写、版本/租户键、LRU/LFU 局限）。边界：单机内的 KV 容量、分页、前缀缓存数据结构与驱逐/稀疏保留归 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；PD 两池的容量配比与 goodput 归 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；请求路由、弹性扩缩与多实例调度归 [路由、弹性与多实例调度](unit:sys.inf.distributed.routing)；跨机 all-to-all/EP 通信与 MoE 专家放置归 [MoE 推理与专家并行](topic:sys.inf.moe)；长上下文序列并行与分块流水归 [长上下文并行与分块流水](unit:sys.inf.distributed.context)。本单元不展开引擎内部实现、文件系统/存储硬件选型与具体协议栈调优。
