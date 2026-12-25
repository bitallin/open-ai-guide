---
uid: agt.found.memory
kind: topic
title: 记忆机制
description: 把 Agent 记忆拆成类型与分层、向量检索、写入与反思、遗忘与冲突、经验与工作流复用五条线，回答跨步骤与跨会话如何保存、检索、压缩、治理并复用经验。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个只靠当前上下文的 Agent，在会话结束、窗口淘汰或一次摘要之后就会“失忆”：用户上周定的预算上限、上次失败的工具调用、三个月前的偏好，都不会自动保留。把历史全部拼进提示，会被窗口与成本卡住；把所有经历原样塞进向量库，又会被重复、过时与冲突条目淹没。**记忆机制要解决的不是“存不存”，而是“什么值得存、存在哪一层、何时写入、怎样检索、何时遗忘、如何复用”。**

本模块位于 Agent 基础方向（[Agent 基础、推理、规划与决策](branch:agt.found)）的“记忆与状态”位置，向上承接 [LLM Agent 架构范式](topic:agt.found.llm) 中的 profile/memory/planning/action 四模块与 [CoALA 认知架构](unit:agt.found.llm.cognitive-arch)，向下连接决策、反思与失败边界。它讨论的是**认知与系统机制**：记忆类型与容量、检索打分、写入与反思、冲突与遗忘、经验复用；产品侧的用户状态、隐私与评估治理归 [记忆与用户状态](topic:app.product.memory)，运行时窗口压缩与工件生命周期归 [上下文管理、压缩与工件](topic:agt.harness.context)，向量索引结构归 [向量索引与近似最近邻](topic:app.rag.ann)。

学完本模块，你应能：

1. 用容量账本与四类记忆划分（工作、情景、语义、程序性）判断一项信息该放在哪一层、为何不能只靠长上下文。
2. 推导并手算记忆流三因子打分、时间衰减半衰期、检索覆盖率与噪声稀释、十万条记忆的存储与扫描成本。
3. 设计包含触发、抽取、摘要、反思、去重、时间戳与来源追踪的写入流程，并判断摘要何时回本。
4. 对衰减淘汰、冲突消解、双时间有效期、删除传播与记忆中毒给出机制、公式与治理方案。
5. 区分 ExpeL 洞见、AWM 工作流与 Voyager 技能库，用期望收益门槛、Wilson 区间与 MemoryAgentBench 四能力评估经验复用。

## 知识树：五个单元的分工

五个单元按“类型 → 检索 → 写入 → 遗忘 → 经验”递进，但并非单向流水线：遗忘与冲突会反过来影响检索与写入，经验复用建立在前四者之上。每个单元只讲自己的一段，不重复相邻单元的推导与算例。

| 顺序 | 知识单元 | 回答的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [短期、长期、情景与语义记忆](unit:agt.found.memory.types) | 记忆有哪些类型？工作记忆为何受限？情景、语义、程序性记忆如何读写？ | 容量账本、递归摘要稳态与信息衰减、四类记忆对比；不展开检索与写入算法 |
| 2 | [向量记忆与检索式记忆](unit:agt.found.memory.vector-store) | 如何编码、存储、检索记忆？三因子打分与 MemGPT 分层如何工作？ | 余弦/内积、记忆流打分与半衰期、覆盖率/噪声、MemGPT 虚拟上下文、图/时序与混合检索；不展开写入与冲突策略 |
| 3 | [记忆写入、摘要与反思](unit:agt.found.memory.reflect-write) | 何时写、写什么、如何压缩与反思？抽取、去重、时间戳与来源追踪怎么做？ | 写入触发、摘要摊销与回本、反思回写、A-MEM 链接、Zep/MemOS 组织；不展开遗忘与经验归纳 |
| 4 | [遗忘、冲突与记忆管理](unit:agt.found.memory.forgetting) | 如何衰减淘汰、消解冲突、处理双时间、删除与防中毒？ | 半衰期与容量配额、贝叶斯冲突判断、双时间查询、删除传播、中毒放大阈值；不重复写入管线 |
| 5 | [经验记忆与工作流复用](unit:agt.found.memory.experience) | 洞见、工作流、技能如何生成与复用？何时值得复用、如何评测？ | ExpeL/AWM/Voyager、收益门槛、Wilson 区间、坏经验传播、MemoryAgentBench 四能力；不重复反思循环 |

<figure class="theory-figure">
<svg viewBox="0 0 760 170" role="img" aria-labelledby="mem-map-title mem-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="mem-map-title">记忆机制主题的五个知识单元</title>
<desc id="mem-map-desc">从左到右依次是记忆类型与分层、向量记忆与检索、写入摘要与反思、遗忘冲突与管理、经验与工作流复用；前四个单元为第五个单元提供类型、检索、写入与治理基础，遗忘单元有一条反馈箭头指回检索与写入。</desc>
<defs><marker id="mem-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="28" width="136" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="54" font-weight="700">1 类型与分层</text><text x="14" y="72" font-size="9" fill="#586779">工作 · 情景 · 语义 · 程序性</text>
<rect x="156" y="28" width="136" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="166" y="54" font-weight="700">2 向量与检索</text><text x="166" y="72" font-size="9" fill="#586779">打分 · 半衰期 · 分层</text>
<rect x="308" y="28" width="136" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="318" y="54" font-weight="700">3 写入与反思</text><text x="318" y="72" font-size="9" fill="#586779">触发 · 摘要 · 链接</text>
<rect x="460" y="28" width="136" height="62" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/><text x="470" y="54" font-weight="700">4 遗忘与冲突</text><text x="470" y="72" font-size="9" fill="#586779">双时间 · 删除 · 防中毒</text>
<rect x="612" y="28" width="144" height="62" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="622" y="54" font-weight="700">5 经验与复用</text><text x="622" y="72" font-size="9" fill="#586779">洞见 · 工作流 · 技能</text>
<rect x="156" y="128" width="440" height="24" rx="7" fill="#f6f8fb" stroke="#c5d0da"/><text x="170" y="144" font-size="9" fill="#586779">反馈：遗忘与冲突更新检索权重与写入策略；经验复用依赖前四层的质量与边界</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#mem-map-arr)">
<path d="M140 59 H154"/><path d="M292 59 H306"/><path d="M444 59 H458"/><path d="M596 59 H610"/>
<path d="M528 90 V118 H374 V128"/>
</g>
</svg>
<figcaption>图 1：五个单元从记忆类型与检索，到写入反思、遗忘冲突与经验复用；遗忘与冲突通过反馈影响前两层，经验复用依赖前四层。</figcaption>
</figure>

依赖关系上，单元 1 是入口，单元 2 依赖类型与容量账本，单元 3 依赖检索与编码，单元 4 同时依赖写入（来源追踪）与检索（旧条目如何被带回），单元 5 依赖前四者（程序性记忆、写入与验证、冲突与淘汰、检索与评测）。建议按 1→2→3→4→5 阅读；若只做线上诊断，可直接跳到对应单元，但需先掌握单元 1 的类型与单元 2 的检索边界。

## 在技术演进主线中的位置

在 [Agent 基础演进主线](story:agt.found) 中，记忆从“把历史拼进提示”走到“分层上下文 + 结构化存储 + 能力评测”：

- **上下文拼接期**：早期 Agent 把最近若干轮对话直接放进提示，记忆等同于窗口内容；瓶颈是窗口、成本与截断丢失，且跨会话无法保留。
- **分层与记忆流（2023）**：MemGPT（[MemGPT](source:memgpt-2023)，预印本，2023）用主上下文与外部 recall/archival storage 的换入换出管理长历史；Generative Agents（[Generative Agents](source:generative-agents)，同行评议，UIST 2023）提出记忆流、三因子检索与周期性反思，把“经历—检索—反思—再写入”变成可运行机制。
- **结构化与经验化（2024–2025）**：A-MEM（[A-MEM](source:a-mem-2025)，同行评议，NeurIPS 2025）用 Zettelkasten 式链接与动态演化组织笔记；ExpeL（[ExpeL](source:expel-2023)，同行评议，AAAI 2024）与 AWM（[AWM](source:awm-2024)，同行评议，ICML 2025；arXiv 2024）把轨迹提炼成洞见与工作流；Mem0（[Mem0](source:mem0-2025)，同行评议，ECAI 2025）与 Zep（[Zep](source:zep-2025)，预印本，2025）分别推进生产级抽取/更新与时序知识图谱；MemOS（[MemOS](source:memos-2025)，预印本，2025）把记忆当作可调度系统资源。
- **评测拆维（2024–2025）**：LoCoMo（[LoCoMo](source:locomo-2024)，同行评议，ACL 2024）用超长对话评估长期记忆；LongMemEval（[LongMemEval](source:longmemeval-2024)，同行评议，ICLR 2025）拆出信息抽取、多会话推理、时间推理、知识更新与弃答；MemoryAgentBench（[MemoryAgentBench](source:memoryagentbench-2025)，预印本，2025）把准确检索、测试时学习、长程理解与选择性遗忘列为独立能力（其中 FactConsolidation 冲突消解任务属于选择性遗忘维度）。

这条线的核心变化是：**从“能不能存”转向“存得对不对、取得准不准、用得该不该”**。记忆不再是一个向量库，而是类型分层、写入策略、检索打分、冲突治理与经验验证的组合；评测也从存储量/命中率转向端到端长期对话与多能力维度。

## 先修、关联与岗位路线

硬先修是 [LLM Agent 架构范式](topic:agt.found.llm) 与 [CoALA 认知架构](unit:agt.found.llm.cognitive-arch)：需要知道 Agent 的 profile、memory、planning、action 分工，以及工作/情景/语义/程序性记忆在认知架构中的位置。相关主题分工如下：

- 产品侧的用户状态、长期记忆写入与删除、隐私与评估归 [记忆与用户状态](topic:app.product.memory)；
- 向量索引、ANN 参数与召回-延迟权衡归 [向量索引与近似最近邻](topic:app.rag.ann)，双塔训练与嵌入模型归 [稠密检索与表示](topic:app.rag.dense)；
- 运行时上下文压缩、工件与交接归 [上下文管理、压缩与工件](topic:agt.harness.context)；
- 反思、自我修正与跨任务迁移归 [反思、自我修正与元认知](topic:agt.found.reflection)（其中 [经验与反思迁移](unit:agt.found.reflection.experience) 与本主题单元 5 相邻，本主题侧重经验表示、验证与复用决策）；
- 上下文退化、错误累积与长程可靠性归 [失败模式、可靠性与理论边界](topic:agt.found.limits)。

岗位路径上，本主题是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的“进阶 · 记忆与知识组织”、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的“核心阶段 · 规划、记忆与工具调用”、**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）的“核心阶段 · 领域 Harness 与委派”以及 **具身智能算法工程师**（[具身智能算法工程师](path:embodied)）的“核心阶段 · 系统、评估与安全”的共同基础。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。单元 1 先建立类型与容量账本；单元 2 学检索打分、半衰期与 MemGPT 分层；单元 3 学写入触发、摘要摊销与反思链接；单元 4 学遗忘、冲突、双时间与删除/防中毒；单元 5 学经验表示、复用门槛与评测维度。每读完一个单元，先复算其手算示例，再看该单元“误区”是否解释了自己见过的故障。

**路线 B（线上诊断）**：用户约束被忘记 → 查单元 1 的工作记忆预算与单元 3 的写入触发；检索到旧地址/旧偏好 → 查单元 2 的时间与相似度、单元 4 的冲突与双时间；记忆库重复膨胀 → 查单元 3 的去重与单元 4 的淘汰；经验跨任务误用 → 查单元 5 的适用性、验证与收益门槛；删除不彻底或回答被恶意内容带偏 → 查单元 4 的删除传播与中毒放大。

**路线 C（研究/架构）**：精读 MemGPT、Generative Agents、A-MEM、ExpeL、AWM、Voyager、Mem0、Zep、MemOS 与 LongMemEval/LoCoMo/MemoryAgentBench，逐项核对模型、历史长度、经验库规模、top-$k$、验证器、裁判与成本口径，不直接横比论文数字。

可观察成果：① 能独立写出并复算容量、摘要稳态、半衰期、检索覆盖率、存储/扫描与删除残留的账本；② 能设计带触发、抽取、去重、双时间戳、来源追踪与冲突规则的写入流程；③ 能对“检索到却答错”“旧事实覆盖新事实”“经验迁移失败”给出可检验诊断；④ 能用 MemoryAgentBench 四能力与长期对话基准设计记忆评估，并报告成本与边界。

## 研究前沿与开放问题

2024–2026 年的前沿集中在四组张力，证据类型需分开看：

1. **检索准确 vs 长期回答准确**：LongMemEval（同行评议，ICLR 2025）与 LoCoMo（同行评议，ACL 2024）表明，长历史与检索命中并不自动带来正确回答，时间推理、知识更新与弃答仍是瓶颈；MemoryAgentBench（预印本，2025）进一步把测试时学习与选择性遗忘独立出来。开放问题：如何把端到端误差分解为检索、时间、更新与生成四段并分别优化。
2. **向量 vs 图/时序/系统化记忆**：Zep（预印本，2025）用时序知识图谱与双时间处理事实有效期，Mem0（同行评议，ECAI 2025）推进抽取/更新管线，MemOS（预印本，2025）把记忆当作可调度资源，A-MEM（同行评议，NeurIPS 2025）用链接与演化组织笔记。争议：图记忆是否在真实规模与成本下优于向量检索、系统层调度能否带来可复现收益，仍缺独立复现与统一基准。
3. **写入与反思的可控性**：Generative Agents（同行评议，UIST 2023）证明反思回写可行，但反思错误会自我强化；A-MEM 的动态更新与 Zep 的失效更新带来版本与冲突问题。开放问题：学习写入触发策略、验证反思、建立写入质量基准，以及来源追踪与删除传播的跨系统一致性。
4. **经验复用与安全**：ExpeL（同行评议，AAAI 2024）、AWM（同行评议，ICML 2025）与 Voyager（预印本，2023）展示洞见、工作流与可验证技能库的收益；但任务分布变化、坏经验传播、代码技能副作用与记忆中毒（恶意内容写入后被反复检索放大）仍是开放风险。开放问题：如何学习“何时复用/何时回退”、如何在没有可靠验证器时验证经验、如何评测测试时学习与选择性遗忘。

这些问题与 [反思、自我修正与元认知](topic:agt.found.reflection)（反思可靠性与迁移）、[失败模式、可靠性与理论边界](topic:agt.found.limits)（上下文退化与错误累积）以及 [记忆与用户状态](topic:app.product.memory)（隐私、删除与治理）直接交叉；本主题提供机制与推导，不替代这些主题的工程与合规细节。

## 单元阅读顺序与检查方式

1. [短期、长期、情景与语义记忆](unit:agt.found.memory.types)：写出工作记忆预算公式，手算 128k 窗口的 138 轮与递归摘要稳态；能解释为什么情景、语义、程序性记忆不能互相替代。
2. [向量记忆与检索式记忆](unit:agt.found.memory.vector-store)：推导 0.995 逐小时衰减的 138.28 小时半衰期，手算三因子排序、top-k 覆盖率/噪声与 10 万条存储；能说明 MemGPT 的“换页”只是比喻。
3. [记忆写入、摘要与反思](unit:agt.found.memory.reflect-write)：手算批量摘要与逐轮写入成本、复用回本点与去重误合并；能设计带幂等键、时间戳与来源追踪的写入流程。
4. [遗忘、冲突与记忆管理](unit:agt.found.memory.forgetting)：手算 14 天半衰期的保留窗口、容量配额谁先起作用、贝叶斯冲突后验与中毒放大阈值；能回答双时间版本表的四个查询。
5. [经验记忆与工作流复用](unit:agt.found.memory.experience)：手算复用门槛、Wilson 区间与坏技能概率；能用 MemoryAgentBench 四能力设计经验复用评测。

检查方式：给定窗口大小、轮长、压缩比与容量，能否在十分钟内写出预算、稳态、保留窗口与成本账本？给定“检索到了但答错”“旧事实未更新”“经验迁移失败”“删除后仍可检索”，能否定位到具体单元、机制与修复方向？完成标准是能独立复算五个单元的手算示例，并画出从观察到检索、写入、反思、遗忘再到经验复用的闭环。

## 参考资料

- [MemGPT](source:memgpt-2023)：预印本（2023）；把上下文视为内存层次，用函数调用在主上下文与外部存储间换入换出。
- [Generative Agents](source:generative-agents)：同行评议（UIST 2023）；记忆流、三因子检索与周期性反思回写。
- [A-MEM](source:a-mem-2025)：同行评议（NeurIPS 2025）；Zettelkasten 式笔记、动态链接与记忆演化。
- [MemoryAgentBench](source:memoryagentbench-2025)：预印本（2025）；把准确检索、测试时学习、长程理解与选择性遗忘列为独立能力。
- [ExpeL](source:expel-2023)：同行评议（AAAI 2024）；跨任务对比轨迹、抽取自然语言洞见并检索复用。
- [LongMemEval](source:longmemeval-2024)：同行评议（ICLR 2025）；长期交互记忆五维评估，揭示检索与端到端回答的落差。
