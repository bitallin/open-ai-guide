---
uid: sys.train.cluster.elastic
kind: unit
title: "弹性与异步训练"
description: "比较 TorchElastic 的成员变更与 rendezvous 重建、Pathways 的异步数据流、参数服务器的陈旧梯度与收敛边界，并推导弹性扩缩的重分片成本与收益阈值。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

固定 world size 的同步作业在资源池里有两类浪费：排队时集群有零散空闲 GPU 却凑不成整组；抢占、故障或回收让部分节点离开，作业只能整组停下等替换。弹性训练允许作业运行中增减成员、用当前成员重建通信域继续训练；异步训练则用参数服务器（parameter server，PS）或异步流水线降低同步屏障空等，代价是梯度基于旧权重计算（stale gradient），可能破坏收敛。

**弹性（elasticity）**改变参与计算的成员数量与数据/状态分片；**异步（asynchrony）**改变计算与同步的时间关系。TorchElastic 文档把两者分开：固定大小故障容忍模式加 `--max-restarts`，弹性模式用 `--nnodes=1:4` 范围（[TorchElastic 文档](source:pytorch-elastic-docs)，官方文档，2025）。Pathways 把异步扩展到数据流调度：用 sharded dataflow graph 与 future 做异步算子和中心调度，并在数千加速器上 gang-schedule（[Pathways](source:pathways)，MLSys 2022，同行评议）。

学完本单元，你应能：① 说明 TorchElastic 的 rendezvous、rank/world size 变化与重启流程，以及它“不负责什么”；② 计算弹性扩缩的重分片成本与收益阈值；③ 用延迟梯度模型推导稳定步长随滞后步数下降，并解释参数服务器的收敛风险；④ 区分 Pathways 的异步数据流与梯度陈旧，指出适用边界；⑤ 说明为何超大稠密预训练仍以同构同步为主，弹性/异步更多见于微调、实验、RL 资源池与故障恢复。

本单元不重讲检查点格式与原子提交（见 [检查点单元](unit:sys.train.cluster.checkpoint)），不展开故障分类与硬件诊断（见 [故障、慢卡与长尾](unit:sys.train.cluster.fault)），也不讨论 MTBF/MTTR/goodput 建模（见 [可靠性单元](unit:sys.train.cluster.resilience)）。

## 先修、定义与假设

先修是 [训练框架](topic:sys.train.frameworks) 的进程组与分布式初始化、[并行策略](topic:sys.train.parallel) 的数据/模型状态分片，以及 [检查点单元](unit:sys.train.cluster.checkpoint) 的状态与重分片。若不熟同步梯度平均与 AllReduce，可先看 [数据并行](unit:sys.train.parallel.dp)。

直觉上，弹性训练像可增减队员的龙舟队：人多了每人划的桨数少（每卡分片变小），人少了每人多划（分片变大），换人时要重新对齐节奏（重建通信组/rendezvous）并分配桨位（数据索引与优化器分片）。异步训练像“先交卷再统一批改”：快队员先交答案，教练用可能过时的答案更新策略；交得越快越省等待，但答案对应的题目版本可能旧了，更新步长稍大就会震荡。边界：TorchElastic 不负责桨位和状态自动重排；Pathways 的异步是数据流调度层面（控制面提前派发、future 依赖），不等同于梯度陈旧；弹性/异步都会改变全局 batch、学习率与轨迹。

**定义与符号**：

- **弹性作业**：允许运行中改变 worker 数量（world size）、成员集合或并行度/资源形状的作业。
- **rendezvous**：worker 发现彼此、协商新成员集合与 rank 分配的会合机制；TorchElastic 用 `--rdzv-backend`、`--rdzv-id`、`--rdzv-endpoint` 配置，文档示例用 c10d backend。
- **陈旧梯度**：第 $t$ 步使用的梯度基于参数 $w_{t-\tau}$ 计算，$\tau$ 为滞后步数；**有界陈旧**限制 $\tau\le\tau_{\max}$（如 SSP，属通用概念，本页不绑定来源）。
- **异步数据流**：用 future 表示未就绪的值，算子/控制调用可在依赖未满足时提前派发；Pathways 用中心调度器与 per-shard executor 执行（[Pathways](source:pathways)，MLSys 2022，同行评议）。

**假设**：同步弹性假设检查点可用、采样器支持全局步与全局 batch、优化器状态可按参数均匀分片；异步假设梯度计算与参数更新可分离、通信不是唯一瓶颈、滞后有上界或可测量。真实系统还受网络、存储、抢占、故障与学习率调度影响。

## 机制与推导

### 1. TorchElastic：成员变更与 rendezvous 重建

`torchrun` 是 TorchElastic 的启动入口；固定大小故障容忍模式用固定 `--nnodes` 加 `--max-restarts`，弹性模式用范围（文档示例）：

```text
# 弹性启动：节点数 1..4，容忍最多 3 次成员变化/失败
torchrun --nnodes=1:4 --nproc-per-node=$NUM_TRAINERS \
         --max-restarts=3 --rdzv-id=$JOB_ID --rdzv-backend=c10d \
         --rdzv-endpoint=$HOST_NODE_ADDR train.py
```

`--nproc-per-node` 可为 GPU 数或 `gpu` 等；`torchrun` 通过 `LOCAL_RANK`、`RANK`、`WORLD_SIZE` 环境变量告知 worker。失败或成员变化时，elastic agent 终止/重启相关 worker，并通过 rendezvous 重新形成成员集合；新集合意味着新的 rank 分配与 world size。

**TorchElastic 不做什么**：它主要管进程生命周期、成员发现、失败重启与 rank 环境变量，不自动保存模型参数、优化器动量、数据游标，也不自动把旧 TP/PP/DP 布局重分片到新成员。每次（重新）启动时，训练脚本都要读取最新一致检查点、按当前 world size 建并行组、恢复优化器/调度器/RNG/数据游标。弹性恢复分解为**成员发现**（rendezvous）、**状态恢复**（检查点加载与重分片）、**训练连续性**（全局步、学习率、随机状态、数据游标）；TorchElastic 只解决第一个，第二、三个依赖 DCP 等分片检查点与应用代码。DCP 支持保存拓扑与加载拓扑不同、加载期重分片（[PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)，官方文档，2025）。

### 2. 弹性扩缩的重分片成本与收益阈值

设 $N$ 个 rank 时模型+优化器状态总计 $S$ 字节，均匀分片时每 rank 约 $S/N$。成员从 $N$ 变为 $N'$ 时：

$$
\frac{S/N'}{S/N}=\frac{N}{N'}.
$$

缩小规模（$N'<N$）使每 rank 状态和激活显存按 $N/N'$ 放大：从 64 缩到 48 rank，每 rank 状态变为 $64/48\approx1.333$ 倍，显存余量不足 33% 就可能 OOM。放大规模则每 rank 状态下降，但通信与小 batch 效率可能变差。

若扩缩通过“保存/加载检查点 + 重分片”完成，成本近似为

$$
C_{\text{reshape}}
\approx \frac{S}{B_{\text{read}}}+\frac{S}{B_{\text{write}}}+T_{\text{init}}.
$$

内存中集合通信重分片可省存储 I/O，但仍有通信与缓冲开销；MegaScale 提醒集合通信初始化本身可能很贵（默认 `torch.distributed` 在 2,048 GPU 上约 1,047 秒），小规模重配置也不能忽略 $T_{\text{init}}$。

**数据与 batch 整除性**：全局 batch $B$ 按每 rank $b=B/N$ 分配；若 $B$ 不能被 $N'$ 整除，要改全局 batch、允许不均匀分片/补齐或丢弃余数。例如 $B=2{,}048$、64 rank 时每 rank 32；48 rank 时 $2{,}048/48=42.67$。取 $\operatorname{lcm}(64,48)=192$ 的倍数（1,536 或 1,920）；改全局 batch 又影响学习率与步数。数据游标要从全局样本位置映射到新 shard，不能各 rank 从旧游标继续。

**收益阈值**：设当前还有相当于 $T_{\text{rem}}$ 的墙钟训练时间（在 $N$ 卡下），扩到 $N'$ 卡后理想时间为 $T_{\text{rem}}N/N'$。值得扩缩的条件是节省时间大于重配置成本：

$$
T_{\text{rem}}-\frac{N}{N'}T_{\text{rem}}>C_{\text{reshape}}
\quad\Longrightarrow\quad
C_{\text{reshape}}<T_{\text{rem}}\frac{N'-N}{N'}.
$$

例如 $N=1{,}024$ 扩到 $1{,}280$（+25%）：剩余 48 小时阈值 $C_{\text{reshape}}<9.6$ 小时；剩余 2 小时阈值 0.4 小时（24 分钟）。这是理想线性加速，实际效率/通信/慢卡会让收益更小；缩小规模主要为了释放资源或避免等待替换，代价同样是重分片与每卡显存上升。

### 3. 异步训练：参数服务器、陈旧梯度与稳定边界

同步数据并行每步时间受最慢 rank 约束，全局屏障让快 rank 空等（见 [故障、慢卡与长尾](unit:sys.train.cluster.fault)）。PS 把“计算梯度”和“聚合更新”解耦：worker 拉取参数（可能不是最新），计算梯度后推送；PS 立即或按批聚合并更新，不等所有 worker。快 worker 不等慢 worker，吞吐更接近平均速度；但梯度基于旧参数，形成滞后 $\tau$。

对第 $t$ 次更新，简化模型为

$$
w_{t+1}=w_t-\eta\,g_{t-\tau},\qquad g_{t-\tau}=\nabla F(w_{t-\tau}),
$$

其中 $\tau$ 是参数版本滞后。以 $F(w)=\tfrac12 a w^2$ 为例，$g_{t-\tau}=a w_{t-\tau}$，于是

$$
w_{t+1}=w_t-\eta a\,w_{t-\tau}.
$$

设解为 $w_t=r^t$，得特征方程

$$
r^{\tau+1}-r^\tau+\eta a=0.
$$

$\tau=0$ 时 $r=1-\eta a$，稳定条件 $0<\eta a<2$；$\tau=1$ 时 $r^2-r+\eta a=0$，稳定条件收紧为 $\eta a<1$。一般地，在单位圆 $r=e^{i\theta}$ 上 $r^\tau(r-1)=-\eta a$，而 $r-1=2i\,e^{i\theta/2}\sin(\theta/2)$，相位条件给出 $\theta=\pi/(2\tau+1)$，幅度条件给出

$$
\eta a<2\sin\!\left(\frac{\pi}{2(2\tau+1)}\right)\quad(\tau\ge1),
$$

$\tau$ 较大时近似 $\eta a\lesssim \pi/(2\tau+1)$。数值上 $\tau=1,2,3,4$ 的上限分别约 1.000、0.618、0.445、0.347。该分析是线性化、单参数理想模型，真实网络有动量、自适应优化器、批噪声、梯度裁剪与数据异质性，阈值不会精确套用；但结论清晰：**滞后越大，能稳定使用的有效步长越小（约 $O(1/\tau)$）**。固定较大学习率可能带来震荡、loss 爆炸或收敛变慢；为稳定大幅降学习率又会让每步进展变小，抵消吞吐收益。

工程上常用有界陈旧（限制 $\tau\le\tau_{\max}$、丢弃/降权旧梯度）、陈旧度加权、周期性同步、验证集监控；参数版本管理也必要：每个梯度标记基于哪个版本计算，否则简单平均可能对应从未存在过的参数点。


### 4. 容错集合通信与成员变化

成员变化会破坏集合通信域：NCCL 通信组绑定 rank/world size 与拓扑，rank 退出或新 rank 加入后需销毁/重建 communicator 与进程组；PyTorch 进程组初始化在数千卡上可能需数百秒甚至上千秒。恢复路径通常是：检测故障 → 暂停/终止 → 判断重试还是改 world size → rendezvous 重建 → 加载检查点/重分片 → 重建通信组。

对“成员还在但变慢”的慢卡，集合通信层面可在不重建成员时缓解：straggler 集合通信工作用非对称/半异步集合通信让非慢卡在等待期间先做部分归约，在混合 TP+SP 训练中平均改善 8.4%（无 TPO）与 4.1%（TPO）（[集合通信层面的慢卡缓解](source:straggler-collective-2026)，2026 预印本）。它不改变 world size，也不能替代检查点/成员重建；NVLS 虽提升 AllReduce 有效带宽，却可能使 ReduceScatter/AllGather 有效带宽下降约 20%–25%。

### 5. 为什么大训练仍以同构同步为主

超大稠密预训练主流仍是同构集群上固定 world size 的同步作业：固定并行度/全局 batch/LR 才能保证损失曲线与实验可比；TP/PP/EP 的切分、通信组、重计算与流水线气泡依赖固定拓扑，频繁重分片既费时又可能让每卡显存/带宽失衡；故障恢复已可工程化——快速检查点、热更新、热备、网络层恢复与过驱逐可把恢复压到分钟级，不必改 world size（ByteRobust 的 9,600 GPU 三个月 97% ETTR 与 PRISM 的 1,065 ms 网络恢复是证据）。弹性更多用于微调、实验、抢占式/RL 资源池（作业较短、对 exact resume 要求较低、资源形态更异构）。



## 手算示例

**示例 1：弹性扩缩的收益阈值。** 作业在 1,024 卡上还要 48 小时，现有 256 张空闲卡，扩到 1,280 卡。理想缩短 $48\times(1-1024/1280)=9.6$ 小时，新时间 38.4 小时；只要 $C_{\text{reshape}}<9.6$ 小时理论上值得扩；若实际并行效率 85%，实际节省约 8.16 小时，阈值约 8.2 小时。若只剩 2 小时，理想节省 $2\times0.2=0.4$ 小时（24 分钟）；$C_{\text{reshape}}$ 若需 1 小时（checkpoint、初始化、数据重排），则不如保持原状。缩小规模：1,024→768 卡使剩余 48 小时变为 $48\times1024/768=64$ 小时（+16 小时），除非释放的 256 卡给更高优先级作业带来更大收益或避免等待坏节点替换；缩容时每卡状态变为 $1024/768\approx1.33$ 倍，需检查显存余量。

**示例 2：状态重分片成本。** 70B 模型混合精度状态约 980 GB（14 字节/参数）。从 64 rank 变 48 rank：每 rank 状态 $980/64\approx15.31$ GB → $980/48\approx20.42$ GB，增加约 33.3%。若读旧+写新重分片，聚合带宽 200 GB/s 时约 $(980+980)/200=9.8$ 秒；50 GB/s 时约 39.2 秒；若在内存中集合通信重分片，还要加通信时间与通信组初始化（2,048 GPU 初始化的 1,047 秒例子说明 $T_{\text{init}}$ 可能远大于 I/O）。数据 batch：全局 2,048、64 rank 时每 rank 32；48 rank 时 $2{,}048/48\approx42.67$ 不整除；取 lcm(64,48)=192 的倍数（1,536 或 1,920），否则需不均匀分片/补齐。

**示例 3：延迟梯度的稳定上限。** 用 $(\eta a)_{\max}=2\sin(\pi/(2(2\tau+1)))$：$\tau=1$ 为 1.000，$\tau=2$ 约 0.618，$\tau=4$ 约 0.347。若 $a=1$、$\eta=0.5$：同步稳定（$0.5<2$）；$\tau=1$ 临界（$0.5<1$）；$\tau=2$ 仍稳定（$0.5<0.618$）；$\tau=4$ 时 $0.5>0.347$，失稳/震荡。即同一个学习率在滞后 4 步时可能不再稳定；异步系统要么降低 $\eta$（每步进展变小），要么限制 $\tau_{\max}$（增加等待）。



## 对比与权衡

| 方案 | 成员变化 | 等待/陈旧 | 收敛与正确性 | 实现成本 | 典型使用与风险 |
| --- | --- | --- | --- | --- | --- |
| 固定 world size 同步 | 无（故障后整组重启） | 每步全局屏障，等最慢 rank | 语义简单、可复现；改变 batch/LR 需重调 | 最低；框架/NCCL 成熟 | 大规模稠密预训练主流；恢复靠检查点/热备 |
| TorchElastic 弹性同步 | 有（`--nnodes=min:max`，rendezvous 重建） | 仍是同步屏障；成员变化后 rank/world size 变化 | 需检查点+重分片+数据游标；global batch/LR 调整 | 中到高：重分片、弹性 sampler、新通信组 | 微调、实验、抢占式/资源波动；每次变更付 $C_{\text{reshape}}$ |
| 参数服务器异步 | 可支持 worker 增减 | 快 worker 不等慢 worker；梯度滞后 $\tau$ | 陈旧梯度需限界/降步长/加权；可能震荡或收敛慢 | 中：PS 带宽/一致性瓶颈；版本管理复杂 | 大规模稀疏模型历史常见；稠密 LLM 需谨慎 |
| 异步数据流（Pathways 类） | 资源管理器可分配/重分配虚拟切片 | 控制面异步派发、future 依赖；非梯度陈旧 | 依赖调度与数据流语义；故障容忍有限 | 高：新运行时/调度器/编译器支持 | 多任务、异构、动态控制流研究；不是通用弹性训练器 |
| 有界陈旧/周期性同步 | 可与弹性组合 | 限制最大滞后或定期全局同步 | 折中吞吐与收敛；需 staleness 监控 | 中 | 异步训练的风险控制手段；参数敏感 |

弹性 vs 异步：

| 维度 | 弹性 | 异步 |
| --- | --- | --- |
| 改变什么 | 参与者数量/成员集合/分片 | 计算与更新的时序/依赖 |
| 主要收益 | 利用率、故障后更快恢复、匹配资源池 | 降低同步等待、隐藏慢卡/长尾 |
| 主要风险 | 重分片成本、每卡显存上升、batch/LR 变化 | 梯度陈旧、收敛/稳定性、版本一致性 |
| 状态/数据要求 | 分片检查点、可重分片优化器、全局数据游标 | 参数版本管理、滞后监控、可能的 importance weighting |
| 典型场景 | 微调、实验、抢占式、弹性资源池 | 异步 PS、异步 RL、某些流水线/数据流调度 |

## 误区、反例与失效条件

1. **误区：TorchElastic 会自动保存和恢复状态。** 它负责启动、成员发现、失败重启与 rank 环境变量；模型、优化器、调度器、RNG、数据游标必须由应用从检查点恢复，并处理新 world size 的重分片。没有检查点或重分片逻辑，成员一变就只能重头训练或报错；即使有检查点，若全局步/数据游标/学习率不一致，续训轨迹也会偏离。
2. **误区：弹性就是异步。** 弹性改变成员数量，异步改变谁等谁；二者可独立组合（弹性同步、固定异步、弹性异步）。把 `--nnodes=min:max` 说成“训练不会等慢卡”是混淆概念；同步弹性仍然每步等最慢 rank。
3. **误区：增加 GPU 一定能线性缩短剩余训练时间。** 收益受并行效率、通信、每卡 batch 变小、数据供给、慢卡与重配置成本约束。示例中 48 小时剩余、1,024→1,280 卡理想节省 9.6 小时，但若实际并行效率 85% 或 $C_{\text{reshape}}$ 超过 8 小时，净收益很薄；剩余 2 小时时阈值只有 24 分钟，多数重配置不划算。

**失效条件与边界**：rendezvous 存储不可用、成员无法会合或 rank 分配冲突会使作业卡在初始化；旧 worker 未清理可能重复 rank/端口冲突；检查点不支持重分片或 TP 度不整除头数时加载失败；异步 PS 缺版本管理会把不同版本梯度当同版平均；Pathways 类系统评估多为原型/特定负载，缺少跨集群长期可靠性数据。

## 前沿与开放问题

- **TorchElastic 与 DCP**：[TorchElastic 文档](source:pytorch-elastic-docs)（2025，官方文档）给出 `--nnodes=1:4` 弹性模式、`--max-restarts`、c10d rendezvous 与成员变化语义；[DCP 文档](source:pytorch-dcp-docs)（2025，官方文档）支持保存拓扑与加载拓扑不同、加载期 reshard。二者配套，但应用侧仍需恢复游标/RNG/步数与收敛验证。
- **异步数据流**：[Pathways](source:pathways)（MLSys 2022，同行评议）用异步数据流、future、单控制器、gang 调度和虚拟切片管理多任务/异构资源；评估到 2,048 TPU、16 级流水线。它把“异步”扩展到控制面调度，不是通用弹性训练器。
- **故障恢复侧进展**：[ByteRobust](source:byte-robust-2025)（SOSP 2025 论文）的热备/热更新与内存检查点在 16,384 GPU 上报告约 11× 恢复加速；[PRISM](source:prism-2026)（IEEE CLOUD 2026 论文）做网络层分区恢复（1,065 ms）；[集合通信层面的慢卡缓解（2026 预印本）](source:straggler-collective-2026)（2026 预印本）用非对称/半异步集合通信缓解慢卡而不改成员；[AReaL](source:areal-2025)（2025 预印本）把 rollout 与训练异步解耦，代表异步 RL 资源池。

开放问题：① 弹性同步如何在不改变全局 batch/收敛轨迹的前提下重分片？② 成员变化后自动重分片优化器、数据、RNG 与调度器状态能否形成跨框架协议？③ 异步训练如何同时控制 staleness、参数版本与收敛？④ 超大稠密预训练是否必要动态 world size，还是以热备/热更新/快速检查点为主？

## 自测与面试追问

以下 4 题由概念、计算到设计递进，用于自测，并非企业真题。

**1. 概念：TorchElastic 的 rendezvous 解决什么？它不负责什么？** 要点：rendezvous 让 worker 发现彼此、协商成员集合与 rank 分配；TorchElastic 负责启动/重启、成员发现与 rank 环境变量，不负责状态保存、重分片或收敛。

**2. 计算：作业剩 48 小时、1,024 卡扩到 1,280 卡，理想节省多少时间？重配置阈值是多少？若只剩 2 小时呢？** 要点：理想新时间 $48\times1024/1280=38.4$ 小时，节省 9.6 小时；阈值 $C<9.6$ 小时（效率 85% 则约 8.2 小时）；剩 2 小时时节省 0.4 小时（24 分钟），若重配置更久则不划算。

**3. 计算：$\tau=2$ 的二次型延迟梯度稳定上限？$\eta=0.5$、$a=1$ 时是否稳定？** 要点：$(\eta a)_{\max}=2\sin(\pi/10)\approx0.618$；$\eta a=0.5<0.618$ 稳定；若 $\tau=4$，上限约 0.347，0.5 超过上限，可能震荡/发散。

**4. 设计：64 rank 的 70B 任务缩到 48 rank，需要检查什么？何时选异步 PS？** 要点：每 rank 状态约 15.3→20.4 GB（+33%）是否 OOM；全局 batch 2,048 不被 48 整除，需换 1,536/1,920 或补齐；检查点/优化器重分片、数据游标、RNG、LR、通信组重建与 $C_{\text{reshape}}$ 阈值。异步 PS 适用于同步等待占比高、worker 速度差异大、可容忍/校正陈旧梯度且能版本管理与限制 $\tau_{\max}$ 的场景；严格复现/收敛的稠密预训练优先同步 + 快速恢复。

## 参考资料

- [PyTorch TorchElastic documentation](source:pytorch-elastic-docs)（PyTorch Team，官方文档，2025）。
- [Pathways: Asynchronous Distributed Dataflow for ML](source:pathways)（Barham et al.，MLSys 2022，同行评议）。
- [PyTorch Distributed Checkpoint documentation](source:pytorch-dcp-docs)（PyTorch Team，官方文档，2025）。
- [Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)（SOSP 2025 论文）。
- [PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics](source:prism-2026)（IEEE CLOUD 2026 论文）。
- [Leveraging Collective Communication to Relieve Straggler Situation in Hybrid Parallel LLM Training](source:straggler-collective-2026)（2026 预印本）。

## 覆盖检查与边界

覆盖要点：① TorchElastic worker 变更、rendezvous 重建与状态恢复；② 异步流水线与参数服务器降低等待但梯度过期；③ 弹性扩缩需重分片状态与索引，成本可能抵消收益；④ 预训练以同构同步为主。

边界：不重复调度 gang/拓扑/抢占（[调度单元](unit:sys.train.cluster.scheduling)）、故障分类/慢卡/故障注入（[故障、慢卡与长尾](unit:sys.train.cluster.fault)）、检查点格式与间隔推导（[检查点单元](unit:sys.train.cluster.checkpoint)）、MTBF/MTTR/goodput 与 checkpointless（[可靠性单元](unit:sys.train.cluster.resilience)）。并行与流水线陈旧见 [并行策略](topic:sys.train.parallel) 与 [训练框架](topic:sys.train.frameworks)；存储/数据吞吐归 [存储层次与数据供给](topic:sys.hw.storage)；goodput 核算归 [吞吐、MFU 与成本](topic:sys.train.efficiency) 及 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。
