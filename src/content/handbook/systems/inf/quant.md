---
uid: sys.inf.quant
kind: topic
title: 量化与压缩
description: 从权重、激活到 KV cache 的低比特表示，串联 GPTQ、AWQ、SmoothQuant、FP8 与 KV 量化、FP4 与 W4A8 系统协同，建立精度、显存、带宽与硬件代际之间的取舍地图。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

70 亿参数模型用 FP16 存储约需 14 GB 权重；单请求解码每生成一个 token 都要把全部权重从 HBM 读一遍，算术强度只有约 1 FLOP/Byte，带宽先于算力饱和；长上下文还叠加随 token 线性增长的 KV cache。**本模块回答：给定模型、硬件、负载与质量约束，对权重、激活与 KV 选什么格式、粒度、缩放与校准方式，才能降低显存、带宽或计算代价，同时使误差可控、内核可执行？**

算法层决定量化映射、粒度、误差补偿与校准数据；数值层决定 INT8/FP8/FP4 的范围与精度；系统层决定反量化是否融合、内核与显存布局是否匹配。只把权重压到 4 bit，可能因反量化开销、非融合内核或 KV 未压缩而拿不到端到端收益；只看硬件峰值，也会忽略离群通道与长上下文退化。

学完本模块，你应能：① 写出量化映射并估算含元数据的有效位宽与压缩率；② 解释 GPTQ 二阶补偿、AWQ 激活感知缩放、SmoothQuant 等价平滑及其前提；③ 区分 W4A16、W8A8、FP8、KV 量化与 W4A8KV4 的精度、显存、带宽与计算路径；④ 手算权重/KV 字节、误差或吞吐上界并设计长上下文评估；⑤ 识别离群通道、校准集偏移、反量化开销与硬件代际缺失等反例。

## 知识树：五个单元的分工

五个单元按“权重 → 激活 → KV 与低精度格式 → 4-bit 系统协同”递进。

| 顺序 | 知识单元 | 核心问题与边界 |
| --- | --- | --- |
| 1 | [后训练量化与 GPTQ](unit:sys.inf.quant.ptq) | 逐层输出误差最小化；量化映射、Hessian 补偿、列分块、压缩与校准 |
| 2 | [激活感知权重量化（AWQ）](unit:sys.inf.quant.awq) | 显著通道为何决定精度；激活统计、等价缩放、α 搜索、W4A16 与分组 |
| 3 | [SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth) | 激活离群值如何迁移；平滑因子、W8A8 校准、层敏感度、INT8/FP8 |
| 4 | [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv) | E4M3/E5M2 与 KV 量化轴；FP8 缩放、LLM.int8()、KV 字节、KIVI/NVFP4 |
| 5 | [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit) | 4-bit 云服务；E2M1 与块缩放、W4A8KV4、QServe、TensorBridge |

<figure class="theory-figure">
<svg viewBox="0 0 700 56" role="img" aria-labelledby="qm-t qm-d" xmlns="http://www.w3.org/2000/svg">
<title id="qm-t">量化与压缩五个单元</title>
<desc id="qm-d">左侧为权重与激活量化（GPTQ、AWQ、SmoothQuant），右侧为 FP8、KV 量化、FP4/NVFP4 与 W4A8 系统协同，覆盖五个单元。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="4" y="8" width="310" height="36" rx="6" fill="#eef6f4" stroke="#057465"/><text x="14" y="31">1–3 权重与激活量化 GPTQ/AWQ/SmoothQuant</text>
<rect x="386" y="8" width="310" height="36" rx="6" fill="#fff7ea" stroke="#b57b22"/><text x="396" y="31">4–5 FP8/KV 量化与 FP4/W4A8 协同</text>
</g>
<g font-family="sans-serif" font-size="14" fill="#586779"><text x="338" y="32">→</text></g>
</svg>
<figcaption>图 1：从 GPTQ/AWQ 的权重量化与 SmoothQuant 的激活平滑，进入 FP8/KV 量化与 FP4/NVFP4、W4A8 系统协同。</figcaption>
</figure>

**边界。** 数值格式与训练数值见 [低精度数值格式与训练数值](topic:sys.hw.precision)；KV 驱逐/分层见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；引擎集成见 [推理引擎架构](topic:sys.inf.engine)；内核实现见 [GPU 编程与算子](topic:sys.hw.kernels)。

## 在技术演进主线中的位置

模型超过约 6.7B 参数时系统性离群特征出现；LLM.int8()（[Dettmers et al., 2022](source:llm-int8)，同行评议，NeurIPS 2022）用向量级缩放加异常值通道 FP16 分解。2022–2023 年形成三条路线：GPTQ（[Frantar et al., 2022](source:gptq)，同行评议，ICLR 2023）以近似二阶信息补偿逐层误差，报告 175B 约 4 GPU 小时量化到 3–4 bit；AWQ（[Lin et al., 2023](source:awq)，同行评议，MLSys 2024）用激活感知缩放保护少量显著权重；SmoothQuant（[Xiao et al., 2022](source:smoothquant)，同行评议，ICML 2023）把激活离群值迁移到权重以支持 W8A8。

2024 年后主线转向联合比特分配与内核协同：KIVI（[Liu et al., 2024](source:kivi)，同行评议，ICML 2024）把 KV 压到 2-bit 并区分 K 的通道轴与 V 的 token 轴；QServe（[Lin et al., 2024](source:qserve-2024)，预印本，2024）提出 W4A8KV4；FP8 在 Hopper 上原生支持，Blackwell 进一步引入 FP4/MXFP4/NVFP4（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）；SGLang 支持 FP8 与实验性 FP4/NVFP4 KV（[量化 KV 文档](source:sglang-quantized-kv-doc)，官方文档，2025；[NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）。见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [神经网络与反向传播](topic:fnd.dl.neural) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)；对 Tensor Core 口径不熟可先读 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)；对舍入不熟可查 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)。

| 关联主题 | 分工 |
| --- | --- |
| [低精度数值格式与训练数值](topic:sys.hw.precision) | 位分配、E4M3/E5M2/E2M1、块缩放与训练数值；本模块讲推理量化与系统收益 |
| [GPU 编程与算子](topic:sys.hw.kernels) | 反量化融合、decode 注意力内核与指令预算 |
| [端侧与边缘推理](topic:sys.inf.edge) | 内存/功耗受限下的 W4A16、KV 与端侧运行时 |
| [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache) | 驱逐、稀疏、分层与缓存隔离；本模块只讨论 KV 数值表示 |

岗位路径上，本模块是 [推理优化工程师](path:inference) 的核心知识与 [AI Infra 工程师](path:ai-infra) 的进阶知识；[多模态算法工程师](path:multimodal) 与 [具身智能算法工程师](path:embodied) 在端侧部署中也会用到 W4A16 与 KV 量化。

## 学习路线与学习成果

**路线 A（首次学习）。** 按 1→2→3→4→5 阅读并手算：Hessian 补偿与 4/3/2-bit 压缩（1）、通道缩放误差与分组元数据（2）、平滑前后动态范围与 W8A8 上界（3）、KV 字节与 K/V 分组误差（4）、W4A8KV4 字节与反量化预算（5）。

**路线 B（有部署经验）。** 按症状切入：decode 慢看权重带宽与 W4A16（1/2），prefill 慢看 W8A8/INT8/FP8（3/4），长上下文并发低看 KV 量化与融合内核（4/5），精度掉点查离群通道与校准集；记录模型、GPU、精度组合、批大小与序列长度。

可观察成果：① 给定模型、精度与上下文，算出权重/KV 字节、带宽下界与算术强度；② 在 W4A16、W8A8、FP8、KV 量化与 W4A8KV4 间选型；③ 推导量化误差、GPTQ 补偿、AWQ/SmoothQuant 缩放与 KV 字节；④ 设计困惑度、下游任务与长上下文评测；⑤ 识别“4-bit 必省 4 倍”“FP8 一定更快”“KV 量化无损”等反例。

## 研究前沿与开放问题

前沿有四方面。第一是**低比特 KV 与块缩放**：KIVI 的 2-bit 非对称分组与 KVQuant 的 per-channel/pre-RoPE/稠密-稀疏方法把 KV 压到 2–3 bit（[KIVI](source:kivi)，同行评议，2024）；SGLang 支持 FP8 与实验性 FP4/NVFP4 KV，报告 NVFP4 每 16 个值占 9 字节（约为 FP8 的 56%）（[NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）。第二是**算法—内核—硬件协同**：QServe 表明反量化开销会吞掉低比特收益（[QServe](source:qserve-2024)，预印本，2024）；Blackwell 引入原生 FP4/NVFP4，而 Hopper 没有 FP4 Tensor Core，需要桥接或回退（[TensorBridge](source:tensorbridge-2026)，会议论文，ATC 2026；[Hopper 4-bit KV](source:fp4-kv-hopper-2026)，预印本，2026）。第三是**混合精度与自动化**。第四是**评估方法**：长上下文、推理链、代码与多模态的退化缺少统一协议。

开放问题：最优比特分配是否有可计算指南？2–3 bit KV 在百万 token 与 Agent 长会话中是否稳定？MXFP4 与 NVFP4 是否收敛？反量化内核如何跨 GPU 代际可移植？

## 单元阅读顺序与检查方式

1. [后训练量化与 GPTQ](unit:sys.inf.quant.ptq)（order 1）——量化映射、逐层目标与 Hessian 补偿，复算 2×2 例子与压缩表。
2. [激活感知权重量化（AWQ）](unit:sys.inf.quant.awq)（order 2）——显著通道由激活分布决定，复算缩放收益与分组元数据。
3. [SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth)（order 3）——等价变换、α 迁移强度、W8A8 硬件前提与层敏感度。
4. [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)（order 4）——E4M3/E5M2、K/V 量化轴、KV 字节与 KIVI 分组。
5. [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit)（order 5）——块缩放、融合反量化、指令预算与硬件代际回退。

检查方式：① 独立完成每单元自测与手算；② 给定“7B、32k 上下文、单张数据中心 GPU”，写出权重与 KV 账并选精度组合；③ 解释 W4A16 为何对 decode 有效而对 prefill 计算收益有限；④ 解释 K/V 为何用不同量化轴；⑤ 诊断“困惑度正常但长上下文失败”。
