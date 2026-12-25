# 写作简报 · 专用加速器与互联

- 主题 ID：`sys.hw.accelerators`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/accelerators.md`
- 单元目录：`src/content/handbook/systems/hw/accelerators/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.hw.gpu, fnd.eng.networks
- 相关主题：sys.train.communication, sys.inf.distributed, sys.hw.storage
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

围绕 TPU/Trainium/Trillium/Ironwood 与 wafer-scale/LPU 等专用加速器，以及 NVLink/NVSwitch/NVL72、InfiniBand/RoCE/Ultra Ethernet 与 CXL 等互联，讨论加速器如何针对矩阵与稀疏负载定制数据通路，以及多卡拓扑、带宽与协议如何成为分布式训练与推理的瓶颈。

## 本模块知识单元（按顺序写独立文件）

### 1. TPU 与脉动阵列（`sys.hw.accelerators.tpu`）
- 文件：`src/content/handbook/systems/hw/accelerators/tpu.md`
- order：1
- 摘要：TPU 以脉动阵列和片上统一缓冲区为核心，面向大规模矩阵乘与嵌入查表；从推理专用 TPUv1 到支持 bfloat16、光互联与 SparseCore 的 TPUv4，展现了专用数据通路的演进路径。
- 必须覆盖的要点：
  - TPUv1 用 256x256 8-bit 脉动阵列做推理，权重驻留片上以减少访存
  - TPUv4 采用光电路交换机（OCS）实现可重构 3D 环面拓扑，支持故障绕行与拓扑重配
  - 支持 bfloat16（TPUv2 起）与 SparseCore 处理嵌入查表，缓解稀疏访问
  - 与 GPU 相比，TPU 依赖 XLA 静态编译与确定性数据流，编程灵活度更受限
  - TPUv5e/v5p、Trillium（v6e）与 Ironwood（v7）延续 ICI 环面 + OCS 路线；AWS Trainium/Inferentia、Groq LPU、Cerebras wafer-scale 与 SambaNova SN40L 代表不同数据流与容量取舍
- 绑定来源 ID：tpu-original、tpu-v4、ironwood-blog、ai-hw-survey-2026、trainium-page、sambanova-sn40l-2024

### 2. NVLink 与 NVSwitch（`sys.hw.accelerators.nvlink`）
- 文件：`src/content/handbook/systems/hw/accelerators/nvlink.md`
- order：2
- 摘要：NVLink 提供 GPU 间高带宽点对点互联，NVSwitch 将其扩展为单节点内全互联；这使张量并行等强通信模式留在机内高带宽域，并改变并行映射与通信库的拓扑假设。
- 必须覆盖的要点：
  - NVLink 代际带宽：A100（NVLink 3）约 600 GB/s、H100（NVLink 4）约 900 GB/s、Blackwell（NVLink 5）约 1,800 GB/s、Vera Rubin（NVLink 6，preliminary）约 3,000 GB/s（双向/GPU，官方页口径）
  - NVSwitch 实现单节点 8 卡全互联，任意 GPU 对可直接以 NVLink 带宽通信
  - 机内 NVLink 域与机间 InfiniBand 域带宽相差约一个数量级，TP 通常限制在机内
  - 通信库按拓扑选择 NVLink/P2P 或网络路径，NCCL 会构建 ring/tree 通道
  - NVSwitch 将 8 卡全互联扩展为 NVL72 单域（聚合 130 TB/s，6 代 216 TB/s preliminary），把 scale-up 域从机内 8 卡扩展到 72 卡
- 绑定来源 ID：nvlink-page、hopper-blog、blackwell-blog

### 3. InfiniBand、RoCE 与 RDMA（`sys.hw.accelerators.rdma`）
- 文件：`src/content/handbook/systems/hw/accelerators/rdma.md`
- order：3
- 摘要：多机扩展依赖 RDMA 网络：GPUDirect RDMA 让网卡直接读写 GPU 显存、绕过 CPU 拷贝；InfiniBand 提供高带宽低延迟与在网计算，是万卡集群的常见选择，RoCE 则在以太网上承载 RDMA。
- 必须覆盖的要点：
  - RDMA 通过 verbs/queue pair 实现用户态单边读写，直接访问远端内存
  - GPUDirect RDMA 允许 IB 网卡直接访问 GPU HBM，减少主机内存中转与延迟
  - InfiniBand 采用自适应路由与拥塞控制，支持 400G/800G 端口与在网计算
  - RoCEv2 部署成本较低，但需无损网络（PFC/ECN）保障，否则丢包导致重传抖动
  - UEC 1.0/1.1 以开放以太网承载 AI 网络，CXL 提供内存扩展/池化；GPUDirect RDMA 针对 NIC↔GPU HBM，GPUDirect Storage 针对存储↔GPU HBM，二者不要混淆
- 绑定来源 ID：infiniband-page、rdma-docs、uec-spec、cxl-consortium

### 4. 集群拓扑与通信域（`sys.hw.accelerators.topology`）
- 文件：`src/content/handbook/systems/hw/accelerators/topology.md`
- order：4
- 摘要：万卡训练的性能取决于把通信模式匹配到物理拓扑：节点内 NVLink/NVSwitch、节点间 InfiniBand 多层 fat-tree 或 rail-optimized 网络，以及机架与轨道划分都会影响集合通信与专家路由代价。
- 必须覆盖的要点：
  - Llama 3 的 24K H100 RoCE 集群采用三层 Clos 网络（每 pod 3,072 GPU，405B 预训练最多使用其中 16K 卡），并配合拓扑感知的 rank 划分
  - TP 映射到节点内 NVLink 域、DP 跨节点、PP 与 EP 需按流量特征放置
  - 网络超额订阅比、拓扑感知 rank 映射与 NCCL 通道数共同影响集合通信带宽
  - MegaScale 等系统用多平面网络与拓扑感知调度降低长尾与拥塞
- 绑定来源 ID：llama3-2024、megascale

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `tpu-original` · paper · 2017 · In-Datacenter Performance Analysis of a Tensor Processing Unit — Jouppi et al.；同行评议（ISCA 2017）；TPUv1 脉动阵列与推理部署 https://arxiv.org/abs/1704.04760
- `tpu-v4` · paper · 2023 · TPU v4: An Optically Reconfigurable Supercomputer for Machine Learning with Hardware Support for Embeddings — Jouppi et al.；同行评议（ISCA 2023）；光电路可重构拓扑与 SparseCore https://arxiv.org/abs/2304.01433
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `nvlink-page` · docs · 2025 · NVIDIA NVLink — NVIDIA；官方产品文档（一手） https://www.nvidia.com/en-us/data-center/nvlink/
- `ai-hw-survey-2026` · survey · 2026 · AI Hardware Accelerators for Large Language Models: Architectures and the Memory Wall — Siddharth Patel, Rohit Singh；LLM AI 硬件加速器体系结构与内存墙综述 https://arxiv.org/abs/2608.28048
- `trainium-page` · docs · 2026 · AWS Trainium — AWS；AWS 官方页：Trainium2/3/4 规格与 Neuron 软件栈 https://aws.amazon.com/machine-learning/trainium/
- `uec-spec` · standard · 2025 · Ultra Ethernet Consortium Specification — Ultra Ethernet Consortium；UEC 1.0/1.1 规范官网：面向 AI/HPC 的开放以太网互联 https://ultraethernet.org/

单元绑定来源：
- `ai-hw-survey-2026` · survey · 2026 · AI Hardware Accelerators for Large Language Models: Architectures and the Memory Wall — Siddharth Patel, Rohit Singh；LLM AI 硬件加速器体系结构与内存墙综述 https://arxiv.org/abs/2608.28048
- `blackwell-blog` · blog · 2026 · NVIDIA Blackwell Architecture — NVIDIA；官方架构页：Blackwell/Blackwell Ultra、FP4、Transformer Engine、GB200 NVL72 https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- `cxl-consortium` · standard · 2026 · Compute Express Link (CXL) Consortium — CXL Consortium；CXL 规范官网：内存扩展、池化与一致性互联 https://computeexpresslink.org/
- `hopper-blog` · blog · 2022 · NVIDIA Hopper Architecture In-Depth — NVIDIA Technical Blog；工程博客（一手） https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- `infiniband-page` · docs · 2025 · NVIDIA InfiniBand Networking — NVIDIA；官方产品文档（一手） https://www.nvidia.com/en-us/networking/products/infiniband/
- `ironwood-blog` · blog · 2025 · Ironwood: The first Google TPU for the age of inference — Google；Google TPU v7（Ironwood）官方介绍 https://blog.google/products/google-cloud/ironwood-tpu-age-of-inference/
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `megascale` · paper · 2024 · MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs — Jiang et al.；同行评议（NSDI 2025）；万卡训练稳定性、慢卡定位与 MFU 工程 https://arxiv.org/abs/2402.15627
- `nvlink-page` · docs · 2025 · NVIDIA NVLink — NVIDIA；官方产品文档（一手） https://www.nvidia.com/en-us/data-center/nvlink/
- `rdma-docs` · docs · 2025 · NVIDIA RDMA Aware Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/networking/display/rdmaawareprogrammingv17
- `sambanova-sn40l-2024` · paper · 2024 · SambaNova SN40L: Scaling the AI Memory Wall with Dataflow and Composition of Experts — Raghu Prabhakar, Ram Sivaramakrishnan, Darshan Gandhi et al.；数据流 + 组合专家加速器，面向内存墙的专用设计 https://arxiv.org/abs/2405.07518
- `tpu-original` · paper · 2017 · In-Datacenter Performance Analysis of a Tensor Processing Unit — Jouppi et al.；同行评议（ISCA 2017）；TPUv1 脉动阵列与推理部署 https://arxiv.org/abs/1704.04760
- `tpu-v4` · paper · 2023 · TPU v4: An Optically Reconfigurable Supercomputer for Machine Learning with Hardware Support for Embeddings — Jouppi et al.；同行评议（ISCA 2023）；光电路可重构拓扑与 SparseCore https://arxiv.org/abs/2304.01433
- `trainium-page` · docs · 2026 · AWS Trainium — AWS；AWS 官方页：Trainium2/3/4 规格与 Neuron 软件栈 https://aws.amazon.com/machine-learning/trainium/
- `uec-spec` · standard · 2025 · Ultra Ethernet Consortium Specification — Ultra Ethernet Consortium；UEC 1.0/1.1 规范官网：面向 AI/HPC 的开放以太网互联 https://ultraethernet.org/

## 技术演进上下文

- 阶段「问题背景」：深度学习以大规模矩阵乘与注意力为主，CPU 的标量核心和通用内存层次难以提供足够吞吐；研究者把 GPU 用于训练，并需要解释为何不同算子在相同硬件上性能相差数倍，性能建模与专用硬件由此进入视野。（局限：早期讨论停留在单卡峰值算力，忽视了显存容量、带宽与多卡通信对实际任务的约束。）
- 阶段「早期方法」：CUDA 编程模型与 cuBLAS/cuDNN 让开发者直接编排线程与共享内存；Google 的 TPUv1 用脉动阵列验证推理专用路线；手写 GEMM 与卷积内核成为性能优化的主要手段，性能剖析依赖计时与计数器。（局限：手写内核门槛高、可移植性差，且早期 GPU 缺少低精度矩阵单元与大容量高带宽显存。）
- 阶段「核心瓶颈」：模型规模与序列长度增长后，注意力 O(n²) 显存、HBM 带宽、内核启动开销与跨节点互联带宽依次成为瓶颈；数据加载与存储层次也会让 GPU 周期性空转，算力峰值与有效吞吐差距拉大。（局限：这些瓶颈分属内存、计算、通信与 I/O 不同层次，单点优化常把压力转移到下一层。）
- 阶段「技术突破」：FlashAttention 用分块与重计算减少 HBM 读写，Tensor Core 与 BF16/FP8 提升矩阵吞吐，NVLink/NVSwitch 与 InfiniBand/RDMA 把强通信留在高带宽域；这些工作把系统从算力受限推进到互联与访存协同优化。（局限：低精度与重计算引入数值稳定性和额外计算代价，拓扑感知编程也提高了软件栈复杂度。）
- 阶段「方法分化」：路线分化为通用 GPU 加灵活编译栈（CUDA、Triton、torch.compile/Inductor）与专用加速器加静态编译（TPU/XLA）两类；训练偏好大矩阵吞吐与低精度，推理更关注带宽、KV 与延迟，优化目标进一步分离。（局限：两条路线在可编程性、模型覆盖速度与极限效率之间取舍，迁移成本高且生态割裂。）
- 阶段「当前主流」：当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。（局限：主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）
- 阶段「开放问题」：开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。（局限：这些问题跨越硬件、编译与测量方法，需要可复现基准与开放数据支撑，现有结论常依赖厂商配置。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：进阶 · 数据管线工程与吞吐
- 强化学习工程师（`rl`）：先修知识
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
