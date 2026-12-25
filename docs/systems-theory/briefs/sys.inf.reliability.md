# 写作简报 · 可靠性、容错与多租户

- 主题 ID：`sys.inf.reliability`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/reliability.md`
- 单元目录：`src/content/handbook/systems/inf/reliability/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.serving, sys.inf.distributed
- 相关主题：agt.infra.scheduling, agt.infra.scaling, sys.train.cluster
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理服务承载多租户与长时运行，需要处理实例故障、模型/权重更新、缓存一致性、过载与隔离；通过健康检查、重试与幂等、副本冗余、配额与资源隔离，保证可用性与 SLO 在异常下不崩塌。

## 本模块知识单元（按顺序写独立文件）

### 1. 故障检测、重试与降级（`sys.inf.reliability.fault`）
- 文件：`src/content/handbook/systems/inf/reliability/fault.md`
- order：1
- 摘要：推理节点可能 OOM、GPU 掉卡、进程崩溃或网络分区；服务需要健康探针、请求超时与幂等重试、自动重启与流量摘除，并准备较小模型或较短输出的降级方案。
- 必须覆盖的要点：
  - 区分可重试错误（超时、连接失败）与不可重试错误（上下文超长、安全拒绝）
  - 流式响应中断后重试需处理已输出 token，避免重复计费与重复文本
  - 健康检查覆盖进程存活、模型加载、GPU 状态与队列积压
  - 降级策略包括降级模型、限制最大输出长度与拒绝低优先级请求
  - 除崩溃/掉卡外，KV 容量与前缀缓存可触发亚稳态：短请求也会排队恶化；需要准入、驱逐、告警与快速引擎恢复
- 绑定来源 ID：k8s-docs、vllm-docs、kv-metastability-2026、prefix-metastability-2026

### 2. 冷启动、模型加载与弹性（`sys.inf.reliability.coldstart`）
- 文件：`src/content/handbook/systems/inf/reliability/coldstart.md`
- order：2
- 摘要：推理副本扩缩或故障恢复时需加载数十 GB 权重，冷启动可达数十秒；ServerlessLLM 通过分层存储、预取与流水线加载降低启动延迟，配合副本预热与预测性扩缩。
- 必须覆盖的要点：
  - 模型加载受存储带宽限制，从对象存储拉取可能成为瓶颈
  - ServerlessLLM 利用本地 NVMe 缓存与并行或流水加载缩短启动
  - 预热（warmup）执行若干 dummy 请求以触发内核编译与 CUDA Graph 捕获
  - 弹性扩缩需预测流量或保留缓冲副本，避免扩容滞后导致 SLO 违约
  - 权重加载可用 R-Fork/快速恢复缓存与 sleep mode 零重载切换；预热需触发内核编译与 CUDA Graph 捕获
- 绑定来源 ID：serverlessllm、sglang-fast-recovery-blog、vllm-sleep-blog

### 3. 多租户隔离与配额（`sys.inf.reliability.tenant`）
- 文件：`src/content/handbook/systems/inf/reliability/tenant.md`
- order：3
- 摘要：多租户共享推理集群需要隔离显存与 KV cache、调度优先级与数据访问；按租户配额限流、前缀缓存隔离与访问认证可防止噪声邻居与跨租户缓存泄露。
- 必须覆盖的要点：
  - 按租户设置请求速率、并发数与 token 配额，防止单租户耗尽资源
  - 前缀缓存键必须包含模型/tokenizer/租户/权限域，避免共享 KV 跨租户泄露；KV 管理侧信道与差分隐私前缀共享是新的隔离边界
  - 调度优先级与公平队列保障付费等级与延迟 SLA
  - 日志、审计与计费需按租户聚合，支持配额告警与追责
- 绑定来源 ID：alpaserve、sglang、prompt-leakage-2026、dp-prefix-2026、sglang-security-blog

### 4. 模型更新、回滚与一致性（`sys.inf.reliability.update`）
- 文件：`src/content/handbook/systems/inf/reliability/update.md`
- order：4
- 摘要：模型版本更新需要滚动发布、灰度流量与快速回滚；权重切换时需处理进行中的请求、KV 缓存失效与引擎版本兼容，避免长连接与流式请求被中断。
- 必须覆盖的要点：
  - 滚动更新按副本逐批切换，先健康检查再导流，保留旧版本以便回滚
  - 长连接与流式请求在版本切换时优雅排空（drain）而非强杀
  - 模型、tokenizer 与引擎版本需绑定，避免权重与模板不匹配
  - 灰度与影子流量可评估新版本质量与延迟，再扩大比例
  - 模型更新需使旧版本 KV cache 全量失效/换命名空间，并绑定 tokenizer 与引擎版本；sleep mode/权重缓存可加速切换
- 绑定来源 ID：vllm-docs、k8s-docs、vllm-sleep-blog、sglang-fast-recovery-blog、prefix-metastability-2026

### 5. 确定性推理与训练-推理一致性（`sys.inf.reliability.determinism`）
- 文件：`src/content/handbook/systems/inf/reliability/determinism.md`
- order：5
- 摘要：动态批大小与内核归约顺序导致即使 temperature=0 也可能输出不同；确定性推理要求 batch-invariant 内核、固定归约与一致的数据路径，是 RL rollout、回归测试与多厂商部署可信性的基础。
- 必须覆盖的要点：
  - 批大小变化会改变 GEMM/attention 归约顺序，导致数值漂移
  - batch-invariant kernel 与固定算子顺序可实现逐位一致
  - 确定性推理对 on-policy RL、调试与审计重要
  - 跨 GPU 代际/厂商的确定性更困难，需要全栈固定（SamePath）
  - 性能与确定性需权衡，按场景选择严格/近似模式并监控
- 绑定来源 ID：samepath-2026、sglang-deterministic-doc、sglang-deterministic-blog、vllm-bitwise-blog

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `serverlessllm` · paper · 2024 · ServerlessLLM: Low-Latency Serverless Inference for Large Language Models — Fu et al.；同行评议（OSDI 2024）；分层存储加载与模型冷启动优化 https://arxiv.org/abs/2401.14351
- `alpaserve` · paper · 2023 · AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving — Li et al.；同行评议（OSDI 2023）；多模型统计复用与 SLO 保障 https://arxiv.org/abs/2302.11665
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `samepath-2026` · paper · 2026 · SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors — Yifei Wang et al.；预印本（2026-12-07）；BF16 跨 NVIDIA/AMD GPU 的逐位确定性推理与全栈固定算子顺序；arXiv 2612.11575 https://arxiv.org/abs/2612.11575
- `sglang-deterministic-doc` · docs · 2025 · Deterministic Inference - SGLang — SGLang Team；batch-invariant/确定性推理 https://docs.sglang.io/docs/advanced_features/deterministic_inference
- `prompt-leakage-2026` · paper · 2026 · Your Cache Leaves a Trail: Prompt Leakage through CPU-GPU KV-Cache Management — Chong Zhang, Peng Sun, Xiang Li et al.；CPU-GPU KV cache 管理导致的提示词泄露 https://arxiv.org/abs/2612.27785

单元绑定来源：
- `alpaserve` · paper · 2023 · AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving — Li et al.；同行评议（OSDI 2023）；多模型统计复用与 SLO 保障 https://arxiv.org/abs/2302.11665
- `dp-prefix-2026` · paper · 2026 · DP-Prefix: Differentially Private Prefix Cache Sharing on LLM Serving Systems — Seokjin Hwang, Kiwan Maeng；差分隐私前缀缓存共享 https://arxiv.org/abs/2612.23651
- `k8s-docs` · docs · 2025 · Kubernetes documentation — Kubernetes Authors；官方文档（一手） https://kubernetes.io/docs/home/
- `kv-metastability-2026` · paper · 2026 · Understanding and Preventing KV Capacity Driven Metastability in Agentic LLM Serving — Euijun Chung, Jae Hyung Ju, Junhyeok Park et al.；Agent 服务中 KV 容量驱动的亚稳态 https://arxiv.org/abs/2612.38927
- `prefix-metastability-2026` · paper · 2026 · Short Prompts, Still Trapped: A Metastable Prefix-Cache Failure in vLLM — Nurmukhammed Kalmamatov, Munara Tolubaeva；vLLM 前缀缓存的亚稳态故障 https://arxiv.org/abs/2612.37815
- `prompt-leakage-2026` · paper · 2026 · Your Cache Leaves a Trail: Prompt Leakage through CPU-GPU KV-Cache Management — Chong Zhang, Peng Sun, Xiang Li et al.；CPU-GPU KV cache 管理导致的提示词泄露 https://arxiv.org/abs/2612.27785
- `samepath-2026` · paper · 2026 · SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors — Yifei Wang et al.；预印本（2026-12-07）；BF16 跨 NVIDIA/AMD GPU 的逐位确定性推理与全栈固定算子顺序；arXiv 2612.11575 https://arxiv.org/abs/2612.11575
- `serverlessllm` · paper · 2024 · ServerlessLLM: Low-Latency Serverless Inference for Large Language Models — Fu et al.；同行评议（OSDI 2024）；分层存储加载与模型冷启动优化 https://arxiv.org/abs/2401.14351
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `sglang-deterministic-blog` · blog · 2025 · Towards Deterministic Inference in SGLang and Reproducible RL Training — SGLang Team；确定性推理与可复现 RL 训练 https://lmsys.org/blog/2025-09-22-sglang-deterministic/
- `sglang-deterministic-doc` · docs · 2025 · Deterministic Inference - SGLang — SGLang Team；batch-invariant/确定性推理 https://docs.sglang.io/docs/advanced_features/deterministic_inference
- `sglang-fast-recovery-blog` · blog · 2026 · Fast Engine Recovery: Sub-Second Engine Restart for SGLang via Weight Cache Daemon — SGLang Team；快速引擎恢复与权重缓存 https://lmsys.org/blog/2026-08-21-sglang-fast-recovery/
- `sglang-security-blog` · blog · 2026 · SGLang security update: improving request isolation — SGLang Team；请求隔离安全更新 https://lmsys.org/blog/2026-10-26-cf-security/
- `vllm-bitwise-blog` · blog · 2025 · No More Train-Inference Mismatch: Bitwise Consistent On-Policy Reinforcement Learning with vLLM and TorchTitan — vLLM Team；训练-推理逐位一致 https://blog.vllm.ai/2025/11/10/bitwise-consistent-train-inference.html
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/
- `vllm-sleep-blog` · blog · 2025 · Zero-Reload Model Switching with vLLM Sleep Mode — vLLM Team；休眠模式与零重载模型切换 https://blog.vllm.ai/2025/10/26/sleep-mode.html

## 技术演进上下文

- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 分布式与推理服务基础

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
