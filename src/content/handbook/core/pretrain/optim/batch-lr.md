---
uid: core.pretrain.optim.batch-lr
kind: unit
title: 批大小、学习率与临界批大小
description: 从梯度噪声尺度推导批大小与学习率的耦合，解释临界批大小、线性缩放的边界及大批量训练的收益与代价。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

大语言模型预训练一方面用大批量提升并行吞吐、摊薄通信与优化器更新开销，另一方面又要避免逐样本效率下降和训练不稳。增大批大小会降低梯度估计噪声，但若不调整学习率，单步进展未必增加；若机械地按比例放大学习率，又可能越过局部曲率稳定边界，导致 loss spike 甚至发散。批大小与学习率因此是受梯度噪声、曲率与并行效率共同约束的联合旋钮。

学完应能：
- 用单样本梯度协方差定义梯度噪声尺度与临界批大小，说明两者区别和前提；
- 从二阶展开推导最优学习率、单步最大期望下降、步数和样本数；
- 解释线性缩放规则为何只在小批量、噪声主导区近似成立；
- 说明学习率衰减与按比例增大批大小的凸二次/扩散等价性及其失效条件；
- 设计批大小探测、学习率缩放、warmup 与异常回退的联调方案。

## 先修与直觉

先复习[优化基础](topic:fnd.ml.optimization)与[深度学习训练](topic:fnd.dl.training)，并了解[训练优化主题](topic:core.pretrain.optim)的全貌。批梯度可看成真实梯度加零均值噪声：小批平均的噪声协方差与 $B$ 成反比。直觉上，增大 $B$ 让方向更准，于是可迈更大的步；当噪声已不主导，剩余误差来自曲率与有限步长，继续加批量只带来递减收益。

该直觉假设批内样本独立同分布、损失局部近似二次、更新形如 SGD。AdamW、动量、权重衰减、非平稳数据与混合精度会改变有效噪声和步长；相邻单元会补充这些机制，但“噪声主导到曲率主导”的分界仍具指导意义。

## 严格定义、符号与假设

设参数 $\theta\in\mathbb R^d$，目标 $L(\theta)$，单样本梯度 $g(z)=\nabla_\theta\ell(\theta;z)$，真实梯度 $G=\mathbb E[g(z)]=\nabla L(\theta)$，单样本梯度协方差 $\Sigma=\mathbb E[(g-G)(g-G)^\top]$。批大小 $B$ 的梯度为

$$
\hat G_B=\frac1B\sum_{i=1}^B g(z_i).
$$

独立采样下有 $\mathbb E[\hat G_B]=G$、$\operatorname{Cov}(\hat G_B)=\Sigma/B$，以及

$$
\mathbb E[\hat G_B\hat G_B^\top]=GG^\top+\Sigma/B.
$$

定义：
- **梯度噪声尺度** $B_{\mathrm{simple}}=\operatorname{tr}(\Sigma)/\|G\|^2$，$G\neq0$；它满足批梯度信噪比 $\mathrm{SNR}=\|G\|^2/(\operatorname{tr}(\Sigma)/B)=B/B_{\mathrm{simple}}$。
- **曲率加权临界批大小** $B_{\mathrm{crit}}=\operatorname{tr}(H\Sigma)/(G^\top HG)$，其中 $H=\nabla^2L(\theta)$ 为局部 Hessian，要求 $G^\top HG>0$。若 $H=\lambda I$，则 $B_{\mathrm{crit}}=B_{\mathrm{simple}}$。

| 符号 | 含义 | 关键假设 |
| --- | --- | --- |
| $G,H,\Sigma$ | 真梯度、局部 Hessian、单样本梯度协方差 | 在参数 $\theta$ 处冻结 |
| $B$ | 全局有效批大小（含累积） | 样本独立且损失按样本平均 |
| $B_{\mathrm{simple}}$ | 未加权梯度噪声尺度 | $G\neq0$，标量近似 |
| $B_{\mathrm{crit}}$ | 曲率加权临界批大小 | $H$ 半正定且 $G^\top HG>0$ |
| $\eta$ | 学习率或 SGD 步长 | 不含动量与自适应预条件时如上定义 |

这里 $B_{\mathrm{simple}}$ 与 $B_{\mathrm{crit}}$ 是**模型定义量**，不是普适常数；McCandlish 等用实测梯度噪声尺度预测大批量行为，属于**经验模型**，下文式 (2)—(5) 则是在明确假设下的**近似推导**。

基本假设：A1 批内样本独立同分布；A2 梯度无偏且二阶矩有限；A3 单步内损失可用二次函数逼近且 $H$ 不变；A4 三阶余项可忽略；A5 更新为 SGD 类线性步长。破坏 A1—A5 时下文公式只能作定性参考。

## 推导、证明或机制：二阶展开与临界批大小

取一步 $\theta'=\theta-\eta\hat G_B$。由 A3，二阶 Taylor 展开并取期望，利用 $\mathbb E[\hat G_B]=G$ 与 $\mathbb E[\hat G_B\hat G_B^\top]=GG^\top+\Sigma/B$，得

$$
\mathbb E[\Delta L]=-\eta\|G\|^2+\frac{\eta^2}{2}\left(G^\top HG+\frac{\operatorname{tr}(H\Sigma)}{B}\right)+O(\eta^3). \tag{2}
$$

记 $A=G^\top HG$、$S=\operatorname{tr}(H\Sigma)$。式 (2) 关于 $\eta$ 为凹二次式（$A+S/B>0$），令导数为零得固定 $B$ 下的最优学习率：

$$
\eta^*(B)=\frac{\|G\|^2}{A+S/B}=\frac{\|G\|^2}{A}\frac{B}{B+B_{\mathrm{crit}}}. \tag{3}
$$

代回得单步最大期望下降：

$$
D^*(B)=\frac{\|G\|^4}{2(A+S/B)}=D_\infty\frac{B}{B+B_{\mathrm{crit}}},\quad D_\infty=\frac{\|G\|^4}{2A}. \tag{4}
$$

于是 $B\ll B_{\mathrm{crit}}$ 时 $\eta^*(B)\propto B$，呈现线性缩放；$B\gg B_{\mathrm{crit}}$ 时 $\eta^*$ 趋于常数，单步进展趋于饱和。达到目标下降 $\Delta$ 所需步数与样本数为

$$
N(\Delta,B)=\frac{\Delta}{D_\infty}\left(1+\frac{B_{\mathrm{crit}}}{B}\right),\qquad T(\Delta,B)=NB=\frac{\Delta}{D_\infty}(B+B_{\mathrm{crit}}). \tag{5}
$$

当 $B=B_{\mathrm{crit}}$ 时步数是无限批量的 2 倍；$B\to\infty$ 最多再省一半步数，但样本数随 $B$ 线性增长，说明超过临界值后继续加批量“几乎不减少步数”却消耗更多样本。

**线性缩放的近似性。** 对一般 $(\eta,B)$，每样本期望下降为

$$
\frac{\mathbb E[-\Delta L]}{B}=\frac{\eta\|G\|^2}{B}-\frac{\eta^2}{2}\left(\frac{A}{B}+\frac{S}{B^2}\right). \tag{6}
$$

令 $B\to kB,\eta\to k\eta$，第一项和噪声项 $S/B^2$ 保持，曲率项 $A/B$ 变为 $k$ 倍。故只有当 $B\ll B_{\mathrm{crit}}$ 且步长足够小、曲率项可忽略时，线性缩放才保持每样本进展；继续放大后曲率项与稳定性约束占主导。

**学习率衰减与增大批量的凸近似等价。** 在局部凸二次、小步长 SGD 下，一步噪声协方差为 $\eta_t^2\Sigma/B_t$。以参数时间 $ds=\eta_t$ 衡量，每单位 $s$ 的噪声协方差是 $\eta_t\Sigma/B_t$，确定性流满足 $d\theta=-G\,ds$。因此工况 $(\eta_t,B_t)$ 与常数学习率 $\eta_0$、批量 $B'_t=B_t\eta_0/\eta_t$ 匹配 $\eta_0/B'_t=\eta_t/B_t$ 时，具有相同的扩散极限；若 $B_t=B_0$、学习率衰减到 $c\eta_0$，等价批量增至 $B_0/c$。这解释了 Smith 等“不衰减学习率而增大批量”的思想，但只是扩散近似：有限步长、动量、AdamW、权重衰减、离散样本顺序和泛化差异都会破坏逐轨迹等价性。

## 算法、机制与复杂度

实用做法是分阶段探测 $B_{\mathrm{simple}}$ 再做保守放大。在同一参数快照上取 $M$ 个独立大小为 $b$ 的小批 $g_b^{(m)}$，并用大批估计 $\hat G$，则

$$
\widehat{\operatorname{tr}(\Sigma)}\approx b\cdot\frac1M\sum_{m=1}^M\|g_b^{(m)}-\hat G\|^2,\qquad \hat B_{\mathrm{simple}}=\frac{\widehat{\operatorname{tr}(\Sigma)}}{\|\hat G\|^2}. \tag{7}
$$

估计受数据相关性、序列长度和 $\theta$ 非平稳性影响，应多次抽样取稳健统计并观察趋势。

```text
算法1 梯度噪声探测与批量/学习率联调
输入: 初始批量B0, 探测批量Bp, 上限Bmax, 初始学习率η0,
      探测间隔K, 安全系数γ(如0.5)
输出: 批量轨迹B_t与学习率轨迹η_t
1. 以(B0,η0)启动, 先执行warmup并监控loss与梯度范数
2. 每K步在固定参数快照上计算G_hat和trSigma_hat
3. B_noise_hat = trSigma_hat / ||G_hat||^2
4. 若B_t < γ*B_noise_hat且最近窗口稳定:
      B_new = min(2*B_t, Bmax)
      η_t = η_t * (B_new / B_t)   # 仅噪声主导区
      B_t = B_new
   否则冻结B, 转入衰减阶段
5. 出现loss spike或梯度异常: 回滚检查点, 隔离异常batch,
   减小η或撤销最近一次批量放大
6. 满足停止条件后返回轨迹和探测日志
```

复杂度：设 $C_{\mathrm{ex}}$ 为每样本前向加反向计算量，$P$ 为并行设备数，一步计算时间约为 $BC_{\mathrm{ex}}/P$ 加通信开销。固定总 token 数 $T$ 时，总计算量在理想情况下仍为 $O(TC_{\mathrm{ex}})$，但优化器步数和每步梯度同步次数约为 $T/B$；增大 $B$ 可减少同步次数、提高利用率，也会增加单步延迟。显存方面，若用梯度累积，逻辑批量不直接乘大激活显存，显存为 $O(|\theta|+|\text{优化器状态}|+M_{\mathrm{micro}})$，但梯度缓冲与流水线气泡仍需计入。探测本身每 $K$ 步增加 $O(MbC_{\mathrm{ex}})$ 开销；超过临界批量后，其样本效率损失通常大于通信节省，且通信与负载不均会让吞吐提前饱和。

## 手算示例：一维二次目标

取 $L(\theta)=\frac12a\theta^2$，$a=1$，在 $\theta=2$ 处评估。此时 $G=2$，$H=1$，设单样本梯度方差 $\Sigma=\sigma^2=4$。则 $B_{\mathrm{simple}}=4/2^2=1$，$A=G^\top HG=4$，$S=\operatorname{tr}(H\Sigma)=4$，$B_{\mathrm{crit}}=S/A=1$，$D_\infty=G^4/(2A)=16/8=2$。由式 (3)—(4)：

$$
\eta^*(B)=\frac{4}{4+4/B}=\frac{B}{B+1},\qquad D^*(B)=\frac{2B}{B+1}.
$$

| $B$ | $\eta^*(B)$ | $D^*(B)$ | 每样本下降 $D^*/B$ |
| --- | --- | --- | --- |
| 0.5 | 0.333 | 0.667 | 1.333 |
| 1 | 0.500 | 1.000 | 1.000 |
| 2 | 0.667 | 1.333 | 0.667 |
| 4 | 0.800 | 1.600 | 0.400 |
| 10 | 0.909 | 1.818 | 0.182 |
| $\infty$ | 1.000 | 2.000 | 0 |

复核：$B=1$ 时 $\eta^*=0.5$，式 (2) 给出 $-0.5\times4+\frac{0.25}{2}(4+4)=-2+1=-1$；$B=4$ 时 $\eta^*=0.8$，$D^*=-0.8\times4+\frac{0.64}{2}(4+1)=3.2-1.6=1.6$。若目标下降 $\Delta=1$，式 (5) 给出 $B=1$ 需 1 步、1 个样本，$B=4$ 需期望 0.625 步、2.5 个样本，$B=10$ 需期望 0.55 步、5.5 个样本：步数下降趋缓而样本成本上升。

再看线性缩放偏差：取 $B=0.5,\eta=0.25$，每样本下降为 $2-(0.25+0.5)=1.25$；若按比例放大到 $B=1,\eta=0.5$，每样本下降为 $2-(0.5+0.5)=1.00$，曲率项翻倍，证明线性缩放并非精确不变。

## 变体、比较与权衡

| 方案 | 机制与假设 | 收益 | 代价与适用边界 |
| --- | --- | --- | --- |
| 线性缩放加 warmup | 小批量噪声主导区 $\eta\propto B$ | 实现简单，早期防止大步长发散 | 接近或超过 $B_{\mathrm{crit}}$ 后过冲；对 AdamW 不能直接套用 |
| 平方根缩放 | 经验取 $\eta\propto\sqrt B$ | 大批量时比线性更保守 | 缺乏统一二阶保证，依赖优化器与数据 |
| 层自适应优化器 LAMB/LARS | 按层参数范数与更新范数做 trust ratio | 可支撑数万级批量训练，缓解层间尺度失衡 | 增加超参和调参成本，收益依硬件与任务而异 |
| AdamW/Adafactor | 逐参数自适应缩放，不显式服从 SGD 线性律 | 降低对全局步长尺度的敏感性，省显存（Adafactor） | 有效步长仍受 $\beta_2$、$\epsilon$ 与噪声影响；批量语义需重标定 |
| 不衰减学习率而增大批量 | 凸二次、小步长扩散近似下匹配 $\eta/B$ | 可把衰减转化为并行度，减少调参 | 超过 $B_{\mathrm{crit}}$ 无步数收益，泛化与有限步误差不保证 |

工程上，大模型常把全局批量设到数十万至数百万 token，并配合 warmup、梯度裁剪以及层归一化/自适应优化器；这些是不同模型规模、序列长度和硬件下的报告经验，不是“批量越大越好”的定律。决定是否放大批量，应同时比较：噪声探测估计的 $B_{\mathrm{simple}}$、每步延迟与通信占比、固定 token 预算下的验证损失、梯度范数与 loss spike 频率。若壁钟时间受同步限制，增加批量可减少步数；若目标是在固定数据预算下最大化每 token 进展，则超过临界批量后继续加批量通常得不偿失。关于优化器内部动量与权重衰减，见[优化器单元](unit:core.pretrain.optim.optimizers)；关于 warmup、cosine 与 WSD 曲线，见[学习率调度单元](unit:core.pretrain.optim.schedules)。

## 成立条件、反例、误区与局限

- **误区一：批量翻倍就必须把学习率翻倍。** 只在 $B\ll B_{\mathrm{crit}}$ 的噪声主导区近似成立。上例从 $B=10$ 的 $\eta^*=0.909$ 放大到 $B=100$ 时，线性缩放会得到 $\eta=9.09$，远超二次梯度下降稳定界 $\eta<2/\lambda_{\max}(H)=2$，会震荡发散；而按式 (3) 的 $\eta^*$ 应接近 0.99。不适合的批量下继续线性放大是训练不稳的常见根源。
- **误区二：大批量总能节省总训练成本。** 式 (5) 表明 $B$ 超过 $B_{\mathrm{crit}}$ 后步数最多再减半，样本数却线性增长。大批量可能降低单步延迟、提高硬件利用率，但若数据有限或按 token 计费，样本效率会变差；应区分壁钟时间、算力效率与样本效率。
- **误区三：临界批大小是固定常数。** 它依赖当前 $G,H,\Sigma$、数据分布、序列长度、优化器状态、动量与权重衰减，随训练阶段变化，还可能高度各向异性；标量 $B_{\mathrm{crit}}$ 只是简化。一次探测不能“终生使用”，应在若干训练阶段重复估计并检查漂移。
- **误区四：学习率衰减与增大批量完全等价。** 仅在凸二次、小步长、SGD 扩散近似下匹配噪声系数；有限步长曲率项、动量、AdamW、权重衰减、dropout 与数据顺序都会打破等价，批量增大还不可逆地消耗样本预算。
- **误区五：梯度累积和真正大批量毫无差别。** 梯度正确归一化并在累积完成后统一裁剪时，数学上接近大批量；若按小批分别裁剪、忘记除以累积步数，或把调度/优化器步数按微批误算，就会改变有效步长和更新频率。含 BatchNorm 的模型还受批统计差异影响。
- **局限与反例：** 在强非凸、尖锐曲率方向、MoE 路由不均衡、超长序列、异常样本或 fp16/bf16 溢出场景中，二阶模型与 i.i.d. 假设均会破坏；此时批量放大可能同时触发数值与优化稳定性问题。应配合[稳定性单元](unit:core.pretrain.optim.stability)中的梯度裁剪、归一化与回退策略，并用[缩放律主题](topic:core.pretrain.scaling)中的算力预算视角评估总体收益。

## 前沿与开放问题

2024 年后的相关讨论集中在训练时长、调度与算力分配，而非仅看批量本身：
- Hägele 等（2024，预印本，arXiv:2405.18392）研究训练时长不固定时的计算最优缩放，采用常数学习率加末端冷却的调度，指出固定 cosine 假设会改变模型尺寸与数据量的最优配比；该结果依赖其模型与拟合协议，尚非普遍定律。[原文](source:beyond-horizon-2024)
- MiniCPM（Hu 等，2024，预印本，arXiv:2404.06395）报告 WSD 调度和过训练小模型的实践，说明稳定段可继续训练或接退火；它侧重调度与数据配比，并未直接证明大批量在任意规模下更优。[原文](source:minicpm-2024)
- 早期大批量方法 LAMB（You 等，2019/2020，ICLR）用层归一化更新支撑超大批量训练，但其报告强依赖模型、硬件和调参，应视为经验证据而非普适结论。[原文](source:lamb-2019)

开放问题包括：如何在 AdamW、动量与权重衰减下定义并在线估计曲率加权的临界批量；批量组成（领域、序列长度、难度）如何改变 $\Sigma$；临界批量与 WSD、冷却和 Muon/自适应优化器如何联合调度；超大批量对泛化、sharpness 与数据重复风险的长期影响；以及如何在通信拓扑和流水线并行下以壁钟时间而非步数为目标优化批量。不同报告之间的结论分歧，很大程度上来自模型规模、数据质量、评估协议与硬件差异，需并报这些条件。

## 自测与面试追问

说明：以下为自测题，不是企业面试真题。
1. **概念**：写出 $B_{\mathrm{simple}}$ 与 $B_{\mathrm{crit}}$ 的定义，并说明 Hessian 如何进入后者。提示：$B_{\mathrm{crit}}=\operatorname{tr}(H\Sigma)/(G^\top HG)$；各向同性 $H$ 时两者相等，高曲率方向上的噪声会被加权。
2. **推导**：从式 (2) 推导 $D^*(B)$、$N(\Delta,B)$ 与固定总样本下总进展的变化。提示：$D^*=D_\infty B/(B+B_{\mathrm{crit}})$；$N=\Delta/D_\infty(1+B_{\mathrm{crit}}/B)$；固定样本数 $T$ 时总下降约 $T D^*(B)/B=TD_\infty/(B+B_{\mathrm{crit}})$，小批量更省样本，但步数更多。
3. **计算**：设一维二次目标 $G=1,H=2,\Sigma=8$，求 $B_{\mathrm{simple}},B_{\mathrm{crit}}$，以及 $B=4$ 时的 $\eta^*$、$D^*$；目标下降 0.5 时比较 $B=2$ 与 $B=8$ 的步数和样本数。提示：$B_{\mathrm{simple}}=B_{\mathrm{crit}}=8$；$A=2,S=16$，$B=4$ 时 $\eta^*=1/6$、$D^*=1/12$；$N=2(1+8/B)$，$B=2$ 时 10 步、20 样本，$B=8$ 时 4 步、32 样本。
4. **设计**：批量翻倍并线性放大学习率后出现 loss spike，如何诊断与处置？提示：先回滚检查点；检查梯度范数、更新范数与曲率稳定界，确认是否超过 $B_{\mathrm{crit}}$；重估噪声尺度，缩小学习率倍数或先延长 warmup，启用裁剪与异常 batch 隔离，并区分数据异常与数值溢出。
5. **应用**：有人主张“不衰减学习率，只增大批量”来省调参，你如何评估？提示：凸二次小步长下匹配 $\eta/B$ 有扩散等价性，但需批量随 1/η 增大；若超过临界批量则无步数收益且样本成本增加，AdamW/权重衰减与泛化也会破坏等价。

## 参考资料与覆盖检查

- McCandlish 等（2018），*An Empirical Model of Large-Batch Training*，预印本，arXiv:1812.06162。[原文](source:critical-batch-2018)
- Smith 等（2017/2018），*Don't Decay the Learning Rate, Increase the Batch Size*，ICLR 2018。[原文](source:dont-decay-2017)
- You 等（2019/2020），*Large Batch Optimization for Deep Learning: Training BERT in 76 minutes*，ICLR 2020。[原文](source:lamb-2019)
- Hägele 等（2024），*Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations*，预印本，arXiv:2405.18392。[原文](source:beyond-horizon-2024)
- Hu 等（2024），*MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies*，预印本，arXiv:2404.06395。[原文](source:minicpm-2024)

覆盖检查：本单元覆盖知识数据的四条要点：小批量学习率线性放大及过大失稳、临界批大小由梯度噪声尺度决定且超过后步数收益饱和、学习率衰减与按比例增大批量的凸近似等价、超大模型用自适应/层归一化优化器与更长 warmup 支持大批量。与[优化器单元](unit:core.pretrain.optim.optimizers)的分工是后者讲 Adam/AdamW/Adafactor/LAMB 的参数更新与显存；与[学习率调度单元](unit:core.pretrain.optim.schedules)的分工是后者讲 warmup、cosine 与 WSD 曲线；与[稳定性单元](unit:core.pretrain.optim.stability)的分工是后者讲裁剪、归一化、μP 与 spike 处理。本单元只聚焦批量—噪声—步长的耦合及其计算含义。

## 版本

复核日期：2026-12-24。示例数值已逐项复算；2024 年工作均按预印本标注，其结论需按具体模型、数据和硬件条件解读。
