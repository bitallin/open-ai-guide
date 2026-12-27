---
uid: ev.safe.mech
kind: topic
title: 机制可解释性与电路
description: 从叠加假设、稀疏自编码器与中间读出，到归纳头、IOI 电路与因果干预，系统理解 Transformer 内部特征与算法，并审视其评测基准、因果效度与安全应用边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

机制可解释性要回答：Transformer 内部用哪些特征、经过哪些回路算出输出，以及这些解释能否支撑安全决策？误判包括把多义神经元当单一概念，或把“可读出”当“被因果使用”。本主题沿“神经元到特征 → 分解特征 → 中间读出 → 定位算法与编辑事实 → 安全应用是否成立”展开。学完应能：

1. 用叠加假设与干扰下界解释多义神经元，判断神经元级归因何时失效、何时需要字典学习。
2. 写出 SAE 的训练目标与重建/稀疏/死亡/吸收/解释性/因果评测口径，并复算小规模指标。
3. 区分 Logit/Tuned Lens、线性探针与激活修补的读出和因果地位，设计层间定位与因果验证实验。
4. 推导归纳头、IOI 电路、激活修补归一化恢复率与 ROME 秩一编辑，说明冗余与多副本限制。
5. 基于 2024–2026 基准、审计与探针批判，评估机制解释作为安全证据的效度、可扩展性与双重用途风险。

## 知识树与单元分工

七个单元按“存在性论证 → 分解工具 → 读出工具 → 回路与干预 → 跨层归因与模型差分 → 证据标准”递进；前五者提供方法与算例，第 6、7 单元把机制发现推进到跨层计算图与模型比较，最后一个单元把它们放到规模、统计与安全应用下检验。

| 单元 | 问题 | 产出与边界 |
| --- | --- | --- |
| [叠加假设与多义特征](unit:ev.safe.mech.superposition) | 为什么单神经元不能当特征？更多特征如何挤进有限维度？ | 叠加假设、干扰下界、相变几何、单神经元归因失效；SAE 细节见第 2 单元 |
| [稀疏自编码器与特征分解](unit:ev.safe.mech.sae) | 如何用稀疏过完备字典分解残差流？怎样判断分解质量？ | L1/TopK/JumpReLU 目标、重建/稀疏/死亡/吸收/解释性指标；转码器与特征电路见第 4 单元 |
| [Logit Lens、Tuned Lens 与中间读出](unit:ev.safe.mech.lens) | 中间层是否已经“知道”答案？读出何时可信？ | Logit/Tuned Lens、层间预测演化、读出与因果区别、修补验证；不展开电路与 ROME 推导 |
| [电路、归纳头与事实定位](unit:ev.safe.mech.circuits) | 哪些注意力头与 MLP 协作实现模式补全、名称移动与事实回忆？ | 归纳头机制、IOI 回路、激活/路径修补、ROME 编辑、特征级电路；不重讲 SAE 与 Lens 训练 |
| [归因图与电路追踪](unit:ev.safe.mech.attribution) | 怎样把输出贡献分解为跨层特征路径，又如何验证图上的机制假说？ | 跨层转码器、归因权重、替代误差、剪枝与一阶线性化边界、反事实干预；不把图当因果证明 |
| [跨编码器、模型差分与微调归因](unit:ev.safe.mech.diffing) | 微调/安全训练改变了哪些内部特征，如何区分真实变化与字典伪影？ | 共享字典、活跃度/编码/方向差分、配对检查点、行为与干预验证；不把差分当因果 |
| [开放问题：可扩展性与安全应用](unit:ev.safe.mech.open) | 方法能否扩展到前沿规模、多模态与长上下文？能否支撑安全决策？ | 成本与统计功效、探针基率与混杂、完备性/忠实性操作化、双重用途；不重复前六单元 |

<figure class="theory-figure">
<svg viewBox="0 0 760 126" role="img" aria-labelledby="mech-map-title mech-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mech-map-title">机制可解释性与电路七个单元知识结构</title>
<desc id="mech-map-desc">七个单元从叠加与字典分解到中间读出、电路与事实定位，再到跨层归因图与模型差分，最后汇入安全应用与证据标准。</desc>
<defs><marker id="mech-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="14" width="132" height="40" rx="7" fill="#eef6f4" stroke="#057465"/><text x="74" y="39" text-anchor="middle" font-weight="700">1 叠加与多义</text>
<rect x="156" y="14" width="132" height="40" rx="7" fill="#eef6f4" stroke="#057465"/><text x="222" y="39" text-anchor="middle" font-weight="700">2 SAE 分解</text>
<rect x="304" y="14" width="132" height="40" rx="7" fill="#eef6f4" stroke="#057465"/><text x="370" y="39" text-anchor="middle" font-weight="700">3 中间读出</text>
<rect x="452" y="14" width="132" height="40" rx="7" fill="#eef6f4" stroke="#057465"/><text x="518" y="39" text-anchor="middle" font-weight="700">4 电路与事实</text>
<rect x="600" y="14" width="152" height="40" rx="7" fill="#e8f0fb" stroke="#2f63a8"/><text x="676" y="39" text-anchor="middle" font-weight="700">5 归因图与追踪</text>
<rect x="156" y="72" width="180" height="40" rx="7" fill="#e8f0fb" stroke="#2f63a8"/><text x="246" y="97" text-anchor="middle" font-weight="700">6 跨编码器与模型差分</text>
<rect x="452" y="72" width="180" height="40" rx="7" fill="#fdf0f0" stroke="#b23b3b"/><text x="542" y="97" text-anchor="middle" font-weight="700">7 开放问题与安全证据</text>
<path d="M140 34 H152 M288 34 H300 M436 34 H448 M584 34 H596 M676 54 V66 H400 V86 H340 M452 92 H440" stroke="#586779" fill="none" marker-end="url(#mech-arrow)"/>
</g>
</svg>
<figcaption>图 1：七个单元从叠加与字典分解展开为读出与电路，再进入归因图、模型差分与安全证据标准。</figcaption>
</figure>

## 在技术演进主线中的位置

机制可解释性位于 [AI 安全演进主线](story:ev.safe) 的“方法分化与证据标准化”阶段。早期叠加玩具模型（[Toy Models of Superposition](source:superposition-2022)，2022，预印本/工程报告）、归纳头（[In-context Learning and Induction Heads](source:induction-heads-2022)，2022，预印本/工程报告）、IOI 电路（[Interpretability in the Wild](source:ioi-2022)，ICLR 2023，同行评议会议）与 ROME（[Locating and Editing Factual Associations](source:rome-2022)，NeurIPS 2022，同行评议会议）给出存在性与因果定位证据；2023–2024 年 SAE（ICLR 2024）、Tuned Lens（[Eliciting Latent Predictions](source:tuned-lens-2023)，预印本）、Gemma Scope（[Gemma Scope](source:gemma-scope-2024)，预印本）与转码器（NeurIPS 2024）推进批量分解与读出；2025–2026 年进入基准化与批评，SAEBench（[SAEBench](source:saebench-2025)，ICML 2025，同行评议会议）与 AxBench（[AxBench](source:axbench-2025)，预印本）指出无单一最优配置且简单基线常不弱于 SAE，Sparse Feature Circuits（[Sparse Feature Circuits](source:sparse-feature-circuits-2025)，ICLR 2025，同行评议会议）、Crosscoders（NeurIPS 2025）、归因图与电路追踪（[Circuit Tracing](source:attribution-graphs-methods-2025) 与 [On the Biology](source:attribution-graphs-biology-2025)，2025，技术报告）以及欺骗探针审计（[What Do Linear Deception Probes Actually Detect?](source:deception-probes-2026)，2026，预印本）把问题推进到完备性、忠实性与安全效度。

## 先修、关联与岗位路线

硬先修：[可解释性方法与探测](topic:ev.safe.interp)（探针、注意力与显著性语汇，以及读出与因果的区别）、[Transformer 理论与分析](topic:core.arch.theory)（残差流、注意力、MLP 与层归一化）、[注意力机制](topic:core.arch.attention) 与 [表示学习与线性表示](topic:core.token.repr)；统计推断见 [统计推断与效应量](topic:ev.res.stats)。

关联边界：[AI 控制：不可信模型下的部署协议](topic:ev.safe.control) 的监控与审计使用这些证据（尤其 [推理模型监控与 CoT 可监控性](unit:ev.safe.control.cot)）；[防御、红队与系统卡](topic:ev.safe.defense) 的表示级防御、[隐私、记忆与数据保护](topic:ev.safe.privacy) 的精准遗忘及 [推理边界与忠实性](topic:core.reasoning.limits) 与“解释是否忠实”呼应。本主题不提供攻击代码；探针校准与红队 ASR 口径归 [评估理论](topic:ev.eval.theory) 与 [安全与红队评估](topic:ev.eval.safety)，权限边界归 [Agent 安全与权限滥用](topic:ev.safe.agent)。岗位路径上，本主题是 [对齐与可解释性研究员](path:alignment-research) 的核心内容，也与 [大模型算法研究员](path:researcher) 和 [AI 评估与安全工程师](path:eval-safety) 的可解释性模块衔接。

## 学习路线、成果与检查方式

**路线 A（机制研究）**：按 1→2→3→4→5→6→7 阅读，先建立叠加与字典视角，再掌握读出与电路介入，随后进入归因图与模型差分，最后用成本、统计功效与探针基率复核结论。**路线 B（安全审计）**：从 [开放问题](unit:ev.safe.mech.open) 出发，回到 [Lens](unit:ev.safe.mech.lens) 检查读出是否被当作因果证据，在 [电路](unit:ev.safe.mech.circuits) 练习激活修补验证，再读 [SAE](unit:ev.safe.mech.sae) 与 [叠加](unit:ev.safe.mech.superposition) 补足分解与容量理论。

学完应能为多义神经元或 SAE 特征设计“是否可解码、是否被因果使用”的检验，复算干扰下界、FVU、KL、修补恢复率或 ROME 编辑，比较各类方法的证据类型与失效条件，并在安全案例中说明机制解释证明什么、不证明什么；每单元完成后复算一个示例、指出一个反例并标注证据类型，说不清分母、基线与验证时按待验证假设处理。

## 研究前沿与开放问题

争议集中在三组：其一，**特征分解与基准**——SAEBench 显示不同指标会改变排名，AxBench 显示简单基线常不弱于 SAE；问题是基准任务与指标能否代表真实特征理解。其二，**特征电路与模型差分**——稀疏特征电路、转码器与跨编码器推进因果图与微调前后比较，但重建误差、吸收与线性归因可能制造错误边；对齐审计说明多工具组合在构造模型生物上有效，外推到自然训练模型仍未知。其三，**解释能否作为安全证据**——欺骗探针审计提示探针可能响应指令框定/任务线索而非欺骗，低基率 PPV、自适应规避鲁棒性与解释公开的双重用途风险均未解决。

开放问题还包括前沿规模/多模态/长上下文扩展、可比较的完备性/忠实性基准、跨模型可复现因果证据与解释工具分级治理；它们与 [AI 控制](topic:ev.safe.control) 的安全案例及 [评估、安全与研究伦理](topic:ev.res.ethics) 的双重用途审查直接相关。
