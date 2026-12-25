---
uid: core.token.eval
kind: topic
title: 分词器训练与评估
description: 用内在指标、受控下游比较、鲁棒性审计与可复现协议判断分词器真实优劣，避免把压缩率、词表大小或单点 token 数误当成质量结论。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

“这个分词器更好吗？”看起来只是比较压缩率或词表大小，实际上至少包含四个不同问题：它把文本压缩得多短？在不同语言与脚本上是否公平？它是否让下游模型在同等算力下学得更好？在大小写、空白、Unicode 变体、罕见字符与特殊符号冲突下是否稳定？如果只回答第一个问题，就可能得到“序列更短但模型更差”“英文更好但多语言更贵”“正常文本可编码但对抗输入崩溃”的结论。

本模块的目标是建立一套可操作的评估习惯：先定义比较单位（每 token、每字节还是每字符），再固定模型规模、算力、数据与评测集，然后同时报告内在压缩、语言覆盖、下游表现与鲁棒性，最后公开词表、规范化规则与训练配置以便复现。学完后你应能设计一个分词器对比实验，复算 bits-per-byte，识别词表尾部与故障 token，解释为什么替换分词器通常需要重训嵌入或整个模型，并能审计特殊 token 带来的注入风险。

本模块只讨论**如何评估分词器与分词决策**。BPE/Unigram 的训练过程在 [分词算法](topic:core.token.algorithms)，词表大小、压缩率指标定义与多语言分配在 [词表、压缩率与多语言](topic:core.token.vocab)，语言模型层面的困惑度/基准评测在 [评估基础](topic:ev.eval.theory) 与 [预训练评估](topic:core.pretrain.eval)；本模块将两者连接起来，重点讲“分词器特有”的指标、协议与陷阱。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要内容与边界 |
| --- | --- | --- | --- |
| 1 | [内在指标：压缩率、bpb 与熵](unit:core.token.eval.intrinsic) | 不训练大模型时能测什么？ | bytes/token、chars/token、fertility、词表利用率、Rényi 熵、bits-per-byte 推导与比较口径 |
| 2 | [下游影响与受控比较](unit:core.token.eval.downstream) | 分词器改变如何影响模型学习？ | 嵌入/头重训、固定算力 vs 固定 token、下游非单调、代码/数学敏感性、缩放律影响 |
| 3 | [鲁棒性、故障 token 与多语言一致性](unit:core.token.eval.robustness) | 正常统计之外会在哪里失败？ | Unicode 规范化、空白/大小写、故障与罕见 token、语言 parity、特殊 token 冲突与注入 |
| 4 | [评估协议与可复现工具](unit:core.token.eval.protocol) | 如何做出可复现、可审计的结论？ | 留出语料、扫描配置、公开词表与合并规则、可逆性检查、小模型验证流程、报告清单 |

四个单元从“不训练模型的静态统计”推进到“训练后的下游结果”，再推进到“边界与对抗鲁棒性”，最后落到“协议与工程复现”。单元 1 给指标公式与口径，单元 2 处理因果归因和算力对齐，单元 3 检查静态与动态失败模式，单元 4 把这些检查组织成可复现流程。没有单元 4，前三者容易变成一次性表格；没有单元 3，审计会漏掉真实部署中最常见的 Unicode、模板和罕见 token 问题。

<figure class="theory-figure">
<svg viewBox="0 0 720 190" role="img" aria-labelledby="eval-map-title eval-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="eval-map-title">分词评估的四个层次</title>
<desc id="eval-map-desc">四层从左到右为内在统计、受控下游、鲁棒性与故障审计、可复现协议；下层依赖上层但每层回答不同问题。</desc>
<defs><marker id="eval-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="18" y="52" width="150" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="30" y="79">1 内在指标</text><text x="30" y="99" font-size="10" fill="#586779">压缩 · bpb · 熵</text>
<rect x="190" y="52" width="150" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="202" y="79">2 受控下游</text><text x="202" y="99" font-size="10" fill="#586779">算力对齐 · 重训</text>
<rect x="362" y="52" width="158" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="374" y="79">3 鲁棒与故障</text><text x="374" y="99" font-size="10" fill="#586779">Unicode · 罕见 token</text>
<rect x="542" y="52" width="160" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="554" y="79">4 协议与复现</text><text x="554" y="99" font-size="10" fill="#586779">留出 · 公开 · 审计</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#eval-arrow)"><path d="M168 87 H188"/><path d="M340 87 H360"/><path d="M520 87 H540"/></g>
<text x="18" y="150" font-family="sans-serif" font-size="11" fill="#586779">静态统计必要但不充分 → 下游因果需要对齐算力 → 部署失败常在边界 → 协议决定结论是否可信。</text>
</svg>
<figcaption>

图 1：分词评估的四个层次相互补充；只报告单元 1 的压缩率或单元 2 的单一基准，都不足以支撑“分词器更好”的结论。

</figcaption>
</figure>

## 在技术演进主线中的位置

早期分词器评估主要看词表外词率、词表覆盖与平均子词数，目标是降低 UNK 并控制翻译质量。BERT 与 GPT 时代，BPE/WordPiece 成为默认，研究者开始用 bits-per-byte 比较不同词表语言模型的困惑度——因为原始 perplexity 依赖 token 集合，bpb 用字节数归一化后才能跨分词器比较。SentencePiece 等工具把规范化、空白转义与可逆性写入流程，也让“同一字符串在训练/推理时是否得到相同 token”成为可复现性问题。

2024 年以后，研究焦点转向“压缩率与下游并非单调”以及“多语言公平与特殊 token 安全”。Tokenization Is More Than Compression（EMNLP 2024）在受控设置下比较多种分词器，显示更高压缩率不一定带来更好下游表现；词表缩放律工作（2024 预印本）表明最优词表依赖模型与数据规模；Qwen2、Llama 3 等模型把词表扩至 12.8 万–15 万并公开更多多语言/代码配比，使跨语言 fertility 与 token 成本成为模型报告的一部分。与此同时，聊天模板与工具调用特殊 token 进入用户可控文本，特殊 token 冲突、流式边界与规范化差异开始被视为安全问题而不仅是工程细节。完整脉络见 [Tokenization 与表示演进主线](story:core.token)。

## 先修、关联与岗位路线

先修是 [分词算法](topic:core.token.algorithms) 与 [词表、压缩率与多语言](topic:core.token.vocab)：需要知道合并/剪枝过程、词表规模公式，以及 chars/token、fertility 的基本定义。若对概率、交叉熵或 perplexity 不熟，可先看 [信息论与熵](topic:fnd.math.information) 与 [语言模型基础](topic:fnd.nlp.lm)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [词表、压缩率与多语言](topic:core.token.vocab) | 先修 | 词表成本模型、指标定义与多语言配额；本模块讲如何评估与验证 |
| [Token 嵌入与表示](topic:core.token.embedding) | 关联 | 换分词器为何需重训嵌入/输出头；表示质量如何测 |
| [预训练评估](topic:core.pretrain.eval) | 下游 | 语言模型层面基准、困惑度与数据污染；本模块提供字节级归一化与分词审计 |
| [评估基础](topic:ev.eval.theory) | 方法 | 基准、指标、置信区间与统计显著性；本模块处理分词特有陷阱 |
| [模型家族](topic:core.arch.families) | 横向 | 不同模型的分词器差异会混淆跨模型比较，需控制 tokenizer 与 bpb |

岗位路径上，本主题是评估研究员、预训练工程师、数据工程师、多语言与安全岗位的共同基础；具体阶段由站内路径自动关联。研究岗需能设计控制变量的分词器实验；工程岗需写规范化/特殊 token 的回归测试；安全岗需审计模板注入与故障 token。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。先对同一语料手算两种分词器的 bytes/token 与 bits-per-byte；再画一个固定算力与固定 token 预算的比较设计，说明两者结论为何可能不同；接着用 Unicode 组合字符、大小写、空白与特殊 token 构造至少五个边界测试；最后整理一份可复现报告清单。

**路线 B（已有模型/数据经验）。** 从多语言成本或特殊 token 冲突切入，回到单元 1 的指标口径与单元 2 的算力对齐检查；对照 [分词算法](topic:core.token.algorithms) 的规范化与可逆性，避免把“可编码”误认为“训练充分”。

**路线 C（研究入门）。** 在完成 A 后重点研究压缩率—下游非单调、词表缩放律、多语言 parity、无分词器对比与对抗性切分；读论文时记录分词器训练语料、规范化、模型规模、算力、token/字节预算和评测集语言分布。

可观察学习成果：① 能推导 bits-per-byte 与 perplexity 的换算，解释为什么原 perplexity 不可直接跨分词器比较；② 能设计固定算力或固定 token 的受控实验，并说明换分词器后嵌入/输出头必须如何处理；③ 能列出至少五类鲁棒性测试并解释故障 token 的成因；④ 能审计词表/合并规则与特殊 token 冲突，写出复现所需文件清单；⑤ 能指出“压缩率越高越好”“bpb 低就端到端更好”“故障 token 只是编码问题”等说法的反例与条件。

## 研究前沿与开放问题

- **压缩率与下游的因果关系。** 2024 年 EMNLP 工作显示压缩率并非越高越好；后续问题是如何把 token 粒度、序列长度、训练步数与数据曝光分开，识别分词边界对代码、数学、形态学与推理的具体影响。
- **跨语言 parity 的可操作定义。** fertility 与 bpb 的差异会转化为算力、成本和上下文不平等，但“公平”应看同等内容成本、同等任务表现还是同等训练曝光？需要多语言评测的统一口径与低资源语言覆盖。
- **分词器缩放与模型协同。** 最优词表随模型/数据规模变化，说明分词器不应被视为固定预处理；但如何在训练中途调整词表、复用嵌入或进行词表蒸馏，仍缺少稳定可复现的结论。
- **故障 token、Unicode 与安全。** 罕见/故障 token 的梯度异常、生成退化，规范化顺序导致的训练—部署不一致，以及用户输入与特殊 token 同形造成的模板破坏/注入，正在成为独立的安全评估维度；需要与 [安全评估](topic:ev.safe.defense) 和系统层提示模板协同审计。
- **无分词器方案的可比评估。** 字节/动态分块模型不能用同一套 token 级 benchmark 直接比较；以 bytes 为统一分母、同时报告计算预算与序列长度，才可能形成公平对照。

开放问题包括：① 是否存在能预测下游表现的分词器内在指标组合？② 在固定总算力下，词表大小、模型规模与数据量如何联合选择并跨语言泛化？③ 分词层的规范化与特殊符号隔离应由模型、分词器还是服务协议负责？④ 如何把鲁棒性从“构造几个案例”变成可复现、可跟踪的基准？这些问题分别连接单元 1–4 与 [预训练评估](topic:core.pretrain.eval)、[安全评估](topic:ev.safe.defense)。

## 单元阅读顺序与检查方式

1. [内在指标：压缩率、bpb 与熵](unit:core.token.eval.intrinsic)（order 1）——手算至少两种分词器的 bytes/token、fertility 与 bpb，解释分母选择。
2. [下游影响与受控比较](unit:core.token.eval.downstream)（order 2）——写出固定算力与固定 token 两种实验设计，说明其结论差异与重训要求。
3. [鲁棒性、故障 token 与多语言一致性](unit:core.token.eval.robustness)（order 3）——构造 Unicode/空白/特殊符号测试并解释故障 token 与注入风险。
4. [评估协议与可复现工具](unit:core.token.eval.protocol)（order 4）——产出一份最小复现包清单：语料、配置、词表、合并规则、脚本与报告字段。

完成标准：独立完成自测题与手算；评审一份真实模型技术报告中的分词器比较，指出它是否控制算力/数据/语言分布、是否报告字节级指标与鲁棒性；若不能回答“为什么 bpb 可比 perplexity 不可比”或“为什么换分词器不能只换词表”，回到对应单元与 [词表、压缩率与多语言](topic:core.token.vocab) 重学，而不是跳过评估进入模型训练。
