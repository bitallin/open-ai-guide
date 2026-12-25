---
uid: agt.harness.loop
kind: topic
title: Agent Loop 与状态机
description: 从一次迭代的输入解析观测回填到显式状态机、副作用边界、预算终止与 CodeAct，建立可审计、可恢复、可终止的 Agent 控制循环设计能力。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

模型 API 一次只返回一段文本，而真实任务要读文件、查数据库、跑测试，并在拿到结果后决定下一步。把单次调用变成任务执行的那层系统就是 **Agent Loop**：读取状态、调用模型、解析动作、执行工具、回填观测、判断终止。它看起来只是一个 `while` 循环，但决定系统能否上线的是四个硬问题：状态放在哪里、动作有没有副作用、钱和步数什么时候花完、模型输出坏了怎么办。没有终止条件的循环会烧尽 token；把重试当默认动作的循环会把一次支付扣成两次；只存在消息堆叠里的进度在崩溃后无法恢复。

本主题用五个单元拆解控制流：一次迭代如何组装输入、解析输出、回填观测与判断终止；如何把隐式消息堆叠改写成显式状态机与检查点；如何为读写、可逆与不可逆动作划出执行边界；如何在步数、token、墙钟与金额四个维度设限并识别无进展循环；如何用可执行代码而不是 JSON 表达动作。学完应能：

1. 写出一次迭代的输入、解析分支、观测结构与终止条件，并手算上下文增长的 token 账本。
2. 为任务定义状态、事件、守卫转移与不变式，解释检查点间隔、事件流与重放如何支持中断续跑。
3. 按副作用类别选择重试、确认、幂等键与回滚/补偿策略，并估算重复写与补偿的成本。
4. 配置四类预算与停止规则，推导重试上限的期望成本、放弃概率与子代理预算分配。
5. 比较 JSON 工具调用、文本动作与 CodeAct，说明沙箱、配额、依赖与审计为何是代码动作的前提。

## 知识树：五个单元的分工

五个单元是同一条控制流的五个切面：单元 1 定义“一轮怎么转”，单元 2 定义“状态怎么记”，单元 3 定义“动作怎么落地”，单元 4 定义“什么时候停”，单元 5 定义“动作用什么语言写”。

| 顺序 | 知识单元 | 回答的问题 | 不覆盖的边界 |
| --- | --- | --- | --- |
| 1 | [observe-think-act 循环](unit:agt.harness.loop.cycle) | 一次迭代的输入、解析、观测回填与终止判断是什么？ | 状态机建模、副作用分类、预算策略、代码动作 |
| 2 | [状态机与显式状态](unit:agt.harness.loop.state-machine) | 如何用状态、事件、守卫与检查点让过程可审计、可恢复？ | 工具协议、权限策略、检查点存储实现 |
| 3 | [副作用与工具执行边界](unit:agt.harness.loop.side-effects) | 读与写、可逆与不可逆动作如何分类、隔离、记录与补偿？ | 沙箱原语、审批界面、幂等存储的集群实现 |
| 4 | [预算、步数与终止控制](unit:agt.harness.loop.budget-control) | 四类预算如何设限、检测无进展并优雅收尾？ | 评估指标口径、多代理调度、上下文压缩算法 |
| 5 | [代码作为行动（CodeAct）](unit:agt.harness.loop.code-action) | 为什么用可执行代码表达动作？沙箱与错误处理如何配套？ | 工具 schema 设计、解释器实现、沙箱引擎细节 |

单元 1 是入口；单元 2 把隐式循环变成可检查的状态机；单元 3 与单元 4 分别处理动作的后果与成本；单元 5 改变动作表示，但复用单元 1 的循环、单元 3 的副作用边界与单元 4 的预算。建议按 1→2→3→4→5 阅读，读完 3 后回看 2 的未决动作边界，读完 5 后回看 1 的解析分支。

<figure class="theory-figure">
<svg viewBox="0 0 720 92" role="img" aria-labelledby="loop-map-title loop-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="loop-map-title">Agent Loop 与状态机五个单元</title>
<desc id="loop-map-desc">从左到右是循环、状态机、副作用、预算与 CodeAct 五个单元。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="16" width="132" height="58" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="16" y="40" font-weight="700">1 循环</text><text x="16" y="58" font-size="9" fill="#586779">输入 · 解析 · 观测 · 终止</text>
<rect x="150" y="16" width="132" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="160" y="40" font-weight="700">2 状态机</text><text x="160" y="58" font-size="9" fill="#586779">状态 · 守卫 · 检查点</text>
<rect x="294" y="16" width="132" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="304" y="40" font-weight="700">3 副作用</text><text x="304" y="58" font-size="9" fill="#586779">分类 · 幂等 · 回滚</text>
<rect x="438" y="16" width="132" height="58" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="448" y="40" font-weight="700">4 预算</text><text x="448" y="58" font-size="9" fill="#586779">步数 · token · 时间 · 费用</text>
<rect x="582" y="16" width="132" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="592" y="40" font-weight="700">5 CodeAct</text><text x="592" y="58" font-size="9" fill="#586779">代码动作 · 沙箱</text>
</g>
</svg>
<figcaption>图 1：五个单元从循环到状态机、副作用、预算与 CodeAct，构成控制流的五个切面。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，本主题横跨全部阶段。**问题背景**是模型单轮输出文本而真实任务需要外部动作，原始工具调用只把输出解析为函数请求；**理论基础**由 ReAct（[ReAct](source:react-2022)，同行评议，ICLR 2023）的推理—行动交错、Toolformer（[Toolformer](source:toolformer-2023)，同行评议，NeurIPS 2023）的自监督工具学习与函数调用 schema 提供；**早期方法**是 prompt 串联的自主循环与手写函数注册，工作流框架开始显式化状态与分支；**核心瓶颈**出现在长任务中——上下文溢出、工具错误、进程崩溃与不可逆副作用无法靠更强模型消除；**技术突破**阶段，长任务 harness 用进度文件、上下文交接与终态验证把长程执行变成工程问题；**方法分化**出持久化执行、安全边界、专用 Agent 与子代理隔离四条路线，本主题的状态机、副作用与预算正是共同地基；**当前主流**是事件循环或状态机、按需工具目录、压缩、审批、检查点与验证器的组合；**前沿探索**把动作表示推进到可执行代码，并把活锁与停止规则作为独立对象。主线不是“循环越复杂越好”，而是把不确定性从模型输出搬到 harness 的显式机制里：状态显式化、副作用可分类、预算可终止、动作可审计。

## 先修、关联与岗位路线

硬先修是 [Agent 定义、类型与历史](topic:agt.found.concepts)、[LLM Agent 架构范式](topic:agt.found.llm) 与 [监督微调](topic:core.posttrain.sft)。本主题不重复 ReAct 的交错理论（见 [推理-行动交错范式](unit:agt.found.llm.react-paradigm)）或四模块划分（见 [感知-规划-行动-反思循环](unit:agt.found.llm.perceive-think-act)），只讨论模型之外的运行时控制。

关联分工：延迟与计费归 [模型推理服务](topic:sys.inf.serving)；检查点、幂等键与未决动作对账归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；上下文预算与压缩归 [上下文管理、压缩与工件](topic:agt.harness.context)；工具 schema 与解析归 [工具定义与函数调用](topic:agt.harness.tools)；审批与最小权限归 [权限、审批与安全边界](topic:agt.harness.permissions)；评估与成本观测归 [Harness 评估与可观测性](topic:agt.harness.eval)；实时语音与深度研究循环分别见 [实时语音与全双工 Agent](topic:agt.harness.realtime) 与 [深度研究 Agent](topic:agt.harness.research)。

岗位路线上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）“循环与工具契约”的核心、**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）“规划、记忆与工具调用”的必修；**LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）用它把工作流升级为可控循环；**Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）为它提供持久化、取消与预算接口；**具身智能算法工程师**（[具身智能算法工程师](path:embodied)）把它作为高层控制与安全停机的先修。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读，并用同一道题“修复仓库里的失败测试”贯穿：单元 1 写一轮迭代与 token 账本；单元 2 画状态、事件与守卫表；单元 3 给读文件、改文件、推分支、发通知四类动作分类；单元 4 配置四类预算与停止规则；单元 5 判断哪些步骤该用 JSON、哪些该用代码块。**路线 B（线上诊断）**：停不下来 → 查预算与无进展检测；同一写操作重复执行 → 查副作用与幂等键；审批后仍执行了不该执行的动作 → 查状态机守卫；工具返回很长或解析失败 → 查循环的观测回填；多步数据变换又慢又贵 → 查 CodeAct 的回合数。**路线 C（设计评审）**：逐项核对状态表、转移守卫、动作分类、预算向量、停止原因、日志字段与沙箱配额，任何一项缺失都写成可复现的失败场景。

可观察成果对应三个能力目标：① 能写出循环与显式状态机，定义合法转移与终止条件，说明检查点、事件流与人工中断如何支持恢复与审计；② 能解析工具调用或代码动作并回填含错误的观测，为读写与不可逆动作设计操作 ID、日志与回滚/补偿路径；③ 能为四类预算分别设限，检测重复动作、状态哈希不变或连续失败，在接近预算时触发摘要、降级或人工确认，并在终止时输出可交付结果与未完成说明。

## 研究前沿与开放问题

**动作表示**：[CodeAct](source:codeact-2024)（同行评议，ICML 2024）把可执行 Python 代码作为统一动作空间，在 API-Bank 与新基准上评测 17 个 LLM，报告相对 JSON/文本动作最高 20% 的成功率提升；[Code as Agent Harness](source:code-as-harness-2026)（预印本，2026）把代码视作推理、行动、环境建模与执行验证的载体，并把终态成功之外的评估、不完整反馈下的验证与安全关键动作的人工监督列为开放挑战。**终止与活锁**：[Livelock in the Agent Harness](source:livelock-2026)（预印本，已被 IEEE TPS 2026 接收，2026）把“委派诱导的活锁”形式化：外部通道把完成检查的阈值卡在够不着的位置，就能让 Agent 在验证循环里耗尽预算；论文在 5 个开源 LLM、URL 工具与 RAG 两种通道下报告，对抗性委派把合并活跃性失败率从 4.60% 抬到 41.79%，控制器强制执行验收阈值时合并 AILD 超过 70%；在 URL 通道的强制配置下，单纯预算上限无效、提前中止仍有 5.0%–20.0% 残留。**学习式停止**：[DeepResearcher](source:deepresearcher-2025)（同行评议，EMNLP 2025）在真实网页搜索环境中端到端训练深度研究 Agent，报告相对提示工程基线最高 28.9 分、相对 RAG 式 RL Agent 最高 7.2 分的提升；数字依赖搜索 API、模型与任务集。**持久化执行**：[LangGraph 文档](source:langgraph-docs)（官方文档，2026）与 [Temporal 文档](source:temporal-docs)（官方文档，2025）分别用图/通道/检查点与工作流历史/确定性重放表达可恢复控制流，但处理非确定性模型调用的方式仍不统一。

开放问题：缺少跨 harness 统一的状态与事件 schema；无进展检测多依赖启发式，缺少可校准的边际信息增益度量；随机模型调用如何在不重放模型的前提下确定性重放；工具 schema 尚未普遍声明幂等性与副作用类别；评估偏重终态成功率，缺少成本归一化后的可靠性口径（见 [Harness 评估与可观测性](topic:agt.harness.eval)）。

## 单元阅读顺序与检查方式

1. [observe-think-act 循环](unit:agt.harness.loop.cycle)：写出一次迭代的输入与输出解析分支，手算 20 步与 40 步的 token 账本。
2. [状态机与显式状态](unit:agt.harness.loop.state-machine)：画出状态—事件—守卫表，证明审批不变式，手算检查点间隔与恢复重放成本。
3. [副作用与工具执行边界](unit:agt.harness.loop.side-effects)：给四类工具分类，推导重试重复写概率并手算 10,000 次操作的重复数。
4. [预算、步数与终止控制](unit:agt.harness.loop.budget-control)：配置四类预算，手算重试上限的期望成本与放弃概率、30 步预算账本与子代理分配。
5. [代码作为行动（CodeAct）](unit:agt.harness.loop.code-action)：手算 JSON 十次调用与一个代码块的回合/成本差，说明沙箱复用与写操作审批边界。

检查方式：给定一个任务与工具集，能否在十分钟内写出状态表与合法转移、动作的副作用分类与确认/幂等/补偿策略、四类预算与停止规则、循环的输入解析观测终止分支，并给出至少一个可复算的成本或概率数字？若只能回答“加个 max_steps”或“用 try/except”，说明尚未掌握本主题。完成标准是五个单元的手算示例都能独立复算，且能指出每个设计选择在什么条件下失效。
