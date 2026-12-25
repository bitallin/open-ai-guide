---
uid: core.pretrain
kind: branch
title: 预训练与数据
description: 从预训练目标、数据来源与清洗/去重/配比，到缩放律、优化稳定性、样本组织、合成与 Mid-training，理解基座模型如何在数据、算力与训练动力学约束下形成能力。
reviewed: "2026-12-24"
status: published
---

## 这个方向回答什么问题

预训练是大语言模型把海量无标注文本压缩为参数知识、表示与生成能力的过程。它不只是“堆数据和算力”：模型被要求预测什么（自回归、掩码、去噪、FIM、多 token 预测）、数据从哪里来（网页/书籍/代码/学术/合成）、如何清洗/去重/去污染/配比、损失如何随参数/数据/算力缩放、优化器与精度怎样保证稳定、样本如何打包/截断/排序、以及何时进入长上下文/退火/领域 mid-training，都会决定最终基座的能力边界、偏见、记忆与成本。很多后训练阶段无法弥补预训练的缺陷；反过来，预训练的数据/目标/缩放选择也限制或放大后续对齐的可行性。

本方向要求读者同时建立三条链路：**概率目标—数据分布—能力/失效**、**参数量—数据量—算力—成本**、**数据工程—训练动力学—可复现评估**。学完后，你应能解释一个技术报告中的预训练配方为什么这样设计；估算给定算力/数据/模型规模下的分配、显存、token 与成本；诊断 loss spike、重复/污染、长度外推失败、能力回退；审计数据来源/许可/隐私；并区分论文定理、受控实验、预印本与技术报告的口径差异。

## 知识树：十三个模块的分工

本方向现有 13 个主题、56 个知识单元，覆盖从目标/数据/优化到缩放、评估与前沿的完整层级：

1. [预训练理论基础与目标](topic:core.pretrain.objective)——AR 链式分解、MLM/span corruption/ELECTRA、架构—目标比较与 decoder-only 收敛、FIM 与 MTP。
2. [数据来源与分布](topic:core.pretrain.sources)——Common Crawl 网页流水线、书籍/百科/学术/代码、token 计数与 WIMBD 审计、许可/PII/数据卡。
3. [数据清洗与质量控制](topic:core.pretrain.quality)——Gopher 启发式、正文抽取/规范化保真、fastText/教育价值分类器、质量—多样性权衡消融。
4. [去重、污染与隐私](topic:core.pretrain.dedup)——精确/MinHash/LSH/后缀数组去重、基准污染检测、记忆提取与成员推断、多阶段审计流水线。
5. [数据选择、配比与课程](topic:core.pretrain.mixture)——域权重/DoReMi/Mixing Laws/RegMix、DSIR 重要性重采样、课程/阶段训练、退火/WSD 配比调度。
6. [Scaling Laws](topic:core.pretrain.scaling)——Kaplan 幂律、Chinchilla 20 token/参数、固定预算日程/过训练/推理最优、数据受限重复、MoE/词表/精度与突现争议。
7. [训练优化与稳定性](topic:core.pretrain.optim)——Adam/AdamW/Adafactor/LAMB、warmup/cosine/WSD、批大小—学习率/临界批、梯度裁剪/归一化/loss spike、混合精度与 FP8/显存。
8. [训练样本组织](topic:core.pretrain.batch)——microbatch/梯度累积/全局 batch、序列打包与块对角文档掩码、截断/切分/长上下文课程、shuffle/温度/epoch 可复现。
9. [合成数据](topic:core.pretrain.synthetic)——规模/难度/分布控制动机、指令/自训练/过滤流水线、模型崩溃/自消费/尾部丢失、收益证据与蒸馏/验证/程序化前沿。
10. [持续预训练与 Mid-training](topic:core.pretrain.midtrain)——定位与阶段划分、长上下文 mid-training、退火/领域适应、FIM/合成/推理数据形态、证据/遗忘/评测挑战。
11. [预训练评估与科学方法](topic:core.pretrain.eval)——损失/困惑度/BPB 跨分词器、基座基准/少样本/生成评测、突现/污染/指标选择、可复现科学与开放模型。
12. [经典模型与技术报告](topic:core.pretrain.reports)——GPT-3/Gopher/PaLM/Chinchilla、Llama/Qwen/Gemma/Mistral/Phi、DeepSeek/Qwen3/Gemma 3、报告披露/口径/可复现性批判。
13. [前沿研究与开放问题](topic:core.pretrain.frontier)——数据墙/重复/合成可持续性、精度/稀疏/推理感知规模化、可预测性/评测/方法学、2025–2026 开放问题与争议。

十三个主题按“目标 → 数据 → 数据决策 → 资源/优化/样本 → 合成/中段训练 → 评估/报告/前沿”排列。唯一归属原则：目标/损失在主题 1，数据来源/统计在 2，清洗规则/分类器在 3，去重/污染/隐私在 4，采样权重/课程在 5，缩放公式在 6，优化器/调度/精度在 7，batch/packing/截断在 8，合成生成/风险在 9，长上下文/领域继续训练在 10，评测方法在 11，具体模型报告解读在 12，开放问题汇总在 13；跨主题只在边界处链接与比较。

## 技术演进：从目标之争到数据/算力科学

2018–2019 年，GPT 自回归、BERT MLM 与 T5 encoder-decoder 三条路线并行，预训练+微调成为范式；2020 年 GPT-3 用 175B 自回归模型与少样本上下文学习展示规模的力量，Kaplan 缩放律给出幂律预测并把新增算力偏向扩大参数。2021–2022 年，Gopher 系统化数据质量规则，Chinchilla 用更系统的模型—数据网格修正为约 20 token/参数的计算最优，推动行业提高训练数据量；The Pile、C4、Dolma、The Stack、FineWeb、DCLM 等把语料来源、处理脚本、许可与审计公开化，DCLM/FineWeb 把清洗/配比变成受控实验。

2023–2025 年，预训练转向“数据受限 + 推理成本”现实：Llama/Qwen/DeepSeek 等采用 10 万+ 词表、RMSNorm/SwiGLU/RoPE/GQA/MLA、细粒度 MoE/均衡路由、多 token 预测、长上下文 mid-training、退火与 WSD 调度；Llama 3 等主动过训练小模型（8B 用 15T token）降低服务成本；Beyond Chinchilla-Optimal/Beyond Fixed Training Durations 把推理请求与训练日程纳入缩放；Data-Constrained 研究数据墙下重复训练；合成数据与蒸馏从“补数据”变成系统性风险/收益议题；FP8/低精度、MoE 缩放、词表缩放与突现能力/观测缩放的方法学争议成为前沿。完整主线见 [预训练演进主线](story:core.pretrain)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [注意力机制](topic:core.arch.attention)、[Transformer 块](topic:core.arch.block)、[分词算法](topic:core.token.algorithms)、[机器学习基础](topic:fnd.ml.classical) 与概率/信息论；大模型预训练同时依赖优化/数值计算与数据工程直觉。主题页与单元页自动展示传递先修。

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [Transformer 与模型架构](topic:core.arch.attention) / [MoE](topic:core.arch.moe) | 架构先修 | 块、注意力、FlashAttention/KV、MoE 路由与缩放；预训练只讲训练侧数据/优化/目标 |
| [Tokenization 与表示](topic:core.token.embedding) | 先修/关联 | 词表、嵌入/输出头、token 计数与跨分词器评测 |
| [后训练与对齐](topic:core.posttrain.sft) | 下游 | SFT/偏好/RL 以预训练基座为起点；数据/目标/缩放影响可对齐性 |
| [强化学习](topic:core.rl.foundations) | 方法关联 | RL 基础与 LLM RL；预训练目标/SFT 为 RL 提供初始策略 |
| [AI Infra / 推理](topic:sys.inf.kv) | 系统 | 显存/并行/通信、KV 缓存与推理成本；缩放/精度/样本组织需系统落地 |
| [评估与安全](topic:ev.eval.theory) | 评估 | 污染、突现指标、数据卡、隐私/许可；预训练评估只讲基座方法与科学方法 |

岗位路径上，本方向是**大模型预训练工程师**、**大模型数据工程师**、**AI Infra 训练工程师**、**大模型算法研究员**、**评估与安全工程师**的核心或先修；推理优化/多模态/RL 岗位也以预训练数据/目标/缩放为前置。具体阶段由 `paths.json` 岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 目标 → 2 来源 → 3 清洗 → 4 去重 → 5 配比 → 6 缩放 → 7 优化 → 8 样本组织 → 9 合成 → 10 Mid-training → 11 评估 → 12 报告 → 13 前沿。每读一模块，为一个假想 7B/70B 预训练项目更新配方（数据配比、token、优化器/lr、精度、batch、长度、评测与风险），并做对应手算（损失/缩放/显存/去重率/过滤率/退火配比）。

**路线 B（已有训练/数据经验）。** 从实际瓶颈切入：loss spike/吞吐→7/8，数据质量/污染→3/4，数据耗尽/配比→5/6，长上下文→10，合成/蒸馏→9，评测异常→11/12；同时用 [Transformer 块](topic:core.arch.block) 与 [KV 系统](topic:sys.inf.kv) 补充架构/系统知识。

**路线 C（研究入门）。** 完成 A 后精读 6/9/10/13 与代表技术报告，训练“控制变量 + 口径审计”的阅读习惯：记录模型规模/激活参数、数据来源与 token 口径、分词器/词表、训练日程/lr/batch/精度、算力、评测/污染与预印本/同行评议状态；设计可复现的消融或缩放实验。

可观察学习成果：① **目标/数学**：写出 AR/MLM/FIM/MTP 损失、缩放律与最优配比推导、过滤/去重率与显存方程；② **数据工程**：设计来源审计、清洗/去重/污染/PII/配比与 token 口径，识别过度过滤/去重与许可风险；③ **训练诊断**：从 loss 曲线/梯度/logit/精度/数据顺序判断稳定性与吞吐问题；④ **缩放/部署**：把训练最优与推理成本/数据墙/重复/合成纳入工作点；⑤ **证据/复现**：区分定理、受控实验、技术报告与预印本，审计口径/污染/可复现性并指出真实缺口。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：13 主题 56 单元通过 `requires/related` 与单元 `order` 连接；每个主题页有单元分工表，本页提供方向导航与综合。
- **Technology Evolution**：一条主线从目标之争 → 数据/清洗/去重 → Chinchilla/缩放 → 过训练/MoE/长上下文 → 数据墙/合成/低精度/方法学争议；并行路线包括 AR vs MLM/encoder-decoder、稠密 vs MoE、Chinchilla 训练最优 vs 推理最优过训练、真实数据 vs 合成数据。
- **Prerequisite Graph**：数据来自 `domains/core.json` 的 `requires/related`（如 objective 需 lm/information/neural，scaling 需 objective/probability，batch 需 objective/algorithms，optim 需 block/scaling）；页面自动列出传递先修与跨域依赖。
- **Learning Roadmap**：主题页给模块内顺序，`paths.json` 标注预训练/数据/评估/科研岗位的核心/进阶/先修阶段；本文给出 A/B/C 三种路线与每模块手算。
- **Learning Outcomes**：每个主题 2–3 条“能力—可观察标准”，单元自测与“学完应能”对齐；方向成果覆盖数学、数据工程、训练诊断、缩放/部署与证据审计，而非只会复述超参。
- **Research Frontier**：2024+ 代表工作覆盖词汇/数据缩放、FineWeb/DCLM/Dolma、数据受限、过训练/推理最优、MoE/词表/精度、长上下文/mid-training、合成/蒸馏、突现/污染/可复现科学。**争议焦点**：缩放律能否跨数据/架构/精度外推；数据墙下重复与合成的有效价值；突现能力是否只是指标选择；FP8/低精度与 MoE 缩放的通用性；开源技术报告可复现性；污染/许可/PII 与“公开数据即合规”的差距。详见各主题页、`docs/core-theory/research/core.pretrain.md` 与 [调研记录](source:fineweb-2024)。

## 单元阅读顺序与检查方式

方向内建议按主题编号 1→13 阅读；若目标为数据工程，可先完成 2/3/4/5/9 并与主题 11 的污染/审计互链；若目标为预训练优化/Infra，可重点 6/7/8 与 12；若目标为研究，完成全部后精读 6/9/10/13 及开放问题。

检查方式：① 每个主题的自测题与手算独立完成；② 能用一页纸写出一个假设预训练项目的完整配方、数据卡、缩放/显存估算、监控与评测；③ 随机选一个单元，向下说明先修、向上说明所属主题与演进阶段、横向说明与相邻主题的边界；④ 给出一个反例/失效场景（如把 20 token/参数套到所有模型、packing 不做文档掩码、n-gram 无重叠就认为无污染、FP16 无需 loss scaling、退火提升全归因为数据质量），并写出正确推导或验证方案；⑤ 对照 `coverage.md` 与 QA 记录检查自己是否能指出真实缺口与证据等级。完成本方向后，读者应能把技术报告还原为目标、分布、缩放、优化与数据治理的可检验假设，而不是停留在“堆算力/堆数据”的口号。
