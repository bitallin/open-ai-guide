# 写作简报 · 存储层次与数据供给

- 主题 ID：`sys.hw.storage`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/storage.md`
- 单元目录：`src/content/handbook/systems/hw/storage/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.hw.gpu, fnd.eng.os
- 相关主题：sys.train.data, sys.hw.accelerators, sys.inf.kv, sys.inf.edge
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从 GPU HBM、CPU 内存、NVMe 到对象存储，训练与推理的数据供给需要与计算节拍匹配；页缓存、分片流式读取、预取与压缩决定 GPU 是否会因等待数据空转，也是 offload 方案的基础。

## 本模块知识单元（按顺序写独立文件）

### 1. 存储层次与带宽/容量权衡（`sys.hw.storage.hierarchy`）
- 文件：`src/content/handbook/systems/hw/storage/hierarchy.md`
- order：1
- 摘要：存储按容量与带宽、延迟形成金字塔：寄存器/共享内存、HBM、CPU DRAM、NVMe 与远端对象存储；训练检查点与推理 KV/权重 offload 都在利用低层容量换取高层带宽。
- 必须覆盖的要点：
  - HBM 带宽高但容量有限；CPU DRAM 容量大但经 PCIe/CXL 带宽低约一个数量级
  - 单盘 NVMe 顺序读数 GB/s、多盘可聚合到数十 GB/s，随机小块 IOPS 受限；CXL 内存池与 GPUDirect Storage 扩展了容量与直通路径
  - ZeRO-Infinity 将优化器状态与参数卸载到 CPU/NVMe，突破单卡显存墙
  - offload 收益取决于计算与搬运重叠，否则 PCIe 成为新瓶颈
- 绑定来源 ID：zero-infinity、ai-memory-wall、gpudirect-storage-docs、cxl-consortium

### 2. 数据加载管线与预取（`sys.hw.storage.dataloading`）
- 文件：`src/content/handbook/systems/hw/storage/dataloading.md`
- order：2
- 摘要：训练数据管线由存储读取、解码、增强、tokenize 与打包组成，需要多 worker 并行、预取与异步传输；若供给速度低于 GPU 消费速度，GPU 利用率会周期性跌落。
- 必须覆盖的要点：
  - DataLoader 多进程 worker、pin_memory 与异步 H2D 拷贝隐藏 I/O 与预处理
  - 顺序读取大分片优于海量小文件随机读，避免元数据瓶颈
  - 预取深度与 worker 数需匹配 GPU 步时间，过多 worker 会争用 CPU/内存
  - FFCV 等紧凑格式通过批量解码缓解数据加载瓶颈
- 绑定来源 ID：pytorch-data-docs、ffcv

### 3. 分片、流式与 WebDataset 格式（`sys.hw.storage.sharding`）
- 文件：`src/content/handbook/systems/hw/storage/sharding.md`
- order：3
- 摘要：把数据集切成固定大小的 tar/MDS 分片并按节点/rank 流式读取，可在不一次性装载全量语料的前提下获得高吞吐、可恢复且确定性的数据顺序。
- 必须覆盖的要点：
  - WebDataset 以 tar 分片组织样本，文件名作为 key 对齐多模态样本
  - 按 rank/world_size 划分分片并在 epoch 间打乱分片顺序，兼顾负载均衡
  - MosaicML Streaming 将样本编码为可分片流式加载的格式并支持断点续传
  - 分片大小需平衡顺序读吞吐、并行度与故障恢复粒度
- 绑定来源 ID：webdataset-repo、streaming-docs

### 4. 缓存、打包与预取调度（`sys.hw.storage.caching`）
- 文件：`src/content/handbook/systems/hw/storage/caching.md`
- order：4
- 摘要：在显存与内存之间做页缓存与 LRU/LFU 淘汰，在数据侧做 token packing 减少 padding，并在训练中让检查点写入与计算重叠，都是存储层次优化的具体落点。
- 必须覆盖的要点：
  - 本单元聚焦 OS page cache、检查点暂存与预取/淘汰调度；token packing 属于数据管线（sys.train.data），KV 缓存管理属于推理系统（sys.inf.kv / sys.inf.kvcache）
  - OS page cache 与显存 KV 缓存管理影响 offload 推理的命中率
  - 检查点先写本地 NVMe 再异步上传对象存储，缩短训练停顿
  - 缓存策略需权衡命中率、内存占用与多租户公平性
- 绑定来源 ID：streaming-docs、dolma-2024

### 5. GPUDirect Storage、CXL 与分层 I/O（`sys.hw.storage.gds`）
- 文件：`src/content/handbook/systems/hw/storage/gds.md`
- order：5
- 摘要：GPUDirect Storage 在 GPU 显存与 NVMe/文件系统之间建立 DMA 直通路径，绕过主机内存 bounce buffer；结合 CXL 内存池、Grace Hopper 统一内存与 KV/权重 offload，说明存储层级如何改变检查点、模型加载与 KV 分层。
- 必须覆盖的要点：
  - GPUDirect Storage 的 DMA 路径、兼容文件系统/驱动要求，以及与 read()+H2D 的带宽/CPU 占用对比
  - 训练检查点「本地 NVMe 暂存 + 异步上传对象存储」的 I/O 路径
  - CXL 内存扩展/池化与 Grace Hopper 统一页表的容量/带宽/延迟特征
  - KV/权重到 DRAM/SSD 的分层 offload：预取、命中率与一致性
  - 与 O_DIRECT、pin memory、异步拷贝的配合，以及多租户隔离
- 绑定来源 ID：gpudirect-storage-docs、zero-infinity、streaming-docs、loomkv-2026、cxl-consortium、grace-hopper-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `zero-infinity` · paper · 2021 · ZeRO-Infinity: Breaking the GPU Memory Wall for Extreme Scale Deep Learning — Rajbhandari et al.；同行评议（SC 2021）；GPU/CPU/NVMe 层级显存与预取 https://arxiv.org/abs/2104.07857
- `ffcv` · paper · 2023 · FFCV: Accelerating Training by Removing Data Bottlenecks — Leclerc et al.；同行评议（CVPR 2023）；数据加载瓶颈与紧凑格式 https://arxiv.org/abs/2306.12517
- `streaming-docs` · docs · 2025 · MosaicML Streaming documentation — MosaicML Team；官方文档（一手）；分片流式数据集与断点续传 https://docs.mosaicml.com/projects/streaming/en/stable/
- `gpudirect-storage-docs` · docs · 2026 · NVIDIA GPUDirect Storage Overview Guide — NVIDIA；GPU 与存储间的 DMA 直通路径，绕过主机 bounce buffer https://docs.nvidia.com/gpudirect-storage/overview-guide/index.html
- `cxl-consortium` · standard · 2026 · Compute Express Link (CXL) Consortium — CXL Consortium；CXL 规范官网：内存扩展、池化与一致性互联 https://computeexpresslink.org/

单元绑定来源：
- `ai-memory-wall` · survey · 2024 · AI and Memory Wall — Gholami et al.；同行评议（IEEE Micro）；内存墙与带宽受限分析 https://arxiv.org/abs/2403.14123
- `cxl-consortium` · standard · 2026 · Compute Express Link (CXL) Consortium — CXL Consortium；CXL 规范官网：内存扩展、池化与一致性互联 https://computeexpresslink.org/
- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `ffcv` · paper · 2023 · FFCV: Accelerating Training by Removing Data Bottlenecks — Leclerc et al.；同行评议（CVPR 2023）；数据加载瓶颈与紧凑格式 https://arxiv.org/abs/2306.12517
- `gpudirect-storage-docs` · docs · 2026 · NVIDIA GPUDirect Storage Overview Guide — NVIDIA；GPU 与存储间的 DMA 直通路径，绕过主机 bounce buffer https://docs.nvidia.com/gpudirect-storage/overview-guide/index.html
- `grace-hopper-2024` · paper · 2024 · Harnessing Integrated CPU-GPU System Memory for HPC: a first look into Grace Hopper — Gabin Schieffer, Jacob Wahlgren, Jie Ren et al.；Grace Hopper 统一 CPU-GPU 系统内存的早期研究 https://arxiv.org/abs/2407.07850
- `loomkv-2026` · paper · 2026 · LoomKV: Lossless KV Cache Compression from GPU Memory to SSD for LLM Serving — Wentao Zhu, Ziao Sheng, Peng Deng et al.；从 GPU 显存到 SSD 的无损 KV cache 分层压缩 https://arxiv.org/abs/2611.32954
- `pytorch-data-docs` · docs · 2025 · PyTorch DataLoader documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/data.html
- `streaming-docs` · docs · 2025 · MosaicML Streaming documentation — MosaicML Team；官方文档（一手）；分片流式数据集与断点续传 https://docs.mosaicml.com/projects/streaming/en/stable/
- `webdataset-repo` · project · 2025 · WebDataset repository — WebDataset Contributors；开源项目（一手）；tar 分片流式数据格式 https://github.com/webdataset/webdataset
- `zero-infinity` · paper · 2021 · ZeRO-Infinity: Breaking the GPU Memory Wall for Extreme Scale Deep Learning — Rajbhandari et al.；同行评议（SC 2021）；GPU/CPU/NVMe 层级显存与预取 https://arxiv.org/abs/2104.07857

## 技术演进上下文

- 阶段「理论基础」：SIMT 执行模型、寄存器与共享内存层次以及 Roofline 模型构成理论基础：算术强度决定算子受算力还是带宽限制，访存合并与 occupancy 决定延迟隐藏程度；集合通信与拓扑分析则给出多卡扩展的上界。（局限：Roofline 只是上界近似，难以刻画同步、指令发射、分支分化与网络拥塞等真实开销。）
- 阶段「核心瓶颈」：模型规模与序列长度增长后，注意力 O(n²) 显存、HBM 带宽、内核启动开销与跨节点互联带宽依次成为瓶颈；数据加载与存储层次也会让 GPU 周期性空转，算力峰值与有效吞吐差距拉大。（局限：这些瓶颈分属内存、计算、通信与 I/O 不同层次，单点优化常把压力转移到下一层。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：核心阶段 · 量化、投机解码与算子
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 在线系统与记忆
- Agent Infra 工程师（`agent-infra`）：进阶 · 分布式存储与调度
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
