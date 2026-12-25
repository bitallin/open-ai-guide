---
uid: sys.train.efficiency.mfu
kind: unit
title: "MFU 与有效算力"
description: "从 6ND 推导与峰值精度口径出发，区分 MFU、HFU、稠密与 MoE 激活参数，并用 70B、405B 手算与 Megatron、MegaScale、Llama 3 报告核对算力兑现率。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个 405B 模型、同一批 H100，Llama 3 报告 BF16 MFU 为 38%–43%（[Llama 3](source:llama3-2024)，2024，技术报告）；MegaScale 在 12,288 张 Ampere GPU 上训练 175B 模型报告 55.2% MFU（[MegaScale](source:megascale)，NSDI 2025，同行评议）；Megatron-LM 在 3,072 张 A100 上训练 1T 参数模型报告 502 PFLOP/s、每卡达到理论峰值 52%（[Megatron-LM](source:megatron-scale)，SC 2021，同行评议）。三个数字都叫 MFU，却分别来自不同硬件、不同精度、不同模型结构和不同并行配置。把它们直接排在一起，会得到“谁的系统更先进”的错误结论；更常见的情况是，同一团队换了精度口径或把 MoE 总参数量代入分子，MFU 一夜之间“提升”数倍。

本单元要回答的核心问题是：**训练到底把硬件峰值兑现了多少，分子分母各是什么，哪些差异是真实的效率改进，哪些只是口径变化？** MFU（Model FLOPs Utilization，模型浮点利用率）把单卡算力利用、内核效率、通信等待、流水线气泡、重计算与数据停顿压缩成一个比值，因此它非常适合跨并行配置比较，但前提是报告者写清楚：分子按哪个参数量、是否含重计算、分母是哪一档峰值、统计窗口是否排除了故障与排队。

学完本单元，你应能：

1. 从一次前向与反向的乘加计数推导 $6ND$，并说明它忽略了哪些项、误差量级如何估计。
2. 写出 MFU 与 HFU（Hardware FLOPs Utilization，硬件浮点利用率）的定义，说明重计算为什么让两者分叉。
3. 根据 GPU、精度与稠密/稀疏口径选择正确的 $P_{\text{peak}}$，识别常见分母陷阱。
4. 对稠密模型与 MoE 分别选择参数量口径，解释 DeepSeek-V3 的 671B 总参与 37B 激活参数为什么不能混用。
5. 用 70B 与 405B 的算例复算 tokens/s/GPU、训练时间与 GPU 年，并核对公开报告中的数值是否自洽。

## 先修与直觉

先修包括：硬件侧的 [性能剖析、基准与能耗](topic:sys.hw.measure)（峰值、Roofline 与测量窗口）、训练系统侧的 [并行策略](topic:sys.train.parallel)（TP/PP/DP/CP 如何改变步时间），以及优化目标侧的 [预训练缩放律](topic:core.pretrain.scaling)（为什么“每算力收益”取决于数据与模型规模）。算子级 Roofline 与 Nsight 剖析方法留在 `sys.hw.measure`，本单元只处理训练侧 MFU 的分子、分母与报告口径。

直觉上，把 GPU 想成一台标称最高时速 300 公里的发动机，$6ND$ 是从 A 地到 B 地的“理论最短里程”，墙钟时间是实际耗时，MFU 就是“发动机在这趟路上平均兑现了标称功率的多大比例”。这个类比有两个必须提前说明的边界：第一，标称峰值类似试验台空载转速，真实训练里频率、功耗、温度都会让它下降，MFU 的分母通常是一个到不了的理想上限；第二，MFU 只衡量“发动机效率”，不衡量“路线是否值得走”——数据质量差、学习率不当、batch 太大导致每 token 损失下降变慢，都会让 MFU 很高而模型更晚才收敛。

## 严格定义、符号与假设

| 符号 | 含义 | 单位或约定 |
| --- | --- | --- |
| $N_{\text{act}}$ | 每个 token 实际参与矩阵乘的激活参数量；稠密模型取总参数量 | 个 |
| $D$ | 训练消耗的有效 token 数，不含 padding 与重复回滚的 token | token |
| $T_{\text{step}}$ | 一个优化器步处理的全局 token 数 | token |
| $t_{\text{step}}$ | 一个优化器步的墙钟时间 | s |
| $N_{\text{gpu}}$ | 参与训练的 GPU 数 | 张 |
| $P_{\text{peak}}$ | 指定精度、指定稠密/稀疏口径下的单卡理论峰值 | FLOP/s |
| $C_{\text{model}}$ | 模型完成前向与反向所需的理论 FLOPs | FLOP |
| $C_{\text{hw}}$ | 硬件在该步实际执行的 FLOPs，含重计算等额外运算 | FLOP |

**定义（模型训练 FLOPs）**：对稠密自回归 Transformer，忽略逐元素算子与注意力二次项时，

$$
C_{\text{model}} \approx 6\,N_{\text{act}}\,D .
$$

**定义（MFU）**：在墙钟时间 $T_{\text{wall}}$ 内完成 $D$ 个 token 的训练，则

$$
\mathrm{MFU} \;=\; \frac{6\,N_{\text{act}}\,D}{T_{\text{wall}}\;N_{\text{gpu}}\;P_{\text{peak}}}
\;=\; \frac{6\,N_{\text{act}}\,T_{\text{step}}}{t_{\text{step}}\;N_{\text{gpu}}\;P_{\text{peak}}} .
$$

**定义（HFU）**：把分子换成本步硬件实际执行的 FLOPs，

$$
\mathrm{HFU} \;=\; \frac{C_{\text{hw}}}{t_{\text{step}}\,N_{\text{gpu}}\,P_{\text{peak}}}
\;\ge\; \mathrm{MFU},
\qquad
C_{\text{hw}} = C_{\text{model}} + C_{\text{recompute}} + C_{\text{other}} .
$$

当实现不做激活重计算、也不执行其它额外矩阵乘时，$\mathrm{HFU}=\mathrm{MFU}$。Korthikanti 等人（[选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议）定义了这两个量，并指出选择性重计算的硬件/模型 FLOPs 比值约为 $1 + s/(6h)$，其中 $s$ 为序列长度、$h$ 为隐藏维度；他们的 1T 模型在 3,072 张 A100 上报告 MFU 56.3%、HFU 57.0%，两者只差 0.7 个百分点。这说明“重计算”和“MFU”必须同时报告，否则读者无法判断多出来的硬件算力花在哪。

单位换算关系同样重要。由 MFU 定义可反推每卡有效吞吐：

$$
R_{\text{gpu}} \;\equiv\; \frac{\text{tokens/s}}{\text{GPU}} \;=\; \frac{\mathrm{MFU}\cdot P_{\text{peak}}}{6\,N_{\text{act}}} .
$$

假设与前提：第一，$6ND$ 假定每个激活参数在每 token 的前向中恰好参与一次乘加、反向参与两次；第二，分母的 $P_{\text{peak}}$ 必须与分子精度一致，例如 BF16 训练不能用 FP8 峰值；第三，$P_{\text{peak}}$ 必须取稠密（dense）峰值，不能把稀疏（sparse）翻倍值当作默认；第四，统计窗口应说明是活跃计算窗口还是含故障、排队、检查点停顿的墙钟窗口，后者会把 MFU 变成接近 goodput 的量，相关区分见 [Goodput 单元](unit:sys.train.efficiency.goodput)。

## 6ND 的推导与模型 FLOPs 口径

### 前向 2N、反向 4N 的由来

考虑一个权重矩阵 $W\in\mathbb{R}^{d_{\text{in}}\times d_{\text{out}}}$，输入为形状 $(T_{\text{tok}}, d_{\text{in}})$ 的激活。前向计算 $Y=XW$，每个输出元素需要 $d_{\text{in}}$ 次乘法和 $d_{\text{in}}-1$ 次加法，按一次乘加计 2 次 FLOP，则每个 token 的 FLOPs 为 $2\,d_{\text{in}}d_{\text{out}}$，即 2 次 FLOP 对应每个参数。把模型里所有矩阵乘的参数量相加记为 $N_{\text{act}}$，前向约 $2N_{\text{act}}$ FLOPs/token。

反向传播需要两类梯度。对输入的梯度 $\partial L/\partial X$ 要做一次矩阵乘，量级同样是 $2N_{\text{act}}$ FLOPs/token；对权重的梯度 $\partial L/\partial W$ 也要一次矩阵乘，量级再是 $2N_{\text{act}}$ FLOPs/token。因此反向约 $4N_{\text{act}}$ FLOPs/token，前向加反向合计：

$$
C_{\text{model}} \;=\; \underbrace{2N_{\text{act}}D}_{\text{前向}} + \underbrace{4N_{\text{act}}D}_{\text{反向}} \;=\; 6N_{\text{act}}D .
$$

这个推导的成立条件是“矩阵乘主导”。嵌入层、LayerNorm、softmax、Dropout、残差加法、RoPE 等逐元素或低秩算子不计入 $6ND$；词表输出层（LM head）是一次真实的矩阵乘，但在大模型里占比通常很小：Llama 3 词表约 128K、隐藏维度 16,384，输出层约 $2.1\times10^9$ 参数，只占 405B 的约 0.5%，把它忽略带来的误差在 1% 量级。反过来说，小模型或超大词表模型需要单独核算这一项。

### 长上下文与注意力的二次项

注意力分数 $QK^\top$ 与加权求和 $AV$ 的 FLOPs 随序列长度平方增长，$6ND$ 不含这一项。对 $L$ 层、隐藏维度 $d$、每 token 的注意力核心运算，前向每次矩阵乘约 $2sd$ FLOPs，$QK^\top$ 与 $AV$ 合计 $4sd$；反向按前向的 2 倍计，约 $8sd$。于是每 token 每层的二次项约 $12sd$，全层为 $12Lds$。把线性层也用 $N_{\text{act}}\approx 12Ld^2$ 近似，可得

$$
\frac{C_{\text{attn}}}{6N_{\text{act}}D}
\;\approx\; \frac{12Lds}{72Ld^2}
\;=\; \frac{s}{6d} .
$$

对 Llama 3 405B 的 $d=16{,}384$：$s=8{,}192$ 时二次项约为 $6ND$ 的 8.3%；$s=131{,}072$ 时约为 133%。这解释了为什么长上下文训练即使保持同样的稠密线性层结构，MFU 也会被额外的注意力计算、上下文并行通信与小批量拖低；Llama 3 的报告正是把 128K 阶段的 MFU 记为 38%，低于 8K 阶段的 43%。实际估算时还要加上重计算项：如果只重算注意力核心，$C_{\text{hw}}$ 增加的比例远小于全量重算；如果逐层重存全部输入，额外约一次前向相当于模型 FLOPs 的 1/3，MFU 会明显低于 HFU。

### MoE 的激活参数口径

MoE（Mixture of Experts，混合专家）每 token 只激活少数专家。此时 $6ND$ 中的 $N$ 必须是每 token 参与矩阵乘的激活参数量 $N_{\text{act}}$，而不是总参数量 $N_{\text{total}}$。DeepSeek-V3（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）是 671B 总参数、37B 激活参数的模型：若错误地把 671B 代入分子，MFU 会被高估 $671/37\approx 18.1$ 倍；若同时用 FP8 峰值替代 BF16 峰值，还会再放大一倍。正确的做法是报告三件事：总参数量（决定显存与 EP 切分）、每 token 激活参数量（决定 FLOPs 与 MFU）、以及精度与峰值口径。

MoE 还有两项 $6ND$ 不反映的成本：路由与 token 置换（permutation），以及专家并行的 all-to-all 通信。它们让墙钟时间变长、MFU 下降，但并不进入模型 FLOPs；因此“MFU 低”可能是通信受限，而不是专家 GEMM 效率差。反过来，如果把专家容量因子设得很大、实际只用到一部分专家，FLOPs 口径仍按路由后的激活参数计，但 padding 与空专家会浪费硬件时间。专家放置与通信的机制属于 [混合专家训练系统](topic:sys.train.moe)。

## 硬件峰值口径、MFU 的分解与收敛脱钩

### 峰值必须带四个限定词

$P_{\text{peak}}$ 是一个极易被换掉的数。下面表格给出常见口径，所有数字都应理解为“标称上限”，与可持续实测值有差距。

| 硬件 | 精度 | 稠密峰值 | 稀疏峰值 | 来源与备注 |
| --- | --- | --- | --- | --- |
| H100 SXM5 | BF16 Tensor Core | 约 1,000 TFLOPS | 约 2,000 TFLOPS | 厂商工程博客的初步规格（[Hopper 架构](source:hopper-blog)，2022，厂商博客）；量产机型常用约 989 TFLOPS 的数值 |
| H100 SXM5 | FP8 Tensor Core | 约 2,000 TFLOPS | 约 4,000 TFLOPS | 同上，FP8 需缩放与累加支持 |
| A100 SXM | BF16 Tensor Core | 约 312 TFLOPS | 约 624 TFLOPS | 由 Megatron-LM 的 502 PFLOP/s、3,072 卡、每卡峰值的 52% 反推校验 |

用 Llama 3 表 4 可以核对这一点：8K 阶段的每卡吞吐为 430 TFLOP/s、MFU 43%；430 除以 0.43 约为 1,000 TFLOP/s。16K 阶段 400 TFLOP/s 对应 41%，128K 阶段 380 TFLOP/s 对应 38%，都与约 989–1,000 TFLOP/s 的 BF16 稠密分母自洽。Megatron-LM 的 502 PFLOP/s 除以 3,072 得 163.4 TFLOP/s/卡，再除以 312 得 52.4%，与其“达到理论峰值 52%”一致。MegaScale 的 12,288 卡表内 Aggregate 为 2,166.3 PFLOP/s，单卡 176.3 TFLOP/s；按 312 TFLOP/s 算是 56.5%，按 320 TFLOP/s 才是 55.1%，与原文 55.2% 接近。这说明原文的 FLOPs 计法或峰值口径与纯 $6ND$ 有约 1–4% 的差异；引用时应当回到原文，而不是用自己假设的分母去“修正”别人的 MFU。

### 步时间分解：MFU 损失来自哪里

一个训练 step 的墙钟时间可以拆成：

$$
t_{\text{step}} \;=\; t_{\text{compute}} + t_{\text{comm}} + t_{\text{bubble}} + t_{\text{recompute}} + t_{\text{other}} ,
$$

其中 $t_{\text{other}}$ 包含优化器更新、数据等待、检查点停顿与日志等；有重叠时，把上式理解为各项“未被隐藏的暴露时间”，例如完美重叠通信时 $t_{\text{step}}\ge\max(t_{\text{compute}},t_{\text{comm}})$。把 $t_{\text{compute}}$ 与模型 FLOPs 的关系写成 $t_{\text{compute}} = 6N_{\text{act}}T_{\text{step}}/(N_{\text{gpu}}\eta_{\text{kernel}}P_{\text{peak}})$，就可把 MFU 写成

$$
\mathrm{MFU} \;=\; \eta_{\text{kernel}}\cdot
\frac{t_{\text{compute}}}{t_{\text{compute}}+t_{\text{comm}}+t_{\text{bubble}}+t_{\text{recompute}}+t_{\text{other}}} .
$$

这个式子的作用是归因：如果内核本身只达到峰值的 60%，那么其它项全为零，MFU 也只能到 60%；如果内核效率 90%，但通信与气泡暴露了 30% 的时间，MFU 约为 69%。因此“MFU 从 40% 提升到 50%”可能来自融合内核、也可能来自减少气泡，必须看逐步分解。具体优化手段与 Amdahl 分析在 [常见效率优化手段](unit:sys.train.efficiency.optimizations)；给定目标 MFU 反推 GPU 数在 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)。

下面是一个把日志变成 MFU/HFU 的最小核算流程。输入是一次或一段统计窗口的步日志；输出是 MFU、HFU 与每卡吞吐；复杂度是每个 step $O(1)$，真正的成本在步时间采样与口径核对。

```text
MFU_ACCOUNT(step_log, model, precision):
  INPUT: N_act        // 每 token 激活参数量；稠密模型取总参数量
         T_step       // 一个 step 的有效全局 token 数（不含 padding）
         t_step       // 该 step 的墙钟时间（中位数或窗口均值）
         N_gpu        // 参与训练的 GPU 数
         P_peak       // 该精度、稠密口径下的单卡峰值 FLOP/s
         C_recompute  // 可选：该 step 的重计算 FLOPs
  OUTPUT: MFU, HFU, tokens_per_gpu_s
  C_model ← 6 × N_act × T_step
  MFU     ← C_model / (t_step × N_gpu × P_peak)
  HFU     ← (C_model + C_recompute) / (t_step × N_gpu × P_peak)
  tokens_per_gpu_s ← T_step / (t_step × N_gpu)
  return MFU, HFU, tokens_per_gpu_s
```

核算时先固定 $N_{\text{act}}$ 与 $P_{\text{peak}}$，再检查 $t_{\text{step}}$ 是否取自健康窗口；如果 $t_{\text{step}}$ 的统计窗口包含故障或排队，MFU 会被系统性地压低，此时应把它改写成 goodput 口径，而不是归咎于内核。

### MFU 不衡量收敛效率

MFU 只描述“算力兑现率”，不描述“每份算力换回多少损失下降”。设配置 A 的 MFU 为 60%、达到目标损失需要 $D_A=3$T token；配置 B 的 MFU 为 45%、只需 $D_B=2$T token。忽略失败与排队，训练时间与 $D/\mathrm{MFU}$ 成正比：A 为 $3/0.60=5.0$，B 为 $2/0.45=4.44$，B 反而先到。低质量数据、过大的全局 batch、未调整的学习率都可能让 $D$ 变大，使高 MFU 换不来更早收敛；数据配比与缩放律的理论属于 `core.pretrain.scaling`，数据管线的实现属于 [数据预处理与加载系统](topic:sys.train.data)。因此 MFU 应与时间到收敛、goodput 联合报告，而不是单独作为“训练更快”的证明。

## 手算示例：70B 与 405B

### 70B 模型：从 MFU 反推吞吐、步时间与 GPU 年

设 $N_{\text{act}}=70\times10^9$，$D=2\times10^{12}$ token，$N_{\text{gpu}}=1{,}024$ 张 H100，BF16 稠密峰值 $P_{\text{peak}}=989\times10^{12}$ FLOP/s，目标 MFU 为 40%。先算每卡有效吞吐：

$$
R_{\text{gpu}} = \frac{0.40\times 989\times10^{12}}{6\times 70\times10^9}
= \frac{3.956\times10^{14}}{4.2\times10^{11}}
\approx 942\ \text{tokens/s/GPU}.
$$

若每个优化器步处理 $T_{\text{step}}=4\times10^{6}$ 个 token，则集群吞吐为 $1024\times942\approx9.65\times10^5$ tokens/s，步时间为

$$
t_{\text{step}} = \frac{4\times10^{6}}{9.65\times10^{5}} \approx 4.15\ \text{s},
$$

与 $6ND_{\text{step}}/(N_{\text{gpu}}\mathrm{MFU}P_{\text{peak}}) = 1.68\times10^{18}/(4.05\times10^{17})\approx4.15$ s 一致。总训练 FLOPs 为

$$
C = 6\times70\times10^{9}\times2\times10^{12}=8.4\times10^{23},
$$

墙钟时间 $= C/(N_{\text{gpu}}\mathrm{MFU}P_{\text{peak}})=8.4\times10^{23}/(4.05\times10^{17})\approx2.07\times10^{6}$ s，约 24.0 天；GPU 小时约 $1024\times24.0\times24=5.90\times10^{5}$，GPU 年约 67.3。作为对照，100% 峰值下完成同样工作需要 $8.4\times10^{23}/(989\times10^{12}\times3.156\times10^{7})\approx26.9$ 个 GPU 年，MFU 40% 把它放大约 2.5 倍。

### 405B 模型：与 Llama 3 报告的交叉核对

Llama 3 405B 预训练使用 $D=15.6\times10^{12}$ token、405B 参数，报告的总计算量为 $3.8\times10^{25}$ FLOPs。按 $6ND$：

$$
6\times405\times10^{9}\times15.6\times10^{12}=3.791\times10^{25}\ \text{FLOPs},
$$

与报告的 $3.8\times10^{25}$ 几乎一致，说明该报告的 FLOPs 口径就是稠密模型的 $6ND$，基本未计注意力二次项与重计算。用其表 4 的三组配置复算（H100 稠密峰值按 989 TFLOP/s）：

| 配置 | GPU 数 | 序列长度 | 报告 MFU | 复算墙钟时间 | 复算 GPU 小时 |
| --- | --- | --- | --- | --- | --- |
| TP8 PP16 DP64 | 8,192 | 8,192 | 43% | 约 126 天 | 约 2.48e7 |
| TP8 PP16 DP128 | 16,384 | 8,192 | 41% | 约 66 天 | 约 2.60e7 |
| TP8 CP16 PP16 DP8 | 16,384 | 131,072 | 38% | 约 71 天 | 约 2.80e7 |

可以看到：把 GPU 数翻倍（并保持 16M token 的全局 batch）使墙钟时间减半，但 GPU 小时反而略增（因为 MFU 从 43% 降到 41%）；长上下文阶段 MFU 进一步降到 38%，在同样 16,384 卡上多花约 5 天。这些数字是“按报告 MFU 计算的理想墙钟”，不含故障、排队与检查点停顿；Llama 3 的实际有效训练时间见 [Goodput 单元](unit:sys.train.efficiency.goodput)。

### MoE 的量级核对

DeepSeek-V3 预训练 14.8T token 使用 2,664K H800 GPU 小时（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告），折合每卡约 $14.8\times10^{12}/(2.664\times10^{6}\times3600)\approx1{,}543$ tokens/s/GPU。按激活参数 37B 与 $6ND$ 折算，每卡有效算力约 $6\times37\times10^{9}\times1{,}543\approx3.4\times10^{14}$ FLOP/s，约为 BF16 稠密峰值的 35%；若用 FP8 峰值作分母则约为一半。原报告没有直接给出单一 MFU 数值，这里的换算也未计注意力二次项、重计算与实际峰值 SKU，只能作为“激活参数口径”的量级练习（数字待核验）；它足以说明：MoE 的 MFU 必须同时披露总参、激活参、精度与页/专家并行配置，否则无法复核。

## 变体、比较与报告口径权衡

| 指标 | 分子 | 分母 | 主要用途 | 容易掩盖什么 |
| --- | --- | --- | --- | --- |
| MFU | 模型理论 FLOPs（通常 $6N_{\text{act}}D$） | 墙钟乘 GPU 数乘峰值 | 跨并行配置比较算力兑现率 | 收敛效率、故障与排队、重计算代价 |
| HFU | 硬件实际执行 FLOPs（含重计算） | 同上 | 衡量硬件真实利用率、评估重算开销 | 模型质量与收敛；跨实现比较受额外算子影响 |
| tokens/s/GPU | 有效 token 数 | 墙钟乘 GPU 数 | 快速比较吞吐与容量 | padding、回滚 token、数据质量、模型规模 |
| 时间到收敛 | 达到目标损失所需时间 | 无 | 端到端训练目标 | 失败重跑、排队、不同目标损失的可比性 |
| goodput | 有效且未被回滚的 token | 包含故障与排队的墙钟 | 生产作业的真实交付率 | 模型质量、算法改进；见 goodput 单元 |

公开报告并排时，必须显式对齐口径：

| 工作与证据类型 | 模型与规模 | 硬件 | FLOPs 与峰值口径 | 报告值 |
| --- | --- | --- | --- | --- |
| [Megatron-LM](source:megatron-scale)，SC 2021，同行评议 | 1T 稠密 GPT，3,072 卡 | A100，BF16 | $6ND$，稠密 312 TFLOP/s；含数据加载、优化器与通信 | 502 PFLOP/s，163 TFLOP/s/卡，占峰值 52% |
| [MegaScale](source:megascale)，NSDI 2025，同行评议 | 175B 稠密，12,288 卡 | Ampere，BF16 | 原文 MFU 定义，未见逐项 FLOPs 明细 | 55.2% MFU，较 Megatron-LM 提升 1.34 倍 |
| [Llama 3](source:llama3-2024)，2024，技术报告 | 405B 稠密，16,384 卡 | H100，BF16 | $6ND$（与报告 $3.8\times10^{25}$ 一致），稠密约 989 TFLOP/s | 38%–43% MFU；8K 为 43%，16K 为 41%，128K 为 38% |
| [选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议 | 1T 稠密 GPT，3,072 卡 | A100，BF16 | 区分 model FLOPs 与 hardware FLOPs，稠密 312 TFLOP/s | MFU 56.3%，HFU 57.0% |

比较的结论不是“谁数字大谁更好”。Megatron-LM 在 3,072 卡上得到 52%，MegaScale 在 12,288 卡上得到 55.2%，两者模型规模、硬件代际与软件栈都不同；真正可迁移的经验是：**在同一模型、同一精度、同一硬件、同一统计窗口下，MFU 才能用于判断并行配置或优化是否有效**。若模型规模改变，大模型的 GEMM 更饱满、MFU 通常更高，这是一种规模效应而不是系统优化。

## 常见误区、反例与成立边界

1. **把稀疏峰值当分母**。H100 的 BF16 稀疏峰值约是稠密的 2 倍；如果用它作 $P_{\text{peak}}$，同样的训练 MFU 会从 43% 掉到 21.5%。厂商页面往往把“| with sparsity”与稠密数字并排，抄数字时漏掉限定词是最常见的错误。
2. **用总参数量给 MoE 算 MFU**。DeepSeek-V3 的 671B 总参与 37B 激活参数相差 18.1 倍；用总参算出的 MFU 会虚高同样倍数。反过来，如果拿“总参 MFU”去和稠密模型比，结论完全失真。
3. **把 HFU 当 MFU**。启用重计算后，硬件执行的是约 1.33 倍模型 FLOPs；如果报告用 $C_{\text{hw}}$ 却仍称 MFU，或只看 MFU 而不看 HFU，就无法判断重计算代价。逐层重算额外约一次前向，占模型 FLOPs 的 1/3；选择性重算的比例则小得多（约 $1+s/(6h)$）。
4. **把 MFU 当收敛效率**。MFU 40% 但数据好、超参对的训练，完全可能比 MFU 60% 但数据脏、学习率不佳的训练更早达到目标损失。数据质量与缩放律不在 MFU 里，见 `core.pretrain.scaling` 与 [数据预处理与加载系统](topic:sys.train.data)。
5. **跨精度横比**。H100 的 FP8 稠密峰值约是 BF16 的 2 倍。同样的实现改用 FP8，分母翻倍会让 MFU 看似减半，但墙钟可能更快；反过来，用 BF16 峰值去算 FP8 吞吐会得到大于 100% 的“MFU”。报告必须同时给出精度与峰值表。
6. **忽略长上下文注意力项**。$6ND$ 在 $s\approx 6d$ 时开始明显偏离真实 FLOPs；对 $d=16{,}384$ 的 405B 模型，128K 上下文的二次项约为 $6ND$ 的 133%。在长上下文阶段用 $6ND$ 算 MFU 会把注意力与 CP 通信的开销全部算成“浪费”。
7. **认为峰值是可达的**。峰值是 boost 时钟与理想指令组合下的上限；功耗墙、温度与 DVFS 都会降低持续频率。Chopper 在 8 张 AMD MI300X 上对 Llama 3 8B 的 FSDP 训练做多级剖析，发现频率开销（DVFS 效应）是理论性能与实际性能差距的最大单一来源，超过 MFMA 利用率损失、通信计算重叠与内核启动开销（[Chopper](source:chopper-2025)，2025，预印本；结论限于其 AMD MI300X 平台与配置）。这提醒我们：MFU 损失不全是“内核写得不好”。

假设被破坏时会发生什么？如果训练使用 MoE 且专家负载不均，激活参数口径的 $6ND$ 仍成立，但墙钟中的 all-to-all 与空专家 padding 会压低 MFU；如果使用张量并行但 micro-batch 太小，GEMM 形状变窄，$\eta_{\text{kernel}}$ 下降，MFU 随并行度上升而下降；如果统计窗口包含故障与排队，MFU 会把 goodput 损失也算进去，此时应与 goodput 并列报告而不是混用。

## 研究前沿与开放问题

2024 年以来的代表工作把 MFU 从“单点指标”推向“口径与工程并重”。

- **万卡规模下的 MFU**：MegaScale 在 12,288 张 Ampere GPU 上训练 175B 模型达到 55.2% MFU，并在 3,072→12,288 卡的强扩展实验中展示 MFU 从 59.1% 降到 55.2%、吞吐只线性扩展 3.73 倍而非 4 倍（[MegaScale](source:megascale)，NSDI 2025，同行评议）。它同时报告生产任务在数周内修复与恢复超过 100 次，说明高 MFU 必须与可用性一起看。
- **超大规模稠密训练的公开口径**：Llama 3 技术报告给出 405B 模型在 16K H100 上的 BF16 MFU 38%–43%，并明确表 4 的并行配置（TP/CP/PP/DP、序列长度、batch/DP、tokens/batch、TFLOPs/GPU），是少见的可复核口径（[Llama 3](source:llama3-2024)，2024，技术报告/预印本）。报告还给出超过 90% 的有效训练时间，这是第 5 单元讨论 goodput 的重要公开数据。
- **MoE 与低精度下的新口径**：DeepSeek-V3 以 671B 总参、37B 激活参数、14.8T token、2.788M H800 GPU 小时完成全流程训练，且未出现不可恢复的 loss spike 或回滚（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告/预印本）。它迫使社区同时报告总参、激活参、精度与 EP 配置；仅报一个 MFU 无法复现其成本结论。
- **剖析与硬件状态**：Chopper 提供从内核到层、阶段、迭代与多卡的多粒度刻画，在 AMD MI300X 上把 DVFS、MFMA 利用率、重叠与启动开销逐项比较（[Chopper](source:chopper-2025)，2025，预印本）。这类工作提示未来 MFU 的归因需要把功耗与频率状态纳入模型。
- **明确定义 HFU**：选择性重计算工作把 model FLOPs 与 hardware FLOPs 分开，并给出 $1+s/(6h)$ 的重算比例（[选择性重计算](source:selective-activation-recompute)，MLSys 2023，同行评议）；今天讨论“含不含重算”时仍应沿用这一区分。

开放问题包括：① 能否把 MFU 损失自动分解为内核、通信、气泡、重计算、数据与功耗六项，并给出置信区间？② MoE 的激活参数 MFU 与 all-to-all 效率如何联合报告，是否需要“MoE 专用峰值”口径？③ 低精度（FP8/FP4）峰值翻倍后，MFU 是否仍是跨精度可比的指标，还是应改用每美元/每焦耳有效 FLOPs？④ 峰值本身随功率封顶、冷却与频率变化，如何定义“可承诺峰值”？⑤ MFU 与时间到收敛、goodput 的联合报告应包含哪些最小字段？这些问题依赖昂贵的大规模对照实验，公开可复现数据仍有限。

## 自测与面试追问

1. **概念题**：为什么 MFU 的分母不能直接用厂商页面上带星号的最高 TFLOPS？请说出四个必须写清的限定词。提示：精度、稠密/稀疏、峰值时钟/功率条件、统计窗口。
2. **计算题**：70B 模型、1,024 张 H100、BF16 稠密峰值 989 TFLOP/s，若每步 4M token、步时间 4.15 s，MFU 是多少？若把分母换成 1,979 TFLOP/s，结果如何？答：约 40%；约 20%，但后者不是稀疏训练的合法 MFU，除非模型真的用了 2:4 稀疏。
3. **推导题**：某实现强制逐层重算，使每步硬件 FLOPs 增加 1/3、步时间也增加 1/3。MFU 与 HFU 分别如何变化？答：MFU 下降到原来的 0.75 倍，HFU 不变；因为分子 $6ND$ 不变而分母时间变长，HFU 的分子 $C_{\text{hw}}$ 与时间同比例增长。
4. **应用题**：MoE 模型总参 600B、激活 30B，报告称 MFU 70%。你首先怀疑什么？答：可能用总参替代了激活参数（虚高约 20 倍），或用了稀疏/低精度峰值；需要核对分子口径与分母精度，再用 tokens/s/GPU 反推量级。
5. **面试追问**：MFU 55%、goodput 有效率 80% 的系统，和 MFU 45%、goodput 有效率 98% 的系统，哪个更早完成训练？提示：有效算力约为 $0.55\times0.80=0.44$ 与 $0.45\times0.98=0.441$，几乎相同；还要看两者的目标 token 数与故障分布，详见 [Goodput 单元](unit:sys.train.efficiency.goodput)。

## 参考资料与覆盖检查

- [Megatron-LM 大规模训练](source:megatron-scale)（SC 2021，同行评议）：1T 模型 502 PFLOP/s、3,072 卡、每卡峰值 52%，以及流水线气泡与并行配置背景。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：12,288 卡、175B、55.2% MFU、强扩展与故障恢复工程经验。
- [Llama 3 技术报告](source:llama3-2024)（2024，技术报告/预印本）：405B、15.6T token、$3.8\times10^{25}$ FLOPs、表 4 的 MFU 与并行配置。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（2024，技术报告/预印本）：671B 总参/37B 激活、14.8T token、2.788M H800 GPU 小时。
- [选择性重计算](source:selective-activation-recompute)（MLSys 2023，同行评议）：MFU 与 HFU 定义、$1+s/(6h)$ 重算比例、A100 312 TFLOP/s 口径。
- [Chopper](source:chopper-2025)（2025，预印本）：多级 GPU 剖析与 DVFS/频率开销的归因。

### 覆盖检查与边界

本单元覆盖 `sys.train.efficiency.mfu` 的全部要点：MFU 公式与峰值精度口径；Megatron/MegaScale/Llama 3 报告的数值与原文口径；MFU 不反映收敛效率；MoE 按激活参数量重算 FLOPs。与相邻单元的边界如下：算子级 Roofline、Nsight 测量与基准规范属于 [性能剖析、基准与能耗](topic:sys.hw.measure)；显存重计算的机制属于 [显存管理与重计算](topic:sys.train.memory)（本单元只算它对 MFU/HFU 的影响）；并行维度的切分与通信属于 [并行策略](topic:sys.train.parallel)；由 MFU 反推 GPU 数与显存/网络账本属于 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)；故障、排队与回滚对有效吞吐的修正属于 [Goodput 单元](unit:sys.train.efficiency.goodput)。本单元不重复讲 Roofline 拐点、重计算实现细节与 goodput 的 MTBF 推导。
