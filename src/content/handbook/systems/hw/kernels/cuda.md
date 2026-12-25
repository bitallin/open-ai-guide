---
uid: sys.hw.kernels.cuda
kind: unit
title: CUDA 执行模型与访存组织
description: 从 grid/block/warp 线程映射、合并访存与共享内存分块，到 cp.async、TMA、thread block cluster、warp specialization 与 persistent kernel，建立把硬件峰值兑现为真实内核吞吐的建模能力。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个 4096×4096×4096 的 FP16 矩阵乘，理论上有 $2\times 4096^3 \approx 1.37\times 10^{11}$ FLOPs。如果 GPU 的 Tensor Core 有效算力是 300 TFLOP/s、HBM 有效带宽是 3 TB/s，那么算力下界约 0.46 ms，而把 A、B、C 三个张量各读或写一次的最小流量约 96 MiB，对应约 34 µs。差距说明：**只要数据复用做得足够好，矩阵乘本应是算力受限的**；可是朴素实现让每次乘加都重新访问全局内存，或者让一个 warp 的 32 个线程散落在 32 条缓存行上，内存系统就会把它变回带宽受限甚至延迟受限。内核工程的核心问题正是把“线程如何映射到数据”“一次请求搬多少字节”“哪些数据留在片上”这三件事对齐。

本单元先建立 CUDA 的执行与访存模型，再讨论 Hopper 起的异步搬运与协作执行。学完本单元，你应能：

1. 给定张量形状与块大小，写出 grid、block、warp 与全局下标的映射，并说明块内如何用共享内存和同步协作。
2. 推导合并访存的扇区数与事务效率，识别跨步访问、未对齐地址、AoS 结构与向量化带来的差异。
3. 用共享内存分块计算每个 tile 的算术强度，写出双缓冲或 $S$ 级流水隐藏 HBM 延迟的判定条件。
4. 区分 Ampere 的 `cp.async` 与 Hopper 的 TMA，说明 thread block cluster、warp specialization 与 persistent kernel 各自解决什么、代价是什么。
5. 由寄存器、共享内存与线程上限计算 occupancy，解释寄存器溢出到 local memory 的后果，并诊断“occupancy 高但带宽利用率低”的常见原因。

## 先修与直觉

先修是 [GPU 架构与性能模型](topic:sys.hw.gpu)：需要知道 SM、warp、Tensor Core、寄存器与共享内存的区别；具体可先读 [SM 与 warp 执行](unit:sys.hw.gpu.sm)、[存储层次与 HBM](unit:sys.hw.gpu.memory)、[算术强度与 Roofline](unit:sys.hw.gpu.roofline)。操作系统中的线程调度与局部性概念可参考 [操作系统](topic:fnd.eng.os)。本单元不重复解释 Tensor Core 的矩阵分块指令，也不展开 Roofline 的推导，只在需要处引用。

一个不依赖公式的直觉：把 GPU 想成一座有上百个车间（SM）的工厂，每个车间有多组 32 人的班组（warp）；每个工人手边有少量抽屉（寄存器），车间中央有一张公共工作台（共享内存），远处是仓库（HBM）。仓库一次送货按 32 字节的小托盘（sector）计费，一个班组同时要 32 份相邻的货，就能拼成一整排 128 字节的货架，只付一次运费；如果每个人要的货相隔很远，就要各付各的托盘。工作台让同一批货被反复使用，而不必每用一次都跑仓库。延迟则靠车间里同时待命的多个班组来掩盖。

这个直觉有三个边界。第一，共享内存不是缓存，不会自动把全局内存的热点搬上来，必须由内核显式分块、拷贝与同步。第二，现代 GPU 的搬运越来越异步：TMA 是独立引擎，`cp.async` 绕过寄存器，执行与搬运可以重叠，单看“班组数”不足以判断吞吐。第三，occupancy（同时在岗的 warp 比例）不是利用率：一个低 occupancy 但指令级并行足够、tile 足够大的矩阵乘，仍可能接近 Tensor Core 峰值；反之，高 occupancy 也可能被 bank conflict、非合并访存或同步拖死。

## 定义、符号与假设

**定义（执行层次）**：一次 kernel launch 产生一个 grid；grid 由若干 thread block（CTA）组成，每个 block 有若干线程；硬件把 block 内的线程按 32 个一组划分为 warp（NVIDIA 语境；AMD 为 64 宽的 wavefront）。同一 block 内的线程可以通过共享内存与块内屏障协作，不同 block 之间默认不能访问彼此的共享内存。``__syncthreads()`` 是块内屏障，要求 block 内所有非退出线程到达后才继续。

**定义（合并访存）**：warp 内 32 个线程发出的全局内存请求，若落在相邻且对齐的连续地址上，内存系统会把它们合并成尽量少的 32 字节扇区（sector）事务。合并访存不减少“有用字节”，而是减少为搬运这些字节所支付的总事务字节数。

**定义（occupancy）**：每个 SM 上同时驻留的 warp 数相对于该 SM 架构上限的比值。限制来自寄存器、共享内存、每 block 线程数与每 SM block 数；实际驻留还受 block 调度粒度影响。

| 符号 | 含义 | 取值或单位约定 |
| --- | --- | --- |
| $B,\ G$ | 每 block 线程数、grid 中 block 数 | 线程、个 |
| $r$ | 每线程使用的 32 位寄存器数 | 个 |
| $R_{\mathrm{SM}}$ | 每 SM 寄存器文件 | 65,536 个 32 位寄存器（Hopper） |
| $T_{\max}$ | 每 SM 最大驻留线程数 | 2,048（64 个 warp） |
| $S_{\mathrm{SM}}$ | 每 SM 共享内存容量 | 228 KiB（H100，需 opt-in 才能超过静态 48 KiB） |
| $BM,BN,BK$ | GEMM tile 的三个维度 | 元素个数 |
| $b$ | 每元素字节数 | FP16 为 2 B，FP32 为 4 B |
| $E$ | 访存事务效率 | 有用字节 / 实际搬运字节 |

本单元的硬件数字以 NVIDIA Hopper 调优指南与 CUDA 编程指南的设备表为准：H100 的 SM 支持 2,048 线程、64 个 warp、32 个 block，寄存器文件 65,536 个 32 位寄存器，最大 255 寄存器/线程，共享内存 228 KiB/SM、227 KiB/block；该指南给出的 H100 HBM3 带宽口径为最高约 3 TB/s（A100 40GB 为 1.55 TB/s）。不同 SKU、频率、显存配置与精度口径会改变具体数字，因此后文算例都把带宽、延迟标为可替换参数，不把某个型号当作普适常数。

## 机制推导：线程映射、事务与流水

### 线程映射与块内协作

最直接的映射是一维的。设一个 block 有 $B$ 个线程、grid 有 $G$ 个 block，则线程的全局下标与网格跨步循环为

$$
i = \mathrm{blockIdx.x}\cdot B + \mathrm{threadIdx.x},\qquad
i_k = i + k\cdot G\cdot B,\quad k=0,1,2,\dots
$$

直到 $i_k\ge N$。块内 warp 划分为

$$
W_b = \left\lceil \frac{B}{32} \right\rceil,\qquad
\mathrm{lane} = \mathrm{threadIdx.x}\bmod 32,\qquad
\mathrm{warp} = \left\lfloor \frac{\mathrm{threadIdx.x}}{32}\right\rfloor .
$$

对矩阵乘这类二维负载，通常把 block 映射到输出 tile $(bm,bn)$，block 内线程再按二维子块划分；共享内存里放当前 $K$ 步的 $A$ tile（$BM\times BK$）和 $B$ tile（$BK\times BN$）。线程先协作把数据从全局内存搬到共享内存，执行块内同步，再从共享内存读入寄存器完成 $BM\times BN\times BK$ 的乘加。块内同步保证了“生产者写完、消费者再读”；缺少同步或同步位置错误会产生竞态，而同步过密（每个小步骤都 `__syncthreads()`）会把流水打断。网格跨步循环还承担另一项职责：当问题规模大于一次启动能覆盖的线程数时，复用同一批线程处理多个元素，避免为每个元素单独启动。

### 合并访存：32 个请求如何变成扇区事务

CUDA 编程指南指出全局内存按 32 字节事务访问；一个 warp 的 32 个线程请求相邻的 32 个 `float`（4 B），合计 128 B。如果基地址 128 字节对齐，这 128 B 恰好落在一个 128 字节缓存行的四个扇区里，事务效率为 100%。如果每个线程跨 $s$ 个 `float` 访问，则第 $\ell$ 个 lane 的地址落在第 $\lfloor \ell s/8\rfloor$ 个扇区，32 个 lane 覆盖的扇区数为

$$
N_{\mathrm{sector}}(s)=\min\!\left(32,\left\lceil\frac{32s}{8}\right\rceil\right)=\min(32,4s),
\qquad
E(s)=\frac{32\times 4}{32\,N_{\mathrm{sector}}(s)}=\frac{4}{\min(32,4s)} .
$$

这里 $s$ 以 4 字节字为单位。$s=1$ 时 $N_{\mathrm{sector}}=4$、$E=1$；$s=2$ 时 $N_{\mathrm{sector}}=8$、$E=0.5$；$s=4$ 时 $E=0.25$；$s\ge 8$ 时每个线程各占一个扇区，$E=0.125$，这正是 CUDA 指南里“步长 32 时 128 B 有用数据要搬 1024 B”的算法：$32\times 32=1024$ B，$128/1024=12.5\%$。注意当 $s$ 更大时效率不会继续降到 $1/s$，因为每个 4 字节请求至少要占用一个 32 字节扇区，$1/8$ 是 4 字节访问的下限。

对齐同样重要。32 个连续的 `float` 若基地址偏离 128 字节边界 16 B，会跨两个 128 字节缓存行、触及 5 个扇区（160 B），效率变为 $128/160=0.8$。结构体数组（AoS）是另一个常见反例：每个结构体含 4 个 `float`，一个 warp 连续读结构体的第一个字段时步长为 4 个字，$E=0.25$；改成按字段分开的 SoA 布局，同一字段即连续访问，$E=1$。若 kernel 确实要一次读取整个结构体的所有字段，按 16 字节向量化读 AoS 反而可以达到 100% 的字节效率，所以“AoS 一定慢”也不成立，关键看**实际被使用的字节**。

### 共享内存分块与算术强度

把矩阵乘按 $BM\times BN\times BK$ 分块后，一个 block 在每个 $K$ 步从全局内存读取 $A$ tile 与 $B$ tile 各一次，在共享内存与寄存器中完成全部 $BM\cdot BN\cdot BK$ 次乘加。每个 $K$ 步的全局流量与浮点运算量分别为

$$
\mathrm{Bytes}_{\mathrm{step}}=b\,BK\,(BM+BN),\qquad
\mathrm{FLOPs}_{\mathrm{step}}=2\,BM\,BN\,BK .
$$

因此 tile 级算术强度为

$$
\mathrm{AI}_{\mathrm{tile}}
=\frac{2\,BM\,BN\,BK}{b\,BK\,(BM+BN)}
=\frac{2\,BM\,BN}{b\,(BM+BN)} .
$$

对 FP16（$b=2$），$\mathrm{AI}_{\mathrm{tile}}=BM\,BN/(BM+BN)$；取 $BM=BN=128$ 得 64 FLOP/B。作为对照，若每个输出元素都从全局内存重读 $A$ 与 $B$，算术强度只有约 $0.5$ FLOP/B，分块把它提高约两个数量级。这里的流量假设每个 block 的 tile 都来自 HBM、不计 L2 命中；实际 L2（H100 为 50 MB）会进一步吸收跨 block 的重复读取，所以这是保守的流量模型。

每个流水级的共享内存需求为 $S_{\mathrm{stage}}=b\,BK\,(BM+BN)$，双缓冲需要 $2S_{\mathrm{stage}}$，$S$ 级流水需要 $S\cdot S_{\mathrm{stage}}$。例如 $BM=BN=128$、$BK=32$、FP16：$S_{\mathrm{stage}}=(128\times32+32\times128)\times2=16{,}384$ B $=16$ KiB，双缓冲 32 KiB、三级流水 48 KiB。这已经能放进 H100 的 228 KiB，但还要与寄存器、其他缓冲区一起算 occupancy。

流水能否隐藏搬运，取决于搬运时间是否不超过计算时间。设单 block 每步计算时间为 $t_{\mathrm{compute}}$、加载时间为 $t_{\mathrm{load}}$，则当 $t_{\mathrm{load}}\le t_{\mathrm{compute}}$ 时，下一级加载可以被当前计算覆盖；否则增加阶段数只能掩盖一部分，最终仍要等内存。这个条件解释了为什么大 tile 更有利：$t_{\mathrm{compute}}$ 随 $BM\cdot BN\cdot BK$ 增长，而 $t_{\mathrm{load}}$ 随 $BK(BM+BN)$ 增长；但 tile 越大，共享内存与寄存器占用越高，又会压低 occupancy，形成本单元后面要讨论的权衡。

### 异步拷贝：cp.async 与 TMA

Ampere 引入的 `cp.async`（底层为 LDGSTS 类指令）让每个线程发起从全局内存到共享内存的异步拷贝，数据不经过寄存器；配合 commit/wait 组，可以在等待上一批拷贝的同时继续计算。它的优点是粒度灵活（常见 4/8/16 B）、可以逐元素处理掩码与边界、对不规则形状友好；缺点是每个线程都要算地址、发指令、处理谓词，指令开销和寄存器压力仍由线程承担。

Hopper 起的 TMA（Tensor Memory Accelerator）则是独立的异步搬运引擎：主机端先创建 tensor map 描述张量形状、步长与 tile 盒（box），内核中由一个被选中的线程发起一次 bulk 拷贝，把一维到五维的 tile 在全局内存与共享内存之间搬运（也支持同一 cluster 内不同 block 的共享内存之间搬运）。TMA 自动生成地址、处理越界填充与 swizzle，完成事件通过 mbarrier 通知；同一 cluster 中的多个 CTA 还可以用 TMA multicast 让一次读取服务多份共享内存。代价是描述符准备、对齐与 tile 形状约束，以及较小的拷贝未必摊得平启动与同步开销。2026 年的一项面向工作负载的刻画研究也强调，TMA 的收益依赖 tile 大小、访问模式与流水组织，不能简单理解为“Hopper 上凡拷贝必用 TMA”（[TMA 工作负载刻画](source:tma-characterization-2026)，预印本/工作坊，2026）。

| 维度 | `cp.async`（Ampere 起） | TMA（Hopper，CC 9.0 起） |
| --- | --- | --- |
| 发起方式 | 每线程发起元素级异步拷贝 | 单线程用 tensor map 发起整块 bulk 拷贝 |
| 粒度与维数 | 4/8/16 B，逐元素/逐地址 | 二维到五维 tile，按 box 与 swizzle 搬运 |
| 地址与边界 | 线程计算地址，显式掩码 | 硬件按描述符生成地址，支持越界填充 |
| 完成机制 | commit/wait group | mbarrier 到达/事务计数 |
| 额外能力 | 灵活，适合小/不规则拷贝 | 支持 cluster multicast、共享内存间搬运 |
| 主要成本 | 指令与寄存器开销 | 描述符设置、对齐约束、流水设计复杂度 |
| 适用场景 | Ampere、不规则形状、小粒度 | Hopper/Blackwell 上大而规则的 tile 与多级流水 |

### thread block cluster、warp specialization 与 persistent kernel

**thread block cluster** 是 Hopper 新增的一级协作层次。cluster 中的多个 block 会被协同调度到同一个 GPC，能够通过分布式共享内存（DSMEM）读写彼此共享内存中的地址，并用 cluster 级屏障同步；可移植的最大 cluster 大小为 8，H100 可在显式 opt-in 后使用 16。它解决的是“单个 block 的共享内存装不下，但又不值得走 HBM”的问题：例如把同一份权重 tile 通过 TMA multicast 送到多个 block，或用 DSMEM 做跨 block 的部分和归约。代价是 cluster 会占用连续 SM 资源，cluster 越大，可同时驻留的 block 数越少，调度灵活性下降；跨 block 的 DSMEM 访问还需要注意 32 字节对齐与合并。

**warp specialization**（warp 专门化）把不同 warp 或 warpgroup 分派为不同角色：生产者 warp 只负责用 TMA/`cp.async` 发拷贝并推进 mbarrier，消费者 warp 等待数据就绪后发 Tensor Core 矩阵指令，另有 warp 处理 softmax 或 epilogue。这样就不必让整个 block 在每次数据交接时一起停在 `__syncthreads()`，加载、计算、收尾可以并行推进。Hopper 上还可配合 warpgroup 级寄存器重分配，把寄存器从生产者让给消费者。它的代价是代码复杂度、寄存器预算切分、mbarrier 相位配对一旦出错就会死锁；此外只有在流水确实存在可重叠的搬运与计算时才值得，否则只是把简单 kernel 复杂化。

**persistent kernel** 指让 grid 的 block 数不超过可同时驻留的规模（例如 SM 数乘每 SM 常驻 block 数），每个 block 循环处理多个 tile，常用原子计数器动态领取任务。它减少 block 的反复创建销毁与调度开销，并允许把上一个 tile 的 epilogue 与下一个 tile 的 prologue 重叠、把权重保留在共享内存或寄存器中跨 tile 复用；在负载不均时，动态领取还能缓解慢 block 造成的尾效应。代价是原子操作、循环状态与工作分配带来的开销，以及比普通“一 tile 一 block”写法更难调优。一个常见的量化指标是波次利用率：若共有 $N_{\mathrm{tile}}$ 个 tile、每批可同时执行 $C$ 个，则波次数为 $\lceil N_{\mathrm{tile}}/C\rceil$，尾波利用率为 $N_{\mathrm{tile}}/(\lceil N_{\mathrm{tile}}/C\rceil\cdot C)$。当 $N_{\mathrm{tile}}$ 很小或不能被 $C$ 整除时，普通 grid 的尾波会显著浪费算力；persistent 加动态领取可以改善，但不能凭空创造并发度。

### occupancy、寄存器与局部内存

每 SM 可驻留 warp 数同时受多个上限约束。以寄存器为例，每个 warp 需要 $32r$ 个寄存器，于是寄存器允许的常驻 warp 数为

$$
W_{\mathrm{reg}}=\left\lfloor\frac{R_{\mathrm{SM}}}{32r}\right\rfloor,\qquad
W=\min\!\left(W_{\mathrm{reg}},\ \left\lfloor\frac{S_{\mathrm{SM}}}{S_{\mathrm{block}}}\right\rfloor W_b,\
\left\lfloor\frac{T_{\max}}{B}\right\rfloor W_b,\ 64\right),
$$

occupancy 为 $W/64$（上限仍需按实际 block 调度粒度取整）。以 Hopper 的 $R_{\mathrm{SM}}=65{,}536$、$T_{\max}=2{,}048$ 为例：

| 每线程寄存器 $r$ | 每 warp 寄存器 | 寄存器允许 warp 数 | 若 block 为 256 线程（8 warp） | occupancy |
| ---: | ---: | ---: | --- | ---: |
| 32 | 1,024 | 64 | 8 个 block | 100% |
| 64 | 2,048 | 32 | 4 个 block | 50% |
| 128 | 4,096 | 16 | 2 个 block | 25% |
| 255 | 8,160 | 8 | 1 个 block | 12.5% |

寄存器不够时，编译器会把一些值溢出（spill）到 local memory。local memory 逻辑上是线程私有的，但物理上位于全局内存空间，经过 L1/L2 缓存；一次溢出至少带来一次写和一次读，若在循环体内反复发生，流量会乘以循环次数。例如每个线程溢出 8 个 32 位寄存器、一个 SM 上驻留 2,048 个线程，则每次经过该区域约产生 $8\times4\times2\times 2048=131{,}072$ B 的额外读写。可以用 `__launch_bounds__`（指定每 block 线程数与最小常驻 block 数）或编译器的寄存器上限限制每线程寄存器数来换取 occupancy，但这正是权衡：限制到 64 寄存器可能让 occupancy 从 25% 升到 50%，也可能把原本的寄存器计算变成溢出访存。是否值得必须结合剖析数据判断，不能只看 occupancy 数字。

除了合并访存与寄存器，共享内存的 bank conflict 也会把“片上很快”变成串行：共享内存通常按 32 个 bank、每 bank 4 字节组织，若一个 warp 的线程访问同一个 bank 的不同地址（例如步长 32 个 `float`），会发生 32 路冲突并串行化；把行宽填充到 33 或使用 swizzle 布局可以打散。这个细节与合并访存是两类不同的访存问题：前者发生在共享内存，后者发生在全局内存。

## 算法、伪代码与复杂度

下面给出一个双缓冲的分块 GEMM 骨架。真实实现会用 TMA 或 `cp.async`、warp specialization 与更复杂的 epilogue，但控制流与数据复用关系相同。

```text
输入: A[M×K], B[K×N], 块大小 BM, BN, BK, 流水级数 S ≥ 2
输出: C[M×N]
grid: (ceil(M/BM), ceil(N/BN)); block: 负责一个 BM×BN 的输出 tile
1  分配共享内存 A_s[S][BM×BK], B_s[S][BK×BN]
2  发起第 0 块 A、B 的异步加载到 stage 0，并记录完成事件
3  for k = 0 to K/BK - 1:
4      if k + S - 1 < K/BK:
5          发起第 k+S-1 块的异步加载到 stage (k+S-1) mod S
6      等待第 k 块加载完成（mbarrier 或 cp.async.wait_group）
7      块内同步，确保本阶段 tile 对所有消费者可见
8      从共享内存读 A_s、B_s，执行 Tensor Core MMA，累加到寄存器 tile
9      通知生产者该 stage 可复用
10 把寄存器累加结果写回 C 的对应 tile（可在写回前做 bias/激活融合）
```

该骨架的时间由计算与访存两部分组成：总浮点运算量为 $2MNK$；若不计 L2 复用，grid 读取 A 的总量约为 $(N/BN)\,M K b$、读取 B 的总量约为 $(M/BM)\,K N b$，再加输出 $MNb$；共享内存占用为 $S\cdot b\,BK\,(BM+BN)$，每个 block 的寄存器里还要容纳 $BM\times BN$ 个 FP32 累加器（若由 256 个线程分担，则每线程 $BM\cdot BN/256$ 个累加器）。时间下界为

$$
T_{\mathrm{lower}}=\max\!\left(\frac{2MNK}{P_{\mathrm{eff}}},\ \frac{V_{\mathrm{HBM}}}{B_{\mathrm{eff}}}\right),
$$

其中 $P_{\mathrm{eff}}$ 与 $B_{\mathrm{eff}}$ 是实际可达算力与带宽，而不是标称峰值。内核启动本身还有一次性的 CPU 发射与驱动开销；当单次 kernel 只有几微秒时，这部分会进入端到端时间，但本单元只指出其存在，decode 场景下的图捕获与启动优化留给 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)。

## 手算示例

### 示例一：跨步、步长与对齐

设一个 warp 的 32 个线程各读一个 `float`（4 B），基地址按 128 B 对齐，线程 $\ell$ 读下标 $\ell s$ 的元素。按上面的扇区公式：

| 步长 $s$（字） | 触及扇区数 $N_{\mathrm{sector}}$ | 实际搬运 | 有用字节 | 事务效率 $E$ |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 4 | 128 B | 128 B | 100% |
| 2 | 8 | 256 B | 128 B | 50% |
| 4 | 16 | 512 B | 128 B | 25% |
| 8 | 32 | 1,024 B | 128 B | 12.5% |
| 32 | 32 | 1,024 B | 128 B | 12.5% |

若基地址偏移 16 B，32 个连续 `float` 落在 5 个扇区上，实际搬运 160 B，效率降为 80%。这说明“线程访问连续”还不够，起止地址与缓存行边界的相对位置也会决定扇区数；实践中通过让线程在 warp 内按 `threadIdx.x` 步长 1 访问、使用 16 字节向量化以及对齐数组起始地址，把效率拉回 100%。同时，若一个 warp 只用到 AoS 结构体的一个字段，虽然按结构体整体算字节利用率是 100%，按有用字段算是 25%，应改用 SoA 或把字段打包进向量。

### 示例二：寄存器、共享内存与 occupancy 的联合限制

仍以 Hopper 的 65,536 寄存器/SM、2,048 线程/SM、228 KiB 共享内存/SM 为参数，取 block 为 256 线程（8 warp）、每 block 使用 40 KiB 共享内存、每线程 64 个寄存器。寄存器约束给出 $W_{\mathrm{reg}}=\lfloor 65536/(32\times64)\rfloor=32$ 个 warp，即 4 个 block；共享内存约束给出 $\lfloor 228/40\rfloor=5$ 个 block；线程约束给出 $2048/256=8$ 个 block。因此最终只能驻留 4 个 block，即 32 个 warp，occupancy 为 $32/64=50\%$。若把每线程寄存器降到 32，则共享内存成为瓶颈：$\lfloor 228/40\rfloor=5$ 个 block，即 40 个 warp，occupancy 为 62.5%。这说明提高 occupancy 的最有效手段不一定是继续降寄存器，而可能是降低共享内存占用或减小 tile。

再看把寄存器压到 64 的代价。假设某个 kernel 原本自然需要 72 个寄存器，现在由 `__launch_bounds__` 限制到 64，编译器把 8 个值溢出到 local memory。每个线程额外 32 B 写加 32 B 读；一个 block 256 线程即 16 KiB 额外流量，4 个 block 共 64 KiB。若这段代码在 $K$ 循环里每次迭代都执行，额外流量为 $64\ \text{KiB}\times (K/BK)$。当 $K/BK=64$ 时就是 4 MiB/SM 的额外访存，足以把原本接近带宽上限的 kernel 拉慢。因此必须在目标形状上用 profiler 比较“occupancy 提升”与“溢出流量”的净值。

### 示例三：Little 定律与在途请求

要在 3 TB/s 的带宽下掩盖约 500 ns 的 HBM 延迟，全卡需要保持在途的数据量为

$$
B_{\mathrm{inflight}}=3\times10^{12}\ \mathrm{B/s}\times 500\times10^{-9}\ \mathrm{s}=1.5\times10^{6}\ \mathrm{B}\approx 1.43\ \mathrm{MiB}.
$$

若 H100 SXM 有 132 个 SM，平均每 SM 约 $1.5\times10^6/132\approx 11.4$ KiB 在途；每个 warp 一次 128 B 的合并加载，需要约 $11{,}400/128\approx 89$ 个并发 warp 级请求。一个 SM 最多 64 个 warp，因此每个 warp 平均要维持约 1.4 个独立的 128 B 请求，通常依靠展开循环、软件流水与独立加载来提高每 warp 的请求级并行（ILP）。这也解释了为什么单纯“多开 warp”不一定够：若每个 warp 都在等同一个依赖链，64 个 warp 也凑不出足够多的在途字节。

## 变体、对比与权衡

| 机制 | 主要目的 | 关键前提 | 代价与失效条件 |
| --- | --- | --- | --- |
| 共享内存分块 + 双缓冲 | 让 tile 在片上复用，隐藏 HBM 延迟 | tile 形状规则、能放进共享内存 | 共享内存占用压低 occupancy；bank conflict；同步过密 |
| `cp.async` | Ampere 上把全局到共享的拷贝与计算重叠 | 线程可计算地址、粒度较小 | 每线程指令与寄存器开销；不规则模式需掩码 |
| TMA | 用独立引擎搬运大 tile，释放线程 | Hopper/Blackwell、描述符与对齐满足 | 描述符准备、固定 box、小拷贝收益有限 |
| thread block cluster | 跨 block 共享共享内存、multicast 权重 | CC 9.0、grid 与 cluster 大小匹配 | 占用连续 SM、降低调度灵活性；DSMEM 访问需对齐 |
| warp specialization | 让加载、MMA、epilogue 由不同 warp 并行 | 有可重叠的异步阶段与 mbarrier | 寄存器切分复杂、死锁风险、简单 kernel 无收益 |
| persistent kernel | 减少 block 启停与尾波，跨 tile 流水 | tile 数多、能在 block 内循环 | 动态领取的原子开销、负载不均、调试复杂 |

选择时先问三个问题：这个 kernel 当前受算力、带宽还是延迟限制？数据在片上能复用几次、需要多大 tile？硬件代际与编译目标是否支持对应指令？如果 kernel 已经由大 tile 的 Tensor Core 主导，优先保证流水与寄存器，而不是继续堆 occupancy；如果 kernel 是小 tile、访存不规则的 elementwise 或归约，合并访存与减少同步通常比 TMA、cluster 更直接。cluster 和 warp specialization 不是免费的“高级模式”，它们把 problem mapping 的决策从编译器/硬件转移给了开发者。

## 常见误区、反例与失效条件

1. **“occupancy 越高越快。”** occupancy 只衡量驻留 warp 比例，不衡量每个 warp 的有效工作。一个 $128\times256$ 大 tile 的 GEMM 可能只有 1 个 block/SM（8 warp，12.5% occupancy），却因为每个 warp 有 128 个独立累加器、指令级并行高而接近峰值；反过来，一个 100% occupancy 的逐元素 kernel 若每个线程都跨步读取，仍可能只用到 12.5% 的带宽。判断依据是时间线与硬件计数器，不是 occupancy 单一数字。

2. **“访存合并就是让地址连续。”** 连续只是条件之一：还要考虑基地址对齐、扇区粒度、每线程实际使用的字节与向量化宽度。示例一里偏移 16 B 就让效率从 100% 降到 80%；AoS 只读一个字段时，即使整个结构体连续，有效字节效率也只有 25%。

3. **“共享内存越大、流水级数越多越好。”** 每 block 共享内存增加会直接减少可驻留 block 数；超过静态 48 KiB 还需要显式 opt-in，H100 单 block 上限为 227 KiB，但一个 block 占满共享内存时 SM 上只剩 1 个 block。流水级数增加同样占用共享内存，而 $t_{\mathrm{load}}$ 本来就可能大于 $t_{\mathrm{compute}}$，多加级数不能创造带宽。

4. **“TMA 一定比 `cp.async` 快。”** TMA 适合大而规则的 tile、需要 multicast 或多级流水；对小 tile、动态形状、掩码不规则或描述符准备成本无法摊平的场景，`cp.async` 或普通加载可能更简单也更快。2026 年的工作负载刻画研究给出的结论就是收益依负载而定（[TMA 工作负载刻画](source:tma-characterization-2026)）。

5. **“寄存器溢出只是略慢。”** 溢出会走到 local memory，并可能在循环中反复读写；它挤占 L1/L2 带宽、增加延迟，还会因地址计算带来额外指令。对于已经接近带宽上限的 kernel，少量溢出就可能造成明显退化；反之，若 kernel 是算力受限且寄存器确实不够，强行压低寄存器也会破坏 ILP。

6. **“cluster 就是更大的 block。”** cluster 不共享寄存器，也不自动同步；它只提供协同调度与 DSMEM 访问，必须显式使用 cluster 屏障/`mapa` 一类的共享内存映射。cluster 大小超过可移植上限（8）需要设备 opt-in（H100 可到 16），并且 cluster 越大，调度器可放置的 block 组合越少，尾波与占用可能变差。

7. **“warp specialization 就是写几个 `if` 分支。”** 不同 warp 走不同分支本身不构成专门化；真正的专门化需要异步数据交接、mbarrier 相位、角色间的寄存器分配与退出约定。若生产者与消费者的屏障相位不匹配，kernel 会挂起；若某个角色成为瓶颈（例如 epilogue 太重），整体吞吐反而低于所有 warp 一起干活。

## 2024 年后的前沿与开放问题

2024 年以后，CUDA 内核工程的重心从“手写线程与共享内存”进一步转向“异步单元、片上布局与可组合抽象”。以下工作都标明了证据类型，结论均以其论文/文档条件为准：

- **Hopper 微基准**（[Hopper 微基准](source:hopper-bench-2024)，预印本，2024）：系统测量 Hopper、Ada、Ampere 的延迟与吞吐，并专门测试 Hopper 的 DPX 指令、分布式共享内存与 FP8 Tensor Core。它提醒读者，厂商规格与真实可达吞吐之间存在差距，DSMEM 的带宽也取决于 cluster 大小与访问模式。
- **TMA 适用边界**（[TMA 工作负载刻画](source:tma-characterization-2026)，预印本/工作坊，2026）：在 Hopper 上从工作负载出发分析 TMA 何时带来收益、何时不如普通拷贝。它把“是否使用 TMA”从信仰问题变成依赖 tile、访问模式与流水组织的问题。
- **CUDA Tile 与块级抽象**（[CUDA Tile 评测](source:cuda-tile-2026)，预印本，2026）：CUDA 13.3 起提供 `cuda.tile` 的 Python 与 C++ 块级接口，把 TMA 与 Tensor Core 映射封装为 tile 操作；该文在 Hopper/Blackwell 上评测其性能与可编程性。它与 Triton、CuTe/ThunderKittens 的关系是当前讨论的热点：更高层抽象能否在保持可移植性的同时逼近手写内核。
- **CuTe 布局代数**（[CuTe 布局表示与代数](source:cute-2026)，预印本，2026）与 **ThunderKittens**（[ThunderKittens](source:thunderkittens-2024)，预印本，2024）：两者都把 Tensor Core 的 tile、布局与流水作为一等抽象，服务 Hopper/Blackwell 内核开发。前者强调 layout 的代数表示，后者提供 tile 级 CUDA DSL。
- **Blackwell 调优指南与 PTX ISA**（[Blackwell 调优指南](source:blackwell-tuning-guide)，官方文档，2026；[PTX ISA](source:ptx-isa)，官方文档，2026）：`tcgen05`、Tensor Memory（TMEM）、2-CTA MMA 与 `mxf8f6f4`/`mxf4`/`mxf4nvf4` 等指令把异步、协作与块缩放推进到新的编程模型；这既是性能机会，也提高了内核正确性与可移植性门槛。

开放问题（尚无定论）：如何自动生成或编译出与手写相当的 warp-specialized 流水？cluster/DSMEM 与 persistent kernel 的调度策略能否由编译器可靠选择？Ampere 的 `cp.async`、Hopper 的 TMA、Blackwell 的 TMEM/2-CTA 之间能否有一套统一且高性能的块级抽象？在动态形状、稀疏访问与多租户环境下，静态调优的 tile/occupancy 如何自适应？这些问题与 [计算图与编译器](topic:sys.hw.compilers)、[自动化内核生成与优化](topic:sys.hw.autokernel) 两个主题直接交汇。

## 自测与面试追问

下面 5 道题从概念、估算、排错到系统设计逐步深入，用于自测，不是企业面试原题。

**1. 概念：grid、block、warp 与共享内存各自解决什么问题？** grid 把问题拆成可独立调度的 block；block 内的线程可协作，通过共享内存交换 tile 并用块内屏障同步；warp 是 32 线程的硬件调度与访存合并单位；共享内存是软件管理的高速暂存，用于让 tile 被多次复用，而不是自动缓存。块间默认无法访问彼此的共享内存，cluster 是 Hopper 起提供的受限例外。

**2. 计算：一个 warp 的 32 个线程读取 `float` 数组，步长 $s=3$，基地址按 128 B 对齐，实际搬运多少字节、效率多少？** $N_{\mathrm{sector}}=\min(32,4\times3)=12$ 个扇区，$12\times32=384$ B；有用 128 B，效率 $128/384\approx 33.3\%$。若改为步长 1 则 4 个扇区、128 B、100%。

**3. 计算：某 SM 有 65,536 个寄存器、上限 2,048 线程；一个 256 线程的 block 每线程需要 96 个寄存器，最多驻留几个 block、occupancy 多少？** 每 warp 需 $96\times32=3{,}072$ 个寄存器，$\lfloor 65{,}536/3{,}072\rfloor=21$ 个 warp；256 线程为 8 warp，只能放 2 个完整 block（16 warp，按 block 分配取整后为 16 warp），occupancy 约 $16/64=25\%$。实际数值还会受寄存器分配粒度与每 SM block 数限制，需要查 occupancy 计算器或剖析器确认。

**4. 诊断：一个 kernel 的 occupancy 达到 100%，但实测带宽只有峰值的 25%，可能有哪些原因？** 首先查合并访存（跨步/未对齐/每个线程只用一个字段导致扇区浪费）；其次查共享内存 bank conflict 与同步等待；再看指令开销是否过高（地址计算、分支、标量加载）、每个线程是否缺乏独立加载（ILP 不足，Little 定律下在途字节不够）、写回是否造成额外读写、L2 是否成为瓶颈；最后确认 block 映射是否导致某些 SM 空闲或尾波严重。仅凭 occupancy 无法下结论。

**5. 设计：什么情况下你会用 TMA、cluster、warp specialization 和 persistent kernel？各举一个场景。** TMA：Hopper/Blackwell 上大而规则的 GEMM/注意力 tile，需要多级流水与低指令开销；cluster：多个 block 需要共享同一权重 tile（TMA multicast）或做 DSMEM 归约；warp specialization：加载、MMA、softmax 可以并行推进、需要把不同角色解耦的长流水注意力内核；persistent kernel：tile 数多且负载可能不均，或希望跨 tile 复用权重、减少启停和尾波。若负载很小、形状动态、寄存器/共享内存已经很紧，这些机制的收益可能为负。

**6. 估算：在 3 TB/s、300 TFLOP/s 的假设下，一个 4096×4096×4096 FP16 GEMM 的最小 HBM 流量与算力时间是多少？** FLOPs 约 $1.374\times10^{11}$，算力时间约 $0.458$ ms；若 A、B 各读一次、C 写一次，流量约 $3\times 4096^2\times2=100.66$ MB（96 MiB），带宽时间约 33.6 µs，算术强度约 $1.37\times10^{11}/1.0066\times10^8\approx 1{,}365$ FLOP/B，远高于拐点，因此必须做分块复用，否则实际流量会按 tile 重复次数放大。

## 参考资料

- [CUDA C++ Programming Guide](source:cuda-guide)：官方文档（2025）；线程层次、共享内存与 local memory、合并访存、thread block cluster、异步拷贝与 pipelines、CUDA Graphs。
- [NVIDIA Hopper Tuning Guide](source:hopper-tuning-guide)：官方文档（2026，v13.5）；H100 的共享内存 228 KiB、寄存器与 block 上限、thread block cluster、TMA、HBM3 带宽口径。
- [MIT 6.172 Performance Engineering](source:mit-6172)：课程（2018）；缓存、局部性、并行与性能工程方法，适合作为访存与优化的系统训练。
- [Hopper 微基准](source:hopper-bench-2024)：预印本（2024）；Hopper 的延迟/吞吐、FP8、DSMEM 与 DPX 的实测刻画。
- [TMA 工作负载刻画](source:tma-characterization-2026)：预印本/工作坊（2026）；TMA 的适用边界与工作负载条件。
- [PTX ISA](source:ptx-isa)：官方文档（2026）；`tcgen05`、Tensor Memory 与块缩放指令语义。

## 覆盖检查与边界

本单元覆盖了知识数据中的全部要点：① kernel launch 的 grid/block 维度映射数据分块，以及 block 内同步与共享内存协作；② 合并访存、32 个请求落在 128 字节缓存行/扇区与访存事务效率的推导和手算；③ 共享内存分块配双缓冲、Ampere `cp.async` 与 Hopper TMA 的区别与适用条件，以及 thread block cluster、warp specialization、persistent kernel 的协同；④ occupancy 与寄存器溢出的权衡及手算；⑤ 合并访存、共享内存分块与异步拷贝隐藏 HBM 延迟的机制。边界：Triton 的块级映射与编译流水在 [Triton 块级编程](unit:sys.hw.kernels.triton)；在线 softmax、反向重计算和 IO 复杂度由 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) 推导；逐元素链、归一化与 GEMM epilogue 的融合归 [算子融合与推理内核](unit:sys.hw.kernels.fusion)；自回归推理的 paged KV、split-KV、低精度 KV 与图捕获见 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)。SM、Tensor Core、Roofline 的基础定义归 [GPU 架构与性能模型](topic:sys.hw.gpu)，本单元不重复展开；耗时剖析与计数器解读归 [性能剖析、基准与能耗](topic:sys.hw.measure) 与 [Nsight 剖析](unit:sys.hw.measure.nsight)。
