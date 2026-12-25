---
uid: sys.inf.kvcache
kind: topic
title: KV Cache 压缩、分层与生命周期
description: 当 KV cache 超出单卡显存与带宽预算，系统如何在保留子集、分层存储与会话生命周期之间取舍；本主题给出驱逐/稀疏、offload 与隔离治理的整体地图与手算方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单序列 KV 容量、分页与前缀匹配之后，真实服务还会遇到三个问题：显存装不下全部序列时删谁、留谁；装不下但以后会用的前缀放在哪一层、何时搬回；同一条缓存被多个请求、会话与租户共享或更新时，谁有权使用、何时失效、如何回收。它们分别对应**压缩、驱逐与稀疏保留**、**分层 KV 缓存与 Offload**、**缓存生命周期、会话与隔离**三个单元。

本模块处理“跨请求、跨时间、跨存储层级的缓存治理”，不复述 KV 字节公式或 PagedAttention。学完应能针对给定配置选择机制，算出容量、带宽、TTFT 与精度取舍，并说明失效边界。

## 知识树：三个单元的分工

三个单元按“序列内保留 → 跨层级放置 → 跨时间与租户治理”递进；前者的输出（保留页、索引）是后者的输入，生命周期则约束前两者的“可删、可搬、可复用”。

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [压缩、驱逐与稀疏保留](unit:sys.inf.kvcache.evict) | 预算不够时保留谁：重击者、窗口、sink，还是按查询选页？ | 四类保留信号；页上界与读取比 $1/P+s/N$；共享前缀引用计数；精度与元数据手算 |
| 2 | [分层 KV 缓存与 Offload](unit:sys.inf.kvcache.tiered) | 冷 KV 放 HBM、主机 DRAM、NVMe 还是远端池？ | 层级成本；盈亏平衡；预取重叠；命中率—TTFT；HiCache/LMCache/InfiniGen/CacheGen/Mooncake 等 |
| 3 | [缓存生命周期、会话与隔离](unit:sys.inf.kvcache.lifecycle) | 写入、共享、固定、驱逐、回收由谁管？如何隔离？ | 状态机与引用计数；缓存键；软保护；LRU/LFU/优先级；非前缀复用；epoch 失效；泄露与亚稳态 |

<figure class="theory-figure">
<svg viewBox="0 0 700 130" role="img" aria-labelledby="kvc-map-title kvc-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="kvc-map-title">KV 缓存治理三个单元的关系</title>
<desc id="kvc-map-desc">三个单元依次为序列内压缩、驱逐与稀疏，跨层级 offload 与池化，以及生命周期、会话与隔离；生命周期约束可删、可搬与可复用。</desc>
<defs><marker id="kvc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="26" width="206" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="50">1 压缩、驱逐与稀疏</text><text x="22" y="69" font-size="10" fill="#586779">保留谁 · 页选择 · 引用计数</text>
<rect x="246" y="26" width="206" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="258" y="50">2 分层与 Offload</text><text x="258" y="69" font-size="10" fill="#586779">HBM→DRAM→SSD/远端 · 预取</text>
<rect x="482" y="26" width="208" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="494" y="50">3 生命周期、会话与隔离</text><text x="494" y="69" font-size="10" fill="#586779">键作用域 · 软保护 · 失效</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#kvc-arrow)">
<path d="M218 55 H244"/><path d="M454 55 H480"/>
<path d="M586 86 V118 H112 V86"/>
</g>
</svg>
<figcaption>图 1：三个单元从序列内保留走到跨层级放置，再由生命周期、会话与隔离约束可删、可搬、可复用的边界。</figcaption>
</figure>

边界：基础 KV 公式、分页与前缀树归 [KV Cache 与自回归解码](topic:sys.inf.kv)；量化格式归 [量化与压缩](topic:sys.inf.quant)；跨节点传输归 [分布式 KV 传输](unit:sys.inf.distributed.kv-transfer)。

## 在技术演进主线中的位置

PagedAttention/vLLM 与 RadixAttention/SGLang 把 KV 变成可共享的页与前缀树，解决单实例分配与复用。上下文走向 32K–1M、输出走向长 CoT 与 Agent 多轮后，单实例 HBM 装不下所有前缀，系统沿三条线扩展：序列内压缩（[H₂O](source:h2o-2023)、StreamingLLM、SnapKV、Quest、MInference）；跨层级 offload 与池化（[HiCache](source:sglang-hicache-blog)、[LMCache](source:lmcache-repo)、[Mooncake](source:mooncake)）；生命周期、会话与隔离（SGLang 会话 radix 缓存文档、缓存侧信道与 DP 前缀共享）。本主题与 kv 主题的分工是“单卡基础 vs 超出后的治理”；量化改变单元素位宽，本主题改变保留、放置与键；分布式主题讲传输协议与 PD 配比，本主题讲哪些数据值得搬与一致性。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [KV Cache 与自回归解码](topic:sys.inf.kv)（$K_{\text{tok}}=2Ln_{kv}db$、块表/引用计数/前缀树）与 [注意力机制](topic:core.arch.attention)；硬件直觉见 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [存储层级与持久化](topic:sys.hw.storage)；调度与显存预算见 [连续批处理与内存管理](topic:sys.inf.batching)，会话负载见 [Agent 工作流与会话级服务](unit:sys.inf.reasoning.agent)。

| 关联主题 | 分工 |
| --- | --- |
| [KV Cache 与自回归解码](topic:sys.inf.kv) | KV 字节、架构、分页、前缀树 |
| [量化与压缩](topic:sys.inf.quant) | 位宽/量化误差；本主题讲保留、分层与生命周期 |
| [分布式推理与分离部署](topic:sys.inf.distributed) | PD 分离、传输、路由；本主题讲缓存层一致性 |
| [可靠性、容错与多租户](topic:sys.inf.reliability) | 配额、故障、更新；本主题落到 KV 页与键 |

岗位：**推理优化工程师**（KV、批处理与引擎）与 **AI Infra 工程师**（推理引擎与内存优化）的进阶内容，也是平台与安全岗位理解缓存风险的基础；见 [推理优化工程师](path:inference)、[AI Infra 工程师](path:ai-infra) 与 [大模型推理系统](branch:sys.inf)。

## 学习路线与学习成果

**路线 A（首次学习）**：1→2→3；先算 32K 序列 4 GiB 与 80 GB 显卡的并发上限，再算保留 25% 能放多少、共享 8K 前缀值多少；再算 25 GB/s 下重载与重算的盈亏平衡、命中率—TTFT；最后用 LRU/LFU trace、软保护不等式与一次版本更新验证约束。**路线 B（有引擎经验）**：从症状切入——OOM 看单元 1/2，TTFT 高看单元 2/3，P99 抖动或命中率骤降看淘汰与亚稳态，多租户投诉看键作用域与侧信道。**路线 C（研究/平台）**：精读 H₂O/StreamingLLM/SnapKV/Quest/MInference/NSA 的差异，HiCache/LMCache/InfiniGen/CacheGen/Mooncake 的取舍，以及 2026 年预印本的池化、分层压缩、学习式驱逐与缓存安全，核对证据与配置。

可观察成果：① 能算 KV 容量、保留比例、页稀疏读取比与索引占比；② 能推导重算/重载盈亏平衡、预取暴露与命中率—TTFT；③ 能设计缓存键、会话软保护与 epoch 失效，说明 LRU/LFU/优先级影响；④ 能识别共享前缀误驱逐、非前缀直接拼接、跨租户泄露、旧版本污染与低命中亚稳态，并给出回退与监控；⑤ 能把“数倍加速”还原到模型、GPU、负载、精度与基线前提。

## 研究前沿与开放问题

前沿有四条线。**稀疏与学习式保留**：H₂O/SnapKV 的 token 启发式、Quest 页上界、MInference 头级 prefill 稀疏、NSA 可训练原生稀疏，以及 2026 年预印本 Atrium、KV-Cheese、DemandKV；争议是注意力质量/困惑度能否代表长上下文召回与任务成功率。**KV 作为独立内存层级**：HiCache 三层、LMCache、InfiniGen 选择性预取、CacheGen 压缩流式，以及 Mooncake、MonoKV、Sluice、LoomKV、InfMem 的池化/调度。**生命周期与隔离**：会话 radix 缓存与 LRU/LFU/优先级文档，以及侧信道（[Prompt Leakage](source:prompt-leakage-2026)）、DP 前缀共享（[DP-Prefix](source:dp-prefix-2026)）、亚稳态（[Prefix Metastability](source:prefix-metastability-2026)）；命中率之外，安全、隐私与稳定性同等重要。**容量与精度边界**：长上下文/Agent 下 KV 仍是“新内存墙”（[KV Cache Memory Wall](source:kv-cache-memory-wall-2026)），联合优化仍缺统一基准。开放问题：学习式管理在真实流量下是否稳定优于启发式；非前缀/位置无关复用能否标准化；分层池化如何平衡命中率、隔离、DP 与 SLO；如何防止亚稳态与噪声邻居。

## 单元阅读顺序与检查方式

1. [压缩、驱逐与稀疏保留](unit:sys.inf.kvcache.evict)（order 1）：解释四类保留信号与稀疏读取，手算页读取比与精度误差界。
2. [分层 KV 缓存与 Offload](unit:sys.inf.kvcache.tiered)（order 2）：算搬运时间、盈亏平衡、预取重叠与命中率收益，说明活跃 decode 与冷前缀的不同放置。
3. [缓存生命周期、会话与隔离](unit:sys.inf.kvcache.lifecycle)（order 3）：画状态机、设计键与 epoch 失效，手算 LRU/LFU、软保护容量与命中—TTFT。

检查方式：能独立完成三单元自测与手算；给一组配置判断先驱逐、稀疏、分层还是修生命周期；对“命中率 80% 但 TTFT 没降”列出至少四个可验证原因；对模型更新或跨租户共享指出键、引用计数、失效与隔离风险并给出回退。
