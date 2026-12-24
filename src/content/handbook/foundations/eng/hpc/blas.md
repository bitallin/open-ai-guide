---
uid: fnd.eng.hpc.blas
kind: unit
title: 向量化、BLAS/LAPACK 与并行分解
description: 从 SIMD 与 BLAS 三级接口出发，推导 GEMM 的分块、打包与微内核方法，比较 LU/QR/Cholesky/SVD 的复杂度与稳定性，并分析线程级与分布式分解的通信代价。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

深度学习框架里一行 `A @ B` 或 `torch.nn.functional.linear`，在 CPU 上调用的是某个 BLAS 的 GEMM，在 GPU 上调用的是高度调优的矩阵乘内核；解线性方程、做最小二乘、算协方差或 SVD，底层大多落到 LAPACK（或其 GPU 对应库）。为什么同样 $2n^3$ 次浮点运算的矩阵乘，手写三循环只能达到峰值算力的百分之几，而厂商 BLAS 能接近峰值？为什么 LAPACK 的 LU、Cholesky、QR 运算量分别是 $\frac23 n^3$、$\frac13 n^3$、$\frac43 n^3$，选择哪一个不只影响速度，还影响误差？当问题扩展到多核与多机时，为什么按行切分在处理器增多后会被通信拖垮？

从历史看，BLAS 规范自 20 世纪 70 年代末建立并不断更新，LAPACK 在 1990 年代出现后把分解与求解统一到 BLAS 上，Goto 与 van de Geijn 2008 年的工作则系统化了 GEMM 的缓存分块与微内核方法。本单元回答“**标准化线性代数内核如何把有限精度、SIMD、缓存与并行组织成可预测的高性能实现**”。学完应能

- 解释 SIMD 向量化、FMA、循环顺序与寄存器分块如何把算力变成有效吞吐，并写出向量化成立的条件；
- 推导 BLAS Level 1/2/3 的运算量、访存量与算术强度，说明为什么只有 Level 3（GEMM）能大规模利用缓存复用；
- 讲清 GEMM 的分块、打包、微内核与 Goto/BLIS 五层循环结构，并估算寄存器与 L1 层的算术强度；
- 给出 LU、Cholesky、QR、SVD 的假设、复杂度、主元/稳定性与适用场景，解释 `info` 与残差检查的意义；
- 比较 SIMD、共享内存线程、GPU 块级与分布式 1D/2D 分解的并行粒度与通信下界，计算一个最小通信量算例。

先修：[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca) 提供分解的数学定义与条件数；[内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory) 提供缓存行、分块与访存模型；[算法与数据结构基础](topic:fnd.eng.algorithms) 提供复杂度记号。**边界：** 矩阵分解的数学性质、最小二乘解的唯一性与谱分析归 [线性代数与矩阵分析](topic:fnd.math.linear)；CUDA/Triton 内核实现、warp/occupancy/共享内存细节归 [GPU 内核与算子](topic:sys.hw.kernels) 与 [GPU 硬件与内存层次](topic:sys.hw.gpu)；跨节点集合通信算法（ring/tree all-reduce 等）的工程实现归 [分布式训练与通信](branch:sys.train)。本单元只讲 BLAS/LAPACK 契约、单机数值实现原理与并行分解的通信代价模型。

## 先修与直觉

把一次矩阵乘想象成流水线工厂：**数据（缓存行）是原料**，**向量寄存器是工位**，**SIMD 车道是同时装配的几条产品线**。若每个工位每次只加工 1 个数字，大部分时间花在搬原料；若把原料按工位需要重新装盒（**打包**），让每条产品线一次处理 4 个或 8 个数（**向量化**），并把多个成品在寄存器里反复复用（**微内核**），同一批原料就能完成更多乘法。LAPACK 则像“标准化装配手册”：它不直接写最优流水线，而是把大量计算组织成对 BLAS-3（GEMM）的调用，让每个硬件厂商只需优化少数内核，算法层保持可移植。

这个直觉有两条边界。第一，SIMD 与分块都不是免费的：打包要搬运数据，寄存器数量有限，块太大会溢出到栈或缓存，块太小则并行度和复用不足；第二，BLAS/LAPACK 的**数值结果不是逐位规范化**的：不同厂商内核的求和顺序、是否使用 FMA、线程数与分块大小不同，最后几位可能不同，尽管接口语义相同。接口规范定义的是“做什么运算”（[BLAS 标准 2002](source:blas-standard-2002)），不是“以哪个括号化顺序做”，这正是数值复现性（参见 [IEEE 754、舍入误差、条件数与数值稳定性](unit:fnd.eng.hpc.floating)）与性能之间的基本张力。

## 严格定义、符号与假设：SIMD、BLAS 三层接口

**记号。** 矩阵 $A\in\mathbb{R}^{m\times k}$、$B\in\mathbb{R}^{k\times n}$、$C\in\mathbb{R}^{m\times n}$，元素字节数为 $s$。BLAS/LAPACK 的参考接口采用**列主序**与参数 `lda`（leading dimension），矩阵乘的语义为

$$
C\leftarrow \alpha\,\mathrm{op}(A)\,\mathrm{op}(B)+\beta\,C,
$$

其中 $\alpha,\beta$ 为标量，$\mathrm{op}\in\{\text{不转置},\text{转置}\}$（复数还为共轭转置）。例：`gemm('N','N',m,n,k,alpha,A,lda,B,ldb,beta,C,ldc)`。$\beta=0$ 时不必读取 $C$ 的初值（允许它未初始化）；$\alpha=0$ 时也不必读取 $A,B$ 的数值。BLAS 不返回错误码（非法参数通常经错误处理回调终止），LAPACK 则通过 `info` 返回：负值表示第几个参数非法，正值表示算法中途遇到数值问题（如奇异或非正定），零表示正常完成（[LAPACK Users' Guide](source:lapack-users-guide-1999)）。

**SIMD 与 FMA。** 单指令多数据（SIMD）把 $W$ 位向量寄存器划分成 $L=W/b$ 条数据车道，对 $b$ 字节类型一次执行 $L$ 个同类运算。常见宽度：128 位（4 个 float 或 2 个 double）、256 位（8 个 float 或 4 个 double）、512 位（16 个 float 或 8 个 double）。**融合乘加**（FMA）在一次运算中完成 $a\times b+c$ 且只舍入一次，按 2 次浮点运算（1 次乘、1 次加）计费。若每个周期每核能发射 $F$ 条 FMA 指令、SIMD 车道数为 $L$、时钟频率为 $f$，忽略开销时理想峰值算力为

$$
P_{\text{simd}} = L\times F\times 2\times f\ \text{flop/s}.
$$

例如 256 位向量、4 条 double 车道、每周期 2 条 FMA、3 GHz，峰值约 $4\times2\times2\times3\times10^9=48\ \text{GFLOP/s}$（每核）；512 位、8 条 double 车道则约 96 GFLOP/s。真实性能还受频率、功耗、加载端口、依赖链与指令混合限制。

**向量化的成立条件。** 一个循环能被编译器可靠地向量化，通常需要：数据在内存中单位步长连续；迭代之间没有妨碍向量化的依赖（或归约能被识别并重排）；没有频繁的、不可谓词化的分支；对齐满足要求或允许非对齐加载；指针不互为别名（可用 `restrict`/显式拷贝表达）。对矩阵乘，微内核把最内层循环写成固定的 $MR\times NR$ 寄存器块，使用连续打包面板，正是为了同时满足这些条件。

**BLAS 三层的定义与算术强度推导。** BLAS 按操作数维度分为三层：Level 1 向量—向量，Level 2 矩阵—向量，Level 3 矩阵—矩阵。设规模参数为 $n$，逐层估算主导浮点运算数 $W$ 与字节数 $Q$：

- **Level 1（AXPY）**：$y\leftarrow\alpha x+y$。运算 $2n$ 次；读写 $x,y$ 约 $3n$ 个元素（读 $x,y$，写 $y$），$Q\approx3ns$。因此
  $$
  I_{\text{L1}}=\frac{2n}{3ns}=\frac{2}{3s}\ \text{flop/byte}.
  $$
- **Level 2（GEMV）**：$y\leftarrow\alpha Ax+\beta y$，$A$ 为 $m\times n$。运算 $2mn$ 次；读 $A$ 的 $mn$ 个元素，加 $x,y$ 的 $n+2m$ 个元素，$Q\approx(mn+n+2m)s$。当 $m,n$ 较大时
  $$
  I_{\text{L2}}\approx\frac{2mn}{mn\,s}=\frac{2}{s}\ \text{flop/byte}.
  $$
  $A$ 的每个元素只参与一次乘法，无论块怎么切，每个元素都只被用一次，因此算术强度是 $O(1)$，无法靠缓存分块改变量级。
- **Level 3（GEMM）**：$C\leftarrow\alpha AB+\beta C$。主导运算 $2mnk$ 次；最少读 $A$、读 $B$、写 $C$ 各一次，约 $(mk+kn+mn)s$ 字节（$\beta\neq0$ 时还需读 $C$，共约 $(mk+kn+2mn)s$）。对 $n\times n$ 方阵，
  $$
  I_{\text{L3}}\approx\frac{2n^3}{3n^2s}=\frac{2n}{3s}\quad(\beta=0),
  \qquad
  I_{\text{L3}}\approx\frac{2n^3}{4n^2s}=\frac{n}{2s}\quad(\beta\neq0).
  $$

结论是：Level 1/2 的算术强度由数据类型决定（double 时约 0.083 与 0.25 flop/byte），远低于现代 CPU 的脊点（通常个位数到数十 flop/byte），因此是**带宽受限**的；Level 3 的算术强度随 $n$ 线性增长，在 $n$ 足够大时可以越过脊点进入**计算受限**区。这是 BLAS-3 成为高性能线性代数基石的根本原因（[Roofline 2009](source:roofline-2009)；形式化的脊点与多级上界见下一单元）。

**表 1：BLAS 三层对比。**

| 层级 | 代表例程 | 操作数维度 | 主导运算量 | 数据量 | 算术强度（double） | 主要瓶颈 |
| --- | --- | --- | --- | --- | --- | --- |
| Level 1 | AXPY、DOT、NRM2、SCAL | 向量—向量 | $O(n)$ | $O(n)$ | $2/(3s)\approx0.08$ flop/byte | DRAM/缓存带宽、延迟 |
| Level 2 | GEMV、GER、SYR2、TRSV | 矩阵—向量 | $O(n^2)$ | $O(n^2)$ | $2/s=0.25$ flop/byte | 带宽、依赖链（TRSV） |
| Level 3 | GEMM、SYRK、TRMM、TRSM | 矩阵—矩阵 | $O(n^3)$ | $O(n^2)$ | $\sim n/(2s)$ 至 $2n/(3s)$ | 大 $n$ 时计算受限；小/瘦矩阵仍访存受限 |

这里的 $2$ 次运算是“乘 + 加”；实际 GEMM 还包含 $\alpha$ 缩放、$\beta C$ 累加等 $O(mn)$ 项，当 $k$ 较大时可忽略。若 $k$ 很小（瘦长矩阵），Level 3 的算术强度会退化到接近 Level 2，这一点在批量小矩阵与 decode 阶段尤其重要。

## 推导与机制：从缓存分块到 Goto/BLIS 微内核

### 1. 为什么要分块、打包与微内核

在 [内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory) 中已经得到：块大小为 $b$ 的矩阵乘，从下一级存储读取的元素数约为 $2n^3/b$，算术强度约 $b/s$；块受缓存容量约束 $3b^2s\le C_{\text{eff}}$。单级 L1 分块在 32 KiB、double 时只能给到 $b=32$、$I\approx4$ flop/byte。要接近峰值，需要同时解决三个问题：

1. **多级复用**：把 L2/L3 也纳入分块层次，使每个矩阵块在更高层被重复使用，而不只是 L1 内复用。
2. **访问连续性**：原始矩阵行跨距大、可能跨页，微内核若直接按列读 $A$ 会触发 TLB 与缓存行浪费；需要把将要反复使用的块**打包**成连续的小面板（panel）。
3. **寄存器级复用与指令级并行**：最内层必须是一个固定的 $MR\times NR$ 小矩阵块，在寄存器里完成 $KC$ 次更新，每次只从 L1 读一小列 $A$ 和一小行 $B$，使加载指令与 FMA 指令达到平衡。

### 2. 微内核寄存器分块的算术强度

设微内核一次处理 $MR\times NR$ 的累加块，沿 $k$ 每次迭代载入 $MR$ 个 $A$ 元素与 $NR$ 个 $B$ 元素，并执行 $MR\times NR$ 次 FMA（$2MR\,NR$ 次浮点运算）。从 L1 到寄存器的字节数为 $(MR+NR)s$，因此寄存器级算术强度为

$$
I_{\text{reg}}
=\frac{2MR\,NR}{(MR+NR)s}
=\frac{2}{s}\cdot\frac{MR\,NR}{MR+NR}.
$$

这是调和平均形式：$MR$ 与 $NR$ 都越大，加载复用越高；但累加器 $MR\cdot NR$ 个数必须能放进向量寄存器。以 256 位向量、16 个向量寄存器（每个含 4 个 double，共 64 个 double 槽位）为例，取 $MR=8$（2 个向量寄存器宽）、$NR=6$，需要 $8\times6=48$ 个 double 累加器，即 12 个向量寄存器，再留 2 个装 $A$ 的列向量、1 个装 $B$ 的广播值，共 15 个，正好放得下；若取 $MR=8,NR=8$，累加器本身就要 16 个向量寄存器，没有空间装输入，必然溢出。此时

$$
I_{\text{reg}}=\frac{2\times8\times6}{(8+6)\times8}
=\frac{96}{112}\approx0.857\ \text{flop/byte}.
$$

若核心目标算力 50 GFLOP/s，所需 L1 读带宽约 $50/0.857\approx58\ \text{GB/s}$，按 3 GHz 约 19 B/周期，处于 L1 可供应范围内；这个估算说明“寄存器分块 + FMA”能在 L1 层面喂饱核心，而更高层则负责把 L2/L3 流量压下来。若换用 512 位、32 个向量寄存器，$MR,NR$ 可以更大，$I_{\text{reg}}$ 随之提高，但寄存器、频率与具体微架构的限制仍决定最优形状。

### 3. Goto/BLIS 五层循环与打包

Goto 与 van de Geijn 在 2008 年系统总结的高性能矩阵乘方法（[Goto & van de Geijn 2008](source:goto-vandegeijn-2008)）把 GEMM 组织为五层循环；BLIS 进一步把框架与微内核分离、暴露可调参数。以 $C=AB$、$A\in\mathbb{R}^{m\times k}$、$B\in\mathbb{R}^{k\times n}$ 为例，外层到内层的逻辑如下（忽略边界与转置，尺寸比例为示意，实际取值由缓存与寄存器容量决定）：

```text
// 五层循环：NC, KC, MC 为缓存分块；NR, MR 为寄存器分块
for jc = 0 .. n step NC:                 // 第 5 层：B 的列面板驻留 L3
  for pc = 0 .. k step KC:               // 第 4 层：k 维分块，便于打包
    pack B[pc:pc+KC, jc:jc+NC] → Bp      // Bp 连续，按 NR 微面板排列，驻留 L3
    for ic = 0 .. m step MC:             // 第 3 层：A 的行面板与 C 块
      pack A[ic:ic+MC, pc:pc+KC] → Ap    // Ap 连续，按 MR 微面板排列，驻留 L2
      for jr = 0 .. NC step NR:          // 第 2 层：C 的列微块
        for ir = 0 .. MC step MR:        // 第 1 层：微内核
          initialize MR×NR accumulators from C (and beta)
          for p = 0 .. KC-1:             // 微内核内部沿 k 归约
            a[0..MR-1] ← Ap 第 p 列的 MR 个值
            b[0..NR-1] ← Bp 第 p 行的 NR 个值
            for i = 0..MR-1, j = 0..NR-1:
              acc[i,j] ← acc[i,j] + a[i] * b[j]   // FMA，向量化展开
          store alpha*acc (+ beta*C) back to C tile
```

**打包的作用。** 微内核要求 $A$ 的 $MR$ 个值连续、$B$ 的 $NR$ 个值连续，且不同微面板在内存中按访问顺序排列。直接把原始矩阵（行/列跨距大、带 `lda` 填充）喂给微内核，会产生跨步加载、TLB 抖动和缓存行浪费；打包把这些小块重排成连续缓冲区，代价是一次额外复制。设外层每次 $pc,jc$ 迭代打包一次 $B$ 面板，则整个 GEMM 中 $B$ 的打包总量约 $kn$ 个元素；$A$ 在每个 $jc$ 迭代都要为各 $ic$ 重新打包，总量约 $mk\cdot(n/NC)$ 个元素。与 $2mnk$ 次浮点运算相比，打包的搬运量为 $O(mkn/NC+kn)$ 个元素，$NC$ 足够大、$n$ 足够大时可被摊薄；但 $NC$ 过大会让 $B$ 面板放不进 L3，因此 $NC,KC,MC$ 是在“缓存容量、打包开销、并行粒度”之间的联合折中。典型的放置是：$B$ 面板适配 L3，$A$ 面板适配 L2，微面板与 $C$ 微块活动于 L1，$MR\times NR$ 累加器留在寄存器；这只是一种典型映射，具体参数由架构决定。

**为什么 LAPACK 依赖 BLAS-3。** 若 LU/QR 等分解逐元素更新尾部矩阵，它们大多是 Level 2 操作，无法突破 $2/s$ 的算术强度上限；LAPACK 的分块算法把“面板分解”（小规模、Level 2）与“尾部更新”（大块矩阵乘，Level 3）分开，使总运算量的绝大部分落在 GEMM 上。块大小 $b$ 增大时，Level 2 面板所占比例按 $O(b/n)$ 下降，剩下的是受 GEMM 峰值支配的 Level 3 更新（[LAPACK Users' Guide](source:lapack-users-guide-1999)）。这也是为什么调用 `getrf`、`geqrf` 等 LAPACK 例程比手写逐元素分解快得多。

<figure class="theory-figure">
<svg viewBox="0 0 680 290" role="img" aria-labelledby="blas-title blas-desc" xmlns="http://www.w3.org/2000/svg">
<title id="blas-title">GEMM 的分块打包与微内核层次</title>
<desc id="blas-desc">从左到右的数据流示意：原始矩阵 A、B、C 在内存中；B 的 KC×NC 面板打包后放入 L3；A 的 MC×KC 面板打包后放入 L2；微内核沿 k 逐步载入 MR 个 A 元素与 NR 个 B 元素，在寄存器中更新 MR×NR 累加块并写回 C。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="16" y="24" width="118" height="62" rx="6" fill="#eef2f6" stroke="#8aa0b3"/>
<text x="34" y="48">内存中的 A, B, C</text><text x="30" y="68">行/列跨距、lda</text>
<rect x="164" y="24" width="122" height="62" rx="6" fill="#dbe7f2" stroke="#3a6ea5"/>
<text x="180" y="46">打包 B 面板</text><text x="180" y="64">KC × NC → L3</text>
<rect x="316" y="24" width="122" height="62" rx="6" fill="#dbe7f2" stroke="#3a6ea5"/>
<text x="332" y="46">打包 A 面板</text><text x="332" y="64">MC × KC → L2</text>
<rect x="468" y="24" width="184" height="62" rx="6" fill="#eee5cf" stroke="#8a6d1f"/>
<text x="484" y="46">微内核 MR × NR</text><text x="484" y="64">L1 → 寄存器累加器</text>
<path d="M134 55 H160" stroke="#586779" stroke-width="2" marker-end="url(#blas-arrow)"/>
<path d="M286 55 H312" stroke="#586779" stroke-width="2" marker-end="url(#blas-arrow)"/>
<path d="M438 55 H464" stroke="#586779" stroke-width="2" marker-end="url(#blas-arrow)"/>
<defs><marker id="blas-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L10 0 z" fill="#586779"/></marker></defs>
<rect x="34" y="126" width="250" height="128" rx="6" fill="#ffffff" stroke="#057465" stroke-width="2"/>
<text x="52" y="150">C 块 MC × NC</text>
<line x1="34" y1="190" x2="284" y2="190" stroke="#057465" stroke-dasharray="4 3"/>
<line x1="138" y1="126" x2="138" y2="254" stroke="#057465" stroke-dasharray="4 3"/>
<rect x="44" y="164" width="62" height="20" fill="#cfe3dd" stroke="#057465"/>
<text x="50" y="179">MR × NR</text>
<text x="64" y="226">每个微块独立更新</text>
<text x="300" y="150">微内核内部沿 p = 0..KC-1：</text>
<text x="300" y="174">载入 MR 个 A 值 + NR 个 B 值</text>
<text x="300" y="198">执行 MR·NR 次 FMA</text>
<text x="300" y="222">I_reg = 2·MR·NR / ((MR+NR)·s)</text>
<text x="300" y="246">累加器必须全部留在寄存器</text>
<text x="34" y="278">外层：NC、KC、MC 决定各层缓存工作集；内层：MR、NR 由向量寄存器数量决定</text>
</g>
</svg>
<figcaption>

图 1：GEMM 的层次化数据流。打包把跨距访问变为连续面板，使微内核能以单位步长向量加载；微内核把 $MR\times NR$ 累加器留在寄存器中，沿 $k$ 维读入少量 $A,B$ 值完成大量 FMA。外层的 $NC,KC,MC$ 管缓存，内层的 $MR,NR$ 管寄存器。

</figcaption>
</figure>

## LAPACK：LU、Cholesky、QR、SVD 的复杂度与稳定性

LAPACK 把线性代数问题组织为“驱动例程（driver）—计算例程（computational）—辅助例程（auxiliary）”三层，提供条件估计、迭代精化与错误处理约定；数值稳定性目标通常是**后向稳定**：计算结果是某个邻近矩阵 $A+\Delta A$ 的精确结果，且 $\|\Delta A\|/\|A\|=O(u)$（[LAPACK Users' Guide](source:lapack-users-guide-1999)；[Higham 2002](source:higham-2002)）。在本模块的数值分析语境下，Trefethen–Bau 与 Demmel 对 QR、SVD 与稳定性有系统推导（[Trefethen & Bau 1997](source:trefethen-bau)；[Demmel 1997](source:demmel-1997)）。

### 1. LU 分解与部分主元

**定义与运算。** 对 $A\in\mathbb{R}^{n\times n}$，LU 分解寻找下三角 $L$（单位对角）与上三角 $U$，使 $PA=LU$，$P$ 为行置换矩阵（部分主元：每步选当前列绝对值最大的行交换到对角位置）。高斯消元第 $k$ 步消去列 $k$ 的下方元素并更新尾部 $(n-k)\times(n-k)$ 子矩阵：更新 $a_{ij}\leftarrow a_{ij}-l_{ik}u_{kj}$ 需要 $2(n-k)^2$ 次浮点运算，加上除法与乘法器；对 $k=1$ 到 $n-1$ 求和：

$$
W_{\text{LU}}
=\sum_{k=1}^{n-1}2(n-k)^2+\text{低阶项}
=\frac{2}{3}n^3+O(n^2).
$$

三角求解 $L y=Pb$、$Ux=y$ 只需约 $2n^2$ 次运算，远小于分解。存储为 $n^2$，可以把 $L,U$ 紧凑存回原矩阵位置。

**稳定性。** 部分主元保证 $|l_{ik}|\le1$，但增长因子

$$
\rho_n=\frac{\max_{i,j}|\tilde a_{ij}|}{\max_{i,j}|a_{ij}|}
$$

可能很大；理论最坏情况可达 $2^{n-1}$（Wilkinson 构造），但随机/实际矩阵上通常很小。后向误差的界包含 $\rho_n u$：$\| \hat L\hat U-PA\|\lesssim \gamma_n \rho_n$ 量级；因此部分主元 LU 在实践中后向稳定，但面对刻意构造的矩阵不能宣称与 $n$ 无关的常数。完整主元可降低增长因子但搜索代价高，通常不值得。

**反例（无主元的危险）。** 取 $A=\begin{pmatrix}\varepsilon&1\\1&1\end{pmatrix}$，$\varepsilon=10^{-8}$，在 binary32（$u\approx6\times10^{-8}$）中不做行交换：第一步乘子 $l_{21}=1/\varepsilon=10^8$，更新得到 $u_{22}=1-10^8$。在 binary32 中 $1-10^8$ 舍入为 $-10^8$（在 $10^8$ 附近间距为 8），原本的 $1$ 完全丢失；中间值放大 $10^8$ 倍，后续回代误差被放大。做部分主元交换两行得到 $\begin{pmatrix}1&1\\\varepsilon&1\end{pmatrix}$，乘子 $\varepsilon$，$u_{22}=1-\varepsilon\approx1$，增长因子约为 1。这个 $2\times2$ 例子说明主元不是形式主义，而是控制增长与抵消的关键。

### 2. Cholesky 分解

若 $A$ 对称正定（SPD），存在下三角 $L$ 使 $A=LL^\top$（或 $U^\top U$）。递推地，第 $k$ 步计算 $l_{kk}=\sqrt{a_{kk}-\sum_{j<k}l_{kj}^2}$ 并更新列，运算量约为 $\frac13 n^3$（约 LU 的一半），存储约为半矩阵。**无主元 Cholesky 对 SPD 矩阵是后向稳定的**，因为不需要消去增长；但若矩阵非正定（或数值上半正定、最小特征值接近舍入水平），开方会出现负数，LAPACK 以 `info=k` 报告第 $k$ 步失败。PSD 奇异矩阵需要用有主元的 $LDL^\top$（如 Bunch–Kaufman）或特征分解，不能直接套 Cholesky。Cholesky 常见于协方差、核矩阵、正态方程的“已良态且正定”情形（如岭回归 $X^\top X+\lambda I$），但正常方程本身会把条件数平方，是否使用它取决于是否已加入正则化与精度需求，见 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)。

### 3. QR 分解

**定义与 Householder 构造。** 对 $A\in\mathbb{R}^{m\times n}$（$m\ge n$），QR 分解 $A=QR$，其中 $Q\in\mathbb{R}^{m\times m}$ 正交、$R\in\mathbb{R}^{m\times n}$ 上三角。Householder 反射矩阵 $H=I-2\frac{vv^\top}{v^\top v}$ 满足 $H^\top=H$、$H^2=I$；对向量 $x$，取 $v=x-\alpha e_1$、$\alpha=-\operatorname{sign}(x_1)\|x\|_2$，可使 $Hx=\alpha e_1$（除第一分量外全部变为零），且避免 $x+\alpha e_1$ 的抵消。逐列应用 Householder 反射把 $A$ 化为 $R$，同时累积 $Q$（或以隐式形式保存反射子）。

**运算量。** 第 $k$ 步处理 $(m-k+1)\times(n-k)$ 的尾部子矩阵，构造与应用反射约 $4(m-k+1)(n-k)$ 次运算；求和得

$$
W_{\text{QR}}=\sum_{k=1}^{n}\bigl(4(m-k+1)(n-k)+O(m)\bigr)
=2mn^2-\frac{2}{3}n^3+O(mn).
$$

对 $m=n$（方阵）为 $\frac43 n^3$，约是 LU 的两倍。**稳定性：** Householder QR 是后向稳定的，$\|\hat Q\hat R-A\|=O(u\|A\|)$，且不放大条件数；用 QR 解最小二乘 $\min_x\|Ax-b\|_2$ 时，先算 $Q^\top b$ 再解上三角 $R\hat x=(Q^\top b)_{1:n}$，避免显式构造 $A^\top A$（后者把条件数平方为 $\kappa(A)^2$）。列主元 QR（`xGEQP3`）可做秩揭示，但秩判定不如 SVD 稳健；若需要最优低秩近似或极小奇异值相关判断，仍应使用 SVD。

### 4. SVD 与对称/非对称特征值

**SVD 计算路径。** 对 $A\in\mathbb{R}^{m\times n}$（$m\ge n$），通常先用 Householder 反射把 $A$ 化为上双对角矩阵 $B$（$A=U_1 B V_1^\top$），代价约 $4mn^2-\frac43 n^3$ 量级；再对双对角矩阵做隐式 QR 迭代或分治法求奇异值（以及奇异向量）。求奇异值的复杂度 $O(mn\min(m,n))$，求完整奇异向量的常数更大；相比 LU/QR，SVD 更昂贵，但给出秩、条件数、伪逆与最优低秩近似，是数值线性代数的“重型工具”（见 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)）。奇异值计算是后向稳定的；奇异向量的精度取决于奇异值间隙：间隙小（簇）时对应子空间仍可稳定，但单个奇异向量的方向对扰动敏感。

**特征值问题。** 对称矩阵先约化为三对角矩阵再 QR/分治，特征值后向稳定，正交特征向量可稳定计算；非对称矩阵用 QR 算法求 Schur 形式，特征值可稳定，但**特征向量**的条件数可能很大（非正规矩阵），即使特征值本身对扰动不敏感。这一区分在判断训练动力学与 Hessian 分析时很重要：不要用非对称矩阵的特征向量条件数外推对称情形的稳定性。

**表 2：四种分解的假设、复杂度、稳定性与用途。**

| 分解 | 假设/输入 | 主导运算量 | 存储 | 稳定性与关键机制 | 典型用途 |
| --- | --- | --- | --- | --- | --- |
| LU（部分主元） | 一般方阵（非奇异） | $\frac23 n^3+O(n^2)$ | $n^2$ | 增长因子 $\rho_n$ 控制后向误差；部分主元保证乘子有界 | 解 $Ax=b$、求逆（较少）、行列式 |
| Cholesky | 对称正定 | $\frac13 n^3$ | 约 $\frac12 n^2$ | 无主元后向稳定；非正定时开头失败 | SPD 系统、协方差/核矩阵、正则化正规方程 |
| QR（Householder） | 任意 $m\times n$，$m\ge n$ | $2mn^2-\frac23 n^3$ | $mn$（含反射子） | 正交变换，后向稳定，不放大条件数 | 最小二乘、正交化、列主元秩揭示 |
| SVD | 任意矩阵 | $O(mn\min(m,n))$（常数较大） | $mn$ 至 $(m+n)\min(m,n)$ | 奇异值后向稳定；向量受间隙影响 | 秩/条件数、伪逆、PCA、低秩近似 |
| 对称特征分解 | 实对称 | $O(n^3)$（三对角化 + QR/分治） | $n^2$ | 实特征值、正交特征向量、后向稳定 | 二次型、谱分析、谱聚类 |
| 非对称特征/Schur | 一般方阵 | $O(n^3)$ QR 算法 | $n^2$ | 特征值可稳定；特征向量可能病态 | 稳定性分析、Markov 链、非正规增长 |

分块实现上，LAPACK 的 `getrf`、`potrf`、`geqrf` 等把分解拆成“面板分解（Level 2）+ 尾部 GEMM 更新（Level 3）”，并采用右看/左看/递归变体降低同步与缓存压力；大矩阵时 GEMM 更新占据主导，性能接近 BLAS-3 峰值；小矩阵或面板部分受延迟与 Level 2 带宽限制。调用 LAPACK 时要检查 `info`，并在病态问题上额外计算残差 $\|b-A\hat x\|/(\|A\|\|\hat x\|)$ 或使用条件估计（`xGECON`）/迭代精化，不能把 `info=0` 当作“解已精确”。

## 并行分解与通信开销

线性代数的并行从内到外分为四层：**指令/数据级**（SIMD 车道与 FMA）、**线程级共享内存**（多核共享 L3/DRAM，按输出块或行/列任务划分）、**块级并行**（GPU 把输出矩阵划分为线程块，块内共享片上存储；实现细节归 GPU 内核主题）、**分布式内存**（按行/列/二维块把矩阵分给不同节点，通过消息或集合通信交换数据）。这里重点给出前两者的代价模型与分布式通信量的推导。

### 1. 共享内存线程

把一个 GEMM 的输出按块划分给 $P$ 个线程：每个线程独立计算 $C$ 的一块，读相应的 $A$ 行面板与 $B$ 列面板。只要块足够大，线程之间没有写冲突，同步开销为零；但所有线程共享 L3 与内存带宽，若总带宽已被占满，再加线程不会线性加速。常见的性能问题包括：线程数超过物理核数导致上下文切换与缓存抖动；把小块任务切得过细导致每个线程的载荷不足；伪共享（不同线程写落在同一缓存行，见 [内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory)）；以及多路 NUMA 上的远端访问。把线程绑定到核、让每个线程处理连续的输出块，通常比“按元素分配”更有效。若应用层已经使用多线程，再调用多线程 BLAS 可能造成线程过度订阅（oversubscription），需要协调 BLAS 线程数。

### 2. 分布式 1D 与 2D 块分解

设 $n\times n$ 的方阵乘，运行在 $P$ 个节点上，每个节点本地存储（快存）可容纳 $M$ 个字，节点间网络带宽为 $\beta_{\text{net}}$（字/秒）、延迟 $\alpha$（秒/消息）。

**1D 行块分解。** 每个节点拥有 $C$ 的 $n/P$ 行（以及 $A$ 对应的 $n/P$ 行），但必须获得完整的 $B$（$n^2$ 个字）。若用广播/全收集，每个节点需要接收约 $n^2$ 个字；总通信量 $O(Pn^2)$。每个节点的计算量为 $2n^3/P$，因此相对网络的算术强度为

$$
I_{\text{net,1D}}
=\frac{2n^3/P}{n^2 s}
=\frac{2n}{Ps}\ \text{flop/byte}.
$$

问题在于：每增加一个节点，计算量降为 $1/P$，但通信量不降，效率随 $P$ 增大迅速恶化。

**2D 块分解。** 把处理器排成 $\sqrt P\times\sqrt P$ 网格（设 $P=g^2$，$g=\sqrt P$，注意 $g$ 不是元素字节数 $s$），每个节点负责 $C$ 的一个 $(n/g)\times(n/g)$ 块，需要 $A$ 的 $n/g$ 行面板（$n^2/g$ 个字）与 $B$ 的 $n/g$ 列面板（$n^2/g$ 个字）。通过沿行/列组的广播（Cannon、SUMMA 等算法）每个节点收发的数据量约为

$$
Q_{\text{proc,2D}}\approx \frac{2n^2}{g}=\frac{2n^2}{\sqrt P}\ \text{words}
= \frac{2n^2 s}{\sqrt P}\ \text{bytes},
$$

总通信量 $O(n^2\sqrt P)$。每个节点的计算量仍为 $2n^3/P$，因此

$$
I_{\text{net,2D}}
=\frac{2n^3/P}{(2n^2/\sqrt P)\,s}
=\frac{n}{\sqrt P\,s}\ \text{flop/byte}.
$$

当 $M\approx n^2/P$（本地快存正好装下每节点的 $A$ 面板加 $B$ 面板的一部分）时，这个量级与 Hong–Kung 型通信下界一致：利用 Loomis–Whitney 不等式可以证明，在快存容量 $M$ 的限制下，$n\times n$ 矩阵乘的总数据移动至少为 $\Omega(n^3/\sqrt M)$ 字；$P$ 个节点、每节点快存 $M$ 的情况下摊到每节点的下界为 $\Omega(n^3/(P\sqrt M))$，而 2D 分块在 $M=n^2/P$ 时达到 $\Theta(n^2/\sqrt P)$ 每节点，$P$ 节点总 $O(n^2\sqrt P)$ 与下界 $n^3/\sqrt M=n^2\sqrt P$ 同阶。通信与计算可通过异步流水重叠，但若计算时间小于通信时间，强扩展效率仍会下降。此外，实际系统还有集合通信的延迟项 $\alpha\log P$、负载不均、拓扑不匹配（环/网格/胖树）与协议开销；具体集合通信实现归 [分布式训练与通信](branch:sys.train)。

**表 3：并行层次与代价。**

| 并行层次 | 粒度 | 通信/同步介质 | 主要代价来源 | 本主题归属 |
| --- | --- | --- | --- | --- |
| SIMD/FMA | 4–16 个元素/指令 | 寄存器内 | 指令吞吐、寄存器端口、依赖链 | 本单元 |
| 共享内存线程 | 输出块/行块 | L3 与内存带宽、原子/锁 | 带宽争用、伪共享、NUMA、线程过度订阅 | 本单元 |
| GPU 块级 | 线程块/输出 tile | 全局内存 HBM、块内共享存储 | 合并访存、片上容量、同步与占用率 | 概念在此；实现见 [GPU 内核](topic:sys.hw.kernels) |
| 分布式 1D | 行/列块 | 广播/全收集 | 每节点 $O(n^2)$ 通信，扩展性差 | 本单元（通信量模型）；集合通信算法见 [分布式训练](branch:sys.train) |
| 分布式 2D | $\sqrt P\times\sqrt P$ 块 | 行列组广播/流水 | 每节点 $O(n^2/\sqrt P)$ 通信，接近下界；延迟与拓扑 | 本单元（通信量模型） |

## 手算示例

**例 1：BLAS 三层的算术强度。** 取 double（$s=8$）、$n=1024$。

- AXPY：运算 $2n=2048$ flop；字节 $3n s=3\times1024\times8=24576$ B；$I=2048/24576\approx0.083$ flop/byte。
- GEMV（$1024\times1024$）：运算 $2n^2=2.097\times10^6$ flop；字节 $(n^2+n+2n)s=(1\,048\,576+3072)\times8\approx8.413$ MB；$I\approx2.097\times10^6/8.413\times10^6\approx0.249$ flop/byte。
- GEMM（$1024\times1024$）：运算 $2n^3=2.147\times10^9$ flop；若 $\beta=0$，最少字节 $(mk+kn+mn)s=3n^2s=3\times1\,048\,576\times8=25.17$ MB，$I\approx85.3$ flop/byte；若 $\beta\neq0$ 需再读 $C$，字节约 33.55 MB，$I\approx64.0$ flop/byte。

若硬件峰值为 50 GFLOP/s、内存带宽 20 GB/s，则脊点 $=50/20=2.5$ flop/byte：AXPY 与 GEMV 的算术强度比脊点低一个数量级，带宽受限；GEMM 即使按最保守的 64 flop/byte 也远高于脊点，理想情况下计算受限。但“理想”依赖分块与打包真的把 $C$ 的重复读取降下来；若实现让 $B$ 每次重读，实际流量远大于 3 次全矩阵，AI 会退化到 4 flop/byte 以下（见 [内存层次](unit:fnd.eng.hpc.memory) 的分块推导）。

**例 2：微内核寄存器数字核对。** 256 位向量、4 个 double/寄存器、16 个向量寄存器，取 $MR=8$、$NR=6$。累加器有 $8\times6=48$ 个 double，占 $48/4=12$ 个向量寄存器；每沿 $k$ 前进一步，载入 $MR=8$ 个 $A$ 值（占 2 个向量寄存器）和 $NR=6$ 个 $B$ 值（广播/复用，1 个向量寄存器），余 1 个寄存器用于临时量，共 15 个，未溢出。每步执行 $8\times6=48$ 次 FMA $=96$ flop，读取 $(8+6)\times8=112$ B；$I_{\text{reg}}=96/112\approx0.857$ flop/byte。若误取 $MR=8,NR=8$，累加器需 $64/4=16$ 个向量寄存器，输入无处存放，必然溢出；若 SIMD 宽度改为 512 位、每寄存器 8 个 double、32 个寄存器，则 $MR,NR$ 可以更大，但同样受寄存器预算约束。

**例 3：分解运算量。** $n=1000$ 时：LU 约 $\frac23\times10^9=6.67\times10^8$ flop；Cholesky 约 $\frac13\times10^9=3.33\times10^8$ flop；QR 方阵约 $\frac43\times10^9=1.33\times10^9$ flop；三角求解约 $2n^2=2\times10^6$ flop，仅为 LU 的 0.3%。若用分块 LU、块大小 $b=64$，Level 2 面板所需运算量约为 $O(n^2b)=6.4\times10^7$ flop 量级（约 10%），其余约 6.0×10⁸ flop 可组织为 GEMM；块增大到 128 时面板比例进一步下降，但工作集与并行粒度需重新评估。这里仅用于说明量级，精确比例依赖算法变体与 $b$ 的定义。

**例 4：Householder QR 小例子。** 取 $A=\begin{pmatrix}3&1\\4&2\end{pmatrix}$，第一列 $x=(3,4)^\top$，$\|x\|_2=5$。取 $\alpha=-5$ 使 $Hx=(-5,0)^\top$，$v=x-\alpha e_1=(3+5,4)^\top=(8,4)^\top$，$v^\top v=80$，于是

$$
H=I-2\frac{vv^\top}{80}
=\begin{pmatrix}-0.6&-0.8\\-0.8&0.6\end{pmatrix},\qquad
HA=\begin{pmatrix}-5&-2.2\\0&0.4\end{pmatrix}=R.
$$

由于 $H$ 对称且正交，$Q=H$，$A=QR$ 成立。手工复核：$H(3,4)^\top=(-1.8-3.2,\,-2.4+2.4)^\top=(-5,0)^\top$，$H(1,2)^\top=(-0.6-1.6,\,-0.8+1.2)^\top=(-2.2,0.4)^\top$。整个过程只做正交变换，没有消元增长，这就是 QR 稳定性的直观来源。

**例 5：1D 与 2D 分布式的通信量。** 取 $n=1024$、$P=64=8^2$、double（$s=8$）。

- **1D：** 每节点计算 $2n^3/P=2\times1024^3/64=3.355\times10^7$ flop；需要接收整个 $B$，约 $n^2=1.049\times10^6$ 个字（8.39 MB）。相对网络的 AI $=3.355\times10^7/(1.049\times10^6\times8)=4.0$ flop/byte。
- **2D：** 每节点计算量相同，需要行列面板共约 $2n^2/\sqrt P=2\times1\,048\,576/8=262\,144$ 个字（2.097 MB）。AI $=3.355\times10^7/(262\,144\times8)=16.0$ flop/byte，是 1D 的 4 倍，通信字节数约为 1D 的 1/4。若每节点网络带宽 25 GB/s，2D 通信时间约 $2.097\times10^6/(25\times10^9)\approx84\ \mu\mathrm{s}$；若计算峰值 50 GFLOP/s，计算时间约 $3.355\times10^7/(50\times10^9)\approx0.671\ \mathrm{ms}$，通信时间约为计算时间的 12.5%（若完全串行，总时间约 0.755 ms）；换成 1D 则约 0.335 ms 通信，约为计算时间的 50%（串行总时间约 1.006 ms）。

## 方法比较与权衡

| 实现层次 | 计算强度与访存 | 并行/硬件依赖 | 适用条件与主要代价 |
| --- | --- | --- | --- |
| 朴素三重循环 GEMM | $O(n^3)$ 运算伴随 $O(n^3)$ 级重复访存，计算强度低 | 易实现，难以利用缓存与 SIMD | 小矩阵、教学或原型；大规模时受内存带宽限制 |
| 分块矩阵乘（缓存分块） | 将子块驻留缓存，计算强度随块大小提升 | 依赖缓存容量与数据布局 | 中等规模、缺少优化 BLAS 时可作为基线；分块参数需针对硬件调优 |
| BLAS3 GEMM + 微内核 | 寄存器分块与打包提高计算/访存比，接近 Roofline 上界 | SIMD、多核与厂商/开源 BLAS 实现 | 大规模稠密矩阵乘主路径；需满足维度与对齐假设，小矩阵或极端稀疏时开销高 |
| 分块 LAPACK 分解 | 把 LU/Cholesky/QR 化为 BLAS3 更新 | 依赖 GEMM 性能与主元/稳定性策略 | 求解线性系统与最小二乘的通用选择；条件数大时需迭代精化或 SVD |
| GPU/专用内核 | 面向显存带宽与张量核心设计，通信/启动开销突出 | 需系统领域硬件与内核知识 | 超大规模矩阵与深度学习算子；数据搬运与融合决定实际收益，不能仅按 FLOPs 比较 |

比较时须统一矩阵规模、数据类型、线程数与测量口径；不同层次的理论 FLOPs 相近，但实际时间由缓存复用、并行粒度与内存带宽共同决定。

## 成立条件、反例与常见误区

1. **“调用 `gemm` 就一定快。”** 参考 BLAS（Netlib 参考实现）没有针对缓存分块与 SIMD 优化，性能可能与朴素循环同阶；高性能来自 OpenBLAS、MKL、BLIS 等针对架构调优的实现。此外，小矩阵、非连续切片（需要拷贝成连续缓冲区）、存在转置/跨步、线程数不匹配时，调用开销与数据搬运会让收益消失。`beta=0` 时读取未初始化内存、`alpha=0` 时仍假定矩阵可读，都是接口语义误解。
2. **“Level 3 在所有形状上都是计算受限。”** 瘦长矩阵（$k$ 很小）、批量维为 1 的 GEMV 式运算、小 $n$（如 $n=32$）时，GEMM 的算术强度退化为 $O(\text{小维度})$；此时它和 Level 2 一样受带宽/延迟限制。decode 阶段用单序列权重乘向量就是典型例子，具体分析见下一单元。
3. **“编译器会自动向量化，不用管数据和循环。”** 别名（两个指针可能指向同一数组）、不可谓词化的分支、非单位步长、循环携带依赖与归约表达不清都会让向量化失败；有时需要 `restrict`、重排循环、手工分块或显式 intrinsics。开启会重结合/近似超越函数的快速数学选项还会改变数值结果，破坏逐位可复现性。
4. **“LAPACK 的 `info=0` 就说明解准确。”** `info=0` 只表示算法未检测到精确奇异或非法参数；条件数 $\kappa(A)$ 大时，后向稳定解的前向误差仍可达 $\kappa u$。应检查残差、条件估计或迭代精化；对近奇异矩阵，还应考虑用 SVD/QR 揭示数值秩，而不是盲目调用 `getrf` 求逆。
5. **“无主元 LU/Cholesky 总是足够。”** 对 SPD 矩阵 Cholesky 无主元是稳定的，但 LU 无主元不保证稳定性（见 $\varepsilon$ 反例）；非对称不定矩阵的 $LDL^\top$ 需要 Bunch–Kaufman 主元；非正定的“对称”矩阵用 Cholesky 会失败（`info>0`），不能把失败归因于实现 bug。
6. **“QR 和正规方程一样，只是写法不同。”** 正规方程把条件数平方为 $\kappa(A)^2$，与 QR 的 $O(\kappa(A))$ 前向误差界相差一个条件数因子；$A$ 条件数 $10^8$ 时，正规方程在 double 下可能只剩约 0 位准确数字，而 QR 仍有约 8 位（详见 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)）。
7. **“SVD 永远比 QR 好。”** SVD 给出最优秩、伪逆与完整的谱信息，但常数大、无法利用“满秩且只需最小二乘解”的结构；对中等规模满秩问题 QR 更快且足够稳定，只在秩判定、病态/秩亏或需要低秩近似时使用 SVD。
8. **“线程越多越接近峰值。”** 共享内存并行受总内存带宽、L3 争用、NUMA 远端访问、同步与载荷不均限制；小矩阵每线程工作太少，线程启动与同步成本占主导。应用线程与 BLAS 内部线程叠加还会导致过度订阅。
9. **“分布式矩阵乘只要把块分大就能无限扩展。”** 通信下界 $\Omega(n^3/\sqrt M)$ 限制了每处理器可达到的计算/通信比；块增大提高本地复用但超过本地快存会溢出到下一级；若 $P$ 增大而问题规模 $n$ 不变，强扩展效率必然被通信和串行部分拖低（下一单元的 Amdahl/Gustafson 给出模型）。
10. **“不同 BLAS 实现结果一致。”** 不同内核的分块大小、FMA 收缩与归约顺序会改变舍入，导致末位差异；若任务要求逐位复现（如 [SamePath 2026](source:samepath-2026) 讨论的确定性推理），必须固定库、版本、线程调度与算子顺序，而不能只固定算法。

## 前沿与开放问题

- **低精度 GEMM 与块量化。** 2024 年 [FlashAttention-3](source:flashattention-3)（arXiv 工作，NeurIPS 2024 Spotlight）展示了面向 Hopper 架构的异步 Tensor Core/TMA 与 FP8 块量化如何把注意力内核推进到接近硬件峰值，并报告 FP8 路径的数值误差控制需要专门校准。它说明 BLAS-3 的核心思路（分块、片上复用、FMA）在低精度加速器上仍然成立，但 FP8 的累加精度、缩放策略、溢出/饱和语义与误差界尚未像 FP32 那样标准化；这些内核的具体 CUDA 实现归 [GPU 内核与算子](topic:sys.hw.kernels)，本单元关心的是“低精度矩阵乘的数值契约与性能模型”。
- **精度感知缩放律。** 2024 年 arXiv 工作 [Scaling Laws for Precision](source:precision-scaling-2024)（后入选 ICLR 2025 Oral）把训练与推理的比特精度纳入经验缩放框架，提出低精度会降低有效参数量。这类结论依赖模型族与训练配方，是经验规律而非定理；它提示我们 GEMM 的数值误差不仅影响单次结果，还可能改变大规模训练的有效容量。开放问题是：如何在 BLAS/LAPACK 层为混合精度迭代精化、低精度分解与自适应精度提供可组合的误差保证？
- **性能可移植性与可复现性的张力。** 2026 年 12 月预印本 [SamePath](source:samepath-2026) 报告了跨 NVIDIA/AMD GPU 的 BF16 逐位确定性推理，通过固定全栈算子顺序实现 bitwise 一致，同时付出吞吐代价（作者报告同代保留约 60–81%、跨厂商最高约 55% 默认吞吐）。对 BLAS 生态而言，这意味着厂商自动调优/不同分块顺序与逐位可复现性存在结构性冲突；开放问题包括：能否在保持高性能的同时固定可验证的算术顺序、编译器/库如何暴露等价性与确定性选项，以及 FP8/量化路径如何纳入确定性契约。
- **通信与自动调优。** 自动调优（auto-tuning）找到的分块参数与拓扑、矩阵规模、并行度强相关；通信避免算法、2.5D/3D 分块与异步重叠在大规模训练中持续演化。它们如何在异构集群与多租户环境中稳定地达到通信下界，仍是工程与理论交叉的开放问题；分布式集合通信的细节归 [分布式训练与通信](branch:sys.train)。

## 自测与面试追问

1. **推导题**：写出 BLAS Level 1/2/3 的算术强度，并解释为什么 Level 2 无论如何分块都无法突破 $2/s$。  
   *要点*：AXPY $2/(3s)$；GEMV $\approx2/s$；GEMM $\approx n/(2s)$ 至 $2n/(3s)$。GEMV 中 $A$ 的每个元素只参与一次乘法与一次加法，没有跨输出的数据复用，分块只能提高缓存命中率/降低延迟，不能把每字节的运算次数从常数级提升。
2. **机制题**：为什么 GEMM 要打包 $A$、$B$ 面板？微内核的 $MR\times NR$ 如何选？请用寄存器数量与算术强度说明。  
   *要点*：原始矩阵跨距大、可能跨页，打包成连续面板让微内核用单位步长的向量加载并减少 TLB/缓存行浪费；$MR\times NR$ 累加器须放入向量寄存器，并给输入留寄存器；状态/约束是 $MR\approx \text{向量宽度倍数}$、$MR\cdot NR$ 不超过寄存器槽位；$I_{\text{reg}}=\frac{2MR\,NR}{(MR+NR)s}$ 越大越好但受寄存器限制。以 256 位、16 寄存器为例，$MR=8,NR=6$ 用 12 个累加寄存器 + 输入共 15 个可行，$MR=NR=8$ 需 16 个累加器不可行。
3. **比较题**：$n\times n$ 方阵解线性系统、SPD 系统与最小二乘，分别选 LU、Cholesky、QR 还是 SVD？给出运算量与稳定性理由。  
   *要点*：一般方阵 LU $\frac23n^3$ 部分主元；SPD Cholesky $\frac13n^3$ 无主元但需正定；最小二乘 QR $2mn^2-\frac23n^3$ 避免条件数平方；SVD $O(mn\min(m,n))$ 用于秩亏/病态/低秩需求。SVD 最贵，不宜无差别替代 QR。
4. **计算题**：$n=1024$、$P=64$、double，比较 1D 与 2D 分布式 GEMM 每节点通信字节数和算术强度。  
   *要点*：1D 每节点需整个 $B$：$n^2\times8=8.39$ MB，AI $=2n/(Ps)=4$ flop/byte；2D（$8\times8$）每节点约 $2n^2/\sqrt P$ 个字 $=2.097$ MB，AI $=n/(\sqrt P s)=16$ flop/byte；2D 通信量是 1D 的 1/4。
5. **诊断与设计题**：同事报告 `getrf` 返回 `info=0`，但在 $n=2000$ 的病态矩阵上解与真值相差很大；若把多个形状一致的矩阵乘合并成一个大 GEMM，性能通常会改善，什么情况下合并不了？  
   *要点*：后向稳定不等于前向准确；检查条件数估计（`gecon`）、残差 $\|b-A\hat x\|/(\|A\|\|\hat x\|)$、增长因子，必要时用迭代精化、QR/SVD 或正则化；`info=0` 只说明未检测到精确奇异，不能排除 $\kappa u\gtrsim1$。合并 GEMM 提高 $M,N$ 维、增加复用与算术强度并摊薄调用开销；但形状/布局不一致（转置、stride）、掩码/变长序列、对 softmax 等中间结果的依赖、内存占用与并行切分可能阻止合并，且要计入打包/重排代价（张量形状见 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)）。

## 参考资料与覆盖检查

- Goto & van de Geijn, *Anatomy of High-Performance Matrix Multiplication*（ACM TOMS, 2008）：GEMM 分块、打包与微内核结构（[goto-vandegeijn-2008](source:goto-vandegeijn-2008)）。
- Blackford et al., *An Updated Set of Basic Linear Algebra Subprograms (BLAS)*（ACM TOMS, 2002）：BLAS Level 1–3 接口与语义（[blas-standard-2002](source:blas-standard-2002)）。
- Anderson et al., *LAPACK Users' Guide*（3rd ed., SIAM, 1999）：LAPACK 例程、错误处理、分块与性能约定（[lapack-users-guide-1999](source:lapack-users-guide-1999)）。
- Trefethen & Bau, *Numerical Linear Algebra*（SIAM, 1997）：LU/QR/SVD、稳定性与条件数（[trefethen-bau](source:trefethen-bau)）。
- Demmel, *Applied Numerical Linear Algebra*（SIAM, 1997）：线性系统、最小二乘、特征值与并行算法（[demmel-1997](source:demmel-1997)）。
- Williams, Waterman & Patterson, *Roofline*（2009）：算术强度与算力/带宽上界（[roofline-2009](source:roofline-2009)）。

**覆盖检查。** 本单元覆盖要点：① SIMD/向量化与循环优化——见“严格定义”与“成立条件”；② BLAS Level 1/2/3、访存模式与算术强度——见表 1、推导与例 1；③ 矩阵乘分块、打包、微内核与 Goto/BLIS 方法——见“推导与机制”与图 1、例 2；④ LAPACK 的 LU/QR/Cholesky/SVD、复杂度与稳定性——见表 2、推导、例 3、4 与误区；⑤ 线程级/块级并行分解与通信开销——见“并行分解与通信开销”、表 3、例 5 与 Hong–Kung 下界。**边界：** 分解的数学性质与最小二乘/PCA 归 [线性代数与矩阵分析](topic:fnd.math.linear) 及其单元；CUDA/Triton 内核、warp/occupancy/共享内存与 GPU 具体调优归 [GPU 内核与算子](topic:sys.hw.kernels)；集合通信实现与分布式训练框架归 [分布式训练与通信](branch:sys.train)；下一单元 [Roofline、算术强度与并行性能建模](unit:fnd.eng.hpc.perf-model) 把这里的算术强度与通信量统一到性能上界与扩展模型。
