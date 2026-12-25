---
uid: sys.hw.compilers.torch
kind: unit
title: "torch.compile 与 Inductor"
description: "解析 torch.compile 从 TorchDynamo 字节码捕获、AOTAutograd 联合前反向到 TorchInductor 生成 Triton/C++ 内核的管线，以及守卫、动态形状与 CUDA Graph 的代价边界。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

PyTorch 的 eager 模式以灵活著称：任意 Python 控制流、动态构造模块、随时改张量形状。但这种灵活性也让跨算子图优化难以进行。`torch.compile` 的目标是在不改变 eager 语义的前提下，给普通 PyTorch 代码加一层 JIT 编译：尽量把一段 Python 执行捕获成 FX 图，交给后端做融合、布局与内核生成；捕获不了的部分退回 eager；输入形状变化时用守卫和符号形状控制重编译。

这里有几个互相牵制的目标：**捕获覆盖率**、**运行时性能**（融合、布局、内核质量）、**编译开销**、**动态形状支持**与**语义正确性**（Python 控制流、就地修改、副作用）。`mode="reduce-overhead"` 还引入 CUDA Graph 降低小批量解码的内核启动开销，但 CUDA Graph 对固定地址与固定形状的要求，与动态形状直接冲突。

学完本单元，你应能：

1. 描述 `torch.compile` 默认管线：TorchDynamo 捕获 FX 图、AOTAutograd 提前追踪前向与反向、TorchInductor 生成 Triton/C++ 内核或调用外部库。
2. 解释 Dynamo 在字节码层捕获无副作用子图的机制，以及数据依赖控制流、`.item()`、可变状态为何触发图断裂并回退 eager。
3. 解释 AOTAutograd 为什么要在联合图中同时处理前向与反向，以及激活重计算如何用计算换显存。
4. 说明守卫、符号形状与重编译的关系，计算重编译与守卫检查的开销，并解释 `cache_size_limit` 命中后的行为。
5. 说明 `mode="reduce-overhead"` 捕获 CUDA Graph 的条件、收益与失效边界。

## 先修与直觉

本单元需要 [PyTorch 与自动微分](topic:fnd.dl.pytorch) 的 `nn.Module`、autograd 与张量语义，尤其是 [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd) 的“前向记录、反向回传”；[混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile) 给出使用层面的概览。本单元把 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir) 的捕获、守卫与动态形状机制落到 PyTorch 实现；内核质量可参考 [GPU 编程与算子](topic:sys.hw.kernels) 与 [Triton 块级编程](unit:sys.hw.kernels.triton)。激活重计算的系统侧讨论见 [显存管理与重计算](topic:sys.train.memory)。

直觉上，`torch.compile` 是三个接力环节：Dynamo 是门卫与速记员，在解释器门口把可追踪字节码抄成 FX 图并记下 guard，处理不了就让解释器原样执行；AOTAutograd 提前预演前向与反向，构造联合图并决定保存或重算；Inductor 是排程与生成器，决定融合与布局，对 GPU 生成 Triton、对 CPU 生成 C++，大算子常回退 cuBLAS/cuDNN。边界是：Dynamo 不是 Python 编译器，AOTAutograd 不是自动求导器，Inductor 也不是万能内核生成器。

## 严格定义、符号与假设

**定义（接口）**：`torch.compile(model, *, fullgraph=False, dynamic=None, backend='inductor', mode=None, options=None, name=None, disable=False, dynamic_shapes=None)` 返回包装后的可调用对象。`backend` 默认 `"inductor"`；`fullgraph=True` 要求整个函数进入单一图，否则在发生图断裂时抛错；`dynamic` 控制形状追踪；`mode` 可取 `"default"`、`"reduce-overhead"`、`"max-autotune"`、`"max-autotune-no-cudagraphs"`。

**定义（FX 图与图断裂）**：Dynamo 捕获一段字节码后生成 FX 图，节点分为 `placeholder`、`call_function`/`call_method`/`call_module` 与 `output`。图断裂（graph break）指捕获在当前 Python 帧的某位置终止，已捕获部分编译执行，之后回到解释器；Dynamo 可在越过断裂点后重新捕获另一个子图。捕获率可用进出图的操作数占比衡量，但真正影响性能的是关键张量是否在断裂点被具体化。

**定义（守卫与符号形状）**：守卫是编译时假设的一组谓词 $g=(g_1,\dots,g_m)$，例如 dtype/device/形状/步长、`requires_grad`、模块属性、Python 全局变量。每次调用执行已编译代码前都检查这些谓词，全部通过才复用；否则触发重编译或回退。动态形状用符号整数（SymInt）表示维度，把 $d$ 记为符号 $s$ 并携带约束；运行时实际值与符号约束冲突时守卫失败。PyTorch 文档区分有支撑的符号维度与无支撑符号（unbacked SymInt），后者可能强制特化。

**定义（AOTAutograd 联合图）**：AOTAutograd 在编译期追踪函数的前向与反向，构造包含前向、反向与中间保存/重算决策的联合图；函数化（functionalization）把就地修改与视图操作改写成显式输入输出，使反向图可以独立优化与分区。分区器把联合图拆成前向图与反向图，并保留所需保存张量或重算指令。

**假设与开销模型**：记一次编译成本 $c_{\text{comp}}$、重编译 $c_r$、每步守卫检查 $t_{\text{guard}}$、每步内核时间 $t_{\text{kernel}}$。运行 $n$ 步并发生 $R$ 次重编译时，近似总时间为

$$
T_{\text{total}}\approx n\,t_{\text{kernel}}+c_{\text{comp}}+R\,c_r+n\,t_{\text{guard}}.
$$

动态形状把多个形状合并到一份代码时，每步内核可能慢 $\delta$，但省掉每个新形状的 $c_r$；对单个形状，盈亏平衡为 $n_{\text{shape}}>c_r/\delta$。

## 捕获、追踪与代码生成机制流程

### TorchDynamo：字节码捕获与图断裂

Dynamo 通过 CPython 的帧求值接口在字节码层拦截执行（不同 Python 版本的机制可能不同），用符号执行解释一帧中的张量操作并记录成 FX 图；对 Python 层的值（整数、列表、模块属性）记录类型与取值，形成守卫。以下情况通常触发图断裂：数据依赖的 Python 控制流（`if x.sum() > 0:`）；主机同步或标量提取（`.item()`、`print(x)`、`.tolist()`、转 NumPy）；不支持的算子、可变容器操作、就地修改共享张量、某些生成器/异常结构；缓存达到上限或守卫失败后无法继续编译。图断裂不改变正确性，因为剩余部分由 eager 执行；但它造成性能分层：图内可融合，图外逐算子。`fullgraph=True` 把断裂变成错误；`torch._dynamo.explain`、`TORCH_LOGS=recompiles`、`tlparse` 可定位断裂与重编译。

### AOTAutograd：联合前向与反向

若只编译前向、反向仍由 eager autograd 执行，反向就没有融合与布局优化，前向与反向各自优化也会错失联合决策。AOTAutograd 提前构造“前向 + 反向”联合图：前向追踪后按 autograd 规则生成反向图；函数化消除就地修改与别名；分区器在保存与重算之间做割集优化，决定哪些中间量跨前向/反向传递、哪些在反向重算。这使 `torch.utils.checkpoint` 之类的重计算策略能与编译管线协同：用户可指定重算边界，分区器也可按代价模型进一步重算。收益是显存，代价是额外前向计算。

### TorchInductor：调度与代码生成

Inductor 接收分解（decomposition）后的 FX 图，主要步骤是：

1. **分解与 lowering**：把复合算子拆成更基础的 `aten` 算子，把节点降为 Inductor IR（逐元素、归约、缓冲区等）并做形状推导与布局候选分析。
2. **调度与融合**：分组判断哪些生产者—消费者可融合、哪些归约需独立内核、哪些布局转换需插入拷贝；融合受广播形状、归约轴、寄存器/共享内存与布局兼容性限制。
3. **布局选择**：为中间张量选连续/转置/分块布局，在减少相邻算子布局转换与满足矩阵单元要求之间取舍。
4. **代码生成**：GPU 上由 Triton 代码生成器输出逐元素、归约、模板化矩阵乘/卷积等内核；CPU 上输出 C++；cuBLAS/cuDNN 等外部库调用由包装代码衔接。`mode="max-autotune"` 启用 Triton/模板化矩阵乘与卷积搜索，并默认在 GPU 上开启 CUDA Graph；`max-autotune-no-cudagraphs` 保留调优但不启用 CUDA Graph。
5. **包装与缓存**：生成参数解包、缓冲区分配/复用的包装代码，并把 FX 图缓存与内核缓存写入磁盘；缓存键与版本、设备、编译选项和图形结构相关（细节随版本变化）。

### 动态形状、守卫与重编译

PyTorch 默认把输入形状视为静态：首次见某形状就特化编译，再见新形状时可能重编译。`dynamic=True` 一开始就尝试生成尽量动态的内核；`dynamic=False` 始终特化；默认 `dynamic=None` 会在检测到动态变化后于重编译时生成更动态的内核。即使 `dynamic=True`，某些算子/优化仍会强制特化（可用 `TORCH_LOGS=dynamic` 诊断）。守卫在每次调用时检查编译期假设，守卫多、调用频繁时检查本身也会成为开销；官方文档指出，对相对守卫集很便宜的函数，守卫求值可能占运行时间的可观比例。

Dynamo 对每个函数有重编译次数上限，由 `torch._dynamo.config.cache_size_limit` 与 `accumulated_cache_size_limit` 控制。以 PyTorch 2.16 文档为例，默认 `cache_size_limit` 为 8；达到上限后 Dynamo 不再尝试为新守卫失败编译，而是让函数（及嵌套调用）走 eager，但仍可能复用已通过守卫的旧编译结果。因此形状种类很多时，仅靠“静态特化 + 提高缓存上限”不可持续，应使用符号形状、分桶/填充或重排输入。

### 编译缓存与 CUDA Graph

Inductor 的编译产物包含 FX 图缓存与生成内核的编译缓存，磁盘缓存可跨进程复用，但会因 PyTorch/Triton 版本、GPU 架构、shape、编译配置与图结构变化而失效。`mode="reduce-overhead"` 通过 CUDA Graph 降低内核启动开销：捕获阶段把一串内核启动与依赖录制成图，之后用一次图启动回放。官方文档说明它主要对**小批量**有益，代价是更高的显存占用（缓存调用期间的工作区）；它只对不会修改输入的 CUDA 图生效且不保证成功。

CUDA Graph 的约束来自“录制一次、按地址回放”：录制与回放必须运行相同内核、相同参数（静态形状与固定地址）、相同内存访问模式；任意控制流不能进入图（文档给出的例外是 `torch.cond()` 表达的控制流可被捕获）；触发主机到设备同步的内核（如 `.item()`）会报错；内存地址固定但地址中的数值可以变化；CPU 上的必要操作不能在图内执行。Inductor 的 CUDA Graph 实现（文档中的 CUDAGraph Trees）管理独立显存池，允许按顺序回放多棵图，但不同录制之间共享同一内存池且受生命周期约束；新一步开始时可用 `torch.compiler.cudagraph_mark_step_begin()` 标记。

## 算法、复杂度与流程

下面的伪代码概括“捕获—编译—守卫分发—回退”的控制流。真实实现还涉及帧缓存、代码对象替换、跨帧捕获与异步编译，但核心判断相同。

```text
输入: 函数 F, 参数 args, fullgraph 标志
输出: F 的结果
1  frame <- 当前 Python 帧
2  if 已有该帧的编译条目 E 且 E.guards(args) 全部通过:
3      return 调用 E.compiled(args)
4  if 已有条目但守卫失败且可重编译:
5      if 该帧重编译次数 >= cache_size_limit:
6          return 以 eager 方式执行 F(args)   # 不再尝试编译该帧
7      重新捕获并编译; 若失败则回退 eager
8  else:
9      开始捕获字节码:
10         对每条张量操作写入 FX 图, 记录 Python 值与类型为守卫
11         遇到不支持的结构:
12             if fullgraph: 抛出图断裂错误
13             结束当前子图, 编译已捕获部分, 其余交由解释器执行
14 用新条目执行并缓存
```

**复杂度**：捕获时间大致与执行过的算子数成正比，但符号执行与守卫生成可能使其高于纯 eager；Inductor 调度与 FX 节点数、融合分组和候选配置数相关；守卫检查每次为 $O(m)$；若一次重编译需编译 $K$ 个内核，成本约 $\sum_{j=1}^{K}c_{k,j}$。

## 手算示例：守卫重编译与激活重计算

### 例一：形状特化、重编译与守卫开销

设静态特化编译一次需 $c_r=1.2\ \text{s}$，编译后每步 $12\ \text{ms}$；动态形状内核首次编译 $c_d=1.8\ \text{s}$，每步因通用化多花 $\delta=0.8\ \text{ms}$。对某个固定形状，静态特化的盈亏平衡调用次数为

$$
n^*=\frac{c_r}{\delta}=\frac{1.2\ \text{s}}{0.8\ \text{ms}}=\frac{1.2}{8\times10^{-4}}=1{,}500\ \text{次}.
$$

该形状只出现 500 次时，动态内核更划算（静态多花 1.2 s 只省 0.4 s）；出现 10,000 次时，静态省的 8 s 扣除编译仍有净收益。若有 32 种形状、每种各出现 2,000 次，理论上每种静态可省 0.4 s、共 12.8 s；但默认 `cache_size_limit=8` 意味着静态模式只对前 8 个形状尝试特化，其余落到 eager（或需调高上限/改用动态形状）。工程上应根据监控数据决定提高上限、显式 `mark_dynamic`/`dynamic=True`，还是做形状分桶。

守卫检查本身也要算账：若一帧有 $m=100$ 个守卫、每个检查约 $0.3\ \mu\text{s}$，则每次调用约 $30\ \mu\text{s}$。对于 12 ms 的一步是 $0.25\%$，对于 0.2 ms 的小函数则占 $15\%$——这正是官方文档所说“小函数上守卫可能成为可观比例”。

### 例二：激活重计算的内存—计算权衡

设堆叠模型有 $L=32$ 层，每层有一个 $[b,s,h]=[8,2048,4096]$ 的 bf16 激活需要保存（2 B/元素）。每层该激活大小为

$$
8\times2048\times4096\times2\ \text{B}=134{,}217{,}728\ \text{B}=128\ \text{MiB}.
$$

不重算时保存所有层：$32\times128\ \text{MiB}=4\ \text{GiB}$。若每隔 $k$ 层设一个检查点，峰值近似为

$$
M(k)\approx\left(\frac{L}{k}+k\right)m,\qquad
\min_k M(k)\approx 2m\sqrt{L}\ \text{在}\ k\approx\sqrt{L}.
$$

取 $k=6$：$(32/6+6)\approx11.33$，约 $11.33\times128\ \text{MiB}\approx1.42\ \text{GiB}$，相对 4 GiB 降低约 $2.83$ 倍（理论最优比值为 $\sqrt{L}/2\approx2.83$）。代价是重算：普通训练一步约 1 次前向 + 2 次反向（3 个单位），全层检查点在反向重放每段前向，增加约 1 个前向单位，共约 4 个单位，即 $4/3\approx33\%$ 额外算力。这里的 $m$ 只计一层单张激活，实际还有注意力矩阵、MLP 中间量、优化器状态与通信缓冲。

### 例三：CUDA Graph 的启动开销

设 decode 一步启动 $n=300$ 个内核，每次 CPU 启动开销约 $4\ \mu\text{s}$，串行暴露共 $1.2\ \text{ms}$；设备计算 $4\ \text{ms}$ 时 eager 端到端约 $5.2\ \text{ms}$，CUDA Graph 把启动压成一次约 $10\ \mu\text{s}$ 的图启动，总时间约 $4.01\ \text{ms}$（约 $23\%$ 提速）；设备计算 $40\ \text{ms}$ 时同样节省只有约 $3\%$。收益取决于“启动开销/设备时间”比值，代价是图内存池与重捕获成本。

## 变体、对比与权衡

`torch.compile` 的三种常用模式：

| 模式 | 主要行为 | 额外成本 | 适用场景 |
| --- | --- | --- | --- |
| `default` | 默认 Inductor 编译、融合与布局 | 首次编译；无额外 CUDA Graph | 通用训练/推理的稳妥起点 |
| `reduce-overhead` | 在 Inductor 之上启用 CUDA Graph | 更高显存（缓存工作区）；要求静态形状/地址；不保证生效 | 小批量、启动开销占比高的推理 |
| `max-autotune` | 启用 Triton/模板化矩阵乘与卷积搜索，并在 GPU 上默认开 CUDA Graph | 搜索与编译时间显著增加；显存与图捕获约束 | 形状稳定、可离线调优的热点模型 |

管线各组件的职责与失效方式：

| 组件 | 输入 | 主要输出 | 关键机制 | 典型失效 |
| --- | --- | --- | --- | --- |
| TorchDynamo | Python 字节码/帧 | FX 图 + 守卫 | 字节码符号执行、图断裂与回退 | 数据依赖控制流、`.item()`、不支持算子导致断裂 |
| AOTAutograd | 前向函数与 autograd | 前向/反向联合图与分区 | 提前追踪、函数化、保存/重算决策 | 非常规 autograd、可变状态、复杂别名 |
| TorchInductor | 分解后的 FX 图 | Triton/C++ 内核或外部库调用 | 调度、融合、布局选择、代码生成 | 融合收益不足、布局转换成本、回退外部库 |

动态形状策略上，静态特化（`dynamic=False` 或默认）让内核按形状完全优化，但形状多则重编译多并可能撞缓存上限；显式动态（`dynamic=True`、`mark_dynamic`）用一份内核覆盖多种形状，代价是部分算子仍强制特化、内核可能略慢；自动动态（`dynamic=None`）首次静态、检测到变化后转动态，过渡期仍有重编译与首次延迟；分桶/填充把输入形状规整到桶，形状数可控，但 padding 浪费计算与显存。

## 常见误区、反例与失效边界

1. **误区：`torch.compile` 只会让代码更快，没有额外代价。** 首次编译、守卫检查、重编译与缓存失效都是真实成本；小函数、极少调用、形状剧烈变化的负载可能得不偿失。编译还可能改变内存占用（工作区、CUDA Graph 内存池）并增加启动延迟尖峰。
2. **误区：图断裂只是少优化一点，不影响正确性也不用管。** 正确性通常不受影响，但断裂点会把大张量具体化到 HBM，切断融合链；一个 `.item()` 或 `print` 可能让整段图退回 eager。断裂若发生在热点路径，性能损失可能是数倍。
3. **误区：`mode="reduce-overhead"` 在任何模型上都更快。** 官方文档明确它主要对小批量有益、会增加显存、只对不改输入的 CUDA 图生效且不保证成功。动态形状、变化的地址、主机同步、任意控制流都会让它失败或回退；在大 batch、长计算或无法捕获的图上，收益可能接近零，甚至因内存池占用而变差。
4. **误区：`dynamic=True` 能消除所有重编译，守卫只在第一次检查。** 某些算子/优化仍会强制特化；无支撑符号与数据依赖形状更可能触发特化或守卫失败。守卫在每次调用时执行，守卫多、调用频繁时会成为可观开销；模块训练/评估状态变化也会改变守卫结果。
5. **误区：Inductor 会把所有算子都生成成 Triton 内核。** 矩阵乘、卷积等常回退到 ATen/cuBLAS/cuDNN 等外部库，复杂算子也可能不融合；生成与否取决于图模式、模式选项与后端支持。
6. **失效边界：训练中混用 Python 动态逻辑与检查点。** 激活检查点会改变前向/反向图的形状与保存量；若每步根据数据改变检查点策略或层数，Dynamo 可能反复重编译。此时代价要从“图断裂 + 重编译 + 重算”三方面同时估算。

## 2024 年后的前沿与开放问题

本单元的主要一手资料是 [torch.compile documentation](source:pytorch-compiler-docs)（2026，官方文档）：它系统描述了 Dynamo 捕获、图断裂、重编译与动态形状、`torch.compile` 的 mode 选项、`reduce-overhead` 与 CUDAGraph Trees、AOTInductor 等主题；[Triton language and compiler documentation](source:triton-docs)（2025，官方文档）提供 Inductor GPU 后端所依赖的 Triton 编译与 autotune 背景。这些是官方文档而非同行评议论文，具体行为与默认值随 PyTorch 版本变化。

当前活跃的开放问题包括：**动态形状与编译缓存的自动管理**（默认自动动态、分桶、`mark_dynamic` 与缓存上限仍需人工调参，如何按形状分布自动决定特化粒度）；**图断裂的静态检测与自动改写**；**CUDA Graph 与动态推理的兼容**（连续批处理、paged KV 与变长序列使每步地址和形状变化，与固定地址约束存在结构性矛盾）；**编译时间与生成内核质量**（`max-autotune` 搜索成本、Inductor 融合/布局启发式与手写 CUDA/CUTLASS/Triton 内核的差距）。这些问题跨越 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)、[Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen) 与 [自动化内核生成与优化](topic:sys.hw.autokernel)。

## 自测与面试追问

以下 3 题用于自测，并非企业真题。

**1. 概念：`torch.compile` 的默认管线和各阶段职责是什么？** Dynamo 在字节码层捕获可追踪张量操作并生成 FX 图、记录守卫；AOTAutograd 提前追踪前向与反向、构造联合图并函数化分区（含保存/重算决策）；Inductor 把图降为循环/缓冲区 IR，调度融合与布局，生成 Triton/C++ 内核或调用外部库；守卫在运行时决定是否复用；`mode="reduce-overhead"` 等选项在 Inductor 之上启用 CUDA Graph 或自动调优。

**2. 计算：某形状静态编译 1.2 s，动态内核每步慢 0.8 ms。该形状出现多少次后静态特化才划算？若模型有 32 种形状、每种出现 2,000 次，默认 `cache_size_limit=8` 会带来什么问题？** 盈亏平衡为 $n^*=1.2/0.0008=1{,}500$ 次；每种 2,000 次时单看每个形状静态特化应有净收益，但默认上限 8 意味着前 8 个形状之后不再尝试新编译，剩余形状可能回退 eager。应权衡是否提高上限、改 `dynamic=True`/`mark_dynamic`，或对形状分桶。

**3. 设计：小 batch decode 服务希望降低延迟；何时值得用 `mode="reduce-overhead"`？何时用 `max-autotune` 或手写内核？** 当每步设备计算短、内核数量多、启动开销占比高，且形状与地址固定、没有 `.item()`/主机同步、不需要图内任意控制流时，`reduce-overhead` 收益最大；但要预留 CUDA Graph 显存并接受捕获失败的可能。模型结构稳定、可离线花时间调优时，可在热点矩阵乘/卷积上用 `max-autotune`，但要评估编译时间与版本升级后的缓存失效。若算子不适合 Inductor（复杂融合、特殊布局、动态不规则），再考虑 Triton 或 CUDA 手写内核。

## 参考资料

- [torch.compile documentation](source:pytorch-compiler-docs)：官方文档（一手，2026）；`torch.compile` 接口与 mode、TorchDynamo 图断裂与重编译、动态形状、守卫开销、CUDAGraph Trees、AOTInductor 等。
- [Triton language and compiler documentation](source:triton-docs)：官方文档（一手，2025）；Inductor GPU 后端所用的 Triton 编译与 autotune 机制。

## 覆盖检查与边界

本单元覆盖 `sys.hw.compilers.torch` 的全部要点：TorchDynamo 在字节码层捕获无副作用子图、图断裂处回退 eager；AOTAutograd 提前追踪前向与反向、联合优化激活与重计算；TorchInductor 生成 Triton GPU 内核与 C++ CPU 内核并支持融合与布局选择；动态形状通过符号形状与守卫机制处理，首次编译有开销，`mode="reduce-overhead"` 可捕获 CUDA Graph 但受固定地址与动态形状约束。

边界：通用 IR 与 pass 见 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)；XLA/HLO/GSPMD/Pallas/PJRT 见 [XLA 与静态编译](unit:sys.hw.compilers.xla)；TVM 调度与 MetaSchedule 见 [TVM、调度与异构后端](unit:sys.hw.compilers.tvm)；Triton 代码生成与自动调优见 [Inductor/Triton 代码生成与自动调优](unit:sys.hw.compilers.codegen)。内核级实现属于 [GPU 编程与算子](topic:sys.hw.kernels)，训练显存管理见 [显存管理与重计算](topic:sys.train.memory)。
