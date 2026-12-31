# AI Infra 工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-31
- 规模：10 篇 / 26 章 / 101 页；正文 198,501 个汉字（约 820 分钟）
- 平均每页：1965 个汉字
- 能力覆盖：55/55（按页面 atoms 与能力主题映射）
- 职业主题覆盖：52/52（52 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是 AI Infra 工程师 | `what-is-ai-infra-engineer` | 2224 | 4 | 0 | 0 | 2 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | AI Infra 工程师的一天 | `a-day-in-ai-infra` | 2028 | 4 | 0 | 0 | 2 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从 GPU 内核到万卡平台：技术演进主线 | `ai-infra-history` | 2184 | 6 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：把系统问题写成时间、显存与可靠性账本 | `ai-infra-first-principles` | 1851 | 4 | 0 | 0 | 1 | 4 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 如何阅读这本书：课程地图与实践路径 | `how-to-read-this-book` | 2019 | 4 | 0 | 0 | 3 | 0 |
| 6 | 基础 · 必要的系统语言 | 算力、排队与测量 | 算力、带宽与算术强度：系统估算的第一语言 | `compute-bytes-and-arithmetic-intensity` | 1536 | 3 | 0 | 0 | 2 | 7 |
| 7 | 基础 · 必要的系统语言 | 算力、排队与测量 | 排队论、Little 定律与尾延迟 | `queueing-littles-law-and-tail-latency` | 1655 | 3 | 1 | 1 | 1 | 6 |
| 8 | 基础 · 必要的系统语言 | 算力、排队与测量 | 测量、统计与性能实验推断 | `measurement-statistics-and-benchmark-inference` | 1994 | 3 | 0 | 2 | 1 | 1 |
| 9 | 基础 · 必要的系统语言 | 计算机系统基础 | 操作系统、进程与内存 | `operating-systems-processes-and-memory` | 1974 | 2 | 0 | 2 | 2 | 2 |
| 10 | 基础 · 必要的系统语言 | 计算机系统基础 | 网络、RDMA 与分布式基础 | `networks-rdma-and-distributed-basics` | 2098 | 3 | 0 | 0 | 2 | 2 |
| 11 | 基础 · 必要的系统语言 | 计算机系统基础 | 算法、复杂度与并行思维 | `algorithms-complexity-and-parallel-thinking` | 2022 | 3 | 0 | 0 | 2 | 3 |
| 12 | 基础 · 必要的系统语言 | 计算机系统基础 | 数值计算、浮点与精度 | `numerical-computing-and-floating-point` | 2025 | 3 | 0 | 0 | 2 | 3 |
| 13 | 基础 · 必要的系统语言 | 模型与计算 | Transformer、注意力与计算量 | `transformer-attention-and-compute` | 1931 | 3 | 0 | 0 | 2 | 4 |
| 14 | 基础 · 必要的系统语言 | 模型与计算 | MoE 与高效架构 | `moe-and-efficient-architectures` | 2097 | 3 | 0 | 0 | 2 | 4 |
| 15 | 基础 · 必要的系统语言 | 模型与计算 | PyTorch 执行与训练基础 | `pytorch-execution-and-training-basics` | 2081 | 3 | 0 | 4 | 2 | 2 |
| 16 | 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给 | GPU 架构与执行模型 | `gpu-architecture-and-execution-model` | 1827 | 2 | 1 | 3 | 1 | 2 |
| 17 | 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给 | 内存层次与显存账本 | `memory-hierarchy-and-vram-accounting` | 1693 | 2 | 0 | 0 | 2 | 4 |
| 18 | 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给 | 低精度格式与数值正确性 | `precision-formats-and-numerical-correctness` | 2099 | 2 | 0 | 0 | 2 | 2 |
| 19 | 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给 | 加速器版图与可编程性 | `accelerator-landscape-and-programmability` | 2095 | 2 | 0 | 0 | 3 | 1 |
| 20 | 核心理论 · 硬件、性能模型与内核 | 加速器、内存与数据供给 | 存储层次与数据供给 | `storage-hierarchy-and-data-supply` | 2076 | 2 | 1 | 3 | 2 | 1 |
| 21 | 核心理论 · 硬件、性能模型与内核 | 互联、网络与性能模型 | 节点内互联与集群拓扑 | `interconnects-and-cluster-topology` | 1824 | 2 | 1 | 1 | 2 | 0 |
| 22 | 核心理论 · 硬件、性能模型与内核 | 互联、网络与性能模型 | 集群网络与集合通信基础 | `datacenter-networks-and-collective-communication` | 1863 | 2 | 0 | 2 | 2 | 2 |
| 23 | 核心理论 · 硬件、性能模型与内核 | 互联、网络与性能模型 | Roofline 与瓶颈建模 | `roofline-and-bottleneck-modeling` | 1683 | 2 | 0 | 0 | 2 | 2 |
| 24 | 核心理论 · 硬件、性能模型与内核 | 互联、网络与性能模型 | 性能剖析、基准与能耗 | `profiling-benchmarking-and-energy` | 1821 | 2 | 0 | 4 | 2 | 1 |
| 25 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | CUDA/Triton 内核基础 | `cuda-and-triton-kernel-foundations` | 1768 | 2 | 0 | 4 | 2 | 1 |
| 26 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | 注意力、MoE 与融合内核 | `attention-moe-and-fused-kernels` | 1646 | 3 | 0 | 0 | 0 | 3 |
| 27 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | 图捕获、布局与内存分配 | `graph-capture-layouts-and-allocators` | 1907 | 2 | 0 | 2 | 1 | 2 |
| 28 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | 低精度内核与数值验证 | `low-precision-kernels-and-verification` | 1855 | 2 | 0 | 0 | 1 | 1 |
| 29 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | 计算图、IR 与编译器 | `compilers-ir-and-graph-optimization` | 1782 | 2 | 0 | 2 | 1 | 1 |
| 30 | 核心理论 · 硬件、性能模型与内核 | 内核与编译 | 自动调优、内核生成与验证 | `autotuning-and-automatic-kernel-generation` | 2055 | 3 | 0 | 0 | 2 | 1 |
| 31 | 关键技术 · 分布式训练系统 | 并行策略与显存 | 数据并行、ZeRO 与 FSDP | `data-parallel-zero-and-fsdp` | 1610 | 3 | 0 | 0 | 2 | 1 |
| 32 | 关键技术 · 分布式训练系统 | 并行策略与显存 | 张量、流水线与上下文并行 | `tensor-pipeline-and-context-parallelism` | 1763 | 3 | 0 | 0 | 1 | 2 |
| 33 | 关键技术 · 分布式训练系统 | 并行策略与显存 | MoE 训练与专家并行 | `moe-training-and-expert-parallelism` | 1583 | 3 | 0 | 0 | 1 | 2 |
| 34 | 关键技术 · 分布式训练系统 | 并行策略与显存 | 激活重计算与显存预算 | `activation-checkpointing-and-memory-budget` | 1637 | 2 | 0 | 0 | 1 | 4 |
| 35 | 关键技术 · 分布式训练系统 | 并行策略与显存 | 长上下文与多模态训练系统 | `long-context-and-multimodal-training` | 1801 | 3 | 0 | 0 | 2 | 2 |
| 36 | 关键技术 · 分布式训练系统 | 通信、框架与数据 | 集合通信与计算通信重叠 | `collective-communication-and-overlap` | 2089 | 2 | 0 | 2 | 1 | 2 |
| 37 | 关键技术 · 分布式训练系统 | 通信、框架与数据 | 训练框架与组合并行 | `training-frameworks-and-composed-parallelism` | 1994 | 3 | 0 | 2 | 2 | 1 |
| 38 | 关键技术 · 分布式训练系统 | 通信、框架与数据 | 数据加载、确定性与可复现 | `data-loading-determinism-and-reproducibility` | 2099 | 3 | 0 | 2 | 0 | 2 |
| 39 | 关键技术 · 分布式训练系统 | 效率、成本与诊断 | MFU、Goodput 与训练成本 | `mfu-goodput-and-training-cost` | 1859 | 3 | 0 | 0 | 1 | 5 |
| 40 | 关键技术 · 分布式训练系统 | 效率、成本与诊断 | 扩展效率与并行选择 | `scaling-efficiency-and-parallel-selection` | 1895 | 3 | 0 | 0 | 2 | 1 |
| 41 | 关键技术 · 分布式训练系统 | 效率、成本与诊断 | 分布式训练排障与回归 | `distributed-training-debugging-and-regression` | 2099 | 3 | 0 | 2 | 3 | 0 |
| 42 | 关键技术 · 集群平台、可靠性与可观测 | 调度、多租户与容量 | 作业调度、Gang 与拓扑放置 | `job-scheduling-gang-and-topology-placement` | 1937 | 3 | 0 | 0 | 2 | 1 |
| 43 | 关键技术 · 集群平台、可靠性与可观测 | 调度、多租户与容量 | 多租户配额、隔离与公平 | `multi-tenant-quotas-isolation-and-fairness` | 1902 | 3 | 0 | 0 | 1 | 2 |
| 44 | 关键技术 · 集群平台、可靠性与可观测 | 调度、多租户与容量 | 容量规划、弹性与抢占 | `capacity-planning-elasticity-and-preemption` | 2064 | 3 | 0 | 0 | 1 | 4 |
| 45 | 关键技术 · 集群平台、可靠性与可观测 | 故障、恢复与可观测 | 故障分类、慢卡与静默错误 | `failure-taxonomy-slow-gpus-and-silent-errors` | 2096 | 3 | 0 | 0 | 1 | 1 |
| 46 | 关键技术 · 集群平台、可靠性与可观测 | 故障、恢复与可观测 | 分布式检查点与恢复 | `distributed-checkpointing-and-recovery` | 2033 | 3 | 1 | 1 | 1 | 2 |
| 47 | 关键技术 · 集群平台、可靠性与可观测 | 故障、恢复与可观测 | Checkpointless、弹性重配与快速重启 | `checkpointless-elastic-reconfiguration-and-fast-restart` | 1839 | 3 | 0 | 0 | 2 | 1 |
| 48 | 关键技术 · 集群平台、可靠性与可观测 | 故障、恢复与可观测 | 可观测性、归因与自动修复 | `observability-attribution-and-auto-remediation` | 2099 | 3 | 0 | 2 | 2 | 0 |
| 49 | 关键技术 · 集群平台、可靠性与可观测 | 集群生命周期与运营 | 节点上线、验收与 Burn-in | `node-onboarding-burn-in-and-acceptance` | 2058 | 3 | 0 | 2 | 1 | 1 |
| 50 | 关键技术 · 集群平台、可靠性与可观测 | 集群生命周期与运营 | 变更管理、演练与故障复盘 | `change-management-fault-injection-and-postmortems` | 2076 | 3 | 0 | 0 | 3 | 1 |
| 51 | 关键技术 · 集群平台、可靠性与可观测 | 集群生命周期与运营 | 集群网络运维与 Fabric 排障 | `cluster-network-operations-and-fabric-debugging` | 2096 | 3 | 0 | 0 | 2 | 2 |
| 52 | 关键技术 · 推理系统与服务容量 | 引擎、KV Cache 与调度 | KV Cache、分页注意与前缀复用 | `kv-cache-paged-attention-and-prefix-reuse` | 1983 | 3 | 0 | 2 | 1 | 1 |
| 53 | 关键技术 · 推理系统与服务容量 | 引擎、KV Cache 与调度 | KV Cache 生命周期、压缩与分层 | `kv-cache-lifecycle-compression-and-tiering` | 2069 | 3 | 1 | 1 | 1 | 0 |
| 54 | 关键技术 · 推理系统与服务容量 | 引擎、KV Cache 与调度 | 连续批处理与推理调度 | `continuous-batching-and-inference-scheduling` | 1848 | 3 | 0 | 0 | 2 | 1 |
| 55 | 关键技术 · 推理系统与服务容量 | 引擎、KV Cache 与调度 | 推理引擎 Runtime 与硬件适配 | `inference-engine-runtime-and-hardware-adaptation` | 2099 | 3 | 0 | 0 | 2 | 0 |
| 56 | 关键技术 · 推理系统与服务容量 | 优化与分布式服务 | 量化与低精度服务 | `quantization-and-low-precision-serving` | 2100 | 3 | 0 | 0 | 2 | 1 |
| 57 | 关键技术 · 推理系统与服务容量 | 优化与分布式服务 | 投机解码与并行解码 | `speculative-decoding-and-parallel-decoding` | 1649 | 3 | 0 | 0 | 2 | 2 |
| 58 | 关键技术 · 推理系统与服务容量 | 优化与分布式服务 | 分布式推理、PD 分离与 MoE 服务 | `distributed-inference-pd-disaggregation-and-moe` | 1759 | 3 | 0 | 0 | 1 | 3 |
| 59 | 关键技术 · 推理系统与服务容量 | 优化与分布式服务 | 推理负载与 Test-Time Scaling 服务 | `reasoning-and-test-time-scaling-serving` | 1694 | 3 | 0 | 0 | 2 | 1 |
| 60 | 关键技术 · 推理系统与服务容量 | 优化与分布式服务 | 多模态与扩散推理服务 | `multimodal-and-diffusion-serving` | 1613 | 3 | 0 | 0 | 2 | 2 |
| 61 | 关键技术 · 推理系统与服务容量 | SLO、路由与平台治理 | TTFT、TPOT 与容量规划 | `ttft-tpot-slos-and-capacity-planning` | 1605 | 3 | 0 | 0 | 1 | 4 |
| 62 | 关键技术 · 推理系统与服务容量 | SLO、路由与平台治理 | 路由、多租户与发布可靠性 | `routing-multi-tenancy-and-release-reliability` | 2099 | 3 | 0 | 0 | 1 | 1 |
| 63 | 关键技术 · 推理系统与服务容量 | SLO、路由与平台治理 | 推理网关与模型路由 | `inference-gateway-and-model-routing` | 2094 | 3 | 1 | 1 | 1 | 3 |
| 64 | 关键技术 · 推理系统与服务容量 | SLO、路由与平台治理 | 服务可靠性、容错与冷启动 | `serving-reliability-fault-tolerance-and-cold-start` | 2052 | 3 | 0 | 0 | 2 | 3 |
| 65 | 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施 | RL Rollout 与训练编排 | `rl-infrastructure-rollout-and-training-orchestration` | 1908 | 3 | 1 | 1 | 0 | 2 |
| 66 | 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施 | 权重同步与训推一致性 | `weight-synchronization-and-training-inference-consistency` | 2097 | 3 | 0 | 0 | 2 | 1 |
| 67 | 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施 | 异步 RL 与策略滞后 | `asynchronous-rl-and-policy-lag` | 1838 | 3 | 0 | 0 | 2 | 6 |
| 68 | 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施 | Agentic RL 与环境执行 | `agentic-rl-and-environment-execution` | 2048 | 3 | 0 | 2 | 1 | 2 |
| 69 | 高级进阶 · RL 后训练基础设施与平台工程 | RL 与后训练基础设施 | RL 平台可观测性与复现 | `rl-platform-observability-and-reproducibility` | 2100 | 3 | 0 | 0 | 2 | 0 |
| 70 | 高级进阶 · RL 后训练基础设施与平台工程 | 平台、多云与成本 | 平台 API、自助与开发者体验 | `platform-apis-self-service-and-developer-experience` | 2100 | 3 | 0 | 2 | 1 | 0 |
| 71 | 高级进阶 · RL 后训练基础设施与平台工程 | 平台、多云与成本 | 多集群、多云与可移植性 | `multi-cluster-multicloud-and-portability` | 2024 | 3 | 0 | 2 | 1 | 1 |
| 72 | 高级进阶 · RL 后训练基础设施与平台工程 | 平台、多云与成本 | 成本归因、TCO 与预算治理 | `cost-attribution-tco-and-budget-governance` | 2100 | 3 | 0 | 0 | 2 | 3 |
| 73 | 高级进阶 · RL 后训练基础设施与平台工程 | 平台、多云与成本 | 功率、能耗与容量经济 | `power-energy-and-capacity-economics` | 2095 | 3 | 0 | 0 | 1 | 4 |
| 74 | 高级进阶 · RL 后训练基础设施与平台工程 | 隔离、权限与供应链 | 多租户隔离、机密计算与权重保护 | `multi-tenant-isolation-confidential-computing-and-weight-protection` | 2100 | 3 | 1 | 1 | 2 | 0 |
| 75 | 高级进阶 · RL 后训练基础设施与平台工程 | 隔离、权限与供应链 | 权限、供应链与审计 | `permissions-supply-chain-and-audit` | 2100 | 3 | 0 | 2 | 2 | 0 |
| 76 | 高级进阶 · 技术判断、实验与专家实践 | 实验、基准与协同判断 | 性能假设与因果判断 | `performance-hypotheses-and-causal-inference` | 2100 | 3 | 0 | 0 | 2 | 1 |
| 77 | 高级进阶 · 技术判断、实验与专家实践 | 实验、基准与协同判断 | Benchmark、回归门禁与可复现 | `benchmarks-regression-gates-and-reproducibility` | 1924 | 3 | 0 | 2 | 2 | 2 |
| 78 | 高级进阶 · 技术判断、实验与专家实践 | 实验、基准与协同判断 | 架构—系统协同与扩展判断 | `architecture-system-co-design-and-scaling-judgment` | 2049 | 3 | 1 | 1 | 2 | 1 |
| 79 | 高级进阶 · 技术判断、实验与专家实践 | 技术判断与风险 | 硬件代际与技术路线评估 | `hardware-generation-and-roadmap-evaluation` | 1870 | 3 | 0 | 0 | 3 | 1 |
| 80 | 高级进阶 · 技术判断、实验与专家实践 | 技术判断与风险 | 可靠性风险、发布与降级判断 | `reliability-risk-release-and-degradation-decisions` | 2097 | 3 | 0 | 0 | 3 | 2 |
| 81 | 高级进阶 · 技术判断、实验与专家实践 | 技术判断与风险 | 事故响应与无责复盘 | `incident-response-and-blameless-postmortems` | 2094 | 3 | 1 | 1 | 2 | 1 |
| 82 | 高级进阶 · 技术判断、实验与专家实践 | 协作、写作与平台决策 | 跨团队协作与知识迁移 | `cross-team-collaboration-and-knowledge-transfer` | 2032 | 3 | 0 | 0 | 2 | 0 |
| 83 | 高级进阶 · 技术判断、实验与专家实践 | 协作、写作与平台决策 | 技术写作、Runbook 与设计评审 | `technical-writing-runbooks-and-design-reviews` | 2079 | 3 | 0 | 2 | 1 | 0 |
| 84 | 高级进阶 · 技术判断、实验与专家实践 | 协作、写作与平台决策 | 自研、采购与平台边界 | `build-vs-buy-and-platform-boundaries` | 2092 | 3 | 0 | 0 | 3 | 3 |
| 85 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿地图：十个正在变化的问题 | `frontier-map` | 2067 | 5 | 0 | 0 | 2 | 0 |
| 86 | 研究前沿 · 正在变化的问题 | 前沿专题 | 超大规模可靠性：checkpointless、快速恢复与自动网络修复 | `frontier-checkpointless-and-auto-recovery` | 2083 | 4 | 0 | 0 | 2 | 1 |
| 87 | 研究前沿 · 正在变化的问题 | 前沿专题 | FP8/FP4 低精度：速度、误差与系统协同 | `frontier-low-precision-fp8-fp4` | 2049 | 4 | 0 | 0 | 1 | 1 |
| 88 | 研究前沿 · 正在变化的问题 | 前沿专题 | KV 中心化与 PD 分离：缓存成为一等资源 | `frontier-kv-centric-and-pd-disaggregation` | 2098 | 5 | 1 | 1 | 0 | 2 |
| 89 | 研究前沿 · 正在变化的问题 | 前沿专题 | RL 后训练基础设施：训推协同、异步与数值一致 | `frontier-rl-infra-training-inference-consistency` | 2100 | 4 | 0 | 0 | 1 | 1 |
| 90 | 研究前沿 · 正在变化的问题 | 前沿专题 | MoE 与 Wide EP：专家并行、All-to-All 与服务 | `frontier-moe-and-wide-ep` | 2098 | 4 | 0 | 0 | 1 | 3 |
| 91 | 研究前沿 · 正在变化的问题 | 前沿专题 | 长上下文与百万 token：注意力、并行与显存墙 | `frontier-long-context-and-million-token` | 2077 | 4 | 0 | 0 | 2 | 2 |
| 92 | 研究前沿 · 正在变化的问题 | 前沿专题 | 可观测性与自动恢复：从看板到可执行归因 | `frontier-observability-and-auto-remediation` | 2090 | 4 | 0 | 0 | 2 | 1 |
| 93 | 研究前沿 · 正在变化的问题 | 前沿专题 | 自动内核生成与 Agent 驱动优化：搜索、验证与责任边界 | `frontier-automatic-kernels-and-agent-optimization` | 2097 | 4 | 1 | 1 | 2 | 2 |
| 94 | 研究前沿 · 正在变化的问题 | 前沿专题 | 能源、算力经济与异构多云：约束下的运营 | `frontier-energy-economics-and-heterogeneous-cloud` | 2095 | 5 | 0 | 0 | 2 | 2 |
| 95 | 面试与综合挑战 | 面试体系 | 面试地图：六类问题与六维评分 | `interview-map` | 1921 | 4 | 0 | 0 | 2 | 0 |
| 96 | 面试与综合挑战 | 面试体系 | 基础与推导：从 Roofline 到检查点间隔 | `interview-foundations-and-derivations` | 1682 | 8 | 0 | 0 | 2 | 2 |
| 97 | 面试与综合挑战 | 面试体系 | 原理与场景：从机制到故障归因 | `interview-principles-and-scenarios` | 1903 | 10 | 0 | 0 | 2 | 1 |
| 98 | 面试与综合挑战 | 面试体系 | 系统设计与追问：平台、服务与基准 | `interview-system-design-and-followups` | 2097 | 13 | 0 | 2 | 2 | 1 |
| 99 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战：从 MFU 到 TCO 的闭环 | `capstone-challenges` | 1995 | 6 | 0 | 0 | 1 | 1 |
| 100 | 面试与综合挑战 | 综合挑战与成长 | 职业成长、能力阶梯与作品集 | `career-growth-and-portfolio` | 2099 | 5 | 0 | 0 | 2 | 0 |
| 101 | 面试与综合挑战 | 综合挑战与成长 | 技术写作、评审与跨团队沟通 | `ai-infra-writing-and-communication` | 2097 | 4 | 0 | 0 | 3 | 0 |

## 55 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| AIC-C01 | GPU 架构与执行模型 | 硬件、网络与性能建模 | 24 | `what-is-ai-infra-engineer` `ai-infra-history` `how-to-read-this-book` |
| AIC-C02 | 内存层次与显存容量 | 硬件、网络与性能建模 | 19 | `what-is-ai-infra-engineer` `ai-infra-history` `ai-infra-first-principles` |
| AIC-C03 | 低精度格式与数值正确性 | 硬件、网络与性能建模 | 16 | `what-is-ai-infra-engineer` `ai-infra-history` `how-to-read-this-book` |
| AIC-C04 | 节点内互联与拓扑 | 硬件、网络与性能建模 | 19 | `ai-infra-history` `queueing-littles-law-and-tail-latency` `networks-rdma-and-distributed-basics` |
| AIC-C05 | 集群网络与集合通信 | 硬件、网络与性能建模 | 19 | `ai-infra-history` `queueing-littles-law-and-tail-latency` `networks-rdma-and-distributed-basics` |
| AIC-C06 | 存储层次与数据供给 | 硬件、网络与性能建模 | 9 | `operating-systems-processes-and-memory` `storage-hierarchy-and-data-supply` `data-loading-determinism-and-reproducibility` |
| AIC-C07 | Roofline 与瓶颈建模 | 硬件、网络与性能建模 | 41 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C08 | 性能剖析、基准与能耗 | 硬件、网络与性能建模 | 29 | `a-day-in-ai-infra` `ai-infra-first-principles` `compute-bytes-and-arithmetic-intensity` |
| AIC-C09 | CUDA/Triton 内核基础 | 算子、编译与内核 | 19 | `what-is-ai-infra-engineer` `ai-infra-history` `how-to-read-this-book` |
| AIC-C10 | Attention、MoE 与融合内核 | 算子、编译与内核 | 12 | `algorithms-complexity-and-parallel-thinking` `transformer-attention-and-compute` `moe-and-efficient-architectures` |
| AIC-C11 | 图捕获、布局与内存分配 | 算子、编译与内核 | 20 | `queueing-littles-law-and-tail-latency` `algorithms-complexity-and-parallel-thinking` `gpu-architecture-and-execution-model` |
| AIC-C12 | 计算图、IR 与编译器 | 算子、编译与内核 | 7 | `pytorch-execution-and-training-basics` `accelerator-landscape-and-programmability` `cuda-and-triton-kernel-foundations` |
| AIC-C13 | 自动调优、内核生成与验证 | 算子、编译与内核 | 12 | `algorithms-complexity-and-parallel-thinking` `gpu-architecture-and-execution-model` `accelerator-landscape-and-programmability` |
| AIC-C14 | 数据并行与 FSDP/ZeRO | 分布式训练系统 | 18 | `ai-infra-history` `ai-infra-first-principles` `how-to-read-this-book` |
| AIC-C15 | 张量、流水线与序列并行 | 分布式训练系统 | 19 | `ai-infra-history` `how-to-read-this-book` `networks-rdma-and-distributed-basics` |
| AIC-C16 | MoE 训练与专家并行 | 分布式训练系统 | 18 | `ai-infra-history` `how-to-read-this-book` `moe-and-efficient-architectures` |
| AIC-C17 | 显存管理、重计算与卸载 | 分布式训练系统 | 18 | `ai-infra-history` `ai-infra-first-principles` `how-to-read-this-book` |
| AIC-C18 | 集合通信与计算通信重叠 | 分布式训练系统 | 27 | `ai-infra-history` `how-to-read-this-book` `networks-rdma-and-distributed-basics` |
| AIC-C19 | 训练框架与组合并行 | 分布式训练系统 | 35 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C20 | MFU、Goodput 与训练成本 | 分布式训练系统 | 37 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-first-principles` |
| AIC-C21 | 训练数据加载、确定性与可复现 | 分布式训练系统 | 10 | `operating-systems-processes-and-memory` `numerical-computing-and-floating-point` `pytorch-execution-and-training-basics` |
| AIC-C22 | 长上下文与多模态训练系统 | 分布式训练系统 | 7 | `moe-and-efficient-architectures` `tensor-pipeline-and-context-parallelism` `long-context-and-multimodal-training` |
| AIC-C23 | 作业调度、Gang 与拓扑放置 | 集群平台与可靠性 | 42 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C24 | 多租户配额、隔离与公平 | 集群平台与可靠性 | 40 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C25 | 容量规划、弹性与抢占 | 集群平台与可靠性 | 50 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C26 | 故障分类、慢卡与静默错误 | 集群平台与可靠性 | 45 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C27 | 分布式检查点与恢复 | 集群平台与可靠性 | 36 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C28 | Checkpointless、弹性重配与快速重启 | 集群平台与可靠性 | 42 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C29 | 可观测性、归因与自动修复 | 集群平台与可靠性 | 53 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C30 | 节点上线、验收与 Burn-in | 集群平台与可靠性 | 51 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C31 | 变更管理、演练与故障复盘 | 集群平台与可靠性 | 47 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C32 | KV Cache、分页与前缀复用 | 推理系统与服务 | 12 | `ai-infra-history` `queueing-littles-law-and-tail-latency` `kv-cache-paged-attention-and-prefix-reuse` |
| AIC-C33 | 连续批处理与推理调度 | 推理系统与服务 | 21 | `a-day-in-ai-infra` `ai-infra-first-principles` `how-to-read-this-book` |
| AIC-C34 | 推理引擎 Runtime、图与硬件适配 | 推理系统与服务 | 26 | `accelerator-landscape-and-programmability` `graph-capture-layouts-and-allocators` `compilers-ir-and-graph-optimization` |
| AIC-C35 | 量化、压缩与低精度服务 | 推理系统与服务 | 9 | `numerical-computing-and-floating-point` `precision-formats-and-numerical-correctness` `low-precision-kernels-and-verification` |
| AIC-C36 | 投机解码与并行解码 | 推理系统与服务 | 13 | `ai-infra-history` `graph-capture-layouts-and-allocators` `kv-cache-paged-attention-and-prefix-reuse` |
| AIC-C37 | 分布式推理、PD 分离与 MoE EP | 推理系统与服务 | 7 | `long-context-and-multimodal-training` `distributed-inference-pd-disaggregation-and-moe` `multimodal-and-diffusion-serving` |
| AIC-C38 | TTFT/TPOT、SLO 与容量 | 推理系统与服务 | 44 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-first-principles` |
| AIC-C39 | 路由、多租户与发布可靠性 | 推理系统与服务 | 33 | `a-day-in-ai-infra` `ai-infra-first-principles` `how-to-read-this-book` |
| AIC-C40 | Rollout 引擎与训推编排 | RL 与后训练基础设施 | 15 | `ai-infra-history` `graph-capture-layouts-and-allocators` `inference-engine-runtime-and-hardware-adaptation` |
| AIC-C41 | 权重同步、重分片与数值一致 | RL 与后训练基础设施 | 37 | `ai-infra-history` `how-to-read-this-book` `data-parallel-zero-and-fsdp` |
| AIC-C42 | 异步 RL、策略滞后与资源调度 | RL 与后训练基础设施 | 35 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C43 | Agentic RL 与环境执行接口 | RL 与后训练基础设施 | 25 | `ai-infra-history` `multi-tenant-quotas-isolation-and-fairness` `observability-attribution-and-auto-remediation` |
| AIC-C44 | RL 平台可观测性与复现 | RL 与后训练基础设施 | 38 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C45 | 平台 API、自助与开发者体验 | 平台工程、成本与安全 | 20 | `multi-tenant-quotas-isolation-and-fairness` `observability-attribution-and-auto-remediation` `change-management-fault-injection-and-postmortems` |
| AIC-C46 | 多集群、多云与可移植性 | 平台工程、成本与安全 | 39 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C47 | 成本归因、TCO 与预算治理 | 平台工程、成本与安全 | 44 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-first-principles` |
| AIC-C48 | 多租户隔离、机密计算与权重保护 | 平台工程、成本与安全 | 20 | `multi-tenant-quotas-isolation-and-fairness` `observability-attribution-and-auto-remediation` `change-management-fault-injection-and-postmortems` |
| AIC-C49 | 权限、供应链与审计接口 | 平台工程、成本与安全 | 4 | `operating-systems-processes-and-memory` `failure-taxonomy-slow-gpus-and-silent-errors` `multi-tenant-isolation-confidential-computing-and-weight-protection` |
| AIC-C50 | 性能假设、实验与因果判断 | 技术判断与前沿 | 39 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-first-principles` |
| AIC-C51 | Benchmark、回归与可复现性 | 技术判断与前沿 | 43 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-first-principles` |
| AIC-C52 | 架构—系统协同与扩展效率判断 | 技术判断与前沿 | 24 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `transformer-attention-and-compute` |
| AIC-C53 | 硬件代际与技术路线评估 | 技术判断与前沿 | 21 | `what-is-ai-infra-engineer` `ai-infra-history` `how-to-read-this-book` |
| AIC-C54 | 可靠性风险、发布与降级判断 | 技术判断与前沿 | 47 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| AIC-C55 | 跨团队协作、知识沉淀与能力迁移 | 技术判断与前沿 | 23 | `what-is-ai-infra-engineer` `measurement-statistics-and-benchmark-inference` `distributed-training-debugging-and-regression` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | 超大规模可靠性：checkpointless、快速恢复与自动网络修复 | pilot | 50 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| F2 | FP8/FP4 低精度训练与推理：速度、误差与系统协同 | mainstream | 32 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `algorithms-complexity-and-parallel-thinking` |
| F3 | KV 中心化与 PD 分离：缓存成为推理的一等资源 | mainstream | 40 | `a-day-in-ai-infra` `ai-infra-history` `ai-infra-first-principles` |
| F4 | RL 后训练基础设施：训推协同、异步与数值一致 | pilot | 38 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| F5 | MoE 与 wide EP：专家并行、All-to-All 与推理服务 | mainstream | 19 | `ai-infra-history` `networks-rdma-and-distributed-basics` `moe-and-efficient-architectures` |
| F6 | 长上下文与百万 token：注意力、并行与显存墙 | pilot | 15 | `ai-infra-history` `queueing-littles-law-and-tail-latency` `moe-and-efficient-architectures` |
| F7 | 可观测性与自动恢复：从看板到可执行的故障归因 | mainstream | 57 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| F8 | 自动内核生成与 Agent 驱动优化：搜索、验证与责任边界 | watch | 28 | `measurement-statistics-and-benchmark-inference` `algorithms-complexity-and-parallel-thinking` `gpu-architecture-and-execution-model` |
| F9 | 电力、能耗与算力经济学：性能不再只由 FLOPS 决定 | pilot | 50 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |
| F10 | 异构加速器、多云与机密计算：可移植性成为一等能力 | watch | 48 | `what-is-ai-infra-engineer` `a-day-in-ai-infra` `ai-infra-history` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role ai-infra-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-ai-infra.json`。
