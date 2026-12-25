---
uid: app.prompt.optimization
kind: topic
title: "提示优化与自动提示"
description: "把提示当作可搜索、可编译、可反馈学习的对象：比较离散搜索、DSPy 编译、文本梯度与 GEPA 的假设、成本与评估闭环，避免在测试集上过拟合。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

以下为示意场景：一个团队把人工提示从 61% 调到 66%（200 条验证样本），部署后在线只提升 0.8 个百分点；换模型小版本后又回退了。问题往往不在某一句话写得不好，而在优化流程把“候选选择”误当成了“真实提升”：候选越多、验证集越小，最高分里混入的采样噪声越多；同时缺少版本记录与回归门禁，模型、解码参数或输入分布一变，旧提示的收益就消失了。自动提示优化研究的是把提示（指令、示例、演示选择与程序结构）当作可搜索、可编译、可反馈学习的对象，用离散搜索、声明式编译、文本梯度或反思式进化改进它，并用独立评估约束泛化。本模块不教“更漂亮的提示模板”，而是建立一套能回答“为什么有效、要花多少调用、怎样证明没有过拟合”的工程方法。

学完本模块，你应能：

1. 区分离散搜索、声明式编译、文本梯度与反思式进化的反馈信号、候选空间与失效模式。
2. 复算候选生成与评分预算、多阶段联合搜索空间与每候选成本，判断预算应花在生成、评分还是验证。
3. 用方差、置信区间与独立留出集识别选择偏差，把优化结果接入回归门禁与回滚流程。
4. 说明提示级优化与监督微调、强化学习微调在可塑性、成本与风险上的边界。

## 知识树：五个单元的分工

五个单元不是五种互斥的产品，而是围绕三个问题展开：候选从哪里来、反馈从哪里来、如何证明提升不是噪声。表 1 给出分工与边界。

| 顺序 | 知识单元 | 回答的问题 | 产出与不覆盖 |
| --- | --- | --- | --- |
| 1 | [离散搜索与进化](unit:app.prompt.optimization.search) | 离散候选如何生成、打分、迭代与选择？ | APE、OPRO、触发词搜索、进化式变异与验证集口径；不展开程序编译和文本梯度 |
| 2 | [声明式程序与自动编译](unit:app.prompt.optimization.dspy) | 多阶段程序怎样联合优化指令与示例？ | 签名、模块、优化器与 MIPROv2、编译产物版本化；不展开 Pareto 反思 |
| 3 | [文本梯度与反馈优化](unit:app.prompt.optimization.gradient) | 没有标量梯度时如何用自然语言批评更新文本？ | TextGrad、候选历史、早停与回滚；不重复离散搜索的候选生成 |
| 4 | [优化与评估闭环](unit:app.prompt.optimization.eval) | 提升是真信号还是选择噪声？ | 抽样方差、置信区间、留出集、鲁棒性切片与 CI 门禁 |
| 5 | [反思式提示进化与 GEPA](unit:app.prompt.optimization.gepa) | 如何用轨迹反思与多目标反馈进化并保留 Pareto 候选？ | 同行评议证据边界、Pareto 选择与防过拟合；不重复文本梯度的更新细节 |

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="opt-map-title opt-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="opt-map-title">提示优化主题的能力链与评估闭环</title>
<desc id="opt-map-desc">上方四个方框从左到右依次为离散搜索、声明式编译、文本梯度与反思式进化，箭头相连；下方横条为优化与评估闭环，覆盖版本固化、置信区间、鲁棒性切片与门禁回滚。</desc>
<defs><marker id="opt-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="26" width="168" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="52">1 离散搜索与进化</text><text x="22" y="72" font-size="11" fill="#586779">APE · OPRO · 变异</text>
<rect x="200" y="26" width="168" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="214" y="52">2 声明式程序编译</text><text x="214" y="72" font-size="11" fill="#586779">签名 · 模块 · MIPROv2</text>
<rect x="392" y="26" width="168" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="406" y="52">3 文本梯度与反馈</text><text x="406" y="72" font-size="11" fill="#586779">批评 · 更新 · 回滚</text>
<rect x="584" y="26" width="168" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="598" y="52">5 反思式进化 GEPA</text><text x="598" y="72" font-size="11" fill="#586779">轨迹 · Pareto 前沿</text>
<rect x="8" y="130" width="744" height="70" rx="8" fill="#f3f5f7" stroke="#586779" stroke-width="1.5" stroke-dasharray="6 4"/>
<text x="24" y="158">4 优化与评估闭环：版本固化 · 留出集 · 置信区间 · 鲁棒性切片 · CI 门禁与回滚</text>
<text x="24" y="182" font-size="11" fill="#586779">每次候选选择都要回答：提升幅度是否超过抽样误差？换模型、换分布、换语言还成立吗？</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#opt-map-arrow)">
<path d="M178 59 H198"/><path d="M370 59 H390"/><path d="M562 59 H582"/>
</g>
</svg>
<figcaption>图 1：四个优化单元构成候选生成、编译、反馈到进化的能力链，评估闭环横跨并约束每一环。</figcaption>
</figure>

阅读依赖：单元 1 与 2 可并行；单元 3 需要单元 1 的“候选—评分—验证”框架；单元 5 同时依赖单元 3 的文本反馈与单元 1 的预算核算；单元 4 横切所有方法，建议在读完单元 1 或 2 后立即阅读，并在单元 5 之后回看。

## 在技术演进主线中的位置

2020–2022 年的提示工程主要靠人工改写指令、挑选少样本示例与触发词；APE 与 OPRO 把指令变成可生成、可打分的候选，但优化对象仍是一条提示。随着结构化输出、函数调用与多步工作流普及，一个程序里有多个互相依赖的 LM 调用，逐模块手写提示会失配：DSPy 把调用抽象为签名与模块，用指标驱动的编译联合选择指令和示例；TextGrad 把自然语言批评当作“梯度”回传；GEPA 在 2025 年把执行轨迹与多目标反馈交给反思器，维护 Pareto 候选集。主线位置见 [从提示技巧到上下文工程](story:app.prompt)：自动优化是上下文工程中“输入设计”的一支，它不替代检索、工具与工作流，而是决定这些组件的提示与示例如何随指标迭代。其局限也沿主线放大：优化引入新的组件与调用成本，评测一旦被反复使用就会过拟合，缺少版本与门禁时收益不可复现。

## 先修、关联与岗位路线

硬先修是 [提示设计基础](topic:app.prompt.basics)，特别是 [指令结构与验收标准](unit:app.prompt.basics.instruction)、[少样本示例与示例选择](unit:app.prompt.basics.fewshot) 与 [提示失效模式与调试](unit:app.prompt.basics.failures)。关联主题包括 [推理提示与反思](topic:app.prompt.reasoning)（反思循环与无外部反馈的边界）、[上下文工程](topic:app.prompt.context)（提示预算与压缩）、[结构化输出与约束](topic:app.prompt.structured)（可校验输出让指标自动化）、[从提示到工作流](topic:app.prompt.workflow)（多阶段编排）。评估侧连接 [应用评估与质量门禁](topic:app.product.eval) 与 [统计显著性与不确定性](topic:ev.eval.stats)；模型侧以 [参数高效微调与蒸馏](topic:core.posttrain.peft) 和 [强化学习与大模型强化学习](branch:core.rl) 为对照。岗位上是 [LLM 应用工程师](path:llm-app) 核心阶段的上下文、工作流与安全能力，也是 [RAG 与搜索算法工程师](path:rag-search) 进阶阶段的查询理解与提示工程能力。

边界：本模块优化的是提示与程序文本（指令、示例、演示选择、程序内的推理提示），不会更新模型权重；通过梯度更新权重的方法属于监督微调、DPO 与强化学习微调，见 [监督微调与指令数据](topic:core.posttrain.sft)、[直接偏好优化](topic:core.posttrain.dpo) 与 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)。产品侧的评测集、LLM 裁判与发布门禁属于 [应用评估与质量门禁](topic:app.product.eval)，统计检验的完整推导属于 [统计显著性与不确定性](topic:ev.eval.stats)。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→5→4 阅读（单元 5 为可选深入；若时间有限可先读 1→2→3→4，再回看 5），先理解候选与反馈的来源，再用单元 4 的统计工具审视前面每个方法的“验证”步骤。**路线 B（线上诊断）**：从单元 4 的版本记录与置信区间入手，确认是否是选择噪声或分布漂移，再回到单元 1 或 2 调整候选与预算。**路线 C（研究复现）**：精读 APE、OPRO、DSPy、MIPROv2、TextGrad 与 GEPA，核对模型、任务、基线、评测集、rollout 预算与成本口径，不把论文最佳结果当普适规律。

可观察成果：① 给定候选数、验证集大小与单价，能写出预算与预期最大选择噪声的算式；② 能设计多阶段程序的联合编译与版本化方案；③ 能对“验证集涨 5 个点、在线不动”给出可检验的诊断顺序；④ 能说明何时该做提示优化，何时应改检索、换模型或做微调。

## 研究前沿与开放问题

2024–2026 年这一方向从“生成更好指令”转向“用更可靠的反馈与更严格的评估做程序级迭代”。[The Prompt Report](source:prompt-report-2024)（综述，预印本，2024）系统整理了提示技术分类，并把自动优化放进更广的技术地图；[MIPRO](source:dspy-mipro-2024)（DSPy 实现中称 MIPROv2；同行评议，EMNLP 2024）把多阶段程序的指令与示例联合优化；[PromptWizard](source:promptwizard-2024)（同行评议，ACL Findings 2025；arXiv 2024）强调任务感知的批评与变异；[TextGrad](source:textgrad-2024)（同行评议，后续期刊版 2025）把自然语言批评形式化为可组合的文本梯度；[GEPA](source:gepa-2025)（同行评议，ICLR 2026 Oral；arXiv 2025）报告用轨迹反思与 Pareto 候选，以显著更少的 rollout 在若干任务上优于 GRPO 等强化学习微调。后者的具体数字依赖任务与配置，尚需独立复现，不能直接外推成“提示优化优于 RL”。开放问题包括：不同方法的成本公平比较与理论样本复杂度；评测集反复使用后的过拟合与污染；LLM 裁判噪声如何进入优化回路；多目标 Pareto 候选如何选择、版本化与回滚；以及提示级优化与权重级 RL 的协同而非替代关系。

## 单元阅读顺序与检查方式

1. [离散搜索与进化](unit:app.prompt.optimization.search)：复算 40 个候选、200 条验证集下的生成/评分成本，以及 35 个候选的预期最大选择噪声；解释 APE、OPRO、AutoPrompt、Promptbreeder 与 PromptWizard 的差异。
2. [声明式程序与自动编译](unit:app.prompt.optimization.dspy)：为一个三模块程序写出签名、指标与编译预算，比较穷举联合空间与贝叶斯/小批量搜索的调用量，并说明指标如何改变排序。
3. [文本梯度与反馈优化](unit:app.prompt.optimization.gradient)：复算一步文本梯度的输入输出 token 与验证成本，给出接受阈值、早停与回滚规则。
4. [优化与评估闭环](unit:app.prompt.optimization.eval)：用 200 条验证集与 60 个候选算预期选择偏差，给出配对置信区间、样本量与多重比较阈值，并写出 CI 门禁字段。
5. [反思式提示进化与 GEPA](unit:app.prompt.optimization.gepa)：手算两目标 Pareto 前沿与超体积，比较 GEPA 式反思循环与标量搜索的 rollout 预算，列出论文结论的复现条件。

检查方式：给定验证集大小、候选数、模型单价与解码采样次数，能否在十分钟内写出优化预算、预期最大噪声、置信区间与是否发布的判定？给定一次“离线涨、在线不涨”的现象，能否按版本记录、配对检验、切片退化、分布漂移的顺序排查？完成标准是能独立复算各单元手算示例，并说清每个结论的前提与失效条件。
