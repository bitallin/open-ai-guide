# 写作简报 · 长上下文训练系统

- 主题 ID：`sys.train.longctx`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/longctx.md`
- 单元目录：`src/content/handbook/systems/train/longctx/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, sys.train.memory, sys.train.communication
- 相关主题：core.arch.position, core.arch.efficient, core.pretrain.midtrain, sys.train.data
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

长上下文训练把序列维推到数十万到百万 token，注意力计算/激活随长度增长，必须组合 CP/TP/PP、分块注意力、重计算、长序列数据与课程；系统目标是在可控通信与显存下训练并评估长上下文能力。

## 本模块知识单元（按顺序写独立文件）

### 1. 上下文并行实现与选择（`sys.train.longctx.cp`）
- 文件：`src/content/handbook/systems/train/longctx/cp.md`
- order：1
- 摘要：讲 Ring Attention、all-gather KV、Ulysses all-to-all 与混合 CP+TP/PP 的通信/显存取舍，以及因果掩码负载均衡（分块/ZigZag）与 CP 度的选择。
- 必须覆盖的要点：
  - Ring 分块传输 KV 与 all-gather KV 的通信量、显存与重叠方式
  - Ulysses 用 all-to-all 在序列维与头维间转换的代价与适用条件
  - 因果注意力的负载均衡分块（如 ZigZag）与 block-wise 计算
  - CP 度与 NVLink/IB 拓扑、GQA/TP/PP 组合的约束
  - 百万 token 训练中 CP 的报告口径与扩展效率
- 绑定来源 ID：ring-attention、deepspeed-ulysses、context-parallel-2024、composable-cp-2026、lightning-cp-2026、autosp-2026

### 2. 长序列激活、重计算与显存（`sys.train.longctx.memory`）
- 文件：`src/content/handbook/systems/train/longctx/memory.md`
- order：2
- 摘要：估算长序列激活与注意力中间量，比较全量/选择性重计算、FlashAttention 分块、offload 与 CP 对峰值显存的影响，并给出容量规划方法。
- 必须覆盖的要点：
  - 注意力 O(L²) 中间量为何不能物化，FlashAttention 分块如何把显存降到 O(L)
  - 逐层检查点、√L 分段检查点与选择性重计算的显存—重算权衡
  - CP 后每卡 KV/激活分片与 all-gather 缓冲的显存核算
  - CP+PP 的微批大小、激活峰值与流水线气泡耦合
  - 用显存公式反推最大序列长度、微批与并行度
- 绑定来源 ID：selective-activation-recompute、ring-attention、deepspeed-ulysses、llama3-2024、flashattention-3

### 3. 长上下文数据、packing 与课程（`sys.train.longctx.curriculum`）
- 文件：`src/content/handbook/systems/train/longctx/curriculum.md`
- order：3
- 摘要：讲长序列数据构建、packing 与文档边界、长度课程与长上下文 mid-training 的数据系统实现，以及如何避免短序列能力回退。
- 必须覆盖的要点：
  - 长序列 packing 与 attention mask：跨文档隔离与位置重置
  - 文档边界、样本截断与数据配比对有效长度的决定作用
  - 长度课程/退火与长上下文 mid-training 阶段的安排
  - 长上下文评测集与短序列能力回退的检测
  - 流式加载、分片与断点续训在长序列下的实现细节
- 绑定来源 ID：packing-2021、llama3-2024、nsp-2026、context-parallel-2024、streaming-docs

### 4. 长上下文吞吐与成本核算（`sys.train.longctx.throughput`）
- 文件：`src/content/handbook/systems/train/longctx/throughput.md`
- order：4
- 摘要：核算长上下文训练的 FLOPs（含注意力 L² 项）、通信、重算与 tokens/s，对比 CP/TP/PP 组合与不同长度下的成本，并解释 MFU/goodput 口径。
- 必须覆盖的要点：
  - 线性层 FLOPs 与注意力 L² 项的占比随序列长度的变化
  - CP 通信与重算对步时间、MFU 与扩展效率的影响
  - 长上下文训练的显存约束如何迫使重计算/CP 组合
  - 长度—成本曲线与容量规划：每 token 成本随长度上升的来源
  - 2024–2026 系统报告的对比口径：模型、序列长度、并行度与精度
- 绑定来源 ID：context-parallel-2024、autosp-2026、basp-2026、llama3-2024、megascale

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ring-attention` · paper · 2023 · Ring Attention with Blockwise Transformers for Near-Infinite Context — Liu et al.；同行评议（ICLR 2024）；序列维分块与通信重叠 https://arxiv.org/abs/2310.01889
- `deepspeed-ulysses` · paper · 2023 · DeepSpeed Ulysses: System Optimizations for Enabling Training of Extreme Long Sequence Transformer Models — Jacobs et al.；预印本；以 all-to-all 实现序列并行 https://arxiv.org/abs/2309.14509
- `selective-activation-recompute` · paper · 2022 · Reducing Activation Recomputation in Large Transformer Models — Korthikanti et al.；同行评议（MLSys 2023）；序列并行与选择性激活重计算 https://arxiv.org/abs/2205.05198
- `context-parallel-2024` · paper · 2024 · Context Parallelism for Scalable Million-Token Inference — Amy Yang, Jingyi Yang, Aya Ibrahim et al.；Context Parallelism：百万 token 级训练/推理的上下文并行 https://arxiv.org/abs/2411.01783
- `composable-cp-2026` · paper · 2026 · Composable and Exact Context Parallelism for Million-Token LLM Training — Honghao Ma, Hengmao Zhang；可组合且精确的百万 token 上下文并行 https://arxiv.org/abs/2612.28227
- `autosp-2026` · paper · 2026 · AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism — Ahan Gupta, Zhihao Wang, Neel Dani et al.；AutoSP：基于编译器的自动序列并行 https://arxiv.org/abs/2604.27089
- `lightning-cp-2026` · paper · 2026 · Lightning Context Parallel — Aryan V S, Guande He, Tianpei Gu et al.；Lightning Context Parallel 低开销上下文并行 https://arxiv.org/abs/2612.04363
- `nsp-2026` · paper · 2026 · NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism — Yi'ou Wang, Xiaoyang Li, Yijie Zheng et al.；NSP：变长 LLM 训练的嵌套序列并行 https://arxiv.org/abs/2609.22755
- `basp-2026` · paper · 2026 · BASP: Communication-Efficient Batch-Aware Sequence Parallelism for LLM Training — Bigyan Ghimire, Jon C. Calhoun；BASP：批次感知的通信高效序列并行 https://arxiv.org/abs/2609.03151
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `packing-2021` · paper · 2021 · Efficient Sequence Packing without Cross-contamination: Accelerating Large Language Models without Impacting Performance — Krell et al.；预印本；序列拼接打包与跨样本污染问题 https://arxiv.org/abs/2107.02027

单元绑定来源：
- `autosp-2026` · paper · 2026 · AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism — Ahan Gupta, Zhihao Wang, Neel Dani et al.；AutoSP：基于编译器的自动序列并行 https://arxiv.org/abs/2604.27089
- `basp-2026` · paper · 2026 · BASP: Communication-Efficient Batch-Aware Sequence Parallelism for LLM Training — Bigyan Ghimire, Jon C. Calhoun；BASP：批次感知的通信高效序列并行 https://arxiv.org/abs/2609.03151
- `composable-cp-2026` · paper · 2026 · Composable and Exact Context Parallelism for Million-Token LLM Training — Honghao Ma, Hengmao Zhang；可组合且精确的百万 token 上下文并行 https://arxiv.org/abs/2612.28227
- `context-parallel-2024` · paper · 2024 · Context Parallelism for Scalable Million-Token Inference — Amy Yang, Jingyi Yang, Aya Ibrahim et al.；Context Parallelism：百万 token 级训练/推理的上下文并行 https://arxiv.org/abs/2411.01783
- `deepspeed-ulysses` · paper · 2023 · DeepSpeed Ulysses: System Optimizations for Enabling Training of Extreme Long Sequence Transformer Models — Jacobs et al.；预印本；以 all-to-all 实现序列并行 https://arxiv.org/abs/2309.14509
- `flashattention-3` · paper · 2024 · FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision — Shah et al.；预印本；面向 Hopper 的异步指令与 FP8 低精度设计 https://arxiv.org/abs/2407.08608
- `lightning-cp-2026` · paper · 2026 · Lightning Context Parallel — Aryan V S, Guande He, Tianpei Gu et al.；Lightning Context Parallel 低开销上下文并行 https://arxiv.org/abs/2612.04363
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `nsp-2026` · paper · 2026 · NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism — Yi'ou Wang, Xiaoyang Li, Yijie Zheng et al.；NSP：变长 LLM 训练的嵌套序列并行 https://arxiv.org/abs/2609.22755
- `packing-2021` · paper · 2021 · Efficient Sequence Packing without Cross-contamination: Accelerating Large Language Models without Impacting Performance — Krell et al.；预印本；序列拼接打包与跨样本污染问题 https://arxiv.org/abs/2107.02027
- `ring-attention` · paper · 2023 · Ring Attention with Blockwise Transformers for Near-Infinite Context — Liu et al.；同行评议（ICLR 2024）；序列维分块与通信重叠 https://arxiv.org/abs/2310.01889
- `selective-activation-recompute` · paper · 2022 · Reducing Activation Recomputation in Large Transformer Models — Korthikanti et al.；同行评议（MLSys 2023）；序列并行与选择性激活重计算 https://arxiv.org/abs/2205.05198
- `streaming-docs` · docs · 2025 · MosaicML Streaming documentation — MosaicML Team；官方文档（一手）；分片流式数据集与断点续传 https://docs.mosaicml.com/projects/streaming/en/stable/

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
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
