---
uid: sys.hw.storage.sharding
kind: unit
title: "分片、流式与 WebDataset 格式"
description: "比较并行文件系统与对象存储的吞吐/元数据特性，讲清 WebDataset、MosaicML Streaming 的分片流式读取、按 rank 划分、epoch 打乱与断点续传。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 1 TB 的语料若按每个样本一个文件保存，训练开始前光打开文件就要产生数百万次元数据操作；若全部塞进一个大文件，又无法按 rank 并行、故障后要重读整份数据。**分片（sharding）**是这两者之间的折中：把数据切成固定数量的中等大小文件（tar、MDS 或 tokenized 二进制分片），让多节点顺序读取、按 rank 划分、按 epoch 打乱，并在故障后只重读少量分片。

并行文件系统决定了“分片读得有多快、元数据有多贵”。Lustre 的 MDS/MDT 与 OSS/OST、GPFS/IBM Storage Scale 的分布式元数据与锁、WekaFS 的 NVMe 并行路径、3FS 的分离式/RDMA 设计，以及对象存储的桶/键语义，对分片大小、文件数、顺序读与恢复粒度的要求并不相同。另一方面，数据格式决定“一个分片里样本怎么组织、多模态如何对齐、断点续传如何定位”：WebDataset 用 tar 分片和文件名 key 把同一模态组对齐；MosaicML Streaming 用 MDS 分片、索引与本地缓存支持弹性确定性和 mid-epoch 续传。本单元把“文件系统—分片—流式格式—确定性顺序”串起来，回答如何在不一次性装载全量语料的前提下获得稳定吞吐与可恢复的数据顺序。

学完本单元，你应能：

1. 比较 Lustre、GPFS/Storage Scale、WekaFS、3FS 与对象存储的元数据组织、数据条带/分片、吞吐与典型瓶颈，解释大分片顺序读为何优于海量小文件随机读。
2. 推导分片数量、分片大小、每 rank 分片数与故障恢复粒度的约束，并完成 1 TB 语料、1,024 rank 的分片与元数据手算。
3. 解释 WebDataset 的 tar 分片与“文件名作 key”的多模态对齐，以及按 rank/world_size 划分和 epoch 打乱如何兼顾负载均衡与确定性。
4. 说明 MosaicML Streaming 的 MDS 格式、分片混合、LRU 本地缓存、弹性确定性与断点续传机制，区分它与 WebDataset、FFCV、tokenized 二进制分片的适用场景。
5. 识别“分片越大越好”“分片数不用管 rank 数”“洗牌只是随机”“对象存储可当 POSIX”“断点只记步数”等误区。

## 先修、直觉与边界

先修是 [操作系统](topic:fnd.eng.os) 中的文件、目录项、文件描述符、页缓存与进程调度；[存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 中的容量/带宽/延迟层次；以及 [数据加载管线与预取](unit:sys.hw.storage.dataloading) 中的 worker、预取与 H2D 基础。若对对象存储语义不熟，可先看 [Amazon S3 用户指南](source:s3-docs)（2025，官方文档）关于桶/对象、强 read-after-write 与 multipart 的说明。

把数据集想成一列货运列车：**一个分片是一节车厢**，车厢里按顺序装着很多样本（或很多多模态文件）；**manifest 是列车清单**，写明车厢编号、大小、校验和与样本索引；**rank/world_size 决定每辆车分给哪个站台**；**epoch 种子决定这一趟列车的车厢顺序**；**断点游标记录“已经卸到第几节车厢的第几个样本”**。如果每个样本是一个小包裹，仓库要处理一万张运单（元数据），再快的传送带（带宽）也白搭；如果只挂一节超长车厢（超大分片），站台（rank）不够分，出了事故还得整节重卸。

直觉有三个边界。第一，**并行文件系统的高吞吐针对大块并行 I/O**，元数据操作（open/stat/目录遍历）由 MDT/元数据服务处理，海量小文件不会线性扩展；对象存储按对象计请求、按 range 读块，更没有 POSIX 目录项的随机小写语义。第二，**分片大小是三方权衡**：越大顺序读/元数据越省，但并行度与恢复粒度变差；越小并行与恢复更好，但元数据/请求/尾延迟增加。第三，**顺序与确定性是格式与调度的联合属性**：分片级洗牌只改变车厢顺序，样本级洗牌需要缓冲窗口或随机索引；换 world size/worker 数后能否保持同一数据顺序，取决于是否采用“弹性确定性”设计并保存正确游标。

本单元聚焦分片/流式格式、并行文件系统读路径、按 rank 划分、epoch 打乱与断点续传。数据加载的 worker/预取/H2D 调度在 [数据加载管线与预取](unit:sys.hw.storage.dataloading)；OS page cache、缓存淘汰、检查点暂存与异步上传在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)；GDS/cuFile 直通与 KV/权重分层在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)；数据清洗、去重、配比、tokenize 与 token packing 的算法归 [数据预处理与加载系统](topic:sys.train.data)，打包格式见 [Tokenize、打包与分片格式](unit:sys.train.data.packing)，加载与确定性见 [流式加载、预取与训练确定性](unit:sys.train.data.loading)；集群调度与故障归 [集群调度、容错与检查点](topic:sys.train.cluster)。本单元不重复这些内容。

## 定义、符号与假设

**定义（分片与流式数据集）。** 分片是把数据集按固定或近似固定大小切成的文件/对象单元；流式数据集（streaming dataset）按需读取分片、维护样本索引与游标，不要求把全量数据一次性装入内存。分片内保存样本的顺序与编码方式由格式决定；分片之间的顺序、rank 分配与 epoch 洗牌由数据集/采样器决定。

**并行文件系统与对象存储。** 并行文件系统通过共享网络让多客户端并行读写同一命名空间，数据被条带化到多个存储目标，元数据由独立服务管理；对象存储按桶/键/对象组织，通过 S3/HTTP API 访问，支持对象整体 PUT、multipart 上传与 range GET，不提供 POSIX 的目录项、随机小写与原子重命名语义。S3 对单键 PUT/DELETE 提供强 read-after-write 一致性，单键更新原子（[Amazon S3 用户指南](source:s3-docs)，2025，官方文档），但多对象提交仍需 manifest。

**符号。** 数据总量 $S_{\text{data}}$（Byte）；分片数 $N_s$；平均分片大小 $s_{\text{shard}}=S_{\text{data}}/N_s$；rank 数 $R$；每 rank 至少分到的分片数 $\alpha$；小文件数 $N_{\text{files}}$，每文件元数据操作数 $c_{\text{meta}}$，元数据服务吞吐 $C_{\text{MDT}}$；聚合读带宽 $B_{\text{agg}}$；单客户端条带读带宽 $B_{\text{file}}$；条带数（存储目标数）$k$，每个目标带宽 $B_{\text{target}}$，客户端/网卡带宽 $B_{\text{nic}}$；单分片恢复/重读字节 $\le s_{\text{shard}}$；样本大小 $s_{\text{sample}}$；缓冲窗口 $B_{\text{shuffle}}$。

**假设。** 分片按顺序读；元数据操作在 MDT/对象服务侧可并发；分片数远大于同时活跃的客户端数；$S_{\text{data}}$ 按十进制；文件系统/存储的带宽为可持续值。若采用多副本、纠删码、压缩或对象存储分层，实际读放大/吞吐会变化；若分片内样本定长，索引更简单；变长样本需要偏移/长度索引；token packing 会改变样本边界，其算法与语义归 [数据预处理与加载系统](topic:sys.train.data)。

**并行文件系统与对象存储对照：**

| 系统 | 元数据与数据组织 | 并行/扩展机制 | 优势与典型瓶颈 | 与 GDS/格式的关系 |
| --- | --- | --- | --- | --- |
| Lustre | MDS 管理 MDT；OSS 管理 OST；客户端经 LOV/LMV 访问；文件按条带分布到 OST | 多 OST 并行 I/O、LNet 网络；DNE 可用多个 MDT 分布命名空间 | 大文件顺序/条带读写吞吐高；小文件与元数据密集负载受 MDT 限制 | GDS 文档列为支持的网络文件系统之一 |
| GPFS / IBM Storage Scale | 分布式元数据与锁管理；数据条带到 NSD | 多节点并行读写、分布式锁、存储池/分层 | 大文件与共享工作负载成熟；调优与故障域管理复杂 | 传统 HPC/企业并行文件系统 |
| WekaFS（WEKA） | 分布式元数据；面向 NVMe 的并行数据路径 | 多节点并行、RDMA 网络、对象存储分层 | 面向 AI/HPC 的高吞吐与低延迟；依赖版本/部署 | GDS 文档列为支持动态路由的文件系统之一 |
| 3FS（DeepSeek 开源，2025） | 公开设计资料：元数据服务基于事务型 KV，数据分片到存储节点，CRAQ 链式复制 | RDMA、分离式存储、用户态 I/O（USRBIO）、POSIX 与 KVCache 接口 | 面向训练数据加载、检查点与 KV 缓存；聚合吞吐依赖节点数、NVMe 与网络 | 公开基准是特定集群配置，不能当通用规格 |
| 对象存储（S3 类） | 桶/键/对象；无目录项语义 | 高聚合吞吐、多副本、弹性容量；multipart 与 range GET | 每请求延迟高、无 POSIX 随机小写；LIST 昂贵 | 适合不可变分片、检查点、冷数据；需 manifest |
| 本地 NVMe | 单机文件系统 | 单盘数 GB/s，多盘数十 GB/s | 无跨节点共享；节点故障不可用 | 适合暂存、页缓存与本地缓存 |

## 推导：分片大小、元数据与条带吞吐

### 1. 分片数量、大小与恢复粒度

按 rank 并行且负载均衡的粗约束是

$$
N_s \ge \alpha R,
\qquad
s_{\text{shard}} = \frac{S_{\text{data}}}{N_s} \le \frac{S_{\text{data}}}{\alpha R},
$$

其中 $\alpha$ 是每 rank 至少分到的分片数（工程上常取 2–8）。若 $N_s<R$，部分 rank 无数据；若 $N_s$ 只是略大于 $R$，负载不均（最多差 1 个分片，但在 $N_s\approx R$ 时差 1 个就是 100%）。恢复时每个 worker 最多需要重读一个分片（或分片内索引块），因此恢复粒度量级为 $s_{\text{shard}}$；分片太小会增加元数据/请求开销，太大则降低并行度并拉长恢复。

### 2. 元数据时间与数据时间

小文件方案与分片方案的元数据时间分别为

$$
T_{\text{meta}}^{\text{files}} = \frac{N_{\text{files}}\,c_{\text{meta}}}{C_{\text{MDT}}},
\qquad
T_{\text{meta}}^{\text{shards}} = \frac{N_s\,c_{\text{meta}}'}{C_{\text{MDT}}},
$$

数据读取时间为 $T_{\text{data}}=S_{\text{data}}/B_{\text{agg}}$。当 $N_{\text{files}}$ 达到百万级时，即使 $c_{\text{meta}}$ 只有 4、$C_{\text{MDT}}=20{,}000$ 次/秒，元数据仍可达 200 s；而 4,096 个分片按每片 2 次操作约 0.41 s。**注意**：若每个分片内部仍为每样本一个小文件（tar 内文件头也算解析/索引），或每次读取都要随机 seek 到索引，元数据/解析成本会转移但不会完全消失；设计时应让分片内顺序访问、索引可快速定位。

### 3. 并行文件系统的条带吞吐

若一个文件被条带化到 $k$ 个存储目标，每个目标提供 $B_{\text{target}}$，客户端/网卡带宽为 $B_{\text{nic}}$，则单客户端读该文件的带宽大致为

$$
B_{\text{file}} \approx \min\!\left(k\,B_{\text{target}},\ B_{\text{nic}}\right).
$$

要打满客户端网卡，应让条带数足够且各客户端读不同分片/不同条带区域；若 $k B_{\text{target}} < B_{\text{nic}}$，增加客户端也无法让单文件更快，需要更多条带或复制/分片。若多个客户端读同一文件的不同区域，会共享目标带宽与元数据锁；因此“按 rank 分片、每 rank 读不同分片”比“所有 rank 读同一大文件的不同偏移”更容易获得可预测的聚合吞吐，也便于负载均衡。聚合带宽还会被客户端数、网络 bisection、存储目标数量与元数据服务共同限制。

### 4. 对象存储的请求与 range 读

对象存储的吞吐模型与并行文件系统不同：每个 GET 有请求延迟与 QPS 限制，对象整体 PUT 不适合作为 POSIX 随机小写。读大分片时可用 range GET 并发读取不同字节区间，但要控制并发连接数、重试与超时；大量小对象会导致请求数爆炸，`LIST` 更是昂贵。工程上应把分片放在不可变对象中，用 manifest 记录分片键与大小、样本索引，读取时按 manifest 并发 GET，而不是每次 `LIST` 目录。S3 的强 read-after-write 让“写完分片再写 manifest”的顺序可靠，但多对象一致性仍靠 manifest 提交（详见 [缓存、打包与预取调度](unit:sys.hw.storage.caching) 的检查点部分）。

### 5. 按 rank 划分与 epoch 打乱

给定 $N_s$ 个分片、$R$ 个 rank、epoch 种子 $\text{seed}_e$，常见划分是：

1. 先对分片列表做确定性洗牌（由 $\text{seed}_e$ 决定），避免所有 rank 在同一 epoch 读相同前缀；
2. 再按 rank 取模分配，如 `shards[rank::world_size]`，使每 rank 分片数最多差 1；
3. 需要样本级随机时，在分片内/跨分片用缓冲窗口洗牌，或在定长样本索引上做确定性随机置换。

这样做的好处是确定性、可复现、易断点续传；代价是分片级洗牌的随机性有限（同一分片内样本顺序固定），若分片较大且样本相关，可能需要更大的缓冲窗口或“分片内二次洗牌”。若每个 rank 独立随机打乱所有分片，容易造成重复/遗漏且无法跨 world size 复现；若只在每个 epoch 重新 `shuffle` 分片列表但种子由进程时间/启动顺序决定，则训练不可复现。

### 6. 断点续传的游标

只记录“训练步数”通常不够：步数对应的样本位置会随 world size、worker 数、分片大小与 packing 状态变化。可靠的游标至少包含：epoch、分片 id、分片内样本偏移/索引、实例序号（若一个样本被重复多次）、随机种子/版本、以及打包器状态（若使用 token packing）。MosaicML Streaming 的 elastic determinism 目标就是让样本顺序不随 GPU 数、节点数或 CPU worker 数改变，从而允许用一份游标在小规模集群调试、在大规模集群训练；恢复时应校验分片/版本/校验和，防止数据被替换后错位。

## 机制与伪代码：分片分配、流式读取与恢复

```text
输入: manifest {shards: [{id, size, n_samples, sha256}], format},
      rank r, world_size R, epoch e, seed, sample 索引/偏移, resume_cursor
1 shards <- deterministic_shuffle(manifest.shards, hash(seed, e))
2 mine   <- shards[r::R]                  # 每 rank 最多差 1 个分片
3 if resume_cursor:
4     epoch, shard_id, sample_off, pack_state <- resume_cursor
5     跳过已消费分片/样本; 按 pack_state 对齐打包边界
6 for shard in mine:
7     open(shard) 一次; 顺序读; 按索引定位样本
8     for sample in shard:
9         emit(sample) to data pipeline (decode/transform/collate)
10        每 batch 更新游标候选 (epoch, shard_id, sample_off)
11 epoch 结束: 记录 epoch 边界; 更新 seed 派生下一 epoch
12 异常/故障: 仅在 batch 交卷后提交游标; 重启按已提交游标恢复
```

**复杂度与资源。** 分片级洗牌 $O(N_s)$ 时间/空间；每 rank 分片数约 $N_s/R$；读取字节 $O(S_{\text{data}}/R)$；恢复重读上界 $O(s_{\text{shard}})$（若游标粒度到样本，则可更细）。若使用样本级缓冲洗牌，内存为 $O(B_{\text{shuffle}}s_{\text{sample}})$。失败条件包括：分片数少于 rank 数；分片大小极不均导致长尾；rank 数变化后未用弹性确定性；游标提交与样本消费错位；对象存储 `LIST`/小对象过多；并行文件系统条带数/配额设置不当；校验和缺失导致坏分片静默污染训练。

## 手算示例：1 TB 语料、1,024 rank 的分片与元数据

**1. 分片数量与大小。** 取 $S_{\text{data}}=1$ TB、$R=1{,}024$、要求每 rank 至少 $\alpha=4$ 个分片：$N_s\ge4\times1024=4096$，$s_{\text{shard}}\le10^{12}/4096\approx244$ MB。取约 250 MB 分片，$N_s\approx4096$，每 rank 约 4 个分片；每 rank 读约 $10^{12}/1024\approx0.91$ GiB（976 MB）。若取 1 GB 分片，只有 1,000 个分片，少于 1,024 rank，至少 24 个 rank 无数据，其余 rank 也只分到 1 个分片，负载均衡与恢复粒度都差。若取 64 MB 分片，$N_s=16{,}384$，每 rank 16 个分片，均衡/恢复更好，但打开与元数据操作增加 4 倍。

**2. 元数据时间。** 设每文件 4 次元数据操作、$C_{\text{MDT}}=20{,}000$ 次/秒。若 100 万个样本各存一个文件：$T_{\text{meta}}=10^6\times4/(2\times10^4)=200$ s；同样 1 TB 数据以 100 GB/s 读需 $10^{12}/(100\times10^9)=10$ s，元数据是数据的 20 倍。改为 4,096 个分片、每片 2 次操作：$T_{\text{meta}}=4096\times2/(2\times10^4)\approx0.41$ s，相对 10 s 数据时间可忽略；若细到 16,384 个分片，元数据约 1.64 s，仍可接受但开始明显。

**3. 条带吞吐。** 假设 Lustre 类并行文件系统单文件条带化到 $k=8$ 个目标，每个目标 5 GB/s，客户端网卡 25 GB/s：$B_{\text{file}}=\min(8\times5,25)=25$ GB/s；若 $k=2$，则 $B_{\text{file}}=\min(10,25)=10$ GB/s，客户端网卡有一半空着。若 1,024 rank 各自读不同分片，聚合带宽由存储后端/网络决定；若所有 rank 都读同一分片的不同偏移，会争用同一组目标，聚合受目标与元数据限制。

**4. 对象存储请求。** 4,096 个 250 MB 分片、1 TB 数据，若对象存储聚合 10 GB/s，读完需 100 s；若切成 100 万个小对象，每对象 1 MB、每 GET 延迟 20 ms、并发 256，仅请求时间下界约 $10^6/(256/0.02)=78$ s（还没算重试与元数据），且请求费用与限流风险高。大分片 + range GET 更适合。

**5. 断点续传。** 假设训练在 epoch 的 shard 1234、样本偏移 5000 处故障；若按分片重读，最坏重读一个 250 MB 分片，按单 rank 25 GB/s 约 10 ms（实际受存储共享影响）；若按样本偏移恢复，可只重读该分片剩余部分。若只记录“已训练 1000 步”而换了 world size，步数对应样本会错位；记录 `(epoch, shard, sample)` 并用相同种子/索引规则才能恢复。

## 变体、比较与权衡

**数据格式与流式方案：**

| 格式/方案 | 组织单位 | 随机访问 | 断点续传/确定性 | 解码成本 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 原始文件 + `mmap` | 每样本一个文件 | 方便 | 需自管游标/种子 | 低（按格式） | 小数据集、本地盘、快速原型；海量小文件撞元数据 |
| WebDataset | tar 分片；文件名作 key，同一 key 的多模态文件对齐 | 按样本 key 流式 | 需自管游标；分片可重排 | 由扩展名解码 | 多模态/图像分类；顺序 tar 读、对象存储友好（[WebDataset](source:webdataset-repo)，2025，开源项目） |
| MosaicML Streaming（MDS） | 分片 + 索引/元数据；支持混合、打乱、复制、LRU 本地缓存 | 支持 `dataset[i]` 与流式 | 弹性确定性、mid-epoch 续传 | MDS 解码 | 大规模多节点训练、云对象存储（[Streaming 文档](source:streaming-docs)，2025，官方文档） |
| FFCV | 紧凑格式 + 页锁定 + 批量解码 + JIT | 按索引 | 需自管 | 低（批量/异步） | 计算机视觉与小模型的高吞吐加载（[FFCV](source:ffcv)，2023，同行评议，CVPR 2023） |
| Tokenized 二进制分片 + 索引 | 大文件存 token ID，索引记录偏移/长度 | 按索引 | 需保存 epoch/shard/offset | 极低（直接读） | LLM 预训练；Dolma 等语料以分片/工具链管理（[Dolma](source:dolma-2024)，2024，同行评议，ACL 2024） |
| 对象存储上的分片 | 大对象，manifest 列分片 | range GET | manifest + 游标 | 视格式 | 冷数据、跨集群、弹性；需避免 LIST 与大量小 GET |

**分片大小的权衡：**

| 分片偏小 | 分片偏大 |
| --- | --- |
| 并行度高、负载均衡好、恢复/重读粒度细 | 元数据/请求少、顺序读吞吐高、单文件条带利用充分 |
| 元数据/打开/对象请求多，尾延迟多，小文件开销大 | 分片数可能少于 rank 数导致空闲；恢复重读多；单 shard 尾延迟大 |
| 适合 rank 多、故障频繁、样本小、追求恢复速度 | 适合 rank 少、网络/存储稳定、追求顺序吞吐、样本大 |

选择时应先算 $N_s\ge\alpha R$ 与元数据/数据时间比，再考虑样本大小方差、恢复目标（允许重读多少 MB）、对象/文件系统请求成本与每个 shard 的校验/索引开销。没有“通用最佳分片大小”，只有与集群规模、故障模型和格式匹配的大小。

## 常见误区、反例与失效条件

1. **误区：分片越大越顺序、越高效。** 分片过大会让 $N_s<\alpha R$：1 TB 用 1 GB 分片只有 1,000 个，少于 1,024 rank，至少 24 个 rank 无数据；即使 $N_s\ge R$，每 rank 只分到 1 个分片也会让样本长度差异直接变成负载不均；故障后重读粒度也变大。应先满足分片数约束，再在允许范围内增大分片。
2. **误区：洗牌只是“把分片列表随机打乱”。** 分片级洗牌只改变车厢顺序，分片内样本顺序不变；没有确定性种子/索引规则，换 world size 或 worker 数后样本顺序会变化；只保存训练步数而不保存数据游标/打包状态，恢复会重复或跳过样本。应使用确定性洗牌与 `(epoch, shard, sample)` 游标。
3. **误区：对象存储可以直接当 POSIX 文件系统。** 对象存储按对象整体写、没有目录项与随机小写语义，每个 GET 有请求延迟、LIST 昂贵；适合不可变分片/manifest 与检查点，不适合高频随机小样本。把 1M 小文件直接放到对象存储通常比并行文件系统更慢。
4. **误区：并行文件系统的元数据也像带宽一样线性扩展。** MDT/元数据服务是有限吞吐的；小文件/目录遍历/权限检查可能成为瓶颈。大分片顺序读减少元数据，但不是“有了 Lustre 就不怕小文件”。此外，条带数不足会让单客户端网卡闲置；所有 rank 读同一文件会争用同一组目标。
5. **误区：分片数只要大于 rank 数就均衡。** 若分片大小差异大、样本长度差异大，或每 rank 只分到 1–2 个 shard，长尾会明显；应让 $\alpha$ 足够大、按大小/长度分桶，或在分片内做索引级划分。
6. **误区：断点续传只需记录“已训练步数”。** 步数对应的样本位置随 world size、worker 数、分片大小、packing 状态变化；恢复必须记录 epoch、分片、样本偏移/索引、种子，并在数据版本/校验和变化时拒绝恢复或重新映射。
7. **误区：GDS 能加速小文件和元数据。** GDS 优化数据路径（存储↔GPU 的 DMA），`open/stat`、目录查找、权限、配额仍由 CPU/文件系统完成；海量小文件仍受 MDT/元数据服务限制（详见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)）。
8. **误区：FFCV/WebDataset/Streaming 可以互相替代。** WebDataset 是 tar 分片与 key 约定，适合多模态顺序流；Streaming 提供 MDS 索引、混合、弹性确定性与 LRU 缓存，面向大规模分布式训练；FFCV 是紧凑格式 + 批量解码，主要面向 CV 吞吐。LLM tokenized 数据更常用大二进制分片 + 索引，解码轻但顺序/恢复/元数据要求高。

**失效条件：** 分片数少于 rank 数；分片内索引损坏/校验和缺失；对象存储限流、单对象过大/过小；并行文件系统条带/配额/锁配置不适配；换 world size 后种子/游标不兼容；分片内样本长度方差大导致长尾；同时大量 rank 读同一分片；GDS 回退/未启用；元数据服务过载；数据版本变更未通知恢复流程。

## 前沿与开放问题

**流式数据格式与确定性。** [MosaicML Streaming 文档](source:streaming-docs)（2025，官方文档）强调 elastic determinism（不同 GPU/节点/worker 数下样本顺序一致）、instant mid-epoch resumption、MDS 分片、分片混合、复制与 LRU 本地缓存；[WebDataset 仓库](source:webdataset-repo)（2025，开源项目）以 tar 分片和“文件名作 key”组织多模态样本，适合顺序读与对象存储。两者都把重试、断点、打乱与复制变成格式/库能力，但应用仍需处理 packing、游标与数据版本。

**大规模公开语料。** [Dolma](source:dolma-2024)（2024，同行评议，ACL 2024）公开 3T token 语料、处理流水线、许可与工具链，说明可复现的数据供给不仅要有分片，还要记录清洗、去重、配比与版本；这些步骤属于 [数据预处理与加载系统](topic:sys.train.data)，但产物格式与读取方式直接决定本单元的分片与元数据策略。

**并行文件系统与对象存储的协同。** [GPUDirect Storage 文档](source:gpudirect-storage-docs)（2026，官方文档）把 Lustre、WekaFS、NFS 列为支持动态路由的网络文件系统（默认关闭，需配置 `rdma_dynamic_routing` 与网卡地址列表），说明并行文件系统与 GPU 直通正在协同；[Amazon S3 用户指南](source:s3-docs)（2025，官方文档）的强 read-after-write 与 multipart/range 读让对象存储更适合“不可变分片 + manifest”。3FS 等面向 AI 的新型文件系统则尝试把 RDMA、分离式存储与 KVCache 接口结合，但其公开吞吐是特定配置，需在真实训练负载上验证。

**开放问题：** ① 如何在 world size/worker 数变化、token packing 改变样本边界时保持严格确定性与可恢复？② 万亿 token 语料的分片数量、索引与元数据如何随集群规模扩展，是否应使用内容寻址与去重分片？③ 对象存储/并行文件系统/本地缓存之间的自动分层与预取如何与训练步时间联动？④ 多模态样本（同一 key 的多文件）如何在高吞吐下保持对齐与背压？⑤ 如何在多租户共享存储时约束元数据/请求 QPS 与尾延迟，保证公平性？⑥ 3FS 等新文件系统在公开基准之外的真实训练负载、故障恢复与元数据表现如何？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：为什么大规模训练偏好“大分片顺序读”而不是“每样本一个小文件”？** 小文件要把 open/stat/close 等元数据操作摊到每个样本，元数据服务吞吐有限；1M 小文件可造成 200 s 级开销，而几千个分片不到 1 s。大分片还能让顺序读/预取/条带并行更有效，并减少对象请求。代价是分片不能太大，否则并行度与恢复粒度变差。

**2. 计算：1 TB 语料、1,024 rank，要求每 rank 至少 4 个分片，分片最大多少？若 1M 小文件、每文件 4 次元数据操作、MDT 20,000 次/秒，对比 4,096 分片的元数据时间。** $N_s\ge4\times1024=4096$，$s_{\text{shard}}\le10^{12}/4096\approx244$ MB（取约 250 MB）；1M 小文件 $T_{\text{meta}}=10^6\times4/(2\times10^4)=200$ s；4,096 分片按每片 2 次操作 $T_{\text{meta}}\approx0.41$ s；1 TB 数据按 100 GB/s 读为 10 s。元数据从主导变成可忽略。

**3. 计算：条带数 $k=8$、每目标 5 GB/s、客户端网卡 25 GB/s，单文件带宽多少？若 $k=2$ 呢？$N_s=4096$、1,024 rank，每 rank 多少分片、恢复最多重读多少？** $k=8$ 时 $B_{\text{file}}=\min(40,25)=25$ GB/s；$k=2$ 时 $\min(10,25)=10$ GB/s。每 rank 约 $4096/1024=4$ 个分片；恢复最多重读一个约 250 MB 分片（若游标到样本可更细）。

**4. 设计：一个 1 TB 多模态数据集、1,024 rank、每节点 8 卡、并行文件系统聚合 100 GB/s，如何设计分片、格式、洗牌与恢复？** 选 250–500 MB 分片（约 2,048–4,096 个，至少每 rank 2–4 个；样本长度/大小差异大时增加分片或按长度分桶）；用 WebDataset tar 分片 + 文件名 key 对齐多模态，或用 Streaming/MDS 获得索引、弹性确定性与 LRU 缓存；manifest 记录分片键、样本数、校验和与版本；按 `shards[rank::R]` 分配、epoch 用确定性种子洗牌；保存 `(epoch, shard, sample)` 游标并校验版本/校验和；监控每 rank 分片数、队列深度、MDT 元数据、对象请求与读带宽；改变 world size 时用弹性确定性验证样本顺序与恢复位置。

**5. 诊断：换到新集群后，每个 epoch 开始阶段都变慢，之后恢复；`num_workers` 没变，GPU 计算正常。你会查什么？** 先看变慢是否与分片打开/元数据/LIST 对齐：每 rank 是否在 epoch 边界同时打开大量小文件/对象；分片数是否远小于 rank 数导致开头竞争；对象存储是否用了 LIST 或高并发小 GET；并行文件系统条带/配额/MDT 是否过载；再查洗牌是否在 epoch 边界一次性计算/读取全部分片索引；最后核对页缓存是否被清空或检查点写入争用。处理：增大分片/减少小文件、manifest 预取、错开 rank 起始、调并行/请求并发、用确定性洗牌缓存分片顺序、监控 MDT/对象请求与尾延迟。

## 参考资料

- [WebDataset repository](source:webdataset-repo)：开源项目（2025）；tar 分片与文件名 key。
- [MosaicML Streaming documentation](source:streaming-docs)：官方文档（2025）；MDS 分片、弹性确定性、mid-epoch 续传、混合与 LRU 缓存。
- [Dolma](source:dolma-2024)：同行评议（ACL 2024）；3T token 语料、公开处理流水线与工具链。
- [Amazon S3 User Guide](source:s3-docs)：官方文档（2025）；对象语义、强一致性、multipart 与 range GET。
- [NVIDIA GPUDirect Storage Overview Guide](source:gpudirect-storage-docs)：官方文档（2026）；Lustre/WekaFS/NFS 的动态路由与直通 I/O。
- [FFCV](source:ffcv)：同行评议（CVPR 2023）；紧凑格式与批量解码（对照）。

## 覆盖检查与边界

本单元覆盖 `sys.hw.storage.sharding` 的 4 个要点：① WebDataset 以 tar 分片组织样本、文件名作为 key 对齐多模态样本（格式表、机制与边界）；② 按 rank/world_size 划分分片并在 epoch 间打乱分片顺序，兼顾负载均衡与确定性（划分公式、伪代码与误区）；③ MosaicML Streaming 将样本编码为可分片流式加载的格式并支持断点续传（MDS、elastic determinism、mid-epoch resume、LRU 缓存）；④ 分片大小需平衡顺序读吞吐、并行度与故障恢复粒度（$N_s\ge\alpha R$ 推导、权衡表与手算）。另覆盖并行文件系统（Lustre/GPFS/WekaFS/3FS/对象存储）的吞吐/元数据对照与手算。

边界划分：本页负责数据集分片、WebDataset/MDS、rank 划分、epoch 洗牌与并行文件系统；数据加载 worker、预取深度与 H2D 拷贝见 [数据加载管线与预取](unit:sys.hw.storage.dataloading)。page cache、缓存淘汰与检查点暂存见 [缓存、打包与预取调度](unit:sys.hw.storage.caching)，GDS/cuFile 直通与 KV/权重分层见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)，带宽-容量金字塔见 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)。语料清洗、去重与配比归 [数据预处理与加载系统](topic:sys.train.data)，其中打包细节与加载确定性分别在 [Tokenize、打包与分片格式](unit:sys.train.data.packing)、[流式加载、预取与训练确定性](unit:sys.train.data.loading)；集群调度与容错见 [集群调度、容错与检查点](topic:sys.train.cluster)，片上与 HBM 层级见 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)。
