---
uid: sys.inf.batching.continuous
kind: unit
title: "迭代级调度与连续批处理"
description: "以解码迭代为调度粒度重新组批，解释连续批处理如何减少 padding 与尾部空转，并推导吞吐收益、token 预算以及 Orca 选择性批处理与 vLLM V1 调度器的机制。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

假设 8 条请求同批服务：1 条要生成 200 个 token，另外 7 条各生成 20 个。请求级静态批处理会把它们固定成一批，必须一起运行到第 200 步；7 条短请求在第 20 步已完成，却仍占着槽位，GPU 在后续 180 步为掩码位置做无效计算，新请求也只能等整批结束。核心矛盾不是算力不足，而是**调度粒度是请求而非迭代**。真实服务中长度分布偏斜、到达突发、KV 随解码增长，静态批的 padding、尾部空转与连续显存预留会进一步放大浪费。

本单元围绕“每次模型前向后重新组批”展开。学完应能：① 用槽位利用率解释静态批的浪费；② 写出一轮迭代的 token 工作量、序列数上限与显存约束；③ 推导批大小对吞吐与单 token 延迟的权衡并完成手算；④ 说明 Orca、vLLM 与 vLLM V1 的调度机制差异；⑤ 识别连续批处理的失效条件与常见误区。

## 先修与直觉

先修是 [KV Cache 与自回归解码](topic:sys.inf.kv) 中的 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)（两阶段特征与 KV 字节）以及 [操作系统、内存与并发](topic:fnd.eng.os)（调度、队列）；[GPU 架构与性能模型](topic:sys.hw.gpu) 的 Roofline 与带宽口径用于理解 decode 批为何能摊薄权重读取。分页 KV 可先了解 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging) 的按块追加与回收接口。

直觉是“城市公交”与“包车”：包车要求乘客同上同下、路线到终点才结束；公交每到一站（一次迭代）开门，到站者下车、新乘客上车。decode 每轮每请求只生成一个 token，模型权重像发动机的固定开销：多带几位乘客不会等比例增加权重读取，空座被等待请求填上就能摊薄成本。边界是：每站时间随人数与 KV 长度增长；prefill 是“一次上来一大群乘客”，若不受预算约束会把 decode 堵在路上（下一单元解决）。因此连续批处理不是无脑加大 batch，而是在 token 与显存预算内动态组批。

## 定义、符号与假设

**迭代与批**：一次迭代是模型对当前批执行的一次前向与采样；批是该次迭代参与的请求集合。不同请求一轮贡献的 token 数可以不同：prefill 请求贡献整段 prompt（或 chunk），普通 decode 请求贡献 1 个 token。

**请求级静态批处理**：请求进入时被固定分到某批，成员退出不由单条请求完成决定，整批跑到统一最大步数才释放资源；即使内核跳过 padding，短请求释放的槽位也无法提前复用。

**迭代级调度与连续批处理**：迭代级调度由 Orca 提出，调度器以一次模型迭代为粒度决定批成员，每轮后重新评估继续者与新加入者。连续批处理是其在在线服务中的实现：每轮后完成者退出，等待请求在预算允许时加入下一轮，批的成员与大小随迭代变化；vLLM 把它与分页 KV 结合，使新请求不必等待连续显存预留。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $\mathcal{R}_t$ | 第 $t$ 轮运行请求集合 | 大小随迭代变化 |
| $B_t$ | 第 $t$ 轮触发的序列数 | 受 $N_{\max}$ 限制 |
| $T_t$ | 第 $t$ 轮总 token 工作量 | prefill token 加 decode token |
| $\tau$ | 每轮 token 预算（`max_num_batched_tokens`） | token/迭代 |
| $N_{\max}$ | 每轮最大序列数（`max_num_seqs`） | 条 |
| $n_i$ | 请求 $i$ 本轮要处理的 prompt token 数 | 未分块时为剩余 prompt 长度 |
| $W,K,BW$ | 权重字节、每序列 KV 字节、有效带宽 | 手算取 7B BF16：$W\approx14$ GB，$K\approx0.54$ GB，$BW=2.0$ TB/s |

**假设**：手算把 decode 近似为每请求每轮 1 个 token，忽略投机解码；先假设不发生抢占（见单元 3）；分页分配器能按块追加与回收（块表、引用计数与 copy-on-write 归 [KV Cache 与自回归解码](topic:sys.inf.kv)）；讨论吞吐时默认有足够等待请求。

## 机制推导：从静态批到迭代级组批

### 静态批的浪费

设批内 $B$ 条请求的输出长度为 $o_1,\dots,o_B$，每轮 decode 时间近似为常数 $t_{\text{dec}}$，则整批完成时间为 $T_{\text{static}} = t_{\text{dec}}\cdot\max_i o_i$，而有效“槽位-迭代”数为 $\sum_i o_i$，因此

$$
U_{\text{static}} = \frac{\sum_{i=1}^{B} o_i}{B \cdot \max_i o_i}.
$$

1 条长请求（200 token）与 7 条短请求（20 token）同批时，$U_{\text{static}} = 340/1600 = 21.25\%$：约 78.75% 的槽位-迭代被 padding 或尾部空转消耗。浪费来自短请求完成后的空槽、为对齐最长序列而填充的无效 token（内核不跳过时仍进入计算）、以及新请求等待整批结束的队头阻塞。浪费随输出长度方差增大，而非随平均长度线性增长；若所有请求等长且不早退，静态批的 $U=1$。真实在线负载的长度方差与突发性才是问题根源（见 [BurstGPT](source:burstgpt-2024)，预印本，2024）。

### 迭代级调度与预算约束

迭代级调度把时间切成一轮轮迭代，每轮后移除完成请求、为运行中的 decode 追加 token 的 KV、在预算内接纳新请求。Orca 每次只让执行引擎运行一轮，“批”不再是请求生命周期的容器，而是这一轮的计算清单；早完成请求可立刻返回，新到达请求不必等旧批结束。[Orca](source:orca)（同行评议，OSDI 2022）在 GPT-3 175B 上相对 FasterTransformer 报告 36.9× 的同延迟吞吐提升（论文设置）。

设第 $t$ 轮的 prefill 请求集合为 $\mathcal{P}_t$、decode 请求集合为 $\mathcal{D}_t$，则本轮 token 工作量为

$$
T_t = \sum_{i \in \mathcal{P}_t} n_i + \sum_{j \in \mathcal{D}_t} q_j,
$$

其中 $q_j$ 为该 decode 请求本轮贡献的 token 数（普通 decode 为 1）。调度决策必须满足

$$
T_t \le \tau,\qquad
B_t = \lvert \mathcal{P}_t \rvert + \lvert \mathcal{D}_t \rvert \le N_{\max},\qquad
\text{KV 块需求}(\mathcal{R}_t) \le \text{可用 KV 块数}.
$$

三个约束分别限制每轮计算量、并发序列数与显存占用，彼此不独立：$N_{\max}$ 过大而 KV 块不足会触发抢占（单元 3），$\tau$ 过大则让长 prefill 拉高 decode 的 token 间延迟（单元 2）。没有 chunked prefill 时，$n_i$ 通常是完整 prompt 长度，因此一条 8192-token prompt 可能一次占满 $\tau$；vLLM 文档描述的调度策略是优先批处理已有 decode，再用剩余预算接纳 prefill，放不下就切块。连续批处理的目标不是把批做大，而是在三条约束内尽量填满每一轮的槽位。

### 从 Orca 选择性批处理到 vLLM 连续批处理

**Orca 的选择性批处理**解决“同一轮迭代中不同请求处于不同阶段”的可执行性问题。批里可能同时有 prefill 请求与只生成 1 个 token 的 decode 请求，它们的序列长度、注意力掩码与 KV 访问方式不同，不能直接拼成形状一致的张量。Orca 只对线性层、MLP 等按 token 维可合并的算子做批处理，对依赖序列长度与历史的注意力等选择性地分别处理，访问各自的 KV 与掩码。这样既保留 GEMM 批处理吞吐，又允许 prefill 与 decode 共存；代价是元数据更复杂，注意力部分不一定获得相同的批处理效率。

**vLLM 的连续批处理**走另一条路线：把本轮所有请求的输入 token 拼成一个扁平序列，用分页 KV 的块表让注意力内核按请求读取各自物理块。vLLM 论文描述，每轮先选出候选序列、为新增逻辑块分配物理块，再把 prefill 请求的全部 token 与 decode 请求的最新 token 拼接后送入模型；PagedAttention 按块表访问历史 KV 并把新 token 的 KV 写入物理块。KV 不再要求连续预留，完成的请求释放的块可立即被新请求复用。[vLLM](source:vllm)（同行评议，SOSP 2023）在相同延迟下相对 FasterTransformer 与 Orca 报告 2–4× 吞吐提升（论文评测条件），并报告其评测中对比系统的 KV 显存只有 20.4%–38.2% 用于真实 token 状态。

**vLLM V1 的调度与执行循环**进一步重构了这条路径。根据 [vLLM V1 发布博客](source:vllm-v1-blog)（官方博客，2025，非同行评议），V1 调度器不再严格区分 prefill 与 decode 阶段，而是用 `{request_id: num_tokens}` 统一表示每轮每个请求要处理的 token 数，同时覆盖连续批处理、chunked prefill、前缀缓存与投机解码。三项工程改动是：**零开销前缀缓存**（优化哈希结构与常数时间淘汰；官方博客报告 0% 命中率时吞吐下降不到 1%，V1 默认开启，属特定配置基准）；**分块 CUDA Graph**（可静态捕获部分捕获为图，随批与序列长度变化的注意力留在图外）；**持久批与增量更新**（缓存上一轮输入与元数据，只更新差异，降低 CPU 开销）。这些改动让“每轮重新组批”的灵活性不以 CPU 开销或图捕获成本为代价。

## 算法、伪代码与复杂度

下面给出简化的连续批处理调度循环，突出迭代级组批与预算约束；实际引擎还会处理优先级、抢占、前缀缓存命中与投机解码。

```text
输入: waiting 队列 W, running 集合 R, token 预算 τ, 最大序列数 N_max, KV 块池
每轮迭代:
  1  对 R 中已完成的请求: 释放 KV 块, 从 R 移除, 记录完成时间与输出
  2  A ← {} (request_id → 本轮 token 数), used ← 0
  3  对 R 中每个 decode 请求 r:
       若 used + 1 ≤ τ 且能分配到新 token 的 KV 块:
           A[r] ← 1; used ← used + 1
       否则: 标记 r 待处理 (可能需要等待或抢占, 见单元 3)
  4  while 新批序列数 < N_max 且 W 非空:
       r ← W 队首 (FCFS; 其他策略见单元 3)
       c ← min(r.剩余 prompt, τ − used)
       若 c = 0 或 c 个新 token 所需 KV 块无法分配: break
       分配 KV 块; A[r] ← c; used ← used + c
       若 prompt 在 c 个 token 后完成: 将 r 转为 decode 状态
  5  若 A 非空: 运行本轮前向并采样下一个 token
  6  更新请求状态并回到 1
```

**复杂度**：简单实现扫描运行集合与等待队列为 $O(\lvert R \rvert + \lvert W \rvert)$；用堆维护优先级或剩余工作量为 $O(\lvert R \rvert \log \lvert R \rvert)$。分页 KV 按新增块分配近似 $O(1)$/块（块表与引用计数属于 [KV Cache 与自回归解码](topic:sys.inf.kv)）。调度 CPU 开销相对 GPU 前向通常较小，但在小模型、小 batch 或大量细粒度操作下不可忽略；请求元数据空间为 $O(\lvert R \rvert + \lvert W \rvert)$，KV 显存随总 token 数增长。

**停机与失效条件**：若长 prompt 一次占满 $\tau$，本轮没有预算留给 decode；若 $B_t$ 被 $N_{\max}$ 限制，等待队列继续排队；若 KV 块不足，新请求无法接纳，运行中请求也可能被抢占。若没有等待请求，迭代级调度退化为每次只跑当前运行请求，吞吐收益消失。

## 手算示例：槽位利用率、批大小与延迟

### 示例一：1 条长请求与 7 条短请求

设槽位 $N_{\max}=8$，第 0 轮有 8 条请求：$r_0$ 需 200 个输出 token，$r_1,\dots,r_7$ 各需 20 个；另有 56 条 20-token 短请求在等待队列中。为聚焦 decode，忽略 prefill 计算，设 $t_{\text{dec}}=20$ ms。

**静态批**：8 条一起运行到第 200 轮。槽位-迭代 $=8\times200=1600$，有效输出 $=200+7\times20=340$，$U=340/1600=21.25\%$。短请求延迟 $=200\times20=4000$ ms；完成 8 条，输出吞吐 $=340/4.0=85$ token/s。

**连续批**：第 20 轮 7 条短请求完成后立即补入 7 条新短请求，此后每 20 轮补入一批 7 条，直到第 160 轮补入最后一批；56 条等待请求在第 20–160 轮分 8 批补完，最后一批在第 180 轮完成，第 180 到第 200 轮只剩长请求占用 1 个槽位，其余 7 个槽位空闲。总有效输出 $=340+56\times20=1460$ token，槽位-迭代仍为 $8\times200=1600$，利用率 $=1460/1600=91.25\%$，完成 $8+56=64$ 条，吞吐 $=1460/4.0=365$ token/s，是静态批的 $1460/340\approx4.29$ 倍。初始短请求延迟降为 $20\times20=400$ ms，长请求仍在第 200 轮完成。

### 示例二：批大小怎样摊薄权重读取

取 7B 参数、BF16 模型：$W=7\times10^9\times2=14$ GB（十进制）；设上下文 4096 token、GQA 的 KV 每序列 $K\approx0.54$ GB（4096 × 128 KiB = 512 MiB ≈ 0.537 GB），有效带宽 $BW=2.0$ TB/s。用 $t_{\text{dec}}(b)\approx(W+bK)/BW$ 估算：

| 批大小 $b$ | 读取字节（GB） | 迭代时间（ms） | 单请求 token 延迟（ms） | 吞吐（token/s） | 相对 $b=1$ |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 14.54 | 7.27 | 7.27 | 137.6 | 1.00× |
| 8 | 18.32 | 9.16 | 9.16 | 873.4 | 6.35× |
| 32 | 31.28 | 15.64 | 15.64 | 2046 | 14.87× |

计算：$b=8$ 时读取 $14+8\times0.54=18.32$ GB，$t=9.16$ ms，吞吐 $=8/0.00916\approx873$ token/s；$b=32$ 时读取 $31.28$ GB，$t=15.64$ ms，吞吐 $=32/0.01564\approx2046$ token/s。单请求每 token 延迟从 7.27 ms 升到 15.64 ms（约 2.15×），聚合吞吐升到约 14.9×。这正是吞吐-延迟权衡：填入等待请求可摊薄 $W$，但迭代时间随 $bK$ 上升；若 SLO 对 ITL 有上限，就必须限制批大小或 token 预算。

## 变体、对比与权衡

| 方案 | 组批粒度与动态性 | 主要收益 | 主要代价或约束 |
| --- | --- | --- | --- |
| 请求级静态批处理 | 请求到达时固定，整批结束才换入 | 简单、批形状稳定、易用批处理内核 | padding、尾部空转、队头阻塞、KV 连续预留 |
| 迭代级连续批处理 | 每轮后完成者退出、新请求按预算加入 | 槽位复用、减少 padding、吞吐高、短请求早返回 | 组批元数据开销；批大小受显存/预算限制；尾延迟需调参 |
| Orca 选择性批处理 | 迭代级，允许 prefill 与 decode 共存 | 不同阶段同轮执行，减少阶段等待 | 只对选定算子合批；注意力需按序列处理；实现复杂 |
| vLLM 连续批处理 + 分页 KV | 迭代级；扁平 token 拼接，按块表访问 KV | 消除连续 KV 预留；释放块可立即复用 | 依赖分页 KV 与专用注意力内核；块表管理开销 |
| Chunked prefill 混合批 | prefill 切成 chunk 与 decode 同批 | 限制长 prefill 对 decode 的阻塞，平滑 TBT | 额外 KV 重读与调度复杂度（见单元 2） |

方案并不互斥：vLLM 的连续批处理可与前缀缓存、chunked prefill、投机解码组合；Orca 关注“不同阶段混合时哪些算子能合批”，vLLM 用扁平 token 拼接与分页 KV 让注意力也能按块表访问。选择时先判断瓶颈：短请求被长请求阻塞先看迭代级调度与公平性；长 prefill 造成 ITL 尖峰先看 chunked prefill；KV 预留与碎片先看分页内存；headroom 不足则考虑 PD 分离或容量规划。`max_num_seqs` 限制每轮序列数（调大吞吐升但 KV 与尾延迟压力增大），`max_num_batched_tokens` 限制每轮 token 数（调大 TTFT 降但 ITL 尖峰风险升），`gpu_memory_utilization` 与 KV 块数决定可容纳的总 KV；它们的联合取值见 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked) 与 [显存预算与 KV 分配器](unit:sys.inf.batching.memory)。

## 常见误区、反例与失效条件

1. **误区：连续批处理必然降低单请求延迟。** 它主要消除等待整批完成造成的队头阻塞并提升聚合吞吐；更多请求加入批后，每轮迭代读取的 KV 与计算量增加，单请求 token 间延迟可能上升。延迟收益要区分“排队等待减少”与“每次迭代变慢”两种相反作用，长 prefill 混入时后者会被放大（单元 2）。
2. **误区：一次迭代就是一个输出 token。** 普通 decode 每序列产出一个 token，但 prefill 迭代可包含成百上千个 token，投机解码一轮验证多个草稿 token，vLLM V1 的调度决策直接以每个请求的 token 数为单位。把迭代等同于输出 token 会导致预算与 TBT 计算错误。
3. **误区：padding 被掩码就不花算力。** 掩码只阻止注意力读取被屏蔽位置，线性层与注意力内核仍可能为填充位置执行计算；即使内核能跳过，静态批的尾部空转仍存在，因为完成请求的槽位在新批到来前不能复用。
4. **误区：用了连续批处理 GPU 利用率就高。** 没有等待请求、KV 块耗尽、`max_num_seqs` 或 token 预算过小、或模型处于 compute-bound 的 prefill 阶段时，槽位仍会空闲；GPU 利用率要区分算力与带宽口径。
5. **误区：选择性批处理等价于把所有请求拼成一个大张量，或者连续批处理可以忽略公平性。** 前者忽略了 Orca 只对选定算子合批、注意力按序列处理的事实；后者忽略了长请求或长 prompt 可能长期占用预算，导致短请求饥饿，因此需要 token 预算、优先级/年龄或公平队列（单元 3）。

**失效条件**：请求到达率极低、批内长度高度一致或纯离线批量模式下，动态组批收益有限；KV 容量不足时，接纳新请求触发抢占与重算，吞吐提升可能被抵消；批组成变化改变浮点归约顺序，对要求逐位一致的场景需要额外确定性措施；CUDA Graph 的静态形状约束要求分桶或 piecewise 捕获。

## 2024 年后的前沿与开放问题

**vLLM V1 的统一调度与执行优化**。2025 年 1 月发布的 [vLLM V1](source:vllm-v1-blog)（官方博客，非同行评议）把 prompt token 与输出 token 统一成每轮 token 数分配，去掉传统 prefill/decode 阶段二分；零开销前缀缓存以哈希与常数时间淘汰降低管理开销，官方博客报告 0% 命中率时吞吐下降不到 1% 并默认开启；分块 CUDA Graph 把可捕获部分图化、注意力留在图外以支持动态批。这些数字与默认行为应理解为该版本发布时的工程报告，而非跨版本、跨硬件的普适结论。配套的 [vLLM 文档](source:vllm-docs)（官方文档，2025）描述 chunked prefill 在 V1 默认启用、decode 优先调度与 `max_num_batched_tokens` 调参。

**其他引擎与调度粒度演进**。[SGLang v0.4](source:sglang-v04-blog)（官方博客，2024）强调零开销批次调度与缓存感知负载均衡；更近期的工作把调度对象从请求提升到程序或会话：[Autellix](source:autellix-2025)（预印本，2025）面向 LLM Agent 程序调度，[SymbioSys](source:symbiosys-2026)（预印本，2026）讨论 Agent 工作流与服务容量协同。

**开放问题**：① 未知输出长度与突发到达下，如何在线选择 $N_{\max}$、$\tau$ 与准入阈值，使 goodput 最大且尾延迟满足 SLO？② 统一 token 级调度如何与投机解码、chunked prefill、前缀缓存、结构化输出组合而不产生预算冲突？③ 动态批处理与 CUDA Graph/piecewise 捕获、确定性推理、跨 GPU 代际数值一致性如何兼容？④ 调度单元上移到会话/程序后，公平性、优先级与显存配额如何定义？⑤ 如何用统一口径报告收益，避免把单次 benchmark 当成普适规律？

## 自测与面试追问

以下 4 题按概念、计算、设计到诊断递进。

**1. 概念：迭代级调度与请求级静态批处理的根本差别是什么？为什么 Orca 还需要选择性批处理？** 静态批处理在请求进入时固定批成员，直到整批结束才换入新请求；迭代级调度以一次模型前向为粒度，每轮后移除完成者并接纳新请求。迭代级调度会让 prefill 与 decode 同处一轮，它们的序列长度与注意力形状不同，不能直接拼成普通批；Orca 只对可合批的线性层等算子做批量计算，注意力等按序列分别处理。

**2. 计算：8 个槽位、1 条 200 token 与 7 条 20 token 的请求，另有 56 条 20-token 等待请求，每轮 decode 20 ms，忽略 prefill；静态批与连续批的槽位利用率、完成请求数与短请求延迟各是多少？** 静态批运行 200 轮，有效输出 340、槽位-迭代 1600，利用率 21.25%，完成 8 条，短请求延迟 4000 ms。连续批第 20–160 轮分 8 批补完 56 条等待请求，最后一批在第 180 轮完成；总有效输出 $=340+56\times20=1460$，槽位-迭代 1600，利用率 91.25%，完成 64 条，初始短请求延迟 400 ms，吞吐 365 token/s，是静态的约 4.29 倍。

**3. 计算：$W=14$ GB、$K=0.54$ GB、$BW=2.0$ TB/s，按 $t=(W+bK)/BW$ 估算 $b=1,8,32$ 的迭代时间与吞吐，并说明这一权衡。** $b=1,8,32$ 的迭代时间分别为 7.27、9.16、15.64 ms，吞吐分别约为 137.6、873、2046 token/s。批越大，权重读取被更多序列分摊、吞吐上升，但每 token 延迟也上升；当 KV 读取占主导时，加批的边际收益下降，且可能违反 ITL SLO。

**4. 设计/诊断：8192-token prompt 到达时已有 64 条 decode，若 `max_num_batched_tokens` 为 2048 与 8192 会怎样？GPU 利用率只有 40%、吞吐也上不去，应检查什么？** 调度器优先给 64 条 decode 各 1 个 token，剩余预算给 prefill；预算 2048 时只剩 1984 token，prompt 被切成多轮 chunk，每轮较短、TBT 较低但 TTFT 较高；预算 8192 时剩余 8128 token，几乎一轮处理完 prompt，TTFT 更低但该轮很长、decode 的 TBT 显著上升（数字见 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)）。低利用率按四类排查：到达率低无等待请求；KV 块不足或 `max_num_seqs`/token 预算太小；长 prefill 或长序列占满迭代；频繁抢占与重算。结合 KV 使用率、等待请求数、抢占计数与延迟分位数定位，而不是先调大 batch。

## 参考资料

- [Yu et al., Orca](source:orca)：同行评议（OSDI 2022）；迭代级调度与选择性批处理；GPT-3 175B 上相对 FasterTransformer 报告 36.9× 同延迟吞吐提升（论文设置）。
- [Kwon et al., vLLM](source:vllm)：同行评议（SOSP 2023）；PagedAttention 与连续批处理；同延迟下相对 FasterTransformer 与 Orca 报告 2–4× 吞吐提升（论文评测条件）。
- [vLLM Team, vLLM V1](source:vllm-v1-blog)：官方博客（2025-01-27，非同行评议）；统一 token 级调度、zero-overhead prefix caching、piecewise CUDA Graph 与 persistent batch。
- [vLLM Team, vLLM documentation](source:vllm-docs)：官方文档（2025）；chunked prefill 默认行为、decode 优先调度与 `max_num_batched_tokens` 调参。
- [Wang et al., BurstGPT](source:burstgpt-2024)：预印本（2024，arXiv:2401.17644）；真实 LLM 服务 trace 的突发性与长度分布。

## 覆盖检查与边界

本单元覆盖第 1 单元全部要点：以 decode iteration 为调度粒度；完成后退出与动态加入减少 padding 与尾部空转、提升 GPU 利用率；调度同时限制每批 token 数与显存预算；Orca 的选择性批处理让不同请求可处于 prefill/decode 不同阶段；vLLM 将连续批处理与分页 KV 结合；vLLM V1 重构调度与执行循环并引入 zero-overhead prefix caching 与 piecewise CUDA Graph。

边界：KV 块数据结构、块表、引用计数、copy-on-write 与分页算法归 [KV Cache 与自回归解码](topic:sys.inf.kv)（尤其 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)）；chunked prefill 的 token 预算、TBT/TTFT 权衡与额外 KV 重读归 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)；抢占、优先级与公平性归 [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)；profiling、块数推导与 sleep mode 归 [显存预算与 KV 分配器](unit:sys.inf.batching.memory)。引擎分层、执行器与内核集成归 [推理引擎架构](topic:sys.inf.engine)；TTFT/TPOT/SLO 与容量规划口径归 [服务指标、调度与容量](topic:sys.inf.serving)。
