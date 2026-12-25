---
uid: sys.inf.serving.capacity
kind: unit
title: 容量规划与成本估算
description: 从流量分布、峰值系数与单副本 goodput 曲线出发估算副本数、GPU 数与 PD 池配比，并把 GPU、能耗、存储与网络按有效 token 摊销成可比较的单位成本。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

上线前最常被问到的问题之一是：“每天 100 万次请求、P95 首 token 不超过 1 s、TPOT 不超过 30 ms，需要多少张 H100？每百万输出 token 成本多少？”如果回答“平均 QPS 乘平均 token 数，再除以单卡吞吐”，得到的数字通常会低估数倍：峰值是均值的 3–10 倍，单卡吞吐必须是在同一长度分布与 SLO 下测得的 goodput，而不是标称算力；KV 容量可能先于算力成为瓶颈；故障冗余与模型冷启动也要占用时间线。容量规划的任务是把这些量放进同一个模型，并诚实地给出假设与不确定性。

本单元不讨论调度器或 PD 分离的内部机制（分别属于 [连续批处理与内存管理](topic:sys.inf.batching) 与 [分布式推理与分离部署](topic:sys.inf.distributed)），而是回答：怎样从负载出发算容量；怎样按输出长度分布与分位数而不是均值估算；怎样为 prefill 与 decode 分别规划资源；怎样把成本拆成 GPU、能耗、存储与网络并按**有效 token** 摊销；压测需要覆盖什么才能让数字可信。学完本单元，你应能：

1. 由日请求量、峰值系数、输入/输出长度分布估算峰值 token 吞吐，按单副本实测 goodput 曲线与利用率余量求副本数，并给出 N+1 故障冗余。
2. 用 Little 定律与 KV 容量公式交叉检查计算受限还是显存受限，避免“只算 token 吞吐不算并发”。
3. 区分输出长度均值与高分位，按分位数与长度桶规划尾延迟、并发与 KV，而不是用平均掩盖长尾。
4. 为 PD 分离分别规划 prefill 池与 decode 池，说明配比如何随输入/输出长度比变化。
5. 把 GPU 租用/折旧、能耗（含 PUE）、存储、网络与编排开销拆开，计算每千/每百万有效 token 与每请求成本，并识别利用率、冗余与失败请求对成本的影响。
6. 设计覆盖真实长度分布、开环到达、冷启动与稳态的压测，使用 BurstGPT 类 trace 与 MLPerf 风格报告校准容量模型。

## 先修与直觉

先修：[TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)提供指标与 goodput 定义；[排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue)提供利用率、等待与副本池化；[Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)与 [KV Cache 容量与压缩](unit:sys.inf.kv.capacity)提供显存与 KV 公式；[显存预算与 KV 分配器](unit:sys.inf.batching.memory)解释引擎如何从显存推导并发；[能耗与成本度量](unit:sys.hw.measure.energy)与 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)补充能耗口径；PD 机制见 [Prefill-Decode 分离](unit:sys.inf.distributed.pd) 与 [KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)；多模型共享与休眠降本见 [多模型复用与统计复用](unit:sys.inf.serving.multiplex)。本单元假设读者已经理解 TTFT/TPOT/goodput 与批处理服务模型。

一个直觉：开餐厅前要估算“晚餐高峰能坐多少桌”。不是拿全年平均客流乘以每桌用餐时长，而是看**高峰时段**到店率、客人**平均与最长**用餐时间、每桌（GPU）能同时服务多少客人（批/并发）、翻台率（goodput）、以及至少留几桌空位应对突然来客（burst 余量）和一间厨房检修（故障冗余）。厨房（prefill）与餐桌（decode）是不同资源，菜单越复杂（输入越短、输出越长）餐桌占用越久；只扩大厨房不增加餐桌，客人仍会排队；只增加餐桌却没有厨房，菜出不来。单位成本要算“食材、燃气、房租、电费、外卖平台费”并除以**真正上桌并被吃掉的菜**（有效 token），而不是除以所有做过又倒掉的菜。

这个直觉的边界：GPU 不是可超售的餐桌——显存（KV）是硬上限；批处理让一张桌子“同时服务多位客人”，但会让每道菜上得更慢（TPOT 上升）；服务器故障、模型加载、热点不均与跨可用区网络都会打破“平均翻台率”的假设。容量规划给出的数字是“在给定分布、SLO 与硬件配置下的条件估计”，不是无条件的承诺；分布或模型一变，就要重算。

## 定义、符号与假设

| 符号 | 含义 | 单位或约定 |
| --- | --- | --- |
| $R_{\mathrm{day}}$ | 每日请求数 | 次/天 |
| $k_p$ | 峰值系数（峰值到达率 / 平均到达率） | 无量纲；按峰值窗口定义 |
| $\lambda_{\mathrm{avg}},\lambda_{\mathrm{peak}}$ | 平均、峰值请求到达率 | req/s |
| $n^{\mathrm{in}},n^{\mathrm{out}}$ | 每请求输入、输出 token 数 | 个；需给分布 |
| $\Lambda_{\mathrm{in}},\Lambda_{\mathrm{out}}$ | 输入、输出 token 到达率 | token/s |
| $X_r$ | 单副本在 SLO 下的 goodput（请求或输出 token 速率） | req/s 或 tok/s |
| $u$ | 目标利用率（预留的 headroom 之外） | 0–1 |
| $G$ | GPU/副本数量 | 块或个 |
| $R_{\mathrm{extra}}$ | 故障冗余（如 N+1 中的 1） | 块或个 |
| $M_{\mathrm{KV}}$ | 每 GPU 可用于 KV 的显存 | GB 或 GiB |
| $M_{\mathrm{seq}}$ | 一个序列（含输入+输出上下文）的 KV 占用 | B 或 MiB |
| $C_{\mathrm{KV}}$ | 每 GPU 可并发的序列数 | 个 |
| $L$ | 系统内并发请求数（Little 定律） | 个 |
| $T$ | 平均端到端逗留时间 | s |
| $c_{\mathrm{GPU}}$ | 每 GPU 小时综合成本 | USD/GPU·h |
| $p_e$ | 电价 | USD/kWh |
| $\mathrm{PUE}$ | 数据中心电能使用效率 | 无量纲 |
| $P_{\mathrm{GPU}}$ | 单 GPU 平均功率 | kW |

**流量模型**：若每天的请求在时间上并非均匀，需选定峰值窗口 $W_p$（如 1 分钟或 5 分钟）并定义

$$
\lambda_{\mathrm{avg}}=\frac{R_{\mathrm{day}}}{86400},\qquad
\lambda_{\mathrm{peak}}=k_p\,\lambda_{\mathrm{avg}},\qquad
\Lambda_{\mathrm{out}}=\lambda_{\mathrm{peak}}\,\mathbb{E}[n^{\mathrm{out}}],
\qquad
\Lambda_{\mathrm{in}}=\lambda_{\mathrm{peak}}\,\mathbb{E}[n^{\mathrm{in}}].
$$

$k_p$ 不是拍脑袋的“留 20%”：应从历史 trace 按分钟/小时统计，取业务关心的分位（例如工作日高峰 5 分钟窗口的 P99）；不同业务 $k_p$ 可能从 1.2 到 10 以上。若只有日总量，至少要做敏感性分析（$k_p=2,3,5,10$）。

**单副本容量**：$X_r$ 必须是在与线上相同的模型、GPU、精度、并行配置、长度分布与 SLO 下，用压测或 trace 回放测得的 goodput；不能拿离线最大吞吐或厂商峰值顶替。若压测只给出某组固定长度的吞吐，要先按长度分布加权并留出 OOD 余量，或在目标分布上重测。

**副本数**：在目标利用率 $u$、故障冗余 $R_{\mathrm{extra}}$ 下，

$$
G=\left\lceil\frac{\lambda_{\mathrm{peak}}}{u\,X_r}\right\rceil+R_{\mathrm{extra}}
$$

（若 $X_r$ 以 token/s 计，则分子用 $\Lambda_{\mathrm{out}}$）。这里的 $u$ 是相对 SLO 下 goodput 的余量：$u=0.7$ 表示即使到达率瞬时达到 1/0.7≈1.43 倍峰值，单副本仍可在不违反 SLO 的前提下吸收一部分（配合准入/排队）；它不是“GPU 利用率必须 70%”，而是规划假设，需与排队余量、扩缩速度、burst 分布一起确定。

**Little 定律与 KV 容量**：稳态下系统内平均并发请求数 $L=\lambda T$（见 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics) 与 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue)）。每序列 KV 占用（MHA/GQA 均适用，按 K、V 两份计）为

$$
M_{\mathrm{seq}}=2\times L_{\mathrm{layers}}\times H_{\mathrm{kv}}\times d_{\mathrm{head}}\times b_{\mathrm{elem}}\times n_{\mathrm{ctx}},
$$

其中 $n_{\mathrm{ctx}}=n^{\mathrm{in}}+n^{\mathrm{out}}$ 为上下文长度（此处按每序列输出到当前的总长度计），$b_{\mathrm{elem}}$ 为每元素字节数（FP16/BF16 为 2 B）。每 GPU 可并发的序列数约 $C_{\mathrm{KV}}=\lfloor M_{\mathrm{KV}}/M_{\mathrm{seq}}\rfloor$。容量可行性要求两条同时成立：

$$
\frac{L}{G}\le C_{\mathrm{KV}},\qquad G\ge \left\lceil\frac{\Lambda_{\mathrm{out}}}{u\,X_{r,\mathrm{tok}}}\right\rceil+R_{\mathrm{extra}},
$$

前者是显存/并发约束，后者是算力/吞吐约束；取两者中更紧的那个，并分别检查 prefill 与 decode（若 PD 分离）。此外，调度器的最大并发配置（如 `max_num_seqs`）、批内 token 预算与 CUDA Graph 捕获的静态缓冲也会限制实际并发，不能只用理论 KV 容量。

**成本模型**：设 GPU 数量为 $G$，每 GPU 小时综合成本 $c_{\mathrm{GPU}}$ 包含租用或折旧、能耗与配套开销；在时间 $H$ 小时内的总成本

$$
C_{\mathrm{total}}=G\,H\,c_{\mathrm{GPU}}+C_{\mathrm{storage}}+C_{\mathrm{network}}+C_{\mathrm{other}} .
$$

若每 GPU 的平均功率为 $P_{\mathrm{GPU}}$（kW）、PUE 为 $\mathrm{PUE}$、电价为 $p_e$（USD/kWh），则能耗部分为 $H\,G\,P_{\mathrm{GPU}}\,\mathrm{PUE}\,p_e$；若是自有 GPU，还要把采购价按折旧小时数摊销并加上维护，写成 $c_{\mathrm{own}}=P_{\mathrm{GPU}}/H_{\mathrm{life}}$ 再加运维；两种口径不能混用。**有效 token 成本**只把满足 SLO 且正常完成的输出 token 计入分母：

$$
\mathrm{CostPer1k}(tokens)=\frac{C_{\mathrm{total}}}{\text{有效输出 token 数}/1000}
=\frac{C_{\mathrm{total}}}{\text{goodput}_{\mathrm{tok}}\times H/1000}.
$$

若失败、超时、被拒绝或降级的 token 也算在分母里，成本会被人为压低；若把重试产生的 token 不计成本、或把空闲 GPU 不计租用费，则会系统性低估真实单位成本。

**假设**：同质 GPU（或按型号分组分别算）；模型/精度/并行配置固定；负载在统计窗口内可描述；成本为示意口径（不含汇率、合同折扣、税费等）；所有长度与并发按同一单位。后文手算统一使用十进制 GB（1 GB $=10^9$ B）与 GiB 注明处；模型与 GPU 数值仅作示例。

## 推导：从流量分布到副本数、PD 配比与成本

### 第一步：流量与工作量的两种口径

容量规划先算两个量：**请求率**和**token 率**。请求率决定队列、调度与每请求的固定开销（prefill 启动、采样、网络）；token 率决定计算/带宽与 KV 增长。两者都由同一组长度分布决定：

$$
\Lambda_{\mathrm{in}}=\lambda\,\mathbb{E}[n^{\mathrm{in}}],\qquad
\Lambda_{\mathrm{out}}=\lambda\,\mathbb{E}[n^{\mathrm{out}}],
$$

总 token 吞吐 $\Lambda=\Lambda_{\mathrm{in}}+\Lambda_{\mathrm{out}}$。输入 token 主要消耗 prefill 算力（注意力部分随长度近似二次增长，长上下文尤其明显），输出 token 主要消耗 decode 的权重/KV 读取与串行步数；因此同一请求率下，**输入长、输出短的负载**更吃 prefill，**输入短、输出长的负载**更吃 decode，容量配比会完全不同。若只知道“日请求数”与“平均总 token 数”，至少要拆成输入与输出两段，否则无法判断瓶颈阶段。

均值只决定“总工作量”，**分位数决定尾延迟与瞬时并发**。对输出长度分布，应至少给出 $P50$、$P95$、$P99$ 与最大值/截断上限。对同一批请求，计算资源按均值工作量配置可以保证长期吞吐，但一条 $P95$ 输出长度的请求可能占用 decode 数十秒（例如 2000 token × 30 ms/token = 60 s），在此期间它占用 KV 与批槽；如果并发上限按均值估计，长请求到来时会触发排队、抢占或 OOM。因此容量规划需要同时做两件事：用均值算总 token 工作量，用高分位算并发/KV 与 SLO 尾风险。

### 第二步：单副本曲线与副本数

单副本 goodput 随负载变化呈单峰：负载低时 goodput 随到达率增长，接近容量后 SLO 违约增加，goodput 反而下降（曲线推导见 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)）。规划时要在曲线上取**目标 SLO 下可稳定达到的 goodput** $X_r$，而不是取峰值点；否则任何小的波动都会把系统推入违约一侧。若把 SLO 收紧（更小的 TTFT/TPOT 阈值或更高的达标率），$X_r$ 会下降；如果只按更宽松的 SLO 测过，不能直接套用到严格 SLO。

在利用率余量 $u$ 与冗余 $R_{\mathrm{extra}}$ 下，副本数为

$$
G=\left\lceil\frac{\lambda_{\mathrm{peak}}}{u\,X_r}\right\rceil+R_{\mathrm{extra}} .
$$

这里隐含了“负载可以分担到所有副本”的假设：同模型副本可共享队列（见 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue) 的池化推导），若请求被绑定到特定副本/租户/缓存位置，池化收益下降，需要更大的 $G$。$R_{\mathrm{extra}}$ 的选择取决于可用性目标：单副本故障、滚动升级、机房维护或模型加载失败都可能让容量瞬时少一块；常见是 N+1 或按故障域（可用区）分别冗余。若压测与生产长度分布不一致，还应加 OOD 余量；若自动扩缩很快（模型加载秒级以内且有余量），$u$ 可以小一些，但冷启动时间通常会否决这一点。

**KV 交叉检查**：由 Little 定律得 $L$ 个并发请求，$L/G$ 必须不超过 $C_{\mathrm{KV}}$。KV 公式中 $n_{\mathrm{ctx}}$ 的长尾与 $H_{\mathrm{kv}}$（GQA/MLA 会显著降低）会强烈影响容量。即使算力公式给出 $G=10$，若 $L/G$ 超过 $C_{\mathrm{KV}}$，就需要更多 GPU、更激进的 KV 量化/压缩、更低的并发/批上限，或更短的上下文/输出限制。反之，若 $L/G$ 远小于 $C_{\mathrm{KV}}$，瓶颈在算力/带宽，增加 KV 压缩不能替代扩卡（但能改善长尾与并发余量）。

### 第三步：PD 分离的池配比

若采用 PD 分离，prefill 与 decode 的容量要分别算。设单 GPU 在各自 SLO 下的有效吞吐为 $P_p$（输入 token/s）与 $P_d$（输出 token/s），目标利用率为 $u_p,u_d$，则

$$
G_p=\left\lceil\frac{\Lambda_{\mathrm{in}}}{u_p P_p}\right\rceil+R_p,\qquad
G_d=\left\lceil\frac{\Lambda_{\mathrm{out}}}{u_d P_d}\right\rceil+R_d .
$$

配比

$$
\frac{G_p}{G_d}\approx\frac{\Lambda_{\mathrm{in}}}{\Lambda_{\mathrm{out}}}\cdot\frac{u_d P_d}{u_p P_p}
=\frac{\mathbb{E}[n^{\mathrm{in}}]}{\mathbb{E}[n^{\mathrm{out}}]}\cdot\frac{u_d P_d}{u_p P_p}
$$

由长度比与两阶段单位 GPU 效率共同决定。若 $P_p\gg P_d$（prefill 每卡每秒处理的 token 通常远多于 decode），即使输入较长，decode 也可能占更多卡；反之，长上下文/长提示会使 prefill 池迅速膨胀。**PD 分离不是省 GPU 的自动手段**：分离后两池各自要冗余、各自可能利用率不足，还要 KV 传输（带宽、延迟、缓存）与额外的队列；它的价值在于消除 prefill 对 decode 的干扰、允许两阶段用不同并行度/批策略，从而在严格 TTFT/TPOT 下提高 goodput（见 [DistServe](source:distserve)，OSDI 2024，同行评议；若需要解析配比模型，可参考 2026 预印本 [OSplit](source:provisioning-disagg-2026)）。容量规划时应分别用两阶段**单独测得的**曲线，而不是把共置曲线按比例切开。

### 第四步：输出长度分布与分位数

用 90/10 的长度混合说明为什么均值不够（数值见手算示例四）：$P95$ 请求的端到端时间可能远大于均值，KV 占用也按长度线性增长。规划上可把请求按输出长度分桶（例如短：≤128；中：129–512；长：>512），对每个桶估算请求占比、平均/高分位长度与吞吐；再分别回答：

- **算力容量**：用期望总 token 工作量 $\lambda\,\mathbb{E}[n^{\mathrm{out}}]$ 乘以每请求固定开销，除以单卡 goodput；
- **并发与 KV**：用 Little 定律与高分位 $T$，或用“长请求占比 × 长请求并发”估算 $L$，检查 $C_{\mathrm{KV}}$；
- **SLO 尾**：对长请求设置独立上限/队列/池（见 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue) 的长短分池），并在 SLO 中明确长请求是否按同一阈值考核。

如果长度分布随功能变化（例如推理模型输出 1000+ token、Agent 多轮累加历史），应使用**当前和预期分布**做敏感性分析，而不是沿用旧的平均值。

### 第五步：成本分解与有效 token 摊销

把小时成本拆成几项：

1. **GPU 租用或折旧**：租用按合同单价（可能含网络/存储）计；自有按采购价除以折旧小时数（如 3–5 年 × 年运行小时）加维护，再乘 GPU 数。空闲 GPU 同样产生折旧/租用，故实际成本对利用率非常敏感。
2. **能耗与散热**：$H\,G\,P_{\mathrm{GPU}}\,\mathrm{PUE}\,p_e$。$P_{\mathrm{GPU}}$ 应取该负载下的实测/功耗上限，而不是把 TDP 当实际值；不同 GPU、频率、利用率会变化（能耗口径见 [能耗与成本度量](unit:sys.hw.measure.energy) 与 [数据中心电力、散热与可靠性度量](unit:sys.hw.measure.power)）。
3. **存储**：模型权重（每个副本/适配器/版本各一份或共享存储上的读取）、KV 分层缓存/offload、日志、检查点与镜像；按容量与 IO 计费。多副本时重复的权重存储可能比想象中高；多模型/多 LoRA 可共享基座但仍有适配器与缓存存储。
4. **网络**：API 出网/跨区流量、负载均衡、PD 的 KV 传输、跨节点并行通信；按 GB 或按节点小时计。跨可用区的请求与 KV 传输可能既增加延迟又增加费用，放置时应尽量同区。
5. **编排与运维**：控制面、监控、空闲预留池、灰度/蓝绿副本、故障冗余；这些“非 GPU”成本在规模小时不可忽略，在成本报告中应显式列出。

有效输出 token 成本：$\mathrm{CostPer1k}=C_{\mathrm{total}}/(\mathrm{goodput}_{\mathrm{tok}}\cdot H/1000)$。**注意分母是 goodput 而不是原始吞吐**：超时、被拒绝、降级或失败重试的 token 都应计成本、不计有效产出（或单独列出降级收入/质量损失）。若一个系统 20% 的输出 token 未满足 SLO，则每有效 token 成本至少是“总 token 成本”的 1.25 倍；若重试产生重复计算，差距更大。

### 第六步：模型选择与推理感知的成本

单位 token 成本不只由部署决定，也由模型大小与训练配比决定。极简地看，稠密模型训练计算约 $C_{\mathrm{train}}\approx6ND$ FLOPs（$N$ 参数、$D$ 训练 token），推理每 token 约 $2N$ FLOPs（不含注意力随长度的项），若服务总量为 $T_{\mathrm{inf}}$ 个 token，则总算力约

$$
C_{\mathrm{total}}\approx 6ND + \eta\,2N\,T_{\mathrm{inf}},
$$

其中 $\eta$ 把推理硬件实际利用率、批处理、网络/内存瓶颈折算成等效算力系数。$T_{\mathrm{inf}}$ 很大时，第二项随 $N$ 线性增长；为了达到同样的质量，可能需要更小的 $N$ 与更多的训练 token，使总成本更低。**推理感知缩放律**（[Beyond Chinchilla-Optimal](source:inference-optimal-2024)，预印本，2024）正是把推理成本纳入 Chinchilla 式配比：作者报告对于约 10 亿次请求量级的推理需求，最优模型应比 Chinchilla-optimal 更小、训练更久；他们训练了 47 个不同规模的模型，发现质量在每参数 token 数很高（到 10,000）时仍可继续提升（具体系数与拟合依赖其数据与流程）。容量与成本规划因此要把“模型大小/质量/训练成本/推理量”作为一个整体；只比较每 GPU token/s 或只看模型标价，会选错总成本。

### 第七步：压测、冷启动与扩容时间线

容量曲线必须用可信压测得到。压测设计至少满足：

- **长度分布真实**：输入/输出长度按真实分布（或 BurstGPT 类 trace）采样，而不是固定 256/256；同时覆盖 P95/P99 长请求。
- **到达过程开环**：按到达率或 trace 发压，客户端不等响应就继续发下一条（或高并发混合），否则测不到排队；记录被拒绝/超时。
- **区分冷启动与稳态**：新副本的模型加载、CUDA Graph 捕获、JIT 编译、前缀缓存为空会让首批请求显著变慢；应分别报告“冷启动首请求”“预热后稳态”“模型切换后首批请求”。官方博客中 sleep mode 对首请求的改善（40 ms 级/秒级差异）说明，若不分开测，稳态容量会被冷启动污染或反过来掩盖问题（[vLLM sleep mode](source:vllm-sleep-blog)，官方博客，2025）。
- **多负载点**：至少在 50%、70%、90% 目标利用率与目标峰值附近测，得到 goodput 曲线；只测一个点无法知道离悬崖多远。
- **记录配置**：模型、量化、GPU 型号/显存、TP/PP、批上限、最大长度、引擎版本、SLO 阈值、是否开启前缀缓存/投机解码；这些都会改变容量（见 [性能剖析、基准与能耗](topic:sys.hw.measure) 的基准披露要求）。
- **故障与维护**：做单副本下线/滚动升级/慢节点测试，检查 $R_{\mathrm{extra}}$ 是否足够；检查扩容从触发到可服务的时间，纳入突发时间线。

**扩容时间线**：若副本从启动到可服务需要 $T_{\mathrm{ramp}}$（模型加载 + 预热），在突发期间积压会增加 $\Delta Q=\Delta\lambda\cdot T_{\mathrm{ramp}}$（若新副本增量上线前容量尚未提升）；容量规划要保证 $u$ 与队列上限能吸收这段积压，或提前预扩容/预留热副本。只靠“自动扩缩”而不留 headroom，会在最需要扩容的时刻撞上最长的加载延迟；这与 [冷启动、模型加载与弹性](unit:sys.inf.reliability.coldstart) 直接相关。

## 算法、伪代码与复杂度

下面的容量规划流程从 trace 统计与单副本曲线出发，输出副本数、PD 配比、瓶颈与单位成本。它是规划算法，不含在线调度逻辑。

```text
输入: 日请求量 R_day, 峰值窗口与系数 k_p, 长度分布(n_in, n_out 的分桶与分位),
      模型/GPU/精度/并行配置, 单副本 SLO-goodput 曲线 X_r(u)（或 token-step 模型）,
      目标 SLO(TTFT, TPOT), 利用率目标 u, 冗余 R_extra, 成本参数(c_GPU, P, PUE, p_e, storage, network)
输出: 副本数 G / PD 池 (G_p, G_d), 瓶颈判断, 每千/每百万有效 token 成本, 风险与敏感性
1 λ_avg ← R_day / 86400; λ_peak ← k_p × λ_avg
2 对每个长度桶 b 与整体: Λ_in ← Σ λ_peak × 占比_b × E[n_in|b]; Λ_out ← Σ λ_peak × 占比_b × E[n_out|b]
3 计算平均端到端 T_mean ≈ TTFT_mean + E[n_out] × TPOT_mean; 由 Little 定律 L_mean ← λ_peak × T_mean
4 计算 KV: M_seq(p95) ← 2 × L_layers × H_kv × d_head × b_elem × (n_in_p95 + n_out_p95)
   C_KV ← floor(M_KV / M_seq); 若 L_mean / G_candidate > C_KV 则标记 KV 瓶颈
5 由单副本曲线取目标 SLO 下的 X_r; G ← ceil(λ_peak / (u × X_r)) + R_extra
6 若 PD 分离:
      G_p ← ceil(Λ_in / (u_p × P_p)) + R_p; G_d ← ceil(Λ_out / (u_d × P_d)) + R_d
      检查两池的 KV/并发与 KV 传输带宽; 输出配比 G_p : G_d
7 若 L_mean / G > C_KV 或 P95 尾请求导致 SLO 风险:
      调整: 增加 G、缩短最大上下文/输出、KV 量化/压缩、减少并发或分池; 回到 4
8 估算 C_total ← G × H × c_GPU + 能耗(功率 × PUE × 电价 × G × H) + 存储 + 网络 + 其他
9 有效 token 成本 ← C_total / (goodput_tok × H / 1000) ; 同时给出每请求成本与 100% 利用率/空闲情形
10 回放真实 trace: 检查 P95/P99、goodput、拒绝率、扩容时间线; 对 k_p、长度分布、u、单卡 X_r 做敏感性分析
11 输出假设、置信区间与改动后的重算触发条件（模型/长度/引擎/硬件/SLO 变更）
```

复杂度：对长度桶的求和是 $O(B)$，桶数通常很小；Little 律与 KV 计算 $O(1)$；对 $\lambda$ 或配置做敏感性扫描 $O(|\Theta|)$；若用空间换时间地枚举配比/并行度，规模取决于候选配置数与 GPU 数但仍可在规划前离线完成。真正的误差来源不是计算复杂度，而是输入估计：$k_p$、长度分布、$X_r$ 是否来自真实负载，以及是否把冷启动/故障/传输算进了时间线。

## 手算示例

### 示例一：从日请求到副本数与 KV 交叉检查

假设每天 $R_{\mathrm{day}}=1{,}000{,}000$ 次请求，峰值系数 $k_p=4$（峰值窗口内到达率是日均的 4 倍），平均输入 500 token、输出 300 token。则

$$
\lambda_{\mathrm{avg}}=\frac{10^6}{86400}\approx11.57\ \text{req/s},\qquad
\lambda_{\mathrm{peak}}\approx46.30\ \text{req/s},
$$

$$
\Lambda_{\mathrm{in}}\approx46.30\times500=23{,}148\ \text{token/s},\qquad
\Lambda_{\mathrm{out}}\approx46.30\times300=13{,}889\ \text{token/s}.
$$

假设在 H100 80GB 上，7B BF16 模型、SLO（TTFT P95 ≤ 1 s、TPOT P95 ≤ 30 ms）下实测单副本 goodput 为 $X_r=2{,}000$ 输出 token/s，则单副本可承载 $2000/300\approx6.67$ req/s。取利用率目标 $u=0.7$、冗余 $R_{\mathrm{extra}}=1$：

$$
G=\left\lceil\frac{46.30}{0.7\times6.67}\right\rceil+1
=\left\lceil\frac{46.30}{4.67}\right\rceil+1
=10+1=11\ \text{块 GPU}.
$$

对比不考虑余量与冗余：$46.30/6.67\approx6.94$，向上取整为 7 块。也就是说，峰值系数、70% 余量与 N+1 冗余把 7 块推到 11 块；若容量报告只写“7 块”，在实际峰值或单卡维护时就会违约。

**KV 交叉检查**：取 7B 模型 32 层、GQA 8 个 KV 头、每头 128 维、FP16（2 B），则每 token KV 为 $2\times32\times8\times128\times2=131{,}072$ B $=128$ KiB。平均请求的上下文长度约 $500+300=800$ token，每序列约 $800\times128\ \text{KiB}=102{,}400\ \text{KiB}\approx100$ MiB。设每 GPU 留 40 GiB（约 42.9 GB）给 KV，则可并发约 $40\,960\ \text{MiB}/100\ \text{MiB}\approx409$ 条序列。

用 Little 定律估算平均并发：取 TTFT 约 0.4 s、TPOT 约 30 ms，平均端到端

$$
T\approx0.4+(300-1)\times0.030=0.4+8.97=9.37\ \text{s},
$$

$L\approx46.30\times9.37\approx434$ 个请求；分到 11 块 GPU 上约 39.4 个请求/GPU，对应 KV 约 $39.4\times100\ \text{MiB}\approx3.85\ \text{GiB}$，远小于 40 GiB。因此在本组平均长度下，**算力/吞吐是瓶颈，KV 不是**。但如果输出长度升到 4000 token（上下文 4500 token），每序列 KV 约 $4500\times128\ \text{KiB}\approx562.5$ MiB，且端到端约 120 s，按同样请求率 Little 并发约 $46.3\times120\approx5{,}556$ 个，每 GPU 约 505 个，KV 需求约 277 GiB/GPU，显然不可能；此时 KV 与 TPOT SLO 都会成为硬瓶颈，必须缩短输出/上下文、压缩 KV、增加 GPU 或限制长请求比例。这个对照说明：**均值下的“计算受限”不代表长尾/长上下文下仍如此。**

### 示例二：成本分解与有效 token 成本

对上例 11 块 GPU 做小时成本估算。假设（仅为演示）：

- GPU 租用/折旧 2.50 USD/GPU·h；
- 每 GPU 平均功率 0.7 kW（高利用率），PUE 1.3，电价 0.10 USD/kWh，则能耗成本 $0.7\times1.3\times0.10=0.091$ USD/GPU·h；
- 存储、网络、编排合计 0.05 USD/GPU·h。

于是 $c_{\mathrm{GPU}}\approx2.50+0.091+0.05=2.641$ USD/GPU·h，11 块合计

$$
C_{\mathrm{hour}}\approx11\times2.641=29.05\ \text{USD/h}.
$$

在峰值输出 13,889 token/s 下，每小时有效输出为 $13{,}889\times3600=5.00\times10^7$ token $=50{,}000$ 千 token，故

$$
\mathrm{CostPer1k}\approx\frac{29.05}{50{,}000}\approx5.81\times10^{-4}\ \text{USD/千 token}
=0.581\ \text{USD/百万 token}.
$$

每请求成本约 $29.05/(46.30\times3600)\approx0.000174$ USD；按 300 输出 token 摊，$0.000174/0.3\approx5.81\times10^{-4}$ USD/千 token，与上式一致。

但如果这 11 块 GPU 整天都在线，而平均到达率只有 11.57 req/s（平均输出 $11.57\times300=3{,}472$ token/s），每日成本 $29.05\times24=697.2$ USD，日有效 token 为 $10^6\times300=3.0\times10^8$，则每百万 token 成本约

$$
\frac{697.2}{300}\approx2.324\ \text{USD/百万 token},
$$

是峰值小时口径的 4 倍。这正是“按峰值买、按均值用”的闲置成本；缓解手段包括自动扩缩、把不同峰值时段的模型/负载统计复用、把离线批处理安排到低谷、或通过量化/小模型降低单卡成本（但需核对质量）。如果实际只有 80% 的 token 满足 SLO，则每**有效** token 成本再乘以 $1/0.8=1.25$；失败重试还会进一步放大。

### 示例三：PD 分离池配比随长度比变化

沿用峰值流量：输入 23,148 token/s、输出 13,889 token/s。假设在相同 SLO 下，单独测得 prefill 单卡有效吞吐 $P_p=25{,}000$ 输入 token/s、decode 单卡有效吞吐 $P_d=2{,}500$ 输出 token/s，两池目标利用率 $u_p=u_d=0.7$，暂不计冗余：

$$
G_p=\left\lceil\frac{23{,}148}{0.7\times25{,}000}\right\rceil=\lceil1.323\rceil=2,\qquad
G_d=\left\lceil\frac{13{,}889}{0.7\times2{,}500}\right\rceil=\lceil7.937\rceil=8.
$$

两池合计 10 块（若各自加 1 块冗余则 3+9=12 块，需与共置方案的实测 goodput 比较，不能直接说 PD 更省）。改变长度分布，配比会明显变化：

| 输入均值 | 输出均值 | $\Lambda_{\mathrm{in}}$（tok/s） | $\Lambda_{\mathrm{out}}$（tok/s） | $G_p$ | $G_d$ | 说明 |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 500 | 300 | 23,148 | 13,889 | 2 | 8 | 输出主导 decode |
| 4000 | 100 | 185,185 | 4,630 | 11 | 3 | 长提示主导 prefill |
| 200 | 2000 | 9,259 | 92,593 | 1 | 53 | 长输出主导 decode |

计算例：第二行 $G_p=\lceil185{,}185/(0.7\times25{,}000)\rceil=\lceil10.58\rceil=11$，$G_d=\lceil4{,}630/1{,}750\rceil=\lceil2.65\rceil=3$；第三行 $G_d=\lceil92{,}593/1{,}750\rceil=\lceil52.91\rceil=53$。这些数字依赖上面假设的 $P_p,P_d$（真实值必须按模型/GPU/长度/SLO 实测），但它们说明**“多少卡给 prefill、多少卡给 decode”不是固定常数**；用固定 1:1 或按平均总 token 配比会在长提示/长输出业务下严重失衡。另外，输入/输出长度分布会同时改变 $P_p,P_d$ 与 KV 规模，解析模型（如 [OSplit](source:provisioning-disagg-2026)，2026 预印本）正是在给定模型、加载策略（批大小、最大序列长度）与硬件下估计这种效率并求配比；其结论应作为起点，用目标负载的 trace 与实测校准。

### 示例四：长度分布、均值与 P95 的容量差异

设 90% 请求输入 300、输出 100 token，10% 请求输入 1000、输出 1000 token；取 TTFT 0.3 s、TPOT 20 ms。短请求端到端 $0.3+99\times0.02=2.28$ s；长请求 $0.3+999\times0.02=20.28$ s。平均输出长度为 $0.9\times100+0.1\times1000=190$，平均端到端 $0.9\times2.28+0.1\times20.28=4.08$ s，而 P95 端到端为 20.28 s（样本足够大时按长请求桶）。若按平均端到端 4.08 s 算 Little 并发，得到 $L_{\mathrm{mean}}=\lambda\times4.08$；但长请求到来时，单条长请求占用 20 s 的 KV 与批槽，KV 也按 900–2000 token 的上下文而非 400 token 计算。规划时应该用平均工作量算总算力（190 token/请求），同时用高分位长度算 KV/并发余量与 SLO 尾；如果长请求与短请求混在同一队列，长请求还会造成队头阻塞（见 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue)），需要分池或限制长请求比例。

## 变体、对比与权衡

| 容量方案 | 容量如何确定 | 优点 | 代价与风险 | 适合场景 |
| --- | --- | --- | --- | --- |
| 静态按峰值 + N+1 | 峰值 QPS × 单卡 goodput + 冗余 | 简单、可预测、故障时仍有余量 | 闲置成本高；峰值系数估错就违约或浪费 | 负载稳定、SLO 严格、扩缩慢 |
| 静态 + 自动扩缩 | 按队列/等待时间/利用率触发，预留 headroom | 降低低峰成本；吸收增长 | 冷启动/模型加载滞后；振荡；需预热池 | 有日/周波动、模型可快速加载 |
| 多模型统计复用 | 聚合需求分位 + 切换/休眠策略 | 提高利用率；降低峰值 GPU 数 | 干扰、切换成本、隔离复杂 | 多模型、请求稀疏且忙闲独立（见 [多模型复用](unit:sys.inf.serving.multiplex)） |
| 量化/小模型/蒸馏 | 改变 $X_r$ 与质量 | 降低每 token 显存与算力成本 | 质量下降、精度验证、可能需要重训/校准 | 成本敏感、质量可接受、边缘/高吞吐 |
| PD 分离 | 分别测 prefill/decode 曲线并配比 | 消除阶段干扰；可分别优化 TP/批 | 两套冗余、KV 传输、配比随负载漂移 | 严格 TTFT/TPOT、阶段特征差异大 |
| 缓存/前缀复用/offload | 提高命中率、降低重复 prefill | 降低平均成本与 TTFT | 命中率依赖负载；多租户隔离与一致性成本 | 多轮、RAG、Agent、长系统提示 |
| 离线批处理/错峰 | 把非实时任务放到低谷/低优先级池 | 利用闲置容量与低电价 | 交付时延；与在线争抢资源 | 可延迟任务、批量生成/评测 |
| 预留实例/长期合同 | 按承诺用量换折扣 | 可预测成本更低 | 承诺刚性；需求下降时闲置 | 基线负载明确 |

| 规划方法 | 输入 | 能回答的问题 | 盲点/误差来源 |
| --- | --- | --- | --- |
| 平均 QPS × 平均 token / 单卡峰值 | 日均请求、平均长度、标称吞吐 | 粗数量级 | 低估峰值、SLO、KV、空闲与失败；只能做早期预算 |
| 单副本 goodput 曲线 + 峰值 + 冗余 | 实测曲线、$k_p$、$u$、冗余 | 需要多少副本；多少余量 | 曲线是否在真实长度/SLO 下测；跨副本池化与路由 |
| Little 定律 + KV 容量 | 到达率、端到端时间、KV 公式 | 并发是否装得下；计算 vs KV 瓶颈 | 尾部分布、长请求占比、KV 碎片与预留 |
| 长度分桶 + 分位规划 | 输入/输出分布、SLO 分位 | 尾请求与 KV；长短混排风险 | 分桶粒度；长尾样本不足 |
| PD 解析模型（如 OSplit） | 模型、批/最大长度、GPU/框架、SLO | prefill/decode 最优配比与 GPU 数 | 建模假设、硬件/内核实现、真实 trace 偏离（2026 预印本） |
| 推理感知缩放律 | 训练/推理量、成本、质量目标 | 选多大模型、训练多久总成本更低 | 经验拟合、数据/流程依赖、质量阈值主观 |
| trace 回放/压测 | 真实或合成 trace、配置 | SLO 下 goodput、突发与扩容时间线 | trace 代表性、压测环境与生产差异 |

| 成本项 | 单位 | 主要驱动 | 如何计入/优化 |
| --- | --- | --- | --- |
| GPU 租用/折旧 | USD/GPU·h 或采购价/寿命 | GPU 型号、合同、利用率 | 计入总成本；对比租用与自有；按峰值与均值差异优化 |
| 能耗与散热 | kWh × USD/kWh × PUE | 功率、利用率、PUE、电价 | 用实测功率；优化 PUE、冷却、利用率与错峰 |
| 存储 | USD/GB·月 或 IO 费用 | 模型副本/版本、KV offload、日志 | 共享存储/权重缓存、去重、分层、清理 |
| 网络 | USD/GB 或带宽费 | API 出网、跨区、PD KV 传输、并行通信 | 同区放置、压缩、缓存、减少跨区调用 |
| 编排/监控/冗余 | USD/h 或人力 | 控制面、预留池、蓝绿/灰度、监控 | 纳入成本；避免过度预留与静态分区浪费 |
| 无效/失败 token | 机会成本 | 超时、拒绝、降级、重试、被丢弃输出 | 用 goodput 做分母；降低失败率与重试放大 |

## 常见误区、反例与失效条件

1. **误区：用“平均 QPS × 平均 token 数 ÷ 单卡峰值吞吐”就能定容量。** 峰值可能是均值的 3–10 倍；单卡峰值吞吐通常不是目标 SLO 下的 goodput；平均长度掩盖长输出与 KV 峰值。示例一中 7 块（无余量）与 11 块（峰值+余量+冗余）差了 57%；若长度分布还有长尾，差值更大。至少要用峰值窗口、SLO 下 goodput、KV 与冗余四件事一起算。
2. **误区：GPU 利用率越高成本越低。** 单看利用率会忽略 SLO 违约与排队；为达到 95% 利用率而把系统压在悬崖边，可能让 goodput 下降、每有效 token 成本上升。成本应按有效 token 与总拥有成本（含能耗、存储、网络、冗余）衡量，而不是按 GPU 占用率。
3. **误区：小模型一定更便宜。** 小模型每 token 算力低，但可能质量不足，需要更多重试、验证、检索或更大训练量；推理感知缩放律指出最优模型大小取决于推理总量与训练成本（[inference-optimal-2024](source:inference-optimal-2024)）。另外，小模型可能受内存带宽上限约束、GPU 利用率不一定高，单位 token 成本未必随参数线性下降。应比较“达到同等任务质量与 SLO 的总成本”，而非只比单 token 价格。
4. **误区：PD 分离一定省 GPU。** PD 需要两套池、各自冗余与 KV 传输；若输入/输出比例与单卡效率不匹配，两池可能都利用不足。它的收益来自消除 prefill/decode 干扰、允许两阶段用不同并行/批策略，从而提高严格 SLO 下的 goodput；是否划算要用同负载下共置 vs 分离的实测 goodput 与总成本比较，不能只看某一阶段更快。
5. **误区：压测只测稳态就够。** 新副本冷启动、CUDA Graph 捕获、JIT 编译、空前缀缓存会让首批请求显著更慢；只用稳态曲线做容量会低估上线/故障/扩缩时的尾延迟，只报冷启动又会低估稳态容量。必须分开报告，并把模型加载时间纳入扩容时间线。
6. **误区：KV 容量不会先成为瓶颈。** 在长上下文、长输出、高并发或小显存 GPU 上，KV 可能先于算力耗尽（示例一对照）；KV 碎片、预留与 `max_num_seqs` 还会进一步限制并发。容量规划要同时算 Little 并发与 KV 公式，并用真实最大上下文/分位长度，而不是只用平均长度。
7. **误区：容量规划是一次性的。** 模型版本、量化、引擎、长度分布、peak factor、SLO、定价与硬件都会变化；例如上线推理模型后输出长度可能翻数倍，Agent 多轮让上下文持续增长，量化/剪枝后单卡吞吐变化。任何一项变化都可能让原来的副本数与成本模型失效，应规定重算触发条件与监控指标。
8. **误区：成本就等于 GPU 租金。** 能耗（尤其高利用率与高 PUE）、存储（多副本权重/缓存）、跨区网络与编排开销都可能显著；空闲 GPU 的折旧/租用费不会因为没请求而消失。只算 GPU 租金会低估真实单位成本，尤其在低利用率或 PD 多池场景。

**失效条件**：长度分布或峰均比估计错误；单卡 goodput 曲线在固定长度/SLO 下测得而线上负载不同；未计冷启动/模型加载/扩容滞后；KV 长尾或碎片超出预留；多租户/多模型争用导致单卡有效吞吐下降；GPU 型号、显存、精度或软件版本变化；故障/维护使冗余不足；价格/合同与电价变化；把失败请求、重试与降级 token 当作有效 token。出现这些情况时应重新收集 trace 与曲线，而不是继续沿用旧表格。

## 2024 年后的前沿与开放问题

- **PD 分离的解析容量模型与 GPU 配置。** OSplit（[provisioning-disagg-2026](source:provisioning-disagg-2026)，预印本，2026）把可用 GPU 资源（节点内 scale-up 域）划分为 prefill 与 decode worker，基于容量模型（输入模型参数、加载策略如批大小与最大序列长度、推理框架 vLLM 的行为）计算效率，先求最优的 collective generation 策略，再求 prefill/decode 最优拆分；作者在 H100 NVL8 与 GB300 NVL72 上使用 vLLM 与 FlashAttention 内核评测，报告预测吞吐/延迟与实测接近。它把 PD 容量规划从“经验试配比”推进到“给定模型/硬件/负载求解析配比”，但仍是 2026 预印本，结论依赖其建模假设、内核与硬件配置，且需要目标负载 trace 校准。
- **推理感知的缩放律与模型选择。** [Beyond Chinchilla-Optimal](source:inference-optimal-2024)（预印本，2024）把推理成本纳入 Chinchilla 式缩放律，报告对约 10 亿请求的推理需求，最优模型应比 Chinchilla-optimal 更小、训练更长；作者训练 47 个模型验证，并观察到质量在每参数 10,000 token 时仍可提升。这为“为推理量选模型”提供了成本框架，但拟合系数、数据与训练流程相关，不能直接外推到任意架构或硬件。
- **真实工作负载 trace 与标准基准。** BurstGPT（[burstgpt-2024](source:burstgpt-2024)，预印本，2024）提供约 1,031 万条、跨 213 天的 Azure OpenAI GPT 服务 trace，覆盖并发突发、会话间隔、请求—响应长度关系与失败；MLPerf Inference: Datacenter（[mlperf-inference](source:mlperf-inference)，标准，2025）提供 SingleStream/MultiStream/Server/Offline 场景与延迟约束规范。前者可用于校准到达与长度分布，后者可用于可复现地报告单副本曲线与配置；二者都不能替代业务自己的 SLO 与长度分布。
- **以 goodput 为目标的服务容量。** DistServe（[distserve](source:distserve)，OSDI 2024，同行评议）在 TTFT 与 TPOT 约束下优化每 GPU 的 goodput，并联合资源分配与并行策略，说明容量数字必须绑定 SLO 与阶段资源，而不是单个最大吞吐。其评测报告相对基线可多服务 7.4× 请求或收紧 SLO 12.6×，前提是特定模型、长度与硬件配置。
- **运营可观测性。** vLLM 的 Metrics 文档（[vllm-metrics-doc](source:vllm-metrics-doc)，官方文档，2025）提供队列时间、prefill/decode 时间、running/waiting/swapped、输入/输出 token 数与准入拒绝等指标，使容量模型可以用线上真实分桶数据而不是仅靠离线压测进行校准；同时，sleep mode 等模型切换机制（[vLLM sleep mode](source:vllm-sleep-blog)，官方博客，2025）让“按需加载”的成本可测，为多模型容量规划提供新变量（见 [多模型复用与统计复用](unit:sys.inf.serving.multiplex)）。

开放问题：① 如何在真实 trace 下联合优化模型大小、并行配置、PD 配比与副本数，使总成本（含训练摊销、能耗与失败）最小，而不是只优化单点吞吐？② 解析容量模型如何适配动态长度分布、连续批处理与非确定性的调度/缓存行为，并能给出置信区间？③ 推理模型与 Agent 负载的输出长度不可预测、多轮调用与工具等待让“请求”与“会话”边界模糊，容量与 SLO 应如何定义（见 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)）？④ 多租户/多模型共享容量时，如何为每租户提供可验证的容量保证（与 [多租户隔离与配额](unit:sys.inf.reliability.tenant) 相关）？⑤ KV 分层/offload、前缀缓存命中率与网络带宽如何进入单位成本模型？⑥ 能耗与碳排如何与延迟/成本一起纳入容量决策（见 [性能剖析、基准与能耗](topic:sys.hw.measure)）？⑦ 公开的容量模型与结果能否在更多模型、GPU 与真实 trace 上复现，避免只报告最佳配置？

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，供自测使用，并非企业真题。

**1. 计算：每天 200 万请求，峰值系数 5，平均输出 300 token；某 H100 上 7B 模型在目标 SLO 下单副本 goodput 为 2,000 输出 token/s；目标利用率 70%，需要 N+1 冗余。至少需要多少块 GPU？** 平均 $2\times10^6/86400\approx23.15$ req/s；峰值 $5\times23.15\approx115.7$ req/s；输出需求 $115.7\times300\approx34{,}722$ token/s。单卡有效容量 $0.7\times2000=1400$ token/s，故 $\lceil34{,}722/1400\rceil=\lceil24.8\rceil=25$，加 1 块冗余为 26 块。若忽略峰值/余量/冗余，$2\times10^6\times300/(86400\times2000)\approx3.47$ 块，严重低估。

**2. 计算：到达率 50 req/s，平均端到端 8 s，按 Little 定律平均并发多少？若每 GPU 的 KV 只能支持 150 条并发，至少需要几块 GPU？若计 30% 余量呢？** $L=50\times8=400$ 个并发；仅按并发需 $\lceil400/150\rceil=3$ 块，若留 30% 余量，需要支持 $400\times1.3=520$ 并发，$\lceil520/150\rceil=4$ 块；同时要与吞吐算出的 GPU 数取大者。若长请求使平均端到端升到 20 s，$L=1000$，则需 $\lceil1000\times1.3/150\rceil=9$ 块——尾/长度变化会比 QPS 变化更伤。

**3. 计算：10 块 GPU 每块综合成本 3 USD/h，系统输出 goodput 为 20,000 token/s；每千 token 成本是多少？若只有 60% 的输出 token 满足 SLO，每千有效 token 成本又是多少？** 总成本 30 USD/h；有效输出 $20{,}000\times3600=72{,}000$ 千 token/h；每千 token $30/72{,}000\approx4.17\times10^{-4}$ USD，即约 0.417 USD/百万 token。若 60% 满足 SLO，有效输出 43,200 千 token/h，成本 $30/43{,}200\approx6.94\times10^{-4}$ USD/千 token（约 0.694 USD/百万）。被拒绝/超时/降级的 token 仍耗资源，必须计入总成本。

**4. 计算：95% 请求输出 100 token、5% 输出 1000 token；TTFT 0.3 s、TPOT 20 ms。求平均输出长度、平均端到端与 P95 端到端（按长请求桶）。容量规划应分别用哪个量做什么？** 平均输出 $0.95\times100+0.05\times1000=145$ token。短请求 E2E $0.3+99\times0.02=2.28$ s；长请求 $0.3+999\times0.02=20.28$ s；平均 E2E $0.95\times2.28+0.05\times20.28=3.18$ s；P95 约 20.28 s。总 token 工作量用平均输出 145 计算；KV/并发余量与尾延迟用 P95/长请求桶（约 1000 token、20 s）计算；如果长请求单列池或限制比例，需分别规划。

**5. 诊断与设计：某服务平均 GPU 利用率只有 40%，但每天下午 P95 TTFT 仍超 SLO。可能原因与改进方向？** 可能原因：峰值系数远高于平均（下午高峰到达率是均值的数倍）；长度分布（长输入/长输出）与压测时不同；单副本 goodput 是在不同 SLO/长度下测的；队列/路由不均、KV 在长请求时接近上限、前缀缓存命中率下降；冷启动或扩缩滞后；多租户/多模型争用；测量口径混用（含网络/包含被拒请求等）。改进：用分钟级 trace 看峰值与长度分布，重测目标 SLO 下的单卡 goodput 曲线，按分桶与 Little 定律检查 KV/并发，检查路由与扩容时间线，必要时按长短分池、预留 burst 余量、加 N+1 与缓存/量化，并把有效 token 成本重新核算。不要仅凭“平均利用率低”就断定不需要扩容。

## 参考资料

- [DistServe](source:distserve)：同行评议（OSDI 2024）；以 TTFT/TPOT 约束下的 goodput 为容量目标，并联合 prefill/decode 资源分配与并行策略。
- [BurstGPT](source:burstgpt-2024)：预印本（2024）；约 1,031 万条、213 天真实 LLM 服务 trace，用于校准到达突发与请求/响应长度分布。
- [Analytical Modeling and Optimal GPU Provisioning for Disaggregated LLM Inference](source:provisioning-disagg-2026)：预印本（2026）；OSplit 解析容量模型与 PD 分离的最优 GPU 配比，在 H100/GB300 与 vLLM 上评测；结论依赖建模假设。
- [Beyond Chinchilla-Optimal](source:inference-optimal-2024)：预印本（2024）；把推理成本纳入缩放律，讨论推理需求对最优模型大小与训练量的影响。
- [MLPerf Inference: Datacenter](source:mlperf-inference)：MLCommons 标准（2025）；SingleStream/MultiStream/Server/Offline 场景、延迟约束与可复现报告规范。
- [Metrics - vLLM](source:vllm-metrics-doc)：官方文档（2025）；队列、prefill/decode 时间、token 数与拒绝等指标，用于容量校准与监控。
- [Zero-Reload Model Switching with vLLM Sleep Mode](source:vllm-sleep-blog)：官方博客（2025）；冷启动/唤醒与模型切换时间对扩容与容量时间线的影响。
- [AlpaServe](source:alpaserve)：同行评议（OSDI 2023）；统计复用与模型并行对多模型容量与突发吸收的参考。

## 覆盖检查与边界

本单元覆盖本条目的全部要点：① 由峰值 QPS 与平均 token 数估算所需吞吐，再按单副本实测 goodput 曲线取副本数（示例一与伪代码）；② 预留 burst 余量与故障冗余（$k_p$、$u$、N+1 与扩容时间线），避免利用率假设过于乐观；③ 把成本分解为 GPU 折旧/租用、能耗（含 PUE）、存储与网络，并按有效 token 摊销（示例二与成本表）；④ 压测覆盖真实长度分布与并发、区分冷启动与稳态，使用真实 trace 与基准规范；⑤ 按输出长度分布与分位数估算容量（示例四），为 PD 分离分别规划 prefill/decode 池并展示配比随长度比变化（示例三），用 BurstGPT 等真实 trace 校准到达与长度分布；同时把推理感知缩放律纳入模型选择与成本讨论。边界：批处理/连续批处理/抢占/显存预算的实现细节归 [连续批处理与内存管理](topic:sys.inf.batching)；Prefill-Decode 分离机制、KV 传输与路由放置归 [分布式推理与分离部署](topic:sys.inf.distributed)（尤其 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)、[KV 传输与缓存中心架构](unit:sys.inf.distributed.kv-transfer)、[路由、弹性与多实例调度](unit:sys.inf.distributed.routing)）；指标与 goodput 的精确定义归 [TTFT、TPOT 与 SLO](unit:sys.inf.serving.metrics)；排队、突发、准入与降级策略归 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue)；多模型统计复用与休眠切换归 [多模型复用与统计复用](unit:sys.inf.serving.multiplex)；多 LoRA 的适配器成本模型归 [多 LoRA 与多适配器服务](unit:sys.inf.serving.lora)；故障恢复、冷启动与多租户配额的生产语义归 [可靠性、容错与多租户](topic:sys.inf.reliability)；能耗与成本的测量方法归 [性能剖析、基准与能耗](topic:sys.hw.measure)。本单元只做容量与成本的建模、估算与规划。
