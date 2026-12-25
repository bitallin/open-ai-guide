---
uid: core.pretrain.scaling
kind: topic
title: Scaling Laws
description: 从 Kaplan 幂律、Chinchilla 计算最优配比，到固定预算日程、过训练与推理成本最优，再到数据受限重复训练、MoE/词表/精度修正与突现能力争议，理解缩放律能预测什么、何时失效。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

Scaling Laws 研究损失如何随参数量 $N$、数据量 $D$ 与训练算力 $C$ 变化。2020 年 Kaplan 等发现不同规模的 Transformer 损失在双对数坐标下近似幂律下降，并提出新增算力主要投给模型参数；2022 年 Chinchilla 用更系统的模型—数据网格与三种拟合方法修正为约每参数 20 token 的计算最优配比，70B Chinchilla 在相近算力下超越 280B Gopher。此后，固定训练预算下的日程与过训练、推理成本感知的最优配比、数据墙与重复训练、MoE/词表/精度等新维度，以及“突现能力”是否只是指标选择问题，持续扩展和挑战缩放律。

本模块要建立“公式—假设—适用边界—外推风险”的定量判断力：能写出 $L(N,D)=E+A/N^\alpha+B/D^\beta$ 并推导固定算力下的最优配比；解释 Kaplan/Chinchilla 的拟合差异、计数口径与日程影响；分析过训练与推理最优如何把部署成本纳入目标；说明数据受限时重复 epoch 的价值与衰减；识别 MoE 总参数/激活参数、词表、精度与非平稳数据如何改变缩放律。学完后你应能估算给定算力下的模型/数据分配、解读拟合图表、并指出“用少量模型预测未来能力/能力突现”的证据边界。

本模块只讲**缩放规律与资源分配**。预训练目标在 [预训练理论基础与目标](topic:core.pretrain.objective)，优化器/调度/精度在 [训练优化与稳定性](topic:core.pretrain.optim)，数据配比/重复在 [数据选择、配比与课程](topic:core.pretrain.mixture)，评估/突现指标在 [预训练评估与科学方法](topic:core.pretrain.eval)，MoE 结构在 [混合专家模型](topic:core.arch.moe)，词表缩放细节在 [词表、压缩率与多语言](topic:core.token.vocab)。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [Kaplan 幂律与早期缩放规范](unit:core.pretrain.scaling.kaplan) | 损失如何随 N/D/C 变化？早期分配建议是什么？ | 双对数幂律、N/D/C 拟合、早期偏向扩参、日程与计数假设、外推争议 |
| 2 | [Chinchilla 与计算最优配比](unit:core.pretrain.scaling.chinchilla) | 固定算力下模型与数据如何分配？ | 三种交叉验证方法、$L(N,D)$ 参数化、$D\approx20N$、70B vs 280B、训练最优与部署最优 |
| 3 | [超越固定预算：训练日程、过训练与推理最优](unit:core.pretrain.scaling.horizon) | 多训练/小模型为何划算？推理量如何改变目标？ | 固定 token 预算日程、常学习率+冷却、过训练、推理请求/延迟/成本目标、工作点选择 |
| 4 | [数据受限缩放与重复训练](unit:core.pretrain.scaling.data-constrained) | 数据不够时重复训练价值如何？ | 唯一 token 约束、epoch 与重复衰减、约 4 epoch 经验、记忆风险、算力在模型/新数据/重复间的分配 |
| 5 | [MoE 缩放、其他维度与后续修正争议](unit:core.pretrain.scaling.corrections) | 新架构/维度如何改变规律？突现可信吗？ | 总参数/激活参数/专家数、细粒度 MoE、词表/精度缩放、指标选择与突现争议、观测缩放律 |

五单元按“早期幂律 → Chinchilla 修正 → 日程/推理最优 → 数据受限 → 新维度与争议”展开。单元 1–2 建立核心损失模型和固定算力分配；单元 3–4 放松“固定训练算力/无限新数据”的假设，把部署成本与数据墙纳入；单元 5 处理密度/稀疏/词表/精度等新维度及方法论争议。所有公式都依赖数据分布、训练日程、模型形状与优化稳定性；离开这些假设，曲线系数不能直接跨设置搬用。

## 在技术演进主线中的位置

2020 年 Kaplan 等与 Henighan 等把缩放律从自回归语言模型扩展到多模态，确立“幂律可预测性能、算力主要用于扩大参数”的范式；2021 年 Gopher 280B 和 2022 年 Chinchilla 的对比显示，在固定算力下过度扩大模型而数据不足是次优，Chinchilla 通过 70B 模型与约 1.4T token 超过 280B Gopher，推动“数据量/参数量约 20”的实践。2023 年 LLaMA 系列、2024 年 Llama 3 等则主动过训练小模型（如 8B 用 15T token）以降低推理成本；Beyond Chinchilla-Optimal（2024 预印本）与 Beyond Fixed Training Durations（2024 预印本）把推理请求、延迟、硬件和训练日程纳入缩放决策。数据受限缩放（NeurIPS 2023）研究唯一数据耗尽后的重复训练，发现约 4 个 epoch 内重复数据仍有价值但边际递减、记忆风险上升。

随后修正集中在“组成与维度”：Qwen2/Llama 3 等扩大词表，2024 年 Scaling Laws with Vocabulary 指出最优词表应随模型与数据规模增长；细粒度 MoE 缩放律区分总参数、激活参数、专家数与激活比；精度缩放研究 FP8/低精度对损失与常数的影响；观测缩放律主张用低成本观测预测能力但面临外推与选择偏差质疑；Mirage（2024 预印本）等指出“突现能力”可能由不连续/阈值指标造成，用连续指标则更平滑。完整脉络见 [预训练演进主线](story:core.pretrain)。

## 先修、关联与岗位路线

先修是 [预训练理论基础与目标](topic:core.pretrain.objective) 与 [概率论](topic:fnd.math.probability)（或微积分/回归基础）；需要理解条件损失、对数、最小二乘/拟合与约束优化。若对模型规模/数据配比/优化器不熟，可并行阅读 [Transformer 块](topic:core.arch.block)、[训练优化](topic:core.pretrain.optim) 与 [数据配比](topic:core.pretrain.mixture)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [预训练理论基础与目标](topic:core.pretrain.objective) | 先修 | 损失定义、perplexity 与跨词表可比性；缩放律拟合的是何种损失 |
| [训练优化与稳定性](topic:core.pretrain.optim) | 耦合 | 学习率日程、batch、精度影响系数与可训练性；日程是缩放外推的隐藏变量 |
| [数据选择、配比与课程](topic:core.pretrain.mixture) | 耦合 | 数据质量/配比/退火改变有效数据与曲线；数据受限与重复训练对应 |
| [模型架构](topic:core.arch.attention) / [MoE](topic:core.arch.moe) | 架构 | 稠密/MoE/线性层的参数/算力计数与缩放差异 |
| [词表设计](topic:core.token.vocab) | 维度 | 词表大小改变序列长度、嵌入参数与有效数据量 |
| [预训练评估与科学方法](topic:core.pretrain.eval) | 评估 | 突现指标、污染、基准选择与缩放预测的可信度 |

岗位路径上，本主题是大模型预训练工程师、算法研究员、AI Infra/容量规划与推理优化工程师的核心或先修知识，也是评估研究员理解“能力随规模变化”的方法基础；具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5 阅读。用 $L=E+A/N^\alpha+B/D^\beta$ 手算给定 $C=6ND$ 下的最优 $N,D$ 与 20 token/参数结论；拟合一组玩具损失点比较 Kaplan 与 Chinchilla 参数化；画固定 token 预算下过训练 vs 推理成本曲线；用重复衰减公式估算 4 epoch 后的有效数据；最后分析 MoE 总参数/激活参数与词表变化对最优配比的影响。

**路线 B（已有预训练/Infra 经验）。** 从模型报告中的缩放图切入：核对拟合数据范围、学习率/日程、参数/数据计数口径、是否含嵌入/词表、训练 token 与重复次数、评测指标；对照 [训练优化](topic:core.pretrain.optim) 与 [配比](topic:core.pretrain.mixture) 判断外推是否可靠。

**路线 C（研究入门）。** 精读 Kaplan、Chinchilla、Data-Constrained、Beyond Chinchilla-Optimal、Beyond Fixed Durations、MoE scaling、Vocabulary scaling、Mirage/Observational scaling，比较目标函数、拟合方法、数据来源、模型规模、假设与不确定性；设计可复现的缩放实验并报告置信区间/外推检验。

可观察学习成果：① 能写出幂律损失模型并推导固定算力最优配比、解释 Kaplan 与 Chinchilla 差异；② 能把训练日程、过训练与推理请求/延迟成本纳入工作点选择；③ 能解释数据受限时重复 epoch 的价值、衰减与记忆风险；④ 能说明 MoE/词表/精度等新维度如何改变缩放与计数，识别突现/外推的指标与选择偏差；⑤ 能反驳“缩放律是自然常数”“更多算力就该扩大模型”“突现能力一定真实且不可预测”“小模型结果可无条件外推到大模型”等绝对化说法。

## 研究前沿与开放问题

- **拟合、外推与不确定性。** 缩放律系数依赖模型族、数据分布、分词器、日程与计数口径；不同拟合方法（网格、IsoFLOP、参数化损失）给出的指数/比例有差异。如何报告置信区间、做分布外数据/架构外推、避免在测试集上选择拟合，仍是方法论核心。
- **日程与推理感知最优。** Beyond Fixed Training Durations/Beyond Chinchilla-Optimal 把训练日程与推理请求纳入目标，挑战“固定算力一次训练”的经典设定；但实际服务请求量、延迟 SLA、硬件折旧与多阶段后训练会改变最优工作点，需要端到端成本模型。
- **数据墙、重复与合成数据。** 唯一高质量数据有限，重复训练与合成数据成为必然；重复的边际价值、记忆/隐私风险、合成数据偏差与模型坍塌会改变缩放曲线。如何定义“有效新数据”并纳入缩放律仍开放。
- **MoE、词表、精度与架构维度。** 细粒度 MoE 的总参数/激活参数/专家数缩放、词表与数据/模型联合缩放、低精度/量化训练缩放、线性/SSM 架构的缩放指数都在 2024+ 被研究；这些维度交互强，不能把稠密公式简单平移。
- **突现能力与方法学争议。** Mirage 等工作指出突现可能由阈值/不连续指标造成；观测缩放律尝试用少量模型预测能力但受选择偏差与外推假设质疑。哪些能力可平滑预测、哪些评测/任务在规模变化下出现相变，需要预注册指标、连续度量和多模型复现。

开放问题：① 如何给出跨数据分布/架构/精度可迁移、带不确定性的缩放律？② 固定总算力下训练日程、模型规模、数据重复与后训练成本如何联合优化？③ 合成数据与重复数据的“有效 token”如何计入缩放？④ MoE/词表/精度/长上下文的新维度如何统一建模？⑤ 突现能力、观测缩放与少量模型预测的能力边界如何验证？这些问题与 [训练优化](topic:core.pretrain.optim)、[配比与课程](topic:core.pretrain.mixture)、[预训练评估](topic:core.pretrain.eval) 及 [MoE](topic:core.arch.moe) 直接相连。

## 单元阅读顺序与检查方式

1. [Kaplan 幂律与早期缩放规范](unit:core.pretrain.scaling.kaplan)（order 1）——写出 N/D/C 幂律与早期分配结论，指出拟合假设。
2. [Chinchilla 与计算最优配比](unit:core.pretrain.scaling.chinchilla)（order 2）——推导固定算力下的最优 N/D 与约 20 token/参数，比较 70B/280B 设置。
3. [超越固定预算：训练日程、过训练与推理最优](unit:core.pretrain.scaling.horizon)（order 3）——把日程/推理请求纳入目标，计算过训练工作点。
4. [数据受限缩放与重复训练](unit:core.pretrain.scaling.data-constrained)（order 4）——计算重复 epoch 的有效数据/衰减并讨论记忆风险。
5. [MoE 缩放、其他维度与后续修正争议](unit:core.pretrain.scaling.corrections)（order 5）——分析 MoE/词表/精度维度与突现/观测缩放争议。

完成标准：独立完成自测与手算；为一个给定算力/部署请求场景写缩放规划（模型尺寸、token、重复、词表/精度、日程、推理成本），并列出假设/外推风险/验证实验；若不能解释“为什么 Chinchilla 修正了 Kaplan”或“为什么训练最优不等于部署最优”，回到单元 1–3 重学，而不是直接拿“20 token/参数”套所有模型。
