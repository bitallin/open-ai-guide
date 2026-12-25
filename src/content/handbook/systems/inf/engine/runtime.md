---
uid: sys.inf.engine.runtime
kind: unit
title: 执行后端与内核优化
description: "比较 eager、CUDA Graph、torch.compile 与 TensorRT 引擎四类执行后端，解释注意力后端替换、融合与量化内核的收益、条件与选型代价。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 decode 步在 GPU 上真正做矩阵乘与注意力，墙钟时间却常比理论下界多几毫秒。以 32 层、每层 18 次内核启动的 8B 模型为例，每步约 576 次启动；若每次 CPU 提交 6 µs，提交时间约 3.5 ms。对 batch 16、GPU 12 ms 的稳态 decode，其中 40% 暴露就足以让 TPOT 多出约 10%。这些开销来自**执行方式**：逐内核发射、Python 调度、动态形状检查、图重编译与驱动同步。

执行后端就是引擎回答“模型怎么跑”的那一层：直接用 eager 执行、捕获 CUDA Graph 重放、交给 torch.compile 生成融合内核，或构建 TensorRT 引擎/使用 TensorRT-LLM 的 PyTorch 后端。它们在启动开销、编译时间、硬件绑定、动态形状支持与模型覆盖上取舍明显。本单元回答这些后端优化了什么、何时生效、如何与注意力后端和量化内核组合，以及为何这些“更快”结论都有条件。

学完本单元，你应能：

1. 拆出 decode 步的 GPU 执行时间、内核启动时间与可重叠部分，指出后端优化的对象。
2. 比较 eager、CUDA Graph、torch.compile、TensorRT 引擎（含 TRT-LLM PyTorch 后端）的机制、收益与代价。
3. 说明注意力后端（FlashAttention、FlashInfer、PagedAttention 内核、FlashMLA 等）的接口约束与选择依据。
4. 手算启动开销收益、图桶填充损失、编译/构建时间摊销与权重带宽下界。

## 先修与直觉

先读 [引擎分层与请求生命周期](unit:sys.inf.engine.arch)；再读 [KV Cache 与自回归解码](topic:sys.inf.kv) 的 prefill/decode 与分页 KV，以及 [连续批处理与内存管理](topic:sys.inf.batching) 中批组成为何每步变化。内核算法与图捕获机制见 [GPU 编程与算子](topic:sys.hw.kernels) 与 [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels)。

直觉图像是“手工作坊与流水线”。Eager 像每道工序都喊一次工头：GPU 很快，但工头（CPU）点名、核对形状、递工具都要时间，迟早空等。CUDA Graph 把整段工序录成固定流水线：首次对位后按一次启动键跑完，代价是原料位置与批量固定。torch.compile 把相邻工序合并成专用机器，中间产物留在机内（融合、少走 HBM），代价是首次设计耗时、来料尺寸变了可能重做。TensorRT 引擎像定制整厂：效率高，但换厂房（GPU 架构）或改图纸（模型/精度）要重造。

直觉的边界：GPU 提交与执行可重叠，收益取决于 CPU 能否跑到前面；批形状是否稳定取决于连续批处理与到达过程；融合是否有利取决于原算子受限于访存还是寄存器/占用率。同一后端可能在不同 batch 与模型上收益相反，必须按真实配置测量。

## 定义、符号与假设

**定义（执行后端）**：执行模型前向的实现路径，决定算子如何调度、融合、编译与启动：eager、CUDA Graph、torch.compile、TensorRT 引擎、TensorRT-LLM PyTorch 后端。

**定义（注意力后端）**：可替换的注意力执行模块，接收 query、KV 缓存、块表、序列长度与掩码元数据，在头维度、dtype、分页/变长、MLA/稀疏、滑动窗口与架构上支持不同。

**定义（融合与量化内核）**：融合把多个逐元素/归约操作并入一个内核，减少中间写回与启动；量化内核以低比特权重/激活参与矩阵乘并在内核内反量化/缩放（算法与误差见 [量化与压缩](topic:sys.inf.quant)）。

| 符号 | 含义 | 算例约定 |
| --- | --- | --- |
| $N_k$ | 一个 decode 步的内核启动次数 | 576（32 层 × 18） |
| $t_{\mathrm{launch}}$ | 单次提交的 CPU 时间 | 6 µs |
| $T_{\mathrm{gpu}}$ | 本步 GPU 执行时间 | 12 ms |
| $T_{\mathrm{graph}}$ | 图重放与输入拷贝开销 | 0.05 ms |
| $f_{\mathrm{exp}}$ | 启动开销暴露比例 | 0.4 |
| $B, \Delta$ | 真实 batch、图桶步长 | 100、128/112 |
| $T_c, \eta$ | 编译或构建时间、稳态相对吞吐提升 | 60 s、0.08 |
| $R_0, R_1$ | 编译前后稳态吞吐 | tokens/s |

**假设与口径**：手算参数为示意值，不代表具体版本或 GPU 实测。权重带宽下界按权重各读一次、忽略激活/KV/通信计算，$T_{\mathrm{lb}}\ge P b_w/\mathrm{BW}_{\mathrm{eff}}$，只在 batch 小、权重流量主导时接近真实。

## 机制推导：执行路径与优化手段

### 一次模型前向的 CPU 与 GPU 时间线

一个 decode 步的墙钟时间可写为

$$
T_{\mathrm{step}}=T_{\mathrm{gpu}}+f_{\mathrm{exp}}\,T_{\mathrm{launch}},\qquad
T_{\mathrm{launch}}=N_k\,t_{\mathrm{launch}}.
$$

这里把 GPU 工作与 CPU 提交看作两条可重叠的时间线：$f_{\mathrm{exp}}=0$ 表示提交完全被前一步执行掩盖，$f_{\mathrm{exp}}=1$ 表示 GPU 每次等 CPU。Eager 下，Python 逐个调用算子、检查 dtype/shape、分配中间张量并拷贝参数，$t_{\mathrm{launch}}$ 不只是驱动提交，还包括框架调度。batching 增大时 $T_{\mathrm{gpu}}$ 上升、权重读取被摊薄，启动占比可能下降；但小 batch 的 decode 中 $T_{\mathrm{gpu}}$ 只有几毫秒，启动开销就非常显眼。

后端优化有三类目标：减少启动次数（CUDA Graph、融合、整段编译执行）、减少中间访存（融合、片上复用）、减少 CPU 调度（静态调用、C++ 运行时）。它们不改变理论 FLOPs；若收益声称来自“算子更快”而基线、精度或 batch 不同，要先怀疑口径。

### 四类执行后端

**Eager** 最简单、模型覆盖最快、调试最直接，适合新模型验证、数据依赖控制流（MoE 路由、采样、结构化掩码）或形状频繁变化的负载；代价是启动与 Python 开销、缺少融合、中间张量多。引擎通常把它作为图捕获/编译不支持时的回退。

**CUDA Graph** 把一段 GPU 工作及其参数、依赖捕获成图，之后一次重放提交整段工作，CPU 只做少量准备。它适合形状与地址固定、重复执行的稳态 decode：引擎按 batch 桶捕获 decode 图，每步把新输入拷入静态缓冲区（[CUDA Graphs - vLLM](source:vllm-cuda-graph-doc)，2025 官方设计文档）。代价是静态形状（真实 batch 小于桶时填充浪费）、固定缓冲与显存、动态注意力需静态元数据或拆出图外，以及捕获耗时。捕获机制与 piecewise graph 见 [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels)。

**torch.compile** 由 Dynamo 在 Python 层追踪模型得到 FX 图，Inductor 生成融合的 Triton/C++ 内核；无需重写模型即可减少 Python 开销、融合逐元素操作，并可配合图捕获。代价是首次编译、动态形状 guard 与重编译、数据依赖控制流或自定义算子导致 graph break，以及调试复杂；引擎通常提供开关与分段配置（[vLLM V1 博客](source:vllm-v1-blog)，2025 技术博客；[计算图与编译器](topic:sys.hw.compilers) 讲内部）。

**TensorRT 引擎与 TensorRT-LLM**：早期以离线构建 TensorRT 引擎为主，导出模型图、做层融合与内核选择、配置精度/量化，生成与 GPU 架构绑定的序列化引擎，运行时加载执行（[TensorRT-LLM 仓库](source:tensorrt-llm-repo)，2025 一手工程文档）。该路线能为特定模型/精度/GPU 选贴近峰值的实现，但构建耗时、换卡或换模型要重建、覆盖依赖官方。2025 年仓库已提供 PyTorch 后端：用 PyTorch 定义模型并接入专用融合内核、in-flight batching、CUDA Graph 与量化内核，降低适配成本并保留 TensorRT 优化栈（[TensorRT-LLM 仓库](source:tensorrt-llm-repo)；[Quantization - TensorRT LLM](source:trtllm-quant-doc)，2025 官方文档）。SGLang 也支持 torch.compile、图捕获与 FlashInfer 等后端，差异化在前端与 RadixAttention。

### 注意力后端的可替换接口

注意力是形状最多变的部分：查询数随 prefill/decode/chunked prefill 变化，KV 分页且变长，头数与头维度因模型而异，还可能带滑动窗口、MLA 或稀疏索引。引擎把注意力抽象为可替换后端：调度与 KV 管理提供块表、序列长度、槽位映射，后端负责读取分页 KV 并计算。

- **FlashAttention 2/3**：IO 感知分块与在线 softmax，把注意力矩阵留在片上，适合长序列 prefill 与训练；FA-3 面向 Hopper 的异步指令与 FP8（[FlashAttention-3](source:flashattention-3)，2024 预印本，arXiv:2407.08608）。推理的分页/变长布局需额外集成。
- **FlashInfer**：面向推理服务的可定制注意力引擎，支持 paged/ragged KV、可组合掩码与调度、JIT 模板及 MLA/块稀疏路径（[FlashInfer](source:flashinfer)，MLSys 2025 同行评议）。
- **PagedAttention 内核**：引擎自带实现（如 vLLM 的 CUDA/Triton 内核），与自身块表、前缀缓存、chunked prefill 深度耦合，覆盖广但未必是每个形状的极限。
- **FlashMLA/专用内核**：面向 MLA decode 或特定模型，细节见单元 5；**Triton 自定义内核**适合快速适配新形状/硬件。

选择时检查头维度、dtype、架构、分页/变长、滑动窗口/MLA/稀疏、CUDA Graph 与投机 query 长度支持，以及正确性（掩码、RoPE、KV 量化 scale）。引擎提供自动选择与手动覆盖；自动选择失败时可能回退到泛化但更慢的内核，这种静默回退是性能回归的常见来源。

### 算子融合与量化内核

融合的收益是减少 HBM 读写与启动。以 RMSNorm 与残差为例，不融合要读写多份中间张量，融合后留在寄存器/共享内存；QKV 投影可合并成一次 GEMM，RoPE 在投影后原地施加，SwiGLU 在 gate/up 投影的 epilogue 激活相乘，MoE 可做分组 GEMM。代价是寄存器压力更大、可能降低占用率，不同 dtype 或量化 scale 使实现复杂，数值顺序变化可能影响低精度结果，数据依赖分支与变长归约难以融合。融合的字节与数值收益参考 [GPU 编程与算子](topic:sys.hw.kernels)，引擎关注启用条件：通常依赖编译（torch.compile/Inductor）或预置内核（TensorRT-LLM/FlashInfer），模型或精度变化时需重新编译/选择。

量化内核把权重以 INT4/INT8/FP8/FP4 存储，矩阵乘时反量化或直接用低精度 Tensor Core。对权重带宽受限的 decode，字节下界 $T_{\mathrm{lb}}\ge P b_w/\mathrm{BW}_{\mathrm{eff}}$：8B 模型 BF16 约 16 GB，3.35 TB/s 下界约 4.8 ms；INT4 约 4 GB，下界约 1.2 ms，但实际受反量化指令、group scale、激活带宽与内核效率限制。量化算法与精度契约归 [量化与压缩](topic:sys.inf.quant)；引擎要保证格式与内核、并行切分、LoRA/前缀缓存兼容，不支持时明确拒绝而非静默降级。

### 执行路径选择伪代码

```text
输入: 模型 M, 硬件 H, 精度 Q, 批形状集合 S, 部署时长 T
1  估计编译/构建时间 T_c 与稳态收益 eta，比较 T_c/eta 与实例寿命和冷启动预算
2  选注意力后端: 按 head_dim/dtype/arch/分页/MLA/稀疏过滤，检查图捕获支持
3  选执行模式: 小 batch 稳态 → CUDA Graph 桶; 形状稳定 → torch.compile; 固定模型 → TRT 引擎
4  每步: 准备元数据 → 执行/重放 → 采样; 记录启动间隙、重编译与回退
输出: 执行配置与基准报告
```

## 手算示例：启动开销、图捕获摊销与编译时间

**1. 启动开销收益。** 取 $N_k=576$、$t_{\mathrm{launch}}=6$ µs、$T_{\mathrm{gpu}}=12$ ms、$f_{\mathrm{exp}}=0.4$：

$$
T_{\mathrm{launch}}=576\times6\ \mu\text{s}=3.456\ \text{ms},\qquad
T_{\mathrm{eager}}=12+0.4\times3.456=13.382\ \text{ms}.
$$

改用 CUDA Graph，重放与拷贝 0.05 ms，$T_{\mathrm{graph}}=12.05$ ms，降约 9.9%。若 $T_{\mathrm{gpu}}=60$ ms，同样暴露 1.382 ms 只剩约 2.3%（相对 $T_{\mathrm{graph}}$ 为 2.3%）；仍在 $T_{\mathrm{gpu}}=12$ ms 下，若 $f_{\mathrm{exp}}=0.1$，收益降到约 2.4%。所以它在“小 batch、稳态、启动暴露明显”的 decode 上收益大，在 prefill 或大 batch 上收益小。

**2. 图桶填充的反例。** 设真实 batch $B=100$，不用图时 $T_{\mathrm{gpu}}=10$ ms、启动暴露 2 ms，总 12 ms。桶 $\Delta=128$ 时 GPU 工作按 $128/100=1.28$ 放大到 12.8 ms：

$$
T_{\mathrm{graph}}=12.8+0.02=12.82\ \text{ms}>12\ \text{ms},
$$

反而慢 0.82 ms。桶 $\Delta=112$ 时 $11.2+0.02=11.22$ ms，快 0.78 ms（约 6.5%）。净收益条件为

$$
T_{\mathrm{gpu}}\cdot\frac{B_{\mathrm{pad}}}{B}+T_{\mathrm{graph}}<T_{\mathrm{gpu}}+f_{\mathrm{exp}}T_{\mathrm{launch}},\qquad
B_{\mathrm{pad}}=\left\lceil\frac{B}{\Delta}\right\rceil\Delta.
$$

桶越细，填充损失越小，但需捕获的图越多、启动时间与显存越大；引擎因此配置一组常用 batch 桶，而非任意 batch。piecewise CUDA Graph 把动态注意力拆出、只捕获静态线性部分，缓解 prefill 与变长问题（机制见单元 5）。

**3. 编译时间摊销。** 设 torch.compile 编译 $T_c=60$ s，稳态吞吐 $R_0=1000$ tok/s 提升到 $R_1=1080$ tok/s，$\eta=0.08$。运行 $T$ 秒后的净收益为 $\eta R_0T-R_0T_c$，平衡点

$$
T^*=\frac{T_c}{\eta}=\frac{60}{0.08}=750\ \text{s}\ (12.5\ \text{min}).
$$

实例只活 5 分钟则净亏；运行 8 小时净增约 $0.08\times1000\times(28800-750)\approx2.24\times10^6$ token。TensorRT 构建若需 8 分钟、吞吐提升 20%，平衡点 $480/0.2=2400$ s（40 分钟）；频繁扩缩时构建时间变成扩容延迟，需用预构建缓存或常驻实例摊销。

## 对比、变体与权衡

**表 1：执行后端对比**

| 后端 | 机制 | 主要收益 | 主要代价 | 适用场景 |
| --- | --- | --- | --- | --- |
| Eager | 逐算子调用框架内核 | 覆盖快、调试易、动态形状友好 | 启动与 Python 开销、缺少融合 | 新模型验证、动态控制流、回退 |
| CUDA Graph | 捕获静态 GPU 图并重放 | 显著减少启动与 CPU 间隙 | 静态形状与地址、桶填充、捕获开销 | 稳态 decode、小 batch |
| torch.compile | Dynamo 追踪 + Inductor 融合 | 减少 Python 开销、融合逐元素 | 编译与重编译、graph break、调试难 | 结构稳定、可承担首次编译 |
| TensorRT 引擎 | 离线构建序列化 plan | 构建期融合、内核选择、量化贴近 GPU 峰值 | 构建慢、硬件/模型绑定、覆盖有限 | 模型硬件固定、追求极限 |
| TRT-LLM PyTorch 后端 | PyTorch 模型 + 专用内核/图/量化 | 保留开发效率与 TensorRT 内核 | 依赖 NVIDIA 生态、特性随版本 | 快速适配又需 NVIDIA 优化 |

**表 2：常见注意力后端与前提**

| 后端 | 强项 | 关键前提/限制 |
| --- | --- | --- |
| FlashAttention-2/3 | 长序列 prefill 的 IO 感知分块；FA-3 用 Hopper 异步与 FP8 | 需与分页/变长布局集成；FA-3 依赖 Hopper 类架构 |
| FlashInfer | paged/ragged KV、可定制模板、JIT、MLA/块稀疏 | 内核随形状/页大小/头维度生成 |
| PagedAttention / FlashMLA / Triton | 与引擎块表、前缀缓存耦合；MLA decode；快速适配新形状 | 覆盖依赖引擎实现或特定架构；性能依赖手写调度 |


权衡的核心是**优化时机与灵活性**：构建期优化（TensorRT 引擎）在模型、精度、batch 与 GPU 固定时最省运行时开销，但变更要重建与验证；运行期优化（CUDA Graph、torch.compile、可替换注意力后端）能快速跟进新模型，但要处理动态形状、重捕获、回退与多后端兼容。生产系统常分层：eager 兜底，热点模型启用编译与图捕获，特定硬件用专用后端，并用统一基准核对每条路径。

## 常见误区、反例与失效条件

1. **误区：CUDA Graph 一定更快。** 图要求静态形状与地址；连续批处理下真实 batch 每步变化，引擎按桶运行。桶过大时填充浪费可能超过启动节省（B=100、桶=128 的反例中图慢 0.82 ms）；小 batch decode 收益明显，大 batch 或 prefill 收益小；捕获还占启动时间与显存。注意力元数据不能静态化时需拆图或局部捕获。

2. **误区：开启 torch.compile 只有好处。** 首次编译、动态形状 guard 失败与重编译、不支持算子的 graph break、缓存失效都会造成延迟尖峰；某些融合会改变数值顺序或降低占用率。上线前应测“编译后稳态”与“首次请求/扩缩冷启动”两个口径；出问题时关闭编译或分段编译是常用定位手段。

3. **误区：TensorRT-LLM 在所有场景都更快。** 厂商基准常选对自身有利的模型、精度、batch、序列长度与 GPU，且可能排除构建时间或使用预构建引擎；TRT-LLM 对模型覆盖与 NVIDIA 架构绑定更强，vLLM/SGLang 在新模型、多硬件与灵活调度上迭代更快。公平比较须统一权重、tokenizer、精度、并行配置、输入/输出分布、warmup、缓存状态与指标，并把构建/编译计入冷启动。

4. **误区：融合越多越好。** 融合对访存受限的逐元素链收益大，但会提高寄存器压力、降低 occupancy，甚至把可并行操作串行化；涉及量化 scale、不同精度或变长归约时可能更慢或更难验证。应先确认瓶颈是 HBM 流量还是算力/占用率，再用数值对比验证低精度结果。


**失效条件补充**：数据依赖控制流（MoE 路由、停止、结构化掩码）易造成 graph break；batch 形状长尾或抢占频繁时图桶命中率下降；量化 scale 布局不匹配内核时可能回退；多 GPU 并行改变通信与切分，单卡收益不一定推广。

## 2024 年后的前沿与开放问题

2024–2025 年的主线是把“可替换内核 + 图执行 + 编译”做成引擎默认能力。vLLM V1（[V1 博客](source:vllm-v1-blog)，2025 技术博客）把 torch.compile、piecewise CUDA Graph 与统一调度结合；设计文档（[CUDA Graphs - vLLM](source:vllm-cuda-graph-doc)）说明按 batch 桶捕获与注意力静态元数据的取舍。FlashInfer（[FlashInfer](source:flashinfer)，MLSys 2025 同行评议）把 paged/ragged KV 与 JIT 模板做成跨引擎后端。TensorRT-LLM（[TensorRT-LLM 仓库](source:tensorrt-llm-repo)，2025 一手工程文档）在编译引擎之外提供 PyTorch 后端；量化文档（[Quantization - TensorRT LLM](source:trtllm-quant-doc)，2025 官方文档）覆盖 FP8/INT4/INT8 与 AWQ/GPTQ。FlashAttention-3（[FlashAttention-3](source:flashattention-3)，2024 预印本）代表 Hopper 异步与 FP8 方向。

开放问题：① 如何在不重新捕获/重编译的前提下支持动态 batch、chunked prefill、投机解码与变长 query；② 图捕获、编译与注意力元数据如何与分页 KV、前缀缓存、稀疏注意力统一；③ 跨 NVIDIA/AMD/其他加速器的注意力后端如何减少重复实现并保持性能；④ 自动选择后端与内核的决策如何可解释、可复现，避免静默回退；⑤ 编译/构建冷启动如何通过缓存与共享引擎摊销。答案强依赖模型、硬件与版本，是持续工程演进。

## 自测与面试追问

以下 5 题按机制、计算、取舍、摊销与诊断递进，用于自测，并非企业真题。

**1. 概念：CUDA Graph、torch.compile 与 TensorRT 引擎分别减少哪类开销？** CUDA Graph 减少逐内核启动与 CPU 间隙，要求静态形状/地址；torch.compile 减少 Python 调度并通过融合减少中间访存，代价是编译与重编译；TensorRT 引擎在构建期做融合、内核选择与量化，运行时加载 plan，减少运行时决策但绑定硬件/模型。三者可组合，例如编译后的模型再用 CUDA Graph 捕获。

**2. 计算：32 层、每层 18 个内核、每次启动 6 µs，启动暴露 40%，GPU 时间 12 ms。图重放与拷贝 0.05 ms，墙钟降低多少？** $T_{\mathrm{launch}}=576\times6=3.456$ ms，暴露 1.382 ms；eager $12+1.382=13.382$ ms；图 $12.05$ ms；降低 1.332 ms，约 9.9%。若 GPU 时间为 60 ms，则约 2.2%。

**3. 计算：真实 batch 100，GPU 时间与 batch 近似线性（100 时 10 ms），启动暴露 2 ms；桶 128 与桶 112 的图执行是否划算？** 无图 12 ms。桶 128：$12.8+0.02=12.82$ ms，慢 0.82 ms；桶 112：$11.2+0.02=11.22$ ms，快 0.78 ms（6.5%）。桶步长与填充损失必须和启动节省一起算。

**5. 诊断：两个引擎的“吞吐对比”显示 A 是 B 的 2 倍，如何判断是否公平？** 核对模型与权重版本、tokenizer、精度与量化、GPU 型号与数量、并行配置、batch/并发、输入输出长度分布、是否开启图捕获/编译、warmup、是否含排队与冷启动、指标口径与 TTFT/TPOT。缺少这些信息时，差距可能来自精度、batch 或缓存状态，而非执行后端。

## 参考资料

- [NVIDIA TensorRT-LLM repository](source:tensorrt-llm-repo)：2025 一手工程文档与源码；TensorRT 引擎与 PyTorch 后端、in-flight batching、CUDA Graph 与量化。
- [FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving](source:flashinfer)：MLSys 2025 同行评议；可定制推理注意力内核、paged/ragged KV 与调度。
- [vLLM V1: A Major Upgrade to vLLM's Core Architecture](source:vllm-v1-blog)：2025 技术博客；统一调度、torch.compile、piecewise CUDA Graph 与零开销前缀缓存。
- [Quantization - TensorRT LLM](source:trtllm-quant-doc)：2025 官方文档；TensorRT-LLM 的量化格式与内核支持。

## 覆盖检查与边界

本单元覆盖简报四个要点：CUDA Graph 捕获 decode 图减少启动开销且适合稳态批处理；注意力后端可替换（FlashAttention、FlashInfer、PagedAttention、FlashMLA）及接口约束；TensorRT-LLM 从编译引擎到 PyTorch 后端与 in-flight batching、CUDA Graph、量化内核，以及 vLLM/SGLang 的运行时路线；编译时间与硬件绑定、易用性与模型覆盖的权衡。

边界：注意力分块、paged KV 与 split-KV 细节归 [GPU 编程与算子](topic:sys.hw.kernels)；图捕获/piecewise 机制、torch.compile 动态形状约束与 FlashMLA/DeepGEMM 细节归 [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels)；量化算法归 [量化与压缩](topic:sys.inf.quant)；调度与批组成归 [连续批处理与内存管理](topic:sys.inf.batching)；生命周期归 [引擎分层与请求生命周期](unit:sys.inf.engine.arch)；TP/PP/EP 与 PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)；LoRA 与硬件插件归 [模块化与硬件适配](unit:sys.inf.engine.ecosystem)。
