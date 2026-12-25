---
uid: sys.hw.gpu.generations
kind: unit
title: "Hopper/Blackwell 代际与异步执行"
description: "梳理 Hopper 到 Blackwell 的 TMA、mbarrier、thread block cluster、WGMMA、tcgen05/TMEM 与双 die 封装，推导多级流水、数据供给与代际吞吐口径的工程约束。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

Ampere 的三件套是 `cp.async`、`mma.sync` 与独立调度的 block。到 H100，每 SM 的 FP16 稠密吞吐翻倍到每周期 4096 FLOP，但每 SM 平均分到的 HBM 带宽只从 A100 的约 18.9 GB/s 升到约 25.4 GB/s（3.35 TB/s ÷ 132）：算力涨 2 倍，带宽份额只涨约 34%。若仍逐条发 `cp.async`、再等数据返回，Tensor Core 会大面积空转。Hopper 的答案是三重异步化：**TMA** 用独立引擎搬多维张量、**thread block cluster** 让多个 SM 协同共享数据、**WGMMA** 让 warpgroup 异步发射矩阵乘；Blackwell 再推进到 `tcgen05` 与 **Tensor Memory（TMEM）**，用单线程发射、2-CTA 协同与块缩放 FP4/FP6/FP8 继续拉高吞吐。

这些特性构成一套新流水线：生产者 warp 用 TMA 搬数据进多级共享内存，消费者 warpgroup 用 WGMMA 或单线程 `tcgen05` 计算，mbarrier 做阶段同步，cluster 做跨 CTA 复用。不理解它，就读不懂 FlashAttention-3/4、CUTLASS 与 Blackwell 内核。学完本单元，你应能：① 解释 TMA 与 `cp.async` 的差异并用 mbarrier 设计多级流水；② 说明 cluster 与 DSMEM 的协同、共享与代价；③ 对比 `mma.sync`、WGMMA 与 `tcgen05` 的异步模型、TMEM 分工与 2-CTA 协同；④ 正确读取 dense/sparse、FP16/FP8/FP4 口径；⑤ 计算流水深度、在途字节与单 SM 供给缺口，解释 HBM3e 与双 die 的影响。

## 先修与直觉

先修是 [SM 与线程执行模型](unit:sys.hw.gpu.sm) 的 warp 调度与 SMEM 配额、[寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 的带宽/延迟与分块、[Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 的 MMA 形状与精度格式；低精度格式细节见 [低精度数值格式与训练数值](topic:sys.hw.precision)。

把内核想成**工厂流水线**：TMA 是自动叉车，把整托盘（tile）从仓库（HBM/L2）送到货架（共享内存）；mbarrier 是信号灯；warp specialization 把工人分成搬运调度员与加工工人；cluster 用传送带（DSMEM）连接相邻车间；TMEM 是产线旁的成品暂存架。边界：货架容量限制流水级数，叉车受仓库总带宽限制，cluster 要求车间同时开工、增加放置难度。

## 定义、符号与代际假设

**TMA 与 mbarrier。** TMA 是 Hopper 的异步复制引擎：一条 `cp.async.bulk.tensor` 由**单个线程**按 tensor map 搬运 1–5 维 tile 到共享内存（或写回），通过 mbarrier 的 `expect_tx`/`complete_tx` 字节计数通知完成。**mbarrier** 是共享内存同步对象，含到达计数与事务字节计数，消费者按 phase 奇偶等待。

**cluster 与 DSMEM。** 从 Hopper（SM90）起，若干 block 可组成 **thread block cluster**，硬件保证它们协同调度在同一 GPC；cluster 内 CTA 的共享内存可互相访问（**distributed shared memory，DSMEM**），并支持 cluster barrier 与 TMA multicast（一次读取写入多个 CTA 的共享内存）。可移植 cluster 上限为 8 个 block，更大尺寸需查询设备属性并 opt-in。

**WGMMA、tcgen05 与 TMEM。** **warpgroup** 是 Hopper 的 128 线程执行组（4 warp），`wgmma.mma_async` 以 warpgroup 为单位异步发射，操作数可来自共享内存描述符或寄存器，累加器在寄存器；**tcgen05** 是 Blackwell 第 5 代 Tensor Core 指令族，单线程异步发射，累加器放 **TMEM**。TMEM 每 SM 256 KB（128 lane × 512 column × 32 位，$128 \times 512 \times 4 = 262{,}144$ B）。`cta_group::2` 让 cluster 内两个 CTA 成对完成 $M = 256$ 的 MMA，B 操作数共享、累加器分置在两个 CTA 的 TMEM。

**代际与硬件假设。** Hopper 代表为 H100 SXM 80GB（132 SM、228 KB SMEM/SM、HBM3 80 GB、3.35 TB/s）与 H200（141 GB HBM3e、4.8 TB/s）；Blackwell 代表为 B200（双 die、HBM3e、约 8 TB/s/GPU、DGX B200 8 卡 1,440 GB 与 64 TB/s）。数据依据 [Hopper 调优指南](source:hopper-tuning-guide)、[Blackwell 调优指南](source:blackwell-tuning-guide)、[Blackwell 架构页](source:blackwell-blog)、[PTX ISA](source:ptx-isa) 与 [Hopper 微基准](source:hopper-bench-2024)；Blackwell 绝对 TFLOPS 随 SKU 与 dense/sparse 口径变化，本文不引用未核对单点数字。

## TMA 与 mbarrier 多级流水的机制推导

### TMA 与 cp.async 的指令开销对比

搬一个 128×64 的 BF16 tile（16 KB）：`cp.async` 每线程 16 B，一个 warp 一条指令搬 512 B，128 线程的 warpgroup 搬 2 KB，因此 16 KB 需 8 轮、4 个 warp 共 **32 条 warp 指令**，还要算地址与边界。TMA 只需**一个线程发一条指令**，硬件引擎完成索引、边界检查与 swizzle，不占寄存器做地址计算，也不占发射槽。代价是 tensor map 需预先构造、地址需对齐、tile 尺寸受描述符约束；对很小或一次性传输的 tile，配置与启动开销可能抵消收益。

### mbarrier 多级流水与供给缺口

多级流水在共享内存放 $S$ 个 stage 的环形缓冲，每 stage 配一个 mbarrier。生产者对第 $s$ 个 stage 先 `mbarrier.arrive.expect_tx(bar[s], tile_bytes)`，再 `cp.async.bulk.tensor` 发搬运；消费者等待 `bar[s]` 的 phase 翻转后才做 MMA，算完对“空槽” barrier 发 arrive，生产者才可复用，从而让搬运第 $s+1$ 块与计算第 $s$ 块重叠。

**容量约束。** 以 64×128 输出 tile、K 步长 64 为例：$A$ 为 $64 \times 64 \times 2 = 8$ KB，$B$ 为 $64 \times 128 \times 2 = 16$ KB，每 stage 24 KB；H100 每 SM 228 KB 共享内存，最多约 8–9 个 stage，实际常取 4–6 个。stage 太少会产生气泡，太多则挤占共享内存与 occupancy。

**在途字节与带宽约束。** H100 每 SM 平均带宽 $3.35\ \text{TB/s}/132 = 25.4$ GB/s，取 $L = 400$ ns，掩盖延迟需约 10.2 KB 在途；4 个 stage 的 96 KB 远超此数，因此延迟不是主要矛盾。真正的矛盾是**供给速率**：一个 64×128×64 的 k 步需 $2 \times 64 \times 128 \times 64 = 1{,}048{,}576$ FLOP，在每周期 4096 FLOP 的 SM 上约 256 周期（1.83 GHz 下约 140 ns），而搬入 24 KB 需要约 $24{,}288/140\ \text{ns} \approx 173$ GB/s，是 HBM 平均份额的 6.8 倍。因此必须依靠 **L2 复用、更大 M/N tile 与 cluster 级 TMA multicast** 分摊每 SM 的有效运输量。

## thread block cluster 与 distributed shared memory

cluster 是 Hopper 在调度层的新单位：多个 CTA 作为一个整体放到同一 GPC，可以 ① 用 cluster barrier 同步；② 通过 DSMEM（`mapa` 把本地共享内存地址映射到目标 CTA 的 cluster 地址空间）读写其他 CTA 的共享内存；③ 用 TMA multicast 把一个全局 tile 同时写入多个 CTA 的共享内存；④ 为 `cta_group::2` 的 2-CTA MMA 提供配对基础。

收益很直接：若 $C$ 个 CTA 消费同一份 B tile，不用 multicast 时每个 CTA 各从 L2 读一次（$C$ 份流量），用 multicast 只需读一次并由硬件分发到 $C$ 个共享内存，L2/HBM 流量约降为 $1/C$。上一节的 173 GB/s 需求在 $C = 8$ 时降到约 21.6 GB/s，落在 HBM 平均份额以内（仍需 L2 命中配合）。

代价也直接：cluster 内所有 CTA 必须**同时驻留**在同一 GPC，cluster 大小 × 单 CTA 资源不能超过 GPC 资源；可调度性从“每 SM 独立”变成“整组进场”，SM 数不能整除 cluster 大小时产生放置浪费；跨 CTA 同步与 DSMEM 访问有延迟。Hopper 可移植上限为 8 个 block，非可移植需查询并 opt-in；Blackwell 也需按 [Blackwell 调优指南](source:blackwell-tuning-guide) 与设备属性确认。数据没有跨 CTA 复用时，cluster 收益可能为负。

## WGMMA、tcgen05 与 TMEM 的分工

### 发射粒度与异步完成

Ampere 的 `mma.sync` 由 32 个线程同步执行，结果立即可用，但每条 MMA 都占满一个 warp 的发射槽并等待寄存器数据。Hopper 的 `wgmma.mma_async` 改由 128 线程的 warpgroup 发射，一条指令覆盖 $m64 \times nN \times k16$（FP16/BF16）的大块，发出后异步执行，用 `commit_group`/`wait_group` 分组等待，结果写回寄存器；异步性使“生产者 TMA / 消费者 WGMMA”的 warp specialization 成为主流（[FlashAttention-3](source:flashattention-3)）。

Blackwell 的 `tcgen05.mma` 把发射简化为**单线程**：一个线程触发整块 CTA 的 MMA，操作数从共享内存或 TMEM 读取，累加器写 TMEM；完成由 `tcgen05.commit` 向 mbarrier 发信号，再由 `tcgen05.ld` 把结果搬到寄存器。发射负担极小，但内核必须显式管理 TMEM 的分配、释放与多个 CTA 的并发。

### TMEM 与寄存器/共享内存的分工

- **共享内存**：TMA 的落地缓冲区与 MMA 操作数来源，H100 228 KB/SM，按 32 bank 组织；
- **寄存器**：传统累加器、epilogue、softmax 与控制，64K 个 32 位寄存器/SM；WGMMA 把 $64 \times N$ 的 FP32 累加器分摊到 128 个线程，$N$ 越大每线程寄存器越多；
- **TMEM**：Blackwell 专用，256 KB/SM（128 lane × 512 column × 32 位），存 MMA 累加器（也可放部分操作数），不参与普通 load/store，也不与共享内存争 bank。

$128 \times 256$ 个 FP32 累加器需 $128 \times 256 \times 4 = 128$ KB，正好是 TMEM 的一半；若用寄存器存，128 个线程每人要 256 个 32 位寄存器，会压垮 occupancy。TMEM 把这份压力从寄存器剥离，使消费者 warp 保留更多寄存器并允许更大 tile。反过来，TMEM 不是通用缓存：普通线程不能直接读写、容量固定且需显式分配，epilogue 必须经 `tcgen05.ld` 搬到寄存器。

### 2-CTA 协同

`cta_group::2` 把两个 CTA 组成一对，各贡献 128 行累加器，合起来算 $M = 256$ 的输出块并共享 B：一次 B 加载服务两个 CTA，有效 $M$ 翻倍、B 的 HBM/L2 流量减半。以 $M = 256$、$N = 256$、$K = 16$ 的 FP16 为例，一条成对 MMA 的运算量为 $2 \times 256 \times 256 \times 16 = 2{,}097{,}152$ FLOP，累加器 $256 \times 256 \times 4 = 256$ KB，按 128 KB/CTA 分摊。约束：两个 CTA 必须在同一 cluster 内成对分配（cluster 至少为 2），shape 与 `cta_group` 一致，TMEM 分配与完成通知成对同步。

## 代际吞吐口径与 HBM3e、双 die 封装

**表 1：A100 与 H100 的厂商标称吞吐（用于说明口径，不能直接跨精度横比）。** 数据为数据手册口径；Blackwell 的原生 FP4 绝对数值随 SKU 与 dense/sparse 变化，见 [Blackwell 架构页](source:blackwell-blog)。

| 精度 | A100 稠密 | A100 稀疏 | H100 稠密 | H100 稀疏 | 备注 |
| --- | ---: | ---: | ---: | ---: | --- |
| FP16/BF16 | 312 TFLOPS | 624 | 989 | 1,979 | 输入 FP16/BF16，FP32 累加 |
| TF32 | 156 | 312 | 495 | 989 | 与 FP32 同指数、10 位尾数 |
| FP8 | 不支持 | — | 1,979 | 3,958 | Hopper 起原生支持 |
| FP32（CUDA Core） | 19.5 | — | 67 | — | 稀疏不适用于标量路径 |
| FP4 | 不支持 | — | 不支持 | — | Blackwell 起原生，需块缩放 |

读表要区分三个正交维度：**精度**（换格式吞吐可翻倍但数值语义改变）、**稠密/稀疏**（稀疏 2 倍需 2:4 模式）、**代际**（SM 数、频率、每 SM 吞吐共同变化）。把 H100 的 FP8 稀疏 3,958 TFLOPS 与 A100 的 FP16 稠密 312 TFLOPS 相比得到的 12.7 倍，既跨精度又跨稀疏与代际，没有工程意义；正确的对比必须固定精度与稠密/稀疏，例如 H100 对 A100 的 FP16 稠密是 $989/312 \approx 3.17$ 倍。

**HBM3e 与容量。** H100 用 5 栈 HBM3 得到 80 GB 与 3.35 TB/s（每栈 16 GB、约 670 GB/s）；H200 改为 6 栈 HBM3e，标称 141 GB 与 4.8 TB/s（每栈约 24 GB、约 800 GB/s）；B200 通过 HBM3e 把单卡带宽推到约 8 TB/s（DGX B200 8 卡 64 TB/s），DGX B200 页面给出 8 卡共 1,440 GB（约 180 GB/GPU）。工程影响：H200/B200 改变 Roofline 拐点（见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)）；对 decode 这类带宽受限负载，4.8 TB/s 与约 8 TB/s 直接降低每 token 下界；更大容量可容纳更长 KV cache，减少 offload 与重计算。

**双 die 封装。** Blackwell 的 GPU 由两颗 reticle 尺寸的 die 组成，以约 10 TB/s 的 die-to-die 互连组成单 GPU（[Blackwell 架构页](source:blackwell-blog)）。三层含义：① 容量与带宽按 die 聚合，软件仍看到一个 CUDA 设备，但 HBM 栈与 L2 分属不同 die，跨 die 访问要走 D2D，延迟与带宽不如本地；② 大 tile 与 2-CTA MMA 的放置要考虑 die 局部性；③ 调度器与内存分配器对 die 的感知有限，实际收益依赖驱动与访问模式，不能假定“无代价”。具体行为以官方调优指南与实测为准。

## 算法伪代码与复杂度

下面给出 Hopper 风格的 warp specialization 流水骨架；Blackwell 的 `tcgen05` 把消费者一侧换成单线程发射与 TMEM 累加，整体结构相同。

```text
输入: A[M×K], B[K×N] (FP16), 输出 C[M×N] (FP32)
      S 个共享内存 stage, 每 stage A_tile(64×BK), B_tile(BK×128)
      1 个生产者 warp, 1 个消费者 warpgroup (128 线程)
1  初始化 bar_full[0..S-1], bar_empty[0..S-1]
2  if warp 是生产者:
3      for k = 0; k < K; k += BK:
4          s = (k/BK) mod S
5          wait(bar_empty[s], phase)
6          mbarrier.arrive.expect_tx(bar_full[s], bytes(A_tile)+bytes(B_tile))
7          TMA_load(A_tile, k, bar_full[s]); TMA_load(B_tile, k, bar_full[s])
8  else:  # 消费者 warpgroup
9      acc ← 0 (寄存器; Blackwell: 分配 TMEM)
10     for k = 0; k < K; k += BK:
11         s = (k/BK) mod S
12         wait(bar_full[s], phase)
13         wgmma.mma_async(acc, A_s[s], B_s[s])
14         wgmma.commit_group(); wgmma.wait_group(0)
15         mbarrier.arrive(bar_empty[s])
16     epilogue: 写回 C (Blackwell: tcgen05.ld 从 TMEM 读回)
复杂度: 2MNK FLOP；共享内存 S·(A_tile+B_tile) 字节；
        每 k 步 2 次 barrier；TMA 每步 O(1) 条指令；
        总时间 ≈ max(计算, 搬运) + 首尾填充 S 步。
```

TMA 与 WGMMA 不改变 FLOPs 与渐近复杂度，改变的是每步发射指令数、寄存器占用与可重叠的延迟；首尾填充代价约 $S$ 个 stage 的搬运时间，K 很小的矩阵不适合过深流水。

## 手算示例

### 手算 1：流水深度与供给缺口

H100 上 tile 64×128、K 步长 64：每 stage 24 KB，4 个 stage 占 96 KB（在 228 KB 内）。计算 $2 \times 64 \times 128 \times 64 = 1{,}048{,}576$ FLOP，需 256 周期约 140 ns；数据需求 $24{,}288/140\ \text{ns} \approx 173$ GB/s/SM，而 HBM 平均份额约 25.4 GB/s/SM，缺口约 6.8 倍。8-CTA cluster multicast 后每 SM 分摊约 $173/8 \approx 21.6$ GB/s，落入 HBM 平均份额内；4-CTA 则约 43 GB/s，仍需 L2 复用或更大 tile。在途字节需求 $25.4 \times 400 \approx 10.2$ KB/SM 小于单 stage 的 24 KB，瓶颈是供给速率而非延迟。

### 手算 2：2-CTA MMA 的 TMEM 占用

$M = 256$、$N = 256$、$K = 16$ 的成对 FP16 MMA：FLOPs $= 2{,}097{,}152$；FP32 累加器 $= 256 \times 256 \times 4 = 262{,}144$ B $= 256$ KB。两个 CTA 各承担 128 行，每 CTA $128 \times 256 \times 4 = 128$ KB，占每 SM TMEM 的 50%；剩余 128 KB 可留给另一个并发 CTA 或下一块 tile。若每个 CTA 要同时持有两块这样的累加器，就只剩 0 余量，必须降低并发或换更小的 N。

## 对比与权衡

三种执行模型的选择逻辑：Ampere `mma.sync` 简单、形状灵活，但每 SM 吞吐较低且寄存器压力大；Hopper WGMMA 吞吐翻倍、可从共享内存取操作数且异步，但需要 warp specialization 与描述符布局；Blackwell `tcgen05` 释放寄存器并支持 2-CTA 与块缩放，但引入 TMEM 分配与成对调度。数据规则且跨 CTA 复用时 TMA + multicast 收益最大；tile 很小时 `cp.async` 可能更简单。

## 常见误区、反例与失效边界

1. **误区：TMA 在所有情况下都比 `cp.async` 快。** TMA 省发射与地址计算、支持硬件 swizzle 与 multicast，但 tensor map 构造、对齐限制与小 tile 的启动开销可能让它不如 `cp.async`；对不规则 gather 与一次性传输尤其如此（[TMA 工作负载刻画](source:tma-characterization-2026)）。应通过实测与流水结构决定。
2. **误区：Blackwell 的 FP4 峰值是 FP16 的 4 倍，所以模型能快 4 倍。** 不同精度不能直接横比：FP4 需块缩放且数值语义改变，模型精度与收敛可能受影响；带宽、softmax/epilogue 与形状 padding 也不随精度同比变化。正确做法是固定精度与 dense/sparse 口径，再看可得加速。
3. **误区：2-CTA MMA 是自动的，或 cluster 越大越好。** 必须显式使用 cluster（≥2）与 `cta_group::2`、配置一致并成对同步；cluster 过大受 GPC 资源、可移植上限与放置制约，可能降低 occupancy 与波次利用率；成对 CTA 跨 die 时共享数据的收益会被 D2D 延迟侵蚀。
4. **误区：TMEM 会取代寄存器与共享内存。** TMEM 只服务 Tensor Core 的累加器（及部分操作数），不能被普通线程直接读写；TMA 仍需共享内存落地，epilogue 仍需寄存器。正确的心智模型是分工：SMEM 进料、TMEM 存累加、寄存器做 epilogue 与控制。

**失效条件：** mbarrier 的 phase 用错会死锁或读到旧数据；TMA 描述符与 swizzle 不匹配会触发非法访问；`wgmma` 要求整个 warpgroup 参与；TMEM 分配未释放会耗尽后续 CTA 资源；`2-CTA` 未成对调度会报错。

## 2024 年后的前沿与开放问题

Luo 等的 [Hopper 微基准](source:hopper-bench-2024)（2024，预印本，arXiv:2402.13499）对 H100 的 SM、Tensor Core、TMA 与存储层次做了系统实测；Bose 等的 [TMA 工作负载刻画](source:tma-characterization-2026)（2026，IISCW 2026 workshop 论文）讨论 TMA 何时有收益。Shah 等的 [FlashAttention-3](source:flashattention-3)（2024，预印本）示范了 Hopper 上 TMA + 异步 WGMMA + FP8 的 warp specialization 流水；Zadouri 等的 [FlashAttention-4](source:fa4-2026)（2026，预印本，arXiv:2603.05451）针对 Blackwell 做算法—内核流水协同设计。NVIDIA 的 [Hopper 调优指南](source:hopper-tuning-guide) 与 [Blackwell 调优指南](source:blackwell-tuning-guide)（2026 官方文档）总结 TMA、cluster、TMEM 与 L2 的调优规则；[PTX ISA](source:ptx-isa)（2026，9.5 版）给出 `tcgen05` 与 TMEM 指令语义。

开放问题：① TMA、cluster 与 2-CTA 的组合把内核设计空间扩大了一个量级，编译器与自动调优能否在不人工枚举下接近手写？② 块缩放 FP4/FP6 的数值稳定性与训练配方尚无统一结论；③ TMEM 固定 256 KB/SM，多个 CTA 并发时如何分配与调度；

## 自测与面试追问

以下 3 题按概念、计算与诊断递进，并非企业真题。

**1. 概念：TMA 与 `cp.async` 的本质区别是什么？** TMA 是独立异步引擎，由单线程按 tensor map 发出多维 tile 搬运，硬件完成索引、边界检查与 swizzle，并通过 mbarrier 的字节计数通知完成；`cp.async` 是每线程各发 16 B 的异步拷贝，需要线程自己算地址、拼 tile 并同步。TMA 省指令与寄存器、支持 multicast，但需预建描述符与对齐；小 tile/不规则访问未必更优。

**2. 计算：H100 每 SM 放两个 128×256 FP32 累加器时 TMEM 够吗？** 单个需 $128 \times 256 \times 4 = 128$ KB，两个共 256 KB，正好占满每 SM 的 TMEM。`cta_group::2` 把 $M = 256$ 的累加器分到两个 CTA，每 CTA 仍 128 KB，但必须成对调度在 cluster 内。

**3. 诊断：H100 GEMM 用了 TMA 与 4 级流水，Tensor Core 利用率仍只有 40%，可能是什么问题？** 先算供给缺口：64×128×64 的 tile 每 SM 需约 173 GB/s，而 HBM 平均只有 25.4 GB/s；若没有 cluster multicast、L2 复用或更大 M/N tile，瓶颈就在供给。再查 bank 冲突、occupancy 与 `wgmma.wait_group` 的串行化。

## 参考资料

- [Benchmarking and Dissecting the Nvidia Hopper GPU Architecture](source:hopper-bench-2024)：预印本（arXiv:2402.13499，2024）；Hopper SM/Tensor Core/TMA/存储层次实测。
- [NVIDIA Blackwell Tuning Guide](source:blackwell-tuning-guide)：官方文档（2026）；Blackwell 内核、TMEM 与内存优化。
- [NVIDIA Blackwell Architecture](source:blackwell-blog)：官方架构页（2026）；FP4、双 die、HBM3e 与 GB200 NVL72。
- [NVIDIA PTX ISA](source:ptx-isa)：官方文档（2026，9.5 版）；`tcgen05`、Tensor Memory 与块缩放指令。

## 覆盖检查与边界

本单元覆盖 `sys.hw.gpu.generations` 的 5 个要点：① TMA 异步引擎与 mbarrier 多级流水；② thread block cluster 与 DSMEM 协同共享；③ WGMMA/tcgen05 的异步、warpgroup/单线程发射、2-CTA 协同与 TMEM 分工；④ 代际吞吐口径（dense/sparse、FP16/FP8/FP4）不能跨精度横比（表 1、误区 2）；⑤ HBM3e/双 die 对容量、带宽与放置的影响（H100/H200/B200 规格、D2D 10 TB/s）。

边界划分：MMA 指令形状、layout、精度与稀疏在 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)；存储容量、bank 冲突与分块流量在 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；warp 调度与 occupancy 在 [SM 与线程执行模型](unit:sys.hw.gpu.sm)；Roofline 拐点在 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)。FP4/MX 格式属于 [低精度数值格式与训练数值](topic:sys.hw.precision)。