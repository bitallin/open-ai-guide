---
uid: sys.inf.engine.kernels
kind: unit
title: 注意力内核、图捕获与编译
description: "从 IO 感知分块与 decode/MLA/稀疏内核，到 CUDA Graph/piecewise graph 与 torch.compile 的动态形状约束，理解引擎内核选择与图执行如何适配分页 KV 与变长批。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一份权重换一种注意力实现，prefill 可能慢一倍；decode 批从 1 变到 32，最合适的内核与并行方式也会变；连续批处理让每步 token 数与序列长度不同，而 CUDA Graph 要求静态形状；torch.compile 能减少 Python 开销，却会因形状变化重编译。性能上限往往不在“模型能不能算”，而在**内核是否匹配分页 KV、变长序列、连续批处理与当前 GPU 架构，图捕获与编译能否在动态形状下稳定工作**。

本单元从引擎集成视角讨论注意力内核、图捕获与编译：FlashAttention 的 IO 感知分块与 decode 专用内核为何减少 HBM 读写与启动；FlashInfer、FlashMLA、DeepGEMM 各自服务什么形状与模型；CUDA Graph 与 piecewise graph 捕获什么；torch.compile 如何处理动态形状与重编译。在线 softmax、重计算、split-KV 合并与 paged KV 的硬件细节在 [GPU 编程与算子](topic:sys.hw.kernels)，本单元不重推，而关注选择、接口与失效条件。

学完本单元，你应能：

1. 计算 IO 感知分块前后的 HBM 流量，解释 decode 专用内核为何减少读写与启动。
2. 说明 FlashInfer、MLA/稀疏路径及 FlashMLA、DeepGEMM 的定位。
3. 解释 CUDA Graph/piecewise graph 捕获什么、不能捕获什么，以及分页 KV/变长序列约束。
4. 说明 torch.compile 集成时动态形状、guard、graph break 与重编译的代价。
5. 按 batch、序列长度、精度与 GPU 选择内核与图捕获策略，并手算流量与摊销。

## 先修与直觉

先读 [GPU 编程与算子](topic:sys.hw.kernels) 中的 [FlashAttention 与 IO-aware 分块](unit:sys.hw.kernels.flash) 与 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)，理解在线 softmax、paged KV、split-KV 与 Roofline；再读 [执行后端与内核优化](unit:sys.inf.engine.runtime) 了解 CUDA Graph、torch.compile 与 TensorRT 的引擎位置；KV 布局看 [KV Cache 与自回归解码](topic:sys.inf.kv)。

直觉图像是“分页笔记与预制流水线”。Prefill 像一次处理整叠纸：标准注意力先把 $N\times N$ 分数矩阵写回 HBM，再读出做 softmax、写概率、再读去乘 V；IO 感知分块把纸切小块，在片上算完 softmax 统计量就往下走，分数矩阵不再落仓库。Decode 像每步只写一个字却要翻完整本笔记：内核按页读 KV，batch 小时用 split-KV 把笔记拆给多个工人，大时工人已够用就不拆。MLA 把笔记压成潜在编码，FlashMLA 现场展开；DeepGEMM 是 MoE/矩阵乘的 FP8 预制流水线。CUDA Graph 把翻页—计算—写回录成固定流水线；批大小变了只能按桶运行，或把注意力拆出来单独跑（piecewise）。

边界：分块减少 HBM 流量而非 FLOPs；图捕获减少启动与 CPU 开销而非 GPU 计算，要求静态地址、形状与无 CPU 同步；编译会因 guard 失败重编译、因数据依赖分支 graph break。因此“更快”要拆成流量、算力、并行、启动、编译五个维度看。

## 定义、符号与假设

**定义（IO 感知分块）**：按 query/key 块在片上 SRAM 计算注意力，用在线 softmax 维护运行最大值与分母，避免把 $N\times N$ 分数/概率矩阵写回 HBM；结果与标准注意力数学等价（浮点顺序可能不同）。

**定义（decode 专用内核）**：面向每序列少量查询（通常 1 个，投机解码可多个）、读取长历史 KV 的内核；针对分页 KV、变长序列与 GQA/MLA 布局优化，batch 小时用 split-KV 增加 block 数，大时减少拆分。

**定义（CUDA Graph 与 piecewise graph）**：CUDA Graph 把一段 GPU 操作捕获为静态图一次提交；piecewise graph 在注意力等动态算子处切段，只捕获形状静态的线性部分，动态部分 eager 执行。

**定义（图编译）**：torch.compile 等追踪计算图、生成融合内核并缓存；遇到不支持算子或动态形状 guard 失败时退化为重编译、分段或 eager。

| 符号 | 含义 | 算例约定 |
| --- | --- | --- |
| $N, d$ | 序列长度、头维度 | 4096、128 |
| $M$ | query 块 token 数 | 128 |
| $b$ | 每元素字节数 | BF16 为 2 |
| $B, L, n_q, n_{kv}$ | batch、层数、查询头、KV 头 | 32、32、32、8 |
| $S$ | split-KV 切分数 | 16 或 1 |
| $S_{\mathrm{SM}}$ | SM/并行 block 目标 | 132 |
| $T_{\mathrm{capture}}, \eta$ | 捕获时间、稳态相对收益 | 18 s、0.06 |
| $t_{\mathrm{step}}$ | decode 步时间 | 12 ms |

**假设与口径**：手算为示意，不代表具体 GPU/版本实测。HBM 流量按读/写一次 2 字节元素估算，忽略标量、掩码、元数据与 L2 命中；图捕获/编译时间与收益随模型、bucket 数、GPU 与版本变化。

## 机制推导：内核选择、图捕获与编译

### IO 感知分块与 decode 专用内核

标准注意力先算 $S=QK^\top$，把 $S$ 写回 HBM，再读出做 softmax 得 $P$，写回后再读出算 $PV$。不计 Q/K/V/O 与掩码，分数/概率矩阵流量约

$$
B_{\mathrm{std}}\approx 4N^2b.
$$

IO 感知分块把 Q 切成 $N/M$ 块，每块读全部 K、V（各 $Ndb$ 字节），在片上算该块 softmax 统计量与部分输出再合并：

$$
B_{\mathrm{tiled}}\approx \frac{N}{M}\cdot 2Ndb=\frac{2N^2db}{M}.
$$

只要 $d/M$ 足够小，流量就远小于 $4N^2b$，也不再需要 $O(N^2)$ 分数矩阵显存；FLOPs 不变（训练重计算还可能增加）。

Decode 专用内核面对每序列少量查询与长历史 KV：不物化分数矩阵，按页读 KV 算点积、在线 softmax 与加权 V；GQA 下按 KV 头分组，读一次 KV 服务 $g=n_q/n_{kv}$ 个查询头；MLA 下缓存潜在向量，按结构展开或在 query 侧吸收。decode 瓶颈通常是 KV 带宽与 block 并行度：$B\cdot n_{kv}$ 填不满 SM 时用 split-KV 把上下文切 $S$ 段，各段算部分 softmax 统计量与输出再归约。

### FlashInfer、FlashMLA、DeepGEMM 与稀疏注意力

**FlashInfer**（[FlashInfer](source:flashinfer)，MLSys 2025 同行评议）把推理注意力做成可组合接口与模板：KV 可用 paged、ragged 或块稀疏布局；prefill 与 decode 内核分别针对多查询与单查询；页大小、头维度、GQA 组、dtype 通过模板/JIT 特化；调度考虑变长序列与图捕获兼容。

**FlashMLA**（[flashmla-repo](source:flashmla-repo)）是 MLA decode 专用内核，支持变长序列与分页 KV，在 Hopper 上优化：读取压缩的潜在向量 $c_t^{KV}$ 与解耦 RoPE 键 $k_t^R$，结合 query 侧权重吸收输出。**DeepGEMM**（[deepgemm-repo](source:deepgemm-repo)）是 FP8 GEMM 内核库，支持细粒度缩放与 grouped GEMM，服务 MoE 专家矩阵乘等模块。

**稀疏注意力**：DeepSeek-V3.2-Exp 的 DSA 用轻量索引器为每个 query 选 top-$k$ 键值，再对选中块做稀疏注意力；vLLM 适配（[DeepSeek-V3.2-Exp 在 vLLM](source:vllm-deepseek32-blog)，2025 工程博客）需要索引器、稀疏 gather/attention 内核与分页 KV 配合。长上下文下减少读取字节，但增加索引器、top-$k$ 与不规则访问开销，收益依赖选择率与实现。

### CUDA Graph 与 piecewise graph

CUDA Graph 把大量小内核提交合并成一次重放，减少 CPU 调度、驱动提交与 GPU 间隙，适合稳态、静态形状的 decode。捕获要求无 CPU 同步、无动态分配、无数据依赖 host 分支；参数与地址固定，引擎把输入与 `block_tables`/`seq_lens` 元数据放静态缓冲。连续批处理下每步 batch 与 token 数会变，引擎预先捕获一组 batch 桶，每步把真实 batch 填到最小可用桶；padding 的额外计算、桶数量的捕获时间与显存、未命中回退 eager 都是代价。

**piecewise CUDA Graph** 在注意力等形状多变的算子处切段：段内线性层、归一化、MLP 按 token 桶捕获，注意力按 ragged 元数据 eager 执行，输出进入下一段图。这样 prefill、chunked prefill 与混合批也能吃图收益，而不要求整步 token 数固定；代价是识别可捕获段、管理静态缓冲与桶，并保证注意力前后的布局与图边界一致（[vLLM V1 博客](source:vllm-v1-blog)，2025 技术博客；[CUDA Graphs - vLLM](source:vllm-cuda-graph-doc)，2025 官方设计文档）。

### torch.compile 与动态形状约束

torch.compile 在模型层追踪计算图，由 Inductor 融合逐元素算子并生成 Triton/C++ 内核，减少 Python 调度与中间 HBM 流量。与引擎集成的关键问题是**动态形状**：连续批处理让 token 数、序列长度、block table 形状每步变化；Dynamo 为形状/类型/设备设 guard，失效就重新追踪与编译。引擎的应对包括：标出动态维度、按形状桶编译/捕获、把动态注意力拆出编译区间、把自定义算子注册为可追踪 op 以避免 graph break、提供关闭编译的回退。动态形状减少重编译但失去特化；静态形状更快但重编译成本高、缓存膨胀，选择取决于形状分布、实例寿命与编译时间。

含数据依赖控制流（MoE 路由、采样、结构化掩码、动态停止）时，整图会 graph break 或需要专用 op/分段；编译仍可覆盖线性层与 MLP，动态部分留给 eager 或专用内核。编译内核可与图捕获叠加，但要检查地址、workspace 与图静态缓冲是否兼容。

```text
输入: 本步元数据(seq_lens, query_start_loc, block_tables), 模型配置, GPU 架构, 精度
1  判断纯 decode 还是含 prefill/chunked; 选注意力后端(head_dim/dtype/arch/MLA/稀疏)
2  纯 decode 且 batch 命中桶 → 重放整图; 含动态 token → piecewise 或 eager
3  若 torch.compile 开启 → 检查 guard; 失效则重编译或回退
4  记录桶命中率、启动间隙、重编译次数、回退内核与 KV 读取字节
输出: 本步内核与图执行路径、性能计数
```

## 手算示例：IO 流量、batch 形状、MLA 缓存与图摊销

**1. IO 感知分块的流量。** 取 $N=4096$、$d=128$、$b=2$、$M=128$：

$$
B_{\mathrm{std}}\approx4N^2b=4\times(4096)^2\times2=128\ \text{MiB},\qquad
B_{\mathrm{tiled}}\approx\frac{2N^2db}{M}=64\ \text{MiB}.
$$

约省 50% 的分数/概率相关 HBM 流量，并省去 32 MiB 的 $N\times N$ BF16 分数矩阵显存；$d/M$ 越大优势越小。

**2. batch 形状与 split-KV。** 取 $L=32$、$n_q=32$、$n_{kv}=8$、$d=128$、$b=2$、$n=4096$。每序列每层 KV $=2\times8\times128\times2\times4096=16$ MiB，全层 512 MiB/序列。$B=1$ 时 KV 读取 512 MiB、注意力 FLOPs $=4Bnn_qdL=2.15$ GFLOPs；权重读取约 4.8 ms，KV 读取下界约 0.15 ms，主要受权重带宽限制。$B=32$ 时 KV 读取 $32\times512=16$ GiB、FLOPs 约 68.7 GFLOPs，KV 读取下界约 5.1 ms，与权重读取 4.8 ms 同量级。

并行 block 数约 $P=B\cdot n_{kv}\cdot S$：$B=1$ 时 $P=8S$，取 $S=16$ 得 128 blocks 接近 132 SM；$S=1$ 只有 8 blocks，多数 SM 空闲。$B=32$ 时 $B\cdot n_{kv}=256>132$，再拆分只会增加归约开销，通常 $S=1$ 或小值。小 batch 拆分填满 SM，大 batch 拆分增加归约。

**3. MLA 的 KV 字节。** 取 DeepSeek-V3 类配置：$L=61$、压缩秩 $d_c=512$、解耦 RoPE 维 $d_h^R=64$、BF16。每 token 每层 $(512+64)\times2=1{,}152$ B，全层 $K_{\mathrm{MLA}}=61\times1{,}152=70{,}272$ B≈68.6 KiB/token；约为 Llama-3-8B 类 GQA（128 KiB/token）的 53.6%。128K 上下文单序列：MLA 约 $131{,}072\times70{,}272\approx9.21\times10^9$ B $=8.58$ GiB，GQA 约 16 GiB；FP8 KV 时 MLA 约 34.3 KiB/token、4.29 GiB。MLA 省容量与带宽，但需 FlashMLA 等专用内核与权重吸收；DSA 进一步稀疏读取，收益取决于 top-$k$ 选择率与索引器开销。

**4. 图捕获摊销与 piecewise 条件。** 设捕获 15 个 batch 桶、每桶约 1.2 s，总 18 s；图让 step 时间下降 6%，$t_{\mathrm{step}}=12$ ms，每步省 0.72 ms：

$$
N^*=\frac{T_{\mathrm{capture}}}{\eta\,t_{\mathrm{step}}}=\frac{18}{0.06\times0.012}\approx25{,}000\ \text{steps},
$$

约 300 s（5 分钟）回本；实例平均只活 4 分钟则不划算。

piecewise 对 prefill 的收益另算：设 chunk 1,000 token，线性层约 480 次启动、注意力约 24 次、每次提交 5 µs、暴露 40%，线性部分暴露约 0.96 ms，整步 GPU 时间 80 ms，最多省约 1.2%；若为捕获桶把 1000 填到 1024，计算增加 2.4% 即约 1.92 ms，超过节省。

**5. 动态形状的重编译代价。** 设静态特化每遇新 token 形状编译 $C_s=1.0$ s，首批出现 $n_s=20$ 个形状，静态总编译约 20 s；动态一次编译 $C_d=2.0$ s，稳态慢 $\delta=4\%$；运行 $T=10{,}000$ 步、每步 10 ms，动态额外 $0.04\times10{,}000\times0.01=4$ s，总 $2+4=6$ s < 20 s。若形状只有 1 个，静态 1 s < 动态 6 s，静态更好。

## 对比、变体与权衡

**表 1：注意力与矩阵内核家族**

| 内核/库 | 主要目标 | KV 布局/形状 | 架构与精度 | 引擎中的位置 |
| --- | --- | --- | --- | --- |
| FlashAttention-2/3 | IO 感知分块、在线 softmax；FA-3 用 Hopper 异步与 FP8 | 连续/变长；分页需集成 | Ampere/Hopper 等；BF16/FP8 | 训练与长序列 prefill；可替换后端 |
| FlashInfer | 可定制 prefill/decode、JIT 模板、负载均衡 | paged、ragged、块稀疏、MLA | 多 GPU/头维度/dtype | 多引擎共用注意力后端 |
| PagedAttention 内核 | 与块表、前缀缓存、chunked prefill 耦合 | 分页 KV、变长 batch | 引擎支持的 GPU/精度 | vLLM 等默认后端之一 |
| FlashMLA | MLA decode 专用 | 分页 KV、变长；潜在向量+RoPE 键 | Hopper 等 | DeepSeek 系模型 decode |
| DeepGEMM | FP8 GEMM（含 grouped） | 矩阵乘，不涉及 KV | Hopper/Blackwell 等 FP8 | MoE/MLP 的 GEMM |
| Triton 自定义内核 | 快速适配新形状/硬件 | 由实现定义 | 依赖编译器与架构 | 新模型/硬件补充路径 |

**表 2：图捕获与编译模式**

| 模式 | 捕获/编译什么 | 形状要求 | 收益 | 代价/失效 |
| --- | --- | --- | --- | --- |
| Eager | 不捕获 | 任意 | 简单、动态友好 | 启动与 Python 开销大 |
| 整图 CUDA Graph（decode） | decode 全步 | 固定 batch/地址；注意力元数据静态 | 大幅减少启动与 CPU 间隙 | 桶填充、桶未命中回退、捕获时间/显存 |
| piecewise CUDA Graph | 注意力之间的线性段 | 按 token 桶；注意力 eager | prefill/混合批也能吃图收益 | 分段边界、桶粒度、注意力元数据适配 |
| torch.compile（静态形状） | 模型图与融合内核 | 固定形状；guard 命中 | 融合、内核特化 | 新形状重编译、缓存膨胀、graph break |
| torch.compile（动态形状） | 动态维度图 | 动态 token/序列 | 编译一次支持多形状 | 特化损失、其他 guard 仍可能重编译 |

选型顺序：工作负载形状 → 模型结构 → 硬件代际与精度 → 引擎支持，再用真实 batch/序列分布对比；不要只按内核名字选。

## 常见误区、反例与失效条件

1. **误区：IO 感知注意力减少了 FLOPs。** 它减少 HBM 读写与显存占用，数学结果与标准注意力一致；FLOPs 不变，训练重计算时甚至增加。把“内存省一半”当“计算省一半”会误判算力瓶颈；compute-bound 场景收益可能远小于带宽受限场景。

2. **误区：CUDA Graph 能覆盖 prefill，开了就快。** 整图要求固定 token 数与地址；prefill 的 token 数随请求变化，需要 piecewise 或桶填充。上面的算例中，1000 填到 1024 的额外计算（1.92 ms）可能超过启动节省（0.96 ms）；图捕获还消耗启动时间与显存，桶未命中会回退 eager。

3. **误区：torch.compile 之后不再有编译开销。** 动态形状、dtype/设备变化、guard 失效与新算子都会触发重编译或 graph break；数据依赖控制流（MoE 路由、采样、结构化掩码）可能让整图无法编译。需监控重编译、缓存与回退，必要时用动态形状、分段或 eager。

4. **误区：MLA 只是“更少 KV 头的 GQA”。** MLA 缓存低维潜在向量与解耦 RoPE 键，decode 需要专用内核做权重吸收/展开；它改变 KV 布局、注意力计算与并行/量化组合方式，不能按 GQA 内核直接跑，也不是把任意模型换成 MLA 就无损。

5. **误区：一种内核适合所有 batch 形状。** 小 batch decode 需要 split-KV 填满 SM，大 batch 拆分反而增加归约；prefill 需要大 tile 与因果掩码优化；MLA、稀疏、滑动窗口各有专用路径；头维度、dtype、页大小与架构也限制后端。应按形状分布测。

**失效条件补充**：分页 KV 与内核假设的页大小/头布局不一致会出现错误结果或回退；混合 prefill/decode 让整图捕获失效；显存不足时图内存池与 KV 块争用会触发重捕获或降级；FP8/FP4 内核依赖特定架构与 scale 布局，不支持时回退；稀疏注意力的 top-$k$ 选择与不规则访存可能抵消省下的字节；编译/捕获与多卡 TP/EP 组合时，通信算子可能无法入图或需要额外同步，收益需重测。

## 2024 年后的前沿与开放问题

2024–2025 年，注意力内核与图执行走向可组合基础设施。FlashAttention-3（[FlashAttention-3](source:flashattention-3)，2024 预印本）面向 Hopper 异步与 FP8；FlashInfer（[FlashInfer](source:flashinfer)，MLSys 2025 同行评议）把 paged/ragged KV、可定制 prefill/decode 与调度做成跨引擎后端；FlashMLA、DeepGEMM（[FlashMLA 仓库](source:flashmla-repo)、[DeepGEMM 仓库](source:deepgemm-repo)，2025 开源项目）服务 MLA decode 与 FP8 GEMM；DSA（[vLLM DSA 博客](source:vllm-deepseek32-blog)，2025 工程博客）展示稀疏索引器+稀疏注意力。图执行上，vLLM V1（[V1 博客](source:vllm-v1-blog)，2025 技术博客）用 piecewise CUDA Graph 覆盖 prefill 线性部分，[CUDA Graphs - vLLM](source:vllm-cuda-graph-doc) 给出 batch 桶与静态元数据约束；FlashAttention-4（[FlashAttention-4](source:fa4-2026)，2026 预印本）探索 Blackwell 协同。

开放问题：① 图捕获与动态 batch、chunked prefill、投机解码、多模态 token 数如何稳定共存；② 稀疏注意力与分页 KV、前缀缓存、图捕获的联合设计；③ MLA/FP8/FP4 的内核可移植性、数值契约与跨硬件一致性；④ torch.compile 与手写内核的边界；⑤ 跨 GPU 架构的内核复用与自动调优；⑥ 内核选择如何可解释、可复现；⑦ 与 PD 分离、KV 传输、多卡并行的联合优化。答案强依赖模型、GPU、精度与版本。

## 自测与面试追问

以下 5 题按流量、batch/并行、MLA、图与编译、诊断递进，用于自测，并非企业真题。

**1. 计算：$N=4096$、$d=128$、BF16、$M=128$，标准与分块流量各多少？** 标准 $4N^2b\approx128$ MiB；分块 $2N^2db/M=64$ MiB；约省 50%，并省去 32 MiB 分数矩阵。FLOPs 不变。

**2. 计算：$B=1$ 与 $B=32$、$n=4096$、$L=32$、$n_{kv}=8$、$d=128$ 时 KV 与 block 数？** 每序列全层 KV 512 MiB，$B=1$ 读 512 MiB、$B=32$ 读 16 GiB；$B=1$ 时 $B\cdot n_{kv}=8$，需 split-KV（$S=16$）得约 128 blocks；$B=32$ 已有 256 blocks，通常 $S=1$。

**3. 计算：DeepSeek-V3 类 MLA（61 层、压缩 512、RoPE 64、BF16）每 token KV 多少？128K 上下文单序列多大？** 每层 $(512+64)\times2=1{,}152$ B，全层 $61\times1{,}152=70{,}272$ B≈68.6 KiB/token；128K 为约 9.21 GB（8.58 GiB）；Llama-3-8B 类 GQA 128K 约 16 GiB，FP8 KV 时 MLA 约 4.29 GiB。

**4. 计算与设计：图捕获 18 s、稳态收益 6%、step 12 ms，多久回本？piecewise prefill 何时被桶填充吃掉收益？** $N^*=18/(0.06\times0.012)=25{,}000$ 步，约 300 s。piecewise 若桶 1,024 而真实 chunk 1,000，额外 2.4% 计算；若 GPU 时间 80 ms 则该部分约 1.92 ms，超过线性启动节省约 0.96 ms，收益为负。


## 参考资料

- [FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](source:flash-2022)：NeurIPS 2022 同行评议；IO 感知分块与在线 softmax 原始工作。
- [FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision](source:flashattention-3)：2024 预印本；Hopper 异步指令与 FP8 设计。
- [FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving](source:flashinfer)：MLSys 2025 同行评议；可定制 prefill/decode、paged/ragged KV、MLA/稀疏与调度。
- [CUDA Graphs - vLLM](source:vllm-cuda-graph-doc)：2025 官方设计文档；batch 桶、注意力静态元数据与图执行。

## 覆盖检查与边界

本单元覆盖：IO 感知分块与 decode 专用内核减少 HBM 读写与启动；FlashInfer 的 prefill/decode 与 MLA/稀疏路径、FlashMLA/DeepGEMM 定位；CUDA Graph/piecewise graph 的捕获、收益与桶填充条件；torch.compile 的动态形状、guard 与重编译约束；内核支持分页 KV、变长序列、连续批处理并依赖架构与精度。手算覆盖 IO 流量、batch 形状、MLA KV、图捕获与重编译。

边界：内核算法与 paged KV/split-KV 实现归 [GPU 编程与算子](topic:sys.hw.kernels)；后端选型与编译摊销归 [执行后端与内核优化](unit:sys.inf.engine.runtime)；KV 容量归 [KV Cache 与自回归解码](topic:sys.inf.kv)；调度归 [连续批处理与内存管理](topic:sys.inf.batching)；量化归 [量化与压缩](topic:sys.inf.quant)；SGLang 程序归 [SGLang 与结构化程序执行](unit:sys.inf.engine.sglang)；LoRA 与插件归 [模块化与硬件适配](unit:sys.inf.engine.ecosystem)；PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)。
