---
uid: sys.inf.distributed
kind: topic
title: 分布式推理与分离部署
description: 从推理 TP/PP/EP 的通信与显存取舍出发，串联 PD 分离、KV 传输与缓存中心、路由与弹性、长上下文并行，建立以 goodput 与 SLO 为尺子的跨卡跨实例部署地图。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单卡放不下大模型或吞吐不足时，推理必须跨卡、跨实例。与训练不同，推理没有全局大批量掩盖通信：decode 每步只生成少量 token，却要读全部权重与历史 KV；prefill 与 decode 共置会互相抢占；PD 分离后 KV 要跨节点搬运；多实例部署还要决定请求发给谁、何时扩容。本模块回答：**在给定模型、GPU、互联与 SLO 下，如何用并行、分离、缓存、路由与长上下文机制，把 goodput 与单位成本做到可接受？**

五个单元构成依赖链：TP/PP/EP 的切分决定显存与通信；阶段画像不同引出 PD 分离；分离引出 KV 传输与缓存；多池多实例需要路由、弹性与迁移；上下文变长时，序列并行与分块流水成为新扩展轴。学完本模块，你应能：

1. 推导 TP/PP/EP 的显存、通信与延迟代价，解释 decode 每层同步为何限制 TP 域。
2. 计算 PD 两池配比与 KV 传输代价，用 goodput 判断何时值得分离。
3. 估算 KV 传输与缓存收益，设计缓存感知、SLO 感知的路由与扩缩。
4. 推导 CP 通信/加速上限与分块气泡，规划长上下文 PD 容量。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp) | 每层怎么切、KV 怎么分片、EP 为何怕 all-to-all？ | 并行取舍；MoE 见 [MoE 推理与专家并行](topic:sys.inf.moe) |
| 2 | [Prefill-Decode 分离](unit:sys.inf.distributed.pd) | 两阶段画像、两池配比、goodput 为何优于吞吐？ | 传输/缓存见单元 3，路由见单元 4 |
| 3 | [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer) | KV 多大、多久传完、缓存放哪、如何藏住传输？ | 单机 KV 见 [KV Cache 与自回归解码](topic:sys.inf.kv) |
| 4 | [路由、弹性与多实例调度](unit:sys.inf.distributed.routing) | 请求发给谁、何时扩容、迁移什么、如何重试？ | 多模型复用见 [多模型复用与统计复用](unit:sys.inf.serving.multiplex) |
| 5 | [长上下文并行与分块流水](unit:sys.inf.distributed.context) | CP 切什么、通信多大、chunked PP 如何消气泡？ | 注意力内核见 [GPU 编程与算子](topic:sys.hw.kernels) |

<figure class="theory-figure">
<svg viewBox="0 0 700 140" role="img" aria-labelledby="dm-t dm-d" xmlns="http://www.w3.org/2000/svg">
<title id="dm-t">五个单元的关系</title>
<desc id="dm-d">上排为推理 TP/PP/EP、PD 分离、KV 传输与缓存；下排为路由弹性、长上下文并行与分块流水。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="6" y="10" width="150" height="40" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="16" y="35">1 推理 TP/PP/EP</text>
<rect x="180" y="10" width="150" height="40" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="190" y="35">2 PD 分离</text>
<rect x="354" y="10" width="190" height="40" rx="6" fill="#fff7ea" stroke="#b57b22"/>
<text x="364" y="35">3 KV 传输与缓存</text>
<rect x="90" y="88" width="196" height="40" rx="6" fill="#eef2fb" stroke="#4a63a8"/>
<text x="100" y="113">4 路由、弹性与多实例</text>
<rect x="360" y="88" width="226" height="40" rx="6" fill="#f3eefa" stroke="#7a4fa3"/>
<text x="370" y="113">5 长上下文并行与分块流水</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none">
<path d="M156 30 H178"/><path d="M330 30 H352"/>
</g>
</svg>
<figcaption>图 1：五个单元从并行切分、阶段分离、KV 缓存到多实例路由与长上下文扩展的依赖关系。</figcaption>
</figure>

五个单元共享一条主线：延迟、带宽、容量与成本的取舍。

## 技术演进：从单机并行到 PD 分离与 KV 中心

早期推理先解决“放不下”：TP 切每层权重与头，PP 按层切阶段。但 decode 的小批量让 TP 每层 AllReduce 延迟直接进入 TPOT，PP 又需要并发请求填流水线。2023–2024 年 DistServe（OSDI 2024）与 Splitwise 指出 prefill 计算密集、decode 访存密集，把两阶段分到独立池并以 goodput（满足 SLO 的请求率）为目标优化放置与并行。

分离带来 KV 搬运。Mooncake（2024）把 KV 当作 GPU/DRAM/SSD 多级缓存与集群资源，按前缀命中与负载调度；随后 LMCache、SGLang HiCache 与 2026 年分布式 HiCache 把分层缓存扩展到多并行与 P/D 场景。多实例调度从轮询走向状态感知：SGLang v0.4（2024）的缓存感知负载均衡、Llumnix（OSDI 2024）的请求/KV 在线迁移、ServerlessLLM（OSDI 2024）的多级 checkpoint 加载，以及 2025 年 vLLM Router 与 SGLang router 的 PD 与缓存感知路由。MegaScale-Infer（2025）解耦 attention 与 expert，生产部署把 Wide-EP、PD 与缓存感知路由组合起来。

2025–2026 年，长上下文把并行推向序列维：SGLang 分块流水（2026）以动态 chunk 与异步 P2P 压低气泡并兼容 PD 与 HiCache；Context Parallelism（2024）、USP（2024）与 LoongServe（2024）把序列并行与弹性 SP 带入服务系统；PD-Mux（2025）用 GreenContext 在同卡复用 prefill/decode。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)；单实例引擎内部调度归 [推理引擎架构](topic:sys.inf.engine)。

## 先修、关联与岗位路线

硬先修是 [推理引擎架构](topic:sys.inf.engine)、[网络与互联](topic:fnd.eng.networks) 与 [专用加速器与互联](topic:sys.hw.accelerators)；KV 字节与分页基础在 [KV Cache 与自回归解码](topic:sys.inf.kv)，两阶段与指标在 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)。关联方向包括 [并行策略](topic:sys.train.parallel)、[MoE 推理与专家并行](topic:sys.inf.moe) 与 [服务指标、调度与容量](topic:sys.inf.serving)。岗位路径上，本主题是 **AI Infra 工程师**（进阶·分布式推理与边缘）与 **推理优化工程师**（核心阶段）的核心知识，见 [AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference)。

## 学习路线与学习成果

路线 A：按 1→2→3→4→5 阅读，每单元至少完成一次手算（TP 通信、两池配比、KV 传输与缓存收益、命中率与副本复制、CP 通信与分块气泡）。路线 B：从单元 2 的 goodput 与单元 4 的路由切入，遇到并行或传输问题时回单元 1、3，长上下文读单元 5。路线 C：比较前述论文/文档与系统，区分实验条件与博客声明。

可观察成果：① 能写 TP/PP/EP 的显存与延迟模型；② 能算两池配比、传输时间与 goodput；③ 能估算 KV 缓存收益并给出驱逐、版本与租户策略；④ 能设计缓存感知、SLO 感知路由与扩缩；⑤ 能推导 CP 上限与分块气泡，选择长上下文 PD 的组合。

## 研究前沿与开放问题

三个方向彼此交织。**PD 分离与 KV 中心进入生产**：DistServe（[DistServe](source:distserve)，同行评议，OSDI 2024）与 Mooncake（[Mooncake](source:mooncake)，预印本，2024）奠定 goodput 与 KVCache 中心架构；vLLM 大规模部署把 Wide-EP、PD、EPLB 与缓存感知路由组合（[vLLM 大规模服务博客](source:vllm-large-scale-serving-blog)，官方博客，2025）。**路由与运行时重调度**：Llumnix 在线迁移请求/KV，vLLM Router（[vLLM Router](source:vllm-router-blog)，官方博客，2025）与 SGLang router（[SGLang Router 文档](source:sglang-router-doc)，官方文档，2025）把缓存亲和、PD 编排与熔断指标做成独立组件；PD-Mux 在分离与共置间取值。**长上下文与 MoE 扩展**：Context Parallelism（[Context Parallelism](source:context-parallel-2024)，预印本，2024）、LoongServe 与 SGLang 分块流水（[SGLang 分块流水博客](source:sglang-chunked-pipeline-blog)，官方博客，2026）分别解决长序列 prefill、弹性 SP 与跨机流水。

开放问题：如何按负载自适应选择分离、PD-Mux 与共置？KV 分层/池化如何兼顾命中率、租户隔离与版本一致性？百 GB 级长上下文 KV 传输能否与 CP、稀疏注意力、量化完全重叠？容量模型如何从平均 QPS 走向长度分布与 P90/P99 SLO？

## 单元阅读顺序与检查方式

1. [推理的 TP/PP/EP](unit:sys.inf.distributed.inference-tp)（order 1）：算 70B 的 TP 度与 Ring AllReduce，说明 TP 不宜跨机、PP 依赖并发、EP 怕热点。
2. [Prefill-Decode 分离](unit:sys.inf.distributed.pd)（order 2）：推导 prefill 容量与 decode 的 $B_{\max}$，算两池配比与 goodput。
3. [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)（order 3）：算 KV 体积与传输、分块重叠条件与命中收益。
4. [路由、弹性与多实例调度](unit:sys.inf.distributed.routing)（order 4）：算缓存命中率、热点副本数、冷启动与迁移代价。
5. [长上下文并行与分块流水](unit:sys.inf.distributed.context)（order 5）：算注意力交叉上下文、CP 通信上限、分块气泡与 PD 传输占比。

检查方式：每单元是否覆盖简报要点、手算能否复现、公式假设是否写清、2024+ 来源是否标注证据类型、是否把特定条件写成普适规律。完成标准是能对给定模型、SLO 与集群给出可计算、可诊断的配置并知道其失效条件。
