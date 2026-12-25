---
uid: sys.train.efficiency
kind: topic
title: 吞吐、MFU 与成本
description: 把训练效率拆成算力兑现率、端到端吞吐、优化手段、容量规划与故障排队后的 goodput，统一 MFU、时间到收敛与每 token 成本的口径，并给出可复算的估算方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

大模型训练的效率不是一个数字。同一个 405B 模型，报 MFU 43% 的人可能按健康窗口的 BF16 稠密峰值算，报 38% 的人可能按 128K 长上下文阶段算（[Llama 3](source:llama3-2024)，2024，技术报告）；MegaScale 在 12,288 张 Ampere GPU 上报告 55.2% MFU，但模型是 175B、硬件与并行配置都不同（[MegaScale](source:megascale)，NSDI 2025，同行评议）。再问工期与成本，又会遇到 tokens/s、时间到收敛、goodput 与故障排队。

本模块用五个单元拆开问题：**先算对算力兑现率（MFU），再算端到端时间与成本，然后看哪些优化真正改善步时间，接着用三本账做容量规划，最后把故障、检查点、排队与回滚纳入有效吞吐。** 学完你应能：① 写出 MFU/HFU、tokens/s/GPU、时间到收敛、每 token 成本与 goodput 的口径；② 把步时间拆成内核、通信、气泡、重计算、数据与检查点，并用 Amdahl 判断优先级；③ 由 FLOPs 反推 GPU 数、显存与网络需求；④ 用 MTBF、检查点与恢复时间估算有效时间与 P95 工期；⑤ 比较方案时核对精度峰值、激活参数与统计窗口。

## 知识树：五个单元的分工

五个单元按“指标—目标—手段—容量—可用性”递进：单元 1 定义算力兑现率，单元 2 接入时间与成本，单元 3 改善步时间，单元 4 用于规划，单元 5 修正 MFU 之外的现实损失。

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [MFU 与有效算力](unit:sys.train.efficiency.mfu) | 峰值兑现了多少？分子分母怎么选？ | 6ND 推导、MFU/HFU、稠密/MoE 激活参数、峰值口径；不展开 Roofline 工具 |
| 2 | [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput) | tokens/s 提升是否等于更快更省？ | $R$、$D^*$、时间到收敛、GPU 小时、每 token 成本、扩展效率；故障修正归单元 5 |
| 3 | [常见效率优化手段](unit:sys.train.efficiency.optimizations) | 步时间花在哪，先优化什么？ | Amdahl、步时间预算、融合/FlashAttention、FP8、重计算、并行/微批、重叠、异步检查点 |
| 4 | [容量规划与扩展效率](unit:sys.train.efficiency.roofline) | 给定工期与模型，要多少卡、显存与带宽？ | 算力/显存/网络三本账、AllReduce 与 bisection、Amdahl/Gustafson、goodput 折扣 |
| 5 | [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput) | MFU 之外的损失如何量化与报告？ | goodput/ETTR、MTBF、检查点间隔、P50/P95、失败重跑/存储/网络/能耗成本 |

<figure class="theory-figure">
<svg viewBox="0 0 700 64" role="img" xmlns="http://www.w3.org/2000/svg">
<title>训练效率五个单元</title>
<desc>MFU 与有效算力、吞吐与成本、优化手段、容量规划、Goodput 与故障修正。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="8" width="128" height="44" rx="8" fill="#eef6f4" stroke="#057465"/><text x="20" y="35">1 MFU</text>
<rect x="150" y="8" width="128" height="44" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/><text x="162" y="35">2 吞吐与成本</text>
<rect x="292" y="8" width="128" height="44" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/><text x="304" y="35">3 优化手段</text>
<rect x="434" y="8" width="128" height="44" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/><text x="446" y="35">4 容量规划</text>
<rect x="576" y="8" width="118" height="44" rx="8" fill="#fff7ea" stroke="#b57b22"/><text x="588" y="35">5 Goodput</text>
</g>
</svg>
<figcaption>

图 1：五个单元：MFU 与有效算力、吞吐与成本、优化手段、容量规划、Goodput 与故障修正。

</figcaption>
</figure>

## 在技术演进主线中的位置

训练效率的关注点从“能不能放下”转向“算力兑现率”。2021 年 Megatron-LM 在 3,072 张 A100 上训练 1T 模型，报告 502 PFLOP/s、每卡达到理论峰值 52%（[Megatron-LM](source:megatron-scale)，SC 2021，同行评议）。2024 年，Llama 3 公开 405B、15.6T token、BF16 MFU 38%–43% 与超过 90% 有效训练时间（[Llama 3](source:llama3-2024)，2024，技术报告）；MegaScale 把万卡 MFU 推到 55.2%（[MegaScale](source:megascale)，NSDI 2025，同行评议）；DeepSeek-V3 以 671B/37B MoE、FP8 与 2.788M H800 GPU 小时给出 557.6 万美元成本口径（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）。2025 年，MLPerf Training 用时间到目标质量做基准（[MLPerf Training](source:mlperf-training)，2025，行业标准），ByteRobust 把三个月 9,600 卡任务的 ETTR 做到 97%（[ByteRobust](source:byte-robust-2025)，2025，预印本）。主线由此走向“MFU/HFU + 时间到收敛 + goodput + 每 token 成本”的联合报告，详见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [并行策略](topic:sys.train.parallel)（并行维如何改变步时间、显存与通信）与 [性能剖析、基准与能耗](topic:sys.hw.measure)（剖析与基准）。关联分工：故障分类、检查点与弹性恢复的机制在 [集群调度、容错与检查点](topic:sys.train.cluster)，本模块只做 goodput/MTBF 定量；$D^*$ 的模型/数据规律在 [预训练缩放律](topic:core.pretrain.scaling)；数据质量与加载在 [数据预处理与加载系统](topic:sys.train.data)；内核实现在 [GPU 编程与算子](topic:sys.hw.kernels)，本模块只看端到端收益。

岗位路径上，本模块是 [AI Infra 工程师](path:ai-infra) 与 [大模型预训练工程师](path:pretraining) 的核心效率知识，也影响 [大模型数据工程师](path:data) 的管线吞吐与 [强化学习工程师](path:rl) 的训练成本核算。负责系统性能者按 1→3→4→5 读；负责配方与预算者按 1→2→4→5 读。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读，每单元复算一次手算示例：MFU 与 tokens/s/GPU、配置 A/B/C、Amdahl 优化、405B 的 60 天计划与检查点间隔。

**路线 B（从问题切入）**：口径混乱读 [MFU 与有效算力](unit:sys.train.efficiency.mfu)；“快但贵”读 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)；“内核优化没收益”读 [常见效率优化手段](unit:sys.train.efficiency.optimizations)；“工期排不下”读 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)；“MFU 高却总延期”读 [Goodput 单元](unit:sys.train.efficiency.goodput)。

可观察成果：① 写出 MFU/HFU、tokens/s/GPU、时间到收敛、goodput 与最优检查点间隔并说明口径；② 把步时间剖析表变成优化优先级与加速比上界；③ 由 FLOPs 反推 GPU 数、显存与网络需求，设计带 P50/P95 的容量计划。

## 研究前沿与开放问题

前沿集中在“指标统一化”与“大规模工程证据”。Llama 3 把 MFU、并行配置与 >90% 有效训练时间放进同一份报告（[Llama 3](source:llama3-2024)，2024，技术报告/预印本）；MegaScale 用 12,288 卡与生产任务说明 MFU 必须与故障恢复一起报告（[MegaScale](source:megascale)，NSDI 2025，同行评议）；DeepSeek-V3 用 MoE、FP8 与 2.788M H800 GPU 小时给出成本与稳定性新口径（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告/预印本）；MLPerf Training 用时间到目标质量约束“只报吞吐”（[MLPerf Training](source:mlperf-training)，2025，行业标准）；ByteRobust 把 ETTR 作为可靠性目标（[ByteRobust](source:byte-robust-2025)，2025，预印本）。开放问题：① 如何把 MFU 与 goodput 损失自动归因到内核、通信、气泡、重计算、数据、故障与排队，并自动搜索并行组合？② MoE 与长上下文下 FLOPs、显存、网络与 goodput 如何联合规划？③ 能否形成 MFU/HFU、ETTR、每有效 token 成本与故障率的统一报告标准？

## 单元阅读顺序与检查方式

1. [MFU 与有效算力](unit:sys.train.efficiency.mfu)——确认 $6ND$、峰值精度、MoE 激活参数与重计算；手算 70B 与 405B。
2. [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)——区分 tokens/s 与 $D^*/R$；复算配置 A/B/C。
3. [常见效率优化手段](unit:sys.train.efficiency.optimizations)——写出步时间预算并按 Amdahl 排序；解释 FlashAttention、FP8、重计算、并行/微批与重叠的收益边界。
4. [容量规划与扩展效率](unit:sys.train.efficiency.roofline)——完成 405B 60 天计划、70B 显存与网络账；解释扩展效率。
5. [Goodput、时间到训练与故障/排队修正](unit:sys.train.efficiency.goodput)——复算 MTBF 与有效时间；求最优检查点间隔；写出联合报告清单。

检查方式是回答三个问题：给定 MFU 报告，能否在五分钟内确认分子分母是否可比？给定步时间剖析，能否说出三项最值得做的优化及收益上界？给定 60 天承诺，能否算出 90% 有效时间与故障尾部下的 P95 工期与成本？回答不了时，回到对应单元复算。
