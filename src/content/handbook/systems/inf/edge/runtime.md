---
uid: sys.inf.edge.runtime
kind: unit
title: "端侧运行时与硬件适配"
description: "从 GGUF 打包与 ggml 计算图出发，比较 llama.cpp、MLC-LLM、WebLLM、ExecuTorch 与 ONNX Runtime GenAI 的后端、算子覆盖与回退，并给出端侧批量与 LoRA 热更新的工程边界。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一份 7B 权重，要在 x86 笔记本、Apple Silicon、Android 手机、嵌入式 NPU 与浏览器里跑起来，面对的运行时环境完全不同：桌面有完整的 Python 与 PyTorch，手机要控制安装包体积与冷启动时间，浏览器没有本地文件系统与 CUDA，边缘 NPU 只暴露有限的算子集合。把 PyTorch 这样的训练框架整套搬到端侧，会带来数百 MB 的运行库、较长的导入与初始化时间、难以控制的临时内存，以及每个设备厂商各自的后端适配；而端侧用户真正关心的是**首 token 多快、每秒多少 token、占多少存储、怎么更新模型与适配器**。

端侧运行时的核心工作可以拆成四件事：把权重和量化参数装进一个自描述的文件（GGUF、`.pte`、ONNX 等）；用尽量轻的计算图执行逐 token 的 decode，避免每层都经过重型框架调度；把算子划分到 NPU/GPU/CPU 中真正支持它的后端，并在不支持时安全回退；管理 KV cache、模型版本与 LoRA 适配器的加载和切换。最近几年，llama.cpp 的 GGUF 与 ggml 图、MLC-LLM 的 TVM 多后端编译、WebLLM 的浏览器 WebGPU 路径、ExecuTorch 的 PyTorch 端侧导出，以及 ONNX Runtime GenAI 的生成式 API，分别覆盖了桌面/移动/浏览器/边缘 NPU 的不同角落。

学完本单元，你应能：

1. 解释 GGUF 的文件结构、量化块的比特账（如 Q4_0 的 4.5 bit/权重）与 llama.cpp 的后端矩阵。
2. 说明 ggml 这类轻量计算图为什么能减少启动与调度开销，以及 mmap 加载的收益与换页风险。
3. 推导端侧小批量下连续批处理的吞吐—延迟关系，解释为什么单用户设备收益有限、边缘多用户服务则不同。
4. 比较 llama.cpp、MLC-LLM、WebLLM、ExecuTorch 与 ONNX Runtime GenAI 的格式、后端、优势与算子覆盖风险。
5. 设计模型更新与 LoRA 热插拔的最小流程，说明签名校验、版本兼容、KV 失效与存储预算。

## 先修、直觉与适用边界

先修是 [计算图与编译器](topic:sys.hw.compilers)（尤其 [TVM、调度与异构后端](unit:sys.hw.compilers.tvm) 与 [计算图、IR 与 pass 管线](unit:sys.hw.compilers.ir)）、[存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)（mmap、页缓存与存储带宽），以及 [资源约束与模型压缩](unit:sys.inf.edge.constraints)（量化与内存账本）。本单元不重新推导量化误差，而关注“格式—运行时—后端—更新”的工程链条。

直觉图像：GGUF 像一个自描述的集装箱，箱门写着模型架构、层数、量化类型、词表与每个张量的名字、形状、类型和偏移；ggml 是小型流水线，把张量运算排成静态图；后端是不同工厂的机器，CPU 用 SIMD、Apple 用 Metal、NVIDIA 用 CUDA、Web 用 WebGPU；运行时是调度员，决定哪道工序在哪台机器做、做不了的回退到哪、KV 草稿本放在哪。mlc-llm 更接近“提前按目标机器编译好专用产线”；ExecuTorch 是“从 PyTorch 图导出后分区交给不同 delegate”；WebLLM 是“在浏览器沙箱里用 WebGPU 拼一条产线”；ONNX Runtime GenAI 是“以 ONNX 模型为中心，配上 tokenizer 与生成循环，再选执行提供者”。

直觉的三个边界：第一，**格式不只影响文件大小**，它决定反量化 kernel 的布局、对齐与后端支持；第二，**“支持这个算子”不等于“快”**，一个不支持的高代价算子会把整层拉回 CPU 并触发同步；第三，**运行时不只是推理**，模型下载、签名校验、LoRA 适配器、KV 失效与版本回滚都是端侧上线的一部分。

本单元只讲端侧运行时与硬件适配；内存、功耗与量化选择归 [资源约束与模型压缩](unit:sys.inf.edge.constraints)，模型大于内存时的层/专家 offload 归 [Offload 与内存层级](unit:sys.inf.edge.offload)，端云路由与隐私归 [端云协同与隐私](unit:sys.inf.edge.cloud)，量化算法原理归 [量化与压缩](topic:sys.inf.quant)。

## 定义、符号与运行时假设

**定义（GGUF）**：GGUF 是 llama.cpp/ggml 生态使用的单文件模型格式，包含文件头（magic 与版本）、元数据键值对（模型架构、超参数、tokenizer 词表等）、张量信息表（名称、维度、类型、偏移）与对齐后的张量数据；量化张量以块为单位打包权重与缩放/最小值等参数，运行时无需外部配置文件即可加载。**定义（ggml 计算图）**：ggml 是 llama.cpp 使用的张量库，计算图由张量节点与算子节点构成，在推理前构建并被后端执行；它不依赖 Python 解释器，内存由运行时统一分配。**定义（算子覆盖与回退）**：算子覆盖指模型图中由目标后端原生执行的节点比例；按节点数与按 FLOPs 计算可能差很多。回退是把不支持的节点分配到 CPU 或参考实现，代价包括 CPU 计算与跨后端拷贝/同步。**定义（LoRA 适配器）**：在基座权重 $W$ 上叠加低秩增量 $\Delta W = B A$，其中 $B\in\mathbb{R}^{d_{\text{out}}\times r}$、$A\in\mathbb{R}^{r\times d_{\text{in}}}$，实际输出权重为 $W' = W + \frac{\alpha}{r}BA$；$r$ 远小于 $d$，因此适配器只占少量存储，可在基座不变时热插拔。

**符号**：$M_{\text{file}}$ 为模型文件大小，$M_w$ 为权重内存，$m_k$ 为每 token KV 字节数，$n$ 为上下文，$b$ 为批大小，$B_{\text{storage}}$ 为存储带宽，$B_{\text{eff}}$ 为内存有效带宽，$T_{\text{start}}$ 为冷启动延迟，$T_{\text{step}}$ 为每 token 步时间，$\text{COV}$ 为算子覆盖率。

**运行时假设**：下文的计时与内存示例取 7B 稠密模型（$L=32$、$H_{kv}=8$、$d=128$、FP16 KV，每 token KV 为 128 KiB）、8 GB 可用内存、存储顺序读 2.5 GB/s（UFS 级假设）、内存有效带宽 40 GB/s。具体设备请替换为实测值；不同运行的量化格式、后端与版本会改变结果。

## 推导：格式比特账、启动开销、批处理与算子回退

### 1. 量化块的比特账

GGUF 中常见的 Q4_0 以 32 个权重为一块：4-bit 数据占 $32\times4/8=16$ B，另有一个 FP16 缩放因子 2 B，共 18 B，即

$$
\text{bpw}_{\text{Q4\_0}} = \frac{18\times8}{32}=4.5\ \text{bit/weight}.
$$

Q8_0 同样是 32 个权重一块：数据 32 B 加缩放 2 B 得 34 B，即

$$
\text{bpw}_{\text{Q8\_0}} = \frac{34\times8}{32}=8.5\ \text{bit/weight}.
$$

K-quant 使用 256 权重的超级块与 32 权重的子块，scale 与 min 用量化后的低位宽表示，并在部分张量上混合更高比特（如 Q4_K_M 对部分张量用 Q6_K）；按 4.85 bit/weight 估算较常见。于是 7B 模型的文件/权重内存约为：

- Q4_0：$7\times10^9\times4.5/8=3.94$ GB；
- Q4_K_M：$7\times10^9\times4.85/8=4.24$ GB；
- Q8_0：$7\times10^9\times8.5/8=7.44$ GB。

加上 4K KV（0.537 GB）与运行时 0.4 GB，Q8_0 已达 $8.38$ GB，超过 8 GB 预算；Q4_K_M 约 $5.18$ GB，留有余量。这个账说明：**格式的 bpw 与 KV/运行时一起决定可行性**，不能只比较“4-bit 比 8-bit 小一半”。

### 2. 启动、加载与 mmap

冷启动延迟可写成

$$
T_{\text{start}} = T_{\text{read}} + T_{\text{init}} + T_{\text{warmup}},
\qquad
T_{\text{read}} = \frac{M_{\text{file}}}{B_{\text{storage}}}.
$$

若把 4.24 GB 的 Q4_K_M 文件从 2.5 GB/s 的存储完整读入，仅 $T_{\text{read}}=4.24/2.5=1.70$ s；加载后还要初始化图、KV 缓冲区、分词器，首次前向还可能触发 kernel 编译/缓存预热。mmap 的收益是**不预先复制整份文件**：页按需从文件映射到进程地址空间，首次访问触发缺页，之后留在页缓存；它减少了启动时的峰值内存副本，也能在多个进程间共享只读页。代价是：

- 如果工作集（权重 + KV + 激活）超过可用内存/页缓存，权重页会被反复换出，每个 token 都要从存储重读；按示例，$4.24/2.5=1.70$ s/token，约 0.59 tok/s，远低于带宽下界。
- mmap 页的首次触碰会带来缺页延迟；如果启动时预取策略不好，首 token 延迟会变差。
- 模型文件更新或截断时，映射的页可能与新文件不一致；更新必须用原子替换与显式失效，不能原地改写。

### 3. 轻量计算图与调度开销

每 token 的时间可拆成

$$
t_{\text{tok}} = t_{\text{dispatch}} + t_{\text{kernel}} + t_{\text{mem}}.
$$

在训练框架里，每个算子都要经过 Python/运行时调度、形状检查与内存分配；若单 token 有约 640 个节点（32 层 × 每层约 20 个算子），每节点调度开销 20 µs，则 $t_{\text{dispatch}}\approx 12.8$ ms；对比一个 100 ms 的 token，调度就占约 13%。ggml 这类 C/C++ 静态图在构建时完成节点与缓冲规划，执行时只做必要的 kernel 启动，能把调度开销压到更低，启动时也无需导入完整框架。边界是：图需要针对序列长度/批大小构建或复用；动态形状、动态批与每层不同的量化 kernel 可能引入额外开销；后端切换（如 CPU→GPU）仍需要同步与拷贝。

### 4. 端侧小批量与连续批处理

设每步有 $b$ 条序列共享一次权重读取，每条序列的 KV 读取约为 $n m_k$，则

$$
T_{\text{step}}(b) \approx \frac{M_w + b\,n\,m_k + M_{\text{act}}}{B_{\text{eff}}},
\qquad
\text{总吞吐} \approx \frac{b}{T_{\text{step}}(b)},
\qquad
\text{单流间隔} \approx T_{\text{step}}(b).
$$

分母中的 $M_w$ 被 $b$ 条序列摊薄，$b n m_k$ 则随 $b$ 线性增长；因此批处理能提升总吞吐，但单流间隔会变长、KV 内存也会增长。端侧设备通常只有一个用户、一条流，$b=1$，连续批处理没有可组的请求；只有边缘服务器或多应用共享设备时（如车载多屏、家庭网关、商店终端）才可能从 $b>1$ 中获益，而且必须先确认内存、延迟与散热预算。服务器上的连续批处理讨论见 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)。

### 5. 算子覆盖、回退与数据搬运

设第 $i$ 个节点的目标后端时间为 $t_i^{\text{target}}$，回退到 CPU 的时间为 $t_j^{\text{fallback}}$，跨后端搬运/同步时间为 $t_k^{\text{copy}}$，则

$$
T = \sum_i t_i^{\text{target}} + \sum_j t_j^{\text{fallback}} + \sum_k t_k^{\text{copy}}.
$$

若 5% 的 FLOPs 回退到慢 10 倍的 CPU，理想情况下 $T/T_0 = 0.95+0.05\times10=1.45$，即慢 45%；若回退节点分散在每层，每次回退都可能引入同步、布局转换与内存拷贝，损失更大。**按 FLOPs 的覆盖率**比按节点数更有代表性；同时要检查回退是否在关键路径、是否每层反复发生、是否触发 KV 布局重排。量化格式也会影响覆盖：某些后端支持 FP16 注意力但未必支持 4-bit 分组反量化、GQA 的 KV 拼接或动态形状的 decode。

### 6. LoRA 适配器的大小与热插拔条件

对一个目标矩阵，适配器参数量为 $r(d_{\text{in}}+d_{\text{out}})$。以 Llama-2-7B 风格配置为例：$d=4096$、$d_{\text{ff}}=11008$（与 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora) 一致）、每层 32 层、$r=16$、适配 q/k/v/o 与 gate/up/down 七个投影，并以 FP16 存储（每个权重 2 字节）：

$$
P_{\text{adapter}} = 16\times32\times\left[4(4096+4096)+2(4096+11008)+(11008+4096)\right]
= 16\times32\times78{,}080 = 39{,}976{,}960,
$$

$$
M_{\text{adapter}}=P_{\text{adapter}}\times2\ \text{B}\approx79{,}953{,}920\ \text{B}\approx80.0\ \text{MB}.
$$

10 个适配器约 800 MB（0.75 GiB，约为 7B BF16 基座权重 14 GB 的 5.7%）。热插拔不只是把文件拷进来：基座版本、tokenizer、量化格式与适配器必须匹配；适配器文件要校验哈希/签名；切换时要么把增量合并进权重（需要额外计算与空间，且影响其他用户），要么在 kernel 中按测读入（需要运行时支持）；模型行为变化后旧 KV cache 不能继续复用，必须按模型/适配器版本失效或分命名空间；更新要原子替换并支持回滚。若设备同时缓存多个适配器，还要为它们预留存储与加载时间。

## 机制与流程：GGUF 加载、图划分与后端分发

llama.cpp 的典型路径是：读取 GGUF 元数据确定架构与量化类型 → 通过 mmap 或缓冲加载张量 → 按 GGUF 中的层与算子构建 ggml 计算图（prefill 图与 decode 图）→ 为每个节点选择 CPU/GPU/Metal/CUDA 等后端 → 执行图并维护 KV cache → 采样与流式输出。执行前通常会把尽量多的层放到可用 GPU（由用户设置 `-ngl` 或运行时策略），其余留在 CPU；当后端缺少某个算子或量化类型时，图在构建或执行阶段需要回退。

MLC-LLM 走的是编译路线：用 TVM 的模型定义与调度，把模型针对目标 GPU/浏览器编译成可执行产物与 kernel，运行时加载编译产物并执行 prefill/decode。MLC-LLM 提供多后端（Metal、CUDA、Vulkan、WebGPU 等）与移动端部署，WebLLM 则用 MLC-LLM/TVM 生成的 WebGPU kernel 在浏览器内运行，并通过 JavaScript API 暴露生成循环。由于编译目标与运行时分离，部署前需要针对设备家族准备产物；新模型/新算子需要重新编译并验证。

ExecuTorch 从 PyTorch 侧工作：用 `torch.export` 导出模型，经 lowering 生成 `.pte` 文件，运行时用 C++ 执行器加载；它提供内存规划、可选内核库与多种后端/delegate（如 XNNPACK、Core ML、Qualcomm AI Engine、MediaTek、Arm Ethos-U、Vulkan、WebGPU 等），把导出时无法由主后端执行的子图委托给特定后端或 CPU。ONNX Runtime GenAI 以 ONNX 模型为中心，提供 tokenizer、模型会话与生成循环（含采样/搜索与 LoRA 适配器支持），通过执行提供者（Execution Provider）把算子映射到 CUDA、TensorRT、DirectML、QNN、OpenVINO、WebGPU 或 CPU。两者的共同点是：先导出为静态/分区图，再由运行时按 delegate/EP 做算子绑定；差异在于 PyTorch 原生生态与 ONNX 生态、以及各自支持的模型/后端矩阵。

```text
输入: 模型文件 (GGUF/ONNX/.pte), tokenizer, prompt token, 后端列表, 内存预算 C
输出: 生成 token 流与统计 (首 token 延迟, 每 token 延迟, 覆盖率)
1 校验文件哈希/签名与模型元数据 (架构, 量化类型, 词表, 版本)
2 加载/映射权重, 分配 KV 缓冲与运行时内存池
3 构造 prefill 图: embedding -> 各层 attention/FFN -> lm_head
4 对每个节点尝试绑定目标后端: 若算子/形状/量化类型受支持则绑定,
  否则绑定 CPU 回退; 记录回退节点与估算搬运代价
5 执行 prefill, 采样首 token
6 for decode 步 until EOS or max_len:
7     构造/复用单 token decode 图, 追加 KV
8     按同样划分执行各层; 若后端切换则同步/拷贝
9     采样下一个 token 并流式返回
10 若收到基座或适配器更新:
11     校验新文件与基座/tokenizer 版本 -> 预加载 -> 使旧 KV 失效 ->
       原子切换 -> 保留回滚版本
12 输出覆盖统计与延迟分解 (dispatch/kernel/mem/fallback)
```

图划分的复杂度为 $O(V+E)$（$V$ 为节点数、$E$ 为边数）；每 token 执行与层数、算子数线性相关；KV 占用随 $n$ 线性增长。失效条件：某后端不支持关键算子导致整块回退；动态形状使预编译产物无法复用；多后端边界产生布局转换与同步；mmap 工作集超过页缓存；适配器与基座版本不匹配；更新时旧 KV 未失效导致输出异常。

## 手算示例：Q4_K_M 内存、加载、并发与 LoRA 适配器

沿用假设：7B、$L=32$、$H_{kv}=8$、$d=128$、FP16 KV（每 token 128 KiB）、8 GB 可用内存、存储 2.5 GB/s、内存有效带宽 40 GB/s。

**第一步：格式与内存。** Q4_0 为 3.94 GB，Q4_K_M 约 4.24 GB，Q8_0 为 7.44 GB。以 Q4_K_M 加上 4K KV（0.537 GB）与运行时/激活 0.4 GB：

$$
M_{\text{total}}=4.24+0.537+0.40=5.18\ \text{GB},
$$

8 GB 设备可行；Q8_0 则为 $7.44+0.537+0.40=8.38$ GB，超过预算。若上下文升到 32K，Q4_K_M 也要 $4.24+4.295+0.40=8.94$ GB，放不下；这说明运行时选型必须和上下文上限一起定。

**第二步：加载与 mmap 风险。** 完整读入 4.24 GB 需要 $4.24/2.5=1.70$ s。若设备可用内存不足以容纳工作集，权重页在页缓存中反复进出，每 token 至少 $4.24/2.5=1.70$ s（约 0.59 tok/s）；若权重能稳定驻留，decode 时间回到带宽下界。mmap 不消除这个风险，只是把“启动时一次读”变成“运行时按页读”。

**第三步：小批量 batch 的账。** 取 2K 上下文，每序列 KV 为 $2048\times131{,}072=268.4$ MB。以 Q4_K_M 4.24 GB、$M_{\text{act}}=0.1$ GB、$B_{\text{eff}}=40$ GB/s：

- $b=1$：读取 $4.24+0.268+0.1=4.61$ GB，$T_{\text{step}}=0.115$ s，约 8.7 tok/s；内存 $4.24+0.268+0.4=4.91$ GB。
- $b=4$：读取 $4.24+4\times0.268+0.1=5.41$ GB，$T_{\text{step}}=0.135$ s，总吞吐约 29.6 tok/s，单流约 7.4 tok/s；内存 $4.24+1.074+0.4=5.71$ GB。

从 $b=1$ 到 $b=4$，总吞吐提高到约 3.4 倍，但单流每 token 间隔从 115 ms 增到 135 ms，内存多 0.8 GB。端侧单用户没有 4 条并发流可组；边缘多用户服务才可能用上这部分吞吐，且要接受单流变慢。

**第四步：调度开销。** 若框架路径每个 token 有 640 个节点、每节点调度 20 µs，则 $t_{\text{dispatch}}=12.8$ ms；对比上一步 115 ms 的 token 时间约占 11%。轻量图把调度压到 C/C++ 层可以回收这部分，但会把复杂度转移到后端与 kernel 覆盖。

**第五步：回退代价。** 若 5% 的 FLOPs 在 CPU 上慢 10 倍，$T/T_0=0.95+0.05\times10=1.45$，token 从 115 ms 变为约 167 ms；若每次回退还带一次同步/拷贝，可能更差。因此“后端支持大部分算子”不等于“接近全速”。

**第六步：LoRA 适配器。** 按前文公式，$d=4096$、$d_{\text{ff}}=11008$、$r=16$、7 个投影、32 层、FP16 的适配器约 80.0 MB；10 个约 800 MB。若基座 4.24 GB、4K KV 0.537 GB、运行时 0.4 GB，加 10 个适配器共 $5.18+0.80=5.98$ GB，8 GB 设备可缓存；若上下文升到 32K，则 $8.94+0.80=9.74$ GB，放不下。热插拔若还要保留旧版本做回滚，需再留一份适配器空间，并在切换时使旧 KV 失效。

## 变体、比较与权衡

| 运行时/路径 | 模型格式与工作方式 | 主要后端 | 典型设备 | 优势 | 主要限制与风险 |
| --- | --- | --- | --- | --- | --- |
| llama.cpp / ggml | GGUF 单文件 + mmap；轻量 C/C++ 图 | CPU SIMD、Metal、CUDA、Vulkan、HIP/SYCL 等 | PC、Mac、Android/iOS、边缘盒 | 量化格式丰富、依赖少、启动快、`-ngl` 层 offload | 后端/算子矩阵需自行验证；更新与签名校验需额外机制；多用户批处理能力有限 |
| MLC-LLM | TVM 编译模型为多后端可执行产物 | Metal、CUDA、Vulkan、WebGPU、移动端后端 | 桌面、移动、浏览器（配合 WebLLM） | 编译优化与跨后端复用；支持量化与移动部署 | 需编译/产物管理；新模型与新算子依赖 TVM 调度；后端行为随版本变化 |
| WebLLM | JavaScript/TypeScript + WebGPU + WASM | WebGPU（由 MLC/TVM 生成 kernel） | 浏览器 | 零安装、本地推理、隐私友好；OpenAI 风格 API | 浏览器内存/特性/驱动差异；模型需下载与缓存；论文评测最多保留约 80% 原生性能 |
| ExecuTorch | PyTorch 导出为 `.pte`，AOT lowering | XNNPACK、Core ML、Qualcomm AI Engine、MediaTek、Arm Ethos-U、Vulkan、WebGPU 等 delegate | Android/iOS、嵌入式、边缘 NPU | 复用 PyTorch 生态、内存规划、可委托 NPU | 导出与算子覆盖约束；LLM 动态形状/量化支持随版本；需按设备编译与验证 |
| ONNX Runtime GenAI | ONNX 模型 + 生成 API（tokenizer/model/generator） | CUDA、TensorRT、DirectML、QNN、OpenVINO、WebGPU、CPU 等 EP | Windows/Linux/macOS、Android/iOS、Snapdragon 等 | EP 选择多、跨语言 API、支持采样与 LoRA 适配器 | 依赖 ONNX 导出质量；各 EP 能力不一致；长上下文/动态形状需逐 EP 验证 |

## 常见误区、反例与失效条件

1. **误区：“端侧运行时只有 llama.cpp，选它就不会错。”** llama.cpp 的 GGUF 与量化生态很强，但浏览器无本地 CUDA，移动 NPU 需要厂商 delegate，PyTorch 模型可能需要 ExecuTorch；MLC-LLM 面向编译式多后端，ONNX Runtime GenAI 面向 ONNX 生态。应按设备后端、模型来源与更新需求选型，并准备回退路径。

2. **误区：“GGUF 只是把权重换了个容器，量化格式不影响速度。”** Q4_0（4.5 bpw）、Q4_K_M（约 4.85 bpw）、Q8_0（8.5 bpw）的内存不同，反量化 kernel 的布局与后端支持也不同；某些 IQ 量化需要 imatrix 校准，且在部分后端上更慢。格式影响加载、内存、kernel 与精度，不只是文件扩展名。

3. **误区：“continuous batching 在端侧总能提升体验。”** 批处理摊薄的是权重读取，但单流间隔随 $b$ 增长、KV 内存随 $b$ 线性增加；手机单用户场景没有多条请求可组，强行批量只会让单流变慢并多占内存。它主要在边缘多用户服务有意义，并且要和 SLO、内存与散热预算一起评估。

4. **误区：“WebGPU 写一次就能在所有浏览器上接近原生性能。”** [WebLLM](source:webllm-2024) 的评测在特定设备与配置下最多保留约 80% 原生性能；浏览器的 WebGPU 功能（如 shader-f16、存储缓冲上限）、驱动版本、内存配额与模型下载/缓存都会造成差异。浏览器沙箱还带来额外的安全与缓存约束。

5. **误区：“算子覆盖率高就接近全速。”** 5% 的 FLOPs 回退到慢 10 倍的 CPU 会使时间变为 1.45 倍；若回退在每层关键路径、需要同步或改变 KV 布局，损失更大。要按 FLOPs 看覆盖率，并实测回退路径的时间，而不是只看支持列表。

6. **误区：“LoRA 热插拔只是把适配器文件拷到设备。”** 还需要基座/tokenizer/量化格式的版本匹配、哈希或签名校验、适配器加载或合并的内核支持、旧 KV cache 的失效/命名空间隔离、原子切换与回滚空间。若基座被量化，适配器与量化层的兼容性还需验证；否则“切换成功”可能表现为输出异常。

7. **误区：“ExecuTorch/ONNX Runtime GenAI 就是云端框架缩小版。”** 它们是 AOT/导出的端侧运行时：依赖静态内存规划、delegate/EP 与有限的算子集合，动态形状、长上下文与量化 LLM 的支持需要逐版本、逐设备验证。把云端能跑的图直接导出，可能因为算子或形状不受支持而回退或失败。

**其他失效条件**：模型文件被截断或签名不匹配；mmap 工作集超过页缓存；NPU 驱动与运行时版本不兼容；后端切换导致 tensor 布局转换与同步；LoRA 与基座版本错配；更新时旧 KV 未失效；内存池按最大上下文预留导致并发下降；浏览器缓存配额不足导致模型重复下载；多进程共享模型时页缓存与带宽争用。

## 2024 年后的前沿与开放问题

**浏览器与移动多后端。** [WebLLM](source:webllm-2024)（预印本，2024）用 WebGPU 与 WebAssembly，借助 MLC-LLM/TVM 生成 WebGPU kernel，在浏览器内提供本地推理与 OpenAI 风格 API；论文报告在相同设备上最多保留约 80% 原生性能（特定模型与配置，仍有提升空间）。[MLC-LLM](source:mlc-llm-repo)（开源项目，2025）以 TVM 编译为核心，覆盖 Metal、CUDA、Vulkan、WebGPU 与移动端等多后端，用于桌面、移动与浏览器部署。

**PyTorch 与 ONNX 的端侧路径。** [ExecuTorch 文档](source:executorch-docs)（官方文档，2025）给出 `.pte` 导出、内存规划与多 delegate（XNNPACK、Core ML、Qualcomm AI Engine、MediaTek、Arm Ethos-U、Vulkan、WebGPU 等）的端侧运行时；[ONNX Runtime GenAI 文档](source:onnxruntime-genai-docs)（官方文档，2025）提供 tokenizer、模型、生成循环与执行提供者，并支持 LoRA 适配器。两者都在向“LLM 端侧部署 + NPU 委托”演进，但算子覆盖、动态形状与量化支持仍随版本和 EP 变化。

**GGUF 与端侧量化运行时。** [llama.cpp](source:llama-cpp-repo)（开源项目，一手，2025）持续扩展 GGUF 的量化类型与后端（CPU SIMD、Metal、CUDA 等），并通过 mmap 与层 offload 覆盖 PC/移动单流场景。它的生态优势是模型覆盖与量化格式丰富，工程团队需要在“格式多”和“后端/版本碎片化”之间做验证与回归。

**开放问题**：① 能否为 NPU/GPU/CPU 建立统一的 LLM 算子覆盖与回退标准，并让编译器自动选择最优划分？② 动态形状、长上下文与量化 LLM 在端侧 NPU 上如何避免整图重编译？③ WebGPU 的内存、f16 与多线程能力何时能稳定接近原生？④ LoRA 热插拔与模型更新的安全格式（签名、版本、KV 命名空间）如何跨运行时统一？⑤ 端侧推理的基准如何同时报告冷启动、首 token、每 token、内存、功耗与后端覆盖率，而不是只报单次最快值？⑥ 量化格式、后端与模型架构的兼容性矩阵如何自动验证与回归？

## 自测与面试追问

以下 5 题依次覆盖概念、比特账、启动与并发、以及更新设计，用于自测，并非企业面试原题。

**1. 概念：GGUF 里除了权重还装了什么？为什么这对端侧重要？** GGUF 包含文件头/版本、元数据（架构、超参数、tokenizer 词表等）、张量信息表（名字、维度、类型、偏移）与对齐后的张量数据；量化张量按块打包权重与 scale/min。自描述格式让运行时无需外部配置即可加载，支持 mmap、量化类型识别与跨后端执行；但也意味着格式兼容与元数据校验是启动流程的一部分。

**2. 计算：7B 模型用 Q4_0、Q4_K_M、Q8_0 分别多大？8 GB 设备加 4K KV（0.537 GB）与运行时（0.4 GB）后哪些可行？** Q4_0 为 $7\times10^9\times4.5/8=3.94$ GB；Q4_K_M 按 4.85 bpw 为 4.24 GB；Q8_0 为 7.44 GB。加 KV 与运行时：Q4_0 约 4.88 GB、Q4_K_M 约 5.18 GB、Q8_0 约 8.38 GB；Q8_0 超 8 GB，前两者可行（还需实测）。

**3. 计算：4.24 GB 权重、存储带宽 2.5 GB/s，冷启动读一遍多久？若 mmap 的工作集超出页缓存，每 token 要多久？** 冷启动 $4.24/2.5=1.70$ s；若每 token 都要从存储重读权重，则 $1.70$ s/token，约 0.59 tok/s。这说明 mmap 不消除容量约束，权重必须能驻留或被高效缓存。

**4. 计算：Q4_K_M 权重 4.24 GB、2K 上下文每序列 KV 0.268 GB、内存带宽 40 GB/s。比较 $b=1$ 与 $b=4$ 的吞吐、单流延迟与内存。** $b=1$ 读取约 4.61 GB，$T_{\text{step}}=0.115$ s，约 8.7 tok/s，内存约 4.91 GB；$b=4$ 读取约 5.41 GB，$T_{\text{step}}=0.135$ s，总吞吐约 29.6 tok/s、单流约 7.4 tok/s，内存约 5.71 GB。总吞吐提升约 3.4 倍，但单流慢了约 15%，且多占 0.8 GB。

**5. 设计：需要在 8 GB 设备上支持 10 个可切换 LoRA 适配器（$d=4096$、$r=16$、7 投影、32 层、FP16）、4K 上下文与模型热更新，请给出内存预算与流程。** 基座 Q4_K_M 约 4.24 GB，4K KV 约 0.537 GB，运行时 0.4 GB，10 个适配器约 800 MB，共约 5.98 GB，预算内；还需为回滚保留一个旧适配器/旧基座版本的空间。流程：校验基座与适配器哈希/签名 → 核查 tokenizer、量化格式与版本 → 预加载新适配器 → 将旧 KV 按命名空间失效 → 原子切换 → 验证输出与延迟 → 失败则回滚。若上下文升到 32K 则总内存超过 8 GB，需要 KV 量化、减少适配器缓存或缩短上下文。

## 参考资料

- [llama.cpp repository](source:llama-cpp-repo)：开源项目（一手，2025）；GGUF、量化格式、ggml 图与多后端。
- [MLC-LLM repository](source:mlc-llm-repo)：开源项目（2025）；TVM 编译与多后端端侧部署。
- [WebLLM](source:webllm-2024)：预印本（2024）；浏览器内 WebGPU/WASM 推理引擎与相对原生性能评测。
- [ExecuTorch documentation](source:executorch-docs)：官方文档（2025）；`.pte` 导出、内存规划与多后端 delegate。
- [ONNX Runtime GenAI documentation](source:onnxruntime-genai-docs)：官方文档（2025）；生成 API、执行提供者与 LoRA 适配器。

## 覆盖检查与边界

本单元覆盖简报的 5 个要点：① GGUF 打包权重与量化参数，llama.cpp 支持 CPU SIMD、Metal、CUDA 等后端（GGUF 结构与后端矩阵）；② ggml 等轻量计算图避免重框架开销、启动快依赖少（调度开销、mmap 与启动延迟）；③ 端侧多小批量/单流，continuous batching 收益有限（批处理吞吐—延迟推导与手算）；④ 模型更新与 LoRA 热插拔需考虑存储与签名校验（适配器大小、版本、KV 失效、原子切换）；⑤ MLC-LLM（TVM 多后端）、WebLLM（WebGPU）、ExecuTorch 与 ONNX Runtime GenAI 覆盖移动/浏览器/边缘 NPU，需关注算子覆盖与回退（对比表、回退代价、误区）。

边界：端侧内存、带宽、功耗与量化选择归 [资源约束与模型压缩](unit:sys.inf.edge.constraints)；模型超过内存时的层/专家 offload 归 [Offload 与内存层级](unit:sys.inf.edge.offload)；端云路由、隐私与离线降级归 [端云协同与隐私](unit:sys.inf.edge.cloud)；量化算法原理归 [量化与压缩](topic:sys.inf.quant)；KV 压缩与缓存治理归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；GPU 内核与编译器原理归 [GPU 编程与算子](topic:sys.hw.kernels) 与 [计算图与编译器](topic:sys.hw.compilers)。
