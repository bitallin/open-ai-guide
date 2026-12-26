---
uid: sys.train.cluster
kind: topic
title: "集群调度、容错与检查点"
description: "从万卡作业的排队、拓扑放置与碎片出发，串联故障与慢卡治理、分布式检查点、弹性训练、快速恢复以及集群生命周期/验收/可观测运营，建立把故障率与恢复时间转成有效算力的系统地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单机训练关心一步算多久；千卡到万卡还要关心“这一步能否按时开始、按时结束，失败后要重算多少”。[Llama 3 技术报告](source:llama3-2024)在 16,384 H100、54 天快照中记录 419 次意外中断；一台慢 10% 的机器足以让同步数据并行的其余数千张卡等待。调度、故障、检查点、弹性与快速恢复共同决定有效算力（goodput）。

本模块回答三个问题：作业怎样整组获得资源并落在合适的拓扑位置；硬件故障、慢卡与静默数据损坏（silent data corruption，SDC）怎样检测、隔离和恢复；模型状态怎样保存、重分片与快速重建，使故障损失和恢复时间（RTO）可度量、可优化。

学完本模块，你应能：① 解释 gang、配额/优先级、抢占与拓扑放置对排队、碎片和步时间的影响；② 用 MTBF、MTTR 与每卡步时间分布估算故障频率、慢卡拖累和有效利用率；③ 设计分布式/异步检查点与版本/游标保存，推导间隔与写入开销的权衡；④ 比较弹性同步、异步参数服务器与异步数据流；⑤ 说明 checkpointless、冗余状态与热备的适用前提与失效场景。

## 知识树与单元分工

六个单元按“准入 → 运行期故障 → 状态保存 → 成员变化 → 系统级可靠性 → 生命周期与可观测运营”组织，前三个是后两个的前提；第六单元把检测/恢复/变更变成可准入、可观测、可演练的平台流程。

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [作业调度与拓扑放置](unit:sys.train.cluster.scheduling) | 整组资源、TP 拓扑、碎片与抢占；gang、Slurm/Kubernetes 映射、死锁/碎片手算 |
| 2 | [故障、慢卡与长尾](unit:sys.train.cluster.fault) | 故障频率、慢卡拖累、分类与定位；MTBF/straggler 手算、Llama 3/MegaScale/ByteRobust/PRISM 证据 |
| 3 | [检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint) | 保存什么、DCP 并行、异步与间隔；分片/分层写入、版本与游标、Young/Daly，快速恢复归单元 5 |
| 4 | [弹性与异步训练](unit:sys.train.cluster.elastic) | rendezvous、重分片、陈旧梯度；TorchElastic、Pathways、参数服务器、弹性阈值 |
| 5 | [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience) | MTBF/MTTR/goodput、冗余与热备；故障注入、隔离、拓扑重启、一致性与 goodput 模型 |
| 6 | [GPU 集群生命周期、验收与可观测运营](unit:sys.train.cluster.lifecycle) | 节点 provisioning/burn-in/验收/隔离/复验、跨层遥测归因、配置漂移、变更演练与多租户运营 |

<figure class="theory-figure">
<svg viewBox="0 0 720 110" role="img" aria-labelledby="cluster-map-title cluster-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cluster-map-title">五个单元的关系</title>
<desc id="cluster-map-desc">从左到右为调度放置、故障慢卡、检查点、弹性异步、可靠性与快速恢复五个单元；故障与检查点支撑最后的可靠性建模，恢复策略反哺前两者。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="20" width="130" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="44">1 调度与放置</text>
<rect x="152" y="20" width="130" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="162" y="44">2 故障与慢卡</text>
<rect x="296" y="20" width="132" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="306" y="44">3 检查点</text>
<rect x="442" y="20" width="130" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="452" y="44">4 弹性与异步</text>
<rect x="586" y="20" width="126" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="596" y="44">5 可靠性与快恢</text>
</g>
</svg>
<figcaption>图 1：单元 1 决定作业准入与放置，单元 2 度量运行期损失，单元 3 保存可恢复状态，单元 4 处理成员变化，单元 5 把故障与恢复纳入统一的 goodput 目标。</figcaption>
</figure>

## 在技术演进主线中的位置

早期 HPC 以 Slurm 的队列、优先级、抢占、可选 gang 与拓扑选点为中心（[Slurm 文档](source:slurm-docs)，2025）；云原生阶段 Kubernetes 把调度单位缩到 Pod，并以配额、优先级、拓扑约束与新版 Gang Scheduling/PodGroup（文档标注 v1.37 Beta、默认关闭）补齐整组语义（[Kubernetes 文档](source:k8s-docs)，2025）。

万卡阶段把可靠性变成吞吐的一等项：MegaScale 在 >10,000 GPU 的数周作业中重启百余次（[MegaScale](source:megascale)，NSDI 2025，同行评议）；Llama 3 在 16K H100 上记录 54 天 419 次意外中断、约 78% 与硬件相关，仍保持 >90% 有效训练时间（[Llama 3 技术报告](source:llama3-2024)，2024 技术报告/预印本）；ByteRobust 在 9,600 GPU 上达到 97% ETTR，PRISM 把网络恢复做到 1,065 ms（[ByteRobust](source:byte-robust-2025)，SOSP 2025 论文；[PRISM](source:prism-2026)，IEEE CLOUD 2026 论文）；DCP 与 TorchElastic 提供分片检查点与成员变更组件（[DCP 文档](source:pytorch-dcp-docs)；[TorchElastic 文档](source:pytorch-elastic-docs)，2025）。以 16,384 GPU、每 3 小时一故障、30 分钟检查点估算，仅回滚每年约 1,180 万 GPU 小时（PRISM）。

## 先修、关联与岗位路线

硬先修：[训练框架](topic:sys.train.frameworks)（并行组、状态字典）与 [操作系统、内存与并发](topic:fnd.eng.os)。关联：[吞吐、MFU 与成本](topic:sys.train.efficiency) 接收本模块的 MTBF/MTTR、检查点与恢复输入，完整 goodput 口径见 [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)；[集合通信与重叠](topic:sys.train.communication) 解释慢卡拖累；[存储层次与数据供给](topic:sys.hw.storage) 管存储介质，检查点写入带宽在本模块讨论；[队列、租约、并发与配额](topic:agt.infra.scheduling) 与 [可靠性、容错与多租户](topic:sys.inf.reliability) 提供 Agent 与推理侧对照。

岗位路径：本模块是 [大模型预训练工程师](path:pretraining)、[AI Infra 工程师](path:ai-infra) 与 [Agent Infra 工程师](path:agent-infra) 的核心知识，也支撑 [大模型数据工程师](path:data) 的断点续训与 [强化学习工程师](path:rl) 的异步资源池。

## 学习路线与学习成果

路线 A（首次系统学习）：按 1→6 阅读，每单元手算至少一次（死锁/碎片、MTBF 与慢卡、检查点间隔、弹性阈值、goodput）。路线 B（有经验）：从故障与检查点公式切入，需要时回看单元 1、4，并用 goodput 口径核对是否漏计排队、恢复与回滚。路线 C（研究入门）：精读 MegaScale、Llama 3、ByteRobust、PRISM 与 straggler 集合通信工作，核对 GPU 型号、规模、故障统计与检查点配置，区分技术报告/会议论文/预印本。

可观察成果：① 能把作业需求映射为 gang、配额、优先级、拓扑放置与抢占，并估算碎片和跨域代价；② 能用 MTBF/MTTR、故障分布与每卡步时间解释故障频率、慢卡损失与恢复时间；③ 能设计 DCP/异步/分层检查点、版本与游标、弹性重分片和快速恢复，并说明一致性边界；④ 能计算给定 C、MTBF 与恢复时间下的最优检查点间隔与有效利用率。

## 研究前沿与开放问题

前沿三条线：① 万卡故障治理与快速恢复——Llama 3/MegaScale 把故障分类、诊断、慢卡定位与快速检查点变成生产流程；ByteRobust 用实时/停机诊断、过驱逐、热备与内存检查点达到 97% ETTR；PRISM 按 TP/PP/DP 延迟容忍度做网络分区恢复，报告 1,065 ms 恢复与约 99.99% 可用性。② 检查点与 checkpointless 的边界——DCP 分片重分片已进入官方文档，但异步 staging、上传带宽与一致性仍依赖实现；内存/对等备份与热备压缩 RTO 却引入成本与一致性约束。③ 慢卡与集合通信——非对称/半异步集合通信在混合 TP+SP 中平均改善 8.4%/4.1%，仍无法完全抵消慢卡；1 ms 延迟注入使 TP p95 放大约 7 倍、DP 约 1.13 倍（PRISM）。这些结果多为技术报告、会议论文或预印本，规模、硬件与统计口径不同，不能当作普适保证。

开放问题：① 故障率、检查点频率、冗余度与成本的帕累托边界如何跨集群复现？② SDC 如何低成本检测并量化误报？③ 弹性 world size 与确定性数据游标如何统一？④ 拓扑感知重启与网络多故障是否需要新原语？

## 单元阅读顺序与检查方式

1. [作业调度与拓扑放置](unit:sys.train.cluster.scheduling)（order 1）——解释 gang/配额与 Slurm/Kubernetes 映射，复算碎片、死锁与跨域放置。
2. [故障、慢卡与长尾](unit:sys.train.cluster.fault)（order 2）——列出故障分类与检测信号，用 Llama 3 数据复算万卡 MTBF 与慢卡步时间。
3. [检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint)（order 3）——说明 DCP 分片与重分片，推导 Young/Daly 间隔并复算写入/恢复时间。
4. [弹性与异步训练](unit:sys.train.cluster.elastic)（order 4）——说明 TorchElastic rendezvous、Pathways 异步数据流与陈旧梯度边界，计算弹性阈值。
5. [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience)（order 5）——推导可用性与 goodput，比较检查点、热备与 checkpointless。
6. [GPU 集群生命周期、验收与可观测运营](unit:sys.train.cluster.lifecycle)（order 6）——设计节点状态机/验收矩阵/可观测归因/变更演练，说明如何让新节点安全进入或退出有效容量池。

完成标准：给定 10,000 GPU、单卡 MTBF、检查点写入与恢复时间，你能设定间隔吗？TP 组跨机架步时间增加多少？定位 30 分钟与整组过驱逐 5 分钟哪个损失小？
