---
uid: agt.harness.context
kind: topic
title: 上下文管理、压缩与工件
description: 从有效上下文小于窗口长度这一矛盾出发，组织预算分配、压缩摘要、外部工件、跨窗口交接与缓存布局五个单元，建立有限窗口承载长任务的方法与失效边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

模型每一步只能看到当前上下文里的 token。Harness 不能改模型权重，也不能凭空扩大窗口；它能直接控制的只有一件事：**这一步把哪些内容、以什么顺序、放进窗口**。短任务里这似乎不成问题，但一旦任务延长到几十步、跨多个文件与服务，矛盾就集中爆发：系统提示与工具 schema 先占去固定开销；历史消息与长工具输出迅速填满窗口；检索证据与观测不断追加；即使输入还没超过标称窗口，模型也可能因为位置、干扰与任务复杂度而用不好中间的信息。RULER、NoLiMa 与 Context Rot 等工作显示，**标称窗口长度不等于有效上下文**；Lost in the Middle 则说明，关键信息放在哪里会显著影响利用率。

本主题回答一个核心问题：**当任务需要的 token 远多于一个窗口能容纳、且模型对长输入的利用并不均匀时，harness 如何组织上下文，使任务既能继续又不被噪声、成本和权限风险拖垮？** 五个单元分别处理五个相互衔接的环节：预算与内容选择（放什么、放哪里）、压缩与摘要（放不下时如何缩短）、外部工件与文件系统卸载（把内容移到窗口外并按需回读）、记忆交接与会话接续（跨窗口如何续跑）、上下文布局与缓存效率（稳定前缀如何复用、如何隔离）。它们共同缓解 context rot，但各自解决不同层面的问题：预算决定分配，压缩处理窗口内缩减，工件负责窗口外存储，交接负责跨窗口状态传递，缓存负责重复前缀的计算与成本。

学完本主题，你应能：

1. 为系统指令、工具 schema、历史消息、工具结果与检索证据分配 token 预算，计算固定开销与可运行步数，并用长上下文评测解释有效上下文为何小于窗口长度。
2. 设计压缩触发、结构化摘要、外部日志回溯与滚动摘要，验证关键信息未丢失，并说明压缩策略如何按任务校准。
3. 把长文本、代码与中间产物卸载为可版本化、可审计的工件，以指针与摘要替代全文，计算回读盈亏平衡并落实路径沙箱。
4. 生成交接摘要与持久检查点，在新窗口加载项目约定、核对未决动作并恢复任务；理解多子代理的隔离交接。
5. 把稳定前缀放在前部、动态内容放在后部以复用前缀缓存，估算命中率、成本与 KV 内存，并处理权限隔离、新鲜度与侧信道风险。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的核心问题 | 不覆盖的边界 |
| --- | --- | --- | --- |
| 1 | [上下文预算与内容选择](unit:agt.harness.context.budget) | 每一步放什么、放哪里、预留多少？固定开销与有效上下文如何影响可运行步数？ | 压缩算法、外部工件、缓存布局 |
| 2 | [压缩、摘要与裁剪](unit:agt.harness.context.compaction) | 窗口逼近上限时如何触发压缩、保留哪些字段、如何验证信息未丢失？ | 跨窗口交接、工件版本与权限 |
| 3 | [外部工件与文件系统卸载](unit:agt.harness.context.artifacts) | 如何把长内容与中间产物移出窗口，用指针/摘要按需回读并保留版本审计？ | 窗口内压缩、缓存前缀、沙箱实现 |
| 4 | [记忆交接与会话接续](unit:agt.harness.context.memory-handoff) | 任务跨多个窗口时如何生成交接摘要、保存检查点、恢复并避免重复副作用？ | 窗口内压缩、工件存储实现、幂等实现 |
| 5 | [上下文布局与缓存效率](unit:agt.harness.context.cache) | 如何排列稳定前缀与动态后缀以复用前缀缓存，并处理权限、新鲜度与泄漏风险？ | 压缩策略、KV 引擎实现、响应缓存设计 |

依赖关系是：单元 1 是入口，提供预算账本与“有效上下文”视角；单元 2 与单元 3 是缓解窗口压力的两条路线——单元 2 在窗口内压缩，单元 3 把内容移到窗口外，二者都依赖单元 1 的预算与选择；单元 4 在单元 2 的摘要与单元 3 的工件/版本之上做跨窗口交接与检查点；单元 5 横跨前四者，决定稳定内容如何布局、如何复用与隔离。读单元 2 前先理解单元 1 的触发阈值；读单元 4 前建议先读单元 2、3；单元 5 可在读完 1、2 后读，也可在最后回看。

<figure class="theory-figure">
<svg viewBox="0 0 760 270" role="img" aria-labelledby="context-map-title context-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="context-map-title">上下文管理五单元的分工与关系</title>
<desc id="context-map-desc">第一行从左到右是预算与内容选择、压缩与摘要、外部工件；第二行左侧是缓存与布局，中间是记忆交接与会话接续；箭头表示预算触发压缩、压缩与工件支撑交接、缓存与布局连接到预算和交接。</desc>
<defs><marker id="context-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="20" y="24" width="210" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="32" y="50" font-weight="700">1 预算与内容选择</text>
<text x="32" y="68" font-size="10" fill="#586779">固定开销 · 有效上下文 · 放置</text>
<rect x="275" y="24" width="210" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="287" y="50" font-weight="700">2 压缩与摘要</text>
<text x="287" y="68" font-size="10" fill="#586779">触发 · 结构化摘要 · 验证</text>
<rect x="530" y="24" width="210" height="64" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="542" y="50" font-weight="700">3 外部工件</text>
<text x="542" y="68" font-size="10" fill="#586779">指针 · 版本审计 · 路径沙箱</text>
<rect x="20" y="148" width="210" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="32" y="174" font-weight="700">5 缓存与布局</text>
<text x="32" y="192" font-size="10" fill="#586779">稳定前缀 · 命中率 · 隔离</text>
<rect x="275" y="148" width="210" height="64" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="287" y="174" font-weight="700">4 交接与会话接续</text>
<text x="287" y="192" font-size="10" fill="#586779">handoff · 检查点 · 恢复</text>
<text x="530" y="172" font-size="11" fill="#586779">共同约束</text>
<text x="530" y="190" font-size="10" fill="#586779">窗口上限 · 成本/延迟</text>
<text x="530" y="205" font-size="10" fill="#586779">权限 · 新鲜度 · 可审计</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#context-map-arr)">
<path d="M230 56 H271"/>
<path d="M380 88 V144"/>
<path d="M530 72 H470 V144"/>
<path d="M230 180 H271"/>
<path d="M125 148 V92"/>
</g>
</svg>
<figcaption>图 1：预算与内容选择是入口；压缩在窗口内缩减，工件把内容移到窗口外，二者共同支撑跨窗口交接；缓存与布局横跨稳定前缀的复用、成本与隔离。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，上下文管理经历了从“把对话记录原样追加”到“把上下文当作有限资源来策划”的转变。**早期方法**阶段，Agent 用 prompt 串联与自主循环，上下文基本等于对话历史；任务一长，窗口溢出、关键约束被挤出，系统只能截断或报错。**核心瓶颈**阶段，任务延长到数十分钟、跨多文件与多服务，上下文窗口溢出、上下文退化与长任务中断成为主要瓶颈；仅扩大窗口或增强模型不能消除位置偏置、干扰与成本增长。**技术突破**阶段，上下文工程成为独立课题：MemGPT（[MemGPT](source:memgpt-2023)，2023，预印本）把上下文类比操作系统的内存层级，提出主上下文与外部上下文的分页；Lost in the Middle（[Lost in the Middle](source:lost-middle-2023)，TACL 2024，同行评议；arXiv 2023）揭示位置偏置；RULER（[RULER](source:ruler-2024)，COLM 2024，同行评议）、NoLiMa（[NoLiMa](source:nolima-2025)，ICML 2025，同行评议）与 Context Rot（[Context Rot](source:chroma-context-rot)，Chroma Research，2025，技术报告）把“有效上下文”变成可测量对象；Anthropic 的上下文工程文章（[Effective context engineering for AI agents](source:anthropic-context)，2025，工程博客）强调最小高信号 token、压缩与按需检索，Manus 的生产经验（[Context Engineering for AI Agents](source:manus-context-2025)，2025，工程博客）补充了文件系统记忆与稳定前缀等工程实践；ACON（[ACON](source:acon-2025)，ICML 2026，同行评议；arXiv 2025）进一步基于 Agent 失败分析迭代优化压缩指南；Auditing Prompt Caching（[Auditing Prompt Caching in Language Model APIs](source:auditing-prompt-caching-2025)，ICML 2025，同行评议）则把前缀缓存的隔离与侧信道风险推到台前。长任务方面，Anthropic 的长任务 harness 文章（[Effective harnesses for long-running agents](source:anthropic-long-harness)，2025，工程博客）、LangGraph 的持久化文档（[LangGraph Persistence](source:langgraph-persistence)，2024，官方文档）、Claude Code 的编码实践（[Claude Code: Best practices for agentic coding](source:anthropic-claude-code)，2025，工程博客）与 TheAgentCompany 基准（[TheAgentCompany](source:theagentcompany-paper)，2024，预印本）共同说明：跨窗口交接、检查点与工作区文件是长任务可续跑的基础。

这条演进不是“新方法替代旧方法”，而是分层叠加：更大的窗口降低了溢出频率，但不消除有效上下文、成本与隔离问题；压缩让窗口内状态更紧凑，工件把细节外置，交接把状态跨窗口传递，缓存把稳定前缀的计算复用；四者需要一起设计，否则会互相破坏——例如压缩可能改写稳定前缀导致缓存失效，工件指针可能被压缩掉，交接摘要可能把旧缓存内容当成最新事实。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)（循环、显式状态、预算与终止），尤其是 [observe-think-act 循环](unit:agt.harness.loop.cycle) 与 [预算、步数与终止控制](unit:agt.harness.loop.budget-control)；同时需要 [上下文工程](topic:app.prompt.context) 的提示组织基础与 [KV Cache 与自回归解码](topic:sys.inf.kv) 的窗口/缓存直觉。检索侧的分块与召回归 [文档解析、分块与索引](topic:app.rag.index) 与 [向量索引与近似最近邻](topic:app.rag.ann)；记忆类型与读写归 [Agent 记忆](topic:agt.found.memory)。

关联分工：工具 schema 与按需加载归 [工具定义与函数调用](topic:agt.harness.tools) 与 [工具协议与互操作](topic:agt.harness.protocols)；路径沙箱、权限与注入归 [权限、审批与安全边界](topic:agt.harness.permissions)；检查点、幂等与未决动作归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；子代理隔离归 [子代理与任务委派](topic:agt.harness.subagent)；成本、轨迹与可靠性评估归 [Harness 评估与可观测性](topic:agt.harness.eval)；编码工作区实践归 [Coding Agent](topic:agt.harness.coding)；分支总览见 [Agent Harness](branch:agt.harness)。

岗位路线上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段的“上下文、权限与验证恢复”，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）进阶的 Coding/Computer-Use 应用基础，以及 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）Harness 运行时集成的先修。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读。先建立预算账本与有效上下文（单元 1），再学窗口内压缩与验证（单元 2），然后学工件卸载、版本与路径沙箱（单元 3），接着学跨窗口交接与检查点（单元 4），最后学前缀布局、缓存成本与隔离（单元 5）。**路线 B（线上诊断）**：模型忘记约束 → 查预算与固定块（单元 1）；上下文接近上限、摘要漏信息 → 查触发与字段/校验（单元 2）；长工具输出挤爆窗口 → 查工件卸载与回读（单元 3）；跨窗口后重复劳动或重复副作用 → 查交接摘要、检查点与未决动作（单元 4）；延迟/输入费用高、命中率低或担心跨租户泄漏 → 查布局与隔离（单元 5）。**路线 C（研究复现）**：追问模型/tokenizer、窗口与阈值、摘要字段与压缩器、工件版本与权限、检查点间隔与故障率、缓存折扣与共享策略，核对论文/博客的证据类型与配置。

可观察成果：① 能写出预算约束并手算固定开销、可运行步数、压缩节省、回读盈亏平衡、窗口数与缓存成本；② 能设计带校验的压缩、工件卸载与跨窗口交接流程，并说明与相邻单元/主题的边界；③ 能对“忘记约束”“摘要漏项”“跨窗口重复副作用”“缓存失效/泄漏”等故障给出可检验的诊断与修复；④ 能把上下文成本、延迟、权限与新鲜度放在同一权衡中，而不是只追求窗口利用率或命中率。

## 研究前沿与开放问题

本主题的前沿集中在四组带条件的证据与争议：

- **有效上下文与长上下文评测。** RULER（COLM 2024，同行评议）、NoLiMa（ICML 2025，同行评议）与 Context Rot（Chroma Research，2025，技术报告）显示标称窗口与有效利用率存在差距，退化随长度、干扰与任务类型变化。争议与开放问题：合成任务能否代表真实 Agent 轨迹？统一的有效上下文指标与阈值如何定义？模型侧长上下文训练能在多大程度上消除位置偏置与退化？
- **压缩策略的任务校准。** ACON（ICML 2026，同行评议；arXiv 2025）基于 Agent 失败分析迭代优化长程 Agent 的压缩指南并探索蒸馏；Anthropic（2025，工程博客）与 Manus（2025，工程博客）给出工程实践。开放问题：压缩保真度如何度量？失败分析信号稀疏/有噪声时如何避免过拟合？压缩与检索/工件如何分工？
- **缓存隔离与侧信道。** Auditing Prompt Caching（ICML 2025，同行评议）报告部分 API 存在跨用户缓存共享与基于命中/延迟的前缀推断风险；工程上又需要稳定前缀来降低成本与延迟。争议：隔离强度与命中率如何权衡？权限感知缓存、TTL 与内容新鲜度如何标准化？
- **长任务交接与检查点。** Anthropic 长任务 harness（2025，工程博客）、LangGraph Persistence（2024，官方文档）、Claude Code（2025，工程博客）与 TheAgentCompany（2024，预印本）把跨窗口续跑、进度记录与终态验证推到前台。开放问题：交接摘要的最小充分字段与保真度指标是什么？跨框架的交接/检查点 schema 能否统一？如何保证检查点与外部副作用的一致性？

这些来源的证据类型不同：RULER、NoLiMa、ACON、Auditing Prompt Caching 为同行评议，Context Rot 为技术报告，TheAgentCompany 为预印本，Anthropic/Manus/Claude Code 为工程博客（一手），LangGraph Persistence 为官方文档。引用具体数字时必须同时说明模型、任务、配置与证据类型，不能把单篇结果或工程经验当作普适定律。

## 单元阅读顺序与检查方式

1. [上下文预算与内容选择](unit:agt.harness.context.budget)：写出预算约束，手算 32K 窗口下固定开销、可运行步数与按需加载收益；用位置偏置模型算重排收益；解释 RULER/NoLiMa/Context Rot 的测量对象与边界。
2. [压缩、摘要与裁剪](unit:agt.harness.context.compaction)：列出三类触发与摘要字段；手算 60 步任务的压缩次数、压缩比与节省；用 $q^k$ 算信息保留概率并设计校验与滚动摘要；说明 ACON 的前提与局限。
3. [外部工件与文件系统卸载](unit:agt.harness.context.artifacts)：区分工件/指针/摘要；手算 12K 输出的内联与卸载成本、回读盈亏平衡与缓存对照；设计版本/哈希/审计与路径沙箱；解释编码 Agent 的工作区状态。
4. [记忆交接与会话接续](unit:agt.harness.context.memory-handoff)：列出交接字段与缺失后果；推导 $m^*=\sqrt{2c/p}$ 并手算检查点间隔；计算窗口数、交接压缩与保留概率；设计初始化加载 CLAUDE.md、未决动作对账与子代理显式摘要。
5. [上下文布局与缓存效率](unit:agt.harness.context.cache)：推导块顺序条件并手算；计算缓存成本、命中率与 KV 内存；设计稳定前缀 + 动态后缀 + 分隔标记的布局；说明隔离、侧信道、权限与新鲜度风险。

检查方式：给定窗口、固定开销、工具数量、每步增长与任务步数，能否在十分钟内写出预算账本与压缩/卸载/交接/缓存的手算？给定故障现象（忘记约束、摘要漏项、跨窗口重复副作用、命中率骤降、权限泄漏），能否按“预算 → 压缩 → 工件 → 交接 → 缓存”的顺序定位并给出可验证修复？完成标准是能独立复算五个单元的手算示例，并说清每个结论的假设、证据类型与失效条件；每单元末尾的自测题可用于逐项检查。
