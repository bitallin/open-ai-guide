---
uid: core.arch.families
kind: topic
title: 模型家族与结构设计
description: 梳理三类主干、Llama 配方、稠密与 MoE 分化及设计消融，建立模型谱系与受控比较的认知。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

模型家族页回答：当 Transformer 成为共同骨架后，为什么会出现 encoder-only、encoder-decoder 与 decoder-only 三条主干？为什么 Llama 式配方会成为开源稠密基线的默认选项？稠密与 MoE 又如何在部署成本上分化？本模块不把“某个模型更强”当作结论，而是追踪架构选择如何被数据、算力与工程约束筛选为可复用的设计配方。

学完应能：
- 说明三类主干的注意力掩码、训练目标与适配任务；
- 解释 Llama 配方各组件的作用，包括 RMSNorm、SwiGLU、RoPE、无偏置与 GQA；
- 对比稠密与 MoE 家族在激活计算、显存与服务拓扑上的差异；
- 识别深度宽度、词表、FFN 倍率、位置编码等设计维度及其实验证据；
- 判断一篇模型报告的比较是否控制了参数、数据与算力。

## 知识树：单元分工

[三类主干](unit:core.arch.families.taxonomy) 提供谱系起点：它比较 encoder-only、encoder-decoder 与 decoder-only 的掩码、目标与零样本行为，解释为何 decoder-only 在大规模下成为通用基座，回答“骨架为什么收敛”。

[Llama 式解码器配方](unit:core.arch.families.llama-recipe) 把视角落到一个具体 block：Pre-RMSNorm、SwiGLU、RoPE、无偏置线性层与 GQA 如何组合为稳定、易复现的配方，并说明 Llama 2、Llama 3 的词表与长上下文调整，回答“标准配方由什么构成”。

[稠密与 MoE 家族的分化](unit:core.arch.families.dense-vs-moe) 展示配方沿容量路线分叉：Qwen、Gemma、Phi、OLMo 等稠密家族通过词表、混合注意力、蒸馏与数据质量形成差异；Mixtral、DeepSeek、Qwen3 MoE 则以稀疏激活扩大总容量。该单元比较的是家族取舍，而非单个榜单分数，回答“同一配方为何走向稠密或稀疏”。

[设计维度与消融证据](unit:core.arch.families.design) 把上述观察还原为可检验的维度：深度宽度比、头数与头维度、词表大小、FFN 倍率、位置方案与上下文长度。它强调这些维度彼此耦合，并借助 Pythia、OLMo 等开放训练记录理解归因方法，回答“如何知道某个设计真的有效”。

| 单元 | 关注层级 | 核心对照 | 容易混淆之处 |
| --- | --- | --- | --- |
| 三类主干 | 预训练目标与掩码 | 双向、因果与交叉注意力 | 把架构差异归因于单一目标 |
| Llama 配方 | 单个解码器块 | 归一化、激活、位置编码 | 把配方当作性能保证 |
| 稠密与 MoE | 家族与容量路线 | 总参、激活参数、显存 | 只看激活计算忽略显存 |
| 设计维度 | 超参消融与证据 | 深度宽度、词表、FFN 倍率 | 把相关性当因果 |

## 在技术演进中的位置

在 [Transformer 架构演进](story:core.arch) 中，模型家族经历了从“结构探索”到“配方收敛”的过程。早期 BERT 以双向编码器加掩码语言建模证明预训练表示的价值 [BERT](source:bert-2018)，T5 统一为编码器—解码器，GPT 系走因果解码器。2022 年的系统比较在受控设置下考察架构与目标对零样本泛化的影响，为 decoder-only 的规模化选择提供证据 [Architecture and Objective Comparison](source:arch-objective-2022)。

此后 Llama 将 RMSNorm、SwiGLU、RoPE 与无偏置设计固化为开源基线 [LLaMA](source:llama-2023)；Llama 3 进一步以 128K 词表、约 15T token 与多阶段训练扩展规模 [Llama 3](source:llama3-2024)。与之并行，Qwen2 使用 151K 词表与 GQA 形成多尺寸稠密系列 [Qwen2](source:qwen2-2024)，Mixtral 以 8x7B top-2 专家展示稀疏路线 [Mixtral](source:mixtral-2024)，Qwen3 则同时提供稠密与 MoE 版本 [Qwen3](source:qwen3-2025)。因此“模型家族”不是静态分类，而是架构、数据与工程约束共同筛选出的谱系；设计维度单元正是理解这些分化为何发生的入口。

## 先修、关联与岗位路线

先修包括 [Transformer 基础模块](topic:core.arch.block)（注意力、前馈、归一化与残差）以及 [高效注意力与部署](topic:core.arch.efficient) 的基本概念；不熟悉 KV 缓存与注意力变体，就难以判断 GQA、滑动窗口与混合注意力的取舍。词表与分词问题与 [分词与词表](topic:core.token.vocab) 相连；模型比较的证据阅读与 [预训练报告](topic:core.pretrain.reports) 相连；稀疏路线则延伸到 [混合专家模型](topic:core.arch.moe)。

岗位方面，[预训练工程师](path:pretraining) 需要根据算力选择深度宽度比、词表与注意力方案；[AI Infra 工程师](path:ai-infra) 关注 GQA、滑动窗口与 MoE 对缓存、并行和吞吐的影响；[推理优化工程师](path:inference) 直接面对 KV 缓存、上下文长度与稀疏激活显存。阅读时要把“模型报告中的选择”还原为“在何种约束下的选择”。

## 学习路线与学习成果

路线建议：先读 taxonomy 建立三类主干的坐标，再读 llama-recipe 把注意力之外的组件吃透，随后读 dense-vs-moe 理解家族分化，最后读 design 学习方法论。也可以反向从中游开始：若只关心部署，可先读 llama-recipe 与 dense-vs-moe，再回到 taxonomy 补齐目标与掩码差异；若关心预训练，则应把 design 与 taxonomy 对照阅读。

可观察成果：能画出三类主干的注意力掩码与信息流；能逐项说明 Llama 配方组件替代了什么、代价是什么；能在给定显存与吞吐预算下比较一个稠密模型与一个 MoE 模型的推理成本；能读懂论文中的消融表，指出其是否共享数据、算力与评估协议；能对“某模型因某设计而更强”的说法给出至少两条替代解释。

## 研究前沿与开放问题

前沿围绕三条线展开。第一条是配方收敛后的差异化：Llama 3 的大词表、长上下文多阶段训练与数据治理显示，相同骨架下数据与训练流程仍是主要变量 [Llama 3](source:llama3-2024)；Qwen3 在稠密与 MoE 并行、思考模式与多语言上的报告也说明家族策略仍在快速移动 [Qwen3](source:qwen3-2025)。第二条是受控科学化：Pythia 提供多规模、多检查点以研究训练动态 [Pythia](source:pythia-2023)，OLMo 开放数据、代码、日志与检查点 [OLMo](source:olmo-2024)，使消融与归因更可复现。第三条是架构分化：混合 SSM 与注意力、线性注意力、MLA 与稀疏 MoE 都在挑战“标准 decoder block”，但其在长上下文检索、推理与硬件效率上的边界仍在争论；DeepSeek-V3 的工程报告体现了系统与架构协同优化的方向 [DeepSeek-V3](source:deepseek-v3-2024)。

开放问题包括：在固定训练与推理算力下，稠密、MoE 与混合架构的最优边界在哪里；词表、位置编码与上下文长度应如何联合设计；如何在数据不可复现的现实中做可信的架构比较；以及缩放律能否预测家族层面的能力而不只是损失。多数公开证据来自特定规模与硬件，结论应标注适用条件。

## 单元阅读顺序与检查方式

顺序上，taxonomy → llama-recipe → dense-vs-moe → design 构成从骨架到配方、从家族到方法论的递进。如果时间有限，至少完成 taxonomy 与 design：前者防止把任务差异误读为架构优劣，后者防止把单次消融当成规律。

检查分三层。概念层：能否解释三类主干的训练目标与注意力掩码如何决定适用任务；计算层：给定层数、宽度、头数、词表与 FFN 倍率，能否估算参数分布与 KV 缓存规模；证据层：面对两个模型家族的对比，能否列出参数、数据、算力、训练步数与评估协议五项口径，并指出缺失项。每层不通过就回读对应单元。完成本模块后，应能独立阅读一份模型技术报告，区分其“设计选择”“工程约束”与“未被控制的比较”，并据此形成自己的选型判断。
