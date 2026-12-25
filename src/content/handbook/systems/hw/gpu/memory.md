---
uid: sys.hw.gpu.memory
kind: unit
title: "寄存器、共享内存与 HBM 层次"
description: "从线程私有寄存器、block 共享内存与 L1 到 L2 和 HBM，推导容量、带宽与延迟的层级约束，并用手算说明 bank 冲突、分块复用与算术强度如何决定算子是否撞上内存墙。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

2024 年 Gholami 等在 IEEE Micro 发表的 [AI and Memory Wall](source:ai-memory-wall) 用多年 GPU 规格统计指出：峰值算力的增长速度明显快于显存带宽，导致越来越多深度学习算子落在“带宽不够”而不是“算力不够”的一侧。最直接的现象是：同一个 7B 模型在 H100 上做单序列自回归解码，FP16 权重（参数量 × 2 B）约 14 GB，按 3.35 TB/s 的标称 HBM 带宽计算，每生成一个 token 至少要 4.2 ms；而对应的矩阵向量乘只有约 14 GFLOP，按 989 TFLOPS 的 Tensor Core 峰值只需约 0.014 ms。差了两个数量级，瓶颈显然不在计算单元。

GPU 的存储层次不是“一个缓存加一块显存”，而是五级分工：线程私有、速度最快的**寄存器文件**；block 内线程共享、可显式分块的**共享内存与 L1**；全 GPU 共享的 **L2**；以及容量大、延迟数百周期的 **HBM**。算子能跑多快，取决于它能否通过分块把数据复用留在片上，使每从 HBM 搬运一字节所支撑的浮点运算数（算术强度）足够高。

学完本单元，你应能：

1. 画出 GPU 存储层次，说清各层的容量、带宽、延迟、作用域与管理方式，以及 A100、H100、H200、B200 的显存规格口径。
2. 由寄存器配额计算每线程寄存器数对可驻留 warp 数的影响，解释“寄存器压力”如何直接压低 occupancy。
3. 推导共享内存 bank 冲突的冲突度公式，解释 stride 与 padding 为什么有效。
4. 推导分块 GEMM 的 HBM 流量与算术强度关系 $I = T/b$，并判断一个 GEMM 或访存受限算子是否撞上内存墙。
5. 用小例子复算 HBM 在途字节数、分块流量与 bank 冲突周期，识别常见单位与口径错误。

## 先修与直觉

先修是 [SM 与线程执行模型](unit:sys.hw.gpu.sm) 中的 warp、occupancy 与访存合并模型，以及 [操作系统](topic:fnd.eng.os) 中的内存层次与缓存概念；张量形状与矩阵乘的约定见 [神经网络与反向传播](topic:fnd.dl.architecture)，矩阵乘的硬件单元见 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)。

把 GPU 想成一个仓库系统：**HBM 是远郊大仓库**，容量以十 GB 计、货车（HBM 总线）带宽以 TB/s 计，但来回一趟要几百周期；**L2 是城市中转站**，几十 MB，全 GPU 共用；**共享内存是车间里的工作台**，每 SM 一两百 KB，由同一个 block 的线程共同摆放物料；**寄存器是工人手边的口袋**，每 SM 只有 256 KB，按线程私有分配。一次计算要反复用的数据，如果每次都去大仓库取，货车再快也不够用；正确做法是先用货车把一块物料搬到工作台，再由工作台反复供给各工人。

这个直觉有两个边界。第一，**数据不会自动待在片上**：共享内存与寄存器都没有硬件缓存替换策略，是否复用、复用多少由 kernel 的分块方式与编译器分配决定；放不下就会溢出到本地内存（local memory），物理上仍在 HBM/L2 中，只是被 L1 缓存。第二，**仓库带宽与工作台带宽差一个数量级以上**：即使货车满载，工作台拿不到料，或者工作台被工人互相踩脚（bank 冲突），吞吐同样上不去。

## 定义、符号与硬件规格

**定义（存储层次与作用域）。** 寄存器对线程私有，由编译器分配；共享内存（shared memory）在 CUDA 中通过 `__shared__` 或动态共享内存显式申请，由同一 block 的线程共享，容量按 block 与 SM 双重受限；L1 与共享内存通常共享同一块 SMEM/L1 物理存储（carveout 可配置）；L2 全 GPU 共享；HBM 是显存。

**符号。** 记 $C$ 为容量（Byte），$B$ 为带宽（Byte/s），$L_{\text{mem}}$ 为访问延迟（周期），$b$ 为单个元素的字节数（FP16/BF16 为 2，FP32 为 4），$T$ 为分块边长，$I$ 为算术强度（FLOP/Byte）。吞吐与延迟的近似关系为

$$
\text{所需在途字节} \;\approx\; B_{\text{HBM}} \times L_{\text{mem}}.
$$

**存储层次表（以 A100 80GB 与 H100 SXM 80GB 为代表）。**

| 层次 | 作用域 | 典型容量（A100 / H100） | 典型延迟量级 | 管理方式 |
| --- | --- | --- | --- | --- |
| 寄存器 | 线程私有 | 256 KB / SM（65,536 个 32 位） | 约 1 周期（无冲突） | 编译器分配，按 warp 对齐 |
| 共享内存 + L1 | block 内共享 | 164 KB / 228 KB 每 SM | 约 20–30 周期 | 显式申请或缓存；可配置 carveout |
| L2 | 全 GPU | 40 MB / 50 MB | 约百周期量级 | 硬件缓存 |
| HBM | 全 GPU | 40–80 GB / 80 GB | 数百周期 | 显存分配器 |

**HBM 规格表（厂商标称口径）。** 下表为整卡显存容量与峰值带宽（非互连带宽）；带宽不受精度/稀疏影响，但算力峰值会变，因此不能脱离精度直接相除。数据依据 [CUDA C++ Programming Guide](source:cuda-guide)、[AI and Memory Wall](source:ai-memory-wall)、[Blackwell 架构页](source:blackwell-blog) 与 [Hopper 调优指南](source:hopper-tuning-guide)。

| GPU | 显存类型与容量 | 标称峰值带宽 | 说明 |
| --- | --- | --- | --- |
| A100 40GB | HBM2，40 GB | 1,555 GB/s | 40GB 版本 |
| A100 80GB SXM | HBM2e，80 GB | 2,039 GB/s | 80GB PCIe 版本约 1,935 GB/s |
| H100 SXM | HBM3，80 GB | 3.35 TB/s | H100 PCIe 版本约 2.0 TB/s |
| H200 | HBM3e，141 GB | 4.8 TB/s | 6 栈 HBM3e，容量翻倍 |
| B200（按 DGX B200 每卡折算） | HBM3e，约 180 GB | 约 8 TB/s | DGX B200 页面 8 卡共 1,440 GB、64 TB/s |

A100 常被笼统写成“约 1.5–2.0 TB/s”，这是 40GB（1,555 GB/s）与 80GB（1,935–2,039 GB/s）两个版本的区间；定量估算必须选具体版本。H200 与 H100 算力相同，差异只在显存容量与带宽。

## 存储层次的机制与带宽、延迟推导

### 寄存器文件：容量与占用率的直接交换

每 SM 65,536 个 32 位寄存器等于 256 KB，这是 SM 内最快也最昂贵的存储。一个 block 的寄存器需求是 $R_t \cdot T_b$，因此可驻留 warp 数受

$$
w_{\text{reg}} = \left\lfloor \frac{R_{\text{SM}}}{32\,R_t} \right\rfloor, \qquad
\text{occupancy}_{\text{reg}} = \frac{w_{\text{reg}}}{64}
$$

约束（其他配额不成为瓶颈时）。NVIDIA 通常以 warp 为单位按 256 个寄存器对齐分配，因此每线程 40 个寄存器实际按 $40 \times 32 = 1{,}280 \to 1{,}536$ 个/warp 计，与 48 寄存器/warp 同档（42 warp）。表 1 给出了按该粒度对齐后仅受寄存器约束的驻留 warp 上限。

| 每线程寄存器 $R_t$ | 可驻留 warp 上限 | 对应 occupancy | 典型场景 |
| ---: | ---: | ---: | --- |
| 32 | 64 | 100% | 轻量 elementwise、部分 GEMM 配置 |
| 40 | 42 | 65.6% | 中等 ILP 内核（与 48 同档） |
| 48 | 42 | 65.6% | 带较多中间量的融合内核 |
| 64 | 32 | 50% | 每线程处理多个输出元素 |
| 96 | 21 | 32.8% | 展开较多的 GEMM/attention |
| 128 | 16 | 25% | 大 tile、高 ILP |

核心张力：**寄存器越多，每线程可保留的中间结果与独立访存越多（ILP 越高），但可驻留 warp 越少**。`--maxrregcount` 或 `__launch_bounds__` 就是在二者间取舍；寄存器不够而溢出（spill）时变量进入 local memory，每次访问都经过 L1/L2。

### 共享内存、bank 结构与冲突推导

共享内存按 32 个 **bank** 组织，每个 bank 每周期可服务 4 字节（32 位）访问，合计每周期 128 字节。若一个 warp 的 32 个线程在同一周期访问同一 bank 的**不同地址**，硬件把访问串行化为多拍，称为 **bank conflict**；若访问的是同一地址，则触发广播（broadcast），不产生冲突。

设线程 $i$ 访问以 4 字节元素计数的地址 $\text{addr}_i$（第 $i$ 个元素），其 bank 号为

$$
\text{bank}(i) = \left( \text{addr}_i \right) \bmod 32.
$$

当 32 个线程按固定步长 $s$（以 4 字节元素计）访问时，$\text{addr}_i = i\,s + c$，bank 号循环周期为 $32 / \gcd(s, 32)$，因此每个 bank 平均被 $g = \gcd(s, 32)$ 个线程命中，冲深度为

$$
\text{conflict\_degree} = \gcd(s, 32),
\qquad
\text{有效带宽} = \frac{128\ \text{B/周期}}{\gcd(s, 32)}.
$$

步长 $s = 32$ 时 32 个线程全部落到同一 bank，串行 32 拍，带宽降至 4 B/周期；把行宽从 32 补到 33（padding）后 $\gcd(33,32) = 1$，冲突消失——这就是 GEMM 共享内存 tile 常写成 `[BK][TM+1]` 的原因。8/16 字节向量访存会拆成多个 4 字节 phase，冲突分析要按 phase 进行。

### HBM 与“在途字节”下界

HBM 通过 3D 堆叠的 DRAM die 与硅通孔（TSV）提供很宽的接口：H100 用 5 栈 HBM3 得到 80 GB 与 3.35 TB/s（每栈 16 GB、约 670 GB/s）；H200 改为 6 栈 HBM3e，标称 141 GB 与 4.8 TB/s（每栈约 24 GB、约 800 GB/s）。访问延迟仍在数百周期量级，明显高于 L2 与共享内存。

由吞吐与延迟关系，要让内存总线持续工作，全 GPU 必须保持

$$
N_{\text{inflight}} \ge B_{\text{HBM}} \cdot L_{\text{mem}}
$$

字节的在途请求。以 H100 的 $B = 3.35$ TB/s、$L_{\text{mem}} = 400$ ns 计算，$N_{\text{inflight}} \ge 1.34$ MB，分摊到 132 个 SM 约 10.2 KB。若每个 warp 只有一笔 128 字节未完成加载，64 个 warp 只能提供 $64 \times 128 = 8$ KB，不足以填满；延迟取 600 ns 时每 SM 需 15.2 KB。这就是高带宽 kernel 既要高 occupancy、又要每线程多路独立加载与异步拷贝的原因。

### 分块复用与算术强度

**定义（算术强度）。** 对一次算子执行，记浮点运算数为 $\text{FLOPs}$，从某一级存储（通常指 HBM）搬运的字节数为 $\text{Bytes}$，则

$$
I = \frac{\text{FLOPs}}{\text{Bytes}} \quad [\text{FLOP/Byte}].
$$

$I$ 越高，单位 HBM 流量支撑的计算越多，越可能受算力而非带宽限制；完整的 Roofline 拐点与算子分类见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)，本单元只推导 $I$ 如何由分块与存储层次决定。

考虑一个 $M \times K$ 乘 $K \times N$ 的 GEMM，$C = AB$。其浮点运算量为

$$
\text{FLOPs} = 2 M N K
$$

（乘与加各计 1 FLOP，等价于 $MNK$ 次 FMA）。若没有片上复用，每个输出元素都要读长度为 $K$ 的 A 行与 B 列，流量为 $MNK$ 量级的数倍；分块后每个 block 负责 $T_M \times T_N$ 的输出 tile，沿 $K$ 方向每次处理 $B_K$，每个 tile 需从 HBM 读 $T_M K$ 个 A 元素与 $K T_N$ 个 B 元素，全网格有 $(M/T_M)(N/T_N)$ 个 tile，于是（忽略 L2 复用）

$$
\text{Bytes}_{\text{HBM}} \approx b \cdot \frac{M N}{T_M T_N}\left(T_M K + K T_N\right)
= b\,M N K\left(\frac{1}{T_N} + \frac{1}{T_M}\right).
$$

代入 $I = 2MNK / \text{Bytes}_{\text{HBM}}$，取 $T_M = T_N = T$ 得

$$
I \approx \frac{2MNK}{2b\,MNK/T} = \frac{T}{b}.
$$

**在方阵、方 tile 且无 L2 复用的理想模型下，BF16 GEMM 的算术强度约等于以元素计的 tile 边长**（$b=2$ 时 $I = T/2$）。tile 从 $128$ 增到 $256$，$I$ 从 64 翻到 128 FLOP/Byte；要超过 H100 FP16 拐点（约 295 FLOP/Byte）理论上 $T$ 需约 590，超过单 block 的共享内存与寄存器容量——真实高性能 GEMM 依赖 L2 复用、TMA multicast 与流水线放大有效 tile。

## 算法伪代码与复杂度

下面给出带共享内存分块与双缓冲的 GEMM 骨架，展示“搬运—复用—计算”的循环结构；真实实现还会加入向量化访存、swizzle 与 bank 冲突消除。

```text
输入: A[M×K], B[K×N] (BF16), 输出 C[M×N] (FP32)
      分块 TM, TN, BK；共享内存 As[2][TM][BK], Bs[2][TN][BK] (双缓冲)
输出: C
1  for each (m0, n0) tile in grid:            # 共 (M/TM)·(N/TN) 个 block
2      acc[TM][TN] ← 0 in registers
3      预取 stage 0: As[0] ← A[m0:m0+TM, 0:BK]
4                  Bs[0] ← B[0:BK, n0:n0+TN]
5      for k0 = 0; k0 < K; k0 += BK:
6          stage ← (k0 / BK) mod 2
7          等待 stage 数据就绪 (mbarrier / cp.async wait)
8          若还有下一块: 预取下一 stage 到 1-stage
9          for k in 0..BK-1:
10             for i in 0..TM-1, j in 0..TN-1:
11                 acc[i][j] += As[stage][i][k] · Bs[stage][j][k]
12         同步，确保 stage 可被复用
13     C[m0:m0+TM, n0:n0+TN] ← acc
复杂度: 时间 2MNK 次 FMA；HBM 字节 ≈ b·MNK·(1/TM + 1/TN)；
        共享内存 ≈ 2b·(TM + TN)·BK·2(双缓冲) 字节；
        寄存器 acc 需 TM·TN 个 FP32 累加器（按线程分摊）。
```

由伪代码第 11 行可见，共享内存中的每个元素被复用 $T_N$ 或 $T_M$ 次，这正对应 $I \propto T$ 的来源；双缓冲把“等待 HBM”与“计算当前 stage”重叠，是第 3 节在途字节要求在软件上的实现。至于每个 block 的共享内存需求，用 $T_M = T_N = 128$、$B_K = 16$、双缓冲估算：$(128 \times 16 + 128 \times 16) \times 2\ \text{B} \times 2 \approx 16$ KB，在 H100 的 228 KB/SM 上可以放多个 block 或加深流水。

## 手算示例

### 手算 1：寄存器配额与可驻留 warp

在 A100 上，某内核每线程使用 64 个寄存器、block 大小 256 线程（8 warp）、每 block 16 KB 共享内存：

- 寄存器：$65{,}536 / (64 \times 32) = 32$ 个 warp 上限（若按 256 寄存器/warp 对齐，$64 \times 32 = 2{,}048$ 正好是 2,048，已是 256 的倍数）；
- 每 block 8 个 warp、需 $64 \times 256 = 16{,}384$ 个寄存器，$\lfloor 65{,}536 / 16{,}384 \rfloor = 4$ 个 block；
- 共享内存：$\lfloor 164/16 \rfloor = 10$ 个 block；线程槽：$\lfloor 2{,}048/256 \rfloor = 8$ 个 block；
- 取最小值得 4 个 block，即 32 个 warp，occupancy $= 50\%$。

若把每线程寄存器降到 40 个，按对齐后 1,536 个/warp，8 warp 需 12,288 个，$\lfloor 65{,}536/12{,}288 \rfloor = 5$ 个 block，occupancy 升到 $5 \times 8 / 64 = 62.5\%$；这 12.5 个百分点就是寄存器换 ILP 的临界点。

### 手算 2：4096 阶 BF16 GEMM 的分块流量

取 $M = N = K = 4{,}096$，BF16（$b = 2$）。则

$$
\text{FLOPs} = 2 \times 4096^3 = 1.374 \times 10^{11}.
$$

- tile $T = 128$：$\text{Bytes} = M N K \cdot (1/T_M + 1/T_N) \cdot b = 4096^3 \times (2/128) \times 2 = 2.147 \times 10^9$ B（约 2.15 GB，按十进制）；$I = 137.4/2.147 = 64$ FLOP/Byte。在 H100 上，带宽时间 $2.147/3350 = 0.64$ ms，算力时间 $137.4\text{ GFLOP}/989\text{ TFLOPS} = 0.139$ ms，按此模型是带宽受限。
- tile $T = 256$：字节减半为 1.074 GB，$I = 128$ FLOP/Byte，带宽时间 0.32 ms，仍是算力时间的 2.3 倍。
- 若 $T$ 能等效到 590（依赖 L2 复用、cluster multicast 或更大 tile），$I$ 达到 H100 拐点；实际库函数在 4096 阶上通常能跑到算力峰的 70% 以上，说明 L2 与流水线把等效 tile 放大了。

该模型忽略 L2 命中、激活写回与 epilogue，只用于解释分块为何提高算术强度，不是对库函数性能的预测。

## 对比与权衡

| 复用手段 | 能复用哪一级 | 容量/代价 | 适用条件 |
| --- | --- | --- | --- |
| 寄存器分块 | 线程内重复使用的 A/B 元素 | 每 SM 256 KB；受 $R_t$ 限制 occupancy | 小 tile、每线程多输出元素、ILP 高 |
| 共享内存分块 | block 内线程共享的 A/B tile | 每 SM 164–228 KB；需同步与避免 bank 冲突 | 中等 tile、大矩阵乘、卷积 |
| L2 复用 | 多个 block 共享的权重或激活 | 40–50 MB，不可显式控制 | 多 block 访问同一数据，如权重固定的推理层 |
| TMA multicast（Hopper+） | cluster 内多个 CTA 共享一次读取 | 需 cluster 与 mbarrier；占用共享内存 | 多个 CTA 消费同一 B tile 的 GEMM |
| 重计算 | 用计算换显存（不存中间激活） | 增加 FLOPs | 激活显存超过容量、算力有余时 |

存储层次的选择本质上是三类资源的三角交换：**容量（占多少片上存储）、带宽（每周期能搬多少）、算力（多花多少指令）**。寄存器分块省共享内存带宽但吃寄存器；共享内存分块提高复用但要同步、占 SMEM；L2 与 TMA multicast 不改变单 block 内的数据流，只提高跨 block 的复用效率。不存在“总是最优”的层次，必须按 tile 形状、SM 资源与工作集大小算一遍。

## 常见误区、反例与失效边界

1. **误区：显存容量够放模型就不会 OOM/变慢。** 容量与带宽是两个约束：7B 模型 BF16 约 14 GB 权重能放进 80 GB HBM，但单序列 decode 仍受约 4.2 ms/token 的权重带宽下界约束（KV 还会继续增加每步读取量）；长上下文的 KV cache 同时吃容量与带宽，容量够也可能因带宽不足而慢。
2. **误区：共享内存申请得越多越好。** 共享内存与 L1 共享物理存储，且大 SMEM 会减少可驻留 block 数；A100 上每 block 用 80 KB 时每 SM 只能驻留 2 个 block，occupancy 可能从 62.5% 掉到 25%，若复用收益抵不过延迟隐藏损失，性能反而下降。
3. **误区：HBM 标称带宽一定能跑满。** 标称值是理想流式访问下的峰值；非合并访存、读写比例、刷新与地址分布都会打折。微基准实测通常低于标称值，[Hopper 微基准](source:hopper-bench-2024) 等工作的价值正是给出可达带宽与延迟。估算时宜按标称值的 70%–90% 做工程预期，并用实测校准。
4. **误区：寄存器溢出只是“稍微慢一点”。** spill 的变量进入 local memory，每次读写走 L1/L2/HBM；如果 spill 发生在内层循环，访存流量可能翻倍，还会把 L1 里原本可复用的数据挤掉，导致带宽与 occupancy 双重恶化。
5. **误区：bank 冲突只与 FP32 有关，或者“同地址也冲突”。** 任何 4 字节访问都按 bank 分析，64 位/128 位访问拆成多个 phase；同一地址的访问是广播，不冲突。冲突度公式只适用于步长固定的规则访问，不规则索引（如稀疏 gather）可能比规则步长更差。
6. **误区：把 GB 当 GiB、把 GB/s 当 Gb/s。** H100 的 3.35 TB/s 是十进制 $3.35 \times 10^{12}$ B/s；模型权重用 GiB 计时需除以 $2^{30} = 1.0737 \times 10^9$。8 Gb/s 的链路只有 1 GB/s。单位混用会带来 7.4% 或 8 倍的误差。

**失效条件：** 共享内存超过 48 KB 静态上限需动态共享内存 opt-in；L2 对超出容量且无局部性的工作集几乎无效；跨 HBM 栈访问不保证均匀延迟；读多写少算子还需计入 HBM 读写调度与 ECC 开销。

## 2024 年后的前沿与开放问题

[AI and Memory Wall](source:ai-memory-wall)（2024，同行评议，IEEE Micro）把内存墙从个案总结为趋势：它统计了多代 GPU 的算力与带宽，指出带宽增长落后于算力，且大模型推理的瓶颈从 FLOPs 转向权重与 KV cache 的搬运；文章据此讨论了压缩、量化与更好利用片上存储的路线，但并未给出适用于所有硬件的普适结论。Luo 等的 [Hopper 微基准工作](source:hopper-bench-2024)（2024，预印本，arXiv:2402.13499）用微基准实测 H100 的 HBM、L2 与共享内存吞吐/延迟，说明厂商峰值与可达值之间存在系统性差距，是做工程校准的重要一手数据。NVIDIA 的 [Blackwell 架构页](source:blackwell-blog)（2026 官方页面）把 B200 单卡 HBM3e 带宽推到约 8 TB/s（DGX B200 8 卡 64 TB/s），比 H100 SXM 的 3.35 TB/s 高约 2.4 倍。

开放问题：① HBM4 与更高堆叠层数继续推高容量与带宽，但功耗与散热约束下“带宽能否追上算力”仍存疑；② 带宽受限的 decode 与长上下文注意力中，HBM 容量（KV cache）与带宽（权重/KV 搬运）如何联合优化，量化到 FP8/FP4 后误差与带宽收益如何权衡（格式见 [低精度数值格式与训练数值](topic:sys.hw.precision)）；③ 编译器能否自动选择最佳 tile 与流水深度；④ 双 die 封装下 HBM 访问的局部性如何影响分块与放置。这些问题与 [KV Cache 与自回归解码](topic:sys.inf.kv)、[存储层次与数据供给](topic:sys.hw.storage) 直接相关。

## 自测与面试追问

以下是 3 道由定义到诊断的自测题，并非企业真题。

**1. 概念：为什么 GPU 把寄存器与共享内存做得这么小，而不像 CPU 那样配大容量 L3？** GPU 用大量线程的并行性而非单线程缓存命中率来隐藏延迟；把面积花在更多 SM、寄存器与共享内存上，让每个线程的计算更少依赖缓存。大容量缓存对吞吐的帮助不如把数据显式分块放在片上，且共享内存可被程序精确控制复用。

**2. 计算：A100 上每线程 48 个寄存器、block 256 线程、每 block 20 KB 共享内存，occupancy 多少？** 寄存器 $\lfloor 65{,}536/(48 \times 256) \rfloor = 5$ 个 block；共享内存 $\lfloor 164/20 \rfloor = 8$；线程槽 8；取 5 个 block，即 40 个 warp，occupancy $= 40/64 = 62.5\%$。

**3. 计算：H100 3.35 TB/s、HBM 延迟 500 ns，需要多少在途字节？64 个 warp 各一笔 128 B 加载够吗？** 在途字节 $= 3.35 \times 10^{12} \times 500 \times 10^{-9} = 1.675$ MB；132 个 SM 平均约 12.7 KB/SM。64 warp × 128 B = 8 KB $< 12.7$ KB，不够；需要每 warp 两笔以上独立加载，或提高 L2/共享内存命中。

## 参考资料

- [CUDA C++ Programming Guide](source:cuda-guide)：官方文档（2025）；存储层次、共享内存、寄存器与 occupancy。
- [AI and Memory Wall](source:ai-memory-wall)：同行评议（IEEE Micro，2024）；算力—带宽差距与内存墙分析。
- [Hopper 微基准论文](source:hopper-bench-2024)：预印本（arXiv:2402.13499，2024）；H100 存储层次实测。
- [NVIDIA Hopper Tuning Guide](source:hopper-tuning-guide)：官方文档（2026）；HBM3、L2 与共享内存调优。
- [NVIDIA Blackwell Architecture](source:blackwell-blog)：官方架构页（2026）；B200 HBM3e 容量与带宽口径。

## 覆盖检查与边界

本单元覆盖 `sys.hw.gpu.memory` 的全部 4 个要点：① 每 SM 约 64K 个 32 位寄存器是线程私有最快的存储，用量决定可驻留 warp 数（寄存器配额公式与表 1）；② 共享内存由 block 内线程共享、可显式分块复用、需避免 bank conflict（冲突推导与 padding）；③ HBM 容量大、延迟数百周期，以及 A100 1.5–2.0 TB/s、H100 SXM 3.35 TB/s、H200 4.8 TB/s、B200 约 8 TB/s/GPU 的分代规格（规格表与在途字节推导）；④ 算术强度决定是否受内存墙约束（$I = T/b$ 推导与手算 2）。

边界划分：warp 调度、occupancy 与合并访存分析在 [SM 与线程执行模型](unit:sys.hw.gpu.sm)；Roofline 拐点与 decode/attention 瓶颈见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)；Tensor Core 指令见 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)；TMA、mbarrier、cluster 与 multicast 在 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)；FP8/FP4 数值格式属于 [低精度数值格式与训练数值](topic:sys.hw.precision)。
