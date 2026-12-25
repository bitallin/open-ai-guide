---
uid: sys.inf.engine
kind: topic
title: 推理引擎架构
description: 从请求生命周期、执行后端、SGLang 结构化程序、模块化硬件适配到注意力内核与图捕获，建立推理引擎的分层模型与选型标准。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

推理引擎是权重与 GPU 之间的运行时：把请求变成 token，把 token 切成可动态组批的计算，再把每步 logits 变回流式文本。同一模型在同一 GPU 上，换引擎、换执行后端或换批组成，TTFT、TPOT 与吞吐可能相差数倍；差异来自分层协作：API 前端是否阻塞、调度器每步选哪些请求、KV 管理器如何分配与复用块、执行器是否用图捕获与融合内核、采样与反分词是否在关键路径上。

本模块不重讲 KV 容量公式、批处理算法或在线 softmax（分属 KV、批处理与硬件内核），而回答这些机制如何装进引擎并在 vLLM、SGLang、TensorRT-LLM 间取舍。学完应能：① 画出引擎分层并追踪请求状态；② 解释 CUDA Graph、torch.compile、可替换注意力后端与 TensorRT 引擎的收益与条件；③ 说明 SGLang 的程序原语、RadixAttention 与约束解码；④ 从模型覆盖、并行/量化、LoRA、硬件插件与路由层比较三大引擎。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [引擎分层与请求生命周期](unit:sys.inf.engine.arch) | 请求经过哪些组件？调度器、KV 管理器、执行器、采样器如何交接？ | API/SSE、调度步、KV 块、采样与指标；不展开批处理算法 |
| 2 | [执行后端与内核优化](unit:sys.inf.engine.runtime) | eager、CUDA Graph、torch.compile、TensorRT 引擎各自适合什么？ | 后端对比、注意力后端替换、TRT-LLM 路线、编译时间与硬件绑定 |
| 3 | [SGLang 与结构化程序执行](unit:sys.inf.engine.sglang) | 多次调用如何共享前缀并并行分支？约束解码如何减少无效生成？ | DSL 原语、RadixAttention、JSON 与正则约束、v0.4 调度与缓存感知路由 |
| 4 | [模块化与硬件适配](unit:sys.inf.engine.ecosystem) | 一个引擎如何覆盖多模型、多硬件与多租户？ | TP/PP/EP 接口、量化与前缀缓存、LoRA、平台插件、Dynamo 等编排层 |
| 5 | [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels) | 内核、图捕获与编译如何与分页 KV、变长批协作？ | FlashAttention/FlashInfer/FlashMLA/DeepGEMM、piecewise graph、torch.compile |

<figure class="theory-figure">
<svg viewBox="0 0 660 150" role="img" aria-labelledby="eng-map-title eng-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="eng-map-title">五个单元的关系</title>
<desc id="eng-map-desc">单元 1 是请求入口，单元 2 与 5 管执行，单元 3 管结构化程序，单元 4 管多模型多硬件。</desc>
<defs><marker id="eng-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="12" width="196" height="44" rx="7" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="38">1 引擎分层与生命周期</text>
<rect x="236" y="12" width="186" height="44" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="248" y="38">2 执行后端与内核优化</text>
<rect x="8" y="92" width="196" height="44" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="20" y="118">3 SGLang 结构化执行</text>
<rect x="236" y="92" width="186" height="44" rx="7" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="248" y="118">5 注意力内核与图捕获</text>
<rect x="462" y="12" width="190" height="124" rx="7" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="474" y="38">4 模块化与硬件适配</text>
<text x="474" y="68" font-size="11" fill="#586779">多模型 · 多硬件</text>
<text x="474" y="92" font-size="11" fill="#586779">多租户 · 路由</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#eng-arrow)">
<path d="M204 34 H232"/><path d="M106 56 V88"/><path d="M204 114 H232"/><path d="M422 114 H458"/><path d="M422 34 H458"/>
</g>
</svg>
<figcaption>图 1：单元 1 是请求入口，单元 2 与 5 解释执行与内核，单元 3 组织结构化程序，单元 4 连接多模型、多硬件与多租户。</figcaption>
</figure>

边界：批处理归 [连续批处理与内存管理](topic:sys.inf.batching)，KV 原理归 [KV Cache 与自回归解码](topic:sys.inf.kv)，内核推导归 [GPU 编程与算子](topic:sys.hw.kernels)。

## 在技术演进主线中的位置

第一阶段是调度从请求级降到迭代级：[Orca](source:orca)（OSDI 2022，同行评议）让请求在每次迭代动态进出批次，[vLLM](source:vllm)（SOSP 2023，同行评议）用 PagedAttention 分页管理 KV。第二阶段出现路线分化：vLLM 走灵活运行时与开源生态，[SGLang](source:sglang)（NeurIPS 2024，同行评议）用 RadixAttention 与结构化程序原语，TensorRT-LLM（[仓库](source:tensorrt-llm-repo)，一手工程文档）以编译与 NVIDIA 硬件适配见长。第三阶段是执行与编排一起工程化：[vLLM V1](source:vllm-v1-blog)（2025 技术博客）统一调度并引入 zero-overhead prefix caching 与 piecewise CUDA Graph；[SGLang v0.4](source:sglang-v04-blog)（2024 技术博客）把调度与 GPU 执行重叠；[FlashInfer](source:flashinfer)（MLSys 2025，同行评议）成为共用后端；[Dynamo](source:dynamo-docs)（2025 一手文档）把路由与指标移到引擎之外。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [连续批处理与内存管理](topic:sys.inf.batching)；注意力结构回看 [注意力机制](topic:core.arch.attention)。下钻主题是 [GPU 编程与算子](topic:sys.hw.kernels)（内核原理）与 [计算图与编译器](topic:sys.hw.compilers)（IR/pass）；相邻主题是 [量化与压缩](topic:sys.inf.quant)、[分布式推理与分离部署](topic:sys.inf.distributed) 与 [服务指标、调度与容量](topic:sys.inf.serving)。岗位路径上，本主题是 [推理优化工程师](path:inference) 的核心与 [AI Infra 工程师](path:ai-infra) 的进阶内容。

## 学习路线与学习成果

路线 A：1→2→3→4→5，依次完成请求延迟拆解、执行后端对比、RadixAttention 与约束解码收益、LoRA 显存与路由命中率、内核选择与图捕获的手算。路线 B（有部署经验）：从 TTFT/TPOT/显存/扩容四个症状切入，检查排队、后端、LoRA 与路由。

可观察成果：① **架构与生命周期**：画出 API、tokenizer、调度器、执行器、KV 管理器、采样器与流式输出的分层并追踪状态；② **执行后端与优化**：解释 CUDA Graph、可替换注意力后端、融合与量化内核、TensorRT-LLM 编译的收益与限制；③ **引擎选型比较**：从模型覆盖、调度能力、硬件绑定、缓存/结构化输出与运维成本比较 vLLM、SGLang、TensorRT-LLM。

## 研究前沿与开放问题

前沿有四条线：引擎核心重构（[vLLM V1](source:vllm-v1-blog)，2025 技术博客；[SGLang v0.4](source:sglang-v04-blog)，2024 技术博客）；可组合注意力后端（[FlashInfer](source:flashinfer)，MLSys 2025 同行评议）；硬件与精度适配，如 TensorRT-LLM 的 PyTorch 后端与量化内核、DeepSeek 系 MLA 与稀疏注意力（[vLLM DSA 博客](source:vllm-deepseek32-blog)，2025 工程博客）；以及编排与路由（[Dynamo 文档](source:dynamo-docs)，2025 一手文档）。开放问题：图捕获与动态形状、连续批组成、投机解码如何共存；跨 GPU 架构的内核可移植性；结构化输出的批内异步语法推进；多租户前缀缓存的隔离与公平；Agent 程序级调度是否进入引擎核心。

## 单元阅读顺序与检查方式

1. [引擎分层与请求生命周期](unit:sys.inf.engine.arch)：拆出 2,000 输入、300 输出的 TTFT/TPOT 组成，说明调度器、KV 管理器与执行器的接口。
2. [执行后端与内核优化](unit:sys.inf.engine.runtime)：比较 eager、CUDA Graph、torch.compile 与 TensorRT 引擎的启动开销、编译代价与硬件绑定。
3. [SGLang 与结构化程序执行](unit:sys.inf.engine.sglang)：手算 RadixAttention 的 token 节省与约束解码的语法开销。
4. [模块化与硬件适配](unit:sys.inf.engine.ecosystem)：估算 LoRA 适配器显存，解释插件化后端与外部路由层的职责。
5. [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels)：按给定批形状选择内核与图捕获策略，并说出失效条件。

检查方式：逐单元完成自测题并复算手算示例；能用 [GPU 编程与算子](topic:sys.hw.kernels) 解释内核差异，用 [KV Cache 与自回归解码](topic:sys.inf.kv) 解释缓存差异。
