---
uid: sys.hw.precision.numerics
kind: unit
title: 块缩放数值稳定性与验证
description: 分析块缩放 GEMM、attention 与优化器更新中的误差传播、离群值处理、随机舍入与 Hadamard 旋转，并给出长尾评测与可复现数值验证契约。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

最危险的数值问题不是 loss 变成 NaN，而是 loss 曲线看起来正常、模型却忘了罕见事实。2026 年的受控实验用模拟 4-bit 矩阵乘从零训练 Transformer：在合成传记数据上，NVFP4 需要 BF16 的 1.32×/1.52× 曝光次数才能达到同样的罕见事实召回率，而验证 loss 只差 0.5%–2%；即使两边都用 BF16 做评测矩阵乘，曝光成本仍有 1.26×/1.30×（[What the Loss Curve Misses](source:fp4-rare-facts-2026)，预印本，2026）。这说明“loss 对齐”不等于“能力对齐”，低精度误差会按通道、层与优化器状态结构化地累积。

块缩放运算的误差来自三处：元素格式的舍入与块内动态范围、长内积的累加精度、优化器对噪声的放大或过滤。离群值、随机舍入、Hadamard 旋转与残差修补各针对不同来源，但都有代价与失效条件。本单元建立可执行的误差模型、评测与验证契约，不做完整的数值分析。

学完本单元，你应能：① 推导 GEMM、attention 与优化器的一阶误差传播，解释累加精度为何关键，并区分最坏界与 RMS 估计；② 说明离群值、分块、Hadamard 旋转、稀疏激活残差与高精度残差流各解决什么问题、何时无效；③ 比较随机舍入与确定性舍入在无偏性、方差与可复现性上的取舍；④ 解释 loss 曲线为何漏掉长尾退化，并设计事实召回、长上下文与生成质量评测；⑤ 写出包含误差界、逐层敏感度、随机种子、跨硬件一致性与回退阈值的验证契约。

## 先修与直觉

先修是 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats) 的位分配与块缩放，以及 [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training) 的缩放与累加；注意力与 softmax 雅可比见 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)。推理侧量化属 [量化与压缩](topic:sys.inf.quant)，本单元只把 SmoothQuant 作为“平滑离群值”的对照。

直觉：量化误差像给每个数加一点带结构的扰动——GEMM 按权重混合输入扰动，attention 经 softmax 把 logit 扰动变成概率扰动，优化器把梯度噪声写进每一步更新。误差不一定随层数指数爆炸，但会在长内积、小更新与大离群值处放大；平均值（loss）会掩盖只在少数 token/事实上出现的偏差。边界：本单元公式多为一阶或最坏情形近似，真实误差依赖数据分布、块划分、内核顺序与硬件累加器；未注明来源的数字是手算或量级估计。

## 定义、符号与假设

对块 $\mathcal{B}_b$、缩放 $s_b$ 与格式 $\mathcal{Q}_P$，记量化误差 $e_i=\hat{x}_i-x_i$、相对误差 $\varepsilon_i=e_i/x_i$。正规区无溢出时 $|\varepsilon_i|\le u$：E4M3 的 $u=2^{-4}=6.25\%$，E5M2 的 $u=2^{-3}=12.5\%$；E2M1 用块内动态范围衡量。对矩阵定义 $\hat X=X+\Delta X$、$\hat W=W+\Delta W$，并记

$$
\varepsilon_X=\frac{\lVert\Delta X\rVert_F}{\lVert X\rVert_F},\qquad
\varepsilon_W=\frac{\lVert\Delta W\rVert_F}{\lVert W\rVert_F}.
$$

假设元素舍入误差近似独立、零均值、同方差（用于 RMS 估计）；最坏情形用 $|\varepsilon_i|\le u$ 逐项相加。注意力打分 $S=QK^\top/\sqrt{d}$。优化器以 AdamW 为例，更新 $\Delta\theta=-\eta\,\hat m/(\sqrt{\hat v}+\epsilon)$。验证指标包括 loss、固定 token 与固定 loss 两种口径的曝光成本、事实召回率、长上下文检索准确率、逐层相对误差、溢出率与种子间方差。

## 误差传播的推导：GEMM、attention 与优化器

**GEMM。** 忽略二阶小量，$\Delta Y=(\Delta X)W^\top+X(\Delta W)^\top+\Delta X(\Delta W)^\top$，取 Frobenius 范数：

$$
\frac{\lVert\Delta Y\rVert_F}{\lVert Y\rVert_F}
\le \varepsilon_X(1+\varepsilon_W)+\varepsilon_W
\approx \varepsilon_X+\varepsilon_W.
$$

最坏情形下 GEMM 相对误差约 $2u$（E4M3 约 12.5%）。但点积 $Y_{ij}=\sum_{k=1}^{K}X_{ik}W_{jk}$ 的正负误差会部分抵消：误差独立、零均值、方差 $u^2/3$ 时，相对误差的 RMS 约 $u\sqrt{2/3}\approx5.1\%$，与 $K$ 无关——前提是每个元素都被缩放得落进格式分辨率。

**累加精度。** 若累加器只有 $p$ 位有效精度、$u_a=2^{-p}$，顺序累加 $K$ 项的误差量级约 $K u_a$（最坏）或 $\sqrt K u_a$（RMS）。$K=4096$ 时，FP32（$u_a=2^{-24}$）最坏约 $2.4\times10^{-4}$；约 14 bit 的累加器（$u_a\approx6.1\times10^{-5}$）最坏约 0.25、RMS 约 0.0039。DeepSeek-V3 报告 H800 上 FP8 GEMM 在 $K=4096$ 时最大相对误差接近 2%，并用每 128 个元素提升到 CUDA Core 做 FP32 累加；切成 128 段后段内误差量级降到 $128u_a\approx0.0078$（最坏）或 $\sqrt{128}u_a\approx0.0007$（RMS），段间再用 FP32 累加（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）。

**Attention。** 记 $\Delta Q,\Delta K,\Delta V$ 为量化误差，打分扰动一阶近似为

$$
\delta s_{ij}=\frac{\delta q_i^\top k_j+q_i^\top \delta k_j}{\sqrt{d}}+O(\varepsilon^2),
\qquad
|\delta s_{ij}|\le \frac{(\varepsilon_Q+\varepsilon_K)\lVert q_i\rVert\lVert k_j\rVert}{\sqrt{d}}.
$$

若 $q,k$ 各坐标零均值单位方差、误差独立且相对标准差 $u/\sqrt3$，则缩放后 logit 扰动标准差 $\sigma_{\delta s}\approx u\sqrt{2/3}\,\sigma_q\sigma_k$：取 E4M3 的 $u=2^{-4}$ 得约 0.051，且与 $d$ 无关。softmax 雅可比 $\partial a_j/\partial s_k=a_j(\delta_{jk}-a_k)$ 的行绝对值和为 $2a_j(1-a_j)\le1/2$，因此

$$
\lVert\delta a\rVert_\infty\le\frac{1}{2}\lVert\delta s\rVert_\infty.
$$

典型情形下 0.051 的 logit 扰动对应不超过约 0.025 的概率扰动；E5M2、离群值或相关误差会让实际值更大。值向量 $V$ 的量化误差还直接叠加到 $AV$。

**优化器。** 对 $\Delta\theta$ 做一阶扰动：$\hat m$ 的噪声直接进入更新；$\hat v$ 的噪声经平方根减半并被滑动平均低通滤波。罕见事实实验显示：零均值梯度噪声可复现“只量化反向”的损失；噪声只进 Adam 二阶矩时像降低学习率、代价会消退，噪声进入更新本身则降低信噪比并携带约三分之二的曝光成本，提高学习率也不能抵消（预印本，2026）。这解释了为何反向梯度的无偏性比前向 MSE 更关键，也解释了为何部分 FP4 配方只在反向用随机舍入。

## 离群值、平滑、Hadamard 旋转与激活残差

**离群值与分块。** 激活离群值常集中在少数通道，权重在 2D 块内更均匀。per-tensor 缩放把离群值的量程压力传给全部元素；分块（激活 1×128、权重 128×128，或硬件 MX 的 32/NVFP4 的 16）限制受影响范围，但块内仍可能有离群值。E2M1 从块最大值到舍入为零阈值只有约 4.58 bit，E4M3 约 18.8 bit；块越大、离群值越突出，其余值越容易下溢。SmoothQuant 在推理侧把激活离群值迁到权重（属 [量化与压缩](topic:sys.inf.quant)）；训练侧更常用旋转与残差。

**Hadamard 旋转。** 取归一化 Hadamard 矩阵 $H_g$（$H_gH_g^\top=I$），对块做 $y=H_gx$。它保持 L2 范数并把最大坐标压到

$$
\lvert y_i\rvert=\left\lvert\frac{1}{\sqrt g}\sum_{j=1}^{g}(\pm x_j)\right\rvert\le\frac{1}{\sqrt g}\sum_j\lvert x_j\rvert\le\lVert x\rVert_2.
$$

理想情况下离群值 $A$ 被摊成约 $A/\sqrt g$，块最大值下降 $\sqrt g$ 倍，从而缩小绝对量化步长；随机 Hadamard 还让逆变换后的误差更接近不相关。代价是两次旋转与内核融合成本：快速 Hadamard 为 $O(g\log g)$，Quartet 直接用 $32\times32$ 的 Hadamard 矩阵并对齐 MXFP4 的 32 元素块（[Quartet](source:quartet-fp4-2025)，预印本，2025）。Hadamard 不创造信息；对“一个极大值加许多近零值”，旋转会把大值能量摊到所有坐标，小值仍难恢复；它需配合裁剪（如 QuEST 的 RMSE 准则）、残差或更小的块，且旋转块的布局须与 GEMM 的 K 维对齐。

**激活残差与高精度通路。** ResRound 的稀疏激活残差（SAR）用双侧阈值选出大的中心化离群激活，以稀疏 BF16 残差恢复到前向；激活感知权重舍入（AWR）用采样激活调整 E2M1 的舍入方向（[ResRound](source:nvfp4-resround-2026)，预印本，2026）。其思路是把“少数大值”从不适合 FP4 的通路里拿出来。另一类做法是保留高精度残差流或关键算子（attention、norm、门控、输出头）为 BF16/FP32，即 [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training) 的高精度保护层。离群值在通道上适合旋转/平滑，稀疏大值适合稀疏残差，跨层累积的敏感算子适合高精度通路。

## 随机舍入、确定性与可复现性

对 $q_{\mathrm{down}}\le x\le q_{\mathrm{up}}$，随机舍入以概率 $p=(x-q_{\mathrm{down}})/(q_{\mathrm{up}}-q_{\mathrm{down}})$ 取 $q_{\mathrm{up}}$，于是 $\mathbb E[Q_{\mathrm{RS}}(x)]=x$，方差 $p(1-p)(q_{\mathrm{up}}-q_{\mathrm{down}})^2\le(q_{\mathrm{up}}-q_{\mathrm{down}})^2/4$。最近偶数舍入（RN）在正规区有 $|\varepsilon|\le u$、确定性且最小化 MSE，但对小于半个 ulp 的更新会系统性舍回原值；向零舍入（RZ）有方向偏差。

| 舍入 | 偏差 | 方差/MSE | 可复现性 | 典型用途 |
| --- | --- | --- | --- | --- |
| RN | 对称分布下近似无偏；微小更新会丢 | 最小 MSE | 确定，易复现 | 前向激活/权重、推理 |
| RZ | 朝零的系统偏差 | 比 RN 差 | 确定，易复现 | 少用；只在对偏差不敏感处 |
| RS | 期望无偏 | 方差较大 | 需固定 RNG 与顺序 | 反向梯度、小更新；FP4 训练 |

Quartet 的分工正体现这一点：前向用 Hadamard + RMSE 裁剪 + 确定性量化以最小化前向误差，反向用随机舍入到 MXFP4 以保证梯度无偏（预印本，2025）。PTX ISA 从 8.7 起提供 `.rs` 修饰符，由调用者提供的 `rbits` 决定向上或向下（见 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)）；是否使用硬件 `.rs`、如何生成 `rbits`、每线程消耗多少随机位，都会影响速度与复现性。

**可复现性的层次。** ① bitwise：同硬件、内核、种子与归约顺序下完全一致；② 统计：换硬件或内核后误差分布、loss 与指标在容差内一致；③ 结论：多种子下“低精度是否退化”的方向一致。跨硬件 bitwise 通常不可得：归约顺序、split-K、布局重排、RNG 与 `.rs` 实现都会改变舍入路径。最低要求是记录种子、RNG 消耗、内核版本、GPU 型号与累加模式，并报告多种子均值与方差。[Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026) 的正面案例是：FP32 累加改为寄存器常驻并保持顺序后，可在 12 亿元素上与顺序参考逐位一致（预印本，2026）。

## 长尾、罕见知识与评测

**为什么 loss 看不出。** 预训练 loss 是全部 token 的平均，常见模式主导梯度；罕见事实只出现几次，量化噪声可能让模型“先学会高频、后学会稀有”，而平均 loss 的变化被高频部分淹没。罕见事实实验的数据：NVFP4 需要 BF16 的 1.32×/1.52× 曝光才能达到同样召回，loss 只差 0.5%/2%；相同 loss 下曝光成本约 1.2×；用 BF16 评测可降到 1.26×/1.30×，说明评测精度本身也会掩盖或放大差距（预印本，2026）。

**评测维度。** ① 固定 token 与固定 loss 两种口径：前者看同样训练量，后者看同样损失，两者差值本身就是低精度代价的信号；② 事实召回：封闭式问答中对长尾实体/属性做精确匹配或人工评分；③ 长上下文：needle-in-a-haystack、多跳检索、引用定位；④ 生成质量：领域困惑度、重复率、格式遵循、代码/数学正确率；⑤ 逐层诊断：单层替换后的 loss 变化、logits 相对误差、激活溢出率与块缩放分布。低精度配方应至少报告三类。陷阱：合成传记不能直接外推到真实语料；评测模型自身精度会改变差距；只看最终 checkpoint 会错过“先学会又遗忘”；数据配比、tokenizer 与学习率日程都会改变曝光成本。报告需写清数据、模型、token 数、格式、块大小、种子与评测精度。

## 手算示例：块缩放误差、Hadamard 与 attention 扰动

**例 1：E2M1 块内误差。** 取四元素示意块 $x=(4,\,0.4,\,0.2,\,0.1)$，块最大值 4，$s=4/6\approx0.667$。量化：$4/0.667=6\Rightarrow4$，误差 0；$0.4/0.667=0.6\Rightarrow0.5$，反量化 0.333，误差 $-0.067$（-16.7%）；$0.2/0.667=0.3\Rightarrow0.5$，反量化 0.333，误差 $+0.133$（+66.7%）；$0.1/0.667=0.15\Rightarrow0$，误差 $-0.1$（-100%）。$MSE=(0+0.0045+0.0178+0.01)/4\approx0.0081$，RMSE 约 0.09。误差被小值主导：40 倍的块内差距已超过 E2M1 的 24 倍“半最小非零值”边界。

## 数值验证契约

把“低精度是否可用”变成可复现契约，至少需要五个字段：误差界、逐层敏感度、随机种子、跨硬件一致性与回退阈值。下面的伪代码是最小流程：

```text
输入: BF16 基线, 候选配方(format, block, scale, accum), seeds, 评测集
输出: PASS / FALLBACK(模块/层) + 报告
1 每个 seed 短程训练(固定 token): 记录 overflow/underflow 率、
  缩放分布、梯度范数、loss 与 logits 统计
2 逐层敏感度: 每次只换一层/一个张量, 记录 loss 变化、
  输出相对误差、attention logit 误差
3 长尾评测: 事实召回、长上下文、生成质量; 按固定 token 与固定 loss 比较
4 跨硬件: H100/H800 与 B200(若可得)跑同一步/同 checkpoint, 比较统计量容差
5 任一门限超限: 标记该模块/层回退 BF16/FP32 并重跑; else PASS
6 报告: 格式、块大小、缩放、累加器、内核版本、种子、RNG 消耗与回退记录
```

**门限示例（按任务标定）。** 块内溢出率（如 E4M3 超过 448 的比例）与下溢率应低于数据驱动阈值；单层替换后的 loss 增量应小于评测噪声；attention logit 相对误差的中位数与尾部（max）分别设界；固定 loss 下罕见事实曝光成本不应超过基线过多；跨硬件 loss/概率差应在容差内。门限被突破时应触发回退。

**敏感度与精度分配。** 用逐层替换给每层/张量打“低精度敏感度”分数，据此分配精度：敏感层保留 BF16/FP32（attention、norm、门控、输出头），不敏感的大 GEMM 用 FP8/FP4；DeepSeek-V3 是工程实例（技术报告，2024），但其结论来自特定模型与阶段。证据上，理论界（$2u$、softmax 的 $1/2$）用于排除极端失效，受控实验估计典型代价，单次大规模报告只提供存在性证据，契约应同时引用至少两层。

## 对比与变体：验证方法与证据等级

| 方法 | 能发现什么 | 盲点 | 成本 | 适用阶段 |
| --- | --- | --- | --- | --- |
| 只报验证 loss | 整体平均退化、发散 | 长尾事实、稀有模式、评测精度影响 | 低 | 早期筛配方 |
| 固定 loss 评测 | 达到同一 loss 的 token/曝光成本 | 仍需长尾指标；依赖规模与数据 | 中 | 配方比较 |
| 罕见事实/长尾探针 | 稀有知识习得速度与召回 | 探针覆盖有限；合成数据外推性待验证 | 中 | 预训练/后训练验证 |
| 逐层替换/敏感度 | 哪些层/张量对精度敏感 | 多层同时降精度的交互可能漏掉 | 中高 | 精度分配与回退 |
| 误差界与溢出监控 | 极端失效、饱和/下溢、累加误差 | 最坏界保守，不能预测平均质量 | 低 | 运行时守护 |

初筛用固定 token 的 loss 加溢出率最便宜；若把 FP4 用于长训练或后训练，就必须加入罕见事实与长上下文探针，因为 loss 会漏掉这类差异；决定回退层时逐层敏感度比整模 loss 更有指导性；误差界与运行时监控防止极端事件，不能替代质量评测。

## 常见误区、反例与失效条件

1. **误区：验证 loss 相同就说明低精度可以接受。** NVFP4 在罕见事实召回上需要 1.32×/1.52× 曝光，而 loss 只差 0.5%–2%；必须同时报告固定 token 与固定 loss 口径下的长尾指标。
2. **误区：随机舍入总比确定性舍入好。** 随机舍入期望无偏但方差大，前向 MSE 通常劣于 RN；Quartet 只把 SR 用于反向，前向用确定性量化与 RMSE 裁剪。
3. **误区：Hadamard 旋转免费且总能救 FP4。** 旋转要两次变换、块对齐与内核融合（$O(g\log g)$ 或 $g\times g$ 矩阵乘），且不创造信息；对“一个极大值加很多近零值”，旋转会把大值能量摊开，小值仍难恢复，需配合 QuEST/残差/更小块。
4. **误区：最坏误差界就是实际误差。** GEMM 的 $2u$ 界假设误差同号且取最大，实际 RMS 常小一个量级；反过来，离群值、相关误差与长内积累加会让实际误差超过典型估计。验证要同时看 RMS 与尾部。
5. **误区：相同种子就能跨硬件 bitwise 复现。** 归约顺序、split-K、RNG 与 `.rs` 行为随硬件/内核变化；合理目标是固定种子下的统计一致，以及同一内核/顺序下的 bitwise 一致。
6. **误区：用 BF16 评测就能公平比较 FP4 模型。** 评测精度会改变测得的差距：BF16 评测把曝光成本比从 1.32×/1.52× 降到 1.26×/1.30×；报告必须写明评测矩阵乘精度。没有 NaN 也不等于安全，量表饱和、块内下溢与累加器截断仍会造成缓慢退化。

## 2024 年后的前沿与开放问题

- **精度感知缩放律（2024，预印本）。** [Scaling Laws for Precision](source:precision-scaling-2024)把低精度训练建模为“有效参数量”下降，用 465 次预训练（最大 1.7B 参数、26B token）拟合；对推理，它发现后训练量化退化随预训练数据量增加，过度训练后再量化可能得不偿失。拟合主要基于整数位宽，浮点格式仍需单独建模。
- **罕见事实与 loss 的盲区（2026，预印本）。** [What the Loss Curve Misses](source:fp4-rare-facts-2026)用合成传记控制曝光次数，量化了 NVFP4 的罕见事实习得成本，并指出梯度噪声进入更新比进入二阶矩更伤；仍属预印本、数据为合成。
- **NVFP4 的残差与舍入修补（2026，预印本）。** [ResRound](source:nvfp4-resround-2026)用稀疏激活残差与激活感知权重舍入恢复精度；其回收比例依赖模型与内核，尚未形成标准验证协议。
- **显存流量与累加顺序（2026，预印本）。** [Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)分析 FP4 训练的显存流量边界；其寄存器常驻 FP32 累加在 12 亿元素上与顺序参考逐位一致，并报告约 9.3% 内核时间与 9.6% CUDA Graph 吞吐改善。
- **FP4 RL 的 rollout 数值（2026，预印本）。** [HiFloat4](source:hifloat4-rl-2026)与 [FP4 RL on MoE](source:fp4-rl-moe-2026)指出 rollout 激活下溢与训练—推理策略不匹配是 FP4 RL 的主要退化源，需要对称恢复与 rollout 残差；后训练数值验证仍处早期。

开放问题：能否建立跨规模、数据与格式的“长尾曝光成本”预测式；浮点格式（指数/尾数、块大小、缩放类型）如何进入缩放律；验证契约的最小充分评测集是什么；随机舍入的硬件 RNG 与可复现标准如何统一；FP4/RL 中如何同时保证对齐、无偏梯度与可复现；误差界能否与实测尾部误差建立可校准关系。

## 自测与面试追问

以下 4 题按概念、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：为什么验证 loss 不足以判断 FP4 是否安全？应该补什么？** loss 是全体 token 的平均，高频模式主导；罕见事实、长上下文与生成质量可能在 loss 几乎不变时退化（NVFP4 实验中 loss 差 0.5%–2%，曝光成本高 1.32×/1.52×）。应补固定 loss 口径的曝光成本、事实召回、长上下文、生成质量与逐层误差，并写明评测矩阵乘精度。

**2. 计算：E2M1 块 $x=(4,0.4,0.2,0.1)$，缩放 $s=4/6$，求量化误差与 MSE。** 量化后 $(4,0.333,0.333,0)$；误差 $(0,-0.067,+0.133,-0.1)$；$MSE\approx(0+0.0045+0.0178+0.01)/4=0.0081$，RMSE 约 0.09。小值贡献大部分误差，说明块内动态范围是瓶颈。

**3. 计算：E4M3 误差独立均匀、$d=128$、$q,k$ 单位方差时，缩放后 logit 的 RMS 扰动与 softmax 输出上界是多少？** $\sigma_{\delta s}=u\sqrt{2/3}=0.0625\times0.8165\approx0.051$；softmax 的 ∞-范数 Lipschitz 界为 $1/2$，输出概率最大扰动约 0.025。E5M2 或离群值会更大；这是 RMS/上界估计，需用逐 token 最大误差验证。

**4. 设计：为一个新的 FP4 MoE 配方写验证契约。** 至少包含：① 固定 token 与固定 loss 两种预算下的 loss、事实召回、长上下文与生成质量；② 逐层/逐专家敏感度与回退阈值；③ 多种子与 RNG 记录，区分 bitwise 与统计复现；④ 跨 H100/B200 的统计容差与累加模式核对；⑤ 溢出/下溢率、缩放分布与 MoE 路由熵监控；⑥ 回退时的模块级方案（attention/norm/gate/输出头保留高精度）与检查点策略。

## 参考资料

- [Kumar et al., 2024 — Scaling Laws for Precision](source:precision-scaling-2024)：预印本；有效参数量、后训练量化与数据量。
- [Lu & Zhang, 2026 — What the Loss Curve Misses](source:fp4-rare-facts-2026)：预印本；FP4 预训练减慢罕见事实习得、梯度噪声与 Adam 状态。
- [Zhang et al., 2026 — ResRound](source:nvfp4-resround-2026)：预印本；稀疏激活残差与激活感知权重舍入。
- [Mummidi & Kundu, 2026 — Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)：预印本；显存流量、累加顺序与位级一致性。
- [Castro et al., 2025 — Quartet](source:quartet-fp4-2025)：预印本；前向 RMSE 裁剪、反向随机舍入与 Hadamard 旋转。

## 覆盖检查与边界

本单元覆盖全部要点：① 块缩放误差在 GEMM、attention 与优化器中的传播及累加精度；② 离群值处理——分块、SmoothQuant 对照、Hadamard 旋转、稀疏激活残差；③ 随机舍入与确定性舍入在无偏性、方差与可复现性上的取舍；④ 长尾退化与评测——固定 token/loss、事实召回、长上下文、生成质量；⑤ 数值验证契约——误差界、逐层敏感度、种子、跨硬件一致性与回退阈值。边界：训练配方见 [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)；格式与 PTX 舍入见 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)；缩放律与成本见 [精度感知缩放律与成本权衡](unit:sys.hw.precision.scaling)；推理侧 GPTQ/AWQ/SmoothQuant/KV 量化属 [量化与压缩](topic:sys.inf.quant)，本单元只把 SmoothQuant 作对照。
