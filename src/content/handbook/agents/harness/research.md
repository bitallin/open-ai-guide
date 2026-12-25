---
uid: agt.harness.research
kind: topic
title: 深度研究 Agent（Deep Research）
description: 从开放问题的计划、搜索与浏览，到证据表、引用绑定、报告合成与评测训练，建立深度研究 Agent 的长程控制、证据归档与忠实性判断能力。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一次性 RAG 的典型形态是：用户提问，系统检索 top-$k$ 段落，模型据此生成一段回答。它适合答案集中、来源固定、几分钟内可完成的问题；但真实研究任务往往是开放式的：要比较多个对象、追踪一个事实的多跳来源、核对相互冲突的数据、解释原因并给出带引用的长报告。以“比较三家云厂商 2025 年 AI 资本开支并解释差异”为例，答案不在任何单个网页里，需要先拆解子问题，再分别搜索、阅读财报与新闻、抽取数字、发现缺口、补充证据，最后分节写作并逐条绑定引用。整个过程可能持续数十分钟到数小时，消耗数十到数百次工具调用。

把这件事直接交给“长上下文加一次搜索”会同时遇到四类矛盾。第一，**探索是迭代的**：下一轮查什么取决于上一轮读到了什么，固定检索无法覆盖未知来源。第二，**证据必须可回溯**：网页会被修改、搜索结果会变化，如果只把摘要塞进上下文，压缩后就无法回答“这句话来自哪里”。第三，**成本与停止没有天然边界**：搜索 API、网页抓取、模型 token 都按量计费，缺少预算与停止规则就会无限探索。第四，**评测没有唯一答案**：长报告的质量、覆盖、引用忠实性需要 rubric、人工抽检与统计校准，不能只看一个准确率。

本主题把深度研究 Agent 当作一种独立的 harness 形态来拆解：它仍然运行在循环、工具、上下文与验证之上，但多了“开放网络证据”与“长报告引用”这两个约束。学完本主题，你应能：

1. 设计澄清—规划—查询生成—搜索/抓取/阅读—证据抽取—缺口判断—分节综合的循环，并用预算、边际信息增益与覆盖缺口决定何时停止。
2. 组合搜索 API、网页抓取/浏览器与代码工具，处理 JS 页面、登录、限流、去重与缓存，并保存可复核的证据记录。
3. 把分散证据组织为带引用的长报告，维护段落—主张—证据—来源映射，执行引用后验校验与冲突披露。
4. 为深度研究选择正确率、主张支持率、引用精确率/召回率、覆盖与深度等指标，校准 LLM-as-judge，并说明检索环境 RL 的结果/过程奖励与去污染要求。
5. 诊断常见失败：搜索打转、证据丢失、引用不支持、报告越长越空、基准分数被污染或不可比。

## 知识树：四个单元的分工

四个单元按“控制—获取—合成—评估”分工，前一个单元的输出是后一个单元的输入；它们共享同一张证据表与同一份运行账本，但各自只深入一个环节。

| 顺序 | 知识单元 | 回答的问题 | 主要产出 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [计划-搜索-阅读-综合循环](unit:agt.harness.research.loop) | 研究如何分阶段推进？何时继续、何时停止？预算如何记账？ | 研究计划、证据表、覆盖缺口、成本账本 | 不展开网页抓取细节与引用校验；通用循环与预算见 `agt.harness.loop` |
| 2 | [开放网络检索与证据收集](unit:agt.harness.research.browse) | 搜索 API 与浏览器如何互补？查询如何改写与多跳？来源如何甄别？ | 查询集、证据记录、来源质量与冲突标注 | 不展开报告写作；浏览器 GUI 操作归 `agt.harness.computer` |
| 3 | [报告合成、引用与忠实性](unit:agt.harness.research.synthesis) | 如何把证据写成报告并绑定引用？如何剔除不支持引用？ | 大纲、分节草稿、段落—主张—证据映射、校验日志 | 不重复检索与停止规则；RAG 引用生成归 `app.rag.grounded` |
| 4 | [深度研究评测与训练](unit:agt.harness.research.eval) | 没有唯一答案时如何评？如何用 RL 训练？如何防污染？ | 基准选择、指标与置信区间、裁判校准、奖励设计 | 通用 harness 评估归 `agt.harness.eval`；RAG 指标归 `app.rag.eval` |

<figure class="theory-figure">
<svg viewBox="0 0 760 190" role="img" aria-labelledby="research-map-title research-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="research-map-title">深度研究 Agent 四单元与证据流</title>
<desc id="research-map-desc">左起第一单元是计划搜索阅读综合循环，第二单元提供搜索抓取与证据记录，第三单元把证据表合成为带引用的报告，第四单元用基准指标与强化学习评估并反哺训练；证据表是贯穿四者的共享工件。</desc>
<defs><marker id="research-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="28" width="168" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="50">1 计划-搜索-阅读-综合循环</text>
<text x="14" y="68" font-size="9" fill="#586779">子问题 · 查询 · 缺口 · 停止</text>
<text x="14" y="84" font-size="9" fill="#586779">预算账本 · 证据表</text>
<rect x="196" y="28" width="168" height="70" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="206" y="50">2 开放网络检索与证据收集</text>
<text x="206" y="68" font-size="9" fill="#586779">搜索 API · 抓取 · 浏览器</text>
<text x="206" y="84" font-size="9" fill="#586779">来源质量 · 去重 · 限流</text>
<rect x="388" y="28" width="168" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="398" y="50">3 报告合成、引用与忠实性</text>
<text x="398" y="68" font-size="9" fill="#586779">大纲 · 主张 · 引用绑定</text>
<text x="398" y="84" font-size="9" fill="#586779">后验校验 · 冲突披露</text>
<rect x="580" y="28" width="176" height="70" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="590" y="50">4 深度研究评测与训练</text>
<text x="590" y="68" font-size="9" fill="#586779">BrowseComp · DR Bench</text>
<text x="590" y="84" font-size="9" fill="#586779">裁判校准 · RL · 去污染</text>
<rect x="120" y="132" width="520" height="38" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="136" y="156" font-size="10">共享工件：证据表（来源、抓取时间、片段、哈希、支持级别）与运行账本（查询、页面、token、成本、时间）</text>
<path d="M172 63 H196" stroke="#586779" stroke-width="1.4" marker-end="url(#research-arr)"/>
<path d="M364 63 H388" stroke="#586779" stroke-width="1.4" marker-end="url(#research-arr)"/>
<path d="M556 63 H580" stroke="#586779" stroke-width="1.4" marker-end="url(#research-arr)"/>
<path d="M668 98 V120 H380 V132" stroke="#5b4b9a" stroke-width="1.2" fill="none" marker-end="url(#research-arr)"/>
</g>
</svg>
<figcaption>图 1：四个单元按控制、获取、合成、评估分工；证据表与运行账本是贯穿全流程的共享工件。</figcaption>
</figure>

循环单元回答“下一步查什么、何时停、花多少”；浏览单元回答“从哪里拿、拿到的是否可信、如何保存”；合成单元回答“如何把证据变成可核验的报告”；评测单元回答“怎样判断好、怎样训练出更好的策略”。四者不是一次性流水线：评测暴露的失败会回到循环与合成，训练得到的策略又会改变循环中的查询与停止行为。

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，深度研究 Agent 同时位于“当前主流”与“前沿探索”阶段，是 2025–2026 年最活跃的 harness 形态之一。它的前身是三条线的交汇：ReAct 式推理—行动循环、RAG 的检索增强生成，以及推理模型的按需工具调用。2025 年出现一批系统工作：[Deep Research Agents 路线图](source:deep-research-agents-roadmap-2025)（预印本综述，2025）把深度研究 Agent 按规划、工具、记忆与训练方式分类；[Search-o1](source:search-o1-2025)（EMNLP 2025，同行评议）让推理模型在推理链中按需触发检索；[DeepResearcher](source:deepresearcher-2025)（EMNLP 2025，同行评议）在真实网页环境中用强化学习训练多轮搜索与浏览；[WebThinker](source:webthinker-2025)（NeurIPS 2025，同行评议）把搜索、浏览与报告撰写纳入同一推理过程。2025–2026 年，[BrowseComp](source:browsecomp-2025)（预印本，2025）、[DeepResearch Bench](source:deepresearch-bench-2025)（ICLR 2026 Poster，同行评议；arXiv 2025）与 [DeepResearch Bench II](source:deepresearch-bench-ii-2026)（预印本，2026）把评测从短答案事实查找推进到长报告质量、引用与专家 rubric 诊断；[CiteGuard](source:citeguard-2025)（ACL 2026 Main，同行评议；arXiv 2025）则把引用忠实性做成后验校验问题。

这条演进线的核心变化是：从“检索一次、生成一段”转向“在开放网络上持续探索、把证据外置、把主张与来源绑定、最后写成可核验的长报告”。它和一次性 RAG 的边界在于任务时域、证据来源与输出形态；和通用 harness 的边界在于它必须处理不可控的开放网页、无唯一答案的评测，以及引用忠实性。相关演进与争议在 [Harness 评估与可观测性](topic:agt.harness.eval) 与 [检索与 RAG 评估](topic:app.rag.eval) 中也有交叉。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)（循环、显式状态、终止）、[工具定义与函数调用](topic:agt.harness.tools)（工具 schema、参数校验、错误语义）与 [上下文管理、压缩与工件](topic:agt.harness.context)（预算、压缩、外部工件）。如果对检索本身不熟，先补 [信息检索基础](topic:app.rag.ir) 与 [混合检索与查询理解](topic:app.rag.hybrid)；对引用与事实验证不熟，先读 [证据核验、引用与幻觉](topic:app.rag.grounded)。

关联与分工：

- **Agentic RAG**（[Agentic RAG](topic:app.rag.agentic)）：讲检索策略本身——推理—检索循环、多跳分解、搜索策略学习与多代理检索编排；本主题讲把这些策略放进开放网络、长时程、带报告与引用约束的研究 harness，不重复检索器与索引细节。
- **RAG 评估**（[检索与 RAG 评估](topic:app.rag.eval)）：定义 Recall@k、nDCG、忠实度与答案相关；本主题的评测单元只讨论深度研究特有的短答案基准、长报告 rubric、引用精确率/召回率与 RL 训练。
- **Harness 评估**（[Harness 评估与可观测性](topic:agt.harness.eval)）：关注终态成功率、可靠性、轨迹与成本；本主题复用其统计与成本口径，但不重复通用评测基础设施。
- **任务分解与规划**（[任务分解与规划](topic:agt.found.planning)）：提供经典规划、LLM 分解与重规划理论；本主题把计划作为可修订工件，与证据缺口和预算联动。
- **Computer-Use**（[Computer-Use 与浏览器 Agent](topic:agt.harness.computer)）：处理截图、鼠标键盘与视觉定位；本主题的浏览器只用于证据获取与页面阅读，不展开 GUI 动作空间。
- **权限与安全**（[权限、审批与安全边界](topic:agt.harness.permissions)）：网页是不可信输入，可能含提示注入；本主题强调“网页内容只作为证据，不作为指令”，具体攻防与隔离归权限主题。

岗位路线上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）在“领域 Harness 与委派”阶段的核心内容，是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）在深度研究与实时交互 Agent 阶段的进阶，也是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）Agent 化改造与 RAG 应用的能力延伸；搜索与 RAG 工程师可在 [RAG 与搜索算法工程师](path:rag-search) 路径的前沿分组“Agentic 检索与证据”中延伸学习。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读。先在 [计划-搜索-阅读-综合循环](unit:agt.harness.research.loop) 建立“计划—缺口—证据表—预算”的控制骨架；再在 [开放网络检索与证据收集](unit:agt.harness.research.browse) 学习搜索 API、抓取与浏览器、查询改写、来源质量、去重缓存与限流恢复；接着在 [报告合成、引用与忠实性](unit:agt.harness.research.synthesis) 学习大纲、主张分解、引用绑定、CiteGuard 式后验校验、冲突披露与分节写作；最后在 [深度研究评测与训练](unit:agt.harness.research.eval) 学习基准分工、指标、裁判校准、RL 奖励与去污染。

**路线 B（线上诊断）**：报告“有引用但不被支持” → 查 [报告合成、引用与忠实性](unit:agt.harness.research.synthesis) 的主张分解与后验校验；找不到难查事实或只读 snippet → 查 [开放网络检索与证据收集](unit:agt.harness.research.browse) 的查询改写、多跳与持久搜索；搜索次数失控、成本高或上下文爆炸 → 查 [计划-搜索-阅读-综合循环](unit:agt.harness.research.loop) 的停止条件、证据表外置与账本；分数无法比较或疑似污染 → 查 [深度研究评测与训练](unit:agt.harness.research.eval) 的基准分工、置信区间与去污染。

**路线 C（研究复现）**：对每篇来源追问：任务集是什么、搜索环境是实时网页还是快照、模型与 harness 配置、预算与工具调用次数、裁判模型与 rubric、是否报告成本与置信区间、是否做过去污染。不要把预印本的最佳分数当成普适规律。

完成本主题后，应形成四类可观察能力：① 能写出含状态、终止条件与预算账本的深度研究循环；② 能设计证据记录与来源质量标注，处理并行抓取、限流与缓存；③ 能把报告中的每条关键主张绑定到来源片段，并执行后验校验与冲突披露；④ 能为一个深度研究系统选择基准与指标、校准裁判、解释 RL 奖励与污染风险。

## 研究前沿与开放问题

当前前沿集中在四组问题，证据以预印本与基准论文为主，部分为同行评议会议论文。

- **难找事实与持久浏览**：[BrowseComp](source:browsecomp-2025)（预印本/OpenAI 基准，2025）包含 1,266 道难找事实型浏览题，答案短且可验证，强调持久多跳检索与创造性查询；它考的是“找得到”，不直接考长报告质量。后续 WebSailor、WebDancer、Search-R1 等工作（见 [开放网络检索与证据收集](unit:agt.harness.research.browse)）尝试用数据合成与强化学习提升高难网页信息搜寻能力。
- **长报告质量与引用**：[DeepResearch Bench](source:deepresearch-bench-2025)（ICLR 2026 Poster，同行评议；arXiv 2025）评估深度研究报告的质量与事实/引用维度；[DeepResearch Bench II](source:deepresearch-bench-ii-2026)（预印本，2026）进一步从专家报告提取 rubric 做细粒度诊断；[CiteGuard](source:citeguard-2025)（ACL 2026 Main，同行评议；arXiv 2025）用检索增强校验做引用后验检查。争议是：LLM-as-judge 有偏差、rubric 主观、引用数量不等于支持、自动忠实性指标仍不可靠。
- **真实环境 RL 与长程策略**：[DeepResearcher](source:deepresearcher-2025)（EMNLP 2025，同行评议）在真实网页环境中用 RL 训练研究行为；[Tongyi DeepResearch](source:tongyi-deepresearch-2025)（技术报告，2025）报告面向长程信息搜寻的 agentic LLM 训练与系统设计；[WebThinker](source:webthinker-2025)（NeurIPS 2025，同行评议）把搜索、浏览与报告撰写纳入同一推理过程。争议是训练成本、环境非平稳、奖励设计与可复现性。
- **评测可复现性与污染**：开放网页会变、搜索引擎会更新、测试题可能进入训练数据或模型记忆；[Deep Research Agents 路线图](source:deep-research-agents-roadmap-2025)（预印本综述，2025）系统梳理了分类、训练与评测缺口。开放问题包括：动态去污染任务集、时间戳快照、裁判校准与置信区间报告、训练与评测环境一致性，以及“深度研究”与 agentic RAG 的边界。

## 单元阅读顺序与检查方式

1. [计划-搜索-阅读-综合循环](unit:agt.harness.research.loop)：写出六阶段状态机，手算覆盖缺口 $G$、步成本 $C$ 与停止阈值 $\Delta G^*=C/\alpha$，解释证据表外置为何能把 30 步输入从约 195 万 token 降到约 21 万 token。
2. [开放网络检索与证据收集](unit:agt.harness.research.browse)：手算低命中率查询的 $P_n=1-(1-p)^n$、限流并发上限、退避期望延迟、并行尾延迟与 Jaccard 去重，说明 BrowseComp 式任务为何需要持久搜索。
3. [报告合成、引用与忠实性](unit:agt.harness.research.synthesis)：手算引用精确率/召回率与贝叶斯后验校验精度，解释为何“引用存在不等于支持”，并比较一次性、分节与全上下文顺序写作的 token 成本。
4. [深度研究评测与训练](unit:agt.harness.research.eval)：手算正确率的 95% 置信区间、Cohen's kappa、RL 净奖励与污染抬升，说明 BrowseComp、DeepResearch Bench/II 各自测什么、漏什么。

检查方式：给定一个研究任务与预算，能否在十分钟内写出子问题权重、证据表字段、查询改写策略、停止规则与成本账本？给定一份带引用报告，能否抽出一条主张、找到对应证据片段、判断直接/间接/推断支持，并给出剔除或改写的处理？给定一组基准分数，能否指出样本量、裁判、时间戳、搜索环境与污染风险，判断它是否可比？
