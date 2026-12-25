---
uid: sys.hw.measure.nsight
kind: unit
title: Nsight 与性能剖析工具
description: 从 CUDA events、PyTorch Profiler、Nsight Systems 时间线到 Nsight Compute 计数器与 replay，掌握内核归因、CPU launch 开销、CUDA Graph 与剖析偏差的诊断方法。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

“GPU 利用率只有 35%”可能指三种不同现象：内核之间有长空隙，GPU 在等 CPU 发射或等数据；时间被 NCCL 通信占据；或者内核在跑，但 occupancy、访存合并或 Tensor Core 吞吐很低。更反直觉的是，`nvidia-smi` 的 100% 只表示采样窗口内至少有一个内核在运行，**并不表示算力用满**——低 occupancy、严重 bank conflict 的内核也能让它显示 100%。

性能剖析要同时回答**时间花在哪里**与**为什么花在那里**：时间线级工具（Nsight Systems、PyTorch Profiler、CUDA events）回答前者，内核计数器（Nsight Compute）与硬件遥测回答后者。本单元建立从框架层到内核层的归因链条；基准口径见 [基准与可复现对比](unit:sys.hw.measure.benchmark)，MFU/FLOPs 见 [Roofline 与 MFU](unit:sys.hw.measure.roofline)，功耗与频率归因见 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)。

学完本单元，你应能：

1. 区分墙钟、设备、内核时间与空隙，理解 CUDA events 的语义、分辨率与使用条件。
2. 用 PyTorch Profiler 与 NVTX 对齐算子/内核/迭代，用 Nsight Systems 定位空隙、NCCL、H2D/D2H 与 CPU 阻塞。
3. 用 Nsight Compute 解读 SpeedOfLight、访存、warp stall、occupancy、Tensor Core 与 bank conflict 指标，并解释 replay 偏差。
4. 估算 CPU launch 开销对 decode 的影响，判断 CUDA Graph 的收益与约束，给出完整归因流程。

## 先修与直觉

需要 [SM 与线程执行模型](unit:sys.hw.gpu.sm) 的 warp/occupancy、[寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 的 bank 与合并访存、[Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 的管线口径，以及 [GPU 编程与算子](topic:sys.hw.kernels) 的内核与融合机制；CUDA 事件与图语义见 [CUDA C++ Programming Guide](source:cuda-guide)。

直觉上，时间线是**高速公路监控**：看每条车道（流）何时有车（内核）、哪里排队、哪里同步、哪段为空；计数器是**传感器**：测单车速度与转速，找它卡在哪个环节。两条边界：时间线只显示何时发生，不解释为何慢；计数器需要重放，可能改变缓存与时钟状态，测得的“原因”未必等于生产状态的“原因”。

## 定义、符号与测量边界

一个步的墙钟时间可写为

$$
T_{\text{step}}=\sum_{k=1}^{K} t_k + T_{\text{comm}} + T_{\text{copy}} + T_{\text{gap}} + T_{\text{other}},
$$

其中 $t_k$ 为第 $k$ 个内核的设备时间，$T_{\text{comm}}$ 为暴露的集合通信，$T_{\text{copy}}$ 为 H2D/D2H 与显存拷贝，$T_{\text{gap}}$ 为内核间空隙（CPU 发射、同步、依赖），$T_{\text{other}}$ 为 memset 等。**内核忙碌比**为

$$
U_{\text{kernel}}=\frac{\sum_k t_k}{T_{\text{step}}},
$$

它只是时间占比，不等于算力利用率。

**CUDA events。** `cudaEventRecord` 按流顺序插入事件，`cudaEventElapsedTime` 返回同一设备上两事件实际执行时刻之差，包含中间的全部工作与空隙，不是 CPU 调用时间。文档给出的分辨率约 0.5 µs；测量 3 µs 内核时量化误差约 17%，需要用重复执行或图化摊薄。

**Nsight Systems。** 基于 CUPTI 等接口采集 CUDA API、内核、memcpy、NCCL、OS 运行时与 NVTX，展示主机/设备时间轴，适合定位空隙、CPU 阻塞、通信与拷贝、重叠和多 rank 差异。它采集事件而非采样，开启域过多会扰动时间线。

**Nsight Compute。** 面向单内核采集计数器：SpeedOfLight（计算/访存吞吐相对峰值）、MemoryWorkloadAnalysis（DRAM/L1/L2、共享内存冲突）、SchedulerStats 与 WarpStateStats（可发射 warp、stall 原因）、Occupancy、SourceCounters，以及 Hopper/Blackwell 的 TMA/TMEM/tensor pipe 指标。指标名随代际与版本变化。

**Replay 与偏差。** 多数计数器需重放内核多次（kernel/application/range replay）并保存/恢复内存；`--cache-control` 可刷新缓存，`--clock-control base` 可锁频。二者让结果可复现，却偏离 boost 时钟与热缓存的生产状态；重放使耗时放大，常见为 10×–100× 量级，长内核与多内核迭代要限制范围。

| 工具 | 观测层次 | 开销 | 擅长回答 | 局限 |
| --- | --- | --- | --- | --- |
| CUDA events | 流内设备事件 | 很低 | 事件间设备耗时、迭代计时 | 含空隙与排队；约 0.5 µs 分辨率；跨流不可比 |
| PyTorch Profiler | 框架算子到内核 | 中 | 哪个算子/内核占时间、CPU/GPU 对应、内存分配 | 跟踪开销；动态图/重编译扰动 |
| Nsight Systems | 系统级时间线 | 中（可控） | 空隙、CPU 阻塞、NCCL、H2D/D2H、多卡 | 不解释内核内部 |
| Nsight Compute | 单内核计数器 | 高（重放） | 算力/带宽/stall/bank conflict/Tensor 利用率 | replay、锁频、刷缓存改变状态；不覆盖多卡 |
| 硬件遥测（NVML/DCGM） | 设备级采样 | 很低 | 功耗、温度、时钟、显存、降频 | 采样粒度与板卡边界；不能归因内核内部 |

## 推导与机制：时间线、计数器与内核归因

### CPU 发射、空隙与 CUDA Graph

设一步含 $K$ 个内核，GPU 每内核 $t_g$，CPU 每内核端到端分发 $l_c$。异步提交下 CPU 总时间 $L=Kl_c$、GPU 总工作 $W=Kt_g$，仅考虑二者时

$$
T_{\text{step}}\approx\max(W,L)=\max(Kt_g,\,Kl_c),
$$

CPU 受限的粗略判据是 $l_c>t_g$。小 batch decode 的内核常只有几微秒，而 Python/PyTorch 每算子分发可达数十微秒，于是 GPU 周期性空转，时间线呈现规律空隙；同步、`.item()` 与 host 拷贝还会进一步拉长。CUDA Graph 把内核、拷贝与依赖捕获为图，一次 launch 提交，主要降低 CPU 发射与空隙，不减少内核计算。捕获期不能有主机同步；内存来自 graph pool；控制流与动态形状要求固定或分桶，否则需要重捕获或回退。`torch.compile(mode="reduce-overhead")` 与推理引擎常用图来降低 decode 开销。

### 时间线归因：Nsight Systems 与 PyTorch Profiler

典型顺序：① 用 NVTX/`record_function` 标记迭代，确认测稳态而非首轮编译；② 看内核行空隙，结合 CPU 行与 CUDA API 判断是 Python 分发、同步、锁、数据加载还是驱动提交；③ 看 NCCL 与 memcpy 行，区分“通信在跑”与“通信被暴露”；多卡看所有 rank，落后 rank 的空隙常是等待集合通信；④ 看重叠，重叠仍可能争抢 SM/带宽/L2；⑤ 选占时最大或最异常的内核交给 Nsight Compute。

PyTorch Profiler 位于框架层，通过 `torch.profiler.profile` 的 CPU/CUDA activities、`record_function` 与 trace 导出，快速回答“哪个 `aten` 算子/内核调用占多少、CPU 与 GPU 如何对应、内存何时分配”；`schedule` 控制预热与采样窗口。一个算子可能对应多个内核或通信，需要与 Nsight Systems 交叉验证。

### 计数器归因：Nsight Compute

按“屋顶—访存—调度—指令”四层看：① SpeedOfLight 判断内核更靠算力还是带宽侧（内核级 Roofline 模型见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)，不要与端到端 MFU 混用）；② MemoryWorkloadAnalysis 看请求、扇区利用率、L1/L2 命中与 DRAM 吞吐；③ WarpStateStats 看 stall：`long_scoreboard`（等全局/本地内存）、`short_scoreboard`（等共享内存/特殊指令）、`barrier`（同步）、`mio_throttle`（共享内存/特殊函数队列）、`math_pipe_throttle`（管线饱和，通常有益）、`not_selected`、`wait`、`dispatch_stall` 等；④ Occupancy 与 SourceCounters 定位寄存器/共享内存限制与逐指令停顿。

共享内存通常为 32 个 bank × 4 字节。设第 $i$ 个线程访问字地址 $i\cdot s$，则

$$
\operatorname{bank}(i)=(i\cdot s)\bmod 32.
$$

$s=1$ 时 32 个线程覆盖 32 个 bank，无冲突；$s=32$ 时所有线程访问同一 bank 的不同地址，退化为 32 次串行事务；$s=33$ 时 $\operatorname{bank}(i)=i\bmod32$，无冲突——这就是把行宽从 32 填充到 33 的原因。一般地，冲突度为同一 bank 上不同地址请求的最大数。

```text
输入: 迭代边界与阶段标记（NVTX）、目标权重/内核过滤条件、是否剖首轮
输出: 步时间分解与瓶颈假设
1  标记迭代与阶段；预热至少 1 次，区分首轮编译与稳态
2  用 CUDA events 记录迭代首尾设备时间，并与墙钟比较
3  在 Nsight Systems 中查看内核行、CPU 行、CUDA API、memcpy 与 NCCL
4  若存在空隙：判断 CPU 分发/同步/数据依赖/通信等待
5  选出占时最大或最异常的内核；只对该内核启用 Nsight Compute
6  读取 SpeedOfLight -> MemoryWorkloadAnalysis -> WarpStateStats -> Occupancy
7  若 stall 指向访存：检查合并、bank conflict、L1/L2 与在途请求
8  若 stall 指向管线/调度：检查 occupancy、指令混合与 Tensor/TMA 利用率
9  记录 replay 模式、时钟控制、缓存设置与工具版本
10 改动一个变量，回到步骤 2 用低扰动 events 复核
```

重放偏差必须报告：若 `--clock-control base` 锁基频而生产在 boost 时钟，内核时间会偏长；若 `--cache-control all` 清空 L2，原本复用 L2 的内核会显示更多 DRAM 流量。应只剖代表内核，记录设置，并用无重放的 events/时间线复核关键结论。

## 手算示例：时间线、launch 开销与 bank 冲突

**示例 1：解码步分解。** batch=32 的 decode 步 $T_{\text{step}}=10.0$ ms：计算内核 6.2 ms（62%）、暴露 NCCL 1.8 ms（18%）、拷贝 0.5 ms（5%）、空隙 1.2 ms（12%）、其他 0.3 ms（3%）。若通信完全重叠且空隙消失，理想下界

$$
10.0-1.8-1.2=7.0\ \text{ms},
$$

即最多约 $10.0/7.0\approx1.43$ 倍；实际受依赖与资源争用限制。

**示例 2：CPU 发射受限。** 每 token 200 个内核，CPU 分发 12 µs/内核，则 $L=2.4$ ms；GPU 内核总时间 $W=1.5$ ms。因 $L>W$，步时间约 2.4 ms（417 tok/s）。若 CUDA Graph 把提交折叠为一次 20 µs 启动，步时间约 $1.5+0.02=1.52$ ms（658 tok/s），约

$$
\frac{2.4}{1.52}\approx1.58\ \text{倍}.
$$

实际开销随框架、CPU 与内核数变化，必须实测。

**示例 3：bank 冲突。** 32×32 float 共享内存，`smem[tid][k]` 的字步长 $s=32$，所有线程 bank 为 $k\bmod32$，32 路冲突，一次 warp 请求变成 32 次事务，有效吞吐约降到 $1/32$；改为 `smem[k][tid]`（$s=1$）或行宽 33（$s=33$）后冲突消失。$s=16$ 时只有 2 个不同 bank（$k$ 与 $k+16$），形成 16 路冲突；$s=2$ 才是 16 个不同 bank、2 路冲突。

**事件分辨率。** 0.5 µs 对 3 µs 内核约 17% 量化误差；连续执行 100 次再除以 100 可把量化误差摊到约 0.17%（不到 0.2%），但会混入内核间空隙；纯执行时间应结合 Nsight Systems 的 kernel duration 或 Nsight Compute。

## 工具对比与选择

除上文层次表外，按症状选择第一工具：

| 症状 | 先用什么 | 看什么 | 下一步 |
| --- | --- | --- | --- |
| 步时间长但内核稀疏 | Nsight Systems + NVTX | 空隙、CPU 行、CUDA API、同步 | 减分发/加图/异步数据管线 |
| 单个内核占主要时间 | Nsight Compute + events | SpeedOfLight、访存、stall、occupancy | 改 tile/合并/流水/精度 |
| 多卡步时间随规模上升 | 多 rank 时间线 + NCCL 行 | 暴露通信、等待、rank 差异 | 查集合通信与拓扑 |
| H2D/D2H 占时间 | Nsight Systems memcpy 行 | 大小、方向、是否重叠 | 固定内存、异步拷贝、融合 |
| CPU 高、GPU 空转 | PyTorch Profiler + CPU 行 | 分发、重编译、数据加载 | 预取、减少逐算子调用、图捕获 |
| 各 rank 吞吐不一 | 全 rank 时间线 + 遥测 | 内核、时钟、温度、ECC | 隔离慢卡/降频节点 |

这些工具应串联使用：PyTorch Profiler 缩小范围，Nsight Systems 提供系统因果，Nsight Compute 解释内核，CUDA events 在改动前后低扰动复核。

## 常见误区、反例与失效条件

1. **误区：`nvidia-smi` 100% 等于算力用满。** busy 只说明有内核在跑；低 occupancy、访存延迟或标量指令占主导时 SM 有效吞吐仍低。判断算力要看 Nsight Compute 的吞吐指标与端到端 MFU。

2. **误区：剖析结果直接代表生产。** 全量跟踪、重放、锁频与刷缓存都会改变时序和状态；应减小采集范围、只剖代表迭代，并在无剖析条件下用 events 复核。

3. **误区：单个 stall 指标就是瓶颈。** `long_scoreboard` 高可能是延迟、occupancy 不足或依赖链；`mio_throttle` 可能来自 bank conflict 或特殊函数；`math_pipe_throttle` 反而表示管线接近饱和。必须结合访存、occupancy、Roofline 与代码。

4. **误区：CUDA Graph 加速内核计算。** 它只减少发射与空隙，受带宽/算力限制的内核收益有限；动态形状、控制流与内存池约束会导致重捕获或回退。

5. **误区：CUDA events 可跨流或包住提交时间。** 事件按流过序执行，跨流事件差没有统一因果含义；包住同步/拷贝会把等待算进去；微秒级内核需要重复或图化测量。

6. **误区：只看 rank 0 或一个迭代。** 瓶颈常在最慢 rank；首轮包含编译/JIT/autotune 与缓存预热，末轮可能热降频，二者都不等于稳态。

**失效条件。** 内核形状变化、运行时重编译、降频、缓存刷新、多租户干扰或功耗封顶时，原时间线与计数器解释会失效；应记录这些状态、在不同形状与 rank 上复测，并用端到端指标交叉校验。

## 2024 年后的前沿与开放问题

**多层级归因与 DVFS。** [Chopper](source:chopper-2025)（预印本，arXiv:2512.08242，2025）在 8 卡 AMD MI300X 上剖析 Llama 3 8B 的 FSDP 训练，把内核跟踪与硬件计数器按内核、算子、层、阶段、迭代与 GPU 对齐。其结论是：**频率开销（DVFS 效应）是理论与实测差距的最大来源，超过 MFMA 利用率损失、通信/计算重叠与内核启动开销**。因此剖析必须同时采集时钟与功耗状态（衔接 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)）。

**新硬件需要新微基准与计数器。** [Hopper 微基准研究](source:hopper-bench-2024)（预印本，arXiv:2402.13499，2024）实测 Hopper/Ada/Ampere 的 DPX、distributed shared memory 与 FP8 Tensor Core。Hopper/Blackwell 的 TMA、cluster、TMEM 与 tcgen05 改变内核流水（见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)），也要求新版 Nsight 与调优指南识别新 pipe（[Blackwell Tuning Guide](source:blackwell-tuning-guide)、[Hopper Tuning Guide](source:hopper-tuning-guide)，官方文档，2026）；旧工具可能缺计数器或无法展开 TMA 事务。

**CUDA Graph 的生产化与开放问题。** [CUDA Graphs（vLLM 文档）](source:vllm-cuda-graph-doc)（官方文档，2025）记录 LLM serving 中图的设计与约束，与 [CUDA C++ Programming Guide](source:cuda-guide) 的机制相呼应。开放问题包括：① 生产中低扰动的长期时间线与计数器；② 把 DVFS、功耗封顶与热状态纳入内核归因；③ CUDA/ROCm 计数器和 trace 语义的跨平台对齐；④ 动态形状与连续批处理下的图捕获/回退；⑤ Agent 负载中 CPU、工具执行与网络占比高（见 [Blackwell Agent 推理能耗剖析](source:energy-agent-blackwell-2026)，预印本，2026），端到端剖析如何覆盖这些阶段；⑥ 多租户与慢卡的自动定位。

## 自测与面试追问

下面 5 个问题用于自测，不来自企业题库。

**1. 概念：为什么 `nvidia-smi` 100% 不能说明 MFU 高？** busy 只表示有内核在执行；内核可能 occupancy 低、访存受限或大量 stall。MFU 还包含通信、气泡、重计算与空隙；应看 Nsight Compute 吞吐与端到端 MFU。

**2. 计算：一步 8.0 ms，内核 4.8 ms、通信 1.2 ms、拷贝 0.4 ms、空隙 1.3 ms、其他 0.3 ms；忙碌比与最大加速？** 忙碌比 $4.8/8.0=60\%$；隐藏通信与空隙后 $8.0-1.2-1.3=5.5$ ms，最多 $8.0/5.5\approx1.45$ 倍，实际受依赖与争用限制。

**3. 推导：每 token 150 内核、CPU 分发 15 µs/内核、GPU 总时间 1.8 ms；瓶颈与图化收益？** CPU 提交 $150\times15=2.25$ ms $>1.8$ ms，受 CPU 限制，约 2.25 ms（444 tok/s）；图启动 25 µs 后约 1.825 ms（548 tok/s），约 $2.25/1.825\approx1.23$ 倍。

**4. 应用：NCU 显示 `long_scoreboard` 60%、计算 20% 峰值、DRAM 75% 峰值，如何诊断？** 访存延迟/带宽相关：看 occupancy 与在途请求，检查合并访存、分块复用、L1/L2 命中与预取；DRAM 已高时优先减少字节或提高复用，而非继续加算力。

**5. 设计：时间线有规律空隙，如何区分 CPU 发射、依赖同步与通信等待？** 用 NVTX 标记迭代与阶段；看 CPU 行、CUDA API 时长、同步事件、内核依赖与 NCCL 行；用 events 比较设备时间与墙钟；尝试图化或预取后复测；空隙随 rank 变化时查通信与慢卡。

## 参考资料与延伸阅读

- [NVIDIA Nsight Systems](source:nsight-systems)：官方文档（2025）；系统级时间线、CUDA API/内核/NCCL/NVTX 与多卡视图。
- [NVIDIA Nsight Compute](source:nsight-compute)：官方文档（2025）；内核计数器、section 与 replay。
- [CUDA C++ Programming Guide](source:cuda-guide)：官方文档（2025）；events、流、CUDA Graph。
- [Chopper](source:chopper-2025)：预印本（arXiv:2512.08242，2025）；多层级追踪与 DVFS 归因。
- [Hopper 微基准研究](source:hopper-bench-2024)：预印本（arXiv:2402.13499，2024）；Hopper 新特性实测。
- [CUDA Graphs（vLLM 文档）](source:vllm-cuda-graph-doc)：官方文档（2025）；LLM serving 图设计。
- [Blackwell Tuning Guide](source:blackwell-tuning-guide) 与 [Hopper Tuning Guide](source:hopper-tuning-guide)：官方文档（2026）；新代际流水与计数器。

## 覆盖检查与边界

本单元覆盖全部要点：Nsight Systems 时间线定位内核间隙、NCCL 与 H2D/D2H；Nsight Compute 的 roofline、warp stall、共享内存 bank conflict 与 Tensor Core 利用率；replay 的测量开销与采样偏差；PyTorch Profiler 与 CUDA events 的框架层归因；以及 CPU launch 开销、CUDA Graph 与内核归因流程。

边界：MLPerf 口径、置信区间与基准陷阱见 [基准与可复现对比](unit:sys.hw.measure.benchmark)；6ND、MFU 分解、decode 带宽与 goodput 见 [Roofline 与 MFU](unit:sys.hw.measure.roofline)；NVML/DCGM/RAPL、PUE、碳排、可靠性与 TEE 见 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)；Roofline 模型见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)；内核实现与 TMA/WGMMA/tcgen05 细节见 [GPU 编程与算子](topic:sys.hw.kernels) 与 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)。
