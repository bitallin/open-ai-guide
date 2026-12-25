---
uid: sys.hw.gpu.tensorcore
kind: unit
title: "Tensor Core 与矩阵单元"
description: "解释单条 warp 级 MMA 指令如何完成小矩阵乘累加、为何吞吐远超标量 CUDA Core，并梳理 Ampere、Hopper、Blackwell 的指令形状、布局、精度格式与结构化稀疏约束。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

A100 的 FP32 CUDA Core 峰值是 19.5 TFLOPS，而同卡 FP16 Tensor Core 峰值是 312 TFLOPS，相差 16 倍；H100 的 FP16 稠密 Tensor Core 峰值 989 TFLOPS，FP8 再翻倍到 1,979 TFLOPS。Transformer 里的 QKV 投影、输出投影、FFN 与注意力中的 $QK^\top$、$AV$ 几乎都是矩阵乘；如果继续用标量 FMA 一条一条算，SM 的 64 个 FP32 核心即使 100% 忙碌也远远喂不饱大模型。** Tensor Core（矩阵单元）** 就是为此设计的专用数据通路：它把“小矩阵乘累加”做成一条 warp 级指令，在一个指令槽内完成远多于标量 FMA 的乘加。

但 Tensor Core 不是“免费加速”：它只接受特定的输入格式、矩阵形状与数据布局，累加结果按严格的 fragment 分布写回寄存器或 Tensor Memory；精度从 FP16/BF16 降到 FP8/FP6/FP4 会改变数值误差；结构化稀疏要求权重满足 2:4 模式。写内核时必须让 tiling、shared memory 布局、寄存器分配与指令形状严丝合缝，否则要么无法使用 Tensor Core，要么用了却因 padding、bank 冲突或精度回退而达不到预期。

学完本单元，你应能：① 由峰值反推每 SM 每周期的 Tensor Core 吞吐并与标量 FMA 对比；② 写出 `mma.m16n8k16`、`wgmma.m64nNk16`、`tcgen05` 的形状、操作数与累加器位置，区分 warp、warpgroup 与单线程发射；③ 解释 FP16–FP4 及 MX/NVFP4 块缩放输入与 FP32 累加，判断何时可低精度、何时回退；④ 由 fragment、swizzle、K-major/MN-major 说明 tiling 如何契合硬件并估算 padding 浪费；⑤ 解释 2:4 稀疏的吞吐收益、压缩与适用前提。

## 先修与直觉

先修是 [SM 与线程执行模型](unit:sys.hw.gpu.sm) 的 warp 与寄存器模型、[寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 的分块与 bank 概念，以及 [神经网络与反向传播](topic:fnd.dl.architecture) 的矩阵乘维度约定；要理解低精度格式的位级定义，可参考 [低精度数值格式与训练数值](topic:sys.hw.precision) 与其中的 [数值格式与硬件支持](unit:sys.hw.precision.formats)。

直觉上，标量 CUDA Core 像一排会计，每人每周期用计算器做一次乘加；Tensor Core 像一台**小矩阵冲压机**：你把 16×16 与 16×8 的两块薄板送进去，机器一次冲出 16×8 的累加板。机器速度快，但进料必须按它的夹具尺寸切好、按指定方向摆放；换更薄的材料（FP8/FP4）能冲得更快，但薄板的精度损失要自己承担。

边界有三：第一，Tensor Core 只负责矩阵乘累加，softmax、LayerNorm、激活仍由 CUDA Core 完成；第二，它的“快”是**每周期吞吐**快，不是单条指令延迟低，一条 MMA 需多个周期，必须靠并行与流水掩盖；第三，累加器位置随代际变化：Ampere/Hopper 在寄存器，Blackwell 的 `tcgen05` 放进独立的 TMEM，改变了寄存器压力与内核结构。

## 定义、符号与精度假设

**定义（MMA 与形状）。** MMA（Matrix Multiply-Accumulate）指令计算 $D = A B + C$，其中 $A \in \mathbb{R}^{m \times k}$、$B \in \mathbb{R}^{k \times n}$、$C, D \in \mathbb{R}^{m \times n}$。形状记号 $m \times n \times k$ 分别表示输出行数、输出列数与归约维长度；一条指令的乘加数为 $m n k$，浮点运算数为 $2 m n k$。不同代际的指令在各线程之间以固定方式分布操作数与累加器（称为 **fragment** 或 **layout**），内核对不上布局就要额外做 shuffle 或转置。

**定义（发射模型）。** Ampere 的 `mma.sync` 是 **warp 级**同步指令，由 32 个线程共同执行，调用前数据必须已在各线程寄存器中；Hopper 的 `wgmma.mma_async` 是 **warpgroup 级**（128 线程 = 4 warp）异步指令，操作数可来自 shared memory 描述符；Blackwell 的 `tcgen05.mma` 是 **单线程发射**的异步指令，累加器位于 TMEM，可通过 `cta_group::2` 让两个 CTA 协作完成更大的 $M$。**Tensor Memory（TMEM）** 是 Blackwell 每 SM 256 KB 的专用存储，按 128 行 × 512 列 × 32 位编址。

**精度格式与假设。** 下表列出常见输入格式的位宽分配；它们通常以 FP32 累加（低精度路径以指令文档为准）。

| 格式 | 位宽（符号+指数+尾数） | 动态范围/分辨率要点 | 典型硬件支持 |
| --- | --- | --- | --- |
| TF32 | 1+8+10 | 与 FP32 同指数、尾数截到 10 位 | Ampere 起 Tensor Core |
| BF16 | 1+8+7 | 与 FP32 同指数，数值范围大、精度低 | Ampere 起 |
| FP16 | 1+5+10 | 尾数较 BF16 多 3 位，范围较小 | Volta/Ampere 起 |
| FP8 E4M3 / E5M2 | 1+4+3 / 1+5+2 | 范围与精度取舍不同，需缩放 | Hopper 起 |
| FP6 / FP4（E2M1） | 6 位 / 4 位 | 必须配块缩放才能用于训练/推理 | Blackwell 起 |
| MXFP8/MXFP6/MXFP4 | 块内共享 E8M0 指数 | OCP MX：32 个元素共享一个缩放 | Blackwell（PTX `mxf8f6f4`/`mxf4`） |
| NVFP4 | 4 位元素 + 块级 E4M3 缩放 | 16 个元素一块，另有张量级缩放 | Blackwell |

**硬件配置假设。** 本文以 A100 SXM 80GB（108 SM，约 1.41 GHz）、H100 SXM 80GB（132 SM，约 1.8 GHz 等效频率）和 B200（第 5 代 Tensor Core、HBM3e）为例；峰值为**厂商标称**的稠密或稀疏口径，可达值随内核、形状与功耗变化。数据见 [Hopper 架构博客](source:hopper-blog)、[Blackwell 架构页](source:blackwell-blog)、[PTX ISA](source:ptx-isa) 与 [CUDA C++ Programming Guide](source:cuda-guide)。

## 从标量 FMA 到 Tensor Core 的吞吐推导

A100 的 64 个 FP32 CUDA Core 每 SM 每周期执行 64 次 FMA，即 $64 \times 2 = 128$ FLOP；乘以 108 个 SM 与 1.41 GHz 得

$$
108 \times 1.41 \times 10^9 \times 128 \approx 1.95 \times 10^{13}\ \text{FLOP/s} = 19.5\ \text{TFLOPS},
$$

与官方 FP32 峰值一致。反过来由 Tensor Core 峰值求每周期吞吐：

$$
\frac{312 \times 10^{12}}{108 \times 1.41 \times 10^9} \approx 2048\ \text{FLOP/周期/SM} = 1024\ \text{MAC/周期/SM}.
$$

A100 每个 SM 有 4 个 Tensor Core（对应 4 个调度器分区），每个每周期 256 次 MAC，是每个 CUDA Core 的 256 倍；整 SM 的 Tensor Core FP16 吞吐是 FP32 CUDA Core 的 $2048/128 = 16$ 倍。若与 FP16 的标量路径（`HFMA2` 向量半精度，约为 FP32 的 2 倍）相比，Tensor Core 仍快约 8 倍。

**单条指令的周期数。** Ampere 的 `mma.sync.aligned.m16n8k16` 完成 $16 \times 8 \times 16 = 2048$ 次 MAC，即 4096 FLOP。按每 SM 2048 FLOP/周期计，一条指令在整 SM 上相当于 2 个周期；分到发出它的那个 Tensor Core（512 FLOP/周期），需要 8 个周期完成。也就是说，一个 warp 调度器每隔 8 个周期才能消化一条 `m16n8k16`；只要每个分区有足够多可发射 MMA 的 warp，Tensor Core 就能被填满。

**代际提升的来源。** H100 的 FP16 稠密峰值 989 TFLOPS 约为 A100 的 3.2 倍，可拆为：

$$
\frac{989}{312} \approx \frac{132}{108} \times \frac{1.83}{1.41} \times \frac{4096}{2048} \approx 1.22 \times 1.30 \times 2.00 \approx 3.17.
$$

即 SM 数量增加约 22%、等效频率提高约 30%、每 SM 每周期吞吐从 2048 翻倍到 4096 FLOP。Blackwell 的 FP16 绝对峰值与 SKU、稀疏口径相关，本文不引用未核对的具体数字；厂商页面把 FP8 与 FP4 作为吞吐提升的主要方向，并强调第 5 代 Tensor Core 支持块缩放格式（[Blackwell 架构页](source:blackwell-blog)）。

## 分块形状、布局与异步指令机制

### 三代指令的对照

| 代际与指令 | 发射单位 | 典型形状（m×n×k） | 累加器位置 | 完成/同步方式 |
| --- | --- | --- | --- | --- |
| Ampere `mma.sync` | 1 warp（32 线程） | m16n8k16（FP16/BF16）、m16n8k8（TF32）、m16n8k32（FP8/INT8） | 寄存器 fragment | 同步指令，结果立即可用 |
| Hopper `wgmma.mma_async` | 1 warpgroup（128 线程） | m64nNk16（FP16/BF16，N 为 8 的倍数，最大 256）、m64nNk32（FP8） | 寄存器 fragment（每线程多个 FP32） | `commit_group`/`wait_group` 或 mbarrier |
| Blackwell `tcgen05.mma` | 单线程发射（异步） | M=64/128，N 最大 256，K=16（FP16）/32（FP8）；`cta_group::2` 时 M 可扩到 256 | TMEM（256 KB/SM） | `tcgen05.commit` + mbarrier；`tcgen05.ld` 读回 |

具体合法组合与变体以 [PTX ISA](source:ptx-isa) 为准；表中形状是常用代表值，不是全部指令清单。

### 操作数布局：为什么 tile 要“契合硬件”

以 Ampere `m16n8k16` 为例，A 的 16×16 fragment 与 B 的 16×8 fragment 分布在 32 个线程的寄存器中，通常由 `ldmatrix` 从 shared memory 以 8×8 子块加载；C/D 的 16×8 累加器每线程持有 4 个 FP32。若 shared memory 行宽不作 swizzle（异或置换），`ldmatrix` 会触发 bank 冲突；矩阵按 MN-major 存放时需转置或布局变换。Hopper 的 `wgmma` 从 shared memory 描述符直接读取 A/B，并规定 swizzle 模式（32B/64B/128B）；Blackwell `tcgen05` 可从 shared memory 或 TMEM 取操作数，累加器固定在 TMEM。

tile 形状不匹配会造成直接浪费。用 `m16n8k16` 计算 $M = 20$ 的输出需向上取整到 2 个 16 行 tile（32 行），**padding 浪费** $1 - 20/32 = 37.5\%$；$M = 17$ 时浪费 47%。$K$ 不是 16 的倍数时还要在最后补零。Hopper 的 m64 形状使小 $M$ 的 padding 更严重，因此小 batch 或 decode 常合并请求或改用非 Tensor Core 路径。

### 精度与累加的边界

FP16/BF16/TF32/FP8 输入通常以 FP32 累加，这保证**累加阶段**不易溢出或丢精度，但**不能恢复输入量化已丢失的信息**：FP32 权重与激活截成 FP8 E4M3 会引入约 $2^{-4}$ 量级的相对分辨率，长归约、大激活或小梯度时可能需缩放、离群值处理或回退 BF16/FP32。块缩放用共享指数把块内元素归一化，以表示范围换有效精度；误差传播与训练配方属于 [低精度数值格式与训练数值](topic:sys.hw.precision)。**吞吐、显存与数值精度是三个独立维度，不能只看 TFLOPS 选格式**。

### 异步与 2-CTA 编程模型

Hopper 的 `wgmma` 把 MMA 变成异步操作：warpgroup 发出指令后不等待结果，用 `commit_group`/`wait_group` 控制流水深度；配合生产者 warp 用 TMA 搬数据、消费者 warpgroup 做 MMA 的 **warp specialization**，可把搬运与计算重叠（细节见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations) 与 [FlashAttention-3](source:flashattention-3)）。

Blackwell 的 `tcgen05` 把发射粒度降到**单线程**：一个线程发指令，整块 CTA 的 Tensor Core 执行，累加器写进 TMEM，寄存器开销大幅下降；`cta_group::2` 允许 cluster 内两个 CTA 组成一对，各提供 128×N 的累加器、共享 B 操作数，一起计算 256×N 的输出块。两个 CTA 必须在同一 cluster 内成对调度并同步；细节见代际单元。

## 结构化稀疏的机制与收益边界

NVIDIA 从 Ampere 起提供 **2:4 结构化稀疏** Tensor Core：沿归约维 $K$ 每 4 个连续元素中允许 2 个非零，权重（或激活）按该模式压缩存储，指令的 $K$ 维翻倍（如 FP16 为 `m16n8k32`、对应的稀疏 `wgmma` 也把有效 K 扩大），从而在相同周期内完成 2 倍于稠密口径的 MAC。硬件把 2 倍称为 **sparse 峰值**：H100 的 FP16 稠密 989 TFLOPS 对应稀疏 1,979 TFLOPS，FP8 稠密 1,979 对应稀疏 3,958 TFLOPS。

**存储与元数据。** 每 4 个元素一组：存 2 个 FP16 非零值，并为每个非零值存 2 位位置索引（共 4 位元数据/组）。每组占用 $2 \times 16 + 4 = 36$ bit，稠密 4 个 FP16 占 64 bit，压缩比 $64/36 \approx 1.78$ 而非 2 倍；数据是 FP8 时元数据占比更高。因此**计算吞吐**上限是 2 倍，**访存流量**最多降到约 1/1.78；对受 HBM 限制的算子，2 倍算力未必兑现为 2 倍加速。

**适用前提。** 权重必须预先满足 2:4 模式（训练时剪枝与微调，或结构约束训练）；内核与库必须支持稀疏 MMA 的压缩布局与元数据；小 $K$、不规则形状或动态稀疏无法使用。稀疏后的精度损失与恢复成本也需评估。更要避免把稀疏峰值当作“免费 2 倍速”：在带宽受限的解码中，若权重仍以接近稠密的字节量读取，稀疏只减少计算不减少数据。

## 算法伪代码与复杂度

下面以 Ampere 风格的 warp 级内核为例，展示一个 block 如何用 shared memory 分块、`ldmatrix` 装载 fragment、再循环调用 `mma.sync`；真实内核还会加双缓冲、swizzle 与寄存器分块。

```text
输入: A[M×K], B[K×N] (FP16/BF16), 输出 D[M×N] (FP32)
      每 warp 负责 WM×WN 输出（例如 WM=64, WN=32），K 分块 BK=16
1  for each block tile (m0, n0):
2      把 A[m0..m0+WM, k..k+BK] 与 B[k..k+BK, n0..n0+WN] 搬入 shared memory（swizzle）
3      for k0 = 0; k0 < K; k0 += BK:
4          __syncthreads()                 # 等本 stage 的块就绪
5          for each warp w in block:
6              for mi, ni in warp 的输出子块:
7                  load A_frag ← ldmatrix(A_shared[mi, k0..k0+16])
8                  load B_frag ← ldmatrix(B_shared[k0..k0+16, ni])
9                  mma.sync(D_frag[mi][ni], A_frag, B_frag)   # 16×8×16
10          __syncthreads()                 # 允许覆写 shared memory
11     store D_frag 到 D[m0..][n0..]
复杂度: FLOPs = 2MNK（与基础 GEMM 相同）；指令数 → 每 16×8×16 块 1 条 MMA；
        每条 MMA 4096 FLOP；shared memory ≈ (WM + WN)·BK·b（可按 stage 乘倍数）。
```

复杂度层面，Tensor Core 不改变 GEMM 的 $O(MNK)$ 运算量，只把每条指令覆盖的运算从 2 FLOP 提升到 4096 FLOP（Ampere FP16），并改变寄存器/共享内存布局与流水需求。

## 手算示例

### 手算 1：A100 与 H100 的 GEMM 峰值时间

取 $M = N = K = 4{,}096$，FP16/BF16 输入：$\text{FLOPs} = 2 \times 4096^3 = 1.374 \times 10^{11}$。

- A100（312 TFLOPS 稠密）：$1.374 \times 10^{11} / 312 \times 10^{12} = 0.440$ ms；
- H100（989 TFLOPS 稠密）：$1.374 \times 10^{11} / 989 \times 10^{12} = 0.139$ ms；
- H100 FP8（1,979 TFLOPS）：若用 FP8 执行同一规模，理想峰值时间 0.069 ms，但输入已量化，结果不再是同一数值问题。

按 60% 的 Tensor Core 利用率（MFU）折算，H100 的 FP16 GEMM 约需 0.23 ms；这比 HBM 分块模型（tile 256 时 0.32 ms）还低，说明真实内核必须依赖 L2 复用与流水线。

### 手算 2：一个 FFN 层的计算与数据量

取 $T = 8{,}192$ 个 token、$d = 4{,}096$、$d_{\text{ff}} = 11{,}008$ 的 SwiGLU 风格 FFN（忽略 GLU 的额外门控项，先算三个线性层 $d \to d_{\text{ff}}$ 与 $d_{\text{ff}} \to d$）：

$$
\text{FLOPs} = 2 \times T \times \left(3 \times d \times d_{\text{ff}}\right)
= 2 \times 8192 \times 3 \times 4096 \times 11008
\approx 2.216 \times 10^{12}.
$$

权重参数量 $3 \times 4096 \times 11008 = 1.353 \times 10^{8}$，BF16 占 270.5 MB；输入、中间激活与输出合计约 0.5–0.8 GB。取 Bytes $\approx 0.765$ GB，则 $I \approx 2.216 \times 10^{12}/7.65 \times 10^{8} \approx 2{,}900$ FLOP/Byte，远高于 H100 FP16 拐点 295，属于算力受限算子。H100 上算力时间 $2.216/989 = 2.24$ ms，带宽时间 $0.765/3350 = 0.23$ ms；若 MFU 为 60%，这一层约 3.7 ms。

## 对比与权衡

**为什么不是所有矩阵乘都直接用最大的形状？** 形状越大 padding 浪费越小、吞吐越高，但要装得下累加器与操作数；当 $M$ 或 $N$ 小（如 decode 单 query），大 tile 大部分行是零，反而浪费算力。因此小矩阵常用较小形状、合并请求，或改用 CUDA Core 路径。

## 常见误区、反例与失效边界

1. **误区：可以拿不同精度的 TFLOPS 直接横比“快几倍”。** H100 的 FP8 稠密 1,979 TFLOPS 是 FP16 989 的 2 倍，但同一模型用 FP8 会改变数值分布与收敛；稀疏 1,979 与稠密 989 也是不同问题。比较时必须写清 GPU、精度、稠密/稀疏、是否含累加口径。
2. **误区：调用了 Tensor Core 就能达到峰值。** Tensor Core 只负责乘加，softmax、归一化、数据搬运、epilogue 仍在 CUDA Core 或访存单元；若 tile 不匹配、布局需重排、occupancy 不足或 bank 冲突，实测利用率可能只有峰值的 20%–40%。[FlashAttention-3](source:flashattention-3)（2024，预印本）围绕 Hopper 异步 WGMMA 与 TMA 重写流水，正是因为“异步”与“数据供给”必须同时优化。
3. **误区：稀疏 Tensor Core 的 2 倍峰值等于 2 倍加速。** 2:4 模式要求权重符合特定结构，需要剪枝/微调；元数据与布局带来额外开销；受带宽限制的算子不会因计算峰值翻倍而变快。不同负载的稀疏化精度损失差异很大。
4. **误区：FP32 累加让 FP8 与 FP16 一样精确。** 累加精度只影响归约阶段的舍入，输入被截断到 FP8 后丢失的低位信息无法恢复；块缩放改善动态范围但引入缩放误差。是否可用 FP8/FP4 取决于模型规模、激活离群值与训练配方。
5. **误区：所有 GPU 的 MMA 形状都是 16×8×16。** 16×8×16 是 Ampere FP16 的 warp 级形状；Hopper WGMMA 是 m64nNk16 级别、Blackwell `tcgen05` 是 M=64/128 的单线程异步指令，TF32/FP8 的 K 维也各不相同。
6. **失效条件：** 输入维度不是指令 K 的整数倍时需补零；`wgmma` 要求整个 warpgroup 参与且地址/描述符对齐；`tcgen05` 的 TMEM 分配、释放与 `ld` 必须成对同步；2-CTA 未成对调度会报错或死锁。

## 2024 年后的前沿与开放问题

Tensor Core 的基础吞吐模型已经稳定，2024 年后的变化集中在**异步化、低精度块缩放与编程模型**。NVIDIA 的 [Hopper 架构博客](source:hopper-blog)（2022，工程博客）给出 WGMMA 与 warp specialization 的最初设计；[Hopper 微基准论文](source:hopper-bench-2024)（2024，预印本，arXiv:2402.13499）对 H100 的 Tensor Core 峰值与可达吞吐做了实测。Shah 等的 [FlashAttention-3](source:flashattention-3)（2024，预印本，arXiv:2407.08608）展示了如何用 Hopper 异步 WGMMA + TMA 与 FP8 把注意力内核推向算力上限，同时控制 FP8 误差。Blackwell 一侧，[Blackwell 架构页](source:blackwell-blog)（2026 官方页面）给出第 5 代 Tensor Core、FP4 与 Transformer Engine 的定位；[PTX ISA](source:ptx-isa)（2026 官方文档，9.5 版）给出 `tcgen05`、TMEM 与 `mxf8f6f4`/`mxf4`/`mxf4nvf4` 的指令与格式定义。

开放问题：① FP4/FP6 训练在什么模型规模与层类型上可以稳定替代 FP8/BF16，如何设计缩放与回退策略；② 块缩放格式在真实内核中的支持不完全，编译器与库能否自动生成高效内核；③ TMEM 只有 256 KB/SM，多个 CTA 并发时如何分配与调度；④ 2-CTA 的成对调度对 cluster 尺寸与负载均衡的影响；⑤ 稀疏能否扩展到 2:4 之外的模式，仍缺乏硬件与算法共识。

## 自测与面试追问

以下 3 题按概念、计算与诊断递进，并非企业真题。

**1. 概念：Tensor Core 的峰值为什么不能按“一条指令的延迟”来理解？** 峰值是吞吐指标（每周期完成多少 MAC），单条 MMA 需要多个周期（A100 上 `m16n8k16` 约 8 周期/分区）。要靠多个 warp/warpgroup 或异步流水持续填满才能接近峰值。

**2. 计算：H100 稠密 FP16 989 TFLOPS、132 SM，每 SM 每周期约多少 FLOP？`wgmma.m64n256k16` 需要多少周期？** 按约 1.83 GHz 折算，$989 \times 10^{12}/(132 \times 1.83 \times 10^9) \approx 4096$ FLOP/周期/SM；一条 `m64n256k16` 为 $2 \times 64 \times 256 \times 16 = 524{,}288$ FLOP，在整 SM 上约 128 个周期。

**3. 诊断：一个 16×4096×4096 的 GEMM 用 m64 形状的 WGMMA，利用率很低，为什么？** $M = 16$ 向上取整到 64，padding 浪费 $75\%$；且只产生约 $16 \times 4096$ 个输出，tile 数少、warpgroup 并行度不足。应改用 warp 级 `mma.m16n8k16`、合并小矩阵或转置让 $M$ 变大，并检查是否受带宽限制。

## 参考资料

- [NVIDIA Hopper Architecture In-Depth](source:hopper-blog)：工程博客（2022）；Tensor Core 代际与 WGMMA 设计背景。
- [CUDA C++ Programming Guide](source:cuda-guide)：官方文档（2025）；warp 级 MMA 与寄存器/共享内存约束。
- [FlashAttention-3](source:flashattention-3)：预印本（arXiv:2407.08608，2024）；Hopper WGMMA、TMA 异步与 FP8 的内核实践。
- [NVIDIA Blackwell Architecture](source:blackwell-blog)：官方架构页（2026）；第 5 代 Tensor Core、FP4 与块缩放定位。
- [NVIDIA PTX ISA](source:ptx-isa)：官方文档（2026，9.5 版）；`tcgen05`、Tensor Memory、`mxf8f6f4`/`mxf4` 指令与形状。

## 覆盖检查与边界

本单元覆盖 `sys.hw.gpu.tensorcore` 的全部 4 个要点：① 单条 warp 级 MMA 指令完成小矩阵乘累加，吞吐远高于标量 FMA（m16n8k16 周期推导与 16 倍对比）；② 支持 FP16/BF16/TF32/FP8 及 FP6/FP4（含 MX/NVFP4 块缩放）输入与 FP32 累加，Hopper WGMMA 与 Blackwell `tcgen05`/TMEM 带来异步与 2-CTA 编程模型；③ 分块形状（16×8×16、64×256×16 等）必须通过 tiling 与 layout 契合硬件；④ 结构化稀疏要求 2:4 等特定模式（机制与压缩比）。

边界划分：寄存器/共享内存容量、bank 冲突与 HBM 分块流量在 [寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory)；warp 调度与 occupancy 在 [SM 与线程执行模型](unit:sys.hw.gpu.sm)；TMA、mbarrier、cluster、warp specialization、`tcgen05` 流水与 TMEM 分配见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations)；低精度格式位级定义、误差传播与训练配方属于 [低精度数值格式与训练数值](topic:sys.hw.precision)。
