---
uid: sys.hw.storage.caching
kind: unit
title: "缓存、打包与预取调度"
description: "聚焦 OS page cache、预取与 LRU/LFU 淘汰、检查点本地暂存与异步上传、KV/offload 命中率与多租户公平性，并划清 token packing 与 KV 管理的边界。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一份数据第二次读取时，若命中操作系统 page cache，延迟可从数百微秒降到微秒级；同一份 70B 检查点若先写本地 NVMe、再后台上传对象存储，训练停顿可从 98 秒降到不足 1 秒；同一段 KV 前缀若命中显存或主机缓存，多轮请求就不必重算。**缓存**用“小容量、低延迟”的层级承接“大容量、高延迟”的数据访问；**预取与淘汰调度**决定哪些数据值得留在缓存、何时提前搬、缓存满时牺牲谁。

缓存不是“多放一份数据”这么简单。OS page cache 会被大文件扫描、检查点写入和数据集读取互相挤占；LRU 在顺序扫描/突发访问下会污染缓存；显存 KV cache 的淘汰策略会影响推理命中率；检查点异步暂存要同时处理一致性、持久性与训练停顿。多租户共享同一节点/存储时，一个租户的扫描或大上传可能让另一个租户的缓存命中率骤降。本单元把“OS page cache、显存/内存 KV 与 offload 的命中率、检查点打包与本地暂存、LRU/LFU 与多租户公平性”放在同一套缓存/预取框架下讨论；**token packing 属于数据管线，KV 缓存的管理与淘汰策略属于推理系统**，本单元只讲与存储层级交互的命中率、预取和暂存，不重复它们的算法。

学完本单元，你应能：

1. 解释 page cache、pinned buffer、本地 NVMe 暂存、显存/DRAM/SSD KV 层的容量/延迟/命中率角色，写出有效访问时间与命中率公式。
2. 推导 70B 检查点大小、本地暂存停顿、异步上传带宽与重启时间，说明“快照完成”与“持久提交”的区别。
3. 比较 LRU、LFU、2Q/ARC 等淘汰策略与预取/准入控制，在多租户共享下分析命中率、内存占用与公平性。
4. 说明 KV/权重 offload 中命中率、预取深度与 miss 惩罚如何决定平均延迟，并划清 token packing（归数据管线）与 KV 管理（归推理系统）的边界。
5. 识别“page cache 总是有益”“LRU 总是最优”“异步检查点不会有停顿/一致性问题”“本地 NVMe 暂存即持久”等误区。

## 先修、直觉与边界

先修是 [操作系统](topic:fnd.eng.os) 中的页缓存、脏页回写、`mmap`、`fsync` 与文件描述符；[存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 中的容量/带宽/延迟层次；[数据加载管线与预取](unit:sys.hw.storage.dataloading) 中的预取队列与缓冲内存；以及 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding) 中的顺序读与对象存储语义。若对 GPU–存储直通不熟，可参考 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。

把缓存想成仓库入口的“热料架”：常用零件（热样本、KV 前缀、优化器状态）放架上，取用快；不常用的放后面冷库（DRAM/NVMe/对象存储）；架子满了要决定扔掉谁（淘汰）；看到下一个工位可能马上要用的零件，提前摆上（预取）；但如果有别人的大件货物堵在门口（租户扫描、检查点上传），你的热料可能被挤掉。检查点则像“先把手头状态拍进本地保险柜（NVMe 暂存），再慢慢寄到总仓（对象存储）”；保险柜快，但只是一台机器的；总仓慢，但持久、可被所有节点读取。

这个直觉有四个边界。第一，**缓存不提高持久存储带宽**，只把一部分访问变成更快的命中；miss 仍要访问慢层，而且 miss 惩罚可能很大。第二，**缓存有效性取决于工作集与访问模式**：顺序扫描、一次性大文件、随机访问会让 page cache 收益不同；LRU 对循环扫描、突发流量的表现不好。第三，**检查点异步暂存有两段**：GPU→CPU/本地 NVMe 的暂存停顿，以及本地→对象存储的后台上传；前者短，后者决定持久提交延迟，不能混为一谈。第四，**边界要清楚**：token packing（把多条样本拼到上下文长度）的算法、注意力隔离与配比语义归 [数据预处理与加载系统](topic:sys.train.data)；KV 缓存的分页、前缀复用、淘汰/稀疏保留与生命周期管理归 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)，本单元只从缓存命中率与存储 I/O 角度解释其与 page cache/offload 层的交互。

本单元聚焦缓存层次、page cache、预取/淘汰调度、检查点打包（分片/格式）与暂存、异步上传、命中率与多租户公平性。存储层次与 offload 条件在 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；数据加载 worker/预取队列在 [数据加载管线与预取](unit:sys.hw.storage.dataloading)；分片/流式格式与并行文件系统在 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；GDS、CXL 与 KV/权重分层 I/O 细节在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。检查点间隔、MTBF/goodput、故障与弹性策略归 [集群调度、容错与检查点](topic:sys.train.cluster)；优化器状态精度归 [混合精度与优化器状态](unit:sys.train.memory.mixed)。本单元不重复这些内容。

## 定义、符号与假设

**定义（缓存与预取）。** 缓存是把慢层数据复制到快层、并按某种策略保留的机制；命中（hit）表示访问的数据在快层，未命中（miss）需要从慢层读取并可能回填。预取是在访问发生前把数据搬到快层；淘汰是在容量不足时选择牺牲对象；准入控制（admission）决定新数据是否值得进入缓存。OS page cache 以页为单位缓存文件内容，脏页在回写前仍在内存；`O_DIRECT` 绕过 page cache，直接读写用户缓冲区（常与 GDS 配合）；pinned memory 是页锁定的主机内存，用于异步 H2D/D2H。

**定义（检查点暂存与打包）。** 检查点“打包”指把训练状态按分片/分片内格式序列化为文件或对象，附带 manifest（全局步数、分片键、大小、校验和、并行配置、RNG、数据游标等）。暂存是把状态先写入一个快速但可能不持久的层（pinned CPU buffer 或本地 NVMe），再异步上传到持久层（对象存储或并行文件系统）。注意：这里的“打包”是 checkpoint packaging，不是 token packing。

**符号。** 缓存命中率 $h=N_{\text{hit}}/(N_{\text{hit}}+N_{\text{miss}})$；快层/慢层访问延迟 $T_{\text{fast}}$、$T_{\text{slow}}$，有效平均延迟 $T_{\text{eff}}=hT_{\text{fast}}+(1-h)T_{\text{slow}}$（忽略回填与排队）；缓存容量 $C_{\text{cache}}$、工作集大小 $W_{\text{ws}}$；页大小 $P$（通常 4 KiB）；检查点状态字节 $S$；每 rank 分片 $s_r=S/R$；本地暂存停顿 $C_{\text{stage}}$；上传带宽 $B_{\text{upload}}$；检查点间隔 $\tau$；重启时间 $T_{\text{restart}}$；集群平均无故障时间 $M$。

**假设。** page cache 按页管理、命中时无磁盘 I/O；缓存命中率在稳态下可估；检查点不压缩、不去重、不含梯度（除特别说明）；本地 NVMe 聚合带宽为可持续值；对象存储支持强 read-after-write 与 multipart（[Amazon S3 用户指南](source:s3-docs)，2025，官方文档）；KV 的命中率按访问前缀/页统计，miss 惩罚由下游链路决定。若启用压缩、去重、低精度优化器或内容寻址，字节数会变化。

**缓存层次与角色：**

| 层次 | 典型容量 | 访问延迟量级 | 缓存对象 | 命中/替换特点 |
| --- | --- | --- | --- | --- |
| GPU HBM | 80–180 GB/GPU | 数百 ns | 热权重、激活、活跃 KV、当前 batch | 容量最稀缺；显存分配器/框架管理，KV 分页策略归推理系统 |
| pinned CPU buffer | 每节点数十–数百 GB（受配额） | 约 100 ns + PCIe | 待 H2D/D2H 的 batch、检查点暂存块 | 页锁定不可换出；需双缓冲与显式释放 |
| OS page cache | 剩余主机内存（动态） | 微秒级（命中） | 数据集分片、元数据、权重文件 | LRU/clock 近似；受扫描/写入污染 |
| 本地 NVMe 暂存 | 每节点数 TB–数十 TB | 数十–数百 µs | 检查点 shard、冷 KV/权重、分片缓存 | 顺序写/读快；节点故障丢失；空间需保留策略 |
| CPU DRAM KV/offload | 每节点数百 GB–TB | 约 100 ns（本地） | 冷 KV 前缀、优化器分片 | 受 PCIe/CXL 带宽约束；容量/命中率权衡 |
| SSD KV/对象存储 | TB–PB | 数百 µs–数十 ms | 更冷 KV、检查点归档、数据集分片 | 容量大、带宽低；miss 惩罚大；一致性/版本管理 |

## 推导：命中率、page cache 与检查点写模型

### 1. 命中率与有效延迟

对两级缓存，忽略回填与排队时

$$
T_{\text{eff}} = h\,T_{\text{fast}} + (1-h)\,T_{\text{slow}}
= T_{\text{slow}} - h\,(T_{\text{slow}}-T_{\text{fast}}).
$$

例如 $T_{\text{fast}}=0.1$ ms（page cache 命中）、$T_{\text{slow}}=5$ ms（NVMe/远端读），$h=0.9$ 时 $T_{\text{eff}}=0.1\times0.9+5\times0.1=0.59$ ms，虽然命中率 90%，平均延迟仍接近 0.6 ms；若 $h=0.99$，平均约 0.149 ms。若多级（HBM → DRAM → SSD），则

$$
T_{\text{eff}} = \sum_i h_i\,T_i,
$$

其中 $h_i$ 是在第 $i$ 层命中的比例（含从更上层 miss 后的条件概率），$T_i$ 为该层访问时间；miss 惩罚 $T_{\text{slow}}-T_{\text{fast}}$ 越大，命中率对平均延迟越敏感。**命中率不是唯一指标**：高命中率仍可能因少量昂贵 miss 拖慢尾延迟（P99）；多租户公平性也取决于 miss 的分布，而不只是平均值。

### 2. Page cache 的收益与污染

page cache 命中一次 4 KiB 页的成本约微秒级，miss 要读 NVMe/网络（数十 µs–ms）；对大块顺序读，内核还会预读（readahead）。但 page cache 有代价：

- **占用内存**：缓存越大，留给 worker、数据集副本、GPU 驱动与页表的内存越少；容器内存上限下可能触发回收/抖动。
- **污染**：一次性读取大权重、检查点写入、日志/压缩包扫描会把热样本/元数据页挤出去；多租户共享主机时更明显。
- **写回**：脏页在回写前占内存；同步 `fsync` 或检查点写入会带来突发 I/O，挤占读带宽。
- **绕过**：`O_DIRECT` 绕过 page cache，适合大块顺序流式与 GDS 直通；对重复读的小块，page cache 通常更有利；未对齐的小块 `O_DIRECT` 可能更慢。

一个常用的工作集判断是：若活跃访问的字节 $W_{\text{ws}}$ 远大于可用 page cache $C_{\text{cache}}$，且访问随机，则命中率低、抖动大；若 $W_{\text{ws}}\ll C_{\text{cache}}$，page cache 可显著降低延迟。顺序扫描时即便 $W_{\text{ws}}$ 大，预读也能让吞吐接近存储带宽，但缓存不一定“留住”数据。

### 3. LRU、LFU 与准入控制

- **LRU**：淘汰最久未使用的对象，适合有时间局部性的访问；实现简单，但顺序扫描/大文件会冲刷缓存（scan pollution）。
- **LFU**：淘汰访问频率最低的对象，适合热点稳定、访问频率差异大的负载；对一次性热点/访问模式变化反应慢，需要衰减计数。
- **2Q/ARC**：把“最近访问”和“多次访问”分池，减少扫描对热数据的污染；实现更复杂，参数需调。
- **随机/FIFO**：简单、少元数据；命中率通常不如 LRU/LFU，但尾延迟/公平性有时更可预测。

在 page cache 层，内核通常用 LRU 近似（如 clock）；在应用层（分片缓存、KV 页缓存、检查点暂存）需要自定义策略。多租户共享时，**全局 LRU 会把一个租户的扫描转嫁给另一个租户的命中率**；需要按租户配额、预留（reservation）或加权公平（如按租户分区、每租户独立 LRU、或带权重的准入/淘汰）来保证公平性。公平性不仅是“平均命中率”，还包括租户的尾延迟与容量使用上界。

### 4. 检查点大小与打包

对 BF16 权重 + FP32 Adam（$m$、$v$、master 各 4 字节）且不保存梯度：每参数 $2+12=14$ 字节；70B 时

$$
S = 70\times10^9\times14 = 9.8\times10^{11}\ \text{B} = 980\ \text{GB}.
$$

若计入 BF16 梯度（2 字节/参数），$S=1.12$ TB。按 $R$ 个 rank 分片，每 rank $s_r=S/R$；$R=512$ 时 1.914 GB/rank，64 节点（每节点 8 卡）每节点约 15.3 GB。打包格式应支持按分片并行写、附带 manifest 与校验和、在加载时可按新并行度重分片（如 PyTorch DCP 的 ShardedTensor/DTensor 与 load-time resharding）；只存权重或只存单个大文件会失去优化器状态/可重分片/并行写能力（[PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)，2025，官方文档）。

### 5. 暂存停顿、异步上传与重启

若先写本地 NVMe，再后台上传，训练停顿近似为

$$
C_{\text{stage}} \approx
\max\!\left(
\frac{s_r}{B_{\text{PCIe}}},
\frac{N_{\text{rank/node}}\,s_r}{B_{\text{node}}},
T_{\text{host-copy}}
\right)
+ T_{\text{barrier}} + T_{\text{manifest}}.
$$

仍以 512 rank、64 节点、每节点 4 块 7 GB/s NVMe（聚合 28 GB/s）为例：每节点 15.3 GB 写本地约 $15.3/28\approx0.55$ s；每 rank 的 GPU→主机拷贝 $1.914/63\approx30$ ms；停顿约 0.6–1 s。之后后台上传

$$
T_{\text{upload}} = \frac{S}{B_{\text{upload}}},
$$

980 GB 在 10 GB/s 下需 98 s。要让上传不阻塞下一次检查点，需要

$$
B_{\text{upload}} \ge \frac{S}{\tau}.
$$

例如每 459 s 一次需 2.13 GB/s，每 152 s 一次需 6.45 GB/s。快照发生在训练步 $t$，但只有上传完成并写入 manifest、原子更新 `latest` 指针后才算**持久提交**；故障发生在上传途中会回退到上一个已提交检查点，因此有效丢失窗口包含上传延迟。重启的存储侧时间为 $T_{\text{read}}=S/B_{\text{read}}$（980 GB 在 100 GB/s 下 9.8 s，10 GB/s 下 98 s），再加排队、启动、初始化与重分片。若把检查点间隔当作 $\tau$、暂存停顿当作 $C$、集群 MTBF 当作 $M$，周期检查点的经典近似为

$$
\eta_{\text{ckpt}} \approx \frac{C}{\tau} + \frac{\tau}{2M},
\qquad
\tau^* \approx \sqrt{2MC},
$$

但这里的 $C$ 是训练停顿，不是上传时间；持久提交延迟与重启时间要把保护间隔整体后移（检查点间隔/MTBF/goodput 的完整策略归 [集群调度、容错与检查点](topic:sys.train.cluster)）。

### 6. KV/offload 的命中率与预取

推理/offload 场景中，KV 或权重可分布在 HBM、CPU DRAM、NVMe/SSD；若命中的访问延迟为 $T_{\text{hit}}$、未命中的访问延迟为 $T_{\text{miss}}$，平均每 token/每访问延迟为

$$
T_{\text{avg}} = h\,T_{\text{hit}} + (1-h)\,T_{\text{miss}}.
$$

这里的 $T_{\text{miss}}$ 由下层链路决定（例如主机 DRAM 经 PCIe、NVMe/SSD 读），因此**命中率与 miss 惩罚必须一起看**：若 HBM 命中 12.5 ms/token、DRAM 层 0.67 s/token、SSD 层 6 s/token，则 90%/8%/2% 的三层命中分布下平均约 $0.9\times12.5 + 0.08\times667 + 0.02\times6000 \approx 185$ ms，2% 的 SSD miss 贡献了约 120 ms，远超 HBM 命中部分。这说明分层 KV 的收益高度依赖“热前缀命中 + 预取”，而不是“有 SSD 层就一定快”；miss 惩罚的具体链路下界与 LoomKV/压缩的讨论见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。

预取深度与命中率的关系可用 Little 定律近似：若在途预取请求数为 $Q$、平均延迟 $L$、到达率 $\lambda$，则稳态 $Q\approx\lambda L$；要隐藏延迟，必须有足够的在途请求与缓冲，但请求太多会争用带宽/队列，造成排队与尾延迟。对 page cache/SSD 缓存，预取策略（顺序预读、基于访问历史、按层/按前缀）要与淘汰策略配合：预取填补的是“将要访问”的对象，淘汰保护的是“频繁访问”的对象；两者都会改变多租户的容量与公平性。

## 机制与伪代码：分层缓存、淘汰与检查点暂存

```text
输入: 访问流 (key, size), 缓存容量 C, 预取窗口 d, 淘汰策略 (LRU/LFU/2Q),
      租户配额; 检查点状态 state, 本地暂存目录, 远端前缀
1 —— 读路径缓存 ——
2  for key in 访问流:
3     if key in cache: 命中; 更新访问计数/时间; 返回
4     else:
5         若允许准入: 从慢层读 key; 按策略写入 cache
6         若 cache 超容量: 选择牺牲项 (LRU/LFU/租户配额)
7     预取: 基于顺序/历史请求 key+d..key+d+窗口, 异步读入
8 —— 检查点暂存 (写路径) ——
9  barrier(); 记录 global_step/并行配置/RNG/数据游标
10 将本地 shard 拷到 pinned buffer 或直接写本地 NVMe (4 KiB 对齐)
11 等待 staging 完成; fsync; 记录 shard 路径与 sha256
12 后台 multipart 上传到 immutable step=t/ 前缀
13 所有 shard 完成后写 manifest; 原子更新 latest (rename/PUT)
14 仅在上传完成/提交后回收旧检查点与 staging 缓冲
15 多租户: 为每租户设置缓存配额/带宽/IOPS 上限; 监控命中率与尾延迟
```

**复杂度与资源。** 缓存查找 $O(1)$（哈希/页表），LRU/LFU 维护 $O(1)$ 均摊；预取与缓存内存 $O(C_{\text{cache}})$；检查点每步/每次写 $O(S)$ 字节，空间需 $S$（含保留 $K$ 份则 $KS$）；上传队列与暂存需每节点双缓冲。失败条件：缓存淘汰抖动（working set 略大于容量）；顺序扫描冲刷热点；多租户无配额导致不公平；检查点暂存未等完成即复用缓冲导致 torn state；manifest 未最后提交导致半套检查点；本地 NVMe 故障/空间不足；对象存储限流/重试；校验和缺失。

## 手算示例：70B 检查点暂存、上传与缓存命中率

**1. 检查点大小与分片。** 70B、BF16 权重 + FP32 Adam、不保存梯度：$S=70\times10^9\times(2+12)=980$ GB。512 rank、64 节点、每节点 8 卡：$s_r=980/512=1.914$ GB，每节点约 15.3 GB。

**2. 同步 vs 本地暂存。** 直接以 10 GB/s 写对象存储：$T=980/10=98$ s；以 100 GB/s 写并行文件系统约 9.8 s。本地 NVMe 4 盘×7 GB/s=28 GB/s/节点：$15.3/28=0.55$ s；每 rank GPU→主机 $1.914/63=30$ ms；加上 barrier/manifest，停顿时约 0.6–1 s。后台仍要 98 s 上传，但训练可继续。

**3. 上传带宽与间隔。** 若每 10 步（$10\times152=1{,}520$ s）写一次，平均上传仅 $980/1520=0.645$ GB/s；每 100 步需 0.0645 GB/s；每步都写需 6.45 GB/s。若上传能力只有 1 GB/s，一次需 980 s，超过快照间隔，未提交窗口会拉长，必须拉长间隔或减少字节。

**4. 重启读取。** 980 GB 从对象存储 10 GB/s 读需 98 s；从并行文件系统 100 GB/s 读约 9.8 s；从本地 NVMe（64×28=1,792 GB/s 名义）约 0.55 s，但本地盘不可作为唯一持久副本。加上排队、启动、反序列化与重分片，实际 RTO 往往更高。

**5. Page cache 命中率。** 设 page cache 命中 $T_{\text{fast}}=0.1$ ms、miss $T_{\text{slow}}=5$ ms：$h=0.90$ 时 $T_{\text{eff}}=0.59$ ms；$h=0.99$ 时 0.149 ms。若工作集 200 GB、可用 page cache 64 GB、随机访问，则命中率低、miss 主导；改为顺序大分片 + 预读可提高吞吐，但缓存仍可能被检查点写入/大扫描污染。

**6. 三层 KV 命中率。** 若 HBM 命中 90%（12.5 ms/token）、DRAM 层 8%（0.67 s/token）、SSD 层 2%（6 s/token），平均约 $0.9\times12.5+0.08\times667+0.02\times6000=184.6$ ms/token；若把 SSD miss 降到 0.2%、DRAM 提到 9.8%，平均约 $11.25+65.4+12=88.7$ ms/token。可见即使命中率只变 1.8 个百分点，平均延迟仍会因 miss 惩罚大幅变化；具体链路下界见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。

**7. 本地 NVMe 容量。** 若每节点保留最近 2 个检查点，每份 15.3 GB，则需约 30.6 GB 本地空间；若还要缓存分片/冷 KV，需为暂存预留容量并监控回收，避免占满导致写入失败。

## 变体、比较与权衡

| 淘汰/缓存策略 | 优点 | 代价/失效场景 | 适用 |
| --- | --- | --- | --- |
| LRU | 实现简单、时间局部性好 | 顺序扫描/一次性大文件冲刷热点；多租户不公平 | 单租户、访问有局部性、缓存远大于热点 |
| LFU | 保护稳定热点 | 频率计数老化慢；一次性突发后难淘汰 | 热点稳定、访问频率差异大 |
| 2Q / ARC | 区分“最近”和“多次”，抗扫描 | 实现/参数复杂，仍需配额 | 混合访问模式、page cache/应用层缓存 |
| FIFO / Random | 元数据少、可预测 | 命中率通常较低 | 简单缓存、极端内存压力 |
| 按租户分区/配额 | 隔离公平、尾延迟可控 | 容量利用率下降、需管理租户 | 多租户共享节点/存储 |
| 准入控制/预留 | 防止扫描污染，保护热数据 | 调参复杂，可能误拒突发热点 | 共享缓存、SSD 写寿命/带宽有限 |

| 检查点暂存/打包路径 | 训练停顿 | 持久性/一致性 | 适用与限制 |
| --- | --- | --- | --- |
| 同步直写对象存储 | 高（980 GB/10 GB/s≈98 s） | 强 read-after-write、单键原子；多对象需 manifest | 简单；网络/出口成本高、停顿大 |
| 同步写并行文件系统 | 中（980 GB/100 GB/s≈9.8 s） | 依赖 FS 持久性/配额 | 集群内有高性能并行 FS；会与数据读争用 |
| GPU→CPU pinned 暂存 + 后台写 | 低（D2H 时间） | 进程崩溃丢缓冲 | 无本地 NVMe 或本地盘慢；需双缓冲/大内存 |
| 本地 NVMe 暂存 + 异步上传 | 最低（约 0.6–1 s） | 节点故障丢本地副本；远端提交后持久 | 大规模训练常用；需本地容量、上传队列与保留策略 |
| DCP `async_save` | 由 AsyncStager/存储后端决定 | `staging_completion` 与 `upload_completion` 分开 | 框架级分片/重分片；需校验与版本测试 |
| 增量/去重/压缩 | 可降低字节与上传 | 需索引、校验、解压；CPU 成本 | Adam 状态每步变化，去重收益有限；压缩需测 CPU |

LRU 与 LFU 没有绝对优劣：若访问有强时间局部性（最近用过的马上还会用），LRU 好；若热点稳定但偶发突发，LFU/2Q 更抗扫描。多租户场景下，全局策略的“平均最优”可能以某个租户的命中率/尾延迟为代价，应把租户配额、预留与监控纳入策略。

## 常见误区、反例与失效条件

1. **误区：page cache 越大越好，所有读取都该走 page cache。** 缓存占用 worker/数据集/驱动的内存；大文件顺序扫描、检查点写入和数据集读会互相污染；`O_DIRECT` 对大块流式/GDS 直通更合适。反例：容器内存上限下，page cache 反复回收导致抖动，关闭/限制缓存或改用 `O_DIRECT` 反而更稳。
2. **误区：LRU 总是最优淘汰策略。** 顺序扫描会让 LRU 把热数据全部冲走；多租户下全局 LRU 会让一个租户的扫描拉低另一个租户的命中率。需要根据访问模式选择 LFU/2Q/ARC 或按租户配额/分区。
3. **误区：命中率高就一定快。** 若 miss 惩罚极大（SSD/对象存储/跨网络），即使命中率 90%，平均延迟仍可能被 10% 的 miss 主导；尾延迟（P99）更取决于 miss 分布与排队。应同时看 $h$、$T_{\text{miss}}$、预取与队列深度。
4. **误区：异步检查点没有停顿，也不需要一致性。** 本地暂存仍需等 GPU→CPU/NVMe 拷贝完成（`staging_completion`）；复用缓冲会产生 torn snapshot；多对象检查点要等所有 shard 完成、写 manifest 再原子更新 `latest`，否则会读到半套检查点。快照完成 ≠ 持久提交，上传期间故障会回退到上一个检查点。
5. **误区：本地 NVMe 暂存完成就安全了。** 节点故障会丢本地盘；在上传与 manifest 提交前删除旧检查点可能失去唯一可恢复副本。本地暂存只是缓存，持久性靠远端提交与保留策略。
6. **误区：缓存淘汰/预取只是“存储层的事”，与 token packing、KV 管理无关。** 边界要分开：token packing 的算法、注意力隔离与配比语义归 [数据预处理与加载系统](topic:sys.train.data)；KV cache 的分页、前缀复用、压缩/驱逐/生命周期归 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)。本单元只讨论它们与 page cache/暂存层的命中率、预取与带宽交互，不重新定义它们的算法。
7. **误区：预取深度越大越好。** 预取请求过多会占满队列/带宽，造成排队与尾延迟，并把真正需要的请求挤到后面；预取应配合访问模式、缓存容量与多租户配额，而不是固定“越大越提前”。Little 定律给出 $Q\approx\lambda L$ 的下界，不是越大越好。
8. **误区：压缩一定划算。** 压缩耗 CPU，可能成为新瓶颈；Adam 状态随机位多、通用压缩比有限；恢复时解压又增加 RTO。降低优化器状态精度或增量保存往往比通用压缩更直接，但需验证收敛与兼容性。
9. **误区：多租户公平只靠“总容量够大”。** 共享 page cache/SSD 缓存/对象存储时，一个租户的扫描、大上传或大量小请求会占满带宽/队列/缓存；需要每租户配额、IOPS/带宽限制、预留容量与尾延迟监控。

**失效条件：** 工作集略大于缓存导致抖动；顺序扫描污染；脏页回写/检查点写入挤占读带宽；多租户无隔离；暂存缓冲未等完成即复用；manifest 未最后提交；本地 NVMe 空间不足/故障；对象存储限流；校验和缺失；压缩/解压 CPU 饱和；`O_DIRECT` 未对齐导致回退；KV 层 miss 惩罚超预期。

## 前沿与开放问题

**异步检查点与分布式打包。** [PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)（2025，官方文档）支持按 rank 分片、load-time resharding、`async_save` 的 `staging_completion`/`upload_completion` 与 `AsyncStager` 扩展；这让“本地 NVMe/CPU 暂存 + 后台持久化”成为框架级能力。开放点包括跨版本兼容、默认 NVMe 暂存实现、fail-stop 语义与恢复演练。

**对象存储语义与检查点。** [Amazon S3 用户指南](source:s3-docs)（2025，官方文档）给出强 read-after-write、原子单键更新与 multipart/range 读；但多对象检查点仍靠 manifest 提交，请求费用与限流会影响大规模并发。如何在对象存储上做可校验、可重分片、低尾延迟的检查点仍是工程前沿。

**流式数据缓存与 LRU 本地盘。** [MosaicML Streaming 文档](source:streaming-docs)（2025，官方文档）用 MDS 分片、确定性与本地 LRU 分片缓存/磁盘限制来平衡网络出口、缓存命中与恢复；[Dolma](source:dolma-2024)（2024，同行评议，ACL 2024）的 3T token 语料与工具链说明大规模语料的缓存/版本管理需要与预处理流水线协同。开放问题：在对象存储出口成本、SSD 容量与多租户公平之间如何自动调参？

**KV/offload 命中率与压缩。** [KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本）把长上下文 KV 的带宽/容量问题系统化；[LoomKV](source:loomkv-2026)（2026，预印本）用无损压缩与 GPU–DRAM–SSD 分层报告特定负载下 goodput/TTFT 改善；[SGLang HiCache](source:sglang-hicache-blog)（2025，技术博客）探索多级 KV 缓存；[ZeRO-Infinity](source:zero-infinity)（2021，同行评议，SC 2021）是 CPU/NVMe 层级显存的早期代表。它们共同的开放问题：命中率/预取/压缩/一致性的联合优化、跨请求共享隔离、在不同引擎与负载下的可复现对比。

**开放问题：** ① page cache/应用缓存与检查点写入如何隔离，避免互相污染？② 多租户共享缓存/SSD/对象存储时，如何定义并度量公平性（命中率、尾延迟、容量上界）？③ 异步检查点的持久提交延迟与快照间隔如何联合优化，并在故障时给出可验证的最坏丢失窗口？④ KV/权重分层的命中率预测与预取深度如何自适应？⑤ 压缩/低精度优化器状态与检查点打包如何在不拖慢恢复的前提下减少字节？⑥ 缓存策略如何在“平均命中率”和“租户 P99”之间取舍？⑦ 如何低开销监控 page cache 命中、脏页、SSD 写放大与对象存储尾延迟？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：page cache 与检查点本地 NVMe 暂存各解决什么问题？为什么不能互相替代？** page cache 缓存读路径上的文件页，命中时省去慢层读、降低延迟；检查点暂存是写路径上把状态先落到快层（pinned CPU/本地 NVMe），让训练尽快继续，再异步上传持久层。前者优化读命中，后者优化写停顿与持久性；page cache 不能保证掉电/节点故障后数据仍在，本地 NVMe 也不是持久副本。两者都会占内存/本地盘，需要容量与淘汰管理。

**2. 计算：70B、BF16 权重 + FP32 Adam、不保存梯度，512 rank、64 节点、每节点 4 块 7 GB/s NVMe、对象存储 10 GB/s。求 $S$、$s_r$、本地暂存停顿、上传时间与重启读取时间（100 GB/s 并行 FS）。** $S=70\times10^9\times14=980$ GB；$s_r=1.914$ GB；每节点 15.3 GB / 28 GB/s≈0.55 s（加 barrier/manifest 约 0.6–1 s）；上传 980/10=98 s；并行 FS 读取 980/100=9.8 s（对象存储 98 s）。快照停顿 vs 持久提交延迟要分开看。

**3. 计算：page cache 命中延迟 0.1 ms、miss 5 ms，命中率 90% 与 99% 的平均延迟各多少？若工作集 200 GB、缓存 64 GB、随机访问，会怎样？** $h=0.9$：$0.9\times0.1+0.1\times5=0.59$ ms；$h=0.99$：$0.099+0.05=0.149$ ms。随机访问且工作集远大于缓存时，命中率会显著下降，miss 主导；顺序大分片 + 预读可提高吞吐，但仍需防止扫描污染。

**4. 设计：多租户共享节点上同时有训练数据读、检查点写入和 KV offload，如何设计缓存/暂存与公平性？** 先分租户/用途配额：page cache/内存缓存按租户预留与上限，SSD 缓存分租户配额/IOPS/带宽，检查点写入限速并与读错峰；访问模式分开（顺序扫描用 `O_DIRECT`/流式或低优先级，热样本/KV 用 LRU/LFU/2Q 并按租户分区）；检查点本地 NVMe 暂存用双缓冲、manifest 最后提交、保留最近 K 份；监控每租户命中率、尾延迟、脏页、SSD 写放大与对象存储队列；若冲突严重，用独立盘/命名空间或时间片隔离。明确 token packing 在数据管线、KV 驱逐/分页在推理系统，本层只做缓存与暂存。

**5. 诊断：训练每 100 步有一次 1 秒停顿，同期检查点后台线程 CPU 不高、对象存储带宽只有 10%，但数据读取延迟飙升。可能原因与处理？** 可能检查点写入/上传与数据读取争用 page cache/本地盘/网络，或脏页回写挤占带宽，或暂存写满本地 NVMe 导致回收压力；对象存储带宽低说明瓶颈在本地 I/O 或缓存污染。查时间线对齐 checkpoint 与数据读，监控 page cache 命中/回收、脏页、本地 NVMe 利用率与队列、读延迟与每个 rank；处理：限制检查点写入带宽/错峰、用 `O_DIRECT` 或独立盘/命名空间隔离、调整 page cache 预留、降暂存并发、检查上传是否阻塞、增加预取/缓存但给检查点留余量。

## 参考资料

- [MosaicML Streaming documentation](source:streaming-docs)：官方文档（2025）；分片流式、确定性、断点续传、LRU 本地缓存与磁盘限制。
- [Dolma](source:dolma-2024)：同行评议（ACL 2024）；3T token 语料与处理流水线（缓存/版本管理背景）。
- [PyTorch Distributed Checkpoint documentation](source:pytorch-dcp-docs)：官方文档（2025）；分片检查点、load-time resharding、`async_save` 与 `AsyncStager`。
- [Amazon S3 User Guide](source:s3-docs)：官方文档（2025）；强 read-after-write、原子单键更新、multipart 与 range 读。
- [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)：预印本（2026）；KV 容量/带宽与分层问题。
- [LoomKV](source:loomkv-2026)：预印本（2026）；KV 压缩与 GPU–DRAM–SSD 分层。
- [SGLang HiCache](source:sglang-hicache-blog)：技术博客（2025）；多级 KV 缓存与存储后端。
- [ZeRO-Infinity](source:zero-infinity)：同行评议（SC 2021）；GPU/CPU/NVMe 层级显存与预取。

## 覆盖检查与边界

本单元覆盖 `sys.hw.storage.caching` 的 4 个要点：① 聚焦 OS page cache、检查点暂存与预取/淘汰调度，明确 token packing 归数据管线、KV 缓存管理归推理系统（边界段、误区 6 与覆盖边界）；② OS page cache 与显存 KV 缓存管理影响 offload 推理命中率（$T_{\text{eff}}$、三层 KV 命中率手算与预取讨论）；③ 检查点先写本地 NVMe 再异步上传对象存储，缩短训练停顿（70B 大小/分片/暂存/上传/重启模型与手算）；④ 缓存策略需权衡命中率、内存占用与多租户公平性（LRU/LFU/2Q 对照、按租户配额与误区）。同时覆盖检查点打包（分片/manifest/一致性）与异步暂存。

边界划分：存储层次与 offload 条件在 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；数据加载 worker、预取队列与 H2D 在 [数据加载管线与预取](unit:sys.hw.storage.dataloading)；分片/流式格式与并行文件系统在 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；GDS/cuFile 直通、CXL 与 KV/权重分层链路的细节在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。检查点间隔、MTBF/MTTR、goodput、故障检测与 checkpointless 归 [集群调度、容错与检查点](topic:sys.train.cluster)（具体单元见 [检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint)）；token packing 归 [数据预处理与加载系统](topic:sys.train.data)（见 [Tokenize、打包与分片格式](unit:sys.train.data.packing)）；KV 缓存的分页、前缀复用、压缩/驱逐/生命周期归 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV 压缩、分层与生命周期](topic:sys.inf.kvcache)；优化器状态精度归 [混合精度与优化器状态](unit:sys.train.memory.mixed)，CPU/NVMe 卸载归 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)。
