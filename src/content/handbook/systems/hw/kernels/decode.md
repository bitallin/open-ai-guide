---
uid: sys.hw.kernels.decode
kind: unit
title: Decode 注意力、KV 布局与生成内核
description: 自回归 decode 每步只生成一个 token，注意力从 prefill 的算力受限转为权重与 KV 读取的带宽受限；本单元推导 KV 流量与 Roofline，并落到 paged KV、split-KV、GQA/MLA 布局、FP8/FP4 反量化与 CUDA Graph 的内核取舍。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

Prefill 一次处理 $n$ 个 token，注意力有 $O(n^2)$ 的矩阵乘工作，矩阵足够大，GPU 可以接近算力峰值；Decode 每步只为每个序列生成 1 个 token，查询只有一行，却要把该序列全部历史键值读一遍。以 Llama-3-8B 类配置（32 层、32 个查询头、8 个 KV 头、头维度 128，FP16/BF16）为例：每 token 的 KV 缓存为 $32\times2\times8\times128\times2=131{,}072$ B $=128$ KiB，4096 上下文就是 512 MiB；而每步还要读取约 80 亿参数的权重（FP16 约 16 GB）。在 3 TB/s 的有效带宽下，batch 为 1 时仅权重读取就至少 5.3 ms，折算约 180 token/s，GPU 的 Tensor Core 大多时间在等待数据。

因此 decode 内核的核心矛盾从“如何把矩阵乘做快”变成“如何用最少的字节、最少的指令、最少的发射开销完成这一步”。这包括：把 KV 组织成可动态分配的分页布局；在 batch 很小、上下文很长时用 split-KV 把并行度铺满 SM；为 GQA/MLA 的头布局设计访存与归约；在 FP8/FP4 KV 下权衡带宽与反量化指令；以及用 CUDA Graph 与连续批处理接口把 CPU 发射开销压下去。学完本单元，你应能：

1. 推导 prefill 与 decode 的算术强度差异，手算 KV 读取量、权重读取量与带宽下界。
2. 解释 paged/block-sparse KV 布局、块表与块大小选择，以及 FlashInfer 的可组合模板与调度。
3. 设计并复算 split-KV 的并行度、部分统计量与合并代价，说明长上下文与 GQA 下的负载均衡。
4. 说明 GQA 与 MLA 的头/潜在向量布局如何改变内核的 tile、访存与算术强度。
5. 比较 FP8/FP4 KV 在 Hopper/Blackwell 上的容量收益与指令代价，并解释 CUDA Graph、连续批处理与启动开销的接口约束。

## 先修与直觉

先读 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)，理解在线 softmax 的运行最大值、分母与分块合并；再读 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda) 了解启动、寄存器、occupancy 与合并访存，以及 [GPU 架构与性能模型](topic:sys.hw.gpu) 的 [Roofline](unit:sys.hw.gpu.roofline)。注意力结构方面需要 [注意力机制](topic:core.arch.attention) 中的 [MHA→MQA→GQA→MLA 的 KV 压缩路线](unit:core.arch.attention.variants)。KV 缓存的分配、淘汰、前缀共享与调度策略属于 [KV 缓存与推理系统](topic:sys.inf.kv)，本单元只讨论内核如何读取和计算。

直觉图像是“做菜与翻笔记”。Prefill 像一次为整桌客人做菜：食材多、锅够大，关键是火力和批量；decode 像每写一个字都要把之前的全部笔记和整本菜谱重新翻一遍：新写一个字只增加一点点计算，但翻页的字节量很大。笔记按固定大小的活页夹（page）存放，用目录（block table）查找，不必连续；一个菜谱步骤（KV 头）可以同时服务 4 个厨师（GQA 的查询头）；MLA 则把每页笔记压缩成一段潜在编码，用时再展开。笔记页小则目录长、翻页碎，页大则短序列浪费空间。

直觉的边界在于：decode 不只看“字节数”。如果反量化一条路线需要很多条指令，H200 在满带宽时每读 1 字节只能发出约 7 条线程指令，超出的部分会把带宽受限变成指令受限；如果 batch 很小，启动与调度开销会与 GPU 执行时间同量级；如果批处理让 batch 组成每步变化，CUDA Graph 的静态捕获就需要分桶或重新捕获。这些约束在后面的推导与误区中逐一展开。

## 定义、符号与假设

**定义（prefill 与 decode）**：prefill 一次处理 $n$ 个输入 token（并行计算所有查询）；decode 在自回归循环中每步为每个序列处理 1 个新查询 token，并读取该序列已有的 $n$ 个键/值。连续批处理下，一步中的不同序列长度可以不同（ragged）；投机解码可一次验证多个草稿 token，此时查询数大于 1。

**定义（paged KV 与块表）**：KV 缓存按固定大小的页（page/block）分配，每页存 $P$ 个 token；序列的逻辑页号通过块表（block table）映射到物理页号。物理页不必连续，也不要求属于同一序列。page 内部通常按 KV 头、token、头维度排列，以便内核按页读取。

**定义（GQA/MQA/MLA）**：设查询头数 $n_q$、KV 头数 $n_{kv}$，组大小 $g=n_q/n_{kv}$。MHA 为 $g=1$；GQA 为 $1<g<n_q$；MQA 为 $n_{kv}=1$。MLA 把每 token 的 KV 联合压缩为低秩潜在向量，缓存的是潜在向量与解耦的 RoPE 键，而不是每头一份 K/V。

**定义（split-KV）**：把一个序列的上下文切成 $S$ 段，每段由一个 block 计算该段的部分 softmax 统计量与部分输出，再由合并 kernel 归并；用于在 batch×KV 头不足以填满 SM 时增加并行度。

| 符号 | 含义 | 约定/算例 |
| --- | --- | --- |
| $B,L,n$ | 批大小、层数、上下文长度 | 序列长度可按请求不同 |
| $n_q,n_{kv},g$ | 查询头、KV 头、组大小 | $g=n_q/n_{kv}$ |
| $d$ | 头维度 | 128 |
| $b_{kv}$ | 每 KV 元素字节数 | FP16 为 2，FP8 为 1 |
| $P$ | 页大小（token/页） | 常见 16、32、64、128 |
| $S$ | split-KV 的切分数 | 条块数，按形状调 |
| $K_{\mathrm{tok}}$ | 每 token 全层 KV 字节 | 见下 |
| $P_{\mathrm{param}}$ | 模型参数量 | 算例 80 亿 |

算例模型取 Llama-3-8B 类配置：$L=32$、$n_q=32$、$n_{kv}=8$、$d=128$、参数量约 $8\times10^9$、BF16 权重（约 16 GB）。对照的 MLA 配置取 DeepSeek-V3 技术报告公开的设置：61 层、每层 KV 压缩秩 512、解耦 RoPE 维度 64、128 个查询头、每头维度 128、BF16（参数量与模型规模不同，只用于比较每 token 缓存结构，不能直接横比端到端性能）。带宽算例默认取 Hopper 调优指南的 3 TB/s 口径；涉及 H200 的指令预算时使用其官方页的 4.8 TB/s。所有下界都忽略 L2 命中、激活读写、内核效率与通信。

## 机制推导：从 Roofline 到内核结构

### prefill 与 decode 的 Roofline 位置

先看单个序列的注意力（单层、所有查询头）。Prefill 的 $n$ 个查询一起计算，因果掩码下有效键数平均约 $n/2$，于是每个头的矩阵乘 FLOPs 约为 $2n^2d$（$QK^\top$ 与 $PV$ 各 $n^2d$），需要从 HBM 读写的 $Q,K,V,O$ 最小为 $8nd$ 字节（FP16）。算术强度约为

$$
\mathrm{AI}_{\mathrm{prefill}}
\approx \frac{2n^2d}{8nd}=\frac{n}{4}\ \text{FLOP/B},
$$

对 $n=4096$ 约为 1024 FLOP/B，远高于拐点，因此长序列 prefill 是算力受限（当然还要看头数、并行与 softmax 开销）。非因果时系数为 $n/2$，量级相同。

Decode 每步每个序列只有 1 个查询。每层每个序列的注意力 FLOPs 与 KV 字节分别为

$$
F_{\mathrm{dec}}=4\,n\,n_q\,d,\qquad
V_{\mathrm{dec}}=2\,n\,n_{kv}\,d\,b_{kv},
$$

所以

$$
\mathrm{AI}_{\mathrm{dec}}
=\frac{4\,n\,n_q\,d}{2\,n\,n_{kv}\,d\,b_{kv}}
=\frac{2g}{b_{kv}}
=\begin{cases} g, & \text{FP16}\ (b_{kv}=2),\\ 2g, & \text{FP8}\ (b_{kv}=1).\end{cases}
$$

Llama-3 类配置 $g=4$、FP16 时 $\mathrm{AI}_{\mathrm{dec}}=4$ FLOP/B，远低于拐点约 300 FLOP/B，因此 decode 注意力是彻底的带宽受限；即使 MHA（$g=1$）也只有 1 FLOP/B，MQA（$g=32$）也只有 32 FLOP/B。注意 GQA 减少 KV 字节的同时也提高了每个 KV 字节对应的计算量（$g$ 更大），但幅度仍远低于算力拐点。

把权重也算进来，一步的总字节与总计算为

$$
V_{\mathrm{step}}\approx P_{\mathrm{param}}b_W + B\,n\,L\cdot 2n_{kv}d\,b_{kv}+\mathrm{act},
\qquad
F_{\mathrm{step}}\approx 2P_{\mathrm{param}}B+\mathrm{attn}.
$$

Batch 为 1 时，$F_{\mathrm{step}}/V_{\mathrm{step}}\approx 2P/(2P)=1$ FLOP/B，权重流量占主导；batch 增大后权重被 $B$ 个序列摊薄，KV 随 $B$ 线性增长，算术强度上升但通常仍在拐点以下。下面手算会给出具体数值。

### KV 读取流量与容量

每 token 全层 KV 字节为

$$
K_{\mathrm{tok}}=L\cdot 2\cdot n_{kv}\cdot d\cdot b_{kv}.
$$

对 Llama-3 类配置：$K_{\mathrm{tok}}=32\times2\times8\times128\times2=131{,}072$ B $=128$ KiB；4096 上下文为 512 MiB，32768 上下文为 4 GiB。每步读 KV 的字节为 $\sum_{i=1}^{B}n_i K_{\mathrm{tok}}$（$n_i$ 是第 $i$ 个序列的当前长度），与注意力计算无关地线性增长。这也决定了 KV 容量：在 80 GB 显存、16 GB 权重、少量激活余量下，4K 上下文的单序列缓存占 0.5 GiB，大约只能容纳 100 个序列，且还没有算碎片与预留；32K 时单序列 4 GiB，很快耗尽显存。容量压力与带宽压力一起推动了 paged KV、低精度 KV 与分层 offload。

### paged KV 与块稀疏布局

连续 KV 布局实现简单，但连续批处理下每个请求的长度动态变化，预先按最大长度预留会浪费显存，重新分配又会拷贝。Paged KV 把缓存切成固定大小的页，用块表按需分配物理页，于是：显存按需增长、序列可以非连续、不同请求可以共享物理页（例如相同前缀）；代价是内核要按页表逐页寻址，页内仍可连续向量化。设页大小为 $P$、上下文为 $n$，每序列需要 $\lceil n/P\rceil$ 个逻辑页；块表每项 4 字节（页号），开销为 $4\lceil n/P\rceil$ 字节。以 $n=4096$、$K_{\mathrm{tok}}=128$ KiB 为例：

| 页大小 $P$ | 4096 上下文页数 | 块表字节/序列 | 最坏内部碎片（token） | 碎片字节/序列 |
| ---: | ---: | ---: | ---: | ---: |
| 16 | 256 | 1 KiB | 15 | 1.875 MiB |
| 32 | 128 | 512 B | 31 | 3.875 MiB |
| 64 | 64 | 256 B | 63 | 7.875 MiB |
| 128 | 32 | 128 B | 127 | 15.875 MiB |

块表本身相对 512 MiB 的 KV 可以忽略，真正的取舍在“页越大，单次寻址与页切换越少、页内连续段越长；但短序列的尾部浪费越大，前缀共享与稀疏跳块的粒度也越粗”。页越小，碎片少但内核要处理更多页号、更短的连续段，间接寻址与页表加载更频繁。页大小还要与量化 scale 的块大小、头维度的向量宽度以及内核模板对齐；不同引擎与后端默认值不同（常见 16 或更大的页），需要按实际实现核对。

块稀疏布局进一步允许页表只列出被访问的块：例如滑动窗口、树状注意力、共享前缀或稀疏模式可以跳过不存在的块，既省容量又省读取。页表可以是多级的、稀疏的或按不同注意力模式组合。MLSys 2025 的 FlashInfer（[FlashInfer](source:flashinfer)，同行评议）把 KV 存储抽象为块稀疏与可组合格式，并用 JIT 定制注意力模板来适配不同头维度、页大小、数据类型与 GQA 组大小；论文还报告其负载均衡调度能适应动态请求，同时保持与 CUDA Graph 所需的静态配置兼容。它的价值不只是“又一种页表”，而是把 KV 布局、内核模板与调度变成可组合的接口，使 paged、ragged、稀疏与低精度 KV 能在同一框架内组合。

从内核角度看，分页带来三个具体影响。第一，寻址从“基址加偏移”变成“读块表项、取物理页基址、再加页内偏移”，需要额外的页表加载与依赖；第二，每个页内仍可用 128 位向量化与合并访存，但页之间的不连续性让预取与流水更难；第三，序列长度参差不齐使 block 之间的工作量不等，调度器需要按长度分配或动态领取工作。布局上，头优先的排列（页内按 KV 头、再按 token、再按头维度）让一个 block 读取某个 KV 头的 $P$ 个 token 时是连续段，便于整页向量化；token 优先的排列则在一次读取所有头时更连续。选择取决于一个 block 处理多少头、是否使用 split-KV、以及量化 scale 是按头还是按 token 共享，不能只凭“连续”二字下结论。

### split-KV 与长上下文负载均衡

Decode 注意力的天然并行维度是 $(B,n_{kv})$（一个 block 处理一个 KV 头及共享它的 $g$ 个查询头）或 $(B,n_q)$。当 $B=1$、$n_{kv}=8$ 时，只有 8 个工作块，而 H100 SXM 有 132 个 SM；即使每个 block 只用一个 SM 的带宽，8 个 SM 也无法打满 HBM，实测有效带宽会显著低于峰值。Split-KV 把上下文切成 $S$ 段，并行度变成 $B\cdot n_{kv}\cdot S$；以 $B=1$、$n_{kv}=8$、$S=16$ 为例，得到 128 个 block，约一波填满 132 个 SM，每块处理 $4096/16=256$ 个 token，读取 $2\times256\times128\times2=128$ KiB（单 KV 头、单层）。

每段计算部分统计量 $(\tilde m_s,\tilde\ell_s,\tilde o_s)$，其中 $\tilde o_s$ 是未归一化的输出。合并时对所有段做

$$
m=\max_s \tilde m_s,\qquad
\ell=\sum_s e^{\tilde m_s-m}\tilde\ell_s,\qquad
o=\frac{\sum_s e^{\tilde m_s-m}\tilde o_s}{\ell}.
$$

这与在线 softmax 的合并是同一数学，只是发生在一个独立的归约 kernel（或第二阶段 block）中。部分统计量与输出的字节数为

$$
V_{\mathrm{partial}}=B\cdot n_q\cdot S\cdot(2+d)\cdot 4\ \mathrm{bytes},
$$

这里 $m,\ell$ 各按 4 字节、$\tilde o$ 按每头 $d$ 个 FP32 计（实际实现可能按头存放，或让同组查询头共享统计结构，需按内核布局核对）。代入 $B=1$、$n_q=32$、$S=16$、$d=128$ 得 $32\times16\times130\times4=266{,}240$ B $\approx260$ KiB，相比单层 16 MiB 的 KV 读取不到 2%，但合并 kernel 的启动与一次额外访存会在短上下文时成为固定开销。因此 split 数不是越大越好：它需要让并行度至少覆盖 SM 数，又要控制部分结果的写出/读回与合并启动；对变长批处理，最优切分数还随序列长度变化，需要按形状调参或动态分配。

负载均衡还有两个层面。第一，序列长度参差时，按固定 $S$ 均分会让短序列的块大量空转；可以让调度器按 token 数分配任务或动态领取，把长序列切更多段、短序列少切。第二，split 后的块内工作量相同（按均分），但不同 KV 头/请求的页表寻址与内存访问模式可能不同，配合持久化 kernel 与工作队列可以减少尾波。FlashInfer 的负载均衡调度与 CUDA Graph 兼容性正是针对连续批处理中这种“每步 batch 组成都在变”的场景（[FlashInfer](source:flashinfer)，MLSys 2025）。

### GQA/MLA 头布局对内核的影响

GQA 的 $g$ 个查询头共享一个 KV 头。若一个 block 同时处理这 $g$ 个查询头，它只需读一次该 KV 头的 $K,V$，在块内完成 $g$ 组查询与同一份 KV 的乘加，KV 读取被摊薄 $g$ 倍；若把每个查询头分配给不同 block，则同一份 KV 会被读 $g$ 遍，带宽浪费。因此 decode 内核通常把 $(B,n_{kv},S)$ 作为 grid，并在块内循环或并行处理 $g$ 个查询头；这也意味着查询头的布局要便于连续加载（例如把同组查询头放在相邻维度），KV 页内按 KV 头组织。对比 MHA，GQA 的 $n_{kv}$ 更少，天然并行度更低，split-KV 更常被需要。

MLA 的缓存结构完全不同。以 DeepSeek-V3 为例，每 token 每层缓存的是压缩潜在向量（$d_c=512$）与解耦 RoPE 键（$d_R=64$），BF16 下共 $(512+64)\times2=1{,}152$ B/层；61 层合计 $61\times1{,}152=70{,}272$ B $=68.625$ KiB/token，4096 上下文约 274.5 MiB。作为结构对照，若 61 层都采用 Llama-3 类 GQA（8 个 KV 头、头维 128、BF16），每层每 token 为 $2\times8\times128\times2=4{,}096$ B，61 层为 244 KiB/token、4096 上下文约 976 MiB；MLA 把每层缓存压到约 $1/3.56$。但代价是注意力的计算形式变了：一种实现是把每头 $K,V$ 的上投影矩阵吸收进查询投影与输出投影，在潜在空间（512 维加 64 维 RoPE）计算注意力，KV 只需读取 latent；另一种是按需把 latent 还原成每头 $K,V$，复用常规注意力内核，但增加投影计算与临时数据。吸收路径的查询/键有效维度、tile 形状、向量化宽度与常规 128 维 GQA 不同，内核要专门设计；还原路径更通用但多一层计算与片上流量。两条路径在低秩投影舍入、累加精度与数值稳定性上也可能给出不同结果，需要按实现验证。

| 结构 | 每层每 token KV 缓存（BF16） | 61 层每 token | 4096 上下文 | 内核含义 |
| --- | ---: | ---: | ---: | --- |
| MHA，32 头、头维 128 | 16 KiB | 976 KiB | 3.8 GiB | KV 头多、读取量大；GQA/MQA 可压缩 |
| GQA，8 KV 头、头维 128（Llama-3 类） | 4 KiB | 244 KiB | 976 MiB | 每 KV 头服务 $g=4$ 查询头；并行度较低，常需 split-KV |
| MLA，latent 512 + RoPE 64（DeepSeek-V3） | 1,152 B | 68.6 KiB | 274.5 MiB | 缓存为潜在向量；可用矩阵吸收或还原；tile/向量宽度改变 |

这里 GQA 行的 4 KiB 是假设 61 层同构的对照，不是 Llama-3 的实际层数；实际 Llama-3-8B 为 32 层、128 KiB/token。MLA 的数值仅按公开配置的缓存维度计算，不含 scale 或其他元数据；不同实现可能额外保存量化 scale 或归一化统计量。

### FP8/FP4 KV：容量、带宽与指令预算

把每值位宽从 16 位降到 8 位或 4 位，KV 读取字节近似线性下降，但需要 scale 与反量化。以 Llama-3 类配置的 65,536 个 KV 值/token 计（$2\times32\times8\times128$）：

| 格式 | 每值位数（含 scale） | 字节/token | 4096 上下文 | 相对 FP16 容量 | Hopper 支持 | 主要风险 |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| FP16/BF16 | 16 | 128 KiB | 512 MiB | 1× | 原生 | 容量与带宽最大 |
| FP8 E4M3 | 8（+scale） | 64 KiB | 256 MiB | 2× | FP8 Tensor Core/指令 | scale 粒度与离群值；累加需 FP32 |
| NVFP4（16 值/块，E4M3 scale） | 4.5 | 36 KiB | 144 MiB | 3.56× | 无原生 FP4，需反量化后算 | 反量化指令数；精度 |
| NVFP4 重分组（32 维一个 scale） | 4.25 | 34 KiB | 136 MiB | 3.76× | 同上 | 同上；scale 重组增加复杂度 |

说明：NVFP4 的 4.5 位由 4 位 E2M1 加每 16 个值一个 8 位 E4M3 scale 得到（忽略每张量一个 FP32 二级 scale）；重分组为每 32 维一个 scale 后为 4.25 位，这是 2026 年 4-bit KV decode 论文采用的做法之一（[Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)，预印本，2026）。FP8 若采用每 128 元素一个 FP32 scale，scale 开销约为 4 B/128 B $=3.1\%$（即约 66 KiB/token），per-tensor scale 可忽略；表中取整忽略。

**Hopper 上的关键限制**：H100/H200 没有原生 FP4 硬件，E2M1 的每个值都能精确表示为 E4M3，因此可以解包/缩放后交给 FP8 Tensor Core 或普通 FMA，但反量化本身要消耗线程指令。2026 年的论文给出了一个很有用的预算：在满内存带宽下，H200 每读取 1 字节只能承担约 7 条线程指令；而 vLLM 当时的 4-bit KV 内核执行了该预算的 2–6 倍，所以在这些内核上 4-bit 反而比 FP8 慢。我们可以复算这个量级：H200 约 132 个 SM、每 SM 4 个 warp 调度器、每周期每调度器最多发射一条 32 线程指令，按约 1.98 GHz 估算，线程指令发射上限约

$$
132\times4\times32\times1.98\times10^{9}\approx3.35\times10^{13}\ \mathrm{instr/s}.
$$

除以 H200 官方页的 4.8 TB/s 带宽，得 $3.35\times10^{13}/4.8\times10^{12}\approx7.0$ 条线程指令/字节。这个数还是假设每个调度器每周期都能发射的上界，真实内核更低，因此预算更紧。对 4-bit 打包数据，1 字节含 2 个值，即每个值平均只能分到约 3.5 条指令（加载、解包、乘 scale、参与 FMA 等都算在内）；若用 128 位向量加载一次取 32 个 4-bit 值，可以显著摊薄加载与地址指令，否则很容易超预算。

论文的优化内核把指令数压到预算附近并让加载与解码重叠，在 11 个形状、每个形状取最佳 split 数时，比其找到的最快 FP8 内核（TensorRT-LLM 的 XQA 与 FlashAttention-4 原生 FP8）快 1.10–1.48×；使用固定 split 规则时为 1.00–1.47×。在 vLLM 的 Llama-3.1-8B 上，batch ≥8 时 decode 步比 FlashInfer FP8 快 1.12–1.64×，KV 缓存可容纳的 token 数为其 1.63×；在 Qwen3-32B 上单张 H200 的请求速率至少为 FP8 的 1.20×。这些数字依赖具体硬件、shape、split 规则与实现版本，但机制很清楚：**在 Hopper 上，4-bit KV 的收益来自容量与带宽，能否兑现取决于反量化指令是否落在“每字节 7 条”的预算内**。

Blackwell 则提供原生 FP4（PTX ISA 列出 `mxf4`/`mxf4nvf4` 等块缩放指令），但原生 FP4 Tensor Core 不会自动让注意力变快。同一年的硬件感知 FP4 FA-4（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）提醒，FP4 的边际收益受 softmax 转换与片上依赖限制：非因果推理走 Direct-P（把分数直接量化为 FP4 概率），GB200 上报告最高 2.13× BF16 前向；因果训练则保留 FP8 概率/值与 FP8 梯度，因为测试到的 MXFP4 概率/值轨迹都发散了。对 decode KV 而言，结论是：低精度 KV 的容量/带宽收益明确，但数值与指令/kernel 实现必须一起验证，不能把“位数减半”直接当作“延迟减半”。

### CUDA Graph、连续批处理与启动开销

Decode 一步的 kernel 数量很多：每层通常有输入 RMSNorm、QKV 投影、RoPE、KV 写入/分页、decode 注意力、输出投影、残差加与 RMSNorm、gate/up 投影、SwiGLU、下投影等约 10–12 个 kernel；32 层就是 300–400 次 launch。每次 launch 即使只有几微秒的 CPU 与驱动开销，按 3 µs 计，320 次就是约 0.96 ms；而 batch 为 1、上下文 4096 的 GPU 下界约 5.5 ms，发射开销如果不被 GPU 执行掩盖，就占约 17%。当 kernel 很短、CPU 追不上 GPU 时，时间线上会出现空隙；CUDA Graph 把一串 kernel 的依赖捕获成一个图，实例化一次后重复启动，从而把数百次 CPU 发射压成一次图启动。CUDA 编程指南把图的生命周期描述为捕获（capture）→ 实例化（instantiate，一次性的调度优化）→ 重复启动（launch），并提供图内存池与图更新等机制；它降低的是发射与调度开销，不改变 GPU 上各 kernel 的执行时间。

图捕获要求形状、指针与执行路径在重放时保持稳定。对 decode 而言，动态性来自：连续批处理每步的 batch 组成与序列长度不同；paged KV 的块表与长度元数据每步变化；投机解码的查询数可能是 $1+k$；prefill 与 mixed batch 的形状与 decode 不同。常见做法是把块表、序列长度等元数据写入固定地址的缓冲区再重放图；按 batch 大小分桶或填充；把不适合捕获的注意力后端留在图外做分段捕获。以 vLLM v1 的设计文档（[vLLM 文档](source:vllm-docs)，官方文档，2025）为例，它区分 uniform decode（纯 decode，或投机解码的 $1+k$）与 non-uniform（prefill 或混合批），并提供 NONE、PIECEWISE、FULL、FULL_DECODE_ONLY、FULL_AND_PIECEWISE 五种模式；文档说明当时只有 FlashAttention 3 支持 full CUDA Graph，FlashInfer、FlashMLA、Mamba 等支持纯 decode 批次的图捕获，而默认的 FULL_AND_PIECEWISE 用满图处理 uniform decode、用分段图处理其他批次，代价是更多显存与更长的捕获时间。

| CUDA Graph 模式 | 捕获范围 | 适用与代价 |
| --- | --- | --- |
| NONE | 不捕获 | 调试、动态形状多或后端不支持时；发射开销最高 |
| PIECEWISE | 对编译图分段捕获，注意力等不兼容算子留在 eager | 兼容性最好；需要分段编译，无法消除注意力内部的发射与空隙 |
| FULL | 对 non-uniform 批次做整图捕获，uniform decode 复用同 batch 大小的图 | 小模型或短 prompt 场景；需要形状分桶 |
| FULL_DECODE_ONLY | 只对 uniform decode 整图捕获，prefill/mixed 不捕获 | 推理解耦（PD）中的 decode 实例；省去分段图显存 |
| FULL_AND_PIECEWISE | uniform decode 用满图，其他批次用分段图 | 通常性能最好，但显存占用与捕获时间最高；依赖注意力后端支持 |

连续批处理与 CUDA Graph 的接口约定是：调度器（属于 [KV 缓存与推理系统](topic:sys.inf.kv) 与推理引擎）负责选择本步的 batch、分配 KV 页与写块表；内核侧需要提供静态形状的元数据缓冲区、按 batch/长度分桶的捕获缓存，以及能在图中安全执行的注意力后端。FlashInfer 的负载均衡调度与 CUDA Graph 静态配置兼容，说明“负载均衡”和“静态捕获”可以通过把调度决策写成设备/固定缓冲区元数据来兼得，而不是二选一。调度的公平性、前缀共享与 KV 淘汰策略不在本单元范围内，见 [KV 缓存与推理系统](topic:sys.inf.kv)。

## 算法、伪代码与复杂度

下面给出 paged KV + split-KV 的 decode 注意力骨架。输入是每个序列的当前查询、页表与 KV 池；输出是最终注意力输出与（第二阶段使用的）部分统计量。

```text
输入: q[B, n_q, d]（每序列 1 个查询 token）,
      page_table[B, n_pages]（逻辑页 → 物理页）, KV_pool,
      seq_len[B], split 数 S, 页大小 P
输出: o[B, n_q, d]
第一阶段（grid = B × n_kv × S，每个 block 处理 g = n_q/n_kv 个查询头的一段 KV）:
1  (b, h_kv, s) ← 当前 block 编号
2  q_g ← q[b, h_kv·g : (h_kv+1)·g, :]        # g×d
3  [lo, hi) ← 第 s 段覆盖的 token 区间（按 seq_len[b] 切分）
4  m ← -inf[g]; l ← 0[g]; acc ← 0[g×d]（FP32）
5  for 页 p = floor(lo/P) .. floor((hi-1)/P):
6      blk ← page_table[b, p]; 载入该页属于 h_kv 的 K,V（必要时片上反量化）
7      对页内落在 [lo,hi) 的 token 做掩码
8      S_blk ← q_g K_blk^T / sqrt(d)         # g×P，FP32 累加
9      m_new ← max(m, rowmax(S_blk)); α ← exp(m - m_new)
10     P_blk ← exp(S_blk - m_new)
11     l ← α·l + rowsum(P_blk)
12     acc ← α·acc + P_blk V_blk
13     m ← m_new
14 写出 partial[b, h_kv, s] = (m, l, acc)
第二阶段（合并，每个 (b, h_q) 一个 block 或一个 warp）:
15 读入 S 个部分 (m_s, l_s, acc_s)（同组查询头共享对应 KV 头的部分结果）
16 m ← max_s m_s; l ← sum_s exp(m_s - m)·l_s
17 o = sum_s exp(m_s - m)·acc_s / l
```

复杂度：第一阶段读取的 KV 字节在理想情况下仍为 $B\,L\,n\cdot 2n_{kv}d\,b_{kv}$（split 不增加 KV 读取，除非页边界重叠），FLOPs 为 $4B\,L\,n\,n_q\,d$；额外写出/读入部分结果为 $O(B\,n_q\,S\,d)$ 以及合并 kernel 的启动。第二阶段的计算量相对 KV 很小，但固定开销会随 $S$ 增长。页粒度的区间切分还可能让一个页被两个 split 同时读取（边界重叠），当 $S$ 很大、页很小时应尽量按页对齐切分。

在 CUDA Graph 下，第 15–17 行的合并 kernel、第 5–13 行的注意力 kernel 与前面的 GEMM/归一化 kernel 一起被捕获；块表与 `seq_len` 必须在捕获时指向固定缓冲区，每步由主机或设备端写入新内容再重放；若要改变 grid（例如按序列长度选不同 split），就需要多份捕获或使用 persistent 调度。若使用投机解码，查询数从 1 变为 $1+k$，属于 uniform decode 的特殊形状，需要单独捕获或支持批量查询。

## 手算示例

### 示例一：KV 字节、权重与 decode 下界

取 Llama-3 类配置：$P_{\mathrm{param}}=8\times10^9$、BF16 权重 16 GB、$K_{\mathrm{tok}}=128$ KiB；带宽按 3 TB/s、算力按 300 TFLOP/s 估算。忽略激活、L2 与内核效率，理想下界如下：

| Batch | 上下文 | 权重读取 | KV 读取 | 总字节 | 带宽下界 | 理想吞吐 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 4096 | 16 GB | 0.537 GB | 16.54 GB | 5.51 ms | 181 token/s |
| 1 | 32768 | 16 GB | 4.295 GB | 20.29 GB | 6.76 ms | 148 token/s |
| 64 | 4096 | 16 GB | 34.36 GB | 50.36 GB | 16.79 ms | 3,813 token/s |
| 64 | 32768 | 16 GB | 274.9 GB | 290.9 GB | 96.96 ms | 660 token/s |

最后一行在单张 80 GB GPU 上显然放不下（KV 本身就 274.9 GB），只用来展示带宽随 $B\cdot n$ 线性增长的趋势；实际只能靠更多 GPU、分层 offload 或更短上下文/低精度 KV。Batch 1、4K 时，注意力 KV 只占 $(0.537/16.54)\approx3.25\%$ 的字节；Batch 64、4K 时 KV 占比升到 68%，注意力与 KV 成为主要瓶颈。作为对照，decode 注意力每 token 的 FLOPs 为 $L\cdot4n n_q d=32\times4\times4096\times32\times128\approx2.15$ GFLOP，在 300 TFLOP/s 下仅 7.2 µs，而 KV 读取在 3 TB/s 下约 179 µs；算力时间远小于带宽时间，这是 $\mathrm{AI}=4$ FLOP/B 的直接结果。Batch 64 时注意力计算约 137 GFLOP，仍只需约 0.46 ms，而读取约 34.36 GB KV 需要约 11.45 ms。

### 示例二：页大小与 split-KV 的代价

沿用 $n=4096$、$K_{\mathrm{tok}}=128$ KiB、$B=1$、$n_{kv}=8$。若不做 split，grid 只有 8 个 block；取 $S=16$ 后 grid 为 128 个 block，每块负责 256 个 token，读取每层 $2\times256\times128\times2=128$ KiB 的 KV（单 KV 头），128 块合计 16 MiB/层，与全量 4096 token × 8 KV 头 × 2 × 128 × 2 B $=16$ MiB/层一致。部分统计量为 $32\times16\times(2+128)\times4=266{,}240$ B $\approx260$ KiB，不到单层 KV 的 2%；但合并 kernel 的启动与读写会在短上下文时成为固定成本。如果上下文只有 128 token，按 $S=16$ 切分后每个 split 只有 8 个 token，部分结果的相对开销大幅上升，此时应减少 $S$ 或按长度动态决定是否 split。页大小方面，$P=16$ 时 4096 上下文需要 256 页，块表 1 KiB，最坏尾部碎片 15 token（1.875 MiB）；$P=128$ 时只需 32 页、块表 128 B，但最坏碎片 15.875 MiB。对连续批处理中的大量短请求，页过大导致的碎片可能比块表开销更贵；对长请求，页大一些可减少寻址与页切换。

### 示例三：H200 的指令预算与 4-bit KV

H200 带宽 4.8 TB/s；按 132 SM、4 调度器、32 线程、约 1.98 GHz 估算，线程指令发射上限约 $3.35\times10^{13}$ 条/s，折合每字节约 7.0 条线程指令。4-bit 打包后每字节 2 个值，所以每个 KV 值的指令预算约 3.5 条。若一个朴素内核每个值要执行加载、解包、取 scale、乘 scale、类型转换、FMA 等约 10–20 条指令，就会超出预算 3–6 倍，正好对应论文观察到的“vLLM 4-bit 内核指令数为预算的 2–6 倍、比 FP8 慢”；把 128 位向量加载、批量解包与 scale 乘向量化、让加载与解码重叠后，指令数降到预算附近，才得到论文报告的 1.10–1.48× FP8 加速。这个算例说明了为什么“容量减半”不自动等于“延迟减半”：decode 的 4-bit KV 在 Hopper 上同时受带宽与指令发射约束，只有两者都满足才快。

### 示例四：MLA 缓存大小的复算

DeepSeek-V3 每层每 token 缓存 latent 512 维与 RoPE 64 维，BF16 每值 2 B：$(512+64)\times2=1{,}152$ B/层；61 层为 $61\times1{,}152=70{,}272$ B $=68.625$ KiB/token；4096 上下文为 $70{,}272\times4096=287{,}834{,}112$ B $=274.5$ MiB。对比 61 层 GQA（8 KV 头、头维 128、BF16）：每层 $2\times8\times128\times2=4{,}096$ B，61 层 244 KiB/token，MLA 约为其 $1/3.56$，4096 上下文从 976 MiB 降到 274.5 MiB。注意这是结构对照，不是同规模模型端到端比较；MLA 的查询头数与每头维度、潜在空间计算与投影吸收会改变内核的 FLOPs 与访存模式。

## 变体、对比与权衡

| 维度 | 选择 | 收益 | 代价/失效条件 |
| --- | --- | --- | --- |
| KV 布局 | 连续 vs paged vs block-sparse/可组合 | 按需分配、前缀共享、稀疏跳块省容量与流量 | 间接寻址、页表开销、块间不连续、调度复杂 |
| 页大小 | 16 vs 64 vs 128 | 大页减少页表与页切换、页内连续段长 | 大页尾部碎片大、前缀/稀疏粒度粗；小页寻址多 |
| 并行 | 不 split vs split-KV | 小 batch/长上下文时铺满 SM、带宽利用率高 | 部分结果读写、合并 kernel 启动；短上下文负收益 |
| 头映射 | 每头一 block vs 每 KV 头一 block 共享 GQA | 后者让同一 KV 读一次服务 $g$ 个查询头 | 块内寄存器/计算增多；$n_{kv}$ 小导致并行度低 |
| 低精度 KV | FP16 vs FP8 vs NVFP4 | 容量与带宽近似 2×/3.56× 改善 | 反量化指令预算（Hopper）；scale 粒度与数值误差；训练可行性 |
| 发射控制 | 逐次 launch vs CUDA Graph 分段/满图 | 降低 CPU/driver 发射开销、减少时间线空隙 | 静态形状要求、分桶/重捕获、显存与捕获成本、后端兼容性 |

选择时先定位瓶颈：batch 小、上下文短时权重与启动开销主导，应优先权重加载效率与 CUDA Graph；batch 小、上下文长时 KV 带宽与低并行度主导，应优先 split-KV、页布局与 KV 量化；batch 大时 KV 总带宽主导，应优先 KV 精度/布局、合并访存与批内负载均衡。任何选择都要同时看容量（能否放下）与数值（是否可接受）。

## 常见误区、反例与失效条件

1. **“Decode 慢是因为 FLOPs 太多或算力不够。”** Decode 的注意力算术强度只有约 $g$ FLOP/B（FP16），Llama-3 类配置为 4 FLOP/B；每 token 注意力计算约 2.15 GFLOP，算力时间仅几微秒，而 KV 读取约 179 µs、权重读取约 5.3 ms。绝大多数时间在等 HBM 与发射，不在 Tensor Core。

2. **“GQA/MLA 只是显存优化，不影响内核。”** GQA 改变了 $n_{kv}$ 与每个 KV 头被多少查询头共享，直接影响 block 的 grid、KV 读一次服务几个查询头、寄存器与计算量；MLA 把缓存从每头 K/V 变成 576 维潜在向量，内核要么在潜在空间做矩阵吸收，要么还原每头 K/V，tile 形状与数值路径都不同。

3. **“KV 量化到 4-bit 一定比 FP8 快。”** 在 Hopper 上 4-bit 反量化受指令预算限制，2026 年的实测显示当时 vLLM 的 4-bit 内核指令数是预算的 2–6 倍、比 FP8 慢；只有把指令数压到约每字节 7 条并做好 split 与重叠，优化内核才比最快 FP8 快 1.10–1.48×（[Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)）。Blackwell 有原生 FP4，但 softmax/片上依赖仍可能成为瓶颈，且 FP4 训练轨迹在测试中发散（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)）。

4. **“Batch 越大吞吐线性增长。”** Batch 增大摊薄权重，但 KV 字节随 $B$ 线性增长，容量也会先耗尽。示例一中 batch 从 1 到 64、4K 上下文，总字节从 16.5 GB 增到 50.4 GB，吞吐从约 181 升到约 3,813 token/s，但每 token 延迟也增加；到 32K 上下文、batch 64 时需要 290 GB，单卡不可行。连续批处理还要面对每步 batch 组成变化与延迟 SLO 的取舍。

5. **“Split-KV 总是更快，切得越多越好。”** Split-KV 只解决并行度不足；当 $B\cdot n_{kv}$ 已经填满 SM 时，它只增加部分结果读写与合并启动。短上下文时每段 token 很少，部分统计量的相对开销迅速上升；页边界还可能被重复读取。需要按形状与长度选择 $S$，并考虑动态调度。

6. **“Paged KV 只是内存管理器的事，内核照常读连续内存。”** 分页要求内核按块表逐页寻址、处理非连续页与变长序列；页大小影响页表、碎片、页内向量化与共享受益。块稀疏与可组合格式还要求内核模板支持多种页表/布局，FlashInfer 的 JIT 模板与调度正是为此设计（[FlashInfer](source:flashinfer)）。

7. **“CUDA Graph 能加速任何 decode 且没有代价。”** 图捕获要求静态形状/指针与稳定的执行路径；连续批处理、变长序列、投机解码与 mixed batch 需要分桶、固定元数据缓冲区或多份捕获。图只降低发射开销，不会缩短 GPU 内核；如果 CPU 已经能领先 GPU 或内核本身很短，收益有限；捕获还会占用显存与时间。vLLM 文档同时说明不同注意力后端对 full graph 的支持不同（[vLLM 文档](source:vllm-docs)）。

8. **“Prefill 和 decode 可以共用同一个最优注意力内核。”** Prefill 是大矩阵、按查询块并行、算力受限；decode 是单查询、按 KV 头/页与 split 并行、带宽受限。统一内核可以做分支，但最优 tile、流水、KV 布局与调度通常不同；理解两者的 Roofline 差异比追求“一套内核通吃”更重要。

## 2024 年后的前沿与开放问题

- **可定制注意力引擎与 KV 调度**：FlashInfer（[FlashInfer](source:flashinfer)；MLSys 2025，同行评议）提出块稀疏与可组合 KV 格式、JIT 定制模板与负载均衡调度，并保持 CUDA Graph 兼容；论文报告相对编译器后端 29–69% 的 token 间延迟降低、长上下文 28–30% 降低与并行生成 13–17% 加速，且已被 SGLang、vLLM、MLC-Engine 集成。这些数字依赖基线、模型与 shape，但代表了“KV 布局—内核模板—调度—图捕获”一体化设计的趋势。
- **Decode 硬件上限建模**：LIMINAL（[LIMINAL](source:liminal-2025)，预印本，2025）建立解析性能模型，覆盖 HBM3 到 HBM4/3D 堆叠，报告与现有硬件上的 LLM 执行相比平均绝对误差 7.6%，并指出计算、容量、带宽与集合通信是主要瓶颈，认为超过 10,000 token/s 需要算法层面的进展，而不仅是硬件演进。它为“decode 到底受什么限制”提供了可复用的分析框架。
- **Hopper 上的 4-bit KV 内核**：4-bit KV decode（[Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)，预印本，2026）给出“每字节约 7 条线程指令”的预算分析，证明在无 FP4 硬件的 Hopper 上，只要指令数与重叠做好，4-bit KV 可以比最快 FP8 内核快 1.10–1.48×，并在 vLLM 的 Llama-3.1-8B 上报告 batch ≥8 时 1.12–1.64× 的 decode 步加速与 1.63× 的缓存容量。它把 decode KV 的讨论从“位宽”推进到“指令带宽与内核结构”。
- **Blackwell 的 FP4 注意力与训练边界**：同一时期的硬件感知 FP4 FA-4（[硬件感知 FP4 FA-4](source:fp4-fa4-2026)，预印本，2026）报告 GB200 上非因果 Direct-P 可达 BF16 前向的 2.13×，但强调 FP4 下 softmax 转换和片上依赖会主导，且其测试的 MXFP4 概率/值训练轨迹全部发散；这与 FlashAttention-4（[FlashAttention-4](source:fa4-2026)，预印本，2026）关于 Blackwell 非对称扩展的判断一致。
- **引擎侧 CUDA Graph 与动态批处理**：vLLM v1 文档（[vLLM 文档](source:vllm-docs)，官方文档，2025）给出了按 uniform/non-uniform batch 区分图模式的实践；FlashInfer、FlashMLA 等后端对 full graph 的支持差异说明，decode 图捕获仍是引擎与内核协同演化的区域。

开放问题：如何在同一 decode 内核中同时处理 paged/ragged KV、GQA/MLA、低精度与投机解码的多查询，并保持接近带宽上限？在 Hopper 上 4-bit KV 的指令预算能否进一步通过打包/查表/张量核心指令放宽？Blackwell 原生 FP4 能否让 FP4 KV/注意力在训练中稳定，还是推理与训练将长期采用不同精度契约？连续批处理下的 split 数、负载均衡与 CUDA Graph 分桶如何联合优化？KV offload 到 CPU/SSD 或 CXL 内存后，内核与预取接口如何设计（延伸至 [存储层次与数据供给](topic:sys.hw.storage) 与 [KV 缓存与推理系统](topic:sys.inf.kv)）？这些问题没有单一答案，取决于模型、上下文分布、硬件与服务的延迟/吞吐目标。

## 自测与面试追问

以下 6 道自测题从概念与计算走到诊断和接口设计，用于练习，不是企业真题。

**1. 概念：为什么 prefill 的注意力可以是算力受限，而 decode 的注意力是带宽受限？请用公式说明。** Prefill 有 $n$ 个查询一起算，因果下 FLOPs 约 $2n^2d$、最小字节约 $8nd$，算术强度约 $n/4$（$n=4096$ 约 1024 FLOP/B），高于拐点；decode 每步每个序列只有 1 个查询，每层 FLOPs 为 $4n n_q d$、KV 字节为 $2n n_{kv} d b_{kv}$，算术强度 $2g/b_{kv}$，FP16 下即 $g=4$ FLOP/B，远低于拐点。

**2. 计算：Llama-3 类配置（32 层、8 KV 头、头维 128、FP16/BF16）每 token KV 多少？4K 上下文、batch 1 时权重 16 GB 加 KV 共多少？3 TB/s 下吞吐上界？** $K_{\mathrm{tok}}=32\times2\times8\times128\times2=131{,}072$ B $=128$ KiB；4096 上下文 512 MiB $=0.537$ GB；总字节约 16.54 GB；下界约 5.51 ms/token，即约 181 token/s。实际还受内核效率、L2 与激活影响，低于此值。

**3. 计算：$B=1$、$n=4096$、$n_{kv}=8$、$S=16$ 的 split-KV，grid 多大、每块读多少 KV、部分结果多大？** grid $=1\times8\times16=128$ 个 block；每块处理 256 token，单层读 $2\times256\times128\times2=128$ KiB；部分结果按 $32$ 查询头、$S=16$、每头 $(m,\ell)$ 两个 FP32 加 $d=128$ 个 FP32 输出计，为 $32\times16\times130\times4=266{,}240$ B $\approx260$ KiB，相对单层 16 MiB 的 KV 不足 2%。

**4. 计算：H200 带宽 4.8 TB/s、132 SM、4 调度器、32 线程、约 1.98 GHz，估算每字节可用的线程指令数；这对 4-bit KV 意味着什么？** 发射上限约 $132\times4\times32\times1.98\times10^9=3.35\times10^{13}$ 条/s，除以 $4.8\times10^{12}$ B/s 得约 7.0 条线程指令/字节；4-bit 打包每字节 2 个值，平均每值约 3.5 条指令。若内核每值需要十几条指令就会受指令发射限制，必须向量化加载/解包、融合 scale 乘并重叠加载，否则 4-bit 会比 FP8 慢。

**5. 设计：页大小 16 与 128 各有什么取舍？GQA 与 MLA 对 block 网格和布局有什么影响？** 页小碎片少（最坏 15 token 对 127 token），但页表项多、页内连续段短、间接寻址多；页大相反，且对短序列/前缀共享/稀疏更粗。GQA 通常按 $(B,n_{kv},S)$ 建 grid，一个 block 处理共享同一 KV 头的 $g$ 个查询头以摊薄 KV 读取；$n_{kv}$ 小使并行度低，需要 split-KV。MLA 缓存 latent（512+64 维）而非每头 K/V；可用矩阵吸收在潜在空间计算，或还原每头 K/V，两者 tile、访存与数值路径不同。

**6. 诊断：一个 decode 服务的 TPOT 明显高于“权重 + KV 流量 / 带宽”的下界，可能有哪些原因？** 先看是否读入了不必要的数据（权重精度/重复读取、KV 页碎片、非合并访存、页表与量化 scale 额外读取）；看并行度是否不足（batch 1、$n_{kv}$ 小且未 split、SM 空闲）；看低精度 KV 是否陷入指令受限（每字节指令数超预算）；看发射与调度（逐次 launch、CUDA Graph 未启用或未覆盖注意力、CPU 发射追不上 GPU、批处理形状变化导致重捕获）；看内存系统（L2 命中差、HBM 争用、多租户/多卡通信）；最后用 profiler 对照带宽、指令发射、occupancy 与时间线空隙定位。

**7. 设计：在连续批处理下为 decode 启用 CUDA Graph，需要哪些接口约定？** 图捕获要求固定形状/指针与稳定路径：调度器需把本步 batch 大小、序列长度、页表等写入固定缓冲区；按 batch/查询数分桶或对 uniform decode 用满图、对 prefill/mixed 用分段图；注意力后端必须支持在图内执行（文档中只有部分后端支持 full graph）；投机解码的 $1+k$ 查询需要单独形状；还需要处理图内存池、捕获成本与显存预算。图只降低发射开销，若 GPU 已饱和，收益有限。

## 参考资料

- [FlashInfer](source:flashinfer)：同行评议（MLSys 2025）；块稀疏/可组合 KV 格式、JIT 定制注意力模板、负载均衡调度与 CUDA Graph 兼容。
- [LIMINAL](source:liminal-2025)：预印本（2025）；自回归 decode 的解析性能模型与硬件瓶颈分析。
- [Hopper 4-bit KV decode](source:fp4-kv-hopper-2026)：预印本（2026）；无 FP4 硬件时 Hopper 上 4-bit KV 的指令预算、split 调参与实测加速。
- [硬件感知 FP4 FA-4](source:fp4-fa4-2026)：预印本（2026）；Blackwell FP4 注意力的 Direct-P、训练数值边界与加速结果。
- [FlashAttention-4](source:fa4-2026)：预印本（2026）；Blackwell 注意力内核的异步流水、TMEM/2-CTA MMA 与算法—内核协同设计。
- [vLLM 文档](source:vllm-docs)：官方文档（2025）；连续批处理、CUDA Graph 模式与注意力后端兼容性。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)：技术报告（2024）；MLA 的潜在维度与层配置，用于缓存结构对照。
- [H200 产品页](source:h200-page)：官方文档/页面（2026）；141 GB HBM3e 与 4.8 TB/s 带宽口径。

## 覆盖检查与边界

本单元覆盖了知识数据中的全部要点：① prefill 与 decode 的 Roofline 位置差异（$n/4$ 对 $2g/b_{kv}$），以及 KV 读取流量的公式与手算；② paged/block-sparse KV 布局、页大小与块表取舍，以及 FlashInfer 的可组合模板与调度；③ split-KV 的并行度、部分统计量合并、长上下文与变长批负载均衡；④ GQA/MLA 头/潜在向量布局对内核 tile 与访存的影响；⑤ FP8/FP4 KV 在 Hopper/Blackwell 上的容量、带宽、反量化指令预算与数值权衡；⑥ 与 CUDA Graph、连续批处理的接口约定、图模式与内核启动开销。边界：训练与长序列的 IO 感知注意力（在线 softmax、重计算、FA-1 至 FA-4）见 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash)；逐元素、归一化与 epilogue 融合见 [算子融合与推理内核](unit:sys.hw.kernels.fusion)；底层线程与异步搬运见 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)；Triton 实现与 autotune 见 [Triton 块级编程](unit:sys.hw.kernels.triton)。KV 缓存的分配/淘汰/前缀共享/调度策略归 [KV 缓存与推理系统](topic:sys.inf.kv)；低精度格式与训练数值归 [低精度数值格式与训练数值](topic:sys.hw.precision)；性能剖析、MFU/带宽归因与基准方法归 [性能剖析、基准与能耗](topic:sys.hw.measure)；引擎运行时与图捕获的产品级集成可参考 [大模型推理系统](branch:sys.inf)。
