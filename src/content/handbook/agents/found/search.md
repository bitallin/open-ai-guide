---
uid: agt.found.search
kind: topic
title: 搜索与树搜索
description: 把 MCTS、Tree of Thoughts、LATS 与学习型价值模型串成 Agent 搜索的机制与预算账本，理解搜索如何生成、评估、回溯与选择候选路径，以及自评偏差、环境反馈与成本如何决定其成败。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

单链思维链（Chain of Thought）与 ReAct 都只沿一条轨迹前进：每一步生成一个想法或动作，错了就沿着错误前缀继续，既不能比较不同分支，也不能在中途止损。当任务需要前瞻、试错、回溯或工具反馈时，“一次想对”不再是合理假设。搜索把推理与行动组织成对候选状态的探索：显式生成多个候选，估计中间状态的价值，决定扩展、剪枝、回溯与选择。从棋类中的 MCTS 与 AlphaZero，到提示式的 Tree of Thoughts，再到把 MCTS 引入语言 Agent 的 LATS，以及 rStar 的推理时互推理验证、rStar-Math 与 Agent Q 用搜索轨迹训练策略与价值模型，这条线回答的是同一个问题：**在有限预算下，如何把计算分配到最值得探索的分支上？**

但“加一棵树”不是答案。搜索至少引入四个新变量：节点如何定义（一步思考、一次工具调用还是一条轨迹）、价值从哪里来（LLM 自评、环境反馈、代码验证还是学习型模型）、每次扩展与评估要花多少 token、以及错误的价值估计如何沿树累积。ToT 在 24 点游戏上把 GPT-4 的成功率从 4% 提升到 74%，但 LATS 论文也明确指出搜索成本高于 ReAct；rStar-Math 通过搜索生成数百万数学解并自演化，但依赖代码验证器与大量算力。本主题的目标不是记住几个缩写，而是建立一套可计算、可诊断的搜索观：给定任务、模型、验证器与预算，判断该不该搜索、怎么搜索、价值信号是否可信、何时停止。

学完本主题，你应能：

1. 写出 MCTS 的选择、扩展、模拟、回传四阶段，推导 UCT 探索项与回传更新，并解释 AlphaZero 如何用策略/价值网络替代 rollout。
2. 设计一个 Tree of Thoughts 式的搜索：选择思考粒度、候选数、评估器与 BFS/DFS 策略，并计算调用与 token 开销。
3. 解释 LATS 如何把 Thought 与 Action 轨迹放进 MCTS，环境反馈与反思如何进入价值回传，以及搜索与基线的盈亏平衡条件。
4. 诊断 LLM 作为策略与价值函数时的偏差、校准与预算失配问题，区分提示式自评、语义熵探针、过程偏好模型与外部验证器。
5. 说明 rStar 的推理时互推理验证，以及 rStar-Math 与 Agent Q 如何把搜索轨迹转成学习信号，评估验证器质量、分布偏移、奖励黑客与训练摊销。

## 知识树：五个单元的分工

本主题按“搜索发动机 → 思维树 → 语言 Agent 树搜索 → 策略/价值角色 → 学习型搜索”组织五个单元。前三个单元逐步把搜索从棋类搬到文本思考、再搬到真实工具动作；第四个单元横跨前三者，专门拆解“LLM 当策略、LLM 当价值”的质量与预算问题；第五个单元把搜索从推理时算法推进为数据发生器与学习闭环。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [蒙特卡洛树搜索基础](unit:agt.found.search.mcts) | MCTS 如何用模拟分配计算？UCT 与 AlphaZero 的网络如何工作？ | 通用 MCTS 机制、UCT 推导、LLM rollout 难点；不展开 ToT/LATS 细节 |
| 2 | [Tree of Thoughts：思维作为搜索节点](unit:agt.found.search.tot) | 如何把中间思考当节点、生成候选、评估与 BFS/DFS 剪枝？ | 思维树、LLM 自评与外部规则、调用账本；通用 BFS/DFS 细节见核心单元 |
| 3 | [LATS：语言 Agent 树搜索](unit:agt.found.search.lats) | 如何在 Thought/Action 轨迹上做 MCTS，并用环境反馈与反思？ | 动作轨迹、环境反馈、反思、成本盈亏平衡；不展开训练算法 |
| 4 | [LLM 作为策略与价值函数](unit:agt.found.search.llm-as-value) | 策略如何采样？价值如何评分/比较？偏差如何校准？预算如何匹配？ | 温度与多样性、ECE、选择收益、语义熵探针、PPM 概述；不重复树算法 |
| 5 | [学习型价值模型与自演化搜索](unit:agt.found.search.learned-search) | 搜索如何生成训练数据、训练策略与价值模型？风险是什么？ | rStar、rStar-Math、Agent Q 的机制与边界；RL 算法与训练基础设施归核心 RL |

单元 1 是入口，单元 2 在 1 的“价值与回溯”基础上把节点换成文本思考，单元 3 再把节点扩展为真实动作与观测；单元 4 横跨 1–3，解释为什么同一个 LLM 既生成又打分会有系统性风险；单元 5 依赖 1–4 的搜索与价值概念，区分 rStar 的推理时验证与 rStar-Math、Agent Q 的参数更新。建议按 1→2→3→4→5 阅读，读完 4 后回看 2、3 的评估设计，读完 5 后回看 1 的 AlphaZero 自对弈闭环。

<figure class="theory-figure">
<svg viewBox="0 0 760 190" role="img" aria-labelledby="search-map-title search-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="search-map-title">搜索与树搜索五个单元的结构</title>
<desc id="search-map-desc">从左到右是 MCTS 基础、Tree of Thoughts、LATS、LLM 作为策略与价值函数、学习型价值模型与自演化搜索。前四个单元共同支撑推理时搜索，第五个单元把搜索转成训练信号；箭头表示概念依赖。</desc>
<defs><marker id="search-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="26" width="132" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="49" font-weight="700">1 MCTS 基础</text>
<text x="16" y="66" font-size="9" fill="#586779">四阶段 · UCT</text>
<text x="16" y="80" font-size="9" fill="#586779">AlphaZero 网络</text>
<rect x="152" y="26" width="132" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="162" y="49" font-weight="700">2 Tree of Thoughts</text>
<text x="162" y="66" font-size="9" fill="#586779">思维节点 · 自评</text>
<text x="162" y="80" font-size="9" fill="#586779">BFS/DFS 剪枝回溯</text>
<rect x="298" y="26" width="132" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="308" y="49" font-weight="700">3 LATS</text>
<text x="308" y="66" font-size="9" fill="#586779">Thought/Action 轨迹</text>
<text x="308" y="80" font-size="9" fill="#586779">环境反馈 · 反思</text>
<rect x="444" y="26" width="140" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="454" y="49" font-weight="700">4 策略与价值</text>
<text x="454" y="66" font-size="9" fill="#586779">采样温度 · 校准</text>
<text x="454" y="80" font-size="9" fill="#586779">预算 · 选择收益</text>
<rect x="608" y="26" width="146" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="618" y="49" font-weight="700">5 学习型搜索</text>
<text x="618" y="66" font-size="9" fill="#586779">PPM · 步级 DPO</text>
<text x="618" y="80" font-size="9" fill="#586779">自演化与摊销</text>
<rect x="6" y="132" width="578" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="148" font-size="10" fill="#586779">推理时搜索：生成、评估、回溯、选择候选路径</text>
<rect x="608" y="132" width="146" height="24" rx="7" fill="#f3f0fa" stroke="#c5d0da"/>
<text x="616" y="148" font-size="8" fill="#586779">训练信号：轨迹、偏好对、价值模型</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#search-map-arr)">
<path d="M138 59 H150"/><path d="M284 59 H296"/><path d="M430 59 H442"/><path d="M584 59 H606"/>
</g>
</svg>
<figcaption>图 1：五个单元从 MCTS 基础、Tree of Thoughts 与 LATS 到策略价值函数和学习型搜索；前四者支撑推理时搜索，第五个单元把搜索输出转为训练信号。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题位于“方法分化”与“前沿探索”两个阶段：当 ReAct 与 CoT 证明 LLM 可以作为推理与行动内核后，研究开始追问“能否像棋类搜索一样，在多个候选路径上分配计算”。完整脉络可分四波。

**第一波：棋类搜索与自对弈（2017–2018）。** AlphaZero（[AlphaZero](source:alphazero-2017)，预印本，期刊版 Science 2018）用策略与价值网络替代随机 rollout，靠 MCTS 访问分布与终局结果自举训练，在只给规则、从随机对弈开始的条件下达到超人水平。它确立了“搜索产生更好的策略目标、网络反过来改善搜索”的闭环，也把三个前提写得非常清楚：规则明确、可无限重置、算力充足。

**第二波：提示式思维树（2023）。** Tree of Thoughts（[Tree of Thoughts](source:tot-2023)，同行评议，NeurIPS 2023）把中间思考当作搜索节点，用 LLM 生成候选、自评状态，并以 BFS/DFS 剪枝与回溯；它在 24 点、创意写作与迷你填字格上展示了“先探索再定稿”的收益，同时把评估器可靠性、组合开销与 best-of-$n$ 采样的比较问题推到台前。

**第三波：语言 Agent 树搜索（2023–2024）。** LATS（[LATS](source:lats-2023)，同行评议，ICML 2024）把 MCTS 引入语言 Agent：节点是原输入、动作序列与观测序列，策略与价值由 LLM 扮演，终止回报来自环境，失败后生成反思并注入下一次尝试。它统一了推理、行动与规划，也明确承认计算成本高于 ReAct 与 Reflexion；论文不同版本对 HumanEval 的报告值略有差异（v1 与 v2 摘要均为 94.4%，v3 摘要为 92.7%），提示引用时必须标注版本与配置。

**第四波：学习型价值模型与自演化搜索（2024–2025）。** rStar（[rStar](source:rstar-2024)，预印本，2024）用互推理自对弈与 MCTS 提升小模型推理，强调不微调、不使用更强模型；rStar-Math（[rStar-Math](source:rstar-math-2025)，预印本，2025）用代码增强 MCTS 生成轨迹、训练过程偏好模型并四轮自演化；Agent Q（[Agent Q](source:agent-q-2024)，预印本，2024）用引导式 MCTS、自批评与节点级 DPO 把搜索轨迹转成策略更新。这一波把搜索从“推理时的临时算力”变成“训练时的数据与价值信号来源”，也把验证器质量、分布偏移、奖励黑客与训练摊销变成核心问题。

演进不是“树搜索取代链式推理”。在相同 token 预算下，隐式长思维链、自洽采样、best-of-$n$ 与显式树搜索各有胜负；搜索的收益取决于任务是否需要前瞻与回溯、价值信号是否可靠、以及成本能否被任务价值覆盖。这个主题与 [任务分解与规划](topic:agt.found.planning) 相邻：规划决定“要做什么”，搜索决定“在多个候选计划/动作中选哪条”；与 [采样、搜索与自洽](topic:core.reasoning.search) 的分工是：核心主题讲模型内的采样、自洽与预算分配，本主题讲 Agent 如何把思考、行动与环境反馈组织成搜索树。

## 先修、关联与岗位路线

硬先修是 [采样、搜索与自洽](topic:core.reasoning.search)（采样、自洽、best-of-$n$ 与预算）与 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)（树、图搜索、复杂度）。建议先读 [思维树与前瞻搜索](unit:core.reasoning.search.tree) 了解通用树搜索，再读本主题；如果只关心采样与预算，可参考 [Best-of-N 与验证器重排序](unit:core.reasoning.search.best-of-n) 与 [搜索预算与计算最优分配](unit:core.reasoning.search.budget)。

关联与边界：任务分解、PDDL、Plan-and-Execute 与重规划归 [任务分解与规划](topic:agt.found.planning)；思维链、Self-Ask 与 ReAct 交错归 [Agent 推理](topic:agt.found.reasoning)；反思、自我修正与元认知归 [反思、自我修正与元认知](topic:agt.found.reflection)；校准、弃答与风险决策归 [决策理论、不确定性与风险](topic:agt.found.decision)；错误累积、循环、上下文退化与评估口径归 [失败模式、可靠性与理论边界](topic:agt.found.limits)；训练算法、rollout 基础设施与奖励服务归 [强化学习与大模型强化学习](topic:core.rl.agentic)；控制循环、工具、权限与恢复归 [Agent Harness](branch:agt.harness)（特别是 [Agent Loop 与状态机](topic:agt.harness.loop) 与 [持久化、幂等与故障恢复](topic:agt.harness.recovery)）；模型内化的推理与 test-time scaling 归 [推理能力与 Test-Time Scaling](topic:core.reasoning.tts)。

岗位路径上，本主题是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）核心阶段“多步任务、RAG 与决策”的一部分，是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）进阶“反思、搜索与决策理论”的内容，也是 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）理解世界模型与搜索的基础。它不要求你训练大模型，但要求你能读论文配置、算 token 账、判断价值信号是否可信。

## 学习路线与学习成果

**路线 A（首次系统学习）：** 按 1→2→3→4→5 阅读。先用 [蒙特卡洛树搜索基础](unit:agt.found.search.mcts) 建立四阶段、UCT 与 AlphaZero 的骨架；再用 [Tree of Thoughts：思维作为搜索节点](unit:agt.found.search.tot) 学会把思考变成节点、计算调用账本与评估保留概率；接着用 [LATS：语言 Agent 树搜索](unit:agt.found.search.lats) 理解动作轨迹、环境反馈、反思与盈亏平衡；然后用 [LLM 作为策略与价值函数](unit:agt.found.search.llm-as-value) 拆解采样、评分、校准与预算；最后用 [学习型价值模型与自演化搜索](unit:agt.found.search.learned-search) 把搜索接到训练与数据闭环。

**路线 B（线上诊断）：** 搜索太贵 → 查 [LATS：语言 Agent 树搜索](unit:agt.found.search.lats) 的盈亏平衡与 [LLM 作为策略与价值函数](unit:agt.found.search.llm-as-value) 的预算匹配；搜索选了错误分支 → 查评估器（自评偏差、外部规则、验证器）与 [Tree of Thoughts：思维作为搜索节点](unit:agt.found.search.tot) 的保留概率；工具反馈不可靠或环境不可重置 → 查 [LATS：语言 Agent 树搜索](unit:agt.found.search.lats) 与 [Agent Loop 与状态机](topic:agt.harness.loop)；搜索数据训练后效果不稳 → 查 [学习型价值模型与自演化搜索](unit:agt.found.search.learned-search) 的验证器、分布偏移与奖励黑客；长程任务失败 → 查 [失败模式、可靠性与理论边界](topic:agt.found.limits)。

**路线 C（研究复现）：** 对每篇论文追问：搜索节点是什么、价值信号从哪里来、验证器是什么、基线是否在相同 token 预算下、是否报告成本/延迟/失败率、数字对应哪个 arXiv 版本、任务与评测集是否可能被污染。尤其注意把 rStar 的推理时自对弈与 rStar-Math、Agent Q 的训练闭环分开，不把预印本自报的最佳结果当作普适结论。

可观察成果：① 能写出 MCTS/UCT 与 ToT/LATS 的伪代码并手算调用、token 与保留概率；② 能给定任务与预算，选择是否搜索、搜索多宽多深、用什么评估器与停止条件；③ 能设计价值校准与外部验证方案，识别自评偏差、位置偏差与奖励黑客；④ 能解释搜索如何产生训练数据，并估算数据产出、训练摊销与部署成本。

## 研究前沿与开放问题

当前前沿集中在四组带条件的问题：

1. **搜索与隐式推理的预算竞争。** ToT 与 LATS 用显式树搜索换正确率，但长思维链模型把更多推理内化到单次生成；在相同 token 预算下，显式搜索何时优于隐式长链、自洽采样或 best-of-$n$，仍缺少统一评测。ToT（[Tree of Thoughts](source:tot-2023)，同行评议，NeurIPS 2023）与 LATS（[LATS](source:lats-2023)，同行评议，ICML 2024）提供了任务级证据，但任务、模型与预算差异大，不能直接横比。
2. **价值信号的学习化。** 从提示式自评到过程偏好模型（PPM），再到用搜索数据/自演化训练价值模型，核心问题是能否用更便宜、更稳定的模型替代昂贵的 rollout 与提示评估。rStar-Math（[rStar-Math](source:rstar-math-2025)，预印本，2025）在数学任务上给出正面证据，但依赖代码验证器；开放域任务没有这种验证器时，PPM 是否会学成“迎合验证器”或过拟合搜索分布，仍有争议。
3. **搜索作为学习闭环。** rStar（[rStar](source:rstar-2024)，预印本，2024）用互推理与 MCTS 自对弈提升小模型推理；Agent Q（[Agent Q](source:agent-q-2024)，预印本，2024）用 MCTS、自批评与步级 DPO 更新 Web Agent；rStar-Math 做多轮自演化。争议包括：搜索数据是否真的比强模型蒸馏更有效、验证器盲区如何检测、训练与评测是否共享污染、以及搜索成本能否被部署量摊销。
4. **校准、安全与成本。** LLM 自评偏差、语义熵探针、外部验证与成本感知评估仍在发展；搜索系统需要同时报告成功率、token/延迟、失败类型与分布外表现。开放问题包括：如何校准价值函数并检测同源相关误差？如何在不可重置环境中安全搜索？如何防止搜索对学习型价值模型的奖励黑客？如何定义可复现的“搜索收益”指标？

## 单元阅读顺序与检查方式

1. [蒙特卡洛树搜索基础](unit:agt.found.search.mcts)：写四阶段伪代码，推导 UCT 探索项，手算 UCT 与回传，解释 AlphaZero 与 LLM rollout 的差别。
2. [Tree of Thoughts：思维作为搜索节点](unit:agt.found.search.tot)：写 BFS/DFS 流程，手算候选数、调用数、token 与保留概率，比较 CoT、CoT-SC 与 ToT 的成本。
3. [LATS：语言 Agent 树搜索](unit:agt.found.search.lats)：说明节点、UCT、评估、回传、反思与环境反馈，手算每成功任务成本与盈亏平衡成功率。
4. [LLM 作为策略与价值函数](unit:agt.found.search.llm-as-value)：计算 ECE、选择收益、温度概率与 pass@k，解释自评偏差、校准与语义熵探针的边界。
5. [学习型价值模型与自演化搜索](unit:agt.found.search.learned-search)：区分 rStar、rStar-Math 与 Agent Q，推导复合误差，手算数据产出与训练摊销。

检查方式：给定一个任务（如网页订票、代码修复或数学推理）与预算（token、延迟、失败代价），能否在十分钟内回答：该不该用搜索？搜索节点是什么？价值信号从哪里来、如何校准？搜索多宽多深？何时停止？如果搜索产出用于训练，验证器是什么、如何防止奖励黑客、多少任务量能摊销训练成本？完成标准是能独立复算五个单元的手算示例，并对论文数字写出模型、任务、预算与证据类型的条件说明。

## 参考资料

- [AlphaZero](source:alphazero-2017)：预印本（期刊版 Science 2018）；MCTS 与策略/价值网络、自对弈训练，本主题搜索闭环的起点。
- [Tree of Thoughts](source:tot-2023)：同行评议（NeurIPS 2023）；把思考当作搜索节点，LLM 自评与 BFS/DFS，提供推理搜索与成本证据。
- [LATS](source:lats-2023)：同行评议（ICML 2024）；把 MCTS 引入语言 Agent，统一推理、行动与规划，加入环境反馈与反思。
- [rStar](source:rstar-2024)：预印本（2024）；互推理与 MCTS 自对弈，小模型推理，强调不微调。
- [rStar-Math](source:rstar-math-2025)：预印本（2025）；代码增强 MCTS 与过程偏好模型的自演化数学推理。
- [Agent Q](source:agent-q-2024)：预印本（2024）；引导式 MCTS、自批评与节点级 DPO，把搜索轨迹转为策略更新。
