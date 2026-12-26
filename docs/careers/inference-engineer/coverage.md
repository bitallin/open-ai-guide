# 推理优化工程师职业指南 · 覆盖清单

- 生成日期：2026-12-26
- 规模：8 能力领域 / 21 模块 / 55 项能力 / 43 个知识主题 / 196 个知识单元
- 重要度：必学 33 · 重点 18 · 进阶 3 · 选修 1
- 校验：errors 0 / warnings 0；路径覆盖 43/43
- 说明：本文件由职业指南数据生成，用于逐项核对“能力 → 知识 → 阶段 → 检验 → 面试题”的覆盖。

## 1. 能力覆盖矩阵

| 能力 | 领域 | 分类 | 等级要求 L1–L4 | 阶段 | 知识主题数 | 知识单元数 | 检验任务 | 面试题 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IOE-C01 推理负载刻画与分布 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 19 | 给定 7 天生产日志，产出按模型、租户、输入/输出长度与时段的负载报告，并预测长上下文占比翻倍时 TTFT 与 KV 压力如何变化。 | F05, S01 |
| IOE-C02 SLO、尾延迟与 goodput 口径 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 22 | 为流式对话、代码补全与长文档摘要分别写出一页 SLO 规格，包含测量点、分桶、分位、统计窗口、失败/降级口径和样本量要求。 | F03, D04, S01 |
| IOE-C03 Prefill/Decode 计算图与算术强度 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 17 | 手算 7B/70B、GQA/MLA 模型在 1K/32K 上下文、batch=1/32 下的 prefill FLOPs、decode 每步字节与算术强度，并与 roofline 拐点比较。 | F02, D02 |
| IOE-C04 KV、权重与激活显存账本 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 18 | 为 70B GQA 模型在 80GB GPU、32K 上下文与 FP8 KV 下写出显存账，比较 tp=4/8 与不同 max_num_seqs 的并发上限及预留余量。 | F01, D01 |
| IOE-C05 Roofline、瓶颈归因与性能上界 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 21 | 给定一次 7B decode 实测 tokens/s，推导带宽与算力上界，拆出内核、调度、KV 读取与量化开销，给出可达上界和验证实验。 | F02, F06, FU01 |
| IOE-C06 基准方法、统计显著性与回归 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 22 | 为一次量化或调度改动设计 A/B 协议：固定变量、随机化/ABBA 顺序、样本量、分桶结果、显著性与护栏指标，并能复现原始运行。 | F03, FU02, S06 |
| IOE-C07 请求级 tracing 与端到端归因 | 推理负载、数学与性能建模 | must | 1/2/3/4 | S0 | 4 | 22 | 给定一组 P99 慢请求 trace，制作时间瀑布图，找出主导段并提出两种可证伪实验，说明如何用同一指标验收。 | F06, S01, S06, FU01 |
| IOE-C08 GPU 存储层次、Tensor Core 与代际差异 | 加速器、内核与编译 | must | 1/2/3/4 | S1 | 3 | 13 | 为 decode GEMV、prefill GEMM 与 attention 内核分别估算瓶颈，解释为何 H100/B200 的 FP8/FP4 路径与 Hopper 完全不同。 | F06, D02 |
| IOE-C09 异构加速器架构与可移植约束 | 加速器、内核与编译 | focus | 0/1/2/4 | S1 | 4 | 19 | 为一个已调优的 vLLM/SGLang 服务制定迁移到 NPU 或第二家 GPU 的方案，列明算子覆盖、精度、通信、图捕获和回归缺口。 | SD04, FU02 |
| IOE-C10 数值格式与低精度硬件路径 | 加速器、内核与编译 | must | 1/2/3/4 | S1 | 3 | 14 | 比较 BF16、FP8 E4M3、FP8 E5M2、NVFP4 在 7B 权重与 KV 上的位宽、动态范围、典型误差和硬件支持，并指出各自适用阶段。 | P05, D05 |
| IOE-C11 Attention/GEMM/MoE 内核与 IO 感知 | 加速器、内核与编译 | must | 1/2/3/4 | S1 | 4 | 17 | 比较朴素 attention 与 FlashAttention 的 HBM 流量，手算 decode attention 在 GQA 下的 KV 读取，解释 PagedAttention 内核如何与分页布局配合。 | P01, FU01 |
| IOE-C12 Attention 后端、融合与内核选择 | 加速器、内核与编译 | must | 1/2/3/4 | S1 | 4 | 20 | 给定 MLA/GQA、64/128/256 头维、混合长度与 FP8 KV 的服务，列出后端选择矩阵、触发条件、基准用例与回退监控项。 | P02, S02, FU01 |
| IOE-C13 CUDA Graph、编译与执行开销 | 加速器、内核与编译 | must | 1/2/3/4 | S1 | 4 | 20 | 在 7B decode 中把每步多个小内核与 Python 调度开销量化出来，设计 CUDA Graph 捕获方案并说明 batch/序列长度变化的处理与回退。 | S02, S06, FU01 |
| IOE-C14 自动化内核、自动调优与正确性验证 | 加速器、内核与编译 | advanced | 0/0/1/3 | S1 | 4 | 20 | 为 attention/GEMM 内核设计调优与验证方案：形状分布、基线、正确性容差、跨代硬件泛化、搜索成本与端到端验收。 | FU01, FU02, SD06 |
| IOE-C15 KV 容量、布局与并发上限 | KV Cache 与显存治理 | must | 1/2/3/4 | S1 | 4 | 17 | 手算 32 层、8 个 KV 头、128 头维、4K 上下文的每请求 KV，并推导 80GB GPU 在留出权重/工作区后的最大并发与所需 batch。 | F01, D01, S01 |
| IOE-C16 分页分配、碎片与抢占 | KV Cache 与显存治理 | must | 1/2/3/4 | S1 | 4 | 18 | 为混合长度请求模拟分页分配，计算块内部浪费与并发变化，并解释为何 PagedAttention 能提升 batch 但带来块表/内核开销。 | P01, S04, D01 |
| IOE-C17 前缀缓存、RadixAttention 与缓存感知路由 | KV Cache 与显存治理 | must | 1/2/3/4 | S2 | 4 | 18 | 给定多轮对话与 few-shot 负载，计算不同缓存容量与路由策略下的 prefill 节省、命中率与跨租户风险，并给出监控口径。 | P01, P04, S04, SD01 |
| IOE-C18 KV 压缩、量化与稀疏保留 | KV Cache 与显存治理 | must | 1/2/3/4 | S2 | 4 | 16 | 为 128K 上下文服务比较 FP8 KV、4-bit KV 与重度驱逐方案的显存、每步带宽、质量回归与内核支持，设计联合评估。 | P05, D05, S03, S04 |
| IOE-C19 分层 KV、Offload 与缓存中心 | KV Cache 与显存治理 | focus | 0/1/2/4 | S2 | 4 | 18 | 为 100K 上下文多轮会话估算 HBM/CPU/SSD 分层 KV 的容量、PCIe/网络传输时间与预期命中率，给出何时 offload 比重新 prefill 更优。 | P04, S04, SD05, D06 |
| IOE-C20 缓存生命周期、驱逐、隔离与安全 | KV Cache 与显存治理 | focus | 0/1/2/4 | S2 | 4 | 19 | 为多租户 API 设计前缀缓存隔离方案，说明哪些键可共享、如何防止跨租户命中/时序推断、TTL 与驱逐如何验证。 | FU04, S04, SD01 |
| IOE-C21 连续批处理与迭代级调度 | 批处理、调度与推理引擎 | must | 1/2/3/4 | S2 | 4 | 20 | 用 t_step(B)=t0+αB 模型拟合实测批处理曲线，推导吞吐与 TPOT 随 B 的变化，并选出满足 TPOT SLO 的最大 B。 | P02, F05, D04 |
| IOE-C22 Chunked Prefill 与混合批延迟控制 | 批处理、调度与推理引擎 | must | 1/2/3/4 | S2 | 4 | 18 | 给定 32K prefill 与 20 个 decode 流，比较不同 chunk 大小与 mixing 策略的 TTFT/TBT/goodput，说明队头阻塞如何被缓解或转移。 | P02, S01, S02 |
| IOE-C23 抢占、优先级、公平与队列策略 | 批处理、调度与推理引擎 | focus | 0/1/2/4 | S2 | 4 | 20 | 为混合租户负载设计队列与配额：给出并发/队列上限、优先级反转与饥饿防护、降级动作和 P99 验收指标。 | D04, S02, SD01 |
| IOE-C24 显存预算、KV 分配器与并发配置 | 批处理、调度与推理引擎 | must | 1/2/3/4 | S2 | 4 | 18 | 给定引擎日志与监控，重建显存账本，判定 OOM 来自权重、KV、工作区还是图捕获，并设计不牺牲 SLO 的调整。 | F01, D01, S04 |
| IOE-C25 引擎请求生命周期与执行后端 | 批处理、调度与推理引擎 | must | 1/2/3/4 | S3 | 4 | 20 | 画出一次流式请求的组件与状态变化，标出超时、重试、取消与断连时 KV 如何回收，并解释常见泄漏/悬挂的来源。 | P02, S06, SD01 |
| IOE-C26 结构化程序执行、约束解码与 RadixAttention | 批处理、调度与推理引擎 | focus | 0/1/2/4 | S3 | 4 | 19 | 对多分支工具调用与 JSON 输出负载，估算共享前缀节省、约束编译/掩码开销和并发调度收益，并设计回退。 | P01, SD01, SD03 |
| IOE-C27 引擎选型、模块化与硬件适配 | 批处理、调度与推理引擎 | focus | 0/1/2/4 | S3 | 4 | 19 | 为“多模型、多硬件、多租户、长上下文”的服务写选型备忘录：列出硬需求、候选引擎、缺口、试点指标与迁移成本。 | SD04, S06, FU06 |
| IOE-C28 量化映射、粒度与校准 | 量化、压缩与精度治理 | must | 1/2/3/4 | S3 | 4 | 18 | 手算 4-bit 分组量化含 scale/zero 的有效位宽与 7B 模型权重体积，比较 per-channel 与 group=128 的量化误差来源。 | P05, D05, S03 |
| IOE-C29 权重量化 GPTQ/AWQ 与离群值处理 | 量化、压缩与精度治理 | must | 1/2/3/4 | S3 | 4 | 18 | 给定 7B/70B 模型与代码/多语言/长上下文流量，选择 GPTQ 或 AWQ、分组和校准集，设计困惑度+任务+长上下文评估并预测 decode 收益。 | P05, S03 |
| IOE-C30 W8A8、FP8 与 KV 量化 | 量化、压缩与精度治理 | must | 1/2/3/4 | S3 | 4 | 18 | 为 70B 服务选择 BF16、FP8 W8A8、FP8 KV 与 4-bit KV 的组合，计算权重/KV 字节、带宽收益和可能的质量回退点。 | P05, D05, S03 |
| IOE-C31 FP4/NVFP4、W4A8KV4 与硬件协同 | 量化、压缩与精度治理 | advanced | 0/0/1/3 | S3 | 4 | 18 | 比较 Blackwell NVFP4 与 Hopper 上模拟/桥接 4-bit 路径的显存、带宽、内核与质量差异，给出回退与选型条件。 | P05, D05, FU02 |
| IOE-C32 压缩与系统收益评估 | 量化、压缩与精度治理 | focus | 0/1/2/4 | S3 | 4 | 22 | 对 W4A16、W8A8、FP8 KV、4-bit KV 四种方案分别推导理论字节收益，并与实测吞吐/显存/成本对比解释差距。 | F04, D05, FU01, FU05 |
| IOE-C33 量化质量评估、长上下文回退与发布门禁 | 量化、压缩与精度治理 | must | 1/2/3/4 | S3 | 5 | 24 | 给定 FP8/INT4 量化模型与基线，设计不少于五层的评估卡与样本量，列出通过阈值、失败样例归因和回退条件。 | S03, SD06, FU05 |
| IOE-C34 稀疏化、蒸馏与高效结构压缩 | 量化、压缩与精度治理 | advanced | 0/0/1/3 | S3 | 4 | 19 | 比较 2:4 稀疏、MoE 稀疏激活、蒸馏小模型与线性注意力在 decode/prefill、显存和质量上的取舍，指出各自失败条件。 | S03, FU05, SD06 |
| IOE-C35 投机解码理论、接受率与分布保持 | 解码加速与模型—系统协同 | must | 1/2/3/4 | S4 | 4 | 19 | 手算 α=0.7、γ=4 的期望接受 token 与加速比，并分析草稿成本/验证边际成本上升时收益何时转负。 | P03, D03, S02 |
| IOE-C36 草稿模型家族：Medusa/EAGLE/Lookahead/MTP | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S4 | 4 | 20 | 比较 EAGLE-3、Medusa、Suffix/REST 与 MTP 在短请求/长输出/高并发下的接受率、树大小、训练成本与预计加速。 | P06, D03, S02 |
| IOE-C37 投机解码的服务集成与经济学 | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S4 | 4 | 21 | 给定线上批大小分布与接受率，模拟固定/自适应 γ 的吞吐与 TPOT，设计分档策略、SLO 护栏与自动关闭条件。 | P06, S02, D03, FU05 |
| IOE-C38 高效注意力、稀疏/线性注意力与结构协同 | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S4 | 4 | 18 | 对 128K 长上下文模型比较完整注意力、滑动窗口/稀疏与线性注意力的 KV、FLOPs、内核支持与长上下文任务质量。 | P02, S01, SD05, FU05 |
| IOE-C39 长上下文推理、上下文并行与压缩 | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S4 | 4 | 16 | 为 1M token 分析请求设计上下文并行、KV 量化/分层与 chunked prefill 组合，手算每卡 KV 与关键传输量。 | SD05, S04, D06 |
| IOE-C40 推理模型与 Test-Time Scaling 服务调度 | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S6 | 4 | 20 | 为“每题并行采样 16 条 + 验证 + 重试”的推理服务估算 token 放大、KV 峰值、尾延迟与每有效答案成本，并设计取消/降级策略。 | S02, SD02, FU03 |
| IOE-C41 多模态、扩散与流式生成服务优化 | 解码加速与模型—系统协同 | focus | 0/1/2/4 | S6 | 4 | 18 | 为多模态对话与视频生成混合负载画出阶段流水线，估算各阶段资源占比、缓存复用与延迟预算，给出 PD/EPD 与并行选择。 | SD03, SD05, S05 |
| IOE-C42 推理 TP/PP/EP 与通信瓶颈 | 分布式推理与大规模服务 | must | 1/2/3/4 | S5 | 4 | 19 | 为 70B/400B 模型比较 1/2/4/8 卡 TP 与 PP 的单步延迟、通信量和吞吐，手算跨节点 all-reduce 时间并选择配置。 | P04, D06, S05 |
| IOE-C43 Prefill-Decode 分离与资源池配比 | 分布式推理与大规模服务 | must | 1/2/3/4 | S5 | 4 | 19 | 为长输入短输出与短输入长输出两种负载分别估算 PD 比例、KV 传输开销、TTFT/TPOT 与每 GPU goodput，给出是否分离的结论。 | P04, D06, FU03, SD02 |
| IOE-C44 KV 传输、缓存中心与分布式前缀复用 | 分布式推理与大规模服务 | focus | 0/1/2/4 | S5 | 4 | 18 | 估算 32K KV 在 100Gbps 网络/PCIe/NVMe 上的传输时间，比较重算 prefill 与取回 KV 的盈亏平衡点。 | P04, S04, SD05 |
| IOE-C45 缓存感知路由、负载均衡与多实例弹性 | 分布式推理与大规模服务 | must | 1/2/3/4 | S5 | 4 | 21 | 给定多副本热点与前缀命中日志，评估轮询/最少负载/缓存感知/前缀感知路由的 goodput、命中率与 P99，并设计会话迁移。 | P04, SD01, SD04, S04 |
| IOE-C46 MoE 推理、专家并行与专家缓存 | 分布式推理与大规模服务 | focus | 0/1/2/4 | S5 | 4 | 17 | 为 671B/37B 激活 MoE 估算专家显存、每 token 通信与 EP 配置，比较单机与跨机 EP 的吞吐/尾延迟和失败域。 | S05, D06, SD02 |
| IOE-C47 多模型、多 LoRA 与统计复用 | 分布式推理与大规模服务 | elective | 0/0/1/2 | S5 | 4 | 20 | 为 20 个 LoRA 与 3 个基座模型设计服务拓扑：显存、批处理、适配器缓存、切换开销、隔离与扩缩策略。 | SD03, SD01, FU03 |
| IOE-C48 弹性扩缩、容量调度与预热池 | 分布式推理与大规模服务 | focus | 0/1/2/4 | S5 | 4 | 21 | 为峰值系数 5 的突发负载设计触发阈值、预热实例数、缩容延迟与冷却窗口，并用开环压测验证。 | SD01, SD04, S06, S02 |
| IOE-C49 排队、批处理曲线、准入与降级 | 容量、可靠性、经济性与技术判断 | must | 1/2/3/4 | S5 | 4 | 21 | 给定到达率、服务时间分布与 P99 目标，手算副本数/等待时间，并用开环压测验证排队拐点与降级阈值。 | D04, F05, SD01, FU03 |
| IOE-C50 容量规划、峰值系数与 PD 配比 | 容量、可靠性、经济性与技术判断 | must | 1/2/3/4 | S5 | 4 | 22 | 为日 1 亿请求、P95 TTFT/TPOT 约束的服务核算峰值 QPS、goodput、GPU 数与每 copy token 成本，并给出三档敏感性。 | F05, D06, SD02, SD04 |
| IOE-C51 TCO、单位有效 token 成本与能源 | 容量、可靠性、经济性与技术判断 | must | 1/2/3/4 | S5 | 4 | 20 | 比较 BF16/FP8/FP4、按需/预留 GPU 与跨区域部署的每百万有效 token 成本，说明利用率、能耗与失败率敏感性。 | D05, D06, FU05, SD04 |
| IOE-C52 冷启动、模型加载、更新与回滚 | 容量、可靠性、经济性与技术判断 | must | 1/2/3/4 | S5 | 4 | 21 | 为自动扩缩的 70B 服务制定冷启动预算：加载/捕获/预热时间、缓冲实例、预热池与回滚步骤，并计算扩容响应时间。 | S06, SD01, SD04 |
| IOE-C53 故障降级、重试、确定性与一致性 | 容量、可靠性、经济性与技术判断 | must | 1/2/3/4 | S5 | 4 | 22 | 列出慢卡、KV 传输失败、副本过载与版本升级四类故障的检测、止损、降级与恢复步骤，并设计确定性回归。 | S06, SD02, FU03 |
| IOE-C54 多租户隔离、缓存安全与机密推理 | 容量、可靠性、经济性与技术判断 | focus | 0/1/2/4 | S6 | 4 | 17 | 为金融/医疗多租户平台设计隔离矩阵：哪些模型/缓存可共享、如何配额与清理、机密推理的性能开销与降级。 | FU04, SD01, SD04, S03 |
| IOE-C55 硬件/模型选型、自动调优与路线判断 | 容量、可靠性、经济性与技术判断 | focus | 0/1/2/4 | S6 | 4 | 19 | 为一个未来 12 个月的推理平台写路线备忘录：候选硬件/引擎/量化/解码方案、试点矩阵、停止条件、预算与迁移风险。 | FU02, FU06, FU05, SD06 |

## 2. 知识主题覆盖矩阵

| 主题 | 主题标题 | 最高重要度 | 关联能力 | 知识单元 | 路径覆盖 |
| --- | --- | --- | --- | --- | --- |
| app.product.api | 模型 API、流式与成本 | 必学 | IOE-C01, IOE-C02 | 5 | 是 |
| app.prompt.context | 上下文工程 | 必学 | IOE-C17 | 4 | 是 |
| core.arch.attention | 注意力机制 | 必学 | IOE-C03, IOE-C04, IOE-C11, IOE-C15, IOE-C22, IOE-C35, IOE-C38 | 4 | 是 |
| core.arch.block | Transformer 块与归一化 | 必学 | IOE-C03, IOE-C29, IOE-C36 | 4 | 是 |
| core.arch.efficient | 高效序列建模与长上下文架构 | 必学 | IOE-C12, IOE-C34, IOE-C38 | 5 | 是 |
| core.arch.moe | 混合专家模型（MoE） | 必学 | IOE-C04, IOE-C46 | 5 | 是 |
| ev.eval.context | 长上下文评估 | 必学 | IOE-C01, IOE-C33 | 4 | 是 |
| ev.eval.generation | 生成质量评估 | 必学 | IOE-C33 | 4 | 是 |
| ev.eval.stats | 统计显著性与不确定性 | 必学 | IOE-C02, IOE-C06, IOE-C33 | 5 | 是 |
| ev.res.repro | 可复现性与实验管理 | 必学 | IOE-C06, IOE-C14 | 5 | 是 |
| fnd.eng.networks | 网络、数据库与分布式基础 | 必学 | IOE-C44, IOE-C45 | 5 | 是 |
| fnd.eng.os | 操作系统、内存与并发 | 必学 | IOE-C13, IOE-C23, IOE-C27 | 5 | 是 |
| fnd.math.calculus | 微积分与最优化基础 | 必学 | IOE-C51 | 4 | 是 |
| fnd.math.linear | 线性代数与矩阵分析 | 必学 | IOE-C28 | 5 | 是 |
| fnd.math.probability | 概率论与统计推断 | 必学 | IOE-C35 | 5 | 是 |
| sys.hw.accelerators | 专用加速器与互联 | 必学 | IOE-C08, IOE-C09, IOE-C27, IOE-C42, IOE-C43, IOE-C46, IOE-C54, IOE-C55 | 4 | 是 |
| sys.hw.compilers | 计算图与编译器 | 必学 | IOE-C09, IOE-C12, IOE-C13, IOE-C27 | 5 | 是 |
| sys.hw.gpu | GPU 架构与性能模型 | 必学 | IOE-C03, IOE-C04, IOE-C05, IOE-C08, IOE-C10, IOE-C15, IOE-C16, IOE-C24, IOE-C29, IOE-C31, IOE-C36, IOE-C42 | 5 | 是 |
| sys.hw.kernels | GPU 编程与算子 | 必学 | IOE-C05, IOE-C11, IOE-C12, IOE-C13, IOE-C14, IOE-C21, IOE-C30, IOE-C32, IOE-C34, IOE-C38 | 5 | 是 |
| sys.hw.measure | 性能剖析、基准与能耗 | 必学 | IOE-C02, IOE-C05, IOE-C06, IOE-C07, IOE-C14, IOE-C32, IOE-C49, IOE-C50, IOE-C51, IOE-C53, IOE-C55 | 6 | 是 |
| sys.hw.precision | 低精度数值格式与训练数值 | 必学 | IOE-C08, IOE-C10, IOE-C18, IOE-C28, IOE-C29, IOE-C30, IOE-C31, IOE-C34 | 4 | 是 |
| sys.hw.storage | 存储层次与数据供给 | 必学 | IOE-C19, IOE-C44, IOE-C50, IOE-C52 | 5 | 是 |
| sys.inf.batching | 连续批处理与内存管理 | 必学 | IOE-C15, IOE-C16, IOE-C21, IOE-C22, IOE-C23, IOE-C24, IOE-C25, IOE-C37, IOE-C47 | 4 | 是 |
| sys.inf.distributed | 分布式推理与分离部署 | 必学 | IOE-C07, IOE-C09, IOE-C17, IOE-C19, IOE-C39, IOE-C42, IOE-C43, IOE-C44, IOE-C45, IOE-C46, IOE-C48, IOE-C50, IOE-C53 | 5 | 是 |
| sys.inf.edge | 端侧与边缘推理 | 必学 | IOE-C51 | 4 | 是 |
| sys.inf.engine | 推理引擎架构 | 必学 | IOE-C05, IOE-C07, IOE-C09, IOE-C11, IOE-C12, IOE-C13, IOE-C16, IOE-C17, IOE-C19, IOE-C21, IOE-C24, IOE-C25, IOE-C26, IOE-C27, IOE-C36, IOE-C37, IOE-C42, IOE-C47, IOE-C48, IOE-C52, IOE-C55 | 5 | 是 |
| sys.inf.kv | KV Cache 与自回归解码 | 必学 | IOE-C03, IOE-C04, IOE-C15, IOE-C16, IOE-C17, IOE-C18, IOE-C22, IOE-C24, IOE-C26, IOE-C28, IOE-C30, IOE-C31, IOE-C35, IOE-C38, IOE-C39, IOE-C43 | 4 | 是 |
| sys.inf.kvcache | KV Cache 压缩、分层与生命周期 | 必学 | IOE-C18, IOE-C19, IOE-C20, IOE-C39, IOE-C44, IOE-C54 | 3 | 是 |
| sys.inf.moe | MoE 推理与专家并行 | 必学 | IOE-C11, IOE-C46 | 3 | 是 |
| sys.inf.quant | 量化与压缩 | 必学 | IOE-C10, IOE-C18, IOE-C28, IOE-C29, IOE-C30, IOE-C31, IOE-C32, IOE-C33, IOE-C34 | 5 | 是 |
| sys.inf.reasoning | 推理负载与 Test-Time Scaling 服务 | 必学 | IOE-C01, IOE-C40, IOE-C49 | 4 | 是 |
| sys.inf.reliability | 可靠性、容错与多租户 | 必学 | IOE-C20, IOE-C23, IOE-C25, IOE-C40, IOE-C45, IOE-C48, IOE-C49, IOE-C52, IOE-C53, IOE-C54 | 5 | 是 |
| sys.inf.serving | 服务指标、调度与容量 | 必学 | IOE-C01, IOE-C02, IOE-C06, IOE-C07, IOE-C20, IOE-C21, IOE-C22, IOE-C23, IOE-C25, IOE-C26, IOE-C32, IOE-C33, IOE-C37, IOE-C40, IOE-C41, IOE-C43, IOE-C45, IOE-C47, IOE-C48, IOE-C49, IOE-C50, IOE-C51, IOE-C52, IOE-C53 | 6 | 是 |
| sys.inf.spec | 投机解码与并行解码 | 必学 | IOE-C35, IOE-C36, IOE-C37 | 6 | 是 |
| app.prompt.structured | 结构化输出与约束 | 重点 | IOE-C26 | 4 | 是 |
| core.arch.diffusion | 扩散语言模型与并行解码 | 重点 | IOE-C41 | 4 | 是 |
| core.arch.position | 位置编码与外推 | 重点 | IOE-C39 | 4 | 是 |
| core.mm.vlm | 视觉语言模型 | 重点 | IOE-C41 | 5 | 是 |
| core.reasoning.tts | Test-Time Scaling | 重点 | IOE-C40 | 5 | 是 |
| ev.safe.privacy | 隐私、记忆与数据保护 | 重点 | IOE-C20, IOE-C54 | 5 | 是 |
| sys.hw.autokernel | 自动化内核生成与优化 | 重点 | IOE-C14, IOE-C55 | 4 | 是 |
| sys.inf.multimodal | 多模态与扩散推理服务 | 重点 | IOE-C41 | 3 | 是 |
| core.posttrain.peft | 参数高效微调与蒸馏 | 选修 | IOE-C47 | 5 | 是 |

## 3. 学习阶段与成果

| 阶段 | 标题 | 能力 | 解释 | 推导 | 分析 | 比较 | 判断 | 门禁 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S0 | 推理问题、负载与性能模型 | IOE-C01, IOE-C02, IOE-C03, IOE-C04, IOE-C05, IOE-C06, IOE-C07 | 2 | 2 | 2 | 2 | 2 | 2 |
| S1 | 单卡执行：硬件、内核与 KV | IOE-C08, IOE-C09, IOE-C10, IOE-C11, IOE-C12, IOE-C13, IOE-C14, IOE-C15, IOE-C16 | 2 | 2 | 2 | 2 | 2 | 2 |
| S2 | 显存治理、调度与引擎 | IOE-C17, IOE-C18, IOE-C19, IOE-C20, IOE-C21, IOE-C22, IOE-C23, IOE-C24 | 2 | 2 | 2 | 2 | 2 | 2 |
| S3 | 引擎集成、量化与压缩 | IOE-C25, IOE-C26, IOE-C27, IOE-C28, IOE-C29, IOE-C30, IOE-C31, IOE-C32, IOE-C33, IOE-C34 | 2 | 2 | 2 | 2 | 2 | 2 |
| S4 | 解码加速与模型—系统协同 | IOE-C35, IOE-C36, IOE-C37, IOE-C38, IOE-C39 | 2 | 2 | 2 | 2 | 2 | 2 |
| S5 | 分布式、容量、可靠性与成本 | IOE-C42, IOE-C43, IOE-C44, IOE-C45, IOE-C46, IOE-C47, IOE-C48, IOE-C49, IOE-C50, IOE-C51, IOE-C52, IOE-C53 | 2 | 2 | 2 | 2 | 2 | 2 |
| S6 | 推理场景扩展、治理与技术判断 | IOE-C40, IOE-C41, IOE-C54, IOE-C55 | 2 | 2 | 2 | 2 | 2 | 2 |

## 4. 学习路线与面试/前沿

- 路线 5 条：路线 A：零基础 / 研究生转岗（22–30 周）；路线 B：模型 / 算法工程师转推理（14–20 周）；路线 C：后端 / 分布式 / 云平台转推理（16–22 周）；路线 D：推理平台 / SRE / MLOps 转优化（12–18 周）；路线 E：内核 / 编译器 / HPC 背景转推理（12–18 周）
- 起点诊断：15 题；综合剧本 6 个。
- 面试题库：36 题；基础、指标与估算 6 / 原理与机制 6 / 推导与定量 6 / 场景诊断 6 / 系统设计 6 / 深入追问 6；含公式 12 题。
- 前沿专题：10 个；KV Cache 内存墙与分层/池化缓存（主流）；PD / EP / Attention-Expert 解耦与缓存感知路由（主流）；FP4 / NVFP4 与低比特 KV 的硬件协同（试点）；投机/并行解码与 MTP 的自适应生产化（主流）；Agentic 与推理负载的会话级调度（试点）；长上下文：上下文并行、稀疏/线性注意力与分层记忆（试点）；异构 / 多厂商推理与确定性一致（试点）；功率 / 能源感知的推理容量与成本（观察）；机密计算、多租户隔离与缓存隐私（观察）；自动剖析、配置搜索与 AI 驱动的优化闭环（主流）。

## 5. 岗位路径一致性

- 岗位：推理优化工程师（Inference Optimization Engineer，inference-engineer）
- 路径：`inference` · 6 个核心阶段 · 核心主题 43 · 进阶主题 31 · 前沿主题 8 · 面试重点 14
- 路径覆盖 82 个主题，先修闭包另有 23 个；职业指南关联主题 43/43 被路径或先修闭包覆盖，全部可解析且已发布。
- 新增知识单元：sys.train.cluster.lifecycle（GPU 集群生命周期、验收/burn-in、可观测性与运营闭环）、sys.hw.measure.capacity（容量规划、功率/能源约束与 TCO 核算），补足“集群运营”和“算力经济学”两处深度；均纳入 systems 理论严格检查与内容审计。
