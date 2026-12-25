---
uid: sys.inf.distributed.routing
kind: unit
title: "路由、弹性与多实例调度"
description: "从缓存亲和、队列长度与 SLO 出发，推导路由器命中率、副本扩缩、模型冷启动与跨实例 KV 迁移的成本，并比较 vLLM/SGLang 路由、Llumnix、ServerlessLLM 与 MuxServe。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

单实例推理服务只能利用一台机器的 CPU/GPU 与显存；当模型有多个副本、多个模型版本，或采用 PD 分离与 EP 部署时，客户端请求面对的不再是“一个引擎”，而是一组状态各异的实例：有的实例的前缀缓存里正好有这段系统提示的 KV，有的队列很短，有的 GPU 还在加载权重，有的属于 prefill 池、有的属于 decode 池。把请求均匀轮询到所有实例看似公平，却会打散前缀缓存：同一段提示的 KV 在 8 个实例上各存一份前缀，或随机落到没有缓存的实例上，prefill 计算被重复做；反过来，只按前缀哈希做“粘性路由”又可能把 70% 的热点流量压到一台实例上，造成排队与尾延迟。

多实例调度要同时处理四个相互冲突的目标：**负载均衡**（队列长度、GPU 利用率、显存余量）、**缓存亲和**（前缀命中、会话连续、KV 位置）、**SLO 与优先级**（TTFT/TPOT、deadline、抢占）、以及**弹性与故障**（副本扩缩、冷启动、迁移、重试）。本单元围绕“一个请求应该发给谁、什么时候扩容、哪些状态可以搬”展开，学完你应能：

1. 说明路由需要哪些可观测状态（队列、利用率、前缀缓存、模型版本、PD 角色），并写出一个 SLO 感知的路由评分。
2. 推导缓存亲和的命中率与负载约束，解释随机、一致性哈希与缓存感知路由的差别，并计算热点前缀需要多少副本。
3. 估算模型加载/冷启动时间，解释 prewarm 与预测性扩缩如何降低尾延迟。
4. 分析请求/KV 迁移的代价、状态一致性与失败重试语义（以 Llumnix 的 live migration 为例）。
5. 比较 vLLM Router、SGLang router、Llumnix、ServerlessLLM、MuxServe 与 DistServe 的调度层次，识别常见误区。

## 先修与直觉

先修：读 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) 理解两池容量与 goodput；读 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer) 理解 KV 大小、传输与缓存一致性；读 [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix) 理解 RadixAttention/前缀树；读 [服务指标、调度与容量](topic:sys.inf.serving) 中的 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) 与 [容量规划与成本估算](unit:sys.inf.serving.capacity)；读 [连续批处理与内存管理](topic:sys.inf.batching) 中的 [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)；读 [推理引擎架构](topic:sys.inf.engine)。若关心 PD 拓扑，回看 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp)。

直觉图像：路由器像餐厅领位。只看“哪桌空”会把同一批常客（相同会话/提示）拆散，每次都要重新备餐（重算 prefill）；只看“常客固定在常坐的桌子”又会让那张桌子排长队。更好的做法是记住“这张桌子已经备好了这位常客的菜”，同时看哪桌快满了；热门菜式要在多张桌子都备一份（复制前缀缓存）而不是让一张桌子爆满。弹性扩缩像临时加桌：加桌需要搬菜、摆台、点炉（加载权重、初始化引擎、捕获 CUDA Graph），如果客人已经到了才加桌，等待期间照样不满意；所以要么预留热桌（prewarm/热池），要么提前预判（扩容提前量）。

直觉的边界：路由不是无状态的 HTTP 负载均衡。LLM 实例有**有状态缓存**（前缀 KV、会话）、**资源异构**（TP 组大小、PD 角色、EP/DP 布局）、**不可忽略的启动时间**（数十 GB 权重加载与图捕获），而且生成请求通常不可重试（重试可能重复输出 token 或破坏流式一致性）。这些约束让“均匀分配”既非最优也非总是可行。

## 定义、符号与假设

**定义（路由策略）**：给每个请求 $r$ 与候选实例集合 $i\in\{1,\dots,N\}$，选择目标 $a(r)$（对 PD 分离需选择 prefill 实例与 decode 实例），目标可写为在满足 SLO/容量约束下最大化长期收益（goodput、命中率、公平性）或最小化预测延迟/违约概率。路由可以是有状态的（记录前缀、会话、负载）或无状态的（轮询、随机）。

**定义（缓存感知路由）**：路由器维护每个实例已缓存前缀的摘要（如 radix tree 或块哈希集合），对请求的最长可匹配前缀长度为 $m_i$；若 $m_i \ge m_{\min}$ 则优先路由到命中实例，否则回退到负载均衡策略（如 power-of-two）。受 SLO/负载约束时可放弃亲和（balanced affinity）。

**定义（SLO 感知路由）**：对每个候选实例估计排队等待 $W_i$、服务时间（含缓存命中带来的 prefill 减少）与所在池的传输时间，选择预测 TTFT/TPOT 违约概率最低者；若所有实例的预测违约概率都超过阈值，则拒绝/降级/入队等待，而不是盲目塞入。

**定义（弹性与迁移）**：弹性指按负载增减副本（或调整 TP/EP/池配比）；迁移指在实例间移动请求及其状态（token 进度、KV cache、采样状态），以平衡负载、隔离优先级或减少碎片。冷启动包括调度、权重加载、引擎/内核初始化与预热（含 CUDA Graph 捕获与首次请求的缓存建立）。

| 符号 | 含义 | 本文算例 |
| --- | --- | --- |
| $N$ | 实例数 | 8 |
| $C$ | 单实例容量（req/s） | 2 req/s |
| $M$ | 不同前缀组数 | 100 |
| $c$ | 单实例缓存可容纳的前缀数 | 20 |
| $K$ | 热点前缀的缓存副本数 | 1、4、6、8 |
| $f$ | 热点前缀请求占比 | 0.7 |
| $\lambda$ | 到达率 | 16 req/s |
| $L_{\mathrm{pre}}$ | 前缀长度 | 2048 token |
| $t_{\mathrm{pre}}$ | prefill 单请求时间 | 0.179 s（70B、TP=4） |
| $T_{\mathrm{load}}$ | 权重加载时间 | 见算例 |
| $V_{\mathrm{KV}}$ | 迁移请求的 KV 字节 | 8K 上下文 2.5 GiB |

**假设与口径**：路由算例使用逻辑容量（req/s）而不指定具体 GPU；prefill 时间沿用 70B、BF16、TP=4、有效算力假设 400 TFLOP/s/GPU 的估算（$2P L_{\mathrm{pre}}/(4\times400\ \mathrm{TFLOP/s})$），KV 字节沿用 70B GQA 320 KiB/token；H200 规格取 141 GB HBM3e、4.8 TB/s（[H200 产品页](source:h200-page)，官方文档，2026）；网络带宽取 400 Gb/s 端口 50 GB/s 与 NVLink 单向约 450 GB/s（[InfiniBand 产品页](source:infiniband-page)、[NVLink 产品页](source:nvlink-page)，官方文档，2025）。这些都是便于复算的假设，实际容量、延迟与命中率须以目标模型/GPU/负载的 profiling 为准。

## 机制推导：路由、亲和、SLO、弹性与迁移

### 路由看到的状态与 PD/DP 拓扑

一个生产路由器至少要感知四类状态：

1. **队列与负载**：每实例的等待请求数、等待 token 数、运行中批大小、GPU 利用率、显存余量；这些决定新请求的排队与是否会触发抢占。
2. **缓存与亲和**：每实例的前缀缓存内容（块哈希/radix tree）、会话或用户 ID 的粘性映射、KV 事件流（如 SGLang 的 KV events 构建前缀树）；决定 prefill 能省多少。
3. **拓扑与角色**：实例属于 prefill 池还是 decode 池、TP 组大小、EP/DP 布局、是否与其他实例共享 KV 池；PD 分离时，路由器要先把请求发给 prefill 实例，prefill 完成后再把请求/KV 句柄交给合适的 decode 实例（vLLM Router 与 SGLang 的 PD 感知路由都做这件事）。
4. **版本与健康**：模型权重/tokenizer 版本、是否加载中、是否健康、是否正在排空（drain）或升级。

vLLM Router（[vLLM Router 博客](source:vllm-router-blog)，官方博客，2025）是一个典型实现：Rust 编写、低开销；支持 consistent hashing（用于会话/用户粘性以最大化 KV 复用）、power of two、round robin、random 等策略；内置 PD 分离编排（新请求先路由到 prefill worker 组，再按完成状态交给 decode worker；支持 NIXL 与基于 NCCL/ZMQ 发现的后端）、Kubernetes 服务发现、带指数退避与抖动的重试、熔断器与 Prometheus 指标。其博客给出的基准（Llama 3.1 8B、8 个 prefill + 8 个 decode pod；DeepSeek V3、1 个 TP8 prefill + 1 个 TP8 decode pod）报告相对 llm-d 与 K8s 原生负载均衡更高的 req/s 与更低的 TTFT；数字来自特定配置，说明的是“状态感知路由”而非普适倍数。

SGLang 的 `sgl-router`（[SGLang Router 文档](source:sglang-router-doc)，官方文档，2025）提供 `cache_aware`（基于 KV events 为每个 worker 建前缀树，取最长匹配且匹配至少若干 token 的 worker，否则回退 `power_of_two`；`balanced` 亲和模式下 owner 负载显著高于备选时允许迁移）、`round_robin`、`random`、`power_of_two` 等策略，并支持 K8s 动态发现；文档报告在一个多长前缀组负载、8×A100 80GB、dp-size=8 的基准中，开启缓存感知路由使缓存命中率从 20% 升到 75%、吞吐从 82,665 token/s 升到 158,596 token/s（约 +92%）。SGLang v0.4 博客（[SGLang v0.4](source:sglang-v04-blog)，官方博客，2024）更早报告缓存感知负载均衡最高约 1.9× 吞吐与 3.8× 命中率提升。这些是官方博客/文档的特定基准，但机制清楚：**同样硬件下，命中率与负载分布可以显著改变有效容量**。

SGLang 的 DP Attention（DPA）（[SGLang Router 文档](source:sglang-router-doc)，官方文档，2025）是另一个与路由相关的维度：对 MLA 模型（只有一个 KV 头），TP 会把 KV 复制到所有 rank；DPA 让注意力按数据并行处理不同 batch、各自持有 KV，再配 EP 共享专家，减少重复 KV 与显存浪费。路由层需要知道实例内部是 TP 还是 DPA/EP 布局，因为不同布局下“一个实例”的容量、KV 分布与可迁移性不同。

### 缓存亲和与负载：命中率、复制因子与迁移阈值

先看无 PD、纯 decode/统一实例的简化模型。设有 $N$ 个实例，每个容量 $C$（req/s），有 $M$ 个不同的前缀组；请求到达率 $\lambda$，热点前缀占比 $f$。路由策略决定每个请求命中已缓存前缀的概率 $h$ 与各实例的负载。

**随机路由（无亲和）。** 请求均匀落到 $N$ 个实例，每实例可缓存 $c$ 个前缀（若 $c\ge M/N$ 且工作集稳定，长期看每个实例都缓存所有被访问的前缀；但若 $c<M$ 或流量有偏，命中率受限于本地缓存）。对均匀 $M$ 个前缀、每实例缓存 $c$ 个的稳态近似：

$$
h_{\mathrm{random}} \approx \frac{c}{M} \quad (c<M),\qquad h_{\mathrm{random}}\approx 1\ \ (c\ge M).
$$

例如 $M=100,c=20$，随机路由命中率约 20%，与 SGLang 文档报告的“无缓存感知 20%”同一量级（具体值依负载）。若前缀数远大于缓存（长尾），随机命中率低。

**一致性哈希（$K$ 个副本）。** 把前缀哈希到 $K$ 个实例，请求只发给这些实例之一；若前缀已在缓存中，命中率可达 100%（不计驱逐）。均匀前缀下每个实例约承担 $M/N$ 个前缀；若 $c\ge M/N$，所有前缀都能在其 owner 上命中，且负载均匀（每实例约 $\lambda/N$）——这是 $M=100,c=20,N=8$ 时的理想情形：每实例约 12.5 个前缀，小于 20，命中率接近 100%，而负载仍均衡。**但当前缀热度极度偏斜时，$K=1$ 会把热点全部压到一个实例。** 设热点前缀请求率为 $f\lambda$，单实例容量 $C$，则需要副本数至少满足

$$
K_{\min} = \left\lceil \frac{f\lambda + \lambda_{\mathrm{other}}/N}{C}\right\rceil \approx \left\lceil \frac{f\lambda}{C}\right\rceil
$$

（忽略其他流量；实际要加余量）。以 $N=8,C=2,\lambda=16,f=0.7$ 为例：$f\lambda=11.2$，$K_{\min}=\lceil11.2/2\rceil=6$；若无其他负载，$K=6$ 让每个副本承担 $11.2/6=1.87$ req/s，$K=8$ 时 1.4 req/s 留有余量。若固定 $K=1$，owner 负载 11.2 req/s 是容量 2 的 5.6 倍，排队将发散，实际有效命中率由“能服务的热点请求/总热点请求”决定：

$$
h_{\mathrm{eff}} \approx \min\!\left(1,\frac{K\,C}{f\lambda}\right).
$$

例如 $K=1$：$2/11.2=17.9\%$；$K=4$：$8/11.2=71.4\%$；$K=6$：100%（但满负荷）；$K=8$：100% 且有余量。复制的代价是缓存存储 $K\times L_{\mathrm{pre}}K_{\mathrm{tok}}$ 与预热成本（每个副本首次要计算并写入前缀）；对 2048 token、70B GQA，单副本前缀约 0.625 GiB，$K=8$ 约 5 GiB，相对于每实例上百 GB 的 HBM/DRAM 通常可接受，但会挤占 KV 工作集；若前缀在 HBM，需与 decode KV 预算一起核算。

**何时放弃亲和。** 若请求被发给缓存 owner 需要多等 $\Delta W$ 的排队，而改发到无缓存实例需重算完整前缀、多花 $t_{\mathrm{pre}}(L_{\mathrm{pre}})$，则仅在

$$
\Delta W > t_{\mathrm{pre}}(L_{\mathrm{pre}})
$$

时值得迁移（忽略尾延迟与 SLO 的凸性）。对 2048 token 前缀，$t_{\mathrm{pre}}=2048\times87.5\ \mu\mathrm{s}=0.179$ s；也就是说，若 owner 队列只比备选多几十毫秒，留在 owner 更划算；若多出 0.2 s 以上，换实例可能更好。SGLang 的 `balanced` 亲和模式用 `owner_load > factor × (alternative_load + prompt_tokens)` 这类带 prompt 长度的条件来近似这个权衡，并提醒：每次移动都等于多一次完整 prefill，若移动率过高会形成“越移越堵”的正反馈（预填充吞吐与缓存 miss 一起上升，而请求率持平或下降）。这段工程经验与上面的阈值公式一致。

### SLO 感知路由与接入控制

对每个候选实例 $i$，预测该请求的端到端延迟可分拆为

$$
\hat T_i(r) \approx \hat W_i + \hat t_{\mathrm{pre},i}(r) + \hat t_{\mathrm{xfer},i}(r) + \hat t_{\mathrm{dec},i}(r),
$$

其中 $\hat W_i$ 是排队（由队列长度/等待 token 估计），$\hat t_{\mathrm{pre},i}(r)$ 由未命中的前缀长度与实例算力决定，$\hat t_{\mathrm{xfer},i}(r)$ 在 PD 分离时为 KV 传输时间，$\hat t_{\mathrm{dec},i}(r)$ 取决于 decode 池的批与上下文。路由器可以最小化预测延迟、最小化违约概率，或在满足 SLO 的实例中按优先级/公平性选择。对 SLO 类请求，还应：

- **分级与抢占**：高优先级请求可抢占低优先级 decode（重算或换出 KV），低优先级请求在过载时降级或排队；Llumnix 明确支持“按优先级与 SLO 区分请求”，通过跨实例重调度实现隔离。
- **准入控制**：若所有实例的预测违约概率都超阈值，拒绝/排队/降级（更小模型、缩短最大输出），避免队列雪崩；准入应与容量模型、当前利用率、缓存命中率联立。
- **避免振荡**：路由决策若只看瞬时队列，突发时会把请求推向刚空出的实例，导致相关缓存被反复冲刷；需要滞后/死区、负载平滑与 SLO 窗口统计（文档建议用 `affinity-load-gap` 作为死区）。

### 弹性扩缩与冷启动：加桌的代价

副本数不能只按平均负载算，必须考虑启动时间与峰值。设单副本容量 $C$、目标峰值到达率 $\lambda_{\mathrm{peak}}$、冗余系数 $1+\rho$，则基准副本数为

$$
N_{\mathrm{base}} = \left\lceil \frac{\lambda_{\mathrm{peak}}(1+\rho)}{C_{\mathrm{eff}}} \right\rceil,
$$

其中 $C_{\mathrm{eff}}$ 是考虑命中率、PD 配比、排队与 SLO 后的有效容量（比单实例峰值吞吐低）。若流量突增需要临时扩 $n_{\mathrm{new}}$ 个副本，每个副本从启动到可服务的时间

$$
T_{\mathrm{ready}} = t_{\mathrm{sched}} + t_{\mathrm{load}} + t_{\mathrm{init}} + t_{\mathrm{warm}},
$$

其中 $t_{\mathrm{load}}$ 由权重字节与存储/传输带宽决定：70B BF16 权重 140 GB，单 NVMe 约 7 GB/s 需 20 s，8 块盘并行按 56 GB/s 需 2.5 s；从主机 DRAM 经 8 张卡的 PCIe/NVLink 加载，每卡约 17.5 GB，按 50 GB/s 量级约 0.35 s；$t_{\mathrm{init}}$ 含引擎启动、内核加载/编译（JIT）、$t_{\mathrm{warm}}$ 含 CUDA Graph 捕获与首批请求的缓存建立。若突发期间请求持续以 $\lambda$ 到达，而新副本要等 $T_{\mathrm{ready}}$ 才能分担，则这段时间内多出的 $\lambda T_{\mathrm{ready}}$ 个请求只能由现有副本或队列吸收；以 $\lambda=40$ req/s、$T_{\mathrm{ready}}=20$ s 计，约有 800 个请求受影响，P99 TTFT 很可能违约。因此：

- **预留热池/预热（prewarm）**：保持少量已加载、已捕获图的空闲副本，按预测的突发快速切换；代价是空闲 GPU 显存与成本。
- **提前扩容**：按趋势/日历/队列增长提前 $T_{\mathrm{ready}}$ 触发，而不是等 SLO 已经恶化；扩容决策用“未来 $T_{\mathrm{ready}}$ 内的预测到达率”而非当前值。
- **快速加载**：多级存储（GPU/DRAM/SSD/远端）、加载优化格式、并行读取、按本地性调度（ServerlessLLM，见下）把 $t_{\mathrm{load}}$ 压低；冷启动时避免把首次请求的 CUDA Graph 捕获/JIT 计入稳态延迟。
- **缩容的滞后**：缩容太快会丢弃热前缀缓存（下次又要重算）并造成抖动；通常保留最小副本、滞后缩容与“排空”流程。

ServerlessLLM（[ServerlessLLM](source:serverlessllm)，同行评议，OSDI 2024）针对无服务器 LLM 推理的低延迟启动：利用 GPU 服务器本地多级存储与内存，设计加载优化的 checkpoint 格式与多级加载系统，尽量利用本地存储与带宽；支持推理实例的在线迁移与按启动时间优化的模型调度（把模型放到能最快启动的服务器）。论文摘要报告在其评估中相对既有 serverless 系统显著降低延迟（10–200×，特定负载与基线）。这些技术对弹性调度的意义是：**冷启动不是固定常数，而是可以通过存储层级、数据布局与调度位置优化的系统变量**；路由器/调度器若知道每个节点的本地 checkpoint 与加载时间，就能把扩缩与迁移安排在“最快就绪”的位置。

### 迁移与抢占：状态一致性、代价与失败语义

跨实例迁移（Llumnix，[Llumnix](source:llumnix-2024)，同行评审，OSDI 2024）的核心是把“请求及其内存状态”在实例间移动：它实现可扩展的 online live migration 机制，并在统一动态调度策略中用于负载均衡、隔离、资源碎片缓解与优先级/SLO 区分；摘要报告其尾延迟改善一个数量级、高优先级请求最高 1.5× 加速、在相近尾延迟下最高 36% 成本节省（特定评测）。理解迁移要算清三个量：

1. **迁移代价**：decode 请求需复制已生成的 KV 与请求状态，$t_{\mathrm{mig}}\approx V_{\mathrm{KV}}/\mathrm{BW}+t_{\mathrm{pause}}+t_{\mathrm{replay}}$；8K 上下文、70B GQA 的 KV 为 $8192\times320\ \mathrm{KiB}=2.5$ GiB，单 400G 端口 50 GB/s 约 50 ms（加暂停与握手）；32K 为 10 GiB 约 215 ms。Prefill 请求若尚未生成或 KV 较少，迁移时可能选择重算而不是搬 KV（重算 $t_{\mathrm{pre}}$ 可能小于搬运），但会浪费已做计算。迁移必须选在 token 步之间暂停（或分块迁移/流水），并保证目标实例的模型版本、TP 布局与块表兼容。
2. **迁移收益**：只有当迁移带来的等待减少/尾延迟改善/优先级收益大于代价时才值得。Llumnix 用动态策略统一决策，而不是对所有请求迁移；对长上下文 decode 请求频繁迁移会得不偿失。
3. **一致性与失败语义**：客户端已收到的 token 不能重复或丢失；迁移要携带 token 进度、随机数状态（采样）、停止条件、KV 块与块表引用；目标实例接管前源实例要停写并切主（或使用租约/版本），失败时需能重试并保证幂等——但生成请求在 token 流上并非天然幂等，重试可能重复已输出 token，需要请求 ID + 序号去重或从最后确认的位置续传。删除源副本要在目标确认后才释放，避免“两边都没有”；若迁移中途失败，源实例需能回滚继续或重算。

**抢占**是另一类状态操作：高优先级请求到来时，低优先级请求可被暂停并重算（丢弃 KV、稍后重放），或换出 KV 到主机内存/远端再换入。抢占的代价是重算/搬运，收益是 SLO 隔离与公平性；需要避免频繁抢占造成抖动。路由层、准入层与实例内的抢占策略要共享优先级信息与队列视图。

### 路由与副本数的联合调优

路由与副本数不是两个独立旋钮。有效容量可近似写为 $C_{\mathrm{eff}} = C_{\mathrm{raw}}\cdot \eta_{\mathrm{route}}\cdot \eta_{\mathrm{cache}}\cdot \eta_{\mathrm{topo}}$，其中 $\eta_{\mathrm{route}}$ 反映负载不均与排队，$\eta_{\mathrm{cache}}$ 反映前缀命中（减少 prefill），$\eta_{\mathrm{topo}}$ 反映 PD/TP/EP 拓扑与传输。副本数按上式 $N_{\mathrm{base}}$ 计算时若忽略 $\eta$，会在热点、低命中或拓扑受限时容量不足；反过来，增加副本会摊薄前缀缓存的复用（同一前缀被分散到更多实例），可能降低 $\eta_{\mathrm{cache}}$——新增副本不一定线性提升有效容量。因此：

- 对高复用前缀（系统提示、长文档、多轮会话），副本扩展应配合“前缀复制/共享缓存”，而不是只加实例数；
- 对无复用负载，可优先用缓存感知/最少队列路由和更细的副本粒度；
- 对 PD 分离，路由要分别规划 prefill 与 decode 池的容量与路由（prefill 路由看前缀命中与 prefill 队列，decode 路由看 KV 接收与 decode 队列），并处理两池扩缩比例；
- 对多模型（MuxServe，[MuxServe](source:muxserve-2024)，预印本，2024），路由/放置要在空间（模型并行切分）与时间（多模型分时复用）上联合决定：按模型热度与资源画像把多个 LLM 放到 GPU 上、分离并灵活共置 prefill 与 decode 阶段以复用计算与显存，论文报告在其评测中最高 1.8× 吞吐或 99% SLO 达成下 2.9× 更多请求。这类“模型级复用”的放置属于 [多模型复用与统计复用](unit:sys.inf.serving.multiplex) 的边界，但路由器需要知道每个模型的实例位置与并行度才能把请求发对。

## 算法、伪代码与复杂度

下面的路由骨架综合前缀命中、负载/SLO 与 PD 角色。真实系统会用 KV events/前缀树、队列报告、健康检查与熔断器，这里保留决策逻辑。

```text
输入: 请求 r（prompt、session_id、SLO 类）、候选实例 i=1..N（角色、负载、前缀树、容量、版本），
      策略参数: min_match_tokens, load_factor, load_gap, SLO 阈值
输出: 目标 prefill 实例 p、decode 实例 d（或拒绝/排队）
1 过滤: 版本不符、不健康、加载中、非目标角色的实例
2 if request 是 PD 模式:
3     P ← 可服务 prefill 的实例; D ← 可服务 decode 的实例
4 else P ← D ← 全部可服务实例
5 对每个 i∈P 计算 m_i = 前缀树.match(r.prompt, session_id)
6 候选 ← {i: m_i ≥ min_match_tokens 且未超过准入上限}
7 if 候选非空:
8     owner ← argmax_i m_i  （平局取负载低者）
9     备选 ← power_of_two(P) 中较轻者
10    if owner 负载显著高于备选 且 (owner_wait − alt_wait > prompt_prefill_cost):
11        选择 备选（放弃亲和，记一次 re-prefill）
12    else 选择 owner
13 else 选择 power_of_two(P) 或按 SLO 预测 argmin_i 违约概率
14 if 预测 TTFT/TPOT > SLO 且无其他候选: 入队/拒绝/降级
15 记录粘性映射与结果；prefill 完成后把 KV 句柄/请求状态交给 D 中负载低且能接收 KV 的实例
16 return (p, d) 或拒绝
```

复杂度：对 $N$ 个实例做前缀匹配需要访问每个实例的前缀树摘要（若集中式目录，每次查询 $O(\text{命中块数})$；若只维护近似/分片摘要，可做到 $O(1)$ 每实例）；选择为 $O(N)$ 或 $O(1)$（power-of-two 采样两个）。存储上每个实例的前缀树摘要随缓存块数增长，集中式路由需要同步 KV events（如 ZMQ/日志），这是一致性与吞吐的工程难点。迁移决策另需 $O(1)$ 代价估算与状态机（暂停—复制—确认—清理），并发迁移要限流；扩缩控制器按周期 $O(N)$ 检查负载、预测到达并触发预热/扩缩，其成本主要在模型加载而非计算。

## 手算示例：缓存命中率、热点复制与冷启动

**算例一：随机 vs 缓存感知。** 8 个实例、每个容量 2 req/s（总 16 req/s），100 个不同前缀组，每实例可缓存 20 个前缀。随机路由下每实例各收到 2 req/s、访问随机前缀，稳态命中率约 $c/M=20/100=20\%$；若按前缀哈希（$K=1$）且前缀分布均匀，每实例约 12.5 个前缀（小于 20），命中率接近 100% 且每实例仍约 2 req/s。这与 SGLang 文档报告的“20%→75% 命中率、吞吐 +92%”方向一致（实际数值受负载与驱逐影响）。假设一次未命中多做的 2048 token prefill 在 70B/TP=4 下需 0.179 s：16 req/s 中 80% 未命中意味着每秒多出 $16\times0.8\times0.179=2.29$ GPU·s/s 的 prefill 工作；若这些工作挤占本可用于 decode 的 GPU，吞吐会下降——这就是缓存感知路由“省的不是元数据，而是 GPU·s”的量化。

**算例二：热点前缀的复制因子。** 仍取 8 实例、每实例 2 req/s、总 16 req/s；一个系统提示前缀占 70% 请求即 11.2 req/s。若 $K=1$，owner 需服务 11.2 req/s，是容量 2 的 5.6 倍，仅靠一台不可能满足 SLO；溢出到其他实例虽能分担，但会 miss 缓存、重算前缀。按 $h_{\mathrm{eff}}\approx\min(1,KC/(f\lambda))$：$K=1$ 约 17.9%，$K=4$ 约 71.4%，$K=6$ 恰好 100% 但满载，$K=8$ 每副本 1.4 req/s、留 30% 余量。每副本缓存该 2048 token 前缀约 $2048\times327{,}680\ \mathrm{B}=0.625$ GiB；$K=8$ 共 5 GiB，相对 8 台实例的各 141 GB HBM 与 1 TiB 级 DRAM 不大，但若全放 HBM 会占用 decode KV 工作集，需按预算放在 DRAM 或只在部分实例的 HBM 中。预热成本：每副本首次计算该前缀约 0.179 s（TP=4），$K=8$ 约 1.4 GPU·s 一次性投入，之后每秒省下 $11.2\times0.179=2.0$ GPU·s/s 的 prefill——很快回本。

**算例三：迁移代价与收益。** 一条 8K 上下文的 70B GQA decode 请求，KV 为 $8192\times320\ \mathrm{KiB}=2.5$ GiB；单 400G 端口 50 GB/s 纯传输 50 ms，加暂停、握手与目标侧写入可能 60–100 ms。若源实例因热点排队让该请求多等 300 ms，迁移可能值得；若只多等 60 ms，迁移的暂停就抵消收益。32K 上下文 KV 为 10 GiB、纯传输 215 ms，迁移更需谨慎；这也是 Llumnix 使用统一代价模型、只对部分请求迁移的原因。抢占重算的代价则是重放已生成 token 的 prefill（或保留 KV 换出再换入）——都要与收益比较。

**算例四：冷启动与扩容提前量。** 70B BF16 权重 140 GB：单 NVMe 7 GB/s 读需 20 s；8 盘并行 56 GB/s 需 2.5 s；从主机 DRAM 加载到 8 卡（每卡 17.5 GB，按 50 GB/s/卡）约 0.35 s；再加引擎启动、JIT/内核加载与 CUDA Graph 捕获，$T_{\mathrm{ready}}$ 可能从数秒到数十秒。若流量在 40 req/s 下突发、需临时扩 2 个副本且 $T_{\mathrm{ready}}=20$ s，等待期间约 800 个请求无法被新副本分担；若预留 2 个热副本（prewarm），可立即接管，代价是常驻显存/成本。提前 $T_{\mathrm{ready}}$ 触发扩容则需预测模型（如用最近 1–2 分钟趋势或历史峰谷），否则要么扩得太晚、要么扩了却没用。

## 变体、对比与权衡

| 路由策略 | 依据状态 | 优点 | 代价/失效 | 适用 |
| --- | --- | --- | --- | --- |
| 轮询/随机 | 无 | 简单、无状态 | 打散缓存、易热点；不感知 PD/负载 | 无复用、同构小集群的基线 |
| Power of Two（PoT） | 采样两个实例的负载 | 低开销、接近最短队列的均衡 | 不感知缓存亲和；热点时仍可能排队 | 无强缓存/会话粘性的通用负载 |
| 一致性哈希 | 会话/用户/前缀键 | 粘性高、命中率高、实现简单 | 热点键倾斜时单实例过载；扩缩会引起重映射 | 会话、多轮、共享系统提示 |
| 缓存感知 + 均衡回退 | 前缀树 + 队列/负载 | 命中与负载折中（SGLang/vLLM Router） | 需要 KV events 同步与调参；移动会造成重 prefill | 多前缀组、长提示、Agent 多轮 |
| SLO 感知/优先级路由 | 预测延迟、SLO、优先级 | 直接优化 goodput 与尾部 | 预测/统计复杂、需准入与公平机制 | 有明确 SLO、混合优先级 |
| PD 感知路由 | 角色 + 前缀 + 队列 + KV 句柄 | 解耦两池并匹配容量 | 两阶段编排、失败与重试复杂 | PD 分离部署 |
| 迁移/抢占调度（Llumnix） | 实例负载、优先级、迁移代价 | 动态均衡、隔离与碎片治理 | 迁移暂停、状态一致性与带宽 | 长尾敏感、异构请求混合 |

| 系统 | 调度层次 | 关键机制 | 证据/位置 |
| --- | --- | --- | --- |
| vLLM Router | 请求级、PD 编排 | consistent hashing、PoT、PD 路由、K8s 发现、重试/熔断、指标（[vLLM Router](source:vllm-router-blog)） | 官方博客 2025；基准为特定配置 |
| SGLang `sgl-router` | 请求级、DP/DPA/PD | `cache_aware`（KV events 前缀树）、`balanced` 亲和、PoT、K8s 发现（[SGLang Router 文档](source:sglang-router-doc)） | 官方文档 2025；基准 20%→75% 命中率 |
| SGLang v0.4 LB | 请求级缓存感知 | 缓存感知负载均衡，最高 1.9× 吞吐、3.8× 命中率（[SGLang v0.4](source:sglang-v04-blog)） | 官方博客 2024；特定基准 |
| Llumnix | 跨实例动态调度 | 请求/KV live migration、抢占、优先级与碎片治理（[Llumnix](source:llumnix-2024)） | 同行评议 OSDI 2024；摘要报告尾延迟/成本收益 |
| ServerlessLLM | 冷启动与放置 | 多级 checkpoint 加载、在线迁移、按启动时间调度（[ServerlessLLM](source:serverlessllm)） | 同行评议 OSDI 2024 |
| MuxServe | 多模型时空复用 | 按热度共置、prefill/decode 灵活共置、统一资源管理（[MuxServe](source:muxserve-2024)） | 预印本 2024；报告 1.8× 吞吐或 2.9× 请求 |
| DistServe | 池级放置与并行 | 以 goodput 优化 prefill/decode 放置与 TP 度（[DistServe](source:distserve)） | 同行评议 OSDI 2024 |

选择建议：先确定请求是否有强前缀/会话复用、是否有明确 SLO 与优先级、是否 PD 分离。无复用时优先 PoT/最短队列；有复用时用缓存感知 + 负载回退，并对热点前缀做复制或共享池；SLO 紧、请求异构时叠加 SLO 感知与准入；跨实例负载长期不均且单请求可暂停时，才值得引入迁移（Llumnix 类）与抢占；无服务器式突发负载需要把冷启动与预热带进容量规划，而不只是看稳态副本数。

## 常见误区、反例与失效条件

1. **误区：缓存感知路由总是比轮询好。** 对无前缀复用的负载（每条提示都不同、短对话），前缀树摘要、KV events 同步与亲和计算只增加开销；对热点前缀，粘性路由若不做复制/均衡回退会把单实例压垮（$K=1$、70% 流量时 owner 负载是容量的 5.6 倍）。缓存感知必须与负载约束、复制与准入一起设计。

2. **误区：一致性哈希能同时保证命中率和负载均衡。** 一致性哈希只保证“同一键到同一实例”，不保证键的热度均匀；Zipf/热点分布下，一个键可以占 50–70% 流量，必须用有界负载一致性哈希、虚拟节点 + 复制 $K$，或对热点键单独处理。扩容/缩容还会改变部分键的映射，若没有前缀复制或缓存迁移，会带来 miss 尖峰。

3. **误区：扩容就能解决热点与 SLO 违约。** 扩容有 $T_{\mathrm{ready}}$（权重加载、初始化、预热），热点期间新副本远水不解近渴；新副本还会摊薄前缀复用（同一前缀被分散）；缩容太快会丢掉热缓存；PD 两池的扩缩比例失配会让一边排队、一边空闲。弹性需要预测、预热/热池、滞后缩容与两池联合控制，不能只看当前 CPU/GPU 利用率。

4. **误区：迁移是免费的，只发生在实例之间。** 迁移要搬运 KV 与请求状态并暂停请求：8K 上下文的 70B GQA KV 为 2.5 GiB，单 50 GB/s 端口约 50 ms 纯传输，32K 为 10 GiB 约 215 ms；频繁迁移长上下文 decode 请求会显著增加尾延迟与网络负载。迁移还要保证 token 流不重不漏、随机采样状态与停止条件一致、TP/模型版本/块表兼容；失败重试需幂等或从确认位置续传。应先证明收益（尾延迟/优先级/SLO）大于代价再迁移。

5. **误区：请求失败直接重试总是安全的。** 生成请求有副作用：流式输出可能已向客户端发送部分 token，重试会产生重复 token、重复计费或破坏工具调用状态。路由器重试需要请求 ID 去重、幂等层或明确“从某 token 起续传”的协议；熔断器要在实例健康检查失败时及时摘除并避免级联失败（vLLM Router 提供重试与熔断，但语义仍取决于应用层）。

6. **误区：路由只需看 GPU 利用率。** GPU 利用率高不等于排队严重（可能是长 prefill 正在占卡），低也不等于能接（可能显存被 KV 占满、等待加载或处于排空）；有效状态还包括等待 token 数、KV 余量、前缀命中、PD 角色、健康与版本。只看利用率的均衡容易把请求发到“看似空闲但马上爆显存”的实例。

7. **误区：多实例路由可以忽略实例内部的并行布局。** 一个“实例”可能是 TP=8、DP=8、DPA+EP 或 PD 池中的一个角色；不同布局的容量、KV 分片、可迁移性与请求跨实例语义完全不同（如 DPA 下注意力按数据并行，每个副本有独立 KV；TP 下 KV 分片到各 rank）。路由器若不知道拓扑，可能把请求发给无法接收该 KV 布局的 decode 实例，或误判容量。

## 2024 年后的前沿与开放问题

- **状态感知的独立路由器**：vLLM Router（[vLLM Router 博客](source:vllm-router-blog)，官方博客，2025）与 SGLang `sgl-router`（[SGLang Router 文档](source:sglang-router-doc)，官方文档，2025）把 KV 亲和、PD 编排、K8s 服务发现、重试/熔断/指标做成独立组件；SGLang v0.4（[SGLang v0.4](source:sglang-v04-blog)，官方博客，2024）更早用缓存感知 LB 报告 1.9× 吞吐与 3.8× 命中率。趋势是路由器从四层负载均衡演化为“带 KV 状态与池拓扑的调度器”，并与模型网关融合。
- **跨实例迁移与动态调度**：Llumnix（[Llumnix](source:llumnix-2024)，同行评议，OSDI 2024）把请求/KV 的在线迁移用于负载均衡、优先级隔离与碎片治理，报告显著的尾延迟改善与成本节省；ServerlessLLM（[ServerlessLLM](source:serverlessllm)，同行评议，OSDI 2024）把多级 checkpoint 加载、在线迁移与按启动时间调度结合起来降低无服务器冷启动。这些工作把“路由”从一次性放置扩展为运行时的持续重调度。
- **多模型复用与放置**：MuxServe（[MuxServe](source:muxserve-2024)，预印本，2024）按模型热度在空间（模型并行）与时间（prefill/decode 灵活共置）上复用 GPU，报告 1.8× 吞吐或 99% SLO 下 2.9× 请求；它提示路由/调度需要与模型放置联合优化，而不能只路由到预定义的静态实例。模型级的统计复用细节见 [多模型复用与统计复用](unit:sys.inf.serving.multiplex)。
- **PD/DP/EP 联合路由**：在 PD 分离 + Wide-EP 的生产部署中，路由要同时处理 prefill/decode 角色、EP 专家分布与 KV 传输位置（如 vLLM 的大规模服务博客与 SGLang 的 PD 文档）；[DistServe](source:distserve)（同行评议，OSDI 2024）奠定了 goodput 与池级放置的目标，但运行时如何在多池、多模型、多租户之间做细粒度 SLO 路由，仍是公开系统竞争的焦点。

开放问题：如何在毫秒级决策中同时纳入前缀命中、队列、SLO、迁移代价与 PD/EP 拓扑，而不引入不可接受的同步与振荡？热点前缀的复制/共享缓存如何与租户隔离、权限域（避免跨租户提示泄露）及模型版本失效协调？在长上下文与多轮 Agent 负载下，会话粘性、KV 迁移与缓存一致性如何统一建模？无服务器场景下，冷启动预测、预热带宽与 GPU 成本如何按 SLO 优化？多租户公平与优先级是否需要独立的配额/准入层，而不是混在路由分数里？现有公开基准多来自特定集群与模型，缺少跨硬件、跨负载的可复现比较。

## 自测与面试追问

以下 5 题由概念到设计递进，用于自测，不是企业真题。

**1. 概念：为什么 LLM 路由不能只用轮询或随机负载均衡？** 实例有状态：前缀 KV 缓存、会话、模型版本与 PD/DP/EP 角色不同；随机/轮询会把同一前缀打散，降低命中并重复 prefill；也不感知队列、显存、SLO 与实例是否已就绪。对长上下文与多轮，缓存命中可能决定数倍有效容量。需要状态感知的缓存/负载/SLO 路由。

**2. 计算：8 实例、每实例 2 req/s、总 16 req/s、热点前缀占 70%（11.2 req/s），要多少副本才能不超容量？$K=1$ 与 $K=4$ 的有效命中率约多少？** $K_{\min}=\lceil11.2/2\rceil=6$（实际留余量取 8）；$h_{\mathrm{eff}}\approx\min(1,KC/(f\lambda))$：$K=1$ 时 $2/11.2\approx17.9\%$；$K=4$ 时 $8/11.2\approx71.4\%$；$K=6$ 100% 但满载；$K=8$ 每副本 1.4 req/s、留约 30% 余量。复制 2048 token 前缀每副本约 0.625 GiB。

**3. 计算：2048 token 前缀在 70B、TP=4、有效算力 400 TFLOP/s 下的 prefill 时间？若缓存 owner 多等 0.1 s，是否值得转到无缓存实例？** $t=2\times70\times10^9\times2048/(4\times400\times10^{12})=0.179$ s。若多等 0.1 s < 0.179 s，留在 owner 更划算（省去重算）；若多等 >0.179 s，才可能值得放弃亲和。还要考虑 SLO 尾部与移动率不要形成正反馈。

**4. 计算：70B BF16 权重 140 GB，分别从单 NVMe（7 GB/s）、8 盘并行（56 GB/s）、主机 DRAM 加载到 8 卡（每卡 17.5 GB、50 GB/s/卡）需要多久？这对扩容意味着什么？** 20 s、2.5 s、约 0.35 s，再加引擎启动、JIT/内核与 CUDA Graph 捕获；突发时若靠临时扩容且 $T_{\mathrm{ready}}=20$ s，40 req/s 下约 800 个请求受影响。需要预热/热池、提前按 $T_{\mathrm{ready}}$ 扩容，或利用多级存储与按本地性调度（ServerlessLLM 类）压低加载时间。

**5. 设计：一个多轮对话服务 P99 TTFT 高、GPU 利用率不低，但同一会话的 prefill 重复很多。你会怎么改路由与弹性？** 先看会话/前缀命中与实例分布：若随机路由打散会话，改为会话粘性（consistent hashing）或 cache-aware + 负载回退；若热点会话/系统提示集中到少数实例，复制前缀到 $K$ 个实例或用共享 KV 池/分层缓存，并核对 HBM 预算；检查 PD 池容量与传输是否成为瓶颈；为热点设置准入/队列与 SLO 优先级，避免盲目扩容（扩容有 $T_{\mathrm{ready}}$ 且会摊薄缓存）；若需要跨实例均衡，评估迁移代价（8K 上下文约 2.5 GiB、50 ms 级）与收益；最后用命中率、有效容量 $C_{\mathrm{eff}}$、P99/P99.9 与 goodput 验证，而非只看利用率。

## 参考资料

- [vLLM Router 博客](source:vllm-router-blog)：官方博客（2025）；状态感知 LB、consistent hashing/PoT、PD 编排、K8s 发现、重试/熔断与基准（特定配置）。
- [SGLang Router 文档](source:sglang-router-doc)：官方文档（2025）；`cache_aware`、`power_of_two`、`balanced` 亲和、DP/DPA 与路由基准。
- [SGLang v0.4](source:sglang-v04-blog)：官方博客（2024）；缓存感知负载均衡与 DP Attention。
- [Llumnix](source:llumnix-2024)：同行评议（OSDI 2024）；跨实例动态调度、请求/KV live migration、优先级与碎片治理。
- [ServerlessLLM](source:serverlessllm)：同行评议（OSDI 2024）；多级 checkpoint 加载、在线迁移与按启动时间调度。
- [MuxServe](source:muxserve-2024)：预印本（2024）；多模型时空复用、热度共置与 prefill/decode 灵活共置。
- [DistServe](source:distserve)：同行评议（OSDI 2024）；goodput 目标下的 PD 放置与并行。
- [H200 产品页](source:h200-page)：官方文档（2026）；容量/带宽算例口径。
- [InfiniBand 产品页](source:infiniband-page)、[NVLink 产品页](source:nvlink-page)：官方文档（2025）；传输带宽口径。

## 覆盖检查与边界

本单元覆盖了知识数据中的四条要点：① 路由可基于前缀缓存亲和、队列长度、GPU 利用率与 SLO，vLLM Router/SGLang router 支持 PD 感知与缓存感知负载均衡，Llumnix 支持迁移/抢占（路由策略表、SGLang/vLLM Router 机制、Llumnix 迁移与抢占）；② 副本扩缩需考虑模型加载时间与冷启动，prewarm 降低尾延迟（$T_{\mathrm{ready}}$ 公式、70B 加载算例、ServerlessLLM 多级加载与预热）；③ 跨实例迁移请求或 KV 需处理状态一致性与失败重试（迁移代价算例、token 流一致性、幂等/续传、熔断与摘除）；④ 路由与副本数需结合容量模型调优，避免热点与资源碎片（$C_{\mathrm{eff}}$、$K_{\min}$、热点复制、扩容摊薄缓存、MuxServe 放置）。边界：PD 两池的容量配比与 goodput 归 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 传输协议、缓存池与一致性归 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)；多模型在 GPU 上的统计复用（AlpaServe 类）归 [多模型复用与统计复用](unit:sys.inf.serving.multiplex)；冷启动的存储/恢复机制细节归 [冷启动、模型加载与弹性](unit:sys.inf.reliability.coldstart)；排队论与 TTFT/TPOT 统计口径归 [服务指标、调度与容量](topic:sys.inf.serving)；TP/PP/EP 与 DPA 的内部并行机制归 [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp) 与 [MoE 推理与专家并行](topic:sys.inf.moe)。本单元不展开引擎内部调度器与具体 K8s 部署清单。
