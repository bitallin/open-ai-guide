---
uid: sys.train.efficiency.optimizations
kind: unit
title: "常见效率优化手段"
description: "用步时间预算与 Amdahl 分析组织融合、FlashAttention、FP8、重计算取舍、并行与微批、通信重叠、异步检查点与数据管线，强调先剖析再优化并验证端到端收益。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

假设一次万卡训练的步时间是 6.34 s、MFU 55%（数字取自 MegaScale 12,288 卡的第 2 单元示例），老板问“能不能快 20%”。最容易犯的错是立刻把注意力内核换掉：如果注意力只占步时间 20%，即使把它加速 2 倍，整体也只快 11%；而真正吃掉时间的是通信暴露、流水线气泡、检查点停顿或降频。反过来，把微批调大确实可能减少气泡，却可能让激活显存爆掉，或者让 GEMM 形状变差、数据供给跟不上。局部优化之间还会互相抵消：重计算省了显存，却增加了算力；张量并行缩短了单层计算，却让每层多出 AllReduce；FP8 提升了矩阵乘吞吐，却可能引入数值不稳定与额外的缩放开销。

本单元要回答：**面对一个“慢”的训练步，按什么顺序定位、选择与验证优化，才能让端到端步时间而非某个内核变快？** 我们不逐一复述每个内核的实现细节，而是把它们放进统一的步时间预算与 Amdahl 框架，说明收益上界、代价与失效条件。

学完本单元，你应能：

1. 写出训练步时间分解与 Amdahl 加速比公式，并据此判断优化的优先级。
2. 解释 FlashAttention、算子融合、FP8、重计算、并行/微批与通信重叠各自减少的是哪一项，成本转移到哪里。
3. 对给定的步时间剖析结果手算：优化某一部分后的端到端加速比与 MFU 变化。
4. 设计“剖析—假设—小步改动—端到端复测”的验证流程，识别只看内核时间或只报 MFU 的误判。
5. 说明每项优化的失效条件，例如版式/形状、显存、数值稳定性、通信带宽、功耗/频率状态。

## 先修与直觉

先修包括：[MFU 与有效算力](unit:sys.train.efficiency.mfu)（步时间与 MFU 的关系）、[GPU 编程与算子](topic:sys.hw.kernels)（FlashAttention、融合、访存层次）、[显存管理与重计算](topic:sys.train.memory)（激活检查点的机制）、[集合通信与重叠](topic:sys.train.communication)（AllReduce/AllGather/All-to-All 与分桶重叠）以及 [并行策略](topic:sys.train.parallel)（TP/PP/DP/CP/EP）。剖析工具本身的用法在 [性能剖析、基准与能耗](topic:sys.hw.measure)，本单元只关心“剖析结果如何指导端到端优化”。

直觉上，步时间是一张预算表：内核计算、通信、流水线气泡、优化器、数据等待、检查点、重计算各占一行；优化就是划掉其中一行的一部分，但常常会把负担挪到另一行（例如重计算省显存但加计算，通信重叠省暴露时间但占用 SM 与带宽）。Amdahl 定律是这张预算表的“减速带”：一项优化无论多漂亮，端到端收益都不会超过它所占的时间比例。适用边界是：这只在“其它项不变、问题规模与收敛不变”时成立；如果优化改变了模型质量、batch 或数据，必须重新评估时间到收敛，而不是只看步时间。

## 严格定义、符号与假设

设健康窗口中一个优化器步的墙钟时间为

$$
t_{\text{step}} = t_{\text{fwd}} + t_{\text{bwd}} + t_{\text{opt}} + t_{\text{comm}} + t_{\text{bubble}} + t_{\text{data}} + t_{\text{ckpt}} + t_{\text{other}} ,
$$

其中 $t_{\text{fwd}}$、$t_{\text{bwd}}$ 包含内核执行与前反向激活重计算；$t_{\text{comm}}$ 是未被计算隐藏的通信暴露时间；$t_{\text{bubble}}$ 是流水线或同步等待；$t_{\text{data}}$ 是输入管线供给不足；$t_{\text{ckpt}}$ 是检查点写入阻断训练的时间；$t_{\text{opt}}$ 是优化器与梯度裁剪等；$t_{\text{other}}$ 包含日志、通信组初始化与启动等。若某项与计算重叠，应只计其“暴露”部分。

**Amdahl 加速比**：设待优化项占原步时间的比例为 $f$（$0\le f\le1$），该项自身被加速 $s$ 倍，其余 $(1-f)$ 不变，则端到端加速比为

$$
S(f,s) = \frac{1}{(1-f) + f/s} ,
$$

当 $s\to\infty$ 时上界为 $1/(1-f)$。若同时优化多项，分别计算并检查是否共享同一时间片段（例如通信暴露与气泡可能重叠，不能重复计入）。

**重叠下界**：如果通信可以在计算期间完全隐藏，则 $t_{\text{step}}\ge\max(t_{\text{compute}},t_{\text{comm}})$；若只能部分重叠，记重叠比例为 $\rho\in[0,1]$，则 $t_{\text{step}}\approx t_{\text{compute}} + (1-\rho)\,t_{\text{comm}}$。$\rho$ 受可用 SM、互连带宽与依赖关系限制，并不是软件开关的免费参数。

**重计算的 MFU/HFU 关系**：设模型 FLOPs 为 $C_{\text{model}}$，重计算额外执行 $C_{\text{re}}$，硬件总 FLOPs 为 $C_{\text{hw}}=C_{\text{model}}+C_{\text{re}}$。在固定硬件与步时间下，

$$
\mathrm{HFU} = \frac{C_{\text{model}}+C_{\text{re}}}{t_{\text{step}}N_{\text{gpu}}P_{\text{peak}}}
= \mathrm{MFU}\cdot\frac{C_{\text{hw}}}{C_{\text{model}}} .
$$

若逐层重算额外执行一次前向，而前向占模型 FLOPs 的 $1/3$，则 $C_{\text{hw}}/C_{\text{model}}=4/3$，$\mathrm{HFU}=1.33\,\mathrm{MFU}$；若优化删掉重计算且显存足够，在其它条件不变时 MFU 上升到原来的 $C_{\text{hw}}/C_{\text{model}}$ 倍。

**假设**：本单元默认模型结构、精度、全局 batch、数据与目标损失不变；比较的是同一健康窗口内的步时间与吞吐。如果优化改变了这些量，要回到 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput) 的 $D^*/R$ 口径，确认样本效率没有变差。

## 机制、优化清单与收益边界

### 内核融合与 FlashAttention

逐元素算子如果各自读一次、写一次 HBM，多个算子串起来就会产生多次全局访存。融合把逐元素链（如 RMSNorm、残差、SwiGLU、RoPE 的相邻运算）合并进一个内核，减少内核启动与 HBM 读写。它的收益取决于原先是“访存受限”还是“计算受限”：对一小段逐元素操作，融合可能接近免费；对大规模 GEMM，融合的收益很小。融合还可能改变浮点累加顺序，带来数值差异，需要回归测试。

注意力的问题是显式的 $s\times s$ 中间矩阵。标准实现要把分数矩阵写入 HBM 再读出做 softmax 与加权求和；以 $s=8{,}192$、128 个查询头、FP16（2 字节）为例，单层单个样本的分数矩阵就有

$$
8{,}192^2\times128\times2\ \text{字节}\approx17.2\ \text{GB},
$$

存不下也搬不起。FlashAttention 使用分块、在线 softmax 与反向重计算，把注意力保持在 SRAM 内计算，避免了大部分 HBM 读写（[FlashAttention](source:flash-2022)，NeurIPS 2022，同行评议）。它不减少数学上的注意力 FLOPs，但把“访存受限”的注意力变成可运行的逐块矩阵乘，是长上下文训练能做起来的前提。FlashAttention-2 进一步改进并行度与工作划分、减少非矩阵乘 FLOPs，原文报告在 A100 上达到理论峰值的 50%–73%，相对第一代约 2 倍加速（[FlashAttention-2](source:flashattention-2)，2023，预印本）；FlashAttention-3 针对 Hopper 的异步性与 TMA 做 warp specialization、块间 matmul/softmax 交错与 FP8 量化，在 H100 上报告 FP16 最高 740 TFLOP/s（约 75% 利用率）、FP8 接近 1.2 PFLOP/s，相对 FA-2 有 1.5–2.0 倍加速（[FlashAttention-3](source:flashattention-3)，2024，预印本）。这些数字依赖 GPU、形状、头维与基线实现，不能直接当作“换 FA 就快 2 倍”。

### 低精度（FP8）与数值稳定性

H100 的 FP8 稠密峰值约为 BF16 的两倍，因此 FP8 矩阵乘在理想情况下能把矩阵乘部分的时间减半。设矩阵乘占总步时间比例为 $p_m$，非矩阵乘（softmax、归一化、优化器、通信）不加速，则端到端加速比的上界是

$$
S_{\text{FP8}} \le \frac{1}{(1-p_m) + p_m/2} .
$$

若 $p_m=0.7$，上界约为 1.54 倍；再加上缩放/反缩放、精确累加与精度切换的开销，实际收益通常更小。DeepSeek-V3 展示了 FP8 在细粒度 MoE 上的大规模可行性，使用细粒度量化、per-block scaling 与高精度累加，并配合 FP8 专家 GEMM 与通信；但其训练配方与稳定性结果依赖具体架构与工程实现（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）。把 BF16 的 MFU 数字直接与 FP8 的 MFU 比较，或用 FP8 峰值去要求 100% 利用率，都是口径错误；同时，低精度训练需要监控 loss、梯度与激活异常值，保留回退到 BF16 的路径。FP8 与 FP4 的格式、缩放与稳定性机制属于 [硬件精度与数值格式](topic:sys.hw.precision) 与 [显存管理与重计算](topic:sys.train.memory) 中的混合精度部分。

### 重计算取舍与并行/微批配置

激活重计算以算力换显存。逐层检查点保存每层输入，反向时重算该层前向，额外执行约一次前向（模型 FLOPs 的 $1/3$），于是 MFU 下降约 25%（相对原值乘以 $3/4$），HFU 不变；如果显存足够、去掉重计算，步时间可下降约 25%（速度提升约 1.33 倍），MFU 恢复到原 HFU。选择性重计算只重算注意力核心等昂贵部分，Korthikanti 等人报告其硬件/模型 FLOPs 比例约 $1+s/(6h)$，在 1T 模型上把 MFU 与 HFU 的差距压到 0.7 个百分点，同时大幅降低激活显存（[选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议）。具体哪些张量需要保存、哪些重算，属于 [显存管理与重计算](topic:sys.train.memory) 的 `activation` 单元；本单元只把它作为步时间预算的一项。

并行配置决定气泡与通信占比。GPipe 同步调度下，设流水线级数为 $p$、每级微批数为 $m$，气泡比例为

$$
f_{\text{bubble}} = \frac{p-1}{m+p-1},
\qquad
\text{流水线利用率} = \frac{m}{m+p-1} .
$$

$p=8$、$m=16$ 时气泡约 30.4%，$m=32$ 时降到约 17.9%；但 $m$ 增大意味着在飞的激活更多、单微批更小或全局 batch 更大，前者吃显存，后者可能改变 $D^*$。Megatron-LM 提出 interleaved 1F1B 调度，在相同显存下把吞吐提升 10% 以上（[Megatron-LM](source:megatron-scale)，SC 2021，同行评议）；更细的调度（Zero Bubble、DualPipe 等）与 1F1B 的机制在 [流水线并行（PP）](unit:sys.train.parallel.pp) 与 [集合通信与重叠](topic:sys.train.communication)。张量并行度要放在 NVLink 域内，且 TP 度增大后每层 AllReduce 的次数与字节数增加；Llama 3 405B 选择 TP=8、CP=1 或 16、PP=16、DP=64/128 的组合，在不同序列长度下改变并行维（[Llama 3](source:llama3-2024)，2024，技术报告）。DeepSeek-V3 则把 TP 省掉，主要依靠 DP/PP/EP 与 DualPipe 做通信重叠，说明“最优并行组合”依赖模型（稠密 vs MoE）与硬件拓扑。

### 通信重叠、异步检查点与多流执行

通信重叠把梯度 AllReduce、TP 的 AllReduce/AllGather、FSDP 的 AllGather/ReduceScatter 或 MoE 的 all-to-all 与计算放在不同流或分桶中并发。收益上界是把 $t_{\text{comm}}$ 的暴露部分降到 0；但代价是 SM 占用、HBM 带宽与互连带宽竞争，重叠可能让计算内核本身变慢。因此要测“端到端是否更快”，而不是看通信时间线被填满了。MegaScale 把通信/计算重叠、算子优化、数据管线与网络调优组合起来，在 12,288 卡上取得 55.2% MFU（[MegaScale](source:megascale)，NSDI 2025，同行评议）。DeepSeek-V3 的 DualPipe 用双向流水把前反向计算与跨节点通信重叠，是在 MoE 与 EP 场景下的代表做法（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）。

检查点写入如果同步执行，会让所有 GPU 停下来等存储；异步检查点把 GPU 到 CPU/本地 NVMe 的拷贝或远端写入放到后台，先把“能快速恢复的状态”落盘。PyTorch Distributed Checkpoint（DCP）提供分片状态字典的并行保存/加载与加载时重分片，并支持异步保存接口（[DCP 文档](source:pytorch-dcp-docs)，2025，官方文档；异步接口的版本与 stager 细节以文档为准）。异步并不等于零成本：仍要占用 HBM 带宽、PCIe/NVMe 写带宽、存储空间与网络，写入未提交前发生故障仍会丢工作；检查点频率与开销的权衡见 [Goodput 单元](unit:sys.train.efficiency.goodput)。多流执行还常用于把 H2D 拷贝、数据预取、优化器更新与重计算并行化；但流间同步与会话依赖容易引入隐藏等待，需要用时间线核实。

### 数据管线、批大小与剖析优先

数据供给不足会让 GPU 周期性空转：多 worker、预取、pin memory、packing 与分片读取都能降低数据等待；packing 减少 padding 浪费，但会引入 attention mask 开销——机制在 [数据预处理与加载系统](topic:sys.train.data)。批大小与微批影响 GEMM 形状、气泡与步数：在显存允许时增加每卡微批/全局 batch 通常提高内核效率，但会改变 $D^*$，必须与 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput) 联合评估。

最重要的原则是**先剖析再优化**。Nsight Systems 看时间线（内核间隙、NCCL 通信、H2D/D2H），Nsight Compute 看内核级指标（SM 利用率、访存吞吐、warp stall），PyTorch Profiler 做框架层归因，NCCL flight recorder 诊断挂起（工具用法见 [性能剖析、基准与能耗](topic:sys.hw.measure)）。Chopper 把内核 trace 与硬件计数器对齐到内核、算子、层、阶段、迭代与多卡多个粒度，在 8 卡 AMD MI300X 上训练 Llama 3 8B（FSDP）时发现：在其平台上最主要的低效来源是 DVFS 频率开销，影响排在 MFMA 利用率损失、通信计算重叠与内核启动开销之前（[Chopper](source:chopper-2025)，2025，预印本；仅限其平台与配置）。这提示“所有低效都来自内核”的假设常常是错的：功耗、频率、内存确定性、互连与调度都可能主导。

下面的伪代码给出端到端优化的最小闭环：先用时间线把步时间分账，再按暴露时间排序做实验，最后用同口径复测。

```text
OPTIMIZE_STEP(run_config, target_gain):
  INPUT: 训练配置（模型、精度、并行、微批、数据管线、检查点策略）
  OUTPUT: 已验证的优化及端到端收益
  t0 = measure_step_time(run_config)          // 健康窗口中位数 + P95
  split = timeline_breakdown(run_config)      // 内核 / 通信 / 气泡 / 数据 / 检查点 / 优化器
  for (component, fraction) in sort_desc(split):
      if fraction < 0.05: continue            // 优先级低，Amdahl 上界小
      candidate = change_one_component(component)
      measure(candidate, same_seed, same_batch)  // 检查 D* 与质量未变差
      S = 1 / ((1 - fraction) + fraction / local_speedup(candidate))
      if observed_speedup(candidate) >= 0.8 × S:
          keep(candidate); t0 = measure_step_time(candidate)
  return t0, split
```

复杂度：每次实验需要若干步的 profiling 与端到端计时；成本远低于盲目改配置，但必须控制测量噪声（预热、固定频率、多次中位数、排除通信初始化与首次编译）。

## 手算示例

### Amdahl 与各项优化的上界

1. 通信暴露占步时间 25%，通过分桶重叠把通信暴露减半（$s=2$）：$S=1/(0.75+0.125)\approx1.143$，端到端约快 14.3%。如果只能重叠 25%（$s=1.33$），$S=1/(0.75+0.188)=1.067$，只快约 6.7%。
2. 注意力占步时间 30%，换用某一实现使注意力本身快 1.5 倍：$S=1/(0.70+0.20)\approx1.111$，只快约 11.1%。如果注意力只占 10%，同样 1.5 倍只能带来约 4.8% 的提升——这就是为什么在优化前必须先知道时间占比。
3. FP8 使矩阵乘部分快 2 倍，矩阵乘占 70%：$S\le1/(0.30+0.35)\approx1.538$，端到端最多约 1.54 倍；若缩放与非矩阵乘开销使有效矩阵乘加速只有 1.5 倍，则 $S\approx1/(0.30+0.467)=1.30$，只剩 30%。
4. 逐层重计算使硬件 FLOPs 增加 1/3、步时间增加 1/3。若原报告 MFU 43%，则 HFU 约为 $43\%\times1.33\approx57.3\%$；若显存足够、去掉重计算，步时间下降 25%（加速比 1.33），MFU 恢复到约 57.3%。这个数字看起来“性能大涨”，实际只是把浪费的硬件算力省掉。
5. 流水线 $p=8$：$m=16$ 时气泡 $7/23\approx30.4\%$，利用率 69.6%；$m=32$ 时气泡 $7/39\approx17.9\%$，利用率 82.1%。若其它项不变，仅这一步就能把吞吐提高约 $82.1/69.6-1\approx18\%$；但要检查 $m$ 增大后的激活显存与全局 batch 对 $D^*$ 的影响。

### 一个 6.34 s 步时间的预算示例

设某次 12,288 卡训练的步时间为 6.34 s（见 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput) 的 MegaScale 例子），剖析得到：前向/反向内核（含重计算）4.6 s、通信暴露 0.8 s、流水线气泡 0.4 s、优化器 0.34 s、数据等待 0.1 s、检查点 0.1 s，合计 6.34 s。若通过分桶与异步重叠把通信暴露减半，新步时间为 $6.34-0.4=5.94$ s，吞吐提高约 6.7%；若同时把数据等待从 0.1 s 降到 0，步时间 5.84 s，累计提高约 8.6%。这些改善都是真实的端到端收益，但远小于“把通信 kernels 加速 2 倍”的宣传——因为后者只作用在 0.8 s 上。若想再提高，必须看 4.6 s 的内核里有多少是低效 GEMM、多少是重计算、多少是注意力访存；这时 Nsight Compute 与 FlashAttention 等内核优化才进入主战场。

## 变体、比较与权衡

| 优化 | 主要作用于 | 典型收益来源 | 代价与风险 | 何时失效 |
| --- | --- | --- | --- | --- |
| 算子融合 | 访存受限的逐元素链 | 减少 HBM 读写与内核启动 | 数值累加顺序变化、寄存器/共享内存压力 | 算子本身已被 GEMM 主导、形状太碎 |
| FlashAttention | 注意力访存与并行度 | 避免 $s\times s$ 矩阵物化、减少非矩阵乘开销 | 实现/形状依赖；不减少理论 FLOPs | 极短序列、非标准掩码、头维不适配 |
| FP8 矩阵乘 | 线性层 GEMM | 峰值算力翻倍、显存与通信字节下降 | 缩放/累加开销、loss spike、回退路径 | 非矩阵乘占比高、收敛变差、硬件无 FP8 |
| 选择性重计算 | 激活显存 | 省显存的同时只增加少量计算 | 实现复杂、需选对重算区域 | 序列/层形状特殊导致收益消失 |
| 并行/微批调整 | 气泡与通信占比 | 减少暴露气泡、保持 GEMM 饱满 | 显存、通信拥塞、调参成本 | 微批太小、TP 跨节点、$m$ 过大 OOM |
| 通信重叠/多流 | 通信暴露与拷贝 | 把通信/拷贝藏进计算 | SM/带宽竞争、内核变慢、复杂度 | 通信量超过计算容量、依赖无法拆开 |
| 异步检查点 | 检查点停顿 | 隐藏写入延迟、提高检查点频率 | 存储/网络开销、未提交丢失 | 写入带宽不足、恢复语义不完整 |
| 数据管线预取/打包 | 数据等待与 padding | 提高有效 token 供给 | 内存、worker 竞争、mask 开销 | 存储/网络成为瓶颈、打包质量差 |

| 症状 | 首先怀疑 | 建议的验证 |
| --- | --- | --- |
| 内核间隙大、NCCL 时间长 | 通信暴露、同步、慢卡 | Nsight Systems 时间线、NCCL flight recorder、逐卡步时间分布 |
| GEMM 吞吐低、warp stall 多 | 形状/微批太小、访存受限、频率 | Nsight Compute、形状扫描、功耗/频率记录 |
| 步时间抖动、周期性变慢 | 数据等待、检查点、GC、后台任务 | 步时间 P50/P95、数据预取时间线、检查点日志 |
| 显存接近上限、OOM | 激活/微批/碎片/通信缓冲 | 分配器快照、重计算与微批实验、显存账本 |
| 吞吐上不去且 GPU 很忙 | 重计算、低精度缩放、通信竞争 | 区分 MFU/HFU、逐项消融、固定频率复测 |

## 常见误区、反例与成立边界

1. **在占比很小的项上做“大优化”**。注意力只占 10%，把它加速 2 倍只带来约 5.3% 的整体提升；先把 6.34 s 的预算表算清楚，比换内核更重要。
2. **把 FP8 峰值翻倍等同于端到端翻倍**。非矩阵乘算子、优化器、通信与数据加载不随精度翻倍；上面的计算显示即使矩阵乘占 70%，上界也只有约 1.54 倍，实际还受缩放与数值稳定性拖累。
3. **用 MFU 判断重计算优化**。启用逐层重算时 MFU 会下降、HFU 不变；如果只看 MFU 就以为“实现变差”，或者把 HFU 当 MFU 报告，都会得出错误结论。必须同时看 MFU、HFU 与显存占用。
4. **认为通信重叠是免费的**。重叠需要 SM 资源与带宽，可能让计算内核变慢；如果通信量已经接近互连容量，重叠只能改变暴露形态而不能消除拥塞。要比较端到端步时间，而不是“通信时间线被填满”。
5. **盲目增大微批或全局 batch**。气泡公式只反映流水线利用率；微批太大会 OOM、太小会使 GEMM 形状效率下降；全局 batch 过大会改变 $D^*$，让“更快”的训练需要更多 token。
6. **只用内核 profile 找瓶颈**。数据等待、检查点停顿、通信初始化、日志与降频在内核时间线里可能表现为“空隙”，但根因在别处。Chopper 的多级剖析显示，在其 AMD MI300X 平台上频率（DVFS）开销是最大单一因素，超过 MFMA 利用率损失与通信重叠；只看内核实现会漏掉这类问题。
7. **把异步检查点当零成本**。异步只是把阻塞从步中移走，仍需存储/网络带宽与状态提交；若写入未完成时发生故障，恢复点可能仍是上一次已提交检查点，丢的工作量由提交语义决定，而不是由“异步”二字决定。
8. **忽略优化的数值与可复现性代价**。融合、低精度与重计算会改变浮点累加顺序，可能放大 loss spike 或让结果不可复现；大模型训练的可复现性、loss 稳定性与回退策略属于 [预训练优化](topic:core.pretrain.optim) 与 [显存管理与重计算](topic:sys.train.memory)。

## 研究前沿与开放问题

- **注意力内核的硬件针对性**：FlashAttention-2 通过改进并行度与工作划分减少非矩阵乘 FLOPs（[FlashAttention-2](source:flashattention-2)，2023，预印本）；FlashAttention-3 面向 Hopper 的异步 TMA/WGMMA 做 warp specialization、块间交错与 FP8，报告 H100 上 FP16 最高 740 TFLOP/s（约 75% 利用率）、FP8 接近 1.2 PFLOP/s，并声称 1.5–2.0 倍于 FA-2（[FlashAttention-3](source:flashattention-3)，2024，预印本）。争议与边界在于：这些数字高度依赖头维、序列长度、因果掩码、GPU 型号与基线；FP8 注意力的数值误差需要用下游质量验证。
- **低精度与 MoE 的系统协同**：DeepSeek-V3 在 671B 总参/37B 激活的 MoE 上组合 FP8、细粒度专家、无辅助损失负载均衡与 DualPipe，报告 2.788M H800 GPU 小时的完整训练成本且无不可恢复 loss spike（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告/预印本）。开放问题是：这种配方在多少模型规模、多少专家数与多少硬件代际上可复现？FP8 与 EP 通信的稳定性边界在哪里？
- **万卡级重叠与工程调优**：MegaScale 通过通信/计算重叠、算子优化、数据管线与网络调优在 12,288 卡上达到 55.2% MFU，并给出慢卡/故障诊断的生产经验（[MegaScale](source:megascale)，NSDI 2025，同行评议）。其局限是硬件代际（Ampere）与模型规模（175B 稠密），不能直接外推到 Hopper/Blackwell 或 MoE。
- **多级剖析与功耗/频率**：Chopper 把内核 trace 与硬件计数器对齐到内核、算子、层、阶段、迭代与多卡粒度，并报告 DVFS 频率开销在其 MI300X 8 卡 FSDP 训练中是最大低效来源（[Chopper](source:chopper-2025)，2025，预印本）。它提示未来的优化工具需要把功率、频率与内存确定性纳入端到端归因，而不仅是内核指标。
- **流水线调度**：Megatron-LM 的 interleaved 1F1B 在显存相当的情况下提升吞吐 10% 以上（[Megatron-LM](source:megatron-scale)，SC 2021，同行评议）；后续 Zero Bubble、DualPipe 等工作继续压缩气泡，但会改变激活显存与调度复杂度。

开放问题：① 如何在给定模型、拓扑与功耗约束下自动搜索并行组合、微批、checkpoint 与 FP8 配方，使端到端时间到收敛最小？② MoE 与 CP 的动态 all-to-all 如何与 GEMM 稳定重叠，而不让慢卡/负载不均放大？③ 低精度训练中，缩放粒度、累加精度与回退策略如何系统化验证，避免“只报吞吐不报质量”？④ 如何把功耗/频率状态纳入 profiling 与调度，使“持续峰值”而非“瞬时峰值”成为优化目标？⑤ 每项优化的端到端收益如何报告置信区间，避免单次 benchmark 的偶然性？

## 自测与面试追问

1. **计算题**：某步时间中通信暴露占 30%，把通信完全重叠后，端到端最多能快多少？如果只能隐藏其中一半呢？答：完全隐藏的极限加速比 $1/(1-0.30)=1.429$（约 42.9%）；隐藏一半为 $1/(0.70+0.15)=1.176$（约 17.6%）。
2. **推导题**：逐层重计算让每步多出一次前向，MFU 与 HFU 如何变化？如果显存足够并移除重计算，步时间与 MFU 怎么变？答：在步时间同比例增加 1/3 的假设下 MFU 变为原来的 3/4，HFU 不变；移除后步时间下降 25%、MFU 恢复到 HFU 值（加速 1.33 倍）。
3. **诊断题**：一个团队说“换了 FlashAttention-3 后内核快了 1.8 倍，但训练只快 3%”。请列出至少三个可能原因。提示：注意力占步时间比例很小；FA-3 的 FP16/FP8 形状或头维不匹配；瓶颈在通信/气泡/数据/检查点；基线与测量形状不同；GPU 型号/频率状态不同。
4. **设计题**：如何验证“把 FP8 引入训练”是划算的？请写出要比较的量。提示：在相同 token 与目标损失下比较 $D^*$、端到端 tokens/s/GPU、$/token$、显存与通信、loss spike/回滚率；用 MFU+HFU 与质量评测共同确认，而不是只比较单个 GEMM 的 TFLOPS。
5. **面试追问**：为什么 MegaScale 在 12,288 卡上 MFU 55.2% 而 3,072 卡上 59.1%？这是不是说明“优化变差了”？提示：固定全局 batch 的强扩展下，跨节点通信占比、同步与调度开销随规模上升；MFU 下降是扩展代价，不代表单卡实现退步。

## 参考资料与覆盖检查

- [FlashAttention-2](source:flashattention-2)（2023，预印本）：改进并行度与工作划分、减少非矩阵乘开销。
- [FlashAttention-3](source:flashattention-3)（2024，预印本）：Hopper 异步、TMA、warp specialization 与 FP8 注意力；H100 实测数字。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（2024，技术报告/预印本）：FP8、细粒度 MoE、DualPipe 与 2.788M H800 GPU 小时。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：通信/计算重叠、算子优化、数据管线与 12,288 卡 55.2% MFU。
- [Chopper](source:chopper-2025)（2025，预印本）：多级 GPU 剖析与 DVFS 频率开销。
- [选择性重计算](source:selective-activation-recompute)（MLSys 2023，同行评议）：重算比例与 MFU/HFU 关系。
- [Megatron-LM 大规模训练](source:megatron-scale)（SC 2021，同行评议）：interleaved 1F1B 与气泡公式。
- [PyTorch DCP 文档](source:pytorch-dcp-docs)（2025，官方文档）：分片检查点与异步保存接口。

### 覆盖检查与边界

本单元覆盖 `sys.train.efficiency.optimizations` 的四个要点：融合与 FlashAttention 降低访存内核时间、FP8 提升矩阵乘吞吐；选择合适的 TP/PP/DP 组合与微批数减少气泡与通信占比；重叠通信、异步检查点与多流执行隐藏非计算时间；先单步剖析（Nsight）定位瓶颈再优化。边界：FlashAttention 的 IO 证明与融合内核实现属于 [GPU 编程与算子](topic:sys.hw.kernels) 的 `flash` 与 `fusion` 单元，本单元只讲端到端收益与失效条件；重计算的显存机制属于 [显存管理与重计算](topic:sys.train.memory)；TP/PP/DP/CP/EP 的切分与通信原语属于 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；检查点恢复语义与 goodput 定量模型属于 [Goodput 单元](unit:sys.train.efficiency.goodput)；剖析工具操作属于 [性能剖析、基准与能耗](topic:sys.hw.measure)。本单元不重复推导 MTBF、显存公式或并行通信量下界。
