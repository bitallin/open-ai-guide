# 写作简报 · 连续批处理与内存管理

- 主题 ID：`sys.inf.batching`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/batching.md`
- 单元目录：`src/content/handbook/systems/inf/batching/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.kv, fnd.eng.os
- 相关主题：sys.inf.engine, sys.inf.serving, sys.inf.distributed
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

请求到达与生成长度是动态的，静态批处理会浪费大量 padding 与等待；连续批处理按迭代插入/移除请求，配合分页内存、chunked prefill 与抢占调度，在吞吐和延迟之间取得平衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 迭代级调度与连续批处理（`sys.inf.batching.continuous`）
- 文件：`src/content/handbook/systems/inf/batching/continuous.md`
- order：1
- 摘要：连续批处理（continuous batching）在每次解码迭代后重新组批，完成的序列退出、新请求立即加入；Orca 最早提出迭代级调度与选择性批处理，vLLM 将其与分页 KV 结合实现高吞吐。
- 必须覆盖的要点：
  - 以 decode iteration 为调度粒度，无需等待整个 batch 完成
  - 请求动态加入与退出减少 padding 和尾部空转，提升 GPU 利用率
  - 调度需限制每批 token 数与显存预算，避免长序列饿死短请求
  - Orca 的选择性批处理让不同请求可处于 prefill/decode 不同阶段；vLLM V1 重构了调度与执行循环并引入 zero-overhead prefix caching 与 piecewise CUDA Graph
- 绑定来源 ID：orca、vllm、vllm-v1-blog、vllm-docs

### 2. Chunked Prefill 与混合批（`sys.inf.batching.chunked`）
- 文件：`src/content/handbook/systems/inf/batching/chunked.md`
- order：2
- 摘要：长提示的 prefill 会阻塞 decode 造成延迟尖峰；chunked prefill 把 prefill 切成小块与 decode 同批执行，Sarathi-Serve 用 token 预算调度并利用 piggybacking 平滑 TBT。
- 必须覆盖的要点：
  - 把长 prefill 分块，与正在 decode 的请求混合成一个迭代批次
  - 以 token 预算上限控制批大小，平衡 prefill 算力与 decode 延迟
  - 减少 decode 被长 prefill 阻塞导致的 P99 延迟与气泡
  - chunked prefill 会多次读写激活/KV，需权衡额外带宽开销
- 绑定来源 ID：sarathi-serve、vllm-docs

### 3. 抢占、优先级与公平性（`sys.inf.batching.scheduling`）
- 文件：`src/content/handbook/systems/inf/batching/scheduling.md`
- order：3
- 摘要：显存不足或高优请求到来时，调度器需要抢占正在运行的序列：可重算其已生成的 KV 或换出到 CPU；优先级、deadline 与公平队列决定多租户下的延迟分布与资源分配。
- 必须覆盖的要点：
  - 抢占可通过 recompute（丢弃 KV 后重算）或 swap（换出到 CPU）实现
  - FCFS 简单但长请求会阻塞短请求，需按 token 数或年龄调度
  - SLO 感知调度优先保障 deadline 与 P99，共享资源时需公平配额
  - 批内请求长度方差大时，调度策略显著影响尾延迟
- 绑定来源 ID：sarathi-serve、orca、vllm-docs、burstgpt-2024

### 4. 显存预算与 KV 分配器（`sys.inf.batching.memory`）
- 文件：`src/content/handbook/systems/inf/batching/memory.md`
- order：4
- 摘要：引擎启动时依据模型权重、激活与 KV 预算做显存规划，按可用块数限制并发；内存管理器在块粒度回收复用，调度与内存分配强耦合，避免碎片与 OOM。
- 必须覆盖的要点：
  - 引擎按 profiling run 估算 KV 可用显存并推导 max_num_seqs/块数；块分配、引用计数与 copy-on-write 的细节归 sys.inf.kv.paging，本单元聚焦显存预算、CUDA Graph 静态缓冲、多模型/LoRA 共享与 sleep mode
  - 块分配器按需分配、释放即回收，配合前缀共享引用计数
  - decode 阶段临时工作区与 CUDA Graph 静态缓冲也需计入预算
  - 多模型或多 LoRA 适配器共享基础权重，减少重复显存占用
- 绑定来源 ID：vllm、sglang、vllm-docs、vllm-sleep-doc

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `orca` · paper · 2022 · Orca: A Distributed Serving System for Transformer-Based Generative Models — Yu et al.；同行评议（OSDI 2022）；迭代级调度与选择性批处理 https://www.usenix.org/conference/osdi22/presentation/yu
- `vllm` · paper · 2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention — Kwon et al.；同行评议（SOSP 2023）；PagedAttention 与连续批处理 https://arxiv.org/abs/2309.06180
- `sarathi-serve` · paper · 2024 · Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve — Agrawal et al.；同行评议（OSDI 2024）；chunked prefill 与 piggybacking https://arxiv.org/abs/2403.02310
- `vllm-v1-blog` · blog · 2025 · vLLM V1: A Major Upgrade to vLLM's Core Architecture — vLLM Team；V1 调度器、zero-overhead prefix caching、piecewise CUDA Graph https://blog.vllm.ai/2025/01/27/v1-alpha-release.html
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/

单元绑定来源：
- `burstgpt-2024` · paper · 2024 · BurstGPT: A Real-world Workload Dataset to Optimize LLM Serving Systems — Yuxin Wang, Yuhan Chen, Zeyu Li et al.；真实 LLM 服务负载 trace https://arxiv.org/abs/2401.17644
- `orca` · paper · 2022 · Orca: A Distributed Serving System for Transformer-Based Generative Models — Yu et al.；同行评议（OSDI 2022）；迭代级调度与选择性批处理 https://www.usenix.org/conference/osdi22/presentation/yu
- `sarathi-serve` · paper · 2024 · Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve — Agrawal et al.；同行评议（OSDI 2024）；chunked prefill 与 piggybacking https://arxiv.org/abs/2403.02310
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `vllm` · paper · 2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention — Kwon et al.；同行评议（SOSP 2023）；PagedAttention 与连续批处理 https://arxiv.org/abs/2309.06180
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `vllm-sleep-doc` · docs · 2025 · Sleep Mode - vLLM — vLLM Team；休眠模式 https://docs.vllm.ai/en/latest/features/sleep_mode.html
- `vllm-v1-blog` · blog · 2025 · vLLM V1: A Major Upgrade to vLLM's Core Architecture — vLLM Team；V1 调度器、zero-overhead prefix caching、piecewise CUDA Graph https://blog.vllm.ai/2025/01/27/v1-alpha-release.html

## 技术演进上下文

- 阶段「理论基础」：prefill 与 decode 两阶段的计算/带宽特征、KV cache 容量公式、批处理与排队论，以及 TTFT/TPOT/SLO/goodput 的定义，构成推理系统分析与容量规划的框架，解释了批大小为何同时影响吞吐与延迟。（局限：实际负载的输入输出长度分布高度偏斜，理论模型难以准确预测尾延迟与突发排队。）
- 阶段「早期方法」：早期服务采用静态批处理与请求级调度，长请求阻塞短请求、padding 浪费严重；Orca 提出迭代级调度与选择性批处理，首次把生成请求按迭代动态组批，并用独立调度器协调多卡。（局限：KV cache 仍按最大长度预留，显存碎片率高达六成以上，限制了并发数与长上下文支持。）
- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：先修知识
- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · KV Cache、批处理与引擎
- Agent Infra 工程师（`agent-infra`）：先修知识

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
