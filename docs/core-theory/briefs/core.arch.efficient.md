# 写作简报 · 高效序列建模与长上下文架构

- 主题 ID：`core.arch.efficient`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/efficient.md`
- 单元目录：`src/content/handbook/core/arch/efficient/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention, core.arch.position
- 相关主题：core.arch.moe, core.arch.families, sys.inf.kv, core.token.algorithms
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

高效序列建模围绕两条成本曲线：注意力随序列长度的二次复杂度与 KV 缓存随上下文的线性增长。方案包括 IO 感知的 FlashAttention、MQA/GQA/MLA 压缩 KV、滑动窗口与稀疏/分块注意力，以及用状态空间模型（S4/Mamba）、线性注意力与 RWKV 替代 softmax 注意力。当前主流并非单一路线，而是精确注意力优化与混合架构并存。

## 本模块知识单元（按顺序写独立文件）

### 1. FlashAttention 与 IO 感知精确注意力（`core.arch.efficient.flash`）
- 文件：`src/content/handbook/core/arch/efficient/flash.md`
- order：1
- 摘要：FlashAttention 不改数学定义，而是分块计算注意力并把中间矩阵保留在 SRAM，避免将 n×n 注意力矩阵反复写回 HBM；通过重计算反向传播，显著降低显存与 HBM 访存，成为长上下文训练与推理的基础算子。
- 必须覆盖的要点：
  - 标准实现需物化 n×n 注意力矩阵，HBM 读写成为主要瓶颈
  - 分块 softmax 与在线归一化使结果精确等价，同时减少显存
  - 反向传播重算注意力，避免存储 O(n^2) 中间激活
  - 实际收益取决于序列长度、头维度与 GPU 存储层次
- 绑定来源 ID：flash-2022

### 2. 面向解码的 KV 缓存优化（`core.arch.efficient.kv`）
- 文件：`src/content/handbook/core/arch/efficient/kv.md`
- order：2
- 摘要：自回归解码缓存每层历史 K/V，上下文越长显存与带宽压力越大。MQA/GQA 通过共享 KV 头减少缓存；MLA 把 K/V 压入低秩潜在空间；量化 KV、分页管理与前缀共享进一步降低服务成本，但会与质量、并行切分产生权衡。
- 必须覆盖的要点：
  - KV 缓存大小约与层数、序列长、KV 头数、头维和精度成正比
  - 共享 KV 头（MQA/GQA）减少头数维度，MLA 压缩潜维度
  - 缓存压缩需与 RoPE、张量并行及注意力 kernel 兼容
  - 长上下文服务的瓶颈常从计算转向 KV 显存带宽
- 绑定来源 ID：gqa-2023、deepseek-v2

### 3. 滑动窗口、局部与稀疏注意力（`core.arch.efficient.sparse`）
- 文件：`src/content/handbook/core/arch/efficient/sparse.md`
- order：3
- 摘要：用局部窗口、全局 token、分块或可学习稀疏模式限制每个位置可见范围，把复杂度降到线性或次二次。Longformer 组合滑动窗口与全局注意力；Sparse Transformer 使用局部与跨步模式；Mistral 采用滑动窗口，Gemma 2 交替局部与全局层。
- 必须覆盖的要点：
  - 滑动窗口注意力每个 token 只看固定半径，天然适配流式与超长序列
  - 全局 token 或跨步连接补足远距离信息，避免局部模型丢上下文
  - 稀疏模式需与因果掩码、KV 缓存及 GPU 内核布局协同
  - 窗口大小限制理论感受野，复杂长距离检索可能受损
- 绑定来源 ID：longformer-2020、mistral-2023

### 4. 状态空间模型、线性注意力与循环替代（`core.arch.efficient.ssm`）
- 文件：`src/content/handbook/core/arch/efficient/ssm.md`
- order：4
- 摘要：线性注意力以核函数替换 softmax，使注意力可写成递归形式；S4 用结构化状态空间矩阵高效建模长程依赖；Mamba 引入输入相关选择机制；RWKV、RetNet 结合并行训练与循环推理。它们在长序列上具线性复杂度，但在精确检索与训练并行性上仍有取舍。
- 必须覆盖的要点：
  - 线性注意力去掉 softmax，利用结合律得到线性复杂度推理与递归状态
  - S4 以 HiPPO 结构化矩阵压缩历史，Mamba 让状态转移依赖输入
  - Mamba-2 将 SSM 与注意力统一为结构化矩阵对偶，便于高效实现
  - 循环/线性替代在长程精确复制与上下文检索上仍落后于注意力
- 绑定来源 ID：linear-attn-2020、mamba-2023

### 5. 混合架构与当前取舍（`core.arch.efficient.hybrid`）
- 文件：`src/content/handbook/core/arch/efficient/hybrid.md`
- order：5
- 摘要：纯 SSM/线性模型在语言建模困惑度上接近 Transformer，但检索与复制任务仍弱；混合架构交替注意力层与 Mamba/线性层，兼顾长上下文效率与精确记忆。Jamba 结合 Mamba、注意力与 MoE；Byte Latent Transformer 探索无分词器的动态字节分块。
- 必须覆盖的要点：
  - 混合层按比例交替全注意力与循环/SSM 层，控制 KV 缓存增长
  - Jamba 在 Mamba-注意力-MoE 组合中验证长上下文与吞吐优势
  - 线性/SSM 模型的指标差距常集中在复制、检索与长度外推
  - 架构选择必须在训练吞吐、推理缓存与任务质量间做联合评估
- 绑定来源 ID：mamba2-2024、jamba-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `flash-2022` · paper · 2022 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness — Dao et al.；同行评议（NeurIPS 2022）；IO 感知精确注意力，训练与长上下文加速的基础工作 https://arxiv.org/abs/2205.14135
- `mamba-2023` · paper · 2023 · Mamba: Linear-Time Sequence Modeling with Selective State Spaces — Gu, Dao；预印本；选择性状态空间（SSM）模型，线性复杂度序列建模代表 https://arxiv.org/abs/2312.00752
- `s4-2021` · paper · 2022 · Efficiently Modeling Long Sequences with Structured State Spaces — Gu et al.；同行评议（ICLR 2022）；S4 结构化状态空间序列模型 https://arxiv.org/abs/2111.00396

单元绑定来源：
- `deepseek-v2` · report · 2024 · DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model — DeepSeek-AI；技术报告；MLA 低秩压缩 KV cache https://arxiv.org/abs/2405.04434
- `flash-2022` · paper · 2022 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness — Dao et al.；同行评议（NeurIPS 2022）；IO 感知精确注意力，训练与长上下文加速的基础工作 https://arxiv.org/abs/2205.14135
- `gqa-2023` · paper · 2023 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints — Ainslie et al.；同行评议（EMNLP 2023）；分组查询注意力，以少量精度损失压缩 KV 缓存 https://arxiv.org/abs/2305.13245
- `jamba-2024` · paper · 2024 · Jamba: A Hybrid Transformer-Mamba Language Model — Lieber et al.；预印本；Transformer/Mamba 混合块与 MoE https://arxiv.org/abs/2403.19887
- `linear-attn-2020` · paper · 2020 · Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention — Katharopoulos et al.；同行评议（ICML 2020）；用核特征替换 softmax 得到线性注意力 https://arxiv.org/abs/2006.16236
- `longformer-2020` · paper · 2020 · Longformer: The Long-Document Transformer — Beltagy et al.；同行评议（ACL 2020）；滑动窗口与全局注意力的稀疏组合 https://arxiv.org/abs/2004.05150
- `mamba-2023` · paper · 2023 · Mamba: Linear-Time Sequence Modeling with Selective State Spaces — Gu, Dao；预印本；选择性状态空间（SSM）模型，线性复杂度序列建模代表 https://arxiv.org/abs/2312.00752
- `mamba2-2024` · paper · 2024 · Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality — Dao, Gu；同行评议（ICML 2024）；SSM 与注意力统一为结构化矩阵对偶，Mamba-2 https://arxiv.org/abs/2405.21060
- `mistral-2023` · report · 2023 · Mistral 7B — Jiang et al.；技术报告（预印本）；滑动窗口注意力与 GQA 的开放小模型 https://arxiv.org/abs/2310.06825

## 技术演进上下文

- 阶段「核心瓶颈」：参数与上下文继续扩大后，注意力二次计算和 KV 缓存成为显存与带宽瓶颈；Post-LN 深网梯度不稳定，位置编码限制长度外推；稠密模型每 token 激活全部参数，训练与推理成本随规模线性上升。这些瓶颈推动高效注意力、归一化改进与稀疏化三条路线。（局限：精确注意力仍受 token 数平方限制，长上下文质量与外推能力未被根本解决。）
- 阶段「技术突破」：FlashAttention 以 IO 感知分块实现精确注意力加速；Pre-LN 与 RMSNorm 让深层训练稳定；RoPE 与 GQA 成为解码器标准配置；稀疏 MoE（Switch、GShard）在固定激活计算下扩大总容量；GPT-3 与 Llama 证明 decoder-only 自回归可扩展为通用基座。（局限：FlashAttention 不改变二次复杂度，MoE 引入通信与负载均衡难题，长上下文仍需外推方法。）
- 阶段「方法分化」：模型在架构上分化为多条路线：稠密 decoder（Llama、Qwen、Gemma）追求稳定配方与工程效率；MoE（Mixtral、DeepSeek-V2/V3）追求稀疏容量；长序列方向分化出滑窗与稀疏注意力、线性注意力、SSM（Mamba）与混合架构（Jamba），并探索 MLA 等 KV 压缩与无分词器字节模型。（局限：各路线评测口径不一，稀疏模型显存与通信成本高，线性与 SSM 在检索任务上仍有差距。）
- 阶段「当前主流」：当前开源与产业基座以 decoder-only 加 Pre-RMSNorm、SwiGLU、RoPE 为主干，配合 GQA 与 FlashAttention 内核；大模型广泛采用 MoE（DeepSeek-V3、Mixtral、Qwen3 MoE）与长上下文扩展（YaRN、长文档 mid-training）。稠密与 MoE 并存，按部署成本与任务选择。（局限：配方趋同但数据与训练细节不可比，长上下文与推理稳定性仍依赖大量工程调优。）
- 阶段「前沿探索」：前沿探索包括混合 SSM 与注意力架构、动态字节分块的无分词器模型、更大规模 MoE 与无辅助损失路由、FP8 训练、MLA 与多 token 预测，以及通过 QK-Norm、logit soft-capping 等提升稳定性。理论与可解释性研究尝试刻画长度泛化、归纳头与注意力电路，为架构搜索提供机制线索。（局限：多数新架构仅在有限规模验证，硬件效率与生态成熟度低，理论分析常依赖简化假设。）
- 阶段「开放问题」：开放问题包括：在固定训练与推理算力下，MoE、混合 SSM/注意力与稠密模型的最优边界是什么？如何在百万级上下文保持检索质量而不使成本失控？注意力能否被真正线性替代并保住复制与推理能力？Transformer 的表达力分析如何与规模化训练现实对齐、解释长度泛化与突现能力？（局限：现有基准、架构与理论假设不统一，跨路线比较缺少共同算力与任务口径。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 大模型算法研究员（`researcher`）：进阶 · 可解释性与机制
- 多模态算法工程师（`multimodal`）：前沿 · 实时交互与视觉推理
- AI Infra 工程师（`ai-infra`）：前沿 · 硬件协同与调度前沿
- 推理优化工程师（`inference`）：核心阶段 · 量化、投机解码与算子
- RAG 与搜索算法工程师（`rag-search`）：前沿 · 长上下文与检索的边界
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：前沿 · 基础理论前沿

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。
