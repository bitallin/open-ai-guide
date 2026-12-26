---
uid: sys.hw.measure
kind: topic
title: 性能剖析、基准与能耗
description: 从 Nsight 时间线与 Roofline/MFU 剖析、MLPerf 可复现基准与统计区间，到每 token 能耗、PUE、功耗封顶、容量/TCO 与 GPU 可靠性，建立完整的大模型系统测量方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一块 H100，矩阵乘可跑到 75% 峰值，decode 只有 5%；一份报告写 55% MFU，另一份写 38%；700 W 与 500 W 封顶下，“更快”与“更省”的结论又不同。这些差异大多来自**口径、时间窗口与测量边界**。本模块建立把“跑得慢/快/省”变成可复现、可比较、可归因数字的方法。

学完应能：① 用 CUDA events、Profiler 与 Nsight 把步时间拆到内核、通信、拷贝、空隙与 CPU 发射；② 计算 6ND/MFU，分解内核效率、暴露计算与重计算，区分 decode 带宽与 goodput；③ 按 MLPerf 规则与统计方法设计基准，解释 closed/open、场景、置信区间与基准陷阱；④ 按板卡/整机/站点边界核算每 token 能耗、PUE 碳排、功耗封顶容量，并解释故障/TEE 对有效算力的影响。

## 知识树：六个单元的分工

六个单元按“**定位 → 量化 → 比较 → 能耗 → 电力与可靠性 → 容量与 TCO**”排列：

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [Nsight 与性能剖析工具](unit:sys.hw.measure.nsight) | 空隙、通信与慢内核在哪？ | CUDA events、Profiler、Nsight、replay、bank conflict、launch、CUDA Graph |
| 2 | [Roofline 分析与 MFU](unit:sys.hw.measure.roofline) | 算力去哪？decode 为何低 MFU？ | 6ND/注意力/MoE、$\eta_k f/r$ 分解、70B 手算、decode 带宽、goodput |
| 3 | [基准与可复现对比](unit:sys.hw.measure.benchmark) | 两份“更快”报告能否比较？ | MLPerf 规则、closed/open、场景、区间与冷启动、陷阱、A/B 协议 |
| 4 | [能耗与成本度量](unit:sys.hw.measure.energy) | 每 token 耗多少电、碳与成本？ | NVML/DCGM/RAPL/PDU、每 token、PUE/碳排、量化/批处理/缓存、封顶能效 |
| 5 | [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power) | 功率预算能放多少 GPU？故障/TEE 损失多少？ | 容量、风冷/液冷、封顶规划、H100/A100 可靠性、ECC/慢卡、TEE、报告 |
| 6 | [容量规划、功率/能源约束与 TCO 核算](unit:sys.hw.measure.capacity) | 带 SLO/排队/故障/功率约束，要多少有效容量、单位成本多少？ | 有效容量、排队余量、负载感知功率规划、TCO、扩容/采购退出条件 |

<figure class="theory-figure">
<svg viewBox="0 0 700 170" role="img" aria-labelledby="meas-map-title meas-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="meas-map-title">性能剖析、基准与能耗的五个单元关系</title>
<desc id="meas-map-desc">五个单元从左到右：剖析与 Nsight 定位时间，Roofline/MFU 量化算力，基准确定公平口径，能耗核算每 token 与碳排，电力与可靠性规划容量并处理故障与 TEE；功耗、温度与故障反作用于性能。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="10" y="42" width="126" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="66">1 剖析与 Nsight</text><text x="20" y="86" font-size="10" fill="#586779">时间线 · 计数器</text>
<rect x="144" y="42" width="126" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="154" y="66">2 Roofline/MFU</text><text x="154" y="86" font-size="10" fill="#586779">6ND · 分解 · decode</text>
<rect x="278" y="42" width="126" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="288" y="66">3 基准与可复现</text><text x="288" y="86" font-size="10" fill="#586779">MLPerf · 区间 · 端到端</text>
<rect x="412" y="42" width="126" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="422" y="66">4 能耗与成本</text><text x="422" y="86" font-size="10" fill="#586779">每 token · PUE · 碳排</text>
<rect x="546" y="42" width="142" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="556" y="66">5 电力、散热与可靠性</text><text x="556" y="86" font-size="10" fill="#586779">容量 · 故障 · TEE</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none">
<path d="M136 75 H142"/><path d="M270 75 H276"/><path d="M404 75 H410"/><path d="M538 75 H544"/>
</g>
</svg>
<figcaption>
图 1：五个单元构成“定位、量化、比较、能耗、容量与可靠性”的测量链；下层功耗、温度与故障会反作用于上层性能数字。
</figcaption>
</figure>

## 在技术演进主线中的位置

早期以微基准与单算子 Roofline 为主；MLPerf 固定模型、数据、质量目标、规则与披露字段，并纳入 LLM、四场景、整机墙端功耗与 Storage 的检查点/KV 负载。剖析从 CUDA events 发展到 PyTorch Profiler、Nsight 与计数器；CUDA Graph 成为 decode 降发射开销的默认工具；MFU 从 Megatron/MegaScale 走向通用，也暴露长上下文、MoE、精度与 DVFS 偏差。2024–2026 年的主线是**边界扩展**：单卡峰值→端到端基准与每 token 能耗，板卡→整机/机架/PUE、液冷与封顶，平均步时间→故障、慢卡、ECC/row remap 与 TEE，单次调用→Agent 的 CPU+GPU 能耗。硬件与系统脉络见 [AI 计算系统演进主线](story:sys.hw) 与 [GPU 架构与性能模型](topic:sys.hw.gpu)。

## 先修、关联与岗位路线

硬先修是 [GPU 架构与性能模型](topic:sys.hw.gpu)：[Roofline 与算术强度](unit:sys.hw.gpu.roofline)、[寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)、[Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)，以及均值/方差/置信区间基础。内部顺序为 1→2→3→4→5；分工上，[训练效率、MFU 与成本](topic:sys.train.efficiency) 管并行、时间到收敛、goodput 与成本；[服务指标、调度与容量](topic:sys.inf.serving) 管 TTFT/TPOT/SLO 与调度；[GPU 编程与算子](topic:sys.hw.kernels)、[训练集群、容错与检查点](topic:sys.train.cluster) 提供内核与容错背景。岗位：[AI Infra](path:ai-infra)、[推理优化](path:inference)、[大模型预训练](path:pretraining)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5→6 阅读并完成各单元手算。**路线 B（有经验）**：从“70B 训练 40% MFU”或“decode 0.3% MFU”切入，用单元 2 核对口径与分解，单元 1 定位，单元 3 检查基准，单元 4/5 补能耗与可靠性，单元 6 把容量、功率/TCO 与业务决策连接。

可观察成果：① 用 Nsight 定位空隙、通信、拷贝、bank conflict 与 launch 开销；② 计算 6ND/注意力/MoE 修正的 MFU、decode 带宽上界与 goodput 差异；③ 设计并审核含 A/B 随机化、置信区间、冷/热与端到端拆解的基准；④ 计算每 token 能耗、PUE 碳排与封顶容量，并解释故障/TEE 对有效算力的影响。

## 研究前沿与开放问题

前沿围绕**可复现基准、真实负载能耗与规模可靠性**。标准层面，MLPerf Training/Inference 已纳入 LLM 任务、整机墙端功耗与 Energy Per Stream（[MLPerf Training](source:mlperf-training)、[MLPerf Inference: Datacenter](source:mlperf-inference)，标准，2025；页面 2026 为 v6.1）。能耗上，[Power Hungry](source:power-hungry)（同行评议，FAccT 2024）给出每千次推理的数量级差异；[Where Does the Energy Go?](source:energy-agent-blackwell-2026)（预印本，2026）显示 Agent 的 GPU 遥测漏掉 48.4%–80.1% 系统能耗；[When Power Is the Limit](source:power-limit-amd-2026)（预印本，2026）形式化封顶与延迟容量规划。效率与可靠性上，[MegaScale](source:megascale)（同行评议，NSDI 2025）报告 12,288 卡上 55.2% MFU；[Story of Two GPUs](source:gpu-resilience-2025)（预印本，2025）给出显存可靠性与约 5% 过度配置结论。

开放问题：统一真实 trace 与 FLOPs/MFU/goodput 口径，联合归因 DVFS/温度/封顶，统一碳/水耗边界，标准化 Agent 能耗与 TEE/可靠性容量规划。

## 单元阅读顺序与检查方式

1. [Nsight 与性能剖析工具](unit:sys.hw.measure.nsight)——时间线、stall/bank conflict/Tensor 利用率、launch 与 CUDA Graph。
2. [Roofline 分析与 MFU](unit:sys.hw.measure.roofline)——6ND/注意力/MoE、70B 手算、$\eta_k f/r$、decode 带宽与 goodput。
3. [基准与可复现对比](unit:sys.hw.measure.benchmark)——closed/open、场景、剔除极值/置信区间/冷启动、陷阱与 A/B 协议。
4. [能耗与成本度量](unit:sys.hw.measure.energy)——每 token 能耗、PUE 碳排、量化/批处理/缓存与封顶能效。
5. [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)——容量、风冷/液冷、故障/ECC/慢卡、TEE 与报告。
6. [容量规划、功率/能源约束与 TCO 核算](unit:sys.hw.measure.capacity)——有效容量/排队/故障域、功率封顶下的规划、单位 token/任务 TCO 与审计决策。

**检查方式**：先完成自测与手算，再用“五问诊断法”审报告：比什么（模型/数据/质量/精度/版本）？时间窗口？峰值与 FLOPs 口径？时间线/计数器证据？能耗与可靠性边界？
