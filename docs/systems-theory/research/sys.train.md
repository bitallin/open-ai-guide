# sys.train 调研笔记

> 范围：`src/data/knowledge/domains/systems.json` 的 `sys.train` · 调研日期：2026-12-25
>
> **落地后记**：调研时点为 8 个主题、33 个知识单元；知识树重构后最终为 10 个主题、46 个单元（新增 `sys.train.moe`、`sys.train.longctx` 两主题与 communication/parallel/cluster/rl-infra/efficiency/data/frameworks 下的新增单元）。下文快照数字保留为调研起点。
>
> 说明：本笔记中的 arXiv 编号、标题和时间均来自实际检索/核验返回；受 arXiv API 并发限流影响，部分条目用 arXiv HTML 搜索页与 abs 页元数据核验，已在「验证」列注明；未完成独立核验的数字或表述标为「待核验」。

## 调研方法与日期

- 调研日期：2026-12-25。
- 数据审查：读取 `src/data/knowledge/domains/systems.json` 的 `sys.train` 全部主题、单元、summary、keypoints、requires/related 与 sources；用 Python 汇总绑定的 44 个来源，并与 `src/data/knowledge/sources.json`（1029 条）比对，找出已有但未绑定的训练系统来源；检查 `storylines.json` 的 `story.sys.train`、`paths.json` 中 `ai-infra`/`pretraining`/`rl`/`data` 等路径对 `sys.train.*` 的引用；参考 `output/authoring/systems-sixdim-draft.json` 已有的 `sys.train*` outcomes/frontier 草稿。
- 联网检索：先用 `python3 scripts/arxiv.py search "<query>" --max 15 --sort date` 做日期排序检索；随后 arXiv API 返回 HTTP 429（多 Agent 并发限流），`scripts/arxiv.py ids` 第二批失败；改用 arXiv HTML 搜索页（`https://arxiv.org/search/`，`curl -sL --compressed`）与 `https://arxiv.org/abs/<id>` 的 `citation_title` / `citation_date` 元数据做补充核验。已成功用 `scripts/arxiv.py ids` 一次性核对 31 个编号（见文末记录）；其余条目标注 HTML/abs/仓库元数据验证方式。
- 官方资料：用 `curl -sSL` 核对 PyTorch FSDP2 教程、TorchTitan、DeepEP、EPLB、DualPipe、NVSHMEM、CS336、MLSys 教材、Deep Learning Systems 等页面标题与可达性（HTTP 200）；NVIDIA SHARP、Megatron-Core 独立文档与部分会议页 URL 未完成核验，正文明确写「待核验」。
- 口径原则：不补写未读原文的数值；涉及具体 MFU、故障次数、token 数、参数量的表述均要求回到来源原文核对。2024–2026 预印本与同行评议/技术报告分开标注；不把厂商技术报告中的最佳结果当作普适规律。

## 现有覆盖评估

现有 `sys.train` 的结构是「并行—显存—通信—框架—集群—RL—效率—数据」八主题、33 个单元，覆盖了训练系统的主干生命周期：并行五维（DP/TP/PP/SP-CP/EP）、显存四件套（混合精度/重计算/offload/碎片）、集合通信与重叠、四类框架（Megatron/DeepSpeed/FSDP/JAX）、集群调度/故障/检查点/弹性、RL rollout/权重同步/编排/异步、MFU/吞吐/优化/容量规划、数据管线/配比/packing/加载。先修关系大体合理（`parallel` → `memory`/`communication`/`frameworks` → `cluster`/`efficiency`；`data` 为独立支线），方向内聚性较好。

### 分主题评估

| 主题 | 覆盖良好 | 主要缺口 / 问题（证据） |
| --- | --- | --- |
| `sys.train.parallel` | 五个单元把 DP/FSDP、TP、PP、SP/CP、EP 的切分对象与通信原语讲清；`dp` 的 AllReduce/AllGather/ReduceScatter 叙述准确；`pp` 给出 GPipe 气泡公式与 1F1B/PipeDream 差异；`sp-cp` 点到 Ring Attention 与 Ulysses；`ep` 说明 all-to-all 与容量因子。 | 1) 缺 **4D 并行组合与自动并行**（Alpa/GSPMD/TorchTitan/DTensor 均未进入单元；只在 `frameworks` 的 summary 提了 JAX）。2) `ep` 仅引 GShard/DeepSpeed-MoE（2020–2022），落后于细粒度 MoE、无辅助损失均衡、EPLB、冗余专家、DeepEP。3) `sp-cp` 仍停留在 Ring/Ulysses 简介，缺因果掩码负载均衡、CP 度选择、CP+TP/PP 组合与百万 token 训练。4) `pp` 缺 interleaved 1F1B、zero-bubble、DualPipe。5) `dp` 未区分 FSDP1/FSDP2、HSDP、DTensor，也未说明通信量假设。 |
| `sys.train.memory` | 显存构成—混合精度—重计算—offload—分配器的链条完整；引用了 ZeRO 系列、选择性重计算与 CUDA 文档，`offload` 对 PCIe/CPU 约束有提示。 | 1) `mixed` 把 BF16/FP16/FP8 与优化器状态深度压缩在一个单元，缺 FP8 per-block scaling、延迟缩放、高精度累加与 FP4 训练，无法支撑 2025–2026 低精度系统。2) `activation` 的「全量 checkpoint 将激活从 O(L) 降到 O(√L)」混淆了逐层检查点与 √L 分段检查点。3) 缺「重计算 × 流水线 × CP」组合内存模型、MoE 激活与路由缓冲。4) `fragment` 缺 expandable segments、显存保留/碎片量化与通信缓冲核算。 |
| `sys.train.communication` | 四原语、Ring 算法、梯度分桶重叠、拓扑感知与 ZeRO++ 压缩均有覆盖；把通信与并行维、集群联系起来。 | 1) 缺 **NCCL 传输层与网内计算**：NVLS/SHARP/NVSHMEM、multi-rail/rail-optimized、NCCL_ALGO/PROTO/TOPO 调优，只把 NVLS 当作「传输」。2) 缺 **All-to-All / DeepEP** 的通信模式、延迟与带宽分析。3) `compression` 把 BF16 减半当作通用收益（混合精度下本就是默认），且 ZeRO++ 的 qwZ/hpZ/qgZ 机制描述不完整。4) 缺 2026 年的 4-bit TP 通信与激活压缩。 |
| `sys.train.frameworks` | Megatron/DeepSpeed/FSDP/JAX 四条路线与抽象差异抓得准；对配置到并行/显存/通信的映射有说明。 | 1) 缺 **Megatron-Core 4D 配置**、**TorchTitan**、**FSDP2/DTensor**（`fsdp` 单元仍是 FSDP1 语义）。2) `deepspeed` 未引 Ulysses/MoE/ZeRO++/DeepSpeed-Chat；`jax` 未提 MaxText/Pathways 工程形态。3) 缺「手工 4D vs 编译式自动分片」的对比单元。4) 部署与框架文案中「万卡训练代表框架」有过强表述。 |
| `sys.train.cluster` | 调度—故障—检查点—弹性四单元覆盖了集群工程的主要环节，DCP 与 TorchElastic 也有来源。 | 1) 缺 **checkpointless/快速恢复/容错架构**、故障注入与健康检查、SDC/ECC/XID/NVLink/IB 故障分类；仅泛泛说「Llama 3 报告硬件故障频繁」。2) 缺 OPT-175B/BLOOM 等公开故障日志与 ByteRobust/PRISM 等 2025–2026 工作。3) `checkpoint` 缺异步检查点实现差异、增量/去重、checkpointless；`elastic` 对 2025–2026 弹性/容错进展判断偏保守。4) 缺「goodput/有效训练时间」与故障率的定量模型（现只在 efficiency.roofline 一句带过）。 |
| `sys.train.rl-infra` | rollout/权重同步/编排/异步四单元抓住了 RL 训练系统的核心张力（生成与训练资源画像、布局重排、policy lag），并绑定 verl/OpenRLHF。 | 1) 缺 **AReaL、ReaL、PipelineRL、SkyRL-Agent、Agent Lightning** 等 2024–2026 系统。2) 缺 **Agentic RL 训练系统**（多轮/工具/沙箱/部分 rollout/轨迹拼接）。3) 缺 **训练-推理不一致**（logprob、模板、MoE routing、精度）与 off-policy 校正；`async` 只停留在 importance sampling 概念。4) `orchestration` 把 DPO 与 PPO/GRPO 并列为 RLHF 训练，边界不清。 |
| `sys.train.efficiency` | MFU 公式、时间到收敛、成本与容量规划、优化清单可操作；把效率与数据/故障联系起来。 | 1) `mfu` 的「Megatron/MegaScale 报告中 MFU 约 30%–50%」缺口径与原文核对（待核验）；未区分 MFU/HFU、稠密/MoE、精度峰值。2) 缺 **goodput** 独立分析：故障、恢复、排队、检查点停顿对有效吞吐的影响。3) `roofline` 的 6ND 估算未说明注意力长序列项、MoE 激活参数与网络 bisection。4) 缺低精度/FP8 对效率口径的影响。 |
| `sys.train.data` | 清洗/去重/过滤/配比/tokenize/packing/分片/流式加载的全链路齐全；Dolma、DoReMi、FFCV、Streaming 均有来源。 | 1) 缺 **FineWeb、DCLM/DataComp-LM、Data Mixing Laws、RegMix、OLMo**（这些来源其实已在 `sources.json`，但未绑定到 `sys.train.data`）。2) `pipeline`/`mixture` 与 `core.pretrain.quality`/`mixture` 内容重叠，系统侧应更聚焦「管线实现、吞吐、成本、确定性、可追溯」，而不是数据科学结论。3) `packing` 缺 packing 算法与 attention mask 成本、长上下文 CP 下的 packing；`loading` 缺确定性全局采样器与 tokenized shard。待补：万卡规模下数据供给瓶颈的定量分析。 |

### 覆盖结构判断

1. **主干覆盖良好**：8 个主题覆盖了训练系统的「并行—显存—通信—框架—集群—RL—效率—数据」八条主线，单元 summary 与 keypoints 大多数可直接作为教材提纲；`parallel`、`data` 状态为 `practice`，其余 6 个主题为 `pending`（说明正文尚未建设）。
2. **主要短板是 2024–2026 的系统进展与「系统侧」深度**：现有绑定来源以 2018–2023 奠基工作为主，2024+ 仅 `llama3-2024`、`megascale`、`deepseek-v3-2024`、`verl-2024`、`openrlhf`、`dolma-2024` 等少数；大量已存在于 `sources.json` 的训练相关来源没有绑定（见下）。
3. **明显的边界重叠**：`memory` 与 `parallel.dp`/`frameworks.deepspeed`/`frameworks.fsdp` 在 ZeRO/FSDP 上重叠；`communication` 与 `sys.hw.accelerators` 在拓扑/NVLink 上重叠；`efficiency` 与 `core.pretrain.scaling` 在时间到收敛上重叠；`data` 与 `core.pretrain.{sources,quality,dedup,mixture,batch}` 重叠；`rl-infra` 与 `core.rl.*`、`sys.inf.engine` 重叠。建议统一口径：**算法与配方在 core，系统实现与性能/可靠性在 sys.train**。
4. **已有但未绑定的来源证据**：`sources.json` 中已存在 `dclm-2024`、`fineweb-2024`、`mixing-laws-2024`、`regmix-2024`、`packing-2021`、`fp8-formats`、`precision-scaling-2024`、`spike-2023`、`deepseek-moe-2024`、`deepseek-v2`、`deepseek-r1-2025`、`dapo-2025`、`kimi-k15-2025`、`qwen3-2025`、`moe-scaling-2024`、`upcycling-2025`、`olmo-2024`、`olmo2-2024`、`pytorch-amp` 等，均未出现在 `sys.train` 的 topic/unit sources 中。只做「绑定补齐」即可显著改善 2024+ 覆盖，成本最低。
5. **结论**：不是「主题缺失严重」，而是「主干有、2024–2026 新系统形态与新证据缺失、若干单元过时或表述不精确、来源绑定滞后」。应优先补 **MoE 系统、低精度训练、长上下文训练、训练可观测性** 四个主题（或至少对应单元），并在既有主题内补 5 个单元；不建议为「超大规模集群可靠性」单开主题（在 `cluster` 下扩展更合适）。

## 缺口与新增建议

### 候选主题评估（先给结论）

| 候选 | 结论 | 理由与边界 |
| --- | --- | --- |
| MoE 训练系统 | **强烈建议独立主题**（P0） | 现有 `parallel.ep` 只有 1 个单元、来源止于 2022；MoE 训练已形成独立的通信（all-to-all/DeepEP）、负载均衡（EPLB/无辅助损失）、专家放置与吞吐核算问题。边界：架构与路由算法留在 `core.arch.moe`，本主题讲系统实现与性能/稳定性。 |
| 低精度训练系统 | **建议独立主题**（P0/P1） | 现有 `memory.mixed` 仅 4 条 keypoint，无法承载 FP8 配方、FP4 前沿、精度缩放与通信/稳定性；低精度横跨显存、计算、通信与数值稳定性，放在 `memory` 下会过载。边界：`memory.mixed` 保留「每参数字节数/主权重」概览并指向本主题。 |
| 长上下文训练系统 | **建议独立主题**（P1），但须与 `parallel.sp-cp` 分工 | SP/CP 是并行维，长上下文训练还有 CP 算法实现、负载均衡因果掩码、长序列数据/课程、显存与吞吐、Mid-training 长上下文阶段。现有只有 1 个 4 条 keypoint 的单元，明显不足。边界：`parallel.sp-cp` 讲「是什么/通信原语」，`longctx` 讲「端到端怎么训、成本与限制」；若严格保持主题数，可先扩 `sp-cp` 并加 2 个单元。 |
| 训练可观测性/稳定性 | **建议独立主题**（P1，3 单元） | 目前完全缺位：`efficiency` 管指标但不管遥测/剖析，`cluster.fault` 管故障但不管训练信号与回滚；2025–2026 出现 Chopper、loss spike 治理、训练遥测等系统工作。边界：`sys.hw.measure` 讲硬件基准/性能模型，`core.pretrain.optim` 讲优化器稳定性理论，本主题讲生产训练的 telemetry、profiling、检测与恢复。 |
| 超大规模集群可靠性 | **不建议独立主题**；在 `cluster` 下加 1 个 `resilience` 单元并改写 `fault`/`checkpoint` | `cluster` 已有 scheduling/fault/checkpoint/elastic 四单元，单开主题会与它们大面积重复；真正缺的是 checkpointless、快速重启、故障注入/健康检查、SDC/ECC/XID/IB 故障分类、goodput 建模。放在 `cluster` 下更合理。 |

补充评估：**4D 并行与自动并行**不建议单开主题；在 `sys.train.frameworks` 增加 `torchtitan` 单元，并在 `parallel` 各单元中补 4D 组合/自动分片对比即可。**数据管线**不需要新主题，补齐绑定与单元重写即可。

### A. 新主题：`sys.train.moe` 混合专家（MoE）训练系统

- **id**：`sys.train.moe`
- **title**：混合专家（MoE）训练系统
- **summary**：MoE 把每个 token 路由到少量专家，以稀疏激活扩展总参数量，但把训练系统变成「路由 + 全对全通信 + 负载均衡 + 专家放置 + 稀疏 GEMM」的协同问题；EP、容量因子、冗余专家、节点受限路由与 DeepEP/EPLB 等决定吞吐与稳定性。
- **keypoints**：
  1. EP 将专家分片到不同 rank，token 经 dispatch/combine 两类 all-to-all 在专家与 token 所在 rank 间搬运，通信量由路由分布与容量因子决定。
  2. 负载不均会触发 token 丢弃、padding 浪费或长尾等待；可行手段包括辅助负载均衡损失、无辅助损失偏置更新、EPLB 重排与冗余专家。
  3. 专家放置需匹配节点内 NVLink 域与机间 IB 带宽；节点受限路由、层级 all-to-all 与通信-计算重叠（DeepEP、DualPipe）是核心优化。
  4. 稀疏 GEMM、token 置换、分组 GEMM 与路由重放（routing replay）影响内核效率、显存与可复现性。
  5. MoE 的 FLOPs/MFU 必须按激活参数量与路由 token 数计算，总参数量口径不能直接套用稠密模型；FP8 EP 还会放大数值与通信问题。
- **绑定来源 id**：`deepseek-v3-2024`、`deepseek-moe-2024`、`deepseek-v2`、`gshard`、`switch-transformers`（新增）、`deepspeed-moe`、`deepep-repo`（新）、`eplb-repo`（新）、`dualpipe-repo`（新）、`moe-scaling-2024`、`upcycling-2025`、`expert-coupling-2026`（新）、`olmo-core-moe-2026`（新）。
- **理由**：DeepSeek-V3/R1 与 Qwen3 等把细粒度 MoE + EP + FP8 推到工业规模，现有 `parallel.ep` 只有 4 条 2020–2022 年的 keypoint，无法解释 DeepEP/EPLB、无辅助损失均衡、专家冗余与 all-to-all 重叠；MoE 是 2024–2026 训练系统最重要的新形态之一。
- **requires**：`sys.train.parallel`、`sys.train.communication`；**related**：`core.arch.moe`、`sys.train.memory`、`sys.train.frameworks`、`sys.train.efficiency`。
- **归属说明**：架构/路由/负载均衡损失公式归 `core.arch.moe`；本主题只讲系统实现（EP 通信、负载均衡器、专家放置、内核、吞吐与稳定性），不重复推导路由算法。

单元建议（4 个）：

| 单元 id | title | summary（1 段） | keypoints（4 条） | sources |
| --- | --- | --- | --- | --- |
| `sys.train.moe.ep-comm` | 专家并行与 All-to-All 通信 | 讲清 token dispatch/combine、all-to-all 通信量、节点受限路由、DeepEP 的低延迟/高吞吐模式与通信-计算重叠。 | ① dispatch/combine 两次 all-to-all 的流量与延迟模型；② 节点内 NVLink 与机间 IB 的两级路由；③ DeepEP 的 buffer、dispatch/combine 与重叠方式；④ 容量因子与丢 token/padding 对通信的影响；⑤ 用 Nsight/NCCL 指标定位 all-to-all 拥塞。 | `deepseek-v3-2024`、`deepep-repo`、`gshard`、`deepspeed-moe`、`expert-coupling-2026` |
| `sys.train.moe.balance` | 负载均衡、EPLB 与专家放置 | 说明路由偏斜如何造成专家过载；对比辅助损失、无辅助损失偏置、容量因子、冗余专家与 EPLB 重排，并讨论专家放置与拓扑。 | ① 专家负载指标与容量因子/丢 token；② 辅助损失 vs DeepSeek-V3 无辅助损失偏置更新；③ 冗余专家与 EPLB 分层重排；④ 专家放置匹配 NVLink 域与机架；⑤ 负载均衡与通信/吞吐的联合评估。 | `deepseek-v3-2024`、`eplb-repo`、`deepseek-moe-2024`、`switch-transformers`、`gshard` |
| `sys.train.moe.kernels` | MoE 内核、token 置换与路由重放 | 讲 grouped GEMM、token permutation/unpermutation、融合 dispatch/combine、路由重放与显存开销；与 `sys.hw.kernels` 分工。 | ① token 排序/置换与分组 GEMM 的数据布局；② 融合 dispatch/combine 与共享专家/细粒度专家；③ 路由重放对可复现与训练-推理一致性的作用；④ 激活、路由表与通信 buffer 的显存峰值；⑤ 用微基准定位 index/permute 开销。 | `deepep-repo`、`deepseek-v3-2024`、`deepseek-moe-2024`、`olmo-core-moe-2026` |
| `sys.train.moe.training` | MoE 训练配方、FP8 与吞吐 | 从系统工程角度讲细粒度/共享专家、EP+TP+DP 组合、FP8 EP、容量因子、MFU 口径与大规模训练报告；不重复架构选型。 | ① EP/TP/DP/PP 的 4D 组合与显存；② FP8 专家 GEMM 与通信的缩放/累加；③ 激活参数 FLOPs 与 MoE MFU/HFU；④ 负载不均、路由抖动与 loss 稳定性；⑤ upcycling/持续预训练中的系统约束。 | `deepseek-v3-2024`、`deepseek-moe-2024`、`moe-scaling-2024`、`upcycling-2025`、`qwen3-2025` |

### B. 新主题：`sys.train.lowprec` 低精度训练系统

- **id**：`sys.train.lowprec`
- **title**：低精度训练系统
- **summary**：以 BF16/FP16 为基线，FP8 与 FP4 通过更低字节数提升 Tensor Core 吞吐、降低显存与通信，但引入缩放、累加、舍入与稳定性问题；系统需要把数值格式、缩放策略、主权重/优化器状态、低精度通信与回退验证组织成可用的训练配方。
- **keypoints**：
  1. 训练精度不是单一 dtype：权重、梯度、优化器状态、主权重、累加器与通信可各自选精度，必须做字节与误差预算。
  2. FP8 依赖 per-tensor/per-block scaling、延迟缩放/amax history、高精度累加与合适格式（E4M3/E5M2），DeepSeek-V3 展示了大规模可行性但非普适保证。
  3. FP4（NVFP4/MXFP4 等）把量化粒度、块缩放与训练算法耦合，2025–2026 仍处于前沿验证阶段，需关注罕见事实/长尾能力退化。
  4. 低精度通信（FP8/4-bit all-reduce、TP 通信、激活压缩）只有在带宽受限时才有净收益，且需误差补偿。
  5. 低精度训练必须配套 loss/梯度监控、精度缩放律评估与回退到 BF16 的切换策略。
- **绑定来源 id**：`deepseek-v3-2024`、`fp8-formats`、`fp8-lm-2023`（新）、`precision-scaling-2024`、`flashattention-3`、`echo-4bit-tp-2026`（新）、`fp4-memory-traffic-2026`（新）、`fp4-rare-facts-2026`（新）、`fp4-rl-moe-2026`（新，可选）、`energycal-2026`（新）。
- **理由**：`memory.mixed` 只覆盖「BF16 主权重 + FP32 状态 + FP8 需缩放」三句话，无法支撑低精度训练的教学与工程；FP8 已是 H100/H200 时代默认选项，FP4 是 2025–2026 前沿；低精度同时改变显存、计算、通信与稳定性，单列主题更清晰。
- **requires**：`sys.train.memory`、`sys.hw.kernels`；**related**：`core.pretrain.optim`、`sys.train.efficiency`、`sys.train.communication`、`sys.train.moe`。
- **归属说明**：数值格式定义、缩放算法、混合精度优化器状态与训练稳定性在本主题；硬件 Tensor Core/FP8/FP4 指令细节在 `sys.hw.kernels`/`sys.hw.gpu`，优化器理论在 `core.pretrain.optim`。

单元建议（4 个）：

| 单元 id | title | summary（1 段） | keypoints（4 条） | sources |
| --- | --- | --- | --- | --- |
| `sys.train.lowprec.formats` | 数值格式、缩放与字节预算 | 对比 FP16/BF16/TF32/FP8（E4M3/E5M2）/FP4 与 MX/NV 块格式，计算权重/梯度/优化器/激活的字节与误差预算。 | ① 格式位宽、指数/尾数范围与动态范围；② per-tensor/per-block/延迟缩放；③ 主权重与高精度累加的必要性；④ 16 字节/参数等显存基线如何随精度变化；⑤ 舍入/下溢/溢出与随机舍入。 | `fp8-formats`、`precision-scaling-2024`、`deepseek-v3-2024`、`pytorch-amp` |
| `sys.train.lowprec.fp8` | FP8 训练配方与工程实现 | 讲 DeepSeek-V3/FP8-LM 的 FP8 训练配方、Tensor Engine 集成、FP8 GEMM/通信与失败模式。 | ① per-block scaling 与 amax 历史；② E4M3 前向/E5M2 反向等格式选择（按来源）；③ 高精度累加与主权重；④ FP8 all-to-all/TP 通信的收益与误差；⑤ 实测 loss 曲线与崩溃排查。 | `deepseek-v3-2024`、`fp8-formats`、`fp8-lm-2023`、`flashattention-3` |
| `sys.train.lowprec.fp4` | FP4 训练与前沿验证 | 讲 NVFP4/MXFP4 等 4-bit 训练的块缩放、量化感知训练、显存流量与质量证据；明确仍是前沿。 | ① FP4 块缩放与 microscaling；② 训练/推理量化差异与 QAT；③ 显存流量与吞吐收益来源；④ 罕见事实/长尾能力退化证据；⑤ 当前可复现性与适用边界。 | `fp4-memory-traffic-2026`、`fp4-rare-facts-2026`、`precision-scaling-2024`、`fp4-rl-moe-2026` |
| `sys.train.lowprec.stability` | 低精度稳定性与评估 | 用 precision scaling laws、loss spike 与回退策略评估低精度训练是否值得；讲监控与切换。 | ① 精度缩放的幂律与有效参数假说；② 梯度下溢、loss spike 与裁剪/缩放；③ loss 之外的评估（长尾、罕见事实、生成质量）；④ BF16/FP8/FP4 回退与混合精度策略；⑤ 复现实验与统计口径。 | `precision-scaling-2024`、`fp4-rare-facts-2026`、`energycal-2026`、`spike-2023` |

### C. 新主题：`sys.train.longctx` 长上下文训练系统

- **id**：`sys.train.longctx`
- **title**：长上下文训练系统
- **summary**：长上下文训练把序列维推到数十万到百万 token，注意力计算/激活随长度增长，必须组合 CP/TP/PP、分块注意力、重计算、长序列数据与课程；系统目标是在可控通信与显存下训练并评估长上下文能力。
- **keypoints**：
  1. 长上下文并行不是单一 CP：Ring、all-gather KV、Ulysses、混合 CP+TP 与 CP+PP 在通信量、显存、因果掩码处理上取舍不同。
  2. 因果掩码负载不均与注意力 O(L²) 计算是核心系统难题；load-balanced causal masking、分块与 ZigZag 等调度会影响 MFU。
  3. 激活显存随层数/序列/微批增长，需要全量/选择性重计算、FlashAttention 分块、offload 与 CP 协同。
  4. 长上下文数据供给需要长序列 packing、文档边界、长度课程与 mid-training 阶段，且要避免短序列能力回退。
  5. 长上下文训练成本要用「有效 token × 长度 × 通信/重算」统一核算，不能只看 tokens/s。
- **绑定来源 id**：`ring-attention`、`deepspeed-ulysses`、`selective-activation-recompute`、`context-parallel-2024`（新）、`composable-cp-2026`（新）、`autosp-2026`（新）、`lightning-cp-2026`（新）、`nsp-2026`（新）、`basp-2026`（新）、`llama3-2024`、`packing-2021`。
- **理由**：Llama 3、GPT-4 类模型把长上下文作为独立训练阶段；2024–2026 出现 Context Parallelism、AutoSP、Composable CP、Lightning CP、NSP/BASP 等系统工作，现有 `parallel.sp-cp` 只有 4 条 keypoint，无法覆盖长上下文端到端训练。
- **requires**：`sys.train.parallel`、`sys.train.memory`、`sys.train.communication`；**related**：`core.arch.position`、`core.arch.efficient`、`core.pretrain.midtrain`、`sys.train.data`。
- **归属说明**：RoPE/位置外推/注意力算法在 `core.arch.*`；长上下文 mid-training 的数据/配方在 `core.pretrain.midtrain`；本主题讲系统并行、显存、数据加载与吞吐实现。避免与 `parallel.sp-cp` 重复：后者保留概念与通信原语，本主题聚焦端到端系统与 2024–2026 进展。

单元建议（4 个）：

| 单元 id | title | summary（1 段） | keypoints（4 条） | sources |
| --- | --- | --- | --- | --- |
| `sys.train.longctx.cp` | 上下文并行实现与选择 | 讲 Ring Attention、all-gather KV、Ulysses、混合 CP+TP/PP 及 load-balanced causal masking 的实现与取舍。 | ① Ring vs all-gather KV 的通信/显存；② 因果掩码的负载均衡（分块/ZigZag）；③ CP 度与拓扑/NVLink 域选择；④ CP 与 GQA/TP/PP 的组合；⑤ 百万 token 训练的 CP 报告。 | `ring-attention`、`deepspeed-ulysses`、`context-parallel-2024`、`composable-cp-2026`、`lightning-cp-2026` |
| `sys.train.longctx.memory` | 长序列激活、重计算与显存 | 估算长序列激活/注意力中间量，比较重计算、分块注意力、offload 与 CP 对峰值显存的影响。 | ① 注意力 O(L²) 激活与 FlashAttention 分块；② 全量/选择性重计算与 √L 检查点；③ CP 后每卡 KV/激活分片；④ CP+PP 微批与气泡；⑤ 用显存公式做容量规划。 | `selective-activation-recompute`、`ring-attention`、`deepspeed-ulysses`、`llama3-2024` |
| `sys.train.longctx.curriculum` | 长上下文数据、packing 与课程 | 讲长序列数据构建、packing/文档边界、长度课程与长上下文 mid-training 的数据系统实现。 | ① 长序列 packing 与 attention mask；② 文档边界/位置重置与隔离；③ 长度课程/退火与短序列回退；④ 长上下文数据配比与评测集；⑤ 流式加载与断点续训。 | `packing-2021`、`llama3-2024`、`llama3-2024`、`olmo2-2024`、`nsp-2026` |
| `sys.train.longctx.throughput` | 长上下文吞吐与成本核算 | 核算长上下文训练的 FLOPs、通信、重算与 tokens/s，对比 CP/TP/PP 组合与不同长度下的成本。 | ① 注意力 FLOPs 的 L² 项与线性层占比；② CP 通信与重算对步时间的影响；③ 长上下文 MFU/goodput 口径；④ 长度-成本曲线与容量规划；⑤ 2024–2026 系统报告对比。 | `context-parallel-2024`、`autosp-2026`、`basp-2026`、`llama3-2024` |

### D. 新主题：`sys.train.obs` 训练可观测性与稳定性

- **id**：`sys.train.obs`
- **title**：训练可观测性与稳定性
- **summary**：万卡训练需要把 loss/梯度/激活、吞吐/显存、内核/通信/数据与硬件健康变成可采集、可归因、可回滚的信号；可观测性不是日志堆积，而是用最小开销把异常定位到计算、通信、数据、硬件或配置，并支撑恢复决策。
- **keypoints**：
  1. 指标体系要覆盖 loss/梯度范数/更新范数/激活与 logit 统计、学习率、tokens/s、步时间分布、显存、MFU/HFU、NCCL/GPU 计数器与数据加载延迟。
  2. 训练稳定性问题（loss spike、梯度爆炸/消失、数值下溢、数据顺序效应）需要检测、定位、检查点回滚与可复现配置，不能只看平均 loss。
  3. 性能剖析要能分解到内核、通信、气泡、重算、数据等待与慢卡；PyTorch Profiler、Nsight Systems/Compute、DCGM、NCCL 调试与日志是常用工具。
  4. 观测系统本身有开销：采样、异步上报、聚合与保留策略必须设计，避免观测拖慢训练或放大存储/网络。
  5. 可观测性与故障处置、检查点、goodput 联动：告警应触发隔离/回滚/重调度，而不是只做仪表盘。
- **绑定来源 id**：`megascale`、`llama3-2024`、`chopper-2025`（新）、`spike-2023`、`energycal-2026`（新）、`nccl-docs`、`straggler-collective-2026`（新）、`prism-2026`（新）。
- **理由**：现有树中没有训练可观测性主题；`efficiency` 只讲指标公式，`cluster.fault` 只讲故障处置，`sys.hw.measure` 讲基准与 Roofline；2024–2026 的 MegaScale/Llama 3/Chopper/ByteRobust 都把监控、剖析与异常定位作为有效算力的关键组成。
- **requires**：`sys.train.efficiency`、`sys.train.cluster`、`sys.hw.measure`；**related**：`core.pretrain.optim`、`sys.train.frameworks`、`sys.train.communication`。
- **归属说明**：不重复 `sys.hw.measure` 的基准方法与 Roofline 理论；不重复 `core.pretrain.optim` 的优化器稳定性理论；聚焦生产训练的 telemetry、profiling、检测与回滚/恢复策略。

单元建议（3 个）：

| 单元 id | title | summary（1 段） | keypoints（4 条） | sources |
| --- | --- | --- | --- | --- |
| `sys.train.obs.telemetry` | 训练遥测与指标体系 | 设计训练指标、日志与 trace 的采集/聚合/告警体系，给出每类指标的计算口径与开销。 | ① loss/梯度/激活/学习率指标；② 吞吐/显存/步时间分位数/MFU；③ 硬件与网络计数器（DCGM/IB/NCCL）；④ 采样、异步上报与存储保留；⑤ 指标与告警阈值/分层。 | `megascale`、`llama3-2024`、`chopper-2025`、`nccl-docs` |
| `sys.train.obs.stability` | 训练稳定性、异常检测与回滚 | 讲 loss spike/梯度异常/数值不稳定的系统检测与处置，检查点回滚、配置版本与复现。 | ① spike/爆炸/下溢的检测信号；② 数据顺序与 batch 组成的影响；③ 检查点回滚与状态一致性；④ 配置/代码/数据版本与复现；⑤ 稳定性与吞吐的取舍。 | `spike-2023`、`energycal-2026`、`llama3-2024`、`megascale` |
| `sys.train.obs.profiling` | 性能剖析与瓶颈归因 | 讲 PyTorch Profiler、Nsight、DCGM、NCCL 调试与时间线分析，把 MFU 损失分解到具体阶段。 | ① 单步时间分解（前向/反向/优化器/通信/数据）；② 内核级 Nsight/NCU 分析；③ NCCL/网络拥塞与慢卡定位；④ Profiler 开销与采样方法；⑤ Chopper 类多级剖析案例。 | `chopper-2025`、`megascale`、`nccl-docs`、`straggler-collective-2026` |

### E. 现有主题的新增单元（不新开主题）

| 单元 id | title | summary（1 段） | keypoints（4–5 条） | 绑定来源 id | 理由 / requires / related |
| --- | --- | --- | --- | --- | --- |
| `sys.train.frameworks.torchtitan` | TorchTitan、FSDP2 与 4D 并行组合 | 以 PyTorch 原生栈讲 FSDP2/DTensor、TP、PP、CP 的组合与 TorchTitan 端到端预训练配置，并对比 Megatron 手工 4D 与 JAX/GSPMD 自动分片。 | ① FSDP2 以 per-parameter `fully_shard`/DTensor 替代 FSDP1 flat 参数；② TorchTitan 的 4D 并行组合与配置；③ DTensor placement 与通信组映射；④ 手工 4D vs 编译式自动分片（GSPMD/Alpa）；⑤ 调试与可移植性取舍。 | `torchtitan-2024`、`torchtitan-repo`、`fsdp2-tutorial`、`gspmd`、`alpa-2022`、`megatron-lm-repo` | 补 4D/自动并行与 FSDP2；requires `sys.train.parallel`、`sys.train.frameworks`、`sys.train.memory`；related `sys.train.communication`。 |
| `sys.train.communication.transport` | NCCL 传输层、NVLS/SHARP 与 NVSHMEM | 讲 NCCL 的算法/协议/拓扑选择，NVSwitch/NVLS、SHARP 网内归约、NVSHMEM 单边通信与 rail/multi-rail 网络，补齐「拓扑感知」的实现层。 | ① NCCL ring/tree/NVLS 算法与 NCCL_ALGO/PROTO/TOPO；② NVLS multicast 与 SHARP 需硬件/插件支持、非默认自动；③ NVSHMEM GPU-initiated 通信与低延迟 all-to-all；④ rail-optimized/multi-rail 与拥塞；⑤ 持久内核/设备侧通信的重叠与 SM 占用。 | `nccl-docs`、`nvshmem-docs`、`megascale`、`llama3-2024`、`kosmos-2026`、`fsdp-comm-2026` | 现有 `topology` 只 4 条 keypoint，NVLS/SHARP 写成「传输」且无 NVSHMEM；requires `sys.hw.accelerators`、`sys.train.communication`；related `sys.train.parallel`。 |
| `sys.train.cluster.resilience` | 超大规模可靠性、checkpointless 与快速恢复 | 讲万卡故障分类、健康检查/故障注入、checkpointless/内存冗余/热备、快速重启与弹性恢复，以及 MTBF/MTTR/goodput 建模。 | ① GPU/NVLink/IB/SDC 故障分类与检测（XID/ECC/RDMA）；② checkpointless/冗余状态/热备与一致性边界；③ 异步/增量检查点与恢复 RTO；④ 故障注入、隔离与自动根因；⑤ 弹性重分片与拓扑感知重启。 | `llama3-2024`、`megascale`、`byte-robust-2025`、`prism-2026`、`straggler-collective-2026`、`pytorch-dcp-docs`、`pytorch-elastic-docs` | `cluster` 已有 4 单元，建议以第 5 单元补足而非新主题；requires `sys.train.cluster`、`sys.train.frameworks`；related `sys.train.efficiency`。 |
| `sys.train.rl-infra.agentic` | Agentic RL 训练系统 | 讲多轮工具调用/代码执行/环境交互的 rollout、沙箱并发、部分轨迹与截断、可验证奖励，以及训练-推理一致性与异步调度。 | ① 环境/沙箱/并发执行与奖励验证；② partial rollout、轨迹拼接与 loss mask；③ 环境与推理/训练解耦的资源池；④ 模板/tokenizer/logprob/MoE routing/精度导致的训练-推理不一致；⑤ Agent Lightning/SkyRL-Agent/verl-agent 等系统。 | `agent-lightning-2025`、`skyrl-agent-2025`、`isoexec-2026`、`verl-2024`、`deepseek-r1-2025` | 现有 `rl-infra` 四单元未覆盖 agentic 多轮 RL；建议第 5 单元；requires `sys.train.rl-infra`、`core.rl.agentic`；related `agt.infra.runtime`。 |
| `sys.train.efficiency.goodput` | Goodput、时间到训练与故障/排队修正 | 把 MFU 之外的故障恢复、排队、检查点停顿与数据等待纳入有效吞吐，给出 goodput 与时间到训练的统计口径。 | ① goodput = 有效 token/墙钟时间；② MTBF/检查点间隔/恢复时间与重算损失；③ time-to-train 分布（P50/P95）；④ 成本含失败重跑、存储与网络；⑤ MFU 与 goodput 的差异与联合报告。 | `megascale`、`llama3-2024`、`byte-robust-2025`、`mlperf-training`、`pytorch-dcp-docs` | 现有 `throughput`/`roofline` 只一句带过 goodput；建议第 5 单元；requires `sys.train.efficiency`、`sys.train.cluster`；related `sys.train.obs`。 |

## 纠偏与更新建议

以下按「主题/单元 id — 现有表述 — 问题 — 建议改法」列出，尽量给出可落到 keypoints/summary 的改法；涉及具体数字的均要求回到原文核对。

| 单元/主题 id | 现有表述（摘录） | 问题 / 证据 | 建议改正 / 更新 |
| --- | --- | --- | --- |
| `sys.train.parallel.tp` | 「每层两次 AllReduce，通信频繁且延迟敏感」 | 未区分前向/反向，也未覆盖序列并行下的 ReduceScatter/AllGather；现代 GQA/MLA 对 KV 头整除与 TP 度有约束。Megatron-LM 的 TP 线性层每层前向 2 次 AllReduce、反向再有 2 次；配合 SP 时通信形态改变。 | 改为「每个 Transformer 层前向约 2 次 AllReduce（attention 输出投影、MLP 输出投影），反向对应再 2 次；配合 SP 用 reduce-scatter/all-gather；TP 度需整除注意力头数（GQA 下为 KV 头数）」；补 Megatron-LM/Megatron-SC 来源与 GQA 约束。 |
| `sys.train.parallel.pp` | 「气泡比例约 (p-1)/(m+p-1)」「PipeDream 允许权重陈旧，需要版本控制或 2BW 校正」 | 该公式是 GPipe 同步调度的气泡；1F1B、interleaved 1F1B、zero-bubble/DualPipe 的气泡与显存不同。PipeDream 的 staleness 处理也不止 2BW。 | 标明「GPipe 公式」；补 interleaved 1F1B、Zero Bubble（2401.10241）、DualPipe（DualPipe repo）与「staleness 需版本/权重快照，2BW 是其中一种校正」；补 `zero-bubble-pp`、`dualpipe-repo`。 |
| `sys.train.parallel.dp` | 「分片带来 AllGather 与 ReduceScatter，通信量约为模型字节数的 2–3 倍」 | 未说明是 FSDP/ZeRO-3 每步、单向/每 rank；FSDP1/FSDP2、HSDP、ZeRO-2 的差异未区分；梯度累积与 FSDP 的语义未说明。 | 明确「ZeRO-3/FSDP 每步约 3× 模型字节（前向 all-gather、反向 all-gather、梯度 reduce-scatter；重算/预取会改变），ZeRO-2 约 2×」；补 FSDP1 vs FSDP2/DTensor、HSDP、梯度累积与通信重叠条件；补 `fsdp2-tutorial`、`vescale-fsdp-2026`。 |
| `sys.train.parallel.sp-cp` | 「上下文并行适用于超长上下文，但通信与因果掩码处理更复杂」 | 过于笼统；缺 Ring vs all-gather KV、Ulysses all-to-all、负载均衡因果掩码（ZigZag/分块）、CP 度选择、CP+TP/PP 组合与百万 token 证据。 | 重写为：定义 SP 与 CP 的区别；给出 Ring/Ulysses/CP 的通信与显存公式；说明因果掩码负载均衡与 CP 度受 NVLink/IB 约束；引 `context-parallel-2024`、`composable-cp-2026`、`autosp-2026`；与 `sys.train.longctx` 交叉引用。 |
| `sys.train.parallel.ep` | 「GShard/DeepSpeed-MoE 用专家并行与容量因子」「负载不均…需负载均衡损失或动态路由」 | 来源止于 2022，缺 DeepSeek-V3 无辅助损失偏置均衡、EPLB、冗余专家、细粒度/共享专家、节点受限路由、DeepEP。 | 保留 2 条基础 keypoint，其余改为 2024–2026 表述：fine-grained/shared experts、aux-free bias 更新、EPLB 分层重排/冗余专家、DeepEP dispatch/combine 与节点受限路由；并把详细内容指向新主题 `sys.train.moe`，避免重复。 |
| `sys.train.memory.mixed` | 「Adam 一阶/二阶矩加 FP32 主权重约每参数 12–16 字节」「FP8 训练需 per-tensor/per-block scaling，DeepSeek-V3 验证了大规模可行性」 | 按 ZeRO 的经典拆分为 BF16 权重 2 + BF16 梯度 2 + FP32 主权重 4 + FP32 m/v 8 = 16 字节/参数（不计激活/通信缓冲）；12–16 的口径不清。FP8 只有一句，缺 FP8-LM/精度缩放/FP4。 | 明确「混合精度 Adam 基线约 16 字节/参数（ZeRO 口径），激活与通信缓冲另计」；将 FP8/FP4 细节移到新主题 `sys.train.lowprec`，本单元只保留字节预算与主权重必要性，并加指向 `lowprec` 的链接。 |
| `sys.train.memory.activation` | 「全量 checkpoint 可将激活从 O(L) 降到 O(√L)，代价约多一次前向（约 33% 计算）」 | 混淆了两件事：逐层激活检查点（保存层输入、反向重算该层，激活从 O(L) 降到 O(1) 层输入/常数级，额外约一次前向 ≈ 33% FLOPs）与 sublinear memory 的 √L 分段检查点（O(√L)）。选择性重计算只重算注意力中 QK^T/softmax 的收益也依赖实现。 | 改为「逐层检查点把每层激活降到只存输入，额外约一次前向（≈33% FLOPs）；每 √L 层设检查点可把层数相关激活降到 O(√L)（Chen et al. 2016）；选择性重计算只重算注意力的 QK^T/softmax，额外计算远小于全量重算，但保留部分 O(N) 激活（Korthikanti et al. 2023）」；补 `sublinear-memory`、`selective-activation-recompute`。 |
| `sys.train.memory.offload` | 「GPU 仅保留参数与当前梯度」「高带宽互联下可能不如纯分片」 | ZeRO-Offload 在 GPU 保留 FP16 参数/梯度、CPU 保存 FP32 主权重与 Adam 状态并在 CPU 更新；ZeRO-Infinity 可把参数/梯度/状态放到 NVMe。最后一句话无来源、易绝对化。 | 写清 FP32 主权重与优化器状态在 CPU/NVMe、FP16 参数/梯度在 GPU、以及 PCIe/CPU 算力瓶颈；补「收益取决于计算/搬运重叠与 CPU 算力，不是普适结论，须用 profiler 验证」；补 ZeRO-Offload/Infinity 原文数字须核对（待核验）。 |
| `sys.train.memory.fragment` | 「CUDA Graph 预分配固定地址…限制动态形状」 | 缺 `expandable_segments`、`PYTORCH_CUDA_ALLOC_CONF`、reserved vs allocated、通信 buffer/workspace 与碎片度量；「CUDA Graph 预分配」表述可更精确（capture 固定地址/需 warmup/静态形状）。 | 补：caching allocator 的 allocated/reserved、`expandable_segments:True` 降低碎片、OOM 不一定是真显存不足；通信/工作区/激活峰值核算；CUDA Graph 需捕获固定地址与形状、warmup 与重捕获代价；补 `pytorch-amp`/CUDA 文档。 |
| `sys.train.communication.collectives` | 「AllGather + ReduceScatter 是 FSDP/ZeRO 的核心，通信量约为模型字节数的 3 倍」 | 未区分 ZeRO-2/ZeRO-3/FSDP 与每 rank 口径；未提 All-to-All 在 MoE/CP 的地位；Ring 步数/数据量需注明 ring size N。 | 写「对 N 卡 ring，AllReduce 每卡约 2(N-1)/N × 数据量；ZeRO-3/FSDP 每步约 3× 模型字节；All-to-All 的通信量随路由/容量因子变化」；补 All-to-All 与层次化集合通信；引 `nccl-docs`、`deepep-repo`。 |
| `sys.train.communication.topology` | 「NCCL 自动探测 NVLink 与 IB 拓扑，选择 P2P/NVLS 传输并建立通道」 | NVLS 是 NVSwitch 上的多播集合算法/通道，不是「传输」；SHARP 是网内归约（需网卡/插件支持），NCCL 不会无故自动使用；缺 multi-rail/rail-optimized 与调优参数。 | 改为「NCCL 基于探测拓扑选择 ring/tree、NVLS 等算法与 P2P/IB 传输；NVLS/NVSwitch multicast 与 SHARP 需硬件/插件支持，是否启用取决于配置与版本」；补 NCCL_ALGO/PROTO/TOPO/IB 参数、rail/multi-rail 与拥塞；新增 `sys.train.communication.transport`。 |
| `sys.train.communication.compression` | 「BF16 梯度通信可将流量减半」「ZeRO++ 节点内保持分片、跨节点量化 AllGather 并做二次分片」 | BF16 减半是相对 FP32 而言；混合精度训练本来就用 BF16 梯度，不能当作额外压缩。ZeRO++ 的 qwZ/hpZ/qgZ 描述不完整；缺 4-bit TP 通信与激活压缩。 | 改为「相对 FP32 基线，BF16 通信减半，但在 BF16 训练中属默认口径；量化/稀疏/误差反馈才是在 BF16 基础上进一步压缩」；补 ZeRO++ 三项（qwZ 权重、hpZ 层级分区、qgZ 梯度量化）与 DeepEP/FP8/4-bit TP（`echo-4bit-tp-2026`）/激活压缩（`ep-activation-compression-2026`）。 |
| `sys.train.frameworks.fsdp` | 「FSDP 以 1D/2D 分片包装模块，支持 FULL_SHARD/SHARD_GRAD_OP/HYBRID_SHARD」 | 这是 FSDP1 的语义；FSDP2 用 per-parameter `fully_shard` + DTensor，不再扁平化参数；「1D/2D 分片」易与 HSDP/TP 混淆。 | 明确区分 FSDP1（FlatParameter/包装器、FULL_SHARD/SHARD_GRAD_OP/HYBRID_SHARD）与 FSDP2（`fully_shard`、DTensor、per-parameter sharding，可与 TP 组合）；补 `fsdp2-tutorial`、`vescale-fsdp-2026`、`torchtitan-2024`。 |
| `sys.train.frameworks.megatron` | 「config 驱动 TP/PP/DP/EP 组合」「万卡训练的代表框架」 | 缺 Megatron-Core 的模块化/配置与 CP/EP/4D、interleaved pipeline、distributed optimizer、FP8/CUDA graph；「代表框架」绝对化。 | 改为「Megatron-Core 把 TP/PP/DP/CP/EP 与分布式优化器、流水线调度、FP8/融合算子配置化，是常用的大规模训练框架之一」；补 `megatron-lm-repo`、`zero-bubble-pp`、`dualpipe-repo`、`generalized-tp-2026`。 |
| `sys.train.frameworks.deepspeed` | 「DeepSpeed-MoE 提供专家并行与容量因子，DeepSpeed-Chat 集成 RLHF」 | 未提 Ulysses/ZeRO++；「stage 3 AllGather 频繁」正确但可补量化/层级分区；DeepSpeed 与 FSDP 的生态关系未说明。 | 补 DeepSpeed-Ulysses、ZeRO++、DeepSpeed-MoE/Chat；说明 ZeRO 思想被 FSDP 等广泛吸收；补 `deepspeed-ulysses`、`zero-pp`、`deepspeed-moe`。 |
| `sys.train.frameworks.jax` | 「jax.jit 追踪并编译函数，shard_map 显式表达 SPMD 分片」「Pathways 用异步数据流与中心化调度器提升资源利用率与容错」 | `shard_map` 名称/当前 API 可用 `jax.shard_map`；缺 GSPMD 自动并行与 MaxText/TPU 规模实践；Pathways 的「容错」需限定（异步数据流可恢复/重执行，但非通用容错）。 | 补「`jit` 的 in_shardings/out_shardings、`shard_map`、GSPMD（XLA pass）自动传播分片、MaxText 等工程栈」；Pathways 表述改为「异步数据流与集中式调度，支持重执行/资源解耦，具体容错边界需查原文」；补 `pathways`、`gspmd`。 |
| `sys.train.cluster.fault` | 「Llama 3 报告中硬件故障频繁，需要自动化检测、隔离与重启流程」「MegaScale 通过细粒度监控与拓扑诊断定位慢节点」 | 无具体故障数字/分类；缺 OPT-175B/BLOOM 等公开故障日志；缺 SDC、ECC/XID、NVLink/IB 故障与故障注入；「同步数据并行下最慢 rank 决定步时间」只适用于同步 DP/集合通信，需注明。 | 补故障分类表（GPU、NVLink、IB/RoCE、SDC/ECC、XID、软件/数据）；补 Llama 3/MegaScale 的具体故障统计须回原文核对（待核验）；补 OPT-175B/BLOOM、ByteRobust（2509.16293）、PRISM（2612.06953）；注明「同步训练中最慢 rank 决定步时间，异步/弹性可缓解」。 |
| `sys.train.cluster.checkpoint` | 「异步检查点先写本地 NVMe 再后台上传」「需保存随机状态、数据游标与并行配置」 | 「先写本地 NVMe」只是一种实现；还有 GPU→CPU 异步拷贝、内存缓冲、incremental/dedup、checkpointless；DCP 的 per-rank 并行写入需注明是 sharded state；恢复需处理并行度变更。 | 补异步检查点实现谱系（GPU→CPU 异步、本地 NVMe、远端对象存储、分层）、增量/去重、checkpointless/冗余；DCP 按 shard 并行读写但需兼容 reshard；补 `pytorch-dcp-docs`、`byte-robust-2025`、`prism-2026`。 |
| `sys.train.cluster.elastic` | 「大规模预训练仍以同构同步作业为主，弹性更多用于微调与实验」 | 对 2024–2026 进展偏保守：故障容忍/checkpointless/弹性 RL 正在扩展；TorchElastic 的 rendezvous 变更需与数据/优化器重分片配合。 | 改为「超大稠密预训练仍以同构同步作业为主，但容错/快速恢复与弹性调度在 RL、微调和大规模故障恢复中持续发展」；补 `byte-robust-2025`、`straggler-collective-2026`、`torchft`（待核验）与弹性重分片成本。 |
| `sys.train.rl-infra.rollout` | 「常见做法是 colocate（时分复用）或分离池（独立训练/推理资源）」 | 缺 partial rollout、长 CoT rollout、agentic 多轮/工具沙箱、rollout 截断与 reward 验证；「推理引擎加速采样需对齐采样参数」可具体到 logprob/温度/停止词与版本。 | 补：partial/truncated rollout、长思维链 KV 压力、agentic 环境并发、rollout 与训练的版本对齐；补 `skyrl-agent-2025`、`agent-lightning-2025`、`vllm`/`sglang`。 |
| `sys.train.rl-infra.weightsync` | 「HybridFlow 的 3D-HybridEngine 按训练/推理布局重分片权重，减少同步开销」 | 未覆盖权重同步传输（NCCL broadcast、CUDA IPC、共享内存）、版本管理、同步频率与延迟；也未提训练-推理 dtype/量化差异。 | 补：FSDP/TP/PP→推理 TP/EP 的 reshard、每步/延迟同步、版本化权重、NCCL/IPC/NVLink、BF16↔FP8/FP4 转换；补 `areal-2025`、`pipelinelr-2025`、`verl-docs`。 |
| `sys.train.rl-infra.orchestration` | 「OpenRLHF 用 Ray 调度四个模型角色，支持 vLLM 后端与 PPO/GRPO/DPO」 | DPO 不是 RL 训练循环（是偏好优化）；缺 AReaL/ReaL/SkyRL/Agent Lightning、Ray/actor 资源池细节与失败重试；「四个模型」需说明 actor/critic/reference/reward（critic 可在 GRPO 省略）。 | 改为「支持 PPO/GRPO 等策略梯度类 RL 与 DPO 等偏好优化；四个模型角色在 GRPO 等可省略 critic」；补 AReaL/ReaL/SkyRL/Agent Lightning 与训练-推理对齐；补 `areal-2025`、`real-2024`、`agent-lightning-2025`、`skyrl-agent-2025`。 |
| `sys.train.rl-infra.async` | 「策略滞后…需 importance sampling 或裁剪修正」「按 staleness 阈值丢弃过期样本」 | 缺系统级异步架构（AReaL、PipelineRL、异步节点平衡）、训练-推理不一致（logprob/模板/MoE routing/精度）与 off-policy 校正的边界；importance sampling 在长序列/大 lag 下方差问题未说明。 | 拆分「policy lag」与「训练-推理不一致」；补异步 RL 系统架构（AReaL/PipelineRL/异步节点）、staleness 上界/样本丢弃、TIS/rollout routing replay 等校正（具体方法待核验）；补 `areal-2025`、`pipelinelr-2025`、`isoexec-2026`、`async-rl-nodes-2026`。 |
| `sys.train.efficiency.mfu` | 「Megatron/MegaScale 报告中 MFU 约 30%–50%」 | 具体区间与口径未核对；MFU 未区分 HFU、稠密/MoE、是否含重算/通信；峰值算力口径（FP16/BF16/FP8）不同。 | 改为「公开报告的 MFU 通常在 ~30%–55% 量级，但必须注明精度峰值、是否含重算与 MoE 激活参数口径；具体数值回到 Megatron-SC/MegaScale/Llama 3 原文（待核验）」；补 MFU 与 HFU 区分、MoE 激活参数口径；引 `megatron-scale`、`megascale`、`llama3-2024`。 |
| `sys.train.efficiency.roofline` | 「用 6ND 估训练 FLOPs、按目标 MFU 反推所需 GPU 数与训练时间」 | 6ND 假设稠密、忽略注意力长序列项与 MoE 稀疏；未计通信/网络 bisection、故障/排队/检查点；「跨节点扩展需核算 all-reduce/all-to-all 流量」方向正确但缺公式。 | 补充：6ND 的推导与适用条件；长上下文注意力项、MoE 激活参数/路由 token；网络带宽/显存/故障与排队修正；goodput 与 `sys.train.efficiency.goodput`；引 `megatron-scale`、`megascale`、`llama3-2024`、`mlperf-training`。 |
| `sys.train.data.pipeline` | 「Dolma 等开放管线…」 | 未绑 FineWeb/DCLM/OLMo；缺管线吞吐/成本、许可/PII/版本；与 `core.pretrain.quality`/`dedup` 重叠，系统侧应更偏工程实现。 | 补 FineWeb/DCLM/OLMo 的管线与消融、数据版本/许可/去重标签；明确本单元讲管线实现、吞吐、可追溯与审计，质量/去重算法细节引 `core.pretrain.*`；补 `fineweb-2024`、`dclm-2024`、`olmo-2024`。 |
| `sys.train.data.mixture` | 「DoReMi 用参考模型与代理模型动态调整域权重」 | 未提 Data Mixing Laws/RegMix；与 `core.pretrain.mixture` 重复；系统侧缺配比在数据加载/流式混合中的实现代价。 | 补 Data Mixing Laws/RegMix 的预测/回归方法与局限；本单元聚焦「配比如何落到分片/采样/流式混合与课程调度」，理论引 `core.pretrain.mixture`；补 `mixing-laws-2024`、`regmix-2024`、`doremi`。 |
| `sys.train.data.packing` | 「跨文档注意力需通过 attention mask 或重置位置编码隔离」 | 缺 packing 装箱算法、attention mask 的显存/计算开销、FlashAttention varlen/CP 下的支持；「重置位置编码」非唯一做法。 | 补 greedy/bin packing、document mask vs reset position、varlen kernel、packing 与 CP 的组合、长序列 packing；引 `packing-2021`、`dolma-2024`、`fineweb-2024`。 |
| `sys.train.data.loading` | 「按 global batch 与 rank 划分样本…流式读取」 | 缺 tokenized shard/MDS/parquet、确定性全局采样器、epoch 打乱、预取/多 worker 吞吐、断点续训与 checkpoint 中数据游标；万卡数据供给瓶颈未量化。 | 补：tokenized 存储格式与 shard 大小、global batch sampler 的确定性/续训、prefetch/pin_memory/worker 数量、数据供给吞吐与 GPU 消费速度的匹配、失败重试；引 `streaming-docs`、`webdataset-repo`、`pytorch-data-docs`、`dclm-2024`。 |

> 说明：以上改正不改变知识树 ID 与先修关系；引用新来源时统一使用「建议新增来源」中的 id。对 `sys.train.efficiency.mfu`、`cluster.fault` 等涉及具体数字的表述，若无法回到原文核对，正文应写「公开报告数值（待核验）」而不是给确定区间。

## 2024–2026 前沿文献

**验证图例**：`API-ids` = 用 `scripts/arxiv.py ids` 核验（标题/日期/comment 来自 API）；`abs` = 用 `https://arxiv.org/abs/<id>` 的 `citation_title`/`citation_date` 元数据核验；`HTML` = 用 arXiv HTML 搜索页返回的编号/标题/日期核验；`API-search` = `scripts/arxiv.py search --sort date` 实际返回的条目（编号/标题/日期来自 API 返回）；`仓库` = 已在 `sources.json` 且标注 verified 2026-12-23，未重复调用 API。年份取 arXiv 首次提交日期；类型优先采用来源元数据或论文 comment，未标会议的一律按「预印本（arXiv）」处理（是否被会议接收待核验）。

### D0 直接相关的 2021–2023 基石（非 2024–2026，但现有树缺失/应补）

| arXiv id | 标题 | 年/日期 | 类型/venue | 与本方向关系 | 建议 source id | 验证 |
| --- | --- | --- | --- | --- | --- | --- |
| 2401.10241 | Zero Bubble Pipeline Parallelism | 2023-11-30 | 预印本（arXiv） | 流水线气泡：zero-bubble、前后向拆分与调度；现有 `parallel.pp` 未覆盖 | `zero-bubble-pp` | abs |
| 2310.18313 | FP8-LM: Training FP8 Large Language Models | 2023-10-27 | 预印本（arXiv） | FP8 训练配方与精度/缩放；现有 `memory.mixed` 只有一句 | `fp8-lm-2023` | abs |
| 2105.04663 | GSPMD: General and Scalable Parallelization for ML Computation Graphs | 2021-05-10 | 预印本（arXiv） | 编译器自动分片/SPMD（已在 sources.json，但 `parallel` 未绑定） | `gspmd`（已有） | 仓库 |
| 2201.12023 | Alpa: Automating Inter- and Intra-Operator Parallelism for Distributed Deep Learning | 2022-01-28 | OSDI 2022 | 自动并行（inter/intra-operator）与 4D 搜索；建议补来源 | `alpa-2022` | HTML（comment: OSDI 2022） |
| 2209.05433 | FP8 Formats for Deep Learning | 2022 | 预印本（arXiv） | FP8 E4M3/E5M2 格式规范（已有 sources.json，未绑定） | `fp8-formats`（已有） | 仓库 |

### D1 重要原始工作（P0：必读、应直接绑定到主题/单元）

| arXiv id | 标题 | 年/日期 | 类型/venue | 与本方向关系 | 建议 source id | 验证 |
| --- | --- | --- | --- | --- | --- | --- |
| 2412.19437 | DeepSeek-V3 Technical Report | 2024-12-27 | 技术报告（arXiv） | FP8 训练、细粒度 MoE、无辅助损失均衡、DualPipe/EP 的工业级证据 | `deepseek-v3-2024`（已有） | API-ids |
| 2407.21783 | The Llama 3 Herd of Models | 2024-07-31 | 技术报告（arXiv） | 大规模 GPU 集群训练基础设施（具体 GPU 规模待核验）、长上下文阶段、故障与检查点实践 | `llama3-2024`（已有） | API-ids |
| 2402.15627 | MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs | 2024-02-23 | NSDI 2025（仓库标注） | 万卡训练的稳定性、慢卡诊断、MFU 与集合通信工程 | `megascale`（已有） | API-ids |
| 2410.06511 | TorchTitan: One-stop PyTorch native solution for production ready LLM pre-training | 2024-10-09 | 预印本（arXiv） | PyTorch 原生 4D 并行（FSDP2/TP/PP/CP）与端到端预训练 | `torchtitan-2024` | API-ids |
| 2409.19256 | HybridFlow: A Flexible and Efficient RLHF Framework | 2024-09-28 | 预印本（arXiv） | verl 的 HybridEngine：rollout/训练布局重分片与单控制器编排 | `verl-2024`（已有） | API-ids |
| 2405.11143 | OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework | 2024-05-20 | 预印本（arXiv） | 基于 Ray 的多角色 RLHF 编排与 vLLM 集成 | `openrlhf`（已有） | API-ids |
| 2406.14088 | ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation | 2024-06-20 | 预印本（arXiv） | RLHF 参数重分配/并行布局重排；与权重同步和资源复用直接相关 | `real-2024` | abs + HTML |
| 2405.04434 | DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model | 2024-05-07 | 技术报告（arXiv） | MLA 与 MoE 架构/训练系统报告（补 MoE 系统背景） | `deepseek-v2`（已有） | API-ids |
| 2411.01783 | Context Parallelism for Scalable Million-Token Inference | 2024-11-04 | 预印本（arXiv） | 上下文并行（CP）实现与百万 token 训练/推理；长上下文主题核心 | `context-parallel-2024` | abs |
| 2505.24298 | AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning | 2025-05-30 | 预印本（arXiv） | 异步 RL 系统、rollout/训练解耦与 staleness 控制 | `areal-2025` | abs |
| 2508.03680 | Agent Lightning: Train ANY AI Agents with Reinforcement Learning | 2025-08-05 | 预印本（arXiv） | Agentic RL 训练系统：多轮智能体/工具调用的 rollout 与训练 | `agent-lightning-2025` | abs |
| 2509.19128 | PipelineRL: Faster On-policy Reinforcement Learning for Long Sequence Generation | 2025-09-26 | 预印本（arXiv） | 异步流水线 RL/长序列生成，on-policy 与权重同步的吞吐优化 | `pipelinelr-2025` | HTML |
| 2511.16108 | SkyRL-Agent: Efficient RL Training for Multi-turn LLM Agent | 2025-11-20 | 预印本（arXiv） | 多轮 Agent RL 训练系统与轨迹/环境并行 | `skyrl-agent-2025` | HTML |
| 2509.16293 | Robust LLM Training Infrastructure at ByteDance | 2025-10-20 | 预印本（arXiv） | 大规模训练容错/可靠性工程（常称 ByteRobust，简称待核验） | `byte-robust-2025` | HTML |
| 2503.14476 | DAPO: An Open-Source LLM Reinforcement Learning System at Scale | 2025-03-18 | 技术报告/预印本（仓库标注） | 大规模 RL 训练系统与算法/工程协同（4 项改进） | `dapo-2025`（已有） | abs + 仓库 |
| 2501.12948 | DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning | 2025-01-22 | Nature 2025（API journal_ref） | 大规模 RL/推理训练与系统实践（相关算法/训练报告） | `deepseek-r1-2025`（已有） | API-ids |
| 2501.12599 | Kimi k1.5: Scaling Reinforcement Learning with LLMs | 2025（仓库元数据） | 技术报告（arXiv） | 长上下文 RL 训练系统与扩展经验 | `kimi-k15-2025`（已有） | 仓库 |
| 2406.11794 | DataComp-LM: In search of the next generation of training sets for language models | 2024（仓库元数据） | 预印本（arXiv） | 数据池/配比/质量分类器与受控数据实验；数据主题核心 | `dclm-2024`（已有，未绑定） | 仓库 |
| 2406.17557 | The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale | 2024（仓库元数据） | 预印本（arXiv） | 15T token 开放网页语料与过滤消融；数据管线/去重/质量 | `fineweb-2024`（已有，未绑定） | 仓库 |
| 2402.00159 | Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research | 2024 | ACL 2024（仓库标注） | 开放语料、处理工具链、许可与可追溯；数据主题核心 | `dolma-2024`（已有） | 仓库 |
| 2401.06066 | DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models | 2024 | ACL 2024（仓库标注） | 细粒度专家/共享专家；MoE 系统主题背景 | `deepseek-moe-2024`（已有，未绑定） | 仓库 |
| 2402.07871 | Scaling Laws for Fine-Grained Mixture of Experts | 2024-02-12 | 预印本（arXiv） | MoE 激活/总参数缩放律；MoE 吞吐与规模规划 | `moe-scaling-2024`（已有，未绑定） | abs |
| 2411.04330 | Scaling Laws for Precision | 2024（仓库元数据） | 预印本（arXiv） | 精度对训练/推理缩放律；低精度主题核心 | `precision-scaling-2024`（已有，未绑定） | 仓库（独立 abs 超时） |
| 2502.03009 | Scaling Laws for Upcycling Mixture-of-Experts Language Models | 2025-02-05 | 预印本（arXiv） | 稠密→MoE upcycling 的缩放与系统约束 | `upcycling-2025`（已有，未绑定） | abs |
| 2505.09388 | Qwen3 Technical Report | 2025（仓库元数据） | 技术报告（arXiv） | 2025 开放模型（稠密+MoE）、训练系统与精度实践 | `qwen3-2025`（已有，未绑定） | 仓库 |
| 2402.00838 | OLMo: Accelerating the Science of Language Models | 2024（仓库元数据） | 预印本（arXiv） | 开放数据/代码/检查点与训练基础设施 | `olmo-2024`（已有，未绑定） | 仓库 |
| 2501.00656 | 2 OLMo 2 Furious | 2024–2025（仓库元数据） | 技术报告（arXiv） | 两阶段训练、mid-training 与稳定性工程；长上下文/数据系统 | `olmo2-2024`（已有，未绑定） | 仓库 |
| 2403.16952 | Data Mixing Laws: Optimizing Data Mixtures by Predicting Language Modeling Performance | 2024（仓库元数据） | 预印本（arXiv） | 数据配比定律；数据配比系统/实验设计 | `mixing-laws-2024`（已有，未绑定） | 仓库 |
| 2407.01492 | RegMix: Data Mixture as Regression for Language Model Pre-training | 2024（仓库元数据） | 预印本（arXiv） | 小规模回归预测配比；与配比实验设计互补 | `regmix-2024`（已有，未绑定） | 仓库 |
| 2512.08242 | Chopper: A Multi-Level GPU Characterization Tool & Derived Insights Into LLM Training Inefficiency | 2025-12-09 | 预印本（arXiv） | 多级 GPU 剖析与训练低效归因；可观测性/效率主题 | `chopper-2025` | API-search |
| 2503.01890 | AutoHete: An Automatic and Efficient Heterogeneous Training System for LLMs | 2025-02-27 | 预印本（arXiv） | 异构集群自动训练系统；弹性/容量规划参考 | `autohete-2025` | abs |
| 2504.02263 | MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism | 2025-04-03 | 预印本（arXiv） | MoE 解耦 EP 推理（与训练 EP/DeepEP 对照，非训练主线） | `megascale-infer`（已有） | API-ids |

### D2 2026 前沿工作（P1/P2：值得跟踪，按主题绑定或在 frontier 引用）

| arXiv id | 标题 | 年/日期 | 类型/venue | 与本方向关系 | 建议 source id | 验证 |
| --- | --- | --- | --- | --- | --- | --- |
| 2611.32057 | Generalized Tensor Parallelism: Powering Trillion-Parameter LLM Training at 10+ EFLOP/s | 2026-11-24 | 预印本（arXiv） | 万亿参数 TP/并行扩展与 10+ EFLOP/s 系统报告 | `generalized-tp-2026` | API-search |
| 2612.15224 | DModel: Scheduling Communication-Computation Overlap for Hybrid-Parallel Foundation Model Training | 2026-12-09 | 预印本（arXiv） | 混合并行通信-计算重叠调度（MoE/长上下文/多模态） | `dmodel-2026` | API-search |
| 2612.28227 | Composable and Exact Context Parallelism for Million-Token LLM Training | 2026-12-17 | 预印本（arXiv） | 百万 token 的精确/可组合 CP | `composable-cp-2026` | abs |
| 2604.27089 | AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism | 2026-04-29 | 预印本（arXiv） | 编译器自动序列并行；长上下文系统 | `autosp-2026` | abs |
| 2612.04363 | Lightning Context Parallel | 2026-12-02 | 预印本（arXiv） | 低开销 CP 实现（与 Ring/Ulysses 对照） | `lightning-cp-2026` | API-search |
| 2609.22755 | NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism | 2026-09-19 | 预印本（arXiv） | 变长序列并行；长上下文/多模态训练 | `nsp-2026` | API-search |
| 2609.03151 | BASP: Communication-Efficient Batch-Aware Sequence Parallelism for LLM Training | 2026-09-02 | 预印本（arXiv） | 批次感知序列并行与通信效率 | `basp-2026` | API-search |
| 2610.35989 | Layerwise Repacking: Variable-Length Hybrid-Attention Training without an Extra Redistribution Pass | 2026-10-26 | 预印本（arXiv） | 变长/混合注意力训练的序列重排与并行 | `layerwise-repacking-2026` | API-search |
| 2611.11238 | FRESCO: A Novel Consistency Control for Asynchronous Pipeline Parallel Training | 2026-11-08 | 预印本（arXiv） | 异步流水线训练一致性；与弹性/异步训练相关 | `fresco-2026` | API-search |
| 2611.18956 | Supercharging Olmo-core for Efficient and Scalable MoE Training | 2026-11-13 | 预印本（arXiv） | 开源 Olmo-core 的 MoE 训练系统（EP/FSDP/吞吐） | `olmo-core-moe-2026` | HTML |
| 2610.09372 | Expert Coupling in MoE Pretraining: Reducing All-to-All Overhead with Correlated Placement and Token Shuffling | 2026-10-07 | 预印本（arXiv） | MoE 专家放置/token 重排降低 all-to-all 开销 | `expert-coupling-2026` | API-search |
| 2611.22215 | Communicate the Change: Efficient Expert Parallelism via Activation Compression | 2026-11-17 | 预印本（arXiv） | EP 激活压缩通信；通信压缩新方向 | `ep-activation-compression-2026` | API-search |
| 2611.07477 | KOSMOS: Self-scheduling Persistent Kernels for Communication-Compute Overlap | 2026-11-05 | 预印本（arXiv） | TP+SP/EP 持久内核与通信-计算重叠 | `kosmos-2026` | API-search |
| 2611.32572 | Breaking Routing And Inter-device Dependencies in Mixture-of-Experts | 2026-11-24 | 预印本（arXiv） | MoE 路由/跨设备依赖（前沿） | `moe-routing-2026`（可选） | API-search |
| 2610.38228 | The Endgame of FSDP Communication: Layout-Aware Collectives on Copy Engines, RDMA, and NVSwitch | 2026-10-28 | 预印本（arXiv） | FSDP 通信布局、Copy Engine/RDMA/NVSwitch 优化 | `fsdp-comm-2026` | API-search |
| 2602.22437 | veScale-FSDP: Flexible and High-Performance FSDP at Scale | 2026-02-25 | 预印本（arXiv） | 工业级 FSDP 实现与扩展 | `vescale-fsdp-2026` | API-search |
| 2602.06499 | FCDP: Fully Cached Data Parallel for Communication-Avoiding Large-Scale Training | 2026-02-06 | 预印本（arXiv） | 缓存式数据并行、通信规避 | `fcdp-2026` | API-search |
| 2610.14277 | Echo: Error-Compensated 4-Bit Tensor-Parallel Communication for LLM Training and Inference | 2026-10-09 | 预印本（arXiv） | 4-bit TP 通信与误差补偿 | `echo-4bit-tp-2026` | API-search |
| 2611.39032 | Reducing Memory Traffic in FP4 LLM Training | 2026-11-28 | 预印本（arXiv） | FP4 训练显存流量优化 | `fp4-memory-traffic-2026` | API-search |
| 2611.12832 | What the Loss Curve Misses: FP4 Pretraining Slows the Acquisition of Rare Facts | 2026-11-09 | 预印本（arXiv） | FP4 预训练的长尾/罕见事实退化证据 | `fp4-rare-facts-2026` | API-search |
| 2611.04376 | Aligning Training and Rollout Policies for End-to-End FP4 RL on Mixture-of-Experts LLMs | 2026-11-03 | 预印本（arXiv） | FP4 MoE RL 与训练/rollout 对齐 | `fp4-rl-moe-2026` | API-search |
| 2612.06953 | PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics | 2026-12-04 | IEEE CLOUD 2026（comment 标注） | 超大规模训练网络故障自动恢复 | `prism-2026` | API-search |
| 2612.27662 | Leveraging Collective Communication to Relieve Straggler Situation in Hybrid Parallel LLM Training | 2026-12-16 | 预印本（arXiv） | 混合并行慢卡/集合通信缓解 | `straggler-collective-2026` | API-search |
| 2612.27534 | IsoExec: Eliminating Training-Inference Mismatch in LLM Reinforcement Learning Systems | 2026-12-16 | 预印本（arXiv） | RL 训练-推理不一致的系统消除（隔离执行/一致性） | `isoexec-2026` | HTML |
| 2612.39594 | Asynchronous RL Done Right: Balance the Nodes Before Bounding Staleness | 2026-12-23 | 预印本（arXiv） | 异步 RL 节点负载平衡与 staleness 上界 | `async-rl-nodes-2026` | HTML |
| 2610.37062 | EnergyCal: Taming Loss Spikes in Muon-Family Optimizers for Sparse MoE Training | 2026-10-27 | 预印本（arXiv） | Muon/MoE 训练 loss spike 治理（稳定性系统） | `energycal-2026` | HTML |
| 2610.13524 | Simulating Training Spikes of Deep Neural Networks by Layer-wise Random Feature Models | 2026-10-09 | 预印本（arXiv） | 训练 spike 的建模/模拟（方法学，可选） | `spike-sim-2026`（可选） | HTML |
| 2612.39911 | Scalable Decentralized Training on Heterogeneous GPU Clusters | 2026-12-23 | 预印本（arXiv） | 异构集群去中心化/弹性训练（前沿） | `decentralized-train-2026`（可选） | HTML |
| 2611.41324 | InfiX-V1: New Progressive Training Paradigm towards Cost-Efficient Frontier Intelligence | 2026-11-30 | 预印本（arXiv） | 渐进式训练范式与成本效率（一般，可选） | `infix-v1-2026`（可选） | API-search |
| 2610.22256 | BitSparse: Compact Activation Storage for ReLU Feed-Forward Networks | 2026-10-15 | 预印本（arXiv） | 激活显存压缩（一般，可选） | `bitsparse-2026`（可选） | API-search |

> 说明：D2 中部分工作是 2026 年 10–12 月的新预印本，尚未经过同行评议与独立复现；正文只作为「前沿/开放问题」引用，不写成定论。`API-search` 条目来自 `scripts/arxiv.py search` 的日期排序返回，编号/标题/日期已实际返回，但未逐条调用 `ids` 二次核对（受 429 限制）；正式入库前建议跑一次 `scripts/arxiv.py ids` 复核。

## 建议新增来源

> 以下只列「当前 `sources.json` 中不存在」且建议新增的条目；已存在的（如 `dclm-2024`、`fineweb-2024`、`mixing-laws-2024`、`regmix-2024`、`packing-2021`、`fp8-formats`、`precision-scaling-2024`、`deepseek-moe-2024`、`moe-scaling-2024`、`upcycling-2025`、`qwen3-2025`、`olmo-2024`、`olmo2-2024`、`deepseek-r1-2025`、`dapo-2025`、`kimi-k15-2025`、`spike-2023`、`pytorch-amp`、`gspmd`）只需在 `sys.train` 主题/单元中补绑定，不重复新增。新条目在应用前须用 `scripts/verify-sources.py` 复核。

### A. 建议新增的 arXiv 来源

| id | arxiv | title | year | venue / type | note | 验证 |
| --- | --- | --- | --- | --- | --- | --- |
| `switch-transformers` | 2101.03961 | Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity | 2021 | JMLR / paper | 经典 MoE 路由/容量因子；补 MoE 系统前史 | API-ids（comment: JMLR） |
| `alpa-2022` | 2201.12023 | Alpa: Automating Inter- and Intra-Operator Parallelism for Distributed Deep Learning | 2022 | OSDI 2022 / paper | 自动 inter/intra-operator 并行；4D/自动并行对照 | HTML（comment: OSDI 2022） |
| `zero-bubble-pp` | 2401.10241 | Zero Bubble Pipeline Parallelism | 2023 | arXiv / preprint | 流水线气泡与零气泡调度；`parallel.pp` 纠偏 | abs |
| `fp8-lm-2023` | 2310.18313 | FP8-LM: Training FP8 Large Language Models | 2023 | arXiv / preprint | FP8 训练配方与缩放；低精度主题背景 | abs |
| `torchtitan-2024` | 2410.06511 | TorchTitan: One-stop PyTorch native solution for production ready LLM pre-training | 2024 | arXiv / preprint | PyTorch 原生 4D 并行；`frameworks` 新增单元 | API-ids |
| `context-parallel-2024` | 2411.01783 | Context Parallelism for Scalable Million-Token Inference | 2024 | arXiv / preprint | CP 实现与百万 token；长上下文主题 | abs |
| `real-2024` | 2406.14088 | ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation | 2024 | arXiv / preprint | RLHF 参数重分配/布局重排；RL 系统 | abs + HTML |
| `areal-2025` | 2505.24298 | AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning | 2025 | arXiv / preprint | 异步 RL 系统；`rl-infra.async` | abs |
| `agent-lightning-2025` | 2508.03680 | Agent Lightning: Train ANY AI Agents with Reinforcement Learning | 2025 | arXiv / preprint | Agentic RL 训练系统 | abs |
| `pipelinelr-2025` | 2509.19128 | PipelineRL: Faster On-policy Reinforcement Learning for Long Sequence Generation | 2025 | arXiv / preprint | 流水线异步 RL、长序列生成 | HTML |
| `skyrl-agent-2025` | 2511.16108 | SkyRL-Agent: Efficient RL Training for Multi-turn LLM Agent | 2025 | arXiv / preprint | 多轮 Agent RL 训练系统 | HTML |
| `byte-robust-2025` | 2509.16293 | Robust LLM Training Infrastructure at ByteDance | 2025 | arXiv / preprint | 大规模训练容错/可靠性（ByteRobust 简称待核验） | HTML |
| `isoexec-2026` | 2612.27534 | IsoExec: Eliminating Training-Inference Mismatch in LLM Reinforcement Learning Systems | 2026 | arXiv / preprint | RL 训练-推理不一致消除 | HTML |
| `async-rl-nodes-2026` | 2612.39594 | Asynchronous RL Done Right: Balance the Nodes Before Bounding Staleness | 2026 | arXiv / preprint | 异步 RL 节点负载与 staleness | HTML |
| `generalized-tp-2026` | 2611.32057 | Generalized Tensor Parallelism: Powering Trillion-Parameter LLM Training at 10+ EFLOP/s | 2026 | arXiv / preprint | 万亿参数 TP/并行扩展 | API-search |
| `dmodel-2026` | 2612.15224 | DModel: Scheduling Communication-Computation Overlap for Hybrid-Parallel Foundation Model Training | 2026 | arXiv / preprint | 混合并行通信-计算重叠 | API-search |
| `composable-cp-2026` | 2612.28227 | Composable and Exact Context Parallelism for Million-Token LLM Training | 2026 | arXiv / preprint | 可组合/精确 CP | abs |
| `autosp-2026` | 2604.27089 | AutoSP: Unlocking Long-Context LLM Training Via Compiler-Based Sequence Parallelism | 2026 | arXiv / preprint | 编译器自动 SP；长上下文 | abs |
| `lightning-cp-2026` | 2612.04363 | Lightning Context Parallel | 2026 | arXiv / preprint | 低开销 CP 实现 | API-search |
| `nsp-2026` | 2609.22755 | NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism | 2026 | arXiv / preprint | 变长序列并行 | API-search |
| `basp-2026` | 2609.03151 | BASP: Communication-Efficient Batch-Aware Sequence Parallelism for LLM Training | 2026 | arXiv / preprint | 批次感知序列并行 | API-search |
| `layerwise-repacking-2026` | 2610.35989 | Layerwise Repacking: Variable-Length Hybrid-Attention Training without an Extra Redistribution Pass | 2026 | arXiv / preprint | 变长/混合注意力训练重排 | API-search |
| `fresco-2026` | 2611.11238 | FRESCO: A Novel Consistency Control for Asynchronous Pipeline Parallel Training | 2026 | arXiv / preprint | 异步流水线一致性控制 | API-search |
| `olmo-core-moe-2026` | 2611.18956 | Supercharging Olmo-core for Efficient and Scalable MoE Training | 2026 | arXiv / preprint | 开源 MoE 训练系统 | HTML |
| `expert-coupling-2026` | 2610.09372 | Expert Coupling in MoE Pretraining: Reducing All-to-All Overhead with Correlated Placement and Token Shuffling | 2026 | arXiv / preprint | 专家放置/token 重排降低 all-to-all | API-search |
| `ep-activation-compression-2026` | 2611.22215 | Communicate the Change: Efficient Expert Parallelism via Activation Compression | 2026 | arXiv / preprint | EP 激活压缩通信 | API-search |
| `kosmos-2026` | 2611.07477 | KOSMOS: Self-scheduling Persistent Kernels for Communication-Compute Overlap | 2026 | arXiv / preprint | 持久内核通信-计算重叠 | API-search |
| `fsdp-comm-2026` | 2610.38228 | The Endgame of FSDP Communication: Layout-Aware Collectives on Copy Engines, RDMA, and NVSwitch | 2026 | arXiv / preprint | FSDP 通信与 Copy Engine/RDMA/NVSwitch | API-search |
| `vescale-fsdp-2026` | 2602.22437 | veScale-FSDP: Flexible and High-Performance FSDP at Scale | 2026 | arXiv / preprint | 工业级 FSDP 实现 | API-search |
| `fcdp-2026` | 2602.06499 | FCDP: Fully Cached Data Parallel for Communication-Avoiding Large-Scale Training | 2026 | arXiv / preprint | 缓存式数据并行/通信规避 | API-search |
| `echo-4bit-tp-2026` | 2610.14277 | Echo: Error-Compensated 4-Bit Tensor-Parallel Communication for LLM Training and Inference | 2026 | arXiv / preprint | 4-bit TP 通信误差补偿 | API-search |
| `fp4-memory-traffic-2026` | 2611.39032 | Reducing Memory Traffic in FP4 LLM Training | 2026 | arXiv / preprint | FP4 训练显存流量 | API-search |
| `fp4-rare-facts-2026` | 2611.12832 | What the Loss Curve Misses: FP4 Pretraining Slows the Acquisition of Rare Facts | 2026 | arXiv / preprint | FP4 预训练长尾退化 | API-search |
| `fp4-rl-moe-2026` | 2611.04376 | Aligning Training and Rollout Policies for End-to-End FP4 RL on Mixture-of-Experts LLMs | 2026 | arXiv / preprint | FP4 MoE RL 与 rollout 对齐 | API-search |
| `prism-2026` | 2612.06953 | PRISM: Workload-Aware Autonomous Network Fault Recovery for Hyperscale AI Training Fabrics | 2026 | IEEE CLOUD 2026 / paper | 超大规模训练网络故障恢复（comment 标注 accepted） | API-search |
| `straggler-collective-2026` | 2612.27662 | Leveraging Collective Communication to Relieve Straggler Situation in Hybrid Parallel LLM Training | 2026 | arXiv / preprint | 混合并行慢卡缓解 | API-search |
| `energycal-2026` | 2610.37062 | EnergyCal: Taming Loss Spikes in Muon-Family Optimizers for Sparse MoE Training | 2026 | arXiv / preprint | Muon/MoE loss spike 治理 | HTML |
| `chopper-2025` | 2512.08242 | Chopper: A Multi-Level GPU Characterization Tool & Derived Insights Into LLM Training Inefficiency | 2025 | arXiv / preprint | 多级 GPU 剖析与训练低效归因 | API-search |
| `autohete-2025` | 2503.01890 | AutoHete: An Automatic and Efficient Heterogeneous Training System for LLMs | 2025 | arXiv / preprint | 异构集群自动训练 | abs |
| `moe-routing-2026`（可选） | 2611.32572 | Breaking Routing And Inter-device Dependencies in Mixture-of-Experts | 2026 | arXiv / preprint | MoE 路由/跨设备依赖（前沿） | API-search |
| `spike-sim-2026`（可选） | 2610.13524 | Simulating Training Spikes of Deep Neural Networks by Layer-wise Random Feature Models | 2026 | arXiv / preprint | 训练 spike 建模（方法学） | HTML |
| `decentralized-train-2026`（可选） | 2612.39911 | Scalable Decentralized Training on Heterogeneous GPU Clusters | 2026 | arXiv / preprint | 异构集群去中心化训练 | HTML |
| `infix-v1-2026`（可选） | 2611.41324 | InfiX-V1: New Progressive Training Paradigm towards Cost-Efficient Frontier Intelligence | 2026 | arXiv / preprint | 渐进式训练与成本效率 | API-search |
| `bitsparse-2026`（可选） | 2610.22256 | BitSparse: Compact Activation Storage for ReLU Feed-Forward Networks | 2026 | arXiv / preprint | 激活显存压缩 | API-search |

### B. 建议新增的非 arXiv 来源（官方文档/项目/教材/课程）

| id | url | title | authors / org | year | type | note |
| --- | --- | --- | --- | --- | --- | --- |
| `torchtitan-repo` | https://github.com/pytorch/torchtitan | pytorch/torchtitan: A PyTorch native platform for training generative AI models | PyTorch（GitHub） | 2025 | project | 官方仓库；FSDP2/TP/PP/CP/EP 的 4D 并行实现与配方 |
| `fsdp2-tutorial` | https://docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html | Getting Started with Fully Sharded Data Parallel (FSDP2) | PyTorch Team | 2025 | docs | 官方教程；`fully_shard`/DTensor 的 FSDP2 用法 |
| `deepep-repo` | https://github.com/deepseek-ai/DeepEP | deepseek-ai/DeepEP: DeepEP: an efficient expert-parallel communication library | DeepSeek-AI | 2025 | project | 官方仓库；EP all-to-all dispatch/combine（低延迟/高吞吐模式） |
| `eplb-repo` | https://github.com/deepseek-ai/EPLB | deepseek-ai/EPLB: Expert Parallelism Load Balancer | DeepSeek-AI | 2025 | project | 官方仓库；分层专家负载均衡与冗余专家放置 |
| `dualpipe-repo` | https://github.com/deepseek-ai/DualPipe | deepseek-ai/DualPipe: A bidirectional pipeline parallelism algorithm for computation-communication overlap in DeepSeek V3/R1 training. | DeepSeek-AI | 2025 | project | 官方仓库；DualPipe 双向流水线与通信重叠 |
| `nvshmem-docs` | https://developer.nvidia.com/nvshmem | NVSHMEM | NVIDIA | 2025 | docs | 官方页面；GPU-initiated 单边通信/NVSHMEM 资料入口 |
| `mlsysbook` | https://mlsysbook.ai/ | Machine Learning Systems: The AI Engineering Textbook | 页面标注 Harvard & MIT Press（作者待核验） | 2025 | book | 教材；ML 系统设计、数据、训练与部署（页面标题已核验） |
| `dlsyscourse` | https://dlsyscourse.org/ | Deep Learning Systems | CMU 10-414/714（作者/年份待核验） | 2025 | course | 课程；深度学习系统实现与自动微分/GPU 编程（页面标题已核验） |

> 仍需补的权威文档（URL 未完成核验，先标「待核验」）：NVIDIA SHARP 文档/用户指南、NVIDIA Megatron-Core 独立文档、NVIDIA Transformer Engine 文档、PyTorch `torch.distributed.checkpoint` 的异步检查点指南（已有 DCP 文档，可补具体页面）、NCCL 调优/环境变量指南、DeepSpeed-Ulysses 文档页、JAX/GSPMD 教程页。正式入库前用 `curl` 或 `scripts/verify-sources.py` 核验 URL 与标题。

## 六维建议

> 现有 `output/authoring/systems-sixdim-draft.json` 已为 `sys.train` 与 8 个主题起草 outcomes/frontier；下列建议在其基础上替换/扩充，重点是：把「现象描述」改为「可观察能力标准」；frontier 的 sources 全部落到已核验来源或本轮建议新增来源；新增 4 个主题需同时补 outcomes/frontier。来源 id 均来自 `sources.json` 或「建议新增来源」。

### 分支级 `sys.train`

**outcomes（3 条）**

| capability | standard |
| --- | --- |
| 并行与显存设计 | 能针对给定模型规模、序列长度、精度与集群拓扑，选择 DP/FSDP2/TP/PP/SP/CP/EP 组合，估算每卡显存、每步通信量、流水线气泡与所需 GPU 数，并指出瓶颈维。 |
| 效率与成本归因 | 能计算 MFU/HFU、tokens/s/GPU、时间到收敛、goodput 与每 token 成本，把损失归因到内核、通信、气泡、重算、数据供给、故障与排队，提出端到端可验证的优化。 |
| 可靠性与 RL 训练系统 | 能设计检查点/异步检查点/checkpointless、故障处置与弹性恢复，以及 rollout、权重同步、异步与 agentic RL 的资源与一致性方案，给出成本、吞吐与正确性边界。 |

**frontier（3 条）**

| title | year | kind | summary | sources |
| --- | --- | --- | --- | --- |
| 万卡训练、MoE 与 FP8/FP4 低精度 | 2025–2026 | 技术报告/预印本 | Llama 3、MegaScale、DeepSeek-V3 把万卡可靠性、细粒度 MoE/EP 与 FP8 训练推进到工业规模；2025–2026 的 FP4 研究显示精度缩放与长尾能力仍需验证。 | `llama3-2024`、`megascale`、`deepseek-v3-2024`、`precision-scaling-2024`、`fp4-rare-facts-2026` |
| 4D/自动并行与通信重叠 | 2024–2026 | 预印本/开源框架 | TorchTitan/FSDP2/DTensor 把 4D 并行带入 PyTorch 原生栈，GSPMD/Alpa 代表编译式自动分片；DeepEP、DualPipe、KOSMOS 等把 all-to-all 与计算重叠推到细粒度。 | `torchtitan-2024`、`torchtitan-repo`、`gspmd`、`alpa-2022`、`deepep-repo`、`dualpipe-repo`、`kosmos-2026` |
| 异步/Agentic RL 与超大规模可靠性 | 2025–2026 | 预印本/开源框架 | AReaL、PipelineRL、SkyRL-Agent、Agent Lightning 把异步 rollout、策略滞后与多轮 agent 训练系统化；ByteRobust/PRISM 研究万卡故障恢复与网络故障自愈。 | `areal-2025`、`pipelinelr-2025`、`skyrl-agent-2025`、`agent-lightning-2025`、`byte-robust-2025`、`prism-2026` |

### 主题级 outcomes（每主题 2 条）

| 主题 id | capability | standard |
| --- | --- | --- |
| `sys.train.parallel` | 并行维度推导 | 能写出 DP/TP/PP/SP/CP/EP 的切分对象、通信原语、每步通信量与显存节省，并说明 4D 组合的约束。 |
| `sys.train.parallel` | 组合与边界诊断 | 能按拓扑组合并行维，估算气泡、激活峰值与扩展效率，诊断 TP 小 batch、PP 微批、EP 负载不均、CP 掩码等边界。 |
| `sys.train.memory` | 显存预算推导 | 能按参数、梯度、优化器状态、激活、通信缓冲与临时工作区推导每卡峰值显存，解释 16 字节/参数基线及其变化。 |
| `sys.train.memory` | 重算、offload 与精度权衡 | 能选择全量/选择性重算、ZeRO-Offload/Infinity、FP8/FP4 与分配器策略，评估计算、PCIe 与数值稳定性代价。 |
| `sys.train.communication` | 集合通信建模 | 能推导 Ring AllReduce/AllGather/ReduceScatter/All-to-All 的每卡数据量与通信下界，区分带宽/延迟受限。 |
| `sys.train.communication` | 拓扑与重叠设计 | 能解释 NCCL 算法/协议选择、NVLS/SHARP/NVSHMEM、rail 拓扑与分桶/1F1B/持久内核重叠，判断 SM 与带宽竞争。 |
| `sys.train.frameworks` | 框架抽象映射 | 能把 Megatron-Core、DeepSpeed/ZeRO、FSDP2、TorchTitan、JAX/Pathways 的配置映射到并行、分片、通信与检查点机制。 |
| `sys.train.frameworks` | 选型与调试 | 能按模型结构、集群规模与团队熟悉度选型，并解释常见 OOM、通信瓶颈、检查点失败与确定性来源。 |
| `sys.train.cluster` | 调度与故障定量分析 | 能用 gang scheduling、拓扑放置、MTBF/MTTR、检查点间隔与写入开销估算排队、恢复损失与 goodput。 |
| `sys.train.cluster` | 检查点、弹性与容错设计 | 能设计 DCP/异步检查点/checkpointless、故障隔离、弹性重分片与状态恢复，说明一致性与 RTO 边界。 |
| `sys.train.rl-infra` | RL 资源画像与编排 | 能区分 rollout 生成与训练画像，设计 colocate/分离池、权重同步与重排、编排（verl/OpenRLHF/AReaL）并估算步时间。 |
| `sys.train.rl-infra` | 异步、Agentic 与一致性 | 能解释 policy lag、训练-推理不一致、staleness 控制、部分 rollout 与沙箱环境，设计可复现的异步/Agentic RL 系统。 |
| `sys.train.efficiency` | 指标与口径 | 能写出 MFU/HFU、tokens/s/GPU、时间到收敛、goodput 与每 token 成本公式，注明 MoE 激活参数与精度口径。 |
| `sys.train.efficiency` | 归因与容量规划 | 能把效率损失归因到内核、通信、气泡、重算、数据、故障与排队，并由 FLOPs/目标 MFU 反推 GPU 数、时间与网络需求。 |
| `sys.train.data` | 管线设计与可审计性 | 能画出清洗/去重/过滤/配比/tokenize/打包/分片管线，说明每步输入输出、质量指标、版本与可追溯元数据。 |
| `sys.train.data` | 数据供给吞吐与确定性 | 能判断数据供给是否成为瓶颈，设计多 worker/预取/分片/打包/断点续训，并用受控实验评估配比与课程。 |
| `sys.train.moe` | EP 通信与负载均衡 | 能估算 EP all-to-all 流量/延迟，设计节点受限路由、EPLB、冗余专家与容量因子，解释 DeepEP dispatch/combine 重叠。 |
| `sys.train.moe` | MoE 吞吐与正确性 | 能区分总参/激活参数 FLOPs，归因 MoE 效率损失，处理路由、负载均衡、FP8 与检查点的系统约束。 |
| `sys.train.lowprec` | 格式、缩放与字节预算 | 能区分 FP16/BF16/FP8/FP4 与缩放方案，计算显存/带宽/吞吐收益与误差预算。 |
| `sys.train.lowprec` | 低精度训练稳定性 | 能解释 per-block scaling、高精度累加、主权重与回退策略，设计低精度训练的监控与验证方案。 |
| `sys.train.longctx` | CP 实现与选择 | 能比较 Ring/all-gather/混合 CP 的通信、显存与因果掩码处理，选择 CP 度并估算百万 token 训练代价。 |
| `sys.train.longctx` | 长上下文训练配方与系统 | 能设计长上下文数据/课程、激活与重算、CP+TP/PP 组合，评估吞吐、稳定性与质量。 |
| `sys.train.obs` | 遥测与剖析 | 能设计训练指标/日志/trace 体系，使用 PyTorch Profiler/Nsight/DCGM/NCCL 调试定位内核、通信、数据与慢卡瓶颈，量化观测开销。 |
| `sys.train.obs` | 稳定性与恢复 | 能解释 loss spike/梯度异常/数值不稳定/数据顺序的影响，设计检测、检查点回滚与可复现配置。 |

### 主题级 frontier（每主题 2 条）

| 主题 id | title | year | kind | summary | sources |
| --- | --- | --- | --- | --- | --- |
| `sys.train.parallel` | 4D 与自动并行 | 2024–2026 | 预印本/开源框架/会议 | TorchTitan/FSDP2/DTensor 将 4D 并行产品化；GSPMD/Alpa 代表编译器自动分片；Generalized TP 探索万亿参数扩展。 | `torchtitan-2024`、`torchtitan-repo`、`fsdp2-tutorial`、`gspmd`、`alpa-2022`、`generalized-tp-2026` |
| `sys.train.parallel` | 长上下文 CP 与 MoE EP | 2024–2026 | 预印本/技术报告 | CP 从 Ring/Ulysses 发展到百万 token 可组合 CP、AutoSP、Lightning CP；MoE EP 用 DeepEP/EPLB 解决 all-to-all 与负载均衡。 | `context-parallel-2024`、`composable-cp-2026`、`autosp-2026`、`deepseek-v3-2024`、`deepep-repo`、`eplb-repo` |
| `sys.train.memory` | FP8/FP4 训练与精度缩放 | 2024–2026 | 技术报告/预印本 | DeepSeek-V3 展示 FP8 + per-block scaling 的工业可行性；Scaling Laws for Precision 给出精度-规模-数据权衡；FP4 预训练仍需验证长尾能力。 | `deepseek-v3-2024`、`fp8-formats`、`fp8-lm-2023`、`precision-scaling-2024`、`fp4-rare-facts-2026` |
| `sys.train.memory` | 激活重计算与层级 offload | 2023–2026 | 同行评议/预印本 | 选择性重计算与 √L 检查点、ZeRO-Offload/Infinity 构成「算力/PCIe 换显存」谱系；新工作探索激活压缩与异步 offload。 | `selective-activation-recompute`、`sublinear-memory`、`zero-offload`、`zero-infinity`、`bitsparse-2026` |
| `sys.train.communication` | 超节点/NVLS/NVSHMEM 与低延迟 all-to-all | 2025–2026 | 官方文档/预印本/开源 | NCCL 的 NVLS/SHARP、NVSHMEM 单边通信与 DeepEP 把网内计算/设备侧通信带入训练；持久内核与 Copy Engine 优化成为新战场。 | `nccl-docs`、`nvshmem-docs`、`deepep-repo`、`kosmos-2026`、`fsdp-comm-2026` |
| `sys.train.communication` | 通信压缩与低精度同步 | 2023–2026 | 预印本 | ZeRO++ 的层级分片/量化、4-bit TP 误差补偿与 EP 激活压缩在带宽受限时带来收益，但误差与收敛风险需逐项验证。 | `zero-pp`、`echo-4bit-tp-2026`、`ep-activation-compression-2026`、`zero` |
| `sys.train.frameworks` | PyTorch 原生 4D：FSDP2/DTensor/TorchTitan | 2024–2026 | 预印本/官方文档/开源 | FSDP2 用 per-parameter DTensor 分片替代 FSDP1 包装器；TorchTitan 给出 TP/PP/CP/FSDP2 的端到端预训练方案。 | `torchtitan-2024`、`torchtitan-repo`、`pytorch-fsdp-docs`、`fsdp2-tutorial`、`vescale-fsdp-2026` |
| `sys.train.frameworks` | 手工 4D vs 编译式自动分片 | 2022–2026 | 会议/预印本/官方文档 | Megatron-Core 以显式配置追求 MFU，GSPMD/Pathways/Alpa 以编译器传播分片或搜索执行计划；实际系统常混合。 | `megatron-lm-repo`、`gspmd`、`pathways`、`alpa-2022`、`jax-docs` |
| `sys.train.cluster` | 万卡故障治理与 checkpointless/快速恢复 | 2024–2026 | 技术报告/预印本/会议 | Llama 3/MegaScale 披露硬件故障频繁；ByteRobust/PRISM 研究容错训练基础设施与网络故障自愈；checkpointless/热备降低恢复开销。 | `llama3-2024`、`megascale`、`byte-robust-2025`、`prism-2026`、`straggler-collective-2026` |
| `sys.train.cluster` | 分布式检查点、弹性与异步训练 | 2024–2026 | 官方文档/预印本 | DCP 按 shard 并行读写；TorchElastic rendezvous 重建；FRESCO 等探索异步流水线一致性；弹性重分片成本仍高。 | `pytorch-dcp-docs`、`pytorch-elastic-docs`、`fresco-2026`、`async-rl-nodes-2026` |
| `sys.train.rl-infra` | 异步 RL 系统与 off-policy 控制 | 2025–2026 | 预印本/开源 | AReaL、PipelineRL 把 rollout/训练解耦与流水线化；AReaL/PipelineRL/Async RL Done Right 研究 staleness、节点平衡与权重同步。 | `areal-2025`、`pipelinelr-2025`、`async-rl-nodes-2026`、`verl-2024` |
| `sys.train.rl-infra` | Agentic RL 训练系统与训练-推理对齐 | 2025–2026 | 预印本/开源 | Agent Lightning、SkyRL-Agent 支持多轮工具/环境交互；IsoExec 研究消除训练-推理不一致（模板/logprob/MoE routing/精度）。 | `agent-lightning-2025`、`skyrl-agent-2025`、`isoexec-2026`、`deepseek-r1-2025` |
| `sys.train.efficiency` | MFU/Goodput 与故障感知容量规划 | 2024–2026 | 技术报告/会议/标准 | MFU 只衡量计算效率；goodput 纳入故障、恢复、排队与检查点；Llama 3/MegaScale/ByteRobust 给出工程实践，MLPerf 强调时间到收敛。 | `llama3-2024`、`megascale`、`byte-robust-2025`、`mlperf-training` |
| `sys.train.efficiency` | 低精度与 MoE 的效率口径 | 2024–2026 | 技术报告/预印本/标准 | MoE 按激活参数/路由 token 计 FLOPs，低精度按实际峰值精度计 MFU/HFU；报告必须披露口径，避免虚高吞吐。 | `deepseek-v3-2024`、`precision-scaling-2024`、`moe-scaling-2024`、`mlperf-training` |
| `sys.train.data` | 开放语料与可复现管线（Dolma/FineWeb/DCLM） | 2024 | 同行评议/预印本 | Dolma 公开 3T token 语料与工具链；FineWeb 15T token 与过滤消融；DCLM 提供受控数据池与质量分类器基线。 | `dolma-2024`、`fineweb-2024`、`dclm-2024`、`olmo-2024` |
| `sys.train.data` | 数据配比、长上下文数据与 packing | 2024–2026 | 预印本/技术报告 | Data Mixing Laws/RegMix 把配比变成可预测/可回归问题；长上下文阶段需要长序列 packing 与 NSP/BASP 等序列并行供给。 | `mixing-laws-2024`、`regmix-2024`、`packing-2021`、`llama3-2024`、`nsp-2026`、`basp-2026` |
| `sys.train.moe` | DeepEP/EPLB 与细粒度 MoE 通信 | 2025–2026 | 开源项目/技术报告/预印本 | DeepEP 提供低延迟/高吞吐 dispatch/combine，EPLB 做分层专家负载均衡；Expert Coupling 用放置/token 重排降低 all-to-all。 | `deepep-repo`、`eplb-repo`、`deepseek-v3-2024`、`expert-coupling-2026` |
| `sys.train.moe` | MoE 负载均衡与专家放置 | 2024–2026 | 预印本/开源 | 无辅助损失偏置、冗余专家、容量因子与拓扑放置共同决定 MoE 吞吐与稳定性；Olmo-core 等开源系统提供可复现证据。 | `deepseek-moe-2024`、`moe-scaling-2024`、`upcycling-2025`、`olmo-core-moe-2026`、`eplb-repo` |
| `sys.train.lowprec` | FP8 大规模训练配方 | 2024–2025 | 技术报告/预印本 | DeepSeek-V3 的 per-block scaling/高精度累加与 FP8-LM 的渐进式 FP8 训练证明可行性，但需逐层数值验证与回退。 | `deepseek-v3-2024`、`fp8-lm-2023`、`fp8-formats` |
| `sys.train.lowprec` | FP4 训练与精度缩放 | 2025–2026 | 预印本 | FP4 通过块缩放/微缩放降低显存流量；Scaling Laws for Precision 与 FP4 预训练实验提示长尾/罕见事实退化，仍需独立复现。 | `precision-scaling-2024`、`fp4-memory-traffic-2026`、`fp4-rare-facts-2026`、`fp4-rl-moe-2026` |
| `sys.train.longctx` | 百万 token 上下文并行 | 2024–2026 | 预印本 | Context Parallelism 给出百万 token 的 CP 实现；Composable CP/AutoSP/Lightning CP 进一步优化因果掩码、变长与编译式并行。 | `context-parallel-2024`、`composable-cp-2026`、`autosp-2026`、`lightning-cp-2026` |
| `sys.train.longctx` | 长序列数据、packing 与课程 | 2024–2026 | 技术报告/预印本 | Llama 3 的长上下文 mid-training 与 packing；NSP/BASP 等变长序列并行支持长序列数据供给与训练。 | `llama3-2024`、`packing-2021`、`nsp-2026`、`basp-2026`、`layerwise-repacking-2026` |
| `sys.train.obs` | 训练可观测性与瓶颈归因 | 2025–2026 | 预印本/技术报告 | Chopper 提供多级 GPU 剖析揭示训练低效；MegaScale/Llama 3 把监控、诊断与慢卡定位作为有效算力的一部分。 | `chopper-2025`、`megascale`、`llama3-2024`、`nccl-docs` |
| `sys.train.obs` | 稳定性与 loss spike 治理 | 2023–2026 | 预印本 | Spike No More 研究预训练稳定性；EnergyCal 针对 Muon/MoE 的 loss spike；训练系统需要检测、回滚与可复现配置。 | `spike-2023`、`energycal-2026`、`spike-sim-2026`、`llama3-2024` |

> 注：上表 `sources` 均须与 `sources.json` 中的实际 id 一致；应用前请运行 `node scripts/knowledge-report.mjs` 校验引用。

### Storyline `story.sys.train` 改写建议

现有 `storylines.json` 的 `story.sys.train` 九阶段骨架（background/theory/early/bottleneck/breakthrough/divergence/mainstream/frontier/open）仍然成立，但需按 2024–2026 进展改写以下阶段与 threads：

1. **`divergence`（方法分化）**
   - 现有：「Megatron-LM 的手工 3D 并行、DeepSpeed 的 ZeRO 配置化体系、FSDP 的原生分片与 JAX/Pathways 的自动分片编译；RLHF 兴起后又分化出 rollout 与训练耦合的 RL 系统，以及异步与弹性训练路线。」
   - 建议改写为：手工 4D/5D（Megatron-Core、TorchTitan、FSDP2/DTensor）、编译式自动分片（GSPMD/Pathways/Alpa）、MoE 专家并行（DeepEP/EPLB）与低精度（FP8/FP4）成为四条并行的系统路线；RL 侧分化为 colocate 的 verl/OpenRLHF、参数重分配的 ReaL 与异步的 AReaL/PipelineRL；数据侧则分化出开放语料（Dolma/FineWeb/DCLM）与配比科学（Data Mixing Laws/RegMix）。
   - 建议 nodes：`sys.train.frameworks`、`sys.train.parallel`、`sys.train.moe`、`sys.train.lowprec`、`sys.train.rl-infra`、`sys.train.data`。

2. **`mainstream`（当前主流）**
   - 补：万卡同构集群上的 4D 并行 + FSDP2/DTensor 或 Megatron-Core + NCCL/NVLS 通信；MoE 用 EP + DeepEP/EPLB + 无辅助损失均衡；训练精度默认 BF16、FP8 逐步进入主线；检查点采用 DCP/异步检查点，监控与慢卡诊断纳入标准流程；RL 系统以 verl/OpenRLHF 为基线、异步系统开始落地。
   - 来源：`llama3-2024`、`megascale`、`deepseek-v3-2024`、`torchtitan-2024`、`verl-2024`、`openrlhf`、`byte-robust-2025`。

3. **`frontier`（前沿探索）**
   - 现有：「FP8 低精度训练、MoE 专家并行与动态负载均衡、长序列上下文并行、异步与弹性训练，以及把 rollout、奖励模型和权重同步纳入统一调度的 RL 训练系统」——方向正确但需要更新到 2024–2026 的具体对象：
     1) FP8→FP4 训练与 precision scaling laws；
     2) 细粒度 MoE + DeepEP/EPLB + 通信-计算重叠（DualPipe/KOSMOS）；
     3) 百万 token CP（Composable CP/AutoSP/Lightning CP）；
     4) 异步 RL 与 Agentic RL（AReaL/PipelineRL/SkyRL-Agent/Agent Lightning/IsoExec）；
     5) checkpointless/快速恢复与网络故障自愈（ByteRobust/PRISM）；
     6) 训练可观测性与 loss spike 治理（Chopper/EnergyCal）。
   - 建议 nodes：`sys.train.moe`、`sys.train.lowprec`、`sys.train.longctx`、`sys.train.rl-infra`、`sys.train.cluster`、`sys.train.obs`、`sys.train.efficiency`。

4. **`open`（开放问题）**
   - 现有 4 条（并行组合自动搜索、异步 RL policy lag、万卡故障/检查点/成本帕累托、低精度稳定性）保留；建议重写/补充：
     1) 自动并行/4D 配置搜索如何在 MFU、时间到收敛与可移植性间联合优化？
     2) 异步/Agentic RL 的 policy lag 与训练-推理不一致如何统一建模与校正（日志概率、MoE routing、精度）？
     3) 万卡故障率、checkpointless/快速恢复、检查点频率与成本之间的帕累托边界是什么？如何量化 goodput？
     4) FP8/FP4 在超大规模下的长尾能力/罕见事实退化如何检测与回退？precision scaling laws 是否可外推？
     5) MoE all-to-all 与专家负载均衡能否在百万卡/异构集群下保持可预测？长上下文 CP 的通信/因果掩码成本何时优于替代架构（稀疏/线性注意力）？

5. **threads（并行路线）**
   - 保留「手工 3D 并行 vs 自动分片编译」「状态分片 vs 模型并行」；改写/新增：
     - **同步同构 3D/4D vs 异步/弹性/容错**：现有 thread 偏保守，需加入 checkpointless/快速恢复、弹性 RL 与异步流水线一致性（FRESCO）进展。
     - **MoE 通信路线：TP 内联 vs EP 解耦 / all-to-all 优化**：DeepEP、EPLB、节点受限路由、DualPipe 重叠。
     - **低精度路线：FP8 vs FP4 训练**：精度缩放律、块缩放、长尾能力。
     - **RL 系统路线：同步 on-policy（verl/OpenRLHF）vs 异步 off-policy（AReaL/PipelineRL）与 Agentic RL**。
     - **数据路线：开放语料工程 vs 配比科学**：Dolma/FineWeb/DCLM vs Data Mixing Laws/RegMix。
   - 建议 thread nodes 对应：`sys.train.frameworks`/`sys.train.cluster`；`sys.train.moe`/`sys.train.parallel`；`sys.train.lowprec`/`sys.train.memory`；`sys.train.rl-infra`；`sys.train.data`。

### 岗位路径与学习路线建议（`paths.json`）

- `ai-infra` 的 `distributed-training` 阶段加入 `sys.train.moe`、`sys.train.lowprec`、`sys.train.longctx`、`sys.train.obs`；`efficiency-rl` 阶段加入 `sys.train.efficiency.goodput`（或 `efficiency`）与 `sys.train.rl-infra.agentic`。
- `pretraining` 的 `systems-eval` 阶段加入 `sys.train.lowprec`、`sys.train.obs`、`sys.train.longctx`；先修仍为 `sys.train.parallel`、`sys.train.memory`、`sys.train.frameworks`。
- `rl` 的 `agentic-rl` 阶段加入 `sys.train.rl-infra.agentic`（如不新增主题，则指向 `sys.train.rl-infra` 单元）。
- `data` 的 `pipeline-eval` 阶段在 `sys.train.data` 下补绑定 `dclm-2024`/`fineweb-2024` 等来源即可。
- 路径 `prerequisites` 需用 `scripts/recompute-path-prereqs.mjs` 重新计算闭包，保持与 `requires` 一致；新增主题的 `requires` 建议见「缺口与新增建议」，避免引入环。

## 参考课程与权威资料

### 课程与教材

| 来源 id / 名称 | 链接 | 类型 | 用途与备注 |
| --- | --- | --- | --- |
| `cs336` / `cs336-2025` | https://cs336.stanford.edu/ ；https://stanford-cs336.github.io/spring2025/ | 课程 | Stanford CS336: Language Modeling from Scratch（2025 页面标题已用 curl 核验：「Stanford CS336 \| Language Modeling from Scratch (2025)」）；覆盖从零实现语言模型、数据、训练系统与并行/性能主题，适合作为 `sys.train` 的先修/配套课程（具体讲次以课程页为准）。 |
| `mlsysbook`（建议新增） | https://mlsysbook.ai/ | 教材 | 页面标题为「Machine Learning Systems: The AI Engineering Textbook (Harvard & MIT Press)」；适合系统思维、数据/训练/部署权衡的教材级参考（作者与年份细节待核验）。 |
| `dlsyscourse`（建议新增） | https://dlsyscourse.org/ | 课程 | 页面标题为「Deep Learning Systems」；自动微分、GPU 编程与系统实现，适合补训练框架/内核基础（机构与年份待核验）。 |
| `mit-6824`（已有） | https://pdos.csail.mit.edu/6.824/ | 课程 | MIT 6.824 Distributed Systems；分布式系统/容错基础，支撑 `sys.train.cluster`。 |
| `mlperf-training`（已有） | https://mlcommons.org/benchmarks/training/ | 标准 | MLPerf Training 基准；时间到收敛、目标质量与系统配置口径，支撑 `sys.train.efficiency`。 |

### 框架、通信与硬件官方资料

| 来源 id / 名称 | 链接 | 类型 | 用途与备注 |
| --- | --- | --- | --- |
| `megatron-lm-repo`（已有） | https://github.com/NVIDIA/Megatron-LM | 项目 | Megatron-LM/Megatron-Core 源码与配置；TP/PP/CP/EP、分布式优化器与流水线调度。独立 Megatron-Core 文档 URL 待核验。 |
| `deepspeed-docs`（已有） | https://www.deepspeed.ai/ | 文档 | ZeRO/Offload/MoE/Ulysses/DeepSpeed-Chat 官方文档入口。 |
| `pytorch-fsdp-docs`（已有） | https://docs.pytorch.org/docs/stable/fsdp.html | 文档 | FSDP1 文档；注意与 FSDP2 教程区分。 |
| `fsdp2-tutorial`（建议新增） | https://docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html | 文档 | 页面标题「Getting Started with Fully Sharded Data Parallel (FSDP2)」；`fully_shard`/DTensor 的官方教程。 |
| `pytorch-dcp-docs`（已有） | https://docs.pytorch.org/docs/stable/distributed.checkpoint.html | 文档 | DCP 分布式检查点；sharded state 读写与 reshard 说明。 |
| `pytorch-elastic-docs`（已有） | https://docs.pytorch.org/docs/stable/elastic/run.html | 文档 | TorchElastic rendezvous 与 worker 集合变更。 |
| `torchtitan-repo`（建议新增） | https://github.com/pytorch/torchtitan | 项目 | PyTorch 原生 4D 并行（FSDP2/TP/PP/CP/EP）与端到端预训练配方。 |
| `deepep-repo`（建议新增） | https://github.com/deepseek-ai/DeepEP | 项目 | EP dispatch/combine 通信库；低延迟/高吞吐模式与 NVLink/RDMA 支持。 |
| `eplb-repo`（建议新增） | https://github.com/deepseek-ai/EPLB | 项目 | 专家并行负载均衡器（分层重排/冗余专家）。 |
| `dualpipe-repo`（建议新增） | https://github.com/deepseek-ai/DualPipe | 项目 | 双向流水线并行与计算-通信重叠（DeepSeek V3/R1）。 |
| `nccl-docs`（已有） | https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/ | 文档 | NCCL 集合通信、拓扑、算法/协议与环境变量。 |
| `nvshmem-docs`（建议新增） | https://developer.nvidia.com/nvshmem | 文档 | NVSHMEM 单边通信/GPU-initiated 通信入口。 |
| `cuda-guide`（已有） | https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html | 文档 | CUDA 编程与显存分配器背景。 |
| `jax-docs`（已有） | https://docs.jax.dev/en/latest/ | 文档 | jit/`shard_map`/XLA 与 SPMD 编程。 |
| `pathways`（已有） | https://arxiv.org/abs/2203.12533 | 论文 | Pathways 异步数据流/集中调度（MLSys 2022）。 |
| `gspmd`（已有） | https://arxiv.org/abs/2105.04663 | 论文 | GSPMD 自动分片（XLA 编译器 pass）。 |
| `mlsys`（待核验） | https://mlsys.org/ | 会议 | MLSys 会议页面（当前页面标题显示 MLSys 2027，历史年份页面需另核验）；用于查 MLSys 论文 venue。 |
| NVIDIA SHARP / Transformer Engine 文档 | 待核验 | 文档 | SHARP 网内归约与 TE FP8 训练；本轮未拿到稳定官方 URL，正式引用前必须核验。 |
| Megatron-Core 独立文档 | 待核验 | 文档 | 补充 Megatron-Core 配置/并行/FP8 的官方说明；本轮未核验 URL。 |

> 说明：`cs336`/`cs336-2025`、`mlsysbook`、`dlsyscourse`、`torchtitan-repo`、`fsdp2-tutorial`、`deepep-repo`、`eplb-repo`、`dualpipe-repo`、`nvshmem-docs` 的页面标题/可达性已在 2026-12-25 用 `curl` 核验（HTTP 200）；其余标「已有」的在 `sources.json` 中已有 `verified` 记录。会议页 `www.usenix.org` 在本轮出现连接超时，NSDI 2025 MegaScale 页面 URL 未核验，正文暂用 arXiv URL。

## 检索与验证记录

### 实际执行的主要检索关键词

- `python3 scripts/arxiv.py search ... --max 15 --sort date`（首轮，未加引号）：
  - `LLM training system parallelism`、`expert parallelism MoE training`、`long context training sequence parallelism`、`FP8 FP4 low precision training`、`checkpointless fault tolerant training`
  - 结果：日期排序返回 2026-12-24 最新投稿，多为不相关领域论文；说明不加引号的宽泛词查询在该 helper 下召回不可靠，后续改用引号/字段查询。
- `python3 scripts/arxiv.py search`（加引号/字段，`--sort date`）：
  - `all:"tensor parallelism" AND all:training`
  - `all:"pipeline parallelism" AND all:LLM`
  - `all:"context parallelism"`
  - `all:"sequence parallelism" AND all:training`
  - `all:"fully sharded data parallel"`
  - `all:"activation checkpointing" AND all:LLM`
  - `all:FP8 AND all:training AND all:LLM`
  - `all:FP4 AND all:training`
  - `all:"expert parallelism" AND all:training`
  - `abs:"sequence parallelism" AND abs:training`
  - `ti:"Alpa" AND ti:"Parallelism"`（返回 2201.12023）
  - `ti:"GSPMD"`（返回 2105.04663）
  - `ti:"AReaL"`、`ti:"ReaLHF"`、`ti:"Agent Lightning"`（此三次触发 429，未返回）
- arXiv HTML 搜索页（`https://arxiv.org/search/?query=...&searchtype=all&order=-announced_date_first&size=25`）：
  - `ReaLHF`（返回 2406.14088）
  - `Llama 4 herd`、`Llama 4`（未返回明确匹配）
  - `PipelineRL`（返回 2509.19128）
  - `SkyRL`（返回 2511.16108、2612.27534）
  - `ByteRobust`（返回 2509.16293、2511.16108 等）
  - `checkpointless LLM training`、`checkpointless`（无结果/很少）
  - `DeepEP expert parallel`（返回 2611.18956、2611.13188、2611.11857、2611.07477 等）
  - `training observability LLM`（返回 2612.39594 等）
  - `loss spike large language model training`（返回 2610.37062、2610.13524 等）
  - `elastic training LLM`、`expert parallelism training`（返回 2612.39911、2611.11857 等）

### 验证结果汇总

- `python3 scripts/arxiv.py ids`：成功批量核对 **31 个**编号（全部返回；含 `1909.08053` Megatron-LM、`2104.04473` Megatron-SC、`1910.02054` ZeRO、`2101.06840` ZeRO-Offload、`2104.07857` ZeRO-Infinity、`2306.10209` ZeRO++、`2304.11277` FSDP、`1811.06965` GPipe、`1806.03377` PipeDream、`2006.16668` GShard、`2101.03961` Switch、`2201.05596` DeepSpeed-MoE、`2309.14509` Ulysses、`2310.01889` Ring Attention、`2205.05198` Selective Recompute、`1604.06174` Sublinear Memory、`2203.12533` Pathways、`2204.02311` PaLM、`2205.01068` OPT、`2412.19437` DeepSeek-V3、`2407.21783` Llama 3、`2402.15627` MegaScale、`2405.04434` DeepSeek-V2、`2409.19256` HybridFlow、`2405.11143` OpenRLHF、`2410.06511` TorchTitan、`2504.02263` MegaScale-Infer、`2501.12948` DeepSeek-R1 等）。注意：该批中 `2201.12086` 实为 BLIP、`2102.08356` 为 Kagome 超导论文，均不是 Alpa/GSPMD；已用 HTML 搜索找到 Alpa=`2201.12023`、GSPMD=`2105.04663`。
- `scripts/arxiv.py ids` 第二批（含 2505.24298、2406.14088、2508.03680、2406.11794 等）：因 429 失败，未获得结果；相关条目改用 HTML/abs 或仓库元数据核验。
- arXiv abs 页元数据核验：共请求 15 个，**12 个成功**（2401.10241、2411.01783、2310.18313、2503.14476、2502.03009、2402.07871、2503.01890、2505.24298、2508.03680、2406.14088、2604.27089、2612.28227）；2 个编号猜错（2504.19191 实为 *WuNeng: Hybrid State with Attention*，2305.13194 实为 *SEAHORSE*，已弃用）；1 个超时（2411.04330，沿用仓库 verified 记录）。本轮纠正了凭记忆的 Alpa/GSPMD/ReaLHF/Sequence Parallelism 编号错误，未把错误编号写入建议。
- HTML 搜索返回并采用的新编号：`2406.14088`（ReaL）、`2509.19128`（PipelineRL）、`2511.16108`（SkyRL-Agent）、`2509.16293`（Robust LLM Training Infrastructure at ByteDance）、`2612.27534`（IsoExec）、`2612.39594`（Async RL Done Right）、`2610.37062`（EnergyCal）、`2610.13524`（Simulating Training Spikes）、`2612.39911`（Scalable Decentralized Training）、`2611.18956`（Olmo-core MoE）、`2611.07477`（KOSMOS）等；其余 2026 条目来自 `scripts/arxiv.py search --sort date` 的实际返回（标注 `API-search`）。
- 官方页面核验（curl，HTTP 200）：`github.com/pytorch/torchtitan`、`github.com/deepseek-ai/DeepEP`、`github.com/deepseek-ai/EPLB`、`github.com/deepseek-ai/DualPipe`、`docs.pytorch.org/tutorials/intermediate/FSDP_tutorial.html`、`developer.nvidia.com/nvshmem`、`stanford-cs336.github.io/spring2025/`、`mlsysbook.ai/`、`dlsyscourse.org/`。404/变更：旧 FSDP2 教程 URL 404、`distributed.fsdp.fully_shard.html` 重定向、NVSHMEM 旧版 user-guide URL 404、CS336 spring2026 404、NSDI 2025 MegaScale presentation URL 404/超时。
- 仍需核验（正文已标「待核验」）：
  - Llama 4 技术报告的准确 arXiv 编号与标题（本轮 HTML 搜索未得到直接匹配，未写入文献表）；
  - MegaScale NSDI 2025 官方 page URL、Megatron-Core 文档 URL、NVIDIA SHARP/Transformer Engine 官方 URL；
  - 各报告中的具体数字：Llama 3 故障次数/GPU 规模、MegaScale MFU、DeepSeek-V3 训练 token/参数量细节、ZeRO-Offload/Infinity 加速比等；
  - 2026 预印本的会议接收状态与独立复现结论；`ByteRobust` 是否为 2509.16293 的正式系统名；`DualPipe`/`DeepGEMM`/`FlashMLA` 是否有独立论文（本轮未核验）；
  - `core.pretrain.midtrain` 等跨领域来源在本笔记中不作为 source id 使用（仅作交叉主题引用）。

> 结论：本轮已能支撑 `sys.train` 2024–2026 的最小可信扩展（4 个新主题 + 5 个新单元 + 约 45 条新来源候选）；在正式修改 `systems.json`/`sources.json` 前，建议先对 D2 中 `API-search`/`HTML` 条目补跑一次 `scripts/arxiv.py ids` 或 `verify-sources.py`，并按知识校验脚本复跑先修/来源引用检查。
