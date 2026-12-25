---
uid: sys.inf.batching.memory
kind: unit
title: "显存预算与 KV 分配器"
description: "从启动 profiling、权重与激活账本出发，推导 KV 块数与并发上限，并把 CUDA Graph 静态缓冲、前缀共享引用计数、多模型/LoRA 共享与 sleep mode 纳入同一份显存预算。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

启动时 GPU 显存要同时容纳权重、激活与临时工作区、CUDA Graph 静态缓冲、KV 块池、采样/通信缓冲与多 LoRA 适配器。权重/激活过多会 OOM；KV 预留过多会挤占激活，过少则并发上不去、频繁抢占与重算。这些量并不固定：输出长度未知使 KV 随生成增长，CUDA Graph 按批形状捕获，多模型与多适配器还引入权重共享与切换问题。

因此启动时要先做**显存预算**：profiling 测非 KV 峰值，剩余预算切成固定大小 KV 块，据此限制 `max_num_seqs`、token 预算与每轮块分配。运行时块分配器按需分配、结束回收，前缀共享用引用计数复用块；块不足由调度器等待或抢占（单元 3）。本单元聚焦预算、块数/并发推导、CUDA Graph 缓冲、LoRA 共享与 sleep mode；块表/引用计数/COW 算法归 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)。

学完应能：① 写出启动账本，解释 `gpu_memory_utilization` 与各占用项；② 推导 KV 块数与并发上限并手算；③ 说明块分配器与前缀共享引用计数对预算的影响；④ 估算 CUDA Graph、LoRA 与 sleep mode 的显存与代价；⑤ 识别误区并与抢占、分页、引擎架构和容量规划划清边界。

## 先修与直觉

先修：[KV Cache 与自回归解码](topic:sys.inf.kv) 的 [KV Cache 容量与压缩](unit:sys.inf.kv.capacity) 与 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)；调度见 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)，抢占成本见 [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)，多适配器见 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora)；[操作系统、内存与并发](topic:fnd.eng.os) 提供虚拟内存类比，[GPU 架构与性能模型](topic:sys.hw.gpu) 提供 HBM 口径。

直觉是“餐厅厨房”：权重是固定租下的灶台设备；激活与工作区是临时操作台（按当轮最大 token 数配置）；KV cache 是每桌的保鲜储物格（按块分配、桌走即回收、同桌可共享前菜）；CUDA Graph 是预先摆好的标准餐具托盘；LoRA 是每桌的小调料包（共享基础厨房）；sleep mode 是把设备搬进仓库或丢弃。边界：储物格多了操作台就小，“搬仓库”要占用仓库空间与搬运时间。

## 定义、符号与假设

**显存预算与 `gpu_memory_utilization`**：引擎可用显存占总显存的比例上界，默认值随版本/平台变化。vLLM 文档（2025）：CUDA/ROCm 用可扩展 KV cache 时按图捕获与 warmup 后的空闲显存定 KV，默认 1.0 并留安全余量；回退估算式 sizing 时默认 0.92，更早版本约 0.9。旧博客不能照搬。

**KV 块与块数**：KV 按固定 token 数的块分配，$B_{\text{block}}$ 常见 16（vLLM 论文默认值，现行以配置为准）。每 token 全模型 KV 为 $m_{\text{tok}}$，每块 $B_{\text{block}}m_{\text{tok}}$ 字节，可用 $M_{\text{KV}}$ 容纳

$$
N_{\text{blocks}} = \left\lfloor \frac{M_{\text{KV}}}{B_{\text{block}}\,m_{\text{tok}}} \right\rfloor.
$$

**调度参数**：`max_num_seqs` 限制并发序列数（也影响运行器缓冲与图形状）；`max_num_batched_tokens` 限制每轮 token 数（影响 prefill 激活峰值与 decode 批规模）；`watermark` 是接纳请求时保留的空闲 KV 块比例（V1 默认 0.0）。

| 符号 | 含义 | 约定/示例 |
| --- | --- | --- |
| $P,b_w$ | 参数量、权重每参数字节 | 约 8B、BF16 2 B |
| $M_{\text{GPU}},u$ | 可见显存、`gpu_memory_utilization` | 手算 80 GiB、0.90 |
| $M_{\text{KV}}$ | 可用 KV 显存 | $uM_{\text{GPU}}-M_{\text{nonKV}}$ |
| $L_{\text{seq}},n_{\text{kv}},d_{\text{head}}$ | 层数、KV 头数、头维 | 32、8、128 |
| $m_{\text{tok}}$ | 每 token 全模型 KV 字节 | $2L_{\text{seq}}n_{\text{kv}}d_{\text{head}}\times2$ B = 128 KiB |

**假设**：手算取 $M_{\text{GPU}}=80$ GiB、Llama-3-8B 类配置（32 层、8 KV 头、头维 128、BF16）、4096 token 上下文、$P\approx8\times10^9$；非 KV 项（激活 2.6 GiB、图 2.0 GiB、其他 0.5 GiB）为展示用假设，实际 profiling 值随配置变化；部署前应以引擎日志核对。

## 机制推导：显存账本、块数与并发

### 启动账本与 profiling

引擎先确定预算 $M_{\text{budget}} = u\,M_{\text{GPU}}$，再扣除非 KV 项：

$$
M_{\text{KV}} = M_{\text{budget}} - M_{\text{weights}} - M_{\text{act}} - M_{\text{graph}} - M_{\text{misc}},
\qquad M_{\text{weights}} = P b_w .
$$

$M_{\text{act}}$ 的峰值由 profiling 的最大批（如 `max_num_batched_tokens` 个 token 的前向）与 decode 临时工作区决定；$M_{\text{graph}}$ 是捕获的池与可执行对象；$M_{\text{misc}}$ 含采样、通信与运行器元数据。vLLM 用 profiling run（代表性前向/图捕获）估算峰值，把剩余显存切成 KV 块并记录 `num_gpu_blocks`；`--kv-cache-memory` 可跳过 profiling（仅相同 GPU 与初始空闲显存下有效）。

对长度 $L$ 的序列需 $\lceil L/B_{\text{block}}\rceil$ 块；无前缀共享时满长并发上界为

$$
C_{\max}(L) = \min\left(\left\lfloor \frac{N_{\text{blocks}}}{\lceil L/B_{\text{block}}\rceil}\right\rfloor,\ \texttt{max\_num\_seqs}\right).
$$

实际长度常小于最大上下文：短请求的并发可高于按最大长度算的值，但调度器须在接纳与分配时检查剩余块，否则中途耗尽会触发抢占（单元 3）。

### 块分配器与调度-内存耦合

请求按需分配块，最后一块最多浪费 $B-1$ token；块大碎片多但块表小。分配器维护物理块池与空闲表：请求结束即释放，引用计数归零立即回收；共享块计数增加，写入触发 copy-on-write（算法归 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)）。调度器每步请求新 token 所需块，不足则等待、跳过或抢占（单元 3）。`watermark` 在接纳前保留空闲块：

$$
\text{free\_after\_admit} \ge \texttt{watermark}\cdot N_{\text{blocks}},
$$

用少量并发换稳定性，避免“刚接纳就满、下一轮立即抢占”；vLLM 文档建议调整 `gpu_memory_utilization`、`max_num_seqs`、`max_num_batched_tokens` 与 TP/PP 以减少抢占。

### CUDA Graph 静态缓冲

CUDA Graph 以一次捕获、多次重放降低启动与内核发射开销，但需静态形状与缓冲：

$$
M_{\text{graph}} \approx M_{\text{pool}}(\mathcal{B}) + M_{\text{exec}},
$$

其中 $\mathcal{B}$ 为批形状集合，$M_{\text{pool}}$ 是缓冲池（通常占大头），$M_{\text{exec}}$ 是图可执行对象。引擎按若干桶捕获，或用分块 CUDA Graph（piecewise）把静态部分图化、把随批与长度变化的注意力留在图外。vLLM 文档（2025）：`FULL_AND_PIECEWISE` 在启用 piecewise 编译的 V1 上默认使用，性能最好但显存最多、捕获最久；`FULL_DECODE_ONLY` 适合 PD 分离的 decode 实例，可省图显存。

### 多 LoRA 与 sleep mode

对线性层（输入维 $d_{\text{in}}$、输出维 $d_{\text{out}}$、秩 $r$），LoRA 增加 $r(d_{\text{in}}+d_{\text{out}})$ 个参数；$d_{\text{in}}=d_{\text{out}}=d$ 时为 $2rd$。适配器总显存

$$
P_{\text{LoRA}} = \sum_{\text{adapted matrices}} r\,(d_{\text{in}}+d_{\text{out}}),
\qquad M_{\text{LoRA}} = P_{\text{LoRA}}\,b_w .
$$

适配器显存随秩、矩阵数与层数线性增长。vLLM 文档提示 `max_lora_rank` 按实际最大秩设置；`max_loras` 控制 GPU 常驻数，`max_cpu_loras` 控制主机缓存（服务细节见 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora)）。不同基座无法共享权重，只能靠更多显存、多实例或 sleep mode 切换。

sleep mode 用于空闲或让出 GPU：Level 1 将权重备份到 CPU RAM 并丢弃 KV，wake 搬回；Level 2 丢弃参数与 KV（非参数状态备份到 CPU），wake 后需 `reload_weights`。文档“up to 90%+”是特定配置宣称，实际取决于权重、KV、激活与释放的 CUDA Graph/NCCL 缓冲。两种级别都遗忘 KV，不能有活跃请求；主机内存须容纳权重的备份（或 level 2 的非参数状态）。

## 算法、伪代码与复杂度

```text
启动:
  输入: M_GPU, u, 模型配置, B_block, max_num_seqs, max_num_batched_tokens
  1  M_budget ← u × M_GPU; 加载权重并测量 M_weights
  2  profiling dummy batch (最大 token 与图捕获) 得非 KV 峰值 M_peak
  3  M_KV ← M_budget − M_peak − 安全余量; 若 M_KV ≤ 0: 报错/降配置
  4  N_blocks ← floor(M_KV / (B_block × m_tok))
  5  C_max(L_max) ← min(floor(N_blocks / ceil(L_max/B_block)), max_num_seqs)
  6  记录 N_blocks、watermark、max_num_seqs、max_num_batched_tokens
运行时:
  allocate(seq, n_blocks):
      若 free_blocks < n_blocks: 返回失败（调度器等待/抢占，单元 3）
      从空闲表取块; 新块 refcount ← 1; 共享块 refcount += 1
  release(seq):
      对 seq 的逻辑块: refcount -= 1; 为 0 时归还空闲表
  sleep(level):
      level 1: 权重 → CPU RAM; 丢弃 KV 与图/工作区(按配置)
      level 2: 丢弃权重与 KV; 非参数状态备份到 CPU; wake 后 reload_weights
```

**复杂度**：启动 profiling 只跑有限次前向/图捕获，但成本可达秒到分钟级；块分配按块近似 $O(1)$，释放 $O(\lceil L/B\rceil)$；前缀共享需引用计数与 COW 复制；LoRA 显存随适配器数、秩与矩阵/层数线性增长；sleep 时间约为权重/主机带宽或重载时间加图重捕获/缓存重建。

## 手算示例：8B 模型、块数与并发

### 示例一：KV 块数与并发上限

取 Llama-3-8B 类配置（32 层、8 KV 头、头维 128、BF16）：

$$
m_{\text{tok}} = 2\times32\times8\times128\times2\ \text{B} = 131{,}072\ \text{B} = 128\ \text{KiB}.
$$

4096 token 需 $4096\times128$ KiB $=512$ MiB。权重按 $8\times10^9$ 参数、2 B 为 $14.9$ GiB。$M_{\text{GPU}}=80$ GiB、$u=0.90$ 时预算 72 GiB；设激活 2.6 GiB、CUDA Graph 2.0 GiB、其他 0.5 GiB，则 $M_{\text{KV}} = 72-14.9-2.6-2.0-0.5=52.0$ GiB。块大小 16 token 时每块 $2$ MiB，$N_{\text{blocks}}=52\times1024/2=26{,}624$；每条 4096-token 序列需 256 块，满长并发 $26{,}624/256=104$ 条（再与 `max_num_seqs` 取小）。

灵敏度：$u$ 每降 0.01 少 0.8 GiB，即 409.6 块 ≈ 1.6 条满长序列；$u=0.92$ 得 27,443 块（107 条），$u=0.85$ 得 24,576 块（96 条）。若为 MHA（32 KV 头），每 token 512 KiB、每块 8 MiB、6,656 块、满长并发仅 26 条。可见 KV 结构（GQA/MLA）的影响远大于微调 $u$。

### 示例二：前缀共享与 LoRA 的预算影响

**前缀共享**：4 条请求共享 2048-token 系统提示，共享部分需 $2048/16=128$ 块；不共享需 512 块，节省 384 块 $=768$ MiB，约多容纳 1.5 条 4096-token 序列的 KV。共享块引用计数为 4，写入触发 COW（细节归 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)）。

**LoRA**：$r=8$、$d=4096$、只适配每层 q/v、32 层、BF16：每矩阵 $2rd=65{,}536$ 参数，q/v 每层 131,072，32 层 4,194,304 参数，乘 2 B 为 8 MiB/适配器；100 个约 800 MiB（0.78 GiB，约基座的 5%）。复制 8B 权重给 100 租户约 1490 GiB，不可行。

### 示例三：sleep mode 释放量

沿用 80 GiB 账本：level 1 卸载权重 14.9 GiB、丢弃 KV 52.0 GiB、释放激活/图/其他约 5.1 GiB（激活 2.6 + 图 2.0 + 其他 0.5），共约 $14.9+52.0+5.1=72.0$ GiB，占 80 GiB 的 90.0%，剩余约 8 GiB 供唤醒后的运行时缓冲。主机需存放约 14.9 GiB 权重，wake 需搬回并重建 KV/图；level 2 不备份权重但 wake 后须 `reload_weights`，两者都丢失 KV。

## 变体、对比与权衡

| 方案 | 显存使用 | 并发/碎片 | 代价 | 边界 |
| --- | --- | --- | --- | --- |
| 按最大长度预留连续 KV | 每请求按 max_model_len 预留 | 短请求浪费大、外部碎片高 | 简单、连续访问 | 对比系统仅 20.4%–38.2% 的 KV 显存用于真实 token（vLLM 论文设置） |
| 分页 KV（块分配） | 按需分配，块内最多浪费 $B-1$ token | 并发高、碎片小 | 块表与内核间接访问 | 块表/引用计数/COW 算法归 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging) |
| 前缀共享（引用计数） | 共享前缀只占一份块 | 长提示高并发更省显存 | 引用计数、COW 与生命周期 | 实现归 KV 主题；本单元只算预算收益 |
| 多 LoRA 共享基座 | 权重一份 + 适配器小矩阵 | 比多副本省一个数量级 | 适配器调度/内核、秩槽位浪费 | 服务细节归 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora) |
| Sleep mode（level 1/2） | 空闲时释放大部分 GPU 显存 | 让出 GPU 给训练/其他模型 | 主机内存、搬运/重载、KV 丢失 | 活跃请求不能睡眠；行为随版本变化 |

| 参数/机制 | 作用 | 调大的收益 | 风险/注意事项 |
| --- | --- | --- | --- |
| `gpu_memory_utilization` | 实例可用显存比例 | 给 KV 更多空间、并发升 | 挤占激活/图缓冲导致 OOM；默认随版本变化 |
| `max_num_seqs` | 并发序列上限与运行器/图尺寸 | 更多请求共享权重 | KV 需求增长、抢占/尾延迟升、图缓冲增大 |
| `max_num_batched_tokens` | 单轮 token 上限与 prefill 激活峰值 | TTFT 降、算力利用高 | 激活峰值与 decode 干扰上升（单元 2） |
| CUDA Graph 模式 | `NONE`/`PIECEWISE`/`FULL`/`FULL_AND_PIECEWISE` 等 | 降低发射开销 | 显存与捕获时间增加；`FULL_DECODE_ONLY` 可省图显存 |

## 常见误区、反例与失效条件

1. **误区：`gpu_memory_utilization` 只是给权重留的。** 它是实例总预算上界，涵盖权重、激活、CUDA Graph、KV 与其他占用；调低直接减 KV 与并发，调高而无 headroom 会在大激活/图捕获时 OOM。默认值随版本/平台变化（可扩展 KV 路径 1.0、回退 0.92、更早约 0.9）。
2. **误区：`max_num_seqs` 越大吞吐越高。** 它只是序列数上限；每条序列 KV 随输出增长，超过可用块会触发抢占与重算（单元 3）。vLLM 文档建议减少 `max_num_seqs` 或 `max_num_batched_tokens`；它同时决定运行器缓冲与 CUDA Graph 形状。
3. **误区：按 `max_model_len` 为每请求预留 KV 没问题。** 预留浪费显存并限制并发；vLLM 论文评测中对比系统只有 20.4%–38.2% 的 KV 显存用于真实 token，分页把浪费限制在块内（论文设置，非普适常数）。
4. **误区：CUDA Graph 不占显存；sleep mode 可零成本切换；前缀共享与 LoRA 免费。** 图有内存池与可执行对象占用，`FULL_AND_PIECEWISE` 需最多显存；sleep level 1 需 CPU RAM 存权重，wake 需搬运并重建 KV/图，两级别都丢失 KV；引用计数/COW 与适配器秩、矩阵数、层数都会影响显存。

**失效条件**：KV 块不足触发抢占或准入等待；profiling 未覆盖最大激活/图捕获形状会在运行时 OOM；其他进程/同卡共租/权重更新缓冲可能在预算外分配；`--kv-cache-memory` 只在相同 GPU 与初始空闲显存下有效；主机内存不足使 sleep level 1 失败；多模型共用 GPU 时权重无法共享。

## 2024 年后的前沿与开放问题

**vLLM V1 与可扩展 KV 预算**：[vLLM V1](source:vllm-v1-blog)（官方博客，2025，非同行评议）引入零开销前缀缓存与分块 CUDA Graph；[vLLM 文档](source:vllm-docs)（官方文档，2025）描述按捕获与 warmup 后空闲显存定 KV、`--kv-cache-memory` 与 `gpu_memory_utilization` 的平台差异。具体行为随版本变化。

**前缀共享与多模型/LoRA 服务**：[SGLang](source:sglang)（同行评议，NeurIPS 2024）的 RadixAttention 把前缀复用组织成基数树，说明结构化前缀共享能显著改变 KV 有效容量；[vLLM LoRA 文档](source:vllm-lora-doc)（官方文档，2025）给出 `max_loras`、`max_lora_rank`、`max_cpu_loras` 的显存与性能建议。多租户下适配器共享、换入换出与显存配额仍待标准化。

**Sleep mode 与模型切换**：[Sleep Mode 文档](source:vllm-sleep-doc)（官方文档，2025）与 [sleep mode 博客](source:vllm-sleep-blog)（官方博客，2025）描述 level 1/2、按 tag 唤醒权重或 KV、释放 CUDA Graph 缓冲与 NCCL communicator 内存（如 `sleep_mode_offload_cudagraph`、`enable_nccl_comm_suspend`），面向 RLHF 权重更新与训练/推理切换；其实质是用主机内存与搬运时间换 GPU 容量，适合空闲切换。

**开放问题**：① 如何按模型、GPU 与负载自动选 $u$、`max_num_seqs`、`max_num_batched_tokens`、block size 与图模式？② 前缀缓存、KV offload 与分层存储（见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)）如何纳入同一预算并避免回收抖动？③ 多 LoRA/多模型如何做显存配额与隔离，并预测换入换出对尾延迟的影响？④ 图、动态批与显存峰值如何平衡？

## 自测与面试追问

**1. 概念：启动时怎样决定 KV 显存与并发上限？为什么不能只算“总显存 − 权重”？** 引擎在预算 $uM_{\text{GPU}}$ 下加载权重并 profiling（最大批前向/图捕获）测出激活与图等非 KV 峰值，剩余切成固定大小 KV 块得到 $N_{\text{blocks}}$；并发上界由块数、序列长度与 `max_num_seqs` 共同决定。只减权重会忽略激活峰值、CUDA Graph、工作区与安全余量，容易 OOM。

**2. 计算：8B 类模型、8 KV 头、32 层、头维 128、BF16、4096 上下文；$M_{\text{GPU}}=80$ GiB、$u=0.9$、权重 14.9 GiB、激活 2.6 GiB、CUDA Graph 2.0 GiB、其他 0.5 GiB、block=16 token。求块数与满长并发。** 每 token KV $=128$ KiB，每块 2 MiB，$M_{\text{KV}}=72-14.9-2.6-2.0-0.5=52.0$ GiB，$N_{\text{blocks}}=26{,}624$，每条 4096 token 需 256 块，并发 $104$ 条（再与 `max_num_seqs` 取小）。

**3. 设计/诊断：启动 OOM、频繁抢占、或同卡多模型/多适配器，应分别检查什么？** 启动 OOM：核对 `gpu_memory_utilization` 与可见显存、profiling 是否覆盖最大形状、其他进程占用；可降低 `max_num_batched_tokens`、减少图模式。频繁抢占：看 KV 使用率、块数、`max_num_seqs`、`max_num_batched_tokens`、watermark 与长度分布；降低并发或加显存/TP/PP。多模型/多适配器：同基座用 LoRA 并设 `max_lora_rank`/`max_loras`，不同基座用多实例或 sleep mode，核算主机内存与切换时间。

## 参考资料

- [vLLM Team, vLLM documentation](source:vllm-docs)：官方文档（2025）；GPU Memory Utilization、Preemption、Conserving Memory 与调度配置；默认值随版本变化。
- [Kwon et al., vLLM](source:vllm)：同行评议（SOSP 2023）；PagedAttention 块管理、块大小与碎片、内存浪费（20.4%–38.2%，论文设置）。
- [Zheng et al., SGLang](source:sglang)：同行评议（NeurIPS 2024）；RadixAttention 前缀共享。
- [vLLM Team, Sleep Mode](source:vllm-sleep-doc)：官方文档（2025）；level 1/2、权重卸载/丢弃、KV 遗忘与主机内存要求。
- [vLLM Team, vLLM V1](source:vllm-v1-blog)：官方博客（2025-01-27，非同行评议）；零开销前缀缓存与分块 CUDA Graph。
- [vLLM Team, LoRA Adapters](source:vllm-lora-doc)：官方文档（2025）；`max_loras`、`max_lora_rank`、`max_cpu_loras`。
- [vLLM Team, CUDA Graphs](source:vllm-cuda-graph-doc)：官方文档（2025）；CUDA Graph 模式与显存/捕获权衡。

## 覆盖检查与边界

本单元覆盖：启动 profiling 估算 KV 可用显存并推导块数与并发上限；块分配器按需分配、释放即回收并配合前缀共享引用计数；decode 工作区与 CUDA Graph 静态缓冲计入预算；多模型/多 LoRA 共享基础权重；`gpu_memory_utilization`、`max_num_seqs`、`max_num_batched_tokens`、`watermark` 与 sleep mode 入口及限制。手算含 8B 块数/并发、GQA vs MHA、前缀共享、LoRA 与 sleep 释放量。

边界：KV 块数据结构、块表、引用计数、COW、块大小算法与分页内核归 [KV Cache 与自回归解码](topic:sys.inf.kv)（尤其 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)）；迭代级组批归 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)；chunked prefill 归 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)；抢占与公平性归 [抢占、优先级与公平性](unit:sys.inf.batching.scheduling)。引擎分层与执行器归 [推理引擎架构](topic:sys.inf.engine)；TTFT/TPOT/SLO 与容量规划归 [服务指标、调度与容量](topic:sys.inf.serving)；多 LoRA 服务归 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora)。

