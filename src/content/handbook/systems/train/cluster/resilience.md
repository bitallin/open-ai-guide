---
uid: sys.train.cluster.resilience
kind: unit
title: "超大规模可靠性、checkpointless 与快速恢复"
description: "把万卡故障检测、故障注入、自动隔离与拓扑感知重启组织成可度量系统：用 MTBF/MTTR/goodput 推导可用性与有效训练时间，比较检查点、内存冗余、热备与 checkpointless 的一致性和边界。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

[PRISM](source:prism-2026)（IEEE CLOUD 2026 论文）的 16,384 GPU 基线：硬件故障约每 3 小时一次，检查点每 30 分钟一次；每次平均回滚 15 分钟、浪费约 4,096 GPU 小时，仅回滚每年约 1,180 万 GPU 小时。MTTR 10 分钟时可用性约 94.8%，网络恢复压到 1 秒级可达约 99.99%。[ByteRobust](source:byte-robust-2025)（SOSP 2025 论文）在 9,600 GPU 三个月作业上报告 97% ETTR；[Llama 3 技术报告](source:llama3-2024)（2024 技术报告/预印本）报告 >90% 有效训练时间。可靠性目标由此变成可优化的 goodput：把 MTBF、MTTR、检查点开销、检测/定位时间与回滚重算一起评估。

学完本单元，你应能：① 用检测信号（XID、ECC、NVLink、RDMA 超时、NCCL watchdog、位级比对）设计健康检查、故障注入与自动隔离；② 推导 $A=1/(1+\lambda r)$ 与 ETTR/goodput 模型；③ 估算不同阻塞/恢复时间下的有效利用率与最优间隔；④ 比较检查点、本地 NVMe、内存/对等备份、热备、热更新与 checkpointless 的 RTO、持久性与一致性；⑤ 设计根因定位与拓扑感知重启。本单元不重讲故障分类（[故障、慢卡与长尾](unit:sys.train.cluster.fault)）、DCP API/Young-Daly 推导（[检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint)）、调度与弹性（[作业调度与拓扑放置](unit:sys.train.cluster.scheduling)、[弹性与异步训练](unit:sys.train.cluster.elastic)）。

## 先修、定义与假设

先修是 [故障、慢卡与长尾](unit:sys.train.cluster.fault) 的故障分类与检测、[检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint) 的状态与间隔、[集合通信与重叠](topic:sys.train.communication) 的同步语义、[训练框架](topic:sys.train.frameworks) 的进程组/检查点接口；可用性定义可对照 [可靠性、容错与多租户](topic:sys.inf.reliability)。

直觉上，可靠性像给长管道安排“漏点检测 + 备用管 + 关阀重接”：泄漏频率随长度增加，修复时间决定停水比例，但之前漏掉的水（回滚重算）已损失；热备/内存冗余是旁边一桶备用水，若备用水被污染或不够，冗余仍会断水。边界：可用性不等于有效训练时间；冗余只覆盖其故障域；恢复由最慢阶段决定，常是检测、定位、替换与进程组初始化而非读取字节。

**定义与符号**：**可用性** $A=\mu/(\mu+r)=1/(1+\lambda r)$，其中 $\mu=\operatorname{MTBF}$、$r=\operatorname{MTTR}$、$\lambda=1/\mu$；这是系统可用性，不等于作业有效训练时间。**ETTR** 是有效训练时间占墙钟时间之比；**goodput** 是单位墙钟的有效训练量，活跃期 MFU 为 $m$、ETTR 为 $E$ 时相对峰值有效利用约 $mE$。**RTO/RPO**：RTO 从故障到恢复训练，分解为检测/诊断 $D$、替换/初始化 $I$、读检查点 $S/B_{\text{read}}$、预热 $P$；RPO 是允许丢失进度，周期检查点下平均 $T/2$。**checkpointless（广义）** 不依赖远端持久化检查点，而靠内存副本、对等备份、热备或重计算恢复；不是“不保存状态”。**热备/原地热更新/对等备份**：预装镜像并待命的备用机；不换机器重启进程；把分片备份到同作业其他机器。

**假设**：可用性模型假设故障/修复无记忆、无相关故障；ETTR 模型假设故障按 $\lambda$ 到达、间隔固定 $T$、阻塞 $C$、恢复 $R$、故障在间隔内近似均匀、检查点大小稳定。相关故障、阶段变化、恢复期二次故障与多作业共享存储会让模型偏离。

## 机制与推导

### 1. 检测与故障注入

检测层把硬件计数器、日志、心跳、集合通信与端到端指标对齐：XID、DRAM ECC/row remapping、未封装显存错误、GSP 异常、NVLink 错误计数、IB/RDMA 重传/超时/丢包与链路闪断、NCCL watchdog/flight recorder、主机 dmesg、存储/HDFS 错误、数据加载 hang、loss/梯度异常、每卡步时间分位与 MFU 下降。隐式故障是难点：ByteRobust 报告 >10% 的事件无明确错误信息（hang、MFU 下降），靠实时检查（网络约 30 秒、GPU 过温约 10 秒、fail-slow 聚合约 10 秒一轮）与停机分层诊断（GPU/显存/NVLink/节点内 all-to-all/同 ToR 邻居 all-reduce/位级对齐）处理。

故障注入验证“检测—隔离—恢复”路径：进程 kill、GPU 变慢/掉卡、显存错误/位翻转、NVLink 降速、IB 丢包/延迟、主机压力、数据加载卡住、存储 I/O 错误、时钟偏移；指标含 MTTD、定位准确率、误驱逐率、RTO、回滚 GPU 小时与 ETTR。PRISM 在 4×H100 SXM NCCL 测试台给一个 rank 注入 1 ms 额外延迟，TP 的 p95 集合通信延迟放大约 7.0 倍、PP 约 1.57 倍、DP 约 1.13 倍，说明恢复策略应按并行层延迟容忍度分级。

### 2. 可用性、ETTR 与 goodput

**可用性**：运行时长 $\mu$、修复时长 $r$ 的交替过程有

$$
A=\frac{\mu}{\mu+r}=\frac{1}{1+\lambda r}.
$$

PRISM 基线 $\lambda\approx0.33$/h、$r=10$ 分钟 $=1/6$ h：$A\approx94.8\%$；$r=1.065$ s $\approx2.958\times10^{-4}$ h 时 $A\approx99.99\%$。

**ETTR 与 goodput**：设间隔 $T$、阻塞 $C$、故障率 $\lambda$、每次故障恢复时间 $R$（合并检测/定位/替换）。一阶损失为检查点阻塞 $C/T$、平均回滚 $\lambda T/2$、每次故障恢复 $\lambda R$：

$$
E(T)\approx1-\frac{C}{T}-\frac{\lambda T}{2}-\lambda R,
\qquad
E(T)=\frac{T-\lambda T^2/2}{T+C+\lambda T R}.
$$

对 $T$ 求导得一阶最优

$$
T^*=\sqrt{\frac{2C}{\lambda}}=\sqrt{2C\mu},
\qquad
E^*\approx1-\sqrt{2\lambda C}-\lambda R
=1-\sqrt{\frac{2C}{\mu}}-\lambda R.
$$

这与 [检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint) 的 Young/Daly 推导一致；这里把 $R$ 与 goodput 加进目标。两个结论：恢复时间 $R$ 是**一阶线性损失**；降低阻塞 $C$ 的收益是**平方根级**（$C$ 降 100 倍，$\sqrt{2C/\mu}$ 降 10 倍、$T^*$ 缩约 10 倍）。

代入 $\lambda=0.33$/h、$C=30$ s（0.00833 h）、$R=10$ 分钟（0.1667 h）：$T^*=\sqrt{2\times0.00833/0.33}\approx0.2247$ h（13.5 分钟），$\sqrt{2\lambda C}\approx0.0742$，$\lambda R\approx0.055$，一阶 $E^*\approx87.1\%$（分式数值约 88.2%）。$R$ 降到 5 分钟约 90.5%；$C$ 降到 0.04 秒（ByteRobust 量级）、$R=5$ 分钟约 97.1%，与 ByteRobust 的 97% ETTR 同量级。

**可用性 ≠ ETTR ≠ goodput**：取 $r=1$ 分钟、$C=30$ s、$\lambda=0.33$/h，$A=99.45\%$，但分式 ETTR 约 92.4%，约 8% 有效算力损失在检查点与回滚。若活跃期 MFU 为 40%、ETTR 为 92%，相对峰值有效利用约 $0.40\times0.92=36.8\%$；理想吞吐 10M token/s 时实际 goodput 约 9.2M token/s。完整口径见 [吞吐、MFU 与成本](topic:sys.train.efficiency) 与 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。

### 3. checkpointless、冗余状态与热备

**动机**：周期远端检查点阻塞训练（$C$）且恢复要读大量字节；若状态保存在内存/对等机器，故障后从近端恢复，RTO 与回滚都可能下降；若每步检查点阻塞极小（如 0.04 秒），“少检查点 + 多回滚”的旧权衡也会改变。

**方案谱系**：**内存检查点 + 对等备份**（ByteRobust 用 CPU 内存与 SSD 分层，备份考虑过驱逐可能一次带走整 PP 组 8 台；70B/256B 稀疏 MoE 阻塞约 0.01–0.04 秒，每步总开销 <0.9%）；**热备**（预装镜像/自检待命，按单机日故障率与二项分布取同时故障数 P99，如 70B 2×16 GPU、256B 3–4×16 GPU，极端 <1% 需 32×16；16,384 GPU 上热备/热更新恢复约 10.87×/11.04× 加速，成本是闲置容量与镜像维护，相关故障仍需跨域资源）；**原地热更新**（不换机器重建进程与通信组，适合软件/配置/瞬态错误，不能修硬件）；**checkpointless/冗余训练**（用冗余计算/副本或重算在副本失败时继续，适合抢占式/低频故障，但需处理副本版本/进度一致性）。

增量/去重/压缩可减小 $S$，本地 NVMe 暂存可把近端读取从远端带宽中解耦，但增量链会增加恢复复杂度（详见检查点单元）。

**一致性边界**：步边界屏障（所有 rank 同一全局步）；版本号/manifest（混用不同步分片会破坏模型）；备份完成确认（future/ACK，未完成前失败只能回滚到更早版本并重放）；故障域隔离（对等副本不能与被恢复节点共享机架电源/ToR/交换机）；数据游标与 RNG 等非张量状态一致；保留远端持久化检查点作灾难恢复与长期版本。

**开销阈值**：把阻塞从 $C$ 降到 0 最多省 $\sqrt{2\lambda C}$。若 $C=0.04$ s、$\lambda=0.33$/h，$\sqrt{2\lambda C}\approx0.27\%$；若每步对等备份的网络带宽比例超过 0.27%，仅从“省检查点阻塞”看就不划算，必须靠更低 RTO、存储故障容错（ByteRobust 观测到 1,104 次 HDFS 错误）或无法依赖远端证明价值。若 $C=30$ s，$\sqrt{2\lambda C}\approx7.4\%$，近端备份更可能划算。

### 4. 自动隔离、根因定位与拓扑感知重启

**自动隔离**。检测异常后决定隔离范围：单 GPU、单节点、整个 TP/PP 组或整个作业。ByteRobust 在 9,600 GPU 作业中一个 PP 组约 8 台机器；事件通常只有 1–2 台真故障，整组驱逐会误伤 6–7 台。它选择“优先快速隔离，而非精确根因”：精确定位可能数十分钟到数小时，而过驱逐代价相对整作业空等很小。量化地，精确定位多花 30 分钟的机会成本是 $9{,}600\times0.5=4{,}800$ GPU 小时；整组过驱逐 6.5 台 × 8 GPU × 5 分钟约 4.3 GPU 小时，相差约三个数量级。但该结论依赖热备/替换足够快、误驱逐不会引发容量雪崩。

**根因定位与拓扑感知重启**。根因是证据链：硬件计数器（XID/ECC/NVLink/IB）、进程栈与 CUDA event 时间线、拓扑（ToR/机架/交换机）、配置与最近变更；ByteRobust 用栈聚合归到并行组，MegaScale 用心跳/诊断测试/CUDA event 热图，Llama 3 用 NCCL flight recorder 与 watchdog 转储；SDC 常需参考模型位级对齐或长时间压力测试（ByteRobust 描述过需 >8 小时离线压力测试的 GPU SDC）。恢复不仅要数量还要形状：TP 组回到同一节点/NVLink 域，PP stage 尽量落在合适机架，DP 副本可分散，EP/all-to-all 对 ToR 更敏感；若替换节点被调度到不同机架，跨域带宽可能显著下降（[作业调度与拓扑放置](unit:sys.train.cluster.scheduling) 的有效带宽推导）。调度器应保留作业形状约束，优先同机架/同 ToR 热备；只能跨机架时比较“现在跑但变慢”与“等待同域资源”。PRISM 按 TP/PP/DP 延迟容忍度做路径选择、限速预标记与 QP 迁移，报告 16,384 GPU 参考参数下 1,065 ms 恢复、可用性从 94.8% 到约 99.99%（网络故障层面；多交换机相关故障不在覆盖范围）。

**恢复流程伪代码**：

```text
输入: 故障事件 e, 作业拓扑 T(TP/PP/DP 组与机架映射), 检查点/副本源 R, 热备池 S
输出: 隔离决策与恢复路径, 记录 MTTD/MTTR/回滚 GPU 小时
1  记录检测时间 t0, 类型(XID/ECC/NVLink/RDMA/NCCL/SDC/MFU) 与影响范围
2  若显式硬件错误且可定位 -> 标记候选节点; 否则暂停并运行分层诊断
3  if 快速隔离优于精确定位(比较等待成本 vs 过驱逐/替换成本):
       驱逐最小并行组或整组; 从热备池申请同机架/同 ToR 健康节点
4  else: 精确定位并替换单节点
5  重建 rendezvous/通信组; 按优先级选恢复源:
       热备/原地热更新 -> 本地内存/对等副本 -> 本地 NVMe -> 远端检查点
6  按拓扑 T 恢复并行布局与数据游标; 校验版本/manifest
7  继续训练; 记录检测/定位/恢复时间、误驱逐数、回滚步数并更新阈值
```

## 手算示例

**示例 1：MTTR 对可用性的影响。** 取 $\lambda=0.33$/h：

| 平均恢复时间 $r$ | $A=1/(1+\lambda r)$ | 说明 |
| ---: | ---: | --- |
| 10 分钟 | 94.79% | PRISM 基线 |
| 5 分钟 | 97.32% | 热备/快速诊断 |
| 1 分钟 | 99.45% | 快速重启/网络恢复 |
| 1.065 秒 | 99.990% | PRISM 报告值 |

即使可用性 99.45%，若 $C=30$ s、$R=1$ 分钟，分式 ETTR 约 92.4%；可用性、ETTR、goodput 是逐层收窄的指标。

**示例 2：检查点间隔与 goodput。** $\lambda=0.33$/h，对每个 $C$ 取一阶最优 $T^*=\sqrt{2C/\lambda}$，代入分式 $E(T)$：

| 阻塞 $C$ | $T^*$ | $R=10$ min 的 ETTR | $R=5$ min 的 ETTR |
| ---: | ---: | ---: | ---: |
| 30 s | 13.48 min | 88.2% | 90.5% |
| 1 s | 2.46 min | 93.5% | 96.0% |
| 0.04 s | 0.49 min | 94.5% | 97.1% |
| 0.04 s、每步 T=5 s | — | $C/T=0.8\%$，回滚 $5/(2\times14400)$，ETTR≈99.2% | 同左 |

$C=30$ s 时最优间隔约 13.5 分钟，恢复从 10 分钟缩到 5 分钟把 ETTR 从 88.2% 提到 90.5%；$C$ 降到 0.04 s 且每步检查点时，检查点与回滚损失可压到 1% 内。若只把网络恢复从 10 分钟降到 1.065 秒但检查点仍是 30 s/30 分钟，ETTR 仍受 $\sqrt{2\lambda C}$ 限制。



## 对比与权衡

| 恢复机制 | 恢复源 | 阻塞/额外开销 | 覆盖故障域 | 一致性/持久性边界 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 同步 DCP 远端检查点 | 分布式文件/对象存储 | 阻塞约 $S/(Nb)$；存储带宽 | 节点、进程、存储可达的灾难 | 需原子提交/校验；持久、可跨集群重分片 | 基线；低频检查点；长期版本 |
| 异步 DCP/两阶段主机内存 + 后台写 | 主机内存/本地暂存 → 远端 | GPU→CPU（秒级）+ 后台 I/O 争用 | 同上 | staging 快照须冻结；完成前不可作为最新 | 大状态、低阻塞；MegaScale 生产 |
| 本地 NVMe 暂存 + 后台上传 | 本地盘（+远端） | 本地写时间；盘容量/清理 | 进程/卡故障、同机重启 | 节点故障/驱逐会丢本地副本；需远端/对等副本 | 远端带宽抖动、近端快速恢复 |
| 内存检查点 + 对等备份 + SSD 分层 | 主机内存/对等机/SSD | 0.01–0.04 s 阻塞；内存与备份带宽 | 单节点/少量节点；过驱逐需副本在组外 | 步边界快照、版本、ACK；相关故障需远端 | 每步检查点、极低 RTO（ByteRobust） |
| checkpointless/冗余副本 | 对等/冗余计算 | 额外算力/内存/带宽；协议复杂 | 单副本故障、抢占；副本不相关 | 版本一致、进度对齐；不提供持久性 | 抢占式/容错计算研究、可容忍额外算力 |
| 网络层分区恢复（PRISM） | 现有 RDMA 路径/QP | 控制面开销；按 TP/PP/DP 分级 | 链路/交换机单故障 | 多交换机相关故障 out of scope；只解决网络层 | 超大规模训练网络、亚秒恢复 |

## 误区、反例与失效条件

1. **误区：硬件可用性 99.9% 就等于有效训练时间 99.9%。** 可用性只看服务是否在线；检查点阻塞、故障回滚、排队、数据等待都会损失有效算力。反例：$r=1$ 分钟时可用性 99.45%，但 $C=30$ s、$R=1$ 分钟时 ETTR 约 92.4%；再计队列与数据等待，goodput 更低。
2. **误区：checkpointless 就是永远不需要检查点。** checkpointless 依赖内存/对等副本/热备，覆盖其故障域内的单节点/进程故障；整机架掉电、网络分区、存储损坏、相关故障或长期版本回溯仍需远端持久化检查点。副本需要版本一致与备份完成确认，否则会恢复到混合步数或旧版本。
3. **误区：冗余越多越可靠。** 副本增加内存/带宽/镜像成本；若副本与被恢复节点在同一机架/电源域，相关故障会同时打掉两者；若备份未完成就故障，RPO 仍存在。示例中每步对等备份可能占 3.2%–12.8% 网络带宽，而 $C=0.04$ s 时检查点优化损失仅约 0.27%–0.8%，冗余未必划算。
4. **误区：恢复时间由检查点读取字节数决定。** 16 TB 在 2 TB/s 下只要 8 秒，但进程组初始化、诊断、替换与预热可能占几分钟到几十分钟；不拆解 RTO 就优化检查点格式可能事倍功半。


**失效条件与边界**：可用性公式假设故障/修复无记忆，实际故障有相关性与集群级事件；MTBF 随规模、硬件代际、软件版本变化。ETTR 模型假设间隔固定、故障均匀、检查点大小恒定；实际作业有阶段与存储竞争。ByteRobust/PRISM/MegaScale 的数字来自各自硬件、规模与统计口径，不能直接比较。热备/过驱逐依赖准确的单机故障率估计与备用容量；多交换机/机架级相关故障不在 PRISM 覆盖范围。故障注入覆盖有限。

## 前沿与开放问题

- **Llama 3**：[The Llama 3 Herd of Models](source:llama3-2024)（2024，技术报告/预印本）在 16K H100、54 天记录 419 次意外中断（约 78% 硬件相关/疑似），保持 >90% 有效训练时间。
- **MegaScale**：[MegaScale](source:megascale)（NSDI 2025，同行评议）在 >10,000 GPU 作业上经历百余次重启，>90% 故障自动检测/修复，检测+诊断 <10 分钟、追平 <15 分钟。
- **ByteRobust**：[Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)（SOSP 2025 论文）报告 >20 万 GPU 平台、9,600 GPU 三个月 97% ETTR；实时检查、栈聚合、过驱逐、热备/热更新、内存/对等检查点与位级对齐；每步检查点 <0.9%。
- **PRISM**：[PRISM](source:prism-2026)（IEEE CLOUD 2026 论文）以 16,384 GPU、约 3 小时一故障、30 分钟检查点为参考，量化回滚年耗约 1,180 万 GPU 小时；用分层 ECMP、限速预标记与按检查点已运行时间排序的 QP 迁移，报告 1,065 ms 恢复、可用性 94.8%→约 99.99%。
- **GPU 韧性与慢卡**：[Story of Two GPUs](source:gpu-resilience-2025)（2025 预印本）基于 1,056 张 A100/H100、2.5 年数据报告节点可用性约 99.5%（约 7 分钟/天）、错误分类与 MTBE，并估算大规模需 5%–20% 冗余；[straggler 集合通信工作](source:straggler-collective-2026)（2026 预印本）报告非对称/半异步集合通信平均 8.4%/4.1% 改善。

开放问题：① 检查点、冗余、热备与网络恢复的联合帕累托边界？② 如何低成本检测 SDC 并证明覆盖？③ 相关故障如何纳入 MTBF/可用性模型？④ 拓扑感知重启如何统一表达作业形状与备用容量约束？

## 自测与面试追问

以下 4 题按计算、模型、设计递进，用于自测，并非企业真题。

**1. 计算：$\lambda=0.33$/h，MTTR 从 10 分钟降到 1.065 秒，可用性从多少变到多少？** 要点：$A=1/(1+\lambda r)$；$r=10$ 分钟 $=0.1667$ h → 94.8%；$r=1.065$ s $\approx2.958\times10^{-4}$ h → 99.99%。可用性不等于 ETTR：检查点阻塞/回滚仍可能损失约 8%。

**2. 计算：$\lambda=0.33$/h、$C=30$ s、$R=5$ 分钟，求一阶最优检查点间隔与 ETTR；$C=0.04$ s 呢？** 要点：$T^*=\sqrt{2C/\lambda}$；$C=30$ s 时约 13.5 分钟，一阶 $E\approx1-\sqrt{2\lambda C}-\lambda R\approx1-0.0742-0.0275\approx89.8\%$（分式约 90.5%）；$C=0.04$ s 时 $T^*$ 约 29 s，一阶 $E\approx97.0\%$（分式约 97.1%）。

**3. 概念：checkpointless 的一致性边界有哪些？覆盖不了什么故障？** 要点：同一步快照、版本/manifest、备份完成确认、副本跨故障域（不能同机架电源/ToR/交换机）、RNG/数据游标/优化器状态一致；不覆盖相关故障、整机架/网络分区、存储损坏与长期版本回溯，仍需远端持久化检查点；副本有内存/带宽成本。

**4. 设计：9,600 GPU 作业，精确定位多花 30 分钟，整组过驱逐 8 台（6–7 台误伤）恢复 5 分钟，如何选？** 要点：精确定位机会成本 $9{,}600\times0.5=4{,}800$ GPU 小时；过驱逐约 $6.5\times8\times5/60\approx4.3$ GPU 小时，差距约千倍，通常快速隔离更优；但要检查热备池（2–4 台 ×16 GPU 是否够 8 台）、故障率、替换/初始化与二次排队，动态限制过驱逐量并保留远端检查点。可靠性方案基线：低阻塞检查点 + 热备 P99 + 过驱逐/自动隔离 + 拓扑感知重启 + 网络层分级恢复 + 故障注入/位级 SDC 测试；指标含分类 MTBF、MTTD/误驱逐率、RTO 各阶段、ETTR/goodput、回滚 GPU 小时。

## 参考资料

- [The Llama 3 Herd of Models](source:llama3-2024)（技术报告/预印本，2024）：16K H100、54 天 419 次意外中断、>90% 有效训练时间。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：>10,000 GPU 生产作业、百余次重启、检测+诊断 <10 分钟、追平 <15 分钟。
- [Robust LLM Training Infrastructure at ByteDance](source:byte-robust-2025)（SOSP 2025 论文）：>20 万 GPU 平台、9,600 GPU 三个月 97% ETTR、过驱逐、热备/热更新。
- [PRISM](source:prism-2026)（IEEE CLOUD 2026 论文）：16,384 GPU 回滚估算、可用性 94.8%→约 99.99%、1,065 ms 恢复、TP/PP/DP 延迟敏感度。
- [Story of Two GPUs](source:gpu-resilience-2025)（2025 预印本）与 [straggler 集合通信工作](source:straggler-collective-2026)（2026 预印本）。
- [PyTorch Distributed Checkpoint documentation](source:pytorch-dcp-docs) 与 [PyTorch TorchElastic documentation](source:pytorch-elastic-docs)（官方文档，2025）。

## 覆盖检查与边界

覆盖要点：① GPU/NVLink/IB/SDC 故障与检测；② checkpointless/冗余/热备一致性边界；③ 异步/增量检查点与 RTO；④ 隔离、根因定位与拓扑重启；⑤ MTBF/MTTR/goodput 模型与检查点间隔。

边界：不重复故障分类与慢卡推导（[故障、慢卡与长尾](unit:sys.train.cluster.fault)）、DCP/Young-Daly（[检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint)）、调度与弹性（[作业调度与拓扑放置](unit:sys.train.cluster.scheduling)、[弹性与异步训练](unit:sys.train.cluster.elastic)）。存储归 [存储层次与数据供给](topic:sys.hw.storage)；并行/通信归 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；框架接口归 [训练框架](topic:sys.train.frameworks)；MFU/goodput 口径归 [吞吐、MFU 与成本](topic:sys.train.efficiency) 及 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)。
