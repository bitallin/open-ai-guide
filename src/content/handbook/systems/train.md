---
uid: sys.train
kind: branch
title: 大模型训练系统
description: 从数据/张量/流水线/序列/专家并行与显存管理，到集合通信、训练框架、集群容错与检查点、RL rollout 系统、MFU 与数据管线，建立把模型和算力拆分到万卡集群并稳定跑完训练的系统模型。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

当模型参数量从十亿增长到数千亿、训练 token 从千亿增长到数十万亿，单卡既放不下也跑不完。训练系统必须回答：**如何把参数、梯度、优化器状态、激活与数据切分到成千上万张 GPU 上，同时在显存、通信、计算与故障之间取得可接受的有效利用率？** 这不是“多买卡”能解决的问题：如果并行切分不当，跨节点通信会吃掉大部分时间；如果显存规划失误，一个 70B 模型就会因激活或优化器状态而 OOM；如果检查点与故障恢复设计不好，万卡集群的步时间会被频繁的停顿和重启吞噬。

训练系统的核心矛盾是 **规模扩展与单卡资源、通信成本、系统可靠性之间的张力**。一条主线是“切”：数据并行切数据流，张量并行切单层矩阵，流水线并行切层，序列并行切上下文，专家并行切 MoE 专家；另一条主线是“省”：混合精度、低精度、激活重计算、offload、通信压缩；第三条主线是“稳”：集合通信与重叠、集群调度与拓扑放置、故障检测与恢复、检查点与弹性训练。三者相互制约——省显存会增加计算或通信，切分越细通信越频繁，容错越好检查点开销越大。

学完本方向，读者应能：给定模型规模、序列长度、精度与集群拓扑，估算每卡显存、每步 FLOPs 与通信量，选择 DP/TP/PP/SP/EP 组合；计算 MFU、时间到收敛与每 token 成本，并知道损失来自哪里；解释并比较 Megatron-LM、DeepSpeed/ZeRO、FSDP 与 JAX/Pathways 的机制；设计检查点、故障恢复与弹性策略；理解 RL 训练中 rollout、权重同步与策略滞后的系统问题；以及判断数据管线是否会拖慢训练。

## 知识树：十个模块的分工

本方向现有 10 个主题，按“切分 → MoE 系统 → 显存 → 长上下文 → 通信 → 框架 → 集群 → RL 系统 → 效率 → 数据”组织：

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="train-map-title train-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="train-map-title">训练方向十个模块的分组关系</title>
<desc id="train-map-desc">上行是在模型与资源层面切分：并行策略、MoE 训练、显存管理、长上下文；中行是通信、框架、集群与 RL 系统；下行是效率度量与数据管线。</desc>
<defs><marker id="train-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="12" y="20" width="152" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="24" y="44">1 并行策略</text><text x="24" y="64" font-size="10" fill="#586779">DP · TP · PP · SP/CP · EP</text>
<rect x="184" y="20" width="152" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="196" y="44">2 MoE 训练系统</text><text x="196" y="64" font-size="10" fill="#586779">comm · balance · kernels</text>
<rect x="356" y="20" width="152" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="368" y="44">3 显存管理</text><text x="368" y="64" font-size="10" fill="#586779">混合精度 · 重计算 · offload</text>
<rect x="528" y="20" width="180" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="540" y="44">4 长上下文训练</text><text x="540" y="64" font-size="10" fill="#586779">CP · 显存 · 课程 · 成本</text>
<rect x="12" y="100" width="168" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="24" y="124">5 集合通信与重叠</text><text x="24" y="144" font-size="10" fill="#586779">Collectives · NCCL · 压缩</text>
<rect x="200" y="100" width="152" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="212" y="124">6 训练框架</text><text x="212" y="144" font-size="10" fill="#586779">Megatron · DeepSpeed</text>
<rect x="372" y="100" width="164" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="384" y="124">7 集群、容错与检查点</text><text x="384" y="144" font-size="10" fill="#586779">调度 · 故障 · 恢复 · 弹性</text>
<rect x="556" y="100" width="152" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="568" y="124">8 RL 训练系统</text><text x="568" y="144" font-size="10" fill="#586779">rollout · 权重同步</text>
<rect x="150" y="180" width="190" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="162" y="202">9 吞吐、MFU 与成本</text><text x="162" y="220" font-size="10" fill="#586779">MFU · goodput · 容量规划</text>
<rect x="380" y="180" width="190" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="392" y="202">10 数据预处理与加载</text><text x="392" y="220" font-size="10" fill="#586779">清洗 · 配比 · packing · 流式</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#train-map-arr)">
<path d="M164 49 H182"/><path d="M336 49 H354"/><path d="M508 49 H526"/><path d="M180 129 H198"/><path d="M352 129 H370"/><path d="M536 129 H554"/>
<path d="M245 178 V80"/><path d="M475 178 V80"/>
</g>
</svg>
<figcaption>图 1：并行、MoE、显存、长上下文决定“切得开、放得下”；通信、框架、集群与 RL 系统把切分落到工程；效率与数据是端到端度量与供给。</figcaption>
</figure>

1. [并行策略](topic:sys.train.parallel)——DP/FSDP、TP、PP、SP/CP、EP 的切分对象、通信原语与适用条件。回答“模型放不下、算力不够时沿哪个维度切，代价是什么”。
2. [混合专家（MoE）训练系统](topic:sys.train.moe)——专家并行与 all-to-all（DeepEP）、负载均衡/EPLB 与专家放置、grouped GEMM/token 置换/路由重放、4D 组合与 FP8 MoE 训练。回答“稀疏专家如何放进集群并保持吞吐与稳定”。
3. [显存管理与重计算](topic:sys.train.memory)——混合精度与优化器状态、激活检查点与选择性重计算、CPU/NVMe offload、显存分配与碎片。回答“每卡显存被什么占满，如何用算力/带宽换显存”。
4. [长上下文训练系统](topic:sys.train.longctx)——上下文并行（Ring/Ulysses/CP）、长序列激活与重计算、长上下文数据/packing/课程、含 L² 项的成本核算。回答“百万 token 序列如何并行、放得下、训得动”。
5. [集合通信与重叠](topic:sys.train.communication)——AllReduce/AllGather/ReduceScatter/All-to-All 的算法与通信量、NCCL/NVLS/SHARP/NVSHMEM、计算-通信重叠、拓扑感知调度、通信压缩。回答“多卡同步到底搬了多少字节，如何隐藏”。
6. [训练框架](topic:sys.train.frameworks)——Megatron-LM/Core、DeepSpeed/ZeRO、PyTorch FSDP/FSDP2 与 JAX/Pathways、TorchTitan 的抽象、配置与调试。回答“这些并行与显存机制在工程框架中如何组合”。
7. [集群调度、容错与检查点](topic:sys.train.cluster)——gang scheduling 与拓扑放置、故障/慢卡/长尾、分布式检查点、checkpointless 与快速恢复、弹性与异步训练。回答“万卡作业如何排队、出错、恢复与扩缩”。
8. [RL 训练系统与 Rollout](topic:sys.train.rl-infra)——rollout 生成与推理引擎、训练/推理权重同步与重排、verl/OpenRLHF/AReaL 编排、异步 rollout 与策略滞后、Agentic RL 训练。回答“生成与训练两种负载如何共用一个集群”。
9. [吞吐、MFU 与成本](topic:sys.train.efficiency)——MFU 与有效算力、goodput/时间到训练/成本、常见效率优化、容量规划与扩展效率。回答“训练到底跑得多快、为什么快、要花多少钱”。
10. [数据预处理与加载系统](topic:sys.train.data)——清洗/去重/过滤管线、数据配比与课程、tokenize/打包/分片、流式加载与确定性。回答“GPU 在等数据时，数据管线哪一步掉队”。

十个模块的关系不是“十个框架名词”：并行、MoE 与长上下文决定“切得开”，显存决定“放得下”，通信决定“算得快”，框架把三者工程化，集群把单作业放大到万卡并处理故障，RL 系统把推理生成引入训练回路，效率提供统一的度量与归因，数据管线保证供给。同一知识点保持唯一归属：切分方式在主题 1，MoE 的 EP/负载均衡/内核在主题 2，显存/重计算/offload 在主题 3，CP 与长序列显存/数据/成本在主题 4，通信算法/NCCL 传输层/重叠在主题 5，框架配置与 API 在主题 6，调度/故障/检查点/弹性在主题 7，RL rollout/权重同步/异步/Agentic 在主题 8，MFU/goodput/成本/容量在主题 9，数据管线与打包在主题 10。硬件参数（HBM、互联带宽、算力峰值）来自 [AI 计算与硬件基础](branch:sys.hw)，推理侧的 KV cache 与引擎属于 [大模型推理系统](branch:sys.inf)，本方向只讲训练如何使用它们。

## 技术演进：从单卡反传到万卡集群与 RL 训练回路

早期分布式训练以数据并行与参数服务器为主：Horovod（2018）把 Ring-AllReduce 数据并行工程化，使多卡梯度同步接近网络带宽上限；但每个副本仍保存完整的优化器状态与参数。模型继续增大后，单层放不下：Megatron-LM（2019）用张量并行切分线性层与注意力头，GPipe（2018）与 PipeDream 用流水线并行按层切分并以微批填充气泡；随后 Megatron 在 SC21 系统化 3D 并行（DP×TP×PP）并训练万亿参数模型。

显存墙催生了 ZeRO（2020）与 FSDP（2023）：把优化器状态、梯度与参数分片到数据并行 rank，用 AllGather/ReduceScatter 换取每卡显存下降；ZeRO-Offload/Infinity 把状态进一步搬到 CPU/NVMe，ZeRO++ 用层级分片与量化降低跨节点流量。激活方面，激活检查点与选择性重计算（MLSys 2023）以一次前向换取显存，序列并行在归一化/Dropout 处沿序列维切分以消除 TP 复制。长序列训练进一步出现 Ring Attention（ICLR 2024）与 DeepSpeed-Ulysses 等上下文并行方案；MoE 模型则引入专家并行与 all-to-all 路由，DeepSeek-V3（2024）用细粒度专家、无辅助损失负载均衡、FP8 训练与通信重叠训练 671B 参数模型。

框架层面，Megatron-LM/Core 强调手工 3D/4D 并行与极限 MFU，DeepSpeed 以 ZeRO 配置化降低门槛，PyTorch FSDP 与 DCP 将分片与分布式检查点纳入原生生态，JAX/Pathways 与 GSPMD 走编译式 SPMD/自动分片路线。集群层面，MegaScale 与 Llama 3（RoCE 集群 24K H100、405B 预训练至多 16K 卡）等报告显示：万卡训练的故障、慢卡、网络拥塞与检查点开销是常态，必须用自动化健康检查、拓扑诊断、分布式检查点与恢复流程维持有效算力。

2024–2026 年新增两条系统主线。其一是 **MoE 与长上下文训练**：DeepSeek-V3 的细粒度专家、无辅助损失均衡、FP8 与通信重叠，以及 DeepEP/EPLB/DualPipe 把 MoE 系统工程化；Ring/Ulysses 之后的 Composable CP、Lightning CP、AutoSP 与可变长序列并行把长上下文训练推向百万 token。其二是 **RL 训练系统**：RLHF 与 RLVR 把推理引擎（vLLM/SGLang）放进训练回路做 rollout，训练与生成两种负载在显存、算力与并行布局上差异巨大。verl（HybridFlow）与 OpenRLHF 用单控制器/多角色编排把 actor、critic、reward、reference 与推理引擎组合起来；权重同步需要在训练并行（FSDP/TP/PP）与推理并行（TP/EP）之间重排，异步 rollout 则用 policy lag 换吞吐，必须用版本化、重要性采样或裁剪控制偏差。数据侧，Dolma（2024）等开放语料把清洗/去重/配比管线与标签公开可审计；流式分片格式（WebDataset/MosaicML Streaming）支撑大规模训练的确定性续训。完整脉络见 [大模型训练系统演进主线](story:sys.train)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [计算机网络](topic:fnd.eng.networks)（带宽、延迟、拓扑与协议）、[Transformer 与注意力](topic:core.arch.attention)（张量形状、注意力与 MLP 结构）、[操作系统](topic:fnd.eng.os)（进程、内存、I/O 与调度）与 [深度学习训练](topic:fnd.dl.training)（反向传播、优化器与批大小）；[PyTorch](topic:fnd.dl.pytorch) 支撑框架与图执行。跨方向关系如下：

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [AI 计算与硬件基础](branch:sys.hw) | 先修 | GPU、互联与存储参数；本方向用它们做显存/通信/效率估算 |
| [预训练与数据](topic:core.pretrain.optim) / [缩放律](topic:core.pretrain.scaling) | 算法接口 | 优化器、批大小、数据配比与算力需求；本方向负责系统兑现 |
| [强化学习与大模型强化学习](topic:core.rl.llm-rl) | 算法接口 | RL 目标、优势估计与采样；本方向负责 rollout、权重同步与编排 |
| [推理系统](branch:sys.inf) | 复用 | RL rollout 复用推理引擎与 KV cache；本方向只讲其在训练回路中的角色 |
| [Agent Infra](branch:agt.infra) | 关联 | 沙箱、任务调度与多租户；本方向聚焦模型训练集群 |
| [数据工程与评估](topic:ev.res.repro) | 关联 | 可复现实验、数据与结果审计；本方向负责管线与确定性 |

岗位路径上，本方向是 **大模型预训练工程师**（并行、显存、框架、集群、数据）、**AI Infra 工程师**（集群、通信、效率、容错）、**RL 工程师**（RL rollout 系统）与 **数据工程师**（数据管线）的核心，也是后训练、推理与多模态岗位的先修。具体阶段与掌握标准见 [预训练岗位路径](path:pretraining)、[AI Infra 岗位路径](path:ai-infra) 与 [强化学习岗位路径](path:rl)。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 并行 → 2 显存 → 3 通信 → 4 框架 → 5 集群 → 6 RL 系统 → 7 效率 → 8 数据。每个主题完成至少一个手算：70B 模型在 8 卡/64 卡上的显存分解；TP=8 每层 AllReduce 的字节数；PP 的气泡比例；AllReduce Ring 的流量；MFU 与 GPU 小时成本；检查点间隔与恢复损失；数据管线所需 tokens/s。

**路线 B（有训练经验）。** 从“为什么 OOM”“为什么 MFU 只有 35%”“为什么扩到 1000 卡不加速”三个问题切入，分别回看显存、效率与通信/集群主题；再用框架章节把配置项与底层机制对上，最后读 RL 系统与数据管线。

**路线 C（研究/ 平台架构）。** 精读并行通信量、显存模型、流水线调度与 MFU 归因的推导，选读 Megatron-LM、ZeRO、FSDP、MegaScale、Llama 3、DeepSeek-V3 与 verl 的原始报告，核对模型规模、集群配置、精度、并行组合与基准口径；对“线性扩展”“零开销”“新并行方式”的宣称做定量反驳。

可观察学习成果：① **显存与通信计算**：能按参数量、精度、并行度写出每卡显存与每步通信量公式；② **并行设计**：能在给定拓扑与模型结构下选择 DP/TP/PP/SP/EP 组合并解释气泡与瓶颈；③ **框架与集群**：能读懂 Megatron/DeepSpeed/FSDP 配置并设计检查点/恢复/容错方案；④ **效率与成本**：能计算 MFU、扩展效率、时间到收敛与每 token 成本并归因；⑤ **RL 与数据**：能解释 rollout/权重同步/策略滞后，判断数据管线与确定性是否达标。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：10 主题 46 单元通过 `requires/related` 与单元 `order` 连接；主题页给单元分工，本页只做综合导航。
- **Technology Evolution**：九阶段主线覆盖 Horovod/数据并行 → Megatron/GPipe → ZeRO/FSDP/重计算 → 万卡集群 → 3D/4D 并行与 MoE → 长上下文 CP 与 RL 系统 → 当前主流（Megatron/DeepSpeed/FSDP/TorchTitan + 分布式检查点）→ 异步/弹性/低精度 → 开放问题；另设“手工 3D 并行 vs 自动分片”“状态分片 vs 模型并行”“同步同构 vs 异步弹性”等并行路线。
- **Prerequisite Graph**：硬先修来自 `domains/systems.json`（如 parallel 需 networks/attention，memory 需 parallel/training，communication 需 networks/accelerators/parallel，framework 需 parallel/memory/communication，rl-infra 需 parallel/engine）；页面自动展示传递闭包与跨域依赖。
- **Learning Roadmap**：主题页给方向内拓扑顺序与岗位路径；路径页标注核心/进阶/前沿阶段与掌握标准；本文给出 A/B/C 三条路线。
- **Learning Outcomes**：每个主题 2–3 条“能力—标准”，单元“学完应能”和自测对齐；方向成果强调显存/通信计算、并行设计、框架与集群、效率归因。
- **Research Frontier**：每个主题列出 2024+ 代表工作与开放问题；当前活跃方向包括 4D 并行与自动分片、MoE 专家并行与 all-to-all、FP8/FP4 低精度训练、长上下文序列并行、万卡故障/慢卡与检查点、异步 RL rollout 与权重同步、数据配比与流式管线（[MegaScale](source:megascale)、[Llama 3](source:llama3-2024)、[DeepSeek-V3](source:deepseek-v3-2024)、[HybridFlow/verl](source:verl-2024)、[Dolma](source:dolma-2024)）。**争议焦点**：MFU 高是否等于单位算力收益高；异步/弹性训练的收敛与一致性代价；自动并行能否在超大模型上追上手调；数据质量与配比如何在小规模实验中可靠外推。

## 单元阅读顺序与检查方式

方向内建议顺序：并行 → MoE 系统 → 显存 → 长上下文 → 通信 → 框架 → 集群 → RL 系统 → 效率 → 数据。AI Infra 岗位应完整学习并在集群、通信与效率上深入；预训练岗位侧重并行、显存、框架与数据；RL 岗位应精读主题 8 并与 [推理系统](branch:sys.inf) 的 KV 与批处理交叉；数据岗位应精读主题 10 与 [预训练数据](topic:core.pretrain.sources)。

检查方式：① 每个主题的自测题与手算例独立完成；② 给一个模型/集群配置，写出显存、通信、气泡、MFU 与成本估算；③ 用一次真实或假设的 OOM/慢步/扩缩失败做故障树分析；④ 随机选一个单元，向下解释先修、向上说明所属主题与演进阶段；⑤ 给出反例（如“分片越多越好”“通信可完全隐藏”“把 MoE 总参当激活参算 FLOPs”），并写出正确推导。完成本方向后，读者应能把“训练配方”翻译为并行配置、显存预算、通信模式、故障假设与成本模型。
