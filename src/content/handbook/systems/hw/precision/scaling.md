---
uid: sys.hw.precision.scaling
kind: unit
title: 精度感知缩放律与成本权衡
description: 从 Scaling Laws for Precision 的有效参数量出发，联合数据、参数与精度分析训练与推理成本，核算吞吐、显存、通信与能耗收益，并给出报告规范与回退判据。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

精度降一半，训练成本就降一半吗？质量又降多少？答案不在单个 GEMM 的峰值里，而在“参数—数据—精度”的联合缩放中。Scaling Laws for Precision 用 465 次预训练（最大 1.7B 参数、26B token）拟合出精度感知缩放律，提出低精度训练等价于减少“有效参数量”，并发现无约束时计算最优的预训练精度与计算预算无关（拟合约 7 bit）；若模型规模固定，提高预算会缓慢提高最优精度（[Scaling Laws for Precision](source:precision-scaling-2024)，预印本，2024）。所以“用 FP8 还是 FP4”不是越低位越好的单调选择，而是与模型规模、数据量、算力与推理需求耦合的优化问题。

低精度的收益来自多个通道：Tensor Core 吞吐、权重/激活显存、HBM 带宽、跨卡通信与能耗。各通道缩放比例不同：算力可能翻倍，字节按位宽线性下降，但通信、访存、归约与负载均衡未必同比例受益；能耗还要区分 GPU 板卡与整机/系统边界。2026 年对 Blackwell 上 Agent 推理的能耗剖析发现，只测 GPU 会漏掉 48.4%–80.1% 的系统能耗，CPU 等部件近乎恒定耗电 574–602 W（[Where Does the Energy Go?](source:energy-agent-blackwell-2026)，预印本，2026）——把 GPU 节能当系统节能会高估收益。

学完本单元，你应能：① 写出有效参数量与精度感知缩放律，解释低精度如何与数据、参数联合影响 loss；② 推导“过度训练后再量化”的临界数据量，说明训练与推理精度为何要联合设计；③ 逐项核算吞吐、权重/激活/KV 字节、通信与能耗收益；④ 在给定规模与 token 预算下比较 BF16/FP8/FP4 的总成本与质量风险；⑤ 按统一口径报告实验，并给出何时回退 BF16/FP32 的判据。

## 先修与直觉

先修是 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)、[FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)，以及 [Scaling Laws](topic:core.pretrain.scaling) 的 Chinchilla 参数—数据权衡；算力口径见 [吞吐、MFU 与成本](unit:sys.train.efficiency.throughput)，能耗边界见 [能耗与成本度量](unit:sys.hw.measure.energy)。

直觉：精度像“每个参数的有效位数”——把权重从 16 bit 降到 8 bit 不是模型变小，而是每个参数承载的信息变少，等效于更小模型；为弥补需更多参数或数据。另一条直觉是“成本 = 算力时间 + 访存时间 + 通信时间 + 能耗”，低精度只在它实际作用的通道上省钱。边界：缩放律是对数损失的拟合，不保证长尾与下游任务；成本模型依赖硬件、MFU、价格与能源结构。

## 定义、符号与假设

记 $N$ 为参数数、$D$ 为训练 token 数、$P$ 为有效位宽（bit）；$P_{\mathrm{train}}$ 与 $P_{\mathrm{post}}$ 分别为训练与后训练量化精度。训练计算量（稠密 Transformer，前向+反向）常写为 $C\approx6ND$ FLOPs，与精度无关；但硬件吞吐随格式变化，且按位运算的抽象成本可写成 $C_{\mathrm{bit}}\propto NDP$。缩放律中定义有效参数量

$$
N_{\mathrm{eff}}(N,P_{\mathrm{w}})=N\left(1-e^{-P_{\mathrm{w}}/\gamma_{\mathrm{w}}}\right),
$$

若权重、激活与 KV 同时量化，则 $N_{\mathrm{eff}}=N(1-e^{-P_{\mathrm{w}}/\gamma_{\mathrm{w}}})(1-e^{-P_{\mathrm{a}}/\gamma_{\mathrm{a}}})(1-e^{-P_{\mathrm{kv}}/\gamma_{\mathrm{kv}}})$，三者同精度 $P$ 时约为 $N(1-e^{-P/\bar\gamma})^3$。统一的 loss 形式为

$$
L(N,D,P_{\mathrm{train}},P_{\mathrm{post}})
=A N_{\mathrm{eff}}^{-\alpha}+B D^{-\beta}+E
+\delta_{\mathrm{PTQ}}(N_{\mathrm{eff}},D,P_{\mathrm{train}},P_{\mathrm{post}}),
$$

其中前两项是 Chinchilla 形式，$\delta_{\mathrm{PTQ}}$ 是后训练量化退化。论文对 BF16 及以上训练的模型拟合

$$
\delta_{\mathrm{PTQ}}(N,D,P_{\mathrm{post}})
=C_T\left(\frac{D^{\gamma_D}}{N^{\gamma_N}}\right)e^{-P_{\mathrm{post}}/\gamma_{\mathrm{post}}},
$$

$C_T,\gamma_D,\gamma_N,\gamma_{\mathrm{post}}$ 为正的拟合常数。硬件前提与口径：BF16/FP8/FP4 的峰值必须区分 dense/sparse；Hopper 博客的 H100 SXM5 表列出 FP16/BF16 Tensor Core 1000 | 2000 TFLOPS、FP8 2000 | 4000 TFLOPS（dense | sparse，preliminary，[Hopper 架构博客](source:hopper-blog)，工程博客，2022）；Blackwell 的 FP4 峰值约为 FP8 的 2 倍（厂商口径，[Blackwell 架构页](source:blackwell-blog)，2026）。这些是“最高可达”，不是实际 MFU。

## 精度感知缩放律的推导

**有效参数量与精度。** $N_{\mathrm{eff}}/N=(1-e^{-P/\gamma})^3$ 在 $P$ 较大时接近 1，在 $P$ 较小时迅速下降。取一个仅用于演示的 $\gamma=4$：$P=16$ 时 $(1-e^{-4})^3\approx0.946$；$P=8$ 时 $(1-e^{-2})^3\approx0.646$；$P=4$ 时 $(1-e^{-1})^3\approx0.253$；$P=2$ 时 $(1-e^{-0.5})^3\approx0.061$。若要保持同样的 $N_{\mathrm{eff}}$，参数规模需按 $1/(N_{\mathrm{eff}}/N)$ 放大：8 bit 约 1.55×，4 bit 约 3.95×，2 bit 约 16.4×。这解释了论文“低于 4 bit 后模型需要不成比例地变大”的结论；实际 $\gamma$ 由数据拟合，上例只是机制演示。

**最优配置。** 在固定计算 $C\propto NDP$ 下联合最小化 loss，论文得到两个结论：① 在最优点，精度 $P^*$ 一般与计算预算无关，拟合为 $P^*\approx7$ bit；② 若模型规模 $N$ 固定，最优精度随计算缓慢上升。论文还给出 $N^*(P,C)$ 与 $D^*(P,C)$ 的比例关系：随精度下降，应增加参数、减少数据；因为降低 $P$ 会缩小 $N_{\mathrm{eff}}$，需要更大 $N$ 来补偿。

**临界数据量。** 只看训练 loss 时 $B D^{-\beta}$ 随 $D$ 单调下降；但后训练量化退化随 $D^{\gamma_D}$ 增长。两者相加对 $D$ 求导并令其为零：

$$
-\beta B D^{-\beta-1}+\gamma_D C_T D^{\gamma_D-1}N^{-\gamma_N}e^{-P_{\mathrm{post}}/\gamma_{\mathrm{post}}}=0,
$$

解得

$$
D_{\mathrm{crit}}^{\beta+\gamma_D}
=\frac{\beta B}{\gamma_D C_T}\,N^{\gamma_N}e^{P_{\mathrm{post}}/\gamma_{\mathrm{post}}}.
$$

当 $D>D_{\mathrm{crit}}$ 时，额外预训练数据带来的量化退化超过 loss 收益——这是论文所说“额外预训练数据可能有害”的条件。它假设后训练只量化权重且拟合形式成立；若用 QAT 或训练时就把精度压低，$\delta_{\mathrm{PTQ}}$ 的结构不同。

**适用边界。** 上述拟合主要基于整数位宽，验证到 1.7B 参数/26B token；浮点格式把位数拆成指数与尾数，块缩放又引入缩放位与块大小，未必能用单一 $P$ 表示。因此“$P^*\approx7$”应作为量级与方向，而不是“所有模型应训练在 7 bit”的指令；对 FP4 预训练，指数范围、块缩放与舍入策略都会改变有效精度。

## 低精度收益的逐项核算

**算力/吞吐。** 若某算子 compute-bound，且目标格式的稠密峰值是 BF16 的 $r$ 倍（Hopper 上 FP8 约 2×，Blackwell 上 FP4 约再 2×），忽略其他开销时时间约为 $1/r$。但真实训练步由 GEMM、attention、归一化、优化器、通信与数据搬运组成；Amdahl 定律给出加速上限 $1/((1-f)+f/r)$，其中 $f$ 是能受益于该精度的计算占比。

**显存与带宽。** 权重、激活、梯度与 KV 的字节随元素位宽与缩放元数据下降：BF16 每参数 2 B，FP8 1 B，MXFP4 4.25 bit（0.531 B），NVFP4 4.5 bit（0.5625 B）；KV 同样按位宽缩放。对 decode 这类 memory-bound 阶段，时间可能随字节近似线性下降；对 prefill 这类 compute-bound 阶段，收益回到吞吐。训练中，若显存容量是约束（如 7B 模型 AdamW 状态在 BF16 下 112 GB 放不进 80 GB 卡），降低权重/优化器状态字节可以把“放不下”变成“放得下”，这类收益不能只用 FLOPs 衡量。

**通信。** 数据并行梯度 all-reduce 与 MoE all-to-all 的字节随梯度/激活精度下降；FP8-LM 报告 8-bit 梯度 all-reduce 相对 32-bit 理论降 75% 通信，实测权重相关通信下降 63%–65%（[FP8-LM](source:fp8-lm-2023)，预印本，2023）。但若通信已被计算掩盖，省字节不转化为时间。

**能耗。** GPU 能耗约等于时间 × 功率；compute-bound 时省时间通常省能耗，memory-bound 时省字节可减少 HBM 访问能耗。但整机/系统能耗还包括 CPU、内存、网络与散热；2026 年的 Agent 推理剖析显示 GPU 遥测会漏掉 48.4%–80.1% 的系统能耗，CPU 等部件近乎恒定耗电 574–602 W，因此“低精度让 GPU 更省电”不等于“系统能耗同比例下降”（预印本，2026）。报告能耗必须写清边界。

逐项核算的顺序可写成下面的伪代码；复杂度为 $O(1)$，但每个输入都需要实测或可追溯的假设。

```text
输入: N, D, 精度候选 p, 峰值 R_p, MFU_p, 带宽 BW, 显存容量 M_cap, 价格
输出: 每个候选的时间、显存、通信、成本与回退建议
1 C ← 6 N D
2 t_compute ← C / (R_p * MFU_p)
3 t_comm ← bytes_grad(p) / BW + all_to_all(p)
4 M_peak ← weights(p) + grads(p) + opt_state(p) + activations(p)
5 cost ← max(t_compute, t_comm) * price + energy(boundary)
6 if M_peak > M_cap 或质量门限失败: 回退更高精度或分片
7 return 方案 + 口径(格式/块/累加/硬件)
```

注意 $t_{\mathrm{comm}}$ 与 $t_{\mathrm{compute}}$ 可以重叠，成本应用调度模拟或实测，而不是简单相加。

## 手算示例：成本与质量前沿

**例 1：7B 模型、1T token 的算力与时间。** 取 $C\approx6ND=6\times7\times10^9\times1\times10^{12}=4.2\times10^{22}$ FLOPs。设 BF16 实际有效算力 400 TFLOPS（假设峰值 1 PFLOPS、MFU 40%），单卡时间 $4.2\times10^{22}/(4\times10^{14})=1.05\times10^8$ s，约 1215 GPU-days；64 卡约 19 天。FP8 峰值翻倍、MFU 与 64 卡不变时约 608 GPU-days（9.5 天）；FP4 再翻倍约 304 GPU-days（4.7 天）。若每 GPU 小时 2 美元，总价约 58,320、29,160、14,580 美元。成本还要加通信、数据、存储、重试与停机；低精度并非总能达到 2×/4× 的端到端加速。

**例 2：KV cache 字节。** 取 32 层、32 头、头维 128、序列 4096、batch 1 的模型，K/V 各一份：元素数 $2\times32\times4096\times32\times128=1.074\times10^9$。BF16 约 $1.074\times10^9\times2=2.15$ GB；FP8 约 1.07 GB；NVFP4 按 4.5 bit/元素约 $1.074\times10^9\times0.5625=0.60$ GB。并发 16 时 BF16 KV 约 34.4 GB，FP4 约 9.7 GB——容量收益可观，但 decode 的瓶颈还包括权重读取与调度。

**例 3：吞吐与成本的 Amdahl 估算。** 若训练步中 60% 时间是可从 FP8 受益的 GEMM，FP8 让这部分快 2×，则端到端上限 $1/(0.4+0.6/2)=1.43\times$。若再计入 amax 归约与量化/反量化的额外 5% 开销，实际可能只有约 1.3×。

## 训练与推理精度不必一致

训练精度与推理精度是两个旋钮：训练时可以用 FP8/FP4 的 GEMM + 高精度主权重；推理时可以在训练后做 PTQ 到 FP4/INT4，或直接使用训练时的低精度权重。两者不必相同，但有三类耦合风险。

第一，**过度训练对 PTQ 更敏感**。由 $\delta_{\mathrm{PTQ}}\propto D^{\gamma_D}$ 与临界数据量可知：为某个推理精度训练得越久，训练后量化退化可能越大，超过 $D_{\mathrm{crit}}$ 后额外数据反而“有害”。若计划推理用 4-bit，应在训练早期按目标推理精度做校准/评测。

第二，**训练—推理数值不一致**。训练用 FP8/FP4、推理用不同块大小、缩放类型或 INT4，会让 logits 分布偏移；RL/Agent 后训练中，rollout 与训练策略的精度不一致会破坏策略概率对齐，MoE 的离散路由会放大失配（见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)）。训练时采用与部署相同的格式或显式做精度对齐可降低风险。

第三，**评测精度本身影响结论**。用 BF16 评测 FP4 训练模型，与用 FP4 推理的体验不同；罕见事实实验显示，评测矩阵乘精度变化会改变测得的曝光成本比（预印本，2026）。报告应同时给出训练精度、推理/评测精度与后训练量化方法的组合。

## 对比与变体：精度—质量—成本前沿

| 方案 | 训练吞吐 | 权重/KV 字节 | 质量与风险 | 适用场景 | 何时回退 |
| --- | --- | --- | --- | --- | --- |
| BF16 | 基线 | 2 B/参数；KV 2 B | 风险最低；显存/带宽最高 | 小规模、稳定性优先、最终对齐 | 显存或成本吃紧时 |
| FP8（E4M3 + 缩放） | 约 1.3–2×（取决于瓶颈） | 1 B/参数；KV 1 B | 已有 671B 级工程证据；需缩放与累加核对 | 预训练/微调主力；Hopper 起 | 溢出/长尾退化或算子不覆盖 |
| FP4（MXFP4/NVFP4 + 旋转/残差） | 约再 2×（原生硬件） | 4.25–4.5 bit/参数；KV 约 0.53–0.56 B | 预印本证据；长尾与 RL 对齐风险 | 容量/通信受限、愿意改内核与验证 | 无原生硬件、长尾评测退化、RL 失配 |
| 训练 FP8 + 推理 FP4/INT4 | 训练同 FP8 | 推理字节最小 | PTQ 退化随 D 增长；训练—推理不一致 | 训练成本与部署成本联合优化 | 过度训练、评测精度不匹配 |

选型取决于约束：算力瓶颈看峰值与 MFU；HBM 容量/KV 瓶颈看字节；通信瓶颈看梯度/激活/专家并行通信精度；长尾能力与 RL 对齐则可能让低精度得不偿失。表是决策框架，不是“FP4 全面优于 FP8”的结论。

## 报告规范与可复现

精度实验结果只有在同一口径下才可比较。下表给出最低报告字段；缺任何一项都可能导致误读。

| 类别 | 必须注明 | 常见误读 |
| --- | --- | --- |
| 格式 | E4M3/E5M2/E2M1，MXFP4/NVFP4，块大小（32/16），缩放类型（E8M0/E4M3）与二级缩放 | 把不同块大小/缩放类型的“FP4”直接横比 |
| 硬件与口径 | GPU 型号（H100/H800/B200）、稠密/稀疏、是否含 sparsity、累加器模式 | 把稀疏峰值当稠密、跨代际横比 |
| 模型与数据 | 总参/激活参（MoE）、训练 token、上下文、batch、并行配置 | 把 671B MoE 的激活参数当稠密 671B |
| 训练指标 | MFU、每步时间分解、吞吐（tokens/s/GPU）、显存峰值、通信占比 | 只报单个 GEMM 的 TFLOPS |
| 质量 | loss、固定 token 与固定 loss 口径、事实召回、长上下文、生成质量、评测精度 | 只报 loss 或只报平均值 |
| 能耗 | 边界（板卡/整机/站点）、功率采样方式、PUE/冷却、空闲功耗 | 用 GPU 遥测代表系统能耗 |
| 复现 | 随机种子、RNG、内核/驱动版本、回退记录、失败案例 | 只报最好一次 run |

## 常见误区、反例与失效条件

1. **误区：FP8 峰值是 BF16 的 2 倍，所以训练成本减半。** 端到端时间受 Amdahl 定律、通信、优化器、量化开销与 MFU 约束；例 3 中即使 60% 时间可受益，端到端也只有约 1.4×，加上额外开销可能更低。必须用每步时间分解而不是峰值比。
2. **误区：精度越低越省。** 低精度缩小有效参数量；为保持 loss 需要更多参数或数据。缩放律拟合的最优精度约 7 bit，低于 4 bit 后模型规模需不成比例增大，可能抵消吞吐收益；长尾与 RL 能力也未必随 loss 保持。
3. **误区：训练用 FP8，推理就能免费换成 FP4。** PTQ 退化随预训练数据量增长，过度训练后再量化可能有害；训练与推理的格式、块大小、缩放不一致还会改变 logits 与策略概率。应尽早按目标推理精度评测或做 QAT/对齐。
4. **误区：省了权重字节就等于省了算力。** decode 往往 memory-bound，省字节有效；prefill/训练可能 compute-bound，省字节只省容量。KV 与权重字节下降不自动转化为 FLOPs 时间下降。
5. **误区：loss 相同就说明低精度方案质量相同。** 罕见事实、长上下文与生成质量可能在 loss 差 0.5%–2% 时明显退化；必须配长尾评测与匹配 loss/匹配 token 两种口径。
6. **误区：厂商标称的 FP4 峰值可以直接用于成本估算。** B200 的 FP4 峰值为 18 PFLOPS（稀疏）/9 PFLOPS（稠密）（[DGX B200](source:dgx-b200-page)，官方规格页，2026），H100 表是 preliminary 且分 dense/sparse；引用厂商峰值做成本估算前必须先统一 dense/sparse 与精度口径，实际 MFU 还依赖内核、形状、并行与数据供给。
**失效条件。** 硬件不支持目标格式（如 Hopper 无原生 FP4）时，模拟会引入转换与反量化开销；MFU 随形状/序列/并行变化，低精度内核可能在小 batch 或非规则形状上退化；训练不收敛或长尾退化时继续降精度会让成本更高；检查点只存低精度状态会限制回退。

## 2024 年后的前沿与开放问题

- **精度感知缩放律（2024，预印本）。** [Scaling Laws for Precision](source:precision-scaling-2024)提出有效参数量、统一的训练/后训练缩放形式与临界数据量，拟合 465 次预训练（最大 1.7B/26B token）。它主要拟合整数位宽，浮点格式与块缩放仍需新模型；结论不能直接当作 2026 年 FP4 大模型的普适定律。
- **FP8 的大规模工程证据（2024，技术报告/预印本）。** [DeepSeek-V3 技术报告](source:deepseek-v3-2024)在 671B/37B MoE、14.8T token、H800 集群上给出 FP8 混合精度路径与 2.788M H800 GPU 小时；它是存在性证据与配方，不是“所有模型用 FP8 都同比例变快”的缩放律。
- **FP4 的可行性与代价（2025–2026，预印本）。** [Quartet](source:quartet-fp4-2025)在 Blackwell 上探索端到端 MXFP4 训练并提出跨位宽的低精度缩放律（作者报告）；[Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)显示系统优化可降低 FP4 训练显存流量，报告约 9.3% 内核时间与 9.6% CUDA Graph 吞吐改善、20M token 上持续 9.7%。两者都依赖特定模型、GPU 与内核，尚需独立复现。
- **能耗边界（2026，预印本）。** [Where Does the Energy Go?](source:energy-agent-blackwell-2026)剖析 Blackwell 上 Agent 推理的整机能耗：GPU-only 遥测漏掉 48.4%–80.1% 的系统能耗，CPU 等部件约 574–602 W。它提醒能效报告必须定义系统边界；该研究本身不是精度对比实验。

开放问题：如何把浮点格式的指数/尾数、块大小、缩放类型与随机舍入纳入统一的精度—质量缩放律；如何预测长尾与 RL 对齐的“有效精度”；如何联合优化训练/推理精度与后训练量化；如何在不做完整训练的情况下估计 $D_{\mathrm{crit}}$；如何把能耗与硬件供给纳入总拥有成本。

## 自测与面试追问

以下 4 题按概念、计算与设计递进，用于自测，并非企业真题。

**1. 概念：什么是“有效参数量”？为什么降低精度不等于把模型变小？** 缩放律把低精度训练建模为 $N_{\mathrm{eff}}=N(1-e^{-P_{\mathrm{w}}/\gamma_{\mathrm{w}}})(1-e^{-P_{\mathrm{a}}/\gamma_{\mathrm{a}}})(1-e^{-P_{\mathrm{kv}}/\gamma_{\mathrm{kv}}})$；精度降低使每个参数承载的信息变少，等效于更小的模型，但参数量 $N$ 与训练 FLOPs 并未自动减少，反而可能需要更大 $N$ 来补偿。

**2. 计算：7B 模型、1T token，BF16/FP8/FP4 的理论时间与成本比。** $C=6ND=4.2\times10^{22}$ FLOPs；假设 BF16 有效 400 TFLOPS，单卡约 1215 GPU-days，FP8 约 608，FP4 约 304（均假设 MFU 与 64 卡不变、峰值按 2× 递增）。成本按每 GPU 小时 2 美元约 58k/29k/15k 美元。实际端到端受 Amdahl、通信与开销影响，通常远小于 4×。

**3. 计算：32 层、32 头、头维 128、上下文 4096、batch 1 的 KV cache 在 BF16/FP8/NVFP4 下多大？** 元素数 $2\times32\times4096\times32\times128=1.074\times10^9$；BF16 约 2.15 GB，FP8 约 1.07 GB，NVFP4（4.5 bit）约 0.60 GB。并发 16 时分别约 34.4/17.2/9.7 GB。

**4. 设计：团队想在 7B 模型上训练 FP8、推理 FP4，如何论证是否值得？** 至少给出：① 训练吞吐与每步时间分解（GEMM/通信/优化器/量化开销）；② 训练 loss、固定 token/固定 loss、事实召回与长上下文评测；③ PTQ 到 FP4 的退化随 token 的曲线，估计 $D_{\mathrm{crit}}$；④ 训练与推理格式/块大小/缩放对齐风险与回退方案；⑤ 显存、KV、通信与整机能耗的边界核算；⑥ 格式、硬件、MFU、种子与失败 run 的报告。只比较峰值或只报 loss 不足以论证。

## 参考资料

- [Kumar et al., 2024 — Scaling Laws for Precision](source:precision-scaling-2024)：预印本（arXiv:2411.04330）；有效参数量、精度感知缩放律、后训练量化与临界数据量。
- [DeepSeek-AI, 2024 — DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告/预印本；671B/37B MoE 的 FP8 训练与成本证据。
- [Castro et al., 2025 — Quartet](source:quartet-fp4-2025)：预印本；Blackwell 上的 FP4 训练与跨位宽权衡。
- [Mummidi & Kundu, 2026 — Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)：预印本；FP4 训练的显存流量与系统优化。
- [Luo et al., 2026 — Where Does the Energy Go?](source:energy-agent-blackwell-2026)：预印本；Blackwell 上 Agent 推理的整机能耗边界。

## 覆盖检查与边界

本单元覆盖全部要点：① 精度感知缩放律——低精度等效于减少有效参数量，并与数据/规模联合最优化（$N_{\mathrm{eff}}$、统一 loss、$P^*$ 与临界数据量）；② 低精度收益——Tensor Core 吞吐、权重/激活/KV 字节、通信与能耗逐项核算；③ 精度—质量—成本前沿——不同规模与 token 预算下 BF16/FP8/FP4 的总成本；④ 训练与推理精度不必一致——PTQ 退化随数据增长、训练—推理不一致与评测精度；⑤ 报告规范——格式、缩放粒度、硬件代际、口径与失败回退。边界：格式与硬件见 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)；训练配方与回退见 [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)；误差传播与验证见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)；PTQ 方法（GPTQ/AWQ/SmoothQuant）属 [量化与压缩](topic:sys.inf.quant)，本单元只把推理精度作为成本与质量变量。
