---
uid: sys.train.data.loading
kind: unit
title: "流式加载、预取与训练确定性"
description: "从全局批次到 rank 切分、确定性采样游标与流式分片读取，推导供给吞吐、预取缓冲与同步数据并行下的慢 rank 等待，并给出可续训的加载状态设计。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

训练日志常见 GPU 利用率周期性下陷：算力、显存与通信正常，但每步末尾或换分片时掉到 60% 再恢复；断点续训后验证损失跳变，事后发现有些样本看了两遍、有些被跳过；改一次数据并行度，同一份数据却像换了顺序。token 化后每步字节数很小（手算中每 rank 每步只有 256 KiB），问题通常不在“磁盘带宽不够”，而在**确定性、尾延迟与同步等待**：某 rank 读分片卡住、worker 预取读过头、游标没回退到已消费位置，或慢 rank 让整个数据并行组在 AllReduce 前等待。

本单元回答：训练侧如何按 global batch 把样本分给各 rank，如何用无状态映射与流式读取保证全局顺序可复现、可续接，如何设计预取与 worker 隐藏 I/O 抖动，以及如何判断数据供给是否成为瓶颈。上游 tokenize 与分片格式见 [Tokenize、打包与分片格式](unit:sys.train.data.packing)，配比与采样分布见 [数据配比与课程](unit:sys.train.data.mixture)。

学完本单元，你应能：

1. 写出连续/交错 global batch 到 rank 的映射，说明 4D 并行下只有 DP 副本切样本、CP 切序列、TP/PP 复制数据。
2. 推导消费速率、供给速率、预取深度与缓冲内存，解释同步 DP 下慢 rank 概率如何随副本数放大。
3. 设计含 data_version、seed、epoch、step、已消费计数与并行配置的加载状态，完成续训不重复不遗漏。
4. 说明分片顺序、epoch 打乱与 shuffle buffer 的组合，比较常见加载器，并识别至少五类误区。

## 先修、直觉与确定性边界

先修是 [Tokenize、打包与分片格式](unit:sys.train.data.packing)（token 分片与样本索引）、[数据并行（DP / FSDP）](unit:sys.train.parallel.dp)（DP 副本与同步）、[数据加载管线与预取](unit:sys.hw.storage.dataloading)（worker、预取与 H2D 机制）与 [数据顺序、采样与可复现性](unit:core.pretrain.batch.ordering)（打乱缓冲与顺序的统计影响）。

加载像供水系统：DP rank 是用户，global batch 是总水表，worker 是水泵，prefetch buffer 是水塔，shard 是水段；AllReduce 是大家同时交水、最慢的一户决定下一轮何时开始。断点续训像回放磁带：保存播放位置与桌上牌面（已消费样本、epoch、打乱状态），不能用预取已读却未消费的位置。**平均流量足够不代表不断水**——尾延迟与慢 rank 会让全系统停顿；对 token 语料平均字节很小，要设计的是延迟、抖动与一致性。

边界：顺序与打乱统计归 [数据顺序、采样与可复现性](unit:core.pretrain.batch.ordering)；进程与 H2D 机制归 [数据加载管线与预取](unit:sys.hw.storage.dataloading)；并行文件系统与 WebDataset/MDS 语义归 [存储层次与数据供给](topic:sys.hw.storage) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；检查点/故障归 [集群调度、容错与检查点](topic:sys.train.cluster)，MFU/goodput 归 [吞吐、MFU 与成本](topic:sys.train.efficiency)。

## 定义、符号与假设

**定义**：global batch $B$ 是一次优化器步消费的样本数（token 语料中样本为打包后的定长序列）；数据并行副本数 $R_{\text{dp}}$，梯度累积 $a$，每 rank 每微批 $m=B/(R_{\text{dp}}a)$。**确定性采样器**由 (data_version, seed, epoch, step, DP rank, 微批, 位置) 的纯函数给出样本索引，不依赖 worker 数、预取深度或恢复次数。**弹性确定性**指全局样本序列（或每步全局 batch 并集）不随 $R_{\text{dp}}$ 与 worker 数变化，只改变各 rank 切片。**数据游标**是提交到检查点的已消费计数 $(v,\text{seed},e,s,C)$；预取已读未消费的位置不计入。

**两种映射**（$r\in[0,R_{\text{dp}})$、$k\in[0,a)$、$i\in[0,m)$）：

$$
g_{\text{contig}}(s,r,k,i)=sB+r\,ma+k\,m+i,
\qquad
g_{\text{interleave}}(s,r,k,i)=sB+kR_{\text{dp}}m+iR_{\text{dp}}+r.
$$

**消费、供给、预取与慢 rank**：

$$
r_{\text{rank}}=\frac{BL}{R_{\text{dp}}\,t_{\text{step}}},
\qquad
S_{\text{rank}}=Wq,
\qquad
Wq\ge\frac{r_{\text{rank}}}{\rho_d},
\qquad
p\,t_{\text{step}}\ge T_{\text{lat}},
$$

$$
\Pr[\text{至少一个 rank 停顿}]=1-(1-q_s)^{R_{\text{dp}}}\approx1-e^{-q_sR_{\text{dp}}},
\qquad
M_{\text{pref}}=p\cdot\frac{BL}{R_{\text{dp}}}\cdot b_{\text{token}}.
$$

符号：$B,L,t_{\text{step}},r_{\text{rank}},W,q,S_{\text{rank}},\rho_d,p,T_{\text{lat}},q_s,b_{\text{token}},M_{\text{pref}}$ 依次为全局批、序列长度、步时间、每 rank token 需求、worker 数、单 worker 吞吐、每 rank 供给、供给利用率、预取步数、尾延迟、单 rank 停顿概率、token 字节与预取内存。**假设**：同步数据并行且各 DP rank 在 AllReduce 前对齐；$B$ 可被 $R_{\text{dp}}a$ 整除（否则 `drop_last` 或补齐并约定末批）；$t_{\text{step}}$ 主要由计算与通信决定；worker 独立。

## 推导：全局批次划分、供给约束与慢 rank 放大

### 1. 4D 并行下谁切样本

记总卡数 $R_{\text{total}}=R_{\text{dp}}C_{\text{cp}}T_{\text{tp}}P_{\text{pp}}$。**只有 $R_{\text{dp}}$ 个数据并行副本各自消费不同样本**；TP 与 PP 组内看到相同的 token（或隐藏维/层分片），CP 把同一条 $L$ 长序列沿序列维切成 $L/C_{\text{cp}}$ 段。因此每 rank 每步 token 数是 $BL/(R_{\text{dp}}C_{\text{cp}})$，而不是 $BL/R_{\text{total}}$。若用全局 rank id 当分片下标，TP/PP 会拿到不同样本、CP 会把同一样本重复计数；必须用 DP 组内编号 `dp_rank`，CP 组共享同一份样本切片。

### 2. 两种映射与续接

$g_{\text{contig}}$ 让 rank $r$ 在一步内拿到连续索引 $[sB+rma,\ sB+rma+ma)$，微批 $k$ 再切出 $m$ 条：顺序读、与分片偏移对齐好，适合 token 分片，但若数据按来源/长度排序，连续索引会让不同 rank 分布不均。$g_{\text{interleave}}$ 在微批内按 rank 轮转，把样本分散到所有 rank，利于域/长度均衡但随机读更多。关键是二者都是纯函数：给定 $s$、$r$ 与配置即可算出索引，无需保存每 rank RNG；改变 worker 数或预取深度不影响索引。若 $R_{\text{dp}}$ 改变，同一步全局并集仍是 $[sB,(s+1)B)$（弹性确定性），但各 rank 切片变化，权重不会逐位一致；数据层可做到全局序列相同，不能承诺每 rank 相同。

### 3. 供给、预取与缓冲

每 rank 每步需求 $r_{\text{rank}}=BL/(R_{\text{dp}}t_{\text{step}})$，$W$ 个 worker 供给 $S_{\text{rank}}=Wq$，要求 $S_{\text{rank}}\ge r_{\text{rank}}/\rho_d$（$\rho_d<1$ 留余量）。$q$ 必须包含读、解码、拼接与 IPC 成本；若 $q$ 接近共享网络/磁盘上限，多 rank 会相互争抢，需按节点总需求核算。预取深度 $p$ 决定缓冲可覆盖的最长停顿：$p\,t_{\text{step}}$ 必须大于分片读取/解码的 p99 尾延迟 $T_{\text{lat}}$，否则长尾会穿透成 GPU 等待。缓冲内存 $M_{\text{pref}}=p\cdot(BL/R_{\text{dp}})\cdot b_{\text{token}}$；对 token 数据该值很小，预取深度主要受延迟而非内存限制。

### 4. 慢 rank 放大

同步数据并行一步的时间约为 $t_{\text{step}}=t_{\text{compute}}+\max_r t_{\text{data},r}$。设单 rank 单步存在未隐藏停顿的概率为 $q_s$，至少一个 rank 停顿的概率为 $1-(1-q_s)^{R_{\text{dp}}}$，小 $q_s$ 大 $R_{\text{dp}}$ 时约 $1-e^{-q_sR_{\text{dp}}}$。例如 $R_{\text{dp}}=1{,}024$、$q_s=0.2\%$ 时约 87% 的步至少有一个 rank 停顿；单 rank 概率低到 0.02% 仍有 18.5% 的步命中。若每次停顿平均暴露 $\Delta$，期望步时间增加约 $\Delta\cdot\Pr[\text{至少一个}]$（多个停顿取最大而非相加，这是近似）。**尾延迟经副本数放大后变成全局步时间**，因此降低 $q_s$ 与缩短 $\Delta$ 同样重要。

## 机制与算法：流式读取、预取与可恢复游标

### 1. 流式读取与 epoch 打乱

不把全量语料一次解压进内存，而是按分片清单顺序/置换读取：每个 epoch 用种子 $H(\text{seed},e)$ 生成分片顺序，读分片时只取所需样本偏移，本地缓存命中则省远端拉取。分片内顺序可由 `shuffle buffer` 或样本索引随机化，必须由种子确定且可由种子+位置重建。**不要物化全量样本置换**：1T token、$L=8{,}192$ 时约 $1.22\times10^8$ 条序列，8 字节索引表约 977 MB；分片级置换只需 32 KB，加 10,000 条序列的 shuffle buffer（80 KB）即可局部随机化。

### 2. worker、预取与异步 H2D

PyTorch DataLoader 的 `num_workers` 把读取/解码/拼接放到子进程，`prefetch_factor` 提前准备 batch，`pin_memory` 用页锁定内存支持异步 H2D，`persistent_workers` 在 epoch 间保留进程（[PyTorch DataLoader 文档](source:pytorch-data-docs)，2025，**官方文档，一手**）。token 分片单样本小、解码便宜，多 worker 收益有限，反增进程启动、内存复制、IPC 与 CPU 超额订阅；一个 rank 用 0–2 个 worker 往往足够。多 worker 时须让每个 worker 的样本范围互不重叠，且全局索引不依赖 worker 数。`pin_memory` 只影响 H2D，不加速磁盘；本配置每步 256 KiB，H2D 为微秒级。

### 3. 可恢复游标与重放

下面伪代码中 `dp_rank` 为 DP 组内编号，$C_{\text{cp}}$ 切序列但不切样本。

```text
输入: data_version, seed, N_seq, B, R_dp, a, start_step
输出: 每个 DP rank 每步的微批
1  m ← B / (R_dp · a); assert B % (R_dp·a) == 0
2  e ← epoch_of(start_step); s ← step_in_epoch(start_step)
3  loop:
4      shard_order ← permute(shard_ids, seed=H(seed, e))
5      sample_order ← f(shard_order, shuffle_seed(e))   # 分片置换 + 缓冲
6      for s in current epoch:
7          for k in 0..a-1:
8              for i in 0..m-1:
9                  idx ← sample_order[ s·B + k·R_dp·m + i·R_dp + r ]
10                 yield fetch(idx)          # 经预取队列/本地缓存
11          optimizer step
12         on save_checkpoint(s):
13             save {data_version, seed, e, s, consumed=(e·steps_per_epoch+s)·B,
14                   R_dp, C_cp, B, a}
15      e ← e+1; s ← 0
```

复杂度：索引每样本 $O(1)$，每步 $O(B)$；内存 $O(B/(R_{\text{dp}}a)+p\cdot B a)$ 加缓冲与分片清单 $O(N_s)$，不随总样本数 $N$ 线性增长。恢复协议：① 校验 `data_version`、tokenizer hash 与分片清单；② 读 checkpoint 的 $e,s,C,R_{\text{dp}},C_{\text{cp}},B,a$；③ 忽略 worker/预取内部状态，按映射从下一步重建并跳过已消费样本；④ 并行配置变化时先确认全局 batch 并集与末批规则；⑤ 恢复后对比 batch 哈希并做跨 rank 重复检查；⑥ 加载失败只重试失败分片，失败期间不推进游标。

## 手算示例：每 rank 数据率、预取缓冲与续训代价

设 $B=8{,}192$、$L=8{,}192$，世界规模 1,024 张卡且 TP=PP=CP=1，故 $R_{\text{dp}}=1{,}024$；$a=4$，$m=B/(R_{\text{dp}}a)=2$ 条；$t_{\text{step}}=12$ s。

**1. 数据量与消费速率。** 每 rank 每步 8 条 × 8,192 = 65,536 token，4 B/token 为 256 KiB；每微批 2 条 = 64 KiB。每 rank 消费 $65{,}536/12=5{,}461$ token/s，全局 5.59M token/s。1T token 约 14,901 步，12 s/步下约 49.7 小时。

**2. 供给、预取与 H2D。** 每 rank 2 个 worker、每 worker 20 万 token/s，则供给 40 万 token/s，利用率仅 $5{,}461/400{,}000=1.37\%$——平均速率远不是瓶颈。$p=8$ 步缓冲 $8\times256\text{ KiB}=2$ MiB（$p=2$ 为 512 KiB）。H2D：64 KiB 以 25 GB/s 拷贝约 2.62 µs/微批、整步约 10.5 µs，相对 12 s 可忽略。**结论**：token 化数据下 `pin_memory`/异步 H2D 不是主瓶颈；影响步时间的是尾延迟、慢 rank、CPU 争抢与确定性。

**3. 慢 rank 放大。** 单 rank 每步未隐藏停顿 $q_s=0.2\%$、$R_{\text{dp}}=1{,}024$ 时，$1-0.998^{1024}\approx87.1\%$ 的步至少一个 rank 停顿；若每次暴露 0.5 s，期望增加约 0.436 s（约 3.6%）。把 $q_s$ 降到 0.02% 概率为 18.5%，期望增加约 0.77%。1,024 副本下千分之一的单 rank 停顿已相当频繁；预取只覆盖短于 $p\,t_{\text{step}}$ 的停顿。

**4. 续训代价。** 每 50 步检查点，均匀故障下平均重做 25 步 = $25\times12=300$ s = 5 分钟；若把预取读指针（提前 8 步）当游标，恢复后会跳过或重复 8 步（本配置 $8\times8{,}192=65{,}536$ 条样本）。

## 变体与比较：加载器与分片读取方案

| 方案 | 顺序/弹性确定性 | 续训状态 | 适用与注意 |
| --- | --- | --- | --- |
| PyTorch DataLoader（map-style / Iterable） | map 依赖 sampler 种子与 `set_epoch`，改 rank 需重切；Iterable 由数据源决定，需自行按 worker/rank 切分 | 需自行保存 epoch/step/已消费索引；Iterable 还需分片进度 | 小中规模或流式数据；提供 worker、`prefetch_factor`、`pin_memory`；注意 `drop_last` 与 worker 不重叠 |
| MosaicML Streaming（MDS） | 官方文档称支持确定性洗牌与弹性确定性 | 提供数据集/加载器状态恢复，支持 mid-epoch 续传 | 大规模 token/多模态分片；分片流式、本地缓存；按版本核对 API |
| WebDataset（tar 分片） | 分片/节点切分与确定性 shuffle；由 epoch 决定 | 需按分片与样本偏移记录进度 | 视觉/多模态与大文件；`shuffle`/`detshuffle` 缓冲；token 需自定义编码 |
| 自定义 token 分片加载器 | 可完全无状态映射与弹性确定性 | 保存 $(v,\text{seed},e,s,C)$ 即可重建 | 追求简洁与确定性；自建 worker/预取/缓存 |

MosaicML Streaming 与 WebDataset 的描述依据其官方文档与仓库（[MosaicML Streaming 文档](source:streaming-docs)，2025，**官方文档，一手**；[WebDataset 仓库](source:webdataset-repo)，2025，**开源项目，一手**）；具体 API/默认值以版本为准。

| 失效模式 | 现象 | 诊断 | 处理 |
| --- | --- | --- | --- |
| 平均供给不足 | 利用率下滑、队列空、data wait 增长 | 实际 token/s 与 $r_{\text{rank}}$、worker CPU | 增加有效 worker、紧凑格式、减少在线解码 |
| 尾延迟/慢 rank | 步时间尖峰、个别 rank data wait 高 | 分片 p99、逐 rank data wait | 加深预取、本地缓存、并行读、缩短分片 |
| worker 超额订阅 | CPU 100%、上下文切换高、吞吐反降 | 每节点进程数、核数、内存复制 | 减少 worker、绑核、限制每节点 rank/worker |
| 续训重复/遗漏 | 恢复后 loss 跳变、批哈希不一致 | 已消费 vs 预取游标、epoch、seed | 只保存步边界已消费计数；校验版本与配置 |
| rank 样本重叠 | 不同 rank 看到同样本 | 检查 DP 组内 rank 与 TP/PP/CP | 用 `dp_rank` 切样本；CP 组共享样本切片 |

## 常见误区、反例与失效条件

1. **误区：global batch 平均分给所有 GPU rank。** 4D 并行下只有 DP 副本切样本；TP/PP 组内看相同 token，CP 把同一条序列沿长度切开。用全局 rank id 生成下标会让 TP/PP 拿到不同样本、CP 重复计数；应用 DP 组内 rank，每 rank token 为 $BL/(R_{\text{dp}}C_{\text{cp}})$。

2. **误区：平均吞吐达标就不会 GPU 空转。** 平均供给率哪怕只有需求的 1%，步时间仍由最慢 rank 决定；$R_{\text{dp}}=1{,}024$、单 rank 停顿 0.2% 时 87% 的步至少一个 rank 停顿。诊断看 data wait 最大值与 p99，不是均值。

3. **误区：断点续训只需保存模型、优化器与步数。** 还需 data_version、tokenizer hash、seed、epoch、步边界已消费计数、$R_{\text{dp}}$、$C_{\text{cp}}$、$B$、$a$ 与末批规则；预取读指针不能当游标。反例：预取提前 8 步却保存读指针，恢复后跳过 8 步（65,536 条样本）。

4. **误区：固定种子就保证顺序完全一致。** worker 数、分片分配、`set_epoch`、`IterableDataset` 的 `worker_info`、rank 数、预取顺序与数据版本都会改变顺序；需无状态映射并跨 worker/rank 做批哈希与查重，弹性恢复验证对比全局 batch 并集。

5. **误区：prefetch、worker、`pin_memory` 能隐藏一切，worker 越多越快。** 预取只覆盖 $p$ 步；worker 过多会 CPU 超额订阅、增加复制与上下文切换；token 分片字节流量小，多 worker 常无收益；`pin_memory` 只优化 H2D。

失效条件：$B$ 不能被 $R_{\text{dp}}a$ 整除且未约定末批；样本变长未打包导致每步 token 不均；`drop_last` 不一致；检查点在步中被异步写入；某 rank 用不同数据版本或 tokenizer；分片重试期间游标推进；worker 各自随机打乱；弹性恢复改了 $B$ 却未重新定义 token 进度。

## 2024 年后的前沿与开放问题

2024 年以来，加载侧进展主要是把确定性、可续传与弹性做成格式/库能力：MosaicML Streaming 文档（[MosaicML Team, 2025](source:streaming-docs)，2025，**官方文档，一手**）描述 MDS 分片的流式读取、确定性洗牌与断点续传；WebDataset 仓库（[WebDataset Contributors, 2025](source:webdataset-repo)，2025，**开源项目，一手**）提供 tar 分片与流式管道；PyTorch DataLoader 文档（[PyTorch Team, 2025](source:pytorch-data-docs)，2025，**官方文档，一手**）更新 worker、预取、`pin_memory` 与持久 worker 语义。更早的 FFCV（[Leclerc et al., 2023](source:ffcv)，CVPR 2023，**同行评议**）用紧凑格式与专用加载路径移除数据瓶颈，但证据以视觉训练为主；NSP（[Wang et al., 2026](source:nsp-2026)，2026，**预印本**）研究变长序列的嵌套序列并行，序列长度可变时每 rank token 数与步时间也变化，给调度带来新约束。

开放问题：① 弹性伸缩如何在不重复/不遗漏下重新切分 global batch 并对齐优化器状态与游标；② 异步预取与检查点如何保证“已消费”语义；③ 尾延迟、分片放置与重试如何做成可预测 SLA；④ 变长/多模态样本下 DP 负载均衡与 packing 如何联合设计；⑤ 是否需要统一的游标与 manifest schema；⑥ 数据等待、慢 rank 与故障指标如何进入 goodput 报告。

## 自测与面试追问

以下 4 题按计算、供给、放大与续训递进，用于自测而非企业真题。

**1. 计算：$B=8{,}192$、$R_{\text{dp}}=256$、$a=8$。求每微批样本数；取 $s=10$、$r=5$、$k=2$、$i=3$，分别用连续与交错映射求全局索引。** $m=8{,}192/(256\times8)=4$。交错 $g=10\times8{,}192+2\times256\times4+3\times256+5=81{,}920+2{,}048+768+5=84{,}741$；连续 $g=10\times8{,}192+5\times32+2\times4+3=82{,}091$；两者都在第 10 步区间 $[81{,}920,90{,}112)$ 内。

**2. 供给：$B=8{,}192$、$L=8{,}192$、$R_{\text{dp}}=1{,}024$、$t_{\text{step}}=12$ s。每 rank 每步多少 token/字节？需求多少 token/s？每 worker 20 万 token/s 时 1 个 worker 利用率多少？** 每 rank 每步 8 条 × 8,192 = 65,536 token = 256 KiB；需求 $65{,}536/12=5{,}461$ token/s；1 个 worker 利用率 $5{,}461/200{,}000=2.7\%$。平均供给远不是瓶颈，瓶颈在尾延迟、慢 rank 与确定性。

**3. 放大：$R_{\text{dp}}=2{,}048$，单 rank 每步未隐藏停顿 $q_s=0.05\%$，求至少一个 rank 停顿的概率；若每次暴露 0.8 s、步时间 12 s，期望增加多少？** $1-0.9995^{2048}\approx1-e^{-1.0243}=64.1\%$；期望增加约 $0.8\times0.641=0.513$ s，约 4.3%。该近似假设多个停顿取最大而非相加，实际取决于尾分布。

**4. 设计：如何让断点续训不重复不遗漏？如何证明？** 保存 $(v,\text{seed},e,s,C,R_{\text{dp}},C_{\text{cp}},B,a)$ 与末批规则；检查点在所有 rank 同步提交的优化器步边界写入，$C$ 为已消费样本/token，预取读指针不计入。恢复时校验版本/tokenizer/分片清单，按纯函数映射从下一步重建；并行度变化时确认全局 batch 并集与 drop/pad。证明：记录若干步 batch 哈希跨运行/跨 worker 对比，抽样检查每步全局索引恰好一次、跨 rank 不重叠。

## 参考资料

- [PyTorch Team, 2025](source:pytorch-data-docs)：2025，**官方文档（一手）**；DataLoader 的 worker、预取、`pin_memory` 与持久 worker 语义。
- [MosaicML Team, 2025](source:streaming-docs)：2025，**官方文档（一手）**；MDS 分片流式、确定性洗牌与可续传读取。
- [WebDataset Contributors, 2025](source:webdataset-repo)：2025，**开源项目（一手）**；tar 分片流式数据格式与加载管线。
- [Leclerc et al., 2023](source:ffcv)：CVPR 2023，**同行评议**；FFCV 紧凑格式与数据加载瓶颈。
- [Wang et al., 2026](source:nsp-2026)：2026，**预印本**；NSP 的变长序列嵌套序列并行。

## 覆盖检查与边界

本单元覆盖全部 4 条要点：① global batch 与 rank 划分、从游标续接（两种映射、4D 分工、伪代码与恢复协议）；② 分片顺序与 epoch 打乱结合、避免全量解压（机制 1、加载器对比）；③ worker、预取与 `pin_memory` 异步 H2D（机制 2、供给公式、手算 2、误区 5）；④ 吞吐需大于 GPU 消费速度（供给约束、慢 rank 放大、失效表、自测 2–3）。边界：顺序与打乱统计归 [数据顺序、采样与可复现性](unit:core.pretrain.batch.ordering)；进程与 H2D 机制归 [数据加载管线与预取](unit:sys.hw.storage.dataloading)；文件系统与 WebDataset/MDS 语义归 [存储层次与数据供给](topic:sys.hw.storage) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)；tokenize/packing 归 [Tokenize、打包与分片格式](unit:sys.train.data.packing)；配比归 [数据配比与课程](unit:sys.train.data.mixture)；检查点/故障归 [集群调度、容错与检查点](topic:sys.train.cluster)；MFU/goodput 归 [吞吐、MFU 与成本](topic:sys.train.efficiency)。
