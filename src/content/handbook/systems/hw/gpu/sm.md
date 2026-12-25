---
uid: sys.hw.gpu.sm
kind: unit
title: "SM 与线程执行模型"
description: "从 SIMT 执行、warp 调度、occupancy 与寄存器/共享内存配额出发，解释 GPU 如何用大量常驻线程隐藏长延迟，并推导分支分化、访存合并与网格尾部效应下的实际吞吐。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个常见的诊断场景是：同一个长度 4096 的矩阵乘，在 A100 上官方库能跑到 80% 峰值，手写内核却只有 35%；把每个线程的寄存器从 40 个压到 32 个、让 occupancy 从 62.5% 升到 100% 以后，速度反而更慢。原因往往是没有分清哪些资源决定**能驻留多少线程**、哪些机制决定**这些线程能否在等待访存时继续发射指令**。

流式多处理器（Streaming Multiprocessor，SM）是 NVIDIA GPU 的调度与执行单元。一个 kernel 启动后，线程按 block 分配到各 SM；每个 block 内的线程再按 32 个一组组成 warp，由 SM 内的 warp 调度器逐周期选择就绪 warp 发射同一条指令。这解释了 GPU 与 CPU 的根本差异：CPU 用大缓存与乱序执行压低单线程延迟，GPU 用大量常驻 warp 在等待 HBM 时切换到别的 warp，以提高**总吞吐**而非单线程速度。

学完本单元，你应能：

1. 说清 grid、block、warp、thread 的层级映射，以及 block 如何被分配到 SM、warp 如何被调度器选择。
2. 用寄存器、共享内存、线程槽与 block 槽四类配额计算驻留 block 数与 occupancy，并解释为什么高 occupancy 不必然更快。
3. 推导 SIMT 分支分化的指令代价，区分“warp 内分化”与“warp 间独立分支”。
4. 计算不同访存步长下的 32 字节 sector 事务数与合并效率，说明延迟隐藏不能替代带宽效率。
5. 估算网格波次与尾部效应，理解 warp 粒度（NVIDIA 32、AMD 64）与 Hopper thread block cluster 对调度的影响。

## 先修与直觉

先修包括 [操作系统](topic:fnd.eng.os) 中的线程、调度与虚拟内存概念，以及 [神经网络与反向传播](topic:fnd.dl.architecture) 中矩阵乘与张量形状的约定；如果对 CUDA 的线程索引还不熟，可先读 [CUDA 与线程映射](unit:sys.hw.kernels.cuda)，本单元之后的存储层次见 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)，矩阵单元见 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)。

直觉上，把一个 SM 想成有 4 张工作台（warp 调度器）的车间：**线程**是拥有寄存器槽位的工人；**warp** 是 32 名工人组成的施工队，同一时刻只能做同一个动作（同一条指令），但每人处理不同数据；**block** 是被整体派给某个车间的施工队集合，共享一块白板（共享内存）并在同步点集合；**网格**是全部待完成的施工队，按波次（wave）依次进场。

这个直觉有一个关键边界：工人多并不意味着产出高。若 32 人必须做不同的动作（分支分化），只能排队分头执行；若 32 人每人各取一个零件而不是一趟搬一整箱（非合并访存），仓库门口会被无效搬运塞满。反过来，即使 100% occupancy，只要取货请求超过仓库带宽，车间仍然空转。

## 定义、符号与硬件假设

**定义（线程层级）。** CUDA 中一个 kernel 由 grid 描述，grid 划分为若干个 block，每个 block 含 $T_b$ 个线程；线程用三维索引 $(x,y,z)$ 标识。$T_b$ 必须是 32 的整数倍才不浪费 lane，NVIDIA 硬件以 32 个线程为一个 **warp**（AMD 称为 wavefront，宽 64），block 内 warp 数 $w_b = T_b/32$。同一 warp 的 32 个线程在每条指令上共享程序计数器，用 32 位 **active mask** 记录当前哪些 lane 有效；分支分化时，不同路径的线程集合被依次激活。

**定义（SM 与调度器）。** 一个 SM 包含 4 个处理分区（processing block），每个分区有独立的 warp 调度器、指令发射槽与执行单元。调度器每周期从本分区驻留的 warp 中选一个“就绪” warp 发射一条指令，因此单 SM 的理论发射上限是每周期 4 条 warp 指令。调度器不依赖大容量分支预测器，而是依靠足够多的就绪 warp 与编译器静态调度来掩盖延迟。

**符号。** 本文用 $R_{\text{SM}}$ 表示每 SM 的 32 位寄存器总数（A100/H100 为 65,536，即 256 KB），$R_t$ 为每线程寄存器数，$S_{\text{SM}}$ 与 $S_b$ 分别为每 SM 与每 block 的共享内存（KB），$L$ 为 HBM 访存延迟（约 400–600 周期）；每 SM 上限记作 $T_{\max}=2{,}048$ 个线程、$W_{\max}=64$ 个 warp、$B_{\max}=32$ 个 block，$w_b=T_b/32$。

**硬件配置假设。** 本文数值以 NVIDIA A100 SXM 80GB 与 H100 SXM 80GB 为例：两者每 SM 都有 4 个调度器、64 个 warp（2,048 线程）、65,536 个 32 位寄存器；A100 为 108 个 SM、共享内存 164 KB/SM、L2 40 MB，H100 为 132 个 SM、228 KB/SM、L2 50 MB（厂商规格，见 [CUDA C++ Programming Guide](source:cuda-guide) 与 [Hopper 微基准](source:hopper-bench-2024)）。实际可用资源受编译选项、驱动预留（每 block 约 1 KB）与架构差异影响，应以设备属性查询为准。

## SIMT 执行与分支分化机制

SIMT（Single Instruction, Multiple Threads）的名字点明了核心约束：**一条指令、多个线程、同一程序位置**。对没有控制流的直线代码，32 个 lane 同时执行同一条指令、各自读写自己的寄存器与数据，吞吐是标量执行的 32 倍；代价是控制流必须被“翻译”成 warp 级掩码序列。

设一个 warp 进入分支，根据数据条件分成 $p$ 条不相交路径，第 $j$ 条路径上有 $k_j$ 个活动 lane，$\sum_j k_j = 32$。硬件按编译器给出的重汇聚点依次执行每条被走到的路径，对第 $j$ 条路径用掩码只激活那 $k_j$ 个 lane。于是该分支段的 warp 指令数为各路径指令数之和，而不是最大值；若各路径都含 $m$ 条指令，则总发射量为 $p m$，**lane 有效利用率**为

$$
\eta_{\text{div}} = \frac{\sum_{j=1}^{p} k_j}{p \cdot 32} = \frac{1}{p}.
$$

例如 16 个线程走 `if` 分支、另外 16 个走 `else`，$p=2$，利用率为 50%：两条路径的 32 个 lane 槽里各只有 16 个在干活。若某条路径只有一个线程而另一条有 31 个线程，理想情况下仍发射两条路径，lane 利用率同样是 50%；但如果编译器能用谓词（predication）把短分支改为逐 lane 的条件执行，则两条路径的指令数不一定翻倍，代价模型要按实际生成的 SASS 判断。

三个边界值得强调。第一，**只在同一 warp 内**才分化：不同 warp 各有程序计数器，warp 1 走 `if`、warp 2 走 `else` 互不影响。第二，**循环次数不同**也会分化：warp 内 16 个线程循环 10 次、16 个循环 100 次时，循环体被多执行约 100 次而有效工作仅为平均值。第三，warp 内分支条件一致时没有额外代价；缓解手段包括让分支条件在 warp 粒度一致、把数据重排到连续 lane、用 warp shuffle 做 warp 内归约。

## 延迟隐藏与占用率的完整推导

GPU 的 warp 调度器是零开销轮转式切换：当一条指令的源操作数尚未就绪（典型情况是等待 HBM 返回），该 warp 被标记为 stall，调度器立刻换下一个就绪 warp，不需要保存完整线程上下文。因此，延迟隐藏能力取决于 **就绪 warp 的数量 × 每个 warp 可独立发射的指令数**。

### 占用率的资源约束

先求每 SM 能驻留的 block 数。一个 block 需要 $T_b$ 个线程槽、$R_t T_b$ 个寄存器与 $S_b$ KB 共享内存；SM 的资源上限是 $T_{\max}$、$R_{\text{SM}}$、$S_{\text{SM}}$、$B_{\max}$。于是

$$
b_{\text{res}} = \min\!\left(
\left\lfloor \frac{R_{\text{SM}}}{R_t\,T_b} \right\rfloor,\;
\left\lfloor \frac{S_{\text{SM}}}{S_b} \right\rfloor,\;
\left\lfloor \frac{T_{\max}}{T_b} \right\rfloor,\;
B_{\max}
\right),
\qquad
w_{\text{res}} = b_{\text{res}} \cdot \frac{T_b}{32},
$$

其中寄存器通常以 warp 为单位按 256 个寄存器对齐分配（计算时先对 $R_t \cdot 32$ 向上取整到 256 的倍数）。**占用率（occupancy）** 定义为

$$
\text{occupancy} = \frac{w_{\text{res}}}{W_{\max}} = \frac{b_{\text{res}}\,T_b/32}{64}.
$$

### 延迟隐藏需要多少指令级并行

设每个 warp 在两次依赖访存之间能连续发射 $b$ 条彼此独立的指令（包括发起访存与使用结果前的计算），之后必须等待 $L$ 个周期才能继续。一个 warp 的稳态发射率为 $b/(b+L)$ 条指令/周期；每个调度器分区若有 $w_s$ 个驻留 warp，聚合发射需求为

$$
r = \frac{w_s\,b}{b+L}.
$$

调度器每周期最多发射 1 条指令，故要打满发射口需要 $r \ge 1$，即

$$
b \;\ge\; \frac{L}{w_s - 1} \;\approx\; \frac{L}{w_s}.
$$

取 $L = 500$ 周期、每分区满载 $w_s = 16$ 个 warp（即 64 warp/SM），单个 warp 必须能在等待前独立发射约 $500/15 \approx 33$ 条指令，才能让调度器不空转。若编译器每线程只安排 4 条独立指令（例如一次只发一个浮点加载就立刻相加），则

$$
r = \frac{16 \times 4}{4 + 500} \approx 0.127,
$$

即调度器约 87% 的周期在空等——这正是“occupancy 已经 100%，却只跑到 13% 吞吐”的机制来源。应对手段是增加每 SM 的 warp 数、增加单 warp 的独立指令数（展开、每线程多元素、软件流水），或用异步拷贝（`cp.async`、TMA）解耦搬运与计算（见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)）。

### 访存合并的 sector 模型

当 warp 发起全局访存时，硬件把 32 个线程的地址合并为若干个 32 字节 **sector** 请求（L1/L2 事务粒度，具体实现随架构略有差异）。设第 $i$ 个线程访问 4 字节元素、地址为 $\text{base} + 4 s i$（元素步长为 $s$），则 32 个线程覆盖的地址跨度为 $4s \times 32$ 字节，需要的 sector 数为

$$
n_{\text{sector}} = \left\lceil \frac{4 \times 32 \times s}{32} \right\rceil = 4s \quad (s \le 8),
$$

而有效字节只有 $32 \times 4 = 128$ B，故合并效率为

$$
\eta_{\text{coal}} = \frac{128}{32\,n_{\text{sector}}} = \frac{1}{s}.
$$

当 $s \ge 8$（每个元素独占一个 sector）时最多需 32 个 sector，效率降到 $128/1024 = 12.5\%$。表 1 对比常见步长（按 4 字节元素计算）。

| 访问模式 | 元素步长 $s$ | 32 线程跨度（B） | 事务 sector 数 | 有效字节 | 合并效率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 连续 float | 1 | 128 | 4 | 128 | 100% |
| 步长 2 | 2 | 256 | 8 | 128 | 50% |
| 步长 4 | 4 | 512 | 16 | 128 | 25% |
| 步长 8 | 8 | 1,024 | 32 | 128 | 12.5% |
| 连续 float4（每线程 16 B） | — | 512 | 16 | 512 | 100% |

两个边界：其一，**延迟隐藏不能替代带宽效率**——HBM 峰值 3.35 TB/s、步长 4 的 float 内核即使调度器一刻不闲，有效吞吐也至多为 $3.35 \times 0.25 = 0.84$ TB/s。其二，**事务数增加会挤占请求队列与 MSHR**，让 L1/L2 更早饱和，非合并访问的实测损失常大于 $1/s$ 的纸面估计。

## 网格映射、波次与尾部效应

grid 的 block 由硬件调度器按轮询方式分给 SM。设 GPU 有 $N_{\text{SM}}$ 个 SM、每 SM 可驻留 $b_{\text{res}}$ 个 block、grid 共有 $B$ 个 block。每个“波次”最多同时执行 $N_{\text{SM}} b_{\text{res}}$ 个 block，所需波次与 block 槽利用率为

$$
\text{waves} = \left\lceil \frac{B}{N_{\text{SM}}\,b_{\text{res}}} \right\rceil,
\qquad
\eta_{\text{wave}} = \frac{B}{\text{waves} \cdot N_{\text{SM}}\,b_{\text{res}}}.
$$

当 $B$ 不能被容量整除时，最后一波只有部分 SM 在工作，称为**尾部效应（tail effect）**。如果 block 的执行时间差异大，尾部效应会更严重：某个 SM 上恰好分到几个慢 block，其他 SM 早早空闲。

### 手算 1：占用率与配额

在 A100（$R_{\text{SM}} = 65{,}536$，$S_{\text{SM}} = 164$ KB，$T_{\max} = 2{,}048$，$B_{\max} = 32$）上启动 block 大小 $T_b = 256$、每线程 40 个寄存器、每 block 32 KB 共享内存的内核：

- 寄存器：$65{,}536 / (40 \times 256) = 6.4 \to 6$ 个 block（按 256 寄存器/warp 对齐后仍为 5 个）；
- 共享内存：$\lfloor 164/32 \rfloor = 5$ 个 block（实际每 block 还要扣约 1 KB 系统保留，按 33 KB 计仍为 4 个）；
- 线程槽：$\lfloor 2{,}048/256 \rfloor = 8$ 个 block；
- 因此 $b_{\text{res}} = \min(5,4,8) = 4$（共享内存受限），$w_{\text{res}} = 4 \times 8 = 32$ 个 warp，occupancy $= 32/64 = 50\%$。可见多出的 1 KB 系统保留把共享内存配额从 5 个 block 压到 4 个 block。

### 手算 2：尾部效应

网格 $B = 1{,}000$ 个 block、每 SM 驻留 2 个 block，在 108 个 SM 的 A100 上：每波容量 216 个 block，波次 $\lceil 1000/216 \rceil = 5$，槽利用率 $1000/1080 = 92.6\%$。若每个 block 执行 2 ms，总时间 10 ms，而理想满载只需 $1000/216 \times 2 = 9.26$ ms，损失 0.74 ms（7.4%）。把 grid 设计成每波容量的整数倍（如 1,080 个 block）可消除尾波；问题规模固定时更常用 **persistent kernel**（启动不超过容量总数的 block，在内部循环领取 tile）或减小 block 尺寸。

## 算法伪代码与复杂度

下面的伪代码把 block 分配、资源配额与每周期 warp 选择串起来；它描述的是硬件调度器的抽象行为，而不是可直接编译的 CUDA 代码。

```text
输入: grid 中 B 个 block；每个 block 参数 (T_b, R_t, S_b)；
      SM 参数 (N_SM, R_SM, S_SM, T_max, W_max, B_max)；访存延迟 L
输出: 各 SM 驻留 block/warp 数，以及每周期发射的 warp（或 idle）

1  for each SM in 0 .. N_SM-1 (轮询领取):
2      b_res ← min( floor(R_SM / (R_t · T_b)),
3                 floor(S_SM / S_b),
4                 floor(T_max / T_b),
5                 B_max )
6      assign up to b_res unassigned blocks to SM
7      warps ← b_res · (T_b / 32)
8      partition warps evenly across 4 schedulers
9      for each cycle:
10         for each scheduler s in 0..3:
11             ready ← warps on s whose operands/memory are ready
12             if ready ≠ empty: issue next instruction of one ready warp (round-robin)
13             else: idle (stall)
14     retire blocks whose threads have all exited; refill from grid

复杂度: 每个 block 的分配判定 O(1)；每周期调度 O(w_s)（w_s ≤ 16）；
        总时间可由 max(发射指令总数 / (4·N_SM), 访存字节 / 带宽) 估计。
```

该模型的时间下界是两条约束的较大者：指令发射下界 $N_{\text{inst}}/(4 N_{\text{SM}})$（周期，假设每周期 4 条 warp 指令且无 stall）与带宽下界 $N_{\text{bytes}}/B_{\text{HBM}}$；真实时间还要乘上依赖 stall、分支分化、合并效率与尾部造成的系数。

## 对比与权衡

四类手段的取舍：**提高 occupancy** 受 $R_{\text{SM}}$、$S_{\text{SM}}$ 与 $W_{\max}$ 限制，压低寄存器会减少 ILP；**每线程 ILP** 用寄存器换独立指令，但降低 occupancy；**异步拷贝**（`cp.async`/TMA）用额外共享内存与多级流水解耦搬运与计算；**warp specialization** 让生产者与消费者分工，收益依赖负载。persistent kernel 主要消除波次与尾部效应，而不是掩盖单次访存延迟。

**warp 粒度。** NVIDIA warp 为 32 线程；AMD CDNA/RDNA 的 wavefront 为 64（部分图形架构为 32），同一段代码在 AMD 上分化粒度更大、占用率也按 wavefront 计数。

**Hopper 起的 thread block cluster。** 从 Hopper（SM90）开始，多个 block 可组成 cluster，由硬件**协同调度到同一个 GPC** 内的不同 SM，并允许通过 distributed shared memory 互相访问与 cluster barrier 同步。对执行模型的影响：cluster 把“block 独立调度”变为“一组 block 同时驻留”，改变 occupancy 与尾部行为；cluster 内可做 TMA multicast；调度保证让 2-CTA MMA 成为可能。细节见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)。

## 常见误区、反例与失效边界

1. **误区：occupancy 越高越快。** 把寄存器从 48 压到 32 往往使每线程可展开的独立指令从 8 条降到 4 条，虽然 occupancy 从 62.5% 升到 100%，但乘积 $w_s b$ 可能下降；一个占用率 50%、每线程 8 路独立访存的内核常能打赢占用率 100%、每线程 1 路访存的内核。应把 occupancy 与 ILP、共享内存用量一起调。
2. **误区：延迟隐藏能弥补带宽浪费。** 只要 warp 都处于就绪态，非合并访存会以相同速率向 L1/L2/HBM 发出更多 sector 请求；HBM 带宽被无效字节占满后，总有效吞吐按 $\eta_{\text{coal}}$ 下降，提高 occupancy 只会更快地把请求队列塞满。
3. **误区：warp 大小处处是 32。** AMD wavefront 为 64，且 CUDA 明确 `warpSize` 不是编译期常量；按 32 硬编码的归约与 shfl 在 64 宽设备上会越界或给出错误结果。
4. **误区：分支分化总是让性能减半。** 只有**同一 warp 内**走不同路径才分化；warp 之间走不同路径互不影响。若分支条件在 warp 内一致（例如按 block 或按行分配数据），或编译器用谓词执行短分支，分化代价可以接近于零。
5. **误区：block 越大（或越小）越好。** block 越大，单 block 的寄存器与共享内存需求越大，可能把驻留 block 数压到 1，同步（`__syncthreads`）的等待也更长、尾波更难填满；block 太小则 $B_{\max}$ 与调度开销成为限制。合理 block 通常是 128–512 线程，并让总线程数是 32 的倍数。
6. **误区：cluster 让 block 共享寄存器或自动加速。** cluster 只提供协同调度、DSMEM 与 multicast 能力，不改变寄存器私有性；过大的 cluster 会降低可调度性，可移植上限为 8 个 block（更大尺寸需查询设备是否支持 opt-in），并非所有 kernel 都受益。

**其他失效条件：** 线程数超过工作量会空转；共享内存超过 48 KB 需动态共享内存与 opt-in；寄存器溢出（spill）会把访问打到 L1/L2/HBM；`__syncthreads` 前后的负载不均会造成部分 warp 等待。

## 2024 年后的前沿与开放问题

本单元的基础模型在 CUDA 文档与并行计算课程中已经稳定（[CUDA C++ Programming Guide](source:cuda-guide) 2025 官方文档；[Stanford CS149](source:cs149-2025) 2025 课程），近年的变化集中在**调度粒度的扩大**与**异步化**。Luo 等的 [Hopper 微基准论文](source:hopper-bench-2024)（2024，预印本，arXiv:2402.13499）对 H100 的 SM、warp 调度、Tensor Core、TMA 与存储层次做了系统实测，表明标称峰值与实测吞吐之间存在差距，单纯依赖 occupancy 无法解释所有算子。NVIDIA 的 [Hopper 架构博客](source:hopper-blog)（2022，工程博客）给出 thread block cluster 的设计动机：把多个 block 协同放到同一 GPC，用 DSMEM 与 multicast 减少重复访存。

开放问题包括：① 在 GPC 局部性、cluster 大小与 occupancy 之间如何自动选择配置，能否由编译器或运行时搜索而不靠人工调参？② 当部分 SM 因功耗封顶而降频时，按周期计数的占用率模型如何修正为按时间/能耗的模型？③ 异构 warp specialization 下生产者与消费者 warp 的配比是否存在可解析规则，还是只能依赖实测？这些问题的工业答案仍依赖具体架构与内核，尚无统一理论。

## 自测与面试追问

以下 4 题按概念、计算与诊断递进，用于自测，并非企业真题。

**1. 概念：为什么 GPU 用大量 warp 而不是大缓存来隐藏 HBM 延迟？** GPU 追求吞吐而非单线程延迟，切换 warp 成本接近零；HBM 延迟数百周期，靠 64 个 warp/SM 轮转可在等待期间继续发射；大缓存只能命中一部分工作集且容量成本高。

**2. 计算：A100 上 block 大小 256、每线程 48 个寄存器、每 block 24 KB 共享内存，驻留 block 数与 occupancy 是多少？** 寄存器 $\lfloor 65{,}536/(48\times256)\rfloor = \lfloor 5.33\rfloor = 5$；共享内存 $\lfloor 164/24\rfloor = 6$；线程槽 $\lfloor 2{,}048/256\rfloor = 8$；取最小值 5 个 block，即 $5\times8=40$ 个 warp，occupancy $= 40/64 = 62.5\%$。

**3. 计算：上述内核中一个 warp 访问 `float a[32]` 但步长为 2（线程 $i$ 访问 `a[2*i]`），合并效率是多少？若改成读取 `float4`（每线程 16 B）连续存放的 32 个元素，效率呢？** 步长 2：32 个线程访问 256 B 跨度，共 8 个 32 B sector，有效 128 B，效率 $128/256 = 50\%$。连续 `float4`：每线程 16 B，32 线程共 512 B 连续，正好 16 个 sector，有效 512 B，效率 100%（前提是基址按 16 B 对齐）。

**4. 诊断：剖析器显示 occupancy 100% 但 warp stall 主要在 “long scoreboard”，为什么？** long scoreboard 表示等待全局内存。occupancy 只保证有 64 个 warp 可切换，但若每个 warp 等待前只能发射很少的独立指令（$b$ 小），按 $r = w_s b/(b+L)$ 调度器仍大量空转。应提高每线程 ILP、使用异步拷贝/双缓冲，或检查非合并访存。

## 参考资料

- [CUDA C++ Programming Guide](source:cuda-guide)：官方文档（2025）；线程层级、SIMT、寄存器与共享内存、occupancy 定义。
- [Hopper 微基准论文](source:hopper-bench-2024)：预印本（arXiv:2402.13499，2024）；H100 的 SM、Tensor Core、TMA 与存储层次实测。
- [NVIDIA Hopper Architecture In-Depth](source:hopper-blog)：工程博客（2022）；thread block cluster、GPC 协同与异步执行的设计动机。
- [Stanford CS149: Parallel Computing](source:cs149-2025)：课程（2025）；GPU 架构、SIMT、访存合并与性能分析的公开讲义。

## 覆盖检查与边界

本单元覆盖 `sys.hw.gpu.sm` 的全部 5 个要点：① 同一 warp 的 32 条线程共享指令流、分支分化串行化路径；② 常驻 warp 隐藏 HBM 长延迟但受寄存器与共享内存配额限制；③ grid/block/warp/thread 层级映射与尾部效应；④ 访存合并决定事务利用率、延迟隐藏不能替代带宽效率；⑤ NVIDIA warp 为 32、AMD wavefront 为 64，Hopper 起 cluster 可协同调度到同一 GPC。

边界划分：存储容量/带宽/延迟、bank conflict 与分块复用属于 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；MMA 指令与吞吐属于 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)；TMA、mbarrier、WGMMA、tcgen05、TMEM 与 2-CTA 属于 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)；CUDA 语法与内核写法属于 [CUDA 与线程映射](unit:sys.hw.kernels.cuda)。
