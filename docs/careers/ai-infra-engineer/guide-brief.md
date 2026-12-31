# AI Infra 工程师指南 · 写作简报（供分篇作者使用）

## 这本书是什么

面向从初学者到专家的《AI Infra 工程师》在线技术书，共 10 篇 / 26 章 / 101 页。读者顺着目录从第 1 页读到最后，即可建立“把硬件峰值变成可复现、可运营、可持续有效算力”的完整能力。它不是论文综述，不是云产品手册，也不是术语表。

贯穿案例：**Helios Lab**。平台线：**Atlas**（集群调度与容量平台）、**Forge**（训练平台）、**Gate**（推理网关与服务）、**Loop**（RL 训练编排）、**Pulse**（可观测与遥测）、**Crucible**（benchmark 与回归门禁）、**Foundry**（内核/算子库）。模型线：**Helion-8B → Helion-70B → Helion-MoE**（示意为 235B 总参 / 22B 激活）。集群线：**Helios-1**（1,024 张 H100 级 GPU）→ **Helios-2**（8,192 张 H200/B200 级 GPU，含 4,096 卡单作业）。每页可自然引用，但不要每页都从头讲一遍。

写作风格参考（只学节奏与密度，不照抄内容）：`src/content/guides/multimodal-engineer/what-is-multimodal-engineer.mdx`、`src/content/guides/multimodal-engineer/compute-memory-and-parallelism-foundations.mdx`。目标：**简洁但不浅薄，专业但不晦涩，深入但不冗长**。每页只回答一个核心问题。

## 硬约束（校验器会检查）

1. 文件位置：`src/content/guides/ai-infra-engineer/<slug>.mdx`；slug 必须与 `docs/careers/ai-infra-engineer/guide-spec.json` 一致。
2. frontmatter 必填：`title`、`summary`（≥20 字符）、`updated: 2026-12-31`、`atoms`（**照抄本页 spec，不要增删**）、`outcomes`（2–4 条，**照抄 spec**）。
3. 正文 **1500–2100 汉字**（硬下限 1100，硬上限 2600；不要靠代码/英文凑字数），至少 3 个 `##` 二级标题（建议 4–6 个）。
4. `<Insight>` 恰好一次，放在开头，给可复述的核心结论（2–4 句）。
5. `<Reflection>`、`<Exercise title="..." level="..." time="...">`、`<FurtherReading>` 各至少一次；`<Warning>` 或 `<Compare>` 至少一次。
6. 每页至少一种具体材料：代码、公式、表格、最小数值例、Mermaid 图或 `<Example>`；最好 2 种以上。整本书需覆盖所有组件：Insight、Warning、Tip、Note、Callout、Example、Compare/CompareSide、Disclosure、Reflection、Exercise、Quote、Figure、FurtherReading、Term、AtomRef、Mermaid。
7. 公式用 `$...$` / `$$...$$`；**公式内部不能有中文**；正文不要出现裸 `<`（用“小于/高于”或反引号代码）；不要写 `$100` 这种非公式美元符号。
8. 只使用已注册的 MDX 组件：`Insight, Warning, Tip, Note, Callout, Example, Compare, CompareSide, Disclosure, Reflection, Exercise, Quote, Figure, FurtherReading, Term, AtomRef, Mermaid`。`<Term>` 的 `atom`、`<AtomRef>` 的 `id` 必须是真实知识 ID（优先用本页 atoms 或下方主题清单）。
9. `FurtherReading` 用 3–5 条：至少 1 条站内 `[标题](topic:<id>)` 或 `[标题](unit:<id>)`，其余为真实外部论文/官方文档链接。**只从下方“已核验来源”中选；不要虚构链接、论文、编号或数字**。2025–2026 的工作标注为预印本/试点/观察。
10. 文末自检：`GUIDE_ROLE=ai-infra-engineer node scripts/guide-page-lint.mjs <本批所有slug>` 全部 ✅；整书 `node scripts/guide-report.mjs --role ai-infra-engineer --strict` 0 issues / 0 warnings。
11. 不写“本节将介绍”“下一篇我们将”之类的元话术；不用装饰性 emoji；少用大段粗体；标题层级清晰（`##` 为主，`###` 为辅）。

## 内容要求

- **先问题后定义**：从读者熟悉的真实系统困境切入，再给直觉、原理与例子。避免“首先/其次/最后”的机械罗列和空泛套话。
- **准确**：区分经典结论、行业主流、前沿试点与观察项；涉及数字/论文结论必须可追溯；不要声称“所有系统”“必然”。教学数字标注“示意/算例/假设”。
- **边界**：每页写清适用条件、失败模式；`Warning` 要具体，不要“要注意安全”这种空话。
- **连贯**：结尾用一两句自然承接下一篇，但不要写“下一篇我们将”。
- **术语**：首次出现给英文与一句定义；可内联 `<Term>`，但不要每页堆很多。
- **数学**：推导简洁、符号定义清楚；复杂推导放 `<Disclosure>`。公式内禁止中文。
- **例子**：尽量给可手算的数字最小例（显存、FLOPs、通信、KV、排队、检查点、TCO），数字应合理、可复算。
- **代码**：Python 优先，短而正确；不要伪代码却标 python；代码中不出现中文标点。
- **多样性**：不要每页都是同一个模板。按内容选择推导型、故障型、对照型、实现型、决策型结构。
- **原创与复讲**：共享知识结合 AI Infra 语境重讲，不复制站内原子正文或其他指南的段落。

## 一致性约定

- **贯穿实体**：Helios Lab；Atlas（调度/容量）、Forge（训练平台）、Gate（推理网关/服务）、Loop（RL 编排）、Pulse（可观测）、Crucible（benchmark/回归）、Foundry（内核库）；模型 Helion-8B / Helion-70B / Helion-MoE；集群 Helios-1（1,024 GPU）/ Helios-2（8,192 GPU）。
- **符号**：$N$ 参数量；$D$ 训练 token 数；$L$ 层数；$h$ 隐藏维度；$s$ 序列长度；$d$ 并行度；$P_{\text{peak}}$ 峰值算力（FLOPs/s）；$BW$ 带宽（bytes/s）；$I$ 算术强度（FLOPs/byte）；$M$ 显存（bytes）；$T_{\text{step}}$ 单步时间；$\eta$ MFU；$\lambda$ 到达率；$\mu$ 服务率；$\rho$ 利用率；$R$ 副本数；$n_{kv}$ KV 头数；$d_h$ 头维度；$b$ micro-batch；$p$ 流水线阶段数；$m$ micro-batch 数；$r$ 接受率。
- **核心口径**：训练每参数状态 16 字节（bf16 权重 2 + bf16 梯度 2 + fp32 主权重 4 + Adam 8，示意）；训练 FLOPs 约 $6ND$；KV 每 token 约 $2L n_{kv} d_h \times \text{bytes}$；goodput = 有效训练时间 / 总墙钟时间；MFU 基于模型 FLOPs / 硬件峰值。
- **流程**：AI1–AI6 六步闭环：① 定义负载、SLO 与约束 → ② 建立时间/显存/可靠性账本 → ③ 基线测量与瓶颈归因 → ④ 改动与正确性验证 → ⑤ 上线、调度/发布与观测 → ⑥ 复盘、回归门禁与知识沉淀。
- **面试六类**：F（基础）、P（原理）、D（推导）、S（场景）、SD（系统设计）、FU（追问）；六维评分：正确性、数量级、机制、边界、证据、表达。题目对应 `/careers/ai-infra-engineer/interview/` 的 36 题。
- **六个综合挑战 C1–C6**：C1 MFU/步时间退化（PB1）、C2 千卡训练可靠性与恢复（PB2）、C3 推理 TTFT/TPOT SLO（PB3）、C4 长上下文/Agent KV（PB4）、C5 RL rollout/异步不稳定（PB5）、C6 新集群上线、多租户干扰与 TCO（PB6）。
- **证据分层**：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注；不编造未核实的论文编号或数字。
- **边界**：AI Infra 工程师负责训练/推理/集群的性能、容量、可靠性与隔离；不替代算法（模型/数据/奖励）、Agent Infra（会话/工具控制面）、SRE/IDC（设施维修）、安全/法务（合规裁决）做决定。

## 已核验来源（优先从中选；不确定就不要放）

### 硬件、内核、编译与性能

- [CUDA C++ Programming Guide](https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html)
- [Triton language and compiler documentation](https://triton-lang.org/main/index.html)
- [NVIDIA Hopper Architecture In-Depth](https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/)
- [NVIDIA Hopper Tuning Guide](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html)
- [NVIDIA Blackwell Architecture](https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/)
- [NVIDIA Blackwell Tuning Guide](https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html)
- [NVIDIA H200 Tensor Core GPU](https://www.nvidia.com/en-us/data-center/h200/)
- [NVIDIA Nsight Compute](https://developer.nvidia.com/nsight-compute)
- [NVIDIA Nsight Systems](https://developer.nvidia.com/nsight-systems)
- [NVIDIA NCCL User Guide](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/)
- [NVSHMEM](https://developer.nvidia.com/nvshmem)
- [NVIDIA RDMA Aware Programming Guide](https://docs.nvidia.com/networking/display/rdmaawareprogrammingv17)
- [NVIDIA InfiniBand Networking](https://www.nvidia.com/en-us/networking/products/infiniband/)
- [FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135)
- [FlashAttention-2](https://arxiv.org/abs/2307.08691)
- [FlashAttention-3](https://arxiv.org/abs/2407.08608)
- [FP8 Formats for Deep Learning](https://arxiv.org/abs/2209.05433)
- [FP8-LM: Training FP8 Large Language Models](https://arxiv.org/abs/2310.18313)
- [GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245)
- [TPU v4: An Optically Reconfigurable Supercomputer](https://arxiv.org/abs/2304.01433)
- [In-Datacenter Performance Analysis of a Tensor Processing Unit](https://arxiv.org/abs/1704.04760)
- [torch.compile Documentation](https://pytorch.org/docs/stable/torch.compiler.html)
- [TritonBench](https://arxiv.org/abs/2502.14752)
- [The Anatomy of a Triton Attention Kernel](https://arxiv.org/abs/2511.11581)
- [Benchmarking and Dissecting the Nvidia Hopper GPU Architecture](https://arxiv.org/abs/2402.13499)
- [Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs](https://arxiv.org/abs/2603.02731)

### 训练、并行、通信与框架

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism](https://arxiv.org/abs/1811.06965)
- [Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism](https://arxiv.org/abs/1909.08053)
- [Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473)
- [ZeRO: Memory Optimizations Toward Training Trillion Parameter Models](https://arxiv.org/abs/1910.02054)
- [ZeRO-Offload](https://arxiv.org/abs/2101.06840)
- [ZeRO-Infinity](https://arxiv.org/abs/2104.07857)
- [ZeRO++](https://arxiv.org/abs/2306.10209)
- [PaLM: Scaling Language Modeling with Pathways](https://arxiv.org/abs/2204.02311)
- [Pathways: Asynchronous Distributed Dataflow for ML](https://arxiv.org/abs/2203.12533)
- [Ring Attention with Blockwise Transformers for Near-Infinite Context](https://arxiv.org/abs/2310.01889)
- [DeepSpeed Ulysses](https://arxiv.org/abs/2309.14509)
- [Zero Bubble Pipeline Parallelism](https://arxiv.org/abs/2401.10241)
- [Switch Transformers](https://arxiv.org/abs/2101.03961)
- [GShard](https://arxiv.org/abs/2006.16668)
- [DeepSpeed-MoE](https://arxiv.org/abs/2201.05596)
- [Mixtral of Experts](https://arxiv.org/abs/2401.04088)
- [DeepSeek-V3 Technical Report](https://arxiv.org/abs/2412.19437)
- [DeepSeek-V2](https://arxiv.org/abs/2405.04434)
- [The Llama 3 Herd of Models](https://arxiv.org/abs/2407.21783)
- [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556)
- [Beyond Chinchilla-Optimal](https://arxiv.org/abs/2401.00448)
- [PyTorch Fully Sharded Data Parallel (FSDP) documentation](https://docs.pytorch.org/docs/stable/fsdp.html)
- [PyTorch Distributed Checkpoint documentation](https://docs.pytorch.org/docs/stable/distributed.checkpoint.html)
- [PyTorch TorchElastic documentation](https://docs.pytorch.org/docs/stable/elastic/run.html)
- [PyTorch Reproducibility Documentation](https://pytorch.org/docs/stable/notes/randomness.html)
- [DeepSpeed documentation](https://www.deepspeed.ai/)
- [NVIDIA Megatron-LM repository](https://github.com/NVIDIA/Megatron-LM)

### 集群、可靠性、RL 与平台

- [MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs](https://arxiv.org/abs/2402.15627)
- [Robust LLM Training Infrastructure at ByteDance](https://arxiv.org/abs/2509.16293)
- [Story of Two GPUs: Characterizing the Resilience of Hopper H100 and Ampere A100 GPUs](https://arxiv.org/abs/2503.11901)
- [PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics](https://arxiv.org/abs/2612.06953)
- [HybridFlow: A Flexible and Efficient RLHF Framework](https://arxiv.org/abs/2409.19256)
- [AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning](https://arxiv.org/abs/2505.24298)
- [verl documentation](https://verl.readthedocs.io/en/latest/)
- [Kubernetes Documentation: Concepts](https://kubernetes.io/docs/concepts/)
- [Kubernetes Documentation: Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/)
- [Ray Documentation](https://docs.ray.io/en/latest/)
- [Confidential Computing on NVIDIA Hopper GPUs: A Performance Benchmark Study](https://arxiv.org/abs/2409.03992)
- [Power Hungry Processing: Watts Driving the Cost of AI Deployment?](https://arxiv.org/abs/2311.16863)

### 推理、KV、量化与服务

- [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)
- [Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu)
- [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)
- [DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://arxiv.org/abs/2401.09670)
- [Splitwise: Efficient generative LLM inference using phase splitting](https://arxiv.org/abs/2311.18677)
- [Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving](https://arxiv.org/abs/2407.00079)
- [MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism](https://arxiv.org/abs/2504.02263)
- [FlashInfer](https://arxiv.org/abs/2501.01005)
- [vLLM documentation](https://docs.vllm.ai/en/latest/)
- [Inside vLLM: Anatomy of a High-Throughput LLM Inference System](https://blog.vllm.ai/2025/09/05/anatomy-of-vllm.html)
- [vLLM V1: A Major Upgrade to vLLM's Core Architecture](https://blog.vllm.ai/2025/01/27/v1-alpha-release.html)
- [vLLM Router](https://blog.vllm.ai/2025/12/13/vllm-router-release.html)
- [vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP](https://blog.vllm.ai/2025/12/17/large-scale-serving.html)
- [Automatic Prefix Caching - vLLM](https://docs.vllm.ai/en/latest/design/prefix_caching.html)
- [CUDA Graphs - vLLM](https://docs.vllm.ai/en/latest/design/cuda_graphs.html)
- [Disaggregated Prefilling - vLLM](https://docs.vllm.ai/en/latest/features/disagg_prefill.html)
- [vLLM Metrics](https://docs.vllm.ai/en/latest/design/metrics.html)
- [SGLang documentation](https://docs.sglang.ai/)
- [SGLang HiCache System Design and Optimization](https://docs.sglang.io/docs/advanced_features/hicache_design)
- [SGLang PD Disaggregation](https://docs.sglang.io/docs/advanced_features/pd_disaggregation)
- [SGLang Quantized KV Cache](https://docs.sglang.io/docs/advanced_features/quantized_kv_cache)
- [SGLang Radix Cache Eviction Policies](https://docs.sglang.io/docs/advanced_features/radix_eviction_policy)
- [SGLang Paged Experts](https://docs.sglang.io/docs/advanced_features/paged_experts)
- [SGLang v0.4 blog](https://lmsys.org/blog/2024-12-04-sglang-v0-4/)
- [Accelerating SGLang with Multiple Token Prediction](https://lmsys.org/blog/2025-07-17-mtp/)
- [Towards Deterministic Inference in SGLang and Reproducible RL Training](https://lmsys.org/blog/2025-09-22-sglang-deterministic/)
- [Deploying Kimi K2 with PD Disaggregation and Large-Scale Expert Parallelism on 128 H200 GPUs](https://lmsys.org/blog/2025-07-20-k2-large-scale-ep/)
- [GPTQ](https://arxiv.org/abs/2210.17323)
- [AWQ](https://arxiv.org/abs/2306.00978)
- [SmoothQuant](https://arxiv.org/abs/2211.10438)
- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
- [Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/abs/2302.01318)
- [Medusa](https://arxiv.org/abs/2401.10774)
- [EAGLE](https://arxiv.org/abs/2401.15077)
- [EAGLE-2](https://arxiv.org/abs/2406.16858)
- [EAGLE-3](https://arxiv.org/abs/2503.01840)
- [KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](https://arxiv.org/abs/2402.02750)
- [KVQuant](https://arxiv.org/abs/2401.18079)
- [CacheGen](https://arxiv.org/abs/2310.07240)
- [Announcing vLLM-Omni](https://blog.vllm.ai/2025/11/30/vllm-omni.html)
- [SGLang Diffusion](https://lmsys.org/blog/2025-11-07-sglang-diffusion/)
- [The KV Cache Is the New Memory Wall](https://arxiv.org/abs/2609.30854)

### 指导单位与开放资料

- [Stanford CS336: Language Modeling from Scratch](https://stanford-cs336.github.io/spring2025/)
- [Programming Massively Parallel Processors (4th ed.)](https://shop.elsevier.com/books/programming-massively-parallel-processors/hwu/978-0-323-91231-0)
- [PyTorch Autograd Documentation](https://pytorch.org/docs/stable/autograd.html)
- [PyTorch AMP Documentation](https://pytorch.org/docs/stable/amp.html)

## 建议节奏（每页结构，不必机械套用）

1. `<Insight>`：一句话结论 + 展开。
2. 问题场景（2–4 段）：读者熟悉的真实系统困境或失败。
3. `## 机制/原理`：定义、公式、图或表；关键推导放正文或 Disclosure。
4. `## 例子/实践`：最小数值例、代码或故障案例。
5. `## 边界与误区`：Warning/Compare。
6. 小结与自然承接（1–2 句）。
7. `<Reflection>`、`<Exercise>`、`<FurtherReading>`。

## 本批页面的 spec 以 `docs/careers/ai-infra-engineer/guide-spec.json` 为准：每页的 `atoms` 与 `outcomes` 必须原样照抄，`title` 与 `summary` 可直接沿用。
