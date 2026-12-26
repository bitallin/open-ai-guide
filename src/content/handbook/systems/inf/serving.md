---
uid: sys.inf.serving
kind: topic
title: 服务指标、调度与容量
description: 把 TTFT/TPOT/SLO 与 goodput 变成可测口径，用排队与批处理解释延迟-吞吐曲线，再覆盖多模型统计复用、容量成本规划与多 LoRA 适配器服务。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

推理服务“能跑”不等于“能上线”：同一块 GPU 上批大小、并发上限、队列策略、模型驻留与适配器调度不同，用户体验与成本可能相差数倍。**本模块回答：如何把延迟、吞吐与成本写进 SLO，并在真实负载下用指标、排队模型、复用策略与容量规划守住它。** 它不重复引擎内部实现，而是把“快”变成可测量的 SLO、可执行的调度与可核算的成本。

学完本模块，你应能：① 用 TTFT、TPOT/TBT、E2E 与 goodput 描述服务并正确报告分位与长度分布；② 用排队与批处理模型分析利用率、突发、队头阻塞与池化，设计准入、限流、降级与背压；③ 比较多模型独占、时间复用、空间共置、统计复用与 sleep mode 的切换与隔离代价；④ 由峰值流量、长度分布与单副本曲线规划副本数、PD 配比与每千 token 成本；⑤ 设计多 LoRA 的内核、分页、热度调度、配额与版本控制；⑥ 用请求级 trace、数量级检查与配对实验做性能归因，并把结论变成可回滚的回归门禁。

## 知识树与单元分工

六个单元按“尺子—排队—复用—容量—适配器—归因闭环”组织：单元 1 定义指标与 SLO 口径，单元 2 解释排队与批处理权衡，单元 3 与 5 分别讨论整模型与适配器级复用，单元 4 把前述约束收敛为副本数、GPU 数与成本，单元 6 把症状、trace、实验与回归连成可验证的优化流程。

| 顺序 | 知识单元 | 核心问题与产出 | 边界 |
| --- | --- | --- | --- |
| 1 | [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) | TTFT/TPOT/TBT/goodput、分位与长度分布、SLO 下最大 QPS | 不推导排队与调度器 |
| 2 | [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue) | M/M/1、M/G/1、批处理模型、突发与队头阻塞、准入/限流/降级/背压 | 调度器与 chunked prefill 归 `sys.inf.batching` |
| 3 | [多模型复用与统计复用](unit:sys.inf.serving.multiplex) | 统计复用、AlpaServe/MuxServe、sleep mode、常驻与租户配额 | 路由/放置归 `sys.inf.distributed.routing` |
| 4 | [容量规划与成本估算](unit:sys.inf.serving.capacity) | 峰值系数、Little 与 KV、PD 分池、成本分解与压测 | PD 机制归 `sys.inf.distributed` |
| 5 | [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora) | LoRA 显存、SGMV/异构批处理、Unified Paging、命中率、缓存/量化兼容 | 训练/PEFT 归 `core.posttrain.peft` |
| 6 | [推理性能归因、优化实验与回归闭环](unit:sys.inf.serving.attribution) | 请求时间瀑布、Little/容量一致性检查、分层与配对实验、护栏/灰度/回归 | profiler 工具操作归 `sys.hw.measure`；引擎机制归 `sys.inf.engine` |

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="serving-map-title serving-map-desc">
<title id="serving-map-title">六个单元的关系</title>
<desc id="serving-map-desc">单元 1 指标与 SLO 连到 2 排队与批处理、3 多模型复用、4 容量与成本、6 性能归因与实验；5 多 LoRA 适配器与 3、4 相接。</desc>
<g font-size="12" fill="#152234">
<rect x="6" y="12" width="150" height="44" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="14" y="39">1 指标与 SLO</text>
<rect x="176" y="12" width="150" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="184" y="39">2 排队与批处理</text>
<rect x="346" y="12" width="150" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="354" y="39">3 多模型复用</text>
<rect x="516" y="12" width="176" height="44" rx="6" fill="#fff7ea" stroke="#b57b22"/>
<text x="524" y="39">4 容量与成本</text>
<rect x="240" y="96" width="220" height="42" rx="6" fill="#eef2fb" stroke="#4a63a8"/>
<text x="250" y="122">5 多 LoRA 与适配器</text>
<rect x="496" y="96" width="218" height="42" rx="6" fill="#fdf2f1" stroke="#b0473e"/>
<text x="506" y="122">6 性能归因与实验闭环</text>
</g>
<g stroke="#586779" fill="none">
<path d="M156 34 H174"/><path d="M326 34 H344"/><path d="M496 34 H514"/><path d="M350 96 V58"/><path d="M450 96 V58"/><path d="M560 96 V58"/>
</g>
</svg>
<figcaption>图 1：单元 1 定义指标与 SLO，单元 2 解释排队与批处理权衡，单元 3 讨论多模型复用，单元 4 汇总容量与成本，单元 5 处理多 LoRA 适配器，单元 6 把度量和模型变成可验证的归因/实验闭环。</figcaption>
</figure>

## 在技术演进主线中的位置

早期服务用静态批处理；Orca（OSDI 2022）的迭代级调度与 vLLM（SOSP 2023）的 PagedAttention/连续批处理改变了并发与显存管理。指标随即从吞吐转向 SLO 下的有效吞吐：Sarathi-Serve（OSDI 2024，同行评议）用 chunked prefill 与 TBT 尾延迟约束解释吞吐-延迟权衡；DistServe（OSDI 2024，同行评议）以 TTFT/TPOT 约束与 goodput 衡量每 GPU 最大可服务速率并推进 PD 分离；vLLM Metrics 文档（2025，官方文档）给出指标与拒绝口径（[Sarathi-Serve](source:sarathi-serve)、[DistServe](source:distserve)、[vLLM Metrics 文档](source:vllm-metrics-doc)）。

复用与容量继续演进：AlpaServe（OSDI 2023，同行评议）、MuxServe（2024，预印本）与 vLLM sleep mode（2025，官方博客）分别探索统计复用、时空共置与休眠切换；BurstGPT（2024，预印本）与 MLPerf Inference（2025，标准）提供真实负载与场景规范，OSplit（2026，预印本）与推理感知缩放律（2024，预印本）把 PD 配比和模型选择解析化（[AlpaServe](source:alpaserve)、[MuxServe](source:muxserve-2024)、[vLLM sleep mode](source:vllm-sleep-blog)、[BurstGPT](source:burstgpt-2024)、[MLPerf Inference](source:mlperf-inference)、[OSplit](source:provisioning-disagg-2026)、[Beyond Chinchilla-Optimal](source:inference-optimal-2024)）。多 LoRA 从 Punica（2023 预印本）、S-LoRA（MLSys 2024）走到 vLLM/SGLang 2025 文档特性；完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

先修：[推理引擎架构](topic:sys.inf.engine)、[连续批处理与内存管理](topic:sys.inf.batching)、[分布式推理与分离部署](topic:sys.inf.distributed)；相关：[KV Cache 与自回归解码](topic:sys.inf.kv)、[性能剖析、基准与能耗](topic:sys.hw.measure)、[应用与产品 API](topic:app.product.api)、[可靠性、容错与多租户](topic:sys.inf.reliability)、[推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)、[参数高效微调（PEFT）](topic:core.posttrain.peft)。岗位：AI Infra、推理优化与 Agent Infra 工程师，见 [AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference)、[Agent Infra 工程师](path:agent-infra)；方向见 [大模型推理系统](branch:sys.inf)。

## 学习路线与学习成果

这是建议路线，不是依赖硬约束。

**路线 A（首次系统学习）。** 按 1→2→3→4→5→6，每单元至少手算一次：goodput 曲线；M/M/1 与批处理 SLO 上限；池化收益与切换时间；副本/PD/每千 token 成本；LoRA 显存与批吞吐；一次分桶归因/配对实验。**路线 B（有部署经验）。** 按症状切入：TTFT 高看 1/2，P99 差看突发、长短分池与 6 的分桶 trace，利用率低看 3，成本高看 4，适配器多看 5，优化无收益/回退看 6。**路线 C（研究/平台）。** 精读 DistServe、Sarathi-Serve、AlpaServe/MuxServe、BurstGPT、OSplit、vLLM/SGLang 文档与请求级 tracing/benchmark feedback 工作。

成果：① 指标体系——定义 TTFT/TPOT/TBT/E2E/goodput 并按分位、长度分布与窗口报告；② 排队与容量——用 Little 与 M/M/1/M/G/1 算副本、PD 配比与每千 token 成本；③ 复用与成本——比较独占、统计复用与多 LoRA 的显存、切换、命中率与隔离；④ 可运营设计——准入/限流/降级/背压/观测及失效条件；⑤ 归因与实验——用分桶 trace、数量级一致性、配对/随机化 A/B、护栏与回归闭环证明收益。

## 研究前沿与开放问题

前沿四条线：① goodput 与尾延迟——DistServe、Sarathi-Serve（OSDI 2024，同行评议）把 TTFT/TPOT/TBT 约束下的有效吞吐作为目标；② 真实负载与标准基准——BurstGPT（2024，预印本）与 MLPerf Inference（2025，标准）；③ 多模型/适配器复用——AlpaServe（2023，同行评议）、MuxServe（2024，预印本）、vLLM sleep mode（2025，官方博客）与 vLLM/SGLang LoRA 文档（2025，官方文档）；④ 解析容量与成本——OSplit（2026，预印本）与推理感知缩放律（2024，预印本）。

开放问题：长 CoT、并行采样与多轮 Agent 的任务级 SLO 与 goodput（见 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)）；共享 GPU 下可验证的 SLO 隔离与公平配额；PD 配比在线自适应；多 LoRA 与 prefix cache、量化基座、投机解码组合的兼容性；失效请求、置信区间与能耗的统一报告。

## 单元阅读顺序与检查方式

建议顺序：1 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) → 2 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue) → 3 [多模型复用与统计复用](unit:sys.inf.serving.multiplex) → 4 [容量规划与成本估算](unit:sys.inf.serving.capacity) → 5 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora) → 6 [推理性能归因、优化实验与回归闭环](unit:sys.inf.serving.attribution)。多租户平台可并读 3、5 与 [可靠性、容错与多租户](topic:sys.inf.reliability)；做线上问题排查时把 6 与 [性能剖析、基准与能耗](topic:sys.hw.measure) 并读。

检查：完成各单元自测与手算；给定模型、GPU、长度与 SLO，算单副本容量、副本数、KV 瓶颈、PD 配比与每千 token 成本；解释“P95 TTFT 高但 TPOT 正常”或“平均利用率高但 SLO 违约”；比较多模型/多 LoRA 的显存、切换、命中率与隔离；用 6 把一次“优化后 goodput 不升/质量退化”做成可复现归因与实验；反例：只看吞吐不看 goodput、70% 利用率阈值、切换只算权重、适配器共享 KV、把前后各跑一次当因果实验。
