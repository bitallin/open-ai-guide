---
uid: sys.inf.reasoning
kind: topic
title: 推理负载与 Test-Time Scaling 服务
description: "从长思维链、并行采样与树搜索、Agent 会话到思考预算与压缩，建立推理负载的质量、尾延迟与成本服务地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

传统 chat 容量模型假设输入输出都不长、一次请求只调用一次模型。推理模型与 Agent 打破这两个假设：一次请求可能生成千级到万级思维链；同一问题可并行采样 $n$ 次再由验证器选择；Agent 在多轮对话、工具调用与重试间切换直到任务完成。

本模块回答：**当输出长度分布右移、请求可分叉、任务跨多次调用时，如何按 SLO 在质量、尾延迟与成本间取舍？** 学完应能完成容量与预算建模、fork/join 与验证器部署、会话调度、预算与降级设计。

本模块只讲推理与 Agent 负载对服务系统提出的新问题。批处理与抢占见 [连续批处理与内存管理](topic:sys.inf.batching)；投机解码见 [投机解码与并行解码](topic:sys.inf.spec)；PD 分离与路由见 [分布式推理与分离部署](topic:sys.inf.distributed)；缓存键与租户隔离见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [推理负载与 Test-Time Scaling 特征](unit:sys.inf.reasoning.load) | 输出为什么变长？串行与并行各放大什么？ | 长度分布、分账、两条 TTS 路线、KV 算例与采样预算 |
| 2 | [并行采样、树搜索与验证服务](unit:sys.inf.reasoning.parallel) | 多分支如何存 KV？树搜索如何取消与汇总？ | fork/join、分支 KV、验证器部署、树注意力与按组计量 |
| 3 | [Agent 工作流与会话级服务](unit:sys.inf.reasoning.agent) | 为什么提升到程序调度？工具等待时 GPU 与 KV 怎么办？ | 程序/会话调度、工具等待、软引用缓存、取消/重试与任务 SLO |
| 4 | [思考预算、压缩与尾延迟控制](unit:sys.inf.reasoning.control) | 输出不可预测时怎样保证上限？压缩与降级损失什么？ | 软/硬预算、RAC/剪枝、上下文压缩、降级与 P95/P99 监控 |

<figure class="theory-figure">
<svg viewBox="0 0 700 90" role="img" aria-labelledby="reasoning-map-title reasoning-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="reasoning-map-title">推理负载服务的四个单元</title>
<desc id="reasoning-map-desc">从左到右为负载特征、并行验证、Agent 会话、预算与尾延迟四个单元；第四单元把队列压力反馈给准入。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="25" width="150" height="44" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="24" y="52">1 负载特征</text>
<rect x="182" y="25" width="154" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="196" y="52">2 并行与验证</text>
<rect x="358" y="25" width="154" height="44" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="372" y="52">3 Agent 会话</text>
<rect x="534" y="25" width="156" height="44" rx="6" fill="#fff7ea" stroke="#b57b22"/>
<text x="548" y="52">4 预算与尾延迟</text>
</g>
<g stroke="#586779" stroke-width="1.8">
<path d="M160 47 H180"/><path d="M336 47 H356"/><path d="M512 47 H532"/>
</g>
</svg>
<figcaption>图 1：四个单元依次覆盖负载计量、并行分支、Agent 会话与预算控制，末单元把队列压力反馈给准入。</figcaption>
</figure>

四个单元按“看清负载 → 支持分支 → 提升调度单元 → 控制长尾”组织；单元 1 给计量语言，单元 2 处理多分支与验证，单元 3 扩展多轮会话，单元 4 收束质量-延迟矛盾。

## 在技术演进主线中的位置

2024 年 [Snell 等](source:snell-2024-tts)（同行评议，ICLR 2025）比较增大参数与增加推理时计算，区分串行修正与并行采样/验证。2025 年 [DeepSeek-R1](source:deepseek-r1-2025)（技术报告/预印本）用 RLVR 训练出长 CoT 推理模型；[s1](source:s1-2025)（预印本，2025）用 budget forcing 展示在推理期延长或压缩思考。服务侧，2026 年 SGLang 文档把 [Thinking Budget](source:sglang-thinking-budget-doc)、[RAC](source:sglang-rac-doc) 与 [Session-Aware Radix Cache](source:sglang-session-cache-doc) 做成一等特性；[vLLM Semantic Router](source:vllm-semantic-router-blog) 把按任务复杂度路由前置。Agent 侧，[InferCept](source:infercept-2024)、[Autellix](source:autellix-2025) 与 [SymbioSys](source:symbiosys-2026) 把调度对象提升到程序/会话。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

这些结果来自受控实验、报告、预印本与文档，模型、硬件与任务不同；“长思考一定更好”“并行采样必然提升准确率”“硬预算无质量代价”都不是普适规律。

## 先修、关联与岗位路线

硬先修：[KV Cache 与自回归解码](topic:sys.inf.kv)（KV 字节、prefill/decode、分页/前缀缓存）与 [服务指标、调度与容量](topic:sys.inf.serving)（TTFT/TPOT、排队与 goodput）。先修单元见 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)、[分页 KV 与块表](unit:sys.inf.kv.paging) 与 [服务指标与 SLO](unit:sys.inf.serving.metrics)。

| 关联主题 | 关系 | 分工 |
| --- | --- | --- |
| [连续批处理与内存管理](topic:sys.inf.batching) | 基础机制 | 连续批处理、chunked prefill、抢占与公平队列；本模块讲负载如何改变调度与预算 |
| [投机解码与并行解码](topic:sys.inf.spec) | 机制复用 | 草稿-验证与接受率；本模块讲树搜索验证的调度与验证器部署 |
| [Test-Time Scaling](topic:core.reasoning.tts) / [搜索与树状推理](topic:core.reasoning.search) | 算法上游 | 串行修正、并行采样、ToT/MCTS 与验证算法；本模块负责资源形态与 SLO |
| [量化与压缩](topic:sys.inf.quant) / [Agentic RL](topic:core.rl.agentic) | 成本与训练关联 | 量化降低每 token 代价，RL 提供多轮工具与奖励；本模块讲预算与任务 SLO |

岗位：推理优化工程师“分布式、边缘与服务可靠性”阶段、AI Infra 工程师“推理引擎与内存优化”阶段，对应 [推理优化工程师](path:inference) 与 [AI Infra 工程师](path:ai-infra)；在 [大模型推理系统](branch:sys.inf) 中承接 KV/批处理/引擎，连接服务容量与可靠性。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4，每单元复算一个手算示例并写出失效条件。**路线 B（线上问题）**：TPOT 正常但任务超时看单元 3；P99 输出暴涨看单元 4 与单元 1；验证后准确率提升有限但 GPU 翻倍看单元 2。**路线 C（研究）**：沿 [Test-Time Scaling](topic:core.reasoning.tts) 与 [搜索与树状推理](topic:core.reasoning.search) 读原始文献，再回本模块核对服务假设与预算。

可观察成果：① 按配置算长 CoT 与 $n$ 路采样的 KV、token 与分位数容量，区分 reasoning/answer；② 设计请求组 fork/join、分支 KV 与验证器部署；③ 定义 Agent 任务级 SLO 并设计会话缓存、工具等待切换与幂等重试；④ 给出思考预算、压缩与降级策略并监控 P95/P99、截断率与任务成功率。

## 研究前沿与开放问题

- **推理模型服务系统化**（官方文档/预印本）：thinking budget 从软提示演化为语法级过滤与 logit processor 硬约束；[Thinking Budget](source:sglang-thinking-budget-doc)、[RAC](source:sglang-rac-doc)（基于 [CoT 重建剪枝](source:reasoning-pruning-2025)，2025 预印本、文档称 ICLR 2026 接收）与 [Semantic Router](source:vllm-semantic-router-blog)（厂商报告）把预算、压缩与路由变成服务特性。开放问题：按查询难度自动分配预算并保证质量。
- **Agent 程序级调度与 KV 亚稳态**（预印本）：[Autellix](source:autellix-2025)、[InferCept](source:infercept-2024)、[SymbioSys](source:symbiosys-2026) 提升调度对象；2026 年 [KV 容量亚稳态](source:kv-metastability-2026) 指出容量压力可触发难恢复的排队状态。开放问题：任务级 SLO、会话迁移、缓存隔离与命中率兼顾。
- **并行采样与验证服务**（预印本/同行评议）：[Monkeys](source:monkeys-2024) 展示覆盖扩展，[SpecInfer](source:specinfer-2023)（ASPLOS 2024，同行评议）与 [EAGLE-2](source:eagle2) 展示树形草稿一次验证，[Sequoia](source:sequoia-2024) 把硬件感知纳入调度。开放问题：验证器放置、组级 SLO、树注意力内核效率与按组计量。

## 单元阅读顺序与检查方式

1. [推理负载与 Test-Time Scaling 特征](unit:sys.inf.reasoning.load)——输出长度、KV 与采样预算。
2. [并行采样、树搜索与验证服务](unit:sys.inf.reasoning.parallel)——共享前缀、分支 KV 与验证器。
3. [Agent 工作流与会话级服务](unit:sys.inf.reasoning.agent)——会话复用、工具等待与任务 SLO。
4. [思考预算、压缩与尾延迟控制](unit:sys.inf.reasoning.control)——硬预算、压缩、降级与监控。

完成标准：给定配置写出容量与预算计算，并回答输出 P99 是中位 10 倍时哪项资源先耗尽、验证器同池尾延迟怎么变、会话缓存无软引用或域隔离会出什么故障。
