---
uid: core.pretrain.optim.stability
kind: unit
title: 稳定性：梯度裁剪、归一化与 loss spike
description: 系统讲解预训练中的梯度裁剪、归一化与注意力约束、μP 超参数迁移以及 loss spike 的诊断、回滚与恢复策略，并给出可复算示例与失效条件。
order: 4
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

大语言模型预训练是非凸、随机且跨大量加速器并行的长周期优化。损失通常先快速下降后缓慢改善；若异常 batch 造成梯度爆炸、注意力 logits 放大、混合精度溢出或 MoE 路由塌缩，损失可能在几十步内跳升甚至变为 NaN。这种短时剧烈扰动称为 loss spike。轻微 spike 可能自行恢复，严重 spike 会污染优化器状态与权重，只能回滚检查点重训。稳定性不是简单调小学习率：学习率过小降低收敛速度并放大批量噪声，过大则引发失稳；裁剪阈值过小会使更新有偏，归一化与 logit 约束虽能限制激活尺度，也会改变梯度传播。

学完本单元应能：

1. 写出全局梯度范数裁剪、坐标裁剪与更新裁剪，并用光滑性上界分析其效果及 Adam 下的边界。
2. 解释 Pre-LN、RMSNorm、QK-Norm、logit soft-capping、router z-loss、残差缩放与小初始化的机制、代价和失效条件。
3. 推导 μP 的宽度缩放直觉，说明最优学习率跨宽度迁移的前提与不适用范围。
4. 设计 loss spike 监控与处置流程，包括回滚、跳批、降学习率、数据与数值检查，并分析复杂度。
5. 识别常见误区，区分定义、定理、经验规律与技术报告结论。

## 先修与直觉

先修包括[优化基础](topic:fnd.ml.optimization)、[深度学习训练](topic:fnd.dl.training)，以及[优化器单元](unit:core.pretrain.optim.optimizers)、[学习率调度单元](unit:core.pretrain.optim.schedules)、[批大小与学习率单元](unit:core.pretrain.optim.batch-lr)、[混合精度单元](unit:core.pretrain.optim.precision)。本单元聚焦“哪些量会失控、如何约束、失控后怎么办”，不重复 Adam 或调度公式推导。

三层直觉：一是优化器视角，更新是方向乘步长，梯度裁剪限制异常 batch 的位移，但 Adam 的坐标级缩放使原始梯度范数不等于更新范数；二是结构视角，残差流是恒等通路，归一化、QK-Norm、logit 软截断与残差缩放相当于护栏；三是规模视角，宽度改变每层求和项，μP 通过协调初始化与学习率使特征变化量不随宽度漂移。直觉只指出排查方向，不能替代光滑性、数值范围和分布假设；真实 spike 常是数据、优化器状态、精度和架构共同作用的结果。

## 定义、符号与假设

| 符号 | 含义 | 约定或典型取值 |
|---|---|---|
| $\theta_t$ | 第 $t$ 步参数 | 维度为 $P$ |
| $g_t=\nabla L(\theta_t)$ | 原始随机梯度 | 在混合精度中常先在 fp32 反缩放 |
| $c$ | 全局梯度范数裁剪阈值 | 经验值，常取正常梯度范数高分位数附近 |
| $\eta_t$ | 学习率 | 与调度相关 |
| $m_t,v_t$ | Adam 一阶、二阶动量 | 偏差校正后为 $\hat m_t,\hat v_t$ |
| $x_l$ | 第 $l$ 层残差流 | 形状为序列长度乘隐藏宽度 |
| $d_h$ | 单头维度 | 注意力打分缩放分母为 $\sqrt{d_h}$ |
| $r\in\mathbb R^E$ | MoE 路由器 logits | $E$ 为专家数 |
| $W$ | 隐藏层宽度 | μP 的缩放变量 |

严格定义：全局范数裁剪为 $\tilde g_t=g_t\min(1,c/\|g_t\|_2)$；坐标裁剪为 $\tilde g_{t,i}=\mathrm{clip}(g_{t,i},-c,c)$；更新裁剪则在优化器算出 $\Delta\theta_t$ 后令 $\Delta\theta_t\leftarrow\Delta\theta_t\min(1,c_u/\|\Delta\theta_t\|_2)$。Pre-LN 定义为 $x_{l+1}=x_l+F_l(\mathrm{Norm}(x_l))$，Post-LN 为 $x_{l+1}=\mathrm{Norm}(x_l+F_l(x_l))$。RMSNorm 为 $\mathrm{RMSNorm}(x)=\gamma\odot x/\sqrt{\frac1d\sum_{i=1}^d x_i^2+\epsilon}$。QK-Norm 在打分前归一化查询与键，例如以 L2 范数为例 $\hat q=q/\|q\|_2$、$\hat k=k/\|k\|_2$，分数为 $\alpha \hat q^\top\hat k/\sqrt{d_h}$。logit 软截断为 $\mathrm{cap}_c(z)=c\tanh(z/c)$。router z-loss 为 $\mathcal L_z=\lambda\frac1B\sum_{b=1}^B(\log\sum_{e=1}^E e^{r_{b,e}})^2$。

假设与结论类型：讨论下降上界时假设 $L$ 光滑且梯度可测；讨论 Pre-LN 时在忽略子层雅可比乘积的简化下分析恒等路径；μP 的精确陈述属于宽度趋于无穷、指定参数化与优化器下的渐近理论，而“最优学习率可零样本迁移”是论文中的实验与理论结合结论；裁剪阈值、阈值倍数与 spike 判定规则属于经验规律，需按模型规模、精度和数据重新校准。

## 推导、证明或机制

### 梯度裁剪与光滑性上界

若 $L$ 为 $L$-光滑，则对步长 $\eta$ 有
$$
L(\theta-\eta g)\le L(\theta)-\eta\|g\|^2+\frac{L\eta^2}{2}\|g\|^2=L(\theta)-\eta\left(1-\frac{L\eta}{2}\right)\|g\|^2.
$$
因此 $\eta<2/L$ 时梯度步下降。裁剪后令 $\tilde g=g\min(1,c/\|g\|)$。若 $\|g\|>c$，则 $g^\top\tilde g=c\|g\|$，$\|\tilde g\|=c$，于是
$$
L(\theta-\eta\tilde g)\le L(\theta)-\eta c\|g\|+\frac{L\eta^2c^2}{2}.
$$
当 $\eta<2/L$ 时，$\frac{L\eta^2c^2}{2}<\eta c^2<\eta c\|g\|$，故单步仍下降；若 $\eta\ge2/L$，该上界不再保证下降。裁剪保持梯度方向不变，但随机梯度下会引入偏差：若 $\|g\|$ 经常超过 $c$，期望裁剪梯度不等于真实梯度，可能减慢收敛并偏向梯度较小的参数区域。阈值应高于正常梯度范数的常见分位点，并监控裁剪触发比例。

Adam 的更新为 $\theta_{t+1}=\theta_t-\eta_t\hat m_t/(\sqrt{\hat v_t}+\epsilon)$。第一步有 $\hat m_1=g_1$、$\hat v_1=g_1^2$，故更新约为 $\eta\,\mathrm{sign}(g_1)$；把梯度整体乘常数不改变第一步更新。因此裁剪原始梯度并不直接给出 $\|\Delta\theta\|\le\eta c$ 的结论；若要把参数位移限制在阈值内，应使用更新裁剪或在 Adam 后再裁剪。原始梯度裁剪仍有价值：它抑制异常值导致二阶矩 $v_t$ 长期膨胀、减少溢出，并在多步且不同 batch 的裁剪比例变化时改变动量的相对权重。

### 归一化、残差与注意力约束

Pre-LN 的雅可比为 $\partial x_{l+1}/\partial x_l=I+J_{F_l}J_{\mathrm{Norm}}$。展开多层乘积时，恒等项提供一条直达深层的路径；Post-LN 的输出先经过归一化，输入到下一层的恒等路径被归一化雅可比缩放，深层堆叠时更易出现梯度消失或爆炸，通常需要 warmup 与小初始化配合。Pre-LN 并非绝对稳定：残差分支不断累加，残差流范数可随深度增长，最终仍可能造成 logits 或注意力打分过大，需要最终归一化、QK-Norm 或 logit 约束。

RMSNorm 对 $y=x/r$、$r=\sqrt{\frac1d\sum x_i^2+\epsilon}$、$\gamma=1$ 的雅可比为
$$
\frac{\partial y_i}{\partial x_j}=\frac1r\left(\delta_{ij}-\frac{x_ix_j}{dr^2}\right).
$$
沿径向 $x$ 的方向导数为 $\sum_j\frac{\partial y_i}{\partial x_j}x_j=\frac{x_i\epsilon}{r^3}$。当 $\epsilon=0$ 时径向分量恰为零，即整体缩放被归一化投影掉；$\epsilon>0$ 时保留极小径向分量。这解释了 RMSNorm 的尺度不变性，也说明它不等于 LayerNorm：不减去均值，因此不消除平移方向。

QK-Norm 若采用 L2 归一化，则 $|\hat q^\top\hat k|\le1$，从而 $|\alpha\hat q^\top\hat k/\sqrt{d_h}|\le|\alpha|/\sqrt{d_h}$，注意力打分不再随 $W_q,W_k$ 权重范数增长。若采用 RMSNorm，向量范数为 $\sqrt{d_h}$，点积上界为 $d_h$，打分上界为 $|\alpha|\sqrt{d_h}$；无论哪种，尺度都由显式温度和归一化层控制，而不是隐含地由权重范数放大。

logit 软截断 $z'=c\tanh(z/c)$ 满足 $|z'|<c$，导数 $\mathrm{sech}^2(z/c)\in(0,1]$。它在 $|z|\ll c$ 时近似恒等，在 $|z|\gg c$ 时饱和，既防止极端 logits 引起 softmax 溢出或近似 one-hot 的梯度消失，也会在饱和区减小梯度。router z-loss 对路由 logits 的梯度为 $\partial\mathcal L_z/\partial r_i=2\lambda z\,p_i$，其中 $z=\log\sum_e e^{r_e}$、$p=\mathrm{softmax}(r)$。它惩罚 log-sum-exp 的幅度，抑制路由 logits 整体漂移与溢出，但不直接约束专家负载是否均衡；负载均衡通常还需要均衡损失、容量限制或偏置调整等机制。

残差缩放与小初始化：若各分支输出零均值且近似不相关，$\mathrm{Var}(x_L)=\mathrm{Var}(x_0)+\sum_{l=1}^L\mathrm{Var}(F_l)$。若每个分支乘以 $1/\sqrt{2L}$，分支方差合计为 $O(1)$，避免随深度线性增长；小初始化也降低早期分支贡献。代价是分支初期接近恒等映射，需要足够训练步数才发挥作用。μP 进一步把宽度规则化：对 $h_i=\sum_{j=1}^W W_{ij}x_j$，若 $W_{ij}\sim\mathcal N(0,\sigma_w^2/W)$，则 $\mathrm{Var}(h_i)=O(1)$。SGD 下 $\Delta W_{ij}=-\eta g_i x_j$，于是 $\Delta h_i=-\eta g_i\sum_j x_j^2\approx-\eta W g_i s_x^2$，其中 $s_x^2=O(1)$。取 $\eta=\eta_0/W$ 可使 $\Delta h_i=O(1)$，不随宽度漂移；μP 将这类坐标缩放推广到注意力、输出层和 Adam 类优化器，从而支持小模型调参后迁移到更大宽度。其结论依赖宽度极限、参数化细节与优化器假设，不自动覆盖深度、序列长度、批大小和数据分布变化。

## 算法、机制与复杂度

```text
输入: 模型 theta, 优化器状态, 数据加载器 D, 检查点池 C,
      学习率 eta, 裁剪阈值 c, 监控窗口 W, 回滚阈值 k
循环每一步 t:
  取 batch b = D.next()
  前向计算 loss(b), 检测非有限值
  反向传播, 得到梯度 g
  若使用 fp16: 先按 loss scale 反缩放 g 到 fp32
  计算全局范数 ||g||2, 记录裁剪比例
  g <- g * min(1, c / max(||g||2, eps))
  优化器更新 theta, 并记录更新范数 ||delta theta||2
  若 loss 超过窗口均值加 k 倍标准差, 或出现 NaN/Inf:
      停止当前更新
      检查数据 b、溢出标志、激活与路由统计
      回滚到 spike 之前最近的检查点
      跳过 b 或重新打乱近邻数据
      按预设策略降低学习率或延长 warmup
  每 K 步保存检查点
```

复杂度：全局梯度范数裁剪需要一次 $O(P)$ 梯度遍历，额外显存 $O(1)$，分布式训练中需对范数平方做一次 all-reduce 标量；更新裁剪同样 $O(P)$。RMSNorm、QK-Norm 每 token 每层额外 $O(d)$ 或 $O(d_h)$ 计算与少量显存；logit soft-capping 为 $O(V)$（对词表）或 $O(T^2)$（对注意力打分）；router z-loss 每 token 为 $O(E)$。保存与恢复检查点开销为 $O(P\cdot\mathrm{bytes})$ I/O，通常异步保存以隐藏部分开销。μP 仅改变配置与学习率，不增加前向计算。

## 手算示例

**例一：梯度裁剪与 Adam 第一步。** 设参数 $\theta=(1,-2)$，原始梯度 $g=(6,8)$，阈值 $c=5$，SGD 学习率 $\eta=0.1$。先算 $\|g\|_2=\sqrt{36+64}=10>5$，缩放因子 $10/5$ 的倒数为 $0.5$，故 $\tilde g=(3,4)$。未裁剪更新 $\Delta\theta=(-0.6,-0.8)$，更新范数为 $1.0$，$\theta'=(0.4,-2.8)$；裁剪后 $\Delta\tilde\theta=(-0.3,-0.4)$，更新范数为 $0.5$，$\theta'=(0.7,-2.4)$。方向保持一致，步长减半。

若改用 Adam，取 $\beta_1=0.9$、$\beta_2=0.999$、$\epsilon=10^{-8}$，第一步偏差校正给出 $\hat m_1=g$、$\hat v_1=g^2$，更新分量约为 $\eta g_i/(|g_i|+\epsilon)$，未裁剪为 $0.1\times(1,1)$，裁剪后仍为 $0.1\times(1,1)$：第一步尺度完全抵消。这说明原始梯度裁剪在 Adam 首步可能看不出效果；但异常梯度会使 $v_t$ 后续长期偏大，并可能造成溢出，因此仍需结合更新裁剪与监控。

**例二：RMSNorm 与 QK-Norm。** 取 $x=(3,4)$，$d=2$，$\epsilon=0$。$\frac1d\sum x_i^2=(9+16)/2=12.5$，$r=\sqrt{12.5}\approx3.5355$，故 $y=(3,4)/3.5355\approx(0.8485,1.1314)$；若 $\gamma=(2,0.5)$，则输出为 $(1.6971,0.5657)$。将 $x$ 整体放大十倍，输出不变（$\epsilon=0$ 时严格成立）。对 QK-Norm，取 $d_h=2$、$q=(2,0)$、$k=(2,4)$、$\alpha=1$：未归一化时 $q^\top k/\sqrt{2}=4/1.4142\approx2.8284$；L2 归一化后 $\hat q=(1,0)$、$\hat k\approx(0.4472,0.8944)$，$\hat q^\top\hat k\approx0.4472$，分数约为 $0.3162$，远小于未归一化值。对 logit 软截断取 $c=10$：$z=20$ 时 $z'=10\tanh(2)\approx9.640$，导数 $\mathrm{sech}^2(2)\approx0.0707$；$z=5$ 时 $z'\approx4.621$，导数约为 $0.786$，显示饱和区梯度显著变小。

## 变体、比较与权衡

| 机制 | 直接约束对象 | 主要收益 | 代价或失效条件 |
|---|---|---|---|
| 全局范数梯度裁剪 | 原始梯度方向与长度 | 限制异常 batch 位移，保护二阶矩 | 阈值过小引入偏差；Adam 下不直接约束更新范数 |
| 坐标或值裁剪 | 单坐标梯度幅值 | 实现简单，防单点溢出 | 改变方向；与全局范数不等价 |
| 更新裁剪 | 优化器输出步长 | 直接限制参数位移，兼容 Adam | 需额外遍历；阈值需随宽度和层调整 |
| Pre-LN / Post-LN | 子层归一化位置 | Pre-LN 保留恒等梯度路径 | Pre-LN 残差流可增长；Post-LN 依赖 warmup 与初始化 |
| RMSNorm | 激活整体尺度 | 少去均值计算，尺度不变 | 不消除平移；$\epsilon$ 与权重范数仍影响行为 |
| QK-Norm | 查询键点积尺度 | 抑制注意力 logits 增长 | 不约束 value 与 MLP；学习率温度仍需调 |
| logit soft-capping | 最终或注意力 logits | 防溢出、限制极端 softmax | 饱和区梯度小，阈值过小妨碍收敛 |
| router z-loss | 路由 logits 整体幅度 | 稳定 MoE 路由数值范围 | 不保证负载均衡，需配合均衡机制 |
| μP | 宽度相关初始化与学习率 | 小模型学习率可迁移到大宽度 | 不保证深度、批大小、序列长度迁移 |
| 残差缩放与小初始化 | 分支初始贡献 | 控制深层方差累积 | 过小导致初期欠拟合或收敛慢 |

选型上，所有大规模预训练都应具备裁剪与检查点回滚；深层 Transformer 通常默认 Pre-LN、RMSNorm 与稳定初始化；若注意力熵或最终 logits 出现异常，再引入 QK-Norm 或软截断；MoE 模型需要路由数值监控与 z-loss 或均衡机制并用；μP 适合频繁改变宽度的调参场景，但不能替代对实际规模的验证。

## 成立条件、反例、误区与局限

1. **误区：裁剪阈值越小越安全。** 若阈值低于正常梯度范数的常见水平，绝大部分步骤都被缩放，等效学习率下降并产生有偏更新；应监控裁剪比例，在正常分布的高分位附近取值，而非固定照搬某个数字。
2. **误区：用了 Pre-LN 就不会失稳。** Pre-LN 只保证恒等路径不易消失，残差流范数仍可随深度和训练增长，最终层 logits 与注意力打分仍可能爆炸；反例是训练后期注意力熵骤降伴随 logits 增大，需要 QK-Norm 或 logit 约束。
3. **误区：Adam 下裁剪原始梯度就能限制参数更新。** 如手算所示，第一步 Adam 对整体缩放不敏感，而 $\hat m/\sqrt{\hat v}$ 可由历史状态放大或缩小；若要硬上界应使用更新裁剪。
4. **误区：μP 能保证所有超参数零样本迁移。** μP 的推导依赖宽度极限、特定参数化与优化器假设；批大小、序列长度、深度、数据配比和训练步数改变时最优点会移动，论文中的迁移结论不能无条件外推。
5. **误区：loss spike 一定来自坏数据。** 也可能是学习率过高、warmup 不足、fp16 溢出、优化器二阶矩滞后、路由塌缩或实现 bug；仅跳过 batch 而不回滚可能保留已被污染的动量，随后在相似数据上再次 spike。
6. **误区：归一化和软截断没有副作用。** soft-capping 在饱和区导数趋近零，会减慢难样本学习；z-loss 只压低 log-sum-exp 幅度，不修复路由负载；bf16 动态范围大但仍可能溢出，fp16 需正确反缩放后再裁剪。假设被破坏（例如梯度方差无界、数值持续溢出或数据分布突变）时，任何单一约束都可能失效。

## 前沿与开放问题

- [Scaling Laws for Precision](source:precision-scaling-2024)（2024，预印本）研究低精度对训练与推理缩放律的影响，指出低精度误差会改变最优模型尺寸与数据量。与本单元的关系是：量化误差在参数、激活、梯度上的分布不同，会与裁剪阈值、归一化及 spike 判定耦合；其稳定性边界仍需按硬件和数值格式验证，预印本结论不宜当作普遍定律。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)（2024，技术报告预印本）报告了 671B 总参数、37B 激活参数的 MoE 模型，采用无辅助损失负载均衡、多 token 预测与 FP8 混合精度训练等工程方案。它展示了大规模 MoE 与低精度训练的稳定性实践，但属于厂商技术报告，未经过同行评议，具体配置的最优性与可复现性不能直接外推到其他数据、硬件和规模。
- [Spike No More](source:spike-2023)（2023，预印本）对预训练 loss spike 的成因与稳定性改进进行了分析，是理解 spike 诊断的重要背景，但并非 2024 年以后的工作。

- [Kimi K2: Open Agentic Intelligence](source:kimi-k2-2025)（2025，技术报告预印本，作者报告）描述了 1T 总参数/32B 激活的 MoE 在 15.5T token 上使用 MuonClip 与 QK-clip：监控每层/每头注意力 logit 的最大值，超过阈值时缩放对应的 query/key 投影，以抑制注意力 logit 爆炸，报告未出现 loss spike。该机制把“稳定性约束”直接写入注意力参数更新，区别于事后回滚；但结论来自单一模型/团队报告，阈值选择、对长上下文与表达力的影响、以及跨架构可迁移性仍需独立验证。

开放问题包括：缺乏能预测 spike 的统一理论，残差流范数、注意力熵、优化器动量与数据分布之间的定量关系仍不清楚；μP 在 Adam、深度、长序列和 MoE 下的完整缩放规则尚未统一；fp8 与更低位宽训练的溢出、缩放和回滚策略仍依赖工程经验；如何自动区分“可自愈的短暂 spike”和“必须回滚的永久损伤”、以及如何让 spike 报告可复现，仍是预训练基础设施的重要课题。

## 自测与面试追问

以下为自测题，不是企业真题；建议先独立作答再看要点。

1. **概念题**：全局范数梯度裁剪限制了哪个量？它对 SGD 和 Adam 分别意味着什么？  
   要点：令 $\|\tilde g\|\le c$，保持方向；SGD 下直接限制参数位移范数至多 $\eta c$，Adam 下原始梯度长度被衰减但坐标级缩放使更新范数不由 $c$ 单独决定，必要时用更新裁剪。
2. **计算题**：$g=(3,4,0)$，$c=2$，$\eta=0.5$，求 SGD 裁剪前后的更新范数。  
   要点：$\|g\|=5$，因子 $0.4$，$\tilde g=(1.2,1.6,0)$，$\|\tilde g\|=2$；未裁剪更新范数 $2.5$，裁剪后为 $1.0$。
3. **推导题**：为什么 Pre-LN 比 Post-LN 更利于深层梯度传播？在什么条件下该结论失效？  
   要点：Pre-LN 雅可比含 $I$ 项，展开乘积保留恒等路径；Post-LN 输出被归一化，恒等项被归一化雅可比缩放。条件是该直观忽略了分支雅可比乘积；若分支雅可比谱范数很大或残差流本身爆炸，仍会不稳定。
4. **设计题**：训练第 10000 步出现 loss 从 2.1 跳到 4.5，随后又回到 2.2。你会如何判断和处理？  
   要点：先确认是否 NaN/Inf、梯度范数与更新范数、裁剪比例、数据样本与路由统计；保存现场；若仅单批异常且指标恢复，可跳过该批并记录；若 loss 或梯度持续异常，回滚到 spike 前检查点，跳过该批、降低学习率或延长 warmup，并检查数据与精度缩放；不要只看 loss 一个指标。
5. **边界题**：小宽度模型上搜到最优学习率，能否用 μP 直接用于 10 倍宽度？  
   要点：μP 提供宽度相关的初始化、逐层学习率与输出缩放规则，在指定参数化和优化器假设下可显著提高迁移性；仍需验证深度、批大小、序列长度、数据和数值精度，不能把零样本迁移当作保证。

## 参考资料与覆盖检查

- [On the difficulty of training Recurrent Neural Networks](source:clip-2012)：Pascanu 等，同行评议（ICML 2013），梯度裁剪与循环网络梯度爆炸分析。
- [Spike No More: Stabilizing the Pre-training of Large Language Models](source:spike-2023)：Takase 等，预印本（2023），loss spike 成因与稳定性改进分析。
- [Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer](source:mup-2022)：Yang 等，同行评议（NeurIPS 2022），μP 与超参数迁移。
- [Scaling Laws for Precision](source:precision-scaling-2024)：Kumar 等，预印本（2024），低精度对缩放律的影响。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：DeepSeek-AI，技术报告预印本（2024），大规模 MoE、无辅助损失负载均衡与 FP8 训练实践。

覆盖检查：本单元覆盖了梯度范数裁剪防止异常 batch 放大梯度、Pre-LN/RMSNorm/QK-Norm 与 logit soft-capping 约束激活和注意力尺度、μP 宽度相关参数化与最优学习率迁移、以及 loss spike 的回滚、跳批、降学习率、数据与数值异常检查等要点。边界上，Adam、AdamW、Adafactor、LAMB 的公式与显存分析属于[优化器单元](unit:core.pretrain.optim.optimizers)；warmup、cosine 与 WSD 的调度细节属于[学习率调度单元](unit:core.pretrain.optim.schedules)；临界批大小与学习率耦合属于[批大小与学习率单元](unit:core.pretrain.optim.batch-lr)；bf16、fp16、fp8 的格式与显存细节属于[混合精度单元](unit:core.pretrain.optim.precision)。本单元只在这些机制与稳定性、异常处置之间建立连接，不重复相邻单元的完整推导。版本复核日期见 frontmatter 的 reviewed 字段。
