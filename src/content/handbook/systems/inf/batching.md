---
uid: sys.inf.batching
kind: topic
title: 连续批处理与内存管理
description: 从迭代级调度、chunked prefill 到抢占与显存预算，解释推理引擎如何在动态请求流中同时管理 GPU 计算与 KV 显存，在吞吐、TTFT 与 ITL 之间取舍。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

静态批处理把请求固定成一批，直到最慢序列结束才释放资源：短请求空占槽位、新请求排队，padding 与尾部空转消耗算力。在线服务到达突发、长度偏斜，KV cache 随解码增长，批与显存都需动态调度。本模块回答：以什么粒度组批、长 prefill 如何与 decode 共享一次迭代、KV 显存怎样分配与回收。学完应能：

1. 解释迭代级调度为何减少 padding 与尾部空转，并估算吞吐收益与代价。
2. 推导 chunked prefill 的 token 预算对 TTFT、TBT/ITL 与带宽的影响。
3. 比较抢占中的 recompute 与 swap、FCFS 与 token/年龄/公平队列策略。
4. 从 profiling 估算 KV 块数与并发上限，把激活、CUDA Graph、LoRA 与 sleep mode 计入预算。

## 知识树：四个单元的分工

四个单元按“组批 → 混合 prefill/decode → 抢占 → 显存账本”组织：前两者决定每轮迭代做什么，后两者决定资源不足时牺牲谁、总共能容纳多少工作。

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [迭代级调度与连续批处理](unit:sys.inf.batching.continuous) | 为什么以 decode iteration 为调度粒度？Orca 与 vLLM V1 各解决什么？ | 动态组批、吞吐-延迟权衡 |
| 2 | [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked) | 长 prefill 如何不阻塞 decode？token 预算怎样选？ | 分块调度、TBT/TTFT 推导 |
| 3 | [抢占、优先级与公平性](unit:sys.inf.batching.scheduling) | 显存不足时重算还是换出？如何兼顾尾延迟与公平？ | recompute/swap、SLO 与配额 |
| 4 | [显存预算与 KV 分配器](unit:sys.inf.batching.memory) | 如何估算 KV 预算与并发？CUDA Graph、LoRA、sleep mode 如何计入？ | profiling、块数/并发、共享与休眠 |

<figure class="theory-figure">
<svg viewBox="0 0 700 200" role="img" aria-labelledby="batching-map-title batching-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="batching-map-title">四个单元的关系</title>
<desc id="batching-map-desc">单元 1 迭代级组批，单元 2 把长 prefill 切块与 decode 混合，单元 3 处理抢占与公平，单元 4 估算显存预算并反馈 KV 块数。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="24" width="150" height="56" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="57">1 迭代级调度</text>
<rect x="184" y="24" width="150" height="56" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="196" y="57">2 Chunked Prefill</text>
<rect x="360" y="24" width="150" height="56" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="372" y="57">3 抢占与公平</text>
<rect x="250" y="130" width="200" height="50" rx="8" fill="#f3eefb" stroke="#6b4aa8" stroke-width="1.5"/>
<text x="264" y="160">4 显存预算与 KV 分配器</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none">
<path d="M158 52 H182"/><path d="M334 52 H358"/><path d="M510 52 H680 V104"/>
<path d="M350 130 V82"/>
<path d="M250 155 H110 V82"/>
</g>
</svg>
<figcaption>图 1：调度器决定迭代批的构成，chunked prefill 控制混合批预算，抢占与公平策略处理资源不足，显存预算向调度器供给可用 KV 块数。</figcaption>
</figure>

边界：KV 块的数据结构、块表、引用计数与 copy-on-write 归 [KV Cache 与自回归解码](topic:sys.inf.kv)；引擎分层与内核归 [推理引擎架构](topic:sys.inf.engine)；TTFT/TPOT/SLO 与容量口径归 [服务指标、调度与容量](topic:sys.inf.serving)；跨实例 PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)。

## 在技术演进主线中的位置

主线是“把调度粒度从请求缩小到迭代，再把迭代内的计算与显存拆开管理”。早期请求级静态批处理按最大长度为每个请求预留连续 KV，必须等整批结束才换入新请求，padding 与预留同时浪费。[Orca](source:orca)（同行评议，OSDI 2022）提出迭代级调度与选择性批处理，在每次模型前向后重新组批，让不同阶段的请求共存；其在 GPT-3 175B 上相对 FasterTransformer 报告 36.9× 的同延迟吞吐提升（论文条件，不可外推）。[vLLM](source:vllm)（同行评议，SOSP 2023）把分页 KV 与连续批处理结合，在相同延迟下相对 FasterTransformer 与 Orca 报告 2–4× 吞吐提升。

长 prefill 与 decode 的冲突随后成为主要矛盾。[Sarathi-Serve](source:sarathi-serve)（同行评议，OSDI 2024）用 chunked prefill 把长提示切块，配合固定 token 预算的 stall-free 调度与 piggybacking，把混合批的 TBT 波动限制在预算内；代价是额外 KV 重读与调度复杂度。2025 年 [vLLM V1](source:vllm-v1-blog)（官方博客，非同行评议）把 prompt 与输出 token 统一表示为 `{request_id: num_tokens}` 的调度决策，并引入 zero-overhead prefix caching 与 piecewise CUDA Graph。[BurstGPT](source:burstgpt-2024)（预印本，2024）等真实负载研究显示并发突发、长度偏斜，推动 SLO 感知、PD 复用与程序级调度。

## 先修、关联与岗位路线

硬先修是 [KV Cache 与自回归解码](topic:sys.inf.kv)（prefill/decode 特征、KV 字节与分页直觉）和 [操作系统、内存与并发](topic:fnd.eng.os)（进程调度、虚拟内存、队列）；不熟悉 decode 带宽瓶颈时可先读 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)，[GPU 架构与性能模型](topic:sys.hw.gpu) 提供 Roofline 与带宽口径。本主题是 **推理优化工程师**（`path:inference`）与 **AI Infra 工程师**（`path:ai-infra`）的核心知识，也是 **Agent Infra 工程师**（`path:agent-infra`）与 **强化学习工程师**（`path:rl`）的先修。

## 学习路线与学习成果

路线 A（首次系统学习）：按 1→2→3→4 阅读，依次手算静态/连续批处理的槽位利用率、chunk 大小对 TTFT/TBT 的权衡、重算与换出的盈亏平衡、显存账本下的块数与并发。路线 B（已有引擎经验）：从线上症状切入——TTFT 高看队列与 prefill 进度，ITL 尖峰看 token 预算，吞吐不足看 `max_num_seqs` 与 KV 块数，频繁抢占看 admission 与优先级。路线 C（研究/审计）：选一篇 2024+ 工作，核对模型、GPU、精度、批大小、长度分布、基线与 SLO，把“吞吐提升”拆成槽位利用率、算力、KV 命中、重算与通信。

可观察成果：① 能写出一次迭代的 token 工作量、显存账本与抢占成本，判断瓶颈在计算、带宽还是容量；② 能独立复算连续批处理收益、chunk 权衡、KV 块数与并发上限；③ 能根据延迟分位数、KV 使用率与抢占计数定位问题；④ 能指出“连续批处理一定降延迟”“chunk 越小越好”“swap 总比重算便宜”的失效条件。

## 研究前沿与开放问题

[Sarathi-Serve](source:sarathi-serve)（OSDI 2024）把 token 预算与 TBT SLO 联系起来；[BurstGPT](source:burstgpt-2024)（预印本，2024）以 10.31M 条、213 天的 Azure OpenAI GPT 服务 trace 显示并发呈 Gamma 型突发、失败率与突发相关；[vLLM V1](source:vllm-v1-blog)（2025 官方博客）用统一 token 级调度、零开销前缀缓存与 piecewise CUDA Graph 降低动态批处理开销；[vLLM 文档](source:vllm-docs)（2025）给出 chunked prefill 默认化与 `max_num_batched_tokens` 调参建议。

前沿集中在三处：**SLO 与 token 预算自动化**（用 TBT/TTFT 目标与队列反馈动态定 chunk 与准入）、**程序/会话级调度**（Agent 请求由多次调用与工具等待组成，如 [Autellix](source:autellix-2025)，预印本，2025）、**PD 复用与双批重叠**（如 [PD-Multiplexing](source:sglang-pdmux-blog)，官方博客，2025）。开放问题：未知输出长度下如何在线选 chunk 与准入阈值；重算与换出如何按序列长度、KV 字节与 PCIe 带宽自适应；多租户下 P99 与 goodput 如何分配配额；动态批处理如何与 CUDA Graph、投机解码与确定性推理相容。

## 单元阅读顺序与检查方式

1. [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)（order 1）：手算静态批与连续批的槽位利用率，说明 Orca 与 vLLM 连续批处理的差别。
2. [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)（order 2）：推导 token 预算下的 TBT/TTFT，解释为什么 chunk 不是越小越好。
3. [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)（order 3）：比较 recompute 与 swap 的盈亏平衡，手算 FCFS 与 SRPT 的完成时间。
4. [显存预算与 KV 分配器](unit:sys.inf.batching.memory)（order 4）：从 profiling 推导 KV 块数与并发，把 CUDA Graph、前缀共享、LoRA 与 sleep mode 计入预算。

检查方式：对任一现象给出因果链——“ITL 的 P99 上升”检查长 prefill、token 预算与抢占重算；“吞吐上不去”检查槽位空转、KV 块耗尽与 `max_num_seqs`/token 预算。链条断开时回对应单元复算例子，而非直接调参。
