---
uid: core.pretrain.batch
kind: topic
title: 训练样本组织
description: 从全局批大小与梯度累积、序列打包与文档掩码，到截断/长文本策略和数据顺序/采样复现，理解语料如何变成 GPU 批次以及这些选择如何改变有效上下文、吞吐与泛化。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

有了语料、目标与优化器后，训练系统仍要把变长文档变成 GPU 能消费的固定形状张量。这一步常被视为“工程细节”，却深刻影响模型学到的统计：把多个短文档直接拼成一条序列而不隔离注意力，模型会看到跨文档的虚假依赖；随机截断会丢掉文档结尾与答案；按样本计数与按 token 计数会导致不同有效 batch/学习率；shuffle buffer、采样温度和检查点数据位置决定可复现性。长上下文训练更把打包、文档掩码、位置编码与序列长度课程耦合在一起。

本模块要回答四个问题：全局批大小如何由 microbatch、数据并行与梯度累积组成，按样本/ token 计数有何差异？序列打包如何提高吞吐，又为什么必须做文档边界掩码？超长/短文档如何截断、切分与 padding，长上下文训练如何安排长度扩展？数据顺序、shuffle、温度采样与 epoch 边界如何影响分布、记忆与可复现？学完后你应能：计算给定显存/并行配置的全局 batch、tokens/step 与吞吐；设计 packing+块对角注意力掩码；制定截断/长上下文课程与评测；记录数据加载器状态以保证续训/消融可复现。

本模块只讲**样本如何组织成批次与序列**。优化器、学习率与批大小—学习率缩放理论在 [训练优化与稳定性](topic:core.pretrain.optim)，数据配比/退火在 [数据选择、配比与课程](topic:core.pretrain.mixture)，文档/ token 统计与审计在 [数据来源与分布](topic:core.pretrain.sources)，训练系统（并行/通信/存储）在 [训练系统](topic:sys.train.parallel)（若存在），注意力掩码机制在 [注意力机制](topic:core.arch.attention)。本模块侧重训练样本的组成、掩码与可复现契约。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [批大小、梯度累积与 microbatch](unit:core.pretrain.batch.composition) | 全局 batch 如何组成？按样本 vs token 有何差异？ | $B_{\text{global}}=B_{\text{micro}}\times D_{\text{DP}}\times A_{\text{accum}}$、tokens/step、显存/通信、噪声与报告口径 |
| 2 | [序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing) | 如何把短文档拼满序列又不泄漏？ | packing 效率、EOS/BOS/分隔符、块对角/文档掩码、位置分布、吞吐与实现代价 |
| 3 | [截断、切分与长文本策略](unit:core.pretrain.batch.truncation) | 超长/短文档如何处理？长上下文如何训练？ | 截断位置、段落/结构切分、padding mask、渐进长度/位置编码、长上下文评测 |
| 4 | [数据顺序、采样与可复现性](unit:core.pretrain.batch.ordering) | 数据以什么顺序进入训练？如何复现续训？ | shuffle buffer/种子、温度采样、epoch 边界与暴露次数、检查点数据状态、课程顺序 |

四单元按“批的组成 → 序列内部边界 → 文档长度处理 → 时间轴顺序与状态”展开。单元 1 定义 batch/token 口径，单元 2 处理序列内多文档隔离，单元 3 处理文档超出/短于窗口的情况，单元 4 把视角扩展到多步/epoch 和续训复现。任何吞吐优化（packing、累积、并行）都必须回到“模型实际看到哪些 token、是否能注意、是否重复”这三个问题。

## 在技术演进主线中的位置

早期小模型训练多以单文档定长截断、简单 padding 进行；随着 Transformer 预训练处理万亿 token 与变长网页，序列打包/样本拼接成为提升 GPU 利用率的标准实践。GPT-3 时代报告通常用“按 token 计”的全局 batch 与学习率；2021 年 packing 工作展示把多文档拼成固定长度并用块对角掩码可显著减少 padding 浪费；Llama 3、OLMo 等开放模型报告详细说明文档边界、EOS、packing、microbatch/累积与数据顺序。

长上下文训练推动样本组织进一步复杂化：从短上下文继续训练到 32K/128K/1M 需要渐进长度课程、位置编码缩放/RoPE 调整、长文档打包与掩码，以及区分真实长文档与拼接“针”测试；数据加载器还要记录 shuffle/温度/文件分片/检查点状态，才能支持中断恢复与可复现消融。2024+ 的 MoE/长上下文/多模态训练进一步把样本组织与并行切分、序列并行、变长 batch 耦合在一起。完整脉络见 [预训练演进主线](story:core.pretrain)。

## 先修、关联与岗位路线

先修是 [预训练理论基础与目标](topic:core.pretrain.objective) 与 [分词算法](topic:core.token.algorithms)：需要理解 token 序列、因果掩码与损失计算。若对优化器/学习率不熟，可并行阅读 [训练优化与稳定性](topic:core.pretrain.optim)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [训练优化与稳定性](topic:core.pretrain.optim) | 强耦合 | 批大小—学习率缩放/临界 batch/梯度噪声；本模块负责 batch/token 组成与显存 |
| [数据选择、配比与课程](topic:core.pretrain.mixture) | 上游 | 采样权重、域配比、课程/退火；本模块处理加载、顺序与 epoch 状态 |
| [注意力机制](topic:core.arch.attention) | 机制 | 因果/块对角/文档掩码与位置编码；本模块讲训练样本如何施加它们 |
| [缩放律](topic:core.pretrain.scaling) | 定量 | tokens/step、过训练与重复 epoch；口径不一致会误读缩放图 |
| [预训练评估](topic:core.pretrain.eval) | 评估 | 长上下文/打包/位置分布对评测的影响、可复现报告 |
| [训练系统](topic:sys.train.parallel) | 系统 | 并行切分、通信、显存与吞吐；本模块聚焦样本/序列语义 |

岗位路径上，本主题是预训练工程师、AI Infra 训练工程师、数据工程师与长上下文/多模态工程师的核心或先修知识；评估岗需能审计数据顺序与 packing 对评测的影响。具体阶段由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。从 8 卡、microbatch=2、累积 4 手算全局 batch 与 tokens/step；对 3 篇短文档画拼接与块对角掩码；设计超长文档截断/切分与长上下文长度课程；画出 shuffle buffer/检查点数据位置并解释中断恢复。每步记录 padding 率、有效 token 与重复暴露。

**路线 B（已有训练工程经验）。** 从吞吐/显存/长上下文问题切入：核对 batch 计数口径（样本 vs token）、packing 与掩码是否隔离、截断是否丢关键内容、位置分布/长度课程与评测是否一致、数据加载器能否恢复；遇到优化器/学习率问题转 [训练优化](topic:core.pretrain.optim)，遇到配比/课程转 [配比](topic:core.pretrain.mixture)，遇到并行/通信转训练系统主题。

**路线 C（研究入门）。** 对 packing、文档掩码、长上下文课程、数据顺序/温度/epoch 做控制实验：固定 token 预算与模型，比较 padding 率、跨文档泄漏、真实长文档 vs 拼接评测、重复次数与记忆；报告数据加载器/种子/检查点与所有计数口径。

可观察学习成果：① 能计算全局 batch、梯度累积、tokens/step、显存与 padding 浪费，区分按样本/ token 的报告口径；② 能设计优先填满的 packing 与块对角文档掩码，解释 EOS/分隔符和位置分布影响；③ 能比较截断/切分/padding 与长上下文渐进训练策略，设计真实长文档评测；④ 能解释 shuffle buffer、温度采样、epoch 边界、重复暴露与数据状态检查点；⑤ 能反驳“packing 只是拼接无需掩码”“batch size 只按样本算就行”“长上下文只改评估长度”“数据顺序不影响结果/续训”等绝对化说法。

## 研究前沿与开放问题

- **长上下文数据与训练课程。** 从短上下文继续训练到 32K/128K/1M 需要位置编码缩放、长度渐进、长文档配比与 packing/掩码协同；真实长文档稀缺、合成“针”任务可能高估/低估能力，评测需要区分检索/推理/跨文档整合与拼接噪声。
- **跨文档注意力与替代方案。** 块对角掩码是标准但实现/内核支持因框架而异；是否应允许受控跨文档注意力（如共享上下文/检索）或使用全局记忆，需与模型目标/任务匹配，不能把训练 packing 与推理拼接混为一谈。
- **序列打包与位置/长度分布。** 打包改变文档起始位置、长度与位置 id 分布，可能影响长度泛化与位置偏差；如何做位置重置、间隔 token、文档级位置编码或长度平衡采样仍是细节开放问题。
- **变长/多模态/Agent 样本。** 多模态 token、工具调用轨迹、多轮对话与 Agent 环境的序列长度/边界更加异构；如何打包、截断、掩码并在长程 rollout 中保持可复现，是 2024+ 扩展方向。
- **可复现与数据状态。** 大规模训练的数据加载器状态（分片、shuffle、温度、epoch、采样器位置）常未被完整记录，导致续训/消融不可复现；检查点应包含哪些状态、如何跨并行度恢复，仍需标准。

开放问题：① 长上下文训练的最优长度课程、数据配比与位置编码组合是什么？② packing 的位置/边界处理如何影响长度泛化与评测？③ 如何为变长/多模态/Agent 轨迹定义打包、掩码与截断？④ 数据顺序、温度采样与 epoch 边界如何影响记忆/遗忘/缩放结论？⑤ 如何标准化报告 batch/token 口径与数据加载器状态以支持复现？这些问题与 [训练优化](topic:core.pretrain.optim)、[配比与课程](topic:core.pretrain.mixture)、[长上下文模型架构](topic:core.arch.efficient) 及 [预训练评估](topic:core.pretrain.eval) 直接相关。

## 单元阅读顺序与检查方式

1. [批大小、梯度累积与 microbatch](unit:core.pretrain.batch.composition)（order 1）——手算全局 batch/tokens/step，解释按样本与按 token 计数差异。
2. [序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing)（order 2）——设计 packing 与块对角掩码，说明 EOS/分隔符与位置分布。
3. [截断、切分与长文本策略](unit:core.pretrain.batch.truncation)（order 3）——比较截断/切分/padding 与渐进长度课程，设计长上下文评测。
4. [数据顺序、采样与可复现性](unit:core.pretrain.batch.ordering)（order 4）——画出 shuffle/温度/epoch/检查点数据状态并说明续训恢复。

完成标准：独立完成自测与手算；为给定模型/显存/数据写一份样本组织方案（batch/累积、packing/掩码、截断/长度课程、shuffle/温度、检查点状态、评测口径），并列出吞吐/显存/可复现风险；若不能解释“为什么 packing 需要文档掩码”或“为什么按样本与按 token 的 batch 口径会改变学习率”，回到单元 1 或 2 重学，而不是只按默认配方照搬。
