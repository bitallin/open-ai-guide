---
uid: sys.inf.batching.chunked
kind: unit
title: "Chunked Prefill 与混合批"
description: "把长提示的 prefill 切成小块与 decode 同批执行，推导 token 预算对 TTFT、TBT/ITL 与额外 KV 带宽的权衡，并解释 Sarathi-Serve 的 stall-free 调度与 vLLM V1 的默认行为。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

假设引擎正在为 64 条请求解码（每轮约 20 ms），此时一条 8192-token 提示到达。若整段 prefill 塞进下一轮，decode 的下一 token 要等 8192 个 prefill token 算完，token 间延迟从约 20 ms 尖峰到数百毫秒；若把 prefill 放到单独一轮，decode 同样停顿一整轮，并在流水线并行下产生气泡。[Sarathi-Serve](source:sarathi-serve)（同行评议，OSDI 2024）在其设置下报告，朴素的“整段 prefill 与 decode 同批”相对纯 decode 批可把 TBT 拉高至 28.3 倍。

decode 每轮 token 少、算术强度低，是显存带宽受限；prefill 有大量并行 token，是算力受限。整段混合批可利用 decode 批的空余算力，却会拉长单轮时间。chunked prefill 把长 prefill 切成大小受控的 chunk，每轮处理一个 chunk 并与所有 decode 请求放进同一迭代批；token 预算把单轮时间约束在 TBT 目标附近，同时保留混合批的算力利用率。

学完应能：① 解释长 prefill 为何阻塞 decode；② 推导 token 预算、chunk 大小与 TBT/TTFT 关系并手算；③ 说明 Sarathi-Serve 的 stall-free/piggybacking 与 vLLM V1 的 decode 优先调度；④ 估算额外 KV 重读与固定开销；⑤ 识别失效条件并与抢占、显存预算和 PD 分离划清边界。

## 先修与直觉

先修是 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)（每轮重新组批与 token 预算）、[Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)（两阶段特征与 KV 字节）和 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)（TBT/ITL/TPOT 口径）；KV 分页只需 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging) 的块表直觉。

直觉是“超市结账”：已排到的顾客每轮只结一件商品（decode），新来的顾客有一整车商品（prefill）。整车一次结完会让所有人等很久；给每轮设“扫描件数预算”，先扫完在队顾客的一件，再用剩余预算扫长队顾客的几件，每轮时间受控、长顾客分摊到多轮。边界是：每轮扫得越少，TTFT 越长且 KV 重读/固定成本上升；扫得越多，decode 的 TBT 越差。

## 定义、符号与假设

**prefill、decode 与混合批**：prefill 一次处理输入 prompt；decode 每轮每序列处理一个新 token 并读取历史 KV。混合批是同一轮同时包含 prefill token 与 decode token 的批。

**chunked prefill**：把长 prompt 的 prefill 拆成多个 chunk 分多轮计算；每轮只算一部分 token，历史 KV 持续保留，后续 chunk 的注意力读取之前 chunk 的 KV。chunk 大小可受固定 chunk size、token 预算余量或调度策略约束。

**token 预算**：每轮允许处理的总 token 数上限，对应 vLLM 的 `max_num_batched_tokens`（记作 $\tau$）；本轮所有 decode token 与所有 prefill chunk 的 token 数之和不超过 $\tau$。

**stall-free batching 与 piggybacking**：stall-free 指先安排所有 decode，再在剩余预算内填入 prefill chunk，最后接纳新请求，不让运行中的 decode 暂停；piggybacking 指利用 decode 批带宽受限但算力有余的特征，把 compute-bound 的 prefill chunk 合并到同一批。

**TBT、ITL 与 TTFT**：TTFT 是请求到达到首 token 的时间；TBT 是同一请求相邻输出 token 的间隔；vLLM 的 ITL 度量连续流式输出间隔，TPOT 为 $(\text{端到端延迟}-\text{TTFT})/(\text{输出 token 数}-1)$（[vLLM Metrics 文档](source:vllm-metrics-doc)，官方文档，2025）。逐 token 流式输出时本单元把 TBT 与 ITL 近似互换。

| 符号 | 含义 | 约定/示例 |
| --- | --- | --- |
| $r$ | 本轮运行的 decode 请求数 | 每请求 1 个 decode token |
| $n$ | 待 prefill 的 prompt token 数 | 手算 8192 |
| $c$ | 每个 chunk 的 token 数 | 手算 256/512/1024/2048 |
| $N$ | 分块数，$N=\lceil n/c\rceil$ | 随 chunk 变化 |
| $\tau$ | 每轮 token 预算 | 如 2048、8192 |
| $a$ | 每 token 边际 prefill 时间 | 手算 0.05 ms/token |
| $T_{\text{dec}}(r)$ | 仅 decode 的轮时间 | 手算 20 或 22 ms |
| $b_{\text{KV}}$ | 每 token 全模型 KV 字节 | 7B MHA FP16：512 KiB |

**假设**：decode 每请求每轮 1 token；只有一条长 prompt；prefill 时间与 chunk 线性相关，先忽略 $T_0$；KV 重读按 Sarathi-Serve 的记账方式，忽略 Q tile 与 L2 命中。KV 不足或抢占属于单元 3/4。

## 机制推导：token 预算与混合批

### 长 prefill 为什么造成尖峰

设纯 decode 轮时间为 $T_{\text{dec}}(r)$。若完整 prompt（$n$ 个 token）与 $r$ 条 decode 同轮，时间近似为

$$
T_{\text{mix}}(r,n) \approx T_{\text{dec}}(r) + a n + T_0 ,
$$

对正在 decode 的请求，TBT 相对纯 decode 变为

$$
\frac{T_{\text{mix}}(r,n)}{T_{\text{dec}}(r)} \approx 1 + \frac{a n + T_0}{T_{\text{dec}}(r)} .
$$

$n$ 越大尖峰越高。把 prefill 放到单独一轮同样让 decode 停顿一整轮，流水线下还会因迭代长度差异产生气泡。分块后每轮只增加 $a c$ 的边际时间，TBT 上界由 $c$ 与 $\tau$ 决定，而不再由整条 prompt 长度决定。

### 分块、token 预算与 TBT/TTFT

安排完 $r$ 条 decode 后剩余预算为 $\tau-r$，chunk 大小满足

$$
c \le \tau - r,\qquad N = \left\lceil \frac{n}{c} \right\rceil .
$$

若 $r$ 与 $c$ 在 prefill 期间不变，一轮时间为

$$
T_{\text{iter}}(r,c) \approx T_{\text{dec}}(r) + a c + T_0 ,
$$

该请求的 TTFT 与 decode 的 TBT 近似为

$$
\mathrm{TTFT} \approx N\bigl(T_{\text{dec}}(r)+ac+T_0\bigr) + W_{\text{queue}},\qquad
\mathrm{TBT} \approx T_{\text{iter}}(r,c) .
$$

**增大 $c$ 减少分块数、降低 TTFT，但每轮时间增加、TBT 变差；减小 $c$ 则相反**。给定 TBT 目标 $S_{\text{TBT}}$，简化模型可反解

$$
c \le \frac{S_{\text{TBT}} - T_{\text{dec}}(r) - T_0}{a},\qquad \tau \approx r + c .
$$

实际系统的 $a$ 与 $T_0$ 随模型、GPU、chunk 大小与批构成变化，不会直接套用；Sarathi-Serve 对不同 token 数的 batch 做一次性 profiling 选预算，vLLM 文档建议小预算（如 2048）利 ITL、大预算利 TTFT，吞吐优先时用大于 8192。

### Sarathi-Serve 的 stall-free batching 与 piggybacking

Sarathi-Serve 把长 prefill 切成近似等计算量的 chunk，并按 stall-free 顺序调度：先把所有运行中的 decode 放入下一批（每条 1 个 token），再加入尚未完成 prefill 的 chunk，最后才在剩余 token 预算内用 `get_next_chunk_size` 从等待队列接纳新请求。新 prefill 只能使用剩余预算，不会把已运行的 decode 挤出当前轮。piggybacking 让 prefill chunk 搭 decode 批的便车：decode 批 memory-bound、算力有富余，prefill compute-bound；把二者合并到同一 token 预算内，可在不违反 TBT SLO 的前提下提高 GPU 利用率，并让接近均匀预算的混合批减少流水线气泡。

token 预算同时受 TBT 与 chunking 开销制约：从 TBT 看越小越好；从开销看，太小会造成 GPU 利用率下降、KV 重读与 tile 量化。Sarathi-Serve 指出 chunk 257 比 256 的 prefill 时间高约 32%（其设置下的观测），因此 chunk 应尽量对齐 GPU 矩阵分块倍数（如 256、512）。

### 额外带宽与固定开销

设 $N$ 个 chunk、每个大小 $c$。按 Sarathi-Serve 的记账方式，第一个 chunk 的 KV 会被后续 $N-1$ 个 chunk 再读，第二个被读 $N-2$ 次，依次递减；每 token 全模型 KV 为 $b_{\text{KV}}$，则此前 chunk 的 KV 重读量为

$$
R_{\text{KV}} = \frac{N(N-1)}{2}\cdot c\cdot b_{\text{KV}}
= \frac{N-1}{2}\cdot n\cdot b_{\text{KV}} .
$$

它随 $N$ 线性增长（随 $c$ 减小而增大），而计算量基本不变。例如 7B MHA（32 层、32 KV 头、头维 128、FP16，每 token KV 为 512 KiB）在 $n=8192$、$c=512$（$N=16$）时 $R_{\text{KV}}=30$ GiB，按 2.0 TB/s 约 16.1 ms；$c=128$（$N=64$）时升到 126 GiB、约 67.6 ms，约为假设 prefill 时间 409.6 ms 的 16.5%。每个 chunk 还要重读权重、读写激活并付出内核启动等固定成本；chunk 太小时单 chunk 矩阵规模低于 GPU 饱和点，算力利用率下降。Sarathi-Serve 的实验表明，在其设置与合理 chunk 范围内 attention prefill 仍是 compute-bound，开销主要来自固定开销与重读；但该结论依赖模型、GPU 与 chunk 大小。

### vLLM V1 的调度策略与默认行为

[vLLM 文档](source:vllm-docs)（官方文档，2025）描述：V1 在可能时默认启用 chunked prefill；启用后调度策略**优先安排 decode**，先批处理所有待运行 decode，再用 `max_num_batched_tokens` 的剩余预算安排 prefill；待处理 prefill 放不进剩余预算就自动分块。收益是 decode 优先改善 ITL，同时把 compute-bound 的 prefill 与 memory-bound 的 decode 放进同一批以提高 GPU 利用率。调参上，较小预算（如 2048）改善 ITL，较大预算改善 TTFT，吞吐建议大于 8192（尤其小模型大 GPU）；禁用 chunked prefill 时必须把 `max_num_batched_tokens` 至少设为 `max_model_len`，否则最长 prompt 无法一步完成。

[vLLM V1 发布博客](source:vllm-v1-blog)（官方博客，2025，非同行评议）把该机制放进统一调度器：每轮决策是 `{request_id: num_tokens}`，prompt token 与输出 token 一视同仁；在固定 token 预算下调度器动态决定每个请求分配多少 token，chunked prefill 成为统一调度的自然结果。

## 算法、伪代码与复杂度

```text
输入: decode 集合 D, 未完成 prefill 集合 P, 等待队列 W, token 预算 τ, KV 块池
每轮迭代:
  1  A ← {}; used ← 0
  2  for r in D: A[r] ← 1; used ← used + 1        # 先保证所有 decode
  3  for p in P:                                   # 继续未完成的 prefill
         c ← min(p.剩余 prompt, τ − used)
         若 c = 0 或 c 个新 token 的 KV 块无法分配: break
         A[p] ← c; used ← used + c; 更新 p.剩余
  4  while W 非空 且 used < τ:                     # 剩余预算接纳新请求
         p ← W 队首 (FCFS; 其他策略见单元 3)
         c ← min(p.剩余 prompt, τ − used)
         若 c = 0 或 KV 块无法分配: break
         A[p] ← c; used ← used + c; 将 p 加入 P (若未完成)
  5  执行 A 对应的前向与采样
  6  对完成请求: 释放 KV, 从 D/P 移除, 记录 TTFT/TBT
```

**复杂度**：每轮扫描 $D$、$P$、$W$ 为 $O(\lvert D \rvert+\lvert P \rvert+\lvert W \rvert)$；长度 $n$、chunk $c$ 的 prompt 需要 $N=\lceil n/c\rceil$ 轮，累积 $O(N)$ 次内核启动与元数据更新，额外 KV 重读为 $O(nN)$ 个 token-KV，注意力总计算仍为 $O(n^2)$ 量级。空间上，单轮激活峰值降为 $O(c)$，历史 KV 仍为 $O(n)$；$c$ 过小时调度与固定成本占比上升。

## 手算示例：TTFT、TBT 与 token 预算

### 示例一：固定 decode 批下不同 chunk 大小

取 $r=8$、$T_{\text{dec}}=20$ ms、$n=8192$、$a=0.05$ ms/token，忽略 $T_0$。整段 prefill 与 decode 同批时 $T_{\text{mix}}=20+8192\times0.05=429.6$ ms，是纯 decode 的 21.5 倍。不同 chunk 大小（每轮都含这 8 条 decode）：

| chunk $c$ | 每轮 prefill 时间 $ac$（ms） | $T_{\text{iter}}$（ms） | 分块数 $N$ | TTFT（ms） | TBT（ms） |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2048 | 102.4 | 122.4 | 4 | 489.6 | 122.4 |
| 1024 | 51.2 | 71.2 | 8 | 569.6 | 71.2 |
| 512 | 25.6 | 45.6 | 16 | 729.6 | 45.6 |
| 256 | 12.8 | 32.8 | 32 | 1049.6 | 32.8 |

从 $c=2048$ 降到 $c=256$，TBT 从 122.4 ms 降到 32.8 ms，TTFT 从 489.6 ms 升到 1049.6 ms（2.14 倍）。与整段 prefill 相比，$c=512$ 把 TBT 从 429.6 ms 降到 45.6 ms（约 9.4 倍），TTFT 升到 729.6 ms（约 1.70 倍）。

### 示例二：token 预算 2048 与 8192

设 $r=64$、$T_{\text{dec}}(64)=22$ ms、$n=8192$、$a=0.05$ ms/token，忽略 $T_0$，decode 优先。

**预算 2048**：剩余 $2048-64=1984$ token。前 4 块各 1984（共 7936），最后 256。每轮 $22+0.05\times1984=121.2$ ms；末块 $22+0.05\times256=34.8$ ms。TTFT $=4\times121.2+34.8=519.6$ ms，prefill 期间 TBT 约 121.2 ms。

**预算 8192**：剩余 $8192-64=8128$ token。第一块 8128，剩 64；时间 $22+0.05\times8128=428.4$ ms；第二块 $22+3.2=25.2$ ms。TTFT $=453.6$ ms，prefill 期间 TBT 约 428.4 ms。更大预算把 TTFT 从 519.6 ms 降到 453.6 ms（约 12.7%），但把 TBT 从 121.2 ms 抬到 428.4 ms（约 3.5 倍），与 vLLM 文档“小预算利 ITL、大预算利 TTFT”一致。

## 变体、对比与权衡

| 方案 | prefill/decode 如何共享资源 | 对 TBT 的影响 | 对 TTFT 的影响 | 主要代价 |
| --- | --- | --- | --- | --- |
| 整段 prefill 混合批 | 同一轮算完整 prefill 与 decode | 与 prompt 长度成比例的尖峰 | 该 prompt 一步完成，TTFT 低 | 长 prompt 阻塞 decode；流水线不均衡 |
| Chunked prefill（Sarathi-Serve / vLLM V1） | 同一轮按 token 预算混入 prefill chunk | 受预算与 chunk 控制，较平滑 | 分成多轮，TTFT 升高 | 额外 KV 重读、固定开销、低 chunk 利用率 |
| Prefill-first 分轮交错 | prefill 与 decode 不同轮，decode 暂停 | 整轮停顿与流水线气泡 | 取决于排队与轮次 | decode 停顿，批利用率波动 |
| PD 分离 | 不同实例/资源池，KV 经网络传输 | decode 池独立组批，较易隔离 | prefill 池单独排队 | KV 传输、资源配比与路由；见 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) |

chunked prefill 的优点是同一实例内无需跨 GPU 搬运 KV、改造成本低，适合混合负载与中小规模；缺点是与 decode 争抢同卡算力与带宽、TBT 受预算约束。PD 分离隔离两阶段、便于独立扩缩与满足不同 SLO，但引入 KV 传输、池间配比与路由复杂度（见 [分布式推理与分离部署](topic:sys.inf.distributed)）。二者可叠加。

## 常见误区、反例与失效条件

1. **误区：chunked prefill 总会提升性能。** 没有 decode 请求、prompt 都很短（小于一个 chunk）、或负载对 TTFT 更敏感而对 ITL 不敏感时，分块只增加轮数与开销，整段 prefill 可能更快。它的收益依赖“存在需要保护的 decode”与“长 prompt 会造成 TBT 尖峰”这两个前提。
2. **误区：chunk 越小越平滑、总是越好。** 小 chunk 降低单轮时间，但按 $R_{\text{KV}}\propto N$ 与每块固定成本，过小 chunk 会增加 KV 重读、激活读写与内核启动；低于 GPU 饱和点（Sarathi-Serve 观察到约 512 token 附近开始饱和，取决于模型与 GPU）时利用率下降；tile 量化还让非对齐 chunk（如 257 vs 256）多花约 32% 的 prefill 时间（该论文设置下的观测）。
3. **误区：chunked prefill 等价于 PD 分离，或者限制 token 预算就能保证 TBT SLO。** 前者在同一实例、同一批内按 token 预算做时间切片，KV 留在 GPU；PD 分离用独立资源池并经网络传输 KV，两者成本与失败模式不同。后者忽略了 TBT 还包含 decode 批自身的 KV 读取、固定开销、调度排队、其他并发 prefill、抢占与重算，且 $T_{\text{iter}}$ 随上下文增长；分块在正确实现跨 chunk 因果注意力与位置编码时数学等价，但 batch 组成与浮点归约顺序变化会带来数值差异。decode 优先是先安排 decode 再用剩余预算安排 prefill；若 decode 长期占满预算，prefill 会被饿死，需 `max_num_batched_tokens`、序列数上限、准入与优先级共同调节（见单元 3）。

**失效条件**：禁用 chunked prefill 时 `max_num_batched_tokens` 必须至少为 `max_model_len`；模型没有 KV cache 时引擎会禁用 chunked prefill 与 prefix caching 并降低有效上下文；KV 显存不足以容纳 prompt 历史块时分块不能解决容量问题（单元 3/4）；多个 prefill 争抢预算时单个请求的 TTFT 会被拖长；流水线并行下 chunk 大小还影响气泡。

## 2024 年后的前沿与开放问题

**Sarathi-Serve（OSDI 2024，同行评议）** 是 chunked prefill 的代表工作：提出 chunked-prefills 与 stall-free batching，按 token 预算把 prefill chunk 与运行中的 decode 合并，并用 piggybacking 利用 decode 批的空余算力。其在尾延迟约束下的评估报告 Mistral-7B 单 A100 相对当时 vLLM 的 2.6× serving capacity、Yi-34B 双 A100 最高 3.7×、Falcon-180B 配合流水线并行最高 5.6×；这些数字依赖模型、GPU、SLO 与对比版本，应作为该论文设置下的结果引用。[Sarathi-Serve](source:sarathi-serve)

**vLLM V1（2025，官方博客/文档）** 把 chunked prefill 变成统一 token 级调度器的一部分：[vLLM V1 博客](source:vllm-v1-blog)（官方博客，2025，非同行评议）说明固定 token 预算下调度器动态决定每个请求处理多少 token，可自然支持 chunked prefill、prefix caching 与 speculative decoding；[vLLM 文档](source:vllm-docs)（官方文档，2025）说明 V1 在可能时默认启用 chunked prefill、decode 优先，并给出 `max_num_batched_tokens` 的 ITL/TTFT 调参建议。相关实践还在探索把排队 prompt 的 TTFT 目标映射到 prefill 吞吐的准入控制与 prefill 进度路由；具体行为随版本演进。

**开放问题**：① 混合 SLO（TTFT 与 ITL 的 P95/P99）与动态到达下，如何在线选择 token 预算与 chunk 大小，而非依赖一次性 profiling？② 分块、前缀缓存命中、投机解码验证 token 同时存在时，token 预算如何分配？③ 如何准确建模额外带宽并反馈给调度？④ 与 KV 容量/offload、流水线并行和 PD 分离组合时，分块如何避免把延迟瓶颈转移到别处？

## 自测与面试追问

**1. 概念：chunked prefill 解决什么问题？与把 prefill 放到单独一轮有什么不同？** 它把长 prompt 的 prefill 切成受 token 预算约束的 chunk，与运行中的 decode 同轮，避免整段 prefill 造成的 TBT 尖峰与 decode 停顿。单独一轮 prefill 会让 decode 等一整轮并在流水线下产生气泡；chunked prefill 用受控的单轮增量换取多轮完成，并利用 decode 批的算力余量。

**2. 计算：$r=8$、$T_{\text{dec}}=20$ ms、$a=0.05$ ms/token、$n=8192$，忽略 $T_0$；chunk=512 时 $T_{\text{iter}}$、分块数、TTFT 与 TBT 各是多少？** $T_{\text{iter}}=20+0.05\times512=45.6$ ms；$N=16$；TTFT $=16\times45.6=729.6$ ms；TBT 约 45.6 ms。整段 prefill 时 $T_{\text{mix}}=429.6$ ms；分块把 TBT 降到约 1/9.4，TTFT 拉长约 1.70 倍。预算 2048 与 8192 的对比见手算示例二：前者 TTFT 519.6 ms、TBT 121.2 ms，后者 TTFT 453.6 ms、TBT 428.4 ms。

**3. 设计/诊断：线上 ITL 的 P99 出现尖峰，已知有长 prompt 混入，如何判断并调整？chunk 切得很小后 TTFT 变差、吞吐下降，原因是什么？** 先确认尖峰是否与 prefill 轮重合：检查每轮 token 构成、decode 数与 `max_num_batched_tokens`；若预算过大让长 chunk 占满预算，应减小预算或按 TBT SLO profiling；若伴随抢占/重算，检查 KV 预算与 `max_num_seqs`（单元 3/4）。chunk 过小会使 $N$ 增大、KV 重读增长、固定开销与 tile 量化上升、GPU 利用率下降；应使用对齐的 chunk 并实验平衡 TTFT、TBT 与吞吐。

## 参考资料

- [Agrawal et al., Sarathi-Serve](source:sarathi-serve)：同行评议（OSDI 2024）；chunked-prefills、stall-free batching 与 piggybacking；token 预算、TBT SLO、tile 量化与 KV 重读讨论。
- [vLLM Team, vLLM documentation](source:vllm-docs)：官方文档（2025）；V1 的 chunked prefill 默认行为、decode 优先调度与 `max_num_batched_tokens` 调参。
- [vLLM Team, vLLM V1](source:vllm-v1-blog)：官方博客（2025-01-27，非同行评议）；统一 token 级调度器在固定预算下动态分配 token。
- [vLLM Team, Metrics](source:vllm-metrics-doc)：官方文档（2025）；TTFT、TPOT、ITL 的定义与口径差异。

## 覆盖检查与边界

本单元覆盖第 2 单元要点：分块长 prefill 并与 decode 混合成一轮；以 token 预算控制批大小、平衡 prefill 算力与 decode 延迟；减少 decode 被长 prefill 阻塞导致的 P99 延迟尖峰与流水线气泡；说明多次读写激活/KV 的额外带宽开销；给出 Sarathi-Serve 的 stall-free 与 piggybacking、vLLM V1 的默认行为。

边界：KV 数据结构、块表、引用计数与分页算法归 [KV Cache 与自回归解码](topic:sys.inf.kv)；迭代级组批归 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)；抢占与公平性归 [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)；profiling、块数与 sleep mode 归 [显存预算与 KV 分配器](unit:sys.inf.batching.memory)。引擎分层归 [推理引擎架构](topic:sys.inf.engine)；TTFT/TPOT/SLO 口径归 [服务指标、调度与容量](topic:sys.inf.serving)；PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)。
