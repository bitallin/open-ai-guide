---
uid: sys.train.frameworks.torchtitan
kind: unit
title: "TorchTitan、FSDP2 与 4D 并行组合"
description: "以 PyTorch 原生栈把 FSDP2/DTensor、TP、PP、CP 组合成 4D 预训练，推导 DeviceMesh 与 placement 映射、通信组、显存/通信账本，并对比 Megatron 手工 4D、DeepSpeed 与 JAX/GSPMD。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

在 PyTorch 原生栈里，FSDP2 解决了“模型状态按参数分片”，但真实的大模型预训练很少只靠一种并行：70B 模型在 512 张 GPU 上通常要同时用 TP 把层内矩阵切到节点内、PP 把层分到不同 stage、CP 处理长序列、FSDP2 把剩余参数/梯度/优化器状态按数据并行分片。TorchTitan 是 PyTorch 原生 4D 预训练方案的代表：它把 FSDP2、TP、PP、CP 与 Float8、选择性激活检查点、分布式检查点、`torch.compile` 组织成可配置的训练栈，试图回答“能否不离开 PyTorch 生态，就把 Megatron 式 4D 并行与生产预训练能力组合起来”。

但“能组合”不等于“组合后自动最优”。把 FSDP2、TP、PP、CP 叠在一起时，真正决定性能与正确性的往往是几个容易被忽略的细节：`DeviceMesh` 的维顺序与物理拓扑是否匹配？每个参数的 DTensor placement 是什么？FSDP 的 AllGather 走哪个子网格、TP 的 AllReduce 走哪个子网格、PP 的 P2P 走哪个组？梯度累积时 FSDP 的参数 AllGather 会不会按微批数放大？手工 4D（Megatron-Core）与编译式自动分片（GSPMD/Alpa）各在什么场景更合适？本单元回答这些问题，并给出一份 70B、512 卡的手算账本与跨框架对照。学完本单元，你应能：

1. 说明 FSDP2 的 per-parameter `fully_shard`/DTensor 如何替代 FSDP1 的 FlatParameter，以及它在 4D 组合中的角色。
2. 写出一组 TorchTitan 4D 并行配置（TP/PP/CP/FSDP2/HSDP），解释每个字段如何映射到 `DeviceMesh` 的维与通信组。
3. 推导 DTensor placement/通信组映射，计算 70B 模型在给定 4D mesh 下的每卡状态、激活、TP 通信与 FSDP2 参数 AllGather。
4. 比较手工 4D（Megatron-Core）、PyTorch 原生 4D（TorchTitan/FSDP2）、DeepSpeed 与 JAX/GSPMD 的调试、可移植性与性能取舍。
5. 解释 4D 组合下的扩展瓶颈、可复现性来源与选型原则，并识别常见误区。

## 先修与直觉

阅读本单元前，应先掌握 [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp) 中 FSDP1/FSDP2、分片策略与 DCP 的机制，[Megatron-LM / Megatron-Core](unit:sys.train.frameworks.megatron) 中 TP/PP/SP 的通信账本，[JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax) 中 GSPMD 的分片传播，以及 [并行策略](topic:sys.train.parallel) 的五个维度。若对 [集合通信与重叠](topic:sys.train.communication) 不熟，应先理解 AllReduce/AllGather/ReduceScatter 与 P2P 的字节量。

直觉上，4D 并行像把一张三维的“模型—数据—序列”工作台切成多个维度：TP 切**层内矩阵**，PP 切**层**，CP 切**序列**，FSDP2 切**数据并行副本中的参数状态**；`DeviceMesh` 是把这些维度贴到物理设备上的“坐标纸”，每个命名维对应一个通信组，DTensor 则给每个参数标上“在哪些维上怎么切”。TorchTitan 的工作是把这些标签、进程组、模型改写（TP 的列/行并行、PP 的 stage 切分、CP 的注意力）与训练循环组合起来，并把配置写成 TOML/CLI。

这个直觉有三个边界。第一，**mesh 的维顺序必须匹配物理拓扑**：把 TP=8 放在 8 卡节点内、PP/DP 跨节点，与反过来，通信成本可能差一个数量级；当节点只有 8 卡而 TP=8 占满节点时，FSDP 的 `dp_shard` 组只能跨节点，除非降低 TP 或引入 HSDP/重新排布。第二，**FSDP2 不是“给所有参数无脑加一个分片”**：它只切 `dp_shard` 维，若与 TP/PP/CP 的切分冲突或 mesh 传错，会出现错误的分片、额外通信或 OOM；第三，**手工 vs 编译式不是二选一**：TorchTitan 仍要工程师为模型写 TP plan 与并行配置，GSPMD/Alpa 也不是万能自动；生产系统常是“手工设计 + 编译器/运行时优化”的混合。

## 定义、符号与假设

设模型参数量 $N=70\text{B}$，层数 $L=80$，隐藏维 $h=8192$，BF16 参数/梯度字节数 $P=2N=140\text{ GB}$；混合精度 Adam 下每参数状态 16 字节（参数 2、梯度 2、FP32 主权重 4、一阶矩 4、二阶矩 4）。并行配置为：

$$
\text{TP}=t,\quad \text{PP}=p,\quad \text{CP}=c,\quad \text{FSDP2 shard}=d_s,\quad \text{HSDP replica}=d_r,
$$

总卡数 $W=t\,p\,c\,d_s\,d_r$。纯 FSDP2 时 $d_r=1$，$W=t\,p\,c\,d_s$；HSDP 时 $d_r>1$，每卡状态按 $d_s$ 分片、模型在 $d_r$ 个副本间复制。若模型还有专家并行（EP），总卡数还要乘/除 EP；本单元聚焦稠密模型的 4D（TP+PP+CP+FSDP2/HSDP），EP 的系统实现见 [混合专家（MoE）训练系统](topic:sys.train.moe)。

**DeviceMesh 与 placement**：`DeviceMesh` 是一个有名字的多维设备网格，例如维 `pp=8, dp_shard=4, cp=2, tp=8`；每个命名维定义一个通信组（固定其他维坐标，只在该维上变化）。DTensor 的 placement 是与 mesh 维一一对应的列表，每项为 `Shard(k)`（沿张量第 $k$ 维切分）或 `Replicate()`（复制）。记 FSDP2 的参数分片为 $P_{\text{rank}}=2N/(t p)$（不含 CP；CP 复制参数），FSDP2 每卡状态为 $16N/(t p d_s)$；若 HSDP 在 $d_s$ 内分片、$d_r$ 间复制，则每卡状态为 $16N/(t p d_s)$，与纯 FSDP2 的 $d_s$ 公式相同，但 $d_r$ 只影响总卡数/副本数，不进一步降低单卡状态。若某个版本把 CP 也并入 FSDP 的 shard mesh，状态公式的分母还要乘 $c$（参数会跨 CP 分片）；下文按“CP 复制参数”的常见配置计算，实际以所用版本的 mesh 配置为准。

**通信假设**：一阶带宽项，忽略延迟、拓扑、NCCL/CCL 算法切换与重叠。$\alpha(d)=(d-1)/d$；FSDP2 每次 AllGather 每卡发送 $\alpha(d_s)\cdot P_{\text{rank}}$；梯度 ReduceScatter 同样 $\alpha(d_s)$；TP 每层前向 2 次、反向 2 次 AllReduce（与 SP 组合时换成 AllGather/ReduceScatter，总字节同阶）；PP 每微批每 stage 边界传激活；CP 通信取决于 Ring/Ulysses/分块注意力实现，本单元只做量级说明。梯度累积 $k$ 步时，FSDP2 参数 AllGather 在每个微批都会发生，梯度归约可只在最后一步（`no_sync`/`set_requires_gradient_sync`）。

**TorchTitan 配置假设**：配置字段名与默认值随仓库版本变化；下文的 TOML/配置是结构示意，不是逐字可运行的配置。`dp_shard` 常可设为 `-1` 由剩余卡数自动推导；`dp_replicate` 用于 HSDP；`tensor_parallel_degree`、`pipeline_parallel_degree`、`context_parallel_degree` 与 FSDP2 共同决定总卡数。`local_batch_size`、`global_batch_size`、`seq_len`、`steps`、`activation_checkpoint` 模式、Float8 与 `compile` 开关共同决定步时间与显存。

**硬件前提**：手算假设每卡有效 BF16 算力 400 TFLOPS、NVLink 域内有效带宽 400 GB/s、跨节点 IB 有效带宽 50 GB/s；这些是便于复算的假设，不是 TPU/H100 峰值承诺。真实配置需替换为实测值，并注意稠密/稀疏、BF16/FP8、双向/单向带宽口径。

## 机制推导：mesh、placement 与通信组

### FSDP2 的 per-parameter 分片在 4D 中的位置

FSDP1 把模块内参数展平成一个 `FlatParameter` 再分片；FSDP2 对每个参数（或参数组）调用 `fully_shard`，参数保持原始形状并变为 DTensor，默认在 `dp_shard` 网格维上 `Shard(0)`。在 4D 组合里，FSDP2 通常是最外层/最后一步包装：先对模型做 TP 的列并行/行并行/序列并行（把权重和激活按 `tp` 维切分），再对每个 Transformer 块 `fully_shard`（把参数在 `dp_shard` 维再切），最后按 PP 把层分成 stage、按 CP 对序列做上下文并行。这样做的原因是：

- TP 决定“层内矩阵怎么切”，它的通信是每层高频的 AllReduce/AllGather；应留在 NVLink 域内。
- FSDP2 决定“数据并行的模型状态怎么分片”，它的通信是每微批/每步的 AllGather/ReduceScatter；如果 `dp_shard` 组跨节点，代价高。
- PP 决定“层怎么分到 stage”，它的通信是 stage 边界的 P2P；气泡与微批数、stage 数相关。
- CP 决定“序列怎么分”，它需要注意力内核在序列块间交换 KV；与因果掩码负载均衡、序列长度相关。

**placement 示例**：假设 mesh 维按 `(dp_replicate, dp_shard, cp, tp)` 排列（实际名字/顺序以 TorchTitan 版本为准）。一个行并行线性层权重 $W\in\mathbb{R}^{h_{\text{out}}\times h_{\text{in}}}$ 被 TP `RowwiseParallel` 按输入维切，即在 `tp` 维上的 placement 为 `Shard(1)`；FSDP2 在 `dp_shard` 维上按默认 `Shard(0)` 切；`dp_replicate` 与 `cp` 维为 `Replicate()`。整个参数的 DTensor spec 可写作

$$
\bigl(\text{Replicate on }dp_{\text{rep}},\ \text{Shard}(0)\text{ on }dp_{\text{shard}},\ \text{Replicate on }cp,\ \text{Shard}(1)\text{ on }tp\bigr).
$$

前向计算前，FSDP2 只沿 `dp_shard` 做 AllGather，把第 0 维补回完整；TP 的那一刀 (`Shard(1)`) 仍保留，因此每张卡在计算行并行线性层时仍只持有输入维的 $1/t$ 权重；行并行的输出需要沿 `tp` 做 AllReduce（或 ReduceScatter 得到序列分片输出）。如果改用列并行（`ColwiseParallel`），TP 会在输出维（第 0 维）上切；此时 FSDP2 默认也切第 0 维，两个网格维可能落在同一张量维上。不同版本对“同一张量维被多个网格维切分”的支持与 local shape 语义可能不同；**生产配置必须打印每个参数的 DTensor spec，确认 local shape 与预期一致**，不能只假设“叠上去就行”。

**通信组映射**：`DeviceMesh` 的每个命名维是一个通信组。`mesh["dp_shard"]` 是 FSDP2 的 AllGather/ReduceScatter 组；`mesh["tp"]` 是 TP 的 AllReduce/AllGather 组（若 TP 内含 SequenceParallel，则还有序列维的集合通信）；`mesh["pp"]` 是 P2P 的相邻 stage 组；`mesh["cp"]` 是 CP 注意力交换 KV 的组；`mesh["dp_replicate"]` 是 HSDP 中复制组间的 AllReduce 组。各组由“固定其他坐标、只变该维”的 rank 组成；如果传给 `fully_shard` 的是完整 mesh 而不是 `mesh["dp_shard"]`，FSDP 会把 TP/PP/CP 维也纳入分片，导致错误或灾难性通信。反过来，如果 mesh 维顺序与物理 rank 布局不匹配，`mesh["tp"]` 组可能跨节点、`mesh["dp_shard"]` 组可能在节点内，性能会与预期相反。

### TorchTitan 的 4D 组合与配置

TorchTitan 的 4D 训练配置通常包含以下字段（示意，字段名以仓库当前版本为准）：

```text
[model]
name = "llama3"
flavor = "70B"

[training]
seq_len = 16384
local_batch_size = 1
global_batch_size = 1024
steps = 10000
dtype = "bf16"

[parallelism]
tensor_parallel_degree = 8
pipeline_parallel_degree = 8
context_parallel_degree = 2
data_parallel_shard_degree = 4
data_parallel_replicate_degree = 1

[activation_checkpoint]
mode = "selective"        # full / selective / none (以版本为准)

[float8]
enable = false            # Float8 线性层路径，依赖硬件与低精度库

[compile]
enable = true             # 与 torch.compile 组合，按版本/模型验证

[checkpoint]
enable = true
interval = 500
```

总卡数由这些并行度相乘得到：$8\times8\times2\times4\times1=512$。`dp_shard=-1` 时通常由 `world_size / (tp*pp*cp*dp_replicate)` 推导。TorchTitan 通过模型注册表把 Llama 3 等模型适配到并行计划：TP 计划对注意力/MLP 做列/行并行与序列并行，PP 用 `torch.distributed.pipelining` 把层切成 `PipelineStage` 并选择 1F1B/interleaved 调度，CP 在 `cp` 网格维上切序列并对注意力做上下文并行，FSDP2 对每个块做 `fully_shard`。激活检查点可选全量或选择性（只重算注意力等昂贵部分，保留便宜的逐元素激活），Float8 路径把选定线性层转为 FP8 计算，`torch.compile` 可用于降低 Python/内核启动开销；这些能力的成熟度与交互（例如 `torch.compile` 与 FSDP2/CP、Float8 与 TP）依赖 PyTorch/TorchTitan 版本，启用前应逐项验证。

TorchTitan 的 checkpoint manager 基于 DCP 的分片 state dict 保存/加载，支持按间隔保存与从检查点恢复；由于 FSDP2 的参数/优化器状态是 DTensor，DCP 可以按分片并行读写，不必把完整模型收集到 rank 0。并行度改变时（例如从 256 卡恢复到 512 卡），DCP 的 reshard 能力可以处理部分张量布局变化，但模型结构、mesh 维语义、优化器状态、RNG 与数据游标仍需兼容；PP/TP/CP 的改变通常意味着模型切分计划变化，恢复前应做分片/reshape 验证，不能假设“改 world size 就能无缝续训”。异步检查点在不同版本中由 `async_save` 类接口或上层封装提供，使用前需核对。

### 手算：70B、512 卡的 4D 账本

取 $N=70\text{B}$、$L=80$、$h=8192$、BF16；配置 $t=8$、$p=8$、$c=2$、$d_s=4$、$d_r=1$，总卡数 512；全局批 1024 条序列、序列长 16384、单卡微批 $B=1$。每 DP 副本（`dp_shard` 组）处理 $1024/4=256$ 条序列，所以每卡每步微批数 $k=256$。假设 TP 方案同时启用序列并行（SP），且 PP 采用 1F1B。

**1. 每卡状态。** 参数先被 TP×PP 切分，再被 FSDP2 沿 `dp_shard` 切分；CP 复制参数：

$$
M_{\text{state}}
=\frac{16N}{t\,p\,d_s}
=\frac{16\times70\text{B}}{8\times8\times4}
=4.375\text{ GB}.
$$

作为对照：若 CP=1、DP 度改为 8（总卡数仍 512），每卡状态为 $16\times70\text{B}/(8\times8\times8)=2.1875\text{ GB}$；CP=2 用参数复制的代价换取了更长的序列切分能力。若只用 TP+PP 不加 FSDP2，每卡状态为 $16\times70\text{B}/(8\times8)=17.5\text{ GB}$，仍能放进 80 GB，但无法把数据并行副本做大；FSDP2 让同样的卡数可以容纳更大的全局 batch 或更长的序列。

**2. 激活。** 单层输入激活（含 SP）为

$$
P_{\text{act, layer}}
=\frac{S}{c}\cdot B\cdot \frac{h}{t}\cdot2
=8192\times1\times1024\times2
=16\text{ MiB}.
$$

每 stage 有 $L/p=10$ 层；1F1B 稳态约有 $p=8$ 个微批在飞，故每卡激活约 $10\times8\times16\text{ MiB}=1.25\text{ GiB}$。若不开 SP，单层输入为 $8192\times8192\times2=128\text{ MiB}$，总激活约 $10\text{ GiB}$。选择性重计算会进一步降低激活，代价是重算部分注意力计算；是否值得取决于序列长度、显存余量与重算开销。

**3. TP 通信。** 单次 AllReduce 的数据 $V_{\text{act}}=2\times8192\times8192=128\text{ MiB}$；每卡发送 $2\times7/8\times128=224\text{ MiB}$；每层 4 次共 $896\text{ MiB}$。每卡每步 TP 通信约

$$
896\text{ MiB}\times10\times256
=2{,}293{,}760\text{ MiB}
\approx2.41\text{ TB}.
$$

按 NVLink 400 GB/s 约需 6.0 s。

**4. FSDP2 通信。** 每卡参数份额（TP/PP 后）为 $2N/(t p)=140\text{ GB}/64=2.1875\text{ GB}$。每次参数 AllGather 每卡发送 $\alpha(4)\times2.1875=0.75\times2.1875=1.64\text{ GB}$；每个微批前向和反向各一次，共 2 次。若梯度只在最后一步 ReduceScatter（`no_sync`），每步每卡 FSDP2 通信约

$$
(2k+1)\times0.75\times2.1875\text{ GB}
=513\times1.6406\text{ GB}
\approx841.6\text{ GB}.
$$

若把单卡微批从 $B=1$ 提高到 $B=4$，微批数 $k$ 从 256 降到 64，FSDP2 每步通信降到约 $(2\times64+1)\times1.6406\approx211.6\text{ GB}$，但激活约变为 4 倍（1.25→5 GiB），GEMM 的 $M$ 维也变大、效率可能提高。这是 TorchTitan 配置中“微批大小/序列/显存/FSDP 参数 AllGather 次数”的直接权衡。

**5. 步时间与拓扑。** 每步 token 数 $1024\times16384=16.78\text{M}$；FLOPs 约 $6\times70\text{B}\times16.78\text{M}=7.05\times10^{18}$；512 卡 × 400 TFLOPS = $2.048\times10^{17}$ FLOP/s，计算下界约 34.4 s。若 FSDP2 的 `dp_shard` 组跨节点、有效带宽 50 GB/s，841.6 GB 需要约 16.8 s；若该组在 NVLink 域（400 GB/s），约 2.1 s。**在这个配置里，TP=8 已占满 8 卡节点，`dp_shard=4` 组只能跨节点**，所以 FSDP2 的 AllGather 很可能成为仅次于计算的主项；要降低它，可以：增大 $B$（减少微批数）、减少 `dp_shard`（用 HSDP/PP/TP 承担更多分片）、把 `dp_shard` 组放入节点内（需让 TP<8 或使用 8 卡以上节点/不同 mesh 布局）、或把 FSDP2 通信与 TP/PP 通信排到不同的时间窗口。注意：增大 $B$ 会增加激活，可能触发 OOM，需用选择性重计算/CP 平衡。

**6. 与 CP 的交互。** CP=2 使每卡注意力处理的本地序列为 8192；CP 通信（Ring/Ulysses/分块注意力）与因果掩码负载均衡、KV 交换量有关。CP 不减少参数状态，但能降低单卡注意力的序列维度；如果序列更长（如 32K/128K），需要提高 CP 或结合 SP/重计算，否则激活与注意力工作区会先 OOM。CP 的通信通常发生在 `cp` 组内，与 FSDP 的 `dp_shard` 组、TP 的 `tp` 组不同；三者若共享网卡/NVLink，需要 profiler 看是否争抢。

这个账本的结论不是“某个配置最优”，而是：**4D 组合的每卡状态、激活、TP 通信、FSDP 参数 AllGather 与微批数互相牵制；在给定拓扑上，mesh 维的物理位置与微批选择对性能的影响可能大于“选哪个框架”**。

## 变体、对比与权衡

**表 1：4D/5D mesh 维、placement 与通信组映射**

| mesh 维 | 作用 | placement 示例（权重/激活） | 主要通信 | 通信组 | TorchTitan 配置概念 |
| --- | --- | --- | --- | --- | --- |
| `pp` | 按层切 stage | 层归属不同 stage；激活跨 stage 传 | P2P 激活/梯度 | 相邻 stage | `pipeline_parallel_degree` |
| `dp_replicate` | HSDP 复制组（组间复制模型） | 参数 `Replicate()` | 组间分片梯度 AllReduce | 复制组 | `data_parallel_replicate_degree` |
| `dp_shard` | FSDP2 参数/梯度/优化器分片 | 参数 `Shard(0)` | AllGather / ReduceScatter | 分片组 | `data_parallel_shard_degree` |
| `tp` | 层内矩阵/头/隐藏维 | 列并行 `Shard(0)`、行并行 `Shard(1)`、SP 切序列 | AllReduce / AllGather / ReduceScatter | TP 组 | `tensor_parallel_degree` |
| `cp` | 序列/上下文维 | 激活序列分片；注意力 KV 交换 | Ring/all-to-all/分块注意力 | CP 组 | `context_parallel_degree` |
| `ep`（扩展） | MoE 专家 | 专家权重分片 | dispatch/combine all-to-all | EP 组 | expert 相关字段（按版本） |

**表 2：四条训练框架路线的工程对照**

| 维度 | Megatron-Core | DeepSpeed | TorchTitan + FSDP2/DTensor | JAX/GSPMD + Pathways |
| --- | --- | --- | --- | --- |
| 并行表达 | 显式 TP/PP/DP/CP/EP 配置 + 模型代码适配 | JSON 配置 + ZeRO stage/offload/pipeline/MoE 组件 | Python `DeviceMesh` + `fully_shard` + `parallelize_module` + `pipelining` + CP | `jit` 分片注解 + GSPMD 传播；`shard_map` 显式 SPMD；Pathways 调度 |
| 状态分片 | 分布式优化器（ZeRO-1/3 式可选） | ZeRO Stage 1/2/3，支持 CPU/NVMe offload | FSDP2 per-parameter DTensor 分片；HSDP 由 mesh 维表达 | 由权重/梯度/优化器状态注解决定；优化器状态需显式分片 |
| 流水线 | 1F1B/interleaved 1F1B，高性能内核 | 流水线引擎 + 调度 | `torch.distributed.pipelining` 的 stage/调度 | 编译器/运行时支持；Pathways 异步数据流 |
| 低精度/内核 | Transformer Engine 融合/FP8，NVLink 优化深 | 丰富内核/量化/MoE/Ulysses | PyTorch 原生 + Float8 路径 + `torch.compile`；内核生态依赖 PyTorch | XLA 融合/TPU 原生；低精度依赖 XLA/硬件 |
| 检查点 | 分布式检查点、框架内管理 | 分片保存/收集选项 | DCP + checkpoint manager，DTensor state dict | 需结合 Orbax/DCP 等生态与框架；静态编译影响恢复 |
| 调试/可移植性 | 性能高、模型耦合强；需读配置/NCCL/内核 | 配置化、组件多；跨框架迁移成本 | 原生 PyTorch、eager 调试友好；4D 仍需模型并行计划；版本敏感 | 函数式、静态编译；调试需 HLO；跨 TPU/GPU 可移植性看实现 |
| 典型适用 | 固定架构、追求极限 MFU、有内核团队 | 需要 offload/ZeRO 配置或多组件（MoE/Ulysses/Chat） | 希望留在 PyTorch 生态、组合 4D、用 DCP/compile | TPU/SPMD 原生、函数式研究、编译式并行 |

手工 4D（Megatron-Core）与编译式自动分片（GSPMD/Alpa）的取舍可以归纳为：**手工路线把并行计划写进配置与模型代码，调优自由度高、性能上限高，但耦合模型结构、迁移成本高、调试需要同时理解多个并行维**；编译式路线把分片写成注解、由编译器传播/插入通信，代码更简洁、可移植性更好，但静态形状/编译时间、HLO 调试与“注解不变则不会自动发现更好方案”是其代价。TorchTitan 处于两者之间：它用 PyTorch eager + DTensor + `fully_shard` 保留手写的并行计划与原生调试，又用 DTensor/编译能力减少部分通信与状态管理样板；TorchTitan 也需要为模型写 TP plan 与选择 mesh，不是“自动 4D”。Alpa 式全局搜索在研究中可以自动寻找计划，但生产系统要考虑编译时间、硬件约束与可维护性，通常仍采用人工配置 + 局部自动优化。

## 常见误区、反例与失效条件

1. **误区：FSDP2 + TP 只是把两个 wrapper 叠起来，没有额外代价。** 反例：`mesh` 传错（把完整 mesh 传给 `fully_shard`）会把 TP 维也当作 FSDP 分片维，导致错误的分片与额外通信；`dp_shard` 组跨节点时，FSDP 的每微批 AllGather 可能主导步时间；TP 与 FSDP 都切同一张量维时，local shape/placement 可能不符合预期。正确做法：明确 `mesh["dp_shard"]` 与 `mesh["tp"]` 子网格、打印 DTensor spec、用 profiler 分别看 FSDP AllGather 与 TP AllReduce 的时间。

2. **误区：TorchTitan 是“自动 4D”，打开配置就能得到最优 MFU。** 反例：TorchTitan 仍需要为模型选择 TP 计划（哪些层列并行/行并行/序列并行）、PP 切分与微批、CP 度、FSDP 分片与 HSDP 复制；mesh 维的物理排布与拓扑不匹配、微批过大/过小、激活重计算策略不合适，都会让 MFU 远低于预期。论文中的扩展数字绑定具体 GPU 型号、模型、序列、精度与版本，不能当作通用保证。

3. **误区：FSDP2 与 FSDP1 只是 API 改名，迁移可以零成本。** 反例：FSDP2 的参数是 DTensor，优化器状态、`state_dict` 键、检查点格式与 TP 组合方式都不同；`use_orig_params`、FlatParameter 相关的 checkpoint/优化器代码需要迁移；`reshard_after_forward` 的默认/逐模块策略也与 FSDP1 不同。迁移后必须验证数值、显存、吞吐与恢复路径。

4. **误区：mesh 维的名字只是逻辑标签，顺序无所谓。** 反例：若 `tp` 维在 rank 排布中跨节点、`dp_shard` 维在节点内，TP 的每层 AllReduce 会走 IB、FSDP 的每微批 AllGather 反而走 NVLink，性能与预期相反；把 PP 维放在最低位可能导致 PP P2P 走错链路。mesh/rank 布局必须与物理拓扑（节点内 NVLink 域、节点间 IB）对齐，并验证 `mesh[axis]` 的实际 rank 列表。

5. **误区：4D 组合下每个并行维的通信可以独立估算、互不影响。** 反例：TP 的 AllReduce、FSDP 的 AllGather、PP 的 P2P、CP 的 KV 交换可能共享同一张网卡或 NVLink，发生争抢；梯度累积时 FSDP 的 AllGather 次数增加；PP 的微批与 FSDP 的微批粒度不同会改变通信频率；`torch.compile`/低精度可能改变内核时间，从而改变通信暴露比例。必须用整体 profiler/时间线评估，而不是把单维带宽相加。

6. **误区：DCP 可以无缝跨越任意并行度与拓扑变化。** 反例：从 256 卡恢复到 512 卡、或者改变 TP/PP/CP 度，意味着模型切分计划与 DTensor placement 变化；DCP 能对分片 state 做一定 reshard，但需要模型结构一致、mesh 语义/分片布局可映射、优化器状态兼容，并显式处理 RNG、数据游标、学习率调度器。若只加载模型权重而忽略优化器/RNG/数据顺序，loss 曲线会不连续；若 TP/PP/CP 变化过大，可能需要离线转换/重新切分。

7. **误区：可复现性只取决于随机种子。** 反例：不同并行度/拓扑会改变归约顺序与浮点舍入；Float8 的缩放（amax history/延迟缩放）、选择性重计算的数值路径、`torch.compile` 的融合/代码生成、数据加载顺序、NCCL 算法选择都会影响结果。可复现性需要固定：代码版本（PyTorch/TorchTitan/内核库）、配置（mesh、TP/PP/CP/DP、batch/seq、精度、重计算、compiled 开关）、数据顺序与游标、随机状态、硬件拓扑与 NCCL 设置；跨框架对比应在相同有效 batch、精度与模型权重下做，而不是只看最终 loss 或单次 tokens/s。

## 2024 年后的前沿与开放问题

TorchTitan 的代表性文献是 [TorchTitan](source:torchtitan-2024)（预印本，2024）：它提出在 PyTorch 原生栈上把 FSDP2、TP、PP、CP 组合成 4D 预训练，并把 Float8、选择性激活检查点、分布式检查点与 `torch.compile` 纳入同一训练方案；[pytorch/torchtitan](source:torchtitan-repo)（开源项目，2025）提供模型/配置与当前实现（项目仍在演进，功能与默认值随版本变化）。FSDP2 的官方教程 [Getting Started with FSDP2](source:fsdp2-tutorial)（官方教程，2025）给出 per-parameter `fully_shard`/DTensor 的用法；[PyTorch FSDP](source:fsdp)（同行评议，VLDB 2023）则是 FSDP1 的工程经验来源。FSDP2 与 DCP 的检查点组合由 [PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)（官方文档，2025）支撑。

2026 年的前沿工作开始针对 FSDP2/4D 的通信与 TP 规模做更细的优化：[The Endgame of FSDP Communication](source:fsdp-comm-2026)（预印本，2026）研究布局感知集合通信、Copy Engine/RDMA/NVSwitch 卸载以降低 FSDP AllGather/ReduceScatter 暴露；[Generalized Tensor Parallelism](source:generalized-tp-2026)（预印本，2026）探索万亿参数规模下更大 TP 组织与 10+ EFLOP/s 的系统结果，这类工作尚需独立复现，不能直接外推。JAX/GSPMD 路线继续以 [GSPMD](source:gspmd)（预印本，2021）与 [Alpa](source:alpa-2022)（同行评议，OSDI 2022）为自动分片/自动并行的参照；Megatron-Core 则以 [NVIDIA Megatron-LM](source:megatron-lm-repo)（开源项目，2025）持续演进；工业大规模训练的公开证据可参考 [Llama 3](source:llama3-2024)（技术报告，2024）与 [DeepSeek-V3](source:deepseek-v3-2024)（技术报告，2024），但它们的具体配置与 MFU 绑定各自硬件与实现，不应直接当作 TorchTitan 的性能证明。

开放问题：① 在给定模型/拓扑/预算下，如何自动选择 mesh 维顺序、TP/PP/CP/FSDP2/HSDP 度、微批与重计算策略，使吞吐/显存/可维护性联合最优？② DTensor placement 与 FSDP2 通信能否与 TP/PP/CP 的集合通信全局调度，避免相互争抢？③ 分片检查点的跨并行度恢复、异步保存、增量/去重与版本管理如何做到既快又一致？④ Float8/FP4 与 4D/EP 的组合、以及 `torch.compile` 与 FSDP2/PP/CP 的交互；⑤ 手工 4D、TorchTitan 4D、DeepSpeed 与 JAX/GSPMD 之间如何在相同硬件/配置下做公平比较（同精度、batch、序列、模型权重与数据顺序）；⑥ 跨框架的 checkpoint/模型表示互操作与可移植性。

## 自测与面试追问

以下 5 题按概念、配置、计算、诊断与设计递进，用于自测，不是企业真题。

**1. 概念：FSDP2 与 FSDP1 的核心区别是什么？在 4D 组合中 FSDP2 切的是哪一维？** 要点：FSDP1 以模块包装器和 `FlatParameter` 为单元；FSDP2 对每个参数/参数组调用 `fully_shard`，参数变为 DTensor，默认在 `dp_shard` 网格维上 `Shard(0)`；参数保持原形状/名字，优化器状态与 DCP state dict 也是 DTensor。在 4D 中，FSDP2 切的是数据并行的参数/梯度/优化器状态，不切层内矩阵（TP）、不切层（PP）、不切序列（CP）。

**2. 配置：写出 TorchTitan 的 4D 配置字段并解释总卡数如何计算；若把 `data_parallel_shard_degree` 从 4 改为 8、`context_parallel_degree` 从 2 改为 1，总卡数如何变化？** 要点：TP=8、PP=8、CP=2、dp_shard=4、dp_replicate=1 → 512。改为 dp_shard=8、CP=1 仍为 512；每卡参数状态从 $16N/(t p d_s)=4.375\text{ GB}$ 变为 $2.1875\text{ GB}$，但 CP 从 2 降到 1 意味着最长可高效训练的序列长度下降/单卡序列激活增大；需要重新评估激活与显存。

**3. 计算：70B、512 卡、TP=8、PP=8、CP=2、dp_shard=4、B=1、全局批 1024，FSDP2 参数 AllGather 每步每卡多少？若把 B 提到 4 呢？** 要点：每卡参数份额 $2N/(tp)=2.1875\text{ GB}$；每微批两次 AllGather，每卡每次发送 $0.75\times2.1875=1.64\text{ GB}$；$k=1024/(4\times1)=256$ 微批；若梯度只在最后一步 ReduceScatter，约 $(2k+1)\times1.64=841.6\text{ GB}$。B=4 时 $k=64$，约 $(129)\times1.64=211.6\text{ GB}$；激活约 4 倍（需检查显存/重计算）。

**4. 诊断：TorchTitan 4D 训练中 step time 远高于估算，GPU 利用率低，可能原因与排查顺序？** 要点：先确认 mesh 维与物理拓扑是否匹配（`mesh["tp"]` 是否在节点内、`mesh["dp_shard"]` 是否跨节点）、`fully_shard` 是否传了正确子网格；用 profiler 分时间线看 TP AllReduce、FSDP AllGather、PP P2P、CP 交换、数据加载、激活重算与编译；检查微批/梯度累积是否让 FSDP AllGather 次数过多；检查 PP 气泡与 1F1B/interleaved 配置；检查 `torch.compile` 是否引入重编译/图切分；检查是否启用 SP/选择性重计算；检查 Float8/精度转换与内核回退；最后对比同配置的 Megatron/FSDP 基线。不要先盲目调 TP/PP，先定位是哪条通信/计算路径暴露。

**5. 设计：要在 256 张 80 GB 卡上训练 70B 模型、序列 32768，如何选 4D 配置？** 要点：先算状态：若 TP=8、PP=4、CP=4、dp_shard=2 → 256 卡；每卡状态 $16\times70\text{B}/(8\times4\times2)=17.5\text{ GB}$；若 CP=2、dp_shard=4 → $8.75\text{ GB}$；CP 越大，单卡序列越短（32768/CP）、激活/注意力工作区越小，但 CP 通信与负载均衡挑战越大。TP=8 占满节点会导致 `dp_shard` 跨节点；若想 FSDP 通信留节点内，可 TP=4、dp_shard=2（每节点 8 卡内的 8 ranks）并把 PP/CP 放跨节点；但每卡状态会升高到 $16\times70\text{B}/(4\times4\times2)=35\text{ GB}$（PP=4），需核对激活（32768/CP）与重计算。替代方案：用 HSDP（`dp_replicate`）在节点内分片、节点间复制，或减少 PP、增加 CP，或用 TP=4 与更大的 dp_shard。需要逐项核算显存、TP 通信、FSDP AllGather、PP 气泡与 CP 通信，并用小规模实验验证 mesh 布局；没有通用最优，报告必须给出完整配置与实测时间线。

## 参考资料与覆盖检查

- [TorchTitan](source:torchtitan-2024)：预印本（2024），PyTorch 原生 4D 并行、FSDP2/TP/PP/CP、Float8、选择性重计算、DCP/compile 的总体方案。
- [pytorch/torchtitan](source:torchtitan-repo)：开源项目（2025），模型/配置与当前实现，字段和行为以仓库版本为准。
- [Getting Started with FSDP2](source:fsdp2-tutorial)：官方教程（2025），`fully_shard` 与 DTensor per-parameter 分片。
- [PyTorch FSDP](source:fsdp)：同行评议（VLDB 2023），FSDP1 的设计与大规模经验。
- [PyTorch Distributed Checkpoint](source:pytorch-dcp-docs)：官方文档（2025），分片 state dict 读写与 reshard。
- [The Endgame of FSDP Communication](source:fsdp-comm-2026)：预印本（2026），FSDP 通信的布局感知集合通信与硬件卸载。
- [GSPMD](source:gspmd)（预印本，2021）与 [Alpa](source:alpa-2022)（同行评议，OSDI 2022）：编译式自动分片的参照。
- [NVIDIA Megatron-LM](source:megatron-lm-repo)：开源项目（2025），手工 4D 的高性能对照。
- [Llama 3](source:llama3-2024)（技术报告，2024）与 [DeepSeek-V3](source:deepseek-v3-2024)（技术报告，2024）：工业规模训练配置的证据，但不直接等同于 TorchTitan 性能。

### 覆盖检查与边界

本单元覆盖了简报中的五个要点：FSDP2 以 per-parameter `fully_shard`/DTensor 替代 FSDP1 的 flat 参数；TorchTitan 的 4D 并行组合与 TOML/CLI 配置方式；DTensor placement 与通信组映射及与 TP/PP/CP 的组合；手工 4D（Megatron-Core）与编译式自动分片（GSPMD/Alpa）的调试与可移植性取舍；TorchTitan/FSDP2 与 Megatron-Core、DeepSpeed 的接口与生态差异。与 [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp) 的边界是：FSDP1/2 的分片策略、混合精度、DCP 与 HSDP 机制由后者展开，本单元把 FSDP2 当作 4D 的组成维，重点讲 mesh/placement/通信组与组合配置；与 [Megatron-LM / Megatron-Core](unit:sys.train.frameworks.megatron) 的边界是：TP/PP/SP 的原理、分布式优化器与 Megatron 配置细节在那边，本单元只在跨框架对照中引用；与 [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed) 的边界是：ZeRO stage/offload/ZeRO++/MoE/Ulysses 由后者负责，本单元不重复；与 [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax) 的边界是：GSPMD 传播、`shard_map`、静态编译与 Pathways 机制由后者展开，本单元只做路线对比；与 [并行策略](topic:sys.train.parallel)、[显存管理与重计算](topic:sys.train.memory)、[集合通信与重叠](topic:sys.train.communication) 的边界是：五个并行维的通用数学、激活/重计算模型与集合通信原语在相应主题，本单元只把它们映射到 TorchTitan/FSDP2 的配置与实现；与 [集群调度、容错与检查点](topic:sys.train.cluster) 的边界是：异步检查点、故障恢复与弹性由后者展开，本单元只讲 DCP 在 4D 训练中的分片保存/恢复约束；与 [混合专家（MoE）训练系统](topic:sys.train.moe) 的边界是：EP 的通信、负载均衡与专家放置由后者展开。
