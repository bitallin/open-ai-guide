---
uid: sys.train.memory.activation
kind: unit
title: "激活检查点与重计算"
description: "推导 Transformer 每层激活显存公式，比较逐层全量、选择性、分块与 √L 分段重计算，分析 33% 额外前向开销、与流水线/序列并行的耦合及失效边界。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

训练一个 7B 稠密模型时，参数、梯度、FP32 主权重与 Adam 状态合计约 $16N=112$ GB（推导见 [混合精度与优化器状态](unit:sys.train.memory.mixed)）；这类静态状态可以通过 [数据并行与 FSDP](unit:sys.train.parallel.dp) 分片或 [卸载](unit:sys.train.memory.offload) 缓解。真正让单步 OOM 猝不及防的往往是另一类占用：**激活**。它随微批大小 $b$、序列长度 $s$ 与层数 $L$ 增长，其中注意力分数矩阵按 $s^2$ 增长；当 $s$ 从 2048 翻到 4096，线性激活只翻倍，注意力中间量却变成四倍。一个 7B 模型在 $s=4096$、微批为 1 时，仅激活就可能超过 80 GB 显存，而参数本体只有 14 GB。

这解释了两个常见现象：其一，模型“权重放得下”不等于能训练；其二，长上下文训练的第一道墙常是激活而不是参数。[Korthikanti 等人](source:selective-activation-recompute)（MLSys 2023 同行评议）指出，GPT-3 配置下注意力内部的 $QK^\top$、softmax 与对 $V$ 的加权三组中间量可占每层激活的约 70%；因此只重算这一部分就能显著降显存，而他们口径下的额外 FLOPs 仅 2.7%（MT-NLG 为 1.6%）。[Chen 等人](source:sublinear-memory)（2016 预印本）则用分段检查点把 $n$ 层网络的峰值激活从 $O(n)$ 降到 $O(\sqrt{n})$，额外成本约一次前向。[TorchTitan](source:torchtitan-2024)（预印本，2024）把激活检查点做成 full AC、op-level SAC、layer-level SAC 三种粒度；[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告/预印本，2024）重算 RMSNorm 与 MLA 上投影，并把 SwiGLU 输入以 FP8 缓存、反向重算其输出；[Llama 3 技术报告](source:llama3-2024)（技术报告/预印本，2024）用上下文并行降低超长序列的显存瓶颈，并处理流水线首 stage 的内存不均。

学完本单元，你应能：

1. 写出标准 Transformer 每层激活显存的公式，逐项说明 $34sbh$ 与 $5as^2b$ 各由哪些张量组成，并解释 $s$、$b$、$L$、TP/SP/PP 如何改变它。
2. 区分逐层全量检查点、选择性重计算、分块/算子级重计算与 $\sqrt{L}$ 分段检查点，说明各自保存什么、重算什么。
3. 用 $F$ 与 $B$ 推导“额外一次前向约为 33%”的适用条件，解释选择性重计算开销为何可低到 1%–3% 量级。
4. 推导 $\sqrt{L}$ 分段的显存最优分配 $k^*=\sqrt{L M_0/A_{\text{ckpt}}}$，判断它何时真正优于逐层检查点；说明重计算与流水线、序列/上下文并行叠加时峰值、气泡与通信的变化。
5. 在给定显存预算下选择检查点粒度与重算策略，指出随机性、数值复现、实现开销与公式假设方面的失效条件。

本单元承接 [混合精度与优化器状态](unit:sys.train.memory.mixed) 的状态字节预算（不重复推导），聚焦激活账本与“用算力换显存”；CPU/NVMe 搬运见 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)，分配器、碎片与分阶段峰值见 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)；长上下文 CP 语境下的分片与 KV 交换见 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)。

## 先修与直觉

先修是 [混合精度与优化器状态](unit:sys.train.memory.mixed) 的 16 字节/参数状态基线、[并行策略](topic:sys.train.parallel) 中 TP/PP/SP 的切分对象、[GPU 显存层次](unit:sys.hw.gpu.memory) 中 HBM 容量与带宽的区别，以及 [神经网络与反向传播](topic:fnd.dl.training) 中“反向传播需要前向保存的张量”。若对 SP 与 TP 的关系还不清楚，可先读 [序列并行与上下文并行](unit:sys.train.parallel.sp-cp) 的概念部分；若对流水线在途微批不熟，可看 [流水线并行](unit:sys.train.parallel.pp)。

直觉图像是“现场记录”与“书签重读”。训练像拍摄，前向每个算子都是镜头；反向要重放某个镜头求导，就必须回到当时的现场。HBM 是仓库，激活是为重放保存的素材。注意力要记录每个位置两两之间的“互动现场”（$s\times s$ 的分数与 softmax 结果），所以素材量随序列长度平方增长；MLP 只记录每个 token 的中间线性结果，所以随 $s$ 线性增长。**逐层检查点**像只在每场戏开拍前记“布景总览”：仓库里只留每层输入，重放本场时临时重搭道具（重算），代价是重搭一遍。**选择性重计算**是只重读页码多、做起来快的插页（注意力分数），其余正文仍抄摘要；**$\sqrt{L}$ 分段**是连每章开头也不全记，只把全书分成 $\sqrt{L}$ 大段，每段开头记一次。笔记越少、重读越多，这是一条连续的“显存—算力”曲线。

直觉边界：重算增加真实 FLOPs，在计算受限的步里会直接拉长步时；重算未必省带宽，若重算需要重新 all-gather 参数或激活，通信反而增加；带 dropout 的层重算时必须重放同一随机掩码，否则梯度与不重算不等价；整层或整段重算的峰值还包括“重算当前层/段时临时展开的内部激活”，不能只按保存的检查点大小估算。投影、归一化与自定义融合算子也可能改变每层保存量，公式只给出一阶近似。

## 定义、符号与假设

**定义（激活）**：前向过程中产生、且在反向计算梯度时必须读回的任意张量，包括线性层输入、归一化输入、非线性输入、注意力分数与 softmax 输出、dropout 掩码等；不包括模型参数、参数梯度、优化器状态和通信缓冲。这个定义沿用 [Korthikanti 等人的记账口径](source:selective-activation-recompute)，因此“激活显存”是模型状态之外的增量；模型状态 $16N$ 的拆分见 [混合精度与优化器状态](unit:sys.train.memory.mixed)，本单元不再重复推导。

记层数为 $L$，序列长度为 $s$，微批大小为 $b$，隐藏维为 $h$，注意力头数为 $a$（$h=ad$，$d$ 为每头维度），张量并行度为 $t$，流水线并行度为 $p$，交错流水线阶段数为 $m$。激活元素按 16 位（2 字节）存储，dropout 掩码按 1 字节存储。不做并行与重计算时，标准 Transformer（MHA + 4 倍扩展 MLP + 两个 LayerNorm）每层激活显存为

$$
A_{\text{layer}} = s b h \left(34 + 5\frac{as}{h}\right)\ \text{bytes},
$$

它由三部分相加：

$$
A_{\text{attn}} = 11sbh + 5as^2b,\qquad A_{\text{mlp}} = 19sbh,\qquad A_{\text{ln}} = 4sbh.
$$

其中 $5as^2b$ 的 5 份来自：softmax 输出 $2as^2b$、softmax dropout 掩码 $as^2b$、对 $V$ 加权前保存的 dropout 输出 $2as^2b$；$34sbh$ 来自注意力块其余线性与 dropout 的 $11sbh$、MLP 的 $19sbh$、两个 LayerNorm 的 $4sbh$。记单层完整激活为 $M_0=sbh(34+5as/h)$，保存一层输入的检查点为 $A_{\text{ckpt}}=2sbh$ 字节。

**四类重计算策略**：

- **逐层全量重计算（full activation recomputation）**：前向只保存每层输入 $A_{\text{ckpt}}$，反向逐层重算该层内部激活；持久激活约 $L\cdot A_{\text{ckpt}}$，仍有单层 $M_0$ 的瞬时工作集。
- **选择性重计算（selective activation recomputation）**：按算子决定保存或重算。Korthikanti 等人的版本保留线性、MLP、LayerNorm 等 $34sbh$ 部分，只重算注意力 $QK^\top$、softmax、softmax dropout 与对 $V$ 的加权；保存量变为 $34sbh$（TP+SP 下为 $34sbh/t$），不保存 $5as^2b$。
- **分块/算子级重计算（block / op-level recomputation）**：在算子内部按 tile 重算（如 FlashAttention 反向重新计算注意力块），或在框架层保存计算密集算子、重算其余算子（TorchTitan 的 op-level SAC；DeepSeek-V3 重算 RMSNorm 与 MLA 上投影）。
- **分段/$\sqrt{L}$ 检查点**：把 $L$ 层分成 $k$ 段，只保存 $k$ 个段边界，反向处理某段时重算并保存段内 $L/k$ 层的内部激活；优化 $k$ 使峰值最小。

**代价模型**：设一次前向 FLOPs 为 $F$、一次反向为 $B$，通常 $B\approx2F$。不重算时 $T_0=F+B\approx3F$；全量逐层重算增加一遍前向，$T_{\text{full}}=2F+B\approx4F$，相对开销

$$
\frac{\Delta T}{T_0}=\frac{F}{F+B}=\frac{1}{1+B/F}.
$$

当 $B=2F$ 时为 $1/3\approx33.3\%$；若被重算部分占前向 FLOPs 的比例为 $r$，则 $\Delta T/T_0=rF/(F+B)\approx r/3$。**分段显存模型**：$k$ 段等容量时，反向处理当前段需持有 $k$ 个段边界与当前段 $L/k$ 层内部激活：

$$
A_{\text{seg}}(k) = k A_{\text{ckpt}} + \frac{L}{k} M_0.
$$

**假设边界**：上述模型不计参数/梯度/优化器状态（见 [混合精度单元](unit:sys.train.memory.mixed)），不计通信与工作区，不计保存 RNG 状态与量化元数据；$B\approx2F$ 忽略嵌入/输出层与 softmax 等低阶项；“重算一次”假设每个被重算的层/段在一步内恰好被重算一次。若开启激活卸载或检查点共享，显存与时间还需加入搬运项。

## 推导：激活显存、选择性重计算与分段检查点

**1. 每层账单与缩放。** 单头 $s\times s$ 的分数/权重矩阵产生 $as^2b$ 个元素；softmax 输出保存 $2as^2b$、dropout 掩码 $as^2b$、对 $V$ 加权前保存的 dropout 输出 $2as^2b$，合计 $5as^2b$。线性区共 $34sbh$。$L$ 层总激活近似 $L A_{\text{layer}}$，对 $L$ 与 $b$ 线性，对 $s$ 包含一次项 $34sbh$ 与二次项 $5as^2b$；注意力项主导的条件是

$$
5\frac{as}{h} > 34
\quad\Longleftrightarrow\quad
s > \frac{34h}{5a}.
$$

对 $h=4096$、$a=32$，阈值是 $870.4$ 个 token：$s=512$ 时线性项占优，$s=2048$ 时注意力项约占 70%。阈值只依赖 $h/a$。

**2. 张量/序列并行与流水线。** 只做 TP 时，每层激活为

$$
A_{\text{layer}}^{\text{TP}} = sbh\left(10 + \frac{24}{t} + 5\frac{as}{ht}\right)\ \text{bytes};
$$

再加序列并行（SP，沿序列维切分 LayerNorm/dropout 等激活，并与 TP 同组 all-gather）后，

$$
A_{\text{layer}}^{\text{TP+SP}} = \frac{sbh}{t}\left(34 + 5\frac{as}{h}\right)\ \text{bytes}.
$$

SP 让线性区也按序列切，代价是每个 Transformer 层前向一次 all-gather 激活、反向对应通信，因此收益依赖 TP 组存在。流水线方面，GPipe 类同步流水线的第一 stage 需保留 $p$ 个微批的激活，而每 stage 只含 $L/p$ 层，乘积仍是 $L$ 层当量：

$$
A_{\text{total}}^{\text{PP}} = \frac{sbhL}{t}\left(34 + 5\frac{as}{h}\right)\ \text{bytes}.
$$

交错流水线的因子约为 $1+\frac{p-1}{pm}$（$m$ 为交错阶段数，不同调度略有差异）。**结论：流水线切的是层而不是每卡激活的层当量**；它降低单 stage 的参数/状态，激活仍需按在途微批核算。

**3. FlashAttention 改变了什么。** 标准实现把 $s\times s$ 分数、softmax 输出与 dropout 掩码物化在 HBM，产生 $5as^2b$ 项。FlashAttention 把 $Q,K,V$ 分块搬入 SRAM，在线计算 softmax 归约，反向再分块重算注意力矩阵，不把 $s\times s$ 矩阵写回 HBM；保存的注意力中间量降为与 $s$ 线性的 $K,V$、输出与 log-sum-exp 等，$O(s^2)$ 项从“持久激活”中消失，代价是反向额外重算与片上工作集。它与选择性重计算目标部分重叠：都针对 $5as^2b$，前者在内核内完成，后者在框架层选择保存/重算哪些算子。若使用 FlashAttention，容量规划可近似把 $A_{\text{layer}}$ 降为线性部分。

**4. 选择性重计算为什么划算。** 注意力的 $QK^\top$ 与对 $V$ 加权各约 $2as^2d$ FLOPs，合计

$$
F_{\text{core}} \approx 4as^2d = 4s^2h\ \text{FLOPs},
$$

而每层线性与 MLP 前向约 $24sh^2$ FLOPs（QKV/输出投影 $8sh^2$ 加 4 倍扩展 MLP $16sh^2$ 的一阶近似）。两部分“保存字节/重算 FLOPs”分别为

$$
\frac{5as^2b}{4s^2h}=\frac{5ab}{4h}\ \text{B/FLOP},
\qquad
\frac{19sbh}{16sh^2}=\frac{19b}{16h}\ \text{B/FLOP}.
$$

以 $a=32$、$h=4096$、$b=1$ 为例，注意力核心约 $0.00977$ B/FLOP，MLP 约 $0.00029$ B/FLOP，前者单位重算 FLOPs 换来的显存节省高约三十倍。因此“只重算注意力”能以极小 FLOPs 代价拿掉 $5as^2b$，保存量从 $sbh(34+5as/h)$ 降到 $34sbh$（TP+SP 下 $34sbh/t$）。节省比例为

$$
\frac{5as^2b}{sbh(34+5as/h)}=\frac{5as/h}{34+5as/h}.
$$

对 GPT-3（$a=96,s=2048,h=12288$，$5as/h=80$）为 $80/114\approx70.2\%$，对 MT-NLG（$a=128,s=2048,h=20480$，$5as/h=64$）为 $64/98\approx65.3\%$，与论文报告的 70%/65% 一致；论文按完整训练 FLOPs 报告的额外开销为 2.7%/1.6%。量级取决于 $s/h$：序列越长，注意力项越重要。

**5. 全量重计算的 33% 从哪来、何时失效。** 全量重算对每层重复一次内部前向，额外 FLOPs 约一次前向 $F$，总计算从 $F+B$ 变为 $2F+B$；代入 $B=2F$ 得 $(4F-3F)/(3F)=1/3$。只重算比例 $r$ 的层/算子时开销约 $r/3$；若 $B/F$ 偏离 2（长序列注意力反向更贵、融合算子改变比例）或省掉 HBM 读取改变瓶颈，wall-clock 会偏离 33%，需以 profiler 为准。

**6. $\sqrt{L}$ 分段的推导与适用条件。** 对 $A_{\text{seg}}(k)=kA_{\text{ckpt}}+(L/k)M_0$ 求导：

$$
\frac{dA_{\text{seg}}}{dk}=A_{\text{ckpt}}-\frac{LM_0}{k^2}=0
\quad\Longrightarrow\quad
k^*=\sqrt{\frac{L M_0}{A_{\text{ckpt}}}},
\qquad
A_{\text{seg}}^*=2\sqrt{L M_0 A_{\text{ckpt}}}.
$$

代入 $M_0=sbh(34+5as/h)$、$A_{\text{ckpt}}=2sbh$：

$$
k^*=\sqrt{\frac{L}{2}\left(34+5\frac{as}{h}\right)},
\qquad
A_{\text{seg}}^*=2sbh\sqrt{2L\left(34+5\frac{as}{h}\right)}.
$$

与逐层全量检查点的持久部分 $2Lsbh$ 相比，

$$
\frac{A_{\text{seg}}^*}{2Lsbh}=\sqrt{\frac{2}{L}\left(34+5\frac{as}{h}\right)},
$$

因此分段策略只在 $L>2(34+5as/h)$ 时优于逐层检查点；以 $5as/h=80$ 为例，阈值约为 $L>228$。这纠正了一个常见误解：$\sqrt{L}$ 检查点不是“更细的逐层检查点”，在层数不够深时反而更费显存，因为每段重算展开的 $L/k$ 层内部激活 $M_0$ 远大于一份层输入 $2sbh$。时间上每段在反向重算一次，总重算仍约一次前向（约 33%），而非更多；递归分段可进一步做到 $O(\log L)$ 显存，但额外前向代价上升到 $O(L\log L)$ 级别，不适合作为默认方案。

**7. 分块/算子级重计算。** FlashAttention 在反向以 tile 为单位重算注意力矩阵，可视为内核内的分块重算：保存 $Q,K,V$、输出与 log-sum-exp，节省 $5as^2b$ 的 HBM 占用，同时增加少量注意力 FLOPs 与片上访存。TorchTitan 的 op-level SAC 在 PyTorch 算子图上选择“保存计算密集算子、重算其余算子”；DeepSeek-V3 按算子重算 RMSNorm 与 MLA 上投影，并把 SwiGLU 输入以 FP8 缓存、反向重算其输出。它们遵循同一原则：按 $\Delta M/\Delta F$（每多算 1 FLOP 省多少字节）从高到低选，而不是整层粗暴开关。

**8. 与流水线、序列并行的耦合。** 流水线方面，激活检查点减少的是“每层每微批保存的激活”，但在途微批数量仍由调度决定：GPipe 第一 stage 保留 $p$ 个微批的激活当量，1F1B 稳定阶段保留的在途微批更少，DualPipe 通过双向流水线重叠通信。DeepSeek-V3 报告其 DualPipe 相比 1F1B/ZB1P 峰值激活只增加约 $1/PP$（表中 Activation 约为 $PP+1$ 对 $PP$），且不随微批数增长；这说明重计算与流水线叠加时，不能只把每层激活乘上 $L$，还要看在途微批数、阶段是否交错以及首尾 stage 嵌入/输出层的不均衡（Llama 3 报告第一 stage 因嵌入与预热微批存在内存不均，并调整层分配）。重算让反向阶段变长，改变以 $F$、$B$ 为基础的流水线气泡/步时估算，需要重新评估。序列并行方面，SP 在每层前向 all-gather 激活、反向对应通信；做检查点后反向重算需要重新 all-gather 输入，可能增加一次层内通信；选择性重计算若把整个注意力块排除在保存之外，也会改变需保存的中间量。CP 把序列分块到多卡，每卡只处理局部序列，注意力需跨卡交换 KV；重算若需再次读取远端 KV，通信与调度都要重新规划，详见 [长序列激活、重计算与显存](unit:sys.train.longctx.memory) 与 [上下文并行实现](unit:sys.train.longctx.cp)。

## 算法流程与复杂度

下面把“无重算 → 选择性/算子级 → 逐层全量 → 分段”的预算内选择，写成简化但可运行的流程；输入包含每层完整激活 $M_0$、层输入检查点 $A_{\text{ckpt}}$、算子列表与显存预算，输出检查点边界与被重算算子。

```text
输入: 层数 L, 每层完整激活 M0, 层输入检查点 Ackpt,
      算子列表 Ops(ΔM, ΔF), 显存预算 B_mem
输出: 检查点边界集合 C 与重算算子集合 R
1  if L * M0 <= B_mem: return C=∅, R=∅
2  # 先按 ΔM/ΔF 从高到低选算子做选择性重算
3  R ← greedy_knapsack(Ops, 目标: 省到 B_mem)
4  if L * M_keep(R) + transient(R) <= B_mem: return C={0..L}, R
5  # 逐层全量检查点：只保存每层输入
6  if L * Ackpt + M0 <= B_mem: return C={0..L}, R=∅
7  # 分段检查点：搜索 k，使 k*Ackpt + ceil(L/k)*M0 不超预算
8  best ← none
9  for k = 1..L:
10     A(k) ← k*Ackpt + ceil(L/k)*M0
11     if A(k) <= B_mem and (best=none or A(k) < A(best)): best←k
12 if best: C ← 每 ceil(L/best) 层一个边界; return C, R
13 报预算不足
```

**空间复杂度**：无重算为 $L M_0$；逐层全量检查点持久 $L A_{\text{ckpt}}$ 加反向当前层 $M_0$ 瞬时；选择性重算为 $34sbh$ 类线性项加当前算子临时工作区；分段为 $k A_{\text{ckpt}}+\lceil L/k\rceil M_0$。**时间复杂度**：逐层与分段都约增加一次前向（$r=1$ 时 33% 口径）；选择性只增加所选算子前向 FLOPs（按 $r/3$ 口径估算）；规划本身 $O(L)$ 次分段评估或 $O(\log L)$ 次凸搜索，贪心背包排序 $O(\lvert Ops\rvert\log\lvert Ops\rvert)$。真正运行时还要计入检查点保存/读取、重算导致的额外 all-gather、RNG 状态恢复、kernel 启动与调度开销。

## 手算示例：32 层模型的激活与重算账本

设 $L=32$、$s=2048$、$b=1$、$h=4096$、$a=32$、BF16 激活。由 $5as/h=5\times32\times2048/4096=80$、因子 $114$、$sbh=8{,}388{,}608$，每层

$$
A_{\text{layer}}=114\times8{,}388{,}608=956{,}301{,}312\ \text{B}\approx0.956\ \text{GB},
$$

其中 $34sbh=285{,}212{,}672$ B（约 285.2 MB），$5as^2b=671{,}088{,}640$ B（约 671.1 MB，占 70.2%）；32 层合计约 30.60 GB。若序列翻到 $s=4096$，$5as/h=160$，因子 194，每层约 3.255 GB，32 层约 104.2 GB，单张 80 GB 卡仅激活就放不下。

**（A）逐层全量检查点**：每层保存输入 $2sbh=16{,}777{,}216$ B；32 层持久部分约 0.537 GB，反向重算当前层的瞬时工作集约 0.956 GB，峰值约 1.49 GB（不含参数状态、梯度与通信）。计算侧，若反向为前向 2 倍，额外一次前向使每步从 $3F$ 变为 $4F$，约 +33.3%。对 $s=4096$ 情形，持久部分约 1.07 GB，单层瞬时约 3.25 GB。

**（B）选择性重计算**：保存 $34sbh$ 部分，每层 285.2 MB，32 层约 9.13 GB；反向重算单层注意力若按标准物化分数矩阵，瞬时约 0.671 GB（$s=4096$ 时约 2.68 GB），峰值约 9.8 GB（$s=2048$）。重算 FLOPs 每层约 $4s^2h=4\times2048^2\times4096=68{,}719{,}476{,}736$（68.7 GFLOPs）；每层前向线性与注意力合计约

$$
24sh^2+4s^2h\approx824.6+68.7\approx893.3\ \text{GFLOPs},
$$

按训练 3 倍前向估算（每层 2.68 TFLOPs），额外比例约 $68.7/2680\approx2.56\%$。也就是说，选择性重计算用约 2.6% 的额外 FLOPs 换来约 70% 的激活下降（30.60 GB 降到约 9.8 GB），而全量检查点用 33.3% 换到约 1.49 GB；若显存缺口必须填到 2 GB 以下，只能选全量或分段。

**（C）$\sqrt{L}$ 分段**：对 $L=32$，$k^*=\sqrt{L(34+5as/h)/2}=\sqrt{32\times57}\approx42.7>L$，约束下取 $k=L$，显存 $32\times2sbh+1\times114sbh=178sbh\approx1.49$ GB，与逐层检查点相同，并不更优。把模型加深到 $L=1024$ 时，$k^*=\sqrt{1024\times57}\approx241.6$，最小分段显存约 $2\sqrt{1024\times114sbh\times2sbh}\approx966.5sbh\approx8.11$ GB，而逐层检查点持久部分 $2{,}048sbh\approx17.18$ GB，此时分段才约 2.1 倍胜出；时间上两种方案都约多一次前向。$\sqrt{L}$ 的收益依赖“层数足够深”且“每层内部激活远大于层输入”，不是所有模型的默认优化。

**换一个配置练手**：$L=24$、$s=1024$、$b=2$、$h=2048$、$a=16$。$5as/h=40$，因子 74，$sbh=4{,}194{,}304$，每层 $74\times4{,}194{,}304=310{,}378{,}496$ B（约 310.4 MB），24 层约 7.45 GB；逐层检查点持久部分约 0.20 GB，反向单层瞬时约 310.4 MB。

## 方案对比与权衡

下表把激活配置放在同一标尺上（$L=32$、$s=2048$、$b=1$、$h=4096$、$a=32$、BF16；除全量重算行外均为无重算的持久激活，不含参数状态、梯度、通信缓冲与工作区；“瞬时”指反向重算时的当前层工作集）。

| 配置 | 每层激活（字节） | 32 层总量 | 说明与代价 |
| --- | --- | ---: | --- |
| 无并行 | $sbh(34+5as/h)=114sbh$ | 30.60 GB | 基准；注意力项占 70% |
| TP=8，无 SP | $sbh(10+24/t+5as/(ht))=23sbh$ | 6.17 GB | 每层两次 AllReduce；线性区未按序列切 |
| TP=8 + SP | $(sbh/t)(34+5as/h)=14.25sbh$ | 3.83 GB | 增加激活 all-gather；TP 组内通信 |
| TP=8 + SP + 选择性重算 | $34sbh/t=4.25sbh$ | 1.14 GB | 不保存注意力分数；重算注意力核心 |
| 全量逐层重算 | $2sbh$（持久） | 0.537 GB | 另有单层瞬时 0.956 GB；约多一次前向 |
| FlashAttention（近似） | 约 $34sbh$（无并行） | 约 9.13 GB | 分数矩阵不落 HBM；反向重算注意力 |

重计算策略的对照如下（同一 32 层算例，时间口径以 $B\approx2F$ 为基础）：

| 策略 | 保存内容 | 持久激活/层 | 额外 FLOPs | 适用与代价 |
| --- | --- | ---: | --- | --- |
| 不重算 | 全部中间激活与掩码 | 约 $114sbh$ | 0 | 显存充足；长序列最先爆 |
| 逐层全量检查点 | 每层输入 | $2sbh$，另有单层瞬时 $M_0$ | 约一次前向，33% 口径 | 显存最紧；层数线性增长 |
| 选择性注意力重算 | 线性与 MLP 中间量 | $34sbh$（TP+SP 下 $34sbh/t$） | 注意力核心 $4s^2h$，论文 1.6%–2.7% | 注意力项主导；保留线性激活 |
| FlashAttention/分块重算 | $Q,K,V$、输出、log-sum-exp | 线性项，不含 $s^2$ 矩阵 | 反向 tile 重算，小到中等 | 长序列；依赖内核与精度支持 |
| 算子级 SAC（TorchTitan 类） | 计算密集算子，其余重算 | 可配置，介于两者之间 | 取决于保存/重算划分 | 需按算子画像调参 |
| $\sqrt{L}$ 分段检查点 | $k$ 个段边界 + 当前段内部量 | $k^*A_{\text{ckpt}}+(L/k^*)M_0$ | 约一次前向，33% 口径 | 层数极深（$L>2(34+5as/h)$）；调度复杂 |

选择原则：先看显存缺口的“形状”。如果缺口主要来自 $5as^2b$，优先选择性重算或 FlashAttention；如果显存预算极紧且可接受 33% 计算，逐层全量；如果层数达到数百上千且逐层检查点仍不够，再考虑 $\sqrt{L}$ 分段；若重算会让步时超过 SLO 或下游并行维的通信被放大，则应回退到更小 microbatch、更多分片或 offload，而不是继续加密检查点。

## 常见误区、反例与失效条件

1. **误区：逐层全量检查点把激活降到 $O(\sqrt{L})$。** 错。逐层检查点保存每层输入，持久部分是 $L\cdot2sbh$，仍为 $O(L)$；$O(\sqrt{L})$ 只属于“每 $\sqrt{L}$ 层设一个段边界、段内重算”的分段策略，而且仅在 $L>2(34+5as/h)$ 时优于逐层；32 层、$5as/h=80$ 时阈值是 228 层。
2. **误区：重计算一定让训练时间增加 33%。** 33% 只对应“所有层全量重算 + 反向约为前向 2 倍 + 额外一次完整前向”。选择性重计算在 GPT-3/MT-NLG 的论文口径下只有 2.7%/1.6%；只重算部分层或算子时按 $r/3$ 或 $F_{\text{core}}/(F+B)$ 缩放；若反向代价高于 2F、重算触发额外通信或低效内核，33% 也可能被超过。
3. **误区：激活只由模型参数量决定，参数放得下就能训练。** 反例：7B 模型参数 BF16 约 14 GB，但 $L=32,s=4096,h=4096,a=32,b=1$ 时激活约 104 GB（按标准 MHA 物化公式），单卡 80 GB 会先被激活打满；同一模型在 $s=512$ 时激活远小于此。
4. **误区：$34sbh+5as^2b$ 适用于任何 Transformer。** 该式假设标准 MHA、4 倍 MLP、BF16 激活、物化注意力分数。GQA 减少 KV 头数、MLA 对 Q 做低秩压缩（[DeepSeek-V3](source:deepseek-v3-2024) 指出这可降低训练激活显存）、SwiGLU 增加门控中间量、FP8 激活改变字节数、融合算子消除部分中间量，都会让常数甚至 $s^2$ 项发生变化；必须按实际算子重记账。
5. **误区：用了 FlashAttention 后激活不再随序列增长。** FlashAttention 消除的是落 HBM 的 $s^2$ 矩阵，线性区的 $34sbh$ 仍随 $s$ 增长；$s$ 很大时仍需 TP/SP、CP、检查点或更小 microbatch。反向还要重算注意力，增加一定 FLOPs。
6. **误区：流水线并行把每卡激活按 $p$ 缩小。** 每 stage 只含 $L/p$ 层，但第一 stage 要保留 $p$ 个在途微批，乘积仍是 $L$ 层当量；真正缩小激活的是 TP/SP、CP、检查点与更小 microbatch。
7. **误区：重计算只省显存、不影响正确性；或检查点粒度越细越好。** 带 dropout、随机数或非确定性 reduction 的算子在重算时若未恢复同一 RNG 状态/种子，重算激活与原始前向不同，梯度会偏离；严格复现需保存并重放 RNG 状态或使用确定性内核。粒度越细通常越省显存，但每层包裹会带来更多保存/恢复、重算与内核启动开销；op-level SAC 若把低计算强度算子也保存，省不了多少显存却增加管理复杂度，应在预算内选择“足够细”的最小重算集合。
8. **误区：检查点保存的是模型权重。** 本单元的“检查点”是激活检查点（activation checkpointing），用于单步内以算力换显存；保存权重、优化器状态与数据游标用于故障恢复的是模型检查点，归 [集群检查点](unit:sys.train.cluster.checkpoint)，两者常被同名混淆。
9. **失效条件**：层非均匀（首尾嵌入/输出层、MoE 路由缓冲、长短注意力混合）时 $k^*$ 公式需重算；启用激活 offload 后，分段/选择性重算的搬运体积与 PCIe 时间可能改变最优；使用 FP8 激活存储时 $M_0$ 的字节数与重算精度都要重新核验；极端长序列下 $s^2$ 项若未用 FlashAttention 或 CP，重算/不重算都可能直接超出容量。

## 2024 年后的研究前沿与开放问题

2024 年后的工程报告把激活管理放进“多并行维联合”里考虑。[Llama 3 技术报告](source:llama3-2024)（技术报告/预印本，2024）在长上下文阶段使用上下文并行把输入上下文分段，降低超长序列的显存瓶颈，并指出流水线第一 stage 因嵌入层与预热微批存在内存不均、需要调整层分配；这说明激活峰值不仅由公式决定，还受调度与阶段均衡影响。[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告/预印本，2024）在 671B 总参、37B 激活的 MoE 上报告：MLA 对查询做低秩压缩以降低训练激活显存，反向重算 RMSNorm 与 MLA 上投影，并把 SwiGLU 输入以 FP8 缓存、反向重算其输出；配合 DualPipe，其峰值激活相比 1F1B/ZB1P 仅增加约 $1/PP$ 且不随微批数增长。这些是“按算子选择性地保存/重算”的工业实现，而非教科书式的整层 checkpoint。[TorchTitan](source:torchtitan-2024)（预印本，2024）把激活检查点做成 full AC、op-level SAC 与 layer-level SAC 三种旋钮：op-level 保存计算密集算子、只重算其余算子，layer-level 每 $x$ 个 TransformerBlock 包一层，用配置换显存与重算。块级重算的基石仍是 [FlashAttention](source:flash-2022)（NeurIPS 2022 同行评议）；2024 年后的 [context-parallel-2024](source:context-parallel-2024) 与 [composable-cp-2026](source:composable-cp-2026) 把百万 token 的 CP 做成可组合/精确方案，间接改变长序列下重算与 KV 交换的边界。

开放问题：① GQA/MLA/SwiGLU/MoE 路由缓冲下统一且可复现的激活记账标准仍缺失；② 长上下文 CP 与 PP、重计算叠加时“每卡峰值”如何解析建模，目前多靠实测；③ 带 dropout/随机数/非确定性内核的重算如何既保证数值等价又保持吞吐；④ FP8/FP4 激活存储与重算的数值等价性、实际收益及跨模型统计仍不足；⑤ 能否由编译器/调度器在给定 4D/5D 并行与内存预算下自动求解“保存/重算/卸载/分片”组合，而不是依赖专家手调。这些问题在 [长序列激活、重计算与显存](unit:sys.train.longctx.memory)、[低精度数值格式与训练数值](topic:sys.hw.precision) 与 [训练框架](topic:sys.train.frameworks) 中继续展开。

## 自测与面试追问

以下 5 题按概念、计算、机制与设计递进，用于自测，并非企业真题。

**1. 概念：为什么注意力项是 $5as^2b$，而线性区是 $34sbh$？为什么选择性重计算只重算注意力就能省大部分激活？** $as^2b$ 是每个头 $s\times s$ 的注意力矩阵元素数；$2as^2b$ 给 softmax 输出、$as^2b$ 给 softmax dropout 掩码、$2as^2b$ 给对 $V$ 加权前的 dropout 输出，共 5 份。线性区的 $34sbh$ 来自注意力块其余 $11sbh$、MLP $19sbh$ 与两个 LayerNorm $4sbh$，都随 $s$ 线性。$s$ 较大时 $5as^2b$ 占总激活的 $5as/h$ 比例（GPT-3 为 80/114≈70%）；重算它只需 $QK^\top$ 与对 $V$ 加权约 $4s^2h$ FLOPs，单位 FLOPs 显存节省远高于重算 MLP。

**2. 计算：$L=24$、$s=1024$、$b=2$、$h=2048$、$a=16$，求无并行激活总量；若逐层全量检查点，持久部分与重算代价是多少？** $5as/h=40$，因子 74，$sbh=4{,}194{,}304$，每层 $74sbh=310{,}378{,}496$ B≈310.4 MB，24 层约 7.45 GB。逐层检查点持久部分 $24\times2sbh=201{,}326{,}592$ B≈0.20 GB；反向单层瞬时约 310.4 MB；若反向约为前向 2 倍，额外一次前向使每步约从 $3F$ 增到 $4F$，约 +33%。

**3. 推导：若 $L=512$、$5as/h=80$、$M_0=114sbh$、$A_{\text{ckpt}}=2sbh$，$\sqrt{L}$ 分段的最优 $k^*$ 与显存相对逐层检查点如何？** $k^*=\sqrt{512\times114/2}=\sqrt{29184}\approx170.8$；最小显存 $2\sqrt{512\times114sbh\times2sbh}\approx683.4sbh$，逐层全量检查点持久部分 $2\times512sbh=1024sbh$，分段约为其 0.67 倍（约省 33%）。若 $L=32$，$k^*\approx42.7>L$，分段反而不如逐层。

**4. 设计：一台 80 GB GPU 要训练 $L=32,s=4096,h=4096,a=32,b=1$ 的模型，标准注意力激活约 104 GB。你会按什么顺序考虑方案？** 先确认是否可用 FlashAttention 或选择性重算去掉 $5as^2b$（约 18.25 GB 线性 + 2.68 GB 单层临时）；若不够，启用逐层检查点（持久约 1.07 GB + 单层 3.25 GB 瞬时），代价约 +33% 前向；还可用 TP/SP 把线性区按 $t$ 缩小、更小序列/微批或 CP 分摊；若参数与优化器状态也挤占显存，再考虑 [卸载](unit:sys.train.memory.offload) 或状态分片（[数据并行](unit:sys.train.parallel.dp)）。最后用 profiler 与实际 `memory_allocated`/`memory_reserved` 验证。

**5. 诊断：训练步时从 1.0 s 升到 1.45 s，同时把逐层检查点粒度从每 4 层改成每层，并启用了 SP；你会先怀疑什么？** 先确认是否全层重算 + 反向比例导致约 33% 的 FLOPs 增量；再检查 SP 下反向重算是否多了一次 all-gather、检查点保存/恢复与内核启动是否放大；若日志显示实际只重算部分算子，则可能是 RNG 状态搬运、重算导致的内存/通信竞争或 profiler 口径问题。对照固定 batch、序列、并行配置做 A/B，而不是只看理论 33%。

## 参考资料

- [Korthikanti et al., 2022](source:selective-activation-recompute)：同行评议（MLSys 2023）；激活显存公式、TP/SP 变体、选择性重计算与 GPT-3/MT-NLG 例子。
- [Chen et al., 2016](source:sublinear-memory)：预印本；激活检查点与子线性显存分析，分段检查点 $\sqrt{n}$ 结论。
- [Dao et al., 2022](source:flash-2022)：同行评议（NeurIPS 2022）；IO 感知精确注意力与块级重算。
- [Liang et al., 2024](source:torchtitan-2024)：预印本；TorchTitan 的 full AC、op-level SAC 与 layer-level SAC。
- [DeepSeek-AI, 2024](source:deepseek-v3-2024)：技术报告（预印本）；MLA 降激活、RMSNorm/MLA 上投影重算、SwiGLU 输入 FP8 缓存与 DualPipe 峰值。
- [Grattafiori et al., 2024](source:llama3-2024)：技术报告（预印本）；长上下文 CP、流水线内存不均与大规模训练基础设施。
- [Rajbhandari et al., 2020](source:zero)：同行评议（SC 2020）；激活之外的模型状态与 16 字节/参数基线（详见 [混合精度单元](unit:sys.train.memory.mixed)）。

## 覆盖检查与边界

本单元合并覆盖“激活显存”与“激活检查点/重计算”的全部要点：逐层拆出 $34sbh+5as^2b$，解释注意力中间量、TP/SP/PP 变体与 FlashAttention 对 $s^2$ 项的影响；逐层检查点保存每层输入而不保存层内激活，显存仍随 $L$ 线性但常数大幅降低；$\sqrt{L}$ 分段把层相关激活降到 $O(\sqrt{L})$ 的推导与 $L>2(34+5as/h)$ 条件；额外一次前向约 33% FLOPs 的口径及失效条件；选择性重计算只重算注意力 $QK^\top$/softmax/对 $V$ 加权、保留线性激活的收益-代价；分块/算子级重算、检查点粒度与预算调参；重计算与流水线、序列/上下文并行叠加时峰值、气泡和通信的重新评估；以及可复算的 32 层手算与激活/OOM 排障流程。与相邻单元的边界：模型状态字节预算（BF16 权重/梯度、FP32 主权重与 Adam 矩的 16N）与主权重必要性归 [混合精度与优化器状态](unit:sys.train.memory.mixed)，本单元只引用其结果；状态分片与通信量归 [并行策略](topic:sys.train.parallel) 与 [数据并行](unit:sys.train.parallel.dp)；CPU/NVMe 卸载的 PCIe 带宽、AIT 与重叠归 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)；分配器碎片、CUDA Graph 与分阶段峰值归 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)；长上下文 CP 的 KV 交换与百万 token 并行归 [长序列激活、重计算与显存](unit:sys.train.longctx.memory) 与 [上下文并行实现](unit:sys.train.longctx.cp)；模型权重与数据游标的持久化检查点归 [集群检查点](unit:sys.train.cluster.checkpoint)。本单元不展开 FlashAttention 的内核实现、GQA/MLA 的结构推导、FP8/FP4 数值格式与流水线算法推导。
