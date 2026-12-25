---
uid: core.pretrain.optim
kind: topic
title: 训练优化与稳定性
description: 从 Adam/AdamW/低显存优化器、学习率调度与批大小—学习率缩放，到梯度裁剪、归一化、loss spike 与混合精度数值格式，理解大模型预训练为何能稳定运行以及失败如何诊断。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

大模型预训练是数万亿 token 上的高维非凸优化。架构与数据决定“学什么”，优化器与数值格式决定“能不能稳定地学到”。同样一个 Transformer，换错学习率调度、batch size、权重衰减、精度格式或梯度裁剪阈值，就可能出现 loss spike、梯度范数爆炸、嵌入/输出 logit 饱和、fp16 溢出或训练后期发散；而 Adam/AdamW、Adafactor、LAMB、μP 参数化、WSD 调度、临界批大小与 FP8 缩放等选择，直接决定吞吐、显存、稳定性和性能上限。

本模块围绕“更新规则 → 步长时间轴 → 批大小与噪声尺度 → 稳定性与 spike → 数值格式与显存”组织五个单元。学完你应能：写出 Adam/AdamW 更新与偏差校正、解耦权重衰减和 Adafactor 因子化；比较 warmup/cosine/WSD 与退火/续训；推导线性学习率缩放、梯度噪声尺度与临界批大小；设计梯度裁剪、Pre-LN/RMSNorm/QK-Norm/μP/logit soft-capping 等稳定化组合；估算混合精度训练显存与 loss scaling/FP8 缩放需求，并诊断 loss spike。本模块只讲**优化与数值稳定性**；架构的归一化/残差/FFN 结构在 [Transformer 块与归一化](topic:core.arch.block)，缩放律在 [Scaling Laws](topic:core.pretrain.scaling)，批大小/打包/截断在 [训练样本组织](topic:core.pretrain.batch)，配比与退火数据在 [数据选择、配比与课程](topic:core.pretrain.mixture)。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [Adam、AdamW 与低显存优化器](unit:core.pretrain.optim.optimizers) | 自适应矩估计如何更新？如何省显存/适配大批量？ | Adam 偏差校正、AdamW 解耦衰减、Adafactor 因子化、LAMB trust ratio、显存与收敛取舍 |
| 2 | [学习率调度：warmup、cosine 与 WSD](unit:core.pretrain.optim.schedules) | 步长如何随时间变化？何时退火/续训？ | warmup 原因、cosine 衰减、WSD 稳定-衰减、固定预算与续训、与数据阶段配合 |
| 3 | [批大小、学习率与临界批大小](unit:core.pretrain.optim.batch-lr) | batch 变大时学习率如何缩放？何时收益饱和？ | 线性缩放、梯度噪声尺度、临界批大小、二次/扩散等价、大批量下自适应优化器与 warmup 边界 |
| 4 | [稳定性：梯度裁剪、归一化与 loss spike](unit:core.pretrain.optim.stability) | 训练为何突然发散？如何预防与恢复？ | 全局梯度裁剪、Pre-LN/RMSNorm/QK-Norm、logit soft-capping、router z-loss、μP、spike 监测/回滚/恢复 |
| 5 | [混合精度、显存与数值格式](unit:core.pretrain.optim.precision) | bf16/fp16/fp8 如何表示数？显存怎么算？ | 位分配、主权重/动量、loss scaling、动态缩放、FP8 块级缩放、显存账本与精度缩放律 |

五单元从单步更新规则（1）到步长/时间轴（2），再到批大小—学习率耦合（3），随后处理异常与稳定性（4）和数值表示/显存（5）。单元 1 的动量/二阶矩是单元 2–4 分析的对象；单元 2 的 warmup/调度与单元 3 的批大小共同决定有效噪声与收敛；单元 4 的归一化/logit 控制与单元 5 的精度格式互相影响（如 fp16 溢出会表现为 spike）。不要把问题归为单一旋钮：loss spike 往往由数据、学习率、精度、归一化与硬件数值共同触发。

## 在技术演进主线中的位置

2015 年 Adam 把动量与自适应二阶矩结合，成为深度网络默认优化器；AdamW（2017/2019）解耦权重衰减，修正 L2 与自适应步长耦合问题；Adafactor（2018）用因子化二阶矩减少显存，LAMB（2019）用逐层 trust ratio 支持超大 batch。2017 年前后，线性学习率缩放与 warmup 成为大批量训练配方；2018 年临界批大小工作解释 batch 增大到某点后梯度噪声不再改善；2021–2024 年，Chinchilla/小模型过训练与 WSD（warmup-stable-decay）调度成为大模型常用实践，支持在稳定阶段反复退火/续训。

稳定性方面，Pre-LN、RMSNorm、QK-Norm、GLU、μP 参数化与 logit soft-capping 逐步进入 Llama/Qwen/Gemma/DeepSeek 等配方；2023–2024 年 loss spike 诊断（梯度/激活范数、注意力 logits、数据异常、fp16 溢出）与回滚策略成为技术报告常规内容；混合精度从 fp16 + loss scaling 转向 bf16，并在 H100 等硬件上探索 FP8 训练（DeepSeek-V3 等使用细粒度块级缩放与高精度累积）。完整脉络见 [预训练演进主线](story:core.pretrain)。

## 先修、关联与岗位路线

先修是 [神经网络与反向传播](topic:fnd.dl.neural)、[优化基础](topic:fnd.ml.optimization) 或微积分/线性代数基础；需要理解梯度下降、动量、随机梯度噪声与浮点表示。若对 Transformer 结构或缩放律不熟，可并行阅读 [Transformer 块](topic:core.arch.block) 与 [Scaling Laws](topic:core.pretrain.scaling)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 块与归一化](topic:core.arch.block) | 结构基础 | Pre-LN/RMSNorm/QK-Norm 的位置与公式；本模块讲优化/稳定性效果与组合 |
| [Scaling Laws](topic:core.pretrain.scaling) | 定量基础 | 计算最优、过训练与数据重复；优化器/精度影响常数与可训练性 |
| [训练样本组织](topic:core.pretrain.batch) | 耦合 | batch/microbatch/梯度累积、打包、截断与顺序影响有效 batch 与噪声 |
| [数据配比与课程](topic:core.pretrain.mixture) | 耦合 | 退火数据与 WSD/学习率调度共同作用，归因需消融 |
| [推理与 KV 系统](topic:sys.inf.kv) | 数值/部署关联 | 训练/推理精度与量化、显存与数值范围 |
| [预训练评估](topic:core.pretrain.eval) | 诊断 | loss spike、梯度范数、吞吐与损失曲线判读 |

岗位路径上，本主题是大模型预训练工程师（数据、混合与训练稳定性）的核心，也是 AI Infra 训练工程师、算法研究员与推理优化工程师的必备基础；具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5 阅读。手算一个 Adam 步、AdamW 衰减与 Adafactor 因子化误差；画 warmup/cosine/WSD 曲线并计算积分步数；用一维二次目标推导线性缩放与临界 batch；为一个 loss spike 案例列出梯度/激活/logit/数据/精度排查树；估算 7B 模型 bf16 训练显存（参数、梯度、Adam 状态、激活）与 FP8 缩放。

**路线 B（已有训练经验）。** 从一次不稳定或吞吐瓶颈切入：核对优化器状态、学习率/调度、batch/累积、裁剪阈值、归一化/logit 控制、精度与 loss scaling、数据顺序，再回到对应单元做定量检查；涉及架构机制转 [Transformer 块](topic:core.arch.block)，涉及数据转 [训练样本组织](topic:core.pretrain.batch) 与 [配比](topic:core.pretrain.mixture)。

**路线 C（研究/Infra 入门）。** 精读 Adam/AdamW/Adafactor/LAMB、临界批大小、μP、loss spike 与 FP8 训练报告，比较目标、假设、模型规模、硬件与实现细节；设计控制变量的稳定性/精度消融，并报告随机种子、吞吐、数值异常与复现配置。

可观察学习成果：① 写出 Adam 偏差校正、AdamW 更新与 Adafactor 因子化，比较显存/收敛；② 解释 warmup、cosine、WSD 与退火/续训的动机与成本；③ 推导线性缩放/临界批大小/梯度噪声尺度，并说明大批量失效条件；④ 能诊断 loss spike（数据、lr、梯度、logit、归一化、精度、硬件）并设计裁剪/回滚/稳定化组合；⑤ 能计算混合精度显存/带宽与 loss scaling/FP8 缩放，指出“bf16 无需 scaling 所以没有数值问题”“大 batch 总更快”“WSD 总能复现退火收益”等说法的反例。

## 研究前沿与开放问题

- **优化器与参数化缩放。** AdamW 仍是主流，但 Adafactor、Lion、Sophia、Muon 等低显存/二阶/矩阵优化器与 μP 宽度缩放、学习率/初始化转移规则仍在探索；跨模型规模、架构（MoE/SSM）与硬件的可迁移性缺统一证据。2024+ 研究尝试把谱条件/矩阵正交化用于大模型，但成本与稳定性需独立复现。
- **调度与续训/退火。** WSD/稳定-衰减调度支持在多阶段续训与退火，但最优稳定段长度、衰减形状、与数据退火/上下文扩展的交互仍多靠经验；固定训练预算 vs 可中断训练的目标差异需要更清晰分析。
- **批大小、噪声与临界尺度。** 线性缩放/临界批大小的理论多基于简化模型与 SGD/二次近似；Adam 类自适应优化器、梯度裁剪、数据重复与长上下文会改变有效噪声，如何预测大规模最优 batch/学习率仍是开放问题。
- **loss spike 与数值稳定性。** 2023–2024 年工作把 spike 与注意力 logits、outlier、fp16 溢出、数据/学习率联系起来，但跨模型/硬件的预测与自动恢复仍不成熟；QK-Norm、soft-capping、router z-loss、embedding norm 等组合缺少统一消融，回滚/跳过数据的策略可能改变数据分布。
- **低精度训练与缩放律。** bf16 已成为默认，FP8 训练在 H100/新硬件上用块级/张量级缩放与高精度累积落地；低精度对损失、稳定性、缩放律常数的影响需要跨模型复现，且与推理量化不是同一问题。

开放问题：① 是否存在跨架构/规模/精度可迁移的最优优化器与参数化？② 如何根据损失/梯度在线预测并预防 loss spike，而不是事后回滚？③ WSD/退火与数据课程如何联合优化并公平归因？④ 低精度（FP8/FP4）训练的数值边界与自动缩放规范是什么？⑤ 大规模训练的随机性/硬件/编译器差异如何纳入可复现报告？这些问题与 [Scaling Laws](topic:core.pretrain.scaling)、[训练样本组织](topic:core.pretrain.batch)、[配比与课程](topic:core.pretrain.mixture) 和 [预训练评估](topic:core.pretrain.eval) 直接相连。

## 单元阅读顺序与检查方式

1. [Adam、AdamW 与低显存优化器](unit:core.pretrain.optim.optimizers)（order 1）——手算 Adam 一步与 AdamW 衰减，解释 Adafactor/LAMB 的显存/批量取舍。
2. [学习率调度：warmup、cosine 与 WSD](unit:core.pretrain.optim.schedules)（order 2）——画出三种调度并推导 warmup/退火的作用与续训问题。
3. [批大小、学习率与临界批大小](unit:core.pretrain.optim.batch-lr)（order 3）——推导线性缩放、噪声尺度与临界 batch，指出大批量失效条件。
4. [稳定性：梯度裁剪、归一化与 loss spike](unit:core.pretrain.optim.stability)（order 4）——建立 spike 排查树与裁剪/归一化/回滚方案。
5. [混合精度、显存与数值格式](unit:core.pretrain.optim.precision)（order 5）——估算显存账本，解释 loss scaling、bf16/fp16/fp8 与溢出。

完成标准：独立完成自测与手算；为给定模型规模/硬件写一份优化与精度配置（优化器、lr/调度、batch/累积、裁剪、稳定化、精度与监测），并列出可复现与回退方案；若不能解释“为什么 AdamW 解耦衰减”“为什么 fp16 需要 loss scaling 而 bf16 通常不需要”，回到单元 1 或 5 重学，而不是盲目照搬超参。
