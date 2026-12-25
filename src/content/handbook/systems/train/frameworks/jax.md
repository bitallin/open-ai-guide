---
uid: sys.train.frameworks.jax
kind: unit
title: "JAX/Pathways 与编译式训练"
description: "从 jit/grad/pmap/shard_map 的函数式变换到 GSPMD 的分片传播、XLA 静态编译与 Pathways 的异步数据流调度，推导 SPMD 的显存/通信账本、编译开销与调试边界。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

PyTorch 的训练循环通常以 eager 执行为主线：每一步由 Python 调度大量算子，框架按 launch 逐个执行，再通过 DDP/FSDP、手动 TP 包装或 `torch.compile` 获得并行与优化。JAX 走的是另一条路线：你把训练写成纯函数与函数式变换（`jit`、`grad`、`vmap`），由 XLA 把整个计算图静态编译成可执行程序；并行由“设备网格 + 分片注解”表达，编译器（GSPMD/SPMD partitioner）在图上传播分片并自动插入集合通信。到了多主机 TPU 集群，Pathways 再以异步数据流和集中式调度器组织资源与任务。这条路线在 TPU 生态与大规模 SPMD 训练中很有代表性，但它带来的问题也完全不同：**为什么改一个 batch size 就重新编译？GSPMD 到底自动了什么、还需要人写什么？shard_map 和 jit 分片注解该怎么选？Pathways 的容错边界在哪里？**

本单元不重复 [计算图与编译器](topic:sys.hw.compilers) 的通用 IR/pass 原理，而是从训练框架作者与使用者角度回答：JAX 的变换如何组成训练步、SPMD 分片如何变成通信与显存、静态编译的时间/形状约束如何影响迭代效率、以及这套范式在调试、可移植性与性能上的边界。学完本单元，你应能：

1. 说明 `jax.jit`、`jax.grad`、`jax.vmap` 的追踪/编译过程，解释静态形状、缓存键与重编译的触发条件。
2. 区分 `pmap`、`jit + in_shardings/NamedSharding`（GSPMD）与 `shard_map` 三种并行表达，并说明各自谁决定通信。
3. 解释 GSPMD 的分片传播与集合通信插入机制，推导一次列并行/行并行矩阵乘的通信量，理解它不是全局最优搜索器。
4. 计算 2D mesh（TP×DP）下 7B 模型的权重/优化器/激活显存、TP 通信与编译时间占比，判断瓶颈。
5. 说明 Pathways 的异步数据流 + 集中式调度器解决了什么、没有解决什么，以及 JAX 调试为何需要看 `jaxpr`/HLO。

## 先修与直觉

阅读本单元前，应先理解 [计算图与编译器](topic:sys.hw.compilers) 中 IR、图优化、融合、缓冲分配与 [XLA 与静态编译](unit:sys.hw.compilers.xla) 的编译流程；知道 [集合通信原语](unit:sys.train.communication.collectives) 中 AllReduce/AllGather/ReduceScatter 的数据量；了解 [张量并行](unit:sys.train.parallel.tp) 的列/行切分与 [激活检查点与重计算](unit:sys.train.memory.activation) 的显存/算力权衡。若对 SPMD 一词陌生，可把它理解为“所有设备执行同一份程序，但各自处理本地数据分片”。

直觉上，JAX 的训练像“先写一份单设备程序，再给每个张量加分布标签，让编译器在标签不一致的地方自动插入搬运”。例如你写 $Y=\mathrm{MLP}(X)$，并标注权重按 TP 切、输入按 DP 切；编译器看到“这个矩阵乘的输出应当是分片的”，就在需要汇总的地方插入 AllReduce，在需要完整输入的地方插入 AllGather。`shard_map` 则是另一种写法：你直接写“单张卡上这台机器怎么算”，并亲手调用 `lax.psum`/`all_gather`，把跨卡协作写成显式代码。`Pathways` 更靠后：它关心的是“这些设备由谁分配、任务如何调度、多个计算如何异步重叠”。

这个直觉有三个边界。第一，JAX/XLA 的编译是**静态**的：形状、dtype、sharding 与 Python 控制流在追踪时固定，运行期改变它们会触发重追踪或重编译。第二，GSPMD 是“按注解传播”，不是“凭空发现最优并行”：没有标注的权重/优化器状态可能被复制，导致显存节省远不如预期；它与 Alpa 这类搜索式自动并行不是一回事。第三，编译器自动插入的通信不一定最优：共享同一个 HLO 图里的多处分片冲突可能产生额外 AllGather/复制；需要看 HLO 或 profiler，而不是只看 Python 代码。

## 定义、符号与假设

**函数式训练与变换。** 设参数为 pytree $\theta$，批次为 $x$，损失为 $L(\theta,x)$。JAX 的基本变换为：

$$
\theta_{t+1}=\operatorname{opt}\bigl(\theta_t,\ \operatorname{grad}_\theta L(\theta_t,x_t)\bigr),
$$

其中 `jax.grad` 对函数做自动微分变换，`jax.jit` 对函数做追踪与编译，`jax.vmap` 把函数向量化；三者可组合为 `jit(value_and_grad(loss_fn))`。`jax.checkpoint`（别名 `jax.remat`）把前向中间量换成反向重算；`jax.lax.scan` 把循环编译成循环结构而不是展开的图，降低编译时间与图规模。

**设备网格与分片。** 设设备网格（mesh）有命名维，例如 $M=(\text{tp}=8,\ \text{dp}=16)$，共 128 个设备。张量的分片由 `PartitionSpec`/`NamedSharding` 描述：对网格轴 $a$，`Shard(k)` 表示沿张量第 $k$ 维切分，`Replicate()` 表示在该网格轴上复制。记权重 $W$ 的 BF16 字节数为 $P_W=2|W|$，激活 $Y$ 的字节数为 $P_Y=2BWh$。若某算子的输入/输出分片不一致，编译器需要插入：

- **AllGather**：把沿某网格轴分片的张量凑成复制；每卡发送 $\alpha(d)\cdot P$ 字节，$\alpha(d)=(d-1)/d$。
- **ReduceScatter**：把复制或部分和按某轴切开并归约；每卡发送 $\alpha(d)\cdot P$ 字节。
- **AllReduce**：部分和归约并保持复制；每卡发送 $2\alpha(d)\cdot P$ 字节。
- **All-to-All**：用于注意力/专家并行的重排；字节量取决于切分与路由。

以上只计带宽项，忽略延迟、算法选择与重叠；$d$ 是对应网格轴的大小。注意“每卡发送字节”是下界，真实时间还受链路带宽、拓扑、并发与 XLA 选择的算法影响。

**GSPMD 的定义与假设。** GSPMD（General and Scalable Parallelization for ML Computation Graphs）是 XLA 的 SPMD 分片 pass：[GSPMD](source:gspmd)（预印本，2021）提出在编译图上根据用户给出的张量分片注解传播分片、为中间值选择分片并插入跨设备通信。它的输入是一个已 lower 到 XLA HLO 的计算图和一组 sharding 注解；输出是带有集合通信和本地分片计算的 SPMD 程序。关键假设是：**分片主要由用户注解决定**；传播规则在算子层面做局部决策，不能保证全局最优；它不做跨算子的全局并行搜索（那是 Alpa 等系统的工作）。[Pathways](source:pathways)（同行评议，MLSys 2022）则是运行时/调度层的系统，假设资源由集中式调度器统一管理，计算以异步数据流提交。

**硬件与执行假设。** 手算部分假设每卡有效 BF16 算力 400 TFLOPS、网格内有效带宽 300 GB/s；这些是便于复算的假设值，不是 TPU/GPU 的峰值承诺。编译时间假设为示例常数（30 s），用于说明摊销，不代表任何型号的实测。真实系统需按具体芯片、互联（ICI/NVLink）、XLA 版本与模型形状替换。

## 机制推导：追踪、分片传播与编译

### jit 追踪与静态形状

调用 `jax.jit(f)` 时，JAX 在第一次遇到一组具体输入签名（shape、dtype、分片与 static 参数）时会：

1. **追踪**：用抽象值运行 Python 函数，记录 `jaxpr`（JAX 的中间表示）；Python 的 `if`、`for` 若依赖具体数值，会在追踪时求值，导致图只对当前值有效。
2. **Lowering 与 XLA 编译**：把 `jaxpr` lower 到 StableHLO/XLA HLO，XLA 做代数化简、融合、内存分配与代码生成；SPMD partitioner（GSPMD）按分片注解插入集合通信。
3. **缓存与复用**：编译产物按“函数 + 输入签名 + 分片 + static 参数 + 相关配置”缓存；同签名再次调用直接执行。形状、dtype、分片或 static 参数变化会触发新的追踪/编译。

因此 JAX 训练循环通常长这样：先把 `loss_fn`、`train_step` 写成纯函数，用 `jit` 包一次，循环中只传新数据；数据形状保持稳定（例如固定 $S$、按 bucket padding），避免每个 batch 都换 shape。若必须支持变长，可使用 padding/packing 到少数几个桶，或在 `lax.scan` 内处理；`static_argnums` 可标记 Python 常量，但任何变化都会成为新的缓存键。

`jax.grad` 与 `vmap` 也参与追踪：`grad` 把函数转成反向计算图，`vmap` 在追踪时把维度提升为批量维；它们都能被 `jit` 整体编译。`jax.lax.scan` 特别重要：如果模型有 80 个相同层，直接把 80 层展开会生成很长的 HLO，编译时间和代码体积都大；用 `scan`（或 Flax 的 `nn.scan`）可以只编译一层循环体，代价是层间异构性受限（不同层 dtype/结构需分开处理）。

### GSPMD：分片如何变成通信

考虑一个线性层 $Y=XW$，$X\in\mathbb{R}^{B\times h}$、$W\in\mathbb{R}^{h\times h}$，BF16。网格只有一维 TP，大小为 $t=8$；$X$ 在 TP 上复制，$W$ 有两种典型标注：

- **输出维切分**：$W$ 的形状为 $[h_{\text{out}},h_{\text{in}}]$，若标注 `P('tp', None)`（沿输出维切分），每张卡持有 $[h_{\text{out}}/t,h_{\text{in}}]$，用复制的 $X$ 计算后得到 $Y$ 沿输出维分片，前向不需要通信；如果后续算子需要完整 $Y$，则编译器插入 AllGather（每卡发送 $\alpha(t)P_Y$）。
- **输入维切分**：若标注 `P(None, 'tp')`（沿输入维切分），每张卡持有 $[h_{\text{out}},h_{\text{in}}/t]$，各自算出一部分和；要得到完整 $Y$，编译器插入 AllReduce（每卡发送 $2\alpha(t)P_Y$），或插入 ReduceScatter 得到分片的 $Y$（每卡发送 $\alpha(t)P_Y$）。

Megatron 式的“列并行接行并行”在 JAX 中就是：第一层权重沿输出维切（前向输出分片、无通信），第二层权重沿输入维切（部分和），编译器在两层之间/之后插入一次 AllReduce 或 ReduceScatter。对 MLP 块，前向一次、反向一次（若输出保持完整复制）；如果输出以序列/批量维分片的形式交给下一层，则可用 ReduceScatter 减少通信。关键是：**通信类型取决于“输出标注”而不只是“权重怎么切”**；GSPMD 会按照算子规则和下游需求传播/插入通信，必要时用 `jax.lax.with_sharding_constraint` 强制某处分片，避免编译器选择不理想的布局。

GSPMD 的传播不是无代价的：如果多个分支要求不同分片，编译器可能插入额外的 AllGather 或复制权重；对 LayerNorm/bias 等小张量，错误的分片可能导致大量小集合通信；对 embedding/LM head，词表维的切分方式会影响 logits 的布局与 cross-entropy 的通信。实际调优时，应打印 HLO 中的 `all-reduce`/`all-gather`/`reduce-scatter` 数量与形状，并用 `jax.debug.visualize_array_sharding` 等工具检查中间张量分片；不要只看 Python 中的 `PartitionSpec`。

**GSPMD 与 Alpa 的区别。** GSPMD 是“注解 + 传播 + 插入通信”的编译器 pass；[Alpa](source:alpa-2022)（同行评议，OSDI 2022）则把算子间（inter-operator，流水线/阶段）与算子内（intra-operator，张量切分）并行统一成搜索问题，自动寻找并行计划。Alpa 的自动搜索在研究与特定模型上很有价值，但生产系统仍常用 GSPMD + 人工配置或混合方式：搜索空间、编译时间与硬件约束使“全自动最优”并不总是可行。

### shard_map：把 SPMD 写显式

`jax.shard_map` 的语义是：给定 mesh、输入/输出 `PartitionSpec` 和一个“每设备本地函数”，在每个设备上用本地分片调用该函数；函数内部看到的是本地形状，跨设备通信必须显式调用 `jax.lax.psum`、`all_gather`、`reduce_scatter` 等集合原语（早期版本位于 `jax.experimental.shard_map`，以当前文档为准）。它适合以下场景：

- 需要精确控制 TP/SP/CP 的通信顺序与形状（例如 Ring Attention、自定义 all-to-all）；
- 想避免 GSPMD 插入不希望的通信，或把通信与计算按手写调度重叠；
- 需要逐设备推理本地显存/形状，做容量规划。

代价是：通信代码由你负责，写错会产生死锁、形状不匹配或多余通信；`shard_map` 内部的集合通信需要正确的 axis name；与自动分片的 `jit` 混用时，边界处的分片必须由 `in_specs`/`out_specs` 对齐。`shard_map` 并不天然比 GSPMD 快：它给了更多控制，也放弃了编译器跨边界优化/融合的一部分自由度；正确做法是先用 GSPMD 让编译器自动传播，遇到性能或正确性问题再用 `shard_map` 局部替换，并用 profiler 验证。

### pmap：早期接口的定位

`pmap` 把一个函数按 `in_axes` 映射到设备维上，每个设备执行函数的一份副本；常用于数据并行（参数复制、数据按 leading axis 切分），也可嵌套实现 TP/DP。它在 JAX 早期是 SPMD 的主要接口，但表达多维多轴分片较笨拙，参数复制/分片需要手工通过 `in_axes` 控制，且所有设备形状必须一致。当前 JAX 文档更推荐用 `jit` + `NamedSharding`（GSPMD）或 `shard_map` 表达并行；学习旧代码时仍需理解 `pmap` + `pmean` 的语义，因为很多教程与遗留代码仍在使用。

### Flax/Optax 与训练步

Flax/linen 把模型定义为 `nn.Module`，参数与状态是 pytree；`nn.scan` 可把重复层编译成循环，`nn.remat` 做激活重计算，`optax` 提供 AdamW 等优化器与梯度变换。它们本身不改变 XLA/GSPMD 的分片机制，但决定了参数 pytree 的形状与分片注解：例如，若只对权重标注 TP 分片，优化器状态（`optax` 的动量/方差）会跟随参数 pytree 继承相同分片，于是优化器状态只在 TP 上分片、在 DP 上复制；若希望优化器状态也按 DP 分片，必须为状态单独指定/约束分片。这是 JAX 训练中常见的“显存没降到位”的原因：**优化器状态不会自动按数据并行分片，除非你显式注解或在优化器状态上应用约束**。

### Pathways：异步数据流与集中式调度

Pathways 是面向大规模 ML 的运行时/调度系统。按论文 [Pathways](source:pathways)（同行评议，MLSys 2022）描述，它用集中式调度器统一管理资源，用异步数据流提交计算，让相互独立的任务可以重叠执行，并支持跨多主机/加速器组的 SPMD 与流水线并行。与“每个设备一个控制器、各自协调”的方式相比，集中式调度器可以更容易做全局资源分配、gang scheduling 与任务放置；异步数据流则减少同步等待、提高利用率。

边界也很明确：Pathways 的论文主要证明的是编程模型与调度架构的可行性；它不是“任意故障下透明容错”的通用系统。任务失败后的重执行、资源重映射、collective 重启与状态一致性取决于具体实现与任务是否有状态；单点调度器本身也可能成为可用性边界。工程上应把它视为“资源与执行调度层”的创新，而不是替代模型检查点、数据一致性与应用层容错的银弹。由于 Pathways 主要是 Google 内部/TPU 栈的工作，公开资料以论文与 JAX 文档为主，具体可用功能与版本需以实际环境为准。

## 配置、伪代码与复杂度

下面用两个小片段说明两种并行表达。第一段是 `jit` + `NamedSharding`（GSPMD 自动传播）的示意：

```text
输入: 设备数组 devices[128], 参数 pytree θ, 批次 x
输出: 每步 loss 与更新后的 θ

1  mesh = Mesh(devices.reshape(8, 16), axis_names=('tp', 'dp'))
2  w_sharding = NamedSharding(mesh, PartitionSpec('tp', None))
3  x_sharding = NamedSharding(mesh, PartitionSpec('dp', None))
4  θ = device_put(θ, w_sharding)          # 优化器状态需单独注解
5  def loss_fn(θ, x): 前向; 返回交叉熵
6  step = jit(value_and_grad(loss_fn),
              in_shardings=(θ_sharding, x_sharding))
7  for batch in loader:                   # 形状固定, 命中编译缓存
8      loss, grads = step(θ, batch)
9      grads = 按 DP 做归约/分片 (由编译器或显式约束完成)
10     θ, opt_state = optimizer.update(grads, opt_state, θ)
11     if 形状/分片变化: 触发重编译; 否则复用缓存
```

第二段是 `shard_map` 显式 SPMD 的示意（例如 MLP 行并行后的 AllReduce）：

```text
输入: mesh(tp=8), 本地 X[B, h], 权重分片 W[h/tp, h] (行并行)
1  def local_forward(X, W):
2      Y_partial = X @ W                 # 每卡只算部分和
3      Y = lax.psum(Y_partial, axis_name='tp')   # 显式 AllReduce
4      return Y
5  Y = shard_map(local_forward, mesh=mesh,
6                in_specs=(P(None, None), P('tp', None)),
7                out_specs=P(None, None))(X, W)
```

复杂度与开销：每层 TP 通信量按 $2\alpha(t)P_Y$（一次 AllReduce）或 $\alpha(t)P_Y$（AllGather/ReduceScatter）计算；每步计算量按 $6ND$ 估算；编译时间 $T_{\text{compile}}$ 会计入首次运行与每次签名变化，摊薄到 $T$ 个稳定步后的比例为

$$
f_{\text{compile}}=\frac{T_{\text{compile}}}{T\cdot T_{\text{step}}+T_{\text{compile}}}.
$$

若模型层数多且用 Python 展开，HLO 规模随层数线性增长，编译时间可能从秒级升到分钟级；`lax.scan`/`nn.scan`、减少 `jit` 边界、固定形状、持久化编译缓存与合理的 `XLA_FLAGS` 可以缓解。显存方面，权重/梯度/优化器状态的分片取决于注解；激活显存取决于微批、序列、是否 `remat`、是否将激活按 TP/CP 切分；`jit` 的缓冲分配与 `donate_argnums` 也会影响峰值。

## 手算示例：7B 模型的 2D mesh 账本

取 7B 稠密模型，$L=32$、$h=4096$、MLP 中间维 16384，BF16；设备网格 `tp=8, dp=16`，共 128 芯片；全局批 128 条序列、序列长 2048（即 262,144 token），单卡微批 1。每 dp 副本处理 $262{,}144/16=16{,}384$ token。

**1. 通信。** 每个 MLP 块的输出 $Y$ 形状为 $[16384,4096]$，BF16 字节数

$$
P_Y=16384\times4096\times2=134{,}217{,}728\text{ 字节}=128\text{ MiB}\approx134.2\text{ MB}.
$$

若采用“列并行 + 行并行”，行并行输出需要一次 AllReduce；每卡发送 $2\times(7/8)\times134.2=234.9\text{ MB}$。前向一次、反向一次，共 $469.8\text{ MB}$ 每块每步。32 层合计约

$$
469.8\text{ MB}\times 32\approx15.03\text{ GB}
$$

每卡每步。按 300 GB/s 有效带宽，约 0.050 s。

**2. 计算。** 每步 FLOPs 约 $6\times7\text{B}\times262{,}144\approx1.10\times10^{16}$。128 芯片 × 400 TFLOPS = $5.12\times10^{16}$ FLOP/s，计算下界约 0.215 s。因此 TP 通信若不能重叠，约占计算时间的 $0.050/0.215\approx23\%$；若能与 GEMM 重叠，暴露部分会小很多。这个比例与模型宽度、TP 度和有效带宽有关；若 $h$ 更大或 $t$ 更小，比例会变化。

**3. 显存与注解。** 若权重和梯度只在 TP 上分片（每芯片 $2\times7\text{B}/8=1.75\text{ GB}$ 权重、1.75 GB 梯度），优化器状态也只在 TP 上分片（$12\times7\text{B}/8=10.5\text{ GB}$），总状态约 $14\text{ GB}$/芯片；若为优化器状态额外加上 DP 分片（$12\times7\text{B}/(8\times16)=0.656\text{ GB}$），总状态约 $4.16\text{ GB}$/芯片。激活方面，若每个微批只保存每层输入，单层输入张量为 $16{,}384\times4096\times2=128\text{ MiB}$，32 层约 $4\text{ GiB}$（约 4.29 GB）；若不做重计算/切分，注意力与 MLP 中间量会显著增加峰值。这个对比说明：**在 JAX 里，显存节省不是“用了 TP 就自动发生”**，而是由权重、梯度、优化器状态、激活各自的注解与重算策略共同决定。

**4. 编译摊销。** 假设一次编译 30 s、每步 0.5 s。若形状稳定训练 20,000 步，编译占比为 $30/(20{,}000\times0.5+30)\approx0.30\%$；若每 200 步因 shape/分片变化重编译一次，单个 200 步窗口的占比为 $30/(200\times0.5+30)\approx23\%$。这说明在 JAX 中“避免无谓重编译”与“优化 GEMM”同等重要；固定序列长度/分桶、减少 Python 控制流分支、用 `lax.scan` 都能直接改善端到端时间。

## 变体、对比与权衡

**表 1：JAX 中三种并行表达**

| 写法 | 并行如何表达 | 通信由谁决定 | 调试与适用场景 |
| --- | --- | --- | --- |
| `pmap` | 按 `in_axes` 映射到设备；参数复制或沿轴切分 | 用户写 `pmean`/集合原语，`pmap` 语义较固定 | 旧代码与简单数据并行；多维多轴表达笨拙，新代码少用 |
| `jit` + `in_shardings`/`NamedSharding` | 设备网格 + `PartitionSpec`；张量注解 | GSPMD 传播分片并插入集合通信 | 默认推荐；代码简洁；需检查 HLO 防止多余通信/复制 |
| `shard_map` | 每设备本地函数 + 输入/输出分片规格 | 用户在本地函数内显式调用 `psum`/`all_gather` 等 | 自定义 TP/SP/CP、精确通信控制；代码量与正确性责任更大 |

**表 2：JAX 训练栈的分层与职责**

| 层 | 组件 | 负责什么 | 不负责什么 |
| --- | --- | --- | --- |
| 变换与前端 | `jit`、`grad`、`vmap`、`checkpoint`、`lax.scan` | 追踪、自动微分、向量化、重算、循环 | 设备放置与分布式通信策略 |
| 模型与优化器 | Flax/linen、`optax`、pytree | 模块结构、参数 pytree、优化器更新 | 不会自动为优化器状态选择最优分片（需注解/约束） |
| 编译与分片 | XLA、GSPMD、HLO 优化 | 图优化、融合、内存规划、分片传播、集合通信 | 全局并行搜索、用户意图推断 |
| 分布式运行时 | Pathways/多主机运行时 | 资源管理、任务调度、异步数据流、执行 | 通用容错、检查点语义、应用层一致性 |

从选型看，JAX 的优势是函数式组合清晰、XLA 全局优化与 TPU 原生支持、GSPMD 能用较少代码表达大规模 SPMD；代价是静态形状/编译时间、调试需要理解 HLO、与 PyTorch 生态（算子、检查点、推理引擎、第三方库）的互操作成本，以及一些高级并行仍需 `shard_map`/自定义内核。与 [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan) 中的 PyTorch 原生路线相比，JAX 更依赖编译器做分片传播与融合，PyTorch 路线更依赖 eager autograd + DTensor/`fully_shard` + `torch.compile`；两者都在向“可组合的 SPMD/4D + 编译优化”靠拢，但调试方式、生态与硬件适配不同。

## 常见误区、反例与失效条件

1. **误区：JAX 的“自动分片”不需要写注解，GSPMD 会自动找到最优方案。** 反例：只把 batch 标成 DP 分片、权重不标注，GSPMD 会把权重复制到所有卡，单卡显存不会下降；把优化器状态从权重 pytree 继承时，若不加额外约束，优化器状态可能只在 TP 上分片而在 DP 上复制，导致显存预算错误。GSPMD 是“按注解传播”，不是 Alpa 式全局搜索；需要显式标注权重/状态/激活，并检查 HLO 与 DTensor/sharding 可视化。

2. **误区：`jit` 只编译一次，之后任何输入都一样快。** 反例：把序列长度从 2048 改成 3072、把 global batch 改成不同值、改变 `static_argnums` 或分片，都会触发重追踪/重编译；若数据加载产生变长 batch 且未 padding，训练会反复编译，端到端时间被编译占据。应固定形状、按桶 padding、用 `lax.scan`、必要时启用持久化编译缓存，并监控编译次数/时间。

3. **误区：`shard_map` 比 GSPMD 更快，因为它“显式控制通信”。** 反例：手写 `psum`/`all_gather` 可能使用了不合适的集合顺序/形状，或重复搬运本可融合的数据；显式代码也会失去编译器跨边界优化的一部分机会。正确做法是先用 GSPMD 测出 HLO 与时间线，定位多余通信后再把热点段改写为 `shard_map`，并保持分片/axis 一致；不是“越显式越快”。

4. **误区：GSPMD 插入的通信一定是最优的，或者一定会自动融合。** 反例：同一张量被多个分支要求不同分片时，编译器可能插入额外 AllGather/复制；小张量（LayerNorm、bias）被切分会产生大量小集合通信；激活/loss 的分片选择可能影响 cross-entropy 的效率。应使用 `with_sharding_constraint` 约束关键边界、合并小参数、检查 HLO 中的 collective 数与形状；GSPMD 的启发式并不保证全局最优。

5. **误区：XLA 融合越多越快。** 融合能减少 HBM 读写与 launch，但也可能增加寄存器压力、降低 occupancy、拉长编译时间；对动态形状或含大量控制流的图，XLA 的优化可能不如 eager + 手写内核。反例：把整步强行 `jit` 后编译时间暴涨、显存峰值升高、或某些算子被回退到慢路径；应对比 profiling（内核时间、HBM 流量、编译时间）而不是只看“是否融合”。

6. **误区：Pathways 是通用容错系统，失败后自动恢复所有状态。** 反例：Pathways 的异步数据流与集中调度能重执行任务/重映射资源，但训练状态（参数、优化器、RNG、数据游标、collective 进度）需要检查点与一致性协议；调度器本身、网络故障与长尾任务的恢复边界取决于实现。把它当作“免费容错”会低估检查点与恢复工程；具体能力需查原文与所用环境。

7. **误区：JAX 训练结果与 PyTorch 可逐位复现，或不同网格大小结果相同。** 反例：不同的归约顺序（AllReduce/ReduceScatter 的树/环/拓扑）、不同分片、不同 XLA 版本与融合顺序都会改变浮点舍入；即使同一代码，不同芯片数/拓扑也可能得到不同数值。可复现性需要固定形状、分片、XLA 版本/标志、硬件拓扑与数据顺序；跨框架对比应在相同精度/配置下做统计评估，而不是逐位比较。

## 2024 年后的前沿与开放问题

JAX 本体的最新公开形态可由 [JAX documentation](source:jax-docs)（官方文档，2025）核对：`jit`、`grad`、`vmap`、`shard_map`、`NamedSharding`、`lax.scan`、`checkpoint` 等构成当前 SPMD 编程接口；文档也明确指出静态形状、编译缓存与分片注解的语义。分片传播的理论源头是 [GSPMD](source:gspmd)（预印本，2021），它把 XLA 的 SPMD partitioner 建立在“用户注解 + 传播 + 集合通信插入”之上；[Pathways](source:pathways)（同行评议，MLSys 2022）则从运行时角度研究集中式调度与异步数据流，目标是让多主机 TPU 资源更易组合与复用；[Alpa](source:alpa-2022)（同行评议，OSDI 2022）代表另一条路线——自动搜索算子间/算子内并行，把“手工配置 4D”变成搜索问题。

2024 年后的一个重要趋势是“两条路线互相借鉴”。PyTorch 原生栈通过 [TorchTitan](source:torchtitan-2024)（预印本，2024）把 FSDP2/DTensor、TP、PP、CP 组合成 4D 训练，并用 `torch.compile`/编译式能力逐步吸收“图级优化”；JAX/XLA 则在保持静态编译与 GSPMD 的同时，通过 `shard_map` 提供更显式的控制、通过 Pathways 类调度改善资源利用率。就本单元能核实的证据看，[JAX 文档](source:jax-docs)（2025）与 [GSPMD](source:gspmd)/[Alpa](source:alpa-2022) 仍是理解编译式 SPMD 的主要一手材料；涉及具体 GPU/TPU 型号、MFU、编译时间与扩展效率的数字，必须绑定硬件与版本，不能从论文摘要直接外推。

开放问题：① 能否把 GSPMD 的局部传播、Alpa 式全局搜索与编译时间/显存/通信成本统一成一个可用的自动并行器，并支持动态形状？② 在超大规模下，编译时间、重编译频率与持久化编译缓存如何不成为迭代瓶颈？③ `shard_map` 的显式控制与 GSPMD 的自动传播如何在同一程序中稳定组合（边界分片、梯度、重算、优化器状态）？④ Pathways 式集中调度与异步数据流如何与检查点、故障恢复、弹性扩缩容及多租户共存？⑤ JAX/Flax 与 PyTorch 生态的 checkpoint/推理/内核互通，以及跨 TPU/GPU 的可移植性；⑥ 如何在不牺牲数值可复现性的前提下利用 XLA 融合、低精度与硬件定制内核。

## 自测与面试追问

以下 5 题按概念、计算、分片、编译与诊断递进，用于自测，不是企业真题。

**1. 概念：`jax.jit` 为什么会在 shape 改变时重编译？`pmap`、`jit + in_shardings`、`shard_map` 的通信分别由谁决定？** 要点：`jit` 追踪时把 shape/dtype/sharding 作为静态签名；变化会生成新 jaxpr/HLO，需重新编译。`pmap` 由用户通过 `in_axes` 和显式集合原语（如 `pmean`）表达；`jit + in_shardings` 由 GSPMD 按注解传播并插入集合通信；`shard_map` 由用户在本地函数内显式调用 `psum`/`all_gather` 等，边界分片由 `in_specs`/`out_specs` 对齐。

**2. 计算：$t=8$、输出 $Y$ 形状 $[16384,4096]$、BF16，列并行后接行并行，一次 AllReduce 每卡发送多少字节？** 要点：$P_Y=16384\times4096\times2=134.2\text{ MB}$；AllReduce 每卡发送 $2(t-1)/t\times P_Y=2\times7/8\times134.2=234.9\text{ MB}$。若改用 ReduceScatter 得到分片输出，则为 $7/8\times134.2=117.4\text{ MB}$；若只是把分片输出 AllGather 成复制，同样为 117.4 MB。要和下一步的输入分片需求一起决定通信类型。

**3. 计算：7B 模型的权重、梯度、优化器状态在 `tp=8,dp=16` 下如何分片，显存差多少？** 要点：权重/梯度只在 tp 上分片：$(2+2)\times7\text{B}/8=3.5\text{ GB}$；优化器状态若只在 tp 上分片为 $12\times7\text{B}/8=10.5\text{ GB}$，合计 14 GB；若优化器状态同时按 dp 分片为 $12\times7\text{B}/128=0.656\text{ GB}$，合计约 4.16 GB。差异来自“优化器状态是否额外标注 DP 分片”；GSPMD 不会自动替你选择。

**4. 计算：编译 30 s、步时间 0.5 s，若每 200 步重编译一次，编译时间占比多少？若稳定 20,000 步呢？** 要点：一个 200 步窗口：步时间 100 s，编译 30 s，占比 $30/(100+30)\approx23.1\%$；稳定 20,000 步：步时间 10,000 s，编译 30 s，占比约 $30/(10{,}000+30)\approx0.30\%$。所以先消除无谓重编译，再谈算子优化。

**5. 诊断：在 TPU 上把 7B 模型从 `jit + shardings` 迁移到 `shard_map` 后，吞吐下降且偶发挂起，可能原因？** 要点：检查 `shard_map` 的 `in_specs`/`out_specs` 与 mesh axis 是否与权重/激活布局匹配；检查集合通信（`psum`/`all_gather`）的 axis name、参与设备是否一致、是否有分支导致部分设备不进入 collective；检查是否重复搬运/缺少重叠、是否把本可由 GSPMD 融合的边界切断；检查梯度/优化器状态是否仍按期望分片、是否有不必要的 `with_sharding_constraint`；检查 HLO/时间线与 XLA 编译日志。挂起常来自 collective 不匹配或设备组不一致；吞吐下降常来自额外的 AllGather/复制或显式通信未重叠。

## 参考资料与覆盖检查

- [JAX documentation](source:jax-docs)：官方文档（2025），`jit`、`grad`、`shard_map`、`NamedSharding`、`lax.scan`、`checkpoint` 等 API 与语义。
- [GSPMD](source:gspmd)：预印本（2021），在计算图上传播分片并插入集合通信的 SPMD 基础工作。
- [Pathways](source:pathways)：同行评议（MLSys 2022），异步数据流与集中式调度器。
- [Alpa](source:alpa-2022)：同行评议（OSDI 2022），算子间/算子内自动并行搜索。
- [TorchTitan](source:torchtitan-2024)：预印本（2024），PyTorch 原生 4D 并行，作为手工/半自动路线对照。
- [XLA 与静态编译](unit:sys.hw.compilers.xla)：站内单元，XLA 编译流程与 HLO 优化背景。

### 覆盖检查与边界

本单元覆盖了简报中的四个要点：`jax.jit` 追踪/编译与 `shard_map` 显式 SPMD；GSPMD 在计算图上自动传播分片、减少手工通信代码；Pathways 的异步数据流与集中式调度及其容错边界；静态形状/编译时间与 XLA/HLO 调试。与 [计算图与编译器](topic:sys.hw.compilers) 的边界是：后者讲 IR、pass、融合/代码生成的通用原理，本单元讲 JAX 如何用这些编译能力组织训练与分片；与 [并行策略](topic:sys.train.parallel) 的边界是：TP/PP/SP/CP/EP 的切分原理与通用通信公式在那边，本单元只把它们映射到 JAX 的注解/`shard_map` 与手算；与 [TorchTitan、FSDP2 与 4D 并行组合](unit:sys.train.frameworks.torchtitan) 的边界是：手工 4D（Megatron/TorchTitan）、DTensor 与 GSPMD/Alpa 的跨框架对比由后者展开，本单元聚焦 JAX 侧机制；与 [显存管理与重计算](topic:sys.train.memory) 的边界是：激活检查点/`remat` 的通用代价模型在那边，本单元只说明 JAX 的 `checkpoint`/`lax.scan` 接口与分片注解对显存的影响。
