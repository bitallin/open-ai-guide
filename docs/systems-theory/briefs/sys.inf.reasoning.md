# 写作简报 · 推理负载与 Test-Time Scaling 服务

- 主题 ID：`sys.inf.reasoning`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/reasoning.md`
- 单元目录：`src/content/handbook/systems/inf/reasoning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.kv, sys.inf.serving
- 相关主题：sys.inf.batching, sys.inf.spec, sys.inf.quant, core.reasoning.tts, core.reasoning.search, core.rl.agentic
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理模型与 Agent 把计算从训练后移到推理期：更长的思维链、并行采样与验证、多轮工具调用使输出长度、KV 占用和请求形态显著偏离传统 chat。本主题覆盖负载建模、并行采样/树搜索、会话/程序级调度以及思考预算与压缩，目标是让服务在质量、尾延迟和成本之间按 SLO 取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 推理负载与 Test-Time Scaling 特征（`sys.inf.reasoning.load`）
- 文件：`src/content/handbook/systems/inf/reasoning/load.md`
- order：1
- 摘要：推理模型把更多计算放到推理期：长链思考、并行采样与验证使输出长度与算力需求分布显著右移；服务系统需区分思考 token 与答案 token，按输出长度分布、样本数和验证成本建模容量与成本。
- 必须覆盖的要点：
  - 长 CoT 把单请求 decode 步数推到千级甚至万级，输出 token 主导延迟、显存与能耗
  - test-time scaling 有串行长思考与并行采样/验证（best-of-N、树搜索）两条路线，资源形态不同
  - 并行采样使 KV 与 decode 批按分支数放大，需要前缀共享与结果聚合
  - 需按 reasoning/answer token 分账，并按 P50/P99 输出长度做容量规划
  - 准确率随采样数的边际收益递减，系统应按边际收益决定采样预算
- 绑定来源 ID：deepseek-r1-2025、s1-2025、snell-2024-tts、monkeys-2024

### 2. 并行采样、树搜索与验证服务（`sys.inf.reasoning.parallel`）
- 文件：`src/content/handbook/systems/inf/reasoning/parallel.md`
- order：2
- 摘要：best-of-N、beam search、树状推理（ToT/MCTS）在服务端表现为共享前缀的多分支 decode 与验证器调用；引擎需提供 fork/join 原语、分支 KV 管理与树形验证，调度要兼顾分支公平与尾延迟。
- 必须覆盖的要点：
  - 并行采样 n>1 共享提示前缀 KV，分支按需复制，KV 预算随 n 增长
  - 树搜索按节点扩展/剪枝，需要动态分支、取消与结果汇总原语
  - 验证器/奖励模型可与生成同池或独立部署，避免验证尾延迟放大端到端 SLO
  - 树注意力可一次验证多个草稿分支，与投机解码的树形候选统一
  - 按请求组而非单序列计量 token 与缓存占用
- 绑定来源 ID：monkeys-2024、sglang、eagle2、specinfer-2023、sequoia-2024

### 3. Agent 工作流与会话级服务（`sys.inf.reasoning.agent`）
- 文件：`src/content/handbook/systems/inf/reasoning/agent.md`
- order：3
- 摘要：Agent 请求由多轮对话、工具调用、分支与重试组成的会话/程序构成；调度单元应从单请求上升到程序或会话，利用工具等待间隙切换请求，并复用会话前缀 KV、隔离租户与恢复中断。
- 必须覆盖的要点：
  - 以程序/会话为调度单元，按依赖、优先级与 deadline 排队
  - 工具调用等待期间释放或切换 GPU，避免占着显存空等
  - 会话前缀 radix cache 用软引用保护活跃会话，可被紧急回收
  - 多租户/多会话需缓存域隔离、取消、超时与幂等重试
  - 端到端任务 SLO（完成时间/成功率）比单 token 延迟更贴近体验
- 绑定来源 ID：autellix-2025、infercept-2024、symbiosys-2026、sglang-session-cache-doc、vllm-router-blog

### 4. 思考预算、压缩与尾延迟控制（`sys.inf.reasoning.control`）
- 文件：`src/content/handbook/systems/inf/reasoning/control.md`
- order：4
- 摘要：推理模型输出长度不可预测，必须用思考预算、推理轨迹压缩/修剪与上下文压缩控制尾延迟与容量；这些机制需与准入、抢占和降级联动，避免单请求耗尽队列。
- 必须覆盖的要点：
  - thinking budget 分为提示软约束与 grammar/logit 硬约束，硬约束才能保证 token 上限
  - 推理轨迹压缩/修剪减少重算与 KV 占用，但可能损伤准确率，需按任务校准
  - 上下文压缩与会话摘要降低多轮/Agent 的 prefill 与 KV 增长
  - 预算、最大输出长度应与队列长度和 SLO 联动，过载时降级
  - 长尾输出需要单独监控 P95/P99 与输出 token 分布
- 绑定来源 ID：sglang-thinking-budget-doc、sglang-rac-doc、reasoning-pruning-2025、deepseek-r1-2025、sglang-session-cache-doc

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `autellix-2025` · paper · 2025 · Autellix: An Efficient Serving Engine for LLM Agents as General Programs — Michael Luo, Xiaoxiang Shi, Colin Cai et al.；Agent 程序级调度引擎 https://arxiv.org/abs/2502.13965
- `symbiosys-2026` · paper · 2026 · SymbioSys: Co-Adapting Agentic Workflows and LLM Serving Capacity — Yufan Du, Yuhang Du, Chengxuan Wang et al.；Agent 工作流与服务容量的协同适配 https://arxiv.org/abs/2612.32668
- `sglang-thinking-budget-doc` · docs · 2026 · Thinking Budget - SGLang — SGLang Team；思考预算的控制方式 https://docs.sglang.io/docs/advanced_features/thinking_budget
- `sglang-session-cache-doc` · docs · 2026 · Session-Aware Radix Cache - SGLang — SGLang Team；会话 radix 缓存（软保护） https://docs.sglang.io/docs/advanced_features/session_radix_cache
- `vllm-semantic-router-blog` · blog · 2025 · vLLM Semantic Router: Next Phase in LLM inference — vLLM Team；语义路由 https://blog.vllm.ai/2025/09/11/semantic-router.html

单元绑定来源：
- `autellix-2025` · paper · 2025 · Autellix: An Efficient Serving Engine for LLM Agents as General Programs — Michael Luo, Xiaoxiang Shi, Colin Cai et al.；Agent 程序级调度引擎 https://arxiv.org/abs/2502.13965
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `eagle2` · paper · 2024 · EAGLE-2: Faster Inference of Language Models with Dynamic Draft Trees — Li et al.；预印本；按置信度动态扩展草稿树 https://arxiv.org/abs/2406.16858
- `infercept-2024` · paper · 2024 · InferCept: Efficient Intercept Support for Augmented Large Language Model Inference — Reyna Abhyankar, Zijian He, Vikranth Srivatsa et al.；增强推理（检索/验证）的拦截调度支持 https://arxiv.org/abs/2402.01869
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `reasoning-pruning-2025` · paper · 2025 · Reasoning Models Can be Accurately Pruned Via Chain-of-Thought Reconstruction — Ryan Lucas, Kayhan Behdin, Zhipeng Wang et al.；基于 CoT 重建的推理模型剪枝 https://arxiv.org/abs/2509.12464
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `sequoia-2024` · paper · 2024 · Sequoia: Scalable, Robust, and Hardware-aware Speculative Decoding — Zhuoming Chen, Avner May, Ruslan Svirschevski et al.；可扩展、硬件感知的投机解码 https://arxiv.org/abs/2402.12374
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `sglang-rac-doc` · docs · 2026 · Reasoning-Aware Compression - SGLang — SGLang Team；推理模型 CoT 校准压缩 https://docs.sglang.io/docs/advanced_features/reasoning_aware_compression
- `sglang-session-cache-doc` · docs · 2026 · Session-Aware Radix Cache - SGLang — SGLang Team；会话 radix 缓存（软保护） https://docs.sglang.io/docs/advanced_features/session_radix_cache
- `sglang-thinking-budget-doc` · docs · 2026 · Thinking Budget - SGLang — SGLang Team；思考预算的控制方式 https://docs.sglang.io/docs/advanced_features/thinking_budget
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `specinfer-2023` · paper · 2023 · SpecInfer: Accelerating Generative Large Language Model Serving with Tree-based Speculative Inference and Verification — Xupeng Miao, Gabriele Oliaro, Zhihao Zhang et al.；树形投机推理与验证 https://arxiv.org/abs/2305.09781
- `symbiosys-2026` · paper · 2026 · SymbioSys: Co-Adapting Agentic Workflows and LLM Serving Capacity — Yufan Du, Yuhang Du, Chengxuan Wang et al.；Agent 工作流与服务容量的协同适配 https://arxiv.org/abs/2612.32668
- `vllm-router-blog` · blog · 2025 · vLLM Router: A High-Performance and Prefill/Decode Aware Load Balancer for Large-scale Serving — vLLM Team；PD 感知路由与负载均衡 https://blog.vllm.ai/2025/12/13/vllm-router-release.html

## 技术演进上下文

- 阶段「核心瓶颈」：KV cache 的预留碎片与容量、prefill 对 decode 的阻塞、长上下文与多租户下的尾延迟、以及 decode 的串行依赖共同限制吞吐和延迟；GPU 算力常被低效访存浪费，显存成为并发上限。（局限：这些瓶颈分布在内存管理、调度与算法层，单一层面的修补往往把问题转移到别处。）
- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「当前主流」：当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。（局限：服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。）
- 阶段「前沿探索」：前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。（局限：KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。
