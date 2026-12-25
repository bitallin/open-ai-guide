---
uid: core.pretrain.reports
kind: topic
title: 经典模型与技术报告
description: 以 GPT-3、Gopher、PaLM、Chinchilla、Llama、Qwen、Gemma、Phi 与 DeepSeek 等报告为线索，训练读者比较披露程度、算力口径、数据配比、评测协议与可复现性，避免把厂商结论当成普遍规律。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

大模型研究的一手知识大量写在各家技术报告里，但报告不是中立的事实清单：模型规模、token 数、计算 FLOPs、数据来源、后训练配方、评测提示、few-shot 设置与筛选规则，往往决定了结论能否跨模型、跨规模比较。GPT-3 只给出规模与少量学习曲线，Gopher 与 PaLM 开始系统记录数据过滤和训练细节，Chinchilla 用等算力对照修正数据—参数配比；Llama、Qwen、Gemma、Phi 与 DeepSeek 又分别把开放权重、多语言词表、合成数据、MoE 与 FP8 训练推到台前。同一句“更大模型更好”或“数据质量胜于数量”在这些报告里可能依赖完全不同的实验条件。

本模块的目标不是背下每份报告的数字，而是建立**读报告的方法论**：能提取架构、数据、算力、优化、评测与许可六类信息；能区分预训练、mid-training 与后训练贡献；能识别不可比口径与选择性披露；能写出可复核的报告卡片。学完应能回答：为什么 Chinchilla 70B 能在等算力下超过 Gopher 280B？为什么“开放权重”不等于“开放数据”？为什么同一基准在不同报告中的分数可能不可比？

本模块只处理**经典模型与前沿开放模型的技术报告解读**；训练目标与缩放律的理论推导分别在 [预训练目标](topic:core.pretrain.objective) 与 [缩放律与计算最优](topic:core.pretrain.scaling)，训练系统与并行效率在 [训练系统与并行](topic:sys.train.parallel)，后训练报告与评估争议在 [后训练评估](topic:core.posttrain.eval)。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [早期规模化报告：GPT-3、Gopher、PaLM、Chinchilla](unit:core.pretrain.reports.early) | 现代报告格式如何形成？ | 从 175B GPT-3、280B Gopher、540B PaLM 到 70B Chinchilla，核对规模、数据与等算力比较口径 |
| 2 | [开放模型报告：Llama、Qwen、Gemma、Mistral、Phi](unit:core.pretrain.reports.open) | 开放权重报告公布了什么？ | 对比 RMSNorm/SwiGLU/RoPE/GQA 配方、多语言词表、蒸馏与小模型数据路线 |
| 3 | [MoE 与前沿开放模型：DeepSeek、Qwen3、Gemma 3](unit:core.pretrain.reports.moe) | 稀疏模型与多模态报告怎么读？ | 解析 MLA、细粒度 MoE、无辅助损失均衡、FP8 与多 token 预测的披露与消融 |
| 4 | [如何阅读技术报告：披露、口径与可复现性](unit:core.pretrain.reports.critique) | 怎样判断结论可信？ | 建立报告审计框架：披露矩阵、算力/数据口径、污染、基线公平性与许可 |

四单元从“早期规模化基线 → 开放权重配方 → MoE/前沿工程 → 阅读与审计方法”递进。前三单元提供案例库，第四单元把案例抽象成可操作检查表；学习时应把每份报告当作一个实验记录来审阅，而不是只摘录宣传数字。

## 在技术演进主线中的位置

2020 年 [GPT-3](source:gpt3-2020) 把自回归预训练与上下文学习推向 175B 规模；随后 Gopher/PaLM 系统化了数据过滤、评测套件与超大规模训练；Chinchilla 的等算力对照暴露了早期 scaling 指南“参数优先”的偏差。2023–2024 年，[Llama 3](source:llama3-2024) 公开 15T token、128K 词表与多阶段训练，[DeepSeek-V3](source:deepseek-v3-2024) 详细披露 671B 总参、37B 激活 MoE 与 FP8 工程，说明开放模型报告已成为工程透明度竞争的主战场。2024 年以后，[OLMo](source:olmo-2024) 等进一步公开数据、代码、日志与检查点，但大多数“开放权重”模型仍未开放训练语料，[GPT-4](source:gpt4-2023) 类闭源报告则只给能力与可预测性描述。完整脉络见 [预训练演进主线](story:core.pretrain)。

## 先修、关联与岗位路线

先修是 [预训练目标](topic:core.pretrain.objective) 与 [数据来源与分布](topic:core.pretrain.sources)，需要理解自回归建模、数据清洗、tokenizer 与基本评测指标。若对缩放律公式不熟，可并行阅读 [缩放律与计算最优](topic:core.pretrain.scaling)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [预训练目标](topic:core.pretrain.objective) / [数据来源与分布](topic:core.pretrain.sources) | 先修 | 目标函数、数据过滤与配比；本模块看报告如何披露与比较 |
| [缩放律与计算最优](topic:core.pretrain.scaling) | 理论支撑 | 幂律拟合与算力分配；本模块核对报告中的 FLOPs、token 与参数口径 |
| [架构家族与设计谱系](topic:core.arch.families) | 架构对照 | Transformer 变体、注意力与位置编码；本模块关注实作报告中的选择 |
| [预训练前沿](topic:core.pretrain.frontier) | 前沿 | 最新开放模型与争议；本模块提供阅读与审计框架 |
| [训练系统与并行](topic:sys.train.parallel) | 工程 | 并行、通信与显存；本模块只提取报告披露的训练系统信息 |

岗位路径上，本主题服务于预训练工程师、基座模型研究员、技术尽调与模型审计岗位；应用/后训练岗位也需要用它判断基座能力来源、许可与可复现边界。具体路径由岗位路径页自动关联。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读，每读完一个单元写一张报告卡片：模型/参数/激活参数、token 数、数据来源与过滤、算力与硬件、架构要点、训练目标、后训练阶段、评测协议、权重与数据许可、最强证据与最大疑点。完成 4 张卡片后，横向比较 Chinchilla、Llama 3、DeepSeek-V3 与 OLMo 的披露差异。

**路线 B（已有预训练经验）。** 直接读单元 4，再用其清单复读你熟悉的一份报告：检查预训练/mid-training/后训练边界、token 重复、评测污染、基线是否同预算、消融是否受控、随机种子与误差条、许可证范围，最后写一页审计结论。

**路线 C（研究入门）。** 精选单元 3 与 4，围绕 MoE 负载均衡、MLA 推理成本、FP8 数值稳定性与多 token 预测逐项核对公式与消融条件；对照 [架构效率与推理](topic:core.arch.efficient) 与 [推理系统](topic:sys.inf.kv) 判断工程主义披露能否支撑普适结论。

可观察学习成果：① 能提取并核对一份技术报告的架构、数据、算力与评测口径；② 能指出“开放权重”“开放数据”“可复现”三者的差别；③ 能解释等算力比较为何需要同时控制参数、token、数据和计算预算；④ 能识别选择性披露、评测污染与不可比基线；⑤ 能写一份有证据边界的报告审计摘要。

## 研究前沿与开放问题

- **披露透明度与可复现性分级。** 开放权重、开放数据、开放训练代码、开放日志与检查点属于不同层级；[OLMo](source:olmo-2024) 式端到端开放仍属少数。如何为模型报告建立统一披露清单与可核验标签，是审计与监管的开放问题。
- **等算力比较与推理成本。** 训练最优不等于部署最优；MoE 激活参数、上下文长度、推理吞吐与精度都会改变“哪个模型更好”的结论。报告若只报训练 FLOPs 与基准分数，容易忽略服务成本与延迟。
- **数据配比、合成数据与污染。** 报告中的 token 数常混入重复数据、合成数据与多语言比例，评测集污染也难彻底排除；需要披露去重方法、数据截止日期、污染检测与保留集结果。
- **评测协议与统计显著性。** 提示模板、few-shot 示例、答案抽取、pass@k、多数投票与置信区间都会改变排名；跨报告比较应优先看同协议复测与公开评测日志，而不是直接拼表。

开放问题：① 如何将数据来源、许可与污染审计标准化为报告必填项？② 怎样在同一算力、同一推理预算下比较稠密、MoE 与多模态模型？③ 技术报告中的消融应如何报告种子、方差与负结果？④ 开放权重模型的安全报告与能力报告如何分离又互相核验？这些问题与 [预训练前沿](topic:core.pretrain.frontier)、[架构理论](topic:core.arch.theory) 和 [评估理论](topic:ev.eval.theory) 直接相连。

## 单元阅读顺序与检查方式

1. [早期规模化报告](unit:core.pretrain.reports.early)（order 1）——核对 GPT-3、Gopher、PaLM、Chinchilla 的规模与等算力比较。
2. [开放模型报告](unit:core.pretrain.reports.open)（order 2）——比较 Llama、Qwen、Gemma、Mistral、Phi 的配方披露。
3. [MoE 与前沿开放模型](unit:core.pretrain.reports.moe)（order 3）——解析 DeepSeek、Qwen3、Gemma 3 的工程细节与消融。
4. [如何阅读技术报告](unit:core.pretrain.reports.critique)（order 4）——用审计清单复读前三单元案例。

完成标准：独立填写四份报告卡片，并在一页纸内说明“哪些结论可复核、哪些只是厂商报告中的特定设置结果”；能够指出至少三处会导致跨报告误比的变量（token 重复/算力口径/评测污染/后训练混入/推理成本等），并给出重新核对所需的证据。若做不到，回到单元 1–3 补齐案例，再用单元 4 的检查表复盘。
