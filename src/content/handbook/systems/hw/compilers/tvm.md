---
uid: sys.hw.compilers.tvm
kind: unit
title: "TVM、调度与异构后端"
description: "以 TVM Unity 的 Relax 与 TIR 为主线，讲清计算与调度分离、tile/parallel/vectorize/unroll 等原语、MetaSchedule 自动调优及异构部署边界。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个矩阵乘在服务器 GPU、手机 GPU、CPU 与微控制器上，最优的分块、并行映射和存储层级截然不同。如果每个硬件、每个算子都靠手写内核或逐硬件调优，成本会随硬件种类线性膨胀。TVM 的出发点是**计算与调度分离**：先用高层 IR 描述“要算什么”，再用调度原语描述“怎么算、在哪算”，最后通过代码生成器把调度后的程序变成目标硬件的可执行代码。同一份计算定义可以被不同调度复用，调度本身也可以由模板、规则或自动搜索生成。

TVM 2018 年以 Relay（图级 IR）+ Tensor Expression（TE，算子级描述）+ TIR（张量级 IR）的组合进入 OSDI；此后推进到 TVM Unity，以 Relax 作为图级 IR、TIR 作为统一的张量/循环级 IR，并把自动调度统一到 MetaSchedule。它也向 CUDA、ROCm、Vulkan、Metal、OpenCL、LLVM CPU、微控制器 C 运行时与 BYOC 加速器生成代码。与 XLA 的整图静态编译、Inductor/Triton 的框架内代码生成不同，TVM 把调度空间显式暴露，并愿意为调优付出离线成本。

学完本单元，你应能：

1. 说明 Relax、TIR 与历史 Relay/TE 的关系，解释计算与调度分离为什么能降低跨硬件优化成本。
2. 解释 `split`/`tile`、`parallel`、`vectorize`、`unroll`、`bind`、`cache_read`/`cache_write` 与软件流水原语如何描述硬件映射及其代价。
3. 描述 AutoTVM、Ansor 到 MetaSchedule 的演进，说明 ScheduleRule、SearchStrategy、CostModel、Database 的分工。
4. 手算一个 GEMM 分块的共享内存、全局访存、算术强度与搜索空间成本。
5. 说明 TVM 面向移动端、微控制器与专用加速器的部署路径与边界。

## 先修与直觉

本单元建立在 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir) 的图/IR/pass 概念之上：Relax 是图级 IR，TIR 是循环与块级 IR。你需要 [GPU 编程与算子](topic:sys.hw.kernels) 的线程与内存层级，以及 [Triton 块级编程](unit:sys.hw.kernels.triton) 作为块级 DSL 的对照；硬件背景见 [专用加速器与互联](topic:sys.hw.accelerators)，性能模型见 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)。

直觉上，TVM 把写 kernel 拆成两步：**Relax/TE 决定“算式”**（对 $C$ 的每个元素做长度为 $K$ 的点积），**调度决定“工序”**（把 $K$ 切成 32 一段，把 $M,N$ 输出块映射到设备块，把 $A,B$ 的 tile 搬进共享内存，三阶段软件流水，内层向量化）。调度原语就是可组合的工序指令，自动调度则在巨大的工序组合空间里搜索，用代价模型与实测挑选。

边界是：**调度必须保持计算语义**；**自动搜索不保证全局最优**，它依赖搜索空间、代价模型与测量预算；**调优结果绑定目标硬件与形状**，换 GPU 架构、dtype 或布局都要重估。此外，TVM 的 API 与模块命名随版本演进明显：早期教程用 Relay/TE，TVM Unity 以 Relax/TIR 为主，而 2026 年官方文档中又出现 `tvm.tirx`、`tvm.s_tir` 等命名。引用时务必注明版本与日期；本单元以 TVM Unity 的 Relax/TIR 思路为主，不逐条断言小版本行为。

## 严格定义、符号与假设

**定义（IRModule 与两层分工）**：TVM 用 `IRModule` 收集函数，函数可以是 Relax 函数（图级数据流）或 TIR 函数（`PrimFunc`，循环与块）。Relax 描述算子与数据流，支持符号形状与动态形状，并可通过 Dataflow Pattern Language（DPL）做模式匹配与图重写；TIR 用 `Block`、`For`、`Buffer` 描述循环、内存分配与线程绑定。历史上的 TE（Tensor Expression）是声明式算子描述，经 lowering 生成 TIR；Relay 是 2018–2023 年间的图级 IR。当前主线是 Relax + TIR，但旧教程、旧模型与部分文档仍会出现 Relay/TE。

**定义（调度与搜索）**：给定待优化的 TIR 函数 $f$ 与目标硬件 $T$，调度可表示为一组变换的组合

$$
\sigma=(T_{BM},T_{BN},T_{BK},\ \text{order},\ \text{parallel/thread},\ \text{vectorize},\ \text{unroll},\ \text{cache/stage}),
$$

其中 $T_{BM},T_{BN},T_{BK}$ 是各维分块大小，`order` 是循环顺序，`parallel/thread` 指定块与线程绑定，`vectorize`/`unroll` 控制向量化与展开，`cache/stage` 决定共享内存/寄存器缓存与软件流水。调度空间记为 $\mathcal{S}(f,T)$，自动调度目标是

$$
\sigma^*=\arg\min_{\sigma\in\mathcal{S}(f,T)} t_{\text{measure}}(\sigma),\qquad
\hat{t}(\sigma)\approx t_{\text{measure}}(\sigma),
$$

其中 $t_{\text{measure}}$ 是目标设备实测时间，$\hat{t}$ 是代价模型预测；实际搜索受预算 $B$（候选数、测量次数或时间）限制，得到的是近似最优。

**定义（目标与运行时）**：`Target` 描述硬件与编译选项；`PassContext` 控制 pass 配置。`tvm.compile` 把 Relax/TIR 的 `IRModule` 编译为可导出、可加载的 `tvm_ffi.Module` 一类模块；Relax VM 是图级执行引擎；BYOC 把部分子图 offload 给外部库或自定义代码生成器；microTVM 面向微控制器生成 AOT C 运行时；`tvm.rpc` 支持远程交叉编译。

**假设**：调度变换保持函数语义；目标硬件的内存层级与指令能力被正确建模；待调算子形状/dtype 可枚举（或 Relax 中可符号化，但 TIR 调度需要可处理的分块）；测量环境稳定；搜索预算有限且代价模型只在训练分布内可靠。若硬件支持新指令但调度空间没有对应规则，自动搜索通常找不到它们。

## 机制流程：Relax/TIR、调度原语与自动调优

### 从模型导入到可执行模块

TVM 可从 PyTorch、TensorFlow、ONNX 等前端导入模型，也可用 Relax 或 TVMScript 编写。Relax 上做常量折叠、融合、死代码消除、布局与模式重写；算子降到 TIR 的 `PrimFunc`（或调用外部库），形成 Relax + TIR 的 `IRModule`，再经调度与按 `Target` 的代码生成打包为可执行模块；Relax VM 或 `tvm_ffi` 运行时加载模块、分配缓冲区并调用函数，也可导出 `.so` 到另一台机器。

### 调度原语与硬件映射

调度原语不是抽象口号，每条都对应具体的循环与内存操作：

| 原语 | 作用 | 主要硬件/层级 | 代价或约束 |
| --- | --- | --- | --- |
| `split`/`tile`、`reorder` | 把循环切成外层块与内层 tile，并调整嵌套顺序 | 寄存器、共享内存、缓存 | 块过大增加寄存器/共享内存压力，过小增加循环开销 |
| `fuse` | 合并相邻循环 | 减少循环开销、提高并行度 | 可能破坏原有分块与并行映射 |
| `parallel` / `bind` | 把循环映射到 CPU 线程或 GPU blockIdx/threadIdx | CPU 多核、GPU 线程层次 | 负载均衡、内存合并、占用率与同步 |
| `vectorize` | 把内层循环改为向量访存/运算 | CPU SIMD、GPU 向量化加载 | 要求对齐与连续访存，宽度受指令限制 |
| `unroll` | 展开循环以减少分支、提高指令级并行 | 寄存器、指令流水 | 过度展开增加代码体积与寄存器压力 |
| `compute_at`/`compute_inline`、`cache_read`/`cache_write` | 改变计算位置、显式搬到共享内存或局部缓冲 | 寄存器、共享内存、融合 | 需要同步与边界处理；占用稀缺片上存储 |
| 软件流水（stage/order） | 把加载、计算、写回分阶段重叠 | 共享内存、异步拷贝、Tensor Core | 受 stage 数、共享内存与同步约束 |

典型 GEMM 调度先 `tile` 输出与归约维，再把外层循环 `bind` 到 blockIdx、线程维 `bind` 到 threadIdx，把 A/B 的 tile `cache_read` 到共享内存，对内层做 `vectorize` 与 `unroll`，并用软件流水把共享内存加载与矩阵计算重叠。`num_stages` 一类参数直接决定需要多少份共享内存缓冲，与分块大小共同受片上存储容量约束。

### 从 AutoTVM 到 MetaSchedule

- **AutoTVM**：为每个算子手写模板，模板上留若干可调旋钮；用代价模型或实测搜索旋钮取值。优点是搜索空间可控、易注入专家知识；缺点是新算子需要新模板，模板质量决定上限。
- **Ansor（AutoScheduler）**：不再依赖手写模板，而是从计算图生成“sketch”调度骨架，再用进化搜索探索 tile、并行与布局参数，并用学习到的代价模型筛选候选。
- **MetaSchedule**：当前搜索式自动调优框架，统一在 TIR/S-TIR 上表示调度。官方文档给出的默认组件包括 `ScheduleRule` 与 `ScheduleGenerator`（默认 `PostOrderApply`）生成空间、`SearchStrategy`（默认 `EvolutionarySearch`）采样、`CostModel`（默认 `XGBModel`）预测耗时、Builder/Runner 在真实硬件上编译测量、`Database`（默认 `JSONDatabase`）持久化“调度 trace + 实测 runtime”，以及 `TaskScheduler`（默认 `GradientBasedScheduler`）分配预算。当前文档推荐 `MetaScheduleTuneTIR`、`MetaScheduleTuneIRMod` 等变换式入口，并支持用 `module_equality` 做跨模型数据库复用；老教程的入口名与默认值可能不同，应以版本文档为准。
- **DLight**：基于规则的 GPU 调度，用预设规则快速生成合理调度，不进行大规模搜索，适合作为快速基线或与 MetaSchedule 组合。

MetaSchedule 把“搜索什么、怎么预测、在哪测量、结果存哪”标准化；代价是调优时间与工程复杂度，且新硬件特性需要对应规则与 intrinsic 支持，否则搜索空间里不会出现这些方案。

### 异构后端与端侧部署

TVM 把“目标”作为一等公民：CPU 走 LLVM 或 C 代码生成，GPU 走 CUDA/ROCm，图形/计算走 Vulkan、Metal、OpenCL，微控制器走 microTVM 的 C 运行时，专用加速器通过 BYOC 把子图交给外部代码生成器或手写库，也可使用 VTA 等后端。交叉编译与 `tvm.rpc` 允许在主机上编译、在设备上运行；导出的 `.so` 与运行时可以脱离 Python 部署到端侧。端侧关键约束是内存、功耗、驱动碎片化与算子覆盖：图级融合减少内存带宽，调度决定 CPU/GPU 利用率，BYOC 把不支持的算子交给厂商库。

## 算法、复杂度与流程

下面的伪代码概括 MetaSchedule 风格的自动调优流程。实际实现会并行调度多个任务、复用数据库并使用更复杂的剪枝，但核心环节相同。

```text
输入: 待调 IRModule M, Target T, 搜索预算 B, 初始数据库 D
输出: 应用最优调度的 IRModule M*, 更新后的数据库 D
1  tasks <- 从 M 提取可调任务 (TIR PrimFunc 或 Relax 子图)
2  for task in tasks:
3      space <- 用 ScheduleRule 生成候选调度骨架/变换序列
4      while 预算 B 未耗尽:
5          sigma <- SearchStrategy 从空间与历史中采样
6          M_s <- 把 sigma 应用到 task
7          t_hat <- CostModel.predict(M_s, T)
8          if t_hat 未被剪枝 (例如位于 top-k):
9              t_meas <- Builder/Runner 编译并在目标设备测量 M_s
10             D <- D ∪ {(task, sigma, t_meas)}   # 调度 trace + 实测
11         更新 CostModel 与 SearchStrategy 的统计
12     best <- 从 D 中取 task 的最佳已测调度 (必要时补测)
13     M* <- 对 task 应用 best
14 return M*, D
```

**复杂度**：若每个任务的候选调度数为 $|\mathcal{S}|$，全部实测成本为 $O(B\cdot(c_{\text{compile}}+c_{\text{run}}))$；代价模型把实测候选从 $|\mathcal{S}|$ 剪到 top-$k$ 后，总成本约 $O(k\cdot(c_{\text{compile}}+c_{\text{run}})+|\mathcal{S}|\cdot c_{\text{predict}})$。调度空间随块数、循环层数与规则数近似指数增长；数据库复用与跨模型结构匹配可减少重新调优的 $B$，跨硬件通常仍需新测量。

## 手算示例：GEMM 分块与搜索空间成本

### 分块、共享内存与算术强度

对 $M=N=K=1024$ 的 fp16 GEMM（$C=AB$），取 $BM=BN=128$、$BK=32$、每个输出块由一个线程块计算。输出块数为 $(M/BM)\times(N/BN)=8\times8=64$，每块沿 $K$ 循环 $K/BK=32$ 次。每次迭代加载 $A$ 的 $BM\times BK$ 与 $B$ 的 $BK\times BN$：

$$
\text{bytes}_{\text{stage}}=(128\times32+32\times128)\times2\ \text{B}=16{,}384\ \text{B}=16\ \text{KiB}.
$$

三阶段软件流水约需 $3\times16=48\ \text{KiB}$ 共享内存（双缓冲 32 KiB），必须与每 SM 的共享内存预算及并发块数相容。每块读取的全局内存量为 $32\times16\ \text{KiB}=512\ \text{KiB}$，总读取（简单模型，未计 L2 复用）为 $64\times512\ \text{KiB}=32\ \text{MiB}$，加上写回 $C$ 的 $1024\times1024\times2\ \text{B}=2\ \text{MiB}$。每块的计算量为

$$
\text{FLOPs}_{\text{block}}=2\times BM\times BN\times K
=2\times128\times128\times1024=33{,}554{,}432,
$$

只按全局读取计的算术强度为 $33{,}554{,}432/(512\times1024)\approx64\ \text{FLOP/B}$，计入 $C$ 写回（每块 $128\times128\times2=32\ \text{KiB}$）后约 $60.2\ \text{FLOP/B}$。若把 $BN$ 增到 256：输出块变为 $8\times4=32$，每块 FLOPs 翻倍到 $67.1\ \text{MFLOP}$，读取为 $2\times1024\times(128+256)=786{,}432\ \text{B}=768\ \text{KiB}$，强度升到约 $85.3\ \text{FLOP/B}$；但每阶段共享内存增至 $24\ \text{KiB}$（三阶段 $72\ \text{KiB}$），fp32 累加器 $128\times256$ 个，8 warp 下每线程仅累加器就需 128 个寄存器。可见分块参数同时受算术强度、共享内存与寄存器约束。作为对照，完全不分块的逐输出点积总读取约 $4\times1024^3\ \text{B}=4\ \text{GiB}$，分块模型降到约 $34\ \text{MiB}$；真实 GPU 上 L2 会吸收大量重复读取，但分块通过片上复用把全局流量与计算量解耦的机制成立。

### 调度搜索空间与调优预算

假设 GEMM 调度参数空间为：$BM\in\{64,128\}$、$BN\in\{64,128,256\}$、$BK\in\{16,32,64\}$、`num_warps` $\in\{4,8\}$、`num_stages` $\in\{2,3,4\}$、向量化开关 $\in\{0,1\}$，组合数为 $2\times3\times3\times2\times3\times2=216$。若每候选编译并测量平均 $25\ \text{ms}$，单算子穷举约 $216\times25\ \text{ms}=5.4\ \text{s}$；100 个形状约 $540\ \text{s}=9\ \text{min}$。若规则先剪枝、代价模型只保留 top-16 候选实测，单算子约 $0.4\ \text{s}$，100 个形状约 $40\ \text{s}$。25 ms 与 216 是说明性假设，但结论稳健：**不剪枝的穷举难以扩展，代价模型与搜索策略是自动调度的必需组件**。

## 变体、对比与权衡

三代自动调度方法的对照：

| 方法 | 调度来源 | 搜索方式 | 代价模型/反馈 | 用户投入 | 主要局限 |
| --- | --- | --- | --- | --- | --- |
| AutoTVM | 人工模板 + 旋钮 | 按模板枚举/搜索 | 学习模型或实测 | 每类算子写模板 | 模板决定上限，新算子成本高 |
| Ansor | 自动生成 sketch | 进化搜索 | 学习代价模型 + 实测 | 较少 | 搜索空间大，调优成本高 |
| MetaSchedule | `ScheduleRule` + `ScheduleGenerator` | 进化搜索（可配置） | `XGBModel` 等 + Builder/Runner + Database | 配置规则、预算、数据库 | 新硬件特性需规则/intrinsic 支持；调优耗时 |
| DLight | 规则调度 | 少量/无搜索 | 规则优先 | 低 | 性能上限依赖规则质量 |

不同编译栈的定位上，TVM Unity（Relax + TIR）以显式调度与自动搜索覆盖 CPU、GPU、端侧与 BYOC；XLA/OpenXLA（HLO/StableHLO）以整图融合和 GSPMD 自动分片见长；torch.compile/Inductor 用 FX 与 Inductor IR 自动融合布局并对 Triton 做 autotune；Triton 则以块级 DSL 让内核作者显式控制块与配置。它们各有优先场景，不是互相替代关系。

后端与部署上，服务器 CPU 走 LLVM 或 C 代码生成，GPU 走 CUDA/ROCm，移动与图形设备走 Vulkan/Metal/OpenCL，微控制器走 microTVM 的 AOT C 运行时，自定义加速器通过 BYOC 接入外部代码生成；它们共享图级与 TIR 调度基础，但受驱动、内存与算子覆盖约束不同。

## 常见误区、反例与失效边界

1. **误区：TVM 自动调优一定能在任何硬件上超过厂商库或手写内核。** 搜索收益取决于搜索空间是否包含好调度、代价模型是否准确、预算是否充足；cuBLAS/cuDNN 等厂商库包含大量手写特化与架构知识。对新硬件特性，若规则与 intrinsic 没覆盖，搜索甚至不会尝试异步拷贝或矩阵指令。
2. **误区：Relay/TE 仍是当前推荐入口，照旧教程写就能用。** TVM 已演进到 TVM Unity（Relax + TIR），2026 年官方文档中还出现 `tvm.tirx`、`tvm.s_tir` 等模块命名；旧教程的 API、入口名与默认值可能已变化。复现论文或迁移模型必须固定版本并核对文档日期。
3. **误区：自动调度消除了专家，调度空间越大越好。** 搜索空间越大，在有限预算内越难找到好解；规则设计、代价模型特征、候选剪枝与测量环境都需要经验，空间里还可能包含大量非法或低效组合。实测噪声（时钟、温度、并发）会误导代价模型。

## 2024 年后的前沿与开放问题

TVM 的经典来源是 [TVM: An Automated End-to-End Optimizing Compiler for Deep Learning](source:tvm)（OSDI 2018，同行评议），它奠定了图级 + 算子级联合优化、TE 与调度原语、AutoTVM 的基础。2024 年后的两条代表路线是：

- **TCL**（[TCL: Enabling Fast and Efficient Cross-Hardware Tensor Program Optimization via Continual Learning](source:tcl-2026)，2026，预印本，arXiv:2604.12891）：针对编译器依赖大规模离线数据集训练代价模型、跨硬件迁移困难的问题，提出 RDU 主动学习采样器（只选约 10% 程序以降低数据收集成本）、基于 Mamba 的代价模型以及跨硬件持续知识蒸馏框架，并在 CPU/GPU 上评测；具体数字以原文与实验配置为准。
- **Autocomp**（[Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators](source:autocomp-2025)，2025，预印本，arXiv:2505.18574）：把 LLM 与硬件反馈结合做 tensor 加速器代码优化，把每个优化 pass 写成“规划 + 代码生成”的两阶段提示，以优化菜单注入领域知识，并用硬件正确性与性能反馈搜索。论文报告在 Gemmini 上比厂商库快 5.6 倍、在 AWS Trainium 上超过专家手调 1.9 倍、在 NVIDIA L40S 上比机器学习代价模型高 3.8 倍；这些是特定基准与平台下的结果，更接近“反馈式搜索/Agent 优化”，与静态编译器 pass 互补而非替代。

开放问题包括跨硬件/跨模型迁移代价模型、把 LLM 的领域知识与硬件反馈安全接入编译器并保证正确性、为异步拷贝与矩阵指令等新特性设计搜索空间、处理动态形状/稀疏/端侧约束，以及让调优数据库可复现、可审计、可共享。Agent 内核生成与验证见 [自动化内核生成与优化](topic:sys.hw.autokernel)。

## 自测与面试追问

以下 3 题用于自测，并非企业真题。

**1. 概念：TVM 为什么要把计算描述与调度分开？** 计算描述只规定数学含义，调度规定循环分块、并行、向量化、缓存与流水等硬件映射。分开后同一计算可被不同调度复用，调度可由模板、规则或搜索生成，降低跨硬件优化成本；代价是调度空间巨大，需要自动搜索、代价模型与正确性验证。

**2. 计算：$BM=64$、$BN=64$、$BK=32$、fp16，每阶段共享内存多少？三阶段呢？每块 FLOPs 与仅按全局读取计的算术强度是多少（$K=1024$）？** 每阶段 $(64\times32+32\times64)\times2=8{,}192\ \text{B}=8\ \text{KiB}$；三阶段约 $24\ \text{KiB}$。每块 FLOPs $=2\times64\times64\times1024=8{,}388{,}608$；每块读取 $=2\times1024\times(64+64)=262{,}144\ \text{B}$；强度约 $8{,}388{,}608/262{,}144=32\ \text{FLOP/B}$。相比 $128\times128$ 分块的约 $64\ \text{FLOP/B}$，tile 缩小使全局访存相对计算翻倍，更易受带宽限制。

**3. 计算：某 GEMM 有 100 个候选调度，每个候选编译并测量平均 30 ms。穷举一个算子要多久？40 个算子呢？若代价模型把实测剪到 10 个候选呢？** 单个算子 $100\times30\ \text{ms}=3\ \text{s}$；40 个算子 $120\ \text{s}=2\ \text{min}$；剪到 10 个候选后每算子 $0.3\ \text{s}$，40 个约 $12\ \text{s}$。这说明剪枝与代价模型对控制调优时间至关重要，但也需为模型误差留出补测余量。

## 参考资料

- [TVM: An Automated End-to-End Optimizing Compiler for Deep Learning](source:tvm)：同行评议（OSDI 2018）；图级与算子级联合优化、TE、调度原语与 AutoTVM。
- [Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators](source:autocomp-2025)：预印本（arXiv:2505.18574，2025）；LLM + 硬件反馈的跨加速器代码优化。
- [TCL: Enabling Fast and Efficient Cross-Hardware Tensor Program Optimization via Continual Learning](source:tcl-2026)：预印本（arXiv:2604.12891，2026）；跨硬件持续学习调优、RDU 采样与代价模型。

## 覆盖检查与边界

本单元覆盖 `sys.hw.compilers.tvm` 的全部要点：Relay/TE 与 Unity/Relax+TIR 并存及版本口径；调度原语与软件流水；AutoTVM、Ansor 到 MetaSchedule 的演进及核心组件；自动调度如何降低逐硬件调优成本；面向服务器、移动端、微控制器与加速器后端的部署路径。

边界：通用 IR/pass 见 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)；HLO/GSPMD/Pallas/PJRT 见 [XLA 与静态编译](unit:sys.hw.compilers.xla)；Dynamo/AOTAutograd/Inductor 见 [torch.compile 与 Inductor](unit:sys.hw.compilers.torch)；Triton 编译与自动调优见 [Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen)。硬件与内核属于 [专用加速器与互联](topic:sys.hw.accelerators) 与 [GPU 编程与算子](topic:sys.hw.kernels)，Agent 内核生成与验证属于 [自动化内核生成与优化](topic:sys.hw.autokernel)。
