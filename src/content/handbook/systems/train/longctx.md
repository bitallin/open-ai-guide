---
uid: sys.train.longctx
kind: topic
title: 长上下文训练系统
description: 围绕 128K 到百万 token 的长上下文训练，串联上下文并行实现、激活重计算与显存、packing/长度课程与评测、以及含注意力平方项的吞吐与成本口径，给出四单元知识地图与学习路线。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

把上下文从 4K 拉到 128K 乃至百万 token，训练系统被四组约束同时牵制：**序列怎么切到多卡**（CP 实现与因果负载均衡）、**显存怎么放得下**（注意力中间量、KV 分片、重计算与 CP+PP 耦合）、**数据怎么供给**（长文档 packing、掩码、长度课程与评测）、**代价怎么算清**（$6N$ 之外的注意力 $L^2$ 项、通信、重算与 MFU/HFU/goodput）。任一维选错都会 OOM、步时间失控、短序列回退或成本超支。

学完应能：① 比较 Ring、all-gather KV、Ulysses 与混合 CP，按序列长度、头数与拓扑选 CP 度；② 估算激活、KV 与重计算峰值并反推最大序列长度；③ 设计 packing/掩码/长度课程与回退检测；④ 核算含 $L^2$ 项的训练 FLOPs、MFU 与每有效 token 成本。本模块只讲长上下文**训练系统**；位置编码与 mid-training 算法归 [位置编码与外推](topic:core.arch.position) 与 [持续预训练与 Mid-training](topic:core.pretrain.midtrain)，推理侧归 [大模型推理系统](branch:sys.inf)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 职责任务 |
| --- | --- | --- |
| 1 | [上下文并行实现与选择](unit:sys.train.longctx.cp) | 通信/显存公式、$c/(r+1)$ 判据、ZigZag、CP 度与 TP/PP/GQA 约束 |
| 2 | [长序列激活、重计算与显存](unit:sys.train.longctx.memory) | FlashAttention、逐层/$\sqrt{L}$/选择性重算、KV 缓冲、CP+PP 峰值、容量反推 |
| 3 | [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum) | packing/掩码、有效长度配比、长度课程、回退检测、流式加载与续训 |
| 4 | [长上下文吞吐与成本核算](unit:sys.train.longctx.throughput) | $F=6N+2LhS$、MFU/HFU/goodput、长度—成本曲线、GPU 需求与报告口径 |

<figure class="theory-figure">
<svg viewBox="0 0 660 72" role="img" aria-labelledby="lc-map-title lc-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="lc-map-title">长上下文训练系统四单元</title>
<desc id="lc-map-desc">四单元依次衔接，共享显存、通信与数据约束。</desc>
<defs><marker id="lc-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="4" y="10" width="150" height="38" rx="7" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="15" y="34">1 CP 实现与选择</text>
<rect x="172" y="10" width="150" height="38" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="183" y="34">2 激活、重算与显存</text>
<rect x="340" y="10" width="150" height="38" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="351" y="34">3 数据、课程与评测</text>
<rect x="508" y="10" width="148" height="38" rx="7" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="519" y="34">4 吞吐与成本</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#lc-a)">
<path d="M154 29 H170"/><path d="M322 29 H338"/><path d="M490 29 H506"/>
</g>
</svg>
<figcaption>图 1：四单元依次解决 CP、显存、数据课程与吞吐成本，共享显存、通信与数据约束。</figcaption>
</figure>

## 演进位置：从 Ring/Ulysses 到可组合 CP 与变长并行

2023–2024 年，序列维成为正式并行维度：[Ring Attention](source:ring-attention)（同行评议，ICLR 2024）用块级注意力与环状 KV 传递切分序列，[DeepSpeed Ulysses](source:deepspeed-ulysses)（预印本，2023）用 all-to-all 在序列维与头维间转置；相关激活重算与内核见 [选择性重计算](source:selective-activation-recompute)（同行评议，MLSys 2023）与 [FlashAttention-3](source:flashattention-3)（预印本，2024）。2024 年 [Context Parallelism](source:context-parallel-2024)（预印本，2024，标题聚焦推理）报告百万 token 级 CP，Llama 3 技术报告把长上下文作为独立训练阶段并纳入 CP（[Llama 3](source:llama3-2024)，技术报告/预印本，2024）。2026 年预印本分化出可组合/低开销 CP（[Composable CP](source:composable-cp-2026)、[Lightning CP](source:lightning-cp-2026)）、编译器自动序列并行（[AutoSP](source:autosp-2026)）与变长/批次感知并行（[NSP](source:nsp-2026)、[BASP](source:basp-2026)，IEEE HPEC 2026 会议论文）；它们尚新，引用应标注证据类型。脉络见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修：[并行策略](topic:sys.train.parallel)、[显存管理与重计算](topic:sys.train.memory)、[集合通信与重叠](topic:sys.train.communication)、[注意力机制](topic:core.arch.attention)。关联分工：[位置编码与外推](topic:core.arch.position) 与 [持续预训练与 Mid-training](topic:core.pretrain.midtrain) 管算法/配方；[数据预处理与加载系统](topic:sys.train.data) 管通用清洗配比；[GPU 编程与算子](topic:sys.hw.kernels) 管内核；[吞吐、MFU 与成本](topic:sys.train.efficiency) 提供通用定义；[大模型推理系统](branch:sys.inf) 管推理侧 CP/KV。岗位：**大模型预训练工程师**（进阶：长上下文与训练系统扩展，[预训练岗位路径](path:pretraining)）与 **AI Infra 工程师**（核心：分布式训练系统，[AI Infra 岗位路径](path:ai-infra)）。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4 阅读，每单元两次手算（CP 通信与 $c/(r+1)$；128K 激活/KV/检查点与容量反推；packing 污染与块对角节省；$F_{\text{token}}$、MFU、每 token 成本与 GPU 需求）。**路线 B（问题驱动）**：OOM 看 [单元 2](unit:sys.train.longctx.memory) 再查 [单元 1](unit:sys.train.longctx.cp)；CP 注意力时间约为理论 1.8 倍看 [单元 1](unit:sys.train.longctx.cp) 的因果均衡；短问答回退看 [单元 3](unit:sys.train.longctx.curriculum)；tokens/s 与账单不符看 [单元 4](unit:sys.train.longctx.throughput) 的口径。**路线 C**：选读 2024–2026 来源，先写清模型、GPU、序列、并行、精度与指标定义再比较。

**学习成果**：① **上下文并行机制**——比较 Ring/all-gather KV/Ulysses/混合的通信与显存代价，解释因果均衡与 CP 度选择；② **长序列显存与重算**——估算激活、KV 分片与重算并做容量规划；③ **数据与成本核算**——设计 packing/课程/评估并计算含 $L^2$ 项的训练 FLOPs、通信与每 token 成本。

## 研究前沿与开放问题

- **百万 token CP**：Context Parallelism（预印本，2024，标题聚焦推理）与 2026 年预印本 Composable CP、Lightning CP、AutoSP 主张可组合、低开销与编译式序列并行；收益在 GQA/MLA、变长与跨节点拓扑下仍需独立复现。
- **变长与生产配方**：NSP、BASP（预印本，2026；BASP 为 IEEE HPEC 2026 会议论文）做变长/批次感知通信；Llama 3（技术报告，2024）与 OLMo 2（技术报告，2024）显示长上下文常为独立 mid-training/退火阶段；开放的是课程形状、长文档供给与短序列回退度量。
- **成本口径**：MegaScale（同行评议，NSDI 2025）给出万卡 MFU 工程，但 $6ND$ 与含 $2LhS$、MFU 与 HFU、是否含重算/失败仍不统一；开放问题是如何归因损失并自动搜索并行。

**争议**：长上下文独立阶段还是混合预训练；课程阶梯或连续；CP 强/弱扩展口径；$L^2$ 项是否计入 MFU；全注意力 CP 何时被稀疏/线性架构替代（[高效序列建模与长上下文架构](topic:core.arch.efficient)）。

## 单元阅读顺序与检查方式

**推荐顺序**：1 [上下文并行实现与选择](unit:sys.train.longctx.cp) → 2 [长序列激活、重计算与显存](unit:sys.train.longctx.memory) → 3 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum) → 4 [长上下文吞吐与成本核算](unit:sys.train.longctx.throughput)。1 建立通信/显存模型，2 给出容量约束，3 提供数据与课程，4 统一核算成本。

**检查**：① 各单元自测与手算独立复算，单位与假设一致；② 给定“70B 级、128K、512 张 H100、8 个 DP 副本”，写出 CP/TP/DP、每卡激活与 KV、Ring/Ulysses 通信、因果均衡、$F_{\text{token}}$、步时间、MFU 与每 1B token 成本；③ 选一份 2024–2026 报告列出模型、GPU、序列、并行、精度与指标，指出两处不可横比；④ 写反例与正确推导（FA 不消除线性激活、packing 填满不等于 128K、CP 不降总成本、$6ND$ 不够）。
