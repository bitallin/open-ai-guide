---
uid: sys.inf.kv
kind: topic
title: KV Cache 与自回归解码
description: 从 prefill/decode 两阶段与 KV 字节公式出发，理解容量压缩、分页内存与前缀复用如何共同决定推理延迟、并发上限与显存成本。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

自回归生成每写一个 token 都要回看历史键值。把历史 $K,V$ 存成 KV cache，单步注意力从“重算”变成“读缓存”，但缓存随层数、KV 头数、头维、上下文与批大小线性膨胀，并在每个 decode 步被重读。推理因此同时受**空间容量**与**时间带宽**约束；只优化单次前向无法解决串行解码、显存碎片与重复计算。

学完本模块，你应能：

1. 写出 KV 字节公式与 prefill/decode 的算术强度，判断瓶颈并解释 TTFT/TPOT 来源。
2. 估算权重与 KV 的显存账本和并发，比较 MHA、MQA、GQA、MLA 与低比特量化。
3. 解释块表、引用计数、copy-on-write 与 vAttention 等设计。
4. 解释前缀缓存的键、匹配、驱逐、隔离与失效，并估算命中收益。

## 知识树：四个单元的分工

四个单元按时间、空间、内存管理与跨请求复用递进。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode) | 受算力还是带宽限制？TTFT/TPOT 如何组成？ | KV 字节、算术强度、伪代码与 8B 算例；不展开压缩与分页 |
| 2 | [KV Cache 容量与压缩](unit:sys.inf.kv.capacity) | 每 token 占多少？GQA/MLA 与量化能省多少？ | 0.5 MiB/token 基准、70B/128K 容量、MLA 吸收与量化入口 |
| 3 | [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging) | 变长序列如何分块、共享与写时复制？ | 块表、碎片、块大小、引用计数/CoW、PagedAttention 与 vAttention |
| 4 | [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix) | 如何识别前缀、复用 KV 并隔离失效？ | 块哈希与 RadixAttention、驱逐、命中收益、隔离与跨实例一致性 |

<figure class="theory-figure">
<svg viewBox="0 0 720 200" role="img" aria-labelledby="kv-map-title kv-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="kv-map-title">KV Cache 主题的四个单元</title>
<desc id="kv-map-desc">四个单元从左到右依次为两阶段与 KV 生成、容量与压缩、分页内存管理、前缀缓存复用。</desc>
<defs><marker id="kv-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="46" width="158" height="76" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="70">1 两阶段与 KV 生成</text><text x="20" y="94" font-size="11" fill="#586779">prefill · decode</text>
<rect x="192" y="46" width="158" height="76" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="204" y="70">2 容量与压缩</text><text x="204" y="94" font-size="11" fill="#586779">MHA/GQA/MLA · 量化</text>
<rect x="376" y="46" width="158" height="76" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="388" y="70">3 分页内存管理</text><text x="388" y="94" font-size="11" fill="#586779">块表 · 引用计数 · CoW</text>
<rect x="560" y="46" width="152" height="76" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="572" y="70">4 前缀缓存复用</text><text x="572" y="94" font-size="11" fill="#586779">哈希 · 驱逐 · 隔离</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#kv-map-arrow)">
<path d="M168 84 H190"/><path d="M352 84 H374"/><path d="M536 84 H558"/>
</g>
</svg>
<figcaption>图 1：四个单元从两阶段时间模型走到容量、分页与跨请求复用。</figcaption>
</figure>

边界：本主题负责两阶段、KV 容量、单实例分页与前缀缓存；驱逐/稀疏、分层 offload 与会话生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；批处理调度归 [连续批处理与内存管理](topic:sys.inf.batching)；量化算法归 [量化与压缩](topic:sys.inf.quant)；注意力结构归 [注意力机制](topic:core.arch.attention)；内核实现归 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)。

## 在技术演进主线中的位置

早期服务按最大长度预留连续 KV，碎片高、并发低。vLLM（[vLLM](source:vllm)，同行评议，SOSP 2023）用 PagedAttention 把 KV 分块按需分配并支持共享与 CoW，评测中把显存浪费从 60%–80% 降到个位数；SGLang（[SGLang](source:sglang)，同行评议，NeurIPS 2024）用 RadixAttention 基数树复用前缀。结构上，MHA 经 MQA（2019 预印本）到 GQA（[GQA](source:gqa-2023)，EMNLP 2023）分组共享；DeepSeek-V2（[DeepSeek-V2](source:deepseek-v2)，技术报告，2024）用 MLA 把 KV 压成潜向量加解耦 RoPE 键。vAttention（[vAttention](source:vattention-2024)，预印本/ASPLOS 2025）提供虚拟连续路线；2026 年 SoK 预印本 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 把长上下文 KV 压力称为新的内存墙。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [注意力机制](topic:core.arch.attention)（尤其 [MHA→MQA→GQA→MLA 的 KV 压缩路线](unit:core.arch.attention.variants)）与 [GPU 架构与性能模型](topic:sys.hw.gpu)（[Roofline 与算术强度](unit:sys.hw.gpu.roofline)）。关联主题：[KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)、[连续批处理与内存管理](topic:sys.inf.batching)、[量化与压缩](topic:sys.inf.quant)、[推理引擎架构](topic:sys.inf.engine) 与 [分布式推理与分离部署](topic:sys.inf.distributed)。岗位上是**推理优化工程师**（[推理优化工程师](path:inference)）的核心基础，也是 **AI Infra 工程师**（[AI Infra 工程师](path:ai-infra)）与多模态推理岗位的先修。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，依次手算两阶段算术强度、32 层 MHA 与 70B/128K 容量、块分配/共享/CoW，以及前缀命中收益。

**路线 B（线上诊断）**：TTFT 高先看两阶段分解与排队，再查前缀命中；TPOT 高看 KV/权重字节与压缩；显存不足先算容量与碎片；多租户与跨实例问题回到隔离与失效边界。

**路线 C（研究/架构）**：精读 vLLM、SGLang、GQA、DeepSeek-V2、KIVI 与 vAttention，核对模型、GPU、精度、上下文与基线；把加速比拆成容量、带宽、碎片、命中率或内核效率变化。

可观察成果：① 能独立写公式并手算容量、并发、算术强度与缓存收益；② 能解释 MHA/GQA/MLA、量化、分页、CoW 与 vAttention 的取舍；③ 能设计前缀缓存键、驱逐与隔离；④ 能识别“压缩比即加速比”“分页零成本”“命中率等于吞吐”等反例。

## 研究前沿与开放问题

前沿集中在三条线：**容量与带宽墙**——长上下文与高并发让 KV 成为独立内存层级，压缩、量化、驱逐、分页与分层需联合设计（[The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)，预印本，2026；[vLLM](source:vllm)）；**架构压缩**——GQA 成为主流，MLA 在高头数模型上展示潜力，但与 GQA-8 的公平对比、最优潜维度及与量化组合仍有争议（[GQA](source:gqa-2023)；[DeepSeek-V2](source:deepseek-v2)，技术报告，2024）；**内存管理与安全**——PagedAttention 与 vAttention 代表内核查表与虚拟连续两条路线（[vAttention](source:vattention-2024)），前缀缓存的租户隔离、时序侧信道与跨实例一致性把正确性与隐私带入缓存设计（[SGLang](source:sglang)）。开放问题：给定 SLO 下如何联合选择块大小、驱逐、量化与 GQA/MLA；命中率、尾延迟与并发间的预算；跨实例缓存失效与隔离；长输出与多模态如何改变 KV 生命周期。

## 单元阅读顺序与检查方式

1. [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)：复算算术强度与 decode 带宽下界，写出 TTFT/TPOT 分解。
2. [KV Cache 容量与压缩](unit:sys.inf.kv.capacity)：复算 32 层 MHA 0.5 MiB/token 与 70B/128K 40 GiB；解释 GQA、MLA 吸收与量化边界。
3. [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)：手算块数、尾部碎片与 CoW 节省；比较 PagedAttention 与 vAttention。
4. [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix)：手算块命中率与 $h$、$h^2$ 节省；设计键、驱逐、隔离与失效。

检查方式：给定模型、GPU 与负载，能否在十分钟内写出容量、并发、TTFT/TPOT 与缓存收益估算？能否解释“TTFT 高但 TPOT 正常”“开前缀缓存后吞吐下降”“分页后显存仍紧张”等现象？完成标准是能独立复算全部手算示例并说清前提与失效条件。
