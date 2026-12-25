---
uid: core.pretrain.objective
kind: topic
title: 预训练理论基础与目标
description: 从自回归链式分解、掩码/去噪/替换检测目标，到架构—目标比较、decoder-only 收敛以及 FIM 与多 token 预测，理解“模型究竟被要求预测什么”如何决定能力与接口。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

预训练目标回答一个看似朴素却决定一切的问题：**模型从无标注文本中到底被要求学习什么？** 自回归语言模型按链式法则把序列概率写成条件概率连乘，用交叉熵训练并在推理时逐 token 生成；BERT 的掩码语言模型随机遮挡部分 token，让模型用左右双向上下文还原；T5 用 span corruption 重建被替换的连续片段；ELECTRA 用替换 token 检测把生成式任务转成判别任务；XLNet 尝试置换分解；FIM 把填中间变造成自回归；多 token 预测（MTP）要求同时预测未来多个位置。目标的选择影响上下文利用、训练并行性、生成接口、缩放行为与下游迁移，也是从 BERT/T5 到 decoder-only 收敛的核心线索。

学完本模块，你应能：推导 AR、MLM、span corruption、ELECTRA 与 FIM 的损失；解释因果/双向掩码、教师强制与暴露偏差；比较各目标在理解、生成、零样本/少样本、训练效率上的取舍；说明为什么工业基座趋同于 decoder-only 自回归却没有让其他目标消失；并分析 MTP 的收益、成本与证据边界。本模块只讲**预训练目标与序列分解**；架构组件在 [Transformer 与模型架构](topic:core.arch.attention)，分词在 [分词算法](topic:core.token.algorithms)，缩放律在 [Scaling Laws](topic:core.pretrain.scaling)，评测在 [预训练评估](topic:core.pretrain.eval)，SFT/偏好/RL 目标在 [后训练与对齐](topic:core.posttrain.sft)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [自回归语言建模](unit:core.pretrain.objective.ar) | 链式分解、因果掩码与教师强制如何工作？ | 条件 NLL、并行训练、逐 token 推理与 KV、暴露偏差、perplexity 与跨词表比较限制 |
| 2 | [掩码语言模型与去噪目标](unit:core.pretrain.objective.masked) | 双向/去噪目标各在预测什么？ | MLM 80/10/10、span corruption、ELECTRA RTD、XLNet 置换、生成一致性限制 |
| 3 | [目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison) | 控制变量下目标与架构如何比较？ | encoder-only/decoder-only/encoder-decoder、零样本与少样本、UL2 混合、接口统一与工程原因 |
| 4 | [填充中间（FIM）与多 token 预测](unit:core.pretrain.objective.fim) | 如何在 AR 框架内增强补全与监督密度？ | FIM 切分/哨兵与混合比例、MTP 多步预测头/序列、损失权重、投机推理与 DeepSeek-V3 证据 |

四单元按“最主流目标 → 替代目标 → 比较与收敛 → AR 目标的内生扩展”组织。单元 1 建立概率分解与训练/推理契约，单元 2 改变可见上下文与损失位置，单元 3 把这些目标放回架构和规模比较，单元 4 讨论在不改变 AR 主干的前提下如何增加补全能力与监督密度。读每一单元都要问：可见上下文是什么？损失在哪些位置？训练与生成是否一致？成本落在训练还是推理？

## 在技术演进主线中的位置

2018–2019 年出现三条路线：GPT 用 decoder-only 因果自回归，BERT 用双向 encoder + MLM，T5 统一 encoder-decoder + span corruption；随后 ELECTRA 的替换检测、XLNet 的置换分解、UL2 的混合去噪器（因果/非因果/前缀-语言模型混合）探索不同折中。2020 年 GPT-3 175B 展示自回归模型的少样本上下文学习与缩放行为，引发“规模 + 自回归”路线的扩张；2022 年的控制比较（What Language Model Architecture and Pretraining Objective Work Best for Zero-Shot Generalization）系统比较架构×目标，发现大型 decoder-only 因果 LM 在零样本泛化上更具扩展性，而 encoder-decoder/MLM 在翻译、抽取等任务上仍有优势。此后 Chat/Instruct 模型几乎都选择 decoder-only 预训练再接 SFT/偏好/RL，部分原因是统一生成接口、KV 缓存复用、提示/少样本兼容和工程生态。

同时，AR 目标内部继续演化：FIM（2022 预印本）通过随机切分文档并重排前缀/中间/后缀，让自回归模型学会代码补全与编辑；多 token 预测（MTP）在 DeepSeek-V3（2024 技术报告）等中被用于增加训练信号并支持推测式解码，但损失权重、推理接口与是否稳定提升仍依模型而变。扩散语言模型（离散掩码扩散）则从根本上改变分解，见 [扩散语言模型与并行解码](topic:core.arch.diffusion)。完整脉络见 [预训练演进主线](story:core.pretrain)。

## 先修、关联与岗位路线

先修是 [语言模型基础](topic:fnd.nlp.lm)、[信息论与熵](topic:fnd.math.information)、[神经网络与反向传播](topic:fnd.dl.neural)：需要理解条件概率、交叉熵、softmax 与梯度。若对注意力掩码不熟，可先读 [注意力机制](topic:core.arch.attention) 中自注意力/交叉注意力/因果掩码单元。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 与模型架构](topic:core.arch.attention) | 先修/架构 | 掩码、块、MoE；目标与架构共同决定训练/推理 |
| [分词算法](topic:core.token.algorithms) | 关联 | 目标定义在 token 上；词表/分词改变序列长度与 perplexity 可比性 |
| [Scaling Laws](topic:core.pretrain.scaling) | 定量下游 | 目标/架构/数据如何影响缩放指数、配比与过训练 |
| [预训练评估与科学方法](topic:core.pretrain.eval) | 评测 | 困惑度、bpb、基准/污染与受控比较 |
| [后训练与对齐](topic:core.posttrain.sft) | 接口下游 | SFT 条件损失、DPO/RLHF 策略目标；共享格式与 EOS/模板 |
| [扩散语言模型](topic:core.arch.diffusion) | 替代范式 | 非自回归离散分解、并行解码与训练/推理权衡 |

岗位路径上，本主题是预训练工程师、算法研究员、后训练工程师与评估岗位的必备基础，也是推理优化工程师理解 KV 缓存/投机解码/MTP 与多模态工程师理解生成目标差异的先修；具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。对同一 4-token 序列手算 AR 链式分解、MLM 单点损失、span corruption 的哨兵重建与 FIM 的重排损失；再画训练/推理的可见上下文与损失位置；最后比较各目标的并行性、生成支持、每 token 有效监督与工程接口。

**路线 B（已有预训练/微调经验）。** 从 SFT/RL 的实际接口切入：模板、EOS、因果掩码、packing、FIM 哨兵与 MTP 头如何影响后续训练；回到单元 1 检查 AR 与教师强制的假设，回到单元 3 检查“decoder-only 更强”的比较条件与证据。

**路线 C（研究入门）。** 精读 GPT-3、BERT、T5、ELECTRA、UL2、FIM、架构—目标比较与 DeepSeek-V3 报告，记录模型规模、数据、目标混合、训练/推理成本与评测；区分“目标/架构因果效应”与“规模/数据/工程生态差异”。

可观察学习成果：① 写出 AR、MLM、span corruption、ELECTRA、FIM 的损失与掩码，并指出训练/推理不一致处；② 能解释教师强制、暴露偏差、perplexity 与 bpb 的关系与跨词表陷阱；③ 能比较架构×目标在零样本、生成、条件任务上的优劣与 UL2/混合方案代价；④ 能推导 FIM 混合比例与 MTP 损失/推理接口，并说明收益证据边界；⑤ 能反驳“MLM 是自回归的特例所以等价”“decoder-only 所有任务都更好”“MTP 没有任何代价”“perplexity 可直接跨词表比较”等绝对化说法。

## 研究前沿与开放问题

- **目标与能力的因果归因。** 不同目标常伴随不同模型规模、数据、训练日程与后训练配方；decoder-only 的流行既有扩展性因素，也有接口/KV/生态/硬件等工程因素。需要在固定算力、数据与参数量下继续比较 AR、MLM、encoder-decoder、混合去噪与扩散目标，避免把相关当因果。
- **FIM、编辑与真实代码/Agent 任务。** FIM 能提升补全，但真实 IDE/Agent 涉及多文件编辑、工具调用与长上下文；FIM 的切分分布、哨兵设计、混合比例与后续 SFT/RL 的对齐需要更系统研究。
- **多 token 预测与推理加速。** MTP 增加每位置监督，可用于草稿生成/投机解码，但不同论文的损失权重、预测长度、架构与推理集成差异大；其质量、推理吞吐与训练稳定性收益仍需统一基准和消融。
- **扩散/非自回归目标。** 离散掩码扩散与块扩散改变概率分解与并行解码方式；其训练目标、likelihood 评估（NELBO 与 AR NLL 不可直接比较）、长上下文与可控性仍在快速发展，详见 [扩散语言模型](topic:core.arch.diffusion)。
- **目标与安全/对齐接口。** AR 逐 token 生成、注意力掩码与 EOS/特殊 token 是后训练和工具调用协议的基础；目标选择会影响拒绝、重复、暴露偏差与长度控制，进而影响 SFT/DPO/RL 的稳定性。

开放问题：① 固定总算力下，目标、架构与后训练应如何联合选择？② 能否在 AR 框架内设计出同时改善补全、推理与表示、且推理接口代价可控的辅助目标？③ 不同目标如何影响上下文学习、长程依赖与安全行为？④ 扩散/混合目标能否在大规模质量、效率与可复现评测上竞争？⑤ 如何比较不同目标模型的 likelihood（perplexity、bpb、NELBO）才公平？这些问题与 [Scaling Laws](topic:core.pretrain.scaling)、[预训练评估](topic:core.pretrain.eval)、[后训练](topic:core.posttrain.sft) 和 [扩散架构](topic:core.arch.diffusion) 直接相连。

## 单元阅读顺序与检查方式

1. [自回归语言建模](unit:core.pretrain.objective.ar)（order 1）——推导链式分解与交叉熵，说明因果掩码、教师强制、逐 token 推理与 KV。
2. [掩码语言模型与去噪目标](unit:core.pretrain.objective.masked)（order 2）——写出 MLM/span corruption/ELECTRA 损失，说明双向上下文与生成不一致。
3. [目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison)（order 3）——按控制变量总结架构×目标结果、UL2 与工程原因。
4. [填充中间（FIM）与多 token 预测](unit:core.pretrain.objective.fim)（order 4）——构造 FIM 切分/哨兵与 MTP 损失，分析训练/推理接口和消融证据。

完成标准：独立完成自测与手算；为给定数据与算力设计目标/混合方案，写出损失、掩码、训练/推理成本、评测与消融；若不能解释“为什么 BERT 不适合自由生成”或“为什么 perplexity 不能直接跨词表比较”，回到单元 1 或 2 重学，而不是跳过目标直接进入后训练。
