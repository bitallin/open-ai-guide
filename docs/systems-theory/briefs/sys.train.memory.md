# 写作简报 · 显存管理与重计算

- 主题 ID：`sys.train.memory`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/memory.md`
- 单元目录：`src/content/handbook/systems/train/memory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, fnd.dl.training
- 相关主题：sys.train.frameworks, sys.hw.storage, sys.train.efficiency
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

训练显存由参数、梯度、优化器状态与激活构成；ZeRO/FSDP 做状态分片与 offload，激活检查点与选择性重计算用算力换显存，低精度状态与序列并行进一步压缩占用；目标是让模型放得下且不严重牺牲吞吐。

## 本模块知识单元（按顺序写独立文件）

### 1. 混合精度与优化器状态（`sys.train.memory.mixed`）
- 文件：`src/content/handbook/systems/train/memory/mixed.md`
- order：1
- 摘要：混合精度用 BF16/FP16 存储权重与激活、FP32 保存主权重与优化器状态，兼顾数值稳定和显存带宽；FP8 训练进一步压缩前向计算，但需要缩放与格式选择。
- 必须覆盖的要点：
  - BF16 权重 2 + 梯度 2 + FP32 主权重 4 + Adam 一阶/二阶矩 8 = 每参数约 16 字节（不计激活与通信缓冲）；混合精度是显存预算的基线
  - BF16 动态范围接近 FP32，可减少 loss scaling 需求并保持稳定
  - FP8/FP4 训练的格式、缩放与稳定性细节见 sys.hw.precision；本单元只保留字节预算与主权重必要性
  - 低精度保存激活与通信可减带宽，但可能影响收敛与数值稳定性
- 绑定来源 ID：zero、deepseek-v3-2024

### 2. 激活检查点与重计算（`sys.train.memory.activation`）
- 文件：`src/content/handbook/systems/train/memory/activation.md`
- order：2
- 摘要：激活内存随层数、批大小与序列长度增长；检查点只保存部分层输入，反向时重算层内中间结果，以额外前向计算换取显存；√L 分段可把激活降到 O(√L)，选择性重计算则只重算注意力的 QK^T 与 softmax。
- 必须覆盖的要点：
  - 逐层 checkpoint 保存每层输入而不保存层内中间激活，激活显存仍随层数线性增长但常数大幅降低；√L 分段策略可进一步降到 O(√L)，代价约多一次前向（约 33% 计算）
  - 选择性重计算仅重算注意力中的 QK^T 与 softmax，保留 O(N) 激活并减少重算量
  - 重计算与流水线、序列并行叠加时需重新评估峰值显存与气泡
  - 检查点粒度越细越省显存但重算越多，应基于内存预算调参
- 绑定来源 ID：sublinear-memory、selective-activation-recompute、llama3-2024、deepseek-v3-2024

### 3. CPU/NVMe 卸载与层级显存（`sys.train.memory.offload`）
- 文件：`src/content/handbook/systems/train/memory/offload.md`
- order：3
- 摘要：ZeRO-Offload 把优化器状态与梯度搬运到 CPU 计算和存储，ZeRO-Infinity 扩展到 NVMe；通过层级存放与计算-搬运重叠，让显存不足的集群也能训练更大模型，代价是 PCIe 带宽与 CPU 算力。
- 必须覆盖的要点：
  - 把 Adam 状态放 CPU 并在 CPU 上更新，GPU 仅保留参数与当前梯度
  - ZeRO-Infinity 把参数与优化器状态分片到 NVMe，按需预取到 GPU
  - 卸载收益依赖计算与 PCIe 拷贝重叠，否则加速比大幅下降
  - 收益取决于计算/搬运重叠、PCIe 带宽与 CPU 算力，不是普适结论；应用 profiler 验证，并考虑通信与并行组合
- 绑定来源 ID：zero-offload、zero-infinity、deepspeed-docs

### 4. 内存分配、碎片与峰值控制（`sys.train.memory.fragment`）
- 文件：`src/content/handbook/systems/train/memory/fragment.md`
- order：4
- 摘要：显存分配器缓存已释放块以减少 cudaMalloc 开销；长序列与动态形状会产生碎片与峰值抖动，需要梯度累积、微批控制、及时释放中间张量以及 CUDA Graph 预分配。
- 必须覆盖的要点：
  - PyTorch caching allocator 复用显存块，碎片可能造成 OOM 假象
  - 峰值显存由前向激活、反向缓冲、通信缓冲与临时工作区叠加决定
  - 及时删除中间张量只能缓解，结构性方案是分片与重计算
  - CUDA Graph 预分配固定地址，提升小内核启动效率但限制动态形状
  - caching allocator 区分 allocated 与 reserved；expandable_segments:True 可降低碎片，OOM 不一定是真显存不足
- 绑定来源 ID：cuda-guide、zero-infinity

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054
- `selective-activation-recompute` · paper · 2022 · Reducing Activation Recomputation in Large Transformer Models — Korthikanti et al.；同行评议（MLSys 2023）；序列并行与选择性激活重计算 https://arxiv.org/abs/2205.05198
- `zero-offload` · paper · 2021 · ZeRO-Offload: Democratizing Billion-Scale Model Training — Ren et al.；同行评议（ATC 2021）；优化器状态与梯度卸载到 CPU https://arxiv.org/abs/2101.06840
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437

单元绑定来源：
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `deepspeed-docs` · docs · 2025 · DeepSpeed documentation — DeepSpeed Team；官方文档（一手） https://www.deepspeed.ai/
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `selective-activation-recompute` · paper · 2022 · Reducing Activation Recomputation in Large Transformer Models — Korthikanti et al.；同行评议（MLSys 2023）；序列并行与选择性激活重计算 https://arxiv.org/abs/2205.05198
- `sublinear-memory` · paper · 2016 · Training Deep Nets with Sublinear Memory Cost — Chen et al.；预印本；激活检查点（重计算）的经典分析 https://arxiv.org/abs/1604.06174
- `zero` · paper · 2020 · ZeRO: Memory Optimizations Toward Training Trillion Parameter Models — Rajbhandari et al.；同行评议（SC 2020）；优化器状态、梯度与参数分片 https://arxiv.org/abs/1910.02054
- `zero-infinity` · paper · 2021 · ZeRO-Infinity: Breaking the GPU Memory Wall for Extreme Scale Deep Learning — Rajbhandari et al.；同行评议（SC 2021）；GPU/CPU/NVMe 层级显存与预取 https://arxiv.org/abs/2104.07857
- `zero-offload` · paper · 2021 · ZeRO-Offload: Democratizing Billion-Scale Model Training — Ren et al.；同行评议（ATC 2021）；优化器状态与梯度卸载到 CPU https://arxiv.org/abs/2101.06840

## 技术演进上下文

- 阶段「问题背景」：模型参数量与训练 token 数迅速超出单卡显存与算力，训练必须跨多张 GPU；同时数据规模增大，数据加载与预处理成为不可忽视的供给环节，单机时代的训练栈不再适用。（局限：单卡优化无法线性外推，跨卡后显存、通信与同步开销会抵消增加硬件的收益。）
- 阶段「理论基础」：并行策略的划分（数据、张量、流水线、序列、专家）、集合通信的通信量下界、流水线气泡公式与显存占用模型，为系统设计提供可计算的取舍框架，也解释为何通信与显存互为因果。（局限：理论模型通常假设同构硬件与均匀网络，难以覆盖真实集群的拓扑差异与频繁故障。）
- 阶段「核心瓶颈」：优化器状态与激活带来显存墙，跨节点 AllReduce 带来通信墙，流水线气泡与数据加载让 GPU 空转；万卡规模下硬件故障与慢卡进一步拉低有效算力，系统进入多瓶颈并存阶段。（局限：各瓶颈相互耦合，压缩通信会增加计算，减少显存会增加重算，局部优化容易顾此失彼。）
- 阶段「技术突破」：ZeRO/FSDP 分片优化器状态、梯度与参数并支持 CPU/NVMe offload，激活检查点与选择性重计算以算力换显存，1F1B 流水线与拓扑感知集合通信降低气泡和带宽浪费，使千亿级模型训练成为常规工程。（局限：分片与重计算带来额外通信与算力开销，offload 受 PCIe 带宽和 CPU 算力限制。）
- 阶段「前沿探索」：前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。（局限：异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型后训练工程师（`posttraining`）：进阶 · 训练稳定性与基础设施
- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- 多模态算法工程师（`multimodal`）：进阶 · 多模态训练与推理系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：进阶 · 端侧与训练工程

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
