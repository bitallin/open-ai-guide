# 推理优化工程师职业指南 · 岗位调研日志

## 调研范围与方法

- 调研日期：2026-12-26。检索对象为 2026-12 可访问的官方 ATS 接口与招聘页面原文（Ashby posting API、Greenhouse board API、腾讯招聘官方接口），以企业官方发布原文为一手证据；不使用第三方聚合页、搜索摘要或薪资传闻证明职责与门槛。
- 岗位识别不按 title 字面：同时检索 Inference Performance、Model Serving Platform、Inference Runtime、Model Runtime、AI Inference Engineer、GPU Inference、Kernel Engineer、AI Performance Engineer、LLM Inference Optimization、推理加速、推理优化、推理引擎研发、多模态推理等，按“实际负责的延迟/吞吐/质量/成本问题”归类。
- 证据分级：A 级 = 官方岗位正文可读且含具体职责/条件（本指南 30 条），用于能力建模与边界；技术报告/论文/官方文档用于机制、趋势与开放问题，不用于证明招聘门槛。岗位样本是 2026-12 的截面，不代表全行业所有岗位。
- 数据文件：`output/research/inference-jobs.json` 保存 30 条岗位元数据；`output/research/inference-jobs-raw.json` 保存抓取正文，供复核。

## 30 条 A 级岗位样本

| ID | 组织 | 岗位原文 | 地点 / 发布 | 职责信号 | 特定条件（不外推） |
| --- | --- | --- | --- | --- | --- |
| J-IO-01 | OpenAI | [Software Engineer, Model Serving Platform (Performance)](https://jobs.ashbyhq.com/openai/afbb911e-31db-4cfc-959a-87bbe8912f09) | San Francisco / 2026-12-14 | 优化 API gateway→路由→模型执行→token 流式返回全路径；追踪慢请求、剖析 Rust 服务、跨团队定位并端到端量测收益。 | Model Serving Platform 团队，Responses API 是重点；同时要求分布式系统与性能工程，属于平台型推理岗位。 |
| J-IO-02 | OpenAI | [Software Engineer, Model Runtime](https://jobs.ashbyhq.com/openai/ec317080-e2d2-4a73-93e6-e0a9ae6fdf96) | San Francisco / 2026-08-24 | 为自研硅片设计 LLM 推理 runtime：调度、连续批处理、内存与 KV 管理、跨芯片/机架执行、性能建模与可观测性。 | 自研 AI accelerator 与软硬件协同方向，要求低层 runtime 能力；不代表所有推理岗位都要做芯片 runtime。 |
| J-IO-03 | OpenAI | [Software Engineer, Inference Services - Multicloud](https://jobs.ashbyhq.com/openai/1fcff8ac-eb85-47f9-9206-62937dcb1f3b) | San Francisco / 2026-12-03 | 在 AWS/GCP 等多云环境交付高性能高可用推理服务；排查集群网络、GPU 容量、负载均衡与推理引擎瓶颈，建设可观测与调试工具。 | 多云计算与跨云交付是该团队形态，不作为所有推理岗位的通用入门要求。 |
| J-IO-04 | Thinking Machines | [Research Engineer, Infrastructure, Inference](https://jobs.ashbyhq.com/ThinkingMachines/4087e0f6-4295-419a-ba02-08e95a74ceea) | San Francisco / 2026-08-04 | 让推理更快、更省、更可靠且可复现；面向新架构优化延迟、吞吐、带宽、显存与硬件 FLOPs 利用率。 | “evergreen” 人才池岗位；偏研究工程与模型—系统协同，强调 reproducible inference。 |
| J-IO-05 | Thinking Machines | [Research Engineer, Infrastructure, Kernels](https://jobs.ashbyhq.com/ThinkingMachines/2d7a9e99-836a-475b-9ae3-b6b1df8baa6d) | San Francisco / 2026-08-04 | 编写 CUDA/CuTe/Triton 高性能内核，优化低精度算术与内存带宽，跨硬件代际剖析并连接算法与硬件。 | 内核/编译深度分支；不是所有推理工程师都需写到 CuTe/PTX 层。 |
| J-IO-06 | Baseten | [Software Engineer - Inference Performance](https://jobs.ashbyhq.com/baseten/7cb19a05-8e5b-44cf-b3e7-19949e2eff04) | San Francisco / 2026-10-05 | 横跨推理引擎、runtime、调度、serving 与路由做性能工程；从第一性原理追问时间与显存去向，落地 PD 分离、投机解码与 KV 管理。 | 平台产品形态，面向多客户工作负载；强调全链路性能而非单点 kernel。 |
| J-IO-07 | Baseten | [Software Engineer - Model Performance Systems](https://jobs.ashbyhq.com/baseten/75d7beac-0298-40fa-b206-2e0c0c08a64f) | San Francisco / 2026-01-07 | 建自动化性能“速度表与诊断”系统：质量基准（GSM8K/MMLU）+ 定制性能套件（长上下文、KV 复用、分离部署），用 profiler 归因并维护开源工具体系。 | 质量—性能联合基准与内部开发环境是岗位特定职责，但反映“实验基础设施”能力的重要性。 |
| J-IO-08 | Baseten | [Software Engineer - GPU Kernels](https://jobs.ashbyhq.com/baseten/ddb5bc98-6116-49a2-802e-1c05398663f1) | San Francisco / 2025-07-17 | 优化 GEMM、attention 与 MoE routing 内核；CUDA/PTX、访存合并、Tensor Core、FP8/FP4、稀疏与算子—通信重叠。 | 内核方向要求 PTX/架构级能力；属于专业分支而非推理岗位统一门槛。 |
| J-IO-09 | Modal | [Member of Technical Staff - ML Performance](https://jobs.ashbyhq.com/modal/af17da5e-23ca-4802-854d-5f0546e1ed32) | New York / 2026-04-21 | 优化语言与扩散模型推理吞吐/延迟，推进开源内核与容器 runtime；关注 SM occupancy、计算受限改写与 host 开销。 | 偏 GPU 性能与系统底层；Modal serverless 运行时是业务背景。 |
| J-IO-10 | Modal | [Member of Technical Staff - Inference Runtime](https://jobs.ashbyhq.com/modal/6195f552-ca6f-4540-b7f6-e7e6054e47ad) | San Francisco / 2026-10-05 | 负责容器 runtime 栈：Linux、容器、文件系统、存储、GPU 驱动、RDMA 与分布式系统；降低冷启动、提升 token 吞吐、保持隔离。 | 强调容器/冷启动/多租户隔离，是 serverless 推理平台的特定形态。 |
| J-IO-11 | Perplexity | [Member of Technical Staff (AI Inference Engineer)](https://jobs.ashbyhq.com/Perplexity/8a976851-9bef-4b07-8d36-567fa9540aef) | San Francisco / 2026-04-13 | 支持 retrieval、生成与多模态模型：权重加载、请求调度、KV 管理、API gateway；CUDA→CuTe DSL 迁移；Rust serving runtime；从网络入口到连续批处理与内核交错的全链路剖析。 | Rust/CUDA/CuTe DSL 技术栈与搜索业务强相关；体现异构硬件可移植与端到端 tracing 能力。 |
| J-IO-12 | Cohere | [Staff Software Engineer, Inference Infrastructure](https://jobs.ashbyhq.com/cohere/41f23dad-9da2-451a-bd1e-a1800437cb64) | United States / 2026-01-12 | 与多团队把优化后的模型部署到低延迟、高吞吐、高可用生产；Kubernetes、GPU 工作负载、多云/混合部署与计算/存储/网络成本管理。 | Staff 级与多云企业部署形态；强调分布式系统与资源成本，而非模型算法。 |
| J-IO-13 | Cohere | [Senior/Staff Software Engineer (Back-End), Inference](https://jobs.ashbyhq.com/cohere/14aef6d9-763e-4f56-a498-206fb31dd0c6) | Canada / 2026-10-15 | 建设 Model Vault 推理平台后端：身份、部署管理、计量、计费、安全、隐私与机密计算，服务企业规模。 | 平台控制面/商业与机密部署方向；说明推理工程师可走平台与治理分支，但不是所有岗位都需做计费。 |
| J-IO-14 | Fireworks | [Member of Technical Staff, Performance Optimization](https://jobs.ashbyhq.com/fireworks/7ad6d17e-950e-4413-be33-9c1489f069d8) | San Mateo / 2025-05-06 | 优化 LLM、VLM 与视频模型全栈性能：低层 GPU kernel 到大规模分布式系统，定位瓶颈并改善延迟、吞吐、显存与计算效率。 | 生成式多模态平台背景；对 GPU 内核与分布式系统同时有要求。 |
| J-IO-15 | Cerebras | [Software Engineer, GPU Inference](https://jobs.ashbyhq.com/cerebras/1c8cdbc4-bd74-46df-9645-bb910eaa7a37) | Sunnyvale / 2025-11-25 | 生产化 GPU 推理栈（API、服务 worker、vLLM/PyTorch/ROCm、节点与机架）；负责 TTFT、吞吐、尾延迟与容量效率；建设部署、升级、回滚、健康检查与恢复。 | AMD GPU fleet 与软硬件栈特定；体现“性能 + 可靠性 + 容量”一体化职责。 |
| J-IO-16 | Cerebras | [Software Engineer, Inference Platform](https://jobs.ashbyhq.com/cerebras/80775253-7fba-4a3b-87ee-0e70ce8e995c) | Sunnyvale / 2026-06-20 | 建设推理编排层：Kubernetes operator、服务安全策略、CI/CD、可观测性、故障域与服务边界。 | 平台控制面方向，强调分布式编排而非单模型优化。 |
| J-IO-17 | Cerebras | [Kernel Engineer](https://jobs.ashbyhq.com/cerebras/1fd0045d-8469-4dc6-ab13-d4fd0bf26f8b) | Sunnyvale / 2026-02-23 | 设计/调优/验证 ML 与 HPC 内核，利用并行算法与底层 DSL 放大专用硬件利用率。 | 专用 WSE 架构与 CSL 语言；属于硬件专用内核分支，不可外推为通用要求。 |
| J-IO-18 | Snowflake | [Senior/Staff System Research Engineer – LLM Inference Optimization](https://jobs.ashbyhq.com/snowflake/9e0ae021-f264-4efb-bc80-26c04bd06df6) | Bellevue / 2026-09-21 | 研究并落地分布式 serving、runtime、GPU 执行与关键内核；探索投机/并行解码、PD 分离、自适应并行、连续批处理、KV 管理、量化与通信优化；用自动化剖析、配置搜索与实验选择策略。 | 研究型系统岗位，强调自适应与自动化；要求 senior/staff 与跨层研究能力。 |
| J-IO-19 | Anthropic | [Staff + Senior Software Engineer, Inference Infrastructure](https://job-boards.greenhouse.io/anthropic/jobs/5245851008) | SF/NYC/Seattle / 2026-12-10 | 负责从智能路由到跨多种加速器的 fleet 级编排；在多个加速器家族、多云与 compute-agnostic 推理部署上提升效率与可靠性。 | Staff+/Senior；跨硬件多云是大规模前沿实验室形态，不代表初级岗位门槛。 |
| J-IO-20 | Anthropic | [Staff + Senior Software Engineer, Inference](https://job-boards.greenhouse.io/anthropic/jobs/5385998008) | Ontario / 2026-12-10 | 构建并维护服务 Claude 的推理系统：路由、fleet 编排、容量效率与前沿模型研究基础设施，跨硬件与多环境。 | 加拿大多伦多岗位；偏推理系统与编排，而非算法研究。 |
| J-IO-21 | Anthropic | [Staff+ Software Engineer, Inference Velocity](https://job-boards.greenhouse.io/anthropic/jobs/5257650008) | Remote-Friendly / 2026-12-10 | 作为 Inference Developer Productivity 技术负责人，提升工程师构建、测试与发布推理软件的速度，覆盖 GPU/TPU/Trainium 工具链和工作流。 | 开发者生产力与多硬件平台特定方向；说明工具链与可复现实验也是推理组织能力。 |
| J-IO-22 | Anthropic | [Staff+ Software Engineer, ML Inference Path](https://job-boards.greenhouse.io/anthropic/jobs/5419869008) | San Francisco / 2026-12-23 | 建设安全分类器与防御模型的实时推理基础设施；优化延迟/吞吐、监控分类器性能与数据质量、自动化测试/部署/回滚。 | Safeguards 安全推理特定场景；强调低延迟与安全关键可靠性。 |
| J-IO-23 | SambaNova | [Senior AI Performance Engineer](https://sambanova.ai/sambanova-available-positions/?gh_jid=5719052004) | San Jose / 2026-12-04 | 在 SambaNova 平台 bring-up 与优化 DeepSeek/Llama/Qwen 等模型；跨 compiler、runtime、hardware 剖析并提升吞吐与延迟，引入量化、调度与显存优化。 | RDU 数据流架构与 Samba 软件栈特定；模型 bring-up 与性能工程是核心。 |
| J-IO-24 | SambaNova | [Runtime Engineer - New Grad](https://sambanova.ai/sambanova-available-positions/?gh_jid=6224843004) | Austin/San Jose / 2026-10-27 | 开发内核驱动与用户态 runtime、定位节点内/跨节点网络瓶颈、构建 profiling/debug 工具，在大型多节点系统验证 runtime。 | 新毕业生运行时方向，要求 C/C++/Rust、RDMA/NCCL/UCX 与 Linux 驱动基础；属于底层系统分支。 |
| J-IO-25 | Baseten | [Software Engineer - Inference Platform](https://jobs.ashbyhq.com/baseten/14c4a663-0b1f-4c11-93ff-1359741ee456) | San Francisco / 2026-10-05 | 建设大规模分布式 LLM 推理 runtime：路由、自动扩缩、调度与 runtime 管理；KV-cache-aware routing、多云容量管理、Kubernetes 部署编排。 | 平台/产品型岗位，偏控制面与资源编排；仍需理解 KV 路由与性能指标。 |
| J-IO-26 | 腾讯 | [腾讯专有云-大模型推理优化工程师-深圳/北京](https://careers.tencent.com/detail.html?postId=2105251548329324544) | 深圳 / 2026 | 私有云 MaaS 推理架构（调度、路由、多实例、多卡多机）；优化吞吐、并发、TTFT/TPOT 与显存；主流模型适配、精度对齐、异构加速卡适配，建设性能基线与回归体系。 | 私有化、多模型×多硬件组合与国产卡适配是业务约束；3 年经验为岗位要求。 |
| J-IO-27 | 腾讯 | [混元大模型推理加速工程师（北京/深圳）](https://careers.tencent.com/detail.html?postId=1967484294205169664) | 深圳 / 2026 | 与算法协作打造高吞吐低延迟推理系统、控制成本并提升框架易用性；要求 C/C++/Python、GPU 编程与 CUDA 库、TensorRT/vLLM 等框架、分布式推理经验。 | 模型业务自研推理栈；算法协作与框架可用性并重。 |
| J-IO-28 | 腾讯 | [微信-WeLM 推理加速工程师(深圳/上海)](https://careers.tencent.com/detail.html?postId=2121540739929387008) | 北京 / 2026 | 内部推理框架性能调优；稀疏/线性/SWA 注意力的 Page 管理、PD 分离；W8A8C8、W4A8C8 量化；CUDA SM90/SM100、上下文并行、请求调度与 Router。 | 微信内部框架与 SM90/SM100 开发经验特定；高度反映 2026 年“量化 + 新注意力 + 分离部署”组合趋势。 |
| J-IO-29 | 腾讯 | [腾讯游戏-大模型推理性能优化工程师/专家](https://careers.tencent.com/detail.html?postId=2072330945872183296) | 杭州 / 2026 | 与算法联合优化 LLM/VLM/DiT 推理引擎；PD 分离、低比特、并行与算子优化；GPU 与异构 AI 芯片、NVLink/RDMA、系统性能分析。 | 游戏业务与多模态模型特定；代表多模态生成推理分支。 |
| J-IO-30 | 腾讯 | [多模态模型推理优化工程师](https://careers.tencent.com/detail.html?postId=2112076044369571840) | 深圳 / 2026 | 千卡级多模态推理基础设施；优化图编译、动态 batching、显存复用、算子融合、量化与蒸馏；面向文生图/视频链路，适配 CUDA/Triton/NPU；关注 FlashAttention、FP8/INT8 与引擎演进。 | AIGC 多模态与国产 NPU 特定；需 3 年经验。 |

## 从岗位原文归纳的职责结构

- **全链路性能归因**：OpenAI Model Serving Platform、Baseten Inference Performance、Perplexity AI Inference Engineer、Snowflake LLM Inference Optimization 与腾讯游戏岗位都把 API gateway、路由、排队、prefill/decode、内核与流式返回放在同一条时间线上；目标不是“某个 kernel 更快”，而是 SLO 下的端到端收益。
- **引擎/runtime 与调度**：OpenAI Model Runtime、Baseten Inference Platform、Thinking Machines Inference 与 Perplexity 强调连续批处理、调度、KV 管理、内存效率、多 GPU/多节点执行与可观测性；Fal/PD 等机制被要求能落到生产 runtime。
- **内核、编译与数值**：Thinking Machines Kernels、Baseten GPU Kernels、Cerebras Kernel Engineer、SambaNova Performance 与 Fireworks 要求 CUDA/CuTe/Triton、C++、低精度（FP8/FP4）、attention/MoE kernel 与硬件剖析；这是深度分支，不是所有岗位的同一门槛。
- **量化、投机与新解码**：Baseten、Snowflake、SambaNova、腾讯 WeLM/混元/多模态岗位反复出现量化（W8A8/W4A8/FP8/FP4/KV 量化）、投机/并行解码、稀疏/线性注意力和 PD 分离；要求同时验证质量与收益。
- **容量、可靠性与成本**：Cerebras GPU Inference、Cohere Inference Infrastructure、Anthropic Inference Infrastructure、Modal Inference Runtime 把部署、升级、回滚、健康检查、容量管理、冷启动、隔离与单位成本纳入职责；不是“上线即结束”。
- **平台化与自动化**：Baseten Model Performance Systems、Snowflake、Anthropic Inference Velocity 与腾讯专有云岗位强调基准套件、回归体系、自动剖析、配置搜索与实验基础设施；优化从手工作坊转向可复用的评测/发布系统。
- **多模态与异构硬件**：Fireworks、Modal、腾讯游戏/多模态与 SambaNova 把 LLM、VLM、DiT/视频、语音与自定义芯片/NPU 纳入推理优化对象；硬件可移植性与模型结构协同成为区分度。

## 行业通用能力 vs 公司/岗位特定条件

### 行业通用能力（跨样本重复出现，并与论文/文档互证）

1. **性能建模与定量估算**：KV 字节、FLOPs、带宽、算术强度、队列与 goodput、容量与单位 token 成本；能把“慢”分解为排队、prefill、decode、内核、通信、显存或冷启动。
2. **推理引擎与调度机制**：连续批处理、chunked prefill、PagedAttention/分页 KV、抢占、前缀缓存、CUDA Graph、Scheduler 与 runtime 生命周期。
3. **KV 与显存治理**：容量账本、分页与碎片、前缀复用、量化/驱逐/分层、缓存感知路由与隔离。
4. **模型压缩与低精度系统**：PTQ/GPTQ/AWQ/SmoothQuant、W8A8/FP8/FP4、KV 量化、内核与硬件支持、质量回归门禁。
5. **解码加速与模型—系统协同**：投机解码/树验证、Medusa/EAGLE/Lookahead/MTP、稀疏/线性注意力、长上下文与多模态/扩散推理。
6. **分布式与分离部署**：TP/PP/EP、PD 分离、KV 传输、MoE serving、多实例与弹性路由、长上下文并行。
7. **服务化、容量与可靠性**：TTFT/TPOT/TBT/goodput、排队与准入、容量/峰值系数/故障冗余、冷启动、升级回滚、重试降级、多租户隔离与可观测性。
8. **实验与判断**：可复现基准、质量—性能联合评估、统计显著性与回归、上线灰度、TCO/能源与技术路线取舍。

### 公司/岗位特定条件（不得写成全行业硬门槛）

- **资历/地点/学位**：大量岗位为 Senior/Staff+（Anthropic、Cohere、Snowflake）或要求 3+ 年经验（腾讯部分岗位）；地点多为 SF/NYC/Seattle、Toronto、深圳/北京/杭州，且部分要求 onsite 或特定时区。
- **技术栈偏好**：Rust（OpenAI/Modal/Perplexity）、CUDA/CuTe/Triton、C++、Kubernetes、vLLM/SGLang/TensorRT-LLM、ROCm、RDU/WSE/自研硅片等；这些是团队或硬件选择，不等于所有推理优化岗位必须同时掌握。
- **业务形态**：多模态 AIGC、搜索、企业私有云/机密计算、serverless 容器、云厂商、芯片厂、安全分类器；业务负载（长上下文、Agent、视频生成、分类器实时推理）不同，优化优先级也不同。
- **专属硬件与平台**：OpenAI 自研加速器、Cerebras WSE/CSL、SambaNova RDU、AMD GPU fleet、腾讯微信内部框架、华为昇腾/NPU 适配等；只能作为方向证据，不作为通用基础知识门槛。

## 趋势证据与判断边界

- **KV/缓存成为一等资源**：Baseten 岗位直接要求 PD 分离与 KV 管理，Baseten Inference Platform 提 KV-cache-aware routing，腾讯专有云/WeLM 提多卡多机与 Page 管理；论文证据包括 [Mooncake](source:mooncake)、[DistServe](source:distserve)、[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)、[LoomKV](source:loomkv-2026) 与 [SGLang HiCache](source:sglang-hicache-distributed-blog)。
- **低精度从权重扩展至激活/KV/KV cache 与硬件协同**：Baseten Kernels、腾讯 WeLM/多模态与 Snowflake 明确 FP8/FP4 与量化；证据包括 [SGLang NVFP4 KV](source:sglang-nvfp4-kv-blog)、[FP4 KV on Hopper](source:fp4-kv-hopper-2026)、[TensorBridge](source:tensorbridge-2026) 与 [Blackwell 架构](source:blackwell-blog)。
- **投机/并行解码与推理模型/Agent 交互**：Snowflake、Baseten、SambaNova 与腾讯岗位提到 speculative/parallel decoding；证据包括 [EAGLE-3](source:eagle3-2025)、[SGLang 自适应投机](source:sglang-adaptive-spec-doc)、[Autellix](source:autellix-2025) 与 [KV Metastability](source:kv-metastability-2026)。
- **从单点到全链路、从手调到自动**：OpenAI、Baseten、Snowflake 与 Anthropic 把 tracing、profiler、基准套件、配置搜索与发布工具链纳入岗位；证据包括 [FlashInfer-Bench](source:flashinfer-bench-2026)、[Autocomp](source:autocomp-2025) 与 [vLLM Anatomy](source:vllm-anatomy-blog)。
- **异构硬件、确定性与能源约束**：Anthropic 多加速器、Cerebras/SambaNova 专用芯片、腾讯国产卡与 Modal/Cohere 隔离/成本；证据包括 [SamePath](source:samepath-2026)、[AMD MI325X 推理优化](source:amd-mi325x-2026)、[Power Is the Limit](source:power-limit-amd-2026) 与 [Blackwell confidential serving](source:blackwell-confidential-2026)。

## 公开课程与技术资料对照

以下官方课程页面于 2026-12-26 访问，只用于校准知识结构、数学/系统深度与学习顺序，不作为招聘门槛或效果结论：

- [Stanford CS149: Parallel Computing](https://cs149.stanford.edu/)（Fall 2025）：并行计算、GPU 架构、访存与性能优化、Transformer/layer fusion 案例、硬件加速器与能效；支撑 S0–S1 的硬件/性能模型与内核能力（C03、C05、C08、C11）。
- [CMU 15-442/15-642: Machine Learning Systems](https://mlsyscourse.org/)：ML 系统与 LLM 训练/serving 系统案例；支撑调度、引擎、分布式与 serving 主题（C21、C25、C27、C42–C45）。
- [MIT OCW 6.172: Performance Engineering of Software Systems](https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/)：性能工程、剖析、缓存与并行优化方法；支撑性能归因、实验方法与 roofline（C05–C07）。
- [MIT 6.5940: TinyML and Efficient AI Computing](https://efficientml.ai/)（MIT HAN Lab）：量化、剪枝、知识蒸馏、高效推理与硬件协同；支撑压缩/低精度/质量门禁与多模态推理（C10、C28–C34、C41）。
- [Stanford CS336: Language Modeling from Scratch](https://stanford-cs336.github.io/spring2025/)（Spring 2025，含 Inference 讲次）：语言模型基础、GPU 训练效率与推理实现；支撑 prefill/decode、FLOPs/显存与解码协同（C01–C04、C08、C35）。
- [GPU MODE](https://gpumode.com/)（公开社区课程与讲座）：CUDA/Triton 内核、GPU 性能剖析与算子优化；作为内核方向的补充学习资源，不视为高校学位课程或企业招聘门槛。

对照结论：课程普遍把“并行/体系结构 → 性能剖析 → 系统/调度 → 高效模型与推理”作为递进链条，与本站 S0–S6 的“先建模后优化、先单卡后分布式、每步有可验证成果”一致；高校课程不覆盖招聘中大量出现的引擎版本、量化格式、PD/EP 和生产容量/TCO 细节，这些需由官方文档、论文与岗位证据补齐。

## 局限与不确定性

1. 样本是 2026-12-26 某时点可访问的 30 条岗位，招聘页面会变动/下线；URL 与职责来自当次抓取，后续需复查有效性。
2. 样本偏美国头部 AI 实验室/推理平台与腾讯一家中国公司；不能代表全部地域、行业、资历、薪酬或学历标准。
3. A 级证据证明“岗位需求存在/职责描述”，不证明某项优化技术的普适效果、最优实现或面试标准答案；效果/机制判断必须结合论文、官方文档与自身复现。
4. 部分公司（OpenAI、Anthropic、Baseten）有多条岗位，按职责模式归纳而非按公司计数投票；岗位样本中的年限、地点、技术栈和硬件平台已单独标注为特定条件。
5. 2026 年预印本/博客仍可能变化；前沿专题会标注证据等级、适用硬件与失败条件，不把“论文峰值”当成通用生产结论。
