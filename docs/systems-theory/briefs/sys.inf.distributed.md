# 写作简报 · 分布式推理与分离部署

- 主题 ID：`sys.inf.distributed`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/distributed.md`
- 单元目录：`src/content/handbook/systems/inf/distributed/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.engine, fnd.eng.networks, sys.hw.accelerators
- 相关主题：sys.train.parallel, sys.inf.serving, sys.inf.reliability
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

单卡放不下或吞吐不足时，推理需要张量并行、流水线并行与专家并行，并把 prefill 与 decode 阶段分离到不同资源池；PD 分离、KV cache 传输、路由与弹性扩缩是降低 goodput 成本的关键。

## 本模块知识单元（按顺序写独立文件）

### 1. 推理的 TP/PP/EP（`sys.inf.distributed.inference-tp`）
- 文件：`src/content/handbook/systems/inf/distributed/inference-tp.md`
- order：1
- 摘要：推理并行要在延迟与显存间取舍：大 TP 度降低单卡权重与 KV，但每层增加 AllReduce/AllGather 延迟；MoE 推理用专家并行放置专家，并按专家热度动态迁移或冗余。
- 必须覆盖的要点：
  - TP 在 decode 阶段每层同步，通信延迟直接进入 TPOT，需机内 NVLink
  - 多卡 KV cache 分片与权重分片相结合，决定可支持上下文与并发
  - EP 将专家分散到多卡，需 all-to-all 路由并应对热点专家负载不均
  - TP 在 decode 阶段每层同步，通信延迟直接进入 TPOT，需机内 NVLink；MoE 的专家并行、EPLB 与 attention–expert 解耦见 sys.inf.moe
- 绑定来源 ID：megascale-infer、deepseek-v3-2024

### 2. Prefill-Decode 分离（`sys.inf.distributed.pd`）
- 文件：`src/content/handbook/systems/inf/distributed/pd.md`
- order：2
- 摘要：prefill 计算密集、decode 访存密集，二者共享 GPU 会互相干扰；DistServe 把两阶段放到独立资源池并优化放置与并行，以 goodput（满足 SLO 的吞吐）为优化目标。
- 必须覆盖的要点：
  - prefill 池按算力与 TTFT SLO 扩缩，decode 池按带宽与 TPOT SLO 扩缩
  - 分离后可为两阶段选择不同 TP 度与批策略，避免相互抢占
  - 需把 KV cache 从 prefill 传到 decode 节点（经 RDMA 或缓存层）
  - DistServe 以 goodput 衡量满足 SLO 的最大请求率，优于只看吞吐
- 绑定来源 ID：distserve、splitwise-2023、sglang-pd-doc、vllm-disagg-doc、sglang-pdmux-blog、trtllm-disagg-doc

### 3. KV 传输与缓存中心架构（`sys.inf.distributed.kv-transfer`）
- 文件：`src/content/handbook/systems/inf/distributed/kv-transfer.md`
- order：3
- 摘要：PD 分离后 KV cache 的传输延迟与带宽成为新瓶颈；Mooncake 以 KVCache 为中心池化存储与传输，结合调度与复用，让 prefill 与 decode 解耦并提升缓存命中。
- 必须覆盖的要点：
  - KV cache 体积随层数、KV 头数、头维与上下文长度线性增长，长上下文/多并发可达数 GB 至数十 GB；需高带宽 RDMA/NVSHMEM 传输与流水重叠
  - Mooncake 将 KV 作为多级缓存（GPU/DRAM/SSD）统一调度，复用历史前缀
  - 传输延迟必须隐藏在计算或流水之中，否则抵消分离收益
  - 缓存驱逐与一致性策略决定命中率与显存成本
- 绑定来源 ID：mooncake、lmcache-repo、sglang-hicache-distributed-blog、vllm-large-scale-serving-blog

### 4. 路由、弹性与多实例调度（`sys.inf.distributed.routing`）
- 文件：`src/content/handbook/systems/inf/distributed/routing.md`
- order：4
- 摘要：多实例/多模型部署需要路由层根据负载、缓存位置、模型版本与 SLO 分配请求；弹性扩缩与实例间 KV 迁移可缓解热点，但引入一致性与调度复杂性。
- 必须覆盖的要点：
  - 路由可基于前缀缓存亲和、队列长度、GPU 利用率与 SLO；vLLM Router/SGLang router 支持 PD 感知与缓存感知负载均衡，Llumnix 支持迁移/抢占
  - 副本扩缩需考虑模型加载时间与冷启动，prewarm 降低尾延迟
  - 跨实例迁移请求或 KV 需处理状态一致性与失败重试
  - 路由与副本数需结合容量模型调优，避免热点与资源碎片
- 绑定来源 ID：distserve、serverlessllm、vllm-router-blog、sglang-router-doc、llumnix-2024、muxserve-2024

### 5. 长上下文并行与分块流水（`sys.inf.distributed.context`）
- 文件：`src/content/handbook/systems/inf/distributed/context.md`
- order：5
- 摘要：当序列长度超过单卡 KV 与算力预算，需要把序列维切分到多卡（context parallel），或把 prefill 切块并与 decode/其他阶段重叠；Ring/USP、LoongServe 弹性序列并行、prefill CP 与 chunked pipeline 是主要路线，代价是通信与调度复杂度。
- 必须覆盖的要点：
  - 序列并行按 token/head 分片 KV，attention 需跨卡交换（all-gather/ring）
  - prefill CP 降低 TTFT，但通信量与上下文长度成正比
  - chunked pipeline PP 把长上下文分块跨阶段流水，平滑显存峰值
  - 长上下文 PD 分离需传输更大 KV，需与稀疏注意力、KV offload 联合设计
  - CP 度受 NVLink/IB 拓扑与批大小约束，需要容量规划
- 绑定来源 ID：ring-attention、usp-2024、loongserve-2024、context-parallel-2024、sglang-chunked-pipeline-blog、sglang-pd-doc

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `distserve` · paper · 2024 · DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving — Zhong et al.；同行评议（OSDI 2024）；Prefill-Decode 分离与 goodput 优化 https://arxiv.org/abs/2401.09670
- `mooncake` · paper · 2024 · Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving — Qin et al.；预印本；以 KVCache 为中心的 PD 分离与缓存池化架构 https://arxiv.org/abs/2407.00079
- `megascale-infer` · paper · 2025 · MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism — Zhu et al.；预印本；MoE attention 与 expert 解耦的专家并行推理 https://arxiv.org/abs/2504.02263
- `llumnix-2024` · paper · 2024 · Llumnix: Dynamic Scheduling for Large Language Model Serving — Biao Sun, Ziming Huang, Hanyu Zhao et al.；跨实例动态调度与 KV 迁移 https://arxiv.org/abs/2406.03243
- `splitwise-2023` · paper · 2023 · Splitwise: Efficient generative LLM inference using phase splitting — Pratyush Patel, Esha Choukse, Chaojie Zhang et al.；PD 阶段分离与异构资源池 https://arxiv.org/abs/2311.18677
- `vllm-router-blog` · blog · 2025 · vLLM Router: A High-Performance and Prefill/Decode Aware Load Balancer for Large-scale Serving — vLLM Team；PD 感知路由与负载均衡 https://blog.vllm.ai/2025/12/13/vllm-router-release.html

单元绑定来源：
- `context-parallel-2024` · paper · 2024 · Context Parallelism for Scalable Million-Token Inference — Amy Yang, Jingyi Yang, Aya Ibrahim et al.；Context Parallelism：百万 token 级训练/推理的上下文并行 https://arxiv.org/abs/2411.01783
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `distserve` · paper · 2024 · DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving — Zhong et al.；同行评议（OSDI 2024）；Prefill-Decode 分离与 goodput 优化 https://arxiv.org/abs/2401.09670
- `llumnix-2024` · paper · 2024 · Llumnix: Dynamic Scheduling for Large Language Model Serving — Biao Sun, Ziming Huang, Hanyu Zhao et al.；跨实例动态调度与 KV 迁移 https://arxiv.org/abs/2406.03243
- `lmcache-repo` · project · 2025 · LMCache: KV Cache Layer — LMCache；KV 缓存分层/共享层开源实现（链接检查超时或失败，未完成自动核验） https://github.com/LMCache/LMCache
- `loongserve-2024` · paper · 2024 · LoongServe: Efficiently Serving Long-Context Large Language Models with Elastic Sequence Parallelism — Bingyang Wu, Shengyu Liu, Yinmin Zhong et al.；长上下文弹性序列并行服务 https://arxiv.org/abs/2404.09526
- `megascale-infer` · paper · 2025 · MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism — Zhu et al.；预印本；MoE attention 与 expert 解耦的专家并行推理 https://arxiv.org/abs/2504.02263
- `mooncake` · paper · 2024 · Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving — Qin et al.；预印本；以 KVCache 为中心的 PD 分离与缓存池化架构 https://arxiv.org/abs/2407.00079
- `muxserve-2024` · paper · 2024 · MuxServe: Flexible Spatial-Temporal Multiplexing for Multiple LLM Serving — Jiangfei Duan, Runyu Lu, Haojie Duanmu et al.；多模型时空复用 https://arxiv.org/abs/2404.02015
- `ring-attention` · paper · 2023 · Ring Attention with Blockwise Transformers for Near-Infinite Context — Liu et al.；同行评议（ICLR 2024）；序列维分块与通信重叠 https://arxiv.org/abs/2310.01889
- `serverlessllm` · paper · 2024 · ServerlessLLM: Low-Latency Serverless Inference for Large Language Models — Fu et al.；同行评议（OSDI 2024）；分层存储加载与模型冷启动优化 https://arxiv.org/abs/2401.14351
- `sglang-chunked-pipeline-blog` · blog · 2026 · Pipeline Parallelism in SGLang: Scaling to Million-Token Contexts and Beyond — SGLang Team；长上下文分块流水并行 https://lmsys.org/blog/2026-01-15-chunked-pipeline/
- `sglang-hicache-distributed-blog` · blog · 2026 · HiCache Across Multi-Parallelism and Distributed Serving — SGLang Team；分布式 HiCache https://lmsys.org/blog/2026-11-02-hicache-distributed-serving/
- `sglang-pd-doc` · docs · 2025 · PD Disaggregation - SGLang — SGLang Team；PD 分离 https://docs.sglang.io/docs/advanced_features/pd_disaggregation
- `sglang-pdmux-blog` · blog · 2025 · PD-Multiplexing: Unlocking High-Goodput LLM Serving with GreenContext — SGLang Team；PD 时分复用（GreenContext），在分离与共置之间取值 https://lmsys.org/blog/2025-09-28-pdmux/
- `sglang-router-doc` · docs · 2025 · DP, DPA and sgl-router - SGLang — SGLang Team；DP/DPA 与路由 https://docs.sglang.io/docs/advanced_features/dp_dpa_router_guide
- `splitwise-2023` · paper · 2023 · Splitwise: Efficient generative LLM inference using phase splitting — Pratyush Patel, Esha Choukse, Chaojie Zhang et al.；PD 阶段分离与异构资源池 https://arxiv.org/abs/2311.18677
- `trtllm-disagg-doc` · docs · 2025 · Disaggregated Serving - TensorRT LLM — NVIDIA；TensorRT-LLM PD 分离 https://nvidia.github.io/TensorRT-LLM/features/disagg-serving.html
- `usp-2024` · paper · 2024 · USP: A Unified Sequence Parallelism Approach for Long Context Generative AI — Jiarui Fang, Shangchun Zhao；统一序列并行 https://arxiv.org/abs/2405.07719
- `vllm-disagg-doc` · docs · 2025 · Disaggregated Prefilling - vLLM — vLLM Team；PD 分离文档 https://docs.vllm.ai/en/latest/features/disagg_prefill.html
- `vllm-large-scale-serving-blog` · blog · 2025 · vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP — vLLM Team；Wide-EP、Dual-Batch Overlap、EPLB 与 PD 分离 https://blog.vllm.ai/2025/12/17/large-scale-serving.html
- `vllm-router-blog` · blog · 2025 · vLLM Router: A High-Performance and Prefill/Decode Aware Load Balancer for Large-scale Serving — vLLM Team；PD 感知路由与负载均衡 https://blog.vllm.ai/2025/12/13/vllm-router-release.html

## 技术演进上下文

- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）
- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- Agent Infra 工程师（`agent-infra`）：前沿 · 长时沙箱与隔离前沿

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
