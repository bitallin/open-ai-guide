---
uid: sys.inf.moe
kind: topic
title: MoE 推理与专家并行
description: 从专家并行、负载均衡到 attention–expert 解耦与专家分页，建立可扩展 MoE 服务的容量、通信、尾延迟与部署取舍地图。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

MoE 用稀疏激活把每 token 计算压到很小的子集，但推理不会自动变便宜：总权重仍接近整个模型，解码时被选中的专家仍要读权重；专家分片到多卡后，token 每层都要 dispatch 到专家所在卡、再 combine 回来；请求分布变化还会让少数专家变成热点，拖慢整组同步。DeepSeek-V3 的 671B/37B 与 Kimi K2 的 1T/32B 都是典型：算力按激活参数计，显存按总权重计，延迟按最慢的 rank 计。

本模块回答：**如何让稀疏激活转化为可扩展、可预测、满足 SLO 的 MoE 推理服务？** 学完应能：① 估算每卡专家权重、KV、all-to-all 字节/延迟与重叠收益；② 解释热点如何放大 TPOT 尾延迟，并设计冗余、EPLB、迁移与拓扑放置；③ 在 EP、PD、解耦与专家分页间做有条件的取舍；④ 读懂 DeepSeek-V3、Kimi K2、vLLM、SGLang、MegaScale-Infer 与 MoE-Infinity 等一手材料及其前提。

## 知识树：三个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [专家并行与 all-to-all 推理](unit:sys.inf.moe.ep) | 专家如何分片？all-to-all 字节与延迟？ | 每卡权重与 EP 度、字节/时间/算术强度、DeepEP/DeepGEMM、FP8、EP32/EP320、分片差异 |
| 2 | [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance) | 热点如何放大 TPOT 尾延迟？冗余、EPLB、迁移如何选？ | 热点检测、冗余/迁移成本、EPLB 分层/全局、拓扑匹配、wide-EP+PD 容量耦合、TPOT 度量 |
| 3 | [Attention–Expert 解耦与专家分页](unit:sys.inf.moe.disagg) | 何时拆 attention/expert 池？放不下 GPU 如何分页？ | MegaScale-Infer 分离池、PD+EP 的 KV/路由流、Paged Experts 命中/拷贝/预取/波次、MoE-Infinity、容量与故障域 |

<figure class="theory-figure">
<svg viewBox="0 0 700 90" role="img" aria-labelledby="moe-map-title moe-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="moe-map-title">MoE 推理三个单元的关系</title>
<desc id="moe-map-desc">依次为：专家并行与 all-to-all；负载均衡、冗余与迁移；attention–expert 解耦与专家分页。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="18" width="206" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="24" y="40">1 专家并行与 all-to-all</text>
<text x="24" y="57" font-size="10" fill="#586779">放置 · dispatch/combine · 重叠</text>
<rect x="246" y="18" width="206" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="260" y="40">2 负载均衡、冗余与迁移</text>
<text x="260" y="57" font-size="10" fill="#586779">热点 · EPLB · 拓扑 · TPOT</text>
<rect x="482" y="18" width="208" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="496" y="40">3 解耦与专家分页</text>
<text x="496" y="57" font-size="10" fill="#586779">分离池 · PD+EP · host/NVMe</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none">
<path d="M216 44 H244"/><path d="M452 44 H480"/>
</g>
</svg>
<figcaption>图 1：单元 1 建立专家放置与 all-to-all 模型，单元 2 处理热点、冗余与尾延迟，单元 3 扩展到解耦与专家分页。</figcaption>
</figure>


## 在技术演进主线中的位置

MoE 从稀疏门控、Switch Transformer 容量路由，发展到 DeepSeekMoE 的细粒度专家与共享专家，以及 DeepSeek-V3 的 256 路由 + 1 共享专家、top-8 与 FP8 配方（技术报告/预印本，2024，[DeepSeek-V3](source:deepseek-v3-2024)）；万亿参数模型让推理从“把 MoE 当稠密模型做 TP”转向“EP + 大 batch + 负载均衡 + PD 分离”。

2025–2026 年有三条主线。**通信与内核**：DeepEP 提供高吞吐/低延迟 all-to-all 与 FP8 dispatch，DeepGEMM 提供 FP8/FP4 GEMM 与融合 MoE 内核，vLLM 把 DeepGEMM 设为默认并把 Wide-EP 做到 2.2k tokens/s/H200 的特定结果（官方博客，2025-12-17，[vLLM Large Scale Serving](source:vllm-large-scale-serving-blog)）。**负载与部署**：DeepSeek-V3 的 EP32/EP320 与冗余专家，Kimi K2 在 128 张 H200 上用 PD + 大规模 EP、96 个解码冗余专家与 EPLB（官方博客，2025-07-20，[Kimi K2 部署](source:sglang-kimi-k2-ep-blog)）。**解耦与内存层级**：MegaScale-Infer 把同层 attention 与 FFN 拆到独立节点池（预印本，2025，[MegaScale-Infer](source:megascale-infer)），SGLang 把 Paged Experts 合入 main（官方博客/文档，2026，[Paged Experts](source:sglang-paged-experts-blog)），MoE-Infinity 面向个人设备做请求级专家缓存（预印本，2024，[MoE-Infinity](source:moe-infinity-2024)）；Qwen3 等技术报告也显示 MoE 与稠密系列并行发展（技术报告，2025，[Qwen3](source:qwen3-2025)）。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [分布式推理与分离部署](topic:sys.inf.distributed) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)：需要 TP/PP/DP 通信与显存模型、KV 字节公式、PD 与 goodput 直觉。算法侧先读 [混合专家模型（MoE）](topic:core.arch.moe)；硬件侧需要 [专用加速器与互联](topic:sys.hw.accelerators)；训练侧可读 [混合专家（MoE）训练系统](topic:sys.train.moe)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [分布式推理与分离部署](topic:sys.inf.distributed) | 先修 | TP/PP、PD、KV 传输与路由 |
| [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache) | 相关 | KV 驱逐/分层；不要与专家权重分页混淆 |
| [混合专家模型（MoE）](topic:core.arch.moe) | 算法基础 | 路由/负载均衡/专家结构 |
| [混合专家（MoE）训练系统](topic:sys.train.moe) | 训练对应 | 训练侧 EP 与算法；本主题只引用结论 |

岗位路径：本主题属于 **AI Infra 工程师** 与 **推理优化工程师** 的核心知识，见 [AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3 读，先手算 DeepSeek-V3 每卡专家权重与单层 all-to-all 字节，再做冗余显存与热点 TPOT 算例，最后比较解耦池、PD+EP 与专家分页的条件。**路线 B（已有分布式经验）**：从单元 2 的负载—容量耦合切入，遇通信/内核细节回单元 1；超大模型重点读单元 3，并区分专家分页与 [KV 分层缓存](topic:sys.inf.kvcache)。**路线 C（研究/选型）**：选 2024+ 来源核对模型、GPU、精度、并行度、batch、序列与 SLO，把加速比拆成计算、通信、显存、负载与调度五部分。

可观察成果：① 估算每卡专家/KV 显存、all-to-all 字节/时间、每专家批与瓶颈；② 设计冗余/EPLB/迁移方案，用 TPOT P99、专家等待与 all-to-all 时间评价；③ 比较 EP、Wide-EP、PD+EP、模块解耦与分页；④ 识别常见误区。

## 研究前沿与开放问题

前沿有三方向。**通信与内核**：DeepEP 统一高吞吐/低延迟 all-to-all、FP8 dispatch 与冗余专家 NVLink 权重交换（开源项目，2025 起，[DeepEP](source:deepep-repo)），DeepGEMM 从 FP8 扩展到 FP4/BF16 与 Mega MoE（开源项目，2025 起，[DeepGEMM](source:deepgemm-repo)）；但通信仍占 SM、zero-SM 尚未支持。**大规模部署与负载**：DeepSeek-V3 的两阶段 EP、冗余与 IB 直连，Kimi K2 的 PD+128 卡 EP，vLLM 的 Wide-EP/DBO/EPLB 说明负载、容量与并行度必须联合设计，但公开数字多来自特定硬件/负载。**解耦与内存层级**：MegaScale-Infer 的分离池、Paged Experts 的主机/NVMe 分页、MoE-Infinity 的请求级预取，把“专家放在哪里”变成与 KV、带宽、异构硬件耦合的设计空间。

开放问题：① 弹性 EP/迁移如何与 in-flight 请求、CUDA Graph、路由一致性协同；② PD、长上下文、MTP 叠加时重叠的收益边界；③ 负载预测、副本路由与全局实例路由如何联合优化；④ 专家分页与 EP/TP、FP8/FP4、KV 分层的统一容量模型与确定性契约；⑤ 解耦池与 PD 池的故障隔离、异构配比与成本模型；⑥ 多租户尾延迟、公平性与热点口径。

## 单元阅读顺序与检查方式

1. [专家并行与 all-to-all 推理](unit:sys.inf.moe.ep)（order 1）——专家放置、dispatch/combine 字节与时间、算术强度、重叠、DeepEP/DeepGEMM 与分片差异；完成 EP=32 手算。
2. [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance)（order 2）——热点指标、TPOT 放大、冗余显存与迁移成本、EPLB、wide-EP+PD 容量耦合。
3. [Attention–Expert 解耦与专家分页](unit:sys.inf.moe.disagg)（order 3）——MegaScale-Infer 分离池、PD+EP 数据流、Paged Experts 命中/拷贝/预取/波次、MoE-Infinity 与 $K$/KV 容量规划。

检查方式：能复算三个单元的手算示例、回答自测题，并判断瓶颈在 all-to-all、热点、KV 还是显存。
