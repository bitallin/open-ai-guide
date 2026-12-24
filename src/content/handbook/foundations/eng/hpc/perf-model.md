---
uid: fnd.eng.hpc.perf-model
kind: unit
title: Roofline、算术强度与并行性能建模
description: 用 Roofline 与多级带宽上界估算核函数可达性能，推导 Amdahl/Gustafson 与强/弱扩展极限，并以 GPU 最小执行模型分析 GEMM、注意力与 decode 的计算、访存和通信瓶颈。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

拿到一个 kernel，在昇腾/CPU/GPU 上调了几天，吞吐停在“理论峰值”的 15%。这时最该先问的不是“还能怎么调指令”，而是三个可算的数：这个 kernel 总共做多少浮点运算？至少要从哪一级存储搬多少字节？二者之比（算术强度）落在硬件的哪个区间？同样地，当分布式训练从 8 卡扩到 64 卡、加速比只有 5.8 倍时，问题可能出在串行占比、通信下界，还是负载不均？如果只凭“加卡、换更快的算子、开更多批”这类口诀，很容易在错误的瓶颈上投入时间。

Amdahl（1967）与 Gustafson（1988）早已给出并行加速的极限；2009 年 Williams、Waterman 与 Patterson 提出的 **Roofline 模型**把“峰值算力”和“带宽上界”画成两条屋顶，用算术强度决定一个 kernel 究竟受限于计算还是数据移动（[Williams, Waterman & Patterson 2009](source:roofline-2009)）。多级 Roofline 把 L1/L2、DRAM/HBM 与网络分别纳入；Amdahl 与 Gustafson 描述并行加速的理论极限；强扩展与弱扩展区分“固定问题”和“随处理器增长的问题”；GPU 的最小执行模型（SIMT 与内存层次）解释为什么相同的算术强度在不同访存模式下达不到屋顶。本单元结束时，你应能

- 写出 Roofline 的公式、脊点与时间下界，区分“上界”“可达性能”与实测效率；
- 对缓存、DRAM/HBM、网络建立多级 Roofline，并说明为什么高 DRAM 算术强度仍可能被片上带宽限制；
- 推导 Amdahl 与 Gustafson 加速公式，解释强/弱扩展、并行效率与通信感知的扩展模型；
- 用最小必要的 GPU 执行模型（SIMT、分支发散、合并访存、内存层次）解释访存效率损失；
- 对 GEMM、标准/分块注意力、prefill 与 decode 做量化的计算/访存/通信受限分析，并识别模型的适用条件。

先修：[内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory) 的缓存行、分块与带宽模型；[向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas) 的 BLAS 算术强度、GEMM 微内核与 1D/2D 分布式通信量；[线性代数与矩阵分析](topic:fnd.math.linear) 的矩阵乘与复杂度记号；[操作系统](topic:fnd.eng.os) 的进程/线程与内存基础。**边界：** 本单元只建立性能上界与工作负载模型；SM 数量、warp 调度、occupancy 公式、Tensor Core 微架构、CUDA/Triton 编程与内核实现在 [GPU 硬件与内存层次](topic:sys.hw.gpu) 和 [GPU 内核与算子](topic:sys.hw.kernels)；`nsight`、硬件计数器、MFU 定义与 MLPerf 等测量方法在 [性能测量与基准](topic:sys.hw.measure)；集群集合通信算法与训练框架实现在 [分布式训练与通信](branch:sys.train)。

## 先修与直觉

Roofline 的直觉是一间**有两位瓶颈的厨房**：一位是“切菜工”（算力），每秒最多切 $P_{\max}$ 刀；另一位是“传菜口”（带宽），每秒最多递进 $\beta$ 个字节；每道菜需要 $W$ 刀和 $Q$ 个字节。理想情况下两位可以同时工作，因此完成时间至少是

$$
T\ge\max\left(\frac{W}{P_{\max}},\frac{Q}{\beta}\right).
$$

当每字节对应的刀数（算术强度）很高时，切菜工先累垮——**计算受限**；当每字节只有很少几刀时，传菜口先堵住——**带宽/访存受限**。两种上界相等的位置就是脊点。这个图像忽略了“等传菜口时的空闲、依赖链、刀不够快或菜谱复杂”等现实因素，因此它给出的是**上界**而不是保证；实际性能只能低于屋顶，差距来自延迟、指令混合、控制流、占用率、精度路径与负载不均。

并行部分则像“多人合做同一道菜”：Amdahl 问“菜单不变、加人能不能提速”，Gustafson 问“人多了，菜量能不能按比例加、时间不变时总吞吐能提多少”。两者给出不同假设下的极限；真实系统还要加上沟通（通信）、协调（同步）与分工不均（负载均衡）的成本。

## 严格定义、假设与推导：Roofline 与脊点

**定义（算术强度）。** 对某次执行，令 $W$ 为浮点运算总数（flop），$Q$ 为在指定存储层级上传输的字节数（读 + 写），定义

$$
I=\frac{W}{Q}\quad[\text{flop/byte}].
$$

$I$ 的倒数 $Q/W$ 是每 flop 需要搬运的字节数。必须标明 $Q$ 对应哪一层：同一个 kernel 在 L1、DRAM 与网络上的 $Q$ 与 $I$ 不同。

**定义（Roofline 上界）。** 设硬件在目标精度下的可持续峰值算力为 $P_{\max}$（flop/s），指定层级的可持续带宽为 $\beta$（byte/s），则

$$
P_{\text{roof}}(I)=\min\left(P_{\max},\ \beta I\right),
\qquad
T\ge\max\left(\frac{W}{P_{\max}},\ \frac{Q}{\beta}\right).
$$

两条屋顶的交点称为**脊点（ridge point）**：

$$
I^{*}=\frac{P_{\max}}{\beta}.
$$

当 $I<I^{*}$ 时 $\beta I<P_{\max}$，roof 由带宽项决定，属于带宽/访存受限区；当 $I>I^{*}$ 时 roof 由算力项决定，属于计算受限区。

**推导：两种写法等价。** 若 $I\le I^{*}$，则 $W/Q\le P_{\max}/\beta\Rightarrow Q/\beta\ge W/P_{\max}$，故 $T\ge Q/\beta$，且 $\beta I\le P_{\max}$；若 $I\ge I^{*}$ 则反向。两边相乘/相除均只用到 $Q=\beta\cdot(Q/\beta)$ 与 $W=P_{\max}\cdot(W/P_{\max})$。脊点就是 $P_{\max}=\beta I$ 的解 $I=P_{\max}/\beta$。

**示例参数。** 为便于手算，后文使用一组**假想参数**（不是任何具体芯片的规格）：$P_{\max}=100\ \text{TFLOP/s}=10^{14}\ \text{flop/s}$，HBM 带宽 $\beta_{\text{HBM}}=2\ \text{TB/s}=2\times10^{12}\ \text{byte/s}$，则 $I^{*}=100/2=50\ \text{flop/byte}$。若某 kernel 的 $W=10\ \text{GFLOP}$、$Q=200\ \text{MB}$，则 $I=10\times10^9/(200\times10^6)=50\ \text{flop/byte}$，恰在脊点；$T\ge\max(10\times10^9/10^{14},\,200\times10^6/2\times10^{12})=\max(0.1\ \text{ms},0.1\ \text{ms})=0.1\ \text{ms}$。

**成立条件与“上界”的含义。** Roofline 上界依赖以下假设：$P_{\max}$ 与 $\beta$ 是**可持续**上限而非数据手册的瞬时/稀疏峰值；$Q$ 是执行中不可避免的最小流量或真实流量；计算与访存可以完全重叠；不考虑延迟、指令发射限制、依赖链、分支发散与同步。芯片的峰值算力随精度（FP64/FP32/TF32/BF16/FP8）、是否使用稠密/稀疏指令、boost 频率与功耗上限而变；带宽也随读写比例、访问粒度与并发度变化。因此 Roofline 是“屋顶”，**实测性能 / 上界**（roofline 效率）才是有意义的诊断量；若实测超过按某参数计算的屋顶，通常说明 $P_{\max}$ 或 $Q$ 的假设有误（例如用了不同精度路径、缓存命中降低了 DRAM 流量，或把稀疏峰值当稠密峰值），应回头核对模型而不是庆祝“突破物理极限”。

<figure class="theory-figure">
<svg viewBox="0 0 680 330" role="img" aria-labelledby="roof-title roof-desc" xmlns="http://www.w3.org/2000/svg">
<title id="roof-title">Roofline 模型示意</title>
<desc id="roof-desc">横轴是算术强度，纵轴是吞吐率，均为对数尺度。水平线表示峰值算力 100 TFLOP/s，斜线表示带宽乘以算术强度，两线相交于脊点 50 flop/byte。脊点左侧为带宽受限区，右侧为计算受限区；图中标出 decode 约 1、GEMM 约 1365 两个位置。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<line x1="70" y1="270" x2="620" y2="270" stroke="#586779" stroke-width="2"/>
<line x1="70" y1="270" x2="70" y2="30" stroke="#586779" stroke-width="2"/>
<line x1="70" y1="90" x2="620" y2="90" stroke="#057465" stroke-width="3"/>
<line x1="70" y1="270" x2="330" y2="90" stroke="#3a6ea5" stroke-width="3"/>
<line x1="330" y1="90" x2="330" y2="270" stroke="#8a6d1f" stroke-width="1.5" stroke-dasharray="6 4"/>
<circle cx="330" cy="90" r="6" fill="#8a6d1f"/>
<circle cx="118" cy="230" r="5" fill="#9a4a35"/>
<circle cx="560" cy="90" r="5" fill="#9a4a35"/>
<text x="552" y="80" text-anchor="end">峰值算力 100 TFLOP/s</text>
<text x="110" y="200" fill="#3a6ea5">带宽屋顶 β·I（2 TB/s）</text>
<text x="338" y="62">脊点 I* = 50 flop/byte</text>
<text x="80" y="300">带宽受限（I &lt; I*）</text>
<text x="360" y="300">计算受限（I &gt; I*）</text>
<text x="96" y="246" text-anchor="end">decode</text>
<text x="118" y="282" text-anchor="middle">I ≈ 1</text>
<text x="548" y="112" text-anchor="middle">GEMM（n=4096）</text>
<text x="548" y="128" text-anchor="middle">I ≈ 1365</text>
<text x="16" y="160" transform="rotate(-90 16 160)" text-anchor="middle">吞吐率（对数尺度）</text>
<text x="360" y="318" text-anchor="middle">算术强度 I（flop/byte，对数尺度）</text>
</g>
</svg>
<figcaption>

图 1：Roofline 是“水平算力屋顶”与“斜线带宽屋顶”的下包络。脊点把平面分为带宽受限区与计算受限区；decode 的算术强度约 1 flop/byte，远在左侧；大矩阵 GEMM 约 1365 flop/byte，远在右侧。图中参数为假想示例，不是具体芯片规格。

</figcaption>
</figure>

## 多级 Roofline：缓存、DRAM/HBM 与网络/通信

一个 kernel 在不同的存储层级上有不同的流量。设第 $\ell$ 级的传输字节数为 $Q_\ell$、带宽为 $\beta_\ell$，定义该级的算术强度 $I_\ell=W/Q_\ell$ 与该级的脊点 $I^{*}_\ell=P_{\max}/\beta_\ell$。若 $Q_\ell$ 是该级**不可避免**的流量（或真实测量流量），则每一级都给出一个可达性能上界

$$
P\le P_{\text{roof}}^{(\ell)}=\min\left(P_{\max},\ \beta_\ell I_\ell\right),
\qquad
P\le \min_{\ell} P_{\text{roof}}^{(\ell)}.
$$

**表 1：多级 Roofline 的示例参数（$P_{\max}=100$ TFLOP/s，数值仅作量级示意）。**

| 层级 | 示例带宽 $\beta_\ell$ | 脊点 $I^{*}_\ell=P_{\max}/\beta_\ell$ | 对 kernel 的含义 |
| --- | ---: | ---: | --- |
| 片上 L1/共享存储（聚合） | 20 TB/s | 5 flop/byte | 若微内核每字节约只做 3–4 flop，先撞这一级，而非 DRAM |
| L2 缓存 | 8 TB/s | 12.5 flop/byte | 分块后块间复用决定了这里的流量与上界 |
| HBM/DRAM | 2 TB/s | 50 flop/byte | 大矩阵乘、访存密集型算子的常规“屋顶” |
| 网络（节点间） | 100 GB/s | 1000 flop/byte | 分布式场景下几乎总是通信受限；需较高的计算/通信比 |

表中带宽是**示例**，真实值随芯片、访问模式、读写比例、并发度与共享争用变化。要点是：**层级越低（离计算越近）带宽越高、脊点越低；层级越远带宽越低、脊点越高。** 一个算子可能 DRAM 算术强度很高（如 1365 flop/byte，远高于 50），但片上微内核的算术强度只有 3–4 flop/byte（低于 L1 的脊点 5），于是实际受限于片上带宽或指令发出的加载吞吐；这正是 GEMM 需要寄存器分块与打包的原因（见 [向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas)）。

**推导：分块改变各层流量但不改变浮点运算量。** 对 $C=AB$（$n\times n$），$W=2n^3$。若把 $A,B$ 各读一次、$C$ 写一次，$Q_{\text{DRAM}}\approx3n^2s$，$I_{\text{DRAM}}\approx2n/(3s)$；而微内核每步从 L1 读 $(MR+NR)$ 个元素做 $2MR\,NR$ 次浮点运算，$I_{\text{reg}}=\frac{2MR\,NR}{(MR+NR)s}$。对 BF16（$s=2$）、$MR=8,NR=6$，$I_{\text{reg}}=96/28\approx3.43$ flop/byte。若目标是 $P_{\max}=100$ TFLOP/s，L1/共享存储必须提供至少

$$
\frac{P_{\max}}{I_{\text{reg}}}=\frac{100\ \text{TFLOP/s}}{3.43\ \text{flop/byte}}\approx29.2\ \text{TB/s}
$$

的读带宽；如果实际片上带宽低于此，即使 DRAM 屋顶允许 100 TFLOP/s，kernel 也只能达到片上带宽乘以 $I_{\text{reg}}$ 的上界。这就是“多级 Roofline 取最小”的具体含义。换用更大的 $MR,NR$（受寄存器数量限制）可提高 $I_{\text{reg}}$，从而降低对 L1 带宽的要求。

**网络/通信 Roofline。** 对分布式计算，把一次计算步的总浮点运算 $W$ 与每节点需要通过网络收发的字节数 $Q_{\text{net}}$ 对比，得到通信算术强度 $I_{\text{net}}=W/Q_{\text{net}}$。若节点网络带宽为 $\beta_{\text{net}}$，则有效计算吞吐受

$$
P_{\text{eff}}\le\beta_{\text{net}}\,I_{\text{net}}
$$

约束；同时总时间还包含消息延迟 $\alpha$ 与同步/负载不均。以 ring all-reduce 为例：$P$ 个节点各有一块 $M$ 字节的梯度，reduce-scatter 与 all-gather 两个阶段中每个节点发送（并接收等量）的数据量为

$$
Q_{\text{per-node}}=2\cdot\frac{P-1}{P}M\ \text{字节}
$$

（每阶段 $(P-1)/P\cdot M$），带宽项时间下界约为 $Q_{\text{per-node}}/\beta_{\text{net}}$，加上消息延迟项约 $2(P-1)\alpha$。取 $P=8$、$M=1$ GB、$\beta_{\text{net}}=300$ GB/s，则 $Q_{\text{per-node}}=1.75$ GB，带宽项约 $5.83$ ms；若延迟 $\alpha$ 为微秒级，则延迟项约几十微秒，通常远小于带宽项。若一个训练步的计算时间为 10 ms、通信为 5.8 ms，理想重叠下步时间至少约 10 ms，否则约 15.8 ms；因此通信是否成为瓶颈取决于**计算/通信比与重叠能力**，而不仅看通信绝对时间。分布式 GEMM 的 1D/2D 通信量分析见 [向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas)，集合通信实现与重叠策略见 [分布式训练与通信](branch:sys.train)。

**工作机制：融合改变 $Q$。** 逐元素链 $z=f(g(x))$ 未融合时每个算子读入并写回全量数据；若中间结果 $y$ 的大小为 $N$ 字节，融合后可省去 $y$ 的写与读（$2N$ 字节），$W$ 不变而 $Q$ 下降，$I$ 上升。对 Roofline 来说，融合把工作点向右移动；但融合会增加寄存器/片上存储压力，可能降低并行度或迫使重算，且不能改变“峰值算力”屋顶。因此融合的收益上限是 $\min(P_{\max},\beta I_{\text{new}})-\min(P_{\max},\beta I_{\text{old}})$，一旦已经越过脊点，继续减少字节数对理想上界没有帮助。

### 性能建模流程：从计数到诊断

给定一个 kernel、硬件参数和（可选的）实测时间，Roofline 分析可按固定流程进行；模型本身只需 $O(L)$ 次算术（$L$ 为纳入比较的存储层级数），主要成本在获得可信的 $W$、$Q_\ell$ 与硬件参数（计数器、规范或微基准）。

```text
输入: W (总 flop), 各层流量 Q_l (bytes), 硬件 P_max, β_l (每层带宽), 可选实测时间 T_meas
1. 对每层 l: I_l ← W / Q_l;  I*_l ← P_max / β_l
2. 对每层 l: P_roof_l ← min(P_max, β_l * I_l)
3. P_bound ← min_l P_roof_l
   T_bound ← max(W / P_max, max_l Q_l / β_l)
4. 找出使 P_roof_l 取最小值的层 l*（瓶颈层）；若并列，说明多个屋顶共同限制
5. 若 T_meas > 0: e ← (W / T_meas) / P_bound   // roofline 效率，e ≤ 1
   结合未建模项（延迟、指令、发散、同步、负载不均）解释 1 - e
6. 提出可证伪假设：融合/分块/换精度/重叠通信 → 更新相关 Q_l 或 P_max 后回到第 1 步
7. 实验验证：时间是否按预期移动？是否撞上下一层屋顶？否则修正模型假设
```

流程的关键是第 4 步与第 6 步：**先定位取得最小值的层级，再改对那一层的流量或带宽**；若瓶颈在 HBM 却去优化寄存器分块，或在片上带宽却继续压缩 DRAM 流量，都不会让上界移动。第 5 步的效率 $e$ 是模型与实测之间的桥梁，但 $e<1$ 本身不说明原因，必须结合第 6 步的假设做对照实验。

## Amdahl、Gustafson 与强/弱扩展

### 1. Amdahl 律：固定问题规模

设一个固定问题在单处理器上耗时 $T_1$，其中比例 $p$ 可并行、比例 $1-p$ 必须串行。用 $P$ 个处理器时，理想并行部分耗时 $pT_1/P$，串行部分仍为 $(1-p)T_1$，故

$$
S_{\text{Amdahl}}(P)=\frac{T_1}{T_P}
=\frac{1}{(1-p)+\frac{p}{P}}.
$$

$P\to\infty$ 时 $S_\infty=1/(1-p)$。推导只需把 $T_P=(1-p)T_1+pT_1/P$ 代入并约去 $T_1$。**例**：$p=0.95$、$P=16$ 时 $S=1/(0.05+0.059375)=9.14$（不是 16）；$P=64$ 时 $S=1/(0.05+0.01484375)\approx15.42$；极限为 $20$。$p=0.9$、$P=64$ 时 $S\approx8.77$。可见即使 95% 可并行，64 核也难以超过 16 倍。

Amdahl 的假设是：问题固定、串行比例 $p$ 与 $P$ 无关、并行部分完美分摊、无通信与同步。它给出**强扩展**的乐观上界（忽略通信时），对固定小问题成立；对随规模增长的工作负载可能过于悲观。

### 2. Gustafson 律：固定时间、问题随处理器增长

若每增加一个处理器，问题规模也按比例增大，使并行部分的工作量随 $P$ 增长，而串行部分保持不变。设 $p$ 是在 $P$ 处理器扩展后执行中并行部分所占比例（注意此处 $p$ 的定义与 Amdahl 不同），则单处理器完成同样扩展问题的时间为 $T_1=(1-p)T_P+pP T_P$，从而

$$
S_{\text{Gustafson}}(P)=\frac{T_1}{T_P}=(1-p)+pP
=P-(1-p)(P-1).
$$

**例**：$p=0.95$、$P=16$ 时 $S=0.05+0.95\times16=15.25$；$P=64$ 时 $S=0.05+60.8=60.85$。它对应**弱扩展**的理想：问题按处理器数增长、每处理器工作量固定、串行部分固定。假设被破坏时（串行部分随模型/数据增长、通信随 $P$ 增长、内存容量受限），Gustafson 同样会高估。Gustafson 不是“推翻 Amdahl”，而是回答另一个问题，比较两者时必须核对 $p$ 的测量条件与问题是否随 $P$ 缩放。

### 3. 强扩展、弱扩展与通信感知模型

- **强扩展（strong scaling）**：问题总规模固定，增加 $P$ 缩短时间。定义 $S(P)=T(1)/T(P)$，效率 $E(P)=S(P)/P\le1$。受 Amdahl 串行部分、通信与同步（常随 $\log P$ 或 $\sqrt P$ 增长）、负载不均与共享带宽争用限制。
- **弱扩展（weak scaling）**：每个处理器的问题规模固定，总规模随 $P$ 增长。常定义弱扩展效率 $E_w(P)=T_1/T(P)$（$T_1$ 为单处理器完成基准问题的时间，$T(P)$ 为 $P$ 处理器完成 $P$ 倍问题的时间）；理想为 1。Gustafson 对应弱扩展理想。问题增大也会带来新的瓶颈（如 1D 分解中每节点要接收整个 $B$、内存需求随 $P$ 增长），因此弱扩展不一定更容易；2D 分解、局部性与内存容量都要一起分析。
- **通信感知模型**：把时间拆成 $T(P)=T_{\text{serial}}+T_{\text{parallel}}/P+T_{\text{comm}}(P)+T_{\text{imbalance}}$。例如 $T_1=100$ s、串行 5 s、并行 95 s、$P=64$ 时通信 6 s，则 $T(64)=5+95/64+6\approx12.48$ s，$S=8.01$，$E=12.5\%$；若没有通信则 $T=6.48$ s，$S\approx15.42$，与 Amdahl 一致。通信项可随 $P$ 增长（如 1D 分解的 $n^2$ 量级、ring 的 $2(P-1)/P$ 项或延迟 $\alpha$ 项），因此扩展计划应同时给出通信量与计算量的比 $I_{\text{net}}$，而不只是一个 Amdahl $p$。

**表 2：并行扩展模型的假设与边界。**

| 模型 | 固定/变化量 | 公式 | 回答的问题 | 失效或误用场景 |
| --- | --- | --- | --- | --- |
| Amdahl | 问题固定；$p$ 固定 | $S=1/((1-p)+p/P)$ | 固定工作量下强扩展的乐观上界 | 把固定 $p$ 套到随规模增长的任务；忽略通信/同步/负载不均 |
| Gustafson | 时间固定；问题随 $P$ 增长 | $S=(1-p)+pP$ | 弱扩展下总吞吐可达多少 | 串行比例随规模增长、内存/带宽限制、通信增长时高估 |
| 强扩展效率 | 总问题固定 | $E=T(1)/(P\,T(P))$ | 固定规模加卡是否划算 | 小问题受串行占比主导，不代表大问题弱扩展差 |
| 弱扩展效率 | 每处理器工作量固定 | $E_w=T(1)/T(P)$ | 规模与处理器同步增长时的保持能力 | 每节点内存需求可能随 $P$ 增长；通信算法匹配不当 |
| 通信感知 | 拆分串行、并行、通信 | $T=T_s+T_p/P+T_c(P)$ | 找出扩展瓶颈来自串行还是通信 | 只测总时间不测通信量；忽略重叠与负载不均 |

注意两个反直觉情形：其一，**超线性加速**（$S>P$）可能出现，因为每个处理器分到的数据更小、工作集恰好装进更快的缓存，这是 Roofline/缓存效应而非“通信为负”；其二，**效率低于 Amdahl 预测**常常是通信、同步、负载不均或共享内存带宽饱和，而不是串行比例算错。面试中应先问“强扩展还是弱扩展、问题规模多大、基线怎么定义”，再计算。

## GPU 的最小必要执行模型（作为案例）

本单元不展开 GPU 硬件与内核调优，只保留分析 Roofline 与访存行为所需的**最小模型**（详细机制见 [CUDA C++ Programming Guide](source:cuda-guide)、[Programming Massively Parallel Processors](source:pmpp-4e) 与 [GPU 硬件与内存层次](topic:sys.hw.gpu)）：

1. **SIMT（单指令多线程）**：线程以组为单位（例如 NVIDIA 的 warp 含 32 个线程）执行同一指令流；不同线程在同一指令上的数据（lane）并行处理。遇到数据依赖的分支时，走不同路径的线程会被串行化执行。
2. **层次化线程组织**：线程组成线程块（block），线程块组成网格（grid）；块内线程可共享片上存储并同步，块之间独立。块被调度到流多处理器上执行；调度与占用率细节不在这里展开。
3. **内存层次**：每线程寄存器、每块共享内存与 L1、全芯片 L2、全局内存 HBM。访问若能被合并（同一 warp 的相邻线程访问相邻地址）则合并成少数内存事务；跨步/分散访问会放大事务数与字节浪费。
4. **延迟隐藏**：大量线程/warp 可在某些 warp 等待数据时切换执行；因此要达到 Roofline 上界，既要有足够并发掩盖延迟，也要让每个访问事务尽量“装满”有效字节。

**分支发散的定量例子。** 设一个 warp 有 32 个线程，进入 `if (c) A else B`，其中 8 个线程走 A、24 个走 B，每段各需 1 个时间单位。SIMT 下两条路径都要执行（活跃掩码分别为 8/32 与 24/32），该分支耗时 2 个单位；若所有线程走同一路径，只需 1 个单位。用 lane 利用率衡量，两段路径的“有效工量”是 32 个线程×2 单位中的 32 个 lane 操作，平均利用率 $32/(2\times32)=50\%$。分支越碎、路径越长，发散代价越高；这也意味着一个在 CPU 上“分支预测很快”的循环，在 GPU 上可能因发散而损失大量吞吐。

**合并访存的定量例子。** 32 个线程各读一个 4 字节 float：若地址连续，共 128 字节，可合并为少量 32 字节扇区/缓存行事务；若每个线程的地址间隔 32 个 float（128 字节），则每个线程各触及不同的行，理想情况下需 32 个最少 32 字节的事务，共 1024 字节事务流量，有用字节仅 128 字节，有效带宽比例为 $128/1024=12.5\%$。这与 CPU 列主序跨步访问的 $s/B$ 计算同构：**数据布局决定每笔事务的有效字节比例**。不同架构的事务/扇区大小不同，但“相邻线程访问相邻地址”的原则与量级估算一致；具体共享内存 bank 冲突、warp 特化等实现归 [GPU 内核与算子](topic:sys.hw.kernels)。

**GPU Roofline 的最小用法。** 对 GPU 同样使用 $P_{\text{roof}}=\min(P_{\max},\beta I)$，但要注意三点：第一，$P_{\max}$ 取决于精度与是否走矩阵单元路径（FP64/FP32/TF32/BF16/FP8 的峰值差异可达数量级）；第二，HBM 带宽 $\beta$ 远低于片上共享存储/L2，需多级比较；第三，数据手册峰值常以 boost 频率、稠密/稀疏两种口径给出，可持续峰值应通过实际算子或测量确认（工具归 [性能测量与基准](topic:sys.hw.measure)）。用“最小模型”已足以判断：一个 kernel 是受计算、HBM 带宽、片上带宽、延迟还是控制流发散限制。

## 工作负载案例：GEMM、注意力与 decode

### 1. GEMM：经典计算受限

对 $C=AB$，$A\in\mathbb{R}^{m\times k}$、$B\in\mathbb{R}^{k\times n}$、$C\in\mathbb{R}^{m\times n}$、元素字节数 $s$：主导运算 $W=2mnk$；最小流量（BLAS 的 $C$ 系数 $\beta_C=0$，即不必读 $C$、只写 $C$；注意 $\beta_C$ 与带宽 $\beta$ 不同）为 $Q=(mk+kn+mn)s$；算术强度

$$
I_{\text{GEMM}}
=\frac{2mnk}{(mk+kn+mn)s}
\xrightarrow{m=n=k}
\frac{2n}{3s}
\quad(\beta_C=0),
\qquad
I\approx\frac{n}{2s}\quad(\beta_C\ne0).
$$

对 BF16（$s=2$）、$n=4096$：$W=2\times4096^3=137.44$ GFLOP，$Q=3\times4096^2\times2=100.66$ MB，$I\approx1365$ flop/byte，远大于示例脊点 50 flop/byte，因此是计算受限；在 $P_{\max}=100$ TFLOP/s、$\beta=2$ TB/s 下，时间下界为 $\max(137.44\times10^9/10^{14},\,100.66\times10^6/2\times10^{12})=\max(1.374\ \text{ms},\,0.050\ \text{ms})=1.374$ ms。若 $n=128$，$I=2\times128/(3\times2)=42.7<50$，同样的公式却落在带宽受限区；这说明“矩阵乘天然计算受限”只在大矩阵成立。实际实现还要满足片上的多级 Roofline：例如微内核 $MR=8,NR=6$ 的 BF16 $I_{\text{reg}}\approx3.43$ flop/byte，要支撑 100 TFLOP/s 需约 29.2 TB/s 的片上读带宽；若实际片上带宽不足，roof 会从算力线切换到片上带宽线。此外，形状不规则（$m,n,k$ 很小或极不均衡）、边界分块浪费、转置/stride 布局、非合并访问都会降低有效算术强度或可达效率；这些实现问题归 GPU 内核与分析工具。

### 2. Attention：IO 感知的分块改变流量

考虑单头自注意力，序列长度 $S$、头维度 $d$：$Q,K,V\in\mathbb{R}^{S\times d}$，计算

$$
O=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt d}\right)V.
$$

**运算量。** $QK^\top$ 需要约 $2S^2d$ 次浮点运算；$PV$ 同样约 $2S^2d$；softmax 及其逐元素操作约 $O(S^2)$（在 $d\gg1$ 时可忽略）。核心注意力合计

$$
W_{\text{attn}}\approx 4S^2d,
$$

若把头数 $h$ 与 $d_{\text{model}}=hd$ 一起计，核心总运算约 $4S^2d_{\text{model}}$，投影 $Q,K,V,O$ 还要约 $8Sd_{\text{model}}^2$（每层、忽略偏置），MLP 另计。

**标准实现的访存。** 若显式物化 $S\times S$ 的分数/概率矩阵（或分多遍读回），每个头至少写出并读回两次 $S^2$ 个元素，按元素字节 $s$ 计约 $2S^2s$ 字节；$Q,K,V$ 的读写为 $O(Sd)$，在大 $S$ 时可忽略。因此标准实现的算术强度约为

$$
I_{\text{std}}\approx\frac{4S^2d}{2S^2s}=\frac{2d}{s}.
$$

对 FP16/BF16（$s=2$），$I_{\text{std}}\approx d$ flop/byte：$d=64$ 时约 64，$d=128$ 时约 128，$d=32$ 时约 32。对照示例脊点 50：$d=32$ 落在带宽受限区，$d=64/128$ 仅略高于脊点；若实现把 softmax 拆成多遍、读写掩码/dropout 或反向保存概率矩阵，有效 $I$ 进一步下降。这也解释了为什么注意力优化必须从 IO 入手，而不只是减少浮点运算。

**分块/IO 感知实现。** 把 $Q$ 按行分块为 $B_r$ 行，逐块与 $K,V$ 相乘并在片上做在线 softmax，避免把 $S\times S$ 矩阵写回 HBM。每个 Q 块需要读取 $K,V$ 各 $S\times d$ 个元素，共 $S/B_r$ 个 Q 块，因此仅 $K,V$ 的 HBM 流量约为

$$
Q_{\text{tiled}}\approx \frac{S}{B_r}\cdot 2Sd\cdot s=\frac{2S^2ds}{B_r}\ \text{字节},
$$

对应的算术强度为 $I_{\text{tiled}}\approx\frac{4S^2d}{Q_{\text{tiled}}}=\frac{2B_r}{s}$。BF16 下 $B_r=128$ 时约 128 flop/byte，且不需要 $O(S^2)$ 的显存；与我们简化核算中的标准实现（$2S^2s$ 字节）相比，$B_r=128,d=64$ 时流量约减半、$I$ 加倍。需要注意：这个简化模型忽略了 Q、输出投影、反向重算与 softmax 内部开销；当 $d$ 很大（如 128）而块行数受片上容量限制时，分块实现的 $K,V$ 重读可能抵消部分收益；当问题是计算受限时，减少 HBM 流量也不会突破算力屋顶。FlashAttention 等工作的实质是用**更少的 HBM 流量与更小的显存占用**换取更高的有效效率与更长上下文可用性，其具体 CUDA/Triton 内核与分块实现归 [GPU 内核与算子](topic:sys.hw.kernels)（IO 感知的图示分析见 [FlashAttention on a Napkin](source:flash-attention-napkin-2024)）。

**例：$S=4096,d=64$ 的算术强度。** 单头核心运算 $W=4\times4096^2\times64=4.295$ GFLOP。标准实现只计概率矩阵两次 $S^2$ 元素读写：$2\times4096^2\times2=67.11$ MB，$I=4.295\times10^9/67.11\times10^6=64$ flop/byte。分块实现取 $B_r=128$，$K,V$ 流量 $2\times4096^2\times64\times2/128=33.55$ MB，$I=128$ flop/byte。若 $h=8$ 个头，则总运算约 34.36 GFLOP、标准流量约 537 MB、分块流量约 268 MB。这个核算展示的是量级与结构：实际是否提速取决于 $S,d,B_r$ 与硬件脊点，以及 softmax、掩码、反向和投影的开销。

### 3. Prefill 与 Decode：同一模型的两个 regime

自回归推理分两阶段：**prefill** 一次性并行处理输入序列的 $T$ 个 token，矩阵乘的形状 $T\times d$ 较大，算术强度与 GEMM 类似，通常计算受限（尤其在大 $T$ 时）；**decode** 每步只生成一个新 token，查询是 $1\times d$ 向量（或批大小为 $B$ 的小矩阵），大量时间是矩阵—向量乘或小 $M$ 的 GEMM，算术强度极低。下面给出 decode 的定量模型。

设模型有 $N$ 个参数（主要来自线性层权重）、$L$ 层、模型宽度 $d_{\text{model}}$、每层 KV 头总维度 $d_{\text{kv}}$（多头注意力 MHA 中 $d_{\text{kv}}=d_{\text{model}}$；分组查询 GQA 中更小），上下文长度为 $T$，元素字节数 $s$。单步（batch $B=1$）的主要开销：

- **权重流量**：每个权重参与一次矩阵—向量乘，读取约 $N s$ 字节；对应浮点运算约 $2N$。
- **KV 缓存流量**：每层每 token 存 K、V 各 $d_{\text{kv}}$ 个元素，共 $L$ 层、$T$ 个 token，故每步读取 $2LTd_{\text{kv}}s$ 字节；对应注意力核心运算约 $4LTd_{\text{model}}$（QK$^\top$ 与 PV 各约 $2Td_{\text{model}}$，按所有头合计）。
- 因此单步运算与流量约为
  $$
  W_{\text{decode}}(T)\approx 2N+4LTd_{\text{model}},\qquad
  Q_{\text{decode}}(T)\approx s\left(N+2LTd_{\text{kv}}\right),
  $$
  算术强度
  $$
  I_{\text{decode}}(T)=\frac{2N+4LTd_{\text{model}}}{s\left(N+2LTd_{\text{kv}}\right)}.
  $$

对 MHA（$d_{\text{kv}}=d_{\text{model}}$）且 BF16（$s=2$），分子 $=2(N+2LTd_{\text{model}})$，分母 $=2(N+2LTd_{\text{model}})$，故 **$I_{\text{decode}}\approx1$ flop/byte，与上下文长度 $T$ 无关**，远低于示例脊点 50，必然带宽受限。对 GQA，若 $d_{\text{model}}/d_{\text{kv}}=4$，注意力项使 $I$ 趋向 $\frac{2d_{\text{model}}}{s\,d_{\text{kv}}}=4$ flop/byte，权重项仍为 $2/s=1$，整体仍远低于脊点。

**KV 与权重的交叉点。** 令权重字节 $Ns$ 与 KV 字节 $2LTd_{\text{kv}}s$ 相等，得

$$
T^{*}=\frac{N}{2Ld_{\text{kv}}}.
$$

以 $N=7\times10^9$、$L=32$、$d_{\text{kv}}=4096$、BF16 为例：每 token 的 KV 字节为 $2\times32\times4096\times2=524\,288$ B $=0.5$ MiB；权重为 $7\times10^9\times2=14$ GB；$T^{*}=7\times10^9/(2\times32\times4096)\approx26\,703$ 个 token。取 $T=4096$：KV 为 2 GiB（约权重字节的 14.3%），$Q\approx16.15$ GB（权重 + KV），$W\approx16.15$ GFLOP（$2N+4LTd_{\text{model}}$），$I\approx1$ flop/byte；按 2 TB/s 带宽，单 token 时间下界约 $8.07$ ms，而按 100 TFLOP/s 算力只需约 $0.16$ ms，带宽受限约 50 倍。取 $T=32768$：KV 达 16 GiB，超过权重 14 GB，总流量约 31.18 GB，单 token 时间下界约 $15.6$ ms。**结论：decode 是典型的内存受限；上下文变长时 KV 流量线性增长并最终超过权重，成为“新的内存墙”**（[The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)）。

**批处理的影响。** 若同时 decode $B$ 条序列，权重在每个 step 只读一次但服务于 $B$ 条序列：权重运算升为 $2BN$，而权重字节仍为 $Ns$，权重部分的算术强度升为 $2B/s$（BF16 下约 $B$ flop/byte），批处理能显著提高权重利用率；但 KV 缓存对每条序列独立，KV 字节与注意力运算都随 $B$ 线性增长，其比值仍约为 $\frac{2d_{\text{model}}}{s\,d_{\text{kv}}}$。因此当 $T$ 较大、KV 流量占主导时，增大 batch 对总算术强度的提升有限，长上下文 decode 仍受 KV 带宽限制；同时 KV 容量也限制了可并发的序列数。KV 量化、token 驱逐、分页、前缀缓存与异构分层是五类常见应对（详见 [KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)，该文为 2026 年预印本 SoK，结论仍需跨硬件验证）；其中**分页**主要改善内存碎片与容量利用率，**量化/驱逐**才直接减少带宽，**分层**把部分 KV 放到较慢存储并用延迟/带宽换容量，需区分容量问题与带宽问题。

**表 3：典型工作负载的 Roofline 归类（示例参数：$P_{\max}=100$ TFLOP/s，$\beta_{\text{HBM}}=2$ TB/s，脊点 50 flop/byte）。**

| 工作负载 | 主导运算 $W$ | 主要流量 $Q$ | 算术强度量级 | 归属 | 主要杠杆 |
| --- | --- | --- | ---: | --- | --- |
| GEMM（BF16，$n=4096$） | $2n^3=137.4$ GFLOP | $3n^2s=100.7$ MB | 1365 flop/byte | 计算受限 | 用满分块逼近峰值；满足片上多级屋顶 |
| GEMM（BF16，$n=128$） | $2n^3=4.19$ MFLOP | $3n^2s=98.3$ KB | 42.7 flop/byte | 带宽受限 | 合并小矩阵或批处理以增大有效形状 |
| 标准注意力（$S=4096,d=64$，单头） | $4S^2d=4.30$ GFLOP | $2S^2s=67.1$ MB | 64 flop/byte | 接近脊点，实现多遍/掩码后更偏带宽 | 分块、在线 softmax、融合、减少中间物化 |
| 分块注意力（$B_r=128$） | 同上 | 约 $33.6$ MB（仅计 K,V） | 128 flop/byte | 偏计算受限（简化模型） | 片上块大小与重算权衡；实现细节见内核主题 |
| Prefill（$T$ 大） | GEMM 型 $O(Td^2+TSd)$ | $O(Td+...)$ | 随 $T$ 增大接近 GEMM | 通常计算受限 | 大矩阵乘峰值、并行与批处理 |
| Decode（batch 1，MHA，BF16） | $2N+4LTd$ | $s(N+2LTd)$ | $\approx1$ flop/byte | 强带宽受限 | KV 压缩/量化/驱逐、权重压缩、减少访存 |
| Decode（batch $B$，长上下文） | 权重部分随 $B$ | 权重 $Ns$、KV 随 $B$ | 权重 $2B/s$；KV 项 $2d_{\text{model}}/(s d_{\text{kv}})$ | KV 大时仍带宽受限 | 连续批处理提高权重复用；KV 带宽仍需专门优化 |
| 分布式 all-reduce（$P=8$，1 GB） | 无（通信） | 每节点 1.75 GB | 取决于计算/通信比 | 通信受限风险 | 计算通信重叠、拓扑、压缩、增大局部计算 |

## 手算示例

**例 1：Roofline 与脊点。** 在示例硬件（100 TFLOP/s、2 TB/s）上，$I^*=50$ flop/byte。某 kernel $W=10$ GFLOP、$Q=500$ MB，则 $I=20$ flop/byte $<50$，带宽受限，$P_{\text{roof}}=2\times10^{12}\times20=40$ TFLOP/s（也可由 $P_{\text{roof}}=\beta W/Q=2\times10^{12}\times10\times10^9/500\times10^6=40$ TFLOP/s 得到），$T\ge W/P_{\text{roof}}=10\times10^9/40\times10^{12}=0.25$ ms；算力上界时间为 0.1 ms，故数据移动是瓶颈。若通过融合把 $Q$ 降到 100 MB，$I=100$，越过脊点，时间下界变为 $\max(0.1\ \text{ms},0.05\ \text{ms})=0.1$ ms，理论上最多加速 2.5 倍（0.25/0.1）；继续压缩流量到 10 MB 不会让上界低于 0.1 ms，因为算力屋顶已限制。

**例 2：GEMM 的两个尺度。** 见上文：$n=4096$、BF16、$\beta_C=0$ 时 $I=1365$、$T\ge1.374$ ms；$n=128$ 时 $I=42.7<50$，$T\ge Q/\beta=3\times128^2\times2/2\times10^{12}=98\,304/2\times10^{12}=4.92\times10^{-8}$ s $=4.92\times10^{-5}$ ms（约 0.049 µs），而计算下界 $2\times128^3/100\times10^{12}=4.19\times10^6/10^{14}=4.19\times10^{-8}$ s（约 0.042 µs），两者接近且带宽项更大。真实小 GEMM 还有 kernel 启动与固定开销，因此远达不到这个理想时间；模型的作用是判断“不是算力不够”，而不是预测绝对时间。

**例 3：Decode 的 KV 交叉与带宽下界。** 参数如上：$N=7\times10^9$、$L=32$、$d_{\text{kv}}=4096$、BF16。每 token KV $=0.5$ MiB；权重 14 GB；$T^*\approx26\,703$。在 $T=4096$：KV $=2$ GiB $=2.147$ GB，总流量 $Q=2\times(7\times10^9+2\times32\times4096\times4096)=2\times(7+1.0737)\times10^9=16.15$ GB；$W=2N+4LTd_{\text{model}}=14\times10^9+4\times32\times4096\times4096=14\times10^9+2.147\times10^9=16.15$ GFLOP；$I=1.0$；带宽时间 $16.15/2=8.07$ ms，算力时间 $16.15\times10^{-3}/100=0.161$ ms。在 $T=32768$：KV $=16$ GiB $=17.18$ GB；$Q=2\times(7+8.59)=31.18$ GB；时间下界 $15.59$ ms；$I$ 仍为 1（MHA 的代数结果）。这验证了“上下文增长不提高算术强度，只线性增加 KV 字节”。

**例 4：Amdahl 与 Gustafson 数值。** $p=0.95$：Amdahl $P=16$ 得 $S=1/(0.05+0.95/16)=1/0.109375=9.14$；$P=64$ 得 $S=1/(0.05+0.01484375)\approx15.42$；极限 20。Gustafson 同一 $p$（按扩展后定义）：$P=16$ 得 $0.05+0.95\times16=15.25$；$P=64$ 得 $0.05+60.8=60.85$。若把通信加入 Amdahl 场景（$T_1=100$ s，串行 5 s，并行 95 s，$P=64$ 时通信 6 s），$T(64)=5+1.484+6=12.484$ s，$S=8.01$，$E=12.5\%$，低于无通信的 15.42 倍；这说明强扩展同时受串行与通信约束。

**例 5：片上带宽要求。** 对 BF16 GEMM，微内核 $MR=8,NR=6$ 的寄存器级算术强度为 $I_{\text{reg}}=2\times8\times6/[(8+6)\times2]=96/28\approx3.43$ flop/byte。要支撑 100 TFLOP/s，L1/共享存储需提供 $100/3.43\approx29.2$ TB/s。这解释了为什么 GPU GEMM 内核要尽量增大 $MR,NR$（在寄存器允许范围内）并使用打包/共享内存来减少每 flop 的片上字节数；若实际片上带宽只有该值的一半，则有效上界会降到约 50 TFLOP/s，无论 DRAM 多快。

## 对比与成立条件：误区、反例与局限

1. **“Roofline 能预测实际性能。”** 它给出的是上界，不是预测器。实际时间至少等于上界，但可能因延迟、依赖链、指令发射、分支发散、同步、占用率、负载不均与精度路径而显著更慢。使用数据手册的 boost/稀疏峰值当 $P_{\max}$ 会系统性高估屋顶；应使用可持续峰值与真实流量，并标注参数来源。若实测超过屋顶，应检查假设而不是断定硬件“超频”。
2. **“算术强度是算法固定的常数。”** $I$ 依赖三件事：所选的存储层级（L1/L2/HBM/网络，见下表比较）、实现方式（是否分块/打包/融合/物化中间矩阵）、数值格式与计入口径（$s$ 与权重量化、是否计 $\beta_C C$ 读写、是否计重算）。同一个 GEMM 在 DRAM 上 $I\approx1365$，在 L1 上 $I\approx3.4$；同一个 decode 在 MHA+BF16 下 $I\approx1$，批处理后权重部分可升到 $2B/s$，但 KV 部分未必。谈 $I$ 必须同时给出“哪个层级、什么实现、什么精度”。
3. **“落在计算受限区就应当达到峰值。”** 计算受限只说明屋顶的水平线先限制；要接近它还需要高指令级并行、向量/Tensor 指令、避免依赖链与控制流发散、足够占用率与负载均衡。小矩阵、非对齐形状、不规则稀疏和边界浪费会让有效峰值远低于名义峰值。
4. **“Amdahl 说明并行没有价值。”** Amdahl 描述固定问题的强扩展；如果问题可随处理器增长（Gustafson），固定时间下总吞吐可接近线性。反过来，Gustafson 也不是“无限扩展”的保证：串行部分可能随模型/数据增长、通信与内存容量会限制弱扩展。正确做法是报告**扩展类型、问题规模、基线定义**，并同时给出串行占比、通信量 $I_{\text{net}}$ 与实测效率。
5. **“强扩展效率低就说明代码差。”** 固定小问题下加卡必然受 Amdahl 与同步/启动开销影响；应改为测弱扩展或增大问题规模再下结论。超线性加速（缓存工作集变小）也提醒我们“效率 $\le1$”只是标准假设下的理想界，不是自然定律。
6. **“decode 参数多所以是计算受限。”** 参数多只增加总 flops 与总字节；对单序列 decode，权重每个参数只用一次，$I\approx2/s$（BF16 时约 1 flop/byte），KV 只增加流量不提高比值（MHA）。决定 regime 的是 $I$ 相对脊点的位置，不是参数量。Prefill 与 decode 必须分开建模；batch 增大权重复用，但长上下文 KV 项不容忽视。
7. **“KV 缓存只需解决容量，分页/HBM 换代即可解决带宽。”** 容量与带宽是两个约束：分页（如 PagedAttention 式管理）主要减少碎片、提升容量利用率，不必然减少读取字节；量化、驱逐、稀疏/低秩压缩直接减少字节；分层把数据放到更慢的层级，节省容量但引入延迟/带宽代价。它们对 Roofline 工作点的影响不同，应分别核算（[KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 也把容量/分页与带宽优化分开讨论；该文为预印本）。
8. **“注意力必须物化 $S\times S$ 矩阵，所以 $S$ 一长必然慢。”** 精确注意力可以通过分块与在线 softmax 不物化完整矩阵，把 HBM 流量降为与 $S$、$d$、块大小相关的量级；但分块会重读 $K,V$，需要片上容量匹配，反向重算也会增加计算；在计算受限或 $d$ 很大的场景，收益可能小于预期。是否更快取决于多级 Roofline 的哪条线先受限，而不能只看复杂度 $O(S^2)$。
9. **“网络 Roofline 只看峰值带宽。”** 实际通信时间包含延迟项（与消息数/同步轮次相关）、拓扑与协议、拥塞、负载不均与尾部拖慢；ring all-reduce 的 $2(P-1)/P$ 带宽项只是理想下界，小消息时延迟项可能主导。计算通信重叠可以把总时间压到 $\max(T_{\text{comp}},T_{\text{comm}})$ 附近，但重叠需要足够大的计算块与异步通信支持，不能假设自动获得。
10. **“GPU 的 Roofline 与 CPU 完全相同，只需换数字。”** 骨架相同，但 GPU 的并发模型（SIMT、分支发散）、事务粒度（合并访存）、片上存储（共享内存/寄存器容量与带宽）以及精度/矩阵单元路径使“有效流量”与“可达算力”更依赖实现。最小模型能解释方向与量级，精确建模需要硬件计数器、微基准与工具（归 [性能测量与基准](topic:sys.hw.measure)）。

**表 4：Roofline、多级 Roofline 与并行扩展模型的比较。**

| 模型 | 核心量 | 主要公式/结论 | 成立条件 | 不能回答的问题 |
| --- | --- | --- | --- | --- |
| Roofline | $I=W/Q$、$P_{\max}$、$\beta$ | $P\le\min(P_{\max},\beta I)$，$I^*=P_{\max}/\beta$ | 可持续峰值、流量口径明确、理想重叠 | 延迟、发散、依赖链、具体优化收益 |
| 多级 Roofline | 各级 $(Q_\ell,\beta_\ell)$ | $P\le\min_\ell\min(P_{\max},\beta_\ell I_\ell)$ | 每级不可避免流量可界定 | 级间替换/写回细节、缓存协议动态行为 |
| 通信 Roofline | $Q_{\text{net}}$、$\beta_{\text{net}}$、$\alpha$ | $P_{\text{eff}}\le\beta_{\text{net}}I_{\text{net}}$；加上消息延迟 | 通信量模型与拓扑带宽已知 | 拥塞、协议栈、负载不均、重叠效率 |
| Amdahl | 固定问题并行比例 $p$ | $S=1/((1-p)+p/P)$，极限 $1/(1-p)$ | 问题固定、串行比例不变、无通信 | 随规模增长的工作负载；通信与内存限制 |
| Gustafson | 扩展后并行比例 $p$ | $S=(1-p)+pP$ | 时间固定、问题随 $P$ 增长、串行部分固定 | 串行部分增长、容量/带宽受限、弱扩展通信 |
| 通信感知扩展 | 串行、并行、通信分项 | $T=T_s+T_p/P+T_c(P)$ | 各项可测量或建模 | 超线性缓存效应、动态调度、负载分布细节 |

## 前沿与开放问题

- **IO 感知注意力与多级 Roofline 的细粒度模型。** 2024 年预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 用图示化方法推导注意力的 IO 复杂度，把“物化 $S\times S$ 矩阵”与“分块在线 softmax”放在片上/片外存储之间比较。这类工作把 Roofline 从“单屋顶”推进到“多级存储 + 算子融合”的精细分析，但如何准确预测不同 GPU、不同块大小与反向重算下的真实吞吐，仍依赖实现与测量；它与 [GPU 内核与算子](topic:sys.hw.kernels) 的边界是：本单元负责上界与瓶颈判断，内核实现与调优归后者。
- **KV 缓存与长上下文内存墙。** 2026 年 9 月预印本 [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（SoK）把长上下文推理形式化为随上下文长度变化的算术强度问题，区分权重流量与 KV 流量的交叉点，并把缓解方法归为量化、token 驱逐、KV 分页、前缀缓存与异构分层五类；作者在 H100/B200/MI300X 上给出一致性比较框架。它是**预印本综述**，尚未成为跨硬件、跨模型的定论；开放问题包括：三阶段规律的普适性、质量—带宽统一基准、分页与带宽瓶颈的区分、agentic 长上下文与多租户场景下的调度/KV 共享。
- **精度与性能屋顶的耦合。** 低精度（FP8/BF16/TF32）同时改变 $P_{\max}$、$Q$（元素更小）与数值误差，使同一条 Roofline 的坐标轴与屋顶一起移动；[Scaling Laws for Precision](source:precision-scaling-2024) 从经验上研究低精度对有效参数量与损失的影响，但不同架构/优化器下的外推仍有争议。如何把“精度—误差—性能”联合建模，并给出不牺牲正确性的低精度加速边界，是开放方向。
- **确定性执行与峰值性能的张力。** 2026 年 12 月预印本 [SamePath](source:samepath-2026) 报告了跨 NVIDIA/AMD GPU 的 BF16 逐位确定性推理：固定算子与运算顺序后，同代保留约 60–81%、跨厂商最高约 55% 的默认吞吐。这说明 Roofline 上界之外还有“可复现性约束”会限制可达性能；编译器、库与运行时如何在暴露确定性选项的同时保持接近峰值，是系统与数值交叉的开放问题。
- **测量与建模的闭环。** 多级 Roofline 的参数（实际带宽、延迟、事务粒度）需要硬件计数器与微基准确认，工具与指标定义（如 MFU、Roofline 效率）归 [性能测量与基准](topic:sys.hw.measure)；如何把一次测量外推到不同 batch、序列长度、精度与多卡拓扑，同时报告不确定性，仍是工程实践中的开放问题。

## 自测与面试追问

1. **推导与多级模型题**：写出 Roofline 上界与脊点公式，并说明为什么 $T\ge\max(W/P_{\max},Q/\beta)$ 与 $P\le\min(P_{\max},\beta I)$ 等价。若 $P_{\max}=100$ TFLOP/s、$\beta=2$ TB/s，$W=10$ GFLOP、$Q=500$ MB，求 $I$、regime 与时间下界；再解释为什么一个 DRAM 算术强度为 1365 flop/byte 的 GEMM 仍可能被片上带宽限制，并用 $MR,NR$ 推导寄存器级算术强度、计算 ${MR=8,NR=6}$、BF16 的片上带宽要求。  
   *要点*：$I=20$ flop/byte $<50$，带宽受限；$T\ge\max(0.1\ \text{ms},0.25\ \text{ms})=0.25$ ms；上界吞吐 $=40$ TFLOP/s。两者等价由 $W=IQ$ 与 $I^*=P_{\max}/\beta$ 的分段讨论得到。$I_{\text{reg}}=2MR\,NR/((MR+NR)s)=96/28\approx3.43$ flop/byte；目标 100 TFLOP/s 需要约 29.2 TB/s 的 L1/共享存储读带宽；DRAM 屋顶只是其中一级，取最小后可能由片上屋顶限制。增大 $MR,NR$ 可提高 $I_{\text{reg}}$ 但受寄存器数量限制。
2. **注意力题**：推导单头标准注意力的核心浮点运算量 $4S^2d$ 与算术强度 $2d/s$；分块实现如何改变 HBM 流量？在什么情况下分块收益有限？  
   *要点*：$QK^\top$ 与 $PV$ 各 $2S^2d$；概率矩阵写+读约 $2S^2$ 元素（$2S^2s$ 字节），故 $I\approx2d/s$。分块避免物化，$K,V$ 重读约 $2S^2ds/B_r$ 字节，$I\approx2B_r/s$；收益受 $d$ 与 $B_r$、片上容量、softmax/反向重算与是否计算受限影响；当已计算受限或 $d$ 远大于 $B_r$ 时有限。
3. **Decode 题**：给 $N=7\times10^9$、$L=32$、$d_{\text{kv}}=d_{\text{model}}=4096$、BF16，写出 batch 1 decode 的 $W(T),Q(T)$ 与 $I(T)$，求 KV 与权重交叉的 $T^*$，并解释为什么 batch $B$ 不能根本解决长上下文带宽问题。  
   *要点*：$W=2N+4LTd$，$Q=2(N+2LTd)$，MHA+BF16 下 $I=1$ flop/byte；$T^*=N/(2Ld_{\text{kv}})\approx26\,703$；$T=4096$ 时 $Q\approx16.15$ GB、下界 8.07 ms（2 TB/s）。批处理使权重部分 $I$ 升到 $2B/s$，但 KV 字节与注意力运算都随 $B$、$T$ 线性增长，比值仍约 $2d_{\text{model}}/(s d_{\text{kv}})$，长上下文时 KV 主导。
4. **扩展题**：$p=0.95$、$P=64$ 时分别计算 Amdahl 与 Gustafson 加速比；解释 $p$ 的定义差异、强/弱扩展，并说明为什么实测效率可能低于 Amdahl 上界。  
   *要点*：Amdahl $1/(0.05+0.95/64)\approx15.42$，极限 20；Gustafson $0.05+0.95\times64=60.85$。Amdahl 的 $p$ 是固定问题中可并行比例；Gustafson 的 $p$ 是问题随 $P$ 扩展后并行部分占比。实测低于上界源于通信/同步、负载不均、内存带宽饱和、串行比例随规模变化与启动开销。
5. **GPU 最小模型题**：一个 warp 的 32 个线程按 128 字节跨步读取 4 字节 float，有效带宽比例约多少？若 8 个线程走分支 A、24 个走分支 B，两条路径耗时相同，分支执行效率如何变化？  
   *要点*：每线程各触及不同行/扇区，按 32 字节最小事务估算 32×32 B=1024 B 事务流量，有用 128 B，比例 12.5%；分支两路串行，耗时约 2 倍，平均 lane 利用率约 50%。具体事务粒度/调度细节归 GPU 主题。

## 参考资料与覆盖检查

- Williams, Waterman & Patterson, *Roofline: An Insightful Visual Performance Model for Multicore Architectures*（2009）：算术强度、脊点与屋顶模型（[roofline-2009](source:roofline-2009)）。
- NVIDIA, *CUDA C++ Programming Guide*（2025）：SIMT、线程层次、内存层次与合并访存的一手说明（[cuda-guide](source:cuda-guide)）。
- Kirk & Hwu, *Programming Massively Parallel Processors*（4th ed., 2022）：GPU 执行模型、内存层次与性能分析教材（[pmpp-4e](source:pmpp-4e)）。
- Abbott & Zardini, *FlashAttention on a Napkin: A Diagrammatic Approach to Deep Learning IO-Awareness*（arXiv 预印本, 2024）：注意力的 IO 感知图示分析（[flash-attention-napkin-2024](source:flash-attention-napkin-2024)）。
- Tejinder Singh, *The KV Cache Is the New Memory Wall*（arXiv 预印本 SoK, 2026-09-25）：长上下文 KV 缓存的算术强度、Roofline 与缓解方法分类（[kv-cache-memory-wall-2026](source:kv-cache-memory-wall-2026)）。

**覆盖检查。** 本单元覆盖要点：① Roofline 公式、脊点与算术强度——见“严格定义与推导”、图 1、例 1；② 多级 Roofline（缓存、DRAM/HBM、网络/通信）——见“多级 Roofline”、表 1、例 5 与 ring all-reduce 模型；③ Amdahl/Gustafson、强/弱扩展与加速比上界——见“Amdahl、Gustafson 与强/弱扩展”、表 2、例 4；④ GPU 最小必要执行模型（SIMT、内存层次）——见“GPU 的最小必要执行模型”及分支发散/合并访存算例；⑤ GEMM/attention/decode 的计算/访存/通信受限分析——见“工作负载案例”、表 3、例 2、3。**边界：** 本单元不教 SM/warp/occupancy/Tensor Core/CUDA/Triton，这些归 [GPU 硬件与内存层次](topic:sys.hw.gpu) 与 [GPU 内核与算子](topic:sys.hw.kernels)；测量工具、MFU 与基准归 [性能测量与基准](topic:sys.hw.measure)；分布式集合通信与训练并行策略归 [分布式训练与通信](branch:sys.train)；缓存/分块/布局机制见 [内存层次、数据布局与缓存友好性](unit:fnd.eng.hpc.memory)；BLAS 分层与 LAPACK 见 [向量化、BLAS/LAPACK 与并行分解](unit:fnd.eng.hpc.blas)；浮点与误差理论见 [IEEE 754、舍入误差、条件数与数值稳定性](unit:fnd.eng.hpc.floating)。
