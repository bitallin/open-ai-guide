# 写作简报 · MoE 推理与专家并行

- 主题 ID：`sys.inf.moe`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/moe.md`
- 单元目录：`src/content/handbook/systems/inf/moe/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.distributed, sys.inf.kv
- 相关主题：core.arch.moe, sys.train.moe, sys.hw.accelerators, sys.inf.serving
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

MoE 以稀疏激活降低每 token 计算，但专家权重总量与 all-to-all 通信成为推理新瓶颈；系统需在专家并行、冗余/迁移负载均衡、attention–expert 解耦与专家分页/卸载之间取舍，并支持超大 MoE 的多机部署与 SLO。

## 本模块知识单元（按顺序写独立文件）

### 1. 专家并行与 all-to-all 推理（`sys.inf.moe.ep`）
- 文件：`src/content/handbook/systems/inf/moe/ep.md`
- order：1
- 摘要：解释推理阶段专家如何分片到多卡、top-k 路由产生的 dispatch/combine 通信如何与专家 GEMM 重叠，以及 DeepEP/DeepGEMM 等内核与批量/序列长度对效率的影响。
- 必须覆盖的要点：
  - 专家放置与 EP 度同显存、批大小和每卡权重量的关系
  - top-k 路由产生 all-to-all 通信，需与专家 GEMM 重叠以隐藏延迟
  - DeepEP/DeepGEMM 等库提供的 dispatch/combine 与 FP8 GEMM 内核
  - 批大小、序列长度与专家热度如何改变 EP 的收益
  - attention 与 expert 的 KV/权重分片差异
- 绑定来源 ID：megascale-infer、deepseek-v3-2024、deepep-repo、deepgemm-repo、vllm-large-scale-serving-blog

### 2. 专家负载均衡、冗余与迁移（`sys.inf.moe.balance`）
- 文件：`src/content/handbook/systems/inf/moe/balance.md`
- order：2
- 摘要：热点专家会造成长尾与吞吐下降；说明冗余专家、EPLB 分层重排、动态迁移与 wide-EP 的机制，以及如何度量负载均衡与尾延迟。
- 必须覆盖的要点：
  - 专家负载分布与热点检测：按 rank/节点统计 token 数与排队
  - 冗余专家与 EPLB 的 GPU/节点级重排，及其通信与切换成本
  - 动态专家迁移/副本放置与拓扑（NVLink 域、机架）的匹配
  - wide-EP 与 PD 分离组合时负载均衡与容量的耦合
  - 用 TPOT 尾延迟、专家等待与 all-to-all 时间评价均衡
- 绑定来源 ID：eplb-repo、vllm-large-scale-serving-blog、sglang-kimi-k2-ep-blog、megascale-infer、deepseek-v3-2024

### 3. Attention–Expert 解耦与专家分页（`sys.inf.moe.disagg`）
- 文件：`src/content/handbook/systems/inf/moe/disagg.md`
- order：3
- 摘要：当专家权重总量超过 GPU 显存或 attention 与 expert 负载失配时，需要解耦部署、专家分页/卸载与预取；MegaScale-Infer、Paged Experts 与 MoE-Infinity 展示不同取舍。
- 必须覆盖的要点：
  - MegaScale-Infer 的 attention/expert 分离池与独立扩缩容
  - PD 分离 + EP 的部署拓扑与 KV/路由数据流
  - 专家分页（Paged Experts）与主机内存/SSD 卸载的预取与命中
  - 专家权重的冷热分离与容量规划，避免热点专家打满显存
  - 解耦引入的传输延迟、一致性与故障域边界
- 绑定来源 ID：megascale-infer、sglang-paged-experts-doc、sglang-paged-experts-blog、moe-infinity-2024、vllm-large-scale-serving-blog

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `megascale-infer` · paper · 2025 · MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism — Zhu et al.；预印本；MoE attention 与 expert 解耦的专家并行推理 https://arxiv.org/abs/2504.02263
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP
- `eplb-repo` · project · 2025 · deepseek-ai/EPLB repository — DeepSeek-AI；专家并行负载均衡与冗余专家放置（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/EPLB
- `deepgemm-repo` · project · 2025 · deepseek-ai/DeepGEMM repository — DeepSeek-AI；FP8 GEMM 内核库（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepGEMM
- `sglang-paged-experts-doc` · docs · 2026 · Paged Experts - SGLang — SGLang Team；主机内存专家分页 https://docs.sglang.io/docs/advanced_features/paged_experts
- `vllm-large-scale-serving-blog` · blog · 2025 · vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP — vLLM Team；Wide-EP、Dual-Batch Overlap、EPLB 与 PD 分离 https://blog.vllm.ai/2025/12/17/large-scale-serving.html
- `sglang-kimi-k2-ep-blog` · blog · 2025 · Deploying Kimi K2 with PD Disaggregation and Large-Scale Expert Parallelism on 128 H200 GPUs — SGLang Team；大规模 PD + EP 部署 https://lmsys.org/blog/2025-07-20-k2-large-scale-ep/
- `moe-infinity-2024` · paper · 2024 · MoE-Infinity: Efficient MoE Inference on Personal Machines with Sparsity-Aware Expert Cache — Leyang Xue, Yao Fu, Zhan Lu et al.；个人设备上的 MoE 专家缓存 https://arxiv.org/abs/2401.14361
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388

单元绑定来源：
- `deepep-repo` · project · 2025 · deepseek-ai/DeepEP repository — DeepSeek-AI；专家并行 all-to-all 通信库（低延迟/高吞吐模式）（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepEP
- `deepgemm-repo` · project · 2025 · deepseek-ai/DeepGEMM repository — DeepSeek-AI；FP8 GEMM 内核库（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/DeepGEMM
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `eplb-repo` · project · 2025 · deepseek-ai/EPLB repository — DeepSeek-AI；专家并行负载均衡与冗余专家放置（链接检查超时或失败，未完成自动核验） https://github.com/deepseek-ai/EPLB
- `megascale-infer` · paper · 2025 · MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism — Zhu et al.；预印本；MoE attention 与 expert 解耦的专家并行推理 https://arxiv.org/abs/2504.02263
- `moe-infinity-2024` · paper · 2024 · MoE-Infinity: Efficient MoE Inference on Personal Machines with Sparsity-Aware Expert Cache — Leyang Xue, Yao Fu, Zhan Lu et al.；个人设备上的 MoE 专家缓存 https://arxiv.org/abs/2401.14361
- `sglang-kimi-k2-ep-blog` · blog · 2025 · Deploying Kimi K2 with PD Disaggregation and Large-Scale Expert Parallelism on 128 H200 GPUs — SGLang Team；大规模 PD + EP 部署 https://lmsys.org/blog/2025-07-20-k2-large-scale-ep/
- `sglang-paged-experts-blog` · blog · 2026 · Paged Experts: Serving MoE Models Larger Than Your GPU in SGLang — SGLang Team；超大 MoE 分页专家 https://lmsys.org/blog/2026-12-02-paged-experts/
- `sglang-paged-experts-doc` · docs · 2026 · Paged Experts - SGLang — SGLang Team；主机内存专家分页 https://docs.sglang.io/docs/advanced_features/paged_experts
- `vllm-large-scale-serving-blog` · blog · 2025 · vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP — vLLM Team；Wide-EP、Dual-Batch Overlap、EPLB 与 PD 分离 https://blog.vllm.ai/2025/12/17/large-scale-serving.html

## 技术演进上下文

- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）
- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
