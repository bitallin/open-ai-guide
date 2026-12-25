# 写作简报 · 集合通信与重叠

- 主题 ID：`sys.train.communication`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/communication.md`
- 单元目录：`src/content/handbook/systems/train/communication/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.networks, sys.hw.accelerators, sys.train.parallel
- 相关主题：sys.train.frameworks, sys.train.cluster, sys.inf.distributed
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

分布式训练性能由集合通信决定：AllReduce、AllGather、ReduceScatter、All-to-All 在不同并行维度搬运参数、梯度、激活与 token；优化包括 Ring/Tree 算法、拓扑感知通道、压缩、分桶以及计算-通信重叠。

## 本模块知识单元（按顺序写独立文件）

### 1. AllReduce、AllGather 与 ReduceScatter（`sys.train.communication.collectives`）
- 文件：`src/content/handbook/systems/train/communication/collectives.md`
- order：1
- 摘要：集合通信把多卡同步抽象为标准原语：AllReduce 汇总梯度、AllGather 收集分片参数、ReduceScatter 求部分和并分散输出；Ring 算法用 2(N-1) 步实现接近带宽上限的吞吐。
- 必须覆盖的要点：
  - Ring AllReduce 分 reduce-scatter 与 all-gather 两阶段，每卡发送约 2(N-1)/N 倍数据量
  - Tree 算法延迟更低，适合小消息或网络层次化拓扑
  - 对 N 卡 ring，AllReduce 每卡约 2(N-1)/N × 数据量；ZeRO-3/FSDP 每步约 3× 模型字节，ZeRO-2 约 2×；All-to-All 通信量随路由与容量因子变化
  - All-to-All 用于 MoE token 路由与序列并行，对网络 bisection 带宽敏感
- 绑定来源 ID：nccl-docs、horovod、zero-pp

### 2. 计算-通信重叠（`sys.train.communication.overlap`）
- 文件：`src/content/handbook/systems/train/communication/overlap.md`
- order：2
- 摘要：把通信拆成细粒度分块并与反向计算交错，可以隐藏 AllReduce 与参数 AllGather 的延迟；典型方法包括梯度分桶、逐层通信与异步预取，但需避免共享 SM 与带宽的资源竞争。
- 必须覆盖的要点：
  - DDP 将梯度按 bucket 分桶，桶就绪即启动 AllReduce 并与后续反向重叠
  - 流水线并行中 1F1B 把发送/接收与计算排布，交错调度减少气泡
  - TP 的 AllReduce 延迟敏感，常通过融合通信或减少同步次数优化
  - 重叠会占用 SM 与内存带宽，可能拖慢计算，需要实测权衡
- 绑定来源 ID：megatron-scale、nccl-docs、dmodel-2026

### 3. 通信域与拓扑感知调度（`sys.train.communication.topology`）
- 文件：`src/content/handbook/systems/train/communication/topology.md`
- order：3
- 摘要：NCCL 等库根据 PCIe/NVLink/InfiniBand 拓扑构建 ring/tree 通道，并把 rank 映射到物理位置；跨 rail 或跨节点流量若映射不当会造成拥塞与长尾，因此并行维需匹配网络层次。
- 必须覆盖的要点：
  - NCCL 基于探测拓扑选择 ring/tree/NVLS 等算法与 P2P/IB 传输；NVLS multicast 与 SHARP 需硬件/插件支持，是否启用取决于配置与版本
  - NCCL_TOPO_FILE 可自定义拓扑，集群调度需保证同一作业 GPU 邻近
  - rail-optimized 网络中同一 rank 的跨节点通信走同一 rail，减少跳数
  - 网络自适应路由、拥塞控制与多平面设计影响大规模 AllReduce 的尾延迟
- 绑定来源 ID：llama3-2024、nccl-docs

### 4. 通信压缩与低精度同步（`sys.train.communication.compression`）
- 文件：`src/content/handbook/systems/train/communication/compression.md`
- order：4
- 摘要：在带宽受限集群中，用 FP16/BF16、FP8、量化、稀疏化或误差反馈压缩梯度与参数通信；ZeRO++ 用层级分片与量化降低跨节点 AllGather/ReduceScatter 流量。
- 必须覆盖的要点：
  - 相对 FP32 基线，BF16 通信减半，但在 BF16 训练中属默认口径；量化、稀疏与误差反馈才是在 BF16 基础上进一步压缩
  - 1-bit/8-bit 梯度量化配合误差反馈保持收敛，压缩率越高噪声越大
  - ZeRO++ 用 qwZ（权重量化 AllGather）、hpZ（层级分区）与 qgZ（梯度量化 ReduceScatter）降低跨节点流量；还有 4-bit TP 通信与激活压缩等新路线
  - 压缩收益取决于网络是否真的带宽受限，需与通信重叠结合评估
- 绑定来源 ID：zero-pp、zero、echo-4bit-tp-2026、ep-activation-compression-2026

### 5. NCCL 传输层、NVLS/SHARP 与 NVSHMEM（`sys.train.communication.transport`）
- 文件：`src/content/handbook/systems/train/communication/transport.md`
- order：5
- 摘要：讲 NCCL 的算法/协议/拓扑选择，NVSwitch/NVLS 多播、SHARP 网内归约与 NVSHMEM 单边通信，补齐「拓扑感知」的实现层，并说明围栏/持久内核通信如何与计算重叠。
- 必须覆盖的要点：
  - NCCL ring/tree/NVLS 算法与 NCCL_ALGO/PROTO/TOPO 等调优参数
  - NVLS multicast 与 SHARP 需要硬件/插件支持，并非自动启用的默认路径
  - NVSHMEM 的 GPU 发起单边通信与低延迟 all-to-all
  - rail-optimized/multi-rail 网络、拥塞与拓扑感知 rank 映射
  - 持久内核/设备侧通信与计算重叠对 SM 与带宽的争用
- 绑定来源 ID：nccl-docs、nvshmem-docs、megascale、llama3-2024、kosmos-2026、fsdp-comm-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `nccl-docs` · docs · 2025 · NVIDIA NCCL User Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/
- `horovod` · paper · 2018 · Horovod: fast and easy distributed deep learning in TensorFlow — Sergeev et al.；预印本；Ring-AllReduce 数据并行工程 https://arxiv.org/abs/1802.05799
- `zero-pp` · paper · 2023 · ZeRO++: Extremely Efficient Collective Communication for Giant Model Training — Wang et al.；预印本；层级分片与量化通信降低 AllGather 流量 https://arxiv.org/abs/2306.10209
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP

单元绑定来源：
- `dmodel-2026` · paper · 2026 · DModel: Scheduling Communication-Computation Overlap for Hybrid-Parallel Foundation Model Training — Zhixin Wang, Junwei Chen, Lantian Zhang et al.；混合并行基础模型训练的通信-计算重叠调度 https://arxiv.org/abs/2612.15224
- `echo-4bit-tp-2026` · paper · 2026 · Echo: Error-Compensated 4-Bit Tensor-Parallel Communication for LLM Training and Inference — Xingyu Xie, Xiaoyong Xie, Zhouchen Lin et al.；带误差补偿的 4-bit 张量并行通信 https://arxiv.org/abs/2610.14277
- `ep-activation-compression-2026` · paper · 2026 · Communicate the Change: Efficient Expert Parallelism via Activation Compression — Fengyuan Liu, Jay Gala, Siva Reddy et al.；通过激活压缩降低专家并行通信 https://arxiv.org/abs/2611.22215
- `fsdp-comm-2026` · paper · 2026 · The Endgame of FSDP Communication: Layout-Aware Collectives on Copy Engines, RDMA, and NVSwitch — Zejian Wang, Yifan Zhao, Kaihui Ren et al.；FSDP 通信终局：Copy Engine/RDMA/NVSwitch 上的布局感知集合通信 https://arxiv.org/abs/2610.38228
- `horovod` · paper · 2018 · Horovod: fast and easy distributed deep learning in TensorFlow — Sergeev et al.；预印本；Ring-AllReduce 数据并行工程 https://arxiv.org/abs/1802.05799
- `kosmos-2026` · paper · 2026 · KOSMOS: Self-scheduling Persistent Kernels for Communication-Compute Overlap — Alexander Magro, Aristotle Martin, Ye Wang et al.；自调度持久内核实现通信-计算重叠 https://arxiv.org/abs/2611.07477
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `megatron-scale` · paper · 2021 · Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM — Narayanan et al.；同行评议（SC 2021）；TP+PP+DP 组合、气泡与 MFU 分析 https://arxiv.org/abs/2104.04473
- `nccl-docs` · docs · 2025 · NVIDIA NCCL User Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/
- `nvshmem-docs` · docs · 2025 · NVSHMEM — NVIDIA；GPU 发起的单边通信与 NVSHMEM 资料 https://developer.nvidia.com/nvshmem
- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054
- `zero-pp` · paper · 2023 · ZeRO++: Extremely Efficient Collective Communication for Giant Model Training — Wang et al.；预印本；层级分片与量化通信降低 AllGather 流量 https://arxiv.org/abs/2306.10209

## 技术演进上下文

- 阶段「理论基础」：并行策略的划分（数据、张量、流水线、序列、专家）、集合通信的通信量下界、流水线气泡公式与显存占用模型，为系统设计提供可计算的取舍框架，也解释为何通信与显存互为因果。（局限：理论模型通常假设同构硬件与均匀网络，难以覆盖真实集群的拓扑差异与频繁故障。）
- 阶段「早期方法」：Horovod 把 Ring-AllReduce 数据并行工程化，Megatron-LM 用张量并行切分单层，GPipe 用微批流水线切分模型层；这些早期框架证明了多卡训练超大参数模型的可行性，并暴露出显存与气泡问题。（局限：显存仍需复制完整优化器状态，流水线气泡大，且并行维度的组合依赖人工设计。）
- 阶段「核心瓶颈」：优化器状态与激活带来显存墙，跨节点 AllReduce 带来通信墙，流水线气泡与数据加载让 GPU 空转；万卡规模下硬件故障与慢卡进一步拉低有效算力，系统进入多瓶颈并存阶段。（局限：各瓶颈相互耦合，压缩通信会增加计算，减少显存会增加重算，局部优化容易顾此失彼。）
- 阶段「技术突破」：ZeRO/FSDP 分片优化器状态、梯度与参数并支持 CPU/NVMe offload，激活检查点与选择性重计算以算力换显存，1F1B 流水线与拓扑感知集合通信降低气泡和带宽浪费，使千亿级模型训练成为常规工程。（局限：分片与重计算带来额外通信与算力开销，offload 受 PCIe 带宽和 CPU 算力限制。）
- 阶段「当前主流」：当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。（局限：万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 强化学习工程师（`rl`）：进阶 · 训练并行与系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统
- Agent Infra 工程师（`agent-infra`）：进阶 · 分布式存储与调度

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
