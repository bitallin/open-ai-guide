---
uid: sys.hw.precision.training
kind: unit
title: FP8/FP4 训练配方与工程实现
description: 拆解 FP8 训练的缩放、格式选择、高精度累加、主权重与通信精度，比较 DeepSeek-V3、FP8-LM 与 2025–2026 年 FP4 训练路线，并给出回退 BF16/FP32 的判据。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

把线性层 GEMM 换成 FP8，理论峰值翻倍，但真实训练先遇到的往往是 loss spike、梯度溢出与精度下降。权重、激活、梯度、主权重、优化器矩、归约与损失对精度和动态范围的敏感度不同，前向、激活反向、权重反向三个 GEMM 的分布也不同；把 FP8 当开关会同时踩中格式、缩放、累加器与状态精度四类问题。

配方因此分化：Transformer Engine 风格用 per-tensor 延迟缩放、E4M3 前向、E5M2 反向；FP8-LM 把 8-bit 扩展到梯度通信、优化器状态与分布式训练（[FP8-LM](source:fp8-lm-2023)，预印本，2023）；DeepSeek-V3 对激活用 1×128、对权重用 128×128 细粒度缩放，全流程 E4M3（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）。2025–2026 年出现 FP4 探索：Quartet 在 Blackwell 上用 MXFP4 训练线性层（[Quartet](source:quartet-fp4-2025)，预印本，2025）；Hopper 上的工作在无原生 FP4 时把 FP8 计算与 MXFP4 激活/通信组合（[MXFP4 MoE on Hopper](source:fp4-moe-hopper-2026)，预印本，2026）。

学完本单元，你应能：① 解释 per-tensor/per-block、延迟与在线缩放的差别及 E4M3/E5M2 的选择；② 说明主权重、梯度、优化器状态与累加器为何保留 BF16/FP32，并手算 7B 字节预算；③ 复述 DeepSeek-V3 与 FP8-LM 的配方、前提与报告收益；④ 对比 FP4 路线（Quartet、Hopper MXFP4 MoE、ResRound、HiFloat4/MoEResQ），判断收益来自算力、存储还是通信；⑤ 用 loss、梯度、溢出、路由与长尾评测决定何时回退。

## 先修与直觉

先修是 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats) 的位分配与块缩放，以及 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 的 FP32 累加与吞吐口径；权重、梯度与优化器状态的常规拆分见 [混合精度与优化器状态](unit:sys.train.memory.mixed)。

直觉是“计算可以粗，账本必须细”：GEMM 每次读一批数、做大量乘加，可用低精度“传话”；主权重、优化器矩与损失是跨成千上万步累积的账本，需要更细的刻度与更宽的量程。缩放因子是量程旋钮，块缩放让每张小表各自调旋钮，避免一个离群值决定全局。边界：误差非白噪声、缩放有滞后、累加器可能更窄，不同训练目标的敏感度不同。

## 定义、符号与假设

记某层权重 $W\in\mathbb{R}^{N\times K}$、输入 $X\in\mathbb{R}^{B\times K}$、输出 $Y=XW^\top$。状态包括 FP32 主权重 $\theta$、前向权重副本、梯度 $G$、AdamW 矩 $m,v$。对块 $\mathcal{B}_b$ 与元素格式 $\mathcal{Q}_P$：

$$
q_i=\operatorname{round}\!\left(\frac{x_i}{s_b}\right)\in\mathcal{Q}_P,\qquad \hat{x}_i=s_b q_i,\qquad i\in\mathcal{B}_b.
$$

若 $x_i$ 在正规区，则 $|\hat{x}_i-x_i|\le u\lvert x_i\rvert$：E4M3 的 $u=2^{-4}$，E5M2 的 $u=2^{-3}$。per-tensor 取 $s=\max_k\lvert x_k\rvert/x_{\max}$；块级每块独立取 $s_b$。延迟缩放用最近 $H$ 步 amax 推断当前值：

$$
s_t=\frac{x_{\max}}{\max\!\left(a_{t-1},\dots,a_{t-H},\,\epsilon\right)},
$$

在线缩放则在生产者内核中先算当前 amax 再量化。硬件前提是 Hopper（`sm_90`，原生 FP8、无原生 FP4/块缩放）与 Blackwell（`sm_100`，原生 MXFP4/NVFP4）。DeepSeek-V3 的配置是 671B/37B MoE 与 H800；FP8-LM 是 GPT-175B 与 H100；这些是作者报告，不能外推。

## 缩放策略的推导：延迟缩放与块级缩放

**per-tensor 的问题。** 设张量最大值 1000，E4M3 的 per-tensor 缩放 $s=1000/448\approx2.232$，归零阈值 $s\cdot2^{-10}\approx0.00218$；分布在 0.01 以下的激活落入非正规区甚至归零，误差远大于 6.25%。按 1×128 分块后，多数块最大值可能只有 4，$s=4/448\approx0.00893$，归零阈值降到 $8.7\times10^{-6}$，小值恢复正常分辨率。分块不减少元素数，但把“一个离群值决定全局量程”变成“每块各自决定”，代价是缩放元数据与 amax 归约。

**延迟缩放的滞后风险。** 延迟缩放假设相邻步 amax 接近，以避免“先写高精度张量、再归约 amax、再量化”的额外访存。若某步 amax 增到历史最大值的 $r$ 倍，缩放后最大值变成 $r\cdot448$，超出 E4M3 上限的部分会饱和或变成 NaN；若 amax 突然下降，值整体偏小、落入非正规区，精度变差。历史窗口、保守余量与溢出计数只能缓解，不能消除滞后。

**块级与在线缩放。** DeepSeek-V3 把激活按 1×128 tile、权重按 128×128 块分组，在生产者内核里在线计算每组 amax。若缩放用 FP32 存储，激活侧每 128 元素多 32 位、即 0.25 bit/元素（约 3.1%），权重侧每 16384 元素多 32 位、约 0.002 bit/元素。块越小越能隔离离群值，但 amax 归约、缩放写回与 K 维对齐会增加开销。

**E4M3 与 E5M2。** 早期配方在反向用 E5M2，因为梯度动态范围大、反向对分辨率相对不敏感；DeepSeek-V3 把缩放细化后块内范围被压缩，于是全流程用 E4M3 换更高分辨率。选择取决于缩放粒度与张量分布，而不是固定教条。

## 训练配方：前向、反向与状态

FP8 训练的基本结构：线性层的三个 GEMM（前向 Fprop、激活反向 Dgrad、权重反向 Wgrad）用 FP8 输入、FP32 累加，输出转回 BF16/FP32；DeepSeek-V3 明确把 embedding、output head、MoE gating、normalization 与 attention 保留为 BF16/FP32，同时前向权重、激活与梯度用 FP8，Wgrad 可把激活以 FP8 缓存到反向使用（技术报告，2024）。

**累加精度。** DeepSeek-V3 报告在 H800 上 FP8 GEMM 的累加有效精度约 14 bit；对 $K=4096$ 的随机矩阵乘法，这会造成接近 2% 的最大相对误差。其对策是每累加 $N_C=128$ 个元素就把部分和提升到 CUDA Core 做 FP32 累加；这说明“FP32 累加”要核对是每个乘加都进入 FP32，还是内部窄累加后按周期提升。

**主权重、梯度与优化器状态。** 标准 BF16 混合精度每参数 16 字节（权重 2、梯度 2、主权重 4、两矩 4+4）。主权重必须保留 FP32：BF16 在 $\lvert\theta\rvert\approx1$ 的 ulp 是 $2^{-7}\approx0.0078$；若学习率 $10^{-4}$、梯度为 1，单步更新 $10^{-4}$ 小于半个 ulp（0.0039），会被舍回原值，而 FP32 的 $u=2^{-24}$ 足以保留。DeepSeek-V3 保留 FP32 主权重与用于 batch 累积的梯度、把 AdamW 矩降为 BF16；FP8-LM 的消融中主权重与优化器两矩都用 FP8 的设置会发散，因此采用计算与通信 FP8、主权重 FP16/BF16、优化器状态 FP8+FP16。

**通信精度。** 梯度从 BF16（2 B）降到 FP8（1 B）字节数减半；FP8-LM 报告 8-bit 梯度 all-reduce 相对 32-bit 方案理论减少 75% 通信、实测权重相关通信下降 63%–65%（部分 BF16 框架仍以 FP32 做 all-reduce，口径需核对）。DeepSeek-V3 把 MoE up-projection 前的激活与 down-projection 前的激活梯度量化为 FP8（缩放因子取 2 的幂），但保留 combine 组件为 BF16。

下面的伪代码概括一次 FP8 线性层前向与反向：

```text
输入: X[B×K] BF16, W[N×K] FP32 主权重, m/v 优化器状态
输出: Y, dX, dW, 更新后的主权重
1  X8, sX ← quantize_online(X)     # 1×128 tile, E4M3
2  W8, sW ← quantize_online(W)     # 128×128 block, E4M3
3  C ← MMA_fp8(X8, W8)             # 每 128 个 K 元素提升到 FP32 累加
4  Y ← dequant(C, sX, sW) → BF16
5  dY8, sY ← quantize(dY)          # E4M3 或 E5M2
6  dX ← dequant(MMA_fp8(dY8, W8))  # Dgrad
7  dW ← dequant(MMA_fp8(dY8, X8))  # Wgrad, 复用 FP8 激活缓存
8  master ← AdamW_update(master, dW, m, v)
```

三个 GEMM 的 FLOPs 不变（约 $6ND$），额外开销来自 amax 归约与量化/反量化；若融合进 prologue/epilogue 可隐藏，否则引入额外读写带宽；空间上 FP8 权重与激活缓存按字节减半，主权重、优化器状态与累加器仍按 4 B 或 2 B 计。

## 手算示例：显存与通信的字节预算

**例 1：7B 模型的状态显存。** 设 $N=7\times10^9$，只算状态、不含激活与缓冲区。标准 BF16 混合精度每参数 16 B：

$$
M_{\mathrm{BF16}}=7\times10^9\times16=112\times10^9\ \mathrm{B}=112\ \mathrm{GB}.
$$

若权重用 FP8（1 B）、梯度 BF16（2 B）、主权重 FP32（4 B）、一阶/二阶矩 BF16（各 2 B），每参数 $1+2+4+2+2=11$ B，总 77 GB，比标准少 35 GB（约 31%）。若按 DeepSeek-V3 的“主权重与梯度 FP32、矩 BF16”口径，每参数 $4+4+2+2=12$ B（另存 FP8 权重副本则 13 B），总 84–91 GB，比标准少 19%–25%。

**例 2：激活缓存与梯度通信。** 线性层输入 $B\times S\times H=4\times4096\times8192$ 有 $1.342\times10^8$ 个元素；BF16 缓存约 268.4 MB/层，FP8 约 134.2 MB/层；32 层对应 BF16 约 8.59 GB、FP8 约 4.29 GB，节省 4.29 GB。7B 参数、数据并行 64 卡时，每步梯度 all-reduce 原始字节为 14 GB（BF16，2 B）或 7 GB（FP8）；按每卡 100 GB/s 有效带宽，理论下界约 0.14 s 与 0.07 s。

## FP4 训练路线与 2025–2026 的探索

FP4 比 FP8 更依赖硬件与算法协同；当前证据主要来自预印本，模型规模、格式与内核各异，不能简单相加。

**Quartet（2025，预印本）。** 目标是用 Blackwell 原生 MXFP4 完成线性层三个 GEMM。做法：前向对权重/激活做块级 Hadamard 旋转后用 RMSE 准则裁剪（QuEST）再量化；反向用无偏随机舍入（SR）量化到 MXFP4；利用 32 元素块大小把旋转与反变换放在同一块上，快速 Hadamard 代价 $O(g\log g)$（$g\le256$ 时相对 GEMM 可忽略）；用面向 Blackwell 的 CUTLASS 内核分两阶段融合旋转、量化、缩放与 GEMM。作者称其精度可与 FP16/FP8 训练竞争，并报告当时 MXFP4 是唯一覆盖前向与反向全部布局的微缩放格式；这是特定模型与内核下的预印本结果。

**Hopper 上的 MXFP4 MoE（2026，预印本）。** Hopper 无原生 FP4 Tensor Core，因此核心 MoE 计算保持 FP8，只把激活与专家并行通信压成 MXFP4：通过直接 FP8↔FP4 量化/反量化避免“FP4→BF16→FP8”往返，并做缩放感知的行/列转换以对齐布局。作者报告 671B 规模下峰值激活显存下降 14.8%（11.8 GB），吞吐从 1157 提升到 1302 tokens/GPU/s（+12.5%），收敛性与强 FP8 基线相当。启示：在缺少原生 FP4 算力的代际上，“FP4 训练”的收益可以主要来自存储与通信。

**NVFP4 的残差与舍入（2026，预印本）。** ResRound 识别出前向激活与权重量化是 NVFP4 相对 BF16 差距的主要来源，并提出：稀疏激活残差（SAR）用双侧阈值选出大的中心化离群激活、以稀疏 BF16 残差恢复；激活感知权重舍入（AWR）用采样到的量化激活调整 E2M1 的向上/向下舍入，而不改变原生 NVFP4 缩放；再把两者与 NVFP4 GEMM 融合进一个内核。作者在 8 张 Blackwell GPU 上报告 Llama 2 7B/Llama 3.1 8B 达到 BF16 吞吐的 1.33×/1.30×，保留 TE-NVFP4 吞吐的 96.6%/96.3%，并在 GPT-2 345M/Llama 1.24B 上挽回 TE-NVFP4 与 BF16 损失差距的 30.7%/40.0%（[ResRound](source:nvfp4-resround-2026)，预印本，2026）。

**FP4 RL 的 rollout 失配（2026，预印本）。** HiFloat4 工作把编码与解码策略都放到 4-bit，发现主导退化来自 rollout 激活量化（离群值使大量激活下溢为零）；只把训练策略恢复高精度、rollout 仍用 FP4 甚至比全 FP4 更差，说明 rollout—训练不匹配才是主因。Rollout-ResQ 用稀疏残差修正与三级分层缩放，在 Qwen2.5-3B 上把与 BF16 的差距从 3.59% 缩小到 1.39%（MXFP4 从 13.6% 到 5.3%）；MoE 场景则强调路由器离散选择使两侧恢复必须对称（[HiFloat4](source:hifloat4-rl-2026)、[FP4 RL on MoE](source:fp4-rl-moe-2026)，预印本，2026）。后训练（尤其 RL）不能直接套用预训练配方。

## 对比与变体：FP8/FP4 配方谱系

表 1 汇总配方；收益依赖 GPU、模型规模、并行配置与基线，不能跨行加减。

| 配方/工作 | 缩放与格式 | 状态与累加 | 硬件依赖 | 报告结果与证据 |
| --- | --- | --- | --- | --- |
| FP8-LM | per-tensor 自动缩放；8-bit 梯度通信、优化器状态与分布式 | FP16/BF16 主权重；FP8+FP16 优化器状态 | H100；8-bit all-reduce | GPT-175B 真实显存降 39%、相对 BF16 快 75%、相对 TE 快 37%（预印本，2023，作者报告） |
| DeepSeek-V3 | 1×128 激活、128×128 权重；全 E4M3；在线 amax；缩放取 2 的幂 | FP32 主权重与梯度；BF16 矩；每 128 元素提升 FP32 累加 | H800（无原生块缩放） | 671B/37B、14.8T token；报告无不可恢复 spike；2.788M H800 GPU 小时（技术报告，2024） |
| Quartet | MXFP4；块级 Hadamard + QuEST 前向；随机舍入反向 | 保留高精度梯度与主权重 | Blackwell 原生 MXFP4 | 线性层三个 GEMM 用 FP4，精度据称与 FP16/FP8 竞争（预印本，2025） |
| Hopper MXFP4 MoE | 核心计算 FP8；激活与专家并行通信 MXFP4 | BF16/FP8 混合；FP32 累加 | Hopper（无原生 FP4） | 671B：峰值激活显存 -14.8%（11.8 GB），吞吐 +12.5%（预印本，2026） |
| ResRound | NVFP4 + 稀疏激活残差 + 激活感知权重舍入 | 原生 NVFP4 缩放不变；稀疏 BF16 修正 | Blackwell（8 卡实验） | Llama 2 7B/Llama 3.1 8B 为 BF16 吞吐 1.33×/1.30×（预印本，2026） |

选型：Hopper 求稳选 per-tensor 延迟缩放或内核模拟的块缩放；有大量离群激活且能改内核时选 DeepSeek-V3 式在线分块；受 HBM 容量或 MoE 通信限制时先采用 FP4 存储/通信，而不是等原生 FP4 算力。

## 何时回退到 BF16/FP32

回退是把低精度当作可降级加速路径。判断顺序：先看“是否继续发散”，再看“是否只是个别层/算子敏感”，最后看“是否质量长尾受损”。

**立即回退信号。** ① loss 不可恢复 spike、NaN 或梯度范数爆炸；② 溢出/饱和计数持续升高（E4M3 超过 448、E5M2 出现 Inf 的比例）；③ 注意力 logits 方差失控、softmax 饱和或 MoE 路由熵骤降；④ 同一配置在 BF16 下稳定、切到低精度后复现失败。此时回到最近检查点，把可疑模块（attention、归一化、门控、输出头）恢复 BF16/FP32，再逐层开放。

**灰度回退策略。** 把模型分为“高精度保护层”（embedding、输出头、norm、attention、MoE 门控、loss/reduction）与“可低精度层”（线性投影与专家 FFN 的大 GEMM）；先在短程训练里逐层从 BF16 切到 FP8，记录每层激活/梯度范围与误差，再决定是否扩展到全模型；FP4 路线还要监控 rollout 与训练策略对齐及长尾事实召回（见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)）。若端到端加速被 amax 归约/反量化/通信量化抵消，也应按 MFU 与每步时间分解回退。

| 触发信号 | 优先检查 | 处理 |
| --- | --- | --- |
| loss spike / NaN | 溢出计数、缩放历史、梯度范数 | 回滚检查点；恢复 attention/norm/head 为 BF16/FP32；重设缩放窗口 |
| MoE 路由不稳 | 路由熵、专家负载、训练/推理策略概率相关 | 保留 gate 与 combine 为 BF16；RL 场景检查两侧恢复是否对称 |
| 质量不降但长尾退化 | 事实召回、长上下文、生成质量 | 加入长尾评测；必要时提高反向/权重精度或回退 FP4 |
| 速度不升反降 | amax 归约、缩放写入、通信占比 | 融合缩放到 prologue/epilogue；否则回退 BF16 |

## 常见误区、反例与失效条件

1. **误区：FP8 训练就是所有权重、梯度、优化器状态都用 8 位。** 主权重、权重梯度、优化器矩与累加器通常保留 FP32/BF16；FP8-LM 的消融显示优化器两矩都用 FP8 会发散，DeepSeek-V3 也保留 FP32 主权重与梯度。
2. **误区：延迟缩放是唯一标准，在线缩放更差。** 延迟缩放只是避免“先写高精度再归约”的工程折中，代价是滞后与溢出风险；DeepSeek-V3 在分块足够细时选择在线 amax。
3. **误区：把缩放设成 $448/\mathrm{amax}$，FP8 就无损。** per-tensor 缩放下一个离群值会把整块量程拉大，小块内的小值落入非正规区甚至归零；E4M3 正规区有限，E2M1 更只有约 4.58 bit 的块内动态范围。缩放粒度、块大小与激活分布必须一起设计。
4. **误区：规格写着 FP32 累加，就不必关心累加器。** DeepSeek-V3 在 H800 上观察到 FP8 GEMM 的累加有效精度约 14 bit，$K=4096$ 时最大相对误差接近 2%，需要每 128 元素提升到 CUDA Core。必须用受控的 $K$ 与随机种子验证。
5. **误区：FP4 训练的收益都来自 FP4 算力。** Hopper 上的 MXFP4 MoE 把核心计算留在 FP8，收益来自激活显存与专家并行通信；Quartet 需要 Blackwell 原生 MXFP4 内核；ResRound 用 BF16 稀疏残差补精度。把存储/通信收益说成算力收益会高估硬件代际的普及速度。
6. **误区：训练 loss 稳定就说明低精度安全。** FP4 预训练会减慢罕见事实的习得，而验证 loss 只差 0.5%–2%；必须配合长尾评测与可复现实验（详见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)）。此外，缩放因子用 E8M0/E4M3 表示时可能饱和，块大小不整除 K 会产生填充，RL 中训练与 rollout 精度不一致会让策略概率对齐失效。

## 2024 年后的前沿与开放问题

- **DeepSeek-V3 的 FP8 混合精度（2024，技术报告/预印本）。** [DeepSeek-V3 技术报告](source:deepseek-v3-2024)给出 671B/37B MoE 在 H800 上的细粒度缩放、FP32 累加提升、BF16 矩与 FP32 主权重/梯度、FP8 激活与 MoE 通信；报告 14.8T token、2.788M H800 GPU 小时、无不可恢复 spike；它是工程报告而非同行评议论文。
- **FP8-LM 的全栈 8-bit 探索（2023，预印本）。** [FP8-LM](source:fp8-lm-2023)把 8-bit 推到梯度通信、优化器状态与分布式并行，报告 GPT-175B 的显存与速度收益。
- **原生 FP4 训练（2025，预印本）。** [Quartet](source:quartet-fp4-2025)展示 MXFP4 线性层训练在 Blackwell 上可与 FP16/FP8 竞争，但依赖 Hadamard、QuEST、随机舍入与专用内核。
- **FP4 的系统化修补（2026，预印本）。** [MXFP4 MoE on Hopper](source:fp4-moe-hopper-2026)、[ResRound](source:nvfp4-resround-2026)、[HiFloat4](source:hifloat4-rl-2026) 与 [FP4 RL on MoE](source:fp4-rl-moe-2026)从存储/通信、残差/舍入、rollout 激活与训练—推理对齐缩小差距；均为预印本。

开放问题：原生 FP4 在更大规模下能否保持收敛与长尾能力；反向用 FP4 时如何保证随机舍入可复现与梯度无偏；格式碎片化是否形成新“方言”；RL/Agent 中训练与 rollout 精度如何对称设计；软件模拟与原生硬件之间如何建立可比较的性能与精度模型。

## 自测与面试追问

以下 4 题按概念、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：为什么主权重通常要保留 FP32，能不能用 BF16 主权重加随机舍入？** BF16 在 $\lvert\theta\rvert\approx1$ 时 ulp 约 0.0078，学习率 $10^{-4}$、梯度为 1 的更新会被舍回原值；FP32 的 $u=2^{-24}$ 足以保留。随机舍入虽无偏，但方差大、依赖 RNG 且难复现，主流仍是 FP32。

**2. 计算：7B 模型，BF16 混合精度与“FP8 权重 + BF16 梯度 + FP32 主权重 + BF16 矩”各占多少状态显存？** 前者 16 B/参数，$7\times10^9\times16=112$ GB；后者 $1+2+4+2+2=11$ B/参数，77 GB，节省 35 GB（约 31%）。DeepSeek-V3 口径（FP32 主权重与梯度、BF16 矩）为 12 B/参数，84 GB。

**3. 计算：若 FP8 GEMM 的累加只有约 14 bit 有效精度，$K=4096$ 时为什么需要每 128 个元素提升到 FP32？** 14 bit 累加器的单位舍入约 $2^{-14}\approx6.1\times10^{-5}$，顺序累加 $K$ 项的误差量级约 $K\cdot u\approx0.25$（很粗的最坏情形上界，实际 RMS 小得多，论文报告最大相对误差约 2%）；把 $K$ 切成 128 段并在段间用 FP32 累加，可把段内误差限制在 128 项规模，同时利用两个 warpgroup 重叠隐藏开销。

**4. 诊断与设计：某团队在 Hopper 上“用 MXFP4 训练 MoE”，吞吐提升 12%，loss 与 FP8 基线相当；训练到 60% 出现 loss spike，如何理解并回退？** Hopper 无原生 FP4，这类工作通常核心计算仍在 FP8，只把激活与专家并行通信压成 MXFP4，故收益来自存储/通信而非 FP4 算力。spike 时先确认 BF16 同配置是否复现，检查溢出/饱和计数、缩放历史、梯度范数与注意力 logits；若属低精度，回滚最近检查点，把 attention/norm/head/gate 恢复 BF16/FP32，缩小块或改在线缩放，再逐层开放，并保留 FP32 主权重与检查点。

## 参考资料

- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告/预印本；671B/37B MoE 的 FP8 配方与累加提升。
- [FP8-LM](source:fp8-lm-2023)：预印本；8-bit 梯度、优化器状态与分布式训练。
- [FP8 Formats for Deep Learning](source:fp8-formats)：技术报告/预印本；E4M3/E5M2 格式与缩放。
- [Quartet](source:quartet-fp4-2025)：预印本；Blackwell 原生 MXFP4 训练。
- [Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs](source:fp4-moe-hopper-2026)：预印本；FP8 计算 + MXFP4 激活/通信。
- [ResRound](source:nvfp4-resround-2026)：预印本；NVFP4 的稀疏激活残差与权重舍入。

## 覆盖检查与边界

本单元覆盖全部要点：① FP8 的多方言（per-tensor/per-block、延迟/在线缩放、E4M3/E5M2 选择）；② 主权重、梯度、优化器状态与累加器保留 BF16/FP32 的必要性及字节预算；③ DeepSeek-V3 与 FP8-LM 的配方、前提与结果；④ Quartet、Hopper MXFP4 MoE、NVFP4 残差/舍入与 RL 对齐等 FP4 路线；⑤ 回退判据与灰度流程。边界：格式与 PTX 支持见 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)；误差与长尾评测契约见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)；成本与缩放律见 [精度感知缩放律与成本权衡](unit:sys.hw.precision.scaling)；PTQ 与 KV 量化属 [量化与压缩](topic:sys.inf.quant)。
