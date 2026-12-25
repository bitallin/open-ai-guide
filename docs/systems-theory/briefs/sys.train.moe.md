# 写作简报 · 混合专家（MoE）训练系统

- 主题 ID：`sys.train.moe`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/moe.md`
- 单元目录：`src/content/handbook/systems/train/moe/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, sys.train.communication
- 相关主题：core.arch.moe, sys.train.memory, sys.train.frameworks, sys.train.efficiency
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

MoE 把每个 token 路由到少量专家，以稀疏激活扩展总参数量，但把训练系统变成「路由 + 全对全通信 + 负载均衡 + 专家放置 + 稀疏 GEMM」的协同问题；EP、容量因子、冗余专家、节点受限路由与 DeepEP/EPLB 等决定吞吐与稳定性。

## 本模块知识单元（按顺序写独立文件）

### 1. 专家并行与 All-to-All 通信（`sys.train.moe.comm`）
- 文件：`src/content/handbook/systems/train/moe/comm.md`
- order：1
- 摘要：讲清 token dispatch/combine 两次 all-to-all 的流量与延迟模型、节点受限路由、DeepEP 的低延迟/高吞吐模式，以及与计算重叠的双向流水线（DualPipe）。
- 必须覆盖的要点：
  - dispatch 与 combine 两次 all-to-all 的方向、数据量与延迟模型，容量因子如何放大流量
  - 两级路由：节点内 NVLink 域与机间 InfiniBand 的层次化 all-to-all
  - DeepEP 的 buffer、低延迟/高吞吐内核模式与通信-计算重叠方式
  - token 丢弃与 padding 对有效计算和通信的影响
  - 如何用 NCCL/Nsight 指标定位 all-to-all 拥塞与负载不均
- 绑定来源 ID：deepseek-v3-2024、deepep-repo、dualpipe-repo、switch-2021、deepspeed-moe、expert-coupling-2026

### 2. 负载均衡、EPLB 与专家放置（`sys.train.moe.balance`）
- 文件：`src/content/handbook/systems/train/moe/balance.md`
- order：2
- 摘要：说明路由偏斜如何造成专家过载；对比辅助损失、无辅助损失偏置、容量因子、冗余专家与 EPLB 分层重排，并讨论专家放置如何匹配 NVLink 域与机架拓扑。
- 必须覆盖的要点：
  - 专家负载指标、容量因子与 token 丢弃的定量关系
  - 辅助负载均衡损失 vs DeepSeek-V3 的无辅助损失偏置更新
  - 冗余专家与 EPLB 的分层重排（GPU/节点级）及其通信代价
  - 专家放置匹配 NVLink 域、机架与网络轨道；动态路由/专家迁移的边界
  - 负载均衡与吞吐、收敛稳定性的联合评估：不能只看最大负载
- 绑定来源 ID：eplb-repo、deepseek-v3-2024、deepseek-moe-2024、switch-2021、gshard、expert-coupling-2026

### 3. MoE 内核、token 置换与路由重放（`sys.train.moe.kernels`）
- 文件：`src/content/handbook/systems/train/moe/kernels.md`
- order：3
- 摘要：讲 grouped GEMM、token permutation/unpermutation、融合 dispatch/combine、路由重放与显存开销；说明这些内核如何决定 MoE 训练的有效效率与可复现性。
- 必须覆盖的要点：
  - token 排序/置换与分组 GEMM 的数据布局和索引开销
  - 融合 dispatch/combine、共享专家与细粒度专家的内核组织
  - 路由重放（routing replay）对训练-推理一致性与可复现性的作用
  - 激活、路由表、通信 buffer 与工作区的显存峰值
  - 用微基准定位 permute/index 与专家 GEMM 的实际开销占比
- 绑定来源 ID：deepep-repo、deepgemm-repo、deepseek-v3-2024、deepseek-moe-2024、olmo-core-moe-2026

### 4. MoE 训练配方、FP8 与吞吐（`sys.train.moe.training`）
- 文件：`src/content/handbook/systems/train/moe/training.md`
- order：4
- 摘要：从系统工程角度讲细粒度/共享专家、EP+TP+DP+PP 的 4D 组合、FP8 专家 GEMM 与通信缩放、容量因子、MFU 口径与大规模训练报告。
- 必须覆盖的要点：
  - EP/TP/DP/PP 的 4D 组合、每卡显存与专家放置的相互约束
  - FP8 专家 GEMM 与 all-to-all 的缩放/累加、精度与稳定性
  - MoE 的 FLOPs/MFU 必须按激活参数量与路由 token 数计算，不能直接套用总参数量
  - 负载不均、路由抖动与 loss 稳定性：监控哪些指标与如何回滚
  - 从稠密 upcycle 到 MoE 或持续预训练的系统约束与成本
- 绑定来源 ID：deepseek-v3-2024、deepseek-moe-2024、moe-scaling-2024、upcycling-2025、qwen3-2025、olmo-core-moe-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `deepseek-moe-2024` · paper · 2024 · DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models — Dai et al.；同行评议（ACL 2024）；细粒度专家切分与共享专家隔离 https://arxiv.org/abs/2401.06066
- `deepseek-v2` · report · 2024 · DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model — DeepSeek-AI；技术报告；MLA 低秩压缩 KV cache https://arxiv.org/abs/2405.04434
- `switch-2021` · paper · 2021 · Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity — Fedus et al.；同行评议（JMLR 2022）；top-1 路由、容量因子与负载均衡损失 https://arxiv.org/abs/2101.03961
- `deepspeed-moe` · paper · 2022 · DeepSpeed-MoE: Advancing Mixture-of-Experts Inference and Training to Power Next-Generation AI Scale — Rajbhandari et al.；同行评议（ICML 2022）；MoE 并行与推理优化 https://arxiv.org/abs/2201.05596
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP
- `eplb-repo` · project · 2025 · deepseek-ai/EPLB repository — DeepSeek-AI；专家并行负载均衡与冗余专家放置（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/EPLB
- `dualpipe-repo` · project · 2025 · deepseek-ai/DualPipe repository — DeepSeek-AI；双向流水线并行与通信重叠（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DualPipe
- `moe-scaling-2024` · paper · 2024 · Scaling Laws for Fine-Grained Mixture of Experts — Krajewski et al.；预印本；细粒度 MoE 的激活参数/总参数缩放律 https://arxiv.org/abs/2402.07871
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；预印本（2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388
- `expert-coupling-2026` · paper · 2026 · Expert Coupling in MoE Pretraining: Reducing All-to-All Overhead with Correlated Placement and Token Shuffling — Radha Gulhane, Quentin Anthony, Beren Millidge；MoE 专家放置与 token 重排降低 all-to-all 开销 https://arxiv.org/abs/2610.09372
- `olmo-core-moe-2026` · paper · 2026 · Supercharging Olmo-core for Efficient and Scalable MoE Training — Tianhua Tao, Akshita Bhagia, Dirk Groeneveld et al.；Olmo-core 的高效可扩展 MoE 训练 https://arxiv.org/abs/2611.18956

单元绑定来源：
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP
- `deepgemm-repo` · project · 2025 · deepseek-ai/DeepGEMM repository — DeepSeek-AI；FP8 GEMM 内核库（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepGEMM
- `deepseek-moe-2024` · paper · 2024 · DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models — Dai et al.；同行评议（ACL 2024）；细粒度专家切分与共享专家隔离 https://arxiv.org/abs/2401.06066
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `deepspeed-moe` · paper · 2022 · DeepSpeed-MoE: Advancing Mixture-of-Experts Inference and Training to Power Next-Generation AI Scale — Rajbhandari et al.；同行评议（ICML 2022）；MoE 并行与推理优化 https://arxiv.org/abs/2201.05596
- `dualpipe-repo` · project · 2025 · deepseek-ai/DualPipe repository — DeepSeek-AI；双向流水线并行与通信重叠（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DualPipe
- `eplb-repo` · project · 2025 · deepseek-ai/EPLB repository — DeepSeek-AI；专家并行负载均衡与冗余专家放置（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/EPLB
- `expert-coupling-2026` · paper · 2026 · Expert Coupling in MoE Pretraining: Reducing All-to-All Overhead with Correlated Placement and Token Shuffling — Radha Gulhane, Quentin Anthony, Beren Millidge；MoE 专家放置与 token 重排降低 all-to-all 开销 https://arxiv.org/abs/2610.09372
- `gshard` · paper · 2020 · GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding — Lepikhin et al.；同行评议（ICLR 2021）；专家并行与自动分片 https://arxiv.org/abs/2006.16668
- `moe-scaling-2024` · paper · 2024 · Scaling Laws for Fine-Grained Mixture of Experts — Krajewski et al.；预印本；细粒度 MoE 的激活参数/总参数缩放律 https://arxiv.org/abs/2402.07871
- `olmo-core-moe-2026` · paper · 2026 · Supercharging Olmo-core for Efficient and Scalable MoE Training — Tianhua Tao, Akshita Bhagia, Dirk Groeneveld et al.；Olmo-core 的高效可扩展 MoE 训练 https://arxiv.org/abs/2611.18956
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388
- `switch-2021` · paper · 2021 · Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity — Fedus et al.；同行评议（JMLR 2022）；top-1 路由、容量因子与负载均衡损失 https://arxiv.org/abs/2101.03961
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；预印本（2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009

## 技术演进上下文

- 阶段「问题背景」：模型参数量与训练 token 数迅速超出单卡显存与算力，训练必须跨多张 GPU；同时数据规模增大，数据加载与预处理成为不可忽视的供给环节，单机时代的训练栈不再适用。（局限：单卡优化无法线性外推，跨卡后显存、通信与同步开销会抵消增加硬件的收益。）
- 阶段「理论基础」：并行策略的划分（数据、张量、流水线、序列、专家）、集合通信的通信量下界、流水线气泡公式与显存占用模型，为系统设计提供可计算的取舍框架，也解释为何通信与显存互为因果。（局限：理论模型通常假设同构硬件与均匀网络，难以覆盖真实集群的拓扑差异与频繁故障。）
- 阶段「核心瓶颈」：优化器状态与激活带来显存墙，跨节点 AllReduce 带来通信墙，流水线气泡与数据加载让 GPU 空转；万卡规模下硬件故障与慢卡进一步拉低有效算力，系统进入多瓶颈并存阶段。（局限：各瓶颈相互耦合，压缩通信会增加计算，减少显存会增加重算，局部优化容易顾此失彼。）
- 阶段「技术突破」：ZeRO/FSDP 分片优化器状态、梯度与参数并支持 CPU/NVMe offload，激活检查点与选择性重计算以算力换显存，1F1B 流水线与拓扑感知集合通信降低气泡和带宽浪费，使千亿级模型训练成为常规工程。（局限：分片与重计算带来额外通信与算力开销，offload 受 PCIe 带宽和 CPU 算力限制。）
- 阶段「方法分化」：框架路线出现 Megatron-LM 的手工 3D 并行、DeepSpeed 的 ZeRO 配置化体系、FSDP 的原生分片与 JAX/Pathways 的自动分片编译；RLHF 兴起后又分化出 rollout 与训练耦合的 RL 系统，以及异步与弹性训练路线。（局限：自动并行可移植但难以极致调优，手工并行性能高却绑定模型结构与硬件，生态碎片化。）
- 阶段「当前主流」：当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。（局限：万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。）
- 阶段「前沿探索」：前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。（局限：异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。）
- 阶段「开放问题」：开放问题包括如何把 MFU 与 goodput 损失逐项归因并自动搜索并行组合；MoE 的 all-to-all、专家放置与负载均衡如何随规模持续下降；长上下文训练中 CP/TP/PP 与重计算的最优组合；异步 RL rollout 的策略滞后如何用算法与系统手段共同控制；万卡故障恢复/检查点开销的帕累托边界；低精度训练在超大规模下的稳定性。（局限：这些问题依赖昂贵的万卡级实验，公开可复现的对照数据仍有限，结论易受硬件与配置影响。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
