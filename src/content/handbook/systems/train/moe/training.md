---
uid: sys.train.moe.training
kind: unit
title: "MoE 训练配方、FP8 与吞吐"
description: "从系统工程角度讲清 EP/TP/DP/PP 的 4D 组合与每卡显存约束、FP8 专家 GEMM 与通信缩放、按激活参数计算的 MoE FLOPs/MFU、负载与 loss 稳定性监控回滚，以及 upcycle 与持续预训练的系统代价。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

MoE 训练把“模型有多大”和“每个 token 算多少”拆成两个数：DeepSeek-V3 有 671B 总参数，但每个 token 只激活 37B；Qwen3 的 MoE 系列用 128 个专家、每 token 激活 8 个。总参数决定权重/专家状态显存、检查点大小与专家并行需求；激活参数决定每 token 的 FLOPs、MFU 分母与数据效率。两者混淆会让 MFU 虚高十几倍，容量规划也会失真。与此同时，MoE 训练把 4D 并行（EP、TP、DP、PP）的取舍、FP8 低精度、跨节点 all-to-all 与路由稳定性耦合在一起：EP 摊薄专家权重却可能挤占 DP、增加通信；FP8 减半权重与 dispatch 字节却要求高精度累加与层级别回退；路由器持续变化，负载不均与 loss spike 需要监控与回滚。

DeepSeek-V3 报告提供了一个可对照的样本：2048 张 H800，16 路 PP、64 路 EP（跨 8 节点）、ZeRO-1 DP，不使用 TP；14.8T 训练 token；预训练 2664K H800 GPU 小时（约每万亿 token 180K GPU 小时），全流程 2.788M GPU 小时；报告称全程无不可恢复的 loss spike、未回滚；FP8 混合精度、细粒度量化、DualPipe 与无辅助损失均衡共同支撑该结果。这些是特定模型/硬件/配方的报告值，不是普适保证，但构成了“4D 组合 + FP8 + 吞吐 + 稳定性”的完整案例。

学完本单元，你应能：① 写出 MoE 激活参数与 FLOPs 公式，按激活参数与路由 token 计算 MFU/HFU；② 推导 EP/TP/DP/PP 对每卡权重、梯度、优化器状态的约束并完成一个 4D 显存手算；③ 解释 FP8 专家 GEMM 的细粒度量化、累加与通信缩放及其稳定性风险；④ 列出负载不均、路由抖动与 loss 稳定性的监控指标与回滚流程；⑤ 分析从稠密 upcycle 到 MoE 或持续预训练的系统约束与成本。

## 先修与直觉

需要 [并行策略](topic:sys.train.parallel) 的 [DP/FSDP](unit:sys.train.parallel.dp)、[TP](unit:sys.train.parallel.tp)、[PP](unit:sys.train.parallel.pp)、[EP](unit:sys.train.parallel.ep)；[显存管理与重计算](topic:sys.train.memory) 的 [混合精度与优化器状态](unit:sys.train.memory.mixed) 与 [激活检查点与重计算](unit:sys.train.memory.activation)；[低精度数值格式与训练数值](topic:sys.hw.precision) 的 [FP8/FP4 训练配方](unit:sys.hw.precision.training) 与 [数值格式、舍入](unit:sys.hw.precision.formats)；[吞吐、MFU 与成本](topic:sys.train.efficiency) 的 [MFU 与有效算力](unit:sys.train.efficiency.mfu)。本单元不重讲 TP/PP 原语、重计算机制或 FP8 格式，只讲它们在 MoE 里的组合；all-to-all 见 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)，负载均衡见 [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)，grouped GEMM/路由重放见 [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels)。

直觉上，MoE 训练是一张预算分配表：总卡数 $G$ 先分给 DP、PP、TP、EP；PP 切层，EP 切每层专家，TP 切单层矩阵，DP 复制模型并切数据、用 ZeRO/FSDP 分片优化器状态。专家权重是大头但可按 EP 摊薄；注意力、共享专家等稠密部分在 EP 间复制，只能靠 TP/PP/DP 摊薄；激活与通信 buffer 随 micro-batch 与 token 数走。FP8 同时改变三件事：Tensor Core 峰值（约 2 倍）、权重/激活/dispatch 字节（约减半）与数值行为（需要缩放与高精度累加）。MFU 只能用“每个 token 真正激活的参数”来算，否则会把稀疏性误当效率。

边界：这张表假设同构 GPU、均匀网络与均匀路由；真实集群有慢卡、拓扑差异与路由偏斜，需要 [集群调度、容错与检查点](topic:sys.train.cluster) 配合；它也不覆盖 MoE 架构选型（专家数、细粒度、共享专家）的理论依据，那是 [混合专家模型（MoE）](topic:core.arch.moe) 的内容。

## 定义、符号与假设

| 符号 | 含义 | 口径 |
| --- | --- | --- |
| $P_{\text{total}}$、$P_{\text{act}}$ | 总参数、每 token 激活参数 | 参数个数 |
| $P_{\text{dense}}$、$P_{\text{routed}}$、$P_{\text{shared}}$ | 每 token 必用参数（注意力/嵌入/输出头/归一化等）、全部路由专家、全部共享专家 | 不含 MoE FFN 的路由部分 |
| $E$、$k$、$T$、$G$ | 路由专家数、激活数、训练步 token 数、总 GPU 数 | $G=DP\cdot PP\cdot TP\cdot EP$（无 CP/SP 时） |
| $t_{\text{step}}$、$P_{\text{peak}}$ | 步墙钟时间、所用精度稠密峰值 | BF16 989、FP8 1979 TFLOPS（H100/H800 级厂商标称） |

**定义（激活参数）**：在不考虑路由重复、每 token 恰好选 $k$ 个不同路由专家的平均口径下，

$$
P_{\text{act}}=P_{\text{dense}}+P_{\text{shared}}+\frac{k}{E}\,P_{\text{routed}}.
$$

共享专家每 token 都参与，全量计入；路由专家按 $k/E$ 期望计入。用 DeepSeek-V3 核对：58 个 MoE 层、每层 256 个路由专家（单专家 $3\times7168\times2048\approx44.04$M 参数）、top-8、1 个共享专家，路由激活 $58\times8\times44.04\text{M}\approx20.43$B、共享约 2.55B，加注意力/嵌入/前 3 层稠密 FFN 合计约 37B，与报告一致。不同来源是否计入嵌入/输出头/共享专家可能不同，比较 MFU 前必须对齐口径。

**定义（训练 FLOPs 与 MFU/HFU）**：按 6N 经验法则，前向每参数每 token 约 2 FLOPs、反向约 4 FLOPs，故

$$
F_{\text{step}}\approx 6\,T\,P_{\text{act}},
\qquad
\mathrm{MFU}=\frac{6\,T\,P_{\text{act}}}{t_{\text{step}}\cdot G\cdot P_{\text{peak}}(\text{precision})}.
$$

更完整地还要加注意力长序列项（每层每 token 约 $4sd$ FLOPs，因果可减半；$s$ 为序列长度、$d$ 为宽度，精确系数依实现）、路由门控项（每 MoE 层每 token 约 $2dE$）与重算；重算与全部浮点运算用 HFU（$\mathrm{HFU}=F_{\text{actual}}/(t_{\text{step}}GP_{\text{peak}})$）计。MFU/HFU 都必须注明精度峰值、是否含注意力项、$P_{\text{act}}$ 口径。

**定义（每卡状态）**：设优化器状态每参数 $b_{\text{optim}}$ 字节（FP32 主权重 4 + FP32 两矩 8，或 BF16 两矩 4；经典 BF16 口径含权重/梯度/主权重/两矩共 16 B/参数，见 [混合精度与优化器状态](unit:sys.train.memory.mixed)）。对路由专家，每卡参数约 $P_{\text{routed}}/(PP\cdot EP)$，梯度同量级；ZeRO-1 按 DP 分片优化器状态，故每卡路由专家优化器状态约 $b_{\text{optim}}P_{\text{routed}}/(PP\cdot EP\cdot DP)$。稠密部分每卡参数约 $P_{\text{dense}}/(PP\cdot TP)$（在 EP 与 DP 间复制），优化器再按 DP 分片。假设专家在 EP 间均匀、每层专家数被 $EP$ 整除、路由均匀；忽略激活、通信 buffer、工作区与碎片。

## 4D 组合的机制、每卡显存与专家放置约束

**世界大小分解与各维代价。** $G=DP\cdot PP\cdot TP\cdot EP$。DP 按数据并行、ZeRO/FSDP 分片优化器，代价是梯度 AllReduce/ReduceScatter 与数据供给；TP 切单层矩阵，代价是每层多次 AllReduce/AllGather、受 NVLink 域限制、TP 度需整除头数/KV 头数；PP 切层，代价是气泡与 micro-batch 调度；EP 切每层专家，代价是跨节点 all-to-all、负载不均与 buffer，EP 度需整除专家数。TP 通常用于注意力/共享专家等大而规整的稠密矩阵，不用于路由专家（EP 已把专家分开，再做 TP 会引入小 $M_e$ 的 all-reduce）；DeepSeek-V3 明确不使用 TP，靠 EP、PP、DualPipe 与重算/EMA 把 671B 放进 80GB H800，这不说明 TP 无用，而是说明当 MLA/专家分片/重算够省时 TP 的通信与复杂度可省。

**EP 与 DP 的显存取舍（推导）。** 路由专家每卡权重/梯度 $\propto 1/(PP\cdot EP)$；优化器状态 $\propto 1/(PP\cdot EP\cdot DP)$。因 $PP\cdot EP\cdot DP=G/TP$，在固定 $G$、$TP$ 时路由专家优化器状态与 $PP$、$EP$、$DP$ 的分配无关——**把 EP 从 8 调到 16、DP 从 4 调到 2，路由优化器每卡不变，只有权重与梯度减半**。稠密部分复制在 EP 与 DP 上：每卡权重 $\propto 1/(PP\cdot TP)$，优化器 $\propto 1/(PP\cdot TP\cdot DP)=EP\cdot TP/G$，故增大 EP（减少 DP）会让稠密部分优化器每卡增加。结论：固定 $G$、$TP$ 时，EP↔DP 互换主要改变“专家权重/梯度”与“稠密优化器状态”的平衡及通信模式；同时降低专家与稠密状态应增加 PP/TP/GPU 数或用重算/offload。专家放置（[负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)）与 4D 耦合：EP 度决定每卡专家数与节点受限路由/组映射，PP 决定层在哪个 stage，共享专家与嵌入布局也占显存与带宽（V3 把共享嵌入与输出头放同一 PP rank、EMA 放 CPU、重算 RMSNorm 与 MLA up-projection）。

### 手算示例：4D 配置与每卡状态

设 32 层模型：$d=4096$；每层注意力约 $4d^2=67.11$M；前 2 层稠密 FFN（$d_{\mathrm{ff}}=11008$，单层 $3\times4096\times11008=135.27$M）；其余 30 层 MoE（$E=64$、$d_{\mathrm{ff}}=2048$、top-2、1 个共享专家；单专家 $3\times4096\times2048=25.17$M）。则 $P_{\text{routed}}=30\times64\times25.17\text{M}=48.32$B；共享 $0.755$B；注意力 $2.147$B；稠密 FFN $0.271$B；$P_{\text{dense}}=3.173$B；$P_{\text{total}}\approx51.49$B；$P_{\text{act}}=3.173+(2/64)\times48.32=4.683$B，总参/激活约 $11.0\times$。取 $G=256$、$PP=4$、$TP=2$：A 为 $EP=8$、$DP=4$；B 为 $EP=16$、$DP=2$。按 BF16 权重/梯度各 2 B、优化器 12 B/参数：

| 每卡状态 | 配置 A（EP8/DP4） | 配置 B（EP16/DP2） |
| --- | ---: | ---: |
| 路由专家权重+梯度 | $2\times 48.32/(4\times8)\times2\text{ B}=6.04$ GB | $2\times 48.32/(4\times16)\times2\text{ B}=3.02$ GB |
| 路由专家优化器（按 DP 分片） | $48.32/(4\times8)\times12/4=4.53$ GB | $48.32/(4\times16)\times12/2=4.53$ GB |
| 稠密部分权重+梯度（$3.173/(4\times2)=0.397$B） | $2\times0.397\times2=1.59$ GB | 1.59 GB |
| 稠密部分优化器（按 DP 分片） | $0.397\times12/4=1.19$ GB | $0.397\times12/2=2.38$ GB |
| 合计 | 13.35 GB | 11.52 GB |

EP 8→16（DP 4→2）使路由权重+梯度从 6.04 降到 3.02 GB、路由优化器不变、稠密优化器从 1.19 增到 2.38 GB，总状态从 13.35 降到 11.52 GB（约省 13.7%），但 EP 组从 8 卡扩到 16 卡、跨机目标更多、all-to-all 更分散；若改增 PP，权重/梯度/优化器都按 PP 下降但气泡与 micro-batch 需求上升。实际还要加激活、共享专家、通信 buffer 与工作区并核对 80GB 预算。

## FP8 专家 GEMM、通信缩放与精度

**DeepSeek-V3 的 FP8 混合精度框架。** 大部分 GEMM（Linear 的 Fprop、Dgrad、Wgrad）用 FP8，输入 FP8、输出 BF16/FP32；嵌入、输出头、MoE 门控、归一化、注意力保持 BF16/FP32；主权重、权重梯度、优化器状态保持高精度（FP32 主权重/梯度、BF16 一/二阶矩）。四项关键技术：① 细粒度量化：激活 $1\times128$ tile（每 token 每 128 通道）分组缩放，权重 $128\times128$ block 分组缩放，以吸收异常值，代价是沿 GEMM 内维应用分组 scale；② 提高累加精度：H800 的 FP8 Tensor Core 累加约 14 bit，报告以 $K=4096$ 随机矩阵测得有限累加最大相对误差近 2%，于是每 $N_C=128$ 个 MMA 元素把部分和搬到 CUDA Core 做 FP32 累加；③ 尾数优先：常见是 Fprop E4M3、Dgrad/Wgrad E5M2，他们靠细粒度缩放让所有张量用 E4M3（4 位指数 + 3 位尾数）；④ 在线量化：按当前 tile 计算 scale，而不是用延迟的 amax 历史。

**存储与通信低精度。** Wgrad 用 FP8 使反向可缓存 FP8 激活；注意力后 Linear 的输入用定制 E5M6 格式并在反向做 $1\times128\to128\times1$ tile 转换，scale 取 2 的整数幂避免额外误差；MoE 的 SwiGLU 输入以 FP8 缓存、反向重算输出；up-projection 前激活量化 FP8 后 dispatch（与 FP8 Fprop 兼容），down-projection 前激活梯度也量化 FP8，但 combine 仍用 BF16 保关键路径精度。系统上这表示 FP8 不只在 GEMM：dispatch 字节可减半、combine 与敏感算子仍 BF16，scale 需随数据对齐/传输。

**字节收益手算。** 取 $k=8$、$d=7168$：BF16 每 token 前向 dispatch+combine 为 $2\times8\times7168\times2=229\,376$ B；dispatch FP8、combine BF16 为 $8\times7168\times(1+2)=172\,032$ B（BF16 的 75%，省 25%）；两者都 FP8 为 $114\,688$ B（省 50%）。FP8 峰值约 BF16 的 2 倍，但如 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm) 的算术强度所示，若计算与字节同步变化，通信-计算比可能不变；端到端收益取决于哪些算子/通信用了 FP8、哪些仍 BF16，以及显存/buffer 节省。不能把“FP8 峰值 2 倍”当端到端 2 倍。

**精度与稳定性风险。** 异常值导致缩放截断/溢出；长内维累加（如 $K=4096$）舍入误差；激活/梯度下溢；scale 在跨 rank 重排或 tile 边界处错位；不同层敏感度不同。DeepSeek-V3 报告在约 1T token、DeepSeek-V2-Lite/V2 规模上验证 FP8 相对 BF16 的 loss 相对误差低于 0.25%（报告称在训练随机性可接受范围内），这不等于所有模型/硬件/批量都稳定；Qwen3 的 MoE 系列、Olmo-core 2026 预印本（集成 MXFP8，报告在 NVL8 B300、最多 512 GPU、1.2T 参数下达 858 useful-model TFLOP/s/GPU）说明 FP8/MXFP8 仍是需逐配置验证的配方。工程防线：敏感层保持 BF16/FP32；按层/块监控 amax 与溢出计数；scale 历史上限保护；从小到大验证 loss；准备 FP8→BF16 回退开关。

## FLOPs 与 MFU 的推导：按激活参数与路由 token 计算

**推导。** 稠密 6N 估算来自：前向每参数每 token 约 2 FLOPs，反向约 4，合计 6。MoE 层每 token 只过 $k$ 个路由专家而非 $E$ 个，把 $N$ 换成 $P_{\text{act}}$：

$$
F_{\text{fwd}}\approx 2T\,P_{\text{act}},\qquad F_{\text{train}}\approx 6T\,P_{\text{act}}.
$$

更完整：$F_{\text{train}}\approx 6T[P_{\text{dense}}+P_{\text{shared}}+(k/E)P_{\text{routed}}]+F_{\text{attn}}+F_{\text{router}}$；$F_{\text{attn}}$ 长序列不可忽略（每层每 token 约 $4sd$，因果可减半）；$F_{\text{router}}$ 每 MoE 层每 token 约 $2dE$（V3 量级 $2\times7168\times256\approx3.67$M FLOPs，对比 top-8 路由专家 $6\times7168\times2048\times8\approx704.6$M，约占 0.5%）；共享专家约 $6dd_{\mathrm{ff}}$ 每 token 每层。若用 $P_{\text{total}}$ 代 $P_{\text{act}}$，MFU 被放大 $P_{\text{total}}/P_{\text{act}}$ 倍（V3 约 18.1 倍、30B-A3B 约 10 倍），出现超过 100% 的 MFU 就是口径错误。

**手算示例 1（Qwen3-30B-A3B 量级）。** $P_{\text{total}}=30$B、$P_{\text{act}}=3$B、$T=8$M token/步、$G=512$ 张 H100、BF16 峰值 989 TFLOPS。$F_{\text{step}}=6\times8\times10^6\times3\times10^9=1.44\times10^{17}$ FLOPs；总峰值 $512\times989\times10^{12}=5.06\times10^{17}$ FLOP/s；理想步时间 0.285 s。若实测 $t_{\text{step}}=0.80$ s，MFU $=0.285/0.80\approx35.6\%$（每卡有用算力 $1.44\times10^{17}/(0.80\times512)\approx351$ TFLOPS，/989≈35.5%）；误用总参会得到约 356%，换 FP8 峰值 1979 同硬件/时间则“MFU”约 17.8%（口径不同，不是变慢）。

**手算示例 2（DeepSeek-V3 报告数字的 6N 折算）。** 14.8T 预训练 token、37B 激活参数、2664K H800 GPU 小时、2048 张 H800。$F=6\times14.8\times10^{12}\times37\times10^9=3.286\times10^{24}$ FLOPs；GPU 秒 $=2664\times10^3\times3600=9.590\times10^9$；平均有效算力 $=3.286\times10^{24}/9.590\times10^9\approx3.43\times10^{14}$ FLOP/s/GPU $=343$ TFLOPS/GPU；相对 BF16 峰值 989 约 34.6%、相对 FP8 峰值 1979 约 17.3%。用每万亿 token 口径验证：$6\times10^{12}\times37\times10^9=2.22\times10^{23}$ FLOPs，$180\times10^3\times3600=6.48\times10^8$ GPU 秒，比值同为 $3.43\times10^{14}$ FLOP/s/GPU，自洽。**注意**：这不是官方 MFU；6N 未计注意力长序列项、MTP、路由、重算与混合精度，37B 口径也未在此核对；它只说明按激活参数折算的有效算力落在 BF16 峰值约三分之一量级，跨报告比较前必须对齐口径。

## 负载不均、路由抖动与 loss 稳定性的监控与回滚

**监控四类信号。** ① 负载：每专家 $L_e$ 的 max/mean、p99、CV，GPU/节点级最大负载，丢弃率，padding 率，容量因子；② 路由：门控/专家使用熵、top-$k$ 近阈值比例、相邻步/相邻层路由一致性、偏置 $b_i$ 范围与变化速度、死专家数；③ 稳定性：loss 短/长窗口、梯度范数、裁剪触发率、参数/更新范数、激活/梯度 amax 与溢出计数、FP8 scale 范围；④ 性能：步时间 p50/p95/p99、tokens/s、MFU/HFU、all-to-all 时间与字节、SM 利用率、数据加载等待。只盯平均 loss 的风险是：路由坍塌、专家欠训练或 FP8 溢出可能 loss 温和却在少量能力上退化。

**路由抖动。** 指相邻步/微批 top-$k$ 选择显著变化，成因有近阈值 token 在低精度/不同内核下翻转、batch 小导致统计噪声、偏置 $\gamma$ 过大振荡、辅助损失过大、数据分布切换。缓解：增大 global batch 并 ramp（V3 前 469B token 从 3072 增到 15360）；确定性 kernel/固定顺序；较小 $\gamma$（0.001）并在末期冻结（V3 最后 500B token 设 0）；小 $\alpha$（V3 序列级 $10^{-4}$）；监控近阈值比例与相邻步路由相关。注意抖动小不等于均衡好：路由器可能固定偏向少数专家（负载高但抖动低）。

**Loss 稳定性与回滚。** 失稳来源包括路由器 logits 漂移与专家过载、FP8 低精度、过大学习率、AdamW 二阶矩、坏数据 batch、梯度爆炸。ST-MoE（2022，预印本）用 router z-loss 稳定路由 logits；DeepSeek-V3 报告全程无不可恢复 loss spike、无回滚，配置有 AdamW（$\beta_1=0.9,\beta_2=0.95$，weight decay 0.1）、梯度裁剪 1.0、学习率 warmup 到 $2.2\times10^{-4}$ 后分段衰减、batch ramp、$\gamma$ 退火（特定配置，不是通用保证）；EnergyCal（2026，预印本）研究 Muon 族优化器稀疏 MoE 的 loss spike；Spike No More（2023，预印本）与 Scaling Laws for Precision（2024，预印本）分别从优化与数值角度讨论 spike 与精度缩放。

回滚不是“回到上一个检查点重跑”：检查点必须含模型权重（含专家副本/映射）、优化器状态、学习率调度器、偏置 $b_i$、路由/负载统计、数据游标与随机数状态、并行配置与专家放置；回滚前要保存异常 batch 顺序、配置 hash、FP8 scale/梯度统计。常见流程：发现异常 → 判断单 batch 数据问题还是持续问题 → 单 batch 可跳过或降学习率；持续异常从最近可靠检查点回滚，缩小学习率/关闭敏感层 FP8/调整容量或负载均衡，重放数据并观察。回滚消耗时间与算力、降低 goodput，预防通常更划算。

```text
每个训练步:
  F_step ← 6 · T · P_act (+ 注意力/路由项)          # MFU 口径
  mfu ← F_step / (t_step · G · P_peak)
  loss_z ← (loss_t - median(loss_{t-W..t-1})) / MAD
  if loss_z > 3 或 grad_norm > 5×clip_threshold:
      记录异常 batch 顺序、配置 hash、路由/scale 统计
  if 异常持续 ≥ 2 步 或 NaN/Inf:
      停止作业; 从最近 checkpoint 回滚
      降低 lr / 关闭 FP8 敏感层 / 调整 C 或 bias γ
      用保存的数据游标重放异常 batch 并对照
  if 步末:
      更新/同步 bias b_i (按负载符号, 可选 γ 退火)
      记录专家负载、丢弃率、padding、路由熵、bias 范围
```

## 从稠密 upcycle 到 MoE 与持续预训练

**Upcycling。** 把预训练好的稠密模型转成 MoE：保留注意力、嵌入等稠密部分，把 FFN 权重复制/切分到 $E$ 个专家（常见做法是复制成多个相同专家再继续训练），新增路由器偏置/门控，然后在较少的新 token 上继续训练。它复用了稠密预训练知识、缩短 token 预算，但 [Upcycling 缩放律](source:upcycling-2025)（预印本，2025）通过大量实验发现性能取决于稠密预训练数据量与 upcycle 后数据量，二者存在**交互项**，在较大算力预算下限制 upcycling 效率，并给出何时 upcycling 在预算约束下优于从零训练的指导。DeepSeekMoE（ACL 2024，同行评议）的细粒度/共享专家与 Qwen3（技术报告，2025）的稠密+MoE 路线提供架构侧对照；路线选择需同时看质量、token 预算与系统成本。

**系统约束。** ① 参数与状态膨胀：复制 FFN 到 $E$ 个专家急剧增加总参、检查点与优化器状态；② 初始化对称性：所有专家权重相同会导致扰动后仍可能同梯度，需要不同初始化/噪声/随机路由或偏置来打破对称；③ 优化器：继续训练时重置还是复制/扩展稠密优化器状态，影响稳定性与内存；④ 并行重排：稠密检查点的 TP/DP 布局与 MoE 的 EP/PP/TP/DP 布局不同，需要分布式检查点 reshard 与专家放置映射；⑤ 路由预热与均衡：初期接近均匀/随机，需要偏置/负载均衡与容量规划，避免早期热点；⑥ 数据与课程：upcycle 后数据配比、学习率与 batch 需重设计；⑦ 精度：BF16→FP8/MXFP8 先验证 loss；⑧ 评测：总参变大而激活参可能只略增，要按激活参数/推理成本与质量一起评估。

**持续预训练/mid-training。** 从既有 MoE 检查点继续（新数据、扩上下文、退火）时，重点是检查点/并行布局兼容、优化器状态与数据游标恢复、学习率与路由偏置调度及评测回退。DeepSeek-V3 在最后 500B token 把 $\gamma$ 设为 0，说明路由控制参数需随阶段退火；其上下文扩展阶段另花 119K H800 GPU 小时（报告），属于 mid-training 成本项。新增数据若与原有分布差异大，路由与专家负载会漂移，需重新监控均衡、学习率与精度。

## 变体、比较与权衡

| 精度/配方 | 权重/激活 | 累加与缩放 | 状态与通信 | 证据与风险 |
| --- | --- | --- | --- | --- |
| BF16 基线 | 2 B/元素 | FP32 累加 | BF16 通信；FP32 主权重/状态 | 成熟稳定；标准口径 |
| FP8 混合（V3 风格） | FP8 权重/激活，敏感层 BF16/FP32 | 1×128 激活 tile、128×128 权重 block；每 128 MMA 提升 FP32 | FP8 dispatch、combine BF16；FP32 主权重/梯度、BF16 矩 | 报告 1T token 级 loss 误差 <0.25%；依赖实现 |
| MXFP8（Olmo-core 2026） | 块缩放 FP8（MX 格式） | 块级 scale + 高精度累加 | 降低计算、激活显存与传输 | 预印本、特定硬件（NVL8 B300）；待复现 |
| FP4（前沿） | 4-bit 块缩放 | scale/累加要求更高 | 显存/流量降，精度风险大 | 2026 预印本在 Hopper 探索 MoE FP4；仍属前沿 |

| 4D/路线 | 显存来源 | 通信/气泡 | 代表与适用 |
| --- | --- | --- | --- |
| TP 为主（稠密式） | 权重/激活按 TP 切 | 每层 all-reduce 频繁，限于 NVLink | 中小模型、稠密注意力大、EP 不划算 |
| EP 为主（DeepSeek-V3） | 专家按 EP 切；稠密复制 | 跨节点 all-to-all；DualPipe/内核隐藏 | 大专家数、跨节点、无 TP；需强负载均衡 |
| DDP+EP+PP+分布式优化器（Olmo-core 2026） | 以 DDP 替代 FSDP，EP/PP 分片 | 同步/通信优化；rowwise EP 避免置换 | 开源 MoE 训练栈；报告 12.9B–1.2T、最多 512 GPU |

## 常见误区、反例与失效条件

1. **误区：用总参数量算 FLOPs 与 MFU。** 会把 $P_{\text{total}}/P_{\text{act}}$ 倍（V3 约 18 倍、30B-A3B 约 10 倍）稀疏性算成效率，得到超过 100% 的 MFU 或错误容量规划；必须用激活参数并声明是否含嵌入/共享专家/注意力项。
2. **误区：FP8 峰值 2 倍，端到端训练就快 2 倍。** MoE 层受 all-to-all、小 $M_e$ 权重带宽、padding 与重算限制；FP8 还要 scale、累加提升与敏感层回退，实际收益依配方与配置。
3. **误区：EP 越大显存越省。** 固定 $G$、TP 时，EP↑/DP↓ 只减权重/梯度，路由优化器不变、稠密优化器反而增加；总状态降幅有限，跨机 all-to-all、目标节点与 buffer 压力却上升。要同时降专家与稠密状态需增 PP/TP/GPU 或重算/offload。
4. **误区：loss 没涨就说明稳定。** 路由坍塌、专家欠训练、FP8 溢出、稀有事实/长尾退化可能在平均 loss 上不明显；需同时看专家负载、路由熵、梯度/scale 统计与下游/长尾评测。
5. **误区：回滚是免费的保险。** 回滚消耗时间与算力、丢失进度；若检查点没存优化器/偏置/数据游标/RNG/并行配置，回滚后无法精确复现甚至路由不一致；频繁回滚显著降低 goodput，预防（warmup、裁剪、batch ramp、稳定路由）通常更便宜。
6. **误区：upcycling 总是省算力、省 token。** upcycling-2025 指出稠密与 upcycle 数据的交互项限制大预算效率；检查点、优化器状态、EP 需求与对称性初始化都有系统成本；只有给定预算与数据条件下才可能优于从零训练。

**失效条件**：微小 batch 下每专家 $M_e$ 太小，专家 GEMM 带宽受限、路由统计噪声大；专家数不能整除 EP 导致放置与负载不均；梯度累积时偏置更新窗口与 global batch 不一致；FP8 的 tile/scale 在 token 重排或跨 rank combine 时错位；分布式检查点未按逻辑专家存储导致 EP 重排后映射错误；长上下文注意力项在 6N 近似中占比高（如百万 token）使 MFU 估算偏差显著。

## 2024 年前沿与开放问题

**工业报告与开源系统。** [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告，arXiv 预印本，2024）公开 671B/37B、14.8T token、2048 H800、PP16×EP64×ZeRO-1 DP、FP8、无辅助损失均衡、DualPipe 与无不可恢复 loss spike；[DeepSeekMoE](source:deepseek-moe-2024)（同行评议，ACL 2024）提供细粒度/共享专家基础；[DeepSeek-V2](source:deepseek-v2)（技术报告，2024）提供 MLA 与 device-limited routing 前序经验；[Qwen3 技术报告](source:qwen3-2025)（技术报告，预印本，2025）的 MoE 系列用 128 专家/激活 8 个、无共享专家、global-batch 负载均衡损失，预训练 36T token、119 种语言；[Olmo-core](source:olmo-core-moe-2026)（预印本，2026）用 DDP+EP+PP+分布式优化器+重算替换 FSDP，报告在 NVL8 B300、最多 512 GPU 上训练 12.9B–1.2T 参数，1.2T 配置以 MXFP8 与逐层重算达 858 useful-model TFLOP/s/GPU，并报告 Token Gerrymandering 与重叠拖慢计算。上述数字依赖硬件/配置，未经同行评议或独立复现，不能当普适保证。

**缩放律与精度/稳定性。** [Scaling Laws for Fine-Grained MoE](source:moe-scaling-2024)（预印本，2024）引入粒度并给出细粒度 MoE 缩放律，指出 MoE 相对稠密的效率差距随规模/预算扩大而增大，但最优配置依赖粒度与激活/总参取舍；[Upcycling 缩放律](source:upcycling-2025)（预印本，2025）指出稠密与 upcycle 数据的交互项；[Scaling Laws for Precision](source:precision-scaling-2024)（预印本，2024）讨论精度与规模权衡；[ST-MoE](source:stmoe-2022)（预印本，2022）、[Spike No More](source:spike-2023)（预印本，2023）、[EnergyCal](source:energycal-2026)（预印本，2026）补充 router z-loss、预训练 spike、Muon 族优化器 MoE spike 的稳定性证据；[FP4 MoE on Hopper](source:fp4-moe-hopper-2026)（预印本，2026）探索更低位宽，仍属前沿。

开放问题：如何为 MoE 建立可跨报告比较的 MFU/goodput 口径（激活参数、共享专家、注意力、重算、精度峰值）；十万卡/异构网络下 4D 组合与专家放置的自动搜索；无辅助损失偏置与 global-batch 辅助损失的长期行为与专化权衡；FP8/MXFP8/FP4 在不同模型/硬件/批量下的稳定性与长尾能力退化检测/回退；训练侧冗余专家的梯度归约与优化器状态管理；upcycling 缩放律能否外推；路由重放/训练-推理一致性与检查点/弹性重排如何标准化。这些问题依赖昂贵的大规模实验，公开可复现的对照数据有限，结论易受硬件与配置影响。

## 自测与面试追问

以下 4 题按概念、计算、设计与诊断递进，用于自测，并非企业真题。

**1. 概念：为什么 MoE 的 MFU 必须用激活参数而不是总参数？** 每 token 只经过 $k$ 个路由专家，实际 FLOPs 由 $P_{\text{act}}=P_{\text{dense}}+P_{\text{shared}}+(k/E)P_{\text{routed}}$ 决定；用 $P_{\text{total}}$ 会把稀疏性乘进分子，MFU 虚高 $P_{\text{total}}/P_{\text{act}}$ 倍（V3 约 18 倍、30B-A3B 约 10 倍），并导致错误容量规划与跨报告不可比。

**2. 计算：$P_{\text{total}}=40$B、$P_{\text{act}}=4$B、$T=4$M token/步、$G=256$、BF16 峰值 989 TFLOPS，若 $t_{\text{step}}=1.5$ s，MFU 与每卡有效算力？** $F=6\times4\times10^6\times4\times10^9=9.6\times10^{16}$ FLOPs；总峰值 $256\times989\times10^{12}=2.532\times10^{17}$ FLOP/s；理想 0.379 s；MFU $=0.379/1.5\approx25.3\%$；每卡有效算力 $9.6\times10^{16}/(1.5\times256)\approx250$ TFLOPS。误用总参 40B 会得约 253%（错误）。

**3. 设计：给定 7B 稠密检查点要 upcycle 成 32 专家 MoE，系统上要准备什么？** 选专家尺寸/粒度与初始化（复制/切分、打破对称）；估算总参、BF16/FP8 权重、12 B/参数优化器状态与检查点大小；设计 EP/PP/TP/DP 与专家放置，用分布式检查点 reshard；准备优化器状态重置/复制、路由预热与负载均衡、数据配比与学习率/batch ramp；验证精度转换与回滚；监控路由抖动、负载与 loss。

**4. 诊断：FP8 MoE 训练在 50B token 附近 loss spike、梯度范数上升、部分专家负载翻倍、FP8 溢出计数增加。排查顺序？** 先判断异常是单 batch 还是持续：查数据顺序/坏 batch，查专家负载与路由熵（路由坍塌/热点），查 FP8 scale/溢出与敏感层（注意力/门控/共享专家是否保持高精度），查学习率/batch/偏置 $\gamma$ 与梯度裁剪。无法定位则回滚到 spike 前检查点，先关敏感层 FP8 或降学习率/batch 复现；对照同数据顺序的 BF16 小规模实验；确认修复后再放大。

## 参考资料

- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告（arXiv 预印本，2024）；671B/37B、2048 H800、PP16/EP64/ZeRO-1、FP8、DualPipe、无辅助损失均衡与训练成本。
- [DeepSeekMoE](source:deepseek-moe-2024)：同行评议（ACL 2024）；细粒度专家与共享专家。
- [Qwen3 Technical Report](source:qwen3-2025)：技术报告（预印本，2025）；128 专家/激活 8 个、无共享专家、global-batch 负载均衡损失、36T token。
- [Scaling Laws for Fine-Grained MoE](source:moe-scaling-2024)：预印本（2024）；粒度与激活/总参缩放律。
- [Scaling Laws for Upcycling MoE](source:upcycling-2025)：预印本（2025）；upcycle 缩放行为与交互项。
- [Olmo-core MoE](source:olmo-core-moe-2026)：预印本（2026）；DDP+EP+PP、MXFP8、858 useful-model TFLOP/s/GPU（特定硬件）与 Token Gerrymandering。
- [ST-MoE](source:stmoe-2022)：预印本（2022）；稀疏专家稳定性与 router z-loss。
- [EnergyCal](source:energycal-2026)：预印本（2026）；Muon 族优化器稀疏 MoE 的 loss spike 治理。
- [FP4 Training for Large-Scale MoE on Hopper](source:fp4-moe-hopper-2026)：预印本（2026）；FP4 MoE 训练前沿。
- [DeepSeek-V2](source:deepseek-v2)：技术报告（2024）；MLA、device-limited routing 与 MoE 训练前序经验。

## 覆盖检查与边界

本单元覆盖 `sys.train.moe.training` 的全部 5 条要点：EP/TP/DP/PP 的 4D 组合、每卡显存（含 EP/DP 互换推导与手算）与专家放置约束；FP8 专家 GEMM 与 all-to-all 的细粒度缩放、累加、低精度通信与精度/稳定性；按激活参数与路由 token 计算的 MoE FLOPs/MFU/HFU 与口径陷阱；负载不均、路由抖动与 loss 稳定性的监控指标、回滚流程与检查点要求；从稠密 upcycle 到 MoE 或持续预训练的系统约束与成本。

边界：all-to-all 字节、两级路由与 DeepEP/DualPipe 细节在 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)；路由损失/偏置更新、EPLB、专家放置与迁移边界在 [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)；grouped GEMM、token 置换、路由重放与显存峰值在 [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels)。并行原语与显存基础分别在 [并行策略](topic:sys.train.parallel) 与 [显存管理与重计算](topic:sys.train.memory)；FP8 格式/数值细节在 [低精度数值格式与训练数值](topic:sys.hw.precision)；MFU 通用定义与成本核算在 [吞吐、MFU 与成本](topic:sys.train.efficiency)，本单元只补 MoE 激活参数口径。推理侧优化与部署在 [MoE 推理与专家并行](topic:sys.inf.moe)，不重复。