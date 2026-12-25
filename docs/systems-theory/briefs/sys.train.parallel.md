# 写作简报 · 并行策略

- 主题 ID：`sys.train.parallel`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/parallel.md`
- 单元目录：`src/content/handbook/systems/train/parallel/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.networks, core.arch.attention
- 相关主题：sys.train.communication, sys.train.memory, sys.hw.accelerators, sys.train.frameworks
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

大模型训练必须把参数、激活、数据和序列维切分到多卡：DP 复制模型分摊数据流，TP 切分单层矩阵，PP 按层切流水，SP/CP 切序列，EP 切专家；核心挑战是组合这些维度并匹配通信拓扑与显存约束。

## 本模块知识单元（按顺序写独立文件）

### 1. 数据并行（DP / FSDP）（`sys.train.parallel.dp`）
- 文件：`src/content/handbook/systems/train/parallel/dp.md`
- order：1
- 摘要：数据并行让每个副本计算不同微批的梯度再归约；DDP 复制完整参数并 AllReduce 梯度，FSDP/ZeRO 则把参数、梯度与优化器状态分片，用额外 AllGather/ReduceScatter 换取显存。
- 必须覆盖的要点：
  - DDP 每步对梯度做 AllReduce，通信量与参数量成正比，可与反向计算重叠
  - ZeRO/FSDP 将优化器状态、梯度、参数逐级分片，显著降低每卡显存
  - ZeRO-3/FSDP 每步通信约 3× 模型字节（前向 all-gather、反向 all-gather、梯度 reduce-scatter；预取/重算会改变），ZeRO-2 约 2×；需区分 FSDP1/FSDP2 与 HSDP
  - 梯度累积可增大有效批大小并减少同步频率，但增加单步延迟
- 绑定来源 ID：zero、fsdp、megascale、fsdp2-tutorial

### 2. 张量并行（TP）（`sys.train.parallel.tp`）
- 文件：`src/content/handbook/systems/train/parallel/tp.md`
- order：2
- 摘要：张量并行把单个矩阵乘按列/行切到多张卡，每层内部只需 AllReduce；Megatron-LM 将 MLP 与 attention 按隐藏维和注意力头切分，使各卡计算部分输出再归约，适合节点内高带宽互联。
- 必须覆盖的要点：
  - 列并行切权重输出维、行并行切输入维，组合使中间只需一次 AllReduce
  - attention 按注意力头切分 QKV 投影与输出投影，MLP 按隐藏维切分
  - 每个 Transformer 层前向约 2 次 AllReduce（attention 输出投影、MLP 输出投影），反向对应再 2 次；配合 SP 改用 reduce-scatter/all-gather；TP 度需整除注意力头数（GQA 下受 KV 头数约束）
  - TP 度增大可降低单卡参数与激活，但收益受归约开销与效率饱和限制
- 绑定来源 ID：megatron-lm、megatron-scale、megatron-lm-repo、llama3-2024、generalized-tp-2026

### 3. 流水线并行（PP）（`sys.train.parallel.pp`）
- 文件：`src/content/handbook/systems/train/parallel/pp.md`
- order：3
- 摘要：流水线并行按层把模型切到多张卡，并把微批注入流水线以填充气泡；GPipe 同步调度简单但需保存多微批激活，PipeDream/1F1B 交替前反向以减少激活峰值并提升利用率。
- 必须覆盖的要点：
  - GPipe 将小批次拆为微批顺序流过各 stage，步末统一同步梯度
  - 1F1B 调度在稳定阶段交替执行前向与反向，降低激活显存占用
  - GPipe 同步调度的气泡比例约 (p-1)/(m+p-1)；1F1B 与 interleaved 1F1B 的气泡与显存不同，Zero Bubble/DualPipe 进一步拆分前后向以压缩气泡
  - PipeDream 允许权重陈旧（weight staleness），需要版本控制或权重快照等校正手段（2BW 只是其中一种）；异步流水线需评估收敛与一致性
- 绑定来源 ID：gpipe、pipedream、llama3-2024、zero-bubble-pp

### 4. 序列并行与上下文并行（SP / CP）（`sys.train.parallel.sp-cp`）
- 文件：`src/content/handbook/systems/train/parallel/sp-cp.md`
- order：4
- 摘要：长序列训练用序列并行切分激活或沿序列维分块计算注意力，避免单卡存整段激活；序列并行在归一化与 dropout 处切序列维，上下文并行则让注意力跨卡分块交换 KV。
- 必须覆盖的要点：
  - Megatron 序列并行在 RMSNorm/Dropout 处沿序列维切分，配合 TP 减少激活重复
  - Ring Attention 沿序列分块，在传输 KV 块时重叠计算注意力
  - DeepSpeed-Ulysses 用 all-to-all 把序列维转为头维，支持超长序列训练
  - SP 在归一化/Dropout 处沿序列切分以配合 TP；CP 把序列分块到多卡并在注意力中交换 KV（Ring/all-gather/Ulysses），需处理因果掩码负载均衡与 CP 度约束；详见 sys.train.longctx
- 绑定来源 ID：ring-attention、deepspeed-ulysses、context-parallel-2024、llama3-2024

### 5. 专家并行（EP）（`sys.train.parallel.ep`）
- 文件：`src/content/handbook/systems/train/parallel/ep.md`
- order：5
- 摘要：MoE 训练把不同专家放在不同卡，按 token 路由做 all-to-all 通信；专家并行能扩展总参数量而不线性增加单 token 计算，但面临负载不均、通信热点与容量因子设置问题。
- 必须覆盖的要点：
  - 门控网络为每个 token 选择 top-k 专家，token 通过 all-to-all 发送到专家所在卡
  - GShard/Switch/DeepSpeed-MoE 确立专家并行与容量因子；2024–2026 的细粒度/共享专家、无辅助损失均衡、EPLB 与 DeepEP 见 sys.train.moe
  - 负载不均导致专家过载、token 丢弃或长尾等待；可用辅助损失、无辅助损失偏置、冗余专家与 EPLB 重排缓解，详见 sys.train.moe
  - EP 常与 TP/DP 组合，专家放置需匹配节点内与机间带宽
- 绑定来源 ID：gshard、deepspeed-moe、deepseek-v3-2024、deepep-repo、eplb-repo

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `megatron-lm` · paper · 2019 · Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism — Shoeybi et al.；预印本；张量并行（Tensor Parallelism）奠基工作 https://arxiv.org/abs/1909.08053
- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054
- `gpipe` · paper · 2018 · GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism — Huang et al.；同行评议（NeurIPS 2019）；微批流水线并行 https://arxiv.org/abs/1811.06965
- `context-parallel-2024` · paper · 2024 · Context Parallelism for Scalable Million-Token Inference — Amy Yang, Jingyi Yang, Aya Ibrahim et al.；Context Parallelism：百万 token 级训练/推理的上下文并行 https://arxiv.org/abs/2411.01783
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `zero-bubble-pp` · paper · 2023 · Zero Bubble Pipeline Parallelism — Penghui Qi, Xinyi Wan, Guangxing Huang et al.；Zero Bubble 流水线并行调度 https://arxiv.org/abs/2401.10241

单元绑定来源：
- `context-parallel-2024` · paper · 2024 · Context Parallelism for Scalable Million-Token Inference — Amy Yang, Jingyi Yang, Aya Ibrahim et al.；Context Parallelism：百万 token 级训练/推理的上下文并行 https://arxiv.org/abs/2411.01783
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `deepspeed-moe` · paper · 2022 · DeepSpeed-MoE: Advancing Mixture-of-Experts Inference and Training to Power Next-Generation AI Scale — Rajbhandari et al.；同行评议（ICML 2022）；MoE 并行与推理优化 https://arxiv.org/abs/2201.05596
- `deepspeed-ulysses` · paper · 2023 · DeepSpeed Ulysses: System Optimizations for Enabling Training of Extreme Long Sequence Transformer Models — Jacobs et al.；预印本；以 all-to-all 实现序列并行 https://arxiv.org/abs/2309.14509
- `eplb-repo` · project · 2025 · deepseek-ai/EPLB repository — DeepSeek-AI；专家并行负载均衡与冗余专家放置（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/EPLB
- `fsdp` · paper · 2023 · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel — Zhao et al.；同行评议（VLDB 2023）；FSDP 工程设计与大规模经验 https://arxiv.org/abs/2304.11277
- `fsdp2-tutorial` · docs · 2025 · Getting Started with Fully Sharded Data Parallel (FSDP2) — PyTorch Team；FSDP2 官方教程：fully_shard 与 DTensor https://docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html
- `generalized-tp-2026` · paper · 2026 · Generalized Tensor Parallelism: Powering Trillion-Parameter LLM Training at 10+ EFLOP/s — Shiqing Fan, Deepak Narayanan, Jimmy Zhang et al.；万亿参数、10+ EFLOP/s 的广义张量并行 https://arxiv.org/abs/2611.32057
- `gpipe` · paper · 2018 · GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism — Huang et al.；同行评议（NeurIPS 2019）；微批流水线并行 https://arxiv.org/abs/1811.06965
- `gshard` · paper · 2020 · GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding — Lepikhin et al.；同行评议（ICLR 2021）；专家并行与自动分片 https://arxiv.org/abs/2006.16668
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `megatron-lm` · paper · 2019 · Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism — Shoeybi et al.；预印本；张量并行（Tensor Parallelism）奠基工作 https://arxiv.org/abs/1909.08053
- `megatron-lm-repo` · project · 2025 · NVIDIA Megatron-LM repository — NVIDIA；开源项目（一手） https://github.com/NVIDIA/Megatron-LM
- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `pipedream` · paper · 2018 · PipeDream: Fast and Efficient Pipeline Parallel DNN Training — Harlap et al.；同行评议（SOSP 2019）；1F1B 调度与权重陈旧问题 https://arxiv.org/abs/1806.03377
- `ring-attention` · paper · 2023 · Ring Attention with Blockwise Transformers for Near-Infinite Context — Liu et al.；同行评议（ICLR 2024）；序列维分块与通信重叠 https://arxiv.org/abs/2310.01889
- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054
- `zero-bubble-pp` · paper · 2023 · Zero Bubble Pipeline Parallelism — Penghui Qi, Xinyi Wan, Guangxing Huang et al.；Zero Bubble 流水线并行调度 https://arxiv.org/abs/2401.10241

## 技术演进上下文

- 阶段「问题背景」：模型参数量与训练 token 数迅速超出单卡显存与算力，训练必须跨多张 GPU；同时数据规模增大，数据加载与预处理成为不可忽视的供给环节，单机时代的训练栈不再适用。（局限：单卡优化无法线性外推，跨卡后显存、通信与同步开销会抵消增加硬件的收益。）
- 阶段「理论基础」：并行策略的划分（数据、张量、流水线、序列、专家）、集合通信的通信量下界、流水线气泡公式与显存占用模型，为系统设计提供可计算的取舍框架，也解释为何通信与显存互为因果。（局限：理论模型通常假设同构硬件与均匀网络，难以覆盖真实集群的拓扑差异与频繁故障。）
- 阶段「早期方法」：Horovod 把 Ring-AllReduce 数据并行工程化，Megatron-LM 用张量并行切分单层，GPipe 用微批流水线切分模型层；这些早期框架证明了多卡训练超大参数模型的可行性，并暴露出显存与气泡问题。（局限：显存仍需复制完整优化器状态，流水线气泡大，且并行维度的组合依赖人工设计。）
- 阶段「技术突破」：ZeRO/FSDP 分片优化器状态、梯度与参数并支持 CPU/NVMe offload，激活检查点与选择性重计算以算力换显存，1F1B 流水线与拓扑感知集合通信降低气泡和带宽浪费，使千亿级模型训练成为常规工程。（局限：分片与重计算带来额外通信与算力开销，offload 受 PCIe 带宽和 CPU 算力限制。）
- 阶段「前沿探索」：前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。（局限：异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型后训练工程师（`posttraining`）：进阶 · 训练稳定性与基础设施
- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- 多模态算法工程师（`multimodal`）：进阶 · 多模态训练与推理系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 分布式与推理服务基础
- 具身智能算法工程师（`embodied`）：进阶 · 端侧与训练工程

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
