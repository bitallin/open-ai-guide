---
uid: sys.inf.multimodal
kind: topic
title: 多模态与扩散推理服务
description: "从编码器与服务阶段的异构计算出发，串联 EPD 分离、扩散/视频生成并行与缓存、全模态流式服务，建立多模态生成模型推理的指标、资源配比与系统取舍地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

文本 LLM 的服务系统围绕 prefill 建立 KV、decode 逐 token 推进；多模态与生成模型把主线拆成三段。第一，视觉/音频编码器在 prefill 前增加一次性的、计算密集且形状多变的阶段，与内存受限的 decode 共置会干扰。第二，扩散与视频生成不做自回归 token 展开，而是执行 $T$ 次完整去噪前向，进度单位是“步”，缓存对象是跨步特征而非 KV，指标变成首帧、整段延迟、每秒帧与实时因子。第三，全模态模型同时接收多模态输入并流式输出文本、语音或视频，阶段间有依赖，需要背压、缓冲、取消与会话缓存。本模块回答：请求不再以文本 decode 为中心时，瓶颈、指标、缓存与配比如何重新设计？

学完本模块，你应能：① 把多模态/生成式请求拆成编码、prefill、decode、去噪步与解码发布等阶段，估算算力、显存、延迟与瓶颈；② 解释 EPD 分离、编码缓存、扩散步缓存与并行、步蒸馏的机制与代价；③ 为流式/双工服务定义首包、首帧、实时性、打断延迟指标，设计背压、取消与阶段级 SLO；④ 判断问题归属：纯文本服务、PD 分离还是 KV 缓存治理。

## 知识树：三个单元的分工

三个单元按“请求初始化 → 迭代生成 → 多阶段编排”展开：单元 1 处理编码器与三阶段资源池，单元 2 处理图像/视频的去噪循环与加速，单元 3 把编码器、语言模型、语音/视频生成器与 codec 组织成流式或双工服务。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [多模态编码器与 EPD 分离](unit:sys.inf.multimodal.encoder) | 三阶段特征差异是什么？为何以及如何把编码器拆成独立资源池？ | 三阶段模型、ViT 动态分辨率与 token 预算、编码缓存与三层 VLM 缓存、vLLM EC、SGLang EPD、异构 EPD、特征/KV 传输；不重讲通用 PD 与 KV 压缩 |
| 2 | [扩散/视频生成推理的并行与缓存](unit:sys.inf.multimodal.diffusion) | 去噪步为何串行？并行、缓存与步蒸馏各省什么、代价是什么？ | 每步 FLOPs/显存、步号同步与调度、ParaDiGMS 与 DistriFusion 通信、DeepCache/TeaCache/Cache-DiT 与 Amdahl、视频 token/RTF；不重讲扩散数学 |
| 3 | [全模态与流式服务](unit:sys.inf.multimodal.omni) | 多模态输入输出如何 token 化？流式/双工为何需要背压、缓冲与取消？ | 阶段依赖、TTFA、音频/视频实时性与容量、背压与打断延迟、vLLM-Omni 与 SGLang 组件、会话缓存与 SLO；不重复 EPD 与扩散细节 |

<figure class="theory-figure">
<svg viewBox="0 0 720 100" role="img" aria-labelledby="mm-map-title mm-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mm-map-title">多模态与扩散推理服务三单元关系</title>
<desc id="mm-map-desc">从左到右为编码器与 EPD、扩散/视频生成、全模态与流式三个单元，分别对应请求初始化阶段与资源池、去噪步并行与缓存、多阶段流式编排。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="24" width="204" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="24" y="55">1 编码器与 EPD</text>
<rect x="254" y="24" width="204" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="268" y="55">2 扩散/视频生成</text>
<rect x="498" y="24" width="212" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="512" y="55">3 全模态与流式</text>
</g>
</svg>
<figcaption>图 1：三个单元分别对应请求初始化、迭代去噪与多阶段流式编排。</figcaption>
</figure>

三个单元分别对应请求初始化、迭代去噪与多阶段编排，瓶颈与优化对象各不相同。

## 在技术演进主线中的位置

文本推理先经历 PD 分离与 goodput 配比。多模态的第一个变化是 LMM 的视觉编码器让请求初始化多出一段计算：vLLM 2025 年 11 月把原生 encoder disaggregation 合入并随 0.11.1 提供，四图负载上 1E3PD 把 goodput 从 6 提到 12 QPS（[vLLM Encoder Disaggregation](source:vllm-epd-blog)，2025，官方工程博客，非同行评议）；SGLang 2026 年文档提供 encoder-only/language-only、Mooncake 全局多模态嵌入缓存与异构 CPU+GPU EPD（[SGLang EPD Disaggregation](source:sglang-epd-doc)，2026，官方文档；[SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)，2026，官方博客）。

第二条线是生成模型服务化：DistriFusion（CVPR 2024）用位移 patch 并行在 8×A100 上报告 6.1 倍，TeaCache（CVPR 2025）用时间步嵌入估计做跨步缓存并报告最高 4.41 倍；SGLang Diffusion 把扩散管线纳入 SGLang 调度与内核生态（USP、CFG 并行、TP）（[SGLang Diffusion](source:sglang-diffusion-blog)，2025，官方工程博客）；vLLM-Omni 把模态编码器、LLM 核心与 DiT 生成器统一到阶段管线（[vLLM-Omni](source:vllm-omni-blog)，2025，官方博客）。第三条线：Qwen2.5-Omni 用 Thinker-Talker、TMRoPE、block-wise 编码器与滑动窗口 DiT 支持任意模态输入与流式输出（[Qwen2.5-Omni Technical Report](source:qwen25omni-2025)，2025，技术报告/预印本）。这些证据多来自 2025–2026 年官方博客、文档与技术报告，配置不一，公开同行评议系统论文仍有限；脉络见 [大模型推理系统](branch:sys.inf) 与 [AI 计算系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修：[推理引擎架构](topic:sys.inf.engine) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)。关联：[视觉表征与编码](topic:core.mm.vision)（ViT 与动态分辨率）、[扩散、流匹配与生成模型](topic:core.mm.generation)（扩散数学）、[视频理解与生成](topic:core.mm.video)（视频 VAE）、[GPU 架构与性能模型](topic:sys.hw.gpu)（Roofline）、[分布式推理与分离部署](topic:sys.inf.distributed)（PD 分离与 KV 传输）。边界：纯文本服务指标与调度归 [服务指标、调度与容量](topic:sys.inf.serving)；KV 压缩、驱逐与分层归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，扩散步缓存不是 KV cache；EPD 只增加 Encoder 阶段，通用 PD 原理属于 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)。岗位路径上，本主题是 **AI Infra 工程师** 与 **推理优化工程师** 的进阶内容，也支撑多模态算法、评测与研究岗位，可结合 [AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference) 与 [多模态工程路径](path:multimodal) 阅读。

## 学习路线与学习成果

**路线 A（系统学习）。** 按 1→2→3 阅读：单元 1 完成 4 图 640×640 的三阶段手算与配比，单元 2 复算图像步时间、缓存 Amdahl 与 480p 视频 token/显存/RTF，单元 3 计算 TTFA、音频会话容量、打断延迟与会话缓存占用。每读一个机制，写出它改变的是哪个阶段、指标与资源。

**路线 B（从线上问题切入）。** 多图请求拖慢文本、TPOT 抖动 → 单元 1；图像/视频生成慢或显存爆 → 单元 2；语音对话卡顿、打断慢 → 单元 3。选型时选一篇 2024 年后的工作，核对模型/GPU/分辨率/步数/阈值/基线，把加速比拆成步数、每步效率、并行、缓存与固定开销。

可观察成果：① 能把多模态请求拆成 E/P/D 或 Thinker/Talker/DiT 阶段并估算时间、显存与主导瓶颈；② 能推导 EPD 配比、编码缓存收益、扩散缓存 Amdahl 上限、视频 RTF 与音频会话容量；③ 能为流式/双工服务设计背压、缓冲、取消与阶段级 SLO；④ 能识别“EPD 总是更快”“缓存无损”“步数减半延迟减半”“取消即断连”“扩散可用连续批处理”等反例，明确与纯文本服务、PD 分离、KV 缓存治理的边界。

## 研究前沿与开放问题

前沿集中在三处：**EPD 与多模态资源池**（vLLM 原生 encoder disaggregation、SGLang EPD 与异构 CPU+GPU EPD、Mooncake 全局缓存与设备感知路由，证据多为官方博客/文档）；**扩散与视频服务**（DistriFusion 的位移 patch 并行、TeaCache 的时间步嵌入感知缓存、SGLang/vLLM-Omni 的管线与并行/缓存后端）；**全模态流式/双工**（Qwen2.5-Omni 的 Thinker-Talker、TMRoPE 与滑动窗口 DiT，vLLM-Omni 的阶段抽象与 SGLang 的 EPD+Diffusion 组合）。开放问题：动态混合下 E:P:D 最优配比与在线扩缩；编码/会话缓存的一致性、版本与租户隔离；扩散缓存的误差界及其与少步蒸馏/并行的组合；单卡实时视频（RTF≥1）的路线与质量代价；全模态统一调度与完整双工协议；统一评测定义与公开 trace。

## 单元阅读顺序与检查方式

1. [多模态编码器与 EPD 分离](unit:sys.inf.multimodal.encoder)（order 1）——写出三阶段时间式与算术强度对比，完成 4 图配置的配比、缓存与 250 MiB KV 传输计算；说清 vLLM EC、SGLang EPD/异构 EPD 与三层 VLM 缓存的差别。
2. [扩散/视频生成推理的并行与缓存](unit:sys.inf.multimodal.diffusion)（order 2）——算图像步时间与缓存 Amdahl 上限、480p 视频 token/显存/RTF 与并行通信占比；比较 ParaDiGMS、DistriFusion、DeepCache、TeaCache、Cache-DiT 与步蒸馏。
3. [全模态与流式服务](unit:sys.inf.multimodal.omni)（order 3）——拆解 TTFA，算音频会话容量、缓冲与打断延迟、多轮会话缓存占用；描述 Thinker-Talker 与 vLLM-Omni/SGLang 组件的阶段依赖，设计背压、取消与阶段级 SLO。

检查：每单元先做手算并对照文中结果，再回答自测题；最后用三个边界问题自检：纯文本 LLM 服务、通用 PD 分离、KV 压缩与分层分别去哪个主题？答不出时回到对应主题。
