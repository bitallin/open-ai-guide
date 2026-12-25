# 写作简报 · 集群调度、容错与检查点

- 主题 ID：`sys.train.cluster`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/cluster.md`
- 单元目录：`src/content/handbook/systems/train/cluster/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.frameworks, fnd.eng.os
- 相关主题：sys.train.efficiency, sys.train.communication, agt.infra.scheduling
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

千卡到万卡训练把单任务变成集群系统工程：作业调度与拓扑放置、节点故障与慢卡、抢占式实例、检查点与恢复时间共同决定有效算力；目标是把故障率、恢复开销与排队时间压到可接受范围。

## 本模块知识单元（按顺序写独立文件）

### 1. 作业调度与拓扑放置（`sys.train.cluster.scheduling`）
- 文件：`src/content/handbook/systems/train/cluster/scheduling.md`
- order：1
- 摘要：集群调度器负责排队、配额、gang scheduling 与 GPU 拓扑分配；训练作业需要所有 rank 同时启动并尽量落在同一 NVLink/IB 域，Slurm 与 Kubernetes 生态通过插件实现这些约束。
- 必须覆盖的要点：
  - gang scheduling 保证分布式作业全有或全无地分配，避免死锁与资源空占
  - 拓扑感知分配把 TP 组放置在同一节点/机架，减少跨网络通信
  - 抢占式或弹性作业需配合排队策略与检查点，否则重启代价高
  - Slurm 与 Kubernetes/Volcano 等提供配额、优先级与队列管理
- 绑定来源 ID：slurm-docs、k8s-docs

### 2. 故障、慢卡与长尾（`sys.train.cluster.fault`）
- 文件：`src/content/handbook/systems/train/cluster/fault.md`
- order：2
- 摘要：大规模训练中硬件故障（GPU/NVLink/网卡）是常态，慢卡（straggler）会导致同步步骤等待；系统需要健康检查、故障定位、快速隔离替换与全局一致的恢复策略。
- 必须覆盖的要点：
  - Llama 3 报告中硬件故障频繁，需要自动化检测、隔离与重启流程
  - 同步数据并行下最慢 rank 决定步时间，需监控每卡步时间与降频
  - MegaScale 通过细粒度监控与拓扑诊断定位慢节点与网络抖动
  - 弹性训练允许故障后重配世界大小，但需处理数据与优化器状态重分片
  - 故障分类包括 GPU 计算/显存、NVLink、IB/RDMA、SDC 与主机问题；需健康检查、故障注入与自动根因定位
- 绑定来源 ID：llama3-2024、megascale、byte-robust-2025、prism-2026

### 3. 检查点、恢复与版本管理（`sys.train.cluster.checkpoint`）
- 文件：`src/content/handbook/systems/train/cluster/checkpoint.md`
- order：3
- 摘要：检查点保存模型、优化器、调度器与数据游标；分布式检查点按分片并行写入以避免单点瓶颈，并通过异步写入、频繁校验与版本兼容控制恢复时间（RTO）。
- 必须覆盖的要点：
  - DCP 按分片并行读写，每个 rank 只写自己负责的片段，避免 rank0 瓶颈
  - 检查点间隔由故障率与写入开销权衡，恢复损失约为故障距上次保存的时间
  - 异步检查点先写本地 NVMe 再后台上传，减少训练停顿
  - 需保存随机状态、数据游标与并行配置，才能精确续训
- 绑定来源 ID：pytorch-dcp-docs、megascale

### 4. 弹性与异步训练（`sys.train.cluster.elastic`）
- 文件：`src/content/handbook/systems/train/cluster/elastic.md`
- order：4
- 摘要：弹性训练与异步数据流允许节点加入/离开或按资源池动态调度；TorchElastic 与 Pathways 等方案在资源利用率与训练稳定性之间取舍，异步会引入权重陈旧与收敛风险。
- 必须覆盖的要点：
  - TorchElastic 支持 worker 集合变更与 rendezvous 重建，配合检查点恢复
  - 异步流水线与参数服务器降低同步等待，但带来梯度过期与收敛问题
  - 弹性扩缩需重分片优化器状态与数据索引，成本可能抵消收益
  - 大规模预训练仍以同构同步作业为主，弹性更多用于微调与实验
- 绑定来源 ID：pytorch-elastic-docs、pathways

### 5. 超大规模可靠性、checkpointless 与快速恢复（`sys.train.cluster.resilience`）
- 文件：`src/content/handbook/systems/train/cluster/resilience.md`
- order：5
- 摘要：讲万卡故障分类、健康检查与故障注入、checkpointless/冗余状态与快速重启，以及 MTBF/MTTR/goodput 建模；把可靠性从「出故障再修」提升为可度量的系统目标。
- 必须覆盖的要点：
  - GPU/NVLink/IB/SDC 故障分类与检测（XID、ECC、RDMA 超时）
  - checkpointless/冗余状态/热备的一致性与适用边界
  - 异步/增量检查点与恢复 RTO：从 DCP 到本地 NVMe 暂存
  - 故障注入、自动隔离、根因定位与拓扑感知重启
  - MTBF/MTTR/goodput 的定量模型与检查点间隔优化
- 绑定来源 ID：llama3-2024、megascale、byte-robust-2025、prism-2026、straggler-collective-2026、pytorch-dcp-docs、pytorch-elastic-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `pytorch-dcp-docs` · docs · 2025 · PyTorch Distributed Checkpoint documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/distributed.checkpoint.html
- `byte-robust-2025` · paper · 2025 · Robust LLM Training Infrastructure at ByteDance — Borui Wan, Gaohong Liu, Zuquan Song et al.；ByteDance 大规模 LLM 训练基础设施的可靠性工程 https://arxiv.org/abs/2509.16293
- `prism-2026` · paper · 2026 · PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics — Rohan Bhosle；超大规模训练网络的工作负载感知自主故障恢复 https://arxiv.org/abs/2612.06953

单元绑定来源：
- `byte-robust-2025` · paper · 2025 · Robust LLM Training Infrastructure at ByteDance — Borui Wan, Gaohong Liu, Zuquan Song et al.；ByteDance 大规模 LLM 训练基础设施的可靠性工程 https://arxiv.org/abs/2509.16293
- `k8s-docs` · docs · 2025 · Kubernetes documentation — Kubernetes Authors；官方文档（一手） https://kubernetes.io/docs/home/
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `pathways` · paper · 2022 · Pathways: Asynchronous Distributed Dataflow for ML — Barham et al.；同行评议（MLSys 2022）；异步数据流与中心化调度 https://arxiv.org/abs/2203.12533
- `prism-2026` · paper · 2026 · PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics — Rohan Bhosle；超大规模训练网络的工作负载感知自主故障恢复 https://arxiv.org/abs/2612.06953
- `pytorch-dcp-docs` · docs · 2025 · PyTorch Distributed Checkpoint documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/distributed.checkpoint.html
- `pytorch-elastic-docs` · docs · 2025 · PyTorch TorchElastic documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/elastic/run.html
- `slurm-docs` · docs · 2025 · Slurm Workload Manager documentation — SchedMD；官方文档（一手） https://slurm.schedmd.com/
- `straggler-collective-2026` · paper · 2026 · Leveraging Collective Communication to Relieve Straggler Situation in Hybrid Parallel LLM Training — Khoa Ho, Hui Zhao；用集合通信缓解混合并行 LLM 训练中的慢卡 https://arxiv.org/abs/2612.27662

## 技术演进上下文

- 阶段「核心瓶颈」：优化器状态与激活带来显存墙，跨节点 AllReduce 带来通信墙，流水线气泡与数据加载让 GPU 空转；万卡规模下硬件故障与慢卡进一步拉低有效算力，系统进入多瓶颈并存阶段。（局限：各瓶颈相互耦合，压缩通信会增加计算，减少显存会增加重算，局部优化容易顾此失彼。）
- 阶段「当前主流」：当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。（局限：万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。）
- 阶段「前沿探索」：前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。（局限：异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。）
- 阶段「开放问题」：开放问题包括如何把 MFU 与 goodput 损失逐项归因并自动搜索并行组合；MoE 的 all-to-all、专家放置与负载均衡如何随规模持续下降；长上下文训练中 CP/TP/PP 与重计算的最优组合；异步 RL rollout 的策略滞后如何用算法与系统手段共同控制；万卡故障恢复/检查点开销的帕累托边界；低精度训练在超大规模下的稳定性。（局限：这些问题依赖昂贵的万卡级实验，公开可复现的对照数据仍有限，结论易受硬件与配置影响。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 大模型数据工程师（`data`）：进阶 · 数据管线工程与吞吐
- 强化学习工程师（`rl`）：进阶 · 训练并行与系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 分布式与推理服务基础

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
