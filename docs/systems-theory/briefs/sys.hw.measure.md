# 写作简报 · 性能剖析、基准与能耗

- 主题 ID：`sys.hw.measure`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/measure.md`
- 单元目录：`src/content/handbook/systems/hw/measure/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.hw.gpu
- 相关主题：sys.hw.compilers, sys.train.efficiency, sys.inf.serving, ev.eval.benchmarks
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

用 Nsight、CUDA 事件、Roofline 与 MFU 把“跑得慢”分解到算力、带宽、通信与同步；系统化基准（MLPerf）以及数据中心电力、散热、PUE 与 GPU 故障/降频测量，让不同硬件、实现与批大小之间的比较具备可复现口径，避免只报单点峰值。

## 本模块知识单元（按顺序写独立文件）

### 1. Nsight 与性能剖析工具（`sys.hw.measure.nsight`）
- 文件：`src/content/handbook/systems/hw/measure/nsight.md`
- order：1
- 摘要：Nsight Systems 提供时间线级系统视图（内核、通信、数据拷贝、CPU 阻塞），Nsight Compute 提供内核级指标（SM 利用率、访存吞吐、warp stall 原因）；二者配合可定位瓶颈所在的软件层次。
- 必须覆盖的要点：
  - Nsight Systems 的时间线定位内核间隙、NCCL 通信与 H2D/D2H 拷贝
  - Nsight Compute 采集 roofline、warp stall、共享内存 bank conflict 与 Tensor Core 利用率
  - 通过 replay kernel 收集指标，需关注测量开销与采样偏差
  - PyTorch Profiler 与 CUDA events 便于从框架层快速归因
- 绑定来源 ID：nsight-systems、nsight-compute

### 2. Roofline 分析与 MFU（`sys.hw.measure.roofline`）
- 文件：`src/content/handbook/systems/hw/measure/roofline.md`
- order：2
- 摘要：用实测算子 FLOPs 与字节数对照机器 Roofline 判断离峰值多远；训练侧用模型浮点利用率（MFU）把计算、通信、重计算、气泡与低效内核的损失汇总为一个可比较的数。
- 必须覆盖的要点：
  - MFU = 模型所需 FLOPs /（峰值算力 × 墙钟时间），常用 6ND 估算训练 FLOPs；长上下文需加注意力二次项，MoE 按激活参数量，且必须注明精度与 dense/sparse 口径
  - 把时间拆为计算内核、通信、重计算与流水线气泡，可定位 MFU 损失来源
  - decode 场景更常看带宽利用率与每 token 延迟，而非训练 MFU
  - 报告需注明峰值口径（稠密/稀疏、FP16/BF16/FP8）与是否包含通信
- 绑定来源 ID：roofline-2009、megatron-scale、ai-memory-wall、kv-cache-memory-wall-2026

### 3. 基准与可复现对比（`sys.hw.measure.benchmark`）
- 文件：`src/content/handbook/systems/hw/measure/benchmark.md`
- order：3
- 摘要：MLPerf 规定模型、数据集、精度与收敛约束，报告多系统配置下的吞吐与延迟；可信基准需要固定质量目标、披露硬件与软件栈，并区分峰值算力与端到端实测时间。
- 必须覆盖的要点：
  - MLPerf Training 要求达到目标质量并记录时间到收敛；Inference 分 datacenter/edge 场景
  - 结果需报告加速器数、批量、精度与网络配置，避免只报单卡峰值
  - 端到端 benchmark 要区分冷启动、排队、编译与首次 token 开销
  - benchmark 可能被针对性优化，需用真实工作负载旁证
- 绑定来源 ID：mlperf-training、mlperf-inference、amd-mi325x-2026

### 4. 能耗与成本度量（`sys.hw.measure.energy`）
- 文件：`src/content/handbook/systems/hw/measure/energy.md`
- order：4
- 摘要：能耗需同时核算训练与推理的电耗及碳排放，测量点包括 GPU 板卡功率、整机与机房 PUE；推理能效随模型规模、量化与批处理变化，不能只看算力峰值。
- 必须覆盖的要点：
  - 用 NVML/DCGM 采 GPU 功率、RAPL 采 CPU、PDU/智能电表采整机；需区分采样窗口、空闲功耗与板卡/整机/站点边界
  - 能耗按请求或每千 token 归一化，才能比较不同模型与部署
  - 量化、批处理与缓存复用可显著降低单位 token 能耗
  - PUE 与电网碳强度影响最终碳足迹，需要披露测量边界
  - 整机与机架功率（如 DGX B200 约 14.3 kW）、PUE 与液冷影响容量与碳排；功耗封顶会改变吞吐—延迟曲线
- 绑定来源 ID：power-hungry、energy-agent-blackwell-2026、mlperf-inference

### 5. 数据中心电力、散热与可靠性度量（`sys.hw.measure.power`）
- 文件：`src/content/handbook/systems/hw/measure/power.md`
- order：5
- 摘要：把 GPU 板卡功率扩展到整机、机架与数据中心：液冷、PUE、机架功率预算、功耗封顶与功率感知调度；同时把 GPU 故障率、降频、ECC 与慢卡纳入测量，说明可靠性与可观测性如何影响有效算力。
- 必须覆盖的要点：
  - 功率测量边界：板卡（NVML/DCGM）、CPU（RAPL）、整机（如 DGX B200 约 14.3 kW）、机架与站点
  - PUE、风冷/液冷与功耗封顶对吞吐—延迟与容量规划的影响
  - GPU 故障、降频、ECC、row remap 与慢卡的统计与检测（H100/A100 大规模数据）
  - 机密计算/TEE 的性能开销与对服务容量的影响
  - 能耗/可靠性报告口径：采样窗口、空闲功耗、故障注入与每 token 归一化
- 绑定来源 ID：power-hungry、dgx-b200-page、h200-page、energy-agent-blackwell-2026、power-limit-amd-2026、gpu-resilience-2025、megascale、blackwell-confidential-2026、confidential-hopper-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `nsight-compute` · docs · 2025 · NVIDIA Nsight Compute — NVIDIA；官方工具文档（一手） https://developer.nvidia.com/nsight-compute
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `power-hungry` · paper · 2023 · Power Hungry Processing: Watts Driving the Cost of AI Deployment? — Luccioni et al.；同行评议（FAccT 2024）；推理能耗与任务差异测量 https://arxiv.org/abs/2311.16863
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/
- `gpu-resilience-2025` · paper · 2025 · Story of Two GPUs: Characterizing the Resilience of Hopper H100 and Ampere A100 GPUs — Shengkun Cui, Archit Patke, Hung Nguyen et al.；H100/A100 大规模集群的故障与韧性统计（1056 卡，约 1170 万 GPU 小时） https://arxiv.org/abs/2503.11901

单元绑定来源：
- `ai-memory-wall` · survey · 2024 · AI and Memory Wall — Gholami et al.；同行评议（IEEE Micro）；内存墙与带宽受限分析 https://arxiv.org/abs/2403.14123
- `amd-mi325x-2026` · report · 2026 · Architecture-Aware LLM Inference Optimization on AMD Instinct GPUs: A Comprehensive Benchmark and Deployment Study — Athos Georgiou；AMD Instinct MI325X 上的 LLM 推理优化基准 https://arxiv.org/abs/2603.10031
- `blackwell-confidential-2026` · paper · 2026 · The Serialized Bridge: Understanding and Recovering LLM Serving Performance under Blackwell GPU Confidential Computing — Hang Yin, Kevin Wang；Blackwell 机密计算下的 LLM 服务性能 https://arxiv.org/abs/2606.23969
- `confidential-hopper-2024` · paper · 2024 · Confidential Computing on NVIDIA Hopper GPUs: A Performance Benchmark Study — Jianwei Zhu, Hang Yin, Peng Deng et al.；Hopper GPU 机密计算的性能基准研究 https://arxiv.org/abs/2409.03992
- `dgx-b200-page` · docs · 2026 · NVIDIA DGX B200 — NVIDIA；官方系统页：8×B200、1,440GB、64TB/s HBM3e、约 14.3kW https://www.nvidia.com/en-us/data-center/dgx-b200/
- `energy-agent-blackwell-2026` · paper · 2026 · Where Does the Energy Go? Profiling LLM Agent Inference on Blackwell GPUs — Qi Luo, Kunlin Li, Ziwen Wang et al.；Blackwell 上 Agent 推理的 CPU+GPU 全系统能耗剖析 https://arxiv.org/abs/2609.29707
- `gpu-resilience-2025` · paper · 2025 · Story of Two GPUs: Characterizing the Resilience of Hopper H100 and Ampere A100 GPUs — Shengkun Cui, Archit Patke, Hung Nguyen et al.；H100/A100 大规模集群的故障与韧性统计（1056 卡，约 1170 万 GPU 小时） https://arxiv.org/abs/2503.11901
- `h200-page` · docs · 2026 · NVIDIA H200 Tensor Core GPU — NVIDIA；官方产品页：141GB HBM3e、4.8 TB/s、最高 700W TDP https://www.nvidia.com/en-us/data-center/h200/
- `kv-cache-memory-wall-2026` · paper · 2026 · The KV Cache Is the New Memory Wall — Tejinder Singh；预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854 https://arxiv.org/abs/2609.30854
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `nsight-compute` · docs · 2025 · NVIDIA Nsight Compute — NVIDIA；官方工具文档（一手） https://developer.nvidia.com/nsight-compute
- `nsight-systems` · docs · 2025 · NVIDIA Nsight Systems — NVIDIA；官方工具文档（一手） https://developer.nvidia.com/nsight-systems
- `power-hungry` · paper · 2023 · Power Hungry Processing: Watts Driving the Cost of AI Deployment? — Luccioni et al.；同行评议（FAccT 2024）；推理能耗与任务差异测量 https://arxiv.org/abs/2311.16863
- `power-limit-amd-2026` · paper · 2026 · When Power Is the Limit: Power-Aware Planning for LLM Training and Serving on AMD Instinct GPUs — Anshu Raina, Rajesh Poornachandran, Yanyuan Qin et al.；功耗封顶下的 LLM 训练与服务容量规划 https://arxiv.org/abs/2612.35957
- `roofline-2009` · paper · 2009 · Roofline: An Insightful Visual Performance Model for Multicore Architectures — Williams, Waterman, Patterson；经典论文；ACM 站点对 curl 返回 403，未标记 verified；模型本身为同行评议经典 https://dl.acm.org/doi/10.1145/1498765.1498785

## 技术演进上下文

- 阶段「问题背景」：深度学习以大规模矩阵乘与注意力为主，CPU 的标量核心和通用内存层次难以提供足够吞吐；研究者把 GPU 用于训练，并需要解释为何不同算子在相同硬件上性能相差数倍，性能建模与专用硬件由此进入视野。（局限：早期讨论停留在单卡峰值算力，忽视了显存容量、带宽与多卡通信对实际任务的约束。）
- 阶段「理论基础」：SIMT 执行模型、寄存器与共享内存层次以及 Roofline 模型构成理论基础：算术强度决定算子受算力还是带宽限制，访存合并与 occupancy 决定延迟隐藏程度；集合通信与拓扑分析则给出多卡扩展的上界。（局限：Roofline 只是上界近似，难以刻画同步、指令发射、分支分化与网络拥塞等真实开销。）
- 阶段「核心瓶颈」：模型规模与序列长度增长后，注意力 O(n²) 显存、HBM 带宽、内核启动开销与跨节点互联带宽依次成为瓶颈；数据加载与存储层次也会让 GPU 周期性空转，算力峰值与有效吞吐差距拉大。（局限：这些瓶颈分属内存、计算、通信与 I/O 不同层次，单点优化常把压力转移到下一层。）
- 阶段「当前主流」：当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。（局限：主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）
- 阶段「开放问题」：开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。（局限：这些问题跨越硬件、编译与测量方法，需要可复现基准与开放数据支撑，现有结论常依赖厂商配置。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 理论与训练诊断
- 大模型数据工程师（`data`）：进阶 · 数据管线工程与吞吐
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：核心阶段 · KV Cache、批处理与引擎

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
