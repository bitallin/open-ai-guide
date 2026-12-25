# 写作简报 · 训练框架

- 主题 ID：`sys.train.frameworks`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/frameworks.md`
- 单元目录：`src/content/handbook/systems/train/frameworks/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, sys.train.memory, sys.train.communication
- 相关主题：sys.hw.compilers, sys.train.cluster, core.posttrain.peft
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Megatron-LM、DeepSpeed、PyTorch FSDP 与 JAX/Pathways 把并行、显存、通信与检查点封装为可配置组件；理解它们的抽象（3D 并行、ZeRO stage、分片策略、编译执行）有助于在吞吐、易用性与可调试性之间选择。

## 本模块知识单元（按顺序写独立文件）

### 1. Megatron-LM / Megatron-Core（`sys.train.frameworks.megatron`）
- 文件：`src/content/handbook/systems/train/frameworks/megatron.md`
- order：1
- 摘要：Megatron-LM 提供 TP、PP、SP、分布式优化器与数据加载的组合实现，并以 Megatron-Core 开放模块化组件；它强调高性能内核与 3D 并行组合，是万卡训练的代表框架。
- 必须覆盖的要点：
  - 提供张量并行线性层、序列并行与 pipeline 调度（1F1B/interleaved）
  - 分布式优化器与 ZeRO 式分片可选，配合 FP8/bf16 与融合算子
  - config 驱动 TP/PP/DP/EP 组合，依赖 NCCL 与进程组映射
  - 门槛高且与模型结构耦合，适合追求极限 MFU 的大规模预训练
- 绑定来源 ID：megatron-lm-repo、megatron-scale

### 2. DeepSpeed 与 ZeRO 体系（`sys.train.frameworks.deepspeed`）
- 文件：`src/content/handbook/systems/train/frameworks/deepspeed.md`
- order：2
- 摘要：DeepSpeed 以 ZeRO Stage 1/2/3 分片优化器状态、梯度与参数，并提供 Offload、MoE、Pipeline 与推理/RLHF 组件；配置化设计让显存优化与并行组合较易启用。
- 必须覆盖的要点：
  - ZeRO stage 1/2/3 逐步分片优化器状态、梯度与参数，显存与通信权衡递增
  - ZeRO-Offload/Infinity 扩展 CPU/NVMe 层级，支持单卡或低配集群
  - DeepSpeed-MoE 提供专家并行与容量因子，DeepSpeed-Chat 集成 RLHF
  - stage 3 的 AllGather 频繁，需配合通信重叠与分桶
- 绑定来源 ID：deepspeed-docs、zero

### 3. PyTorch FSDP 与原生分布式（`sys.train.frameworks.fsdp`）
- 文件：`src/content/handbook/systems/train/frameworks/fsdp.md`
- order：3
- 摘要：FSDP 以包装器把参数分片到 data-parallel rank，前向 AllGather、反向 ReduceScatter，支持分片策略、混合精度与激活检查点；配合 DCP 完成可扩展的分布式检查点。
- 必须覆盖的要点：
  - FSDP 以 1D/2D 分片包装模块，支持 FULL_SHARD/SHARD_GRAD_OP/HYBRID_SHARD
  - 原生集成 PyTorch autograd、AMP 与 activation checkpoint，改动相对小
  - 分布式检查点 DCP 按分片并行读写，避免 rank0 孤岛
  - 与 Tensor Parallel/Sequence Parallel 组合时需额外并行封装
  - FSDP2 基于 per-parameter fully_shard/DTensor；DCP 按分片并行读写，避免 rank0 单点瓶颈
- 绑定来源 ID：fsdp、pytorch-fsdp-docs、fsdp2-tutorial、torchtitan-2024

### 4. JAX/Pathways 与编译式训练（`sys.train.frameworks.jax`）
- 文件：`src/content/handbook/systems/train/frameworks/jax.md`
- order：4
- 摘要：JAX 以函数式变换（jit/grad/pmap/shard_map）和 XLA 静态编译组织训练，Pathways 提供异步分布式调度；这类框架把并行写成注解，由编译器推导通信，适合 TPU 与 SPMD 编程。
- 必须覆盖的要点：
  - jax.jit 追踪并编译函数，shard_map 显式表达 SPMD 分片
  - GSPMD 可在计算图上自动传播分片，减少手工通信代码
  - Pathways 用异步数据流与中心化调度器提升资源利用率与容错
  - 静态形状与编译时间带来开销，调试需理解 XLA/HLO
- 绑定来源 ID：jax-docs、pathways

### 5. TorchTitan、FSDP2 与 4D 并行组合（`sys.train.frameworks.torchtitan`）
- 文件：`src/content/handbook/systems/train/frameworks/torchtitan.md`
- order：5
- 摘要：以 PyTorch 原生栈讲 FSDP2/DTensor、TP、PP、CP 的组合与 TorchTitan 端到端预训练配置，并对比 Megatron 手工 4D 与 JAX/GSPMD 自动分片。
- 必须覆盖的要点：
  - FSDP2 以 per-parameter fully_shard/DTensor 替代 FSDP1 的 flat 参数
  - TorchTitan 的 4D 并行组合与配置方式
  - DTensor placement 与通信组映射、与 TP/PP/CP 的组合
  - 手工 4D vs 编译式自动分片（GSPMD/Alpa）的调试与可移植性取舍
  - 与 Megatron-Core、DeepSpeed 的接口与生态差异
- 绑定来源 ID：torchtitan-2024、torchtitan-repo、fsdp2-tutorial、gspmd、alpa-2022、megatron-lm-repo

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `megatron-lm-repo` · project · 2025 · NVIDIA Megatron-LM repository — NVIDIA；开源项目（一手） https://github.com/NVIDIA/Megatron-LM
- `deepspeed-docs` · docs · 2025 · DeepSpeed documentation — DeepSpeed Team；官方文档（一手） https://www.deepspeed.ai/
- `fsdp` · paper · 2023 · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel — Zhao et al.；同行评议（VLDB 2023）；FSDP 工程设计与大规模经验 https://arxiv.org/abs/2304.11277
- `torchtitan-2024` · paper · 2024 · TorchTitan: One-stop PyTorch native solution for production ready LLM pre-training — Wanchao Liang, Tianyu Liu, Less Wright et al.；TorchTitan：PyTorch 原生 4D 并行预训练方案 https://arxiv.org/abs/2410.06511
- `fsdp2-tutorial` · docs · 2025 · Getting Started with Fully Sharded Data Parallel (FSDP2) — PyTorch Team；FSDP2 官方教程：fully_shard 与 DTensor https://docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html
- `mlsysbook` · book · 2025 · Machine Learning Systems: The AI Engineering Textbook — Harvard & MIT Press；ML 系统教材：数据、训练、部署与系统设计 https://mlsysbook.ai/

单元绑定来源：
- `alpa-2022` · paper · 2022 · Alpa: Automating Inter- and Intra-Operator Parallelism for Distributed Deep Learning — Lianmin Zheng, Zhuohan Li, Hao Zhang et al.；Alpa：算子间/算子内自动并行与 4D 并行搜索 https://arxiv.org/abs/2201.12023
- `deepspeed-docs` · docs · 2025 · DeepSpeed documentation — DeepSpeed Team；官方文档（一手） https://www.deepspeed.ai/
- `fsdp` · paper · 2023 · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel — Zhao et al.；同行评议（VLDB 2023）；FSDP 工程设计与大规模经验 https://arxiv.org/abs/2304.11277
- `fsdp2-tutorial` · docs · 2025 · Getting Started with Fully Sharded Data Parallel (FSDP2) — PyTorch Team；FSDP2 官方教程：fully_shard 与 DTensor https://docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html
- `gspmd` · paper · 2021 · GSPMD: General and Scalable Parallelization for ML Computation Graphs — Xu et al.；预印本；基于计算图分片注解的自动并行 https://arxiv.org/abs/2105.04663
- `jax-docs` · docs · 2025 · JAX documentation: Autograd and XLA — JAX Team；官方文档（一手）；jit、shard_map 与 XLA 编译 https://docs.jax.dev/en/latest/
- `megatron-lm-repo` · project · 2025 · NVIDIA Megatron-LM repository — NVIDIA；开源项目（一手） https://github.com/NVIDIA/Megatron-LM
- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `pathways` · paper · 2022 · Pathways: Asynchronous Distributed Dataflow for ML — Barham et al.；同行评议（MLSys 2022）；异步数据流与中心化调度 https://arxiv.org/abs/2203.12533
- `pytorch-fsdp-docs` · docs · 2025 · PyTorch Fully Sharded Data Parallel (FSDP) documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/fsdp.html
- `torchtitan-2024` · paper · 2024 · TorchTitan: One-stop PyTorch native solution for production ready LLM pre-training — Wanchao Liang, Tianyu Liu, Less Wright et al.；TorchTitan：PyTorch 原生 4D 并行预训练方案 https://arxiv.org/abs/2410.06511
- `torchtitan-repo` · project · 2025 · pytorch/torchtitan repository — PyTorch；PyTorch 原生 4D 并行（FSDP2/TP/PP/CP/EP）预训练实现（链接检查超时或失败，未完成自动核验） https://github.com/pytorch/torchtitan
- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054

## 技术演进上下文

- 阶段「早期方法」：Horovod 把 Ring-AllReduce 数据并行工程化，Megatron-LM 用张量并行切分单层，GPipe 用微批流水线切分模型层；这些早期框架证明了多卡训练超大参数模型的可行性，并暴露出显存与气泡问题。（局限：显存仍需复制完整优化器状态，流水线气泡大，且并行维度的组合依赖人工设计。）
- 阶段「方法分化」：框架路线出现 Megatron-LM 的手工 3D 并行、DeepSpeed 的 ZeRO 配置化体系、FSDP 的原生分片与 JAX/Pathways 的自动分片编译；RLHF 兴起后又分化出 rollout 与训练耦合的 RL 系统，以及异步与弹性训练路线。（局限：自动并行可移植但难以极致调优，手工并行性能高却绑定模型结构与硬件，生态碎片化。）
- 阶段「当前主流」：当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。（局限：万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型数据工程师（`data`）：进阶 · 数据管线工程与吞吐
- 强化学习工程师（`rl`）：进阶 · 训练并行与系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 分布式与推理服务基础

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
