---
uid: app.rag.agentic
kind: topic
title: Agentic RAG
description: 从一次性检索走向自主检索闭环：串联推理-检索循环、多跳分解、强化学习搜索与多代理编排，给出机制推导、手算预算、对比表与选型边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

固定管线 RAG 查询一次、拼接一次、生成一次，在措辞接近证据、证据集中时便宜有效；但第一轮没找到答案却知道还缺什么时不会补查，多跳问题无法用上一轮实体构造下一轮查询，检索轮数也无法自适应。Agentic RAG 把检索改成模型在推理中可调用的动作：决定是否查、查什么、继续查还是作答，必要时分解多跳、维护证据、用 RL 内化策略，甚至让多角色分工。收益是按证据缺口动态行动；代价是步数与成本不确定、错误跨轮累积、多代理协调与调试困难。本模块回答：给定问题复杂度、延迟/成本预算与可验证性要求，如何组织检索的决策与控制，哪些能力值得交给自主循环、RL 策略或多代理。

学完本模块，你应能：

1. 设计单代理循环与停止条件，手算成功率、期望轮数、token 成本与硬预算约束。
2. 解释多跳查询依赖与桥接实体，设计 IRCoT 式迭代检索、动态查询与证据账本。
3. 说明 Search-R1、Search-o1、R1-Searcher、DeepResearcher 的路线、奖励与环境条件。
4. 比较多代理与单代理/模块化 RAG 的延迟、成本、失败传播与可追溯性，识别常见误区。

## 知识树：四个单元的分工

四个单元沿控制权递进：外部规则 → 证据状态 → 策略参数 → 多角色协作，是同一设计空间里自主性与训练介入递增的四层，不是互斥产品。

| 顺序 | 知识单元 | 核心问题与产出 | 不负责 |
| --- | --- | --- | --- |
| 1 | [推理-检索循环与工具调用](unit:app.rag.agentic.loop) | 何时再查、何时停？ReAct 交替、成功概率、预算、重复检测、工具/观察格式 | 多跳分解、RL、多代理 |
| 2 | [多跳分解与迭代检索](unit:app.rag.agentic.multihop) | 依赖如何拆、证据如何追？IRCoT、槽位与桥接实体、证据账本、级联误差 | 循环停止实现、RL 奖励、多代理 |
| 3 | [搜索策略学习与强化学习](unit:app.rag.agentic.learning) | 能否用奖励训练搜索？结果奖励与成本塑形、组内优势、可复现环境与防作弊缓存 | PPO/GRPO 通用推导、多代理 |
| 4 | [多代理与检索编排](unit:app.rag.agentic.orchestration) | 多角色如何协作？角色契约、并行延迟与 token、共享账本、失败传播与启用判据 | 通用多代理拓扑/协议、规划理论 |

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="ag-map-title ag-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ag-map-title">Agentic RAG 四个单元</title>
<desc id="ag-map-desc">从左到右为推理-检索循环、多跳分解、搜索策略学习、多代理编排，箭头表示递进。</desc>
<defs><marker id="ag-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="38" width="160" height="68" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="62" font-weight="700">1 推理-检索循环</text><text x="20" y="84" font-size="10.5" fill="#586779">ReAct · 停止 · 预算</text>
<rect x="184" y="38" width="160" height="68" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="196" y="62" font-weight="700">2 多跳分解</text><text x="196" y="84" font-size="10.5" fill="#586779">IRCoT · 实体 · 账本</text>
<rect x="360" y="38" width="160" height="68" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="372" y="62" font-weight="700">3 搜索策略学习</text><text x="372" y="84" font-size="10.5" fill="#586779">RL 奖励 · 环境</text>
<rect x="536" y="38" width="176" height="68" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="548" y="62" font-weight="700">4 多代理编排</text><text x="548" y="84" font-size="10.5" fill="#586779">规划 · 检索 · 综合</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#ag-arrow)"><path d="M170 74 H182"/><path d="M346 74 H358"/><path d="M522 74 H534"/></g>
</svg>
<figcaption>图 1：四个单元由单代理循环递进到多跳分解、搜索策略学习与多代理编排。</figcaption>
</figure>

边界：通用 Agent 循环与协议归 [Agent Loop 与状态机](topic:agt.harness.loop)、[任务分解与规划](topic:agt.found.planning)、[工具协议与互操作](topic:agt.harness.protocols)；模块化/自适应 RAG 归 [RAG 架构演进](topic:app.rag.arch)。

## 在技术演进主线中的位置

这条线起于“边想边查”的提示工程：[ReAct](source:react-2022)（同行评议，ICLR 2023）交错思考、动作与观察，在 HotpotQA、FEVER 上验证检索更新推理；[IRCoT](source:ircot-2022)（同行评议，ACL 2023）用链式思考的中间句作下一轮查询，把检索与推理交替用于多跳。2024–2025 年三条线并行：多跳基准 [MultiHop-RAG](source:multihop-rag-2024)（同行评议，COLM 2024）暴露固定管线的跨文档缺口；搜索策略学习包括 [Search-R1](source:search-r1-2025)（COLM 2025，结果奖励 RL）、[Search-o1](source:search-o1-2025)（EMNLP 2025，不训练的推理期搜索）、[R1-Searcher](source:r1-searcher-2025)（预印本，结果监督 RL）与 [DeepResearcher](source:deepresearcher-2025)（EMNLP 2025，真实网页 RL）；[Agentic RAG 综述](source:agentic-rag-survey-2025)（预印本，2025）整理单/多代理与纠正式设计空间，[Building effective agents](source:anthropic-agents-2024)（工程博客，2024）区分 workflow 与 agent。这对应 [信息检索与 RAG 演进主线](story:app.rag) 从固定管线走向自主检索的阶段；上述搜索策略工作覆盖 RL 与非 RL 路线，配置与奖励口径差异大，不能直接横比。

## 先修、关联与岗位路线

硬先修是 [从提示到工作流](topic:app.prompt.workflow) 与 [RAG 架构演进](topic:app.rag.arch)，建议先掌握 [检索任务、倒排索引与查询模型](unit:app.rag.ir.foundations) 与 [检索指标：hit@k、recall 与 nDCG](unit:app.rag.eval.retrieval)，以区分检索失败与生成失败。关联主题：[LLM Agent 架构范式](topic:agt.found.llm)、[检索与 RAG 评估](topic:app.rag.eval)、[证据核验、引用与幻觉](topic:app.rag.grounded)、[上下文工程](topic:app.prompt.context) 与 [生产化与治理](topic:app.rag.production)。

岗位路线：[RAG 与搜索算法工程师](path:rag-search)、[LLM 应用工程师](path:llm-app)、[Agent 应用工程师](path:agent-app) 与 [强化学习工程师](path:rl) 分别涉及多跳检索评估、循环成本取舍、工具与编排落地、搜索策略训练。边界上，通用 Agent 循环/规划归 [Agent Loop 与状态机](topic:agt.harness.loop) 与 [任务分解与规划](topic:agt.found.planning)，MCP/工具协议归 [工具协议与互操作](topic:agt.harness.protocols)，模块化/自适应 RAG 归 [RAG 架构演进](topic:app.rag.arch)；本模块只处理“检索作为动作”的循环、分解、策略学习与编排。方向导航见 [信息检索与 RAG](branch:app.rag)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读，每单元手算一例：四轮成功率与硬预算、三跳重试与上下文成本、奖励分解与最优搜索次数、四路并行延迟与失败概率；区分论文配置与本模块演示假设。

**路线 B（线上诊断与选型）**：循环重复查询或不收敛，回第 1 单元查停止条件与预算口径；多跳漏证据，回第 2 单元查分解、桥接实体与账本；RL 策略换检索器退化，回第 3 单元查奖励、环境与缓存；多代理又慢又贵或综合漏引，回第 4 单元核算并行延迟、摘要/回读与失败传播，必要时退回单代理或 workflow。

**路线 C（研究/前沿）**：精读 ReAct、IRCoT、MultiHop-RAG 与 2025 年搜索策略论文（含预印本），核对模型、检索器、语料、top-$k$、奖励与评测集，把增益拆成“查询、证据、训练信号还是环境泄漏”。

可观察成果：① 给定问题、语料与 SLO，写出循环状态、停止条件与 token/延迟预算，手算可行轮数与成功率；② 为多跳查询设计分解与证据账本并指出级联与回溯点；③ 解释四种搜索策略工作的差别，设计奖励与防作弊环境；④ 判断何时单代理/模块化/多代理，并用成功率、延迟、token 与引用正确率验收。

## 研究前沿与开放问题

前沿集中在四条线。**搜索策略学习**：Search-R1（COLM 2025）、R1-Searcher（预印本）与 DeepResearcher（EMNLP 2025）用 RL 内化搜索决策，Search-o1（EMNLP 2025）用不训练的推理期按需搜索与 Reason-in-Documents 精炼文档；争议在开放问答/引用忠实性的可验证奖励、真实环境训练的可复现与成本、策略对检索器/索引变化的鲁棒性。**多跳证据追踪**：MultiHop-RAG（同行评议，COLM 2024）显示多跳缺口，IRCoT 与迭代检索是提示式代表；问题包括中间跳召回评估、动态/冲突来源的账本维护与拒答。**多代理编排**：Agentic RAG 综述（预印本，2025）与 Anthropic 工程指南（2024）给出分类与原则，但缺少与单代理/模块化 RAG 在同等预算下的公平对比，过程指标、权限隔离与跨代理注入传播仍待研究。**评测与治理**：[RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）与 [RAGTruth](source:ragtruth-2024)（同行评议，ACL 2024）提供细粒度诊断与幻觉标注，可检查综合器与批评者；评估框架归 [检索与 RAG 评估](topic:app.rag.eval)，生产成本、缓存、权限与投毒治理归 [生产化与治理](topic:app.rag.production)。

开放问题：延迟/成本预算下自主循环相对模块化/自适应 RAG 的收益边界；开放式多跳任务的可验证奖励；轨迹级效率评估；检索环境可复现、无答案泄漏与提示注入防护；共享账本的并发一致性、删除与权限传播。

## 单元阅读顺序与检查方式

1. [推理-检索循环与工具调用](unit:app.rag.agentic.loop)：理解 ReAct 交替、成功率链与停止条件；复算“期望成本 3,976 vs 硬预算 5,000 只允许 2 轮”，设计重复检测与观察截断。
2. [多跳分解与迭代检索](unit:app.rag.agentic.multihop)：理解查询依赖、桥接实体、IRCoT 与证据账本；复算重试曲线、上下文 token 与级联概率。
3. [搜索策略学习与强化学习](unit:app.rag.agentic.learning)：理解结果奖励、成本惩罚与组内优势；复算轨迹奖励、优势与最优搜索次数，说明防作弊环境与 token 掩码。
4. [多代理与检索编排](unit:app.rag.agentic.orchestration)：比较多代理与共享账本；复算并行延迟、摘要/回读、失败概率，给出启用判据与验收指标。

检查方式：给定知识库、问题类型、延迟与 token 预算，能否在十分钟内画出检索流程、写出停止条件与证据记录 schema、手算成功率和成本，并指出至少三个失效场景与回退方案？完成标准是能独立复算四个单元的手算示例、说清数字假设与口径，并把问题正确归类到本模块或相邻的 [RAG 架构演进](topic:app.rag.arch)、[Agent Loop 与状态机](topic:agt.harness.loop)、[工具协议与互操作](topic:agt.harness.protocols) 边界。
