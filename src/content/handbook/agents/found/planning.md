---
uid: agt.found.planning
kind: topic
title: 任务分解与规划
description: 从经典符号规划到 LLM 任务分解、Plan-and-Execute、LLM+P 与执行期重规划，建立 Agent 规划的完整认知、方法边界与成本账本。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

规划是把目标拆成可执行步骤，并在环境变化中维护计划的过程。对 Agent 来说，这个问题有两个看似相反的面：一方面，如果动作效果确定、状态可形式化，经典规划器可以用搜索给出严格可执行甚至最优的动作序列；另一方面，真实任务往往以自然语言给出、目标模糊、环境开放、工具会失败，LLM 可以凭常识写出合理步骤，却不一定满足状态约束。于是核心问题变成：**谁负责把目标变成结构？谁负责保证计划可执行？执行中计划失效时怎么办？**

本主题沿“符号规划 → LLM 分解 → 规划-执行分离 → 神经符号翻译 → 执行期修复”组织五个单元。我们不把规划看成某一种算法的名字，而看成一条带成本、验证与恢复的流水线：结构化目标、生成候选计划、验证可执行性、执行并监控、在偏差出现时修复或重规划。学完本主题，你应能：

1. 写出 PDDL 的谓词、前提条件与效果，解释前向/后向搜索与启发式函数的作用，并说明 HTN 层次分解的收益与完备性代价。
2. 分析 LLM 任务分解的粒度、提示模式与失败模式，说明 Plan-and-Solve、PlanBench 与 2024 年综述五分类分别提供了什么证据。
3. 推导 Plan-and-Execute 与 ReWOO 的 token 账本，判断何时“先规划再执行”真的节省调用与上下文，何时会因环境变化失效。
4. 解释 LLM+P 的自然语言到 PDDL 翻译流程与 LLM-Modulo 的外部 critic/verifier 循环，说明验证器质量为什么是瓶颈。
5. 设计执行监控、修复/重规划/放弃的决策规则与重试预算，避免无限重试、计划漂移与错误观测在上下文中放大。

## 知识树与单元分工

五个单元按“计划从哪来、如何执行、如何验证、失效后如何维护”排列。表 1 给出每个单元回答的问题与不覆盖的边界，避免把相邻内容混在一起。

| 顺序 | 知识单元 | 回答的问题 | 主要方法/证据 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [经典规划、PDDL 与 HTN](unit:agt.found.planning.classical) | 如何形式化状态与动作？搜索和启发式为何决定效率？HTN 如何层次分解？ | PDDL 状态转移、前向/后向搜索、A*、$h_{\max}$/$h_{\text{add}}$、HTN 方法网络 | 不展开 LLM 提示分解与自然语言到 PDDL 的翻译 |
| 2 | [LLM 任务分解](unit:agt.found.planning.llm-decompose) | 如何把模糊目标拆成可执行子任务？粒度如何取舍？提示与 HTN 如何结合？ | Plan-and-Solve、PlanBench、2024 规划综述五分类、粒度概率模型 | 不重复经典搜索推导；不展开执行期监控与修复 |
| 3 | [Plan-and-Execute 与 ReWOO 类方法](unit:agt.found.planning.plan-execute) | 先规划再执行如何组织？ReWOO 如何用证据变量拼接观测？何时省 token？ | Planner/Executor、ReWOO 计划节点与证据、token 账本、Plan-and-Act | 不讨论 PDDL 翻译与 critic 误差推导；修复阈值归单元 5 |
| 4 | [LLM+P 与神经符号规划](unit:agt.found.planning.llm-p-formal) | 如何把自然语言变成 PDDL 交给规划器？LLM-Modulo 如何验证候选？ | NL→PDDL→规划器→回译、开环误差、critic/verifier 接受率与精度 | 不重复经典规划基础；不展开执行期重规划决策 |
| 5 | [执行监控、重规划与计划修复](unit:agt.found.planning.replan) | 执行中偏差如何发现？何时修复、重规划或放弃？如何防错误放大？ | 预期—观测监控、期望成本阈值、重试预算、假设/证据/失败记录 | 不重复计划生成与 ReWOO 机制；运行时恢复归 Harness |

单元 1 是形式化与搜索的入口；单元 2 把视角从“给定形式化模型”转到“用自然语言产生结构”；单元 3 讨论规划与执行的接口和效率；单元 4 讨论语言理解与符号求解的闭环；单元 5 把前四个单元放到真实执行环境中，处理失败与变化。建议按顺序阅读，读到单元 5 时可回看单元 3 的静态计划假设，理解为什么监控与重规划是 Plan-and-Execute 的必要配套。

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="planning-map-title planning-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="planning-map-title">任务分解与规划五单元地图</title>
<desc id="planning-map-desc">从左到右是经典规划、LLM 任务分解、Plan-and-Execute 与 ReWOO、LLM+P 与神经符号、执行监控与重规划；下方一条回路表示执行期偏差触发修复或重规划。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="20" width="136" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="44">1 经典规划</text>
<text x="14" y="62" font-size="9" fill="#586779">PDDL · 搜索 · HTN</text>
<rect x="156" y="20" width="136" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="166" y="44">2 LLM 任务分解</text>
<text x="166" y="62" font-size="9" fill="#586779">粒度 · 提示 · 五分类</text>
<rect x="308" y="20" width="136" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="318" y="44">3 规划与执行</text>
<text x="318" y="62" font-size="9" fill="#586779">ReWOO · token 账本</text>
<rect x="460" y="20" width="136" height="62" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="470" y="44">4 神经符号</text>
<text x="470" y="62" font-size="9" fill="#586779">LLM+P · Modulo</text>
<rect x="612" y="20" width="144" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="622" y="44">5 监控与重规划</text>
<text x="622" y="62" font-size="9" fill="#586779">修复 · 放弃 · 预算</text>
<path d="M140 51 H156 M292 51 H308 M444 51 H460 M596 51 H612" stroke="#586779" stroke-width="1.4" fill="none"/>
<path d="M684 82 V118 H72 V82" stroke="#5b4b9a" stroke-width="1.4" fill="none" stroke-dasharray="5 4"/>
<text x="320" y="134" font-size="9" fill="#5b4b9a">执行偏差触发修复 / 重规划，回到当前状态重新规划</text>
</g>
</svg>
<figcaption>图 1：五个单元从经典规划与 LLM 分解，经规划执行与神经符号，最终落到执行期监控与重规划；虚线回路表示偏差触发的反馈。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent 基础理论演进主线](story:agt.found) 中，规划主题横跨四个阶段。**早期方法**阶段，STRIPS、PDDL 与 HTN 用状态搜索和层次分解生成计划，BDI 系统尝试把承诺与重规划结合；这些方法确立了“状态—动作—目标”的形式化框架，但依赖封闭世界、确定效果与人工领域模型。**核心瓶颈**阶段，传统 Agent 的规划受限于知识表示、搜索规模与强化学习对样本和奖励的依赖，开放环境与模糊目标难以手工编码。**技术突破**阶段，预训练 LLM 提供了自然语言理解与推理接口，ReAct 把推理与工具行动交错，思维链与 Self-Ask 改善多步问题，规划不再必须从零编写领域模型。**方法分化**阶段，出现提示式推理、推理—行动交错、记忆检索，以及符号规划与 LLM 结合（LLM+P、HTN、外部验证器）等路线；它们对“谁负责规划”给出不同答案：LLM 负责提出结构，符号规划器或验证器负责正确性，执行期监控负责维护计划。

这条演进不是“符号规划被 LLM 取代”。更准确的图景是：经典规划提供了可验证的语义与算法，LLM 提供了从自然语言到结构的接口与常识，执行期监控提供了面对开放世界的鲁棒性。三者的接口设计（PDDL 翻译、critic 反馈、证据变量、重规划信号）才是本主题的研究对象。LLM-Modulo 与 PlanBench 等工作（见 [PlanBench](source:planbench-2022) 与 [LLM-Modulo](source:llm-modulo-2024)）把“LLM 单独规划是否可靠”变成可检验的问题，也把“验证器质量”推到台前；[2024 年规划综述](source:planning-survey-2024) 则把这些方法放进任务分解、计划选择、外部模块、反思与记忆的统一分类中。

## 先修、关联与岗位路线

硬先修是 [Agent 推理](topic:agt.found.reasoning)（思维链、交错推理、反思的基本概念）与 [离散数学](topic:fnd.math.discrete)（集合、关系、图搜索与复杂度直觉）。若没有这些基础，本主题的搜索与状态转移推导会难以落地。

关联与边界需要分清：[搜索与树搜索](topic:agt.found.search) 讨论 MCTS、ToT、LATS 等候选搜索机制，本主题只在需要时引用“候选选择/搜索”而不重复其算法；[Agent Harness 设计模式](topic:agt.harness.patterns) 讨论工作流编排、路由与 evaluator-optimizer 等系统模式，本主题只讨论任务级计划；[故障恢复](topic:agt.harness.recovery) 负责运行时检查点、幂等键、重试租约与持久化，本主题只讨论“任务级修复/重规划/放弃”的决策；[验证器与反馈](topic:agt.harness.verification) 讨论测试、终端反馈与 critic 的工程实现，本主题只讨论验证器在规划闭环中的角色与误差影响；[Agent 决策理论](topic:agt.found.decision) 讨论 MDP/POMDP、效用与风险，本主题只讨论确定计划与执行期偏差；[反思与自我修正](topic:agt.found.reflection) 讨论单步或跨尝试的语言化反思，本主题不重复其模板与实验；[记忆机制](topic:agt.found.memory) 讨论计划经验与证据的存储/检索，本主题只把记忆当作可用的上下文来源。

岗位路线上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）核心阶段“规划、记忆与工具调用”的基础，也是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段“Agent 循环与工具契约”中计划—执行接口与失败恢复的先修，同时支撑 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）核心阶段的决策、规划与策略学习。对强化学习方向，规划中的承诺、重规划与预算控制也与 [强化学习工程师](path:rl) 的前沿方向相关。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先写 PDDL 状态转移并手算搜索与启发式，再理解 LLM 分解的粒度与提示，接着算 Plan-and-Execute/ReWOO 的 token 账本，学习 LLM+P 与 LLM-Modulo 的验证器循环，最后用监控与重规划把计划接到执行环境。**路线 B（线上诊断）**：若“计划生成后执行失败”，按顺序查：形式化模型或状态假设是否错（单元 1/4）、分解粒度与参数是否不可执行（单元 2）、静态计划是否被环境变化破坏（单元 3）、监控是否漏报或错误观测是否进入上下文（单元 5）；若“成本高”，查 token 账本（单元 3）、重规划频率与上下文长度（单元 5）以及验证器调用次数（单元 4）。**路线 C（研究复现）**：对每个方法追问模型、提示、领域、规划器配置、critic 类型、预算与失败恢复口径，区分预印本、同行评议与技术报告。

可观察成果：① 能独立写出一个 PDDL 小域并手算状态数、接地动作与启发式；② 能对一个 LLM 分解方案分析粒度、遗漏约束与验证缺口，并给出混合 HTN 的接口草案；③ 能推导并手算 ReAct 与 ReWOO 的 token 账本、重规划阈值与重试预算；④ 能为一个会失败的工具环境设计监控指标、修复/重规划/放弃规则与假设—证据—失败记录结构。

## 研究前沿与开放问题

本主题的前沿可以概括为四组相互关联的开放问题，证据类型需要逐项标注。**神经符号与验证器**：[LLM+P](source:llm-p-2023)（预印本，2023）把自然语言翻译成 PDDL 交给经典规划器；[LLM-Modulo](source:llm-modulo-2024)（同行评议，ICML 2024）用外部 critic/verifier 迭代检验候选，强调验证器质量；[2024 年规划综述](source:planning-survey-2024)（预印本综述，2024）把外部模块列为五类方法之一。争议在于：LLM 应只做候选生成器，还是应通过训练内化部分规划能力？验证器覆盖不到的自然语言意图与安全性质如何保证？**长程规划与训练**：[Plan-and-Act](source:plan-and-act-2025)（同行评议，ICML 2025）解耦 planner/executor 并用合成轨迹训练 planner；[PlanBench](source:planbench-2022)（同行评议，NeurIPS 2023 Datasets）显示 LLM 在严格规划与状态变化任务上弱于规划器。争议在于：训练 planner 能否泛化到分布外环境，以及如何评测“计划可执行”而不是“文本合理”。**规划—执行效率**：[ReWOO](source:rewoo-2023)（预印本，2023）用证据变量把推理与观测解耦，报告 token 效率提升；[Plan-and-Solve](source:plan-and-solve-2023)（同行评议，ACL 2023）展示零样本“先计划后求解”提示的收益。争议在于：节省是否依赖任务结构、worker 模型价格与观测长度，重规划成本如何计入？**执行期恢复与承诺**：[重规划基准](source:replan-benchmark-2026)（预印本，2026）把工具失败与异常恢复作为基准；[计划承诺阈值理论](source:plan-commitment-2026)（预印本，2026）讨论修复/重规划/放弃的阈值。争议在于：监控阈值与承诺阈值如何校准，如何同时衡量成功率、重规划次数、副作用与人工接管率？

开放问题还包括：如何自动获得或修正 PDDL 域模型，减少人工建模与语义错误；如何为修复候选合成可靠验证器；如何在部分可观测、概率失败与连续资源环境中扩展经典规划与 LLM+P；如何设计能区分“记住常见任务”与“真正会规划新任务”的基准；以及如何把执行期的证据、失败原因与承诺决策记录成可审计、可复用的状态，而不是让上下文被错误观测污染。

## 单元阅读顺序与检查方式

1. [经典规划、PDDL 与 HTN](unit:agt.found.planning.classical)：写 PDDL 状态转移，手算 Blocksworld 状态数与接地动作、A* 扩展顺序与 $h_{\text{add}}$ 反例，解释 HTN 方法网络。
2. [LLM 任务分解](unit:agt.found.planning.llm-decompose)：复述 2024 综述五分类，手算分解粒度账本，说明 Plan-and-Solve 的证据边界与 PlanBench 的严格规划口径。
3. [Plan-and-Execute 与 ReWOO 类方法](unit:agt.found.planning.plan-execute)：推导 ReAct/ReWOO token 公式并手算 4 步示例，解释证据变量、调用次数与计划失效概率。
4. [LLM+P 与神经符号规划](unit:agt.found.planning.llm-p-formal)：画出 NL→PDDL→规划器→NL 流程，手算验证器误接受/误拒绝下的接受率与精度，说明验证器瓶颈。
5. [执行监控、重规划与计划修复](unit:agt.found.planning.replan)：手算修复/重规划/放弃的期望代价与阈值、重试预算与贝叶斯异常后验，设计假设—证据—失败记录与停止条件。

检查方式：给定一个自然语言任务与工具列表，能否判断该用经典规划、LLM 分解、Plan-and-Execute、LLM+P 还是混合方案，并写出接口、验证器、预算与失败路径？给定“计划执行失败”或“token 成本过高”，能否按单元顺序定位是建模、分解、静态计划、验证器还是监控与上下文的问题？完成标准是能独立复算五个单元的手算示例，并说明每个结论的适用条件与证据类型。
