# 写作简报 · 服务指标、调度与容量

- 主题 ID：`sys.inf.serving`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/serving.md`
- 单元目录：`src/content/handbook/systems/inf/serving/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.engine, sys.inf.batching, sys.inf.distributed
- 相关主题：sys.hw.measure, app.product.api, sys.inf.reliability
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理服务的核心是把延迟、吞吐与成本纳入 SLO：TTFT、TPOT、端到端延迟、goodput 与排队/批处理权衡决定用户体验；容量规划需要从负载分布、模型配置与硬件规格估算副本数与峰值冗余。

## 本模块知识单元（按顺序写独立文件）

### 1. TTFT、TPOT 与 SLO（`sys.inf.serving.metrics`）
- 文件：`src/content/handbook/systems/inf/serving/metrics.md`
- order：1
- 摘要：服务指标需区分首 token 延迟（TTFT）、每 output token 延迟（TPOT/TBT）、端到端延迟与吞吐；SLO 通常以分位数定义，而 goodput 衡量在 SLO 内完成的最大请求率。
- 必须覆盖的要点：
  - TTFT 含排队、prefill 与网络；TPOT/TBT/ITL 需明确定义与统计窗口，报告需给输入/输出长度分布与 P95/P99 分位数
  - P50 不足以反映体验，需同时约束 P95/P99 尾延迟
  - goodput 只统计满足 SLO 的请求，比总吞吐更贴近业务目标
  - 指标需结合输入/输出长度分布报告，避免平均掩盖长尾
- 绑定来源 ID：distserve、sarathi-serve、vllm-metrics-doc、burstgpt-2024、mlperf-inference

### 2. 排队、批处理与延迟-吞吐权衡（`sys.inf.serving.queue`）
- 文件：`src/content/handbook/systems/inf/serving/queue.md`
- order：2
- 摘要：增大批大小提升吞吐但拉长单请求延迟；排队论视角下到达率、服务时间分布与副本数决定等待时间，引擎需在 burst 流量下控制队列长度并触发扩缩或限流。
- 必须覆盖的要点：
  - 批大小与并发增加提高吞吐但延长单 token 延迟与排队
  - 到达突发与长请求混合会导致队头阻塞，需按长度或 SLO 分池调度
  - 利用率接近 1 且无弹性扩缩时等待时间非线性增长；具体阈值依赖服务时间变异系数、批处理与扩容策略，不能当作普适量化常数
  - 限流、降级（缩短输出或更小模型）与背压保护系统免于雪崩
- 绑定来源 ID：alpaserve、sarathi-serve、burstgpt-2024、distserve

### 3. 多模型复用与统计复用（`sys.inf.serving.multiplex`）
- 文件：`src/content/handbook/systems/inf/serving/multiplex.md`
- order：3
- 摘要：多模型服务可通过模型并行与统计复用共享 GPU，在 SLO 约束下提高利用率；AlpaServe 将请求分批并在模型间复用资源，但模型切换与并行度选择增加调度复杂度。
- 必须覆盖的要点：
  - 统计复用按时间片或批次共享 GPU（AlpaServe、MuxServe），路由层负责请求放置（sys.inf.distributed.routing）；vLLM sleep mode 可零重载切换模型
  - AlpaServe 结合模型并行与请求分布做放置和扩缩，保障 SLO
  - 模型切换存在权重加载与显存占用成本，需 LRU 或常驻热模型
  - 多租户需隔离资源与配额，防止单租户抢占导致 SLO 违约
- 绑定来源 ID：alpaserve、muxserve-2024、vllm-sleep-blog

### 4. 容量规划与成本估算（`sys.inf.serving.capacity`）
- 文件：`src/content/handbook/systems/inf/serving/capacity.md`
- order：4
- 摘要：容量规划从流量模型出发，估算 QPS、输入输出长度分布与峰值系数，再结合单副本吞吐与延迟目标确定副本数与 GPU 数；成本以每千 token 或每请求计价，并考虑利用率与冗余。
- 必须覆盖的要点：
  - 由峰值 QPS × 平均 token 数估算所需吞吐，再按单副本实测曲线取副本数
  - 预留 burst 余量与故障冗余，避免利用率假设过于乐观
  - 成本分解为 GPU 折旧或租用、能耗、存储与网络，按有效 token 摊销
  - 压测需覆盖真实长度分布与并发，区分冷启动与稳态
  - 容量需按输出长度分布与分位数估算，PD 分离应分别规划 prefill/decode 池；BurstGPT 等真实 trace 可校准到达与长度分布
- 绑定来源 ID：distserve、alpaserve、burstgpt-2024、provisioning-disagg-2026、inference-optimal-2024

### 5. 多 LoRA 与多适配器服务（`sys.inf.serving.lora`）
- 文件：`src/content/handbook/systems/inf/serving/lora.md`
- order：5
- 摘要：多租户微调模型共享同一基座权重，只需加载小型 LoRA 适配器；Punica、S-LoRA 等通过批内多适配器 GEMM、统一分页与按需加载，把数千适配器放进同一服务，代价是适配器调度、显存与隔离复杂度。
- 必须覆盖的要点：
  - 基座权重共享，适配器按请求动态选择，批内多适配器需要专用内核
  - 适配器可按热度换入/换出并统一分页，显存与命中率权衡
  - 多租户需按适配器配额、隔离与版本控制
  - 与 prefix cache、量化基座组合时需验证兼容性
  - 按适配器统计吞吐与延迟，避免热点适配器拖累全局
- 绑定来源 ID：punica-2023、slora-2023、vllm-lora-doc、sglang-lora-doc

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `sarathi-serve` · paper · 2024 · Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve — Agrawal et al.；同行评议（OSDI 2024）；chunked prefill 与 piggybacking https://arxiv.org/abs/2403.02310
- `distserve` · paper · 2024 · DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving — Zhong et al.；同行评议（OSDI 2024）；Prefill-Decode 分离与 goodput 优化 https://arxiv.org/abs/2401.09670
- `alpaserve` · paper · 2023 · AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving — Li et al.；同行评议（OSDI 2023）；多模型统计复用与 SLO 保障 https://arxiv.org/abs/2302.11665
- `burstgpt-2024` · paper · 2024 · BurstGPT: A Real-world Workload Dataset to Optimize LLM Serving Systems — Yuxin Wang, Yuhan Chen, Zeyu Li et al.；真实 LLM 服务负载 trace https://arxiv.org/abs/2401.17644
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/
- `vllm-metrics-doc` · docs · 2025 · Metrics - vLLM — vLLM Team；TTFT/TPOT 等指标定义 https://docs.vllm.ai/en/latest/design/metrics.html

单元绑定来源：
- `alpaserve` · paper · 2023 · AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving — Li et al.；同行评议（OSDI 2023）；多模型统计复用与 SLO 保障 https://arxiv.org/abs/2302.11665
- `burstgpt-2024` · paper · 2024 · BurstGPT: A Real-world Workload Dataset to Optimize LLM Serving Systems — Yuxin Wang, Yuhan Chen, Zeyu Li et al.；真实 LLM 服务负载 trace https://arxiv.org/abs/2401.17644
- `distserve` · paper · 2024 · DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving — Zhong et al.；同行评议（OSDI 2024）；Prefill-Decode 分离与 goodput 优化 https://arxiv.org/abs/2401.09670
- `inference-optimal-2024` · paper · 2024 · Beyond Chinchilla-Optimal: Accounting for Inference in Language Model Scaling Laws — Sardana et al.；预印本；把推理成本纳入缩放决策，提出推理感知的最优配比 https://arxiv.org/abs/2401.00448
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/
- `muxserve-2024` · paper · 2024 · MuxServe: Flexible Spatial-Temporal Multiplexing for Multiple LLM Serving — Jiangfei Duan, Runyu Lu, Haojie Duanmu et al.；多模型时空复用 https://arxiv.org/abs/2404.02015
- `provisioning-disagg-2026` · paper · 2026 · Analytical Modeling and Optimal GPU Provisioning for Disaggregated LLM Inference — Akshat Pandey, Dominic Cheng, Sidharth Sharma et al.；PD 分离推理的解析建模与最优 GPU 配置 https://arxiv.org/abs/2611.28760
- `punica-2023` · paper · 2023 · Punica: Multi-Tenant LoRA Serving — Chen et al.；多租户 LoRA 服务与批内多适配器 CUDA 内核 https://arxiv.org/abs/2310.18547
- `sarathi-serve` · paper · 2024 · Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve — Agrawal et al.；同行评议（OSDI 2024）；chunked prefill 与 piggybacking https://arxiv.org/abs/2403.02310
- `sglang-lora-doc` · docs · 2025 · LoRA Serving - SGLang — SGLang Team；多 LoRA 服务 https://docs.sglang.io/docs/advanced_features/lora
- `slora-2023` · paper · 2023 · S-LoRA: Serving Thousands of Concurrent LoRA Adapters — Sheng et al.；统一分页与按需加载的数千 LoRA 服务 https://arxiv.org/abs/2311.03285
- `vllm-lora-doc` · docs · 2025 · LoRA Adapters - vLLM — vLLM Team；多 LoRA 服务 https://docs.vllm.ai/en/latest/features/lora.html
- `vllm-metrics-doc` · docs · 2025 · Metrics - vLLM — vLLM Team；TTFT/TPOT 等指标定义 https://docs.vllm.ai/en/latest/design/metrics.html
- `vllm-sleep-blog` · blog · 2025 · Zero-Reload Model Switching with vLLM Sleep Mode — vLLM Team；休眠模式与零重载模型切换 https://blog.vllm.ai/2025/10/26/sleep-mode.html

## 技术演进上下文

- 阶段「问题背景」：LLM 以逐 token 自回归方式生成，交互式服务同时要求低首 token 延迟与高吞吐；当上下文变长、并发增高，显存与带宽迅速成为服务容量的主要约束，简单包装模型前向无法支撑生产负载。（局限：只优化单次前向计算无法解决串行解码、排队与显存碎片带来的端到端瓶颈。）
- 阶段「理论基础」：prefill 与 decode 两阶段的计算/带宽特征、KV cache 容量公式、批处理与排队论，以及 TTFT/TPOT/SLO/goodput 的定义，构成推理系统分析与容量规划的框架，解释了批大小为何同时影响吞吐与延迟。（局限：实际负载的输入输出长度分布高度偏斜，理论模型难以准确预测尾延迟与突发排队。）
- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 分布式与推理服务基础

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
