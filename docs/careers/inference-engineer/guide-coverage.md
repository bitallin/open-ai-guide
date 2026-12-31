# 推理优化工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-31
- 规模：10 篇 / 26 章 / 83 页；正文 153,734 个汉字（约 685 分钟）
- 平均每页：1852 个汉字
- 能力覆盖：55/55（按页面 atoms 与能力主题映射）
- 职业主题覆盖：43/43（43 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是推理优化工程师 | `what-is-inference-engineer` | 1772 | 3 | 0 | 0 | 2 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 推理优化工程师的一天 | `a-day-in-inference-optimization` | 1756 | 4 | 0 | 0 | 1 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从内核到请求流：推理优化技术演进 | `inference-history` | 1770 | 5 | 1 | 1 | 2 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：把推理问题写成时间、显存与质量三本账 | `inference-first-principles` | 1671 | 5 | 0 | 2 | 3 | 3 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 如何阅读这本书：课程地图与实践路径 | `how-to-read-this-book` | 1980 | 4 | 0 | 2 | 3 | 0 |
| 6 | 基础 · 负载、数学与测量 | 负载、SLO 与排队 | 推理负载：请求、长度分布与突发 | `inference-workload-and-distributions` | 1624 | 4 | 0 | 2 | 1 | 0 |
| 7 | 基础 · 负载、数学与测量 | 负载、SLO 与排队 | SLO、尾延迟与 goodput | `slo-tail-latency-and-goodput` | 1944 | 4 | 0 | 4 | 2 | 2 |
| 8 | 基础 · 负载、数学与测量 | 负载、SLO 与排队 | 排队、Little 定律与推理容量直觉 | `queueing-little-law-and-inference-load` | 2004 | 4 | 0 | 0 | 1 | 7 |
| 9 | 基础 · 负载、数学与测量 | 计算、显存与 Roofline | Prefill 与 Decode：两种计算形态 | `prefill-decode-compute-and-intensity` | 1583 | 4 | 0 | 2 | 1 | 4 |
| 10 | 基础 · 负载、数学与测量 | 计算、显存与 Roofline | KV、权重与激活：推理显存账本 | `kv-weight-activation-memory-ledger` | 1773 | 4 | 0 | 0 | 5 | 4 |
| 11 | 基础 · 负载、数学与测量 | 计算、显存与 Roofline | Roofline 与推理瓶颈上界 | `roofline-and-inference-bottlenecks` | 1922 | 4 | 0 | 0 | 4 | 6 |
| 12 | 基础 · 负载、数学与测量 | 测量、归因与剖析 | 基准、统计显著性与回归 | `inference-benchmarks-and-statistics` | 1964 | 4 | 0 | 2 | 2 | 2 |
| 13 | 基础 · 负载、数学与测量 | 测量、归因与剖析 | 请求级 Tracing 与端到端归因 | `request-tracing-and-attribution` | 1904 | 4 | 0 | 0 | 2 | 3 |
| 14 | 基础 · 负载、数学与测量 | 测量、归因与剖析 | 剖析内核、显存与 Host 开销 | `profiling-kernels-and-memory-for-serving` | 1687 | 4 | 0 | 6 | 3 | 0 |
| 15 | 核心理论 · 硬件、内核与编译 | 加速器与数值路径 | GPU 微架构与推理执行 | `gpu-microarchitecture-for-inference` | 1502 | 3 | 1 | 1 | 1 | 4 |
| 16 | 核心理论 · 硬件、内核与编译 | 加速器与数值路径 | 异构加速器与可移植性 | `heterogeneous-accelerators-and-portability` | 2118 | 4 | 1 | 1 | 2 | 1 |
| 17 | 核心理论 · 硬件、内核与编译 | 加速器与数值路径 | 数值格式与低精度路径 | `numeric-formats-and-precision-path` | 1960 | 3 | 0 | 0 | 2 | 2 |
| 18 | 核心理论 · 硬件、内核与编译 | 内核与后端 | Attention、GEMM 与 MoE 内核 | `attention-gemm-moe-kernels` | 2105 | 4 | 1 | 1 | 3 | 5 |
| 19 | 核心理论 · 硬件、内核与编译 | 内核与后端 | Attention 后端与内核选择 | `attention-backends-and-kernel-selection` | 2092 | 4 | 1 | 3 | 3 | 0 |
| 20 | 核心理论 · 硬件、内核与编译 | 内核与后端 | Decode Attention、KV 布局与访存 | `decode-attention-and-kv-layout-kernels` | 1690 | 4 | 1 | 1 | 2 | 6 |
| 21 | 核心理论 · 硬件、内核与编译 | 执行、图与自动优化 | CUDA Graph、编译与启动开销 | `cuda-graphs-compilation-and-launch-overhead` | 2191 | 4 | 1 | 3 | 2 | 2 |
| 22 | 核心理论 · 硬件、内核与编译 | 执行、图与自动优化 | 自动调优与自动内核生成 | `autotuning-and-auto-kernels` | 2050 | 4 | 1 | 3 | 2 | 3 |
| 23 | 关键技术 · KV Cache 与显存治理 | 结构、容量与分页 | KV 布局、容量与并发上限 | `kv-cache-layouts-and-concurrency` | 1903 | 4 | 0 | 0 | 2 | 1 |
| 24 | 关键技术 · KV Cache 与显存治理 | 结构、容量与分页 | PagedAttention、碎片与抢占 | `paged-attention-fragmentation-and-preemption` | 2109 | 4 | 0 | 2 | 2 | 1 |
| 25 | 关键技术 · KV Cache 与显存治理 | 复用、压缩与生命周期 | 前缀缓存、RadixAttention 与复用 | `prefix-caching-and-cache-aware-reuse` | 2078 | 4 | 0 | 2 | 2 | 0 |
| 26 | 关键技术 · KV Cache 与显存治理 | 复用、压缩与生命周期 | KV 压缩、量化与稀疏保留 | `kv-compression-quantization-and-sparsity` | 2175 | 4 | 0 | 2 | 2 | 0 |
| 27 | 关键技术 · KV Cache 与显存治理 | 复用、压缩与生命周期 | 分层 KV、Offload 与缓存中心 | `tiered-kv-offload-and-cache-centers` | 2080 | 4 | 1 | 1 | 1 | 1 |
| 28 | 关键技术 · KV Cache 与显存治理 | 复用、压缩与生命周期 | 缓存生命周期、驱逐与隔离 | `kv-cache-lifecycle-eviction-and-isolation` | 2181 | 4 | 1 | 3 | 1 | 0 |
| 29 | 关键技术 · 批处理、调度与推理引擎 | 批处理与调度 | 连续批处理与迭代级调度 | `continuous-batching-and-iteration-scheduling` | 1747 | 4 | 1 | 1 | 2 | 1 |
| 30 | 关键技术 · 批处理、调度与推理引擎 | 批处理与调度 | Chunked Prefill 与混合批 | `chunked-prefill-and-mixed-batches` | 1682 | 4 | 1 | 3 | 2 | 2 |
| 31 | 关键技术 · 批处理、调度与推理引擎 | 批处理与调度 | 抢占、优先级与公平队列 | `preemption-priority-and-fair-queueing` | 1662 | 4 | 1 | 3 | 3 | 0 |
| 32 | 关键技术 · 批处理、调度与推理引擎 | 引擎、内存与配置 | 推理引擎的请求生命周期 | `inference-engine-request-lifecycle` | 1671 | 4 | 1 | 3 | 3 | 0 |
| 33 | 关键技术 · 批处理、调度与推理引擎 | 引擎、内存与配置 | 显存预算、KV 分配器与并发配置 | `memory-budget-kv-allocator-and-concurrency` | 1562 | 4 | 1 | 3 | 4 | 1 |
| 34 | 关键技术 · 批处理、调度与推理引擎 | 引擎、内存与配置 | 结构化输出与受限解码 | `structured-output-and-constrained-decoding` | 2095 | 4 | 1 | 3 | 2 | 1 |
| 35 | 关键技术 · 批处理、调度与推理引擎 | 引擎、内存与配置 | 推理引擎选型与硬件适配 | `inference-engine-selection-adaptation` | 1923 | 4 | 0 | 2 | 3 | 0 |
| 36 | 关键技术 · 批处理、调度与推理引擎 | 引擎、内存与配置 | 引擎配置、压测与调优顺序 | `engine-configuration-benchmarking-and-tuning` | 1760 | 4 | 1 | 3 | 2 | 0 |
| 37 | 关键技术 · 量化、压缩与精度治理 | 量化方法与低精度路径 | 量化映射、粒度与校准 | `quantization-mapping-granularity-and-calibration` | 1650 | 4 | 0 | 2 | 1 | 2 |
| 38 | 关键技术 · 量化、压缩与精度治理 | 量化方法与低精度路径 | 仅权重量化：GPTQ 与 AWQ | `weight-only-quantization-gptq-awq` | 1781 | 4 | 0 | 2 | 3 | 3 |
| 39 | 关键技术 · 量化、压缩与精度治理 | 量化方法与低精度路径 | W8A8、FP8 与 KV 量化 | `w8a8-fp8-and-kv-quantization` | 1631 | 4 | 0 | 2 | 2 | 1 |
| 40 | 关键技术 · 量化、压缩与精度治理 | 量化方法与低精度路径 | FP4、NVFP4 与硬件协同 | `fp4-nvfp4-and-hardware-co-design` | 1695 | 4 | 0 | 2 | 4 | 1 |
| 41 | 关键技术 · 量化、压缩与精度治理 | 压缩收益与质量门禁 | 稀疏化、蒸馏与高效结构压缩 | `sparsity-distillation-and-efficient-structures` | 1873 | 4 | 0 | 2 | 2 | 0 |
| 42 | 关键技术 · 量化、压缩与精度治理 | 压缩收益与质量门禁 | 压缩的系统收益账本 | `compression-end-to-end-benefit` | 1745 | 4 | 0 | 0 | 2 | 1 |
| 43 | 关键技术 · 量化、压缩与精度治理 | 压缩收益与质量门禁 | 量化质量回归与发布门禁 | `quantization-quality-regression-and-release-gates` | 1964 | 5 | 1 | 3 | 1 | 0 |
| 44 | 关键技术 · 量化、压缩与精度治理 | 压缩收益与质量门禁 | 数值正确性、确定性与一致性 | `numerical-correctness-determinism-and-consistency` | 1991 | 4 | 0 | 2 | 2 | 0 |
| 45 | 高级进阶 · 解码加速与模型—系统协同 | 投机与并行解码 | 投机解码：接受率、分布与加速比 | `speculative-decoding-theory-and-acceptance` | 1631 | 4 | 0 | 2 | 2 | 4 |
| 46 | 高级进阶 · 解码加速与模型—系统协同 | 投机与并行解码 | 草稿模型家族：Medusa、EAGLE、Lookahead 与 MTP | `draft-models-medusa-eagle-lookahead-mtp` | 1904 | 4 | 1 | 1 | 2 | 0 |
| 47 | 高级进阶 · 解码加速与模型—系统协同 | 投机与并行解码 | 投机解码的生产集成与经济学 | `speculative-decoding-production-economics` | 1699 | 4 | 0 | 2 | 2 | 0 |
| 48 | 高级进阶 · 解码加速与模型—系统协同 | 长上下文与高效结构 | 高效注意力与模型—系统协同 | `efficient-attention-and-architecture-co-design` | 1891 | 4 | 0 | 0 | 2 | 0 |
| 49 | 高级进阶 · 解码加速与模型—系统协同 | 长上下文与高效结构 | 长上下文服务与上下文并行 | `long-context-serving-and-context-parallelism` | 1670 | 4 | 1 | 1 | 2 | 0 |
| 50 | 高级进阶 · 解码加速与模型—系统协同 | 推理、Agent 与多模态负载 | 推理模型与 Test-Time Scaling 服务 | `reasoning-and-test-time-scaling-serving` | 1750 | 4 | 0 | 0 | 3 | 1 |
| 51 | 高级进阶 · 解码加速与模型—系统协同 | 推理、Agent 与多模态负载 | 多模态、扩散与流式生成服务 | `multimodal-and-diffusion-serving` | 1670 | 4 | 1 | 1 | 2 | 0 |
| 52 | 高级进阶 · 解码加速与模型—系统协同 | 推理、Agent 与多模态负载 | Agentic 负载与会话级调度 | `agentic-workload-and-session-scheduling` | 1976 | 4 | 1 | 1 | 2 | 0 |
| 53 | 高级进阶 · 分布式推理与大规模服务 | 并行与分离部署 | 推理 TP、PP、EP 与通信瓶颈 | `inference-tp-pp-ep-and-communication` | 1646 | 4 | 1 | 1 | 2 | 2 |
| 54 | 高级进阶 · 分布式推理与大规模服务 | 并行与分离部署 | Prefill-Decode 分离与资源池配比 | `prefill-decode-disaggregation-and-pool-sizing` | 1655 | 4 | 1 | 1 | 1 | 3 |
| 55 | 高级进阶 · 分布式推理与大规模服务 | 并行与分离部署 | MoE 服务：专家并行、均衡与缓存 | `moe-serving-expert-parallelism-and-caching` | 1709 | 4 | 1 | 1 | 2 | 1 |
| 56 | 高级进阶 · 分布式推理与大规模服务 | KV 传输、路由与弹性 | KV 传输、缓存中心与分布式前缀复用 | `kv-transfer-cache-centers-and-distributed-prefix-reuse` | 1814 | 4 | 1 | 1 | 2 | 2 |
| 57 | 高级进阶 · 分布式推理与大规模服务 | KV 传输、路由与弹性 | 缓存感知路由、负载均衡与弹性 | `cache-aware-routing-load-balancing-and-elasticity` | 2062 | 4 | 1 | 1 | 1 | 1 |
| 58 | 高级进阶 · 分布式推理与大规模服务 | KV 传输、路由与弹性 | 弹性扩缩、预热池与容量调度 | `elastic-scaling-warm-pools-and-capacity-scheduling` | 1927 | 4 | 1 | 1 | 1 | 1 |
| 59 | 高级进阶 · 分布式推理与大规模服务 | KV 传输、路由与弹性 | 多模型、多 LoRA 与统计复用 | `multi-model-lora-and-statistical-multiplexing` | 1800 | 4 | 0 | 0 | 2 | 0 |
| 60 | 高级进阶 · 分布式推理与大规模服务 | 分布式运维与案例 | 分布式推理的故障域与降级 | `distributed-inference-failure-domains-and-degradation` | 2110 | 4 | 1 | 1 | 2 | 0 |
| 61 | 高级进阶 · 分布式推理与大规模服务 | 分布式运维与案例 | 大规模分离部署案例：从单卡到多机 | `large-scale-disaggregated-deployment-case` | 1800 | 4 | 1 | 1 | 1 | 1 |
| 62 | 专家实践 · 容量、可靠性与治理 | 容量、排队与成本 | 过载、准入、排队与降级 | `inference-queueing-capacity-and-load-shedding` | 2060 | 4 | 0 | 0 | 2 | 1 |
| 63 | 专家实践 · 容量、可靠性与治理 | 容量、排队与成本 | 容量规划：峰值系数、冗余与配比 | `capacity-planning-peak-factors-and-redundancy` | 1868 | 4 | 0 | 0 | 1 | 2 |
| 64 | 专家实践 · 容量、可靠性与治理 | 容量、排队与成本 | TCO、单位有效 Token 成本与能源 | `tco-unit-economics-and-energy` | 2146 | 4 | 0 | 0 | 2 | 2 |
| 65 | 专家实践 · 容量、可靠性与治理 | 可靠性与变更 | 冷启动、模型加载、更新与回滚 | `cold-start-model-loading-updates-and-rollback` | 2162 | 4 | 0 | 2 | 1 | 2 |
| 66 | 专家实践 · 容量、可靠性与治理 | 可靠性与变更 | 故障、重试、确定性与一致性 | `fault-degradation-retries-and-determinism` | 2192 | 4 | 0 | 2 | 2 | 2 |
| 67 | 专家实践 · 容量、可靠性与治理 | 可靠性与变更 | 可观测性、漂移与回归门禁 | `observability-drift-and-regression-gates` | 2156 | 4 | 1 | 5 | 2 | 0 |
| 68 | 专家实践 · 容量、可靠性与治理 | 隔离、安全与选型 | 多租户隔离、缓存安全与机密推理 | `multi-tenant-isolation-cache-security-and-confidential-inference` | 2194 | 4 | 0 | 0 | 1 | 1 |
| 69 | 专家实践 · 容量、可靠性与治理 | 隔离、安全与选型 | 硬件/模型选型与技术路线判断 | `hardware-model-selection-and-roadmap` | 1987 | 4 | 0 | 0 | 2 | 0 |
| 70 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿地图：如何跟踪推理优化的真实进展 | `frontier-map-and-tracking-method` | 2181 | 5 | 1 | 1 | 2 | 0 |
| 71 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿：KV 内存墙与分离式服务 | `frontier-kv-memory-and-disaggregated-serving` | 1597 | 5 | 0 | 0 | 1 | 0 |
| 72 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿：低精度与硬件协同设计 | `frontier-low-precision-and-hardware-co-design` | 1614 | 4 | 0 | 0 | 2 | 0 |
| 73 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿：投机解码与 Agentic 服务 | `frontier-speculative-and-agentic-serving` | 1725 | 4 | 0 | 0 | 1 | 0 |
| 74 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿：长上下文、异构计算与能源 | `frontier-long-context-heterogeneous-and-energy` | 1889 | 5 | 0 | 0 | 1 | 0 |
| 75 | 研究前沿、面试与综合挑战 | 前沿地图与主线 | 前沿：机密推理与自动化优化闭环 | `frontier-confidentiality-and-automated-optimization` | 1858 | 5 | 0 | 0 | 1 | 0 |
| 76 | 研究前沿、面试与综合挑战 | 面试体系 | 面试地图与回答框架 | `interview-map-and-answer-framework` | 1564 | 3 | 0 | 0 | 1 | 0 |
| 77 | 研究前沿、面试与综合挑战 | 面试体系 | 面试：基础与推导题 | `interview-foundations-and-derivations` | 1549 | 5 | 0 | 0 | 0 | 0 |
| 78 | 研究前沿、面试与综合挑战 | 面试体系 | 面试：原理与故障场景题 | `interview-principles-and-scenarios` | 1898 | 4 | 0 | 0 | 1 | 0 |
| 79 | 研究前沿、面试与综合挑战 | 面试体系 | 面试：系统设计与追问 | `interview-system-design-and-followups` | 1756 | 4 | 1 | 1 | 1 | 0 |
| 80 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战一：把 P99 打回 SLO | `capstone-challenge-p99-recovery` | 1657 | 4 | 0 | 0 | 3 | 0 |
| 81 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战二：质量回退与流量突增 | `capstone-challenge-quality-and-incident` | 1736 | 4 | 0 | 0 | 3 | 0 |
| 82 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 职业成长、作品集与技术影响力 | `inference-career-growth-and-portfolio` | 1661 | 3 | 0 | 0 | 1 | 0 |
| 83 | 研究前沿、面试与综合挑战 | 综合挑战与成长 | 技术写作、评审与跨团队协作 | `inference-writing-and-communication` | 1550 | 3 | 0 | 0 | 2 | 0 |

## 55 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| IOE-C01 | 推理负载刻画与分布 | 推理负载、数学与性能建模 | 45 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C02 | SLO、尾延迟与 goodput 口径 | 推理负载、数学与性能建模 | 50 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C03 | Prefill/Decode 计算图与算术强度 | 推理负载、数学与性能建模 | 30 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C04 | KV、权重与激活显存账本 | 推理负载、数学与性能建模 | 31 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C05 | Roofline、瓶颈归因与性能上界 | 推理负载、数学与性能建模 | 57 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C06 | 基准方法、统计显著性与回归 | 推理负载、数学与性能建模 | 51 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C07 | 请求级 tracing 与端到端归因 | 推理负载、数学与性能建模 | 66 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C08 | GPU 存储层次、Tensor Core 与代际差异 | 加速器、内核与编译 | 30 | `inference-history` `prefill-decode-compute-and-intensity` `kv-weight-activation-memory-ledger` |
| IOE-C09 | 异构加速器架构与可移植约束 | 加速器、内核与编译 | 48 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C10 | 数值格式与低精度硬件路径 | 加速器、内核与编译 | 30 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C11 | Attention/GEMM/MoE 内核与 IO 感知 | 加速器、内核与编译 | 47 | `what-is-inference-engineer` `a-day-in-inference-optimization` `how-to-read-this-book` |
| IOE-C12 | Attention 后端、融合与内核选择 | 加速器、内核与编译 | 39 | `what-is-inference-engineer` `a-day-in-inference-optimization` `how-to-read-this-book` |
| IOE-C13 | CUDA Graph、编译与执行开销 | 加速器、内核与编译 | 39 | `what-is-inference-engineer` `a-day-in-inference-optimization` `how-to-read-this-book` |
| IOE-C14 | 自动化内核、自动调优与正确性验证 | 加速器、内核与编译 | 34 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-first-principles` |
| IOE-C15 | KV 容量、布局与并发上限 | KV Cache 与显存治理 | 38 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C16 | 分页分配、碎片与抢占 | KV Cache 与显存治理 | 56 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C17 | 前缀缓存、RadixAttention 与缓存感知路由 | KV Cache 与显存治理 | 61 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C18 | KV 压缩、量化与稀疏保留 | KV Cache 与显存治理 | 41 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C19 | 分层 KV、Offload 与缓存中心 | KV Cache 与显存治理 | 50 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C20 | 缓存生命周期、驱逐、隔离与安全 | KV Cache 与显存治理 | 53 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C21 | 连续批处理与迭代级调度 | 批处理、调度与推理引擎 | 67 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C22 | Chunked Prefill 与混合批延迟控制 | 批处理、调度与推理引擎 | 62 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C23 | 抢占、优先级、公平与队列策略 | 批处理、调度与推理引擎 | 56 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C24 | 显存预算、KV 分配器与并发配置 | 批处理、调度与推理引擎 | 56 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C25 | 引擎请求生命周期与执行后端 | 批处理、调度与推理引擎 | 65 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C26 | 结构化程序执行、约束解码与 RadixAttention | 批处理、调度与推理引擎 | 71 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C27 | 引擎选型、模块化与硬件适配 | 批处理、调度与推理引擎 | 39 | `what-is-inference-engineer` `a-day-in-inference-optimization` `how-to-read-this-book` |
| IOE-C28 | 量化映射、粒度与校准 | 量化、压缩与精度治理 | 34 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C29 | 权重量化 GPTQ/AWQ 与离群值处理 | 量化、压缩与精度治理 | 30 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C30 | W8A8、FP8 与 KV 量化 | 量化、压缩与精度治理 | 41 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C31 | FP4/NVFP4、W4A8KV4 与硬件协同 | 量化、压缩与精度治理 | 38 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| IOE-C32 | 压缩与系统收益评估 | 量化、压缩与精度治理 | 66 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C33 | 量化质量评估、长上下文回退与发布门禁 | 量化、压缩与精度治理 | 56 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C34 | 稀疏化、蒸馏与高效结构压缩 | 量化、压缩与精度治理 | 28 | `inference-first-principles` `how-to-read-this-book` `roofline-and-inference-bottlenecks` |
| IOE-C35 | 投机解码理论、接受率与分布保持 | 解码加速与模型—系统协同 | 28 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C36 | 草稿模型家族：Medusa/EAGLE/Lookahead/MTP | 解码加速与模型—系统协同 | 46 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C37 | 投机解码的服务集成与经济学 | 解码加速与模型—系统协同 | 63 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C38 | 高效注意力、稀疏/线性注意力与结构协同 | 解码加速与模型—系统协同 | 32 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C39 | 长上下文推理、上下文并行与压缩 | 解码加速与模型—系统协同 | 43 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| IOE-C40 | 推理模型与 Test-Time Scaling 服务调度 | 解码加速与模型—系统协同 | 48 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C41 | 多模态、扩散与流式生成服务优化 | 解码加速与模型—系统协同 | 45 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C42 | 推理 TP/PP/EP 与通信瓶颈 | 分布式推理与大规模服务 | 58 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C43 | Prefill-Decode 分离与资源池配比 | 分布式推理与大规模服务 | 71 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C44 | KV 传输、缓存中心与分布式前缀复用 | 分布式推理与大规模服务 | 28 | `inference-history` `request-tracing-and-attribution` `heterogeneous-accelerators-and-portability` |
| IOE-C45 | 缓存感知路由、负载均衡与多实例弹性 | 分布式推理与大规模服务 | 56 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C46 | MoE 推理、专家并行与专家缓存 | 分布式推理与大规模服务 | 28 | `inference-history` `kv-weight-activation-memory-ledger` `request-tracing-and-attribution` |
| IOE-C47 | 多模型、多 LoRA 与统计复用 | 分布式推理与大规模服务 | 62 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C48 | 弹性扩缩、容量调度与预热池 | 分布式推理与大规模服务 | 66 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C49 | 排队、批处理曲线、准入与降级 | 容量、可靠性、经济性与技术判断 | 53 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C50 | 容量规划、峰值系数与 PD 配比 | 容量、可靠性、经济性与技术判断 | 59 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C51 | TCO、单位有效 token 成本与能源 | 容量、可靠性、经济性与技术判断 | 50 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C52 | 冷启动、模型加载、更新与回滚 | 容量、可靠性、经济性与技术判断 | 63 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C53 | 故障降级、重试、确定性与一致性 | 容量、可靠性、经济性与技术判断 | 61 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| IOE-C54 | 多租户隔离、缓存安全与机密推理 | 容量、可靠性、经济性与技术判断 | 35 | `a-day-in-inference-optimization` `inference-first-principles` `queueing-little-law-and-inference-load` |
| IOE-C55 | 硬件/模型选型、自动调优与路线判断 | 容量、可靠性、经济性与技术判断 | 49 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-first-principles` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | KV Cache 内存墙与分层/池化缓存 | mainstream | 43 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| F2 | PD / EP / Attention-Expert 解耦与缓存感知路由 | mainstream | 55 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| F3 | FP4 / NVFP4 与低比特 KV 的硬件协同 | pilot | 38 | `inference-history` `inference-first-principles` `how-to-read-this-book` |
| F4 | 投机/并行解码与 MTP 的自适应生产化 | mainstream | 60 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| F5 | Agentic 与推理负载的会话级调度 | pilot | 51 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| F6 | 长上下文：上下文并行、稀疏/线性注意力与分层记忆 | pilot | 41 | `inference-history` `inference-first-principles` `prefill-decode-compute-and-intensity` |
| F7 | 异构 / 多厂商推理与确定性一致 | pilot | 49 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-first-principles` |
| F8 | 功率 / 能源感知的推理容量与成本 | watch | 50 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-history` |
| F9 | 机密计算、多租户隔离与缓存隐私 | watch | 26 | `a-day-in-inference-optimization` `inference-first-principles` `queueing-little-law-and-inference-load` |
| F10 | 自动剖析、配置搜索与 AI 驱动的优化闭环 | mainstream | 44 | `what-is-inference-engineer` `a-day-in-inference-optimization` `inference-first-principles` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role inference-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-inference.json`。
