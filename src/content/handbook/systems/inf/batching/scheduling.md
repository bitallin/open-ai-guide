---
uid: sys.inf.batching.scheduling
kind: unit
title: "抢占、优先级与公平性"
description: "解释显存不足或高优请求到来时如何选择并抢占序列：比较重算与换出的成本，推导 FCFS、最短剩余时间、优先级老化、deadline 与 DRR 等策略对尾延迟和多租户公平的影响。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

KV cache 容量有限，而输出长度事先未知。当运行中的序列需要新 KV 块、空闲块却已耗尽时，调度器必须拒绝新请求、停止服务或抢占某个运行中的请求；高优先级请求、deadline 与多租户配额也会触发抢占。vLLM 文档描述了这种情形：KV cache 空间不足时引擎会抢占请求，并输出 `Sequence group ... is preempted by PreemptionMode.RECOMPUTE mode because there is not enough KV cache space` 一类告警；被抢占请求在显存恢复后重算（[vLLM 文档](source:vllm-docs)，官方文档，2025）。

抢占只是超载时的补救，决定性能的是调度策略：谁先运行、谁被抢占、被抢占后重算还是换出、多租户如何获得配额。FCFS 简单却可能让长请求堵住短请求；最短优先能降低平均等待却可能饿死长请求；优先级/deadline 能保护 P99，却可能让低优请求反复重算。真实负载的突发与长度方差会放大这些效应：[BurstGPT](source:burstgpt-2024)（预印本，2024）用 10.31M 条、213 天的 Azure OpenAI GPT 服务 trace 显示并发呈 Gamma 型突发、响应长度偏斜，突发下的失败率与 KV cache 管理相关。

学完应能：① 解释抢占触发条件并比较 recompute 与 swap；② 推导盈亏平衡并手算；③ 比较 FCFS、SJF/SRPT、优先级老化、deadline、DRR/最大最小公平；④ 分析长度方差与突发对尾延迟的影响，设计 SLO 感知的多租户调度；⑤ 识别常见误区并明确边界。

## 先修与直觉

先修是 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)（每轮组批、token 预算）和 [分页 KV Cache 与内存管理](unit:sys.inf.kv.paging)（块表、引用计数、分配与回收）；排队与 SLO 口径见 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue) 与 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)；[操作系统、内存与并发](topic:fnd.eng.os) 提供抢占、换页与公平调度的类比。

直觉是“航空超售 + 操作系统换页”：显存是座位，请求是乘客。座位不够时请某位乘客下飞机（抢占）：重算相当于让他把行程重新走一遍，换出相当于把行李暂存到 CPU 再送回来，两者都不免费。FCFS 像按登机顺序上人，先到的长队伍会挡住后面所有人；按剩余行程优先像 SJF，能减少平均等待，但必须用老化/配额防止长行程排不上。

## 定义、符号与假设

**抢占**：调度器在请求未完成时中止其运行、释放 GPU KV 块，使其回到等待队列或主机内存，稍后恢复；请求以序列组为单位抢占，组内共享 KV 的序列需一起抢占或恢复。

**recompute（重算）**：丢弃 GPU KV，保留 prompt 与已生成 token（token ID），恢复时对这些 token 做 prefill 重建 KV；不是重新采样。vLLM 论文指出已生成 token 可与原 prompt 拼成新 prompt，在一次 prefill 阶段重建所有位置 KV（[vLLM 论文](source:vllm)，同行评议，SOSP 2023；具体行为以版本为准）。

**swap（换出）**：把 KV 块复制到 CPU 内存，释放 GPU 块，恢复时复制回 GPU。vLLM 论文描述了 GPU 与 CPU 块分配器，主机 swap 空间上界为 GPU 的 KV 容量。vLLM V1 文档说明其**默认抢占模式是 RECOMPUTE 而非 SWAP**，因为 V1 架构下重算开销更低；换出在早期或特定配置出现，支持随版本变化。

**优先级老化与 SLO**：老化让等待时间提升有效优先级，如 $\pi_i(t)=\pi_i^0+\alpha(t-a_i)$；SLO 按 TTFT、TPOT/ITL 或端到端延迟分位数定义，goodput 为

$$
\mathrm{goodput} = \frac{\#\{\text{满足 SLO 的完成请求}\}}{\text{时间}} .
$$

**公平性**：最大最小公平要求任何请求/租户不能在不损害更小分配者的情况下增加份额；加权公平按 $w_i$ 分配；DRR 用每队列量子与赤字实现近似加权公平。

| 符号 | 含义 | 约定/示例 |
| --- | --- | --- |
| $p,g,L$ | prompt 长度、已生成 token 数、总长 $L=p+g$ | token |
| $m_{\text{tok}}$ | 每 token 全模型 KV 字节 | OPT-13B FP16：800 KiB |
| $R_{\text{prefill}}$ | 有效 prefill 吞吐 | token/s；手算折算 TFLOPS |
| $BW_{\text{host}}$ | GPU 与主机间的有效带宽 | 手算取 3/6/15 GB/s |
| $\lambda,\rho,c_s^2$ | 到达率、利用率、服务时间变异系数平方 | $\rho=\lambda E[S]$ |
| $C,w_i$ | 可分配总容量、租户权重 | 如 120 token/s、1:1:2 |

**假设**：抢占成本用线性模型：重算时间 = 需重建 token 数 / 有效 prefill 吞吐，换出时间 = $2\times$KV 字节 / 有效主机带宽；忽略固定开销、重算期间干扰、注意力二次增长与 swap 碎片。排队公式用经典 M/G/1（泊松到达、独立同分布服务、单服务器），LLM 服务有批处理、突发与相关到达，公式只作尾延迟直觉。

## 机制推导：抢占成本与调度公平

### 抢占何时发生

运行中请求每生成一个 token 或继续 prefill 都需要 KV 块。若运行请求的 KV 需求满足

$$
\sum_{i\in R} (p_i+g_i)\,m_{\text{tok}} > M_{\text{KV}}
$$

或下一轮分配使空闲块不足，系统就进入容量压力区，必须抢占直到空闲块足够；高优先级请求或 deadline 策略也可能主动抢占。持续处于该区域意味着准入过多或并发上限过高，抢占会反复发生；vLLM 文档建议调整 `gpu_memory_utilization`、`max_num_seqs`、`max_num_batched_tokens`、TP/PP 并监控抢占计数。

### recompute 与 swap 的成本模型

**重算**：被抢占请求长度为 $L=p+g$，恢复时需重建这些 token 的 KV。以有效 prefill 吞吐 $R_{\text{prefill}}$（token/s）计，

$$
T_{\text{rec}}(L) \approx \frac{L}{R_{\text{prefill}}}
\approx \frac{2 P L}{\eta P_{\text{peak}}}\ \text{（按 FLOPs 折算）},
$$

其中 $P$ 为参数量，$P_{\text{peak}}$ 为对应精度峰值，$\eta$ 为有效利用率；prefill 注意力项随 $L^2$ 增长，长序列时单 token 成本高于线性估计。若请求在第 $j$ 次被抢占时已生成 $g_j$，多次抢占累计额外 prefill 工作为 $\sum_j (p+g_j)$，形成重算放大；若准入不控制，系统会进入抢占—重算—再抢占的抖动，goodput 反而下降。缓解手段是准入控制、合理并发与 KV 容量、保留空闲块水位线（见单元 4）并限制高优请求无限抢占。

**换出**：KV 字节为 $L m_{\text{tok}}$，换出与换回总时间为

$$
T_{\text{swap}}(L) = \frac{2L\,m_{\text{tok}}}{BW_{\text{host}}} .
$$

按单 token 比较，$T_{\text{rec}}/L = 1/R_{\text{prefill}}$，$T_{\text{swap}}/L = 2m_{\text{tok}}/BW_{\text{host}}$，盈亏平衡条件为

$$
\frac{2m_{\text{tok}}}{BW_{\text{host}}} < \frac{1}{R_{\text{prefill}}}
\quad\Longleftrightarrow\quad
K_{\text{主机}} \equiv \frac{BW_{\text{host}}}{2m_{\text{tok}}} > R_{\text{prefill}} .
$$

即主机“每秒可搬运 token 数” $K_{\text{主机}}$ 大于 prefill 每秒可重算 token 数时，换出在单位 token 上更便宜。长度依赖不同：重算的注意力项随 $L$ 超线性增长（长序列更偏向 swap），GQA/MLA 降低 $m_{\text{tok}}$（更偏向 recompute），小 KV 块与大量小传输降低有效 $BW_{\text{host}}$（更偏向 recompute）。vLLM 论文在其实验中观察到：swap 在小 block size 下因大量小数据块传输导致 PCIe 有效带宽受限，重算开销不随 block size 变化，最终“重算开销不超过 swap 延迟的 20%”，block 16–64 区间两者可比；vLLM V1 因此默认 RECOMPUTE。

### 长度方差、突发与尾延迟

用经典 M/G/1 等待时间公式（泊松到达、独立同分布服务时间）作直觉：

$$
E[W] = \frac{\lambda E[S^2]}{2(1-\rho)}
= \frac{\rho}{1-\rho}\cdot\frac{1+c_s^2}{2}\cdot E[S],
\qquad \rho=\lambda E[S].
$$

等待不仅随平均服务时间增长，还被 $c_s^2$ 放大：长短请求混合越强、$E[S^2]$ 越大，同等平均负载下等待越长；$\rho\to1$ 时 $1/(1-\rho)$ 使等待非线性上升。BurstGPT 用 Gamma 分布刻画并发，$CV=1/\sqrt{\alpha}$，超过 35% 的对话只包含一个请求（[BurstGPT](source:burstgpt-2024)）。同样的平均 RPS，在突发与长度方差大时会产生更长的尾延迟与更高的抢占概率。

### 策略谱系：从 FCFS 到 SLO 与公平队列

**FCFS**：按到达顺序调度，简单无饥饿；但一条长请求同时占 KV 与批槽位，后面的短请求即使只需 10 个 token 也要等待。

**SJF/SRPT 与 token/年龄调度**：长度已知时 SJF/SRPT 缩短平均响应时间；LLM 输出长度未知，常用 prompt 长度或 `max_tokens` 估计剩余工作量，并用等待时间/年龄补偿，避免长请求被无限推迟。

**SLO 感知（deadline/slack）**：为请求设 TTFT/ITL/端到端 deadline，按 slack（剩余时间减估计剩余工作量）排序，或为高优请求预留资源。经典 EDF 在“可抢占、任务独立、deadline 与执行时间已知、总利用率 ≤1”下最优（周期性条件 $\sum_i C_i/T_i \le 1$）；LLM 服务时间未知且互相影响，不能直接套用，但 slack/EDF 思路可保护 SLO 与 P99。vLLM 等引擎的 priority 策略一般较小值先处理、同优先级按到达时间。

**多租户公平**：共享 GPU 时只按单请求优先级会让某租户占满资源。加权最大最小公平分配满足

$$
x_i = \min\!\bigl(d_i,\ w_i\phi\bigr),
$$

其中 $d_i$ 为需求，$\phi$ 由 $\sum_i x_i \le C$ 确定（水填充）。容量 120 token/s、权重 1:1:2、需求都很大时份额为 30、30、60；若 A 只需 10，则剩余 110 按 1:2 分给 B、C，约 36.7 与 73.3。DRR 用每轮量子 $Q_i$ 与赤字在队列层近似该公平；公平与 goodput 不是同一目标，过度保护公平可能降低总吞吐或抬高高优延迟，需按租户分级与 SLO 设计。

## 算法、伪代码与复杂度

```text
输入: running 集合 R, waiting 队列 W, 空闲 KV 块 free, token 预算 τ,
      策略 policy (FCFS / priority / slack / DRR)
每轮迭代:
  1  对 R 中每个请求 r: 尝试为下一 token 分配 KV 块
  2  while 存在无法分配的 r 或 free 低于阈值:
        选 victim: FCFS 选最新接纳者; priority 选最低优先级(较大值)、同优先级最晚到达;
                   slack 选最大 slack; DRR 选本轮赤字为负的队列中的请求
        若无可抢占者: break
        释放 victim 的 KV 块并移出 R
        若 recompute: 保留已生成 token，放入 waiting(或按策略)
        若 swap: 复制 KV 到 host 块并记录映射，放入 swapped 集合
        更新 free 与统计 (抢占次数、额外 token)
  3  按 policy 从 W 选择可接纳请求; 检查 KV 块与 token 预算
        预算不足则分块(单元 2)或等待; 分配块并移入 R
  4  执行本轮前向与采样; 完成者释放 KV 并移出 R
  5  对 waiting 请求执行 aging: 有效优先级随等待时间上升
```

**复杂度**：victim 选择线性扫描 $O(\lvert R \rvert)$，用堆为 $O(\log \lvert R \rvert)$；每次抢占释放/复制 $O(L/B_{\text{block}})$ 个块，重算成本为 $O(L)$ 个 prefill token（分块时分摊到多轮）；DRR 每轮 $O(\lvert R \rvert+\lvert W \rvert)$。空间上需保存被重算请求的 token 状态、被 swap 请求的主机块映射与统计。抢占策略的 CPU 开销通常小于重算/换出的 GPU 与传输代价，但频繁抢占会让调度本身成为尾延迟来源。

## 手算示例：重算对换出、FCFS 对 SRPT、加权公平

### 示例一：OPT-13B 的 recompute 与 swap 盈亏平衡

取 vLLM 论文中的 OPT-13B 量级：40 层、隐藏维 5120、FP16；每 token KV 为 $2\times40\times5120\times2=819{,}200$ B $=800$ KiB。设被抢占请求 $L=2048$ token：

$$
2048\times819{,}200 = 1{,}677{,}721{,}600\ \text{B}\approx1.678\ \text{GB（十进制）}=1.5625\ \text{GiB}.
$$

换出再换回总流量约 3.355 GB。重算 FLOPs 约 $2\times13\times10^9\times2048=5.325\times10^{13}$ FLOPs $=53.25$ TFLOPs；若有效 prefill 算力为 100 TFLOPS（假设），$T_{\text{rec}}\approx53.25/100=0.532$ s。换出时间与有效主机带宽的关系：

| 有效主机带宽 $BW_{\text{host}}$ | 换出+换回时间 | 与重算 0.532 s 比较 |
| ---: | ---: | --- |
| 3 GB/s（小块多、有效带宽低） | 3.355/3 = 1.118 s | 换出约为重算的 2.1 倍，重算更优 |
| 6.3 GB/s | 3.355/6.3 = 0.532 s | 盈亏平衡 |
| 15 GB/s（大块、低竞争） | 3.355/15 = 0.224 s | 换出更优 |

盈亏平衡的有效带宽约 $3.355/0.532\approx6.3$ GB/s。若按 GQA 使 $m_{\text{tok}}$ 降到 1/4，换出流量降为 1/4，盈亏平衡带宽约 1.6 GB/s；若 prefill 有效算力更高，平衡点上移。选择取决于模型结构、prefill 效率、块大小与有效 PCIe 带宽，而非固定结论；vLLM 论文在其实验中认为小 block 下重算开销更低，V1 默认也选择重算。

### 示例二：FCFS 与 SRPT 的完成时间

设单槽位服务，每 token 耗时 10 ms；5 条请求在 $t=0$ 到达：一条长请求 200 token，四条短请求各 10 token。

- **FCFS（长先）**：完成时刻为 2000 ms（长）、2100、2200、2300、2400 ms（短）；平均 $=(2000+2100+2200+2300+2400)/5=2300$ ms；短请求平均 2250 ms，长请求 2000 ms。
- **SJF/SRPT（长度已知、非抢占）**：短请求完成于 100、200、300、400 ms，长请求完成于 2400 ms；平均 $=(100+200+300+400+2400)/5=680$ ms；短请求平均 250 ms，长请求 2400 ms。

SRPT 把平均完成时间降到约 1/3.38，短请求平均等待从 2250 ms 降到 250 ms（约 9 倍），代价是长请求从 2000 ms 变为 2400 ms（+20%）。若长度未知，只能用 prompt 长度、`max_tokens` 或剩余上下文估计；纯最短优先而不用老化会让长请求被持续到达的短请求无限推迟。公平性例子：容量 120 token/s、权重 1:1:2，需求都大时份额为 30/30/60；若 A 只需 10，其余 110 按 1:2 分给 B、C 得约 36.7/73.3。

## 变体、对比与权衡

| 维度 | recompute | swap |
| --- | --- | --- |
| 机制 | 释放 GPU KV，保留 token，恢复时重做 prefill 重建 KV | 将 KV 块复制到 CPU 内存，恢复时复制回 GPU |
| 释放的 GPU 显存 | 全部 KV 块 | 全部 KV 块（GPU 侧） |
| 额外代价 | 额外 prefill 算力（随 $L$ 增长，注意力二次项） | 主机带宽（换出+换回）、主机内存、块粒度传输开销 |
| 更有利的条件 | prefill 吞吐高、$m_{\text{tok}}$ 大（MHA）、块小、主机带宽低、短序列 | 序列长、$m_{\text{tok}}$ 小（GQA/MLA）、有效主机带宽高、大块 |
| 风险 | 反复抢占导致重算放大、挤占 token 预算、尾延迟 | 主机内存不足、PCIe 竞争、小块传输效率低、复制阻塞 |
| 典型实践 | vLLM V1 默认 RECOMPUTE；vLLM 论文报告小 block 下重算开销更低 | 早期 vLLM 论文描述的换出机制；支持随版本/配置变化 |

“保护 P99”与“提高 goodput”通常需组合策略：用 deadline/slack 或优先级保护高优请求，用老化避免饥饿，用最大最小/DRR 做多租户隔离，用准入控制与 KV headroom 降低抢占。单纯拉大优先级差距会把成本转给被抢占请求的重算；单纯 FCFS 则把成本转给短请求的等待。

## 常见误区、反例与失效条件

1. **误区：抢占是免费的资源调度。** 每次重算都增加额外 prefill token 与时间；请求恢复后再次被抢占时，额外工作 $\sum_j(p+g_j)$ 会叠加，可能形成抖动，goodput 不一定上升。抢占是过载时的止损，不是提高容量的方法；应优先通过准入、`max_num_seqs`、token 预算与 KV 容量规划减少抢占。
2. **误区：长序列一定该 swap，或 swap 一定比重算快。** 盈亏平衡取决于 $2m_{\text{tok}}/BW_{\text{host}}$ 与 $1/R_{\text{prefill}}$ 的比较；GQA/MLA 降低 $m_{\text{tok}}$、小 block 降低有效主机带宽、主机内存不足或 PCIe 竞争都会改变结论。vLLM 论文在其实验中观察到小 block 下重算开销更低，V1 默认 RECOMPUTE；把“长序列用 swap”当普适规则会在主机带宽或内存受限时失效。
3. **误区：FCFS 就是公平。** FCFS 只保证按到达顺序，不保证完成时间或租户份额公平；长请求会造成护航效应，短请求等待被放大。多租户公平需要显式配额、DRR/加权分配或最大最小公平。
4. **误区：用平均负载/平均延迟就能评估调度，或者被抢占请求会重新采样。** BurstGPT 显示并发有突发性、响应长度偏斜；同样平均 RPS 下，突发与长度方差会让尾延迟、抢占率与失败率显著不同，应使用真实 trace、分位数与 SLO 口径。典型 recompute 实现保留已生成 token ID，恢复时重做这些位置的 KV，而不是重新采样。

**失效条件**：持续存在 $\sum_i (p_i+g_i)m_{\text{tok}} > M_{\text{KV}}$ 时，任何抢占策略都无法避免重算，必须扩容或降载；swap 的主机内存不足或 PCIe 被其他流量占满时换出会阻塞；优先级设置不当会出现优先级反转与饥饿；过大的 token 预算与并发使 prefill/重算挤占 decode 预算；$\rho$ 接近 1 时等待非线性增长。

## 2024 年后的前沿与开放问题

**SLO 与 token 预算的调度**：[Sarathi-Serve](source:sarathi-serve)（同行评议，OSDI 2024）通过 chunked prefill、stall-free batching 与 token 预算把 prefill 对 decode 的阻塞限制在 TBT SLO 内，减少因长 prefill 停顿 decode 而触发抢占与重排的压力。

**vLLM 的抢占与版本行为**：[vLLM 文档](source:vllm-docs)（官方文档，2025）描述 V1 默认使用 RECOMPUTE 抢占，建议监控抢占计数、调整 `gpu_memory_utilization`、`max_num_seqs`、`max_num_batched_tokens` 与 TP/PP；[vLLM 论文](source:vllm)（SOSP 2023）则记载 swap/recompute 对比、序列组全有或全无抢占与早期“有抢占时停止接纳新请求”等设计。这些是不同版本与测试条件下的行为。

**真实负载与跨实例调度**：[BurstGPT](source:burstgpt-2024) 表明突发与长度分布会让 KV 管理、调度与 PD 分离优化在真实负载下表现不同，建议用 trace 评估；[Llumnix](source:llumnix-2024)（同行评议，OSDI 2024）把动态调度与迁移扩展到跨实例，在实例间迁移请求/状态以缓解不均衡与抢占，代价是迁移开销与状态一致性。更近期的工作把调度单元提升到程序/会话（如 [Autellix](source:autellix-2025)，预印本，2025），对公平与优先级提出新问题。

**开放问题**：① 如何在线估计请求剩余输出长度与抢占成本，使抢占决策最小化 goodput 损失？② 多租户下如何同时保证 P99、加权公平与整体吞吐？③ 重算与换出能否按序列长度、KV 字节、block size 与 PCIe 负载自适应混合？④ 在 chunked prefill、prefix cache、投机解码与 PD 分离组合时，优先级/抢占语义如何保持一致？

## 自测与面试追问

**1. 概念：什么情况下会触发抢占？recompute 与 swap 的本质区别是什么？为什么 vLLM V1 默认选 recompute？** 当运行请求的 KV 需求使空闲块不足以分配下一轮 token（或高优请求需要资源）时触发抢占。recompute 释放 GPU KV、恢复时重做 prefill 重建 KV；swap 把 KV 复制到 CPU 内存再复制回来。V1 文档说明其默认 RECOMPUTE 是因为该架构下重算开销更低。

**2. 计算：单槽位、10 ms/token，5 条请求在 $t=0$ 到达：长 200 token 与 4 条 10 token；FCFS（长先）与 SJF 的完成时间、平均完成时间与短请求平均等待各是多少？** FCFS：长 2000 ms，短 2100/2200/2300/2400 ms；平均 2300 ms，短平均 2250 ms。SJF：短 100/200/300/400 ms，长 2400 ms；平均 680 ms，短平均 250 ms。平均完成时间降低约 3.38 倍，短请求等待约降 9 倍，长请求从 2000 ms 变 2400 ms（+20%）。

**3. 设计/诊断：多租户服务中某租户抱怨短请求被长请求阻塞，同时日志频繁出现抢占告警；如何设计/排查？** 先区分排队策略与容量压力：若排队问题，引入按 token/剩余工作量的优先级或 fairness（DRR/加权最大最小），并用老化防止长请求饥饿；若抢占问题，检查 KV 使用率、`max_num_seqs`、`max_num_batched_tokens`、`gpu_memory_utilization` 与 TP/PP，降低准入或加容量；监控抢占计数、TTFT/ITL 的 P95/P99 与 goodput。

## 参考资料

- [vLLM Team, vLLM documentation](source:vllm-docs)：官方文档（2025）；Preemption 章节说明 RECOMPUTE 默认模式、抢占告警与调参；GPU Memory Utilization 与调度配置。
- [Kwon et al., vLLM](source:vllm)：同行评议（SOSP 2023）；swap 与 recompute 两种恢复机制、序列组全有或全无抢占、block size 对 swap 效率的影响与实验观察。
- [Agrawal et al., Sarathi-Serve](source:sarathi-serve)：同行评议（OSDI 2024）；token 预算、stall-free batching 与 TBT SLO。
- [Wang et al., BurstGPT](source:burstgpt-2024)：预印本（2024，arXiv:2401.17644）；真实 LLM 服务 trace 的突发性、会话/长度分布与失败同 KV 管理的关系。
- [Sun et al., Llumnix](source:llumnix-2024)：同行评议（OSDI 2024）；跨实例动态调度与迁移。

## 覆盖检查与边界

本单元覆盖第 3 单元要点：抢占可用 recompute 或 swap，并给出成本模型与盈亏平衡；FCFS 简单但长请求阻塞短请求，需要按 token 数、剩余工作量或年龄调度；SLO 感知调度保护 deadline 与 P99，共享资源时用最大最小/DRR/加权配额实现公平；批内请求长度方差大时调度策略显著影响尾延迟，并用排队公式与 BurstGPT 数据说明。

边界：KV 块数据结构、块表、引用计数与分页算法归 [KV Cache 与自回归解码](topic:sys.inf.kv)；迭代级组批归 [迭代级调度与连续批处理](unit:sys.inf.batching.continuous)；prefill/decode 混合的 TBT 控制归 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)；profiling、块数/并发、watermark、CUDA Graph 与 sleep mode 归 [显存预算与 KV 分配器](unit:sys.inf.batching.memory)。引擎分层归 [推理引擎架构](topic:sys.inf.engine)；TTFT/TPOT/SLO 与容量规划归 [服务指标、调度与容量](topic:sys.inf.serving)；跨实例迁移与 PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)。
