---
uid: sys.inf.spec
kind: topic
title: 投机解码与并行解码
description: "从草稿-验证与接受率出发，串联 Medusa 多头、EAGLE 特征级草稿、Lookahead/检索式并行解码与 MTP/自适应投机，给出不改变目标分布的解码加速体系与收益边界。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

自回归解码每步只生成一个 token，下一步必须等待；小批大小、短到中等上下文时，GPU 大量时间花在读权重与 KV 上。投机解码先让便宜的草稿来源提出多个候选，再让目标模型一次验证，用拒绝采样/树验证决定接受哪段前缀，在严格条件下保持目标分布；它不减少总 FLOPs，而是松开“一次前向推进一个 token”的串行链。

收益取决于接受率、草稿成本与验证边际成本：接受率高、草稿便宜、验证不额外花时间时收益大；低接受率、过大草稿步数、高批大小或长上下文使验证成为实打实开销时可能变慢。六个单元分别覆盖基础理论、草稿来源、无模型并行、训练-运行时协同，以及服务级生产集成、自适应与收益边界。边界：KV 管理属于 [KV Cache 与自回归解码](topic:sys.inf.kv)，调度/批处理属于 [连续批处理与内存管理](topic:sys.inf.batching)，长 CoT/Agent 负载属于 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)。

## 知识树与单元分工

| 顺序 | 知识单元 | 分工 |
| --- | --- | --- |
| 1 | [草稿-验证与接受率](unit:sys.inf.spec.draft) | 拒绝采样证明、α/γ/c/β 成本模型、接受长度手算 |
| 2 | [Medusa 多头预测](unit:sys.inf.spec.medusa) | 主干头、树注意力、典型接受、自蒸馏 |
| 3 | [EAGLE 特征级草稿](unit:sys.inf.spec.eagle) | 特征不确定性、动态树、EAGLE-3 TTT |
| 4 | [Lookahead 与并行解码](unit:sys.inf.spec.lookahead) | Jacobi 池、REST、SuffixDecoding、MagicDec |
| 5 | [多 token 预测与自适应投机](unit:sys.inf.spec.mtp) | MTP、EAGLE-3 TTT、EMA 档位、监控与回退 |
| 6 | [投机解码的生产集成、自适应与收益边界](unit:sys.inf.spec.serving) | 服务收益模型、batch/上下文/量化交互、按 batch 自适应、集成/监控/验收 |

<figure class="theory-figure">
<svg viewBox="0 0 660 110" role="img" aria-labelledby="spec-map-title spec-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="spec-map-title">六个单元的关系</title>
<desc id="spec-map-desc">单元 1 草稿-验证与接受率是基础；单元 2 到 4 提供 Medusa、EAGLE、Lookahead 与检索等候选来源；单元 5 把 MTP 与自适应投机接回成本模型；单元 6 把收益模型、系统集成、自适应控制与生产验收闭合。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="28" width="128" height="48" rx="6" fill="#eef6f4" stroke="#057465"/><text x="18" y="57">1 草稿-验证</text>
<rect x="158" y="28" width="146" height="48" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="168" y="57">2–4 候选来源</text>
<rect x="326" y="28" width="146" height="48" rx="6" fill="#eef2fb" stroke="#4a63a8"/><text x="336" y="57">5 MTP 与自适应</text>
<rect x="492" y="28" width="156" height="48" rx="6" fill="#fdf2f1" stroke="#b0473e"/><text x="502" y="57">6 生产集成与收益闭环</text>
<path d="M136 52 H156 M304 52 H324 M472 52 H490" stroke="#586779" stroke-width="1.5" fill="none"/>
</g>
</svg>
<figcaption>图 1：单元 1 是基础，单元 2–4 是候选来源，单元 5 接回成本模型与运行时控制，单元 6 把生产收益模型、系统集成、自适应与验收闭合。</figcaption>
</figure>

## 在技术演进主线中的位置

基本理论在 2022–2023 年形成：[Leviathan et al.](source:speculative-decoding)（ICML 2023 Oral，同行评议）给出接受率与加速比；[Chen et al.](source:speculative-sampling)（预印本，2023）给出拒绝采样证明与“硬件数值内保持分布”。2024 年 [Medusa](source:medusa)、[EAGLE](source:eagle)、[EAGLE-2](source:eagle2)、[Lookahead](source:lookahead)（均预印本）扩展草稿来源；[REST](source:rest-2023)（NAACL 2024，会议）用检索加 Trie；[MTP 论文](source:mtp-2024)（预印本）与 [DeepSeek-V3](source:deepseek-v3-2024)（技术报告/预印本）把多 token 预测写入训练目标用于服务。2025 年 [EAGLE-3](source:eagle3-2025)（预印本）用多层特征与 training-time test 提高接受长度；[SuffixDecoding](source:suffixdecoding-2024)（预印本，NeurIPS 2025 Spotlight 来源标注）服务 Agent；[SGLang MTP 实践](source:sglang-mtp-blog)（官方博客，2025）报告 DeepSeek-V3 的 MTP 部署；2026 年 [SGLang 自适应投机文档](source:sglang-adaptive-spec-doc)（官方文档）按 batch 分档维护 EMA。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

主线是“从外挂算法到模型与运行时协同”：草稿来源从独立模型扩展到模型自身、特征、检索与后缀，运行时从静态步数走向按负载自适应；它与量化、KV 缓存、PD 分离在生产里相互耦合。

## 先修、关联与岗位路线

硬先修是 [KV Cache 与自回归解码](topic:sys.inf.kv)（prefill/decode 差异、每步 KV 读取与容量公式）、[注意力机制](topic:core.arch.attention)（因果掩码、softmax、GQA/MLA）与 [GPU 架构与性能模型](topic:sys.hw.gpu)（Roofline：小 batch 受带宽限制、大 batch 转向算力受限）。关联：[连续批处理与内存管理](topic:sys.inf.batching) 讲批大小与显存预算如何改变投机成本；[推理引擎架构](topic:sys.inf.engine) 讲树验证、CUDA Graph 与 KV 回滚的引擎集成；[量化与压缩](topic:sys.inf.quant) 讲量化对分布与接受率的影响；[分布式推理与分离部署](topic:sys.inf.distributed) 讲 PD 分离与模块放置；[推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning) 讲长 CoT/Agent 负载。岗位路径上，本主题是 **推理优化工程师** 与 **AI Infra 工程师** 的核心知识，见 [推理优化工程师](path:inference) 与 [AI Infra 工程师](path:ai-infra)；方向背景见 [大模型推理系统](branch:sys.inf)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5→6 阅读，先用拒绝采样证明与 $\alpha=0.7$、$\gamma=4$ 手算掌握成本模型，再比较 Medusa、EAGLE、Lookahead/REST/Suffix 与 MTP/自适应，最后用单元 6 把收益模型、系统集成与监控/回退闭合。**路线 B（有部署经验）**：从症状切入——接受率不低但加速小，先算草稿成本与验证边际成本；短请求/代码补全看 n-gram/检索/后缀与 EAGLE；模型原生多 token 看 MTP；高并发收益下降看自适应档位、调度/图捕获与回退。**路线 C（研究/平台）**：精读论文与技术报告，把“加速倍数”还原到模型、GPU、精度、批大小、输入/输出长度、接受率、草稿成本、验证成本与基线配置，并做服务级 goodput/TBT 验收。

可观察成果：① **加速比推导**：写出期望接受长度与加速比，说明批大小、上下文与草稿成本如何改变最优步数；② **方法比较**：比较独立草稿、Medusa、EAGLE、Lookahead/REST/Suffix、MTP 的机制、训练成本与适用负载；③ **无损性与实现边界**：说明拒绝采样、贪心验证、典型接受、树验证的分布保证及偏差来源；④ **系统集成**：解释批大小、序列长度、PD、量化、CUDA Graph 与自适应档位的影响，并设计监控与回退；⑤ **生产收益闭环**：用 $E[L]$、草稿/验证成本、接受率/耗时监控、TBT/TPOT 与 goodput/成本判断开关与分档策略，写出上线与回退验收。

## 研究前沿与开放问题

**2024+ 代表工作**：[Medusa](source:medusa)、[EAGLE/EAGLE-2](source:eagle2)（预印本，2024）扩展草稿来源；[EAGLE-3](source:eagle3-2025)（预印本，2025）用多层特征融合与 training-time test 提高接受长度；[MTP 论文](source:mtp-2024)与 [DeepSeek-V3](source:deepseek-v3-2024)（技术报告/预印本，2024）把多 token 预测写入训练目标，报告第二 token 85%–90% 接受率、约 1.8 倍 TPS；[SuffixDecoding](source:suffixdecoding-2024)（预印本，NeurIPS 2025 Spotlight 来源标注）服务 Agent；[Lookahead](source:lookahead)、[REST](source:rest-2023)、[MagicDec](source:magicdec-2024) 覆盖无模型并行、检索与长上下文边界。[SGLang MTP 实践](source:sglang-mtp-blog)（官方博客，2025）与 [SGLang 自适应投机文档](source:sglang-adaptive-spec-doc)（官方文档，2026）把投机做成可监控、可切换的引擎特性。

开放问题：① 低精度、量化 KV、张量并行与动态批处理下如何保证或度量精确性？② 树验证的精确采样规则如何与前缀缓存、CUDA Graph 结合？③ 如何在线估计草稿成本、验证边际成本与接受率并按负载切换或关闭投机？④ MTP/EAGLE-3 的训练成本与推理收益如何给出可复现曲线？公开证据多来自特定模型、GPU 与任务。

## 单元阅读顺序与检查方式

1. [草稿-验证与接受率](unit:sys.inf.spec.draft)（order 1）：复述一步等价性证明、推导期望接受长度与加速比，手算 $\alpha=0.7$、$\gamma=4$，说明分布等价何时失效。
2. [Medusa 多头预测](unit:sys.inf.spec.medusa)：写出头公式与参数量，说明树注意力掩码/位置编号，手算期望接受长度。
3. [EAGLE 特征级草稿](unit:sys.inf.spec.eagle)：用条件方差解释特征不确定性，写出训练损失与动态树价值，说明 EAGLE-2 校准与 EAGLE-3。
4. [Lookahead 与并行解码](unit:sys.inf.spec.lookahead)：解释 Jacobi 池与验证，手算窗口开销与后缀树路径价值，说明 REST/Suffix/MagicDec 的适用负载。
5. [多 token 预测与自适应投机](unit:sys.inf.spec.mtp)：写出 MTP 损失与 DeepSeek-V3 模块，解释训练/推理复用、EMA 目标步数与按 BS 分档。

检查：① 每单元自测至少完成 3 题，手算例独立复算；② 给出一个“加速为负”的例子并解释；③ 选一个 2024+ 方法，核对模型、GPU、精度、批大小、输入/输出长度与基线；④ 设计部署方案：目标模型、负载类型、草稿来源、接受率统计与回退条件；⑤ 用单元 6 把方案落成按 batch 分档的自适应策略、监控指标、TBT/质量护栏与灰度/回退验收。
