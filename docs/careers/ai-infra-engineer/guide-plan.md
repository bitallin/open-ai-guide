# AI Infra 工程师岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-31
- 状态：**已完成（10 篇 / 26 章 / 101 页；198,501 汉字；55/55 能力、52/52 职业主题、36/36 面试题、10/10 前沿；自动与浏览器验收通过）**
- 依据：`docs/design/34-guide-system.md`、`docs/design/27-ai-infra-career-guide.md`、`src/data/careers/aiinfra-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个概念、连续阅读、少即是多；用逆向教学设计从专家能力反推课程，以 Helios Lab 贯穿案例建立可验证的实践闭环。

## 1. 逆向教学设计

**终局能力**：在给定模型、负载、硬件、延迟、可靠性与能源约束下，把 GPU 集群与软件栈变成**可度量、可复现、可持续的有效算力**。专家不是“会调某个引擎或某个并行配置”，而是能把模糊的系统诉求写成时间、显存与可靠性三本账，用单变量实验证明收益，并用成本、风险与边界做取舍。

由此反推八层能力：

1. **问题定义与性能语言**：负载、SLO、约束与时间/显存/可靠性三本账；FLOPs、带宽、算术强度、排队与测量统计；
2. **硬件、内核与编译**：GPU 执行模型、内存层次、精度格式、互联与存储、Roofline、剖析、CUDA/Triton、融合内核、图捕获与编译器；
3. **分布式训练**：DP/FSDP、ZeRO、TP/PP/SP/CP、MoE/EP、重计算、集合通信与重叠、训练框架、数据供给、MFU/Goodput 与并行选择；
4. **集群平台与可靠性**：调度与拓扑放置、多租户隔离、容量与弹性、故障/慢卡/SDC、检查点与快速恢复、可观测性与自动修复、节点生命周期与变更复盘；
5. **推理系统与服务容量**：KV Cache 与分页、前缀复用、连续批处理、引擎 runtime、量化、投机解码、PD 分离与 MoE EP、SLO 与容量、路由与多租户发布；
6. **RL 与后训练基础设施**：rollout 与训练编排、权重同步与训推数值一致、异步策略滞后、Agentic RL 环境执行、可观测与复现；
7. **平台、成本、安全与判断**：平台 API、多云与可移植性、TCO 与能源、隔离/机密计算/供应链、性能实验与基准门禁、硬件代际与风险发布、协作与写作；
8. **前沿跟踪与面试表达**：十个前沿专题的成熟度、开放问题与观察信号；六类面试题、六个综合挑战与作品集。

八层能力对应全书十篇：岗位认知 → 必要系统语言 → 硬件与内核 → 分布式训练 → 集群平台 → 推理服务 → RL 与平台 → 技术判断 → 研究前沿 → 面试与综合挑战。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 认识这个岗位；演进、原理与阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的系统语言 | 算力、排队与测量；计算机系统基础；模型与计算 | 10 | S0 前置 |
| 3 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给；互联、网络与性能模型；内核与编译 | 15 | S0–S1 |
| 4 关键技术 · 分布式训练系统 | 并行策略与显存；通信、框架与数据；效率、成本与诊断 | 11 | S2 |
| 5 关键技术 · 集群平台、可靠性与可观测 | 调度、多租户与容量；故障、恢复与可观测；集群生命周期与运营 | 10 | S3 |
| 6 关键技术 · 推理系统与服务容量 | 引擎、KV Cache 与调度；优化与分布式服务；SLO、路由与平台治理 | 13 | S4 |
| 7 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施；平台、多云与成本；隔离、权限与供应链 | 11 | S5–S6 |
| 8 高级进阶 · 技术判断、实验与专家实践 | 实验、基准与协同判断；技术判断与风险；协作、写作与平台决策 | 9 | S6 |
| 9 研究前沿 · 正在变化的问题 | 前沿专题 | 10 | F1–F10 |
| 10 面试与综合挑战 | 面试体系；综合挑战与成长 | 7 | 全能力 |

全书 10 篇 / 26 章 / 101 页；每页 1 个核心问题，正文 1,100–2,600 汉字（目标 1,500–2,100），至少 3 个二级标题，含 Insight、Warning/Compare、Reflection、Exercise、FurtherReading。

## 3. 逐页规格

每页的 `atoms` 同时承担“原子知识关联”和“能力/职业主题/面试题/前沿覆盖”的映射；完整机器可读规格见 `guide-spec.json`。

### 第 1 篇 · 入门 · 岗位认知

**认识这个岗位**

- `what-is-ai-infra-engineer` · 什么是 AI Infra 工程师 — AI Infra 工程师把硬件峰值变成可复现、可运营的有效算力：在显存、带宽、通信、延迟、可靠性与成本约束下，为训练、RL 与推理建设可度量的系统底座。
- `a-day-in-ai-infra` · AI Infra 工程师的一天 — 沿着 Helios Lab 的 Atlas 调度、Forge 训练、Gate 推理与 Pulse 观测，看一次训练步时间退化与推理尾延迟告警如何被拆成可验证的系统假设。

**演进、原理与阅读地图**

- `ai-infra-history` · 从 GPU 内核到万卡平台：技术演进主线 — AI Infra 经历 GPU 编程、模型并行、千卡集群、KV 中心化推理、超大规模可靠性与平台化运营六次重心迁移，每次都由上一代瓶颈推动。
- `ai-infra-first-principles` · 第一性原理：把系统问题写成时间、显存与可靠性账本 — AI Infra 的所有判断都可以还原为三本账：时间花在哪里、显存被谁占用、有效产出被什么损耗；先把问题写成可计算对象，再谈优化与选型。
- `how-to-read-this-book` · 如何阅读这本书：课程地图与实践路径 — 全书十篇按“认知 → 基础 → 硬件与内核 → 分布式训练 → 集群平台 → 推理服务 → RL 与平台 → 技术判断 → 前沿 → 面试”递进；每页一个核心问题，顺着目录读即可建立完整能力。

### 第 2 篇 · 基础 · 必要的系统语言

**算力、排队与测量**

- `compute-bytes-and-arithmetic-intensity` · 算力、带宽与算术强度：系统估算的第一语言 — 把每个算子写成 FLOPs 与字节数，用算术强度和硬件拐点判断它受算力还是带宽约束；这是所有性能估算和优化排序的起点。
- `queueing-littles-law-and-tail-latency` · 排队论、Little 定律与尾延迟 — 吞吐、延迟与并发由排队关系连接：Little 定律给出平均在途请求数，M/M/c 与利用率曲线解释为什么高利用率会让 P99 迅速恶化。
- `measurement-statistics-and-benchmark-inference` · 测量、统计与性能实验推断 — 性能数字都是估计量：重复次数、方差、预热、环境漂移与多重比较决定一次对比是否可信；先冻结口径，再决定对照与停止规则。

**计算机系统基础**

- `operating-systems-processes-and-memory` · 操作系统、进程与内存 — 训练与推理作业最终落在进程、虚拟内存、页缓存、线程与文件描述符上；理解 CPU 调度、NUMA 与内存映射，才能解释数据加载、host 瓶颈与容器行为。
- `networks-rdma-and-distributed-basics` · 网络、RDMA 与分布式基础 — 分布式训练与推理的通信建立在 TCP/IP、RDMA、拥塞控制与分布式一致性之上；理解带宽、延迟、丢包与集合语义，才能定位跨节点性能问题。
- `algorithms-complexity-and-parallel-thinking` · 算法、复杂度与并行思维 — 系统性能由算法复杂度、并行度、工作划分与同步成本共同决定；Amdahl 定律、数据依赖与负载均衡解释了为什么“加机器”不一定变快。
- `numerical-computing-and-floating-point` · 数值计算、浮点与精度 — 浮点数不是实数：舍入、累积误差、动态范围与非结合律影响训练收敛与推理结果；理解 fp32、tf32、bf16、fp16、fp8 与 fp4 的表示差异是低精度系统的前提。

**模型与计算**

- `transformer-attention-and-compute` · Transformer、注意力与计算量 — Transformer 的 FLOPs 主要来自线性层与注意力；序列长度、隐藏维度、层数与批次共同决定训练与推理的计算账，也是并行切分的对象。
- `moe-and-efficient-architectures` · MoE 与高效架构 — MoE 用稀疏激活换取更大参数量，GQA/MLA、滑动窗口与线性注意力则压缩 KV 与计算；这些架构选择直接改变显存、通信与推理调度。
- `pytorch-execution-and-training-basics` · PyTorch 执行与训练基础 — PyTorch 的动态图、autograd、显存分配器与训练循环决定了系统实际执行什么；理解它才能把模型代码、框架配置与底层性能对应起来。

### 第 3 篇 · 核心理论 · 硬件、性能模型与内核

**加速器、内存与数据供给**

- `gpu-architecture-and-execution-model` · GPU 架构与执行模型 — GPU 用大量常驻线程与 SM 内的 warp 调度隐藏访存延迟，Tensor Core 提供低精度矩阵吞吐；理解线程、块、warp、寄存器与占用率，才能解释内核行为。
- `memory-hierarchy-and-vram-accounting` · 内存层次与显存账本 — 显存由参数、梯度、优化器状态、激活、临时缓冲与通信缓冲组成；HBM 容量与带宽、SRAM 复用与显存碎片共同决定可训练规模与速度。
- `precision-formats-and-numerical-correctness` · 低精度格式与数值正确性 — FP8、FP4 与块缩放把吞吐和显存优势兑现给大规模训练，但动态范围、舍入误差与累积偏差会改变收敛与最坏输入行为；低精度必须与数值验证一起设计。
- `accelerator-landscape-and-programmability` · 加速器版图与可编程性 — GPU、TPU、自研 ASIC 与各类加速器在峰值、互联、内存与编程模型上差异巨大；可移植性、编译器成熟度与生态决定一套系统能否跨硬件复用。
- `storage-hierarchy-and-data-supply` · 存储层次与数据供给 — 训练吞吐不只由 GPU 决定：数据要从对象存储、并行文件系统、本地 NVMe 与页缓存一路供给到 GPU；存储带宽、元数据与数据布局会变成隐性瓶颈。

**互联、网络与性能模型**

- `interconnects-and-cluster-topology` · 节点内互联与集群拓扑 — NVLink/NVSwitch、PCIe、InfiniBand 与 RoCE 构成多层通信域；拓扑决定哪些通信便宜、哪些昂贵，也决定并行切分与调度放置的边界。
- `datacenter-networks-and-collective-communication` · 集群网络与集合通信基础 — AllReduce、AllGather、ReduceScatter 与 All-to-All 的通信量由消息大小与拓扑决定；Ring、Tree 与分层算法在不同规模下各有最优区间。
- `roofline-and-bottleneck-modeling` · Roofline 与瓶颈建模 — Roofline 把算子性能写成算术强度与硬件拐点的函数，帮助区分计算受限、带宽受限与延迟受限；它是优化排序与解释 MFU 的通用框架。
- `profiling-benchmarking-and-energy` · 性能剖析、基准与能耗 — profiler 只能告诉你时间花在哪里，不能自动告诉你为什么；可复现 benchmark、关键路径分析与功率/能耗计量才能把观测变成结论。

**内核与编译**

- `cuda-and-triton-kernel-foundations` · CUDA/Triton 内核基础 — GPU 内核的性能由访存合并、分块、共享内存复用、寄存器压力与占用率共同决定；Triton 用块级抽象降低了编写高性能内核的门槛，但不会替你消除这些约束。
- `attention-moe-and-fused-kernels` · 注意力、MoE 与融合内核 — FlashAttention 用 IO 感知的分块避免物化注意力矩阵，融合 MoE 与通信内核把访存和路由开销压到最低；这些内核是长上下文与稀疏模型可行的前提。
- `graph-capture-layouts-and-allocators` · 图捕获、布局与内存分配 — 小算子密集的 decode 与训练步骤受 CPU 启动开销困扰；CUDA Graph、静态布局、内存池与异步分配减少启动与碎片，但会引入动态形状与复用约束。
- `low-precision-kernels-and-verification` · 低精度内核与数值验证 — FP8/FP4 GEMM、块缩放、量化/反量化与混合精度累加是低精度吞吐的来源；工程难点在于缩放布局、溢出保护与逐层数值验证，而不是格式本身。
- `compilers-ir-and-graph-optimization` · 计算图、IR 与编译器 — 训练与推理框架先构建计算图，再经 IR、算子融合、布局转换与代码生成落到硬件；理解 pass 管线与图切分，才能解释 torch.compile 的收益与回退。
- `autotuning-and-automatic-kernel-generation` · 自动调优、内核生成与验证 — 自动调优在分块、流水线与调度空间里搜索配置，Agent 驱动的方法进一步生成内核；但搜索的收益必须用正确性契约和跨硬件可复现性来兜底。

### 第 4 篇 · 关键技术 · 分布式训练系统

**并行策略与显存**

- `data-parallel-zero-and-fsdp` · 数据并行、ZeRO 与 FSDP — 数据并行复制模型、切分批次；ZeRO 与 FSDP 进一步切分优化器状态、梯度与参数，用通信换显存。理解每级分片的显存收益与通信代价是规模化训练的第一课。
- `tensor-pipeline-and-context-parallelism` · 张量、流水线与上下文并行 — 张量并行切分权重并在每层通信，流水线并行按层切分模型并产生气泡，上下文并行切分序列与注意力计算；四维并行的组合决定显存、通信与吞吐。
- `moe-training-and-expert-parallelism` · MoE 训练与专家并行 — MoE 的参数规模由专家数决定，计算由激活专家决定；专家并行带来 All-to-All 通信、负载不均与容量因子问题，是稀疏模型训练的核心系统难题。
- `activation-checkpointing-and-memory-budget` · 激活重计算与显存预算 — 激活值往往比参数更占显存；选择性重计算、卸载、混合精度与分片共同把显存压进预算，但每一次节省都会换来计算或通信开销。
- `long-context-and-multimodal-training` · 长上下文与多模态训练系统 — 序列变长使注意力的计算与激活显存呈平方增长，变分辨率与变模态又带来打包、掩码与负载不均；长上下文训练是并行、重计算与数据组织的联合设计。

**通信、框架与数据**

- `collective-communication-and-overlap` · 集合通信与计算通信重叠 — 集合通信的时间由消息大小、拓扑与算法决定；把通信切桶、选择通信域、用异步集合与计算重叠，是提高训练效率和扩展性的主要手段。
- `training-frameworks-and-composed-parallelism` · 训练框架与组合并行 — Megatron-LM、DeepSpeed、FSDP、JAX 与 TorchTitan 各有抽象与取舍；真实训练是并行策略、优化器、检查点、精度与数据管线的组合，框架选择必须回到系统约束。
- `data-loading-determinism-and-reproducibility` · 数据加载、确定性与可复现 — 数据管线要在正确的时间把正确的样本送到正确的 rank：分片、打乱、打包、预取与检查点游标都要可恢复；否则吞吐与复现会同时出问题。

**效率、成本与诊断**

- `mfu-goodput-and-training-cost` · MFU、Goodput 与训练成本 — MFU 衡量模型 FLOPs 占硬件峰值的比例，goodput 衡量有效训练进展占总时间的比例；两者把 kernel、通信、故障、重启与排队统一到同一张成本账上。
- `scaling-efficiency-and-parallel-selection` · 扩展效率与并行选择 — 增加 GPU 不必然线性加速：通信、重计算、气泡、数据与调度都会稀释扩展效率；选择并行策略是在显存、通信和可实现吞吐之间的约束优化。
- `distributed-training-debugging-and-regression` · 分布式训练排障与回归 — 步时间退化、OOM、loss spike 与 rank 间不一致，往往来自多个层次；有效的排障顺序是先冻结变量、建立基线，再用单变量消融把假设逐一排除。

### 第 5 篇 · 关键技术 · 集群平台、可靠性与可观测

**调度、多租户与容量**

- `job-scheduling-gang-and-topology-placement` · 作业调度、Gang 与拓扑放置 — 大模型训练作业要求所有 worker 同时就绪并尽量落在高带宽拓扑域内；Gang 调度、队列、优先级与拓扑感知放置共同决定排队时间与利用率。
- `multi-tenant-quotas-isolation-and-fairness` · 多租户配额、隔离与公平 — 多租户平台要同时支持配额、优先级、公平与性能隔离；资源碎片、noisy neighbor、缓存与带宽争用会以“性能抖动”的形式出现。
- `capacity-planning-elasticity-and-preemption` · 容量规划、弹性与抢占 — 容量不是 GPU 数，而是满足 SLO 的有效产能；排队、故障、碎片、功率与预留共同决定容量，弹性伸缩与抢占需要在收益和作业损失之间权衡。

**故障、恢复与可观测**

- `failure-taxonomy-slow-gpus-and-silent-errors` · 故障分类、慢卡与静默错误 — 万卡训练的故障是常态：GPU、NVLink、IB、主机、存储与软件各有特征，慢卡与静默数据损坏比硬故障更隐蔽；识别信号与误报同样重要。
- `distributed-checkpointing-and-recovery` · 分布式检查点与恢复 — 检查点是训练可靠性的最后防线：并行写、版本一致性、保存优化器/RNG/数据游标与并行布局，以及检查点间隔的最优化，都直接影响 goodput。
- `checkpointless-elastic-reconfiguration-and-fast-restart` · Checkpointless、弹性重配与快速重启 — 故障后快速恢复需要少依赖保存点：冗余副本、内存快照、热备、弹性重配与增量恢复可以显著缩短 RTO，但会带来一致性、资源与复杂度成本。
- `observability-attribution-and-auto-remediation` · 可观测性、归因与自动修复 — 从“有监控”到“能归因”需要跨层信号：GPU 指标、XID/ECC、NCCL、步时间、每 rank 吞吐、日志与 trace 要能对齐到同一时间线和结论。

**集群生命周期与运营**

- `node-onboarding-burn-in-and-acceptance` · 节点上线、验收与 Burn-in — 新节点从裸机到可调度要经过镜像、驱动、固件、网络、健康检查与 burn-in；不经验收的节点会把配置漂移和早期故障带进生产集群。
- `change-management-fault-injection-and-postmortems` · 变更管理、演练与故障复盘 — 平台的大部分事故来自变更：内核、驱动、调度器与网络配置都可能引入回归；灰度、回滚、故障演练与无责复盘把事故变成可复用知识。
- `cluster-network-operations-and-fabric-debugging` · 集群网络运维与 Fabric 排障 — 集合通信的退化经常源自单个 link、拥塞、ECN/PFC 配置或拓扑错配；理解 fabric 的队列、路由与重传机制，才能把“训练变慢”定位到具体端口。

### 第 6 篇 · 关键技术 · 推理系统与服务容量

**引擎、KV Cache 与调度**

- `kv-cache-paged-attention-and-prefix-reuse` · KV Cache、分页注意与前缀复用 — 自回归 decode 需要缓存每层的历史 K/V；PagedAttention 用页表消除碎片，前缀缓存复用公共提示。KV 的容量、布局与生命周期决定并发上限。
- `kv-cache-lifecycle-compression-and-tiering` · KV Cache 生命周期、压缩与分层 — KV 不是静态显存：请求结束、会话超时、抢占与驱逐都要求明确的生命周期策略；量化、压缩、分层存储与卸载把容量和带宽之间的取舍摆上台面。
- `continuous-batching-and-inference-scheduling` · 连续批处理与推理调度 — 请求在不同时间到达、长度各异；连续批处理在每个 decode step 动态加入与移除请求，显著提高吞吐，但会增加调度开销并可能恶化尾延迟。
- `inference-engine-runtime-and-hardware-adaptation` · 推理引擎 Runtime 与硬件适配 — 推理引擎把模型图、调度、KV 管理、内核与通信编排成 runtime；图捕获、内存池、多硬件后端与在线更新决定真实吞吐与可运维性。

**优化与分布式服务**

- `quantization-and-low-precision-serving` · 量化与低精度服务 — 量化减少权重与 KV 的显存和带宽，但精度损失、反量化开销与内核支持决定它是否真的更快；PTQ、AWQ/GPTQ、FP8 KV 与混合精度需要按层验证。
- `speculative-decoding-and-parallel-decoding` · 投机解码与并行解码 — 投机解码用廉价草稿模型提出多个 token 再由目标模型验证，在保持分布一致的前提下减少串行步数；接受率、草稿成本与验证开销决定真实加速比。
- `distributed-inference-pd-disaggregation-and-moe` · 分布式推理、PD 分离与 MoE 服务 — 当单卡放不下模型或 prefill/decode 资源冲突时，需要张量并行、PD 分离、KV 传输与专家并行；分离能解耦资源配比，但引入网络、缓存与调度复杂度。
- `reasoning-and-test-time-scaling-serving` · 推理负载与 Test-Time Scaling 服务 — 思维链、采样、搜索与验证器把推理从单次前向变成多步计算；服务系统要面对长输出、并发下降、KV 增长与成本上升，需要预算、并行与调度协同。
- `multimodal-and-diffusion-serving` · 多模态与扩散推理服务 — 多模态模型有编码器、变长视觉 token 与多阶段流水线；扩散模型有迭代去噪与不同并行形态。它们的服务编排、显存与批处理方式不同于纯文本 LLM。

**SLO、路由与平台治理**

- `ttft-tpot-slos-and-capacity-planning` · TTFT、TPOT 与容量规划 — 推理 SLO 由首 token 延迟、每 token 延迟、吞吐与可用性共同定义；用排队模型、批处理曲线与 KV 容量把 SLO 反推成副本数、GPU 数与余量。
- `routing-multi-tenancy-and-release-reliability` · 路由、多租户与发布可靠性 — 服务网关把请求路由到模型、LoRA 适配器与副本；租户配额、缓存局部性、熔断、降级与灰度发布决定尾延迟与可用性，而不只是负载均衡。
- `inference-gateway-and-model-routing` · 推理网关与模型路由 — 生产入口不仅是反向代理：它承担鉴权、计量、限流、模型选择、流式转发与多供应商回退；网关的设计决定成本、体验与故障隔离边界。
- `serving-reliability-fault-tolerance-and-cold-start` · 服务可靠性、容错与冷启动 — 推理服务必须处理副本故障、模型加载慢、缓存冷启动与流量突增；健康检查、预热、模型镜像与降级路径决定恢复时间与尾延迟稳定性。

### 第 7 篇 · 高级进阶 · RL 后训练基础设施与平台工程

**RL 与后训练基础设施**

- `rl-infrastructure-rollout-and-training-orchestration` · RL Rollout 与训练编排 — RL 训练是“生成样本—评分—更新策略”的循环：rollout 引擎的吞吐与长尾、样本调度、奖励/验证器延迟与训练步的同步，决定系统是否跟得上。
- `weight-synchronization-and-training-inference-consistency` · 权重同步与训推一致性 — RL 中训练引擎更新权重后，rollout 引擎必须拿到同一版本；重分片、广播、量化与内核差异会让“同权重”产生不同 logprob，进而污染学习信号。
- `asynchronous-rl-and-policy-lag` · 异步 RL 与策略滞后 — 异步 RL 让 rollout 与训练并行以提高吞吐，但样本来自旧策略形成策略滞后；需要控制滞后窗口、重要性采样与 stale 样本比例，否则吞吐上升而训练不稳。
- `agentic-rl-and-environment-execution` · Agentic RL 与环境执行 — Agentic RL 把工具调用、沙箱、多轮环境与奖励验证纳入训练循环；环境执行的隔离、延迟、可复现与故障处理成为训练系统的新瓶颈。
- `rl-platform-observability-and-reproducibility` · RL 平台可观测性与复现 — RL 的非确定性来自采样、环境、异步与数值；平台必须记录策略版本、样本来源、奖励分布与关键中间量，才能复现一次“为什么变差”。

**平台、多云与成本**

- `platform-apis-self-service-and-developer-experience` · 平台 API、自助与开发者体验 — 训练平台的价值取决于研究者多快能从想法到可复现实验：作业提交、排队反馈、镜像环境、日志与产物接口决定了平台的采用率与隐性成本。
- `multi-cluster-multicloud-and-portability` · 多集群、多云与可移植性 — 容量受限、价格差异与供应风险推动多集群/多云；但网络、存储、硬件与调度差异会削弱可移植性，需要抽象层与一致性验证。
- `cost-attribution-tco-and-budget-governance` · 成本归因、TCO 与预算治理 — GPU 小时不是成本的全部：利用率、排队、故障、存储、网络、能源与人力共同构成 TCO；只有把成本归因到团队、作业与 token，预算治理才可执行。
- `power-energy-and-capacity-economics` · 功率、能耗与容量经济 — 功率上限、散热与电价正在成为算力扩张的硬约束；性能优化必须同时看每 token 能耗、功率封顶与单位有效算力的总成本。

**隔离、权限与供应链**

- `multi-tenant-isolation-confidential-computing-and-weight-protection` · 多租户隔离、机密计算与权重保护 — GPU 共享、显存残留、KV 缓存与模型权重都是攻击面；多租户隔离、机密计算、访问审计与权重加密要让“隔离”成为可验证属性。
- `permissions-supply-chain-and-audit` · 权限、供应链与审计 — AI Infra 的权限从集群凭证延伸到镜像、驱动、内核、模型与数据集；最小权限、制品签名、依赖溯源与不可抵赖审计决定平台的安全上限。

### 第 8 篇 · 高级进阶 · 技术判断、实验与专家实践

**实验、基准与协同判断**

- `performance-hypotheses-and-causal-inference` · 性能假设与因果判断 — “优化后快了 20%”只是相关性；性能结论需要明确的对照、单变量改动、环境冻结与失败样本，才能把收益归因到方法而不是噪声。
- `benchmarks-regression-gates-and-reproducibility` · Benchmark、回归门禁与可复现 — 一个可信的 benchmark 要能代表真实负载、稳定复现并捕捉回归；它既是优化目标，也是防止“今天快、明天慢”的发布门禁。
- `architecture-system-co-design-and-scaling-judgment` · 架构—系统协同与扩展判断 — 模型架构决定通信、显存与内核形态，系统约束又反过来塑造架构；理解两者的协同，才能判断一个新架构能否在目标集群上高效落地。

**技术判断与风险**

- `hardware-generation-and-roadmap-evaluation` · 硬件代际与技术路线评估 — 新硬件的峰值提升未必转化为端到端收益：内存、互联、精度、软件栈与供给决定真实性能；代际评估要区分标称指标、微基准与真实负载。
- `reliability-risk-release-and-degradation-decisions` · 可靠性风险、发布与降级判断 — 高可用不是“不出错”，而是明确错误预算、故障域与降级路径；变更前要回答最坏情况是什么、如何发现、如何回滚以及谁有权停。
- `incident-response-and-blameless-postmortems` · 事故响应与无责复盘 — 事故中的每分钟都在做信息收集与决策；清晰的指挥、时间线、通信模板与无责复盘能把一次故障变成平台能力，而不是一次追责。

**协作、写作与平台决策**

- `cross-team-collaboration-and-knowledge-transfer` · 跨团队协作与知识迁移 — AI Infra 的价值通过算法、数据、产品与业务团队兑现；接口、SLA、评审、文档与轮岗决定知识是否能沉淀为团队能力。
- `technical-writing-runbooks-and-design-reviews` · 技术写作、Runbook 与设计评审 — 一份好的设计文档让读者在 10 分钟内理解问题、约束、方案与代价；runbook 让凌晨值班的人能在压力下做出正确动作。
- `build-vs-buy-and-platform-boundaries` · 自研、采购与平台边界 — 哪些能力应该自研、哪些用开源或云服务？答案取决于差异化、控制点、团队能力与 TCO；错误的自研会拖慢主线，错误的采购会锁死路线。

### 第 9 篇 · 研究前沿 · 正在变化的问题

**前沿专题**

- `frontier-map` · 前沿地图：十个正在变化的问题 — AI Infra 的前沿不是孤立的新技术，而是可靠性、低精度、KV 中心化、RL Infra、MoE、长上下文、可观测性、自动内核、能源与异构云十股力量的交汇。
- `frontier-checkpointless-and-auto-recovery` · 超大规模可靠性：checkpointless、快速恢复与自动网络修复 — 万卡以上训练的故障间隔以小时计；checkpointless、内存快照、冗余副本、弹性重配与自动故障隔离把恢复从分钟级压到秒级，但一致性与成本仍是开放问题。
- `frontier-low-precision-fp8-fp4` · FP8/FP4 低精度：速度、误差与系统协同 — FP8 已成为主流训练与推理选项，FP4 进入试点；块缩放、微缩放格式、混合精度与内核支持共同决定能否在可接受误差内兑现吞吐。
- `frontier-kv-centric-and-pd-disaggregation` · KV 中心化与 PD 分离：缓存成为一等资源 — 长上下文、多轮对话与 Agent 让 KV 容量成为核心瓶颈；前缀缓存、KV 池化、分层存储、PD 分离与缓存感知路由把“KV 放哪”变成调度问题。
- `frontier-rl-infra-training-inference-consistency` · RL 后训练基础设施：训推协同、异步与数值一致 — RL Infra 把 rollout、训练、奖励与环境编排成持续生产系统；异步提高吞吐却引入策略滞后，训推数值差异又会影响学习信号，一致性与效率需要共同设计。
- `frontier-moe-and-wide-ep` · MoE 与 Wide EP：专家并行、All-to-All 与服务 — MoE 用稀疏激活扩大参数，却把通信、负载均衡与显存推成瓶颈；宽专家并行、通信内核与推理 EP 让 MoE 在训练和服务两端都成为独立的系统问题。
- `frontier-long-context-and-million-token` · 长上下文与百万 token：注意力、并行与显存墙 — 上下文从 128K 走向百万 token，注意力 FLOPs、KV 显存与调度都会被放大；Ring/序列并行、稀疏/线性注意力、分层 KV 与缓存管理是当前主要路线。
- `frontier-observability-and-auto-remediation` · 可观测性与自动恢复：从看板到可执行归因 — GPU fleet 的可观测性正从指标告警走向跨层归因与自动处置：把 XID、ECC、NCCL、步时间与拓扑对齐，才能自动隔离慢卡与网络退化。
- `frontier-automatic-kernels-and-agent-optimization` · 自动内核生成与 Agent 驱动优化：搜索、验证与责任边界 — 编译器自动调优与 Agent 生成内核开始进入生产候选；它们能探索巨大搜索空间，但正确性、可移植性与可解释性必须由验证契约兜底。
- `frontier-energy-economics-and-heterogeneous-cloud` · 能源、算力经济与异构多云：约束下的运营 — 功率上限、电价、散热与硬件供给正在重塑容量规划；异构加速器与多云让可移植性成为一等能力，成本、隔离与合规进入技术路线本身。

### 第 10 篇 · 面试与综合挑战

**面试体系**

- `interview-map` · 面试地图：六类问题与六维评分 — AI Infra 面试用基础、原理、推导、场景、系统设计与追问六类问题，考察估算、机制、归因、取舍与可验证性；回答要带假设、数量级与边界。
- `interview-foundations-and-derivations` · 基础与推导：从 Roofline 到检查点间隔 — 基础题考概念边界，推导题考能否把系统写成公式：显存、FLOPs、通信、KV、排队、检查点与投机解码的估算，是 AI Infra 的通用语言。
- `interview-principles-and-scenarios` · 原理与场景：从机制到故障归因 — 原理题追问“为什么”，场景题追问“如何定位”；连续批处理、PagedAttention、PD 分离、量化、投机解码与 RL 一致性，都要能从机制推到故障树。
- `interview-system-design-and-followups` · 系统设计与追问：平台、服务与基准 — 系统设计题考的是约束、组件、容量与失败模式，追问考的是边界：训练平台、推理平台、PD 集群、RL 平台、跨云容量与基准发布体系都要能画图、算账、讲取舍。

**综合挑战与成长**

- `capstone-challenges` · 六个综合挑战：从 MFU 到 TCO 的闭环 — 六个挑战覆盖 MFU 退化、训练可靠性、推理 SLO、长上下文 KV、RL 不稳定与新集群上线；每个挑战都要求基线、假设、实验、判决规则与回滚。
- `career-growth-and-portfolio` · 职业成长、能力阶梯与作品集 — AI Infra 的成长从单点优化走向平台与路线判断：L1 到 L4 的差别不是知识量，而是能否定义问题、量化结果、承担风险并让团队复用。
- `ai-infra-writing-and-communication` · 技术写作、评审与跨团队沟通 — 一份可信的 AI Infra 文档要让读者快速看到问题、证据、代价与下一步；写作、评审与事故沟通是把系统能力变成组织能力的方式。

## 4. 贯穿案例、术语与一致性约定

- **Helios Lab**：Atlas（调度/容量）、Forge（训练平台）、Gate（推理网关/服务）、Loop（RL 编排）、Pulse（可观测）、Crucible（benchmark/回归门禁）、Foundry（内核库）。
- **模型线**：Helion-8B → Helion-70B → Helion-MoE（示意 235B 总参 / 22B 激活）；**集群线**：Helios-1（1,024 GPU）→ Helios-2（8,192 GPU）。
- **符号**：$N, D, L, h, s, d, P_{\text{peak}}, BW, I, M, T_{\text{step}}, \eta, \lambda, \mu, \rho, R$；口径与公式见 `guide-brief.md`。
- **闭环**：AI1–AI6 六步；**面试六类** F/P/D/S/SD/FU；**六挑战** C1–C6 对应 `/careers/ai-infra-engineer/` 的 PB1–PB6。
- **证据分层**：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 工作明确标注；所有外部链接来自 `sources.json` 已核验清单。

## 5. 覆盖与验收

- `node scripts/guide-report.mjs --role ai-infra-engineer --strict --write`：55/55 能力、52/52 职业主题、36/36 面试题、10/10 前沿；issues 0、warnings 0。
- `GUIDE_ROLE=ai-infra-engineer node scripts/guide-page-lint.mjs --all`：101/101 页通过。
- `npm run guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser` 全部通过。
- 四视角审校：初学者、资深工程师、领域专家、技术编辑；结果记录在 `guide-final-report.md`。

## 6. 执行批次（持久化见 guide-progress.md）

| 批次 | 篇 | 页数 |
| --- | --- | ---: |
| A | 第 1 篇 入门 | 5 |
| B | 第 2 篇 基础 | 10 |
| C | 第 3 篇 硬件与内核 | 15 |
| D | 第 4 篇 分布式训练 | 11 |
| E | 第 5 篇 集群平台 | 10 |
| F | 第 6 篇 推理服务 | 13 |
| G | 第 7 篇 RL 与平台 | 11 |
| H | 第 8 篇 技术判断 | 9 |
| I | 第 9 篇 研究前沿 | 10 |
| J | 第 10 篇 面试与挑战 | 7 |
