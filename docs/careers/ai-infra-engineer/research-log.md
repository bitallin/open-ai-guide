# AI Infra 工程师职业指南 · 岗位调研日志

## 调研范围与方法

- 调研日期：2026-12-26。检索对象：2026-12 可访问的企业官方招聘 ATS/招聘页面（Greenhouse、Ashby、官方招聘页），以企业官方发布原文为一手证据；不把第三方聚合页、搜索摘要或薪资传闻作为职责/门槛证据。
- 岗位识别不按 title 字面：同时检索 AI Infrastructure、ML Systems、Training/Inference Infrastructure、Performance Engineer、GPU Cluster/Fleet、Inference Runtime/Platform、Kernels/Compiler、RL Infra、Capacity/Storage/Observability 等 title，按“实际负责的性能/容量/可靠性/平台问题”归类。
- 证据分级：A 级=官方岗位正文可读且含具体职责/条件（本指南 30 条），用于能力建模与边界；B 级=可检索到岗位目录但正文不稳定，只作线索；技术报告/论文/官方文档用于机制、趋势与开放问题，不用于证明招聘门槛。
- 数据文件：`output/research/ai-infra-jobs.json` 保存 30 条已抓取的官方岗位元数据；本日志补充职责信号、行业通用 vs 公司特定条件、局限。

## 30 条 A 级岗位样本

| ID | 组织 | 岗位原文 | 地点/时间 | 职责信号 | 特定条件（不外推） |
| --- | --- | --- | --- | --- | --- |
| J-AI-01 | OpenAI | [Software Engineer, AI accelerator Runtime](https://jobs.ashbyhq.com/openai/9248eab6-74e0-4940-98eb-ca09b17da532) | San Francisco / 2026-08-24 | 为自研 AI accelerator 建设低层 device runtime：kernel launch 调度、设备内存与地址空间、同步、队列与依赖跟踪，并与编译器、内核、芯片与验证团队做软硬件协同。 | AI accelerator / custom silicon 方向；SF onsite；2026-08 发布；要求低层 runtime/驱动边界经验，不代表所有 AI Infra 岗位都需要芯片 runtime。 |
| J-AI-02 | OpenAI | [Training Performance Engineer](https://jobs.ashbyhq.com/openai/6eb386ac-9056-4795-aa79-a27e105faf5c) | San Francisco / 2025-10-16 | 分析大规模训练运行的利用率缺口，优化 GPU kernel、集合通信吞吐、I/O 与模型分片，以提升训练吞吐和 uptime。 | Training Runtime 团队；SF；2025-10 发布；强调分布式训练栈与性能工程，不负责模型算法创新。 |
| J-AI-03 | OpenAI | [Training - Runtime Foundations Engineer](https://jobs.ashbyhq.com/openai/0fc4742f-21f9-40a3-925e-adeb0a6920c1) | San Francisco / 2026-03-09 | 建设分布式训练 runtime/“分布式 OS”：编排大量训练进程，提供可观测性与故障韧性，支撑从研究者实验到超大规模训练。 | Training Runtime / Runtime Foundations；SF；2026-03 发布；强调系统可靠性、可观测性与研究者迭代速度的双目标。 |
| J-AI-04 | OpenAI | [Software Engineer, GPU Infrastructure - HPC](https://jobs.ashbyhq.com/openai/f58cb1eb-9642-4a4d-a14d-d7a57d583a11) | San Francisco / 2026-02-05 | 对大规模计算 fleet 的可靠性与 uptime 负责，开发服务器健康、性能与生命周期事件监控工具，降低单点硬件故障对训练与服务的扰动。 | Fleet HPC；SF；2026-02 发布；属于集群/硬件生命周期可靠性方向，不是模型研发。 |
| J-AI-05 | OpenAI | [Software Engineer, Model Serving Platform (Performance)](https://jobs.ashbyhq.com/openai/afbb911e-31db-4cfc-959a-87bbe8912f09) | San Francisco / 2026-12-14 | 优化从 API gateway、路由、排队到模型执行与 token 流式返回的全路径性能，同时拥有请求路由、容量管理与 GPU fleet 效率。 | Model Serving Platform；SF；2026-12 发布；覆盖分布式系统、性能工程与推理基础设施的交叉。 |
| J-AI-06 | OpenAI | [Software Engineer, Inference Services - Multicloud](https://jobs.ashbyhq.com/openai/1fcff8ac-eb85-47f9-9206-62937dcb1f3b) | San Francisco / 2026-12-03 | 在第三方云（AWS、Google Cloud）上交付高性能、高可用推理服务，解决跨云推理栈的分布式系统与性能问题。 | Inference Services；SF；2026-12 发布；多云计算是特定业务形态，不外推为所有 AI Infra 的入门门槛。 |
| J-AI-07 | OpenAI | [Software Engineer, Compute Foundations Systems](https://jobs.ashbyhq.com/openai/770d5c3f-4e72-4b49-aec4-d444e8ad7a64) | San Francisco / 2026-07-21 | 把新计算资源变成可靠可用容量：Linux 镜像、内核/模块、驱动、固件、启动、bare-metal provisioning 与系统级验证，并排查跨层故障。 | Frontier Systems Foundations；SF；2026-07 发布；偏平台 bring-up 与系统软件，要求底层 Linux/硬件集成深度。 |
| J-AI-08 | OpenAI | [Software Engineer, Fleet Infrastructure](https://jobs.ashbyhq.com/openai/a58add97-1968-4d5c-b504-ab62bea12df3) | San Francisco / 2025-02-13 | 建设并运维 GPU fleet 基础设施：作业调度、集群管理、snapshot 交付与 CI/CD，提升 fleet 利用率与可靠性。 | Fleet Infrastructure；SF；2025-02 发布；强调控制面、自动化与平台工程。 |
| J-AI-09 | Anthropic | [Performance Engineer](https://job-boards.greenhouse.io/anthropic/jobs/4020350008) | San Francisco, CA | New York City, NY | Seattle, WA / 2026-12-10T15:06:58-05:00 | 识别大规模分布式系统的性能问题，构建优化吞吐与鲁棒性的系统。 | SF/NYC/Seattle；通用 Performance Engineer 职能，需与具体团队职责区分。 |
| J-AI-10 | Anthropic | [Research Engineer / Performance Engineer, RL Distributed Systems](https://job-boards.greenhouse.io/anthropic/jobs/5438030008) | San Francisco, CA | New York City, NY | Seattle, WA / 2026-12-15T09:57:27-05:00 | RL 运行中训练、采样与环境执行并发跨越大规模加速器与主机；负责调度放置、数据传输、沙箱环境、存储/检查点、网络、容错、自动扩缩与可观测性。 | RL Engineering / Distributed Systems；SF/NYC/Seattle；2025–2026 发布；代表前沿 RL 基础设施方向。 |
| J-AI-11 | Anthropic | [Staff + Senior Software Engineer, Inference Infrastructure](https://job-boards.greenhouse.io/anthropic/jobs/5245851008) | San Francisco, CA | New York City, NY | Seattle, WA / 2026-12-10T15:06:58-05:00 | 在多个加速器家族、多个云平台与 compute-agnostic 推理部署上解决高性能、对延迟敏感的分布式推理系统问题。 | Staff+/Senior；SF/NYC/Seattle；强调跨硬件、跨云与推理基础设施，资历要求不代表初级门槛。 |
| J-AI-12 | Anthropic | [Staff+ Software Engineer, ML Inference Path](https://job-boards.greenhouse.io/anthropic/jobs/5419869008) | San Francisco, CA / 2026-12-23T17:35:19-05:00 | 在机器学习、大规模分布式系统与 AI 安全的交叉处，建设让分类器/防御模型可靠运行的推理平台与工具。 | SF；将安全分类器推理纳入低延迟高可靠服务路径，是安全与推理基础设施结合的特定方向。 |
| J-AI-13 | Anthropic | [Staff+ Software Engineer, Capacity Engineering](https://job-boards.greenhouse.io/anthropic/jobs/5310731008) | San Francisco, CA | New York City, NY | Seattle, WA / 2026-12-15T14:37:17-05:00 | 让基础设施资源可核算、高利用与高效分配：容量规划、Kubernetes 原生运营、集群健康、占用告警、调度碎片修复、跨训练/推理/eval 的利用率基线。 | Capacity Engineering；SF/NYC/Seattle；跨研究、基础设施、推理与财务协作；资历为 Staff+。 |
| J-AI-14 | Anthropic | [Staff+ Software Engineer, Storage + Transfer](https://job-boards.greenhouse.io/anthropic/jobs/5428950008) | San Francisco, CA | New York City, NY / 2026-12-10T15:06:58-05:00 | 建设并运营支撑训练、CI、沙箱、推理、数仓与长期留存的多云 exabyte 级存储和传输基础设施。 | Storage + Transfer；SF/NYC；强调 blob storage 超大规模设计、治理、安全与优化。 |
| J-AI-15 | Thinking Machines | [Research Engineer, Infrastructure, Training Systems](https://jobs.ashbyhq.com/ThinkingMachines/9dabecde-1bdb-47c6-b943-ff7b0526657c) | San Francisco / 2026-08-04 | 让持续数天到数周的 accelerator cluster 训练高效可靠：跨加速器切分、FP4/FP8 训练、并行策略、通信瓶颈、分布式检查点与作业调度，提升 MFU。 | SF；2026-08 发布；明确点名 FSDP、分片优化器、expert/context parallelism 与分布式检查点。 |
| J-AI-16 | Thinking Machines | [Research Engineer, Infrastructure, Inference](https://jobs.ashbyhq.com/ThinkingMachines/4087e0f6-4295-419a-ba02-08e95a74ceea) | San Francisco / 2026-08-04 | 让推理更快、更省、更可靠且可复现；为新架构优化延迟、吞吐、带宽、显存与硬件 FLOPs 利用率。 | SF；2026-08 发布；强调与研究员合作、reproducible inference 与全栈利用效率。 |
| J-AI-17 | Thinking Machines | [Research Engineer, Infrastructure, Kernels](https://jobs.ashbyhq.com/ThinkingMachines/2d7a9e99-836a-475b-9ae3-b6b1df8baa6d) | San Francisco / 2026-08-04 | 开发 CUDA/CuTe/Triton 高性能 LLM 内核（attention、矩阵乘、gating、normalization），优化低精度算术与内存带宽瓶颈，并跨硬件代际剖析。 | SF；2026-08 发布；偏内核/编译与数值策略研究工程，是 AI Infra 的深内核分支。 |
| J-AI-18 | Thinking Machines | [Research Engineer, Infrastructure, RL Infra / Systems](https://jobs.ashbyhq.com/ThinkingMachines/c09f086c-b34b-4d34-b1fb-e5672c666dd8) | San Francisco / 2026-11-25 | 建设大规模 RL 训练核心系统：优化 rollout 与 reward 管线、分布式 RL 工作负载吞吐、可靠性、可观测性、编排与可复现性。 | SF；2026-11 发布；要求同时理解 RL 算法语义与分布式训练/推理现实。 |
| J-AI-19 | Modal | [Member of Technical Staff - Inference Runtime](https://jobs.ashbyhq.com/modal/6195f552-ca6f-4540-b7f6-e7e6054e47ad) | San Francisco / 2026-10-05 | 负责容器 runtime 栈：Linux、容器、文件系统、存储、GPU 驱动与分布式系统，降低冷启动、提升 token 吞吐、支持多 GPU 与 RDMA 并保持隔离。 | SF；2026-10 发布；聚焦 serverless 容器 runtime，控制面与安全隔离是核心。 |
| J-AI-20 | Modal | [Member of Technical Staff - ML Performance](https://jobs.ashbyhq.com/modal/af17da5e-23ca-4802-854d-5f0546e1ed32) | New York / 2026-04-21 | 优化语言与扩散模型推理吞吐与延迟，推进开源内核和容器 runtime 的性能。 | New York；2026-04 发布；偏推理性能与运行时。 |
| J-AI-21 | Baseten | [Software Engineer - Training Infrastructure](https://jobs.ashbyhq.com/baseten/6f947409-2bc0-491a-81b3-507cdc95df85) | San Francisco / 2025-08-29 | 架构并推进训练平台，让研究者和模型开发者能部署、扩展和监控高性能、可靠的训练工作负载。 | SF；2025-08 发布；训练平台产品方向。 |
| J-AI-22 | Baseten | [Software Engineer - GPU Networking & Distributed Systems](https://jobs.ashbyhq.com/baseten/1f7d7fda-5540-4205-890b-cdbf774f0814) | San Francisco / 2026-02-23 | 把 RDMA 做成基础设施的一等构件，在 H100/B200/NVL72 上将数千 GPU 编织成统一系统，实现通信与计算协同优化。 | SF；2026-02 发布；明确要求 GPU networking 与分布式系统，代表 high-performance fabric 方向。 |
| J-AI-23 | Baseten | [Software Engineer - Inference Performance](https://jobs.ashbyhq.com/baseten/7cb19a05-8e5b-44cf-b3e7-19949e2eff04) | San Francisco / 2026-10-05 | 跨越推理引擎、runtime、调度、serving 与路由做性能工程，从第一性原理定位时间与显存去向并缩小差距。 | SF；2026-10 发布；强调全链路性能而非单点 kernel。 |
| J-AI-24 | Perplexity | [Member of Technical Staff (Software Engineer, GPU Cluster Infrastructure)](https://jobs.ashbyhq.com/Perplexity/886f4ab3-e691-45ed-b2db-069edf6f5413) | San Francisco / 2026-10-28 | 建设跨云 GPU 集群平台：provisioning、生命周期、可靠性、容量集成、调度与放置，把多提供商容量封装成统一自助训练/推理平台。 | SF；2026-10 发布；跨云 fleet 与平台自助化是该公司的特定形态。 |
| J-AI-25 | Perplexity | [Member of Technical Staff (Software Engineer, Training Infrastructure)](https://jobs.ashbyhq.com/Perplexity/ec527647-fa98-4a40-bd7b-531daceab188) | San Francisco / 2026-11-30 | 建设分布式系统编排全球算力上的 RL 与 Agent 评估工作负载；要求可靠性、扩展性、性能及云/容器编排经验。 | SF；2026-11 发布；RL 与 agent eval 训练平台方向，2+ 年相关经验为岗位特定要求。 |
| J-AI-26 | Cohere | [Member of Technical Staff, Training Infra Engineer](https://jobs.ashbyhq.com/cohere/a13207e7-dc82-473f-8ca4-e832452fe8c3) | Paris / 2025-02-20 | 设计高吞吐可扩展训练软件，从基础设施与代码性能角度改进训练循环，在 Kubernetes/Slurm、Ray 与大规模分布式训练策略上做试验。 | Paris；2025-02 发布；跨研究与生产训练基础设施。 |
| J-AI-27 | Cohere | [Staff Software Engineer, Inference Infrastructure](https://jobs.ashbyhq.com/cohere/41f23dad-9da2-451a-bd1e-a1800437cb64) | United States / 2026-01-12 | 与多团队合作把优化后的模型部署到低延迟、高吞吐、高可用生产环境，要求分布式系统与高性能服务端语言能力。 | United States；2026-01 发布；Staff 级推理基础设施。 |
| J-AI-28 | CoreWeave | [Senior Software Engineer - AI Infrastructure Performance Insights & Observability](https://coreweave.com/careers/job?4702966006&board=coreweave&gh_jid=4702966006) | Sunnyvale, CA / Bellevue, WA / 2026-12-10T01:54:51-05:00 | 建设近实时可观测性与洞察工具，回答 GPU fleet、fabric 与训练运行是否按预期工作以及原因；构建异常/回归检测、时序指标与告警。 | Sunnyvale/Bellevue；面向云厂商 GPU fleet；强调 observability 的 P99 新鲜度与诊断逻辑。 |
| J-AI-29 | SambaNova | [Senior ML Infrastructure Engineer](https://sambanova.ai/sambanova-available-positions/?gh_jid=6007942004) | Austin, Texas, United States; San Jose, California, United States / 2026-10-21T16:23:47-04:00 | 把 speculative decoding、constrained decoding 与长上下文服务从原型推进到生产，并建设准确性与性能验证基础设施，支撑 RDU 推理平台。 | Austin/San Jose；RDU 数据流架构与 SambaStack/SambaCloud 产品背景；异构加速器特定要求。 |
| J-AI-30 | Tencent 腾讯 | [微信-WeLM 强化学习系统研发工程师（RL Infra）](https://careers.tencent.com/detail.html?postId=2121540742668267520) | China / 2026 | 建设大模型强化学习训练基础设施，支撑 RL 训练系统、采样/rollout 与分布式训练工程；中文企业岗位将 RL Infra 作为独立方向。 | 中国/微信 WeLM；腾讯招聘官方页面；中文岗位样本用于校验英文市场的 RL Infra 方向，不将具体地区/业务要求外推。 |

## 从岗位原文归纳的职责结构

- **训练性能/运行时**：OpenAI Training Performance Engineer、Training Runtime Foundations、Thinking Machines Training Systems、Cohere Training Infra、Perplexity Training Infrastructure 共同要求分布式训练、GPU kernel/通信/I/O/分片、MFU/吞吐、可观测性与可靠性；不是只调参或只跑框架。
- **内核/编译/加速器 runtime**：OpenAI AI accelerator Runtime、Thinking Machines Kernels、Baseten GPU Kernels 与 SambaNova 等要求 CUDA/CuTe/Triton/自定义内核、设备内存/启动调度、低精度与跨硬件剖析；代表深度分支而非所有 AI Infra 入门门槛。
- **GPU 集群平台/可靠性**：OpenAI Fleet Infrastructure、GPU Infrastructure - HPC、Compute Foundations Systems、Perplexity GPU Cluster Infrastructure 要求调度/集群管理/节点生命周期/健康监控/provisioning 与故障处理；Anthropic Capacity Engineering 强调容量、利用率、碎片修复、Kubernetes 运营与算力分配。
- **推理系统/服务**：OpenAI Model Serving Platform、Inference Services - Multicloud、Anthropic Inference Infrastructure/ML Inference Path、Thinking Machines Inference、Modal Inference Runtime、Baseten Inference Performance、Cohere Inference Infrastructure 要求推理全链路、分布式/多加速器/多云、KV/延迟/吞吐与可靠性；部分为 Staff+ 或专门安全模型方向。
- **RL 训练基础设施**：Anthropic RL Distributed Systems、Thinking Machines RL Infra/Systems、Perplexity RL/Agent 评估训练基础设施、腾讯 WeLM RL Infra 把 rollout、权重同步、环境执行、存储/检查点、容错、扩缩容与观测作为独立系统问题；需要理解 RL 语义但不替代算法研究。
- **观测/存储/多云/成本**：CoreWeave AI Infrastructure Performance Insights & Observability、Anthropic Storage + Transfer/Capacity Engineering、OpenAI Infer Services - Multicloud 等表明可观测性、存储传输、容量/TCO、跨云已成为岗位簇，而非附属任务。

## 行业通用能力 vs 公司特定条件

### 行业通用能力（跨样本反复出现，且与机制/论文证据互证）

1. 性能建模与归因：FLOPs/显存/KV/通信/排队/roofline/profiler；能区分 kernel、带宽、通信、I/O、调度/排队与慢卡/降频。
2. 分布式训练与低精度：DP/FSDP、TP/PP/CP、MoE/EP、检查点/恢复、FP8/FP4 数值与吞吐取舍；能把训练吞吐与可靠/goodput/时间到质量对齐。
3. 推理系统与容量：KV Cache/分页/前缀复用、连续批处理、引擎 runtime、量化/投机、PD/分离、路由/SLO/多租户隔离；能算并发/副本/尾延迟/成本。
4. 集群平台与可靠性：调度/拓扑/配额/容量、节点 provisioning/burn-in/验收、故障/慢卡/SDC 检测与隔离、检查点/恢复/弹性、可观测性与变更演练。
5. RL/后训练系统：rollout 引擎与训练编排、权重同步/重分片、训推数值一致/异步滞后、环境/奖励接口与可复现。
6. 平台/经济/安全判断：容量/TCO/能源、跨云/多硬件可移植性、多租户/缓存/权重隔离、权限/供应链/审计、实验/基准/发布回滚与技术路线判断。

### 公司/岗位特定条件（不得写成全行业硬门槛）

- 资历/地点/学位：大量岗位为 Senior/Staff+/Manager 级别或要求 2+ 年相关经验、SF/NYC/Seattle/Paris 等地点或 onsite 要求；SambaNova/OpenAI 某些岗位面向特定硬件/加速器栈（RDU、自研芯片、Jalapeño）。
- 技术栈偏好：CUDA/CuTe/Triton、Rust/Go/C++、Kubernetes/Slurm、Ray、特定云（AWS/GCP）或特定推理引擎；这些是团队/平台栈选择，不等同于所有 AI Infra 岗位必须同时掌握。
- 业务形态：OpenAI 自研芯片/多云端点、Anthropic 多加速器/多云推理与安全分类器、Modal serverless 容器 runtime、CoreWeave GPU 云可观测性、Baseten 模型平台、Perplexity 跨云 GPU/RL 评估平台、腾讯 WeLM RL Infra。样本以美国头部 AI 公司与一家中国公司为主，不能外推为全球/中国全部岗位的薪酬、年限、学历或地点标准。
- 安全/合规/出口管制/国籍/签证等条件可能因公司/岗位而异；本指南仅作岗位能力建模，不提供法律/雇佣资格判断。

## 趋势证据与判断的边界

- **性能工程从单点走向全链路**：OpenAI Model Serving Platform、Baseten Inference Performance 与 CoreWeave 观测岗位把 API/路由/排队/执行/流式/TSDB/归因纳入一体；支持 C29/C34/C38/C39/C50-C51。
- **RL Infra 独立化**：Thinking Machines、Anthropic、Perplexity、腾讯 WeLM 的显式 RL Infra 岗位与 verl/AReaL/IsoExec/vLLM bitwise 等系统工作互证；支持 C40-C44 与 F4。
- **KV 中心化、PD/EP 分离与缓存路由**：vLLM/SGLang/DistServe/Mooncake/HiCache/vLLM Router 与生产岗位的 KV/TTFT/TPOT/路由要求；支持 C32-C39 与 F3/F5/F6。
- **可靠性/容量/能源成为日常**：Llama 3/MegaScale/ByteRobust/PRISM/GPU resilience 与 OpenAI Fleet/Compute Foundations、Anthropic Capacity、CoreWeave observability 岗位；Power Is the Limit/Where Does Energy Go 支持 C08/C25/C47/C53 与 F1/F7/F9。
- **低精度/内核/硬件协同**：DeepSeek-V3 FP8、Blackwell/FP4 研究、Thinking Machines Kernels、OpenAI accelerator runtime 与 SamePath 等证据；支持 C03/C09-C13/C35/C52-C53 与 F2/F8/F10。

## 局限与不确定性

1. 样本是 2026-12 某一时点可访问的 30 个岗位，招聘页面会变动/下线；URL 与职责复制自当次抓取，后续需复查有效性。
2. 公司样本偏美国头部 AI 实验室/平台公司，另含腾讯 WeLM；不能代表全部地域、行业、资历或薪酬；中文岗位样本较少。
3. A 级证据证明“岗位需求存在/职责描述”，不证明某项技术的普适效果、最优实现或面试标准答案；效果/机制判断需以技术报告/论文/自身复现为主。
4. 搜索摘要/第三方招聘聚合页存在失真；本指南不使用它们作为软硬门槛。技术报告与预印本也可能有作者/厂商偏差、规模/硬件特定性，前沿专题已标注开放问题与失败条件。
5. 30 条 evidence 中有同一组织多个团队（如 OpenAI 8、Anthropic 6、Thinking Machines 4），组织权重不均；归纳时按职责模式而非按公司计数投票。
