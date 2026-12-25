---
uid: sys.train.moe.kernels
kind: unit
title: "MoE 内核、token 置换与路由重放"
description: "讲清 token 排序置换与 grouped GEMM 的布局和索引开销、融合 dispatch/combine 与共享/细粒度专家的内核组织、路由重放对可复现与训练-推理一致性的作用，以及显存峰值和微基准定位方法。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

稠密 FFN 是一个大 GEMM；MoE 层是“很多小 GEMM + 路由 + 搬运”。每个 token 激活 $k$ 个专家，不同专家收到不同数量的 token；若对每个专家分别启动 GEMM，启动开销与低占用会拖垮效率，若把所有 token 拼成一个矩阵，又需要先按专家重排（permutation）并在输出时还原（unpermutation）。DeepGEMM 的 grouped GEMM 只在 M 维分组、要求每段按 GEMM 的 M block 对齐（仓库提供 `get_mk_alignment_for_contiguous_layout()`）；DeepEP 的 dispatch 直接产出按专家分组且对齐的“展开布局”，与 grouped GEMM 对接；Olmo-core 2026 预印本则用 NVSHMEM rowwise EP 把每个 token 直接写进专家 buffer，声称避免 dispatch/combine 的置换开销。这些设计都在回答同一个问题：**怎样让稀疏、变长、跨 GPU 的专家计算在 Tensor Core 上接近稠密 GEMM 的效率，同时控制置换、索引与显存开销？**

另一个常被忽视的问题是“路由是不是可复现的输入”。路由器在近阈值 token 上可能因内核、精度、并行布局不同而选出不同专家；激活重计算时若重新路由，前向与反向的专家指派可能不一致；RL 中 rollout 引擎与训练引擎的差异会放大这种不一致；检查点恢复、EP 重排、路由重放（routing replay）则用于固定或复用路由表。内核与路由表既是性能问题，也是训练-推理一致性与可复现性问题。

学完本单元，你应能：① 写出 token 排序/置换、分组 GEMM 与 unpermute 的数据布局和复杂度，估算索引与 padding 开销；② 解释融合 dispatch/combine、共享专家与细粒度专家如何组织内核；③ 说明路由重放的机制、存储成本与失效边界；④ 估算激活、路由表、通信 buffer 与工作区的显存峰值；⑤ 用微基准与剖析把层时间拆成路由、置换、dispatch、专家 GEMM、combine，并定位主要开销。

## 先修与直觉

需要 [GPU 编程与算子](topic:sys.hw.kernels) 中的 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)、[算子融合与推理内核](unit:sys.hw.kernels.fusion) 与 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)；需要 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm) 的 dispatch/combine 数据流、[负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance) 的专家负载概念，以及 [混合专家模型（MoE）](topic:core.arch.moe) 的 [专家专化、细粒度与共享专家](unit:core.arch.moe.experts) 与 [稀疏路由与门控](unit:core.arch.moe.routing)。本单元不重讲 CUDA 线程/共享内存基础，只讲 MoE 特有的数据布局与内核组织；FP8 数值格式与训练配方见 [低精度数值格式与训练数值](topic:sys.hw.precision)。

直觉上，MoE 内核像邮局分拣：先把所有信件（token）按邮编（专家）倒进连续格口（permutation），一个分拣机按格口边界连续处理（grouped GEMM），最后按原地址把回信投回去（unpermute）。若每个专家自己开一台分拣机（逐专家启动），机器启动次数多、每台只分几封信时利用率低；若先分拣再统一处理，分拣本身有索引与搬运成本，而且每个格口必须对齐到机器的“批次大小”（M block），格口太空时 padding 浪费。共享专家是“每封信都必经的公共窗口”，不参与分拣，可以用大而整齐的稠密 GEMM 处理，甚至与路由专家的 dispatch 重叠。

边界：直觉假设“专家形状相同、只按 M 分组”。现实中专家组数、每专家 token 数（$M_e$）差异大，有些专家 $M_e=0$；grouped GEMM 仍要为每个非空专家建立组边界与对齐；decode 的 token 数少且 CPU 不知道计数，需要 masked grouped GEMM 配合 CUDA Graph；小数量的 token 让 kernel 落回延迟/启动受限，而不是带宽或算力受限。

## 定义、符号与假设

| 符号 | 含义 | 口径 |
| --- | --- | --- |
| $N$、$k$、$E$ | token 数、每 token 激活专家数、专家数 | 一个微批/一个 EP rank 的本地 token 与全局专家 |
| $d$、$d_{\mathrm{ff}}$、$b$ | 隐藏维度、专家中间维度、每元素字节 | BF16 的 $b=2$，FP8 的 $b=1$ |
| $M_e$ | 专家 $e$ 实际收到的 token 数（指派数） | $\sum_e M_e=Nk$，忽略丢弃/重复 |
| $a$ | grouped GEMM 的 M 对齐粒度 | 示例取 $a=128$；实际由库/内核配置 |
| $\pi$ | 排序后的指派到原 token 的映射 | 长度 $Nk$ 的索引数组 |
| $o_e$ | 专家 $e$ 的段起始偏移 | 前缀和，长度 $E+1$ |

**定义（grouped GEMM 与对齐）**：对每个专家 $e$，输入为 $X_e\in\mathbb{R}^{M_e\times d}$ 与三个权重矩阵 $W_{g,e},W_{u,e}\in\mathbb{R}^{d\times d_{\mathrm{ff}}}$、$W_{d,e}\in\mathbb{R}^{d_{\mathrm{ff}}\times d}$，先算

$$
Y_e=\Big(\operatorname{SiLU}\!\left(X_eW_{g,e}\right)\odot\left(X_eW_{u,e}\right)\Big)W_{d,e}\in\mathbb{R}^{M_e\times d}.
$$

grouped GEMM 把 $E$ 个专家段的 $M$ 行拼成一个连续矩阵，给定段偏移 $o_e$ 与各自权重；DeepGEMM 的 contiguous 布局要求每段 $M_e$ 向上对齐到 $a$：$M'_e=\lceil M_e/a\rceil a$（非空时；$M_e=0$ 的专家跳过或也按 0 段处理），因此实际执行的行数 $\sum_e M'_e$ 可能大于 $Nk$。masked grouped GEMM 则用 mask 只计算有效行，适合 decode/CUDA Graph 下 CPU 不知道 $M_e$ 的情况。

**定义（permutation 与索引开销）**：路由产生长度 $Nk$ 的指派列表（token id、expert id、门控权重）。计数排序得到每个专家的数量 $M_e$ 与前缀偏移 $o_e$，并产生 $\pi$：第 $j$ 个排序位置对应哪个原 token。gather 阶段按 $\pi$ 把 $X[t]$ 写进 $X_{\text{exp}}[j]$；专家 GEMM 后按 $\pi$ 反查，把 $Y_e$ 的对应行加权累加回输出 $Z[t]$。索引本身需要：$\pi$（4 或 8 B/指派）、$o_e$（$(E+1)\times4$ B）、门控权重（2 或 4 B/指派），以及可选的 top-$k$ 专家 id（2 或 4 B/指派）。

**定义（路由重放）**：把参考前向（reference pass）的每层路由结果（top-$k$ 专家 id，必要时加门控权重或排序布局）保存下来，在后续需要一致性的前向/反向/重算或另一个引擎中复用这些索引，而不是重新计算 top-$k$。它固定的是“哪些 token 去哪些专家”的离散决策，不固定专家 GEMM 的数值。

**假设**：复杂度与显存数字按单 rank、单层、单次前向计；忽略共享专家（除非明说）、激活重计算、通信 buffer 的跨层复用细节。硬件峰值引用 H100/H800 级 BF16 989 TFLOPS、FP8 1979 TFLOPS（厂商标称，见 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore)）；内存带宽用 H100 SXM 3.35 TB/s 作为拐点参考（见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)）。对齐粒度 $a=128$ 只是示例，具体值以 DeepGEMM 等库的实际配置为准。

## 数据布局、置换与分组 GEMM 的机制

**计算量。** 不考虑 padding 时，专家 GEMM 总计算量为

$$
F_{\text{grouped}}=\sum_e 2 M_e\,(3\,d\,d_{\mathrm{ff}})=6\,Nk\,d\,d_{\mathrm{ff}},
$$

与稠密 FFN 的 $6N d d_{\mathrm{ff}}$ 相比多出 $k$ 倍（每 token 激活 $k$ 个专家）。考虑对齐后为 $6\,(\sum_e M'_e)\,d\,d_{\mathrm{ff}}$，定义 padding 放大因子

$$
\rho=\frac{\sum_e M'_e}{Nk}\le 1+\frac{(a-1)E_{\text{active}}}{Nk},
$$

其中 $E_{\text{active}}$ 是非空专家数；每个非空专家最多多 $a-1$ 行。若 $M_e\bmod a$ 近似均匀，平均 padding 约为 $(a-1)/2$ 行/专家，但各专家 token 数若刚好接近对齐粒度的小倍数（如都等于 32），实际 padding 会远高于该平均估计，应按 $\sum_e\lceil M_e/a\rceil a$ 逐个计算。$Nk$ 越小、$E$ 越大、$a$ 越大，$\rho$ 越大；这就是细粒度专家（$E$ 大、每专家 $d_{\mathrm{ff}}$ 小）对 kernel 不友好的定量来源。

**索引与置换成本。** 计数排序/直方图复杂度 $O(Nk+E)$；gather 与 scatter 各读写 $Nk\cdot d$ 个元素，即 $O(Nkdb)$ 字节；索引数组 $O(Nk)$。单独看字节，索引相对数据很小（$d=4096$、BF16 时每个指派的数据 $8$ KiB，而索引不到 10 B），但 gather/scatter 是**随机访存 + 小粒度**：每个 token 的 $d$ 个元素要按 $\pi$ 写到不连续位置，L2 命中差、容易出现低带宽；而且若不用融合，permute 与 unpermute 各要启动 kernel、读写一遍 $Nkdb$。因此成本不只是“10 B/指派”，而是“两遍随机搬运 + 启动/同步”。把 permutation 融进 dispatch/combine（网络发送时直接写目标专家桶）能省掉这两遍；Olmo-core 的 rowwise EP 更进一步，用 NVSHMEM 把 token 直接写入专家 buffer 并保持专家内行布局，声称省掉 dispatch/combine 置换开销（预印本报告，配置依赖）。

**专家 GEMM 的算术强度。** 对单个专家的权重复用，FLOPs 为 $2M_e\cdot3dd_{\mathrm{ff}}$，权重读取字节为 $3dd_{\mathrm{ff}}b$，因此

$$
I_e \approx \frac{2M_e\cdot 3dd_{\mathrm{ff}}}{3dd_{\mathrm{ff}}b}=\frac{2M_e}{b}\ \text{FLOP/Byte}.
$$

BF16（$b=2$）时 $I_e\approx M_e$；H100 的 BF16 拐点约 $989/3.35\approx295$ FLOP/Byte，所以一个专家若只收到 $M_e\ll295$ 个 token，即使 grouped GEMM 把启动开销摊掉，它仍然受权重带宽限制（除非权重能从 L2 复用或多专家共享权重缓存）。FP8 下 $I_e=2M_e$，拐点约 $1979/3.35\approx591$，阈值仍是 $M_e\approx295$。这解释了为什么“把专家切得更细”能提升模型表达/专化，却可能降低内核效率：每专家 token 数变少，权重复用不足；需要更大的 batch、更少的专家或更细的 GEMM 分块/专家合并策略来补。

**共享专家与细粒度专家的布局。** DeepSeekMoE（ACL 2024）把专家切成更细的 $mN$ 个并激活 $mK$ 个，同时隔离 $K_s$ 个共享专家。系统上这带来两类 GEMM：路由专家用 grouped GEMM（变长 $M_e$、按专家分组）；共享专家总是对所有 token 生效，可当作稠密 FFN 用普通大 GEMM 计算（$N$ 行，形状整齐、权重大且可被多个 token 复用），其输出与路由专家加权和相加。共享专家的代价是它的大小与激活不被路由摊薄，且在 EP 下通常需要在每个 EP rank 上复制（或按 TP 切分）；但它没有 dispatch/combine 流量，kernel 可以与 all-to-all 重叠、占用被通信留出的空档。细粒度专家的 kernel 组织则要在段多、段小、对齐 padding 大之间取舍，常见手段是 grouped GEMM + 对齐、masked grouped GEMM、把多个小专家打包到同一 kernel、或在 decode 阶段用专门的低延迟路径（DeepEP 低延迟内核 + DeepGEMM masked grouped GEMM）。

**路由重放：机制、代价与边界。** 路由重放的基本流程是：参考阶段保存每层的 `topk_idx`（必要时 `topk_weights` 与专家/rank 映射）；重放阶段跳过 router 的 top-$k$ 选择，直接用保存的索引（门控权重可重算或复用）构造 dispatch 与 combine。它服务四类场景：① 激活检查点重算：反向重算前向时用同一路由，避免近阈值 token 因内核/精度差异换专家，保持前向/反向一致；② 训练-推理或 rollout-training 一致性：RL 采样引擎与训练引擎的 kernel、精度、并行布局不同，重放采样时的路由可减少概率比偏差（工程背景见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)）；③ 可复现性：同输入在不同并行度/检查点恢复/专家重放下复现路由；④ 调试：固定路由以隔离“是路由变化还是数值变化”。

代价主要在存储与映射：每层重放表大小约 $Nk(4+2)$ 字节（top-$k$ 索引 4 B、BF16 权重 2 B；若只存索引则 $4Nk$）。取 $N=4096$、$k=8$：索引 128 KiB、权重 64 KiB，合计 192 KiB/层；58 个 MoE 层约 11.1 MiB/rank/microbatch，相比单层输入激活 $Ndb=4096\times7168\times2\approx56$ MiB（58.7 MB），路由表只占约 0.3%。边界：重放固定的是参考策略的路由；若期间权重已更新（RL 多步更新、持续预训练），旧路由可能与新策略分布不匹配，需要重新采样或限制重放窗口；若专家放置/副本数变化（EPLB 重排），必须把逻辑专家 id 映射到新物理位置；若 token 顺序/打包变化，索引也需重排；重放不解决专家 GEMM 本身的数值差异，只消除离散指派差异。

## 算法流程与伪代码

下面给出“计数排序—gather—grouped GEMM—scatter-add”的伪代码，输入含路由结果与专家权重；复杂度按单 rank 计。融合 dispatch/combine 时第 3–4 步与网络发送/接收合并，第 7 步与 combine 合并。

```text
输入: X[N × d], topk_idx[N × k], topk_w[N × k], {W_e[e]}
1  flat_e ← reshape(topk_idx, [N·k]); flat_w ← reshape(topk_w, [N·k])
2  counts[e] ← 直方图(flat_e)                 # O(N·k + E)
3  offsets ← prefix_sum(counts)                # 长度 E+1
4  π ← 按 flat_e 稳定排序的指派序号 (计数排序)   # O(N·k + E)
5  X_exp[j] ← X[token_of(π[j])]               # gather; 可融合进 dispatch
6  for each 非空专家 e:
7      M'_e ← ceil(counts[e]/a)·a
8      Y_exp[offsets[e] : offsets[e]+M'_e] ←
           SwiGLU_GEMM(X_exp[offsets[e]:...], W_e)   # 一次/少量启动
9  Z ← zeros(N × d)
10 for j in 0..N·k-1:
11     t ← token_of(π[j])
12     Z[t] += flat_w[j] · Y_exp[offsets[flat_e[j]] + rank_in_e(j)]
输出: Z[N × d], counts, offsets, π  (可复用于反向与路由重放)
复杂度: 索引 O(N·k + E); 数据搬运 O(N·k·d) 元素;
        独立 GEMM 计算 6·N·k·d·d_ff FLOPs (padding 后按 M'_e 计)
```

反向需要 dgrad 与 wgrad：dgrad 类似前向的 grouped GEMM（权重转置），wgrad 需要按专家对 token 维度归约；DeepGEMM 提供 K 轴分组的接口用于 MoE 权重反向（要求 M、N 固定），避免为每个专家单独启动。若使用激活重计算，第 5–8 步会在反向重做，路由表与 `π` 应复用或按确定性规则重算。

## 手算示例：对齐填充、显存峰值与微基准归因

**算例 A：对齐 padding 的放大。** 取 $N=1024$、$k=2$，则 $Nk=2048$ 个指派；对齐 $a=128$。

- $E=64$、均匀路由：平均每专家 32 个 token；非空专家 $M'_e=128$，总执行行数 $64\times128=8192$，$\rho=8192/2048=4$。padding 浪费 75% 的 M 行，等价于计算量从 $6\times2048\times d\,d_{\mathrm{ff}}$ 涨到 4 倍。
- $E=16$、均匀路由：平均每专家 128 个 token，恰好对齐，$\rho\approx1$（若某专家略少/略多仍有小幅 padding）。
- $E=64$ 但只有 32 个专家非空：执行行数 $32\times128=4096$，$\rho=2$；说明“实际活跃专家数”比名义 $E$ 更影响 padding。
- 若把 $N$ 增到 4096（$Nk=8192$，$E=64$ 平均 128/专家），$\rho\approx1$。因此细粒度专家需要更大的 token 批量、更小的对齐粒度，或接受 padding 换取模型质量。

**算例 B：激活、路由表与 buffer 的显存峰值。** 取 $N=1024$、$k=2$、$d=4096$、$d_{\mathrm{ff}}=1024$、BF16（$b=2$）、$E=64$ 放在 $EP=8$ 上（每 GPU 8 个专家）：

- 输入激活 $X$：$1024\times4096\times2=8$ MiB。
- dispatch 展开激活 $X_{\text{exp}}$：$2048\times4096\times2=16$ MiB（每 rank 接收的指派数期望也是 $Nk$）。
- 专家中间（gate/up 两份）：$2048\times1024\times2\times2=8$ MiB；专家输出 $2048\times4096\times2=16$ MiB；combine 输出 $1024\times4096\times2=8$ MiB。
- 路由概率（fp32）：$N\times E\times4=1024\times64\times4=256$ KiB；topk_idx $2048\times4=8$ KiB；topk_w $2048\times2=4$ KiB；offsets $65\times4=260$ B；若 FP8 且激活按 $1\times128$ 分块量化，scale 数 $2048\times(4096/128)=65\,536$，fp32 占 256 KiB。
- 专家权重（每 GPU 8 个）：单专家 $3\times4096\times1024=12.58$M 参数，BF16 约 25.2 MB，8 个约 201.3 MB。通信 buffer 另按 `num_max_tokens_per_rank` 预留（通常大于单层切片，需单独核算）。
- 峰值估算：若 dispatch 展开激活、中间与输出同时存活约 $16+8+16+8=48$ MiB（不计权重与 buffer），相比稠密 FFN 的 $X$ 8 + gate/up 4 + down 8 = 20 MiB，约 2.4 倍。若 $N=4096$、$k=8$、$d=7168$（DeepSeek-V3 风格），单层展开激活就达 $4096\times8\times7168\times2\approx469.8$ MB，是必须用 FP8 dispatch、激活重计算与微型 micro-batch 的原因。

**算例 C：路由重放表的成本。** 同算例 B：若只存 topk 索引，$Nk\times4=8$ KiB/层；加 BF16 权重为 12 KiB/层；58 层约 0.68 MiB/rank/microbatch。取 $N=4096$、$k=8$ 时约 192 KiB/层、58 层 11.1 MiB。与激活相比很小，适合在需要一致性的路径（重算/RL 对齐）上保存；但若每个 microbatch 都缓存很多层的路由表，仍要计入激活/临时显存预算，并在反向用完后释放。

**算例 D：微基准归因。** 假设某 MoE 层在 $T_{\text{layer}}$ 内的观测占比为：路由 top-$k$ 3%、permute/index 12%、dispatch 20%、专家 GEMM 50%、combine 10%、其他 5%（这是便于说明的示例拆分，不是实测）。定位步骤：① 用 Nsight Systems 时间线看到每个 kernel 的时长与间隙，确认是否有独立的 permute kernel；② 用同一 batch/shape 单独跑 DeepGEMM grouped GEMM，算有效 TFLOPS $=6(\sum M'_e)dd_{\mathrm{ff}}/t_{\text{gemm}}$，与按 $\sum M'_e$ 的峰值比，判断是 padding、小 $M_e$ 权重带宽，还是 tile/调度问题；③ 用 DeepEP 或自写 microbench 只跑 dispatch/combine（无 GEMM），测单方向时间与字节；④ 扫 $k$、$N$、$E$、对齐粒度，观察 permute 占比与 GEMM 有效算力如何变化；⑤ 若 permute+index 超过 10% 且 dispatch 已融合，检查是否多做了一遍 gather/scatter，或排序/索引被放在 CPU/同步路径。注意 profiler 会改变时序，需用 CUDA event 与开关对照复核。

## 变体、比较与权衡

| 布局/实现 | M 维处理 | 启动次数 | padding | 适用 |
| --- | --- | --- | --- | --- |
| 逐专家循环 GEMM | 各自 M | $E$ 次（或非空专家数次） | 无强制对齐 | 原型/专家极少；小 $M_e$ 时启动与占用差 |
| grouped GEMM（contiguous） | 拼接连续 M，N/K 固定 | 1 次或少量 | 每段对齐到 M block | 训练前向/反向、预填充；DeepGEMM 采用 |
| masked grouped GEMM | 连续 M + mask | 1 次 | 只算有效行，但形状固定 | decode/CUDA Graph；CPU 不知道每专家计数 |
| 融合 dispatch/combine（DeepEP） | 输出展开布局，直接对齐 | 通信与布局融合 | 对齐在通信/布局内处理 | 训练/prefill 的 dispatch/combine |
| rowwise EP（Olmo-core 2026） | token 直接写入专家 buffer | 消除独立置换 | 依赖行布局 | 预印本报告；需 NVSHMEM 与设备调度 grouped GEMM |

共享专家与路由专家的内核组织对比：

| 维度 | 路由专家（grouped） | 共享专家（dense） |
| --- | --- | --- |
| token 集合 | 每 token 的 $k$ 个指派 | 全部 $N$ 个 token |
| GEMM 形状 | 变长 $M_e$，需对齐/分组 | 固定 $N$，规整大 GEMM |
| 通信 | 需 dispatch/combine | 不参与路由，无 all-to-all |
| 显存 | 按 $E/EP$ 分片 | 通常每 EP rank 复制或按 TP 切 |
| 重叠机会 | dispatch/combine 可与计算并发 | 可与 all-to-all 并行填空档 |
| 失效 | 小 $M_e$ 权重带宽、padding | 不参与路由，可能成为显存/计算大头 |

路由重放与“重算路由”的对比：重算路由成本低（只需 $N\times E$ 的门控计算与 top-$k$）、不占存储，但可能因内核/精度/并行布局不同产生不同指派；重放路由需要保存索引、在专家重排时要重映射、在策略更新后可能过时，但能保证离散决策一致。常规预训练在确定性 kernel 下可只重算；激活重算、RL 对齐、跨引擎复现与调试更适合重放。

## 常见误区、反例与失效条件

1. **误区：grouped GEMM 消除了所有 MoE 开销。** 它消除了逐专家启动与小矩阵开销，但不消除 padding、索引/置换、dispatch/combine 与负载不均；细粒度专家（$E$ 大、$M_e$ 小）仍会受权重带宽与对齐限制，见算例 A。
2. **误区：permutation 的字节小所以可以忽略。** 索引确实只有几字节/指派，但 gather/scatter 是对 $Nkdb$ 数据的随机搬运；不融合时会多两遍内核与随机访存，在时间线上可能占 10% 以上。用“索引字节/数据字节”估成本会低估它。
3. **误区：路由重放能保证训练-推理完全一致。** 重放只固定 top-$k$ 离散选择；门控权重若重算、专家 GEMM 的精度/累加顺序不同、combine 的求和顺序不同，数值仍会不同；权重更新后旧路由也可能与当前策略不匹配。它降低不一致，不是消除所有数值差异。
4. **误区：共享专家没有通信所以免费。** 共享专家不参与 all-to-all，但它的权重与激活通常在每个 EP rank 上复制（或需要 TP 切分），可能是显存与计算的大头；它也可以用大 GEMM 与 dispatch 重叠，但会占用原本给通信/其他计算的 SM。
5. **误区：CUDA Graph 下 MoE 也能用固定形状的普通 grouped GEMM。** decode 的每专家 token 数由数据决定、CPU 侧拿不到；需要 GPU 侧计数、masked grouped GEMM 或固定容量的通信/GEMM 形状，并把动态计数留在设备侧，否则要么破坏 CUDA Graph，要么每步同步。
6. **误区：只要换更快的 GEMM 库就能提升 MoE 层吞吐。** 若层时间被 dispatch/combine、permute 或负载不均主导，更快的 GEMM 只会放大不平衡；应先用微基准（算例 D）确认专家 GEMM 占比与有效 TFLOPS，再决定优化顺序。

**失效条件**：$M_e=0$ 的专家要跳过，但前缀和/对齐代码若处理不好会越界；对齐粒度不一致（DeepEP 的 `expert_alignment` 与 DeepGEMM 的 `get_mk_alignment_for_contiguous_layout()` 不匹配）会导致布局错位或额外拷贝；token 丢弃会改变 $Nk$ 与段边界，使重放索引失效；top-$k$ 并列/近阈值在非确定性内核下会翻转；EPLB/专家复制改变物理映射时旧重放表需重映射；FP8 的 $1\times128$ 分块在跨专家段边界处要保证 scale 对齐。

## 2024 年前沿与开放问题

**内核库与开源系统。** [DeepGEMM 仓库](source:deepgemm-repo)（开源项目，2025，未同行评议）提供 FP8/BF16 GEMM 与 MoE 相关的 grouped kernel：contiguous 布局只按 M 分组、N/K 固定，要求各专家段按 M block 对齐（`get_mk_alignment_for_contiguous_layout()`）；提供 masked grouped GEMM 供 decode/CUDA Graph 使用、K 轴分组接口供 MoE 权重反向；仓库 2025-04-18 的更新声称在 H800 上达到最高 1550 TFLOPS（项目自称、形状与配置未在摘要中给出，不可当作普适性能）。[DeepEP 仓库](source:deepep-repo)（开源项目，2025，未同行评议）的展开布局、`expert_alignment` 与 FP8 dispatch 与 grouped GEMM 对接。DeepSeek-V3 技术报告（2024）的显存优化（重算 RMSNorm 与 MLA up-projection、缓存 SwiGLU 输入并重算输出、FP8 激活缓存）说明内核与显存策略必须一起设计；DeepSeekMoE（ACL 2024，同行评议）从架构侧定义了细粒度与共享专家，为内核组织设定了形状。

**2026 预印本的信号。** [Olmo-core](source:olmo-core-moe-2026)（预印本，2026）报告：用 NVSHMEM 的 rowwise EP 把 token 直接写入专家 buffer，避免 dispatch/combine 置换开销；把路由元数据留在 GPU、用设备调度的 grouped GEMM 实现“无同步 EP”；集成 MXFP8 降低计算、激活显存与传输；同时报告 Token Gerrymandering（路由器可学习“黑”负载均衡损失）与重叠通信可能拖慢计算。这些结果绑定 NVL8 B300 等硬件，仍待独立复现。路由重放在公开系统论文中的系统化报告仍少，更多出现在 RL 训练-推理一致性的工程实践中（见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)）。

开放问题：如何在 $M_e$ 很小且波动时让 grouped GEMM 保持高 Tensor Core 利用率（padding-free/变长 tile、专家分块合并）；如何把路由、permute、通信与 GEMM 融合成更少的启动与更少的显存往返；如何为 masked/动态形状 kernel 提供确定性且可复现的浮点顺序；如何在 FP8/MXFP8/FP4 下保持分段对齐与缩放因子一致；如何以统一微基准报告“路由/置换/通信/GEMM”占比；如何把路由重放做成跨引擎、跨并行度、跨检查点的标准机制。

## 自测与面试追问

以下 4 题按概念、计算、设计与诊断递进，用于自测，并非企业真题。

**1. 概念：grouped GEMM 相比逐专家 GEMM 解决了什么，没解决什么？** 它把多个专家的 M 行拼成一次（或少量）启动的 GEMM，减少启动开销、提高张量核占用；但不消除每专家 $M_e$ 变长与对齐 padding、不消除索引/置换、也不消除跨机 dispatch/combine 与负载不均。

**2. 计算：$N=2048$、$k=2$、$E=64$、对齐 $a=128$、均匀路由，padding 放大因子 $\rho$ 与总执行行数？** $Nk=4096$，平均每专家 64 个 token；每个非空专家对齐到 128，总执行行数 $64\times128=8192$，$\rho=2$。若 $N$ 翻倍到 4096，平均每专家 128，$\rho\approx1$。

**3. 设计：decode 阶段 token 少、CPU 不知道每专家计数，要求 CUDA Graph 重放，如何组织 kernel？** 用 GPU 侧接收计数与 masked grouped GEMM（固定最大形状 + mask 只算有效行），配合低延迟 dispatch/combine 与 CUDA Graph 捕获；或固定容量 + 允许丢弃/放置，但要记录丢弃率与对延迟/质量的影响；不能每步做 CPU 同步取计数，否则破坏图捕获与延迟。

**4. 诊断：MoE 层吞吐只有理论专家 GEMM 的 40%，如何用微基准定位？** 先拆层时间：路由/permute/dispatch/GEMM/combine 各占多少；单独跑 grouped GEMM 算有效 TFLOPS（按 $\sum M'_e$ 与实际 FLOPs 两个口径），检查 $M_e$ 分布、padding 因子、对齐是否匹配 DeepEP 输出；单独跑 dispatch/combine 看通信时间与重叠；若 GEMM 有效算力低且 $M_e$ 小，考虑增大 batch、减少专家数或改对齐/分块；若 permute 占比高，考虑融合 dispatch/combine 或 rowwise EP；若通信占比高，回到通信单元查路由与放置。

## 参考资料

- [DeepGEMM repository](source:deepgemm-repo)：开源项目（2025，未同行评议）；FP8/BF16 GEMM、contiguous grouped GEMM、masked grouped GEMM、K 轴分组与对齐接口。
- [DeepEP repository](source:deepep-repo)：开源项目（2025，未同行评议）；展开布局、`expert_alignment`、FP8 dispatch、dispatch/combine 内核。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告（arXiv 预印本，2024）；FP8、重算与激活缓存、MoE 训练系统。
- [DeepSeekMoE](source:deepseek-moe-2024)：同行评议（ACL 2024）；细粒度专家切分与共享专家隔离。
- [Olmo-core MoE](source:olmo-core-moe-2026)：预印本（2026）；rowwise EP、设备调度 grouped GEMM、MXFP8、Token Gerrymandering 与重叠的负面案例。
- [DeepEP 对应的 DeepGEMM 文档与仓库示例](source:deepgemm-repo)：官方 README 中关于 contiguous/masked 布局的说明。

## 覆盖检查与边界

本单元覆盖 `sys.train.moe.kernels` 的全部 5 条要点：token 排序/置换与 grouped GEMM 的数据布局、对齐 padding 与索引开销；融合 dispatch/combine、共享专家与细粒度专家的内核组织；路由重放对训练-推理一致性与可复现性的作用、存储成本与边界；激活、路由表、通信 buffer 与工作区的显存峰值；以及用微基准/时间线把 permute/index 与专家 GEMM 的实际开销占比拆开。

边界：通信量、两级路由与 DeepEP 的 buffer/高低延迟模式在 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)；本单元只讲这些数据如何落到 grouped GEMM 与置换布局。负载指标、EPLB 与专家放置、路由重放中的路由决策是否合理在 [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)；FP8 的缩放/累加与数值稳定性配方、4D 并行与 MFU 口径在 [MoE 训练配方、FP8 与吞吐](unit:sys.train.moe.training)；GPU 线程/共享内存/TMA 基础在 [GPU 编程与算子](topic:sys.hw.kernels)，CUDA 执行与访存细节见 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)，本单元不重复。