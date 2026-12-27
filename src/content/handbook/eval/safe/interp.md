---
uid: ev.safe.interp
kind: topic
title: 可解释性方法与探测
description: 从线性探针、注意力、梯度归因、TCAV 概念级解释到激活转向，区分“可读出、可归因、可干预”的证据强度，并给出忠实性、稳定性、因果性与误拒评估的统一口径。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

礼貌拒答不等于“理解风险”，注意力热图、梯度显著图或高 TCAV 分数也不等于“模型依据该概念决策”。解释方法要回答模型内部表征了什么、依据什么决策，但**可读性、忠实性与因果性是三件事**。本主题沿“探针读出 → 注意力路由 → 输入归因 → 概念解释 → 激活转向”展开。学完应能：

1. 写出探针、归因或转向实验的完整配置：层、池化、基线与对照、样本量、指标、置信区间与失效条件。
2. 区分“属性可线性解码”“模型在决策中使用该属性”“内部干预可稳定改变行为”三级结论，并设计消融、激活添加与反事实检验。
3. 解释注意力、显著性/IG、TCAV 与 CBM 的公理、假设与失效模式，用删除/插入、随机化检查与稳定性统计验证。
4. 评估 SAE/auto-interp/转向与表示级防御的增益和代价，识别吸收/分裂、重构误差、简单基线优势、误拒与能力损失。
5. 在安全审计中标注证据强度与边界，不把单次热图、相关系数或预印本最佳结果写成普适结论。

## 知识树：六个单元的分工

六单元按“读出 → 路由 → 输入归因 → 概念 → 干预 → 内省”分层推进；前四单元提供测量语言，第 5 单元把方向变成干预并追问因果与安全代价，第 6 单元检验模型能否报告自身内部状态。

| 单元 | 问题 | 产出 |
| --- | --- | --- |
| [线性探针与表征探测](unit:ev.safe.interp.probes) | 冻结隐状态是否线性编码属性？ | 层/池化/对照、语义熵与欺骗探针；不管注意力与转向 |
| [注意力分析与解释边界](unit:ev.safe.interp.attention) | 注意力权重能否解释模型在关注什么？ | BERT 模式、Attention is not Explanation、头消融；不管读出与归因 |
| [梯度归因、积分梯度与显著性方法](unit:ev.safe.interp.saliency) | 哪些输入造成输出差异？归因何时失真？ | 梯度/IG 公理、Sanity Checks、特征电路与转码器；不管概念与训练期干预 |
| [概念级解释：TCAV 与解释评估](unit:ev.safe.interp.concept) | 高层概念如何变为可检验方向与可审计接口？ | TCAV、CBM、忠实性/稳定性/可理解性、SAE/auto-interp/AxBench；不管电路发现 |
| [激活转向、表示工程与因果干预](unit:ev.safe.interp.steering) | 改变内部方向/特征能否因果改变行为，代价是什么？ | 对比方向、SAE 钳制、Circuit Breakers、SAEBench/AxBench/FishBack；不管读出与电路结构 |
| [模型内省、自我报告与可验证性](unit:ev.safe.interp.introspection) | 模型能否访问并报告自身内部状态？自我报告何时可信？ | 概念注入、盲法与线索控制、敏感度/特异度/PPV、事后合理化与评估感知；不把自我报告当证明 |

<figure class="theory-figure">
<svg viewBox="0 0 760 126" role="img" aria-labelledby="interp-map-title interp-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="interp-map-title">可解释性方法与探测六个单元知识结构</title>
<desc id="interp-map-desc">六个单元从线性探针、注意力、梯度归因到概念解释、激活转向干预，再到模型内省与自我报告。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="16" width="136" height="42" rx="7" fill="#eef6f4" stroke="#057465"/><text x="76" y="42" text-anchor="middle" font-weight="700">1 线性探针</text>
<rect x="158" y="16" width="136" height="42" rx="7" fill="#eef6f4" stroke="#057465"/><text x="226" y="42" text-anchor="middle" font-weight="700">2 注意力分析</text>
<rect x="308" y="16" width="136" height="42" rx="7" fill="#eef6f4" stroke="#057465"/><text x="376" y="42" text-anchor="middle" font-weight="700">3 梯度与 IG</text>
<rect x="458" y="16" width="136" height="42" rx="7" fill="#eef6f4" stroke="#057465"/><text x="526" y="42" text-anchor="middle" font-weight="700">4 概念与 TCAV</text>
<rect x="608" y="16" width="144" height="42" rx="7" fill="#fdf0f0" stroke="#b23b3b"/><text x="680" y="42" text-anchor="middle" font-weight="700">5 激活转向</text>
<path d="M144 37 H154 M294 37 H304 M444 37 H454 M594 37 H604" stroke="#586779" fill="none"/>
<rect x="304" y="74" width="180" height="40" rx="7" fill="#e8f0fb" stroke="#2f63a8"/><text x="394" y="99" text-anchor="middle" font-weight="700">6 内省与自我报告</text>
<path d="M453 58 V70" stroke="#586779" fill="none" marker-end="url(#interp-arrow)"/>
</g>
</svg>
<figcaption>图 1：六个单元从读出、路由与输入归因收集证据，汇入概念解释、激活转向干预与模型内省。</figcaption>
</figure>

## 在技术演进主线中的位置

本主题位于 [AI 安全演进主线](story:ev.safe) 的“方法分化与证据标准化”阶段：2016–2019 年读出与归因奠基（探针、IG、TCAV、注意力批评、Sanity Checks）；2024 年可扩展读出（[Semantic Entropy Probes](source:semantic-entropy-probes-2024)、[Gemma Scope](source:gemma-scope-2024)、[Automatically Interpreting Millions of Features](source:auto-interp-2024)）；2024–2026 年因果特征与转向评测（[Sparse Feature Circuits](source:sparse-feature-circuits-2025)、[Transcoders Find Interpretable LLM Feature Circuits](source:transcoders-2024)、[Circuit Breakers](source:circuit-breakers-2024)、[SAEBench](source:saebench-2025)、[AxBench](source:axbench-2025)、[FishBack](source:fishback-2026)、欺骗探针审计 [What Do Linear Deception Probes Actually Detect?](source:deception-probes-2026)）。2016–2019 代表作多为同行评议会议论文，2024 年后许多结论仍为预印本或工程博客，须标注证据类型。

## 先修、关联与岗位路线

先修：[注意力机制与 Transformer 结构](topic:core.arch.attention)、[神经网络基础](topic:fnd.dl.neural)；统计口径见 [指标族、聚合方式与校准](unit:ev.eval.theory.metrics)。相关与边界：[机制可解释性与电路](topic:ev.safe.mech) 负责叠加、SAE、转码器与电路发现细节；[token 表示与嵌入](topic:core.token.repr) 解释输入表示；[人类评测与标注](topic:ev.eval.human) 负责人类研究；[防御、红队与系统卡](topic:ev.safe.defense) 与 [AI 控制](topic:ev.safe.control) 提供护栏、监控与部署协议位置；[安全评测](topic:ev.eval.safety) 提供 ASR 与置信区间口径。岗位对应：大模型算法研究员（[researcher](path:researcher)）、AI 评估与安全工程师（[eval-safety](path:eval-safety)）、对齐与可解释性研究员（[alignment-research](path:alignment-research)）。

## 学习路线、成果与检查方式

主路线按 1→2→3→4→5→6：1 建立读出测量学与对照，2 检验路由能否当解释，3 补输入敏感度与公理边界，4 整合方向与概念评估，5 进入干预与安全代价。安全监控/探针审计可先读 1→2→5 再回 3、4；机制方向可在 4 后插入 [稀疏自编码器与特征分解](unit:ev.safe.mech.sae) 与 [电路、归纳头与事实定位](unit:ev.safe.mech.circuits)。学完应能：写出探针/归因/转向的完整测量配置；区分可解码、决策使用与因果干预三级结论；用删除/插入、随机化与稳定性统计验证解释；评估 SAE/转向的收益、误拒与能力代价，不把单图或相关系数当因果证明。

每单元按“复算一个示例、指出一个反例、设计一个对照”检查；最后对任一“模型使用某概念/方向导致某行为”的声称补全“观测—对照—干预—反事实/泛化—副作用—证据类型”六栏，缺栏即降级为假设。本主题与 [安全评测](topic:ev.eval.safety)、[AI 控制](topic:ev.safe.control) 及 [机制可解释性与电路](topic:ev.safe.mech) 共用该检查语言。

## 研究前沿与开放问题

前沿集中在三条线：**特征级解释基础设施**——[Gemma Scope](source:gemma-scope-2024) 开放 Gemma 2 各层 SAE，auto-interp 自动化百万级特征解释；争议是解释评分依赖解释模型、可复现性与特征有效性。**因果特征与转向评测**——[Sparse Feature Circuits](source:sparse-feature-circuits-2025) 把特征组织为因果子图，转码器近似 MLP，[SAEBench](source:saebench-2025) 比较 200+ SAE 的多维指标，[AxBench](source:axbench-2025) 发现简单基线常优于 SAE，[FishBack](source:fishback-2026) 用 softmax Fisher 拉回几何选择方向；争议是能否优于强基线并外推到部署。**探针与解释效度审计**——[Semantic Entropy Probes](source:semantic-entropy-probes-2024) 压缩多次采样熵，[What Do Linear Deception Probes Actually Detect?](source:deception-probes-2026) 追问探针测的是欺骗还是指令框定/任务线索，Sanity Checks 的随机化检查仍是底线。

开放问题至少有五处：忠实性的统一基准；线性读出与因果使用的差距；SAE/转码器重构误差、吸收/分裂与解释评分；转向的因果有效性、泛化、误拒/代价与成本如何统一报告；解释工具用于审计时如何防止帮助规避并分级披露。相关证据多为 2024–2026 预印本与工程报告，应与同行评议结果分开引用。

## 单元阅读顺序与检查方式

固定顺序为 1→2→3→4→5。每单元按三步自查：① 复述核心问题并手算一个数字（第 1 单元探针区间/PPV，第 2 单元注意力熵与 McNemar，第 3 单元中点误差与随机化 Spearman，第 4 单元 TCAV 与随机 p 值，第 5 单元方向几何、剂量反应与成本；第 6 单元概念注入敏感度/特异度/PPV）；② 核对证据口径：层、池化、样本量、对照、指标、证据等级与分母；③ 对照单元末尾的覆盖检查与边界。具体算例、反例、伪代码与自测题见各单元。
