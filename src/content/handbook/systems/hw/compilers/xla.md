---
uid: sys.hw.compilers.xla
kind: unit
title: "XLA 与静态编译"
description: "理解 XLA 如何把 JAX/TensorFlow 的整图降到 HLO，完成融合、布局与 GSPMD 分片传播，并权衡 JIT 特化、编译缓存与确定性静态调度。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

如果一个函数的所有张量形状在编译期已知，编译器就可以看到整张计算图：哪些算子可以融合，哪个维度应该切到哪台设备，中间缓冲区何时可以复用，归约按什么顺序执行。XLA（Accelerated Linear Algebra）走的就是这条路：它面向 JAX、TensorFlow 等前端，把用户的张量程序追踪成 HLO（High Level Optimized representation），在整图上做代数化简、融合、layout 选择、内存分析与 SPMD 分片，再降到 TPU、GPU 或 CPU 的可执行代码。

整图视图带来的最大好处是**确定性与全局优化**：给定可执行文件与设备拓扑，算子顺序、内存分配与通信插入在编译期就固定下来，运行时只需按计划执行；对于 TPU 这类依赖编译器生成静态调度的加速器，这几乎是唯一可行的路径。代价同样明显：编译时间随图规模增长；形状特化会在新形状上触发重新编译；动态控制流、数据依赖形状与 Python 侧回调会削弱整图假设；而 eager 模式随改随跑的灵活性也随之失去。

学完本单元，你应能：

1. 描述 JAX/TensorFlow 程序经 `jaxpr` 降到 HLO 的流程，以及 HLO 上代数化简、CSE/DCE、融合、layout 与内存分析的作用。
2. 解释 GSPMD 如何根据少量分片注解传播到整图、插入集合通信，并把数据并行、张量并行与序列并行统一到 device mesh 上。
3. 推导环形 AllReduce 的每设备通信量，并手算一个分片 GEMM 的通信与计算时间。
4. 说明 JIT 形状特化与持久化编译缓存的关系，计算特化收益与重编译代价的盈亏平衡。
5. 解释面向 TPU 的确定性静态调度的适用条件，并说明 Pallas、PJRT 与持久化缓存在 OpenXLA 生态中的分工。

## 先修与直觉

本单元以 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir) 的一般 IR、图断裂与动态形状机制为直接先修；需要 [PyTorch 与自动微分](topic:fnd.dl.pytorch) 的张量/自动微分直觉，但代码层面主要使用 JAX 的函数式变换，可与 [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax) 对照。并行如何映射到设备属于 [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu) 与 [张量并行](unit:sys.train.parallel.tp)、[流水线并行](unit:sys.train.parallel.pp) 的话题；内核 DSL 可参考 [Triton 块级编程](unit:sys.hw.kernels.triton)。

直觉上，XLA 像先在图纸上把整条生产线排好：原料从哪进来、在哪台机器加工、半成品放哪个货架、成品如何拼装，全部在开工前决定。HLO 是工序表，每条指令是“算子 + 输入 + 输出形状 + 物理布局”；layout 决定张量在内存中的排列，布局不兼容时要插入转置。GSPMD 像把大订单按设备网格切开：只在少数输入输出上标注“沿哪个维度切给哪条轴”，编译器沿工序表把切分推导到每个中间张量，并在需要汇总处插入 AllReduce、AllGather 或 AllToAll。

这个直觉有两个边界。第一，**确定性是“给定可执行文件与拓扑”的确定性**：同一份 HLO 在不同 XLA 版本、设备数量、layout 或归约顺序下，浮点结果未必逐位一致。第二，**静态编译不等于不能表达循环**：HLO 有 `while` 等控制流，也能处理有界动态维度，但要让特化与融合发挥最大作用，通常仍要求维度编译期可见，或用填充、分桶与重编译把动态性挡在编译边界之外。

## 严格定义、符号与假设

**定义（HLO 与计算）**：一个 HLO 模块由若干 computation 组成，每个 computation 是一个指令列表，指令可写成

$$
I_i=(\text{op}_i,\ \text{inputs}_i,\ \text{shape}_i,\ \text{layout}_i),
$$

其中 `shape` 是各维大小与元素类型，`layout` 指定维度的物理排列（如 minor-to-major 顺序或分块布局）。HLO 之上有可移植的 StableHLO 算子集作为框架与后端之间的交换表示；前端通常先把 `jaxpr` 降到 HLO/StableHLO，再由 XLA 后端优化。

**定义（device mesh 与分片）**：设设备网格为 $M=(n_1,\dots,n_k)$，第 $j$ 条轴的大小为 $n_j$。一个张量维度 $d_i$ 的分片映射 $\pi(i)$ 取值为“复制”$R$ 或某条网格轴；若 $\pi(i)=a$ 且该轴大小为 $n_a$，则该维度每片的大小为 $\lceil d_i/n_a\rceil$，不能整除时用填充或特殊处理。把多个维度映射到不同网格轴，就得到混合并行：

- **数据并行（DP）**：批维度映射到数据轴，每台设备持有完整模型副本，梯度通过 AllReduce 同步。
- **张量并行（TP）**：权重或激活的隐藏维度映射到张量轴，每层线性投影后可能需要 AllReduce 或 AllGather 汇总。
- **序列并行（SP）**：序列维度映射到序列轴，配合沿序列切分的归一化/注意力计算，常与 TP 组合。
- **流水线并行（PP）**：把不同层放到不同 stage，张量在 stage 间传递，用 micro-batch 填充流水线；GSPMD 负责每个 stage 内部的 SPMD 分片。

GSPMD（General and Scalable Parallelization for ML Computation Graphs）的核心主张是：用统一的张量分片注解表达上述混合并行，而不是为每种并行手写不同程序。

**假设（静态特化成立的前提）**：输入形状、dtype 与设备拓扑在编译期已知或由有限个静态桶覆盖；计算以纯张量算子为主；设备同构且 SPMD 程序在每个分片上逻辑一致；数值上允许编译器按既定归约顺序执行。若形状在运行时变化、拓扑改变或引入宿主回调，就进入重编译、通用内核或回退路径。持久化编译缓存也不能保证命中，因为缓存键包含 HLO、软件版本、编译选项与设备拓扑。

## HLO 优化与 GSPMD 分片机制流程

### 从追踪到 HLO

JAX 的 `jit` 用抽象值追踪函数：数组参数变成带形状与 dtype 的 tracer，Python 控制流按追踪时的值执行，函数体被记录为 `jaxpr`（函数式原语图）。若参数形状变化，追踪与降级结果也随之变化；`static_argnums`/`static_argnames` 可把 Python 参数标成静态值参与编译期特化。`jax.jit(f).lower(x)` 生成可检查的降低结果，`.compile()` 生成可执行对象，可作为 Ahead-of-Time 编译与缓存入口；普通 `jax.jit` 在首次调用时完成同样过程。

`jaxpr` 被降到 HLO：每个原语变成一条 HLO 指令，形状与 dtype 固化在指令中，复合算子被拆成基础算子。此后 XLA 只面对一张带类型的 HLO 数据流图，不再关心 Python 的函数结构。

### HLO 上的优化与分析

- **代数化简**：折叠常量、去掉恒等操作、应用代数恒等式；它依赖语义注解，尤其是浮点重排是否允许。
- **CSE 与 DCE**：去除重复指令与无人使用的指令，减小后续 pass 的图规模。
- **layout 选择与转换**：为每条指令选择物理布局，减少访存合并与 Tensor Core 输入所需的分块冲突；若生产者与消费者要求的布局不同，插入 `copy`/`transpose`。布局选择与融合相互影响：为避免转置而选的布局可能改变融合机会，融合也会冻结布局选择。
- **融合**：把逐元素生产者融进消费者，或融合归约、转置的输入/输出；XLA 在合法且收益为正时做生产者—消费者融合、多输出融合。融合省掉中间张量的 HBM 流量（机制见 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)），但过度融合可能增加寄存器压力与重复计算。
- **内存分析**：编译期计算每条指令的缓冲区大小、直播区间与复用机会，决定中间结果复用与工作区；静态内存计划是确定性执行与低运行时分配开销的来源。
- **SPMD 分片传播**：GSPMD 插入集合通信并对每个分片生成 HLO，详见下一节。

### GSPMD：注解驱动的自动并行

GSPMD 的输入是单设备视角的 HLO/计算图、设备网格与少量用户注解（如“输入沿 `batch` 轴分到 `data` 轴”“权重沿 `hidden` 轴分到 `tensor` 轴”）。它执行迭代式的**分片传播**：对每条指令，根据操作数分片与算子规则推导输出的候选分片；遇到不兼容时插入集合通信；直到整图分片稳定。用户可用 `with_sharding_constraint` 约束关键中间结果，JAX 的自动分片模式允许在无注解或少量约束下由编译器选择分片（JAX 还提供显式分片与每设备手写通信的风格，如 `jax.lax.psum`）。

传播规则可用几个例子说明。逐元素运算的输出通常继承输入分片；若一个输入按轴 $a$ 切分、另一个复制，可选择让结果保持切分或复制，代价模型会考虑后续是否需要重新分片。对矩阵乘 $C=AB$：

- 若 $A$ 沿 $M$ 维切分、$B$ 复制，则 $C$ 沿 $M$ 维切分，无需通信，每设备计算 $(M/p)\times N$ 的输出块。
- 若 $A$、$B$ 都沿 $K$ 维切分到同一网格轴，则每设备计算部分和 $C_p=A_pB_p$，必须对 $C$ 做 AllReduce 求和：$C=\sum_{p=1}^{P}A_pB_p$。
- 若 $A$ 沿 $K$ 切分、$B$ 沿 $N$ 切分到不同轴，或切分轴不一致，就需要 AllGather、AllToAll 或重新分片来对齐维度。

环形 AllReduce 的通信量是推导并行代价的基础。设张量总大小为 $S$ 字节、设备数 $G$、每设备可用的单向有效带宽为 $\beta$。Reduce-Scatter 与 All-Gather 两个阶段各让每设备收发 $(G-1)S/G$ 字节，因此每设备总通信量为

$$
V_{\text{AR}}=2\,\frac{G-1}{G}\,S,\qquad
t_{\text{AR}}\approx\frac{V_{\text{AR}}}{\beta}=\frac{2(G-1)S}{G\beta},
$$

其中忽略了启动延迟与拥塞。$G$ 越大，$(G-1)/G$ 越接近 1，单设备通信量接近 $2S$；这意味着当张量很大、链路带宽远低于算力时，AllReduce 很容易成为主瓶颈，必须用更大的计算量或更少的通信来摊薄。

流水线并行把层分到 $P$ 个 stage、批次切成 $M$ 个 micro-batch；理想化下气泡占比 $f_{\text{bubble}}=(P-1)/(M+P-1)$，例如 $P=4$、$M=16$ 时为 $3/19\approx15.8\%$。GSPMD 负责每个 stage 内部的分片，stage 间调度与 micro-batch 管理由上层训练框架完成。

### PJRT、Pallas 与编译缓存

- **PJRT** 是 XLA 生态的运行时插件接口：编译产物由后端加载，运行时负责设备缓冲区、异步执行与输入输出传输；CPU、GPU、TPU 等后端通过插件接入，JAX、TensorFlow、PyTorch/XLA 等框架共享这一层。
- **Pallas** 是 JAX 面向 GPU 与 TPU 的内核语言，适合 XLA 自动融合难以生成的定制核：提供 `Ref`、`BlockSpec`、网格与软件流水，直接控制内存搬运与低层硬件特性；官方文档说明它仍在活跃开发，GPU 与 TPU 的 API 有各自细节。Pallas 在 JAX 程序中嵌入手写内核，周围图、自动微分与分片仍交给 XLA。
- **持久化编译缓存**：JAX 可设置 `jax_compilation_cache_dir`，把编译结果写到磁盘或对象存储。官方文档给出的缓存键包含未优化 HLO 的哈希、jaxlib 版本与后端平台、XLA 编译选项、设备数量与拓扑（GPU 当前含 GPU 名称）、压缩算法及默认返回空的 `custom_hook`；多节点首次运行由 rank 0 写入。换 GPU 数量、驱动/库版本或编译选项都会使缓存失效。
- **Ahead-of-Time 编译**：`jax.jit(...).lower(...).compile()` 可把编译提前到部署阶段；JAX 文档还提供可序列化 executable 等路径，把编译时间移出在线请求。

## 算法、复杂度与流程

下面的伪代码描述一个简化的 GSPMD 分片传播与通信插入流程。真实实现还要处理 partial 分片、复制偏好、多输出算子与代价模型，但结构相似。

```text
输入: HLO 图 G, device mesh M, 初始注解 A (张量 -> 分片), 代价模型 cost
输出: 每张量分片 S, 插入的集合通信 C
1  S <- A; 未知分片初始化为 replicated
2  repeat:
3      changed <- false
4      for 指令 v in G 的拓扑顺序:
5          根据算子分片规则与前驱 S 推导候选分片 cand(v)
6          if cand(v) 与当前 S[v] 不同:
7              S[v] <- argmin_{s in cand(v)} cost(重分片到 s) + 下游估计
8              changed <- true
9  until not changed 或达到迭代上限
10 for 边 (u -> v) where S[u] 与 v 所需分片不兼容:
11     插入 AllGather / AllToAll / ReduceScatter / AllReduce 之一
12 return S, C
```

**输入输出与复杂度**：每轮遍历全部指令，代价 $O(|V|+|E|)$ 乘以每条指令候选分片的代价评估；迭代次数与图直径相关，实际通常为少数几轮，最坏受迭代上限约束。若把“选哪种分片/复制方案”看成组合优化，全局最优一般不可求，GSPMD 依赖传播规则与局部代价启发式。HLO pass 管线中，代数化简、CSE、DCE 通常接近线性；融合与布局选择需要构图与代价评估，规模大时应控制候选数量。内存分析基于直播区间，接近 $O(n\log n)$ 或线性扫描。持久化缓存命中时，省掉的是整段编译流程的成本，只剩反序列化与加载。

## 手算示例：分片 GEMM、AllReduce 与 JIT 编译缓存

### 例一：沿 K 维切分还是沿 N 维切分

设 $A$ 为 $1024\times4096$、$B$ 为 $4096\times4096$、$C=AB$ 为 $1024\times4096$ 的 bf16 矩阵（2 B/元素），设备网格 8 卡。总计算量为

$$
\text{FLOPs}=2MKN=2\times1024\times4096\times4096=34{,}359{,}738{,}368\approx34.36\ \text{GFLOP}.
$$

**方案一：沿 K 维切分。** $A$ 与 $B$ 都沿 $K$ 切成 8 份，每设备算部分和 $C_p$（完整的 $1024\times4096$），FLOPs 为 $34.36/8=4.295\ \text{GFLOP}$。$C_p$ 大小为

$$
S=1024\times4096\times2\ \text{B}=8{,}388{,}608\ \text{B}=8\ \text{MiB}.
$$

对 $C_p$ 做 8 设备 AllReduce，每设备通信量 $V_{\text{AR}}=2\times(7/8)\times8\ \text{MiB}=14\ \text{MiB}=14{,}680{,}064\ \text{B}$。若假设可用单向有效带宽 $900\ \text{GB/s}$（乐观上界，未计协议与延迟），则

$$
t_{\text{AR}}\approx\frac{14{,}680{,}064}{900\times10^{9}}\approx16.31\ \mu\text{s}.
$$

若有效 BF16 算力为 $400\ \text{TFLOPS}$，计算时间约 $4.295\times10^{9}/400\times10^{12}\approx10.74\ \mu\text{s}$；不重叠时总时间约 $27.1\ \mu\text{s}$，通信占六成。

**方案二：沿 N 维切分。** $A$ 复制、$B$ 沿 $N$ 切 8 份，每设备计算 $1024\times512$ 的输出块，无需 AllReduce。代价是 $A$ 每设备重复存放（8 MiB），后续沿 N 维归约仍可能通信。选择切分轴就是选择把通信放在哪条边、摊到多大张量上。

### 例二：形状特化的盈亏平衡与持久化缓存

设静态编译耗时 $c_{\text{comp}}=2.0\ \text{s}$，专用内核比通用内核每步快 $\Delta t=0.20\ \text{ms}$。盈亏平衡点为 $n^*=c_{\text{comp}}/\Delta t=2.0/(2.0\times10^{-4})=10{,}000$ 步：若该形状只出现 2,000 步，通用内核反而少花 $2.0-2{,}000\times0.20\ \text{ms}=1.6\ \text{s}$；若出现 100,000 步，专用内核净省 $20-2=18\ \text{s}$。

若服务需要 12 组静态形状（4 种批大小 × 3 种序列长度），每组编译 2.0 s，首次进程共 $24\ \text{s}$；持久化缓存命中、每次加载 $0.05\ \text{s}$ 时，后续进程只需 0.6 s。但缓存键包含设备数量/拓扑、软件版本与编译选项；从 8 卡扩到 16 卡、升级 jaxlib 或改 XLA flag 都可能让缓存整体失效。持久化缓存降低的是**重复编译**，不是**跨配置编译**。

## 变体、对比与权衡

| 并行方式 | 主要切分维度 | 主要通信 | 优势 | 代价 |
| --- | --- | --- | --- | --- |
| 数据并行 DP | batch | 梯度 AllReduce | 实现简单、通信与参数规模成正比 | 模型放不进单卡时无效，通信随参数增长 |
| 张量并行 TP | 权重/激活隐藏维 | 每层 AllReduce 或 AllGather | 单层可跨卡扩展，适合大矩阵 | 通信频繁、对互联带宽敏感 |
| 序列并行 SP | 序列维 | 归一化/注意力处少量通信 | 降低长序列激活显存，可与 TP 组合 | 改动计算图，部分算子需重写 |
| 流水线并行 PP | 层（stage） | stage 间激活传递 | 突破单卡显存与层数限制 | 气泡、micro-batch 管理复杂 |

在编译覆盖与灵活性之间，XLA 生态提供多种执行方式：

| 使用方式 | 编译范围 | 形状策略 | 并行控制 | 适用场景 |
| --- | --- | --- | --- | --- |
| `jax.jit` 静态 | 整函数（除断裂） | 每形状特化 | 单设备或简单分片 | 形状稳定、追求峰值 |
| 自动分片 | 整函数 | 特化或自动动态 | 编译器选分片，少量约束 | 快速从单设备扩到多设备 |
| 显式分片 / `shard_map` | 整函数或局部 | 可显式控制 | 用户指定分片与通信 | 已知通信模式、需要可解释性 |
| Pallas 内核 | 手写 kernel + 周围图 | 由 kernel 决定 | 内核内显式编程 | XLA 融合不足、需要定制融合或流水 |

Pallas 与 HLO 的关系值得单独说明：HLO 自动融合能覆盖常见的逐元素与归约模式，但对需要显式控制共享内存、异步拷贝、warpgroup 分工或特殊数据布局的内核，自动搜索的搜索空间与代价模型未必能找到好方案。Pallas 把这种控制权交还给程序员，同时保留 JAX 的自动微分与分片语义；它的代价是移植性：GPU 与 TPU 的 Pallas API 并不完全相同，写死硬件特性的内核也不容易跨平台复用。

## 常见误区、反例与失效边界

1. **误区：用了 `jax.jit` 就一定更快。** 编译有固定成本；若函数很小、调用次数少，或形状频繁变化导致反复重编译，端到端可能更慢。`jit` 还会改变 Python 控制流的执行方式（追踪期执行），对依赖运行时值的分支需要特别处理。
2. **误区：GSPMD 会自动找到最优并行方案，不需要任何注解。** 传播规则与代价模型是启发式的；输入/输出的分片提示、`with_sharding_constraint` 与网格形状都会显著影响结果。错误的切分可能引入大量 AllGather/AllToAll 或让每设备负载不均；自动分片并不保证全局最优，也不保证编译时间可接受。
3. **误区：TPU 静态调度确定，所以任何平台、任何版本都逐位可复现。** 确定性依赖具体的 executable、设备拓扑、库版本与编译选项；不同版本可能改变归约顺序、layout 或融合策略，导致浮点结果差异。跨后端比较应固定这些条件并报告数值容差。
4. **误区：持久化编译缓存会跨机器、跨拓扑自动共享。** 缓存键包含设备数量与拓扑、软件版本、XLA 选项等；换卡数、换 GPU 型号或升级库都可能未命中。缓存还可能受最小条目大小与最小编译时间阈值影响（官方文档提到 `jax_persistent_cache_min_entry_size_bytes` 与 `jax_persistent_cache_min_compile_time_secs`）；缓存只省编译，不能替代验证。

## 2024 年后的前沿与开放问题

本单元的核心来源是两份文献/文档：[JAX documentation: Autograd and XLA](source:jax-docs)（2025，官方文档，一手）覆盖 `jit`、分片、自动分片、Pallas 与持久化编译缓存；[GSPMD: General and Scalable Parallelization for ML Computation Graphs](source:gspmd)（2021，预印本，arXiv:2105.04663）给出注解驱动自动并行的机制，论文报告在最多 2048 个 Cloud TPUv3 核、参数规模至 $10^{12}$ 的模型上达到 50%–62% 的计算利用率。这是 2021 年预印本在其测试配置下的结果，不能直接当作 2026 年任意硬件的预期。更早的 [MLIR](source:mlir)（2020，预印本）与 [TVM](source:tvm)（OSDI 2018，同行评议）提供了多级 IR 与联合优化背景。

近年值得关注的方向包括：

- **Pallas 与自动融合的协同**：官方文档（2025）显示 Pallas 已覆盖 TPU TensorCore/SparseCore 与 GPU 的 Mosaic GPU 后端，并仍在活跃开发；手写 kernel 如何与 XLA 的自动分片、自动微分与持久化缓存组合仍是工程问题。
- **编译时间与缓存管理**：持久化缓存能降低重复编译，但缓存键对拓扑和版本敏感；多租户、多硬件集群上可共享、可失效、可审计的缓存设计仍是平台需求。
- **自动分片的质量与可解释性**：GSPMD 之后，自动分片在 MoE、长序列、异构 stage 等复杂图上的传播质量、通信/计算重叠与调试工具仍需改进。
- **动态形状与通用内核**：静态特化的收益与重编译代价如何通过更通用的符号化内核或更智能的分桶策略改善，仍有争议。

## 自测与面试追问

以下 3 题用于自测，并非企业真题。

**1. 概念：HLO 管线上代数化简、融合、layout 选择与内存分析各自解决什么问题？** 代数化简/CSE/DCE 减少图规模与重复计算；融合减少中间张量的全局内存流量；layout 选择让访存与矩阵单元输入匹配，并在不兼容时插入拷贝；内存分析在编译期确定缓冲区大小、直播区间与复用。四者相互影响：layout 影响融合，融合影响内存复用，而静态形状让这些分析得以精确进行。

**2. 计算：$G=4$ 个设备，对 4 MiB 张量做环形 AllReduce。每设备通信量是多少？若有效带宽为 600 GB/s，通信时间约多少？** 按公式 $V=2(G-1)S/G=2\times(3/4)\times4\ \text{MiB}=6\ \text{MiB}=6{,}291{,}456\ \text{B}$。时间约 $6.29\times10^{6}/6\times10^{11}\approx10.49\ \mu\text{s}$（忽略启动延迟与协议开销）。注意这里的带宽口径必须是环形通信可用的单向有效带宽。

**3. 计算：某形状静态编译需 1.5 s，专用内核比通用内核每步快 0.15 ms。该形状要跑多少次才值得静态特化？** 按 $n^*=c_{\text{comp}}/\Delta t=1.5/1.5\times10^{-4}=10{,}000$ 步。低于 10,000 步时通用内核更划算；若服务上该形状会出现很多次，可考虑特化并用持久化缓存摊薄编译成本。

## 参考资料

- [JAX documentation: Autograd and XLA](source:jax-docs)：官方文档（一手，2025）；`jit`、静态参数、分片与自动分片、Pallas、持久化编译缓存与 AOT 编译。
- [GSPMD: General and Scalable Parallelization for ML Computation Graphs](source:gspmd)：预印本（arXiv:2105.04663，2021）；注解驱动的自动并行、混合并行范式与 TPU 规模实验。
- [MLIR: A Compiler Infrastructure for the End of Moore's Law](source:mlir)：预印本（arXiv:2002.11054，2020）；多级 dialect 与可复用 pass 基础设施。

## 覆盖检查与边界

本单元覆盖 `sys.hw.compilers.xla` 的全部要点：HLO 阶段的代数化简、CSE/DCE、融合、layout 选择与内存分析；GSPMD 的注解驱动自动并行、张量分片传播与 DP/TP/SP/PP 的统一表示；`jax.jit` 形状特化收益与重编译、持久化缓存管理；面向 TPU 的确定性静态调度与 eager/动态图的灵活性差异；OpenXLA 生态中的 Pallas 内核 DSL、PJRT 运行时与持久化编译缓存。手算部分给出环形 AllReduce、分片 GEMM、流水线气泡与 JIT 编译盈亏平衡。

边界：通用 IR、MLIR dialect、pass 与内存规划见 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)；Dynamo/AOTAutograd/Inductor 与 CUDA Graph 见 [torch.compile 与 Inductor](unit:sys.hw.compilers.torch)；TVM 调度与 MetaSchedule 见 [TVM、调度与异构后端](unit:sys.hw.compilers.tvm)；Triton 编译流水线、autotune 与代码生成见 [Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen)。TPU 脉动阵列与片上存储属于 [TPU 与脉动阵列](unit:sys.hw.accelerators.tpu)，训练并行调度属于 [大模型训练系统](branch:sys.train)。
