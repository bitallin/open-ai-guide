---
uid: agt.found.world
kind: topic
title: 世界模型与环境交互
description: 从基于模型的规划与想象 rollout 出发，解释潜空间与生成式世界模型、环境接口与交互基准，以及 LLM Agent 的隐式环境建模与校准边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个只能在真实环境里“先做再错”的 Agent，会为每次试错付出样本、时间或不可逆副作用的代价；一个只会预测却不会校准的 Agent，又可能在模型里“想得很美”、到真实环境一败涂地。世界模型（world model）试图在两者之间架桥：它是 Agent 对环境动态、状态转移与行动后果的内部预测，让 Agent 在行动前想象多条未来、比较回报、选择动作，或者在模型内部反复排练策略。本主题覆盖这条链路的四个环节：**如何用世界模型规划与想象 rollout**、**世界模型如何在潜空间或视频生成空间中表示环境**、**Agent 通过什么接口观察和作用于环境**、以及 **LLM Agent 如何用隐式模型预测软件与工具环境并用显式预测—观测比对校准它**。

本主题面对的核心矛盾是：**预测越远、越省真实交互，模型误差越容易累积并被策略利用；环境越真实、动作越自由，评测越难复现、防作弊与控成本。** DreamerV3 报告单一配置跨越 150 多个任务并从零开始取得 Minecraft 钻石（[DreamerV3](source:dreamerv3-2023)，预印本，2023），Dreamer 4 报告仅用离线数据在世界模型内部训练出能取得钻石的 Agent（[Dreamer 4](source:dreamer4-2025)，预印本，2025），Genie 从无标注视频学习可控制的生成式交互环境（[Genie](source:genie-2024)，同行评议，ICML 2024），Cosmos 把世界基础模型做成面向物理 AI 的平台（[Cosmos](source:cosmos-2025)，预印本/技术报告，2025）。这些结果令人振奋，但每一个都依赖特定的数据、任务与配置；把它们当作“世界模型已经通用”会掩盖复合误差、动作可控性、物理合理性与评测可信度等根本问题。

学完本主题，你应能：

1. 推导想象 rollout 的复合误差上界与短视野的偏差—误差权衡，说明不确定性惩罚与真实环境校准的作用。
2. 区分 VAE/RSSM 潜空间模型与 Genie/Cosmos 生成式世界模型，解释长程一致性、动作可控性与物理合理性为何仍是主要障碍。
3. 比较 ALFWorld、WebShop、WebArena、OSWorld 与 τ-bench 的观测、动作与评测设计，推导 pass^k 与置信区间，设计可复现、防作弊、控成本的评测流程。
4. 说明 LLM Agent 的隐式环境模型来源、显式预测—观测比对的机制与成本，以及它与视频/物理世界模型的互补关系。

## 知识树：四个单元的分工

四个单元按“用模型 → 造模型 → 接环境 → 建模型”递进，但彼此有明确的边界，不重复推导同一件事。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [基于模型的规划与想象 rollout](unit:agt.found.world.model-rollout) | 世界模型怎样用于规划与策略训练？复合误差为何随 rollout 放大？ | 不展开表示与生成架构、环境接口与 LLM 隐式模型 |
| 2 | [潜空间与生成式世界模型](unit:agt.found.world.latent-generative) | VAE/RSSM、Genie 与 Cosmos 如何表示和生成环境？ | 不重复规划/训练循环、复合误差推导与基准设计 |
| 3 | [环境接口与交互式基准](unit:agt.found.world.env-interface) | 观测、动作与评测接口如何决定 Agent 能力？基准怎样可复现、防作弊、控成本？ | 不展开世界模型训练、生成架构与 LLM 预测比对 |
| 4 | [LLM Agent 的环境建模](unit:agt.found.world.model-based-llm) | LLM 如何预测工具与软件环境？偏差如何触发反思、重规划或澄清？ | 不重复 POMDP 推导、重规划阈值、生成式世界模型架构 |

单元 1 是入口：先建立“模型—规划/训练—误差”的骨架。单元 2 回答模型本身如何被压缩或生成；单元 3 把视角转到 Agent 与环境的契约（观测、动作、重置、评测）；单元 4 回到 LLM Agent，把隐式环境模型与显式预测—观测比对接到单元 1 的预测式规划上。建议按 1→2→3→4 阅读；如果只关心 LLM Agent 的线上可靠性，可先读 1 与 4，再回看 2 与 3 的边界。

<figure class="theory-figure">
<svg viewBox="0 0 760 230" role="img" aria-labelledby="world-map-title world-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="world-map-title">世界模型与环境交互四单元结构</title>
<desc id="world-map-desc">上方是模型与规划：基于模型的规划与想象 rollout、潜空间与生成式世界模型；下方是环境接口与交互式基准、LLM Agent 的环境建模。箭头表示从模型到环境再到 LLM 预测校准的递进关系。</desc>
<defs><marker id="world-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="20" y="16" width="340" height="76" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="34" y="40" font-weight="700">1 基于模型的规划与想象 rollout</text>
<text x="34" y="60" font-size="10" fill="#586779">转移/奖励预测 · MPC · 想象 actor-critic</text>
<text x="34" y="77" font-size="10" fill="#586779">复合误差 · 短视野 · 不确定性惩罚</text>
<rect x="400" y="16" width="340" height="76" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="414" y="40" font-weight="700">2 潜空间与生成式世界模型</text>
<text x="414" y="60" font-size="10" fill="#586779">VAE · MDN-RNN · RSSM · 视频 token</text>
<text x="414" y="77" font-size="10" fill="#586779">Genie · Cosmos · 一致性/可控性/物理</text>
<rect x="20" y="138" width="340" height="76" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="34" y="162" font-weight="700">3 环境接口与交互式基准</text>
<text x="34" y="182" font-size="10" fill="#586779">文本/DOM/截图 · 命令/API/键鼠</text>
<text x="34" y="199" font-size="10" fill="#586779">ALFWorld · WebShop · OSWorld · τ-bench</text>
<rect x="400" y="138" width="340" height="76" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="414" y="162" font-weight="700">4 LLM Agent 的环境建模</text>
<text x="414" y="182" font-size="10" fill="#586779">隐式模型 · 显式预测—观测比对</text>
<text x="414" y="199" font-size="10" fill="#586779">偏差信号 · V-JEPA 2 · Cosmos · Dreamer 4</text>
<path d="M360 54 H396" stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#world-map-arr)"/>
<path d="M190 96 V134" stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#world-map-arr)"/>
<path d="M360 176 H396" stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#world-map-arr)"/>
<path d="M570 96 V134" stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#world-map-arr)"/>
</g>
</svg>
<figcaption>图 1：单元 1 与 2 讨论世界模型的用法与表示，单元 3 定义 Agent 与环境的接口和评测，单元 4 把隐式环境模型、显式预测比对与具身世界模型接回预测式规划。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，本主题属于“学习型世界模型与预测式规划”的一支，承接理性 Agent、强化学习与 POMDP 的决策传统，又回应 LLM Agent 在软件与工具环境中的可靠性需求。可以分四段看：

**第一段：潜空间世界模型的起点（2018）。** Ha 与 Schmidhuber 的 World Models 用 VAE 把赛车画面压缩成 32 维潜变量，用 MDN-RNN 预测下一潜变量，再用 CMA-ES 进化一个小控制器；控制器可以完全在模型生成的“梦境”里训练，再迁回真实环境（[World Models](source:world-models-2018)，同行评议，NeurIPS 2018）。它确立了“压缩—预测—在模型中决策”的基本范式，但训练分阶段、规模小、没有系统的长程一致性评测。

**第二段：想象训练与通用世界模型（2023）。** DreamerV3 把 RSSM 世界模型、奖励/终止预测与想象 actor-critic 组合起来，用单一配置跨越 150 多个任务，并首次从零开始在 Minecraft 取得钻石（[DreamerV3](source:dreamerv3-2023)，预印本，2023）。这一阶段的关键词是“在潜空间想象中训练策略”，而不是只在决策时搜索；复合误差与不确定性惩罚成为核心议题。

**第三段：生成式交互环境与世界基础模型（2024–2025）。** Genie 从无标注互联网视频学习可控制的生成式交互环境，用视频 tokenizer、潜动作模型与自回归动力学把“视频”变成“可行动的世界”（[Genie](source:genie-2024)，同行评议，ICML 2024）；Cosmos 把视频整理、预训练世界基础模型、后训练示例与视频 tokenizer 做成面向物理 AI 的平台（[Cosmos](source:cosmos-2025)，预印本/技术报告，2025）；Dreamer 4 把世界模型扩展到可扩展视频预训练与 transformer 架构，并在世界模型内部训练 Agent，报告仅用离线数据取得 Minecraft 钻石（[Dreamer 4](source:dreamer4-2025)，预印本，2025）；V-JEPA 2 用视频自监督学习预测式表征，并用少于 62 小时机器人视频后训练出零样本抓放规划的动作条件世界模型（[V-JEPA 2](source:vjepa2-2025)，预印本，2025）。这一阶段的关键词是“规模、生成、交互”，但也暴露出长程一致性、动作可控性与物理合理性的瓶颈。

**第四段：交互式基准与 LLM 环境建模（2020–2024）。** 与模型研究并行，环境接口从文本对齐的 ALFWorld（[ALFWorld](source:alfworld-2020)，同行评议，ICLR 2021）、模拟电商 WebShop（[WebShop](source:webshop-2022)，同行评议，NeurIPS 2022）发展到自托管网页 WebArena（[WebArena](source:webarena-2023)，同行评议，ICLR 2024）、真实桌面 OSWorld（[OSWorld](source:osworld-2024)，同行评议，NeurIPS 2024）与用户对话 τ-bench（[τ-bench](source:taubench-2024)，预印本，2024）。这些基准把“Agent 能不能在环境里完成任务”变成可测量的问题，也把可复现、防作弊与成本控制推到台前。与此同时，LLM Agent 在软件与工具环境中大量使用隐式环境模型，显式预测—观测比对成为校准它的实用手段；这与视频/物理世界模型形成互补，而不是替代。

贯穿四段的张力是同一组：**模型的预测能力 vs 误差累积；生成的逼真度 vs 动作可控性与物理正确性；环境的真实性 vs 可复现、防作弊与成本；隐式知识的广度 vs 校准与可验证性。** 后续单元分别在这些张力上展开。

## 先修、关联与岗位路线

硬先修是 [决策理论、不确定性与风险](topic:agt.found.decision)（MDP/POMDP、信念状态、效用与风险）与 [强化学习基础](topic:core.rl.foundations)（策略、价值函数、折扣回报与策略梯度）；理解潜空间与生成式模型还需要 [表示学习与自监督](topic:fnd.ml.representation)、[扩散模型](topic:core.arch.diffusion) 与 [注意力机制](topic:core.arch.attention)。如果只读第 4 单元，建议先看 [推理-行动交错范式](unit:agt.found.llm.react-paradigm) 与 [执行监控、重规划与计划修复](unit:agt.found.planning.replan)。

关联与边界如下：

- **规划与搜索**：[任务分解与规划](topic:agt.found.planning) 讲任务级计划、Plan-and-Execute 与重规划；[搜索与树搜索](topic:agt.found.search) 讲在候选思考/动作上分配预算。本主题讲的是“用环境模型预测后果”，不重复任务分解与树搜索实现；规划失败后的修复策略见 [执行监控、重规划与计划修复](unit:agt.found.planning.replan)。
- **失败模式**：[失败模式、可靠性与理论边界](topic:agt.found.limits) 系统讨论错误累积、循环、目标漂移、工具误用与上下文退化；本主题的复合误差推导是其世界模型版本，二者在边界处互相引用，不重复同一组算例。
- **反思与决策**：[反思、自我修正与元认知](topic:agt.found.reflection) 与 [置信度校准、弃答与选择性行动](unit:agt.found.decision.calibration) 处理“何时修正、何时弃答、如何校准”；本主题第 4 单元只讲“预测—观测偏差如何触发反思/重规划/澄清”，不展开自我修正的完整批判综述与校准度量。
- **Harness 与 Infra**：控制循环、工具 schema、权限、恢复与验证归 [Agent Harness](branch:agt.harness)（特别是 [Agent 循环](topic:agt.harness.loop)、[Computer-Use 与浏览器 Agent](topic:agt.harness.computer)、[权限、审批与安全边界](topic:agt.harness.permissions)、[故障恢复](topic:agt.harness.recovery)、[验证器、测试与反馈](topic:agt.harness.verification)）；沙箱、调度与多租户运行归 [Agent Infrastructure](branch:agt.infra)。本主题给概念、机制与评测口径，不提供工程实现。
- **具身与多模态**：[具身智能](topic:core.mm.embodied) 与 [视频生成](topic:core.mm.video) 分别覆盖具身任务与视频生成模型；本主题只讨论世界模型如何用于预测式规划，以及视频/物理世界模型与 LLM 环境模型的互补。
- **强化学习训练**：策略梯度、PPO/GRPO、Agentic RL 环境与训练基础设施归 [强化学习与大模型强化学习](topic:core.rl.agentic)；本主题讲“为什么在模型里训练、误差如何放大”，不重复训练算法与 rollout 基础设施。

岗位路径上，本主题是 **强化学习工程师**（[强化学习工程师](path:rl)）进阶的“样本效率、搜索与决策”，**多模态算法工程师**（[多模态算法工程师](path:multimodal)）进阶的“具身与世界模型基础”，**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）前沿的“长程任务的验证与环境反馈”，**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）进阶的“反思、搜索与决策理论”，以及 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）核心阶段的“决策、规划与策略学习”。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先在 [基于模型的规划与想象 rollout](unit:agt.found.world.model-rollout) 建立“模型—规划/训练—误差”的骨架，手算复合误差与最优视野；再在 [潜空间与生成式世界模型](unit:agt.found.world.latent-generative) 理解 VAE/RSSM 与 Genie/Cosmos 的表示和生成，比较潜空间与视频生成的权衡；接着在 [环境接口与交互式基准](unit:agt.found.world.env-interface) 学会读基准、算 pass^k 与成本；最后在 [LLM Agent 的环境建模](unit:agt.found.world.model-based-llm) 把隐式模型、显式预测—观测比对与具身世界模型接起来。

**路线 B（线上问题切入）**：如果 Agent 在想象/规划中表现好、真实环境差，先查 [基于模型的规划与想象 rollout](unit:agt.found.world.model-rollout) 的复合误差、模型利用与不确定性校准；如果生成的视频/环境看起来逼真但不可控，查 [潜空间与生成式世界模型](unit:agt.found.world.latent-generative) 的动作条件、潜动作语义与长程一致性；如果基准分数高但部署失败，查 [环境接口与交互式基准](unit:agt.found.world.env-interface) 的观测/动作差异、测试集泄漏与成本口径；如果 LLM Agent 反复重试/重规划，查 [LLM Agent 的环境建模](unit:agt.found.world.model-based-llm) 的预测粒度、偏差诊断与阈值，以及 [执行监控、重规划与计划修复](unit:agt.found.planning.replan) 的计划承诺。

**路线 C（研究复现）**：对每篇世界模型论文追问：观测空间与动作空间是什么？模型在什么数据上训练、是否需要动作标注？rollout 视野、模型规模、集成数量与不确定性惩罚如何设置？评测是任务成功率、生成保真度还是规划误差？是否与真实环境对照？对每个基准追问：任务数、模型版本、提示、工具、步数上限、重复次数、评测脚本版本与成本；把预印本最佳结果当作待验证假设，而不是普适定律。

完成本主题学习后，应形成四类可观察能力：① **推导与算账**——能写出复合误差上界、短视野最优条件、pass^k 与置信区间、预测开销盈亏平衡，并手算数值；② **模型选型**——能在潜空间 RSSM、视频生成世界模型、显式符号状态与 LLM 隐式模型之间，根据任务、数据、算力与风险给出有条件的组合方案；③ **评测设计**——能设计可重置、可复现、防作弊、控成本的交互式评测，并报告 pass^k、成本与失败切片；④ **诊断与校准**——能对“想象好真实差”“画面好不可控”“基准高部署差”“反复重试”给出可检验的原因排序与改进措施。

## 研究前沿与开放问题

前沿集中在四组带条件的竞争，证据类型混合，读数字时要区分同行评议、预印本与技术报告：

1. **可扩展世界模型与想象训练**：DreamerV3（预印本，2023）用单一配置跨 150 多个任务并从零取得 Minecraft 钻石；Dreamer 4（预印本，2025）用视频预训练、shortcut forcing 与 transformer 在世界模型内部训练 Agent，报告仅用离线数据取得钻石。争议：长 rollout 的复合误差、模型利用、动作条件数据稀缺与真实环境校准是否能让“离线想象训练”走向通用；Minecraft 之外的开放任务仍缺乏证据。
2. **生成式交互环境与世界基础模型**：Genie（同行评议，ICML 2024）从无标注视频学习可控制的生成式环境；Cosmos（预印本/技术报告，2025）提供面向物理 AI 的世界基础模型平台；V-JEPA 2（预印本，2025）用视频自监督与少量机器人数据做预测式规划。争议：长程一致性、动作可控性、物理合理性与评测标准；生成式环境能否替代真实环境训练 Agent 尚无定论。
3. **交互式基准与评测可信度**：ALFWorld（ICLR 2021）、WebShop（NeurIPS 2022）、WebArena（ICLR 2024）、OSWorld（NeurIPS 2024）与 τ-bench（预印本，2024）把交互从文本/模拟网页扩展到真实桌面与用户对话。开放问题：模拟与真实环境的迁移差距、模拟用户保真度、pass^k 与成本联合报告、可复现与防作弊如何同时保证、基准污染与饱和。
4. **LLM Agent 的隐式环境模型与校准**：LLM 从预训练语料与上下文获得软件/工具行为知识，但版本漂移、隐藏状态、幻觉与校准差使其预测不可靠；显式预测—观测比对、偏差诊断、反思/重规划/澄清与外部验证器是实用校准手段。开放问题：如何评测“环境建模能力”本身、预测粒度与误报/漏报权衡、如何把 LLM 与符号状态、视频/物理世界模型组合成混合世界模型，以及高风险/不可逆动作的审批与回滚边界。

这些问题在 2026 年仍无统一答案；本主题正文会条件化呈现证据来源，不把单一预印本、厂商博客或单次基准结果写成定论。

## 单元阅读顺序与检查方式

1. [基于模型的规划与想象 rollout](unit:agt.found.world.model-rollout)：写出 MPC 目标与想象 actor-critic 目标；推导 $e_{k+1}\le\epsilon+Le_k$ 与 $H^*$；手算 $\epsilon=0.02$、$L=1.25$ 的 10 步误差与集成惩罚；解释 DreamerV3 与 Dreamer 4 的差别与证据类型。
2. [潜空间与生成式世界模型](unit:agt.found.world.latent-generative)：推导 VAE 的 ELBO；手算 KL、重建项与 MDN 混合似然；比较 World Models、DreamerV3、Genie、Cosmos 的表示/动作/数据；说明长程一致性、动作可控性与物理合理性为何难。
3. [环境接口与交互式基准](unit:agt.found.world.env-interface)：写出 pass^k 定义并推导 Jensen 关系；手算 OSWorld 置信区间与截图 token/VM 成本；比较五个基准的观测、动作与评测；设计重置、防作弊与成本账本。
4. [LLM Agent 的环境建模](unit:agt.found.world.model-based-llm)：列出隐式模型的三个来源与失效条件；用贝叶斯公式手算一次失败如何更新信念；推导错误检测对成功率的改善与预测开销盈亏平衡；说明 V-JEPA 2、Cosmos、Dreamer 4、MineDojo 与 LLM 的互补边界。

检查方式：给定一个世界模型/基准描述，能否在十分钟内写出它的观测与动作空间、预测目标、误差或成本账本、主要失效条件与评测口径？给定“想象中回报高、真实环境差”“生成的视频逼真但不可控”“基准分数高但部署失败”“LLM Agent 反复重试”，能否按“模型/表示 → 接口/基准 → 隐式模型/校准”的顺序给出可检验的诊断？完成标准是能独立复算四个单元的手算示例，并指出每个结论的成立条件与证据类型。
