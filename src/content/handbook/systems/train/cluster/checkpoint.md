---
uid: sys.train.cluster.checkpoint
kind: unit
title: "检查点、恢复与版本管理"
description: "解释训练检查点必须保存哪些状态、DCP 为什么按分片并行读写、异步与分层写入如何降低停顿，并推导故障率与写入开销共同决定的最优检查点间隔与恢复时间。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

万卡作业每天可能中断数次，每次都要回答“从哪一步恢复、恢复多久”。只保存模型权重，Adam 的一阶/二阶矩会丢失；学习率调度器与数据游标不匹配，续训轨迹会偏离；若所有 rank 都汇总到 rank0 再写盘，70B 模型约 980 GB 的状态会让 rank0 成为内存与带宽瓶颈；若同步写检查点时全体 GPU 停等数十秒，高频检查点又会吞掉吞吐。

分布式检查点要同时做到**状态完整、并行吞吐、低停顿、可验证、可重分片**。PyTorch 的 DCP 文档把核心特征写得很直接：跨多个 rank 并行保存/加载、加载期重分片（saved in one cluster topology and loaded into another）、每个检查点产生多个文件且至少每 rank 一个、原地加载（[PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)，官方文档，2025）。MegaScale 则用“先写主机内存、后台再写 HDFS”的两阶段流程，把阻塞训练压到数秒（[MegaScale](source:megascale)，NSDI 2025，同行评议）。

本单元回答：检查点要保存哪些状态；DCP 如何避免 rank0 瓶颈并支持重分片；同步、异步、内存与分层写入的停顿和带宽各是多少；检查点间隔怎样由故障率、写入开销与恢复时间共同决定；版本、原子性与数据游标如何保证“加载的是同一时刻的完整状态”。故障分类见 [故障、慢卡与长尾](unit:sys.train.cluster.fault)，checkpointless 与 goodput 的系统级建模见 [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience)，弹性成员变更见 [弹性与异步训练](unit:sys.train.cluster.elastic)。

学完本单元，你应能：① 列出模型、优化器、调度器、随机状态、数据游标、并行配置与版本元数据；② 推导 rank0 汇总与分片并行写入的吞吐差异；③ 区分同步、异步、两阶段、内存与本地 NVMe 暂存的阻塞、带宽与一致性风险；④ 推导 Young/Daly 一阶最优间隔，结合带宽选间隔并计算 RTO；⑤ 设计原子提交、版本保留、校验与加载期重分片流程。

## 先修、定义与假设

先修是 [训练框架](topic:sys.train.frameworks) 的 `state_dict` 与并行包装、[并行策略](topic:sys.train.parallel) 的 DP/TP/PP/FSDP 分片布局，以及 [存储层次与数据供给](topic:sys.hw.storage) 的 NVMe、主机内存、分布式/对象存储带宽层级。若对同步集合语义不熟，可回看 [集合通信与重叠](topic:sys.train.communication)。

直觉上，检查点是给长跑拍“可恢复的快照”：除选手（模型参数）外，还要拍配速计划（学习率调度器）、呼吸节奏（优化器动量）、抽签顺序（随机数与数据游标）、赛道布置（并行配置）与规则（代码/版本）。并行写入像把大书分给全班同时抄，每人只抄自己的一章；异步写入是先交草稿到讲台（主机内存），再让后台打印绑定（远端存储），但草稿必须冻结、版本必须对得上。边界：异步不等于不占资源（GPU→CPU 拷贝仍阻塞，后台写争 PCIe/网络）；重分片要求元数据与目标布局合法，优化器/随机状态/数据游标仍需应用侧处理。

**定义与符号**。设检查点总字节数 $S$（所有 rank 之和），rank 数 $N$，检查点间隔 $T$，单次检查点阻塞时间 $C$，完成全部写入的总时间 $W\ge C$，存储持续写带宽 $B_{\text{store}}$，故障率 $\lambda$（次/小时），平均故障间隔 $\mu=1/\lambda$。**检查点**是全局步 $s$ 的一致快照；**RPO** 是故障后允许丢失的进度，周期检查点下平均 $T/2$、最大 $T$；**RTO** 是从故障到恢复的时间（检测/诊断 $D$、替换/初始化 $I$、读检查点 $S/B_{\text{read}}$、预热）。**阻塞检查点**在写入期间暂停训练；**异步检查点**先拷贝到暂存区并恢复训练，后台持久化。**一致性**指所有状态来自同一步、同一并行配置与同一版本；**重分片**指加载时把旧布局张量切分/合并为新布局。

**假设**：故障为独立 Poisson、速率 $\lambda$；间隔固定、故障在间隔内均匀分布；写入期间训练暂停 $C$；忽略检查点期间故障与恢复期二次故障；检查点大小在一段时间内稳定。多种故障域、阶段变化（MoE/长上下文/优化器切换）与相关故障会让模型偏离。

## 机制与推导

### 1. 保存什么：状态清单与精确续训

| 状态分量 | 典型内容 | 缺失后果 |
| --- | --- | --- |
| 模型参数 | 权重、绑定权重、量化缩放因子/元数据 | 无法恢复；多精度训练还需主权重 |
| 优化器状态 | Adam 的 $m,v$、步数、beta、ZeRO/FSDP 分片 | 动量归零/重置，loss 突跳或收敛变慢；常占大部分体积 |
| 学习率调度器 | 步数、warmup/衰减参数、当前 LR | LR 回退或跳变 |
| 随机状态 | CPU/CUDA RNG、dropout/增强种子 | 重放轨迹偏离、不可复现；需逐 rank 保存 |
| 数据游标 | 已消费样本/epoch、全局采样器状态、shard 索引、packing 缓冲 | 重复或跳过样本，训练分布偏移 |
| 并行配置 | DP/TP/PP/EP/CP 度、世界大小、分片布局、通信组拓扑 | 无法解释分片；重分片可能非法 |
| 版本元数据 | 代码提交、配置、tokenizer、数据 manifest、精度/量化方案、镜像 | 不可复现、加载后行为不一致 |

以混合精度 Adam 为例，BF16 权重 2 字节/参数、FP32 主权重 4 字节/参数、FP32 一阶/二阶矩 8 字节/参数，共约

$$
S_{\text{state}}\approx N_{\text{param}}\times(2+4+8)=14N_{\text{param}}\ \text{字节},
$$

不含激活、梯度与通信缓冲。70B 模型约 980 GB（十进 GB）；405B 模型约 5.67 TB，分摊到 16,384 GPU 约 346 MB/GPU，落在 Llama 3 报告“每 GPU 1 MB 到 4 GB 检查点状态”的范围内（[Llama 3 技术报告](source:llama3-2024)，2024 技术报告/预印本）。实际还受优化器类型、分片策略与是否保存梯度影响。

### 2. DCP 为什么按分片并行读写

**rank0 瓶颈**：朴素做法把所有 rank 状态 gather 到 rank0，由 rank0 统一 `torch.save`。总写入量 $S$，rank0 需持有至少 $S$ 的缓冲；若 rank0 可用写带宽 $B_0$，写入时间约 $S/B_0$，其余 rank 空等。对 980 GB、2 GB/s 的 rank0，约 490 秒且内存很可能放不下。

**分片并行**：DCP 为每个 rank 生成写项（至少每 rank 一个文件），各 rank 只写自己拥有的分片。在无存储争用、每 rank 有效写带宽 $b$ 时，总写入时间约

$$
T_{\text{write}}^{\text{DCP}}\approx\frac{S}{N b},
$$

每 rank 空间峰值从 $O(S)$ 降到 $O(S/N)$。DCP 文档说明 `save_state_dict` 用集合通信协调跨 rank 写入；默认 planner 可对复制张量去重（`DefaultSavePlanner` 有 `dedup_replicated_tensors`/`dedup_save_to_lowest_rank` 等选项），避免 DP 副本重复写；加载时按本地块的元数据只读需要的分片并重分片。加载期重分片意味着保存时的世界大小/分片方式不必等于加载时，但需要完整元数据与兼容的分片描述。

**工程细节**：DCP 按存储分片规划读/写项，加载端按本地分片查读项；文件数随 rank 增长，小张量多时元数据开销不可忽略；新分片跨多个旧块会产生重分片读放大。DCP 原地加载要求模型/优化器结构与元数据匹配（或经 planner 转换）；应用侧仍需原子提交、校验和与版本 manifest。

### 3. 异步、分层与低停顿写入

降低阻塞 $C$ 的谱系：

1. **GPU→CPU 异步拷贝 + 后台上传（两阶段）**。MegaScale 第一阶段把 GPU 状态写到 pinned host memory，经 PyTorch 序列化优化后可缩到数秒，GPU 继续训练；后台进程异步写 HDFS。恢复时同一 DP 组共享分片，只选一个 worker 读 HDFS 再广播，读负载按组线性降低；阻塞 $C$ 为秒级，但后台写 $W$ 仍消耗 HDFS 带宽与主机内存，间隔短于后台写会积压。Llama 3 的环境为 240 PB、7,500 台 SSD 服务器、持续 2 TB/s、峰值 7 TB/s，检查点写入高度突发、短时饱和存储网络（[Llama 3 技术报告](source:llama3-2024)）。
2. **本地 NVMe 暂存 + 后台上传**。先写本地盘再后台传远端，隔离远端带宽抖动；代价是本地容量/清理与节点故障风险（本机坏了本地副本也没了），通常需“本地 + 远端”或“本地 + 对等副本”。
3. **内存检查点与对等备份**。ByteRobust 把检查点存在主机内存并备份到本地/对等机器，再用 CPU 内存与 SSD 分层，备份考虑过驱逐可能一次带走多台机器；其 70B/256B 稀疏 MoE 上阻塞约 0.01–0.04 秒、相对无检查点 MFU 约 99.1%–99.7%，每步总开销 <0.9%（[Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)，SOSP 2025 论文）。前提是内存余量、对等机可用与快照冻结；节点/机架级故障仍需远端副本。
5. **异步 DCP**。PyTorch DCP 的 `async_save` 先把 `state_dict` 暂存到 staging storage（默认 CPU 内存），再在独立线程保存，返回 `staging_completion` 与 `upload_completion` 两个 future；文档在 2.x 版本仍标注 experimental。阻塞从“写远端”降到“staging 到 CPU”，但 staging 内存约为本地分片大小，后台写争用 I/O，必须在使用/下次检查点前等待并校验。

**一致性**：异步方案必须冻结快照。若拷贝期间优化器继续原地更新，检查点会混合不同步张量；应保存于步边界、暂停更新到 staging 完成，或双缓冲/版本化，并打全局步号与版本号。带宽约束为

$$
\frac{S}{T}\le B_{\text{store}}
\quad\Longrightarrow\quad
T\ge\frac{S}{B_{\text{store}}}.
$$

若下界大于故障率与阻塞导出的 $T^*$，实际取 $T=\max(T^*,S/B_{\text{store}})$ 并接受更高回滚损失；若后台写 $W$ 接近/超过 $T$，会积压并最终反压训练。

### 4. 最优检查点间隔：Young/Daly 推导

考虑检查点开销与回滚损失：每单位时间检查点阻塞占 $C/T$；故障以 $\lambda$ 到达，间隔内平均浪费 $T/2$，损失率 $\lambda T/2$。总损失

$$
L(T)=\frac{C}{T}+\frac{\lambda T}{2}
\quad\Longrightarrow\quad
\frac{dL}{dT}=-\frac{C}{T^2}+\frac{\lambda}{2}=0
\quad\Longrightarrow\quad
T^*=\sqrt{\frac{2C}{\lambda}}=\sqrt{2C\mu}.
$$

最小损失 $L(T^*)=\sqrt{2\lambda C}=\sqrt{2C/\mu}$。这是 $C\ll T$ 的一阶近似；更精确模型把分母写成 $T+C$ 并考虑检查点期间故障与恢复。

恢复时间进入：每次故障付出检测/诊断/重启/加载 $D+R$，与 $T$ 无关（一阶），于是

$$
L(T)\approx\frac{C}{T}+\frac{\lambda T}{2}+\lambda(D+R),
$$

$T^*$ 不变，最小损失增加 $\lambda(D+R)$。完整时间占比可写成

$$
E(T)=\frac{T-\lambda T^2/2}{T+C+\lambda T(D+R)},
$$

用于估算有效训练时间（ETTR）与 goodput；系统级可用性/goodput 推导见 [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience)。

### 5. 检查点保存/提交流程伪代码

```text
输入: 全局步 s, 状态字典 SD(s), 版本 v, 存储写器 W, 旧版本集合 V
输出: 提交后的检查点 manifest 或失败回滚
1  barrier(); 确认所有 rank 位于同一步 s 且无在途更新
2  staging ← copy_to_host_or_local(SD(s))     # 阻塞 C 的主要部分
3  barrier(); 生成 manifest(s, v, layout, checksums, shard_index)
4  async upload(staging, W, path=ckpt_dir/v)   # 后台写, 返回 future
5  wait_for_upload(future) 或记录 pending 状态
6  if 全部 shard 完成且 checksum 通过:
       原子写 latest → v（先写临时文件再 rename）
       V ← 保留最近 K 个完整版本
   else:
       标记 v 为不完整, 回退到上一个完整版本
7  训练在 step 2 完成后即可继续; 记录 C, W, S, 版本元数据
```

复杂度：一次完整检查点数据量为 $S$，分片并行时每 rank 写入 $O(S/N)$，元数据/校验为 $O(\text{分片数})$；恢复需读取所需分片并按新布局拼接。应避免“latest 指向未完成版本”，并按版本保留最近 $K$ 个完整检查点。

## 手算示例

**示例 1：状态大小与并行写入。** 70B 模型、14 字节/参数：$S=980$ GB。1,024 个 rank 时每 rank $980/1024\approx0.957$ GB。若每 rank 有效写带宽 0.2 GB/s，DCP 理想写入约 $0.957/0.2\approx4.79$ 秒；0.5 GB/s 时为 1.91 秒；1.0 GB/s 时为 0.96 秒。相比之下 rank0 单流 2 GB/s 需 490 秒，且需约 980 GB 内存。分片并行在 0.2 GB/s/rank 下快约 100 倍，内存峰值从约 1 TB 降到约 1 GB/rank。

**示例 2：Young/Daly 最优间隔。** 取 $\mu=4$ 小时 $=14{,}400$ 秒：

| 阻塞时间 $C$ | $T^*=\sqrt{2C\mu}$ | 最小损失 $\sqrt{2C/\mu}$ | 含义 |
| ---: | ---: | ---: | --- |
| 4.8 s（0.2 GB/s/rank） | 371.8 s（6.20 min） | 2.58% | 约每 6 分钟一次 |
| 0.5 s（异步 staging） | 120 s（2.00 min） | 0.83% | 可更频繁 |
| 0.04 s（内存/近端量级） | 33.9 s | 0.24% | 每步/几十秒均可；ByteRobust 每步总开销 <0.9% 与此量级一致 |
| 30 s（同步写远端较慢） | 929.5 s（15.5 min） | 6.45% | 需拉长间隔 |

若 $\mu=3.09$ 小时（约 11,124 秒）、$C=30$ s，则 $T^*\approx817$ s（13.6 min），最小损失约 7.34%。$T$ 太小则 $C/T$ 爆炸，太大则 $\lambda T/2$ 上升；$C$ 从 30 s 降到 0.04 s 时，最优间隔从 15.5 min 缩到 34 s，损失从 6.45% 降到 0.24%。

**示例 3：带宽约束与 RTO。** 16,384 个 rank、每 rank 平均 1 GB，共 16 TB；存储持续带宽 2 TB/s 时纯写/读约 8 秒。后台写要跟上，间隔至少 $16{,}000/2{,}000=8$ 秒（实际留余量给元数据、突发与多作业共享）。若存储只有 50 GB/s，间隔下界 $16{,}000/50=320$ 秒（5.33 min）；取 $\mu=4$ h、$C=0.5$ s 时 $T^*=2$ min 不可行，实际 $T=320$ s，损失约 $0.5/320+320/(2\times14400)\approx1.27\%$。RTO 不只是字节：MegaScale 报告默认 `torch.distributed` 在 2,048 张 Ampere GPU 上集合通信组初始化约 1,047 秒（17.5 min）；即使 16 TB 读取只要 8 秒，进程初始化、诊断与重启仍可能主导 RTO。因此要同时优化进程启动、通信组初始化、节点替换与检查点读取（如 DP 组内单读广播）。



## 对比与权衡

| 方案 | 阻塞 $C$ | 持久化位置 | 恢复读取 | 一致性/运维要点 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| rank0 gather + `torch.save` | 写入全程 + gather | 单一存储路径 | rank0 读后广播 | 简单；rank0 内存/带宽瓶颈 | 小模型、调试、单机 |
| DCP 同步分片写 | 约 $S/(Nb)$ + 元数据 | 分布式文件/对象存储（多文件） | 各 rank 并行读、可重分片 | 原生重分片、复制张量去重；依赖存储与元数据 | 多卡/多机常规训练、并行度可能变化 |
| DCP `async_save`（experimental） | staging 到 CPU + 同步余量 | 先 CPU 内存再后台写 | 同上 | staging 内存；future 校验；后台 I/O 争用 | 降阻塞且内存充足 |
| MegaScale 两阶段（主机内存 + HDFS） | 数秒（GPU→pinned host） | 主机内存 → HDFS | DP 组内单 worker 读共享分片再广播 | 后台带宽与积压；共享分片需去重 | 超过 10,000 GPU 生产训练 |
| 本地 NVMe 暂存 + 后台上传 | 写本地盘时间 | 本地 + 远端 | 远端优先；本地作近端缓存 | 节点故障丢本地副本；盘容量/寿命/清理 | 远端带宽抖动、专有集群 |
| 内存/对等备份 + 分层 SSD | 0.01–0.04 s 量级 | 主机内存 + 对等机 + SSD + 远端 | 近端/对等恢复 | 内存余量、对等关系、过驱逐感知；相关故障需远端 | 极低停顿、每步检查点 |



## 误区、反例与失效条件

1. **误区：检查点只要保存模型权重。** 缺少 Adam 的 $m,v$、主权重、学习率调度器、随机状态、数据游标与并行配置时，续训要么无法加载、要么轨迹偏离；优化器相关状态常占体积大头（14 字节/参数中 12 字节与优化器/主权重相关）。
2. **误区：DCP 自动解决所有一致性与性能问题。** 并行写入在存储争用、元数据膨胀或小张量多时未必快；`async_save` 仍标 experimental，staging 到 CPU 占本地分片大小的内存。DCP 支持重分片，但不修复步数不一致、RNG 未保存或数据游标错误。
3. **误区：异步检查点等于“零停顿、零成本”。** GPU→CPU/本地盘拷贝仍需在步边界冻结并付拷贝时间；后台写与训练共享 PCIe、网络与存储。间隔短于后台写会积压，后果是可用恢复点落后或在内存耗尽时反压训练。
4. **误区：检查点越频繁越安全。** 由 $L(T)=C/T+\lambda T/2$，$T=30$ s 时若每分钟一次，仅阻塞就约 50%；太大则回滚损失 $\lambda T/2$ 上升。只有 $C$ 极小（如内存检查点 0.04 s）且存储能跟上时，每步检查点才划算。


**失效条件与边界**：间隔模型假设故障独立、大小恒定、忽略检查点期间故障与恢复期二次故障；阶段变化（MoE 专家数、优化器切换、长上下文）需分段计算 $S$ 与 $C$。存储本身会故障：ByteRobust 报告其生产观测中记录到 1,104 次 HDFS 错误，说明“远端存储永远可靠”不成立，内存/本地/对等分层与重试必要。异步写入缺少快照冻结、future 校验和版本管理时会静默产生坏检查点；增量链与有损压缩会破坏精确复现；DCP 的 API（如 `async_save`、planner 选项）跨版本可能变化，experimental 特性不应假设稳定。

## 前沿与开放问题

- **PyTorch DCP**：[PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)（官方文档，2025）支持跨 rank 并行保存/加载、加载期重分片、每 rank 至少一个文件、原地加载、planner 复制张量去重，以及 `async_save`（staging 到 CPU 再后台线程保存，返回 future，标注 experimental）。
- **MegaScale 两阶段检查点**：[MegaScale](source:megascale)（NSDI 2025，同行评议）以 GPU→pinned host memory 为第一阶段（数秒）、后台写 HDFS 为第二阶段；恢复时每个 DP 组只让一个 worker 读共享分片再广播；生产作业数周百余次重启、追平平均 <15 分钟。
- **Llama 3 存储**：[The Llama 3 Herd of Models](source:llama3-2024)（技术报告/预印本，2024）报告 240 PB、7,500 台 SSD 服务器、持续 2 TB/s 与峰值 7 TB/s，检查点写入突发、短时饱和网络；每 GPU 1 MB–4 GB。
- **ByteRobust 近零开销检查点**：[Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)（SOSP 2025 论文）在 70B/256B 稀疏 MoE 上用内存/对等备份与分层 SSD，把阻塞做到 0.01–0.04 秒量级、相对 MFU 99.1%–99.7%，每步检查点总开销 <0.9%；并讨论过驱逐感知备份与 HDFS 故障。


开放问题：① 异步分片检查点如何在不冻结全部 GPU 的前提下获得全局一致快照（双缓冲、版本化内存、copy-on-write）？② 增量检查点对 Adam 这类稠密状态是否真有收益，如何在不破坏精确复现的前提下压缩/量化优化器状态？③ 检查点元数据、版本与重分片规则如何跨框架/跨版本长期兼容？④ 检查点频率如何纳入作业级 goodput 与成本优化（与调度、故障率、存储带宽联合求解）？⑤ 相关故障、多作业共享存储下副本如何组合？

## 自测与面试追问

以下 4 题由概念到设计递进，用于自测，并非企业真题。

**1. 概念：为什么检查点不能只保存模型权重？至少列出四项常被遗漏的状态及后果。** 要点：优化器状态（动量重置/收敛波动）、学习率调度器（LR 跳变）、随机状态（dropout/增强不可复现）、数据游标（重复/跳过数据）、并行配置（无法解释分片/重分片失败）、版本 manifest（不可复现）。

**2. 计算：70B 模型、14 字节/参数、1,024 rank、每 rank 0.2 GB/s，DCP 理想写入时间？与 rank0 单流 2 GB/s 相比？** 要点：$S=980$ GB；每 rank 0.957 GB；DCP 约 4.79 秒；rank0 单流约 490 秒；约 100 倍差距，且 rank0 需约 980 GB 内存。

**3. 计算：$\mu=4$ 小时、$C=30$ s，最优检查点间隔与最小损失？若 $C$ 降到 0.5 s 呢？** 要点：$T^*=\sqrt{2C\mu}$；$C=30$ s 时约 929.5 s（15.5 min），损失 $\sqrt{2C/\mu}\approx6.45\%$；$C=0.5$ s 时约 120 s（2 min），损失约 0.83%。恢复时间 $\lambda(D+R)$ 是附加项，不改变一阶最优 $T$。

**4. 设计：异步检查点每 2 分钟触发一次但后台写需 5 分钟，会发生什么？从 1,024 GPU 切到 512 GPU 如何恢复？** 要点：后台积压，staging 内存/本地盘增长，最终反压训练或恢复点落后/覆盖；修复包括降低频率、提高存储带宽、减小状态（去重/量化/增量）、分层容量、等待/校验 future，并保证 latest 只指向完整版本。切片时用 DCP 分片检查点与元数据，在加载期重分片、每 rank 只读所需块；应用侧恢复全局步、优化器/调度器状态、RNG、数据游标与并行配置，调整 global batch/LR 并校验 TP 度整除头数；评估读取带宽与初始化时间，必要时 DP 组内单读广播或分层缓存。

## 参考资料

- [PyTorch Distributed Checkpoint documentation](source:pytorch-dcp-docs)（PyTorch Team，官方文档，2025）：并行读写、加载期重分片、多文件/原地加载与 `async_save` 的 staging/future 语义。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：两阶段检查点、主机内存暂存与后台 HDFS、DP 组共享分片读取、集合通信初始化开销。
- [The Llama 3 Herd of Models](source:llama3-2024)（技术报告/预印本，2024）：240 PB 存储、2 TB/s 持续/7 TB/s 峰值、每 GPU 1 MB–4 GB、突发写入。
- [Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)（SOSP 2025 论文）：内存/对等备份与分层 SSD、0.01–0.04 秒阻塞、每步 <0.9% 开销、过驱逐感知备份与 HDFS 故障。

## 覆盖检查与边界

本单元覆盖简报全部要点：① DCP 分片并行读写、每 rank 只写自己片段；② 检查点间隔权衡故障率与写入开销（Young/Daly 与示例 2）；③ 异步检查点先写本地/主机内存再后台上传；④ 保存随机状态、数据游标与并行配置才能精确续训；⑤ 版本/一致性、原子提交、校验、加载期重分片、带宽约束与 RTO。

边界：不展开故障分类/慢卡（[故障、慢卡与长尾](unit:sys.train.cluster.fault)）；checkpointless、热备、MTBF/MTTR 见 [超大规模可靠性](unit:sys.train.cluster.resilience)；弹性 rendezvous 与陈旧梯度见 [弹性与异步训练](unit:sys.train.cluster.elastic)。存储归 [存储层次与数据供给](topic:sys.hw.storage)；并行布局归 [并行策略](topic:sys.train.parallel) 与 [训练框架](topic:sys.train.frameworks)；goodput 口径见 [吞吐、MFU 与成本](topic:sys.train.efficiency) 及 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。
