---
uid: sys.hw.kernels.fusion
kind: unit
title: 算子融合与推理内核
description: 从垂直融合、水平融合到 GEMM epilogue，推导融合如何减少中间张量的 HBM 往返、何时收益被算力或寄存器压力抵消，并给出 RMSNorm、SwiGLU、RoPE、量化与数值验证的边界。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

Transformer 的一层里有许多“算得很少、却要读写大量数据”的小算子：残差相加、RMSNorm、RoPE 旋转、bias、SiLU 门控、量化与反量化。逐算子调用时，每个算子都从 HBM 读输入、写输出，中间张量在显存里来回搬运；当 token 数很多或层数很多时，这些逐元素操作本身成为带宽与启动开销的主要来源。例如对 8192 个 token、隐藏维度 4096 的 FP16 激活，一个张量就有 64 MiB；把“残差加 + RMSNorm”拆成两个 kernel，需要在 HBM 中多写一次、多读一次 64 MiB，合计 128 MiB 的额外往返。

融合（fusion）把多个算子合并进同一个 kernel：中间结果留在寄存器或共享内存，只把最终结果写回 HBM。它可以是沿着一条数据依赖链的垂直融合，也可以是多个输出共享同一输入的水平融合，还可以是嵌在 GEMM 收尾阶段的 epilogue 融合。学完本单元，你应能：

1. 区分垂直融合、水平融合与 GEMM epilogue 融合，说明它们各自删掉了哪些读写。
2. 写出融合前后字节数、算术强度与时间下界的公式，判断融合何时真正缩短端到端时间。
3. 说明 RMSNorm、SwiGLU、RoPE、采样与 GEMM epilogue 的融合位置、对布局与归约的要求。
4. 解释融合如何改变浮点舍入顺序、归约分组与量化尺度，并设计数值验证。
5. 识别“融合必然更快”“融合无损”“kernel 数减少就等于延迟下降”等误区，给出失效条件。

## 先修与直觉

先读 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda) 中共享内存、寄存器、合并访存与 occupancy 的部分，以及 [GPU 架构与性能模型](topic:sys.hw.gpu) 的 [存储层次与 HBM](unit:sys.hw.gpu.memory) 与 [Roofline](unit:sys.hw.gpu.roofline)。负载侧可看 [Transformer 块与归一化](topic:core.arch.block) 的 [FFN](unit:core.arch.block.ffn)、[位置编码与 RoPE](unit:core.arch.position.rope) 与 [注意力机制](topic:core.arch.attention)。

直觉上，融合像把流水线上相邻的几道工序搬到同一张工作台：上一道工序的结果还热乎，就直接交给下一道，不必先装箱入库再取出来。逐元素链的中间结果只被下一个算子使用一次，最适合这样处理；而归约（例如 RMSNorm 对整行求平方和、softmax 对整行求指数和）需要跨元素汇总，不能简单地在每个元素上独立完成，于是融合的难点从“搬数据”变成“归约何时完成、尺度何时确定”。

这个直觉有两个边界。第一，融合省的是**字节与启动次数**，不是数学运算量；如果某个算子或整条链已经是算力受限，省字节对总时间的影响有限。第二，融合会把多个算子的寄存器、共享内存与同步需求叠加到同一个 kernel 里；若超过每线程寄存器上限或降低 occupancy，可能得不偿失。因此“能融合”不等于“该融合”，必须按形状、瓶颈与数值契约判断。

## 定义、符号与假设

**定义（垂直融合）**：把生产者—消费者链上的多个算子合并进一个 kernel，使中间结果留在寄存器/共享内存而不写回 HBM。典型例子是“残差加 + RMSNorm”“bias + GELU”“GEMM + bias + 激活 + 量化”。

**定义（水平融合）**：把共享同一输入的多个独立算子合并进一个 kernel，只读一次输入、分别写出多个结果。典型例子是 QKV 投影、SwiGLU 的 gate/up 投影、多头共享输入的多个逐元素变换。

**定义（GEMM epilogue）**：矩阵乘主循环完成累加后、把寄存器中的累加器 tile 写回 HBM 之前的收尾阶段。epilogue 可做 bias、激活、残差加、转置、量化与类型转换；它不改变 GEMM 的主循环，但会增加非矩阵乘指令与寄存器压力。

**定义（中间张量）**：在未融合的计算图中必须写入 HBM 并由后续 kernel 读回的临时张量。若一个张量大小为 $S$ 个元素、每元素 $b$ 字节，消去它可节省一次写与一次读，即 $2Sb$ 字节（若它被多个消费者读取，要按读取次数计）。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $T,d$ | token 数、隐藏维度 | 元素个数 |
| $S=T\cdot d$ | 激活张量元素数 | 个 |
| $b$ | 每元素字节数 | FP16 为 2 B，FP8 为 1 B |
| $k$ | 垂直链上的算子数 | 个 |
| $e$ | epilogue 中逐元素算子数 | 个 |
| $M,N,K$ | GEMM 的输出/内积维度 | 元素个数 |
| $B_{\mathrm{HBM}}$ | 有效 HBM 带宽 | 算例取 3 TB/s（Hopper 调优指南口径） |

假设：逐元素算子对每个元素做的运算量近似相同；中间张量不跨 block 同步依赖（否则需要全局屏障或拆 kernel）；以 FP16/BF16 激活为主，归约与累加在 FP32 中完成；量化采用对称/非对称 scale 的块级方案。硬件数字以 Hopper 调优指南与 CUDA 编程指南为参考，不同 GPU 的带宽、寄存器与共享内存会改变收益比例。

## 机制推导：融合删掉了哪些字节

### 垂直融合的流量模型

设一条垂直链有 $k$ 个逐元素算子，输入与输出形状相同，各含 $S$ 个元素、每元素 $b$ 字节，中间张量也要写回 HBM；链的原始输入有 $m$ 份（$m=1$ 时只有一份输入，残差加时为 2）。未融合时第一个算子读 $m$ 份输入、写一份输出，其余 $k-1$ 个算子各读一次、写一次，总流量约为

$$
V_{\mathrm{unfused}} \approx (m+2k-1)\,S b .
$$

融合为一个 kernel 后，只读一次原始输入、写一次最终输出（若还有残差等额外输入，按输入份数增加一次读），于是

$$
V_{\mathrm{fused}} \approx 2Sb + (m-1)Sb,
\qquad
\Delta V \approx 2(k-1)Sb,
$$

若 kernel 受带宽限制、算力不是瓶颈，则时间近似按字节比例下降，理想加速上限为 $V_{\mathrm{unfused}}/V_{\mathrm{fused}}$；当 $m=1$ 时为 $k$ 倍。逐元素运算的算术强度很低：每个元素只做常数次运算（例如 $c$ 次 FLOPs），未融合链的算术强度约为 $c/(2b)$，融合后的强度约为 $kc/(2b)$。例如 $c=4$、$b=2$、$k=3$ 时强度从 1 提升到 3 FLOP/B，仍远低于拐点，因此融合后的逐元素链依然受带宽限制，收益主要来自少搬字节与少启动 kernel。

残差加 + RMSNorm 是更具体的例子。RMSNorm 定义为

$$
\operatorname{RMSNorm}(x)_i
=\frac{x_i}{\sqrt{\frac{1}{d}\sum_{j=1}^{d}x_j^2+\epsilon}}\cdot\gamma_i .
$$

它需要对整行做一次平方和归约，得到每行的标量缩放因子。未融合时需要先写回残差加的结果 $h=x+r$，再由 RMSNorm 读 $h$、归约、写 $y$；融合后同一个 block 读 $x$ 与 $r$，在寄存器/共享内存中完成加法、归约与归一化，只写 $y$。流量从 $5Td\cdot b$（读 $x$、读 $r$、写 $h$、读 $h$、写 $y$）降到 $3Td\cdot b$，每行省掉 $2Td\cdot b$ 字节。这里的归约要求 block 能覆盖整行（或分块后用在线归约），因此 $d$ 太大时要使用共享内存或多 pass，块内同步与归约延迟会成为新的成本。

### GEMM epilogue 融合

一个 $M\times N\times K$ 的 GEMM 有 $2MNK$ FLOPs，输出 $Y$ 占 $MNb$ 字节。若在 GEMM 之后接 $e$ 个逐元素算子（bias、激活、残差、量化等），未融合时每个算子都要读一遍、写一遍输出：

$$
V_{\mathrm{unfused}} \approx MNb + 2e\,MNb,
\qquad
V_{\mathrm{fused}} \approx MN b_{\mathrm{out}},
$$

其中 $b_{\mathrm{out}}$ 是最终输出精度（FP16 为 2 B，FP8 为 1 B）。融合把中间读写全部删掉，只剩一次最终写出。注意 GEMM 本身可能是算力受限的：若 $2MNK/P_{\mathrm{eff}}$ 远大于 $V/B_{\mathrm{HBM}}$，省掉的 epilogue 字节只占总时间的一小部分；真正的收益出现在 $M$ 较小、GEMM 受权重带宽限制，或 $N$ 很大、epilogue 张量很大的形状，以及大量层叠加后累积的带宽与启动开销。

epilogue 融合的可行性取决于操作是否“按输出元素局部”。bias、SiLU、GELU、乘法、类型转换、量化都可以对 tile 内的每个输出元素独立完成；跨行/跨列的归约（如行 softmax、按整行求量化 scale）则需要该行或该列的全部元素，若一个 block 的输出 tile 不完全覆盖该行/列，就必须额外归约或拆成单独 kernel。per-tensor 量化 scale 需要先扫一遍全张量，通常不能直接在一次 GEMM epilogue 内完成；per-block 或 per-channel scale 若与 tile 对齐则可以融合。这正是“融合位置”与数据布局共同决定的问题。

### 水平融合：共享读取

水平融合处理“同一输入、多个输出”的模式。设输入 $X$ 占 $Sb$ 字节，有 $q$ 个独立输出路径。未融合时每个路径各读一次 $X$，输入读取流量为 $qSb$；融合后只读一次，输入读取流量为 $Sb$，节省 $(q-1)Sb$ 字节。QKV 投影是典型：$q=3$，读 $X$ 从三次降到一次；SwiGLU 的 gate/up 投影是 $q=2$。但输出与权重仍要各自读写，若输入相对权重很小（例如 decode 阶段 $T=1$ 时 $X$ 只有几 KiB，而三个权重矩阵共 96 MiB），水平融合省下的输入字节可以忽略，反而可能因为两个 GEMM 的累加器同时驻留而增加寄存器压力。因此水平融合的收益条件是：共享输入占总流量的比例足够大（通常是 prefill 或 token 数很多），且合并后仍能保持 Tensor Core 的 tile 效率。

### RMSNorm、SwiGLU、RoPE 与采样的融合位置

| 算子/模式 | 典型融合方式 | 删掉的读写 | 约束与风险 |
| --- | --- | --- | --- |
| 残差加 + RMSNorm | 一个 block 读 $x,r$，块内归约，写 $y$ | 中间 $h$ 的写与读（$2Td b$） | 行归约需要整行或在线归约；$d$ 大时占共享内存；FP32 归约 |
| RMSNorm + GEMM | 预计算每行缩放因子，或在 GEMM 的 A 载入阶段归一化 | 归一化后的 $x$ 的写与读 | 行因子需先于 GEMM 完成；张量并行切分隐藏维时需跨卡归约，通常拆开 |
| SwiGLU（gate/up + 激活 + 乘） | 合并 gate/up 两个 GEMM 的输入读取，在 epilogue 做 SiLU 与逐元素乘；或把 SiLU 乘融合进 down GEMM 的载入阶段 | $g,u,h$ 中若干次写/读（最多 $4T d_{\mathrm{ff}} b$） | 双累加器使寄存器翻倍；门控维度大；SiLU 的指数/近似精度 |
| RoPE | 融合进 QKV 投影 epilogue 或独立逐元素 kernel；对 Q/K 的成对元素旋转 | 投影输出与旋转之间的写/读 | 需要 position id 与成对布局；cos/sin 精度；与 KV 布局、并行切分兼容 |
| 采样（softmax + top-k/top-p） | 将 logits 的 softmax、排序/选择与采样合并在一个或两个 kernel | 中间概率张量的写/读 | 词表很大时需要跨 block 归约/两阶段；排序与 tie-breaking；数值稳定 |
| GEMM epilogue（bias/激活/量化） | 累加器仍在寄存器时直接做 bias、激活、量化、类型转换 | 输出张量的多次读写（每次 $2MNb$） | 跨行/列 scale 不能局部完成；epilogue 过重会拖慢 Tensor Core；寄存器压力 |

RoPE 的旋转公式为（对每个二维对 $(x_{2k},x_{2k+1})$）：

$$
\begin{aligned}
x'_{2k} &= x_{2k}\cos\theta_k - x_{2k+1}\sin\theta_k,\\
x'_{2k+1} &= x_{2k}\sin\theta_k + x_{2k+1}\cos\theta_k,
\end{aligned}
\qquad
\theta_k=\mathrm{pos}\cdot\omega^{-2k/d}.
$$

它只依赖同一 token 的成对元素与位置，天然适合在 QKV 投影写出前完成：投影 tile 的列按头与维度排布，epilogue 按对读取寄存器中的结果，用 FP32 计算 cos/sin 与旋转，再转换回低精度写回。若把 RoPE 留作独立 kernel，则 Q/K 需要额外一次写与读；若在张量并行下每个 rank 只持有部分头维度，则旋转对必须落在同一 rank，切分布局要兼容，否则需要通信。RoPE 对数值也敏感：在 FP16 中直接乘加、或使用低精度三角函数表，可能在长位置外推时放大误差。

SwiGLU 的定义为

$$
\operatorname{SwiGLU}(x)=\operatorname{SiLU}(xW_g)\odot(xW_u),\qquad
\operatorname{SiLU}(z)=z\cdot\sigma(z).
$$

其中 $\sigma$ 是指数/logistic 函数。融合时可以用精确的 FP32 exp 实现，也可以用快速近似（例如基于 exp2 或查表的有理近似）；近似会影响门控在小值区的行为，进而影响训练稳定性与下游指标。若 gate/up 两个 GEMM 合并，每个输出元素需要两个 FP32 累加器；若 $BM\times BN$ 较大，寄存器数翻倍可能迫使减小 tile 或降低 occupancy，抵消融合收益。

### 数值精度与舍入顺序

融合改变了运算的顺序与分组，因此即使代数上等价，浮点结果也可能不同。加法不满足结合律：在 FP16 中，2048 的下一个可表示间隔是 2，因此按顺序计算 $2048+1+1+\cdots+1$（16 个 1）时，每次 $2048+1$ 都舍入回 2048，结果仍是 2048；若先把 16 个 1 相加得到 16，再加到 2048 上，结果是 2064，两者相差 0.78%。RMSNorm 的平方和、softmax 的指数和、LayerNorm 的均值方差都是长归约，融合会改变归约树的分组（例如从 32 线程的树形归约改为按 tile 归约），从而改变舍入误差。正确做法是把归约与累加放在 FP32、明确 $\epsilon$ 与饱和行为，并用参考实现比较最大绝对误差、相对误差与下游损失，而不是只看“输出看起来差不多”。

量化 epilogue 还引入尺度粒度问题。若把逐张量 scale 的计算挪进 epilogue，必须保证在写回之前已经看到整个张量（或对应通道/块）的极值；把 per-block scale 与 GEMM tile 对齐可以避免额外 pass，但块边界与量化格式要求不一致时，scale 的改变会显著影响离群值处理与精度。低精度训练中，融合的 SiLU、exp 近似与缩放顺序都可能改变数值轨迹；2026 年关于 FP4 注意力的研究就报告，在所测试的设置下，MXFP4 概率/值的训练轨迹全部发散，而保留 FP8 概率/值的匹配训练保持稳定（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）。这提醒我们，融合与低精度必须一起验证，不能假设“只是把算子合在一起”。

## 算法、伪代码与复杂度

下面给出一个融合“bias + 激活 + 量化”的 GEMM epilogue 骨架，展示输入输出与局部性要求。

```text
输入: A[M×K], B[K×N], bias[N], 量化参数 scale（按行/按块，需对齐 tile）
输出: C_q[M×N]（FP8 或 INT8），可选 C_fp16[M×N]
1  for 每个输出 tile (i, j)（覆盖 BM×BN）:
2      acc = zeros(BM, BN, FP32)
3      for k = 0 to K step BK:
4          acc += A[i·BM:(i+1)·BM, k:k+BK] × B[k:k+BK, j·BN:(j+1)·BN]
5      # epilogue：全部在寄存器/共享内存中完成，不写回中间张量
6      acc = acc + bias[j·BN:(j+1)·BN]            # 广播到 BM 行
7      acc = activation(acc)                      # 如 SiLU/GELU，FP32
8      q = quantize(acc, scale)                   # 块/通道 scale 必须与 tile 对齐
9      store C_q[i·BM:(i+1)·BM, j·BN:(j+1)·BN] = q
```

复杂度：主循环仍是 $2MNK$ FLOPs；epilogue 对每个输出元素增加常数次运算与一次最终写出，若中间算子 $e$ 个，未融合额外流量为 $2e\,MNb$，融合后为 $MN b_{\mathrm{out}}$；共享内存在主循环之外还要容纳 bias、scale 与临时结果，寄存器需容纳 $BM\times BN$ 的 FP32 累加器及 epilogue 临时量。若 epilogue 含跨行归约（例如行 softmax 或按行 max 量化），需要让一个 block 覆盖完整行或增加一次块间归约；若 block 只覆盖一行的一部分，就必须把 scale 的计算拆到单独的 pass，或放弃该融合。

对于“残差加 + RMSNorm”的融合 kernel，一种常见实现是每个 block 负责一行（或若干行）：读入 $x$ 与 $r$，在共享内存/寄存器中相加并累加平方和，块内归约得到 $\mathrm{rms}$，再用 $\gamma$ 缩放写回。其时间由每行读 $x,r$ 与写 $y$ 的 $3d b$ 字节决定，归约的树深度为 $O(\log d)$ 次块内同步；当 $T$ 很大、每行 $d$ 较小时，可以把多行放进一个 block 以提高占用率。若 $d$ 大到一行放不进寄存器，则需要分块归约两遍（第一遍求平方和、第二遍归一化），这会增加一次行读取或需要把整行留在共享内存。

## 手算示例

### 示例一：残差加 + RMSNorm 的垂直融合

取 $T=8192$ 个 token、$d=4096$、FP16，激活张量大小为 $8192\times4096\times2=67{,}108{,}864$ B $=64$ MiB。未融合时：

- 残差加：读 $x$（64 MiB）+ 读 $r$（64 MiB）+ 写 $h$（64 MiB）= 192 MiB；
- RMSNorm：读 $h$（64 MiB）+ 写 $y$（64 MiB）= 128 MiB；
- 合计 320 MiB。

融合后只读 $x$、$r$ 并写 $y$，共 192 MiB，节省 128 MiB。按 3 TB/s 计算：$320\ \mathrm{MiB}=335.5$ MB 对应 111.9 µs，$192\ \mathrm{MiB}=201.3$ MB 对应 67.1 µs，单次调用节省约 44.7 µs。若 32 层每层有两次这样的融合（例如注意力前与 FFN 前），共 64 次，节省约 2.86 ms 的纯带宽时间；对 8192 token 的大 batch prefill，这个数字相对 GEMM 的算力时间仍然较小，但在小 batch、长序列或带宽受限的推理阶段，占比会明显上升。这说明融合收益必须放回整个模型的瓶颈中衡量。

### 示例二：GEMM epilogue 量化

取 $M=N=4096$、FP16 输出 $Y$ 占 $4096\times4096\times2=32$ MiB。若先做 GEMM，再做 bias+SiLU，再做 FP8 量化：

- 未融合：GEMM 写 $Y$ 32 MiB；bias+SiLU 读 $Y$ 32 MiB、写 $Z$ 32 MiB；量化读 $Z$ 32 MiB、写 $Q$ 16 MiB；合计 144 MiB。
- 融合 epilogue：GEMM 完成累加后在寄存器中做 bias、SiLU、量化，直接写 $Q$ 16 MiB；节省 128 MiB（约 88.9%）。

节省的 128 MiB 在 3 TB/s 下约 44.7 µs。若 32 层每层有两次这类 GEMM（例如注意力输出投影与 FFN 下投影），32 层共节省 $64\times128\ \mathrm{MiB}=8\ \mathrm{GiB}$，约 2.86 ms 的带宽时间。与示例一相同，这是上限估算，未计 L2 命中、算子实际带宽效率与 GEMM 本身的算力时间；LLM 的许多“融合收益”指标应这样拆成字节、带宽时间与总时间占比，而不是只报一个加速比。

### 示例三：SwiGLU 消除中间张量

取 $T=4096$、$d_{\mathrm{ff}}=14336$、FP16，中间矩阵大小 $4096\times14336\times2=117{,}440{,}512$ B $=112$ MiB。未融合时，gate GEMM 写 $g$（112）、up GEMM 写 $u$（112）、逐元素读 $g,u$ 写 $h$（112+112+112）、down GEMM 读 $h$（112），中间张量相关流量共 $6\times112=672$ MiB。若把 gate/up 合并并在 epilogue 完成 SiLU 与相乘、只写 $h$，或在 down GEMM 载入时完成 SwiGLU，则中间流量降到 $2\times112=224$ MiB，节省 448 MiB，约 156.6 µs（3 TB/s 下）。但若中间层是计算受限的大 GEMM（例如上例三个 GEMM 合计约 $1.44$ TFLOP，在 400 TFLOP/s 下约 3.6 ms），这 0.16 ms 只占约 4%，说明融合的主要收益在访存受限或启动开销显著的场景。

### 示例四：FP16 归约顺序与 2048+1

FP16 在 $[2048,4096)$ 区间的可表示间隔为 2。把十六个 1 依次加到 2048 上：

$$
((((2048+1)+1)+\cdots)+1)=2048,
$$

因为每次 $2048+1$ 都落在中点并舍入回 2048；而先求 $1+1+\cdots+1=16$，再做 $2048+16=2064$，结果相差 16（约 0.78%）。RMSNorm 的平方和、softmax 的分母与任何长归约都会遇到同类问题，所以融合后的归约仍应在 FP32 中做，并与未融合参考比较误差，而不是用 FP16 树形归约追求“更快”。

## 变体、对比与权衡

| 融合类型 | 合并对象 | 节省的字节 | 主要收益条件 | 主要代价 |
| --- | --- | --- | --- | --- |
| 垂直融合 | 同一数据的逐元素链（残差、激活、归一化） | 每消去一个中间张量约 $2Sb$ | 链上的算子受带宽限制、张量足够大 | 归约/同步复杂度；寄存器与共享内存上升；数值顺序改变 |
| 水平融合 | 共享输入的多个输出（QKV、gate/up） | 每少读一次输入约 $Sb$ | 输入相对于权重足够大（prefill） | 双份累加器、寄存器压力；不同输出形状的调度复杂 |
| GEMM epilogue | bias、激活、残差、量化、类型转换 | 每融合一个逐元素算子约 $2MNb$ | 输出张量大、GEMM 受带宽限制或 epilogue 往返显著 | 非矩阵乘指令可能拖慢 Tensor Core；跨行/列 scale 无法局部完成 |
| 跨 kernel 重排（如把 SwiGLU 融进 down GEMM） | 中间激活与下一个 GEMM 的载入 | 中间张量的写与读 | 下一个 GEMM 的输入 tile 能自然融合该计算 | 需要该 GEMM 支持自定义载入；改变其流水与共享内存使用 |

对比不同方案的优先级时，可以按以下顺序判断：第一步看瓶颈是算力还是带宽（用 Roofline 与 profiler 确认）；第二步算清除目标融合能消去多少字节、对应多少时间；第三步看这些字节在端到端时间中的占比；第四步检查额外寄存器、共享内存、归约与同步是否让 occupancy/指令吞吐下降；最后验证数值误差。若前两步的字节收益很大但第四步的代价更大，融合只会把瓶颈从 HBM 转移到寄存器或指令发射。

## 常见误区、反例与失效条件

1. **“融合必然更快。”** 融合只减少字节与启动，可能增加指令、寄存器与同步。一个已经受 Tensor Core 算力限制的大 GEMM，在 epilogue 中塞入复杂激活或归约，可能拖慢主循环；一个 occupancy 本来就很紧的 kernel，合并后可能因寄存器溢出或每 SM block 数下降而变慢。反例：把需要整行归约的 softmax 硬塞进只覆盖部分行的 GEMM epilogue，就必须补一次跨 block 归约，收益被同步抵消。

2. **“融合是数值无损的。”** 逐元素算子按元素结合顺序可能等价，但归约、log-sum-exp、SiLU/exp 近似、量化 scale 与混合精度转换都会改变结果。2048+1 的 16 次累加手算出 0.78% 的差异；低精度注意力中，FP4 概率/值的训练轨迹在测试中发散，而保留 FP8 的训练保持稳定（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)）。融合必须配套误差测试（最大绝对/相对误差、ULP、长归约、边界值、下游损失与多随机种子），不能只检查一次前向。

3. **“kernel 数量减少就等于延迟下降。”** 启动开销只在 kernel 很短或 batch 很小时占显著比例；把两个耗时 1 ms 的 kernel 合成一个，省下的启动微秒数可以忽略。反过来，用 CUDA Graph 也能降低启动开销而不必改变算子边界（见 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)）。应先量化启动开销在端到端中的占比，再决定融合还是图捕获。

4. **“RMSNorm 可以无条件融进 GEMM。”** RMSNorm 的行缩放因子需要整行 $x$ 的平方和；如果 GEMM 的 K 维被张量并行切到多个 rank，或 $d$ 大到一行放不进片上，融合就需要跨卡/跨 block 归约，或先写一次归一化结果。此时“先做 RMSNorm、再做 GEMM”反而是更清晰且可并行的方案。RoPE 也有类似约束：旋转对必须落在同一 rank，且位置 id 与输出布局要对齐。

5. **“水平融合只要把多个 GEMM 写在一个 kernel 里就行。”** 水平融合要求两个输出共享同一个输入读取，但权重不同、输出维度可能不同；两个累加器同时驻留会成倍增加寄存器/共享内存，输出 tile 大小也可能被迫缩小。decode 阶段输入极小、权重占主导时，水平融合几乎不省字节；prefill 阶段输入较大时才值得。选择前应计算输入流量与权重流量的比例。

6. **“epilogue 融合可以随意做 reduce 或量化。”** epilogue 只能对当前 block 持有的输出 tile 做局部操作；per-tensor 或跨整行的 scale/softmax 需要看到全部元素，必须拆成单独 pass 或采用两阶段归约。把 scale 算错（例如只用 tile 局部 max 而声称是全局 scale）会造成量化溢出或精度骤降，是推理内核中常见但隐蔽的错误。

7. **“融合后的结果与 PyTorch 参考只差 1e-3，所以没问题。”** 误差要相对于数值范围、归约长度与下游敏感性判断；对于长上下文 softmax、RMSNorm 的 $\epsilon$、低精度训练，绝对误差会随序列长度与层数累积。应同时报告相对误差、最大值误差、逐层/逐 token 的分布，并在训练中比较损失曲线；仅凭单张量的一次比对不足。

## 2024 年后的前沿与开放问题

- **异步注意力中的融合与 epilogue 协同**：FlashAttention-3（[FlashAttention-3](source:flashattention-3)，预印本，2024）把 TMA 搬运、Hopper 异步矩阵乘与 warp 专门化同 softmax 交错执行；FlashAttention-4（[FlashAttention-4](source:fa4-2026)，预印本，2026）进一步在 Blackwell 上把软件模拟指数、条件 softmax 重标定、TMEM 与 2-CTA MMA 编进流水，说明“把 softmax 与 rescaling 融进矩阵乘”已是算法—内核协同设计的一部分，而不仅是把逐元素算子塞进 epilogue。其报告的数字（B200 BF16 最高 1613 TFLOP/s、71% 利用率；相对 cuDNN 9.13 最高 1.3×）依赖特定 GPU、精度与配置。
- **可定制推理内核与 JIT 融合模板**：作为 MLSys 2025 的同行评议工作，FlashInfer（[FlashInfer](source:flashinfer)）提供可组合的 KV 格式与 JIT 定制的注意力模板，把“融合哪些 epilogue、用什么 KV 布局”变成可按模型与硬件生成的配置；它在 SGLang、vLLM、MLC-Engine 中被集成，并报告了相对编译器后端的 29–69% ITL 降低等结果。本单元仅把它作为“融合与模板化定制”的系统例子；decode 注意力的 paged KV、split-KV 与调度细节见 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)。
- **块级 DSL 对融合的支撑**：Triton（[Triton 文档](source:triton-docs)，官方文档，2025）让研究者用块级 Python 写融合 softmax、GEMM epilogue 与逐元素链，autotune 决定 tile/warp/流水；它降低了融合的实现门槛，但布局转换、寄存器与流水仍会影响结果（见 [Triton 块级编程](unit:sys.hw.kernels.triton)）。
- **低精度融合的数值边界**：硬件感知 FP4 FA-4（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）把非因果 FP4 概率、FP8 梯度操作数与训练轨迹稳定性放在同一篇工作中讨论；它清楚表明“融合 + 低精度”必须作为数值系统来验证，推理与训练的可行边界不同。

开放问题：编译器如何自动判断哪些逐元素/归约可以安全融进 GEMM epilogue 或 attention 流水，并给出性能与数值保证？在张量并行、序列并行与 MoE 动态路由下，跨 rank 的归一化与量化 scale 如何融合？低精度训练中，融合带来的舍入顺序与近似函数误差如何纳入可复现契约？融合到何种程度会因寄存器/指令压力反噬，能否用静态模型预测而不靠穷举？这些问题与 [计算图与编译器](topic:sys.hw.compilers)、[低精度数值格式与训练数值](topic:sys.hw.precision)、[性能剖析、基准与能耗](topic:sys.hw.measure) 以及推理系统主题相关。

## 自测与面试追问

下面 5 题按概念、字节估算、失效诊断与设计顺序排列，供自测使用，并非企业真题。

**1. 概念：垂直融合、水平融合与 GEMM epilogue 融合分别删掉了哪些读写？** 垂直融合删掉同一数据链上中间张量的写与下一次读（每个中间张量约 $2Sb$）；水平融合让多个输出共享一次输入读取，省掉多余的输入读（约 $(q-1)Sb$）；GEMM epilogue 把 bias/激活/量化等操作放进累加器写回之前，省掉每个 epilogue 算子的读与写（每算子约 $2MNb$）。三者都不减少数学运算量，除非同时改变了算法。

**2. 计算：$T=8192$、$d=4096$、FP16，残差加 + RMSNorm 未融合与融合的流量、3 TB/s 下的时间，以及每次节省多少？** 张量 64 MiB。未融合：192+128=320 MiB，335.5 MB，约 111.9 µs；融合：读 $x,r$ 写 $y$ 共 192 MiB，201.3 MB，约 67.1 µs；节省 128 MiB，约 44.7 µs。

**3. 计算：$M=N=4096$、FP16 输出，GEMM 后接 bias+SiLU 与 FP8 量化，融合 epilogue 能省多少字节与时间？** 输出张量 32 MiB。未融合：GEMM 写 32 + bias/SiLU 读写 64 + 量化读写 48 = 144 MiB；融合只写 FP8 16 MiB，节省 128 MiB；3 TB/s 下约 44.7 µs。若只看单次，占比取决于 GEMM 算力时间；32 层每层两次则累积节省约 8 GiB、2.86 ms 的带宽时间（上限估算）。

**4. 诊断：一个融合了 SiLU 的 GEMM 比未融合的 GEMM + 独立 SiLU 还慢，可能是什么原因？** 先看 GEMM 是否本来就受算力限制，epilogue 的非矩阵乘指令与 exp 拖慢了 Tensor Core 流水；再看寄存器：SiLU 临时量或双累加器导致溢出或 occupancy 下降；检查 block tile 是否因 epilogue 被迫缩小、共享内存是否不足；检查是否因跨行 scale/归约引入了额外同步；最后用 profiler 对比两者的指令吞吐、寄存器溢出、occupancy 与带宽利用率，而不是只看字节数。

**5. 设计：把 RMSNorm 融进 GEMM、把 SwiGLU 融进 down GEMM、把 RoPE 融进 QKV 投影，各自需要注意什么？** RMSNorm 需要整行平方和：若 GEMM 的 K 维被张量并行切分或一行放不下，要先做行归约或保留独立 kernel；SwiGLU 融进 down GEMM 要求该 GEMM 支持自定义 A 载入（读 gate 与 up、算 SiLU 乘），会改变其共享内存与流水，也要注意 SiLU 精度与双份输入流量；RoPE 要在投影 epilogue 中按头内成对维度旋转，确保位置 id 可用、cos/sin 在 FP32 计算、旋转对不被张量并行拆散，并验证长位置外推的误差。

**6. 计算：FP16 中顺序加 16 个 1 到 2048 与先加 1 再相加，结果差多少？这说明了什么？** 顺序加得到 2048（每次 1 被舍入掉），先合并得到 $2048+16=2064$，相差 16（约 0.78%）。说明长归约的舍入顺序与分组会影响结果，RMSNorm/softmax 等融合归约应使用 FP32 并对不同分组做数值验证。

## 参考资料

- [FlashAttention-3](source:flashattention-3)：预印本（2024）；Hopper 上的异步流水、warp specialization 与 softmax/矩阵乘交错，是“计算与融合流水协同设计”的代表。
- [FlashInfer](source:flashinfer)：同行评议（MLSys 2025）；可组合 KV 格式与 JIT 定制注意力模板，体现推理内核的模板化融合与调度。
- [FlashAttention-4](source:fa4-2026)：预印本（2026）；Blackwell 上的软件模拟指数、条件重标定、TMEM/2-CTA MMA 与 epilogue/流水协同。
- [硬件感知 FP4 FA-4](source:fp4-fa4-2026)：预印本（2026）；FP4 概率、FP8 梯度与训练轨迹稳定性的数值边界。
- [Triton 文档](source:triton-docs)：官方文档（2025）；块级 DSL 与融合 kernel 的实现方式，详见 [Triton 块级编程](unit:sys.hw.kernels.triton)。

## 覆盖检查与边界

本单元覆盖了知识数据中的全部要点：① 垂直融合（逐元素链）与水平融合（多输出共享读取）如何减少访存，并给出字节与时间公式；② GEMM epilogue 融合 bias、激活与量化，避免额外全局内存往返；③ 融合改变数值精度与舍入顺序，需要与数值稳定性一起验证（FP16 归约手算、低精度注意力证据）；④ 聚焦 elementwise、RMSNorm、SwiGLU、RoPE 与 GEMM epilogue 的融合，并包含采样这一逐元素/归约融合的例子。边界：本单元不覆盖在线 softmax 与反向重计算（见 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)）；本单元不展开 paged KV、split-KV、GQA/MLA 头布局与 FP4 KV 内核，它们归 [Decode 注意力与生成内核](unit:sys.hw.kernels.decode)，KV 管理归 [KV 缓存与推理系统](topic:sys.inf.kv)；CUDA 线程与共享内存机制见 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)；Triton 块级实现见 [Triton 块级编程](unit:sys.hw.kernels.triton)；图级融合、Inductor 调度与编译 pass 归 [计算图与编译器](topic:sys.hw.compilers)；低精度格式与训练数值归 [低精度数值格式与训练数值](topic:sys.hw.precision)。
