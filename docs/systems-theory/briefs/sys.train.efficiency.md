# 写作简报 · 吞吐、MFU 与成本

- 主题 ID：`sys.train.efficiency`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/efficiency.md`
- 单元目录：`src/content/handbook/systems/train/efficiency/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, sys.hw.measure
- 相关主题：sys.hw.compilers, sys.train.cluster, core.pretrain.scaling, sys.train.data
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

训练效率需拆成单卡算力利用、节点内/节点间通信、流水线气泡、重计算与数据供给；MFU、tokens/s/GPU、时间到收敛与每 token 成本是核心指标，优化必须在公平口径下衡量，避免以精度或收敛速度为代价换取表面吞吐。

## 本模块知识单元（按顺序写独立文件）

### 1. MFU 与有效算力（`sys.train.efficiency.mfu`）
- 文件：`src/content/handbook/systems/train/efficiency/mfu.md`
- order：1
- 摘要：MFU 用模型理论 FLOPs 除以峰值算力与墙钟时间，衡量端到端训练把硬件峰值兑现了多少；它包含内核效率、通信、气泡与重计算开销，是跨并行配置比较的统一指标。
- 必须覆盖的要点：
  - MFU = 6ND /（step_time × N_gpu × 峰值算力），需注明峰值精度口径
  - Megatron/MegaScale 等公开报告给出的 MFU 处于数十个百分点量级，具体数值随模型、精度、并行配置与是否含重计算而变（引用须回到原文口径）
  - MFU 不反映收敛效率：低质量数据或缩放不当会让单位算力收益下降
  - MoE 等稀疏模型需按激活参数量重新计算 FLOPs 口径
- 绑定来源 ID：megatron-scale、megascale、llama3-2024

### 2. 吞吐、时间到收敛与成本（`sys.train.efficiency.throughput`）
- 文件：`src/content/handbook/systems/train/efficiency/throughput.md`
- order：2
- 摘要：比较训练配置不能只看 tokens/s，还要看达到目标损失所需的总 token 数与墙钟时间，以及 GPU 小时成本；批大小、学习率与并行策略会同时改变吞吐与样本效率。
- 必须覆盖的要点：
  - tokens/s/GPU 与单步时间共同反映吞吐，吞吐提升若损害收敛则得不偿失
  - 时间到收敛 = 所需 token 数 / 有效吞吐，受数据质量与优化器影响
  - 成本 = GPU 小时 × 单价，可用低精度、错峰与抢占实例降低单价
  - 规模扩展时通信与故障增加，边际吞吐随 GPU 数可能下降
- 绑定来源 ID：megatron-scale、mlperf-training

### 3. 常见效率优化手段（`sys.train.efficiency.optimizations`）
- 文件：`src/content/handbook/systems/train/efficiency/optimizations.md`
- order：3
- 摘要：效率优化覆盖内核融合、低精度、重计算取舍、通信重叠、批大小与微批调度、检查点开销以及数据管线；每项优化都要在端到端步时间上验证，避免局部优化互相抵消。
- 必须覆盖的要点：
  - 融合与 FlashAttention 降低访存内核时间，FP8 提升矩阵乘吞吐
  - 选择合适的 TP/PP/DP 组合与微批数，减少流水线气泡与通信占比
  - 重叠通信、异步检查点与多流执行隐藏非计算时间
  - 先单步剖析（Nsight）定位瓶颈再优化，避免盲目调参
- 绑定来源 ID：flashattention-2、deepseek-v3-2024、megascale、chopper-2025

### 4. 容量规划与扩展效率（`sys.train.efficiency.roofline`）
- 文件：`src/content/handbook/systems/train/efficiency/roofline.md`
- order：4
- 摘要：给定模型规模、序列长度与目标时间，估算所需 GPU 数、显存与网络带宽并预测扩展效率；实际集群受拓扑、故障率与调度碎片影响，纸面线性扩展通常不可达。
- 必须覆盖的要点：
  - 用 6ND 估训练 FLOPs、按目标 MFU 反推所需 GPU 数与训练时间
  - 显存估算需覆盖参数、梯度、优化器、激活与通信缓冲
  - 跨节点扩展需核算 all-reduce/all-to-all 流量与网络 bisection
  - 考虑故障重启、排队与检查点写入后的有效利用率（goodput）
- 绑定来源 ID：megascale、llama3-2024

### 5. Goodput、时间到训练与故障/排队修正（`sys.train.efficiency.goodput`）
- 文件：`src/content/handbook/systems/train/efficiency/goodput.md`
- order：5
- 摘要：把 MFU 之外的故障恢复、排队、检查点停顿与数据等待纳入有效吞吐，给出 goodput 与时间到训练的统计口径，并说明为什么 MFU 高不等于训练任务更快完成。
- 必须覆盖的要点：
  - goodput = 有效 token / 墙钟时间，含故障、排队与恢复损失
  - MTBF、检查点间隔、恢复时间与重算损失的定量关系
  - time-to-train 的分位数（P50/P95）而非只看平均步时间
  - 成本包含失败重跑、存储与网络，不能只按 GPU 小时单价估算
  - MFU 与 goodput 的差异及联合报告规范
- 绑定来源 ID：megascale、llama3-2024、byte-robust-2025、mlperf-training、pytorch-dcp-docs、energycal-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783

单元绑定来源：
- `byte-robust-2025` · paper · 2025 · Robust LLM Training Infrastructure at ByteDance — Borui Wan, Gaohong Liu, Zuquan Song et al.；ByteDance 大规模 LLM 训练基础设施的可靠性工程 https://arxiv.org/abs/2509.16293
- `chopper-2025` · paper · 2025 · Chopper: A Multi-Level GPU Characterization Tool & Derived Insights Into LLM Training Inefficiency — Marco Kurzynski, Shaizeen Aga, Di Wu；多级 GPU 刻画工具与 LLM 训练低效归因 https://arxiv.org/abs/2512.08242
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `energycal-2026` · paper · 2026 · EnergyCal: Taming Loss Spikes in Muon-Family Optimizers for Sparse MoE Training — Masato Fujitake；面向稀疏 MoE 训练中 Muon 系优化器 loss spike 的治理 https://arxiv.org/abs/2610.37062
- `flashattention-2` · paper · 2023 · FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning — Dao；预印本；改进并行度与工作划分，减少非矩阵乘开销 https://arxiv.org/abs/2307.08691
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `pytorch-dcp-docs` · docs · 2025 · PyTorch Distributed Checkpoint documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/distributed.checkpoint.html

## 技术演进上下文

- 阶段「当前主流」：当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。（局限：万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。）
- 阶段「开放问题」：开放问题包括如何把 MFU 与 goodput 损失逐项归因并自动搜索并行组合；MoE 的 all-to-all、专家放置与负载均衡如何随规模持续下降；长上下文训练中 CP/TP/PP 与重计算的最优组合；异步 RL rollout 的策略滞后如何用算法与系统手段共同控制；万卡故障恢复/检查点开销的帕累托边界；低精度训练在超大规模下的稳定性。（局限：这些问题依赖昂贵的万卡级实验，公开可复现的对照数据仍有限，结论易受硬件与配置影响。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 大模型数据工程师（`data`）：进阶 · 数据管线工程与吞吐
- 强化学习工程师（`rl`）：进阶 · 训练并行与系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 训练效率与 RL 训练系统

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
