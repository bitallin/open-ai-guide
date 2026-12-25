---
uid: agt.multi.topology.centralized
kind: unit
title: 中心化编排：Orchestrator 与 Worker
description: 从单 Agent 上下文与串行搜索的瓶颈出发，推导 orchestrator-worker 的星型通信、任务契约、上下文账本与单点故障恢复，并给出 token 成本与适用边界。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

当一个研究任务要求同时查清五家公司的董事会成员、供应商与风险事件时，单个 Agent 只能一轮轮串行搜索：每次工具返回都追加到同一上下文，搜索方向一旦选错，后续步骤继续在错误前提上叠加。中心化编排把这类任务交给一个 orchestrator（主代理/调度者），由它拆解目标、把互不依赖的子任务分发给 worker（子代理），再收集摘要、判断是否继续。Anthropic 在 2025 年的工程博客中报告，其研究系统用 Claude Opus 4 作为 lead agent、Claude Sonnet 4 作为 subagent，在内部研究评测上比单 Agent Claude Opus 4 高 90.2%；同一篇文章也给出代价：Agent 任务约消耗聊天 4 倍的 token，多 Agent 系统约 15 倍（[How we built our multi-agent research system](source:anthropic-multiagent)，2025，工程博客，一手经验，非同行评议）。这组数字说明的不是“多 Agent 必然更好”，而是一个需要算账的取舍：并行探索与上下文隔离带来的质量收益，能否覆盖调度、通信与重复调用增加的成本？

本单元回答三个问题：orchestrator 与 worker 之间应传递什么契约，才能让 worker 既不缺信息又不被无关上下文污染？星型拓扑省下了哪些通信，又把哪些成本集中到了中心？当中心节点变慢、上下文溢出或崩溃时，系统如何检查点、重试与替换调度者？学完应能：

1. 写出任务契约的必备字段，解释为什么“只给一句目标”会导致重复劳动与遗漏。
2. 推导星型与全互联拓扑的消息数差异，并说明消息数下降不等于 token 总账下降。
3. 计算 orchestrator 上下文随轮次的增长、溢出点与压缩收益，判断何时需要结构化台账。
4. 推导单点故障下的期望重试步数与检查点收益，设计可恢复的调度流程。
5. 用并行度与串行比例解释中心化编排的加速上限，判断何时应退回单 Agent 或确定性工作流。

## 先修与直觉

先修包括 [任务分解与规划](topic:agt.found.planning) 中的 [LLM 任务分解](unit:agt.found.planning.llm-decompose)（如何把目标拆成可执行子任务）、[Agent Loop 与状态机](topic:agt.harness.loop) 中的循环与终止控制，以及 [子代理与任务委派](topic:agt.harness.subagent) 中的 [上下文隔离](unit:agt.harness.subagent.context-isolation)。本单元不展开具体框架 API，也不讨论子任务之间如何协商价格或优先级（后者归 [规划、协商与冲突解决](topic:agt.multi.coordination)）。

直觉上，中心化编排像一个项目负责人带若干专家：负责人手里有全局计划和验收标准，专家只拿到自己那一块的目标、材料与交付格式；专家完成后交回一页摘要，负责人决定下一步。星型结构避免了专家之间两两开会，因此消息更少、责任更清楚；但负责人必须读得懂所有摘要、记得住未决问题，一旦他请假，项目就停摆。这个直觉有两条边界：第一，如果子任务之间需要共享同一份文件或同一个数据库事务，专家之间的隐式耦合会绕过星型结构，消息少不代表协调简单；第二，如果子任务大多是串行依赖，拆给多个 worker 只会增加交接，不会带来并行加速。

## 定义、符号与假设

**定义（中心化编排）**：系统包含一个 orchestrator $o$ 与 $n$ 个 worker $w_1,\dots,w_n$。$o$ 持有全局目标、计划、预算与验收规则，负责把子任务 $t_i$ 分配给 $w_i$，接收结果 $r_i$，并决定继续、重试、改派或结束；worker 之间没有直接消息边，所有协调都经过 $o$。这种通信图是星型（star）：边集为 $\{(o,w_i)\}_{i=1}^{n}$。

**定义（子任务契约）**：发给 worker 的任务描述至少包含六个字段：目标（要回答的问题或要产出的工件）、输入与引用（文件路径、检索结果、上游产物版本）、输出格式（结构化 schema 或模板）、可用工具与权限、边界（不要做什么、不得访问什么）、验收标准与预算（最大步数、token、截止时间）。缺少“输出格式”时，orchestrator 难以自动校验；缺少“边界”时，worker 容易重复别人的工作或越权。

**定义（任务台账）**：orchestrator 维护的结构化状态，记录已确认事实、待查事实、当前计划、每个子任务的状态（未开始/进行中/完成/失败）、证据指针、未决问题与验收结论。台账不是原始对话的拼接，而是为决策服务的最小状态。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $n$ | worker 数量 | 个 |
| $c$ | 可同时运行的 worker 并发数 | 个 |
| $B_0$ | orchestrator 系统提示、目标与计划的固定 token | token |
| $q$ | 发给单个 worker 的任务说明 token | token |
| $s$ | worker 返回的摘要 token | token |
| $L$ | 结构化台账的 token | token |
| $T_{\text{plan}}$ | 拆解与分配耗时 | s |
| $T_w$ | 单个 worker 完成子任务的平均耗时 | s |
| $T_{\text{synth}}$ | 汇总与验收耗时 | s |
| $p$ | orchestrator 每个执行步失败的概率 | 无量纲 |
| $N$ | 任务需要的 orchestrator 步数 | 步 |
| $R$ | 回收结果的轮数（按每轮回收一个结果计） | 轮 |
| $k$ | 检查点间隔（每 $k$ 步落盘一次） | 步 |

**假设与口径**：假设 worker 之间不直接通信、不共享可变状态，每个 worker 只读取契约中引用的材料；假设任务可拆成 $n$ 个边界清晰的子任务，且 $n$ 个 worker 的耗时近似相同；假设 orchestrator 每轮重新读取当前上下文（因此累计输入随轮次增长）。这些假设在真实系统中经常被破坏：worker 可能写同一个文件，子任务可能相互依赖，orchestrator 可能只读压缩摘要。引用 Anthropic 的 90.2% 与 15 倍时，必须保留其条件：内部研究评测、Claude Opus 4 与 Sonnet 4 的组合、特定提示与工具配置，不能当成任意任务的恒定增益。

## 推导、原理与机制

### 星型通信：省下什么，集中了什么

先看消息数。若 $n+1$ 个 Agent 全互联，每对之间每轮交换一次消息，则边数为

$$
M_{\text{mesh}}=\binom{n+1}{2}=\frac{n(n+1)}{2}.
$$

星型拓扑只保留中心与成员之间的边，因此每轮任务分发与结果回收涉及

$$
M_{\text{star}}=n.
$$

两者之比为

$$
\frac{M_{\text{mesh}}}{M_{\text{star}}}=\frac{n+1}{2}.
$$

当 $n=8$ 时，全互联需要 36 对边，星型只需 8 条边，消息边数降到 22.2%，相差 4.5 倍。消息数下降来自“去掉了 worker 与 worker 之间的两两通道”，这正是中心化在通信轮次上的优势：worker 不需要知道其他 worker 的中间发现，也不会互相打断。

但消息数不是 token 总账。星型把读取压力集中到 orchestrator：每个 worker 返回 $s$ 个 token，orchestrator 都要读；同时每个 worker 自己仍然要读工具输出、维护上下文。也就是说，星型减少的是跨 worker 的消息边，不是每个 Agent 内部的上下文开销。Anthropic 报告的 15 倍 token 正来自后者：多个 worker 并行探索、各自调用搜索与浏览工具、再让 lead agent 汇总，整体 token 消耗远高于一次聊天。把“消息少”误当成“总 token 少”是本单元最常见的账本错误。

### orchestrator 上下文增长与台账压缩

设第 $r$ 轮结束时，orchestrator 采用“原样追加”策略，保留前 $r-1$ 轮的全部任务说明与结果。则第 $r$ 轮的上下文长度为

$$
C_r = B_0 + r(q+s).
$$

因为每轮都重新读取历史，按每轮回收一个结果计，前 $R$ 轮的累计输入 token 为

$$
I_{\text{naive}}=\sum_{r=1}^{R}\left[B_0+(r-1)(q+s)\right]
= RB_0+(q+s)\frac{R(R-1)}{2}.
$$

这个式子说明：即使每轮只增加 $q+s$ 个 token，累计输入仍按 $R^2$ 增长。若改用结构化台账，每轮只读取固定大小的台账 $L$ 与固定提示 $B_0$，则

$$
I_{\text{ledger}}=R(B_0+L).
$$

台账把“历史对话”换成“决策所需状态”，从而把累计输入从二次降为线性。代价是压缩可能丢信息：哪些证据指针必须保留、哪些失败尝试需要记录、哪些验收条件尚未满足，都要在 schema 中显式定义；否则台账越简洁，orchestrator 越容易在后续轮次重复已失败的方向。压缩与交接的通用机制见 [上下文预算与内容选择](unit:agt.harness.context.budget) 与 [记忆交接与会话接续](unit:agt.harness.context.memory-handoff)。

### 任务契约与台账式编排

Anthropic 的工程经验指出，lead agent 给 subagent 的任务描述需要包含目标、输出格式、可用工具与来源指引、清晰的任务边界；缺少这些，subagent 会重复劳动、留下缺口或找不到关键信息（[How we built our multi-agent research system](source:anthropic-multiagent)，2025，工程博客）。这条经验与 Magentic-One 的设计相互印证：Magentic-One 的 Orchestrator 维护两层账本——外层 task ledger 记录给定/已核实事实、待查事实、待推导事实、猜测与计划；内层 progress ledger 每轮回答五个问题：请求是否完成、团队是否在重复、是否有进展、下一位应由谁发言、要给该成员什么指令。若检测到循环或缺乏进展，stall 计数器加一；实验中阈值取不超过 2，超过后跳出内层循环，进入反思与重新规划（[Magentic-One](source:magentic-one-2024)，2024，预印本，arXiv 2411.04468）。这说明中心化编排的“计划”不是一次性文本，而是可检查、可重写、带停滞检测的状态。

一个可用的任务契约应当让 worker 的输出可被程序化验收：例如要求返回 JSON，包含 `answer`、`evidence`（含来源与片段定位）、`confidence`、`open_questions`、`attempts`；orchestrator 收到后先做 schema 校验，再检查证据是否覆盖验收条件，最后决定合并、重试还是改派。没有验收字段，orchestrator 只能凭自然语言判断“看起来完成了”，这正是下游错误累积的入口。

### 单点故障、检查点与期望重试

中心化把控制权集中在 $o$，也把故障域集中在 $o$。设 orchestrator 每个执行步失败的概率为 $p$，各步独立，完成 $N$ 步不失败的概率为

$$
q_{\text{ok}}=(1-p)^N.
$$

若失败后只能从头重跑，则期望尝试次数为 $1/q_{\text{ok}}$，期望执行步数为 $N/q_{\text{ok}}$，浪费的步数为

$$
W_{\text{no-cp}}=\frac{N}{q_{\text{ok}}}-N=N\left(\frac{1}{q_{\text{ok}}}-1\right).
$$

若每 $k$ 步写一次检查点，失败后从最近检查点恢复，则把 $N$ 步分成 $N/k$ 段（假设 $k\mid N$），每段 $k$ 步。一段内所有步都不失败的概率为

$$
q_k=(1-p)^k.
$$

每段失败后从该段起点重试，故每段期望尝试次数为 $1/q_k$、期望失败次数为 $(1-q_k)/q_k$。若“步数”计入失败尝试本身，每次尝试平均执行 $\frac{1-q_k}{p}$ 步（成功尝试执行 $k$ 步，失败尝试在失败处停止），于是总期望执行步数为

$$
W_{\text{cp}}=\frac{N}{k}\cdot\frac{1-q_k}{p\,q_k}
=N\cdot\frac{1-q_k}{k\,p\,q_k}.
$$

若只计需要重做的成功步（不计失败的那一步），可用近似 $N+\frac{N}{k}\cdot\frac{1-q_k}{q_k}\cdot\frac{k-1}{2}$；两者在 $p$ 很小时都接近 $N$，差值只来自口径。这个模型假设检查点写入本身不失败、恢复后状态一致、外部副作用可重放或幂等。若 worker 已经调用了不可逆工具（发邮件、提交订单），恢复时必须依赖幂等键与未决动作对账，否则“恢复”会变成重复执行（机制见 [持久化、幂等与故障恢复](topic:agt.harness.recovery)）。此外，“可替换的调度者”不只是多部署一个副本：替换者需要读取同一份台账、计划版本与未决动作列表，否则新调度者会从错误前提继续。

### 伪代码：带契约、台账与检查点的编排循环

```text
输入: 全局目标 G, 最大 worker 数 n, 并发 c, 预算 B, 检查点间隔 k
输出: 最终答案或失败原因, 结构化台账 L, 完整轨迹
1  L ← {goal: G, plan: [], facts: [], open: [], tasks: {}}
2  plan ← decompose(G)                      # 输出子任务及依赖 DAG
3  if 存在环或无法验收的子任务: return 失败(契约不可执行)
4  for 轮次 r = 1..R_max:
5      就绪 ← {t ∈ plan : 依赖已完成且未验收}
6      按契约字段构造 task_i = {目标, 输入引用, 输出schema, 工具, 边界, 验收, 预算}
7      并行启动 min(c, |就绪|) 个 worker
8      for 每个返回 result_i:
9          if schema 校验失败: 记入 L.open, 重试或改派
10         elif 验收通过: 更新 L.facts 与 L.tasks[i]
11         else: 记入 L.open, 保留证据指针, 不重复已失败方向
12     if r mod k == 0: checkpoint(L, 计划版本, 未决动作)
13     if 无就绪任务且 L.open 为空: break
14     if 预算耗尽或 stall 计数 > 阈值: replan(G, L)
15 return 汇总答案(L), L, 轨迹
```

复杂度：任务分发与结果回收共 $O(n)$ 条消息；orchestrator 每轮上下文为 $O(B_0+R(q+s))$（原样追加，$R$ 为回收轮数）或 $O(B_0+L)$（台账）；若并发上限为 $c$，关键路径时间为 $O(\lceil n/c\rceil \cdot T_w+T_{\text{plan}}+T_{\text{synth}})$；空间上需要保存 $n$ 个 worker 的上下文与一份可恢复台账。

## 手算示例：8 个 worker 的星型账本

以下数字用于演示计算方法，除 Anthropic 的 90.2% 与 15 倍外均为设定值，不代表某篇论文的实验结果。

### 示例一：消息边与延迟

取 $n=8$、$c=4$，$T_{\text{plan}}=5$ s、$T_w=40$ s、$T_{\text{synth}}=8$ s。全互联边数为 $8\times9/2=36$，星型边数为 8，比值为 $36/8=4.5$。并行执行时，8 个子任务分两批完成：

$$
T_{\text{par}}=5+\left\lceil\frac{8}{4}\right\rceil\times40+8=93\ \text{s}.
$$

若完全串行，则

$$
T_{\text{seq}}=5+8\times40+8=333\ \text{s},
$$

加速比为 $333/93\approx3.58$。若并发提高到 $c=8$，则 $T_{\text{par}}=5+40+8=53$ s，加速比约 6.28。注意这里把汇总时间固定为 8 s；实际汇总时间会随结果数量与长度增长，若 $T_{\text{synth}}$ 随 $n$ 线性增长，继续加 worker 的边际收益会被汇总成本吃掉。

### 示例二：上下文溢出与台账收益

取 $B_0=2000$、$q=300$、$s=500$ token，窗口为 8192 token；按每轮回收一个结果计取 $R=8$。第 $r$ 轮结束时的上下文为 $C_r=2000+800r$：第 7 轮为 7600，第 8 轮为 8400，已经超过 8192，因此第 8 轮会在读取第 8 个结果时溢出。前 8 轮累计输入为

$$
I_{\text{naive}}=8\times2000+800\times\frac{8\times7}{2}
=16000+22400=38400\ \text{token}.
$$

若改用 $L=1200$ token 的台账，每轮只读 $B_0+L=3200$，8 轮累计

$$
I_{\text{ledger}}=8\times3200=25600\ \text{token},
$$

节省 $38400-25600=12800$ token，降幅 33.3%。但台账的 1200 token 必须覆盖计划、事实、未决问题与验收状态；如果压缩掉证据指针，后续验收会缺少可追溯性，省下的 token 可能以重跑为代价还回去。

### 示例三：单点故障与检查点

取 $p=0.005$、$N=30$。无检查点时

$$
q_{\text{ok}}=0.995^{30}\approx0.8604,
$$

期望尝试 $1/0.8604\approx1.162$ 次，期望执行步数 $30/0.8604\approx34.87$ 步，浪费约 4.87 步。若每 $k=5$ 步落一次检查点，则 $q_k=0.995^5\approx0.97525$，每段期望失败次数 $(1-q_k)/q_k\approx0.02538$，6 段共约 $6\times0.02538\approx0.1523$ 次失败。按计入失败尝试的精确公式，

$$
W_{\text{cp}}=\frac{30}{5}\cdot\frac{1-0.97525}{0.005\times0.97525}\approx30.46\ \text{步},
$$

浪费约 0.46 步；若只计需要重做的成功步（不计失败尝试本身），约为 $30+\frac{30}{5}\times\frac{1-0.97525}{0.97525}\times\frac{5-1}{2}\approx30.30$ 步，浪费约 0.30 步。相比 34.87 步，检查点把浪费从约 4.87 步降到约 0.46 步（按成功步口径约 0.30 步）。这个收益依赖两个前提：检查点足够便宜，且恢复不会重复外部副作用；若检查点写入本身失败或 worker 的写操作不幂等，实际收益会下降。

## 对比、变体与权衡

中心化编排不是只有一种形态。表 1 比较几种常见变体；表 2 给出选型时的判据。

| 变体 | 控制权 | 状态共享 | 主要收益 | 主要风险 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 单层 orchestrator + 并行 worker | 中心 | 中心台账，worker 隔离 | 并行、上下文隔离、易调试 | 中心瓶颈与单点、汇总成本 | 子任务独立、边界清晰 |
| orchestrator + 串行流水线 | 中心 | 上游产物传给下游 | 阶段清楚、易验收 | 无并行、交接延迟 | 强依赖的工序 |
| 层级式组织 | 多级中心 | 逐层文档交接 | 角色专精、阶段门 | 延迟与意图失真 | 需要多级专业判断（见单元 2） |
| 单 Agent + 长上下文 | 单点 | 全部历史 | 无交接损失、实现简单 | 上下文退化、串行搜索慢 | 任务小、依赖强、共享上下文 |
| 黑板/共享工作区 | 弱中心 | 共享可变状态 | 灵活、支持协作 | 冲突与一致性难 | 需要共同编辑同一产物 |
| handoff/swarm | 转移或对等 | 共享或过滤的历史 | 按需路由、低耦合 | 循环、上下文不一致 | 分诊与专家路由（见单元 5） |

| 判据 | 倾向中心化 | 倾向单 Agent 或确定性工作流 |
| --- | --- | --- |
| 子任务独立性 | 高，可并行 | 低，强串行依赖 |
| 上下文需求 | 每个子任务只需局部材料 | 所有步骤共享同一份长上下文 |
| 任务价值 | 高，能覆盖额外 token | 低，成本敏感 |
| 验收方式 | 子任务有明确 schema 或验证器 | 难以拆分验收、只能整体判断 |
| 失败代价 | 可重试、可幂等 | 副作用不可逆、重试昂贵 |
| 延迟要求 | 可接受并行汇总的额外延迟 | 要求单次快速响应 |

并行加速还有一个硬上限。设任务中可并行部分占比为 $f$，串行部分占比为 $1-f$，并发上限为 $c$，忽略调度开销时 Amdahl 型加速比为

$$
S(c)=\frac{1}{(1-f)+f/c}.
$$

若 $f=0.96$、$c=4$，则 $S=1/(0.04+0.24)=3.57$，与示例一的 3.58 基本一致；若串行部分占一半（$f=0.5$），即使 $c=4$，$S=1/(0.5+0.125)=1.6$。这说明当任务大部分是串行依赖时，增加 worker 的收益很快饱和，反而增加交接与汇总成本。Anthropic 的工程博客也提醒，需要所有 Agent 共享同一上下文或存在大量依赖的领域（例如多数编码任务）并不适合多 Agent 架构（[How we built our multi-agent research system](source:anthropic-multiagent)，2025，工程博客）；Cognition 则从上下文一致性角度给出更激进的反方观点（[Don't Build Multi-Agents](source:cognition-multiagents)，2025，工程博客）。

## 误区、反例与失效条件

1. **误区：多 Agent 一定优于单 Agent，90.2% 是普遍增益。** Anthropic 的 90.2% 来自内部研究评测、特定模型组合（Claude Opus 4 作为 lead、Claude Sonnet 4 作为 subagent）与特定工具配置；同一篇文章报告多 Agent 约用 15 倍聊天 token，并指出共享上下文、强依赖的任务不适合。把这个数字外推到编码、客服或低价值任务会得到错误结论。成立条件被破坏时（任务价值低、依赖强、工具少），单 Agent 或固定工作流往往更划算。
2. **误区：星型通信省 token，所以总 token 更少。** 星型只减少 worker 之间的消息边（$n=8$ 时 36 对边降为 8 条），但每个 worker 仍要读工具输出、维护自己的上下文，orchestrator 还要读全部结果。示例一的 93 s 与 4.5 倍边数差只描述通信结构，不描述 token 账单；Anthropic 的 15 倍正是“更多 Agent 做了更多探索”的结果。
3. **误区：orchestrator 上下文只是把结果拼起来，窗口够大就行。** 原样追加时，8 轮累计输入 38,400 token，最终上下文 8,400 token，超过 8,192 窗口；即使窗口更大，长上下文也会出现位置偏置与关键信息被淹没（见 [上下文退化](unit:agt.found.limits.context-rot)）。需要用台账、证据指针与验收状态替代原始对话拼接。
4. **反例：worker 只接收“必要上下文”，所以给得越少越好。** 给得太少会让 worker 重复别人的搜索、漏掉验收条件或调用错误工具。Anthropic 的经验是任务描述要包含目标、输出格式、工具与来源指引、任务边界；Magentic-One 的 progress ledger 还要记录当前进展与下一步指令。必要上下文的最小集应由契约字段决定，而不是凭感觉删减。
5. **反例：orchestrator 崩溃后重跑即可。** 若没有检查点，30 步任务在 $p=0.005$ 下期望浪费 4.87 步；更严重的是，若 worker 已产生外部副作用，重跑会重复下单、重复发信。检查点必须与幂等键、未决动作对账一起设计，否则“恢复”会制造新的不一致。
6. **误区：中心化编排的瓶颈只是模型速度。** 中心节点同时是上下文瓶颈、验收瓶颈与故障单点：它要读所有结果、判断是否完成、决定下一步；当子任务数量增加时，汇总时间与上下文长度都可能成为主瓶颈。示例一中固定 $T_{\text{synth}}=8$ s 只是简化，真实系统应把汇总成本写成 $n$ 的函数并重新计算加速比。
7. **反例：并行 worker 可以随意共享文件。** 若两个 worker 同时修改同一文件或同一数据库记录，星型消息结构无法阻止写冲突；需要划分工作区、加锁、版本合并或把写操作收回到 orchestrator。共享可变状态时，中心化的“状态集中”优势会被绕过，冲突检测归 [冲突检测与解决](unit:agt.multi.coordination.conflict-resolution)。

## 研究前沿与开放问题

本单元的证据来自三类来源，强度不同。第一类是工程博客的一手经验：Anthropic 的 [Building effective agents](source:anthropic-agents-2024)（2024，工程博客）把 orchestrator-workers 归为 workflow 模式，适用于无法预先预测子任务的复杂任务（由中心 LLM 动态拆解、委派并汇总）；同一页把“可清晰拆解为固定子任务”归为 prompt chaining 的适用条件。[How we built our multi-agent research system](source:anthropic-multiagent)（2025，工程博客）报告 90.2% 的内部评测提升、约 15 倍聊天 token 的多 Agent 消耗、约 4 倍的 Agent 任务消耗，并称在其 BrowseComp 分析中 token 用量单独解释了 80% 的性能方差（三个因素合计解释 95%）。这些数字来自特定系统与评测，不是普适定律，但足以说明“更多 token/更多并行”是收益的重要来源，评估必须做等预算对照。Cognition 的 [Don't Build Multi-Agents](source:cognition-multiagents)（2025，工程博客）从上下文共享与隐式决策一致性出发，主张优先单线程、共享完整上下文的 Agent，对多 Agent 保持谨慎；这是与 Anthropic 相对立的工程立场，二者并不矛盾于“有条件使用”，但默认选择仍有争议。

第二类是预印本系统工作：Magentic-One（[Magentic-One](source:magentic-one-2024)，2024，预印本，arXiv 2411.04468）用 task ledger 与 progress ledger 组织 Orchestrator，并以 stall 计数器触发反思与重规划；论文报告其在 GAIA、AssistantBench 与 WebArena 上具有统计竞争力的表现，且不修改底层 Agent 能力或协作方式。第三类是框架与综述：AutoGen（[AutoGen](source:autogen-paper)，2023，预印本）把可对话 Agent 与群聊编排做成通用基础设施；[LLM 多 Agent 综述](source:guo-survey)（2024，综述）与 [协作机制综述](source:multiagent-collab-survey-2025)（2025，预印本综述）把中心化结构放入更大的分类框架。

开放问题包括：如何在相同 token 与墙钟预算下公平比较多 Agent 与单 Agent；orchestrator 的台账应保留哪些字段、如何自动压缩而不丢验收信息；任务契约能否从自然语言自动生成并由验证器检查；中心节点故障时如何做到无重复副作用的接管；以及“并行探索 + 汇总”在什么任务分布上稳定优于“单 Agent + 更长上下文 + 更多搜索”。这些问题在 [多 Agent 评估](topic:agt.multi.eval) 与 [通信开销与错误传播](topic:agt.multi.failure) 中有更细的指标讨论。

## 自测与面试追问

以下 3 题用于自测，不是企业真题。

**1. 概念：为什么星型拓扑能减少消息轮次，却不一定减少总 token？**
要点：星型去掉 worker 之间的两两消息边，$n+1$ 个 Agent 的全互联边数从 $n(n+1)/2$ 降到 $n$；但每个 worker 仍要读取工具结果、维护自己的上下文，orchestrator 还要读取所有 worker 的摘要。总 token 取决于每个 Agent 读了多少材料、做了多少探索，而不只是消息边数。Anthropic 的 15 倍聊天 token 说明多 Agent 往往做了更多工作。

**2. 计算：$n=8$、$c=4$、$T_{\text{plan}}=5$ s、$T_w=40$ s、$T_{\text{synth}}=8$ s，并行与串行各需多久？若 $B_0=2000$、$q=300$、$s=500$、窗口 8192，第几轮溢出？前 8 轮原样追加累计输入多少？**
要点：并行 $5+2\times40+8=93$ s，串行 $5+8\times40+8=333$ s，加速比约 3.58；第 $r$ 轮上下文 $2000+800r$，第 7 轮 7600，第 8 轮 8400，超过 8192；累计输入 $8\times2000+800\times28=38,400$ token；若用 1200 token 台账则 $8\times3200=25,600$ token。

**3. 设计：一个研究任务有 20 个互不依赖的检索子任务、8K 窗口、预算 200 万 token。你会如何设置 orchestrator 的契约、台账、并发与终止条件？**
要点：把 20 个子任务按来源/主题分组，契约包含目标、输入引用、输出 JSON schema（答案、证据、置信度、未决问题）、工具与权限、边界、验收标准与预算；orchestrator 用结构化台账（计划、事实、未决问题、验收状态、证据指针）而非原始对话；并发受 API 限流与 $c$ 控制；设置最大轮次、token 预算、stall 阈值与检查点；汇总时先 schema 校验再验收；对不可逆操作加幂等键。需要估算每轮输入与 worker 工具调用 token，避免超出 200 万预算。

**4. 诊断：团队把单 Agent 改成 8 个 worker 的星型系统后，成功率从 70% 升到 78%，但 token 成本涨了 12 倍。如何判断是否值得？**
要点：先做等预算对照：把 12 倍预算给单 Agent（更多搜索、更长上下文、多次采样）看成功率；再看收益是否集中在可并行、边界清晰的子任务；检查 orchestrator 汇总是否成为瓶颈、worker 是否重复劳动；按任务价值计算盈亏平衡：若任务价值为 $V$、单 Agent 成本为 $C$，多 Agent 需满足 $0.08V>11C$ 才在期望上划算（忽略其他成本）；若任务价值低或依赖强，应退回单 Agent 或减小并行度。

## 参考资料

- [Building effective agents](source:anthropic-agents-2024)：2024，工程博客（一手）；区分 workflow 与 agent，给出 orchestrator-workers 等模式及适用条件。
- [How we built our multi-agent research system](source:anthropic-multiagent)：2025，工程博客（一手）；报告 orchestrator-worker 研究系统的 90.2% 内部评测提升、约 15 倍聊天 token 与任务契约经验。
- [Magentic-One](source:magentic-one-2024)：2024，预印本（arXiv 2411.04468）；Orchestrator 的 task ledger、progress ledger、停滞计数与重规划。
- [AutoGen](source:autogen-paper)：2023，预印本；可对话 Agent 与群聊编排框架，为中心化/群聊拓扑提供工程抽象。
- [Don't Build Multi-Agents](source:cognition-multiagents)：2025，工程博客（一手）；上下文共享与一致性的反方工程观点。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① 定义 orchestrator 的全局计划、任务契约字段与 worker 的最小必要上下文，并用 Anthropic 与 Magentic-One 的证据说明契约与台账；② 推导星型与全互联的消息边数比，并用 8 worker 例子说明消息数下降不等于 token 总账下降；③ 推导单点故障的期望重试步数与检查点收益，说明可替换调度者需要共享台账、计划版本与未决动作；④ 用 Amdahl 型加速比与 Anthropic 的适用条件说明“可并行、边界清晰”与“串行依赖强”两种情形；⑤ 引用 Anthropic 多 Agent 研究系统的 90.2% 与 15 倍 token 证据、Magentic-One 的任务台账式编排，并纳入 Cognition 的反方观点。单元还包含消息/延迟/上下文/故障四个手算示例、选型表、伪代码与误区反例。

边界：层级式多级组织、角色契约与 SOP 归 [层级式组织与角色专精](unit:agt.multi.topology.hierarchical)；无中心调度、点对点通信与角色扮演社会归 [去中心化、点对点与角色扮演社会](unit:agt.multi.topology.decentralized)；辩论与专家小组归 [辩论、专家小组与并行冗余](unit:agt.multi.topology.debate-panel)；群聊、handoff 与蜂群归 [群聊、交接与蜂群式协作](unit:agt.multi.topology.group)。任务如何分配、协商与解决冲突归 [规划、协商与冲突解决](topic:agt.multi.coordination)；通信协议与消息格式归 [多 Agent 通信与协议](topic:agt.multi.protocols)；token 成本与错误传播的系统分析归 [通信开销与错误传播](topic:agt.multi.failure)；上下文压缩与交接的通用机制归 [上下文管理、压缩与工件](topic:agt.harness.context) 与 [子代理与任务委派](topic:agt.harness.subagent)；评估指标与等预算对照归 [多 Agent 评估](topic:agt.multi.eval)。本单元不展开这些主题的实现细节。
