---
uid: sys.inf.reliability
kind: topic
title: 可靠性、容错与多租户
description: 从故障检测、冷启动、多租户隔离到版本更新与确定性推理，建立推理服务在异常、过载与多版本并存下守住 SLO 的系统设计框架。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

推理服务是长期运行、多租户共享、模型持续更新的在线系统，既面对 OOM、GPU 掉卡、进程崩溃与重试风暴，也面对推理特有的状态故障：数十 GB 权重导致的长冷启动、KV/前缀缓存驱逐引发的亚稳态、跨版本 KV 污染、跨租户缓存泄露与非确定性。只做多副本与健康检查，无法解释短突发后的持续高延迟，也回答不了升级时旧前缀缓存为何必须失效。

模块沿“故障处理 → 恢复速度 → 共享隔离 → 版本演进 → 数值可复现”组织 5 单元。学完应能：① 设计错误分类、幂等续传、健康探针、降级与亚稳态治理；② 拆解冷启动并用分层存储、预热、休眠/权重缓存与预测性扩缩缩短恢复；③ 设计租户配额、公平调度、缓存键与隐私边界；④ 规划滚动/灰度/回滚、排空与 KV 失效；⑤ 解释批大小导致的数值漂移，选择确定性模式并监控训练-推理一致性。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [故障检测、重试与降级](unit:sys.inf.reliability.fault) | 哪些错误可重试？流式中断如何续传？健康检查看什么？缓存为何会亚稳态？ | 错误分类、重试放大、探针、降级阶梯与亚稳态治理 |
| 2 | [冷启动、模型加载与弹性](unit:sys.inf.reliability.coldstart) | 权重加载为何慢？预热做什么？休眠/权重缓存与缓冲副本如何缩短扩容滞后？ | 加载带宽模型、ServerlessLLM、预热/图捕获、sleep/wake、弹性预测 |
| 3 | [多租户隔离与配额](unit:sys.inf.reliability.tenant) | 如何避免噪声邻居与单租户耗尽资源？缓存键与侧信道如何隔离？ | 速率/并发/token/KV 配额、公平调度、缓存域、提示泄露与 DP 共享 |
| 4 | [模型更新、回滚与一致性](unit:sys.inf.reliability.update) | 滚动/蓝绿/金丝雀如何切换？连续批处理下如何保证版本一致？旧 KV 如何失效？ | 发布单元绑定、排空、版本屏障、缓存命名空间、灰度/影子、回滚 |
| 5 | [确定性推理与训练-推理一致性](unit:sys.inf.reliability.determinism) | 为何 `temperature=0` 仍会变？batch-invariant 与全栈固定如何实现？ | 浮点归约、batch-invariant、SamePath、训练-推理 KL、模式与监测 |

<figure class="theory-figure">
<svg viewBox="0 0 700 110" role="img" aria-labelledby="rel-map-title rel-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rel-map-title">五个单元的关系</title>
<desc id="rel-map-desc">五个单元依次为故障检测与降级、冷启动与弹性、多租户隔离、更新与回滚、确定性推理。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="6" y="24" width="126" height="48" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="14" y="53">1 故障与降级</text>
<rect x="146" y="24" width="126" height="48" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="154" y="53">2 冷启动弹性</text>
<rect x="286" y="24" width="126" height="48" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="294" y="53">3 多租户隔离</text>
<rect x="426" y="24" width="126" height="48" rx="8" fill="#f3eefb" stroke="#6b4aa8" stroke-width="1.5"/>
<text x="434" y="53">4 更新与回滚</text>
<rect x="566" y="24" width="126" height="48" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="574" y="53">5 确定性推理</text>
</g>
<g stroke="#586779" stroke-width="1.8"><path d="M132 48 H144"/><path d="M272 48 H284"/><path d="M412 48 H424"/><path d="M552 48 H564"/></g>
</svg>
<figcaption>图 1：五个单元从故障处理走向数值可复现。</figcaption>
</figure>

边界：服务指标与容量归 [服务指标、调度与容量](topic:sys.inf.serving)；缓存隔离与生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；路由归 [路由与缓存感知放置](unit:sys.inf.distributed.routing)；训练容错归 [集群调度、容错与检查点](topic:sys.train.cluster)。

## 在技术演进主线中的位置

早期在线服务可靠性以健康检查、超时重试、副本冗余为主，假设实例无状态。推理服务打破了这一假设：冷启动要读数十 GB 权重，恢复变成分钟级；KV 与前缀缓存让请求共享状态，驱逐与重算可形成正反馈；多租户共享 GPU/显存带来噪声邻居与侧信道；版本更新需保持 KV 与 tokenizer/引擎一致；动态批处理与归约顺序又让输出不再天然可复现。主线从“进程级高可用”扩展到“状态与版本级可靠性”。

2024 年 [ServerlessLLM](source:serverlessllm)（OSDI 2024，同行评议）把冷启动转向本地多层级 checkpoint 加载；2025–2026 年 [vLLM Sleep Mode](source:vllm-sleep-blog) 与 [SGLang Fast Engine Recovery](source:sglang-fast-recovery-blog)（厂商博客）把权重驻留与进程复用做到秒级切换；确定性方面有 SGLang/vLLM 的 batch-invariant 与 SamePath 跨厂商工作；2026 年 [KV 亚稳态](source:kv-metastability-2026)、[提示泄露](source:prompt-leakage-2026) 等预印本把缓存治理与隐私隔离推为一线问题。完整脉络见 [大模型推理系统主线](story:sys.inf) 与 [大模型推理系统](branch:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [服务指标、调度与容量](topic:sys.inf.serving) 和 [分布式推理与分离部署](topic:sys.inf.distributed)。关联主题包括 [连续批处理与内存管理](topic:sys.inf.batching)、[KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache) 与 [Agent 调度](topic:agt.infra.scheduling)。岗位路径上，本主题是 **AI Infra 工程师**（`path:ai-infra`）进阶、**推理优化工程师**（`path:inference`）核心与 **Agent Infra 工程师**（`path:agent-infra`）服务基础的核心知识。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4→5 阅读，每单元复算一个手算例子：可用性与重试放大、70B 权重加载与扩容滞后、KV/并发配额、KV 失效重算与灰度样本量、FP32 归约与确定性开销。**路线 B（线上问题驱动）**：TTFT 突升但 GPU 利用率不高，先看单元 1 的亚稳态与单元 3 的噪声邻居；扩容慢看单元 2；升级后输出异常看单元 4；RL 训练不稳定或评估不可复现看单元 5。**路线 C（研究/审计）**：选 2024+ 工作核对模型、GPU、精度、引擎版本、负载与基线，把“更快/更稳/更可复现”拆成加载、缓存、调度与数值路径机制，再判断能否外推。

可观察成果：① 能设计错误分类、重试预算、健康探针与降级阶梯，解释重试风暴与 KV 亚稳态；② 能拆解冷启动各阶段，估算权重加载时间，选择分层存储、预热、休眠/权重缓存与缓冲副本；③ 能设计租户配额、公平调度、缓存键与隐私边界，规划滚动/灰度/回滚与 KV 失效；④ 能解释批大小导致的数值漂移，评估确定性方案。

## 研究前沿与开放问题

前沿四向：**冷启动与快速恢复**——[ServerlessLLM](source:serverlessllm)（OSDI 2024，同行评议）用本地多层级 checkpoint 降低启动延迟，休眠/权重缓存把切换压到秒级；**亚稳态与缓存治理**——[KV 容量亚稳态](source:kv-metastability-2026) 与 [前缀缓存亚稳态](source:prefix-metastability-2026)（2026，预印本）表明缓存丢失可在突发结束后持续，需要准入、驱逐、告警与快速恢复；**多租户安全**——[提示泄露](source:prompt-leakage-2026)（2026，预印本）报告 KV 管理侧信道，[DP-Prefix](source:dp-prefix-2026)（2026，预印本）给出 DP 前缀共享；**确定性**——[SGLang 确定性推理](source:sglang-deterministic-blog)、[vLLM bitwise](source:vllm-bitwise-blog) 与 [SamePath](source:samepath-2026)（2026，预印本）推进 batch-invariant、训练-推理一致与跨厂商逐位确定性。

开放问题：如何定义可认证的“确定性等级”与统一冷启动基准？如何为 Agent 会话估计 KV 需求并设计既不浪费也不诱发亚稳态的准入？如何在跨租户缓存复用、差分隐私与吞吐之间取平衡？如何实现连续批处理下不排空、不中断的权重热更新与安全回收？如何让快速恢复、回滚、KV 失效与弹性扩缩协同？

## 单元阅读顺序与检查方式

1. [故障检测、重试与降级](unit:sys.inf.reliability.fault)：错误分类、重试预算、流式续传与降级阶梯，解释 KV/前缀缓存亚稳态。
2. [冷启动、模型加载与弹性](unit:sys.inf.reliability.coldstart)：估算加载时间与阶段拆解，说明预热、休眠/权重缓存与扩容滞后预测。
3. [多租户隔离与配额](unit:sys.inf.reliability.tenant)：计算 KV/并发配额，设计公平调度与缓存键，说清提示泄露、DP 共享与审计计费。
4. [模型更新、回滚与一致性](unit:sys.inf.reliability.update)：规划滚动/灰度/影子与回滚，设计排空、版本屏障、缓存命名空间。
5. [确定性推理与训练-推理一致性](unit:sys.inf.reliability.determinism)：解释浮点非结合性与 batch 影响，比较 batch-invariant、SamePath 与训练-推理 bitwise。

检查：对线上现象给出因果链并复算数字——TTFT 尾部异常查队列、KV/缓存亚稳态与降级；扩容慢查加载阶段与滞后模型；跨租户问题查配额、缓存域与生命周期；更新异常查版本绑定、排空与 KV 失效；复现问题查 batch、缓存、后端、seed 与硬件版本。
