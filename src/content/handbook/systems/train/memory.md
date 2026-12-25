---
uid: sys.train.memory
kind: topic
title: "显存管理与重计算"
description: "从参数、梯度、优化器状态与激活显存预算出发，解释主权重与混合精度、逐层/选择性重计算、CPU/NVMe 卸载与分配器碎片控制，并给出可复算的手算示例与失效边界。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

训练最先撞到的墙常是显存：模型状态放不下，或激活随层数、批与序列长度增长到超过单卡容量。前者由 [并行策略](topic:sys.train.parallel) 与 [卸载](unit:sys.train.memory.offload) 处理，每参数字节基线见 [混合精度与优化器状态](unit:sys.train.memory.mixed)；本模块同时聚焦**激活与临时显存**及峰值：

$$
M_{\text{peak}} \approx M_{\text{state}} + M_{\text{act}} + M_{\text{comm}} + M_{\text{ws}} + M_{\text{frag}}.
$$

混合精度 Adam 状态基线约 16 字节/参数，推导见 [混合精度与优化器状态](unit:sys.train.memory.mixed)，分片见 [数据并行与 FSDP](unit:sys.train.parallel.dp)。学完本模块，你应能：① 推导 16 字节状态与每层激活显存并判断主导项；② 选择逐层全量、选择性、分块或分段重计算并估算额外 FLOPs；③ 判断 offload 是否值得；④ 区分容量型与碎片型 OOM。低精度细节见 [低精度数值格式与训练数值](topic:sys.hw.precision)。

## 知识树：四个单元的分工

四个单元按“状态账本 → 激活与重算 → 带宽换容量 → 峰值与分配器”组织。

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [混合精度与优化器状态](unit:sys.train.memory.mixed) | 16 字节/参数如何构成？主权重、FP32 矩、BF16/FP16 动态范围与 loss scaling |
| 2 | [激活检查点与重计算](unit:sys.train.memory.activation) | 每层激活构成；逐层/选择性/分块/$\sqrt{L}$ 重算、33% 口径与 PP/SP 耦合 |
| 3 | [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload) | 哪些状态放 CPU/NVMe？ZeRO-Offload/Infinity、AIT 与 13B 手算 |
| 4 | [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment) | `allocated`/`reserved`、碎片与 OOM；分阶段峰值、`expandable_segments`、CUDA Graph |

<figure class="theory-figure">
<svg viewBox="0 0 700 120" role="img" aria-labelledby="mem-map-title mem-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mem-map-title">显存管理与重计算四个单元</title>
<desc id="mem-map-desc">四个单元依次为混合精度与优化器状态、激活检查点与重计算、CPU/NVMe 卸载、内存分配与峰值控制。</desc>
<defs><marker id="mem-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="8" y="28" width="150" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="62">1 混合精度状态</text>
<rect x="182" y="28" width="150" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="194" y="62">2 激活与重计算</text>
<rect x="356" y="28" width="150" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="368" y="62">3 层级卸载</text>
<rect x="530" y="28" width="162" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="542" y="62">4 峰值与碎片</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#mem-arrow)">
<path d="M158 57 H180"/><path d="M332 57 H354"/><path d="M506 57 H528"/>
</g>
</svg>
<figcaption>

图 1：四个单元依次完成状态字节账本、激活与重计算、层级卸载和峰值诊断；参数状态分片来自并行策略，长上下文 CP 来自长上下文主题。

</figcaption>
</figure>

## 在技术演进主线中的位置

主线是“状态分片—激活重计算—层级卸载—峰值可控”的逐层扩展。[ZeRO](source:zero)（SC 2020）确立 16 字节/参数混合精度状态基线；[Chen 等人](source:sublinear-memory) 分析激活检查点与 $\sqrt{n}$ 显存；[ZeRO-Offload](source:zero-offload) 与 [ZeRO-Infinity](source:zero-infinity)（SC 2021）把 CPU/NVMe 纳入层级；[选择性激活重计算](source:selective-activation-recompute) 与 [FlashAttention](source:flash-2022)（NeurIPS 2022）削减注意力二次项。

2024 年后走向多并行维联合设计：[Llama 3](source:llama3-2024)（技术报告/预印本，2024）用 CP 降低长序列显存并处理流水线内存不均；[DeepSeek-V3](source:deepseek-v3-2024)（技术报告/预印本，2024）以 FP8 细粒度缩放、重算 RMSNorm 与 MLA 上投影、用 DualPipe 控制峰值，并把 EMA 放 CPU；[TorchTitan](source:torchtitan-2024)（预印本，2024）把 AC/SAC 配置化。[CUDA 编程指南](source:cuda-guide) 与 [torch.compile](source:pytorch-compile) 把分配器与图捕获带入峰值控制；主线见 [系统训练主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [并行策略](topic:sys.train.parallel) 与 [神经网络与反向传播](topic:fnd.dl.training)；HBM 层次见 [GPU 显存层次](unit:sys.hw.gpu.memory)。

| 相关主题/单元 | 关系 | 分工 |
| --- | --- | --- |
| [并行策略](topic:sys.train.parallel) / [数据并行](unit:sys.train.parallel.dp) | 先修 | 状态分片与通信量；本模块给出未分片 16 字节基线 |
| [长序列激活、重计算与显存](unit:sys.train.longctx.memory) | 深入 | CP 后每卡激活/KV 分片与长序列容量规划 |
| [集群检查点](unit:sys.train.cluster.checkpoint) | 边界 | 模型权重持久化，区别于激活检查点 |

岗位路径上，本模块是预训练、后训练、RL、多模态、AI Infra、推理优化与 Agent Infra 等岗位的基础；阶段见 [预训练工程师](path:pretraining) 与 [AI Infra 工程师](path:ai-infra)。

## 学习路线与学习成果

**路线 A（首次）**：按 1→2→3→4 阅读，先推导 16 字节/参数状态预算，再手算 32 层激活与选择性/$\sqrt{L}$ 重算，接着算 13B 单卡卸载，最后做 7B/8 卡峰值与碎片诊断。**路线 B（已有经验）**：从真实 OOM 出发，先按单元 4 区分 `allocated`/`reserved`、反向激活、通信缓冲与工作区，再回单元 1/2 估主导项。

可观察成果：① 写出 16 字节/参数状态拆分与每层激活公式；② 对给定配置估算峰值并给出降峰方案；③ 比较逐层/选择性/分块/$\sqrt{L}$ 重计算；④ 用 AIT 判断 offload 收益并区分容量型/碎片型 OOM。

## 研究前沿与开放问题

前沿有两条：低精度与细粒度缩放，以及重计算与层级卸载的组合。DeepSeek-V3 在 671B MoE 上展示 FP8 训练的工业可行性，依赖 per-block 缩放与高精度累加（[技术报告](source:deepseek-v3-2024)，2024）；[FP8 格式](source:fp8-formats) 给出 E4M3/E5M2 定义。重计算侧，[选择性激活重计算](source:selective-activation-recompute) 与 [ZeRO-Offload](source:zero-offload)/[ZeRO-Infinity](source:zero-infinity) 构成“算力/PCIe 换显存”谱系；[TorchTitan](source:torchtitan-2024)、[Llama 3](source:llama3-2024) 与 [DeepSeek-V3](source:deepseek-v3-2024) 展示重算、CP、DualPipe 与 CPU EMA 的叠加。

开放问题：① 在 4D/5D 并行与 MoE/CP 下自动求解“保存/重算/卸载/分片”组合；② 百万 token 与动态 shape 下激活/KV 峰值预测与碎片治理；③ FP8/FP4 激活存储与重算的数值等价性；④ offload 收益边界与显存报告口径。相关方向见 [长上下文训练系统](topic:sys.train.longctx) 与 [吞吐、MFU 与成本](topic:sys.train.efficiency)。

## 单元阅读顺序与检查方式

1. [混合精度与优化器状态](unit:sys.train.memory.mixed)——推导 16 字节/参数、主权重与 FP32 矩的必要性、BF16/FP16 动态范围与 loss scaling；完成 7B/13B 状态账本。
2. [激活检查点与重计算](unit:sys.train.memory.activation)——核对每层公式、TP/SP/PP 变体、逐层/选择性/分块/$\sqrt{L}$ 重算与 33% 口径；完成 32 层手算。
3. [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)——用 AIT、带宽需求与 13B 手算判断 offload 是否值得。
4. [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)——用分阶段峰值、`allocated`/`reserved`、碎片诊断与 CUDA Graph 条件解释一次 OOM。

完成标准是能复算手算示例，并回答：`allocated` 66 GB、`reserved` 74 GB 的 OOM 先查什么？逐层检查点改为选择性重计算后步时与显存怎么变？显存仍不够时选 offload 还是小 microbatch 重计算？更多见 [并行策略](topic:sys.train.parallel) 与 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)。
