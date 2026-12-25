# 写作简报 · KV Cache 压缩、分层与生命周期

- 主题 ID：`sys.inf.kvcache`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/kvcache.md`
- 单元目录：`src/content/handbook/systems/inf/kvcache/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.kv
- 相关主题：sys.inf.batching, sys.inf.distributed, sys.inf.quant, sys.inf.reliability, sys.hw.storage
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

当 KV cache 超出单卡显存或带宽预算，系统需要在序列之间、时间与存储层级上管理它：驱逐/稀疏保留降低每序列占用，分层 offload 把冷 KV 放到 DRAM/SSD/远端池，生命周期管理处理共享、固定、失效与租户隔离。本主题关注跨请求与跨层级的缓存治理，与单序列容量、分页和前缀机制互补。

## 本模块知识单元（按顺序写独立文件）

### 1. 压缩、驱逐与稀疏保留（`sys.inf.kvcache.evict`）
- 文件：`src/content/handbook/systems/inf/kvcache/evict.md`
- order：1
- 摘要：当 KV 超过显存或带宽预算，需要按重要性保留子集：重击者/最近窗口/attention sink 驱逐与查询感知稀疏方法；本质是以精度换容量与带宽，且必须与共享前缀的引用计数协调。
- 必须覆盖的要点：
  - 驱逐/保留策略：重击者、最近窗口、attention sink 与查询感知 top-k
  - 稀疏注意力同时降低 prefill 与 decode 的 KV 读取（Quest/MInference/NSA/DSA）
  - 压缩/驱逐会改变输出分布，需按任务与长上下文召回评估
  - 被多个请求共享的前缀块不能随意驱逐，需锁/引用计数或版本
  - 稀疏索引与分页分配的元数据开销需计入预算
- 绑定来源 ID：h2o-2023、snapkv-2024、streamingllm-2023、quest-2024、minference-2024、nsa-2025、atrium-2026、kv-cheese-2026、demandkv-2026

### 2. 分层 KV 缓存与 Offload（`sys.inf.kvcache.tiered`）
- 文件：`src/content/handbook/systems/inf/kvcache/tiered.md`
- order：2
- 摘要：把 GPU 放不下的 KV 缓存溢出到 CPU DRAM、SSD 或远端内存池，用预取、压缩和计算重叠隐藏传输延迟；HiCache、LMCache、InfiniGen、CacheGen 等以带宽换容量，适用于长上下文与多轮 Agent。
- 必须覆盖的要点：
  - 层级：HBM→主机 DRAM→NVMe/远端存储，按热度与距离做预取/淘汰
  - 传输必须与 prefill/decode 重叠，否则 PCIe/网络成为新瓶颈
  - 前缀树/页面级元数据、压缩和一致性是系统关键
  - 命中率与传输带宽决定收益，冷数据回填可能拖慢请求
  - 可跨实例/跨节点池化，但需租户隔离与失效策略
- 绑定来源 ID：sglang-hicache-doc、sglang-hicache-blog、sglang-hicache-distributed-blog、lmcache-repo、infinigen-2024、cachegen-2024、mooncake、monokv-2026、sluice-2026、loomkv-2026、infmem-2026

### 3. 缓存生命周期、会话与隔离（`sys.inf.kvcache.lifecycle`）
- 文件：`src/content/handbook/systems/inf/kvcache/lifecycle.md`
- order：3
- 摘要：KV cache 不是一次性分配：从写入、共享、固定（pin）、驱逐到回收，生命周期由调度器与内存管理器共同管理；会话缓存、非前缀复用、缓存键的作用域与淘汰策略决定命中率、尾延迟和多租户隔离。
- 必须覆盖的要点：
  - 缓存键包含模型/tokenizer/租户/权限域，避免跨用户泄露
  - 会话缓存用软引用保护活跃会话，但不阻止紧急回收
  - 淘汰策略（LRU/LFU/优先级）影响命中率与公平性
  - 非前缀/跨文档 KV 复用需验证一致性（CacheBlend/EPIC/代理上下文）
  - 失效/版本更新需能批量回收，避免旧权重 KV 污染
- 绑定来源 ID：sglang-session-cache-doc、sglang-radix-eviction-doc、cacheblend-2024、epic-2024、prompt-cache-2023、prompt-leakage-2026、dp-prefix-2026、prefix-metastability-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `h2o-2023` · paper · 2023 · H$_2$O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models — Zhenyu Zhang, Ying Sheng, Tianyi Zhou et al.；重击者 KV 驱逐，开启 KV 压缩路线 https://arxiv.org/abs/2306.14048
- `snapkv-2024` · paper · 2024 · SnapKV: LLM Knows What You are Looking for Before Generation — Yuhong Li, Yingbing Huang, Bowen Yang et al.；基于观察窗口的 KV 保留/驱逐 https://arxiv.org/abs/2404.14469
- `streamingllm-2023` · paper · 2023 · Efficient Streaming Language Models with Attention Sinks — Guangxuan Xiao, Yuandong Tian, Beidi Chen et al.；attention sink 与滑动窗口，长流式生成 https://arxiv.org/abs/2309.17453
- `quest-2024` · paper · 2024 · Quest: Query-Aware Sparsity for Efficient Long-Context LLM Inference — Jiaming Tang, Yilong Zhao, Kan Zhu et al.；查询感知的 KV 页稀疏选择 https://arxiv.org/abs/2406.10774
- `minference-2024` · paper · 2024 · MInference 1.0: Accelerating Pre-filling for Long-Context LLMs via Dynamic Sparse Attention — Huiqiang Jiang, Yucheng Li, Chengruidong Zhang et al.；长上下文 prefill 动态稀疏注意力 https://arxiv.org/abs/2407.02490
- `nsa-2025` · paper · 2025 · Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention — Jingyang Yuan, Huazuo Gao, Damai Dai et al.；硬件对齐、可原生训练的稀疏注意力 https://arxiv.org/abs/2502.11089
- `sglang-hicache-doc` · docs · 2025 · HiCache System Design and Optimization - SGLang — SGLang Team；分层 KV 缓存系统设计 https://docs.sglang.io/docs/advanced_features/hicache_design
- `lmcache-repo` · project · 2025 · LMCache: KV Cache Layer — LMCache；KV 缓存分层/共享层开源实现（链接检查超时或失败，未完成自动核验） https://github.com/LMCache/LMCache
- `cachegen-2024` · paper · 2023 · CacheGen: KV Cache Compression and Streaming for Fast Large Language Model Serving — Yuhan Liu, Hanchen Li, Yihua Cheng et al.；KV cache 压缩与流式传输 https://arxiv.org/abs/2310.07240
- `cacheblend-2024` · paper · 2024 · CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion — Jiayi Yao, Hanchen Li, Yuhan Liu et al.；RAG 非前缀 KV 融合复用 https://arxiv.org/abs/2405.16444
- `prompt-cache-2023` · paper · 2023 · Prompt Cache: Modular Attention Reuse for Low-Latency Inference — In Gim, Guojun Chen, Seung-seob Lee et al.；模块化前缀 KV 复用 https://arxiv.org/abs/2311.04934
- `mooncake` · paper · 2024 · Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving — Qin et al.；预印本；以 KVCache 为中心的 PD 分离与缓存池化架构 https://arxiv.org/abs/2407.00079
- `kv-cache-memory-wall-2026` · paper · 2026 · The KV Cache Is the New Memory Wall — Tejinder Singh；预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854 https://arxiv.org/abs/2609.30854
- `sglang-session-cache-doc` · docs · 2026 · Session-Aware Radix Cache - SGLang — SGLang Team；会话 radix 缓存（软保护） https://docs.sglang.io/docs/advanced_features/session_radix_cache
- `prompt-leakage-2026` · paper · 2026 · Your Cache Leaves a Trail: Prompt Leakage through CPU-GPU KV-Cache Management — Chong Zhang, Peng Sun, Xiang Li et al.；CPU-GPU KV cache 管理导致的提示词泄露 https://arxiv.org/abs/2612.27785
- `dp-prefix-2026` · paper · 2026 · DP-Prefix: Differentially Private Prefix Cache Sharing on LLM Serving Systems — Seokjin Hwang, Kiwan Maeng；差分隐私前缀缓存共享 https://arxiv.org/abs/2612.23651

单元绑定来源：
- `atrium-2026` · paper · 2026 · Atrium: Toward Oracle-Level KV Cache Management — Yangmin Li, Mingyuan Ma, Zheyu Fu et al.；接近最优的 KV 缓存管理 https://arxiv.org/abs/2612.38356
- `cacheblend-2024` · paper · 2024 · CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion — Jiayi Yao, Hanchen Li, Yuhan Liu et al.；RAG 非前缀 KV 融合复用 https://arxiv.org/abs/2405.16444
- `cachegen-2024` · paper · 2023 · CacheGen: KV Cache Compression and Streaming for Fast Large Language Model Serving — Yuhan Liu, Hanchen Li, Yihua Cheng et al.；KV cache 压缩与流式传输 https://arxiv.org/abs/2310.07240
- `demandkv-2026` · paper · 2026 · DemandKV: Learned Sparse Attention with Tiered KV Caching for LLM Serving — Chao Fei, Panos Kalnis；学习式稀疏注意力与分层 KV 缓存 https://arxiv.org/abs/2612.35756
- `dp-prefix-2026` · paper · 2026 · DP-Prefix: Differentially Private Prefix Cache Sharing on LLM Serving Systems — Seokjin Hwang, Kiwan Maeng；差分隐私前缀缓存共享 https://arxiv.org/abs/2612.23651
- `epic-2024` · paper · 2024 · EPIC: Efficient Position-Independent Caching for Serving Large Language Models — Junhao Hu, Wenrui Huang, Weidong Wang et al.；位置无关上下文缓存 https://arxiv.org/abs/2410.15332
- `h2o-2023` · paper · 2023 · H$_2$O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models — Zhenyu Zhang, Ying Sheng, Tianyi Zhou et al.；重击者 KV 驱逐，开启 KV 压缩路线 https://arxiv.org/abs/2306.14048
- `infinigen-2024` · paper · 2024 · InfiniGen: Efficient Generative Inference of Large Language Models with Dynamic KV Cache Management — Wonbeom Lee, Jungi Lee, Junghwan Seo et al.；KV offload 与动态管理 https://arxiv.org/abs/2406.19707
- `infmem-2026` · paper · 2026 · Infmem: Unified and Adaptive Memory Management for LLM Inference — Yufei Gao, Shaoting Feng, Yi Pan et al.；LLM 推理的统一自适应内存管理 https://arxiv.org/abs/2612.32023
- `kv-cheese-2026` · paper · 2026 · KV-Cheese: Proactive Learned KV Eviction for Long-Horizon Agents — Wenhui Sun, Ming Zhao, Jianhua Lu；面向长时 Agent 的主动学习式 KV 驱逐 https://arxiv.org/abs/2612.22802
- `lmcache-repo` · project · 2025 · LMCache: KV Cache Layer — LMCache；KV 缓存分层/共享层开源实现（链接检查超时或失败，未完成自动核验） https://github.com/LMCache/LMCache
- `loomkv-2026` · paper · 2026 · LoomKV: Lossless KV Cache Compression from GPU Memory to SSD for LLM Serving — Wentao Zhu, Ziao Sheng, Peng Deng et al.；从 GPU 显存到 SSD 的无损 KV cache 分层压缩 https://arxiv.org/abs/2611.32954
- `minference-2024` · paper · 2024 · MInference 1.0: Accelerating Pre-filling for Long-Context LLMs via Dynamic Sparse Attention — Huiqiang Jiang, Yucheng Li, Chengruidong Zhang et al.；长上下文 prefill 动态稀疏注意力 https://arxiv.org/abs/2407.02490
- `monokv-2026` · paper · 2026 · MonoKV: A SuperPOD-Native Unified KVCache Pool for Efficient LLM Serving — Chengru Yang, Yinhe Chen, Youhui Bai et al.；SuperPOD 原生的统一 KVCache 池 https://arxiv.org/abs/2612.31925
- `mooncake` · paper · 2024 · Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving — Qin et al.；预印本；以 KVCache 为中心的 PD 分离与缓存池化架构 https://arxiv.org/abs/2407.00079
- `nsa-2025` · paper · 2025 · Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention — Jingyang Yuan, Huazuo Gao, Damai Dai et al.；硬件对齐、可原生训练的稀疏注意力 https://arxiv.org/abs/2502.11089
- `prefix-metastability-2026` · paper · 2026 · Short Prompts, Still Trapped: A Metastable Prefix-Cache Failure in vLLM — Nurmukhammed Kalmamatov, Munara Tolubaeva；vLLM 前缀缓存的亚稳态故障 https://arxiv.org/abs/2612.37815
- `prompt-cache-2023` · paper · 2023 · Prompt Cache: Modular Attention Reuse for Low-Latency Inference — In Gim, Guojun Chen, Seung-seob Lee et al.；模块化前缀 KV 复用 https://arxiv.org/abs/2311.04934
- `prompt-leakage-2026` · paper · 2026 · Your Cache Leaves a Trail: Prompt Leakage through CPU-GPU KV-Cache Management — Chong Zhang, Peng Sun, Xiang Li et al.；CPU-GPU KV cache 管理导致的提示词泄露 https://arxiv.org/abs/2612.27785
- `quest-2024` · paper · 2024 · Quest: Query-Aware Sparsity for Efficient Long-Context LLM Inference — Jiaming Tang, Yilong Zhao, Kan Zhu et al.；查询感知的 KV 页稀疏选择 https://arxiv.org/abs/2406.10774
- `sglang-hicache-blog` · blog · 2025 · SGLang HiCache: Fast Hierarchical KV Caching with Your Favorite Storage Backends — SGLang Team；HiCache 分层 KV 缓存 https://lmsys.org/blog/2025-09-10-sglang-hicache/
- `sglang-hicache-distributed-blog` · blog · 2026 · HiCache Across Multi-Parallelism and Distributed Serving — SGLang Team；分布式 HiCache https://lmsys.org/blog/2026-11-02-hicache-distributed-serving/
- `sglang-hicache-doc` · docs · 2025 · HiCache System Design and Optimization - SGLang — SGLang Team；分层 KV 缓存系统设计 https://docs.sglang.io/docs/advanced_features/hicache_design
- `sglang-radix-eviction-doc` · docs · 2026 · Radix Cache Eviction Policies - SGLang — SGLang Team；LRU/LFU/优先级驱逐策略 https://docs.sglang.io/docs/advanced_features/radix_eviction_policy
- `sglang-session-cache-doc` · docs · 2026 · Session-Aware Radix Cache - SGLang — SGLang Team；会话 radix 缓存（软保护） https://docs.sglang.io/docs/advanced_features/session_radix_cache
- `sluice-2026` · paper · 2026 · Sluice: Scheduling Host Memory for KV-Cache Reloads on Multi-GPU Nodes — Achref Rebai, Marco Canini；多 GPU 节点上的主机内存 KV 重载调度 https://arxiv.org/abs/2612.36934
- `snapkv-2024` · paper · 2024 · SnapKV: LLM Knows What You are Looking for Before Generation — Yuhong Li, Yingbing Huang, Bowen Yang et al.；基于观察窗口的 KV 保留/驱逐 https://arxiv.org/abs/2404.14469
- `streamingllm-2023` · paper · 2023 · Efficient Streaming Language Models with Attention Sinks — Guangxuan Xiao, Yuandong Tian, Beidi Chen et al.；attention sink 与滑动窗口，长流式生成 https://arxiv.org/abs/2309.17453

## 技术演进上下文

- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）
- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · KV Cache、批处理与引擎

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
