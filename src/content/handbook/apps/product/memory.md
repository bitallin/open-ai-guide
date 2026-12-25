---
uid: app.product.memory
kind: topic
title: 记忆与用户状态
description: "把应用记忆拆成短期会话状态、长期抽取检索、情节反思与评估治理四条线，回答跨轮次、跨会话保持偏好与状态时如何写入、召回、更新、遗忘并满足隐私与删除要求。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个看似简单的需求——“让助手记得我”——会同时撞上四堵墙：窗口放不下长历史，摘要又可能丢失或改写约束；跨会话偏好需要写入外部存储并适时召回；一次成功经历能否沉淀为经验，取决于它是否可靠、可归因；用户要求查看、纠正、删除数据时，事实已散布在主表、索引、摘要、链接与缓存里。只加向量库只能解决“存起来”，解决不了**记什么、何时忘、会不会记错、删除是否彻底**。

本模块把记忆视为受预算、一致性与治理约束的**用户状态系统**。学完本模块，你应能：① 为短期会话做 token 预算、状态机与多端合并，判断何时压缩、丢什么；② 设计长期记忆的写入、抽取–更新–召回、冲突消解与时效打分，并估算存储与成本；③ 解释情节记忆、反思与工作流复用的迁移收益，并设置归因、隔离、淘汰与验证；④ 用 LongMemEval 类基准与补充探针评估召回、更新、过时抑制、拒绝回答、删除传播、隐私与投毒。

## 知识树：四个单元的分工

四个单元按“会话内状态 → 跨会话存储 → 经验复用 → 评估治理”递进，各有独立产出。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [短期会话与上下文状态](unit:app.product.memory.short) | 窗口放什么？何时压缩？多端怎么合并？ | 预算账、状态机、递归摘要、冲突显式化 |
| 2 | [长期记忆的写入、抽取与检索](unit:app.product.memory.longterm) | 记什么、怎么写、怎么找、何时忘？ | 写入价值、抽取更新、有效期与冲突、存储与召回 |
| 3 | [情节记忆、反思与经验复用](unit:app.product.memory.episodic) | 如何从经历提炼经验并安全复用？ | 三因子检索、反思成本与污染、工作流复用、隔离淘汰 |
| 4 | [记忆评估、隐私与遗忘](unit:app.product.memory.eval) | 怎么证明记得准、删得掉、不泄露？ | LongMemEval 五维、统计检验、删除传播、最小化与投毒 |

<figure class="theory-figure">
<svg viewBox="0 0 700 150" role="img" aria-labelledby="mm-t mm-d" xmlns="http://www.w3.org/2000/svg">
<title id="mm-t">记忆与用户状态主题的四个知识单元</title>
<desc id="mm-d">四个方框依次为短期会话状态、长期写入检索、情节与经验复用、评估与治理，连线表示从会话内预算到长期召回、经验复用与评估治理的递进。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="6" y="40" width="160" height="68" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="78">1 短期会话状态</text>
<rect x="196" y="40" width="160" height="68" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="78">2 长期写入检索</text>
<rect x="386" y="40" width="160" height="68" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="398" y="78">3 情节与经验复用</text>
<rect x="576" y="40" width="156" height="68" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="588" y="78">4 评估与治理</text>
</g>
<path d="M166 74 H188 M356 74 H378 M546 74 H568" stroke="#586779" stroke-width="2" fill="none"/>
</svg>
<figcaption>图 1：四个单元从会话内预算递进到长期召回、经验复用与评估治理。</figcaption>
</figure>

边界：本主题只讲**产品应用层的记忆与用户状态**。认知记忆类型、反思与遗忘理论归 [记忆机制](topic:agt.found.memory)；Agent 运行时预算调度、压缩触发、工件生命周期与会话交接归 [上下文管理、压缩与工件](topic:agt.harness.context)；事件日志、检查点、幂等与恢复归 [状态存储与事件日志](topic:agt.infra.persistence)。检索算法与向量索引归 [RAG 架构演进](topic:app.rag.arch)，通用提示压缩归 [压缩、裁剪与记忆卸载](unit:app.prompt.context.compression)，隐私合规制度归 [隐私、数据最小化与合规](unit:app.product.safety.privacy)。

## 在技术演进主线中的位置

在 [从模型调用到可交付产品](story:app.product) 主线里，记忆从“把历史拼进提示”演化：瓶颈期，长会话让窗口、成本与状态一致性吃紧，记忆膨胀带来隐私与过时；突破期，分层上下文管理、检索增强与结构化状态把“记住多少”变成可管理预算；当前主流把短期状态机、长期检索与评估门禁组合成可运维架构；前沿探索中，Mem0、A-MEM 尝试可扩展与自组织记忆，LongMemEval 以多会话能力评估长期记忆，用户可控记忆与删除传播成为产品要求（[Mem0](source:mem0-2025)，同行评议，ECAI 2025；[LongMemEval](source:longmemeval-2024)，同行评议，ICLR 2025）。它与 [信息检索与 RAG](topic:app.rag.arch) 在召回证据处交叉：RAG 面向外部语料，本主题面向用户状态，共享检索与评测思想，但写入、冲突、删除与隐私责任不同。

## 先修、关联与岗位

硬先修是 [上下文工程](topic:app.prompt.context) 的窗口预算与压缩取舍、[应用架构与路由](topic:app.product.architecture) 的分层与缓存；相关主题包括 [记忆机制](topic:agt.found.memory)、[上下文管理、压缩与工件](topic:agt.harness.context)、[应用评估与质量门禁](topic:app.product.eval) 与 [隐私、数据最小化与合规](unit:app.product.safety.privacy)。岗位上是 [LLM 应用工程师](path:llm-app) 与 [Agent 应用工程师](path:agent-app) 在个性化、长会话与评估阶段的核心能力，也是 [RAG 与搜索算法工程师](path:rag-search) 处理用户侧记忆接口的补充。

## 学习路线与学习成果

**路线 A（首次学习）**：按 1→2→3→4 阅读，完成四次手算——窗口预算与递归摘要稳态、10 万用户存储与抽取盈亏、三因子检索与反思/AWM 命中率、LongMemEval 置信区间与删除传播。**路线 B（线上诊断）**：忘记约束先查短期状态与压缩阈值；答错旧事实先查抽取/冲突与过期过滤；跨任务乱用经验先查作用域与置信门禁；删除投诉先跑探针与缓存失效。**路线 C（研究/架构）**：精读 MemGPT、Generative Agents、Reflexion、AWM、Mem0、A-MEM、MemoryBank 与 LongMemEval，核对模型、基准、历史长度与裁判设置。

可观察成果：① 独立写出短期预算与长期存储/召回账本并复算；② 设计带来源/时间/作用域/置信度的条目与冲突更新；③ 评估反思/工作流复用盈亏与污染并给出隔离/淘汰；④ 设计含删除探针、隐私最小化与投毒测试的门禁。

## 研究前沿与开放问题

**可扩展抽取与自组织记忆。** [Mem0](source:mem0-2025)（同行评议，ECAI 2025）以提取–更新–检索与 ADD/UPDATE/DELETE/NOOP 管理长期记忆，在 LoCoMo 上报告相对 OpenAI 记忆 26% 的 LLM-as-judge 相对提升、图变体约 +2%、相对全上下文 p95 延迟低 91% 与 >90% token 成本节省；[A-MEM](source:a-mem-2025)（同行评议，NeurIPS 2025）用 Zettelkasten 式笔记、动态链接与记忆演化。两者展示从平铺向量走向结构化/演化记忆的方向，但基准与配置依赖强，需独立复现。

**评估、反思与开放问题。** [LongMemEval](source:longmemeval-2024)（同行评议，ICLR 2025）以 500 题、五项能力（抽取、多会话推理、时间推理、知识更新、拒绝回答）与 S/M 历史规模评估，报告相对 oracle 证据 30%–60% 下降，并推动索引/检索/阅读三阶段设计；[Memory Survey](source:memory-survey-2024)（同行评议综述，ACM TOIS 2025）整理记忆来源、形式、操作与评估。反思与经验复用见 [Generative Agents](source:generative-agents)（同行评议，UIST 2023）、[Reflexion](source:reflexion-2023)（同行评议，NeurIPS 2023）与 [AWM](source:awm-2024)（同行评议，ICML 2025），争议在错误经验检测/撤销与跨域共享的迁移/污染权衡。开放问题：删除/更正如何传播到摘要、索引、链接、缓存与备份并形成可验证 SLA；多租户共享的隔离与匿名化边界；投毒与隐私抽取如何纳入常规评估。

## 单元阅读顺序与检查方式

1. [短期会话与上下文状态](unit:app.product.memory.short)：复算预算与递归摘要稳态；给出状态机字段与多端合并；解释硬字段丢失与槽位校验。
2. [长期记忆的写入、抽取与检索](unit:app.product.memory.longterm)：复算存储、抽取盈亏与 Recall/nDCG；设计更新/冲突与时效打分。
3. [情节记忆、反思与经验复用](unit:app.product.memory.episodic)：复算三因子检索、反思复用阈值与 AWM 命中率盈亏；给出置信更新、隔离与淘汰。
4. [记忆评估、隐私与遗忘](unit:app.product.memory.eval)：复算 LongMemEval 置信区间与配对检验、删除传播与探针、存储最小化与投毒概率；设计联合门禁。

检查方式：给定一个跨 60 轮、多端并发、需长期偏好并接受删除请求的应用，能否在十分钟内写出预算与压缩阈值、长期写入/召回策略、经验复用门禁与删除/隐私评估方案，并说明数字的假设与失效条件？能否解释“窗口够大就不用状态管理”“向量相似度就能召回”“删主表就完成删除”“LongMemEval 分数可直接横比”等错误？完成标准是能复算全部手算示例、明确配置与统计口径，并在自有语料与小流量上设计验证。
