---
uid: sys.hw.storage.dataloading
kind: unit
title: "数据加载管线与预取"
description: "从 DataLoader 多进程 worker、pin_memory 与异步 H2D，到预取深度、缓冲内存和 FFCV 紧凑格式，定量分析数据供给何时让 GPU 周期性空转。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

训练日志里常见一种波形：GPU 利用率在每步末尾掉到 60%，随后又回到 95% 以上；或者把 `num_workers` 从 4 加到 32 后，吞吐先升后降，节点内存却一路涨到告警。算力、显存与通信都正常时，这类现象通常来自数据加载管线：**CPU 侧的读、解码、变换、collate，或者进程间拷贝与预取队列，供不上 GPU 的消费速度**。

数据加载不是“把文件读进来”这一件事。一个 batch 要依次经过样本定位、读取、解码/反序列化、变换与拼接、collate、洗牌缓冲、pinned memory 与异步 H2D 拷贝，任何一段慢都会让 GPU 等。对 tokenized LLM，单个 token 只有 2–4 字节，原始带宽很小，瓶颈常出在元数据、随机访问、CPU 拼接或预取不足；对图像/视频，解码与样本体积会把瓶颈推到 CPU 与内存。PyTorch DataLoader 用多进程 worker 把上述工作移出主训练进程，用 `pin_memory` 与异步拷贝隐藏 H2D，用 `prefetch_factor` 提前准备 batch；但这些机制只有在 worker 数、预取深度与 GPU 步时间匹配时才有收益。

学完本单元，你应能：

1. 描述数据加载管线的各阶段、执行位置与常见瓶颈，区分“读得慢”“解得慢”“拼得慢”“拷得慢”与“GPU 本身慢”。
2. 写出 worker 数、供给时间、预取缓冲时间与内存、H2D 拷贝时间的公式，并用 GPU 步时间与目标利用率反推配置。
3. 解释 DataLoader 的 `num_workers`、`pin_memory`、`prefetch_factor`、`persistent_workers`、`in_order` 与 `worker_init_fn` 的作用及副作用。
4. 说明顺序读取大分片为什么优于海量小文件随机读，并用 FFCV 等紧凑格式的批量解码解释 CPU 瓶颈的缓解方式与适用边界。
5. 完成 worker 数、预取缓冲与 I/O 等待的手算，识别“worker 越多越快”“pin_memory 加速磁盘”“预取能隐藏一切”等误区。

## 先修、直觉与边界

先修是 [操作系统](topic:fnd.eng.os) 中的进程、线程、页缓存、文件描述符与调度；[存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 中的容量/带宽/延迟层次；以及 [GPU 架构与性能模型](topic:sys.hw.gpu) 中的 H2D 拷贝与异步执行。若想先理解 H2D 拷贝的流与事件，可读 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)。

把数据管线想成流水线：**存储是原料仓库**，**worker 进程是加工工位**，**队列与 pinned buffer 是传送带上的缓冲**，**GPU 是最终装配线**。仓库一次送一整托（大分片）比送一万个小零件（小文件）快；工位数量要与装配线节拍匹配，太多会抢 CPU、抢内存、抢内存带宽；传送带要有缓冲，否则装配线会等上一批货；工位加工时间有波动时，冗余工位与预取深度就是抗抖动手段。

直觉有三个边界。第一，**瓶颈会转移**：把存储从 HDD 换到 NVMe，可能让 CPU 解码成为新瓶颈；把 worker 从 4 加到 32，可能让内存带宽、IPC 或页缓存成为新瓶颈。第二，**吞吐不等于延迟**：聚合读带宽高不代表每个小文件打开快；对象存储聚合高但每个 GET 都有请求延迟。第三，**确定性是额外约束**：为了可复现，洗牌种子、样本顺序与断点游标必须跨 worker 数、rank 数与 world size 保持一致，不能只靠“随机打乱”。

本单元聚焦数据加载管线、worker/预取/H2D 调度与 CPU 瓶颈定位。分片格式、WebDataset/MDS 档案、按 rank 划分与 epoch 洗牌、并行文件系统吞吐/元数据在 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；OS page cache、缓存淘汰与检查点暂存/异步上传在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)；GDS/cuFile 直通与 KV/权重分层在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)。数据清洗、去重、配比、tokenize 与 token packing 的算法归 [数据预处理与加载系统](topic:sys.train.data)，打包格式见 [Tokenize、打包与分片格式](unit:sys.train.data.packing)，加载与确定性见 [流式加载、预取与训练确定性](unit:sys.train.data.loading)；集群级故障与慢卡归 [集群调度、容错与检查点](topic:sys.train.cluster)。本单元不重复这些内容。

## 定义、符号与假设

**定义（数据加载管线）。** 把存储中的样本转为 GPU 可消费张量的全部阶段：① 定位与顺序决定（manifest、shard/索引）；② 读取（顺序读、随机读、`mmap` 或对象 range GET）；③ 解码/反序列化（文本、tar、图像/视频、token ID 数组）；④ 变换（增强、裁剪、tokenize、拼接/打包）；⑤ collate（组 batch、补齐、类型转换）；⑥ 洗牌与缓冲（分片级/样本级）；⑦ pinned memory 与异步 H2D 拷贝。训练步只在最后一步消费张量，之前所有阶段都在 CPU 或存储侧。

**定义（worker 与预取）。** PyTorch DataLoader 在 `num_workers > 0` 时创建多进程 worker；每个 worker 负责读取数据集、执行 `__getitem__`/transform/collate，并把 batch 放入队列。`prefetch_factor` 是每个 worker 预先准备的 batch 数（`num_workers > 0` 时默认 2）；`persistent_workers=True` 让 worker 在 epoch 之间保持存活；`pin_memory=True` 把 batch 放入页锁定内存，使 H2D 拷贝可以异步/直接 DMA；`in_order=False` 允许乱序返回（只对 `num_workers > 0` 生效）。

**符号。** 每步 GPU 计算时间为 $t_c$，每步需要 $B$ 个样本；每个 worker 处理一个样本的平均 CPU 时间为 $t_s$（包含读、解码、变换、collate）；每 rank 有 $W$ 个 worker；预取因子为 $p$；样本大小为 $s$ 字节；目标 worker 利用率为 $\rho$；数据供给时间为 $t_d$；预取缓冲可覆盖的时间为 $T_{\text{buf}}$；缓冲内存为 $M_{\text{buf}}$；H2D 有效带宽为 $B_{\text{h2d}}$；小文件数为 $N_{\text{files}}$、每文件元数据操作数为 $c_{\text{meta}}$、元数据服务吞吐为 $C_{\text{MDT}}$。

**假设。** worker 之间独立、无共享可变状态；CPU 核与内存带宽足够；$t_s$ 是把读、解码、变换与 collate 合并后的平均值。若使用 `fork`/`spawn`、共享内存、GPU 解码或图捕获，$t_s$ 与内存开销会变化。对 LLM 文本，$s$ 按 token 字节计；对图像，$s$ 按解码后的张量字节计；若用 JPEG 等压缩格式传输，存储字节与内存字节不同。

**管线阶段与典型瓶颈：**

| 阶段 | 执行位置 | 单样本成本或指标 | 常见瓶颈 | 优化方向 |
| --- | --- | --- | --- | --- |
| 定位/顺序 | worker 或主进程 | 元数据操作 $c_{\text{meta}}$、shard 列表 | 海量小文件、目录遍历、LIST | manifest、大分片、确定性索引 |
| 读取 | 内核/存储/对象 | 读延迟与带宽 | 元数据、随机读、网络/对象限流 | 顺序大块、预取、page cache、GDS |
| 解码/反序列化 | CPU worker | $t_{\text{decode}}$ 每样本 | JPEG/视频解码、tar/压缩解包 | 批量解码、多线程/GPU 解码、紧凑格式 |
| 变换/collate/pack | CPU worker | $t_{\text{transform}}$ | Python GIL、逐样本转换、拷贝 | 向量化、JIT、多进程、少拷贝 |
| 洗牌/缓冲 | 主进程/worker | 缓冲与随机置换 | 缓冲太小、随机访问、顺序错乱 | 分片级洗牌、确定性种子、缓冲窗口 |
| pin/H2D | 主进程/拷贝引擎 | $T_{\text{h2d}}$ | pinned 内存不足、同步拷贝、PCIe 争用 | `pin_memory`、异步流、双缓冲 |
| GPU 计算 | GPU | $t_c$ | 算力/带宽/通信 | 与数据管线解耦；先确认不是数据问题 |

## 推导：worker 数、预取深度、缓冲与 H2D

### 1. 供给速率与 worker 数

每个 worker 平均用 $t_s$ 处理一个样本，$W$ 个 worker 的稳态供给率为 $W/t_s$ 样本/秒；GPU 每步消费 $B$ 个样本、步时间 $t_c$，需求率为 $B/t_c$。供得上的条件是

$$
\frac{W}{t_s} \ge \frac{B}{t_c}
\quad\Longrightarrow\quad
W \ge \frac{B t_s}{t_c}.
$$

工程上留出利用率余量 $\rho$（例如 0.7）以吸收样本大小、解码时间与调度抖动：

$$
W \ge \frac{B t_s}{\rho\, t_c}.
$$

此时稳态供给时间为 $t_d = B t_s/W$。在有足够缓冲时，步时间近似为

$$
t_{\text{step}} \approx \max(t_c, t_d).
$$

若 $t_d>t_c$，缓冲最终会被抽空，GPU 周期性等待；数据受限时的 GPU 忙碌比例（忽略其他开销）约为 $t_c/t_d$，I/O 等待比例约为

$$
\text{wait}_{\text{data}} \approx 1 - \frac{t_c}{t_d}, \qquad t_d>t_c.
$$

例如 $t_c=1.5$ s、$t_d=2.5$ s 时，GPU 约 40% 的时间在等数据。注意：这是稳态近似；实际还受首步预热、队列抖动、worker 负载不均、其他 rank 的影响。

### 2. 预取深度与缓冲

每个 worker 默认预取 $p$ 个 batch，总在途 batch 数为 $Wp$。$W$ 个 worker 并行生产 $Wp$ 个 batch 的墙钟时间约为

$$
T_{\text{buf}} \approx p\,B\,t_s,
$$

即预取能覆盖的最长存储/调度延迟量级。要隐藏一次延迟 $L$，需要 $T_{\text{buf}}\ge L$。缓冲内存为

$$
M_{\text{buf}} \approx W\,p\,B\,s,
$$

另需 pinned memory 与页缓存。增大 $p$ 能隐藏更长延迟，但内存线性增长；在 8 rank/节点、每 rank $W$ 个 worker 时，节点总缓冲是各 rank 之和，图像/视频场景很容易吃满内存。

### 3. H2D 拷贝

每个 batch 的 H2D 数据量为 $Bs$ 字节，异步拷贝时间为

$$
T_{\text{h2d}} \approx \frac{B s}{B_{\text{h2d}}}.
$$

对 tokenized LLM，取 $B=64$ 条序列、每条 4,096 token、每 token 4 字节：$Bs=64\times4096\times4\approx1.05$ MB；即使有效 H2D 带宽只有 25 GB/s，拷贝约 0.04 ms，远小于秒级步时间。对 $224\times224\times3$ 的 uint8 图像，64 张约 9.6 MB，拷贝约 0.4 ms；对 $1024\times1024\times3$（约 3.15 MB/张），64 张约 201 MB，拷贝约 8 ms，仍通常小于步时间，但 pinned 内存与缓冲压力显著上升。H2D 很少是 token 文本训练的主瓶颈，但可能是大图/视频、高并发推理或 pinned 内存不足时的瓶颈。

### 4. 大分片顺序读与海量小文件

若每个样本一个小文件，元数据时间为

$$
T_{\text{meta}} = \frac{N_{\text{files}}\,c_{\text{meta}}}{C_{\text{MDT}}},
$$

而数据读取时间为 $S_{\text{data}}/B_{\text{agg}}$。当 $N_{\text{files}}$ 到百万级、每个文件 4 次元数据操作、$C_{\text{MDT}}=20{,}000$ 次/秒时，$T_{\text{meta}}=200$ s；同样 1 TB 数据以 100 GB/s 读只需 10 s，元数据是数据的 20 倍。把样本打包进固定数量的顺序分片后，文件数降为 $N_s$，读取器一次打开、顺序读取、再在内存中按索引切样本，元数据开销骤降。这一权衡的完整分析（分片数量、rank 划分、恢复粒度）在 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)。

### 5. 紧凑格式与批量解码

FFCV 等紧凑格式把“每样本独立解码 + Python 变换 + 拷贝”改成“批量读取 + 批量解码 + 页锁定 + 异步传输 + JIT 编译”，目标是把 CPU 侧的固定开销摊薄，使 worker 的 $t_s$ 降低。它特别适合图像分类等小模型/中等规模训练，在特定设置下报告了显著缩短 ImageNet 训练时间（[FFCV](source:ffcv)，2023，同行评议，CVPR 2023）。但若模型本身已经是计算密集型、或数据格式需要复杂动态解码（视频、变长序列、多模态对齐），紧凑格式的收益会受预处理逻辑与编解码器限制；LLM 预训练更常用 tokenized 分片 + 流式读取（见 [MosaicML Streaming 文档](source:streaming-docs)，2025，官方文档）。

## 机制与伪代码：多进程 worker、预取与异步 H2D

```text
输入: dataset, batch 大小 B, worker 数 W, prefetch_factor p,
      pin_memory 标志, 计算步时间 t_c, 每样本 CPU 时间估计 t_s
1 若 W == 0: 主进程同步取数 (简单但会阻塞训练)
2 若需要确定性: 由 (base_seed, epoch, rank) 推导每个 worker 的种子
3 启动 W 个 worker (persistent_workers 可跨 epoch 复用):
4     worker w:
5         dataset 副本按 get_worker_info()/rank 分片，避免重复
6         for each sample:
7             data <- read/decode/transform/collate
8             batch <- collate(buffer)
9             put(batch) 到有界队列 (容量 p 个 batch/worker)
10 主进程:
11     按 in_order 规则从队列取 batch
12     若 pin_memory: 复制到 pinned buffer
13     在拷贝流上 H2D 异步拷贝，事件通知计算流
14     GPU step 使用该 batch; 与下一批取数/拷贝重叠
15     每步统计: worker CPU 时间、队列深度、H2D 时间、GPU 空闲
16     若队列常空且 worker 满载 -> 增 W 或降低 t_s (优化解码/变换)
17     若 worker 空闲且队列空 -> 查存储/元数据/网络延迟
```

**复杂度与资源。** 每样本 CPU 成本 $O(t_s)$，读入字节 $O(s)$；队列容量 $O(Wp)$ 个 batch，内存 $O(WpBs)$；H2D 时间 $O(Bs/B_{\text{h2d}})$。worker 进程数增加会带来进程启动/复制数据集、每进程 Python 解释器与页表开销；`persistent_workers=True` 省去每 epoch 重启，但会长期占用数据集副本与文件句柄。`worker_init_fn` 必须在每个 worker 中补种随机数，否则所有 worker 的增强可能相同；`IterableDataset` 若不在数据集内部按 `get_worker_info()` 分片，每个 worker 会重复同一份流。

**常见失败与回退。** 若 `pin_memory=True` 但 pinned 内存配额不足，分配会变慢或失败；若 H2D 同步（未用流/事件），拷贝不能与计算重叠；若 worker 数超过 CPU 核数或节点内存带宽，上下文切换与 NUMA 远端访问会让吞吐下降；若使用 `fork` 而数据集持有线程/锁/GPU 上下文，可能死锁或错误；若 `in_order=False`，训练看到的样本顺序改变，必须记录/复现。

## 手算示例：worker 数、预取缓冲与 I/O 等待

**1. LLM token 文本。** 每步 $B=64$ 条序列、$t_c=1.5$ s、每样本 $t_s=4$ ms（页缓存命中 + 轻量 collate），目标利用率 $\rho=0.7$：

$$
W \ge \frac{64\times0.004}{0.7\times1.5} = 0.244,
$$

取 1–2 个 worker 即可；8 rank/节点时 8–16 个 worker，远低于 CPU 核数。若 $t_s$ 升到 40 ms（例如复杂拼接或随机读），则 $W\ge64\times0.04/(0.7\times1.5)=2.44$，取 3–4 个 worker；每节点 24–32 个 worker，需要核算内存与核数。

**2. 图像。** 每步 $B=64$ 张、$t_c=1.5$ s、$t_s=60$ ms（JPEG 解码 + 增强 + collate）：需求率 $64/1.5=42.7$ 样本/s，单 worker 供给 $1/0.06=16.7$ 样本/s，$W\ge42.7/(0.7\times16.7)=3.65$，取 4 个 worker。若每个 worker 在 1.5 s 内只处理 25 张，四个 worker 共 100 张，供 64 张/步，有约 36% 余量；若 $t_s$ 抖动到 100 ms，供给降到 40 张/步，GPU 就开始等。

**3. 预取缓冲与内存。** 上述图像例子取 $p=2$、$W=4$、$B=64$。缓冲可覆盖时间 $T_{\text{buf}}\approx pBt_s=2\times64\times0.06=7.68$ s，足以覆盖百毫秒级存储延迟；内存 $M_{\text{buf}}\approx WpBs=4\times2\times64\times150.5\text{KB}\approx77$ MB/rank，8 rank/节点约 616 MB。若样本换成 $1024\times1024\times3$（约 3.15 MB），同样配置每 rank 约 1.61 GB、每节点约 12.9 GB，还没算 worker 自身与页缓存，容易 OOM。

**4. H2D。** 9.6 MB 的 batch 按 25 GB/s 拷贝约 $9.6\times10^6/(25\times10^9)=0.384$ ms；相对 1.5 s 步时间可忽略。若每张图 3.15 MB、$B=64$，则 201 MB 拷贝约 8 ms；若 H2D 有效带宽因 PCIe 争用降到 10 GB/s，则约 20 ms，开始需要更认真的双缓冲与流隔离。

**5. I/O 等待。** 若数据供给时间 $t_d=2.5$ s、计算 $t_c=1.5$ s，则稳态步时间是 2.5 s，GPU 忙碌比例约 $1.5/2.5=60\%$，I/O 等待约 40%；这与“GPU 利用率周期性掉到 60%”一致。若把 $W$ 加倍使 $t_d=1.25$ s，步时间回到 1.5 s，但需确认 worker 的 CPU/内存余量与 $t_s$ 是否因争用上升。

**6. 小文件对比。** 100 万个样本文件、每文件 4 次元数据操作、MDT 20,000 次/秒：$T_{\text{meta}}=10^6\times4/(2\times10^4)=200$ s；若改为 4,096 个分片、每片 2 次操作：$T_{\text{meta}}\approx0.41$ s。数据量 1 TB、100 GB/s 读需 10 s；小文件方案光元数据就比数据慢 20 倍。

## 变体、比较与权衡

| 加载方式 | 工作机制 | 适用场景 | 代价/限制 |
| --- | --- | --- | --- |
| 单进程 `num_workers=0` | 主进程同步取数 | 小数据集、调试、资源受限 | 阻塞训练；Python GIL 无法并行 |
| 多进程 map-style | 每个 worker 处理索引样本，按 sampler 组成 batch | 可随机访问的数据集、图像/表格 | 每 worker 数据集副本；随机读可能撞元数据 |
| 流式/IterableDataset | worker 顺序读分片流；需自行按 worker 分片 | 大规模语料、不能全量装入内存 | 需要确定性分片/断点续传；`in_order=False` 要记录顺序 |
| `pin_memory` + 异步 H2D | batch 放页锁定内存，拷贝流异步传输 | 有 GPU、H2D 不可忽略 | pinned 内存有限；不加速磁盘/解码 |
| `prefetch_factor`/队列 | 提前准备 $p$ 个 batch/worker | 隐藏延迟与抖动 | 内存线性增长；太大浪费/争用 |
| `persistent_workers=True` | worker 跨 epoch 复用 | epoch 很多、数据集初始化昂贵 | 长期占用内存/句柄；需正确清理状态 |
| 紧凑格式（FFCV 类） | 批量读取、批量解码、页锁定、JIT | CV/中等规模高吞吐加载 | 格式转换成本；对复杂/变长解码受限 |
| 存储直通（GDS） | 存储 DMA 到 GPU/直接读 | 大分片顺序读、解码轻的负载 | 不加速 CPU 解码；需兼容 FS/驱动（见 gds 单元） |

| 症状 | 可能原因 | 验证信号 | 处理 |
| --- | --- | --- | --- |
| GPU 周期性跌落、worker CPU 100% | $t_d>t_c$，解码/变换/collate 重 | 队列空占比、worker CPU 火焰图 | 优化 $t_s$、加 worker（在核数内）、向量化/批量解码 |
| worker 空闲、GPU 等 | 存储/元数据/网络延迟 | open/stat 次数、队列深度、存储读延迟 | 大分片顺序读、预取、page cache、减少小文件 |
| 加 worker 后吞吐反降 | CPU/内存/页缓存/IPC 争用 | 上下文切换、内存带宽、RSS | 降 worker、限制 OMP 线程、共享内存、绑核 |
| 内存上涨/OOM | 预取缓冲或 worker 副本过大 | $WpBs$、RSS、pinned memory | 降 $p$/$W$、减小样本尺寸、清理缓存 |
| GPU 空档但与数据无关 | 通信、检查点、降频、慢卡 | 时间线对齐 NCCL/checkpoint/DVFS | 查对应阶段，不误改 DataLoader |

## 常见误区、反例与失效条件

1. **误区：worker 越多数据供给越快。** worker 超过核数会上下文切换、争抢内存带宽与页缓存；每个 rank 都开很多 worker 时，节点进程数可达数百，每个进程还有独立的 Python 解释器、数据集对象与预取缓冲。反例：4 worker 时 $t_d$ 已小于 $t_c$；加到 32 后 RSS 从 0.6 GB 涨到 13 GB，吞吐反而下降。
2. **误区：`pin_memory=True` 会加速磁盘读取或解码。** 它只让 batch 进入页锁定内存、使 H2D 可以异步/直接 DMA，避免额外的页锁定拷贝；不会让 NVMe 更快、JPEG 解码更少，还会占用不可换出的内存。对 token 语料，H2D 本来只占毫秒级，收益更小。
3. **误区：预取能隐藏所有 I/O 延迟。** 预取只把未来 batch 提前放进内存；若 $t_d>t_c$，队列会持续变空，GPU 仍要等；若一次存储延迟超过 $T_{\text{buf}}$，抖动仍会穿透。预取深度受内存限制，队列不是越大越好。
4. **误区：GPU 利用率低一定是数据加载问题。** 可能来自计算内核效率、集合通信、流水线气泡、检查点写入、降频或慢卡。需要用时间线区分；数据加载的典型特征是 worker 忙、队列常空、GPU 空档与 batch 到达对齐。例如 [Chopper](source:chopper-2025)（2025，预印本）在 8×MI300X 上用 FSDP 训练 Llama 3 8B 的刻画发现，频点/DVFS 开销是该特定配置中理论性能与实际性能差距的最大来源，说明归因必须测量，不能默认是 DataLoader。
5. **误区：小文件与顺序大分片一样快。** 小文件把 open/stat/close 等元数据操作摊到每个样本；1M 文件可造成 200 s 级开销，而几千个分片不到 1 s。并行文件系统擅长大块并行 I/O，不等于小文件元数据也线性扩展。
6. **误区：`in_order=False` 只是“更快”，不影响训练。** 它改变返回顺序；对需要严格复现、断点续传或与数据游标耦合的任务，必须记录样本顺序/种子，否则不同配置看到的 batch 组成不同。
7. **误区：`IterableDataset` 设置 `num_workers` 就自动分片。** DataLoader 会把数据集对象复制给每个 worker，若数据集内部不按 `get_worker_info()` 分片，每个 worker 会重复同一条流；`worker_init_fn` 也必须在每个 worker 中独立设种子，否则增强/洗牌可能相同。

**失效条件：** CPU 核数/内存带宽不足；pinned memory 配额小；存储为海量小文件或对象存储高延迟 GET；datasets 持有线程/锁导致 `fork` 问题；`persistent_workers` 持有过期状态；样本长度极端不均导致某些 worker 长尾；检查点/通信与数据读取争用 PCIe；GPU 侧 kernel 或通信成为真实瓶颈。 

## 前沿与开放问题

**DataLoader 的工程化参数。** [PyTorch DataLoader 文档](source:pytorch-data-docs)（2025，官方文档）给出 `num_workers`、`pin_memory`、`prefetch_factor=2`、`persistent_workers`、`worker_init_fn`、`in_order` 等接口与多进程加载语义；这些选项把“多进程取数 + 预取 + 页锁定 + 异步 H2D”变成常规配置，但需要应用根据 CPU/内存/步时间调参。文档也提醒 `spawn` 下 `worker_init_fn` 不能是不可序列化对象、`IterableDataset` 的长度启发式等细节。

**紧凑格式与批量解码。** [FFCV](source:ffcv)（2023，同行评议，CVPR 2023）通过紧凑文件格式、批量解码、页锁定、异步传输与 JIT 编译消除数据瓶颈，报告在单机上显著缩短 ImageNet 训练；它主要面向 CV/小模型。LLM 预训练更常用 tokenized 分片 + 流式读取，因为每个 token 的解码很轻，核心矛盾变成元数据、顺序确定性与恢复（见 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding) 与 [MosaicML Streaming 文档](source:streaming-docs)，2025，官方文档）。

**大规模语料与可复现性。** [Dolma](source:dolma-2024)（2024，同行评议，ACL 2024）公开了 3T token 语料、处理流水线与工具链，说明可复现的数据供给不仅要有分片，还要记录清洗、去重、配比与版本；数据加载需要与这些元数据配合，才能做到断点续传与确定性。相关管线语义归 [数据预处理与加载系统](topic:sys.train.data)。

**直通 I/O 与存储协同。** [GPUDirect Storage 文档](source:gpudirect-storage-docs)（2026，官方文档）让大块数据可直接从存储 DMA 到 GPU，减少 CPU bounce buffer；对数据加载，它能降低读路径的 CPU 占用与延迟，但不能加速 JPEG/视频解码或 Python collate。是否值得取决于 $t_s$ 的构成与 PCIe 拓扑（详见 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)）。

**开放问题：** ① 如何在不增加内存的前提下，让预取深度随存储延迟与 GPU 步时间自适应？② 如何把解码/tokenize 卸载到 GPU 或专用解码器，避免 CPU 成为固定瓶颈？③ 如何在保持确定性、断点续传与样本顺序的前提下自动重配 worker/rank 数？④ 多租户共享存储/CPU 时如何做 I/O 与 CPU 配额，避免噪声邻居？⑤ 如何用低开销监控记录每 rank 的队列深度、worker 各阶段耗时与样本顺序哈希，使瓶颈归因可复现？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：DataLoader 的 `num_workers` 为什么能隐藏 I/O 与预处理？它不能解决什么？** 多进程 worker 把读、解码、变换、collate 移到主训练进程之外，并与 GPU 计算并行；配合 `prefetch_factor` 提前准备 batch，配合 `pin_memory` + 异步 H2D 隐藏拷贝。但它不能提高存储本身的持续带宽、不能加速一个已经占满 CPU 的解码器；当 $t_d>t_c$ 时队列仍会抽空，worker 过多还会争用 CPU/内存/IPC。

**2. 计算：$B=64$、$t_c=1.5$ s、$t_s=60$ ms、$\rho=0.7$，需要多少 worker？若 $p=2$、$W=4$，预取缓冲时间和内存各多少（样本 150.5 KB）？** $W\ge64\times0.06/(0.7\times1.5)=3.66$，取 4；$T_{\text{buf}}\approx pBt_s=2\times64\times0.06=7.68$ s；$M_{\text{buf}}\approx WpBs=4\times2\times64\times150.5\text{KB}\approx77$ MB/rank（8 rank/节点约 616 MB）。若样本 3.15 MB，则每 rank 约 1.61 GB、每节点约 12.9 GB。

**3. 计算：若数据供给时间 $t_d=2.5$ s、计算 $t_c=1.5$ s，GPU 利用率约多少？数据受限时的等待比例是多少？** 稳态步时间由数据决定为 2.5 s，GPU 忙碌比例约 $1.5/2.5=60\%$，等待约 40%。若把 $t_d$ 降到 1.25 s，步时间回到 1.5 s；但需检查 worker 是否因加进程而让 $t_s$ 上升或内存不足。

**4. 诊断：GPU 利用率周期性掉到 60%，节点 CPU 100%，但你说不清是数据还是别的阶段。你的排查步骤？** 先看时间线：GPU 空档是否与 batch 到达/队列为空对齐；若对齐且 worker 满载，则测 $t_d$ 与 $t_c$，把 $t_s$ 拆成读、解码、变换、collate、IPC；若读占比高，查小文件/随机读/存储延迟，改大分片顺序读；若解码/变换占比高，优化 CPU 或加 worker（在核数/内存内），考虑批量解码/GPU 解码/FFCV；若 worker 等待锁/IPC，检查共享内存与 collate；若 GPU 空档与 NCCL/checkpoint/降频对齐，则查对应阶段。再核对每 rank 步时间分布，排除慢卡或样本不均衡。

**5. 设计：为 8 rank/节点、每 rank 64 样本/步、步时间 1.5 s 的图像任务设计加载配置，并说明如何防止内存爆炸与顺序错乱。** 先用 $W\ge Bt_s/(\rho t_c)$ 估 worker，再按节点总核数与内存约束裁减；预取 $p=2$ 起，按 $M_{\text{buf}}=WpBs$ 核算每 rank 与每节点内存（含 pinned 和页缓存）；使用大分片顺序读 + 确定性分片/种子，保存 epoch/shard/样本游标；`worker_init_fn` 为每个 worker 设独立种子；若样本长短差异大，按长度分桶/重排以避免尾部；用 `persistent_workers` 时确认数据集状态可复用；监控队列深度、worker CPU、H2D 时间与 GPU 空档，必要时用共享内存或紧凑格式降低拷贝。顺序敏感时避免无记录的 `in_order=False`。

## 参考资料

- [PyTorch DataLoader documentation](source:pytorch-data-docs)：官方文档（2025）；多进程 worker、`pin_memory`、`prefetch_factor`、`persistent_workers`、`worker_init_fn`、`in_order`。
- [FFCV](source:ffcv)：同行评议（CVPR 2023）；紧凑格式、批量解码、页锁定、异步传输与 JIT。
- [MosaicML Streaming documentation](source:streaming-docs)：官方文档（2025）；流式数据加载、分片、确定性洗牌与断点续传。
- [Dolma](source:dolma-2024)：同行评议（ACL 2024）；3T token 语料与数据处理流水线。
- [Chopper](source:chopper-2025)：预印本（2025）；多级 GPU 刻画与 LLM 训练低效归因的特定案例。
- [NVIDIA GPUDirect Storage Overview Guide](source:gpudirect-storage-docs)：官方文档（2026）；直通 I/O 与数据加载的关系。

## 覆盖检查与边界

本单元覆盖 `sys.hw.storage.dataloading` 的 4 个要点：① DataLoader 多进程 worker、`pin_memory` 与异步 H2D 拷贝隐藏 I/O 与预处理（管线表、API 语义、伪代码与 H2D 公式）；② 顺序读取大分片优于海量小文件随机读、避免元数据瓶颈（元数据时间模型与 1M 文件/4,096 分片手算）；③ 预取深度与 worker 数需匹配 GPU 步时间，过多 worker 会争用 CPU/内存（$W$、$T_{\text{buf}}$、$M_{\text{buf}}$、$t_d$ 推导与手算）；④ FFCV 等紧凑格式通过批量解码缓解数据加载瓶颈（机制、适用边界与误区）。同时给出 GPU 等待比例与瓶颈定位表。

边界划分：分片格式、WebDataset/MDS、按 rank 划分、epoch 洗牌、并行文件系统与元数据在不同单元展开（[分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)）；OS page cache、缓存淘汰、检查点暂存与异步上传在 [缓存、打包与预取调度](unit:sys.hw.storage.caching)；GDS/cuFile 直通与 KV/权重分层在 [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)；存储层次与 offload 条件在 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)。数据清洗、去重、配比、tokenize 与 token packing 属 [数据预处理与加载系统](topic:sys.train.data)（打包见 [Tokenize、打包与分片格式](unit:sys.train.data.packing)，加载与确定性见 [流式加载、预取与训练确定性](unit:sys.train.data.loading)）；集群调度、慢卡与故障归 [集群调度、容错与检查点](topic:sys.train.cluster)；GPU 内 HBM/SMEM 访问归 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)。
