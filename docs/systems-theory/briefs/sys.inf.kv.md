# 写作简报 · KV Cache 与自回归解码

- 主题 ID：`sys.inf.kv`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/kv.md`
- 单元目录：`src/content/handbook/systems/inf/kv/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention, sys.hw.gpu
- 相关主题：sys.hw.storage, sys.inf.batching, sys.inf.quant, core.arch.efficient
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

自回归生成每步把历史 token 的 K/V 缓存下来，避免重复计算注意力；KV cache 大小随层数、头数、序列长度与批大小线性增长，成为显存与带宽主瓶颈，GQA/MQA/MLA、分页与共享缓存是主要治理手段。

## 本模块知识单元（按顺序写独立文件）

### 1. Prefill、Decode 与 KV cache 生成（`sys.inf.kv.decode`）
- 文件：`src/content/handbook/systems/inf/kv/decode.md`
- order：1
- 摘要：推理分两阶段：prefill 并行处理整个提示并填充 KV cache，decode 每步只输入一个新 token、读取全部历史 KV；两阶段分别受算力和内存带宽限制，是延迟与吞吐优化的出发点。
- 必须覆盖的要点：
  - prefill 并行处理整段提示，注意力 FLOPs 随 n²·d 增长，长提示/大 batch 时通常 compute-bound；短提示或小 batch 可能受启动/内存限制
  - decode 每步生成一个 token，需读取权重与 KV，属于 memory-bound
  - KV cache 每 token 每层大小 = 2 × n_kv_heads × head_dim × dtype 字节
  - TTFT 由排队、prefill、网络与调度共同决定；TPOT 由 decode 的 KV 读取、批大小与内核开销决定
- 绑定来源 ID：vllm、kv-cache-memory-wall-2026、vllm-docs

### 2. KV Cache 容量与压缩（`sys.inf.kv.capacity`）
- 文件：`src/content/handbook/systems/inf/kv/capacity.md`
- order：2
- 摘要：KV cache 显存决定最大并发与上下文长度；从 MHA 到 MQA/GQA 减少 KV 头数，MLA 用低秩压缩潜向量，量化与分层 offload 进一步降低每 token 占用，但以精度或延迟换容量。
- 必须覆盖的要点：
  - 例：32 层、32 头、head_dim=128、MHA、FP16 时每 token KV 约 2×32×32×128×2 B = 524,288 B ≈ 0.5 MiB；头数/头维/精度改变则按同一公式变化
  - MQA 让所有头共享一组 KV，GQA 分组折中质量与容量
  - DeepSeek MLA 把 KV 压缩为低维潜向量，推理时需将 W_UK/W_UV 吸收进 Q/O 投影以只缓存单份潜向量；否则仍会多份 KV 或增加计算
  - 量化 KV 到 FP8/INT8/INT4 可省 2–4 倍显存，需处理异常值与校准
- 绑定来源 ID：gqa-2023、deepseek-v2、kivi

### 3. 分页 KV Cache 与内存管理（`sys.inf.kv.paging`）
- 文件：`src/content/handbook/systems/inf/kv/paging.md`
- order：3
- 摘要：PagedAttention 把 KV cache 切为固定大小块，用块表把逻辑序列映射到非连续物理块，像虚拟内存一样按需分配；这消除了预留造成的内部碎片，并支持前缀共享与 copy-on-write。
- 必须覆盖的要点：
  - 将 KV 分为 block（如 16 token），按序列动态分配，块表记录逻辑到物理映射
  - 共享前缀（如系统提示与 few-shot）的物理块可被多个请求引用并计数
  - Beam search 与并行采样用 copy-on-write 共享前缀块，节省显存
  - vLLM（SOSP 2023）在其评测设置下报告预留式 KV 管理浪费约 60%–80% 显存，分页后降到个位数；该数字依赖模型与负载，不是普适常数
- 绑定来源 ID：vllm、vllm-docs、vattention-2024

### 4. 前缀缓存与 KV 复用（`sys.inf.kv.prefix`）
- 文件：`src/content/handbook/systems/inf/kv/prefix.md`
- order：4
- 摘要：多轮对话、Agent 与批量请求常共享长前缀，可缓存其 KV 避免重复 prefill；RadixAttention 用基数树管理 KV 前缀并在请求间自动复用，提升缓存命中率与吞吐。
- 必须覆盖的要点：
  - 前缀缓存以 token IDs + 模型/tokenizer/版本为键，生产上还需租户/权限域；驱逐通常默认 LRU，可配置 LFU/优先级等策略
  - SGLang RadixAttention 用 radix tree 加 LRU 淘汰管理共享前缀
  - 缓存需考虑多租户隔离、失效与容量，避免跨用户信息泄露
  - 长系统提示与结构化输出场景前缀命中率高，收益最明显
  - 前缀共享键与驱逐需按租户/权限域隔离，避免跨用户泄露；跨实例缓存需处理一致性与失效
- 绑定来源 ID：sglang、sglang-docs、vllm-prefix-cache-doc

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `vllm` · paper · 2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention — Kwon et al.；同行评议（SOSP 2023）；PagedAttention 与连续批处理 https://arxiv.org/abs/2309.06180
- `gqa-2023` · paper · 2023 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints — Ainslie et al.；同行评议（EMNLP 2023）；分组查询注意力，以少量精度损失压缩 KV 缓存 https://arxiv.org/abs/2305.13245
- `deepseek-v2` · report · 2024 · DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model — DeepSeek-AI；技术报告；MLA 低秩压缩 KV cache https://arxiv.org/abs/2405.04434
- `kv-cache-memory-wall-2026` · paper · 2026 · The KV Cache Is the New Memory Wall — Tejinder Singh；预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854 https://arxiv.org/abs/2609.30854
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `sglang-docs` · docs · 2025 · SGLang documentation — SGLang Team；官方文档（一手） https://docs.sglang.ai/

单元绑定来源：
- `deepseek-v2` · report · 2024 · DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model — DeepSeek-AI；技术报告；MLA 低秩压缩 KV cache https://arxiv.org/abs/2405.04434
- `gqa-2023` · paper · 2023 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints — Ainslie et al.；同行评议（EMNLP 2023）；分组查询注意力，以少量精度损失压缩 KV 缓存 https://arxiv.org/abs/2305.13245
- `kivi` · paper · 2024 · KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache — Liu et al.；同行评议（ICML 2024）；KV cache 的 2bit 非对称分组量化 https://arxiv.org/abs/2402.02750
- `kv-cache-memory-wall-2026` · paper · 2026 · The KV Cache Is the New Memory Wall — Tejinder Singh；预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854 https://arxiv.org/abs/2609.30854
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `sglang-docs` · docs · 2025 · SGLang documentation — SGLang Team；官方文档（一手） https://docs.sglang.ai/
- `vattention-2024` · paper · 2024 · vAttention: Dynamic Memory Management for Serving LLMs without PagedAttention — Ramya Prabhu, Ajay Nayak, Jayashree Mohan et al.；不依赖 PagedAttention 的虚拟内存 KV 管理 https://arxiv.org/abs/2405.04437
- `vllm` · paper · 2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention — Kwon et al.；同行评议（SOSP 2023）；PagedAttention 与连续批处理 https://arxiv.org/abs/2309.06180
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `vllm-prefix-cache-doc` · docs · 2025 · Automatic Prefix Caching - vLLM — vLLM Team；自动前缀缓存设计 https://docs.vllm.ai/en/latest/design/prefix_caching.html

## 技术演进上下文

- 阶段「问题背景」：LLM 以逐 token 自回归方式生成，交互式服务同时要求低首 token 延迟与高吞吐；当上下文变长、并发增高，显存与带宽迅速成为服务容量的主要约束，简单包装模型前向无法支撑生产负载。（局限：只优化单次前向计算无法解决串行解码、排队与显存碎片带来的端到端瓶颈。）
- 阶段「理论基础」：prefill 与 decode 两阶段的计算/带宽特征、KV cache 容量公式、批处理与排队论，以及 TTFT/TPOT/SLO/goodput 的定义，构成推理系统分析与容量规划的框架，解释了批大小为何同时影响吞吐与延迟。（局限：实际负载的输入输出长度分布高度偏斜，理论模型难以准确预测尾延迟与突发排队。）
- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · KV Cache、批处理与引擎
- Agent Infra 工程师（`agent-infra`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
